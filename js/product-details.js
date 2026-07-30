/* product-details.js — single product view */

document.addEventListener('DOMContentLoaded', async () => {
  const params  = new URLSearchParams(window.location.search);
  const id      = params.get('id');

  if (!id) {
    showError('No product ID provided. <a href="products.html">Back to products</a>');
    return;
  }

  try {
    const product = await Api.getProduct(id);
    renderProduct(product);
    loadRelated(product.category, product.id);
  } catch (err) {
    showError('Product not found or the API server is not running.');
  }
});

// ── Render product ────────────────────────────────────────
function renderProduct(p) {
  // Update page title + breadcrumb
  document.title = `${p.name} — FarmMarket`;
  const breadName = document.getElementById('breadcrumb-name');
  if (breadName) breadName.textContent = p.name;

  const isFav = Favorites.has(p.id);
  const inCart = Cart.has(p.id);
  const stock = p.stock;
  const stockClass = stock === 0 ? 'out-stock' : stock < 10 ? 'low-stock' : 'in-stock';
  const stockText  = stock === 0 ? 'Out of stock' : stock < 10 ? `Only ${stock} left` : `${stock} in stock`;

  const container = document.getElementById('product-detail');
  container.innerHTML = `
    <div class="pd-image-wrap">
      <img src="${p.image}" alt="${p.name}" />
      <div class="pd-image-badge">
        <span class="stamp stamp-green stamp-rotate">${p.category.replace(/-/g, ' ')}</span>
      </div>
    </div>

    <div class="pd-info">
      <p class="pd-category">
        <a href="products.html?category=${p.category}">${p.category.replace(/-/g, ' ')}</a>
      </p>

      <h1 class="pd-title">${p.name}</h1>

      <div class="pd-farmer-row">
        <span class="pd-farmer">🌾 <strong>${p.farmer}</strong></span>
        <span class="stamp stamp-brown stamp-rotate">📍 ${p.location}</span>
        <div class="pd-rating">
          ${starsHtml(p.rating)}
          <span class="text-muted">${p.rating}</span>
        </div>
      </div>

      <div class="pd-price-block">
        <span class="pd-price">$${p.price.toFixed(2)}</span>
        <span class="pd-unit">/ ${p.unit}</span>
      </div>

      <p class="pd-description">${p.description}</p>

      <dl class="pd-meta-table">
        <div class="pd-meta-item">
          <dt>Harvested</dt>
          <dd>${formatDate(p.harvested)}</dd>
        </div>
        <div class="pd-meta-item">
          <dt>Category</dt>
          <dd>${p.category.replace(/-/g, ' ')}</dd>
        </div>
        <div class="pd-meta-item">
          <dt>Farmer</dt>
          <dd>${p.farmer}</dd>
        </div>
        <div class="pd-meta-item">
          <dt>Location</dt>
          <dd>${p.location}</dd>
        </div>
      </dl>

      <div class="pd-stock">
        <span class="stock-dot ${stockClass}" aria-hidden="true"></span>
        <span class="font-mono">${stockText}</span>
      </div>

      <div class="pd-actions">
        <div class="pd-qty-row">
          <label for="pd-qty" class="form-label">Quantity</label>
          <div class="qty-stepper">
            <button type="button" id="qty-dec" aria-label="Decrease quantity"><i class="fa-solid fa-minus" aria-hidden="true"></i></button>
            <input
              id="pd-qty"
              type="number"
              value="1" min="1"
              max="${stock}"
              aria-label="Quantity"
              ${stock === 0 ? 'disabled' : ''}
            />
            <button type="button" id="qty-inc" aria-label="Increase quantity"><i class="fa-solid fa-plus" aria-hidden="true"></i></button>
          </div>
        </div>

        <div class="pd-btn-row">
          <button
            id="add-to-cart-btn"
            class="btn btn-primary"
            ${stock === 0 ? 'disabled' : ''}
            ${inCart ? 'disabled' : ''}
            data-product-id="${p.id}"
          >
            ${inCart
              ? '<i class="fa-solid fa-check" aria-hidden="true"></i> Already in Cart'
              : '<i class="fa-solid fa-cart-plus" aria-hidden="true"></i> Add to Cart'}
          </button>
          <button
            id="fav-btn"
            class="btn ${isFav ? 'btn-secondary' : 'btn-ghost'}"
            data-fav-id="${p.id}"
            aria-label="${isFav ? 'Remove from favourites' : 'Save to favourites'}"
          >
            ${isFav
              ? '<i class="fa-solid fa-heart" aria-hidden="true"></i> Saved'
              : '<i class="fa-regular fa-heart" aria-hidden="true"></i> Save'}
          </button>
        </div>

        ${inCart
          ? `<a href="cart.html" class="btn btn-dark btn-full"><i class="fa-solid fa-cart-shopping" aria-hidden="true"></i> View Cart</a>`
          : ''}
      </div>
    </div>
  `;

  // Qty stepper
  const qtyInput = document.getElementById('pd-qty');
  document.getElementById('qty-dec')?.addEventListener('click', () => {
    const val = parseInt(qtyInput.value);
    if (val > 1) qtyInput.value = val - 1;
  });
  document.getElementById('qty-inc')?.addEventListener('click', () => {
    const val = parseInt(qtyInput.value);
    if (val < stock) qtyInput.value = val + 1;
  });

  // Add to cart
  document.getElementById('add-to-cart-btn')?.addEventListener('click', () => {
    const qty = parseInt(qtyInput.value) || 1;
    Cart.addItem(p, qty);
    const btn = document.getElementById('add-to-cart-btn');
    btn.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i> Already in Cart';
    btn.disabled = true;
    const row = btn.closest('.pd-btn-row');
    if (row && !document.querySelector('.pd-view-cart')) {
      const link = document.createElement('a');
      link.href = 'cart.html';
      link.className = 'btn btn-dark btn-full pd-view-cart';
      link.innerHTML = '<i class="fa-solid fa-cart-shopping" aria-hidden="true"></i> View Cart';
      row.after(link);
    }
    showToast(`${p.name} added to cart`, 'success');
  });

  // Favourite toggle
  document.getElementById('fav-btn')?.addEventListener('click', () => {
    const added = Favorites.toggle(p.id);
    const btn = document.getElementById('fav-btn');
    btn.innerHTML = added
      ? '<i class="fa-solid fa-heart" aria-hidden="true"></i> Saved'
      : '<i class="fa-regular fa-heart" aria-hidden="true"></i> Save';
    btn.className = `btn ${added ? 'btn-secondary' : 'btn-ghost'}`;
    btn.setAttribute('aria-label', added ? 'Remove from favourites' : 'Save to favourites');
    showToast(added ? 'Added to favourites' : 'Removed from favourites', added ? 'success' : 'default');
  });
}

// ── Related products ──────────────────────────────────────
async function loadRelated(category, currentId) {
  const grid  = document.getElementById('related-grid');
  const title = document.getElementById('related-title');
  if (!grid) return;

  try {
    const products = await Api.getProductsByCategory(category);
    const related  = products.filter(p => p.id !== currentId).slice(0, 4);

    if (!related.length) {
      grid.closest('.pd-related')?.remove();
      return;
    }

    if (title) title.textContent = `More ${category.replace(/-/g, ' ')}`;
    grid.innerHTML = related.map(p => productCardTemplate(p)).join('');
    bindProductGridEvents(grid, related);
  } catch {
    grid.closest('.pd-related')?.remove();
  }
}

// ── Error display ─────────────────────────────────────────
function showError(msg) {
  document.getElementById('product-detail').innerHTML = `
    <div style="grid-column:1/-1" class="empty-state">
      <div class="empty-state__icon">🌾</div>
      <h2 class="empty-state__title">Oops</h2>
      <p class="empty-state__text">${msg}</p>
    </div>`;
  document.getElementById('related-grid')?.closest('.pd-related')?.remove();
}
