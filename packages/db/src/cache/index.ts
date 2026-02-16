/**
 * VERO Cache Layer
 * In-Memory LRU Cache with persistence support
 *
 * Provides high-performance caching for:
 * - User sessions with automatic expiration
 * - User presence tracking across cases
 * - Agent task orchestration state
 * - General-purpose caching with namespacing
 *
 * Features:
 * - LRU eviction policy
 * - Configurable TTL per entry
 * - Pattern-based invalidation
 * - Tag-based cache grouping
 * - Automatic disk snapshots
 * - Graceful shutdown persistence
 */

// Core Cache Manager
export {
  CacheManager,
  CacheConfig,
  CacheStats,
  getGlobalCache,
  resetGlobalCache,
  createCache,
} from "./connection.js";

// Cache Stores
export {
  // Session Store
  SessionStore,
  SessionData,
  SessionDataSchema,
  SessionInput,
  SessionStoreConfig,
  getSessionStore,
  resetSessionStore,
  // General Cache
  GeneralCache,
  CacheEntry,
  GeneralCacheConfig,
  PatternOptions,
  getGeneralCache,
  resetGeneralCache,
  // Presence Store
  PresenceStore,
  PresenceData,
  PresenceDataSchema,
  PresenceInput,
  PresenceStatus,
  PresenceStatusType,
  PresenceStoreConfig,
  CursorPosition,
  CursorPositionSchema,
  CasePresenceMap,
  getPresenceStore,
  resetPresenceStore,
  // Agent State Store
  AgentStateStore,
  AgentState,
  AgentStateSchema,
  AgentStateInput,
  AgentTaskStatus,
  AgentTaskStatusType,
  AgentType,
  AgentTypeValue,
  AgentProgress,
  AgentProgressSchema,
  AgentResult,
  AgentResultSchema,
  AgentError,
  AgentErrorSchema,
  AgentStateStoreConfig,
  getAgentStateStore,
  resetAgentStateStore,
} from "./stores/index.js";

// Cache Utilities
export {
  // Key Generation
  sessionKey,
  presenceKey,
  userPresenceKey,
  agentKey,
  entityKey,
  queryKey,
  namespacedKey,
  parseKey,
  extractPrefix,
  matchesPrefix,
  CacheKeyPrefixes,
  CacheKeyPrefix,
  // TTL & Helpers
  DEFAULT_TTL,
  parseExpiry,
  isExpired,
  calculateExpiry,
  getRemainingTtl,
  formatDuration,
  CacheEntryMetadata,
  createEntryMetadata,
  updateAccessMetadata,
  createCacheDecorator,
  clearDecoratorCache,
  clearDecoratorCacheByPrefix,
  getDecoratorCacheStats,
  debounceCacheWrite,
  createBatchInvalidator,
} from "./utils/index.js";

// Persistence
export {
  SnapshotManager,
  SnapshotData,
  SnapshotManagerConfig,
  getSnapshotManager,
  initializeSnapshotManager,
  resetSnapshotManager,
} from "./persistence/index.js";

/**
 * Initialize all cache stores with optional configuration
 * @param options - Configuration options for each store
 */
export function initializeCacheLayer(options?: {
  session?: SessionStoreConfig;
  presence?: PresenceStoreConfig;
  agentState?: AgentStateStoreConfig;
  general?: GeneralCacheConfig;
  snapshot?: SnapshotManagerConfig;
}): {
  session: SessionStore;
  presence: PresenceStore;
  agentState: AgentStateStore;
  general: GeneralCache;
  snapshot: SnapshotManager;
} {
  return {
    session: getSessionStore(options?.session),
    presence: getPresenceStore(options?.presence),
    agentState: getAgentStateStore(options?.agentState),
    general: getGeneralCache(options?.general),
    snapshot: getSnapshotManager(options?.snapshot),
  };
}

/**
 * Reset all cache stores (useful for testing)
 */
export function resetAllCaches(): void {
  resetSessionStore();
  resetPresenceStore();
  resetAgentStateStore();
  resetGeneralCache();
  resetSnapshotManager();
  resetGlobalCache();
}

// Type imports for convenience
import type { SessionStoreConfig } from "./stores/session.store.js";
import type { PresenceStoreConfig } from "./stores/presence.store.js";
import type { AgentStateStoreConfig } from "./stores/agent-state.store.js";
import type { GeneralCacheConfig } from "./stores/cache.store.js";
import type { SnapshotManagerConfig } from "./persistence/snapshot.js";

// Re-export stores for namespace access
import {
  SessionStore,
  getSessionStore,
  resetSessionStore,
} from "./stores/session.store.js";
import {
  PresenceStore,
  getPresenceStore,
  resetPresenceStore,
} from "./stores/presence.store.js";
import {
  AgentStateStore,
  getAgentStateStore,
  resetAgentStateStore,
} from "./stores/agent-state.store.js";
import {
  GeneralCache,
  getGeneralCache,
  resetGeneralCache,
} from "./stores/cache.store.js";
import {
  SnapshotManager,
  getSnapshotManager,
  resetSnapshotManager,
} from "./persistence/snapshot.js";
import { resetGlobalCache } from "./connection.js";
