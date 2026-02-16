/**
 * Development Seed Data
 * Sample investigation network for development and testing
 */

import { getGraph, resetGraph } from "../connection.js";
import { createPerson } from "../models/person.model.js";
import { createOrganization } from "../models/organization.model.js";
import { createLocation } from "../models/location.model.js";
import { createEvent } from "../models/event.model.js";
import { createDocument } from "../models/document.model.js";
import { createClaim } from "../models/claim.model.js";
import {
  RELATIONSHIP_TYPES,
  createBaseEdgeAttributes,
} from "../relationships/types.js";

export interface SeedResult {
  personIds: string[];
  organizationIds: string[];
  locationIds: string[];
  eventIds: string[];
  documentIds: string[];
  claimIds: string[];
  edgeCount: number;
}

/**
 * Create sample investigation network
 */
export function seedDevData(): SeedResult {
  resetGraph();
  const graph = getGraph();

  const person1 = createPerson({
    name: "John Smith",
    aliases: ["J. Smith", "Johnny"],
    description: "Former CFO of Meridian Holdings",
    occupation: "Financial Executive",
    nationality: "United States",
    confidence: 85,
    metadata: { primarySubject: true },
  });

  const person2 = createPerson({
    name: "Sarah Chen",
    aliases: ["S. Chen"],
    description: "Whistleblower and former accountant",
    occupation: "Accountant",
    nationality: "United States",
    confidence: 90,
    metadata: { role: "whistleblower" },
  });

  const person3 = createPerson({
    name: "Michael Torres",
    description: "CEO of Meridian Holdings",
    occupation: "Chief Executive Officer",
    nationality: "United States",
    confidence: 80,
  });

  const person4 = createPerson({
    name: "Elena Vasquez",
    description: "Board member and investor",
    occupation: "Investor",
    nationality: "Spain",
    confidence: 70,
  });

  const person5 = createPerson({
    name: "Robert Kim",
    description: "External auditor",
    occupation: "Auditor",
    nationality: "South Korea",
    confidence: 75,
  });

  const org1 = createOrganization({
    name: "Meridian Holdings LLC",
    type: "company",
    headquarters: "New York, NY",
    website: "https://meridian-holdings.example.com",
    description: "Private equity firm under investigation",
    confidence: 95,
  });

  const org2 = createOrganization({
    name: "Coastal Ventures Inc",
    type: "company",
    headquarters: "Miami, FL",
    description: "Subsidiary company used for transactions",
    confidence: 80,
  });

  const org3 = createOrganization({
    name: "Securities and Exchange Commission",
    type: "government",
    headquarters: "Washington, DC",
    website: "https://www.sec.gov",
    description: "Federal regulatory agency",
    confidence: 100,
  });

  const loc1 = createLocation({
    name: "Meridian Tower",
    type: "address",
    address: "350 5th Avenue, Suite 4500",
    city: "New York",
    country: "United States",
    postalCode: "10118",
    latitude: 40.7484,
    longitude: -73.9857,
    confidence: 95,
  });

  const loc2 = createLocation({
    name: "Grand Cayman Office",
    type: "address",
    country: "Cayman Islands",
    description: "Offshore subsidiary office",
    confidence: 65,
  });

  const loc3 = createLocation({
    name: "Miami Beach Resort",
    type: "address",
    address: "4441 Collins Avenue",
    city: "Miami Beach",
    country: "United States",
    latitude: 25.8167,
    longitude: -80.1225,
    confidence: 85,
  });

  const event1 = createEvent({
    name: "Q3 Board Meeting",
    description:
      "Quarterly board meeting where irregular transactions were discussed",
    eventDate: new Date("2024-09-15T14:00:00Z").toISOString(),
    endDate: new Date("2024-09-15T17:00:00Z").toISOString(),
    type: "meeting",
    confidence: 90,
  });

  const event2 = createEvent({
    name: "Wire Transfer to Cayman Account",
    description: "Large wire transfer flagged by compliance",
    eventDate: new Date("2024-10-02T09:30:00Z").toISOString(),
    type: "transaction",
    confidence: 95,
    metadata: { amount: 2500000, currency: "USD" },
  });

  const event3 = createEvent({
    name: "Whistleblower Report Filed",
    description: "Sarah Chen files formal complaint with SEC",
    eventDate: new Date("2024-11-10T10:00:00Z").toISOString(),
    type: "communication",
    confidence: 100,
  });

  const doc1 = createDocument({
    title: "Q3 2024 Financial Statements",
    type: "financial",
    summary: "Quarterly financial statements with noted discrepancies",
    confidence: 85,
    metadata: { pages: 45, redacted: false },
  });

  const doc2 = createDocument({
    title: "Whistleblower Complaint - SEC Form TCR",
    type: "legal",
    summary: "Formal SEC complaint detailing alleged securities violations",
    confidence: 95,
  });

  const doc3 = createDocument({
    title: "Email Chain - Offshore Transfers",
    type: "email",
    summary: "Internal emails discussing fund transfers to Cayman subsidiary",
    extractedText: "Discussion of transfer procedures and approval chain...",
    confidence: 80,
  });

  const claim1 = createClaim({
    content:
      "Meridian Holdings engaged in securities fraud through manipulation of quarterly reports",
    status: "unverified",
    confidence: 60,
    sources: ["SEC complaint", "Internal documents"],
  });

  const claim2 = createClaim({
    content: "John Smith authorized irregular transfers to offshore accounts",
    status: "supported",
    confidence: 75,
    supportingEvidence: [doc3.id],
  });

  const claim3 = createClaim({
    content: "The offshore transfers were legitimate business expenses",
    status: "contradicted",
    confidence: 30,
  });

  const personIds = [
    person1.id,
    person2.id,
    person3.id,
    person4.id,
    person5.id,
  ];
  const organizationIds = [org1.id, org2.id, org3.id];
  const locationIds = [loc1.id, loc2.id, loc3.id];
  const eventIds = [event1.id, event2.id, event3.id];
  const documentIds = [doc1.id, doc2.id, doc3.id];
  const claimIds = [claim1.id, claim2.id, claim3.id];

  const edges: Array<{
    source: string;
    target: string;
    type: string;
    attrs?: Record<string, unknown>;
  }> = [
    {
      source: `person:${person1.id}`,
      target: `organization:${org1.id}`,
      type: RELATIONSHIP_TYPES.WORKS_FOR,
      attrs: { role: "CFO", current: false },
    },
    {
      source: `person:${person2.id}`,
      target: `organization:${org1.id}`,
      type: RELATIONSHIP_TYPES.WORKS_FOR,
      attrs: { role: "Accountant", current: false },
    },
    {
      source: `person:${person3.id}`,
      target: `organization:${org1.id}`,
      type: RELATIONSHIP_TYPES.WORKS_FOR,
      attrs: { role: "CEO", current: true },
    },
    {
      source: `person:${person4.id}`,
      target: `organization:${org1.id}`,
      type: RELATIONSHIP_TYPES.MEMBER_OF,
      attrs: { role: "Board Member" },
    },
    {
      source: `person:${person5.id}`,
      target: `organization:${org1.id}`,
      type: RELATIONSHIP_TYPES.RELATED_TO,
      attrs: { relation: "External Auditor" },
    },

    {
      source: `person:${person1.id}`,
      target: `person:${person3.id}`,
      type: RELATIONSHIP_TYPES.KNOWS,
      attrs: { nature: "professional", strength: "strong" },
    },
    {
      source: `person:${person1.id}`,
      target: `person:${person2.id}`,
      type: RELATIONSHIP_TYPES.KNOWS,
      attrs: { nature: "professional", strength: "moderate" },
    },
    {
      source: `person:${person3.id}`,
      target: `person:${person4.id}`,
      type: RELATIONSHIP_TYPES.KNOWS,
      attrs: { nature: "professional", strength: "strong" },
    },

    {
      source: `organization:${org1.id}`,
      target: `organization:${org2.id}`,
      type: RELATIONSHIP_TYPES.OWNS,
      attrs: { percentage: 100, ownershipType: "direct" },
    },

    {
      source: `organization:${org1.id}`,
      target: `location:${loc1.id}`,
      type: RELATIONSHIP_TYPES.LOCATED_AT,
      attrs: { locationType: "headquarters" },
    },
    {
      source: `organization:${org2.id}`,
      target: `location:${loc2.id}`,
      type: RELATIONSHIP_TYPES.LOCATED_AT,
      attrs: { locationType: "office" },
    },

    {
      source: `event:${event1.id}`,
      target: `location:${loc1.id}`,
      type: RELATIONSHIP_TYPES.OCCURRED_AT,
    },
    {
      source: `event:${event2.id}`,
      target: `location:${loc2.id}`,
      type: RELATIONSHIP_TYPES.OCCURRED_AT,
    },
    {
      source: `event:${event3.id}`,
      target: `location:${loc1.id}`,
      type: RELATIONSHIP_TYPES.OCCURRED_AT,
    },

    {
      source: `person:${person1.id}`,
      target: `event:${event1.id}`,
      type: RELATIONSHIP_TYPES.PARTICIPATED_IN,
      attrs: { role: "Presenter" },
    },
    {
      source: `person:${person3.id}`,
      target: `event:${event1.id}`,
      type: RELATIONSHIP_TYPES.PARTICIPATED_IN,
      attrs: { role: "Chair" },
    },
    {
      source: `person:${person4.id}`,
      target: `event:${event1.id}`,
      type: RELATIONSHIP_TYPES.PARTICIPATED_IN,
      attrs: { role: "Attendee" },
    },
    {
      source: `person:${person1.id}`,
      target: `event:${event2.id}`,
      type: RELATIONSHIP_TYPES.PARTICIPATED_IN,
      attrs: { role: "Authorizer" },
    },
    {
      source: `person:${person2.id}`,
      target: `event:${event3.id}`,
      type: RELATIONSHIP_TYPES.PARTICIPATED_IN,
      attrs: { role: "Filer" },
    },

    {
      source: `document:${doc1.id}`,
      target: `person:${person1.id}`,
      type: RELATIONSHIP_TYPES.MENTIONS,
      attrs: { sentiment: "neutral" },
    },
    {
      source: `document:${doc1.id}`,
      target: `organization:${org1.id}`,
      type: RELATIONSHIP_TYPES.MENTIONS,
      attrs: { sentiment: "neutral" },
    },
    {
      source: `document:${doc2.id}`,
      target: `person:${person1.id}`,
      type: RELATIONSHIP_TYPES.MENTIONS,
      attrs: { sentiment: "negative" },
    },
    {
      source: `document:${doc2.id}`,
      target: `person:${person3.id}`,
      type: RELATIONSHIP_TYPES.MENTIONS,
      attrs: { sentiment: "negative" },
    },
    {
      source: `document:${doc3.id}`,
      target: `event:${event2.id}`,
      type: RELATIONSHIP_TYPES.MENTIONS,
    },

    {
      source: `person:${person2.id}`,
      target: `document:${doc2.id}`,
      type: RELATIONSHIP_TYPES.AUTHORED,
    },
    {
      source: `person:${person5.id}`,
      target: `document:${doc1.id}`,
      type: RELATIONSHIP_TYPES.AUTHORED,
    },

    {
      source: `document:${doc2.id}`,
      target: `claim:${claim1.id}`,
      type: RELATIONSHIP_TYPES.SUPPORTS,
      attrs: { strength: "strong" },
    },
    {
      source: `document:${doc3.id}`,
      target: `claim:${claim2.id}`,
      type: RELATIONSHIP_TYPES.SUPPORTS,
      attrs: { strength: "moderate" },
    },
    {
      source: `document:${doc1.id}`,
      target: `claim:${claim3.id}`,
      type: RELATIONSHIP_TYPES.CONTRADICTS,
      attrs: { strength: "moderate" },
    },

    {
      source: `claim:${claim2.id}`,
      target: `claim:${claim1.id}`,
      type: RELATIONSHIP_TYPES.SUPPORTS,
      attrs: { strength: "moderate" },
    },
    {
      source: `claim:${claim3.id}`,
      target: `claim:${claim1.id}`,
      type: RELATIONSHIP_TYPES.CONTRADICTS,
      attrs: { strength: "weak" },
    },

    {
      source: `person:${person2.id}`,
      target: `organization:${org3.id}`,
      type: RELATIONSHIP_TYPES.RELATED_TO,
      attrs: { relation: "Filed complaint with" },
    },
  ];

  for (const edge of edges) {
    const baseAttrs = createBaseEdgeAttributes({ confidence: 75 });
    const attrs = {
      ...baseAttrs,
      relationshipType: edge.type,
      ...edge.attrs,
    };
    graph.addEdge(edge.source, edge.target, attrs);
  }

  return {
    personIds,
    organizationIds,
    locationIds,
    eventIds,
    documentIds,
    claimIds,
    edgeCount: edges.length,
  };
}

/**
 * Check if the graph has seed data
 */
export function hasSeedData(): boolean {
  const graph = getGraph();
  return graph.order > 0;
}

/**
 * Clear all seed data
 */
export function clearSeedData(): void {
  resetGraph();
}
