"""Train the classifier head on cached features, evaluate honestly, export one ONNX model.

Splits
  PlantVillage (lab photos): 80/20 by leaf group, so photos of the same leaf never cross.
  PlantDoc (field photos): its own train/test split; 15% of train originals held out for
  choosing settings and calibrating confidence. The PlantDoc test set is used only for the report.
"""
import json
import sys
from pathlib import Path

import numpy as np
import onnx
from onnx import helper, numpy_helper, TensorProto
from sklearn.neural_network import MLPClassifier

from features import mobilenet_feature_model
from labels import CLASSES, INDEX, PV_TO_ID

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "export")
OUT.mkdir(exist_ok=True)
rng = np.random.default_rng(0)

pv = np.load("feat_pv.npz")
pdtr = np.load("feat_pd_train.npz")
pdte = np.load("feat_pd_test.npz")

# --- PlantVillage split by leaf group (original rows only are used for evaluation) ---
groups = np.unique(pv["group"])
test_groups = set(rng.choice(groups, size=int(0.2 * len(groups)), replace=False).tolist())
pv_is_test = np.array([g in test_groups for g in pv["group"]])
first = np.r_[True, pv["src"][1:] != pv["src"][:-1]]  # first row of each source = un-augmented
X_pv_tr, y_pv_tr = pv["X"][~pv_is_test], pv["y"][~pv_is_test]
X_pv_te, y_pv_te = pv["X"][pv_is_test & first], pv["y"][pv_is_test & first]

# --- PlantDoc: hold out 15% of train originals (all their augmented copies) as validation ---
srcs = np.unique(pdtr["src"])
val_src = set(rng.choice(srcs, size=int(0.15 * len(srcs)), replace=False).tolist())
is_val = np.array([s in val_src for s in pdtr["src"]])
pd_first = np.r_[True, pdtr["src"][1:] != pdtr["src"][:-1]]
X_pd_tr, y_pd_tr = pdtr["X"][~is_val], pdtr["y"][~is_val]
X_pd_val, y_pd_val = pdtr["X"][is_val & pd_first], pdtr["y"][is_val & pd_first]
X_pd_te, y_pd_te = pdte["X"], pdte["y"]

# Field photos are scarce and closest to real use: repeat them so they weigh more.
REPEAT_PD = 3
X_tr = np.concatenate([X_pv_tr] + [X_pd_tr] * REPEAT_PD)
y_tr = np.concatenate([y_pv_tr] + [y_pd_tr] * REPEAT_PD)
mu, sd = X_tr.mean(0), X_tr.std(0) + 1e-6
z = lambda X: (X - mu) / sd
print(f"train rows {len(X_tr)}  pv-test {len(X_pv_te)}  pd-val {len(X_pd_val)}  pd-test {len(X_pd_te)}")

CROP_OF = np.array([c.split("_")[0] for c in CLASSES])


def crop_acc(P, y):
    """Accuracy when the farmer has told us the crop (scores restricted to that crop)."""
    hits = 0
    for p, t in zip(P, y):
        mask = CROP_OF == CROP_OF[t]
        q = np.where(mask, p, 0)
        hits += int(q.argmax() == t)
    return hits / len(y)


def report(name, clf):
    out = {}
    for split, X, y in [("lab", X_pv_te, y_pv_te), ("field-val", X_pd_val, y_pd_val), ("field-test", X_pd_te, y_pd_te)]:
        P = clf.predict_proba(z(X))
        out[split] = ((P.argmax(1) == y).mean(), crop_acc(P, y))
    print(f"{name:28s} " + "  ".join(f"{k}: {a:.3f} (crop-known {c:.3f})" for k, (a, c) in out.items()), flush=True)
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
    score = r["field-val"][1]
    if score > best_score:
        best, best_score, best_clf = name, score, clf
print("chosen:", best)
clf = best_clf

# --- Temperature scaling on field validation, so "% sure" means something ---
logits_val = np.maximum(z(X_pd_val) @ clf.coefs_[0] + clf.intercepts_[0], 0) @ clf.coefs_[1] + clf.intercepts_[1]


def nll(T):
    L = logits_val / T
    L = L - L.max(1, keepdims=True)
    return -(L[np.arange(len(L)), y_pd_val] - np.log(np.exp(L).sum(1))).mean()


T = min(np.linspace(0.5, 12, 116), key=nll)
print(f"temperature {T:.2f}")

# --- Out-of-scope check: cosine similarity to the nearest class centre ---
Zc = z(X_tr)
centres = np.stack([Zc[y_tr == k].mean(0) for k in range(len(CLASSES))])
centres /= np.linalg.norm(centres, axis=1, keepdims=True)


def max_sim(X):
    Z = z(X)
    Z = Z / np.linalg.norm(Z, axis=1, keepdims=True)
    return (Z @ centres.T).max(1)


sim_val = max_sim(np.concatenate([X_pd_val, X_pv_te[:2000]]))
sim_floor = float(np.quantile(sim_val, 0.01))
print(f"similarity floor (1st percentile of real leaves): {sim_floor:.3f}")

# --- Confidence bands from field validation, with crop known ---
def softmax(L):
    L = L - L.max(1, keepdims=True)
    E = np.exp(L)
    return E / E.sum(1, keepdims=True)


P_val = softmax(logits_val / T)
conf, correct = [], []
for p, t in zip(P_val, y_pd_val):
    q = np.where(CROP_OF == CROP_OF[t], p, 0)
    q = q / q.sum()
    conf.append(q.max()); correct.append(q.argmax() == t)
conf, correct = np.array(conf), np.array(correct)
for th in [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]:
    m = conf >= th
    print(f"  conf>={th:.1f}: {m.mean():.2f} of photos, {correct[m].mean() if m.any() else float('nan'):.3f} correct")


def threshold_for(precision):
    """Lowest confidence at which field-validation answers are right at least this often."""
    for th in np.linspace(0.2, 0.99, 80):
        m = conf >= th
        if m.sum() >= 20 and correct[m].mean() >= precision:
            return float(th)
    return 0.99


band_high, band_medium = threshold_for(0.90), max(threshold_for(0.75), 0.45)  # below 45% we say "not sure"
true_crop_mass = np.array([p[CROP_OF == CROP_OF[t]].sum() for p, t in zip(P_val, y_pd_val)])
crop_mass_floor = float(np.quantile(true_crop_mass, 0.02))
print(f"bands: high>={band_high:.2f} medium>={band_medium:.2f}  crop-mass floor {crop_mass_floor:.3f}")

# Per-class field accuracy (crop known) on the untouched test set, for the README.
P_te = softmax((np.maximum(z(X_pd_te) @ clf.coefs_[0] + clf.intercepts_[0], 0) @ clf.coefs_[1] + clf.intercepts_[1]) / T)
per_class = {}
for k, name in enumerate(CLASSES):
    m = y_pd_te == k
    if m.any():
        hits = [np.where(CROP_OF == CROP_OF[k], p, 0).argmax() == k for p in P_te[m]]
        per_class[name] = (int(m.sum()), float(np.mean(hits)))
for name, (n, a) in per_class.items():
    print(f"  {name:32s} n={n:3d} crop-known acc {a:.2f}")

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
    "bands": {"high": round(band_high, 3), "medium": round(band_medium, 3)},
    "singleDiseaseMin": 0.5,
    "temperature": round(float(T), 3),
    "config": best,
    "fieldTestPerClass": per_class,
}
(OUT / "meta.json").write_text(json.dumps(meta, indent=2))
np.savez_compressed(OUT / "eval_sets.npz", X_pv_te=X_pv_te, y_pv_te=y_pv_te, X_pd_te=X_pd_te, y_pd_te=y_pd_te)
print("exported", OUT)
