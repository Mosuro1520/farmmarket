/* checkout.js — checkout page */

const DELIVERY_FEE = 2.50;

document.addEventListener('DOMContentLoaded', async () => {
  // Redirect to cart if empty
  const items = Cart.getItems();
  if (!items.length) {
    window.location.href = 'cart.html';
    return;
  }

  renderOrderSummary(items);
  await prefillForm();
  wireForm(items);
});

// ── Render order summary sidebar ──────────────────────────
function renderOrderSummary(items) {
  const listEl   = document.getElementById('checkout-items');
  const totalsEl = document.getElementById('checkout-totals');
  if (!listEl || !totalsEl) return;

  listEl.innerHTML = items.map(item => `
    <div class="co-item">
      <img class="co-item__img" src="${item.image}" alt="${item.name}" loading="lazy" />
      <div>
        <div class="co-item__name">${item.name}</div>
        <div class="co-item__qty">× ${item.qty} ${item.unit}</div>
      </div>
      <span class="co-item__price">$${(item.price * item.qty).toFixed(2)}</span>
    </div>
  `).join('');

  const subtotal = Cart.getTotal();
  const total    = subtotal + DELIVERY_FEE;

  totalsEl.innerHTML = `
    <div class="co-total-line">
      <span>Subtotal</span><span>$${subtotal.toFixed(2)}</span>
    </div>
    <div class="co-total-line">
      <span>Delivery</span><span>$${DELIVERY_FEE.toFixed(2)}</span>
    </div>
    <div class="co-total-line is-grand">
      <span>Total</span><span>$${total.toFixed(2)}</span>
    </div>
  `;
}

// ── Pre-fill form from logged-in user ────────────────────
async function prefillForm() {
  try {
    const session = (typeof Auth !== 'undefined') ? Auth.getSession() : null;
    const userId  = session?.id || 'u01';
    const user    = await Api.getUser(userId);
    setValue('co-name',   user.name);
    setValue('co-email',  user.email);
    setValue('co-phone',  user.phone);
    setValue('co-street', user.address?.street);
    setValue('co-city',   user.address?.city);
    setValue('co-county', user.address?.county);
    setValue('co-postal', user.address?.postalCode);
  } catch {
    // Silent — user can fill manually
  }
}

function setValue(id, val) {
  const el = document.getElementById(id);
  if (el && val) el.value = val;
}

// ── Form wire-up ──────────────────────────────────────────
function wireForm(items) {
  const form = document.getElementById('checkout-form');
  if (!form) return;

  form.addEventListener('submit', async e => {
    e.preventDefault();
    hideError();

    if (!validateForm(form)) return;

    const btn = document.getElementById('place-order-btn');
    btn.disabled = true;
    btn.textContent = 'Placing order…';

    const subtotal = Cart.getTotal();
    const total    = subtotal + DELIVERY_FEE;

    const session    = (typeof Auth !== 'undefined') ? Auth.getSession() : null;
    const customerId = session?.id || 'u01';

    const orderPayload = {
      customerId,
      customer: {
        name:    form.elements['name'].value.trim(),
        email:   form.elements['email'].value.trim(),
        phone:   form.elements['phone'].value.trim(),
      },
      address: {
        street:     form.elements['street'].value.trim(),
        city:       form.elements['city'].value.trim(),
        county:     form.elements['county'].value.trim(),
        postalCode: form.elements['postalCode'].value.trim(),
      },
      notes:    form.elements['notes'].value.trim(),
      items:    items.map(i => ({
        productId: i.id,
        name:      i.name,
        price:     i.price,
        unit:      i.unit,
        qty:       i.qty,
        lineTotal: +(i.price * i.qty).toFixed(2),
      })),
      subtotal:    +subtotal.toFixed(2),
      deliveryFee: DELIVERY_FEE,
      total:       +total.toFixed(2),
      status:      'pending',
      createdAt:   new Date().toISOString(),
    };

    try {
      const order = await Api.createOrder(orderPayload);
      Cart.clear();
      window.location.href = `success.html?orderId=${order.id}`;
    } catch (err) {
      showError('Could not place order — is the API server running? Try: npm run api');
      btn.disabled = false;
      btn.textContent = 'Place Order →';
    }
  });
}

// ── Validation ────────────────────────────────────────────
function validateForm(form) {
  const required = ['name', 'email', 'phone', 'street', 'city'];
  let valid = true;

  // Clear previous errors
  form.querySelectorAll('.form-control').forEach(el => el.classList.remove('is-error'));

  required.forEach(name => {
    const el = form.elements[name];
    if (!el || !el.value.trim()) {
      el?.classList.add('is-error');
      valid = false;
    }
  });

  // Email format
  const emailEl = form.elements['email'];
  if (emailEl?.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailEl.value)) {
    emailEl.classList.add('is-error');
    valid = false;
  }

  if (!valid) {
    showError('Please fill in all required fields correctly.');
  }

  return valid;
}

function showError(msg) {
  const el  = document.getElementById('checkout-error');
  const msg_ = document.getElementById('checkout-error-msg');
  if (el && msg_) {
    msg_.textContent = msg;
    el.style.display = 'flex';
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function hideError() {
  const el = document.getElementById('checkout-error');
  if (el) el.style.display = 'none';
}
