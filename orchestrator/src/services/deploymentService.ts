import { query, queryOne } from '../db/client';
import * as gitService from './gitService';
import * as dockerService from './dockerService';
import { analyzeFailure } from './aiService';
import type { Deployment, DeploymentStatus } from '../types';

/**
 * Core deployment orchestration logic.
 * Creates a deployment record, runs git pull → docker build → docker run,
 * calls AI analysis on failure, and updates the record with final status.
 */
export async function runDeployment(commitHashOverride?: string): Promise<string> {
  // 1. Create deployment record
  const [deployment] = await query<Deployment>(
    `INSERT INTO deployments (status) VALUES ('running') RETURNING *`
  );
  const deploymentId = deployment.id;
  console.log(`\n[Deploy] ━━━ Starting deployment ${deploymentId} ━━━`);

  try {
    // 2. Git pull / clone target repo
    console.log('[Deploy] Step 1/3 — Git pull');
    let commitHash = commitHashOverride;
    let gitOutput = '';

    try {
      const gitResult = await gitService.pullRepo();
      commitHash = commitHashOverride || gitResult.commitHash;
      gitOutput = gitResult.output;

      await query(
        `UPDATE deployments SET commit_hash = $1 WHERE id = $2`,
        [commitHash, deploymentId]
      );
    } catch (gitErr: any) {
      return await failDeployment(
        deploymentId,
        `Git operation failed: ${gitErr.message}`,
        'build',
        deployment.started_at
      );
    }

    // 3. Docker build
    console.log('[Deploy] Step 2/3 — Docker build');
    const buildResult = await dockerService.buildImage(deploymentId);

    if (!buildResult.success) {
      console.log('[Deploy] Build failed — requesting AI analysis...');
      await analyzeFailure(deploymentId, buildResult.logs, 'build');
      return await failDeployment(
        deploymentId,
        buildResult.logs,
        'build',
        deployment.started_at
      );
    }

    // 4. Stop old container, run new one
    console.log('[Deploy] Step 3/3 — Docker run');
    await dockerService.stopContainer();
    const runResult = await dockerService.runContainer(deploymentId);

    if (!runResult.success) {
      console.log('[Deploy] Runtime failed — requesting AI analysis...');
      await analyzeFailure(deploymentId, runResult.logs, 'runtime');
      return await failDeployment(
        deploymentId,
        runResult.logs,
        'runtime',
        deployment.started_at
      );
    }

    // 5. Success
    const duration = Date.now() - new Date(deployment.started_at).getTime();
    await query(
      `UPDATE deployments
       SET status = 'success', finished_at = NOW(), duration_ms = $1
       WHERE id = $2`,
      [duration, deploymentId]
    );

    console.log(`[Deploy] ✓ Deployment ${deploymentId} succeeded in ${duration}ms`);
    return deploymentId;

  } catch (err: any) {
    console.error(`[Deploy] Unexpected error in deployment ${deploymentId}:`, err);
    await query(
      `UPDATE deployments SET status = 'failed', finished_at = NOW() WHERE id = $1`,
      [deploymentId]
    );
    throw err;
  }
}

async function failDeployment(
  deploymentId: string,
  logs: string,
  logType: 'build' | 'runtime',
  startedAt: string
): Promise<string> {
  const duration = Date.now() - new Date(startedAt).getTime();
  await query(
    `UPDATE deployments
     SET status = 'failed', finished_at = NOW(), duration_ms = $1
     WHERE id = $2`,
    [duration, deploymentId]
  );
  console.log(`[Deploy] ✗ Deployment ${deploymentId} failed after ${duration}ms`);
  return deploymentId;
}
