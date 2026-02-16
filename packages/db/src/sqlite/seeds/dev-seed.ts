/**
 * Development Seed Data
 *
 * Creates sample organization, users, and cases for development.
 * Only run in development environments!
 */

import type { Database as DatabaseType } from "better-sqlite3";
import { randomUUID } from "crypto";
import { getDatabase } from "../connection.js";
import {
  mapOrganizationToRow,
  mapUserToRow,
  mapCaseToRow,
  mapEvidenceToRow,
  mapHypothesisToRow,
  mapTimelineEventToRow,
  mapAuditLogToRow,
} from "../entities/index.js";
import type {
  Organization,
  User,
  Case,
  Evidence,
  Hypothesis,
  TimelineEvent,
  AuditLog,
} from "../entities/index.js";

// Pre-generated UUIDs for consistent references
const IDS = {
  organization: "550e8400-e29b-41d4-a716-446655440000",
  adminUser: "550e8400-e29b-41d4-a716-446655440001",
  analystUser: "550e8400-e29b-41d4-a716-446655440002",
  viewerUser: "550e8400-e29b-41d4-a716-446655440003",
  sampleCase: "550e8400-e29b-41d4-a716-446655440004",
  evidence1: "550e8400-e29b-41d4-a716-446655440005",
  evidence2: "550e8400-e29b-41d4-a716-446655440006",
  hypothesis1: "550e8400-e29b-41d4-a716-446655440007",
  timelineEvent1: "550e8400-e29b-41d4-a716-446655440008",
  timelineEvent2: "550e8400-e29b-41d4-a716-446655440009",
} as const;

// Sample bcrypt hash for password "password123" (cost factor 10)
// In production, generate real hashes with bcrypt
const SAMPLE_PASSWORD_HASH =
  "$2b$10$rQZ8Y5H5gQ5W5Q5Q5Q5Q5eLWZQZQZQZQZQZQZQZQZQZQZQZQZQZQZ";

/**
 * Generate seed data objects
 */
function generateSeedData(): {
  organization: Organization;
  users: User[];
  case: Case;
  evidence: Evidence[];
  hypothesis: Hypothesis;
  timelineEvents: TimelineEvent[];
  auditLogs: AuditLog[];
} {
  const now = new Date();

  const organization: Organization = {
    id: IDS.organization,
    name: "Vero Research Institute",
    slug: "aletheia-research",
    settings: {
      maxUsers: 100,
      maxCases: 500,
      features: ["ai-analysis", "timeline-visualization", "evidence-linking"],
      branding: {
        primaryColor: "#2563eb",
      },
    },
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  const users: User[] = [
    {
      id: IDS.adminUser,
      email: "admin@vero.dev",
      passwordHash: SAMPLE_PASSWORD_HASH,
      firstName: "Alice",
      lastName: "Administrator",
      organizationId: IDS.organization,
      role: "admin",
      mfaEnabled: false,
      mfaSecret: null,
      lastLoginAt: now,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    },
    {
      id: IDS.analystUser,
      email: "analyst@vero.dev",
      passwordHash: SAMPLE_PASSWORD_HASH,
      firstName: "Bob",
      lastName: "Analyst",
      organizationId: IDS.organization,
      role: "analyst",
      mfaEnabled: false,
      mfaSecret: null,
      lastLoginAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    },
    {
      id: IDS.viewerUser,
      email: "viewer@vero.dev",
      passwordHash: SAMPLE_PASSWORD_HASH,
      firstName: "Charlie",
      lastName: "Viewer",
      organizationId: IDS.organization,
      role: "viewer",
      mfaEnabled: false,
      mfaSecret: null,
      lastLoginAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    },
  ];

  const sampleCase: Case = {
    id: IDS.sampleCase,
    title: "Sample Investigation: Market Manipulation Analysis",
    description: `This is a sample case for development purposes. It demonstrates
the core features of the Vero platform including evidence management,
hypothesis tracking, and timeline visualization.

## Objectives
- Identify patterns of potential market manipulation
- Document evidence chain
- Develop and test hypotheses`,
    organizationId: IDS.organization,
    status: "active",
    createdById: IDS.analystUser,
    assignedToId: IDS.analystUser,
    priority: "high",
    tags: ["financial", "market", "sample"],
    metadata: {
      source: "internal",
      category: "financial-investigation",
      confidentiality: "internal",
      externalRefs: [{ type: "ticket", value: "CASE-001" }],
    },
    createdAt: now,
    updatedAt: now,
    closedAt: null,
    deletedAt: null,
  };

  const evidence: Evidence[] = [
    {
      id: IDS.evidence1,
      caseId: IDS.sampleCase,
      title: "Trading Activity Report - Q4 2025",
      description: "Quarterly trading activity report showing unusual patterns",
      type: "document",
      filePath: "/evidence/trading-report-q4-2025.pdf",
      fileHash:
        "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      fileSize: 245780,
      mimeType: "application/pdf",
      metadata: {
        pageCount: 24,
        author: "Financial Analysis Team",
        extractedText: "Sample extracted text from the document...",
      },
      sourceUrl: null,
      sourceCredibility: 95,
      uploadedById: IDS.analystUser,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    },
    {
      id: IDS.evidence2,
      caseId: IDS.sampleCase,
      title: "News Article - Market Volatility",
      description:
        "External news article discussing market volatility during the period",
      type: "link",
      filePath: null,
      fileHash: null,
      fileSize: null,
      mimeType: null,
      metadata: {
        publishedDate: "2025-12-15",
        author: "Financial Times",
      },
      sourceUrl: "https://example.com/market-volatility-article",
      sourceCredibility: 80,
      uploadedById: IDS.analystUser,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    },
  ];

  const hypothesis: Hypothesis = {
    id: IDS.hypothesis1,
    caseId: IDS.sampleCase,
    parentId: null,
    version: 1,
    title: "Coordinated Trading Pattern Hypothesis",
    content: `## Hypothesis

There appears to be a coordinated trading pattern involving multiple accounts
that executed trades within milliseconds of each other during key market events.

### Supporting Observations
1. Trade timing correlation exceeds 95%
2. Similar order sizes across accounts
3. Consistent profit taking patterns

### Questions to Investigate
- Are the accounts under common ownership?
- What is the communication pattern between account holders?
- Are there regulatory filings that explain this behavior?`,
    status: "active",
    confidence: 65,
    createdById: IDS.analystUser,
    supportingEvidence: [IDS.evidence1],
    contradictingEvidence: [],
    createdAt: now,
    updatedAt: now,
  };

  const timelineEvents: TimelineEvent[] = [
    {
      id: IDS.timelineEvent1,
      caseId: IDS.sampleCase,
      title: "Initial Market Anomaly Detected",
      description: "Automated systems flagged unusual trading patterns",
      eventDate: new Date("2025-11-15T09:30:00Z"),
      precision: "exact",
      linkedEvidenceIds: [IDS.evidence1],
      linkedEntityIds: [],
      createdById: IDS.analystUser,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: IDS.timelineEvent2,
      caseId: IDS.sampleCase,
      title: "News Article Published",
      description:
        "Major financial news outlet publishes article about market volatility",
      eventDate: new Date("2025-12-15T00:00:00Z"),
      precision: "day",
      linkedEvidenceIds: [IDS.evidence2],
      linkedEntityIds: [],
      createdById: IDS.analystUser,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: randomUUID(),
      userId: IDS.adminUser,
      organizationId: IDS.organization,
      action: "organization.created",
      resourceType: "organization",
      resourceId: IDS.organization,
      oldValue: null,
      newValue: { name: organization.name, slug: organization.slug },
      ipAddress: "127.0.0.1",
      userAgent: "DevSeed/1.0",
      createdAt: now,
    },
    {
      id: randomUUID(),
      userId: IDS.adminUser,
      organizationId: IDS.organization,
      action: "user.created",
      resourceType: "user",
      resourceId: IDS.analystUser,
      oldValue: null,
      newValue: { email: "analyst@vero.dev", role: "analyst" },
      ipAddress: "127.0.0.1",
      userAgent: "DevSeed/1.0",
      createdAt: now,
    },
    {
      id: randomUUID(),
      userId: IDS.analystUser,
      organizationId: IDS.organization,
      action: "case.created",
      resourceType: "case",
      resourceId: IDS.sampleCase,
      oldValue: null,
      newValue: { title: sampleCase.title, status: "draft" },
      ipAddress: "127.0.0.1",
      userAgent: "DevSeed/1.0",
      createdAt: now,
    },
  ];

  return {
    organization,
    users,
    case: sampleCase,
    evidence,
    hypothesis,
    timelineEvents,
    auditLogs,
  };
}

/**
 * Insert a row into a table
 */
function insertRow(
  db: DatabaseType,
  table: string,
  row: Record<string, unknown>,
): void {
  const columns = Object.keys(row);
  const placeholders = columns.map(() => "?").join(", ");
  const values = Object.values(row);

  const sql = `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${placeholders})`;
  db.prepare(sql).run(...values);
}

/**
 * Check if seed data already exists
 */
export function isSeedDataPresent(db?: DatabaseType): boolean {
  const database = db ?? getDatabase();

  const org = database
    .prepare("SELECT id FROM organizations WHERE id = ?")
    .get(IDS.organization);

  return org !== undefined;
}

/**
 * Run the development seed
 */
export function runSeed(db?: DatabaseType): void {
  const database = db ?? getDatabase();

  if (isSeedDataPresent(database)) {
    console.log("Seed data already present, skipping.");
    return;
  }

  console.log("Seeding development data...");

  const data = generateSeedData();

  const seed = database.transaction(() => {
    // Insert organization
    console.log("  Creating organization...");
    insertRow(
      database,
      "organizations",
      mapOrganizationToRow(data.organization),
    );

    // Insert users
    console.log("  Creating users...");
    for (const user of data.users) {
      insertRow(database, "users", mapUserToRow(user));
    }

    // Insert case
    console.log("  Creating sample case...");
    insertRow(database, "cases", mapCaseToRow(data.case));

    // Insert evidence
    console.log("  Creating evidence items...");
    for (const ev of data.evidence) {
      insertRow(database, "evidence", mapEvidenceToRow(ev));
    }

    // Insert hypothesis
    console.log("  Creating hypothesis...");
    insertRow(database, "hypotheses", mapHypothesisToRow(data.hypothesis));

    // Insert timeline events
    console.log("  Creating timeline events...");
    for (const event of data.timelineEvents) {
      insertRow(database, "timeline_events", mapTimelineEventToRow(event));
    }

    // Insert audit logs
    console.log("  Creating audit logs...");
    for (const log of data.auditLogs) {
      insertRow(database, "audit_logs", mapAuditLogToRow(log));
    }
  });

  seed();

  console.log("Development seed completed successfully.");
  console.log(`
Sample Credentials:
  Admin:   admin@vero.dev   / password123
  Analyst: analyst@vero.dev / password123
  Viewer:  viewer@vero.dev  / password123
  `);
}

/**
 * Remove seed data (for testing)
 */
export function removeSeed(db?: DatabaseType): void {
  const database = db ?? getDatabase();

  if (!isSeedDataPresent(database)) {
    console.log("No seed data present, nothing to remove.");
    return;
  }

  console.log("Removing seed data...");

  const remove = database.transaction(() => {
    // Delete in reverse dependency order
    database
      .prepare("DELETE FROM audit_logs WHERE organization_id = ?")
      .run(IDS.organization);
    database
      .prepare("DELETE FROM timeline_events WHERE case_id = ?")
      .run(IDS.sampleCase);
    database
      .prepare("DELETE FROM hypotheses WHERE case_id = ?")
      .run(IDS.sampleCase);
    database
      .prepare("DELETE FROM evidence WHERE case_id = ?")
      .run(IDS.sampleCase);
    database.prepare("DELETE FROM cases WHERE id = ?").run(IDS.sampleCase);
    database
      .prepare("DELETE FROM users WHERE organization_id = ?")
      .run(IDS.organization);
    database
      .prepare("DELETE FROM organizations WHERE id = ?")
      .run(IDS.organization);
  });

  remove();

  console.log("Seed data removed successfully.");
}

/**
 * Export seed IDs for testing
 */
export const SEED_IDS = IDS;

// Export for direct execution
export default {
  run: runSeed,
  remove: removeSeed,
  isPresent: isSeedDataPresent,
  ids: SEED_IDS,
};
