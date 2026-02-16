/**
 * Cache Snapshot Persistence
 * Provides disk persistence for cache contents with automatic save/restore
 */

import { promises as fs } from "node:fs";
import { dirname, join } from "node:path";
import { z } from "zod";
import {
  getSessionStore,
  SessionStore,
  SessionData,
} from "../stores/session.store.js";
import {
  getAgentStateStore,
  AgentStateStore,
  AgentState,
} from "../stores/agent-state.store.js";
import { isExpired } from "../utils/cache-helpers.js";

/**
 * Snapshot data structure schema
 */
const SnapshotSchema = z.object({
  version: z.number().int().min(1),
  createdAt: z.number(),
  sessions: z.array(
    z.object({
      key: z.string(),
      data: z.unknown(),
      remainingTtl: z.number(),
    }),
  ),
  agentStates: z.array(
    z.object({
      key: z.string(),
      data: z.unknown(),
      remainingTtl: z.number(),
    }),
  ),
  metadata: z.object({
    sessionCount: z.number(),
    agentStateCount: z.number(),
    hostname: z.string().optional(),
    pid: z.number().optional(),
  }),
});

export type SnapshotData = z.infer<typeof SnapshotSchema>;

/**
 * Snapshot manager configuration
 */
export interface SnapshotManagerConfig {
  snapshotPath?: string;
  autoSaveInterval?: number;
  enableAutoSave?: boolean;
  enableAutoRestore?: boolean;
  maxSnapshots?: number;
}

/**
 * Default snapshot configuration
 */
const DEFAULT_SNAPSHOT_CONFIG: Required<SnapshotManagerConfig> = {
  snapshotPath: "./data/cache/snapshot.json",
  autoSaveInterval: 300000, // 5 minutes
  enableAutoSave: true,
  enableAutoRestore: true,
  maxSnapshots: 5,
};

/**
 * Current snapshot format version
 */
const SNAPSHOT_VERSION = 1;

/**
 * SnapshotManager class
 * Handles cache persistence to disk
 */
export class SnapshotManager {
  private config: Required<SnapshotManagerConfig>;
  private sessionStore: SessionStore;
  private agentStateStore: AgentStateStore;
  private autoSaveTimer: ReturnType<typeof setInterval> | null = null;
  private isShuttingDown: boolean = false;
  private lastSaveAt: number = 0;
  private saveInProgress: boolean = false;

  constructor(config?: SnapshotManagerConfig) {
    this.config = {
      ...DEFAULT_SNAPSHOT_CONFIG,
      ...config,
    };

    this.sessionStore = getSessionStore();
    this.agentStateStore = getAgentStateStore();
  }

  /**
   * Initialize the snapshot manager
   * Sets up auto-save timer and optionally restores from last snapshot
   */
  async initialize(): Promise<void> {
    // Restore from snapshot if enabled
    if (this.config.enableAutoRestore) {
      try {
        await this.loadSnapshot();
      } catch (error) {
        // Snapshot may not exist on first run
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
          console.warn("Failed to restore cache snapshot:", error);
        }
      }
    }

    // Set up auto-save timer if enabled
    if (this.config.enableAutoSave && this.config.autoSaveInterval > 0) {
      this.startAutoSave();
    }

    // Set up graceful shutdown handlers
    this.setupShutdownHandlers();
  }

  /**
   * Start the auto-save timer
   */
  startAutoSave(): void {
    if (this.autoSaveTimer) {
      return;
    }

    this.autoSaveTimer = setInterval(async () => {
      if (!this.isShuttingDown) {
        try {
          await this.saveSnapshot();
        } catch (error) {
          console.error("Auto-save snapshot failed:", error);
        }
      }
    }, this.config.autoSaveInterval);

    // Don't prevent process exit
    if (this.autoSaveTimer.unref) {
      this.autoSaveTimer.unref();
    }
  }

  /**
   * Stop the auto-save timer
   */
  stopAutoSave(): void {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
  }

  /**
   * Save current cache state to disk
   * Only persists session and agent-state stores (not presence)
   */
  async saveSnapshot(): Promise<void> {
    if (this.saveInProgress) {
      return;
    }

    this.saveInProgress = true;

    try {
      const snapshot = this.createSnapshot();

      // Ensure directory exists
      const dir = dirname(this.config.snapshotPath);
      await fs.mkdir(dir, { recursive: true });

      // Write to temp file first, then rename for atomicity
      const tempPath = `${this.config.snapshotPath}.tmp`;
      const content = JSON.stringify(snapshot, null, 2);
      await fs.writeFile(tempPath, content, "utf-8");
      await fs.rename(tempPath, this.config.snapshotPath);

      this.lastSaveAt = Date.now();

      // Rotate old snapshots
      await this.rotateSnapshots();
    } finally {
      this.saveInProgress = false;
    }
  }

  /**
   * Create a snapshot object from current cache state
   */
  private createSnapshot(): SnapshotData {
    const sessions: SnapshotData["sessions"] = [];
    const agentStates: SnapshotData["agentStates"] = [];

    // Collect session data
    for (const entry of this.sessionStore.dump()) {
      if (entry.remainingTtl > 0) {
        sessions.push({
          key: entry.key,
          data: entry.value,
          remainingTtl: entry.remainingTtl,
        });
      }
    }

    // Collect agent state data
    for (const entry of this.agentStateStore.dump()) {
      if (entry.remainingTtl > 0) {
        agentStates.push({
          key: entry.key,
          data: entry.value,
          remainingTtl: entry.remainingTtl,
        });
      }
    }

    return {
      version: SNAPSHOT_VERSION,
      createdAt: Date.now(),
      sessions,
      agentStates,
      metadata: {
        sessionCount: sessions.length,
        agentStateCount: agentStates.length,
        hostname: process.env.HOSTNAME,
        pid: process.pid,
      },
    };
  }

  /**
   * Load cache state from disk snapshot
   */
  async loadSnapshot(): Promise<void> {
    const content = await fs.readFile(this.config.snapshotPath, "utf-8");
    const rawData = JSON.parse(content);

    // Validate snapshot structure
    const snapshot = SnapshotSchema.parse(rawData);

    // Check version compatibility
    if (snapshot.version > SNAPSHOT_VERSION) {
      throw new Error(
        `Incompatible snapshot version: ${snapshot.version} (expected <= ${SNAPSHOT_VERSION})`,
      );
    }

    // Calculate time elapsed since snapshot
    const elapsed = Date.now() - snapshot.createdAt;

    // Restore sessions
    let sessionsRestored = 0;
    for (const entry of snapshot.sessions) {
      const adjustedTtl = entry.remainingTtl - elapsed;
      if (adjustedTtl > 0) {
        const sessionData = entry.data as SessionData;
        // Validate session hasn't expired
        if (!isExpired(sessionData.expiresAt)) {
          this.sessionStore.set(entry.key, sessionData, adjustedTtl);
          sessionsRestored++;
        }
      }
    }

    // Restore agent states
    let agentStatesRestored = 0;
    for (const entry of snapshot.agentStates) {
      const adjustedTtl = entry.remainingTtl - elapsed;
      if (adjustedTtl > 0) {
        const agentState = entry.data as AgentState;
        // Only restore non-terminal states
        if (["pending", "running", "paused"].includes(agentState.status)) {
          this.agentStateStore.set(entry.key, agentState, adjustedTtl);
          agentStatesRestored++;
        }
      }
    }

    console.info(
      `Restored cache snapshot: ${sessionsRestored} sessions, ${agentStatesRestored} agent states`,
    );
  }

  /**
   * Rotate old snapshots to maintain history
   */
  private async rotateSnapshots(): Promise<void> {
    if (this.config.maxSnapshots <= 1) {
      return;
    }

    const dir = dirname(this.config.snapshotPath);
    const baseName =
      this.config.snapshotPath.split("/").pop()?.replace(".json", "") ??
      "snapshot";

    try {
      const files = await fs.readdir(dir);
      const snapshotFiles = files
        .filter(
          (f) =>
            f.startsWith(baseName) &&
            f.endsWith(".json") &&
            f !== `${baseName}.json`,
        )
        .sort()
        .reverse();

      // Remove excess snapshots
      const filesToRemove = snapshotFiles.slice(this.config.maxSnapshots - 1);
      for (const file of filesToRemove) {
        await fs.unlink(join(dir, file));
      }

      // Rename current snapshot with timestamp
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const backupPath = join(dir, `${baseName}.${timestamp}.json`);

      try {
        await fs.copyFile(this.config.snapshotPath, backupPath);
      } catch {
        // Ignore if copy fails
      }
    } catch {
      // Ignore rotation errors
    }
  }

  /**
   * Set up graceful shutdown handlers
   */
  private setupShutdownHandlers(): void {
    const shutdownHandler = async (signal: string): Promise<void> => {
      if (this.isShuttingDown) {
        return;
      }

      this.isShuttingDown = true;
      console.info(`Received ${signal}, saving cache snapshot...`);

      this.stopAutoSave();

      try {
        await this.saveSnapshot();
        console.info("Cache snapshot saved successfully");
      } catch (error) {
        console.error("Failed to save cache snapshot on shutdown:", error);
      }
    };

    // Register shutdown handlers
    process.once("SIGINT", () => shutdownHandler("SIGINT"));
    process.once("SIGTERM", () => shutdownHandler("SIGTERM"));
    process.once("beforeExit", () => shutdownHandler("beforeExit"));
  }

  /**
   * Get snapshot statistics
   */
  getStats(): {
    lastSaveAt: number;
    autoSaveEnabled: boolean;
    autoSaveInterval: number;
    snapshotPath: string;
    saveInProgress: boolean;
  } {
    return {
      lastSaveAt: this.lastSaveAt,
      autoSaveEnabled: this.autoSaveTimer !== null,
      autoSaveInterval: this.config.autoSaveInterval,
      snapshotPath: this.config.snapshotPath,
      saveInProgress: this.saveInProgress,
    };
  }

  /**
   * Force a manual snapshot save
   */
  async forceSave(): Promise<void> {
    await this.saveSnapshot();
  }

  /**
   * Delete all snapshots
   */
  async clearSnapshots(): Promise<void> {
    const dir = dirname(this.config.snapshotPath);
    const baseName =
      this.config.snapshotPath.split("/").pop()?.replace(".json", "") ??
      "snapshot";

    try {
      const files = await fs.readdir(dir);
      const snapshotFiles = files.filter(
        (f) => f.startsWith(baseName) && f.endsWith(".json"),
      );

      for (const file of snapshotFiles) {
        await fs.unlink(join(dir, file));
      }
    } catch {
      // Ignore errors if directory doesn't exist
    }
  }

  /**
   * Check if a snapshot file exists
   */
  async hasSnapshot(): Promise<boolean> {
    try {
      await fs.access(this.config.snapshotPath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get snapshot file info
   */
  async getSnapshotInfo(): Promise<{
    exists: boolean;
    size?: number;
    createdAt?: number;
    modifiedAt?: number;
  }> {
    try {
      const stats = await fs.stat(this.config.snapshotPath);
      return {
        exists: true,
        size: stats.size,
        createdAt: stats.birthtimeMs,
        modifiedAt: stats.mtimeMs,
      };
    } catch {
      return { exists: false };
    }
  }

  /**
   * Shutdown the snapshot manager
   */
  async shutdown(): Promise<void> {
    this.isShuttingDown = true;
    this.stopAutoSave();

    try {
      await this.saveSnapshot();
    } catch (error) {
      console.error("Failed to save final snapshot:", error);
    }
  }
}

/**
 * Singleton snapshot manager instance
 */
let snapshotManagerInstance: SnapshotManager | null = null;

/**
 * Get the global snapshot manager instance
 * @param config - Optional configuration for first initialization
 * @returns SnapshotManager instance
 */
export function getSnapshotManager(
  config?: SnapshotManagerConfig,
): SnapshotManager {
  if (!snapshotManagerInstance) {
    snapshotManagerInstance = new SnapshotManager(config);
  }
  return snapshotManagerInstance;
}

/**
 * Initialize and get the snapshot manager
 * @param config - Optional configuration
 * @returns Initialized SnapshotManager instance
 */
export async function initializeSnapshotManager(
  config?: SnapshotManagerConfig,
): Promise<SnapshotManager> {
  const manager = getSnapshotManager(config);
  await manager.initialize();
  return manager;
}

/**
 * Reset the global snapshot manager (useful for testing)
 */
export function resetSnapshotManager(): void {
  if (snapshotManagerInstance) {
    snapshotManagerInstance.stopAutoSave();
    snapshotManagerInstance = null;
  }
}

export default getSnapshotManager;
