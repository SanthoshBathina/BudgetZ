const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_PASS,
  },
});

// Send verification email after sign up
async function sendVerificationEmail(user, verificationToken) {
  const verifyURL = `${process.env.APP_URL}/verify-email?token=${verificationToken}`;

  const html = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8"/>
    <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
    <style>
      body { margin:0; padding:0; background:#f5f4f0; font-family:'Segoe UI',Arial,sans-serif; }
      .wrapper { max-width:600px; margin:40px auto; background:#fff; border-radius:16px; overflow:hidden; box-shadow:0 4px 24px rgba(0,0,0,0.08); }
      .header { background:#0f5540; padding:36px 40px; text-align:center; }
      .logo { font-size:32px; font-weight:700; color:#fff; letter-spacing:-1px; }
      .logo span { color:#f0c040; }
      .body { padding:40px; }
      .greeting { font-size:22px; font-weight:600; color:#1a1a18; margin-bottom:12px; }
      .text { font-size:15px; color:#4a4a46; line-height:1.7; margin-bottom:20px; }
      .btn { display:inline-block; background:#1a7a5e; color:#fff !important; text-decoration:none; padding:14px 36px; border-radius:10px; font-size:16px; font-weight:600; margin:8px 0 24px; }
      .divider { border:none; border-top:1px solid #e0dfd8; margin:28px 0; }
      .features { background:#f5f4f0; border-radius:12px; padding:24px; margin-bottom:24px; }
      .features h3 { font-size:16px; color:#1a1a18; margin:0 0 16px; }
      .feature { display:flex; align-items:flex-start; gap:12px; margin-bottom:12px; }
      .icon { font-size:20px; flex-shrink:0; }
      .feature-text { font-size:14px; color:#4a4a46; line-height:1.5; }
      .feature-title { font-weight:600; color:#1a1a18; }
      .footer { background:#f5f4f0; padding:24px 40px; text-align:center; font-size:12px; color:#888; }
      .expiry { background:#fef9c3; border-left:4px solid #f0c040; padding:12px 16px; border-radius:0 8px 8px 0; font-size:13px; color:#854d0e; margin-bottom:20px; }
    </style>
  </head>
  <body>
    <div class="wrapper">
      <div class="header">
        <div class="logo">Budget<span>Z</span></div>
        <div style="color:rgba(255,255,255,0.7);margin-top:8px;font-size:14px;">Real-Time Currency Converter & Budgeting Tool</div>
      </div>
      <div class="body">
        <div class="greeting">Welcome, ${user.fullName}! 👋</div>
        <p class="text">Thank you for signing up for <strong>BudgetZ</strong>. You're one step away from taking control of your finances across multiple currencies.</p>
        <p class="text">Please verify your email address to activate your account:</p>

        <div style="text-align:center;">
          <a href="${verifyURL}" class="btn">✅ Verify My Email</a>
        </div>

        <div class="expiry">
          ⏰ This verification link will expire in <strong>24 hours</strong>.
        </div>

        <hr class="divider"/>

        <div class="features">
          <h3>🚀 Here's what you can do with BudgetZ:</h3>
          <div class="feature">
            <span class="icon">💱</span>
            <div class="feature-text">
              <div class="feature-title">Real-Time Currency Converter</div>
              Convert between 10+ major currencies with live exchange rates updated every 10 minutes.
            </div>
          </div>
          <div class="feature">
            <span class="icon">📊</span>
            <div class="feature-text">
              <div class="feature-title">Expense Tracker</div>
              Log expenses in any currency. BudgetZ auto-converts everything to USD for easy comparison.
            </div>
          </div>
          <div class="feature">
            <span class="icon">📈</span>
            <div class="feature-text">
              <div class="feature-title">Visual Analytics</div>
              See your spending broken down by category, currency, and daily trend with beautiful charts.
            </div>
          </div>
          <div class="feature">
            <span class="icon">💰</span>
            <div class="feature-text">
              <div class="feature-title">Budget Manager</div>
              Set monthly spending limits per category and get smart budget tips based on your habits.
            </div>
          </div>
        </div>

        <hr class="divider"/>

        <p class="text" style="font-size:13px;color:#888;">
          If you did not create a BudgetZ account, you can safely ignore this email.<br/>
          If the button above doesn't work, copy and paste this link into your browser:<br/>
          <span style="color:#1a7a5e;word-break:break-all;">${verifyURL}</span>
        </p>
      </div>
      <div class="footer">
        &copy; ${new Date().getFullYear()} BudgetZ &nbsp;|&nbsp; Your personal finance companion
      </div>
    </div>
  </body>
  </html>
  `;

  await transporter.sendMail({
    from: `"BudgetZ" <${process.env.GMAIL_USER}>`,
    to: user.email,
    subject: 'Verify your BudgetZ account',
    html,
  });
}

// Send welcome email after verification
async function sendWelcomeEmail(user) {
  const html = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8"/>
    <style>
      body { margin:0; padding:0; background:#f5f4f0; font-family:'Segoe UI',Arial,sans-serif; }
      .wrapper { max-width:600px; margin:40px auto; background:#fff; border-radius:16px; overflow:hidden; box-shadow:0 4px 24px rgba(0,0,0,0.08); }
      .header { background:#0f5540; padding:36px 40px; text-align:center; }
      .logo { font-size:32px; font-weight:700; color:#fff; letter-spacing:-1px; }
      .logo span { color:#f0c040; }
      .body { padding:40px; }
      .greeting { font-size:22px; font-weight:600; color:#1a1a18; margin-bottom:12px; }
      .text { font-size:15px; color:#4a4a46; line-height:1.7; margin-bottom:20px; }
      .btn { display:inline-block; background:#1a7a5e; color:#fff !important; text-decoration:none; padding:14px 36px; border-radius:10px; font-size:16px; font-weight:600; margin:8px 0; }
      .footer { background:#f5f4f0; padding:24px 40px; text-align:center; font-size:12px; color:#888; }
      .badge { display:inline-block; background:#e6f4f0; color:#1a7a5e; padding:4px 12px; border-radius:20px; font-size:13px; font-weight:600; }
    </style>
  </head>
  <body>
    <div class="wrapper">
      <div class="header">
        <div class="logo">Budget<span>Z</span></div>
      </div>
      <div class="body">
        <div class="greeting">You're all set, ${user.fullName}! 🎉</div>
        <p class="text">Your BudgetZ account has been <span class="badge">verified</span> and is ready to use.</p>
        <p class="text">Head to your dashboard to start tracking expenses, converting currencies, and managing your budgets.</p>
        <div style="text-align:center;margin:28px 0;">
          <a href="${process.env.APP_URL}/login.html" class="btn">Go to Dashboard →</a>
        </div>
      </div>
      <div class="footer">
        &copy; ${new Date().getFullYear()} BudgetZ &nbsp;|&nbsp; Your personal finance companion
      </div>
    </div>
  </body>
  </html>
  `;

  await transporter.sendMail({
    from: `"BudgetZ" <${process.env.GMAIL_USER}>`,
    to: user.email,
    subject: 'Your BudgetZ account is verified!',
    html,
  });
}

module.exports = { sendVerificationEmail, sendWelcomeEmail };
