"""Download and unpack the vegetable, pulse and extra wheat/paddy/sugarcane/potato photo sets
(Hugging Face parquet mirrors made by the AgML project and InriaXagriscienceFM, all CC BY 4.0
unless noted) into JPEG folders, one parquet file at a time, deleting each file once unpacked.

Output: data/more_img/<source>/<class id>/<n>.jpg (longest side at most 768 px) and
data/more_img/index.csv with one row per photo: path, source, label_raw, class_id, orig_name, group.
Photos cut from one original (boxes of a detection set) share a group, so they never land in
both training and test.

Usage: python unpack_more.py [source ...]   (default: all; a source already in index.csv is skipped)
"""
import csv
import io
import json
import subprocess
import sys
import urllib.request
from pathlib import Path

import pyarrow.parquet as pq
from PIL import Image

OUT = Path("data/more_img")
TMP = Path("data/more_tmp")
HF = "https://huggingface.co"
MAX_SIDE = 768

# source -> (dataset, folder in the repo (only these parquet files are used), kind, label -> class id).
# Labels mapped to None are skipped. "raw" folders are used where a set also ships augmented copies.
SOURCES = {
    # --- Vegetables -----------------------------------------------------------------------------
    # Bottle gourd (lauki). Billah et al. 2025, Mendeley 10.17632/m9nmyp7r6h.1, Bangladesh.
    "lauki_billah": ("InriaXagriscienceFM/bottle_gourd_a_for_of_bottle_g_classification", "data", "cls", {
        "Alternaria_Leaf_Blight": "bottlegourd_alternaria", "Early_Alternaria_Leaf_Blight": "bottlegourd_alternaria",
        "Angular_Leaf_spot": "bottlegourd_angular_leaf_spot", "Anthracnose": "bottlegourd_anthracnose",
        "Downy_Mildew": "bottlegourd_downy_mildew", "Healthy": "bottlegourd_healthy", "Mosaic_Virus": "bottlegourd_mosaic",
        "Fungal_Damage_Leaf": None}),
    # Bottle gourd. Nirob et al. 2025 (CAIR-BGD-2025), Mendeley, Bangladesh. Leaves only.
    "lauki_nirob": ("InriaXagriscienceFM/bottle_gourd_cair_bgd_2025_annotated_for_bott_classification", "data", "cls", {
        "Anthracnose": "bottlegourd_anthracnose", "Downy Mildew": "bottlegourd_downy_mildew", "Healthy Leaf": "bottlegourd_healthy",
        "Dry Leaf": None, "Flower": None, "Immature Gourd": None, "Mature Gourd": None, "Nutrition Deficiency": None,
        "Pest Infestation": None}),
    # Okra (bhindi). Sowmiya & Thenmozhi 2024, OkraDiseaseNet, Mendeley 10.17632/nh7zk4hv8z.1, India.
    # The three fungal leaf spots are treated alike, so they are one class.
    "okra": ("Project-AgML/OkraDiseaseNet_disease_classification", "data", "cls", {
        "Alternaria Leaf Spot": "okra_leaf_spot", "Cercospora Leaf Spot": "okra_leaf_spot", "Phyllosticta leaf spot": "okra_leaf_spot",
        "Downy Mildew": "okra_downy_mildew", "Healthy": "okra_healthy", "Leaf curly virus": "okra_leaf_curl"}),
    # Brinjal (baingan). Howlader et al. 2025, Mendeley 10.17632/d3ypkphghb.2, Bangladesh. Raw photos only.
    "brinjal": ("Project-AgML/eggplant_disease_classification", "raw", "cls", {
        "Healthy Leaf": "brinjal_healthy", "Insect Pest Disease": "brinjal_insect", "Leaf Spot Disease": "brinjal_leaf_spot",
        "Mosaic Virus Disease": "brinjal_mosaic", "White Mold Disease": "brinjal_white_mold", "Wilt Disease": "brinjal_wilt"}),
    # Cauliflower (phool gobhi). VegNet, Sara et al. 2022, Mendeley, Bangladesh. Raw photos only.
    "cauli_vegnet": ("Project-AgML/VegNet_cauliflower_disease_classification", "raw", "cls", {
        "Black Rot": "cauliflower_black_rot", "Downy Mildew": "cauliflower_downy_mildew", "Disease Free": "cauliflower_healthy",
        "No disease": "cauliflower_healthy", "Bacterial spot rot": None}),
    # Cauliflower. Durjoy et al. 2025, Mendeley 10.17632/x995snz7p3.1, Bangladesh.
    "cauli_durjoy": ("Project-AgML/cauliflower_leaf_disease_classification", "data", "cls", {
        "Black Rot": "cauliflower_black_rot", "Healthy": "cauliflower_healthy", "Insect Hole": "cauliflower_insect"}),
    # Cauliflower leaves from Ikteshad et al. 2025 (Comprehensive Vegetable Leaf Disease), Mendeley, Bangladesh.
    "cauli_ikteshad": ("InriaXagriscienceFM/comprehensive_vegetable_leaf_disease_men_classification", "data", "cls", {
        "Cauliflower Alternaria leaf spot": "cauliflower_alternaria", "Cauliflower Healthy leaf": "cauliflower_healthy",
        **{k: None for k in [
            "Broccoli Alternaria black spot", "Broccoli Black rot", "Broccoli Health leaf", "Cabbage Alternaria leaf spot",
            "Cabbage Damaged by white butterfly", "Cabbage Grey mould disease", "Cabbage Healthy leaf", "Cabbage Tip burn",
            "Cauliflower Alternaria Curd  spot", "Cauliflower Bacterial soft rot", "Cauliflower Yellow virus",
            "Turnip Alternaria leaf spot", "Turnip Black rot", "Turnip Healthy leaf"]}}),
    # Chilli (mirch). Aishwarya & Reddy 2024 (COLD), Mendeley 10.17632/tf9dtfz9m6.2, India. Raw photos only.
    "chilli": ("Project-AgML/COLD_chili_leaf_disease_classification", "raw", "cls", {
        "cercospora": "chilli_leaf_spot", "healthy": "chilli_healthy", "mites_and_trips": "chilli_leaf_curl",
        "powdery mildew": "chilli_powdery_mildew", "nutritional": None}),
    # Onion (pyaz). Aishwarya & Reddy 2024 (COLD), Mendeley 10.17632/7nxxn4gj5s.2, India. Raw photos only.
    "onion": ("Project-AgML/COLD_onion_leaf_disease_classification", "raw", "cls", {
        "Iris yellow virus": "onion_iris_yellow_spot", "Stemphylium leaf blight and collectrichum leaf blight": "onion_leaf_blight",
        "healthy": "onion_healthy", "purple blotch": "onion_purple_blotch"}),
    # Pumpkin (kaddu). Rashid et al. 2024, Mendeley 10.17632/wtxcw8wpxb.1, Bangladesh. The app's crop "squash".
    "pumpkin": ("InriaXagriscienceFM/pumpkin_squash_pumkindiseases_classification", "data", "cls", {
        "Bacterial Leaf Spot": "squash_bacterial_leaf_spot", "Downy Mildew": "squash_downy_mildew", "Healthy Leaf": "squash_healthy",
        "Mosaic Disease": "squash_mosaic", "Powdery_Mildew": "squash_powdery_mildew"}),
    # Sponge / ridge gourd (tori, torai). Sheikh et al., field photos, Bangladesh, October 2023.
    "luffa": ("Project-AgML/Luffa_disease_classification", "data", "cls", {
        "Alternaria": "luffa_alternaria", "Angular Spot": "luffa_angular_leaf_spot", "Fresh": "luffa_healthy",
        "Holed": "luffa_insect", "Mosaic Virus": "luffa_mosaic"}),
    # Cucumber (kheera). Sultana et al. 2022, Mendeley 10.17632/y6d3z6f8z9.1, Bangladesh (licence not given
    # on the mirror; Mendeley Data's default is CC BY 4.0). Leaves only; fruit classes are left out.
    "cucumber": ("Project-AgML/cucumber_disease_classification", "data", "cls", {
        "Anthracnose": "cucumber_anthracnose", "Bacterial_Wilt": "cucumber_bacterial_wilt", "Downy_Mildew": "cucumber_downy_mildew",
        "Fresh_Leaf": "cucumber_healthy", "Gummy_Stem_Blight": "cucumber_gummy_stem_blight",
        "Belly_Rot": None, "Fresh_Cucumber": None, "Pythium_Fruit_Rot": None}),
    # Radish (mooli). Rashid et al. 2024, Mendeley, Bangladesh.
    "radish": ("Project-AgML/radish_leaf_disease_classification", "data", "cls", {
        "Black leaf spot": "radish_alternaria", "Downey mildew": "radish_downy_mildew", "Fresh leaf": "radish_healthy",
        "Mosaic virus": "radish_mosaic", "flea beetle": "radish_flea_beetle"}),
    # --- Pulses -----------------------------------------------------------------------------------
    # Urad (black gram). Talasila et al. 2022, Mendeley 10.17632/zfcv9fmrgv.3, India.
    "urad_talasila": ("Project-AgML/blackgram_plant_leaf_disease_classification", "data", "cls", {
        "anthracnose": "blackgram_leaf_spot", "healthy": "blackgram_healthy", "leaf_crinckle": "blackgram_leaf_crinkle",
        "powdery_mildew": "blackgram_powdery_mildew", "yellow_mosaic": "blackgram_yellow_mosaic"}),
    # Urad. Shoib et al. 2024, Mendeley 10.17632/z55yrbmn2d.3, Bangladesh.
    "urad_shoib": ("Project-AgML/black_gram_disease_classification", "data", "cls", {
        "Cercospora leaf spot": "blackgram_leaf_spot", "Healthy": "blackgram_healthy", "Leaf Crinkle": "blackgram_leaf_crinkle",
        "Yellow Mosaic": "blackgram_yellow_mosaic", "Insect": None}),
    # Masoor (lentil). Mahamud & Tapos 2024, Mendeley 10.17632/7vb77bz2st.2, Bangladesh.
    "lentil": ("Project-AgML/lentil_disease_classification", "data", "cls", {
        "Ascochyta blight": "lentil_ascochyta_blight", "Lentil Rust": "lentil_rust", "Normal": "lentil_healthy",
        "Powdery Mildew": "lentil_powdery_mildew"}),
    # --- More photos for crops the app already has -------------------------------------------------
    # Sugarcane. Kolase & Jadhav 2025, Mendeley 10.17632/69s3nh72rr.1, India. "White leaf" has no class.
    "cane_kolase": ("InriaXagriscienceFM/sugarcane_disease_mendeley_classification", "data", "cls", {
        "Normal leaf": "sugarcane_healthy", "Red rot": "sugarcane_red_rot", "White leaf": None}),
    # Paddy. IoT-RiceMobileNet field photos, Bangladesh, Aman 2025 season (Zenodo 10.5281/zenodo.21140529).
    "rice_bd2025": ("Project-AgML/rice_leaf_disease_classification_bd", "data", "cls", {
        "bacterial_leaf_blight": "rice_bacterial_leaf_blight", "brown_spot": "rice_brown_spot", "healthy": "rice_healthy",
        "leaf_blast": "rice_blast", "leaf_scald": "rice_leaf_scald", "narrow_brown_spot": None}),
    # Paddy. Rifat et al. 2024, Mendeley 10.17632/vwv3nry3wr.1, Bangladesh. Raw photos only.
    "rice_rifat": ("Project-AgML/rice_disease_classification_bangladesh", "raw", "cls", {
        "Healthy": "rice_healthy", "Leaf scald": "rice_leaf_scald", "Leaf Scald": "rice_leaf_scald", "Rice Blast": "rice_blast",
        "Insect": None, "Rice": None, "Rice Leaffolder": None, "Rice Stripes": None, "Rice Tungro": None}),
    # Wheat powdery mildew. Önler & Köycü 2024, Zenodo 10.5281/zenodo.13137587, Türkiye. Boxes cut out.
    "wheat_onler": ("InriaXagriscienceFM/bread_wheat_wheat_powdery_mildew_detection", "data", "det", {"*": "wheat_powdery_mildew"}),
    # Potato. Shabrina et al. 2023, "Potato Leaf Disease Dataset in Uncontrolled Environment",
    # Mendeley 10.17632/ptz377bwb8.1, Indonesia. Only late blight and healthy map onto the app's classes.
    "potato_shabrina": ("Project-AgML/potato_leaf_disease_classification", "data", "cls", {
        "Phytopthora": "potato_late_blight", "Healthy": "potato_healthy",
        "Bacteria": None, "Fungi": None, "Nematode": None, "Pest": None, "Virus": None}),
}


def parquet_files(dataset: str, folder: str) -> list[str]:
    url = f"{HF}/api/datasets/{dataset}/tree/main/{folder}?recursive=true"
    tree = json.load(urllib.request.urlopen(url, timeout=120))
    return sorted(x["path"] for x in tree if x["type"] == "file" and x["path"].endswith(".parquet"))


def card_names(dataset: str, folder: str) -> list[str]:
    """Class names from the dataset card, for mirrors whose parquet files store bare label numbers.
    The card lists them per config (named after the folder, "default" for data/)."""
    import re

    card = urllib.request.urlopen(f"{HF}/datasets/{dataset}/raw/main/README.md", timeout=120).read().decode()
    info = card.split("dataset_info:", 1)[1].split("\n---", 1)[0]
    config = "default" if folder == "data" else folder
    blocks = re.split(r"\n- config_name: ", info)
    block = next((b for b in blocks if b.startswith(config + "\n")), info)
    names = block.split("names:", 1)[1].split("splits:", 1)[0]
    pairs = re.findall(r"'(\d+)': (.+)", names)
    return [v.strip().strip("'\"") for _, v in sorted(pairs, key=lambda p: int(p[0]))]


def download(dataset: str, path: str) -> Path:
    TMP.mkdir(parents=True, exist_ok=True)
    out = TMP / Path(path).name
    for _ in range(4):
        r = subprocess.run(["curl", "-sSfL", "--retry", "3", "-o", str(out), f"{HF}/datasets/{dataset}/resolve/main/{path}"])
        if r.returncode == 0:
            return out
    raise RuntimeError(f"could not download {dataset}/{path}")


def save(img: Image.Image, path: Path) -> None:
    img = img.convert("RGB")
    img.thumbnail((MAX_SIDE, MAX_SIDE))
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, quality=90)


def boxes_of(row) -> list[tuple[float, float, float, float]]:
    """Bounding boxes (x, y, w, h in pixels) from a detection row, whatever the mirror calls them."""
    objs = row.get("objects") or {}
    if isinstance(objs, list):  # list of dicts
        return [tuple(o["bbox"]) for o in objs]
    return [tuple(b) for b in objs.get("bbox", [])]


def unpack(source: str, rows_out: list[dict]) -> None:
    dataset, folder, kind, mapping = SOURCES[source]
    n = 0
    for path in parquet_files(dataset, folder):
        local = download(dataset, path)
        f = pq.ParquetFile(local)
        hf = json.loads(f.schema_arrow.metadata[b"huggingface"])["info"]["features"]
        names = (hf["label"].get("names") or card_names(dataset, folder)) if kind == "cls" else None
        for g in range(f.metadata.num_row_groups):
            for r in f.read_row_group(g).to_pylist():
                orig = Path(r["image"].get("path") or f"{source}-{n}").stem
                group = f"{source}:{orig}"
                if kind == "cls":
                    raw = names[r["label"]]
                    if raw not in mapping:
                        raise KeyError(f"{source}: label {raw!r} has no entry in SOURCES")
                    cls = mapping[raw]
                    if cls is None:
                        continue
                    out = OUT / source / cls / f"{n:05d}.jpg"
                    if not out.exists():
                        save(Image.open(io.BytesIO(r["image"]["bytes"])), out)
                    rows_out.append({"path": str(out), "source": source, "label_raw": raw, "class_id": cls,
                                     "orig_name": orig, "group": group})
                    n += 1
                else:  # detection: cut out each box with a margin, so the spot and some leaf around it show
                    img = Image.open(io.BytesIO(r["image"]["bytes"])).convert("RGB")
                    W, H = img.size
                    cls = mapping["*"]
                    for k, (x, y, w, h) in enumerate(boxes_of(r)):
                        if w < 48 or h < 48:
                            continue
                        side = max(w, h) * 1.3
                        cx, cy = x + w / 2, y + h / 2
                        box = (max(0, cx - side / 2), max(0, cy - side / 2), min(W, cx + side / 2), min(H, cy + side / 2))
                        out = OUT / source / cls / f"{n:05d}.jpg"
                        if not out.exists():
                            save(img.crop(tuple(round(v) for v in box)), out)
                        rows_out.append({"path": str(out), "source": source, "label_raw": f"box{k}", "class_id": cls,
                                         "orig_name": orig, "group": group})
                        n += 1
        local.unlink()
        print(f"  {source}: {path} done, {n} photos so far", flush=True)
    print(f"{source}: {n} photos", flush=True)


def main():
    index = OUT / "index.csv"
    rows = list(csv.DictReader(open(index))) if index.exists() else []
    done = {r["source"] for r in rows}
    for source in sys.argv[1:] or list(SOURCES):
        if source in done:
            print(f"{source}: already unpacked, skipped")
            continue
        new: list[dict] = []
        try:
            unpack(source, new)
        except Exception as e:  # one broken mirror should not stop the rest
            print(f"{source}: FAILED: {e}", flush=True)
            continue
        rows += new
        OUT.mkdir(parents=True, exist_ok=True)
        with open(index, "w", newline="") as fh:  # written after every source, so a stop loses little
            w = csv.DictWriter(fh, fieldnames=["path", "source", "label_raw", "class_id", "orig_name", "group"])
            w.writeheader()
            w.writerows(rows)


if __name__ == "__main__":
    main()
