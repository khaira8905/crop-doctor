# Field test guide

How to test Fasal Saathi in real fields and compare it, photo by photo, with the farmer, an expert
or dealer, and other AI models (ChatGPT, Astra, Claude).

The app's numbers in the README come from photo collections. Only photos from your own fields,
with an answer that an expert has confirmed, tell you how well it works for your farmers.

## Before you go

1. Open the app on your phone (the Vercel link) **while you have internet**, choose the language
   and wait for "Ready to work without internet". After that the photo check works offline.
2. On the home screen tap **Field test**, enter the tester code (the `FIELD_TEST_CODE` set in
   Vercel) and your name. Home now says "Field test mode is on".
3. Take a pen and paper, or a second phone, for the expert's and farmer's words.

Field test mode is the only part of the app that sends anything off the phone: the photos you
**save as samples**, with the app's answer, go to the project's private Supabase storage. Normal
checks still stay on the phone. Ask the farmer before you photograph their field, and use GPS only
if they agree.

## For each plant

1. **Pick the crop and take the photo** in the app as a farmer would: one sick leaf, close, in
   daylight, in focus. One problem per photo.
2. **Before you show anyone the app's answer**, ask:
   - the **farmer**: "What do you think this is?" (their words count, even if it is "I don't know");
   - the **expert / dealer**: the same question.

   They must not see the app's answer first, or they may simply agree with it.
3. Scroll to the bottom of the result: **Field test: save this sample**. Type the place
   (village, field) and, if you want, tap **Add GPS location**. Tap **Save sample**.
   - With signal: "Saved and sent." Tap **Add opinions**.
   - Without signal: "Saved on this phone." It is sent by itself when the phone is back online
     (or tap **Send now** on the Field test page). Add the opinions later.
4. **Add opinions** (Field test page → the sample):
   - **Farmer** and **Expert / dealer**: choose the closest answer and type what they said.
   - **ChatGPT, Astra, Claude (app)**: tap **Copy question for AI apps**, open the AI app, attach
     the *same* photo (the one on your phone, or **Open photo** → save), paste the question, and
     record the answer it gives on its first line. Use a new chat for every photo so earlier photos
     do not influence it.
   - **Claude (automatic)**: if the server has an Anthropic API key, **Ask Claude now** sends the
     same photo and question to Claude and saves its answer.
5. **Confirmed answer**: fill this in only when someone you trust has decided — the KVK, an
   agriculture officer, a plant pathologist, or a lab. Write who in **Confirmed by**. If nobody
   could decide, leave it empty: the sample stays in the list but is not counted.
6. Tap **Save changes**.

### Why the same question

Every AI model gets the same words (the app's list of diseases for that crop, plus "other" and
"not sure"), so the answers can be compared fairly with each other and with the app. The question
tells the model which crop it is, just as the farmer tells the app. The farmer and the expert may
answer freely; pick the closest item, and choose **Something else** when it is not in the list.

## Reading the results

The **Field test** page shows, for each source, how many of the confirmed samples it got right:

| Line | Meaning |
|---|---|
| This app | The app's answer. "Not sure" and "may not be this crop" count as *no answer*, not as wrong. |
| Farmer, Expert / dealer | What they said before seeing the app's answer. |
| ChatGPT, Astra, Claude (app) | The answer each AI app gave to the same question and photo. |
| Claude (automatic) | Claude through the API, same question. |

"No answer" is shown separately: a source that often says "not sure" but is then right is safer
for farmers than one that always answers and is often wrong. Look at both numbers.

**CSV** downloads every sample with all opinions, for a spreadsheet (Excel, Google Sheets). The
Supabase dashboard (Table editor → `field_samples`, Storage → `field-photos`) has the same data.

## How many samples

- At least **10 confirmed samples per disease** you care about, and as many healthy leaves,
  before you trust a percentage. With 10 samples, one mistake moves the score by 10 points.
- Spread them over several fields, villages and days (light, leaf age and weather change the
  photos), and over several testers if you can.
- Paddy, sugarcane and most vegetables (bottle gourd, okra, brinjal, chilli, onion, pumpkin,
  ridge gourd, radish) are **trial crops** in the app: either the model was right much less often on
  photo collections it had not seen, or all its photos came from one collection, so it could not be
  tested on photos from elsewhere (see "How good is it?" in the README). Their field results matter
  most. Save every sample of them you can, including ones the app gets right.

## Without a KVK: a quick check with local people

If no KVK, agriculture officer or lab can confirm the problems, a smaller check still shows whether
the app is working:

- **Who:** a few farmers, a fertiliser seller, and a local pesticide dealer who diagnoses plants
  (ideally with a BSc in Agriculture). Ask each of them **before** they see the app's answer, and
  save their answers as **Farmer** and **Expert / dealer**.
- **Confirmed answer:** fill it in only when the dealer who diagnoses plants is sure *and* the farmer
  agrees (or the damage is unmistakable, like yellow mosaic or rust powder on the fingers). Write
  who, for example "Ramesh, pesticide dealer, BSc Ag". Leave it empty when they disagree.
- **Read the result as a rough check,** not a measured accuracy: a dealer can be wrong, and may lean
  towards a disease that needs a spray. If the app and the dealer agree on most plants, it is working;
  where they often disagree on one disease, that disease needs better photos.
- **Also try the photo check:** a photo of a vehicle or a person (the app should say "not a photo of
  a crop leaf"), and a leaf of one crop with another crop picked (it should say "this looks like …").
- **Doses:** ask the dealer to read the doses for the sprays he sells and note any he would change.
  Send those notes back with the CSV.

## A fair test

- Don't retake a photo until the app gives the answer you expect: save the first photo you would
  have used. If you also want a better photo, save it as a second sample.
- A dealer who sells crop protection products may lean towards a disease that needs a spray. That
  is part of what you are measuring, but use the KVK or a lab for the **confirmed** answer.
- Keep the AI apps on their default settings and note the model name in the text if you know it;
  models change over time.
- Wrong answers are the useful part: they show which diseases need more training photos. Send
  the CSV (or the Supabase table) back so the model can be retrained with confirmed field photos.

## After the test: improving the model

Confirmed field samples are the best training data the app can get. With 30 or more confirmed
photos per crop, they can be added to the training set (see "Retrain the model" in the README):
export the photos from Supabase Storage, put each in a folder named after its confirmed class,
and add them as a new source in `ml/labels.py`. Keep some of them apart as a test set, so the next
version is measured on photos it has never seen.
