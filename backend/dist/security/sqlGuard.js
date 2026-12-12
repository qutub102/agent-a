import { ROLE_ALLOWED_TABLES, ROLES, TABLE_SCHEMAS } from '../config/schemaMetadata.js';
export class SqlValidationError extends Error {
    constructor(message) {
        super(message);
        this.name = 'SqlValidationError';
    }
}
export class RoleAccessError extends Error {
    constructor(message) {
        super(message);
        this.name = 'RoleAccessError';
    }
}
const KNOWN_TABLES = new Set(Object.keys(TABLE_SCHEMAS));
const FORBIDDEN_KEYWORDS = new Set([
    'INSERT',
    'UPDATE',
    'DELETE',
    'DROP',
    'ALTER',
    'CREATE',
    'EXEC',
    'EXECUTE',
    'MERGE',
    'TRUNCATE',
    'GRANT',
    'REVOKE',
    'DENY',
    'BACKUP',
    'RESTORE',
    'BULK',
    'OPENROWSET',
    'OPENDATASOURCE',
    'OPENQUERY',
    'OPENXML',
    'SHUTDOWN',
    'DBCC',
    'RECONFIGURE',
    'WAITFOR',
    'INTO',
    'KILL',
    'USE',
    'GO',
]);
const FORBIDDEN_SCHEMAS = new Set([
    'sys',
    'information_schema',
    'master',
    'msdb',
    'tempdb',
    'model',
]);
const RESERVED_CTE_NAMES = new Set([
    '__owned_apps',
    '__scoped_afd',
    '__scoped_aip',
    '__scoped_ad',
    '__scoped_aaiu',
]);
const DISALLOWED_EXPOSED_COLUMNS = new Set(['owner_name', 'owner_email']);
const SCOPED_TABLE_ALIASES = {
    application_form_details: '[__scoped_afd]',
    application_implementation_partners: '[__scoped_aip]',
    application_documents: '[__scoped_ad]',
    api_inventory_upload: '[__scoped_aaiu]',
};
/**
 * Lightweight SQL lexer that preserves exact slices for safe rewriting
 * while distinguishing strings, comments, identifiers, and punctuation.
 */
export function tokenizeSql(input) {
    const tokens = [];
    let i = 0;
    const len = input.length;
    while (i < len) {
        const ch = input[i];
        // Whitespace
        if (/\s/.test(ch)) {
            const start = i;
            while (i < len && /\s/.test(input[i]))
                i++;
            tokens.push({ type: 'ws', value: input.slice(start, i), start, end: i });
            continue;
        }
        // Line comment --
        if (ch === '-' && input[i + 1] === '-') {
            throw new SqlValidationError('SQL line comments (--) are not permitted.');
        }
        // Block comment /*
        if (ch === '/' && input[i + 1] === '*') {
            throw new SqlValidationError('SQL block comments (/* ... */) are not permitted.');
        }
        // Unicode or standard string literal: N'...' or '...'
        if ((ch === 'N' || ch === 'n') && input[i + 1] === "'") {
            const start = i;
            i += 2;
            while (i < len) {
                if (input[i] === "'" && input[i + 1] === "'") {
                    i += 2;
                }
                else if (input[i] === "'") {
                    i++;
                    break;
                }
                else {
                    i++;
                }
            }
            tokens.push({ type: 'string', value: input.slice(start, i), start, end: i });
            continue;
        }
        if (ch === "'") {
            const start = i;
            i++;
            while (i < len) {
                if (input[i] === "'" && input[i + 1] === "'") {
                    i += 2;
                }
                else if (input[i] === "'") {
                    i++;
                    break;
                }
                else {
                    i++;
                }
            }
            tokens.push({ type: 'string', value: input.slice(start, i), start, end: i });
            continue;
        }
        // Bracketed identifier [...]
        if (ch === '[') {
            const start = i;
            i++;
            let inner = '';
            let closed = false;
            while (i < len) {
                if (input[i] === ']' && input[i + 1] === ']') {
                    inner += ']';
                    i += 2;
                }
                else if (input[i] === ']') {
                    i++;
                    closed = true;
                    break;
                }
                else {
                    inner += input[i];
                    i++;
                }
            }
            if (!closed) {
                throw new SqlValidationError('Unclosed bracketed identifier in SQL.');
            }
            tokens.push({
                type: 'ident',
                value: input.slice(start, i),
                ident: inner,
                start,
                end: i,
            });
            continue;
        }
        // Double-quoted identifier "..."
        if (ch === '"') {
            const start = i;
            i++;
            let inner = '';
            let closed = false;
            while (i < len) {
                if (input[i] === '"' && input[i + 1] === '"') {
                    inner += '"';
                    i += 2;
                }
                else if (input[i] === '"') {
                    i++;
                    closed = true;
                    break;
                }
                else {
                    inner += input[i];
                    i++;
                }
            }
            if (!closed) {
                throw new SqlValidationError('Unclosed double-quoted identifier in SQL.');
            }
            tokens.push({
                type: 'ident',
                value: input.slice(start, i),
                ident: inner,
                start,
                end: i,
            });
            continue;
        }
        // Word / bare identifier / keyword
        if (/[A-Za-z_@#]/.test(ch)) {
            const start = i;
            i++;
            while (i < len && /[A-Za-z0-9_@$#]/.test(input[i]))
                i++;
            const word = input.slice(start, i);
            tokens.push({
                type: 'word',
                value: word,
                ident: word,
                upper: word.toUpperCase(),
                start,
                end: i,
            });
            continue;
        }
        // Number literal
        if (/[0-9]/.test(ch)) {
            const start = i;
            i++;
            while (i < len && /[0-9.]/.test(input[i]))
                i++;
            tokens.push({ type: 'number', value: input.slice(start, i), start, end: i });
            continue;
        }
        // Punctuation / operators
        tokens.push({ type: 'punct', value: ch, start: i, end: i + 1 });
        i++;
    }
    return tokens;
}
function getSignificantTokens(tokens) {
    return tokens.filter((t) => t.type !== 'ws');
}
function extractCteNames(sigTokens) {
    const cteNames = new Set();
    if (sigTokens.length === 0 || sigTokens[0].upper !== 'WITH') {
        return cteNames;
    }
    let depth = 0;
    let expectingCteName = true;
    for (let i = 1; i < sigTokens.length; i++) {
        const tok = sigTokens[i];
        if (tok.value === '(') {
            depth++;
            continue;
        }
        if (tok.value === ')') {
            depth--;
            continue;
        }
        if (depth === 0) {
            if (expectingCteName) {
                if (tok.upper === 'SELECT')
                    break;
                if ((tok.type === 'word' || tok.type === 'ident') && tok.ident) {
                    cteNames.add(tok.ident.toLowerCase());
                    expectingCteName = false;
                }
            }
            else if (tok.value === ',') {
                expectingCteName = true;
            }
            else if (tok.upper === 'SELECT') {
                break;
            }
        }
    }
    return cteNames;
}
/**
 * Validates that the SQL is a single read-only SELECT/WITH statement,
 * enforces role-based table permissions, and injects deterministic row-level
 * ownership & Submitted-status scoping.
 */
export function validateAndScopeSql(rawSql, role, userEmail, { allowDrafts = false } = {}) {
    if (!rawSql || typeof rawSql !== 'string') {
        throw new SqlValidationError('SQL query must be a non-empty string.');
    }
    if (!ROLE_ALLOWED_TABLES[role]) {
        throw new RoleAccessError(`Unsupported user role: ${role}`);
    }
    // Strip a single trailing semicolon and outer whitespace
    const trimmed = rawSql.trim().replace(/;\s*$/, '').trim();
    if (!trimmed) {
        throw new SqlValidationError('SQL query is empty.');
    }
    const tokens = tokenizeSql(trimmed);
    const sig = getSignificantTokens(tokens);
    if (sig.length === 0) {
        throw new SqlValidationError('SQL query is empty.');
    }
    // Must start with SELECT or WITH
    if (sig[0].upper !== 'SELECT' && sig[0].upper !== 'WITH') {
        throw new SqlValidationError('Only read-only SELECT or WITH queries are allowed.');
    }
    // Reject any internal semicolons (multi-statement injection)
    for (const tok of sig) {
        if (tok.type === 'punct' && tok.value === ';') {
            throw new SqlValidationError('Multiple SQL statements are not allowed.');
        }
    }
    // Reject forbidden keywords, system procedures, and system schemas
    for (let i = 0; i < sig.length; i++) {
        const tok = sig[i];
        if (tok.type === 'word' && tok.ident && tok.upper) {
            if (FORBIDDEN_KEYWORDS.has(tok.upper)) {
                throw new SqlValidationError(`Forbidden SQL keyword detected: ${tok.value}`);
            }
            const lower = tok.ident.toLowerCase();
            if (DISALLOWED_EXPOSED_COLUMNS.has(lower)) {
                throw new RoleAccessError(`Column '${tok.ident}' is restricted and cannot be exposed. Use 'application_business_owners' when business owner details are requested.`);
            }
            if (lower.startsWith('xp_') || lower.startsWith('sp_') || lower.startsWith('@@')) {
                throw new SqlValidationError(`System procedures and global variables are not permitted: ${tok.value}`);
            }
        }
        if ((tok.type === 'word' || tok.type === 'ident') && tok.ident && sig[i + 1]?.value === '.') {
            const schemaLower = tok.ident.toLowerCase();
            if (FORBIDDEN_SCHEMAS.has(schemaLower)) {
                throw new RoleAccessError(`Access to system schema '${tok.ident}' is not permitted.`);
            }
        }
    }
    const cteNames = extractCteNames(sig);
    for (const cte of cteNames) {
        if (RESERVED_CTE_NAMES.has(cte)) {
            throw new SqlValidationError(`Reserved CTE name '${cte}' cannot be used.`);
        }
    }
    // Inspect referenced tables & check role permissions
    const allowedTables = ROLE_ALLOWED_TABLES[role];
    const referencedTables = new Set();
    for (let i = 0; i < sig.length; i++) {
        const tok = sig[i];
        // Check explicit FROM / JOIN targets
        if (tok.type === 'word' && (tok.upper === 'FROM' || tok.upper === 'JOIN')) {
            const next = sig[i + 1];
            if (!next) {
                throw new SqlValidationError(`Incomplete ${tok.upper} clause in SQL.`);
            }
            if (next.value === '(')
                continue; // subquery
            let tableTok = next;
            if (sig[i + 2]?.value === '.') {
                const schemaLower = next.ident?.toLowerCase();
                if (schemaLower !== 'dbo') {
                    throw new RoleAccessError(`Only 'dbo' schema tables are accessible (found '${next.ident}').`);
                }
                tableTok = sig[i + 3];
                if (!tableTok || (tableTok.type !== 'word' && tableTok.type !== 'ident')) {
                    throw new SqlValidationError('Invalid schema-qualified table reference.');
                }
            }
            if ((tableTok.type === 'word' || tableTok.type === 'ident') && tableTok.ident) {
                const tableName = tableTok.ident.toLowerCase();
                if (!cteNames.has(tableName)) {
                    referencedTables.add(tableName);
                }
            }
        }
        // Also catch any known physical table mentioned anywhere (e.g. comma joins)
        if ((tok.type === 'word' || tok.type === 'ident') && tok.ident) {
            const lower = tok.ident.toLowerCase();
            const prev = sig[i - 1];
            const isAfterNonDboDot = prev?.value === '.' && sig[i - 2]?.ident?.toLowerCase() !== 'dbo';
            if (!isAfterNonDboDot && KNOWN_TABLES.has(lower) && !cteNames.has(lower)) {
                referencedTables.add(lower);
            }
        }
    }
    for (const table of referencedTables) {
        if (table === 'application_verifications' && role !== ROLES.APM_ADMIN) {
            throw new RoleAccessError('Access denied: Application verification records are restricted to APM Admin users only.');
        }
        if (!KNOWN_TABLES.has(table)) {
            throw new RoleAccessError(`Unknown or unauthorized table referenced: '${table}'.`);
        }
        if (!allowedTables.has(table)) {
            throw new RoleAccessError(`Access denied: Role '${role}' is not permitted to query '${table}'.`);
        }
    }
    const usesScopedTable = Array.from(referencedTables).some((t) => Boolean(SCOPED_TABLE_ALIASES[t]));
    const enforceSubmittedOnly = !allowDrafts;
    const enforceOwnership = role === ROLES.PORTFOLIO_MANAGER;
    if (enforceOwnership && (!userEmail || !userEmail.trim())) {
        throw new RoleAccessError('An authenticated user email is required for Application Portfolio Manager access.');
    }
    if (!usesScopedTable || (!enforceOwnership && !enforceSubmittedOnly)) {
        return {
            sql: trimmed,
            params: [],
            referencedTables: Array.from(referencedTables),
        };
    }
    const rewrittenSql = rewriteScopedTables(tokens, sig, cteNames);
    const finalSql = injectScopedCtes(rewrittenSql, {
        enforceOwnership,
        enforceSubmittedOnly,
    });
    return {
        sql: finalSql,
        params: enforceOwnership ? [{ name: 'currentUserEmail', value: userEmail.trim() }] : [],
        referencedTables: Array.from(referencedTables),
    };
}
function rewriteScopedTables(tokens, sig, cteNames) {
    const replacements = new Map();
    for (let i = 0; i < sig.length; i++) {
        const tok = sig[i];
        if ((tok.type !== 'word' && tok.type !== 'ident') || !tok.ident)
            continue;
        const lower = tok.ident.toLowerCase();
        if (!SCOPED_TABLE_ALIASES[lower] || cteNames.has(lower))
            continue;
        const prev1 = sig[i - 1];
        const prev2 = sig[i - 2];
        if (prev1?.value === '.' && prev2?.ident?.toLowerCase() === 'dbo') {
            replacements.set(prev2, '');
            replacements.set(prev1, '');
            replacements.set(tok, SCOPED_TABLE_ALIASES[lower]);
        }
        else if (prev1?.value !== '.') {
            replacements.set(tok, SCOPED_TABLE_ALIASES[lower]);
        }
    }
    return tokens.map((tok) => (replacements.has(tok) ? replacements.get(tok) : tok.value)).join('');
}
function injectScopedCtes(rewrittenSql, { enforceOwnership, enforceSubmittedOnly }) {
    const whereClauses = [];
    if (enforceSubmittedOnly) {
        whereClauses.push(`LOWER(status) = 'submitted'`);
    }
    if (enforceOwnership) {
        whereClauses.push(`(
    LOWER(LTRIM(RTRIM(ISNULL(owner_email, N'')))) = LOWER(@currentUserEmail)
    OR LOWER(ISNULL(application_business_owners, N'')) LIKE N'%(' + LOWER(@currentUserEmail) + N')%'
    OR N',' + REPLACE(LOWER(ISNULL(application_business_owners, N'')), N' ', N'') + N',' LIKE N'%,' + LOWER(@currentUserEmail) + N',%'
  )`);
    }
    const whereClauseSql = whereClauses.length > 0 ? `\n  WHERE ${whereClauses.join('\n    AND ')}` : '';
    const scopedCtes = `WITH [__owned_apps] AS (
  SELECT *
  FROM dbo.application_form_details${whereClauseSql}
),
[__scoped_afd] AS (
  SELECT * FROM [__owned_apps]
),
[__scoped_aip] AS (
  SELECT p.*
  FROM dbo.application_implementation_partners p
  INNER JOIN [__owned_apps] a ON p.request_id = a.request_id
),
[__scoped_ad] AS (
  SELECT d.*
  FROM dbo.application_documents d
  INNER JOIN [__owned_apps] a ON d.application_id = a.id
),
[__scoped_aaiu] AS (
  SELECT u.*
  FROM dbo.api_inventory_upload u
  INNER JOIN [__owned_apps] a ON u.application_id = a.id
)`;
    if (/^WITH\b/i.test(rewrittenSql.trimStart())) {
        const withoutWith = rewrittenSql.replace(/^\s*WITH\b/i, '');
        return `${scopedCtes},${withoutWith}`;
    }
    return `${scopedCtes}\n${rewrittenSql}`;
}
//# sourceMappingURL=sqlGuard.js.map