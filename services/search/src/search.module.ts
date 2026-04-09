import { Module } from "@nestjs/common";
import { SearchController } from "./search.controller";
import { SearchService } from "./search.service";

/**
 * SearchModule - Core search functionality module
 * Provides document indexing, full-text search, and autocomplete capabilities
 */
@Module({
  imports: [],
  controllers: [SearchController],
  providers: [SearchService],
  exports: [SearchService],
})
export class SearchModule {}
