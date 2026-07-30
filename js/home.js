/* home.js — homepage logic */

// Category icon map for harvest board items (Font Awesome)
const CATEGORY_ICONS = {
  vegetables:        '<i class="fa-solid fa-carrot" aria-hidden="true"></i>',
  fruits:            '<i class="fa-solid fa-apple-whole" aria-hidden="true"></i>',
  grains:            '<i class="fa-solid fa-wheat-awn" aria-hidden="true"></i>',
  'dairy-and-honey': '<i class="fa-solid fa-jar" aria-hidden="true"></i>',
  'herbs-and-spices':'<i class="fa-solid fa-seedling" aria-hidden="true"></i>',
  'eggs-and-poultry':'<i class="fa-solid fa-egg" aria-hidden="true"></i>',
};

document.addEventListener('DOMContentLoaded', async () => {
  await Promise.all([
    loadHarvestBoard(),
    loadCategories(),
    loadFeaturedProducts(),
  ]);
});

// ── Harvest Board ─────────────────────────────────────────
async function loadHarvestBoard() {
  const container = document.getElementById('harvest-items');
  if (!container) return;

  try {
    // Show today's (most recently harvested) products — up to 8
    const products = await Api.getProducts({ _sort: 'harvested', _order: 'desc', _limit: 8 });

    container.innerHTML = products.map(p => `
      <a href="product-details.html?id=${p.id}" class="harvest-item">
        <span class="harvest-item__icon" aria-hidden="true">${CATEGORY_ICONS[p.category] || '<i class="fa-solid fa-seedling"></i>'}</span>
        <div class="harvest-item__info">
          <span class="harvest-item__name">${p.name}</span>
          <span class="harvest-item__price">$${p.price.toFixed(2)} / ${p.unit}</span>
        </div>
      </a>
    `).join('');
  } catch (err) {
    container.innerHTML = `
      <div style="grid-column:1/-1;">
        <div class="alert alert-warning">
          <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
          <span>Could not load harvest board — make sure the API is running on port 3001.</span>
        </div>
      </div>`;
  }
}

// Font Awesome icon class map for categories
const CAT_FA_ICONS = {
  vegetables:        'fa-carrot',
  fruits:            'fa-apple-whole',
  grains:            'fa-wheat-awn',
  'dairy-and-honey': 'fa-jar',
  'herbs-and-spices':'fa-seedling',
  'eggs-and-poultry':'fa-egg',
};

// ── Category Pills ────────────────────────────────────────
async function loadCategories() {
  const container = document.getElementById('category-pills');
  if (!container) return;

  try {
    const categories = await Api.getCategories();
    container.innerHTML = categories.map(cat => `
      <a href="products.html?category=${cat.id}" class="category-pill">
        <i class="fa-solid ${CAT_FA_ICONS[cat.id] || 'fa-leaf'} category-pill__icon" aria-hidden="true"></i>
        ${cat.name}
      </a>
    `).join('');
  } catch (err) {
    container.innerHTML = `<p class="text-muted">Could not load categories.</p>`;
  }
}

// ── Featured Products ─────────────────────────────────────
async function loadFeaturedProducts() {
  const grid = document.getElementById('featured-grid');
  if (!grid) return;

  try {
    // Pick high-rated products, limit to 8
    const products = await Api.getProducts({ _sort: 'rating', _order: 'desc', _limit: 8 });
    grid.innerHTML = products.map(p => productCardTemplate(p)).join('');
    bindProductGridEvents(grid, products);
  } catch (err) {
    grid.innerHTML = `
      <div style="grid-column:1/-1;">
        <div class="alert alert-warning">
          <span>⚠️</span>
          <span>Could not load products. Is the API server running? <code>npm run api</code></span>
        </div>
      </div>`;
  }
}
