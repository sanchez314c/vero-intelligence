import { Module } from "@nestjs/common";
import {
  HypothesisController,
  HealthController,
} from "./hypothesis.controller";
import { HypothesisService } from "./hypothesis.service";

/**
 * HypothesisModule
 *
 * NestJS module for hypothesis management within the Vero Intelligence system.
 * Provides CRUD operations for hypotheses with confidence score tracking.
 *
 * Features:
 * - In-memory hypothesis storage
 * - Confidence score validation (0-100)
 * - Full CRUD REST API
 * - Health check endpoint
 *
 * Endpoints:
 * - GET    /hypotheses      - List all hypotheses
 * - GET    /hypotheses/:id  - Get hypothesis by ID
 * - POST   /hypotheses      - Create new hypothesis
 * - PATCH  /hypotheses/:id  - Update hypothesis
 * - DELETE /hypotheses/:id  - Delete hypothesis
 * - GET    /health          - Health check
 */
@Module({
  controllers: [HypothesisController, HealthController],
  providers: [HypothesisService],
  exports: [HypothesisService],
})
export class HypothesisModule {}
