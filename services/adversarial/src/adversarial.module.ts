import { Module } from "@nestjs/common";
import { AdversarialController } from "./controllers/adversarial.controller";
import { AdversarialService } from "./services/adversarial.service";
import { DialogueEngine } from "./engines/dialogue.engine";

/**
 * AdversarialModule provides the complete adversarial reasoning system
 *
 * Features:
 * - Multi-mode argument analysis (Steelman, Devil's Advocate, Socratic, Assessment)
 * - Persistent dialogue sessions with turn management
 * - Confidence tracking and reasoning chains
 * - Z.ai GLM 4.7 integration for AI completions
 *
 * Endpoints:
 * - POST /adversarial/challenge - Initiate new dialogue
 * - POST /adversarial/dialogue/:id/continue - Continue dialogue
 * - POST /adversarial/dialogue/:id/assess - Request assessment
 * - POST /adversarial/analyze - Single-turn analysis
 * - POST /adversarial/steelman - Quick steelman
 * - POST /adversarial/challenge-quick - Quick devil's advocate
 * - POST /adversarial/question - Socratic questions
 * - GET /adversarial/sessions - List sessions
 * - GET /adversarial/sessions/:id - Get session
 * - PUT /adversarial/sessions/:id/pause - Pause session
 * - PUT /adversarial/sessions/:id/resume - Resume session
 * - DELETE /adversarial/sessions/:id - Abandon session
 * - GET /adversarial/modes - List available modes
 * - GET /adversarial/health - Health check
 */
@Module({
  controllers: [AdversarialController],
  providers: [DialogueEngine, AdversarialService],
  exports: [AdversarialService, DialogueEngine],
})
export class AdversarialModule {}
