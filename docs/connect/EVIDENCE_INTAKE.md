# Project Connect evidence intake

Use this runbook for the Lens corpus (PP-05/07) and physical care measurements (PP-03/13/18). Both tracks need private storage, a responsible data owner and an independent reviewer. The [four-week plan](MASTER_PLAN.md) sets the order. The [Lens pipeline](../../backend/lens_pipeline/README.md) owns the executable dataset contract.

## Lens photos

1. **Register sources before intake.** In a private ledger record `source_id`, original location, creator and rights holder, license or permission record, allowed uses, attribution, review decision, reviewer and review date. Assign a stable source ID to the original collection event or dataset and reuse it across mirrors. Place pending or rejected records outside the frozen manifest. For owner contributions, record consent and the withdrawal contact separately from pseudonymous image and plant IDs. Keep originals with private metadata access restricted. Ask for photos without people, addresses or other identifying details. The [CC BY 4.0 legal code](https://creativecommons.org/licenses/by/4.0/legalcode.en) gives one example of attribution and limits on the rights a license covers.
2. **Review each original.** Confirm the Garden taxonomy ID against the plant and assign one globally unique `plant_instance_id` to every view of the same plant. Use the [versioned launch taxonomy](../../backend/services/lens_taxonomy.py) for `taxonomy.json`. Reuse `cluster_id` for related images across sources. Keep crops, edits and synthetic variants in separate evaluation data. Record visible evidence separately from species identity. Scope unknowns in advance and use `__unknown__` for the species task. Keep plant-positive and non-plant truth separate for the plant detection task.
3. **Reserve the test data before looking at model scores.** The evaluator assigns connected specimen and duplicate groups intact, and reserves named sources for the source-shift test. If lineage is unresolved, quarantine the relevant records until reviewed. The evaluator retains the full frozen manifest and original bytes. Give development contributors only the train/val subset. Keep a list of nominated test-only source IDs with the dataset revision and record whether each eligible species has distinct specimens in the planned partitions.
4. **Audit in the evaluator's private directory.** Run these commands from `backend`. Replace the illustrative names with actual paths and a source ID from the frozen ledger. Repeat `--holdout-source` for each reserved source. The embedding audit requires one vector per photo across all three frozen splits from the same recorded embedding revision. Regenerate older vector exports before auditing. The command verifies the export against the frozen manifest, decoded photo fingerprint, reserved sources and pinned model revision.

```text
python -m lens_pipeline audit --manifest <frozen.jsonl> --images <originals> --taxonomy <taxonomy.json> --holdout-source <source-id> --output <manifest-audit.json>
python -m lens_pipeline.embed --manifest <frozen.jsonl> --images <originals> --holdout-source <source-id> --output <frozen-embeddings.jsonl>
python -m lens_pipeline.stress leakage --manifest <frozen.jsonl> --images <originals> --holdout-source <source-id> --embeddings <frozen-embeddings.jsonl> --output <embedding-audit.json>
```

The offline embedding command uses the same pinned OpenPlants feature extractor as the trainer. The export and audit report record its model and revision. Use `--allow-download` only when the public weights are missing from the local cache.

Use `specimen_support_by_species` in the manifest report to fill the intake coverage table. Keep independent connected-group counts from the evaluator's report for release decisions. The first report checks declared rights, accepted image formats, decoded fingerprints, split grouping and nominated source counts. A nominated source must occur in test and nowhere else. The second report compares holdout photos with both training and validation photos and identifies the split of each flagged match. Review every flagged case for mislabeled lineage. For each confirmed overlap, resolve the shared specimen or cluster and rerun both audits before freezing a new revision. Record exclusions and the review decision for other candidates. Repeat the nominated source flags in the evaluator's predict, calibrate and evaluate commands for that revision.

Count independent groups as well as photos. Budget for at least 100 independent known groups, 60 independent unknown groups and 10 test photos for every launch species under the current species release contract. These are minimum input counts. The separate precision bound needs at least 133 clean accepted groups even at perfect precision. Increase independent specimen support when projected acceptance leaves the bound out of reach. Keep the true holdout out of model selection, threshold tuning and ablations. The evaluator supplies review dates, manifest and image hashes, source and species support, and exclusions when turning over the frozen release report. [Species release contract](../../backend/LENS.md#local-model-bundle) · [Independent-group release check](../../backend/lens_pipeline/README.md#independent-group-release-check)

## Physical dry-down and care observations

Start with a read-only observation pilot on consenting growers' plants during routine care. A reviewer specifies the species, allowed containers and mixes, collection window and stop conditions before the first observation. Use stable participant, location and specimen codes. Keep consent and contact details apart from observations. Hold out whole specimens and reserve households where feasible before comparing models. Repeat visits and care cycles from one specimen stay together.

1. **Record the setup.** Log the specimen code and confirmed identity, container material and capacity, mix, drainage, saucer or cover pot, and location code. Separate measured capacity from the manufacturer's label and owner estimate. Photograph or describe the unchanged weighing setup. Use the same inner planter and dry accessories for each weighing. Track room conditions near the plant only when measured.
2. **Check the scale.** Use a flat, stable surface and a scale rated for the loaded planter. Record its identifier, capacity, display increment, check weight and observed reading at the start of a session. Repeat after lifting and replacing the load. Record tare and any drift or unstable readings. Set the acceptable measurement error for the study before collecting data and flag readings that exceed it. Preserve the raw readings. [NIST weighing and scales terminology](https://www.nist.gov/pml/owm/faqs/weighing-and-scales-faqs)
3. **Observe a normal watering cycle.** Record the pre-watering time and mass if available. Record actual water applied and drainage only when measured. After normal drainage has stopped, record time and mass for the post-drain reference. Reweigh on the agreed schedule with actual timestamps and the same setup. Log moves, water additions, repotting, retained saucer water, spilled mix, unusual weather or missing visits. Follow the grower's normal safe care and stop if the plant needs attention. This adapts the weighing method from nursery practice for an observational household pilot. [Virginia Cooperative Extension container weighing method](https://www.vt.edu/content/pubs_ext_vt_edu/en/SPES/spes-750.html)
4. **Compare dry-down and decisions separately.** For comparable intervals after drainage, report the post-drain mass minus the later mass with elapsed time and measurement uncertainty. Whole-pot mass change reflects net change in that assembly. A root-zone moisture reading requires its own calibrated method, depth and location. Record the owner's soil feel and saucer observation separately. Record predictions before the next observation, then compare held-out measured intervals and document exclusions, uncertainty, missing readings and adverse observations. Quantitative watering needs a separate validated dosing trial.

Use two sheets in the approved private store. These headers are a blank field list.

```csv
protocol_revision,participant_code,location_code,plant_instance_id,identity_id,identity_review,container_material,capacity_ml,capacity_basis,mix,drainage,accessories,split
```

```csv
plant_instance_id,cycle_id,recorded_at,phase,scale_id,scale_capacity_g,scale_increment_g,check_reference_g,check_reading_g,tare_g,pot_mass_g,pot_repeat_mass_g,water_added_ml,runoff_ml,room_temperature_c,room_rh_percent,soil_feel,check_depth_mm,standing_water,sensor_method,root_zone_reading,root_zone_unit,anomaly_or_missing_reason,review_status
```

Use timestamps with offsets. Leave unmeasured values empty and record why. Use a new cycle when repotting, adding water or changing the measurement assembly invalidates the old reference. Record actual zeros when measured. Preserve original measurements and version any corrections.

## Handoff

The Lens evaluator supplies the approved frozen intake, both audit reports and the overlap review. The physical reviewer supplies the signed-off protocol, instrument-check log and grouped physical observations. At this checkpoint the runbook and software checks are ready. Corpus approval, holdout results, participant consent and physical measurements await collection.

## December 4 to 6 intake checkpoint

**Public leads.** Start with the [Mendeley nursery originals](https://data.mendeley.com/datasets/7wbstnfpjy/2). The deposit has photos for three named plants and lacks specimen IDs in its public description. Review exact identities, whether the frames depict an indoor scene, and whether original specimen groups can be established before intake. Use [iNaturalist individual photo licenses](https://help.inaturalist.org/en/support/solutions/articles/151000175695) to identify additional CC0 or CC BY leads. Confirm each original, the exact species and indoor context. Ask the reviewer to check known overlaps with upstream pretraining sources and reserve recently captured household specimens for independent evaluation.

**Owner contributions.** Ask for one whole plant view, one leaf or stem detail and, if useful, another angle in ordinary indoor light. Request the suspected name and a stable pot code for every view of that plant. Confirm permission for the specific uses, keep a withdrawal contact separate and exclude photos containing identifiable household details from the approved corpus.

Copy this ledger header into the approved private store. Keep owner originals, contact records and the identity mapping with the evaluator. For approved train/val sharing, apply the camera orientation and export fresh RGB copies without EXIF, GPS, XMP or identifying filenames. Keep the original framing and use the pseudonymous image and pot codes. Populate `creator` with the contributor code and `source_url` with the private ledger reference code for owner photos. Keep required public-source attribution. Audit the exact copies and manifest used for development. The evaluator retains test rows and images and can withdraw contributions before issuing a revised dataset.

```csv
source_id,original_location,creator,rights_holder,license_or_permission_ref,approved_uses,attribution,reviewer,review_date,review_decision
```

This run has no approved specimen manifest. The counts below are intake counts for this run. The trainer's minimum is one eligible specimen per species per development split and at least one validation unknown. Collect substantially more and report the actual support per split.

| Garden species ID | Approved train specimens | Approved validation specimens | Minimum still needed |
| --- | ---: | ---: | --- |
| Aloe vera | 0 | 0 | 1 train, 1 validation |
| Chlorophytum comosum | 0 | 0 | 1 train, 1 validation |
| Dracaena trifasciata | 0 | 0 | 1 train, 1 validation |
| Dypsis lutescens | 0 | 0 | 1 train, 1 validation |
| Epipremnum aureum | 0 | 0 | 1 train, 1 validation |
| Ficus lyrata | 0 | 0 | 1 train, 1 validation |
| Goeppertia makoyana | 0 | 0 | 1 train, 1 validation |
| Monstera deliciosa | 0 | 0 | 1 train, 1 validation |
| Unknown plant or nonplant | 0 | 0 | 1 validation |

For release collection, reserve at least 60 independent unknown groups and 10 test photos per species. At 80% group acceptance, roughly 167 known groups are needed to reach 133 accepted groups, assuming no errors and that those accepted groups are known. Plan for more to allow rejections and errors. The evaluator reviews the achieved group-level precision bound, along with photo-level results.
