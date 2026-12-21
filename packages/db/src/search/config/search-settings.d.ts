/**
 * @fileoverview Search configuration for MiniSearch indexes
 * @module @vero/db/search/config
 */
import { z } from "zod";
export declare const EVIDENCE_BOOSTS: {
    readonly title: 2;
    readonly description: 1.5;
    readonly extractedText: 1;
    readonly type: 0.5;
};
export declare const ENTITY_BOOSTS: {
    readonly name: 2.5;
    readonly aliases: 2;
    readonly description: 1;
    readonly type: 0.5;
};
export declare const CASE_BOOSTS: {
    readonly title: 2;
    readonly description: 1.5;
    readonly tags: 1.2;
    readonly status: 0.3;
};
export declare const FUZZY_SETTINGS: {
    /** Fuzzy matching threshold (0 = exact, 1 = very fuzzy) */
    readonly threshold: 0.2;
    /** Minimum term length to apply fuzzy matching */
    readonly minLength: 3;
    /** Maximum edit distance for fuzzy matching */
    readonly maxEdits: 2;
};
export declare const PREFIX_SETTINGS: {
    /** Enable prefix search */
    readonly enabled: true;
    /** Minimum term length for prefix search */
    readonly minLength: 2;
};
/**
 * Common stopwords to ignore during indexing and search
 * These words are too common to provide meaningful search discrimination
 */
export declare const STOPWORDS: Set<string>;
/**
 * Synonym mappings for search expansion
 * Key is the normalized form, values are synonyms
 */
export declare const SYNONYMS: Record<string, string[]>;
/**
 * Reverse synonym lookup - maps any synonym to its canonical form
 */
export declare const SYNONYM_REVERSE_MAP: Map<string, string>;
export declare const PAGINATION_DEFAULTS: {
    readonly page: 1;
    readonly limit: 20;
    readonly maxLimit: 100;
};
export declare const SearchOptionsSchema: z.ZodObject<{
    query: z.ZodString;
    fields: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    boost: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodNumber>>;
    fuzzy: z.ZodOptional<z.ZodUnion<[z.ZodBoolean, z.ZodNumber]>>;
    prefix: z.ZodOptional<z.ZodBoolean>;
    combineWith: z.ZodOptional<z.ZodEnum<["AND", "OR"]>>;
    filter: z.ZodOptional<z.ZodFunction<z.ZodTuple<[z.ZodAny], z.ZodUnknown>, z.ZodBoolean>>;
    page: z.ZodOptional<z.ZodNumber>;
    limit: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    query: string;
    prefix?: boolean | undefined;
    filter?: ((args_0: any, ...args: unknown[]) => boolean) | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    fuzzy?: number | boolean | undefined;
    fields?: string[] | undefined;
    boost?: Record<string, number> | undefined;
    combineWith?: "AND" | "OR" | undefined;
}, {
    query: string;
    prefix?: boolean | undefined;
    filter?: ((args_0: any, ...args: unknown[]) => boolean) | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    fuzzy?: number | boolean | undefined;
    fields?: string[] | undefined;
    boost?: Record<string, number> | undefined;
    combineWith?: "AND" | "OR" | undefined;
}>;
export type SearchOptions = z.infer<typeof SearchOptionsSchema>;
export interface IndexConfig {
    fields: string[];
    storeFields: string[];
    idField: string;
    boostConfig: Record<string, number>;
    searchOptions: {
        boost: Record<string, number>;
        fuzzy: number;
        prefix: boolean;
    };
}
export declare const EVIDENCE_INDEX_CONFIG: IndexConfig;
export declare const ENTITY_INDEX_CONFIG: IndexConfig;
export declare const CASE_INDEX_CONFIG: IndexConfig;
export declare const TEXT_PROCESSING: {
    /** Minimum word length to index */
    readonly minWordLength: 2;
    /** Maximum word length to index */
    readonly maxWordLength: 50;
    /** Whether to lowercase all terms */
    readonly lowercase: true;
    /** Whether to remove diacritics/accents */
    readonly removeDiacritics: true;
};
/**
 * Custom tokenizer that respects stopwords and text processing settings
 */
export declare function tokenize(text: string): string[];
/**
 * Expand a search term with synonyms
 */
export declare function expandWithSynonyms(term: string): string[];
//# sourceMappingURL=search-settings.d.ts.map