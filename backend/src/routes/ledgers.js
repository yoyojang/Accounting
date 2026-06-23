const express = require('express');
const { getDb, saveDb } = require('../db/init');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/', (req, res) => {
  try {
    const db = getDb();
    const ledgers = db.exec(`
      SELECT l.id, l.name, l.created_by, l.created_at, lm.role,
             (SELECT COUNT(*) FROM ledger_members WHERE ledger_id = l.id) as member_count
      FROM ledgers l
      JOIN ledger_members lm ON l.id = lm.ledger_id
      WHERE lm.user_id = ${req.user.id}
      ORDER BY l.created_at DESC
    `);

    if (ledgers.length === 0) {
      return res.json([]);
    }

    const columns = ledgers[0].columns;
    const result = ledgers[0].values.map(row => {
      const obj = {};
      columns.forEach((col, i) => obj[col] = row[i]);
      return obj;
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: '获取账本列表失败' });
  }
});

router.post('/', (req, res) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ error: '账本名称不能为空' });
    }

    const db = getDb();
    db.run('INSERT INTO ledgers (name, created_by) VALUES (?, ?)', [name, req.user.id]);
    saveDb();

    const newLedger = db.exec('SELECT last_insert_rowid()');
    const ledgerId = newLedger[0].values[0][0];

    db.run('INSERT INTO ledger_members (ledger_id, user_id, role) VALUES (?, ?, ?)', [ledgerId, req.user.id, 'owner']);
    saveDb();

    res.json({ id: ledgerId, name, created_by: req.user.id, role: 'owner' });
  } catch (err) {
    res.status(500).json({ error: '创建账本失败' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const db = getDb();
    const ledgerId = parseInt(req.params.id);

    const ledgers = db.exec(`
      SELECT l.id, l.name, l.created_by, l.created_at, lm.role
      FROM ledgers l
      JOIN ledger_members lm ON l.id = lm.ledger_id
      WHERE l.id = ${ledgerId} AND lm.user_id = ${req.user.id}
    `);

    if (ledgers.length === 0 || ledgers[0].values.length === 0) {
      return res.status(404).json({ error: '账本不存在或无权访问' });
    }

    const ledgerCols = ledgers[0].columns;
    const ledgerRow = ledgers[0].values[0];
    const ledger = {};
    ledgerCols.forEach((col, i) => ledger[col] = ledgerRow[i]);

    const members = db.exec(`
      SELECT u.id, u.username, u.display_name, lm.role
      FROM ledger_members lm
      JOIN users u ON lm.user_id = u.id
      WHERE lm.ledger_id = ${ledgerId}
    `);

    if (members.length > 0) {
      const memberCols = members[0].columns;
      ledger.members = members[0].values.map(row => {
        const obj = {};
        memberCols.forEach((col, i) => obj[col] = row[i]);
        return obj;
      });
    } else {
      ledger.members = [];
    }

    res.json(ledger);
  } catch (err) {
    res.status(500).json({ error: '获取账本详情失败' });
  }
});

router.post('/:id/invite', (req, res) => {
  try {
    const { username } = req.body;
    const ledgerId = parseInt(req.params.id);

    const db = getDb();

    const ledger = db.exec(`
      SELECT l.id
      FROM ledgers l
      JOIN ledger_members lm ON l.id = lm.ledger_id
      WHERE l.id = ${ledgerId} AND lm.user_id = ${req.user.id} AND lm.role = 'owner'
    `);

    if (ledger.length === 0 || ledger[0].values.length === 0) {
      return res.status(403).json({ error: '只有账本所有者才能邀请成员' });
    }

    const users = db.exec(`SELECT id FROM users WHERE username = '${username}'`);
    if (users.length === 0 || users[0].values.length === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }
    const userId = users[0].values[0][0];

    const existing = db.exec(`SELECT * FROM ledger_members WHERE ledger_id = ${ledgerId} AND user_id = ${userId}`);
    if (existing.length > 0 && existing[0].values.length > 0) {
      return res.status(400).json({ error: '该用户已是账本成员' });
    }

    db.run('INSERT INTO ledger_members (ledger_id, user_id, role) VALUES (?, ?, ?)', [ledgerId, userId, 'member']);
    saveDb();
    res.json({ message: '邀请成功' });
  } catch (err) {
    res.status(500).json({ error: '邀请成员失败' });
  }
});

module.exports = router;
