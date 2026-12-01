# Blender botanical detail plan

The 60 animated companions keep their expressive pots. The plant above each pot should read as the named specimen with the face and label hidden. The live stage, a 116 px roster portrait, and a Blender close-up need different levels of detail. Build for the first two and use the close-up to catch weak construction, poor material separation and disconnected parts.

## Reference pass

For each species record the Garden ID, accepted name and any depicted cultivar or juvenile form. Collect an indoor whole-plant image, an upper and lower leaf view, and a stem or crown close-up. Add a root image only when exposed roots or rhizomes are part of the intended presentation. Record the source URL, photographer, rights, accession or observation ID if supplied, and what the image actually shows. Keep two independent references for the distinguishing traits where practical. Mark uncertain traits for review. Use images for observation. Reuse photo pixels only when rights permit and attribution can ship with the asset.

Start from these documented examples. The roster matrix below is an art brief derived from current model specs and proposed improvements. Rows still need their own reference packets and art review.

- Swiss Cheese Vine needs climbing nodes, aerial roots and enclosed leaf holes. The nearby Mini Monstera brief uses margin splits. Compare the outlines before copying a foliage builder. [NC State Extension, Monstera adansonii](https://plants.ces.ncsu.edu/plants/monstera-adansonii/)
- Large Monstera needs both interior openings and outer splits on selected mature leaves. Leave room for a juvenile leaf with fewer openings. [NC State Extension, Monstera deliciosa](https://plants.ces.ncsu.edu/plants/monstera-deliciosa/)
- Begonia's silver markings sit on a green face with a reddish underside. Use a separate pigment mask where leaf geometry already supplies the relief. [NC State Extension, cane begonias](https://plants.ces.ncsu.edu/plants/begonia-cane-types/common-name/polka-dot-begonia/)
- Maidenhair's dark stalks and lobed segments, Rabbit's Foot Fern's visible rhizomes, and an orchid's aerial roots call for three distinct treatments at the soil line. [RHS, Maidenhair Fern](https://www.rhs.org.uk/plants/20650/adiantum-raddianum/details) · [NC State Extension, Rabbit's Foot Fern](https://plants.ces.ncsu.edu/plants/davallia-fejeensis/common-name/rabbits-foot-fern/) · [UC Botanical Garden, epiphytes](https://botanicalgarden.berkeley.edu/learn/garden-stories/natures-savings-and-loan-how-epiphytes-survive-without-soil/)
- Make Thanksgiving Cactus pads and Bunny Ears areoles from their own references. They're stem structures with different arrangements. [NC State Extension, Schlumbergera truncata](https://plants.ces.ncsu.edu/plants/schlumbergera-truncata/) · [NC State Extension, Opuntia microdasys](https://plants.ces.ncsu.edu/plants/opuntia-microdasys/)

## What to model, paint and bake

| Approach | Where it works | Trade-off |
| --- | --- | --- |
| Geometry for every detail | Silhouette, holes, thick leaf edges, visible joints, stems, roots, spines and flowers | Expensive for fine surface relief and repeated clusters |
| Texture for every detail | Color variation, spots, bands and fine surface grain | Silhouettes, seams and branch connections stay visibly flat in orbit |
| Geometry plus baked surfaces | Reserve geometry for outline and joins, then bake lower-relief details onto an animated mesh | Requires matched UVs, normals and a browser comparison. Recommended for Petey |

1. Block the growth habit at stage scale. Mark attachment points from stem to petiole to blade and from crown or trunk into the soil. Use shared spline coordinates for mating parts and start each root or rhizome from a plausible anatomical origin. Check contact in a side view and through the existing Idle and reaction clips. Keep underground roots in an optional Blender reference collection when useful for art. Show exposed roots only where the reference or growing setup supports them.
2. Build leaf side profiles before painting. Set leaf thickness, taper, base, tip, margin, curl and vein direction. Give upper and lower faces distinct editable surfaces where their color, grain or gloss differs. Modulate color with leaf position, age and reference patterns. Keep damage and care status out of the healthy texture set. If Petey later depicts stress, tie it to an explicit observation or simulated state and keep it separate from leaf identity.
3. Use Blender's material layers for base pigment, midrib and secondary veins, fine bump, and cuticle or farina roughness. Build alignment masks along the blade axis and use local coordinates so the detail follows animation. Give ceramic separate glaze, rough lip and unglazed foot. Add restrained substrate chips near the soil surface with stable placement. Avoid applying a default gloss or noise scale across families. Research on leaf reflectance supports judging surface structure and gloss separately from pigment. [Peters and Noble, Plant Methods](https://pmc.ncbi.nlm.nih.gov/articles/PMC10024457/)
4. Keep vertex colors for broad low-cost bands and use UV-mapped base color, tangent-space normal and roughness only where close shots justify them. Start with 512 px maps and try 1024 px on hero leaves if a side-by-side capture shows a benefit. Export base color as sRGB and normal, roughness and occlusion as linear data. Use glTF's OpenGL tangent normals and packed occlusion, roughness and metalness channels where the material needs them. Use consistent triangulation on the baked mesh and compare the same camera angle in Blender and Three.js. [Blender glTF exporter](https://docs.blender.org/manual/en/5.2/addons/scene_gltf2.html) · [Khronos glTF specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)
5. Save the editable `.blend` in its current species folder with authored materials, reference notes and packed textures. Export a candidate GLB and preview outside the shipping directory. Review front, three-quarter, side, back and macro crops under neutral light, then inspect the actual app lighting. Compare size and primitives against the current export. Update the model index, spec and runtime registry together when the candidate passes.

## Roster matrix

Each row is keyed by the editable asset ID. Where the column names a root or branch to investigate, promote it to a modeled detail after the reference packet supports it. For contained pots the default is a grounded crown at the soil line.

### Aroids and foliage vines

| Asset | Leaf form and finish | Stem, root or branch check |
| --- | --- | --- |
| `monstera` | Unequal cuts and enclosed holes by age, curved secondary veins, satin mature blades | Petiole sheath and elbow, root at climbing node, crown enters soil |
| `swiss-cheese-vine` | Narrow irregular fenestrations, midrib and swept secondary veins | Thin segmented climbing stem with separate aerial-root origins |
| `mini-monstera` | Multiple splits open to the margin, alternating mature and juvenile silhouettes | Split leaves alternate along a climbing stem with real nodes |
| `silver-monstera` | Juvenile narrow leaf with silvery field interrupted by dark reticulation | Attach petioles and root initials at climbing nodes |
| `split-leaf-philodendron` | Deep lobes with different lengths and a glossy upper face | Group long petioles on a compact self-heading base |
| `heartleaf-philodendron` | Satin hearts, unequal outline and soft new growth | Node bends, younger leaf sheaths, restrained aerial roots |
| `pothos` | Variegation changes from leaf to leaf with irregular gold sectors | Nodes and petiole collars on trailing stems, discreet aerial roots |
| `satin-pothos` | Matte dark hearts with irregular silvery patches | Thin trailing internodes, alternate petioles and a few node roots |
| `arrowhead-plant` | Juvenile sagittate blades, open basal lobes and soft central contrast | Different heights on connected petioles |
| `green-velvet-alocasia` | Velvet upper face with pale veins and deep arrow-shaped lobes | Upright petioles from a common basal cluster |
| `dieffenbachia` | Broad leaf with asymmetrical cream center and green edge | Cane rings and attached leaf bases |
| `chinese-evergreen` | Lanceolate silver pattern with a darker border | Clustered lower stems and alternating leaf groups |
| `peace-lily` | Dark ruffled blades, glossy ribs, creamy spathe and distinct spadix | Leaves gather at soil line, flower stalks originate separately |
| `flamingo-flower` | Glossy foliage and colored spathe with fine spadix relief | Leaf and spathe stems connect to crown, source any exposed roots |

### Prayer plants, ferns and palms

| Asset | Leaf form and finish | Stem, root or branch check |
| --- | --- | --- |
| `peacock-plant` | Paired feather markings and purplish reverse, fine blade relief | Petiole hinge and readable stem-to-crown joints |
| `orbifolia` | Rounded leaves with broad silver bands and soft margins | Petiole sweep, narrow attachment and foreshortened young leaves |
| `rattlesnake-plant` | Serration-free waves with paired spots and purple backs | Slim petioles anchor at the base |
| `maranta` | Reference the red-veined form, keep herringbone pigments aligned | Low spreading stems and visible petiole bases |
| `fishbone-prayer-plant` | Fishbone bars taper toward the edges, muted purple reverse | Upright to outward petiole angles vary |
| `stromanthe` | Dark upper face and burgundy reverse on tapered blades | Reddish stems enter the lower cluster |
| `maidenhair-fern` | Small lobed fans with delicately spreading veins | Dark wiry rachises divide into attached branchlets |
| `boston-fern` | Repeated tapering pinnae with natural spacing and mild green variance | Arching continuous frond axes, crown surrounds origins |
| `birds-nest-fern` | Ruffled single straps and a dark central rib | Funnel points to a dense central crown |
| `rabbits-foot-fern` | Fine divided fronds with quieter diffuse texture | Scaled creeping rhizomes rest on soil or the pot rim and carry frond origins |
| `areca-palm` | Feathered pinnae in changing lengths and subtle finish | Calibrate cane joints and basal clustering before adding surface details |
| `parlor-palm` | Fine pinnate foliage with modest variation | Verify which stems belong to separate seedlings in the pot |
| `kentia-palm` | Broad descending pinnae with lightly folded sections | Single trunk habit in the reference, concentric scars where visible |
| `lady-palm` | Split fan segments with irregular tips and ribbing | Cane bases and visible fibrous sheath texture |

### Woody, cane, upright and trailing plants

| Asset | Leaf form and finish | Stem, root or branch check |
| --- | --- | --- |
| `ficus` | Fiddle outline, strong central vein, quieter secondary network | Taper and overlap side branches at trunk anchors through animation |
| `rubber-plant` | Leathery oval leaves, underside contrast, new-leaf sheath | One leader with credible alternating junctions and leaf scars |
| `weeping-fig` | Small pointed glossy leaves, varied orientation | Graded branch order, bends and tips carry leaves rather than float |
| `dwarf-umbrella-tree` | Distinct leaflet paddles of uneven length | Leaflets attach to a common radial point on a real petiole |
| `money-tree` | Narrow palmate leaflets with individual taper | Draw the braided stems as a nursery training form with separate trunks |
| `white-bird-of-paradise` | Bananalike blades with selected age splits and midrib | Two-ranked overlapping petiole bases, stable basal fan |
| `dragon-tree` | Fine red-edged linear leaves with muted center-to-edge color | Cane scars, terminal tufts and tapered branch connections |
| `ponytail-palm` | Thin turning ribbons with longitudinal sheen | Swollen base merges into a narrower trunk with a rooted soil contact |
| `zz-plant` | Thick satin paired leaflets and terminal leaflets | Leaflets attach to arching rachises, keep rhizomes below soil |
| `snake-plant` | Stiff swords, interrupted bands and cultivar-specific yellow margins | Base forms a continuous rosette with strong upright posture |
| `cylindrical-snake` | Radial spears with longitudinal grooves and quieter bands | Base fan spacing and staggered lengths before polish |
| `whale-fin` | Asymmetric broad blades with mottling and curved cross-section | Ground each blade at the clump rather than floating in soil |
| `baby-rubber-plant` | Fleshy rounded leaves and a reflectance break at the edges | Dense stem nodes with short petioles |
| `chinese-money-plant` | Coin leaves, peltate junction with radial veins | Petioles meet the underside at the peltate attachment |
| `spider-plant` | Thickened cream-center ribbons with curved tips | Ground parent crown and attach daughter rosettes to runners |
| `silver-inch-plant` | Striped upper face and plum reverse | Trailing joints and overlap at wrapped leaf bases |
| `string-of-hearts` | Fine silver mottling on opposed hearts and purple reverse | Show opposite leaf pairs at real nodes, source any tuber depiction |
| `string-of-pearls` | Succulent beads with faint translucent stripes | Beads attach to thin stems at deliberate intervals |
| `wax-plant` | Waxy paired blades, star-shaped inflorescence with different center sheen | Attach blossom peduncles and paired leaf petioles to the vine |

### Succulents, cacti and flowering plants

| Asset | Leaf or flower form and finish | Stem, root or branch check |
| --- | --- | --- |
| `aloe` | Thick tapering spear cross sections, serrated silhouettes and waxy finish | Layer leaf bases into a common rosette |
| `echeveria` | Spoon rosette with blue-white powder finish, tighter young center | Place leaf bases on successive ranks with no gaps into the crown |
| `jade-plant` | Small thick opposite leaves, matte-to-satin surface and subdued margins | Forked woody branches with tapered new green growth |
| `zebra-haworthia` | Pale bumps on outer faces, plain inner face under the brief's species identity | Deep rosette overlap and tighter inner rosette |
| `golden-barrel` | Rib geometry, tinted valleys and individual radial spine silhouettes | Spines emerge from areoles on the ribs rather than from the green body at random |
| `bunny-ears` | Flattened pads with spaced raised areoles, bake fine glochid relief | Make offsets emerge with narrow pad joints |
| `thanksgiving-cactus` | Jointed toothed pads and recurved flowers | Real pad joints and blooms at the tips |
| `moth-orchid` | Leathery broad leaves, asymmetric flower lip and shaded inner throat | Smooth grey-green aerial roots, arching flower spike separate from leaf fan |
| `african-violet` | Rounded velvet leaves with soft marginal relief and five-lobed blooms | Shallow crown with short leaf stems and separate flower stems |
| `flaming-katy` | Succulent wavy leaves, flower clusters with four-lobed shapes | Leaf and flower stalk joints visible without crowding the crown |
| `polka-dot-begonia` | Asymmetric wings, silver spots on the adaxial surface and claret reverse | Attach six petioles at cane nodes, vary cane bends and add leaf-scar cues |

## Rollout and completion evidence

- Start with eight reference-calibrated benchmarks across the first three revised assets and five harder material or structure cases. Use Swiss Cheese Vine for geometry plus pigment, Maidenhair for repeated thin foliage, Begonia for markings and two faces, Ficus for woody joints, Rabbit's Foot Fern and Moth Orchid for distinct exposed structures, Golden Barrel for repeated spines and Echeveria for matte bloom. Compare them under the same stage camera before applying the method across the roster.
- For each of the 58, record **references attached → model revised → front/back/macro reviewed → runtime export verified**. For art review check recognizable silhouette without the name, documented pigment placement and face difference, continuous joints in orbit, and credible growth at the soil line. Keep a known issue open if any check still fails.
- Run the Blender source and Three.js asset verifiers. Preserve named clips and their Idle seam, keep each GLB at or below 2,000,000 bytes and 50,000 triangles, and each preview at or below 100,000 bytes. Log geometry and primitive deltas. Keep a single live canvas and keep shelf portraits lazy.
- Capture the motion and reduced-motion paths at phone and desktop widths, including missing GLB and WebGL loss. On a physical phone, measure render frame time and GPU/thermal behavior for the eight benchmarks before shipping heavier maps broadly. Record the device, resolution, build and comparison under the same lighting and animation.
- All 58 original companions have an authored source and runtime asset. The delivered tables track 40 deeper anatomy and surface passes. The other 18 original rows are the remaining detail backlog.


## Calibration assets delivered

| Asset | Detail pass | Runtime GLB |
| --- | --- | ---: |
| Swiss Cheese Vine | Secondary pigments around fenestrations | 597,436 bytes |
| Maidenhair Fern | Vein pigment on fine fanlets | 1,019,280 bytes |
| Polka Dot Begonia | Swept blades, silver front markings, claret backs and connected cane nodes | 363,744 bytes |
| Fiddle-Leaf Fig | Seven continuous tapered joints, sculpted blades and packed leaf pigments | 910,644 bytes |
| Rabbit's Foot Fern | Three scaled creeping rhizomes with attached stipes | 1,124,632 bytes |
| Moth Orchid | Silver aerial roots with green tips, coarse bark, connected pedicels and three-lobed lips | 550,536 bytes |
| Golden Barrel Cactus | Continuous ribs with individual cushions and tapered spine clusters | 568,040 bytes |
| Mexican Snowball | Layered matte glaucous leaves with pale new growth | 373,700 bytes |
| Mini Monstera | Five split and two entire blades, alternating petioles and three aerial roots | 518,292 bytes |
| Dieffenbachia | Six attached petioles, scarred cane and irregular cream pigment | 542,004 bytes |
| Bird's Nest Fern | Twelve continuous fronds, funnel crown and underside sori | 984,636 bytes |
| Rubber Plant | Seven petiole joints, a tapered woody leader and one terminal stipule | 639,712 bytes |
| Thanksgiving Cactus | 28 overlapping clawed pads, four lifted flowers and projecting stamens | 571,776 bytes |

The cactus retains 1,260 individual spine silhouettes using triangular tapered meshes grouped by material. The rosette uses high roughness with restrained pigments for its powdery bloom. The orchid's flower pedicels and root tips share exact attachment coordinates and the same foliage pivot, checked on reopening the saved scene. Botanical references for the revised forms follow. [Fiddle-leaf fig](https://plants.ces.ncsu.edu/plants/ficus-lyrata/) · [Rabbit's Foot Fern](https://www.rhs.org.uk/plants/131210/davallia-solida-var-fejeensis/details) · [Moth Orchid](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A650501-1/general-information) · [Golden Barrel Cactus](https://extension.okstate.edu/programs/plant-id/plant-profiles/golden-barrel-cactus) · [Mexican Snowball](https://plants.ces.ncsu.edu/plants/echeveria-elegans/).

The five follow-up exports contain 20,188 / 20,996 / 39,680 / 25,352 / 21,588 triangles in table order and use 15 / 15 / 12 / 13 / 17 primitives. The source verifier checks shared, overlapping pad joints and terminal flower attachments on Thanksgiving Cactus. The four other assets were reopened and inspected with focused attachment and topology checks. [Mini Monstera](https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:88594-1/general-information) · [Dieffenbachia](https://monografiasfloradobrasil.jbrj.gov.br/dieffenbachia.pdf) · [Bird's Nest Fern](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A17048040-1/general-information) · [Rubber Plant](https://hortflora.rbg.vic.gov.au/taxon/ad8d6830-5340-11e7-b82b-005056b0018f) · [Thanksgiving Cactus](https://plants.ces.ncsu.edu/plants/schlumbergera-truncata/)

Editable files, runtime exports and thumbnails are listed in the [shared character index](../assets/characters/README.md). All 58 remain open for owner art review and physical mobile profiling.

[Thanksgiving Cactus in the live 375 px stage](images/petey-thanksgiving-cactus-mobile.png)

## Next production batches

1. Review the new **Peacock Plant and Split-Leaf Philodendron** renders alongside the saved Garden plant. Next originals are Fishbone Prayer Plant and Arrowhead Plant. The Areca Palm pass established attached, tapered pinnae on shared axes.
2. Continue by growth habit. Pair one structural model with one pigment-heavy model for each review. Start with the 18 IDs in the remaining original roster. Work in small batches so the model builder, canonical exports, registry and stage captures land together. Each art agent owns distinct IDs and writes candidate builds to a separate folder before integration.
3. Review remaining additions toward 64 exact models alongside the original detail backlog. Start by scoping Spineless Yucca's woody cane, spiral crown and smooth-edged leathery leaves. Keep the existing `Yucca elephantipes` Garden ID and record the accepted `Yucca gigantea` name in the spec. Choose other candidates for distinct architecture or documented cultivar differences. [Kew](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A543700-1) · [NC State Extension](https://plants.ces.ncsu.edu/plants/yucca-gigantea/)

## Build and integrate one replica

1. **Record references and intended form.** Save the scientific identity, cultivar or growth stage, source URLs, and at least three distinguishable features. Spot-check foliage front, reverse and edge, node continuity, visible roots, and size relative to the pot. Use specimens as geometry and material reference. For instance, Bunny Ears needs raised areoles and short, clustered glochids on both faces of its oval pads. Boston Fern needs attached, decreasing pinnae along continuous arching rachises. [Bunny Ears](https://plants.ces.ncsu.edu/plants/opuntia-microdasys/) · [Boston Fern](https://plants.ces.ncsu.edu/plants/nephrolepis-exaltata/)
2. **Build the editable crown.** Select the existing flagship builder or the `expansion_foliage`, `expansion_architecture`, or `expansion_bloom` module that owns the ID. Make editable organ geometry, anchor each component to the same joint in crown-local coordinates, test the soil line, and name parts so another artist can select them. Use discrete geometry for margins, exposed roots, and structural veins. Start with vertex pigment for broad patterning. Bake normal or roughness maps only when staged comparison shows the benefit.
3. **Verify motion in Blender.** Keep animated pivots and named Idle, Notice, Curious, Concerned, Relieved, and Celebrate actions. Check the first and last Idle poses, sample maximum bends, and inspect around the root and pot at those frames. Capture front, side, rear and macro views. Flag intentional open surfaces separately in the geometry review.
4. **Build into a staging folder.** For example, on Windows from the repository root, create a temporary candidate folder and seed the asset's existing spec at the same relative path to preserve its integration status. Run the existing exporter with the appropriate group and ID. Then compare preview legibility, bytes, triangles, primitives, animation names and joint evidence before copying the candidate files to their canonical paths.

   ```text
   blender --disable-autoexec -b --factory-startup --python-exit-code 1 -P tools/blender/expansion_common.py -- bloom --only bunny-ears --repo <staging-root> --review-dir <review-dir> --samples 12
   python tools/blender/sync_expansion_registry.py
   blender --disable-autoexec -b --factory-startup --python-exit-code 1 -P tools/blender/verify_characters.py
   node frontend/verification/character-assets.mjs <fastapi-url>
   node frontend/verification/characters.mjs <vite-url> <capture-dir>
   ```

5. **Check the actual Three.js stage.** New runtime assets appear through the generated registry and lease-based GLB loader. Keep one Canvas, preserve the authored asset's scale and camera framing, and check that two different assets can switch without a stale model or extra canvas. Use the six named clips and preserve the procedural and static fallbacks. Compare the exported finish to Blender from the same angle under the app's greenhouse lights. Verify 375 px and desktop framing, pointer reaction, reduced motion and WebGL context restore. Use the live FastAPI catalog and save a representative owned plant so mapping survives a real reload.
6. **Close the record.** Update the asset spec, model index when adding an ID, delivered table and `PLANS.md`. Record the exact commands, output numbers, checked references, previews and any remaining issue. Device QA will compare physical-phone frame time, dropped frames, thermal and battery behavior under controlled conditions. Keep rendered stress or mood tied to supported signals with provenance. A character pose alone cannot establish a diagnosis.

## Project Connect detail passes · 2026-11-27

| Asset | Reviewed change | GLB bytes | Triangles | Primitives |
| --- | --- | ---: | ---: | ---: |
| [african-violet](../assets/characters/african-violet/spec.json) | Crenate velvet rosette with short hairs, three branching cymes and paired anthers in five-lobed violet flowers | 1,239,492 | 38,212 | 17 |
| [aloe](../assets/characters/aloe/spec.json) | Fleshy wedge-section rosette with shallow concave inner faces, rounded outer faces and pale staggered teeth in canteen ceramic | 511,232 | 20,348 | 43 |
| [baby-rubber-plant](../assets/characters/baby-rubber-plant/spec.json) | A bush of thick glossy, cupped obovate leaves on branching stems with pink sub-peltate petioles | 574,372 | 22,460 | 14 |
| [boston-fern](../assets/characters/boston-fern/spec.json) | Eleven arching fronds with alternating tapered pinnae, asymmetric basal auricles and shaded rachises | 1,026,488 | 40,700 | 12 |
| [bunny-ears](../assets/characters/bunny-ears/spec.json) | Joined paired oval cladodes with two-sided, staggered felt areoles and short gold glochid tufts | 705,984 | 21,876 | 14 |
| [chinese-money-plant](../assets/characters/chinese-money-plant/spec.json) | Satin circular leaves with radial veins and centered petiole attachments to a scarred upright stem | 395,032 | 15,044 | 15 |
| [dwarf-umbrella-tree](../assets/characters/dwarf-umbrella-tree/spec.json) | Eight compound leaves with seven to nine stalked glossy obovate leaflets on a continuous branched stem | 771,796 | 30,494 | 13 |
| [flaming-katy](../assets/characters/flaming-katy/spec.json) | Glossy opposite crenate leaves and three attached clusters of coral salverform flowers and buds | 982,868 | 31,580 | 17 |
| [green-velvet-alocasia](../assets/characters/green-velvet-alocasia/spec.json) | Dark matte sagittate foliage with pale curving veins, greener reverses, and sheathing petioles | 563,508 | 22,040 | 14 |
| [heartleaf-philodendron](../assets/characters/heartleaf-philodendron/spec.json) | Alternating glossy, subtly veined hearts with free terminal stipules on trailing vines | 922,060 | 36,836 | 15 |
| [jade-plant](../assets/characters/jade-plant/spec.json) | Grey leaf-scarred bark, living green shoots and obovate leaf pairs with restrained margin tint | 699,464 | 24,228 | 14 |
| [maranta](../assets/characters/maranta/spec.json) | Oblong low-spreading blades with pale central patches, red radiating veins and burgundy backs | 861,812 | 34,724 | 12 |
| [orbifolia](../assets/characters/orbifolia/spec.json) | Round pleated blades with bent silver-green sectors, pale undersides and linked petiole hinges | 622,368 | 24,756 | 12 |
| [parlor-palm](../assets/characters/parlor-palm/spec.json) | Three individually rooted seedlings with stem scars, clasping petiole bases and arched linear pinnae | 935,972 | 37,298 | 13 |
| [ponytail-palm](../assets/characters/ponytail-palm/spec.json) | Continuous grooved, swollen caudex with 34 narrow folded ribbons curling from its crown | 588,632 | 22,984 | 13 |
| [rattlesnake-plant](../assets/characters/rattlesnake-plant/spec.json) | Rippling lanceolate blades with alternating large and small oval pigment and maroon reverses | 788,836 | 31,588 | 12 |
| [satin-pothos](../assets/characters/satin-pothos/spec.json) | Irregular upper-surface silver blotches, plain pale reverses, and attached rootlets on arching vines | 1,112,464 | 44,854 | 15 |
| [silver-inch-plant](../assets/characters/silver-inch-plant/spec.json) | Two-ranked silver-striped blades with burgundy reverses, closed sheaths and rooting nodes | 1,073,104 | 43,080 | 15 |
| [silver-monstera](../assets/characters/silver-monstera/spec.json) | Unequal juvenile blades with dark reticulate veins on satin silver fields and connected climbing nodes | 625,604 | 24,662 | 15 |
| [snake-plant](../assets/characters/snake-plant/spec.json) | Laurentii-inspired rosette with nine upright swords, irregular broken green chevrons, uneven golden margins, olive-rim ceramic and amber inlay eyes | 972,316 | 37,304 | 32 |
| [spider-plant](../assets/characters/spider-plant/spec.json) | Vittatum-inspired green ribbons with longitudinal grooves, calibrated cream pigment, matte-green backs and two runner-borne daughter rosettes in fluted blue stoneware | 747,984 | 28,432 | 28 |
| [string-of-hearts](../assets/characters/string-of-hearts/spec.json) | Purple wiry vines with opposite silver-etched hearts, violet reverses and small aerial tubers | 1,232,080 | 43,228 | 15 |
| [string-of-pearls](../assets/characters/string-of-pearls/spec.json) | Pendent stems with attached fleshy bead leaves, pointed tips and narrow epidermal window stripes | 632,580 | 24,644 | 13 |
| [zebra-haworthia](../assets/characters/zebra-haworthia/spec.json) | Tapering rosette with smooth inner blade faces and interrupted bands of raised outer tubercles | 655,864 | 23,886 | 13 |

The four-week dependency plan and acceptance evidence are recorded in [Project Connect](connect/MASTER_PLAN.md). Per-model specs preserve botanical references. On Spider Plant, the two hanging rosettes depict naturally produced plantlets. The Blender source check confirms each rosette attaches to a runner and inherits the crown motion. [University of Wisconsin Extension](https://hort.extension.wisc.edu/articles/spider-plant-chlorophytum-comosum/)

[Spider Plant in the live 375 px Garden stage](images/petey-spider-plant-mobile.png)

### Areca Palm · November 29, 2026

The editable Areca master has five ringed canes, yellow-green crownshafts, and nine arching fronds with 137 leaflet pairs. Relative leaflet lengths, shallow V-folds, raised midribs, and quieter lower surfaces follow the potted-palm form. The botanical references describe denser mature fronds. The model uses a smaller leaflet count to keep both the leaflet silhouette and the existing runtime budget. The companion retains its woven sleeve, face, six clips and saved `Dypsis lutescens` Garden ID. [Areca spec](../assets/characters/areca-palm/spec.json) · [NC State Extension](https://plants.ces.ncsu.edu/plants/chrysalidocarpus-lutescens/) · [NParks](https://www.nparks.gov.sg/florafaunaweb/flora/2/6/2622)

Blender 5.2.2 reopened the saved source and checked frond-to-cane joins, blade roots, closed topology, color data and Idle motion with a matching loop pose. All nine frond-and-rachis groups passed render-profile QA. The warnings describe vertex-colored surfaces without UV maps and frond groups elevated above the pot. Cycles front, side, rear and close views were inspected. The GLB uses 1,005,500 bytes, 46,362 triangles and 58 primitives, down from 70 primitives. The transparent WebP uses 28,408 bytes. Owner art approval remains open.

### New exact companions · November 29, 2026

- **English Ivy** represents juvenile trailing growth. Alternating lobed leaves vary in size and bend, with pale veins following each blade and a quieter underside. The editable source keeps leaves and stems separate while the GLB groups foliage for playback. [Asset spec](../assets/characters/english-ivy/spec.json) · [UF/IFAS](https://ask.ifas.ufl.edu/publication/ep243)
- **Venus Flytrap** has a low rosette with flared stalks and hinged trap lobes. Marginal cilia, trigger hairs and interior pigment are modeled separately from the pot character. The Notice clip moves the lobes around their shared axis. [Asset spec](../assets/characters/venus-flytrap/spec.json) · [NC State Extension](https://plants.ces.ncsu.edu/plants/dionaea-muscipula/)

The plants use original editable geometry and vertex pigments supported by the GLB renderer. The Blender review uses front, side, rear and close views. Art is assigned only to the confirmed Garden ID.

### November 30 original-roster detail passes

- Peacock Plant has a longitudinally rolled young leaf with a burgundy reverse. Its seven open blades show the adult markings. Blender checks that all eight hinges meet their petioles and that the young blade retains a rolled cross-section. [Close render](images/peacock-review/peacock-plant-unfurling.png) · [NC State botanical reference](https://plants.ces.ncsu.edu/plants/goeppertia-makoyana/)
- Split-Leaf Philodendron has seven attached petioles around a short crown, staggered deep sinuses and modeled midrib relief. The source check measures the stalk-to-blade distance and the location of each stalk base within the crown. [Crown render](images/split-leaf-review/split-leaf-crown.png) · [Spec and source](../assets/characters/split-leaf-philodendron/spec.json)

### Remaining roster · 18 detailed passes

arrowhead-plant, chinese-evergreen, cylindrical-snake, dragon-tree, fishbone-prayer-plant, flamingo-flower, kentia-palm, lady-palm, money-tree, monstera, peace-lily, pothos, stromanthe, wax-plant, weeping-fig, whale-fin, white-bird-of-paradise, zz-plant.

### Next batch source checkpoint

Blender 5.2.2 reopened these editable masters on November 28. The files had no unpacked external images. These counts describe the source scene before modifiers and export. Each model still awaits its detail pass and visual review.

| Model | Source mesh objects | Detail to review first |
| --- | ---: | --- |
| Peacock Plant | 33 | Preserve the named petiole joints and their controls. Review the feather markings at normal stage size and the burgundy reverse at an oblique angle. |
| Split-Leaf Philodendron | 23 | The source separates petioles from the laminae. Inspect the crown joins from the rear and compare lobe lengths before changing the gloss. |
