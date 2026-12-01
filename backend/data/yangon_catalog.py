"""Garden identity and placement metadata, separate from verified care policy."""

from typing import Literal


Rarity = Literal["common", "uncommon", "rare"]
Placement = Literal["indoor", "bright_balcony", "outdoor_warning"]

ASPCA = "https://www.aspca.org/pet-care/aspca-poison-control/toxic-and-non-toxic-plants/"
NCSU = "https://plants.ces.ncsu.edu/plants/"
KEW = "https://powo.science.kew.org/taxon/"


def yangon_plant(
    name: str,
    model_key: str,
    rarity: Rarity,
    habit: str,
    source: str,
    *,
    placement: Placement = "indoor",
    aliases: tuple[str, ...] = (),
    cultivar: str = "",
    accepted_name: str | None = None,
    dormancy: str | None = None,
    pet_toxicity: Literal["toxic", "non_toxic", "unverified"] = "unverified",
    pet_source: str | None = None,
    mechanic: str | None = None,
) -> dict:
    return {
        "name": name,
        "cultivar": cultivar,
        "acceptedName": accepted_name,
        "aliases": aliases,
        "placement": placement,
        "rarityTier": rarity,  # Collection curation tier, not a local market survey.
        "yangonClimateProfile": {"status": "pending_local_validation"},
        "dormancyCycle": dormancy,
        "growthHabit": habit,
        "petToxicity": {"status": pet_toxicity, "source": pet_source},
        "specialMechanics": [{"id": mechanic, "status": "proposed"}] if mechanic else [],
        "cultivarVariants": [],
        "modelSpec": {"assetId": model_key},
        "identitySources": [source],
    }


YANGON_PLANTS = {
    "Dracaena sanderiana": yangon_plant(
        "Lucky Bamboo", "lucky-bamboo", "common", "upright_cane",
        KEW + "urn:lsid:ipni.org:names:60471006-2/general-information",
        aliases=("Friendship Bamboo", "Pleomele sanderiana"), mechanic="hydro_water_change",
    ),
    "Caladium bicolor": yangon_plant(
        "Caladium", "caladium-bicolor", "common", "tuberous_rosette", NCSU + "caladium-bicolor/",
        aliases=("Angel Wings", "Caladium hortulanum"), dormancy="seasonal_dieback", pet_toxicity="toxic",
        pet_source=ASPCA + "caladium", mechanic="seasonal_dormancy",
    ),
    "Fittonia albivenis": yangon_plant(
        "Nerve Plant", "nerve-plant", "common", "creeping", NCSU + "fittonia-albivenis/",
        aliases=("Mosaic Plant", "Fittonia verschaffeltii", "Fittonia argyroneura"), pet_toxicity="non_toxic",
        pet_source=ASPCA + "nerve-plant", mechanic="dramatic_wilt_recovery",
    ),
    "Dracaena fragrans": yangon_plant(
        "Corn Plant", "corn-plant", "common", "upright_cane", "https://www.nparks.gov.sg/florafaunaweb/flora/1/9/1953",
        pet_toxicity="toxic", pet_source=ASPCA + "corn-plant", mechanic="fluoride_tip_burn",
    ),
    "Peperomia argyraea": yangon_plant(
        "Watermelon Peperomia", "watermelon-peperomia", "common", "peltate_rosette",
        KEW + "urn:lsid:ipni.org:names:678020-1/general-information",
        aliases=("Peperomia argyreia", "Watermelon Begonia"), pet_toxicity="non_toxic",
        pet_source=ASPCA + "watermelon-peperomia", mechanic="crown_rot_guard",
    ),
    "Philodendron 'Pink Princess'": yangon_plant(
        "Pink Princess Philodendron", "philodendron-pink-princess", "uncommon", "climbing",
        "https://www.nparks.gov.sg/florafaunaweb/flora/8/5/8541",
        cultivar="Pink Princess", aliases=("Philodendron erubescens 'Pink Princess'",), mechanic="variegation_reversion",
    ),
    "Philodendron 'Birkin'": yangon_plant(
        "Birkin Philodendron", "philodendron-birkin", "uncommon", "self_heading",
        "https://www.rhs.org.uk/plants/505239/philodendron-birkin-v/details",
        cultivar="Birkin", mechanic="chimera_revert_leaf",
    ),
    "Philodendron micans": yangon_plant(
        "Velvet Leaf Philodendron", "philodendron-micans", "uncommon", "trailing_vine",
        KEW + "urn:lsid:ipni.org:names:77170908-1",
        accepted_name="Philodendron hederaceum var. hederaceum",
        aliases=("Micans", "Philodendron hederaceum var. micans"), mechanic="trailing_velvet",
    ),
    "Alocasia reginula": yangon_plant(
        "Black Velvet Alocasia", "alocasia-black-velvet", "uncommon", "compact_aroid",
        KEW + "urn:lsid:ipni.org:names:1006568-1",
        aliases=("Alocasia 'Black Velvet'",), mechanic="leaf_cycling_and_spider_mites",
    ),
    "Alocasia 'Silver Dragon'": yangon_plant(
        "Silver Dragon Alocasia", "alocasia-silver-dragon", "uncommon", "compact_aroid",
        "https://www.rhs.org.uk/plants/372019/alocasia-silver-dragon-v/details",
        cultivar="Silver Dragon", aliases=("Alocasia baginda 'Silver Dragon'",), mechanic="airflow_corm_rot_guard",
    ),
    "Gymnocalycium mihanovichii": yangon_plant(
        "Variegated Chin Cactus", "gymnocalycium-variegata", "uncommon", "ribbed_globular_cactus",
        "https://www.nparks.gov.sg/florafaunaweb/flora/8/4/8462", placement="bright_balcony",
        aliases=("Variegated Gymnocalycium", "Gymnocalycium mihanovichii 'Variegata'"),
        mechanic="monsoon_rot_prevention",
    ),
    "Macodes petola": yangon_plant(
        "Jewel Orchid", "jewel-orchid", "uncommon", "terrestrial_orchid",
        "https://www.aos.org/awards-judging/sitf-findings/Macodes-petola-2022-04-15",
        aliases=("Lightning Jewel Orchid",), mechanic="no_wet_foliage_mildew",
    ),
    "Hoya kerrii": yangon_plant(
        "Sweetheart Hoya", "sweetheart-hoya", "uncommon", "succulent_epiphytic_vine", NCSU + "hoya-kerrii/",
        aliases=("Sweetheart Plant",), pet_toxicity="non_toxic", pet_source=ASPCA + "sweetheart-hoya",
    ),
    "Platycerium bifurcatum": yangon_plant(
        "Staghorn Fern", "staghorn-fern", "uncommon", "mounted_epiphyte",
        "https://hort.extension.wisc.edu/articles/staghorn-fern-platycerium-bifurcatum/",
        pet_toxicity="non_toxic", pet_source=ASPCA + "common-staghorn-fern", mechanic="soak_mount_hydration",
    ),
    "Anthurium clarinervium": yangon_plant(
        "Velvet Cardboard Anthurium", "anthurium-clarinervium", "rare", "compact_aroid",
        "https://www.rhs.org.uk/plants/84264/anthurium-clarinervium/details",
        aliases=("Clear-veined Flamingo Flower",), mechanic="chunky_root_aeration",
    ),
    "Stephania pierrei": yangon_plant(
        "Stephania Caudex", "stephania-erecta", "rare", "caudex_twiner",
        KEW + "urn:lsid:ipni.org:names:581472-1",
        aliases=("Stephania erecta",), mechanic="caudex_dormancy",
    ),
    "Philodendron gloriosum": yangon_plant(
        "Glorious Philodendron", "philodendron-gloriosum", "rare", "crawling_rhizome",
        "https://www.rhs.org.uk/plants/12678/philodendron-gloriosum/details", mechanic="exposed_crawling_rhizome",
    ),
    "Philodendron 'Ring of Fire'": yangon_plant(
        "Ring of Fire Philodendron", "philodendron-ring-of-fire", "rare", "self_heading",
        "https://www.rhs.org.uk/plants/528481/philodendron-ring-of-fire-v/details",
        cultivar="Ring of Fire", mechanic="high_light_flame_color",
    ),
    "Aglaonema pictum 'Tricolor'": yangon_plant(
        "Tricolor Chinese Evergreen", "aglaonema-pictum-tricolor", "rare", "compact_aroid",
        KEW + "urn:lsid:ipni.org:names:84094-1/general-information",
        accepted_name="Aglaonema pictum", cultivar="Tricolor", aliases=("Camouflage Aglaonema",),
    ),
    "Astrophytum asterias 'Superkabuto'": yangon_plant(
        "Super Kabuto Star Cactus", "astrophytum-super-kabuto", "rare", "ribbed_globular_cactus",
        "https://www.rhs.org.uk/plants/513781/astrophytum-asterias-superkabuto/details",
        placement="bright_balcony", cultivar="Superkabuto", aliases=("Astrophytum asterias 'Super Kabuto'",),
        mechanic="dry_rest",
    ),
}

TEMPERATE_BONSAI = "https://arboretum.harvard.edu/plants/bonsai-penjing-collection-care/"
OUTDOOR_WARNINGS = {
    "Pinus thunbergii": TEMPERATE_BONSAI,
    "Juniperus procumbens": TEMPERATE_BONSAI,
    "Zelkova serrata": TEMPERATE_BONSAI,
    "Sempervivum tectorum": NCSU + "sempervivum-tectorum/",
    "Dionaea muscipula": "https://www.kew.org/plants/venus-flytrap",
    "Sarracenia purpurea": NCSU + "sarracenia-purpurea/",
    "Trichocereus pachanoi": "https://www.rhs.org.uk/plants/112878/echinopsis-pachanoi/details",
    "Cereus peruvianus": "https://www.rhs.org.uk/plants/157556/cereus-repandus/details",
}
BRIGHT_PLACEMENTS = {
    "Cattleya labiata": "https://www.aos.org/orchids/growing-orchids-under-lights",
    "Dendrobium nobile": "https://www.aos.org/orchids/growing-orchids-under-lights",
    "Oncidium sphacelatum": "https://www.aos.org/orchid-care/indoor-orchid-care",
    "Vanda coerulea": "https://www.aos.org/orchid-care/care-sheets/vanda-culture-sheet",
    "Ravenea rivularis": NCSU + "ravenea-rivularis/",
}

# These IDs describe planned appearance swaps for existing model assets.
CULTIVAR_SKINS = {
    "Monstera deliciosa": (("monstera-albo", "Albo"),),
    "Aglaonema commutatum": (("aglaonema-red-siam", "Red Siam"),),
    "Zamioculcas zamiifolia": (("zz-raven", "Raven"),),
    "Epipremnum aureum": (("pothos-marble-queen", "Marble Queen"), ("pothos-neon", "Neon")),
    "Ficus elastica": (("rubber-plant-tineke", "Tineke"), ("rubber-plant-burgundy", "Burgundy")),
    "Alocasia micholitziana": (("alocasia-frydek-variegata", "Variegated Frydek"),),
}

IDENTITY_OVERRIDES = {
    "Phalaenopsis amabilis": {
        "pickerGroup": "moth-orchid",
        "aliases": ("Moon Orchid", "Malayan Moth Orchid"),
        "identitySources": [KEW + "urn:lsid:ipni.org:names:650501-1/general-information"],
    },
    "Phalaenopsis aphrodite": {
        "pickerGroup": "moth-orchid",
        "discoverability": "search_only",
        "aliases": ("Aphrodite's Moth Orchid", "Phalaenopsis amabilis var. aphrodite"),
        "identitySources": [KEW + "urn:lsid:ipni.org:names:650507-1/general-information"],
    },
    "Ludisia discolor": {
        "aliases": ("Haemaria discolor",),
        "identitySources": [KEW + "urn:lsid:ipni.org:names:641773-1", NCSU + "ludisia-discolor/"],
    },
    "Thaumatophyllum bipinnatifidum": {
        "aliases": ("Philodendron bipinnatifidum", "Tree Philodendron"),
        "identitySources": ["https://www.nparks.gov.sg/florafaunaweb/flora/1/4/1473"],
    },
    "Monstera siltepecana": {
        "aliases": ("Silver Leaf Monstera",),
        "identitySources": [NCSU + "monstera-siltepecana/"],
    },
    "Trichocereus pachanoi": {
        "acceptedName": "Echinopsis pachanoi",
        "identitySources": [KEW + "urn:lsid:ipni.org:names:88444-2"],
    },
    "Cereus peruvianus": {
        "acceptedName": "Cereus repandus",
        "identitySources": [KEW + "urn:lsid:ipni.org:names:130548-1"],
    },
    "Ravenea rivularis": {"discoverability": "saved_only"},
}


def garden_metadata(species_id: str) -> dict:
    metadata = {**YANGON_PLANTS.get(species_id, {}), **IDENTITY_OVERRIDES.get(species_id, {})}
    if species_id in OUTDOOR_WARNINGS:
        metadata.update(placement="outdoor_warning", placementSource=OUTDOOR_WARNINGS[species_id])
    elif species_id in BRIGHT_PLACEMENTS:
        metadata.update(placement="bright_balcony", placementSource=BRIGHT_PLACEMENTS[species_id])
    if species_id in CULTIVAR_SKINS:
        metadata["cultivarVariants"] = [
            {"id": variant_id, "name": name, "status": "planned"}
            for variant_id, name in CULTIVAR_SKINS[species_id]
        ]
    if "acceptedName" in metadata and metadata["acceptedName"] is None:
        metadata["acceptedName"] = species_id
    return metadata
