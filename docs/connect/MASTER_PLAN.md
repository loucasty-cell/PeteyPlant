# Project Connect

## December reboot

13 December 2026 through 11 January 2027. One owner handles web, native delivery and signing. Keep builds internal until a single invited beta for 50–100 people. No new operating spend. Store publication is separate. Prepare for three contributors and benchmark 10,000 daily users separately before claiming capacity.

Follow the [daily checklist](../../tasks/todo.md), [implementation contracts](../../tasks/plan.md) and [design loop](ENGINEERING_INTEGRITY.md#design-review). Earlier PP milestones remain historical dependencies. Keep every gate open until a revision and evidence are logged.

### Release decision

- Confirm the selected pot survives navigation, failed requests and delayed responses. No wrong-pot writes or watering instructions inferred from missing evidence. Complete the design review and correct critical issues.
- Review all 71 reference boards, 60 upgraded faces and 45 procedural presentations. Require the Fishbone pilot before batch work. Measure throughput before committing to dates. Defer cosmetic customization and Lab experiments first.
- Require strict frontend checks, critical Lab contract tests, complete CI and real-device interaction evidence. Verify backup restoration, session revocation and rollback. Test 100 simulated concurrent users. Target API p50/p95/p99 of 150/500/1000 ms, LCP ≤2.5 s, interaction ≤200 ms, layout shift ≤0.1 and 99% beta availability.
- Demonstrate a signed Android APK and iOS installation. Use TestFlight only with signing access and required beta review. Label a Home Screen PWA explicitly if used. Confirm persistent hosting within budget. Hold distribution for unresolved blockers or missing owner approval.

Petey turns a plant owner's observations into one next action. The living companion depicts the confirmed plant and responds to supported care states. Camera evidence, botanical reference facts, owner observations, estimated values, and Plant Lab fixtures have different provenance.

The [engineering integrity plan](ENGINEERING_INTEGRITY.md) adds the EI and ML workstreams from the follow-up briefs. It maps them to the weekly milestones and records the software checks, authority boundaries and release dependencies.

## Where the project stands

- Garden has 60 exact authored companions, including new English Ivy and Venus Flytrap models. The original 58-model roster has 40 deeper botanical passes, including Areca Palm, Peacock Plant and Split-Leaf Philodendron. Fishbone Prayer Plant and Arrowhead Plant are next in the original roster. [Botanical art plan](../botanical-art-plan.md)
- Garden stores pot capacity, potting mix and confirmed Checkups. The rules hold watering on fresh wet mix or standing water evidence. Quantitative dosing awaits independent physical validation. See [the frontend handoff](../../FRONTEND_HANDOFF.md) and [care policy](../../backend/services/care_policy.py).
- Lens still requires an independent rights-reviewed indoor corpus, a frozen holdout and a qualifying artifact on representative hardware. The [Lens interface and bundle contract](../../backend/LENS.md), [pipeline](../../backend/lens_pipeline/README.md) and [release report](../FLIGHT_READINESS_REPORT.md) own those details.
- The first owner workflow to validate is returning to a specific pot, checking the mix or saucer and recording one observation. Garden refreshes care on tab return, reconnect and care expiry. A confirmed future estimate can be exported as a one-time calendar event. [Owner research and pilot design](OWNER_RESEARCH.md)

## Current build week · November 30–December 6, 2026

Use the [December 2 two-pass plan](../../tasks/plan.md) and its [weekly checklist](../../tasks/todo.md) to follow the four packages below through implementation, independent review and field evidence.

Carry Week 1 verification forward and start Week 2 work that has its inputs. The Garden return fix is pulled forward from Week 3 because it affects a journey owners can use now.

**December 1 update.** The Garden can now expose both Moth Orchid species from the initial picker. Peacock Plant and Split-Leaf Philodendron have passed the production-stage check. Fittonia has passed the mobile-width motion fixture. The [Lucky Bamboo anatomy study](../../assets/characters/lucky-bamboo-pilot/review/lucky-bamboo-anatomy.png) is ready for silhouette review. Next, simplify its geometry and test an exported asset in the same stage. Field sessions and independent Lens data collection remain open.

**Post-reset priorities.** PP-04/15/22 now verify an unavailable plant profile link and reconcile a Garden read that overlaps a save. PP-10/21 use the [companion visual scorecard](COMPANION_VISUAL_REVIEW.md) to rank the current roster and select rebuilds. Keep the saved species mapping, editable sources, phone-width rendering and owner review in the acceptance path.

| Order | Work package and owner | Build or decision | Acceptance evidence |
| --- | --- | --- | --- |
| 1 | PP-04/15/16 · Garden | Finish the returning-owner workflow. Refresh the saved decision, offer recovery after a failed read and export dated soil checks from current Garden data. | Browser test against disposable FastAPI/SQLite covers a second tab, a failed refresh, a successful retry and a downloaded inspection event. Existing Checkup, hold and care history checks still pass. |
| 2 | PP-04/19/23 · Product and horticulture | Use the larger Garden nicknames and care headlines in the at-the-pot study. With consent and participants available, watch owners find the right plant and decide whether to inspect or wait. Compare with their usual routine. | Record attempts, unassisted completions, wrong-pot selections, interpretation of the next action and any instruction to water a known-wet pot. Keep the automated two-pot journey separate from household sessions. [Owner research](OWNER_RESEARCH.md) |
| 3 | PP-01/10 · Integration and technical art | Use the Areca Palm pass as the next-batch reference. Review Peacock Plant and Split-Leaf Philodendron in the stage. Continue the Yangon pilot with Fittonia before expanding to Lucky Bamboo. Verify that a saved Garden plant and manually selected species resolve to the right companion. | Reference sheet, editable Blender source, close and rear views, budgeted animated GLB and the same identity on desktop and 375 px after reload. [Art plan](../botanical-art-plan.md) |
| 4 | PP-05/07/18 · Data, Lens and independent QA | Use the intake runbook and source-isolation check. Assign the private source ledger and holdout to an evaluator. Review the separate scale and container measurement protocol before recording any pot measurements. | Rights and lineage recorded per source, no specimen overlap across splits, and nominated holdout sources stay in test. Physical results require consented, versioned measurements. [Evidence intake](EVIDENCE_INTAKE.md) |

At the weekly review, compare completed owner tasks and failure reasons with the starting routine. Consider closed-app delivery if missed checks are the demonstrated barrier. Use the same evidence to choose between clearer plant selection, clearer care decisions and reminder delivery.

## Yangon botanical expansion

The Yangon work shares the existing Project Connect dependencies. The brief enumerates 20 plant entries and six cultivar families with eight named finishes. Keep both jewel Alocasias because their leaf relief and finish differ. The expansion can include cultivars, so its 20 entries are a count of Garden records.

| Week | Package | Work and gate |
| --- | --- | --- |
| 1 · Catalog and placement | PP-01–05 | Audit the live Garden picker and save keys. Keep prior records loadable. Classify outdoor/specialist plants and brighter orchid placements. Use local climate records for seasonal context and independent plant sources for anatomy and care. Verify exact IDs, synonyms, pet-toxicity provenance and which entries are identity-only through the live API. |
| 2 · Blender and living stage | PP-09–11 | Start with the common tier. Use Nerve Plant to verify the compact terrestrial template and a named wilt shape. Follow with the hydro cane, upright rosette, trailing vine, crawling rhizome, cactus, caudex and mounted epiphyte representatives. Require an editable scene, attached geometry, meter-scale rest pose, three-angle review, baked 1K PBR and a budget check on the shipped GLB. Queue cultivar finishes against the correct existing geometry. |
| 3 · Care presentation | PP-12–17 | Validate care mechanics separately from the catalog. Exercise real pot observations, monsoon airflow and slow dry-down, hot-window stress and AC drafts. When an authored asset supports it, send the existing confirmed presentation state to the stage. Record evidence before activating a dormancy state, changing substrate or dosing policy, or showing a new symptom. |
| 4 · Release | PP-18–24 | Test the saved identity, fallback, motion preference, cultivar isolation, and rapid plant switching on a phone. Record GPU/thermal measurements and recognized plant features. A desktop browser in a mobile viewport verifies layout and renderer behavior. Physical-device and local owner review are release dependencies. |

Use the [Yangon build notes](YANGON_BOTANICAL_EXPANSION.md) for the catalog and asset acceptance details. Start each of the four phases after its preceding gate passes.

## Dependency and gap register

| Work package | Status and dependency | Evidence required to close |
| --- | --- | --- |
| PP-01–06 · identity, botanical evidence and care inputs | Garden identity and observation flow are implemented. Cultivar mappings, reviewed root profiles, indoor estimates and nutrition policies remain open. | Reviewed field-level sources, supported/unsupported catalog matrix and safety cases using plant-bound observations. |
| PP-07–09 and PP-11 · Lens, dimensions, appearance and symptoms | Production matching remains gated. Manually set plant identity remains available. | Rights-reviewed grouped images, frozen holdout, uncertainty checks, representative device profile and a confirmed owner review step. |
| PP-10 · Blender masters and personalized plant | Species-specific material and anatomy passes in progress. Preserve the active registry, camera and animation fallback. | Every reviewed model has traceable references, editable source, runtime GLB, transparent preview, actual motion and stage evidence. Per-plant appearance persistence and reviewed cultivar variants are subsequent work. |
| PP-12–15 · health decisions, quantity, feedback and expressions | Existing triage and care hold logic provide the base. Plant-specific diagnosis, validated volume, learned dry-down and broader condition coverage remain open. | Distinguishing observations, consented longitudinal records and held-out physical trials. Explicit uncertainty and refusal cases must pass. |
| PP-16–17 · reminders and outcomes | In-app Care and owner-imported soil-check events are implemented. Petey-managed delivery and longitudinal outcomes remain open. | Measure calendar import and follow-through. For Petey-managed delivery, exercise the subscription lifecycle and idempotent delivery on supported devices. Track outcomes with a consenting sample. |
| PP-18 and PP-21 · physical trials and mobile release | Software fixtures and responsive browser runs exist. Both work packages await real devices or plants. | Consented measurements, repeated runs with versioned provenance, physical-device animation, responsiveness, power and thermal evidence. |
| PP-19–20 and PP-22–24 · trust and release | Existing provenance UI and automated verification provide a base. Account recovery, production authorization, accessibility review, household pilot and incident lifecycle remain open. | Environment-specific verification and independent review, followed by a consenting pilot with operational recovery evidence. |

## Art implementation plan for PP-10

1. **Scope the specimen.** Record phenotype or cultivar, leaf faces, organ relief, exposed structures and references. The botanical art matrix lists one scope per species. Each art workstream owns its IDs and writes candidate files outside the shipping directories.
2. **Refine the current master.** Preserve the pot and facial vocabulary, rig, species key and fallback. Color broad native markings with vertex pigment. Use supported PBR texture channels when the finish needs finer grain. Use geometry for joints, ribs, margins and exposed roots. Reject unsupported visual symptoms and generic surface overlays.
3. **Review the artifact.** Check source geometry, material or attribute presence, motion seams and deformation. Review front, side, rear, and the specific feature at close range. Validate export budgets and exercise the live Garden canvas at 375 px and desktop. Record what was actually reviewed per model.
4. **Integrate.** The primary integrator regenerates the expansion registry once after candidate acceptance. Each Blender master, GLB, thumbnail and spec goes into its existing indexed folder and asset path. See [the asset index](../../assets/characters/README.md) and [verification guide](../../tools/blender/README.md).
5. **Advance personalization only with evidence.** Establish an owner-reviewed per-plant appearance contract before applying camera estimates. Measured dimensions require calibrated inputs. If plant identity is uncertain, present candidates or manual selection. Keep exposed roots only where the specimen or growing setup supports them.

The [Antigravity handoff](../../ANTIGRAVITY_HANDOFF.md) tracks current verification and [PLANS.md](../../PLANS.md) records each integrated wave. The physical, Lens and production gates remain independent of the art pass.

## Four-week execution plan

Weeks describe dependency order and acceptance milestones. Work that needs plants, a rights-reviewed corpus, independent reviewers or physical devices stays open until that evidence is available. Owners below are workstream roles. The active handoff records actual assignments.

### Week 1 · Identity, evidence and measurements

| Package | Owner | Deliverable and acceptance evidence |
| --- | --- | --- |
| PP-01 | Integration | Reconcile stable Garden IDs, accepted taxa, synonyms and reviewed cultivar identities. Test saved-record compatibility, lookalikes and unsupported cultivars. |
| PP-02 | Horticulture | Profile the eight flagships first. Cite root architecture, natural habit, substrate, drainage, dry-down, light, environment, nutrition, pests and household safety at field level. |
| PP-03 | Biophysics | Define the indoor measurements needed for a microclimate estimate. Compare room readings with model estimates across placement and ventilation conditions before enabling personalized indoor estimates. |
| PP-04 | Integration | Verify ownership, timestamps, freshness, retries and safety-policy invariants. Label measured, observed, inferred, retrieved and synthetic inputs. Exercise wet, stale and unknown conditions through the real API. |
| PP-05 | Horticulture | Record author, reference, population, supported fact, limitations and review state. Require reviewed provenance before evidence feeds care policy. |
| PP-06 | Horticulture | Evaluate nutrition and household amendments for specific plant and growing contexts. Publish only qualified guidance with contraindications. Continue the review through Week 3. |

Start consent, rights review and the physical observation protocol in Week 1. Group images by specimen and source. Record plant identity, container and substrate, drainage, time, mass or other calibrated moisture measurement, recent care and indoor conditions. Preserve sampling and measurement uncertainty. Keep raw samples and private ownership data in the approved collection location.

### Week 2 · Lens and living botanical twins

| Package | Owner | Deliverable and acceptance evidence |
| --- | --- | --- |
| PP-07 | Lens | Compare image checks, local candidates and a frozen baseline. Freeze grouped data partitions before tuning. Report precision, coverage, unknown rejection, calibration and target hardware timing against the [Lens contract](../../backend/LENS.md). |
| PP-08 | Lens | Estimate dimensions only with verified scale input. Measure absolute errors and uncertainty by pose, camera and scale visibility on held-out plants. |
| PP-09 | Lens and Garden | Validate plant and pot segmentation and multi-view morphology. Let the owner review leaf geometry, visible pigments and pot appearance before persisting appearance to the confirmed owned plant. |
| PP-10 | Technical art | Refine the editable Blender masters and verify the app stage. Preserve export metadata, animation and fallbacks. Add appearance controls and reviewed cultivar variants after the core mapping. Use the [botanical art runbook](../botanical-art-plan.md). |
| PP-11 | Lens and plant health | Evaluate visible symptoms separately from identity. Audit healthy variegation, pest evidence, lesions, unsupported classes and lookalikes. Report label support, misses and abstentions. Continue through Week 3. |

Use calibrated, owner-confirmed input for personalized appearance. Model exposed roots only when the plant's species and growth context support them. Verify a saved plant loads the expected companion and remains associated after reload. The [flight readiness report](../FLIGHT_READINESS_REPORT.md) defines the current Lens qualification.

### Week 3 · Adaptive care, plant health and reminders

| Package | Owner | Deliverable and acceptance evidence |
| --- | --- | --- |
| PP-12 | Plant health | Compare plausible causes and ask for the next distinguishing observation. Review overlapping symptoms and escalation against independently examined examples. |
| PP-13 | Biophysics | Validate a root-zone water balance against physical measurements. Keep deterministic holds. Enable quantitative doses only for input combinations that pass independent validation and uncertainty criteria. |
| PP-14 | Biophysics | Estimate dry-down from measured history with an explicit uncertainty interval. Evaluate drift, repotting and delayed observations. Keep experimental controllers in Plant Lab pending safety and holdout evidence. |
| PP-15 | Garden experience | Connect the proposed 30 or more meaningful conditions to one prioritized action and supported companion expression. Test concurrent observations, expiry, reduced motion and unavailable data. |
| PP-16 | Product and infrastructure | Test the one-time calendar handoff in owner routines. Use observed missed checks to scope background delivery. Verify registration, deduplication, receipts while Garden is closed and revocation before calling Petey-managed delivery complete. |
| PP-17 | Product | Link care actions to later observations and record timestamps and uncertainty. Verify notification, Checkup, idempotent care event and follow-up outcome across reload. Continue through Week 4. |

Exercise the observation-to-action-to-outcome loop with deterministic software fixtures and with a consented physical cohort. Keep Plant Lab experiments and durable owner care events separate.

### Week 4 · Trust, device testing and release

| Package | Owner | Deliverable and acceptance evidence |
| --- | --- | --- |
| PP-18 | Independent QA | Compare predictions with held-out physical measurements. Report grouped samples, uncertainty, adverse outcomes and missing data. Collection starts in Week 1. |
| PP-19 | Product and horticulture | Test owners' understanding of what was observed, what is uncertain and what to do next in Garden, Health and Lens. Include unavailable and manual paths. |
| PP-20 | Infrastructure | Verify production authorization and isolation, privacy and photo handling, retention, account recovery, deployment and rollback. |
| PP-21 | Mobile and QA | Profile physical-device GPU frame time, responsiveness, heat and power under normal stage use. Verify keyboard, screen-reader, offline and reduced-motion paths separately. |
| PP-22 | Integration and independent QA | Review the spec, actual behavior and evidence independently. Require the appropriate suite and a scoped handoff before promotion. Runs throughout. |
| PP-23 | Product | Run a consenting household pilot and independent horticultural review. Record usefulness, trust, care actions, longitudinal outcomes and adverse events. |
| PP-24 | QA and infrastructure | Track incidents by affected version, severity, evidence, remediation and regression verification. Rehearse recovery for a representative Garden or Lens failure. |

### Release evidence and weekly handoff

For each package record the problem, source evidence, owner, dependencies, affected files, implementation choice, risks, acceptance criteria, commands and measured results. Use `NOT_STARTED`, `IN_PROGRESS`, `IMPLEMENTED`, `VERIFIED`, `BLOCKED` and `REJECTED` as explicit states. Assign one integration owner per shared contract. Record the reviewed build, data and artifact versions in the final readiness report.

The art gate checks saved Blender source, GLB budgets and actual clips, desktop and 375 px rendering, fallback recovery and a saved Garden identity. The Garden software gate runs real save, reload and Checkup over an isolated database. The independent Lens, physical care, production and owner art reviews have their own completion evidence.
