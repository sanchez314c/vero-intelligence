import { Injectable, NotFoundException } from "@nestjs/common";
import { v4 as uuidv4 } from "uuid";

export interface TimelineEvent {
  id: string;
  timestamp: Date;
  description: string;
  caseId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTimelineEventDto {
  timestamp: Date | string;
  description: string;
  caseId: string;
}

@Injectable()
export class TimelineService {
  private events: Map<string, TimelineEvent> = new Map();

  findAll(): TimelineEvent[] {
    return Array.from(this.events.values()).sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
  }

  findOne(id: string): TimelineEvent {
    const event = this.events.get(id);
    if (!event) {
      throw new NotFoundException(`Timeline event with ID "${id}" not found`);
    }
    return event;
  }

  findByCaseId(caseId: string): TimelineEvent[] {
    return Array.from(this.events.values())
      .filter((event) => event.caseId === caseId)
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      );
  }

  create(createDto: CreateTimelineEventDto): TimelineEvent {
    const id = uuidv4();
    const now = new Date();

    const event: TimelineEvent = {
      id,
      timestamp: new Date(createDto.timestamp),
      description: createDto.description,
      caseId: createDto.caseId,
      createdAt: now,
      updatedAt: now,
    };

    this.events.set(id, event);
    return event;
  }

  delete(id: string): void {
    const exists = this.events.has(id);
    if (!exists) {
      throw new NotFoundException(`Timeline event with ID "${id}" not found`);
    }
    this.events.delete(id);
  }

  getHealth(): { status: string; eventCount: number; timestamp: Date } {
    return {
      status: "healthy",
      eventCount: this.events.size,
      timestamp: new Date(),
    };
  }
}
