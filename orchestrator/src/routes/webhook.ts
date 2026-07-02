import { Router, Request, Response } from 'express';
import * as crypto from 'crypto';
import { runDeployment } from '../services/deploymentService';

const router = Router();

const WEBHOOK_SECRET = process.env.GITHUB_WEBHOOK_SECRET || '';

function verifySignature(payload: string, signature: string | undefined): boolean {
  if (!WEBHOOK_SECRET || !signature) return false;
  const hmac = crypto.createHmac('sha256', WEBHOOK_SECRET);
  const digest = `sha256=${hmac.update(payload).digest('hex')}`;
  return crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(signature));
}

/**
 * POST /webhook/github
 * Receives GitHub push webhook events on main branch.
 * Validates HMAC-SHA256 signature and triggers deployment.
 */
router.post('/github', async (req: Request, res: Response) => {
  const signature = req.headers['x-hub-signature-256'] as string | undefined;
  const event = req.headers['x-github-event'] as string;
  const rawBody = JSON.stringify(req.body);

  // Validate signature if secret is configured
  if (WEBHOOK_SECRET && !verifySignature(rawBody, signature)) {
    console.warn('[Webhook] Invalid signature — rejecting request');
    return res.status(401).json({ error: 'Invalid webhook signature' });
  }

  // Only handle push events
  if (event !== 'push') {
    return res.status(200).json({ message: `Ignoring event: ${event}` });
  }

  const { ref, head_commit } = req.body;

  // Only deploy on push to main
  if (ref !== 'refs/heads/main') {
    return res.status(200).json({ message: `Ignoring push to: ${ref}` });
  }

  const commitHash: string = head_commit?.id;
  console.log(`[Webhook] Push to main detected — commit: ${commitHash}`);

  res.status(202).json({ message: 'Deployment triggered via webhook', commit_hash: commitHash });

  runDeployment(commitHash).catch((err) => {
    console.error('[Webhook] Deployment error:', err);
  });
});

export default router;
