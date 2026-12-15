# EquiCare — $0 Cloud Beta Launch Guide (15 Minutes)

This guide takes EquiCare from your local computer (`http://localhost:8080`) to a **live, secure HTTPS link** (e.g. `https://equicare.pages.dev`) that 15–50 real horse owners can install on their iPhones and Androids — **with AI working automatically (no API keys for users!) and NZ$0/month hosting**.

---

## Step 1: Create Your Free Supabase Database & Login (5 mins, $0/mo)
1. Go to [supabase.com](https://supabase.com) and create a free account → **New Project** (`equicare-beta`, region: **Sydney `ap-southeast-2`** — closest to NZ!).
2. Open **SQL Editor → New Query**, paste the entire contents of `cloud/supabase_schema.sql`, and click **Run**.
   - This creates per-user encrypted tables (`user_states`, `ai_usage`, `beta_feedback`), a private photo bucket (`equicare-media`), and **Row-Level Security (RLS)** so users can *never* see each other's horses or photos.
3. Go to **Project Settings → API** and copy:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **`anon` public key** (safe for frontend)
   - **`service_role` secret key** (**KEEP SECRET** — server-only!)

---

## Step 2: Deploy to Cloudflare Pages (5 mins, $0/mo)
1. Push your `equicare` folder to a **private GitHub repository** (make sure `data/` and `data/secrets.json` are NOT pushed — never commit your local API key!).
2. Go to [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages → Create → Pages → Connect to Git**.
3. Pick your `equicare` repo:
   - **Build command:** *(leave blank — zero-build ES modules!)*
   - **Build output directory:** `/`
   - Cloudflare automatically detects the `functions/api/` folder and turns `weather.js`, `weather/search.js`, `gemini/generate.js`, and `account/delete.js` into secure HTTPS APIs!
4. Under **Settings → Environment Variables (Production)**, add these **Encrypted Secrets** (users never see them!):
   - `GEMINI_API_KEY` = your Google AI Studio Gemini API key
   - `SUPABASE_URL` = your Supabase Project URL
   - `SUPABASE_ANON_KEY` = your Supabase `anon` key
   - `SUPABASE_SERVICE_ROLE_KEY` = your Supabase `service_role` key
   - `DAILY_AI_LIMIT` = `15` *(protects your Gemini budget — 15 AI questions/day per beta tester)*

---

## Step 3: Share Your Beta Link With 15–30 Horse Owners!
1. Paste your public `SUPABASE_URL` and `SUPABASE_ANON_KEY` into `js/config.js` and push.
2. Share your `https://equicare.pages.dev` link in NZ Horse & Pony Facebook groups, local Pony Clubs, grazing yards, or `r/Equestrian`.
3. Tell testers:
   - **iPhone (Safari):** Tap **Share → Add to Home Screen**
   - **Android (Chrome):** Tap **⋮ → Add to Home screen**
4. Watch what they actually use for 3–4 weeks before paying for Apple ($165/yr) or Google Play ($42 one-time) developer accounts!
