# Contributing Guide

## Principles

- Keep the project neutral, factual, and verifiable.
- Use only public/open datasets and preserve source links.
- Avoid claims of corruption or legal conclusions.

## Add a new data source

1. Add/update a fetch script adapter in `scripts/`.
2. Save snapshots under `data/raw/`.
3. Update `data/metadata/sources.json` with source ID, URLs, status, and history entries.
4. Ensure failures are graceful (fallback or skip without breaking unrelated sources).

## Update normalization rules

1. Modify `scripts/normalize-data.js`.
2. Keep stable fields for filtering: `agency`, `year`, `category`, `title`/`description`, `amount`, and `source`.
3. Preserve source attribution object fields for every normalized record.

## Review source metadata changes

- Verify `sources.json` history was appended, not deleted.
- Check source URL and dataset URL correctness.
- Confirm `fetchedAt`, status, and raw-file references are present.

## Local verification

Run:

```bash
node scripts/fetch-budget-data.js
node scripts/fetch-procurement-data.js
node scripts/normalize-data.js
```

Then serve the site and verify filtering, totals, tables, source links, disclaimer, and timestamps.
