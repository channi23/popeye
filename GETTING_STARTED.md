# Getting Started with Popeye

Track which AI prompt generated which code file.

---

## Prerequisites

- [Node.js 20+](https://nodejs.org)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (must be running)
- [Git](https://git-scm.com)

---

## Step 1 — Clone and install dependencies

```bash
git clone <repo-url>
cd popeye
npm install
```

---

## Step 2 — Start the database and cache

```bash
docker-compose -f infra/docker-compose.yml up -d
```

Wait a few seconds. Verify both containers are healthy:

```bash
docker-compose -f infra/docker-compose.yml ps
```

You should see `postgres` and `redis` both showing `(healthy)`.

---

## Step 3 — Start the API

```bash
npm exec nx serve api
```

API is ready when you see:

```
API running on http://localhost:3000
Swagger: http://localhost:3000/docs
```

> Keep this terminal open. Open a new terminal for the next steps.

---

## Step 4 — Build the CLI

```bash
npm exec nx build cli
```

---

## Step 5 — Run the setup wizard

```bash
npm run cli -- init
```

The wizard will ask you:

1. **Do you have an account?** — choose *No* to register, *Yes* to log in
2. **Email** — enter your email
3. **Password** — enter your password
4. **Project setup** — choose *Create new project*
5. **Project name** — auto-filled from your folder name, press Enter to confirm

When done you will see:

```
  Setup complete. You can now run:

    pd record <file> --prompt "your prompt here"
```

Your token and project are saved to `~/.promptdiff/config.json`. You won't need to repeat this step.

---

## Step 6 — Record a file after AI generates it

After you use an AI tool (Cursor, Copilot, Claude, etc.) to generate or modify a file, run:

```bash
npm run cli -- record path/to/file.ts --prompt "Describe what you asked the AI"
```

**Example:**

```bash
npm run cli -- record src/auth/auth.service.ts \
  --prompt "Write a JWT auth service with register and login endpoints"
```

**Optional flags:**

| Flag | Description | Example |
|------|-------------|---------|
| `--model` | AI model used | `--model claude-3-5-sonnet` |
| `--tool` | Tool used | `--tool cursor` |
| `--inject` | Embed a hash comment into the file | `--inject` |
| `--label` | Label this generation run | `--label "v2-refactor"` |

With `--inject`, a comment is added to the top of your file:

```ts
// promptdiff:1fcdc0dea0d4cd77 — DO NOT EDIT this line
```

This lets Popeye identify the file even if you move it.

---

## Step 7 — Query a file

Want to know which AI prompt wrote a specific file?

```bash
npm run cli -- query --file path/to/file.ts
```

**Example output:**

```
Prompt:   Write a JWT auth service with register and login endpoints
Model:    claude-3-5-sonnet
Tool:     cursor
Hash:     1fcdc0dea0d4cd77
Run ID:   f5c3ec52-4e19-40dc-bdec-691ee6ad17e8
Recorded: 2026-04-17T10:31:39.442Z
```

---

## Step 8 — Compare two generation runs (optional)

If you generated the same file twice with different prompts, compare the runs:

```bash
npm run cli -- diff --run-a <runId> --run-b <runId>
```

Run IDs are printed after each `pd record` call.

---

## Explore the API (optional)

Open the interactive API docs in your browser:

```
http://localhost:3000/docs
```

You can register, create projects, and browse all endpoints from there.

---

## Quick reference

| Command | What it does |
|---------|--------------|
| `npm run cli -- init` | First-time setup wizard |
| `npm run cli -- record <file> --prompt "..."` | Link a prompt to a file |
| `npm run cli -- query --file <path>` | Find what prompt wrote a file |
| `npm run cli -- diff --run-a <id> --run-b <id>` | Compare two runs |
| `npm run cli -- login -e <email> -p <pass>` | Log in again |
| `npm run cli -- use <projectId>` | Switch active project |

---

## VS Code Extension (recommended)

Install the extension for a zero-friction experience — no terminal commands needed after setup.

### Build and install

```bash
# From project root
npm exec nx build cli   # ensure CLI is built first
cd apps/vscode-extension
node build.js
```

Then in VS Code:
1. Open Command Palette → `Extensions: Install from VSIX...`
2. Or press `F5` inside the `apps/vscode-extension` folder to run in Extension Development Host

### What it does

| Feature | How it works |
|---------|-------------|
| **Auto-prompt on save** | When you save a file, Popeye asks "Was this AI-generated?" — one click to record |
| **Status bar badge** | Bottom-right shows `✓ Popeye` (tracked) or `⊘ Popeye` (not tracked) |
| **Hover annotation** | Hover over any tracked file → see prompt, model, tool, date inline |
| **Command: Record** | `Ctrl+Shift+P` → `Popeye: Record this file` |
| **Command: Query** | `Ctrl+Shift+P` → `Popeye: Who wrote this file?` |
| **Command: Setup** | `Ctrl+Shift+P` → `Popeye: Setup` — register/login + create project |

### Settings

In VS Code settings (`settings.json`):

```json
{
  "popeye.apiUrl": "http://localhost:3000",
  "popeye.autoPromptOnSave": true
}
```

---

## Stopping the project

```bash
# Stop the API: Ctrl+C in the API terminal

# Stop Docker containers
docker-compose -f infra/docker-compose.yml down
```

To also delete all stored data:

```bash
docker-compose -f infra/docker-compose.yml down -v
```
