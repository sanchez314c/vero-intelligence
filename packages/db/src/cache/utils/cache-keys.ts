/**
 * Cache Key Generation Utilities
 * Provides consistent key patterns for all cache operations
 */

const NAMESPACE_SEPARATOR = ":";

/**
 * Generate a session cache key
 * @param sessionId - Unique session identifier
 * @returns Formatted session key
 */
export function sessionKey(sessionId: string): string {
  if (!sessionId || typeof sessionId !== "string") {
    throw new Error("Invalid sessionId: must be a non-empty string");
  }
  return `session${NAMESPACE_SEPARATOR}${sessionId}`;
}

/**
 * Generate a presence cache key for a case
 * @param caseId - Case identifier for presence tracking
 * @returns Formatted presence key
 */
export function presenceKey(caseId: string): string {
  if (!caseId || typeof caseId !== "string") {
    throw new Error("Invalid caseId: must be a non-empty string");
  }
  return `presence${NAMESPACE_SEPARATOR}${caseId}`;
}

/**
 * Generate a user presence key within a case
 * @param caseId - Case identifier
 * @param userId - User identifier
 * @returns Formatted user presence key
 */
export function userPresenceKey(caseId: string, userId: string): string {
  if (!caseId || typeof caseId !== "string") {
    throw new Error("Invalid caseId: must be a non-empty string");
  }
  if (!userId || typeof userId !== "string") {
    throw new Error("Invalid userId: must be a non-empty string");
  }
  return `presence${NAMESPACE_SEPARATOR}${caseId}${NAMESPACE_SEPARATOR}user${NAMESPACE_SEPARATOR}${userId}`;
}

/**
 * Generate an agent task state cache key
 * @param taskId - Unique task identifier
 * @returns Formatted agent key
 */
export function agentKey(taskId: string): string {
  if (!taskId || typeof taskId !== "string") {
    throw new Error("Invalid taskId: must be a non-empty string");
  }
  return `agent${NAMESPACE_SEPARATOR}${taskId}`;
}

/**
 * Generate an entity cache key
 * @param type - Entity type (e.g., 'user', 'case', 'evidence')
 * @param id - Entity identifier
 * @returns Formatted entity key
 */
export function entityKey(type: string, id: string): string {
  if (!type || typeof type !== "string") {
    throw new Error("Invalid type: must be a non-empty string");
  }
  if (!id || typeof id !== "string") {
    throw new Error("Invalid id: must be a non-empty string");
  }
  return `entity${NAMESPACE_SEPARATOR}${type}${NAMESPACE_SEPARATOR}${id}`;
}

/**
 * Generate a query result cache key
 * @param parts - Components to form the query key
 * @returns Formatted query key
 */
export function queryKey(...parts: string[]): string {
  if (parts.length === 0) {
    throw new Error("At least one part is required for query key");
  }
  const validParts = parts.filter(
    (part) => typeof part === "string" && part.length > 0,
  );
  if (validParts.length === 0) {
    throw new Error("All query key parts must be non-empty strings");
  }
  return `query${NAMESPACE_SEPARATOR}${validParts.join(NAMESPACE_SEPARATOR)}`;
}

/**
 * Generate a namespaced cache key with custom prefix
 * @param prefix - Custom namespace prefix
 * @param identifier - Unique identifier within namespace
 * @returns Formatted namespaced key
 */
export function namespacedKey(prefix: string, identifier: string): string {
  if (!prefix || typeof prefix !== "string") {
    throw new Error("Invalid prefix: must be a non-empty string");
  }
  if (!identifier || typeof identifier !== "string") {
    throw new Error("Invalid identifier: must be a non-empty string");
  }
  return `${prefix}${NAMESPACE_SEPARATOR}${identifier}`;
}

/**
 * Parse a cache key into its components
 * @param key - Cache key to parse
 * @returns Array of key components
 */
export function parseKey(key: string): string[] {
  if (!key || typeof key !== "string") {
    throw new Error("Invalid key: must be a non-empty string");
  }
  return key.split(NAMESPACE_SEPARATOR);
}

/**
 * Extract the prefix/namespace from a cache key
 * @param key - Cache key
 * @returns The prefix/namespace portion
 */
export function extractPrefix(key: string): string {
  const parts = parseKey(key);
  return parts[0] || "";
}

/**
 * Check if a key matches a given prefix
 * @param key - Cache key to check
 * @param prefix - Prefix to match against
 * @returns True if key starts with prefix
 */
export function matchesPrefix(key: string, prefix: string): boolean {
  if (!key || !prefix) {
    return false;
  }
  return key.startsWith(`${prefix}${NAMESPACE_SEPARATOR}`) || key === prefix;
}

/**
 * Cache key prefixes for different data types
 */
export const CacheKeyPrefixes = {
  SESSION: "session",
  PRESENCE: "presence",
  AGENT: "agent",
  ENTITY: "entity",
  QUERY: "query",
} as const;

export type CacheKeyPrefix =
  (typeof CacheKeyPrefixes)[keyof typeof CacheKeyPrefixes];
