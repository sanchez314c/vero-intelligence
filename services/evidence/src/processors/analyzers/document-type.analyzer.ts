/**
 * Document Type Analyzer
 *
 * Classifies documents into categories using Z.AI GLM 4.7.
 * Supports legal, financial, correspondence, media, technical, and other document types.
 */

import { z } from "zod";

/**
 * Document classification categories
 */
export const DocumentType = {
  LEGAL: "LEGAL",
  FINANCIAL: "FINANCIAL",
  CORRESPONDENCE: "CORRESPONDENCE",
  MEDIA: "MEDIA",
  TECHNICAL: "TECHNICAL",
  OTHER: "OTHER",
} as const;

export type DocumentType = (typeof DocumentType)[keyof typeof DocumentType];

export const DocumentTypeSchema = z.enum([
  "LEGAL",
  "FINANCIAL",
  "CORRESPONDENCE",
  "MEDIA",
  "TECHNICAL",
  "OTHER",
]);

/**
 * Document subtype classifications for more granular categorization
 */
export const DocumentSubtype = {
  // Legal subtypes
  CONTRACT: "CONTRACT",
  COURT_DOCUMENT: "COURT_DOCUMENT",
  LEGAL_BRIEF: "LEGAL_BRIEF",
  AFFIDAVIT: "AFFIDAVIT",
  PATENT: "PATENT",
  TRADEMARK: "TRADEMARK",
  LICENSE_AGREEMENT: "LICENSE_AGREEMENT",
  NDA: "NDA",
  TERMS_OF_SERVICE: "TERMS_OF_SERVICE",
  PRIVACY_POLICY: "PRIVACY_POLICY",

  // Financial subtypes
  INVOICE: "INVOICE",
  RECEIPT: "RECEIPT",
  BANK_STATEMENT: "BANK_STATEMENT",
  FINANCIAL_REPORT: "FINANCIAL_REPORT",
  TAX_DOCUMENT: "TAX_DOCUMENT",
  BALANCE_SHEET: "BALANCE_SHEET",
  INCOME_STATEMENT: "INCOME_STATEMENT",
  EXPENSE_REPORT: "EXPENSE_REPORT",
  PURCHASE_ORDER: "PURCHASE_ORDER",

  // Correspondence subtypes
  EMAIL: "EMAIL",
  LETTER: "LETTER",
  MEMO: "MEMO",
  MEETING_MINUTES: "MEETING_MINUTES",
  INTERNAL_COMMUNICATION: "INTERNAL_COMMUNICATION",

  // Media subtypes
  NEWS_ARTICLE: "NEWS_ARTICLE",
  PRESS_RELEASE: "PRESS_RELEASE",
  BLOG_POST: "BLOG_POST",
  SOCIAL_MEDIA_POST: "SOCIAL_MEDIA_POST",
  TRANSCRIPT: "TRANSCRIPT",
  REPORT: "REPORT",

  // Technical subtypes
  MANUAL: "MANUAL",
  SPECIFICATION: "SPECIFICATION",
  API_DOCUMENTATION: "API_DOCUMENTATION",
  ARCHITECTURE_DOCUMENT: "ARCHITECTURE_DOCUMENT",
  DESIGN_DOCUMENT: "DESIGN_DOCUMENT",
  CODE_DOCUMENTATION: "CODE_DOCUMENTATION",
  TEST_REPORT: "TEST_REPORT",

  // Other
  GENERAL: "GENERAL",
  UNKNOWN: "UNKNOWN",
} as const;

export type DocumentSubtype =
  (typeof DocumentSubtype)[keyof typeof DocumentSubtype];

export const DocumentSubtypeSchema = z.enum([
  "CONTRACT",
  "COURT_DOCUMENT",
  "LEGAL_BRIEF",
  "AFFIDAVIT",
  "PATENT",
  "TRADEMARK",
  "LICENSE_AGREEMENT",
  "NDA",
  "TERMS_OF_SERVICE",
  "PRIVACY_POLICY",
  "INVOICE",
  "RECEIPT",
  "BANK_STATEMENT",
  "FINANCIAL_REPORT",
  "TAX_DOCUMENT",
  "BALANCE_SHEET",
  "INCOME_STATEMENT",
  "EXPENSE_REPORT",
  "PURCHASE_ORDER",
  "EMAIL",
  "LETTER",
  "MEMO",
  "MEETING_MINUTES",
  "INTERNAL_COMMUNICATION",
  "NEWS_ARTICLE",
  "PRESS_RELEASE",
  "BLOG_POST",
  "SOCIAL_MEDIA_POST",
  "TRANSCRIPT",
  "REPORT",
  "MANUAL",
  "SPECIFICATION",
  "API_DOCUMENTATION",
  "ARCHITECTURE_DOCUMENT",
  "DESIGN_DOCUMENT",
  "CODE_DOCUMENTATION",
  "TEST_REPORT",
  "GENERAL",
  "UNKNOWN",
]);

/**
 * Document classification result
 */
export const DocumentClassificationSchema = z.object({
  type: DocumentTypeSchema,
  subtype: DocumentSubtypeSchema.optional(),
  confidence: z.number().min(0).max(100),
  features: z.array(z.string()),
  alternativeTypes: z
    .array(
      z.object({
        type: DocumentTypeSchema,
        confidence: z.number().min(0).max(100),
      }),
    )
    .optional(),
  keywords: z.array(z.string()).optional(),
  language: z.string().optional(),
  sentiment: z.enum(["positive", "negative", "neutral"]).optional(),
  processingTimeMs: z.number(),
});

export type DocumentClassification = z.infer<
  typeof DocumentClassificationSchema
>;

/**
 * Classification options
 */
export const ClassificationOptionsSchema = z.object({
  /** Include alternative type suggestions */
  includeAlternatives: z.boolean().default(true),
  /** Extract keywords */
  extractKeywords: z.boolean().default(true),
  /** Detect language */
  detectLanguage: z.boolean().default(true),
  /** Analyze sentiment */
  analyzeSentiment: z.boolean().default(false),
  /** Maximum text length to analyze (truncates if longer) */
  maxTextLength: z.number().int().positive().default(10000),
  /** Minimum confidence threshold */
  minConfidence: z.number().min(0).max(100).default(50),
  /** Custom classification prompt additions */
  customPromptContext: z.string().optional(),
});

export type ClassificationOptions = z.infer<typeof ClassificationOptionsSchema>;

/**
 * Z.AI API configuration
 */
export const ZAI_CONFIG = {
  baseUrl: process.env["ZAI_API_URL"] || "https://api.z.ai/v1",
  model: process.env["ZAI_MODEL"] || "glm-4.7",
  maxTokens: 2048,
  temperature: 0.3,
};

/**
 * Document type classification error
 */
export class DocumentClassificationError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "DocumentClassificationError";
  }
}

/**
 * Type-to-features mapping for rule-based fallback
 */
const TYPE_FEATURES: Record<DocumentType, string[]> = {
  LEGAL: [
    "whereas",
    "hereinafter",
    "pursuant",
    "jurisdiction",
    "plaintiff",
    "defendant",
    "court",
    "legal",
    "agreement",
    "contract",
    "parties",
    "binding",
    "clause",
    "terms",
    "conditions",
    "liability",
    "indemnify",
    "warrant",
    "covenant",
    "breach",
    "remedy",
    "arbitration",
    "governing law",
    "attorney",
    "counsel",
  ],
  FINANCIAL: [
    "invoice",
    "payment",
    "amount",
    "balance",
    "debit",
    "credit",
    "transaction",
    "account",
    "statement",
    "tax",
    "revenue",
    "expense",
    "profit",
    "loss",
    "asset",
    "liability",
    "equity",
    "financial",
    "fiscal",
    "budget",
    "audit",
    "quarterly",
    "annual",
    "dividend",
    "interest",
  ],
  CORRESPONDENCE: [
    "dear",
    "sincerely",
    "regards",
    "meeting",
    "schedule",
    "follow up",
    "attached",
    "please find",
    "response",
    "inquiry",
    "request",
    "action item",
    "agenda",
    "minutes",
    "memo",
    "cc:",
    "bcc:",
    "from:",
    "to:",
    "subject:",
    "re:",
    "fwd:",
  ],
  MEDIA: [
    "news",
    "article",
    "press",
    "release",
    "journalist",
    "editor",
    "publication",
    "story",
    "headline",
    "breaking",
    "report",
    "source",
    "interview",
    "statement",
    "announcement",
    "media",
    "coverage",
    "exclusive",
    "byline",
    "dateline",
  ],
  TECHNICAL: [
    "api",
    "function",
    "method",
    "class",
    "module",
    "specification",
    "parameter",
    "return",
    "implementation",
    "architecture",
    "design",
    "technical",
    "documentation",
    "manual",
    "instruction",
    "procedure",
    "protocol",
    "interface",
    "endpoint",
    "schema",
    "version",
    "release",
  ],
  OTHER: [],
};

/**
 * Document Type Analyzer
 *
 * Classifies documents using AI and rule-based analysis.
 */
export class DocumentTypeAnalyzer {
  private apiKey: string | undefined;
  private baseUrl: string;
  private model: string;

  constructor(config?: { apiKey?: string; baseUrl?: string; model?: string }) {
    this.apiKey = config?.apiKey || process.env["ZAI_API_KEY"];
    this.baseUrl = config?.baseUrl || ZAI_CONFIG.baseUrl;
    this.model = config?.model || ZAI_CONFIG.model;
  }

  /**
   * Classify document content
   */
  async classify(
    text: string,
    options: Partial<ClassificationOptions> = {},
  ): Promise<DocumentClassification> {
    const validatedOptions = ClassificationOptionsSchema.parse(options);
    const startTime = Date.now();

    if (!text || text.trim().length === 0) {
      throw new DocumentClassificationError(
        "Empty text provided for classification",
        "EMPTY_TEXT",
      );
    }

    // Truncate text if too long
    const truncatedText =
      text.length > validatedOptions.maxTextLength
        ? text.substring(0, validatedOptions.maxTextLength) + "..."
        : text;

    // Try AI classification first
    if (this.apiKey) {
      try {
        const result = await this.classifyWithAI(
          truncatedText,
          validatedOptions,
        );
        result.processingTimeMs = Date.now() - startTime;
        return result;
      } catch (error) {
        // Fall back to rule-based classification
        console.warn(
          "AI classification failed, falling back to rule-based:",
          error instanceof Error ? error.message : "Unknown error",
        );
      }
    }

    // Rule-based classification fallback
    const result = this.classifyWithRules(truncatedText, validatedOptions);
    result.processingTimeMs = Date.now() - startTime;
    return result;
  }

  /**
   * Classify using Z.AI GLM 4.7
   */
  private async classifyWithAI(
    text: string,
    options: ClassificationOptions,
  ): Promise<DocumentClassification> {
    const prompt = this.buildClassificationPrompt(text, options);

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          {
            role: "system",
            content: `You are a document classification expert. Analyze documents and classify them into categories.
Always respond with valid JSON matching this schema:
{
  "type": "LEGAL" | "FINANCIAL" | "CORRESPONDENCE" | "MEDIA" | "TECHNICAL" | "OTHER",
  "subtype": string (optional, more specific classification),
  "confidence": number (0-100),
  "features": string[] (key features that led to classification),
  "alternativeTypes": [{"type": string, "confidence": number}] (optional),
  "keywords": string[] (optional),
  "language": string (optional, e.g., "en", "es"),
  "sentiment": "positive" | "negative" | "neutral" (optional)
}`,
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        max_tokens: ZAI_CONFIG.maxTokens,
        temperature: ZAI_CONFIG.temperature,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new DocumentClassificationError(
        `AI classification API error: ${response.status}`,
        "API_ERROR",
        { status: response.status, body: errorBody },
      );
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new DocumentClassificationError(
        "Empty response from AI classification",
        "EMPTY_RESPONSE",
      );
    }

    try {
      const parsed = JSON.parse(content);
      return DocumentClassificationSchema.parse({
        ...parsed,
        processingTimeMs: 0, // Will be set by caller
      });
    } catch (error) {
      throw new DocumentClassificationError(
        "Failed to parse AI classification response",
        "PARSE_ERROR",
        { content },
      );
    }
  }

  /**
   * Build classification prompt
   */
  private buildClassificationPrompt(
    text: string,
    options: ClassificationOptions,
  ): string {
    let prompt = `Classify the following document into one of these categories:
- LEGAL: Contracts, court documents, legal briefs, agreements, patents, licenses
- FINANCIAL: Invoices, receipts, bank statements, financial reports, tax documents
- CORRESPONDENCE: Emails, letters, memos, meeting minutes, internal communications
- MEDIA: News articles, press releases, blog posts, social media, transcripts
- TECHNICAL: Manuals, specifications, API docs, architecture documents, code documentation
- OTHER: Documents that don't fit the above categories

Document text:
---
${text}
---

Provide your classification with:
1. Primary type and confidence (0-100%)
2. Key features that led to your classification`;

    if (options.includeAlternatives) {
      prompt += "\n3. Alternative type suggestions with confidence scores";
    }

    if (options.extractKeywords) {
      prompt += "\n4. Important keywords from the document";
    }

    if (options.detectLanguage) {
      prompt += "\n5. Detected language (ISO 639-1 code)";
    }

    if (options.analyzeSentiment) {
      prompt += "\n6. Overall sentiment (positive/negative/neutral)";
    }

    if (options.customPromptContext) {
      prompt += `\n\nAdditional context: ${options.customPromptContext}`;
    }

    return prompt;
  }

  /**
   * Rule-based classification fallback
   */
  private classifyWithRules(
    text: string,
    options: ClassificationOptions,
  ): DocumentClassification {
    const normalizedText = text.toLowerCase();
    const scores: Record<DocumentType, number> = {
      LEGAL: 0,
      FINANCIAL: 0,
      CORRESPONDENCE: 0,
      MEDIA: 0,
      TECHNICAL: 0,
      OTHER: 0,
    };

    const matchedFeatures: Record<DocumentType, string[]> = {
      LEGAL: [],
      FINANCIAL: [],
      CORRESPONDENCE: [],
      MEDIA: [],
      TECHNICAL: [],
      OTHER: [],
    };

    // Score each type based on keyword matches
    for (const [type, features] of Object.entries(TYPE_FEATURES)) {
      for (const feature of features) {
        const regex = new RegExp(`\\b${feature}\\b`, "gi");
        const matches = normalizedText.match(regex);
        if (matches) {
          scores[type as DocumentType] += matches.length;
          if (!matchedFeatures[type as DocumentType].includes(feature)) {
            matchedFeatures[type as DocumentType].push(feature);
          }
        }
      }
    }

    // Find the type with highest score
    let maxScore = 0;
    let primaryType: DocumentType = DocumentType.OTHER;

    for (const [type, score] of Object.entries(scores)) {
      if (score > maxScore) {
        maxScore = score;
        primaryType = type as DocumentType;
      }
    }

    // Calculate confidence based on score distribution
    const totalScore = Object.values(scores).reduce((a, b) => a + b, 0);
    const confidence =
      totalScore > 0
        ? Math.min(100, Math.round((maxScore / totalScore) * 100))
        : 50;

    // Build result
    const result: DocumentClassification = {
      type: primaryType,
      confidence: Math.max(confidence, options.minConfidence),
      features: matchedFeatures[primaryType].slice(0, 10),
      processingTimeMs: 0,
    };

    // Include alternatives if requested
    if (options.includeAlternatives) {
      const alternatives: Array<{ type: DocumentType; confidence: number }> =
        [];

      for (const [type, score] of Object.entries(scores)) {
        if (type !== primaryType && score > 0) {
          const altConfidence =
            totalScore > 0 ? Math.round((score / totalScore) * 100) : 0;
          if (altConfidence >= options.minConfidence) {
            alternatives.push({
              type: type as DocumentType,
              confidence: altConfidence,
            });
          }
        }
      }

      result.alternativeTypes = alternatives.sort(
        (a, b) => b.confidence - a.confidence,
      );
    }

    // Extract keywords if requested
    if (options.extractKeywords) {
      result.keywords = this.extractKeywords(text);
    }

    // Detect language if requested (simple heuristic)
    if (options.detectLanguage) {
      result.language = this.detectLanguage(text);
    }

    return result;
  }

  /**
   * Extract keywords from text (simple TF-based extraction)
   */
  private extractKeywords(text: string, maxKeywords: number = 10): string[] {
    // Tokenize and normalize
    const words = text
      .toLowerCase()
      .replace(/[^\w\s]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 3);

    // Count frequency
    const frequency: Record<string, number> = {};
    for (const word of words) {
      frequency[word] = (frequency[word] || 0) + 1;
    }

    // Common stopwords to filter
    const stopwords = new Set([
      "this",
      "that",
      "with",
      "from",
      "have",
      "been",
      "were",
      "will",
      "would",
      "could",
      "should",
      "their",
      "there",
      "about",
      "which",
      "these",
      "those",
      "being",
      "other",
      "after",
      "before",
      "into",
      "such",
      "than",
      "when",
      "what",
      "where",
      "also",
      "only",
      "more",
      "most",
      "some",
      "many",
      "each",
      "very",
      "just",
      "over",
      "under",
      "through",
    ]);

    // Filter and sort
    return Object.entries(frequency)
      .filter(([word]) => !stopwords.has(word))
      .sort((a, b) => b[1] - a[1])
      .slice(0, maxKeywords)
      .map(([word]) => word);
  }

  /**
   * Detect language (simple heuristic)
   */
  private detectLanguage(text: string): string {
    const sample = text.toLowerCase().substring(0, 1000);

    // Simple language detection based on common words
    const languagePatterns: Record<string, RegExp[]> = {
      en: [/\bthe\b/, /\band\b/, /\bis\b/, /\bof\b/, /\bto\b/],
      es: [/\bel\b/, /\bla\b/, /\bde\b/, /\bque\b/, /\ben\b/],
      fr: [/\ble\b/, /\bla\b/, /\bde\b/, /\bdes\b/, /\best\b/],
      de: [/\bder\b/, /\bdie\b/, /\bund\b/, /\bist\b/, /\bein\b/],
      it: [/\bil\b/, /\bla\b/, /\bdi\b/, /\bche\b/, /\bper\b/],
      pt: [/\bo\b/, /\ba\b/, /\bde\b/, /\bque\b/, /\bem\b/],
    };

    const scores: Record<string, number> = {};

    for (const [lang, patterns] of Object.entries(languagePatterns)) {
      scores[lang] = patterns.reduce((count, pattern) => {
        const matches = sample.match(pattern);
        return count + (matches ? matches.length : 0);
      }, 0);
    }

    let maxScore = 0;
    let detectedLang = "en";

    for (const [lang, score] of Object.entries(scores)) {
      if (score > maxScore) {
        maxScore = score;
        detectedLang = lang;
      }
    }

    return detectedLang;
  }

  /**
   * Get type description
   */
  static getTypeDescription(type: DocumentType): string {
    const descriptions: Record<DocumentType, string> = {
      LEGAL:
        "Legal documents including contracts, court filings, agreements, patents, and licenses",
      FINANCIAL:
        "Financial documents including invoices, statements, reports, and tax documents",
      CORRESPONDENCE:
        "Communications including emails, letters, memos, and meeting minutes",
      MEDIA:
        "Media content including news articles, press releases, and social media posts",
      TECHNICAL:
        "Technical documentation including manuals, specifications, and API docs",
      OTHER: "Documents that do not fit into standard categories",
    };

    return descriptions[type];
  }

  /**
   * Get subtype for a given type
   */
  static getSubtypesForType(type: DocumentType): DocumentSubtype[] {
    const subtypeMap: Record<DocumentType, DocumentSubtype[]> = {
      LEGAL: [
        DocumentSubtype.CONTRACT,
        DocumentSubtype.COURT_DOCUMENT,
        DocumentSubtype.LEGAL_BRIEF,
        DocumentSubtype.AFFIDAVIT,
        DocumentSubtype.PATENT,
        DocumentSubtype.TRADEMARK,
        DocumentSubtype.LICENSE_AGREEMENT,
        DocumentSubtype.NDA,
        DocumentSubtype.TERMS_OF_SERVICE,
        DocumentSubtype.PRIVACY_POLICY,
      ],
      FINANCIAL: [
        DocumentSubtype.INVOICE,
        DocumentSubtype.RECEIPT,
        DocumentSubtype.BANK_STATEMENT,
        DocumentSubtype.FINANCIAL_REPORT,
        DocumentSubtype.TAX_DOCUMENT,
        DocumentSubtype.BALANCE_SHEET,
        DocumentSubtype.INCOME_STATEMENT,
        DocumentSubtype.EXPENSE_REPORT,
        DocumentSubtype.PURCHASE_ORDER,
      ],
      CORRESPONDENCE: [
        DocumentSubtype.EMAIL,
        DocumentSubtype.LETTER,
        DocumentSubtype.MEMO,
        DocumentSubtype.MEETING_MINUTES,
        DocumentSubtype.INTERNAL_COMMUNICATION,
      ],
      MEDIA: [
        DocumentSubtype.NEWS_ARTICLE,
        DocumentSubtype.PRESS_RELEASE,
        DocumentSubtype.BLOG_POST,
        DocumentSubtype.SOCIAL_MEDIA_POST,
        DocumentSubtype.TRANSCRIPT,
        DocumentSubtype.REPORT,
      ],
      TECHNICAL: [
        DocumentSubtype.MANUAL,
        DocumentSubtype.SPECIFICATION,
        DocumentSubtype.API_DOCUMENTATION,
        DocumentSubtype.ARCHITECTURE_DOCUMENT,
        DocumentSubtype.DESIGN_DOCUMENT,
        DocumentSubtype.CODE_DOCUMENTATION,
        DocumentSubtype.TEST_REPORT,
      ],
      OTHER: [DocumentSubtype.GENERAL, DocumentSubtype.UNKNOWN],
    };

    return subtypeMap[type];
  }
}

/**
 * Export singleton instance
 */
export const documentTypeAnalyzer = new DocumentTypeAnalyzer();
