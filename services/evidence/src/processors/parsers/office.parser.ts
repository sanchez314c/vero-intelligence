/**
 * Office Document Parser
 *
 * Parses Microsoft Office documents (DOCX, XLSX, PPTX).
 * Extracts text content, metadata, and embedded images.
 */

import { z } from "zod";
import * as fs from "fs";
import * as path from "path";
import { Readable } from "stream";
import mammoth from "mammoth";
import * as XLSX from "xlsx";
import JSZip from "jszip";
import { DOMParser } from "@xmldom/xmldom";

/**
 * Supported Office document formats
 */
export const SUPPORTED_OFFICE_FORMATS = [
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // DOCX
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // XLSX
  "application/vnd.openxmlformats-officedocument.presentationml.presentation", // PPTX
  "application/vnd.ms-excel", // XLS (legacy)
  "application/msword", // DOC (legacy)
] as const;

export type SupportedOfficeFormat = (typeof SUPPORTED_OFFICE_FORMATS)[number];

/**
 * Office document type enum
 */
export const OfficeDocumentType = {
  DOCX: "DOCX",
  XLSX: "XLSX",
  PPTX: "PPTX",
  DOC: "DOC",
  XLS: "XLS",
} as const;

export type OfficeDocumentType =
  (typeof OfficeDocumentType)[keyof typeof OfficeDocumentType];

/**
 * Document metadata schema
 */
export const OfficeMetadataSchema = z.object({
  title: z.string().optional(),
  author: z.string().optional(),
  creator: z.string().optional(),
  lastModifiedBy: z.string().optional(),
  subject: z.string().optional(),
  description: z.string().optional(),
  keywords: z.array(z.string()).optional(),
  category: z.string().optional(),
  created: z.string().datetime().optional(),
  modified: z.string().datetime().optional(),
  revision: z.number().int().optional(),
  company: z.string().optional(),
  manager: z.string().optional(),
  application: z.string().optional(),
  appVersion: z.string().optional(),
});

export type OfficeMetadata = z.infer<typeof OfficeMetadataSchema>;

/**
 * Embedded image schema
 */
export const EmbeddedImageSchema = z.object({
  id: z.string(),
  filename: z.string(),
  contentType: z.string(),
  size: z.number().int().nonnegative(),
  width: z.number().int().optional(),
  height: z.number().int().optional(),
  data: z.instanceof(Buffer).optional(),
});

export type EmbeddedImage = z.infer<typeof EmbeddedImageSchema>;

/**
 * DOCX parsing result
 */
export const DOCXResultSchema = z.object({
  documentType: z.literal("DOCX"),
  text: z.string(),
  html: z.string().optional(),
  metadata: OfficeMetadataSchema,
  paragraphs: z.array(z.string()),
  tables: z.array(
    z.object({
      rows: z.array(z.array(z.string())),
    }),
  ),
  images: z.array(EmbeddedImageSchema),
  wordCount: z.number().int().nonnegative(),
  characterCount: z.number().int().nonnegative(),
  pageCount: z.number().int().positive().optional(),
  warnings: z.array(z.string()),
  processingTimeMs: z.number(),
});

export type DOCXResult = z.infer<typeof DOCXResultSchema>;

/**
 * Spreadsheet cell schema
 */
export const SpreadsheetCellSchema = z.object({
  address: z.string(),
  value: z.union([z.string(), z.number(), z.boolean(), z.null()]),
  formula: z.string().optional(),
  type: z.enum(["string", "number", "boolean", "date", "error", "empty"]),
  formatted: z.string().optional(),
});

export type SpreadsheetCell = z.infer<typeof SpreadsheetCellSchema>;

/**
 * Spreadsheet sheet schema
 */
export const SpreadsheetSheetSchema = z.object({
  name: z.string(),
  index: z.number().int().nonnegative(),
  rowCount: z.number().int().nonnegative(),
  columnCount: z.number().int().nonnegative(),
  data: z.array(z.array(SpreadsheetCellSchema)),
  mergedCells: z.array(z.string()).optional(),
  hidden: z.boolean().default(false),
});

export type SpreadsheetSheet = z.infer<typeof SpreadsheetSheetSchema>;

/**
 * XLSX parsing result
 */
export const XLSXResultSchema = z.object({
  documentType: z.literal("XLSX"),
  text: z.string(),
  metadata: OfficeMetadataSchema,
  sheets: z.array(SpreadsheetSheetSchema),
  sheetNames: z.array(z.string()),
  sheetCount: z.number().int().positive(),
  totalRows: z.number().int().nonnegative(),
  totalCells: z.number().int().nonnegative(),
  namedRanges: z.record(z.string(), z.string()).optional(),
  warnings: z.array(z.string()),
  processingTimeMs: z.number(),
});

export type XLSXResult = z.infer<typeof XLSXResultSchema>;

/**
 * Presentation slide schema
 */
export const SlideSchema = z.object({
  slideNumber: z.number().int().positive(),
  title: z.string().optional(),
  text: z.string(),
  notes: z.string().optional(),
  shapes: z.array(
    z.object({
      type: z.string(),
      text: z.string().optional(),
    }),
  ),
  images: z.array(EmbeddedImageSchema),
  hasTransition: z.boolean().default(false),
  hasAnimation: z.boolean().default(false),
  layoutName: z.string().optional(),
});

export type Slide = z.infer<typeof SlideSchema>;

/**
 * PPTX parsing result
 */
export const PPTXResultSchema = z.object({
  documentType: z.literal("PPTX"),
  text: z.string(),
  metadata: OfficeMetadataSchema,
  slides: z.array(SlideSchema),
  slideCount: z.number().int().positive(),
  masterSlides: z.array(z.string()).optional(),
  images: z.array(EmbeddedImageSchema),
  warnings: z.array(z.string()),
  processingTimeMs: z.number(),
});

export type PPTXResult = z.infer<typeof PPTXResultSchema>;

/**
 * Combined Office parsing result
 */
export type OfficeParseResult = DOCXResult | XLSXResult | PPTXResult;

/**
 * Maximum XLSX buffer size (10MB) — applied before XLSX.read() to mitigate
 * prototype pollution vulnerability in xlsx@0.18.x (GHSA-jfqx-fxh3-c62j).
 * xlsx has no published patch; size-bounding + key validation are the mitigations.
 */
const MAX_XLSX_BUFFER_SIZE = 10 * 1024 * 1024; // 10MB

/**
 * Safe column names allowed in XLSX worksheets.
 * Blocks prototype-polluting keys like __proto__, constructor, prototype.
 */
const XLSX_DANGEROUS_KEYS = new Set([
  "__proto__",
  "constructor",
  "prototype",
  "toString",
  "valueOf",
  "hasOwnProperty",
  "__defineGetter__",
  "__defineSetter__",
]);

/**
 * Office parsing options
 */
export const OfficeParseOptionsSchema = z.object({
  /** Extract embedded images */
  extractImages: z.boolean().default(false),
  /** Include image data in result */
  includeImageData: z.boolean().default(false),
  /** For XLSX: sheet indices to parse (empty = all) */
  sheetIndices: z.array(z.number().int().nonnegative()).optional(),
  /** For XLSX: maximum rows per sheet */
  maxRowsPerSheet: z.number().int().positive().default(100000),
  /** For XLSX: maximum cells total */
  maxTotalCells: z.number().int().positive().default(1000000),
  /** For DOCX: include HTML output */
  includeHTML: z.boolean().default(false),
  /** For PPTX: include slide notes */
  includeNotes: z.boolean().default(true),
});

export type OfficeParseOptions = z.infer<typeof OfficeParseOptionsSchema>;

/**
 * Office parsing error
 */
export class OfficeParseError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "OfficeParseError";
  }
}

/**
 * Office Document Parser
 *
 * Unified parser for Microsoft Office documents.
 */
export class OfficeParser {
  /**
   * Detect document type from buffer or file extension
   */
  detectDocumentType(input: Buffer | string): OfficeDocumentType | null {
    if (typeof input === "string") {
      const ext = path.extname(input).toLowerCase();
      const extMap: Record<string, OfficeDocumentType> = {
        ".docx": OfficeDocumentType.DOCX,
        ".xlsx": OfficeDocumentType.XLSX,
        ".pptx": OfficeDocumentType.PPTX,
        ".doc": OfficeDocumentType.DOC,
        ".xls": OfficeDocumentType.XLS,
      };
      return extMap[ext] || null;
    }

    // Check magic bytes for Office Open XML (ZIP-based)
    if (input[0] === 0x50 && input[1] === 0x4b) {
      // It's a ZIP file, check content types
      try {
        const zip = new JSZip();
        // Sync check not available, return null for now
        // Full detection would need async
        return null;
      } catch {
        return null;
      }
    }

    // Check for legacy Office formats (OLE)
    if (
      input[0] === 0xd0 &&
      input[1] === 0xcf &&
      input[2] === 0x11 &&
      input[3] === 0xe0
    ) {
      // OLE file - could be DOC or XLS
      return null; // Would need deeper inspection
    }

    return null;
  }

  /**
   * Parse Office document from buffer
   */
  async parseBuffer(
    buffer: Buffer,
    documentType: OfficeDocumentType,
    options: Partial<OfficeParseOptions> = {},
  ): Promise<OfficeParseResult> {
    const validatedOptions = OfficeParseOptionsSchema.parse(options);

    switch (documentType) {
      case OfficeDocumentType.DOCX:
        return this.parseDOCX(buffer, validatedOptions);
      case OfficeDocumentType.XLSX:
      case OfficeDocumentType.XLS:
        return this.parseXLSX(buffer, validatedOptions);
      case OfficeDocumentType.PPTX:
        return this.parsePPTX(buffer, validatedOptions);
      case OfficeDocumentType.DOC:
        throw new OfficeParseError(
          "Legacy DOC format not supported. Please convert to DOCX.",
          "UNSUPPORTED_FORMAT",
          { format: documentType },
        );
      default:
        throw new OfficeParseError(
          `Unknown document type: ${documentType}`,
          "UNKNOWN_FORMAT",
          { documentType },
        );
    }
  }

  /**
   * Parse Office document from file
   */
  async parseFile(
    filePath: string,
    options: Partial<OfficeParseOptions> = {},
  ): Promise<OfficeParseResult> {
    if (!fs.existsSync(filePath)) {
      throw new OfficeParseError(
        `File not found: ${filePath}`,
        "FILE_NOT_FOUND",
        {
          filePath,
        },
      );
    }

    const documentType = this.detectDocumentType(filePath);
    if (!documentType) {
      throw new OfficeParseError(
        `Unable to determine document type: ${filePath}`,
        "UNKNOWN_FORMAT",
        { filePath },
      );
    }

    const buffer = await fs.promises.readFile(filePath);
    return this.parseBuffer(buffer, documentType, options);
  }

  /**
   * Parse Office document from stream
   */
  async parseStream(
    stream: Readable,
    documentType: OfficeDocumentType,
    options: Partial<OfficeParseOptions> = {},
  ): Promise<OfficeParseResult> {
    const chunks: Buffer[] = [];

    return new Promise((resolve, reject) => {
      stream.on("data", (chunk: Buffer) => chunks.push(chunk));
      stream.on("error", (error) =>
        reject(
          new OfficeParseError(
            `Stream read failed: ${error.message}`,
            "STREAM_ERROR",
          ),
        ),
      );
      stream.on("end", async () => {
        try {
          const buffer = Buffer.concat(chunks);
          const result = await this.parseBuffer(buffer, documentType, options);
          resolve(result);
        } catch (error) {
          reject(error);
        }
      });
    });
  }

  /**
   * Parse DOCX document
   */
  private async parseDOCX(
    buffer: Buffer,
    options: OfficeParseOptions,
  ): Promise<DOCXResult> {
    const startTime = Date.now();
    const warnings: string[] = [];

    try {
      const mammothResult = await mammoth.extractRawText({ buffer });
      const text = mammothResult.value;
      warnings.push(...mammothResult.messages.map((m) => m.message));

      let html: string | undefined;
      if (options.includeHTML) {
        const htmlResult = await mammoth.convertToHtml({ buffer });
        html = htmlResult.value;
        warnings.push(...htmlResult.messages.map((m) => m.message));
      }

      const metadata = await this.extractDocxMetadata(buffer);
      const paragraphs = text.split("\n").filter((p) => p.trim().length > 0);
      const tables = await this.extractDocxTables(buffer);
      const images = options.extractImages
        ? await this.extractDocxImages(buffer, options)
        : [];

      const processingTimeMs = Date.now() - startTime;

      return DOCXResultSchema.parse({
        documentType: "DOCX",
        text,
        html,
        metadata,
        paragraphs,
        tables,
        images,
        wordCount: text.split(/\s+/).filter((w) => w.length > 0).length,
        characterCount: text.length,
        warnings,
        processingTimeMs,
      });
    } catch (error) {
      if (error instanceof OfficeParseError) throw error;
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      throw new OfficeParseError(
        `DOCX parsing failed: ${errorMessage}`,
        "PARSE_FAILED",
      );
    }
  }

  /**
   * Extract DOCX metadata from core.xml
   */
  private async extractDocxMetadata(buffer: Buffer): Promise<OfficeMetadata> {
    try {
      const zip = await JSZip.loadAsync(buffer);
      const coreXml = await zip.file("docProps/core.xml")?.async("text");

      if (!coreXml) {
        return {};
      }

      const parser = new DOMParser();
      const doc = parser.parseFromString(coreXml, "application/xml");

      const getElementText = (tagName: string): string | undefined => {
        const elements = doc.getElementsByTagName(tagName);
        return elements.length > 0
          ? elements[0].textContent || undefined
          : undefined;
      };

      return OfficeMetadataSchema.parse({
        title: getElementText("dc:title"),
        creator: getElementText("dc:creator"),
        author: getElementText("dc:creator"),
        subject: getElementText("dc:subject"),
        description: getElementText("dc:description"),
        keywords: getElementText("cp:keywords")
          ?.split(",")
          .map((k) => k.trim()),
        category: getElementText("cp:category"),
        lastModifiedBy: getElementText("cp:lastModifiedBy"),
        created: getElementText("dcterms:created"),
        modified: getElementText("dcterms:modified"),
        revision: getElementText("cp:revision")
          ? parseInt(getElementText("cp:revision")!)
          : undefined,
      });
    } catch {
      return {};
    }
  }

  /**
   * Extract tables from DOCX
   */
  private async extractDocxTables(
    buffer: Buffer,
  ): Promise<Array<{ rows: string[][] }>> {
    const tables: Array<{ rows: string[][] }> = [];

    try {
      const zip = await JSZip.loadAsync(buffer);
      const documentXml = await zip.file("word/document.xml")?.async("text");

      if (!documentXml) {
        return tables;
      }

      const parser = new DOMParser();
      const doc = parser.parseFromString(documentXml, "application/xml");
      const tableElements = doc.getElementsByTagName("w:tbl");

      for (let i = 0; i < tableElements.length; i++) {
        const tableEl = tableElements[i];
        const rows: string[][] = [];
        const rowElements = tableEl.getElementsByTagName("w:tr");

        for (let j = 0; j < rowElements.length; j++) {
          const rowEl = rowElements[j];
          const cells: string[] = [];
          const cellElements = rowEl.getElementsByTagName("w:tc");

          for (let k = 0; k < cellElements.length; k++) {
            const cellEl = cellElements[k];
            const textElements = cellEl.getElementsByTagName("w:t");
            let cellText = "";

            for (let l = 0; l < textElements.length; l++) {
              cellText += textElements[l].textContent || "";
            }

            cells.push(cellText.trim());
          }

          rows.push(cells);
        }

        tables.push({ rows });
      }
    } catch {
      // Return empty tables on error
    }

    return tables;
  }

  /**
   * Extract images from DOCX
   */
  private async extractDocxImages(
    buffer: Buffer,
    options: OfficeParseOptions,
  ): Promise<EmbeddedImage[]> {
    const images: EmbeddedImage[] = [];

    try {
      const zip = await JSZip.loadAsync(buffer);
      const mediaFolder = zip.folder("word/media");

      if (!mediaFolder) {
        return images;
      }

      const imageFiles = Object.keys(zip.files).filter((name) =>
        name.startsWith("word/media/"),
      );

      for (const imagePath of imageFiles) {
        const file = zip.file(imagePath);
        if (!file) continue;

        const filename = path.basename(imagePath);
        const ext = path.extname(filename).toLowerCase();
        const contentTypeMap: Record<string, string> = {
          ".png": "image/png",
          ".jpg": "image/jpeg",
          ".jpeg": "image/jpeg",
          ".gif": "image/gif",
          ".bmp": "image/bmp",
          ".tiff": "image/tiff",
          ".wmf": "image/x-wmf",
          ".emf": "image/x-emf",
        };

        const contentType = contentTypeMap[ext] || "application/octet-stream";
        const data = await file.async("nodebuffer");

        const image: EmbeddedImage = {
          id: imagePath,
          filename,
          contentType,
          size: data.length,
        };

        if (options.includeImageData) {
          image.data = data;
        }

        images.push(EmbeddedImageSchema.parse(image));
      }
    } catch {
      // Return empty images on error
    }

    return images;
  }

  /**
   * Parse XLSX document
   */
  private async parseXLSX(
    buffer: Buffer,
    options: OfficeParseOptions,
  ): Promise<XLSXResult> {
    const startTime = Date.now();
    const warnings: string[] = [];

    try {
      // Guard against prototype pollution exploit (xlsx@0.18.x, no upstream patch).
      // Reject oversized buffers before handing to the vulnerable parser.
      if (buffer.length > MAX_XLSX_BUFFER_SIZE) {
        throw new OfficeParseError(
          `XLSX file exceeds maximum allowed size (${MAX_XLSX_BUFFER_SIZE / (1024 * 1024)}MB)`,
          "FILE_TOO_LARGE",
          { bufferSize: buffer.length, maxSize: MAX_XLSX_BUFFER_SIZE },
        );
      }

      const workbook = XLSX.read(buffer, {
        type: "buffer",
        cellFormula: true,
        cellNF: true,
        cellDates: true,
      });

      // Sanitize sheet names — reject any that look like prototype pollution attempts
      const sheetNames = workbook.SheetNames.filter((name) => {
        if (XLSX_DANGEROUS_KEYS.has(name)) {
          warnings.push(`Sheet "${name}" skipped: reserved name`);
          return false;
        }
        return true;
      });
      const sheets: SpreadsheetSheet[] = [];
      let totalRows = 0;
      let totalCells = 0;
      const allText: string[] = [];

      const indicesToParse =
        options.sheetIndices && options.sheetIndices.length > 0
          ? options.sheetIndices.filter((i) => i < sheetNames.length)
          : Array.from({ length: sheetNames.length }, (_, i) => i);

      for (const sheetIndex of indicesToParse) {
        const sheetName = sheetNames[sheetIndex];
        const worksheet = workbook.Sheets[sheetName];

        if (!worksheet) continue;

        const range = XLSX.utils.decode_range(worksheet["!ref"] || "A1");
        const rowCount = Math.min(
          range.e.r - range.s.r + 1,
          options.maxRowsPerSheet,
        );
        const columnCount = range.e.c - range.s.c + 1;

        if (totalCells + rowCount * columnCount > options.maxTotalCells) {
          warnings.push(
            `Sheet "${sheetName}": Skipped due to cell limit (${options.maxTotalCells})`,
          );
          continue;
        }

        const data: SpreadsheetCell[][] = [];
        const sheetText: string[] = [];

        for (
          let r = range.s.r;
          r <= Math.min(range.e.r, range.s.r + options.maxRowsPerSheet - 1);
          r++
        ) {
          const row: SpreadsheetCell[] = [];

          for (let c = range.s.c; c <= range.e.c; c++) {
            const address = XLSX.utils.encode_cell({ r, c });
            const cell = worksheet[address];

            if (cell) {
              const cellData = this.parseXLSXCell(cell, address);
              row.push(cellData);

              if (cellData.value !== null && cellData.value !== "") {
                sheetText.push(String(cellData.value));
              }

              totalCells++;
            } else {
              row.push({
                address,
                value: null,
                type: "empty",
              });
            }
          }

          data.push(row);
          totalRows++;
        }

        allText.push(sheetText.join("\t"));

        const mergedCells = worksheet["!merges"]?.map(
          (merge) =>
            `${XLSX.utils.encode_cell(merge.s)}:${XLSX.utils.encode_cell(merge.e)}`,
        );

        sheets.push(
          SpreadsheetSheetSchema.parse({
            name: sheetName,
            index: sheetIndex,
            rowCount,
            columnCount,
            data,
            mergedCells,
            hidden: workbook.Workbook?.Sheets?.[sheetIndex]?.Hidden === 1,
          }),
        );
      }

      const metadata = this.extractXLSXMetadata(workbook);
      const processingTimeMs = Date.now() - startTime;

      return XLSXResultSchema.parse({
        documentType: "XLSX",
        text: allText.join("\n\n"),
        metadata,
        sheets,
        sheetNames,
        sheetCount: sheetNames.length,
        totalRows,
        totalCells,
        namedRanges: this.extractNamedRanges(workbook),
        warnings,
        processingTimeMs,
      });
    } catch (error) {
      if (error instanceof OfficeParseError) throw error;
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      throw new OfficeParseError(
        `XLSX parsing failed: ${errorMessage}`,
        "PARSE_FAILED",
      );
    }
  }

  /**
   * Parse individual XLSX cell
   */
  private parseXLSXCell(
    cell: XLSX.CellObject,
    address: string,
  ): SpreadsheetCell {
    let type: SpreadsheetCell["type"] = "empty";
    let value: string | number | boolean | null = null;

    switch (cell.t) {
      case "s": {
        type = "string";
        const rawStr = String(cell.v ?? "");
        // Reject prototype-polluting string values that could be used as object keys
        value = XLSX_DANGEROUS_KEYS.has(rawStr) ? `[blocked:${rawStr}]` : rawStr;
        break;
      }
      case "n":
        type = "number";
        value = cell.v as number;
        break;
      case "b":
        type = "boolean";
        value = cell.v as boolean;
        break;
      case "d":
        type = "date";
        value = cell.w || String(cell.v);
        break;
      case "e":
        type = "error";
        value = cell.w || "#ERROR";
        break;
      default:
        type = "empty";
        value = null;
    }

    return SpreadsheetCellSchema.parse({
      address,
      value,
      formula: cell.f,
      type,
      formatted: cell.w,
    });
  }

  /**
   * Extract XLSX metadata
   */
  private extractXLSXMetadata(workbook: XLSX.WorkBook): OfficeMetadata {
    // Access Props via Object.prototype-safe property access to avoid prototype pollution
    const propsObj = workbook.Props;
    const safeGet = (obj: object | null | undefined, key: string): unknown => {
      if (!obj || typeof obj !== "object") return undefined;
      // Use hasOwnProperty check to avoid prototype chain traversal
      return Object.prototype.hasOwnProperty.call(obj, key)
        ? (obj as Record<string, unknown>)[key]
        : undefined;
    };

    const getStr = (key: string): string | undefined => {
      const v = safeGet(propsObj ?? null, key);
      return typeof v === "string" ? v : undefined;
    };

    const getDate = (key: string): string | undefined => {
      const v = safeGet(propsObj ?? null, key);
      if (!v) return undefined;
      try {
        return new Date(v as string | number | Date).toISOString();
      } catch {
        return undefined;
      }
    };

    return OfficeMetadataSchema.parse({
      title: getStr("Title"),
      author: getStr("Author"),
      creator: getStr("Creator"),
      lastModifiedBy: getStr("LastAuthor"),
      subject: getStr("Subject"),
      keywords: getStr("Keywords")?.split(",").map((k: string) => k.trim()),
      category: getStr("Category"),
      company: getStr("Company"),
      manager: getStr("Manager"),
      created: getDate("CreatedDate"),
      modified: getDate("ModifiedDate"),
      application: getStr("Application"),
      appVersion: getStr("AppVersion"),
    });
  }

  /**
   * Extract named ranges from workbook
   */
  private extractNamedRanges(
    workbook: XLSX.WorkBook,
  ): Record<string, string> | undefined {
    const names = workbook.Workbook?.Names;
    if (!names || names.length === 0) return undefined;

    const namedRanges: Record<string, string> = {};
    for (const name of names) {
      if (name.Name && name.Ref) {
        namedRanges[name.Name] = name.Ref;
      }
    }

    return Object.keys(namedRanges).length > 0 ? namedRanges : undefined;
  }

  /**
   * Parse PPTX document
   */
  private async parsePPTX(
    buffer: Buffer,
    options: OfficeParseOptions,
  ): Promise<PPTXResult> {
    const startTime = Date.now();
    const warnings: string[] = [];

    try {
      const zip = await JSZip.loadAsync(buffer);
      const slides: Slide[] = [];
      const allImages: EmbeddedImage[] = [];
      const allText: string[] = [];

      // Find all slide files
      const slideFiles = Object.keys(zip.files)
        .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
        .sort((a, b) => {
          const numA = parseInt(a.match(/slide(\d+)/)?.[1] || "0");
          const numB = parseInt(b.match(/slide(\d+)/)?.[1] || "0");
          return numA - numB;
        });

      for (let i = 0; i < slideFiles.length; i++) {
        const slidePath = slideFiles[i];
        const slideXml = await zip.file(slidePath)?.async("text");

        if (!slideXml) continue;

        const slideData = this.parseSlideXml(slideXml, i + 1);

        // Extract notes if requested
        if (options.includeNotes) {
          const notesPath = slidePath
            .replace("/slides/", "/notesSlides/")
            .replace("slide", "notesSlide");
          const notesXml = await zip.file(notesPath)?.async("text");

          if (notesXml) {
            slideData.notes = this.extractTextFromXml(notesXml);
          }
        }

        // Extract images
        if (options.extractImages) {
          const slideNum = i + 1;
          const slideImages = await this.extractSlideImages(
            zip,
            slideNum,
            options,
          );
          slideData.images = slideImages;
          allImages.push(...slideImages);
        }

        slides.push(SlideSchema.parse(slideData));
        allText.push(slideData.text);
      }

      const metadata = await this.extractPptxMetadata(zip);
      const processingTimeMs = Date.now() - startTime;

      return PPTXResultSchema.parse({
        documentType: "PPTX",
        text: allText.join("\n\n"),
        metadata,
        slides,
        slideCount: slides.length,
        images: allImages,
        warnings,
        processingTimeMs,
      });
    } catch (error) {
      if (error instanceof OfficeParseError) throw error;
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      throw new OfficeParseError(
        `PPTX parsing failed: ${errorMessage}`,
        "PARSE_FAILED",
      );
    }
  }

  /**
   * Parse slide XML to extract content
   */
  private parseSlideXml(xml: string, slideNumber: number): Partial<Slide> {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, "application/xml");

    const text = this.extractTextFromXml(xml);
    const title = this.extractSlideTitle(doc);
    const shapes = this.extractShapes(doc);

    return {
      slideNumber,
      title,
      text,
      shapes,
      images: [],
    };
  }

  /**
   * Extract all text from XML
   */
  private extractTextFromXml(xml: string): string {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, "application/xml");
    const textElements = doc.getElementsByTagName("a:t");
    const texts: string[] = [];

    for (let i = 0; i < textElements.length; i++) {
      const text = textElements[i].textContent;
      if (text) {
        texts.push(text);
      }
    }

    return texts.join(" ").trim();
  }

  /**
   * Extract slide title from document
   */
  private extractSlideTitle(doc: any): string | undefined {
    // Look for title placeholder
    const shapes = doc.getElementsByTagName("p:sp");

    for (let i = 0; i < shapes.length; i++) {
      const shape = shapes[i];
      const nvSpPr = shape.getElementsByTagName("p:nvSpPr")[0];

      if (nvSpPr) {
        const nvPr = nvSpPr.getElementsByTagName("p:nvPr")[0];
        if (nvPr) {
          const ph = nvPr.getElementsByTagName("p:ph")[0];
          if (ph && ph.getAttribute("type") === "title") {
            const textElements = shape.getElementsByTagName("a:t");
            const texts: string[] = [];

            for (let j = 0; j < textElements.length; j++) {
              const text = textElements[j].textContent;
              if (text) texts.push(text);
            }

            return texts.join(" ").trim() || undefined;
          }
        }
      }
    }

    return undefined;
  }

  /**
   * Extract shapes from slide
   */
  private extractShapes(doc: any): Slide["shapes"] {
    const shapes: Slide["shapes"] = [];
    const spElements = doc.getElementsByTagName("p:sp");

    for (let i = 0; i < spElements.length; i++) {
      const sp = spElements[i];
      const textElements = sp.getElementsByTagName("a:t");
      const texts: string[] = [];

      for (let j = 0; j < textElements.length; j++) {
        const text = textElements[j].textContent;
        if (text) texts.push(text);
      }

      shapes.push({
        type: "shape",
        text: texts.join(" ").trim() || undefined,
      });
    }

    return shapes;
  }

  /**
   * Extract images from a slide
   */
  private async extractSlideImages(
    zip: JSZip,
    _slideNum: number,
    options: OfficeParseOptions,
  ): Promise<EmbeddedImage[]> {
    const images: EmbeddedImage[] = [];

    // Find media files
    const mediaFiles = Object.keys(zip.files).filter((name) =>
      name.startsWith("ppt/media/"),
    );

    for (const mediaPath of mediaFiles) {
      const file = zip.file(mediaPath);
      if (!file) continue;

      const filename = path.basename(mediaPath);
      const ext = path.extname(filename).toLowerCase();
      const contentTypeMap: Record<string, string> = {
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".gif": "image/gif",
        ".bmp": "image/bmp",
        ".tiff": "image/tiff",
        ".wmf": "image/x-wmf",
        ".emf": "image/x-emf",
      };

      const contentType = contentTypeMap[ext] || "application/octet-stream";
      const data = await file.async("nodebuffer");

      const image: EmbeddedImage = {
        id: mediaPath,
        filename,
        contentType,
        size: data.length,
      };

      if (options.includeImageData) {
        image.data = data;
      }

      images.push(EmbeddedImageSchema.parse(image));
    }

    return images;
  }

  /**
   * Extract PPTX metadata
   */
  private async extractPptxMetadata(zip: JSZip): Promise<OfficeMetadata> {
    try {
      const coreXml = await zip.file("docProps/core.xml")?.async("text");

      if (!coreXml) {
        return {};
      }

      const parser = new DOMParser();
      const doc = parser.parseFromString(coreXml, "application/xml");

      const getElementText = (tagName: string): string | undefined => {
        const elements = doc.getElementsByTagName(tagName);
        return elements.length > 0
          ? elements[0].textContent || undefined
          : undefined;
      };

      return OfficeMetadataSchema.parse({
        title: getElementText("dc:title"),
        creator: getElementText("dc:creator"),
        author: getElementText("dc:creator"),
        subject: getElementText("dc:subject"),
        description: getElementText("dc:description"),
        keywords: getElementText("cp:keywords")
          ?.split(",")
          .map((k) => k.trim()),
        category: getElementText("cp:category"),
        lastModifiedBy: getElementText("cp:lastModifiedBy"),
        created: getElementText("dcterms:created"),
        modified: getElementText("dcterms:modified"),
        revision: getElementText("cp:revision")
          ? parseInt(getElementText("cp:revision")!)
          : undefined,
      });
    } catch {
      return {};
    }
  }

  /**
   * Extract text only (simplified interface)
   */
  async extractText(
    input: Buffer | string,
    documentType?: OfficeDocumentType,
  ): Promise<string> {
    if (typeof input === "string") {
      const result = await this.parseFile(input);
      return result.text;
    }

    if (!documentType) {
      throw new OfficeParseError(
        "Document type required for buffer input",
        "MISSING_DOCUMENT_TYPE",
      );
    }

    const result = await this.parseBuffer(input, documentType);
    return result.text;
  }
}

/**
 * Export singleton instance
 */
export const officeParser = new OfficeParser();
