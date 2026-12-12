import sql, { type ConnectionPool } from 'mssql';
import type { SqlInputParam } from '../types/apm.js';
export interface DbHealthResult {
    connected: boolean;
    mode?: 'windows-integrated' | 'sql-auth';
    error?: string;
}
export declare function getPool(): Promise<ConnectionPool>;
export declare function executeQuery<T extends Record<string, unknown> = Record<string, unknown>>(queryText: string, inputs?: SqlInputParam[]): Promise<T[]>;
export declare function checkConnection(): Promise<DbHealthResult>;
export { sql };
