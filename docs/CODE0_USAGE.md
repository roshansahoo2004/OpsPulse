# CodeZero activity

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
