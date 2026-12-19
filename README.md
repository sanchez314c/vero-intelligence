> **IN PROGRESS. USE AT YOUR OWN RISK.**
> This project is unfinished and changes without notice.

# VERO

**Adversarial Truth Discovery Platform**

> From the Greek ἀλήθεια ("unconcealment") — where truth emerges from the collision of ideas against the bedrock of evidence.

[![License](https://img.shields.io/badge/license-Proprietary-red.svg)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)]()
[![Node](https://img.shields.io/badge/Node-20%20LTS-green.svg)]()

---

## What Is VERO?

VERO is an AI-powered investigation platform that systematically challenges assumptions, synthesizes evidence from multiple sources, and surfaces the most coherent narrative from conflicting information.

It's built for intelligence analysts, investigators, and researchers who need to stress-test hypotheses, track evidence chains, and collaborate on complex cases in real time.

---

## Features

- **Adversarial Hypothesis Testing** — Four challenge modes: Devil's Advocate, Steelman, Socratic, and Assessment. AI attacks or defends arguments to expose weaknesses and blind spots.
- **Knowledge Graph** — D3-powered visual graph of entities, relationships, and connections with confidence scoring and path finding.
- **Evidence Management** — File upload with hash verification, chain of custody tracking, OCR/document parsing, and entity extraction.
- **AI Agent Orchestration** — Master/worker agent architecture using Z.AI GLM 4.7. Search, analyze, and synthesize agents run in parallel with real-time SSE progress updates.
- **Timeline Analysis** — Temporal event correlation with date-range queries, linked to evidence and entities.
- **Real-time Collaboration** — WebSocket-based multi-user workspaces with presence tracking and live activity feeds.
- **Full-text Search** — MiniSearch-powered unified search across cases, evidence, and entities with fuzzy matching and faceting.
- **Reports** — Export cases to PDF, HTML, or JSON with included visualizations.
- **Audit Trail** — Immutable audit log for every action in the system.

---

## Tech Stack

| Layer         | Technology                                       |
| ------------- | ------------------------------------------------ |
| Frontend      | Next.js 14, React 18, TypeScript, TailwindCSS    |
| State / Data  | TanStack Query, Zustand, Axios, Socket.IO client |
| Visualization | D3.js, Framer Motion                             |
| UI Primitives | Radix UI, Lucide React                           |
| Backend       | NestJS (microservices), TypeScript               |
| Database      | SQLite via better-sqlite3 (embedded, WAL mode)   |
| Graph DB      | Graphology (in-memory, JSON-persisted)           |
| Search        | MiniSearch (in-memory, JSON-persisted)           |
| Cache         | LRU Cache (in-memory)                            |
| AI            | Z.AI API, GLM 4.7                                |
| Auth          | JWT (access + refresh), Passport.js, bcrypt      |
| Build         | Turborepo, pnpm workspaces                       |
| Desktop       | Electron 28                                      |
| Validation    | Zod                                              |

---

## Quick Start

```bash
# Install dependencies
pnpm install

# Set up environment
cp .env.example .env
# Edit .env with your configuration

# Initialize databases
pnpm db:setup

# Start all services (development)
pnpm dev
```

Or use the all-in-one source launcher:

```bash
./run-source-linux.sh
```

This script clears ports, writes a fresh `.env`, creates data directories, and launches all 14+ microservices plus the Next.js frontend.

---

## Project Structure

```
vero-intelligence/
├── apps/
│   ├── web/            Next.js frontend application
│   ├── api/            API gateway (NestJS)
│   ├── desktop/        Electron desktop wrapper
│   └── workers/        Background job processors
├── packages/
│   ├── core/           Shared types, constants, utilities
│   ├── db/             Database layers (SQLite, Graphology, MiniSearch, LRU cache)
│   ├── ui/             Design system components
│   └── config/         Shared configuration
├── services/
│   ├── gateway/        HTTP gateway, Swagger, rate limiting (port 47231)
│   ├── auth/           JWT auth, RBAC, Passport strategies (port 38451)
│   ├── cases/          Case lifecycle management (port 41973)
│   ├── evidence/       File upload, OCR, entity extraction (port 39284)
│   ├── hypotheses/     Hypothesis versioning, confidence scoring (port 40562)
│   ├── graph/          Knowledge graph CRUD and traversal (port 38729)
│   ├── search/         Full-text and semantic search (port 46192)
│   ├── timeline/       Temporal event management (port 47845)
│   ├── collaboration/  WebSocket gateway, presence, sync (port 42318)
│   ├── notifications/  Multi-channel notification delivery (port 39475)
│   ├── adversarial/    AI adversarial reasoning engine (port 48921)
│   ├── agents/         AI agent orchestration (port 41256)
│   ├── reports/        PDF/HTML/JSON report generation (port 44851)
│   ├── audit/          Immutable audit logging (port 43127)
│   └── admin/          Admin panel service (port 45682)
├── infrastructure/
│   └── scripts/        Setup and utility scripts
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
└── data/               Runtime data directory (SQLite, graph JSON, uploads)
```

---

## Available Scripts

```bash
pnpm dev              # Start all services in development mode
pnpm dev:web          # Frontend only
pnpm dev:api          # API gateway only
pnpm build            # Build all packages and apps
pnpm test             # Run test suite
pnpm lint             # Lint all packages
pnpm typecheck        # TypeScript check across monorepo
pnpm db:migrate       # Run database migrations
pnpm db:seed          # Seed development data
pnpm db:reset         # Reset and re-seed databases
```

---

## Configuration

The primary env file is `.env` at the project root. Key variables:

```env
NODE_ENV=development
PORT=47231                    # Gateway port
FRONTEND_PORT=51892           # Next.js port
JWT_SECRET=...                # Change this in production
ZAI_API_KEY=...               # Z.AI API key (required for AI features)
ZAI_MODEL=glm-4.7
```

See [SETUP.md](./SETUP.md) for the full variable reference.

---

## API Documentation

When running in development, Swagger UI is available at:

```
http://localhost:47231/api/docs
```

Health check endpoint:

```
http://localhost:47231/health
```

---

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for a full breakdown of the system design, service communication, and data flow.

---

## License

Proprietary — All rights reserved.
