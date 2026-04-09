/**
 * Graph Query DTOs
 * Data transfer objects for graph queries and filtering
 */

import {
  IsString,
  IsOptional,
  IsNumber,
  IsArray,
  IsEnum,
  IsBoolean,
  Min,
  Max,
} from "class-validator";
import { Field, InputType, Int, Float, ArgsType } from "@nestjs/graphql";
import { NodeType } from "./create-node.dto";
import { RelationshipType } from "./create-relationship.dto";

/**
 * Sort order enumeration
 */
export enum SortOrder {
  ASC = "asc",
  DESC = "desc",
}

/**
 * Node filter DTO
 */
@InputType()
export class NodeFilterDto {
  @Field(() => [NodeType], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsEnum(NodeType, { each: true })
  types?: NodeType[];

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  search?: string;

  @Field(() => Float, { nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  minConfidence?: number;

  @Field(() => Float, { nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  maxConfidence?: number;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  createdAfter?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  createdBefore?: string;
}

/**
 * Relationship filter DTO
 */
@InputType()
export class RelationshipFilterDto {
  @Field(() => [RelationshipType], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsEnum(RelationshipType, { each: true })
  types?: RelationshipType[];

  @Field(() => Float, { nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  minConfidence?: number;

  @Field(() => Float, { nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  maxConfidence?: number;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  sourceNodeId?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  targetNodeId?: string;
}

/**
 * Pagination DTO
 */
@InputType()
@ArgsType()
export class PaginationDto {
  @Field(() => Int, { nullable: true, defaultValue: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  offset?: number;

  @Field(() => Int, { nullable: true, defaultValue: 50 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(1000)
  limit?: number;
}

/**
 * Node list query arguments
 */
@ArgsType()
export class NodeListArgs extends PaginationDto {
  @Field(() => NodeFilterDto, { nullable: true })
  @IsOptional()
  filter?: NodeFilterDto;

  @Field({ nullable: true, defaultValue: "createdAt" })
  @IsOptional()
  @IsString()
  sortBy?: string;

  @Field(() => String, { nullable: true, defaultValue: "desc" })
  @IsOptional()
  @IsEnum(SortOrder)
  sortOrder?: SortOrder;
}

/**
 * Path search query DTO
 */
@InputType()
@ArgsType()
export class PathSearchDto {
  @Field()
  @IsString()
  sourceId!: string;

  @Field()
  @IsString()
  targetId!: string;

  @Field(() => Int, { nullable: true, defaultValue: 5 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(20)
  maxDepth?: number;

  @Field(() => [NodeType], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsEnum(NodeType, { each: true })
  allowedNodeTypes?: NodeType[];

  @Field(() => [RelationshipType], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsEnum(RelationshipType, { each: true })
  allowedRelationshipTypes?: RelationshipType[];

  @Field(() => [String], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  excludeNodeIds?: string[];

  @Field({ nullable: true, defaultValue: false })
  @IsOptional()
  @IsBoolean()
  weighted?: boolean;
}

/**
 * Neighborhood query DTO
 */
@InputType()
@ArgsType()
export class NeighborhoodQueryDto {
  @Field()
  @IsString()
  nodeId!: string;

  @Field(() => Int, { nullable: true, defaultValue: 1 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  depth?: number;

  @Field(() => [NodeType], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsEnum(NodeType, { each: true })
  filterNodeTypes?: NodeType[];

  @Field(() => [RelationshipType], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsEnum(RelationshipType, { each: true })
  filterRelationshipTypes?: RelationshipType[];
}

/**
 * Centrality query DTO
 */
@InputType()
@ArgsType()
export class CentralityQueryDto {
  @Field({ nullable: true, defaultValue: "betweenness" })
  @IsOptional()
  @IsString()
  metric?: "betweenness" | "pagerank" | "degree" | "closeness";

  @Field(() => Int, { nullable: true, defaultValue: 10 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @Field(() => NodeType, { nullable: true })
  @IsOptional()
  @IsEnum(NodeType)
  nodeType?: NodeType;
}

/**
 * Community detection query DTO
 */
@InputType()
@ArgsType()
export class CommunityQueryDto {
  @Field(() => Float, { nullable: true, defaultValue: 1.0 })
  @IsOptional()
  @IsNumber()
  @Min(0.1)
  @Max(10)
  resolution?: number;

  @Field({ nullable: true, defaultValue: false })
  @IsOptional()
  @IsBoolean()
  weighted?: boolean;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  weightAttribute?: string;
}

/**
 * Subgraph query DTO
 */
@InputType()
export class SubgraphQueryDto {
  @Field(() => [String])
  @IsArray()
  @IsString({ each: true })
  nodeIds!: string[];

  @Field({ nullable: true, defaultValue: true })
  @IsOptional()
  @IsBoolean()
  includeEdges?: boolean;
}
