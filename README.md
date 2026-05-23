# BudgetZ v2.0
### Real-Time Currency Converter & Budgeting Tool — with Auth & Email Verification

---

## Project Structure

```
budgetz/
├── config/
│   ├── db.js              # MongoDB connection
│   └── email.js           # Nodemailer email templates
├── middleware/
│   └── auth.js            # JWT protection middleware
├── models/
│   ├── User.js            # User schema (bcrypt passwords)
│   ├── Expense.js         # Expense schema (per-user)
│   └── Budget.js          # Budget schema (per-user)
├── routes/
│   ├── auth.js            # Signup, Login, Email verify
│   ├── expenses.js        # Expense CRUD + stats (protected)
│   ├── currency.js        # Live currency conversion
│   └── budgets.js         # Budget management (protected)
├── public/
│   ├── index.html         # Smart redirect (login/dashboard)
│   ├── signup.html        # Page 1: Sign Up
│   ├── login.html         # Page 2: Login
│   ├── dashboard.html     # Page 3: Main Dashboard
│   ├── css/style.css
│   └── js/
│       ├── auth.js        # Frontend auth guard + token injection
│       └── app.js         # Dashboard logic
├── .env
├── server.js
└── package.json
```

---

## Setup & Run

### 1. Install MongoDB locally
https://www.mongodb.com/try/download/community

### 2. Install dependencies
```bash
cd budgetz
npm install
```

### 3. Configure .env
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/budgetz
JWT_SECRET=your_long_random_secret_here

# Gmail setup (see below)
GMAIL_USER=your_gmail@gmail.com
GMAIL_PASS=your_app_password_here

APP_URL=http://localhost:5000
EXCHANGE_API_KEY=your_exchange_api_key_here  (optional)
```

### 4. Gmail App Password Setup
1. Go to Google Account > Security
2. Enable 2-Step Verification
3. Search "App Passwords" > Create one for "Mail"
4. Paste the 16-character password into GMAIL_PASS in .env

### 5. Run
```bash
npm run dev     # development (auto-reload)
npm start       # production
```

### 6. Open
```
http://localhost:5000
```

---

## User Flow

1. User visits site → redirected to **Login**
2. New user clicks "Sign up" → goes to **Sign Up** page
3. Fills in Full Name, Phone, Email, Password → submits
4. **Confirmation email sent** with verification link + how-to-use guide
5. User clicks email link → account verified → redirected to **Login**
6. User logs in → **Dashboard** (Converter, Tracker, Charts, Budgets)
7. All data is private and scoped to the logged-in user
8. Token stored in localStorage → auto-logout on expiry

---

## API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Register new user |
| POST | `/api/auth/login` | Login, returns JWT token |
| GET  | `/api/auth/verify-email?token=xxx` | Verify email |
| GET  | `/api/auth/me` | Get current user |

### Expenses (protected — requires Bearer token)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/expenses` | Get user's expenses |
| POST | `/api/expenses` | Add expense |
| PUT | `/api/expenses/:id` | Update expense |
| DELETE | `/api/expenses/:id` | Delete expense |
| GET | `/api/expenses/stats/summary` | Summary stats |

### Currency
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/currency/rates?base=USD` | Get live rates |
| GET | `/api/currency/convert?from=INR&to=USD&amount=100` | Convert |

### Budgets (protected)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/budgets` | Get budgets |
| POST | `/api/budgets` | Set budget limit |
| DELETE | `/api/budgets/:id` | Remove budget |
| GET | `/api/budgets/comparison` | Budget vs actual |

---

## Tech Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend:** Node.js, Express.js
- **Database:** MongoDB + Mongoose
- **Auth:** JWT (jsonwebtoken) + bcryptjs
- **Email:** Nodemailer + Gmail SMTP
- **Charts:** Chart.js
