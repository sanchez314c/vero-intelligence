/**
 * Cache Utilities Index
 * Re-exports all cache utility modules
 */

// Cache Keys
export {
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
} from "./cache-keys.js";

// Cache Helpers
export {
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
} from "./cache-helpers.js";
