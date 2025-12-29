# Development — VERO

Development environment setup, build commands, testing, and workflow.

## Dev Environment Setup

### Initial Setup

Follow [INSTALLATION.md](INSTALLATION.md) for complete setup.

### IDE Configuration

#### VS Code

Recommended extensions:

- ESLint
- Prettier
- TypeScript and JavaScript Language Features
- Tailwind CSS IntelliSense
- NestJS Snippets

#### Workspace Settings

Create `.vscode/settings.json`:

```json
{
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true,
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  }
}
```

## Build Commands

### Development Mode

```bash
# Start all services (14+ microservices + frontend)
pnpm dev

# Start with specific concurrency
turbo dev --concurrency 20

# Frontend only
pnpm dev:web

# API gateway only
pnpm dev:api

# Desktop app (requires build first)
pnpm dev:desktop
```

### Production Build

```bash
# Build all packages and apps
pnpm build

# Build specific package
pnpm build --filter=@vero/web

# Build desktop app
pnpm build:desktop
```

### Build Output Locations

```
apps/web/.next/           # Next.js build output
apps/desktop/dist/        # Electron main process build
packages/*/dist/          # Package build outputs
services/*/dist/          # Service build outputs
```

## Testing

### Run Tests

```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run tests for specific package
pnpm test --filter=@vero/core
```

### Test Coverage

```bash
# Generate coverage report
pnpm test:cov

# Current status: No tests exist (tests/ only .gitkeep)
# TODO: Add unit, integration, and e2e tests
```

## Code Quality

### Linting

```bash
# Lint all files
pnpm lint

# Auto-fix linting issues
pnpm lint:fix

# Lint specific package
pnpm lint --filter=@vero/web
```

### Type Checking

```bash
# Type check all TypeScript
pnpm typecheck

# Type check specific package
pnpm typecheck --filter=@vero/web
```

### Formatting

```bash
# Format all files
pnpm format

# Check formatting
pnpm format:check
```

## Project Structure

### Monorepo Layout

```
vero-intelligence/
├── apps/
│   ├── web/              # Next.js 14 frontend (React 18, TanStack Query)
│   ├── desktop/          # Electron 28 desktop wrapper
│   ├── api/              # NestJS API gateway (thin layer)
│   └── workers/          # Background job processors
├── packages/
│   ├── core/             # Shared types, constants, utilities, services
│   ├── db/               # SQLite, Graphology, MiniSearch layers
│   ├── ui/               # Design system components (@vero/ui)
│   └── config/           # Shared configuration, env validation
├── services/             # 14+ NestJS microservices
│   ├── gateway/          # API gateway, rate limiting, Swagger
│   ├── auth/             # JWT auth, RBAC, Passport.js
│   ├── case/             # Case lifecycle management
│   ├── evidence/         # File upload, OCR, entity extraction
│   ├── hypothesis/       # Hypothesis versioning, confidence scoring
│   ├── graph/            # Knowledge graph CRUD and traversal
│   ├── search/           # Full-text and semantic search
│   ├── timeline/         # Temporal event management
│   ├── collaboration/    # WebSocket gateway, presence, sync
│   ├── notification/     # Multi-channel notification delivery
│   ├── adversarial/      # AI adversarial reasoning engine
│   ├── agents/           # AI agent orchestration (SSE progress)
│   ├── reports/          # PDF/HTML/JSON report generation
│   ├── audit/            # Immutable audit logging
│   └── admin/            # Admin panel service
├── infrastructure/       # Setup scripts, Docker, deployment
├── tests/                # unit/, integration/, e2e/, fixtures/
├── data/                 # Runtime data (SQLite, uploads)
└── docs/                 # Documentation
```

### Key Files to Understand

**Entry Points:**

- `apps/web/src/app/page.tsx` — Frontend entry
- `apps/desktop/src/main.ts` — Electron main process
- `services/*/src/main.ts` — Service bootstrap
- `run-source-linux.sh` — All-in-one launcher

**Shared Types:**

- `packages/core/src/types/` — All TypeScript interfaces
- `packages/core/src/entities/` — Domain entities
- `packages/core/src/constants/` — App constants

**Configuration:**

- `packages/config/src/` — All config schemas
- `turbo.json` — Build pipeline
- `pnpm-workspace.yaml` — Workspace config

## Code Conventions

### TypeScript

- Strict mode enabled
- Interfaces for public APIs, types for internal
- Avoid `any` — use `unknown` when truly unknown
- Run `pnpm typecheck` before committing

### React/Next.js

- Functional components with hooks
- TanStack Query for server state
- Zustand for client state
- TailwindCSS for styling
- Framer Motion for animations

### NestJS

- Controller → Service → Repository pattern
- Use Zod schemas for DTOs
- Implement health check endpoints
- Use TypedRepository pattern

### File Naming

- Components: PascalCase (e.g., `GraphCanvas.tsx`)
- Services: PascalCase suffix (e.g., `GraphService.ts`)
- Utilities: camelCase (e.g., `formatDate.ts`)
- Constants: UPPER_SNAKE_CASE (e.g., `MAX_RETRIES`)
- Files: kebab-case for utilities, PascalCase for components

## Development Workflow

### Feature Development

1. Create feature branch: `git checkout -b feature/amazing-feature`
2. Make changes following conventions
3. Run `pnpm lint` and `pnpm typecheck`
4. Add tests (when test framework is added)
5. Build: `pnpm build`
6. Test locally: `pnpm dev`
7. Commit with conventional commit format
8. Push and create PR

### Commit Convention

```
feat: add adversarial hypothesis challenge engine
fix: resolve graph node deletion cascade issue
docs: update API documentation
refactor: consolidate evidence upload services
test: add unit tests for case service
chore: upgrade dependencies
```

### Branching Strategy

- `main` — Production code
- `develop` — Integration branch
- `feature/*` — Feature branches
- `bugfix/*` — Bug fixes
- `hotfix/*` — Production hotfixes

## Common Tasks

### Adding a New Service

1. Create in `services/new-service/`
2. Add to `run-source-linux.sh` service list
3. Add port to `.env.example`
4. Register in gateway if needed
5. Update docs/ARCHITECTURE.md

### Adding a New Frontend Route

1. Create in `apps/web/src/app/new-route/page.tsx`
2. Add navigation to `Sidebar.tsx` if needed
3. Add to docs/README.md screen inventory
4. Test responsive behavior

### Adding a Shared Type

1. Add to `packages/core/src/types/`
2. Export from `packages/core/src/index.ts`
3. Import in service/frontend: `import { Type } from '@vero/core'`
4. Run `pnpm typecheck`

### Adding Environment Variable

1. Add to `packages/config/.env.example`
2. Add schema to `packages/config/src/env.validation.ts`
3. Use via config service: `this.config.get('VAR_NAME')`
4. Document in docs/INSTALLATION.md

## Debugging

### Frontend Debugging

```bash
# Next.js dev server with debug logging
DEBUG=* pnpm dev:web

# Chrome DevTools
# Open http://localhost:51892 and use DevTools
```

### Service Debugging

```bash
# NestJS debug with source maps
NODE_OPTIONS='--inspect' pnpm dev:api

# Connect Chrome DevTools to localhost:9229
```

### Electron Debugging

```bash
# Enable DevTools in Electron
# Set ELECTRON_ENABLE_LOGGING=1
pnpm dev:desktop

# DevTools opens automatically (or press Ctrl+Shift+I)
```

### Database Inspection

```bash
# SQLite CLI
sqlite3 ./data/cases.db

# Common commands
.tables          # List tables
.schema          # Show schema
SELECT * FROM cases;  # Query data
.quit            # Exit
```

## Performance

### Build Performance

- Turborepo caches builds locally
- Use `pnpm build --force` to bypass cache
- Parallel builds with `--concurrency`

### Runtime Performance

- SQLite WAL mode for concurrent access
- In-memory Graphology for fast graph queries
- MiniSearch for full-text search
- LRU cache for frequently accessed data

### Monitoring

```bash
# Service health checks
curl http://localhost:47231/health
curl http://localhost:47231/health/ready

# Service status
curl http://localhost:38451/health  # Auth
curl http://localhost:41973/health  # Case
# ... etc for all services
```

## Next Steps

- Read [API.md](API.md) for API reference
- Read [ARCHITECTURE.md](ARCHITECTURE.md) for system design
- Read [WORKFLOW.md](WORKFLOW.md) for CI/CD and release process

---

_Last Updated: 2025-04-11_
