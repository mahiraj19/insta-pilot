# InstaPilot AI

A single-account Instagram quote-posting MVP, built for Mahiraj. React + Vite dashboard, Node.js + Express, Sharp JPEG rendering, optional Gemini text generation, Cloudinary public image upload, official Instagram API, GitHub Actions scheduling.

**Defaults:** Motivation & Quotes, one post per day, 09:00 IST, automatic mode, schedule enabled. Live API calls are OFF by default. No Instagram account has been connected or verified.

## Step 1 — Run locally on macOS
Install Node.js 22+ (e.g. `brew install node` if needed). Unzip this project, then in Terminal:

```bash
cd ~/Downloads/InstaPilot-AI
cp .env.example .env
npm ci
npm run dev
```

Visit http://localhost:5173. Generate a quote, preview and download its JPEG, copy its caption, view schedule and integrations, and toggle the local schedule. The API listens on localhost:3001. Stop it with Ctrl+C. The dashboard is local-only and has no login; do not expose it publicly. Keep the API port 3001 for Vite's default proxy.

## Step 2 — Test without spending anything
In another terminal at the project root:
```bash
npm test
npm run daily
npm run daily
```
The first daily run with LIVE_PUBLISH=false renders data/preview.jpg and records a dry run in data/local-history.json. The second skips the same day. On the dashboard, open Post history or refresh it. No Instagram upload happens. The bank contains 32 distinct original quotes and stops rather than repeating after exhaustion; add more to server/core.js or enable optional AI for long-term operation.

Optional Gemini: obtain your own key at https://aistudio.google.com/apikey and choose a currently available free-tier text model from https://ai.google.dev/gemini-api/docs/pricing. Set GEMINI_API_KEY and GEMINI_MODEL in .env, then restart the server. If generation fails, falls back to the quote bank. Generated quotes are not guaranteed factually or stylistically perfect; review initial samples. OpenAI/ChatGPT API is not required.

## Step 3 — Set up Instagram professional account
1. In Instagram settings, switch the target account to a Creator or Business account if needed.
2. Sign in to https://developers.facebook.com/ and create a Meta app with Instagram API / Instagram Login setup. Use your own Instagram professional account and ensure it is authorized for the app; in development mode this may require adding and accepting an Instagram tester role. Dashboard names and required review can vary.
3. Follow https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/ and the official content publishing guide at https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/content-publishing. Select the permissions instagram_business_basic and instagram_business_content_publishing.
4. Use the Meta dashboard's supported flow to obtain an authorized Instagram access token and Instagram Professional Account ID. Use the current supported API version named in the dashboard (format vNN.N). For ongoing operation obtain a long-lived token if supported per Meta docs and renew before expiration. A password is not needed. Never paste tokens into chat or commit to Git.
5. Instagram Login does not require a linked Facebook Page. Apps serving other users may need Meta App Review and additional access. This starter assumes one owned/authorized account and manual token provisioning; no OAuth UI or automatic renewals.

## Step 4 — Set up public JPEG delivery
Create a free account at https://cloudinary.com/. From its console obtain the cloud name, API key, and API secret. InstaPilot signs the upload server-side and uses the HTTPS image URL for the media creation call. Ensure the uploaded image is publicly accessible. Free limits can change, and generated images are intended to be publicly readable.

## Step 5 — GitHub Actions (works with laptop off)
1. Create a **private**, empty repository on GitHub (no README initialization). On your local project:
```bash
git init
git add .
git commit -m "Initialize InstaPilot AI"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/instapilot-ai.git
git push -u origin main
```
2. Open the repo Settings > Secrets and variables > Actions. Add repository **secrets**: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, IG_USER_ID, IG_ACCESS_TOKEN, optional GEMINI_API_KEY. Add repository **variables**: IG_API_VERSION (current supported version), optional GEMINI_MODEL, LIVE_PUBLISH=false. Do not commit .env. Configure Actions permissions so the workflow token can write to the default branch; this project intentionally commits durable daily status into its private repository. Use a dedicated repository; restrictive branch protection may prevent live publishing.
3. In Actions, select Daily Instagram post, click Run workflow. Download quote-preview artifact. It is a dry run and does not upload to Instagram. The repository is scheduled at 03:30 UTC = 09:00 IST; GitHub scheduling can be delayed. Check quota and billing settings, and keep paid overages disabled if you require zero spend.
4. Once you have verified credentials and preview and are ready for a real post, set repository variable LIVE_PUBLISH=true and run workflow manually. **This publishes immediately once** (not necessarily at 9 AM). Do this only when you want a real public test post. A successful run records the media ID in data/history.json. Further runs on the same IST day skip publishing. The daily cron then handles future days.
5. To stop publishing immediately for future jobs, change LIVE_PUBLISH=false and disable the workflow as needed; already-running jobs are not guaranteed to stop. To change the schedule from the local dashboard, commit and push data/settings.json. The local UI does not directly control the cloud repository and the cron time itself is fixed in .github/workflows/daily.yml.
6. Pull the latest history before checking dashboard records or pushing local settings: `git pull --rebase`. Do not modify/reset published history. Local dry-run history is gitignored. Cloud dry-run records are ephemeral and preview artifacts are retained by GitHub according to your settings.

## Reliability and troubleshooting
- The workflow reserves each IST date and pushes state BEFORE external publication. A same-date record, including a failed/uncertain reservation, prevents accidental duplicate attempts. Concurrency serializes the workflows. This is a fail-closed approach: failures can skip a day. If status is reserved, upload-complete, publishing, or needs-review, check workflow logs, your actual Instagram feed, and any saved container ID. Do not automatically delete the reservation or retry a publish request with an uncertain result. Only after confirming nothing was published may you deliberately resolve the record as a manual recovery.
- If a workflow starts late enough to cross midnight IST, the current IST date is used. The cron is best effort, not an exact-time SLA.
- Errors log service/status summaries, not secrets. Verify credentials, public image URL, account permissions, token expiry, and API version if an external call fails.
- Local dashboard uses JSON files, not MongoDB. There is no public deployment, multi-account support, real analytics, automatic token refresh, OAuth screen, or automatic AI safety moderation in this MVP.
- Free-tier goal: free local quote generation, free Cloudinary allowance, GitHub Actions included allowance, optional limited free Gemini usage. Monitor usage; no zero-cost guarantee. No ChatGPT subscription or API is needed.
- To run built app: npm run build && npm start, then http://127.0.0.1:3001.
