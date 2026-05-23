const express = require('express');
const router = express.Router();
const Budget = require('../models/Budget');
const Expense = require('../models/Expense');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', async (req, res) => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month) || now.getMonth() + 1;
    const year = parseInt(req.query.year) || now.getFullYear();
    const budgets = await Budget.find({ user: req.user._id, month, year });
    res.json({ success: true, data: budgets });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { category, limitUSD, month, year } = req.body;
    const budget = await Budget.findOneAndUpdate(
      { user: req.user._id, category, month, year },
      { limitUSD },
      { new: true, upsert: true, runValidators: true }
    );
    res.status(201).json({ success: true, data: budget });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await Budget.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    res.json({ success: true, message: 'Budget removed' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/comparison', async (req, res) => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month) || now.getMonth() + 1;
    const year = parseInt(req.query.year) || now.getFullYear();
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59);
    const [budgets, expenses] = await Promise.all([
      Budget.find({ user: req.user._id, month, year }),
      Expense.find({ user: req.user._id, date: { $gte: start, $lte: end } }),
    ]);
    const actuals = {};
    expenses.forEach((e) => { actuals[e.category] = (actuals[e.category] || 0) + e.amountInUSD; });
    const comparison = budgets.map((b) => ({
      category: b.category,
      limitUSD: b.limitUSD,
      spentUSD: parseFloat((actuals[b.category] || 0).toFixed(2)),
      remaining: parseFloat((b.limitUSD - (actuals[b.category] || 0)).toFixed(2)),
      percentUsed: parseFloat((((actuals[b.category] || 0) / b.limitUSD) * 100).toFixed(1)),
    }));
    res.json({ success: true, data: comparison });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
