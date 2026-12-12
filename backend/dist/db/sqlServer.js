import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import sql from 'mssql';
import { env } from '../config/env.js';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
function resolveBridgeScriptPath() {
    const localPath = path.resolve(__dirname, 'localdbBridge.ps1');
    if (fs.existsSync(localPath))
        return localPath;
    return path.resolve(__dirname, '../../src/db/localdbBridge.ps1');
}
let poolPromise = null;
let bridgeInstance = null;
function shouldUseWindowsIntegratedBridge() {
    const server = (env.db.server || '').trim().toLowerCase();
    const authType = (env.db.authType || '').trim().toLowerCase();
    if (server.startsWith('(localdb)'))
        return true;
    if (authType === 'windows' || authType === 'integrated' || authType === 'trusted')
        return true;
    if (!env.db.user && authType !== 'ntlm')
        return true;
    return false;
}
function buildWindowsConnectionString() {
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
function getBridge() {
    if (bridgeInstance && !bridgeInstance.closed) {
        return bridgeInstance;
    }
    const connStr = buildWindowsConnectionString();
    const bridgeScriptPath = resolveBridgeScriptPath();
    const child = spawn('powershell.exe', [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-File',
        bridgeScriptPath,
        '-ConnectionString',
        connStr,
    ], {
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
    });
    const pending = new Map();
    let nextId = 1;
    let stderrBuffer = '';
    const rl = readline.createInterface({ input: child.stdout });
    rl.on('line', (line) => {
        const trimmed = line.trim();
        if (!trimmed)
            return;
        let msg;
        try {
            msg = JSON.parse(trimmed);
        }
        catch {
            return;
        }
        const entry = pending.get(msg.id);
        if (!entry)
            return;
        pending.delete(msg.id);
        if (msg.ok) {
            const rows = Array.isArray(msg.rows) ? msg.rows : msg.rows ? [msg.rows] : [];
            entry.resolve(rows);
        }
        else {
            entry.reject(new Error(msg.error || 'SQL Server query failed.'));
        }
    });
    child.stderr.on('data', (chunk) => {
        stderrBuffer += chunk.toString('utf8');
    });
    child.on('exit', (code) => {
        if (bridgeInstance?.child === child) {
            bridgeInstance.closed = true;
            bridgeInstance = null;
        }
        const errMsg = stderrBuffer.trim() || `SQL Server bridge exited unexpectedly (code ${code}).`;
        for (const entry of pending.values()) {
            entry.reject(new Error(errMsg));
        }
        pending.clear();
    });
    const api = {
        child,
        closed: false,
        query(queryText, inputs = []) {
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
function buildSqlConfig() {
    let server = env.db.server;
    let instanceName;
    if (server.includes('\\')) {
        const [host, instance] = server.split('\\');
        server = host;
        instanceName = instance;
    }
    const config = {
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
    }
    else {
        config.user = env.db.user;
        config.password = env.db.password;
    }
    return config;
}
export async function getPool() {
    if (!poolPromise) {
        const config = buildSqlConfig();
        poolPromise = new sql.ConnectionPool(config)
            .connect()
            .then((pool) => pool)
            .catch((err) => {
            poolPromise = null;
            throw err;
        });
    }
    return poolPromise;
}
export async function executeQuery(queryText, inputs = []) {
    if (shouldUseWindowsIntegratedBridge()) {
        const bridge = getBridge();
        return (await bridge.query(queryText, inputs));
    }
    const pool = await getPool();
    const request = pool.request();
    for (const { name, type, value } of inputs) {
        request.input(name, type ?? sql.NVarChar(sql.MAX), value);
    }
    const result = await request.query(queryText);
    return result.recordset || [];
}
export async function checkConnection() {
    try {
        await executeQuery('SELECT 1 AS ok');
        return {
            connected: true,
            mode: shouldUseWindowsIntegratedBridge() ? 'windows-integrated' : 'sql-auth',
        };
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return { connected: false, error: message };
    }
}
export { sql };
//# sourceMappingURL=sqlServer.js.map