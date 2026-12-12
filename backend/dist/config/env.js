import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();
const parseBool = (value, fallback) => {
    if (value === undefined || value === '')
        return fallback;
    return String(value).toLowerCase() === 'true';
};
export const env = {
    port: Number(process.env.PORT || 5000),
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    openai: {
        apiKey: process.env.OPENAI_API_KEY || '',
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        baseUrl: process.env.OPENAI_BASE_URL || undefined,
    },
    db: {
        server: process.env.DB_SERVER || 'localhost',
        port: process.env.DB_PORT ? Number(process.env.DB_PORT) : undefined,
        database: process.env.DB_DATABASE || 'apm_db',
        user: process.env.DB_USER || '',
        password: process.env.DB_PASSWORD || '',
        encrypt: parseBool(process.env.DB_ENCRYPT, false),
        trustServerCertificate: parseBool(process.env.DB_TRUST_SERVER_CERTIFICATE, true),
        authType: process.env.DB_AUTH_TYPE || 'default',
        domain: process.env.DB_DOMAIN || '',
    },
};
//# sourceMappingURL=env.js.map