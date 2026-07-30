/* cart.js — shopping cart page */

document.addEventListener('DOMContentLoaded', () => {
  renderCart();

  // Re-render whenever cart changes (from other tabs or events)
  document.addEventListener('cart:changed', renderCart);

  // Clear cart button
  document.getElementById('clear-cart-btn')?.addEventListener('click', () => {
    if (Cart.getCount() === 0) return;
    if (!confirm('Remove all items from your cart?')) return;
    Cart.clear();
    showToast('Cart cleared', 'default');
  });
});

// ── Render full cart ──────────────────────────────────────
function renderCart() {
  const items       = Cart.getItems();
  const listEl      = document.getElementById('cart-items-list');
  const summaryEl   = document.getElementById('summary-lines');
  const totalEl     = document.getElementById('summary-total');
  const checkoutBtn = document.getElementById('checkout-btn');

  if (!listEl) return;

  if (!items.length) {
    listEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon">🛒</div>
        <h3 class="empty-state__title">Your cart is empty</h3>
        <p class="empty-state__text">Add some fresh produce to get started.</p>
        <a href="products.html" class="btn btn-primary">Shop Now</a>
      </div>`;

    if (summaryEl) summaryEl.innerHTML = '';
    if (totalEl) totalEl.innerHTML = `<span>Total</span><span class="font-mono">$0.00</span>`;
    if (checkoutBtn) {
      checkoutBtn.setAttribute('aria-disabled', 'true');
      checkoutBtn.classList.add('btn-disabled');
      checkoutBtn.style.pointerEvents = 'none';
      checkoutBtn.style.opacity = '0.5';
    }
    return;
  }

  // Render item rows
  listEl.innerHTML = items.map(item => cartItemHTML(item)).join('');

  // Bind item events
  listEl.querySelectorAll('[data-remove-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const el = btn.closest('.cart-item');
      el?.classList.add('removing');
      setTimeout(() => {
        Cart.removeItem(btn.dataset.removeId);
        showToast('Item removed', 'default');
      }, 180);
    });
  });

  listEl.querySelectorAll('[data-qty-id]').forEach(input => {
    input.addEventListener('change', () => {
      const qty = parseInt(input.value);
      if (!isNaN(qty)) Cart.setQty(input.dataset.qtyId, qty);
    });
  });

  listEl.querySelectorAll('[data-dec-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id    = btn.dataset.decId;
      const item  = Cart.getItems().find(i => i.id === id);
      if (item) Cart.setQty(id, item.qty - 1);
    });
  });

  listEl.querySelectorAll('[data-inc-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id    = btn.dataset.incId;
      const item  = Cart.getItems().find(i => i.id === id);
      if (item) Cart.setQty(id, item.qty + 1);
    });
  });

  // Summary
  const subtotal  = Cart.getTotal();
  const delivery  = subtotal > 0 ? 2.50 : 0;
  const total     = subtotal + delivery;

  if (summaryEl) {
    summaryEl.innerHTML = items.map(item => `
      <div class="summary-line">
        <span>${item.name} × ${item.qty}</span>
        <span>$${(item.price * item.qty).toFixed(2)}</span>
      </div>
    `).join('') + `
      <div class="summary-line">
        <span>Subtotal</span>
        <span>$${subtotal.toFixed(2)}</span>
      </div>
      <div class="summary-line">
        <span>Delivery (simulated)</span>
        <span>$${delivery.toFixed(2)}</span>
      </div>
    `;
  }

  if (totalEl) {
    totalEl.innerHTML = `<span>Total</span><span class="font-mono">$${total.toFixed(2)}</span>`;
  }

  if (checkoutBtn) {
    checkoutBtn.removeAttribute('aria-disabled');
    checkoutBtn.classList.remove('btn-disabled');
    checkoutBtn.style.pointerEvents = '';
    checkoutBtn.style.opacity = '';
  }
}

// ── Cart item HTML ────────────────────────────────────────
function cartItemHTML(item) {
  const linePrice = (item.price * item.qty).toFixed(2);
  return `
    <article class="cart-item" data-id="${item.id}">
      <a href="product-details.html?id=${item.id}" tabindex="-1" aria-hidden="true">
        <img class="cart-item__img" src="${item.image}" alt="${item.name}" loading="lazy" />
      </a>
      <div class="cart-item__info">
        <a href="product-details.html?id=${item.id}" class="cart-item__name">${item.name}</a>
        <span class="cart-item__farmer">${item.farmer}</span>
        <span class="cart-item__unit-price">$${item.price.toFixed(2)} / ${item.unit}</span>
        <div class="cart-item__qty-row">
          <div class="qty-stepper">
            <button type="button" data-dec-id="${item.id}" aria-label="Decrease quantity"><i class="fa-solid fa-minus" aria-hidden="true"></i></button>
            <input
              type="number"
              value="${item.qty}"
              min="1"
              data-qty-id="${item.id}"
              aria-label="Quantity for ${item.name}"
            />
            <button type="button" data-inc-id="${item.id}" aria-label="Increase quantity"><i class="fa-solid fa-plus" aria-hidden="true"></i></button>
          </div>
        </div>
      </div>
      <div class="cart-item__controls">
        <span class="cart-item__line-price">$${linePrice}</span>
        <button class="cart-item__remove" data-remove-id="${item.id}" aria-label="Remove ${item.name} from cart">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i> Remove
        </button>
      </div>
    </article>
  `;
}
