"""Check an exported model the way the app uses it: photo + mirror image, the farmer's crop, and the
same rules as src/lib/diagnose.ts. Reports, per field-photo test set: how often the app answers,
how often that answer is right, how often it says "Very likely" and is right, what happens when the
wrong crop is picked (and whether the app then names the right crop), and how often photos that are
not crops at all (held-out COCO photos: people, vehicles, rooms, animals, food) get "not a crop photo".

Usage: python eval_app.py [export dir]   (default: export; needs crop-disease-fp32.onnx, meta.json, eval_sets.npz)
"""
import json
import re
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps

from features import MEAN, STD, center_crop, load_rgb
from labels import CLASSES, plantdoc

EXPORT = Path(sys.argv[1] if len(sys.argv) > 1 else "export")
APP = Path(__file__).resolve().parent.parent
catalog = (APP / "src/data/catalog.ts").read_text()


def ts_list(name):
    body = re.search(rf"export const {name}: CropId\[\] = \[(.*?)\]", catalog, re.S).group(1)
    return re.findall(r"'(\w+)'", body)


PHOTO_CROPS, SINGLE, TRIAL = ts_list("PHOTO_CROPS"), set(ts_list("SINGLE_DISEASE_CROPS")), set(ts_list("TRIAL_CROPS"))
CROP_OF = np.array([c.split("_")[0] for c in CLASSES])
meta = json.loads((EXPORT / "meta.json").read_text())
assert meta["classes"] == CLASSES, "meta.json was made with another class list"
sess = ort.InferenceSession(str(EXPORT / "crop-disease-fp32.onnx"))


def tensor(img):
    return ((np.asarray(img, np.float32) / 255.0 - MEAN) / STD).transpose(2, 0, 1)


def contrast(img):
    """Standard deviation of brightness (0-1), as src/lib/model.ts brightnessSpread."""
    a = np.asarray(img, np.float32) / 255.0
    return float((a @ np.array([0.299, 0.587, 0.114], np.float32)).std())


def run(images, batch=32):
    """Average of the photo and its mirror image, as the app does; similarity and contrast are folded
    into one 'S' (contrast below the floor counts as no similarity). Also returns the leaf score L."""
    P, S, L = [], [], []
    for i in range(0, len(images), batch):
        views, low = [], []
        for img in images[i:i + batch]:
            c = center_crop(img)
            views += [tensor(c), tensor(ImageOps.mirror(c))]
            low.append(contrast(c) < meta.get("minContrast", 0))
        p, s, leaf = sess.run(["probs", "sim", "leaf"], {"input": np.stack(views).astype(np.float32)})
        P.append(p.reshape(-1, 2, p.shape[1]).mean(1))
        S.append(np.where(low, -1.0, s.reshape(-1, 2).mean(1)))
        L.append(leaf.reshape(-1, 2).mean(1))
    return np.concatenate(P), np.concatenate(S), np.concatenate(L)


def bands(crop):
    return meta.get("cropBands", {}).get(crop, meta["bands"])


MODEL_CROPS = sorted(set(CROP_OF))


def diagnose(p, sim, crop, leaf=np.inf):
    """Same rules as src/lib/diagnose.ts. Returns (status, class index or None, confidence); with the
    photo looking like another crop the class index is that crop's (status as for that crop)."""
    if sim == -1.0:  # contrast below the floor
        return "unsure", None, 0.0
    if leaf < meta.get("photoCheckFloor", -np.inf):
        return "not_a_crop", None, 0.0
    if sim < meta["similarityFloor"]:
        return "unsure", None, 0.0
    if crop in SINGLE:
        return for_crop(p, crop)
    # Clearly another crop (even if the picked crop has a little probability): answer for that crop.
    if "otherCropMin" in meta:
        m, other = max((p[CROP_OF == c].sum(), c) for c in MODEL_CROPS if c != crop)
        if m >= meta["otherCropMin"]:
            return for_crop(p, other)
    if p[CROP_OF == crop].sum() < meta.get("cropMassFloors", {}).get(crop, meta["cropMassFloor"]):
        return "not_this_crop", None, 0.0
    return for_crop(p, crop)


def for_crop(p, crop):
    idx = np.flatnonzero(CROP_OF == crop)
    if crop in SINGLE:
        q = p[idx[0]]
        return ("disease" if q >= meta["singleDiseaseMin"] else "not_detected"), idx[0], q
    mass = p[idx].sum()
    q = p[idx] / mass
    k, top = idx[q.argmax()], q.max()
    if top < bands(crop)["medium"]:
        return "unsure", k, top
    return ("healthy" if CLASSES[k].endswith("_healthy") else "disease"), k, top


def evaluate(name, images, ys, sources=None):
    P, S, L = run(images)
    if sources is not None and len(np.unique(sources)) > 1:  # also per photo collection
        for s in np.unique(sources):
            m = sources == s
            summary(f"  {s}", P[m], S[m], L[m], ys[m])
    summary(name, P, S, L, ys)


def summary(name, P, S, L, ys):
    n = answered = right = high = high_right = unsure = refused = wrong_confident = named_crop = 0
    for p, sim, leaf, y in zip(P, S, L, ys):
        crop = CROP_OF[y]
        if crop not in PHOTO_CROPS:
            continue
        n += 1
        status, k, conf = diagnose(p, sim, crop, leaf)
        if status in ("disease", "healthy", "not_detected"):
            answered += 1
            ok = (k == y) if status != "not_detected" else (k != y)
            right += ok
            if conf >= bands(crop)["high"] and crop not in TRIAL:  # the app never says "Very likely" for these
                high += 1
                high_right += ok
        elif status == "unsure":
            unsure += 1
        elif status == "not_a_crop":
            refused += 1
        # The farmer picked another crop: the app should answer for the crop in the photo, or not at all.
        others = [c for c in PHOTO_CROPS if c != crop and c not in SINGLE]
        st, k2, _ = diagnose(p, sim, others[y % len(others)], leaf)
        if st in ("disease", "healthy"):
            if CROP_OF[k2] == crop:
                named_crop += 1
            else:
                wrong_confident += 1
    print(f"{name:10s} {n:5d} photos | answers {answered / n:4.0%}, right {right / max(1, answered):5.1%} | "
          f"'Very likely' {high / n:4.0%}, right {high_right / max(1, high):5.1%} | 'Not sure' {unsure / n:4.0%} | "
          f"'not a crop' {refused / n:4.1%} | right overall {right / n:5.1%} | wrong crop picked: names the right crop "
          f"{named_crop / n:4.0%}, answers for another {wrong_confident / n:4.1%}", flush=True)


print(f"model {EXPORT}: similarity floor {meta['similarityFloor']}, bands {meta['bands']}, "
      f"per crop {meta.get('cropBands', {})}, crop-mass floor {meta['cropMassFloor']}")
sets = np.load(EXPORT / "eval_sets.npz")
pd_paths, pd_y = plantdoc("test")
evaluate("plantdoc", [load_rgb(p) for p in pd_paths], np.array(pd_y))
for key in sorted(k for k in sets.files if k.startswith("paths_") and k != "paths_not_crops"):
    name = key[len("paths_"):]
    evaluate(name, [load_rgb(p) for p in sets[key]], sets[f"y_{name}"],
             sets[f"sources_{name}"] if f"sources_{name}" in sets else None)

# Photos that are not crops: the held-out part of the COCO photos (never used for training the check).
if "paths_not_crops" in sets:
    P, S, L = run([load_rgb(p) for p in sets["paths_not_crops"]])
    for crop in ("wheat", "rice", "sugarcane", "tomato", "bottlegourd"):
        st = [diagnose(p, s, crop, l)[0] for p, s, l in zip(P, S, L)]
        print(f"COCO, crop={crop:11s}: 'not a crop' {st.count('not_a_crop') / len(st):5.1%}, "
              f"any refusal {sum(x in ('not_a_crop', 'unsure', 'not_this_crop') for x in st) / len(st):5.1%}, "
              f"gave a crop answer {sum(x in ('disease', 'healthy') for x in st) / len(st):5.1%} of {len(st)}")

# Images that are not leaves: sample photos shipped with scikit-learn, crops of them, plain colours, noise.
import sklearn.datasets
samples = sorted((Path(sklearn.datasets.__file__).parent / "images").glob("*.jpg"))
other = [load_rgb(p) for p in samples]
other += [im.crop((x, y, x + 200, y + 200)) for im in other[:] for x, y in [(0, 0), (200, 100), (400, 200), (100, 200)]]
noise = np.random.default_rng(0).integers(0, 255, (300, 300, 3), dtype=np.uint8)
other += [Image.fromarray(noise)] + [Image.new("RGB", (300, 300), c) for c in [(128, 128, 128), (20, 20, 20), (240, 230, 200)]]
other += [load_rgb(APP / "public/icon-512.png")]
P, S, L = run(other)
for crop in ("tomato", "rice", "wheat", "sugarcane"):
    statuses = [diagnose(p, s, crop, l)[0] for p, s, l in zip(P, S, L)]
    refused = sum(st in ("unsure", "not_this_crop", "not_a_crop") for st in statuses)
    print(f"not leaves, crop={crop:9s}: refused {refused} of {len(statuses)}")
