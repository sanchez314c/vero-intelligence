# Build & Compile — VERO

Build system, compilation steps, platform-specific builds, and packaging.

## Build System Overview

VERO uses **Turborepo** for monorepo build orchestration with **pnpm workspaces** for dependency management.

### Build Tools

| Tool             | Purpose                                     | Version |
| ---------------- | ------------------------------------------- | ------- |
| Turborepo        | Build pipeline, caching, task orchestration | 1.12.0  |
| pnpm             | Package manager, workspace management       | 8.15.0  |
| TypeScript       | Type checking and compilation               | 5.3.3   |
| Next.js          | Frontend build and SSR                      | 14      |
| tsc              | Service package compilation                 | 5.3.3   |
| electron-builder | Desktop app packaging                       | (TBD)   |

## Build Commands

### Development Build

```bash
# Start all services in development mode
pnpm dev

# Specific services
pnpm dev:web          # Next.js frontend
pnpm dev:api          # API gateway
pnpm dev:desktop      # Electron desktop
```

### Production Build

```bash
# Build all packages and apps
pnpm build

# Build specific workspace
pnpm build --filter=@vero/web
pnpm build --filter=@vero/core
pnpm build --filter=@vero/auth
```

### Clean Build

```bash
# Clean all build outputs
pnpm clean

# Remove node_modules and rebuild
rm -rf node_modules
pnpm install
pnpm build
```

## Build Output Locations

```
apps/
├── web/
│   └── .next/              # Next.js build output
├── desktop/
│   └── dist/               # Electron main process build
│
packages/
├── core/
│   └── dist/               # Shared types/utilities
├── db/
│   └── dist/               # Database layers
├── ui/
│   └── dist/               # UI components
└── config/
    └── dist/               # Configuration schemas
│
services/
├── gateway/
│   └── dist/               # API gateway build
├── auth/
│   └── dist/               # Auth service build
├── case/
│   └── dist/               # Case service build
└── [all other services]/
    └── dist/               # Service builds
```

## Platform-Specific Builds

### Linux

```bash
# All-in-one launcher (development)
./run-source-linux.sh

# Production build
pnpm build

# Electron desktop (Linux)
pnpm build:desktop
# Output: apps/desktop/dist/
```

### macOS

```bash
# All-in-one launcher
./run-source-mac.sh

# Production build
pnpm build

# Electron desktop (macOS)
pnpm build:desktop
# Output: apps/desktop/dist/vero-mac.dmg
```

### Windows

```bash
# All-in-one launcher
run-source-windows.bat

# Production build
pnpm build

# Electron desktop (Windows)
pnpm build:desktop
# Output: apps/desktop/dist/vero-win.exe
```

## Electron Desktop Build

### Configuration

Electron build config in `apps/desktop/package.json`:

```json
{
  "main": "dist/main.js",
  "build": {
    "appId": "com.vero.app",
    "productName": "VERO",
    "directories": {
      "output": "dist"
    },
    "files": ["dist/**/*", "../web/.next/**/*"]
  }
}
```

### Build Steps

```bash
# 1. Build Next.js frontend
pnpm build --filter=@vero/web

# 2. Compile Electron main process
pnpm build:desktop

# 3. Package with electron-builder
cd apps/desktop
npx electron-builder
```

### Output Formats

| Platform | Output                                               |
| -------- | ---------------------------------------------------- |
| Linux    | `vero-linux-x64_64.AppImage`, `vero-linux-amd64.deb` |
| macOS    | `vero-mac.dmg`, `vero-mac.zip`                       |
| Windows  | `vero-win.exe`, `vero-win-portable.exe`              |

## Build Optimization

### Turborepo Caching

Turborepo caches build outputs locally in `node_modules/.cache/turbo`.

```bash
# View cache stats
pnpm build --dry-run

# Force rebuild (bypass cache)
pnpm build --force

# Clear cache
rm -rf node_modules/.cache/turbo
```

### Parallel Builds

Turborepo runs tasks in parallel by default. Control concurrency:

```bash
# Specific concurrency
pnpm build --concurrency=4

# Single-threaded
pnpm build --concurrency=1
```

### Incremental Builds

Only changed packages are rebuilt:

```bash
# Detects what changed
pnpm build --filter=@vero/web

# Build dependents
pnpm build --filter=@vero/core...
```

## TypeScript Compilation

### Type Checking

```bash
# Type check all packages
pnpm typecheck

# Type check specific package
pnpm typecheck --filter=@vero/web
```

### tsconfig.json

Root config extends to all packages:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "outDir": "./dist"
  }
}
```

### Source Maps

Source maps generated for all builds:

- JavaScript source maps for debugging
- Declaration maps for IDE navigation

## Code Splitting

### Next.js Splitting

Next.js automatically splits:

- Page-level chunks
- Component-level chunks
- Vendor chunks

### Service Splitting

Each NestJS service is bundled independently:

- `services/*/dist/main.js` — Entry point
- `services/*/dist/**/*.js` — Compiled modules

## Minification

### Frontend

Next.js minifies by default in production:

- Terser for JavaScript
- CSSNano for CSS

### Backend

No minification for NestJS services (Node.js doesn't benefit significantly).

## Environment-Specific Builds

### Development

```bash
NODE_ENV=development pnpm dev
```

Features:

- Hot reload for Next.js
- tsx for services (no compilation)
- Source maps enabled
- Debug logging

### Production

```bash
NODE_ENV=production pnpm build
```

Features:

- Optimized builds
- No source maps (unless explicitly enabled)
- Dead code elimination
- Compressed outputs

## Build Verification

### Health Checks

After build, verify services start:

```bash
# Start all services
./run-source-linux.sh

# Check health endpoints
curl http://localhost:47231/health
curl http://localhost:38451/health  # Auth
curl http://localhost:41973/health  # Case
# ... etc
```

### Smoke Tests

```bash
# Test frontend
curl http://localhost:51892

# Test API
curl http://localhost:47231/api/docs

# Test database connection
sqlite3 ./data/cases.db ".tables"
```

## Troubleshooting Builds

### Build Fails

```bash
# Clear all caches and rebuild
rm -rf node_modules
rm -rf .next
rm -rf */dist
pnpm install
pnpm build
```

### TypeScript Errors

```bash
# Type check with verbose output
pnpm typecheck --verbose

# Check specific file
npx tsc --noEmit services/gateway/src/main.ts
```

### Native Module Build Errors

```bash
# Rebuild native modules
pnpm rebuild

# Ensure build tools installed
sudo apt-get install build-essential python3  # Linux
xcode-select --install                          # macOS
```

### Electron Build Fails

```bash
# Check Node.js version (must match Electron requirements)
node --version  # Should be 20.x

# Rebuild Electron native modules
cd apps/desktop
npm rebuild

# Try with --no-sandbox (Linux)
pnpm dev:desktop -- --no-sandbox
```

## CI/CD Builds

### GitHub Actions (Planned)

Not yet implemented. Planned workflow:

1. Trigger on push to main/develop
2. Run `pnpm typecheck`
3. Run `pnpm lint`
4. Run `pnpm test`
5. Run `pnpm build`
6. Upload build artifacts
7. Deploy to staging

### Build Scripts

All build scripts in `infrastructure/scripts/`:

```bash
# Setup local build environment
./infrastructure/scripts/setup-local.sh
```

## Next Steps

- See [DEPLOYMENT.md](DEPLOYMENT.md) for deployment procedures
- See [DEVELOPMENT.md](DEVELOPMENT.md) for dev environment
- See [WORKFLOW.md](WORKFLOW.md) for CI/CD pipeline

---

_Last Updated: 2025-04-11_
