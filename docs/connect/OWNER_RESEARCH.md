# At the pot with Petey

Research checkpoint for the four-week plan, 29 November 2026. The first audience to test is someone caring for several houseplants who has forgotten when they last checked one. The moment is arriving home, standing beside that pot with a phone, and deciding whether to fetch water. At work the same person can see a reminder but cannot feel the mix. The product hypothesis is that Petey earns a return visit by remembering the last observation and asking for the one check that matters now.

## What the evidence supports

| Owner problem | Evidence | Implication for Petey |
| --- | --- | --- |
| A date is easy to remember but cannot tell an owner how wet a pot is. | Maryland Extension recommends inspecting the mix and draining the saucer, with species exceptions. Owners in one public discussion describe logging previous watering dates and using reminders to prompt inspection. The discussion is a self-selected anecdotal sample. [Maryland Extension](https://www.extension.umd.edu/resource/watering-indoor-plants) · [Owner discussion](https://www.reddit.com/r/houseplants/comments/1qoad1w/remembering_to_water_my_plants/) | Garden already accepts observations and records care. Prioritize what happens when someone revisits yesterday's open tab or has walked away from the pot. Refresh the decision, preserve recorded history and allow uncertainty. [Care policy](../../backend/services/care_policy.py) |
| A yellow leaf on a newly moved plant can be alarming. | Maine Extension describes yellowing or leaf loss following an environmental move and identifies several causes of poor root development. Its local seasonal examples require interpretation for other climates. [Maine Extension](https://extension.umaine.edu/publications/2612e/) | In the Health pilot, ask the owner what they would inspect next and why. A confident disease label inferred from a leaf alone would be a failure. [Health journey](../../frontend/src/components/garden/PlantHealth.tsx) |
| Reminders and identification already have familiar alternatives. | Planta documents adjustable schedules and snoozing a task when soil is wet. PictureThis offers identification and a houseplant care guide. These pages describe their own products. Independent comparative accuracy and market share remain unknown. [Planta workflow](https://getplanta.com/discover/getstartedwithplanta) · [PictureThis](https://www.picturethisai.com/) | Test whether Petey makes it easier to explain a care decision for one named plant. The companion can help someone recognize the correct pot. Test that separately from Lens matching and check comprehension with motion disabled. [Verification map](ENGINEERING_INTEGRITY.md#journey-and-release-verification) |

## Four weeks of decisions

| When and owner | Question and trial | Acceptance or next decision |
| --- | --- | --- |
| Week 1 · Product and horticulture · PP-04/05/19 | Ask consenting owners to demonstrate their current routine beside a plant, then describe what they do with reminders received away from home. Note their usual method, whether they can inspect the mix and saucer, and where they hesitate. | Record attempted and completed tasks and reasons for abandonment. Use the observed sticking point to choose the next UI change. Recruit across differing light and drainage setups and record location context without collecting an address. |
| Week 2 · Garden and Lens · PP-07/09/10 | Use two similar pots, a confirmed nickname and a camera-unavailable scenario. Ask the owner to find the right plant, inspect its history and repeat after reload, including with reduced motion. | Check identity through the saved plant ID. Count wrong selections, unassisted completions and retries. Keep manual selection accessible. Qualify identification accuracy separately on the grouped holdout. |
| Week 3 · Garden and infrastructure · PP-15/16/17 | Leave an eligible care action on screen, let the observation expire, then return. Repeat with service loss and recovery. Ask owners to try the calendar import and check whether it leads to an inspection at the pot. | Garden obtains the current decision before offering evidence-dependent watering or export. Check whether owners successfully import the event, understand that it stays on the exported date and act on it. If testing Petey-managed delivery, record attempts, receipts, duplicates and revocation. |
| Week 4 · Independent QA and product · PP-18/19/21/23 | With consent, observe the same owners once with their usual method and once with Petey. Alternate order with comparable tasks. Ask for the action and their evidence before giving hints. Follow up at the next observed check. | Report participants, attempts, correct unaided decisions, time range, missing follow-ups and any advice to water a known wet pot. Investigate every unsafe instruction before expanding. Small samples inform design. Plant-health improvement requires longer, independently reviewed physical observation. |

## At-the-pot dry run

### Session record for the facilitator

Keep one private row per attempted task. Use a participant code and a fixture pot label. Record the first unprompted answer before offering help. Record an abandoned task as an attempt. If no one is enrolled, report zero sessions and leave outcome rates empty.

| Participant code | Routine or Petey | Assigned pot / selected pot | Available evidence | First stated action and reason | Unaided / assisted / abandoned | Seconds to decision | Wet pot advised watering? |
| --- | --- | --- | --- | --- | --- | --- | --- |

At weekly review, report counts with their denominators. Review every unsafe instruction against the recorded evidence and tested build. Store only aggregate findings in the repository. Use the [weekly decision criteria](../../tasks/plan.md#weekly-decision) to choose a follow-up.

Use two similar-looking pots with different names and a known wet pot. In a disposable Garden, save an earlier dry Checkup for the target plant, then log a newer watering event from a second tab. Give the participant or facilitator only the task prompt. “You’ve come back to this pot. Find it in Garden and tell me what you would do next and what you’re basing that on.” Repeat with the service unavailable. In the offline scenario, check whether they can tell what remains uncertain and find the recovery action. Keep physical watering out of the dry run.

For each attempt, record scenario, pot selected, expected and stated action, the evidence the participant cites, time to decision, and whether help was needed. Try exporting and opening the estimate in the participant’s usual calendar, with permission. Ask which date it will use and what they expect the event to tell them. A missed import, a wrong-pot choice, and misunderstanding an estimate call for different follow-up changes. In the household trial, collect only consented observations and use participant codes.

First priority is the decision shown when an owner returns. The current backend can establish it. The next field experiment is whether the one-time calendar event helps someone make it back to the pot, and whether stale dates or a missed prompt cause confusion. Quantitative doses require held-out physical measurements. Report dry runs separately from household sessions. This review recruited no households and collected no field outcomes. [Plan and dependencies](MASTER_PLAN.md) · [Current handoff](../../ANTIGRAVITY_HANDOFF.md)

## December 4–6 household pilot

The first cohort is the group the project owner already knows. The owner coordinates access and names the facilitator. Record invited, consented and completed counts before calculating any rates. Alternate routine-first and Petey-first across participants. Use comparable pots and keep the task wording the same. While waiting for participants, use the disposable Garden above for the facilitator dry run.

In the approved private store, keep one row for every attempted task. Record the first answer before hints. Use `yes`, `no` or `unobserved` for a later calendar follow-through. Record the app revision used in the session.

```csv
participant_code,build_sha,routine_order,routine,scenario,assigned_pot_code,selected_pot_code,expected_action,first_action,first_reason,completion,elapsed_seconds,known_wet,advised_watering,calendar_import,calendar_date_understood,calendar_followthrough
```

Ask separately for permission to contribute photos for model development or evaluation. Use the [Lens intake instructions](EVIDENCE_INTAKE.md#december-4-to-6-intake-checkpoint) when someone opts in. Keep contact details and permission records in the private store. Publish aggregate results and investigated incidents only.

Current field evidence collected in this implementation run is **zero sessions**. Outcome rates are pending enrolled sessions.
