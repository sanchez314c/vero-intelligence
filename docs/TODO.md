# TODO — VERO

Known issues, planned features, technical debt, and future work.

## Known Issues

### Critical

- [ ] **Hypothesis service defaults to `:memory:`** — All data lost on restart
  - **Fix:** Set `HYPOTHESIS_DB_PATH` in production config
  - **Priority:** HIGH

- [ ] **Gateway is skeleton** — Service modules commented out, no actual proxying
  - **Fix:** Uncomment and configure service modules
  - **Priority:** HIGH

- [ ] **Zero automated tests** — `tests/` only contains `.gitkeep` files
  - **Fix:** Add unit, integration, and e2e tests
  - **Priority:** CRITICAL

### High Priority

- [ ] **Evidence upload simulated** — No actual file handling (Multer not integrated)
  - **Fix:** Integrate Multer for multipart/form-data
  - **Priority:** HIGH

- [ ] **Collaboration WS not implemented** — Socket.IO gateway directory empty
  - **Fix:** Implement WebSocket gateway, presence, comments
  - **Priority:** HIGH

- [ ] **Reports service skeleton only** — No controller/service source
  - **Fix:** Implement PDF/HTML/JSON report generation
  - **Priority:** HIGH

- [ ] **Auth guards placeholder only** — JWT guard not applied to some endpoints
  - **Fix:** Apply @UseGuards(JwtAuthGuard) to all protected endpoints
  - **Priority:** HIGH

### Medium Priority

- [ ] **Duplicate services** — `cases/`, `hypotheses/`, `notifications/` alias variants
  - **Fix:** Remove duplicates or clarify purpose
  - **Priority:** MEDIUM

- [ ] **Admin panel stub** — Only health endpoint, no actual admin functionality
  - **Fix:** Implement user/org management
  - **Priority:** MEDIUM

- [ ] **Timeline ↔ Evidence links missing** — Architecture specifies, not implemented
  - **Fix:** Add evidence linkage to timeline events
  - **Priority:** MEDIUM

- [ ] **Graph analytics missing** — Centrality, pagerank, community detection mentioned but not implemented
  - **Fix:** Implement graph analytics methods
  - **Priority:** MEDIUM

- [ ] **Case title validation missing** — No explicit check if title missing
  - **Fix:** Add validation in case.controller.ts
  - **Priority:** MEDIUM

## Planned Features

### Core Features

- [ ] **ACH Matrix UI** — Analysis of Competing Hypotheses matrix visualization
  - **Status:** Data model exists, UI not implemented
  - **Effort:** 2-3 days

- [ ] **Confidence Score Visualization** — Visual confidence meter for hypotheses
  - **Status:** Component exists, needs refinement
  - **Effort:** 1 day

- [ ] **Chain of Custody UI** — Display evidence custody chain
  - **Status:** Backend implemented, UI not implemented
  - **Effort:** 2 days

- [ ] **Graph Mini-Map** — Overview minimap for large graphs
  - **Status:** Component skeleton exists
  - **Effort:** 1 day

### AI Features

- [ ] **Entity Extraction from Evidence** — Automatic NER from uploaded documents
  - **Status:** Architecture defined, not wired
  - **Effort:** 3-5 days

- [ ] **OCR for Scanned Documents** — Tesseract integration
  - **Status:** Architecture defined, not implemented
  - **Effort:** 2-3 days

- [ ] **Batch Evidence Processing** — Process multiple evidence items in parallel
  - **Status:** Architecture defined, not implemented
  - **Effort:** 2 days

### Collaboration Features

- [ ] **Real-Time Presence** — Show who's viewing current case
  - **Status:** Service skeleton exists
  - **Effort:** 3 days

- [ ] **Comments System** — Threaded comments on cases/evidence
  - **Status:** Service skeleton exists
  - **Effort:** 3 days

- [ ] **Activity Feed** — Live stream of actions in case
  - **Status:** Service skeleton exists
  - **Effort:** 2 days

- [ ] **Notification Center** — In-app notification bell with toast
  - **Status:** Component skeleton exists
  - **Effort:** 2 days

### Export Features

- [ ] **PDF Export** — Export case to PDF with visualizations
  - **Status:** Service skeleton exists
  - **Effort:** 3-4 days

- [ ] **HTML Export** — Export case to standalone HTML
  - **Status:** Service skeleton exists
  - **Effort:** 2-3 days

- [ ] **JSON Export** — Machine-readable full case export
  - **Status:** Service skeleton exists
  - **Effort:** 1 day

## Technical Debt

### Code Quality

- [ ] **Add TypeScript strict mode everywhere** — Some files have `any` types
  - **Effort:** 1-2 days

- [ ] **Standardize error handling** — Inconsistent error responses
  - **Effort:** 1 day

- [ ] **Remove console.log statements** — Debug logging in production code
  - **Effort:** 1 day

- [ ] **Consolidate duplicate utility functions** — Same functions in multiple services
  - **Effort:** 2 days

### Architecture

- [ ] **Implement actual service-to-service communication** — Currently standalone
  - **Effort:** 5-7 days

- [ ] **Add service discovery** — Dynamic service registration
  - **Effort:** 3 days

- [ ] **Implement request tracing** — Track requests across services
  - **Effort:** 2 days

- [ ] **Add circuit breakers** — Prevent cascading failures
  - **Effort:** 2 days

### Testing

- [ ] **Unit tests for all services** — Target: 80% coverage
  - **Effort:** 10-15 days

- [ ] **Integration tests for API endpoints** — Critical path coverage
  - **Effort:** 5-7 days

- [ ] **E2E tests for frontend** — Critical user flows
  - **Effort:** 5-7 days

- [ ] **Performance tests** — Load testing for services
  - **Effort:** 3-5 days

### Documentation

- [ ] **API documentation for all endpoints** — Partially complete
  - **Effort:** 2 days

- [ ] **Architecture decision records (ADRs)** — Document key decisions
  - **Effort:** 3-5 days

- [ ] **Developer onboarding guide** — Step-by-step setup
  - **Effort:** 2 days

- [ ] **User documentation** — End-user guides for features
  - **Effort:** 5-7 days

## Infrastructure

### CI/CD

- [ ] **GitHub Actions workflow** — Automated testing, linting, build
  - **Effort:** 2-3 days

- [ ] **Docker containerization** — Dockerfile and docker-compose
  - **Effort:** 2-3 days

- [ ] **Automated deployment** — Staging/production deploy scripts
  - **Effort:** 3-5 days

### Monitoring

- [ ] **Service health monitoring** — Automated health checks
  - **Effort:** 2 days

- [ ] **Log aggregation** — Centralized logging (ELK or cloud)
  - **Effort:** 3 days

- [ ] **Performance monitoring** — APM integration (Datadog/New Relic)
  - **Effort:** 2-3 days

- [ ] **Error tracking** — Sentry integration
  - **Effort:** 1 day

### Security

- [ ] **Security audit** — Third-party security review
  - **Effort:** External, 1-2 weeks

- [ ] **Penetration testing** — Ethical hacking assessment
  - **Effort:** External, 1 week

- [ ] **Dependency scanning** — Automated vulnerability scanning
  - **Effort:** 1 day

- [ ] **Rate limiting per service** — Not just gateway
  - **Effort:** 2 days

## Performance

### Database

- [ ] **Database query optimization** — Add missing indexes
  - **Effort:** 2-3 days

- [ ] **Connection pooling** — For SQLite migration to PostgreSQL
  - **Effort:** 2 days

- [ ] **Query result caching** — Redis or similar
  - **Effort:** 3 days

### Frontend

- [ ] **Code splitting** — Reduce initial bundle size
  - **Effort:** 2 days

- [ ] **Image optimization** — Lazy loading, compression
  - **Effort:** 1 day

- [ ] **Service worker caching** — Offline support
  - **Effort:** 2-3 days

## Refactoring

### Services

- [ ] **Extract common service patterns** — Reduce boilerplate
  - **Effort:** 3-5 days

- [ ] **Standardize DTO validation** — Consistent Zod schemas
  - **Effort:** 2 days

- [ ] **Implement repository pattern** — Abstract database access
  - **Effort:** 5-7 days

### Frontend

- [ ] **Standardize state management** — Consistent TanStack Query usage
  - **Effort:** 3 days

- [ ] **Extract common UI patterns** — Reusable components
  - **Effort:** 3-5 days

- [ ] **Implement design system tokens** — Consistent styling
  - **Effort:** 2-3 days

## Future Enhancements

### Features

- [ ] **Multi-language support** — Internationalization
  - **Effort:** 5-7 days

- [ ] **Dark/light theme toggle** — User preference
  - **Effort:** 2-3 days

- [ ] **Customizable dashboards** — User-defined widgets
  - **Effort:** 5-7 days

- [ ] **Advanced search filters** — Boolean queries, date ranges
  - **Effort:** 3-5 days

- [ ] **Graph layout algorithms** — Multiple layout options
  - **Effort:** 3-5 days

- [ ] **Collaborative filtering** — AI-powered evidence recommendations
  - **Effort:** 5-7 days

### Scalability

- [ ] **PostgreSQL migration** — For production scaling
  - **Effort:** 10-15 days

- [ ] **Redis caching** — Distributed caching
  - **Effort:** 5-7 days

- [ ] **Message queue** — RabbitMQ or similar for async tasks
  - **Effort:** 7-10 days

- [ ] **Microservice mesh** — Service-to-service communication
  - **Effort:** 10-15 days

## Help Wanted

If you want to contribute, these are good starting points:

- **Beginner:** Add unit tests for any service
- **Intermediate:** Implement WebSocket collaboration
- **Advanced:** PostgreSQL migration and service refactoring

See [CONTRIBUTING.md](../CONTRIBUTING.md) for contribution guidelines.

---

_Last Updated: 2025-04-11_
