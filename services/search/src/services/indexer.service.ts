/**
 * @fileoverview Indexer Service - Index management and reindexing
 * @module @vero/search-service/services/indexer
 */

import { Injectable, Logger } from "@nestjs/common";
import {
  getSearchManager,
  SearchManager,

  // Index operations
  addCase,
  removeCase,
  updateCase,
  clearCaseIndex,
  getCaseCount,
  addEvidence,
  removeEvidence,
  updateEvidence,
  clearEvidenceIndex,
  getEvidenceCount,
  addEntity,
  removeEntity,
  updateEntity,
  clearEntityIndex,
  getEntityCount,

  // Persistence
  loadIndexes,

  // Types
  type EvidenceDocument,
  type EntityDocumentInput,
  type CaseDocumentInput,
} from "@vero/db/search";

import {
  type CaseIndexDocument,
  type EvidenceIndexDocument,
  type EntityIndexDocument,
  type BatchIndexRequest,
  type ReindexRequest,
  type IndexResponse,
  type ReindexResponse,
  type AllIndexStats,
  validateCaseIndexDocument,
  validateEvidenceIndexDocument,
  validateEntityIndexDocument,
} from "../dto/index";

/**
 * IndexerService
 *
 * Manages search index operations:
 * - Adding/updating/removing documents
 * - Batch operations
 * - Reindexing
 * - Index statistics
 * - Persistence (save/load/backup)
 */
@Injectable()
export class IndexerService {
  private readonly logger = new Logger(IndexerService.name);

  /**
   * Gets the search manager instance
   */
  private getManager(): SearchManager {
    return getSearchManager();
  }

  // ==========================================================================
  // Single Document Operations
  // ==========================================================================

  /**
   * Adds a case to the index
   */
  async addCase(document: CaseIndexDocument): Promise<IndexResponse> {
    try {
      const validated = validateCaseIndexDocument(document);
      const caseDoc: CaseDocumentInput = {
        id: validated.id,
        title: validated.title,
        description: validated.description,
        tags: validated.tags,
        status: validated.status,
      };

      addCase(caseDoc);

      this.logger.log(`Indexed case: ${validated.id}`);

      return {
        success: true,
        message: "Case indexed successfully",
        indexed: 1,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Failed to index case: ${document.id}`, error);
      return {
        success: false,
        message: `Failed to index case: ${(error as Error).message}`,
        errors: [{ id: document.id, error: (error as Error).message }],
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Adds evidence to the index
   */
  async addEvidence(document: EvidenceIndexDocument): Promise<IndexResponse> {
    try {
      const validated = validateEvidenceIndexDocument(document);
      const evidenceDoc: EvidenceDocument = {
        id: validated.id,
        caseId: validated.caseId,
        title: validated.title,
        description: validated.description,
        extractedText: validated.extractedText,
        type: validated.type,
      };

      addEvidence(evidenceDoc);

      this.logger.log(`Indexed evidence: ${validated.id}`);

      return {
        success: true,
        message: "Evidence indexed successfully",
        indexed: 1,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Failed to index evidence: ${document.id}`, error);
      return {
        success: false,
        message: `Failed to index evidence: ${(error as Error).message}`,
        errors: [{ id: document.id, error: (error as Error).message }],
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Adds an entity to the index
   */
  async addEntity(document: EntityIndexDocument): Promise<IndexResponse> {
    try {
      const validated = validateEntityIndexDocument(document);
      const entityDoc: EntityDocumentInput = {
        id: validated.id,
        name: validated.name,
        description: validated.description,
        type: validated.type,
        aliases: validated.aliases,
      };

      addEntity(entityDoc);

      this.logger.log(`Indexed entity: ${validated.id}`);

      return {
        success: true,
        message: "Entity indexed successfully",
        indexed: 1,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Failed to index entity: ${document.id}`, error);
      return {
        success: false,
        message: `Failed to index entity: ${(error as Error).message}`,
        errors: [{ id: document.id, error: (error as Error).message }],
        timestamp: new Date().toISOString(),
      };
    }
  }

  // ==========================================================================
  // Update Operations
  // ==========================================================================

  /**
   * Updates a case in the index
   */
  async updateCaseDocument(
    document: CaseIndexDocument,
  ): Promise<IndexResponse> {
    try {
      const validated = validateCaseIndexDocument(document);
      const caseDoc: CaseDocumentInput = {
        id: validated.id,
        title: validated.title,
        description: validated.description,
        tags: validated.tags,
        status: validated.status,
      };

      updateCase(caseDoc);

      this.logger.log(`Updated case: ${validated.id}`);

      return {
        success: true,
        message: "Case updated successfully",
        indexed: 1,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Failed to update case: ${document.id}`, error);
      return {
        success: false,
        message: `Failed to update case: ${(error as Error).message}`,
        errors: [{ id: document.id, error: (error as Error).message }],
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Updates evidence in the index
   */
  async updateEvidenceDocument(
    document: EvidenceIndexDocument,
  ): Promise<IndexResponse> {
    try {
      const validated = validateEvidenceIndexDocument(document);
      const evidenceDoc: EvidenceDocument = {
        id: validated.id,
        caseId: validated.caseId,
        title: validated.title,
        description: validated.description,
        extractedText: validated.extractedText,
        type: validated.type,
      };

      updateEvidence(evidenceDoc);

      this.logger.log(`Updated evidence: ${validated.id}`);

      return {
        success: true,
        message: "Evidence updated successfully",
        indexed: 1,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Failed to update evidence: ${document.id}`, error);
      return {
        success: false,
        message: `Failed to update evidence: ${(error as Error).message}`,
        errors: [{ id: document.id, error: (error as Error).message }],
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Updates an entity in the index
   */
  async updateEntityDocument(
    document: EntityIndexDocument,
  ): Promise<IndexResponse> {
    try {
      const validated = validateEntityIndexDocument(document);
      const entityDoc: EntityDocumentInput = {
        id: validated.id,
        name: validated.name,
        description: validated.description,
        type: validated.type,
        aliases: validated.aliases,
      };

      updateEntity(entityDoc);

      this.logger.log(`Updated entity: ${validated.id}`);

      return {
        success: true,
        message: "Entity updated successfully",
        indexed: 1,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Failed to update entity: ${document.id}`, error);
      return {
        success: false,
        message: `Failed to update entity: ${(error as Error).message}`,
        errors: [{ id: document.id, error: (error as Error).message }],
        timestamp: new Date().toISOString(),
      };
    }
  }

  // ==========================================================================
  // Remove Operations
  // ==========================================================================

  /**
   * Removes a case from the index
   */
  async removeCase(documentId: string): Promise<IndexResponse> {
    try {
      const removed = removeCase(documentId);

      if (removed) {
        this.logger.log(`Removed case: ${documentId}`);
        return {
          success: true,
          message: "Case removed successfully",
          removed: 1,
          timestamp: new Date().toISOString(),
        };
      }

      return {
        success: false,
        message: "Case not found in index",
        removed: 0,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Failed to remove case: ${documentId}`, error);
      return {
        success: false,
        message: `Failed to remove case: ${(error as Error).message}`,
        errors: [{ id: documentId, error: (error as Error).message }],
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Removes evidence from the index
   */
  async removeEvidence(documentId: string): Promise<IndexResponse> {
    try {
      const removed = removeEvidence(documentId);

      if (removed) {
        this.logger.log(`Removed evidence: ${documentId}`);
        return {
          success: true,
          message: "Evidence removed successfully",
          removed: 1,
          timestamp: new Date().toISOString(),
        };
      }

      return {
        success: false,
        message: "Evidence not found in index",
        removed: 0,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Failed to remove evidence: ${documentId}`, error);
      return {
        success: false,
        message: `Failed to remove evidence: ${(error as Error).message}`,
        errors: [{ id: documentId, error: (error as Error).message }],
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Removes an entity from the index
   */
  async removeEntity(documentId: string): Promise<IndexResponse> {
    try {
      const removed = removeEntity(documentId);

      if (removed) {
        this.logger.log(`Removed entity: ${documentId}`);
        return {
          success: true,
          message: "Entity removed successfully",
          removed: 1,
          timestamp: new Date().toISOString(),
        };
      }

      return {
        success: false,
        message: "Entity not found in index",
        removed: 0,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Failed to remove entity: ${documentId}`, error);
      return {
        success: false,
        message: `Failed to remove entity: ${(error as Error).message}`,
        errors: [{ id: documentId, error: (error as Error).message }],
        timestamp: new Date().toISOString(),
      };
    }
  }

  // ==========================================================================
  // Batch Operations
  // ==========================================================================

  /**
   * Performs batch index operation
   */
  async batchIndex(request: BatchIndexRequest): Promise<IndexResponse> {
    const errors: Array<{ id: string; error: string }> = [];
    let indexed = 0;
    let removed = 0;

    try {
      if (request.operation === "remove") {
        // Batch remove
        if (request.ids) {
          for (const id of request.ids) {
            try {
              let success = false;
              switch (request.index) {
                case "cases":
                  success = removeCase(id);
                  break;
                case "evidence":
                  success = removeEvidence(id);
                  break;
                case "entities":
                  success = removeEntity(id);
                  break;
              }
              if (success) {
                removed++;
              }
            } catch (error) {
              errors.push({ id, error: (error as Error).message });
            }
          }
        }

        return {
          success: errors.length === 0,
          message: `Batch remove complete: ${removed} removed`,
          removed,
          errors: errors.length > 0 ? errors : undefined,
          timestamp: new Date().toISOString(),
        };
      }

      // Batch add/update
      if (request.documents) {
        for (const doc of request.documents) {
          try {
            switch (request.index) {
              case "cases": {
                const caseDoc = validateCaseIndexDocument(doc);
                if (request.operation === "update") {
                  updateCase(caseDoc);
                } else {
                  addCase(caseDoc);
                }
                indexed++;
                break;
              }
              case "evidence": {
                const evidenceDoc = validateEvidenceIndexDocument(doc);
                if (request.operation === "update") {
                  updateEvidence(evidenceDoc as EvidenceDocument);
                } else {
                  addEvidence(evidenceDoc as EvidenceDocument);
                }
                indexed++;
                break;
              }
              case "entities": {
                const entityDoc = validateEntityIndexDocument(doc);
                if (request.operation === "update") {
                  updateEntity(entityDoc);
                } else {
                  addEntity(entityDoc);
                }
                indexed++;
                break;
              }
            }
          } catch (error) {
            errors.push({
              id: (doc as { id?: string }).id || "unknown",
              error: (error as Error).message,
            });
          }
        }
      }

      return {
        success: errors.length === 0,
        message: `Batch ${request.operation} complete: ${indexed} indexed`,
        indexed,
        errors: errors.length > 0 ? errors : undefined,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error("Batch operation failed", error);
      return {
        success: false,
        message: `Batch operation failed: ${(error as Error).message}`,
        indexed,
        removed,
        errors: errors.length > 0 ? errors : undefined,
        timestamp: new Date().toISOString(),
      };
    }
  }

  // ==========================================================================
  // Reindex Operations
  // ==========================================================================

  /**
   * Triggers full reindex
   */
  async reindex(request: ReindexRequest): Promise<ReindexResponse> {
    const startTime = Date.now();
    const indexes = request.indexes || ["cases", "evidence", "entities"];
    const results: Record<string, { documentCount: number; duration: number }> =
      {};

    this.logger.log(`Starting reindex for: ${indexes.join(", ")}`);

    try {
      // Clear indexes if requested
      if (request.clear) {
        for (const index of indexes) {
          switch (index) {
            case "cases":
              clearCaseIndex();
              break;
            case "evidence":
              clearEvidenceIndex();
              break;
            case "entities":
              clearEntityIndex();
              break;
          }
        }
        this.logger.log("Cleared existing indexes");
      }

      // Load from backup if specified
      if (request.source === "backup" && request.backupPath) {
        await loadIndexes(request.backupPath);
        this.logger.log(`Loaded indexes from backup: ${request.backupPath}`);
      }

      // Record results
      for (const index of indexes) {
        const indexStartTime = Date.now();
        let documentCount = 0;

        switch (index) {
          case "cases":
            documentCount = getCaseCount();
            break;
          case "evidence":
            documentCount = getEvidenceCount();
            break;
          case "entities":
            documentCount = getEntityCount();
            break;
        }

        results[index] = {
          documentCount,
          duration: Date.now() - indexStartTime,
        };
      }

      const totalDuration = Date.now() - startTime;
      this.logger.log(`Reindex complete in ${totalDuration}ms`);

      return {
        success: true,
        message: "Reindex completed successfully",
        indexes: results,
        totalDuration,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error("Reindex failed", error);
      return {
        success: false,
        message: `Reindex failed: ${(error as Error).message}`,
        indexes: results,
        totalDuration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      };
    }
  }

  // ==========================================================================
  // Statistics
  // ==========================================================================

  /**
   * Gets statistics for all indexes
   */
  async getStats(): Promise<AllIndexStats> {
    const manager = this.getManager();
    const managerStats = manager.getStats();

    return {
      cases: {
        name: "cases",
        documentCount: managerStats.cases.documentCount,
        sizeBytes: managerStats.cases.indexSize,
      },
      evidence: {
        name: "evidence",
        documentCount: managerStats.evidence.documentCount,
        sizeBytes: managerStats.evidence.indexSize,
      },
      entities: {
        name: "entities",
        documentCount: managerStats.entities.documentCount,
        sizeBytes: managerStats.entities.indexSize,
      },
      total: {
        documentCount: managerStats.totalDocuments,
        sizeBytes:
          managerStats.cases.indexSize +
          managerStats.evidence.indexSize +
          managerStats.entities.indexSize,
      },
      lastSaved: managerStats.lastSaved,
      lastLoaded: managerStats.lastLoaded,
    };
  }

  // ==========================================================================
  // Persistence
  // ==========================================================================

  /**
   * Saves all indexes to disk
   */
  async saveIndexes(): Promise<IndexResponse> {
    try {
      const manager = this.getManager();
      const success = await manager.save();

      return {
        success,
        message: success
          ? "Indexes saved successfully"
          : "Failed to save indexes",
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error("Failed to save indexes", error);
      return {
        success: false,
        message: `Failed to save indexes: ${(error as Error).message}`,
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Creates a backup of all indexes
   */
  async backupIndexes(): Promise<{
    success: boolean;
    backupPath?: string;
    message: string;
  }> {
    try {
      const manager = this.getManager();
      const backupPath = await manager.backup();

      if (backupPath) {
        this.logger.log(`Indexes backed up to: ${backupPath}`);
        return {
          success: true,
          backupPath,
          message: "Backup created successfully",
        };
      }

      return {
        success: false,
        message: "Failed to create backup",
      };
    } catch (error) {
      this.logger.error("Failed to backup indexes", error);
      return {
        success: false,
        message: `Failed to backup indexes: ${(error as Error).message}`,
      };
    }
  }
}
