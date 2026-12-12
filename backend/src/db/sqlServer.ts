import { type ChildProcessWithoutNullStreams, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import sql, { type config as SqlConfig, type ConnectionPool, type ISqlType } from 'mssql';
import { env } from '../config/env.js';
import type { SqlInputParam } from '../types/apm.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function resolveBridgeScriptPath(): string {
  const localPath = path.resolve(__dirname, 'localdbBridge.ps1');
  if (fs.existsSync(localPath)) return localPath;
  return path.resolve(__dirname, '../../src/db/localdbBridge.ps1');
}

interface PendingQuery {
  resolve: (rows: Record<string, unknown>[]) => void;
  reject: (err: Error) => void;
}

interface BridgeInstance {
  child: ChildProcessWithoutNullStreams;
  closed: boolean;
  query: (queryText: string, inputs?: SqlInputParam[]) => Promise<Record<string, unknown>[]>;
}

interface BridgeResponse {
  id: string;
  ok: boolean;
  rows?: Record<string, unknown>[] | Record<string, unknown>;
  error?: string;
}

export interface DbHealthResult {
  connected: boolean;
  mode?: 'windows-integrated' | 'sql-auth';
  error?: string;
}

let poolPromise: Promise<ConnectionPool> | null = null;
let bridgeInstance: BridgeInstance | null = null;

function shouldUseWindowsIntegratedBridge(): boolean {
  const server = (env.db.server || '').trim().toLowerCase();
  const authType = (env.db.authType || '').trim().toLowerCase();

  if (server.startsWith('(localdb)')) return true;
  if (authType === 'windows' || authType === 'integrated' || authType === 'trusted') return true;
  if (!env.db.user && authType !== 'ntlm') return true;
  return false;
}

function buildWindowsConnectionString(): string {
  const parts = [
    `Server=${env.db.server}`,
    `Database=${env.db.database}`,
    'Integrated Security=True',
    `Encrypt=${env.db.encrypt ? 'True' : 'False'}`,
    `TrustServerCertificate=${env.db.trustServerCertificate ? 'True' : 'False'}`,
    'Connect Timeout=15',
  ];
  return parts.join(';');
}

function getBridge(): BridgeInstance {
  if (bridgeInstance && !bridgeInstance.closed) {
    return bridgeInstance;
  }

  const connStr = buildWindowsConnectionString();
  const bridgeScriptPath = resolveBridgeScriptPath();
  const child = spawn(
    'powershell.exe',
    [
      '-NoProfile',
      '-NonInteractive',
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      bridgeScriptPath,
      '-ConnectionString',
      connStr,
    ],
    {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    }
  );

  const pending = new Map<string, PendingQuery>();
  let nextId = 1;
  let stderrBuffer = '';

  const rl = readline.createInterface({ input: child.stdout });
  rl.on('line', (line: string) => {
    const trimmed = line.trim();
    if (!trimmed) return;

    let msg: BridgeResponse;
    try {
      msg = JSON.parse(trimmed) as BridgeResponse;
    } catch {
      return;
    }

    const entry = pending.get(msg.id);
    if (!entry) return;
    pending.delete(msg.id);

    if (msg.ok) {
      const rows = Array.isArray(msg.rows) ? msg.rows : msg.rows ? [msg.rows] : [];
      entry.resolve(rows);
    } else {
      entry.reject(new Error(msg.error || 'SQL Server query failed.'));
    }
  });

  child.stderr.on('data', (chunk: Buffer) => {
    stderrBuffer += chunk.toString('utf8');
  });

  child.on('exit', (code: number | null) => {
    if (bridgeInstance?.child === child) {
      bridgeInstance.closed = true;
      bridgeInstance = null;
    }
    const errMsg =
      stderrBuffer.trim() || `SQL Server bridge exited unexpectedly (code ${code}).`;
    for (const entry of pending.values()) {
      entry.reject(new Error(errMsg));
    }
    pending.clear();
  });

  const api: BridgeInstance = {
    child,
    closed: false,
    query(queryText: string, inputs: SqlInputParam[] = []): Promise<Record<string, unknown>[]> {
      return new Promise((resolve, reject) => {
        if (api.closed || child.killed) {
          return reject(new Error('SQL Server bridge process is closed.'));
        }
        const id = String(nextId++);
        pending.set(id, { resolve, reject });

        const payload = JSON.stringify({
          id,
          sql: queryText,
          params: inputs.map((i) => ({ name: i.name, value: i.value ?? null })),
        });
        child.stdin.write(`${payload}\n`, 'utf8');
      });
    },
  };

  bridgeInstance = api;
  return api;
}

process.on('exit', () => {
  if (bridgeInstance?.child && !bridgeInstance.child.killed) {
    bridgeInstance.child.kill();
  }
});

function buildSqlConfig(): SqlConfig {
  let server = env.db.server;
  let instanceName: string | undefined;

  if (server.includes('\\')) {
    const [host, instance] = server.split('\\');
    server = host;
    instanceName = instance;
  }

  const config: SqlConfig = {
    server,
    database: env.db.database,
    options: {
      encrypt: env.db.encrypt,
      trustServerCertificate: env.db.trustServerCertificate,
      enableArithAbort: true,
      ...(instanceName ? { instanceName } : {}),
    },
    pool: {
      max: 10,
      min: 0,
      idleTimeoutMillis: 30000,
    },
    connectionTimeout: 15000,
    requestTimeout: 30000,
  };

  if (!instanceName && env.db.port) {
    config.port = env.db.port;
  }

  if (env.db.authType === 'ntlm') {
    config.authentication = {
      type: 'ntlm',
      options: {
        domain: env.db.domain,
        userName: env.db.user,
        password: env.db.password,
      },
    };
  } else {
    config.user = env.db.user;
    config.password = env.db.password;
  }

  return config;
}

export async function getPool(): Promise<ConnectionPool> {
  if (!poolPromise) {
    const config = buildSqlConfig();
    poolPromise = new sql.ConnectionPool(config)
      .connect()
      .then((pool) => pool)
      .catch((err: unknown) => {
        poolPromise = null;
        throw err;
      });
  }
  return poolPromise;
}

export async function executeQuery<T extends Record<string, unknown> = Record<string, unknown>>(
  queryText: string,
  inputs: SqlInputParam[] = []
): Promise<T[]> {
  if (shouldUseWindowsIntegratedBridge()) {
    const bridge = getBridge();
    return (await bridge.query(queryText, inputs)) as T[];
  }

  const pool = await getPool();
  const request = pool.request();

  for (const { name, type, value } of inputs) {
    request.input(name, (type as ISqlType) ?? sql.NVarChar(sql.MAX), value);
  }

  const result = await request.query<T>(queryText);
  return result.recordset || [];
}

export async function checkConnection(): Promise<DbHealthResult> {
  try {
    await executeQuery('SELECT 1 AS ok');
    return {
      connected: true,
      mode: shouldUseWindowsIntegratedBridge() ? 'windows-integrated' : 'sql-auth',
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { connected: false, error: message };
  }
}

export { sql };
