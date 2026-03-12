# Contributing to VERO

First off, thanks for thinking about contributing to VERO! This is an adversarial truth discovery platform built with modern web technologies.

## Development Setup

### Prerequisites

- Node.js >= 20.0.0
- pnpm >= 8.0.0
- Linux/macOS/Windows (Electron on Linux requires `kernel.unprivileged_userns_clone=1` or `--no-sandbox`)

### Installation

```bash
# Clone the repo
git clone https://github.com/sanchez314c/vero-intelligence.git
cd vero-intelligence

# Install dependencies
pnpm install

# Set up environment
cp packages/config/.env.example .env
# Edit .env with your configuration (especially ZAI_API_KEY)

# Initialize databases
pnpm db:setup
```

### Development

```bash
# Start all services in development mode
pnpm dev

# Or use the all-in-one launcher (Linux)
./run-source-linux.sh

# Frontend only
pnpm dev:web

# API gateway only
pnpm dev:api
```

### Building

```bash
# Build all packages and apps
pnpm build

# Build desktop app
pnpm build:desktop
```

### Testing

```bash
# Run test suite
pnpm test

# Run tests in watch mode
pnpm test:watch
```

## Code Conventions

### TypeScript

- Use TypeScript 5.3.3 strict mode
- Interfaces for public APIs, types for internal
- Avoid `any` — use `unknown` when type is truly unknown
- Run `pnpm typecheck` before committing

### Formatting

- Prettier with project config (`.prettierrc`)
- Run `pnpm format` before committing
- 2-space indentation

### Linting

- ESLint with NestJS and React configs
- Run `pnpm lint` and fix all errors
- `pnpm lint:fix` for auto-fixable issues

### File Structure

- Monorepo with apps/, packages/, services/ structure
- Shared types in `packages/core/src/types/`
- Shared utilities in `packages/core/src/utils/`
- Feature code in respective `services/*/src/`

### Naming

- Components: PascalCase (e.g., `GraphCanvas.tsx`)
- Services/Controllers: PascalCase suffix (e.g., `GraphService.ts`)
- Utilities/functions: camelCase (e.g., `formatDate.ts`)
- Constants: UPPER_SNAKE_CASE (e.g., `MAX_RETRIES`)
- Files: kebab-case for utilities, PascalCase for components

### Services Pattern

- Each NestJS service has: controller, service, module, dto, entities
- Use Zod schemas for DTO validation
- Implement health check endpoint
- Use TypedRepository pattern for database access

## Pull Request Process

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Run tests (`pnpm test`)
5. Run linting (`pnpm lint`)
6. Run typecheck (`pnpm typecheck`)
7. Commit your changes (use conventional commits)
8. Push to your fork (`git push origin feature/amazing-feature`)
9. Open a Pull Request

### PR Template

Use `.github/PULL_REQUEST_TEMPLATE.md` when opening your PR.

### What We Look For

- Tests for new functionality
- Documentation updates (README, ARCHITECTURE.md, API.md)
- Clean commit history
- No breaking changes without discussion
- Performance considerations for large datasets

## Reporting Issues

Use `.github/ISSUE_TEMPLATE/bug_report.md` for bugs and `.github/ISSUE_TEMPLATE/feature_request.md` for feature requests.

## Code Review

All submissions require review. Maintainers will review within a few days. Be prepared to discuss design decisions and make revisions.

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

## Questions?

- Open an issue with the `question` label
- Check existing documentation in `docs/`
- Read `CLAUDE.md` for AI-assisted development context
