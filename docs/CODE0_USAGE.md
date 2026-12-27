# CodeZero activity

The following five examples distinguish CodeZero-assisted engineering from
the user's independent checks. [Verification history](verification.md) records
commands, outcomes and limitations. The dated work log below preserves earlier
failures and interim task states.

## 1. Restore sessions safely

**Objective.** Keep users signed in after refresh and support logout across devices.
CodeZero implemented the cookie and CSRF flow and reviewed production defaults.
The server checks a session version on each protected request, so logout
invalidates older tokens. The user ran the browser flow in Windows PowerShell
when sandbox Chrome failed. Registration, refresh, logout and anonymous refresh
passed in one case. The later expanded case also passed login and expiry.

Evidence in `server/src/routes/auth.js`, `server/src/middleware/auth.js`,
`server/src/middleware/csrf.js` and the eight cases in `server/test/auth.test.js`.

**Production follow-up.** Registration failed in a fresh private window
after the browser requested a CSRF token. CodeZero traced the refresh message to
`protect()` and reproduced Helmet's `no-referrer` header locally. Under
the [Fetch rules](https://fetch.spec.whatwg.org/#append-a-request-origin-header),
the client's same-origin mode can then send a null Origin on POST.
The original live request headers were unavailable. The API tests set
Origin manually and the browser harness used development settings.

CodeZero tested a policy change in memory. The operator applied it in
`fa73d07`, setting production Helmet to `same-origin` and adding
[regression assertions](../server/test/production.test.js) for the page
header and null-origin denial. Exact origin, signed CSRF and secure
cookies stayed in place. The operator confirmed registration worked,
invalid origins still returned 403 and valid CSRF with invalid input
reached field validation (400). See [live evidence](verification.md#phase-7-results).

## 2. Check a service without trusting its hostname

**Objective.** Prevent manual checks from reaching private destinations.
CodeZero helped implement address validation, pinned connections, preserved TLS
identity, deadlines and bounded concurrency. Injected network doubles exercise
failure paths without real outbound requests. Phase 3 passed 27 cumulative
tests. The user's later independent integrated run exercised manual checks and
offline feedback. The network policy assertions came from automated backend
tests, with no separate user security audit claimed.

Evidence in `server/src/utils/target.js`, `server/src/services/healthCheck.js`,
`server/test/target.test.js` and `server/test/healthCheck.test.js`.

## 3. Preserve incidents when services disappear

**Objective.** Keep incident history usable on standalone MongoDB.
CodeZero implemented name snapshots, detachment, repair and guarded transitions.
Security review led to quota checks and handling partially detached links.
Dashboard totals still include historical incidents. The user independently
ran the integrated deletion scenario and reported manually reopening an incident.

Evidence in `server/src/services/incidentLinks.js`, `server/test/incidents.test.js`
and `server/test/dashboard.test.js`. The two suites contain 12 cases together.

## 4. Protect account changes and pending writes

**Objective.** Avoid stale account data and duplicate submissions across navigation.
CodeZero's security review identified component-local locks and stale tab state.
The client now broadcasts identity changes, checks the account around protected
requests and holds a per-tab lock outside page components. The user confirmed
cross-tab logout manually. The integrated scenario passed the pending-check
navigation regression. Server-wide create idempotency remains outside scope.

Evidence in `client/src/App.jsx`, `client/src/api.js`,
`client/src/components/Resource.jsx` and `server/test/scenario.js`.

## 5. Diagnose a disappearing mobile drawer

**Objective.** Keep the modal open and focused until dismissal or navigation.
The user's first independent failure reported `drawer focus`. CodeZero added
explicit focus handling and diagnostics. The second failure showed H1 active
with no modal at 360px. Code review found that a queued Dashboard alias could
dismiss the drawer. CodeZero added route equivalence checks and a regression
that delivers the alias during opening. The first fix alone was insufficient.

The user's PowerShell run passed 2/2 after the routing fix and again after
the dark drawer contrast change. The user also checked visibility, focus
and Escape. Sandbox GPU failures are recorded separately below.

Evidence in `client/src/navigation.js`, `client/src/components/Shell.jsx`,
`server/test/browser.test.js` and `server/test/scenario.js`.

<details>
<summary>Original engineering log and verification chronology</summary>

## Phase 4 — Incident management and dashboard APIs

Work item `6b302cc41b66acaa64d1d45c` ran on the existing main checkout.
The agent recorded passing checks for the incident schema and lifecycle,
owner-scoped CRUD and service deletion, then dashboard totals and recent lists.
The implementation keeps local standalone MongoDB. It combines per-service
coordination, conditional versioned edits, name snapshots and startup repair.
No automatic incident creation or frontend changes were added.

Security Reviewer inspected the working tree and raised three concerns.

- **Medium.** Incident writes and storage were unbounded. The agent added a
  per-owner mutation limit and serialized quota checks with inserts.
- **Medium.** A failed detach could leave missing services matching a filter.
  Lists now check the owned service and retrying deletion finishes cleanup.
  Tests simulate an interrupted write and verify historical names survive.
- **Low.** Dashboard counts and recent records use separate reads. The README
  documents that concurrent changes can appear between reads. Each query
  independently restricts data to the signed-in owner.

For the final task (`5100123f`), the agent recorded 39/39 automated tests,
4/4 smoke checks, a successful production build and a clean whitespace check.
The Chrome GPU restriction inside CodeZero prevented the browser assertions
from running. The user independently ran `npm.cmd run test:browser` in the
normal VS Code PowerShell terminal from `D:\OpsPulse`. The single browser
authentication regression passed with no failures or skips, supplying the
final [Phase 4 verification evidence](verification.md).

## Phase 3 — Service management and manual checks

Work item `6b301ec19fdaa47ee655c2a5` used the existing checkout on main.
The agent checked the approved architecture and working tree and submitted
five tasks for approval. After approval it recorded evidence for the model and
target policy, owner-scoped CRUD, pinned transport, and authenticated checks.
The service API reuses the Phase 2 session and CSRF middleware. An internal
revision distinguishes separate uses of the same URL. Test doubles supply DNS
and transport results without contacting external endpoints.

Security Reviewer inspected the working tree. The review identified two medium
availability risks (unthrottled searches and capacity held by slow database writes)
and one low risk (abandoned saves retaining DNS slots). The agent added owner
throttling and separate capacity for lists, bounded driver operations and cancelled
DNS on disconnect. Regression tests cover owner isolation, driver timeout options,
recovery after failure and cancellation. No service-count quota was introduced.

For the final task (`3c715c6c`), the agent recorded 27/27 automated tests,
4/4 development smoke checks and a successful production build. A Chrome GPU
restriction inside the CodeZero execution environment stopped the browser test
before its assertions. The user independently ran `npm.cmd run test:browser`
from `D:\OpsPulse` in the normal VS Code PowerShell terminal. The single
authentication regression passed with no failures or skips. This supplied
the final [Phase 3 verification evidence](verification.md).

## Phase 2 — Foundation and authentication

Work item `6b3001b61e966c2ba1d84d67` covers the MERN foundation and authentication in
`roshansahoo2004/opspulse` on `main`.

The user had reported an earlier checkout issue. The approved plan records that
local discovery resolved the repository even though the organization index was
empty. The original checkout error text was unavailable. For this work item the
agent verified the local root, branch and origin against the approved association.
The resumed run used the same checkout and in-progress task. No clone or new plan
was needed.

## Task history

- `b283b9e5` added workspaces, configuration, health and the React entry point.
  Registry access initially stopped the task. The user installed dependencies in
  PowerShell. The agent then compared the manifests, lockfile and installed versions,
  checked both health URLs and recorded completion.
- `3da92dd5` started with isolated HTTP tests. The agent implemented session cookies,
  CSRF checks, registration, login, restoration and logout. Security Reviewer flagged
  development database fallback, a shared proxy quota and duplicate disclosure.
  Production now requires a dedicated database and trusts only loopback proxies.
  Duplicate registration still returns 409. The agent recorded the eight passing tests.
- `24554d5b` added development smoke checks, a separate browser scenario and setup
  documentation. The agent verified the development server and production build.
  A Chrome GPU restriction inside the CodeZero execution environment blocked the
  browser test. The user independently ran `npm.cmd run test:browser` in the
  normal VS Code PowerShell terminal and reported one pass with no failures or
  skips. That result supplied the final [verification evidence](verification.md).

## Design decisions

A single Node process starts Express after MongoDB and the unique email index are
ready, then starts Vite in development. Same-origin requests let the browser handle
the session cookie. A version check against MongoDB makes logout effective across
devices before the signed token expires. Tests generate their own database names
and never take the development URI from the environment.

## Phase 5 — Task 1 verified

Independent verification in normal VS Code PowerShell outside CodeZero on 2026-12-27.
After `Set-Location D:\OpsPulse`, `npm.cmd run build` succeeded with Vite v8.4.6,
18 modules transformed in 123 ms. `npm.cmd run test:browser` passed registration,
refresh, logout, anonymous refresh, login, validation and expiry. Tests 1,
passed 1, failed 0, cancelled 0, skipped 0, todo 0. Test duration 1649.1053 ms.
Total execution duration 2280.0017 ms. This resolves the Task 1 browser blocker.

## Phase 5 — integrated workspace

Continued approved item 6b3045af1e966c2ba1d85612 on main. Tasks 2–5 added the
responsive shell, common controls, services, incidents and dashboard. Each
implementation step passed its production build and Git whitespace check.

The Security Reviewer inspected the working tree during Task 6. The review
identified stale account state across tabs, locks lost during navigation,
late saves changing the URL and possible URL disclosure. The client now
broadcasts session changes without credentials, rechecks identity before
protected writes and before displaying reads, keeps one write in flight per
tab, guards late navigation and masks query strings in service summaries.
The edit field retains the stored URL. API errors use existing server-sanitized
messages for client errors and generic text for server errors. No backend
contract changed. These guards do not provide server-side idempotency.

The integrated headless browser command was blocked by the Chrome GPU failure.
Task 6 awaits independent verification. No deployment, commit or push.

### Task 6 — drawer focus investigation

The independent Vite 8.4.6 build passed (34 modules, 136 ms). The integrated
browser test ran and failed at `browser.test.js:64:10` with
`<output>drawer focus</output>` (1 test, 0 passed, 1 failed, 0 skipped,
6329.5947 ms test, 6956.0978 ms total). Chrome reached the assertion.

Inspected the iframe harness, scenario, shell, modal layout effect and mobile
CSS. The test assumed immediate layout readiness and relied solely on CSS
:focus. Its output could not distinguish an inactive document from misplaced
focus. Replaced the ambiguous probe with staged readiness and exact active
element checks, retaining CSS checks for focused documents. Added diagnostic
state, explicit initial and return targets, Tab wrapping, native cancellation
coverage, heading focus after navigation and dismissal on desktop resize.
The precise original runtime condition still needs browser evidence.

After edits the build passed (34 modules, 127 ms) and backend tests passed
39/39. The sandbox browser command exited 1 during GPU startup (-1073741790).
Independent integrated verification and manual keyboard, viewport and
accessibility checks remain open. See docs/verification.md.

### Task 6 — second independent failure and route handling

The independent build passed (Vite 8.4.6, 34 modules, 138 ms). The browser
executed 1 test, 0 passed and 1 failed, 6365.6691 ms test and 6998.007 ms
total. At browser.test.js:64:10 it reported
`drawer modal open width=360 modal=false active=H1 inside=false hasFocus=true cssFocus=true`.

Traced Menu, showModal, native cancellation, layout-effect cleanup, heading
focus, media listeners, hash synchronization and the iframe scenario. The
shell unconditionally closed the drawer on a queued hashchange even when /
and #dashboard described the same screen. The test could advance on existing
metrics before that event. This is a confirmed race in the old logic. The
exact event order in the failed run remains unknown. The focused iframe and
matching CSS and JavaScript breakpoints give no evidence of a focus selector
or breakpoint mismatch.

Extracted the route decision into client/src/navigation.js. Shell now rejects
stale events and unchanged destinations before scheduling any dismissal.
The regression deliberately queues the alias during opening and requires
the modal and focus to persist. Diagnostic event listeners are test-only and
removed on exit. Native dialog handling and session/write guards are unchanged.

The revised build passed (35 modules, 133 ms), backend suite passed 39/39
and development checks passed 4/4. The browser command now has two cases.
Routing passed and the integrated case failed during sandbox GPU startup.
The external launcher did not start during that attempt.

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

### Task 6 — dark theme refinement

Manual review found a white mobile drawer behind pale navigation links.
Excluded the drawer from the shared panel rule and reused the dark sidebar
surface. Applied shared dark colors to authentication, workspace navigation,
forms, charts, lists, dialogs, feedback, badges and focus indicators.
Preserved the logo, responsive breakpoints, navigation handlers, security
controls, backend and tests. The inactive drawer pair measures 13.16:1.

The dark build passed (35 modules, 206 ms), backend tests passed 39/39 and
the existing local server passed 4/4 smoke checks after a second instance
failed to start. Routing passed. Chrome failed during sandbox GPU startup.
See docs/verification.md for contrast measurements and pending independent
browser and manual checks. Task 6 remains open.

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

</details>

## Phase 6 verification follow-up

CodeZero recorded registry access and Chrome GPU failures in the sandbox.
The user independently ran both npm audits in normal VS Code PowerShell.
Each reported 0 vulnerabilities. Vite v8.4.6 transformed 35 modules in
217 ms. CSS measured 15.71 kB (4.50 kB gzip) and JavaScript 242.11 kB
(76.25 kB gzip). The navigation race regression passed in 1.2615 ms and
the integrated browser regression in 5597.6406 ms. Total duration was
6609.2488 ms for 2 tests, 2 passed, 0 failed, 0 cancelled, 0 skipped, 0 todo.

CodeZero separately reviewed locally reachable Git history with redacted
pattern checks. No confirmed secret was found. See the [verification log](verification.md)
for scope and limitations. Real screenshots remain pending.
