import { Router, Request, Response } from 'express';
import { runDeployment } from '../services/deploymentService';
import type { TriggerDeployRequest } from '../types';

const router = Router();

/**
 * POST /deploy
 * Trigger a deployment manually.
 * Body: { commit_hash?: string }
 */
router.post('/', async (req: Request<{}, {}, TriggerDeployRequest>, res: Response) => {
  const { commit_hash } = req.body;

  res.status(202).json({
    message: 'Deployment triggered',
    status: 'running',
  });

  // Run async — don't block the response
  runDeployment(commit_hash).catch((err) => {
    console.error('[Route /deploy] Deployment error:', err);
  });
});

export default router;
