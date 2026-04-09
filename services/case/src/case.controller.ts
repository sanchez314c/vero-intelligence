import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  NotFoundException,
} from "@nestjs/common";
import { CaseService } from "./case.service";
import { Case, CreateCaseDto, UpdateCaseDto } from "./case.types";

@Controller("cases")
export class CaseController {
  constructor(private readonly caseService: CaseService) {}

  @Get("health")
  healthCheck(): { status: string; service: string; timestamp: string } {
    return {
      status: "healthy",
      service: "case-service",
      timestamp: new Date().toISOString(),
    };
  }

  @Get()
  findAll(): Case[] {
    return this.caseService.findAll();
  }

  @Get(":id")
  findOne(@Param("id") id: string): Case {
    const caseEntity = this.caseService.findOne(id);
    if (!caseEntity) {
      throw new NotFoundException(`Case with ID "${id}" not found`);
    }
    return caseEntity;
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createCaseDto: CreateCaseDto): Case {
    return this.caseService.create(createCaseDto);
  }

  @Patch(":id")
  update(@Param("id") id: string, @Body() updateCaseDto: UpdateCaseDto): Case {
    const updatedCase = this.caseService.update(id, updateCaseDto);
    if (!updatedCase) {
      throw new NotFoundException(`Case with ID "${id}" not found`);
    }
    return updatedCase;
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param("id") id: string): void {
    const deleted = this.caseService.remove(id);
    if (!deleted) {
      throw new NotFoundException(`Case with ID "${id}" not found`);
    }
  }
}
