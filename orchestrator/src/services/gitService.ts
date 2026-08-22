import { exec, ExecException } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';

const DEFAULT_REPO_URL = process.env.TARGET_REPO_URL || '';
const TARGET_APP_DIR = process.env.TARGET_APP_DIR || '/app/target';

interface GitResult {
  commitHash: string;
  output: string;
}

function ensureSafeDirectory(): Promise<void> {
  return new Promise((resolve) => {
    exec(`git config --global --add safe.directory "*"`, () => {
      resolve();
    });
  });
}

function cleanTargetDir(dir: string): Promise<void> {
  return new Promise((resolve) => {
    exec(`rm -rf "${dir}"/* "${dir}"/.[!.]* 2>/dev/null || true`, () => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      resolve();
    });
  });
}

function getCurrentRemoteOrigin(dir: string): Promise<string | null> {
  return new Promise((resolve) => {
    exec(`git -C "${dir}" config --get remote.origin.url`, (err, stdout) => {
      if (err || !stdout.trim()) return resolve(null);
      resolve(stdout.trim());
    });
  });
}

export async function pullRepo(repoUrl?: string, branch: string = 'main'): Promise<GitResult> {
  const targetUrl = repoUrl || DEFAULT_REPO_URL;
  await ensureSafeDirectory();

  return new Promise(async (resolve, reject) => {
    const gitDirExists = fs.existsSync(path.join(TARGET_APP_DIR, '.git'));
    let command: string;

    if (targetUrl) {
      if (gitDirExists) {
        const currentOrigin = await getCurrentRemoteOrigin(TARGET_APP_DIR);
        const normalize = (url: string) => url.replace(/\.git\/?$/, '').replace(/\/$/, '').toLowerCase();

        if (currentOrigin && normalize(currentOrigin) === normalize(targetUrl)) {
          // Same repo — fetch, checkout, and pull
          command = `git -C "${TARGET_APP_DIR}" fetch origin && (git -C "${TARGET_APP_DIR}" checkout ${branch} 2>/dev/null || true) && git -C "${TARGET_APP_DIR}" pull origin ${branch} 2>&1 && git -C "${TARGET_APP_DIR}" rev-parse HEAD`;
        } else {
          // Different repo — clean target directory and fresh clone
          console.log(`[Git] Switching repository to ${targetUrl} (cleaning ${TARGET_APP_DIR})...`);
          await cleanTargetDir(TARGET_APP_DIR);
          command = `git clone "${targetUrl}" "${TARGET_APP_DIR}" 2>&1 && (git -C "${TARGET_APP_DIR}" checkout ${branch} 2>/dev/null || true) && git -C "${TARGET_APP_DIR}" rev-parse HEAD`;
        }
      } else {
        // No git repo yet — clean any existing contents and clone
        console.log(`[Git] Cloning repository ${targetUrl} into ${TARGET_APP_DIR}...`);
        await cleanTargetDir(TARGET_APP_DIR);
        command = `git clone "${targetUrl}" "${TARGET_APP_DIR}" 2>&1 && (git -C "${TARGET_APP_DIR}" checkout ${branch} 2>/dev/null || true) && git -C "${TARGET_APP_DIR}" rev-parse HEAD`;
      }
    } else {
      // Local dev mode without remote url
      if (gitDirExists) {
        command = `git -C "${TARGET_APP_DIR}" rev-parse HEAD 2>&1`;
      } else {
        command = `echo "local-$(date +%s)"`;
      }
    }

    exec(command, (err: ExecException | null, stdout: string, stderr: string) => {
      const output = (stdout + (stderr ? `\nSTDERR: ${stderr}` : '')).trim();

      if (err && targetUrl) {
        return reject(new Error(output || `Git exit code ${err.code}`));
      }

      // Extract commit hash — last line of output for git commands
      const lines = stdout.trim().split('\n').filter(Boolean);
      const lastLine = lines[lines.length - 1]?.trim() || 'unknown';
      const commitHash = /^[0-9a-f]{7,40}$/i.test(lastLine) ? lastLine : (lines[0]?.trim() || 'unknown');

      resolve({ commitHash, output });
    });
  });
}
