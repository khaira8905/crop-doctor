"""Unified label set: the 38 PlantVillage classes (PlantDoc folders mapped onto them),
plus wheat, sugarcane and paddy (rice) from three field-photo datasets."""
import os
import re
from pathlib import Path

# Clones of github.com/spMohanty/PlantVillage-Dataset and github.com/pratikkayal/PlantDoc-Dataset.
PV_DIR = Path(os.environ.get("PLANTVILLAGE_DIR", "data/PlantVillage-Dataset"))
PV_ROOT = PV_DIR / "raw" / "color"
PD_ROOT = Path(os.environ.get("PLANTDOC_DIR", "data/PlantDoc-Dataset"))

# PlantVillage folder -> stable class id used by the app.
PV_TO_ID = {
    "Apple___Apple_scab": "apple_scab",
    "Apple___Black_rot": "apple_black_rot",
    "Apple___Cedar_apple_rust": "apple_cedar_rust",
    "Apple___healthy": "apple_healthy",
    "Blueberry___healthy": "blueberry_healthy",
    "Cherry_(including_sour)___Powdery_mildew": "cherry_powdery_mildew",
    "Cherry_(including_sour)___healthy": "cherry_healthy",
    "Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot": "corn_gray_leaf_spot",
    "Corn_(maize)___Common_rust_": "corn_common_rust",
    "Corn_(maize)___Northern_Leaf_Blight": "corn_northern_leaf_blight",
    "Corn_(maize)___healthy": "corn_healthy",
    "Grape___Black_rot": "grape_black_rot",
    "Grape___Esca_(Black_Measles)": "grape_esca",
    "Grape___Leaf_blight_(Isariopsis_Leaf_Spot)": "grape_leaf_blight",
    "Grape___healthy": "grape_healthy",
    "Orange___Haunglongbing_(Citrus_greening)": "orange_citrus_greening",
    "Peach___Bacterial_spot": "peach_bacterial_spot",
    "Peach___healthy": "peach_healthy",
    "Pepper,_bell___Bacterial_spot": "pepper_bacterial_spot",
    "Pepper,_bell___healthy": "pepper_healthy",
    "Potato___Early_blight": "potato_early_blight",
    "Potato___Late_blight": "potato_late_blight",
    "Potato___healthy": "potato_healthy",
    "Raspberry___healthy": "raspberry_healthy",
    "Soybean___healthy": "soybean_healthy",
    "Squash___Powdery_mildew": "squash_powdery_mildew",
    "Strawberry___Leaf_scorch": "strawberry_leaf_scorch",
    "Strawberry___healthy": "strawberry_healthy",
    "Tomato___Bacterial_spot": "tomato_bacterial_spot",
    "Tomato___Early_blight": "tomato_early_blight",
    "Tomato___Late_blight": "tomato_late_blight",
    "Tomato___Leaf_Mold": "tomato_leaf_mold",
    "Tomato___Septoria_leaf_spot": "tomato_septoria_leaf_spot",
    "Tomato___Spider_mites Two-spotted_spider_mite": "tomato_spider_mites",
    "Tomato___Target_Spot": "tomato_target_spot",
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus": "tomato_yellow_leaf_curl_virus",
    "Tomato___Tomato_mosaic_virus": "tomato_mosaic_virus",
    "Tomato___healthy": "tomato_healthy",
}

PD_TO_ID = {
    "Apple Scab Leaf": "apple_scab",
    "Apple leaf": "apple_healthy",
    "Apple rust leaf": "apple_cedar_rust",
    "Bell_pepper leaf": "pepper_healthy",
    "Bell_pepper leaf spot": "pepper_bacterial_spot",
    "Blueberry leaf": "blueberry_healthy",
    "Cherry leaf": "cherry_healthy",
    "Corn Gray leaf spot": "corn_gray_leaf_spot",
    "Corn leaf blight": "corn_northern_leaf_blight",
    "Corn rust leaf": "corn_common_rust",
    "Peach leaf": "peach_healthy",
    "Potato leaf early blight": "potato_early_blight",
    "Potato leaf late blight": "potato_late_blight",
    "Raspberry leaf": "raspberry_healthy",
    "Soyabean leaf": "soybean_healthy",
    "Squash Powdery mildew leaf": "squash_powdery_mildew",
    "Strawberry leaf": "strawberry_healthy",
    "Tomato Early blight leaf": "tomato_early_blight",
    "Tomato Septoria leaf spot": "tomato_septoria_leaf_spot",
    "Tomato leaf": "tomato_healthy",
    "Tomato leaf bacterial spot": "tomato_bacterial_spot",
    "Tomato leaf late blight": "tomato_late_blight",
    "Tomato leaf mosaic virus": "tomato_mosaic_virus",
    "Tomato leaf yellow virus": "tomato_yellow_leaf_curl_virus",
    "Tomato mold leaf": "tomato_leaf_mold",
    "Tomato two spotted spider mites leaf": "tomato_spider_mites",
    "grape leaf": "grape_healthy",
    "grape leaf black rot": "grape_black_rot",
}

# Wheat: github.com/houzhs/wdid (wdid.v1.zip unzipped). 224x224 field photos, many are crops of one picture.
WHEAT_ROOT = Path(os.environ.get("WHEAT_DIR", "data/wdid"))
WHEAT_TO_ID = {
    "Healthy": "wheat_healthy",
    "PoweryMildew": "wheat_powdery_mildew",
    "Rust": "wheat_rust",
    "Scab": "wheat_head_scab",
}
# Sugarcane: Daphal & Koli (2022), smartphone photos from Maharashtra; folder with one sub-folder per class.
SUGARCANE_ROOT = Path(os.environ.get("SUGARCANE_DIR", "data/sugarcane"))
SUGARCANE_TO_ID = {
    "Healthy": "sugarcane_healthy",
    "Mosaic": "sugarcane_mosaic",
    "RedRot": "sugarcane_red_rot",
    "Rust": "sugarcane_rust",
    "Yellow": "sugarcane_yellow_leaf",
}
# Rice leaf close-ups: github.com/ai-agriculture-circuits-and-systems/rice_leaf_disease_classification
# (from the Kaggle "rice-disease-dataset"; CC BY 4.0), field photos taken in October 2023.
# Only original photos are used: the 224x224 "aug_" files are augmented copies that cannot be traced
# back to their originals, so they could put copies of test photos into training.
RICE_LEAF_ROOT = Path(os.environ.get("RICE_LEAF_DIR", "data/rice_leaf"))
RICE_LEAF_TO_ID = {
    "healthy_rice_leaf": "rice_healthy",
    "bacterial_leaf_blight": "rice_bacterial_leaf_blight",
    "brown_spot": "rice_brown_spot",
    "leaf_blast": "rice_blast",
    "leaf_scald": "rice_leaf_scald",
    "sheath_blight": "rice_sheath_blight",
}

# More paddy photos (Hugging Face mirrors made by the AgML project, all CC BY 4.0), unpacked by
# unpack_hf.py: Sethy et al. 2020 (Odisha, India), Dhan-Shomadhan (Bangladesh), a rice bacterial and
# fungal disease set (Bangladesh) and Shakeel 2025. See unpack_hf.py for the label mapping.
PADDY_EXTRA_ROOT = Path(os.environ.get("PADDY_EXTRA_DIR", "data/hf_img"))

# Vegetables and pulses grown in Uttar Pradesh, plus more wheat, paddy, sugarcane and potato photos:
# open Hugging Face collections unpacked by unpack_more.py (see its SOURCES for each collection,
# its licence and the label mapping). Classes with too few photos to learn (onion purple blotch,
# 18 photos) are not in this list.
MORE_ROOT = Path(os.environ.get("MORE_DIR", "data/more_img"))
MORE_CLASSES = [
    "bottlegourd_alternaria", "bottlegourd_anthracnose",
    "bottlegourd_downy_mildew", "bottlegourd_healthy", "bottlegourd_mosaic",
    "okra_downy_mildew", "okra_healthy", "okra_leaf_curl", "okra_leaf_spot",
    "brinjal_healthy", "brinjal_insect", "brinjal_leaf_spot", "brinjal_mosaic", "brinjal_white_mold", "brinjal_wilt",
    "cauliflower_alternaria", "cauliflower_black_rot", "cauliflower_downy_mildew", "cauliflower_healthy",
    "cauliflower_insect",
    "chilli_healthy", "chilli_leaf_curl", "chilli_leaf_spot", "chilli_powdery_mildew",
    "onion_healthy", "onion_iris_yellow_spot", "onion_leaf_blight",
    "squash_bacterial_leaf_spot", "squash_downy_mildew", "squash_healthy", "squash_mosaic",
    "luffa_alternaria", "luffa_angular_leaf_spot", "luffa_healthy", "luffa_insect", "luffa_mosaic",
    "radish_alternaria", "radish_downy_mildew", "radish_flea_beetle", "radish_healthy", "radish_mosaic",
    "blackgram_healthy", "blackgram_leaf_crinkle", "blackgram_leaf_spot", "blackgram_powdery_mildew",
    "blackgram_yellow_mosaic",
]
# Not used: bottle gourd angular leaf spot (14 photos, too few to learn or test).
# Not used: the cucumber collection (unpack_more.py "cucumber") is 960 photos per class, mostly
# augmented copies of about 1280 originals that cannot be told apart, so copies would land in both
# training and test.
# Not used: the lentil collection (unpack_more.py "lentil") holds only 224x224 augmented copies with
# stretched, streaky edges, taken from a distance; a model would learn the streaks.

# The first model had only the 38 PlantVillage classes; cached features from then use this order.
LEGACY_CLASSES = sorted(PV_TO_ID.values())
CLASSES = sorted(set(PV_TO_ID.values()) | set(WHEAT_TO_ID.values()) | set(SUGARCANE_TO_ID.values())
                 | set(RICE_LEAF_TO_ID.values()) | set(MORE_CLASSES))
INDEX = {c: i for i, c in enumerate(CLASSES)}
IMG_EXT = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def plantdoc(split: str) -> tuple[list[str], list[int]]:
    paths, ys = [], []
    for folder, cid in PD_TO_ID.items():
        d = PD_ROOT / split / folder
        for p in sorted(d.iterdir()) if d.exists() else []:
            if p.suffix.lower() in IMG_EXT and p.stat().st_size > 1000:
                paths.append(str(p))
                ys.append(INDEX[cid])
    return paths, ys


def plantvillage() -> tuple[list[str], list[int]]:
    paths, ys = [], []
    for folder, cid in PV_TO_ID.items():
        for p in sorted((PV_ROOT / folder).iterdir()):
            if p.suffix.lower() in IMG_EXT:
                paths.append(str(p))
                ys.append(INDEX[cid])
    return paths, ys


def _folders(root: Path, mapping: dict[str, str]) -> tuple[list[str], list[int]]:
    paths, ys = [], []
    for folder, cid in mapping.items():
        for p in sorted((root / folder).iterdir()):
            if p.suffix.lower() in IMG_EXT and p.stat().st_size > 1000:
                paths.append(str(p))
                ys.append(INDEX[cid])
    return paths, ys


def wheat() -> tuple[list[str], list[int]]:
    return _folders(WHEAT_ROOT, WHEAT_TO_ID)


def sugarcane() -> tuple[list[str], list[int]]:
    return _folders(SUGARCANE_ROOT, SUGARCANE_TO_ID)


def _hf_extra(prefix: str) -> tuple[list[str], list[str], list[str], list[str]]:
    """Photos unpacked by unpack_hf.py whose class id starts with `prefix`, as (paths, class ids,
    groups, sources). A group holds photos that are copies or crops of one original. Left out:
    Shakeel photos that are copies of Sethy photos, and labels the app has no class for."""
    import csv

    paths, ys, groups, sources = [], [], [], []
    with open(PADDY_EXTRA_ROOT / "index.csv") as fh:
        for r in csv.DictReader(fh):
            if not r["class_id"].startswith(prefix) or (r["source"] == "shakeel" and r["group"].startswith("sethy:")):
                continue
            paths.append(str(PADDY_EXTRA_ROOT / r["source"] / r["class_id"] / Path(r["path"]).name))
            ys.append(r["class_id"])
            groups.append(r["group"])
            sources.append(r["source"])
    return paths, ys, groups, sources


def paddy_extra() -> tuple[list[str], list[str], list[str], list[str]]:
    """The extra paddy photos (Sethy, Dhan-Shomadhan, bacterial/fungal set, Shakeel)."""
    return _hf_extra("rice_")


def sugarcane_extra() -> tuple[list[str], list[str], list[str], list[str]]:
    """The extra sugarcane photos (Shikalgar 2024, Thite 2023): rust, healthy and yellow leaf only."""
    return _hf_extra("sugarcane_")


def more(crop: str) -> tuple[list[str], list[str], list[str], list[str]]:
    """Photos unpacked by unpack_more.py for one crop (class ids starting with `crop`_), as
    (paths, class ids, groups, sources). Classes not in CLASSES are left out."""
    import csv

    paths, ys, groups, sources = [], [], [], []
    with open(MORE_ROOT / "index.csv") as fh:
        for r in csv.DictReader(fh):
            if r["class_id"].split("_")[0] != crop or r["class_id"] not in INDEX:
                continue
            paths.append(str(MORE_ROOT / Path(r["path"]).relative_to("data/more_img")))
            ys.append(r["class_id"])
            groups.append(r["group"])
            sources.append(r["source"])
    return paths, ys, groups, sources


def rice_leaf() -> tuple[list[str], list[int], list[str]]:
    """Original rice leaf close-ups, with a capture-minute id (from the file name or the photo's EXIF)."""
    from PIL import Image

    paths, ys, sessions = [], [], []
    for folder, cid in RICE_LEAF_TO_ID.items():
        for p in sorted((RICE_LEAF_ROOT / "rice_leaves" / folder / "images").iterdir()):
            if p.suffix.lower() not in IMG_EXT or p.name.startswith("aug_"):
                continue
            try:
                with Image.open(p) as im:
                    if im.size == (224, 224):  # augmented copy
                        continue
                    exif = im.getexif()
                    stamp = exif.get(306) or exif.get_ifd(0x8769).get(36867)
            except OSError:  # one file in the set is not a readable image
                continue
            m = re.search(r"(20\d{6})_(\d{4})", p.name)
            if m:
                session = f"{m.group(1)}_{m.group(2)}"
            elif stamp:
                session = stamp[:16].replace(":", "").replace(" ", "_")
            else:
                session = f"{folder}/{p.name}"
            paths.append(str(p))
            ys.append(INDEX[cid])
            sessions.append(session)
    return paths, ys, sessions
