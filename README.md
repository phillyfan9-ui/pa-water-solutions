# PA Water Solutions

**PA Water Solutions** (`pawatersolutions.com`) is a zero-dependency Node.js/Express single-page app providing free, ungated Pennsylvania water quality reports (public water vs. private well), transparent 0–100 Water Scores, an independent Water Solutions Guide (`#/guide`), lab-kit links, and consultation booking for a 25-mile radius around Phoenixville, PA.

Contact: `info@pawatersolutions.com`

## Hosting & DNS

- **Hosting:** Deployed on **Render** (`pa-water-solutions`), configured to auto-deploy from `main`. If the GitHub webhook does not trigger automatically, use a manual deploy from the Render dashboard as a fallback.
- **Custom Domain & DNS:** Managed at **Squarespace**:
  - `A @ -> 216.24.57.1`
  - `CNAME www -> pa-water-solutions.onrender.com`
- **Health check:** `GET /healthz`
- **Persistent storage:** All writable runtime data (`leads.json`, `bookings.json`, `source-confirmations.json`, `uploads/`, `uploads/preinstall/`) lives under `DATA_DIR` (defaults to `./data` locally). Empty files are seeded on first boot. Read-only reference datasets live in `data/reference/` and `data/solutions.json`.

## Environment Variables

- `GOOGLE_PLACES_API_KEY` — Google Places API (New) key, restricted to **Places API (New)** only (Application restrictions: **None**). Used server-side by `/api/autocomplete` and `/api/place` with per-IP rate limiting and same-origin checks.
- `PORT` — Optional server port override (defaults to `8080`).
- `DATA_DIR` — Optional path for writable data directory (defaults to `./data`).
- `PREINSTALL_MAX_MB` — Optional per-file upload limit for pre-install photos/videos (defaults to `500`).
- `LLM_PROVIDER` — Optional hook for `llmSummarize()` in `report.js` (facts always come from rule-based logic).

Public EPA, US Census, and Penn State datasets used for water reports remain free and require no API keys.

## Local Run & Branch Workflow

```bash
npm install && node server.js
# Open http://localhost:8080 (set PORT env var to change)
```

Local check with a separate data directory:

```bash
DATA_DIR=/tmp/pawtest PORT=8099 node server.js
```

### Branch workflow

1. Make changes on feature branches — do **not** push directly to `main`.
2. Open a Pull Request against `main`.
3. Nothing merges to `main` or deploys to Render without review and approval.

## Structure

- `public/index.html` — Single-page app screens as `<template>` elements (landing, report, Water Solutions Guide `#/guide`, solutions, order request, pre-install check, upload, booking, confirmation)
- `public/app.js` — Hash router (`#/`, `#/home`, `#/guide`, `#/result?address=...`, `#/solutions`, `#/order`, `#/preinstall`, `#/upload`, `#/book`, `#/booked`) and rendering
- `public/styles.css` — Mobile-first blue/teal theme
- `server.js` — Static server and API endpoints (`/api/lookup`, `/api/report`, `/api/autocomplete`, `/api/place`, `/api/config`, `/api/quote`, `/api/slots`, `/api/solutions`, `/api/lead`, `/api/upload`, `/api/preinstall/upload`, `/api/preinstall/done`, `/healthz`)
- `config.js` — Business settings (Phoenixville base location, 25-mile service radius, in-home fee, mileage rate, appointment windows)
- `score.js` — Transparent 0–100 Water Score rules (`RULES.public`, `RULES.well`)
- `report.js` — Rule-based report generation and optional intake notes (`intake.js`)
- `recommend.js` — Solution recommendations from `data/solutions.json` (`SOLUTIONS.md` generated via `node scripts/build-solutions-md.js`)
- `scheduler.js` — Built-in consultation and pre-install call scheduling (`409` on overlap)

## Public Data Sources (free, no API keys)

- **US Census Geocoder:** `geocoding.geo.census.gov/geocoder/locations/onelineaddress`
- **EPA Community Water System Service Area Boundaries (ArcGIS):** `services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer/0/query`
- **EPA Envirofacts SDWIS:** `data.epa.gov/efservice/sdwis.water_system/pwsid/equals/{PWSID}/JSON` and `sdwis.lcr_sample_result`
- **EPA ECHO:** `echodata.epa.gov/echo/dfr_rest_services.get_sdwis_compliance?p_id={PWSID}&output=JSON`
- **EPA UCMR 5 (PFAS):** `data/reference/ucmr5-pa-pfas.json` (built with `python3 scripts/build-ucmr5-pa.py`; PA subset: 390 systems, 176 with detections)
- **Penn State AASL well summaries:** `data/reference/psu-well-summaries.json` (all 67 PA counties + statewide; refresh with `python3 scripts/fetch-psu-well-data.py`)
- **CCR links:** EPA finder (`sdwis.epa.gov/fylccr`) and system search
