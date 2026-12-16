import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const typeLabels: Record<string, string> = {
  deposit: 'Deposito',
  withdrawal: 'Saque',
  game_entry: 'Entrada no jogo',
  prize: 'Premio',
  refund: 'Estorno',
  bonus: 'Bonus',
  adjustment: 'Ajuste',
};

export default function Wallet() {
  const { wallet, refreshUser } = useAuth();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filterType, setFilterType] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (filterType) params.set('type', filterType);
      const { data } = await api.get(`/wallet/history?${params}`);
      setTransactions(data.transactions);
      setTotalPages(data.totalPages);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchHistory(); }, [page, filterType]);
  useEffect(() => { refreshUser(); }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <h1 style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 700, fontSize: '1.35rem', color: '#f5f8ff', margin: 0 }}>
        Carteira
      </h1>

      {/* Balance */}
      <div className="cyber-balance-card">
        <p className="label">Saldo disponivel</p>
        <p className="value">{wallet ? fmt(wallet.balance) : 'R$ 0,00'}</p>
        {wallet && wallet.bonus_balance > 0 && <p className="bonus">+ {fmt(wallet.bonus_balance)} bonus</p>}
        <div className="actions">
          <Link to="/deposits">Depositar</Link>
          <Link to="/withdrawals">Sacar</Link>
        </div>
      </div>

      {/* Stats */}
      {wallet && (
        <div className="cyber-stat-grid">
          <div className="cyber-stat"><p className="label">Depositado</p><p className="value">{fmt(wallet.total_deposited)}</p></div>
          <div className="cyber-stat"><p className="label">Sacado</p><p className="value">{fmt(wallet.total_withdrawn)}</p></div>
          <div className="cyber-stat"><p className="label">Ganho</p><p className="value" style={{ color: '#45ff9a' }}>{fmt(wallet.total_won)}</p></div>
          <div className="cyber-stat"><p className="label">Gasto</p><p className="value">{fmt(wallet.total_spent)}</p></div>
        </div>
      )}

      {/* Transactions */}
      <div className="cyber-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <h2 style={{ margin: 0 }}>Movimentacoes</h2>
          <select
            value={filterType}
            onChange={(e) => { setFilterType(e.target.value); setPage(1); }}
            style={{
              background: 'rgba(5,6,17,0.6)', border: '1px solid rgba(199,249,255,0.1)', borderRadius: 8,
              color: '#c7f9ff', padding: '0.5rem 0.75rem', fontSize: '0.82rem',
              fontFamily: "'Chakra Petch', system-ui, sans-serif", outline: 'none',
            }}
          >
            <option value="">Todos</option>
            <option value="deposit">Depositos</option>
            <option value="withdrawal">Saques</option>
            <option value="game_entry">Entradas</option>
            <option value="prize">Premios</option>
            <option value="refund">Estornos</option>
            <option value="bonus">Bonus</option>
          </select>
        </div>

        {loading ? (
          <p style={{ textAlign: 'center', color: 'rgba(199,249,255,0.4)', padding: '2rem 0' }}>Carregando...</p>
        ) : transactions.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'rgba(199,249,255,0.4)', padding: '2rem 0' }}>Nenhuma movimentacao encontrada.</p>
        ) : (
          <div>
            {transactions.map((t: any) => (
              <div key={t.id} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '0.75rem 0', borderBottom: '1px solid rgba(0,229,255,0.04)',
              }}>
                <div>
                  <p style={{ color: '#c7f9ff', fontWeight: 600, fontSize: '0.88rem', margin: 0 }}>{typeLabels[t.type] || t.type}</p>
                  <p style={{ color: 'rgba(199,249,255,0.35)', fontSize: '0.75rem', margin: '0.1rem 0' }}>{t.description}</p>
                  <p style={{ color: 'rgba(199,249,255,0.25)', fontSize: '0.7rem', margin: 0 }}>{new Date(t.created_at).toLocaleString('pt-BR')}</p>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <p style={{
                    color: parseFloat(t.amount) >= 0 ? '#45ff9a' : '#fca5a5',
                    fontWeight: 700, fontSize: '0.88rem', fontFamily: "'Orbitron', sans-serif", margin: 0,
                  }}>
                    {parseFloat(t.amount) >= 0 ? '+' : ''}{fmt(parseFloat(t.amount))}
                  </p>
                  <p style={{ color: 'rgba(199,249,255,0.3)', fontSize: '0.7rem', margin: '0.1rem 0 0' }}>
                    Saldo: {fmt(parseFloat(t.balance_after))}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.75rem', marginTop: '1rem' }}>
            <button disabled={page <= 1} onClick={() => setPage(page - 1)}
              style={{
                background: 'rgba(0,229,255,0.06)', border: '1px solid rgba(0,229,255,0.15)', borderRadius: 8,
                color: '#00e5ff', padding: '0.4rem 1rem', fontSize: '0.82rem', cursor: 'pointer',
                fontFamily: "'Chakra Petch', system-ui, sans-serif", opacity: page <= 1 ? 0.4 : 1,
              }}>Anterior</button>
            <span style={{ color: 'rgba(199,249,255,0.5)', fontSize: '0.82rem' }}>{page} / {totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => setPage(page + 1)}
              style={{
                background: 'rgba(0,229,255,0.06)', border: '1px solid rgba(0,229,255,0.15)', borderRadius: 8,
                color: '#00e5ff', padding: '0.4rem 1rem', fontSize: '0.82rem', cursor: 'pointer',
                fontFamily: "'Chakra Petch', system-ui, sans-serif", opacity: page >= totalPages ? 0.4 : 1,
              }}>Proximo</button>
          </div>
        )}
      </div>
    </div>
  );
}
