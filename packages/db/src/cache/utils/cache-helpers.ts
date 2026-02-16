/**
 * Cache Helper Utilities
 * TTL parsing, expiration checking, and caching decorators
 */

/**
 * Duration unit multipliers in milliseconds
 */
const DURATION_MULTIPLIERS: Record<string, number> = {
  ms: 1,
  s: 1000,
  m: 1000 * 60,
  h: 1000 * 60 * 60,
  d: 1000 * 60 * 60 * 24,
  w: 1000 * 60 * 60 * 24 * 7,
};

/**
 * Default TTL values in milliseconds
 */
export const DEFAULT_TTL = {
  SESSION: 1000 * 60 * 30, // 30 minutes
  PRESENCE: 1000 * 60 * 2, // 2 minutes
  AGENT_STATE: 1000 * 60 * 60, // 1 hour
  GENERAL: 1000 * 60 * 15, // 15 minutes
  SHORT: 1000 * 60 * 5, // 5 minutes
  LONG: 1000 * 60 * 60 * 24, // 24 hours
} as const;

/**
 * Parse a duration string into milliseconds
 * Supports formats: '5ms', '30s', '5m', '1h', '1d', '1w'
 * @param duration - Duration string to parse
 * @returns Duration in milliseconds
 * @throws Error if duration format is invalid
 */
export function parseExpiry(duration: string): number {
  if (!duration || typeof duration !== "string") {
    throw new Error("Duration must be a non-empty string");
  }

  const trimmed = duration.trim().toLowerCase();
  const match = trimmed.match(/^(\d+(?:\.\d+)?)\s*(ms|s|m|h|d|w)$/);

  if (!match) {
    throw new Error(
      `Invalid duration format: "${duration}". Use formats like "5ms", "30s", "5m", "1h", "1d", "1w"`,
    );
  }

  const value = parseFloat(match[1]);
  const unit = match[2];
  const multiplier = DURATION_MULTIPLIERS[unit];

  if (value < 0) {
    throw new Error("Duration value must be non-negative");
  }

  if (multiplier === undefined) {
    throw new Error(`Unknown duration unit: "${unit}"`);
  }

  return Math.floor(value * multiplier);
}

/**
 * Check if a timestamp has expired
 * @param expiresAt - Expiration timestamp in milliseconds
 * @returns True if the timestamp is in the past
 */
export function isExpired(expiresAt: number): boolean {
  if (typeof expiresAt !== "number" || isNaN(expiresAt)) {
    return true;
  }
  return Date.now() >= expiresAt;
}

/**
 * Calculate expiration timestamp from TTL
 * @param ttlMs - Time to live in milliseconds
 * @returns Expiration timestamp
 */
export function calculateExpiry(ttlMs: number): number {
  if (typeof ttlMs !== "number" || ttlMs < 0 || isNaN(ttlMs)) {
    throw new Error("TTL must be a non-negative number");
  }
  return Date.now() + ttlMs;
}

/**
 * Get remaining TTL for an expiration timestamp
 * @param expiresAt - Expiration timestamp in milliseconds
 * @returns Remaining time in milliseconds (0 if expired)
 */
export function getRemainingTtl(expiresAt: number): number {
  if (typeof expiresAt !== "number" || isNaN(expiresAt)) {
    return 0;
  }
  const remaining = expiresAt - Date.now();
  return Math.max(0, remaining);
}

/**
 * Format duration in milliseconds to human-readable string
 * @param ms - Duration in milliseconds
 * @returns Human-readable duration string
 */
export function formatDuration(ms: number): string {
  if (typeof ms !== "number" || ms < 0 || isNaN(ms)) {
    return "0ms";
  }

  if (ms < 1000) {
    return `${ms}ms`;
  }
  if (ms < 60000) {
    return `${Math.floor(ms / 1000)}s`;
  }
  if (ms < 3600000) {
    return `${Math.floor(ms / 60000)}m`;
  }
  if (ms < 86400000) {
    return `${Math.floor(ms / 3600000)}h`;
  }
  return `${Math.floor(ms / 86400000)}d`;
}

/**
 * Cache entry metadata interface
 */
export interface CacheEntryMetadata {
  createdAt: number;
  expiresAt: number;
  accessCount: number;
  lastAccessedAt: number;
}

/**
 * Create metadata for a new cache entry
 * @param ttlMs - Time to live in milliseconds
 * @returns Cache entry metadata
 */
export function createEntryMetadata(ttlMs: number): CacheEntryMetadata {
  const now = Date.now();
  return {
    createdAt: now,
    expiresAt: calculateExpiry(ttlMs),
    accessCount: 0,
    lastAccessedAt: now,
  };
}

/**
 * Update metadata on cache access
 * @param metadata - Existing metadata
 * @returns Updated metadata
 */
export function updateAccessMetadata(
  metadata: CacheEntryMetadata,
): CacheEntryMetadata {
  return {
    ...metadata,
    accessCount: metadata.accessCount + 1,
    lastAccessedAt: Date.now(),
  };
}

/**
 * Cache key generator function type
 */
type CacheKeyGenerator<T extends unknown[]> = (...args: T) => string;

/**
 * Cached method descriptor type
 */
interface CachedMethodDescriptor<T> {
  value?: T;
  get?: () => T;
  set?: (value: T) => void;
  configurable?: boolean;
  enumerable?: boolean;
  writable?: boolean;
}

/**
 * In-memory cache for decorator
 */
const decoratorCache = new Map<string, { value: unknown; expiresAt: number }>();

/**
 * Create a method decorator for caching function results
 * @param ttlMs - Time to live in milliseconds
 * @param keyGenerator - Optional custom key generator function
 * @returns Method decorator
 */
export function createCacheDecorator<TArgs extends unknown[]>(
  ttlMs: number,
  keyGenerator?: CacheKeyGenerator<TArgs>,
): MethodDecorator {
  return function (
    target: object,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor,
  ): PropertyDescriptor {
    const originalMethod = descriptor.value as (...args: TArgs) => unknown;

    if (typeof originalMethod !== "function") {
      throw new Error("Cache decorator can only be applied to methods");
    }

    const methodName = String(propertyKey);
    const className = target.constructor.name;

    descriptor.value = function (this: unknown, ...args: TArgs): unknown {
      const cacheKey = keyGenerator
        ? keyGenerator(...args)
        : `${className}.${methodName}:${JSON.stringify(args)}`;

      const cached = decoratorCache.get(cacheKey);
      if (cached && !isExpired(cached.expiresAt)) {
        return cached.value;
      }

      const result = originalMethod.apply(this, args);

      // Handle promises
      if (result instanceof Promise) {
        return result.then((resolvedValue) => {
          decoratorCache.set(cacheKey, {
            value: resolvedValue,
            expiresAt: calculateExpiry(ttlMs),
          });
          return resolvedValue;
        });
      }

      decoratorCache.set(cacheKey, {
        value: result,
        expiresAt: calculateExpiry(ttlMs),
      });

      return result;
    };

    return descriptor;
  };
}

/**
 * Clear all entries from the decorator cache
 */
export function clearDecoratorCache(): void {
  decoratorCache.clear();
}

/**
 * Clear decorator cache entries matching a prefix
 * @param prefix - Key prefix to match
 */
export function clearDecoratorCacheByPrefix(prefix: string): void {
  for (const key of decoratorCache.keys()) {
    if (key.startsWith(prefix)) {
      decoratorCache.delete(key);
    }
  }
}

/**
 * Get decorator cache statistics
 * @returns Cache statistics
 */
export function getDecoratorCacheStats(): { size: number; keys: string[] } {
  return {
    size: decoratorCache.size,
    keys: Array.from(decoratorCache.keys()),
  };
}

/**
 * Debounce cache writes to prevent excessive updates
 * @param fn - Function to debounce
 * @param delayMs - Delay in milliseconds
 * @returns Debounced function
 */
export function debounceCacheWrite<
  T extends (...args: Parameters<T>) => ReturnType<T>,
>(fn: T, delayMs: number): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  return function (this: unknown, ...args: Parameters<T>): void {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(() => {
      fn.apply(this, args);
      timeoutId = null;
    }, delayMs);
  };
}

/**
 * Create a batch invalidation handler
 * @param invalidateFn - Function to call with collected keys
 * @param batchDelayMs - Time to wait before executing batch
 * @returns Function to queue keys for batch invalidation
 */
export function createBatchInvalidator(
  invalidateFn: (keys: string[]) => void,
  batchDelayMs: number = 100,
): (key: string) => void {
  const pendingKeys = new Set<string>();
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  return function queueInvalidation(key: string): void {
    pendingKeys.add(key);

    if (timeoutId === null) {
      timeoutId = setTimeout(() => {
        const keys = Array.from(pendingKeys);
        pendingKeys.clear();
        timeoutId = null;
        invalidateFn(keys);
      }, batchDelayMs);
    }
  };
}
