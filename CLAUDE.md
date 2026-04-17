# Popeye Project

## Overview
A NestJS REST API that tracks which AI prompt generated which code file.
Developers run `pd record` after vibe coding to link prompt → file.
They run `pd query --file <path>` to find what prompt wrote that file.
Core insight: embed a SHA-256 hash comment in generated files for traceability.

## Stack
- Backend: NestJS + TypeScript (strict mode)
- ORM: TypeORM with PostgreSQL
- Cache: Redis via @nestjs/cache-manager
- Auth: JWT + Passport (@nestjs/jwt, @nestjs/passport)
- CLI: Node.js with commander
- Monorepo: Nx workspace (apps/api, apps/cli, libs/shared)
- Runtime: Node 20+

## Common Commands
- `docker-compose -f infra/docker-compose.yml up -d` — start Postgres + Redis
- `nx serve api` — run API in dev mode (port 3000)
- `nx build api` — build API
- `nx test api` — run unit tests
- `nx test api --testFile=<path>` — run single test file
- `npm run cli` — run the CLI locally during dev
- `npx typeorm migration:generate -n <name>` — generate a migration

## Architecture
apps/api/src/
auth/          # JWT register/login, guards
projects/      # scopes all data per project
prompts/       # core: stores prompt text + SHA-256 hash
runs/          # one prompt can have multiple generation runs
files/         # snapshots of generated file content per run
diff/          # compares two runs, returns unified patch + promptChanged flag
hash/          # HashService: SHA-256 → 16-char prefix, shared utility
apps/cli/src/
commands/      # record, query, diff, login
utils/         # inject-comment.ts (embeds hash in file), api-client.ts
libs/shared/     # TypeScript interfaces shared between api and cli

Every entity has: id (uuid), createdAt (timestamp), and belongs to a project.
Relationship chain: Project → Prompt → Run → GeneratedFile

## NestJS Conventions
- Every module: module.ts, controller.ts, service.ts, entity.ts, dto.ts
- DTOs use class-validator decorators (@IsString, @IsNotEmpty, etc.)
- Controllers use @UseGuards(JwtAuthGuard) on all protected routes
- Services handle all business logic — controllers are thin
- HashService is a shared @Injectable() used by PromptsService
- Redis cache key format: `file:<projectId>:<filePath>`
- TypeORM repositories injected with @InjectRepository(Entity)

## TypeScript Rules

- Strict mode on — no implicit any, no non-null assertions without reason
- Named exports only, no default exports
- Interfaces in libs/shared/types.ts when used by both api and cli
- DTOs are classes (not interfaces) — class-validator requires it
- Entity columns: camelCase in code, snake_case in DB (TypeORM default)

## REST API Conventions

- All routes prefixed with /api/v1
- Auth routes: POST /api/v1/auth/register, POST /api/v1/auth/login
- Resource routes: /api/v1/projects/:pid/prompts, /api/v1/runs/:rid/files
- HTTP 201 for POST creates, 200 for GET, 204 for DELETE
- Error responses: { statusCode, message, error } (NestJS default)
- Diff endpoint: GET /api/v1/diff/runs?a=<runId>&b=<runId>

## The Hash Comment Format

When the CLI injects a comment into a generated file, format is:
  TypeScript/JS: // promptdiff:<16-char-hash> — DO NOT EDIT this line
  Python:        # promptdiff:<16-char-hash> — DO NOT EDIT this line
  Go:            // promptdiff:<16-char-hash> — DO NOT EDIT this line

The regex to extract it: /promptdiff:([a-f0-9]{16})/

## Rules

- NEVER hardcode secrets — use process.env, always check .env.example
- NEVER skip the JwtAuthGuard on routes that return user data
- NEVER store full file content in Redis — only hash → metadata
- ALWAYS run docker-compose up before starting the API (DB must exist)
- ALWAYS create a migration when changing an entity — do not use sync:true in prod
- When adding a new module, register it in app.module.ts imports
- The diff npm package is already installed — use createPatch() for unified diffs
- CLI commands read auth token from ~/.promptdiff/config.json
- Keep services under 150 lines — extract helper methods if longer

## Gotchas

- TypeORM with UUID primary keys: use @PrimaryGeneratedColumn('uuid')
- Redis cache TTL is in seconds: cache.set(key, value, 3600) = 1 hour
- The CLI is a separate app (apps/cli) — it does NOT import NestJS
- class-validator only works on class instances — use plainToInstance() in services if needed
- Nx build outputs to dist/ — the CLI binary points there
- Port 5432 must be free before docker-compose up (kill any local Postgres)


<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates. -->

## General Guidelines for working with Nx

- For navigating/exploring the workspace, invoke the `nx-workspace` skill first - it has patterns for querying projects, targets, and dependencies
- When running tasks (for example build, lint, test, e2e, etc.), always prefer running the task through `nx` (i.e. `nx run`, `nx run-many`, `nx affected`) instead of using the underlying tooling directly
- Prefix nx commands with the workspace's package manager (e.g., `pnpm nx build`, `npm exec nx test`) - avoids using globally installed CLI
- You have access to the Nx MCP server and its tools, use them to help the user
- For Nx plugin best practices, check `node_modules/@nx/<plugin>/PLUGIN.md`. Not all plugins have this file - proceed without it if unavailable.
- NEVER guess CLI flags - always check nx_docs or `--help` first when unsure

## Scaffolding & Generators

- For scaffolding tasks (creating apps, libs, project structure, setup), ALWAYS invoke the `nx-generate` skill FIRST before exploring or calling MCP tools

## When to use nx_docs

- USE for: advanced config options, unfamiliar flags, migration guides, plugin configuration, edge cases
- DON'T USE for: basic generator syntax (`nx g @nx/react:app`), standard commands, things you already know
- The `nx-generate` skill handles generator discovery internally - don't call nx_docs just to look up generator syntax


<!-- nx configuration end-->