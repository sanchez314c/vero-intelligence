/**
 * Document Node Model
 * Represents documents and evidence files in the investigation graph
 */

import { z } from "zod";
import { getGraph } from "../connection.js";

export const DocumentTypeSchema = z.enum([
  "pdf",
  "image",
  "email",
  "report",
  "transcript",
  "financial",
  "legal",
  "other",
]);
export type DocumentType = z.infer<typeof DocumentTypeSchema>;

export const DocumentAttributesSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(500),
  type: DocumentTypeSchema,
  evidenceId: z.string().uuid().optional(),
  summary: z.string().optional(),
  extractedText: z.string().optional(),
  filePath: z.string().optional(),
  fileSize: z.number().int().positive().optional(),
  mimeType: z.string().optional(),
  confidence: z.number().min(0).max(100).default(50),
  metadata: z.record(z.unknown()).default({}),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type DocumentAttributes = z.infer<typeof DocumentAttributesSchema>;

export const CreateDocumentInputSchema = DocumentAttributesSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  id: z.string().uuid().optional(),
});

export type CreateDocumentInput = z.infer<typeof CreateDocumentInputSchema>;

export const UpdateDocumentInputSchema =
  DocumentAttributesSchema.partial().omit({
    id: true,
    createdAt: true,
  });

export type UpdateDocumentInput = z.infer<typeof UpdateDocumentInputSchema>;

const NODE_TYPE = "document";

function generateNodeKey(id: string): string {
  return `${NODE_TYPE}:${id}`;
}

export function createDocument(input: CreateDocumentInput): DocumentAttributes {
  const graph = getGraph();
  const now = new Date().toISOString();
  const id = input.id ?? crypto.randomUUID();

  const attributes: DocumentAttributes = {
    ...input,
    id,
    confidence: input.confidence ?? 50,
    metadata: input.metadata ?? {},
    createdAt: now,
    updatedAt: now,
  };

  const validated = DocumentAttributesSchema.parse(attributes);
  const nodeKey = generateNodeKey(validated.id);

  if (graph.hasNode(nodeKey)) {
    throw new Error(`Document with id ${validated.id} already exists`);
  }

  graph.addNode(nodeKey, {
    ...validated,
    nodeType: NODE_TYPE,
  });

  return validated;
}

export function updateDocument(
  id: string,
  input: UpdateDocumentInput,
): DocumentAttributes {
  const graph = getGraph();
  const nodeKey = generateNodeKey(id);

  if (!graph.hasNode(nodeKey)) {
    throw new Error(`Document with id ${id} not found`);
  }

  const current = graph.getNodeAttributes(nodeKey) as DocumentAttributes & {
    nodeType: string;
  };
  const now = new Date().toISOString();

  const updated: DocumentAttributes = {
    ...current,
    ...input,
    id: current.id,
    createdAt: current.createdAt,
    updatedAt: now,
  };

  const validated = DocumentAttributesSchema.parse(updated);

  graph.setNodeAttributes(nodeKey, {
    ...validated,
    nodeType: NODE_TYPE,
  });

  return validated;
}

export function getDocument(id: string): DocumentAttributes | null {
  const graph = getGraph();
  const nodeKey = generateNodeKey(id);

  if (!graph.hasNode(nodeKey)) {
    return null;
  }

  const attrs = graph.getNodeAttributes(nodeKey) as DocumentAttributes & {
    nodeType: string;
  };
  const { nodeType: _, ...docAttrs } = attrs;
  return DocumentAttributesSchema.parse(docAttrs);
}

export function deleteDocument(id: string): boolean {
  const graph = getGraph();
  const nodeKey = generateNodeKey(id);

  if (!graph.hasNode(nodeKey)) {
    return false;
  }

  graph.dropNode(nodeKey);
  return true;
}

export function getAllDocuments(): DocumentAttributes[] {
  const graph = getGraph();
  const documents: DocumentAttributes[] = [];

  graph.forEachNode((nodeKey, attrs) => {
    if ((attrs as { nodeType?: string }).nodeType === NODE_TYPE) {
      const { nodeType: _, ...docAttrs } = attrs as DocumentAttributes & {
        nodeType: string;
      };
      documents.push(DocumentAttributesSchema.parse(docAttrs));
    }
  });

  return documents;
}

export function getDocumentsByType(type: DocumentType): DocumentAttributes[] {
  const graph = getGraph();
  const results: DocumentAttributes[] = [];

  graph.forEachNode((nodeKey, attrs) => {
    const typedAttrs = attrs as DocumentAttributes & { nodeType?: string };
    if (typedAttrs.nodeType === NODE_TYPE && typedAttrs.type === type) {
      const { nodeType: _, ...docAttrs } = typedAttrs;
      results.push(DocumentAttributesSchema.parse(docAttrs));
    }
  });

  return results;
}

export function getDocumentsByEvidenceId(
  evidenceId: string,
): DocumentAttributes[] {
  const graph = getGraph();
  const results: DocumentAttributes[] = [];

  graph.forEachNode((nodeKey, attrs) => {
    const typedAttrs = attrs as DocumentAttributes & { nodeType?: string };
    if (
      typedAttrs.nodeType === NODE_TYPE &&
      typedAttrs.evidenceId === evidenceId
    ) {
      const { nodeType: _, ...docAttrs } = typedAttrs;
      results.push(DocumentAttributesSchema.parse(docAttrs));
    }
  });

  return results;
}

export function searchDocuments(query: string): DocumentAttributes[] {
  const graph = getGraph();
  const results: DocumentAttributes[] = [];
  const lowerQuery = query.toLowerCase();

  graph.forEachNode((nodeKey, attrs) => {
    const typedAttrs = attrs as DocumentAttributes & { nodeType?: string };
    if (typedAttrs.nodeType !== NODE_TYPE) return;

    const titleMatch = typedAttrs.title.toLowerCase().includes(lowerQuery);
    const summaryMatch = typedAttrs.summary?.toLowerCase().includes(lowerQuery);
    const textMatch = typedAttrs.extractedText
      ?.toLowerCase()
      .includes(lowerQuery);

    if (titleMatch || summaryMatch || textMatch) {
      const { nodeType: _, ...docAttrs } = typedAttrs;
      results.push(DocumentAttributesSchema.parse(docAttrs));
    }
  });

  return results;
}
