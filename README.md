# Research Requests

A Kanban-style tool for a research team to triage and track work requests submitted by users across the org.

Full design/architecture details, API contract, and the decisions behind them: [docs/DESIGN_SPEC.md](docs/DESIGN_SPEC.md).

**Stack:** .NET 8 (REST API) · MongoDB · React 19 + Vite · Zustand · TanStack Query · Tailwind + MUI · Docker Compose

## Running it

```bash
docker compose up -d
```

- Frontend: http://localhost
- Backend API: http://localhost:5050/api/v1 (Swagger UI at `/swagger` in Development)
- MongoDB: `localhost:27017` (seeded with a starter team roster on first run)

Stop everything with:

```bash
docker compose down
```

Add `-v` to also drop the Mongo data volume.

### Ports

Host ports: frontend on 80 (`http://localhost`), backend on 5050 instead of 5000 (macOS AirPlay Receiver squats on 5000). Change them in [docker-compose.yml](docker-compose.yml) if they clash with something else on your machine.

## Running without Docker

**Backend** (requires the .NET 8 SDK and a local MongoDB):

```bash
cd backend
dotnet run --project ResearchRequests.Api
```

**Frontend** (requires Node 20+):

```bash
cd frontend
cp .env.example .env.local   # point VITE_API_BASE_URL at your backend
npm install
npm run dev
```

## Seed test data

Populate a running system with 100 sample research requests (varied titles/priorities, spread across all three statuses, partially assigned to team members) by hitting the public REST API — no direct DB access, so it works the same way against Docker Compose or a locally-run backend, and exercises real validation:

```bash
node scripts/seed-requests.mjs
```

Requires only Node (no install step — uses Node's built-in `fetch`). Defaults to `http://localhost:5050/api/v1`, matching `docker compose up`. Options:

```bash
node scripts/seed-requests.mjs --count=250 --api=http://localhost:5050/api/v1 --concurrency=20
```

`API_BASE_URL` env var works instead of `--api` too. Safe to run multiple times — it only adds requests, never deletes.

## Tests

**Backend** (unit + integration; integration tests spin up a real MongoDB container via Testcontainers, so Docker must be running):

```bash
cd backend
dotnet test
```

**Frontend:**

```bash
cd frontend
npm run test
```

## Decisions

**Prompts used** (Claude Code [Sonnet 5]):

```
Attached is a product requirements for a "Research requests management system" a client needs.
Your aim is to write a full-system design spec for the dev team ready for implementation. 
I want to find tune the requirements together with you, before we write the design spec.
The design spec will be then reviewed before implementation.

Few inputs before we start:
The Backend should be implemented using .Net Core
API should be RESTfull 

The Frontend using React+Vite, use LTS version
Database: MongoDB (as the instinct choice, as input reaserach requests, are very likly to stay simple JSON format)
UI state mangement: Zustand
UI Cache system: Tanstack/query
Error handling: API requests GET/POST/Patch should be all try/catched - Error display with none-distructive toaster. 
Use MUI as design system
Local deployment: Docker + Docker-Compose


As for the UI,  my own instinct is to make it a kanban board, similar to JIRA/Manday.
But I'll be have to hear other alternativs
```
```
write a script that creates and injects a small dataset of 100 test research requests. add execution instructions to readme
```
```
allow tikets transition between statuses directly from the sidebar, add a DD with allowed statuses for transition
```
```
frontend docker should build the artifacts (npm run build) rathe then running the dev server. add nginx proxy to serve the dist static folder, add nginx.conf to proxy FE request to API port 
```
```
run final code-review for the entire solution over the last commits, see what can be improved, take special attention on: backend requests validators, unit-tests and error-handling 
```

**Trade-offs** (see [docs/DESIGN_SPEC.md](docs/DESIGN_SPEC.md) §12 for detail):
- No authentication — open system by design for v1
- No search or pagination — dataset size doesn't need it yet
- Live sync via polling, not WebSockets
- No optimistic-concurrency check — concurrent edits are last-write-wins
- Logging only, no metrics/tracing
