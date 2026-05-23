const express = require('express');
const router = express.Router();
const axios = require('axios');

// ─── Fallback rates (last-resort only, clearly labeled) ──────────────────────
// These are approximate and should NEVER be used as truth.
// They only activate if both the live API and the free public API fail.
const FALLBACK_RATES_USD_BASE = {
  USD: 1, EUR: 0.92, GBP: 0.79, INR: 84.1,
  JPY: 155.3, CAD: 1.38, AUD: 1.56, CHF: 0.89,
  CNY: 7.26, SGD: 1.34,
};

// ─── In-memory cache (per base currency) ─────────────────────────────────────
// Caches live rates for 10 minutes to avoid hitting API limits on every request
const rateCache = {}; // { [base]: { rates, fetchedAt } }
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

function getCached(base) {
  const entry = rateCache[base];
  if (!entry) return null;
  if (Date.now() - entry.fetchedAt > CACHE_TTL_MS) return null; // expired
  return entry.rates;
}

function setCache(base, rates) {
  rateCache[base] = { rates, fetchedAt: Date.now() };
}

// ─── Fetch from ExchangeRate-API (requires free API key in .env) ──────────────
async function fetchFromExchangeRateAPI(base, apiKey) {
  const { data } = await axios.get(
    `https://v6.exchangerate-api.com/v6/${apiKey}/latest/${base}`,
    { timeout: 6000 }
  );
  if (data.result === 'success') return data.conversion_rates;
  throw new Error('ExchangeRate-API returned non-success');
}

// ─── Fetch from Open Exchange Rates (no key needed for USD base only) ─────────
async function fetchFromOpenRates(base) {
  if (base !== 'USD') throw new Error('Open rates only supports USD base on free tier');
  const { data } = await axios.get(
    'https://open.er-api.com/v6/latest/USD',
    { timeout: 6000 }
  );
  if (data.result === 'success') return data.rates;
  throw new Error('open.er-api returned non-success');
}

// ─── Master rate resolver ─────────────────────────────────────────────────────
async function getLiveRates(base) {
  // 1. Check cache first
  const cached = getCached(base);
  if (cached) return { rates: cached, source: 'cache' };

  const apiKey = process.env.EXCHANGE_API_KEY;
  const hasApiKey = apiKey && apiKey !== 'your_exchange_api_key_here';

  if (!hasApiKey) {
    console.info('ℹ️  No EXCHANGE_API_KEY configured; using public open rates API.');
  }

  // 2. Try paid/free API key (exchangerate-api.com)
  if (hasApiKey) {
    try {
      const rates = await fetchFromExchangeRateAPI(base, apiKey);
      setCache(base, rates);
      return { rates, source: 'live' };
    } catch (e) {
      console.warn('⚠️  ExchangeRate-API failed:', e.message);
    }
  }

  // 3. Try free public API (works for USD base, no key needed)
  try {
    let rates = await fetchFromOpenRates('USD'); // always fetches USD base
    if (base !== 'USD') {
      // Re-base: convert all rates relative to the requested base
      const baseRate = rates[base];
      if (!baseRate) throw new Error(`Base currency ${base} not in open rates`);
      const rebased = {};
      Object.keys(rates).forEach((cur) => {
        rebased[cur] = parseFloat((rates[cur] / baseRate).toFixed(6));
      });
      rates = rebased;
    }
    setCache(base, rates);
    return { rates, source: 'live-public' };
  } catch (e) {
    console.warn('⚠️  Public open rates API failed:', e.message);
  }

  // 4. Last resort: static fallback (clearly labeled as approximate)
  console.warn('⚠️  Using static fallback rates — may be inaccurate!');
  const baseRate = FALLBACK_RATES_USD_BASE[base] || 1;
  const rates = {};
  Object.keys(FALLBACK_RATES_USD_BASE).forEach((cur) => {
    rates[cur] = parseFloat((FALLBACK_RATES_USD_BASE[cur] / baseRate).toFixed(6));
  });
  return { rates, source: 'static-fallback' };
}

// ─── ROUTES ──────────────────────────────────────────────────────────────────

// GET /api/currency/rates?base=USD
router.get('/rates', async (req, res) => {
  try {
    const base = (req.query.base || 'USD').toUpperCase();
    const { rates, source } = await getLiveRates(base);
    const isApproximate = source === 'static-fallback';

    res.json({
      success: true,
      base,
      rates,
      source,
      approximate: isApproximate,
      warning: isApproximate
        ? 'Rates are approximate. Add EXCHANGE_API_KEY to .env for live data.'
        : null,
      cachedAt: rateCache[base]?.fetchedAt || null,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/currency/convert?from=INR&to=USD&amount=100
router.get('/convert', async (req, res) => {
  try {
    const { from = 'USD', to = 'EUR', amount = 1 } = req.query;
    const fromBase = from.toUpperCase();
    const toBase = to.toUpperCase();

    const { rates, source } = await getLiveRates(fromBase);
    const rate = rates[toBase];
    if (!rate) return res.status(400).json({ success: false, message: `Unsupported currency: ${toBase}` });

    const converted = parseFloat((parseFloat(amount) * rate).toFixed(4));

    res.json({
      success: true,
      from: fromBase,
      to: toBase,
      amount: parseFloat(amount),
      converted,
      rate: parseFloat(rate.toFixed(6)),
      source,
      approximate: source === 'static-fallback',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
