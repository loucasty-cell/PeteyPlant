# Petey Plant implementation plan

## December reboot implementation contracts

Use the [current schedule](todo.md) and [release decision](../docs/connect/MASTER_PLAN.md#release-decision). Earlier weekly details below are historical.

### Codex and design

Pin [Unslop](https://github.com/heydamir/unslop/tree/896748a3220f50b16070b065941d9abba9e9b4f3) and [Unslop Anything](https://github.com/erkamyaman/unslop-anything/tree/cc7dc946858eeff01c68ec5ad34e06955a85c87b). Preserve CC BY 4.0 attribution, modifications and MIT notices. Review scripts before running. Validate each skill and test fresh-session discovery without global edit hooks. Follow [skill selection](../skills.md) and [design review](../docs/connect/ENGINEERING_INTEGRITY.md#design-review).

Budget roughly 75% of tasks for economical models (CSS, fixtures, CRUD and repetitive recipes), 20% for integration and 5% for advanced review such as Astra if available. Assign bounded file ownership, interfaces and a failure test. Run local checks first. After two unsuccessful fixes, send only relevant diffs, screenshots and failures for diagnosis. Keep architecture, privacy and final acceptance under senior review.

### TypeScript and care

Separate domain logic, React features, rendering, infrastructure and reusable UI as touched. Brand PlantId, SpeciesId, AssetId and AssessmentId through validated constructors. Decode API, storage, workflow and GLB JSON from unknown. Distinguish omitted PATCH keys from explicit null. Exhaustively map CheckupResult codes using satisfies Record and never. Preserve conditional guidance. Tag request states with pot ID and request identity. Reject stale responses and reuse submission IDs on retry.

Typecheck tests separately. Add noUncheckedIndexedAccess, exactOptionalPropertyTypes, noImplicitOverride, noPropertyAccessFromIndexSignature and noUncheckedSideEffectImports. Clear the frontend baseline of 186 additional diagnostics without blanket assertions. Begin with stage, character, API and care logic. Rebaseline the separate Lab snapshot (previously 1,318 diagnostics), ratchet new findings and clear touched storage, import and decision boundaries. Test malformed data, cross-ID misuse, delayed replies and schema drift.

### Art and Blender

Use the [existing studies](../assets/characters/review/expression-studies.webp) and [Fishbone targets](../assets/characters/review/fishbone-expression-targets.webp). Generate 60 individual boards, eight family boards and three masters for facial anatomy, materials and acting. Show four views, six expressions and mobile scale. Preserve botanical silhouettes, sculpted lids, brows, cheeks, asymmetric mouth and independent gaze.

Stage all candidates from protected masters under assets/characters/<asset-id>/source/. Target `python tools/blender/rebuild_companions.py --all --resume` after pilot approval. Hash inputs and toolchain, isolate jobs, retain failures and require explicit promotion. Verify named rig controls after GLB reimport. Test Idle, Notice, Curious, Concerned, Relieved and Celebrate with varied timing and foliage. Review 116px previews and Garden framing. Require ≤50,000 triangles, ≤2 MB GLB, ≤100 KB preview, ≥30 FPS and ≥4/5 art score. Index source, concept, runtime and tested status separately.

### Backend, Lab and automation

Use FastAPI ownership checks, revocable invite sessions, recovery, idempotent writes and migration rehearsals on SQLite copies. Reconcile the AI Studio export separately. Test 199/200/201-record imports and replay. Preserve original hashes, rights and durable receipts. Convert liters to mL explicitly. Separate observations, projections and synthetic fixtures. Group independent plants across splits, lock evaluation data and test abstention. Keep Lens manual and forecasts research-only until measured evidence passes review.

Extend CI for typechecks, build, contrast, interaction checks, pytest, contracts, migrations, Playwright, all authored assets and Lab fixtures. Reproduce the Monstera turn failure after settling and verify reset. Run expensive renders locally. Use n8n for verification summaries, design findings, approved Lab ingestion, read-only forecast status, beta health and manual readiness. Deduplicate events, bound retries, redact logs and test failures. Never auto-promote artwork, research or releases.

The decision this week is whether an owner can return to one pot and confidently choose to inspect or wait. [Four-week roadmap](../docs/connect/MASTER_PLAN.md) · [Execution checklist](todo.md)

## Pass one · What the owner needs

| Roadmap package | Existing capability | Work still worth doing |
| --- | --- | --- |
| PP-04/15/16 · Garden | Second-tab return, refresh retry and calendar export already have software journeys. | Prove the alternate orchid is reachable from a keyboard and investigate the wet-soil timeout. |
| PP-04/19/23 · Comprehension | The two-pot protocol and a disposable Garden exist. | Observe consenting owners alongside their usual routine. Count wrong-pot choices, unassisted inspect/wait decisions, and recommendations to water a known-wet pot. |
| PP-01/10 · Living companion | Fittonia has a stage fixture. Lucky Bamboo has an editable water-grown study. | Produce a bounded animated candidate with visible roots and a recognizable expression on the pot. Verify the exported result in the actual stage. |
| PP-05/07/18 · Evidence | Intake and split checks exist. | Obtain rights-reviewed photos, private ledger and independent holdout assignment. Physical pot measurements need a responsible collector, consent and versioned protocol. |

## Pass two · How the implementation could fool us

A locator can bypass tab order. A virtual clock can conceal a stale decision. A viewport cannot measure phone heat. A neutral pose, thumbnail or source mesh cannot establish a visible expression on the loaded GLB. Test those failure modes directly. Check identity after reload and after fallback. Keep real-household outcomes, ML qualification, and software fixtures separately identified.

Garden and art may proceed in parallel. Integration owns the common care-to-stage contract and the final checklist. Run focused negative controls before full suites. A new API, schema, ML training run or active catalog registration requires its own specific evidence. Use the [engineering rules](../rules.md) and [skills map](../skills.md) to assign the work.

## Weekly decision

A wrong-pot selection points to identity or navigation. Selecting the right pot and misreading “wait” points to care copy or hierarchy. A missed check after correctly interpreting the action supports investigating reminder delivery. Record observed counts and failures before selecting the follow-up. Keep recruitment and Lens collection open when their required human inputs are unavailable.

## Post-reset review

- PP-04/15/22 · A saved profile link must show its exact pot or an unavailable state. A completed save and a delayed read must resolve to the current server record. Exercise both in a nonempty Garden.
- PP-10/21/22 · Use the [companion visual review](../docs/connect/COMPANION_VISUAL_REVIEW.md) to prioritize candidate rebuilds. Compare five original concept picks, finish one reference model through Blender and the Garden stage, and carry the measured art and performance bar into the next batch.

## December 4 to 6 · Owner pilot and Lens experiment

The owner selected the existing household cohort and public originals plus opt-in photos, including additional photos they plan to provide.

1. Reproduce both Garden response orderings with captured FastAPI responses. Repair stale-state reconciliation, prove retry and withheld dated actions, then run the production Garden journey. Capture Lucky Bamboo’s failed frame in hosted Chromium before deciding whether geometry or sampling needs work.
2. Ask the owner to arrange the cohort and name a facilitator. Use the [paired owner protocol](../docs/connect/OWNER_RESEARCH.md#december-46-household-pilot) and record actual attempts, with an explicit zero-session result while recruitment is pending.
3. Use the [intake checkpoint](../docs/connect/EVIDENCE_INTAKE.md#december-4-to-6-intake-checkpoint) to assign a private reviewer, list gaps by species and reserve test sources. Run the offline leakage audit and one CPU head fit once the reviewed development data cover all eight species and validation unknowns. Freeze the exported artifact before evaluator calibration and testing.
4. Review one more Fishbone candidate in Blender and the Garden stage. Preserve the candidate’s separate status until art and physical-device gates have evidence.
5. Run the [verification matrix](../docs/connect/ENGINEERING_INTEGRITY.md#journey-and-release-verification). Record tested SHA, actual outcomes, open work and the next owner in the milestone log and handoff.

## December 7–13 · Internal full-stack draft

| Package | User outcome and acceptance evidence | Scope |
| --- | --- | --- |
| PP-04/15/16 · Garden | Reload a saved profile when its first API read fails. Restore the exact pot on browser reconnect. Keep cached care non-actionable after a disconnect until a fresh read succeeds. | Garden workspace hook and real API browser journey |
| PP-05/07 · Lens | Give the independent evaluator a leakage check against both training and validation. Reject incomplete input. Report which split owned the nearest match. | Private embedding command, leakage audit, existing Python fixtures |
| PP-01/10/21 · Companions | Recheck the exact Fishbone candidate, six clips and fallback at phone and desktop widths. Verify live registry and representative models. | Candidate files read-only, independent Blender and browser review |
| PP-20/22/24 · Draft readiness | Start both services, verify normal and failure paths, rehearse Garden migration and rollback using disposable data, and review the complete change. | Existing suites, disposable v2 backup and v3 upgrade, review and handoff |

Household outcomes, physical measurements, approved Lens photos and holdout assignment, and owner art and device evidence need their existing owners. Finish independent software evidence while those inputs are pending.

### Fishbone pilot visual direction

![Fishbone concept sheet with four angles and six expressions](../assets/characters/review/fishbone-reboot-concept.png)

Concept only. Compare gaze, lid closure and asymmetric brows at thumbnail size before approving the Blender sculpt. Keep the six expressions readable without relying on motion.
