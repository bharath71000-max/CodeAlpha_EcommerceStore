require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-store-secret-change-in-prod';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function getSessionKey(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    try {
      const user = jwt.verify(auth.slice(7), JWT_SECRET);
      return `user:${user.id}`;
    } catch {}
  }
  const guest = (req.headers['x-session-id'] || '').toString().trim();
  return guest ? `guest:${guest}` : 'guest:default';
}

app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'All fields required' });
  const hash = bcrypt.hashSync(password, 10);
  db.run(
    'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
    [name.trim(), email.trim().toLowerCase(), hash],
    function (err) {
      if (err) return res.status(409).json({ error: 'Email already exists' });
      const user = { id: this.lastID, name: name.trim(), email: email.trim().toLowerCase() };
      res.status(201).json({ token: jwt.sign(user, JWT_SECRET, { expiresIn: '7d' }), user });
    }
  );
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  db.get('SELECT * FROM users WHERE email = ?', [email?.trim().toLowerCase()], (err, user) => {
    if (err || !user || !bcrypt.compareSync(password || '', user.password_hash)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const payload = { id: user.id, name: user.name, email: user.email };
    res.json({ token: jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' }), user: payload });
  });
});

app.get('/api/products', (req, res) => {
  db.all('SELECT * FROM products ORDER BY id ASC', (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json(rows);
  });
});

app.get('/api/cart', (req, res) => {
  const key = getSessionKey(req);
  db.all(
    `SELECT c.id, c.product_id, c.quantity, p.name, p.price, p.image
     FROM cart_items c JOIN products p ON p.id = c.product_id
     WHERE c.session_key = ?`,
    [key],
    (err, rows) => {
      if (err) return res.status(500).json({ error: 'Database error' });
      const total = rows.reduce((sum, item) => sum + item.price * item.quantity, 0);
      res.json({ items: rows, total: Number(total.toFixed(2)) });
    }
  );
});

app.post('/api/cart', (req, res) => {
  const key = getSessionKey(req);
  const productId = Number(req.body.product_id);
  const qty = Math.max(1, Number(req.body.quantity || 1));

  db.get('SELECT id FROM products WHERE id = ?', [productId], (err, prod) => {
    if (err || !prod) return res.status(404).json({ error: 'Product not found' });
    db.run(
      `INSERT INTO cart_items (session_key, product_id, quantity)
       VALUES (?, ?, ?)
       ON CONFLICT(session_key, product_id) DO UPDATE SET quantity = quantity + excluded.quantity`,
      [key, productId, qty],
      function (cErr) {
        if (cErr) return res.status(500).json({ error: 'Failed to update cart' });
        res.status(201).json({ ok: true });
      }
    );
  });
});

app.delete('/api/cart/:productId', (req, res) => {
  const key = getSessionKey(req);
  db.run(
    'DELETE FROM cart_items WHERE session_key = ? AND product_id = ?',
    [key, Number(req.params.productId)],
    (err) => {
      if (err) return res.status(500).json({ error: 'Delete failed' });
      res.json({ ok: true });
    }
  );
});

app.post('/api/orders', (req, res) => {
  const key = getSessionKey(req);
  const customerName = (req.body.customer_name || '').trim();
  const email = (req.body.email || '').trim().toLowerCase();
  if (!customerName || !email) return res.status(400).json({ error: 'Name and email required' });

  db.all(
    `SELECT c.product_id, c.quantity, p.name, p.price
     FROM cart_items c JOIN products p ON p.id = c.product_id
     WHERE c.session_key = ?`,
    [key],
    (err, items) => {
      if (err || !items.length) return res.status(400).json({ error: 'Cart is empty' });
      const total = Number(items.reduce((s, i) => s + i.price * i.quantity, 0).toFixed(2));
      db.run(
        'INSERT INTO orders (session_key, customer_name, email, total, items_json) VALUES (?, ?, ?, ?, ?)',
        [key, customerName, email, total, JSON.stringify(items)],
        function (oErr) {
          if (oErr) return res.status(500).json({ error: 'Order failed' });
          db.run('DELETE FROM cart_items WHERE session_key = ?', [key]);
          res.status(201).json({ order_id: this.lastID, total });
        }
      );
    }
  );
});

app.get('/api/orders', (req, res) => {
  const key = getSessionKey(req);
  db.all('SELECT id, customer_name, email, total, created_at FROM orders WHERE session_key = ? ORDER BY id DESC', [key], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json(rows);
  });
});

app.listen(PORT, () => {
  console.log(`CodeAlpha_EcommerceStore running at http://localhost:${PORT}`);
});
