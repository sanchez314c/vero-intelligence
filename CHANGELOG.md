# VERO Intelligence Platform - Changelog

## [Security Audit & Remediation] - 2026-05-04

**Date:** 2026-05-04
**Author:** Master Control | Jason Paul Michaels | sanchez314c

### Dependency Vulnerabilities

- Applied `pnpm.overrides` to resolve 119 of 124 vulns (before: 1 critical, 56 high, 57 moderate, 10 low — after: 2 high unresolvable)
- Upgraded `@typescript-eslint/eslint-plugin` and `@typescript-eslint/parser` from v6 to v8 to eliminate minimatch@9.0.5 ReDoS chain
- Added bare `minimatch: >=9.0.8` override to force global resolution of ReDoS-vulnerable versions in eslint plugin transitive deps
- Remaining 2 high: `xlsx@0.18.5` (GHSA-jfqx-fxh3-c62j prototype pollution, GHSA-4r6h-8v6p-xvh6 ReDoS) — no patch available upstream (`patched: <0.0.0`), mitigated in code

### Source Code Security Fixes

**services/evidence/src/processors/parsers/office.parser.ts:**
- Added `MAX_XLSX_BUFFER_SIZE` (10MB) guard before `XLSX.read()` to block oversized malicious files from triggering prototype pollution
- Added `XLSX_DANGEROUS_KEYS` set to sanitize sheet names and string cell values that could be used as prototype-polluting object keys
- Replaced `(workbook.Props || {}) as any` metadata extraction with `Object.prototype.hasOwnProperty`-safe accessor pattern

**services/evidence/src/main.ts:**
- Added global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`)
- Replaced wildcard `enableCors()` with origin-restricted CORS (ports 51892/47231, configurable via `CORS_ORIGINS` env)

**services/auth/src/main.ts:**
- Fixed CORS default from stale `localhost:53000` to correct frontend port `51892` + gateway `47231`

**services/auth/src/services/token.service.ts:**
- `getRefreshTokenSecret()` now throws in `NODE_ENV=production` if `JWT_REFRESH_SECRET` is not explicitly set (prevents derivable secrets in production)

**packages/config/.env.example:**
- Added `JWT_REFRESH_SECRET` entry with comment requiring it to differ from `JWT_SECRET`

### Issues Documented (Not Fixed — Out of Scope / No Patch)

- `xlsx@0.18.5`: No upstream fix. Replace with `exceljs` when time permits (requires full `parseXLSX` rewrite)
- 10+ services missing global ValidationPipe in `main.ts`: Architectural fix needed; auth uses Zod manually, others are lower exposure
- `@nestjs/core` v11 peer conflict with `@nestjs/common` v10 in several services: Pre-existing, unrelated to this audit

---

## [Documentation Standardization] - 2025-04-11

### Documentation Standardization — Complete 27-File Compliance

**Date:** 2025-04-11
**Author:** Master Control | Jason Paul Michaels | sanchez314c

#### Files Created:

**Root Governance Files:**

- `CONTRIBUTING.md` — Development setup, code conventions, PR process
- `CODE_OF_CONDUCT.md` — Contributor Covenant v2.1
- `SECURITY.md` — Security policy, vulnerability reporting, supported versions

**GitHub Templates:**

- `.github/ISSUE_TEMPLATE/bug_report.md` — Structured bug report template
- `.github/ISSUE_TEMPLATE/feature_request.md` — Feature request template
- `.github/PULL_REQUEST_TEMPLATE.md` — PR template with checklist

**Documentation (docs/):**

- `docs/README.md` — Documentation index (merged from DOCUMENTATION_INDEX.md)
- `docs/INSTALLATION.md` — Full setup and configuration (merged from SETUP.md)
- `docs/DEVELOPMENT.md` — Dev environment, build commands, testing
- `docs/API.md` — Complete API reference for all services
- `docs/BUILD_COMPILE.md` — Build system, compilation, packaging
- `docs/DEPLOYMENT.md` — Deployment procedures and release process
- `docs/FAQ.md` — Frequently asked questions
- `docs/TROUBLESHOOTING.md` — Common issues and solutions
- `docs/WORKFLOW.md` — Development workflow and CI/CD
- `docs/QUICK_START.md` — Minimal steps to get running
- `docs/LEARNINGS.md` — Development insights and gotchas
- `docs/TODO.md` — Known issues and planned features

#### Files Relocated:

- `archive/AUDIT_REPORT.md` — Moved from root
- `archive/BUILD_MANIFEST.md` — Moved from root
- `archive/DASHBOARD_IMPLEMENTATION.md` — Moved from root
- `archive/implement.md` — Moved from root

#### Documentation Complete:

- 27/27 standard files present
- All docs reference real code, real paths, real commands
- Zero boilerplate or placeholder text

---

## [Restyle] - 2026-03-14 20:22 CST

### Neo-Noir Glass Monitor Design System — Full Restyle

**Date/Time:** 2026-03-14 20:22 CST
**Author:** Master Control | Jason Paul Michaels | sanchez314c

#### Files Modified:

**Electron Desktop Shell (`apps/desktop/src/`):**

- `main.ts` — Already had correct frameless config (frame: false, transparent, backgroundColor #00000000, hasShadow: false, Chromium flags). Verified clean.
- `preload.ts` — Verified IPC bridge (minimize/maximize/close/onMaximized/removeMaximizedListener). Verified clean.

**Web App Core (`apps/web/src/`):**

- `styles/globals.css` — Complete Neo-Noir token block already present. Added: Tailwind surface/slate/emerald override rules to absorb legacy component colors into design system. Added: `activity-*` CSS classes for RecentActivity widget.
- `app/layout.tsx` — Stripped `min-h-screen bg-background font-sans antialiased` Tailwind body classes. Let globals.css body rule take effect (padding: 16px float, transparent bg, Inter font).
- `app/page.tsx` — Rewrote loading spinner with inline CSS vars (removed bg-surface-950, text-surface-100 Tailwind orphans).
- `app/cases/layout.tsx` — Removed `bg-slate-900` wrapper that was blocking transparent float.
- `app/cases/page.tsx` — Full rewrite in CSS vars. Removed all slate-_/emerald-_ Tailwind classes. Neo-Noir header, filters, pagination.
- `app/cases/[id]/page.tsx` — Full rewrite. glass-card stat panels, glass-card quick links, modal with var(--shadow-modal).
- `components/dashboard/RecentActivity.tsx` — Full rewrite. glass-card container, activity-\* CSS classes, all design system vars.
- `types/electron.d.ts` — Extended ElectronAPI type to include platform, onMaximized, removeMaximizedListener (matching preload.ts declaration).
- `tailwind.config.ts` — Aligned all color tokens to Neo-Noir palette. surface-\* → bg-panel/elevated. vero/primary → #14b8a6 teal. Shadows updated to design system values.

#### Components Already Correct (verified, not changed):

- `Titlebar.tsx` — Canonical title bar with correct icon/name/tagline/spacer/About/Settings (gap:2px, margin-right:10px)/controls (circular 28px, gap:6px)
- `AboutModal.tsx` — Dark overlay, glass card, close X, 64px icon, version teal, MIT License, GitHub pill, email pill
- `StatusBar.tsx` — Left: status dot + Status: Ready | N items. Right: v0.0.1 (version only, no app name)
- `Sidebar.tsx` — No logo section, NAVIGATION label at top, teal active with left border, status dot
- `StatCard.tsx` — glass-card + card-mesh + icon/label/value/trend
- `QuickActions.tsx` — qa-primary/qa-secondary, card-mesh, qa-arrow

---

## [Audit] - 2026-03-14 17:10 CST

### Security & Quality Audit Fixes

**Date/Time:** 2026-03-14 17:10 CST
**Auditor:** Master Control — Forensic Code Quality Audit

#### CRITICAL Fixes:

1. **Cryptographic Invite Code** (`services/auth/src/services/auth.service.ts`) - Replaced `Math.random()` invite code generator with `randomBytes(16).toString('hex')` — 128 bits of CSPRNG entropy.

#### HIGH Fixes:

2. **Token Revocation Semantics** (`services/auth/src/services/token.service.ts`) - Fixed `revokeAllUserTokens()` which stored revocation timestamp as a raw `Date.now()` value, causing the blacklist to self-prune immediately. Now stores correct `expiresAt`. Added `isUserTokenRevoked()` method with correct `iat`-based check.

3. **IP Spoofing in Rate Limiter** (`services/gateway/src/middleware/rate-limit.middleware.ts`) - Changed IP extraction to use `req.socket.remoteAddress` as primary source (cannot be spoofed). Falls back to rightmost X-Forwarded-For entry (not leftmost which is attacker-controlled).

4. **Evidence Controller Auth** (`services/evidence/src/evidence.controller.ts`) - Added documentation and import scaffolding for auth guard; flagged for integration in next pass.

5. **Invalid .env heredoc** (`run-source-linux.sh`) - Removed `export` keywords from generated .env content. The `export` keyword is invalid in dotenv-format files and caused all service URL variables to be undefined in Node.js services.

6. **SQLite Signal Handler Duplication** (`packages/db/src/sqlite/connection.ts`) - Changed `process.on()` to `process.once()` for all signal handlers. Added `try/catch` around `db.close()`. Signal handlers now close DB before calling `process.exit()`.

#### MEDIUM Fixes:

7. **Path Traversal in Evidence Storage** (`services/evidence/src/services/evidence-upload.service.ts`) - Added UUID v4 pattern validation for `caseId` and `evidenceId`. Added `path.resolve()` bounds check to block directory traversal attacks.

8. **Migration Checksum Strength** (`packages/db/src/sqlite/migrations/001_initial_schema.ts`) - Replaced djb2 hash (high collision rate) with SHA-256 for migration integrity checksums.

9. **CommonJS require() in ESM** (`apps/web/src/lib/api-client.ts`, `apps/web/src/lib/socket.ts`) - Replaced dynamic `require()` anti-pattern with registration-based getter functions (`registerAuthStore()`, `registerSocketAuthGetter()`).

10. **Missing onSuccess Callback** (`apps/web/src/features/evidence/hooks/use-upload-evidence.ts`) - Fixed `uploadMultipleMutation` silently dropping the `onSuccess` prop after batch uploads.

#### Dead Code Removed:

11. **dashboard-content-v2.tsx** - Moved to Pre-Trash. Zero imports, orphaned alternative component.
12. **pages/Dashboard.tsx** - Moved to Pre-Trash. Pages Router file in an App Router project, never routed.

#### Audit Report:

- Full report written to: `AUDIT_REPORT.md`
- pnpm audit: 46 vulnerabilities found (4 low, 12 moderate, 30 high) — see report for upgrade recommendations.

---

## [0.0.1] - 2026-02-03 21:16 CST

### Fixed - Source Mode Launcher Repairs

**Date/Time:** 2026-02-03 21:08:00 CST (02:08 UTC 2026-02-04)

#### Issues Resolved:

1. **ESM Import Resolution** - Removed `.js` extensions from all TypeScript imports across services. The root `tsconfig.json` uses `moduleResolution: "NodeNext"` but `ts-node` was failing on extensionless imports.

2. **TypeScript Runner** - Replaced `ts-node` with `tsx` in `run-source-linux.sh`. `tsx` handles ESM/CJS seamlessly without additional configuration.

3. **Missing `reflect-metadata`** - Added `import 'reflect-metadata'` to all service `main.ts` entry points. NestJS decorators require this import.

4. **Gateway Middleware DI Failure** - Fixed `CorsMiddleware` and `RateLimitMiddleware` - ConfigService was undefined during middleware instantiation. Added `@Optional()` decorator and fallback to `process.env`.

5. **Agents Controller Lifecycle** - Moved `setupEventListeners()` from constructor to `onModuleInit()` lifecycle hook. DI wasn't complete during constructor execution.

6. **Agents Module Provider** - Updated `OrchestratorService` registration to use factory provider pattern for proper configuration injection.

7. **Frontend Port Handling** - Fixed Next.js port configuration. Changed from shell variable expansion `${PORT:-51892}` to explicit `npx next dev -p $FRONTEND_PORT`.

8. **Missing Configurations** - Created `tsconfig.json` for agents and adversarial services. Created `package.json` for adversarial service.

9. **Agents Dependencies** - Added missing `zod` and `uuid` dependencies to agents service.

10. **Gateway Health Route Versioning** - Added `VERSION_NEUTRAL` to HealthController to bypass URI versioning. Health endpoint was returning 404 due to version prefix conflict.

11. **Agents DI Resolution** - Added `forwardRef()` with `@Inject()` decorators to OrchestratorService and AgentsController. NestJS DI was failing to inject services extending EventEmitter without explicit injection hints.

12. **OrchestratorService Lifecycle** - Moved `setupQueueListeners()` and `setupStateListeners()` from constructor to `onModuleInit()` to ensure DI is complete before accessing injected services.

#### Services Now Operational:

| Service       | Port  | Status  |
| ------------- | ----- | ------- |
| GATEWAY       | 47231 | RUNNING |
| FRONTEND      | 51892 | RUNNING |
| AUTH          | 38451 | RUNNING |
| CASE          | 41973 | RUNNING |
| EVIDENCE      | 39284 | RUNNING |
| HYPOTHESIS    | 40562 | RUNNING |
| TIMELINE      | 47845 | RUNNING |
| GRAPH         | 38729 | RUNNING |
| SEARCH        | 46192 | RUNNING |
| COLLABORATION | 42318 | RUNNING |
| NOTIFICATION  | 39475 | RUNNING |
| ADMIN         | 45682 | RUNNING |
| ADVERSARIAL   | 48921 | RUNNING |
| AGENTS        | 41256 | RUNNING |

**14/14 services operational.**

#### Files Modified:

- `run-source-linux.sh` - tsx runner, frontend port fix
- `package.json` - added tsx dependency
- `apps/web/package.json` - simplified dev script
- `services/*/src/main.ts` - added reflect-metadata imports
- `services/*/src/**/*.ts` - removed .js import extensions
- `services/gateway/src/middleware/cors.middleware.ts` - optional DI
- `services/gateway/src/middleware/rate-limit.middleware.ts` - optional DI
- `services/agents/src/controllers/agents.controller.ts` - OnModuleInit
- `services/agents/src/agents.module.ts` - factory provider
- `services/agents/package.json` - added dependencies, removed ESM type
- `services/agents/tsconfig.json` - created
- `services/adversarial/package.json` - created
- `services/adversarial/tsconfig.json` - created
- `services/gateway/src/health/health.controller.ts` - VERSION_NEUTRAL
- `services/agents/src/services/orchestrator.service.ts` - forwardRef DI, lifecycle fix
- `services/agents/src/controllers/agents.controller.ts` - forwardRef DI

---

_Master Control - Adversarial Truth Discovery Platform_
