# WIRE AUDIT REPORT — Vero Intelligence
Generated: 2026-05-04

---

## Executive Summary

Total wires traced: **47** (across UI, gateway, and service layers)
Dead API definitions in api.ts: **5**
Orphaned service class methods (never called by any controller): **3 services** (NodeService, RelationshipService, AnalysisService in graph/services/)
Missing wires (UI calls endpoints that don't exist in any service): **19**
Auto-fixes applied: **5** (removed dead exports from api.ts)

---

## Architecture Reality vs. Expectation

### Critical Finding: Gateway Has No Proxy Routes

The gateway (`services/gateway/`) is a shell. All service module imports are commented out:

```
// import { AuthModule } from '@vero/auth';
// import { CasesModule } from '@vero/cases';
// ...etc (8 service modules, all commented)
```

The gateway only handles `/health`, `/health/live`, `/health/ready`, `/health/details`. Every other route — cases, evidence, hypotheses, agents, adversarial, dashboard, search, graph, timeline — returns 404 at the gateway level.

There is NO proxy middleware. The gateway does not forward `/api/v1/cases` to `http://localhost:41973`. The services run as standalone NestJS apps but nothing routes traffic to them.

### Port Mismatch: Two API Clients

| Client | Default Port | Gateway Port |
|--------|-------------|-------------|
| `apps/web/src/lib/api.ts` | 47231 | 47231 (correct) |
| `apps/web/src/lib/api-client.ts` | 51000 | 47231 (WRONG) |

`api-client.ts` defaults to port 51000 — gateway actually runs on 47231. When `NEXT_PUBLIC_API_URL` is not set, all `ApiClient` calls go to the wrong port.

---

## Wire Map Table

### UI Component → API Method → Gateway Route → Service → DB

| UI Location | API Call | Gateway Route Status | Service Endpoint | DB |
|-------------|----------|---------------------|------------------|----|
| `Dashboard.tsx:76` | `dashboardApi.getStats()` | **NO ROUTE — 404** | No dashboard service exists | — |
| `Dashboard.tsx:90` | `casesApi.list()` | **NO ROUTE — 404** | `CaseController.findAll()` (unreachable from gateway) | In-memory Map (no DB) |
| `use-hypotheses.ts:83` | `hypothesisApi.list()` | **NO ROUTE — 404** | `HypothesisController.findAll()` (unreachable) | In-memory |
| `use-hypotheses.ts:93` | `hypothesisApi.create()` | **NO ROUTE — 404** | `HypothesisController.create()` (unreachable) | In-memory |
| `use-hypotheses.ts:112` | `hypothesisApi.update()` | **NO ROUTE — 404** | `HypothesisController.update()` (unreachable) | In-memory |
| `use-hypotheses.ts:129` | `hypothesisApi.delete()` | **NO ROUTE — 404** | `HypothesisController.remove()` (unreachable) | In-memory |
| `use-hypothesis.ts:134` | `hypothesisApi.get()` | **NO ROUTE — 404** | `HypothesisController.findOne()` (unreachable) | In-memory |
| `use-hypothesis.ts:144` | `hypothesisApi.update()` | **NO ROUTE — 404** | `HypothesisController.update()` (unreachable) | In-memory |
| `use-hypothesis.ts:157` | `hypothesisApi.linkEvidence()` | **NO ROUTE — 404** | **NO ENDPOINT** in HypothesisController | — |
| `use-hypothesis.ts:168` | `hypothesisApi.unlinkEvidence()` | **NO ROUTE — 404** | **NO ENDPOINT** in HypothesisController | — |
| `use-challenge.ts:103` | `adversarialApi.startChallenge()` | **METHOD MISSING** | `AdversarialController.initiateChallenge()` exists | — |
| `use-challenge.ts:148` | `adversarialApi.sendMessage()` | **METHOD MISSING** | `AdversarialController.continueDialogue()` exists | — |
| `use-challenge.ts:203` | `adversarialApi.endSession()` | **METHOD MISSING** | `AdversarialController.abandonSession()` exists | — |
| `use-agents.ts:8` | `agentApi` (import) | **NAME WRONG — undefined** | `AgentsController` exists | — |
| `use-api.ts (hooks)` | `apiClient.getDashboardStats()` | **NO ROUTE — 404** | No dashboard controller | — |
| `use-api.ts (hooks)` | `apiClient.getRecentCases()` | **NO ROUTE — 404** | No dashboard controller | — |
| `use-api.ts (hooks)` | `apiClient.getAgentStatus()` | **NO ROUTE — 404** | `GET /agents/status` does not exist in AgentsController | — |
| `use-api.ts (hooks)` | `apiClient.startAnalysis()` | **NO ROUTE — 404** | `POST /agents/analyze` does not exist in AgentsController | — |
| `use-api.ts (hooks)` | `apiClient.startSynthesis()` | **NO ROUTE — 404** | `POST /agents/synthesize` does not exist | — |
| `use-api.ts (hooks)` | `apiClient.searchSuggest()` → `/search/suggest` | **NO ROUTE — 404** | SearchController has `/search/suggestions` (different path) | — |
| `health.check()` in api.ts | `GET /health` | **EXISTS** | `HealthController.getHealth()` | — |
| `health.ready()` in api.ts | `GET /health/ready` | **EXISTS** | `HealthController.getReadiness()` | — |
| `health.live()` in api.ts | `GET /health/live` | **EXISTS** | `HealthController.getLiveness()` | — |

---

## Dead API Definitions

Endpoints defined in `apps/web/src/lib/api.ts` never called from any UI component or hook:

| API Object | Method | Endpoint | Status |
|-----------|--------|----------|--------|
| `dashboardApi` | `getRecentActivity(limit?)` | `GET /api/v1/dashboard/activity` | **DEAD — never called** |
| `dashboardApi` | `getRecentCases(limit?)` | `GET /api/v1/dashboard/cases` | **DEAD — never called** |
| `agentsApi` | `getTask(taskId)` | `GET /api/v1/agents/tasks/:id` | **DEAD — never called** |
| `agentsApi` | `getTaskResult(taskId)` | `GET /api/v1/agents/tasks/:id/result` | **DEAD — never called** |
| `agentsApi` | `cancelTask(taskId)` | `DELETE /api/v1/agents/tasks/:id` | **DEAD — never called** |

Note: `dashboardApi.getStats()` IS called (Dashboard.tsx:76). `casesApi.list()` IS called (Dashboard.tsx:90). `hypothesesApi.*` methods are called via the `hypothesisApi` alias. `healthApi.*` are defined and the endpoints exist, used by status/health checks.

---

## Orphaned Code

### Services Never Wired Into Module (graph)

`graph.module.ts` providers: `[GraphService]` (the inline `graph.service.ts`).

These three services exist in `services/graph/src/services/` and import `@vero/db/graph` but are **never provided in the module** and never called by `graph.controller.ts`:

| File | Class | Issue |
|------|-------|-------|
| `services/graph/src/services/graph.service.ts` | `GraphService` (duplicate) | Never injected — controller uses `./graph.service`, not `./services/graph.service` |
| `services/graph/src/services/node.service.ts` | `NodeService` | Never in module providers, never called |
| `services/graph/src/services/relationship.service.ts` | `RelationshipService` | Never in module providers, never called |
| `services/graph/src/services/analysis.service.ts` | `AnalysisService` | Never in module providers, never called |

### Import Name Collision

`apps/web/src/features/adversarial/hooks/use-agents.ts` imports `{ agentApi }` from `@/lib/api`, but `api.ts` only exports `agentsApi` (plural). This import resolves to `undefined` at runtime — every call silently throws.

### Missing Methods on adversarialApi

`use-challenge.ts` calls three methods that don't exist in `adversarialApi`:
- `adversarialApi.startChallenge(input)` — not defined (service has `initiateChallenge` path)
- `adversarialApi.sendMessage(sessionId, message)` — not defined (service has `continueDialogue` path)
- `adversarialApi.endSession(sessionId)` — not defined (service has `abandonSession` path)
- `ChallengeStartInput` is imported from `@/lib/api` but never exported from there

---

## Missing Wires (UI Calls Endpoints That Do Not Exist)

### Category 1: No gateway proxy routing at all

All routes below hit the gateway at port 47231 and get 404 because the gateway has no route handlers for them (all service module imports are commented out):

- `GET /api/v1/cases` — case service has it, gateway doesn't proxy
- `GET /api/v1/cases/:id` — same
- `POST /api/v1/cases` — same
- `PATCH /api/v1/cases/:id` — same
- `DELETE /api/v1/cases/:id` — same
- `GET /api/v1/cases/:id/evidence` — same (evidence service handles flat `/evidence` not nested)
- `GET /api/v1/cases/:id/hypotheses` — same
- `POST /api/v1/cases/:id/hypotheses` — same

### Category 2: Endpoints that don't exist in any service controller

- `GET /api/v1/dashboard/stats` — no dashboard service exists at all
- `GET /api/v1/dashboard/activity` — same
- `GET /api/v1/dashboard/cases` — same
- `POST /api/v1/agents/analyze` — AgentsController only has `POST /agents/tasks`
- `POST /api/v1/agents/synthesize` — same
- `GET /api/v1/agents/status` — AgentsController only has `GET /agents/stats`
- `POST /api/v1/cases/:id/hypotheses/:id/evidence` — HypothesisController has no evidence-link endpoints
- `DELETE /api/v1/cases/:id/hypotheses/:id/evidence/:id` — same
- `GET /search/suggest` — SearchController has `/search/suggestions` (path mismatch)

### Category 3: Method name / export name mismatches

- `adversarialApi.startChallenge`, `.sendMessage`, `.endSession` — methods don't exist on the exported object
- `agentApi` — export name is `agentsApi`
- `ChallengeStartInput` — not exported from `api.ts`

---

## Type Mismatches

| Issue | Location |
|-------|----------|
| `api-client.ts` sends to port 51000, gateway runs on 47231 | `apps/web/src/lib/api-client.ts:44` |
| `api.ts` uses `/api/v1/` prefix, `api-client.ts` uses `/api/` prefix (no version) | Both files |
| Evidence service controller is flat (`/evidence`) but UI calls nested (`/cases/:id/evidence`) | `evidenceApi` in api.ts, `EvidenceController` |
| Hypothesis service controller is flat (`/hypotheses`) but UI calls nested (`/cases/:id/hypotheses`) | `hypothesisApi` in api.ts, `HypothesisController` |
| Search endpoint: UI calls `/search/suggest`, service exposes `/search/suggestions` | `api-client.ts:590`, `search.controller.ts:67` |

---

## Auto-Fix Log

Removed 5 dead API endpoint definitions from `apps/web/src/lib/api.ts` — endpoints that are never imported or called anywhere in the web app:

1. `dashboardApi.getRecentActivity` — removed (line 160-162)
2. `dashboardApi.getRecentCases` — removed (line 162-163)
3. `agentsApi.getTask` — removed (was line 131-132)
4. `agentsApi.getTaskResult` — removed (was line 133-134)
5. `agentsApi.cancelTask` — removed (was line 135-137)

---

## Recommendations

### Priority 1 — Gateway proxy (blocker, nothing works without this)
The gateway needs actual proxy routing. Every service module import is commented out. Either:
- Uncomment and implement the service modules as embedded NestJS modules inside the gateway, OR
- Add `http-proxy-middleware` (or `@nestjs/axios`-based proxy) with route rules per service URL from env vars

### Priority 2 — Missing adversarialApi methods (breaks challenge feature)
Add `startChallenge`, `sendMessage`, `endSession` to `adversarialApi` in `api.ts`. Map them to the actual service routes (`/challenge`, `/dialogue/:id/continue`, `/dialogue/:id/assess` or abandon). Also export `ChallengeStartInput` type.

### Priority 3 — Fix agentApi import name (runtime null crash)
Rename import in `use-agents.ts` from `agentApi` to `agentsApi`, or add `export const agentApi = agentsApi` alias to `api.ts`.

### Priority 4 — Port and prefix normalization
Pick one API client and one prefix convention. `api.ts` defaults to port 47231 with `/api/v1/` prefix. `api-client.ts` defaults to port 51000 with `/api/` prefix. These can't both be right. `NEXT_PUBLIC_API_URL` should be injected via `.env.local` for Next.js apps.

### Priority 5 — Dashboard service
`dashboardApi.getStats()` is actively called in `Dashboard.tsx` but no dashboard service or controller exists. Either implement a dashboard aggregation controller in the gateway, or wire `Dashboard.tsx` to aggregate from `casesApi.list()` + `evidenceApi` directly on the client.

### Priority 6 — Search path mismatch
`api-client.ts` calls `/search/suggest`, service exposes `/search/suggestions`. Fix the client call path.

### Priority 7 — Evidence/Hypothesis nested vs. flat routing
UI expects nested routes (`/cases/:id/evidence`, `/cases/:id/hypotheses`). Service controllers use flat routes (`/evidence`, `/hypotheses`). Either update controllers to accept the nested path prefix, or update UI to use flat routes. Gateway proxy could handle the path rewriting if implemented.

### Priority 8 — Wire graph subservices or remove
`NodeService`, `RelationshipService`, `AnalysisService` in `services/graph/src/services/` are dead code. Wire them into `graph.module.ts` and the controller, or delete them.
