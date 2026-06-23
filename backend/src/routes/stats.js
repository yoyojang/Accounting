const express = require('express');
const { getDb } = require('../db/init');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/ledgers/:ledgerId/stats', (req, res) => {
  try {
    const ledgerId = parseInt(req.params.ledgerId);
    const { startDate, endDate, userId } = req.query;

    const db = getDb();

    const member = db.exec(`SELECT * FROM ledger_members WHERE ledger_id = ${ledgerId} AND user_id = ${req.user.id}`);
    if (member.length === 0 || member[0].values.length === 0) {
      return res.status(403).json({ error: '无权访问此账本' });
    }

    let whereClause = `WHERE t.ledger_id = ${ledgerId}`;
    if (startDate) whereClause += ` AND t.date >= '${startDate}'`;
    if (endDate) whereClause += ` AND t.date <= '${endDate}'`;
    if (userId) whereClause += ` AND t.user_id = ${userId}`;

    const overviewResult = db.exec(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as total_expense,
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) - COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as balance
      FROM transactions t
      ${whereClause}
    `);

    const overview = overviewResult.length > 0 && overviewResult[0].values.length > 0 ? {
      total_income: overviewResult[0].values[0][0] || 0,
      total_expense: overviewResult[0].values[0][1] || 0,
      balance: overviewResult[0].values[0][2] || 0
    } : { total_income: 0, total_expense: 0, balance: 0 };

    const byCategoryResult = db.exec(`
      SELECT c.id, c.name, c.icon, c.color, c.type, COALESCE(SUM(t.amount), 0) as total
      FROM categories c
      LEFT JOIN transactions t ON c.id = t.category_id AND t.ledger_id = ${ledgerId}
      ${whereClause.replace('WHERE', 'AND')}
      GROUP BY c.id
      HAVING total > 0
      ORDER BY total DESC
    `);

    const byCategory = byCategoryResult.length > 0 ? byCategoryResult[0].values.map(row => ({
      id: row[0], name: row[1], icon: row[2], color: row[3], type: row[4], total: row[5]
    })) : [];

    const byMonthResult = db.exec(`
      SELECT strftime('%Y-%m', t.date) as month,
        COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END), 0) as income,
        COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0) as expense
      FROM transactions t
      ${whereClause}
      GROUP BY strftime('%Y-%m', t.date)
      ORDER BY month DESC
      LIMIT 12
    `);

    const byMonth = byMonthResult.length > 0 ? byMonthResult[0].values.map(row => ({
      month: row[0], income: row[1], expense: row[2]
    })) : [];

    const byMemberResult = db.exec(`
      SELECT u.id, u.display_name,
        COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END), 0) as income,
        COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0) as expense
      FROM ledger_members lm
      JOIN users u ON lm.user_id = u.id
      LEFT JOIN transactions t ON t.user_id = u.id AND t.ledger_id = ${ledgerId}
      ${whereClause.replace('WHERE', 'AND')}
      WHERE lm.ledger_id = ${ledgerId}
      GROUP BY u.id
    `);

    const byMember = byMemberResult.length > 0 ? byMemberResult[0].values.map(row => ({
      id: row[0], display_name: row[1], income: row[2], expense: row[3]
    })) : [];

    res.json({ overview, byCategory, byMonth, byMember });
  } catch (err) {
    res.status(500).json({ error: '获取统计数据失败' });
  }
});

module.exports = router;
