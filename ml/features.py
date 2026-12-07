"""Frozen-backbone feature extraction for the crop disease classifier.

Both backbones are ImageNet models from the ONNX model zoo. We cut them at the
pooled feature vector and train a small classifier head on top.
"""
from __future__ import annotations

import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort
from onnx import helper
from PIL import Image, ImageOps

BASE = Path(__file__).parent / "base"
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)


def mobilenet_feature_model() -> bytes:
    m = onnx.load(BASE / "mobilenetv2-12.onnx")
    m.graph.output.append(helper.make_tensor_value_info("472", onnx.TensorProto.FLOAT, None))
    return m.SerializeToString()


def lite4_feature_model() -> bytes:
    m = onnx.load(BASE / "efficientnet-lite4-11-int8.onnx")
    pre = "efficientnet-lite4/model/head/"
    node = helper.make_node(
        "DequantizeLinear",
        [pre + "Squeeze:0_quantized", pre + "AvgPool:0_scale", pre + "AvgPool:0_zero_point"],
        ["features"],
    )
    m.graph.node.append(node)
    m.graph.output.append(helper.make_tensor_value_info("features", onnx.TensorProto.FLOAT, None))
    return m.SerializeToString()


def load_rgb(path: str | Path) -> Image.Image:
    img = Image.open(path)
    img = ImageOps.exif_transpose(img)
    return img.convert("RGB")


def center_crop(img: Image.Image, size: int = 224, resize: int = 256) -> Image.Image:
    w, h = img.size
    s = resize / min(w, h)
    img = img.resize((max(size, round(w * s)), max(size, round(h * s))), Image.BILINEAR)
    w, h = img.size
    left, top = (w - size) // 2, (h - size) // 2
    return img.crop((left, top, left + size, top + size))


def augment(img: Image.Image, rng: np.random.Generator, size: int = 224) -> Image.Image:
    """Field-style augmentation: random resized crop, flip, rotation, colour and blur."""
    from PIL import ImageEnhance, ImageFilter

    w, h = img.size
    area = w * h * rng.uniform(0.35, 1.0)
    ratio = np.exp(rng.uniform(np.log(3 / 4), np.log(4 / 3)))
    cw = int(min(w, round(np.sqrt(area * ratio))))
    ch = int(min(h, round(np.sqrt(area / ratio))))
    x = int(rng.integers(0, w - cw + 1))
    y = int(rng.integers(0, h - ch + 1))
    img = img.crop((x, y, x + cw, y + ch)).resize((size, size), Image.BILINEAR)
    if rng.random() < 0.5:
        img = ImageOps.mirror(img)
    if rng.random() < 0.3:
        img = ImageOps.flip(img)
    img = img.rotate(float(rng.uniform(-25, 25)), resample=Image.BILINEAR)
    img = ImageEnhance.Brightness(img).enhance(rng.uniform(0.65, 1.35))
    img = ImageEnhance.Contrast(img).enhance(rng.uniform(0.7, 1.3))
    img = ImageEnhance.Color(img).enhance(rng.uniform(0.7, 1.3))
    if rng.random() < 0.25:
        img = img.filter(ImageFilter.GaussianBlur(radius=float(rng.uniform(0.3, 1.5))))
    return img


class Extractor:
    def __init__(self, backbone: str = "mobilenet", threads: int = 4):
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = threads
        self.backbone = backbone
        if backbone == "mobilenet":
            self.sess = ort.InferenceSession(mobilenet_feature_model(), opts)
            self.out = "472"
            self.inp = "input"
            self.batch = 32
        else:
            self.sess = ort.InferenceSession(lite4_feature_model(), opts)
            self.out = "features"
            self.inp = "images:0"
            self.batch = 1

    def to_tensor(self, img: Image.Image) -> np.ndarray:
        a = np.asarray(img, dtype=np.float32)
        if self.backbone == "mobilenet":
            a = (a / 255.0 - MEAN) / STD
            return a.transpose(2, 0, 1)
        return (a - 127.0) / 128.0

    def run(self, imgs: list[Image.Image]) -> np.ndarray:
        outs = []
        for i in range(0, len(imgs), self.batch):
            x = np.stack([self.to_tensor(im) for im in imgs[i : i + self.batch]])
            outs.append(self.sess.run([self.out], {self.inp: x})[0].reshape(len(x), -1))
        return np.concatenate(outs)


def extract(paths: list[str], backbone: str, aug_copies: int = 0, seed: int = 0, log_every: int = 2000):
    """Return features [N*(1+aug_copies), D] and the index of the source path for each row."""
    ex = Extractor(backbone)
    rng = np.random.default_rng(seed)
    feats, src = [], []
    chunk = 128

    def prep(job):
        idx, p, copies, s = job
        r = np.random.default_rng(s)
        try:
            img = load_rgb(p)
        except Exception as e:  # unreadable file
            print("skip", p, e, file=sys.stderr)
            return idx, []
        out = [center_crop(img)]
        out += [augment(img, r) for _ in range(copies)]
        return idx, out

    with ThreadPoolExecutor(4) as pool:
        for start in range(0, len(paths), chunk):
            jobs = [(start + j, p, aug_copies, int(rng.integers(1 << 31))) for j, p in enumerate(paths[start : start + chunk])]
            batch_imgs, batch_src = [], []
            for idx, ims in pool.map(prep, jobs):
                batch_imgs += ims
                batch_src += [idx] * len(ims)
            if batch_imgs:
                feats.append(ex.run(batch_imgs))
                src += batch_src
            if (start // chunk) % max(1, log_every // chunk) == 0:
                print(f"  {backbone}: {start + len(jobs)}/{len(paths)}", file=sys.stderr, flush=True)
    return np.concatenate(feats).astype(np.float32), np.array(src)
