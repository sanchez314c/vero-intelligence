import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import {
  TimelineService,
  TimelineEvent,
  CreateTimelineEventDto,
} from "./timeline.service";

@Controller("timeline")
export class TimelineController {
  constructor(private readonly timelineService: TimelineService) {}

  @Get("health")
  getHealth(): { status: string; eventCount: number; timestamp: Date } {
    return this.timelineService.getHealth();
  }

  @Get()
  findAll(): TimelineEvent[] {
    return this.timelineService.findAll();
  }

  @Get(":id")
  findOne(@Param("id") id: string): TimelineEvent {
    return this.timelineService.findOne(id);
  }

  @Get("case/:caseId")
  findByCaseId(@Param("caseId") caseId: string): TimelineEvent[] {
    return this.timelineService.findByCaseId(caseId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createDto: CreateTimelineEventDto): TimelineEvent {
    return this.timelineService.create(createDto);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@Param("id") id: string): void {
    this.timelineService.delete(id);
  }
}
