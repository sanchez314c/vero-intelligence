# CLAUDE.md — Vero Intelligence

## Project Overview

Vero Intelligence is an adversarial truth discovery platform. AI-powered investigation tool that systematically challenges assumptions, synthesizes evidence, and surfaces coherent narratives from conflicting information. Built for intelligence analysts and researchers.

## Repository Structure

pnpm monorepo with Turborepo:

```
vero-intelligence/
├── apps/
│   ├── web/          Next.js 14 frontend
│   ├── api/          NestJS API gateway
│   ├── desktop/      Electron 28 desktop wrapper
│   └── workers/      Background processors
├── packages/
│   ├── core/         Shared types and utilities
│   ├── db/           SQLite, Graphology, MiniSearch layers
│   ├── ui/           Design system components
│   └── config/       Shared configuration
├── services/         14+ NestJS microservices
├── infrastructure/   Setup scripts
├── tests/            unit/, integration/, e2e/, fixtures/
├── docs/             Architecture, ADRs, guides
├── resources/        Icons and static assets
└── legacy/           Archived old versions
```

## Development Commands

```bash
# Install dependencies
pnpm install

# Start all services in development
pnpm dev

# Or use the all-in-one launcher (clears ports, writes .env, starts all services)
./run-source-linux.sh

# Frontend only
pnpm dev:web

# API gateway only
pnpm dev:api

# Build all
pnpm build

# Test suite
pnpm test

# Lint
pnpm lint

# TypeScript check
pnpm typecheck

# Database operations
pnpm db:migrate
pnpm db:seed
pnpm db:reset
```

## Tech Stack

| Layer         | Technology                                    |
| ------------- | --------------------------------------------- |
| Frontend      | Next.js 14, React 18, TypeScript, TailwindCSS |
| State         | TanStack Query, Zustand                       |
| Visualization | D3.js, Framer Motion                          |
| UI            | Radix UI, Lucide React                        |
| Backend       | NestJS microservices, TypeScript              |
| Database      | SQLite via better-sqlite3 (WAL mode)          |
| Graph DB      | Graphology (JSON-persisted)                   |
| Search        | MiniSearch (JSON-persisted)                   |
| AI            | Z.AI API, GLM 4.7                             |
| Auth          | JWT, Passport.js, bcrypt                      |
| Build         | Turborepo, pnpm workspaces                    |
| Desktop       | Electron 28                                   |

## Service Ports (hardcoded in run-source-linux.sh)

| Service       | Port  |
| ------------- | ----- |
| Gateway       | 47231 |
| Frontend      | 51892 |
| Auth          | 38451 |
| Case          | 41973 |
| Evidence      | 39284 |
| Hypothesis    | 40562 |
| Timeline      | 47845 |
| Graph         | 38729 |
| Search        | 46192 |
| Collaboration | 42318 |
| Notification  | 39475 |
| Admin         | 45682 |
| Adversarial   | 48921 |
| Agents        | 41256 |

## Environment Setup

1. `pnpm install`
2. Copy `packages/config/.env.example` to `.env`
3. Set `ZAI_API_KEY` for AI features
4. Run `./run-source-linux.sh` — auto-generates `.env` with all ports

## Electron Notes

- Desktop wrapper in `apps/desktop/`
- Always launch with `--no-sandbox` flag
- Chromium flags applied: `enable-transparent-visuals`, `disable-gpu-compositing`
- DevTools do NOT auto-open
- Build: `pnpm build:desktop` then `pnpm dev:desktop`

## Key Patterns

- Services communicate via HTTP (REST)
- WebSocket collaboration via Socket.IO on the collaboration service
- Auth via JWT access + refresh token pattern
- All AI calls route through Z.AI API using GLM 4.7
- Evidence files stored in `data/evidence/` at runtime
- SQLite databases in `data/` directory

## Author

J. Michaels (sanchez314c) — https://github.com/sanchez314c

---

_Last Updated: 2026-03-14_
