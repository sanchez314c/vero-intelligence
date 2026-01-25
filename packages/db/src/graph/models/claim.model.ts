/**
 * Claim Node Model
 * Represents claims, assertions, and hypotheses in the investigation graph
 */

import { z } from "zod";
import { getGraph } from "../connection.js";

export const ClaimStatusSchema = z.enum([
  "unverified",
  "supported",
  "contradicted",
  "uncertain",
]);
export type ClaimStatus = z.infer<typeof ClaimStatusSchema>;

export const ClaimAttributesSchema = z.object({
  id: z.string().uuid(),
  content: z.string().min(1),
  hypothesisId: z.string().uuid().optional(),
  status: ClaimStatusSchema.default("unverified"),
  sources: z.array(z.string()).default([]),
  supportingEvidence: z.array(z.string().uuid()).default([]),
  contradictingEvidence: z.array(z.string().uuid()).default([]),
  confidence: z.number().min(0).max(100).default(50),
  metadata: z.record(z.unknown()).default({}),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type ClaimAttributes = z.infer<typeof ClaimAttributesSchema>;

export const CreateClaimInputSchema = ClaimAttributesSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  id: z.string().uuid().optional(),
});

export type CreateClaimInput = z.infer<typeof CreateClaimInputSchema>;

export const UpdateClaimInputSchema = ClaimAttributesSchema.partial().omit({
  id: true,
  createdAt: true,
});

export type UpdateClaimInput = z.infer<typeof UpdateClaimInputSchema>;

const NODE_TYPE = "claim";

function generateNodeKey(id: string): string {
  return `${NODE_TYPE}:${id}`;
}

export function createClaim(input: CreateClaimInput): ClaimAttributes {
  const graph = getGraph();
  const now = new Date().toISOString();
  const id = input.id ?? crypto.randomUUID();

  const attributes: ClaimAttributes = {
    ...input,
    id,
    status: input.status ?? "unverified",
    sources: input.sources ?? [],
    supportingEvidence: input.supportingEvidence ?? [],
    contradictingEvidence: input.contradictingEvidence ?? [],
    confidence: input.confidence ?? 50,
    metadata: input.metadata ?? {},
    createdAt: now,
    updatedAt: now,
  };

  const validated = ClaimAttributesSchema.parse(attributes);
  const nodeKey = generateNodeKey(validated.id);

  if (graph.hasNode(nodeKey)) {
    throw new Error(`Claim with id ${validated.id} already exists`);
  }

  graph.addNode(nodeKey, {
    ...validated,
    nodeType: NODE_TYPE,
  });

  return validated;
}

export function updateClaim(
  id: string,
  input: UpdateClaimInput,
): ClaimAttributes {
  const graph = getGraph();
  const nodeKey = generateNodeKey(id);

  if (!graph.hasNode(nodeKey)) {
    throw new Error(`Claim with id ${id} not found`);
  }

  const current = graph.getNodeAttributes(nodeKey) as ClaimAttributes & {
    nodeType: string;
  };
  const now = new Date().toISOString();

  const updated: ClaimAttributes = {
    ...current,
    ...input,
    id: current.id,
    createdAt: current.createdAt,
    updatedAt: now,
  };

  const validated = ClaimAttributesSchema.parse(updated);

  graph.setNodeAttributes(nodeKey, {
    ...validated,
    nodeType: NODE_TYPE,
  });

  return validated;
}

export function getClaim(id: string): ClaimAttributes | null {
  const graph = getGraph();
  const nodeKey = generateNodeKey(id);

  if (!graph.hasNode(nodeKey)) {
    return null;
  }

  const attrs = graph.getNodeAttributes(nodeKey) as ClaimAttributes & {
    nodeType: string;
  };
  const { nodeType: _, ...claimAttrs } = attrs;
  return ClaimAttributesSchema.parse(claimAttrs);
}

export function deleteClaim(id: string): boolean {
  const graph = getGraph();
  const nodeKey = generateNodeKey(id);

  if (!graph.hasNode(nodeKey)) {
    return false;
  }

  graph.dropNode(nodeKey);
  return true;
}

export function getAllClaims(): ClaimAttributes[] {
  const graph = getGraph();
  const claims: ClaimAttributes[] = [];

  graph.forEachNode((nodeKey, attrs) => {
    if ((attrs as { nodeType?: string }).nodeType === NODE_TYPE) {
      const { nodeType: _, ...claimAttrs } = attrs as ClaimAttributes & {
        nodeType: string;
      };
      claims.push(ClaimAttributesSchema.parse(claimAttrs));
    }
  });

  return claims;
}

export function getClaimsByStatus(status: ClaimStatus): ClaimAttributes[] {
  const graph = getGraph();
  const results: ClaimAttributes[] = [];

  graph.forEachNode((nodeKey, attrs) => {
    const typedAttrs = attrs as ClaimAttributes & { nodeType?: string };
    if (typedAttrs.nodeType === NODE_TYPE && typedAttrs.status === status) {
      const { nodeType: _, ...claimAttrs } = typedAttrs;
      results.push(ClaimAttributesSchema.parse(claimAttrs));
    }
  });

  return results;
}

export function getClaimsByHypothesisId(
  hypothesisId: string,
): ClaimAttributes[] {
  const graph = getGraph();
  const results: ClaimAttributes[] = [];

  graph.forEachNode((nodeKey, attrs) => {
    const typedAttrs = attrs as ClaimAttributes & { nodeType?: string };
    if (
      typedAttrs.nodeType === NODE_TYPE &&
      typedAttrs.hypothesisId === hypothesisId
    ) {
      const { nodeType: _, ...claimAttrs } = typedAttrs;
      results.push(ClaimAttributesSchema.parse(claimAttrs));
    }
  });

  return results;
}

export function searchClaims(query: string): ClaimAttributes[] {
  const graph = getGraph();
  const results: ClaimAttributes[] = [];
  const lowerQuery = query.toLowerCase();

  graph.forEachNode((nodeKey, attrs) => {
    const typedAttrs = attrs as ClaimAttributes & { nodeType?: string };
    if (typedAttrs.nodeType !== NODE_TYPE) return;

    if (typedAttrs.content.toLowerCase().includes(lowerQuery)) {
      const { nodeType: _, ...claimAttrs } = typedAttrs;
      results.push(ClaimAttributesSchema.parse(claimAttrs));
    }
  });

  return results;
}

export function addSupportingEvidence(
  claimId: string,
  evidenceId: string,
): ClaimAttributes {
  const claim = getClaim(claimId);
  if (!claim) {
    throw new Error(`Claim with id ${claimId} not found`);
  }

  const supportingEvidence = [...claim.supportingEvidence];
  if (!supportingEvidence.includes(evidenceId)) {
    supportingEvidence.push(evidenceId);
  }

  return updateClaim(claimId, { supportingEvidence });
}

export function addContradictingEvidence(
  claimId: string,
  evidenceId: string,
): ClaimAttributes {
  const claim = getClaim(claimId);
  if (!claim) {
    throw new Error(`Claim with id ${claimId} not found`);
  }

  const contradictingEvidence = [...claim.contradictingEvidence];
  if (!contradictingEvidence.includes(evidenceId)) {
    contradictingEvidence.push(evidenceId);
  }

  return updateClaim(claimId, { contradictingEvidence });
}

export function evaluateClaimConfidence(claimId: string): number {
  const claim = getClaim(claimId);
  if (!claim) {
    throw new Error(`Claim with id ${claimId} not found`);
  }

  const supportCount = claim.supportingEvidence.length;
  const contradictCount = claim.contradictingEvidence.length;
  const total = supportCount + contradictCount;

  if (total === 0) {
    return 50;
  }

  const baseConfidence = (supportCount / total) * 100;
  const evidenceWeight = Math.min(total * 5, 25);

  return Math.min(
    100,
    Math.max(
      0,
      baseConfidence +
        evidenceWeight * (supportCount > contradictCount ? 1 : -1),
    ),
  );
}
