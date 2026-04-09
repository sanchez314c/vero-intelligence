/**
 * Entity Extraction Processors - Barrel Export
 *
 * Exports all extraction processors for named entity recognition,
 * relationship extraction, and sentiment analysis.
 */

// NER Extractor
export {
  NerExtractor,
  nerExtractor,
  NerExtractorError,
  EntityType,
  EntityTypeSchema,
  ExtractedEntitySchema,
  NerExtractionResultSchema,
  NerConfigSchema,
  type ExtractedEntity,
  type NerExtractionResult,
  type NerConfig,
} from "./ner.extractor";

// Relation Extractor
export {
  RelationExtractor,
  relationExtractor,
  RelationExtractorError,
  RelationType,
  RelationTypeSchema,
  ExtractedRelationSchema,
  RelationExtractionResultSchema,
  RelationConfigSchema,
  type ExtractedRelation,
  type RelationExtractionResult,
  type RelationConfig,
} from "./relation.extractor";

// Sentiment Extractor
export {
  SentimentExtractor,
  sentimentExtractor,
  SentimentExtractorError,
  Sentiment,
  SentimentSchema,
  AspectSentimentSchema,
  EmotionSchema,
  SentimentExtractionResultSchema,
  SentimentConfigSchema,
  type AspectSentiment,
  type Emotion,
  type SentimentExtractionResult,
  type SentimentConfig,
} from "./sentiment.extractor";
