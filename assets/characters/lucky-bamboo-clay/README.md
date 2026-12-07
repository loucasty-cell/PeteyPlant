# Soil-grown Lucky Bamboo candidate

The segmented cane and animated shoots of *Dracaena sanderiana* rise through visible brown potting mix with pale mineral grains. The celadon pot has a cream rim, a peach base, round eyes with catchlights, coral cheeks and an open smile. This is a separate draft companion for the soil-grown form documented by [Clemson Extension](https://hgic.clemson.edu/how-to-grow-and-care-for-lucky-bamboo-dracaena-sanderiana/) and [NC State Extension](https://plants.ces.ncsu.edu/plants/dracaena-sanderiana/).

- [Editable Blender source](source/lucky-bamboo-clay.blend)
- [Garden runtime GLB](runtime/lucky-bamboo-clay.glb)
- [Transparent 2D preview](runtime/lucky-bamboo-clay-preview.webp)
- [Phone-width Garden stage](review/stage-375.png) and [2D fallback](review/fallback-375.png)

Blender 5.2.2 exported 6,232 triangles, three draw primitives, a 390,044-byte GLB and a 9,326-byte preview. The existing six clips and neutral `wilt_droop` carry over. The original [water-grown pilot](../lucky-bamboo-pilot/spec.json) remains a separate candidate.

## Reproduce

From the repository root, run Blender with the existing pilot and a fresh output directory. From `frontend`, run the second command against Vite dev.

```text
blender --disable-autoexec -b --factory-startup --python-exit-code 1 -P tools/blender_plants/build_lucky_bamboo_clay.py -- --pilot assets/characters/lucky-bamboo-pilot --output <output-directory>
node verification/lucky-bamboo-companion.mjs http://127.0.0.1:3000 ../assets/characters/lucky-bamboo-clay/runtime/lucky-bamboo-clay.glb <capture-folder>
```

The Garden fixture draws the candidate on desktop and at 375 px. It checks the eyes, smile, glaze, visible soil, reduced motion, wilt and wet-hold poses, switching, reload and the transparent 2D fallback. Owner and physical-phone review remain open before adding the variant to the published model registry.
