/* ============================================
   BUDGETZ -- Frontend App (app.js)
   Connects to Express/MongoDB backend API
============================================ */

const API = '/api';

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY', 'SGD'];
const CAT_COLORS = {
  food: '#16a34a', travel: '#1d4ed8', shopping: '#d97706',
  health: '#b91c1c', entertainment: '#5b21b6', other: '#6b7280',
};

// No more hardcoded RATE_CHANGES -- all rates come live from the backend

let catChart, curChart, trendChart;

/* ---- UTILS ---- */
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast show ' + type;
  setTimeout(() => (t.className = 'toast'), 3000);
}

function fmtUSD(n) {
  return '$' + parseFloat(n).toFixed(2);
}

function populateSelect(id, options, selected = null) {
  const el = document.getElementById(id);
  if (!el) return;
  el.innerHTML = options
    .map((o) => `<option value="${o}"${o === selected ? ' selected' : ''}>${o}</option>`)
    .join('');
}

/* ---- API HELPERS ---- */
async function apiFetch(endpoint, method = 'GET', body = null) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(API + endpoint, opts);
  const data = await res.json();
  if (!data.success) throw new Error(data.message || 'API error');
  return data;
}

/* ---- API STATUS ---- */
async function checkApiStatus() {
  const label = document.getElementById('api-status');
  try {
    await fetch(API + '/health');
    label.innerHTML = '<span class="dot online"></span> Connected';
  } catch {
    label.innerHTML = '<span class="dot offline"></span> Offline';
  }
}

/* ---- NAVIGATION ---- */
function initNav() {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
      if (btn.dataset.tab === 'charts') renderCharts();
      if (btn.dataset.tab === 'budgets') loadBudgets();
    });
  });
}

/* ============================
   CONVERTER
============================ */
function initConverter() {
  populateSelect('conv-from', CURRENCIES, 'INR');
  populateSelect('conv-to', CURRENCIES, 'USD');
  populateSelect('exp-currency', CURRENCIES, 'INR');

  document.getElementById('convert-btn').addEventListener('click', doConvert);
  document.getElementById('swap-btn').addEventListener('click', () => {
    const f = document.getElementById('conv-from');
    const t = document.getElementById('conv-to');
    [f.value, t.value] = [t.value, f.value];
    doConvert();
  });

  loadRatesGrid();
}

async function doConvert() {
  const amount = parseFloat(document.getElementById('conv-amount').value) || 0;
  const from = document.getElementById('conv-from').value;
  const to = document.getElementById('conv-to').value;
  if (amount <= 0) return showToast('Enter a valid amount', 'error');

  try {
    const data = await apiFetch(`/currency/convert?from=${from}&to=${to}&amount=${amount}`);
    const { converted, rate, source, approximate } = data;

    document.getElementById('result-amount').textContent = `${to} ${converted.toFixed(2)}`;

    const sourceLabel = {
      'live': '  Live rate',
      'live-public': '  Live rate',
      'cache': '  Cached (< 10 min old)',
      'static-fallback': '  Approximate only',
    }[source] || source;

    document.getElementById('result-rate').textContent =
      `1 ${from} = ${rate.toFixed(4)} ${to}   |   ${sourceLabel}`;

    if (approximate) {
      showToast('Using approximate rates. Add EXCHANGE_API_KEY to .env for live data.', 'error');
    }

    document.getElementById('conv-result').style.display = 'block';
  } catch (e) {
    showToast(e.message, 'error');
  }
}

async function loadRatesGrid() {
  try {
    const base = document.getElementById('conv-from') ? document.getElementById('conv-from').value : 'USD';
    const data = await apiFetch(`/currency/rates?base=${base}`);
    const { rates, source, approximate, cachedAt } = data;

    // Update subtitle with source info
    const subtitle = document.querySelector('.rates-subtitle');
    if (subtitle) {
      const labels = {
        'live': 'Live rates from ExchangeRate-API',
        'live-public': 'Live rates from open.er-api.com',
        'cache': 'Cached rates (updated ' + (cachedAt ? new Date(cachedAt).toLocaleTimeString() : 'recently') + ')',
        'static-fallback': 'Approximate rates -- add EXCHANGE_API_KEY to .env for live data',
      };
      subtitle.textContent = labels[source] || source;
      subtitle.style.color = approximate ? '#b91c1c' : '#16a34a';
    }

    const grid = document.getElementById('rates-grid');
    grid.innerHTML = CURRENCIES.filter((c) => c !== base)
      .map((c) => {
        const val = rates[c];
        if (!val) return '';
        const liveTag = approximate
          ? '<div class="rate-change" style="color:#b91c1c;font-size:11px;">~ approximate</div>'
          : '<div class="rate-change" style="color:#16a34a;font-size:11px;">live</div>';
        return `<div class="rate-card">
          <div class="rate-pair">${base} to ${c}</div>
          <div class="rate-value">${val.toFixed(4)}</div>
          ${liveTag}
        </div>`;
      })
      .join('');
  } catch (e) {
    console.error('Rates error:', e.message);
  }
}

/* ============================
   EXPENSES / TRACKER
============================ */
function initTracker() {
  const today = new Date().toISOString().slice(0, 10);
  document.getElementById('exp-date').value = today;

  document.getElementById('add-expense-btn').addEventListener('click', addExpense);
  document.getElementById('filter-currency').addEventListener('change', loadExpenses);
  document.getElementById('filter-category').addEventListener('change', loadExpenses);
  document.getElementById('clear-filters-btn').addEventListener('click', () => {
    document.getElementById('filter-currency').value = 'all';
    document.getElementById('filter-category').value = 'all';
    loadExpenses();
  });

  loadExpenses();
}

async function addExpense() {
  const desc = document.getElementById('exp-desc').value.trim();
  const amount = parseFloat(document.getElementById('exp-amount').value);
  const currency = document.getElementById('exp-currency').value;
  const category = document.getElementById('exp-category').value;
  const date = document.getElementById('exp-date').value;

  if (!desc) return showToast('Please enter a description', 'error');
  if (!amount || amount <= 0) return showToast('Please enter a valid amount', 'error');

  try {
    await apiFetch('/expenses', 'POST', { description: desc, amount, currency, category, date });
    showToast('Expense added!', 'success');
    document.getElementById('exp-desc').value = '';
    document.getElementById('exp-amount').value = '';
    loadExpenses();
  } catch (e) {
    showToast(e.message, 'error');
  }
}

async function deleteExpense(id) {
  if (!confirm('Delete this expense?')) return;
  try {
    await apiFetch('/expenses/' + id, 'DELETE');
    showToast('Expense deleted');
    loadExpenses();
  } catch (e) {
    showToast(e.message, 'error');
  }
}

async function loadExpenses() {
  const currency = document.getElementById('filter-currency').value;
  const category = document.getElementById('filter-category').value;
  let qs = [];
  if (currency !== 'all') qs.push('currency=' + currency);
  if (category !== 'all') qs.push('category=' + category);

  try {
    const data = await apiFetch('/expenses' + (qs.length ? '?' + qs.join('&') : ''));
    renderTable(data.data);
    loadSummary();
  } catch (e) {
    console.error(e.message);
  }
}

function renderTable(expenses) {
  const tbody = document.getElementById('expense-tbody');
  if (!expenses.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No expenses found.</td></tr>';
    return;
  }
  tbody.innerHTML = expenses
    .map(
      (e) => `<tr>
      <td>${e.description}</td>
      <td>${parseFloat(e.amount).toFixed(2)}</td>
      <td>${fmtUSD(e.amountInUSD)}</td>
      <td><span class="cat-badge cat-${e.category}">${e.category.charAt(0).toUpperCase() + e.category.slice(1)}</span></td>
      <td>${e.currency}</td>
      <td>${new Date(e.date).toLocaleDateString()}</td>
      <td>
        <button class="delete-btn" onclick="deleteExpense('${e._id}')" title="Delete">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      </td>
    </tr>`
    )
    .join('');
}

async function loadSummary() {
  try {
    const data = await apiFetch('/expenses/stats/summary');
    const { totalUSD, count, byCategory } = data.data;
    document.getElementById('total-usd').textContent = fmtUSD(totalUSD);
    document.getElementById('total-count').textContent = count;

    const top = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];
    document.getElementById('top-cat').textContent = top
      ? top[0].charAt(0).toUpperCase() + top[0].slice(1)
      : '--';

    const avg = count > 0 ? totalUSD / count : 0;
    document.getElementById('avg-expense').textContent = fmtUSD(avg);
  } catch (e) {
    console.error(e.message);
  }
}

/* ============================
   CHARTS
============================ */
async function renderCharts() {
  try {
    const data = await apiFetch('/expenses/stats/summary');
    const { byCategory, byCurrency, byDay } = data.data;

    // Category donut
    const catLabels = Object.keys(byCategory);
    const catData = catLabels.map((k) => parseFloat(byCategory[k].toFixed(2)));
    const catColors = catLabels.map((k) => CAT_COLORS[k] || '#888');
    if (catChart) catChart.destroy();
    catChart = new Chart(document.getElementById('catChart'), {
      type: 'doughnut',
      data: {
        labels: catLabels.map((k) => k.charAt(0).toUpperCase() + k.slice(1)),
        datasets: [{ data: catData, backgroundColor: catColors, borderWidth: 2, borderColor: '#fff' }],
      },
      options: {
        responsive: true,
        plugins: { legend: { position: 'bottom', labels: { font: { size: 12 } } } },
      },
    });

    // Currency bar
    const curLabels = Object.keys(byCurrency);
    const curData = curLabels.map((k) => parseFloat(byCurrency[k].toFixed(2)));
    if (curChart) curChart.destroy();
    curChart = new Chart(document.getElementById('curChart'), {
      type: 'bar',
      data: {
        labels: curLabels,
        datasets: [{
          label: 'USD Equivalent',
          data: curData,
          backgroundColor: ['#1a7a5e','#2aa07a','#4ade80','#86efac','#bbf7d0'],
          borderRadius: 6,
        }],
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { callback: (v) => '$' + v } } },
      },
    });

    // Daily trend line
    const sortedDays = Object.keys(byDay).sort();
    const trendData = sortedDays.map((d) => parseFloat(byDay[d].toFixed(2)));
    if (trendChart) trendChart.destroy();
    trendChart = new Chart(document.getElementById('trendChart'), {
      type: 'line',
      data: {
        labels: sortedDays,
        datasets: [{
          label: 'Daily Spending',
          data: trendData,
          borderColor: '#1a7a5e',
          backgroundColor: 'rgba(26,122,94,0.08)',
          tension: 0.4,
          fill: true,
          pointBackgroundColor: '#1a7a5e',
          pointRadius: 5,
        }],
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { callback: (v) => '$' + v } } },
      },
    });
  } catch (e) {
    console.error('Chart error:', e.message);
  }
}

/* ============================
   BUDGETS
============================ */
function initBudgets() {
  document.getElementById('set-budget-btn').addEventListener('click', saveBudget);
}

async function saveBudget() {
  const category = document.getElementById('budget-category').value;
  const limitUSD = parseFloat(document.getElementById('budget-limit').value);
  const now = new Date();
  if (!limitUSD || limitUSD < 1) return showToast('Enter a valid limit', 'error');
  try {
    await apiFetch('/budgets', 'POST', {
      category, limitUSD, month: now.getMonth() + 1, year: now.getFullYear(),
    });
    showToast('Budget saved!', 'success');
    document.getElementById('budget-limit').value = '';
    loadBudgets();
  } catch (e) {
    showToast(e.message, 'error');
  }
}

async function loadBudgets() {
  try {
    const data = await apiFetch('/budgets/comparison');
    const items = data.data;
    const container = document.getElementById('budget-comparison');

    if (!items.length) {
      container.innerHTML = '<p style="color:var(--text-muted);font-size:14px;margin-bottom:1rem;">No budgets set for this month.</p>';
    } else {
      container.innerHTML = '<h2 class="section-title">This Month\'s Progress</h2>' +
        items.map((b) => {
          const pct = Math.min(b.percentUsed, 100);
          const cls = b.percentUsed >= 100 ? 'over' : b.percentUsed >= 75 ? 'warn' : '';
          return `<div class="budget-item">
            <div class="budget-item-header">
              <span class="budget-cat">${b.category}</span>
              <span class="budget-amounts">
                <span>${fmtUSD(b.spentUSD)}</span> / ${fmtUSD(b.limitUSD)}
                &nbsp;|&nbsp; ${b.percentUsed}% used
              </span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill ${cls}" style="width:${pct}%"></div>
            </div>
          </div>`;
        }).join('');
    }

    renderSuggestions(items);
  } catch (e) {
    console.error(e.message);
  }
}

function renderSuggestions(budgets = []) {
  const tips = [];

  budgets.forEach((b) => {
    if (b.percentUsed >= 100) {
      tips.push({ type: 'warn', icon: 'fa-triangle-exclamation', title: `${b.category} budget exceeded`, desc: `You have spent ${fmtUSD(b.spentUSD)} against a ${fmtUSD(b.limitUSD)} limit. Consider reducing ${b.category} expenses.` });
    } else if (b.percentUsed >= 75) {
      tips.push({ type: 'warn', icon: 'fa-circle-exclamation', title: `${b.category} nearing limit`, desc: `${b.percentUsed}% used. Only ${fmtUSD(b.remaining)} remaining for this month.` });
    } else {
      tips.push({ type: 'ok', icon: 'fa-circle-check', title: `${b.category} on track`, desc: `You have used ${b.percentUsed}% of your ${b.category} budget. ${fmtUSD(b.remaining)} remaining.` });
    }
  });

  tips.push({ type: 'info', icon: 'fa-lightbulb', title: 'Track in multiple currencies', desc: 'Add expenses in INR, USD, EUR or any supported currency. BudgetZ auto-converts to USD for comparison.' });

  const list = document.getElementById('suggestions-list');
  list.innerHTML = tips.map((t) => `
    <div class="suggestion-item">
      <div class="sug-icon ${t.type}"><i class="fa-solid ${t.icon}"></i></div>
      <div>
        <div class="sug-title">${t.title}</div>
        <div class="sug-desc">${t.desc}</div>
      </div>
    </div>`).join('');
}

/* ============================
   INIT
============================ */
document.addEventListener('DOMContentLoaded', () => {
  checkApiStatus();
  initNav();
  initConverter();
  initTracker();
  initBudgets();
});
