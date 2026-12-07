"""End-to-end check of the exported ONNX model on raw field photos, with optional test-time augmentation."""
import json, sys
import numpy as np, onnxruntime as ort
from PIL import ImageOps
from features import load_rgb, center_crop, MEAN, STD
from labels import plantdoc, CLASSES

path = sys.argv[1] if len(sys.argv) > 1 else "export/crop-disease-fp32.onnx"
sess = ort.InferenceSession(path)
CROP = np.array([c.split("_")[0] for c in CLASSES])
paths, ys = plantdoc("test")
ys = np.array(ys)

def tensor(img):
    a = (np.asarray(img, dtype=np.float32) / 255.0 - MEAN) / STD
    return a.transpose(2, 0, 1)

views = {"center": [], "flip": [], "wide": []}
for p in paths:
    img = load_rgb(p)
    c = center_crop(img)
    views["center"].append(tensor(c))
    views["flip"].append(tensor(ImageOps.mirror(c)))
    views["wide"].append(tensor(center_crop(img, 224, 224)))  # whole short side, no zoom
out = {k: sess.run(["probs", "sim"], {"input": np.stack(v)}) for k, v in views.items()}

def acc(P):
    plain = (P.argmax(1) == ys).mean()
    known = np.mean([np.where(CROP == CROP[t], p, 0).argmax() == t for p, t in zip(P, ys)])
    return plain, known

for name, combo in [("center", ["center"]), ("center+flip", ["center", "flip"]), ("center+flip+wide", ["center", "flip", "wide"])]:
    P = np.mean([out[k][0] for k in combo], axis=0)
    a, k = acc(P)
    print(f"{name:18s} field-test {a:.3f}  crop-known {k:.3f}")
print("sim range", out["center"][1].min().round(3), out["center"][1].max().round(3))
