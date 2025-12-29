# Quick Start — VERO

Fastest path from clone to running VERO.

## Prerequisites

- Node.js >= 20.0.0
- pnpm >= 8.0.0
- Git

## 1. Clone Repository

```bash
git clone https://github.com/sanchez314c/vero-intelligence.git
cd vero-intelligence
```

## 2. Install Dependencies

```bash
pnpm install
```

## 3. Configure Environment

```bash
cp packages/config/.env.example .env
```

Edit `.env` and set these required variables:

```bash
JWT_SECRET=generate-a-secure-random-string-min-32-chars
ZAI_API_KEY=your-zai-api-key-here
```

## 4. Initialize Databases

```bash
pnpm db:setup
```

## 5. Start Application

**Linux:**

```bash
./run-source-linux.sh
```

**macOS:**

```bash
./run-source-mac.sh
```

**Windows:**

```bash
run-source-windows.bat
```

## 6. Verify Running

Open your browser:

- **Frontend**: http://localhost:51892
- **API Docs**: http://localhost:47231/api/docs
- **Health Check**: http://localhost:47231/health

You should see the VERO dashboard loading.

## What's Running?

The launcher starts 14+ microservices:

- **Gateway** (47231) — API gateway, Swagger UI
- **Auth** (38451) — Authentication service
- **Case** (41973) — Case management
- **Evidence** (39284) — Evidence handling
- **Hypothesis** (40562) — Hypothesis testing
- **Graph** (38729) — Knowledge graph
- **Timeline** (47845) — Timeline analysis
- **Search** (46192) — Full-text search
- **Collaboration** (42318) — Real-time collaboration
- **Notification** (39475) — Notifications
- **Admin** (45682) — Admin panel
- **Adversarial** (48921) — AI adversarial engine
- **Agents** (41256) — AI agent orchestration
- **Frontend** (51892) — Next.js web app

## Stop Application

Press `Ctrl+C` in the terminal running the launcher script.

All services will stop automatically.

## Next Steps

- Read [INSTALLATION.md](INSTALLATION.md) for detailed setup
- Read [API.md](API.md) for API reference
- Read [DEVELOPMENT.md](DEVELOPMENT.md) for dev environment

## Troubleshooting

**Port already in use?**

```bash
lsof -ti:47231 | xargs kill -9
```

**pNPM install fails?**

```bash
pnpm store prune
rm -rf node_modules
pnpm install
```

**Electron sandbox error (Linux)?**

```bash
sudo sysctl -w kernel.unprivileged_userns_clone=1
```

For more help, see [TROUBLESHOOTING.md](TROUBLESHOOTING.md).

---

_Last Updated: 2025-04-11_
