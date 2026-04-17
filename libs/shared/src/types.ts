export interface JwtPayload {
  sub: string;
  email: string;
  iat?: number;
  exp?: number;
}

export interface AuthTokens {
  accessToken: string;
}

export interface ProjectDto {
  id: string;
  name: string;
  repoPath: string;
  createdAt: string;
}

export interface PromptDto {
  id: string;
  projectId: string;
  text: string;
  hash: string;
  model: string;
  tool: string;
  createdAt: string;
}

export interface RunDto {
  id: string;
  promptId: string;
  projectId: string;
  label?: string;
  createdAt: string;
}

export interface GeneratedFileDto {
  id: string;
  runId: string;
  filePath: string;
  content: string;
  promptHash: string;
  injected: boolean;
  createdAt: string;
}

export interface LookupResult {
  hash: string;
  promptText: string;
  model: string;
  tool: string;
  runId: string;
  recordedAt: string;
}

export type FileDiffStatus = 'added' | 'removed' | 'modified' | 'unchanged';

export interface FileDiff {
  filePath: string;
  status: FileDiffStatus;
  patch: string;
  promptChanged: boolean;
}

export interface DiffResult {
  patch: string;
  promptChanged: boolean;
  runA: RunDto;
  runB: RunDto;
}

export interface RecordPayload {
  promptText: string;
  filePath: string;
  fileContent: string;
  label?: string;
}

export interface QueryResult {
  filePath: string;
  hashPrefix: string;
  prompt: PromptDto;
  run: RunDto;
}
