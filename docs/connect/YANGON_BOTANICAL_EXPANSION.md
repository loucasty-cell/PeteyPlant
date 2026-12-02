# Yangon botanical expansion

Petey's Yangon expansion helps an owner choose the right plant for a desk, an air-conditioned room, a bright window or a sheltered balcony. The catalog describes growth habit and placement. The living companion shows the confirmed identity. An individual pot's observation and care history stay with that pot.

## Catalog and evidence

- Keep Garden save keys stable. Search by accepted names, older names and common names. Group the two moth orchids for discovery while preserving their accepted taxa and existing records. Keep specialist plants findable when their owners search for them and disclose their placement before selection.
- Use a family or trade name as a browsing label where useful. Preserve botanically different entries, including *Macodes petola* and *Ludisia discolor*. Record named cultivar finishes under their demonstrated base identity. The brief has six families and eight named finishes, with two each for Pothos and Rubber Plant.
- Treat “common”, “uncommon” and “rare” as brief-supplied browsing tiers pending Yangon nursery or owner evidence. Treat PPFD, humidity, watering intervals and the substrate percentages in the brief as proposals pending horticultural and local-room review.
- Yangon station records give outdoor seasonal context. Use measured room humidity, air movement, temperature and light where care depends on them. An air-conditioned room, a shaded hall and a bright balcony can behave differently in the same building. [Japan Meteorological Agency Yangon station normals](https://ds.data.jma.go.jp/gmd/tcc/tcc/products/climate/climatview/graph_mkhtml_nrm.php?e=7&k=0&m=9&n=48097&r=1&s=1&y=2026)
- Verify accepted names separately from placement. Kew lists both moth orchids as accepted, and recognizes *Monstera siltepecana* as a distinctive species. [Kew · P. amabilis](https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:650501-1), [Kew · P. aphrodite](https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:650507-1), [Kew · M. siltepecana](https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:163959-2/general-information)

## Asset sequence

| Builder family | Reference specimen to review first | Trait that has to read in the app |
| --- | --- | --- |
| Compact terrestrial | Nerve Plant (Fittonia) | Pink vein network, curved leaf blades and a droop that stays attached at the soil line. [NC State Extension](https://plants.ces.ncsu.edu/plants/fittonia-albivenis/) |
| Cane | Lucky Bamboo | Segmented canes, root growth at submerged nodes and foliage above the waterline. |
| Upright rosette | Caladium, followed by both jewel Alocasias | Arrowhead leaf insertion and tuber-based growth in Caladium. Compare the dark velvety Black Velvet with the quilted Silver Dragon under the same light. |
| Climbing and trailing | Pink Princess, Micans and Sweetheart Hoya | Internodes, climbing or trailing habit, plus material differences between waxy and velvety leaves. |
| Crawling rhizome | Philodendron gloriosum | Horizontal supported rhizome, upright petioles and cordate foliage. |
| Ribbed cactus | Super Kabuto and variegated Gymnocalycium | Rib depth and areole placement. Build white flecks, spines and growth form to the individual specimen. |
| Caudex twiner | Stephania | Corky caudex, stable visible base and separately toggled vine foliage. |
| Mounted epiphyte | Staghorn Fern | Mount, shield fronds and forked fertile fronds, visually attached at the crown. |

Apply the existing [art plan](../botanical-art-plan.md) to the original roster in parallel when independent of the Yangon pipeline. Use the smallest shared generator supported by reference assets. Keep an editable Blender file, build inputs and source record, quality measurements, and the runtime asset paired by stable model key.

## Asset and runtime handoff

1. Review silhouette before materials. Record the approved specimen and growing setup, joints, roots, leaf orientation and any animation requirement. Inspect front, 45-degree and top PNGs at 512 × 512 and a close view of the species-defining feature.
2. Export an embedded GLB with UV0, visible normals, 1024 × 1024 base color, tangent-space OpenGL normal and packed ORM. Use a shared atlas when it preserves visible detail. Gates are 3,000–10,000 drawn triangles, up to five primitives and less than 2.5 MB. Report over 1.5 MB. Blender source QA additionally checks the 0.12–1.10 m height, base at ground ±5 mm, mesh integrity and attachment during animation.
3. Run python tools/blender_plants/validate_glb.py <path-to-candidate.glb> with --morph wilt_droop or --sheen for assets that require them. Report the texture encoding and optimizer actually used. WebP is the optional KTX2 fallback. Profile the trade between compressed transfer size and decoded GPU memory on a physical phone.
4. Keep one live Garden Canvas. The existing stage has ACES, sRGB output, a PMREM studio environment, demand rendering when resting and disposal when the last model lease ends. Qualify texture decode and identity switching before extending the cache. Keep cultivar material changes on their instance and share the underlying geometry. Named wilt shapes follow the existing care posture. Dormancy and chlorosis need qualified upstream states and readable text as well as motion.
5. Run the Garden saved-plant and character journeys after promoting a model. Add a 375 px capture under ordinary and reduced motion. Evaluate the appearance under both directional light and the environment. Record a physical phone run, evidence of source reopen, geometry/UV checks, and actual validation numbers in the milestone log before calling the pipeline released.

## November 30 build checkpoint

Garden returns 105 identity records. The 84 existing records retain their keys, the brief contributes 20 entries, and the separate Ludisia jewel orchid adds one. Both moth orchid identities remain available through grouped discovery and search. Thirty-one records have verified watering guidance. The new locality tiers and planned cultivar finishes do not confer a watering policy or camera recognition capability.

The [Fittonia pilot](../../assets/characters/fittonia-pilot/spec.json) has nine stems and 27 blades. Its source includes original albedo and tangent-normal art with Cycles-baked occlusion. Blender 5.2.2 exported three embedded 1K WebPs, 9,152 triangles and two drawn primitives in 835,652 bytes. The 0.151 m plant rests at ground level. A zero default morph weight preserves the healthy pose on load. [Rest](../../assets/characters/fittonia-pilot/review/fittonia-iso_45.png) · [Wilt](../../assets/characters/fittonia-pilot/review/fittonia-wilt.png) · [Leaf veins](../../assets/characters/fittonia-pilot/review/fittonia-veins.png)

Blender source and GLB reimport checks covered six clips, a closed idle loop, mesh seams, UVs and root attachment. A pair of leaf triangles approached within 39 μm at half wilt. Inspect that overlap on a physical device during movement. The browser fixture supplies the unreleased asset and saved conditions to the production stage component. The default Garden registry still has 60 authored companions.

Rebuild from the repository root with Blender 5.2 on PATH.

```sh
blender -b --factory-startup --python-exit-code 1 -P tools/blender_plants/build_fittonia.py -- --package assets/characters/fittonia-pilot --renders assets/characters/fittonia-pilot/review
python tools/blender_plants/validate_glb.py assets/characters/fittonia-pilot/runtime/fittonia-pilot.glb --morph wilt_droop
```

Start Vite dev and run the browser fixture from the root. Supply the final optional directory to retain screenshots.

```sh
node frontend/verification/yangon-companion.mjs http://127.0.0.1:3000 assets/characters/fittonia-pilot/runtime/fittonia-pilot.glb
```

## December 1 cane study

The [runtime master](../../assets/characters/lucky-bamboo-pilot/source/lucky-bamboo-runtime.blend) now carries the original hydro study into an animated candidate with a decorated vessel. The [asset spec](../../assets/characters/lucky-bamboo-pilot/spec.json) records the exported geometry, textures and animation checks. Owner art review and physical-phone evidence remain open.

The [Lucky Bamboo source](../../assets/characters/lucky-bamboo-pilot/source/lucky-bamboo-pilot.blend) measures 0.380 m tall. Ten primary roots and 20 rootlets grow from the two submerged attachment levels. Two shoots carry 14 blades above the 0.073 m waterline. Reopening the scene in Blender verified 46 intersecting joins. The 16,084 specimen triangles exceed the runtime budget. Review the [render](../../assets/characters/lucky-bamboo-pilot/review/lucky-bamboo-anatomy.png), simplify, texture and animate before exporting for Garden.

Recheck the saved source with Blender 5.2 from the repository root.

```sh
blender -b assets/characters/lucky-bamboo-pilot/source/lucky-bamboo-pilot.blend --python-exit-code 1 -P tools/blender_plants/build_lucky_bamboo.py -- --verify
```
