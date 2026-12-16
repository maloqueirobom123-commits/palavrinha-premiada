import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const DEMO_WORD = 'PALAVR_A';
const DEMO_TILES = DEMO_WORD.split('').map((ch, i) => ({
  letter: ch === '_' ? '' : ch,
  status: ch === '_' ? 'missing' : i < 3 ? 'correct' : i === 3 ? 'present' : 'letter',
}));

export default function Dashboard() {
  const { user, wallet } = useAuth();
  const [recentGames, setRecentGames] = useState<any[]>([]);
  const [bannerPulse, setBannerPulse] = useState(false);

  useEffect(() => {
    api.get('/games/history?limit=5').then(({ data }) => setRecentGames(data.sessions || [])).catch(() => {});
    const t = setInterval(() => setBannerPulse(p => !p), 2000);
    return () => clearInterval(t);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

      {/* Hero Banner */}
      <div className="cyber-hero-banner">
        <div className="cyber-hero-banner-glow" />
        <div className="cyber-hero-banner-content">
          {/* Mini Board Preview */}
          <div className="cyber-hero-board">
            <div className="cyber-hero-board-counter">
              <span className="cyber-hero-counter-circle">5</span>
            </div>
            <div className="cyber-hero-board-label">0/5 para liberar resgate</div>
            <div className="cyber-hero-board-grid">
              {Array.from({ length: 40 }).map((_, i) => (
                <div key={i} className="cyber-hero-cell" />
              ))}
            </div>
            <div className="cyber-hero-word-row">
              {DEMO_TILES.map((t, i) => (
                <div key={i} className={`cyber-hero-tile ${t.status}`}
                  style={{ animationDelay: `${i * 0.1}s` }}>
                  {t.letter}
                </div>
              ))}
            </div>
            <div className="cyber-hero-options">
              <span>?</span><span>?</span><span>?</span>
            </div>
          </div>

          {/* Right side text */}
          <div className="cyber-hero-text">
            <div className="cyber-hero-brand-badge">
              <div className="cyber-hero-brand-logo">P</div>
              <span>PALAVRINHA</span>
            </div>
            <h1 className="cyber-hero-title">
              COMPLETE AS<br />
              <span className="cyber-hero-title-big">PALAVRAS</span><br />
              <span className="cyber-hero-title-accent">E GANHE!</span>
            </h1>
            <Link to="/deposits" className="cyber-hero-deposit-btn">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
              DEPOSITE AGORA!
            </Link>
          </div>
        </div>

        {/* Trust Badges */}
        <div className="cyber-trust-badges">
          <div className="cyber-trust-badge">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#45ff9a" strokeWidth={2}><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            <div>
              <strong>DIVERSAO</strong>
              <span>GARANTIDA</span>
            </div>
          </div>
          <div className="cyber-trust-badge">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#00e5ff" strokeWidth={2}><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
            <div>
              <strong>JOGO</strong>
              <span>SEGURO</span>
            </div>
          </div>
          <div className="cyber-trust-badge">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth={2}><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            <div>
              <strong>PAGAMENTO</strong>
              <span>INSTANTANEO</span>
            </div>
          </div>
        </div>
      </div>

      {/* Balance + Deposit Row */}
      <div className="cyber-card" style={{ borderColor: 'rgba(0,229,255,0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <p style={{ color: 'rgba(199,249,255,0.5)', fontSize: '0.82rem', margin: 0 }}>Saldo disponivel</p>
            <p style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 900, fontSize: '1.5rem', margin: '0.25rem 0 0', color: '#00e5ff' }}>
              {wallet ? fmt(wallet.balance) : 'R$ 0,00'}
            </p>
          </div>
          <Link to="/deposits" className="cyber-deposit-gradient-btn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            Gerar deposito de R$ 20,00
          </Link>
        </div>
      </div>

      {/* Play CTA */}
      <div className="cyber-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <p style={{ color: '#f5f8ff', fontWeight: 700, fontSize: '1rem', margin: 0 }}>Quer ver o jogo?</p>
          <p style={{ color: 'rgba(199,249,255,0.45)', fontSize: '0.82rem', margin: '0.25rem 0 0' }}>Para apostar, carregue saldo.</p>
        </div>
        <Link to="/play" style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
          padding: '0.65rem 1.5rem', borderRadius: 10,
          border: '1px solid rgba(0,229,255,0.3)', background: 'rgba(0,229,255,0.06)',
          color: '#00e5ff', fontWeight: 700, fontSize: '0.88rem', textDecoration: 'none',
          fontFamily: "'Chakra Petch', sans-serif", transition: 'all 0.2s',
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><rect x="2" y="6" width="20" height="12" rx="2"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="16" cy="10" r="1"/><circle cx="18" cy="13" r="1"/></svg>
          Ir para o jogo
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><polyline points="9 18 15 12 9 6"/></svg>
        </Link>
      </div>

      {/* How to Start */}
      <div className="cyber-card">
        <h2 style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 700, fontSize: '1rem', color: '#f5f8ff', margin: '0 0 1rem' }}>Como comecar</h2>
        <div className="cyber-steps">
          <div className="cyber-step">
            <div className="cyber-step-num">1</div>
            <div>
              <strong>Escolha um valor abaixo.</strong>
              <p>Selecione quanto quer depositar.</p>
            </div>
          </div>
          <div className="cyber-step">
            <div className="cyber-step-num">2</div>
            <div>
              <strong>Toque em Gerar deposito e pague o Pix.</strong>
              <p>Voce recebe um QR Code instantaneo.</p>
            </div>
          </div>
          <div className="cyber-step">
            <div className="cyber-step-num">3</div>
            <div>
              <strong>Apos a confirmacao, o jogo abre automaticamente.</strong>
              <p>Comece a jogar e ganhar!</p>
            </div>
          </div>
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
