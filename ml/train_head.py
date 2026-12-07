"""Train the classifier head on cached features, evaluate honestly, export one ONNX model.

Splits (a photo, and any near-copy of it, is only ever in one part)
  PlantVillage (lab photos): 80/20 by leaf group, so photos of the same leaf never cross.
  PlantDoc (field photos): its own train/test split; 15% of train photos held out for
  choosing settings and calibrating confidence. The PlantDoc test set is used only for the report.
  Wheat, sugarcane, paddy (field photos): about 70/15/15 per class, by group. Photos whose
  features are nearly identical form one group (these sets contain copies), and paddy close-ups
  are also grouped by capture minute, so a burst of photos of one leaf stays in one part.

The cached PlantVillage/PlantDoc files use the original 38-class numbering (labels.LEGACY_CLASSES);
they are remapped to labels.CLASSES here.
"""
import json
import sys
from pathlib import Path

import numpy as np
import onnx
from onnx import helper, numpy_helper, TensorProto
from sklearn.neural_network import MLPClassifier

from features import mobilenet_feature_model
from labels import CLASSES, INDEX, LEGACY_CLASSES

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "export")
OUT.mkdir(exist_ok=True)
rng = np.random.default_rng(0)
CROP_OF = np.array([c.split("_")[0] for c in CLASSES])
LEGACY_TO_NEW = np.array([INDEX[c] for c in LEGACY_CLASSES])


def first_rows(src):
    """True for the first (un-augmented) row of each photo."""
    return np.r_[True, src[1:] != src[:-1]]


pv = dict(np.load("feat_pv.npz"))
pdtr = dict(np.load("feat_pd_train.npz"))
pdte = dict(np.load("feat_pd_test.npz"))
for d in (pv, pdtr, pdte):
    d["y"] = LEGACY_TO_NEW[d["y"]]

# --- PlantVillage split by leaf group (original rows only are used for evaluation) ---
groups = np.unique(pv["group"])
test_groups = set(rng.choice(groups, size=int(0.2 * len(groups)), replace=False).tolist())
pv_is_test = np.array([g in test_groups for g in pv["group"]])
first = first_rows(pv["src"])
X_pv_tr, y_pv_tr = pv["X"][~pv_is_test], pv["y"][~pv_is_test]
X_pv_te, y_pv_te = pv["X"][pv_is_test & first], pv["y"][pv_is_test & first]
del pv

# --- PlantDoc: hold out 15% of train originals (all their augmented copies) as validation ---
srcs = np.unique(pdtr["src"])
val_src = set(rng.choice(srcs, size=int(0.15 * len(srcs)), replace=False).tolist())
is_val = np.array([s in val_src for s in pdtr["src"]])
pd_first = first_rows(pdtr["src"])
X_pd_tr, y_pd_tr = pdtr["X"][~is_val], pdtr["y"][~is_val]
X_pd_val, y_pd_val = pdtr["X"][is_val & pd_first], pdtr["y"][is_val & pd_first]
X_pd_te, y_pd_te = pdte["X"], pdte["y"]


def near_copy_groups(X, threshold, base=None):
    """Group photos whose features are nearly identical (cosine similarity above threshold),
    and photos that share a base group (e.g. a field visit). Returns a group id per photo."""
    parent = np.arange(len(X))

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    def union(a, b):
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[ra] = rb

    Z = X - X.mean(0)
    Z /= np.linalg.norm(Z, axis=1, keepdims=True)
    for s in range(0, len(Z), 2048):
        ii, jj = np.nonzero(Z[s:s + 2048] @ Z.T > threshold)
        for a, b in zip(ii + s, jj):
            if a < b:
                union(a, b)
    if base is not None:
        seen = {}
        for i, g in enumerate(base):
            if g in seen:
                union(i, seen[g])
            else:
                seen[g] = i
    return np.array([find(i) for i in range(len(X))])


def group_split(groups, y, test=0.15, val=0.15):
    """'train' / 'val' / 'test' per photo. Whole groups go to one part, per class: largest groups
    first, each to the part furthest below its share, so big groups (field visits) still balance."""
    gids, inv = np.unique(groups, return_inverse=True)
    size = np.bincount(inv)
    counts = np.zeros((len(gids), len(CLASSES)), int)
    np.add.at(counts, (inv, y), 1)
    major = counts.argmax(1)
    share = {"train": 1 - test - val, "val": val, "test": test}
    gpart = np.full(len(gids), "train", dtype="<U5")
    for k in np.unique(major):
        gs = rng.permutation(np.flatnonzero(major == k))
        gs = gs[np.argsort(-size[gs], kind="stable")]
        total = size[gs].sum()
        filled = dict.fromkeys(share, 0)
        for g in gs:
            p = max(share, key=lambda p: share[p] * total - filled[p])
            gpart[g] = p
            filled[p] += size[g]
    return gpart[inv], size


# --- Wheat, sugarcane, paddy (rice leaf close-ups) ---
# (name, near-copy threshold, classes to use or None for all)
SOURCES = [
    ("wheat", 0.92, None),
    ("sugarcane", 0.95, None),
    ("rice_leaf", 0.92, None),
]
NEW = {}  # name -> {"tr": (X, y), "val": (X, y), "test": (X, y), "test_paths": paths}
for name, threshold, keep in SOURCES:
    d = np.load(f"feat_{name}.npz")
    y_all = np.array([INDEX.get(c, -1) for c in d["classes"]])[d["y"]]  # the file's own class list -> CLASSES
    assert (y_all >= 0).all(), f"feat_{name}.npz has photos of classes that are no longer used"
    src = d["src"]
    f = first_rows(src)
    assert (src[f] == np.arange(len(d["paths"]))).all()
    grp = near_copy_groups(d["X"][f], threshold, d["group"][f] if "group" in d else None)
    part_photo, sizes = group_split(grp, y_all[f])
    part = part_photo[src]
    if keep is not None:
        part = np.where(np.isin(y_all, [INDEX[c] for c in keep]), part, "skip")
    NEW[name] = {
        "tr": (d["X"][part == "train"], y_all[part == "train"]),
        "val": (d["X"][(part == "val") & f], y_all[(part == "val") & f]),
        "test": (d["X"][(part == "test") & f], y_all[(part == "test") & f]),
        "test_paths": d["paths"][src[(part == "test") & f]],
    }
    print(f"{name}: {f.sum()} photos in {len(sizes)} groups (largest {sizes.max()}); "
          + ", ".join(f"{p} {np.sum(part[f] == p)}" for p in ("train", "val", "test")), flush=True)

# Field photos are scarce and closest to real use: repeat PlantDoc so it weighs more.
REPEAT_PD = 3
X_tr = np.concatenate([X_pv_tr] + [X_pd_tr] * REPEAT_PD + [v["tr"][0] for v in NEW.values()])
y_tr = np.concatenate([y_pv_tr] + [y_pd_tr] * REPEAT_PD + [v["tr"][1] for v in NEW.values()])
del X_pv_tr, X_pd_tr
mu, sd = X_tr.mean(0), X_tr.std(0) + 1e-6
z = lambda X: (X - mu) / sd
print(f"train rows {len(X_tr)}  pv-test {len(X_pv_te)}  pd-val {len(X_pd_val)}  pd-test {len(X_pd_te)}")

# Validation sets (settings and calibration) and test sets (report only).
VAL = {"plantdoc": (X_pd_val, y_pd_val), **{k: v["val"] for k, v in NEW.items()}}
TEST = {"lab": (X_pv_te, y_pv_te), "plantdoc": (X_pd_te, y_pd_te), **{k: v["test"] for k, v in NEW.items()}}


def restricted(p, t):
    """Scores restricted to the true crop (the farmer has told us the crop)."""
    return np.where(CROP_OF == CROP_OF[t], p, 0)


def accuracies(P, y):
    plain = (P.argmax(1) == y).mean()
    known = np.mean([restricted(p, t).argmax() == t for p, t in zip(P, y)])
    crops = np.unique(CROP_OF)
    mass = np.stack([P[:, CROP_OF == c].sum(1) for c in crops], 1)
    crop_right = (crops[mass.argmax(1)] == CROP_OF[y]).mean()
    return plain, known, crop_right


def report(name, clf):
    out = {}
    for split, sets in [("val", VAL), ("test", TEST)]:
        for k, (X, y) in sets.items():
            out[f"{k}-{split}"] = accuracies(clf.predict_proba(z(X)), y)
    print(f"{name}  (plain / crop-known / crop guessed right)")
    for k, (a, c, r) in out.items():
        print(f"  {k:16s} {a:.3f} / {c:.3f} / {r:.3f}", flush=True)
    return out


configs = {
    "mlp512-a1e-3": dict(hidden_layer_sizes=(512,), alpha=1e-3),
}
best, best_score, best_clf = None, -1, None
for name, kw in configs.items():
    clf = MLPClassifier(**kw, batch_size=512, learning_rate_init=1e-3, max_iter=40, early_stopping=True,
                        validation_fraction=0.05, n_iter_no_change=5, random_state=0)
    clf.fit(z(X_tr), y_tr)
    r = report(name, clf)
    score = np.mean([r[f"{k}-val"][1] for k in VAL])  # every field source counts the same
    if score > best_score:
        best, best_score, best_clf = name, score, clf
print("chosen:", best)
clf = best_clf


def logits(X):
    return np.maximum(z(X) @ clf.coefs_[0] + clf.intercepts_[0], 0) @ clf.coefs_[1] + clf.intercepts_[1]


def softmax(L):
    L = L - L.max(1, keepdims=True)
    E = np.exp(L)
    return E / E.sum(1, keepdims=True)


# --- Temperature scaling on field validation, so "% sure" means something.
# Each source counts the same, so the large, easier sets do not make PlantDoc overconfident.
L_val = {k: logits(X) for k, (X, _) in VAL.items()}


def nll(T):
    total = 0
    for k, (_, y) in VAL.items():
        L = L_val[k] / T
        L = L - L.max(1, keepdims=True)
        total += -(L[np.arange(len(L)), y] - np.log(np.exp(L).sum(1))).mean()
    return total / len(VAL)


T = min(np.linspace(0.5, 12, 116), key=nll)
print(f"temperature {T:.2f}")

# --- Out-of-scope check: cosine similarity to the nearest class centre ---
Zc = z(X_tr)
centres = np.stack([Zc[y_tr == k].mean(0) for k in range(len(CLASSES))])
centres /= np.linalg.norm(centres, axis=1, keepdims=True)
del Zc


def max_sim(X):
    Z = z(X)
    Z = Z / np.linalg.norm(Z, axis=1, keepdims=True)
    return (Z @ centres.T).max(1)


real = [X_pv_te[:2000]] + [X[:1000] for X, _ in VAL.values()]
sim_floor = float(np.quantile(max_sim(np.concatenate(real)), 0.01))
print(f"similarity floor (1st percentile of real leaves): {sim_floor:.3f}  "
      + " ".join(f"{k} {np.quantile(max_sim(X), 0.01):.3f}" for k, (X, _) in VAL.items()))

# --- Confidence bands from field validation, with the crop known.
# A band must hold for every source: "Very likely" should be right 9 times in 10 on each.
CONF = {}
for k, (_, y) in VAL.items():
    P = softmax(L_val[k] / T)
    conf, correct = [], []
    for p, t in zip(P, y):
        q = restricted(p, t)
        q = q / q.sum()
        conf.append(q.max())
        correct.append(q.argmax() == t)
    CONF[k] = (np.array(conf), np.array(correct), np.array([p[CROP_OF == CROP_OF[t]].sum() for p, t in zip(P, y)]))
    print(f"  {k}:")
    for th in [0.4, 0.5, 0.6, 0.7, 0.8, 0.9]:
        c, ok, _ = CONF[k]
        m = c >= th
        print(f"    conf>={th:.1f}: {m.mean():.2f} of photos, {ok[m].mean() if m.any() else float('nan'):.3f} correct")


def threshold_for(precision):
    """Lowest confidence at which validation answers are right at least this often, on every source."""
    def one(conf, correct):
        for th in np.linspace(0.2, 0.99, 80):
            m = conf >= th
            if m.sum() >= 20 and correct[m].mean() >= precision:
                return float(th)
        return 0.99
    return max(one(c, ok) for c, ok, _ in CONF.values())


band_high, band_medium = threshold_for(0.90), max(threshold_for(0.75), 0.45)  # below 45% we say "not sure"
crop_mass_floor = float(min(np.quantile(mass, 0.02) for _, _, mass in CONF.values()))
# Crops with enough validation photos get their own floor (the 2nd percentile of their own photos,
# at most 0.3): the global floor comes from the hardest field photos and lets other things through.
crop_floors = {}
for k, (_, y) in VAL.items():
    mass = CONF[k][2]
    for crop in np.unique(CROP_OF[y]):
        m = CROP_OF[y] == crop
        if m.sum() >= 50:
            crop_floors[str(crop)] = round(float(min(np.quantile(mass[m], 0.02), 0.3)), 4)
print(f"bands: high>={band_high:.2f} medium>={band_medium:.2f}  crop-mass floor {crop_mass_floor:.3f}  per crop {crop_floors}")

# Per-class accuracy (crop known) on the untouched field test sets, for the README.
per_class = {}
for k in ["plantdoc", *NEW]:
    X, y = TEST[k]
    P = softmax(logits(X) / T)
    for c in np.unique(y):
        m = y == c
        per_class[CLASSES[c]] = (int(m.sum()), float(np.mean([restricted(p, c).argmax() == c for p in P[m]])))
for name, (n, a) in sorted(per_class.items()):
    print(f"  {name:32s} n={n:4d} crop-known acc {a:.2f}")

# --- Build one ONNX graph: image -> probabilities + similarity ---
m = onnx.load_from_string(mobilenet_feature_model())
g = m.graph
# Drop the ImageNet classifier and its output.
g.node.remove([n for n in g.node if n.output and n.output[0] == "output"][0])
for o in list(g.output):
    g.output.remove(o)
W1 = clf.coefs_[0] / sd[:, None]
b1 = clf.intercepts_[0] - (mu / sd) @ clf.coefs_[0]
W2, b2 = clf.coefs_[1] / T, clf.intercepts_[1] / T
inits = {
    "head_W1": W1, "head_b1": b1, "head_W2": W2, "head_b2": b2,
    "ood_mu": mu, "ood_sd": sd, "ood_centresT": centres.T,
}
for k, v in inits.items():
    g.initializer.append(numpy_helper.from_array(v.astype(np.float32), k))
g.node.extend([
    helper.make_node("Gemm", ["472", "head_W1", "head_b1"], ["h1"]),
    helper.make_node("Relu", ["h1"], ["h1r"]),
    helper.make_node("Gemm", ["h1r", "head_W2", "head_b2"], ["logits"]),
    helper.make_node("Softmax", ["logits"], ["probs"], axis=1),
    helper.make_node("Sub", ["472", "ood_mu"], ["zc"]),
    helper.make_node("Div", ["zc", "ood_sd"], ["zs"]),
    helper.make_node("LpNormalization", ["zs"], ["zn"], axis=1, p=2),
    helper.make_node("MatMul", ["zn", "ood_centresT"], ["sims"]),
    helper.make_node("ReduceMax", ["sims"], ["sim"], axes=[1], keepdims=0),
])
g.output.extend([
    helper.make_tensor_value_info("probs", TensorProto.FLOAT, ["batch_size", len(CLASSES)]),
    helper.make_tensor_value_info("sim", TensorProto.FLOAT, ["batch_size"]),
])
# The ImageNet classifier's weights are no longer used by any node: drop them (5 MB).
used = {i for n in g.node for i in n.input}
for t in [t for t in g.initializer if t.name not in used]:
    g.initializer.remove(t)
onnx.checker.check_model(m)
onnx.save(m, OUT / "crop-disease-fp32.onnx")

meta = {
    "classes": CLASSES,
    "input": {"name": "input", "size": 224, "resize": 256, "mean": [0.485, 0.456, 0.406], "std": [0.229, 0.224, 0.225], "layout": "NCHW"},
    "outputs": {"probs": "probs", "similarity": "sim"},
    "similarityFloor": round(sim_floor, 4),
    "cropMassFloor": round(crop_mass_floor, 4),
    "cropMassFloors": crop_floors,
    "minContrast": 0.02,  # brightness spread (0-1); real test photos are all above 0.03
    "bands": {"high": round(band_high, 3), "medium": round(band_medium, 3)},
    "singleDiseaseMin": 0.5,
    "temperature": round(float(T), 3),
    "config": best,
    "fieldTestPerClass": per_class,
}
(OUT / "meta.json").write_text(json.dumps(meta, indent=2))
np.savez_compressed(OUT / "eval_sets.npz", **{f"X_{k}": X for k, (X, _) in TEST.items()},
                    **{f"y_{k}": y for k, (_, y) in TEST.items()},
                    **{f"paths_{k}": v["test_paths"] for k, v in NEW.items()})
print("exported", OUT)
