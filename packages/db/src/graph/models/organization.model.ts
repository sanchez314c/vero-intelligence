/**
 * Organization Node Model
 * Represents organizations, companies, governments, and other entities
 */

import { z } from "zod";
import { getGraph } from "../connection.js";

export const OrganizationTypeSchema = z.enum([
  "company",
  "government",
  "ngo",
  "other",
]);
export type OrganizationType = z.infer<typeof OrganizationTypeSchema>;

export const OrganizationAttributesSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(500),
  type: OrganizationTypeSchema,
  foundedDate: z.string().datetime().optional(),
  dissolvedDate: z.string().datetime().optional(),
  headquarters: z.string().optional(),
  website: z.string().url().optional(),
  description: z.string().optional(),
  confidence: z.number().min(0).max(100).default(50),
  metadata: z.record(z.unknown()).default({}),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type OrganizationAttributes = z.infer<
  typeof OrganizationAttributesSchema
>;

export const CreateOrganizationInputSchema = OrganizationAttributesSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  id: z.string().uuid().optional(),
});

export type CreateOrganizationInput = z.infer<
  typeof CreateOrganizationInputSchema
>;

export const UpdateOrganizationInputSchema =
  OrganizationAttributesSchema.partial().omit({
    id: true,
    createdAt: true,
  });

export type UpdateOrganizationInput = z.infer<
  typeof UpdateOrganizationInputSchema
>;

const NODE_TYPE = "organization";

function generateNodeKey(id: string): string {
  return `${NODE_TYPE}:${id}`;
}

export function createOrganization(
  input: CreateOrganizationInput,
): OrganizationAttributes {
  const graph = getGraph();
  const now = new Date().toISOString();
  const id = input.id ?? crypto.randomUUID();

  const attributes: OrganizationAttributes = {
    ...input,
    id,
    confidence: input.confidence ?? 50,
    metadata: input.metadata ?? {},
    createdAt: now,
    updatedAt: now,
  };

  const validated = OrganizationAttributesSchema.parse(attributes);
  const nodeKey = generateNodeKey(validated.id);

  if (graph.hasNode(nodeKey)) {
    throw new Error(`Organization with id ${validated.id} already exists`);
  }

  graph.addNode(nodeKey, {
    ...validated,
    nodeType: NODE_TYPE,
  });

  return validated;
}

export function updateOrganization(
  id: string,
  input: UpdateOrganizationInput,
): OrganizationAttributes {
  const graph = getGraph();
  const nodeKey = generateNodeKey(id);

  if (!graph.hasNode(nodeKey)) {
    throw new Error(`Organization with id ${id} not found`);
  }

  const current = graph.getNodeAttributes(nodeKey) as OrganizationAttributes & {
    nodeType: string;
  };
  const now = new Date().toISOString();

  const updated: OrganizationAttributes = {
    ...current,
    ...input,
    id: current.id,
    createdAt: current.createdAt,
    updatedAt: now,
  };

  const validated = OrganizationAttributesSchema.parse(updated);

  graph.setNodeAttributes(nodeKey, {
    ...validated,
    nodeType: NODE_TYPE,
  });

  return validated;
}

export function getOrganization(id: string): OrganizationAttributes | null {
  const graph = getGraph();
  const nodeKey = generateNodeKey(id);

  if (!graph.hasNode(nodeKey)) {
    return null;
  }

  const attrs = graph.getNodeAttributes(nodeKey) as OrganizationAttributes & {
    nodeType: string;
  };
  const { nodeType: _, ...orgAttrs } = attrs;
  return OrganizationAttributesSchema.parse(orgAttrs);
}

export function deleteOrganization(id: string): boolean {
  const graph = getGraph();
  const nodeKey = generateNodeKey(id);

  if (!graph.hasNode(nodeKey)) {
    return false;
  }

  graph.dropNode(nodeKey);
  return true;
}

export function getAllOrganizations(): OrganizationAttributes[] {
  const graph = getGraph();
  const orgs: OrganizationAttributes[] = [];

  graph.forEachNode((nodeKey, attrs) => {
    if ((attrs as { nodeType?: string }).nodeType === NODE_TYPE) {
      const { nodeType: _, ...orgAttrs } = attrs as OrganizationAttributes & {
        nodeType: string;
      };
      orgs.push(OrganizationAttributesSchema.parse(orgAttrs));
    }
  });

  return orgs;
}

export function getOrganizationsByType(
  type: OrganizationType,
): OrganizationAttributes[] {
  const graph = getGraph();
  const results: OrganizationAttributes[] = [];

  graph.forEachNode((nodeKey, attrs) => {
    const typedAttrs = attrs as OrganizationAttributes & { nodeType?: string };
    if (typedAttrs.nodeType === NODE_TYPE && typedAttrs.type === type) {
      const { nodeType: _, ...orgAttrs } = typedAttrs;
      results.push(OrganizationAttributesSchema.parse(orgAttrs));
    }
  });

  return results;
}

export function searchOrganizationsByName(
  query: string,
): OrganizationAttributes[] {
  const graph = getGraph();
  const results: OrganizationAttributes[] = [];
  const lowerQuery = query.toLowerCase();

  graph.forEachNode((nodeKey, attrs) => {
    const typedAttrs = attrs as OrganizationAttributes & { nodeType?: string };
    if (typedAttrs.nodeType !== NODE_TYPE) return;

    if (typedAttrs.name.toLowerCase().includes(lowerQuery)) {
      const { nodeType: _, ...orgAttrs } = typedAttrs;
      results.push(OrganizationAttributesSchema.parse(orgAttrs));
    }
  });

  return results;
}
