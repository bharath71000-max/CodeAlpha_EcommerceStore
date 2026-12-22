const API = '/api';
let token = localStorage.getItem('store_token') || '';
let me = JSON.parse(localStorage.getItem('store_user') || 'null');
let sessionId = localStorage.getItem('store_session') || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()));
localStorage.setItem('store_session', sessionId);
let isRegister = false;

const els = {
  products: document.getElementById('products'),
  cartItems: document.getElementById('cart-items'),
  cartTotal: document.getElementById('cart-total'),
  checkoutForm: document.getElementById('checkout-form'),
  orderStatus: document.getElementById('order-status'),
  ordersList: document.getElementById('orders-list'),
  authBtn: document.getElementById('auth-btn'),
  logoutBtn: document.getElementById('logout-btn'),
  meLabel: document.getElementById('me-label'),
  authModal: document.getElementById('auth-modal'),
  authForm: document.getElementById('auth-form'),
  authTitle: document.getElementById('auth-title'),
  authName: document.getElementById('auth-name'),
  toggleAuth: document.getElementById('toggle-auth')
};

function headers(json = false) {
  const h = { 'x-session-id': sessionId };
  if (json) h['Content-Type'] = 'application/json';
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

function syncAuth() {
  const loggedIn = Boolean(token && me);
  els.authBtn.classList.toggle('hidden', loggedIn);
  els.logoutBtn.classList.toggle('hidden', !loggedIn);
  els.meLabel.textContent = loggedIn ? me.name : '';
}

async function loadProducts() {
  const res = await fetch(`${API}/products`);
  const list = await res.json();
  els.products.innerHTML = list.map((p) => `
    <article class="card">
      <img src="${p.image}" alt="${p.name}" />
      <h3>${p.name}</h3>
      <p style="font-size:0.88rem;color:#475569">${p.description}</p>
      <div class="price">$${Number(p.price).toFixed(2)}</div>
      <button class="primary" onclick="addToCart(${p.id})">Add to Cart</button>
    </article>
  `).join('');
}

async function loadCart() {
  const res = await fetch(`${API}/cart`, { headers: headers() });
  const data = await res.json();
  els.cartItems.innerHTML = data.items.length
    ? data.items.map((i) => `
        <div class="cart-row">
          <span>${i.name} × ${i.quantity}</span>
          <span>$${(i.price * i.quantity).toFixed(2)} <button onclick="removeItem(${i.product_id})">×</button></span>
        </div>
      `).join('')
    : '<p style="color:#64748b">Your cart is empty.</p>';
  els.cartTotal.textContent = Number(data.total || 0).toFixed(2);
}

async function loadOrders() {
  const res = await fetch(`${API}/orders`, { headers: headers() });
  const orders = await res.json();
  els.ordersList.innerHTML = orders.length
    ? orders.map((o) => `<div class="cart-row"><span>Order #${o.id}</span><span>$${Number(o.total).toFixed(2)}</span></div>`).join('')
    : '<p style="color:#64748b;font-size:0.85rem">No orders yet.</p>';
}

window.addToCart = async (productId) => {
  await fetch(`${API}/cart`, {
    method: 'POST',
    headers: headers(true),
    body: JSON.stringify({ product_id: productId, quantity: 1 })
  });
  loadCart();
};

window.removeItem = async (productId) => {
  await fetch(`${API}/cart/${productId}`, { method: 'DELETE', headers: headers() });
  loadCart();
};

els.checkoutForm.onsubmit = async (e) => {
  e.preventDefault();
  const customer_name = document.getElementById('customer-name').value;
  const email = document.getElementById('customer-email').value;
  const res = await fetch(`${API}/orders`, {
    method: 'POST',
    headers: headers(true),
    body: JSON.stringify({ customer_name, email })
  });
  const data = await res.json();
  if (!res.ok) return alert(data.error || 'Checkout failed');
  els.orderStatus.innerHTML = `<p style="color:#16a34a;font-weight:600">Order #${data.order_id} placed ($${Number(data.total).toFixed(2)})</p>`;
  els.checkoutForm.reset();
  loadCart();
  loadOrders();
};

els.authBtn.onclick = () => els.authModal.showModal();
els.toggleAuth.onclick = () => {
  isRegister = !isRegister;
  els.authTitle.textContent = isRegister ? 'Register' : 'Login';
  els.authName.classList.toggle('hidden', !isRegister);
  els.toggleAuth.textContent = isRegister ? 'Switch to Login' : 'Switch to Register';
};

els.authForm.onsubmit = async (e) => {
  e.preventDefault();
  const payload = {
    email: document.getElementById('auth-email').value,
    password: document.getElementById('auth-password').value
  };
  if (isRegister) payload.name = els.authName.value;
  const res = await fetch(`${API}/auth/${isRegister ? 'register' : 'login'}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) return alert(data.error || 'Auth failed');
  token = data.token;
  me = data.user;
  localStorage.setItem('store_token', token);
  localStorage.setItem('store_user', JSON.stringify(me));
  syncAuth();
  els.authModal.close();
  loadCart();
  loadOrders();
};

els.logoutBtn.onclick = () => {
  token = '';
  me = null;
  localStorage.removeItem('store_token');
  localStorage.removeItem('store_user');
  syncAuth();
  loadCart();
  loadOrders();
};

syncAuth();
loadProducts();
loadCart();
loadOrders();
