import { type Request, type Response, Router } from 'express';
import { runApmAgent } from '../agent/apmDataAgent.js';
import { env } from '../config/env.js';
import { ROLE_LABELS, ROLES } from '../config/schemaMetadata.js';
import { checkConnection, executeQuery, sql } from '../db/sqlServer.js';
import type { AuthenticatedUser, ChatHistoryMessage, RoleName } from '../types/apm.js';

const router = Router();

interface PersonaRecord {
  id: number;
  name: string;
  email: string;
  role: RoleName;
  roleLabel: string;
  department: string | null;
}

interface DbUserRow {
  id: number;
  name: string;
  email: string;
  department: string | null;
  is_active: boolean;
  role: RoleName;
  [key: string]: unknown;
}

const FALLBACK_PERSONAS: PersonaRecord[] = [
  {
    id: 1,
    name: 'Ananya Sharma',
    email: 'ananya.sharma@enterprise.com',
    role: ROLES.APM_ADMIN,
    roleLabel: ROLE_LABELS[ROLES.APM_ADMIN],
    department: 'Enterprise Architecture & Governance',
  },
  {
    id: 2,
    name: 'Vikram Mehta',
    email: 'vikram.mehta@enterprise.com',
    role: ROLES.IT_HEAD,
    roleLabel: ROLE_LABELS[ROLES.IT_HEAD],
    department: 'Information Technology',
  },
  {
    id: 3,
    name: 'Priya Nair',
    email: 'priya.nair@enterprise.com',
    role: ROLES.PORTFOLIO_MANAGER,
    roleLabel: ROLE_LABELS[ROLES.PORTFOLIO_MANAGER],
    department: 'Retail Banking',
  },
  {
    id: 4,
    name: 'Rohit Kapoor',
    email: 'rohit.kapoor@enterprise.com',
    role: ROLES.PORTFOLIO_MANAGER,
    roleLabel: ROLE_LABELS[ROLES.PORTFOLIO_MANAGER],
    department: 'Human Resources',
  },
];

type ResolvedUserResult =
  | { status: 'ok'; user: AuthenticatedUser }
  | { status: 'inactive' }
  | { status: 'not_found' };

async function resolveAuthenticatedUser(email: string): Promise<ResolvedUserResult> {
  const rows = await executeQuery<DbUserRow>(
    `SELECT TOP 1 u.id, u.name, u.email, u.department, u.is_active, r.name AS role
     FROM dbo.users u
     INNER JOIN dbo.roles r ON u.role_id = r.id
     WHERE LOWER(u.email) = LOWER(@email)`,
    [{ name: 'email', type: sql.NVarChar(255), value: email.trim() }]
  );

  if (rows.length === 0) return { status: 'not_found' };
  const user = rows[0];
  if (!user.is_active) return { status: 'inactive' };
  return { status: 'ok', user };
}

router.get('/health', async (_req: Request, res: Response) => {
  const db = await checkConnection();
  const openaiConfigured =
    Boolean(env.openai.apiKey) && env.openai.apiKey !== 'your_openai_api_key_here';

  res.json({
    status: db.connected && openaiConfigured ? 'ok' : 'degraded',
    db,
    openaiConfigured,
  });
});

router.get('/personas', async (_req: Request, res: Response) => {
  try {
    const rows = await executeQuery<DbUserRow>(
      `SELECT u.id, u.name, u.email, u.department, r.name AS role
       FROM dbo.users u
       INNER JOIN dbo.roles r ON u.role_id = r.id
       WHERE u.is_active = 1
       ORDER BY r.id ASC, u.name ASC`
    );

    const personas: PersonaRecord[] = rows.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      department: u.department,
      role: u.role,
      roleLabel: ROLE_LABELS[u.role] || u.role,
    }));

    res.json({ source: 'database', personas });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    res.json({
      source: 'fallback',
      dbError: message,
      personas: FALLBACK_PERSONAS,
    });
  }
});

interface ChatRequestBody {
  userEmail?: unknown;
  message?: unknown;
  history?: unknown;
}

router.post('/chat', async (req: Request, res: Response) => {
  try {
    const { userEmail, message, history } = (req.body || {}) as ChatRequestBody;

    if (!userEmail || typeof userEmail !== 'string' || !userEmail.trim()) {
      return res.status(400).json({ error: 'userEmail is required.' });
    }
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'message is required.' });
    }

    const resolved = await resolveAuthenticatedUser(userEmail);
    if (resolved.status === 'not_found') {
      return res.status(403).json({
        error: `No user found with email '${userEmail}'. Please verify the user exists in dbo.users.`,
      });
    }
    if (resolved.status === 'inactive') {
      return res.status(403).json({
        error: `User '${userEmail}' is inactive and cannot query the APM agent.`,
      });
    }

    const { user } = resolved;

    const result = await runApmAgent({
      user,
      message: message.trim(),
      history: Array.isArray(history) ? (history as ChatHistoryMessage[]) : undefined,
    });

    return res.json({
      user: {
        name: user.name,
        email: user.email,
        role: user.role,
        roleLabel: ROLE_LABELS[user.role] || user.role,
        department: user.department,
      },
      ...result,
    });
  } catch (error) {
    console.error('[POST /api/chat] Error:', error);
    const message =
      error instanceof Error
        ? error.message
        : 'An unexpected error occurred while processing your request.';
    return res.status(500).json({ error: message });
  }
});

export default router;
