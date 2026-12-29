const Database = require('better-sqlite3');
const db = new Database('store.db');
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    image TEXT NOT NULL,
    stock INTEGER NOT NULL DEFAULT 15
  );
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    total REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'Confirmed',
    items_json TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

const count = db.prepare('SELECT COUNT(*) as c FROM products').get().c;
if (count === 0) {
  const insert = db.prepare(
    'INSERT INTO products (name, price, description, category, image, stock) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const seedProducts = [
    ['Wireless Headphones', 2499, 'Over-ear Bluetooth 5.3 headphones with ANC and 30h battery life.', 'Electronics', '/images/headphones.svg', 18],
    ['Mechanical Keyboard', 3999, 'Hot-swappable RGB tactile switch keyboard for coding and gaming.', 'Electronics', '/images/keyboard.svg', 12],
    ['Minimalist Backpack', 1599, 'Water-resistant 20L laptop backpack with USB pass-through.', 'Accessories', '/images/backpack.svg', 25],
    ['Ceramic Coffee Mug', 399, 'Matte finish 350ml insulated stoneware mug for daily brews.', 'Home', '/images/mug.svg', 40],
    ['Smart Watch', 4999, 'AMOLED fitness tracking watch with heart-rate and SpO2 monitor.', 'Electronics', '/images/watch.svg', 9],
    ['Cotton Hoodie', 1299, 'Heavyweight 380GSM unisex pullover hoodie, pre-shrunk.', 'Apparel', '/images/hoodie.svg', 22],
    ['Desk Lamp', 1099, 'LED architect lamp with 3 color temperatures and dimmer.', 'Home', '/images/lamp.svg', 16],
    ['Leather Wallet', 899, 'Slim RFID-blocking bifold wallet with 8 card slots.', 'Accessories', '/images/wallet.svg', 30]
  ];
  const insertMany = db.transaction((items) => {
    for (const item of items) insert.run(...item);
  });
  insertMany(seedProducts);
}


// Keep existing local databases in sync with the bundled product photography.
const photoByProduct = {
  'Wireless Headphones': '/images/headphones.jpg',
  'Mechanical Keyboard': '/images/keyboard.jpg',
  'Minimalist Backpack': '/images/backpack.jpg',
  'Ceramic Coffee Mug': '/images/mug.jpg',
  'Smart Watch': '/images/watch.jpg',
  'Cotton Hoodie': '/images/hoodie.jpg',
  'Desk Lamp': '/images/lamp.jpg',
  'Leather Wallet': '/images/wallet.jpg'
};
const updatePhoto = db.prepare('UPDATE products SET image = ? WHERE name = ?');
for (const [productName, imagePath] of Object.entries(photoByProduct)) {
  updatePhoto.run(imagePath, productName);
}

module.exports = db;
