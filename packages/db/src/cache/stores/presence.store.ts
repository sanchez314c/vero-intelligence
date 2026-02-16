/**
 * Presence Store
 * Tracks user presence and activity across cases
 */

import { z } from "zod";
import { CacheManager, CacheConfig } from "../connection.js";
import { presenceKey, userPresenceKey } from "../utils/cache-keys.js";
import {
  DEFAULT_TTL,
  calculateExpiry,
  isExpired,
} from "../utils/cache-helpers.js";

/**
 * Presence status types
 */
export const PresenceStatus = {
  ACTIVE: "active",
  IDLE: "idle",
  AWAY: "away",
} as const;

export type PresenceStatusType =
  (typeof PresenceStatus)[keyof typeof PresenceStatus];

/**
 * Cursor position for collaborative editing
 */
export const CursorPositionSchema = z.object({
  documentId: z.string().optional(),
  line: z.number().int().min(0).optional(),
  column: z.number().int().min(0).optional(),
  selection: z
    .object({
      start: z.object({ line: z.number(), column: z.number() }),
      end: z.object({ line: z.number(), column: z.number() }),
    })
    .optional(),
});

export type CursorPosition = z.infer<typeof CursorPositionSchema>;

/**
 * Presence data schema for runtime validation
 */
export const PresenceDataSchema = z.object({
  userId: z.string().min(1),
  caseId: z.string().min(1),
  status: z.enum([
    PresenceStatus.ACTIVE,
    PresenceStatus.IDLE,
    PresenceStatus.AWAY,
  ]),
  lastSeenAt: z.number(),
  cursorPosition: CursorPositionSchema.optional(),
  viewingDocumentId: z.string().optional(),
  connectionId: z.string().optional(),
  userAgent: z.string().optional(),
  ipAddress: z.string().optional(),
});

export type PresenceData = z.infer<typeof PresenceDataSchema>;

/**
 * Presence input for setting presence
 */
export interface PresenceInput {
  status: PresenceStatusType;
  cursorPosition?: CursorPosition;
  viewingDocumentId?: string;
  connectionId?: string;
  userAgent?: string;
  ipAddress?: string;
}

/**
 * Case presence map - all users in a case
 */
export interface CasePresenceMap {
  caseId: string;
  users: Map<string, PresenceData>;
  lastUpdatedAt: number;
}

/**
 * Presence store configuration
 */
export interface PresenceStoreConfig extends Partial<CacheConfig> {
  presenceTtl?: number;
  idleTimeout?: number;
  awayTimeout?: number;
}

/**
 * Default presence configuration
 */
const DEFAULT_PRESENCE_CONFIG: Required<
  Pick<PresenceStoreConfig, "presenceTtl" | "idleTimeout" | "awayTimeout">
> = {
  presenceTtl: DEFAULT_TTL.PRESENCE,
  idleTimeout: 60000, // 1 minute
  awayTimeout: 180000, // 3 minutes
};

/**
 * PresenceStore class
 * Tracks user presence with automatic status degradation
 */
export class PresenceStore extends CacheManager<string, PresenceData> {
  private presenceTtl: number;
  private idleTimeout: number;
  private awayTimeout: number;
  private casePresenceIndex: Map<string, Set<string>> = new Map();

  constructor(config?: PresenceStoreConfig) {
    const { presenceTtl, idleTimeout, awayTimeout, ...cacheConfig } =
      config || {};

    super({
      ...cacheConfig,
      defaultTtl: presenceTtl ?? DEFAULT_PRESENCE_CONFIG.presenceTtl,
    });

    this.presenceTtl = presenceTtl ?? DEFAULT_PRESENCE_CONFIG.presenceTtl;
    this.idleTimeout = idleTimeout ?? DEFAULT_PRESENCE_CONFIG.idleTimeout;
    this.awayTimeout = awayTimeout ?? DEFAULT_PRESENCE_CONFIG.awayTimeout;
  }

  /**
   * Set or update user presence in a case
   * @param userId - User identifier
   * @param caseId - Case identifier
   * @param input - Presence data input
   * @returns Created/updated presence data
   */
  setPresence(
    userId: string,
    caseId: string,
    input: PresenceInput,
  ): PresenceData {
    if (!userId || typeof userId !== "string") {
      throw new Error("Invalid userId: must be a non-empty string");
    }
    if (!caseId || typeof caseId !== "string") {
      throw new Error("Invalid caseId: must be a non-empty string");
    }

    const presenceData: PresenceData = {
      userId,
      caseId,
      status: input.status,
      lastSeenAt: Date.now(),
      cursorPosition: input.cursorPosition,
      viewingDocumentId: input.viewingDocumentId,
      connectionId: input.connectionId,
      userAgent: input.userAgent,
      ipAddress: input.ipAddress,
    };

    // Validate presence data
    const validated = PresenceDataSchema.parse(presenceData);

    const key = userPresenceKey(caseId, userId);
    this.set(key, validated, this.presenceTtl);

    // Update case presence index
    if (!this.casePresenceIndex.has(caseId)) {
      this.casePresenceIndex.set(caseId, new Set());
    }
    this.casePresenceIndex.get(caseId)!.add(userId);

    return validated;
  }

  /**
   * Get all users present in a case
   * @param caseId - Case identifier
   * @returns Map of userId to presence data for active users
   */
  getPresence(caseId: string): Map<string, PresenceData> {
    const result = new Map<string, PresenceData>();

    if (!caseId || typeof caseId !== "string") {
      return result;
    }

    const userIds = this.casePresenceIndex.get(caseId);
    if (!userIds) {
      return result;
    }

    const now = Date.now();
    const expiredUsers: string[] = [];

    for (const userId of userIds) {
      const key = userPresenceKey(caseId, userId);
      const presence = this.get(key);

      if (!presence) {
        expiredUsers.push(userId);
        continue;
      }

      // Auto-degrade status based on lastSeenAt
      const timeSinceLastSeen = now - presence.lastSeenAt;
      let currentStatus = presence.status;

      if (
        timeSinceLastSeen > this.awayTimeout &&
        currentStatus !== PresenceStatus.AWAY
      ) {
        currentStatus = PresenceStatus.AWAY;
      } else if (
        timeSinceLastSeen > this.idleTimeout &&
        currentStatus === PresenceStatus.ACTIVE
      ) {
        currentStatus = PresenceStatus.IDLE;
      }

      // Update status if degraded
      if (currentStatus !== presence.status) {
        const updatedPresence = { ...presence, status: currentStatus };
        this.set(key, updatedPresence, this.getRemainingTtl(key));
        result.set(userId, updatedPresence);
      } else {
        result.set(userId, presence);
      }
    }

    // Clean up expired users from index
    for (const userId of expiredUsers) {
      userIds.delete(userId);
    }

    return result;
  }

  /**
   * Get presence for a specific user in a case
   * @param caseId - Case identifier
   * @param userId - User identifier
   * @returns Presence data if found
   */
  getUserPresence(caseId: string, userId: string): PresenceData | undefined {
    if (!caseId || !userId) {
      return undefined;
    }
    const key = userPresenceKey(caseId, userId);
    return this.get(key);
  }

  /**
   * Remove a user's presence from a case
   * @param userId - User identifier
   * @param caseId - Optional case ID, removes from all cases if not specified
   * @returns Number of presence entries removed
   */
  removePresence(userId: string, caseId?: string): number {
    if (!userId || typeof userId !== "string") {
      return 0;
    }

    let count = 0;

    if (caseId) {
      // Remove from specific case
      const key = userPresenceKey(caseId, userId);
      if (this.delete(key)) {
        count++;
      }
      this.casePresenceIndex.get(caseId)?.delete(userId);
    } else {
      // Remove from all cases
      for (const [currentCaseId, userIds] of this.casePresenceIndex.entries()) {
        if (userIds.has(userId)) {
          const key = userPresenceKey(currentCaseId, userId);
          if (this.delete(key)) {
            count++;
          }
          userIds.delete(userId);
        }
      }
    }

    return count;
  }

  /**
   * Update user's cursor position
   * @param userId - User identifier
   * @param caseId - Case identifier
   * @param cursorPosition - New cursor position
   * @returns Updated presence data or undefined
   */
  updateCursor(
    userId: string,
    caseId: string,
    cursorPosition: CursorPosition,
  ): PresenceData | undefined {
    const key = userPresenceKey(caseId, userId);
    const presence = this.peek(key);

    if (!presence) {
      return undefined;
    }

    const updatedPresence: PresenceData = {
      ...presence,
      cursorPosition,
      lastSeenAt: Date.now(),
      status: PresenceStatus.ACTIVE,
    };

    this.set(key, updatedPresence, this.presenceTtl);
    return updatedPresence;
  }

  /**
   * Heartbeat to keep presence alive
   * @param userId - User identifier
   * @param caseId - Case identifier
   * @returns True if presence was refreshed
   */
  heartbeat(userId: string, caseId: string): boolean {
    const key = userPresenceKey(caseId, userId);
    const presence = this.peek(key);

    if (!presence) {
      return false;
    }

    const updatedPresence: PresenceData = {
      ...presence,
      lastSeenAt: Date.now(),
      status: PresenceStatus.ACTIVE,
    };

    this.set(key, updatedPresence, this.presenceTtl);
    return true;
  }

  /**
   * Set user status explicitly
   * @param userId - User identifier
   * @param caseId - Case identifier
   * @param status - New status
   * @returns Updated presence data or undefined
   */
  setStatus(
    userId: string,
    caseId: string,
    status: PresenceStatusType,
  ): PresenceData | undefined {
    const key = userPresenceKey(caseId, userId);
    const presence = this.peek(key);

    if (!presence) {
      return undefined;
    }

    const updatedPresence: PresenceData = {
      ...presence,
      status,
      lastSeenAt: Date.now(),
    };

    this.set(key, updatedPresence, this.presenceTtl);
    return updatedPresence;
  }

  /**
   * Get list of case IDs where a user is present
   * @param userId - User identifier
   * @returns Array of case IDs
   */
  getUserCases(userId: string): string[] {
    const cases: string[] = [];

    for (const [caseId, userIds] of this.casePresenceIndex.entries()) {
      if (userIds.has(userId)) {
        const key = userPresenceKey(caseId, userId);
        if (this.has(key)) {
          cases.push(caseId);
        }
      }
    }

    return cases;
  }

  /**
   * Get count of active users in a case
   * @param caseId - Case identifier
   * @returns Number of active users
   */
  getActiveUserCount(caseId: string): number {
    const presence = this.getPresence(caseId);
    let count = 0;

    for (const data of presence.values()) {
      if (data.status === PresenceStatus.ACTIVE) {
        count++;
      }
    }

    return count;
  }

  /**
   * Clear all presence for a case
   * @param caseId - Case identifier
   * @returns Number of entries cleared
   */
  clearCasePresence(caseId: string): number {
    let count = 0;
    const userIds = this.casePresenceIndex.get(caseId);

    if (userIds) {
      for (const userId of userIds) {
        const key = userPresenceKey(caseId, userId);
        if (this.delete(key)) {
          count++;
        }
      }
      this.casePresenceIndex.delete(caseId);
    }

    return count;
  }

  /**
   * Get presence statistics
   * @returns Presence statistics
   */
  getPresenceStats(): {
    totalPresenceEntries: number;
    activeCases: number;
    activeUsers: number;
    statusBreakdown: Record<PresenceStatusType, number>;
  } {
    const uniqueUsers = new Set<string>();
    const statusBreakdown: Record<PresenceStatusType, number> = {
      [PresenceStatus.ACTIVE]: 0,
      [PresenceStatus.IDLE]: 0,
      [PresenceStatus.AWAY]: 0,
    };

    for (const presence of this.values()) {
      uniqueUsers.add(presence.userId);
      statusBreakdown[presence.status]++;
    }

    return {
      totalPresenceEntries: this.size,
      activeCases: this.casePresenceIndex.size,
      activeUsers: uniqueUsers.size,
      statusBreakdown,
    };
  }

  /**
   * Purge stale presence entries
   * @returns Number of entries purged
   */
  purgeStalePresence(): number {
    let count = 0;
    const now = Date.now();
    const staleThreshold = this.presenceTtl;

    for (const [key, presence] of this.entries()) {
      if (now - presence.lastSeenAt > staleThreshold) {
        this.delete(key);
        this.casePresenceIndex.get(presence.caseId)?.delete(presence.userId);
        count++;
      }
    }

    // Clean up empty case entries
    for (const [caseId, userIds] of this.casePresenceIndex.entries()) {
      if (userIds.size === 0) {
        this.casePresenceIndex.delete(caseId);
      }
    }

    return count;
  }

  /**
   * Override clear to also clear the index
   */
  override clear(): void {
    super.clear();
    this.casePresenceIndex.clear();
  }
}

/**
 * Singleton presence store instance
 */
let presenceStoreInstance: PresenceStore | null = null;

/**
 * Get the global presence store instance
 * @param config - Optional configuration for first initialization
 * @returns PresenceStore instance
 */
export function getPresenceStore(config?: PresenceStoreConfig): PresenceStore {
  if (!presenceStoreInstance) {
    presenceStoreInstance = new PresenceStore(config);
  }
  return presenceStoreInstance;
}

/**
 * Reset the global presence store (useful for testing)
 */
export function resetPresenceStore(): void {
  if (presenceStoreInstance) {
    presenceStoreInstance.clear();
    presenceStoreInstance = null;
  }
}

export default getPresenceStore;
