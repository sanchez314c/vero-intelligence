/**
 * @fileoverview Barrel export for all search indexes
 * @module @vero/db/search/indexes
 */
// Evidence Index
export { EvidenceDocumentSchema, createEvidenceIndex, getEvidenceIndex, setEvidenceIndex, addEvidence, addEvidenceBatch, removeEvidence, updateEvidence, searchEvidence, suggestEvidence, getEvidenceCount, clearEvidenceIndex, exportEvidenceIndex, importEvidenceIndex, } from "./evidence.index.js";
// Entity Index
export { EntityTypeEnum, EntityDocumentSchema, createEntityIndex, getEntityIndex, setEntityIndex, addEntity, addEntityBatch, removeEntity, updateEntity, searchEntities, searchEntityByName, suggestEntities, getEntitiesByType, getEntityCount, clearEntityIndex, exportEntityIndex, importEntityIndex, } from "./entities.index.js";
// Case Index
export { CaseStatusEnum, CaseDocumentSchema, createCaseIndex, getCaseIndex, setCaseIndex, addCase, addCaseBatch, removeCase, updateCase, searchCases, getCasesByStatus, suggestCases, getCaseCount, clearCaseIndex, exportCaseIndex, importCaseIndex, } from "./cases.index.js";
//# sourceMappingURL=index.js.map