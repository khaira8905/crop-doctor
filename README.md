# Crop Doctor · फसल डॉक्टर

A phone app for farmers. Take a photo of a sick leaf and it tells you, in **Hindi or English**:

- what the problem probably is (disease, pest damage, or a healthy leaf),
- what causes it and the signs to look for,
- **what to do now**: which pesticide or fungicide to spray, how much per litre of water and per 15-litre tank, how often to repeat, and an organic option where one exists,
- how to prevent it next time, and how to spray safely.

A second check, **"Yellow or pale leaves?"**, finds nutrient shortages (nitrogen, potassium, magnesium, phosphorus, iron, zinc, sulphur, calcium, boron) through two picture questions, and gives the fertiliser to add to the soil and a quick foliar spray.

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
   - **does not look like a leaf we know / may be another crop**: it says so.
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

Photo check: **tomato, potato, maize, capsicum, apple, grape, citrus (greening only), peach, cherry, strawberry, pumpkin/squash**, 38 classes in total. For other crops the app offers the nutrient check and the Kisan Call Centre.

### How good is it?

Measured on photos the model never saw while it was trained or tuned:

| Test | Result |
|---|---|
| Lab photos (PlantVillage, plain background, held-out leaves) | **97 %** right |
| Field photos (PlantDoc, 236 real-world photos), crop chosen | **72 %** right |
| …when the app says "Very likely" (54 % of field photos) | **88 %** right |
| …the app says "Not sure" instead of guessing | 17 % of field photos |

Field photos are much harder than lab photos, and they are what to expect in real use.

By disease (field photos, crop chosen, about 10 photos each, so treat these as rough):

| Works well (75 % or more) | Fair (50–74 %) | Weak (under 50 %) |
|---|---|---|
| Grape black rot 88 %, apple scab 80 %, capsicum bacterial spot 78 %, potato late blight 75 %, pumpkin powdery mildew 100 %; healthy apple, grape, cherry, peach, strawberry and capsicum leaves 75–100 % | Apple cedar rust 70 %, maize common rust 70 %, tomato late blight 70 %, tomato yellow leaf curl 67 %, tomato septoria 64 %, tomato early blight 56 %, potato early blight 50 %, maize northern leaf blight 50 % | Tomato bacterial spot 33 %, tomato mosaic virus 20 %, tomato leaf mould 0 % (6 photos), maize grey leaf spot 0 % (4 photos), **healthy tomato leaves 38 %** (often mistaken for a disease) |

Nine diseases have no field test photos and were checked only on lab photos: apple black rot, cherry powdery mildew, grape esca and leaf blight, citrus greening, peach bacterial spot, strawberry leaf scorch, tomato spider mites and tomato target spot.

Tomato is the weakest crop: its leaf diseases look alike in field photos. The biggest improvement will come from more field photos of Indian crops, a few hundred per disease, labelled by an expert.

**Photos that are not leaves:** 14 of 15 test photos of other things (a flower, a building, plain colours, noise) were refused. Screenshots of the app's own screens, which show leaf photos on a white page, still fool it.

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
python extract_all.py      # cache image features (with augmented copies)
python train_head.py       # classifier head, calibration, thresholds -> export/
python eval_onnx.py export/crop-disease-fp32.onnx
cp export/crop-disease-fp32.onnx ../public/model/crop-disease.onnx
cp export/meta.json ../public/model/meta.json   # the app ignores the extra report fields
```

`finetune.py` also trains the last 30 layers of the image model on field and lab photos (CPU, about 30 minutes). With today's data it did not help: field accuracy stayed the same within noise (62 % vs 61 % right answers overall), and it was worse at refusing photos that are not leaves (it refused 10 of 26 non-leaf images, against 17 for the current model). So the shipped model is the one from `train_head.py`. Try `finetune.py` again once there are more field photos.

The splits keep photos of the same leaf together (PlantVillage leaf groups), and the PlantDoc test set is only used for the final report, so the numbers above are not inflated by leakage. `compare_backbones.py` records why MobileNetV2 was chosen over EfficientNet-Lite4.

## Data and licences

- **PlantVillage** (lab photos, 54,305 images): Hughes & Salathé, 2015, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Because the model is trained on it, treat the model files in `public/model/` as **CC BY-SA**: credit PlantVillage and share changes to the model under the same licence.
- **PlantDoc** (field photos, 2,598 images): Singh et al., 2020, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **MobileNetV2** weights: ONNX Model Zoo, Apache 2.0.
- **onnxruntime-web**: MIT.

## Limits

- It is guidance, not a lab test. It says so on every result.
- Rice, wheat, cotton, sugarcane, chilli, onion, soybean diseases and pulses are not covered yet (no open field-photo dataset was used for them).
- Photo quality matters: one leaf, filling the frame, in daylight.
- Nutrient shortages are found by questions, not by the photo model.
