# Petey Plant differential review | December 6, 2026

## Decision

The reviewed changes are suitable for the internal full-stack draft once the software checks are green. Deployment and field qualification still require the evidence in the [release handoff](ANTIGRAVITY_HANDOFF.md#december-713-continuation).

The comparison starts at `c3204bc`, the last checked revision of `main`, and includes the nine draft commits through `c2a377c`. Those commits cover Garden reconciliation and reconnect, Lens training and evaluator tools, the unpublished Fishbone companion and the evidence runbooks. The follow-up review recorded ten focused commits. The code and candidate changes spanned 51 tracked files before the follow-up soil-grown Lucky Bamboo art request and final evidence commit. The repository inventory counted 520 tracked files at that point. Reviewers prioritized changed behavior, its direct callers and the existing app journeys across the codebase.

| Severity | Disposition |
| --- | --- |
| High | Fixed stale Checkup advice after a later observation. Updated the Windows tooling dependency flagged critical by the package registry. |
| Medium | Fixed committed Checkup receipts, private response cache headers, offline navigation, Lens evidence binding and the missing base-CI producer coverage. Clarified private photo handoff and bounded browser fixture waits. |
| Low | Made canopy comparison and expression screenshot conditions explicit. Documented the unpublished Fishbone runtime fixture. |

## Findings and decisions

| Finding | Evidence and change | Maintenance impact |
| --- | --- | --- |
| A newer wet observation could leave the old dry result visible. | A second client saved wet mix and standing water. The first client refreshed successfully, but the open dialog did not require review. The [dialog](frontend/src/components/garden/CheckupDialog.tsx#L114) now compares the loaded Checkup context with the revision sent in the Garden snapshot. | Uses the backend's existing revision, including changes to species or drainage. The new response field is additive. |
| Checkup could lose the success receipt after the server had saved. | The browser test committed the request and discarded its answer. The subsequent Garden list contained one matching observation before the receipt timed out on the old build. The dialog now shows the existing success state when that assessment appears in saved history and clears the draft. A request that never committed still offers retry. [Browser cases](frontend/verification/garden.mjs) | Reuses the existing assessment ID and history. No storage migration or duplicate write. |
| Reconnect could override a deliberate navigation. | At a saved profile, an initial failed read displayed a return action. The user could leave for My Garden and be sent back when service returned. [Navigation](frontend/src/components/garden/useGardenWorkspace.ts#L187) consumes the pending link when the user navigates explicitly. | Exact-link recovery is unchanged while the user waits in place. |
| The direct API lacked cache directives on private plant responses. | The [API middleware](backend/main.py#L67) now sends `Cache-Control: no-store` for token-scoped plant routes, including rejected responses. The Vite proxy already sent it on forwarded responses. [Contract tests](backend/tests/test_garden.py) | The public species catalog keeps its existing caching behavior. Ownership checks and UUID validation stay at the API boundary. |
| A same-ID photo replacement could leave a plausible passing report based on old vectors. | The export now binds the [frozen metadata](backend/lens_pipeline/embed.py) to the pinned model, revision, manifest and decoded pixels. The [scorer](backend/lens_pipeline/stress.py) verifies the current snapshot and reserved sources before comparing train and validation with test. Real image fixtures exercise the producer with and without optional training tooling. | Evaluators regenerate old exports. The extra image audit runs offline during qualification and uses existing duplicate and rights checks. |
| Owner-contributed training copies needed explicit safeguards. | The [intake runbook](docs/connect/EVIDENCE_INTAKE.md) now specifies oriented copies without identifying metadata, with pseudonymous creator and source references, and evaluator custody of originals and the identity mapping. | Preserves public-source attribution and existing consent and access responsibilities. |
| A missing expected request could leave browser regression checks hanging. | [Garden route helper](frontend/verification/garden.mjs#L50) now bounds the wait and reports route failures. | CI gives a local failure before the whole-job timeout. |
| An unpinned stage screenshot could fail under dusk lighting even though the eyes and smile geometry rendered. | A local Chromium run during the golden-hour interval measured zero mouth pixels under the daylight threshold. The [Lucky Bamboo fixture](frontend/verification/lucky-bamboo-companion.mjs#L92) now pins daylight and compares wet hold with wilt-only pixels in the canopy. The [Fishbone scorecard](docs/connect/COMPANION_VISUAL_REVIEW.md#fishbone-prayer-plant-expression-candidate) lists the candidate-only route and fallback steps. | Daylight makes the screenshot proof repeatable. Dusk legibility remains part of owner/device qualification. The earlier hosted failure lacks a matching diagnostic frame. |
| The npm lockfile resolved `cross-spawn` 7.0.6. | Updated the transitive entry to 7.1.2 within the existing dependency range. The audit listed three Windows advisories. [Lockfile](frontend/package-lock.json) · [GitHub advisory](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) · [GitHub advisory](https://github.com/advisories/GHSA-m6qr-m48x-3xhh) · [GitHub advisory](https://github.com/advisories/GHSA-w3gc-668g-rf8f) | One lockfile entry changed. The browser bundle has no direct dependency on the process-spawning package. |

## History and affected callers

- `4a02adc` introduced the shared Checkup revision. Its four call sites are the plant view's watering eligibility, plant serialization, assessment validation and Checkup context. The serializer is invoked from five Garden route handlers across six return sites. The UI now consumes the same revision the backend checks.
- The response middleware dates to `b01b047`. The review preserved its model headers and added a cache directive at the token-scoped route boundary. Garden ownership still flows through the existing token-and-plant lookup. Tests exercise own-Garden success and cross-Garden rejection with disposable records.
- `42629d9` introduced the evaluator writer and `a363476` added validation comparisons. The writer and verified reader each have one command-line entry point. The application inference and development trainer do not consume those private embedding files. Tests verify changed pixels, metadata, source assignment, incomplete vectors and the retained leakage report.
- The review followed the frontend state and UI, API compatibility, SQLite ownership and revisions, evaluator provenance, Blender-to-stage integration, runtime evidence, dependencies and CI. It used tracked diffs and Git history, targeted regressions, browser journeys and a second review of the changed paths. Coverage is described by the executed checks, rather than a line-coverage estimate.

## Verification

The local software checks passed on the reviewed code. The release worktree made a clean install from the updated npm lockfile.

| Check | Observed |
| --- | --- |
| `python -m pytest -q -rs` and `python -m pip check` | 419 tests passed. The toy ONNX export emitted five tracing and exporter warnings. Package consistency passed. |
| `npm ci`, `npm test`, `npm run lint`, `npm run build`, `npm audit --package-lock-only` | 23 frontend tests passed, TypeScript and the component audit passed, and npm found zero advisories. Vite reported the two existing bundle-size warnings. npm reported an install-script policy notice for esbuild and the build succeeded. |
| `node verification/garden.mjs` and `node verification/plant-tools.mjs` | Production Chromium passed against FastAPI and disposable SQLite. The Garden run covered delayed reads, concurrent writes, intentional navigation, open Checkup invalidation and receipt recovery. Plant Tools used real triage and fixture matches. |
| `node verification/characters.mjs` with `PETEY_TEST_EXPANSION=1` | All 60 authored models passed desktop and mobile browser checks. One-canvas behavior, WebGL recovery, reduced motion, procedural fallback and static fallbacks passed. |
| Asset and accessibility checks | 60 registered asset contracts, 28 contrast pairs, identity and source audits, eight GLB validator tests and both pilot GLB validations passed. Full Chromium verified Fittonia and both daylight Lucky Bamboo candidates. The [soil-grown option](assets/characters/lucky-bamboo-clay/README.md) passed the soil, face, 2D, and motion checks. The unpublished Fishbone candidate rendered in Edge with its fixture. |

Hosted CI evidence is tracked in [Project Connect software checks](https://github.com/loucasty-cell/PeteyPlant/actions/workflows/project-connect.yml). This report records local verification. The earlier hosted baseline was [run 47274138068](https://github.com/loucasty-cell/PeteyPlant/actions/runs/47274138068).

## Release evidence still open

A rights-approved real-photo corpus and independent hardware results remain necessary for Lens qualification. Household observation, native calendar import, phone performance, candidate owner review and live release/recovery sign-off remain tracked separately. The review used local disposable data and approved project fixtures. The development weather proxy's first-party caller always supplies both coordinates. Omitted or empty coordinates from other callers are still coerced to zero, so that input-contract issue stays low priority while the proxy remains a local development and preview tool.
