/* products.js — products listing page */

let allProducts  = [];
let allCategories = [];

// Active filter state
const filters = {
  search:     '',
  categories: new Set(),
  maxPrice:   20,
  sort:       'rating-desc',
};

document.addEventListener('DOMContentLoaded', async () => {
  await init();
  wireControls();
  readQueryParams();
  applyFilters();
});

// ── Init: load data ───────────────────────────────────────
async function init() {
  try {
    [allProducts, allCategories] = await Promise.all([
      Api.getProducts(),
      Api.getCategories(),
    ]);

    // Set max price ceiling from actual data
    const maxP = Math.ceil(Math.max(...allProducts.map(p => p.price)));
    const slider = document.getElementById('price-range');
    if (slider) {
      slider.max = maxP;
      slider.value = maxP;
      filters.maxPrice = maxP;
      document.getElementById('price-display').textContent = `$${maxP}`;
    }

    renderCategoryFilters();
  } catch (err) {
    document.getElementById('product-grid').innerHTML = `
      <div style="grid-column:1/-1">
        <div class="alert alert-warning">
          <span>⚠️</span>
          <span>Could not reach the API. Run <code>npm run api</code> in your terminal.</span>
        </div>
      </div>`;
  }
}

// ── Render category checkboxes ────────────────────────────
function renderCategoryFilters() {
  const container = document.getElementById('category-filters');
  if (!container) return;

  container.innerHTML = allCategories.map(cat => `
    <label class="filter-check">
      <input
        type="checkbox"
        value="${cat.id}"
        ${filters.categories.has(cat.id) ? 'checked' : ''}
        data-category-filter
      />
      ${cat.icon} ${cat.name}
    </label>
  `).join('');

  container.querySelectorAll('[data-category-filter]').forEach(cb => {
    cb.addEventListener('change', () => {
      cb.checked ? filters.categories.add(cb.value) : filters.categories.delete(cb.value);
      applyFilters();
    });
  });
}

// ── Wire controls ─────────────────────────────────────────
function wireControls() {
  // Search
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      filters.search = searchInput.value.trim().toLowerCase();
      applyFilters();
    });
  }

  // Price slider
  const slider = document.getElementById('price-range');
  const priceDisplay = document.getElementById('price-display');
  if (slider) {
    slider.addEventListener('input', () => {
      filters.maxPrice = parseFloat(slider.value);
      priceDisplay.textContent = `$${filters.maxPrice.toFixed(2)}`;
      applyFilters();
    });
  }

  // Sort
  const sortSelect = document.getElementById('sort-select');
  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      filters.sort = sortSelect.value;
      applyFilters();
    });
  }

  // Clear all
  document.getElementById('clear-filters-btn')?.addEventListener('click', clearFilters);

  // Mobile filter toggle
  const mobileBtn = document.getElementById('mobile-filter-btn');
  const mobilePanel = document.getElementById('mobile-filter-panel');
  const closeBtn = document.getElementById('close-mobile-filters');

  if (mobileBtn && mobilePanel) {
    mobileBtn.addEventListener('click', () => {
      mobilePanel.classList.add('is-open');
      mobilePanel.setAttribute('aria-hidden', 'false');
      mobileBtn.setAttribute('aria-expanded', 'true');
      // Mirror the sidebar filter content into the drawer
      const content = document.getElementById('mobile-filter-content');
      const sidebar  = document.querySelector('.filters-card');
      if (content && sidebar) content.innerHTML = sidebar.innerHTML;
    });

    closeBtn?.addEventListener('click', closeMobileFilters);
    mobilePanel.addEventListener('click', e => {
      if (e.target === mobilePanel) closeMobileFilters();
    });
  }
}

function closeMobileFilters() {
  const panel = document.getElementById('mobile-filter-panel');
  const btn   = document.getElementById('mobile-filter-btn');
  panel?.classList.remove('is-open');
  panel?.setAttribute('aria-hidden', 'true');
  btn?.setAttribute('aria-expanded', 'false');
}

// ── Read URL query params ─────────────────────────────────
function readQueryParams() {
  const params = new URLSearchParams(window.location.search);

  const category = params.get('category');
  if (category) {
    filters.categories.add(category);
    // Check the matching checkbox once rendered
    document.querySelectorAll('[data-category-filter]').forEach(cb => {
      if (cb.value === category) cb.checked = true;
    });
  }

  const search = params.get('q');
  if (search) {
    filters.search = search.toLowerCase();
    const input = document.getElementById('search-input');
    if (input) input.value = search;
  }
}

// ── Apply filters + sort → render ────────────────────────
function applyFilters() {
  let results = [...allProducts];

  // Search
  if (filters.search) {
    const q = filters.search;
    results = results.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.farmer.toLowerCase().includes(q) ||
      p.location.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  }

  // Category
  if (filters.categories.size > 0) {
    results = results.filter(p => filters.categories.has(p.category));
  }

  // Price
  results = results.filter(p => p.price <= filters.maxPrice);

  // Sort
  const [field, dir] = filters.sort.split('-');
  results.sort((a, b) => {
    let va = a[field], vb = b[field];
    if (typeof va === 'string') { va = va.toLowerCase(); vb = vb.toLowerCase(); }
    if (va < vb) return dir === 'asc' ? -1 : 1;
    if (va > vb) return dir === 'asc' ? 1 : -1;
    return 0;
  });

  renderProducts(results);
}

// ── Render products ───────────────────────────────────────
function renderProducts(products) {
  const grid = document.getElementById('product-grid');
  const count = document.getElementById('products-count');
  if (!grid) return;

  if (count) {
    count.textContent = `${products.length} product${products.length !== 1 ? 's' : ''}`;
  }

  if (!products.length) {
    grid.innerHTML = `
      <div style="grid-column:1/-1" class="empty-state">
        <div class="empty-state__icon">🔍</div>
        <h3 class="empty-state__title">No products found</h3>
        <p class="empty-state__text">Try adjusting your filters or search term.</p>
        <button class="btn btn-ghost" onclick="clearFilters()">Clear filters</button>
      </div>`;
    return;
  }

  grid.innerHTML = products.map(p => productCardTemplate(p)).join('');
  bindProductGridEvents(grid, products);
}

// ── Clear filters ─────────────────────────────────────────
function clearFilters() {
  filters.search = '';
  filters.categories.clear();
  filters.sort = 'rating-desc';

  const slider = document.getElementById('price-range');
  if (slider) {
    filters.maxPrice = parseFloat(slider.max);
    slider.value = slider.max;
    document.getElementById('price-display').textContent = `$${filters.maxPrice.toFixed(2)}`;
  }

  const searchInput = document.getElementById('search-input');
  if (searchInput) searchInput.value = '';

  const sortSelect = document.getElementById('sort-select');
  if (sortSelect) sortSelect.value = 'rating-desc';

  document.querySelectorAll('[data-category-filter]').forEach(cb => cb.checked = false);

  applyFilters();
}
