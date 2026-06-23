const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDb } = require('./db/init');

const authRoutes = require('./routes/auth');
const ledgerRoutes = require('./routes/ledgers');
const categoryRoutes = require('./routes/categories');
const transactionRoutes = require('./routes/transactions');
const statsRoutes = require('./routes/stats');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/ledgers', ledgerRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api', transactionRoutes);
app.use('/api', statsRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

async function start() {
  await initDb();
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

start();
