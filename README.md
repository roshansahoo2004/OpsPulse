# OpsPulse

Phase 2 provides registration, sign-in, session restoration and sign-out across devices.
Phase 3 adds a service management API and on-demand HTTP health checks.
Phase 4 adds manual incidents and dashboard statistics for the signed-in owner.
React and Tailwind run through Vite. Express uses Mongoose for persistence.

## Phase 5 workspace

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

The workspace uses a dark theme throughout. The mobile drawer shares the
sidebar background so inactive navigation labels and icons stay readable.
See [Phase 5 verification](docs/verification.md#phase-5-final-verification--dark-theme-2026-12-27)
for the final automated results and user-reported manual checks.

## Local setup

Use Node 24, npm and MongoDB listening on `127.0.0.1:27017`. Run commands
from the repository root. On Windows use `npm.cmd` in PowerShell.

1. Run `npm.cmd install` on a fresh checkout. Both workspaces share the root lockfile.
2. Start MongoDB. Local defaults work without a file. For overrides, copy
   `server/.env.example` to the ignored `server/.env`. Development uses
   `opspulse_dev` and generates a signing key on startup when none is configured.
   Restarting then signs users out but preserves their accounts.
3. Run `npm.cmd run dev` and open http://127.0.0.1:5173. Use this exact origin.
   Vite forwards `/api` to Express on port 3000. Enter `q` to stop both.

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

Phase 4 passed 39/39 automated tests, including all 27 Phase 2 and Phase 3
regressions, and 4/4 development smoke checks. The production build and Git
whitespace check passed, and the security review is complete.

Chrome's GPU process failed inside the CodeZero execution environment.
The user independently ran `npm.cmd run test:browser` in the normal VS Code
PowerShell terminal. The browser authentication regression passed 1/1.
See [verification](docs/verification.md) for the results by phase.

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

Production requires `NODE_ENV=production`, an explicit MongoDB URI with a dedicated
database name, an HTTPS `CLIENT_ORIGIN` and a high-entropy `JWT_SECRET` of at least
32 bytes. Keep secrets server-side. Serve the built client and proxy `/api` under
one HTTPS origin. The proxy must run on loopback and overwrite forwarded IP headers.
Production cookies require HTTPS. The Vite dev server is for local use only.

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
