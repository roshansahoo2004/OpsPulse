# OpsPulse

**[Open OpsPulse on Render](https://opspulse-i4o6.onrender.com)** · [GitHub repository](https://github.com/roshansahoo2004/OpsPulse)

The Render Free service can take about a minute to wake after 15 minutes
of inactivity. Allow the first page to load before trying again.

OpsPulse is a cloud service and incident management workspace built for the
Frigga Cloud Labs Software Developer Intern assessment. It helps an operator
answer three questions in one place. Which endpoints did I check, what did
they return, and which incidents still need attention?

**Checks run only when you select Check now.** A failed observation never
creates an incident automatically. An operator decides when to report,
investigate and resolve a problem.

[Local setup](#local-setup) · [API](#api-at-a-glance) · [Verification](docs/verification.md) · [CodeZero activities](docs/CODE0_USAGE.md)

The [assessment checklist](docs/readiness.md) maps the project to the review criteria and tracks pending evidence.

## Features

Sign in and use the sidebar or mobile Menu. The Dashboard loads current
owner totals and the five most recent checks and incidents. Refresh to
retrieve changes made elsewhere. There is no background polling.

1. In Services, choose Add service and enter a public HTTP(S) URL without
   credentials or secrets. Select Check now for a manual observation.
   Select a name for details, editing and deletion.
2. Use Report Incident on a degraded or offline service to preselect it,
   or start from Dashboard or Incidents and search the service picker.
   Only Save creates an incident. Cancel leaves the service unchanged.
3. Open an incident by title to edit its status. Resolve with optional
   notes. Reopen a resolved incident before moving it to investigating.
   Deleting a service preserves incident history and its original name.
4. Search and combine filters, then use Previous or Next. For a conflict,
   reload the latest record before editing again. Sign out on all devices
   ends the session. A session change in another tab clears the workspace.

## Architecture

The responsive dark interface uses React, JavaScript, Tailwind CSS and Vite.
Node.js and Express expose a same-origin JSON API. Mongoose persists accounts,
services and incidents in MongoDB.

```mermaid
flowchart LR
  UI[React workspace] -->|Cookie and JSON| API[Express middleware]
  API -->|Validated owner requests| C[Route handlers and controllers]
  C --> M[Mongoose models]
  M --> DB[(MongoDB)]
  C -->|Manual check| H[Target validation and DNS]
  H -->|Pinned HTTP or HTTPS GET| E[Public endpoint]
```

| Directory | Responsibility |
| --- | --- |
| `client/src` | Pages, controls, request hooks, navigation and API client |
| `server/src` | Config, routes, middleware, controllers, domain services and models |
| `server/test` | Isolated API and browser tests |
| `scripts` | Development smoke checks |
| `docs` | Review evidence and verification history |

## Local setup

Use Node.js 24 with npm, Git and a local MongoDB server listening on
`127.0.0.1:27017`. For the integrated test, install Chrome on Windows at
`C:\Program Files\Google\Chrome\Application\chrome.exe`.

From a fresh checkout in PowerShell, start MongoDB first, then run

```powershell
Set-Location D:\OpsPulse
npm.cmd ci
npm.cmd run dev
```

Use your checkout path if different. Both workspaces share the root lockfile.
Open http://127.0.0.1:5173 using this exact origin. Vite forwards `/api` to
Express. Register a local account to start with an empty dashboard.
Enter `q` in the development terminal to stop both servers.

### Server environment

Local defaults require no file. To override them, copy `server/.env.example`
to the ignored `server/.env`. Keep secrets out of client variables and Git.

| Variable | Local default | Constraint |
| --- | --- | --- |
| `NODE_ENV` | Unset | Use `production` only with production settings |
| `PORT` | `3000` | Integer from 1 to 65535 |
| `CLIENT_ORIGIN` | `http://127.0.0.1:5173` | Exact origin without trailing slash, HTTPS in production |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/opspulse_dev` | Dedicated named database in production |
| `JWT_TTL_SECONDS` | `900` | Integer from 1 to 3600 |
| `JWT_SECRET` | Generated for each dev run | Supply a private random value of at least 32 bytes for persistent sessions |

With an ephemeral key, restarting signs users out but preserves accounts.

## Checks

| Command | Purpose |
| --- | --- |
| `npm.cmd test` | Run the API and security suite with local MongoDB |
| `npm.cmd run verify:dev` | Check the running page, React entry module, health and anonymous session through Vite |
| `npm.cmd run build` | Build the client into `client/dist` |
| `npm.cmd run test:browser` | After building, exercise the client in headless Windows Chrome with a temporary profile |

Both test suites use random loopback ports, ephemeral keys and their own
`opspulse_test_` database. Teardown checks ownership before dropping it.
The browser test skips when Chrome or the build is missing. Check its pass count.

Run smoke checks in a second terminal while development is running.
`npm.cmd run build` produces static assets only. It does not deploy the app.

Phase 7 passed 44/44 local backend tests on `fa73d07`, including five
production cases. See the [verification log](docs/verification.md) for
earlier local and Windows browser results.

## Screenshots

### Desktop

The dashboard brings together the latest manual checks and incident activity.
These captures show a demo workspace at different times.

![Dashboard with four services, health distribution and a resolved incident](docs/screenshots/dashboard.png)

| Sign in | Services |
| --- | --- |
| ![OpsPulse sign-in form](docs/screenshots/login.png) | ![Service filters, health results and response times](docs/screenshots/services.png) |
| **Service details** | **Incidents** |
| ![Online service with its latest check time](docs/screenshots/service-details.png) | ![Incident list with severity and status filters](docs/screenshots/incidents.png) |
| **Report an incident** | **Review a resolution** |
| ![Report form with a demo payment gateway selected](docs/screenshots/report-incident.png) | ![Resolved incident with timestamps and resolution notes](docs/screenshots/resolved-incident.png) |

### Mobile

| Dashboard | Navigation |
| --- | --- |
| ![Mobile dashboard with service and incident totals](docs/screenshots/mobile-dashboard.png) | ![Open navigation drawer with Incidents selected](docs/screenshots/mobile-drawer.png) |

[Screenshot inventory](docs/screenshots/README.md)

## API at a glance

Paths below are relative to `/api`.

| Area | Methods and paths |
| --- | --- |
| Health | GET `/health` |
| Session | GET `/auth/csrf`, `/auth/me` · POST `/auth/register`, `/auth/login`, `/auth/logout` |
| Services | GET and POST `/services` · GET, PATCH and DELETE `/services/:id` · POST `/services/:id/check` |
| Incidents | GET and POST `/incidents` · GET, PATCH and DELETE `/incidents/:id` |
| Dashboard | GET `/dashboard/stats` |

## Known limitations and trade-offs

- Only the last check is stored. Status can age and does not measure uptime.
- In-memory limits and service deletion coordination assume one server process.
- Separate dashboard queries can reflect concurrent changes at different times.
- Render Free can sleep between visits. Hosted network restrictions and
  recovery procedures still need operator confirmation.

## Authentication

The client fetches `GET /api/auth/csrf` before sending JSON to `POST /api/auth/register`,
`/login` or `/logout`. The server requires an exact origin match and verifies the
signed header against the cookie, browser nonce and current session. Registration
and login rotate the cookies. `GET /api/auth/me` restores the user after refresh.
The JWT stays in an HttpOnly, SameSite=Lax cookie and expires after 15 minutes
by default. Logout increments the user's session version, invalidating all devices.

Passwords must be 10–128 characters and are stored as salted scrypt hashes.
Registration reports duplicates with HTTP 409, which can disclose account existence.
Login and registration share a process-local limit of 30 attempts per IP per 15 minutes.

## Production deployment

Follow the [Atlas and Render guide](docs/deployment.md) for a single Node web
service. Build at the repository root with `npm ci --include=dev && npm run build`
and start with `npm start -w server`. Express serves `client/dist` and `/api`
on one HTTPS origin behind Render. Use `/api/health` for liveness.

Production requires `NODE_ENV=production`, a dedicated database in `MONGO_URI`,
the exact HTTPS `CLIENT_ORIGIN` and a private random `JWT_SECRET` of at least
32 bytes. Production cookies require HTTPS. Never expose secrets to Vite.
The deployed app uses MongoDB Atlas. See the [release checklist](docs/readiness.md#phase-7-release-gates)
for outstanding security checks.

The operator reported successful registration, login, refresh, logout,
re-login, service creation, manual checks, incident resolution and reopening,
mobile navigation, data persistence and cross-account UI isolation.
Google Homepage was online (135 ms), JSONPlaceholder API online (55 ms)
and Payment Gateway Demo offline (209 ms). The dashboard showed three
services, two online and one offline, with one resolved incident, zero
active incidents and zero critical active incidents.

## Service management

Use the same session cookie for every request. For writes, fetch `GET /api/auth/csrf`
with that cookie jar and send the returned token in `X-CSRF-Token` with the configured
`Origin`. Use JSON. Only the signed-in owner can access a service. Foreign and missing
records both return 404. Each ID is 24 hexadecimal characters.

| Method and path | Request and response |
| --- | --- |
| POST /api/services | Create a service. Returns 201 and `{service}` |
| GET /api/services | Returns `{items,total,page,limit}` for this owner |
| GET /api/services/:id | Returns `{service}` |
| PATCH /api/services/:id | Change one or more writable fields. Returns `{service}` |
| DELETE /api/services/:id | Returns 204 after detaching incidents. Their original service names remain available |
| POST /api/services/:id/check | Empty body or `{}`. Checks the stored URL and returns 200 with `{service}` even when offline |

Provide a trimmed `name` (1–100 characters), a public `url` (up to 2048 characters)
and an `environment` of `development`, `staging` or `production`. An optional
`description` can contain up to 2000 characters. Keep credentials and tokens out
of URLs, including query strings. Ownership, timestamps and health are server-managed.

List results are newest first, with descending ID breaking ties. Combine exact
`status` and `environment` filters with `q` (literal, case-insensitive name or URL
search, up to 100 characters). Pages start at 1 and stop at 1000. The default
`limit` is 20 with a range of 1–50. For example, use
`GET /api/services?environment=staging&status=unknown&q=api&page=1&limit=10`.

## Manual health checks

Only the latest observation is stored. New services and changed URLs start at
`unknown` with null `responseTimeMs` and `lastCheckedAt`. A URL revision prevents
an old check from writing after a change, even if the original URL is restored.

| Observation | Status |
| --- | --- |
| 2xx in under 2000 ms | online |
| 2xx in 2000 to under 5000 ms | degraded |
| Redirects, other non-2xx responses, DNS, connection, protocol or TLS failures, or timeout | offline |

The five-second deadline covers DNS, connection establishment, TLS and response
headers together. Elapsed time is measured before database persistence. URL saves
validate DNS without sending HTTP. Each check revalidates every A and AAAA answer.
Any unsafe address blocks the request. Only HTTP on 80 and HTTPS on 443 are allowed.
The GET uses a fresh connection pinned to one validated address, with the original
Host and TLS identity. It forwards no credentials, follows no redirects, caps
headers at 16 KiB and closes the response at headers without buffering the body.
Restrict network egress at deployment as an additional safeguard.

Invalid input returns 400. A blocked target or unverifiable URL on save returns 422
and leaves the last observation intact. A stale result returns 409. A rate or
capacity limit returns 429. Errors include a safe `error` message.

**Limits are in memory and apply to a single server instance.** Per owner, each
minute allows 10 checks, 10 URL submissions and 60 list requests in separate
buckets. Only one check per service can run at a time. Checks and URL validation
share two slots per owner and eight total. Lists have a separate pool of the
same size. Database list operations and check writes each have a two-second
driver timeout. Restarting resets the counters. Multiple instances would need
shared coordination before relying on these limits.

## Incidents

Use the service API's session cookie, exact origin and CSRF header for writes.
For example, send this JSON to `POST /api/incidents` after substituting an owned
service ID.

```json
{
  "serviceId": "0123456789abcdef01234567",
  "title": "Checkout requests timing out",
  "description": "Customers cannot complete orders.",
  "severity": "high"
}
```

| Method and path | Response |
| --- | --- |
| POST /api/incidents | 201 with `{incident}` in the open state |
| GET /api/incidents | 200 with `{items,total,page,limit}` |
| GET /api/incidents/:id | 200 with `{incident}` |
| PATCH /api/incidents/:id | 200 with the updated `{incident}` |
| DELETE /api/incidents/:id | 204 with no body |

Title (1–150 characters), severity (`low`, `medium`, `high`, `critical`) and an
existing owned service are required. Description and resolution notes allow
up to 2000 characters each, subject to the 8 KiB JSON request limit. Only
title, description, severity, status and resolutionNotes are editable. Ownership,
the service association, snapshot and timestamps are server-managed.

Combine `serviceId`, `status` and `severity` with `q` for literal case-insensitive
search of title, description and the original service name. The search accepts
up to 100 characters. Results sort by descending creation time, then descending
ID. Pages range from 1 to 1000, with 20 records by default and a maximum of 50.
For example, use `GET /api/incidents?status=open&severity=high&q=checkout&page=1&limit=10`.

| Current state | Allowed changes |
| --- | --- |
| open | investigating or resolved |
| investigating | open or resolved |
| resolved | open |

Resolve with `{"status":"resolved","resolutionNotes":"Capacity restored"}`.
Notes are optional and editable when the resulting state is resolved. The
server sets `resolvedAt` once per resolution. Repeated edits while resolved
preserve that time. Reopening clears the time and retains notes for context.
Reopen before investigating again. Invalid transitions and conflicting edits
return 409. Reload before retrying. Invalid input returns 400, missing or
foreign resources return 404. An incident never changes service health.

Incident mutations share a limit of 60 attempts per owner per minute (429).
The storage limit is 50,000 incidents per owner, matching 1000 pages of 50.
Only one create per owner can proceed at once. Overlapping creates and a
full quota return 409 with distinct error codes.

### Service history and consistency

The server copies the owned service name into `serviceNameSnapshot` at creation.
Renames do not change it. Deleting a service sets related `serviceId` values
to null and keeps incidents searchable, editable and included in counts.

Standalone MongoDB is supported without transactions. A single server process
coordinates creation and deletion by owner and service. Contention returns
409. A completed deletion prevents new links. Removing the service and
detaching incidents are separate writes. Reads mask missing references as
null, and startup repair clears interrupted links in batches of 100 before
listening. A failed deletion request can therefore leave the service already
removed. Retry the DELETE to finish a pending detach. A service filter for
a missing service yields no matches even before repair. Multiple writers or server instances would require shared coordination.

## Dashboard

`GET /api/dashboard/stats` takes no filters. All data belongs to the signed-in
owner. The response for a new account is shown below.

```json
{
  "services": {"total":0,"online":0,"degraded":0,"offline":0,"unknown":0},
  "incidents": {
    "total":0,"active":0,"resolved":0,"criticalActive":0,
    "bySeverity":{"low":0,"medium":0,"high":0,"critical":0},
    "byStatus":{"open":0,"investigating":0,"resolved":0}
  },
  "recentIncidents":[],
  "recentlyCheckedServices":[]
}
```

Active includes open and investigating. Recent lists contain at most five
records each, newest first by creation time or last check time, with descending
ID breaking ties. Never-checked services count as unknown and stay out of the
recent checks list. Separate reads can observe concurrent updates at different
times. Dashboard and incident list reads each allow 60 requests per owner per
minute and use separate capacity limits.

See [verification](docs/verification.md) and [CodeZero activity](docs/CODE0_USAGE.md).
