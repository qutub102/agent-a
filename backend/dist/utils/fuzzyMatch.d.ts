/**
 * Normalizes a string to lowercase alphanumeric only (strips spaces & punctuation).
 */
export declare function normalizeCompact(str: unknown): string;
/**
 * Splits text on whitespace, punctuation, and camelCase/digit boundaries
 * so "PeopleHub HRMS" -> ["people", "hub", "hrms"] and "Customer360" -> ["customer", "360"].
 */
export declare function tokenizeAppName(str: unknown): string[];
export declare function levenshteinDistance(a: string, b: string): number;
/**
 * Computes a similarity score in [0, 1] between a user's query and a candidate app name.
 */
export declare function scoreApplicationName(query: unknown, candidateName: unknown): number;
export interface FuzzyMatchOptions<T> {
    threshold?: number;
    limit?: number;
    nameAccessor?: (item: T) => unknown;
}
export interface FuzzyMatchResult<T> {
    item: T;
    score: number;
}
/**
 * Ranks candidate records by fuzzy similarity against `query`.
 */
export declare function findBestApplicationMatches<T extends {
    application_name?: unknown;
}>(query: string, candidates: T[], { threshold, limit, nameAccessor, }?: FuzzyMatchOptions<T>): FuzzyMatchResult<T>[];
