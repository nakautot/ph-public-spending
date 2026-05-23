# PH Public Spending

A static-first civic transparency website for browsing Philippine government budget and procurement data with source verification links.

## Mission

This project republishes open/public records from official government sources and keeps direct attribution so people can verify every displayed record.

> **Disclaimer:** This site republishes and organizes publicly available government data. Users should verify information against official government sources.

## Features (MVP)

- Mobile-friendly static dashboard (`index.html`)
- Search/filter by agency, year, category, and source
- Budget allocation table
- Procurement/contracts table
- Summary cards for totals and record counts
- Source links and fetched timestamps on every row
- Separate raw and normalized data stores

## Repository layout

- `index.html` - static dashboard UI
- `styles.css` - responsive styles
- `app.js` - frontend filtering/render logic
- `scripts/fetch-budget-data.js` - BetterGovPH budget fetcher with sample fallback
- `scripts/fetch-procurement-data.js` - PhilGEPS fetcher with sample fallback
- `scripts/normalize-data.js` - normalization pipeline to stable schemas
- `data/raw/` - raw snapshots and source stubs
- `data/normalized/` - normalized datasets consumed by frontend
- `data/metadata/sources.json` - source metadata and fetch history
- `.github/workflows/update-data.yml` - daily data refresh automation

## Data sources

Current support/stubs:

1. **BetterGovPH Open Budget** (API/dataset adapter + sample fallback)
2. **PhilGEPS Open Data** (procurement adapter + sample fallback)
3. **COA Annual Audit Reports** (future-ready PDF parsing placeholder)

If a live endpoint is unavailable, scripts gracefully fall back to sample JSON to keep the pipeline and site working.

## Data integrity and normalization design

Normalized budget and procurement records are written to `data/normalized/*.json`.

Each normalized record includes source attribution in this shape:

```json
{
  "source": {
    "name": "PhilGEPS Open Data",
    "url": "https://...",
    "datasetUrl": "https://...",
    "recordId": "...",
    "fetchedAt": "ISO_DATE_TIME",
    "documentDate": "YYYY-MM-DD or null",
    "pageNumber": null,
    "rawRef": "path or id pointing to raw data",
    "transformationNotes": "Normalized field names only; no value changes."
  }
}
```

This preserves official source name/link, dataset link, fetch date, source record id, optional document reference fields, raw-data pointer, and transformation notes.

## Local setup and development

Requirements: Node.js 20+

```bash
node scripts/fetch-budget-data.js
node scripts/fetch-procurement-data.js
node scripts/normalize-data.js
```

Then serve static files locally from the repo root, for example:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`.

## GitHub Pages deployment

This project is GitHub Pages compatible as a static site. Configure Pages to deploy from the default branch root (`/`).

The data update workflow only updates JSON files in `data/` and does not require backend services.

## Automation workflow

`.github/workflows/update-data.yml` runs daily and on manual dispatch:

1. Fetch budget raw data snapshot
2. Fetch procurement raw data snapshot
3. Normalize into stable JSON datasets
4. Commit updated files automatically

The scripts are designed to handle unavailable sources gracefully and to append metadata history without deleting prior entries.

## Legal and ethical notes

- Uses only public/open government data
- Does not bypass authentication, paywalls, or access controls
- Avoids accusations or corruption claims; stays neutral
- Avoids storing unnecessary personal/private data
- Preserves raw snapshots and source links for verification

## Contributing

Please see `CONTRIBUTING.md` for source-adapter additions, normalization updates, and metadata review expectations.
