# OpsPulse verification

## Phase 7 results

**December 28, 2026** · [Live app](https://opspulse-i4o6.onrender.com) · [GitHub](https://github.com/roshansahoo2004/OpsPulse)

The operator verified `fa73d07` locally, on GitHub and on Render.
CodeZero checked local HEAD and the cached upstream reference. The
following results supersede the earlier preparation notes.

### Independent terminal results supplied by the operator

| Check | Outcome |
| --- | --- |
| Production build | 35 modules in 158 ms |
| Backend and browser | 44/44 backend (39 baseline, 5 production) and 2/2 browser. Zero failures, cancellations or skips |
| `git diff --check` | Passed |
| HTTPS page and health | Both 200. Page served `Referrer-Policy: same-origin` |
| Registration CSRF | Missing token, foreign origin and null origin each returned 403. Valid origin and token with invalid input returned 400 |

CodeZero separately ran the local backend suite (44/44) and development
smoke checks (4/4 with Vite's native config loader). The hosted results
above came from the operator.

### Browser and API checks reported by the operator

The browser, CSRF and authenticated session cookies all had Secure,
HttpOnly, SameSite=Lax and Path=/. Host-only scope was confirmed for
browser and CSRF. A cross-account service request returned `NOT_FOUND`.
The operator verified incident API isolation without supplying a response
code. No cookie values or account identifiers are recorded.

Registration, login, refresh, logout, re-login, persistence, mobile
navigation and account separation worked. The operator created services,
ran manual checks and created, resolved and reopened an incident.

| Manual observation | Status | Time |
| --- | --- | ---: |
| Google Homepage | Online | 135 ms |
| JSONPlaceholder API | Online | 55 ms |
| Payment Gateway Demo | Offline | 209 ms |

The final dashboard reconciled 3 services (2 online, 1 offline) and
1 incident (0 active, 1 resolved, 0 critical active).

### Screenshot evidence and limits

The [nine privacy-reviewed gallery images](screenshots/README.md) document the
earlier UI. They do not establish hosted headers or current counts.
No new screenshots were added. [Atlas access](deployment.md#current-deployment)
remains broad. Hosted proxy attribution, quota separation, recovery,
service editing and deletion with history, investigation status and demo
cleanup were not independently confirmed. CodeZero changed no live data.

## Phase 7 — deployment preparation

The user independently ran the following in normal VS Code PowerShell after
the sandbox could not confirm the live ref.

```text
git ls-remote https://github.com/roshansahoo2004/opspulse.git refs/heads/main
675f8595b8f097f3a299e8f26b630b12e0496d3a refs/heads/main
```

Before Phase 7 edits, `git status --short --branch` showed only
`## main...origin/main`. Both lines of `git rev-parse HEAD origin/main`
matched that SHA. This resolves the baseline synchronization check.
The deployment revision must be checked separately after publication.

### Phase 7 local verification

| Command | Observed in the Windows checkout |
| --- | --- |
| `npm.cmd run build` | Vite 8.4.6, 35 modules, 126 ms. CSS 15.71 kB (4.50 kB gzip), JS 242.11 kB (76.25 kB gzip) |
| `npm.cmd test` | Intermediate runs passed 41/41 and 43/43. Final run passed **44/44** in 7051.0468 ms, zero failed, cancelled, skipped or todo |
| `npm.cmd run dev` | Direct and Vite-proxied health OK on ports 3000 and 5173. Entering `q` stopped both with exit 0 |
| `npm.cmd run verify:dev` | 4/4 OK for `/`, `/src/main.jsx`, `/api/health` and `/api/auth/me` |
| `npm.cmd run test:browser` | **1 passed, 1 failed**, zero cancelled, skipped or todo, 1920.4927 ms. Routing regression passed in 0.8092 ms. Integrated Chrome case failed in 1321.2484 ms |
| `git diff --check` | Exit 0 on tracked edits. Git reported LF to CRLF conversion warnings |

The original 39 cases still cover owner isolation, authentication, validation,
incident history, dashboard consistency, DNS policy and pinned HTTP checks.
Five production cases in [production.test.js](../server/test/production.test.js)
exercise configuration and host binding settings, sanitized startup rejection
with a missing secret or invalid MongoDB port, the built Vite entry and MIME
types, HTML fallback and API boundaries, exact origin and CSRF checks, cookie
attributes and the 30-attempt quota with simulated forwarded addresses.
The tests use local HTTP and isolated MongoDB data. The development stop
exercised the shutdown function. Hosted SIGTERM, TLS termination, proxy
attribution, Atlas access and persistence remain unverified.

Chrome repeatedly exited with GPU code `-1073741790` and reported
`GPU process isn't usable`. The external launcher failed during setup
refresh before a second run could start. The Phase 6 pass is historical.
With local MongoDB running and Chrome installed, run in normal VS Code
PowerShell outside the sandbox on this revision.

```powershell
Set-Location D:\OpsPulse
npm.cmd run build
npm.cmd run test:browser
```

### Task 4 independent verification

The subsequent sandbox run passed navigation but Chrome again failed at GPU
startup. The user then ran the commands above in normal VS Code PowerShell
outside the sandbox and reported these results.

| Check | Independent result |
| --- | --- |
| Production build | Passed, 35 modules in 140 ms |
| Navigation regression | Passed in 0.8022 ms |
| Integrated browser regression | Passed in 4253.0323 ms |
| Browser suite | 2/2 passed in 4879.958 ms, 0 failed, 0 cancelled, 0 skipped, 0 todo |

This resolves the local browser blocker. Together with the previous 44/44
backend tests, 4/4 smoke checks and clean whitespace check, this completes
Task 4's local regression work. Hosted checks were pending at that point.
See [Phase 7 results](#phase-7-results) for the later deployment evidence.

## Phase 4 — December 27, 2026

The agent confirmed `D:/OpsPulse`, the expected GitHub origin and a clean
`main...origin/main` at the start. `git check-ignore server/.env` printed
`server/.env`. Dependencies were already installed.

| Command | Observed result |
| --- | --- |
| `npm.cmd test` | 29, 35 and 37 tests passed after the first three tasks. After review fixes, 39 passed, 0 failed, cancelled or skipped, including all 27 previous cases |
| `npm.cmd run dev` | Direct and proxied health OK on ports 3000 and 5173. Clean shutdown with q and exit 0 |
| `npm.cmd run verify:dev` | 4/4 OK for /, /src/main.jsx, /api/health and anonymous /api/auth/me |
| `npm.cmd run build` | Vite 8.4.6 transformed 17 modules and built in 191 ms |

The isolated local database tests cover owner and CSRF enforcement, field
allowlists, escaped search, pagination, resolution and reopening, snapshots,
both service deletion race orderings, stale edits and startup recovery.
Dashboard fixtures include empty accounts, mixed severities and statuses,
unknown services, deleted services, tied timestamps and two owners.
Review regressions injected a failed detach and simulated a full quota.
See [CodeZero activity](CODE0_USAGE.md) for findings and mitigations.

`git diff --check` exited 0 with LF-to-CRLF warnings only. Git status showed
nine modified files and eleven new backend and test files.

### Browser authentication regression passed independently

`npm.cmd run test:browser` reported 0 passed and 1 failed inside CodeZero.
Chrome's GPU process exited with -1073741790 before the application assertions.
The elevated retry failed to launch with `helper_unknown_error: setup refresh had errors`.

The Chrome GPU restriction occurred inside the CodeZero execution environment.
The user independently ran the same command in the normal VS Code PowerShell
terminal from `D:\OpsPulse` and reported the following Phase 4 result.

| Scenario | Outcome | Duration |
| --- | --- | --- |
| Browser registration, refresh, logout and anonymous refresh | Passed | 1684.0641 ms |

The full run took 2726.1065 ms. Of 1 test, 1 passed, 0 failed, 0 were
cancelled, 0 were skipped and 0 were marked todo.

### Final Phase 4 results

All 39 automated tests passed, including all 27 Phase 2 and Phase 3 regressions.
The four development smoke checks and the separate browser authentication
regression passed. The production build and Git whitespace check passed.
The security review is complete.

## Phase 3 — December 27, 2026

The agent checked the root, GitHub origin and branch with `git rev-parse --show-toplevel`,
`git remote get-url origin` and `git status --short --branch`. They matched
`D:/OpsPulse`, `roshansahoo2004/opspulse` and `main`. The initial working tree
was clean. `git check-ignore server/.env` printed `server/.env`. No install was run.

| Command | Agent-observed outcome |
| --- | --- |
| `npm.cmd test` | 12, 15, 20 and 24 tests passed at successive implementation steps. After security fixes, 27 passed, 0 failed, 0 skipped, including the original 8 authentication tests |
| `npm.cmd run dev` | Direct and proxied health OK on loopback ports 3000 and 5173. Entering q stopped both with exit 0 |
| `npm.cmd run verify:dev` | All four passed for /, /src/main.jsx, /api/health and anonymous /api/auth/me |
| `npm.cmd run build` | Vite 8.4.6 transformed 17 modules and built in 204 ms |
| `git diff --check` | Exit 0 with LF-to-CRLF warnings only |
| `git status --short --untracked-files=all` | Seven modified files and twelve new service and test files. No environment files listed |
| `npm.cmd run test:browser` | 1 failed before application assertions. CodeZero Chrome GPU process exited with -1073741790. Elevated retry failed with `helper_unknown_error: setup refresh had errors` |

The isolated tests used random local MongoDB databases. Service tests exercised
two owners, CRUD, mutation protection, invalid inputs, bounded literal searches,
pagination, check quotas, overlap, deletion and A-to-B-to-A edits. Controlled
DNS, clocks and transports verified mixed-address rejection, mapped IPv6, pinned
request options and hostname checks, redirects, status thresholds and cancellation.
In one simulation DNS consumed 4200 ms and the pending HTTPS request was destroyed
800 ms later. The database failure test checked the timeout passed to the driver
and simulated a failed write. No real network outage, external destination or
live TLS handshake was used. The initial test run warned about Mongoose
`validateSync`. The model test now uses async validation.

### Independent browser regression passed

The Chrome GPU restriction occurred inside the CodeZero execution environment.
The user independently ran the same command, `npm.cmd run test:browser`, from
`D:\OpsPulse` in the normal VS Code PowerShell terminal and reported these results.

| Scenario | Result | Duration |
| --- | --- | --- |
| Browser registration, refresh, logout and anonymous refresh | Passed | 1697.0757 ms |

The run took 2841.0824 ms in total. Of 1 test, 1 passed, 0 failed, 0 were
cancelled, 0 were skipped and 0 were marked todo.

### Final Phase 3 results

All 27 automated tests passed, including the eight Phase 2 authentication
regressions. All four development smoke checks and the separate browser
authentication regression passed. The production build succeeded. The security
review concluded with all [three identified risks](CODE0_USAGE.md) addressed.

## Phase 2 verification

Windows PowerShell, Node v24.13.0, npm 11.6.2, local MongoDB. Initial setup
started December 26, 2026. The resumed checks ran December 27, local time.

## Checkout and installation

- `git rev-parse --show-toplevel` returned `D:/OpsPulse`.
- `git remote get-url origin` returned `https://github.com/roshansahoo2004/OpsPulse.git`.
- `git status --short --branch` showed `main...origin/main` and local changes.
- `git check-ignore server/.env` printed `server/.env`.
- The first `npm.cmd install` failed with EACCES fetching `@tailwindcss/vite`
  from registry.npmjs.org. npm also could not write its cache logs. The elevated
  retry failed with `helper_unknown_error: setup refresh had errors`.
- The user reported successful manual installation in the VS Code PowerShell
  terminal using `https://registry.npmjs.org/`, `npm.cmd ping` returning PONG in
  1229 ms and a clean dependency listing. The agent did not reinstall.
- On resume `npm.cmd ls --depth=0` succeeded for both workspaces. PowerShell's
  JSON converter rejected the empty root key in the lockfile. A Node comparison
  verified all 13 direct dependency entries against lockfile v3 and installed versions.

## Observed checks

| Command | Result |
| --- | --- |
| `npm.cmd run dev` | Both launches reported health OK at 127.0.0.1 on Express port 3000 and Vite port 5173 |
| `npm.cmd test` | Initial 7 passed. With production configuration coverage the final API run passed 8, failed 0, skipped 0 |
| `npm.cmd run verify:dev` | Twice reported OK for /, /src/main.jsx, /api/health and /api/auth/me. The anonymous check expects 401 |
| `npm.cmd run build` | Vite 8.4.6 transformed 17 modules and emitted HTML, CSS and JavaScript in 114 ms |
| `git diff --check` | Exit 0, no whitespace errors in tracked changes |
| `git status --short --untracked-files=all` | README modified and 27 expected new files. Only the environment example appeared |

A separate pattern scan of untracked files found no trailing whitespace, populated
JWT secret assignments, private key headers, npm tokens or credentials in URLs.

API coverage includes database ownership guards, health and headers, production
configuration, signed CSRF and origin failures, malformed and oversized requests,
normalization and concurrent duplicate registration, salted hashes, reconnect
persistence, login, restoration, missing or invalid sessions, expiry, algorithm
restriction, logout, two-device replay rejection and throttling.

The first dev server ignored terminal Ctrl+C. An elevated stop failed during
environment setup. After checking the Node start time and both listening ports,
the agent stopped only that process, which caused npm to report exit 4294967295.
The updated server accepted `q` and exited with code 0.

## Browser check passed in VS Code PowerShell

The user independently ran `npm.cmd run test:browser` in the normal VS Code
PowerShell terminal and reported the following result.

| Scenario | Outcome | Duration |
| --- | --- | --- |
| Browser registration, refresh, logout and anonymous refresh | Passed | 1318.6513 ms |

The run took 1907.0022 ms in total. Of 1 test, 1 passed, 0 failed, 0 were
cancelled and 0 were skipped. This completed Phase 2 verification.

### Earlier attempts inside the CodeZero execution environment

Interactive browser access was unavailable. Two combined runs passed all eight
API checks but failed the browser test, including a retry with GPU acceleration
disabled. The elevated retry failed during environment setup. The standalone
`npm.cmd run test:browser` also failed with Chrome reporting
`GPU process isn't usable` after subprocess exit -1073741790. Chrome did not
reach the application assertions because of the GPU restriction. The passing
result above came from the user's manual run outside that environment.

## Scope

No live production deployment or complete dependency advisory audit was verified.

## Phase 5 — initial authentication build

Independent VS Code PowerShell run outside CodeZero, reported by the user on 2026-12-27.
`npm.cmd run test:browser` passed registration, refresh, logout and anonymous refresh
in one test (1 passed, 0 failed, cancelled or skipped). Test 1024.2032 ms,
total 1636.9623 ms. The production build passed. Sandbox Chrome had terminated
with a GPU process failure. This evidence predates the expanded scenarios.

### Expanded authentication checks

The updated build passed. `npm.cmd test` passed 39/39 with zero skips.
`npm.cmd run verify:dev` returned OK for all four routes. The expanded browser
test adds password visibility, required fields, login and a simulated protected
401 on logout. Both Chrome and a temporary Edge diagnostic run terminated
with GPU process errors before verification. The harness still targets Chrome.
Run in normal Windows PowerShell and check for one pass and zero skips.

```powershell
Set-Location D:\OpsPulse
npm.cmd run build
npm.cmd run test:browser
```

## Phase 5 — Task 1 verified

Independent verification in normal VS Code PowerShell outside CodeZero on 2026-12-27.
After `Set-Location D:\OpsPulse`, `npm.cmd run build` succeeded with Vite v8.4.6,
18 modules transformed in 123 ms. `npm.cmd run test:browser` passed registration,
refresh, logout, anonymous refresh, login, validation and expiry. Tests 1,
passed 1, failed 0, cancelled 0, skipped 0, todo 0. Test duration 1649.1053 ms.
Total execution duration 2280.0017 ms. This resolves the Task 1 browser blocker.

## Phase 5 — integrated workspace verification

- `npm.cmd test` passed 39/39 backend tests, zero failed, cancelled or skipped.
- `npm.cmd run build` passed with Vite 8.4.6, 34 modules, 129 ms.
- `npm.cmd run dev` started Express and Vite. `npm.cmd run verify:dev`
  passed all four checks for /, /src/main.jsx, /api/health and /api/auth/me.
  Both servers stopped with q.
- `npm.cmd run test:browser` exited 1 in the sandbox. Chrome's GPU process
  exited with -1073741790. No integrated browser pass was observed.
  The earlier independent authentication result covers only the Task 1 build.

### Verification procedure

See the final dark-theme results below for the latest verification status.

With MongoDB running, use normal VS Code PowerShell outside the sandbox.

```powershell
Set-Location D:\OpsPulse
npm.cmd run build
npm.cmd run test:browser
```

Expect two passes with zero skips, one routing test and one integrated browser
test. The browser steps include authentication,
drawer focus and cancellation, navigation history, service editing, check
locking and failure feedback, filters and pagination, explicit reporting,
incident transitions and history, dashboard reconciliation, simulated
cross-tab notification and overflow checks at 360, 768 and 1440 CSS pixels.
The harness uses an isolated database and fake DNS and HTTP responses.

For manual checks run `npm.cmd run dev` and open http://127.0.0.1:5173.
At each width inspect login, registration, dashboard, service and incident
lists, forms, details and confirmations. At mobile widths check the drawer.
Use long names and URLs. Check wrapping, contrast, touch target spacing,
keyboard order, visible focus, Escape, return focus and screen reader
announcements for loading, errors and saves. In two tabs verify that signing
out clears the other workspace. Stop with q. Record results before signoff.

### Task 6 — mobile drawer focus regression (2026-12-27)

Independent VS Code PowerShell run before the fix, outside CodeZero

- `npm.cmd run build` passed with Vite v8.4.6, 34 modules transformed in 136 ms.
- `npm.cmd run test:browser` ran 1 test, 0 passed, 1 failed, 0 skipped.
  Test duration 6329.5947 ms, total 6956.0978 ms.
- Chrome executed the scenario. The outer assertion at
  `server/test/browser.test.js:64:10` reported
  `AssertionError [ERR_ASSERTION]: <output>drawer focus</output>`
  (actual false, expected true, operator ==). This was a real assertion failure.

The scenario switched from 1440 to 360 and immediately focused and clicked
Menu. It checked only `dialog[open] button:focus`. That assumption conflated
iframe layout readiness, modal opening and CSS document focus. The original
output did not record the active element, so the exact runtime cause remains
unconfirmed. The previous drawer also lacked explicit handling for a disappearing
mobile trigger, keyboard boundaries and navigation focus.

The revised scenario waits for viewport and trigger readiness, requires a
native modal and checks the visible Close button against the iframe's
activeElement, plus :focus when the document is focused. It checks Tab in
both directions, background inertness, tablet resizing, native requestClose
cancellation, trigger restoration, desktop dismissal and navigation history.
Failures now include the viewport and focus state. The drawer uses explicit
trigger and Close references and focuses the page heading on navigation or
when switching to desktop.

Post-change sandbox results

- `npm.cmd run build` passed with Vite v8.4.6, 34 modules in 127 ms.
- `npm.cmd test` passed 39/39, 0 failed, cancelled, skipped or todo.
- `npm.cmd run test:browser` exited 1. Chrome's GPU process exited with
  -1073741790 before a scenario result. This separate failure leaves the fix unverified.

Repeat the independent build and browser commands above. At 360 and 768 px,
open Menu with the keyboard, verify Close receives focus and Tab and Shift+Tab
cycle through the drawer. Press physical Escape and verify focus returns to
Menu. Reopen, navigate and use Back. Check focus on each destination heading.
Resize the open drawer from 360 to 768 and then 1440. It should stay open on
tablet and close with heading focus on desktop. Complete the other manual
checks above before closing Task 6.

### Task 6 — second independent drawer failure (2026-12-27)

Normal VS Code PowerShell outside CodeZero ran the first focus revision.
Vite v8.4.6 built 34 modules in 138 ms. The browser test ran 1 case with
0 passed and 1 failed. Test duration was 6365.6691 ms and total duration
was 6998.007 ms. The assertion at `server/test/browser.test.js:64:10` reported

```text
AssertionError [ERR_ASSERTION]:
<output>drawer modal open width=360 modal=false active=H1 inside=false hasFocus=true cssFocus=true</output>
```

**Confirmed findings.** The iframe was focused and H1 was active at timeout.
The scenario had already verified the visible Menu trigger and its focus.
The login landing page at / and #dashboard both render Dashboard. The old
scenario assigned #dashboard, then waited on metrics that could already
be present. It could proceed to Menu before the queued hashchange ran.
The shell treated every hashchange as navigation, even for the same page.
That path set the heading focus flag, closed the drawer and replaced the
route object. After dialog cleanup, the shell layout effect focused H1.

**Unconfirmed timing.** A late Dashboard event explains the observed H1.
The timeout snapshot cannot prove which opening failed or whether showModal
ran before dismissal. The resize path also targets H1, but only when the
mobile query is false. Both CSS and matchMedia use max-width 959px, and
the observed width was 360. The entry point does not wrap App in StrictMode.
The outer harness reads the result from the same-origin iframe scenario.

**Revision.** The shell ignores obsolete events and equivalent destinations
before changing drawer state or heading focus. Explicitly choosing the current
page still dismisses the drawer. A Node test covers the routing decision.
The browser case deliberately queues #dashboard during the first opening,
waits for delivery and requires the same native modal and focused Close
button to survive. It also checks current-page selection. Failure output
identifies the opening and records focus, hash, close and breakpoint events.

**Post-change results.** Vite v8.4.6 built 35 modules in 133 ms.
`npm.cmd test` passed 39/39, no failures, cancellations or skips.
`npm.cmd run verify:dev` passed all four checks with both servers running.
The servers stopped with q. `npm.cmd run test:browser` exited 1 with
2 tests, 1 passed, 1 failed, 0 skipped, total 1354.4531 ms. The Node
routing case passed. Chrome failed during sandbox GPU startup (-1073741790)
before the integrated scenario produced a result. The outside-sandbox
launcher failed during setup, so it supplied no independent result.


### Task 6 — independent navigation regression passed (2026-12-27)

The user ran the following commands in normal VS Code PowerShell outside
the CodeZero sandbox after the navigation fix.

```powershell
Set-Location D:\OpsPulse
npm.cmd run build
npm.cmd run test:browser
```

Vite v8.4.6 transformed 35 modules. The production build passed in 146 ms.

| Test | Result | Duration |
| --- | --- | --- |
| Shell ignores queued Dashboard aliases and obsolete events but handles real destinations | Passed | 0.856 ms |
| Browser authentication, navigation, services, incidents, dashboard and responsive layouts | Passed | 4236.2503 ms |

Total tests 2, passed 2, failed 0, cancelled 0, skipped 0, todo 0.
Total duration 4889.0494 ms.

The integrated scenario delivered the queued Dashboard alias during drawer
opening. The native modal stayed open with focus on Close. Explicit page
selection and history navigation still worked. Both earlier independent
failures remain documented above. Task 6 stays open only for manual visual
and accessibility verification.

Include choosing Dashboard while already there in the manual checks.
The drawer should close and focus should move to the page heading.

### Task 6 — dark theme revision

The earlier independent 2/2 pass predates this styling change. Manual review
found pale inactive navigation links on a white drawer. A shared dialog rule
overrode the navigation background. The compiled CSS now excludes the drawer
from generic modal surfaces and gives both navigation surfaces #111827.
Labels and SVG icons share the same foreground through currentColor.

Calculated WCAG contrast ratios from the CSS colors

| Pair | Ratio |
| --- | --- |
| Inactive navigation text and icons on drawer | 13.16:1 |
| White text and icons on purple action | 5.25:1 |
| Primary text on panels | 15.76:1 |
| Secondary text on elevated surfaces | 5.71:1 |
| Badge text on tinted backgrounds | 5.44:1 to 8.29:1 |
| Chart bars against track, minimum | 4.60:1 |
| Control border against elevated surface | 3.80:1 |
| Focus outline against purple / elevated surface | 3.47:1 / 9.67:1 |

These calculations cover selected color pairs. They do not establish rendered
layout or complete accessibility conformance.

- `npm.cmd run build` passed with Vite v8.4.6, 35 modules in 206 ms.
- `npm.cmd test` passed 39/39 backend tests with no skips.
- A new `npm.cmd run dev` instance failed to start. The existing local server
  responded successfully to all four `npm.cmd run verify:dev` checks.
- `npm.cmd run test:browser` exited 1. Routing passed. The browser case failed
  during Chrome GPU startup (-1073741790). Total 2, passed 1, failed 1,
  skipped 0. The external launcher also failed during setup.

At this point Task 6 awaited independent and manual checks for the dark build.
At 360 and 768 CSS pixels check inactive Services and Incidents links and
icons in the open drawer. At 1440 check the sidebar. At all three widths
check authentication, tables or cards, charts, native selects, dialogs,
alerts, hover and keyboard focus using the manual checklist above.

## Phase 5 final verification — dark theme (2026-12-27)

### Independent automated results

The user ran `npm.cmd run test:browser` in normal VS Code PowerShell outside
the CodeZero sandbox against the dark theme.

| Test | Result | Duration |
| --- | --- | --- |
| Shell ignores queued Dashboard aliases and obsolete events but handles real destinations | Passed | 1.2324 ms |
| Browser authentication, navigation, services, incidents, dashboard and responsive layouts | Passed | 5226.0743 ms |

Total tests 2, passed 2, failed 0, cancelled 0, skipped 0, todo 0.
Total duration 6388.881 ms. The integrated case includes overflow checks
at 360, 768 and 1440 CSS pixels and the queued Dashboard alias regression.

### User-reported manual verification

The user marked the final checklist complete for login and registration,
Services and Incidents, creation and reporting modals, mobile dashboard
and drawer visibility, tablet layout, keyboard focus and Escape, cross-tab
logout and incident reopening. The user found the dark dashboard satisfactory.

The shared dark palette covers forms, tables, charts, feedback and dialogs.
Excluding the drawer from the generic dialog background keeps inactive links
and icons on the same dark surface as the sidebar. Previous contrast figures
are calculated CSS pairs. No separate screen-reader result or full WCAG
assessment was reported.

### Final local checks

- `npm.cmd run build` passed with Vite v8.4.6, 35 modules in 257 ms.
- `npm.cmd test` passed 39/39 with zero failures, cancellations, skips or todo.
- The initial smoke probe found port 5173 offline. After `npm.cmd run dev`,
  `npm.cmd run verify:dev` passed 4/4 for /, /src/main.jsx, /api/health and
  /api/auth/me. Both servers stopped cleanly with q.
- `git diff --check` and a separate trailing whitespace scan of client/src passed.

## Phase 6 — submission checks

### Repository and audit baseline

On 2026-12-27 the user independently ran
`git ls-remote https://github.com/roshansahoo2004/opspulse.git refs/heads/main`
in normal VS Code PowerShell after the sandbox connection failed.

```text
2655120a98927a3e8ce1b1432a54b907a917bfd8 refs/heads/main
```

Local `git status --short --branch` was clean on main. Both values from
`git rev-parse HEAD origin/main` matched that live commit before Phase 6 edits.

| Review area | Evidence and disposition |
| --- | --- |
| Boundaries | React pages compose controls and hooks. The API client handles sessions and CSRF. Express routes apply validation and ownership filters before persistence. Health, link repair and dashboard logic have dedicated services. |
| Authentication | Salted scrypt, versioned HS256 sessions, HttpOnly SameSite=Lax cookies, production Secure, exact origin and signed CSRF checks. Errors omit internal exception details. Production config requires HTTPS, a named database and a secret of at least 32 bytes. |
| Resource limits | Owner-scoped filters and compound indexes, literal search up to 100 characters, pages capped at 1000 and 50 rows. Unanchored searches can still scan owner records. Retain as a documented scale limitation. |
| Outbound requests | Public address policy checks both DNS families, pins the address, preserves TLS identity and stops at headers without redirects. Five-second deadline, per-owner limits and process-local concurrency caps. Deployment still needs egress restrictions. |
| Sensitive data | Current checkout search found no matches for selected private-key headers, credentialed MongoDB URIs, GitHub/AWS key patterns or populated JWT_SECRET assignments. Five commit file lists showed only server/.env.example among environment paths. Its secret is blank. .gitignore excludes local environment files. This did not scan all historical blob contents. |
| Dependencies | Direct imports and build configuration account for the declared runtime and development packages. Both `npm.cmd audit` and `npm.cmd audit --omit=dev` failed at the registry advisory endpoint. External launcher setup failed. Severity and production reachability remain unknown. Compare full and runtime reports independently, including build-tool exposure, before deciding on fixes. |

No confirmed defect requiring a source or dependency change was identified in this review.

### Regression run on 2655120 (documentation edits only)

- `npm.cmd test` passed 39/39 in 9687.1943 ms, zero skipped.
  In server/test, auth covers credentials, cookies, CSRF, limits and bad input (8).
  Services covers ownership, CRUD, filtering, cancellation and races (11).
  Target and healthCheck cover address policy, DNS, TLS, deadlines and classification (3 + 5).
  Incidents covers lifecycle, validation, retention and recovery (10).
  Dashboard reconciles buckets, recent records and owner isolation (2).
- `npm.cmd run build` passed with Vite 8.4.6, 35 modules in 220 ms.
- `npm.cmd run test:browser` exited 1 (2 tests, 1 passed, 1 failed, 0 skipped).
  Routing passed. Chrome GPU startup failed with -1073741790 before workflow
  assertions. The external runner could not start. The earlier independent
  2/2 on the unchanged dark implementation remains historical evidence.
  The scenario covers authentication, drawer focus, responsive navigation,
  cross-tab notification, CRUD, retained history and dashboard reconciliation.
  Test databases use random loopback names and ownership-checked cleanup.
  Injected DNS and HTTP doubles keep health checks local.
- `npm.cmd run dev` followed by `npm.cmd run verify:dev` passed 4/4.
  Both servers stopped with q. `git diff --check` passed with an LF/CRLF notice.

For fresh independent evidence in normal PowerShell with local MongoDB running

```powershell
Set-Location D:\OpsPulse
npm.cmd audit
npm.cmd audit --omit=dev
npm.cmd run build
npm.cmd run test:browser
```

The independent results below resolve the earlier registry and browser checks.

### Installation and submission review

A disposable directory under the ignored root dist directory received copies
of the root and both workspace manifests plus package-lock.json. Running
`npm.cmd ci` there installed 140 packages in 4 seconds. The copied manifests
and lockfile were removed. The isolated node_modules was left in ignored build
output. Server startup and smoke checks used the working checkout separately.
No advisory clearance or fresh-clone launch is inferred from installation.
See the [assessment checklist](readiness.md) for remaining work.

### Phase 6 independent verification

The user ran the following commands in normal VS Code PowerShell outside
the CodeZero sandbox. These results supersede the blocked checks for
submission purposes. Earlier sandbox failures remain recorded above.

| Command | Reported result |
| --- | --- |
| `npm.cmd audit` | Found 0 vulnerabilities. |
| `npm.cmd audit --omit=dev` | Found 0 vulnerabilities. |
| `npm.cmd run build` | Vite v8.4.6, 35 modules transformed, passed in 217 ms |
| `npm.cmd run test:browser` | 2 passed, 0 failed, 0 cancelled, 0 skipped, 0 todo, 6609.2488 ms total |

Build output was 15.71 kB CSS (4.50 kB gzip) and 242.11 kB JavaScript
(76.25 kB gzip).

| Test | Outcome | Duration |
| --- | --- | ---: |
| Navigation race regression | Passed | 1.2615 ms |
| Integrated browser regression | Passed | 5597.6406 ms |

### Read-only Git history review

The local checkout was non-shallow. A pattern scan enumerated all objects
reachable from local refs with `git rev-list --objects --all` and inspected
5 commit objects, 42 trees (entry names) and 95 distinct blobs. Patterns
covered private key headers, selected provider tokens, credential-bearing
URLs, JWTs, bearer tokens, sensitive assignments and filenames.

No confirmed secret was found. Redacted review attributed the matches to
ignore patterns, authentication UI strings and isolated authentication test
fixtures. No credential values are reproduced. The local pattern review
does not cover unreachable objects or remote-only refs and cannot rule out
unrecognized formats. Gitleaks was unavailable locally. For an optional
independent check with Gitleaks installed, run from the checkout root

```powershell
gitleaks git --redact=100 --log-opts="--all" .
```

### Phase 6 screenshot integration

The user supplied nine real application captures. All expected filenames
matched exactly. System.Drawing decoded each file as PNG with validation
enabled. Visual inspection confirmed the expected screen or dialog in each
capture. The [inventory](screenshots/README.md) records the measured sizes.
All 18 root README targets resolved locally, including nine PNGs and both
section anchors. The inventory link back to the gallery also resolved.

The original captures showed an account email in all seven desktop views
and the mobile dashboard, including dimmed dialog backgrounds. The password
was masked. No plaintext password, API key or token was visible.

### Screenshot privacy verification

With user approval, the only edits to the genuine captures were opaque
overlays replacing email pixels with the surrounding background color.
The eight affected files include the login form, the mobile dashboard and
all six other desktop captures, including the three dimmed dialog headers.
The mobile drawer had no visible email and was left unchanged.

All nine saved files decoded as PNGs at their original dimensions. For each
image, the decoded pixel digest matched the original image with only the
approved rectangle filled, or the unmodified original for the drawer.
Visual inspection of the captures and final affected regions found no
visible personal email, plaintext password, API key or token. Login password
masking remains intact. No original-image backups were added to the repository.
