import { Command } from 'commander';
import axios from 'axios';
import { saveConfig, loadConfig } from '../utils/config';

export function loginCommand(program: Command): void {
  program
    .command('login')
    .description('Login and save JWT token')
    .requiredOption('-e, --email <email>', 'Email address')
    .requiredOption('-p, --password <password>', 'Password')
    .option('--url <url>', 'API base URL', 'http://localhost:3000')
    .action(async (opts: { email: string; password: string; url: string }) => {
      try {
        const res = await axios.post<{ accessToken: string }>(
          `${opts.url}/api/v1/auth/login`,
          { email: opts.email, password: opts.password },
        );
        saveConfig({ accessToken: res.data.accessToken, apiUrl: opts.url });
        console.log('Logged in. Token saved to ~/.promptdiff/config.json');
      } catch (err) {
        const msg = axios.isAxiosError(err) ? err.response?.data?.message : String(err);
        console.error('Login failed:', msg);
        process.exit(1);
      }
    });
}
