# Petey Plant handoff for Antigravity

## December 12 reboot handoff

Start at the [30-day checklist](tasks/todo.md) and [current roadmap](docs/connect/MASTER_PLAN.md#december-reboot). Downloads was at 8d759ba with local Lucky Bamboo and Spider Plant masters and backups. Protect those files. Reconcile the newer review checkout and remote CI before integration. No beta release authorized by this checklist.

## Earlier handoff

Resume this week from the [combined plan](tasks/plan.md) and [checked tasks](tasks/todo.md). See [project memory](memory.md) for failure modes discovered in review.

Start each resumed or delegated work package with the [repo instructions](AGENTS.md) and the [engineering improvement playbook](docs/connect/SELF_IMPROVEMENT.md). Give the next agent the affected journey, owned files, current evidence, and the acceptance check. Return the tested revision, exact commands and remaining blocker to the integration owner.

[Project Connect](docs/connect/MASTER_PLAN.md#four-week-execution-plan) contains the four-week dependency plan, all 24 work packages, workstream ownership and release evidence requirements. Use the botanical art plan for per-species construction and the milestone log for completed checks.

The [current build week](docs/connect/MASTER_PLAN.md#current-build-week--november-30december-6-2026) has the returning care and two-pot software journeys. Use the [owner research](docs/connect/OWNER_RESEARCH.md) for the consented at-the-pot study and the [intake runbook](docs/connect/EVIDENCE_INTAKE.md) for Lens rights, split isolation and physical measurements.

The [engineering integrity plan](docs/connect/ENGINEERING_INTEGRITY.md) maps the new engineering and ML work to each week, with a feature-to-test map and [GitHub software workflow](.github/workflows/project-connect.yml). Week 1 automation runs the existing 648-case watering matrix and CPU ONNX release-denial fixtures. Next, obtain a reviewed private indoor corpus and verify its group isolation before any new baseline, and resume the first three remaining botanical models in parallel with that evidence collection.

The [botanical detail plan](docs/botanical-art-plan.md) records 40 deeper passes across the original 58 models, including Peacock Plant and Split-Leaf Philodendron, plus two new models. All 60 have editable Blender sources, animated GLBs and transparent previews. [PLANS.md](PLANS.md) records verification and remaining work.

Continue in `C:/Users/ASUS/Downloads/PeteyPlant`. Project Connect started on the verified GitHub `main` commit `a6a790a`. Check `git status --short -b` and GitHub `main` before carrying the current work forward. The original V4/V5 stash remains available as a reference.

## December 2 handoff

The [baseline GitHub workflow](https://github.com/loucasty-cell/PeteyPlant/actions/runs/46847350553) completed successfully at `990be64`. The post-reset Garden changes and the art audit have their own evidence in [PLANS.md](PLANS.md).

Use the [companion visual review](docs/connect/COMPANION_VISUAL_REVIEW.md) for the expression studies, the 60-portrait baseline and the rebuild queue. Open the [Fishbone study](assets/characters/fishbone-prayer-plant/source/fishbone-expression-study.blend) and compare its in-app portrait to the selected concept. Refine the crown and finish, then carry the same Blender-to-stage checks into Arrowhead Plant. Keep visual approval and physical-device measurements open until their evidence is collected.

The Garden orchid is reachable by real Tab navigation and survives save/reload. The wet-soil check has failure diagnostics; the earlier failure remains unexplained. The [milestone log](PLANS.md) records exact suites and the concurrent-run limitation.

Open the [Lucky Bamboo runtime master](assets/characters/lucky-bamboo-pilot/source/lucky-bamboo-runtime.blend) and compare the [375 px Garden capture](assets/characters/lucky-bamboo-pilot/review/lucky-bamboo-stage-rest-375.png) with the [pot face close-up](assets/characters/lucky-bamboo-pilot/review/lucky-bamboo-roots.png). The stage fixture injects the candidate into an isolated Garden. Physical-phone and owner review precede catalog registration. Run the consented two-pot comparison and obtain the independent Lens corpus before claiming those weekly outcomes.

## December 6 living companion follow-up

Read the [living companion review](docs/connect/LIVING_COMPANION_REVIEW.md) for the local Monstera worktree, reproducible route captures and design priorities. Review the slice on physical phones before extending it to the other species. Back up original Garden records before using the v4 milestone schema with them.

## December 8 Home follow-up

The [Home refinement entry](PLANS.md#december-78--companion-closeups-and-home-care-hierarchy) records the two zoom controls, automatic expressions, foliage movement and care UI on the combined local main checkout. Use the browser and asset checks in the [verification map](docs/connect/ENGINEERING_INTEGRITY.md#journey-and-release-verification) to repeat the review with a disposable Garden. The latest hosted baseline is [`816fb9f`](https://github.com/loucasty-cell/PeteyPlant/actions/runs/47736333031). Physical-phone measurements and a hosted run of the Home revision remain open.

The [saved companion and cloud cards entry](PLANS.md#december-8--saved-companion-and-home-cloud-cards) records the reproduced preview selection overwrite and Home's updated selection, recovery and zoom behavior. Verify the existing Home selection through profile visits, preview entry and exit, and incomplete reads before promotion.

## Blender assets

Read the [model index](assets/characters/README.md) before creating or replacing an asset. Each species folder has an editable Blender source and metadata. The spec points to the corresponding animated GLB and transparent WebP. Add new models to the same structure and index.

| Prior owner | Scope | Builder |
| --- | --- | --- |
| Integration Spec | V5 #01–18, tropical foliage, vines and compact plants | `tools/blender/expansion_foliage.py` |
| Integration Standards | V5 #19–35, prayer plants, ferns, palms and woody plants | `tools/blender/expansion_architecture.py` |
| Art V5 | V5 #36–50, sculptural plants, succulents and flowering plants | `tools/blender/expansion_bloom.py` |

The three batches finished editable geometry, six animation clips per new asset, transparent previews and alternate-angle renders. The teams checked botanical silhouettes and source geometry. The Ficus branch fix was previously verified and is in the original roster. Models share the base pot and face rig while species foliage, growth habit, accent colors and flower forms vary. Owner art review is pending.

The app uses the existing single live Three.js stage and lazy WebP thumbnails on the roster. The shared export runner can consolidate rigid foliage for runtime while preserving separate editable parts in the saved .blend. The upgrade kept an original GLB when compaction increased the byte count or primitive count. Keep an existing Garden species ID when recording an accepted-name synonym. For five new plants Garden stores identity only. Care, simulation and Lens qualification have separate evidence requirements.

## Verification commands

Run FastAPI from `backend` against a disposable SQLite database, for example on port 18148. Set `PETEY_BACKEND_URL=http://127.0.0.1:18148` for Vite preview or dev and `PETEY_BROWSER_CHANNEL=msedge` for local Edge. The default character journey covers 23 representatives. Set `PETEY_TEST_EXPANSION=1` for the full 60-model journey.

```text
python tools/blender/sync_expansion_registry.py
blender --disable-autoexec -b --factory-startup --python-exit-code 1 -P tools/blender/verify_characters.py
node frontend/verification/character-assets.mjs http://127.0.0.1:18148
node frontend/verification/characters.mjs http://127.0.0.1:15147
node frontend/verification/garden.mjs http://127.0.0.1:15147
node frontend/verification/plant-tools.mjs http://127.0.0.1:15147
node frontend/verification/audit-identity.mjs
node tools/slop-audit.mjs
```

Run `python -m pytest -q` in `backend` and `npm test`, `npm run build` and `npm run verify:contrast` in `frontend`.

Checkup now binds advice to the plant species and drainage as well as the care history. Garden automatically migrates SQLite v0–v2 to v3. Preserve a v2 database backup before deploying over existing data. A rollback to the earlier backend requires that backup because it rejects the newer schema.

## Yangon expansion

**December 1 handoff.** Open the [Lucky Bamboo source](assets/characters/lucky-bamboo-pilot/source/lucky-bamboo-pilot.blend) and compare its [render](assets/characters/lucky-bamboo-pilot/review/lucky-bamboo-anatomy.png) before retopology. Preserve both submerged root attachment levels, both leafy shoots and the clear waterline. Reduce the source mesh to the 3,000–10,000 drawn-triangle range for export, bake the 1K maps, and verify the GLB and phone-width Garden view before registration. The [model sequence and measurements](docs/connect/YANGON_BOTANICAL_EXPANSION.md#december-1-cane-study) cover the handover.

Use the [Yangon work packages in Project Connect](docs/connect/MASTER_PLAN.md#yangon-botanical-expansion) and the [botanical expansion gate](docs/connect/YANGON_BOTANICAL_EXPANSION.md). Confirm Garden identifiers before creating more Blender variants. Keep placement and botanical sourcing in the catalog, and keep unmeasured room conditions out of care decisions. The app stage is already React Three Fiber. Verify the candidate's released geometry, texture memory and named care poses in that stage before increasing the model count.

## Work still open

- Refine the remaining 20 original Blender models, starting with Peacock Plant and Split-Leaf Philodendron. Four additional exact companions would bring the art roster to 64. Start reference review with Spineless Yucca. [Remaining original roster](docs/botanical-art-plan.md#remaining-roster--20-detailed-passes)

- If a GLB is ever regenerated, rerun its budget, actual clip motion, idle seam, and browser stage checks before calling it integrated.
- Profile GPU frame time, responsiveness and energy on a physical phone. Edge emulation verifies renderer behavior and responsive layout.
- Build per-plant appearance persistence and reviewed cultivar variants. Keep owner-controlled appearance linked to the plant ID and care history. The V5 request was species art, and the wider 64-species roadmap is a separate milestone.

- Pot capacity and potting mix are optional owner inputs. Quantitative doses require held-out physical validation. Plant profiles offer a calendar file for a current future soil check. Native calendar import and household follow-through still need testing. Petey-managed reminders require delivery and revocation evidence.
- Obtain a rights-reviewed, independently grouped indoor photo corpus. Then run the real Lens training and untouched holdout protocol in `backend/LENS.md`, followed by the hardware and calibration gates. The tiny ONNX test verified export compatibility. Lens production photo matching remains disabled.
- Keep the live Google Weather provider check, production auth and account recovery, mobile packaging and owner visual review open until tested.

Review artifacts are under `C:/Users/ASUS/Documents/Codex/2026-11-23/help-me-set-up-data-plugin/outputs`. The latest folders are `connect-spider`, `connect-aloe`, `connect-snake`, `connect-architecture`, `connect-architecture-wave-2`, `connect-bloom` and `project-connect-foliage`. The staged follow-up contact sheet is `connect-candidate-contact-sheet.png`. See [PLANS.md](PLANS.md) for the working log.

## Verified in the handoff session

- All 58 saved .blends reopened and passed the Idle animation pose check in Blender 5.2.2. The three model teams also inspected alternate-angle renders and checked the new foliage meshes.
- The asset verifier matched all 58 GLBs to the Garden catalog and sampled all 350 animation clips with Three.js. All 58 meet the model and thumbnail budgets. Golden Barrel Cactus went from 152 to 14 GLB primitives. There is no physical phone benchmark.
- All 395 backend tests passed, including the Garden-only identities and offline Lens trainer fixture. The production build and 25 contrast checks passed. Edge passed the Garden journey, three expansion scenes plus eight flagships, and a targeted saved Begonia check after its petiole correction. Vite still reports two large chunks.

## Completed in Wave 0–4 pass (2026-11-26)

- **Audit & ratchet (`P-01`–`P-13` tracked in [slop.md](slop.md)):** Added [tools/slop-audit.mjs](tools/slop-audit.mjs) and [tools/slop-budget.json](tools/slop-budget.json).
- **Backend care & clock fixes:** Enabled verified guidance on all `31` verified species (`48` unverified remain safely in `details`), added `advice_status` + `PATCH /api/v1/garden/plants/{plant_id}`, clamped future `captured_at` clock skew with idempotent retry support in [backend/services/garden.py](backend/services/garden.py), and stamped `provenance = "synthetic"` on [backend/services/petey_muse_botanical_engine.py](backend/services/petey_muse_botanical_engine.py) rows.
- **Honest UI & structural split:** Removed the permissive preview `'ready'` fallback, gated `PeteyLens` camera/upload on backend availability, replaced `crypto.randomUUID()` / `AbortSignal.any()`, split [GardenApp.tsx](frontend/src/components/garden/GardenApp.tsx) into focused shell/view/hook modules and extracted [frontend/src/lib/weather/themes.ts](frontend/src/lib/weather/themes.ts), aligned `DEV_PREVIEW_SPECIES`, and fixed `CheckupDialog` + `PeteyLens` heading styling.
- **3D polish & showcase:** Rebuilt Monstera lateral veins in [tools/blender/build_monstera.py](tools/blender/build_monstera.py), added dual saucer+pot contact shadows + aligned rim lighting in [InteractivePlantStage.tsx](frontend/src/components/garden/InteractivePlantStage.tsx), tuned camera presets in [speciesAssetRegistry.ts](frontend/src/lib/three/speciesAssetRegistry.ts), regenerated all `8` captures in [docs/images](docs/images), and kept `docs/flight_readiness.json` (`NO-GO`) intact.
- **Open work remaining:** Real indoor-plant Lens dataset + held-out run (`backend/LENS.md`), physical mobile GPU/battery profiling, `64`-species expansion + cultivar variants, quantitative `mL` watering engine fields + background Web Push, live Google Weather quota verification, and owner visual art approval.

The November 30 checkpoint delivers 105 catalog identities, two updated original companions and an unpublished Fittonia pilot. Review the [measured pilot](docs/connect/YANGON_BOTANICAL_EXPANSION.md#november-30-build-checkpoint) in the real Garden fixture. Check the half-wilt overlap, visual identity and graphics memory on a physical phone before promotion. Next Yangon reference is the hydroponic Lucky Bamboo cane. Eight cultivar finishes and seven further builder families are still queued. [This week's priorities](docs/connect/MASTER_PLAN.md#current-build-week--november-30december-6-2026) also cover returning owners and Lens evidence intake.

## December 4 implementation handoff

The owner chose a paired household pilot and Lens intake from reviewed public originals and opted-in private contributions. The [owner protocol](docs/connect/OWNER_RESEARCH.md#december-46-household-pilot) includes the private event sheet. The [intake checkpoint](docs/connect/EVIDENCE_INTAKE.md#december-4-to-6-intake-checkpoint) includes the ledger fields and gaps across all eight species. Household outcomes and a real-photo head fit await consented sessions, an approved storage location and eligible images. An independent evaluator controls the final cohort and split.

At `bc3ef76`, hosted production Garden and Fittonia passed. The Lucky Bamboo reduced-motion face failed at 375 px with 2 dark expression pixels against 16 required. Use the retained failing frame from the next instrumented run to distinguish portrait framing, paint timing and the sampled region. Existing edits to the Lucky Bamboo and Spider Plant Blender masters and their backups belong to local work. [Hosted job](https://github.com/loucasty-cell/PeteyPlant/actions/runs/46934128954/job/143650969758)

## December 5 continuation

The hosted baseline [`c3204bc`](https://github.com/loucasty-cell/PeteyPlant/actions/runs/47274138068) passed. The weekend continuation is on `codex/petey-weekend-resume`. See [PLANS.md](PLANS.md) for local evidence. The Lucky Bamboo failure still lacks a reproduced failing frame of the intact asset. The refined Fishbone [candidate](docs/connect/COMPANION_VISUAL_REVIEW.md#fishbone-prayer-plant-expression-candidate) now uses the re-export with verified blade attachments and awaits owner review and physical phones.

The household pilot has zero completed sessions. The project owner supplies the consented cohort and assigns a facilitator. Lens intake still reports zero approved specimens for this run. The evaluator needs a private rights ledger, reviewed photos and reserved holdout sources. An offline load confirmed that the pinned backbone configuration is cached and its weights are missing. [Owner protocol](docs/connect/OWNER_RESEARCH.md#december-46-household-pilot) · [Lens intake counts](docs/connect/EVIDENCE_INTAKE.md#december-4-to-6-intake-checkpoint)

## December 7–13 continuation

The draft is on `codex/petey-dec07`, based on `e856865`, with reviewed software at `47d918f`. Use the [current work packages](tasks/plan.md#december-713--internal-full-stack-draft) and [verification log](PLANS.md#december-713--full-stack-draft-verification). Garden restores a saved profile on browser reconnect and rechecks the server when a save overlaps the reconnect read. Historical observations and conservative watering holds stay visible while dates and dated actions await a confirmed response. An open Checkup retains draft observations for review after reconnect. The local app-shell test preserves the frontend page and interrupts the Garden API read.

The private Lens leakage audit now includes validation alongside training when it checks holdout photos. Regenerate older train/test-only embedding inputs. Independent reviewer, storage, approved originals, reserved sources, pinned weights and qualifying target-hardware runs remain open. [Lens intake](docs/connect/EVIDENCE_INTAKE.md)

Fishbone is ready for draft art review after independent Blender, clip and browser checks. The candidate awaits owner approval and physical phones. The release checklist also needs consented household sessions, native calendar import, physical care validation, production authorization/recovery and hosted CI for the published draft revision. The [latest hosted baseline](https://github.com/loucasty-cell/PeteyPlant/actions/runs/47274138068) is still `c3204bc`.


## Reviewed draft for main

Use the [December 6 differential review](PETEYPLANT_DIFFERENTIAL_REVIEW_2026-12-06.md) for the reviewed code and test evidence. The Lens scorer now requires a fresh embedding export with audited provenance for the full snapshot. Follow the [intake runbook](docs/connect/EVIDENCE_INTAKE.md#lens-photos) to regenerate older inputs before qualification. [Hosted software checks](https://github.com/loucasty-cell/PeteyPlant/actions/workflows/project-connect.yml)

## Integration checkpoint

The reboot package integrates GitHub main through a998bb9. Keep the separate local Lab checkout at d82b87d and its unfinished automation edits intact. Its last recorded n8n batch passed four workflows, but measured forecasting returned awaiting_export. Verify live services, reviewed observations and the approval ledger before claiming measured results. The AI triage draft remains inactive. Reconcile that checkout with the reboot commit before future publication.
