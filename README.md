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
2. A small image model (MobileNetV2, 15 MB) runs **on the phone** with onnxruntime-web. It scores the centre of the photo and its mirror image and averages the two.
3. The app answers in one of these ways:
   - **not a crop photo**: a small check on the image features catches photos of people, vehicles, animals, rooms and the like, and says "This is not a photo of a crop leaf", with what it looks like when it can tell ("It looks like a vehicle"). Plain or black photos (almost no contrast) are not judged at all.
   - **another crop**: if the photo is clearly a different crop the app knows, it says so ("This looks like cauliflower, not wheat"), shows that crop's result and offers to check again with the right crop. If it is not clearly any crop it knows, it says the photo may be of another crop.
   - **sure enough**: only the diseases of the chosen crop are considered; the disease with its full treatment card, marked "Very likely" or "Likely" (the bands are set on held-out field photos so that "Very likely" is right about 9 times in 10),
   - **not sure**: it shows the two or three closest matches, tips for a better photo and whom to call (Kisan Call Centre, 6 am to 10 pm, or the district KVK) instead of guessing.
   - **trial crops** (paddy, sugarcane and most vegetables): results never say "Very likely" and carry a note to confirm with an agriculture officer before spraying (see [Trial crops](#trial-crops)).
4. The text and doses come from `src/data/catalog.ts` (doses, products, repeat interval) and `src/locales/*.ts` (all words). The model never writes advice; it only picks a class.

| Folder | What is there |
|---|---|
| `src/data/catalog.ts` | Crops, diseases, spray products and doses (per litre), nutrient rules |
| `src/locales/` | One file per language (vegetable diseases in `veg.en.ts`, `veg.hi.ts`): every word on screen and all disease/nutrient text |
| `src/lib/diagnose.ts` | Turns model scores into "disease / healthy / not sure / another crop / not a crop" |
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

The photo check has 99 classes on 26 crops. The crop picker lists the crops most grown in Uttar Pradesh first.

| Crop | Problems the photo check knows |
|---|---|
| **Wheat** (गेहूँ) | rust (yellow, brown or black), powdery mildew, head scab (on the ear), healthy |
| **Paddy** (धान; the rice plant, *Oryza sativa*): **trial** | blast, brown spot, bacterial leaf blight, leaf scald, sheath blight, healthy |
| **Sugarcane** (गन्ना): **trial** | red rot, mosaic, rust, yellow leaf, healthy |
| **Potato** (आलू) | early blight, late blight, healthy |
| **Black gram, urad** (उड़द) | yellow mosaic, leaf crinkle, leaf spot, powdery mildew, healthy |
| **Cauliflower** (फूलगोभी) | black rot, Alternaria leaf spot, downy mildew, caterpillar holes, healthy |
| Bottle gourd (लौकी): trial | Alternaria leaf blight, anthracnose, downy mildew, mosaic, healthy |
| Brinjal (बैंगन): trial | leaf spot, mosaic, insect damage, white mould, wilt, healthy |
| Okra (भिंडी): trial | leaf spot, downy mildew, leaf curl and yellow vein mosaic, healthy |
| Chilli (मिर्च): trial | leaf spot, leaf curl (thrips and mites), powdery mildew, healthy |
| Onion (प्याज): trial | leaf blight (Stemphylium and purple blotch), iris yellow spot, healthy |
| Pumpkin (कद्दू): trial | bacterial leaf spot, downy mildew, mosaic, powdery mildew, healthy |
| Ridge or sponge gourd (तोरई): trial | Alternaria, angular leaf spot, insect damage, mosaic, healthy |
| Radish (मूली): trial | Alternaria black leaf spot, downy mildew, flea beetle, mosaic, healthy |
| Tomato, maize, capsicum, apple, grape, citrus (greening only), peach, cherry, strawberry | the PlantVillage diseases of each crop |

**Advice only** (crop guide, no photo check): mustard, peas, spinach, lentil and cucumber. There was no usable open photo set for them: the lentil photos are small stretched copies, and the cucumber set is mostly copies of the same photos, so copies would have landed in both training and test.

For other crops the app offers the nutrient check and the Kisan Call Centre.

### How good is it?

Measured with `ml/eval_app.py`, which runs the exported model the way the app does (photo and mirror image, the farmer's crop, the same rules as `diagnose.ts`), on test photos never used for training or tuning (December 2026 model):

| Test photos | Photos | App gives an answer | …and it is right | "Very likely" is right | Right overall* |
|---|---|---|---|---|---|
| Wheat, two collections | 1,503 | 96 % | 89 % | 97 % | 86 % |
| Paddy (trial), three collections | 489 | 92 % | 76 % | never said | 70 % |
| Sugarcane (trial), four collections | 928 | 96 % | 91 % | never said | 88 % |
| Potato, field photos (Indonesia; late blight and healthy) | 82 | 98 % | 99 % | 100 % | 96 % |
| Black gram, two collections | 696 | 98 % | 99 % | 100 % | 97 % |
| Cauliflower, three collections | 492 | 98 % | 87 % | 97 % | 85 % |
| Bottle gourd (trial), two collections | 303 | 96 % | 83 % | 95 % | 80 % |
| Brinjal (trial) | 613 | 61 % | 75 % | never said | 45 % |
| Okra (trial) | 225 | 94 % | 88 % | never said | 82 % |
| Chilli (trial) | 64 | 100 % | 88 % | never said | 88 % |
| Onion (trial) | 119 | 97 % | 80 % | never said | 78 % |
| Pumpkin (trial) | 300 | 94 % | 82 % | never said | 77 % |
| Ridge or sponge gourd (trial) | 183 | 92 % | 77 % | never said | 71 % |
| Radish (trial) | 420 | 100 % | 100 % | never said | 100 % |
| Other crops, field photos (PlantDoc) | 210 | 86 % | 73 % | 83 % | 63 % |

\* right answers out of all photos; the rest are "Not sure" or wrong. Trial crops never say "Very likely" in the app.

**These numbers are optimistic.** The test photos come from the same collections as the training photos (same fields, cameras and season; near-copies were kept on one side of the split). A new farm is more like a collection the model has never seen, and there it does worse. Most vegetable collections are from Bangladesh, a few from India; the radish photos, for example, are so alike that 100 % says little about a field in Uttar Pradesh. That is why every crop with a single collection is a trial crop.

By collection, for the crops with more than one: paddy close-ups 73 %, Bangladesh 2025 field photos 65 %, Rifat et al. 72 %; sugarcane Daphal & Koli 83 %, Thite 89 %, Shikalgar 100 %, Kolase & Jadhav 95 %; bottle gourd Billah 66 %, Nirob 99 %; cauliflower 83–100 %; black gram 92–98 %.

**Paddy photos from Bangladesh.** Two more paddy collections (Bangladesh, field photos) were tried in December 2026 by training with and without them and testing on photos that neither version trained on. Without them the model was right on 85 % of the close-ups, 48 % of the 2025 field photos and 18 % of the Rifat photos; with them 79 %, 68 % and 74 %. So they are in the shipped model. (Earlier tries with other paddy sets did not help; see below.)

By disease (crop chosen, the model's top pick, held-out photos): most are 75 % or more. The weak ones are brinjal leaf spot (31 %) and white mould (1 of 9 photos), okra leaf curl (47 %), ridge gourd angular leaf spot (47 %), pumpkin bacterial leaf spot (53 %), bottle gourd Alternaria (58 %), paddy bacterial leaf blight (59 %), and on the few PlantDoc field photos tomato leaf mould, tomato mosaic virus, maize grey leaf spot and potato early blight (under 40 %). The full list is printed by `train_head.py`.

**Photos that are not crops.** A small check on the image features (trained on 2,212 COCO photos of people, vehicles, animals, rooms and food, with no plants in them) says "This is not a photo of a crop leaf" and, when it can tell, what the photo looks like ("It looks like a vehicle"). On held-out COCO photos it says so for 99 % (with any crop picked, the app gives a crop answer for at most 1 in 500); it turns away none of the crop test photos above. Of 15 harder test images (a building and a flower, close crops of them, noise, plain colours, the app icon), 13 are refused for wheat, paddy and sugarcane and 11 for tomato. Plain, black and very dark photos are never judged.

**Picking the wrong crop.** If the photo is clearly another crop the app knows (that crop gets 86 % or more of the model's weight), it says so ("This looks like cauliflower, not wheat"), shows that crop's result (never "Very likely") and offers to check again with the right crop. When the farmer picks the wrong crop, the app names the right crop for 73–100 % of the photos of most crops (brinjal 56 %, potato 66 %, PlantDoc 38 %), and gives an answer for the wrong crop for at most 10 % (paddy 7 %, potato 10 %, PlantDoc 9 %). When the named crop is above that line, it is right 99–100 % of the time (90 % on PlantDoc). Tomato and apple have very low "is this the crop" floors, so another crop's leaf can still get a tomato answer.

### Trial crops

Their results never say "Very likely", and every result tells the farmer to confirm with the agriculture officer, KVK or Kisan Call Centre before spraying. A crop is a trial crop if it was right much less often on farms it had not seen (paddy, sugarcane), was right on fewer than 8 photos in 10 on its own test photos, or had all its photos from one collection, so it could not be tested on photos from elsewhere: paddy, sugarcane, bottle gourd, okra, brinjal, chilli, onion, pumpkin, ridge gourd and radish.

**Sugarcane.** A model trained on one collection was right on 41 % of the Shikalgar photos and 9 % of the Thite photos (it called most healthy leaves red rot, because of the background). In a test that leaves one whole collection out (a simpler model on the same image features), training on one collection gave 55 % and 26 % right on the other two, and training on two gave 66 % and 44 %. More collections help, but a new farm will still see more mistakes than the table shows.

**Paddy.** The first paddy photos were 897 close-ups of single leaves, taken in five sessions on four days in October 2023. Trained on four sessions and tested on the fifth (each in turn), the model was right 57 % of the time. Three more open collections (Sethy et al. from Odisha, Dhan-Shomadhan from Bangladesh, Shakeel et al.; about 6,200 photos) were tried and left out: trained on all the others and tested on one it had not seen, the model was right on only 18–45 %, and with them the app's model got worse on the close-ups and on wheat (see the note in `ml/train_head.py`). The larger Paddy Doctor collection (whole-plant photos) was dropped too: it was right only 34 % of the time on field visits it had not seen. The two Bangladesh field collections now in the model did help (see above), but paddy stays a trial crop.

**Brinjal** gives an answer for only 61 % of its test photos and says "Not sure" for the rest; with an answer it is right 75 % of the time.

What would help most: a few hundred photos per disease from your own fields, on different days, each confirmed by a plant-protection expert. Field test mode collects exactly these (see [`docs/FIELD_TEST.md`](docs/FIELD_TEST.md), "After the test"), and the guide also explains a quick check with local farmers and dealers when no KVK is near.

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
python unpack_more.py      # vegetables, black gram, and more wheat, paddy, sugarcane and potato -> data/more_img/
python get_not_crops.py    # COCO photos with no plants in them, for the "not a crop" check -> data/coco/
curl -L -o data/imagenet_class_index.json https://storage.googleapis.com/download.tensorflow.org/data/imagenet_class_index.json
mkdir -p data/nltk/corpora && curl -L -o data/nltk/corpora/wordnet.zip https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/corpora/wordnet.zip
python imagenet_groups.py  # which ImageNet classes are vehicles, animals, people ... -> imagenet_groups.json
python extract_all.py      # cache image features for PlantVillage and PlantDoc (with augmented copies)
python extract_new.py      # ... and for wheat, sugarcane, paddy, every more_<crop> set and the COCO photos
python train_head.py       # classifier head, calibration, thresholds -> export/
python eval_app.py export  # check it the way the app uses it, per crop and collection, wrong crop picked, COCO photos
cp export/crop-disease-fp32.onnx ../public/model/crop-disease.onnx
cp export/meta.json ../public/model/meta.json   # the app ignores the extra report fields
```

Check the folder names after unzipping: `labels.py` expects `data/wdid/{Healthy,PoweryMildew,Rust,Scab}`, `data/sugarcane/{Healthy,Mosaic,RedRot,Rust,Yellow}` and `data/rice_leaf/rice_leaves/<class>/images`. Each path can also be set with an environment variable (`WHEAT_DIR`, `SUGARCANE_DIR`, `RICE_LEAF_DIR`, `PLANTVILLAGE_DIR`, `PLANTDOC_DIR`).

The `sugarcane_disease_classification` mirror (Shikalgar et al.) was no longer public on 7 December 2026, a few hours after it was downloaded for the shipped model. If it is still missing, `unpack_hf.py` leaves it out and the model trains with the other two sugarcane collections; see the comment in `unpack_hf.py` for the probable original. Other paddy collections can be unpacked too (`PADDY_SOURCES` in `unpack_hf.py`, then `python extract_new.py paddy_extra`); `train_head.py` explains why they are not used.

`finetune.py` also trains the last 30 layers of the image model on field and lab photos (CPU, about 30 minutes). It was written for the first 38 classes and stops with a message until it is updated for wheat, sugarcane and paddy. With the data of the time it did not help: field accuracy stayed the same within noise (62 % vs 61 % right answers overall), and it was worse at refusing photos that are not leaves (it refused 10 of 26 non-leaf images, against 17 for the current model). So the shipped model is the one from `train_head.py`. Try `finetune.py` again once there are more field photos.

The splits keep photos of the same leaf together (PlantVillage leaf groups; boxes cut from one photo and near-copies in the other collections), and the PlantDoc test set is only used for the final report, so the numbers above are not inflated by leakage. `compare_backbones.py` records why MobileNetV2 was chosen over EfficientNet-Lite4.

## Data and licences

- **PlantVillage** (lab photos, 54,305 images): Hughes & Salathé, 2015, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Because the model is trained on it, treat the model files in `public/model/` as **CC BY-SA**: credit PlantVillage and share changes to the model under the same licence.
- **PlantDoc** (field photos, 2,598 images): Singh et al., 2020, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Wheat** (8,000 field photos, 224×224): [houzhs/wdid](https://github.com/houzhs/wdid), published in a repository under **GPL-3.0**. It is not clear how GPL applies to a model trained on images; check before you ship the model commercially.
- **Sugarcane** (2,521 smartphone photos from Maharashtra): Daphal & Koli, 2022, *Sugarcane Leaf Disease Dataset*, Mendeley Data, listed there as CC BY 4.0. The copy used here came from a GitHub mirror ([rhea0427/crop-defect-detection-v1](https://github.com/rhea0427/crop-defect-detection-v1)) because Mendeley could not be reached, so the licence was not checked against the original record.
- **Sugarcane, two more collections from Maharashtra** (only their rust, yellow leaf and healthy photos are used): Thite, Suryawanshi, Patil & Chumchu, 2023, *Sugarcane Leaf Image Dataset*, Mendeley Data, doi:10.17632/9twjtv92vk.1 (paper: *Data in Brief* 53, 110268, 2024), and Shikalgar et al., 2024; both [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), downloaded from the AgML mirrors on Hugging Face (`Project-AgML/sugarcane_leaf_disease_classification` and `Project-AgML/sugarcane_disease_classification`).
- **Paddy leaf close-ups** (897 original photos; the 2,900 generated copies in the set are not used): Kaggle *rice-disease-dataset* (anshuhlm257), via [ai-agriculture-circuits-and-systems/rice_leaf_disease_classification](https://github.com/ai-agriculture-circuits-and-systems/rice_leaf_disease_classification), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Vegetables, black gram, and more wheat, paddy, sugarcane and potato** (19 collections, December 2026): downloaded from the Hugging Face mirrors made by the AgML project (`Project-AgML/...`) and InriaXagriscienceFM, all listed as [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). `ml/unpack_more.py` lists each mirror, which labels are used and how they map to the app's classes.
  - Bottle gourd: Billah et al. 2025, Mendeley Data doi:10.17632/m9nmyp7r6h.1; Nirob et al. 2025 (CAIR-BGD-2025). Both Bangladesh.
  - Okra: Sowmiya & Thenmozhi 2024, *OkraDiseaseNet*, doi:10.17632/nh7zk4hv8z.1, India.
  - Brinjal: Howlader et al. 2025, doi:10.17632/d3ypkphghb.2, Bangladesh.
  - Cauliflower: *VegNet*, Sara et al. 2022; Durjoy et al. 2025, doi:10.17632/x995snz7p3.1; Ikteshad et al. 2025 (*Comprehensive Vegetable Leaf Disease*). All Bangladesh.
  - Chilli and onion: Aishwarya & Reddy 2024 (*COLD*), doi:10.17632/tf9dtfz9m6.2 and doi:10.17632/7nxxn4gj5s.2, India.
  - Pumpkin: Rashid et al. 2024, doi:10.17632/wtxcw8wpxb.1, Bangladesh. Radish: Rashid et al. 2024, Bangladesh. Ridge gourd: Sheikh et al., Bangladesh, 2023.
  - Black gram: Talasila et al. 2022, doi:10.17632/zfcv9fmrgv.3, India; Shoib et al. 2024, doi:10.17632/z55yrbmn2d.3, Bangladesh.
  - Sugarcane: Kolase & Jadhav 2025, doi:10.17632/69s3nh72rr.1, India.
  - Paddy: IoT-RiceMobileNet field photos, Aman 2025 season, Zenodo doi:10.5281/zenodo.21140529; Rifat et al. 2024, doi:10.17632/vwv3nry3wr.1. Both Bangladesh.
  - Wheat powdery mildew: Önler & Köycü 2024, Zenodo doi:10.5281/zenodo.13137587, Türkiye (boxes cut out of a detection set).
  - Potato: Shabrina et al. 2023, *Potato Leaf Disease Dataset in Uncontrolled Environment*, doi:10.17632/ptz377bwb8.1, Indonesia.
- **Photos that are not crops**: COCO 2017 validation photos (Lin et al. 2014, cocodataset.org; Flickr photos under their owners' Creative Commons licences), from the Hugging Face copy `detection-datasets/coco`. The app ships none of them, only the small check trained on their image features. The names of what a photo looks like come from grouping the ImageNet classes with WordNet (Princeton University, WordNet licence).
- **MobileNetV2** weights: ONNX Model Zoo, Apache 2.0.
- **onnxruntime-web**: MIT.

Pictures in the app itself (`public/hero-paddy-*.webp`, `public/crops/`), all cropped and resized:

- **Paddy field** on the home and language screens, and the paddy tile: two photos from the Kaggle *rice-disease-dataset* above, CC BY 4.0.
- **Wheat tile**: one field photo from the *Global Wheat Head Dataset* (David et al., 2021), CC BY 4.0, via the Hugging Face copy `yinsights8/global-wheat-detection-hf`. The GPL wdid photos are not used in the app's pictures.
- **Sugarcane tile**: one photo from Daphal & Koli (above), CC BY 4.0.
- **Vegetable and black gram tiles**: one photo each from the collections the model learnt them from (above), CC BY 4.0: bottle gourd (Billah et al.), brinjal (Howlader et al.) and radish (Rashid et al.) cut out of their plain backgrounds; chilli and onion (Aishwarya & Reddy), ridge gourd (Sheikh et al.), black gram (Talasila et al.), cauliflower and okra as taken.
- **Maize tile and the leaf cut-outs** (tomato, potato, pepper, apple, grape, orange, peach, cherry, strawberry, squash): healthy-leaf photos from PlantVillage, CC BY-SA 3.0, with the background removed.
- **Logo** (`public/icon.svg`, `src/components/Logo.tsx`): drawn for this project.
- **Fonts**: Baloo 2 and Mukta (SIL Open Font License), bundled through Fontsource so they work offline. **Animation**: [Motion](https://motion.dev), MIT.
- **Contour lines** (the map-like rings behind the screens, like the height lines on a survey map of a field): drawn by code in `src/components/fx.tsx`, no image files.
- **Weather** for "Good time to spray?": [Open-Meteo](https://open-meteo.com), data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), credited on that screen and on the home screen.

## Limits

- It is guidance, not a lab test. It says so on every result.
- Cotton, soybean, mustard, peas, lentil, spinach and cucumber have no photo check (mustard, peas, lentil, spinach and cucumber have advice in the crop guide). Black gram is the only pulse in the photo check.
- Most vegetable photos come from Bangladesh, and each vegetable has one or two collections, so they are trial crops. Brinjal is weak: it says "Not sure" for about 4 photos in 10.
- Paddy: only six problems are in the photo check (see above), and it is weakest on bacterial leaf blight and brown spot (about 6 in 10 right on held-out photos). Pests (stem borer, hispa, leaf folder, plant hoppers), tungro, downy mildew, bacterial leaf streak and panicle blight are not covered. For stem borer, hispa, tungro, downy mildew, leaf streak and panicle blight the open photos found (Paddy Doctor; for tungro also Sethy and Dhan-Shomadhan) did not teach the model to recognise them on photos from elsewhere; no open photos of leaf folder or plant hopper damage were used.
- Sugarcane: only five problems are in the photo check. The two newer collections also have smut, grassy shoot, pokkah boeng, banded chlorosis, sett rot, brown spot, mites and others; adding them needs advice and doses in both languages, checked by an agronomist, and photos from more than one collection each.
- Photo quality matters: one leaf, filling the frame, in daylight.
- The "not a crop" check learnt from everyday photos (people, vehicles, rooms, food). Odd photos it has not seen, such as a screenshot of a leaf photo, can still get a crop answer.
- Nutrient shortages are found by questions, not by the photo model.
