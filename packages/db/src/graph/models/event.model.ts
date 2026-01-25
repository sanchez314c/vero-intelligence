/**
 * Event Node Model
 * Represents events, incidents, and occurrences in the investigation graph
 */

import { z } from "zod";
import { getGraph } from "../connection.js";

export const EventTypeSchema = z.enum([
  "meeting",
  "transaction",
  "communication",
  "incident",
  "other",
]);
export type EventType = z.infer<typeof EventTypeSchema>;

export const EventAttributesSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(500),
  description: z.string().optional(),
  eventDate: z.string().datetime(),
  endDate: z.string().datetime().optional(),
  type: EventTypeSchema,
  confidence: z.number().min(0).max(100).default(50),
  metadata: z.record(z.unknown()).default({}),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type EventAttributes = z.infer<typeof EventAttributesSchema>;

export const CreateEventInputSchema = EventAttributesSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  id: z.string().uuid().optional(),
});

export type CreateEventInput = z.infer<typeof CreateEventInputSchema>;

export const UpdateEventInputSchema = EventAttributesSchema.partial().omit({
  id: true,
  createdAt: true,
});

export type UpdateEventInput = z.infer<typeof UpdateEventInputSchema>;

const NODE_TYPE = "event";

function generateNodeKey(id: string): string {
  return `${NODE_TYPE}:${id}`;
}

export function createEvent(input: CreateEventInput): EventAttributes {
  const graph = getGraph();
  const now = new Date().toISOString();
  const id = input.id ?? crypto.randomUUID();

  const attributes: EventAttributes = {
    ...input,
    id,
    confidence: input.confidence ?? 50,
    metadata: input.metadata ?? {},
    createdAt: now,
    updatedAt: now,
  };

  const validated = EventAttributesSchema.parse(attributes);
  const nodeKey = generateNodeKey(validated.id);

  if (graph.hasNode(nodeKey)) {
    throw new Error(`Event with id ${validated.id} already exists`);
  }

  graph.addNode(nodeKey, {
    ...validated,
    nodeType: NODE_TYPE,
  });

  return validated;
}

export function updateEvent(
  id: string,
  input: UpdateEventInput,
): EventAttributes {
  const graph = getGraph();
  const nodeKey = generateNodeKey(id);

  if (!graph.hasNode(nodeKey)) {
    throw new Error(`Event with id ${id} not found`);
  }

  const current = graph.getNodeAttributes(nodeKey) as EventAttributes & {
    nodeType: string;
  };
  const now = new Date().toISOString();

  const updated: EventAttributes = {
    ...current,
    ...input,
    id: current.id,
    createdAt: current.createdAt,
    updatedAt: now,
  };

  const validated = EventAttributesSchema.parse(updated);

  graph.setNodeAttributes(nodeKey, {
    ...validated,
    nodeType: NODE_TYPE,
  });

  return validated;
}

export function getEvent(id: string): EventAttributes | null {
  const graph = getGraph();
  const nodeKey = generateNodeKey(id);

  if (!graph.hasNode(nodeKey)) {
    return null;
  }

  const attrs = graph.getNodeAttributes(nodeKey) as EventAttributes & {
    nodeType: string;
  };
  const { nodeType: _, ...eventAttrs } = attrs;
  return EventAttributesSchema.parse(eventAttrs);
}

export function deleteEvent(id: string): boolean {
  const graph = getGraph();
  const nodeKey = generateNodeKey(id);

  if (!graph.hasNode(nodeKey)) {
    return false;
  }

  graph.dropNode(nodeKey);
  return true;
}

export function getAllEvents(): EventAttributes[] {
  const graph = getGraph();
  const events: EventAttributes[] = [];

  graph.forEachNode((nodeKey, attrs) => {
    if ((attrs as { nodeType?: string }).nodeType === NODE_TYPE) {
      const { nodeType: _, ...eventAttrs } = attrs as EventAttributes & {
        nodeType: string;
      };
      events.push(EventAttributesSchema.parse(eventAttrs));
    }
  });

  return events;
}

export function getEventsByType(type: EventType): EventAttributes[] {
  const graph = getGraph();
  const results: EventAttributes[] = [];

  graph.forEachNode((nodeKey, attrs) => {
    const typedAttrs = attrs as EventAttributes & { nodeType?: string };
    if (typedAttrs.nodeType === NODE_TYPE && typedAttrs.type === type) {
      const { nodeType: _, ...eventAttrs } = typedAttrs;
      results.push(EventAttributesSchema.parse(eventAttrs));
    }
  });

  return results;
}

export function getEventsInDateRange(
  startDate: Date,
  endDate: Date,
): EventAttributes[] {
  const graph = getGraph();
  const results: EventAttributes[] = [];
  const start = startDate.toISOString();
  const end = endDate.toISOString();

  graph.forEachNode((nodeKey, attrs) => {
    const typedAttrs = attrs as EventAttributes & { nodeType?: string };
    if (typedAttrs.nodeType !== NODE_TYPE) return;

    if (typedAttrs.eventDate >= start && typedAttrs.eventDate <= end) {
      const { nodeType: _, ...eventAttrs } = typedAttrs;
      results.push(EventAttributesSchema.parse(eventAttrs));
    }
  });

  return results.sort((a, b) => a.eventDate.localeCompare(b.eventDate));
}

export function searchEventsByName(query: string): EventAttributes[] {
  const graph = getGraph();
  const results: EventAttributes[] = [];
  const lowerQuery = query.toLowerCase();

  graph.forEachNode((nodeKey, attrs) => {
    const typedAttrs = attrs as EventAttributes & { nodeType?: string };
    if (typedAttrs.nodeType !== NODE_TYPE) return;

    const nameMatch = typedAttrs.name.toLowerCase().includes(lowerQuery);
    const descMatch = typedAttrs.description
      ?.toLowerCase()
      .includes(lowerQuery);

    if (nameMatch || descMatch) {
      const { nodeType: _, ...eventAttrs } = typedAttrs;
      results.push(EventAttributesSchema.parse(eventAttrs));
    }
  });

  return results;
}
