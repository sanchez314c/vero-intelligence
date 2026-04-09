/**
 * Analysis Result DTOs
 * Data transfer objects for graph analysis results
 */

import { Field, ObjectType, Int, Float, ID } from "@nestjs/graphql";
import GraphQLJSON from "graphql-type-json";
import { NodeType } from "./create-node.dto";
import { RelationshipType } from "./create-relationship.dto";

/**
 * Graph node response type
 */
@ObjectType()
export class GraphNode {
  @Field(() => ID)
  id!: string;

  @Field()
  key!: string;

  @Field(() => String)
  type!: NodeType;

  @Field()
  label!: string;

  @Field({ nullable: true })
  description?: string;

  @Field(() => Float)
  confidence!: number;

  @Field(() => GraphQLJSON)
  properties!: Record<string, unknown>;

  @Field()
  createdAt!: string;

  @Field()
  updatedAt!: string;
}

/**
 * Graph node with connections
 */
@ObjectType()
export class GraphNodeWithConnections extends GraphNode {
  @Field(() => [GraphRelationship])
  connections!: GraphRelationship[];

  @Field(() => Int)
  connectionCount!: number;
}

/**
 * Graph relationship response type
 */
@ObjectType()
export class GraphRelationship {
  @Field(() => ID)
  id!: string;

  @Field()
  key!: string;

  @Field(() => String)
  type!: RelationshipType;

  @Field()
  sourceId!: string;

  @Field()
  targetId!: string;

  @Field(() => Float)
  confidence!: number;

  @Field(() => GraphQLJSON)
  properties!: Record<string, unknown>;

  @Field()
  createdAt!: string;

  @Field()
  updatedAt!: string;
}

/**
 * Graph relationship with resolved nodes
 */
@ObjectType()
export class GraphRelationshipWithNodes extends GraphRelationship {
  @Field(() => GraphNode)
  source!: GraphNode;

  @Field(() => GraphNode)
  target!: GraphNode;
}

/**
 * Path result type
 */
@ObjectType()
export class PathResult {
  @Field(() => [GraphNode])
  nodes!: GraphNode[];

  @Field(() => [GraphRelationship])
  edges!: GraphRelationship[];

  @Field(() => Int)
  length!: number;

  @Field(() => [String])
  path!: string[];
}

/**
 * Multiple paths result
 */
@ObjectType()
export class PathsResult {
  @Field(() => [PathResult])
  paths!: PathResult[];

  @Field(() => Int)
  totalPaths!: number;
}

/**
 * Centrality score type
 */
@ObjectType()
export class CentralityScore {
  @Field()
  nodeKey!: string;

  @Field(() => String)
  nodeType!: NodeType;

  @Field()
  nodeId!: string;

  @Field()
  name!: string;

  @Field(() => Float)
  score!: number;

  @Field(() => Int, { nullable: true })
  rank?: number;
}

/**
 * Centrality analysis result
 */
@ObjectType()
export class CentralityResult {
  @Field(() => [CentralityScore])
  scores!: CentralityScore[];

  @Field(() => Float)
  min!: number;

  @Field(() => Float)
  max!: number;

  @Field(() => Float)
  mean!: number;

  @Field()
  metric!: string;

  @Field(() => Int)
  nodeCount!: number;
}

/**
 * Community member type
 */
@ObjectType()
export class CommunityMember {
  @Field()
  nodeKey!: string;

  @Field(() => String)
  nodeType!: NodeType;

  @Field()
  nodeId!: string;

  @Field()
  name!: string;
}

/**
 * Community type
 */
@ObjectType()
export class Community {
  @Field(() => Int)
  id!: number;

  @Field(() => [CommunityMember])
  members!: CommunityMember[];

  @Field(() => Int)
  size!: number;

  @Field(() => GraphQLJSON)
  nodeTypeDistribution!: Record<string, number>;

  @Field(() => Float)
  density!: number;
}

/**
 * Community detection result
 */
@ObjectType()
export class CommunityDetectionResult {
  @Field(() => [Community])
  communities!: Community[];

  @Field(() => Float)
  modularity!: number;

  @Field(() => Int)
  nodeCount!: number;

  @Field(() => Int)
  communityCount!: number;
}

/**
 * Bridge node result
 */
@ObjectType()
export class BridgeNode {
  @Field(() => CommunityMember)
  node!: CommunityMember;

  @Field(() => [Int])
  connectedCommunities!: number[];

  @Field(() => Int)
  bridgeCount!: number;
}

/**
 * Graph statistics
 */
@ObjectType()
export class GraphStats {
  @Field(() => Int)
  nodeCount!: number;

  @Field(() => Int)
  edgeCount!: number;

  @Field(() => GraphQLJSON)
  nodeTypeDistribution!: Record<string, number>;

  @Field(() => GraphQLJSON)
  edgeTypeDistribution!: Record<string, number>;

  @Field(() => Float)
  averageDegree!: number;

  @Field(() => Float)
  density!: number;
}

/**
 * Neighborhood result
 */
@ObjectType()
export class NeighborhoodResult {
  @Field(() => GraphNode)
  centerNode!: GraphNode;

  @Field(() => [GraphNode])
  nodes!: GraphNode[];

  @Field(() => [GraphRelationship])
  edges!: GraphRelationship[];

  @Field(() => Int)
  depth!: number;
}

/**
 * Paginated nodes result
 */
@ObjectType()
export class PaginatedNodesResult {
  @Field(() => [GraphNode])
  nodes!: GraphNode[];

  @Field(() => Int)
  total!: number;

  @Field(() => Int)
  offset!: number;

  @Field(() => Int)
  limit!: number;

  @Field()
  hasMore!: boolean;
}

/**
 * Paginated relationships result
 */
@ObjectType()
export class PaginatedRelationshipsResult {
  @Field(() => [GraphRelationship])
  relationships!: GraphRelationship[];

  @Field(() => Int)
  total!: number;

  @Field(() => Int)
  offset!: number;

  @Field(() => Int)
  limit!: number;

  @Field()
  hasMore!: boolean;
}

/**
 * Operation result for mutations
 */
@ObjectType()
export class OperationResult {
  @Field()
  success!: boolean;

  @Field({ nullable: true })
  message?: string;

  @Field({ nullable: true })
  id?: string;
}

/**
 * Batch operation result
 */
@ObjectType()
export class BatchOperationResult {
  @Field()
  success!: boolean;

  @Field(() => Int)
  created!: number;

  @Field(() => Int)
  failed!: number;

  @Field(() => [String])
  errors!: string[];

  @Field(() => [String])
  createdIds!: string[];
}
