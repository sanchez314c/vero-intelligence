import { z } from "zod";

/**
 * Node types for the knowledge graph
 */
export const NodeType = {
  PERSON: "PERSON",
  ORGANIZATION: "ORGANIZATION",
  LOCATION: "LOCATION",
  EVENT: "EVENT",
  DOCUMENT: "DOCUMENT",
  CLAIM: "CLAIM",
} as const;

export type NodeType = (typeof NodeType)[keyof typeof NodeType];

export const NodeTypeSchema = z.enum([
  "PERSON",
  "ORGANIZATION",
  "LOCATION",
  "EVENT",
  "DOCUMENT",
  "CLAIM",
]);

/**
 * Edge types representing relationships between nodes
 */
export const EdgeType = {
  KNOWS: "KNOWS",
  WORKS_FOR: "WORKS_FOR",
  MEMBER_OF: "MEMBER_OF",
  LOCATED_AT: "LOCATED_AT",
  PARTICIPATED_IN: "PARTICIPATED_IN",
  AUTHORED: "AUTHORED",
  MENTIONED_IN: "MENTIONED_IN",
  SUPPORTS: "SUPPORTS",
  CONTRADICTS: "CONTRADICTS",
  RELATED_TO: "RELATED_TO",
  PARENT_OF: "PARENT_OF",
  CHILD_OF: "CHILD_OF",
  SIBLING_OF: "SIBLING_OF",
  SPOUSE_OF: "SPOUSE_OF",
  OWNS: "OWNS",
  CONTROLS: "CONTROLS",
  FUNDED_BY: "FUNDED_BY",
  COMMUNICATED_WITH: "COMMUNICATED_WITH",
  TRAVELED_TO: "TRAVELED_TO",
  PRECEDED_BY: "PRECEDED_BY",
  FOLLOWED_BY: "FOLLOWED_BY",
} as const;

export type EdgeType = (typeof EdgeType)[keyof typeof EdgeType];

export const EdgeTypeSchema = z.enum([
  "KNOWS",
  "WORKS_FOR",
  "MEMBER_OF",
  "LOCATED_AT",
  "PARTICIPATED_IN",
  "AUTHORED",
  "MENTIONED_IN",
  "SUPPORTS",
  "CONTRADICTS",
  "RELATED_TO",
  "PARENT_OF",
  "CHILD_OF",
  "SIBLING_OF",
  "SPOUSE_OF",
  "OWNS",
  "CONTROLS",
  "FUNDED_BY",
  "COMMUNICATED_WITH",
  "TRAVELED_TO",
  "PRECEDED_BY",
  "FOLLOWED_BY",
]);

/**
 * Base node schema with common fields for all node types
 */
export const BaseNodeSchema = z.object({
  id: z.string().uuid(),
  type: NodeTypeSchema,
  label: z.string().min(1).max(500),
  confidence: z.number().min(0).max(1).default(1),
  sourceEvidenceIds: z.array(z.string().uuid()).default([]),
  caseId: z.string().uuid(),
  organizationId: z.string().uuid(),
  metadata: z.record(z.string(), z.unknown()).default({}),
  aliases: z.array(z.string().max(200)).default([]),
  notes: z.string().max(5000).optional(),
  isVerified: z.boolean().default(false),
  verifiedBy: z.string().uuid().optional(),
  verifiedAt: z.coerce.date().optional(),
  createdBy: z.string().uuid(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type BaseNode = z.infer<typeof BaseNodeSchema>;

/**
 * Person node specific fields
 */
export const PersonNodeSchema = BaseNodeSchema.extend({
  type: z.literal("PERSON"),
  properties: z.object({
    firstName: z.string().max(200).optional(),
    lastName: z.string().max(200).optional(),
    middleName: z.string().max(200).optional(),
    dateOfBirth: z.coerce.date().optional(),
    dateOfDeath: z.coerce.date().optional(),
    nationality: z.array(z.string().max(100)).default([]),
    occupation: z.array(z.string().max(200)).default([]),
    affiliations: z.array(z.string().uuid()).default([]),
    identifiers: z
      .array(
        z.object({
          type: z.string(),
          value: z.string(),
          issuingAuthority: z.string().optional(),
        }),
      )
      .default([]),
    contactInfo: z
      .object({
        emails: z.array(z.string().email()).default([]),
        phones: z.array(z.string()).default([]),
        addresses: z.array(z.string()).default([]),
      })
      .optional(),
    socialMedia: z
      .array(
        z.object({
          platform: z.string(),
          handle: z.string(),
          url: z.string().url().optional(),
        }),
      )
      .default([]),
    physicalDescription: z.string().max(2000).optional(),
    imageUrl: z.string().url().optional(),
  }),
});

export type PersonNode = z.infer<typeof PersonNodeSchema>;

/**
 * Organization node specific fields
 */
export const OrganizationNodeSchema = BaseNodeSchema.extend({
  type: z.literal("ORGANIZATION"),
  properties: z.object({
    fullName: z.string().max(500).optional(),
    type: z
      .enum([
        "CORPORATION",
        "GOVERNMENT",
        "NGO",
        "POLITICAL",
        "CRIMINAL",
        "RELIGIOUS",
        "EDUCATIONAL",
        "MILITARY",
        "OTHER",
      ])
      .optional(),
    industry: z.array(z.string().max(200)).default([]),
    founded: z.coerce.date().optional(),
    dissolved: z.coerce.date().optional(),
    headquarters: z.string().max(500).optional(),
    parentOrganizationId: z.string().uuid().optional(),
    subsidiaryIds: z.array(z.string().uuid()).default([]),
    registrationNumber: z.string().optional(),
    registrationCountry: z.string().max(100).optional(),
    website: z.string().url().optional(),
    employeeCount: z.number().int().positive().optional(),
    revenue: z
      .object({
        amount: z.number(),
        currency: z.string().length(3),
        year: z.number().int(),
      })
      .optional(),
    logoUrl: z.string().url().optional(),
  }),
});

export type OrganizationNode = z.infer<typeof OrganizationNodeSchema>;

/**
 * Location node specific fields
 */
export const LocationNodeSchema = BaseNodeSchema.extend({
  type: z.literal("LOCATION"),
  properties: z.object({
    locationType: z
      .enum([
        "COUNTRY",
        "STATE",
        "CITY",
        "ADDRESS",
        "LANDMARK",
        "REGION",
        "COORDINATE",
        "OTHER",
      ])
      .optional(),
    address: z.string().max(1000).optional(),
    city: z.string().max(200).optional(),
    state: z.string().max(200).optional(),
    country: z.string().max(200).optional(),
    postalCode: z.string().max(50).optional(),
    coordinates: z
      .object({
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        altitude: z.number().optional(),
        accuracy: z.number().optional(),
      })
      .optional(),
    timezone: z.string().optional(),
    boundingBox: z
      .object({
        north: z.number(),
        south: z.number(),
        east: z.number(),
        west: z.number(),
      })
      .optional(),
    placeId: z.string().optional(),
    geoJsonUrl: z.string().url().optional(),
  }),
});

export type LocationNode = z.infer<typeof LocationNodeSchema>;

/**
 * Event node specific fields
 */
export const EventNodeSchema = BaseNodeSchema.extend({
  type: z.literal("EVENT"),
  properties: z.object({
    eventType: z
      .enum([
        "MEETING",
        "TRANSACTION",
        "COMMUNICATION",
        "TRAVEL",
        "INCIDENT",
        "ANNOUNCEMENT",
        "LEGAL",
        "OTHER",
      ])
      .optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    isOngoing: z.boolean().default(false),
    locationId: z.string().uuid().optional(),
    participantIds: z.array(z.string().uuid()).default([]),
    outcome: z.string().max(2000).optional(),
    significance: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional(),
    recurringPattern: z.string().optional(),
  }),
});

export type EventNode = z.infer<typeof EventNodeSchema>;

/**
 * Document node specific fields
 */
export const DocumentNodeSchema = BaseNodeSchema.extend({
  type: z.literal("DOCUMENT"),
  properties: z.object({
    documentType: z
      .enum([
        "REPORT",
        "EMAIL",
        "CONTRACT",
        "MEMO",
        "TRANSCRIPT",
        "ARTICLE",
        "FILING",
        "OTHER",
      ])
      .optional(),
    title: z.string().max(500).optional(),
    authorIds: z.array(z.string().uuid()).default([]),
    publishedDate: z.coerce.date().optional(),
    sourceUrl: z.string().url().optional(),
    evidenceId: z.string().uuid().optional(),
    classification: z.string().optional(),
    language: z.string().max(10).optional(),
    pageCount: z.number().int().positive().optional(),
    summary: z.string().max(5000).optional(),
  }),
});

export type DocumentNode = z.infer<typeof DocumentNodeSchema>;

/**
 * Claim node specific fields
 */
export const ClaimNodeSchema = BaseNodeSchema.extend({
  type: z.literal("CLAIM"),
  properties: z.object({
    statement: z.string().max(5000),
    claimType: z
      .enum(["FACT", "ALLEGATION", "OPINION", "PREDICTION", "HYPOTHESIS"])
      .optional(),
    sourceNodeId: z.string().uuid().optional(),
    verificationStatus: z
      .enum(["UNVERIFIED", "VERIFIED", "DISPUTED", "FALSE"])
      .default("UNVERIFIED"),
    supportingEvidenceIds: z.array(z.string().uuid()).default([]),
    contradictingEvidenceIds: z.array(z.string().uuid()).default([]),
    claimDate: z.coerce.date().optional(),
    hypothesisId: z.string().uuid().optional(),
  }),
});

export type ClaimNode = z.infer<typeof ClaimNodeSchema>;

/**
 * Union type for all node types
 */
export const GraphNodeSchema = z.discriminatedUnion("type", [
  PersonNodeSchema,
  OrganizationNodeSchema,
  LocationNodeSchema,
  EventNodeSchema,
  DocumentNodeSchema,
  ClaimNodeSchema,
]);

export type GraphNode = z.infer<typeof GraphNodeSchema>;

/**
 * Edge attributes for relationship metadata
 */
export const EdgeAttributesSchema = z.object({
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  isActive: z.boolean().default(true),
  role: z.string().max(200).optional(),
  description: z.string().max(2000).optional(),
  strength: z.number().min(0).max(1).optional(),
  direction: z
    .enum(["UNIDIRECTIONAL", "BIDIRECTIONAL"])
    .default("UNIDIRECTIONAL"),
  frequency: z.string().optional(),
  amount: z
    .object({
      value: z.number(),
      currency: z.string().length(3),
    })
    .optional(),
});

export type EdgeAttributes = z.infer<typeof EdgeAttributesSchema>;

/**
 * Edge schema representing relationships between nodes
 */
export const EdgeSchema = z.object({
  id: z.string().uuid(),
  sourceId: z.string().uuid(),
  targetId: z.string().uuid(),
  type: EdgeTypeSchema,
  confidence: z.number().min(0).max(1).default(1),
  attributes: EdgeAttributesSchema.default({}),
  sourceEvidenceIds: z.array(z.string().uuid()).default([]),
  caseId: z.string().uuid(),
  organizationId: z.string().uuid(),
  notes: z.string().max(2000).optional(),
  isVerified: z.boolean().default(false),
  verifiedBy: z.string().uuid().optional(),
  verifiedAt: z.coerce.date().optional(),
  createdBy: z.string().uuid(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type Edge = z.infer<typeof EdgeSchema>;

/**
 * Schema for creating a new edge
 */
export const EdgeCreateSchema = z.object({
  sourceId: z.string().uuid(),
  targetId: z.string().uuid(),
  type: EdgeTypeSchema,
  confidence: z.number().min(0).max(1).default(1),
  attributes: EdgeAttributesSchema.optional(),
  sourceEvidenceIds: z.array(z.string().uuid()).default([]),
  caseId: z.string().uuid(),
  organizationId: z.string().uuid(),
  notes: z.string().max(2000).optional(),
  createdBy: z.string().uuid(),
});

export type EdgeCreate = z.infer<typeof EdgeCreateSchema>;

/**
 * Schema for updating an edge
 */
export const EdgeUpdateSchema = z.object({
  type: EdgeTypeSchema.optional(),
  confidence: z.number().min(0).max(1).optional(),
  attributes: EdgeAttributesSchema.partial().optional(),
  sourceEvidenceIds: z.array(z.string().uuid()).optional(),
  notes: z.string().max(2000).optional(),
  isVerified: z.boolean().optional(),
  verifiedBy: z.string().uuid().optional(),
  verifiedAt: z.coerce.date().optional(),
});

export type EdgeUpdate = z.infer<typeof EdgeUpdateSchema>;

/**
 * Graph query options for traversal and filtering
 */
export const GraphQueryOptionsSchema = z.object({
  nodeTypes: z.array(NodeTypeSchema).optional(),
  edgeTypes: z.array(EdgeTypeSchema).optional(),
  minConfidence: z.number().min(0).max(1).optional(),
  maxDepth: z.number().int().positive().max(10).default(3),
  includeUnverified: z.boolean().default(true),
  startNodeId: z.string().uuid().optional(),
  limit: z.number().int().positive().max(1000).default(100),
});

export type GraphQueryOptions = z.infer<typeof GraphQueryOptionsSchema>;

/**
 * Complete graph structure for a case
 */
export const GraphSchema = z.object({
  caseId: z.string().uuid(),
  nodes: z.array(GraphNodeSchema),
  edges: z.array(EdgeSchema),
  metadata: z.object({
    nodeCount: z.number().int().nonnegative(),
    edgeCount: z.number().int().nonnegative(),
    lastUpdated: z.coerce.date(),
  }),
});

export type Graph = z.infer<typeof GraphSchema>;
