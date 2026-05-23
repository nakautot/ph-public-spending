const formatCurrency = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  maximumFractionDigits: 0,
});

const state = {
  budget: [],
  procurement: [],
};

const filters = {
  search: '',
  agency: '',
  year: '',
  category: '',
  source: '',
};

const el = {
  searchInput: document.getElementById('searchInput'),
  agencyFilter: document.getElementById('agencyFilter'),
  yearFilter: document.getElementById('yearFilter'),
  categoryFilter: document.getElementById('categoryFilter'),
  sourceFilter: document.getElementById('sourceFilter'),
  budgetTableBody: document.getElementById('budgetTableBody'),
  procurementTableBody: document.getElementById('procurementTableBody'),
  budgetTotal: document.getElementById('budgetTotal'),
  procurementTotal: document.getElementById('procurementTotal'),
  budgetCount: document.getElementById('budgetCount'),
  procurementCount: document.getElementById('procurementCount'),
  lastUpdated: document.getElementById('lastUpdated'),
};

function applyFilters(records) {
  return records.filter((record) => {
    const searchable = [record.agency, record.title, record.description, record.category, record.source?.name]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return (
      (!filters.search || searchable.includes(filters.search)) &&
      (!filters.agency || record.agency === filters.agency) &&
      (!filters.year || String(record.year) === filters.year) &&
      (!filters.category || record.category === filters.category) &&
      (!filters.source || record.source?.name === filters.source)
    );
  });
}

function rowMarkup(record, isProcurement) {
  return `<tr>
    <td>${record.agency ?? ''}</td>
    <td>${record.year ?? ''}</td>
    <td>${record.category ?? ''}</td>
    <td>${record.title ?? ''}</td>
    <td>${formatCurrency.format(Number(record.amount || 0))}</td>
    <td>
      <div><strong>${record.source?.name ?? 'Unknown source'}</strong></div>
      <a href="${record.source?.datasetUrl || record.source?.url || '#'}" target="_blank" rel="noopener">Source</a>
      <div>Fetched: ${record.source?.fetchedAt ? new Date(record.source.fetchedAt).toLocaleString() : 'N/A'}</div>
      ${isProcurement && record.status ? `<div>Status: ${record.status}</div>` : ''}
    </td>
  </tr>`;
}

function populateFilterOptions() {
  const all = [...state.budget, ...state.procurement];
  const options = {
    agencyFilter: [...new Set(all.map((r) => r.agency).filter(Boolean))].sort(),
    yearFilter: [...new Set(all.map((r) => String(r.year)).filter(Boolean))].sort(),
    categoryFilter: [...new Set(all.map((r) => r.category).filter(Boolean))].sort(),
    sourceFilter: [...new Set(all.map((r) => r.source?.name).filter(Boolean))].sort(),
  };

  Object.entries(options).forEach(([key, values]) => {
    const select = el[key];
    values.forEach((value) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      select.appendChild(option);
    });
  });
}

function render() {
  const filteredBudget = applyFilters(state.budget);
  const filteredProcurement = applyFilters(state.procurement);

  el.budgetTableBody.innerHTML = filteredBudget.map((record) => rowMarkup(record, false)).join('');
  el.procurementTableBody.innerHTML = filteredProcurement.map((record) => rowMarkup(record, true)).join('');

  const budgetTotal = filteredBudget.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const procurementTotal = filteredProcurement.reduce((sum, item) => sum + Number(item.amount || 0), 0);

  el.budgetTotal.textContent = formatCurrency.format(budgetTotal);
  el.procurementTotal.textContent = formatCurrency.format(procurementTotal);
  el.budgetCount.textContent = String(filteredBudget.length);
  el.procurementCount.textContent = String(filteredProcurement.length);
}

function bindFilters() {
  el.searchInput.addEventListener('input', (event) => {
    filters.search = event.target.value.trim().toLowerCase();
    render();
  });

  ['agencyFilter', 'yearFilter', 'categoryFilter', 'sourceFilter'].forEach((key) => {
    el[key].addEventListener('change', (event) => {
      filters[key.replace('Filter', '')] = event.target.value;
      render();
    });
  });
}

async function loadData() {
  const [budgetPayload, procurementPayload] = await Promise.all([
    fetch('data/normalized/budget.json').then((res) => res.json()),
    fetch('data/normalized/procurement.json').then((res) => res.json()),
  ]);

  state.budget = budgetPayload.records || [];
  state.procurement = procurementPayload.records || [];

  const lastUpdated = [budgetPayload.generatedAt, procurementPayload.generatedAt]
    .filter(Boolean)
    .sort()
    .pop();
  el.lastUpdated.textContent = lastUpdated ? new Date(lastUpdated).toLocaleString() : 'Unknown';

  populateFilterOptions();
  bindFilters();
  render();
}

loadData().catch((error) => {
  console.error('Failed to load data', error);
  el.lastUpdated.textContent = 'Data failed to load';
});
