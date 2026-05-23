const express = require('express');
const Expense = require('../models/Expense');
const auth = require('../middleware/auth');

const router = express.Router();

router.post('/', auth, async (req, res) => {
    const expense = new Expense({
        ...req.body,
        user: req.user.id
    });

    await expense.save();

    res.json(expense);
});

router.get('/', auth, async (req, res) => {
    const expenses = await Expense.find({ user: req.user.id });
    res.json(expenses);
});

module.exports = router;