# Prompt for Claude Cowork: the last account steps

The app is live and tested (https://crop-doctor-rose.vercel.app). These are the steps that are
left, and they need your logins. Open Claude Cowork, make sure you are logged in to
vercel.com and supabase.com in that browser, and paste everything below the line.

When Cowork is done, send its report to the Claude Code session, which re-runs the live tests
on the new address.

---

You are helping me finish putting my app **Fasal Saathi** (फसल साथी) online. It is already
deployed on Vercel and works; these are small account steps in my browser. Work through the
parts in order, check each step on screen before moving on, and stop and ask me if anything looks
different from what is described here, or if a login, two-factor code or payment page appears.

**Rules for the whole task**
- Never paste, type or show a secret key anywhere except the one form field named below. Do not
  put it in this chat, a note, a file or a screenshot description.
- Do not delete, rename or change anything except what a step names. Do not touch other Vercel
  projects, other Supabase projects, or other files in the bucket. Do not make anything public.
- If a step is already done, leave it as it is and say so in the report.

## Part 1: Give the Vercel project the app's name

1. Open https://vercel.com/dashboard and open the project **crop-doctor** (production address
   `crop-doctor-rose.vercel.app`).
2. **Settings → General → Project Name**: change it to `fasal-saathi` and **Save**. If Vercel
   says the name is taken, use `fasal-saathi-app`.
3. **Settings → Domains → Add Domain**: add `fasal-saathi.vercel.app` and connect it to
   **Production**. If Vercel says it is taken or unavailable, try in this order:
   `fasal-saathi-app.vercel.app`, `fasalsaathi.vercel.app`. Do **not** remove
   `crop-doctor-rose.vercel.app`: testers may already have that link.
4. Open `https://<new domain>/api/health`. It must show `"ok":true` and `"fieldTestReady":true`.
   Then open `https://<new domain>/` and check that the Fasal Saathi home screen appears.

## Part 2: Delete two test photos in Supabase

The live test saved two test samples. Their database rows are already deleted; only their photos
are left.

5. Open https://supabase.com/dashboard/project/lhvibuduitoctpfccntn/storage/buckets/field-photos
   (project **crop-doctor**, bucket **field-photos**) and open the folder `2026-12`.
6. Delete exactly these two files, and nothing else:
   - `06601d38-f465-42c3-aae6-885c2d2f2b0c.jpg`
   - `0f3cdc98-72a8-4836-8e72-11c979febb18.jpg`

   If the folder holds other files, leave them: those are real field samples.
7. While you are in Supabase: if the project shows **Paused**, tell me (do not restore it
   yourself).

## Part 3: "Ask Claude now" (only if I say yes)

8. Ask me: "Do you want the **Ask Claude now** button in field test mode? Each answer is billed
   to your Anthropic account." If I say no, skip to the report.
9. If I say yes: open https://console.anthropic.com/settings/keys, click **Create Key**, name it
   `fasal-saathi`, and **let me copy the key myself**. Then open the Vercel project → **Settings →
   Environment Variables** → add `ANTHROPIC_API_KEY` for **Production** and **Preview**, mark it
   **Sensitive**, and tell me to paste the key into the value field. Save it once I have pasted it.
10. **Deployments** → the latest production deployment → **…** → **Redeploy**. Wait until it says
    **Ready**. Open `https://<new domain>/api/health` again; it must still show `"ok":true`.

## Report

Reply with:
- the new project name and the new production address (and that the old address still works);
- whether the two photos were deleted, and whether the Supabase project was paused;
- whether `ANTHROPIC_API_KEY` was added (name only, never the value) and whether you redeployed;
- the result of each check, and anything that failed or that you skipped.

Then tell me to send this report to the Claude Code session, which will run the live tests on
the new address.
