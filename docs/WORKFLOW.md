# Workflow — VERO

Development workflow, branching strategy, CI/CD, and release cycle.

## Development Workflow

### Overview

VERO follows a Git-based workflow with feature branches and PR reviews.

```
main (production)
  ↑
develop (integration)
  ↑
feature/* (feature branches)
bugfix/* (bug fixes)
hotfix/* (production fixes)
```

### Branching Strategy

#### main Branch

- Production-ready code only
- Tags for releases (v1.0.0, v1.1.0, etc.)
- Protected from direct commits

#### develop Branch

- Integration branch for features
- Next release candidate
- Should always be stable

#### Feature Branches

- Named: `feature/feature-name`
- Created from: `develop`
- Merged into: `develop` via PR

#### Bugfix Branches

- Named: `bugfix/bug-description`
- Created from: `develop`
- Merged into: `develop` via PR

#### Hotfix Branches

- Named: `hotfix/critical-issue`
- Created from: `main`
- Merged into: both `main` and `develop`

## Feature Development Workflow

### 1. Create Feature Branch

```bash
git checkout develop
git pull origin develop
git checkout -b feature/amazing-feature
```

### 2. Make Changes

- Write code following conventions (see [CONTRIBUTING.md](../CONTRIBUTING.md))
- Run tests: `pnpm test`
- Run linting: `pnpm lint`
- Run typecheck: `pnpm typecheck`

### 3. Commit Changes

Use conventional commit format:

```
feat: add adversarial hypothesis challenge engine
fix: resolve graph node deletion cascade issue
docs: update API documentation
refactor: consolidate evidence upload services
test: add unit tests for case service
chore: upgrade dependencies
```

### 4. Push to Origin

```bash
git push origin feature/amazing-feature
```

### 5. Create Pull Request

- Use PR template: `.github/PULL_REQUEST_TEMPLATE.md`
- Link to related issues
- Request review from maintainers

### 6. Address Feedback

- Make requested changes
- Push additional commits
- Mark conversations as resolved

### 7. Merge to Develop

- After approval, merge PR to `develop`
- Delete feature branch (optional)

## Release Workflow

### 1. Prepare Release

```bash
git checkout main
git pull origin main
git checkout develop
git pull origin develop
```

### 2. Update Version

```bash
# Update version in package.json
npm version patch  # or minor, major

# Update CHANGELOG.md
nano CHANGELOG.md
```

### 3. Create Release Branch

```bash
git checkout -b release/v1.0.0
```

### 4. Finalize Release

- Update version in all package.json files
- Update CHANGELOG.md with release notes
- Run full test suite: `pnpm test`
- Create production build: `pnpm build`

### 5. Merge Release

```bash
# Merge to main
git checkout main
git merge release/v1.0.0
git tag -a v1.0.0 -m "Release v1.0.0"

# Merge back to develop
git checkout develop
git merge release/v1.0.0
```

### 6. Push Release

```bash
git push origin main --tags
git push origin develop

# Delete release branch
git branch -d release/v1.0.0
```

## CI/CD Pipeline (Planned)

### GitHub Actions Workflow

**Triggers:** Push to main/develop, Pull Requests

**Steps:**

1. **Lint** — Run `pnpm lint`
2. **Type Check** — Run `pnpm typecheck`
3. **Test** — Run `pnpm test`
4. **Build** — Run `pnpm build`
5. **Security Scan** — Run `pnpm audit`
6. **Deploy** — Deploy to staging on develop merge

### Example Workflow File

```yaml
name: CI/CD

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - run: pnpm install
      - run: pnpm lint

  typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - run: pnpm install
      - run: pnpm typecheck

  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - run: pnpm install
      - run: pnpm test

  build:
    runs-on: ubuntu-latest
    needs: [lint, typecheck, test]
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - run: pnpm install
      - run: pnpm build

  security:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - run: pnpm install
      - run: pnpm audit
```

## Code Review Process

### Before PR

- Run `pnpm lint` and fix all issues
- Run `pnpm typecheck` and fix all errors
- Run `pnpm test` and ensure all pass
- Update documentation if needed
- Add/update tests for new functionality

### During Review

- Reviewer checks for:
  - Code quality and conventions
  - Test coverage
  - Documentation
  - Security implications
  - Performance considerations

### After Approval

- Squash commits if needed
- Merge to target branch
- Delete feature branch

## Versioning

VERO follows Semantic Versioning (SemVer):

- **MAJOR** (X.0.0): Breaking changes
- **MINOR** (0.X.0): New features, backward compatible
- **PATCH** (0.0.X): Bug fixes, backward compatible

### Pre-release Versions

- **alpha**: Initial development
- **beta**: Feature complete, testing needed
- **rc**: Release candidate, testing complete

## Release Schedule

### Current Schedule

- **Releases**: As needed (no fixed schedule)
- **Maintenance**: Ongoing bug fixes
- **Major Versions**: When breaking changes accumulate

### Future Planning

- Consider time-based releases (monthly/quarterly)
- LTS (Long Term Support) versions for production

## Deployment Stages

### Development

- Branch: `feature/*`
- Environment: Local
- Access: Local machine

### Staging

- Branch: `develop`
- Environment: Staging server
- Access: staging.vero.example.com

### Production

- Branch: `main`
- Environment: Production server
- Access: app.vero.example.com

## Rollback Procedure

### Quick Rollback

```bash
# Revert to previous commit
git revert HEAD

# Or checkout previous tag
git checkout v1.0.0

# Redeploy
pm2 reload all
```

### Full Rollback

```bash
# Rollback database
cp /backup/vero-[date]/data ./data/

# Rollback code
git checkout v1.0.0
pnpm install
pnpm build
pm2 reload all
```

## Code Quality Checks

### Pre-commit Hooks (Planned)

```bash
# Run before each commit
pnpm lint
pnpm typecheck
```

### Pre-push Hooks (Planned)

```bash
# Run before pushing
pnpm test
pnpm build
```

## Documentation Updates

### When to Update Docs

- New feature: Update README.md, API.md, ARCHITECTURE.md
- Breaking change: Update CHANGELOG.md, MIGRATIONS.md
- Bug fix: Update CHANGELOG.md
- Configuration change: Update INSTALLATION.md

### Documentation Review

- Docs reviewed alongside code
- Docs must pass same quality gates as code
- Inaccurate docs block PR merge

## Communication

### Channels

- **Issues**: [GitHub Issues](https://github.com/sanchez314c/vero-intelligence/issues)
- **Discussions**: [GitHub Discussions](https://github.com/sanchez314c/vero-intelligence/discussions)
- **Security**: jason@jasonpaulmichaels.co

### Release Announcements

- GitHub Releases for each version
- CHANGELOG.md for detailed notes
- GitHub Discussions for announcements

## Next Steps

- [CONTRIBUTING.md](../CONTRIBUTING.md) — Contribution guidelines
- [BUILD_COMPILE.md](BUILD_COMPILE.md) — Build system
- [DEPLOYMENT.md](DEPLOYMENT.md) — Deployment procedures

---

_Last Updated: 2025-04-11_
