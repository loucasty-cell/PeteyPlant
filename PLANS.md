# Petey Plant development roadmap

The [Project Connect plan](docs/connect/MASTER_PLAN.md#four-week-execution-plan) records the four-week sequence, all 24 work packages, dependencies and acceptance evidence. The milestones below record completed work and checks.

Use the [engineering improvement playbook](docs/connect/SELF_IMPROVEMENT.md) when recording a reproduced failure, its regression check, or a lesson for future agents.

Product focus: a busy plant owner opens Petey, knows which plant to check, and sees a care record they can trust. The greenhouse collection and character moments support that task. Pricing is out of scope.

## December 2 · Keyboard reachability, care diagnostics and the Lucky Bamboo pilot

The baseline was `d29c524`. The [two-pass plan](tasks/plan.md) maps the four weekly packages to their failure cases. The [checklist](tasks/todo.md) and [engineering rules](rules.md) give the next agent the expected behavior and test entry points.

- From `backend`, `python -m pytest -q -rs` passed 413 tests with a disposable database. From `frontend`, `npm test` passed 22 tests, `npm run lint`, `npm run build` and 28 contrast comparisons passed. Vite reported two chunks above its size warning threshold. The React guard covers classes extending direct React imports, including aliases. Two named rendering boundaries are permitted.
- `node frontend/verification/garden.mjs` passed serially in Edge and Chromium against a production preview and isolated FastAPI/SQLite. Setting the secondary orchid disclosure to `tabindex=-1` caused the new Tab assertion to fail. The former locator activation still opened it. A deliberately hidden care headline triggered the new diagnostics with the expected decision, plant ID and timestamps. The historical wet-soil timeout did not recur with either clock. A concurrent Chromium run timed out later on Begin watering and a serial rerun passed. Its cause remains unknown.
- The character asset verifier matched and decoded all 60 active companions. The plant tools journey passed with real triage, isolated camera and fixture matches. Eight GLB validator tests passed. The Lucky Bamboo pilot adds a separate editable master and a [Garden fixture](frontend/verification/lucky-bamboo-companion.mjs). The [spec](assets/characters/lucky-bamboo-pilot/spec.json) records its measured export; the original anatomy study is preserved.
- No owner sessions, physical-phone measurements or independent Lens holdout were supplied. Use the private session template in the [owner protocol](docs/connect/OWNER_RESEARCH.md) for field observations.

## Repository audit

- Baseline `fc04589` on `main`. Six local concept PNGs and four standalone mascot source files were present before this work. The checked-in runtime used procedural React Three Fiber meshes and a single canvas. No tracked Blender source or GLB was present. Blender 5.2 was found installed. No character assets were authored in Blender in this pass.
- The original UI tracked simulated watering per species in memory. The backend independently tracked synthetic demo instances and awarded different XP. The lab selected the first backend plant for its diagnostic trace. Default CORS excluded the Vite dev and preview ports. The lab trace now looks for a matching species and falls back to its local trace when no matching demo plant exists. The router offered no real plant creation workflow before this change.
- The starter species catalog has 79 records. Verified qualitative fields and approximate simulation inputs are stored separately. The substrate dataset is available and currently separate from the operational care rules. Muse remains a deterministic fallback.
- Baseline evidence: frontend build and legacy contrast check passed. Backend baseline: 134 tests passed.

## This milestone’s verification

- The backend suite passed 139 tests, including 5 new garden cases. The Vite build and 21 contrast pairs passed. The legacy Plant Lab chunk is 1.20 MB before gzip and loads only when opened.
- Edge completed the garden journey against FastAPI and an isolated SQLite database. It restored the onboarding draft, saved a plant, handled a failed care request, retried, recorded watering and retained history after refresh. It also opened Plant Lab and checked home layout at 320, 375, 768, 1024 and 1440px. Desktop home and mobile collection and care screenshots were inspected.
- No physical phone, screen reader or production deployment was tested.

## Phases

| Phase | Status | Relevant work and acceptance evidence |
| --- | --- | --- |
| 0. Discovery | VERIFIED | Local checkout and assets inspected, independent backend baseline passed. |
| 1. Engineering foundation | IN_PROGRESS | `backend/services/garden.py`, `backend/tests/test_garden.py`, `frontend/src/lib/gardenApi.ts`. SQLite plant IDs and care events, same-key retry protection, garden scoping and corrected CORS. Account recovery, cross-device use and production authorization are pending. |
| 2. Botanical foundation | IN_PROGRESS | The app displays verified watering guidance and sources where available. Actionable observation rules currently cover Monstera deliciosa and Golden Pothos. Expand audited rules and substrate integration before treating other species as supported for watering suggestions. |
| 3. Design system | NEEDS_REVIEW | `frontend/src/components/garden/garden.css` scopes the greenhouse palette, typography, spacing and responsive layouts. Check visual screenshots and interactions alongside the default product journey. |
| 4. Onboarding | VERIFIED | Two-step catalog search and pot context, unknown species option, draft restored in the same tab after refresh. A real plant is saved. Resume across devices and additional onboarding polish are pending. |
| 5. Plant care | VERIFIED | `GardenApp.tsx` uses API-backed recommendations, reports, care history and estimated check dates. Standalone lab remains isolated. Alerts, plant editing and advanced diagnostics are pending. |
| 6. Blender production | NOT_STARTED | Establish editable source, export, scale and mobile asset validation using the installed Blender. |
| 7. Hero Monstera | NOT_STARTED | Author and verify one flagship rig in the real plant profile. The pictured companion is existing concept art. |
| 8. Original eight | NOT_STARTED | Extend the validated Monstera pipeline to seven distinct rigs. Eight source-art crops are already visible in Plant Pals. |
| 9. Motion architecture | NOT_STARTED | Verify UI transitions, asset animation and natural foliage motion with reduced-motion settings. |
| 10. Collection expansion | NOT_STARTED | Confirm species IDs and asset provenance before expanding the art roster to 64. |
| 11. Notifications and scheduling | IN_PROGRESS | In-app Care and a one-time calendar export for a current future soil check. Native import and owner follow-through remain unverified. |
| 12. Product polish | NOT_STARTED | Refine after the actual garden journey and character assets are reviewed. |
| 13. Performance, security and accessibility | IN_PROGRESS | Lazy-load Plant Lab. Exercise real browser layout and failure states via `frontend/verification/garden.mjs`. Review accessibility, local data isolation and low-end device performance before release. |
| 14. Release verification | NOT_STARTED | Run full browser, backend, performance and device checks when release scope is established. |

## Local garden details

`PETEY_GARDEN_DB` may point to a separate SQLite file for testing. The default is `backend/garden.sqlite`. The browser stores a random garden key locally. It provides isolation for this local workflow. Clearing site data or changing browsers loses the key. Production accounts, recovery, cross-device support and deployment safeguards are separate work.

Check dates are rough follow-up suggestions based on the last recorded observation. They are never moisture readings or automatic watering schedules. Plant Lab is explicitly a demo and has separate synthetic data.

## Next priority

Review the first garden journey on a real phone and extend the evidence-backed care rules before expanding the visual roster. Integrate one tested animated companion when the app and art direction are approved.

## Lens, plant health and live companions

- [x] Integrate the camera/gallery and manual species selection with the real garden. Camera and manual entry preserve a user confirmation before a plant is saved.
- [x] Replace the reference picture on Garden and Plant Pals with eight live Three.js companions. An active care status changes the expression. Health reactions use owner observations. Camera results can choose the companion after species confirmation when a qualified artifact is enabled.
- [x] Add source-linked checks for ambiguous wilt, standing water, likely pests, plant spots, and light stress. The health check is advisory and currently does not update the saved garden record. Guided watering still requires a separate, fresh dry reading and confirmed drainage.
- [x] Audit a versioned photo manifest, detect exact and near-duplicate leaks, validate grouped splits, score a pinned local ONNX model and fit the species acceptance policy exclusively on validation predictions. Add offline symptom/stress tooling and report missing evidence as unavailable.
- [ ] Assemble the eight-species independent indoor dataset, with explicit physical plant IDs, rights and ownership trail, indoor scenarios, OOD captures and verified symptom annotation. Data from the camera app is not collected for research.
- [ ] Run the real symptom baseline and fine-tuning ladder, OOD and hardware comparisons, stress trials, calibration, export parity, and final holdout evaluation. Qualified weights and a representative split are unavailable.
- [ ] Expand to 64 species, multi-photo fusion, and validated image-derived symptom reactions after the first release gates pass.

See [Lens runtime and candidate audit](backend/LENS.md) and [dataset and evaluation workflow](backend/lens_pipeline/README.md).

## 2026-11-24 AI Studio integration audit

Baseline `1382fd4` includes the AI Studio interface and the expanded weather themes. The earlier V4/V5 implementation is available in the named local Git stash. It has overlap in the Garden, Health, API client, and character components.

| Priority | Evidence | Impact |
| --- | --- | --- |
| High | `GardenApp.tsx:547`, `careIntelligence.ts:603`, `backend/services/garden.py:135` | The client retains a ready status in an open tab after the dry observation expires. Home and the hydration cart can continue to advise watering. The preceding revision refreshed when the tab became visible. |
| High | `GardenApp.tsx:864` and `:897`, `backend/services/garden.py:219` | Care retries allocate new IDs. If SQLite commits and the reply is lost, the next attempt can record the same watering twice. The prior frontend reused its pending event ID. |
| High | `.env.example:2`, `frontend/package.json:37`, `backend/main.py:51` | The documented direct API path from port 3000 returns HTTP 400 on CORS preflight. The local Vite proxy returned an available status with the same backend. |
| High before GLB activation | `InteractivePlantStage.tsx:109` and `:134`, `assetLoader.ts:69` | Animation cleanup disposes scene resources on animation changes. Cached clones share geometries, materials, and textures. Concurrent loads can also return the same scene instance. |
| Medium | `gardenApi.ts:327`, `GardenApp.tsx:922` | The demo accepts dry soil as sufficient for ready even when drainage is unknown. The real dry-observation toast promises watering after the server returns an unready result. |
| Medium | `GardenApp.tsx:1127` and `:1902` | The plant switcher lacks listbox focus behavior. Reminder settings imply in-tab delivery, while the app only stores preferences and requests permission. |

Baseline evidence from the Windows checkout

- Production build passed. Vite reported a 1,540.80 kB entry chunk, 433.16 kB gzip. These are build sizes.
- All 357 backend tests passed. All 25 existing contrast assertions passed. The contrast script covers its defined swatches.
- The isolated FastAPI Lens endpoint reported unavailable with no configured release manifest. Data lineage, independent indoor holdout, calibrated abstention, and a reproducible model run remain release evidence requirements.
- The live Blender bridge reported the editable Monstera scene. The current app registry covers eight procedural companions and activates zero authored GLBs. The Monstera source, runtime GLB, and preview are preserved in the stash.

### Proposed integration design

Keep the AI Studio screens and use FastAPI and SQLite as the authority for observations, actionable recommendations, and saved history. Port the relevant stash changes into the current screens, verify freshness on expiry and resume, and reuse one event identity for every retry of the same write. Weather remains labeled outdoor context. Lens remains explicitly unavailable until a real artifact clears the qualification gate.

The other approaches considered are applying the stash wholesale and maintaining two competing garden experiences. A selective port preserves the current screen structure and lets each backend contract be verified through the live product.

Make Monstera the first authored companion through the current registry after fixing GLB ownership and clip lifecycle. Author the remaining seven as editable Blender masters with species-specific silhouettes and movement. Each asset needs review from multiple angles, loop and deformation checks, an exported GLB budget, an app screenshot at phone and desktop widths, a reduced-motion pose, and a labeled fallback. Start with the reference's trailing Pothos and upright Snake Plant to prove that the pipeline supports visibly different growth habits. Track cultivars as separate deliverables.

### Additional verification and remaining plan criteria

- Edge opened the real empty garden through the isolated FastAPI proxy with reduced motion. Document width matched viewports at 320, 390, 768, and 1440 px with zero JavaScript page errors in this smoke check. The existing full journey stops at the renamed onboarding button before exercising persistence.
- The empty garden showed an example 22°C value labeled Outdoor with no observation. The live weather mapper also fills missing numeric fields before marking its output as provider data. Carry source and missingness per value.
- The current workspace declaration prevents the documented clean npm install. The standards review reproduced npm EUSAGE with a dry-run from frontend because there is only a child lockfile.
- Plant Health assessment still sends a generic triage request. The V4 criteria require a plant-bound assessment with confirmed observations and persisted provenance. The V5 criteria also require appearance configuration tied to that same persistent plant.

### Approved implementation sequence

- Reproduce and fix the clean install and origin mismatch. Verify npm lockfile resolution and the FastAPI preflight from port 3000.
- Port the plant-bound Checkup policy and SQLite migration with explicit confirmation, evidence provenance, and expiration. Run policy and API regressions.
- Wire Checkup into the current profile, preserve care write IDs across retries, and invalidate expired recommendations across Home and the cart. Exercise real SQLite persistence and failure paths in Edge.
- Mount the preserved Blender Monstera in the current stage. Verify shared resource lifetime, animation, and fallback before adding distinct authored species.
- Review the Lens release gate and keep production abstention in place until qualification evidence exists. Record actual results and unfinished criteria here.

## Resume after usage reset

The approved integration is in the working tree at `1382fd4`. Keep the named
pre-sync V4/V5 stash as a reference. No branch was pushed. The working tree
contains the current source, tests, Blender builders, eight asset specs and
eight editable .blend files. The fixed Ficus source starts every branch on its
animated trunk centerline. Its regenerated GLB is 973,632 bytes with 40,068 triangles.

### Verified integration

- `python -m pytest -q` from backend passed 391 tests with Checkup and Lens gate changes.
- `npm run build` from frontend passed. Lazy-loading the scene reduced the main bundle from 433 kB to 167 kB gzip. The entry and shared Three.js chunks still trigger size warnings.
- The 10 care logic tests passed. Direct API CORS preflight passed from both loopback port-3000 origins. The npm clean-install offline dry run and mocked sparse-weather intake passed.
- The Edge garden journey exercised the current interface, real SQLite, wet observation persistence, surface-only dry evidence, eligible dry check, recommendation expiry while open and idempotent retry after deliberately discarding a committed response.
- The roster validator passed all eight catalog-linked Blender assets. Each carries six or more named animation clips and fits its GLB and preview budgets. Edge rendered all eight on desktop and emulated 375 px touch, with one live canvas and verified reduced motion, context restoration and fallback behavior. Individual Blender passes checked geometry and multiple views. Physical phone frame time, power and owner visual approval remain open.
- Lens correctly returned unavailable without a release manifest. The new report gate checks independent plant-group uncertainty. Existing classification fixtures verify behavior, while a qualified held-out model run remains required.

### 2026-11-24 Visual Showcase, Art Audit & Documentation Milestone

- Automated showcase capture: `node tools/capture_showcase.mjs` executed in headless MS Edge with SwiftShader WebGL, capturing 8 production-grade screenshots across living garden desktop, full 8-companion 3D roster, soil checkup modal, plant detail profile, health triage, Petey Lens, biophysical Plant Lab, and mobile viewport.
- 391 backend unit & regression tests passed (`python -m pytest -q`).
- Frontend production build passed (`tsc --noEmit && vite build`).
- Frontend WCAG AA contrast audit passed (`node verification/contrast.mjs`).
- Cleaned root intermediate artifacts (`monstera.blend` duplicate removed; canonical source preserved in `assets/characters/monstera/source/monstera.blend`).
- Overhauled [README.md](README.md) with comprehensive workflow explanations, honest provenance disclosures, botanical tables, and high-impact visual captures.
- Second README pass: documents the real `care_policy.py` decision ladder, the eight asset records (clips, triangles, GLB bytes), the Lens NO-GO state and the OpenCode slash commands. Removed the claims that photo matching works, that Ficus is a rubber tree, and that Plant Lab has a root-rot brake; none matched the code.
- Registered the local agent skills as slash commands in `~/.config/opencode/commands` (369 skill commands after skipping the three that collide with built-in commands). Commands are static, so adding a skill requires regenerating them; `@skill-id` works without a command.

## 2026-11-26 Lens and character verification

- Repaired the Plant Tools browser test for the current Lens and four-step condition check. Edge verified the unavailable-model manual path, synthetic camera capture and stream cleanup, review before upload, JPEG retry, fixture match comparison, interactive Monstera preview, and confirmed plant creation against FastAPI and isolated SQLite. The mobile confirmation action now sits above the navigation at 375 px. The test passed against the Vite production preview.
- Reopened all eight masters in Blender 5.2.2. All saved Idle actions moved and matched at their first and last sampled poses. Ficus still has seven petioles rooted on the trunk centerline with the same motion parent. The Monstera review rendered four expression poses and found no non-manifold edges on its six main leaf meshes. The Blender check is repeatable with the commands in [the character workflow](tools/blender/README.md).
- Three.js loaded the eight production GLBs, sampled all 50 named clips for visible model transforms, and confirmed matching first and last Idle poses. All eight passed the existing geometry and file-size budgets. Edge exercised the eight authored companions, reduced motion, lost and restored WebGL, and preview fallbacks.
- Recovered the documented offline species-head trainer and its tests from the saved V4/V5 work. The shared manifest audit accepts train/validation for development and still requires all three splits by default. The trainer rejects holdout rows before opening photos. A small fixture verified seeded training and compatible ONNX logits. No representative accuracy or latency was measured.
- The production build, 25 automated contrast checks, and all 394 backend tests passed. Vite still reports large entry and shared Three.js chunks.

Lens release still requires independently grouped, rights-reviewed indoor photos and a qualified held-out run. Browser emulation covers layout and fallback behavior. Phone GPU frame time and power still require a physical device. Per-plant appearance, verified cultivar variants, and the expanded authored roster remain open.

## 2026-11-26 V5 roster expansion

- Added all 50 species from the V5 roster for 58 editable, catalog-linked companions. The three art batches are saved in [the shared model folder](assets/characters/README.md) with an editable .blend, animated GLB, WebP preview, and asset spec for every species. Use that folder structure for future models.
- Blender reopened all 58 sources. The three art teams reviewed alternate angles and audited geometry. The Begonia revision explicitly attaches all six leaf stems to its three cane centerlines. Three.js matched all 58 assets to the Garden catalog and sampled motion in every one of the 350 clips. Every model and preview passed the asset budgets.
- The expanded shelf uses lazy static images and mounts no canvas for an individual card. Edge passed the Garden flow and 58-card shelf checks, and the active stage checks used all eight flagships and three expansion examples. Browser emulation covered desktop and 375 px mobile, context restore, reduced motion and fallback paths.
- All 395 backend tests, the production build, and 25 contrast checks passed. Five new Garden identity records enable saving those species without introducing care or simulation measurements. Physically benchmark mobile rendering before changing the renderer or claiming phone performance.
- The renderer can consolidate rigid foliage mesh groups in runtime exports while retaining editable source parts. For example, Golden Barrel Cactus went from 152 to 14 GLB primitives.

[Antigravity handoff](ANTIGRAVITY_HANDOFF.md) records the local state, verification commands, and remaining Lens, customization and release work. The 64-species roadmap, per-plant appearance, reviewed cultivar variants, real mobile performance and owner art review are open.

## 2026-11-26 Combined Handoff Execution (Waves 0–4)

- **Wave 0 (Audit & ratchet):** Added [tools/slop-audit.mjs](tools/slop-audit.mjs) and [tools/slop-budget.json](tools/slop-budget.json) (`0` TS type escapes, `0` TODO markers, `0` console logs, `0` runtime `crypto.randomUUID`/`AbortSignal.any`, `care_decision_authorities: 1`) plus parameterized care-matrix and checkup clock-skew regression tests.
- **Wave 1 (Core Care Reachable — P-01, P-04, P-05):** Fixed [backend/services/garden.py](backend/services/garden.py) `check_prompt_for` and `source is not None` gating so all 31 species with verified botanical care sources reach `ready` on dry soil (and 48 identity-only species stay cleanly in `details` without fabricated watering advice); added `advice_status` + verified-first sort on `GET /species`, extracted [AddPlantFlow.tsx](frontend/src/components/garden/AddPlantFlow.tsx) with verified/identity-only status labels, and added `PATCH /plants/{plant_id}` + inline species/drainage editing in [PlantDetailProfile.tsx](frontend/src/components/garden/PlantDetailProfile.tsx) with specific copy for `species_id === null`.
- **Wave 2 (Honest Controls & Compatibility — P-02, P-03, P-06, P-07):** Clamped future `captured_at` in `verify_snapshot` and handled skewed-clock idempotent retries cleanly; removed the false `'ready'` / `'Dry mix noted · watering suggested'` preview fallback in [gardenApi.ts](frontend/src/lib/gardenApi.ts) and [GardenApp.tsx](frontend/src/components/garden/GardenApp.tsx); disabled `Open camera` & `Upload photo` on [PeteyLens.tsx](frontend/src/components/garden/PeteyLens.tsx) when backend identification is unavailable; replaced all `crypto.randomUUID()` and `AbortSignal.any()` calls with `createUuid` and `withTimeoutSignal`.
- **Wave 3 (Structural Split & UI Polish — P-08, P-09, P-10, P-11):** Extracted [themes.ts](frontend/src/lib/weather/themes.ts) from [weatherService.ts](frontend/src/lib/weatherService.ts); split [GardenApp.tsx](frontend/src/components/garden/GardenApp.tsx) into [useGardenWorkspace.ts](frontend/src/components/garden/useGardenWorkspace.ts), [GardenShellNav.tsx](frontend/src/components/garden/GardenShellNav.tsx), [GardenHomeView.tsx](frontend/src/components/garden/GardenHomeView.tsx), [GardenCollectionView.tsx](frontend/src/components/garden/GardenCollectionView.tsx), and [GardenMoreView.tsx](frontend/src/components/garden/GardenMoreView.tsx); synced `DEV_PREVIEW_SPECIES` `advice_status` with `SpeciesCatalog`; fixed `CheckupDialog` modal styling in [checkup.css](frontend/src/components/garden/checkup.css) using `--petey-*` tokens, suppressed programmatic heading focus outlines in [index.css](frontend/src/index.css), fixed sidebar Lens active pill & badge spacing in [companion-stage.css](frontend/src/components/garden/companion-stage.css), and added `390px` horizontal-overflow checks.
- **Wave 4 (Blender 3D & Showcase — P-12, P-13):** Rebuilt Monstera lateral veins in [build_monstera.py](tools/blender/build_monstera.py) with 7-point surface-conforming curves (`monstera.blend` / `monstera-v3.glb`), added dual saucer+pot `CanvasTexture` contact shadows and aligned rim lighting in [InteractivePlantStage.tsx](frontend/src/components/garden/InteractivePlantStage.tsx), tuned per-species camera framing in [speciesAssetRegistry.ts](frontend/src/lib/three/speciesAssetRegistry.ts), fixed open-modal and clean-tile capture in [capture_showcase.mjs](tools/capture_showcase.mjs), and regenerated all 8 captures in `docs/images/`.
- **Remaining open unknowns:** Physical mobile GPU frame-time/thermal profiling, live Google Weather quota/key check on deployment, real indoor plant dataset & held-out qualification for Lens (still `NO-GO` in `docs/flight_readiness.json`), 64-species expansion, per-plant/cultivar appearance, and owner art approval.

## 2026-11-26 Greenhouse presentation and botanical detail

- Based on `origin/main` at `34acb8a`. The greenhouse vignette and action gradients use `#111C15`, forest and sage. Care surfaces stay light. Roster portraits grow to 116 px while retaining lazy loading, trait and asset status. Cards lift on pointer hover and controls press on activation. Reduced motion removes translation.
- The live stage uses one radial shadow texture for the saucer and pot contacts. Blender 5.2.2 rebuilt Swiss Cheese Vine pigment veins, Maidenhair Fern fanlet pigment, and Polka Dot Begonia's asymmetric wings and surface-projected spots. Begonia dropped from 634,900 to 363,744 bytes and 23,456 to 13,016 triangles. The three exports retain their six named clips and primitive counts.
- Blender reopened all 58 sources and checked their Idle seams. The Three.js asset verifier checked 58 models and sampled the 350 clips. Edge passed the Garden journey, roster widths down to 320 px, card hover and reduced motion, 11 representative live scenes on desktop and mobile, and WebGL loss and fallback cases. The production build, 28 contrast checks and CSS/code ratchet passed. The existing Vite chunk-size warning remains.
- The [botanical detail plan](docs/botanical-art-plan.md) covers all 58 asset IDs and proposes an eight-species calibration batch for the deeper anatomy and texture work. Individual Blender edits for 55 companions, reference packets, owner art approval, and a physical-phone benchmark remain open. Real Lens qualification still requires rights-reviewed grouped indoor photos and an untouched holdout.


## 2026-11-26 Botanical calibration and Garden connection

- Completed the five remaining calibration assets in the [botanical detail plan](docs/botanical-art-plan.md). Fiddle-Leaf Fig, Rabbit's Foot Fern, Moth Orchid, Golden Barrel Cactus and Mexican Snowball each have updated editable source, animated GLB, transparent preview and spec. The shared roster still matches 58 Garden species IDs to 58 authored companions. All 350 clips passed the Three.js motion verifier within existing asset budgets.
- A real FastAPI Checkup now returns separate, time-bounded wet mix and standing water observations. Garden preserves their source in the profile, shows the corresponding companion cue and holds watering when standing water is reported. The hold expires to a fresh check and the original observation remains in care history. Live Edge Garden journey and 402 backend tests passed.
- Long plant switcher lists scroll above bottom navigation. Edge passed 15 authored models on desktop and at 375 px, plus reduced motion, a single live canvas, WebGL recovery and missing-GLB fallbacks. REA through its local MCP server searched the live catalog, saved a Moth Orchid and confirmed its authored canvas against the same FastAPI instance.
- Blender 5.2.2 reopened the complete roster for idle seam sampling. Used an isolated protocol-16 Blender MCP review instance to inspect the saved orchid source and its roots. The other 50 asset-specific detail passes, physical phone profiling, and owner art review remain open. See [FRONTEND_HANDOFF.md](FRONTEND_HANDOFF.md) for quantitative care and background notifications, and [backend/LENS.md](backend/LENS.md) for the photo-data and model evaluation gates.

## 2026-11-26 Botanical detail, pot context and release review

- Applied five additional identity-specific Blender passes. Mini Monstera has split and entire leaves with attached aerial roots. Dieffenbachia has asymmetrical variegation on connected cane leaves. Bird's Nest Fern has a funnel crown, underside sori and continuous fronds. Rubber Plant has a single leader with seven leaf junctions and a terminal stipule. Thanksgiving Cactus has overlapping clawed pads and oblique terminal flowers. The editable roster now contains 13 passes, with 45 remaining.
- Pot capacity and owner-described mix persist through Plant Profile, FastAPI and additive SQLite v2. A live Edge profile edit persisted across reload. Watering guidance stays qualitative pending a validated model. All 404 backend tests passed.
- Fixed the three design identity audit failures by replacing raised-edge care controls with soft greenhouse shadows and short press motion, applying the existing type scale and enlarging the 11 px switcher text. The identity audit and engineering ratchet passed with 283 raw CSS hex values, 1,005 px literals and five `!important` declarations.
- Blender 5.2.2 verified visible Idle motion and the loop seam across all 58 sources. All 58 assets matched the live Garden catalog and Three.js sampled all 350 authored clips within the asset budgets. The Edge character journey passed across 20 authored models at desktop and 375 px, with a single canvas, context recovery, reduced motion and fallback states. The production build and 28 contrast checks passed. Vite still reports two chunks above 500 KB. See [Antigravity handoff](ANTIGRAVITY_HANDOFF.md) for remaining work.

## 2026-11-27 Project Connect · botanical material pass

- Added the four-week dependency plan, 24 work packages, acceptance evidence and blocked release prerequisites to [Project Connect](docs/connect/MASTER_PLAN.md). Reconciled the documented Garden catalog with the live 84 identities and 31 verified watering records.
- Detailed 24 existing Blender companions. The [model results and backlog](docs/botanical-art-plan.md#project-connect-detail-passes--2026-11-27) list each change and export size, triangles and primitives. The reviewed total is 37 of 58. Owner visual approval and physical device profiling remain open.
- Verified the two Spider Plant offshoots against the real growing habit and inspected their source in Blender 5.2.2. The attachment test checks each runner endpoint, crown hierarchy and retained pigments. The desktop material viewport showed both attached rosettes.
- Recovered candidate artwork from the three specialist workstreams. Reopened 12 candidate sources for geometry and Idle checks and reviewed their front and side renders. The full gate verified 58 saved Blender sources, all 350 actual Three.js animation clips, asset budgets and catalog identity. Edge rendered all 58 at desktop and 375 px and passed single-canvas, context recovery, reduced-motion and fallback checks.
- All 404 backend tests, the frontend production build, 28 contrast checks and both code and identity audits passed. Production-preview Edge passed the live Garden save, reload and Checkup journey and the Plant Tools journey. Lens model matching used a test stub in the latter. Vite still reports two chunks above 500 KB.

## 2026-11-28 Project Connect · Week 1 software verification

- Mapped the engineering integrity and advanced ML briefs to the existing 24 work packages in the [four-week integrity plan](docs/connect/ENGINEERING_INTEGRITY.md). The repository already had an exhaustive 648-case watering matrix. Independent review reran the Checkup, clock and Lens readiness suites and passed 43 tests.
- Added the [GitHub software workflow](.github/workflows/project-connect.yml) and pinned CPU ONNX and backend verification dependencies. Local verification on the clean pin set passed 400 tests and skipped four Torch-dependent fixtures. All 404 passed in the full local environment. The pin set emitted one Starlette TestClient deprecation warning for legacy `httpx` compatibility.
- The production build, 28 contrast checks, identity and source audits, and all 58 runtime models and 350 clips passed. Local Edge passed the Garden and Plant Tools journeys and rendered the 20 default authored representatives on desktop and mobile widths. The existing two build-size warnings remain. Check GitHub Actions for hosted execution status and keep native Blender and physical-device checks separate.
- During local workflow setup, Chromium exposed leftover hover translation after switching the roster to reduced motion. Card and portrait spatial transitions now share the motion preference, and the browser journey verifies the resulting style. The workflow uses full headless Chromium for the Lens fake-camera fixture, which the Windows Chromium shell rejected.
- The first hosted run passed the backend, build, asset and Garden checks and exposed a Lens upload test race. A delayed capability response reproduced it. The test now opens the actual upload control and preserves the malformed-photo and valid-photo assertions. The source audit also now reports only computed metrics. See the [integrity plan](docs/connect/ENGINEERING_INTEGRITY.md) for both changes and the source of the trust pyramid.
- Lens remains **NO-GO**. The next ML dependency is an approved indoor corpus grouped by physical specimen, source and duplicate cluster. Run the manifest audit before measuring the frozen baseline. Software fixtures provide no accuracy or calibrated watering evidence. The art roster remains at 37 of 58 detailed passes, with the first three remaining models identified in the [handoff](ANTIGRAVITY_HANDOFF.md).

## 2026-11-28 Project Connect · cross-stack review

- Garden retires old watering evidence when species or drainage changes. It preserves standing-water holds through partial observations and watering logs until explicit clearance or expiry. SQLite v3 migration covers existing history and pot details. The pinned backend suite passed 406 tests with four optional PyTorch skips. The full local environment passed all 410.
- Weather themes cancel pending live requests. The toolbar labels previews without displaying a temperature, the city selection reflects the last successful reading, and Escape returns focus to its settings button. Hydration Cart persistence waits for Garden records. Plant Profile uses the matching companion render when available.
- Lens keeps live capture available after an unreadable library file and rejects panoramas outside the backend's supported range before upload. Mobile Reset restores the companion's initial 3D frame. The [verification map](docs/connect/ENGINEERING_INTEGRITY.md) links the regressions, and CI now executes the existing 13 frontend unit tests.
- Blender 5.2.2 reopened all 58 source files and sampled their Idle motion and loop seams. The asset gate checked all 58 runtime exports and 350 clips. Chromium rendered all 58 models at desktop and mobile widths and exercised context recovery, reduced motion and fallbacks. The production build still warns about two large JavaScript chunks.
- The first hosted run rejected a byte-for-byte reset screenshot match. The comparison now waits for the frame and tolerates small rendering differences. Reintroducing the original framing error in a disposable browser fixture changed 21.5% of the pixels, above the 0.5% acceptance threshold.
- Lens remains **NO-GO**. Phone measurements, the independent indoor corpus, native art approval and the 21 remaining detail passes are open. A partial Checkup without a soil observation can still replace a wet-mix warning with a prompt to recheck. The explicit standing-water hold has its own precedence.

## 2026-11-29 Project Connect · returning Garden care

- Reproduced on `8ec780c`: a second tab that had shown a dry decision failed to see a newer watering event when reopened. The Garden now refreshes server records on tab return, reconnect and care expiry. It withholds cached watering actions while checking or after a failed read. Refresh failures leave saved history available and expose a retry. The existing server and SQLite care contracts remain the source for confirmed records.
- Removed browser permission settings that had no delivery path. Care remains available from More. A plant profile with a current future estimate offers a private, all-day calendar event. The download includes the plant name and an instruction to inspect the mix and saucer. It retains its exported date.
- With disposable SQLite and production Vite preview, `node frontend/verification/garden.mjs` passed in Edge. It downloaded and read the event, simulated the hidden-to-visible lifecycle for a second tab, verified a failed refresh withheld the stale watering action, and passed retry and single-event history assertions. `npm test` passed 17 tests. `npm run build`, `npm run verify:contrast`, `node frontend/verification/audit-identity.mjs`, `node tools/slop-audit.mjs` and `python -m pytest -q -rs` passed. Backend total was 410. Vite still reports two chunks above 500 KB.
- This week's build sequence and owner dry run are in [Project Connect](docs/connect/MASTER_PLAN.md#current-build-week--november-30december-6-2026) and [At the pot with Petey](docs/connect/OWNER_RESEARCH.md). Household usability, native calendar import, physical watering validation, Lens qualification, and the remaining species art review each need their own evidence.

## 2026-11-29 Project Connect · week-ahead build

- PP-04/19. Increased the Home decision headline from 13 to 18 px and the profile decision from 16 to 22 px at the default text size. Long plant nicknames wrap in the Garden list, grid and Home switcher. The Garden verification saves two similar Areca palms with different drainage, verifies both layout modes at 320 px, and checks the actual saved profile and character at 375 px and after desktop reload.
- PP-01/10. Refined Areca Palm with closed leaflet blades attached to a tapered rachis and anatomy-driven pigments. Added English Ivy and Venus Flytrap as exact companions for existing Garden IDs. All three have editable Blender sources, reviewed Cycles views, six moving clips and WebP previews. Browser files are 1,005,500 bytes for Areca, 1,045,932 for Ivy and 589,792 for Flytrap. The source check catches unsupported Areca leaflet roots and Flytrap lobe overlap through the Notice clip. The first flytrap overlap was fixed and a reintroduced inward offset failed the regression. [Botanical art plan](docs/botanical-art-plan.md)
- PP-05/07/18. Added the private Lens intake and physical dry-down runbook. The Lens audit rejects sources explicitly reserved for test if they leak into development or are absent from test. The new CLI regression failed on the prior build and passes on this one. The full local backend suite passed 411 tests. Corpus permissions, independent holdout results and consented dry-down data remain open. [Intake runbook](docs/connect/EVIDENCE_INTAKE.md)
- Verified from `41255cd` with the week-ahead changes. The production build, 17 frontend tests, contrast and source audits passed. The Blender 5.2.2 source verifier reopened all 60 masters. The runtime asset verifier matched all 60 GLBs to the live Garden catalog and sampled 362 clips. Production-preview Garden passed in Edge. The character journey passed in Chromium for 22 desktop and mobile representatives, with reduced motion and renderer/fallback recovery. The Plant Tools run used a camera fixture and a stubbed future match. Vite still reports two chunks over 500 kB.
- Continue with Peacock Plant and Split-Leaf Philodendron in the original art backlog, Spineless Yucca in the new-model queue, and the right-pot/comprehension trial with consenting owners. Keep physical phones, owner visual approval and real Lens accuracy separate from desktop software verification. [Antigravity handoff](ANTIGRAVITY_HANDOFF.md)

## November 30 · Yangon catalog and living companions

Built from main `38a9fd3`. Garden now returns 105 distinct identities, including the 20 requested Yangon entries and a separate Ludisia jewel orchid. The picker handles partial taxon and alias searches, distinguishes members of the moth orchid group, and shows specialist placement. The production Garden browser journey exercised selection, saved identity, wet substrate and repeat care submissions against isolated SQLite. Backend tests passed 413 cases. Frontend unit tests passed 17 cases. The production build, contrast, interface identity audit and code quality checks passed. Vite reported large chunks.

Peacock Plant now shows a rolled young blade beside its mature blades. Split-Leaf Philodendron now has staggered lobes, modeled lower midribs and a compact crown at the seven stalk bases. Open the [whole-plant views](docs/botanical-art-plan.md#november-30-original-roster-detail-passes) and the saved sources from the model index. The original-roster detail backlog is 18. These two revisions use the existing flagship and expansion budgets. The Yangon pilot has its own tighter transfer, triangle and draw limits.

The [Fittonia pilot](docs/connect/YANGON_BOTANICAL_EXPANSION.md#november-30-build-checkpoint) exposed four reproducible issues during authoring: seam duplicates, coincident wilt geometry at the planter rim, an exported default wilt weight of one and identical neutral/wilt renders. The builder welds the seams, maintains rim clearance and checks neutral weight. The care stage respects the named shape and prioritizes a standing-water hold. Separate image and GLB checks, ordinary and reduced-motion browser checks, and six-clip reimport cover the pilot. Owner sign-off, physical-device performance, local care measurements and held-out Lens evaluation remain open.

Integration reopened 61 Blender sources, including the unpublished pilot, and sampled their Idle loops. The runtime asset check matched all 60 registered companions to Garden and checked their clips. The production browser journey passed for 23 representatives at desktop and 375 px, including both revised originals, with a single canvas, context recovery and fallbacks. [Peacock in Garden](docs/images/peacock-review/garden-375.png) · [Split-Leaf in Garden](docs/images/split-leaf-review/garden-375.png)

On the final Fittonia export, wilt changed 25.9% of sampled center pixels at 375 px. A standing-water hold restored the neutral pose. Ordinary motion, reduced motion and the authored 2D preview passed. The validator also rejected an intentionally altered GLB with a default wilt weight of one. [Pilot hold](assets/characters/fittonia-pilot/review/garden-hold-375.png) · [Pilot wilt](assets/characters/fittonia-pilot/review/garden-wilt-375.png)

## December 1 · Garden discovery and the Yangon cane study

Continued from `b416fcf`. Its [Project Connect run](https://github.com/loucasty-cell/PeteyPlant/actions/runs/46692619478) passed the backend, frontend, asset and Chromium journeys.

- Reproduced the missing secondary orchid in an empty Garden search, then updated the disclosure. The mobile browser fixture opens the group with the keyboard, saves *Phalaenopsis aphrodite* and recovers the same identity after reload.
- Added the unpublished Fittonia browser journey to CI using a separate Vite dev instance. Run Vite from `frontend` so Tailwind resolves the app configuration. Local Edge at 375 px measured a 25.8% change in the sampled region on wilt, restored the resting shape on the standing-water hold, and decoded the 2D preview.
- Ran `python -m unittest tools.blender_plants.test_validate_glb`. Eight regressions passed, covering scene reachability, morph accessors and texture fallback compatibility. The published loader requires a supported alternative for KTX2 assets.
- Blender 5.2.2 reopened the [Lucky Bamboo study](assets/characters/lucky-bamboo-pilot/source/lucky-bamboo-pilot.blend) and verified all 46 attachments. The vessel sits at ground level and the roots hang within it. The studio render was revised so roots and waterline remain visible. Finish runtime topology, texture maps, animation and browser/device review before promoting it. See the [Yangon measurements](docs/connect/YANGON_BOTANICAL_EXPANSION.md#december-1-cane-study).

## December 3 · Profile identity, refresh reconciliation and companion review

- The [baseline Project Connect workflow](https://github.com/loucasty-cell/PeteyPlant/actions/runs/46847350553) completed at `990be64`. PP-04/15/22 work on this checkout guards exact plant links and repeats a refresh when a completed local save overlaps the read. The browser fixture opens a valid orchid link, withholds the wrong-pot profile for an unavailable link, and checks that the owner can return to My Garden. It also delays a real Garden GET across a local save and a later API write to the same pot.
- Independent review identified a remaining ordering case. A mutation can commit before a refresh but deliver its older response after the refresh has already been accepted. The regression above covers saves that complete in the browser before the GET is accepted. Keep the reverse ordering open for PP-15.
- PP-10/21 review screened all 60 shipping portraits. The [visual scorecard](docs/connect/COMPANION_VISUAL_REVIEW.md) identifies 12 priority rebuilds. The [model index](assets/characters/README.md) links the original concept and Fishbone target sheets. Treat stage motion, physical phone performance, model release and household review as separate evidence.
- With a disposable SQLite database, `python -m pytest -q` passed 413 cases. The frontend build, 22 tests, class guard and 28 contrast pairs passed. The full production-preview `node verification/garden.mjs http://127.0.0.1:3098` passed in Chromium before the stored-selection assertion was added and in Edge with that assertion. A Chromium rerun timed out during first-plant setup, before either new case. Vite reported two chunks above 500 kB.
- An Edge probe aborted the initial plants request for a valid profile link and recovered that exact plant with Try again. The identity and code audits, eight GLB-validator tests and the 60 registered companion checks passed.
- Fishbone Prayer Plant advanced from 2/5 to 3/5 in the portrait review. Blender 5.2.2 reopened the editable study and found both target sheets packed. The study retains separate source, GLB and WebP paths. See the [candidate review](docs/connect/COMPANION_VISUAL_REVIEW.md#fishbone-prayer-plant-expression-candidate) for the visual comparison, stage evidence and remaining art decisions.

## December 4 · Paired household protocol and Lens experiment tooling

- The owner selected their existing household cohort and an intake mix of licensed public originals and separately opted-in photo contributions. [Owner protocol](docs/connect/OWNER_RESEARCH.md) and [intake checkpoint](docs/connect/EVIDENCE_INTAKE.md) record the procedure and empty evidence counts.
- The manifest audit now reports distinct specimen counts by species and split. The evaluator can generate private embeddings from the frozen reviewed manifest. The development trainer compares the head with a train-only nearest-centroid baseline and records known validation macro recall and per-species counts.
- Local backend suite: 413 passed after adding the Lens audit and training comparison. The training fixture exercises a small ViT, ONNX inference parity, development-only inputs, and the evaluator’s leakage input. Frontend unit checks passed 22 tests, contrast passed 28 checks, GLB validator unit tests passed 8, and identity and frontend quality audits passed.
- The Hugging Face public pinned configuration was reachable. A direct weight download timed out after about 13.8 MB of 388.8 MB. Full-backbone load and real-photo training await the weight file and approved data. Household outcomes await participants.

## December 5 · Resume Garden and companion verification

- Tested local implementation commits: `839b0a1` for companion assets and fixtures, `42629d9` for Lens and intake, and `764b6e4` for Garden. The local Blender edits and `.blend1` backups for Lucky Bamboo and Spider Plant remain in the checkout.
- Base `c3204bc` passed the [hosted Project Connect run](https://github.com/loucasty-cell/PeteyPlant/actions/runs/47274138068). Continued on `codex/petey-weekend-resume` in the existing checkout to retain interrupted work and local Blender edits/backups. The initial focused Edge test against FastAPI and disposable SQLite failed on `c3204bc` when the late PATCH restored “Orchid bark” and passed on the resumed reconciliation. The independent whole-branch reviewer found ambiguous-write and saved-modal risks, conflicting Lens specimen labels, and missing care/reload assertions. The subsequent changes are covered by the current Garden and Lens checks below.
- The final `PETEY_BROWSER_CHANNEL=msedge node verification/garden.mjs http://127.0.0.1:15147` run passed against the production preview and FastAPI on port 18148 with disposable SQLite. It checked a committed wet Checkup closed before delivery, a save receipt without stale advice, a replayed watering event, two successful same-pot writes, both read/write response orders with reload, the transition from resting to a moist-soil hold, a failed follow-up read, retry, a lost PATCH reply, and an ordinary save without an extra read. The full journey also exercised real Tab selection and 320 px, 375 px and desktop layouts. Earlier runs exposed test-fixture issues and timeouts before this final Edge pass. Hosted verification for the continuation SHA remains open.
- `npm test` passed 22 tests and `npm run verify:contrast` passed 28 pairs. `npm run build` passed with the two known chunk warnings. `node frontend/verification/character-assets.mjs http://127.0.0.1:18148` matched 60 assets to the catalog. Identity and code audits and eight GLB-validator unit tests passed. Plant Tools passed in Chromium. The 23-model browser journey encountered a Chromium Pothos canvas timeout and passed in Edge across desktop and mobile widths, reduced motion, context loss and fallbacks.
- `node verification/lucky-bamboo-companion.mjs` passed in full Chromium at 375 px and desktop. The resting face measured 57 pink pixels on each side and 41 dark expression pixels. A deliberately mouthless copy of the GLB failed with zero dark expression pixels. Wet-only and wet-plus-wilt matched, wilt changed 3.5% of the sampled region, and motion, reload and the 2D preview passed. Fittonia's stage check passed with a 25.9% change on wilt. The earlier hosted Lucky Bamboo miss did not recur, so the fixture thresholds and shipping model geometry were kept.
- Blender 5.2.2 reopened the prior Fishbone candidate and reported four detached blade islands. The fresh builder export reopened with zero QA errors and an intentional 0.07-unit saucer clearance. The deposited candidate measures 1,212,292 bytes, 48,972 triangles and 18 primitives. All six clips moved, Idle endpoints aligned, and Edge verified the 116 px portrait, 375 px and desktop stage, saved identity, reduced motion, orbit, tap and forced fallback. [Fishbone review](docs/connect/COMPANION_VISUAL_REVIEW.md#fishbone-prayer-plant-expression-candidate)
- The Lens conflicting-label regression failed on the previous audit and passed after the guard. The final disposable SQLite backend suite passed 414 tests with `python -m pytest -q -rs`. Offline load confirmed the pinned weights are missing. This weekend has zero completed household sessions and no approved development or holdout specimens. Keep manual species selection and the release gate in place.

## December 7–13 · Full-stack draft verification

- Continued from `e856865` in worktree branch `codex/petey-dec07`. The original checkout retains its existing Lucky Bamboo and Spider Plant Blender edits and backups. GitHub verified [the baseline software run](https://github.com/loucasty-cell/PeteyPlant/actions/runs/47274138068) on `c3204bc`. The draft awaits its own hosted run after authorized publication.
- Garden at `e856865` stayed on the offline profile after Chromium's online event. The reconnect implementation in `e19a5a7` restored the exact pot. Independent review also reproduced stale check dates and unsaved Checkup advice while disconnected, and a delayed startup snapshot overwriting the visible result of a successful manual save. The follow-up enforces care freshness in the presentation model and Checkup, and re-reads the startup snapshot when a save overlaps it. The startup browser regression failed with the persisted Fern absent from Home before the guard. The care model test failed when the stale date remained in the presentation.
- Lens `a363476` adds validation embeddings to the evaluator's holdout comparison. Before the fix, an audit without validation vectors could pass. After the fix, a distinct-ID validation/holdout match is flagged and attributed to validation. The evaluator independently checked batching and both threshold boundaries. The accepted cosine and total flagged-image limits remain 0.95 and 1%. Older embedding inputs covering only train and test need regeneration.
- `python -m pytest -q -rs` passed 415 backend tests, including the legacy migration matrix, toy ONNX parity and the private embedding export. The 5 existing training-fixture warnings concern ONNX export and tracing. The local Lens status was unavailable and the pinned weights are absent. There was no real-photo evaluation.
- In the disposable SQLite restore drill, the `a6a790a` v2 backend created a pot and logged a moist observation. SQLite's backup API saved v2 before the current backend migrated the working copy to v3. The old backend rejected the migrated DB. Restoring the v2 backup to a separate file recovered the exact pot and observation, and a second Garden token returned no records. This used FastAPI's test client with both code revisions. Post-upgrade writes would need a separate recovery plan before a real rollback.
- Independent Blender 5.2.2 QA found no Fishbone mesh errors and confirmed both reference sheets are packed. Three.js verified six moving clips and the Idle seam. A separate Edge fixture loaded the exact 1,212,292-byte candidate at 375 and 1440 px, exercising orbit, tap, reload, one canvas, reduced motion and the decoded preview without WebGL. It used routed Garden inputs. Owner approval and physical phones are still due. [Companion review](docs/connect/COMPANION_VISUAL_REVIEW.md#fishbone-prayer-plant-expression-candidate)
- Reviewed implementation `47d918f` passed the production Chromium Garden journey on preview port 15209 and FastAPI port 18207 with disposable SQLite. The new tests exercised browser offline/online events, an actual delayed GET followed by a real manual-add POST, exact profile reload, withholding dates while disconnected, and retaining an unsaved Checkup while its advice was withheld. A normal failed confirmation still allows the same observation to be retried. Plant Tools passed in Chromium with real triage and fixture photo matching.
- `npm test` passed 23 frontend tests. `npm run verify:contrast` passed 28 pairs. The production build passed with the two known size warnings. The identity and code audits, 60 registry asset checks, and all 8 GLB validation tests passed. Review the [current checklist](tasks/todo.md#december-713--internal-full-stack-draft) for remaining release gates.


## December 6 · Review for main

The [differential review](PETEYPLANT_DIFFERENTIAL_REVIEW_2026-12-06.md) compares `c3204bc` with the full draft and records the reviewed software changes, test counts and remaining field evidence. The second pass caught the lost Checkup receipt and variable daylight in the Lucky Bamboo fixture. The full Garden journey verified the fix against disposable FastAPI and SQLite. The 60-model browser expansion passed on desktop and mobile. The [soil-grown Lucky Bamboo candidate](assets/characters/lucky-bamboo-clay/README.md) passed the desktop and 375 px Chromium stage, preserved the six runtime clips and fit the pilot geometry budget. GitHub Actions records hosted execution by pushed revision.

## December 6 · Living Monstera and route review

The local `codex/petey-living-companion` worktree starts at `8d759ba`, the verified GitHub `main` revision. See the [route and interaction review](docs/connect/LIVING_COMPANION_REVIEW.md) for the full design assessment, replay commands and remaining device and rollout checks.

- The production capture sweep passed 18 route and workflow states at 1440 and 375 px. On the original stage, leaving Plant Lab raised a DOM teardown error. The Lab now projects all three badges into React-owned HTML while preserving their synthetic values. The capture sweep verified that returning from Lab removes the stage without a browser error.
- The production Monstera journey passed on Chromium with responsive checks at 320, 375 and 1440 px. It verified keyboard window and focus return, tap and lamp feedback, one canvas, visible rotation, fallback with no canvas, a wet-mix Checkup, a standing-water-only receipt and an owner-confirmed milestone that survived reload and species correction.
- Smoke coverage uses a disposable v4 SQLite database. `python -m pytest -q` passed 422 backend tests. Garden and Checkup passed 56 focused cases, including migration from v3, private milestone access, exact retry and care-state equivalence. Frontend unit tests passed 23, and the project contrast command passed 28 pairs. Production build passed with two existing large-chunk warnings. The registry matched 60 assets, and the representative stage suite verified 23 authored plants with WebGL recovery and fallback.

## December 7 · Tactile controls and Monstera Home

The frontend pass starts at `cced82a` on `codex/petey-living-companion`. The shared [control styles](frontend/src/styles/controls.css) cover existing actions, navigation, instruments and the diagnostic drawer. Monstera Home has an illustrated lamp and notebook, an on-demand instrument dock, a full companion message and one primary care action. The guide renders as a native modal dialog. Its CSS entrance respects reduced motion.

Ruling: Deliver the tactile reference in the existing Vite, Tailwind, React Three Fiber and Motion web stack. This satisfies the existing routes and keeps the one-canvas scene. A native mobile client would be a separate implementation.

- The independent diff review found pale dark-mode ledger text on ivory. The gallery reproduced the incorrect fill and passed after the row adopted the dark surface colors for rest and hover.
- The Monstera journey reproduced an opened Watering Guide with opacity stuck at zero. It passed after the modal entrance moved to CSS. The journey checks the pressed 3 px offset, visible sheet, keyboard focus, Escape, reduced motion and the server-authorized readiness transition.
- On the final production build, `npm test` passed 23 tests, `npm run verify:contrast` passed 32 pairs and `npm run build` passed with the existing large-chunk warning. `python -m pytest -q` passed 422 tests. `node verification/living-companion.mjs` and `node verification/plant-tools.mjs` passed against local FastAPI and disposable SQLite. `node verification/route-gallery.mjs` captured 36 images covering 18 states at desktop and mobile widths with no page errors.
- `node verification/garden.mjs` passed on a dedicated Chromium run after an overlapping run timed out waiting for a held response. The dedicated run covered offline restart, one recorded watering per retry, stale read and write recovery, and navigation out of Plant Lab.
- Browser widths cover 320, 375 and 1440 px. Physical-device frame pacing, GPU memory, thermals and screen-reader operation remain unmeasured.

### Maturity evidence for this change

| Area | Assessment | Evidence |
| --- | --- | --- |
| Arithmetic and data integrity | Satisfactory for the changed interface | The [care policy](backend/services/care_policy.py) and [volume tests](frontend/src/lib/care/careIntelligence.test.ts) cover supported observations and qualitative fallback. The UI changes introduce no watering thresholds or volume formulas. |
| Auditing and operations | Partial evidence | [Checkup confirmation](backend/services/garden.py) stores the confirmed observation and server timestamp. Operational monitoring and incident response were outside this review. |
| Access controls | Satisfactory for the local draft | [Garden service](backend/services/garden.py) checks Garden ownership for Checkup. [Garden tests](backend/tests/test_garden.py) cover record isolation. Multi-user account ownership remains a production workstream. |
| Complexity management | Satisfactory | Shared state styling uses one control stylesheet. The modal uses browser focus containment and the scene retains one renderer. The branch adds no runtime packages. |
| Documentation | Satisfactory | The [verification map](docs/connect/ENGINEERING_INTEGRITY.md#journey-and-release-verification) and this log capture the scope and evidence limits. |
| Ordering and replay | Satisfactory for Checkup | The [confirmation transaction](backend/services/garden.py) compares snapshot revisions and handles repeated event IDs. The [Garden journey](frontend/verification/garden.mjs) exercises delayed reads and writes through the browser. |
| Runtime boundaries | Partial evidence | [The stage](frontend/src/components/garden/InteractivePlantStage.tsx) handles context loss and illustration mode. Mobile GPU memory and thermals still require physical-device evidence. |
| Testing and verification | Satisfactory for the draft | [Browser coverage](frontend/verification/living-companion.mjs) includes pressure feedback, modal visibility, Escape and focus return. [Route checks](frontend/verification/route-gallery.mjs) exercise rendered dark-theme ledger colors. |

Decentralization, contract upgrade controls and blockchain transaction-ordering threats are outside this web application’s architecture. The ordering evidence above applies to Garden’s SQLite writes and browser reconciliation.

## December 7 · Combined main and companion interaction follow-up

- Local `main` merged the tactile work at `5ce30ad` with GitHub `main` at `816fb9f` in merge commit `a3613d8`. The merge had no file conflicts. The merged file tree initially matched the tested tactile branch. The new checkout passed the production build, 23 frontend tests, 32 contrast checks, 56 Garden and Checkup tests, and the Monstera browser journey.
- The companion note shows the active plant's full message in a distinct text surface. The keyboard- and touch-accessible greeting is separate from the text and creates no Garden write. On narrow viewports the portrait, note and care panel flow vertically in document order.
- Authored clips keep their facial and foliage animation. A shared motion profile adds variation by growth habit and drives a small greeting hop with anticipation and landing. The procedural fallback uses the same gesture curve. Reduced motion holds a stable pose and retains the greeting status. Pure unit coverage verifies the gesture phases.
- Home uses the installed Motion scroll values to ease the sticky toolbar divider and illustrated background. The browser handles scrolling and reduced motion disables those decorative effects. See the [browser motion check](frontend/verification/companion-motion.mjs) for the rendered measurement and the [verification map](docs/connect/ENGINEERING_INTEGRITY.md#journey-and-release-verification) for limits.
- The expanded Chromium run covered all 60 authored companions, reduced-motion mobile widths, WebGL recovery and procedural and static fallbacks. The frontend suite passed 24 tests and 32 contrast checks. The code audit passed its existing budgets after consolidating control styles and replacing repeated spacing values with project tokens.
- The final Vite build and the production Aloe and Monstera browser journeys passed. The Aloe check covered 320, 390, 614 and 1440 px, measured a rendered lift, and verified the scroll effects and stable reduced-motion pose. Physical-phone performance was outside this browser pass.

## December 7 · Living greenhouse backdrop

Started from `4b93edc`. The Garden uses existing illustrated weather layers, a subdued moving light layer and greenhouse framing behind the plant. Monstera gets time-sensitive window light across the room and rain on the window during rain atmosphere previews. All decorative layers remain independent of plant records and care decisions.

The approach reuses Petey's one React Three Fiber canvas and its demand rendering for still or hidden scenes. CSS animates transforms and opacity for scenery. The shared visibility hook pauses work off-screen or in hidden tabs, and Home's pause control stops both background and companion motion. Reduced motion disables the continuous CSS movements. [Animation performance](https://web.dev/articles/animations-guide) · [React Three Fiber performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance) · [Pause requirements](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)

The production build passed with its existing bundle-size warning. Frontend checks passed 24 tests, 32 contrast pairs and the existing code-audit budgets. The ambient browser check used disposable Garden records, compared rendered phase pixels, and captured Aloe at 390, 768, 1024 and 1440 px and Monstera's rainy window at 390 px. It checked one canvas, keyboard pause, automatic pause and resume, reduced motion, the static 2D companion fallback and no Garden writes from the atmosphere controls. The existing Aloe motion and Monstera room and Watering Guide browser journeys also passed. Physical-device frame pacing and power use remain open.

## December 7–8 · Companion closeups and Home care hierarchy

Baseline `96dd036`. The shared Home stage has two circular zoom buttons, an automatic six-expression idle sequence, and staggered greenhouse foliage sway. The face layer adds eye shape, gaze and mouth movement to the loaded Blender companions. Care presents a raised tinted surface with a prominent blue past-watering action, a lavender symptom shortcut, and one primary soil check. The mobile bar keeps stable labels and marks the icon for the current route.

Independent spec and standards reviews found that Monstera's field-note styles concealed the new care surface, procedural mouths could retain their care mood during a playful expression, and the 2D portrait zoom could spill across its card. The corrections preserve Monstera's field-note content, yield idle poses during greetings and care acknowledgements, keep static zoom in its frame, and reset camera magnification when the user resets Monstera's pot view.

The 320 px capture also exposed a selected name wrapping after every few letters. The compact Home header now reserves room for the name and keeps it on one line. Longer names remain available through the accessible plant switcher and the companion note.

Apple's [tab bar guidance](https://developer.apple.com/design/human-interface-guidelines/tab-bars) informed the stable icon-and-label navigation. Google's [Material 3 guidance](https://developer.android.com/develop/ui/compose/designsystems/material3) informed tonal action levels. The [W3C pointer gesture example](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures) informed the zoom buttons. [Victor Navone's facial animation workshop](https://thegnomonworkshop.com/workshops/facial-animation-for-feature-animated-films) informed the asymmetric poses. The [web.dev animation guide](https://web.dev/articles/animations-guide) informed the transform-based breeze.

Run `npm test`, `npm run verify:contrast` and `npm run build` in the frontend, and `node tools/slop-audit.mjs` at the repository root. Browser checks use `frontend/verification/home-refinements.mjs`, `ambient-scene.mjs` and `companion-motion.mjs` with an isolated FastAPI/SQLite Garden. Physical-phone frame pacing and battery use remain unmeasured.

The December 8 build passed TypeScript and Vite with the existing two large-chunk warnings. The frontend passed 25 tests, 41 contrast pairs, the React component check, the identity audit and the code audit. The backend passed 422 tests. The catalog and runtime audit loaded all 60 authored GLBs and verified distinct expression poses, original clip motion and cleanup of the temporary facial geometry. The verified GitHub baseline is [`816fb9f`](https://github.com/loucasty-cell/PeteyPlant/actions/runs/47736333031).

Chromium's ambient and companion-motion journeys passed against production Vite and a disposable FastAPI/SQLite Garden. They verified rendered foliage and light movement, keyboard and touch greetings, scroll-linked motion, reduced motion, off-screen and tab visibility behavior, and zero care writes for decorative interactions.

The final Home browser run passed at 320, 390, 614 and 1440 px. It measured a rendered zoom change, observed all six automatic poses on Aloe, switched among four authored companions with one canvas, forced both renderer fallbacks, verified navigation selection and checked that FastAPI persisted exactly one watering event. The existing Monstera room and Watering Guide journey passed at 320, 375 and 1440 px.

The full Chromium Garden journey also passed on the final production preview. It exercised offline recovery, a saved wet observation after closing Checkup, a surface-only dryness hold, one watering event after replay, overlapping same-pot writes, a failed refresh retry and a committed save whose reply was lost.

## December 8 · Companion continuity and Home details

The browser regression reproduced the canvas being replaced on Garden → Home at `5d32272`. Home now keeps its canvas and camera state across workspace tabs and suspends frame work while hidden. The stage shows the selected plant's portrait while its authored model loads and ignores a result for an earlier selection. Plant Lab still takes over the workspace and releases Home's canvas.

The companion note uses an ivory cloud silhouette with a short decorative settle. Reduced motion leaves the silhouette in place. The Already watered action uses an original illustrated watering can and a deeper blue gradient. The label continues to describe a past action.

`npm test` passed 25 tests, `npm run verify:contrast` passed 42 pairs, and the production build and code audit passed. The Home browser check retained the same canvas and rendered zoom through four tab round trips with zero GLB refetches. It also held a Peacock Plant download, selected Aloe, and confirmed the late Peacock response never replaced Aloe. The Lens journey passed its real triage and camera fixture. The local GitHub Actions review found one workflow and zero AI action steps.

The full Garden browser journey passed against the disposable SQLite service, including offline recovery, stale reads, replayed watering and a committed checkup with a lost reply. The 614 × 678 fixture captures the cloud note and the raised watering shortcut. Hosted CI and physical-device performance remain open.

## December 8 · Saved companion and Home cloud cards

Started from `b113d4c`. The previous build persisted a sample pot ID under the real Garden's Home selection key. The Chromium regression reproduced the stored value changing from the real Aloe ID to `preview-sunny-snake`. Profile visits also shared the Home selection and an incomplete refresh could render the next ranked pot. Home now keeps its own plant ID, preview keeps a session-local choice, and profiles use their requested ID. An incomplete read gives the owner a way to refresh or choose a plant. Existing preview records identify older sample UUIDs for migration. Care feedback on the stage follows the pot receiving the action. [React selection state](https://react.dev/learn/choosing-the-state-structure)

The initial Home zoom is 1.12 with a wider view one step out. The speech note, care decision and supporting Home cards share [one transparent 59 kB cloud illustration](frontend/src/components/garden/cloud-surface.webp), generated from the owner's cumulus reference. The note uses the full silhouette. Taller cards use the same art at their edges with an opaque center for readable care text. The note crest clears the portrait at 320, 390 and 614 px, including the larger default Aloe. Scene pause and reduced motion disable the short settling animation. Already watered uses a midnight-blue gradient, sparse stars and the existing watering-can illustration. [Reduced-motion preference](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion)

`npm test` passed 25 tests, `npm run verify:contrast` passed 42 pairs, and `npm run build`, the code audit and `git diff --check` passed. The Home browser suite verified keyboard recovery with one remaining pot, recovery from an empty read, legacy preview IDs, exact profile and care links, four tab round trips, the delayed model response and one real watering record against disposable SQLite. The full Garden, Monstera and plant tools journeys passed after the selection fix. The 614 × 678 capture was checked against the prior composition. The build retains its two large-chunk warnings. Physical-phone measurements and a hosted run of this update remain open.

The final speech card places 16 px botanical ink on opaque ivory with 12.23:1 contrast. Chromium verified the computed colors and 32 px message text at 320 px without clipping or overlapping the greeting button. Each greeting releases a short cloud puff. The browser check covered consecutive keyboard greetings, biome changes and reduced motion. The Monstera room passed at 320, 375 and 1440 px after the cloud edges were contained within the quote.

December 8 follow-up on b5dca42. The Home companion note uses one outlined ivory thought bubble and a circular greeting control. At maximum zoom the Aloe previously cropped its saucer and leaf tip. The new 1.32 close-up fits the inspected 390 px portrait. The production Home browser suite passed maximum-zoom clearance and greeting hit tests at 320, 390, 614 and 1440 px, enlarged text at 320 px, tab continuity, fallback rendering and saved care. The production build, 25 frontend tests, contrast check and code audit passed. Physical phone testing remains open.

## December 10 · Illustrated Home clouds and companion play

Started from `97367d5`. The Home companion note and primary care card share an illustrated cloud with pearl highlights and a blue rim. The care card's center resizes with its content. The toolbar keeps the weather and alert controls, and the manual motion toggle lives in the atmosphere dialog. Greeting a companion cycles through a jump, a floating heart, a spin and two small hops on the shared renderer. The sad expression requires authoritative watering eligibility for the selected plant.

`npm test` passed 26 tests and `python -m pytest -q` passed 422 backend tests. `npm run lint`, `npm run verify:contrast`, `npm run build` and `node tools/slop-audit.mjs` passed. The lowest tested companion text contrast was 7.95:1. Vite still reports two large chunks.

Chromium passed `home-refinements.mjs`, `playful-companion.mjs` and `living-companion.mjs` against a production Vite preview backed by isolated FastAPI and SQLite. Edge passed `ambient-scene.mjs` and `companion-motion.mjs` against the same environment. Several Edge retries hit the Garden request deadline even though direct API reads responded. The checks covered navigation and delayed model loads, close-up clearance, keyboard and touch greetings, one canvas, reduced motion, and saved care. Aloe and Monstera exercised all four reactions. The Monstera dry-soil fixture confirmed the care expression and both fixtures verified that greetings leave records alone. Mobile screenshots and videos used browser emulation. Physical-phone frame pacing and battery use remain unmeasured.

Supporting Home panels use a pearl-to-blue paper finish with a shared highlight and lower edge. The watering shortcut and selected navigation icon use the same edge treatment. Zovo Palette Lab measured 6.53:1 on the watering hover highlight and 5.84:1 for secondary text on the paper rim.
## 2026-12-12 · Reboot foundation on 8d759ba

Local working tree. Codex installed petey-design-engineering@petey-local 1.0.1 and seven skill definitions passed quick_validate. Desktop activation pending. In frontend, npm test passed 23 tests and npm run build passed with size warnings. node verification/selected-plant.mjs passed at 375×844 in Chromium preview with two plants. Live persistence still needs verification. npm run design:report covered 53 files with 61 web and 79 mobile suggestions. npm run design:record then design:verify retained 316 handlers in this snapshot. This baseline started during integration and cannot establish pre-reboot parity.

Blender 5.2.2 expansion_common.py Fishbone study staged in temporary storage. rebuild_companions.py --verify-only confirmed two animated gaze tracks, 48,972 triangles and 1,212,240 bytes. Concept board attached to tasks/plan.md. Pending visual approval, full roster, strict migration, hosted CI, Lab, n8n and device delivery. No release.
