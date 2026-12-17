import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

const CoinIcon = ({ size = 18 }: { size?: number }) => (
  <svg viewBox="0 0 40 40" width={size} height={size} style={{ display: 'inline-block', verticalAlign: '-0.12em', filter: 'drop-shadow(0 1px 1px #5d3300)' }}>
    <circle cx="20" cy="21.5" r="17.5" fill="#965009" stroke="#512b03" strokeWidth="2" />
    <circle cx="20" cy="18.5" r="17" fill="#ffbf25" stroke="#75410a" strokeWidth="2" />
    <circle cx="20" cy="18.5" r="12.6" fill="#f8990a" stroke="#ffed77" strokeWidth="2" />
    <path d="M12 10c3-3 7-4 11-3" fill="none" stroke="#fff3a0" strokeWidth="2.7" strokeLinecap="round" />
    <path d="M21 9.5l2.2 5 5.3.5-4 3.6 1.2 5.2-4.7-2.8-4.7 2.8 1.2-5.2-4-3.6 5.3-.5z" fill="#ffe46b" stroke="#b45c06" strokeWidth="1.3" strokeLinejoin="round" />
  </svg>
);

const DEMO_LETTERS = ['P', 'A', 'L', 'A', 'V', null, 'A'];
const DEMO_OPTIONS = ['R', 'S', 'T'];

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
        <div className="play-spinner" />
      </div>
    );
  }

  return (
    <div className="play-page">
      {error && (
        <div className="play-error">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
          {error}
        </div>
      )}

      {games.map((g: any, idx: number) => {
        const fee = parseFloat(g.entry_fee);
        const multiplier = g.prize_rules?.multiplier || 2;
        const prize = fee * multiplier;
        const wordsPerRound = g.max_attempts || 3;

        return (
          <div key={g.id} className="play-game-card" style={{ animationDelay: `${idx * 0.1}s` }}>
            {/* Card Header */}
            <div className="play-card-top">
              <div className="play-card-kicker">
                <span className="play-card-badge">⚡ Jogo Principal</span>
                <span className="play-card-mode-tag">MODO PRINCIPAL</span>
              </div>

              <div className="play-card-hero-title">PALAVRINHA</div>
              <h2 className="play-card-headline">Complete a palavra antes do tempo acabar</h2>
              <p className="play-card-sub">Escolha a letra certa e avance na sequência de palavras.</p>
            </div>

            {/* Mini Board Preview */}
            <div className="play-preview-board">
              <div className="play-preview-inner">
                <div className="play-preview-grid">
                  {Array.from({ length: 35 }).map((_, i) => (
                    <div key={i} className="play-preview-cell-bg" />
                  ))}
                </div>
                <div className="play-preview-word">
                  {DEMO_LETTERS.map((letter, i) => (
                    <div key={i} className={`play-preview-tile ${letter === null ? 'missing' : 'filled'}`}>
                      {letter || ''}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Demo Options */}
            <div className="play-preview-options">
              {DEMO_OPTIONS.map((opt, i) => (
                <div key={opt} className={`play-preview-opt ${i === 0 ? 'highlight' : ''}`}>{opt}</div>
              ))}
            </div>

            {/* Stats Row */}
            <div className="play-card-stats">
              <div className="play-card-stat-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
                <span>{g.time_limit_seconds || 8}s</span>
                <small>por palavra</small>
              </div>
              <div className="play-card-stat-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M4 6h16M4 12h16M4 18h7" /></svg>
                <span>Sequência</span>
                <small>de {wordsPerRound} palavras</small>
              </div>
              <div className="play-card-stat-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M9 9h6v6H9z" /></svg>
                <span>{g.word_length || 'Variado'}</span>
                <small>{typeof g.word_length === 'number' ? 'letras' : 'opções'}</small>
              </div>
            </div>

            {/* Pricing */}
            <div className="play-card-pricing">
              <div className="play-card-price-box">
                <span className="play-price-label">Rodada</span>
                <div className="play-price-val"><CoinIcon size={16} /> {fee > 0 ? fee.toFixed(0) : 'Grátis'}</div>
              </div>
              <div className="play-card-price-box">
                <span className="play-price-label">Recompensa</span>
                <div className="play-price-val prize"><CoinIcon size={16} /> {prize > 0 ? prize.toFixed(0) : '—'}</div>
              </div>
            </div>

            {/* CTA */}
            <button
              onClick={() => startGame(g.id, fee)}
              disabled={starting === g.id}
              className="play-cta-btn"
            >
              {starting === g.id ? 'Iniciando...' : 'Entrar e jogar agora ⚡'}
            </button>

            {g.description && <p className="play-card-desc">{g.description}</p>}
          </div>
        );
      })}

      {games.length === 0 && (
        <div className="play-empty">
          <p>Nenhum jogo disponível no momento.</p>
        </div>
      )}

      {/* Features */}
      <div className="play-features">
        <div className="play-feature">
          <span>⚡</span>
          <strong>Simples</strong>
          <small>Complete 1 palavra entre 3 opções</small>
        </div>
        <div className="play-feature">
          <span>🎯</span>
          <strong>Instantâneo</strong>
          <small>Resultado imediato, sem espera</small>
        </div>
        <div className="play-feature">
          <span>🏆</span>
          <strong>Desafio</strong>
          <small>Complete a sequência de palavras</small>
        </div>
      </div>

      <style>{`
        .play-page {
          max-width: 480px;
          margin: 0 auto;
          padding-bottom: 2rem;
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }
        .play-error {
          display: flex; align-items: center; gap: 0.5rem;
          padding: 0.7rem 1rem;
          border-radius: 10px;
          background: rgba(255,68,68,.08);
          border: 1px solid rgba(255,68,68,.25);
          color: #ff6b6b;
          font-size: 0.85rem;
        }

        /* Game Card */
        .play-game-card {
          background: linear-gradient(145deg, rgba(5,11,18,.97), rgba(8,14,28,.97));
          border: 1px solid rgba(0,229,255,.12);
          border-radius: 18px;
          overflow: hidden;
          animation: cardFadeIn 0.5s ease-out both;
          position: relative;
        }
        .play-game-card::before {
          content: '';
          position: absolute;
          inset: -1px;
          border-radius: 18px;
          padding: 1px;
          background: linear-gradient(135deg, rgba(0,229,255,.4), transparent 35%, transparent 65%, rgba(69,255,154,.25));
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }
        @keyframes cardFadeIn {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .play-card-top {
          padding: 1.25rem 1.25rem 0;
        }
        .play-card-kicker {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 0.6rem;
        }
        .play-card-badge {
          font-family: 'Orbitron', sans-serif;
          font-weight: 700;
          font-size: 0.7rem;
          color: #00e5ff;
          letter-spacing: 0.05em;
        }
        .play-card-mode-tag {
          padding: 0.2rem 0.6rem;
          border-radius: 6px;
          font-size: 0.55rem;
          font-weight: 700;
          letter-spacing: 0.12em;
          font-family: 'Orbitron', sans-serif;
          background: rgba(0,229,255,.08);
          border: 1px solid rgba(0,229,255,.2);
          color: rgba(0,229,255,.7);
        }
        .play-card-hero-title {
          font-family: 'Orbitron', sans-serif;
          font-weight: 400;
          font-size: 0.65rem;
          color: #00e5ff;
          letter-spacing: 0.2em;
          margin-bottom: 0.3rem;
        }
        .play-card-headline {
          font-family: 'Chakra Petch', sans-serif;
          font-weight: 800;
          font-size: 1.35rem;
          color: #f5f8ff;
          margin: 0 0 0.4rem;
          line-height: 1.25;
        }
        .play-card-sub {
          font-size: 0.82rem;
          color: #8fa5bd;
          margin: 0 0 1rem;
          line-height: 1.4;
        }

        /* Board Preview */
        .play-preview-board {
          margin: 0 1.25rem;
          background: rgba(2,16,20,.7);
          border: 1px solid rgba(0,229,255,.12);
          border-radius: 14px;
          padding: 0.75rem;
          position: relative;
          box-shadow: 0 0 30px rgba(0,229,255,.04), inset 0 0 15px rgba(0,229,255,.02);
        }
        .play-preview-board::before {
          content: '';
          position: absolute;
          inset: -1px;
          border-radius: 14px;
          padding: 1px;
          background: linear-gradient(135deg, rgba(0,229,255,.35), transparent 30%, transparent 70%, rgba(69,255,154,.2));
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }
        .play-preview-inner {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .play-preview-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 3px;
          opacity: 0.25;
          width: 100%;
        }
        .play-preview-cell-bg {
          aspect-ratio: 1;
          background: rgba(0,229,255,.04);
          border: 1px solid rgba(0,229,255,.06);
          border-radius: 4px;
        }
        .play-preview-word {
          position: absolute;
          display: flex;
          justify-content: center;
          gap: 5px;
          z-index: 1;
        }
        .play-preview-tile {
          width: 36px; height: 36px;
          display: flex; align-items: center; justify-content: center;
          border-radius: 6px;
          font-family: 'Orbitron', sans-serif;
          font-weight: 800;
          font-size: 0.9rem;
        }
        .play-preview-tile.filled {
          background: rgba(0,229,255,.12);
          border: 2px solid rgba(0,229,255,.4);
          color: #d9faff;
        }
        .play-preview-tile.missing {
          background: linear-gradient(135deg, #7c3aed, #a855f7);
          border: 2px solid rgba(255,255,255,.2);
          animation: missingPulse 2s ease-in-out infinite;
        }
        @keyframes missingPulse {
          0%, 100% { opacity: 0.7; }
          50% { opacity: 1; }
        }

        /* Preview Options */
        .play-preview-options {
          display: flex;
          gap: 0.5rem;
          padding: 0.75rem 1.25rem 0;
        }
        .play-preview-opt {
          flex: 1;
          padding: 0.5rem;
          border-radius: 8px;
          background: rgba(5,11,18,.9);
          border: 1px solid rgba(0,229,255,.1);
          color: #8fa5bd;
          font-family: 'Orbitron', sans-serif;
          font-weight: 700;
          font-size: 0.9rem;
          text-align: center;
        }
        .play-preview-opt.highlight {
          border-color: rgba(0,229,255,.3);
          color: #d9faff;
          background: rgba(0,229,255,.06);
        }

        /* Stats */
        .play-card-stats {
          display: flex;
          gap: 0.5rem;
          padding: 1rem 1.25rem;
        }
        .play-card-stat-item {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.1rem;
          padding: 0.5rem 0.3rem;
          border-radius: 8px;
          border: 1px solid rgba(0,229,255,.06);
          background: rgba(0,229,255,.02);
        }
        .play-card-stat-item svg { color: #00e5ff; }
        .play-card-stat-item span {
          font-family: 'Orbitron', sans-serif;
          font-weight: 700;
          font-size: 0.75rem;
          color: #d9faff;
        }
        .play-card-stat-item small {
          font-size: 0.6rem;
          color: #8fa5bd;
          text-align: center;
        }

        /* Pricing */
        .play-card-pricing {
          display: flex;
          gap: 0.5rem;
          padding: 0 1.25rem;
          margin-bottom: 1rem;
        }
        .play-card-price-box {
          flex: 1;
          padding: 0.75rem;
          border-radius: 10px;
          background: rgba(5,11,18,.8);
          border: 1px solid rgba(0,229,255,.08);
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }
        .play-price-label {
          font-weight: 600;
          font-size: 0.75rem;
          color: #8fa5bd;
        }
        .play-price-val {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          font-family: 'Orbitron', sans-serif;
          font-weight: 700;
          font-size: 1rem;
          color: #ffc27a;
        }
        .play-price-val.prize { color: #64ffb0; }

        /* CTA */
        .play-cta-btn {
          display: block;
          width: calc(100% - 2.5rem);
          margin: 0 1.25rem 1.25rem;
          padding: 0.9rem;
          border: none;
          border-radius: 12px;
          background: linear-gradient(135deg, #00e5ff, #45ff9a);
          color: #050b12;
          font-family: 'Orbitron', sans-serif;
          font-weight: 700;
          font-size: 0.85rem;
          cursor: pointer;
          transition: all 0.3s;
          letter-spacing: 0.03em;
          position: relative;
          overflow: hidden;
        }
        .play-cta-btn::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,.25), transparent);
          transform: translateX(-100%);
          transition: transform 0.6s;
        }
        .play-cta-btn:hover::before { transform: translateX(100%); }
        .play-cta-btn:hover {
          box-shadow: 0 0 25px rgba(0,229,255,.4), 0 0 50px rgba(69,255,154,.15);
          transform: translateY(-1px);
        }
        .play-cta-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }

        .play-card-desc {
          font-size: 0.75rem;
          color: #8fa5bd;
          text-align: center;
          padding: 0 1.25rem 1rem;
          margin: 0;
        }

        .play-empty {
          text-align: center;
          padding: 4rem 1rem;
          color: #8fa5bd;
        }

        /* Features */
        .play-features {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 0.5rem;
        }
        .play-feature {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 0.2rem;
          padding: 0.65rem 0.4rem;
        }
        .play-feature span:first-child { font-size: 1.1rem; }
        .play-feature strong {
          font-family: 'Chakra Petch', sans-serif;
          font-size: 0.72rem;
          color: #00e5ff;
          font-weight: 700;
        }
        .play-feature small {
          font-size: 0.6rem;
          color: #8fa5bd;
          line-height: 1.3;
        }

        .play-spinner {
          width: 40px; height: 40px;
          border: 3px solid rgba(0,229,255,.15);
          border-top-color: #00e5ff;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
