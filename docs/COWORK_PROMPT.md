# Prompt for Claude Cowork: the account steps

The steps in [`YOUR_TASKS.md`](YOUR_TASKS.md) that need your own logins (GitHub, Supabase,
Vercel), written for Claude Cowork, which works in your browser. Open Claude Cowork on your
computer, make sure you are logged in to github.com, supabase.com and vercel.com in that browser,
and paste everything below the line.

Cowork stops halfway: Claude Code (the session that built the app) has to push the code to the
new repository first. When Cowork says so, tell that Claude Code session **"the repo is ready"**,
wait until it says the code is pushed, then tell Cowork **"pushed"**.

---

You are helping me (GitHub user `khaira8905`) put my app **Fasal Saathi** (फसल साथी) online. The code is
finished and tested; it lives in a Claude Code session that cannot use my accounts. Your job is
only the steps that need my logins, in my browser. Work through the parts in order, check each
step on screen before moving on, and stop and ask me if anything looks different from what is
described here or if a login, two-factor code or payment page appears.

**Rules for the whole task**
- Never paste, type or show a secret key anywhere except the one form field named below. Do not
  put it in this chat, a note, a file or a screenshot description. The tester code is not secret:
  you can tell me that one.
- Do not delete, rename or change the visibility of anything that already exists (other
  repositories, apps, projects, keys). Do not make anything public.
- If a step is already done (the repository exists, the app already has access, the variable is
  already set), leave it as it is and say so in the report.

## Part 1: GitHub (do now)

1. Open https://github.com/new and create a repository:
   - Owner `khaira8905`, name `crop-doctor`, **Private**.
   - Leave "Add a README", ".gitignore" and "license" **off**: the repository must stay empty.
2. Give the Claude GitHub App access to it: open
   https://github.com/apps/claude/installations/select_target, choose `khaira8905`, and under
   **Repository access** keep **Only select repositories**, add `crop-doctor` to the repositories
   already listed (do not remove any), and click **Save**. If the app is installed for **All
   repositories**, change nothing.
3. Do the same for the Vercel GitHub App: https://github.com/apps/vercel/installations/select_target
   → `khaira8905` → add `crop-doctor` → **Save**. If the Vercel app is not installed yet, install
   it with **Only select repositories** → `crop-doctor`.
4. Tell me: "Part 1 is done. Tell Claude Code: the repo is ready. Tell me 'pushed' when it has
   pushed the code." Then **wait** for me to say "pushed". Before going on, open
   https://github.com/khaira8905/crop-doctor and check that it now shows files (README.md,
   `src`, `api`, ...). If it is still empty, tell me and wait again.

## Part 2: Supabase secret key into Vercel (after "pushed")

5. Open https://supabase.com/dashboard/project/lhvibuduitoctpfccntn/settings/api-keys (project
   **crop-doctor**). Under **Secret keys**, click **Add new secret key**, name it `vercel`, and
   create it. Keep this tab open; you will copy the key (it starts with `sb_secret_`) in step 7.
6. Open https://vercel.com/dashboard.
   - The app is called **Fasal Saathi**, so the Vercel project is named **`fasal-saathi`** (that
     name becomes the web address). The GitHub repository keeps the old name `crop-doctor`.
   - If a project named **fasal-saathi** or **crop-doctor** already exists (Claude Code may have
     created it), open it. If it is called `crop-doctor`, rename it to `fasal-saathi` in
     **Settings → General → Project Name**, and in **Settings → Domains** add
     `fasal-saathi.vercel.app` (if Vercel says it is taken, try `fasal-saathi-app.vercel.app`).
     Go to **Settings → Git**; if no repository is connected, connect `khaira8905/crop-doctor`.
     Then go to **Settings → Environment Variables** for step 7.
   - If there is no such project: **Add New… → Project**, import `khaira8905/crop-doctor`, and
     change **Project Name** to `fasal-saathi` before deploying. Keep the other settings Vercel detects (framework **Vite**, build `npm run build`, output `dist`; they
     come from `vercel.json`). Open **Environment Variables** on the same page for step 7, then
     click **Deploy**.
7. Add these environment variables, each for **Production** and **Preview**. Skip any that
   already exist.

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | `https://lhvibuduitoctpfccntn.supabase.co` |
   | `SUPABASE_SECRET_KEY` | copy the key from the Supabase tab and paste it straight into this field. Mark it **Sensitive** if the form offers it. |
   | `FIELD_TEST_CODE` | three random English words joined by dashes, for example `river-mango-lamp` (make up your own). This is the code testers type in the app. |

   Do **not** add `ANTHROPIC_API_KEY` unless I ask you to; if I do, I will paste it myself.
8. If the project already existed or variables were added after the first deployment, redeploy:
   **Deployments** → the latest deployment → **…** → **Redeploy**. Wait until it says **Ready**.
   If the build fails, copy the last 30 lines of the build log into your report.
9. **Settings → Deployment Protection**: Vercel Authentication should be **Standard Protection**
   (or off). If it says **All Deployments**, change it to **Standard Protection**, so farmers can
   open the main address without a Vercel login.
10. Check the live site. Find the production address on the project page (it ends in
    `.vercel.app`).
    - Open `https://<address>/api/health`. It must show `"ok":true` and `"fieldTestReady":true`.
    - Open `https://<address>/`. The Fasal Saathi (फसल साथी) home screen must appear (language choice, then
      "Check my crop").

## Report

Reply with:
- the repository link, and which GitHub apps (Claude, Vercel) can see it;
- the Vercel project name and production address;
- which environment variables you added (names only), and the tester code (`FIELD_TEST_CODE`);
- the result of each check in step 10, and anything that failed or that you skipped.

Then tell me to send this report to the Claude Code session, which will run the full tests on
the live site.
