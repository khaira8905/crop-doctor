# Crop Doctor · फसल डॉक्टर

A phone app for farmers. Take a photo of a sick leaf and it tells you, in **Hindi or English**:

- what the problem probably is (disease, pest damage, or a healthy leaf),
- what causes it and the signs to look for,
- **what to do now**: which pesticide or fungicide to spray, how much per litre of water and per 15-litre tank, how often to repeat, and an organic option where one exists,
- how to prevent it next time, and how to spray safely.

A second check, **"Yellow or pale leaves?"**, finds nutrient shortages (nitrogen, potassium, magnesium, phosphorus, iron, zinc, sulphur, calcium, boron) through two picture questions, and gives the fertiliser to add to the soil and a quick foliar spray. The pictures come in two shapes, broad leaves and long, narrow leaves (wheat, paddy, sugarcane, maize), where shortages show as stripes along the leaf.

It works **without internet** once opened, and photos never leave the phone. Results can be read aloud, past checks are kept on the phone, and every screen links to the free Kisan Call Centre (1800-180-1551).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests: diagnosis rules, doses, both languages complete
npm run build      # static site in dist/, deploy to any HTTPS host
```

Any static host works (GitHub Pages, Netlify, Vercel, Cloudflare Pages). It must be served over HTTPS for the camera and offline mode. The first visit downloads about 27 MB (less if the host compresses files) (the model and the WebAssembly runtime); after that it opens and works offline, and it can be installed to the home screen.

## How it works

1. The farmer picks the crop, then takes or chooses a photo.
2. A small image model (MobileNetV2, 12 MB) runs **on the phone** with onnxruntime-web. It scores the centre of the photo and its mirror image and averages the two.
3. Only the diseases of the chosen crop are considered. The app answers in three ways:
   - **sure enough**: the disease with its full treatment card, marked "Very likely" or "Likely" (the bands are set on held-out field photos so that "Very likely" is right about 9 times in 10),
   - **not sure**: it shows the two or three closest matches and tips for a better photo instead of guessing,
   - **does not look like a leaf we know / may be another crop**: it says so. Plain or black photos (almost no contrast) are not judged at all.
   - **paddy** is marked as a trial crop: its results never say "Very likely" and carry a note to confirm with an agriculture officer before spraying (see the accuracy section).
4. The text and doses come from `src/data/catalog.ts` (doses, products, repeat interval) and `src/locales/*.ts` (all words). The model never writes advice; it only picks a class.

| Folder | What is there |
|---|---|
| `src/data/catalog.ts` | Crops, diseases, spray products and doses (per litre), nutrient rules |
| `src/locales/` | One file per language: every word on screen and all disease/nutrient text |
| `src/lib/diagnose.ts` | Turns model scores into "disease / healthy / not sure / other crop" |
| `src/lib/model.ts` | Loads and runs the model in the browser |
| `public/model/` | The model (`crop-disease.onnx`) and its thresholds (`meta.json`) |
| `ml/` | Training scripts (Python) |
| `scripts/browser-check.cjs` | Full-flow browser test, including offline |

## Crops and accuracy

Photo check, 53 classes:

| Crop | Problems the photo check knows |
|---|---|
| **Wheat** (गेहूँ) | rust (yellow, brown or black), powdery mildew, head scab (on the ear), healthy |
| **Sugarcane** (गन्ना) | red rot, mosaic, rust, yellow leaf, healthy |
| **Paddy** (धान; the rice plant, *Oryza sativa*) — **trial** | blast, brown spot, bacterial leaf blight, leaf scald, sheath blight, healthy |
| Tomato, potato, maize, capsicum, apple, grape, citrus (greening only), peach, cherry, strawberry, pumpkin/squash | the PlantVillage diseases of each crop |

For other crops the app offers the nutrient check and the Kisan Call Centre.

### How good is it?

Measured with `ml/eval_app.py`, which runs the exported model the way the app does (photo and mirror image, the farmer's crop, the same rules as `diagnose.ts`), on test photos never used for training or tuning:

| Test photos | Photos | App gives an answer | …and it is right | "Very likely" is right | Right overall* |
|---|---|---|---|---|---|
| Wheat, field photos | 1,200 | 97 % | 92 % | 98 % | 89 % |
| Sugarcane, smartphone photos | 378 | 97 % | 91 % | 99 % | 88 % |
| Paddy leaf close-ups (trial) | 132 | 83 % | 72 % | never said | 60 % |
| Other crops, field photos (PlantDoc) | 210 | 83 % | 73 % | 85 % | 61 % |

\* right answers out of all photos; the rest are "Not sure" or wrong. On lab photos (PlantVillage, 10,758 held-out photos, plain background) the model's top pick for the chosen crop is right 97 % of the time.

Be careful with the wheat and sugarcane numbers: the test photos come from the same collections as the training photos (same fields, cameras and season; near-copies were kept on one side of the split), so expect less in other fields. The wheat photos are small (224×224).

By disease (crop chosen, the model's top pick):

| Crop | Works well (75 % or more) | Fair (50–74 %) | Weak (under 50 %) |
|---|---|---|---|
| Wheat (300 photos each) | head scab 94 %, powdery mildew 94 %, healthy 91 %, rust 81 % | | |
| Sugarcane (69–78 each) | red rot 97 %, rust 94 %, mosaic 87 %, healthy 86 %, yellow leaf 84 % | | |
| Paddy (11–43 each) | healthy 100 %, sheath blight 79 % | brown spot 68 %, leaf scald 64 % | **bacterial leaf blight 8 %, blast 5 %** |
| Others (PlantDoc, about 10 each, so rough) | apple cedar rust 90 %, capsicum bacterial spot 89 %, grape black rot 88 %, potato late blight 75 %, pumpkin powdery mildew 100 %; healthy apple, grape, cherry, peach, strawberry and capsicum leaves 88–100 % | tomato septoria 73 %, apple scab 70 %, tomato late blight 70 %, tomato yellow leaf curl 67 %, maize common rust 60 %, potato early blight 50 %, maize northern leaf blight 50 %, healthy tomato 50 % | tomato early blight 33 %, tomato bacterial spot 33 %, tomato mosaic virus 30 %, tomato leaf mould 17 % (6 photos), maize grey leaf spot 0 % (4 photos) |

Nine diseases have no field test photos and were checked only on lab photos: apple black rot, cherry powdery mildew, grape esca and leaf blight, citrus greening, peach bacterial spot, strawberry leaf scorch, tomato spider mites and tomato target spot.

**Picking the wrong crop.** If the farmer picks another crop than the one in the photo, the app still gives a confident answer for 12 % of wheat photos, 1 % of sugarcane, 6 % of paddy and 11 % of the other field photos; otherwise it says "may be another crop" or "not sure".

**Photos that are not leaves** (15 test images: a building and a flower, close crops of them, noise, plain colours, the app icon): all 15 are refused when the crop is wheat or sugarcane, 14 for paddy and 12 for tomato. The ones that get through are close crops of the flower and building photos that show green plants. Plain, black and very dark photos are never judged. Screenshots of the app's own screens, which show leaf photos on a white page, can still fool it.

### Why paddy is a trial crop

The only open paddy photos that worked are 897 close-ups of single leaves, taken in five sessions on four days in October 2023. The test above keeps photos taken in the same minute together, but photos from one session still look alike, so it is optimistic. In a stricter test, trained on four sessions and tested on the fifth (each in turn), the model was right 57 % of the time: healthy, brown spot and sheath blight about 75–80 %, but blast 18 %, leaf scald 12 % and bacterial leaf blight 6 %. So paddy results never say "Very likely", and every paddy result tells the farmer to confirm with the agriculture officer, KVK or Kisan Call Centre before spraying.

The larger Paddy Doctor collection (whole-plant photos) was tried and dropped: a model trained on it was right only 34 % of the time on field visits it had not seen, and its image features could tell the rice variety apart 93 % of the time, so it learned the field, not the disease. Adding its photos to the close-ups made the session-by-session test worse (52 % instead of 57 %). This is why tungro, hispa, downy mildew, bacterial leaf streak, panicle blight and stem borer damage are not in the photo check.

What would help most: a few hundred photos per paddy disease from different fields and days, labelled by a plant-protection expert.

## Add a language

1. Copy `src/locales/en.ts` to, for example, `src/locales/pa.ts` and translate every string (keep the `{placeholders}`).
2. Set `code`, `label` (shown on the language button) and `speechLang` (for read-aloud, e.g. `pa-IN`).
3. Add it to `LOCALES` in `src/locales/index.ts`.

TypeScript reports any missing text, and `npm test` checks that every disease has a cause, signs and actions in every language. Doses are not in the language files, so they stay the same in every language.

## Change advice or doses

Edit `src/data/catalog.ts`. Doses are per litre of water; the app works out the amount for a 15-litre knapsack tank (`TANK_LITRES`). Doses follow common label rates used in India, but **they have not yet been reviewed by an agronomist**. Have an agriculture officer or KVK check them before giving the app to farmers, and update them to the products sold in your area.

## Retrain the model

```bash
cd ml
python -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt
mkdir -p base data
curl -L -o base/mobilenetv2-12.onnx https://media.githubusercontent.com/media/onnx/models/main/validated/vision/classification/mobilenet/model/mobilenetv2-12.onnx
git clone --depth 1 https://github.com/spMohanty/PlantVillage-Dataset data/PlantVillage-Dataset
git clone --depth 1 https://github.com/pratikkayal/PlantDoc-Dataset data/PlantDoc-Dataset
git clone --depth 1 https://github.com/houzhs/wdid /tmp/wdid && unzip -q /tmp/wdid/wdid.v1.zip -x '__MACOSX/*' -d data/wdid
git clone --depth 1 https://github.com/rhea0427/crop-defect-detection-v1 /tmp/sc && mv /tmp/sc/dataset data/sugarcane
git clone --depth 1 https://github.com/ai-agriculture-circuits-and-systems/rice_leaf_disease_classification data/rice_leaf
python extract_all.py      # cache image features for PlantVillage and PlantDoc (with augmented copies)
python extract_new.py      # ... and for wheat, sugarcane and paddy
python train_head.py       # classifier head, calibration, thresholds -> export/
python eval_app.py export  # check it the way the app uses it, per crop, plus photos that are not leaves
cp export/crop-disease-fp32.onnx ../public/model/crop-disease.onnx
cp export/meta.json ../public/model/meta.json   # the app ignores the extra report fields
```

Check the folder names after unzipping: `labels.py` expects `data/wdid/{Healthy,PoweryMildew,Rust,Scab}`, `data/sugarcane/{Healthy,Mosaic,RedRot,Rust,Yellow}` and `data/rice_leaf/rice_leaves/<class>/images`. Each path can also be set with an environment variable (`WHEAT_DIR`, `SUGARCANE_DIR`, `RICE_LEAF_DIR`, `PLANTVILLAGE_DIR`, `PLANTDOC_DIR`).

`finetune.py` also trains the last 30 layers of the image model on field and lab photos (CPU, about 30 minutes). It was written for the first 38 classes and stops with a message until it is updated for wheat, sugarcane and paddy. With the data of the time it did not help: field accuracy stayed the same within noise (62 % vs 61 % right answers overall), and it was worse at refusing photos that are not leaves (it refused 10 of 26 non-leaf images, against 17 for the current model). So the shipped model is the one from `train_head.py`. Try `finetune.py` again once there are more field photos.

The splits keep photos of the same leaf together (PlantVillage leaf groups), and the PlantDoc test set is only used for the final report, so the numbers above are not inflated by leakage. `compare_backbones.py` records why MobileNetV2 was chosen over EfficientNet-Lite4.

## Data and licences

- **PlantVillage** (lab photos, 54,305 images): Hughes & Salathé, 2015, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Because the model is trained on it, treat the model files in `public/model/` as **CC BY-SA**: credit PlantVillage and share changes to the model under the same licence.
- **PlantDoc** (field photos, 2,598 images): Singh et al., 2020, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Wheat** (8,000 field photos, 224×224): [houzhs/wdid](https://github.com/houzhs/wdid), published in a repository under **GPL-3.0**. It is not clear how GPL applies to a model trained on images; check before you ship the model commercially.
- **Sugarcane** (2,521 smartphone photos from Maharashtra): Daphal & Koli, 2022, *Sugarcane Leaf Disease Dataset*, Mendeley Data, listed there as CC BY 4.0. The copy used here came from a GitHub mirror ([rhea0427/crop-defect-detection-v1](https://github.com/rhea0427/crop-defect-detection-v1)) because Mendeley could not be reached, so the licence was not checked against the original record.
- **Paddy leaf close-ups** (897 original photos; the 2,900 generated copies in the set are not used): Kaggle *rice-disease-dataset* (anshuhlm257), via [ai-agriculture-circuits-and-systems/rice_leaf_disease_classification](https://github.com/ai-agriculture-circuits-and-systems/rice_leaf_disease_classification), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **MobileNetV2** weights: ONNX Model Zoo, Apache 2.0.
- **onnxruntime-web**: MIT.

## Limits

- It is guidance, not a lab test. It says so on every result.
- Cotton, chilli, onion, soybean diseases and pulses are not covered yet (no open field-photo dataset was used for them).
- Paddy: only six problems are in the photo check (see above), and it is weak on blast, bacterial leaf blight and leaf scald. Pests (stem borer, hispa, leaf folder, plant hoppers), tungro, downy mildew, bacterial leaf streak and panicle blight are not covered. For stem borer, hispa, tungro, downy mildew, leaf streak and panicle blight the only open photos found (Paddy Doctor) did not teach the model to recognise them; no open photos of leaf folder or plant hopper damage were used.
- Photo quality matters: one leaf, filling the frame, in daylight.
- Nutrient shortages are found by questions, not by the photo model.
