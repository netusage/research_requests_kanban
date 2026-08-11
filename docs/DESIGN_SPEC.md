# Research Requests Management System — Design Spec

Status: Draft v1 — for dev team review before implementation
Owner: (assign)
Stack: .NET Core (RESTful API) · MongoDB · React 18 + Vite · Zustand · TanStack Query · Tailwind + MUI · Docker Compose (local)

---

## 1. Overview

A tool for a research team to triage and track work requests submitted by users across the org. Requesters open a request (title, description, priority); the research team works it through a three-stage status pipeline on a Kanban board, assigns it to a team member, and leaves comments as they go.

**v1 design decisions (confirmed):**

| Decision | Choice | Why |
|---|---|---|
| Auth | None. Open system. | No accounts requested for v1; requester identity is a free-text field, not a login. Revisit before wider rollout — see [§12](#12-non-functional-notes--future-work). |
| Primary UI | Kanban board (3 columns: New / In Progress / Done) | Matches the linear status workflow; team triages a queue, not a report. |
| Assignee / comment author | Fixed team roster, seeded, no login | Keeps assignee data consistent (dropdown, not free text) without building accounts. |
| Requester identity | Free text (name/email) at creation time | Requesters aren't a known, bounded set — free text avoids forcing pre-registration. |
| Status transitions | New ↔ In Progress free either direction; Done is a one-way terminal state reachable from New or In Progress | Confirmed interpretation of the source requirement — only Done is locked. |
| Live sync across users | TanStack Query polling (refetch on window focus + interval) | Matches small-team scale; no WebSocket infra needed for v1. |
| Search / pagination | Deferred | Noted in [§12](#12-non-functional-notes--future-work), not built in v1 — dataset size doesn't justify it yet. |
| Filtering / sorting | Server-side (query params on the list endpoint) | Keeps the client dumb, scales if request volume grows, and is the natural fit for a Mongo-backed list endpoint. |

---

## 2. Scope

**In scope (v1):**
- Create request, list requests (filter by status/priority, sort by createdAt), change status (server-enforced transition rules), assign a request to a team member, add comments to a request.
- Kanban board UI with drag-and-drop between columns, a create-request form, a request detail view (comments + assignee).
- Structured error handling end to end (validation errors, illegal transitions, network failures) surfaced as non-destructive toasts.
- Automated tests (backend unit + integration, frontend component) covering the status state machine, validation, and the list/filter endpoint.
- Local deployment via Docker Compose (frontend, backend, MongoDB).

**Explicitly out of scope (v1):**
- Authentication/authorization, multi-tenant/team scoping, notifications (email/Slack), search, pagination, real-time push (WebSockets), cloud deployment, request editing after creation (beyond status/assignee/comments), soft delete / archival, file attachments.

---

## 3. Domain Model

### Request

| Field | Type | Rules |
|---|---|---|
| `id` | ObjectId (string on the wire) | Server-generated |
| `title` | string | Required, non-empty (trimmed), max 200 chars |
| `description` | string | Optional, max 2000 chars |
| `priority` | enum: `Low` \| `Medium` \| `High` | Required, must be a valid enum value |
| `status` | enum: `New` \| `InProgress` \| `Done` | Server-controlled; defaults to `New` on creation; changed only via the status endpoint (see [§4](#4-status-state-machine)) |
| `requesterName` | string | Required, free text, max 100 chars (name and/or email — single field, no format enforced beyond non-empty) |
| `assigneeId` | string (TeamMember id) \| `null` | Optional; must reference an active `TeamMember` if set |
| `comments` | array of `Comment` (embedded) | See below |
| `createdAt` | ISO 8601 UTC timestamp | Server-generated, immutable |
| `updatedAt` | ISO 8601 UTC timestamp | Server-updated on any mutation (status change, assignee change, comment added) |

### Comment (embedded in Request)

| Field | Type | Rules |
|---|---|---|
| `id` | string (GUID) | Server-generated |
| `authorId` | string (TeamMember id) | Required, must reference an active `TeamMember` |
| `text` | string | Required, non-empty, max 1000 chars |
| `createdAt` | ISO 8601 UTC timestamp | Server-generated |

Comments are embedded rather than a separate collection: at this scale a request's comment thread is always read/written together with the request, and embedding avoids a join for the one screen that needs it (the request detail view). Revisit only if comment volume per request grows large enough to matter (unlikely for this use case).

### TeamMember

| Field | Type | Rules |
|---|---|---|
| `id` | ObjectId (string) | Server-generated |
| `name` | string | Required, unique, max 100 chars |
| `active` | bool | Default `true`. Inactive members stay on historical requests/comments but drop out of the assignee/author picker. |

TeamMember is seeded (fixture data or a small seed script), not user-manageable via the API in v1 — there's no admin UI in scope, and the roster is expected to change rarely.

---

## 4. Status State Machine

```
        ┌────────────────────────┐
        │                        │
        ▼                        │
  ┌─────────┐   forward    ┌──────────────┐   forward   ┌────────┐
  │   New   │ ───────────▶ │ In Progress  │ ───────────▶ │  Done  │
  └─────────┘ ◀─────────── └──────────────┘              └────────┘
                  backward         │
                                   │  forward (skip)
                                   ▼
                              (Done, from New directly — also allowed)
```

Rules:
- `New → InProgress`, `InProgress → New`: allowed, either direction.
- `New → Done`, `InProgress → Done`: allowed (Done is reachable from either non-terminal state).
- `Done → anything`: **forbidden**. Done is terminal.
- Same-status "transition" (e.g. `New → New`): rejected as a no-op — return `409 Conflict`, don't silently succeed, so the client doesn't mistake it for a real state change.

**This is enforced server-side only.** The API is the source of truth — the frontend must not assume a transition succeeded until the API confirms it (see [§9](#9-error-handling-strategy)), and the Kanban board should visually restrict illegal drop targets *as a UX nicety*, not as the actual guard.

Backend implementation: a small explicit lookup (`Dictionary<Status, HashSet<Status>>` of allowed target statuses) checked in the service layer before any write — not a generic workflow engine, this is three states.

---

## 5. REST API Contract

Base path: `/api/v1`

All endpoints return JSON. Errors follow the shape in [§9](#9-error-handling-strategy).

### `POST /requests`
Create a request.

Request body:
```json
{
  "title": "Need dataset X cleaned",
  "description": "Optional details...",
  "priority": "High",
  "requesterName": "Jane Doe (jane@company.com)"
}
```
- `201 Created`, body = full `Request` object (status defaults to `New`), `Location` header set to `/requests/{id}`.
- `400 Bad Request` on validation failure (missing/empty title, invalid priority).

### `GET /requests`
List requests.

Query params (all optional):
- `status` — `New` | `InProgress` | `Done`
- `priority` — `Low` | `Medium` | `High`
- `sortBy` — `createdAt` (only supported field in v1)
- `sortDir` — `asc` | `desc` (default `desc`)

`200 OK`, body:
```json
{
  "items": [ /* Request[] */ ]
}
```
(Wrapped in an `items` envelope now, even without pagination yet, so adding `total`/`page`/`pageSize` later — see [§12](#12-non-functional-notes--future-work) — is additive, not breaking.)

### `GET /requests/{id}`
`200 OK` with the full `Request` (including comments), or `404 Not Found`.

### `PATCH /requests/{id}/status`
Change status.

Request body:
```json
{ "status": "InProgress" }
```
- `200 OK`, body = updated `Request`.
- `400 Bad Request` — invalid status value.
- `404 Not Found` — no such request.
- `409 Conflict` — illegal transition (including Done → anything, or a same-status no-op), body includes the current status and the attempted one so the client can show a precise message.

### `PATCH /requests/{id}/assignee`
Request body:
```json
{ "assigneeId": "665f1..." }
```
(`assigneeId: null` clears the assignment.)
- `200 OK` with updated `Request`.
- `400` if `assigneeId` doesn't reference an active team member.
- `404` if the request doesn't exist.

### `POST /requests/{id}/comments`
Request body:
```json
{ "authorId": "665f2...", "text": "Reached out to the requester for scope." }
```
- `201 Created`, body = the updated `Request` (with the new comment appended).
- `400` — empty text or unknown/inactive `authorId`.
- `404` — no such request.

### `GET /team-members`
`200 OK`:
```json
{ "items": [ { "id": "665f2...", "name": "Alex Kim", "active": true } ] }
```
Active members only by default (`?includeInactive=true` to override — used only when resolving historical assignee/author names, not for the picker).

---

## 6. Database Design (MongoDB)

**Database:** `research_requests`

**Collection: `requests`**
```json
{
  "_id": ObjectId,
  "title": "string",
  "description": "string",
  "priority": "Low | Medium | High",
  "status": "New | InProgress | Done",
  "requesterName": "string",
  "assigneeId": ObjectId | null,
  "comments": [
    { "id": "guid", "authorId": ObjectId, "text": "string", "createdAt": ISODate }
  ],
  "createdAt": ISODate,
  "updatedAt": ISODate
}
```

Indexes:
- `{ status: 1, priority: 1 }` — supports the combined filter case (both query params are the common path).
- `{ createdAt: -1 }` — supports the default sort.

At this scale (small internal tool) these two indexes are sufficient; MongoDB will use whichever fits the actual query shape. No text index in v1 since search is deferred — add `{ title: "text" }` when that's picked up.

**Collection: `teamMembers`**
```json
{ "_id": ObjectId, "name": "string", "active": true }
```
Index: `{ name: 1 }` unique.

**Why MongoDB (validating the instinct):** the Request document maps cleanly to a single aggregate (request + its comments, always read/written together) with no cross-entity transactions needed in v1, which is the case document databases fit well. The one relational-ish edge is `assigneeId`/`authorId` referencing `teamMembers` — handled as an application-level reference (validate on write, resolve on read), which is standard practice and fine at this scale.

---

## 7. Backend Architecture (.NET Core)

**Project layout:**
```
backend/
  ResearchRequests.Api/            # ASP.NET Core Web API — controllers, DI wiring, Program.cs
    Controllers/
      RequestsController.cs
      TeamMembersController.cs
    Middleware/
      ExceptionHandlingMiddleware.cs
  ResearchRequests.Application/    # business logic — no ASP.NET or Mongo dependency
    Requests/
      RequestService.cs
      RequestStatusTransitionRules.cs
      Validators/
        CreateRequestValidator.cs   # FluentValidation
        ChangeStatusValidator.cs
    TeamMembers/
      TeamMemberService.cs
    Common/
      Result.cs                    # lightweight success/error result type, avoids exceptions for expected failures
      Exceptions/
        NotFoundException.cs
        ConflictException.cs
        ValidationException.cs
  ResearchRequests.Domain/         # entities, enums — POCOs only
    Request.cs
    Comment.cs
    TeamMember.cs
    Enums/ Priority.cs Status.cs
  ResearchRequests.Infrastructure/ # MongoDB access
    Mongo/
      MongoContext.cs
      RequestRepository.cs
      TeamMemberRepository.cs
  ResearchRequests.Tests/
    Unit/                          # RequestStatusTransitionRules, validators
    Integration/                   # controller/API tests against a real (ephemeral) Mongo instance
```

Layering: Controller → Application service → Repository. Kept intentionally shallow — this is not a large system, and the goal is separation of HTTP concerns from business rules from data access, not a pattern showcase.

**Key decisions:**
- **Validation:** FluentValidation for request DTOs (title required/non-empty/max length, priority enum, comment text non-empty). Runs in the controller pipeline before hitting the application layer.
- **Status transition enforcement:** lives in `RequestStatusTransitionRules` (Application layer) as an explicit allow-list, not the controller and not the repository — it's a business rule, testable in isolation without spinning up Mongo or HTTP.
- **Error responses:** a single `ExceptionHandlingMiddleware` catches `ValidationException` → 400, `NotFoundException` → 404, `ConflictException` → 409, anything else → 500 (logged, generic message returned — no stack traces leak to the client). This keeps controllers free of try/catch clutter; they let exceptions bubble and let the middleware shape the response.
- **MongoDB access:** official `MongoDB.Driver`, not the EF Core provider — it's the more mature, more idiomatic choice for MongoDB from .NET and keeps the query surface (filters, projections, indexes) explicit rather than abstracted through an ORM that's a poor semantic fit for a document store.
- **DTOs vs domain entities:** controllers accept/return DTOs (`CreateRequestDto`, `RequestDto`, etc.), mapped manually to/from domain entities in the service layer. No AutoMapper — the entity count is small enough that manual mapping is more debuggable than it is tedious.

---

## 8. Frontend Architecture (React + Vite)

**Project layout:**
```
frontend/
  src/
    api/
      client.ts              # fetch wrapper: base URL, JSON handling, error normalization
      requests.ts             # createRequest, listRequests, changeStatus, setAssignee, addComment
      teamMembers.ts
    queries/
      useRequestsQuery.ts      # TanStack Query hooks, keyed by filter/sort params
      useTeamMembersQuery.ts
      mutations.ts             # useCreateRequest, useChangeStatus, useSetAssignee, useAddComment
    store/
      boardFiltersStore.ts     # Zustand: status/priority filter selection, sort choice — UI state only
      uiStore.ts               # Zustand: open/close request detail drawer, toast queue
    components/
      board/
        KanbanBoard.tsx
        KanbanColumn.tsx
        RequestCard.tsx
      request/
        CreateRequestDialog.tsx
        RequestDetailDrawer.tsx   # assignee picker + comment thread
      filters/
        FilterBar.tsx             # status/priority filter, sort control
      common/
        ErrorToast.tsx
    App.tsx
    main.tsx
```

**State ownership — the Zustand/TanStack split:**
- **TanStack Query owns all server data**: the request list, a single request's detail, the team roster. It owns caching, refetch-on-window-focus, polling interval, and mutation lifecycle (loading/error/success).
- **Zustand owns UI-only state that has nothing to do with the server**: which filters are currently selected, which sort is active, whether the detail drawer is open and for which request, the toast queue. This is the standard split for this pairing — Zustand is not a second cache for server data, and TanStack Query is not used to store UI toggles.
- Filter/sort selections in the Zustand store feed directly into the TanStack Query key for the list query (`['requests', { status, priority, sortDir }]`), so changing a filter is just a state update that TanStack Query reacts to by refetching — no manual synchronization code.

**Kanban board:**
- `@dnd-kit/core` for drag-and-drop (actively maintained; the older `react-beautiful-dnd` is not). A dragged card's valid drop targets are computed client-side from the same transition rules as the backend (duplicated intentionally as a small constant, not imported — frontend and backend are separate deployables) so illegal columns are visually disabled during drag. This is UX polish only; the actual guard is the API's `409` on an illegal transition, and the UI must handle that response (revert the card, toast the reason) rather than trust its own pre-check.
- On drop: optimistic-free for v1 (per confirmed scope — optimistic UI is deferred) — the card shows a pending/disabled state until the `PATCH /status` call resolves, then either updates or reverts with a toast on failure.

**Polling / live sync:** `useRequestsQuery` sets `refetchOnWindowFocus: true` and a `refetchInterval` (e.g. 20s) at the query-client level. No manual polling loops.

**Styling — Tailwind + MUI coexistence:** MUI's `CssBaseline` and Tailwind's Preflight both reset base styles and will fight each other. Resolution: disable Tailwind's Preflight (`corePlugins: { preflight: false }` in `tailwind.config`), keep MUI's `CssBaseline` as the single source of base/reset styles, and use Tailwind only for layout utilities (flex/grid, spacing, responsive breakpoints) around MUI components — not for restyling MUI's own components. This avoids specificity fights and keeps MUI as the actual design system, with Tailwind as a layout utility on top.

---

## 9. Error Handling Strategy

**Contract (backend → frontend), all error responses:**
```json
{
  "error": {
    "code": "INVALID_STATUS_TRANSITION",
    "message": "Cannot move a Done request back to New.",
    "details": { "from": "Done", "to": "New" }
  }
}
```
`code` is a stable machine-readable string (used by the frontend to decide toast copy/severity); `message` is human-readable and safe to show directly; `details` is optional, endpoint-specific context.

**Frontend:**
- Every API call (`GET`/`POST`/`PATCH`) goes through the shared `api/client.ts` wrapper, which try/catches fetch failures (network errors, non-2xx responses) and normalizes them into a typed `ApiError`.
- TanStack Query's mutation `onError` (and query `onError`/`isError`) reads the normalized error and pushes it to the Zustand toast queue — rendered as an MUI `Snackbar` (non-destructive: dismissible, doesn't block the UI, doesn't lose the user's in-progress input, e.g. a partially-filled create-request form stays intact on failure).
- Categories surfaced distinctly: validation errors (400 — shown inline on the form field where possible, in addition to/instead of a toast), illegal transition (409 — toast with the specific rule violated, card reverts on the board), network/server failure (toast, generic "couldn't reach the server, try again" — no raw error text shown to the user).

---

## 10. Testing Strategy

Kept deliberately small and high-value — a handful of tests that prove the rules that actually matter, not coverage for its own sake.

**Backend (xUnit):**
- Unit: `RequestStatusTransitionRules` — every allowed and forbidden transition pair, including the Done-is-terminal rule and the same-status no-op rejection. This is the single most important piece of business logic in the system and the one explicitly required to be server-enforced.
- Unit: `CreateRequestValidator` — empty/whitespace title rejected, invalid priority rejected, valid payload accepted.
- Integration: `POST /requests` → `GET /requests?status=New` round-trip against a real ephemeral MongoDB (`Mongo2Go` or a Testcontainers Mongo instance) — proves the filter actually filters, not just that the code compiles against a mock.
- Integration: `PATCH /requests/{id}/status` returns 409 for an illegal transition against a real stored document (catches wiring bugs between controller/service/repo that a pure unit test would miss).

**Frontend (Vitest + React Testing Library):**
- `KanbanBoard`/`RequestCard`: dragging a card to an invalid column doesn't fire the mutation (client-side guard renders correctly).
- `CreateRequestDialog`: submitting with an empty title shows a validation error and does not call the API.
- A mutation error path (mock a 409 from `changeStatus`) results in a toast being shown and the card state reverting — proves the error-handling contract in §9 actually reaches the UI.

---

## 11. Deployment (Docker Compose, local)

Three services:

| Service | Image/build | Port | Notes |
|---|---|---|---|
| `mongo` | `mongo:7` | 27017 (internal only) | Named volume for data persistence across restarts; seed script for `teamMembers` run on first start. |
| `backend` | build from `backend/Dockerfile` (multi-stage: SDK build → ASP.NET runtime) | 5050 → container 8080 | `ASPNETCORE_ENVIRONMENT=Development`, Mongo connection string via env var, depends on `mongo` healthcheck. Host port 5050 (not the more obvious 5000) sidesteps macOS's AirPlay Receiver, which squats on 5000 by default. |
| `frontend` | build from `frontend/Dockerfile` — runs the Vite dev server (HMR) with the source bind-mounted, since this is a local dev/iteration target, not a deployment | 5174 → container 5173 | `VITE_API_BASE_URL` pointed at the backend service. Host port 5174 avoids clashing with any other project already using 5173 locally. |

`docker-compose.yml` at repo root; `.env.example` documents required variables (Mongo connection string, API base URL). `docker compose up` should be sufficient to get a working local environment with seeded team-member data — no manual setup steps beyond that.

---

## 12. Non-Functional Notes & Future Work

Called out explicitly rather than silently deferred:

- **Auth**: none in v1 by design decision, not oversight. Before any real (non-demo) rollout: add authentication and at minimum a Requester/Team-member role split — the data model already carries `requesterName` and `assigneeId` as separate concepts, so this is additive, not a rework.
- **Search**: deferred; add a text index on `title` (and `description` if needed) and a `q` query param on `GET /requests` when needed — the list endpoint's envelope (`{ items: [...] }`) was designed to extend without a breaking change.
- **Pagination**: deferred for the same reason — dataset size doesn't currently justify it. Add `page`/`pageSize` params and `total` in the response envelope when request volume grows past what's comfortable to render in a single Kanban column.
- **Real-time sync**: polling is the v1 choice; if multi-user contention becomes a real pain point (two people acting on the same card within seconds of each other), SignalR is the natural upgrade path — the API shape doesn't need to change, just how the frontend learns about updates.
- **Concurrent updates**: v1 does not implement optimistic-concurrency checks (e.g. a version/`updatedAt` check on writes) — two users could both patch the same request in a race and the last write wins. This is scoped to the individual field being written: each write path updates only the fields it owns (`$set` on status/assignee, `$push` for a comment), so a race can overwrite the same field but cannot discard an edit to a different one. Flagged as a known gap, not handled, given the small-team scale; add an `If-Match`/version check if this becomes an actual production system with contention.
- **Observability**: basic structured logging only (ASP.NET's built-in `ILogger`, request-scoped). No centralized log aggregation, metrics, or tracing in v1 — add before any real deployment beyond local Docker Compose.
