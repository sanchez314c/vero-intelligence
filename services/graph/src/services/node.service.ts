/**
 * Node Service
 * CRUD operations for graph nodes
 */

import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import {
  getGraph,
  buildNodeKey,
  parseNodeKey,
  type NodeType as DbNodeType,
  NODE_TYPES,
  createPerson,
  updatePerson,
  getPerson,
  deletePerson,
  getAllPersons,
  searchPersonsByName,
} from "@vero/db/graph";
import {
  NodeType,
  CreateNodeDto,
  CreatePersonNodeDto,
  CreateOrganizationNodeDto,
  CreateLocationNodeDto,
  CreateEventNodeDto,
  CreateDocumentNodeDto,
  CreateClaimNodeDto,
  UpdateNodeDto,
} from "../dto/create-node.dto";
import {
  NodeFilterDto,
  PaginationDto,
  SortOrder,
} from "../dto/graph-query.dto";
import {
  GraphNode,
  GraphNodeWithConnections,
  PaginatedNodesResult,
} from "../dto/analysis-result.dto";
import { RelationshipService } from "./relationship.service";

interface NodeAttributes {
  id: string;
  name: string;
  nodeType: string;
  description?: string;
  confidence: number;
  createdAt: string;
  updatedAt: string;
  [key: string]: unknown;
}

@Injectable()
export class NodeService {
  private readonly logger = new Logger(NodeService.name);

  constructor(private readonly relationshipService: RelationshipService) {}

  /**
   * Create a new node
   */
  createNode(input: CreateNodeDto): GraphNode {
    const graph = getGraph();
    const id = input.id ?? crypto.randomUUID();
    const nodeKey = buildNodeKey(input.type as DbNodeType, id);
    const now = new Date().toISOString();

    if (graph.hasNode(nodeKey)) {
      throw new ConflictException(`Node with key ${nodeKey} already exists`);
    }

    const attributes: NodeAttributes = {
      id,
      name: input.name,
      nodeType: input.type,
      description: input.description,
      confidence: input.confidence ?? 50,
      metadata: input.metadata ?? {},
      createdAt: now,
      updatedAt: now,
    };

    graph.addNode(nodeKey, attributes);
    this.logger.debug(`Created node: ${nodeKey}`);

    return this.formatNode(nodeKey, attributes);
  }

  /**
   * Create a person node
   */
  createPersonNode(input: CreatePersonNodeDto): GraphNode {
    const result = createPerson({
      name: input.name,
      id: input.id,
      description: input.description,
      confidence: input.confidence,
      metadata: input.metadata,
      aliases: input.aliases,
      dateOfBirth: input.dateOfBirth,
      dateOfDeath: input.dateOfDeath,
      occupation: input.occupation,
      nationality: input.nationality,
    });

    const nodeKey = buildNodeKey("person", result.id);
    return this.formatNode(nodeKey, {
      ...result,
      nodeType: "person",
    } as NodeAttributes);
  }

  /**
   * Create an organization node
   */
  createOrganizationNode(input: CreateOrganizationNodeDto): GraphNode {
    const graph = getGraph();
    const id = input.id ?? crypto.randomUUID();
    const nodeKey = buildNodeKey("organization", id);
    const now = new Date().toISOString();

    if (graph.hasNode(nodeKey)) {
      throw new ConflictException(`Organization with id ${id} already exists`);
    }

    const attributes: NodeAttributes = {
      id,
      name: input.name,
      nodeType: "organization",
      description: input.description,
      confidence: input.confidence ?? 50,
      metadata: input.metadata ?? {},
      aliases: input.aliases ?? [],
      organizationType: input.organizationType,
      industry: input.industry,
      foundedDate: input.foundedDate,
      dissolvedDate: input.dissolvedDate,
      jurisdiction: input.jurisdiction,
      registrationNumber: input.registrationNumber,
      createdAt: now,
      updatedAt: now,
    };

    graph.addNode(nodeKey, attributes);
    return this.formatNode(nodeKey, attributes);
  }

  /**
   * Create a location node
   */
  createLocationNode(input: CreateLocationNodeDto): GraphNode {
    const graph = getGraph();
    const id = input.id ?? crypto.randomUUID();
    const nodeKey = buildNodeKey("location", id);
    const now = new Date().toISOString();

    if (graph.hasNode(nodeKey)) {
      throw new ConflictException(`Location with id ${id} already exists`);
    }

    const attributes: NodeAttributes = {
      id,
      name: input.name,
      nodeType: "location",
      description: input.description,
      confidence: input.confidence ?? 50,
      metadata: input.metadata ?? {},
      aliases: input.aliases ?? [],
      locationType: input.locationType,
      address: input.address,
      city: input.city,
      country: input.country,
      latitude: input.latitude,
      longitude: input.longitude,
      createdAt: now,
      updatedAt: now,
    };

    graph.addNode(nodeKey, attributes);
    return this.formatNode(nodeKey, attributes);
  }

  /**
   * Create an event node
   */
  createEventNode(input: CreateEventNodeDto): GraphNode {
    const graph = getGraph();
    const id = input.id ?? crypto.randomUUID();
    const nodeKey = buildNodeKey("event", id);
    const now = new Date().toISOString();

    if (graph.hasNode(nodeKey)) {
      throw new ConflictException(`Event with id ${id} already exists`);
    }

    const attributes: NodeAttributes = {
      id,
      name: input.name,
      nodeType: "event",
      description: input.description,
      confidence: input.confidence ?? 50,
      metadata: input.metadata ?? {},
      eventType: input.eventType,
      startDate: input.startDate,
      endDate: input.endDate,
      location: input.location,
      significance: input.significance,
      createdAt: now,
      updatedAt: now,
    };

    graph.addNode(nodeKey, attributes);
    return this.formatNode(nodeKey, attributes);
  }

  /**
   * Create a document node
   */
  createDocumentNode(input: CreateDocumentNodeDto): GraphNode {
    const graph = getGraph();
    const id = input.id ?? crypto.randomUUID();
    const nodeKey = buildNodeKey("document", id);
    const now = new Date().toISOString();

    if (graph.hasNode(nodeKey)) {
      throw new ConflictException(`Document with id ${id} already exists`);
    }

    const attributes: NodeAttributes = {
      id,
      name: input.name,
      nodeType: "document",
      description: input.description,
      confidence: input.confidence ?? 50,
      metadata: input.metadata ?? {},
      documentType: input.documentType,
      source: input.source,
      documentDate: input.documentDate,
      author: input.author,
      fileHash: input.fileHash,
      filePath: input.filePath,
      mimeType: input.mimeType,
      createdAt: now,
      updatedAt: now,
    };

    graph.addNode(nodeKey, attributes);
    return this.formatNode(nodeKey, attributes);
  }

  /**
   * Create a claim node
   */
  createClaimNode(input: CreateClaimNodeDto): GraphNode {
    const graph = getGraph();
    const id = input.id ?? crypto.randomUUID();
    const nodeKey = buildNodeKey("claim", id);
    const now = new Date().toISOString();

    if (graph.hasNode(nodeKey)) {
      throw new ConflictException(`Claim with id ${id} already exists`);
    }

    const attributes: NodeAttributes = {
      id,
      name: input.name,
      nodeType: "claim",
      description: input.description,
      confidence: input.confidence ?? 50,
      metadata: input.metadata ?? {},
      statement: input.statement,
      claimType: input.claimType,
      status: input.status,
      source: input.source,
      claimedDate: input.claimedDate,
      verifiedDate: input.verifiedDate,
      createdAt: now,
      updatedAt: now,
    };

    graph.addNode(nodeKey, attributes);
    return this.formatNode(nodeKey, attributes);
  }

  /**
   * Get a node by ID and type
   */
  getNode(id: string, type: NodeType): GraphNode | null {
    const nodeKey = buildNodeKey(type as DbNodeType, id);
    return this.getNodeByKey(nodeKey);
  }

  /**
   * Get a node by key
   */
  getNodeByKey(nodeKey: string): GraphNode | null {
    const graph = getGraph();

    if (!graph.hasNode(nodeKey)) {
      return null;
    }

    const attributes = graph.getNodeAttributes(nodeKey) as NodeAttributes;
    return this.formatNode(nodeKey, attributes);
  }

  /**
   * Get a node with its connections
   */
  getNodeWithConnections(
    id: string,
    type: NodeType,
  ): GraphNodeWithConnections | null {
    const nodeKey = buildNodeKey(type as DbNodeType, id);
    return this.getNodeWithConnectionsByKey(nodeKey);
  }

  /**
   * Get a node with connections by key
   */
  getNodeWithConnectionsByKey(
    nodeKey: string,
  ): GraphNodeWithConnections | null {
    const graph = getGraph();

    if (!graph.hasNode(nodeKey)) {
      return null;
    }

    const attributes = graph.getNodeAttributes(nodeKey) as NodeAttributes;
    const node = this.formatNode(nodeKey, attributes);
    const connections = this.relationshipService.getNodeRelationships(nodeKey);

    return {
      ...node,
      connections,
      connectionCount: connections.length,
    };
  }

  /**
   * Update a node
   */
  updateNode(id: string, type: NodeType, input: UpdateNodeDto): GraphNode {
    const graph = getGraph();
    const nodeKey = buildNodeKey(type as DbNodeType, id);

    if (!graph.hasNode(nodeKey)) {
      throw new NotFoundException(`Node not found: ${nodeKey}`);
    }

    const current = graph.getNodeAttributes(nodeKey) as NodeAttributes;
    const now = new Date().toISOString();

    const updated: NodeAttributes = {
      ...current,
      ...(input.name && { name: input.name }),
      ...(input.description !== undefined && {
        description: input.description,
      }),
      ...(input.confidence !== undefined && { confidence: input.confidence }),
      ...(input.metadata && {
        metadata: {
          ...(current.metadata as Record<string, unknown>),
          ...input.metadata,
        },
      }),
      ...(input.attributes && { ...input.attributes }),
      updatedAt: now,
    };

    graph.setNodeAttributes(nodeKey, updated);
    this.logger.debug(`Updated node: ${nodeKey}`);

    return this.formatNode(nodeKey, updated);
  }

  /**
   * Delete a node
   */
  deleteNode(id: string, type: NodeType): boolean {
    const graph = getGraph();
    const nodeKey = buildNodeKey(type as DbNodeType, id);

    if (!graph.hasNode(nodeKey)) {
      return false;
    }

    graph.dropNode(nodeKey);
    this.logger.debug(`Deleted node: ${nodeKey}`);
    return true;
  }

  /**
   * List nodes with filtering and pagination
   */
  listNodes(
    filter?: NodeFilterDto,
    pagination?: PaginationDto,
    sortBy: string = "createdAt",
    sortOrder: SortOrder = SortOrder.DESC,
  ): PaginatedNodesResult {
    const graph = getGraph();
    const nodes: GraphNode[] = [];

    graph.forEachNode((nodeKey, attributes) => {
      const attrs = attributes as NodeAttributes;
      const node = this.formatNode(nodeKey, attrs);

      if (this.matchesFilter(node, filter)) {
        nodes.push(node);
      }
    });

    // Sort nodes
    nodes.sort((a, b) => {
      const aValue = (a as unknown as Record<string, unknown>)[sortBy];
      const bValue = (b as unknown as Record<string, unknown>)[sortBy];

      if (typeof aValue === "string" && typeof bValue === "string") {
        return sortOrder === SortOrder.ASC
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }

      if (typeof aValue === "number" && typeof bValue === "number") {
        return sortOrder === SortOrder.ASC ? aValue - bValue : bValue - aValue;
      }

      return 0;
    });

    const offset = pagination?.offset ?? 0;
    const limit = pagination?.limit ?? 50;
    const paginatedNodes = nodes.slice(offset, offset + limit);

    return {
      nodes: paginatedNodes,
      total: nodes.length,
      offset,
      limit,
      hasMore: offset + limit < nodes.length,
    };
  }

  /**
   * Search nodes by name
   */
  searchNodes(query: string, types?: NodeType[]): GraphNode[] {
    const graph = getGraph();
    const results: GraphNode[] = [];
    const lowerQuery = query.toLowerCase();

    graph.forEachNode((nodeKey, attributes) => {
      const attrs = attributes as NodeAttributes;

      if (types && !types.includes(attrs.nodeType as NodeType)) {
        return;
      }

      const nameMatch = attrs.name.toLowerCase().includes(lowerQuery);
      const aliasMatch =
        Array.isArray(attrs.aliases) &&
        attrs.aliases.some((a: string) => a.toLowerCase().includes(lowerQuery));
      const descMatch = attrs.description?.toLowerCase().includes(lowerQuery);

      if (nameMatch || aliasMatch || descMatch) {
        results.push(this.formatNode(nodeKey, attrs));
      }
    });

    return results;
  }

  /**
   * Get nodes by type
   */
  getNodesByType(type: NodeType): GraphNode[] {
    const graph = getGraph();
    const nodes: GraphNode[] = [];

    graph.forEachNode((nodeKey, attributes) => {
      const attrs = attributes as NodeAttributes;
      if (attrs.nodeType === type) {
        nodes.push(this.formatNode(nodeKey, attrs));
      }
    });

    return nodes;
  }

  /**
   * Get neighbors of a node
   */
  getNeighbors(nodeKey: string): GraphNode[] {
    const graph = getGraph();
    const neighbors: GraphNode[] = [];

    if (!graph.hasNode(nodeKey)) {
      return neighbors;
    }

    graph.forEachNeighbor(nodeKey, (neighborKey, attributes) => {
      neighbors.push(
        this.formatNode(neighborKey, attributes as NodeAttributes),
      );
    });

    return neighbors;
  }

  /**
   * Check if filter matches node
   */
  private matchesFilter(node: GraphNode, filter?: NodeFilterDto): boolean {
    if (!filter) return true;

    if (filter.types && filter.types.length > 0) {
      if (!filter.types.includes(node.type as NodeType)) {
        return false;
      }
    }

    if (
      filter.minConfidence !== undefined &&
      node.confidence < filter.minConfidence
    ) {
      return false;
    }

    if (
      filter.maxConfidence !== undefined &&
      node.confidence > filter.maxConfidence
    ) {
      return false;
    }

    if (filter.search) {
      const lowerSearch = filter.search.toLowerCase();
      const nameMatch = node.label.toLowerCase().includes(lowerSearch);
      const descMatch = node.description?.toLowerCase().includes(lowerSearch);
      if (!nameMatch && !descMatch) {
        return false;
      }
    }

    if (filter.createdAfter && node.createdAt < filter.createdAfter) {
      return false;
    }

    if (filter.createdBefore && node.createdAt > filter.createdBefore) {
      return false;
    }

    return true;
  }

  /**
   * Format node attributes to GraphNode
   */
  private formatNode(nodeKey: string, attributes: NodeAttributes): GraphNode {
    const {
      nodeType,
      id,
      name,
      description,
      confidence,
      createdAt,
      updatedAt,
      ...rest
    } = attributes;

    return {
      id,
      key: nodeKey,
      type: nodeType as NodeType,
      label: name,
      description,
      confidence,
      properties: rest as Record<string, unknown>,
      createdAt,
      updatedAt,
    };
  }
}
