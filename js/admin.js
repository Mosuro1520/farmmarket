/* ============================================================
   ADMIN.JS — FarmMarket Admin Dashboard
   Sections: nav, data cache, overview, products, categories,
             orders, analytics, users, modals, toasts, charts
   ============================================================ */

'use strict';

// ── Shared state ───────────────────────────────────────────
const State = {
  products:   [],
  categories: [],
  orders:     [],
  users:      [],
  loaded:     { products: false, categories: false, orders: false, users: false },
};

/** Bust one or more cache keys so the next ensure*() re-fetches from the API. */
function bustCache(...keys) {
  keys.forEach(k => { State.loaded[k] = false; });
}

/** Bust every cache — used by the manual refresh button. */
function bustAllCaches() {
  Object.keys(State.loaded).forEach(k => { State.loaded[k] = false; });
}

// ── Utility helpers ────────────────────────────────────────
function fmt$(n)   { return `$${Number(n).toFixed(2)}`; }
function fmtDate(s){ if (!s) return '—'; const d = new Date(s); return d.toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' }); }
function fmtTime(s){ if (!s) return ''; const d = new Date(s); return d.toLocaleTimeString('en-GB', { hour:'2-digit', minute:'2-digit' }); }
function escHtml(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

function badge(status) {
  const s = (status || 'pending').toLowerCase();
  return `<span class="adm-badge adm-badge-${s}">${s}</span>`;
}

function stockClass(n) {
  if (n === 0) return 'adm-stock-out';
  if (n < 15)  return 'adm-stock-low';
  return 'adm-stock-ok';
}

// ── Toast ──────────────────────────────────────────────────
function toast(msg, type = 'default', dur = 3000) {
  const icons = { success:'✅', error:'❌', warning:'⚠️', default:'💬' };
  let c = document.getElementById('adm-toast-container');
  if (!c) { c = document.createElement('div'); c.id = 'adm-toast-container'; document.body.append(c); }
  const t = document.createElement('div');
  t.className = `adm-toast ${type}`;
  t.innerHTML = `<span>${icons[type]||icons.default}</span><span>${escHtml(msg)}</span>`;
  c.append(t);
  setTimeout(() => t.remove(), dur + 280);
}

// ── Table skeleton while loading ───────────────────────────
function showTableSkeleton(tbodyId, cols) {
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;
  tbody.innerHTML = Array.from({ length: 5 }, () =>
    `<tr>${Array.from({ length: cols }, () =>
      `<td><div class="adm-skeleton" style="height:18px;border-radius:4px;"></div></td>`
    ).join('')}</tr>`
  ).join('');
}

// ── Navigation ─────────────────────────────────────────────
const AdminNav = (() => {
  const TITLES = {
    overview:   'Dashboard',
    products:   'Products',
    categories: 'Categories',
    orders:     'Orders',
    analytics:  'Analytics',
    users:      'Customers',
  };

  function go(sectionId) {
    // Hide all sections
    document.querySelectorAll('.adm-section').forEach(el => el.classList.remove('adm-active'));
    // Show target
    const target = document.getElementById(`section-${sectionId}`);
    if (target) target.classList.add('adm-active');

    // Update nav links
    document.querySelectorAll('.adm-nav__link').forEach(btn => {
      const active = btn.dataset.section === sectionId;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-current', active ? 'page' : 'false');
    });

    // Update topbar title
    const titleEl = document.getElementById('adm-page-title');
    if (titleEl) titleEl.textContent = TITLES[sectionId] || sectionId;

    // Lazy-load section data
    switch (sectionId) {
      case 'overview':   loadOverview();         break;
      case 'products':   ProductsView.load();    break;
      case 'categories': loadCategories();       break;
      case 'orders':     OrdersView.load();      break;
      case 'analytics':  loadAnalytics();        break;
      case 'users':      loadUsers();            break;
    }
  }

  function init() {
    document.querySelectorAll('.adm-nav__link[data-section]').forEach(btn => {
      btn.addEventListener('click', () => go(btn.dataset.section));
    });

    // Mobile sidebar toggle
    const menuBtn = document.getElementById('adm-menu-btn');
    const sidebar  = document.getElementById('adm-sidebar');
    const overlay  = document.getElementById('adm-overlay');
    menuBtn?.addEventListener('click', () => {
      const open = sidebar.classList.toggle('open');
      overlay.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', open);
    });
    overlay?.addEventListener('click', () => {
      sidebar.classList.remove('open');
      overlay.classList.remove('open');
      menuBtn?.setAttribute('aria-expanded', 'false');
    });
  }

  return { go, init };
})();

// ── API status check ───────────────────────────────────────
async function checkApiStatus() {
  const dot   = document.getElementById('adm-api-dot');
  const label = document.getElementById('adm-api-label');
  try {
    await fetch(`${API_BASE_URL}/categories`);
    dot.className   = 'adm-api-dot online';
    label.textContent = 'API online';
    return true;
  } catch {
    dot.className   = 'adm-api-dot offline';
    label.textContent = 'API offline';
    return false;
  }
}

// ── Ensure data is loaded (cache) ──────────────────────────
async function ensureProducts() {
  if (!State.loaded.products) {
    State.products  = await Api.getProducts();
    State.loaded.products = true;
  }
}
async function ensureCategories() {
  if (!State.loaded.categories) {
    State.categories = await Api.getCategories();
    State.loaded.categories = true;
  }
}
async function ensureOrders() {
  if (!State.loaded.orders) {
    State.orders = await Api.getOrders();
    State.loaded.orders = true;
  }
}
async function ensureUsers() {
  if (!State.loaded.users) {
    State.users = await Api.getUsers();
    State.loaded.users = true;
  }
}

// ── Confirm dialog ─────────────────────────────────────────
function confirm$(title, msg, icon = '🗑️') {
  return new Promise(resolve => {
    const backdrop = document.getElementById('confirm-modal');
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-msg').textContent   = msg;
    document.getElementById('confirm-icon').textContent  = icon;

    backdrop.classList.add('open');

    const okBtn     = document.getElementById('confirm-ok');
    const cancelBtn = document.getElementById('confirm-cancel');

    function cleanup(result) {
      backdrop.classList.remove('open');
      okBtn.replaceWith(okBtn.cloneNode(true));
      cancelBtn.replaceWith(cancelBtn.cloneNode(true));
      resolve(result);
    }

    document.getElementById('confirm-ok').addEventListener('click',     () => cleanup(true),  { once: true });
    document.getElementById('confirm-cancel').addEventListener('click', () => cleanup(false), { once: true });
  });
}

// ══════════════════════════════════════════════════════════
// OVERVIEW
// ══════════════════════════════════════════════════════════
async function loadOverview() {
  const warnEl = document.getElementById('overview-api-warn');
  // Always re-fetch all data when visiting the overview
  bustAllCaches();
  // Show skeletons while loading
  document.getElementById('overview-stats').innerHTML =
    Array.from({length:5}, () =>
      `<div class="adm-stat-card adm-skeleton" style="height:110px;"></div>`
    ).join('');
  document.getElementById('recent-orders-body').innerHTML =
    `<tr><td colspan="4">${skelRow(4)}</td></tr>`;
  document.getElementById('low-stock-list').innerHTML =
    `<div class="adm-skeleton" style="height:28px;margin:.4rem 1.25rem;border-radius:6px;"></div>`.repeat(3);

  try {
    await Promise.all([ensureProducts(), ensureCategories(), ensureOrders()]);
    warnEl.style.display = 'none';
  } catch (err) {
    console.error('[loadOverview]', err);
    warnEl.style.display = 'flex';
    return;
  }

  renderOverviewStats();
  renderCategoryBarChart();
  renderStatusDonut();
  renderRecentOrders();
  renderLowStock();
}

function skelRow(cols) {
  return `<div style="display:grid;grid-template-columns:repeat(${cols},1fr);gap:.75rem;padding:.5rem 1rem;">
    ${Array.from({length:cols}, () => `<div class="adm-skeleton" style="height:16px;border-radius:4px;"></div>`).join('')}
  </div>`;
}

function renderOverviewStats() {
  const products  = State.products;
  const orders    = State.orders;

  const totalRevenue    = orders.reduce((s, o) => s + (o.total || 0), 0);
  const totalOrders     = orders.length;
  const pendingOrders   = orders.filter(o => o.status === 'pending').length;
  const totalProducts   = products.length;
  const lowStockCount   = products.filter(p => p.stock > 0 && p.stock < 15).length;

  const cards = [
    { label:'Total Revenue',     value: fmt$(totalRevenue),  icon:'💰', cls:'c-green',  sub:`${totalOrders} order${totalOrders!==1?'s':''}` },
    { label:'Orders',            value: totalOrders,         icon:'📦', cls:'c-blue',   sub:`${pendingOrders} pending` },
    { label:'Products',          value: totalProducts,       icon:'🥦', cls:'c-gold',   sub:`${lowStockCount} low stock` },
    { label:'Categories',        value: State.categories.length, icon:'🏷️', cls:'c-purple', sub:'product types' },
    { label:'Avg Order Value',   value: totalOrders ? fmt$(totalRevenue / totalOrders) : '$0.00', icon:'📊', cls:'c-red', sub:'per order' },
  ];

  document.getElementById('overview-stats').innerHTML = cards.map(c => `
    <div class="adm-stat-card ${c.cls}">
      <span class="icon">${c.icon}</span>
      <span class="label">${c.label}</span>
      <span class="value">${c.value}</span>
      <span class="sub">${c.sub}</span>
    </div>`).join('');
}

function renderRecentOrders() {
  const tbody = document.getElementById('recent-orders-body');
  if (!tbody) return;
  const recent = [...State.orders].slice(0, 6);
  if (!recent.length) {
    tbody.innerHTML = `<tr><td colspan="4"><div class="adm-empty"><span class="icon">📦</span><span class="txt">No orders yet</span></div></td></tr>`;
    return;
  }
  tbody.innerHTML = recent.map(o => `
    <tr>
      <td class="td-mono">#${o.id}</td>
      <td>${escHtml(o.customer?.name || '—')}</td>
      <td class="td-mono">${fmt$(o.total)}</td>
      <td>${badge(o.status)}</td>
    </tr>`).join('');
}

function renderLowStock() {
  const list = document.getElementById('low-stock-list');
  if (!list) return;
  const low = State.products.filter(p => p.stock < 15).sort((a,b) => a.stock - b.stock).slice(0,8);
  if (!low.length) {
    list.innerHTML = `<div class="adm-empty" style="padding:1rem 0;"><span class="icon">✅</span><span class="txt">All products well stocked</span></div>`;
    return;
  }
  list.innerHTML = low.map(p => `
    <div class="adm-activity-item">
      <div class="adm-activity-dot" style="background:${p.stock===0?'#C43E2E':'#E3A93B'};"></div>
      <div>
        <div class="adm-activity-text">${escHtml(p.name)}</div>
        <div class="adm-activity-time">
          <span class="${stockClass(p.stock)}">${p.stock === 0 ? 'Out of stock' : p.stock + ' remaining'}</span>
        </div>
      </div>
    </div>`).join('');
}

// ── Charts ─────────────────────────────────────────────────
function renderCategoryBarChart() {
  const el = document.getElementById('cat-bar-chart');
  if (!el) return;

  // Sum revenue per category from orders
  const revByCat = {};
  State.orders.forEach(o => {
    (o.items || []).forEach(item => {
      const prod = State.products.find(p => p.id === item.productId);
      const cat  = prod?.category || 'other';
      revByCat[cat] = (revByCat[cat] || 0) + (item.lineTotal || 0);
    });
  });

  // Fall back to product count if no orders
  if (!Object.keys(revByCat).length) {
    State.categories.forEach(c => {
      revByCat[c.id] = State.products.filter(p => p.category === c.id).length;
    });
  }

  const cats = State.categories.filter(c => revByCat[c.id] !== undefined);
  if (!cats.length) { el.innerHTML = '<p style="color:var(--adm-text-muted);font-size:.8rem;">No data yet</p>'; return; }

  const maxVal = Math.max(...cats.map(c => revByCat[c.id] || 0), 1);

  el.innerHTML = cats.map(c => {
    const val = revByCat[c.id] || 0;
    const pct = Math.max(4, (val / maxVal) * 100);
    const lbl  = typeof val === 'number' && val % 1 !== 0 ? fmt$(val) : val;
    return `
      <div class="adm-bar-col">
        <div class="adm-bar" style="--pct:${pct}" data-label="${lbl}"></div>
        <span class="adm-bar-label">${c.icon}</span>
      </div>`;
  }).join('');
}

const DONUT_COLORS = {
  pending:   '#E3A93B',
  confirmed: '#2e7d46',
  delivered: '#3b7ecf',
  cancelled: '#C43E2E',
};

function renderStatusDonut() {
  const orders = State.orders;
  const counts = { pending:0, confirmed:0, delivered:0, cancelled:0 };
  orders.forEach(o => { if (counts[o.status] !== undefined) counts[o.status]++; });

  const total = orders.length;
  document.getElementById('donut-total').textContent = total || '0';

  const circ = 2 * Math.PI * 39; // ≈ 245
  let offset = 0;

  Object.entries(counts).forEach(([status, count]) => {
    const seg = document.getElementById(`donut-seg-${status}`);
    if (!seg) return;
    const frac = total ? count / total : 0;
    const dash = frac * circ;
    seg.setAttribute('stroke-dasharray', `${dash} ${circ - dash}`);
    seg.setAttribute('stroke-dashoffset', -offset);
    offset += dash;
  });

  const legend = document.getElementById('donut-legend');
  if (legend) {
    legend.innerHTML = Object.entries(counts).map(([status, count]) => `
      <div class="adm-legend-item">
        <span class="adm-legend-dot" style="background:${DONUT_COLORS[status]};"></span>
        <span class="lname">${status.charAt(0).toUpperCase()+status.slice(1)}</span>
        <span class="lval">${count}</span>
      </div>`).join('');
  }
}

// ══════════════════════════════════════════════════════════
// PRODUCTS — list, search, filter, sort, paginate, CRUD
// ══════════════════════════════════════════════════════════
const ProductsView = (() => {
  const PAGE_SIZE = 10;
  let filtered  = [];
  let sortCol   = 'name';
  let sortDir   = 'asc';
  let page      = 1;

  // ── Table sort: bind once, not on every load ──────────────
  let sortBound = false;

  async function load() {
    // Always re-fetch products + categories when entering this section
    bustCache('products', 'categories');
    showTableSkeleton('products-table-body', 7);
    await Promise.all([ensureProducts(), ensureCategories()]);
    populateCategoryFilter();
    applyFilters();
    if (!sortBound) { bindTableSort(); sortBound = true; }
  }

  function populateCategoryFilter() {
    const sel = document.getElementById('prod-cat-filter');
    if (!sel) return;
    // Preserve current selection, then rebuild
    const current = sel.value;
    sel.innerHTML = '<option value="">All Categories</option>';
    State.categories.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.id; opt.textContent = c.name;
      sel.append(opt);
    });
    sel.value = current; // restore selection if still valid
  }

  function applyFilters() {
    const q     = (document.getElementById('prod-search')?.value || '').toLowerCase();
    const cat   = document.getElementById('prod-cat-filter')?.value || '';
    const stock = document.getElementById('prod-stock-filter')?.value || '';

    filtered = State.products.filter(p => {
      if (q && !p.name.toLowerCase().includes(q) && !p.farmer.toLowerCase().includes(q)) return false;
      if (cat && p.category !== cat) return false;
      if (stock === 'low'  && !(p.stock > 0 && p.stock < 15)) return false;
      if (stock === 'out'  && p.stock !== 0) return false;
      return true;
    });

    sortData();
    page = 1;
    render();
  }

  function sortData() {
    filtered.sort((a, b) => {
      let va = a[sortCol], vb = b[sortCol];
      if (typeof va === 'string') { va = va.toLowerCase(); vb = vb.toLowerCase(); }
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }

  function render() {
    const tbody = document.getElementById('products-table-body');
    if (!tbody) return;

    const start  = (page - 1) * PAGE_SIZE;
    const slice  = filtered.slice(start, start + PAGE_SIZE);

    if (!slice.length) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="adm-empty">
        <span class="icon">🥦</span>
        <span class="title">No products found</span>
        <span class="txt">Try adjusting your search or filters.</span>
      </div></td></tr>`;
    } else {
      tbody.innerHTML = slice.map(p => productRow(p)).join('');
      bindRowActions(tbody);
    }

    renderPagination('prod-pagination', filtered.length, page, PAGE_SIZE, newPage => { page = newPage; render(); });
  }

  function productRow(p) {
    const sc = stockClass(p.stock);
    const stockLabel = p.stock === 0 ? 'Out of stock' : p.stock < 15 ? `⚠ ${p.stock}` : p.stock;
    return `
      <tr data-id="${p.id}">
        <td>
          <div class="adm-prod-cell">
            <img class="adm-prod-thumb" src="${escHtml(p.image||'')}" alt="" loading="lazy"
              onerror="this.style.background='#e7ecdd';this.removeAttribute('src')" />
            <div class="adm-prod-info">
              <div class="pname">${escHtml(p.name)}</div>
              <div class="pcat">${escHtml(p.category.replace(/-/g,' '))}</div>
            </div>
          </div>
        </td>
        <td class="td-mono">${escHtml(p.category.replace(/-/g,' '))}</td>
        <td class="td-mono">${fmt$(p.price)} <span style="color:var(--adm-text-muted);font-size:.72rem;">/ ${escHtml(p.unit)}</span></td>
        <td class="${sc}" style="font-family:var(--font-mono);">${stockLabel}</td>
        <td class="td-mono">${p.rating ?? '—'}</td>
        <td style="font-size:.82rem;">${escHtml(p.farmer)}</td>
        <td>
          <div class="adm-row-actions">
            <button class="adm-btn adm-btn-icon edit" data-action="edit" data-id="${p.id}" aria-label="Edit ${escHtml(p.name)}">✏️</button>
            <button class="adm-btn adm-btn-icon danger" data-action="delete" data-id="${p.id}" aria-label="Delete ${escHtml(p.name)}">🗑️</button>
          </div>
        </td>
      </tr>`;
  }

  function bindRowActions(container) {
    container.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        if (btn.dataset.action === 'edit')   ProductModal.open(id);
        if (btn.dataset.action === 'delete') deleteProduct(id);
      });
    });
  }

  function bindTableSort() {
    document.querySelectorAll('#section-products .adm-table thead th.sortable').forEach(th => {
      th.addEventListener('click', () => {
        const col = th.dataset.sort;
        if (sortCol === col) { sortDir = sortDir === 'asc' ? 'desc' : 'asc'; }
        else { sortCol = col; sortDir = 'asc'; }
        document.querySelectorAll('#section-products .adm-table thead th').forEach(h => h.classList.remove('asc','desc'));
        th.classList.add(sortDir);
        sortData(); render();
      });
    });
  }

  // Wire search / filter controls
  function bindControls() {
    document.getElementById('prod-search')?.addEventListener('input',  applyFilters);
    document.getElementById('prod-cat-filter')?.addEventListener('change', applyFilters);
    document.getElementById('prod-stock-filter')?.addEventListener('change', applyFilters);
  }

  async function deleteProduct(id) {
    const product = State.products.find(p => p.id === id);
    if (!product) return;
    const ok = await confirm$('Delete product?', `"${product.name}" will be permanently removed from the catalogue.`);
    if (!ok) return;
    try {
      await Api.deleteProduct(id);
      toast(`${product.name} deleted`, 'success');
      // Re-fetch from server — ensures db.json deletion is reflected
      bustCache('products');
      await ensureProducts();
      applyFilters();
    } catch (err) {
      console.error('[deleteProduct]', err);
      toast('Delete failed — is the API running?', 'error');
    }
  }

  return { load, applyFilters, bindControls };
})();

// ══════════════════════════════════════════════════════════
// PRODUCT MODAL — Add / Edit
// ══════════════════════════════════════════════════════════
const ProductModal = (() => {
  const backdrop = () => document.getElementById('product-modal');
  const form     = () => document.getElementById('product-form');

  function open(productId = null) {
    const modal     = backdrop();
    const titleEl   = document.getElementById('product-modal-title');
    const saveBtn   = document.getElementById('product-save-btn');
    const errorEl   = document.getElementById('product-form-error');
    const idInput   = document.getElementById('product-id');

    form().reset();
    errorEl.style.display = 'none';
    clearErrors();
    ImageUpload.clearImage(); // reset upload zone

    if (productId) {
      const p = State.products.find(pr => pr.id === productId);
      if (!p) return;
      titleEl.textContent  = 'Edit Product';
      saveBtn.textContent  = 'Save Changes';
      idInput.value        = p.id;
      setField('f-name',        p.name);
      setField('f-category',    p.category);
      setField('f-unit',        p.unit);
      setField('f-price',       p.price);
      setField('f-stock',       p.stock);
      setField('f-rating',      p.rating);
      setField('f-farmer',      p.farmer);
      setField('f-location',    p.location);
      setField('f-harvested',   p.harvested || '');
      setField('f-description', p.description || '');
      // Load existing image into upload zone
      if (p.image) ImageUpload.setValue(p.image);
    } else {
      titleEl.textContent = 'Add Product';
      saveBtn.textContent = 'Add Product';
      idInput.value       = '';
    }

    modal.classList.add('open');
    document.getElementById('f-name')?.focus();
  }

  function close() {
    backdrop().classList.remove('open');
    // Reset upload zone when modal closes
    if (typeof ImageUpload !== 'undefined') ImageUpload.clearImage();
  }

  function setField(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = val ?? '';
  }

  function clearErrors() {
    form().querySelectorAll('.adm-input.is-error').forEach(el => el.classList.remove('is-error'));
  }

  function validate() {
    clearErrors();
    const required = ['f-name','f-category','f-unit','f-price','f-stock','f-farmer','f-location'];
    let ok = true;
    required.forEach(id => {
      const el = document.getElementById(id);
      if (!el || !el.value.trim()) { el?.classList.add('is-error'); ok = false; }
    });
    return ok;
  }

  async function save() {
    if (!validate()) {
      const errEl = document.getElementById('product-form-error');
      errEl.textContent = 'Please fill in all required fields.';
      errEl.style.display = 'block';
      return;
    }

    const saveBtn = document.getElementById('product-save-btn');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving…';

    const id  = document.getElementById('product-id').value;

    // Use getElementById for each field to avoid form.elements['name'] collision
    const payload = {
      name:        document.getElementById('f-name').value.trim(),
      category:    document.getElementById('f-category').value,
      unit:        document.getElementById('f-unit').value.trim(),
      price:       parseFloat(document.getElementById('f-price').value),
      stock:       parseInt(document.getElementById('f-stock').value, 10),
      rating:      parseFloat(document.getElementById('f-rating').value) || 0,
      farmer:      document.getElementById('f-farmer').value.trim(),
      location:    document.getElementById('f-location').value.trim(),
      harvested:   document.getElementById('f-harvested').value || '',
      image:       document.getElementById('f-image').value.trim(),
      description: document.getElementById('f-description').value.trim(),
    };

    try {
      if (id) {
        const updated = await Api.updateProduct(id, payload);
        // Update in-memory immediately for instant UI feedback
        const idx = State.products.findIndex(p => p.id === id);
        if (idx !== -1) State.products[idx] = updated;
        toast(`${updated.name} updated`, 'success');
      } else {
        const created = await Api.createProduct(payload);
        State.products.push(created);
        toast(`${created.name} added`, 'success');
      }
      close();
      // Re-fetch from server to guarantee UI matches db.json
      bustCache('products');
      await ensureProducts();
      ProductsView.applyFilters();
    } catch (err) {
      const errEl = document.getElementById('product-form-error');
      errEl.textContent = 'Save failed — is the API running? Check the console.';
      errEl.style.display = 'block';
      console.error('[ProductModal.save]', err);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = id ? 'Save Changes' : 'Add Product';
    }
  }

  function init() {
    document.getElementById('add-product-btn')?.addEventListener('click',      () => open());
    document.getElementById('product-modal-close')?.addEventListener('click',  close);
    document.getElementById('product-cancel-btn')?.addEventListener('click',   close);
    document.getElementById('product-save-btn')?.addEventListener('click',     save);
    backdrop()?.addEventListener('click', e => { if (e.target === backdrop()) close(); });
  }

  return { open, close, init };
})();

// ══════════════════════════════════════════════════════════
// CATEGORIES
// ══════════════════════════════════════════════════════════
async function loadCategories() {
  bustCache('products', 'categories');
  showTableSkeleton('categories-table-body', 4);
  await Promise.all([ensureProducts(), ensureCategories()]);
  const tbody = document.getElementById('categories-table-body');
  if (!tbody) return;

  const countMap = {};
  State.products.forEach(p => { countMap[p.category] = (countMap[p.category] || 0) + 1; });

  tbody.innerHTML = State.categories.map(c => `
    <tr>
      <td style="font-size:1.5rem;">${c.icon}</td>
      <td class="td-mono">${escHtml(c.id)}</td>
      <td style="font-weight:600;">${escHtml(c.name)}</td>
      <td class="td-mono">${countMap[c.id] || 0}</td>
    </tr>`).join('');
}

// ══════════════════════════════════════════════════════════
// ORDERS — list, search, filter, sort, paginate, status edit
// ══════════════════════════════════════════════════════════
const OrdersView = (() => {
  const PAGE_SIZE = 10;
  let filtered  = [];
  let sortCol   = 'createdAt';
  let sortDir   = 'desc';
  let page      = 1;

  let sortBound = false;

  async function load() {
    // Bust orders cache to always show live data
    bustCache('orders');
    showTableSkeleton('orders-table-body', 7);
    await ensureOrders();
    applyFilters();
    if (!sortBound) { bindTableSort(); sortBound = true; }
  }

  function applyFilters() {
    const q      = (document.getElementById('order-search')?.value || '').toLowerCase();
    const status = document.getElementById('order-status-filter')?.value || '';

    filtered = State.orders.filter(o => {
      if (status && o.status !== status) return false;
      if (q) {
        const id   = String(o.id).toLowerCase();
        const name = (o.customer?.name || '').toLowerCase();
        const email = (o.customer?.email || '').toLowerCase();
        if (!id.includes(q) && !name.includes(q) && !email.includes(q)) return false;
      }
      return true;
    });

    sortData();
    page = 1;
    render();
  }

  function sortData() {
    filtered.sort((a, b) => {
      let va = a[sortCol], vb = b[sortCol];
      if (sortCol === 'createdAt') { va = new Date(va); vb = new Date(vb); }
      if (typeof va === 'string') { va = va.toLowerCase(); vb = vb.toLowerCase(); }
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }

  function render() {
    const tbody = document.getElementById('orders-table-body');
    if (!tbody) return;

    const start = (page - 1) * PAGE_SIZE;
    const slice = filtered.slice(start, start + PAGE_SIZE);

    if (!slice.length) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="adm-empty">
        <span class="icon">📦</span>
        <span class="title">No orders found</span>
      </div></td></tr>`;
    } else {
      tbody.innerHTML = slice.map(o => orderRow(o)).join('');
      tbody.querySelectorAll('[data-action]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.id;
          if (btn.dataset.action === 'status') OrderStatusModal.open(id);
          if (btn.dataset.action === 'delete') deleteOrder(id);
        });
      });
    }

    renderPagination('order-pagination', filtered.length, page, PAGE_SIZE, newPage => { page = newPage; render(); });
  }

  function orderRow(o) {
    const itemsSummary = (o.items || []).slice(0,2).map(i => escHtml(i.name)).join(', ')
      + ((o.items||[]).length > 2 ? ` +${o.items.length-2} more` : '');
    return `
      <tr>
        <td class="td-mono">#${o.id}</td>
        <td>
          <div style="font-weight:600;font-size:.875rem;">${escHtml(o.customer?.name||'—')}</div>
          <div style="font-size:.75rem;color:var(--adm-text-muted);">${escHtml(o.customer?.email||'')}</div>
        </td>
        <td style="font-size:.8rem;color:var(--adm-text-muted);max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${itemsSummary||'—'}</td>
        <td class="td-mono">${fmt$(o.total)}</td>
        <td class="td-mono" style="font-size:.78rem;">
          ${fmtDate(o.createdAt)}<br/>
          <span style="color:var(--adm-text-muted);">${fmtTime(o.createdAt)}</span>
        </td>
        <td>${badge(o.status)}</td>
        <td>
          <div class="adm-row-actions">
            <button class="adm-btn adm-btn-icon edit"   data-action="status" data-id="${o.id}" aria-label="Update order status">✏️</button>
            <button class="adm-btn adm-btn-icon danger" data-action="delete" data-id="${o.id}" aria-label="Delete order">🗑️</button>
          </div>
        </td>
      </tr>`;
  }

  function bindTableSort() {
    document.querySelectorAll('#section-orders .adm-table thead th.sortable').forEach(th => {
      th.addEventListener('click', () => {
        const col = th.dataset.sort;
        if (sortCol === col) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
        else { sortCol = col; sortDir = 'asc'; }
        document.querySelectorAll('#section-orders .adm-table thead th').forEach(h => h.classList.remove('asc','desc'));
        th.classList.add(sortDir);
        sortData(); render();
      });
    });
  }

  async function deleteOrder(id) {
    const ok = await confirm$('Delete order?', `Order #${id} will be permanently removed.`);
    if (!ok) return;
    try {
      await Api.deleteOrder(id);
      toast(`Order #${id} deleted`, 'success');
      // Re-fetch to confirm deletion from server
      bustCache('orders');
      await ensureOrders();
      applyFilters();
    } catch (err) {
      console.error('[deleteOrder]', err);
      toast('Delete failed — is the API running?', 'error');
    }
  }

  function bindControls() {
    document.getElementById('order-search')?.addEventListener('input',  applyFilters);
    document.getElementById('order-status-filter')?.addEventListener('change', applyFilters);
  }

  return { load, applyFilters, bindControls };
})();

// ── Order status modal ─────────────────────────────────────
const OrderStatusModal = (() => {
  const backdrop = () => document.getElementById('order-modal');

  function open(orderId) {
    const order = State.orders.find(o => String(o.id) === String(orderId));
    if (!order) return;

    document.getElementById('order-modal-id').value   = orderId;
    document.getElementById('order-status-select').value = order.status || 'pending';

    const summary = document.getElementById('order-modal-summary');
    if (summary) {
      summary.innerHTML = `
        <div style="background:var(--adm-bg);border-radius:8px;padding:.75rem 1rem;font-size:.875rem;">
          <div style="font-weight:600;margin-bottom:.25rem;">Order #${order.id}</div>
          <div style="color:var(--adm-text-muted);">${escHtml(order.customer?.name||'—')} · ${fmtDate(order.createdAt)}</div>
          <div style="font-family:var(--font-mono);color:var(--adm-text);margin-top:.35rem;">${fmt$(order.total)}</div>
        </div>`;
    }

    backdrop().classList.add('open');
    document.getElementById('order-status-select')?.focus();
  }

  function close() { backdrop().classList.remove('open'); }

  async function save() {
    const id     = document.getElementById('order-modal-id').value;
    const status = document.getElementById('order-status-select').value;
    const btn    = document.getElementById('order-save-btn');
    btn.disabled = true; btn.textContent = 'Saving…';

    try {
      await Api.updateOrder(id, { status });
      toast(`Order #${id} marked as ${status}`, 'success');
      // Re-fetch from server so the table reflects db.json truth
      bustCache('orders');
      await ensureOrders();
      OrdersView.applyFilters();
      close();
    } catch (err) {
      console.error('[OrderStatusModal.save]', err);
      toast('Update failed — is the API running?', 'error');
    } finally {
      btn.disabled = false; btn.textContent = 'Update Status';
    }
  }

  function init() {
    document.getElementById('order-modal-close')?.addEventListener('click',  close);
    document.getElementById('order-cancel-btn')?.addEventListener('click',   close);
    document.getElementById('order-save-btn')?.addEventListener('click',     save);
    backdrop()?.addEventListener('click', e => { if (e.target === backdrop()) close(); });
  }

  return { open, close, init };
})();

// ══════════════════════════════════════════════════════════
// IMAGE UPLOAD ZONE — base64 converter + drag-and-drop
// ══════════════════════════════════════════════════════════
const ImageUpload = (() => {
  const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

  function _zone()        { return document.getElementById('img-upload-zone'); }
  function _fileInput()   { return document.getElementById('f-image-file'); }
  function _hiddenInput() { return document.getElementById('f-image'); }
  function _urlInput()    { return document.getElementById('f-image-url'); }
  function _previewWrap() { return document.getElementById('img-preview-wrap'); }
  function _previewImg()  { return document.getElementById('img-preview'); }
  function _placeholder() { return document.getElementById('img-upload-placeholder'); }
  function _errorEl()     { return document.getElementById('img-upload-error'); }

  /** Convert a File to base64 data URL */
  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload  = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Could not read file'));
      reader.readAsDataURL(file);
    });
  }

  /** Show the preview and store value in hidden input */
  function setImage(src) {
    if (!src) { clearImage(); return; }
    _hiddenInput().value  = src;
    _previewImg().src     = src;
    _previewWrap().style.display = 'block';
    _placeholder().style.display = 'none';
    _zone().classList.remove('has-error');
    hideError();
  }

  /** Clear the current image */
  function clearImage() {
    _hiddenInput().value  = '';
    _previewImg().src     = '';
    _previewWrap().style.display = 'none';
    _placeholder().style.display = 'flex';
    if (_fileInput()) _fileInput().value = '';
    if (_urlInput())  _urlInput().value  = '';
    hideError();
  }

  function showError(msg) {
    const el = _errorEl();
    if (!el) return;
    el.textContent    = msg;
    el.style.display  = 'block';
    _zone().classList.add('has-error');
  }

  function hideError() {
    const el = _errorEl();
    if (el) { el.style.display = 'none'; el.textContent = ''; }
  }

  async function handleFile(file) {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showError('Please upload an image file (PNG, JPG, WEBP).');
      return;
    }
    if (file.size > MAX_BYTES) {
      showError(`Image is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Max 2 MB.`);
      return;
    }

    _zone().classList.add('uploading');
    try {
      const base64 = await fileToBase64(file);
      setImage(base64);
    } catch {
      showError('Could not read the image file. Please try again.');
    } finally {
      _zone().classList.remove('uploading');
    }
  }

  /** Get current image value (base64 or URL) */
  function getValue() {
    return _hiddenInput()?.value || '';
  }

  /** Set value externally (e.g. when editing an existing product) */
  function setValue(src) {
    setImage(src);
    // If it looks like a URL (not base64), show it in the URL input too
    if (src && !src.startsWith('data:')) {
      const fallback = document.getElementById('img-url-fallback');
      if (fallback) fallback.open = true;
      if (_urlInput()) _urlInput().value = src;
    }
  }

  function init() {
    const zone      = _zone();
    const fileInput = _fileInput();
    const urlInput  = _urlInput();
    if (!zone) return;

    // Click zone → trigger file picker
    zone.addEventListener('click', e => {
      if (e.target.closest('.img-clear-btn')) return; // handled separately
      fileInput?.click();
    });

    // Keyboard access
    zone.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fileInput?.click();
      }
    });

    // File input change
    fileInput?.addEventListener('change', () => {
      if (fileInput.files[0]) handleFile(fileInput.files[0]);
    });

    // Drag-and-drop
    zone.addEventListener('dragenter', e => { e.preventDefault(); zone.classList.add('drag-over'); });
    zone.addEventListener('dragover',  e => { e.preventDefault(); zone.classList.add('drag-over'); });
    zone.addEventListener('dragleave', e => {
      if (!zone.contains(e.relatedTarget)) zone.classList.remove('drag-over');
    });
    zone.addEventListener('drop', e => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      const file = e.dataTransfer?.files[0];
      if (file) handleFile(file);
    });

    // Clear button
    document.getElementById('img-clear-btn')?.addEventListener('click', e => {
      e.stopPropagation();
      clearImage();
    });

    // URL fallback input — update hidden field + preview on blur/enter
    urlInput?.addEventListener('input', () => {
      const url = urlInput.value.trim();
      if (url) {
        _hiddenInput().value = url;
        _previewImg().src    = url;
        _previewImg().onload  = () => {
          _previewWrap().style.display = 'block';
          _placeholder().style.display = 'none';
        };
        _previewImg().onerror = () => showError('Could not load image from that URL.');
      } else {
        clearImage();
      }
    });
  }

  return { init, getValue, setValue, clearImage };
})();

// ── Pagination helper ──────────────────────────────────────
function renderPagination(containerId, total, current, pageSize, onChangeFn) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const totalPages = Math.ceil(total / pageSize);

  if (totalPages <= 1) { el.innerHTML = ''; return; }

  const start = (current - 1) * pageSize + 1;
  const end   = Math.min(current * pageSize, total);

  const pages = [];
  const range = 2;
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= current - range && i <= current + range)) {
      pages.push(i);
    }
  }
  const btns = [];
  let prev = null;
  pages.forEach(p => {
    if (prev && p - prev > 1) btns.push('…');
    btns.push(p);
    prev = p;
  });

  el.innerHTML = `
    <span class="adm-page-info">${start}–${end} of ${total}</span>
    <div class="adm-page-btns">
      <button class="adm-page-btn" data-p="${current-1}" ${current===1?'disabled':''} aria-label="Previous page">‹</button>
      ${btns.map(b => b === '…'
        ? `<span class="adm-page-btn" style="border:none;cursor:default;">…</span>`
        : `<button class="adm-page-btn ${b===current?'active':''}" data-p="${b}" aria-label="Page ${b}" ${b===current?'aria-current="page"':''}>${b}</button>`
      ).join('')}
      <button class="adm-page-btn" data-p="${current+1}" ${current===totalPages?'disabled':''} aria-label="Next page">›</button>
    </div>`;

  el.querySelectorAll('[data-p]').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = parseInt(btn.dataset.p);
      if (!isNaN(p) && p >= 1 && p <= totalPages) onChangeFn(p);
    });
  });
}

// ══════════════════════════════════════════════════════════
// ANALYTICS
// ══════════════════════════════════════════════════════════
async function loadAnalytics() {
  bustAllCaches();
  showTableSkeleton('farmer-revenue-body', 5);
  document.getElementById('analytics-stats').innerHTML =
    Array.from({length:4}, () => `<div class="adm-stat-card adm-skeleton" style="height:110px;"></div>`).join('');
  await Promise.all([ensureProducts(), ensureCategories(), ensureOrders()]);

  renderAnalyticsStats();
  renderTopProductsChart();
  renderStockDonut();
  renderFarmerRevenue();
}

function renderAnalyticsStats() {
  const orders   = State.orders;
  const products = State.products;

  const revenue        = orders.reduce((s, o) => s + (o.total || 0), 0);
  const totalItems     = orders.reduce((s, o) => s + (o.items||[]).reduce((ss, i) => ss + i.qty, 0), 0);
  const avgRating      = products.length ? (products.reduce((s,p) => s + (p.rating||0), 0) / products.length).toFixed(2) : '—';
  const outOfStock     = products.filter(p => p.stock === 0).length;

  const stats = [
    { label:'Total Revenue',      value: fmt$(revenue),    icon:'💰', cls:'c-green' },
    { label:'Items Ordered',      value: totalItems,       icon:'📦', cls:'c-blue' },
    { label:'Avg Product Rating', value: avgRating,        icon:'⭐', cls:'c-gold' },
    { label:'Out of Stock',       value: outOfStock,       icon:'⚠️', cls:'c-red' },
  ];

  document.getElementById('analytics-stats').innerHTML = stats.map(c => `
    <div class="adm-stat-card ${c.cls}">
      <span class="icon">${c.icon}</span>
      <span class="label">${c.label}</span>
      <span class="value">${c.value}</span>
    </div>`).join('');
}

function renderTopProductsChart() {
  const el = document.getElementById('top-products-chart');
  if (!el) return;

  // Build revenue per product from orders
  const revByProd = {};
  State.orders.forEach(o => {
    (o.items || []).forEach(item => {
      revByProd[item.productId] = (revByProd[item.productId] || 0) + (item.lineTotal || 0);
    });
  });

  // Top 8 products
  const ranked = Object.entries(revByProd)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([id, rev]) => {
      const p = State.products.find(p => p.id === id);
      return { name: p?.name || id, rev };
    });

  if (!ranked.length) {
    // Fall back to showing products by price as proxy
    const byPrice = [...State.products].sort((a,b) => b.price - a.price).slice(0,8);
    const maxP = byPrice[0]?.price || 1;
    el.innerHTML = byPrice.map(p => {
      const pct = Math.max(4, (p.price / maxP) * 100);
      return `
        <div class="adm-bar-col">
          <div class="adm-bar" style="--pct:${pct}" data-label="${fmt$(p.price)}"></div>
          <span class="adm-bar-label" title="${p.name}" style="max-width:36px;overflow:hidden;text-overflow:ellipsis;font-size:.6rem;">${p.name.split(' ')[0]}</span>
        </div>`;
    }).join('');
    return;
  }

  const maxRev = ranked[0].rev || 1;
  el.innerHTML = ranked.map(r => {
    const pct = Math.max(4, (r.rev / maxRev) * 100);
    return `
      <div class="adm-bar-col">
        <div class="adm-bar" style="--pct:${pct}" data-label="${fmt$(r.rev)}"></div>
        <span class="adm-bar-label" title="${escHtml(r.name)}" style="max-width:36px;overflow:hidden;text-overflow:ellipsis;font-size:.6rem;">${r.name.split(' ')[0]}</span>
      </div>`;
  }).join('');
}

function renderStockDonut() {
  const legend = document.getElementById('stock-legend');
  const valEl  = document.getElementById('stock-donut-val');

  const CAT_COLORS = ['#1F3D2E','#2e7d46','#E3A93B','#C43E2E','#3b7ecf','#7c3aed'];
  const catStock = State.categories.map((c, i) => ({
    name:  c.name,
    icon:  c.icon,
    stock: State.products.filter(p => p.category === c.id).reduce((s,p) => s + p.stock, 0),
    color: CAT_COLORS[i % CAT_COLORS.length],
  }));

  const totalStock = catStock.reduce((s, c) => s + c.stock, 0);
  if (valEl) valEl.textContent = totalStock;

  const circ = 2 * Math.PI * 39;
  let offset = 0;

  // Build multi-segment donut via a conic-gradient workaround using multiple arcs
  const arc = document.getElementById('stock-donut-arc');
  if (arc) arc.style.display = 'none'; // hide placeholder

  // Replace SVG with multi-arc version
  const donutEl = document.getElementById('stock-donut');
  if (donutEl) {
    const segs = catStock.map((c, i) => {
      const frac = totalStock ? c.stock / totalStock : 0;
      const dash = frac * circ;
      const seg  = `<circle cx="50" cy="50" r="39" fill="none" stroke-width="22"
        stroke="${c.color}"
        stroke-dasharray="${dash} ${circ - dash}"
        stroke-dashoffset="${-offset}"
        style="transition:stroke-dashoffset .5s ease,stroke-dasharray .5s ease" />`;
      offset += dash;
      return seg;
    }).join('');
    donutEl.innerHTML = `
      <svg viewBox="0 0 100 100" width="140" height="140" style="transform:rotate(-90deg)">
        <circle cx="50" cy="50" r="39" fill="none" stroke-width="22" stroke="#eeece6" />
        ${segs}
      </svg>
      <div class="adm-donut-center">
        <span class="val">${totalStock}</span>
        <span class="lbl">total</span>
      </div>`;
  }

  if (legend) {
    legend.innerHTML = catStock.map(c => `
      <div class="adm-legend-item">
        <span class="adm-legend-dot" style="background:${c.color};"></span>
        <span class="lname">${c.icon} ${c.name}</span>
        <span class="lval">${c.stock}</span>
      </div>`).join('');
  }
}

function renderFarmerRevenue() {
  const tbody = document.getElementById('farmer-revenue-body');
  if (!tbody) return;

  // Build a map: farmer name → { location, productIds, totalQty, totalRevenue }
  const farmerMap = {};

  State.products.forEach(p => {
    if (!farmerMap[p.farmer]) farmerMap[p.farmer] = { location: p.location, products: new Set(), qty: 0, revenue: 0 };
    farmerMap[p.farmer].products.add(p.id);
  });

  State.orders.forEach(o => {
    (o.items || []).forEach(item => {
      const prod = State.products.find(p => p.id === item.productId);
      if (!prod) return;
      if (!farmerMap[prod.farmer]) farmerMap[prod.farmer] = { location: prod.location, products: new Set(), qty: 0, revenue: 0 };
      farmerMap[prod.farmer].qty     += item.qty;
      farmerMap[prod.farmer].revenue += item.lineTotal || 0;
    });
  });

  const rows = Object.entries(farmerMap).sort((a,b) => b[1].revenue - a[1].revenue);

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="5"><div class="adm-empty"><span class="icon">🌾</span><span class="txt">No data</span></div></td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map(([farmer, d]) => `
    <tr>
      <td style="font-weight:600;">${escHtml(farmer)}</td>
      <td style="font-size:.82rem;color:var(--adm-text-muted);">${escHtml(d.location)}</td>
      <td class="td-mono">${d.products.size}</td>
      <td class="td-mono">${d.qty}</td>
      <td class="td-mono" style="color:var(--adm-text);font-weight:700;">${fmt$(d.revenue)}</td>
    </tr>`).join('');
}

// ══════════════════════════════════════════════════════════
// USERS (Customers)
// ══════════════════════════════════════════════════════════
async function loadUsers() {
  bustCache('users', 'orders');
  try {
    await Promise.all([ensureUsers(), ensureOrders()]);
  } catch {
    document.getElementById('users-table-body').innerHTML =
      `<tr><td colspan="6"><div class="adm-empty"><span class="icon">⚠️</span><span class="txt">API unavailable</span></div></td></tr>`;
    return;
  }

  const tbody = document.getElementById('users-table-body');
  if (!tbody) return;

  // Aggregate order stats per user
  const ordersByUser = {};
  State.orders.forEach(o => {
    const id = o.customerId;
    if (!ordersByUser[id]) ordersByUser[id] = { count: 0, total: 0 };
    ordersByUser[id].count++;
    ordersByUser[id].total += o.total || 0;
  });

  if (!State.users.length) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="adm-empty"><span class="icon">👥</span><span class="title">No customers yet</span></div></td></tr>`;
    return;
  }

  tbody.innerHTML = State.users.map(u => {
    const stats = ordersByUser[u.id] || { count: 0, total: 0 };
    return `
      <tr>
        <td>
          <div style="display:flex;align-items:center;gap:.6rem;">
            <div style="width:34px;height:34px;border-radius:50%;background:var(--adm-bg);display:flex;align-items:center;justify-content:center;font-size:1rem;flex-shrink:0;">👤</div>
            <span style="font-weight:600;">${escHtml(u.name)}</span>
          </div>
        </td>
        <td style="font-size:.84rem;">${escHtml(u.email)}</td>
        <td class="td-mono">${escHtml(u.phone||'—')}</td>
        <td style="font-size:.84rem;">${escHtml(u.address?.city||'—')}</td>
        <td class="td-mono">${stats.count}</td>
        <td class="td-mono" style="font-weight:700;color:var(--adm-text);">${fmt$(stats.total)}</td>
      </tr>`;
  }).join('');
}

// ══════════════════════════════════════════════════════════
// BOOTSTRAP
// ══════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', async () => {
  // Initialise nav & modals
  AdminNav.init();
  ProductModal.init();
  OrderStatusModal.init();
  ImageUpload.init(); // image upload zone

  // Wire search/filter controls
  ProductsView.bindControls();
  OrdersView.bindControls();

  // Refresh button — busts all caches and reloads current section
  document.getElementById('adm-refresh-btn')?.addEventListener('click', async () => {
    const btn = document.getElementById('adm-refresh-btn');
    btn.textContent = '⏳ Refreshing…';
    btn.style.opacity = '.6';
    bustAllCaches();
    // Find the active section and reload it
    const activeLink = document.querySelector('.adm-nav__link.active');
    const section = activeLink?.dataset.section || 'overview';
    await AdminNav.go(section);
    btn.textContent = '🔄 Refresh';
    btn.style.opacity = '';
    toast('Data refreshed from API', 'success');
  });

  // Check API
  await checkApiStatus();

  // Load initial section
  AdminNav.go('overview');

  // Periodically re-check API status every 30 s
  setInterval(checkApiStatus, 30_000);
});
