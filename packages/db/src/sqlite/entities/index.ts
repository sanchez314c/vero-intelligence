/**
 * Entity Barrel Export
 *
 * Exports all entity types, schemas, and utilities.
 */

// Import SQL constants for ALL_TABLE_SQL
import { ORGANIZATION_TABLE_SQL } from "./organization.entity.js";
import { USER_TABLE_SQL } from "./user.entity.js";
import { CASE_TABLE_SQL } from "./case.entity.js";
import { EVIDENCE_TABLE_SQL } from "./evidence.entity.js";
import { HYPOTHESIS_TABLE_SQL } from "./hypothesis.entity.js";
import { TIMELINE_EVENT_TABLE_SQL } from "./timeline-event.entity.js";
import { AUDIT_LOG_TABLE_SQL } from "./audit-log.entity.js";

// Organization
export {
  OrganizationSchema,
  OrganizationSettingsSchema,
  CreateOrganizationSchema,
  UpdateOrganizationSchema,
  ORGANIZATION_TABLE_SQL,
  mapRowToOrganization,
  mapOrganizationToRow,
} from "./organization.entity.js";
export type {
  Organization,
  OrganizationSettings,
  CreateOrganization,
  UpdateOrganization,
} from "./organization.entity.js";

// User
export {
  UserSchema,
  UserRoleSchema,
  CreateUserSchema,
  UpdateUserSchema,
  UserPublicSchema,
  USER_ROLES,
  USER_TABLE_SQL,
  mapRowToUser,
  mapUserToRow,
  toPublicUser,
} from "./user.entity.js";
export type {
  User,
  UserRole,
  CreateUser,
  UpdateUser,
  UserPublic,
} from "./user.entity.js";

// Case
export {
  CaseSchema,
  CaseStatusSchema,
  CasePrioritySchema,
  CaseMetadataSchema,
  CreateCaseSchema,
  UpdateCaseSchema,
  CASE_STATUSES,
  CASE_PRIORITIES,
  CASE_TABLE_SQL,
  mapRowToCase,
  mapCaseToRow,
} from "./case.entity.js";
export type {
  Case,
  CaseStatus,
  CasePriority,
  CaseMetadata,
  CreateCase,
  UpdateCase,
} from "./case.entity.js";

// Evidence
export {
  EvidenceSchema,
  EvidenceTypeSchema,
  EvidenceMetadataSchema,
  CreateEvidenceSchema,
  UpdateEvidenceSchema,
  EVIDENCE_TYPES,
  EVIDENCE_TABLE_SQL,
  mapRowToEvidence,
  mapEvidenceToRow,
} from "./evidence.entity.js";
export type {
  Evidence,
  EvidenceType,
  EvidenceMetadata,
  CreateEvidence,
  UpdateEvidence,
} from "./evidence.entity.js";

// Hypothesis
export {
  HypothesisSchema,
  HypothesisStatusSchema,
  CreateHypothesisSchema,
  UpdateHypothesisSchema,
  HYPOTHESIS_STATUSES,
  HYPOTHESIS_TABLE_SQL,
  mapRowToHypothesis,
  mapHypothesisToRow,
  forkHypothesis,
} from "./hypothesis.entity.js";
export type {
  Hypothesis,
  HypothesisStatus,
  CreateHypothesis,
  UpdateHypothesis,
} from "./hypothesis.entity.js";

// Timeline Event
export {
  TimelineEventSchema,
  TimePrecisionSchema,
  CreateTimelineEventSchema,
  UpdateTimelineEventSchema,
  TIME_PRECISIONS,
  TIMELINE_EVENT_TABLE_SQL,
  mapRowToTimelineEvent,
  mapTimelineEventToRow,
  formatEventDate,
} from "./timeline-event.entity.js";
export type {
  TimelineEvent,
  TimePrecision,
  CreateTimelineEvent,
  UpdateTimelineEvent,
} from "./timeline-event.entity.js";

// Audit Log
export {
  AuditLogSchema,
  CreateAuditLogSchema,
  AUDIT_ACTIONS,
  RESOURCE_TYPES,
  AUDIT_LOG_TABLE_SQL,
  mapRowToAuditLog,
  mapAuditLogToRow,
  createAuditEntry,
} from "./audit-log.entity.js";
export type {
  AuditLog,
  AuditAction,
  ResourceType,
  CreateAuditLog,
} from "./audit-log.entity.js";

/**
 * All table SQL definitions in dependency order
 */
export const ALL_TABLE_SQL = [
  { name: "organizations", sql: ORGANIZATION_TABLE_SQL },
  { name: "users", sql: USER_TABLE_SQL },
  { name: "cases", sql: CASE_TABLE_SQL },
  { name: "evidence", sql: EVIDENCE_TABLE_SQL },
  { name: "hypotheses", sql: HYPOTHESIS_TABLE_SQL },
  { name: "timeline_events", sql: TIMELINE_EVENT_TABLE_SQL },
  { name: "audit_logs", sql: AUDIT_LOG_TABLE_SQL },
] as const;
