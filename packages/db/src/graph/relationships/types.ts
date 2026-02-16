/**
 * Relationship Type Constants and Schemas
 * Defines all edge types in the investigation graph
 */

import { z } from "zod";

/**
 * Base edge attributes shared by all relationships
 */
export const BaseEdgeAttributesSchema = z.object({
  id: z.string().uuid(),
  confidence: z.number().min(0).max(100).default(50),
  source: z.string().optional(),
  notes: z.string().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type BaseEdgeAttributes = z.infer<typeof BaseEdgeAttributesSchema>;

/**
 * Relationship type constants
 */
export const RELATIONSHIP_TYPES = {
  // Person-to-Person relationships
  KNOWS: "KNOWS",
  RELATED_TO: "RELATED_TO",

  // Person-to-Organization relationships
  WORKS_FOR: "WORKS_FOR",
  MEMBER_OF: "MEMBER_OF",
  OWNS: "OWNS",
  FOUNDED: "FOUNDED",

  // Entity-to-Location relationships
  LOCATED_AT: "LOCATED_AT",
  RESIDES_AT: "RESIDES_AT",
  VISITED: "VISITED",

  // Event relationships
  OCCURRED_AT: "OCCURRED_AT",
  PARTICIPATED_IN: "PARTICIPATED_IN",
  WITNESSED: "WITNESSED",
  ORGANIZED: "ORGANIZED",

  // Document relationships
  MENTIONS: "MENTIONS",
  AUTHORED: "AUTHORED",
  RECEIVED: "RECEIVED",

  // Claim relationships
  SUPPORTS: "SUPPORTS",
  CONTRADICTS: "CONTRADICTS",
  DERIVED_FROM: "DERIVED_FROM",
} as const;

export type RelationshipType =
  (typeof RELATIONSHIP_TYPES)[keyof typeof RELATIONSHIP_TYPES];

/**
 * Relationship type schemas with specific attributes
 */

export const KnowsAttributesSchema = BaseEdgeAttributesSchema.extend({
  relationshipType: z.literal(RELATIONSHIP_TYPES.KNOWS),
  since: z.string().datetime().optional(),
  nature: z
    .enum(["professional", "personal", "family", "unknown"])
    .default("unknown"),
  strength: z
    .enum(["strong", "moderate", "weak", "unknown"])
    .default("unknown"),
});
export type KnowsAttributes = z.infer<typeof KnowsAttributesSchema>;

export const RelatedToAttributesSchema = BaseEdgeAttributesSchema.extend({
  relationshipType: z.literal(RELATIONSHIP_TYPES.RELATED_TO),
  relation: z.string().optional(),
});
export type RelatedToAttributes = z.infer<typeof RelatedToAttributesSchema>;

export const WorksForAttributesSchema = BaseEdgeAttributesSchema.extend({
  relationshipType: z.literal(RELATIONSHIP_TYPES.WORKS_FOR),
  role: z.string().optional(),
  department: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  current: z.boolean().default(true),
});
export type WorksForAttributes = z.infer<typeof WorksForAttributesSchema>;

export const MemberOfAttributesSchema = BaseEdgeAttributesSchema.extend({
  relationshipType: z.literal(RELATIONSHIP_TYPES.MEMBER_OF),
  role: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  current: z.boolean().default(true),
});
export type MemberOfAttributes = z.infer<typeof MemberOfAttributesSchema>;

export const OwnsAttributesSchema = BaseEdgeAttributesSchema.extend({
  relationshipType: z.literal(RELATIONSHIP_TYPES.OWNS),
  percentage: z.number().min(0).max(100).optional(),
  acquisitionDate: z.string().datetime().optional(),
  ownershipType: z
    .enum(["direct", "indirect", "beneficial", "unknown"])
    .default("unknown"),
});
export type OwnsAttributes = z.infer<typeof OwnsAttributesSchema>;

export const FoundedAttributesSchema = BaseEdgeAttributesSchema.extend({
  relationshipType: z.literal(RELATIONSHIP_TYPES.FOUNDED),
  role: z.enum(["founder", "co-founder", "investor"]).default("founder"),
  foundedDate: z.string().datetime().optional(),
});
export type FoundedAttributes = z.infer<typeof FoundedAttributesSchema>;

export const LocatedAtAttributesSchema = BaseEdgeAttributesSchema.extend({
  relationshipType: z.literal(RELATIONSHIP_TYPES.LOCATED_AT),
  locationType: z
    .enum(["headquarters", "branch", "office", "residence", "other"])
    .default("other"),
  since: z.string().datetime().optional(),
  until: z.string().datetime().optional(),
});
export type LocatedAtAttributes = z.infer<typeof LocatedAtAttributesSchema>;

export const ResidesAtAttributesSchema = BaseEdgeAttributesSchema.extend({
  relationshipType: z.literal(RELATIONSHIP_TYPES.RESIDES_AT),
  since: z.string().datetime().optional(),
  until: z.string().datetime().optional(),
  current: z.boolean().default(true),
});
export type ResidesAtAttributes = z.infer<typeof ResidesAtAttributesSchema>;

export const VisitedAttributesSchema = BaseEdgeAttributesSchema.extend({
  relationshipType: z.literal(RELATIONSHIP_TYPES.VISITED),
  visitDate: z.string().datetime().optional(),
  duration: z.string().optional(),
  purpose: z.string().optional(),
});
export type VisitedAttributes = z.infer<typeof VisitedAttributesSchema>;

export const OccurredAtAttributesSchema = BaseEdgeAttributesSchema.extend({
  relationshipType: z.literal(RELATIONSHIP_TYPES.OCCURRED_AT),
  preciseLocation: z.string().optional(),
});
export type OccurredAtAttributes = z.infer<typeof OccurredAtAttributesSchema>;

export const ParticipatedInAttributesSchema = BaseEdgeAttributesSchema.extend({
  relationshipType: z.literal(RELATIONSHIP_TYPES.PARTICIPATED_IN),
  role: z.string().optional(),
  contribution: z.string().optional(),
});
export type ParticipatedInAttributes = z.infer<
  typeof ParticipatedInAttributesSchema
>;

export const WitnessedAttributesSchema = BaseEdgeAttributesSchema.extend({
  relationshipType: z.literal(RELATIONSHIP_TYPES.WITNESSED),
  testimony: z.string().optional(),
  credibility: z.number().min(0).max(100).optional(),
});
export type WitnessedAttributes = z.infer<typeof WitnessedAttributesSchema>;

export const OrganizedAttributesSchema = BaseEdgeAttributesSchema.extend({
  relationshipType: z.literal(RELATIONSHIP_TYPES.ORGANIZED),
  role: z.string().optional(),
});
export type OrganizedAttributes = z.infer<typeof OrganizedAttributesSchema>;

export const MentionsAttributesSchema = BaseEdgeAttributesSchema.extend({
  relationshipType: z.literal(RELATIONSHIP_TYPES.MENTIONS),
  context: z.string().optional(),
  sentiment: z
    .enum(["positive", "negative", "neutral", "unknown"])
    .default("unknown"),
  frequency: z.number().int().positive().optional(),
  excerpts: z.array(z.string()).default([]),
});
export type MentionsAttributes = z.infer<typeof MentionsAttributesSchema>;

export const AuthoredAttributesSchema = BaseEdgeAttributesSchema.extend({
  relationshipType: z.literal(RELATIONSHIP_TYPES.AUTHORED),
  role: z
    .enum(["author", "co-author", "contributor", "editor"])
    .default("author"),
});
export type AuthoredAttributes = z.infer<typeof AuthoredAttributesSchema>;

export const ReceivedAttributesSchema = BaseEdgeAttributesSchema.extend({
  relationshipType: z.literal(RELATIONSHIP_TYPES.RECEIVED),
  receivedDate: z.string().datetime().optional(),
  method: z
    .enum(["email", "mail", "hand", "electronic", "unknown"])
    .default("unknown"),
});
export type ReceivedAttributes = z.infer<typeof ReceivedAttributesSchema>;

export const SupportsAttributesSchema = BaseEdgeAttributesSchema.extend({
  relationshipType: z.literal(RELATIONSHIP_TYPES.SUPPORTS),
  strength: z.enum(["strong", "moderate", "weak"]).default("moderate"),
  reasoning: z.string().optional(),
});
export type SupportsAttributes = z.infer<typeof SupportsAttributesSchema>;

export const ContradictsAttributesSchema = BaseEdgeAttributesSchema.extend({
  relationshipType: z.literal(RELATIONSHIP_TYPES.CONTRADICTS),
  strength: z.enum(["strong", "moderate", "weak"]).default("moderate"),
  reasoning: z.string().optional(),
});
export type ContradictsAttributes = z.infer<typeof ContradictsAttributesSchema>;

export const DerivedFromAttributesSchema = BaseEdgeAttributesSchema.extend({
  relationshipType: z.literal(RELATIONSHIP_TYPES.DERIVED_FROM),
  derivationType: z
    .enum(["inference", "deduction", "extraction", "analysis"])
    .default("inference"),
  reasoning: z.string().optional(),
});
export type DerivedFromAttributes = z.infer<typeof DerivedFromAttributesSchema>;

/**
 * Union type of all edge attributes
 */
export type EdgeAttributes =
  | KnowsAttributes
  | RelatedToAttributes
  | WorksForAttributes
  | MemberOfAttributes
  | OwnsAttributes
  | FoundedAttributes
  | LocatedAtAttributes
  | ResidesAtAttributes
  | VisitedAttributes
  | OccurredAtAttributes
  | ParticipatedInAttributes
  | WitnessedAttributes
  | OrganizedAttributes
  | MentionsAttributes
  | AuthoredAttributes
  | ReceivedAttributes
  | SupportsAttributes
  | ContradictsAttributes
  | DerivedFromAttributes;

/**
 * Schema mapping for validation
 */
export const RELATIONSHIP_SCHEMAS: Record<
  RelationshipType,
  z.ZodType<EdgeAttributes>
> = {
  [RELATIONSHIP_TYPES.KNOWS]:
    KnowsAttributesSchema as z.ZodType<EdgeAttributes>,
  [RELATIONSHIP_TYPES.RELATED_TO]:
    RelatedToAttributesSchema as z.ZodType<EdgeAttributes>,
  [RELATIONSHIP_TYPES.WORKS_FOR]:
    WorksForAttributesSchema as z.ZodType<EdgeAttributes>,
  [RELATIONSHIP_TYPES.MEMBER_OF]:
    MemberOfAttributesSchema as z.ZodType<EdgeAttributes>,
  [RELATIONSHIP_TYPES.OWNS]: OwnsAttributesSchema as z.ZodType<EdgeAttributes>,
  [RELATIONSHIP_TYPES.FOUNDED]:
    FoundedAttributesSchema as z.ZodType<EdgeAttributes>,
  [RELATIONSHIP_TYPES.LOCATED_AT]:
    LocatedAtAttributesSchema as z.ZodType<EdgeAttributes>,
  [RELATIONSHIP_TYPES.RESIDES_AT]:
    ResidesAtAttributesSchema as z.ZodType<EdgeAttributes>,
  [RELATIONSHIP_TYPES.VISITED]:
    VisitedAttributesSchema as z.ZodType<EdgeAttributes>,
  [RELATIONSHIP_TYPES.OCCURRED_AT]:
    OccurredAtAttributesSchema as z.ZodType<EdgeAttributes>,
  [RELATIONSHIP_TYPES.PARTICIPATED_IN]:
    ParticipatedInAttributesSchema as z.ZodType<EdgeAttributes>,
  [RELATIONSHIP_TYPES.WITNESSED]:
    WitnessedAttributesSchema as z.ZodType<EdgeAttributes>,
  [RELATIONSHIP_TYPES.ORGANIZED]:
    OrganizedAttributesSchema as z.ZodType<EdgeAttributes>,
  [RELATIONSHIP_TYPES.MENTIONS]:
    MentionsAttributesSchema as z.ZodType<EdgeAttributes>,
  [RELATIONSHIP_TYPES.AUTHORED]:
    AuthoredAttributesSchema as z.ZodType<EdgeAttributes>,
  [RELATIONSHIP_TYPES.RECEIVED]:
    ReceivedAttributesSchema as z.ZodType<EdgeAttributes>,
  [RELATIONSHIP_TYPES.SUPPORTS]:
    SupportsAttributesSchema as z.ZodType<EdgeAttributes>,
  [RELATIONSHIP_TYPES.CONTRADICTS]:
    ContradictsAttributesSchema as z.ZodType<EdgeAttributes>,
  [RELATIONSHIP_TYPES.DERIVED_FROM]:
    DerivedFromAttributesSchema as z.ZodType<EdgeAttributes>,
};

/**
 * Validate edge attributes based on relationship type
 */
export function validateEdgeAttributes(
  relationshipType: RelationshipType,
  attributes: Record<string, unknown>,
): EdgeAttributes {
  const schema = RELATIONSHIP_SCHEMAS[relationshipType];
  if (!schema) {
    throw new Error(`Unknown relationship type: ${relationshipType}`);
  }
  return schema.parse(attributes);
}

/**
 * Create base edge attributes with defaults
 */
export function createBaseEdgeAttributes(
  overrides: Partial<BaseEdgeAttributes> = {},
): BaseEdgeAttributes {
  const now = new Date().toISOString();
  return BaseEdgeAttributesSchema.parse({
    id: overrides.id ?? crypto.randomUUID(),
    confidence: overrides.confidence ?? 50,
    source: overrides.source,
    notes: overrides.notes,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  });
}
