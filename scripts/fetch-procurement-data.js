#!/usr/bin/env node
const fs = require('fs/promises');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..');
const rawDir = path.join(repoRoot, 'data', 'raw');
const metadataFile = path.join(repoRoot, 'data', 'metadata', 'sources.json');
const sourceConfig = {
  id: 'philgeps-open-data',
  name: 'PhilGEPS Open Data',
  url: 'https://www.philgeps.gov.ph/',
  datasetUrl: 'https://www.philgeps.gov.ph/open-data/',
  apiUrl:
    process.env.PROCUREMENT_SOURCE_URL ||
    'https://www.philgeps.gov.ph/open-data/awards.json',
  sampleFile: path.join(rawDir, 'procurement-sample.json'),
};

async function safeReadJson(filePath, fallback) {
  try {
    const value = await fs.readFile(filePath, 'utf8');
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function recordsFromPayload(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.records)) return payload.records;
  if (Array.isArray(payload?.result?.records)) return payload.result.records;
  return [];
}

async function updateMetadata(entry) {
  const metadata = await safeReadJson(metadataFile, {
    updatedAt: null,
    sources: [],
  });

  const existing = metadata.sources.find((item) => item.id === entry.id);
  if (existing) {
    existing.name = entry.name;
    existing.url = entry.url;
    existing.datasetUrl = entry.datasetUrl;
    existing.lastFetchedAt = entry.fetchedAt;
    existing.lastStatus = entry.status;
    existing.lastError = entry.errorMessage || null;
    existing.history = existing.history || [];
    existing.history.push({
      fetchedAt: entry.fetchedAt,
      status: entry.status,
      datasetUrl: entry.datasetUrl,
      rawFile: entry.rawFile,
      errorMessage: entry.errorMessage || null,
    });
  } else {
    metadata.sources.push({
      id: entry.id,
      name: entry.name,
      url: entry.url,
      datasetUrl: entry.datasetUrl,
      lastFetchedAt: entry.fetchedAt,
      lastStatus: entry.status,
      lastError: entry.errorMessage || null,
      history: [
        {
          fetchedAt: entry.fetchedAt,
          status: entry.status,
          datasetUrl: entry.datasetUrl,
          rawFile: entry.rawFile,
          errorMessage: entry.errorMessage || null,
        },
      ],
    });
  }

  metadata.updatedAt = new Date().toISOString();
  await fs.mkdir(path.dirname(metadataFile), { recursive: true });
  await fs.writeFile(metadataFile, `${JSON.stringify(metadata, null, 2)}\n`);
}

async function fetchPayload() {
  const fetchedAt = new Date().toISOString();
  try {
    const response = await fetch(sourceConfig.apiUrl, { headers: { Accept: 'application/json' } });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const payload = await response.json();
    return {
      payload,
      status: 'live',
      errorMessage: null,
      fetchedAt,
      datasetUrl: sourceConfig.apiUrl,
    };
  } catch (error) {
    const sample = await safeReadJson(sourceConfig.sampleFile, { records: [] });
    return {
      payload: sample,
      status: 'sample-fallback',
      errorMessage: String(error.message || error),
      fetchedAt,
      datasetUrl: sourceConfig.datasetUrl,
    };
  }
}

async function main() {
  await fs.mkdir(rawDir, { recursive: true });
  const result = await fetchPayload();
  const records = recordsFromPayload(result.payload);
  const timestamp = result.fetchedAt.replace(/[:.]/g, '-');

  const latestFile = path.join(rawDir, 'procurement-latest.json');
  const archivedFile = path.join(rawDir, `procurement-${timestamp}.json`);
  const rawPayload = {
    source: {
      name: sourceConfig.name,
      url: sourceConfig.url,
      datasetUrl: result.datasetUrl,
      fetchedAt: result.fetchedAt,
      status: result.status,
      errorMessage: result.errorMessage,
    },
    records,
  };

  await fs.writeFile(latestFile, `${JSON.stringify(rawPayload, null, 2)}\n`);
  await fs.writeFile(archivedFile, `${JSON.stringify(rawPayload, null, 2)}\n`);

  await updateMetadata({
    id: sourceConfig.id,
    name: sourceConfig.name,
    url: sourceConfig.url,
    datasetUrl: result.datasetUrl,
    fetchedAt: result.fetchedAt,
    status: result.status,
    errorMessage: result.errorMessage,
    rawFile: path.relative(repoRoot, latestFile),
  });

  console.log(`Procurement fetch completed (${result.status}): ${records.length} records`);
}

main().catch((error) => {
  console.error('Procurement fetch failed unexpectedly', error);
  process.exitCode = 1;
});
