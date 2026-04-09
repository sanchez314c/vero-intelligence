import { Module } from "@nestjs/common";
import { EvidenceController } from "./evidence.controller";
import { EvidenceService } from "./evidence.service";

/**
 * Evidence Module
 *
 * NestJS module for evidence management operations.
 * Handles file uploads, metadata storage, and evidence retrieval.
 */
@Module({
  imports: [],
  controllers: [EvidenceController],
  providers: [EvidenceService],
  exports: [EvidenceService],
})
export class EvidenceModule {}
