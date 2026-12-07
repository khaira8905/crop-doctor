# Fasal Saathi · फसल साथी

**Live app: https://fasal-saathi-app.vercel.app** (the first address, https://crop-doctor-rose.vercel.app, also still works).

*Fasal Saathi* means "crop companion". (Until December 2026 it was called Crop Doctor; the repository, the Supabase project and the storage keys on phones keep the name `crop-doctor`.)

A phone app for farmers. Take a photo of a sick leaf and it tells you, in **Hindi or English**:

- what the problem probably is (disease, pest damage, or a healthy leaf),
- what causes it and the signs to look for,
- **what to do now**: which pesticide or fungicide to spray, how much per litre of water and per 15-litre tank, how often to repeat, and an organic option where one exists,
- how to prevent it next time, and how to spray safely.

A second check, **"Yellow or pale leaves?"**, finds nutrient shortages (nitrogen, potassium, magnesium, phosphorus, iron, zinc, sulphur, calcium, boron) through two picture questions, and gives the fertiliser to add to the soil and a quick foliar spray. The pictures come in two shapes, broad leaves and long, narrow leaves (wheat, paddy, sugarcane, maize), where shortages show as stripes along the leaf.

Three more tools sit on the home screen:

- **Crop guide**: read about any disease or pest the app knows, crop by crop, without taking a photo: the signs, the cause, the sprays with their doses, prevention and safety.
- **Spray calculator**: pick a medicine (or start from a disease's spray) and the tank size (15, 16 or 20 litres), then give the number of tanks or the field size in acres or hectares. It works out the medicine per tank and in total, and how many full tanks the field needs (200 litres of water per acre by default; the farmer can change it).
- **Good time to spray?**: the rain, wind and heat for the next 24 hours where the farmer is, turned into "spray now", "be careful" or "wait", with the best time to spray. An hour counts as bad if rain is likely in it or the next three hours (the spray must dry on the leaf), if the wind is 20 km/h or more (drift), or at 38 °C and above. This is the one tool that needs internet: it asks for the phone's location, rounds it to about 1 km, and sends it to [Open-Meteo](https://open-meteo.com), a free weather service with no account. The last forecast is kept on the phone.

It works **without internet** once opened (apart from the weather), and for farmers photos never leave the phone. Results can be read aloud or shared (WhatsApp, SMS), past checks are kept on the phone and can be opened again, and every screen links to the free Kisan Call Centre (1800-180-1551).

A **field test mode** for the project team (behind a tester code) saves checked photos, with the place and the app's answer, to a database, and collects what the farmer, an expert or dealer, and other AI apps (ChatGPT, Astra, Claude) said about the same plant, so the answers can be compared. See [Field test mode](#field-test-mode).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173, with the field test API at /api
npm test           # unit tests: diagnosis rules, doses, both languages, field test API
npm run build      # site in dist/
```

The farmer app is a static site and works on any HTTPS host (it needs HTTPS for the camera and offline mode). The first visit downloads about 27 MB (less if the host compresses files) (the model and the WebAssembly runtime); after that it opens and works offline, and it can be installed to the home screen.

Field test mode also needs the three functions in `api/`, which run on Vercel, and a Supabase project for the samples and photos. Without them the app works as before and field test mode says it cannot reach the server. For local work, put this in `.env.local` (never commit it):

```bash
FIELD_TEST_CODE=local-code   # the tester code people type in the app
FIELD_STORE=memory           # keep samples in memory instead of Supabase
# SUPABASE_URL=...  SUPABASE_SECRET_KEY=...   to use the real database instead
# ANTHROPIC_API_KEY=...                        optional: the "Ask Claude now" button
```

Browser checks (Chromium with Playwright), against the built app:

```bash
npm run build && FIELD_TEST_CODE=local-code FIELD_STORE=memory npx vite preview --port 4173
node scripts/browser-check.cjs     # the farmer flow, both languages, offline
node scripts/field-check.cjs       # field test mode: save, opinions, comparison table, offline queue, CSV
```

## Deploy

| Part | Where | What |
|---|---|---|
| App (frontend) | Vercel, project `fasal-saathi` | the static site from `npm run build` |
| Field test API (backend) | Vercel Functions | `api/health.ts`, `api/samples.ts`, `api/second-opinion.ts`; the code is in `server/` |
| Database and photos | Supabase | table `field_samples` and private bucket `field-photos` (`supabase/migrations/`) |
| Source | GitHub | Vercel deploys each push to `main` |

Render is not used: Vercel runs the API as well, so a second server would only add cost and another place to keep secrets. [`docs/YOUR_TASKS.md`](docs/YOUR_TASKS.md) lists the steps only the owner can do (repository, secret keys, the field test), [`docs/COWORK_PROMPT.md`](docs/COWORK_PROMPT.md) hands the account steps to Claude Cowork, and [`docs/CLAUDE_CODE_PROMPT.md`](docs/CLAUDE_CODE_PROMPT.md) is a prompt for Claude Code to set up, deploy and test everything else.

Environment variables on Vercel (server side only; none of them may start with `VITE_`):

| Name | Needed | What |
|---|---|---|
| `SUPABASE_URL` | yes | `https://<project>.supabase.co` |
| `SUPABASE_SECRET_KEY` | yes | Supabase secret key (or the older `SUPABASE_SERVICE_ROLE_KEY`) |
| `FIELD_TEST_CODE` | yes | the tester code; anyone with it can read and add samples |
| `ANTHROPIC_API_KEY` | no | turns on "Ask Claude now" |
| `CLAUDE_MODEL` | no | default `claude-opus-5-5` |

`/api/health` says whether the database and Claude are set up, without showing any key.

## How it works

1. The farmer picks the crop, then takes or chooses a photo.
2. A small image model (MobileNetV2, 12 MB) runs **on the phone** with onnxruntime-web. It scores the centre of the photo and its mirror image and averages the two.
3. Only the diseases of the chosen crop are considered. The app answers in three ways:
   - **sure enough**: the disease with its full treatment card, marked "Very likely" or "Likely" (the bands are set on held-out field photos so that "Very likely" is right about 9 times in 10),
   - **not sure**: it shows the two or three closest matches and tips for a better photo instead of guessing,
   - **does not look like a leaf we know / may be another crop**: it says so. Plain or black photos (almost no contrast) are not judged at all.
   - **paddy and sugarcane** are marked as trial crops: their results never say "Very likely" and carry a note to confirm with an agriculture officer before spraying (see the accuracy section).
4. The text and doses come from `src/data/catalog.ts` (doses, products, repeat interval) and `src/locales/*.ts` (all words). The model never writes advice; it only picks a class.

| Folder | What is there |
|---|---|
| `src/data/catalog.ts` | Crops, diseases, spray products and doses (per litre), nutrient rules |
| `src/locales/` | One file per language: every word on screen and all disease/nutrient text |
| `src/lib/diagnose.ts` | Turns model scores into "disease / healthy / not sure / other crop" |
| `src/lib/model.ts` | Loads and runs the model in the browser |
| `src/lib/tools.ts` | The spray calculator's sums and the spray-weather rules (Open-Meteo forecast, rating each hour, best time) |
| `src/components/CropGuide.tsx`, `SprayCalc.tsx`, `SprayWeather.tsx` | The crop guide, spray calculator and spray-weather screens |
| `src/components/fx.tsx` | The look: contour-map lines, moving headlines, number count-ups, tilting cards, grass and pollen |
| `public/model/` | The model (`crop-disease.onnx`) and its thresholds (`meta.json`) |
| `ml/` | Training scripts (Python) |
| `src/components/FieldTest.tsx`, `FieldSaveCard.tsx`, `src/lib/fieldTest.ts` | Field test mode: saving samples (with an outbox for no signal), opinions, the comparison table |
| `api/`, `server/` | The field test API (Vercel Functions) and its tests |
| `supabase/migrations/` | The database table and photo bucket |
| `docs/` | Field test guide, owner's task list, Cowork and Claude Code prompts |
| `scripts/browser-check.cjs`, `scripts/field-check.cjs` | Full-flow browser tests, including offline |

## Field test mode

For checking the app against people and other AI apps on real farms. The full protocol is in [`docs/FIELD_TEST.md`](docs/FIELD_TEST.md).

1. On the home screen, tap **Field test** and enter your name and the tester code (`FIELD_TEST_CODE`).
2. Check a plant as usual. Under the result, **Save sample** stores the photo (made smaller), the crop, the app's answer and confidence, the model version, the place you type and, if you allow it, the GPS position. With no signal the sample waits on the phone and is sent when the phone is back online.
3. Ask the farmer and the expert or dealer **before** they see the app's answer. **Copy question for AI apps** copies one question, the same for every app, listing only the answers possible for that crop. Paste it with the photo into ChatGPT, Astra and Claude, each in a new chat, and pick each answer in the sample. **Ask Claude now** (if `ANTHROPIC_API_KEY` is set) asks Claude on the server with the same question.
4. Once a KVK, an agriculture officer or a lab confirms the problem, enter the **confirmed answer**. The field test page then shows, for the app and each person or AI, how many of the confirmed samples they got right, and **CSV** downloads every sample for a spreadsheet.

Photos are stored in a private bucket and shown to testers through links that expire after an hour. The tester code is checked on the server; the browser never sees a database or Claude key.

## Crops and accuracy

Photo check, 53 classes:

| Crop | Problems the photo check knows |
|---|---|
| **Wheat** (गेहूँ) | rust (yellow, brown or black), powdery mildew, head scab (on the ear), healthy |
| **Sugarcane** (गन्ना) — **trial** | red rot, mosaic, rust, yellow leaf, healthy |
| **Paddy** (धान; the rice plant, *Oryza sativa*) — **trial** | blast, brown spot, bacterial leaf blight, leaf scald, sheath blight, healthy |
| Tomato, potato, maize, capsicum, apple, grape, citrus (greening only), peach, cherry, strawberry, pumpkin/squash | the PlantVillage diseases of each crop |

For other crops the app offers the nutrient check and the Kisan Call Centre.

### How good is it?

Measured with `ml/eval_app.py`, which runs the exported model the way the app does (photo and mirror image, the farmer's crop, the same rules as `diagnose.ts`), on test photos never used for training or tuning:

| Test photos | Photos | App gives an answer | …and it is right | "Very likely" is right | Right overall* |
|---|---|---|---|---|---|
| Wheat, field photos | 1,200 | 96 % | 92 % | 99 % | 88 % |
| Sugarcane (trial), three collections | 892 | 97 % | 90 % | never said | 88 % |
| · smartphone photos, Daphal & Koli | 578 | 96 % | 86 % | never said | 83 % |
| · Shikalgar et al. (rust, yellow leaf, healthy only) | 209 | 100 % | 99 % | never said | 99 % |
| · Thite et al. (rust, yellow leaf, healthy only) | 105 | 98 % | 98 % | never said | 96 % |
| Paddy leaf close-ups (trial) | 132 | 88 % | 70 % | never said | 61 % |
| Other crops, field photos (PlantDoc) | 210 | 85 % | 73 % | 85 % | 61 % |

\* right answers out of all photos; the rest are "Not sure" or wrong. On lab photos (PlantVillage, 10,758 held-out photos, plain background) the model's top pick for the chosen crop is right 97 % of the time.

**These numbers are optimistic.** The test photos come from the same collections as the training photos (same fields, cameras and season; near-copies were kept on one side of the split). A new farm is more like a collection the model has never seen, and there it does much worse:

- **Sugarcane.** The previous model, trained on one collection only, was right on 41 % of the Shikalgar photos and 9 % of the Thite photos (it called most healthy leaves red rot, because of the background). That is why the two collections were added. In a test that leaves one whole collection out (a simpler model on the same image features), training on one collection gave 55 % and 26 % right on the other two, and training on two gave 66 % and 44 %. More collections help, but a new farm will still see more mistakes than the table shows, so sugarcane is now a **trial crop** too.
- **Wheat** has only one collection, so this test cannot be done; expect less than 88 % in other fields. The wheat photos are small (224×224).
- **Paddy**: see below.

The current model (December 2026) against the previous one, on test photos that neither of them trained on: wheat 88 % vs 89 % right overall (1,200 photos), sugarcane from the first collection 82 % vs 86 % (99 photos), paddy close-ups 55 % vs 59 % (80 photos). The differences are 3 to 4 photos on the smaller sets, so about the same there, and much better on the new sugarcane collections.

By disease (crop chosen, the model's top pick):

| Crop | Works well (75 % or more) | Fair (50–74 %) | Weak (under 50 %) |
|---|---|---|---|
| Wheat (300 photos each) | head scab 93 %, healthy 90 %, powdery mildew 89 %, rust 86 % | | |
| Sugarcane (69–325 each) | rust 92 %, yellow leaf 91 %, mosaic 90 %, healthy 86 % | red rot 74 % | |
| Paddy (13–44 each) | healthy 100 %, sheath blight 86 % | brown spot 70 % | **bacterial leaf blight 29 %, blast 27 %, leaf scald 15 %** |
| Others (PlantDoc, about 10 each, so rough) | apple cedar rust 90 %, apple scab 80 %, capsicum bacterial spot 100 %, grape black rot 88 %, potato late blight 75 %, pumpkin powdery mildew 100 %; healthy apple, grape, cherry, peach, strawberry and capsicum leaves 89–100 % | tomato late blight 70 %, tomato yellow leaf curl 67 %, tomato septoria 64 %, potato early blight 62 %, tomato early blight 56 %, maize common rust 50 % | maize northern leaf blight 42 %, healthy tomato 38 %, tomato bacterial spot 33 %, tomato mosaic virus 30 %, tomato leaf mould 17 % (6 photos), maize grey leaf spot 0 % (4 photos) |

Nine diseases have no field test photos and were checked only on lab photos: apple black rot, cherry powdery mildew, grape esca and leaf blight, citrus greening, peach bacterial spot, strawberry leaf scorch, tomato spider mites and tomato target spot.

**Picking the wrong crop.** If the farmer picks another crop than the one in the photo, the app still gives a confident answer for 8 % of wheat photos, 1 % of sugarcane, 3 % of paddy and 11 % of the other field photos; otherwise it says "may be another crop" or "not sure".

**Photos that are not leaves** (15 test images: a building and a flower, close crops of them, noise, plain colours, the app icon): all 15 are refused when the crop is sugarcane, and 13 for wheat, paddy and tomato. The ones that get through are close crops of the flower and building photos that show green plants. Plain, black and very dark photos are never judged. Screenshots of the app's own screens, which show leaf photos on a white page, can still fool it.

### Why paddy and sugarcane are trial crops

Their results never say "Very likely", and every result tells the farmer to confirm with the agriculture officer, KVK or Kisan Call Centre before spraying. Sugarcane: see above. Paddy:

The paddy photos used are 897 close-ups of single leaves, taken in five sessions on four days in October 2023. The test above keeps photos taken in the same minute together, but photos from one session still look alike, so it is optimistic. In a stricter test, trained on four sessions and tested on the fifth (each in turn), the model was right 57 % of the time: healthy, brown spot and sheath blight about 75–80 %, but blast 18 %, leaf scald 12 % and bacterial leaf blight 6 %.

More paddy photos were tried in December 2026: three more open collections (Sethy et al. from Odisha, Dhan-Shomadhan from Bangladesh, Shakeel et al.; about 6,200 photos of blast, brown spot, bacterial leaf blight, leaf scald and sheath blight). They did not help. Trained on all the other collections and tested on one it had not seen (a simpler model on the same image features), the model was right on 20 % of the close-ups, 18 % of Dhan-Shomadhan and 45 % of Sethy (trained on the close-ups alone: 24 % and 23 %). With them, the app's model got much worse on the close-ups (on 30 test photos that neither version trained on, 7 % right instead of 33 %) and a little worse on wheat (85 % instead of 89 %), so they were left out (see the note in `ml/train_head.py`). The open paddy photo sets differ so much (background, camera, how the leaf is held) that a model learns the collection more than the disease.

The larger Paddy Doctor collection (whole-plant photos) was also tried and dropped earlier: a model trained on it was right only 34 % of the time on field visits it had not seen, and its image features could tell the rice variety apart 93 % of the time. This is why tungro, hispa, downy mildew, bacterial leaf streak, panicle blight and stem borer damage are not in the photo check.

What would help most: a few hundred photos per paddy and sugarcane disease from your own fields, on different days, each confirmed by a plant-protection expert. Field test mode collects exactly these (see [`docs/FIELD_TEST.md`](docs/FIELD_TEST.md), "After the test").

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
# Two more sugarcane collections (Hugging Face mirrors by AgML), two parquet files each:
for set in sugarcane_leaf_disease_classification sugarcane_disease_classification; do
  for part in 00000 00001; do
    mkdir -p data/hf/$set/data
    curl -L -o data/hf/$set/data/train-$part-of-00002.parquet \
      https://huggingface.co/datasets/Project-AgML/$set/resolve/main/data/train-$part-of-00002.parquet
  done
done
python unpack_hf.py        # parquet -> data/hf_img/<collection>/<class>/*.jpg and data/hf_img/index.csv
python extract_all.py      # cache image features for PlantVillage and PlantDoc (with augmented copies)
python extract_new.py      # ... and for wheat, sugarcane (all three collections) and paddy
python train_head.py       # classifier head, calibration, thresholds -> export/
python eval_app.py export  # check it the way the app uses it, per crop, plus photos that are not leaves
cp export/crop-disease-fp32.onnx ../public/model/crop-disease.onnx
cp export/meta.json ../public/model/meta.json   # the app ignores the extra report fields
```

Check the folder names after unzipping: `labels.py` expects `data/wdid/{Healthy,PoweryMildew,Rust,Scab}`, `data/sugarcane/{Healthy,Mosaic,RedRot,Rust,Yellow}` and `data/rice_leaf/rice_leaves/<class>/images`. Each path can also be set with an environment variable (`WHEAT_DIR`, `SUGARCANE_DIR`, `RICE_LEAF_DIR`, `PLANTVILLAGE_DIR`, `PLANTDOC_DIR`).

The `sugarcane_disease_classification` mirror (Shikalgar et al.) was no longer public on 7 December 2026, a few hours after it was downloaded for the shipped model. If it is still missing, `unpack_hf.py` leaves it out and the model trains with the other two sugarcane collections; see the comment in `unpack_hf.py` for the probable original. Other paddy collections can be unpacked too (`PADDY_SOURCES` in `unpack_hf.py`, then `python extract_new.py paddy_extra`); `train_head.py` explains why they are not used.

`finetune.py` also trains the last 30 layers of the image model on field and lab photos (CPU, about 30 minutes). It was written for the first 38 classes and stops with a message until it is updated for wheat, sugarcane and paddy. With the data of the time it did not help: field accuracy stayed the same within noise (62 % vs 61 % right answers overall), and it was worse at refusing photos that are not leaves (it refused 10 of 26 non-leaf images, against 17 for the current model). So the shipped model is the one from `train_head.py`. Try `finetune.py` again once there are more field photos.

The splits keep photos of the same leaf together (PlantVillage leaf groups), and the PlantDoc test set is only used for the final report, so the numbers above are not inflated by leakage. `compare_backbones.py` records why MobileNetV2 was chosen over EfficientNet-Lite4.

## Data and licences

- **PlantVillage** (lab photos, 54,305 images): Hughes & Salathé, 2015, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Because the model is trained on it, treat the model files in `public/model/` as **CC BY-SA**: credit PlantVillage and share changes to the model under the same licence.
- **PlantDoc** (field photos, 2,598 images): Singh et al., 2020, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Wheat** (8,000 field photos, 224×224): [houzhs/wdid](https://github.com/houzhs/wdid), published in a repository under **GPL-3.0**. It is not clear how GPL applies to a model trained on images; check before you ship the model commercially.
- **Sugarcane** (2,521 smartphone photos from Maharashtra): Daphal & Koli, 2022, *Sugarcane Leaf Disease Dataset*, Mendeley Data, listed there as CC BY 4.0. The copy used here came from a GitHub mirror ([rhea0427/crop-defect-detection-v1](https://github.com/rhea0427/crop-defect-detection-v1)) because Mendeley could not be reached, so the licence was not checked against the original record.
- **Sugarcane, two more collections from Maharashtra** (only their rust, yellow leaf and healthy photos are used): Thite, Suryawanshi, Patil & Chumchu, 2023, *Sugarcane Leaf Image Dataset*, Mendeley Data, doi:10.17632/9twjtv92vk.1 (paper: *Data in Brief* 53, 110268, 2024), and Shikalgar et al., 2024; both [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), downloaded from the AgML mirrors on Hugging Face (`Project-AgML/sugarcane_leaf_disease_classification` and `Project-AgML/sugarcane_disease_classification`).
- **Paddy leaf close-ups** (897 original photos; the 2,900 generated copies in the set are not used): Kaggle *rice-disease-dataset* (anshuhlm257), via [ai-agriculture-circuits-and-systems/rice_leaf_disease_classification](https://github.com/ai-agriculture-circuits-and-systems/rice_leaf_disease_classification), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **MobileNetV2** weights: ONNX Model Zoo, Apache 2.0.
- **onnxruntime-web**: MIT.

Pictures in the app itself (`public/hero-paddy-*.webp`, `public/crops/`), all cropped and resized:

- **Paddy field** on the home and language screens, and the paddy tile: two photos from the Kaggle *rice-disease-dataset* above, CC BY 4.0.
- **Wheat tile**: one field photo from the *Global Wheat Head Dataset* (David et al., 2021), CC BY 4.0, via the Hugging Face copy `yinsights8/global-wheat-detection-hf`. The GPL wdid photos are not used in the app's pictures.
- **Sugarcane tile**: one photo from Daphal & Koli (above), CC BY 4.0.
- **Maize tile and the leaf cut-outs** (tomato, potato, pepper, apple, grape, orange, peach, cherry, strawberry, squash): healthy-leaf photos from PlantVillage, CC BY-SA 3.0, with the background removed.
- **Logo** (`public/icon.svg`, `src/components/Logo.tsx`): drawn for this project.
- **Fonts**: Baloo 2 and Mukta (SIL Open Font License), bundled through Fontsource so they work offline. **Animation**: [Motion](https://motion.dev), MIT.
- **Contour lines** (the map-like rings behind the screens, like the height lines on a survey map of a field): drawn by code in `src/components/fx.tsx`, no image files.
- **Weather** for "Good time to spray?": [Open-Meteo](https://open-meteo.com), data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), credited on that screen and on the home screen.

## Limits

- It is guidance, not a lab test. It says so on every result.
- Cotton, chilli, onion, soybean diseases and pulses are not covered yet (no open field-photo dataset was used for them).
- Paddy: only six problems are in the photo check (see above), and it is weak on blast, bacterial leaf blight and leaf scald. Pests (stem borer, hispa, leaf folder, plant hoppers), tungro, downy mildew, bacterial leaf streak and panicle blight are not covered. For stem borer, hispa, tungro, downy mildew, leaf streak and panicle blight the open photos found (Paddy Doctor; for tungro also Sethy and Dhan-Shomadhan) did not teach the model to recognise them on photos from elsewhere; no open photos of leaf folder or plant hopper damage were used.
- Sugarcane: only five problems are in the photo check. The two newer collections also have smut, grassy shoot, pokkah boeng, banded chlorosis, sett rot, brown spot, mites and others; adding them needs advice and doses in both languages, checked by an agronomist, and photos from more than one collection each.
- Photo quality matters: one leaf, filling the frame, in daylight.
- Nutrient shortages are found by questions, not by the photo model.
