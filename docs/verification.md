# OpsPulse verification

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
