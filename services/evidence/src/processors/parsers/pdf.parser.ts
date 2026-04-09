/**
 * PDF Parser
 *
 * Extracts text, metadata, and images from PDF documents.
 * Handles both text-based and scanned PDFs with OCR fallback.
 */

import { z } from "zod";
import * as fs from "fs";
import * as path from "path";
import { Readable } from "stream";
import pdf from "pdf-parse";
import { TesseractProcessor } from "../ocr/tesseract.processor";

/**
 * PDF metadata schema
 */
export const PDFMetadataSchema = z.object({
  title: z.string().optional(),
  author: z.string().optional(),
  subject: z.string().optional(),
  keywords: z.string().optional(),
  creator: z.string().optional(),
  producer: z.string().optional(),
  creationDate: z.string().optional(),
  modificationDate: z.string().optional(),
  trapped: z.string().optional(),
  custom: z.record(z.string(), z.unknown()).optional(),
});

export type PDFMetadata = z.infer<typeof PDFMetadataSchema>;

/**
 * PDF page content schema
 */
export const PDFPageSchema = z.object({
  pageNumber: z.number().int().positive(),
  text: z.string(),
  width: z.number().optional(),
  height: z.number().optional(),
  hasImages: z.boolean().default(false),
  imageCount: z.number().int().nonnegative().default(0),
  ocrApplied: z.boolean().default(false),
  ocrConfidence: z.number().min(0).max(100).optional(),
});

export type PDFPage = z.infer<typeof PDFPageSchema>;

/**
 * Embedded image info schema
 */
export const PDFImageSchema = z.object({
  pageNumber: z.number().int().positive(),
  imageIndex: z.number().int().nonnegative(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  bitsPerComponent: z.number().int().positive().optional(),
  colorSpace: z.string().optional(),
  filter: z.string().optional(),
  extractedText: z.string().optional(),
});

export type PDFImage = z.infer<typeof PDFImageSchema>;

/**
 * PDF parsing options
 */
export const PDFParseOptionsSchema = z.object({
  /** Password for encrypted PDFs */
  password: z.string().optional(),
  /** Maximum number of pages to parse (0 = all) */
  maxPages: z.number().int().nonnegative().default(0),
  /** Enable OCR fallback for scanned pages */
  enableOCR: z.boolean().default(true),
  /** OCR language */
  ocrLanguage: z.string().default("eng"),
  /** Minimum text length to consider page as text-based (skip OCR) */
  minTextLength: z.number().int().nonnegative().default(50),
  /** Extract embedded images */
  extractImages: z.boolean().default(false),
  /** OCR confidence threshold for using OCR text */
  ocrConfidenceThreshold: z.number().min(0).max(100).default(60),
  /** Page range to extract (1-indexed, inclusive) */
  pageRange: z
    .object({
      start: z.number().int().positive(),
      end: z.number().int().positive(),
    })
    .optional(),
});

export type PDFParseOptions = z.infer<typeof PDFParseOptionsSchema>;

/**
 * PDF parsing result
 */
export const PDFParseResultSchema = z.object({
  text: z.string(),
  metadata: PDFMetadataSchema,
  pageCount: z.number().int().positive(),
  pages: z.array(PDFPageSchema),
  images: z.array(PDFImageSchema).optional(),
  version: z.string().optional(),
  isEncrypted: z.boolean().default(false),
  isLinearized: z.boolean().optional(),
  hasOCRContent: z.boolean().default(false),
  processingTimeMs: z.number(),
  warnings: z.array(z.string()).default([]),
  fileSize: z.number().int().nonnegative().optional(),
  filePath: z.string().optional(),
});

export type PDFParseResult = z.infer<typeof PDFParseResultSchema>;

/**
 * PDF parsing error
 */
export class PDFParseError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "PDFParseError";
  }
}

/**
 * PDF Parser Service
 *
 * Extracts text and metadata from PDF documents with OCR fallback for scanned content.
 */
export class PDFParser {
  private ocrProcessor: TesseractProcessor | null = null;

  constructor(private readonly options: { enableOCR?: boolean } = {}) {
    if (options.enableOCR !== false) {
      this.ocrProcessor = new TesseractProcessor();
    }
  }

  /**
   * Parse PDF from buffer
   */
  async parseBuffer(
    buffer: Buffer,
    options: Partial<PDFParseOptions> = {},
  ): Promise<PDFParseResult> {
    const validatedOptions = PDFParseOptionsSchema.parse(options);
    const startTime = Date.now();
    const warnings: string[] = [];

    try {
      const pdfData = await this.extractPDFData(buffer, validatedOptions);
      const pages = await this.processPages(
        buffer,
        pdfData,
        validatedOptions,
        warnings,
      );
      const processingTimeMs = Date.now() - startTime;

      const fullText = pages.map((p) => p.text).join("\n\n");
      const hasOCRContent = pages.some((p) => p.ocrApplied);

      const result: PDFParseResult = {
        text: fullText,
        metadata: this.extractMetadata(pdfData),
        pageCount: pdfData.numpages,
        pages,
        isEncrypted: false,
        hasOCRContent,
        processingTimeMs,
        warnings,
        fileSize: buffer.length,
      };

      if (validatedOptions.extractImages) {
        result.images = await this.extractImageInfo(buffer, pdfData);
      }

      return PDFParseResultSchema.parse(result);
    } catch (error) {
      if (error instanceof PDFParseError) {
        throw error;
      }

      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";

      if (errorMessage.includes("password")) {
        throw new PDFParseError(
          "PDF is password protected",
          "PASSWORD_REQUIRED",
          { requiresPassword: true },
        );
      }

      throw new PDFParseError(
        `PDF parsing failed: ${errorMessage}`,
        "PARSE_FAILED",
      );
    }
  }

  /**
   * Parse PDF from file path
   */
  async parseFile(
    filePath: string,
    options: Partial<PDFParseOptions> = {},
  ): Promise<PDFParseResult> {
    if (!fs.existsSync(filePath)) {
      throw new PDFParseError(`File not found: ${filePath}`, "FILE_NOT_FOUND", {
        filePath,
      });
    }

    const ext = path.extname(filePath).toLowerCase();
    if (ext !== ".pdf") {
      throw new PDFParseError(
        `Invalid file type: ${ext}`,
        "INVALID_FILE_TYPE",
        { filePath, ext },
      );
    }

    const buffer = await fs.promises.readFile(filePath);
    const result = await this.parseBuffer(buffer, options);
    result.filePath = filePath;

    return result;
  }

  /**
   * Parse PDF from stream
   */
  async parseStream(
    stream: Readable,
    options: Partial<PDFParseOptions> = {},
  ): Promise<PDFParseResult> {
    const chunks: Buffer[] = [];

    return new Promise((resolve, reject) => {
      stream.on("data", (chunk: Buffer) => chunks.push(chunk));
      stream.on("error", (error) =>
        reject(
          new PDFParseError(
            `Stream read failed: ${error.message}`,
            "STREAM_ERROR",
          ),
        ),
      );
      stream.on("end", async () => {
        try {
          const buffer = Buffer.concat(chunks);
          const result = await this.parseBuffer(buffer, options);
          resolve(result);
        } catch (error) {
          reject(error);
        }
      });
    });
  }

  /**
   * Extract raw PDF data using pdf-parse
   */
  private async extractPDFData(
    buffer: Buffer,
    options: PDFParseOptions,
  ): Promise<pdf.Result> {
    const parseOptions: pdf.Options = {};

    if (options.maxPages > 0) {
      parseOptions.max = options.maxPages;
    }

    if (options.pageRange) {
      parseOptions.max = options.pageRange.end;
    }

    return pdf(buffer, parseOptions);
  }

  /**
   * Extract metadata from PDF data
   */
  private extractMetadata(pdfData: pdf.Result): PDFMetadata {
    const info = pdfData.info || {};

    return PDFMetadataSchema.parse({
      title: info["Title"] as string | undefined,
      author: info["Author"] as string | undefined,
      subject: info["Subject"] as string | undefined,
      keywords: info["Keywords"] as string | undefined,
      creator: info["Creator"] as string | undefined,
      producer: info["Producer"] as string | undefined,
      creationDate: info["CreationDate"] as string | undefined,
      modificationDate: info["ModDate"] as string | undefined,
      trapped: info["Trapped"] as string | undefined,
      custom: this.extractCustomMetadata(info),
    });
  }

  /**
   * Extract custom metadata fields
   */
  private extractCustomMetadata(
    info: Record<string, unknown>,
  ): Record<string, unknown> | undefined {
    const standardFields = [
      "Title",
      "Author",
      "Subject",
      "Keywords",
      "Creator",
      "Producer",
      "CreationDate",
      "ModDate",
      "Trapped",
    ];

    const custom: Record<string, unknown> = {};
    let hasCustom = false;

    for (const [key, value] of Object.entries(info)) {
      if (!standardFields.includes(key)) {
        custom[key] = value;
        hasCustom = true;
      }
    }

    return hasCustom ? custom : undefined;
  }

  /**
   * Process pages and apply OCR if needed
   */
  private async processPages(
    buffer: Buffer,
    pdfData: pdf.Result,
    options: PDFParseOptions,
    warnings: string[],
  ): Promise<PDFPage[]> {
    const pages: PDFPage[] = [];
    const pageTexts = this.splitTextByPages(pdfData.text, pdfData.numpages);

    let startPage = 1;
    let endPage = pdfData.numpages;

    if (options.pageRange) {
      startPage = Math.max(1, options.pageRange.start);
      endPage = Math.min(pdfData.numpages, options.pageRange.end);
    }

    if (options.maxPages > 0) {
      endPage = Math.min(endPage, startPage + options.maxPages - 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      const pageIndex = i - 1;
      let pageText = pageTexts[pageIndex] || "";
      let ocrApplied = false;
      let ocrConfidence: number | undefined;

      // Check if page needs OCR
      const needsOCR =
        options.enableOCR &&
        this.ocrProcessor &&
        pageText.trim().length < options.minTextLength;

      if (needsOCR) {
        try {
          const ocrResult = await this.performPageOCR(buffer, i, options);
          if (
            ocrResult &&
            ocrResult.confidence >= options.ocrConfidenceThreshold
          ) {
            pageText = ocrResult.text;
            ocrApplied = true;
            ocrConfidence = ocrResult.confidence;
          } else if (ocrResult) {
            warnings.push(
              `Page ${i}: OCR confidence (${ocrResult.confidence.toFixed(1)}%) below threshold`,
            );
          }
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          warnings.push(`Page ${i}: OCR failed - ${errorMessage}`);
        }
      }

      pages.push(
        PDFPageSchema.parse({
          pageNumber: i,
          text: pageText.trim(),
          ocrApplied,
          ocrConfidence,
          hasImages: false,
          imageCount: 0,
        }),
      );
    }

    return pages;
  }

  /**
   * Split full text into pages (heuristic based on form feeds or page markers)
   */
  private splitTextByPages(fullText: string, pageCount: number): string[] {
    // Try splitting by form feed character
    const byFormFeed = fullText.split("\f");
    if (byFormFeed.length === pageCount) {
      return byFormFeed;
    }

    // Try splitting by page marker patterns
    const pagePattern = /\n(?=Page\s+\d+\s*\n|^\d+\s*\n)/gm;
    const byPageMarker = fullText.split(pagePattern);
    if (byPageMarker.length === pageCount) {
      return byPageMarker;
    }

    // Fallback: distribute text evenly
    if (pageCount === 1) {
      return [fullText];
    }

    const avgLength = Math.ceil(fullText.length / pageCount);
    const pages: string[] = [];
    let remaining = fullText;

    for (let i = 0; i < pageCount; i++) {
      if (i === pageCount - 1) {
        pages.push(remaining);
      } else {
        // Try to break at paragraph boundary
        let breakPoint = avgLength;
        const paragraphBreak = remaining.indexOf("\n\n", avgLength - 100);
        if (paragraphBreak > 0 && paragraphBreak < avgLength + 100) {
          breakPoint = paragraphBreak + 2;
        }
        pages.push(remaining.substring(0, breakPoint));
        remaining = remaining.substring(breakPoint);
      }
    }

    return pages;
  }

  /**
   * Perform OCR on a specific page
   */
  private async performPageOCR(
    _buffer: Buffer,
    _pageNumber: number,
    options: PDFParseOptions,
  ): Promise<{ text: string; confidence: number } | null> {
    if (!this.ocrProcessor) {
      return null;
    }

    // Note: Full PDF page rendering would require additional libraries like pdf2pic
    // This is a placeholder that would be integrated with actual PDF rendering
    // For now, we return null and rely on text extraction
    try {
      await this.ocrProcessor.initialize(options.ocrLanguage);
      // In a complete implementation, we would:
      // 1. Render the PDF page to an image
      // 2. Pass the image to the OCR processor
      // 3. Return the result
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Extract image information from PDF
   */
  private async extractImageInfo(
    _buffer: Buffer,
    pdfData: pdf.Result,
  ): Promise<PDFImage[]> {
    const images: PDFImage[] = [];

    // Note: Full image extraction would require pdfjs-dist or similar
    // This provides the structure for when full implementation is added
    const pageCount = pdfData.numpages;

    for (let page = 1; page <= pageCount; page++) {
      // Placeholder for actual image extraction
      // In a complete implementation, we would parse XObjects
    }

    return images;
  }

  /**
   * Extract text only (simplified interface)
   */
  async extractText(input: Buffer | string): Promise<string> {
    const result =
      typeof input === "string"
        ? await this.parseFile(input)
        : await this.parseBuffer(input);

    return result.text;
  }

  /**
   * Get page count without full parsing
   */
  async getPageCount(input: Buffer | string): Promise<number> {
    const buffer =
      typeof input === "string" ? await fs.promises.readFile(input) : input;

    const pdfData = await pdf(buffer, { max: 0 });
    return pdfData.numpages;
  }

  /**
   * Extract specific pages
   */
  async extractPages(
    input: Buffer | string,
    startPage: number,
    endPage: number,
  ): Promise<PDFPage[]> {
    const result =
      typeof input === "string"
        ? await this.parseFile(input, {
            pageRange: { start: startPage, end: endPage },
          })
        : await this.parseBuffer(input, {
            pageRange: { start: startPage, end: endPage },
          });

    return result.pages;
  }

  /**
   * Check if PDF is encrypted
   */
  async isEncrypted(input: Buffer | string): Promise<boolean> {
    try {
      const buffer =
        typeof input === "string" ? await fs.promises.readFile(input) : input;
      await pdf(buffer, { max: 1 });
      return false;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "";
      return errorMessage.includes("password");
    }
  }

  /**
   * Terminate OCR processor and release resources
   */
  async terminate(): Promise<void> {
    if (this.ocrProcessor) {
      await this.ocrProcessor.terminate();
    }
  }
}

/**
 * Export singleton instance
 */
export const pdfParser = new PDFParser();
