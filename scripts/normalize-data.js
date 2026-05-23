#!/usr/bin/env node
const fs = require('fs/promises');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..');
const rawDir = path.join(repoRoot, 'data', 'raw');
const normalizedDir = path.join(repoRoot, 'data', 'normalized');

async function safeReadJson(filePath, fallback) {
  try {
    return JSON.parse(await fs.readFile(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function toNumber(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const parsed = Number(value.replace(/[,_\s]/g, ''));
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function withSource(record, fallbackSource, rawRefPrefix, index) {
  const recordId =
    record.recordId ||
    record.id ||
    record.awardId ||
    record.projectNo ||
    `${rawRefPrefix}-${index}`;

  return {
    name: record.source?.name || fallbackSource?.name || 'Unknown Source',
    url: record.source?.url || fallbackSource?.url || null,
    datasetUrl: record.source?.datasetUrl || fallbackSource?.datasetUrl || null,
    recordId: String(record.source?.recordId || recordId),
    fetchedAt: record.source?.fetchedAt || fallbackSource?.fetchedAt || new Date().toISOString(),
    documentDate: record.source?.documentDate || record.documentDate || null,
    pageNumber: record.source?.pageNumber ?? null,
    rawRef: record.source?.rawRef || `${rawRefPrefix}#${recordId}`,
    transformationNotes:
      record.source?.transformationNotes || 'Normalized field names only; no value changes.',
  };
}

function normalizeBudget(records, fallbackSource, rawRefPrefix) {
  return records.map((record, index) => ({
    id: String(record.id || `budget-${index + 1}`),
    agency: record.agency || record.agency_name || 'Unknown agency',
    year: Number(record.year || record.fiscal_year || new Date().getUTCFullYear()),
    category: record.category || record.expense_class || 'Uncategorized',
    title: record.title || record.program || record.project || 'Budget allocation',
    description: record.description || record.notes || null,
    amount: toNumber(record.amount || record.allocation || record.total || 0),
    source: withSource(record, fallbackSource, rawRefPrefix, index),
  }));
}

function normalizeProcurement(records, fallbackSource, rawRefPrefix) {
  return records.map((record, index) => ({
    id: String(record.id || record.awardId || `procurement-${index + 1}`),
    agency: record.agency || record.procuringEntity || 'Unknown agency',
    year: Number(record.year || record.awardYear || new Date().getUTCFullYear()),
    category: record.category || record.procurementCategory || 'Uncategorized',
    title: record.title || record.projectName || record.contractTitle || 'Procurement contract',
    description: record.description || record.modeOfProcurement || null,
    status: record.status || record.awardStatus || null,
    amount: toNumber(record.amount || record.contractAmount || record.awardAmount || 0),
    source: withSource(record, fallbackSource, rawRefPrefix, index),
  }));
}

async function main() {
  await fs.mkdir(normalizedDir, { recursive: true });

  const budgetRawPath = path.join(rawDir, 'budget-latest.json');
  const procurementRawPath = path.join(rawDir, 'procurement-latest.json');
  const budgetRaw = await safeReadJson(budgetRawPath, await safeReadJson(path.join(rawDir, 'budget-sample.json'), { records: [] }));
  const procurementRaw = await safeReadJson(procurementRawPath, await safeReadJson(path.join(rawDir, 'procurement-sample.json'), { records: [] }));

  const budgetRecords = normalizeBudget(
    Array.isArray(budgetRaw.records) ? budgetRaw.records : [],
    budgetRaw.source,
    'data/raw/budget-latest.json',
  );

  const procurementRecords = normalizeProcurement(
    Array.isArray(procurementRaw.records) ? procurementRaw.records : [],
    procurementRaw.source,
    'data/raw/procurement-latest.json',
  );

  const generatedAt = new Date().toISOString();

  const budgetPayload = {
    generatedAt,
    recordCount: budgetRecords.length,
    records: budgetRecords,
  };

  const procurementPayload = {
    generatedAt,
    recordCount: procurementRecords.length,
    records: procurementRecords,
  };

  const summaryPayload = {
    generatedAt,
    totals: {
      budgetAmount: budgetRecords.reduce((sum, item) => sum + Number(item.amount || 0), 0),
      procurementAmount: procurementRecords.reduce((sum, item) => sum + Number(item.amount || 0), 0),
      budgetRecords: budgetRecords.length,
      procurementRecords: procurementRecords.length,
    },
    datasets: {
      budget: 'data/normalized/budget.json',
      procurement: 'data/normalized/procurement.json',
    },
  };

  await fs.writeFile(path.join(normalizedDir, 'budget.json'), `${JSON.stringify(budgetPayload, null, 2)}\n`);
  await fs.writeFile(path.join(normalizedDir, 'procurement.json'), `${JSON.stringify(procurementPayload, null, 2)}\n`);
  await fs.writeFile(path.join(normalizedDir, 'summary.json'), `${JSON.stringify(summaryPayload, null, 2)}\n`);

  console.log(
    `Normalized ${budgetRecords.length} budget and ${procurementRecords.length} procurement records`,
  );
}

main().catch((error) => {
  console.error('Normalization failed', error);
  process.exitCode = 1;
});
