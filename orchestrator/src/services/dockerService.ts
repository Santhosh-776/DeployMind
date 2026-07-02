import { exec, spawn } from 'child_process';
import * as path from 'path';
import { promisify } from 'util';
import { query } from '../db/client';

const execAsync = promisify(exec);

const TARGET_APP_DIR = process.env.TARGET_APP_DIR || '/app/target';
const TARGET_APP_IMAGE = process.env.TARGET_APP_IMAGE || 'deploymind-target';
const TARGET_APP_CONTAINER = process.env.TARGET_APP_CONTAINER || 'target-app';
const TARGET_APP_PORT = process.env.TARGET_APP_PORT || '3001';
const TARGET_APP_HOST_PORT = process.env.TARGET_APP_HOST_PORT || '3001';

export interface DockerBuildResult {
  success: boolean;
  logs: string;
}

/**
 * Build a Docker image for the target app.
 * Streams stdout/stderr and stores logs in DB.
 */
export async function buildImage(deploymentId: string): Promise<DockerBuildResult> {
  return new Promise((resolve) => {
    const buildContext = TARGET_APP_DIR;
    const args = ['build', '-t', TARGET_APP_IMAGE, buildContext];

    console.log(`[Docker] Building image: docker ${args.join(' ')}`);

    const proc = spawn('docker', args, { stdio: ['ignore', 'pipe', 'pipe'] });

    let logBuffer = '';

    const appendLog = (chunk: Buffer) => {
      logBuffer += chunk.toString();
    };

    proc.stdout.on('data', appendLog);
    proc.stderr.on('data', appendLog);  // Docker build writes to stderr

    proc.on('close', async (code) => {
      const success = code === 0;

      // Persist build logs
      try {
        await query(
          `INSERT INTO logs (deployment_id, type, content) VALUES ($1, $2, $3)`,
          [deploymentId, 'build', logBuffer || '(no output)']
        );
      } catch (dbErr) {
        console.error('[Docker] Failed to save build logs:', dbErr);
      }

      resolve({ success, logs: logBuffer });
    });

    proc.on('error', async (err) => {
      const errorLog = `Docker build process error: ${err.message}`;
      logBuffer += `\n${errorLog}`;

      try {
        await query(
          `INSERT INTO logs (deployment_id, type, content) VALUES ($1, $2, $3)`,
          [deploymentId, 'error', logBuffer]
        );
      } catch (dbErr) {
        console.error('[Docker] Failed to save error logs:', dbErr);
      }

      resolve({ success: false, logs: logBuffer });
    });
  });
}

/**
 * Stop and remove an existing target container if it exists.
 */
export async function stopContainer(): Promise<void> {
  try {
    await execAsync(`docker stop ${TARGET_APP_CONTAINER}`);
    await execAsync(`docker rm ${TARGET_APP_CONTAINER}`);
    console.log(`[Docker] Stopped and removed container: ${TARGET_APP_CONTAINER}`);
  } catch {
    // Container may not exist — that's fine
    console.log(`[Docker] No existing container to stop.`);
  }
}

/**
 * Run the target app container.
 * Captures initial runtime logs (first 5 seconds) and stores them.
 */
export async function runContainer(deploymentId: string): Promise<DockerBuildResult> {
  return new Promise((resolve) => {
    const args = [
      'run',
      '-d',
      '--name', TARGET_APP_CONTAINER,
      '-p', `${TARGET_APP_HOST_PORT}:${TARGET_APP_PORT}`,
      '--restart', 'unless-stopped',
      TARGET_APP_IMAGE,
    ];

    console.log(`[Docker] Running container: docker ${args.join(' ')}`);

    exec(`docker ${args.join(' ')}`, async (err, stdout, stderr) => {
      if (err) {
        const errorLog = `Failed to start container: ${stderr || err.message}`;
        await query(
          `INSERT INTO logs (deployment_id, type, content) VALUES ($1, $2, $3)`,
          [deploymentId, 'error', errorLog]
        ).catch(() => {});
        return resolve({ success: false, logs: errorLog });
      }

      const containerId = stdout.trim();
      console.log(`[Docker] Container started: ${containerId}`);

      // Capture initial runtime logs after a short delay
      setTimeout(async () => {
        try {
          const { stdout: runtimeLogs } = await execAsync(
            `docker logs --tail 100 ${TARGET_APP_CONTAINER} 2>&1`
          );
          await query(
            `INSERT INTO logs (deployment_id, type, content) VALUES ($1, $2, $3)`,
            [deploymentId, 'runtime', runtimeLogs || '(no runtime output yet)']
          );
          resolve({ success: true, logs: runtimeLogs });
        } catch (logErr: any) {
          const fallback = `Container started but could not fetch logs: ${logErr.message}`;
          await query(
            `INSERT INTO logs (deployment_id, type, content) VALUES ($1, $2, $3)`,
            [deploymentId, 'runtime', fallback]
          ).catch(() => {});
          resolve({ success: true, logs: fallback });
        }
      }, 3000);
    });
  });
}
