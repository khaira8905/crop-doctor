"""Fine-tune the last layers of MobileNetV2 on field + lab photos, then calibrate and export.

Starts from the current model (backbone + the head from train_head.py), trains the last ~30 conv
layers and the head together, and keeps the epoch with the best crop-known accuracy on held-out
field photos. The splits are exactly those of train_head.py, so the numbers are comparable:
  PlantVillage 80/20 by leaf group; PlantDoc 15% of train held out for choosing and calibrating;
  the PlantDoc test set is used only for the final report.

Exports the same two-output ONNX graph as train_head.py (probs, sim) and the same meta.json fields.

Usage: python finetune.py [epochs] [outdir]
"""
import json
import sys
import time
from multiprocessing import Pool
from pathlib import Path

import numpy as np
import onnx
import torch
import torch.nn as nn
import torch.nn.functional as F
from onnx import numpy_helper
from onnx2torch import convert
from PIL import Image, ImageOps

from features import MEAN, STD, augment, center_crop, load_rgb, mobilenet_feature_model
from labels import CLASSES, LEGACY_CLASSES, plantdoc, plantvillage

if CLASSES != LEGACY_CLASSES:
    sys.exit("finetune.py was written for the 38 PlantVillage/PlantDoc classes. It does not yet train on the "
             "wheat, sugarcane and paddy photos, and its cached-feature splits use the old class numbering. "
             "Update it before use; the shipped model comes from train_head.py.")

EPOCHS = int(sys.argv[1]) if len(sys.argv) > 1 else 8
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else "export-ft")
OUT.mkdir(exist_ok=True)
TRAIN_TENSORS = 58  # trailing conv weight/bias tensors to train (the last ~29 conv layers)
PV_PER_CLASS = 120  # lab photos per class per epoch, freshly sampled each epoch
PD_REPEAT = 2  # field photos per epoch, each time with different augmentation
BATCH = 32
torch.manual_seed(0)
torch.set_num_threads(4)
CROP_OF = np.array([c.split("_")[0] for c in CLASSES])
MEAN32, STD32 = np.asarray(MEAN, np.float32), np.asarray(STD, np.float32)


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


# --- Splits, identical to train_head.py (same seed, same order of random draws) ---
rng = np.random.default_rng(0)
pv = np.load("feat_pv.npz")
groups = np.unique(pv["group"])
test_groups = set(rng.choice(groups, size=int(0.2 * len(groups)), replace=False).tolist())
pdtr = np.load("feat_pd_train.npz")
pd_srcs = np.unique(pdtr["src"])
val_src = set(rng.choice(pd_srcs, size=int(0.15 * len(pd_srcs)), replace=False).tolist())

pv_paths, pv_y = plantvillage()
pv_y = np.array(pv_y)
group_of = np.empty(len(pv_paths), dtype=pv["group"].dtype)
group_of[pv["src"]] = pv["group"]
pv_is_test = np.array([g in test_groups for g in group_of])
pv_train_by_class = [np.flatnonzero((pv_y == k) & ~pv_is_test) for k in range(len(CLASSES))]
pv_test_idx = np.flatnonzero(pv_is_test)

pd_tr_paths, pd_tr_y = plantdoc("train")
pd_te_paths, pd_te_y = plantdoc("test")
pd_train_idx = [int(i) for i in pd_srcs if i not in val_src]
pd_val_idx = sorted(int(i) for i in val_src)
log(f"PV train {sum(len(c) for c in pv_train_by_class)}  PV test {len(pv_test_idx)}  "
    f"PD train {len(pd_train_idx)}  PD val {len(pd_val_idx)}  PD test {len(pd_te_paths)}")


# --- Load photos once (field photos are large; keep a smaller copy for training) ---
def load_pd(path):
    img = load_rgb(path)
    w, h = img.size
    s = 288 / min(w, h)
    small = img.resize((max(1, round(w * s)), max(1, round(h * s))), Image.BILINEAR) if s < 1 else img
    return np.asarray(small), np.asarray(center_crop(img))


def load_pv_crop(path):
    return np.asarray(center_crop(load_rgb(path)))


with Pool(4) as pool:
    pd_train_imgs = pool.map(load_pd, pd_tr_paths, chunksize=16)
    pd_test_crops = [c for _, c in pool.map(load_pd, pd_te_paths, chunksize=16)]
    sub = np.random.default_rng(1).choice(pv_test_idx, size=min(3000, len(pv_test_idx)), replace=False)
    pv_test_crops = pool.map(load_pv_crop, [pv_paths[i] for i in sub], chunksize=32)
pv_test_y = pv_y[sub]
pd_val_crops = [pd_train_imgs[i][1] for i in pd_val_idx]
pd_val_y = np.array([pd_tr_y[i] for i in pd_val_idx])
pd_te_y = np.array(pd_te_y)
log("photos loaded")


def to_tensor(a: np.ndarray) -> torch.Tensor:
    return torch.from_numpy(((a.astype(np.float32) / 255.0 - MEAN32) / STD32).transpose(2, 0, 1).copy())


class TrainSet(torch.utils.data.Dataset):
    def __init__(self, items, seed):
        self.items, self.seed = items, seed

    def __len__(self):
        return len(self.items)

    def __getitem__(self, i):
        kind, idx, y = self.items[i]
        r = np.random.default_rng((self.seed, i))
        img = Image.fromarray(pd_train_imgs[idx][0]) if kind == "pd" else load_rgb(pv_paths[idx])
        return to_tensor(np.asarray(augment(img, r))), y


# --- Model: the converted backbone plus the head from train_head.py ---
class Net(nn.Module):
    def __init__(self):
        super().__init__()
        self.backbone = convert(onnx.load_from_string(mobilenet_feature_model()))
        self.fc1 = nn.Linear(1280, 512)
        self.fc2 = nn.Linear(512, len(CLASSES))

    def features(self, x):
        return self.backbone(x)[1].flatten(1)

    def forward(self, x):
        return self.fc2(F.relu(self.fc1(self.features(x))))


net = Net()
start = {t.name: numpy_helper.to_array(t) for t in onnx.load("export/crop-disease-fp32.onnx").graph.initializer}
T0 = json.loads(Path("export/meta.json").read_text())["temperature"]
with torch.no_grad():  # train_head folded the scaler into W1 and the temperature into W2; undo the latter
    net.fc1.weight.copy_(torch.from_numpy(start["head_W1"].T.copy()))
    net.fc1.bias.copy_(torch.from_numpy(start["head_b1"]))
    net.fc2.weight.copy_(torch.from_numpy((start["head_W2"] * T0).T.copy()))
    net.fc2.bias.copy_(torch.from_numpy(start["head_b2"] * T0))

conv_params = [(n, p) for n, p in net.backbone.named_parameters() if p.ndim == 4 or (p.ndim == 1 and p.shape[0] != 1000)]
for p in net.backbone.parameters():
    p.requires_grad = False
trainable = [p for _, p in conv_params[-TRAIN_TENSORS:]]
for p in trainable:
    p.requires_grad = True
log(f"training backbone from {conv_params[-TRAIN_TENSORS][0]} "
    f"({sum(p.numel() for p in trainable):,} weights) + head")


@torch.no_grad()
def run(crops, flip=False):
    """Logits and features for a list of 224x224 crops (optionally averaged with the mirror image)."""
    net.eval()
    L, Fs = [], []
    for i in range(0, len(crops), 64):
        x = torch.stack([to_tensor(c) for c in crops[i:i + 64]])
        f = net.features(x)
        l = net.fc2(F.relu(net.fc1(f)))
        if flip:
            f2 = net.features(torch.flip(x, dims=[3]))
            l = torch.stack([l, net.fc2(F.relu(net.fc1(f2)))])
            f = torch.stack([f, f2])
        L.append(l)
        Fs.append(f)
    cat = 1 if flip else 0
    return torch.cat(L, cat).numpy(), torch.cat(Fs, cat).numpy()


def softmax(L, T=1.0):
    L = L / T
    L = L - L.max(-1, keepdims=True)
    E = np.exp(L)
    return E / E.sum(-1, keepdims=True)


def accs(P, y):
    top = (P.argmax(1) == y).mean()
    crop = np.mean([np.where(CROP_OF == CROP_OF[t], p, 0).argmax() == t for p, t in zip(P, y)])
    return float(top), float(crop)


def field_val_score():
    L, _ = run(pd_val_crops)
    return accs(softmax(L), pd_val_y)


base_val = field_val_score()
log(f"before fine-tuning: field-val acc {base_val[0]:.3f} crop-known {base_val[1]:.3f}")

opt = torch.optim.AdamW([
    {"params": trainable, "lr": 2e-4},
    {"params": list(net.fc1.parameters()) + list(net.fc2.parameters()), "lr": 5e-4},
], weight_decay=1e-4)
steps_per_epoch = (PV_PER_CLASS * len(CLASSES) + PD_REPEAT * len(pd_train_idx)) // BATCH
sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=[2e-4, 5e-4], total_steps=EPOCHS * steps_per_epoch,
                                            pct_start=0.1, anneal_strategy="cos")
best_score, best_state = base_val[1], None
sample_rng = np.random.default_rng(2)
for epoch in range(EPOCHS):
    items = [("pd", i, pd_tr_y[i]) for i in pd_train_idx] * PD_REPEAT
    for k, idx in enumerate(pv_train_by_class):
        if len(idx):
            items += [("pv", int(i), k) for i in sample_rng.choice(idx, size=min(PV_PER_CLASS, len(idx)), replace=False)]
    loader = torch.utils.data.DataLoader(TrainSet(items, seed=epoch), batch_size=BATCH, shuffle=True,
                                         num_workers=2, drop_last=True)
    net.train()
    t0, seen, loss_sum = time.time(), 0, 0.0
    for step, (x, y) in enumerate(loader):
        if step >= steps_per_epoch:
            break
        loss = F.cross_entropy(net(x), y, label_smoothing=0.1)
        opt.zero_grad()
        loss.backward()
        opt.step()
        sched.step()
        seen += len(y)
        loss_sum += loss.item() * len(y)
    val = field_val_score()
    log(f"epoch {epoch + 1}/{EPOCHS}: loss {loss_sum / seen:.3f}  field-val acc {val[0]:.3f} "
        f"crop-known {val[1]:.3f}  ({seen / (time.time() - t0):.0f} img/s)")
    if val[1] > best_score:
        best_score = val[1]
        best_state = {k: v.clone() for k, v in net.state_dict().items()}

if best_state is None:
    log("fine-tuning did not beat the starting model on field validation; nothing exported")
    sys.exit(0)
net.load_state_dict(best_state)
torch.save(best_state, OUT / "best.pt")
log(f"best field-val crop-known {best_score:.3f} (was {base_val[1]:.3f})")

# --- Calibrate, as train_head.py does ---
L_val, F_val = run(pd_val_crops)
nll = lambda T: -np.log(softmax(L_val, T)[np.arange(len(pd_val_y)), pd_val_y] + 1e-12).mean()
T = float(min(np.linspace(0.5, 12, 116), key=nll))
log(f"temperature {T:.2f}")

# Out-of-scope check: features of training photos (no augmentation) give the scaler and class centres.
cen_rng = np.random.default_rng(3)
cen_pv = [int(i) for idx in pv_train_by_class if len(idx) for i in cen_rng.choice(idx, size=min(150, len(idx)), replace=False)]
with Pool(4) as pool:
    cen_crops = pool.map(load_pv_crop, [pv_paths[i] for i in cen_pv], chunksize=32)
cen_crops += [pd_train_imgs[i][1] for i in pd_train_idx]
cen_y = np.concatenate([pv_y[cen_pv], [pd_tr_y[i] for i in pd_train_idx]])
_, F_cen = run(cen_crops)
mu, sd = F_cen.mean(0), F_cen.std(0) + 1e-6


def normed(Fx):
    Z = (Fx - mu) / sd
    return Z / np.linalg.norm(Z, axis=-1, keepdims=True)


Zc = normed(F_cen)
centres = np.stack([Zc[cen_y == k].mean(0) for k in range(len(CLASSES))])
centres /= np.linalg.norm(centres, axis=1, keepdims=True)
L_pv, F_pv = run(pv_test_crops)
sim_check = np.concatenate([(normed(F_val) @ centres.T).max(1), (normed(F_pv[:2000]) @ centres.T).max(1)])
sim_floor = float(np.quantile(sim_check, 0.01))

P_val = softmax(L_val, T)
conf, correct = [], []
for p, t in zip(P_val, pd_val_y):
    q = np.where(CROP_OF == CROP_OF[t], p, 0)
    q = q / q.sum()
    conf.append(q.max())
    correct.append(q.argmax() == t)
conf, correct = np.array(conf), np.array(correct)


def threshold_for(precision):
    for th in np.linspace(0.2, 0.99, 80):
        m = conf >= th
        if m.sum() >= 20 and correct[m].mean() >= precision:
            return float(th)
    return 0.99


band_high, band_medium = threshold_for(0.90), max(threshold_for(0.75), 0.45)
crop_mass_floor = float(np.quantile([p[CROP_OF == CROP_OF[t]].sum() for p, t in zip(P_val, pd_val_y)], 0.02))
log(f"similarity floor {sim_floor:.3f}  bands high>={band_high:.2f} medium>={band_medium:.2f}  "
    f"crop-mass floor {crop_mass_floor:.3f}")

# --- Report on untouched test sets, the way the app scores (photo + mirror image averaged) ---
L_te, _ = run(pd_test_crops, flip=True)
P_te = softmax(L_te, T).mean(0)
lab = accs(softmax(L_pv, T), pv_test_y)
field_c = accs(softmax(L_te[0], T), pd_te_y)
field = accs(P_te, pd_te_y)
log(f"lab test (3000 photos): acc {lab[0]:.3f}")
log(f"field test, one view: acc {field_c[0]:.3f} crop-known {field_c[1]:.3f}")
log(f"field test, photo + mirror: acc {field[0]:.3f} crop-known {field[1]:.3f}")
per_class = {}
for k, name in enumerate(CLASSES):
    m = pd_te_y == k
    if m.any():
        hits = [np.where(CROP_OF == CROP_OF[k], p, 0).argmax() == k for p in P_te[m]]
        per_class[name] = (int(m.sum()), float(np.mean(hits)))
        log(f"  {name:32s} n={m.sum():3d} crop-known acc {np.mean(hits):.2f}")


# --- Export one ONNX graph: image -> probabilities + similarity ---
class Export(nn.Module):
    def __init__(self):
        super().__init__()
        self.net = net
        self.register_buffer("mu", torch.from_numpy(mu.astype(np.float32)))
        self.register_buffer("sd", torch.from_numpy(sd.astype(np.float32)))
        self.register_buffer("centresT", torch.from_numpy(centres.T.astype(np.float32).copy()))
        self.T = T

    def forward(self, x):
        f = self.net.features(x)
        probs = torch.softmax(self.net.fc2(F.relu(self.net.fc1(f))) / self.T, dim=1)
        z = (f - self.mu) / self.sd
        z = z / z.norm(dim=1, keepdim=True)
        return probs, (z @ self.centresT).max(dim=1).values


exp = Export().eval()
raw = OUT / "raw.onnx"
dummy = torch.from_numpy(np.stack([to_tensor(c).numpy() for c in pd_test_crops[:2]]))
torch.onnx.export(exp, (dummy,), str(raw), input_names=["input"], output_names=["probs", "sim"],
                  dynamic_axes={"input": {0: "batch_size"}, "probs": {0: "batch_size"}, "sim": {0: "batch_size"}},
                  opset_version=17, dynamo=False)
# Keep only what the two outputs need (drops the ImageNet classifier the converted backbone still has).
onnx.utils.extract_model(str(raw), str(OUT / "crop-disease-fp32.onnx"), ["input"], ["probs", "sim"])
raw.unlink()

import onnxruntime as ort  # noqa: E402

sess = ort.InferenceSession(str(OUT / "crop-disease-fp32.onnx"))
o_probs, o_sim = sess.run(None, {"input": dummy.numpy()})
with torch.no_grad():
    t_probs, t_sim = exp(dummy)
log(f"export check: max prob diff {np.abs(o_probs - t_probs.numpy()).max():.2e}, "
    f"max sim diff {np.abs(o_sim - t_sim.numpy()).max():.2e}")

meta = {
    "classes": CLASSES,
    "input": {"name": "input", "size": 224, "resize": 256, "mean": [round(float(v), 3) for v in MEAN], "std": [round(float(v), 3) for v in STD], "layout": "NCHW"},
    "outputs": {"probs": "probs", "similarity": "sim"},
    "similarityFloor": round(sim_floor, 4),
    "cropMassFloor": round(crop_mass_floor, 4),
    "bands": {"high": round(band_high, 3), "medium": round(band_medium, 3)},
    "singleDiseaseMin": 0.5,
    "temperature": round(T, 3),
    "config": f"finetune-last{TRAIN_TENSORS // 2}conv-{EPOCHS}ep",
    "report": {"labTest": round(lab[0], 3), "fieldTest": round(field[0], 3), "fieldTestCropKnown": round(field[1], 3)},
    "fieldTestPerClass": per_class,
}
(OUT / "meta.json").write_text(json.dumps(meta, indent=2))
log("exported", OUT)
