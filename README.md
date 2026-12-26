# OpsPulse

Phase 2 provides registration, sign-in, session restoration and sign-out across devices.
Phase 3 adds a service management API and on-demand HTTP health checks.
React and Tailwind run through Vite. Express uses Mongoose for persistence.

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

Phase 3 passed 27/27 automated tests, including eight Phase 2 authentication
regressions, and 4/4 development smoke checks. The production build passed
and all three risks identified in the security review were addressed.
Chrome's GPU process could not start inside CodeZero. The user independently
ran the same browser authentication test in the normal VS Code PowerShell
terminal and it passed 1/1. See [verification](docs/verification.md).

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
| DELETE /api/services/:id | Returns 204. Deletes only the service, with no cascade to future incidents |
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

See [verification](docs/verification.md) and [CodeZero activity](docs/CODE0_USAGE.md).
