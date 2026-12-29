const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3001;
const SECRET = process.env.JWT_SECRET || 'ecommerce-v2-secret-key';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Please log in to continue' });
  }
  try {
    req.user = jwt.verify(header.split(' ')[1], SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Session expired. Please log in again.' });
  }
}

app.post('/api/register', (req, res) => {
  const name = (req.body.name || '').trim();
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';
  if (!name || !email || password.length < 6) {
    return res.status(400).json({ error: 'Name, valid email, and password (6+ chars) required' });
  }
  try {
    const hash = bcrypt.hashSync(password, 10);
    const info = db.prepare('INSERT INTO users (name, email, password) VALUES (?, ?, ?)').run(name, email, hash);
    const user = { id: info.lastInsertRowid, name, email };
    const token = jwt.sign(user, SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user });
  } catch {
    res.status(400).json({ error: 'Email is already registered' });
  }
});

app.post('/api/login', (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!row || !bcrypt.compareSync(password, row.password)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const user = { id: row.id, name: row.name, email: row.email };
  const token = jwt.sign(user, SECRET, { expiresIn: '7d' });
  res.json({ token, user });
});

app.get('/api/products', (req, res) => {
  const q = (req.query.q || '').trim();
  const category = (req.query.category || '').trim();
  const sort = req.query.sort || '';

  let sql = 'SELECT * FROM products WHERE 1=1';
  const params = [];

  if (q) {
    sql += ' AND (name LIKE ? OR description LIKE ? OR category LIKE ?)';
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  if (category && category !== 'All') {
    sql += ' AND category = ?';
    params.push(category);
  }
  if (sort === 'price_asc') sql += ' ORDER BY price ASC';
  else if (sort === 'price_desc') sql += ' ORDER BY price DESC';
  else sql += ' ORDER BY id ASC';

  res.json(db.prepare(sql).all(...params));
});

app.get('/api/products/:id', (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(req.params.id));
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});

app.post('/api/orders', auth, (req, res) => {
  const { items } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty' });
  }

  const placeOrder = db.transaction((cartItems, userId) => {
    let total = 0;
    const verifiedItems = [];
    const getProd = db.prepare('SELECT * FROM products WHERE id = ?');
    const decStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');

    for (const item of cartItems) {
      const prod = getProd.get(Number(item.id));
      if (!prod) throw new Error('One of the products no longer exists');
      const qty = Math.max(1, Math.floor(Number(item.qty) || 1));
      if (prod.stock < qty) throw new Error(`Only ${prod.stock} left in stock for ${prod.name}`);
      decStock.run(qty, prod.id);
      total += prod.price * qty;
      verifiedItems.push({ id: prod.id, name: prod.name, price: prod.price, qty });
    }

    const info = db
      .prepare('INSERT INTO orders (user_id, total, items_json) VALUES (?, ?, ?)')
      .run(userId, total, JSON.stringify(verifiedItems));
    return { orderId: info.lastInsertRowid, total, items: verifiedItems, status: 'Confirmed' };
  });

  try {
    const result = placeOrder(items, req.user.id);
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/orders', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json(rows.map(r => ({ ...r, items: JSON.parse(r.items_json) })));
});

app.listen(PORT, () => console.log(`ShopAlpha v2 running at http://localhost:${PORT}`));
