# Security Policy

## Supported Versions

Currently supported versions of VERO:

| Version | Supported          |
| ------- | ------------------ |
| 1.0.x   | :white_check_mark: |

## Reporting a Vulnerability

If you discover a security vulnerability in VERO, please report it responsibly.

### How to Report

Send an email to jason@jasonpaulmichaels.co with the subject line "Security Vulnerability - VERO".

Please include:

- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if known)

### What to Expect

- We will acknowledge receipt within 48 hours
- We will provide a detailed response within 7 days
- We will work with you to understand and resolve the issue
- We will notify you when the fix is deployed
- We will credit you in the release notes (unless you prefer anonymity)

### Do NOT

- Create public issues for security vulnerabilities
- Disclose vulnerabilities publicly before they are fixed
- Attempt to exploit the vulnerability beyond proof-of-concept

## Security Boundaries

VERO is designed as an adversarial truth discovery platform. Key security considerations:

### Authentication & Authorization

- JWT-based authentication with access (15min) and refresh (7d) tokens
- Role-based access control (ADMIN, ANALYST, VIEWER)
- Password hashing with bcrypt (12 salt rounds)
- Failed login tracking (5 attempts → 15min lockout)
- MFA support via TOTP (when enabled)

### Data Protection

- SQLite databases with embedded encryption (WAL mode)
- Evidence files stored locally with SHA-256 hash verification
- Chain-of-custody tracking for all evidence
- Immutable audit log for compliance

### API Security

- Rate limiting on all endpoints (100 req/min general, 10/min auth)
- Helmet security headers (CSP, HSTS, etc.)
- Zod validation on all DTOs
- Input sanitization to prevent injection attacks

### File Upload

- Max 100MB per file
- MIME type whitelist
- Path traversal protection
- Optional virus scanning support

### AI Integration

- Z.AI API calls made server-side only
- API keys stored in environment variables (never committed)
- Request/response logging for audit trail

### Known Limitations

- Gateway is currently a skeleton — services run standalone in dev
- Hypothesis service defaults to `:memory:` database (data loss on restart)
- WebSocket collaboration not yet implemented
- Some services lack proper auth guards (placeholder only)

## Security Best Practices for Deployment

### Environment Variables

```bash
# Required secrets
JWT_SECRET=... # Min 32 chars, cryptographically random
ZAI_API_KEY=... # Required for AI features

# Production settings
NODE_ENV=production
SESSION_SECURE=true # HTTPS-only cookies
MFA_ENABLED=true
```

### Infrastructure

- Run behind HTTPS in production
- Use reverse proxy (nginx/Apache) for SSL termination
- Enable firewalls to restrict service port access
- Regular security updates for Node.js and dependencies
- Run `pnpm audit` regularly

### Database

- Enable SQLite WAL mode for concurrent access
- Regular backups of `./data/` directory
- Encrypt backups at rest
- Use file permissions to restrict database access

### Monitoring

- Monitor failed login attempts
- Track unusual API activity
- Set up alerts for error rates
- Review audit logs regularly

## Dependency Security

We use `pnpm audit` to check for known vulnerabilities. Run regularly:

```bash
pnpm audit
pnpm audit fix
```

## Security-Related Configuration

Key configuration files for security:

- `packages/config/src/auth.config.ts` — JWT, passwords, MFA
- `packages/config/src/storage.config.ts` — File upload limits
- `services/gateway/src/` — Rate limiting, CSP, validation
- `packages/core/src/guards/` — Auth guards

## Disclosure Policy

We follow responsible disclosure:

- Verify and acknowledge within 48 hours
- Investigate and prioritize within 7 days
- Release fix within reasonable timeframe (typically 30 days)
- Credit reporters in release notes
- Maintain communication throughout process

## Security Changelog

Security fixes will be documented in CHANGELOG.md with security advisory links where applicable.

## Contact

For security questions not related to vulnerability disclosure:

- Email: jason@jasonpaulmichaels.co
- GitHub: https://github.com/sanchez314c/vero-intelligence

Thank you for helping keep VERO secure!
