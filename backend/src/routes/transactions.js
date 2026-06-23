const express = require('express');
const { getDb, saveDb } = require('../db/init');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/ledgers/:ledgerId/transactions', (req, res) => {
  try {
    const ledgerId = parseInt(req.params.ledgerId);
    const { startDate, endDate, userId } = req.query;

    const db = getDb();

    const member = db.exec(`SELECT * FROM ledger_members WHERE ledger_id = ${ledgerId} AND user_id = ${req.user.id}`);
    if (member.length === 0 || member[0].values.length === 0) {
      return res.status(403).json({ error: '无权访问此账本' });
    }

    let query = `
      SELECT t.id, t.ledger_id, t.user_id, t.type, t.amount, t.category_id, t.description, t.date, t.created_at,
             c.name as category_name, c.icon as category_icon, c.color as category_color, u.display_name as user_name
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      JOIN users u ON t.user_id = u.id
      WHERE t.ledger_id = ${ledgerId}
    `;

    if (startDate) query += ` AND t.date >= '${startDate}'`;
    if (endDate) query += ` AND t.date <= '${endDate}'`;
    if (userId) query += ` AND t.user_id = ${userId}`;

    query += ' ORDER BY t.date DESC, t.created_at DESC';

    const transactions = db.exec(query);

    if (transactions.length === 0) {
      return res.json([]);
    }

    const columns = transactions[0].columns;
    const result = transactions[0].values.map(row => {
      const obj = {};
      columns.forEach((col, i) => obj[col] = row[i]);
      return obj;
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: '获取交易记录失败' });
  }
});

router.post('/ledgers/:ledgerId/transactions', (req, res) => {
  try {
    const ledgerId = parseInt(req.params.ledgerId);
    const { type, amount, categoryId, description, date } = req.body;

    if (!type || !amount || !categoryId || !date) {
      return res.status(400).json({ error: '缺少必填字段' });
    }

    const db = getDb();

    const member = db.exec(`SELECT * FROM ledger_members WHERE ledger_id = ${ledgerId} AND user_id = ${req.user.id}`);
    if (member.length === 0 || member[0].values.length === 0) {
      return res.status(403).json({ error: '无权访问此账本' });
    }

    db.run(`
      INSERT INTO transactions (ledger_id, user_id, type, amount, category_id, description, date)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [ledgerId, req.user.id, type, amount, categoryId, description || '', date]);
    saveDb();

    const newTx = db.exec('SELECT last_insert_rowid()');
    const txId = newTx[0].values[0][0];

    const transaction = db.exec(`
      SELECT t.id, t.ledger_id, t.user_id, t.type, t.amount, t.category_id, t.description, t.date, t.created_at,
             c.name as category_name, c.icon as category_icon, c.color as category_color
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      WHERE t.id = ${txId}
    `);

    const columns = transaction[0].columns;
    const row = transaction[0].values[0];
    const result = {};
    columns.forEach((col, i) => result[col] = row[i]);

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: '添加交易记录失败' });
  }
});

router.put('/transactions/:id', (req, res) => {
  try {
    const txId = parseInt(req.params.id);
    const { type, amount, categoryId, description, date } = req.body;

    const db = getDb();

    const transaction = db.exec(`SELECT * FROM transactions WHERE id = ${txId}`);
    if (transaction.length === 0 || transaction[0].values.length === 0) {
      return res.status(404).json({ error: '交易记录不存在' });
    }

    const member = db.exec(`SELECT * FROM ledger_members WHERE ledger_id = ${transaction[0].values[0][1]} AND user_id = ${req.user.id}`);
    if (member.length === 0 || member[0].values.length === 0) {
      return res.status(403).json({ error: '无权修改此记录' });
    }

    db.run(`
      UPDATE transactions SET type = ?, amount = ?, category_id = ?, description = ?, date = ?
      WHERE id = ?
    `, [type, amount, categoryId, description || '', date, txId]);
    saveDb();

    const updated = db.exec(`
      SELECT t.id, t.ledger_id, t.user_id, t.type, t.amount, t.category_id, t.description, t.date, t.created_at,
             c.name as category_name, c.icon as category_icon, c.color as category_color
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      WHERE t.id = ${txId}
    `);

    const columns = updated[0].columns;
    const row = updated[0].values[0];
    const result = {};
    columns.forEach((col, i) => result[col] = row[i]);

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: '更新交易记录失败' });
  }
});

router.delete('/transactions/:id', (req, res) => {
  try {
    const txId = parseInt(req.params.id);

    const db = getDb();

    const transaction = db.exec(`SELECT * FROM transactions WHERE id = ${txId}`);
    if (transaction.length === 0 || transaction[0].values.length === 0) {
      return res.status(404).json({ error: '交易记录不存在' });
    }

    const member = db.exec(`SELECT * FROM ledger_members WHERE ledger_id = ${transaction[0].values[0][1]} AND user_id = ${req.user.id}`);
    if (member.length === 0 || member[0].values.length === 0) {
      return res.status(403).json({ error: '无权删除此记录' });
    }

    db.run(`DELETE FROM transactions WHERE id = ${txId}`);
    saveDb();
    res.json({ message: '删除成功' });
  } catch (err) {
    res.status(500).json({ error: '删除交易记录失败' });
  }
});

module.exports = router;
