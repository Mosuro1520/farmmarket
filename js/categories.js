/* categories.js — categories browse page */

document.addEventListener('DOMContentLoaded', async () => {
  const grid = document.getElementById('cat-grid');
  if (!grid) return;

  try {
    // Fetch categories and all products in parallel
    const [categories, products] = await Promise.all([
      Api.getCategories(),
      Api.getProducts(),
    ]);

    // Build a count map: category id → product count
    const countMap = {};
    products.forEach(p => {
      countMap[p.category] = (countMap[p.category] || 0) + 1;
    });

    grid.innerHTML = categories.map(cat => {
      const count = countMap[cat.id] || 0;
      return `
        <a href="products.html?category=${cat.id}" class="cat-card" aria-label="Browse ${cat.name}">
          <span class="cat-card__icon" aria-hidden="true">${cat.icon}</span>
          <span class="cat-card__name">${cat.name}</span>
          <span class="cat-card__count font-mono">${count} product${count !== 1 ? 's' : ''}</span>
          <span class="cat-card__cta" aria-hidden="true">Browse →</span>
        </a>
      `;
    }).join('');

  } catch (err) {
    grid.innerHTML = `
      <div style="grid-column:1/-1" class="empty-state">
        <div class="empty-state__icon">🌿</div>
        <h2 class="empty-state__title">Could not load categories</h2>
        <p class="empty-state__text">Make sure the API is running: <code>npm run api</code></p>
      </div>`;
  }
});
