/**
 * Create Node DTOs
 * Data transfer objects for node creation operations
 */

import {
  IsString,
  IsUUID,
  IsOptional,
  IsNumber,
  IsArray,
  IsObject,
  IsEnum,
  Min,
  Max,
  MinLength,
  MaxLength,
  IsDateString,
} from "class-validator";
import { Field, InputType, Float, registerEnumType } from "@nestjs/graphql";
import GraphQLJSON from "graphql-type-json";

/**
 * Node type enumeration
 */
export enum NodeType {
  PERSON = "person",
  ORGANIZATION = "organization",
  LOCATION = "location",
  EVENT = "event",
  DOCUMENT = "document",
  CLAIM = "claim",
}

registerEnumType(NodeType, {
  name: "NodeType",
  description: "Types of nodes in the investigation graph",
});

/**
 * Base node creation DTO
 */
@InputType()
export class CreateNodeDto {
  @Field(() => NodeType)
  @IsEnum(NodeType)
  type!: NodeType;

  @Field()
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  name!: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsUUID()
  id?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  description?: string;

  @Field(() => Float, { nullable: true, defaultValue: 50 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  confidence?: number;

  @Field(() => GraphQLJSON, { nullable: true })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

/**
 * Person-specific node creation DTO
 */
@InputType()
export class CreatePersonNodeDto extends CreateNodeDto {
  @Field(() => [String], { nullable: true, defaultValue: [] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  aliases?: string[];

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  dateOfDeath?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  occupation?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  nationality?: string;
}

/**
 * Organization-specific node creation DTO
 */
@InputType()
export class CreateOrganizationNodeDto extends CreateNodeDto {
  @Field(() => [String], { nullable: true, defaultValue: [] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  aliases?: string[];

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  organizationType?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  industry?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  foundedDate?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  dissolvedDate?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  jurisdiction?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  registrationNumber?: string;
}

/**
 * Location-specific node creation DTO
 */
@InputType()
export class CreateLocationNodeDto extends CreateNodeDto {
  @Field(() => [String], { nullable: true, defaultValue: [] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  aliases?: string[];

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  locationType?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  address?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  city?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  country?: string;

  @Field(() => Float, { nullable: true })
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @Field(() => Float, { nullable: true })
  @IsOptional()
  @IsNumber()
  longitude?: number;
}

/**
 * Event-specific node creation DTO
 */
@InputType()
export class CreateEventNodeDto extends CreateNodeDto {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  eventType?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  location?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  significance?: string;
}

/**
 * Document-specific node creation DTO
 */
@InputType()
export class CreateDocumentNodeDto extends CreateNodeDto {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  documentType?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  source?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  documentDate?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  author?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  fileHash?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  filePath?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  mimeType?: string;
}

/**
 * Claim-specific node creation DTO
 */
@InputType()
export class CreateClaimNodeDto extends CreateNodeDto {
  @Field()
  @IsString()
  @MinLength(1)
  statement!: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  claimType?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  status?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  source?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  claimedDate?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  verifiedDate?: string;
}

/**
 * Update node DTO (partial)
 */
@InputType()
export class UpdateNodeDto {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  name?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  description?: string;

  @Field(() => Float, { nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  confidence?: number;

  @Field(() => GraphQLJSON, { nullable: true })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;

  @Field(() => GraphQLJSON, { nullable: true })
  @IsOptional()
  @IsObject()
  attributes?: Record<string, unknown>;
}
