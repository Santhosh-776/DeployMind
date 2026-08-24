import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import { testConnection } from './db/client';
import deployRouter from './routes/deploy';
import deploymentsRouter from './routes/deployments';
import webhookRouter from './routes/webhook';
import configRouter from './routes/config';
import eventsRouter from './routes/events';

const app = express();
const PORT = parseInt(process.env.PORT || '4000', 10);

app.use(helmet());
app.use(cors({ origin: '*' }));
app.use(morgan('dev'));

app.use('/webhook', express.raw({ type: 'application/json' }), (req, _res, next) => {
  if (Buffer.isBuffer(req.body)) {
    req.body = JSON.parse(req.body.toString());
  }
  next();
});

app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'orchestrator', timestamp: new Date().toISOString() });
});

app.use('/deploy', deployRouter);
app.use('/deployments', deploymentsRouter);
app.use('/webhook', webhookRouter);
app.use('/config', configRouter);
app.use('/events', eventsRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[Express] Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

async function bootstrap() {
  try {
    await testConnection();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`\n┌────────────────────────────────────────────────┐`);
      console.log(`│  DeployMind Orchestrator running on :${PORT}     │`);
      console.log(`│  POST /deploy          — trigger deployment      │`);
      console.log(`│  GET  /deployments     — list deployments        │`);
      console.log(`│  GET  /deployments/:id — deployment details      │`);
      console.log(`│  POST /webhook/github  — GitHub webhook          │`);
      console.log(`└────────────────────────────────────────────────┘\n`);
    });
  } catch (err) {
    console.error('[Boot] Failed to start:', err);
    process.exit(1);
  }
}

bootstrap();
