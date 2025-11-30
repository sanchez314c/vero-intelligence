/**
 * VERO Frontend Types
 * Frontend-specific type definitions
 */

// Re-export core types for convenience
export type {
  Case,
  CaseCreate,
  CaseUpdate,
  CaseStatus,
  CasePriority,
  CaseWithRelations,
  Evidence,
  EvidenceCreate,
  EvidenceType,
  EvidenceWithCustody,
  Hypothesis,
  HypothesisCreate,
  HypothesisUpdate,
  HypothesisStatus,
  User as CoreUser,
} from "@vero/core";

// ==================== Navigation Types ====================

/**
 * Navigation item for sidebar/header
 */
export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon?: string;
  badge?: number | string;
  children?: NavItem[];
  disabled?: boolean;
  external?: boolean;
}

/**
 * Breadcrumb item
 */
export interface BreadcrumbItem {
  label: string;
  href?: string;
  current?: boolean;
}

// ==================== Form Types ====================

/**
 * Form field state
 */
export interface FormFieldState<T = string> {
  value: T;
  error?: string;
  touched: boolean;
  dirty: boolean;
}

/**
 * Generic form state
 */
export type FormState<T extends Record<string, unknown>> = {
  [K in keyof T]: FormFieldState<T[K]>;
};

/**
 * Form validation rule
 */
export interface ValidationRule<T = unknown> {
  validate: (value: T) => boolean;
  message: string;
}

// ==================== Table Types ====================

/**
 * Table column definition
 */
export interface TableColumn<T> {
  id: string;
  header: string;
  accessor: keyof T | ((row: T) => unknown);
  sortable?: boolean;
  filterable?: boolean;
  width?: string | number;
  align?: "left" | "center" | "right";
  render?: (value: unknown, row: T) => React.ReactNode;
}

/**
 * Table sort state
 */
export interface TableSortState {
  column: string | null;
  direction: "asc" | "desc";
}

/**
 * Table filter state
 */
export interface TableFilterState {
  column: string;
  operator:
    | "eq"
    | "ne"
    | "gt"
    | "lt"
    | "gte"
    | "lte"
    | "contains"
    | "startsWith";
  value: unknown;
}

/**
 * Pagination state
 */
export interface PaginationState {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

// ==================== Chart Types ====================

/**
 * Chart data point
 */
export interface ChartDataPoint {
  x: string | number | Date;
  y: number;
  label?: string;
  color?: string;
}

/**
 * Chart series
 */
export interface ChartSeries {
  id: string;
  name: string;
  data: ChartDataPoint[];
  color?: string;
  type?: "line" | "bar" | "area";
}

// ==================== Graph Visualization Types ====================

/**
 * Graph node for visualization
 */
export interface GraphNode {
  id: string;
  label: string;
  type: "entity" | "evidence" | "hypothesis" | "event";
  x?: number;
  y?: number;
  size?: number;
  color?: string;
  data?: Record<string, unknown>;
}

/**
 * Graph edge for visualization
 */
export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  weight?: number;
  type?: string;
  color?: string;
  data?: Record<string, unknown>;
}

/**
 * Graph data for visualization
 */
export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

// ==================== Timeline Types ====================

/**
 * Timeline event for visualization
 */
export interface TimelineEventDisplay {
  id: string;
  title: string;
  description?: string;
  date: Date;
  endDate?: Date;
  type: string;
  color?: string;
  icon?: string;
  linkedItems?: {
    type: "evidence" | "hypothesis" | "entity";
    id: string;
    label: string;
  }[];
}

/**
 * Timeline view mode
 */
export type TimelineViewMode = "day" | "week" | "month" | "year";

// ==================== Evidence Types ====================

/**
 * Evidence tier for display
 */
export interface EvidenceTierInfo {
  tier: 1 | 2 | 3 | 4 | 5;
  label: string;
  description: string;
  weight: number;
  color: string;
}

/**
 * Evidence tiers configuration
 */
export const EVIDENCE_TIERS: Record<number, EvidenceTierInfo> = {
  1: {
    tier: 1,
    label: "Tier 1",
    description: "Peer-reviewed, replicated studies",
    weight: 1.0,
    color: "#22c55e", // Green
  },
  2: {
    tier: 2,
    label: "Tier 2",
    description: "Expert consensus, meta-analyses",
    weight: 0.8,
    color: "#84cc16", // Lime
  },
  3: {
    tier: 3,
    label: "Tier 3",
    description: "Controlled studies, large datasets",
    weight: 0.6,
    color: "#eab308", // Yellow
  },
  4: {
    tier: 4,
    label: "Tier 4",
    description: "Case studies, pilot studies",
    weight: 0.4,
    color: "#f97316", // Orange
  },
  5: {
    tier: 5,
    label: "Tier 5",
    description: "Anecdotal evidence, expert opinion",
    weight: 0.2,
    color: "#ef4444", // Red
  },
};

// ==================== Pattern Severity Types ====================

/**
 * Pattern severity level
 */
export type PatternSeverity = "critical" | "high" | "medium" | "low" | "info";

/**
 * Pattern severity info for display
 */
export interface PatternSeverityInfo {
  level: PatternSeverity;
  label: string;
  description: string;
  color: string;
  icon: string;
}

/**
 * Pattern severity configuration
 */
export const PATTERN_SEVERITIES: Record<PatternSeverity, PatternSeverityInfo> =
  {
    critical: {
      level: "critical",
      label: "Critical",
      description: "Immediate action required",
      color: "#dc2626",
      icon: "alert-circle",
    },
    high: {
      level: "high",
      label: "High",
      description: "Significant concerns",
      color: "#ea580c",
      icon: "alert-triangle",
    },
    medium: {
      level: "medium",
      label: "Medium",
      description: "Notable anomalies",
      color: "#ca8a04",
      icon: "alert",
    },
    low: {
      level: "low",
      label: "Low",
      description: "Minor deviations",
      color: "#65a30d",
      icon: "info",
    },
    info: {
      level: "info",
      label: "Info",
      description: "Observational data points",
      color: "#0891b2",
      icon: "info-circle",
    },
  };

// ==================== Adversarial Mode Types ====================

/**
 * Adversarial dialogue mode
 */
export type AdversarialMode =
  | "steelman"
  | "stress-test"
  | "devils-advocate"
  | "socratic";

/**
 * Adversarial mode info
 */
export interface AdversarialModeInfo {
  mode: AdversarialMode;
  label: string;
  description: string;
  icon: string;
  color: string;
}

/**
 * Adversarial modes configuration
 */
export const ADVERSARIAL_MODES: Record<AdversarialMode, AdversarialModeInfo> = {
  steelman: {
    mode: "steelman",
    label: "Steelman",
    description: "Strengthen arguments with evidence",
    icon: "shield",
    color: "#22c55e",
  },
  "stress-test": {
    mode: "stress-test",
    label: "Stress Test",
    description: "Identify weaknesses and counterexamples",
    icon: "hammer",
    color: "#f97316",
  },
  "devils-advocate": {
    mode: "devils-advocate",
    label: "Devil's Advocate",
    description: "Generate opposing viewpoints",
    icon: "swords",
    color: "#ef4444",
  },
  socratic: {
    mode: "socratic",
    label: "Socratic",
    description: "Probe assumptions through questioning",
    icon: "help-circle",
    color: "#8b5cf6",
  },
};

// ==================== UI Component Types ====================

/**
 * Button variant
 */
export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "link";

/**
 * Button size
 */
export type ButtonSize = "sm" | "md" | "lg";

/**
 * Badge variant
 */
export type BadgeVariant = "default" | "success" | "warning" | "error" | "info";

/**
 * Input state
 */
export type InputState = "default" | "error" | "success" | "disabled";

// ==================== Utility Types ====================

/**
 * Make all properties of T optional recursively
 */
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

/**
 * Extract the element type from an array type
 */
export type ArrayElement<T> = T extends readonly (infer E)[] ? E : never;

/**
 * Make specific keys required
 */
export type RequireKeys<T, K extends keyof T> = T & Required<Pick<T, K>>;

/**
 * Make specific keys optional
 */
export type OptionalKeys<T, K extends keyof T> = Omit<T, K> &
  Partial<Pick<T, K>>;

/**
 * Async function type
 */
export type AsyncFunction<T = void> = () => Promise<T>;

/**
 * Callback function type
 */
export type Callback<T = void> = (value: T) => void;

/**
 * Event handler type
 */
export type EventHandler<E = Event> = (event: E) => void;
