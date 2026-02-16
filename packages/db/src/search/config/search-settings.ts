/**
 * @fileoverview Search configuration for MiniSearch indexes
 * @module @vero/db/search/config
 */

import { z } from "zod";

// ============================================================================
// Boost Configuration
// ============================================================================

export const EVIDENCE_BOOSTS = {
  title: 2.0,
  description: 1.5,
  extractedText: 1.0,
  type: 0.5,
} as const;

export const ENTITY_BOOSTS = {
  name: 2.5,
  aliases: 2.0,
  description: 1.0,
  type: 0.5,
} as const;

export const CASE_BOOSTS = {
  title: 2.0,
  description: 1.5,
  tags: 1.2,
  status: 0.3,
} as const;

// ============================================================================
// Fuzzy Match Settings
// ============================================================================

export const FUZZY_SETTINGS = {
  /** Fuzzy matching threshold (0 = exact, 1 = very fuzzy) */
  threshold: 0.2,
  /** Minimum term length to apply fuzzy matching */
  minLength: 3,
  /** Maximum edit distance for fuzzy matching */
  maxEdits: 2,
} as const;

// ============================================================================
// Prefix Search Settings
// ============================================================================

export const PREFIX_SETTINGS = {
  /** Enable prefix search */
  enabled: true,
  /** Minimum term length for prefix search */
  minLength: 2,
} as const;

// ============================================================================
// Stopwords Configuration
// ============================================================================

/**
 * Common stopwords to ignore during indexing and search
 * These words are too common to provide meaningful search discrimination
 */
export const STOPWORDS = new Set([
  // Articles
  "a",
  "an",
  "the",
  // Conjunctions
  "and",
  "or",
  "but",
  "nor",
  "so",
  "yet",
  // Prepositions
  "at",
  "by",
  "for",
  "from",
  "in",
  "into",
  "of",
  "on",
  "to",
  "with",
  // Pronouns
  "i",
  "me",
  "my",
  "we",
  "us",
  "our",
  "you",
  "your",
  "he",
  "him",
  "his",
  "she",
  "her",
  "it",
  "its",
  "they",
  "them",
  "their",
  // Common verbs
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "have",
  "has",
  "had",
  "having",
  "do",
  "does",
  "did",
  "doing",
  // Other common words
  "this",
  "that",
  "these",
  "those",
  "what",
  "which",
  "who",
  "whom",
  "whose",
  "when",
  "where",
  "why",
  "how",
  "all",
  "any",
  "both",
  "each",
  "few",
  "more",
  "most",
  "some",
  "no",
  "not",
  "only",
  "same",
  "than",
  "too",
  "very",
  "can",
  "will",
  "just",
  "should",
  "now",
]);

// ============================================================================
// Synonyms Configuration
// ============================================================================

/**
 * Synonym mappings for search expansion
 * Key is the normalized form, values are synonyms
 */
export const SYNONYMS: Record<string, string[]> = {
  // Corporate terms
  corporation: ["corp", "company", "firm", "enterprise", "business"],
  organization: ["org", "organisation", "group", "association"],
  incorporated: ["inc", "incorp"],
  limited: ["ltd", "llc"],

  // Document types
  document: ["doc", "file", "record", "paper"],
  photograph: ["photo", "image", "picture", "pic"],
  video: ["vid", "recording", "footage"],
  audio: ["sound", "recording"],

  // Legal terms
  evidence: ["proof", "exhibit", "artifact"],
  testimony: ["statement", "declaration", "deposition"],
  witness: ["observer", "eyewitness"],
  defendant: ["accused", "respondent"],
  plaintiff: ["claimant", "petitioner", "complainant"],

  // Status terms
  active: ["open", "ongoing", "current"],
  closed: ["completed", "finished", "resolved"],
  archived: ["stored", "filed"],
  pending: ["waiting", "awaiting", "hold"],

  // Location terms
  address: ["location", "place", "site"],

  // Person terms
  person: ["individual", "human", "party"],
  employee: ["worker", "staff", "personnel"],
  manager: ["supervisor", "director", "lead"],
};

/**
 * Reverse synonym lookup - maps any synonym to its canonical form
 */
export const SYNONYM_REVERSE_MAP: Map<string, string> = new Map();
for (const [canonical, synonymList] of Object.entries(SYNONYMS)) {
  for (const synonym of synonymList) {
    SYNONYM_REVERSE_MAP.set(synonym.toLowerCase(), canonical);
  }
  SYNONYM_REVERSE_MAP.set(canonical.toLowerCase(), canonical);
}

// ============================================================================
// Pagination Settings
// ============================================================================

export const PAGINATION_DEFAULTS = {
  page: 1,
  limit: 20,
  maxLimit: 100,
} as const;

// ============================================================================
// Search Options Schema
// ============================================================================

export const SearchOptionsSchema = z.object({
  query: z.string().min(1),
  fields: z.array(z.string()).optional(),
  boost: z.record(z.string(), z.number()).optional(),
  fuzzy: z.union([z.boolean(), z.number()]).optional(),
  prefix: z.boolean().optional(),
  combineWith: z.enum(["AND", "OR"]).optional(),
  filter: z.function().args(z.any()).returns(z.boolean()).optional(),
  page: z.number().int().positive().optional(),
  limit: z
    .number()
    .int()
    .positive()
    .max(PAGINATION_DEFAULTS.maxLimit)
    .optional(),
});

export type SearchOptions = z.infer<typeof SearchOptionsSchema>;

// ============================================================================
// Index Configuration Types
// ============================================================================

export interface IndexConfig {
  fields: string[];
  storeFields: string[];
  idField: string;
  boostConfig: Record<string, number>;
  searchOptions: {
    boost: Record<string, number>;
    fuzzy: number;
    prefix: boolean;
  };
}

export const EVIDENCE_INDEX_CONFIG: IndexConfig = {
  fields: ["title", "description", "extractedText", "type"],
  storeFields: ["id", "caseId", "title", "type"],
  idField: "id",
  boostConfig: EVIDENCE_BOOSTS,
  searchOptions: {
    boost: EVIDENCE_BOOSTS,
    fuzzy: FUZZY_SETTINGS.threshold,
    prefix: PREFIX_SETTINGS.enabled,
  },
};

export const ENTITY_INDEX_CONFIG: IndexConfig = {
  fields: ["name", "description", "aliases", "type"],
  storeFields: ["id", "type", "name"],
  idField: "id",
  boostConfig: ENTITY_BOOSTS,
  searchOptions: {
    boost: ENTITY_BOOSTS,
    fuzzy: FUZZY_SETTINGS.threshold,
    prefix: PREFIX_SETTINGS.enabled,
  },
};

export const CASE_INDEX_CONFIG: IndexConfig = {
  fields: ["title", "description", "tags", "status"],
  storeFields: ["id", "title", "status"],
  idField: "id",
  boostConfig: CASE_BOOSTS,
  searchOptions: {
    boost: CASE_BOOSTS,
    fuzzy: FUZZY_SETTINGS.threshold,
    prefix: PREFIX_SETTINGS.enabled,
  },
};

// ============================================================================
// Text Processing Configuration
// ============================================================================

export const TEXT_PROCESSING = {
  /** Minimum word length to index */
  minWordLength: 2,
  /** Maximum word length to index */
  maxWordLength: 50,
  /** Whether to lowercase all terms */
  lowercase: true,
  /** Whether to remove diacritics/accents */
  removeDiacritics: true,
} as const;

/**
 * Custom tokenizer that respects stopwords and text processing settings
 */
export function tokenize(text: string): string[] {
  if (!text || typeof text !== "string") {
    return [];
  }

  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, " ")
    .split(/\s+/)
    .filter((word) => {
      if (word.length < TEXT_PROCESSING.minWordLength) return false;
      if (word.length > TEXT_PROCESSING.maxWordLength) return false;
      if (STOPWORDS.has(word)) return false;
      return true;
    });
}

/**
 * Expand a search term with synonyms
 */
export function expandWithSynonyms(term: string): string[] {
  const normalized = term.toLowerCase();
  const canonical = SYNONYM_REVERSE_MAP.get(normalized);

  if (canonical && SYNONYMS[canonical]) {
    return [canonical, ...SYNONYMS[canonical]];
  }

  return [term];
}
