import { Command } from 'commander';
import { saveConfig } from '../utils/config';

export function useCommand(program: Command): void {
  program
    .command('use <projectId>')
    .description('Set active project for subsequent commands')
    .action((projectId: string) => {
      saveConfig({ currentProjectId: projectId });
      console.log(`Active project set to: ${projectId}`);
    });
}
