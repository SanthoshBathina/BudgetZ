/* ============================================
   BUDGETZ -- Auth Guard (auth.js)
   Protects dashboard, injects token into all API calls
============================================ */

const BZ_TOKEN_KEY = 'bz_token';
const BZ_USER_KEY  = 'bz_user';

// Redirect to login if not authenticated
(function guardDashboard() {
  const token = localStorage.getItem(BZ_TOKEN_KEY);
  if (!token) {
    window.location.href = '/login.html';
  }
})();

// Inject user info into sidebar
(function showUserInfo() {
  try {
    const user = JSON.parse(localStorage.getItem(BZ_USER_KEY) || '{}');
    const nameEl  = document.getElementById('user-name');
    const emailEl = document.getElementById('user-email');
    if (nameEl)  nameEl.textContent  = user.fullName || 'User';
    if (emailEl) emailEl.textContent = user.email    || '';
  } catch (e) {}
})();

// Logout
function logout() {
  localStorage.removeItem(BZ_TOKEN_KEY);
  localStorage.removeItem(BZ_USER_KEY);
  window.location.href = '/login.html';
}

// Override fetch to always send Authorization header to /api/* routes
const _originalFetch = window.fetch.bind(window);
window.fetch = function(url, options = {}) {
  if (typeof url === 'string' && url.includes('/api/')) {
    const token = localStorage.getItem(BZ_TOKEN_KEY);
    if (token) {
      options.headers = Object.assign({}, options.headers || {}, {
        'Authorization': 'Bearer ' + token,
      });
    }
  }
  return _originalFetch(url, options).then(async (res) => {
    // Auto-logout on 401
    if (res.status === 401) {
      localStorage.removeItem(BZ_TOKEN_KEY);
      localStorage.removeItem(BZ_USER_KEY);
      window.location.href = '/login.html';
    }
    return res;
  });
};
