import type { RoleName, SqlInputParam } from '../types/apm.js';
export declare class SqlValidationError extends Error {
    constructor(message: string);
}
export declare class RoleAccessError extends Error {
    constructor(message: string);
}
export type SqlTokenType = 'ws' | 'string' | 'ident' | 'word' | 'number' | 'punct';
export interface SqlToken {
    type: SqlTokenType;
    value: string;
    ident?: string;
    upper?: string;
    start: number;
    end: number;
}
export interface GuardedSqlResult {
    sql: string;
    params: SqlInputParam[];
    referencedTables: string[];
}
/**
 * Lightweight SQL lexer that preserves exact slices for safe rewriting
 * while distinguishing strings, comments, identifiers, and punctuation.
 */
export declare function tokenizeSql(input: string): SqlToken[];
export interface ValidateSqlOptions {
    allowDrafts?: boolean;
}
/**
 * Validates that the SQL is a single read-only SELECT/WITH statement,
 * enforces role-based table permissions, and injects deterministic row-level
 * ownership & Submitted-status scoping.
 */
export declare function validateAndScopeSql(rawSql: string, role: RoleName, userEmail: string, { allowDrafts }?: ValidateSqlOptions): GuardedSqlResult;
