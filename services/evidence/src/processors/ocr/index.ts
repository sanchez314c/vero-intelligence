/**
 * OCR Processors - Barrel Export
 *
 * Optical Character Recognition processors for text extraction from images.
 */

export {
  TesseractProcessor,
  tesseractProcessor,
  OCRProcessingError,
  SUPPORTED_OCR_FORMATS,
  type SupportedOCRFormat,
  type BoundingBox,
  BoundingBoxSchema,
  type TextBlock,
  TextBlockSchema,
  type WordResult,
  WordResultSchema,
  type LineResult,
  LineResultSchema,
  type ParagraphResult,
  ParagraphResultSchema,
  type OCROptions,
  OCROptionsSchema,
  type OCRResult,
  OCRResultSchema,
} from "./tesseract.processor";
