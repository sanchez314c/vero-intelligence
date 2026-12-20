/**
 * Tesseract OCR Processor
 *
 * Handles optical character recognition for image-based documents.
 * Supports PNG, JPG, TIFF, and image-based PDF files.
 */

import { z } from "zod";
import { createWorker, Worker, OEM, PSM } from "tesseract.js";
import * as fs from "fs";
import * as path from "path";
import { Readable } from "stream";

/**
 * Supported image formats for OCR processing
 */
export const SUPPORTED_OCR_FORMATS = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/tiff",
  "image/tif",
  "image/bmp",
  "image/webp",
  "application/pdf",
] as const;

export type SupportedOCRFormat = (typeof SUPPORTED_OCR_FORMATS)[number];

/**
 * Bounding box schema for text blocks
 */
export const BoundingBoxSchema = z.object({
  x0: z.number(),
  y0: z.number(),
  x1: z.number(),
  y1: z.number(),
});

export type BoundingBox = z.infer<typeof BoundingBoxSchema>;

/**
 * Individual text block from OCR
 */
export const TextBlockSchema = z.object({
  text: z.string(),
  bbox: BoundingBoxSchema,
  confidence: z.number().min(0).max(100),
  baseline: z
    .object({
      x0: z.number(),
      y0: z.number(),
      x1: z.number(),
      y1: z.number(),
      has_baseline: z.boolean(),
    })
    .optional(),
  isVertical: z.boolean().optional(),
  direction: z.enum(["ltr", "rtl", "ttb"]).optional(),
});

export type TextBlock = z.infer<typeof TextBlockSchema>;

/**
 * Word-level extraction result
 */
export const WordResultSchema = z.object({
  text: z.string(),
  bbox: BoundingBoxSchema,
  confidence: z.number().min(0).max(100),
  font_name: z.string().optional(),
  font_size: z.number().optional(),
  is_bold: z.boolean().optional(),
  is_italic: z.boolean().optional(),
  is_underlined: z.boolean().optional(),
});

export type WordResult = z.infer<typeof WordResultSchema>;

/**
 * Line-level extraction result
 */
export const LineResultSchema = z.object({
  text: z.string(),
  bbox: BoundingBoxSchema,
  confidence: z.number().min(0).max(100),
  words: z.array(WordResultSchema),
});

export type LineResult = z.infer<typeof LineResultSchema>;

/**
 * Paragraph-level extraction result
 */
export const ParagraphResultSchema = z.object({
  text: z.string(),
  bbox: BoundingBoxSchema,
  confidence: z.number().min(0).max(100),
  lines: z.array(LineResultSchema),
});

export type ParagraphResult = z.infer<typeof ParagraphResultSchema>;

/**
 * OCR processing options
 */
export const OCROptionsSchema = z.object({
  /** Language(s) for OCR - defaults to English */
  language: z.string().default("eng"),
  /** Enable deskew preprocessing */
  deskew: z.boolean().default(false),
  /** Enable denoise preprocessing */
  denoise: z.boolean().default(false),
  /** Enable binarization preprocessing */
  binarize: z.boolean().default(false),
  /** Page segmentation mode */
  pageSegMode: z
    .number()
    .int()
    .min(0)
    .max(13)
    .default(PSM.AUTO as unknown as number),
  /** OCR engine mode */
  ocrEngineMode: z
    .number()
    .int()
    .min(0)
    .max(3)
    .default(OEM.LSTM_ONLY as unknown as number),
  /** Extract at word level */
  extractWords: z.boolean().default(false),
  /** Extract at line level */
  extractLines: z.boolean().default(false),
  /** Extract at paragraph level */
  extractParagraphs: z.boolean().default(true),
  /** Minimum confidence threshold (0-100) */
  minConfidence: z.number().min(0).max(100).default(0),
  /** Whitelist characters (only recognize these) */
  whitelist: z.string().optional(),
  /** Blacklist characters (never recognize these) */
  blacklist: z.string().optional(),
  /** Enable HOCR output */
  enableHOCR: z.boolean().default(false),
  /** Enable TSV output */
  enableTSV: z.boolean().default(false),
});

export type OCROptions = z.infer<typeof OCROptionsSchema>;

/**
 * OCR processing result
 */
export const OCRResultSchema = z.object({
  text: z.string(),
  confidence: z.number().min(0).max(100),
  blocks: z.array(TextBlockSchema),
  paragraphs: z.array(ParagraphResultSchema).optional(),
  lines: z.array(LineResultSchema).optional(),
  words: z.array(WordResultSchema).optional(),
  hocr: z.string().optional(),
  tsv: z.string().optional(),
  processingTimeMs: z.number(),
  language: z.string(),
  pageCount: z.number().int().min(1).default(1),
  imageWidth: z.number().int().optional(),
  imageHeight: z.number().int().optional(),
});

export type OCRResult = z.infer<typeof OCRResultSchema>;

/**
 * OCR processing error
 */
export class OCRProcessingError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "OCRProcessingError";
  }
}

/**
 * Tesseract OCR Processor
 *
 * Provides OCR capabilities for extracting text from images and scanned documents.
 */
export class TesseractProcessor {
  private worker: Worker | null = null;
  private isInitialized = false;
  private currentLanguage: string = "eng";

  /**
   * Initialize the Tesseract worker with specified language
   */
  async initialize(language: string = "eng"): Promise<void> {
    if (this.isInitialized && this.currentLanguage === language) {
      return;
    }

    await this.terminate();

    try {
      this.worker = await createWorker(language, OEM.LSTM_ONLY, {
        logger: () => {
          /* Suppress logging */
        },
      });
      this.currentLanguage = language;
      this.isInitialized = true;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      throw new OCRProcessingError(
        `Failed to initialize Tesseract: ${errorMessage}`,
        "INIT_FAILED",
        { language },
      );
    }
  }

  /**
   * Terminate the Tesseract worker and release resources
   */
  async terminate(): Promise<void> {
    if (this.worker) {
      await this.worker.terminate();
      this.worker = null;
      this.isInitialized = false;
    }
  }

  /**
   * Check if a MIME type is supported for OCR
   */
  isSupportedFormat(mimeType: string): boolean {
    return SUPPORTED_OCR_FORMATS.includes(mimeType as SupportedOCRFormat);
  }

  /**
   * Get MIME type from file extension
   */
  getMimeTypeFromExtension(filePath: string): string | null {
    const ext = path.extname(filePath).toLowerCase();
    const mimeMap: Record<string, string> = {
      ".png": "image/png",
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".tiff": "image/tiff",
      ".tif": "image/tiff",
      ".bmp": "image/bmp",
      ".webp": "image/webp",
      ".pdf": "application/pdf",
    };
    return mimeMap[ext] || null;
  }

  /**
   * Configure Tesseract worker parameters
   */
  private async configureWorker(options: OCROptions): Promise<void> {
    if (!this.worker) {
      throw new OCRProcessingError(
        "Worker not initialized",
        "WORKER_NOT_INITIALIZED",
      );
    }

    const parameters: Record<string, string | number> = {
      tessedit_pageseg_mode: options.pageSegMode.toString(),
    };

    if (options.whitelist) {
      parameters["tessedit_char_whitelist"] = options.whitelist;
    }

    if (options.blacklist) {
      parameters["tessedit_char_blacklist"] = options.blacklist;
    }

    await this.worker.setParameters(parameters);
  }

  /**
   * Process an image buffer for OCR
   */
  async processBuffer(
    buffer: Buffer,
    mimeType: string,
    options: Partial<OCROptions> = {},
  ): Promise<OCRResult> {
    const validatedOptions = OCROptionsSchema.parse(options);
    const startTime = Date.now();

    if (!this.isSupportedFormat(mimeType)) {
      throw new OCRProcessingError(
        `Unsupported format: ${mimeType}`,
        "UNSUPPORTED_FORMAT",
        { mimeType, supportedFormats: SUPPORTED_OCR_FORMATS },
      );
    }

    await this.initialize(validatedOptions.language);
    await this.configureWorker(validatedOptions);

    try {
      const result = await this.worker!.recognize(buffer);
      const processingTimeMs = Date.now() - startTime;

      return this.transformResult(result, validatedOptions, processingTimeMs);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      throw new OCRProcessingError(
        `OCR processing failed: ${errorMessage}`,
        "PROCESSING_FAILED",
        { mimeType },
      );
    }
  }

  /**
   * Process an image file for OCR
   */
  async processFile(
    filePath: string,
    options: Partial<OCROptions> = {},
  ): Promise<OCRResult> {
    if (!fs.existsSync(filePath)) {
      throw new OCRProcessingError(
        `File not found: ${filePath}`,
        "FILE_NOT_FOUND",
        { filePath },
      );
    }

    const mimeType = this.getMimeTypeFromExtension(filePath);
    if (!mimeType) {
      throw new OCRProcessingError(
        `Unable to determine file type: ${filePath}`,
        "UNKNOWN_FORMAT",
        { filePath },
      );
    }

    const buffer = await fs.promises.readFile(filePath);
    return this.processBuffer(buffer, mimeType, options);
  }

  /**
   * Process an image stream for OCR
   */
  async processStream(
    stream: Readable,
    mimeType: string,
    options: Partial<OCROptions> = {},
  ): Promise<OCRResult> {
    const chunks: Buffer[] = [];

    return new Promise((resolve, reject) => {
      stream.on("data", (chunk: Buffer) => chunks.push(chunk));
      stream.on("error", (error) =>
        reject(
          new OCRProcessingError(
            `Stream read failed: ${error.message}`,
            "STREAM_ERROR",
            {
              mimeType,
            },
          ),
        ),
      );
      stream.on("end", async () => {
        try {
          const buffer = Buffer.concat(chunks);
          const result = await this.processBuffer(buffer, mimeType, options);
          resolve(result);
        } catch (error) {
          reject(error);
        }
      });
    });
  }

  /**
   * Transform Tesseract result to OCRResult schema
   */
  private transformResult(
    result: Awaited<ReturnType<Worker["recognize"]>>,
    options: OCROptions,
    processingTimeMs: number,
  ): OCRResult {
    const { data } = result;

    const blocks: TextBlock[] =
      data.blocks?.map((block) => ({
        text: block.text,
        bbox: {
          x0: block.bbox.x0,
          y0: block.bbox.y0,
          x1: block.bbox.x1,
          y1: block.bbox.y1,
        },
        confidence: block.confidence,
      })) || [];

    // Filter blocks by minimum confidence
    const filteredBlocks = blocks.filter(
      (block) => block.confidence >= options.minConfidence,
    );

    const ocrResult: OCRResult = {
      text: data.text,
      confidence: data.confidence,
      blocks: filteredBlocks,
      processingTimeMs,
      language: options.language,
      pageCount: 1,
    };

    // Extract paragraphs if requested
    if (options.extractParagraphs && data.paragraphs) {
      ocrResult.paragraphs = data.paragraphs.map((para) => ({
        text: para.text,
        bbox: {
          x0: para.bbox.x0,
          y0: para.bbox.y0,
          x1: para.bbox.x1,
          y1: para.bbox.y1,
        },
        confidence: para.confidence,
        lines: para.lines.map((line) => ({
          text: line.text,
          bbox: {
            x0: line.bbox.x0,
            y0: line.bbox.y0,
            x1: line.bbox.x1,
            y1: line.bbox.y1,
          },
          confidence: line.confidence,
          words: line.words.map((word) => ({
            text: word.text,
            bbox: {
              x0: word.bbox.x0,
              y0: word.bbox.y0,
              x1: word.bbox.x1,
              y1: word.bbox.y1,
            },
            confidence: word.confidence,
            font_name: word.font_name,
            font_size: word.font_size,
            is_bold: word.is_bold,
            is_italic: word.is_italic,
            is_underlined: word.is_underlined,
          })),
        })),
      }));
    }

    // Extract lines if requested
    if (options.extractLines && data.lines) {
      ocrResult.lines = data.lines.map((line) => ({
        text: line.text,
        bbox: {
          x0: line.bbox.x0,
          y0: line.bbox.y0,
          x1: line.bbox.x1,
          y1: line.bbox.y1,
        },
        confidence: line.confidence,
        words: line.words.map((word) => ({
          text: word.text,
          bbox: {
            x0: word.bbox.x0,
            y0: word.bbox.y0,
            x1: word.bbox.x1,
            y1: word.bbox.y1,
          },
          confidence: word.confidence,
        })),
      }));
    }

    // Extract words if requested
    if (options.extractWords && data.words) {
      ocrResult.words = data.words.map((word) => ({
        text: word.text,
        bbox: {
          x0: word.bbox.x0,
          y0: word.bbox.y0,
          x1: word.bbox.x1,
          y1: word.bbox.y1,
        },
        confidence: word.confidence,
        font_name: word.font_name,
        font_size: word.font_size,
        is_bold: word.is_bold,
        is_italic: word.is_italic,
        is_underlined: word.is_underlined,
      }));
    }

    // Include HOCR if requested
    if (options.enableHOCR && data.hocr) {
      ocrResult.hocr = data.hocr;
    }

    // Include TSV if requested
    if (options.enableTSV && data.tsv) {
      ocrResult.tsv = data.tsv;
    }

    return OCRResultSchema.parse(ocrResult);
  }

  /**
   * Extract text only (simplified result)
   */
  async extractText(
    input: Buffer | string,
    options: Partial<OCROptions> = {},
  ): Promise<{ text: string; confidence: number }> {
    let result: OCRResult;

    if (Buffer.isBuffer(input)) {
      result = await this.processBuffer(input, "image/png", options);
    } else {
      result = await this.processFile(input, options);
    }

    return {
      text: result.text.trim(),
      confidence: result.confidence,
    };
  }

  /**
   * Batch process multiple images
   */
  async batchProcess(
    inputs: Array<{ buffer: Buffer; mimeType: string } | { filePath: string }>,
    options: Partial<OCROptions> = {},
  ): Promise<OCRResult[]> {
    const results: OCRResult[] = [];

    for (const input of inputs) {
      if ("buffer" in input) {
        results.push(
          await this.processBuffer(input.buffer, input.mimeType, options),
        );
      } else {
        results.push(await this.processFile(input.filePath, options));
      }
    }

    return results;
  }

  /**
   * Get available languages
   */
  static getAvailableLanguages(): string[] {
    return [
      "eng", // English
      "spa", // Spanish
      "fra", // French
      "deu", // German
      "ita", // Italian
      "por", // Portuguese
      "rus", // Russian
      "chi_sim", // Chinese Simplified
      "chi_tra", // Chinese Traditional
      "jpn", // Japanese
      "kor", // Korean
      "ara", // Arabic
      "hin", // Hindi
      "nld", // Dutch
      "pol", // Polish
      "tur", // Turkish
      "vie", // Vietnamese
      "tha", // Thai
      "heb", // Hebrew
      "ukr", // Ukrainian
    ];
  }

  /**
   * Get recommended options for document type
   */
  static getRecommendedOptions(
    documentType: "scan" | "photo" | "screenshot" | "receipt" | "handwritten",
  ): Partial<OCROptions> {
    const baseOptions: Partial<OCROptions> = {
      extractParagraphs: true,
      extractLines: true,
    };

    switch (documentType) {
      case "scan":
        return {
          ...baseOptions,
          deskew: true,
          binarize: true,
          pageSegMode: PSM.AUTO as unknown as number,
        };
      case "photo":
        return {
          ...baseOptions,
          denoise: true,
          deskew: true,
          pageSegMode: PSM.AUTO as unknown as number,
        };
      case "screenshot":
        return {
          ...baseOptions,
          binarize: true,
          pageSegMode: PSM.SINGLE_BLOCK as unknown as number,
        };
      case "receipt":
        return {
          ...baseOptions,
          deskew: true,
          binarize: true,
          pageSegMode: PSM.SINGLE_COLUMN as unknown as number,
        };
      case "handwritten":
        return {
          ...baseOptions,
          denoise: true,
          minConfidence: 40,
          pageSegMode: PSM.AUTO as unknown as number,
        };
      default:
        return baseOptions;
    }
  }
}

/**
 * Export singleton instance for convenience
 */
export const tesseractProcessor = new TesseractProcessor();
