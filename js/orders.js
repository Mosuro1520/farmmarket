/* orders.js — order history page */

document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('orders-list');
  if (!container) return;

  try {
    const orders = await Api.getOrders();

    if (!orders.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">📦</div>
          <h2 class="empty-state__title">No orders yet</h2>
          <p class="empty-state__text">Once you place an order it will appear here.</p>
          <a href="products.html" class="btn btn-primary">Start Shopping</a>
        </div>`;
      return;
    }

    container.innerHTML = orders.map(order => orderRowHTML(order)).join('');

  } catch (err) {
    container.innerHTML = `
      <div class="alert alert-warning">
        <span>⚠️</span>
        <span>Could not load orders. Make sure the API is running: <code>npm run api</code></span>
      </div>`;
  }
});

function orderRowHTML(order) {
  const itemSummary = order.items
    ?.map(i => `${i.name} ×${i.qty}`)
    .join(', ') ?? '—';

  const statusClass = (order.status || 'pending').toLowerCase();

  return `
    <a href="order-details.html?id=${order.id}" class="order-row" aria-label="Order ${order.id}">
      <div class="order-row__main">
        <div class="order-row__id">Order #${order.id}</div>
        <div class="order-row__date">${formatDate(order.createdAt)}</div>
        <div class="order-row__items">${itemSummary}</div>
      </div>
      <div class="order-row__status">
        <span class="status-badge ${statusClass}">${order.status || 'pending'}</span>
      </div>
      <div class="order-row__total">$${Number(order.total).toFixed(2)}</div>
    </a>
  `;
}
