const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, 'store.db'));

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      price REAL NOT NULL,
      image TEXT NOT NULL,
      stock INTEGER NOT NULL DEFAULT 20
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_key TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      UNIQUE(session_key, product_id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_key TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      email TEXT NOT NULL,
      total REAL NOT NULL,
      items_json TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.get('SELECT COUNT(*) AS count FROM products', (err, row) => {
    if (err || row.count > 0) return;
    const stmt = db.prepare(
      'INSERT INTO products (name, description, price, image, stock) VALUES (?, ?, ?, ?, ?)'
    );
    stmt.run('Studio Headphones', 'Wireless over-ear headphones with active noise cancellation.', 129.99, '/images/headphones.jpg', 15);
    stmt.run('Mechanical Keyboard', 'Compact tactile keyboard with hot-swappable switches.', 89.00, '/images/keyboard.jpg', 25);
    stmt.run('Smart Watch', 'Fitness tracker with OLED display and 7-day battery life.', 149.50, '/images/watch.jpg', 18);
    stmt.run('USB-C Hub', '7-in-1 aluminum dock with 4K HDMI and 100W PD pass-through.', 44.99, '/images/hub.jpg', 30);
    stmt.finalize();
  });
});

module.exports = db;
