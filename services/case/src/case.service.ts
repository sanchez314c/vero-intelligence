import { Injectable } from "@nestjs/common";
import {
  Case,
  CreateCaseDto,
  UpdateCaseDto,
  CaseStatus,
  CasePriority,
} from "./case.types";
import { v4 as uuidv4 } from "uuid";

@Injectable()
export class CaseService {
  private cases: Map<string, Case> = new Map();

  findAll(): Case[] {
    return Array.from(this.cases.values());
  }

  findOne(id: string): Case | undefined {
    return this.cases.get(id);
  }

  create(createCaseDto: CreateCaseDto): Case {
    const now = new Date().toISOString();
    const newCase: Case = {
      id: uuidv4(),
      title: createCaseDto.title,
      description: createCaseDto.description || "",
      status: createCaseDto.status || CaseStatus.OPEN,
      priority: createCaseDto.priority || CasePriority.MEDIUM,
      assignedTo: createCaseDto.assignedTo || null,
      tags: createCaseDto.tags || [],
      metadata: createCaseDto.metadata || {},
      createdAt: now,
      updatedAt: now,
    };

    this.cases.set(newCase.id, newCase);
    return newCase;
  }

  update(id: string, updateCaseDto: UpdateCaseDto): Case | undefined {
    const existingCase = this.cases.get(id);
    if (!existingCase) {
      return undefined;
    }

    const updatedCase: Case = {
      ...existingCase,
      ...updateCaseDto,
      id: existingCase.id,
      createdAt: existingCase.createdAt,
      updatedAt: new Date().toISOString(),
    };

    this.cases.set(id, updatedCase);
    return updatedCase;
  }

  remove(id: string): boolean {
    return this.cases.delete(id);
  }

  findByStatus(status: CaseStatus): Case[] {
    return Array.from(this.cases.values()).filter((c) => c.status === status);
  }

  findByAssignee(assignedTo: string): Case[] {
    return Array.from(this.cases.values()).filter(
      (c) => c.assignedTo === assignedTo,
    );
  }

  count(): number {
    return this.cases.size;
  }
}
