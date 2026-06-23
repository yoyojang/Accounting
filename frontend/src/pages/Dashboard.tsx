import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import { Ledger } from '../types';
import './Dashboard.css';

export function DashboardPage() {
  const [ledgers, setLedgers] = useState<Ledger[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newLedgerName, setNewLedgerName] = useState('');
  const [inviteUsername, setInviteUsername] = useState('');
  const [selectedLedger, setSelectedLedger] = useState<Ledger | null>(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    loadLedgers();
  }, []);

  const loadLedgers = async () => {
    try {
      const data = await api.ledgers.list();
      setLedgers(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateLedger = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.ledgers.create(newLedgerName);
      setNewLedgerName('');
      setShowCreate(false);
      loadLedgers();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLedger) return;
    try {
      await api.ledgers.invite(selectedLedger.id, inviteUsername);
      setInviteUsername('');
      alert('邀请成功！');
      loadLedgerDetail(selectedLedger.id);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const loadLedgerDetail = async (id: number) => {
    try {
      const data = await api.ledgers.get(id);
      setLedgers(prev => prev.map(l => l.id === id ? { ...l, members: data.members } : l));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>家庭记账</h1>
        <div className="user-info">
          <span>{user?.displayName}</span>
          <button onClick={logout}>退出</button>
        </div>
      </header>

      <main className="dashboard-content">
        <div className="ledgers-section">
          <div className="section-header">
            <h2>我的账本</h2>
            <button className="btn-primary" onClick={() => setShowCreate(true)}>+ 新建账本</button>
          </div>

          {showCreate && (
            <form className="create-form" onSubmit={handleCreateLedger}>
              <input
                type="text"
                placeholder="账本名称"
                value={newLedgerName}
                onChange={e => setNewLedgerName(e.target.value)}
                required
              />
              <button type="submit">创建</button>
              <button type="button" onClick={() => setShowCreate(false)}>取消</button>
            </form>
          )}

          {ledgers.length === 0 ? (
            <p className="empty-state">还没有账本，创建一个开始记账吧！</p>
          ) : (
            <div className="ledger-grid">
              {ledgers.map(ledger => (
                <div
                  key={ledger.id}
                  className="ledger-card"
                  onClick={() => navigate(`/ledger/${ledger.id}`)}
                >
                  <div className="ledger-icon">📒</div>
                  <div className="ledger-info">
                    <h3>{ledger.name}</h3>
                    <p>{ledger.role === 'owner' ? '所有者' : '成员'}</p>
                    <p className="member-count">{ledger.member_count || 1} 人</p>
                  </div>
                  {ledger.role === 'owner' && (
                    <button
                      className="invite-btn"
                      onClick={e => {
                        e.stopPropagation();
                        setSelectedLedger(ledger);
                      }}
                    >
                      邀请
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {selectedLedger && (
        <div className="modal-overlay" onClick={() => setSelectedLedger(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>邀请成员加入 {selectedLedger.name}</h3>
            <form onSubmit={handleInvite}>
              <input
                type="text"
                placeholder="输入用户名"
                value={inviteUsername}
                onChange={e => setInviteUsername(e.target.value)}
                required
              />
              <div className="modal-buttons">
                <button type="submit">邀请</button>
                <button type="button" onClick={() => setSelectedLedger(null)}>取消</button>
              </div>
            </form>
            {selectedLedger.members && selectedLedger.members.length > 0 && (
              <div className="members-list">
                <h4>成员列表</h4>
                {selectedLedger.members.map(m => (
                  <div key={m.id} className="member-item">
                    <span>{m.display_name}</span>
                    <span className="member-role">{m.role === 'owner' ? '所有者' : '成员'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
