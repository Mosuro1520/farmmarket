/* favorites.js — favourites listing page */

document.addEventListener('DOMContentLoaded', async () => {
  await renderFavourites();

  // Re-render if favourites change (e.g. unfav from this page)
  document.addEventListener('favorites:changed', renderFavourites);

  // Clear all button
  document.getElementById('clear-favs-btn')?.addEventListener('click', () => {
    if (!Favorites.getCount()) return;
    if (!confirm('Remove all favourites?')) return;
    Favorites.getIds().forEach(id => Favorites.remove(id));
    showToast('Favourites cleared', 'default');
  });
});

async function renderFavourites() {
  const grid     = document.getElementById('fav-grid');
  const countEl  = document.getElementById('fav-count');
  if (!grid) return;

  const ids = Favorites.getIds();

  if (countEl) {
    countEl.textContent = `${ids.length} saved product${ids.length !== 1 ? 's' : ''}`;
  }

  if (!ids.length) {
    grid.innerHTML = `
      <div style="grid-column:1/-1" class="empty-state">
        <div class="empty-state__icon">🤍</div>
        <h2 class="empty-state__title">Nothing saved yet</h2>
        <p class="empty-state__text">Hit the heart icon on any product to save it here.</p>
        <a href="products.html" class="btn btn-primary">Browse Products</a>
      </div>`;
    return;
  }

  // Show skeletons while loading
  grid.innerHTML = ids.map(() => `<div class="skeleton skeleton-card"></div>`).join('');

  try {
    const products = await Api.getProductsByIds(ids);

    if (!products.length) {
      grid.innerHTML = `
        <div style="grid-column:1/-1" class="empty-state">
          <div class="empty-state__icon">🌾</div>
          <h2 class="empty-state__title">Products not found</h2>
          <p class="empty-state__text">The saved products could not be loaded. Make sure the API is running.</p>
        </div>`;
      return;
    }

    grid.innerHTML = products.map(p => productCardTemplate(p)).join('');
    bindProductGridEvents(grid, products);

  } catch (err) {
    grid.innerHTML = `
      <div style="grid-column:1/-1" class="alert alert-warning">
        <span>⚠️</span>
        <span>Could not load favourites. Make sure the API is running: <code>npm run api</code></span>
      </div>`;
  }
}
