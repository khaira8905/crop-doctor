# Prompt for Claude Code: deploy and test Fasal Saathi

Use this to have Claude Code finish or redo the deployment, for example in a new session after
the GitHub repository exists. Start a Claude Code session on the `crop-doctor` repository (with
the Vercel and Supabase connectors switched on) and paste everything below the line.

---

You are working on **Fasal Saathi** (फसल साथी; called Crop Doctor until December 2026; the
repository and Supabase project keep the name `crop-doctor`), an offline crop disease checker for Indian farmers in Hindi
and English (React + Vite PWA; the disease model runs in the browser with onnxruntime-web).
Read `README.md`, `docs/YOUR_TASKS.md` and `docs/FIELD_TEST.md` first.

**Architecture (keep it this way):**
- Frontend and backend both on **Vercel**: the Vite app is the frontend; `api/*.ts` are Vercel
  Functions (Node, Web `Request`/`Response` handlers) that use the code in `server/`.
- **Supabase** project `crop-doctor` (ref `lhvibuduitoctpfccntn`, region ap-south-1): table
  `public.field_samples` and private bucket `field-photos`, created by
  `supabase/migrations/20261207034554_field_samples.sql`. RLS is on with no policies on purpose:
  only the server, with the secret key, can read or write.
- **GitHub** repo `khaira8905/crop-doctor`, branch `main`, connected to Vercel so every push
  deploys.
- No Render: nothing needs an always-on server.

**Do these, in order, and check each before moving on:**

1. `npm ci`, then `npm run typecheck`, `npm test` and `npm run build`. All must pass.
2. Local end-to-end test of field test mode with the in-memory store:
   `FIELD_TEST_CODE=local-code FIELD_STORE=memory npx vite preview --port 4173` in the
   background, then `node scripts/field-check.cjs <screenshot dir>`. All checks must pass. If
   the training photos under `ml/data` are missing, point `WHEAT_DIR` and `SUGARCANE_DIR` at any
   folders with `Rust/` and `RedRot/` leaf photos, or skip and say so.
3. Supabase: confirm the migration is applied (list migrations / tables). If this is a new
   Supabase project, apply `supabase/migrations/*.sql`. Run the security advisor; the only
   expected note is "RLS enabled, no policy" on `field_samples`, which is intended. Never add a
   policy that lets `anon` read or write it.
4. Vercel: if there is no project yet, create one named `fasal-saathi` from the GitHub repo (framework Vite; the
   settings are in `vercel.json`). Set these environment variables for Production and Preview:
   - `SUPABASE_URL=https://lhvibuduitoctpfccntn.supabase.co`
   - `FIELD_TEST_CODE`: generate three random words and tell the user the code.
   - Do **not** set or ask to see `SUPABASE_SECRET_KEY` or `ANTHROPIC_API_KEY` yourself: ask the
     user to add them in the Vercel dashboard (steps in `docs/YOUR_TASKS.md`), and wait.
   Redeploy after changing variables.
5. Test the live deployment:
   - `GET /api/health` → `{"ok":true,"fieldTestReady":true}` once the secret key is set;
     with the code in header `x-field-code` it also reports `storage` and `claude`.
   - Without the code, `GET /api/samples` → 401.
   - Run `BASE_URL=https://<deployment> FIELD_TEST_CODE=<code> node scripts/field-check.cjs <dir>`.
     It saves two test samples under a tester name starting with "Test tester". Afterwards delete
     them from Supabase (rows in `field_samples` where `tester like 'Test tester%'`, and their
     files in the `field-photos` bucket), and tell the user you did.
   - If `ANTHROPIC_API_KEY` is set, call `POST /api/second-opinion` once for a real sample and
     check that an answer is stored under `opinions.claude_auto`.
   - Run `BASE_URL=https://<deployment> node scripts/browser-check.cjs <dir>` to check the farmer
     flow in English and Hindi, and offline use.
   - If Vercel Deployment Protection is on, these checks get the Vercel login page instead of the
     app: ask the user to turn it off for Production, or use a protection-bypass link.
6. Report: the live URL, the tester code, every check with PASS/FAIL, and anything the user
   still has to do.

**Rules:**
- Never commit secrets, `.env*` files or `.vercel/`. Never print secret values.
- Server-only keys never go in `VITE_` variables or anywhere in `src/`.
- Don't change what the model says to farmers (doses, advice, the trial-crop notices) without
  being asked. Report accuracy only as measured (`ml/eval_app.py`, README tables); say which
  numbers come from photo collections and which from field samples.
- Commit with clear messages and push to `main` only when the checks pass.

**Optional, once field samples are in:** export the confirmed samples (Supabase table + photos),
compare each source's agreement with the confirmed answer (the app's Field test page shows this,
the CSV has the details), and if there are 30+ confirmed photos per crop, add them as a new
training collection (`ml/labels.py`, `ml/extract_new.py`, `ml/train_head.py`), keep a part of
them as a test set, retrain, run `ml/eval_app.py`, and ship the new model only if it is not
worse on any field test set.
