# Deployment — VERO

Deployment procedures, release process, and distribution.

## Deployment Targets

### Development

- Local machine with `pnpm dev`
- All services run locally on assigned ports

### Staging

- Single-server deployment
- Docker containerization (planned)
- Environment: staging.vero.example.com

### Production

- Multi-server deployment
- Load-balanced services
- Environment: app.vero.example.com

## Prerequisites

### System Requirements

**Minimum:**

- CPU: 4 cores
- RAM: 8GB
- Disk: 20GB (includes data storage)

**Recommended:**

- CPU: 8+ cores
- RAM: 16GB+
- Disk: 50GB+ SSD

### Software Requirements

- Node.js >= 20.0.0
- pnpm >= 8.0.0
- SQLite 3
- nginx (for reverse proxy)
- PM2 (for process management)

## Local Deployment

### Quick Start

```bash
# Clone repository
git clone https://github.com/sanchez314c/vero-intelligence.git
cd vero-intelligence

# Install dependencies
pnpm install

# Configure environment
cp packages/config/.env.example .env
nano .env  # Edit required variables

# Initialize databases
pnpm db:setup

# Start all services
./run-source-linux.sh
```

### Verify Deployment

```bash
# Check health endpoints
curl http://localhost:47231/health
curl http://localhost:47231/health/ready

# Check frontend
curl http://localhost:51892

# Check Swagger UI
curl http://localhost:47231/api/docs
```

## Server Deployment

### 1. Server Setup

```bash
# Update system
sudo apt-get update && sudo apt-get upgrade -y

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install pnpm
npm install -g pnpm

# Install PM2
sudo npm install -g pm2

# Install nginx
sudo apt-get install -y nginx
```

### 2. Deploy Application

```bash
# Clone repository
cd /var/www
sudo git clone https://github.com/sanchez314c/vero-intelligence.git
cd vero-intelligence

# Install dependencies
sudo pnpm install

# Build for production
sudo pnpm build

# Configure environment
sudo cp packages/config/.env.example .env
sudo nano .env  # Set production values

# Initialize databases
sudo pnpm db:setup
```

### 3. Configure PM2

Create `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [
    {
      name: "vero-gateway",
      script: "dist/main.js",
      cwd: "/var/www/vero-intelligence/services/gateway",
      env: {
        NODE_ENV: "production",
        PORT: 47231,
      },
    },
    {
      name: "vero-auth",
      script: "dist/main.js",
      cwd: "/var/www/vero-intelligence/services/auth",
      env: {
        NODE_ENV: "production",
        PORT: 38451,
      },
    },
    {
      name: "vero-case",
      script: "dist/main.js",
      cwd: "/var/www/vero-intelligence/services/case",
      env: {
        NODE_ENV: "production",
        PORT: 41973,
      },
    },
    // ... add all other services
    {
      name: "vero-web",
      script: "node_modules/.bin/next",
      args: "start -p 51892",
      cwd: "/var/www/vero-intelligence/apps/web",
      env: {
        NODE_ENV: "production",
        PORT: 51892,
      },
    },
  ],
};
```

Start services:

```bash
sudo pm2 start ecosystem.config.js
sudo pm2 save
sudo pm2 startup
```

### 4. Configure nginx

Create `/etc/nginx/sites-available/vero`:

```nginx
upstream vero_backend {
    server localhost:47231;
}

upstream vero_web {
    server localhost:51892;
}

server {
    listen 80;
    server_name app.vero.example.com;

    # Frontend
    location / {
        proxy_pass http://vero_web;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # API
    location /api/ {
        proxy_pass http://vero_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Health checks
    location /health {
        proxy_pass http://vero_backend/health;
    }
}
```

Enable site:

```bash
sudo ln -s /etc/nginx/sites-available/vero /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 5. SSL Certificate (Let's Encrypt)

```bash
# Install certbot
sudo apt-get install -y certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d app.vero.example.com

# Auto-renewal (certbot sets up cron job)
sudo certbot renew --dry-run
```

## Docker Deployment (Planned)

### Dockerfile

```dockerfile
# Multi-stage build
FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN npm install -g pnpm && pnpm install
COPY . .
RUN pnpm build

FROM node:20-alpine AS runtime
WORKDIR /app
COPY --from=builder /app/package.json ./
COPY --from=builder /app/pnpm-lock.yaml ./
RUN npm install -g pnpm && pnpm install --prod
COPY --from=builder /app/apps/web/dist ./apps/web/dist
COPY --from=builder /app/services/*/dist ./services/
EXPOSE 47231 51892
CMD ["pm2-runtime", "ecosystem.config.js"]
```

### Docker Compose

```yaml
version: "3.8"
services:
  gateway:
    build: .
    ports:
      - "47231:47231"
    environment:
      - NODE_ENV=production
    depends_on:
      - auth
      - case

  web:
    build: .
    ports:
      - "51892:51892"
    environment:
      - NODE_ENV=production
```

## Release Process

### Version Bump

```bash
# Update version in package.json
npm version patch  # or minor, major

# Update CHANGELOG.md
nano CHANGELOG.md

# Commit changes
git add .
git commit -m "chore: bump version to X.X.X"
git tag vX.X.X
```

### Deploy to Production

```bash
# Pull latest code
git pull origin main
git checkout vX.X.X

# Install dependencies
pnpm install

# Build
pnpm build

# Restart services
pm2 reload all

# Verify
pm2 logs
curl http://localhost:47231/health
```

### Rollback

```bash
# List PM2 processes
pm2 list

# Reload previous version
pm2 reload vero-gateway --update-env

# Or restart specific service
pm2 restart vero-gateway
```

## Environment Configuration

### Production .env

```bash
NODE_ENV=production
PORT=47231
FRONTEND_PORT=51892

# Secrets (use secure values)
JWT_SECRET=production-secret-min-32-chars-change-this
ZAI_API_KEY=production-api-key-here

# Database paths
DATA_PATH=/var/lib/vero/data

# Service URLs (if distributed)
AUTH_SERVICE_URL=http://localhost:38451
CASE_SERVICE_URL=http://localhost:41973
```

## Monitoring

### PM2 Monitoring

```bash
# Monitor all processes
pm2 monit

# View logs
pm2 logs

# Log specific app
pm2 logs vero-gateway

# Save logs
pm2 flush
```

### Health Checks

```bash
# Gateway
curl http://localhost:47231/health
curl http://localhost:47231/health/ready

# Individual services
curl http://localhost:38451/health  # Auth
curl http://localhost:41973/health  # Case
```

### Log Aggregation (Planned)

- ELK Stack (Elasticsearch, Logstash, Kibana)
- Or cloud service (Datadog, New Relic)

## Backup Strategy

### Database Backups

```bash
# Backup SQLite databases
cp -r /var/www/vero-intelligence/data /backup/vero-$(date +%Y%m%d)

# Automated backup script (cron)
0 2 * * * cp -r /var/www/vero-intelligence/data /backup/vero-$(date +\%Y\%m\%d)
```

### Configuration Backups

```bash
# Backup .env file
cp /var/www/vero-intelligence/.env /backup/.env-$(date +%Y%m%d)
```

## Scaling

### Horizontal Scaling

Run multiple instances of stateless services:

```bash
# Scale gateway to 4 instances
pm2 scale vero-gateway 4

# Use nginx load balancing
upstream vero_backend {
    server localhost:47231;
    server localhost:47232;
    server localhost:47233;
    server localhost:47234;
}
```

### Database Scaling

- SQLite: Limited scaling (single file)
- For production, consider PostgreSQL migration

## Security Hardening

### Firewall

```bash
# Allow only necessary ports
sudo ufw allow 22    # SSH
sudo ufw allow 80    # HTTP
sudo ufw allow 443   # HTTPS
sudo ufw enable
```

### Fail2Ban

```bash
# Install fail2ban
sudo apt-get install -y fail2ban

# Configure to protect against brute force
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

## Troubleshooting

### Service Won't Start

```bash
# Check logs
pm2 logs vero-gateway --lines 100

# Check port availability
lsof -i :47231

# Verify build
cd /var/www/vero-intelligence/services/gateway
ls -la dist/
```

### High Memory Usage

```bash
# Check PM2 memory usage
pm2 monit

# Restart memory-heavy service
pm2 restart vero-gateway

# Or configure max memory in ecosystem.config.js
max_memory_restart: '1G'
```

### Database Locked

```bash
# Check SQLite lock
lsof /var/www/vero-intelligence/data/*.db

# Restart service holding lock
pm2 restart vero-case
```

## Next Steps

- See [BUILD_COMPILE.md](BUILD_COMPILE.md) for build details
- See [WORKFLOW.md](WORKFLOW.md) for CI/CD
- See [TROUBLESHOOTING.md](TROUBLESHOOTING.md) for common issues

---

_Last Updated: 2025-04-11_
