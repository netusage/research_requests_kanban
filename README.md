# Research Requests

A Kanban-style tool for a research team to triage and track work requests submitted by users across the org.

Full design/architecture details, API contract, and the decisions behind them: [docs/DESIGN_SPEC.md](docs/DESIGN_SPEC.md).

**Stack:** .NET 8 (REST API) · MongoDB · React 19 + Vite · Zustand · TanStack Query · Tailwind + MUI · Docker Compose

## Running it

```bash
docker compose up -d
```

- Frontend: http://localhost:5174
- Backend API: http://localhost:5050/api/v1 (Swagger UI at `/swagger` in Development)
- MongoDB: `localhost:27017` (seeded with a starter team roster on first run)

Stop everything with:

```bash
docker compose down
```

Add `-v` to also drop the Mongo data volume.

### Ports

Host ports are non-default to avoid common local conflicts: 5050 instead of 5000 (macOS AirPlay Receiver squats on 5000), 5174 instead of 5173 (in case another project is already using it). Change them in [docker-compose.yml](docker-compose.yml) if they clash with something else on your machine.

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
