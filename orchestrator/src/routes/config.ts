import { Router, Request, Response } from 'express';
import { getActiveProjectConfig, setActiveProjectConfig } from '../services/deploymentService';

const router = Router();

/**
 * GET /config
 * Get currently active repository configuration.
 */
router.get('/', (_req: Request, res: Response) => {
  const config = getActiveProjectConfig();
  res.json(config);
});

/**
 * POST /config
 * Update currently active repository configuration.
 * Body: { repo_url: string | null, branch?: string }
 */
router.post('/', (req: Request, res: Response) => {
  const { repo_url, branch } = req.body;
  const updated = setActiveProjectConfig(repo_url ?? null, branch ?? 'main');
  res.json({
    message: 'Project configuration updated',
    config: updated,
  });
});

export default router;
