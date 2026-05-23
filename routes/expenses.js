const express = require('express');
const router = express.Router();
const Expense = require('../models/Expense');
const { protect } = require('../middleware/auth');

const FALLBACK_RATES = {
  USD:1, EUR:0.92, GBP:0.79, INR:84.1, JPY:155.3,
  CAD:1.38, AUD:1.56, CHF:0.89, CNY:7.26, SGD:1.34,
};
function toUSD(amount, currency) {
  return parseFloat((amount / (FALLBACK_RATES[currency] || 1)).toFixed(4));
}

// All routes protected
router.use(protect);

// GET all expenses (filtered)
router.get('/', async (req, res) => {
  try {
    const { currency, category, startDate, endDate } = req.query;
    const filter = { user: req.user._id };
    if (currency && currency !== 'all') filter.currency = currency.toUpperCase();
    if (category && category !== 'all') filter.category = category;
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }
    const expenses = await Expense.find(filter).sort({ date: -1 });
    res.json({ success: true, count: expenses.length, data: expenses });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET single expense
router.get('/:id', async (req, res) => {
  try {
    const expense = await Expense.findOne({ _id: req.params.id, user: req.user._id });
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.json({ success: true, data: expense });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST create expense
router.post('/', async (req, res) => {
  try {
    const { description, amount, currency, category, date } = req.body;
    const expense = await Expense.create({
      user: req.user._id,
      description, amount, currency, category,
      amountInUSD: toUSD(amount, currency),
      date: date ? new Date(date) : Date.now(),
    });
    res.status(201).json({ success: true, data: expense });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT update expense
router.put('/:id', async (req, res) => {
  try {
    const { amount, currency } = req.body;
    if (amount && currency) req.body.amountInUSD = toUSD(amount, currency);
    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body, { new: true, runValidators: true }
    );
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.json({ success: true, data: expense });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE expense
router.delete('/:id', async (req, res) => {
  try {
    const expense = await Expense.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.json({ success: true, message: 'Expense deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET stats summary
router.get('/stats/summary', async (req, res) => {
  try {
    const now = new Date();
    const m = parseInt(req.query.month) || now.getMonth() + 1;
    const y = parseInt(req.query.year) || now.getFullYear();
    const start = new Date(y, m - 1, 1);
    const end = new Date(y, m, 0, 23, 59, 59);
    const expenses = await Expense.find({ user: req.user._id, date: { $gte: start, $lte: end } });
    const totalUSD = expenses.reduce((s, e) => s + e.amountInUSD, 0);
    const byCategory = {}, byCurrency = {}, byDay = {};
    expenses.forEach((e) => {
      byCategory[e.category] = (byCategory[e.category] || 0) + e.amountInUSD;
      byCurrency[e.currency] = (byCurrency[e.currency] || 0) + e.amountInUSD;
      const day = e.date.toISOString().slice(0, 10);
      byDay[day] = (byDay[day] || 0) + e.amountInUSD;
    });
    res.json({ success: true, data: { totalUSD: parseFloat(totalUSD.toFixed(2)), count: expenses.length, byCategory, byCurrency, byDay } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
