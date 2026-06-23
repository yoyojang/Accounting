const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { getDb, saveDb } = require('../db/init');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { username, password, displayName } = req.body;
    if (!username || !password || !displayName) {
      return res.status(400).json({ error: '用户名、密码和显示名称不能为空' });
    }

    const db = getDb();
    const existingUsers = db.exec(`SELECT id FROM users WHERE username = '${username}'`);
    if (existingUsers.length > 0 && existingUsers[0].values.length > 0) {
      return res.status(400).json({ error: '用户名已存在' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    db.run('INSERT INTO users (username, password_hash, display_name) VALUES (?, ?, ?)', [username, passwordHash, displayName]);
    saveDb();

    const newUser = db.exec('SELECT last_insert_rowid()');
    const userId = newUser[0].values[0][0];

    const token = jwt.sign({ id: userId, username }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: userId, username, displayName } });
  } catch (err) {
    res.status(500).json({ error: '注册失败' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: '用户名和密码不能为空' });
    }

    const db = getDb();
    const users = db.exec(`SELECT * FROM users WHERE username = '${username}'`);
    if (users.length === 0 || users[0].values.length === 0) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    const user = users[0];
    const userId = user.values[0][0];
    const storedHash = user.values[0][2];
    const displayName = user.values[0][3];

    const validPassword = await bcrypt.compare(password, storedHash);
    if (!validPassword) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    const token = jwt.sign({ id: userId, username }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: userId, username, displayName } });
  } catch (err) {
    res.status(500).json({ error: '登录失败' });
  }
});

module.exports = router;
