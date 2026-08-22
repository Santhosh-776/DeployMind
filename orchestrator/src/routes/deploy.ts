import { Router, Request, Response } from 'express';
import { runDeployment } from '../services/deploymentService';
import type { TriggerDeployRequest } from '../types';

const router = Router();

/**
 * POST /deploy
 * Trigger a deployment manually.
 * Body: { commit_hash?: string, repo_url?: string }
 */
router.post('/', async (req: Request<{}, {}, TriggerDeployRequest>, res: Response) => {
  const { commit_hash, repo_url } = req.body;

  res.status(202).json({
    message: 'Deployment triggered',
    status: 'running',
    repo_url: repo_url || undefined,
  });

  // Run async — don't block the response
  runDeployment(commit_hash, repo_url).catch((err) => {
    console.error('[Route /deploy] Deployment error:', err);
  });
});

export default router;
