"""Cache backbone features for the wheat, sugarcane and rice leaf photos, with augmented copies.

Each file holds X (features), y (index into labels.CLASSES), src (photo index; the first row of
each photo is the un-augmented one), the class names and photo paths, and for rice leaf a
capture-minute id.
"""
import sys

import numpy as np

from features import extract
from labels import CLASSES, rice_leaf, sugarcane, wheat


def save(name, paths, ys, groups=None, *, aug_copies, seed):
    print(f"{name}: {len(paths)} photos, {aug_copies} augmented copies each", file=sys.stderr, flush=True)
    X, src = extract(paths, "mobilenet", aug_copies=aug_copies, seed=seed)
    extra = {} if groups is None else {"group": np.array(groups)[src]}
    np.savez_compressed(f"feat_{name}.npz", X=X, y=np.array(ys)[src], src=src,
                        classes=np.array(CLASSES), paths=np.array(paths), **extra)


JOBS = {
    "wheat": lambda: save("wheat", *wheat(), aug_copies=1, seed=11),  # already many crops of each picture
    "sugarcane": lambda: save("sugarcane", *sugarcane(), aug_copies=4, seed=12),  # small set: more variety
    "rice_leaf": lambda: save("rice_leaf", *rice_leaf(), aug_copies=6, seed=14),  # smallest set
}
for name in sys.argv[1:] or JOBS:  # python extract_new.py [wheat sugarcane rice_leaf]
    JOBS[name]()
print("done", file=sys.stderr)
