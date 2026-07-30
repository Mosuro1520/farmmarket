/* storage.js — Cart and Favorites localStorage logic */

// ── Cart ───────────────────────────────────────────────────
const Cart = (() => {
  const KEY = 'fpm_cart';

  function _read() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || [];
    } catch {
      return [];
    }
  }

  function _write(items) {
    localStorage.setItem(KEY, JSON.stringify(items));
    document.dispatchEvent(new CustomEvent('cart:changed', { detail: { items } }));
  }

  /** Return all cart items: [{ id, name, price, unit, image, farmer, qty }] */
  function getItems() {
    return _read();
  }

  /** Return total quantity of all items */
  function getCount() {
    return _read().reduce((sum, item) => sum + item.qty, 0);
  }

  /** Return grand total price */
  function getTotal() {
    return _read().reduce((sum, item) => sum + item.price * item.qty, 0);
  }

  /** Add a product to the cart (or increment qty if already present) */
  function addItem(product, qty = 1) {
    const items = _read();
    const existing = items.find(i => i.id === product.id);
    if (existing) {
      existing.qty += qty;
    } else {
      items.push({
        id:      product.id,
        name:    product.name,
        price:   product.price,
        unit:    product.unit,
        image:   product.image,
        farmer:  product.farmer,
        category: product.category,
        qty,
      });
    }
    _write(items);
  }

  /** Remove an item completely */
  function removeItem(productId) {
    _write(_read().filter(i => i.id !== productId));
  }

  /** Set an item's qty directly (removes if qty ≤ 0) */
  function setQty(productId, qty) {
    if (qty <= 0) {
      removeItem(productId);
      return;
    }
    const items = _read();
    const item = items.find(i => i.id === productId);
    if (item) {
      item.qty = qty;
      _write(items);
    }
  }

  /** Empty the cart */
  function clear() {
    _write([]);
  }

  /** Check if a product is in the cart */
  function has(productId) {
    return _read().some(i => i.id === productId);
  }

  return { getItems, getCount, getTotal, addItem, removeItem, setQty, clear, has };
})();


// ── Favorites ──────────────────────────────────────────────
const Favorites = (() => {
  const KEY = 'fpm_favorites';

  function _read() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || [];
    } catch {
      return [];
    }
  }

  function _write(ids) {
    localStorage.setItem(KEY, JSON.stringify(ids));
    document.dispatchEvent(new CustomEvent('favorites:changed', { detail: { ids } }));
  }

  /** Return array of favorited product IDs */
  function getIds() {
    return _read();
  }

  /** Return count of favorites */
  function getCount() {
    return _read().length;
  }

  /** Toggle a product in/out of favorites, returns new state (true = added) */
  function toggle(productId) {
    const ids = _read();
    const idx = ids.indexOf(productId);
    if (idx === -1) {
      ids.push(productId);
      _write(ids);
      return true;
    } else {
      ids.splice(idx, 1);
      _write(ids);
      return false;
    }
  }

  /** Add a product id */
  function add(productId) {
    const ids = _read();
    if (!ids.includes(productId)) {
      ids.push(productId);
      _write(ids);
    }
  }

  /** Remove a product id */
  function remove(productId) {
    _write(_read().filter(id => id !== productId));
  }

  /** Check if a product is favourited */
  function has(productId) {
    return _read().includes(productId);
  }

  return { getIds, getCount, toggle, add, remove, has };
})();
