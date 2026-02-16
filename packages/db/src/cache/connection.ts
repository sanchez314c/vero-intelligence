/**
 * LRU Cache Connection Manager
 * Provides singleton cache instance with configurable settings
 */

import { LRUCache } from "lru-cache";
import { DEFAULT_TTL } from "./utils/cache-helpers.js";

/**
 * Cache configuration options
 */
export interface CacheConfig {
  maxSize: number;
  defaultTtl: number;
  updateAgeOnGet: boolean;
  updateAgeOnHas: boolean;
  allowStale: boolean;
}

/**
 * Default cache configuration
 */
const DEFAULT_CONFIG: CacheConfig = {
  maxSize: 10000,
  defaultTtl: DEFAULT_TTL.GENERAL,
  updateAgeOnGet: true,
  updateAgeOnHas: false,
  allowStale: false,
};

/**
 * Load configuration from environment variables
 */
function loadConfigFromEnv(): Partial<CacheConfig> {
  const config: Partial<CacheConfig> = {};

  const maxSize = process.env.CACHE_MAX_SIZE;
  if (maxSize) {
    const parsed = parseInt(maxSize, 10);
    if (!isNaN(parsed) && parsed > 0) {
      config.maxSize = parsed;
    }
  }

  const defaultTtl = process.env.CACHE_DEFAULT_TTL;
  if (defaultTtl) {
    const parsed = parseInt(defaultTtl, 10);
    if (!isNaN(parsed) && parsed > 0) {
      config.defaultTtl = parsed;
    }
  }

  return config;
}

/**
 * Cache statistics interface
 */
export interface CacheStats {
  size: number;
  maxSize: number;
  calculatedSize: number;
  hits: number;
  misses: number;
  hitRate: number;
}

/**
 * CacheManager class
 * Manages LRU cache instance with configuration and statistics
 */
export class CacheManager<K extends string = string, V = unknown> {
  protected cache: LRUCache<K, V>;
  protected config: CacheConfig;
  private hits: number = 0;
  private misses: number = 0;

  constructor(customConfig?: Partial<CacheConfig>) {
    const envConfig = loadConfigFromEnv();
    this.config = {
      ...DEFAULT_CONFIG,
      ...envConfig,
      ...customConfig,
    };

    this.cache = new LRUCache<K, V>({
      max: this.config.maxSize,
      ttl: this.config.defaultTtl,
      updateAgeOnGet: this.config.updateAgeOnGet,
      updateAgeOnHas: this.config.updateAgeOnHas,
      allowStale: this.config.allowStale,
    });
  }

  /**
   * Set a value in the cache
   * @param key - Cache key
   * @param value - Value to store
   * @param ttl - Optional TTL in milliseconds
   */
  set(key: K, value: V, ttl?: number): this {
    const options = ttl ? { ttl } : undefined;
    this.cache.set(key, value, options);
    return this;
  }

  /**
   * Get a value from the cache
   * @param key - Cache key
   * @returns Value if found and not expired, undefined otherwise
   */
  get(key: K): V | undefined {
    const value = this.cache.get(key);
    if (value !== undefined) {
      this.hits++;
    } else {
      this.misses++;
    }
    return value;
  }

  /**
   * Check if a key exists in the cache
   * @param key - Cache key
   * @returns True if key exists and is not expired
   */
  has(key: K): boolean {
    return this.cache.has(key);
  }

  /**
   * Delete a key from the cache
   * @param key - Cache key
   * @returns True if key was deleted
   */
  delete(key: K): boolean {
    return this.cache.delete(key);
  }

  /**
   * Clear all entries from the cache
   */
  clear(): void {
    this.cache.clear();
    this.resetStats();
  }

  /**
   * Get the number of items in the cache
   */
  get size(): number {
    return this.cache.size;
  }

  /**
   * Get all keys in the cache
   * @returns Iterator of cache keys
   */
  keys(): IterableIterator<K> {
    return this.cache.keys();
  }

  /**
   * Get all values in the cache
   * @returns Iterator of cache values
   */
  values(): IterableIterator<V> {
    return this.cache.values();
  }

  /**
   * Get all entries in the cache
   * @returns Iterator of [key, value] pairs
   */
  entries(): IterableIterator<[K, V]> {
    return this.cache.entries();
  }

  /**
   * Get remaining TTL for a key
   * @param key - Cache key
   * @returns Remaining TTL in milliseconds, 0 if expired or not found
   */
  getRemainingTtl(key: K): number {
    return this.cache.getRemainingTTL(key);
  }

  /**
   * Peek at a value without updating its age
   * @param key - Cache key
   * @returns Value if found, undefined otherwise
   */
  peek(key: K): V | undefined {
    return this.cache.peek(key);
  }

  /**
   * Reset hit/miss statistics
   */
  resetStats(): void {
    this.hits = 0;
    this.misses = 0;
  }

  /**
   * Get cache statistics
   * @returns Cache statistics object
   */
  getStats(): CacheStats {
    const total = this.hits + this.misses;
    return {
      size: this.cache.size,
      maxSize: this.config.maxSize,
      calculatedSize: this.cache.calculatedSize || 0,
      hits: this.hits,
      misses: this.misses,
      hitRate: total > 0 ? this.hits / total : 0,
    };
  }

  /**
   * Get the current configuration
   * @returns Cache configuration
   */
  getConfig(): Readonly<CacheConfig> {
    return Object.freeze({ ...this.config });
  }

  /**
   * Manually purge stale entries
   */
  purgeStale(): void {
    this.cache.purgeStale();
  }

  /**
   * Execute a callback for each entry
   * @param callback - Function to call for each entry
   */
  forEach(callback: (value: V, key: K, cache: LRUCache<K, V>) => void): void {
    this.cache.forEach(callback);
  }

  /**
   * Get entries as a plain object (for serialization)
   * @returns Object with all cache entries
   */
  toObject(): Record<string, V> {
    const result: Record<string, V> = {};
    for (const [key, value] of this.cache.entries()) {
      result[key as string] = value;
    }
    return result;
  }

  /**
   * Load entries from a plain object
   * @param data - Object with cache entries
   * @param ttl - Optional TTL for all entries
   */
  fromObject(data: Record<string, V>, ttl?: number): void {
    for (const [key, value] of Object.entries(data)) {
      this.set(key as K, value, ttl);
    }
  }

  /**
   * Dump cache contents for debugging
   * @returns Array of cache entries with metadata
   */
  dump(): Array<{ key: K; value: V; remainingTtl: number }> {
    const entries: Array<{ key: K; value: V; remainingTtl: number }> = [];
    for (const [key, value] of this.cache.entries()) {
      entries.push({
        key,
        value,
        remainingTtl: this.getRemainingTtl(key),
      });
    }
    return entries;
  }
}

/**
 * Singleton cache instance
 */
let globalCacheInstance: CacheManager | null = null;

/**
 * Get the global cache instance (singleton)
 * @param config - Optional configuration for first initialization
 * @returns Global CacheManager instance
 */
export function getGlobalCache(config?: Partial<CacheConfig>): CacheManager {
  if (!globalCacheInstance) {
    globalCacheInstance = new CacheManager(config);
  }
  return globalCacheInstance;
}

/**
 * Reset the global cache instance (useful for testing)
 */
export function resetGlobalCache(): void {
  if (globalCacheInstance) {
    globalCacheInstance.clear();
    globalCacheInstance = null;
  }
}

/**
 * Create a new isolated cache instance
 * @param config - Optional configuration
 * @returns New CacheManager instance
 */
export function createCache<K extends string = string, V = unknown>(
  config?: Partial<CacheConfig>,
): CacheManager<K, V> {
  return new CacheManager<K, V>(config);
}

// Default export of singleton getter
export default getGlobalCache;
