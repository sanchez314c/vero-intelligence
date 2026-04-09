/**
 * Document Parsers - Barrel Export
 *
 * Parsers for extracting content from various document formats.
 */

export {
  PDFParser,
  pdfParser,
  PDFParseError,
  type PDFMetadata,
  PDFMetadataSchema,
  type PDFPage,
  PDFPageSchema,
  type PDFImage,
  PDFImageSchema,
  type PDFParseOptions,
  PDFParseOptionsSchema,
  type PDFParseResult,
  PDFParseResultSchema,
} from "./pdf.parser";

export {
  OfficeParser,
  officeParser,
  OfficeParseError,
  OfficeDocumentType,
  SUPPORTED_OFFICE_FORMATS,
  type SupportedOfficeFormat,
  type OfficeMetadata,
  OfficeMetadataSchema,
  type EmbeddedImage,
  EmbeddedImageSchema,
  type DOCXResult,
  DOCXResultSchema,
  type SpreadsheetCell,
  SpreadsheetCellSchema,
  type SpreadsheetSheet,
  SpreadsheetSheetSchema,
  type XLSXResult,
  XLSXResultSchema,
  type Slide,
  SlideSchema,
  type PPTXResult,
  PPTXResultSchema,
  type OfficeParseResult,
  type OfficeParseOptions,
  OfficeParseOptionsSchema,
} from "./office.parser";
