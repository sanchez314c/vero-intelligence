export enum CaseStatus {
  OPEN = "open",
  IN_PROGRESS = "in_progress",
  PENDING_REVIEW = "pending_review",
  RESOLVED = "resolved",
  CLOSED = "closed",
  ARCHIVED = "archived",
}

export enum CasePriority {
  LOW = "low",
  MEDIUM = "medium",
  HIGH = "high",
  CRITICAL = "critical",
}

export interface Case {
  id: string;
  title: string;
  description: string;
  status: CaseStatus;
  priority: CasePriority;
  assignedTo: string | null;
  tags: string[];
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCaseDto {
  title: string;
  description?: string;
  status?: CaseStatus;
  priority?: CasePriority;
  assignedTo?: string;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

export interface UpdateCaseDto {
  title?: string;
  description?: string;
  status?: CaseStatus;
  priority?: CasePriority;
  assignedTo?: string | null;
  tags?: string[];
  metadata?: Record<string, unknown>;
}
