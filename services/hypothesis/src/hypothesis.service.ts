import { Injectable, NotFoundException } from "@nestjs/common";
import { v4 as uuidv4 } from "uuid";

export interface Hypothesis {
  id: string;
  statement: string;
  confidence: number; // 0-100
  createdAt: Date;
  updatedAt: Date;
  metadata?: Record<string, unknown>;
}

export interface CreateHypothesisDto {
  statement: string;
  confidence: number;
  metadata?: Record<string, unknown>;
}

export interface UpdateHypothesisDto {
  statement?: string;
  confidence?: number;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class HypothesisService {
  private readonly hypotheses: Map<string, Hypothesis> = new Map();

  /**
   * Retrieve all hypotheses from in-memory storage
   */
  findAll(): Hypothesis[] {
    return Array.from(this.hypotheses.values());
  }

  /**
   * Retrieve a single hypothesis by ID
   */
  findOne(id: string): Hypothesis {
    const hypothesis = this.hypotheses.get(id);
    if (!hypothesis) {
      throw new NotFoundException(`Hypothesis with ID "${id}" not found`);
    }
    return hypothesis;
  }

  /**
   * Create a new hypothesis with confidence score validation
   */
  create(createDto: CreateHypothesisDto): Hypothesis {
    const confidence = this.validateConfidence(createDto.confidence);

    const hypothesis: Hypothesis = {
      id: uuidv4(),
      statement: createDto.statement,
      confidence,
      createdAt: new Date(),
      updatedAt: new Date(),
      metadata: createDto.metadata || {},
    };

    this.hypotheses.set(hypothesis.id, hypothesis);
    return hypothesis;
  }

  /**
   * Update an existing hypothesis
   */
  update(id: string, updateDto: UpdateHypothesisDto): Hypothesis {
    const existing = this.findOne(id);

    const updated: Hypothesis = {
      ...existing,
      ...(updateDto.statement !== undefined && {
        statement: updateDto.statement,
      }),
      ...(updateDto.confidence !== undefined && {
        confidence: this.validateConfidence(updateDto.confidence),
      }),
      ...(updateDto.metadata !== undefined && {
        metadata: { ...existing.metadata, ...updateDto.metadata },
      }),
      updatedAt: new Date(),
    };

    this.hypotheses.set(id, updated);
    return updated;
  }

  /**
   * Remove a hypothesis from storage
   */
  remove(id: string): void {
    const exists = this.hypotheses.has(id);
    if (!exists) {
      throw new NotFoundException(`Hypothesis with ID "${id}" not found`);
    }
    this.hypotheses.delete(id);
  }

  /**
   * Validate confidence score is within bounds (0-100)
   */
  private validateConfidence(confidence: number): number {
    if (confidence < 0 || confidence > 100) {
      throw new Error("Confidence score must be between 0 and 100");
    }
    return Math.round(confidence * 100) / 100; // Round to 2 decimal places
  }

  /**
   * Get count of hypotheses in storage
   */
  count(): number {
    return this.hypotheses.size;
  }

  /**
   * Clear all hypotheses (useful for testing)
   */
  clear(): void {
    this.hypotheses.clear();
  }
}
