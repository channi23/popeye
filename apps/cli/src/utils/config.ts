import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

export interface CliConfig {
  apiUrl: string;
  accessToken?: string;
  currentProjectId?: string;
}

const CONFIG_DIR = join(homedir(), '.promptdiff');
const CONFIG_FILE = join(CONFIG_DIR, 'config.json');

export function loadConfig(): CliConfig {
  if (!existsSync(CONFIG_FILE)) {
    return { apiUrl: 'http://localhost:3000' };
  }
  return JSON.parse(readFileSync(CONFIG_FILE, 'utf-8')) as CliConfig;
}

export function saveConfig(config: Partial<CliConfig>): void {
  const existing = loadConfig();
  const merged = { ...existing, ...config };
  if (!existsSync(CONFIG_DIR)) mkdirSync(CONFIG_DIR, { recursive: true });
  writeFileSync(CONFIG_FILE, JSON.stringify(merged, null, 2));
}
