import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Transaction, Category, Stats } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import './Ledger.css';

export function LedgerPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const ledgerId = parseInt(id || '0');

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [tab, setTab] = useState<'records' | 'stats'>('records');

  const [form, setForm] = useState({
    type: 'expense' as 'income' | 'expense',
    amount: '',
    categoryId: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    loadData();
  }, [ledgerId]);

  const loadData = async () => {
    try {
      const [txs, cats, st] = await Promise.all([
        api.transactions.list(ledgerId),
        api.categories.list(),
        api.stats.get(ledgerId),
      ]);
      setTransactions(txs);
      setCategories(cats);
      setStats(st);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.transactions.create(ledgerId, {
        type: form.type,
        amount: parseFloat(form.amount),
        categoryId: parseInt(form.categoryId),
        description: form.description,
        date: form.date,
      });
      setForm({ type: 'expense', amount: '', categoryId: '', description: '', date: new Date().toISOString().split('T')[0] });
      setShowAdd(false);
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDelete = async (txId: number) => {
    if (!confirm('确定删除这条记录？')) return;
    try {
      await api.transactions.delete(txId);
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const filteredCategories = categories.filter(c => c.type === form.type);

  const expenseData = stats?.byCategory.filter(c => c.type === 'expense') || [];
  const incomeData = stats?.byCategory.filter(c => c.type === 'income') || [];

  return (
    <div className="ledger-page">
      <header className="ledger-header">
        <button className="back-btn" onClick={() => navigate('/')}>← 返回</button>
        <h1>账本</h1>
        <button className="btn-primary" onClick={() => setShowAdd(true)}>+ 记一笔</button>
      </header>

      <div className="tabs">
        <button className={tab === 'records' ? 'active' : ''} onClick={() => setTab('records')}>记账记录</button>
        <button className={tab === 'stats' ? 'active' : ''} onClick={() => setTab('stats')}>统计报表</button>
      </div>

      {tab === 'records' ? (
        <div className="records-section">
          {transactions.length === 0 ? (
            <p className="empty">还没有记录</p>
          ) : (
            <div className="records-list">
              {transactions.map(tx => (
                <div key={tx.id} className="record-item">
                  <div className="record-icon" style={{ background: tx.category_color }}>
                    {tx.category_icon}
                  </div>
                  <div className="record-info">
                    <div className="record-category">{tx.category_name}</div>
                    <div className="record-desc">{tx.description || '-'}</div>
                    <div className="record-meta">
                      <span>{tx.user_name}</span> · <span>{tx.date}</span>
                    </div>
                  </div>
                  <div className={`record-amount ${tx.type}`}>
                    {tx.type === 'income' ? '+' : '-'}{tx.amount.toFixed(2)}
                  </div>
                  <button className="delete-btn" onClick={() => handleDelete(tx.id)}>×</button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="stats-section">
          {stats && (
            <>
              <div className="overview-cards">
                <div className="overview-card income">
                  <span>收入</span>
                  <strong>¥{stats.overview.total_income.toFixed(2)}</strong>
                </div>
                <div className="overview-card expense">
                  <span>支出</span>
                  <strong>¥{stats.overview.total_expense.toFixed(2)}</strong>
                </div>
                <div className="overview-card balance">
                  <span>结余</span>
                  <strong>¥{stats.overview.balance.toFixed(2)}</strong>
                </div>
              </div>

              <div className="charts-row">
                <div className="chart-card">
                  <h3>支出分类</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={expenseData}
                        dataKey="total"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                      >
                        {expenseData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="chart-legend">
                    {expenseData.map(c => (
                      <div key={c.id} className="legend-item">
                        <span className="legend-dot" style={{ background: c.color }}></span>
                        {c.icon} {c.name} ¥{c.total.toFixed(0)}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="chart-card">
                  <h3>收入分类</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={incomeData}
                        dataKey="total"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                      >
                        {incomeData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="chart-legend">
                    {incomeData.map(c => (
                      <div key={c.id} className="legend-item">
                        <span className="legend-dot" style={{ background: c.color }}></span>
                        {c.icon} {c.name} ¥{c.total.toFixed(0)}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="chart-card full">
                <h3>月度趋势</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={[...(stats.byMonth || [])].reverse()}>
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="income" stroke="#27AE60" name="收入" />
                    <Line type="monotone" dataKey="expense" stroke="#E74C3C" name="支出" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>
      )}

      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal add-form" onClick={e => e.stopPropagation()}>
            <h3>记一笔</h3>
            <form onSubmit={handleSubmit}>
              <div className="type-toggle">
                <button
                  type="button"
                  className={form.type === 'expense' ? 'active expense' : ''}
                  onClick={() => setForm(f => ({ ...f, type: 'expense', categoryId: '' }))}
                >
                  支出
                </button>
                <button
                  type="button"
                  className={form.type === 'income' ? 'active income' : ''}
                  onClick={() => setForm(f => ({ ...f, type: 'income', categoryId: '' }))}
                >
                  收入
                </button>
              </div>

              <input
                type="number"
                step="0.01"
                placeholder="金额"
                value={form.amount}
                onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                required
              />

              <select
                value={form.categoryId}
                onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}
                required
              >
                <option value="">选择分类</option>
                {filteredCategories.map(c => (
                  <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                ))}
              </select>

              <input
                type="text"
                placeholder="备注（可选）"
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              />

              <input
                type="date"
                value={form.date}
                onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                required
              />

              <div className="modal-buttons">
                <button type="submit">保存</button>
                <button type="button" onClick={() => setShowAdd(false)}>取消</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
