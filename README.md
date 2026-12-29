# QuickOps · Ops Queue

A coordinator can triage requests, see agent workloads and allocate pending work in one pass. The queue distinguishes requests awaiting a run from requests blocked by missing skills or capacity.

![Initial queue](screenshots/dashboard.png)

## Run locally

Use Node.js 24.x (tested with 24.11.1), npm 11 and a writable project directory. The application uses Next.js 16 App Router, React 19, strict TypeScript, better-sqlite3, Zod, Tailwind CSS, Lucide React and Vitest. Fonts are bundled locally.

From the extracted project directory, select Node 24 with `nvm use` if using nvm. Then run

```sh
npm ci
npm run dev
```

Visit http://localhost:3000. The first page or API read creates `queue.sqlite` and imports the original seed in one transaction. No environment file or separate migration is needed. Run Assignment operates on the entire pending queue regardless of filters.

Stop the server before switching modes. For production run

```sh
npm run build
npm start
```

To discard all local demo data, stop the server, run `npm run reset` and restart. This removes only the default database. The next visit restores nine pending requests and twelve free points.

## Checks

```sh
npm test
npm run typecheck
npm run lint
```

The 45 Vitest cases run without touching the development database.

| Suite | What it verifies |
| --- | --- |
| assignment | Priority, time and ID ordering, skill matching, capacity, ties and empty inputs |
| validation | Missing fields, wrong types, numeric bounds, trimming and Unicode title lengths |
| format-utc | Stable punctuation, midnight and UTC date rollover |
| api | Malformed JSON, rejected input, creation, listing, assignment, capacity updates and repeat runs using in-memory SQLite |
| database | Seed results, reopening, new work, forced rollback and simultaneous assignment from four Node processes using temporary database files |

## Architecture

```text
Browser ── page load / refresh ──> Server Component ──┐
   └───── JSON requests ────────> Route handlers ────┤
                                    │                ▼
                               Zod validation    Queue store ── SQLite
                                                     │
                                              Pure assignment
```

The dashboard renders a single snapshot of requests and capacities. Filters operate locally. After a successful write, the client refreshes the server page to get a consistent snapshot.

## HTTP API

All responses are JSON. List endpoints return arrays ordered by ascending string ID.

| Method and route | Result |
| --- | --- |
| GET /api/agents | 200 with id, name, skills, capacityPoints, usedCapacity and remainingCapacity per agent |
| GET /api/requests | 200 with all request fields, assignedAgentId, assignedAgent (id, name, skills and capacityPoints) and unassignedReason |
| POST /api/requests | 201 with the new pending request |
| POST /api/assign | 200 with new assignments and all remaining reasons. No body required |

Create a request with exactly four fields. Titles are trimmed to 3–120 characters. Priority must be an integer from 1 to 3 and effort an integer from 1 to 5. Skills are api, ui, data or security.

```sh
curl -X POST http://localhost:3000/api/requests -H 'Content-Type: application/json' \
  -d '{"title":"Update settings panel","priority":2,"skill":"ui","effortPoints":1}'
```

Example response (the server supplies ID and UTC time)

```json
{"id":"R110","title":"Update settings panel","priority":2,"skill":"ui","effortPoints":1,"createdAt":"2026-12-29T07:00:00.000Z","assignedAgentId":null,"assignedAgent":null,"unassignedReason":null}
```

Malformed JSON returns 400 with `{"error":"Malformed JSON"}`. Invalid fields return 422 with an error and a fields map. Storage failures return 500 with a generic error message.

## Seed walkthrough

Before creating additional requests, run `curl -X POST http://localhost:3000/api/assign`. Expected first response

```json
{
  "newlyAssignedCount": 6,
  "newlyAssignedIds": ["R101","R103","R102","R107","R104","R109"],
  "unassignedIds": ["R105","R106","R108"],
  "unassigned": {"R105":"no_matching_skill","R106":"no_capacity","R108":"no_capacity"}
}
```

| Agent | Requests | Used |
| --- | --- | --- |
| Anika (A1) | R102, R107 | 4/4 |
| Dev (A2) | R101, R104, R109 | 5/5 |
| Mira (A3) | R103 | 2/3 |

R104 uses one of Dev’s two remaining points. For R109, both Dev and Mira can handle data work and each would have zero points after accepting it. A2 sorts before A3, so Dev gets R109. One point remains overall. Repeating the operation returns zero new assignments, an empty newlyAssignedIds list and the same three blocked requests.

## Design Notes

- **Data model.** Each request references at most one agent by foreign key. A null agent and null reason mean pending. SQLite strict tables and checks constrain values and prevent assigned rows from carrying failure reasons. Small, fixed skill lists fit in JSON arrays. Capacity is derived from assigned effort.
- **Algorithm.** The pure function in `lib/assign.ts` deducts all existing work, then orders pending rows by priority, creation instant and lexical ID. For each row it ranks skilled agents who can fit the work by descending capacity after allocation, then ascending lexical ID. It debits the winner immediately. No skilled agent gives no_matching_skill. No fit gives no_capacity.
- **Cost.** For R total requests, U pending requests and A agents, the pure function takes O(R + A + U log U + U × A) time and O(U + A) extra space. Skills come from a fixed set. Each pending request scans agents once. Subtracting the same effort from each eligible agent preserves their capacity ranking.
- **Concurrency and rollback.** BEGIN IMMEDIATE reserves the write transaction before reading assignments. A second writer waits for the first commit, then sees the updated workload. If the lock times out the operation fails without partial writes. The rollback test aborts a late reason update and verifies the entire snapshot is unchanged.
- **Persistence.** SQLite user_version marks successful seeding. Request creation reserves the writer lock before generating the next numeric request suffix. Assignment writes only new matches and changed reasons. Server rendering reads both lists in one snapshot.
- **Assumptions and tradeoffs.** IDs use the supplied R-number convention. Times are shown in UTC. Assignments consume capacity indefinitely. This local, single-host tool reads the full queue and uses synchronous SQLite for simplicity. Other browser sessions need a refresh to see changes.
- **With more time.** Add a Playwright regression suite for keyboard navigation and responsive filtering alongside the Vitest suite.

## Screenshots

![Assignment results](screenshots/assignment-results.png)
![New request dialog](screenshots/create-request.png)

[Mobile queue](screenshots/mobile.png)

