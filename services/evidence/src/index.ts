/**
 * @vero/evidence-service
 *
 * Evidence management service for VERO investigation platform.
 *
 * Provides:
 * - Evidence ingestion and storage
 * - Chain of custody tracking
 * - Hash verification and integrity
 * - Entity linking across evidence items
 * - Credibility scoring
 */

// Services
export * from "./services/index";

// DTOs
export * from "./dto/create-evidence.dto";
export * from "./dto/update-evidence.dto";
export * from "./dto/evidence-filter.dto";
export * from "./dto/chain-of-custody.dto";

// Entities
export * from "./entities/evidence.entity";

// Repositories
export * from "./repositories/evidence.repository";
