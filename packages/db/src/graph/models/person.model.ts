/**
 * Person Node Model
 * Represents individuals in the investigation graph
 */

import { z } from "zod";
import { getGraph } from "../connection.js";

export const PersonAttributesSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(500),
  aliases: z.array(z.string()).default([]),
  description: z.string().optional(),
  dateOfBirth: z.string().datetime().optional(),
  dateOfDeath: z.string().datetime().optional(),
  occupation: z.string().optional(),
  nationality: z.string().optional(),
  confidence: z.number().min(0).max(100).default(50),
  metadata: z.record(z.unknown()).default({}),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type PersonAttributes = z.infer<typeof PersonAttributesSchema>;

export const CreatePersonInputSchema = PersonAttributesSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  id: z.string().uuid().optional(),
});

export type CreatePersonInput = z.infer<typeof CreatePersonInputSchema>;

export const UpdatePersonInputSchema = PersonAttributesSchema.partial().omit({
  id: true,
  createdAt: true,
});

export type UpdatePersonInput = z.infer<typeof UpdatePersonInputSchema>;

const NODE_TYPE = "person";

function generateNodeKey(id: string): string {
  return `${NODE_TYPE}:${id}`;
}

export function createPerson(input: CreatePersonInput): PersonAttributes {
  const graph = getGraph();
  const now = new Date().toISOString();
  const id = input.id ?? crypto.randomUUID();

  const attributes: PersonAttributes = {
    ...input,
    id,
    aliases: input.aliases ?? [],
    confidence: input.confidence ?? 50,
    metadata: input.metadata ?? {},
    createdAt: now,
    updatedAt: now,
  };

  const validated = PersonAttributesSchema.parse(attributes);
  const nodeKey = generateNodeKey(validated.id);

  if (graph.hasNode(nodeKey)) {
    throw new Error(`Person with id ${validated.id} already exists`);
  }

  graph.addNode(nodeKey, {
    ...validated,
    nodeType: NODE_TYPE,
  });

  return validated;
}

export function updatePerson(
  id: string,
  input: UpdatePersonInput,
): PersonAttributes {
  const graph = getGraph();
  const nodeKey = generateNodeKey(id);

  if (!graph.hasNode(nodeKey)) {
    throw new Error(`Person with id ${id} not found`);
  }

  const current = graph.getNodeAttributes(nodeKey) as PersonAttributes & {
    nodeType: string;
  };
  const now = new Date().toISOString();

  const updated: PersonAttributes = {
    ...current,
    ...input,
    id: current.id,
    createdAt: current.createdAt,
    updatedAt: now,
  };

  const validated = PersonAttributesSchema.parse(updated);

  graph.setNodeAttributes(nodeKey, {
    ...validated,
    nodeType: NODE_TYPE,
  });

  return validated;
}

export function getPerson(id: string): PersonAttributes | null {
  const graph = getGraph();
  const nodeKey = generateNodeKey(id);

  if (!graph.hasNode(nodeKey)) {
    return null;
  }

  const attrs = graph.getNodeAttributes(nodeKey) as PersonAttributes & {
    nodeType: string;
  };
  const { nodeType: _, ...personAttrs } = attrs;
  return PersonAttributesSchema.parse(personAttrs);
}

export function deletePerson(id: string): boolean {
  const graph = getGraph();
  const nodeKey = generateNodeKey(id);

  if (!graph.hasNode(nodeKey)) {
    return false;
  }

  graph.dropNode(nodeKey);
  return true;
}

export function getAllPersons(): PersonAttributes[] {
  const graph = getGraph();
  const persons: PersonAttributes[] = [];

  graph.forEachNode((nodeKey, attrs) => {
    if ((attrs as { nodeType?: string }).nodeType === NODE_TYPE) {
      const { nodeType: _, ...personAttrs } = attrs as PersonAttributes & {
        nodeType: string;
      };
      persons.push(PersonAttributesSchema.parse(personAttrs));
    }
  });

  return persons;
}

export function searchPersonsByName(query: string): PersonAttributes[] {
  const graph = getGraph();
  const results: PersonAttributes[] = [];
  const lowerQuery = query.toLowerCase();

  graph.forEachNode((nodeKey, attrs) => {
    const typedAttrs = attrs as PersonAttributes & { nodeType?: string };
    if (typedAttrs.nodeType !== NODE_TYPE) return;

    const nameMatch = typedAttrs.name.toLowerCase().includes(lowerQuery);
    const aliasMatch = typedAttrs.aliases?.some((a: string) =>
      a.toLowerCase().includes(lowerQuery),
    );

    if (nameMatch || aliasMatch) {
      const { nodeType: _, ...personAttrs } = typedAttrs;
      results.push(PersonAttributesSchema.parse(personAttrs));
    }
  });

  return results;
}
