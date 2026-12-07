"""Unified label set: the 38 PlantVillage classes, with PlantDoc folders mapped onto them."""
import os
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

CLASSES = sorted(PV_TO_ID.values())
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
