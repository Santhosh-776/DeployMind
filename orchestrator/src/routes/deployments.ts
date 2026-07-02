import { Router, Request, Response } from 'express';
import { query, queryOne } from '../db/client';
import type { Deployment, DeploymentLog, Analysis, DeploymentDetail } from '../types';

const router = Router();

/**
 * GET /deployments
 * List all deployments, newest first.
 */
router.get('/', async (_req: Request, res: Response) => {
  try {
    const deployments = await query<Deployment>(
      `SELECT * FROM deployments ORDER BY started_at DESC LIMIT 50`
    );
    res.json({ deployments });
  } catch (err: any) {
    console.error('[Route /deployments] List error:', err);
    res.status(500).json({ error: 'Failed to fetch deployments' });
  }
});

/**
 * GET /deployments/:id
 * Get full deployment details including logs and AI analysis.
 */
router.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
  const { id } = req.params;

  try {
    const deployment = await queryOne<Deployment>(
      `SELECT * FROM deployments WHERE id = $1`,
      [id]
    );

    if (!deployment) {
      return res.status(404).json({ error: 'Deployment not found' });
    }

    const logs = await query<DeploymentLog>(
      `SELECT * FROM logs WHERE deployment_id = $1 ORDER BY created_at ASC`,
      [id]
    );

    const analysis = await queryOne<Analysis>(
      `SELECT * FROM analysis WHERE deployment_id = $1`,
      [id]
    );

    const detail: DeploymentDetail = {
      ...deployment,
      logs,
      analysis,
    };

    res.json(detail);
  } catch (err: any) {
    console.error('[Route /deployments/:id] Error:', err);
    res.status(500).json({ error: 'Failed to fetch deployment details' });
  }
});

export default router;
