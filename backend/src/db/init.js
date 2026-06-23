const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');

const dbPath = path.join(__dirname, '../../../data/accounting.db');

let db;

async function initDb() {
  const SQL = await initSqlJs();

  if (!fs.existsSync(path.dirname(dbPath))) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS ledgers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      created_by INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS ledger_members (
      ledger_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      role TEXT NOT NULL DEFAULT 'member',
      PRIMARY KEY (ledger_id, user_id),
      FOREIGN KEY (ledger_id) REFERENCES ledgers(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      icon TEXT,
      color TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ledger_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      category_id INTEGER NOT NULL,
      description TEXT,
      date DATE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (ledger_id) REFERENCES ledgers(id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    )
  `);

  const existingCategories = db.exec('SELECT COUNT(*) as count FROM categories');
  if (existingCategories.length === 0 || existingCategories[0].values[0][0] === 0) {
    const expenseCategories = [
      ['餐饮', 'expense', '🍜', '#FF6B6B'],
      ['交通', 'expense', '🚗', '#4ECDC4'],
      ['购物', 'expense', '🛒', '#45B7D1'],
      ['医疗', 'expense', '💊', '#96CEB4'],
      ['教育', 'expense', '📚', '#FFEAA7'],
      ['娱乐', 'expense', '🎮', '#DDA0DD'],
      ['居住', 'expense', '🏠', '#98D8C8'],
      ['水电通讯', 'expense', '📱', '#F7DC6F'],
      ['其他', 'expense', '📦', '#BDC3C7']
    ];
    const incomeCategories = [
      ['工资', 'income', '💰', '#27AE60'],
      ['奖金', 'income', '🎁', '#2ECC71'],
      ['理财', 'income', '📈', '#3498DB'],
      ['兼职', 'income', '💼', '#9B59B6'],
      ['回收', 'income', '♻️', '#1ABC9C'],
      ['其他', 'income', '📦', '#95A5A6']
    ];
    [...expenseCategories, ...incomeCategories].forEach(cat => {
      db.run('INSERT INTO categories (name, type, icon, color) VALUES (?, ?, ?, ?)', cat);
    });
  }

  saveDb();
  return db;
}

function saveDb() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  }
}

function getDb() {
  return db;
}

module.exports = { initDb, getDb, saveDb };
