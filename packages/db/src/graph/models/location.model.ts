/**
 * Location Node Model
 * Represents geographic locations in the investigation graph
 */

import { z } from "zod";
import { getGraph } from "../connection.js";

export const LocationTypeSchema = z.enum([
  "country",
  "city",
  "address",
  "region",
]);
export type LocationType = z.infer<typeof LocationTypeSchema>;

export const LocationAttributesSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(500),
  type: LocationTypeSchema,
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  postalCode: z.string().optional(),
  description: z.string().optional(),
  confidence: z.number().min(0).max(100).default(50),
  metadata: z.record(z.unknown()).default({}),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type LocationAttributes = z.infer<typeof LocationAttributesSchema>;

export const CreateLocationInputSchema = LocationAttributesSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  id: z.string().uuid().optional(),
});

export type CreateLocationInput = z.infer<typeof CreateLocationInputSchema>;

export const UpdateLocationInputSchema =
  LocationAttributesSchema.partial().omit({
    id: true,
    createdAt: true,
  });

export type UpdateLocationInput = z.infer<typeof UpdateLocationInputSchema>;

const NODE_TYPE = "location";

function generateNodeKey(id: string): string {
  return `${NODE_TYPE}:${id}`;
}

export function createLocation(input: CreateLocationInput): LocationAttributes {
  const graph = getGraph();
  const now = new Date().toISOString();
  const id = input.id ?? crypto.randomUUID();

  const attributes: LocationAttributes = {
    ...input,
    id,
    confidence: input.confidence ?? 50,
    metadata: input.metadata ?? {},
    createdAt: now,
    updatedAt: now,
  };

  const validated = LocationAttributesSchema.parse(attributes);
  const nodeKey = generateNodeKey(validated.id);

  if (graph.hasNode(nodeKey)) {
    throw new Error(`Location with id ${validated.id} already exists`);
  }

  graph.addNode(nodeKey, {
    ...validated,
    nodeType: NODE_TYPE,
  });

  return validated;
}

export function updateLocation(
  id: string,
  input: UpdateLocationInput,
): LocationAttributes {
  const graph = getGraph();
  const nodeKey = generateNodeKey(id);

  if (!graph.hasNode(nodeKey)) {
    throw new Error(`Location with id ${id} not found`);
  }

  const current = graph.getNodeAttributes(nodeKey) as LocationAttributes & {
    nodeType: string;
  };
  const now = new Date().toISOString();

  const updated: LocationAttributes = {
    ...current,
    ...input,
    id: current.id,
    createdAt: current.createdAt,
    updatedAt: now,
  };

  const validated = LocationAttributesSchema.parse(updated);

  graph.setNodeAttributes(nodeKey, {
    ...validated,
    nodeType: NODE_TYPE,
  });

  return validated;
}

export function getLocation(id: string): LocationAttributes | null {
  const graph = getGraph();
  const nodeKey = generateNodeKey(id);

  if (!graph.hasNode(nodeKey)) {
    return null;
  }

  const attrs = graph.getNodeAttributes(nodeKey) as LocationAttributes & {
    nodeType: string;
  };
  const { nodeType: _, ...locAttrs } = attrs;
  return LocationAttributesSchema.parse(locAttrs);
}

export function deleteLocation(id: string): boolean {
  const graph = getGraph();
  const nodeKey = generateNodeKey(id);

  if (!graph.hasNode(nodeKey)) {
    return false;
  }

  graph.dropNode(nodeKey);
  return true;
}

export function getAllLocations(): LocationAttributes[] {
  const graph = getGraph();
  const locations: LocationAttributes[] = [];

  graph.forEachNode((nodeKey, attrs) => {
    if ((attrs as { nodeType?: string }).nodeType === NODE_TYPE) {
      const { nodeType: _, ...locAttrs } = attrs as LocationAttributes & {
        nodeType: string;
      };
      locations.push(LocationAttributesSchema.parse(locAttrs));
    }
  });

  return locations;
}

export function getLocationsByType(type: LocationType): LocationAttributes[] {
  const graph = getGraph();
  const results: LocationAttributes[] = [];

  graph.forEachNode((nodeKey, attrs) => {
    const typedAttrs = attrs as LocationAttributes & { nodeType?: string };
    if (typedAttrs.nodeType === NODE_TYPE && typedAttrs.type === type) {
      const { nodeType: _, ...locAttrs } = typedAttrs;
      results.push(LocationAttributesSchema.parse(locAttrs));
    }
  });

  return results;
}

export function searchLocationsByName(query: string): LocationAttributes[] {
  const graph = getGraph();
  const results: LocationAttributes[] = [];
  const lowerQuery = query.toLowerCase();

  graph.forEachNode((nodeKey, attrs) => {
    const typedAttrs = attrs as LocationAttributes & { nodeType?: string };
    if (typedAttrs.nodeType !== NODE_TYPE) return;

    if (typedAttrs.name.toLowerCase().includes(lowerQuery)) {
      const { nodeType: _, ...locAttrs } = typedAttrs;
      results.push(LocationAttributesSchema.parse(locAttrs));
    }
  });

  return results;
}

export function findNearbyLocations(
  latitude: number,
  longitude: number,
  radiusKm: number,
): LocationAttributes[] {
  const graph = getGraph();
  const results: LocationAttributes[] = [];

  graph.forEachNode((nodeKey, attrs) => {
    const typedAttrs = attrs as LocationAttributes & { nodeType?: string };
    if (typedAttrs.nodeType !== NODE_TYPE) return;
    if (typedAttrs.latitude === undefined || typedAttrs.longitude === undefined)
      return;

    const distance = haversineDistance(
      latitude,
      longitude,
      typedAttrs.latitude,
      typedAttrs.longitude,
    );

    if (distance <= radiusKm) {
      const { nodeType: _, ...locAttrs } = typedAttrs;
      results.push(LocationAttributesSchema.parse(locAttrs));
    }
  });

  return results;
}

function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}
