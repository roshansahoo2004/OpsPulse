# OpsPulse deployment

## Current deployment

[OpsPulse](https://opspulse-i4o6.onrender.com) runs on Render Free with
MongoDB Atlas. The operator matched revision `fa73d07` to GitHub and the
local checkout. Use `CLIENT_ORIGIN=https://opspulse-i4o6.onrender.com`.
[Render Free](https://render.com/docs/free) can sleep after 15 idle minutes.
Allow about a minute for the first request to wake the service.

**Atlas network restriction failed.** The operator confirmed active
Render ranges `74.220.48.0/24` and `74.220.56.0/24`. The shared Atlas
project also permits `0.0.0.0/0`, so any IPv4 source can attempt a
connection. The operator retained this entry because other applications
may depend on it. The dedicated user has only `readWrite` on
`opspulse_prod`. This limits database privileges but leaves network
access broad. Backup and recovery availability remain unverified.

The [project access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/)
affects all clusters in the project. Coordinate with other owners before
changing it or move OpsPulse to a dedicated project. The steps below
describe a new deployment. See [live results](verification.md#phase-7-results)
for the actual checks.

## Setup prerequisites

Use one Render Node web service and a dedicated MongoDB Atlas database.
The service owner performs the account steps. Check availability, costs
and backup options first. Stop if setup would incur charges. Keep all
credentials out of chat, Git, screenshots, issue reports and build commands.

## MongoDB Atlas

1. In Atlas select the organization, create a project for OpsPulse and open
   **Database → Clusters → Create**. Choose an available cluster and a region
   close to the intended Render region. Wait for provisioning. Start empty,
   without sample data or copies of local databases.
2. In **Security → Database & Network Access → Database Users**, add a
   database user with password authentication. Generate a unique random
   password in a password manager. Under specific privileges grant only
   `readWrite` on database `opspulse_prod` (all collections). Restrict access
   to this cluster. Remove any default project-wide role. This is separate
   from the account that manages Atlas.
3. After creating the Render service below, open its **Connect → Outbound**
   tab. Add every displayed outbound CIDR individually to the dedicated
   Atlas project's **IP Access List**. Wait until active. These ranges can
   be shared across a region. Keep authentication and TLS enabled. Never
   allow `0.0.0.0/0`, add a developer IP for the hosted app or guess a range.
   If ranges are unavailable, resolve network access before proceeding.
4. In **Clusters → Connect → Drivers**, choose Node.js and copy the Atlas
   SRV template privately. Percent-encode the username and password separately
   once, insert `opspulse_prod` between the slash and query string and keep
   the Atlas host and driver options. The shape is

   ```text
   mongodb+srv://<encoded-user>:<encoded-password>@<atlas-host>/opspulse_prod?retryWrites=true&w=majority
   ```

5. Store the complete value only as the Render service's **MONGO_URI**.
   Mongoose selects the database from the path. On startup the server waits
   for the connection, initializes the User, Service and Incident models and
   their indexes, then repairs interrupted service deletions before listening.
   Verify startup, indexes in Atlas and persistence after reconnect before
   signing off. Never run the automated suites against Atlas.

See [Atlas cluster options](https://www.mongodb.com/docs/atlas/create-database-deployment/),
[database users](https://www.mongodb.com/docs/atlas/security-add-mongodb-users/),
[IP access lists](https://www.mongodb.com/docs/atlas/security/ip-access-list/),
[driver configuration](https://www.mongodb.com/docs/atlas/driver-connection/)
and [Render outbound addresses](https://render.com/docs/outbound-ip-addresses).

## Render web service

Run the local checks first. Review the changes and publish the tested revision
to GitHub yourself. In Render choose **New → Web Service**, connect GitHub,
authorize the repository and select the following settings.

| Setting | Value |
| --- | --- |
| Repository and branch | `roshansahoo2004/opspulse` on `main` |
| Root Directory | Leave blank for the repository root and shared lockfile |
| Runtime and scale | Node, one instance and one server process, near Atlas |
| Auto-Deploy | Off while validating. Deploy the reviewed revision manually |
| Build Command | `npm ci --include=dev && npm run build` |
| Start Command | `npm start -w server` |
| Health Check Path | `/api/health` |

The build needs Vite and Tailwind from devDependencies. The root build runs
the client workspace. The server start script runs Express without Vite.
No separate static site, rewrite service or CORS configuration is needed.

Under **Environment**, set these values at service scope.

| Variable | Value |
| --- | --- |
| `NODE_VERSION` | `24.24.0` (explicit Node 24 pin). Check the version in Render's build log |
| `NODE_ENV` | `production` |
| `CLIENT_ORIGIN` | Exact assigned HTTPS origin including scheme and hostname, no trailing slash, path, wildcard or query |
| `MONGO_URI` | Private, database-specific SRV URI from the Atlas steps |
| `JWT_SECRET` | Generate a new 64-character random hexadecimal string with a cryptographically secure password manager. Store privately and keep stable across deploys. Rotation invalidates sessions |
| `JWT_TTL_SECONDS` | Optional, defaults to `900`. Valid range 1–3600 |

Render supplies `RENDER=true` and `PORT`. Leave both alone. Never use
`VITE_` for private values. If the assigned domain and ranges appear only
after service creation, leave `CLIENT_ORIGIN` and `MONGO_URI` unset until
then. An initial start with missing settings will fail closed. Complete
Atlas steps 3–5, copy the actual HTTPS origin from Render, save the settings
and choose **Manual Deploy → Deploy latest commit** after checking the SHA.

Check the build version, revision and successful Vite build in the logs.
Look for `API listening on port` and verify HTTPS `GET /api/health` returns
200 and `{"status":"ok"}`. This proves the process started after database
initialization. Health is a liveness endpoint and does not ping Atlas on
each request. For a startup failure, check the settings, built entry, Atlas
access list, database role and connection options privately.

Render terminates HTTPS. Express binds `0.0.0.0` on the assigned port. On
Render, only an immediate loopback or private peer is trusted for one hop.
The rightmost forwarded IP determines the login quota in that case. Keep
untrusted services off the private network. Confirm actual client attribution
at the edge before release. A shared proxy IP could pool quotas. Do not
enable blanket proxy trust. Limit outbound access to required destinations
where supported and review backup and restore options. Keep writes quiet
during redeploys because old and new processes can briefly overlap.

References include [Render web services](https://render.com/docs/web-services),
[Node versions](https://render.com/docs/node-version),
[built-in variables](https://render.com/docs/environment-variables),
[deploy controls](https://render.com/docs/deploys) and
[Express proxy trust](https://expressjs.com/en/guide/behind-proxies/).

## Hosted verification

Use the actual service URL after the local [browser gate](verification.md#phase-7-local-verification)
passes. Record the deployed SHA, date, public origin and observed outcomes.
Use two dedicated, nonpersonal demo accounts in separate browser profiles.
Keep passwords, cookie contents, tokens and private logs out of the evidence.

- Verify HTTP redirects to HTTPS. Check health, reload the dashboard and
  hash routes, confirm JS and CSS MIME types and verify unknown API paths
  return JSON 404s while missing assets return 404.
- Register, refresh, sign out, confirm anonymous refresh, sign in again
  and confirm logout invalidates a second session. Inspect the session,
  browser and CSRF cookies for Secure, HttpOnly and SameSite=Lax.
- On the authorized service, check a benign write with missing CSRF and
  one with an incorrect origin but otherwise valid CSRF. Expect 403 with
  no mutation. Check sanitized invalid input and anonymous 401 responses.
  Compare login rate-limit counters from two controlled networks with
  a few requests. Confirm per-client isolation without exhausting quotas.
- Create and edit a demo service. Run a manual check only against an
  explicitly permitted public HTTP(S) target. Compare its actual observation
  and timestamp with the dashboard. Review deployed egress controls and
  the tested address policy. Do not probe private or metadata addresses.
- Create, investigate, resolve and reopen a linked incident. Verify account
  B cannot read account A's known demo service or incident by ID (404).
  Check lists, recent activity, counts and mobile drawer keyboard behavior.
- After an owner-approved restart, check shutdown logs, reconnect and
  confirm data persisted in Atlas. Delete the demo service and verify
  retained incident history. Clean up demo records and record any limits.
