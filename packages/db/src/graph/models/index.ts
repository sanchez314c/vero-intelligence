/**
 * Graph Models Barrel Export
 */

export * from "./person.model.js";
export * from "./organization.model.js";
export * from "./location.model.js";
export * from "./event.model.js";
export * from "./document.model.js";
export * from "./claim.model.js";

export type NodeType =
  | "person"
  | "organization"
  | "location"
  | "event"
  | "document"
  | "claim";

export const NODE_TYPES: readonly NodeType[] = [
  "person",
  "organization",
  "location",
  "event",
  "document",
  "claim",
] as const;

export function parseNodeKey(nodeKey: string): {
  nodeType: NodeType;
  id: string;
} {
  const [nodeType, ...idParts] = nodeKey.split(":");
  const id = idParts.join(":");

  if (!NODE_TYPES.includes(nodeType as NodeType)) {
    throw new Error(`Invalid node type: ${nodeType}`);
  }

  return { nodeType: nodeType as NodeType, id };
}

export function buildNodeKey(nodeType: NodeType, id: string): string {
  return `${nodeType}:${id}`;
}
