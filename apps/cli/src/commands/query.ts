import { Command } from 'commander';
import { createClient } from '../utils/api-client';
import { loadConfig } from '../utils/config';
interface LookupResult {
  hash: string;
  promptText: string;
  model: string;
  tool: string;
  runId: string;
  recordedAt: string;
}

export function queryCommand(program: Command): void {
  program
    .command('query')
    .description('Find what prompt wrote a file')
    .requiredOption('--file <path>', 'File path to look up')
    .action(async (opts: { file: string }) => {
      const cfg = loadConfig();
      if (!cfg.currentProjectId) {
        console.error('No project set. Run: pd use <projectId>');
        process.exit(1);
      }

      const client = createClient();
      try {
        const res = await client.get<LookupResult>('/api/v1/files/lookup', {
          params: { path: opts.file, projectId: cfg.currentProjectId },
        });
        const r = res.data;
        console.log(`Prompt:   ${r.promptText}`);
        console.log(`Model:    ${r.model}`);
        console.log(`Tool:     ${r.tool}`);
        console.log(`Hash:     ${r.hash}`);
        console.log(`Run ID:   ${r.runId}`);
        console.log(`Recorded: ${r.recordedAt}`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error('Query failed:', msg);
        process.exit(1);
      }
    });
}
