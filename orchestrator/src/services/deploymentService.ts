import { query, queryOne } from '../db/client';
import * as gitService from './gitService';
import * as dockerService from './dockerService';
import { analyzeFailure } from './aiService';
import type { Deployment, DeploymentStatus, ProjectConfig } from '../types';

let activeRepoUrl: string | null = process.env.TARGET_REPO_URL || null;
let activeBranch: string = 'main';

export function getActiveProjectConfig(): ProjectConfig {
  return {
    repo_url: activeRepoUrl,
    branch: activeBranch,
    updated_at: new Date().toISOString(),
  };
}

export function setActiveProjectConfig(repoUrl: string | null, branch: string = 'main'): ProjectConfig {
  activeRepoUrl = repoUrl ? repoUrl.trim() : null;
  activeBranch = branch || 'main';
  console.log(`[Config] Active repository updated to: ${activeRepoUrl || '(none)'} (branch: ${activeBranch})`);
  return getActiveProjectConfig();
}

/**
 * Core deployment orchestration logic.
 * Creates a deployment record, runs git pull → docker build → docker run,
 * calls AI analysis on failure, and updates the record with final status.
 */
export async function runDeployment(
  commitHashOverride?: string,
  repoUrlOverride?: string
): Promise<string> {
  if (repoUrlOverride) {
    setActiveProjectConfig(repoUrlOverride);
  }

  const targetRepoUrl = repoUrlOverride || activeRepoUrl || undefined;

  // 1. Create deployment record
  const [deployment] = await query<Deployment>(
    `INSERT INTO deployments (status) VALUES ('running') RETURNING *`
  );
  const deploymentId = deployment.id;
  console.log(`\n[Deploy] ━━━ Starting deployment ${deploymentId} ━━━`);
  if (targetRepoUrl) {
    console.log(`[Deploy] Target Repository: ${targetRepoUrl} (branch: ${activeBranch})`);
  }

  try {
    // 2. Git pull / clone target repo
    console.log('[Deploy] Step 1/3 — Git pull / clone');
    let commitHash = commitHashOverride;
    let gitOutput = '';

    try {
      const gitResult = await gitService.pullRepo(targetRepoUrl, activeBranch);
      commitHash = commitHashOverride || gitResult.commitHash;
      gitOutput = gitResult.output;

      await query(
        `UPDATE deployments SET commit_hash = $1 WHERE id = $2`,
        [commitHash, deploymentId]
      );
    } catch (gitErr: any) {
      const gitErrorLog = `[Git Operation Error]\n${gitErr.message}`;
      console.error(`[Deploy] Git operation failed:`, gitErr.message);

      // Save git error to logs
      await query(
        `INSERT INTO logs (deployment_id, type, content) VALUES ($1, 'build', $2)`,
        [deploymentId, gitErrorLog]
      );

      // Trigger AI Analysis for git failure
      try {
        console.log('[Deploy] Git failure — requesting AI analysis...');
        await analyzeFailure(deploymentId, gitErrorLog, 'build');
      } catch (aiErr: any) {
        console.error('[Deploy] Failed to generate AI analysis for git error:', aiErr.message);
      }

      return await failDeployment(
        deploymentId,
        gitErrorLog,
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
