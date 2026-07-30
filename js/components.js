/* components.js — shared UI components rendered on every page */

// ── Header ─────────────────────────────────────────────────
function renderHeader() {
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  const session     = (typeof Auth !== 'undefined') ? Auth.getSession() : null;

  const navLinks = [
    { href: 'index.html',      label: 'Home' },
    { href: 'products.html',   label: 'Shop' },
    { href: 'categories.html', label: 'Categories', cls: 'hide-mobile' },
    { href: 'orders.html',     label: 'My Orders',  cls: 'hide-mobile' },
    { href: 'favorites.html',  label: 'Favourites', cls: 'hide-mobile' },
  ];

  const navHTML = navLinks.map(link => {
    const active = currentPage === link.href ? ' active' : '';
    const cls    = [link.cls, active.trim()].filter(Boolean).join(' ');
    return `<a href="${link.href}"${cls ? ` class="${cls}"` : ''}>${link.label}</a>`;
  }).join('');

  const cartCount = Cart.getCount();
  const favCount  = Favorites.getCount();

  // ── User area: logged-in vs guest ──────────────────────
  let userAreaHTML;
  if (session) {
    const firstName = session.name ? session.name.split(' ')[0] : 'Account';
    userAreaHTML = `
      <div class="nav-user-area">
        <a href="profile.html" class="nav-user-chip" aria-label="View profile for ${session.name}">
          <i class="fa-solid fa-circle-user nav-user-avatar" aria-hidden="true"></i>
          <span class="nav-user-name hide-mobile">${firstName}</span>
        </a>
        <button class="nav-logout-btn" id="nav-logout-btn" aria-label="Sign out">
          <i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i>
          <span class="hide-mobile">Sign out</span>
        </button>
      </div>`;
  } else {
    userAreaHTML = `
      <a href="login.html" class="nav-login-btn" aria-label="Sign in to your account">
        <i class="fa-solid fa-right-to-bracket" aria-hidden="true"></i>
        Sign In
      </a>`;
  }

  const header = document.createElement('header');
  header.className = 'site-header';
  header.setAttribute('role', 'banner');
  header.innerHTML = `
    <div class="container">
      <a href="index.html" class="site-logo" aria-label="Farm Produce Market home">
        <i class="fa-solid fa-seedling logo-icon" aria-hidden="true"></i>
        FarmMarket
      </a>
      <nav class="site-nav" aria-label="Main navigation">
        ${navHTML}
      </nav>
      <div class="nav-actions">
        <a href="favorites.html" class="nav-icon-btn" aria-label="Favourites">
          <i class="fa-regular fa-heart" aria-hidden="true"></i>
          <span class="nav-badge" id="fav-badge" aria-live="polite">${favCount || ''}</span>
        </a>
        <a href="cart.html" class="nav-icon-btn" aria-label="Shopping cart">
          <i class="fa-solid fa-cart-shopping" aria-hidden="true"></i>
          <span class="nav-badge" id="cart-badge" aria-live="polite">${cartCount || ''}</span>
        </a>
        ${userAreaHTML}
      </div>
    </div>
  `;

  document.body.prepend(header);

  // Wire logout
  document.getElementById('nav-logout-btn')?.addEventListener('click', () => {
    if (typeof Auth !== 'undefined') Auth.logout('login.html');
  });

  // Live badge updates
  document.addEventListener('cart:changed', ({ detail }) => {
    const badge = document.getElementById('cart-badge');
    if (!badge) return;
    badge.textContent = detail.items.reduce((s, i) => s + i.qty, 0) || '';
  });

  document.addEventListener('favorites:changed', ({ detail }) => {
    const badge = document.getElementById('fav-badge');
    if (!badge) return;
    badge.textContent = detail.ids.length || '';
  });
}

// ── Footer ─────────────────────────────────────────────────
function renderFooter() {
  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.setAttribute('role', 'contentinfo');
  footer.innerHTML = `
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <a href="index.html" class="site-logo">
            <i class="fa-solid fa-seedling logo-icon" aria-hidden="true"></i> FarmMarket
          </a>
          <p>Fresh produce sourced directly from small-scale farmers across Kenya. No middlemen, no cold storage — just honest, seasonal food.</p>
        </div>
        <div class="footer-col">
          <h4>Shop</h4>
          <ul>
            <li><a href="products.html">All Products</a></li>
            <li><a href="categories.html">Browse Categories</a></li>
            <li><a href="favorites.html">My Favourites</a></li>
            <li><a href="cart.html">Shopping Cart</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Account</h4>
          <ul>
            <li><a href="profile.html">My Profile</a></li>
            <li><a href="orders.html">Order History</a></li>
            <li><a href="checkout.html">Checkout</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Info</h4>
          <ul>
            <li><a href="#">About the Project</a></li>
            <li><a href="#">How It Works</a></li>
            <li><a href="#">Farmer Partners</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <p>© 2026 FarmMarket. JS-02 Curriculum Project.</p>
        <span>Mock API · json-server · localhost:3001</span>
      </div>
    </div>
  `;
  document.body.append(footer);
}

// ── Toast ───────────────────────────────────────────────────
function showToast(message, type = 'default', duration = 3000) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.setAttribute('aria-live', 'polite');
    container.setAttribute('aria-atomic', 'false');
    document.body.append(container);
  }

  const icons = {
    success: '<i class="fa-solid fa-circle-check" aria-hidden="true"></i>',
    error:   '<i class="fa-solid fa-circle-xmark" aria-hidden="true"></i>',
    warning: '<i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>',
    default: '<i class="fa-solid fa-comment" aria-hidden="true"></i>',
  };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `
    <span class="toast-icon" aria-hidden="true">${icons[type] || icons.default}</span>
    <span>${message}</span>
  `;
  container.append(toast);

  setTimeout(() => toast.remove(), duration + 300);
}

// ── Product card template ───────────────────────────────────
function productCardTemplate(product) {
  const isFav = Favorites.has(product.id);
  const stars = '★'.repeat(Math.round(product.rating)) + '☆'.repeat(5 - Math.round(product.rating));
  const inCart = Cart.has(product.id);

  return `
    <article class="product-card" data-id="${product.id}" aria-label="${product.name}">
      <a href="product-details.html?id=${product.id}" class="product-card__img-wrap" tabindex="-1" aria-hidden="true">
        <img src="${product.image}" alt="${product.name}" loading="lazy" />
      </a>
      <button
        class="product-card__fav-btn ${isFav ? 'is-fav' : ''}"
        aria-label="${isFav ? 'Remove from favourites' : 'Add to favourites'}"
        data-fav-id="${product.id}"
      >${isFav ? '<i class="fa-solid fa-heart" aria-hidden="true"></i>' : '<i class="fa-regular fa-heart" aria-hidden="true"></i>'}</button>
      <div class="product-card__body">
        <span class="product-card__category">${product.category.replace(/-/g, ' ')}</span>
        <a href="product-details.html?id=${product.id}">
          <h3 class="product-card__name">${product.name}</h3>
        </a>
        <p class="product-card__farmer">by ${product.farmer}</p>
        <div class="product-card__meta">
          <div>
            <span class="product-card__price">$${product.price.toFixed(2)}</span>
            <span class="product-card__unit">/ ${product.unit}</span>
          </div>
          <div class="product-card__rating" aria-label="Rating: ${product.rating} out of 5">
            <span aria-hidden="true">${stars}</span>
            <span>${product.rating}</span>
          </div>
        </div>
      </div>
      <div class="product-card__actions">
        <a href="product-details.html?id=${product.id}" class="btn btn-ghost btn-sm">Details</a>
        <button
          class="btn btn-primary btn-sm js-add-to-cart"
          data-product-id="${product.id}"
          aria-label="Add ${product.name} to cart"
          ${inCart ? 'disabled' : ''}
        >${inCart ? '<i class="fa-solid fa-check" aria-hidden="true"></i> In Cart' : '<i class="fa-solid fa-cart-plus" aria-hidden="true"></i> Add to Cart'}</button>
      </div>
    </article>
  `;
}

// ── Bind product grid events ────────────────────────────────
/**
 * Call after injecting product cards into `containerEl`.
 * Handles favourite toggle and add-to-cart from card buttons.
 * Requires a Map or array of product objects for lookup: productsMap
 */
function bindProductGridEvents(containerEl, productsArray) {
  const map = new Map(productsArray.map(p => [p.id, p]));

  containerEl.addEventListener('click', e => {
    // Favourite toggle
    const favBtn = e.target.closest('[data-fav-id]');
    if (favBtn) {
      const id = favBtn.dataset.favId;
      const added = Favorites.toggle(id);
      favBtn.innerHTML = added
        ? '<i class="fa-solid fa-heart" aria-hidden="true"></i>'
        : '<i class="fa-regular fa-heart" aria-hidden="true"></i>';
      favBtn.classList.toggle('is-fav', added);
      favBtn.setAttribute('aria-label', added ? 'Remove from favourites' : 'Add to favourites');
      showToast(added ? 'Added to favourites' : 'Removed from favourites', added ? 'success' : 'default');
      return;
    }

    // Add to cart
    const cartBtn = e.target.closest('.js-add-to-cart');
    if (cartBtn) {
      const id = cartBtn.dataset.productId;
      const product = map.get(id);
      if (!product) return;
      Cart.addItem(product, 1);
      cartBtn.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i> In Cart';
      cartBtn.disabled = true;
      showToast(`${product.name} added to cart`, 'success');
    }
  });
}

// ── Render skeletons ────────────────────────────────────────
function renderSkeletons(containerEl, count = 8) {
  containerEl.innerHTML = Array.from({ length: count })
    .map(() => `<div class="skeleton skeleton-card" aria-hidden="true"></div>`)
    .join('');
}

// ── Stars helper ────────────────────────────────────────────
function starsHtml(rating) {
  const full  = Math.round(rating);
  const empty = 5 - full;
  return `<span class="stars" aria-label="Rating: ${rating} out of 5">${'★'.repeat(full)}${'☆'.repeat(empty)}</span>`;
}

// ── Format date ─────────────────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ── Format currency ─────────────────────────────────────────
function formatPrice(amount) {
  return `$${Number(amount).toFixed(2)}`;
}

// ── Auto-init header + footer + toast container ─────────────
document.addEventListener('DOMContentLoaded', () => {
  renderHeader();
  renderFooter();
});
