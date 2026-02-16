/**
 * General Cache Store
 * Provides flexible caching with namespacing and pattern-based operations
 */

import { CacheManager, CacheConfig } from "../connection.js";
import {
  namespacedKey,
  matchesPrefix,
  parseKey,
  CacheKeyPrefixes,
} from "../utils/cache-keys.js";
import { DEFAULT_TTL, parseExpiry } from "../utils/cache-helpers.js";

/**
 * Cache entry wrapper with metadata
 */
export interface CacheEntry<T = unknown> {
  value: T;
  createdAt: number;
  namespace?: string;
  tags?: string[];
}

/**
 * General cache configuration
 */
export interface GeneralCacheConfig extends Partial<CacheConfig> {
  defaultNamespace?: string;
  enableTags?: boolean;
}

/**
 * Pattern matching options
 */
export interface PatternOptions {
  prefix?: string;
  namespace?: string;
  tags?: string[];
}

/**
 * GeneralCache class
 * Provides flexible caching with namespace support and pattern-based operations
 */
export class GeneralCache extends CacheManager<string, CacheEntry> {
  private defaultNamespace: string | undefined;
  private enableTags: boolean;
  private tagIndex: Map<string, Set<string>> = new Map();

  constructor(config?: GeneralCacheConfig) {
    const { defaultNamespace, enableTags, ...cacheConfig } = config || {};
    super(cacheConfig);

    this.defaultNamespace = defaultNamespace;
    this.enableTags = enableTags ?? false;
  }

  /**
   * Build a full cache key with optional namespace
   * @param key - Base key
   * @param namespace - Optional namespace override
   * @returns Full cache key
   */
  private buildKey(key: string, namespace?: string): string {
    const ns = namespace ?? this.defaultNamespace;
    return ns ? namespacedKey(ns, key) : key;
  }

  /**
   * Set a value in the cache
   * @param key - Cache key
   * @param value - Value to store
   * @param options - TTL (number in ms, or string like '5m'), namespace, and tags
   * @returns This instance for chaining
   */
  setItem<T>(
    key: string,
    value: T,
    options?: {
      ttl?: number | string;
      namespace?: string;
      tags?: string[];
    },
  ): this {
    if (!key || typeof key !== "string") {
      throw new Error("Key must be a non-empty string");
    }

    const fullKey = this.buildKey(key, options?.namespace);
    const ttlMs = options?.ttl
      ? typeof options.ttl === "string"
        ? parseExpiry(options.ttl)
        : options.ttl
      : undefined;

    const entry: CacheEntry<T> = {
      value,
      createdAt: Date.now(),
      namespace: options?.namespace ?? this.defaultNamespace,
      tags: options?.tags,
    };

    // Update tag index if enabled
    if (this.enableTags && options?.tags) {
      for (const tag of options.tags) {
        if (!this.tagIndex.has(tag)) {
          this.tagIndex.set(tag, new Set());
        }
        this.tagIndex.get(tag)!.add(fullKey);
      }
    }

    super.set(fullKey, entry as CacheEntry, ttlMs);
    return this;
  }

  /**
   * Get a value from the cache
   * @param key - Cache key
   * @param namespace - Optional namespace override
   * @returns Value if found, undefined otherwise
   */
  getItem<T>(key: string, namespace?: string): T | undefined {
    const fullKey = this.buildKey(key, namespace);
    const entry = super.get(fullKey);
    return entry?.value as T | undefined;
  }

  /**
   * Get a cache entry with metadata
   * @param key - Cache key
   * @param namespace - Optional namespace override
   * @returns Full cache entry if found
   */
  getEntry<T>(key: string, namespace?: string): CacheEntry<T> | undefined {
    const fullKey = this.buildKey(key, namespace);
    return super.get(fullKey) as CacheEntry<T> | undefined;
  }

  /**
   * Delete a key from the cache
   * @param key - Cache key
   * @param namespace - Optional namespace override
   * @returns True if key was deleted
   */
  deleteItem(key: string, namespace?: string): boolean {
    const fullKey = this.buildKey(key, namespace);

    // Remove from tag index
    if (this.enableTags) {
      const entry = super.peek(fullKey);
      if (entry?.tags) {
        for (const tag of entry.tags) {
          this.tagIndex.get(tag)?.delete(fullKey);
        }
      }
    }

    return super.delete(fullKey);
  }

  /**
   * Check if a key exists in the cache
   * @param key - Cache key
   * @param namespace - Optional namespace override
   * @returns True if key exists
   */
  hasItem(key: string, namespace?: string): boolean {
    const fullKey = this.buildKey(key, namespace);
    return super.has(fullKey);
  }

  /**
   * Clear all entries, optionally filtered by prefix
   * @param prefix - Optional prefix to filter by
   */
  clearByPrefix(prefix?: string): number {
    if (!prefix) {
      const size = this.size;
      super.clear();
      this.tagIndex.clear();
      return size;
    }

    let count = 0;
    const keysToDelete: string[] = [];

    for (const key of this.keys()) {
      if (matchesPrefix(key, prefix)) {
        keysToDelete.push(key);
      }
    }

    for (const key of keysToDelete) {
      if (this.enableTags) {
        const entry = super.peek(key);
        if (entry?.tags) {
          for (const tag of entry.tags) {
            this.tagIndex.get(tag)?.delete(key);
          }
        }
      }
      if (super.delete(key)) {
        count++;
      }
    }

    return count;
  }

  /**
   * Clear all entries in a namespace
   * @param namespace - Namespace to clear
   * @returns Number of entries cleared
   */
  clearNamespace(namespace: string): number {
    return this.clearByPrefix(namespace);
  }

  /**
   * Invalidate entries matching a pattern
   * @param pattern - Pattern options to match
   * @returns Number of entries invalidated
   */
  invalidateByPattern(pattern: PatternOptions): number {
    let count = 0;
    const keysToDelete = new Set<string>();

    // Match by prefix
    if (pattern.prefix) {
      for (const key of this.keys()) {
        if (matchesPrefix(key, pattern.prefix)) {
          keysToDelete.add(key);
        }
      }
    }

    // Match by namespace
    if (pattern.namespace) {
      for (const [key, entry] of this.entries()) {
        if (entry.namespace === pattern.namespace) {
          keysToDelete.add(key);
        }
      }
    }

    // Match by tags
    if (pattern.tags && this.enableTags) {
      for (const tag of pattern.tags) {
        const taggedKeys = this.tagIndex.get(tag);
        if (taggedKeys) {
          for (const key of taggedKeys) {
            keysToDelete.add(key);
          }
        }
      }
    }

    // Delete matched keys
    for (const key of keysToDelete) {
      if (this.enableTags) {
        const entry = super.peek(key);
        if (entry?.tags) {
          for (const tag of entry.tags) {
            this.tagIndex.get(tag)?.delete(key);
          }
        }
      }
      if (super.delete(key)) {
        count++;
      }
    }

    return count;
  }

  /**
   * Invalidate all entries with a specific tag
   * @param tag - Tag to invalidate
   * @returns Number of entries invalidated
   */
  invalidateByTag(tag: string): number {
    if (!this.enableTags) {
      return 0;
    }
    return this.invalidateByPattern({ tags: [tag] });
  }

  /**
   * Get all keys matching a prefix
   * @param prefix - Prefix to match
   * @returns Array of matching keys
   */
  getKeysByPrefix(prefix: string): string[] {
    const keys: string[] = [];
    for (const key of this.keys()) {
      if (matchesPrefix(key, prefix)) {
        keys.push(key);
      }
    }
    return keys;
  }

  /**
   * Get all entries in a namespace
   * @param namespace - Namespace to query
   * @returns Map of key to entry
   */
  getEntriesByNamespace<T>(namespace: string): Map<string, CacheEntry<T>> {
    const entries = new Map<string, CacheEntry<T>>();
    for (const [key, entry] of this.entries()) {
      if (entry.namespace === namespace) {
        entries.set(key, entry as CacheEntry<T>);
      }
    }
    return entries;
  }

  /**
   * Get all entries with a specific tag
   * @param tag - Tag to query
   * @returns Map of key to entry
   */
  getEntriesByTag<T>(tag: string): Map<string, CacheEntry<T>> {
    const entries = new Map<string, CacheEntry<T>>();

    if (!this.enableTags) {
      return entries;
    }

    const taggedKeys = this.tagIndex.get(tag);
    if (taggedKeys) {
      for (const key of taggedKeys) {
        const entry = super.peek(key);
        if (entry) {
          entries.set(key, entry as CacheEntry<T>);
        }
      }
    }

    return entries;
  }

  /**
   * Get or set a value with a factory function
   * @param key - Cache key
   * @param factory - Function to create value if not found
   * @param options - Cache options
   * @returns Cached or newly created value
   */
  async getOrSet<T>(
    key: string,
    factory: () => T | Promise<T>,
    options?: {
      ttl?: number | string;
      namespace?: string;
      tags?: string[];
    },
  ): Promise<T> {
    const existing = this.getItem<T>(key, options?.namespace);
    if (existing !== undefined) {
      return existing;
    }

    const value = await factory();
    this.setItem(key, value, options);
    return value;
  }

  /**
   * Get multiple values by keys
   * @param keys - Array of keys
   * @param namespace - Optional namespace
   * @returns Map of key to value
   */
  getMultiple<T>(keys: string[], namespace?: string): Map<string, T> {
    const results = new Map<string, T>();
    for (const key of keys) {
      const value = this.getItem<T>(key, namespace);
      if (value !== undefined) {
        results.set(key, value);
      }
    }
    return results;
  }

  /**
   * Set multiple values
   * @param entries - Map or object of key-value pairs
   * @param options - Cache options applied to all entries
   */
  setMultiple<T>(
    entries: Map<string, T> | Record<string, T>,
    options?: {
      ttl?: number | string;
      namespace?: string;
      tags?: string[];
    },
  ): this {
    const iterable =
      entries instanceof Map ? entries.entries() : Object.entries(entries);
    for (const [key, value] of iterable) {
      this.setItem(key, value, options);
    }
    return this;
  }

  /**
   * Delete multiple keys
   * @param keys - Array of keys
   * @param namespace - Optional namespace
   * @returns Number of keys deleted
   */
  deleteMultiple(keys: string[], namespace?: string): number {
    let count = 0;
    for (const key of keys) {
      if (this.deleteItem(key, namespace)) {
        count++;
      }
    }
    return count;
  }

  /**
   * Get cache statistics including namespace breakdown
   * @returns Extended statistics
   */
  getExtendedStats(): {
    totalEntries: number;
    namespaceBreakdown: Record<string, number>;
    tagBreakdown: Record<string, number>;
  } {
    const namespaceBreakdown: Record<string, number> = {};
    const tagBreakdown: Record<string, number> = {};

    for (const entry of this.values()) {
      const ns = entry.namespace ?? "default";
      namespaceBreakdown[ns] = (namespaceBreakdown[ns] ?? 0) + 1;
    }

    if (this.enableTags) {
      for (const [tag, keys] of this.tagIndex.entries()) {
        tagBreakdown[tag] = keys.size;
      }
    }

    return {
      totalEntries: this.size,
      namespaceBreakdown,
      tagBreakdown,
    };
  }
}

/**
 * Singleton general cache instance
 */
let generalCacheInstance: GeneralCache | null = null;

/**
 * Get the global general cache instance
 * @param config - Optional configuration for first initialization
 * @returns GeneralCache instance
 */
export function getGeneralCache(config?: GeneralCacheConfig): GeneralCache {
  if (!generalCacheInstance) {
    generalCacheInstance = new GeneralCache(config);
  }
  return generalCacheInstance;
}

/**
 * Reset the global general cache (useful for testing)
 */
export function resetGeneralCache(): void {
  if (generalCacheInstance) {
    generalCacheInstance.clearByPrefix();
    generalCacheInstance = null;
  }
}

export default getGeneralCache;
