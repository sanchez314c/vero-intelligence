/**
 * Session Store
 * Manages user session data with automatic expiration
 */

import { z } from "zod";
import { CacheManager, CacheConfig } from "../connection.js";
import { sessionKey } from "../utils/cache-keys.js";
import {
  DEFAULT_TTL,
  calculateExpiry,
  isExpired,
} from "../utils/cache-helpers.js";

/**
 * Session data schema for runtime validation
 */
export const SessionDataSchema = z.object({
  userId: z.string().min(1),
  organizationId: z.string().min(1).optional(),
  roles: z.array(z.string()),
  permissions: z.array(z.string()).optional(),
  metadata: z.record(z.unknown()).optional(),
  createdAt: z.number(),
  expiresAt: z.number(),
  lastActivityAt: z.number().optional(),
});

/**
 * Session data type
 */
export type SessionData = z.infer<typeof SessionDataSchema>;

/**
 * Session creation input (without timestamps)
 */
export interface SessionInput {
  userId: string;
  organizationId?: string;
  roles: string[];
  permissions?: string[];
  metadata?: Record<string, unknown>;
}

/**
 * Session store configuration
 */
export interface SessionStoreConfig extends Partial<CacheConfig> {
  sessionTtl?: number;
  extendOnActivity?: boolean;
}

/**
 * Default session configuration
 */
const DEFAULT_SESSION_CONFIG: Required<
  Pick<SessionStoreConfig, "sessionTtl" | "extendOnActivity">
> = {
  sessionTtl: DEFAULT_TTL.SESSION,
  extendOnActivity: true,
};

/**
 * SessionStore class
 * Manages user sessions with automatic expiration and validation
 */
export class SessionStore extends CacheManager<string, SessionData> {
  private sessionTtl: number;
  private extendOnActivity: boolean;

  constructor(config?: SessionStoreConfig) {
    const { sessionTtl, extendOnActivity, ...cacheConfig } = config || {};

    super({
      ...cacheConfig,
      defaultTtl: sessionTtl ?? DEFAULT_SESSION_CONFIG.sessionTtl,
    });

    this.sessionTtl = sessionTtl ?? DEFAULT_SESSION_CONFIG.sessionTtl;
    this.extendOnActivity =
      extendOnActivity ?? DEFAULT_SESSION_CONFIG.extendOnActivity;
  }

  /**
   * Create and store a new session
   * @param sessionId - Unique session identifier
   * @param input - Session data input
   * @returns Created session data
   */
  setSession(sessionId: string, input: SessionInput): SessionData {
    if (!sessionId || typeof sessionId !== "string") {
      throw new Error("Invalid sessionId: must be a non-empty string");
    }

    const now = Date.now();
    const sessionData: SessionData = {
      userId: input.userId,
      organizationId: input.organizationId,
      roles: input.roles,
      permissions: input.permissions,
      metadata: input.metadata,
      createdAt: now,
      expiresAt: calculateExpiry(this.sessionTtl),
      lastActivityAt: now,
    };

    // Validate session data
    const validated = SessionDataSchema.parse(sessionData);

    const key = sessionKey(sessionId);
    this.set(key, validated, this.sessionTtl);

    return validated;
  }

  /**
   * Retrieve a session by ID
   * @param sessionId - Session identifier
   * @returns Session data if found and valid, undefined otherwise
   */
  getSession(sessionId: string): SessionData | undefined {
    if (!sessionId || typeof sessionId !== "string") {
      return undefined;
    }

    const key = sessionKey(sessionId);
    const session = this.get(key);

    if (!session) {
      return undefined;
    }

    // Check if session has expired based on expiresAt
    if (isExpired(session.expiresAt)) {
      this.delete(key);
      return undefined;
    }

    // Extend session on activity if configured
    if (this.extendOnActivity) {
      const extendedSession: SessionData = {
        ...session,
        expiresAt: calculateExpiry(this.sessionTtl),
        lastActivityAt: Date.now(),
      };
      this.set(key, extendedSession, this.sessionTtl);
      return extendedSession;
    }

    return session;
  }

  /**
   * Delete a session
   * @param sessionId - Session identifier
   * @returns True if session was deleted
   */
  deleteSession(sessionId: string): boolean {
    if (!sessionId || typeof sessionId !== "string") {
      return false;
    }
    const key = sessionKey(sessionId);
    return this.delete(key);
  }

  /**
   * Check if a session exists and is valid
   * @param sessionId - Session identifier
   * @returns True if session exists and is not expired
   */
  hasSession(sessionId: string): boolean {
    if (!sessionId || typeof sessionId !== "string") {
      return false;
    }
    const session = this.getSession(sessionId);
    return session !== undefined;
  }

  /**
   * Update session data without resetting expiration
   * @param sessionId - Session identifier
   * @param updates - Partial session updates
   * @returns Updated session data or undefined if not found
   */
  updateSession(
    sessionId: string,
    updates: Partial<
      Pick<SessionData, "roles" | "permissions" | "metadata" | "organizationId">
    >,
  ): SessionData | undefined {
    const key = sessionKey(sessionId);
    const session = this.peek(key);

    if (!session) {
      return undefined;
    }

    if (isExpired(session.expiresAt)) {
      this.delete(key);
      return undefined;
    }

    const updatedSession: SessionData = {
      ...session,
      ...updates,
      lastActivityAt: Date.now(),
    };

    // Validate updated session
    const validated = SessionDataSchema.parse(updatedSession);

    // Calculate remaining TTL
    const remainingTtl = this.getRemainingTtl(key);
    this.set(key, validated, remainingTtl > 0 ? remainingTtl : this.sessionTtl);

    return validated;
  }

  /**
   * Touch a session to update last activity without retrieving
   * @param sessionId - Session identifier
   * @returns True if session was touched
   */
  touchSession(sessionId: string): boolean {
    const key = sessionKey(sessionId);
    const session = this.peek(key);

    if (!session || isExpired(session.expiresAt)) {
      return false;
    }

    const touchedSession: SessionData = {
      ...session,
      lastActivityAt: Date.now(),
      expiresAt: this.extendOnActivity
        ? calculateExpiry(this.sessionTtl)
        : session.expiresAt,
    };

    const ttl = this.extendOnActivity
      ? this.sessionTtl
      : this.getRemainingTtl(key);
    this.set(key, touchedSession, ttl);

    return true;
  }

  /**
   * Get all sessions for a specific user
   * @param userId - User identifier
   * @returns Array of session entries [sessionId, sessionData]
   */
  getSessionsByUser(userId: string): Array<[string, SessionData]> {
    const sessions: Array<[string, SessionData]> = [];

    for (const [key, session] of this.entries()) {
      if (session.userId === userId && !isExpired(session.expiresAt)) {
        // Extract sessionId from key (session:{sessionId})
        const sessionId = key.replace("session:", "");
        sessions.push([sessionId, session]);
      }
    }

    return sessions;
  }

  /**
   * Invalidate all sessions for a user
   * @param userId - User identifier
   * @returns Number of sessions invalidated
   */
  invalidateUserSessions(userId: string): number {
    let count = 0;
    const keysToDelete: string[] = [];

    for (const [key, session] of this.entries()) {
      if (session.userId === userId) {
        keysToDelete.push(key);
      }
    }

    for (const key of keysToDelete) {
      if (this.delete(key)) {
        count++;
      }
    }

    return count;
  }

  /**
   * Get session statistics
   * @returns Session-specific statistics
   */
  getSessionStats(): {
    totalSessions: number;
    uniqueUsers: number;
    avgSessionAge: number;
  } {
    const userIds = new Set<string>();
    let totalAge = 0;
    let count = 0;
    const now = Date.now();

    for (const session of this.values()) {
      if (!isExpired(session.expiresAt)) {
        userIds.add(session.userId);
        totalAge += now - session.createdAt;
        count++;
      }
    }

    return {
      totalSessions: count,
      uniqueUsers: userIds.size,
      avgSessionAge: count > 0 ? totalAge / count : 0,
    };
  }

  /**
   * Purge all expired sessions
   * @returns Number of sessions purged
   */
  purgeExpiredSessions(): number {
    let count = 0;
    const keysToDelete: string[] = [];

    for (const [key, session] of this.entries()) {
      if (isExpired(session.expiresAt)) {
        keysToDelete.push(key);
      }
    }

    for (const key of keysToDelete) {
      if (this.delete(key)) {
        count++;
      }
    }

    return count;
  }
}

/**
 * Singleton session store instance
 */
let sessionStoreInstance: SessionStore | null = null;

/**
 * Get the global session store instance
 * @param config - Optional configuration for first initialization
 * @returns SessionStore instance
 */
export function getSessionStore(config?: SessionStoreConfig): SessionStore {
  if (!sessionStoreInstance) {
    sessionStoreInstance = new SessionStore(config);
  }
  return sessionStoreInstance;
}

/**
 * Reset the global session store (useful for testing)
 */
export function resetSessionStore(): void {
  if (sessionStoreInstance) {
    sessionStoreInstance.clear();
    sessionStoreInstance = null;
  }
}

export default getSessionStore;
