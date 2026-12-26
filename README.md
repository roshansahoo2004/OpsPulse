# OpsPulse

Phase 2 provides registration, sign-in, session restoration and sign-out across devices.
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

For Phase 2, all eight API tests passed. Chrome's GPU process could not start
inside CodeZero, so the user ran the browser test independently in VS Code
PowerShell. It passed with no skips. See [verification](docs/verification.md).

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

See [verification](docs/verification.md) and [CodeZero activity](docs/CODE0_USAGE.md).
