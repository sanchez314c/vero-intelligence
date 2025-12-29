# FAQ — VERO

Frequently asked questions about VERO (Adversarial Truth Discovery Platform).

## General

### What is VERO?

VERO is an AI-powered investigation platform that systematically challenges assumptions, synthesizes evidence from multiple sources, and surfaces the most coherent narrative from conflicting information. It's built for intelligence analysts, investigators, and researchers.

### What does VERO stand for?

From the Greek ἀλήθεια ("unconcealment") — where truth emerges from the collision of ideas against the bedrock of evidence.

### Is VERO open source?

Yes, licensed under MIT. See [LICENSE](../LICENSE).

### What are the system requirements?

- Node.js >= 20.0.0
- pnpm >= 8.0.0
- 4GB RAM minimum, 8GB recommended
- 20GB disk space minimum

## Installation & Setup

### How do I install VERO?

See [INSTALLATION.md](INSTALLATION.md) for complete setup instructions.

Quick start:

```bash
git clone https://github.com/sanchez314c/vero-intelligence.git
cd vero-intelligence
pnpm install
./run-source-linux.sh  # Linux
```

### Do I need a Z.AI API key?

Yes, for AI features (adversarial challenge, agent orchestration). Get one at https://api.z.ai. Set it as `ZAI_API_KEY` in your `.env` file.

### Can I run VERO without AI features?

Yes, but you'll need to mock or stub the AI-related services. The adversarial challenge and agent orchestration features won't work.

### How do I generate a JWT_SECRET?

Use a cryptographically secure random string (min 32 chars):

```bash
openssl rand -base64 32
```

## Usage

### How do I start VERO?

```bash
./run-source-linux.sh  # Linux/macOS
```

This launches all 14+ microservices and the Next.js frontend.

### What ports does VERO use?

See [INSTALLATION.md](INSTALLATION.md) for the complete port list. Key ports:

- Gateway: 47231
- Frontend: 51892
- Auth: 38451
- Case: 41973

### How do I access the API?

- Swagger UI: http://localhost:47231/api/docs (when running)
- Health check: http://localhost:47231/health

See [API.md](API.md) for complete API reference.

### How do I use the desktop app?

```bash
pnpm build:desktop
pnpm dev:desktop
```

On Linux, you may need `--no-sandbox` flag:

```bash
pnpm dev:desktop -- --no-sandbox
```

## Features

### What are the adversarial reasoning modes?

1. **STEELMAN** — Strengthens arguments, finds best interpretation
2. **DEVIL_ADVOCATE** — Attacks arguments, finds weaknesses
3. **SOCRATIC** — Asks probing questions only
4. **ASSESSMENT** — Balanced final evaluation with confidence score

### How does the knowledge graph work?

The knowledge graph uses Graphology (in-memory) with D3.js force-directed visualization. Nodes represent entities (Person, Organization, Location, Event, Document, Claim) and edges represent relationships between them.

### What evidence types are supported?

DOCUMENT, IMAGE, VIDEO, AUDIO, TEXT, LINK

### Does VERO support real-time collaboration?

WebSocket collaboration is planned but not yet implemented. The collaboration service skeleton exists at port 42318.

## Data & Storage

### Where is data stored?

In `./data/` directory:

- SQLite databases (cases.db, hypotheses.db, etc.)
- Evidence files (`./data/evidence/`)
- Graph JSON persistence (`./data/graph/`)

### Does VERO use an external database?

No, all databases are embedded:

- SQLite via better-sqlite3
- Graphology (in-memory + JSON)
- MiniSearch (in-memory + JSON)

### How do I backup my data?

```bash
# Backup entire data directory
cp -r ./data ./backup/data-$(date +%Y%m%d)
```

### Why does hypothesis data disappear on restart?

The hypothesis service defaults to `:memory:` database. To persist data, set `HYPOTHESIS_DB_PATH=./data/hypotheses.db` in your `.env` file.

## Development

### How do I contribute?

See [CONTRIBUTING.md](../CONTRIBUTING.md) for contribution guidelines.

### What's the tech stack?

See [TECHSTACK.md](TECHSTACK.md) for the complete breakdown.

### How do I run tests?

```bash
pnpm test
```

Currently, no tests exist (tests/ only .gitkeep). Tests need to be added.

### How do I debug?

**Frontend:** Chrome DevTools at http://localhost:51892

**Services:** Attach debugger to port 9229:

```bash
NODE_OPTIONS='--inspect' pnpm dev:api
```

**Desktop:** DevTools open automatically (or press Ctrl+Shift+I)

## Troubleshooting

### Port already in use

```bash
# Kill process on port
lsof -ti:47231 | xargs kill -9

# Or use the launcher which clears ports
./run-source-linux.sh
```

### pnpm install fails

```bash
# Clear cache
pnpm store prune

# Remove node_modules and reinstall
rm -rf node_modules
pnpm install
```

### Electron sandbox error (Linux)

```bash
# Enable user namespaces
sudo sysctl -w kernel.unprivileged_userns_clone=1

# Or use --no-sandbox
pnpm dev:desktop -- --no-sandbox
```

### Z.AI API connection failed

Verify your API key:

```bash
echo $ZAI_API_KEY
```

Test connection:

```bash
curl -X POST https://api.z.ai/v1/chat/completions \
  -H "Authorization: Bearer $ZAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"glm-4.7","messages":[{"role":"user","content":"test"}]}'
```

## Security

### Is VERO secure?

See [SECURITY.md](../SECURITY.md) for security policy. Key features:

- JWT authentication with 15min access tokens
- Role-based access control (ADMIN, ANALYST, VIEWER)
- Rate limiting on all endpoints
- SHA-256 hash verification for evidence
- Immutable audit log

### How do I report a vulnerability?

Email jason@jasonpaulmichaels.co with subject "Security Vulnerability - VERO". See [SECURITY.md](../SECURITY.md) for details.

## Production

### Can I deploy VERO to production?

Yes, but note:

- Gateway is currently a skeleton (services run standalone)
- Some features not yet implemented (WebSocket collaboration, reports)
- No external database scaling (SQLite is single-file)

See [DEPLOYMENT.md](DEPLOYMENT.md) for deployment procedures.

### Does VERO support Docker?

Docker configuration is planned but not yet implemented.

## Next Steps

- [Quick Start](QUICK_START.md) — Fastest path to running
- [Installation](INSTALLATION.md) — Complete setup
- [API Reference](API.md) — All endpoints
- [Troubleshooting](TROUBLESHOOTING.md) — Common issues

---

_Last Updated: 2025-04-11_
