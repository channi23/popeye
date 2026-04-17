import * as vscode from 'vscode';
import * as path from 'path';
import { PopeyeClient, FileInfo } from './api-client';

const client = new PopeyeClient();

// Cache: filePath → FileInfo so we don't hammer the API on every hover
const fileCache = new Map<string, FileInfo | null>();

export function activate(context: vscode.ExtensionContext): void {
  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBar.command = 'popeye.queryFile';
  context.subscriptions.push(statusBar);

  // Update status bar when active editor changes
  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      if (editor) updateStatusBar(statusBar, editor.document.uri.fsPath);
    }),
  );

  // Auto-prompt on save
  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument((doc) => {
      const cfg = vscode.workspace.getConfiguration('popeye');
      if (!cfg.get<boolean>('autoPromptOnSave')) return;
      if (!client.isConfigured) return;
      handleSave(doc, statusBar);
    }),
  );

  // Commands
  context.subscriptions.push(
    vscode.commands.registerCommand('popeye.recordFile', () => cmdRecord(statusBar)),
    vscode.commands.registerCommand('popeye.queryFile', () => cmdQuery()),
    vscode.commands.registerCommand('popeye.init', () => cmdInit()),
  );

  // Hover provider — all languages
  context.subscriptions.push(
    vscode.languages.registerHoverProvider('*', {
      async provideHover(document, position) {
        return buildHover(document, position);
      },
    }),
  );

  // Init status bar for current file
  if (vscode.window.activeTextEditor) {
    updateStatusBar(statusBar, vscode.window.activeTextEditor.document.uri.fsPath);
  }

  if (!client.isConfigured) {
    vscode.window
      .showInformationMessage('Popeye: Not set up yet.', 'Run Setup')
      .then((choice) => {
        if (choice === 'Run Setup') vscode.commands.executeCommand('popeye.init');
      });
  }
}

async function handleSave(
  doc: vscode.TextDocument,
  statusBar: vscode.StatusBarItem,
): Promise<void> {
  const filePath = doc.uri.fsPath;
  fileCache.delete(filePath); // invalidate cache on save

  // Don't nag for non-code files
  const skip = ['.json', '.md', '.lock', '.log', '.env', '.gitignore'];
  if (skip.some((ext) => filePath.endsWith(ext))) return;

  const existing = await client.query(filePath);
  if (existing) {
    updateStatusBar(statusBar, filePath);
    return; // already tracked — no need to ask
  }

  const choice = await vscode.window.showInformationMessage(
    `Popeye: Was "${path.basename(filePath)}" AI-generated?`,
    'Yes — Record it',
    'No',
    'Never ask for this file',
  );

  if (choice === 'Yes — Record it') {
    await cmdRecord(statusBar, filePath);
  }
  // "Never ask" could be stored in workspace state — keeping simple for now
}

async function cmdRecord(
  statusBar: vscode.StatusBarItem,
  preselectedPath?: string,
): Promise<void> {
  client.reload();
  if (!client.isConfigured) {
    const go = await vscode.window.showErrorMessage(
      'Popeye: Not set up. Run setup first.',
      'Run Setup',
    );
    if (go) vscode.commands.executeCommand('popeye.init');
    return;
  }

  const filePath =
    preselectedPath ?? vscode.window.activeTextEditor?.document.uri.fsPath;
  if (!filePath) {
    vscode.window.showErrorMessage('Popeye: No file open.');
    return;
  }

  const prompt = await vscode.window.showInputBox({
    prompt: 'What prompt did you give the AI?',
    placeHolder: 'e.g. Write a JWT auth service in NestJS with register and login',
    ignoreFocusOut: true,
  });
  if (!prompt) return;

  const model = await vscode.window.showInputBox({
    prompt: 'Which AI model? (optional)',
    placeHolder: 'e.g. claude-3-5-sonnet, gpt-4o — press Enter to skip',
    ignoreFocusOut: true,
  });

  const tool = await vscode.window.showInputBox({
    prompt: 'Which tool? (optional)',
    placeHolder: 'e.g. cursor, copilot, claude-code — press Enter to skip',
    ignoreFocusOut: true,
  });

  const doc = vscode.workspace.textDocuments.find((d) => d.uri.fsPath === filePath)
    ?? await vscode.workspace.openTextDocument(filePath);
  const content = doc.getText();

  await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: 'Popeye: Recording...' },
    async () => {
      try {
        const result = await client.record({
          filePath,
          prompt,
          model: model || 'unknown',
          tool: tool || 'unknown',
          content,
        });
        fileCache.delete(filePath);
        updateStatusBar(statusBar, filePath);
        vscode.window.showInformationMessage(
          `Popeye: Recorded. Hash: ${result.hash}`,
        );
      } catch (err) {
        vscode.window.showErrorMessage(`Popeye: Record failed — ${String(err)}`);
      }
    },
  );
}

async function cmdQuery(): Promise<void> {
  client.reload();
  const filePath = vscode.window.activeTextEditor?.document.uri.fsPath;
  if (!filePath) {
    vscode.window.showErrorMessage('Popeye: No file open.');
    return;
  }

  const info = await client.query(filePath);
  if (!info) {
    vscode.window.showInformationMessage('Popeye: This file is not tracked.');
    return;
  }

  const date = new Date(info.recordedAt).toLocaleString();
  vscode.window.showInformationMessage(
    `Prompt: "${info.promptText}" | Model: ${info.model} | Tool: ${info.tool} | ${date}`,
    { modal: true },
  );
}

async function cmdInit(): Promise<void> {
  const apiUrl =
    (await vscode.window.showInputBox({
      prompt: 'Popeye API URL',
      value: 'http://localhost:3000',
      ignoreFocusOut: true,
    })) ?? 'http://localhost:3000';

  const mode = await vscode.window.showQuickPick(
    [
      { label: 'Create new account', value: 'register' },
      { label: 'Log in to existing account', value: 'login' },
    ],
    { placeHolder: 'Do you have a Popeye account?' },
  );
  if (!mode) return;

  const email = await vscode.window.showInputBox({
    prompt: 'Email',
    ignoreFocusOut: true,
  });
  if (!email) return;

  const password = await vscode.window.showInputBox({
    prompt: 'Password',
    password: true,
    ignoreFocusOut: true,
  });
  if (!password) return;

  try {
    if (mode.value === 'register') {
      await client.register(email, password, apiUrl);
    } else {
      await client.login(email, password, apiUrl);
    }
  } catch (err) {
    vscode.window.showErrorMessage(`Popeye: Auth failed — ${String(err)}`);
    return;
  }

  const projectName = await vscode.window.showInputBox({
    prompt: 'Project name',
    value: vscode.workspace.workspaceFolders?.[0]?.name ?? 'my-project',
    ignoreFocusOut: true,
  });
  if (!projectName) return;

  const repoPath = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? process.cwd();

  try {
    const id = await client.createProject(projectName, repoPath);
    vscode.window.showInformationMessage(
      `Popeye: Setup complete! Project "${projectName}" (${id})`,
    );
  } catch (err) {
    vscode.window.showErrorMessage(`Popeye: Project creation failed — ${String(err)}`);
  }
}

async function updateStatusBar(
  statusBar: vscode.StatusBarItem,
  filePath: string,
): Promise<void> {
  if (!client.isConfigured) {
    statusBar.text = '$(question) Popeye';
    statusBar.tooltip = 'Popeye: Not set up — click to configure';
    statusBar.show();
    return;
  }

  const info = await getCached(filePath);
  if (info) {
    statusBar.text = `$(check) Popeye`;
    statusBar.tooltip = `Tracked by Popeye\nPrompt: ${info.promptText}\nModel: ${info.model} | Tool: ${info.tool}`;
    statusBar.color = new vscode.ThemeColor('statusBarItem.prominentForeground');
  } else {
    statusBar.text = `$(circle-slash) Popeye`;
    statusBar.tooltip = 'Not tracked — click to query';
    statusBar.color = undefined;
  }
  statusBar.show();
}

async function buildHover(
  document: vscode.TextDocument,
  _position: vscode.Position,
): Promise<vscode.Hover | undefined> {
  if (!client.isConfigured) return;

  const info = await getCached(document.uri.fsPath);
  if (!info) return;

  const date = new Date(info.recordedAt).toLocaleString();
  const md = new vscode.MarkdownString(
    `**Popeye — AI Provenance**\n\n` +
    `**Prompt:** ${info.promptText}\n\n` +
    `**Model:** ${info.model} &nbsp;|&nbsp; **Tool:** ${info.tool}\n\n` +
    `**Recorded:** ${date}\n\n` +
    `**Run ID:** \`${info.runId}\``,
  );
  md.isTrusted = true;
  return new vscode.Hover(md);
}

async function getCached(filePath: string): Promise<FileInfo | null> {
  if (fileCache.has(filePath)) return fileCache.get(filePath) ?? null;
  const info = await client.query(filePath);
  fileCache.set(filePath, info);
  return info;
}

export function deactivate(): void {
  fileCache.clear();
}
