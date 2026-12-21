/**
 * @fileoverview MiniSearch Search Manager - manages multiple search indexes
 * @module @vero/db/search/connection
 */
import { 
// Evidence index
createEvidenceIndex, getEvidenceIndex, addEvidence, addEvidenceBatch, removeEvidence, searchEvidence, suggestEvidence, getEvidenceCount, clearEvidenceIndex, 
// Entity index
createEntityIndex, getEntityIndex, addEntity, addEntityBatch, removeEntity, searchEntities, suggestEntities, getEntityCount, clearEntityIndex, 
// Case index
createCaseIndex, getCaseIndex, addCase, addCaseBatch, removeCase, searchCases, suggestCases, getCaseCount, clearCaseIndex, } from "./indexes/index.js";
import { saveIndexes, backupIndexes } from "./persistence/save.js";
import { loadIndexes, initializeIndexes, checkIndexesExist, } from "./persistence/load.js";
import { parseQuery, buildQuery, highlightMatches, extractFacets, paginateResults, } from "./utils/search-helpers.js";
// ============================================================================
// Search Manager Class
// ============================================================================
/**
 * SearchManager - Central manager for all MiniSearch indexes
 *
 * Provides a unified interface for:
 * - Managing evidence, entity, and case indexes
 * - Unified search across all indexes
 * - Persistence (save/load) operations
 * - Auto-save functionality
 */
export class SearchManager {
    config;
    initialized = false;
    autoSaveTimer = null;
    lastSaved;
    lastLoaded;
    pendingChanges = false;
    constructor(config = {}) {
        this.config = {
            indexPath: config.indexPath ||
                process.env.SEARCH_INDEX_PATH ||
                "./data/search-indexes",
            autoLoad: config.autoLoad ?? true,
            autoSave: config.autoSave ?? false,
            autoSaveDebounce: config.autoSaveDebounce ?? 5000,
        };
    }
    // ==========================================================================
    // Lifecycle Methods
    // ==========================================================================
    /**
     * Initializes the search manager, optionally loading persisted indexes
     */
    async initialize() {
        if (this.initialized) {
            return;
        }
        // Create fresh indexes
        createEvidenceIndex();
        createEntityIndex();
        createCaseIndex();
        // Load from disk if auto-load is enabled
        if (this.config.autoLoad) {
            const existStatus = await checkIndexesExist(this.config.indexPath);
            const hasAnyIndexes = Object.values(existStatus).some(Boolean);
            if (hasAnyIndexes) {
                const loadResult = await loadIndexes(this.config.indexPath);
                this.lastLoaded = loadResult.timestamp;
            }
        }
        this.initialized = true;
    }
    /**
     * Shuts down the search manager, saving indexes if needed
     */
    async shutdown() {
        if (this.autoSaveTimer) {
            clearTimeout(this.autoSaveTimer);
            this.autoSaveTimer = null;
        }
        if (this.pendingChanges && this.config.autoSave) {
            await this.save();
        }
        this.initialized = false;
    }
    /**
     * Checks if the manager is initialized
     */
    isInitialized() {
        return this.initialized;
    }
    // ==========================================================================
    // Evidence Operations
    // ==========================================================================
    /**
     * Adds evidence to the index
     */
    addEvidence(document) {
        this.ensureInitialized();
        addEvidence(document);
        this.markChanged();
    }
    /**
     * Adds multiple evidence documents
     */
    addEvidenceBatch(documents) {
        this.ensureInitialized();
        addEvidenceBatch(documents);
        this.markChanged();
    }
    /**
     * Removes evidence from the index
     */
    removeEvidence(documentId) {
        this.ensureInitialized();
        const result = removeEvidence(documentId);
        if (result) {
            this.markChanged();
        }
        return result;
    }
    /**
     * Searches the evidence index
     */
    searchEvidence(query, options) {
        this.ensureInitialized();
        return searchEvidence(query, options);
    }
    /**
     * Gets evidence search suggestions
     */
    suggestEvidence(query, limit) {
        this.ensureInitialized();
        return suggestEvidence(query, limit);
    }
    // ==========================================================================
    // Entity Operations
    // ==========================================================================
    /**
     * Adds an entity to the index
     */
    addEntity(document) {
        this.ensureInitialized();
        addEntity(document);
        this.markChanged();
    }
    /**
     * Adds multiple entities
     */
    addEntityBatch(documents) {
        this.ensureInitialized();
        addEntityBatch(documents);
        this.markChanged();
    }
    /**
     * Removes an entity from the index
     */
    removeEntity(documentId) {
        this.ensureInitialized();
        const result = removeEntity(documentId);
        if (result) {
            this.markChanged();
        }
        return result;
    }
    /**
     * Searches the entity index
     */
    searchEntities(query, options) {
        this.ensureInitialized();
        return searchEntities(query, options);
    }
    /**
     * Gets entity search suggestions
     */
    suggestEntities(query, limit) {
        this.ensureInitialized();
        return suggestEntities(query, limit);
    }
    // ==========================================================================
    // Case Operations
    // ==========================================================================
    /**
     * Adds a case to the index
     */
    addCase(document) {
        this.ensureInitialized();
        addCase(document);
        this.markChanged();
    }
    /**
     * Adds multiple cases
     */
    addCaseBatch(documents) {
        this.ensureInitialized();
        addCaseBatch(documents);
        this.markChanged();
    }
    /**
     * Removes a case from the index
     */
    removeCase(documentId) {
        this.ensureInitialized();
        const result = removeCase(documentId);
        if (result) {
            this.markChanged();
        }
        return result;
    }
    /**
     * Searches the case index
     */
    searchCases(query, options) {
        this.ensureInitialized();
        return searchCases(query, options);
    }
    /**
     * Gets case search suggestions
     */
    suggestCases(query, limit) {
        this.ensureInitialized();
        return suggestCases(query, limit);
    }
    // ==========================================================================
    // Unified Search Operations
    // ==========================================================================
    /**
     * Searches across all indexes simultaneously
     */
    search(query, options = {}) {
        this.ensureInitialized();
        const parsed = parseQuery(query);
        const processedQuery = buildQuery(parsed.text);
        const indexes = options.indexes || ["evidence", "entities", "cases"];
        const result = {
            evidence: [],
            entities: [],
            cases: [],
            total: 0,
            query: parsed,
        };
        if (indexes.includes("evidence")) {
            result.evidence = this.searchEvidence(processedQuery, {
                fuzzy: options.fuzzy,
                prefix: options.prefix,
                limit: options.limit,
                offset: options.offset,
            });
        }
        if (indexes.includes("entities")) {
            result.entities = this.searchEntities(processedQuery, {
                fuzzy: options.fuzzy,
                prefix: options.prefix,
                limit: options.limit,
                offset: options.offset,
            });
        }
        if (indexes.includes("cases")) {
            result.cases = this.searchCases(processedQuery, {
                fuzzy: options.fuzzy,
                prefix: options.prefix,
                limit: options.limit,
                offset: options.offset,
            });
        }
        result.total =
            result.evidence.length + result.entities.length + result.cases.length;
        return result;
    }
    /**
     * Gets unified search suggestions from all indexes
     */
    suggest(query, limit = 5) {
        this.ensureInitialized();
        const suggestions = new Map();
        suggestions.set("evidence", this.suggestEvidence(query, limit));
        suggestions.set("entities", this.suggestEntities(query, limit));
        suggestions.set("cases", this.suggestCases(query, limit));
        return suggestions;
    }
    // ==========================================================================
    // Utility Methods
    // ==========================================================================
    /**
     * Highlights matching terms in text
     */
    highlightMatches(text, matches, options) {
        return highlightMatches(text, matches, options);
    }
    /**
     * Extracts facets from search results
     */
    extractFacets(results, field) {
        return extractFacets(results, field);
    }
    /**
     * Paginates search results
     */
    paginateResults(results, page, limit) {
        return paginateResults(results, page, limit);
    }
    // ==========================================================================
    // Index Management
    // ==========================================================================
    /**
     * Clears all indexes
     */
    clearAll() {
        this.ensureInitialized();
        clearEvidenceIndex();
        clearEntityIndex();
        clearCaseIndex();
        this.markChanged();
    }
    /**
     * Clears a specific index
     */
    clearIndex(indexName) {
        this.ensureInitialized();
        switch (indexName) {
            case "evidence":
                clearEvidenceIndex();
                break;
            case "entities":
                clearEntityIndex();
                break;
            case "cases":
                clearCaseIndex();
                break;
        }
        this.markChanged();
    }
    /**
     * Gets statistics for all indexes
     */
    getStats() {
        this.ensureInitialized();
        const evidenceCount = getEvidenceCount();
        const entityCount = getEntityCount();
        const caseCount = getCaseCount();
        // Estimate index sizes (rough approximation)
        const evidenceSize = JSON.stringify(getEvidenceIndex()).length;
        const entitySize = JSON.stringify(getEntityIndex()).length;
        const caseSize = JSON.stringify(getCaseIndex()).length;
        return {
            evidence: { documentCount: evidenceCount, indexSize: evidenceSize },
            entities: { documentCount: entityCount, indexSize: entitySize },
            cases: { documentCount: caseCount, indexSize: caseSize },
            totalDocuments: evidenceCount + entityCount + caseCount,
            lastSaved: this.lastSaved,
            lastLoaded: this.lastLoaded,
        };
    }
    // ==========================================================================
    // Persistence Operations
    // ==========================================================================
    /**
     * Saves all indexes to disk
     */
    async save() {
        this.ensureInitialized();
        const result = await saveIndexes(this.config.indexPath);
        if (result.success) {
            this.lastSaved = result.timestamp;
            this.pendingChanges = false;
        }
        return result.success;
    }
    /**
     * Loads all indexes from disk
     */
    async load() {
        const result = await loadIndexes(this.config.indexPath);
        if (result.success) {
            this.lastLoaded = result.timestamp;
            this.pendingChanges = false;
        }
        return result.success;
    }
    /**
     * Creates a backup of all indexes
     */
    async backup() {
        return backupIndexes(this.config.indexPath);
    }
    /**
     * Re-initializes indexes from disk
     */
    async reload() {
        this.initialized = false;
        clearEvidenceIndex();
        clearEntityIndex();
        clearCaseIndex();
        const result = await initializeIndexes(this.config.indexPath);
        this.initialized = true;
        this.lastLoaded = result.timestamp;
        this.pendingChanges = false;
        return result.success;
    }
    // ==========================================================================
    // Private Methods
    // ==========================================================================
    ensureInitialized() {
        if (!this.initialized) {
            throw new Error("SearchManager not initialized. Call initialize() first.");
        }
    }
    markChanged() {
        this.pendingChanges = true;
        if (this.config.autoSave) {
            this.scheduleAutoSave();
        }
    }
    scheduleAutoSave() {
        if (this.autoSaveTimer) {
            clearTimeout(this.autoSaveTimer);
        }
        this.autoSaveTimer = setTimeout(() => {
            this.save().catch(() => {
                // Log error in production
            });
        }, this.config.autoSaveDebounce);
    }
}
// ============================================================================
// Singleton Instance
// ============================================================================
let defaultManager = null;
/**
 * Gets the default search manager instance
 */
export function getSearchManager() {
    if (!defaultManager) {
        defaultManager = new SearchManager();
    }
    return defaultManager;
}
/**
 * Creates a new search manager with custom configuration
 */
export function createSearchManager(config) {
    return new SearchManager(config);
}
/**
 * Initializes the default search manager
 */
export async function initializeSearchManager(config) {
    if (config) {
        defaultManager = new SearchManager(config);
    }
    const manager = getSearchManager();
    await manager.initialize();
    return manager;
}
//# sourceMappingURL=connection.js.map