import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import agentRoutes from './routes/agentRoutes.js';
const app = express();
app.use(cors({
    origin: env.corsOrigin,
    methods: ['GET', 'POST', 'OPTIONS'],
}));
app.use(express.json({ limit: '1mb' }));
app.use('/api', agentRoutes);
app.use((err, _req, res, _next) => {
    console.error('[Unhandled Express Error]', err);
    res.status(500).json({ error: 'Internal server error' });
});
app.listen(env.port, () => {
    console.log(`APM AI Data Agent backend running on http://localhost:${env.port}`);
    console.log(`SQL Server: ${env.db.server}/${env.db.database}`);
});
//# sourceMappingURL=server.js.map