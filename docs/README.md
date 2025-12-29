# VERO Documentation

Welcome to the VERO (Adversarial Truth Discovery Platform) documentation. This index provides navigation to all project documentation.

## Quick Links

- [Quick Start](QUICK_START.md) — Fastest path from clone to running
- [Installation](INSTALLATION.md) — Full setup and configuration
- [Development](DEVELOPMENT.md) — Dev environment and workflow
- [API Reference](API.md) — Complete API documentation

## Root Documentation

| File                                        | Description                                        |
| ------------------------------------------- | -------------------------------------------------- |
| [README.md](../README.md)                   | Project overview, quick start, feature list        |
| [CLAUDE.md](../CLAUDE.md)                   | Claude Code agent instructions and project context |
| [AGENTS.md](../AGENTS.md)                   | Agent guidance and development commands            |
| [ARCHITECTURE.md](../ARCHITECTURE.md)       | Full system architecture and service design        |
| [CHANGELOG.md](../CHANGELOG.md)             | Version history and release notes                  |
| [CONTRIBUTING.md](../CONTRIBUTING.md)       | Contribution guidelines                            |
| [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md) | Community code of conduct                          |
| [SECURITY.md](../SECURITY.md)               | Security policy and vulnerability reporting        |
| [LICENSE](../LICENSE)                       | MIT License                                        |
| [VERSION_MAP.md](../VERSION_MAP.md)         | Version history and active version tracking        |

## Core Documentation

| File                                 | Description                                  |
| ------------------------------------ | -------------------------------------------- |
| [INSTALLATION.md](INSTALLATION.md)   | Prerequisites, setup steps, configuration    |
| [DEVELOPMENT.md](DEVELOPMENT.md)     | Dev environment, build commands, testing     |
| [API.md](API.md)                     | API endpoints, request/response formats      |
| [ARCHITECTURE.md](ARCHITECTURE.md)   | System architecture, component relationships |
| [TECHSTACK.md](TECHSTACK.md)         | Full technology stack breakdown              |
| [BUILD_COMPILE.md](BUILD_COMPILE.md) | Build system, compilation, packaging         |
| [DEPLOYMENT.md](DEPLOYMENT.md)       | Deployment procedures and release process    |
| [WORKFLOW.md](WORKFLOW.md)           | Development workflow and CI/CD               |
| [QUICK_START.md](QUICK_START.md)     | Minimal steps to get running                 |

## Reference Documentation

| File                                     | Description                       |
| ---------------------------------------- | --------------------------------- |
| [FAQ.md](FAQ.md)                         | Frequently asked questions        |
| [TROUBLESHOOTING.md](TROUBLESHOOTING.md) | Common issues and solutions       |
| [LEARNINGS.md](LEARNINGS.md)             | Development insights and gotchas  |
| [TODO.md](TODO.md)                       | Known issues and planned features |

## Product Documentation

| File             | Description                   |
| ---------------- | ----------------------------- |
| [PRD.md](PRD.md) | Product requirements document |

## Subdirectories

| Directory            | Purpose                                  |
| -------------------- | ---------------------------------------- |
| `docs/adr/`          | Architecture Decision Records            |
| `docs/api/`          | Detailed API reference documentation     |
| `docs/architecture/` | Detailed architecture diagrams and specs |
| `docs/guides/`       | Developer and user guides                |

## Key Config Files

| File                           | Description                      |
| ------------------------------ | -------------------------------- |
| `packages/config/.env.example` | Environment variable reference   |
| `.editorconfig`                | Editor configuration             |
| `.nvmrc`                       | Node.js version (20+)            |
| `.gitignore`                   | Git ignore patterns              |
| `pnpm-workspace.yaml`          | pnpm workspace configuration     |
| `turbo.json`                   | Turborepo pipeline configuration |
| `tsconfig.json`                | Root TypeScript configuration    |

## Scripts

| Script                                  | Platform | Description                                                   |
| --------------------------------------- | -------- | ------------------------------------------------------------- |
| `run-source-linux.sh`                   | Linux    | Full launcher: clears ports, writes .env, starts all services |
| `run-source-mac.sh`                     | macOS    | Source mode launcher                                          |
| `run-source-windows.bat`                | Windows  | Source mode launcher                                          |
| `infrastructure/scripts/setup-local.sh` | Any      | Local environment setup                                       |

## Project Structure Overview

```
vero-intelligence/
├── apps/
│   ├── web/          Next.js 14 frontend
│   ├── desktop/      Electron 28 desktop wrapper
│   ├── api/          API gateway (NestJS)
│   └── workers/      Background job processors
├── packages/
│   ├── core/         Shared types, constants, utilities
│   ├── db/           Database layers (SQLite, Graphology, MiniSearch)
│   ├── ui/           Design system components
│   └── config/       Shared configuration
├── services/         14+ NestJS microservices
├── data/             Runtime data (SQLite, uploads)
├── infrastructure/   Setup scripts
└── docs/             This documentation
```

## Getting Help

- **Issues**: [GitHub Issues](https://github.com/sanchez314c/vero-intelligence/issues)
- **Security**: jason@jasonpaulmichaels.co
- **Discussions**: [GitHub Discussions](https://github.com/sanchez314c/vero-intelligence/discussions)

---

_Last Updated: 2025-04-11_
