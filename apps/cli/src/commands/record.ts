import { Command } from 'commander';
import { readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import { createClient } from '../utils/api-client';
import { loadConfig } from '../utils/config';
import { injectComment } from '../utils/inject-comment';
interface PromptDto { id: string; hash: string }
interface RunDto { id: string }

export function recordCommand(program: Command): void {
  program
    .command('record <file>')
    .description('Record prompt → file link after vibe coding')
    .requiredOption('-m, --prompt <text>', 'Prompt text used to generate the file')
    .option('--model <model>', 'Model name (e.g. gpt-4, claude-3-5-sonnet)', 'unknown')
    .option('--tool <tool>', 'Tool used (e.g. cursor, copilot, aider)', 'unknown')
    .option('-l, --label <label>', 'Run label')
    .option('--inject', 'Inject hash comment into the file')
    .action(async (
      file: string,
      opts: { prompt: string; model: string; tool: string; label?: string; inject?: boolean },
    ) => {
      const cfg = loadConfig();
      if (!cfg.currentProjectId) {
        console.error('No project set. Run: pd use <projectId>');
        process.exit(1);
      }

      const filePath = resolve(file);

      let content: string;
      try {
        content = readFileSync(filePath, 'utf-8');
      } catch {
        console.error(`Cannot read file: ${filePath}`);
        process.exit(1);
      }

      const client = createClient();
      try {
        // Step 1: Create prompt
        const promptRes = await client.post<PromptDto>(
          `/api/v1/projects/${cfg.currentProjectId}/prompts`,
          { text: opts.prompt, model: opts.model, tool: opts.tool },
        );
        const prompt = promptRes.data;

        // Step 2: Create run
        const label = opts.label ?? `recorded-${new Date().toISOString()}`;
        const runRes = await client.post<RunDto>(
          `/api/v1/prompts/${prompt.id}/runs`,
          { label },
        );
        const run = runRes.data;

        // Step 3: Save file snapshot
        await client.post(
          `/api/v1/runs/${run.id}/files`,
          { filePath, content, promptHash: prompt.hash, injected: !!opts.inject },
        );

        // Step 4: Inject comment if requested
        if (opts.inject) {
          const updated = injectComment(content, filePath, prompt.hash);
          writeFileSync(filePath, updated);
          console.log(`Hash comment injected into ${file}`);
        }

        console.log(`Recorded. Run ID: ${run.id}  Hash: ${prompt.hash}`);
      } catch (err) {
        const msg =
          err instanceof Error && 'response' in err
            ? (err as NodeJS.ErrnoException & { response?: { data?: { message?: string } } }).response?.data?.message
            : err instanceof Error
              ? err.message
              : String(err);
        console.error('Record failed:', msg);
        process.exit(1);
      }
    });
}
