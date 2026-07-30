/* order-details.js — single order view */

document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(window.location.search);
  const id     = params.get('id');

  if (!id) {
    showError('No order ID specified. <a href="orders.html">Back to orders</a>');
    return;
  }

  try {
    const order = await Api.getOrder(id);
    renderOrder(order);
    renderRawJson(order);
  } catch (err) {
    showError('Order not found, or the API server is not running.');
  }
});

// ── Render order ──────────────────────────────────────────
function renderOrder(order) {
  document.title = `Order #${order.id} — FarmMarket`;

  const breadcrumb = document.getElementById('od-breadcrumb');
  const title      = document.getElementById('od-title');
  if (breadcrumb) breadcrumb.textContent = `#${order.id}`;
  if (title)      title.textContent      = `Order #${order.id}`;

  const main = document.getElementById('od-main');
  if (!main) return;

  const statusClass = (order.status || 'pending').toLowerCase();

  const itemsHTML = (order.items || []).map(item => `
    <tr>
      <td>
        <div style="display:flex;align-items:center;gap:var(--space-3);">
          <div class="od-item-name">${item.name}</div>
        </div>
        <div class="od-item-unit">${item.unit}</div>
      </td>
      <td class="od-price-col">$${Number(item.price).toFixed(2)}</td>
      <td style="font-family:var(--font-mono);text-align:center;">${item.qty}</td>
      <td class="od-price-col">$${Number(item.lineTotal).toFixed(2)}</td>
    </tr>
  `).join('');

  main.innerHTML = `
    <!-- Status + date -->
    <div class="od-card">
      <div class="od-header-row">
        <div>
          <div class="od-id">Order #${order.id}</div>
          <div class="od-date">Placed on ${formatDate(order.createdAt)}</div>
        </div>
        <span class="status-badge ${statusClass}">${order.status || 'pending'}</span>
      </div>
    </div>

    <!-- Items -->
    <div class="od-card">
      <h2 class="od-card-title">Items Ordered</h2>
      <table class="od-items-table" aria-label="Ordered items">
        <thead>
          <tr>
            <th>Product</th>
            <th>Unit Price</th>
            <th>Qty</th>
            <th style="text-align:right;">Total</th>
          </tr>
        </thead>
        <tbody>${itemsHTML}</tbody>
      </table>
      <hr class="receipt-rule" />
      <dl class="od-totals">
        <div class="od-total-line">
          <span>Subtotal</span>
          <span>$${Number(order.subtotal).toFixed(2)}</span>
        </div>
        <div class="od-total-line">
          <span>Delivery</span>
          <span>$${Number(order.deliveryFee).toFixed(2)}</span>
        </div>
        <div class="od-total-line is-grand">
          <span>Total</span>
          <span>$${Number(order.total).toFixed(2)}</span>
        </div>
      </dl>
    </div>

    <!-- Delivery address -->
    <div class="od-card">
      <h2 class="od-card-title">Delivery Details</h2>
      <p class="od-address">
        <strong>${order.customer?.name || '—'}</strong><br />
        ${order.customer?.email || ''}<br />
        ${order.customer?.phone || ''}<br /><br />
        ${order.address?.street || ''}<br />
        ${order.address?.city || ''}${order.address?.county ? ', ' + order.address.county : ''}<br />
        ${order.address?.postalCode || ''}
      </p>
      ${order.notes ? `<p style="margin-top:var(--space-4);font-size:var(--text-sm);color:var(--color-text-muted);">
        <strong>Notes:</strong> ${order.notes}
      </p>` : ''}
    </div>

    <a href="orders.html" class="btn btn-ghost" style="margin-top:var(--space-4);">← Back to Orders</a>
  `;
}

// ── Raw JSON panel ────────────────────────────────────────
function renderRawJson(order) {
  const pre = document.getElementById('od-raw-json');
  if (pre) {
    pre.innerHTML = `<code>${escapeHtml(JSON.stringify(order, null, 2))}</code>`;
  }

  document.getElementById('copy-json-btn')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(order, null, 2));
      showToast('JSON copied to clipboard', 'success');
    } catch {
      showToast('Copy failed — try manually selecting the text', 'error');
    }
  });
}

// ── Helpers ───────────────────────────────────────────────
function showError(msg) {
  const main = document.getElementById('od-main');
  if (main) {
    main.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon">📦</div>
        <h2 class="empty-state__title">Order not found</h2>
        <p class="empty-state__text">${msg}</p>
      </div>`;
  }
  const raw = document.getElementById('od-raw-json');
  if (raw) raw.innerHTML = '<code>null</code>';
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
