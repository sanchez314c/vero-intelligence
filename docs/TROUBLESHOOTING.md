# Troubleshooting — VERO

Common issues, error messages, solutions, and debugging tips.

## Installation Issues

### pnpm install fails with EACCES error

**Problem:** Permission denied when installing packages.

**Solution:**

```bash
# Fix npm permissions
mkdir -p ~/.npm-global
npm config set prefix '~/.npm-global'
export PATH=~/.npm-global/bin:$PATH

# Or use sudo (not recommended)
sudo pnpm install
```

### Native module build errors

**Problem:** Error building native modules (better-sqlite3, etc.).

**Solution:**

```bash
# Install build tools
sudo apt-get install build-essential python3  # Linux
xcode-select --install                          # macOS

# Rebuild native modules
pnpm rebuild
```

### Port already in use

**Problem:** Service fails to start with "EADDRINUSE" error.

**Solution:**

```bash
# Find process using port
lsof -ti:47231 | xargs kill -9

# Or use the launcher which clears ports
./run-source-linux.sh

# Or kill all Node processes
killall node
```

## Startup Issues

### Services fail to start

**Problem:** Some services don't start when running `pnpm dev`.

**Solution:**

```bash
# Check service logs
cd services/[service-name]
pnpm dev

# Verify .env file exists
cat .env

# Check port conflicts
lsof -i :[port-number]

# Clear all and restart
killall node
rm -rf node_modules
pnpm install
./run-source-linux.sh
```

### Frontend shows blank page

**Problem:** http://localhost:51892 loads but shows blank page.

**Solution:**

```bash
# Check Next.js build
cd apps/web
pnpm build

# Check for errors in browser console
# Open DevTools and look for errors

# Verify .env has FRONTEND_PORT
echo $FRONTEND_PORT

# Restart frontend
cd apps/web
pnpm dev
```

### Database not found

**Problem:** Error "SQLite database not found".

**Solution:**

```bash
# Initialize databases
pnpm db:setup

# Verify data directory exists
ls -la ./data/

# Create manually if needed
mkdir -p ./data
touch ./data/cases.db
```

## Runtime Issues

### JWT verification failed

**Problem:** API returns 401 Unauthorized with "JWT verification failed".

**Solution:**

```bash
# Verify JWT_SECRET is set
echo $JWT_SECRET

# Regenerate tokens
# Login again via /api/v1/auth/login

# Check token expiration
# Access tokens expire in 15 minutes
```

### Z.AI API connection timeout

**Problem:** Adversarial challenge or agents fail with timeout.

**Solution:**

```bash
# Verify API key
echo $ZAI_API_KEY

# Test API connection
curl -X POST https://api.z.ai/v1/chat/completions \
  -H "Authorization: Bearer $ZAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"glm-4.7","messages":[{"role":"user","content":"test"}]}'

# Increase timeout in .env
ZAI_AGENT_TIMEOUT=180000  # 3 minutes
```

### Evidence upload fails

**Problem:** File upload fails with "File too large" or "Invalid MIME type".

**Solution:**

```bash
# Check upload limits in .env
MAX_UPLOAD_SIZE=100MB

# Verify MIME type is allowed
# See docs/INSTALLATION.md for allowed types

# Check file size
ls -lh [file]
```

### Graph visualization not loading

**Problem:** Graph page shows blank or errors.

**Solution:**

```bash
# Check Graph service is running
curl http://localhost:38729/health

# Verify D3.js is loaded
# Check browser console for errors

# Clear browser cache
# Ctrl+Shift+R (hard refresh)
```

## Performance Issues

### High memory usage

**Problem:** Services using excessive memory.

**Solution:**

```bash
# Check memory usage
pm2 monit  # If using PM2
top | grep node

# Restart memory-heavy service
pm2 restart [service-name]

# Limit memory in ecosystem.config.js
max_memory_restart: '1G'
```

### Slow graph rendering

**Problem:** Knowledge graph takes long time to render.

**Solution:**

```bash
# Reduce node count
# Filter graph by case or date range

# Disable animations
# In GraphCanvas.tsx, disable force simulation

# Use pagination
# Limit nodes returned per query
```

### Database query slow

**Problem:** SQLite queries are slow.

**Solution:**

```bash
# Enable WAL mode
# Already enabled by default

# Add indexes
# In migration files, add missing indexes

# Vacuum database
sqlite3 ./data/cases.db "VACUUM;"
```

## Desktop App Issues

### Electron sandbox error (Linux)

**Problem:** "Credentials.cc: Permission denied" error.

**Solution:**

```bash
# Enable user namespaces
sudo sysctl -w kernel.unprivileged_userns_clone=1

# Or launch with --no-sandbox
pnpm dev:desktop -- --no-sandbox
```

### Desktop app won't launch

**Problem:** Nothing happens when running desktop app.

**Solution:**

```bash
# Verify build exists
ls -la apps/desktop/dist/

# Rebuild desktop app
pnpm build:desktop

# Check Electron logs
# Usually in ~/.config/vero/logs/
```

### Window controls not working

**Problem:** Minimize/maximize/close buttons don't work.

**Solution:**

```bash
# Verify preload script is loaded
# Check apps/desktop/src/preload.ts

# Check IPC handlers
# In apps/desktop/src/main.ts

# Verify frame is enabled
# In apps/desktop/src/main.ts, ensure frame: true
```

## Data Issues

### Hypothesis data lost on restart

**Problem:** Hypotheses disappear after restarting services.

**Solution:**

```bash
# Set database path in .env
HYPOTHESIS_DB_PATH=./data/hypotheses.db

# Restart hypothesis service
pm2 restart vero-hypothesis
```

### Evidence file corrupted

**Problem:** Evidence file can't be opened.

**Solution:**

```bash
# Verify file hash
sha256sum ./data/evidence/[file]

# Check chain of custody
# In evidence entity, verify custody events

# Re-upload evidence
# Delete and re-upload the file
```

### Graph data out of sync

**Problem:** Graph shows incorrect relationships.

**Solution:**

```bash
# Clear graph cache
rm -rf ./data/graph/*.json

# Restart graph service
pm2 restart vero-graph

# Rebuild graph from database
# POST /api/v1/graph/rebuild
```

## Debugging Tips

### Enable debug logging

```bash
# Set DEBUG environment variable
DEBUG=* pnpm dev

# For specific module
DEBUG=vero:* pnpm dev
```

### Check service health

```bash
# All services
for port in 47231 38451 41973 39284 40562 38729 47845 46192 42318 39475 45682 48921 41256; do
  curl -s http://localhost:$port/health || echo "Port $port: DOWN"
done
```

### View service logs

```bash
# If using PM2
pm2 logs
pm2 logs [service-name]

# If running directly
# Logs output to terminal
```

### Database inspection

```bash
# SQLite CLI
sqlite3 ./data/cases.db

# Common commands
.tables          # List tables
.schema          # Show schema
SELECT * FROM cases LIMIT 10;
.quit            # Exit
```

## Platform-Specific Issues

### Linux

**Problem:** Various permission issues.

**Solution:**

```bash
# Fix file permissions
chmod +x run-source-linux.sh
chmod +x infrastructure/scripts/*.sh

# Fix user namespaces
sudo sysctl -w kernel.unprivileged_userns_clone=1
```

### macOS

**Problem:** "command not found" errors.

**Solution:**

```bash
# Update shell PATH
export PATH=$PATH:/usr/local/bin

# Use Homebrew Node.js
brew install node
brew link node
```

### Windows

**Problem:** Path issues, script not found.

**Solution:**

```bash
# Use Git Bash or WSL
# Or use run-source-windows.bat

# Convert line endings
git config core.autocrlf false
git rm --cached -r .
git reset --hard
```

## Getting Help

If none of these solutions work:

1. Check [FAQ.md](FAQ.md) for common questions
2. Check [API.md](API.md) for correct API usage
3. Search [GitHub Issues](https://github.com/sanchez314c/vero-intelligence/issues)
4. Create a new issue with:
   - Error message (exact)
   - Steps to reproduce
   - Environment details (OS, Node version, etc.)
   - Logs if applicable

## Next Steps

- [FAQ](FAQ.md) — Frequently asked questions
- [Installation](INSTALLATION.md) — Setup guide
- [Development](DEVELOPMENT.md) — Dev environment

---

_Last Updated: 2025-04-11_
