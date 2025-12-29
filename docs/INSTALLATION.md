# Installation — VERO

Complete installation guide for VERO (Adversarial Truth Discovery Platform).

## Prerequisites

### Required

- **Node.js** >= 20.0.0
- **pnpm** >= 8.0.0
- **Git** for cloning the repository

### Platform-Specific Requirements

#### Linux (Ubuntu 24.04+)

```bash
# Node.js via nvm (recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 20
nvm use 20

# pnpm
npm install -g pnpm

# System dependencies for native modules
sudo apt-get install build-essential python3

# Electron sandbox (optional, for desktop app)
sudo sysctl -w kernel.unprivileged_userns_clone=1
```

#### macOS (Sequoia+)

```bash
# Install Homebrew if not present
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Node.js
brew install node

# pnpm
npm install -g pnpm
```

#### Windows 11

```bash
# Install Node.js from https://nodejs.org/
# Install pnpm
npm install -g pnpm

# For Electron desktop: Windows Build Tools
npm install --global windows-build-tools
```

## Installation Steps

### 1. Clone Repository

```bash
git clone https://github.com/sanchez314c/vero-intelligence.git
cd vero-intelligence
```

### 2. Install Dependencies

```bash
pnpm install
```

This installs all monorepo dependencies using pnpm workspaces.

### 3. Configure Environment

```bash
# Copy example environment file
cp packages/config/.env.example .env

# Edit with your configuration
nano .env
```

### 4. Required Environment Variables

```bash
# Core
NODE_ENV=development
PORT=47231                          # Gateway port
FRONTEND_PORT=51892                  # Next.js port

# Authentication (REQUIRED - Min 32 chars)
JWT_SECRET=your-super-secret-key-min-32-chars-here

# AI Integration (REQUIRED for AI features)
ZAI_API_KEY=your-zai-api-key-here
ZAI_API_URL=https://api.z.ai/v1
ZAI_MODEL=glm-4.7
```

### 5. Initialize Databases

```bash
pnpm db:setup
```

This creates SQLite databases in `./data/` and runs initial migrations.

### 6. Verify Installation

```bash
# Run type checking
pnpm typecheck

# Run linting
pnpm lint

# Start development server
pnpm dev
```

You should see:

- Gateway running on http://localhost:47231
- Frontend running on http://localhost:51892
- 14+ microservices starting

## Quick Start (One-Line Launch)

For Linux/macOS, use the all-in-one launcher:

```bash
./run-source-linux.sh   # Linux
./run-source-mac.sh     # macOS
```

This script:

1. Clears all required ports
2. Writes a fresh `.env` file with random ports
3. Creates data directories
4. Launches all 14+ microservices
5. Launches the Next.js frontend

## Service Ports

The following ports are used by default (configurable in `.env`):

| Service       | Port  | Purpose                 |
| ------------- | ----- | ----------------------- |
| Gateway       | 47231 | API Gateway, Swagger UI |
| Frontend      | 51892 | Next.js dev server      |
| Auth          | 38451 | Authentication service  |
| Case          | 41973 | Case management         |
| Evidence      | 39284 | Evidence handling       |
| Hypothesis    | 40562 | Hypothesis testing      |
| Graph         | 38729 | Knowledge graph         |
| Timeline      | 47845 | Timeline analysis       |
| Search        | 46192 | Full-text search        |
| Collaboration | 42318 | WebSocket collaboration |
| Notification  | 39475 | Notifications           |
| Admin         | 45682 | Admin panel             |
| Adversarial   | 48921 | AI adversarial engine   |
| Agents        | 41256 | AI agent orchestration  |

## Data Directories

The following directories are created automatically:

```
./data/
├── cases.db           # SQLite case database
├── hypotheses.db      # SQLite hypothesis database
├── graph/             # Graphology JSON persistence
├── evidence/          # Uploaded evidence files
└── reports/           # Generated reports
```

## Troubleshooting

### Port Already in Use

```bash
# Kill process on specific port
lsof -ti:47231 | xargs kill -9

# Or use the launcher which clears ports automatically
./run-source-linux.sh
```

### pnpm Install Fails

```bash
# Clear pnpm cache
pnpm store prune

# Remove node_modules and reinstall
rm -rf node_modules
pnpm install
```

### Native Module Build Errors

```bash
# Rebuild native modules
pnpm rebuild

# Ensure build tools are installed
sudo apt-get install build-essential python3  # Linux
xcode-select --install                          # macOS
```

### Electron Sandbox Error (Linux)

```bash
# Enable user namespaces
sudo sysctl -w kernel.unprivileged_userns_clone=1

# Or launch with --no-sandbox flag
pnpm dev:desktop -- --no-sandbox
```

### Z.AI API Connection Failed

```bash
# Verify API key is set
echo $ZAI_API_KEY

# Test API connection
curl -X POST https://api.z.ai/v1/chat/completions \
  -H "Authorization: Bearer $ZAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"glm-4.7","messages":[{"role":"user","content":"test"}]}'
```

## Next Steps

- Read [QUICK_START.md](QUICK_START.md) for fastest path to running
- Read [DEVELOPMENT.md](DEVELOPMENT.md) for development setup
- Read [API.md](API.md) for API reference
- Visit http://localhost:47231/api/docs for Swagger UI (when running)

## Uninstallation

```bash
# Remove node_modules
pnpm clean

# Remove data directories
rm -rf ./data/

# Remove .env file
rm .env

# Or remove entire project directory
cd ..
rm -rf vero-intelligence
```

## Production Deployment

For production deployment, see [DEPLOYMENT.md](DEPLOYMENT.md).

---

_Last Updated: 2025-04-11_
