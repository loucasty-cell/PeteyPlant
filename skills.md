# Choosing a skill for Petey Plant

Use the local petey-design-engineering plugin when available. Select unslop for composition, unslop-anything for scanning and interaction preservation, and nonaislop for copy. Pair petey-design-review with ideation, petey-frontend-engineering with React edits, petey-ux-testing with changed journeys, petey-companion-review with GLB review and petey-release-review with release decisions. Load only relevant guidance. If unavailable, perform the [same checks manually](docs/connect/ENGINEERING_INTEGRITY.md#design-review) and record missing automation.

Start with the owner journey and its acceptance evidence in the [verification map](docs/connect/ENGINEERING_INTEGRITY.md). Use the smallest set of skills that can deliver and review that result.

| Work | Skills and tools | Return to integration |
| --- | --- | --- |
| Plan a weekly slice | Superpowers using-superpowers and planning-and-task-breakdown | Roadmap package, dependency, owner, expected failure and runnable acceptance check. |
| Resume or hand off work | Context engineering, agent memory systems and Matt Pocock writing-for-agents | Keep the entry point brief. Put durable lessons in project memory, dated evidence in the milestone log, and private owner records in the approved collection system. |
| Review React and care interactions | Taste Skill and UI/UX Pro Max with the existing browser journeys | Real keyboard path, screenshots at relevant sizes and failure recovery. Verify the owner's primary action first. |
| Author a companion | Blender sculpting, rendering, texturing and export. Three.js scene setup, glTF loading and materials/lighting for the existing React Three Fiber stage. | Use the [art scorecard](docs/connect/COMPANION_VISUAL_REVIEW.md). Compare original concepts and score the actual model at phone width. Share the editable scene, measured GLB, views and Garden-stage capture. |
| Review full-stack changes | Matt Pocock code-review and Ponytail review | Two independent answers: does the owner get the requested behavior, and does the implementation follow the project's contracts? Include failing evidence and retest details. |
| Diagnose a timing or integration bug | Superpowers systematic-debugging with FastAPI, SQLite and Playwright | Reproduction, observed timestamps, request and rendered decision, failure location and the smallest proven fix. |
| Evaluate Lens or care evidence | Data quality and reproducible ML skills with the repository intake runbook | Rights, provenance, split isolation and an independent evaluator. Keep raw household data private. |
| Investigate a shipped artifact or runtime behavior that source cannot establish | Reverse Engineer Anything, app browser or Blender, chosen for the target evidence | Record artifact identity, runtime, observation, inference and coverage gaps. Use the existing source and tests for ordinary code inspection. |

The [weekly checklist](tasks/todo.md) names the active packages. Record actual commands and coverage in the milestone log so another contributor can repeat the check on their own machine.
