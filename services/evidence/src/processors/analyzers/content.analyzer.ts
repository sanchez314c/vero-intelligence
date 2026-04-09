/**
 * Content Analyzer
 *
 * Generates document summaries and extracts key information using Z.AI GLM 4.7.
 * Identifies key points, topics, dates, amounts, and names.
 */

import { z } from "zod";

/**
 * Extracted date information
 */
export const ExtractedDateSchema = z.object({
  value: z.string(),
  normalized: z.string().datetime().optional(),
  context: z.string().optional(),
  type: z
    .enum([
      "creation",
      "modification",
      "deadline",
      "event",
      "reference",
      "publication",
      "effective",
      "expiration",
      "other",
    ])
    .optional(),
  confidence: z.number().min(0).max(100).optional(),
});

export type ExtractedDate = z.infer<typeof ExtractedDateSchema>;

/**
 * Extracted monetary amount
 */
export const ExtractedAmountSchema = z.object({
  value: z.number(),
  currency: z.string().default("USD"),
  formatted: z.string(),
  context: z.string().optional(),
  type: z
    .enum([
      "total",
      "subtotal",
      "tax",
      "payment",
      "fee",
      "price",
      "cost",
      "revenue",
      "expense",
      "other",
    ])
    .optional(),
  confidence: z.number().min(0).max(100).optional(),
});

export type ExtractedAmount = z.infer<typeof ExtractedAmountSchema>;

/**
 * Extracted person/entity name
 */
export const ExtractedNameSchema = z.object({
  value: z.string(),
  type: z.enum(["person", "organization", "location", "product", "other"]),
  role: z.string().optional(),
  context: z.string().optional(),
  confidence: z.number().min(0).max(100).optional(),
});

export type ExtractedName = z.infer<typeof ExtractedNameSchema>;

/**
 * Topic extraction result
 */
export const TopicSchema = z.object({
  name: z.string(),
  relevance: z.number().min(0).max(100),
  keywords: z.array(z.string()).optional(),
  category: z.string().optional(),
});

export type Topic = z.infer<typeof TopicSchema>;

/**
 * Key point extraction
 */
export const KeyPointSchema = z.object({
  text: z.string(),
  importance: z.enum(["high", "medium", "low"]),
  category: z.string().optional(),
  sourceContext: z.string().optional(),
});

export type KeyPoint = z.infer<typeof KeyPointSchema>;

/**
 * Content analysis result
 */
export const ContentAnalysisResultSchema = z.object({
  summary: z.string(),
  keyPoints: z.array(KeyPointSchema),
  topics: z.array(TopicSchema),
  extractedData: z.object({
    dates: z.array(ExtractedDateSchema).optional(),
    amounts: z.array(ExtractedAmountSchema).optional(),
    names: z.array(ExtractedNameSchema).optional(),
    emails: z.array(z.string().email()).optional(),
    phoneNumbers: z.array(z.string()).optional(),
    urls: z.array(z.string().url()).optional(),
    addresses: z.array(z.string()).optional(),
    references: z.array(z.string()).optional(),
  }),
  wordCount: z.number().int().nonnegative(),
  characterCount: z.number().int().nonnegative(),
  sentenceCount: z.number().int().nonnegative(),
  readabilityScore: z.number().min(0).max(100).optional(),
  language: z.string().optional(),
  processingTimeMs: z.number(),
});

export type ContentAnalysisResult = z.infer<typeof ContentAnalysisResultSchema>;

/**
 * Content analysis options
 */
export const ContentAnalysisOptionsSchema = z.object({
  /** Maximum summary length in words */
  maxSummaryWords: z.number().int().positive().default(200),
  /** Maximum number of key points to extract */
  maxKeyPoints: z.number().int().positive().default(10),
  /** Maximum number of topics to extract */
  maxTopics: z.number().int().positive().default(5),
  /** Extract dates */
  extractDates: z.boolean().default(true),
  /** Extract monetary amounts */
  extractAmounts: z.boolean().default(true),
  /** Extract names (people, organizations) */
  extractNames: z.boolean().default(true),
  /** Extract contact information */
  extractContacts: z.boolean().default(true),
  /** Extract URLs and references */
  extractReferences: z.boolean().default(true),
  /** Calculate readability score */
  calculateReadability: z.boolean().default(true),
  /** Custom analysis context/instructions */
  customContext: z.string().optional(),
  /** Maximum text length to analyze */
  maxTextLength: z.number().int().positive().default(50000),
  /** Focus areas for extraction */
  focusAreas: z.array(z.string()).optional(),
});

export type ContentAnalysisOptions = z.infer<
  typeof ContentAnalysisOptionsSchema
>;

/**
 * Z.AI API configuration
 */
export const ZAI_CONFIG = {
  baseUrl: process.env["ZAI_API_URL"] || "https://api.z.ai/v1",
  model: process.env["ZAI_MODEL"] || "glm-4.7",
  maxTokens: 4096,
  temperature: 0.4,
};

/**
 * Content analysis error
 */
export class ContentAnalysisError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ContentAnalysisError";
  }
}

/**
 * Regular expressions for data extraction
 */
const EXTRACTION_PATTERNS = {
  // Date patterns
  dates: [
    /\b(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})\b/g,
    /\b(\d{4}[-/]\d{1,2}[-/]\d{1,2})\b/g,
    /\b((?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?,?\s*\d{2,4})\b/gi,
    /\b(\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?),?\s*\d{2,4})\b/gi,
  ],

  // Money patterns
  amounts: [
    /\$\s*[\d,]+(?:\.\d{2})?\b/g,
    /\b[\d,]+(?:\.\d{2})?\s*(?:USD|EUR|GBP|JPY|CAD|AUD)\b/gi,
    /\b(?:USD|EUR|GBP|JPY|CAD|AUD)\s*[\d,]+(?:\.\d{2})?\b/gi,
    /\u20AC\s*[\d,]+(?:\.\d{2})?\b/g, // Euro symbol
    /\u00A3\s*[\d,]+(?:\.\d{2})?\b/g, // Pound symbol
    /\u00A5\s*[\d,]+(?:\.\d{2})?\b/g, // Yen symbol
  ],

  // Email pattern
  emails: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,

  // Phone patterns
  phones: [
    /\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g,
    /\b\+?\d{1,3}[-.\s]?\d{2,4}[-.\s]?\d{3,4}[-.\s]?\d{3,4}\b/g,
  ],

  // URL pattern
  urls: /https?:\/\/(?:www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b(?:[-a-zA-Z0-9()@:%_+.~#?&/=]*)/gi,

  // Reference patterns (case numbers, document IDs, etc.)
  references: [
    /\b(?:Case|Doc|File|Ref|No\.?|ID|#)\s*:?\s*[\w-]+\b/gi,
    /\b[A-Z]{2,3}-\d{4,}-\d{2,}\b/g,
    /\b\d{2,4}-[A-Z]{2,4}-\d{3,}\b/g,
  ],
};

/**
 * Content Analyzer
 *
 * Analyzes document content to extract summaries, key points, and structured data.
 */
export class ContentAnalyzer {
  private apiKey: string | undefined;
  private baseUrl: string;
  private model: string;

  constructor(config?: { apiKey?: string; baseUrl?: string; model?: string }) {
    this.apiKey = config?.apiKey || process.env["ZAI_API_KEY"];
    this.baseUrl = config?.baseUrl || ZAI_CONFIG.baseUrl;
    this.model = config?.model || ZAI_CONFIG.model;
  }

  /**
   * Analyze document content
   */
  async analyze(
    text: string,
    options: Partial<ContentAnalysisOptions> = {},
  ): Promise<ContentAnalysisResult> {
    const validatedOptions = ContentAnalysisOptionsSchema.parse(options);
    const startTime = Date.now();

    if (!text || text.trim().length === 0) {
      throw new ContentAnalysisError(
        "Empty text provided for analysis",
        "EMPTY_TEXT",
      );
    }

    // Truncate if necessary
    const truncatedText =
      text.length > validatedOptions.maxTextLength
        ? text.substring(0, validatedOptions.maxTextLength) + "..."
        : text;

    // Extract basic statistics
    const stats = this.calculateStatistics(text);

    // Extract structured data using patterns
    const extractedData = this.extractStructuredData(
      truncatedText,
      validatedOptions,
    );

    // Try AI analysis
    let aiAnalysis: Partial<ContentAnalysisResult> = {};
    if (this.apiKey) {
      try {
        aiAnalysis = await this.analyzeWithAI(truncatedText, validatedOptions);
      } catch (error) {
        console.warn(
          "AI analysis failed, using rule-based analysis:",
          error instanceof Error ? error.message : "Unknown error",
        );
        aiAnalysis = this.analyzeWithRules(truncatedText, validatedOptions);
      }
    } else {
      aiAnalysis = this.analyzeWithRules(truncatedText, validatedOptions);
    }

    // Calculate readability if requested
    let readabilityScore: number | undefined;
    if (validatedOptions.calculateReadability) {
      readabilityScore = this.calculateReadability(text);
    }

    const processingTimeMs = Date.now() - startTime;

    return ContentAnalysisResultSchema.parse({
      summary:
        aiAnalysis.summary ||
        this.generateBasicSummary(truncatedText, validatedOptions),
      keyPoints: aiAnalysis.keyPoints || [],
      topics: aiAnalysis.topics || [],
      extractedData: {
        ...extractedData,
        ...aiAnalysis.extractedData,
      },
      ...stats,
      readabilityScore,
      language: aiAnalysis.language || this.detectLanguage(text),
      processingTimeMs,
    });
  }

  /**
   * Calculate basic text statistics
   */
  private calculateStatistics(text: string): {
    wordCount: number;
    characterCount: number;
    sentenceCount: number;
  } {
    const words = text.split(/\s+/).filter((w) => w.length > 0);
    const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);

    return {
      wordCount: words.length,
      characterCount: text.length,
      sentenceCount: sentences.length,
    };
  }

  /**
   * Extract structured data using patterns
   */
  private extractStructuredData(
    text: string,
    options: ContentAnalysisOptions,
  ): ContentAnalysisResult["extractedData"] {
    const result: ContentAnalysisResult["extractedData"] = {};

    if (options.extractDates) {
      result.dates = this.extractDates(text);
    }

    if (options.extractAmounts) {
      result.amounts = this.extractAmounts(text);
    }

    if (options.extractContacts) {
      result.emails = this.extractEmails(text);
      result.phoneNumbers = this.extractPhoneNumbers(text);
    }

    if (options.extractReferences) {
      result.urls = this.extractUrls(text);
      result.references = this.extractReferences(text);
    }

    return result;
  }

  /**
   * Extract dates from text
   */
  private extractDates(text: string): ExtractedDate[] {
    const dates: ExtractedDate[] = [];
    const seen = new Set<string>();

    for (const pattern of EXTRACTION_PATTERNS.dates) {
      const matches = text.matchAll(pattern);
      for (const match of matches) {
        const value = match[1] || match[0];
        if (seen.has(value.toLowerCase())) continue;
        seen.add(value.toLowerCase());

        // Get context (surrounding text)
        const start = Math.max(0, match.index! - 50);
        const end = Math.min(text.length, match.index! + match[0].length + 50);
        const context = text.substring(start, end).trim();

        dates.push(
          ExtractedDateSchema.parse({
            value,
            context,
            normalized: this.normalizeDate(value),
            type: this.inferDateType(context),
          }),
        );
      }
    }

    return dates.slice(0, 20); // Limit to 20 dates
  }

  /**
   * Normalize date string to ISO format
   */
  private normalizeDate(dateStr: string): string | undefined {
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return undefined;
      return date.toISOString();
    } catch {
      return undefined;
    }
  }

  /**
   * Infer date type from context
   */
  private inferDateType(context: string): ExtractedDate["type"] {
    const lowerContext = context.toLowerCase();

    if (/creat|written|authored|drafted/.test(lowerContext)) return "creation";
    if (/modif|updated|revised|amended/.test(lowerContext))
      return "modification";
    if (/deadline|due|by|before|until/.test(lowerContext)) return "deadline";
    if (/event|meeting|conference|hearing/.test(lowerContext)) return "event";
    if (/publish|release|issued/.test(lowerContext)) return "publication";
    if (/effective|commence|start|begin/.test(lowerContext)) return "effective";
    if (/expir|end|terminat|conclud/.test(lowerContext)) return "expiration";

    return "reference";
  }

  /**
   * Extract monetary amounts from text
   */
  private extractAmounts(text: string): ExtractedAmount[] {
    const amounts: ExtractedAmount[] = [];
    const seen = new Set<string>();

    for (const pattern of EXTRACTION_PATTERNS.amounts) {
      const matches = text.matchAll(pattern);
      for (const match of matches) {
        const raw = match[0];
        if (seen.has(raw)) continue;
        seen.add(raw);

        const { value, currency } = this.parseAmount(raw);
        if (value === null) continue;

        // Get context
        const start = Math.max(0, match.index! - 50);
        const end = Math.min(text.length, match.index! + match[0].length + 50);
        const context = text.substring(start, end).trim();

        amounts.push(
          ExtractedAmountSchema.parse({
            value,
            currency,
            formatted: raw,
            context,
            type: this.inferAmountType(context),
          }),
        );
      }
    }

    return amounts.slice(0, 20); // Limit to 20 amounts
  }

  /**
   * Parse amount string to numeric value and currency
   */
  private parseAmount(amountStr: string): {
    value: number | null;
    currency: string;
  } {
    let currency = "USD";

    // Detect currency
    if (/EUR|\u20AC/.test(amountStr)) currency = "EUR";
    else if (/GBP|\u00A3/.test(amountStr)) currency = "GBP";
    else if (/JPY|\u00A5/.test(amountStr)) currency = "JPY";
    else if (/CAD/.test(amountStr)) currency = "CAD";
    else if (/AUD/.test(amountStr)) currency = "AUD";

    // Extract numeric value
    const numericStr = amountStr.replace(/[^\d.]/g, "");
    const value = parseFloat(numericStr);

    return {
      value: isNaN(value) ? null : value,
      currency,
    };
  }

  /**
   * Infer amount type from context
   */
  private inferAmountType(context: string): ExtractedAmount["type"] {
    const lowerContext = context.toLowerCase();

    if (/total|sum|grand/.test(lowerContext)) return "total";
    if (/subtotal|sub-total/.test(lowerContext)) return "subtotal";
    if (/tax|vat|gst/.test(lowerContext)) return "tax";
    if (/payment|paid|pay/.test(lowerContext)) return "payment";
    if (/fee|charge|commission/.test(lowerContext)) return "fee";
    if (/price|cost/.test(lowerContext)) return "price";
    if (/revenue|income|sales/.test(lowerContext)) return "revenue";
    if (/expense|expenditure|cost/.test(lowerContext)) return "expense";

    return "other";
  }

  /**
   * Extract email addresses
   */
  private extractEmails(text: string): string[] {
    const matches = text.match(EXTRACTION_PATTERNS.emails) || [];
    return [...new Set(matches)].slice(0, 20);
  }

  /**
   * Extract phone numbers
   */
  private extractPhoneNumbers(text: string): string[] {
    const phones: string[] = [];

    for (const pattern of EXTRACTION_PATTERNS.phones) {
      const matches = text.match(pattern) || [];
      phones.push(...matches);
    }

    return [...new Set(phones)].slice(0, 20);
  }

  /**
   * Extract URLs
   */
  private extractUrls(text: string): string[] {
    const matches = text.match(EXTRACTION_PATTERNS.urls) || [];
    return [...new Set(matches)].slice(0, 20);
  }

  /**
   * Extract references (document IDs, case numbers, etc.)
   */
  private extractReferences(text: string): string[] {
    const refs: string[] = [];

    for (const pattern of EXTRACTION_PATTERNS.references) {
      const matches = text.match(pattern) || [];
      refs.push(...matches);
    }

    return [...new Set(refs)].slice(0, 20);
  }

  /**
   * Analyze content using Z.AI GLM 4.7
   */
  private async analyzeWithAI(
    text: string,
    options: ContentAnalysisOptions,
  ): Promise<Partial<ContentAnalysisResult>> {
    const prompt = this.buildAnalysisPrompt(text, options);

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
            content: `You are a document analysis expert. Analyze documents and extract structured information.
Always respond with valid JSON matching this schema:
{
  "summary": string (concise summary),
  "keyPoints": [{"text": string, "importance": "high"|"medium"|"low", "category": string}],
  "topics": [{"name": string, "relevance": number (0-100), "keywords": string[]}],
  "extractedData": {
    "names": [{"value": string, "type": "person"|"organization"|"location"|"product"|"other", "role": string}]
  },
  "language": string (ISO 639-1 code)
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
      throw new ContentAnalysisError(
        `AI analysis API error: ${response.status}`,
        "API_ERROR",
        { status: response.status, body: errorBody },
      );
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new ContentAnalysisError(
        "Empty response from AI analysis",
        "EMPTY_RESPONSE",
      );
    }

    try {
      return JSON.parse(content);
    } catch {
      throw new ContentAnalysisError(
        "Failed to parse AI analysis response",
        "PARSE_ERROR",
        {
          content,
        },
      );
    }
  }

  /**
   * Build analysis prompt
   */
  private buildAnalysisPrompt(
    text: string,
    options: ContentAnalysisOptions,
  ): string {
    let prompt = `Analyze the following document and provide:

1. A concise summary (max ${options.maxSummaryWords} words)
2. Up to ${options.maxKeyPoints} key points with importance levels
3. Up to ${options.maxTopics} main topics with relevance scores`;

    if (options.extractNames) {
      prompt += `
4. Extract important names (people, organizations, locations)`;
    }

    if (options.focusAreas && options.focusAreas.length > 0) {
      prompt += `

Focus particularly on: ${options.focusAreas.join(", ")}`;
    }

    if (options.customContext) {
      prompt += `

Additional context: ${options.customContext}`;
    }

    prompt += `

Document text:
---
${text}
---`;

    return prompt;
  }

  /**
   * Rule-based analysis fallback
   */
  private analyzeWithRules(
    text: string,
    options: ContentAnalysisOptions,
  ): Partial<ContentAnalysisResult> {
    // Extract sentences for key points
    const sentences = text
      .split(/[.!?]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 20 && s.length < 500);

    // Simple keyword-based importance scoring
    const importanceKeywords = {
      high: [
        "important",
        "critical",
        "essential",
        "required",
        "must",
        "key",
        "significant",
        "urgent",
        "deadline",
        "mandatory",
      ],
      medium: [
        "should",
        "recommend",
        "suggest",
        "note",
        "consider",
        "relevant",
        "useful",
      ],
    };

    const keyPoints: KeyPoint[] = sentences
      .slice(0, options.maxKeyPoints)
      .map((text) => {
        const lowerText = text.toLowerCase();
        let importance: KeyPoint["importance"] = "low";

        for (const keyword of importanceKeywords.high) {
          if (lowerText.includes(keyword)) {
            importance = "high";
            break;
          }
        }

        if (importance === "low") {
          for (const keyword of importanceKeywords.medium) {
            if (lowerText.includes(keyword)) {
              importance = "medium";
              break;
            }
          }
        }

        return KeyPointSchema.parse({ text, importance });
      });

    // Extract topics from frequent words
    const topics = this.extractTopicsFromText(text, options.maxTopics);

    // Extract names using simple patterns
    const names = options.extractNames ? this.extractNamesFromText(text) : [];

    return {
      summary: this.generateBasicSummary(text, options),
      keyPoints,
      topics,
      extractedData: {
        names,
      },
      language: this.detectLanguage(text),
    };
  }

  /**
   * Generate basic summary from first sentences
   */
  private generateBasicSummary(
    text: string,
    options: ContentAnalysisOptions,
  ): string {
    const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    let summary = "";
    let wordCount = 0;

    for (const sentence of sentences) {
      const trimmed = sentence.trim();
      const words = trimmed.split(/\s+/).length;

      if (wordCount + words > options.maxSummaryWords) {
        break;
      }

      summary += (summary ? ". " : "") + trimmed;
      wordCount += words;
    }

    return summary + (summary.endsWith(".") ? "" : ".");
  }

  /**
   * Extract topics from text based on word frequency
   */
  private extractTopicsFromText(text: string, maxTopics: number): Topic[] {
    // Tokenize and count
    const words = text
      .toLowerCase()
      .replace(/[^\w\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 4);

    const frequency: Record<string, number> = {};
    for (const word of words) {
      frequency[word] = (frequency[word] || 0) + 1;
    }

    // Filter stopwords and sort
    const stopwords = new Set([
      "about",
      "above",
      "after",
      "again",
      "being",
      "below",
      "between",
      "could",
      "during",
      "every",
      "further",
      "having",
      "itself",
      "might",
      "other",
      "shall",
      "should",
      "their",
      "there",
      "these",
      "those",
      "through",
      "under",
      "until",
      "where",
      "which",
      "while",
      "would",
      "yours",
    ]);

    const topWords = Object.entries(frequency)
      .filter(([word]) => !stopwords.has(word))
      .sort((a, b) => b[1] - a[1])
      .slice(0, maxTopics);

    const maxFreq = topWords[0]?.[1] || 1;

    return topWords.map(([name, count]) =>
      TopicSchema.parse({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        relevance: Math.round((count / maxFreq) * 100),
        keywords: [name],
      }),
    );
  }

  /**
   * Extract names from text using patterns
   */
  private extractNamesFromText(text: string): ExtractedName[] {
    const names: ExtractedName[] = [];

    // Pattern for capitalized words (potential names)
    const namePattern = /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\b/g;
    const matches = text.matchAll(namePattern);
    const seen = new Set<string>();

    for (const match of matches) {
      const name = match[1];
      if (seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());

      // Determine type based on context
      const start = Math.max(0, match.index! - 30);
      const context = text.substring(start, match.index! + name.length + 30);

      let type: ExtractedName["type"] = "other";
      const lowerContext = context.toLowerCase();

      if (
        /mr\.|ms\.|mrs\.|dr\.|prof\.|ceo|director|manager|president|chief/.test(
          lowerContext,
        )
      ) {
        type = "person";
      } else if (
        /inc\.|corp\.|llc|ltd|company|organization|firm|bank/.test(lowerContext)
      ) {
        type = "organization";
      } else if (
        /city|state|country|street|avenue|road|building/.test(lowerContext)
      ) {
        type = "location";
      }

      names.push(
        ExtractedNameSchema.parse({
          value: name,
          type,
          context: context.trim(),
        }),
      );
    }

    return names.slice(0, 30);
  }

  /**
   * Detect language (simple heuristic)
   */
  private detectLanguage(text: string): string {
    const sample = text.toLowerCase().substring(0, 1000);

    const languagePatterns: Record<string, RegExp[]> = {
      en: [/\bthe\b/, /\band\b/, /\bis\b/, /\bof\b/, /\bto\b/],
      es: [/\bel\b/, /\bla\b/, /\bde\b/, /\bque\b/, /\ben\b/],
      fr: [/\ble\b/, /\bla\b/, /\bde\b/, /\bdes\b/, /\best\b/],
      de: [/\bder\b/, /\bdie\b/, /\bund\b/, /\bist\b/, /\bein\b/],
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
   * Calculate readability score (Flesch-Kincaid)
   */
  private calculateReadability(text: string): number {
    const words = text.split(/\s+/).filter((w) => w.length > 0);
    const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);

    if (words.length === 0 || sentences.length === 0) return 0;

    // Count syllables (simple approximation)
    const syllableCount = words.reduce((count, word) => {
      return count + this.countSyllables(word);
    }, 0);

    // Flesch Reading Ease formula
    const avgWordsPerSentence = words.length / sentences.length;
    const avgSyllablesPerWord = syllableCount / words.length;

    const score =
      206.835 - 1.015 * avgWordsPerSentence - 84.6 * avgSyllablesPerWord;

    // Clamp to 0-100
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * Count syllables in a word (approximation)
   */
  private countSyllables(word: string): number {
    word = word.toLowerCase().replace(/[^a-z]/g, "");
    if (word.length <= 3) return 1;

    // Count vowel groups
    const matches = word.match(/[aeiouy]+/g);
    let count = matches ? matches.length : 1;

    // Adjust for silent e
    if (word.endsWith("e") && !word.endsWith("le")) {
      count--;
    }

    return Math.max(1, count);
  }

  /**
   * Quick summary extraction
   */
  async summarize(text: string, maxWords: number = 100): Promise<string> {
    const result = await this.analyze(text, {
      maxSummaryWords: maxWords,
      maxKeyPoints: 0,
      maxTopics: 0,
      extractDates: false,
      extractAmounts: false,
      extractNames: false,
      extractContacts: false,
      extractReferences: false,
      calculateReadability: false,
    });

    return result.summary;
  }

  /**
   * Extract key points only
   */
  async extractKeyPoints(
    text: string,
    maxPoints: number = 5,
  ): Promise<KeyPoint[]> {
    const result = await this.analyze(text, {
      maxSummaryWords: 50,
      maxKeyPoints: maxPoints,
      maxTopics: 0,
      extractDates: false,
      extractAmounts: false,
      extractNames: false,
      extractContacts: false,
      extractReferences: false,
      calculateReadability: false,
    });

    return result.keyPoints;
  }

  /**
   * Extract topics only
   */
  async extractTopics(text: string, maxTopics: number = 5): Promise<Topic[]> {
    const result = await this.analyze(text, {
      maxSummaryWords: 50,
      maxKeyPoints: 0,
      maxTopics: maxTopics,
      extractDates: false,
      extractAmounts: false,
      extractNames: false,
      extractContacts: false,
      extractReferences: false,
      calculateReadability: false,
    });

    return result.topics;
  }
}

/**
 * Export singleton instance
 */
export const contentAnalyzer = new ContentAnalyzer();
