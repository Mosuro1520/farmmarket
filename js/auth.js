/* ============================================================
   AUTH.JS — FarmMarket Authentication
   Handles: session storage, login, register, logout,
            buyer guard, admin guard
   Load order: config.js → api.js → auth.js
   ============================================================ */

'use strict';

const Auth = (() => {
  const SESSION_KEY = 'fpm_session';

  // ── Session helpers ───────────────────────────────────────

  /** Return the current session object or null */
  function getSession() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY)) || null;
    } catch {
      return null;
    }
  }

  /** Write a session object to localStorage */
  function _setSession(user) {
    // Never persist password into session
    const { password, ...safe } = user;
    localStorage.setItem(SESSION_KEY, JSON.stringify(safe));
  }

  /** Clear the session */
  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
  }

  /** Return true if anyone is logged in */
  function isLoggedIn() {
    return getSession() !== null;
  }

  /** Return true if the current session is an admin */
  function isAdmin() {
    const s = getSession();
    return s?.role === 'admin';
  }

  /** Return true if the current session is a buyer */
  function isBuyer() {
    const s = getSession();
    return s?.role === 'buyer';
  }

  // ── Login ─────────────────────────────────────────────────

  /**
   * Attempt buyer login against GET /users?email=&password=
   * Returns { ok: true, user } or { ok: false, message }
   */
  async function loginBuyer(email, password) {
    try {
      const res = await fetch(
        `${API_BASE_URL}/users?email=${encodeURIComponent(email.trim().toLowerCase())}`
      );
      const users = await res.json();
      const user  = users.find(
        u => u.email.toLowerCase() === email.trim().toLowerCase() &&
             u.password === password
      );
      if (!user) return { ok: false, message: 'Invalid email or password.' };
      _setSession({ ...user, role: user.role || 'buyer' });
      return { ok: true, user };
    } catch {
      return { ok: false, message: 'Could not reach the server. Is the API running?' };
    }
  }

  /**
   * Attempt admin login against GET /admins?email=
   * Returns { ok: true, user } or { ok: false, message }
   */
  async function loginAdmin(email, password) {
    try {
      const res = await fetch(
        `${API_BASE_URL}/admins?email=${encodeURIComponent(email.trim().toLowerCase())}`
      );
      const admins = await res.json();
      const admin  = admins.find(
        a => a.email.toLowerCase() === email.trim().toLowerCase() &&
             a.password === password
      );
      if (!admin) return { ok: false, message: 'Invalid admin credentials.' };
      _setSession({ ...admin, role: 'admin' });
      return { ok: true, user: admin };
    } catch {
      return { ok: false, message: 'Could not reach the server. Is the API running?' };
    }
  }

  // ── Register ──────────────────────────────────────────────

  /**
   * Register a new buyer via POST /users
   * Returns { ok: true, user } or { ok: false, message }
   */
  async function register(name, email, password, phone = '') {
    try {
      // Check email not already taken
      const checkRes = await fetch(
        `${API_BASE_URL}/users?email=${encodeURIComponent(email.trim().toLowerCase())}`
      );
      const existing = await checkRes.json();
      if (existing.length > 0) {
        return { ok: false, message: 'An account with that email already exists.' };
      }

      // Create the user
      const res = await fetch(`${API_BASE_URL}/users`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name:     name.trim(),
          email:    email.trim().toLowerCase(),
          password: password,
          role:     'buyer',
          phone:    phone.trim(),
          address:  { street: '', city: '', county: '', postalCode: '' },
        }),
      });

      if (!res.ok) throw new Error('Register POST failed');
      const user = await res.json();
      _setSession({ ...user, role: 'buyer' });
      return { ok: true, user };
    } catch (err) {
      return { ok: false, message: 'Registration failed. Is the API running?' };
    }
  }

  // ── Logout ────────────────────────────────────────────────

  function logout(redirectTo = 'login.html') {
    clearSession();
    window.location.href = redirectTo;
  }

  // ── Route guards ──────────────────────────────────────────

  /**
   * Call at top of every buyer page.
   * If not logged in as buyer → redirect to login.html
   */
  function requireBuyer() {
    const session = getSession();
    if (!session) {
      window.location.href = `login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
      return false;
    }
    if (session.role !== 'buyer') {
      // Admin tried to access buyer page — send to admin dashboard
      window.location.href = 'admin.html';
      return false;
    }
    return true;
  }

  /**
   * Call at top of admin.html.
   * If not logged in as admin → redirect to admin-login.html
   */
  function requireAdmin() {
    const session = getSession();
    if (!session || session.role !== 'admin') {
      window.location.href = 'admin-login.html';
      return false;
    }
    return true;
  }

  return {
    getSession,
    clearSession,
    isLoggedIn,
    isAdmin,
    isBuyer,
    loginBuyer,
    loginAdmin,
    register,
    logout,
    requireBuyer,
    requireAdmin,
  };
})();
