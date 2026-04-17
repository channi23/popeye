import { Command } from 'commander';
import chalk from 'chalk';
import { createClient } from '../utils/api-client';
interface FileDiff {
  filePath: string;
  status: 'added' | 'removed' | 'modified' | 'unchanged';
  patch: string;
  promptChanged: boolean;
}

function printPatch(patch: string): void {
  for (const line of patch.split('\n')) {
    if (line.startsWith('+') && !line.startsWith('+++')) {
      process.stdout.write(chalk.green(line) + '\n');
    } else if (line.startsWith('-') && !line.startsWith('---')) {
      process.stdout.write(chalk.red(line) + '\n');
    } else {
      process.stdout.write(line + '\n');
    }
  }
}

export function diffCommand(program: Command): void {
  program
    .command('diff')
    .description('Show diff between two generation runs')
    .requiredOption('-a, --run-a <runId>', 'Run ID A')
    .requiredOption('-b, --run-b <runId>', 'Run ID B')
    .action(async (opts: { runA: string; runB: string }) => {
      const client = createClient();
      try {
        const res = await client.get<FileDiff[]>('/api/v1/diff/runs', {
          params: { a: opts.runA, b: opts.runB },
        });
        const files = res.data;

        for (const f of files) {
          const statusColor =
            f.status === 'added'
              ? chalk.green
              : f.status === 'removed'
                ? chalk.red
                : f.status === 'modified'
                  ? chalk.yellow
                  : chalk.gray;

          console.log(statusColor(`\n[${f.status.toUpperCase()}] ${f.filePath}`));

          if (f.promptChanged) {
            console.log(chalk.yellow('  ⚠ PROMPT CHANGED'));
          }

          if (f.status !== 'unchanged') {
            printPatch(f.patch);
          }
        }

        if (files.length === 0) {
          console.log('No files differ between runs.');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error('Diff failed:', msg);
        process.exit(1);
      }
    });
}
