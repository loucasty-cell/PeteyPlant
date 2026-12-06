# Petey Plant living companion review

December 6, 2026 · Based on `8d759ba`

The review uses a local production frontend, FastAPI and a disposable SQLite Garden. Window Monstera, Kitchen Pothos and Milo are fixture plants. The camera result screenshots use Playwright's fake device and a stubbed future model. Plant Lab uses synthetic data. Capture at 1440 × 960 and 375 × 844, and open each image at its native resolution for layout review.

## Route and upgrade map

| Surface | Evidence | Upgrade worth doing next |
| --- | --- | --- |
| Home, saved pot | Before/after Monstera, evening room, lamp on, rotation, 2D fallback | Fit more than one pot into the shelf only after individual pot selection and the single canvas remain reliable on a phone. Add morning/evening cues using local time, with weather readings confined to the outdoor window. |
| Empty Home and Add Plant | Empty state, picker, nickname and drainage | Organize the large picker around recent searches and exact botanical identities. Keep unknown species available. Give the two steps a shared focus target and a clear resume label. |
| My Garden | List with two real fixture records | Make the whole card easier to scan and use consistent compartments for nickname, next action and last checked. Group by a confirmed room assignment once rooms are stored. |
| Checkup and receipt | Wet selection, hold decision, saved receipt | Keep the same bottom action position between questions, result and receipt. A small acknowledgement can reward reporting the observation. The backend still chooses the action. |
| Plant profile and Journal | Saved profile, missing link, history, new-leaf confirmation and entry after reload | Build a dated passport from existing fields and milestones. Add opt-in private photo history once storage and authorization are in place. |
| Lens | Local capability gate, fixture confirmation, manual recovery | Lead with manual search when matching is unavailable. Add shutter feedback only to real capture and keep abstention action-oriented. Real-photo accuracy needs an independent corpus. |
| Care & Alerts | Alert center and captured mobile journey | Bring the first eligible action to the top and fold collection-level counts into the header. Keep the watering cart gated by the existing decisions. |
| More and Plant Health | Settings, condition check, real triage response | Group settings by display, privacy and reminders. Use reusable focus and feedback patterns for popovers, screens and modals. |
| Plant Lab | Explicit synthetic label, microclimate Check-In and simulated irrigation lock | Keep experiments visually distinct from the real Garden. Datasets, Care Trials and Model Runs need real domain workflows before they become destinations. |

## Implemented Monstera slice

The saved Monstera uses the existing 3D stage with an illustrated window, curtain, wooden shelf and switchable lamp. The plant uses authored clips, soft fades between actions, alternating leaf motion and damped gaze. Shifting the pointer updates the decorative window via CSS properties. Evening slows the procedural leaf layer. A tap or the keyboard greeting control calls the existing companion gesture. Buttons and the existing drag control turn the pot. The 2D preference preserves the illustration and access to records.

The window opens existing weather settings. The Check plant action opens the real soil Checkup. Journal opens the paired plant's profile and focuses its history. A successful Checkup receipt triggers a neutral acknowledgement when the user returns to the same Monstera, including records that report standing water with soil still unchecked. The history section records new leaves only after explicit owner confirmation, with independent, private SQLite storage and idempotent retries. The recorded leaf stays visible after correcting the species. This milestone adds no care event and changes no watering decision.

Take two ideas from Duolingo's design process: aim character motion at moments that matter, and use a clear next step to make return visits easier. For Petey, the meaningful event is a confirmed observation. [Character feedback](https://blog.duolingo.com/building-character/) · [Clear progression](https://blog.duolingo.com/new-duolingo-home-screen-design/)

## Next build order

1. Review the flagship with owners and on physical phones. The current Monstera GLB uses 46,162 triangles and transfers 1.30 MB. Measure frame pacing, sustained GPU memory, thermal behavior and input latency before widening the art rollout.
2. Extend tested behavior to species whose editable assets have the right hinges and expression controls. Broader blending, pinch inspection and return recognition need their own tests.
3. Add private photo and room records, then a more complete Passport. Store account-linked ownership and sync only once recovery, revocation and backups have acceptance tests.
4. Keep camera qualification, notifications and the synthetic Lab on their existing gates.

## Reproduce

Run FastAPI against a disposable `PETEY_GARDEN_DB` and serve a Vite production build with `PETEY_BACKEND_URL` pointing to it. Use a Playwright Chromium channel or `PETEY_BROWSER_CHANNEL=msedge`.

```text
node frontend/verification/route-gallery.mjs http://127.0.0.1:15164 <screenshot-directory>
node frontend/verification/living-companion.mjs http://127.0.0.1:15164 <screenshot-directory>
node frontend/verification/garden.mjs http://127.0.0.1:15164 <screenshot-directory>
node frontend/verification/plant-tools.mjs http://127.0.0.1:15164 <screenshot-directory>
```

Schema v4 adds `garden_milestones`. Take a backup before using this branch with original records. Use a v3 backup for a rollback to the previous release.
