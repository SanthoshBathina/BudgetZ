let totalExpense = 0;
const expenses = JSON.parse(localStorage.getItem('expenses')) || [];
const expenseList = document.getElementById('expenseList');
const totalElement = document.getElementById('total');

window.addEventListener('DOMContentLoaded', () => {
    loadExpenses();
    loadChart();
});

function loadExpenses() {
    if (!expenseList || !totalElement) return;

    expenseList.innerHTML = '';
    totalExpense = 0;

    expenses.forEach(expense => {
        const li = document.createElement('li');
        li.innerText = `${expense.title} - ₹${expense.amount} (${expense.category})`;
        expenseList.appendChild(li);
        totalExpense += Number(expense.amount);
    });

    totalElement.innerText = totalExpense;
}

async function addExpense() {
    const title = document.getElementById('title').value.trim();
    const amount = document.getElementById('expenseAmount').value.trim();
    const category = document.getElementById('category').value;

    if (!title || !amount) {
        alert('Please enter both title and amount.');
        return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
        alert('Please login before adding expenses.');
        return;
    }

    try {
        const response = await fetch('/api/expenses', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-auth-token': token
            },
            body: JSON.stringify({ title, amount, category })
        });

        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.message || 'Failed to save expense');
        }

        const expense = await response.json();
        expenses.push(expense);

        const li = document.createElement('li');
        li.innerText = `${expense.title} - ₹${expense.amount} (${expense.category})`;
        expenseList.appendChild(li);

        totalExpense += Number(expense.amount);
        totalElement.innerText = totalExpense;

        localStorage.setItem('expenses', JSON.stringify(expenses));
        loadChart();
        budgetSuggestion();
    } catch (error) {
        console.error(error);
        alert(error.message || 'Unable to add expense.');
    }
}

function toggleDarkMode() {
    document.body.classList.toggle('dark');
}

function searchExpense() {
    const value = document.getElementById('search').value.toLowerCase();
    const items = document.querySelectorAll('#expenseList li');

    items.forEach(item => {
        item.style.display = item.innerText.toLowerCase().includes(value) ? 'block' : 'none';
    });
}

function budgetSuggestion() {
    if (totalExpense > 5000) {
        console.log('Reduce unnecessary spending');
    }
}

function loadChart() {
    const ctx = document.getElementById('expenseChart');
    if (!ctx || typeof Chart === 'undefined') return;

    const categoryCounts = {
        Food: 0,
        Travel: 0,
        Shopping: 0,
        Bills: 0
    };

    expenses.forEach(expense => {
        if (categoryCounts.hasOwnProperty(expense.category)) {
            categoryCounts[expense.category] += Number(expense.amount);
        }
    });

    new Chart(ctx, {
        type: 'pie',
        data: {
            labels: Object.keys(categoryCounts),
            datasets: [{
                data: Object.values(categoryCounts),
                backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0']
            }]
        }
    });
}

async function convertCurrency() {
    const amount = document.getElementById('amount').value;
    const from = document.getElementById('fromCurrency').value;
    const to = document.getElementById('toCurrency').value;

    if (!amount || Number(amount) <= 0) {
        alert('Enter a valid amount to convert.');
        return;
    }

    try {
        const res = await fetch(`/convert?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&amount=${encodeURIComponent(amount)}`);
        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.message || 'Conversion failed');
        }

        document.getElementById('result').innerText = `₹${data.result}`;
    } catch (error) {
        console.error(error);
        alert(error.message || 'Currency conversion failed.');
    }
}
