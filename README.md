# EquiCare — Horse Health, Care & Learning Companion

A calm, mobile-friendly local web app powered by a zero-dependency **Python SQLite Hub** that keeps your laptop and phone synced on home Wi-Fi.

## Quick Start

```powershell
python server.py
```

- **On your computer:** Open **http://localhost:8080** in Chrome, Edge, or Firefox.
- **On your phone (same Wi-Fi):** Open the `Phone/LAN` URL printed in the terminal and enter the 6-digit `Phone PIN` once to pair.

## Features

- **Care Schedule:** Track Vaccinations (supports multiple distinct vaccines per horse), Teeth, Worming, Hooves, and Vet & Vitals checks with automatic reminders and one-click Vet Summary export.
- **Ask EquiCare AI:** Ask any horse-care, symptom, or feeding question in plain English — powered by fast offline search across 59 built-in horse health guides and optional live Gemini 2.5 Flash chat grounded in your horse’s history.
- **Feed & Nutrition:** Interactive Daily Feed Formula Builder (with collapsible tape-measure Weight Estimator) plus a dedicated reference tab for 8 feed types, 8 vitamins/minerals, and NZ pasture booklets.
- **Gait & Lameness Video Screening:** Slow-motion (`0.25x`–`1x`, `±0.1s` step) review with optional head-height reference line, Left/Right stride tapper, trot focus window, and 6-FPS Gemini 2.5 Flash video analysis.
- **Lump & Wound Assessor:** Interactive labeled horse anatomy map (separating Knee, Hock, Fetlock, and Tendons), automatic veterinary red-flag alerts & safety floor, photo healing comparisons, Tetanus status checks, and honest offline symptom triage.
- **Equine Ailments Library:** 59 plain-English guides searchable by multi-word symptoms, plus a 15-term barn glossary.

## Enabling Live Gemini AI

1. Open **Settings & Backup** in EquiCare.
2. Get a free API key from [Google AI Studio](https://aistudio.google.com/apikey).
3. Paste your key and click **Test & Save Key** (stored privately in `data/secrets.json` on your computer — never in browser storage).

> **Veterinary Disclaimer:** EquiCare is an educational care and screening companion and does not replace hands-on examination or diagnosis by a qualified equine veterinarian.
