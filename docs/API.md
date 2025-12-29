# API Reference — VERO

Complete API documentation for VERO services.

## Base URLs

| Environment | Base URL                     |
| ----------- | ---------------------------- |
| Development | http://localhost:47231       |
| Production  | https://api.vero.example.com |

API prefix: `/api/v1` (except health endpoints)

## Authentication

### JWT Bearer Token

Include in Authorization header:

```
Authorization: Bearer <access_token>
```

### Token Endpoints

See [Auth Service](#auth-service) below for obtaining tokens.

## Response Format

Success:

```json
{
  "success": true,
  "data": { ... },
  "timestamp": "2025-04-11T12:00:00Z"
}
```

Error:

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "Validation failed"
}
```

## Health Endpoints

| Method | Path              | Description          |
| ------ | ----------------- | -------------------- |
| GET    | `/health`         | Basic health check   |
| GET    | `/health/live`    | Liveness probe       |
| GET    | `/health/ready`   | Readiness probe      |
| GET    | `/health/details` | Detailed health info |
| GET    | `/api/docs`       | Swagger UI           |

---

## Auth Service (:38451)

Base: `/api/v1/auth`

### POST /login

Login with email and password.

**Request:**

```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response (200):**

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
  "expiresIn": 900,
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "User Name",
    "role": "ANALYST"
  }
}
```

### POST /register

Register new user.

**Request:**

```json
{
  "email": "user@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe",
  "organizationId": "uuid"
}
```

**Response (201):** Same as login

### POST /refresh

Refresh access token.

**Request:**

```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Response (200):**

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "expiresIn": 900
}
```

### POST /logout

Logout and revoke tokens.

**Request:**

```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Response (200):**

```json
{
  "message": "Successfully logged out"
}
```

### GET /me

Get current user info.

**Auth Required:** Yes

**Response (200):**

```json
{
  "id": "uuid",
  "email": "user@example.com",
  "name": "User Name",
  "role": "ANALYST",
  "organizationId": "uuid"
}
```

### POST /forgot-password

Initiate password reset.

**Request:**

```json
{
  "email": "user@example.com"
}
```

**Response (200):**

```json
{
  "message": "If the email exists, a reset link has been sent"
}
```

### POST /reset-password

Reset password with token.

**Request:**

```json
{
  "token": "reset-token",
  "password": "new-password123"
}
```

**Response (200):**

```json
{
  "message": "Password successfully reset"
}
```

---

## Case Service (:41973)

Base: `/api/v1/cases`

### GET /cases

List all cases.

**Auth Required:** Yes

**Query Params:**

- `status` (optional): Filter by status
- `assignee` (optional): Filter by assignee ID

**Response (200):**

```json
[
  {
    "id": "uuid",
    "title": "Case Title",
    "description": "Case description",
    "status": "ACTIVE",
    "priority": "HIGH",
    "createdAt": "2025-04-11T12:00:00Z",
    "createdBy": "uuid"
  }
]
```

### GET /cases/:id

Get case by ID.

**Auth Required:** Yes

**Response (200):**

```json
{
  "id": "uuid",
  "title": "Case Title",
  "description": "Case description",
  "status": "ACTIVE",
  "priority": "HIGH",
  "tags": ["tag1", "tag2"],
  "metadata": {},
  "createdAt": "2025-04-11T12:00:00Z",
  "updatedAt": "2025-04-11T12:00:00Z"
}
```

**Response (404):** Case not found

### POST /cases

Create new case.

**Auth Required:** Yes

**Request:**

```json
{
  "title": "New Case",
  "description": "Case description",
  "priority": "MEDIUM",
  "tags": ["tag1"],
  "metadata": {}
}
```

**Response (201):** Case object with ID

### PATCH /cases/:id

Update case.

**Auth Required:** Yes

**Request:** (all fields optional)

```json
{
  "title": "Updated Title",
  "status": "CLOSED"
}
```

**Response (200):** Updated case object

### DELETE /cases/:id

Delete case.

**Auth Required:** Yes

**Response (204):** No content

**Response (404):** Case not found

---

## Evidence Service (:39284)

Base: `/api/v1/evidence`

### GET /evidence

List evidence with filters.

**Auth Required:** Yes

**Query Params:**

- `type` (optional): Filter by type
- `status` (optional): Filter by status
- `caseId` (optional): Filter by case
- `tags` (optional): Comma-separated tags

**Response (200):**

```json
[
  {
    "id": "uuid",
    "caseId": "uuid",
    "type": "DOCUMENT",
    "title": "Evidence Title",
    "fileName": "document.pdf",
    "fileSize": 1024000,
    "fileHash": "sha256-hash",
    "mimeType": "application/pdf",
    "uploadedBy": "uuid",
    "uploadedAt": "2025-04-11T12:00:00Z",
    "status": "PROCESSED"
  }
]
```

### GET /evidence/stats

Get evidence statistics.

**Auth Required:** Yes

**Response (200):**

```json
{
  "total": 150,
  "byType": {
    "DOCUMENT": 80,
    "IMAGE": 40,
    "VIDEO": 20,
    "AUDIO": 10
  },
  "byStatus": {
    "PENDING": 5,
    "PROCESSED": 140,
    "VERIFIED": 5
  }
}
```

### GET /evidence/:id

Get evidence by ID.

**Auth Required:** Yes

**Response (200):** Evidence object

### POST /evidence

Create evidence record.

**Auth Required:** Yes

**Request:**

```json
{
  "caseId": "uuid",
  "type": "DOCUMENT",
  "title": "Evidence Title",
  "description": "Description",
  "fileName": "document.pdf",
  "fileSize": 1024000,
  "mimeType": "application/pdf",
  "uploadedBy": "uuid"
}
```

**Response (201):** Evidence object with ID

### POST /evidence/upload

Upload evidence file.

**Auth Required:** Yes

**Request:** (multipart/form-data in production, JSON for dev)

```json
{
  "caseId": "uuid",
  "name": "Document Name",
  "fileName": "document.pdf",
  "fileSize": 1024000,
  "mimeType": "application/pdf",
  "fileContent": "base64-encoded-content",
  "uploadedBy": "uuid",
  "type": "DOCUMENT"
}
```

**Response (201):** Evidence object with hash

### DELETE /evidence/:id

Delete evidence.

**Auth Required:** Yes

**Response (200):**

```json
{
  "deleted": true,
  "id": "uuid"
}
```

---

## Hypothesis Service (:40562)

Base: `/api/v1/hypotheses`

### GET /hypotheses

List all hypotheses.

**Auth Required:** Yes

**Response (200):**

```json
[
  {
    "id": "uuid",
    "caseId": "uuid",
    "statement": "Hypothesis statement",
    "confidence": 75.5,
    "status": "ACTIVE",
    "version": 1,
    "createdAt": "2025-04-11T12:00:00Z"
  }
]
```

### GET /hypotheses/:id

Get hypothesis by ID.

**Auth Required:** Yes

**Response (200):** Hypothesis object

### POST /hypotheses

Create hypothesis.

**Auth Required:** Yes

**Request:**

```json
{
  "caseId": "uuid",
  "statement": "Hypothesis statement",
  "confidence": 75.5,
  "parentId": "uuid"
}
```

**Response (201):** Hypothesis object with ID

### PATCH /hypotheses/:id

Update hypothesis.

**Auth Required:** Yes

**Request:** (all fields optional)

```json
{
  "statement": "Updated statement",
  "confidence": 80.0,
  "status": "VALIDATED"
}
```

**Response (200):** Updated hypothesis

### DELETE /hypotheses/:id

Delete hypothesis.

**Auth Required:** Yes

**Response (204):** No content

---

## Graph Service (:38729)

Base: `/api/v1/graph`

### GET /graph/nodes

List all nodes.

**Auth Required:** Yes

**Response (200):**

```json
[
  {
    "id": "uuid",
    "caseId": "uuid",
    "type": "PERSON",
    "label": "Person Name",
    "confidence": 0.95,
    "metadata": {}
  }
]
```

### POST /graph/nodes

Create node.

**Auth Required:** Yes

**Request:**

```json
{
  "caseId": "uuid",
  "type": "PERSON",
  "label": "Person Name",
  "confidence": 0.95,
  "metadata": {}
}
```

**Response (201):** Node object with ID

### DELETE /graph/nodes/:id

Delete node (cascades to edges).

**Auth Required:** Yes

**Response (200):**

```json
{
  "deleted": true,
  "id": "uuid"
}
```

### GET /graph/edges

List all edges.

**Auth Required:** Yes

**Response (200):**

```json
[
  {
    "id": "uuid",
    "caseId": "uuid",
    "source": "node-id-1",
    "target": "node-id-2",
    "relationship": "KNOWS",
    "confidence": 80
  }
]
```

### POST /graph/edges

Create edge.

**Auth Required:** Yes

**Request:**

```json
{
  "caseId": "uuid",
  "source": "node-id-1",
  "target": "node-id-2",
  "relationship": "KNOWS",
  "confidence": 80
}
```

**Response (201):** Edge object with ID

### GET /graph/case/:caseId

Get full case graph.

**Auth Required:** Yes

**Response (200):**

```json
{
  "nodes": [],
  "edges": []
}
```

---

## Timeline Service (:47845)

Base: `/api/v1/timeline`

### GET /timeline

List all events (newest first).

**Auth Required:** Yes

**Response (200):**

```json
[
  {
    "id": "uuid",
    "caseId": "uuid",
    "title": "Event Title",
    "description": "Event description",
    "eventDate": "2025-04-11T12:00:00Z",
    "precision": "exact",
    "linkedEvidenceIds": [],
    "linkedEntityIds": []
  }
]
```

### GET /timeline/case/:caseId

Get events for case.

**Auth Required:** Yes

**Response (200):** Array of timeline events

### POST /timeline

Create event.

**Auth Required:** Yes

**Request:**

```json
{
  "caseId": "uuid",
  "title": "Event Title",
  "description": "Event description",
  "eventDate": "2025-04-11T12:00:00Z",
  "precision": "exact"
}
```

**Response (201):** Event object with ID

### DELETE /timeline/:id

Delete event.

**Auth Required:** Yes

**Response (204):** No content

---

## Adversarial Service (:48921)

Base: `/api/v1/adversarial`

### POST /challenge

Initiate adversarial challenge session.

**Auth Required:** Yes

**Request:**

```json
{
  "argument": "Hypothesis statement",
  "mode": "DEVIL_ADVOCATE",
  "context": "Additional context",
  "caseId": "uuid",
  "hypothesisId": "uuid"
}
```

**Response (201):**

```json
{
  "sessionId": "uuid",
  "mode": "DEVIL_ADVOCATE",
  "initialResponse": "AI response",
  "reasoningChain": []
}
```

### POST /dialogue/:sessionId/continue

Continue dialogue.

**Auth Required:** Yes

**Request:**

```json
{
  "message": "Your response",
  "switchMode": "STEELMAN"
}
```

**Response (200):**

```json
{
  "sessionId": "uuid",
  "message": "AI response",
  "reasoningChain": []
}
```

### POST /dialogue/:sessionId/assess

Request final assessment.

**Auth Required:** Yes

**Request:**

```json
{
  "additionalContext": "Extra info"
}
```

**Response (200):**

```json
{
  "sessionId": "uuid",
  "verdict": "SUPPORTED",
  "confidence": 0.75,
  "strengths": [],
  "weaknesses": [],
  "recommendations": []
}
```

### GET /sessions

List sessions (paginated).

**Auth Required:** Yes

**Query Params:**

- `page` (default: 1)
- `pageSize` (default: 10, max: 100)

**Response (200):**

```json
{
  "sessions": [],
  "total": 50,
  "page": 1,
  "pageSize": 10
}
```

---

## Agents Service (:41256) — SSE

Base: `/api/v1/agents`

### POST /tasks

Submit agent task.

**Auth Required:** Yes

**Request:**

```json
{
  "type": "SEARCH",
  "caseId": "uuid",
  "params": {
    "query": "search terms",
    "filters": {}
  }
}
```

**Response (201):**

```json
{
  "taskId": "uuid",
  "state": "QUEUED",
  "message": "Task queued"
}
```

### GET /tasks

List tasks (filterable).

**Auth Required:** Yes

**Query Params:**

- `caseId`: Filter by case
- `state`: Filter by state
- `type`: Filter by type

**Response (200):**

```json
{
  "tasks": [],
  "total": 10
}
```

### GET /tasks/:taskId

Get task status.

**Auth Required:** Yes

**Response (200):**

```json
{
  "taskId": "uuid",
  "state": "RUNNING",
  "progress": {
    "percentage": 50,
    "currentStep": "Analyzing",
    "totalSteps": 4
  },
  "message": "Processing...",
  "stateHistory": []
}
```

### GET /tasks/:taskId/result

Get task result.

**Auth Required:** Yes

**Response (200):**

```json
{
  "taskId": "uuid",
  "output": "Analysis result",
  "summary": "Brief summary",
  "confidence": 0.85,
  "citations": [],
  "reasoning": []
}
```

**Response (400):** Task not complete

### DELETE /tasks/:taskId

Cancel task.

**Auth Required:** Yes

**Request:**

```json
{
  "reason": "No longer needed"
}
```

**Response (200):**

```json
{
  "taskId": "uuid",
  "cancelled": true,
  "message": "Task cancelled"
}
```

### GET /events — SSE Stream

Server-Sent Events stream for real-time progress.

**Auth Required:** Yes

**Query Params:**

- `taskId` (optional): Filter by task

**Response:** `text/event-stream` with events:

- `taskProgress` — `{ taskId, state, progressPercent, message }`
- `taskCompleted` — Full `AgentTaskResult`
- `taskFailed` — `{ taskId, state: 'failed', message }`

---

## Search Service (:46192)

Base: `/api/v1/search`

### GET /search

Full-text search.

**Auth Required:** Yes

**Query Params:**

- `q` (required): Search query

**Response (200):**

```json
{
  "query": "search terms",
  "total": 25,
  "results": [
    {
      "id": "uuid",
      "type": "case",
      "title": "Result title",
      "snippet": "Context snippet...",
      "score": 2.5
    }
  ],
  "timestamp": "2025-04-11T12:00:00Z"
}
```

**Response (400):** Missing query parameter

### POST /index

Index document.

**Auth Required:** Yes

**Request:**

```json
{
  "id": "custom-id",
  "content": "Document content to index",
  "title": "Document Title",
  "metadata": {}
}
```

**Response (201):**

```json
{
  "success": true,
  "documentId": "uuid"
}
```

### GET /suggestions

Autocomplete suggestions.

**Auth Required:** Yes

**Query Params:**

- `q` (required): Prefix to complete

**Response (200):**

```json
{
  "prefix": "sea",
  "suggestions": ["search", "season", "seal"],
  "timestamp": "2025-04-11T12:00:00Z"
}
```

---

## Notification Service (:39475)

Base: `/api/v1/notifications`

### GET /notifications

Get user notifications.

**Auth Required:** Yes

**Query Params:**

- `userId`: User ID (required)

**Response (200):** Array of notifications

### GET /notifications/unread-count

Get unread count.

**Auth Required:** Yes

**Query Params:**

- `userId`: User ID (required)

**Response (200):**

```json
{
  "count": 5
}
```

### POST /notifications

Create notification.

**Auth Required:** Yes

**Request:**

```json
{
  "userId": "uuid",
  "type": "CASE_UPDATE",
  "title": "Case Updated",
  "message": "Case 'X' has been updated"
}
```

**Response (200):** Notification object

### PATCH /notifications/:id/read

Mark as read.

**Auth Required:** Yes

**Query Params:**

- `userId`: User ID (required)

**Response (200):**

```json
{
  "success": true
}
```

---

## Error Codes

| Code | Meaning                                 |
| ---- | --------------------------------------- |
| 200  | OK                                      |
| 201  | Created                                 |
| 204  | No Content                              |
| 400  | Bad Request (validation error)          |
| 401  | Unauthorized (missing/invalid token)    |
| 403  | Forbidden (insufficient permissions)    |
| 404  | Not Found                               |
| 429  | Too Many Requests (rate limit exceeded) |
| 500  | Internal Server Error                   |
| 503  | Service Unavailable                     |

## Rate Limits

| Route Pattern             | Limit   | Window |
| ------------------------- | ------- | ------ |
| `/api/v1/auth`            | 10 req  | 60s    |
| `/api/v1/evidence/upload` | 20 req  | 60s    |
| `/api/v1/search`          | 50 req  | 60s    |
| All other `/api/*`        | 100 req | 60s    |

Headers returned: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, `Retry-After` (on 429)

## WebSocket Endpoints

### Collaboration Service (:42318)

**Status:** Not yet implemented

Planned: Socket.IO endpoint at `ws://localhost:42318` for real-time presence, comments, and activity feed.

## Next Steps

- See [DEVELOPMENT.md](DEVELOPMENT.md) for dev setup
- See [ARCHITECTURE.md](ARCHITECTURE.md) for service relationships
- Visit `/api/docs` when running for interactive Swagger UI

---

_Last Updated: 2025-04-11_
