import { z } from "zod";

/**
 * Case status enumeration representing the lifecycle states of an investigation case
 */
export const CaseStatus = {
  DRAFT: "DRAFT",
  ACTIVE: "ACTIVE",
  CLOSED: "CLOSED",
  ARCHIVED: "ARCHIVED",
} as const;

export type CaseStatus = (typeof CaseStatus)[keyof typeof CaseStatus];

export const CaseStatusSchema = z.enum([
  "DRAFT",
  "ACTIVE",
  "CLOSED",
  "ARCHIVED",
]);

/**
 * Case priority levels for triage and resource allocation
 */
export const CasePriority = {
  LOW: "LOW",
  MEDIUM: "MEDIUM",
  HIGH: "HIGH",
  CRITICAL: "CRITICAL",
} as const;

export type CasePriority = (typeof CasePriority)[keyof typeof CasePriority];

export const CasePrioritySchema = z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]);

/**
 * Core Case entity schema with all required fields
 */
export const CaseSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(500),
  description: z.string().max(10000).optional(),
  status: CaseStatusSchema,
  priority: CasePrioritySchema,
  organizationId: z.string().uuid(),
  createdBy: z.string().uuid(),
  assignedTo: z.array(z.string().uuid()).default([]),
  tags: z.array(z.string().max(50)).default([]),
  metadata: z.record(z.string(), z.unknown()).default({}),
  dueDate: z.coerce.date().optional(),
  closedAt: z.coerce.date().optional(),
  closedBy: z.string().uuid().optional(),
  closureReason: z.string().max(2000).optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type Case = z.infer<typeof CaseSchema>;

/**
 * Schema for creating a new case
 */
export const CaseCreateSchema = z.object({
  title: z.string().min(1).max(500),
  description: z.string().max(10000).optional(),
  status: CaseStatusSchema.default("DRAFT"),
  priority: CasePrioritySchema.default("MEDIUM"),
  organizationId: z.string().uuid(),
  createdBy: z.string().uuid(),
  assignedTo: z.array(z.string().uuid()).default([]),
  tags: z.array(z.string().max(50)).default([]),
  metadata: z.record(z.string(), z.unknown()).default({}),
  dueDate: z.coerce.date().optional(),
});

export type CaseCreate = z.infer<typeof CaseCreateSchema>;

/**
 * Schema for updating an existing case (all fields optional)
 */
export const CaseUpdateSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  description: z.string().max(10000).optional(),
  status: CaseStatusSchema.optional(),
  priority: CasePrioritySchema.optional(),
  assignedTo: z.array(z.string().uuid()).optional(),
  tags: z.array(z.string().max(50)).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  dueDate: z.coerce.date().optional(),
  closedAt: z.coerce.date().optional(),
  closedBy: z.string().uuid().optional(),
  closureReason: z.string().max(2000).optional(),
});

export type CaseUpdate = z.infer<typeof CaseUpdateSchema>;

/**
 * Extended case type with relationship counts for list views
 */
export const CaseWithRelationsSchema = CaseSchema.extend({
  evidenceCount: z.number().int().nonnegative(),
  hypothesisCount: z.number().int().nonnegative(),
  activeHypothesisCount: z.number().int().nonnegative(),
  lastActivityAt: z.coerce.date().optional(),
});

export type CaseWithRelations = z.infer<typeof CaseWithRelationsSchema>;

/**
 * Case summary for dashboard and quick views
 */
export const CaseSummarySchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  status: CaseStatusSchema,
  priority: CasePrioritySchema,
  evidenceCount: z.number().int().nonnegative(),
  hypothesisCount: z.number().int().nonnegative(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type CaseSummary = z.infer<typeof CaseSummarySchema>;
