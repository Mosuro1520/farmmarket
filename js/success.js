/* success.js — post-checkout confirmation page */

document.addEventListener('DOMContentLoaded', async () => {
  const params  = new URLSearchParams(window.location.search);
  const orderId = params.get('orderId');

  if (!orderId) {
    // No order ID — redirect to orders
    window.location.href = 'orders.html';
    return;
  }

  renderOrderId(orderId);
  await loadOrderDetails(orderId);
});

// ── Render order ID block ─────────────────────────────────
function renderOrderId(id) {
  const el = document.getElementById('success-order-id');
  if (!el) return;
  el.innerHTML = `
    <div class="label">Order Reference</div>
    <div class="value">#${id}</div>
  `;
}

// ── Load and render receipt ───────────────────────────────
async function loadOrderDetails(id) {
  const receiptEl = document.getElementById('success-receipt');
  if (!receiptEl) return;

  try {
    const order = await Api.getOrder(id);
    renderReceipt(order, receiptEl);
  } catch {
    // If API is down we can still show a minimal confirmation
    receiptEl.innerHTML = `
      <p class="receipt-header">Receipt</p>
      <p style="font-size:var(--text-sm);color:var(--color-text-muted);text-align:center;padding:var(--space-4) 0;">
        Details will appear once the API is available.
      </p>
    `;
  }
}

// ── Render receipt ────────────────────────────────────────
function renderReceipt(order, container) {
  const items = order.items || [];

  const itemsHTML = items.map(item => `
    <div class="receipt-item">
      <span class="receipt-item-name">${item.name} × ${item.qty}</span>
      <span class="receipt-item-price">$${Number(item.lineTotal).toFixed(2)}</span>
    </div>
  `).join('');

  container.innerHTML = `
    <div class="receipt-header">Receipt — ${formatDate(order.createdAt)}</div>
    ${itemsHTML}
    <hr class="receipt-rule" />
    <div class="receipt-item" style="color:var(--color-text-muted);">
      <span>Delivery</span>
      <span class="font-mono">$${Number(order.deliveryFee).toFixed(2)}</span>
    </div>
    <div class="receipt-total-row">
      <span>Total Paid</span>
      <span>$${Number(order.total).toFixed(2)}</span>
    </div>
  `;
}
