import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

interface TileResult {
  letter: string;
  status: 'correct' | 'present' | 'absent';
}

interface GuessEntry {
  guess: string;
  result: TileResult[];
}

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ç'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', '⌫'],
];

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const CoinIcon = ({ size = 20 }: { size?: number }) => (
  <svg viewBox="0 0 40 40" width={size} height={size} style={{ display: 'inline-block', filter: 'drop-shadow(0 1px 1px #5d3300)' }}>
    <circle cx="20" cy="21.5" r="17.5" fill="#965009" stroke="#512b03" strokeWidth="2" />
    <circle cx="20" cy="18.5" r="17" fill="#ffbf25" stroke="#75410a" strokeWidth="2" />
    <circle cx="20" cy="18.5" r="12.6" fill="#f8990a" stroke="#ffed77" strokeWidth="2" />
    <path d="M12 10c3-3 7-4 11-3" fill="none" stroke="#fff3a0" strokeWidth="2.7" strokeLinecap="round" />
    <path d="M21 9.5l2.2 5 5.3.5-4 3.6 1.2 5.2-4.7-2.8-4.7 2.8 1.2-5.2-4-3.6 5.3-.5z" fill="#ffe46b" stroke="#b45c06" strokeWidth="1.3" strokeLinejoin="round" />
  </svg>
);

export default function GamePlay() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { refreshUser } = useAuth();

  const sessionData = (location.state as any) || {};
  const [wordLength] = useState<number>(sessionData.wordLength || 5);
  const [maxAttempts] = useState<number>(sessionData.maxAttempts || 6);
  const [timeLimit] = useState<number>(sessionData.timeLimit || 0);

  const [guesses, setGuesses] = useState<GuessEntry[]>([]);
  const [currentGuess, setCurrentGuess] = useState('');
  const [gameStatus, setGameStatus] = useState<'playing' | 'won' | 'lost' | 'expired'>('playing');
  const [keyboardState, setKeyboardState] = useState<Record<string, 'correct' | 'present' | 'absent'>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [score, setScore] = useState(0);
  const [prizeAmount, setPrizeAmount] = useState(0);
  const [revealedWord, setRevealedWord] = useState('');
  const [timer, setTimer] = useState(timeLimit);
  const [shakeRow, setShakeRow] = useState(false);
  const [flipRow, setFlipRow] = useState(-1);

  const startTime = useRef(Date.now());

  useEffect(() => {
    if (timeLimit <= 0 || gameStatus !== 'playing') return;
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime.current) / 1000);
      const remaining = Math.max(0, timeLimit - elapsed);
      setTimer(remaining);
      if (remaining <= 0) {
        setGameStatus('expired');
        clearInterval(interval);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLimit, gameStatus]);

  const updateKeyboard = useCallback((result: TileResult[]) => {
    setKeyboardState((prev) => {
      const next = { ...prev };
      for (const tile of result) {
        const letter = tile.letter.toUpperCase();
        const current = next[letter];
        if (tile.status === 'correct') {
          next[letter] = 'correct';
        } else if (tile.status === 'present' && current !== 'correct') {
          next[letter] = 'present';
        } else if (!current) {
          next[letter] = tile.status;
        }
      }
      return next;
    });
  }, []);

  const submitGuess = useCallback(async () => {
    if (currentGuess.length !== wordLength || loading || gameStatus !== 'playing') return;

    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/games/guess', { sessionId, guess: currentGuess });
      const entry: GuessEntry = { guess: data.guess, result: data.result };
      setFlipRow(guesses.length);
      setGuesses((prev) => [...prev, entry]);
      updateKeyboard(data.result);
      setCurrentGuess('');

      setTimeout(() => setFlipRow(-1), 600);

      if (data.status === 'won') {
        setTimeout(() => {
          setGameStatus('won');
          setScore(data.score);
          setPrizeAmount(data.prizeAmount);
          setRevealedWord(data.word || '');
          refreshUser();
        }, 700);
      } else if (data.status === 'lost' || data.status === 'expired') {
        setTimeout(() => {
          setGameStatus(data.status);
          setRevealedWord(data.word || '');
        }, 700);
      }
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Erro ao enviar tentativa';
      setError(msg);
      setShakeRow(true);
      setTimeout(() => { setShakeRow(false); setError(''); }, 2000);
    } finally {
      setLoading(false);
    }
  }, [currentGuess, wordLength, loading, gameStatus, sessionId, updateKeyboard, refreshUser, guesses.length]);

  const handleKeyPress = useCallback(
    (key: string) => {
      if (gameStatus !== 'playing') return;
      if (key === 'ENTER') {
        submitGuess();
      } else if (key === '⌫' || key === 'BACKSPACE') {
        setCurrentGuess((prev) => prev.slice(0, -1));
        setError('');
      } else if (/^[A-ZÇ]$/.test(key) && currentGuess.length < wordLength) {
        setCurrentGuess((prev) => prev + key);
        setError('');
      }
    },
    [gameStatus, currentGuess, wordLength, submitGuess]
  );

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key.toUpperCase();
      if (key === 'ENTER' || key === 'BACKSPACE') handleKeyPress(key);
      else if (/^[A-ZÇ]$/.test(key)) handleKeyPress(key);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleKeyPress]);

  const timerProgress = timeLimit > 0 ? (timer / timeLimit) * 360 : 360;
  const timerColor = timer <= 10 ? '#ff4444' : timer <= 30 ? '#fbbf24' : '#00e5ff';

  return (
    <div className="gp-root">
      {/* Timer */}
      {timeLimit > 0 && gameStatus === 'playing' && (
        <div className="gp-timer-wrap">
          <div className="gp-timer" style={{ '--progress': `${timerProgress}deg`, '--timer-color': timerColor } as any}>
            <span>{timer}</span>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="gp-error">
          {error}
        </div>
      )}

      {/* Board Frame */}
      <div className="gp-board-frame">
        <div className="gp-board">
          {Array.from({ length: maxAttempts }).map((_, ri) => {
            const isGuessed = ri < guesses.length;
            const isCurrent = ri === guesses.length && gameStatus === 'playing';
            const isFlipping = ri === flipRow;

            return (
              <div key={ri} className={`gp-row ${shakeRow && isCurrent ? 'gp-shake' : ''}`}>
                {Array.from({ length: wordLength }).map((_, ci) => {
                  let letter = '';
                  let statusClass = 'gp-cell-empty';

                  if (isGuessed) {
                    letter = guesses[ri].result[ci].letter;
                    statusClass = `gp-cell-${guesses[ri].result[ci].status}`;
                  } else if (isCurrent) {
                    letter = currentGuess[ci] || '';
                    statusClass = letter ? 'gp-cell-active' : 'gp-cell-empty';
                  }

                  return (
                    <div
                      key={ci}
                      className={`gp-cell ${statusClass} ${isFlipping ? 'gp-flip' : ''} ${isCurrent && letter ? 'gp-pop' : ''}`}
                      style={isFlipping ? { animationDelay: `${ci * 0.1}s` } : undefined}
                    >
                      <span>{letter}</span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Keyboard */}
      <div className="gp-keyboard">
        {KEYBOARD_ROWS.map((row, ri) => (
          <div key={ri} className="gp-kb-row">
            {row.map((key) => {
              const st = keyboardState[key];
              const isWide = key === 'ENTER' || key === '⌫';
              return (
                <button
                  key={key}
                  onClick={() => handleKeyPress(key)}
                  disabled={gameStatus !== 'playing'}
                  className={`gp-key ${st ? `gp-key-${st}` : ''} ${isWide ? 'gp-key-wide' : ''}`}
                >
                  {key}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Result Modal */}
      {gameStatus !== 'playing' && (
        <div className="gp-modal-overlay">
          <div className="gp-modal">
            {gameStatus === 'won' ? (
              <>
                <div className="gp-modal-confetti">
                  {Array.from({ length: 20 }).map((_, i) => (
                    <div key={i} className="gp-confetti-piece" style={{ '--x': `${Math.random() * 100}%`, '--delay': `${Math.random() * 0.5}s`, '--color': ['#00e5ff', '#45ff9a', '#fbbf24', '#ff6b6b', '#a78bfa'][i % 5] } as any} />
                  ))}
                </div>
                <div className="gp-modal-icon gp-modal-win">🏆</div>
                <h2 className="gp-modal-title" style={{ color: '#45ff9a' }}>PARABÉNS!</h2>
                <p className="gp-modal-sub">Você acertou a palavra!</p>
                <p className="gp-modal-word">{revealedWord}</p>
                <div className="gp-modal-stats">
                  <div className="gp-modal-stat">
                    <span className="label">Pontuação</span>
                    <span className="value">{score}</span>
                  </div>
                  <div className="gp-modal-stat">
                    <span className="label">Tentativas</span>
                    <span className="value">{guesses.length}/{maxAttempts}</span>
                  </div>
                  {prizeAmount > 0 && (
                    <div className="gp-modal-stat prize">
                      <span className="label">Prêmio</span>
                      <span className="value"><CoinIcon size={18} /> {fmt(prizeAmount)}</span>
                    </div>
                  )}
                </div>
              </>
            ) : gameStatus === 'expired' ? (
              <>
                <div className="gp-modal-icon">⏰</div>
                <h2 className="gp-modal-title" style={{ color: '#fbbf24' }}>TEMPO ESGOTADO!</h2>
                <p className="gp-modal-sub">A palavra era:</p>
                <p className="gp-modal-word">{revealedWord}</p>
              </>
            ) : (
              <>
                <div className="gp-modal-icon">😔</div>
                <h2 className="gp-modal-title" style={{ color: '#ff6b6b' }}>NÃO FOI DESSA VEZ!</h2>
                <p className="gp-modal-sub">A palavra era:</p>
                <p className="gp-modal-word">{revealedWord}</p>
              </>
            )}

            <div className="gp-modal-actions">
              <button onClick={() => navigate('/play')} className="gp-modal-btn-primary">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" /></svg>
                Jogar novamente
              </button>
              <button onClick={() => navigate('/dashboard')} className="gp-modal-btn-secondary">
                Voltar ao início
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .gp-root {
          max-width: 420px;
          margin: 0 auto;
          padding-bottom: 1rem;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.75rem;
        }

        /* Timer */
        .gp-timer-wrap { margin-bottom: 0.25rem; }
        .gp-timer {
          width: 56px; height: 56px;
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-family: 'Orbitron', sans-serif;
          font-weight: 800;
          font-size: 1.3rem;
          color: var(--timer-color, #00e5ff);
          background: conic-gradient(var(--timer-color, #00e5ff) var(--progress, 360deg), rgba(0,229,255,.08) 0deg);
          position: relative;
          animation: ${''} timerPulse 1s ease-in-out infinite;
        }
        .gp-timer::before {
          content: '';
          position: absolute;
          inset: 4px;
          border-radius: 50%;
          background: #050b12;
        }
        .gp-timer span {
          position: relative;
          z-index: 1;
        }
        @keyframes timerPulse {
          0%, 100% { box-shadow: 0 0 10px rgba(0,229,255,.3); }
          50% { box-shadow: 0 0 20px rgba(0,229,255,.5); }
        }

        /* Error */
        .gp-error {
          padding: 0.5rem 1rem;
          border-radius: 8px;
          background: rgba(255,68,68,.1);
          border: 1px solid rgba(255,68,68,.2);
          color: #ff6b6b;
          font-size: 0.82rem;
          text-align: center;
          animation: fadeSlideDown 0.3s ease-out;
        }
        @keyframes fadeSlideDown {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* Board Frame */
        .gp-board-frame {
          background: rgba(2,16,20,.7);
          border: 1px solid rgba(0,229,255,.15);
          border-radius: 16px;
          padding: 1rem;
          position: relative;
          box-shadow: 0 0 30px rgba(0,229,255,.05), inset 0 0 20px rgba(0,229,255,.03);
          width: 100%;
          max-width: 360px;
        }
        .gp-board-frame::before {
          content: '';
          position: absolute;
          inset: -1px;
          border-radius: 16px;
          padding: 1px;
          background: linear-gradient(135deg, rgba(0,229,255,.4), transparent 30%, transparent 70%, rgba(69,255,154,.3));
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }

        .gp-board {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
        }

        .gp-row {
          display: flex;
          gap: 6px;
        }
        .gp-shake {
          animation: shake 0.5s ease-in-out;
        }

        .gp-cell {
          width: clamp(2.5rem, 13vw, 3.5rem);
          height: clamp(2.5rem, 13vw, 3.5rem);
          display: flex; align-items: center; justify-content: center;
          font-family: 'Orbitron', sans-serif;
          font-weight: 800;
          font-size: clamp(1rem, 4.5vw, 1.4rem);
          text-transform: uppercase;
          border-radius: 8px;
          border: 2px solid;
          transition: all 0.15s ease;
          position: relative;
        }
        .gp-cell-empty {
          background: rgba(0,229,255,.02);
          border-color: rgba(0,229,255,.1);
          color: #4a5568;
        }
        .gp-cell-active {
          background: rgba(0,229,255,.06);
          border-color: rgba(0,229,255,.5);
          color: #e6f1ff;
          box-shadow: 0 0 10px rgba(0,229,255,.15);
        }
        .gp-cell-correct {
          background: linear-gradient(135deg, #2dd47b, #45ff9a);
          border-color: #45ff9a;
          color: #050611;
          box-shadow: 0 0 12px rgba(69,255,154,.35);
        }
        .gp-cell-present {
          background: linear-gradient(135deg, #e5a200, #fbbf24);
          border-color: #fbbf24;
          color: #050611;
          box-shadow: 0 0 12px rgba(251,191,36,.3);
        }
        .gp-cell-absent {
          background: rgba(20,25,45,.9);
          border-color: rgba(40,50,80,.8);
          color: #4a5568;
        }

        .gp-pop {
          animation: cellPop 0.1s ease-out;
        }
        .gp-flip {
          animation: cellFlip 0.5s ease-in-out both;
        }

        @keyframes cellPop {
          0% { transform: scale(0.9); }
          50% { transform: scale(1.08); }
          100% { transform: scale(1); }
        }
        @keyframes cellFlip {
          0% { transform: rotateX(0deg); }
          50% { transform: rotateX(90deg); }
          100% { transform: rotateX(0deg); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }

        /* Keyboard */
        .gp-keyboard {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 5px;
          width: 100%;
          max-width: 400px;
          padding: 0 0.25rem;
        }
        .gp-kb-row {
          display: flex;
          gap: 4px;
          width: 100%;
          justify-content: center;
        }
        .gp-key {
          height: 48px;
          min-width: clamp(1.8rem, 8.5vw, 2.5rem);
          border: none;
          border-radius: 8px;
          background: rgba(0,229,255,.08);
          color: #ccd6f6;
          font-family: 'Chakra Petch', sans-serif;
          font-weight: 700;
          font-size: 0.9rem;
          text-transform: uppercase;
          cursor: pointer;
          transition: all 0.12s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          -webkit-tap-highlight-color: transparent;
          user-select: none;
        }
        .gp-key:active {
          transform: scale(0.93);
          background: rgba(0,229,255,.18);
        }
        .gp-key-wide {
          min-width: 0;
          padding: 0 0.65rem;
          font-size: 0.72rem;
          letter-spacing: 0.05em;
          flex: 1.5;
        }
        .gp-key-correct {
          background: linear-gradient(135deg, #2dd47b, #45ff9a);
          color: #050611;
          box-shadow: 0 0 8px rgba(69,255,154,.3);
        }
        .gp-key-present {
          background: linear-gradient(135deg, #e5a200, #fbbf24);
          color: #050611;
          box-shadow: 0 0 8px rgba(251,191,36,.2);
        }
        .gp-key-absent {
          background: rgba(20,25,45,.8);
          color: #4a5568;
        }
        .gp-key:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        /* Modal */
        .gp-modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(5,6,17,.88);
          backdrop-filter: blur(12px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 50;
          padding: 1rem;
          animation: fadeIn 0.3s ease-out;
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .gp-modal {
          background: linear-gradient(145deg, #0a0f1e, #111827);
          border: 1px solid rgba(0,229,255,.2);
          border-radius: 20px;
          padding: 2rem 1.5rem;
          max-width: 340px;
          width: 100%;
          text-align: center;
          box-shadow: 0 0 60px rgba(0,229,255,.1);
          position: relative;
          overflow: hidden;
          animation: modalSlideUp 0.4s ease-out;
        }
        @keyframes modalSlideUp {
          from { opacity: 0; transform: translateY(30px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .gp-modal-icon {
          font-size: 3.5rem;
          margin-bottom: 0.5rem;
        }
        .gp-modal-win {
          animation: bounce 0.6s ease-out;
        }
        @keyframes bounce {
          0% { transform: scale(0); }
          50% { transform: scale(1.3); }
          70% { transform: scale(0.9); }
          100% { transform: scale(1); }
        }
        .gp-modal-title {
          font-family: 'Orbitron', sans-serif;
          font-weight: 800;
          font-size: 1.5rem;
          margin: 0 0 0.3rem;
          letter-spacing: 0.05em;
        }
        .gp-modal-sub {
          color: #8892b0;
          font-size: 0.9rem;
          margin: 0 0 0.25rem;
        }
        .gp-modal-word {
          font-family: 'Orbitron', sans-serif;
          font-weight: 800;
          font-size: 1.8rem;
          color: #e6f1ff;
          margin: 0.25rem 0 1rem;
          letter-spacing: 0.15em;
        }
        .gp-modal-stats {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          margin-bottom: 1.25rem;
        }
        .gp-modal-stat {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.65rem 0.85rem;
          border-radius: 10px;
          background: rgba(0,229,255,.04);
          border: 1px solid rgba(0,229,255,.1);
        }
        .gp-modal-stat .label {
          color: #8892b0;
          font-size: 0.85rem;
        }
        .gp-modal-stat .value {
          font-family: 'Orbitron', sans-serif;
          font-weight: 700;
          color: #e6f1ff;
          display: flex;
          align-items: center;
          gap: 0.35rem;
        }
        .gp-modal-stat.prize {
          border-color: rgba(69,255,154,.2);
          background: rgba(69,255,154,.05);
        }
        .gp-modal-stat.prize .label {
          color: #45ff9a;
          font-weight: 600;
        }
        .gp-modal-stat.prize .value {
          color: #45ff9a;
        }

        .gp-modal-actions {
          display: flex;
          flex-direction: column;
          gap: 0.6rem;
        }
        .gp-modal-btn-primary {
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
          text-transform: uppercase;
          letter-spacing: 0.03em;
        }
        .gp-modal-btn-primary:hover {
          box-shadow: 0 0 25px rgba(0,229,255,.4);
          transform: translateY(-1px);
        }
        .gp-modal-btn-secondary {
          width: 100%;
          padding: 0.75rem;
          border-radius: 12px;
          background: transparent;
          border: 1px solid rgba(0,229,255,.25);
          color: #00e5ff;
          font-family: 'Chakra Petch', sans-serif;
          font-weight: 600;
          font-size: 0.85rem;
          cursor: pointer;
          transition: all 0.2s;
        }
        .gp-modal-btn-secondary:hover {
          background: rgba(0,229,255,.08);
        }

        /* Confetti */
        .gp-modal-confetti {
          position: absolute;
          inset: 0;
          overflow: hidden;
          pointer-events: none;
        }
        .gp-confetti-piece {
          position: absolute;
          top: -10px;
          left: var(--x, 50%);
          width: 8px;
          height: 8px;
          background: var(--color, #00e5ff);
          border-radius: 2px;
          animation: confettiFall 1.5s ease-in var(--delay, 0s) forwards;
        }
        @keyframes confettiFall {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(400px) rotate(720deg); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
