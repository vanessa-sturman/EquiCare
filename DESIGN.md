# EquiCare — Architecture & Product Specification (v3)

## 1. Product Purpose
EquiCare is a calm, mobile-friendly local web app that teaches horse owners how to care for their horse and helps manage daily health safely:
1. **Care Schedule:** Tracks 5 clean categories — Vaccinations (multiple distinct vaccine schedules per horse), Teeth, Worming, Hooves, and Vet & Vitals — with automatic due-date reminders and a Vet Summary copy tool.
2. **Ask EquiCare AI:** Single-column conversational assistant grounded in the active horse’s history, 59 built-in equine health guides, 8 feed guides, and 8 NZ vitamin/mineral guides — powered by a scored, stopword-free offline search engine plus optional live Gemini 2.5 Flash chat.
3. **Feed & Nutrition Guide:** Clean 2-tab workspace separating the interactive Daily Feed Formula Builder (+ collapsible tape-measure Weight Estimator) from the Feed Types, Vitamins/Minerals & NZ Pasture Booklets reference tab.
4. **Gait & Lameness Video Screening:** Slow-motion (`0.25x`–`1x`, `±0.1s` step) player with optional head-height reference line and stride-rhythm tapper, In/Out trot focus window, and high-frame-rate (`videoMetadata` 5–6 FPS) Gemini 2.5 Flash gait screening with farrier history context.
5. **Lump & Wound Assessor:** Interactive labeled horse anatomy map (separating Knee, Hock, Fetlock, and **Tendons (Lower Leg)**), strict deterministic emergency red-flag warnings + monotonic post-AI safety floor, rear-camera capture, full-resolution healing comparisons, automatic Tetanus status checks, and honest offline symptom triage.
6. **Equine Ailments Library:** 59 plain-English guides (incorporating curated NZ Totally Vets & Mad Barn references) searchable with multi-word token matching, plus a 15-term barn glossary.

## 2. Local Python Hub Architecture (`server.py`)
- **Zero External Dependencies:** Runs on Python 3.14 standard library (`http.server.ThreadingHTTPServer`, `sqlite3`, `urllib.request`) + zero-build ES Modules frontend (`index.html`, `css/styles.css`, `js/**/*.js`). Configurable via `PORT` env var (default `8080`).
- **Static Allowlist:** Only serves `index.html`, `/css/*`, `/js/*`, and validated `/media/<safe-id>.<ext>` images. Repo files (`server.py`, `DESIGN.md`, `README.md`, `data/`) are never exposed.
- **SQLite & Media Vault:** Persists state in `data/equicare.db` (WAL mode, thread lock, optimistic `version` checks, persistent phone sessions) via `GET/PUT /api/state` and stores full-resolution compressed photos in `data/media/` via `POST /api/media` and `GET/DELETE /media/<filename>`.
- **Host-Side Gemini Proxy & Phone Pairing:** Stores the Gemini API key privately in `data/secrets.json` (never in browser `localStorage` or URL query strings), sending requests with `x-goog-api-key` headers via `/api/gemini/generate` (filters Gemini 2.5 `thought` parts, sets `maxOutputTokens`/`thinkingConfig`, retries transient `429`/`503`) and `/api/gemini/upload-video` (Resumable Files API). Localhost is auto-trusted; LAN phones pair once using the 6-digit terminal PIN (`HttpOnly; SameSite=Strict` cookie).

## 3. Codebase Map
- `server.py` — Threaded local hub: static allowlist, SQLite `/api/state`, `/api/media`, host Gemini vault & proxy, phone PIN pairing.
- `index.html` & `css/styles.css` — Responsive shell (desktop sidebar, mobile top/bottom bar, modals, toasts, reference-line overlay).
- `js/app.js` — URL hash router (`#dashboard`, `#assistant`, `#care`, `#feed`, `#gait`, `#wounds`, `#ailments/<id>`), store subscriber, pairing prompt, toasts.
- `js/icons.js` — Inline stroke SVG icon library.
- `js/data/` — `ailments.js` (+ `extraAilments1.js`, `extraAilments2.js`, `extraAilments3.js` = 59 guides), `feedGuide.js`, `nutritionSupplements.js`, `seedData.js`.
- `js/services/storage.js` — SQLite-synced store with local cache, multi-vaccine schedule tracking, cross-module clinical context fusion, and strict backup validation.
- `js/services/gemini.js` — Server-proxied Gemini 2.5 Flash client (6-FPS `videoMetadata` video screening + multi-photo healing comparison), stopword-free weighted offline search & RAG retriever, monotonic clinical safety floor (including Tendon lower-leg zone), schema normalizer, and honest offline symptom triage.
- `js/utils/dates.js` & `js/utils/video.js` — Local ISO date math, XSS/URL sanitizers, resilient copy/share cascade, image compression, and video MIME inference.
- `js/views/` — `dashboard.js`, `assistant.js`, `care.js`, `feed.js`, `gait.js`, `wounds.js`, `ailments.js`.
- `js/components/modals.js` — Horse profile, Care entry, Settings/Host Vault, Phone Pairing PIN, and HTTP Copy Fallback modals.

## 4. Clinical & Security Invariants
- Zero fabricated Demo AI diagnoses on real user uploads.
- Pre-selection removed on Wound intake; Eye/Facial Issue auto-locks location to `Head / Eye / Neck`.
- Deterministic monotonic safety floor ensures AI can never downgrade checked red flags (Eye injuries, Joint/Tendon wounds, Active bleeding, Pus/oozing, Rapid growth, Fever/lameness, AAEP >= 4).
- All rendered HTML fields, IDs, dates, and media URLs are strictly escaped/validated against stored XSS.
