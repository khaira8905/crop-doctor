"""Photos that are not crops, for teaching the model to say "this is not a crop photo".

Downloads the first shard of the COCO 2017 validation photos (the Hugging Face mirror
detection-datasets/coco, 2476 photos of people, vehicles, animals, rooms, food and street scenes)
and keeps the photos with no plant or fruit in them: none of banana, apple, orange, broccoli,
carrot, potted plant or vase. The rest go to data/coco/<image id>.jpg (longest side 640 px).

COCO: Lin et al. 2014, cocodataset.org. The photos are from Flickr under their owners' Creative
Commons licences; the app ships none of them, only a small classifier trained on their features.

Usage: python get_not_crops.py, then python extract_new.py coco
"""
import io
import subprocess
from pathlib import Path

import pyarrow.parquet as pq
from PIL import Image

URL = ("https://huggingface.co/datasets/detection-datasets/coco/resolve/main/data/"
       "val-00000-of-00002-c4f2e391ee4aba11.parquet")
TMP = Path("data/coco_val0.parquet")
OUT = Path("data/coco")
# COCO category numbers (0-79) for things that are plants or fruit, or often hold plants.
PLANT_LIKE = {46, 47, 49, 50, 51, 58, 75}  # banana, apple, orange, broccoli, carrot, potted plant, vase

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    if not TMP.exists():
        subprocess.run(["curl", "-sSfL", "--retry", "4", "-o", str(TMP), URL], check=True)
    f = pq.ParquetFile(TMP)
    kept = 0
    for i in range(f.num_row_groups):
        for r in f.read_row_group(i, columns=["image_id", "image", "objects"]).to_pylist():
            if PLANT_LIKE & set(r["objects"]["category"]):
                continue
            im = Image.open(io.BytesIO(r["image"]["bytes"])).convert("RGB")
            im.thumbnail((640, 640))
            im.save(OUT / f"{r['image_id']}.jpg", quality=90)
            kept += 1
    TMP.unlink()
    print(f"kept {kept} photos with no plants in {OUT}")
