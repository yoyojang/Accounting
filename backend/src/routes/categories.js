const express = require('express');
const { getDb } = require('../db/init');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/', (req, res) => {
  try {
    const db = getDb();
    const categories = db.exec('SELECT * FROM categories ORDER BY type, id');

    if (categories.length === 0) {
      return res.json([]);
    }

    const columns = categories[0].columns;
    const result = categories[0].values.map(row => {
      const obj = {};
      columns.forEach((col, i) => obj[col] = row[i]);
      return obj;
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: '获取分类列表失败' });
  }
});

module.exports = router;
