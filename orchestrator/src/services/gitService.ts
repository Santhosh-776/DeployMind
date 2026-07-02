import { exec, ExecException } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';

const TARGET_REPO_URL = process.env.TARGET_REPO_URL || '';
const TARGET_APP_DIR = process.env.TARGET_APP_DIR || '/app/target';

interface GitResult {
  commitHash: string;
  output: string;
}

/**
 * Clone the target repo if it doesn't exist, otherwise pull latest from main.
 * Returns the latest commit hash and output log.
 */
export async function pullRepo(): Promise<GitResult> {
  return new Promise((resolve, reject) => {
    const repoExists = fs.existsSync(path.join(TARGET_APP_DIR, '.git'));

    let command: string;

    if (TARGET_REPO_URL) {
      // Remote GitHub repo mode
      if (repoExists) {
        command = `git -C "${TARGET_APP_DIR}" pull origin main 2>&1 && git -C "${TARGET_APP_DIR}" rev-parse HEAD`;
      } else {
        command = `git clone "${TARGET_REPO_URL}" "${TARGET_APP_DIR}" 2>&1 && git -C "${TARGET_APP_DIR}" rev-parse HEAD`;
      }
    } else {
      // Local target-app mode (development)
      // The target-app dir is volume-mounted; just get the latest pseudo-hash
      command = `echo "local-$(date +%s)"`;
    }

    exec(command, (err: ExecException | null, stdout: string, stderr: string) => {
      const output = stdout + (stderr ? `\nSTDERR: ${stderr}` : '');

      if (err && TARGET_REPO_URL) {
        return reject(new Error(`Git operation failed: ${output}`));
      }

      // Extract commit hash — last line of output for git commands
      const lines = stdout.trim().split('\n');
      const commitHash = lines[lines.length - 1].trim();

      resolve({ commitHash, output });
    });
  });
}
