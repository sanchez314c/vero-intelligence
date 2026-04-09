import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import {
  GraphService,
  CreateNodeDto,
  CreateEdgeDto,
  GraphNode,
  GraphEdge,
  CaseGraph,
} from "./graph.service";

@Controller("graph")
export class GraphController {
  constructor(private readonly graphService: GraphService) {}

  @Get("health")
  healthCheck(): {
    status: string;
    timestamp: string;
    stats: { nodeCount: number; edgeCount: number; caseCount: number };
  } {
    return {
      status: "healthy",
      timestamp: new Date().toISOString(),
      stats: this.graphService.getStats(),
    };
  }

  @Get("nodes")
  getAllNodes(): GraphNode[] {
    return this.graphService.getAllNodes();
  }

  @Get("nodes/:id")
  getNodeById(@Param("id") id: string): GraphNode {
    return this.graphService.getNodeById(id);
  }

  @Post("nodes")
  @HttpCode(HttpStatus.CREATED)
  createNode(@Body() createNodeDto: CreateNodeDto): GraphNode {
    return this.graphService.createNode(createNodeDto);
  }

  @Delete("nodes/:id")
  @HttpCode(HttpStatus.OK)
  deleteNode(@Param("id") id: string): { deleted: boolean; id: string } {
    return this.graphService.deleteNode(id);
  }

  @Get("edges")
  getAllEdges(): GraphEdge[] {
    return this.graphService.getAllEdges();
  }

  @Get("edges/:id")
  getEdgeById(@Param("id") id: string): GraphEdge {
    return this.graphService.getEdgeById(id);
  }

  @Post("edges")
  @HttpCode(HttpStatus.CREATED)
  createEdge(@Body() createEdgeDto: CreateEdgeDto): GraphEdge {
    return this.graphService.createEdge(createEdgeDto);
  }

  @Delete("edges/:id")
  @HttpCode(HttpStatus.OK)
  deleteEdge(@Param("id") id: string): { deleted: boolean; id: string } {
    return this.graphService.deleteEdge(id);
  }

  @Get("case/:caseId")
  getCaseGraph(@Param("caseId") caseId: string): CaseGraph {
    return this.graphService.getCaseGraph(caseId);
  }

  @Get("case/:caseId/nodes")
  getCaseNodes(@Param("caseId") caseId: string): GraphNode[] {
    return this.graphService.getNodesByCaseId(caseId);
  }

  @Get("case/:caseId/edges")
  getCaseEdges(@Param("caseId") caseId: string): GraphEdge[] {
    return this.graphService.getEdgesByCaseId(caseId);
  }

  @Delete("clear")
  @HttpCode(HttpStatus.OK)
  clearAll(): { cleared: boolean } {
    return this.graphService.clearAll();
  }
}
