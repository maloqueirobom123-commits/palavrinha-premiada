import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const CoinIcon = ({ size = 20 }: { size?: number }) => (
  <svg viewBox="0 0 40 40" width={size} height={size} style={{ display: 'inline-block', verticalAlign: '-0.15em', filter: 'drop-shadow(0 1px 1px #5d3300)' }}>
    <circle cx="20" cy="21.5" r="17.5" fill="#965009" stroke="#512b03" strokeWidth="2" />
    <circle cx="20" cy="18.5" r="17" fill="#ffbf25" stroke="#75410a" strokeWidth="2" />
    <circle cx="20" cy="18.5" r="12.6" fill="#f8990a" stroke="#ffed77" strokeWidth="2" />
    <path d="M12 10c3-3 7-4 11-3" fill="none" stroke="#fff3a0" strokeWidth="2.7" strokeLinecap="round" />
    <path d="M21 9.5l2.2 5 5.3.5-4 3.6 1.2 5.2-4.7-2.8-4.7 2.8 1.2-5.2-4-3.6 5.3-.5z" fill="#ffe46b" stroke="#b45c06" strokeWidth="1.3" strokeLinejoin="round" />
  </svg>
);

const LightningIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" /></svg>
);

export default function Play() {
  const [games, setGames] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState<string | null>(null);
  const [error, setError] = useState('');
  const { wallet } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/games').then(({ data }) => setGames(data.games)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const startGame = async (gameId: string, entryFee: number) => {
    setError('');
    if (entryFee > 0 && wallet && wallet.balance < entryFee) {
      setError('Saldo insuficiente. Faça um depósito para jogar.');
      return;
    }
    setStarting(gameId);
    try {
      const { data } = await api.post('/games/start', { gameId });
      navigate(`/play/${data.sessionId}`, {
        state: {
          totalWords: data.totalWords || 3,
          timePerWord: data.timePerWord || 8,
          entryFee: data.entryFee || 0,
          word: data.word,
        }
      });
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao iniciar partida');
    } finally {
      setStarting(null);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div className="play-loading-spinner" />
      </div>
    );
  }

  return (
    <div className="play-page">
      {/* Header */}
      <div className="play-header">
        <div className="play-header-left">
          <div className="play-header-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#00e5ff" strokeWidth={2}><rect x="2" y="6" width="20" height="12" rx="2" /><line x1="6" y1="12" x2="10" y2="12" /><line x1="8" y1="10" x2="8" y2="14" /><circle cx="16" cy="10" r="1" /><circle cx="18" cy="13" r="1" /></svg>
          </div>
          <div>
            <h1 className="play-title">ESCOLHA SEU JOGO</h1>
            <p className="play-subtitle">Selecione o modo e comece a jogar</p>
          </div>
        </div>
        {wallet && (
          <div className="play-balance-chip">
            <CoinIcon size={18} />
            <span>{fmt(wallet.balance)}</span>
          </div>
        )}
      </div>

      {error && (
        <div className="play-error">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
          {error}
        </div>
      )}

      {games.length === 0 ? (
        <div className="play-empty">
          <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="rgba(0,229,255,.3)" strokeWidth={1.5}><rect x="2" y="6" width="20" height="12" rx="2" /><line x1="6" y1="12" x2="10" y2="12" /><line x1="8" y1="10" x2="8" y2="14" /><circle cx="16" cy="10" r="1" /><circle cx="18" cy="13" r="1" /></svg>
          <p>Nenhum jogo disponível no momento.</p>
        </div>
      ) : (
        <div className="play-grid">
          {games.map((g: any, idx: number) => {
            const fee = parseFloat(g.entry_fee);
            const multiplier = g.prize_rules?.multiplier || 2;
            const prize = fee * multiplier;
            return (
              <div key={g.id} className="play-card" style={{ animationDelay: `${idx * 0.08}s` }}>
                {/* Card Header */}
                <div className="play-card-header">
                  <div className="play-card-mode">{g.difficulty === 'easy' ? 'FÁCIL' : g.difficulty === 'medium' ? 'MÉDIO' : g.difficulty === 'hard' ? 'DIFÍCIL' : g.difficulty === 'expert' ? 'EXPERT' : 'MISTO'}</div>
                  <div className="play-card-name">{g.name}</div>
                </div>

                {/* Mini Board Preview */}
                <div className="play-card-board">
                  <div className="play-card-board-inner">
                    {Array.from({ length: (g.word_length || 5) * (g.max_attempts || 6) }).map((_, i) => (
                      <div key={i} className="play-card-cell" style={{ width: `${90 / (g.word_length || 5)}%` }} />
                    ))}
                  </div>
                  <div className="play-card-word-preview">
                    {Array.from({ length: g.word_length || 5 }).map((_, i) => (
                      <div key={i} className={`play-card-preview-tile ${i < 3 ? 'filled' : i === 3 ? 'active' : ''}`}>
                        {i < 3 ? String.fromCharCode(65 + i + idx * 3) : i === 3 ? '?' : ''}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Game Info */}
                <div className="play-card-info">
                  <div className="play-card-stat">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
                    <span>{g.time_limit_seconds || 120}s</span>
                    <span className="play-card-stat-label">por palavra</span>
                  </div>
                  <div className="play-card-stat">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M4 6h16M4 12h16M4 18h7" /></svg>
                    <span>{g.max_attempts || 6}x</span>
                    <span className="play-card-stat-label">tentativas</span>
                  </div>
                  <div className="play-card-stat">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M9 9h6v6H9z" /></svg>
                    <span>{g.word_length || 5}</span>
                    <span className="play-card-stat-label">letras</span>
                  </div>
                </div>

                {/* Pricing */}
                <div className="play-card-pricing">
                  <div className="play-card-price-row">
                    <span className="play-card-price-label">Rodada</span>
                    <span className="play-card-price-value"><CoinIcon size={16} /> {fee > 0 ? fee.toFixed(0) : 'Grátis'}</span>
                  </div>
                  <div className="play-card-price-row">
                    <span className="play-card-price-label">Recompensa</span>
                    <span className="play-card-price-value prize"><CoinIcon size={16} /> {prize > 0 ? prize.toFixed(0) : '—'}</span>
                  </div>
                </div>

                {/* CTA Button */}
                <button
                  onClick={() => startGame(g.id, fee)}
                  disabled={starting === g.id}
                  className="play-card-btn"
                >
                  {starting === g.id ? (
                    <span className="play-btn-loading">Iniciando...</span>
                  ) : (
                    <>
                      <LightningIcon />
                      <span>Entrar e jogar agora</span>
                    </>
                  )}
                </button>

                {g.description && <p className="play-card-desc">{g.description}</p>}
              </div>
            );
          })}
        </div>
      )}

      {/* Features */}
      <div className="play-features">
        <div className="play-feature">
          <span className="play-feature-icon">⚡</span>
          <strong>Simples</strong>
          <span>Complete a palavra com as letras certas</span>
        </div>
        <div className="play-feature">
          <span className="play-feature-icon">🎯</span>
          <strong>Instantâneo</strong>
          <span>Resultado imediato, sem espera</span>
        </div>
        <div className="play-feature">
          <span className="play-feature-icon">🏆</span>
          <strong>Desafio</strong>
          <span>Complete a sequência de palavras</span>
        </div>
      </div>

      <style>{`
        .play-page {
          max-width: 540px;
          margin: 0 auto;
          padding-bottom: 2rem;
        }
        .play-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 1.5rem;
          flex-wrap: wrap;
          gap: 0.75rem;
        }
        .play-header-left {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }
        .play-header-icon {
          width: 48px; height: 48px;
          border-radius: 12px;
          background: rgba(0,229,255,.08);
          border: 1px solid rgba(0,229,255,.2);
          display: flex; align-items: center; justify-content: center;
        }
        .play-title {
          font-family: 'Orbitron', sans-serif;
          font-weight: 800;
          font-size: 1.1rem;
          color: #f5f8ff;
          margin: 0;
          letter-spacing: 0.05em;
        }
        .play-subtitle {
          font-size: 0.8rem;
          color: #8fa5bd;
          margin: 0.15rem 0 0;
        }
        .play-balance-chip {
          display: flex; align-items: center; gap: 0.5rem;
          padding: 0.5rem 1rem;
          border-radius: 999px;
          background: rgba(0,229,255,.06);
          border: 1px solid rgba(0,229,255,.2);
          font-family: 'Orbitron', sans-serif;
          font-weight: 700;
          font-size: 0.85rem;
          color: #00e5ff;
        }
        .play-error {
          display: flex; align-items: center; gap: 0.5rem;
          padding: 0.75rem 1rem;
          border-radius: 10px;
          background: rgba(255,68,68,.08);
          border: 1px solid rgba(255,68,68,.25);
          color: #ff6b6b;
          font-size: 0.85rem;
          margin-bottom: 1rem;
        }
        .play-empty {
          text-align: center;
          padding: 4rem 1rem;
          color: #8fa5bd;
        }
        .play-empty p { margin-top: 1rem; }
        .play-grid {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }
        .play-card {
          background: linear-gradient(145deg, rgba(5,11,18,.95), rgba(10,15,30,.95));
          border: 1px solid rgba(0,229,255,.15);
          border-radius: 16px;
          padding: 1.25rem;
          position: relative;
          overflow: hidden;
          animation: playCardIn 0.5s ease-out both;
          transition: border-color 0.3s, box-shadow 0.3s;
        }
        .play-card::before {
          content: '';
          position: absolute;
          inset: -1px;
          border-radius: 16px;
          padding: 1px;
          background: linear-gradient(135deg, rgba(0,229,255,.3), transparent 40%, transparent 60%, rgba(69,255,154,.2));
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }
        .play-card:hover {
          border-color: rgba(0,229,255,.35);
          box-shadow: 0 0 30px rgba(0,229,255,.1), 0 0 60px rgba(0,229,255,.05);
        }
        @keyframes playCardIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .play-card-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 1rem;
        }
        .play-card-mode {
          padding: 0.25rem 0.75rem;
          border-radius: 999px;
          font-size: 0.65rem;
          font-weight: 700;
          letter-spacing: 0.12em;
          font-family: 'Orbitron', sans-serif;
          background: rgba(0,229,255,.1);
          border: 1px solid rgba(0,229,255,.3);
          color: #00e5ff;
        }
        .play-card-name {
          font-family: 'Orbitron', sans-serif;
          font-weight: 700;
          font-size: 1rem;
          color: #f5f8ff;
        }
        .play-card-board {
          background: rgba(2,16,20,.7);
          border: 1px solid rgba(0,229,255,.12);
          border-radius: 12px;
          padding: 0.75rem;
          margin-bottom: 1rem;
          position: relative;
          box-shadow: inset 0 0 20px rgba(0,229,255,.03);
        }
        .play-card-board-inner {
          display: flex;
          flex-wrap: wrap;
          gap: 3px;
          opacity: 0.3;
          margin-bottom: 0.5rem;
        }
        .play-card-cell {
          aspect-ratio: 1;
          background: rgba(0,229,255,.04);
          border: 1px solid rgba(0,229,255,.08);
          border-radius: 4px;
        }
        .play-card-word-preview {
          display: flex;
          justify-content: center;
          gap: 6px;
        }
        .play-card-preview-tile {
          width: 38px; height: 38px;
          display: flex; align-items: center; justify-content: center;
          border-radius: 6px;
          font-family: 'Orbitron', sans-serif;
          font-weight: 700;
          font-size: 0.9rem;
          border: 2px solid rgba(0,229,255,.12);
          background: rgba(0,229,255,.03);
          color: #4a5568;
          transition: all 0.3s;
        }
        .play-card-preview-tile.filled {
          background: rgba(0,229,255,.12);
          border-color: rgba(0,229,255,.4);
          color: #d9faff;
          animation: tileGlow 2s ease-in-out infinite;
        }
        .play-card-preview-tile.active {
          background: rgba(100,255,176,.12);
          border-color: rgba(100,255,176,.5);
          color: #64ffb0;
          animation: tileGlow2 1.5s ease-in-out infinite;
        }
        @keyframes tileGlow {
          0%, 100% { box-shadow: 0 0 6px rgba(0,229,255,.2); }
          50% { box-shadow: 0 0 14px rgba(0,229,255,.4); }
        }
        @keyframes tileGlow2 {
          0%, 100% { box-shadow: 0 0 6px rgba(100,255,176,.2); }
          50% { box-shadow: 0 0 14px rgba(100,255,176,.5); }
        }
        .play-card-info {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 1rem;
        }
        .play-card-stat {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.15rem;
          padding: 0.5rem;
          border-radius: 8px;
          background: rgba(0,229,255,.04);
          border: 1px solid rgba(0,229,255,.08);
          color: #d9faff;
          font-family: 'Orbitron', sans-serif;
          font-weight: 700;
          font-size: 0.85rem;
        }
        .play-card-stat svg { color: #00e5ff; }
        .play-card-stat-label {
          font-family: 'Chakra Petch', sans-serif;
          font-weight: 400;
          font-size: 0.6rem;
          color: #8fa5bd;
          letter-spacing: 0.05em;
        }
        .play-card-pricing {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          margin-bottom: 1rem;
        }
        .play-card-price-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.65rem 0.85rem;
          border-radius: 10px;
          background: rgba(5,11,18,.8);
          border: 1px solid rgba(0,229,255,.08);
        }
        .play-card-price-label {
          font-weight: 600;
          font-size: 0.82rem;
          color: #8fa5bd;
          font-family: 'Chakra Petch', sans-serif;
        }
        .play-card-price-value {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          font-family: 'Orbitron', sans-serif;
          font-weight: 700;
          font-size: 0.95rem;
          color: #ffc27a;
        }
        .play-card-price-value.prize {
          color: #64ffb0;
        }
        .play-card-btn {
          width: 100%;
          padding: 0.85rem;
          border: none;
          border-radius: 12px;
          background: linear-gradient(135deg, #00e5ff, #45ff9a);
          color: #050b12;
          font-family: 'Orbitron', sans-serif;
          font-weight: 700;
          font-size: 0.85rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          transition: all 0.3s;
          letter-spacing: 0.03em;
          text-transform: uppercase;
          position: relative;
          overflow: hidden;
        }
        .play-card-btn::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,.2), transparent);
          transform: translateX(-100%);
          transition: transform 0.6s;
        }
        .play-card-btn:hover::before {
          transform: translateX(100%);
        }
        .play-card-btn:hover {
          box-shadow: 0 0 25px rgba(0,229,255,.4), 0 0 50px rgba(69,255,154,.2);
          transform: translateY(-1px);
        }
        .play-card-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }
        .play-card-desc {
          font-size: 0.75rem;
          color: #8fa5bd;
          text-align: center;
          margin: 0.75rem 0 0;
        }
        .play-features {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 0.75rem;
          margin-top: 2rem;
        }
        .play-feature {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 0.25rem;
          padding: 0.75rem 0.5rem;
          border-radius: 10px;
          background: rgba(0,229,255,.03);
          border: 1px solid rgba(0,229,255,.06);
        }
        .play-feature-icon { font-size: 1.3rem; }
        .play-feature strong {
          font-family: 'Chakra Petch', sans-serif;
          font-size: 0.75rem;
          color: #00e5ff;
          font-weight: 700;
        }
        .play-feature span:last-child {
          font-size: 0.65rem;
          color: #8fa5bd;
          line-height: 1.3;
        }
        .play-loading-spinner {
          width: 40px; height: 40px;
          border: 3px solid rgba(0,229,255,.15);
          border-top-color: #00e5ff;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .play-btn-loading {
          display: flex; align-items: center; gap: 0.5rem;
        }
      `}</style>
    </div>
  );
}
