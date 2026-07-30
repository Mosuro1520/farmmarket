/* api.js — every fetch call to the mock API goes through here */

const Api = (() => {
  // ── Internal helpers ───────────────────────────────────────

  async function request(path, options = {}) {
    const url = `${API_BASE_URL}${path}`;
    try {
      const res = await fetch(url, {
        headers: { 'Content-Type': 'application/json', ...options.headers },
        ...options,
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`API ${res.status}: ${text}`);
      }
      // 204 No Content — no body to parse
      if (res.status === 204) return null;
      return res.json();
    } catch (err) {
      console.error('[Api] request failed:', url, err);
      throw err;
    }
  }

  function qs(params = {}) {
    const filtered = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
    );
    const str = new URLSearchParams(filtered).toString();
    return str ? `?${str}` : '';
  }

  // ── Products ───────────────────────────────────────────────

  function getProducts(params = {}) {
    return request(`/products${qs(params)}`);
  }

  function getProduct(id) {
    return request(`/products/${id}`);
  }

  function getProductsByCategory(categoryId) {
    return request(`/products${qs({ category: categoryId })}`);
  }

  function getProductsByIds(ids = []) {
    if (!ids.length) return Promise.resolve([]);
    const query = ids.map(id => `id=${id}`).join('&');
    return request(`/products?${query}`);
  }

  // ── Categories ─────────────────────────────────────────────

  function getCategories() {
    return request('/categories');
  }

  function getCategory(id) {
    return request(`/categories/${id}`);
  }

  // ── Users ──────────────────────────────────────────────────

  function getUser(id = 'u01') {
    return request(`/users/${id}`);
  }

  function updateUser(id = 'u01', data) {
    return request(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // ── Orders ─────────────────────────────────────────────────

  function getOrders() {
    return request('/orders?_sort=createdAt&_order=desc');
  }

  function getOrder(id) {
    return request(`/orders/${id}`);
  }

  function createOrder(orderData) {
    return request('/orders', {
      method: 'POST',
      body: JSON.stringify(orderData),
    });
  }

  function updateOrder(id, data) {
    return request(`/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  function deleteOrder(id) {
    return request(`/orders/${id}`, { method: 'DELETE' });
  }

  // ── Admin: Products CRUD ────────────────────────────────────

  function createProduct(data) {
    return request('/products', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  function updateProduct(id, data) {
    return request(`/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  function deleteProduct(id) {
    return request(`/products/${id}`, { method: 'DELETE' });
  }

  // ── Admin: Users ────────────────────────────────────────────

  function getUsers() {
    return request('/users');
  }

  // ── Public API ─────────────────────────────────────────────
  return {
    // Products
    getProducts,
    getProduct,
    getProductsByCategory,
    getProductsByIds,
    createProduct,
    updateProduct,
    deleteProduct,
    // Categories
    getCategories,
    getCategory,
    // Users
    getUser,
    getUsers,
    updateUser,
    // Orders
    getOrders,
    getOrder,
    createOrder,
    updateOrder,
    deleteOrder,
  };
})();
