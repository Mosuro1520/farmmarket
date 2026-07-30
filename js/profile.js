/* profile.js — buyer profile page */

let originalUser = null;

document.addEventListener('DOMContentLoaded', async () => {
  await loadProfile();
  wireForm();
});

// ── Load and render profile ───────────────────────────────
async function loadProfile() {
  const loadingEl = document.getElementById('profile-loading');
  const formEl    = document.getElementById('profile-form');
  const summaryEl = document.getElementById('profile-summary');

  // Use the logged-in user's id from session, fall back to 'u01'
  const session = (typeof Auth !== 'undefined') ? Auth.getSession() : null;
  const userId  = session?.id || 'u01';

  try {
    originalUser = await Api.getUser(userId);
    fillForm(originalUser);
    renderSummary(originalUser);

    if (loadingEl) loadingEl.style.display = 'none';
    if (formEl)    formEl.style.display = 'block';

  } catch (err) {
    if (loadingEl) {
      loadingEl.innerHTML = `
        <div class="alert alert-warning">
          <span>⚠️</span>
          <span>Could not load profile. Make sure the API is running: <code>npm run api</code></span>
        </div>`;
    }
    if (summaryEl) summaryEl.innerHTML = '';
  }
}

// ── Fill form fields ──────────────────────────────────────
function fillForm(user) {
  setValue('p-name',   user.name);
  setValue('p-email',  user.email);
  setValue('p-phone',  user.phone);
  setValue('p-street', user.address?.street);
  setValue('p-city',   user.address?.city);
  setValue('p-county', user.address?.county);
  setValue('p-postal', user.address?.postalCode);
}

function setValue(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val || '';
}

// ── Render sidebar summary ────────────────────────────────
async function renderSummary(user) {
  const el = document.getElementById('profile-summary');
  if (!el) return;

  let orderCount = 0;
  let favCount   = Favorites.getCount();
  try {
    const orders = await Api.getOrders();
    orderCount = orders.length;
  } catch { /* silent */ }

  el.innerHTML = `
    <div class="profile-avatar" aria-hidden="true">👤</div>
    <div class="profile-name">${user.name}</div>
    <div class="profile-email">${user.email}</div>
    <div class="profile-stats">
      <div class="profile-stat">
        <span class="profile-stat-num">${orderCount}</span>
        <span class="profile-stat-label">Orders</span>
      </div>
      <div class="profile-stat">
        <span class="profile-stat-num">${favCount}</span>
        <span class="profile-stat-label">Favourites</span>
      </div>
    </div>
  `;
}

// ── Form wire-up ──────────────────────────────────────────
function wireForm() {
  const form    = document.getElementById('profile-form');
  const resetBtn = document.getElementById('reset-profile-btn');

  form?.addEventListener('submit', async e => {
    e.preventDefault();
    hideMessages();

    const btn = document.getElementById('save-profile-btn');
    btn.disabled    = true;
    btn.textContent = 'Saving…';

    const payload = {
      name:  form.elements['name'].value.trim(),
      email: form.elements['email'].value.trim(),
      phone: form.elements['phone'].value.trim(),
      address: {
        street:     form.elements['street'].value.trim(),
        city:       form.elements['city'].value.trim(),
        county:     form.elements['county'].value.trim(),
        postalCode: form.elements['postalCode'].value.trim(),
      },
    };

    try {
      const session = (typeof Auth !== 'undefined') ? Auth.getSession() : null;
      const userId  = session?.id || originalUser?.id || 'u01';
      const updated = await Api.updateUser(userId, payload);
      originalUser  = updated;
      renderSummary(updated);
      showSuccess();
      showToast('Profile updated', 'success');
    } catch (err) {
      showFormError('Could not save profile. Is the API running?');
    } finally {
      btn.disabled    = false;
      btn.textContent = 'Save Changes';
    }
  });

  resetBtn?.addEventListener('click', () => {
    if (originalUser) fillForm(originalUser);
    hideMessages();
  });
}

// ── Message helpers ───────────────────────────────────────
function showSuccess() {
  const el = document.getElementById('profile-success');
  if (el) el.style.display = 'flex';
}

function showFormError(msg) {
  const el  = document.getElementById('profile-error');
  const txt = document.getElementById('profile-error-msg');
  if (el && txt) {
    txt.textContent = msg;
    el.style.display = 'flex';
  }
}

function hideMessages() {
  document.getElementById('profile-success')?.style.setProperty('display', 'none');
  document.getElementById('profile-error')?.style.setProperty('display', 'none');
}
