"""Cache backbone features for every training/test photo (with augmented copies)."""
import json
import numpy as np
from features import extract
from labels import PV_DIR, plantdoc, plantvillage

leafmap = json.load(open(PV_DIR / "leaf_grouping" / "leaf-map.json"))

# Field photos: original + 8 augmented copies each (they are scarce and closest to real use).
p, y = plantdoc("train")
X, src = extract(p, "mobilenet", aug_copies=8, seed=1)
np.savez_compressed("feat_pd_train.npz", X=X, y=np.array(y)[src], src=src)
p, y = plantdoc("test")
X, src = extract(p, "mobilenet", aug_copies=0)
np.savez_compressed("feat_pd_test.npz", X=X, y=np.array(y)[src], src=src)

# Lab photos: original + 1 augmented copy each, with a leaf-group id for leak-free splits.
p, y = plantvillage()
groups = []
for path in p:
    key = path.rsplit("/", 1)[1].split("___", 1)[-1].rsplit(".", 1)[0].lower()
    groups.append(str(leafmap.get(key, path)))
_, gid = np.unique(groups, return_inverse=True)
X, src = extract(p, "mobilenet", aug_copies=1, seed=2, log_every=8000)
np.savez_compressed("feat_pv.npz", X=X, y=np.array(y)[src], src=src, group=gid[src])
print("done")
