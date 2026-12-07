"""Unpack the extra paddy and sugarcane photo sets (Hugging Face parquet files, AgML mirrors) into JPEG folders.

Output: data/hf_img/<source>/<class id>/<n>.jpg (longest side at most 1024 px) and
data/hf_img/index.csv with one row per photo: path, source, label_raw, class_id, orig_name,
group (photos that are copies or crops of one original share a group), background, split.

Download first (see README, "Retrain the model"), then: python unpack_hf.py
"""
import csv
import io
import json
import re
from pathlib import Path

import pyarrow.parquet as pq
from PIL import Image

HF = Path("data/hf")
OUT = Path("data/hf_img")

BLB, BLAST, BROWN, TUNGRO = "rice_bacterial_leaf_blight", "rice_blast", "rice_brown_spot", "rice_tungro"
SCALD, SHEATH, HEALTHY = "rice_leaf_scald", "rice_sheath_blight", "rice_healthy"

# source name -> (folder under data/hf, label name -> class id). Labels mapped to None are kept in
# the index (as "other paddy problems") but have no class in the app.
SOURCES = {
    # Sethy et al. 2020, Western Odisha, India. CC BY 4.0.
    "sethy": ("rice_leaf_disease_classification_india",
              {"Bacterialblight": BLB, "Blast": BLAST, "Brownspot": BROWN, "Tungro": TUNGRO}),
    # Dhan-Shomadhan, Bangladesh, field and white backgrounds. CC BY 4.0. (Some labels are misspelt.)
    "dhan": ("Dhan-Shomadhan_rice_leaf_disease_classification",
             {"Brown Spot": BROWN, "Browon Spot": BROWN, "Leaf Scaled": SCALD, "Rice Blast": BLAST,
              "Rice Tungro": TUNGRO, "Rice Turgro": TUNGRO, "Shath Blight": SHEATH, "Sheath Blight": SHEATH}),
    # Rice leaf bacterial and fungal diseases, raw photos. CC BY 4.0.
    "bacfun": ("rice_leaf_bacterial_fungal",
               {"Bacterial Leaf Blight": BLB, "Brown Spot": BROWN, "Healthy Rice Leaf": HEALTHY,
                "Leaf Blast": BLAST, "Leaf scald": SCALD, "Sheath Blight": SHEATH,
                "Narrow Brown Leaf Spot": None, "Rice Hispa": None}),
    # Shakeel 2025 (Zenodo 10.5281/zenodo.15817084). CC BY 4.0. Partly re-uses Sethy photos.
    "shakeel": ("rice_leaf_disease_classification_2",
                {"Bacterial leaf blight": BLB, "Brown spot": BROWN, "Leaf Blast": BLAST}),
    # Sugarcane, Shikalgar et al. 2024, Maharashtra, India. CC BY 4.0. The AgML mirror was no longer
    # public on 2026-12-07. Mendeley Data 10.17632/7fbnxcbnhp ("Sugarcane Disease Dataset") has the
    # same number of photos (3,358), so it is probably the original.
    "shikalgar": ("sugarcane_disease_classification",
                  {"BrownRust": "sugarcane_rust", "Healthy Leaves": "sugarcane_healthy", "YellowLeaf": "sugarcane_yellow_leaf",
                   "Dried Leaves": None, "Mawa": None, "Mites": None, "RedSpot": None}),
    # Sugarcane, Thite et al. 2023, Maharashtra, India. CC BY 4.0. "Viral Disease" is not only mosaic: left out.
    "thite": ("sugarcane_leaf_disease_classification",
              {"BrownRust": "sugarcane_rust", "Healthy": "sugarcane_healthy", "Yellow Leaf": "sugarcane_yellow_leaf",
               "Banded Chlorosis": None, "Brown Spot": None, "Dried": None, "Grassy shoot": None,
               "Pokkah Boeng": None, "Sett Rot": None, "Smut": None, "Viral Disease": None}),
}
PADDY_SOURCES = ("sethy", "dhan", "bacfun", "shakeel")
SUGARCANE_SOURCES = ("shikalgar", "thite")

SETHY_NAME = re.compile(r"^([A-Z]+\d+)_\d+$")  # BROWNSPOT7_134 -> series BROWNSPOT7


def group_of(source: str, orig: str) -> tuple[str, str]:
    """(original photo name, group key). Sethy names are <series>_<n>; Shakeel names embed the
    original file name, which is often a Sethy name."""
    stem = Path(orig).stem
    if source == "shakeel":
        m = re.search(r"_original_(.+?)\.(jpe?g|png)_", orig, re.I)
        stem = Path(m.group(1)).stem if m else stem
    m = SETHY_NAME.match(stem.upper())
    if m and source in ("sethy", "shakeel"):
        return stem, "sethy:" + m.group(1)
    return stem, f"{source}:{stem}"


def main():
    rows = []
    for source, (folder, mapping) in SOURCES.items():
        files = sorted((HF / folder).glob("*/*.parquet"))
        if not files:
            print(f"{source}: no parquet files under {HF / folder}, left out")
            continue
        meta = json.loads(pq.read_schema(files[0]).metadata[b"huggingface"])
        names = meta["info"]["features"]["label"]["names"]
        n = 0
        for f in files:
            table = pq.read_table(f)
            for r in table.to_pylist():
                raw = names[r["label"]]
                cls = mapping[raw]
                orig, group = group_of(source, r["image"].get("path") or f"{n}")
                folder_out = OUT / source / (cls or "other")
                folder_out.mkdir(parents=True, exist_ok=True)
                path = folder_out / f"{n:05d}.jpg"
                if not path.exists():
                    img = Image.open(io.BytesIO(r["image"]["bytes"])).convert("RGB")
                    img.thumbnail((1024, 1024))
                    img.save(path, quality=92)
                rows.append({"path": str(path), "source": source, "label_raw": raw, "class_id": cls or "",
                             "orig_name": orig, "group": group, "background": r.get("background") or "",
                             "split": r.get("split") or ""})
                n += 1
        print(f"{source}: {n} photos")
    with open(OUT / "index.csv", "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)


if __name__ == "__main__":
    main()
