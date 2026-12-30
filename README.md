# OpenStudia

A learning app built on installable content packs, with a small Fastify/SQLite backend for accounts and server-side data. A pack is a course or subject with levels, sections, Markdown theory, and authored or AI-generated test sets. Packs are fetched from a public manifest; each user's installed packs, test sets, attempts, practice sessions, and settings live on the server.

## Stack

- React 19 + TypeScript 6 + Vite 8
- TanStack Router + TanStack DB (local cache)
- Fastify 5 + `better-sqlite3` (SQLite WAL) + Zod contracts
- AI SDK + OpenAI-compatible provider
- shadcn/ui-style components on Radix + Tailwind CSS 4
- dnd-kit, react-markdown + remark-gfm, i18next
- Vite PWA, Vitest, Biome, pnpm workspaces

## Requirements

- Node.js 24+
- pnpm 10 via Corepack (`corepack enable`)

## Getting Started

```bash
corepack pnpm install
cp .env.example .env   # optional for local development; defaults work out of the box
corepack pnpm dev
```

- Frontend (Vite): http://localhost:5173
- Backend (Fastify): http://localhost:4000
- SQLite lives in `.data/openstudia.db` by default.

The first administrator is created on first start when the `users` table is empty (`ADMIN_EMAIL` / `ADMIN_PASSWORD`; defaults `admin@openstudia.local` / `openstudia_admin`). Registration is closed: the administrator creates users in **Settings → Users**.

### Importing an old Git sync snapshot

The old Git snapshot (`openstudia-data.json`) can be imported once into an account:

```bash
corepack pnpm import:snapshot path/to/openstudia-data.json --email admin@openstudia.local
```

## Scripts

| Command | Description |
| --- | --- |
| `corepack pnpm dev` | Start backend and frontend together. |
| `corepack pnpm dev:backend` | Start Fastify with watch mode. |
| `corepack pnpm dev:frontend` | Start Vite. |
| `corepack pnpm build` | Build backend (tsup) and frontend (Vite). |
| `corepack pnpm start` | Run the production backend (serves the built SPA). |
| `corepack pnpm check` | Biome, workspace typecheck, and tests. |
| `corepack pnpm typecheck` | Type-check all workspaces. |
| `corepack pnpm test` | Run frontend and backend Vitest suites. |
| `corepack pnpm import:snapshot` | Import an old Git sync snapshot into a user account. |

## App Structure

```text
workspaces/
  lib-contracts/              @openstudia/contracts: Zod schemas and API DTOs
  app-backend/
    src/
      main.ts                 server bootstrap
      app.ts                  Fastify routes, auth, static SPA
      db.ts                   SQLite migrations
      services.ts             users, sessions, state, encrypted AI keys
      import-snapshot.ts      one-time snapshot import
    tests/                    backend tests
  app-frontend/
    src/
      components/ui/          shadcn-style primitives
      contexts/               language, theme, PWA
      core/                   router, i18n, logger, env
      features/
        ai/                   provider client and errors
        api/                  typed API client
        auth/                 login, account, admin users
        packs/                pack schemas (re-export), install/update, AI generation, grading
        server/               server state autosave and conflict dialog
        storage/              TanStack DB cache, hydration, AI key memory cache
        subjects/             active-subject state
        theory/               Markdown renderer
      layouts/
      pages/
    public/content/           content packs
    public/locales/           UI translations (ru-RU, en-US)
Dockerfile                    single-container build
.env.example                  server and frontend build env template
```

## Routes

- `/subjects` — choose a subject; accessible without an active subject
- `/settings` — AI provider, data, appearance, account, and admin users
- `/catalog` — catalog of the active subject, grouped by type
- `/catalog/:entryId` — entry with Test, Cards, and Theory review
- `/catalog/:entryId/tests/:testSetId` — mode-specific runner
- `/theory/:entryId` — Markdown theory
- `/progress` — attempts for the active subject
- `/practice` — cross-topic essays and translations

## Accounts and Data

- Login uses an HttpOnly cookie session; passwords use `scrypt`.
- Administrators create, disable, and reset users; users cannot register themselves.
- Each user has one JSON app state on the server (settings, appearance, installed packs, test sets, attempts, practice sessions), revisioned for conflict detection.
- The frontend keeps TanStack DB/IndexedDB as a local cache, hydrates it from the server on login, and autosaves changes with a short debounce. Concurrent edits from another device show a conflict dialog.
- Logout clears the local cache so accounts do not share data on one device.
- The AI API key is encrypted on the server (AES-256-GCM) and loaded into memory after login; it is not part of the state, exports, logs, or generated tests.

## Content Packs

Add a folder under `workspaces/app-frontend/public/content/packs/<id>/` with `pack.json`, `theory/*.md`, and `tests/*.json`, then add the pack to `public/content/manifest.json`. Bump versions in both the manifest and `pack.json` when updating a pack. Theory and metadata use `theoryLanguage`; tasks and tests use `language`.

## AI Provider

The app supports any OpenAI-compatible endpoint: OpenAI, OpenRouter, Groq, Ollama / LM Studio, or a custom base URL. Provider setup requires verifying the API, choosing a model, testing the model, and then saving. Generation uses structured outputs validated with Zod, with one repair attempt. Because AI calls run in the browser, the provider must allow browser requests (CORS); local Ollama requires `OLLAMA_ORIGINS`.

## Deployment

A single Docker image builds both workspaces; Fastify serves `/api/*` and the built SPA from one process. SQLite lives on a persistent volume (`/data` in the image), healthcheck is `GET /api/health`, and production env vars are documented in `.env.example` (`APP_ORIGIN`, `SESSION_SECRET`, `APP_ENCRYPTION_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DATA_DIR`).
