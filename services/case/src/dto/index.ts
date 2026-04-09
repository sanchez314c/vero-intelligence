/**
 * Case Service DTOs
 *
 * @module @vero/case-service/dto
 */

// Create Case DTO
export {
  CreateCaseDtoSchema,
  type CreateCaseDto,
  validateCreateCaseDto,
  safeValidateCreateCaseDto,
  CreateCaseInputSchema,
  type CreateCaseInput,
} from "./create-case.dto";

// Update Case DTO
export {
  UpdateCaseDtoSchema,
  type UpdateCaseDto,
  validateUpdateCaseDto,
  safeValidateUpdateCaseDto,
  ChangeStatusDtoSchema,
  type ChangeStatusDto,
  validateChangeStatusDto,
  safeValidateChangeStatusDto,
  AssignCaseDtoSchema,
  type AssignCaseDto,
  validateAssignCaseDto,
  safeValidateAssignCaseDto,
} from "./update-case.dto";

// Case Filter DTO
export {
  CaseFilterDtoSchema,
  type CaseFilterDto,
  type CaseFilterWithOffset,
  validateCaseFilterDto,
  safeValidateCaseFilterDto,
  buildCaseFilterSql,
  CASE_SORT_FIELDS,
  type CaseSortField,
  SORT_DIRECTIONS,
  type SortDirection,
} from "./case-filter.dto";

// Case Response DTO
export {
  ApiResponseSchema,
  CaseResponseSchema,
  type CaseResponse,
  CaseSummaryResponseSchema,
  type CaseSummaryResponse,
  PaginationMetaSchema,
  type PaginationMeta,
  CaseListResponseSchema,
  type CaseListResponse,
  StatusHistoryItemSchema,
  type StatusHistoryItem,
  AssignmentHistoryItemSchema,
  type AssignmentHistoryItem,
  CaseWithHistoryResponseSchema,
  type CaseWithHistoryResponse,
  createPaginationMeta,
  toCaseResponse,
  toCaseSummaryResponse,
  CaseErrorCodes,
  type CaseErrorCode,
  createCaseErrorResponse,
  createCaseSuccessResponse,
} from "./case-response.dto";
