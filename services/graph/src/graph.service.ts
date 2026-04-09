import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";

export interface GraphNode {
  id: string;
  caseId: string;
  type: string;
  label: string;
  properties: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface GraphEdge {
  id: string;
  caseId: string;
  source: string;
  target: string;
  relationship: string;
  properties: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CaseGraph {
  caseId: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface CreateNodeDto {
  caseId: string;
  type: string;
  label: string;
  properties?: Record<string, any>;
}

export interface CreateEdgeDto {
  caseId: string;
  source: string;
  target: string;
  relationship: string;
  properties?: Record<string, any>;
}

@Injectable()
export class GraphService {
  private nodes: Map<string, GraphNode> = new Map();
  private edges: Map<string, GraphEdge> = new Map();

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
  }

  getAllNodes(): GraphNode[] {
    return Array.from(this.nodes.values());
  }

  getNodeById(id: string): GraphNode {
    const node = this.nodes.get(id);
    if (!node) {
      throw new NotFoundException(`Node with id '${id}' not found`);
    }
    return node;
  }

  createNode(dto: CreateNodeDto): GraphNode {
    if (!dto.caseId || !dto.type || !dto.label) {
      throw new BadRequestException("caseId, type, and label are required");
    }

    const node: GraphNode = {
      id: this.generateId(),
      caseId: dto.caseId,
      type: dto.type,
      label: dto.label,
      properties: dto.properties || {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.nodes.set(node.id, node);
    return node;
  }

  deleteNode(id: string): { deleted: boolean; id: string } {
    const node = this.nodes.get(id);
    if (!node) {
      throw new NotFoundException(`Node with id '${id}' not found`);
    }

    // Remove all edges connected to this node
    for (const [edgeId, edge] of this.edges.entries()) {
      if (edge.source === id || edge.target === id) {
        this.edges.delete(edgeId);
      }
    }

    this.nodes.delete(id);
    return { deleted: true, id };
  }

  getAllEdges(): GraphEdge[] {
    return Array.from(this.edges.values());
  }

  getEdgeById(id: string): GraphEdge {
    const edge = this.edges.get(id);
    if (!edge) {
      throw new NotFoundException(`Edge with id '${id}' not found`);
    }
    return edge;
  }

  createEdge(dto: CreateEdgeDto): GraphEdge {
    if (!dto.caseId || !dto.source || !dto.target || !dto.relationship) {
      throw new BadRequestException(
        "caseId, source, target, and relationship are required",
      );
    }

    // Validate source and target nodes exist
    if (!this.nodes.has(dto.source)) {
      throw new BadRequestException(
        `Source node '${dto.source}' does not exist`,
      );
    }
    if (!this.nodes.has(dto.target)) {
      throw new BadRequestException(
        `Target node '${dto.target}' does not exist`,
      );
    }

    const edge: GraphEdge = {
      id: this.generateId(),
      caseId: dto.caseId,
      source: dto.source,
      target: dto.target,
      relationship: dto.relationship,
      properties: dto.properties || {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.edges.set(edge.id, edge);
    return edge;
  }

  deleteEdge(id: string): { deleted: boolean; id: string } {
    const edge = this.edges.get(id);
    if (!edge) {
      throw new NotFoundException(`Edge with id '${id}' not found`);
    }

    this.edges.delete(id);
    return { deleted: true, id };
  }

  getCaseGraph(caseId: string): CaseGraph {
    const caseNodes = Array.from(this.nodes.values()).filter(
      (node) => node.caseId === caseId,
    );
    const caseEdges = Array.from(this.edges.values()).filter(
      (edge) => edge.caseId === caseId,
    );

    return {
      caseId,
      nodes: caseNodes,
      edges: caseEdges,
    };
  }

  getNodesByCaseId(caseId: string): GraphNode[] {
    return Array.from(this.nodes.values()).filter(
      (node) => node.caseId === caseId,
    );
  }

  getEdgesByCaseId(caseId: string): GraphEdge[] {
    return Array.from(this.edges.values()).filter(
      (edge) => edge.caseId === caseId,
    );
  }

  getStats(): { nodeCount: number; edgeCount: number; caseCount: number } {
    const caseIds = new Set<string>();
    this.nodes.forEach((node) => caseIds.add(node.caseId));
    this.edges.forEach((edge) => caseIds.add(edge.caseId));

    return {
      nodeCount: this.nodes.size,
      edgeCount: this.edges.size,
      caseCount: caseIds.size,
    };
  }

  clearAll(): { cleared: boolean } {
    this.nodes.clear();
    this.edges.clear();
    return { cleared: true };
  }
}
