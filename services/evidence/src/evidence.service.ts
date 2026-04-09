import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";

/**
 * Evidence item type enumeration
 */
export enum EvidenceType {
  DOCUMENT = "document",
  IMAGE = "image",
  VIDEO = "video",
  AUDIO = "audio",
  DATA = "data",
  OTHER = "other",
}

/**
 * Evidence status enumeration
 */
export enum EvidenceStatus {
  PENDING = "pending",
  PROCESSED = "processed",
  VERIFIED = "verified",
  REJECTED = "rejected",
}

/**
 * Evidence entity interface
 */
export interface Evidence {
  id: string;
  name: string;
  description: string;
  type: EvidenceType;
  status: EvidenceStatus;
  fileName: string;
  fileSize: number;
  mimeType: string;
  hash: string;
  metadata: Record<string, unknown>;
  tags: string[];
  caseId?: string;
  uploadedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * DTO for creating new evidence
 */
export interface CreateEvidenceDto {
  name: string;
  description?: string;
  type?: EvidenceType;
  fileName: string;
  fileSize: number;
  mimeType: string;
  metadata?: Record<string, unknown>;
  tags?: string[];
  caseId?: string;
  uploadedBy: string;
}

/**
 * DTO for updating evidence
 */
export interface UpdateEvidenceDto {
  name?: string;
  description?: string;
  status?: EvidenceStatus;
  metadata?: Record<string, unknown>;
  tags?: string[];
  caseId?: string;
}

/**
 * Evidence Service
 *
 * Provides in-memory storage and CRUD operations for evidence management.
 * In production, this would integrate with a database and file storage system.
 */
@Injectable()
export class EvidenceService {
  private readonly evidenceStore: Map<string, Evidence> = new Map();
  private idCounter = 1;

  constructor() {
    // Initialize with sample evidence for development
    this.seedSampleData();
  }

  /**
   * Generate a unique evidence ID
   */
  private generateId(): string {
    return `EVD-${Date.now()}-${this.idCounter++}`;
  }

  /**
   * Generate a simulated file hash
   */
  private generateHash(fileName: string, fileSize: number): string {
    const input = `${fileName}:${fileSize}:${Date.now()}`;
    let hash = 0;
    for (let i = 0; i < input.length; i++) {
      const char = input.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return `sha256:${Math.abs(hash).toString(16).padStart(16, "0")}`;
  }

  /**
   * Seed sample data for development
   */
  private seedSampleData(): void {
    const sampleEvidence: CreateEvidenceDto[] = [
      {
        name: "Network Traffic Capture",
        description: "PCAP file from suspected intrusion event",
        type: EvidenceType.DATA,
        fileName: "network_capture_20240115.pcap",
        fileSize: 1048576,
        mimeType: "application/vnd.tcpdump.pcap",
        tags: ["network", "intrusion", "pcap"],
        caseId: "CASE-001",
        uploadedBy: "analyst@vero.intel",
      },
      {
        name: "Malware Sample",
        description: "Suspected ransomware executable",
        type: EvidenceType.DATA,
        fileName: "suspicious_binary.exe",
        fileSize: 524288,
        mimeType: "application/x-msdownload",
        tags: ["malware", "ransomware", "executable"],
        caseId: "CASE-001",
        uploadedBy: "analyst@vero.intel",
      },
      {
        name: "System Logs",
        description: "Windows Event Logs from compromised host",
        type: EvidenceType.DOCUMENT,
        fileName: "system_events.evtx",
        fileSize: 2097152,
        mimeType: "application/octet-stream",
        tags: ["logs", "windows", "forensics"],
        caseId: "CASE-002",
        uploadedBy: "forensics@vero.intel",
      },
    ];

    sampleEvidence.forEach((dto) => this.create(dto));
  }

  /**
   * Create new evidence entry
   */
  create(dto: CreateEvidenceDto): Evidence {
    if (!dto.name || !dto.fileName || !dto.uploadedBy) {
      throw new BadRequestException(
        "Missing required fields: name, fileName, uploadedBy",
      );
    }

    const id = this.generateId();
    const now = new Date();

    const evidence: Evidence = {
      id,
      name: dto.name,
      description: dto.description || "",
      type: dto.type || EvidenceType.OTHER,
      status: EvidenceStatus.PENDING,
      fileName: dto.fileName,
      fileSize: dto.fileSize || 0,
      mimeType: dto.mimeType || "application/octet-stream",
      hash: this.generateHash(dto.fileName, dto.fileSize),
      metadata: dto.metadata || {},
      tags: dto.tags || [],
      caseId: dto.caseId,
      uploadedBy: dto.uploadedBy,
      createdAt: now,
      updatedAt: now,
    };

    this.evidenceStore.set(id, evidence);
    return evidence;
  }

  /**
   * Retrieve all evidence entries
   */
  findAll(): Evidence[] {
    return Array.from(this.evidenceStore.values());
  }

  /**
   * Retrieve evidence by ID
   */
  findById(id: string): Evidence {
    const evidence = this.evidenceStore.get(id);
    if (!evidence) {
      throw new NotFoundException(`Evidence with ID '${id}' not found`);
    }
    return evidence;
  }

  /**
   * Update evidence entry
   */
  update(id: string, dto: UpdateEvidenceDto): Evidence {
    const evidence = this.findById(id);

    const updated: Evidence = {
      ...evidence,
      name: dto.name ?? evidence.name,
      description: dto.description ?? evidence.description,
      status: dto.status ?? evidence.status,
      metadata: dto.metadata
        ? { ...evidence.metadata, ...dto.metadata }
        : evidence.metadata,
      tags: dto.tags ?? evidence.tags,
      caseId: dto.caseId ?? evidence.caseId,
      updatedAt: new Date(),
    };

    this.evidenceStore.set(id, updated);
    return updated;
  }

  /**
   * Delete evidence entry
   */
  delete(id: string): { deleted: boolean; id: string } {
    const exists = this.evidenceStore.has(id);
    if (!exists) {
      throw new NotFoundException(`Evidence with ID '${id}' not found`);
    }

    this.evidenceStore.delete(id);
    return { deleted: true, id };
  }

  /**
   * Search evidence by criteria
   */
  search(criteria: {
    type?: EvidenceType;
    status?: EvidenceStatus;
    caseId?: string;
    tags?: string[];
  }): Evidence[] {
    let results = this.findAll();

    if (criteria.type) {
      results = results.filter((e) => e.type === criteria.type);
    }

    if (criteria.status) {
      results = results.filter((e) => e.status === criteria.status);
    }

    if (criteria.caseId) {
      results = results.filter((e) => e.caseId === criteria.caseId);
    }

    if (criteria.tags && criteria.tags.length > 0) {
      results = results.filter((e) =>
        criteria.tags!.some((tag) => e.tags.includes(tag)),
      );
    }

    return results;
  }

  /**
   * Get evidence statistics
   */
  getStatistics(): {
    total: number;
    byType: Record<string, number>;
    byStatus: Record<string, number>;
  } {
    const all = this.findAll();

    const byType: Record<string, number> = {};
    const byStatus: Record<string, number> = {};

    all.forEach((evidence) => {
      byType[evidence.type] = (byType[evidence.type] || 0) + 1;
      byStatus[evidence.status] = (byStatus[evidence.status] || 0) + 1;
    });

    return {
      total: all.length,
      byType,
      byStatus,
    };
  }
}
