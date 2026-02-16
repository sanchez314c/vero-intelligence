/**
 * Cache Stores Index
 * Re-exports all cache store modules
 */

// Session Store
export {
  SessionStore,
  SessionData,
  SessionDataSchema,
  SessionInput,
  SessionStoreConfig,
  getSessionStore,
  resetSessionStore,
} from "./session.store.js";

// General Cache Store
export {
  GeneralCache,
  CacheEntry,
  GeneralCacheConfig,
  PatternOptions,
  getGeneralCache,
  resetGeneralCache,
} from "./cache.store.js";

// Presence Store
export {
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
} from "./presence.store.js";

// Agent State Store
export {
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
} from "./agent-state.store.js";
