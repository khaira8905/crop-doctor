# What only you can do

Everything else (code, database, tests, deployment settings) is done or can be done by Claude.
These steps need your accounts, your keys or your judgement.

Steps 1 and 2 can be handed to **Claude Cowork**, which does them in your browser: paste the
prompt in [`COWORK_PROMPT.md`](COWORK_PROMPT.md).

All the account steps are done (December 2026). The app is live at
**https://fasal-saathi-app.vercel.app** (Vercel project `fasal-saathi`; `fasal-saathi.vercel.app`
belongs to another team). The first address, https://crop-doctor-rose.vercel.app, still works.
Both passed every live test. The prompts used are [`COWORK_PROMPT.md`](COWORK_PROMPT.md) and
[`COWORK_FINISH_PROMPT.md`](COWORK_FINISH_PROMPT.md). "Ask Claude now" is off: add
`ANTHROPIC_API_KEY` (step 2) if you want it.

## 1. Create the GitHub repository (2 minutes) — needed before deployment

Claude's GitHub access cannot create repositories, so:

1. Go to https://github.com/new
   - Name: `crop-doctor`
   - **Private**
   - Do **not** add a README, .gitignore or licence (the code already has them).
2. Give the Claude GitHub App access to it:
   https://github.com/apps/claude/installations/select_target → your account → *Only select
   repositories* → add `crop-doctor` → Save.
3. Let Vercel read it too, so every push deploys: if your Vercel account is not linked to GitHub
   yet, Vercel → **Account Settings → Authentication / Git** → connect GitHub; then make sure the
   **Vercel** GitHub App can see `crop-doctor`
   (https://github.com/apps/vercel/installations/select_target → your account → add the repo).
4. Tell Claude "the repo is ready". Claude then pushes the code and connects it to Vercel.

If you prefer to push it yourself, from a copy of the code:

```bash
git remote add origin https://github.com/khaira8905/crop-doctor.git
```

```bash
git push -u origin main
```

## 2. Vercel: the Supabase secret key (needed for field test mode)

The Vercel project needs one secret that Claude is not allowed to read: the Supabase **secret
key**. Without it the app works, but saving field samples fails with "Storage is not set up".

1. Supabase dashboard → project **crop-doctor** (`lhvibuduitoctpfccntn`) → **Project Settings →
   API Keys** → **Secret keys** → create one (name it `vercel`) and copy it (`sb_secret_…`).
2. Vercel dashboard → project **fasal-saathi** → **Settings → Environment Variables** → add:

   | Name | Value | Notes |
   |---|---|---|
   | `SUPABASE_SECRET_KEY` | the `sb_secret_…` key | Mark it **Sensitive**. Production and Preview. |
   | `SUPABASE_URL` | `https://lhvibuduitoctpfccntn.supabase.co` | Claude sets this one if it creates the project. |
   | `FIELD_TEST_CODE` | a code you choose, e.g. 3 random words | Give it only to your testers. Claude can set one and tell you. |
   | `ANTHROPIC_API_KEY` | optional, from https://console.anthropic.com → API keys | Turns on **Ask Claude now** in field test mode. Each answer is billed to your Anthropic account. |
   | `CLAUDE_MODEL` | optional | Default `claude-opus-5-5`. |

   Alternatively, Vercel → **Integrations → Supabase** connects the project and adds the keys for
   you (check that the secret key variable is called `SUPABASE_SECRET_KEY` or
   `SUPABASE_SERVICE_ROLE_KEY`; both work).
3. **Deployments → … → Redeploy** the latest deployment, because new variables only reach new
   deployments.
4. Check: open `https://<your-project>.vercel.app/api/health`. It should say
   `{"ok":true,"fieldTestReady":true}`.

Never put the secret key in the code, in GitHub, or in a `VITE_` variable: anything starting with
`VITE_` is shipped to every phone.

## 3. Render: not needed

You asked for Supabase, Render and Vercel. Render is not used, on purpose:

- **Vercel** serves the app (the frontend) and runs the backend: the files in `api/` become
  Vercel Functions, which start on demand. No server has to run all the time.
- **Supabase** stores the field samples (database) and their photos (storage).
- The disease check itself runs **on the phone**, offline. There is no model server to host.

Render would only be useful for an always-on server (for example to retrain the model in the
cloud). Render's free web services also sleep when idle, which would make the first save of
the day slow. One host fewer means one bill and one dashboard fewer. If you still want it on
Render later, the API code in `server/` is plain TypeScript and can be wrapped in a small Node
server.

## 4. Keep Supabase awake

Free Supabase projects are **paused after about a week without use**. A paused project makes
"Save sample" fail. Before a field visit, open the Supabase dashboard; if the project says
*Paused*, click **Restore**. During regular field testing it stays awake.

## 5. The field test itself

Follow [FIELD_TEST.md](FIELD_TEST.md):

- Ask farmers before photographing their fields; GPS only with their consent.
- Ask the farmer and the expert or dealer **before** they see the app's answer.
- Paste the same question (the **Copy question** button) into ChatGPT, Astra and the Claude app,
  each in a new chat, with the same photo.
- Get a **confirmed answer** from the KVK, an agriculture officer or a lab where you can.
- Send back the CSV, or leave the samples in Supabase: confirmed field photos are what will make
  the next model better.

## 6. Decisions only you can make

- **Who gets the tester code.** Anyone with it can add and edit samples (not delete them).
  To lock someone out, change `FIELD_TEST_CODE` in Vercel and redeploy.
- **Public or private link.** The app link can be shared with farmers; field test mode stays
  hidden behind the code. If you want the whole site private during testing, turn on Vercel
  **Deployment Protection** (Settings → Deployment Protection).
- **When paddy and sugarcane stop being "trial" crops.** The README explains why they are marked
  as trial crops. Once field samples show the app is right often enough on your farms, the
  notice can be removed (`TRIAL_CROPS` in `src/data/catalog.ts`).
