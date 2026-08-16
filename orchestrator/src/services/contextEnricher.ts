import * as fs from 'fs';
import * as path from 'path';

const TARGET_APP_DIR = process.env.TARGET_APP_DIR || '/app/target';

const CONTEXT_LINES = 5;

export interface CodeContext {
  filePath: string;
  errorLine: number;
  errorColumn: number;
  snippet: string;
}


export function enrichContext(logs: string): CodeContext[] {
  const results: CodeContext[] = [];
  const seen = new Set<string>();

  // ── Pattern 1: TypeScript compiler  src/foo.ts(18,52): ...
  const tsPattern = /([^\s"'(]+\.[a-z]+)\((\d+),(\d+)\)/gi;

  // ── Pattern 2: Generic  src/foo.ts:18:52: ...
  const genericPattern = /([^\s"'(]+\.[a-z]+):(\d+):(\d+)/gi;

  // ── Pattern 3: Python  File "src/foo.py", line 18
  const pyPattern = /File\s+"([^"]+)",\s+line\s+(\d+)/gi;

  const allMatches: Array<{ file: string; line: number; col: number }> = [];

  for (const match of logs.matchAll(tsPattern)) {
    allMatches.push({ file: match[1], line: parseInt(match[2]), col: parseInt(match[3]) });
  }
  for (const match of logs.matchAll(genericPattern)) {
    allMatches.push({ file: match[1], line: parseInt(match[2]), col: parseInt(match[3]) });
  }
  for (const match of logs.matchAll(pyPattern)) {
    allMatches.push({ file: match[1], line: parseInt(match[2]), col: 1 });
  }

  for (const { file, line, col } of allMatches) {
    const key = `${file}:${line}`;
    if (seen.has(key)) continue;
    seen.add(key);

    // Resolve the path relative to the target app directory
    const absolutePath = path.isAbsolute(file)
      ? file
      : path.join(TARGET_APP_DIR, file);

    if (!fs.existsSync(absolutePath)) {
      console.log(`[ContextEnricher] File not found on disk: ${absolutePath}`);
      continue;
    }

    try {
      const fileContent = fs.readFileSync(absolutePath, 'utf-8');
      const lines = fileContent.split('\n');

      // Clamp the range so we don't go out of bounds
      const start = Math.max(0, line - 1 - CONTEXT_LINES);
      const end = Math.min(lines.length, line - 1 + CONTEXT_LINES + 1);

      // Build a snippet with line numbers, marking the error line with ">>>"
      const snippet = lines
        .slice(start, end)
        .map((content, idx) => {
          const lineNum = start + idx + 1;
          const isError = lineNum === line;
          const marker = isError ? `[ERROR LINE ${lineNum}]` : `line ${lineNum}:`;
          return `${marker} ${content}`;
        })
        .join('\n');

      results.push({ filePath: file, errorLine: line, errorColumn: col, snippet });

      console.log(`[ContextEnricher] Extracted ${end - start} lines from ${file} around line ${line}`);
    } catch (err: any) {
      console.error(`[ContextEnricher] Could not read file ${absolutePath}: ${err.message}`);
    }
  }

  return results;
}

/**
 * Formats the extracted code contexts into a string block
 * ready to be injected into an AI prompt.
 */
export function formatContextForPrompt(contexts: CodeContext[]): string {
  if (contexts.length === 0) return '';

  const blocks = contexts.map(ctx =>
    `File: ${ctx.filePath} (error at line ${ctx.errorLine}, column ${ctx.errorColumn})\n` +
    `\`\`\`\n${ctx.snippet}\n\`\`\``
  );

  return `\n\n=== SOURCE CODE CONTEXT ===\n${blocks.join('\n\n')}\n=== END CONTEXT ===`;
}
