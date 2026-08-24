import { Router, Request, Response } from 'express';
import { addClient, removeClient } from '../services/eventService';
import { randomUUID } from 'crypto';

const router = Router();

/**
 * GET /events
 * Server-Sent Events stream for real-time deployments, logs, and config updates.
 */
router.get('/', (req: Request, res: Response) => {
  const clientId = randomUUID();

  // Set SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no', // Disable Nginx proxy buffering
  });

  addClient(clientId, res);

  req.on('close', () => {
    removeClient(clientId);
  });
});

export default router;
