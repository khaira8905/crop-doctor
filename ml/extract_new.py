"""Cache backbone features for the wheat, sugarcane and rice leaf photos, with augmented copies.

Each file holds X (features), y (index into labels.CLASSES), src (photo index; the first row of
each photo is the un-augmented one), the class names and photo paths, and for rice leaf a
capture-minute id.
"""
import sys
from pathlib import Path

import numpy as np

from features import extract
from labels import CLASSES, more, paddy_extra, rice_leaf, sugarcane, sugarcane_extra, wheat


def save(name, paths, ys, groups=None, *, aug_copies, seed):
    print(f"{name}: {len(paths)} photos, {aug_copies} augmented copies each", file=sys.stderr, flush=True)
    X, src = extract(paths, "mobilenet", aug_copies=aug_copies, seed=seed)
    extra = {} if groups is None else {"group": np.array(groups)[src]}
    np.savez_compressed(f"feat_{name}.npz", X=X, y=np.array(ys)[src], src=src,
                        classes=np.array(CLASSES), paths=np.array(paths), **extra)


def save_named(name, paths, labels, groups, sources, *, aug_copies, seed):
    """Like save(), for sets whose labels are class-id strings, possibly not (yet) in CLASSES:
    y indexes this file's own `classes` list."""
    print(f"{name}: {len(paths)} photos, {aug_copies} augmented copies each", file=sys.stderr, flush=True)
    classes = sorted(set(labels))
    X, src = extract(paths, "mobilenet", aug_copies=aug_copies, seed=seed)
    y = np.array([classes.index(c) for c in labels])
    np.savez_compressed(f"feat_{name}.npz", X=X, y=y[src], src=src, classes=np.array(classes),
                        paths=np.array(paths), group=np.array(groups)[src], source=np.array(sources)[src])


JOBS = {
    "paddy_extra": lambda: save_named("paddy_extra", *paddy_extra(), aug_copies=2, seed=15),
    "sugarcane_extra": lambda: save_named("sugarcane_extra", *sugarcane_extra(), aug_copies=2, seed=16),
    "wheat": lambda: save("wheat", *wheat(), aug_copies=1, seed=11),  # already many crops of each picture
    "sugarcane": lambda: save("sugarcane", *sugarcane(), aug_copies=4, seed=12),  # small set: more variety
    "rice_leaf": lambda: save("rice_leaf", *rice_leaf(), aug_copies=6, seed=14),  # smallest set
}
# Photos unpacked by unpack_more.py, one file per crop: vegetables and pulses, and more wheat, paddy,
# sugarcane and potato field photos. Smaller sets get more augmented copies.
MORE_CROPS = {"wheat": 1, "rice": 3, "sugarcane": 3, "potato": 3, "bottlegourd": 2, "okra": 2, "brinjal": 2,
              "cauliflower": 2, "chilli": 4, "onion": 3, "squash": 2, "luffa": 2, "radish": 2,
              "blackgram": 2}
for i, (crop, copies) in enumerate(MORE_CROPS.items()):
    JOBS[f"more_{crop}"] = (lambda c=crop, k=copies, s=20 + i: save_named(f"more_{c}", *more(c), aug_copies=k, seed=s))
# Photos that are not crops (get_not_crops.py), for the "not a crop photo" check.
JOBS["coco"] = lambda: (lambda paths: np.savez_compressed(
    "feat_coco.npz", X=extract(paths, "mobilenet", aug_copies=0, seed=1)[0], paths=np.array(paths)))(
    sorted(str(p) for p in Path("data/coco").glob("*.jpg")))
# paddy_extra is only for experiments (train_head.py does not use it): run it by name.
for name in sys.argv[1:] or [n for n in JOBS if n != "paddy_extra"]:  # python extract_new.py [wheat sugarcane ...]
    JOBS[name]()
print("done", file=sys.stderr)
