/**
 * @file audit-query.dto.ts
 * @description DTOs for querying and filtering audit logs
 * @module @vero/admin/dto
 */

import { z } from "zod.js";
import type {
  AuditLog,
  AuditActionType,
  ResourceTypeValue,
} from "../entities/audit-log.entity.js";

/**
 * Audit log query DTO schema for filtering and pagination
 */
export const AuditQueryDtoSchema = z
  .object({
    // Pagination
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(1000).default(50),

    // Time range filters
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),

    // Actor filters
    actorId: z.string().uuid("Invalid actor ID format").optional(),
    actorEmail: z.string().email().optional(),

    // Action filters
    action: z.string().optional(),
    actions: z.array(z.string()).optional(),

    // Resource filters
    resourceType: z.string().optional(),
    resourceTypes: z.array(z.string()).optional(),
    resourceId: z.string().optional(),

    // Organization filter
    organizationId: z
      .string()
      .uuid("Invalid organization ID format")
      .optional(),

    // IP address filter
    ipAddress: z.string().optional(),

    // Text search (searches in action, resourceType, actorEmail)
    search: z.string().max(200).optional(),

    // Sorting
    sortBy: z
      .enum(["timestamp", "action", "actorEmail", "resourceType"])
      .default("timestamp"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return data.startDate <= data.endDate;
      }
      return true;
    },
    { message: "Start date must be before or equal to end date" },
  );

export type AuditQueryDto = z.infer<typeof AuditQueryDtoSchema>;

/**
 * Validates audit query input data
 * @param data - Raw input data
 * @returns Validated AuditQueryDto
 * @throws ZodError if validation fails
 */
export function validateAuditQueryDto(data: unknown): AuditQueryDto {
  return AuditQueryDtoSchema.parse(data);
}

/**
 * Safely validates audit query input data
 * @param data - Raw input data
 * @returns Validation result with success flag and data or error
 */
export function safeValidateAuditQueryDto(
  data: unknown,
): z.SafeParseReturnType<unknown, AuditQueryDto> {
  return AuditQueryDtoSchema.safeParse(data);
}

/**
 * Paginated audit log response interface
 */
export interface PaginatedAuditLogResponse {
  data: AuditLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  filters: {
    startDate?: Date;
    endDate?: Date;
    actorId?: string;
    action?: string;
    resourceType?: string;
    organizationId?: string;
  };
}

/**
 * Audit log export DTO schema
 */
export const AuditExportDtoSchema = z
  .object({
    format: z.enum(["json", "csv", "xlsx"]).default("json"),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    actions: z.array(z.string()).optional(),
    resourceTypes: z.array(z.string()).optional(),
    organizationId: z
      .string()
      .uuid("Invalid organization ID format")
      .optional(),
    includeMetadata: z.boolean().default(false),
    maxRecords: z.number().int().min(1).max(100000).default(10000),
  })
  .refine((data) => data.startDate <= data.endDate, {
    message: "Start date must be before or equal to end date",
  });

export type AuditExportDto = z.infer<typeof AuditExportDtoSchema>;

/**
 * Validates audit export input data
 * @param data - Raw input data
 * @returns Validated AuditExportDto
 * @throws ZodError if validation fails
 */
export function validateAuditExportDto(data: unknown): AuditExportDto {
  return AuditExportDtoSchema.parse(data);
}

/**
 * Audit statistics response interface
 */
export interface AuditStatisticsResponse {
  totalEntries: number;
  entriesByAction: Record<string, number>;
  entriesByResourceType: Record<string, number>;
  entriesByDay: Array<{ date: string; count: number }>;
  topActors: Array<{ actorId: string; actorEmail: string; count: number }>;
  recentFailures: AuditLog[];
}

/**
 * Create audit entry DTO schema (internal use)
 */
export const CreateAuditEntryDtoSchema = z.object({
  actorId: z.string().uuid(),
  actorEmail: z.string().email(),
  action: z.string(),
  resourceType: z.string(),
  resourceId: z.string(),
  previousState: z.record(z.unknown()).optional(),
  newState: z.record(z.unknown()).optional(),
  ipAddress: z.string(),
  userAgent: z.string(),
  organizationId: z.string().uuid().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type CreateAuditEntryDto = z.infer<typeof CreateAuditEntryDtoSchema>;

/**
 * Validates create audit entry input data
 * @param data - Raw input data
 * @returns Validated CreateAuditEntryDto
 * @throws ZodError if validation fails
 */
export function validateCreateAuditEntryDto(
  data: unknown,
): CreateAuditEntryDto {
  return CreateAuditEntryDtoSchema.parse(data);
}
