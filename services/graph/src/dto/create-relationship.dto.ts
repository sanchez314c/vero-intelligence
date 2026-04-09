/**
 * Create Relationship DTOs
 * Data transfer objects for relationship/edge creation operations
 */

import {
  IsString,
  IsUUID,
  IsOptional,
  IsNumber,
  IsEnum,
  IsObject,
  IsBoolean,
  IsArray,
  IsDateString,
  Min,
  Max,
} from "class-validator";
import { Field, InputType, Float, registerEnumType } from "@nestjs/graphql";
import GraphQLJSON from "graphql-type-json";

/**
 * Relationship type enumeration
 */
export enum RelationshipType {
  // Person-to-Person
  KNOWS = "KNOWS",
  RELATED_TO = "RELATED_TO",

  // Person-to-Organization
  WORKS_FOR = "WORKS_FOR",
  MEMBER_OF = "MEMBER_OF",
  OWNS = "OWNS",
  FOUNDED = "FOUNDED",

  // Entity-to-Location
  LOCATED_AT = "LOCATED_AT",
  RESIDES_AT = "RESIDES_AT",
  VISITED = "VISITED",

  // Event relationships
  OCCURRED_AT = "OCCURRED_AT",
  PARTICIPATED_IN = "PARTICIPATED_IN",
  WITNESSED = "WITNESSED",
  ORGANIZED = "ORGANIZED",

  // Document relationships
  MENTIONS = "MENTIONS",
  AUTHORED = "AUTHORED",
  RECEIVED = "RECEIVED",

  // Claim relationships
  SUPPORTS = "SUPPORTS",
  CONTRADICTS = "CONTRADICTS",
  DERIVED_FROM = "DERIVED_FROM",
}

registerEnumType(RelationshipType, {
  name: "RelationshipType",
  description: "Types of relationships/edges in the investigation graph",
});

/**
 * Strength enumeration for relationship quality
 */
export enum RelationshipStrength {
  STRONG = "strong",
  MODERATE = "moderate",
  WEAK = "weak",
  UNKNOWN = "unknown",
}

registerEnumType(RelationshipStrength, {
  name: "RelationshipStrength",
  description: "Strength of a relationship",
});

/**
 * Base relationship creation DTO
 */
@InputType()
export class CreateRelationshipDto {
  @Field()
  @IsString()
  sourceId!: string;

  @Field()
  @IsString()
  targetId!: string;

  @Field(() => RelationshipType)
  @IsEnum(RelationshipType)
  type!: RelationshipType;

  @Field(() => Float, { nullable: true, defaultValue: 50 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  confidence?: number;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  source?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  notes?: string;

  @Field(() => GraphQLJSON, { nullable: true })
  @IsOptional()
  @IsObject()
  properties?: Record<string, unknown>;
}

/**
 * KNOWS relationship DTO
 */
@InputType()
export class CreateKnowsRelationshipDto extends CreateRelationshipDto {
  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  since?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  nature?: "professional" | "personal" | "family" | "unknown";

  @Field(() => RelationshipStrength, { nullable: true })
  @IsOptional()
  @IsEnum(RelationshipStrength)
  strength?: RelationshipStrength;
}

/**
 * WORKS_FOR relationship DTO
 */
@InputType()
export class CreateWorksForRelationshipDto extends CreateRelationshipDto {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  role?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  department?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @Field({ nullable: true, defaultValue: true })
  @IsOptional()
  @IsBoolean()
  current?: boolean;
}

/**
 * OWNS relationship DTO
 */
@InputType()
export class CreateOwnsRelationshipDto extends CreateRelationshipDto {
  @Field(() => Float, { nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  percentage?: number;

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  acquisitionDate?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  ownershipType?: "direct" | "indirect" | "beneficial" | "unknown";
}

/**
 * MENTIONS relationship DTO
 */
@InputType()
export class CreateMentionsRelationshipDto extends CreateRelationshipDto {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  context?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  sentiment?: "positive" | "negative" | "neutral" | "unknown";

  @Field({ nullable: true })
  @IsOptional()
  @IsNumber()
  frequency?: number;

  @Field(() => [String], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  excerpts?: string[];
}

/**
 * SUPPORTS/CONTRADICTS relationship DTO
 */
@InputType()
export class CreateEvidenceRelationshipDto extends CreateRelationshipDto {
  @Field(() => RelationshipStrength, { nullable: true })
  @IsOptional()
  @IsEnum(RelationshipStrength)
  strength?: RelationshipStrength;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  reasoning?: string;
}

/**
 * Update relationship DTO
 */
@InputType()
export class UpdateRelationshipDto {
  @Field(() => Float, { nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  confidence?: number;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  source?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  notes?: string;

  @Field(() => GraphQLJSON, { nullable: true })
  @IsOptional()
  @IsObject()
  properties?: Record<string, unknown>;
}

/**
 * Batch relationship creation DTO
 */
@InputType()
export class BatchCreateRelationshipsDto {
  @Field(() => [CreateRelationshipDto])
  @IsArray()
  relationships!: CreateRelationshipDto[];
}
