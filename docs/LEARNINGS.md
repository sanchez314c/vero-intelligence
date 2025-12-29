# Learnings — VERO

Development insights, gotchas, and lessons learned during VERO development.

## Architecture Decisions

### Why Monorepo?

**Decision:** Use pnpm workspaces with Turborepo.

**Rationale:**

- Single dependency management across services
- Shared types and utilities prevent duplication
- Turborepo caching speeds up builds
- Easier code sharing between frontend/backend

**Trade-offs:**

- Larger git repository
- Slower initial clone
- More complex CI/CD

### Why Embedded Databases?

**Decision:** Use SQLite, Graphology, MiniSearch (all embedded).

**Rationale:**

- Zero infrastructure for development
- Easy local setup
- Fast for single-user scenarios
- Portable (data travels with app)

**Trade-offs:**

- Limited scaling (SQLite single-file)
- No multi-user concurrency (Graphology in-memory)
- Manual data backup required

**Lesson Learned:** For production, consider PostgreSQL for scaling.

### Why NestJS for Services?

**Decision:** Use NestJS for all 14+ microservices.

**Rationale:**

- Consistent architecture across services
- Built-in dependency injection
- Excellent TypeScript support
- Easy testing with mocks

**Trade-offs:**

- More boilerplate than Express
- Learning curve for developers new to NestJS

**Lesson Learned:** NestJS pays off for large microservice systems.

## Gotchas

### Hypothesis Service Memory Database

**Issue:** Hypothesis service defaults to `:memory:` database.

**Impact:** All hypothesis data lost on service restart.

**Fix:** Set `HYPOTHESIS_DB_PATH=./data/hypotheses.db` in `.env`.

**Lesson Learned:** Never default to `:memory:` in production code.

### Gateway Skeleton Implementation

**Issue:** Gateway imports are commented out. Services run standalone in dev.

**Impact:** No actual proxying in dev. Frontend calls services directly by port.

**Fix:** Uncomment and configure service modules in gateway.

**Lesson Learned:** Document skeleton code clearly to avoid confusion.

### Duplicate Services

**Issue:** `cases/`, `hypotheses/`, `notifications/` are alias variants of `case/`, `hypothesis/`, `notification/` running on offset ports.

**Impact:** Confusing service inventory. Double resource usage.

**Fix:** Remove duplicates or clarify purpose.

**Lesson Learned:** Avoid code duplication. If needed, document why.

### Evidence Upload Simulation

**Issue:** Evidence upload endpoint accepts JSON (base64 content), not actual multipart/form-data.

**Impact:** No real file handling in dev. Multer not integrated.

**Fix:** Integrate Multer for production file uploads.

**Lesson Learned:** Don't simulate core features in production code.

## Platform-Specific Surprises

### Linux Electron Sandbox

**Issue:** Electron fails with "Credentials.cc: Permission denied" on Linux.

**Fix:** Enable `kernel.unprivileged_userns_clone=1` or use `--no-sandbox` flag.

**Lesson Learned:** Document platform-specific requirements prominently.

### macOS Path Issues

**Issue:** Some macOS systems have path issues with Homebrew Node.js.

**Fix:** Always use `$(brew --prefix node)` in scripts.

**Lesson Learned:** Test on all target platforms early.

### Windows Line Endings

**Issue:** Git autocrlf corrupts shell scripts on Windows.

**Fix:** Set `core.autocrlf=false` in `.gitattributes`.

**Lesson Learned:** Always set `.gitattributes` for cross-platform projects.

## Performance Discoveries

### SQLite WAL Mode

**Discovery:** WAL (Write-Ahead Logging) mode significantly improves concurrent access.

**Implementation:** Enabled by default in better-sqlite3.

**Result:** Multiple services can read simultaneously while one writes.

### Graphology Force Simulation

**Issue:** Large graphs (1000+ nodes) cause slow rendering.

**Fix:** Implement pagination and lazy loading. Limit initial node load to 100.

**Lesson Learned:** Visualization needs pagination just like data lists.

### MiniSearch Indexing

**Discovery:** Re-indexing entire dataset on every change is slow.

**Fix:** Implement incremental indexing (add/remove documents only).

**Lesson Learned:** Search indexes need incremental updates for large datasets.

## Testing Gaps

### Zero Automated Tests

**Issue:** `tests/` directory contains only `.gitkeep` files.

**Impact:** No regression protection. Refactoring is risky.

**Fix:** Add unit tests, integration tests, e2e tests.

**Lesson Learned:** Never skip tests. Write tests alongside code.

### Manual Testing Only

**Issue:** All testing currently manual via Swagger UI and frontend.

**Impact:** Slow feedback loop. Bugs caught late.

**Fix:** Implement automated test suite with CI/CD.

**Lesson Learned:** Automated tests are essential for microservice systems.

## Security Considerations

### JWT Secret in .env

**Good:** Never committed to repository.

**Risk:** `.env` file might be accidentally committed.

**Mitigation:** Add `.env` to `.gitignore` (already done).

### Evidence Upload Validation

**Issue:** File type validation on MIME type only (easily spoofed).

**Fix:** Add magic number validation for file types.

**Lesson Learned:** Never trust client-provided MIME types.

### Rate Limiting Per Service

**Issue:** Rate limiting only at gateway (which is skeleton).

**Risk:** Direct service calls have no rate limit in dev.

**Fix:** Implement per-service rate limiting or enforce gateway routing.

**Lesson Learned:** Defense in depth requires multiple layers.

## Code Organization

### Shared Types Location

**Issue:** Types scattered across packages and services.

**Fix:** Consolidate in `packages/core/src/types/`.

**Lesson Learned:** Single source of truth for types prevents drift.

### Utility Function Duplication

**Issue:** Same utility functions in multiple services.

**Fix:** Move to `packages/core/src/utils/` and import.

**Lesson Learned:** DRY applies to backend code too.

## Documentation Gaps

### Outdated README

**Issue:** README referenced old commands and non-existent files.

**Fix:** Regular documentation updates with each release.

**Lesson Learned:** Documentation is code. Keep it synchronized.

### Missing API Docs

**Issue:** API.md didn't exist. Only Swagger UI for reference.

**Fix:** Generate comprehensive API.md from source code.

**Lesson Learned:** Multiple documentation formats serve different needs.

## Development Workflow

### Conventional Commits

**Adoption:** Using conventional commit format (`feat:`, `fix:`, etc.).

**Benefit:** Clearer change history. Easier changelog generation.

**Lesson Learned:** Enforce commit format via pre-commit hooks.

### Branch Naming

**Adoption:** `feature/`, `bugfix/`, `hotfix/` prefixes.

**Benefit:** Clear purpose of each branch.

**Lesson Learned:** Consistent branch names improve workflow clarity.

## Tooling Choices

### pnpm over npm/yarn

**Decision:** Use pnpm for workspace management.

**Benefit:** Faster installs, less disk space, strict dependencies.

**Lesson Learned:** pnpm workspaces are excellent for monorepos.

### Turborepo for Build Orchestration

**Decision:** Use Turborepo for build pipeline.

**Benefit:** Incremental builds, task caching, parallel execution.

**Lesson Learned:** Build caching saves significant time in monorepos.

### Zod for Validation

**Decision:** Use Zod schemas for DTO validation.

**Benefit:** Runtime type checking, excellent error messages.

**Lesson Learned:** Schema validation beats manual validation code.

## Future Improvements

### Database Migration

**Planned:** Migrate from SQLite to PostgreSQL for production scaling.

**Reason:** Better concurrency, multi-user support, replication.

### WebSocket Implementation

**Planned:** Implement Socket.IO gateway for collaboration service.

**Reason:** Real-time features currently skeleton only.

### Test Coverage

**Planned:** Achieve 80%+ test coverage.

**Reason:** Currently zero tests. Critical for regression protection.

### CI/CD Pipeline

**Planned:** Implement GitHub Actions workflow.

**Reason:** Automated testing, linting, deployment on every push.

## Communication

### Issue Template Adoption

**Adoption:** GitHub issue templates for bugs and features.

**Benefit:** Consistent bug reports with required information.

**Lesson Learned:** Templates improve issue quality significantly.

### PR Template Adoption

**Adoption:** GitHub PR template with checklist.

**Benefit:** Consistent PRs with all required checks.

**Lesson Learned:** Templates remind developers of requirements.

## Key Takeaways

1. **Never default to in-memory databases** — data loss on restart
2. **Document skeleton code clearly** — avoid confusion
3. **Write tests alongside code** — never skip tests
4. **Consolidate shared code** — types, utilities, configs
5. **Multiple security layers** — don't rely on single protection
6. **Platform testing early** — Linux/macOS/Windows differences matter
7. **Keep docs synchronized** — docs are code too
8. **Use workspace tools** — pnpm + Turborepo excellent for monorepos

---

_Last Updated: 2025-04-11_
