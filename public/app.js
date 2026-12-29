let token = localStorage.getItem('ec_token');
let user = JSON.parse(localStorage.getItem('ec_user') || 'null');
let cart = JSON.parse(localStorage.getItem('ec_cart') || '[]');
let activeCategory = 'All';
let isRegister = false;

function esc(str = '') {
  return String(str).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.add('hidden'), 2600);
}

function updateUI() {
  document.getElementById('cartCount').textContent = cart.reduce((sum, i) => sum + i.qty, 0);
  document.getElementById('userLabel').textContent = user ? user.name : '';
  document.getElementById('authBtn').textContent = user ? 'Logout' : 'Login';
}

async function loadProducts() {
  const q = document.getElementById('searchInput').value.trim();
  const sort = document.getElementById('sortSelect').value;
  const params = new URLSearchParams({ q, category: activeCategory, sort });
  const res = await fetch(`/api/products?${params}`);
  const products = await res.json();
  const grid = document.getElementById('productGrid');
  if (products.length === 0) {
    grid.innerHTML = '<p style="color:#64748b;">No matching products found.</p>';
    return;
  }
  grid.innerHTML = products.map(p => `
    <article class="card">
      <img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" />
      <div class="card-body">
        <div>
          <span class="badge">${esc(p.category)}</span>
          <h3>${esc(p.name)}</h3>
          <div class="meta">${p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}</div>
          <div class="price">₹${Number(p.price).toLocaleString('en-IN')}</div>
        </div>
        <div style="display:flex; gap:0.5rem;">
          <button onclick="viewProduct(${p.id})" style="flex:1">Details</button>
          <button class="primary" ${p.stock <= 0 ? 'disabled' : ''} onclick="addToCart(${p.id})" style="flex:1">Add to Cart</button>
        </div>
      </div>
    </article>
  `).join('');
}

async function viewProduct(id) {
  const res = await fetch(`/api/products/${id}`);
  const p = await res.json();
  document.getElementById('productDetail').innerHTML = `
    <img src="${esc(p.image)}" alt="${esc(p.name)}" style="width:100%; max-height:320px; object-fit:contain; background:#f1f5f9; border-radius:8px; margin-bottom:0.75rem;" />
    <span class="badge">${esc(p.category)}</span>
    <h2 style="margin:0.2rem 0;">${esc(p.name)}</h2>
    <p style="color:#475569;">${esc(p.description)}</p>
    <p class="price">₹${Number(p.price).toLocaleString('en-IN')} <span class="meta">(${p.stock} available)</span></p>
    <button class="primary" style="width:100%;" ${p.stock <= 0 ? 'disabled' : ''} onclick="addToCart(${p.id}); closeModal('productModal');">Add to Cart</button>
  `;
  openModal('productModal');
}

async function addToCart(id) {
  const res = await fetch(`/api/products/${id}`);
  const p = await res.json();
  if (!res.ok || p.stock <= 0) return showToast('Product is out of stock');
  const existing = cart.find(i => i.id === p.id);
  if (existing) {
    if (existing.qty >= p.stock) return showToast(`Max stock (${p.stock}) reached`);
    existing.qty += 1;
  } else {
    cart.push({ id: p.id, name: p.name, price: p.price, qty: 1 });
  }
  localStorage.setItem('ec_cart', JSON.stringify(cart));
  updateUI();
  showToast(`Added ${p.name} to cart`);
}

function renderCart() {
  const container = document.getElementById('cartItems');
  if (cart.length === 0) {
    container.innerHTML = '<p style="color:#64748b;">Your cart is empty.</p>';
    document.getElementById('cartTotal').textContent = '0';
    return;
  }
  let total = 0;
  container.innerHTML = cart.map((item, idx) => {
    total += item.price * item.qty;
    return `
      <div class="cart-row">
        <div><strong>${esc(item.name)}</strong><br/><small>₹${item.price} each</small></div>
        <div style="display:flex; align-items:center; gap:0.4rem;">
          <button onclick="changeQty(${idx}, -1)">-</button>
          <span>${item.qty}</span>
          <button onclick="changeQty(${idx}, 1)">+</button>
        </div>
      </div>
    `;
  }).join('');
  document.getElementById('cartTotal').textContent = total.toLocaleString('en-IN');
}

function changeQty(idx, delta) {
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  localStorage.setItem('ec_cart', JSON.stringify(cart));
  renderCart();
  updateUI();
}

function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

document.querySelectorAll('.chip').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    activeCategory = btn.dataset.cat;
    loadProducts();
  });
});

document.getElementById('searchInput').addEventListener('input', loadProducts);
document.getElementById('sortSelect').addEventListener('change', loadProducts);
document.getElementById('homeBtn').addEventListener('click', () => {
  activeCategory = 'All';
  document.getElementById('searchInput').value = '';
  document.getElementById('sortSelect').value = '';
  document.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c.dataset.cat === 'All'));
  loadProducts();
});
document.getElementById('cartBtn').addEventListener('click', () => { renderCart(); openModal('cartModal'); });
document.getElementById('authBtn').addEventListener('click', () => {
  if (user) {
    token = null; user = null;
    localStorage.removeItem('ec_token'); localStorage.removeItem('ec_user');
    updateUI();
    showToast('Logged out');
  } else openModal('authModal');
});

document.getElementById('toggleAuth').addEventListener('click', () => {
  isRegister = !isRegister;
  document.getElementById('authTitle').textContent = isRegister ? 'Create Account' : 'Login';
  document.getElementById('authName').classList.toggle('hidden', !isRegister);
  document.getElementById('toggleAuth').textContent = isRegister ? 'Already have an account? Login' : 'Need an account? Register';
});

document.getElementById('authSubmitBtn').addEventListener('click', async () => {
  const name = document.getElementById('authName').value.trim();
  const email = document.getElementById('authEmail').value.trim();
  const password = document.getElementById('authPassword').value;
  const endpoint = isRegister ? '/api/register' : '/api/login';
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(isRegister ? { name, email, password } : { email, password })
  });
  const data = await res.json();
  if (!res.ok) return showToast(data.error || 'Authentication failed');
  token = data.token; user = data.user;
  localStorage.setItem('ec_token', token);
  localStorage.setItem('ec_user', JSON.stringify(user));
  updateUI();
  closeModal('authModal');
  showToast(`Welcome, ${user.name}!`);
});

document.getElementById('checkoutBtn').addEventListener('click', async () => {
  if (!token) { closeModal('cartModal'); return openModal('authModal'); }
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ items: cart })
  });
  const data = await res.json();
  if (!res.ok) return showToast(data.error);
  showToast(`Order #${data.orderId} confirmed!`);
  cart = [];
  localStorage.setItem('ec_cart', '[]');
  renderCart();
  updateUI();
  loadProducts();
  closeModal('cartModal');
});

document.getElementById('ordersBtn').addEventListener('click', async () => {
  if (!token) return openModal('authModal');
  const res = await fetch('/api/orders', { headers: { Authorization: `Bearer ${token}` } });
  const orders = await res.json();
  document.getElementById('ordersList').innerHTML = orders.length
    ? orders.map(o => `
        <div class="order-card">
          <div style="display:flex; justify-content:space-between;">
            <strong>Order #${o.id}</strong>
            <span class="badge">${esc(o.status)}</span>
          </div>
          <small style="color:#64748b;">${esc(o.created_at)} • Total: ₹${Number(o.total).toLocaleString('en-IN')}</small>
          <ul>${o.items.map(i => `<li>${esc(i.name)} × ${i.qty} (₹${i.price})</li>`).join('')}</ul>
        </div>
      `).join('')
    : '<p style="color:#64748b;">No orders placed yet.</p>';
  openModal('ordersModal');
});

updateUI();
loadProducts();
