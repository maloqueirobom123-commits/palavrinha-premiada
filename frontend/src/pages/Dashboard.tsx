import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

export default function Dashboard() {
  const { user, wallet } = useAuth();
  const [recentGames, setRecentGames] = useState<any[]>([]);

  useEffect(() => {
    api.get('/games/history?limit=5').then(({ data }) => setRecentGames(data.sessions || [])).catch(() => {});
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Greeting */}
      <h1 style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 700, fontSize: '1.35rem', color: '#f5f8ff', margin: 0 }}>
        Ola, {user?.name?.split(' ')[0]}!
      </h1>

      {/* Balance Card */}
      <div className="cyber-balance-card">
        <p className="label">Saldo disponivel</p>
        <p className="value">{wallet ? fmt(wallet.balance) : 'R$ 0,00'}</p>
        {wallet && wallet.bonus_balance > 0 && (
          <p className="bonus">+ {fmt(wallet.bonus_balance)} em bonus</p>
        )}
        <div className="actions">
          <Link to="/deposits">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M12 2v20M2 12l10 10 10-10"/></svg>
            Depositar
          </Link>
          <Link to="/withdrawals">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M12 22V2M2 12l10-10 10 10"/></svg>
            Sacar
          </Link>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="cyber-quick-grid">
        <Link to="/play">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><rect x="2" y="6" width="20" height="12" rx="2"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="16" cy="10" r="1"/><circle cx="18" cy="13" r="1"/></svg>
          Jogar
        </Link>
        <Link to="/deposits">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M12 2v20M2 12l10 10 10-10"/></svg>
          Depositar
        </Link>
        <Link to="/withdrawals">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M12 22V2M2 12l10-10 10 10"/></svg>
          Sacar
        </Link>
        <Link to="/history">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          Historico
        </Link>
      </div>

      {/* Stats */}
      {wallet && (
        <div className="cyber-stat-grid">
          <div className="cyber-stat">
            <p className="label">Depositado</p>
            <p className="value">{fmt(wallet.total_deposited)}</p>
          </div>
          <div className="cyber-stat">
            <p className="label">Sacado</p>
            <p className="value">{fmt(wallet.total_withdrawn)}</p>
          </div>
          <div className="cyber-stat">
            <p className="label">Ganho</p>
            <p className="value" style={{ color: '#45ff9a' }}>{fmt(wallet.total_won)}</p>
          </div>
          <div className="cyber-stat">
            <p className="label">Gasto</p>
            <p className="value">{fmt(wallet.total_spent)}</p>
          </div>
        </div>
      )}

      {/* Recent Games */}
      <div className="cyber-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ margin: 0 }}>Partidas Recentes</h2>
          <Link to="/history" className="cyber-link">Ver todas</Link>
        </div>

        {recentGames.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'rgba(199,249,255,0.4)', padding: '2rem 0', fontSize: '0.9rem' }}>
            Nenhuma partida ainda. <Link to="/play" className="cyber-link">Jogue agora!</Link>
          </p>
        ) : (
          <div>
            {recentGames.map((g: any) => (
              <div key={g.id} className="cyber-game-row">
                <div className="info">
                  <p>{g.game_name || 'Partida'}</p>
                  <p>{new Date(g.created_at).toLocaleDateString('pt-BR')}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className={`cyber-badge-status ${g.status === 'won' ? 'won' : g.status === 'lost' ? 'lost' : 'playing'}`}>
                    {g.status === 'won' ? 'Vitoria' : g.status === 'lost' ? 'Derrota' : g.status === 'playing' ? 'Jogando' : g.status}
                  </span>
                  {g.prize_amount > 0 && (
                    <p style={{ color: '#45ff9a', fontSize: '0.78rem', fontWeight: 600, marginTop: '0.2rem' }}>
                      +{fmt(parseFloat(g.prize_amount))}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
