import * as https from 'https';
import * as http from 'http';
import * as os from 'os';
import * as fs from 'fs';
import * as path from 'path';

interface CliConfig {
  apiUrl: string;
  accessToken?: string;
  currentProjectId?: string;
}

interface RecordPayload {
  filePath: string;
  prompt: string;
  model: string;
  tool: string;
  content: string;
}

export interface FileInfo {
  hash: string;
  promptText: string;
  model: string;
  tool: string;
  runId: string;
  recordedAt: string;
}

function loadCliConfig(): CliConfig {
  const configFile = path.join(os.homedir(), '.promptdiff', 'config.json');
  if (!fs.existsSync(configFile)) return { apiUrl: 'http://localhost:3000' };
  return JSON.parse(fs.readFileSync(configFile, 'utf-8')) as CliConfig;
}

function request<T>(
  method: string,
  baseUrl: string,
  pathname: string,
  token: string | undefined,
  body?: unknown,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const url = new URL(pathname, baseUrl);
    const data = body ? JSON.stringify(body) : undefined;
    const options: http.RequestOptions = {
      hostname: url.hostname,
      port: url.port || (url.protocol === 'https:' ? 443 : 80),
      path: url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
      },
    };
    const transport = url.protocol === 'https:' ? https : http;
    const req = transport.request(options, (res) => {
      let raw = '';
      res.on('data', (chunk) => (raw += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(raw) as T;
          if ((res.statusCode ?? 0) >= 400) {
            reject(new Error(raw));
          } else {
            resolve(parsed);
          }
        } catch {
          reject(new Error(raw));
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

export class PopeyeClient {
  private cfg: CliConfig;

  constructor() {
    this.cfg = loadCliConfig();
  }

  get isConfigured(): boolean {
    return !!this.cfg.accessToken && !!this.cfg.currentProjectId;
  }

  get projectId(): string | undefined {
    return this.cfg.currentProjectId;
  }

  reload(): void {
    this.cfg = loadCliConfig();
  }

  async login(email: string, password: string, apiUrl: string): Promise<void> {
    const res = await request<{ accessToken: string }>(
      'POST', apiUrl, '/api/v1/auth/login', undefined,
      { email, password },
    );
    this.cfg = { ...this.cfg, accessToken: res.accessToken, apiUrl };
    this.saveCfg();
  }

  async register(email: string, password: string, apiUrl: string): Promise<void> {
    const res = await request<{ accessToken: string }>(
      'POST', apiUrl, '/api/v1/auth/register', undefined,
      { email, password },
    );
    this.cfg = { ...this.cfg, accessToken: res.accessToken, apiUrl };
    this.saveCfg();
  }

  async createProject(name: string, repoPath: string): Promise<string> {
    const res = await request<{ id: string }>(
      'POST', this.cfg.apiUrl, '/api/v1/projects',
      this.cfg.accessToken, { name, repoPath },
    );
    this.cfg = { ...this.cfg, currentProjectId: res.id };
    this.saveCfg();
    return res.id;
  }

  async record(payload: RecordPayload): Promise<{ runId: string; hash: string }> {
    const prompt = await request<{ id: string; hash: string }>(
      'POST',
      this.cfg.apiUrl,
      `/api/v1/projects/${this.cfg.currentProjectId}/prompts`,
      this.cfg.accessToken,
      { text: payload.prompt, model: payload.model, tool: payload.tool },
    );
    const run = await request<{ id: string }>(
      'POST',
      this.cfg.apiUrl,
      `/api/v1/prompts/${prompt.id}/runs`,
      this.cfg.accessToken,
      { label: `vscode-${new Date().toISOString()}` },
    );
    await request(
      'POST',
      this.cfg.apiUrl,
      `/api/v1/runs/${run.id}/files`,
      this.cfg.accessToken,
      {
        filePath: payload.filePath,
        content: payload.content,
        promptHash: prompt.hash,
        injected: false,
      },
    );
    return { runId: run.id, hash: prompt.hash };
  }

  async query(filePath: string): Promise<FileInfo | null> {
    try {
      return await request<FileInfo>(
        'GET',
        this.cfg.apiUrl,
        `/api/v1/files/lookup?path=${encodeURIComponent(filePath)}&projectId=${this.cfg.currentProjectId}`,
        this.cfg.accessToken,
      );
    } catch {
      return null;
    }
  }

  private saveCfg(): void {
    const dir = path.join(os.homedir(), '.promptdiff');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'config.json'), JSON.stringify(this.cfg, null, 2));
  }
}
