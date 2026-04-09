/**
 * Document Intelligence Processors - Barrel Export
 *
 * Unified export for all document processing capabilities:
 * - OCR (Optical Character Recognition)
 * - Document Parsers (PDF, Office documents)
 * - Document Analyzers (Classification, Content extraction)
 * - Entity Extractors (NER, Relations, Sentiment)
 */

// OCR Processors (Tesseract)
export * from "./ocr";

// Document Parsers (PDF, Office)
export * from "./parsers";

// Document Analyzers (Classification, Content)
export * from "./analyzers";

// Entity Extractors (NER, Relations, Sentiment)
export * from "./extractors";

/**
 * Document Processing Pipeline
 *
 * Utility class for orchestrating document processing workflows.
 */
export class DocumentProcessingPipeline {
  private ocrProcessor: import("./ocr").TesseractProcessor | null = null;
  private pdfParser: import("./parsers").PDFParser | null = null;
  private officeParser: import("./parsers").OfficeParser | null = null;
  private typeAnalyzer: import("./analyzers").DocumentTypeAnalyzer | null =
    null;
  private contentAnalyzer: import("./analyzers").ContentAnalyzer | null = null;

  /**
   * Initialize processors lazily
   */
  private async getOCRProcessor(): Promise<import("./ocr").TesseractProcessor> {
    if (!this.ocrProcessor) {
      const { TesseractProcessor } = await import("./ocr");
      this.ocrProcessor = new TesseractProcessor();
    }
    return this.ocrProcessor;
  }

  private async getPDFParser(): Promise<import("./parsers").PDFParser> {
    if (!this.pdfParser) {
      const { PDFParser } = await import("./parsers");
      this.pdfParser = new PDFParser();
    }
    return this.pdfParser;
  }

  private async getOfficeParser(): Promise<import("./parsers").OfficeParser> {
    if (!this.officeParser) {
      const { OfficeParser } = await import("./parsers");
      this.officeParser = new OfficeParser();
    }
    return this.officeParser;
  }

  private async getTypeAnalyzer(): Promise<
    import("./analyzers").DocumentTypeAnalyzer
  > {
    if (!this.typeAnalyzer) {
      const { DocumentTypeAnalyzer } = await import("./analyzers");
      this.typeAnalyzer = new DocumentTypeAnalyzer();
    }
    return this.typeAnalyzer;
  }

  private async getContentAnalyzer(): Promise<
    import("./analyzers").ContentAnalyzer
  > {
    if (!this.contentAnalyzer) {
      const { ContentAnalyzer } = await import("./analyzers");
      this.contentAnalyzer = new ContentAnalyzer();
    }
    return this.contentAnalyzer;
  }

  /**
   * Process a document through the full pipeline
   */
  async processDocument(
    input: Buffer,
    mimeType: string,
    options?: {
      enableOCR?: boolean;
      classifyDocument?: boolean;
      analyzeContent?: boolean;
    },
  ): Promise<{
    text: string;
    classification?: import("./analyzers").DocumentClassification;
    analysis?: import("./analyzers").ContentAnalysisResult;
    metadata?: Record<string, unknown>;
  }> {
    const opts = {
      enableOCR: true,
      classifyDocument: true,
      analyzeContent: true,
      ...options,
    };

    let text = "";
    let metadata: Record<string, unknown> = {};

    // Extract text based on document type
    if (mimeType === "application/pdf") {
      const parser = await this.getPDFParser();
      const result = await parser.parseBuffer(input, {
        enableOCR: opts.enableOCR,
      });
      text = result.text;
      metadata = { ...result.metadata, pageCount: result.pageCount };
    } else if (
      mimeType.includes("wordprocessingml") ||
      mimeType.includes("msword")
    ) {
      const parser = await this.getOfficeParser();
      const { OfficeDocumentType } = await import("./parsers");
      const result = await parser.parseBuffer(input, OfficeDocumentType.DOCX);
      text = result.text;
      if (result.documentType === "DOCX") {
        metadata = { ...result.metadata, wordCount: result.wordCount };
      }
    } else if (
      mimeType.includes("spreadsheetml") ||
      mimeType.includes("ms-excel")
    ) {
      const parser = await this.getOfficeParser();
      const { OfficeDocumentType } = await import("./parsers");
      const result = await parser.parseBuffer(input, OfficeDocumentType.XLSX);
      text = result.text;
      if (result.documentType === "XLSX") {
        metadata = { ...result.metadata, sheetCount: result.sheetCount };
      }
    } else if (mimeType.includes("presentationml")) {
      const parser = await this.getOfficeParser();
      const { OfficeDocumentType } = await import("./parsers");
      const result = await parser.parseBuffer(input, OfficeDocumentType.PPTX);
      text = result.text;
      if (result.documentType === "PPTX") {
        metadata = { ...result.metadata, slideCount: result.slideCount };
      }
    } else if (mimeType.startsWith("image/")) {
      const processor = await this.getOCRProcessor();
      const result = await processor.processBuffer(input, mimeType);
      text = result.text;
      metadata = { confidence: result.confidence };
    } else {
      throw new Error(`Unsupported MIME type: ${mimeType}`);
    }

    const response: {
      text: string;
      classification?: import("./analyzers").DocumentClassification;
      analysis?: import("./analyzers").ContentAnalysisResult;
      metadata?: Record<string, unknown>;
    } = { text, metadata };

    // Classify document
    if (opts.classifyDocument && text.length > 0) {
      const analyzer = await this.getTypeAnalyzer();
      response.classification = await analyzer.classify(text);
    }

    // Analyze content
    if (opts.analyzeContent && text.length > 0) {
      const analyzer = await this.getContentAnalyzer();
      response.analysis = await analyzer.analyze(text);
    }

    return response;
  }

  /**
   * Release resources
   */
  async terminate(): Promise<void> {
    if (this.ocrProcessor) {
      await this.ocrProcessor.terminate();
    }
    if (this.pdfParser) {
      await this.pdfParser.terminate();
    }
  }
}
