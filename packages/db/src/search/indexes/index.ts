/**
 * @fileoverview Barrel export for all search indexes
 * @module @vero/db/search/indexes
 */

// Evidence Index
export {
  type EvidenceDocument,
  EvidenceDocumentSchema,
  type EvidenceSearchResult,
  type EvidenceSearchOptions,
  createEvidenceIndex,
  getEvidenceIndex,
  setEvidenceIndex,
  addEvidence,
  addEvidenceBatch,
  removeEvidence,
  updateEvidence,
  searchEvidence,
  suggestEvidence,
  getEvidenceCount,
  clearEvidenceIndex,
  exportEvidenceIndex,
  importEvidenceIndex,
} from "./evidence.index.js";

// Entity Index
export {
  type EntityType,
  EntityTypeEnum,
  type EntityDocument,
  type EntityDocumentInput,
  EntityDocumentSchema,
  type EntitySearchResult,
  type EntitySearchOptions,
  createEntityIndex,
  getEntityIndex,
  setEntityIndex,
  addEntity,
  addEntityBatch,
  removeEntity,
  updateEntity,
  searchEntities,
  searchEntityByName,
  suggestEntities,
  getEntitiesByType,
  getEntityCount,
  clearEntityIndex,
  exportEntityIndex,
  importEntityIndex,
} from "./entities.index.js";

// Case Index
export {
  type CaseStatus,
  CaseStatusEnum,
  type CaseDocument,
  type CaseDocumentInput,
  CaseDocumentSchema,
  type CaseSearchResult,
  type CaseSearchOptions,
  createCaseIndex,
  getCaseIndex,
  setCaseIndex,
  addCase,
  addCaseBatch,
  removeCase,
  updateCase,
  searchCases,
  getCasesByStatus,
  suggestCases,
  getCaseCount,
  clearCaseIndex,
  exportCaseIndex,
  importCaseIndex,
} from "./cases.index.js";
