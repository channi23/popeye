import { Command } from 'commander';
import prompts from 'prompts';
import axios from 'axios';
import { resolve } from 'path';
import { saveConfig, loadConfig } from '../utils/config';

interface AuthResponse { accessToken: string }
interface ProjectResponse { id: string; name: string }

export function initCommand(program: Command): void {
  program
    .command('init')
    .description('Interactive setup: register/login + create project in one go')
    .option('--url <url>', 'API base URL', 'http://localhost:3000')
    .action(async (opts: { url: string }) => {
      const existing = loadConfig();
      console.log('\n  Welcome to Popeye\n');

      // Step 1: account
      const { mode } = await prompts({
        type: 'select',
        name: 'mode',
        message: 'Do you have an account?',
        choices: [
          { title: 'No — create one', value: 'register' },
          { title: 'Yes — log in', value: 'login' },
        ],
      });
      if (!mode) process.exit(0);

      const credentials = await prompts([
        { type: 'text', name: 'email', message: 'Email', initial: existing.accessToken ? '' : '' },
        { type: 'password', name: 'password', message: 'Password' },
      ]);
      if (!credentials.email || !credentials.password) process.exit(0);

      let token: string;
      try {
        const endpoint = mode === 'register' ? '/api/v1/auth/register' : '/api/v1/auth/login';
        const res = await axios.post<AuthResponse>(`${opts.url}${endpoint}`, {
          email: credentials.email,
          password: credentials.password,
        });
        token = res.data.accessToken;
        saveConfig({ accessToken: token, apiUrl: opts.url });
        console.log(`\n  Logged in as ${credentials.email}`);
      } catch (err) {
        const msg = axios.isAxiosError(err) ? JSON.stringify(err.response?.data) : String(err);
        console.error('\n  Auth failed:', msg);
        process.exit(1);
      }

      // Step 2: project
      const { projectChoice } = await prompts({
        type: 'select',
        name: 'projectChoice',
        message: 'Project setup',
        choices: [
          { title: 'Create new project', value: 'create' },
          { title: 'Use existing project ID', value: 'existing' },
        ],
      });
      if (!projectChoice) process.exit(0);

      if (projectChoice === 'existing') {
        const { projectId } = await prompts({
          type: 'text',
          name: 'projectId',
          message: 'Paste project ID',
        });
        if (!projectId) process.exit(0);
        saveConfig({ currentProjectId: projectId });
        console.log(`\n  Active project: ${projectId}`);
        printDone();
        return;
      }

      const { projectName } = await prompts({
        type: 'text',
        name: 'projectName',
        message: 'Project name',
        initial: require('path').basename(process.cwd()),
      });
      if (!projectName) process.exit(0);

      const repoPath = resolve(process.cwd());

      try {
        const res = await axios.post<ProjectResponse>(
          `${opts.url}/api/v1/projects`,
          { name: projectName, repoPath },
          { headers: { Authorization: `Bearer ${token}` } },
        );
        saveConfig({ currentProjectId: res.data.id });
        console.log(`\n  Project "${res.data.name}" created`);
        console.log(`  ID: ${res.data.id}`);
      } catch (err) {
        const msg = axios.isAxiosError(err) ? JSON.stringify(err.response?.data) : String(err);
        console.error('\n  Project creation failed:', msg);
        process.exit(1);
      }

      printDone();
    });
}

function printDone(): void {
  console.log('\n  Setup complete. You can now run:\n');
  console.log('    pd record <file> --prompt "your prompt here"\n');
}
