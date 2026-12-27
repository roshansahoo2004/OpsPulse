# OpsPulse assessment readiness

**Deployed with a known Atlas network limitation.** The operator verified
[OpsPulse](https://opspulse-i4o6.onrender.com) at `fa73d07` against
[GitHub](https://github.com/roshansahoo2004/OpsPulse). Allow about a
minute for a Render Free cold start. [Phase 7 evidence](verification.md#phase-7-results)
separates terminal results, operator observations and gallery images.

## Review against the Frigga Cloud Labs rubric

Weights are supplied assessment criteria. They are not awarded marks.

| Criterion | Weight | Evidence | Remaining review |
| --- | ---: | --- | --- |
| Technical skills | 25% | [Architecture and API](../README.md), React workspace, Express middleware, owner-scoped MongoDB models | Demonstrate a manual check and trace the API response to the UI. |
| Code quality | 20% | [Source review](verification.md#phase-6--submission-checks), bounded queries, zero npm audit findings | Explain the scope of the local history scan. |
| Problem solving | 15% | [CodeZero cases](CODE0_USAGE.md) cover DNS pinning, retained incident history and the queued Dashboard race | Explain why a focus-only change did not fix navigation. |
| AI tool usage | 15% | Five documented cases separate assisted work from independent verification and retain failed attempts | Review the original chronology if asked about evidence. |
| Functionality and testing | 10% | [Verification log](verification.md), 44/44 backend, 4/4 smoke, 2/2 routing and browser, production build passed | Show how the navigation regression exercises the race. |
| Repository and documentation | 10% | [Setup, API and trade-offs](../README.md), [screenshot inventory](screenshots/README.md) | Review the rendered gallery before publishing. |
| Independent understanding | 5% | User independently checked GitHub, ran browser regressions and reviewed the dark UI | Be prepared to explain CSRF, session invalidation and why a health check does not create an incident. |

## Submission checks

- [x] The user verified live GitHub main at `2655120` before documentation edits.
- [x] Clean dependency install. `npm.cmd ci` added 140 packages in 4 seconds
  using disposable copies of the three manifests and lockfile. Startup and
  smoke checks used the existing working checkout. A fresh clone was not run end to end.
- [x] Reviewed README commands, route groups, health thresholds and incident transitions.
- [x] [Independent PowerShell verification](verification.md#phase-6-independent-verification)
  reported zero vulnerabilities in both audits, a successful build and 2/2 tests with no skips.
- [x] [Read-only Git history review](verification.md#read-only-git-history-review)
  covered all locally reachable commits and blobs. No confirmed secrets
  matched the selected patterns. A dedicated scanner can provide a second check.
- [x] Decoded and visually inspected seven desktop and two mobile PNGs. Checked all gallery links.
- [x] Permanently covered the account email in eight genuine screenshots.
  The mobile drawer required no edit. [Privacy verification](verification.md#screenshot-privacy-verification)
  confirmed unchanged dimensions and no visible credentials.
- [x] The user published Phase 6. Live GitHub main matched the clean local
  baseline at `675f859` before Phase 7 edits.

## Phase 7 release gates

- [x] The operator matched local, GitHub and Render revisions. The final
  build passed, as did 44 backend and two browser tests. All four local
  smoke checks passed.
- [x] Recorded HTTPS, health, cookie flags, CSRF responses, direct API
  ownership checks, session restoration, persistence and dashboard totals.
- [x] Preserved nine privacy-reviewed screenshots and five CodeZero cases.
- [ ] **Network restriction failed.** The [shared Atlas project](deployment.md#current-deployment)
  retains `0.0.0.0/0`. Backup and recovery availability remain unverified.
- [ ] Record the remaining [live checks and cleanup](verification.md#screenshot-evidence-and-limits).
  Confirm public access to both links while signed out before submission.
  The operator retains control of publication and submission.
