/**
 * Presence Service
 *
 * Tracks user presence across cases, evidence, and other resources
 * Uses LRU cache for efficient presence management
 */

import { Injectable, Logger } from "@nestjs/common";

/**
 * Resource types that can track presence
 */
export const PresenceResourceType = {
  CASE: "CASE",
  EVIDENCE: "EVIDENCE",
  HYPOTHESIS: "HYPOTHESIS",
  GRAPH: "GRAPH",
} as const;

export type PresenceResourceType =
  (typeof PresenceResourceType)[keyof typeof PresenceResourceType];

/**
 * Presence status
 */
export const PresenceStatus = {
  ACTIVE: "active",
  IDLE: "idle",
  AWAY: "away",
} as const;

export type PresenceStatus =
  (typeof PresenceStatus)[keyof typeof PresenceStatus];

/**
 * User presence data
 */
export interface UserPresence {
  userId: string;
  userName: string;
  userAvatarUrl?: string;
  resourceType: PresenceResourceType;
  resourceId: string;
  caseId: string;
  status: PresenceStatus;
  connectionId: string;
  cursorPosition?: {
    x: number;
    y: number;
  };
  viewingSection?: string;
  lastSeenAt: Date;
  joinedAt: Date;
}

/**
 * Presence update event
 */
export interface PresenceUpdateEvent {
  type: "join" | "leave" | "update";
  user: UserPresence;
  resourceType: PresenceResourceType;
  resourceId: string;
  caseId: string;
}

/**
 * Resource presence summary
 */
export interface ResourcePresence {
  resourceType: PresenceResourceType;
  resourceId: string;
  caseId: string;
  users: UserPresence[];
  activeCount: number;
  idleCount: number;
  awayCount: number;
}

/**
 * Presence configuration
 */
export interface PresenceConfig {
  idleTimeoutMs: number;
  awayTimeoutMs: number;
  purgeIntervalMs: number;
  maxPresencePerResource: number;
}

const DEFAULT_CONFIG: PresenceConfig = {
  idleTimeoutMs: 60000, // 1 minute
  awayTimeoutMs: 180000, // 3 minutes
  purgeIntervalMs: 30000, // 30 seconds
  maxPresencePerResource: 50,
};

@Injectable()
export class PresenceService {
  private readonly logger = new Logger(PresenceService.name);

  /** Maps resourceKey -> userId -> presence */
  private presenceMap: Map<string, Map<string, UserPresence>> = new Map();

  /** Maps connectionId -> { resourceKey, userId } for quick disconnect handling */
  private connectionIndex: Map<
    string,
    { resourceKey: string; userId: string }[]
  > = new Map();

  /** Maps userId -> Set of resourceKeys */
  private userResourceIndex: Map<string, Set<string>> = new Map();

  private config: PresenceConfig;
  private purgeInterval: NodeJS.Timeout | null = null;

  /** Event listeners for presence changes */
  private eventListeners: Set<(event: PresenceUpdateEvent) => void> = new Set();

  constructor(config?: Partial<PresenceConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.startPurgeInterval();
  }

  /**
   * Generate a unique resource key
   */
  private getResourceKey(
    resourceType: PresenceResourceType,
    resourceId: string,
  ): string {
    return `${resourceType}:${resourceId}`;
  }

  /**
   * Start periodic purge of stale presence entries
   */
  private startPurgeInterval(): void {
    this.purgeInterval = setInterval(() => {
      this.purgeStalePresence();
    }, this.config.purgeIntervalMs);
  }

  /**
   * Stop the purge interval
   */
  public destroy(): void {
    if (this.purgeInterval) {
      clearInterval(this.purgeInterval);
      this.purgeInterval = null;
    }
    this.presenceMap.clear();
    this.connectionIndex.clear();
    this.userResourceIndex.clear();
    this.eventListeners.clear();
  }

  /**
   * Join a resource (start tracking presence)
   */
  public join(
    userId: string,
    userName: string,
    resourceType: PresenceResourceType,
    resourceId: string,
    caseId: string,
    connectionId: string,
    options?: {
      userAvatarUrl?: string;
      viewingSection?: string;
    },
  ): UserPresence {
    const resourceKey = this.getResourceKey(resourceType, resourceId);
    const now = new Date();

    const presence: UserPresence = {
      userId,
      userName,
      userAvatarUrl: options?.userAvatarUrl,
      resourceType,
      resourceId,
      caseId,
      status: "active",
      connectionId,
      viewingSection: options?.viewingSection,
      lastSeenAt: now,
      joinedAt: now,
    };

    // Initialize resource presence map if needed
    if (!this.presenceMap.has(resourceKey)) {
      this.presenceMap.set(resourceKey, new Map());
    }

    const resourcePresence = this.presenceMap.get(resourceKey)!;

    // Check capacity
    if (
      resourcePresence.size >= this.config.maxPresencePerResource &&
      !resourcePresence.has(userId)
    ) {
      this.logger.warn(
        `Resource ${resourceKey} at capacity, rejecting join from ${userId}`,
      );
      throw new Error("Resource at maximum presence capacity");
    }

    resourcePresence.set(userId, presence);

    // Update connection index
    if (!this.connectionIndex.has(connectionId)) {
      this.connectionIndex.set(connectionId, []);
    }
    this.connectionIndex.get(connectionId)!.push({ resourceKey, userId });

    // Update user resource index
    if (!this.userResourceIndex.has(userId)) {
      this.userResourceIndex.set(userId, new Set());
    }
    this.userResourceIndex.get(userId)!.add(resourceKey);

    // Emit join event
    this.emitEvent({
      type: "join",
      user: presence,
      resourceType,
      resourceId,
      caseId,
    });

    this.logger.debug(`User ${userId} joined ${resourceType}:${resourceId}`);
    return presence;
  }

  /**
   * Leave a resource (stop tracking presence)
   */
  public leave(
    userId: string,
    resourceType: PresenceResourceType,
    resourceId: string,
  ): void {
    const resourceKey = this.getResourceKey(resourceType, resourceId);
    const resourcePresence = this.presenceMap.get(resourceKey);

    if (!resourcePresence) return;

    const presence = resourcePresence.get(userId);
    if (!presence) return;

    // Remove from presence map
    resourcePresence.delete(userId);

    // Clean up empty resource
    if (resourcePresence.size === 0) {
      this.presenceMap.delete(resourceKey);
    }

    // Update user resource index
    this.userResourceIndex.get(userId)?.delete(resourceKey);
    if (this.userResourceIndex.get(userId)?.size === 0) {
      this.userResourceIndex.delete(userId);
    }

    // Remove from connection index
    const connections = this.connectionIndex.get(presence.connectionId);
    if (connections) {
      const index = connections.findIndex(
        (c) => c.resourceKey === resourceKey && c.userId === userId,
      );
      if (index !== -1) {
        connections.splice(index, 1);
      }
      if (connections.length === 0) {
        this.connectionIndex.delete(presence.connectionId);
      }
    }

    // Emit leave event
    this.emitEvent({
      type: "leave",
      user: presence,
      resourceType,
      resourceId,
      caseId: presence.caseId,
    });

    this.logger.debug(`User ${userId} left ${resourceType}:${resourceId}`);
  }

  /**
   * Handle connection disconnect - remove all presence for that connection
   */
  public handleDisconnect(connectionId: string): void {
    const resources = this.connectionIndex.get(connectionId);
    if (!resources) return;

    for (const { resourceKey, userId } of [...resources]) {
      const [resourceType, resourceId] = resourceKey.split(":") as [
        PresenceResourceType,
        string,
      ];
      this.leave(userId, resourceType, resourceId);
    }

    this.connectionIndex.delete(connectionId);
    this.logger.debug(
      `Cleaned up presence for disconnected connection ${connectionId}`,
    );
  }

  /**
   * Update user's heartbeat / activity
   */
  public heartbeat(
    userId: string,
    resourceType: PresenceResourceType,
    resourceId: string,
    options?: {
      cursorPosition?: { x: number; y: number };
      viewingSection?: string;
    },
  ): UserPresence | null {
    const resourceKey = this.getResourceKey(resourceType, resourceId);
    const resourcePresence = this.presenceMap.get(resourceKey);
    const presence = resourcePresence?.get(userId);

    if (!presence) return null;

    presence.lastSeenAt = new Date();
    presence.status = "active";

    if (options?.cursorPosition) {
      presence.cursorPosition = options.cursorPosition;
    }
    if (options?.viewingSection !== undefined) {
      presence.viewingSection = options.viewingSection;
    }

    // Emit update event
    this.emitEvent({
      type: "update",
      user: presence,
      resourceType,
      resourceId,
      caseId: presence.caseId,
    });

    return presence;
  }

  /**
   * Get all users present on a resource
   */
  public getResourcePresence(
    resourceType: PresenceResourceType,
    resourceId: string,
  ): ResourcePresence {
    const resourceKey = this.getResourceKey(resourceType, resourceId);
    const resourcePresence = this.presenceMap.get(resourceKey);

    if (!resourcePresence || resourcePresence.size === 0) {
      return {
        resourceType,
        resourceId,
        caseId: "",
        users: [],
        activeCount: 0,
        idleCount: 0,
        awayCount: 0,
      };
    }

    const users = Array.from(resourcePresence.values());
    const caseId = users[0]?.caseId || "";

    return {
      resourceType,
      resourceId,
      caseId,
      users,
      activeCount: users.filter((u) => u.status === "active").length,
      idleCount: users.filter((u) => u.status === "idle").length,
      awayCount: users.filter((u) => u.status === "away").length,
    };
  }

  /**
   * Get all resources a user is present on
   */
  public getUserPresence(userId: string): UserPresence[] {
    const resourceKeys = this.userResourceIndex.get(userId);
    if (!resourceKeys) return [];

    const presences: UserPresence[] = [];
    for (const resourceKey of resourceKeys) {
      const presence = this.presenceMap.get(resourceKey)?.get(userId);
      if (presence) {
        presences.push(presence);
      }
    }

    return presences;
  }

  /**
   * Get presence for all resources in a case
   */
  public getCasePresence(caseId: string): ResourcePresence[] {
    const result: ResourcePresence[] = [];

    for (const [resourceKey, userMap] of this.presenceMap.entries()) {
      const firstUser = userMap.values().next().value;
      if (firstUser?.caseId === caseId) {
        const [resourceType, resourceId] = resourceKey.split(":") as [
          PresenceResourceType,
          string,
        ];
        result.push(this.getResourcePresence(resourceType, resourceId));
      }
    }

    return result;
  }

  /**
   * Purge stale presence entries and update status
   */
  private purgeStalePresence(): void {
    const now = Date.now();
    let purgedCount = 0;
    let statusChanges = 0;

    for (const [resourceKey, userMap] of this.presenceMap.entries()) {
      const [resourceType, resourceId] = resourceKey.split(":") as [
        PresenceResourceType,
        string,
      ];

      for (const [userId, presence] of userMap.entries()) {
        const timeSinceLastSeen = now - presence.lastSeenAt.getTime();

        // Check if should be purged (completely stale)
        if (timeSinceLastSeen > this.config.awayTimeoutMs * 2) {
          this.leave(userId, resourceType, resourceId);
          purgedCount++;
          continue;
        }

        // Check if status should change to away
        if (
          timeSinceLastSeen > this.config.awayTimeoutMs &&
          presence.status !== "away"
        ) {
          presence.status = "away";
          statusChanges++;
          this.emitEvent({
            type: "update",
            user: presence,
            resourceType,
            resourceId,
            caseId: presence.caseId,
          });
          continue;
        }

        // Check if status should change to idle
        if (
          timeSinceLastSeen > this.config.idleTimeoutMs &&
          presence.status === "active"
        ) {
          presence.status = "idle";
          statusChanges++;
          this.emitEvent({
            type: "update",
            user: presence,
            resourceType,
            resourceId,
            caseId: presence.caseId,
          });
        }
      }
    }

    if (purgedCount > 0 || statusChanges > 0) {
      this.logger.debug(
        `Presence purge: ${purgedCount} purged, ${statusChanges} status changes`,
      );
    }
  }

  /**
   * Add event listener for presence changes
   */
  public onPresenceChange(
    listener: (event: PresenceUpdateEvent) => void,
  ): () => void {
    this.eventListeners.add(listener);
    return () => {
      this.eventListeners.delete(listener);
    };
  }

  /**
   * Emit presence event to all listeners
   */
  private emitEvent(event: PresenceUpdateEvent): void {
    for (const listener of this.eventListeners) {
      try {
        listener(event);
      } catch (error) {
        this.logger.error("Error in presence event listener", error);
      }
    }
  }

  /**
   * Get presence statistics
   */
  public getStats(): {
    totalResources: number;
    totalUsers: number;
    totalConnections: number;
    resourceBreakdown: Record<PresenceResourceType, number>;
    statusBreakdown: Record<PresenceStatus, number>;
  } {
    const uniqueUsers = new Set<string>();
    const resourceBreakdown: Record<PresenceResourceType, number> = {
      CASE: 0,
      EVIDENCE: 0,
      HYPOTHESIS: 0,
      GRAPH: 0,
    };
    const statusBreakdown: Record<PresenceStatus, number> = {
      active: 0,
      idle: 0,
      away: 0,
    };

    for (const [resourceKey, userMap] of this.presenceMap.entries()) {
      const [resourceType] = resourceKey.split(":") as [
        PresenceResourceType,
        string,
      ];
      resourceBreakdown[resourceType] =
        (resourceBreakdown[resourceType] || 0) + 1;

      for (const [userId, presence] of userMap.entries()) {
        uniqueUsers.add(userId);
        statusBreakdown[presence.status]++;
      }
    }

    return {
      totalResources: this.presenceMap.size,
      totalUsers: uniqueUsers.size,
      totalConnections: this.connectionIndex.size,
      resourceBreakdown,
      statusBreakdown,
    };
  }
}
