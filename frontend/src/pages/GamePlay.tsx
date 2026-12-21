import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const MISSING_COLORS = [
  'linear-gradient(135deg, #7c3aed, #a855f7)',
  'linear-gradient(135deg, #2563eb, #3b82f6)',
  'linear-gradient(135deg, #dc2626, #ef4444)',
  'linear-gradient(135deg, #d97706, #f59e0b)',
  'linear-gradient(135deg, #059669, #10b981)',
  'linear-gradient(135deg, #e11d48, #f43f5e)',
];

const CoinIcon = ({ size = 18 }: { size?: number }) => (
  <svg viewBox="0 0 40 40" width={size} height={size} style={{ display: 'inline-block', verticalAlign: '-0.12em', filter: 'drop-shadow(0 1px 1px #5d3300)' }}>
    <circle cx="20" cy="21.5" r="17.5" fill="#965009" stroke="#512b03" strokeWidth="2" />
    <circle cx="20" cy="18.5" r="17" fill="#ffbf25" stroke="#75410a" strokeWidth="2" />
    <circle cx="20" cy="18.5" r="12.6" fill="#f8990a" stroke="#ffed77" strokeWidth="2" />
    <path d="M12 10c3-3 7-4 11-3" fill="none" stroke="#fff3a0" strokeWidth="2.7" strokeLinecap="round" />
    <path d="M21 9.5l2.2 5 5.3.5-4 3.6 1.2 5.2-4.7-2.8-4.7 2.8 1.2-5.2-4-3.6 5.3-.5z" fill="#ffe46b" stroke="#b45c06" strokeWidth="1.3" strokeLinejoin="round" />
  </svg>
);

interface WordData {
  letters: (string | null)[];
  missingIndex: number;
  options: string[];
  length: number;
}

export default function GamePlay() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { refreshUser } = useAuth();

  const sessionData = (location.state as any) || {};
  const totalWords = useRef(sessionData.totalWords || 3);
  const timePerWord = useRef(sessionData.timePerWord || 8);
  const entryFee = useRef(sessionData.entryFee || 0);

  const [currentWordIdx, setCurrentWordIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wordData, setWordData] = useState<WordData | null>(sessionData.word || null);
  const [timer, setTimer] = useState(timePerWord.current);
  const [gameStatus, setGameStatus] = useState<'playing' | 'answered' | 'won' | 'lost'>('playing');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [correctLetter, setCorrectLetter] = useState('');
  const [fullWord, setFullWord] = useState('');
  const [score, setScore] = useState(0);
  const [prizeAmount, setPrizeAmount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [showCoinAnim, setShowCoinAnim] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [missingColor] = useState(() => MISSING_COLORS[Math.floor(Math.random() * MISSING_COLORS.length)]);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const submittingRef = useRef(false);

  const submitAnswer = async (letter: string) => {
    if (submittingRef.current || gameStatus !== 'playing') return;
    submittingRef.current = true;
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }

    setLoading(true);
    setErrorMsg('');
    setSelectedOption(letter || null);

    try {
      const { data } = await api.post('/games/guess', { sessionId, guess: letter || '?' });

      setIsCorrect(data.correct);
      setCorrectLetter(data.correctLetter);
      setFullWord(data.fullWord);
      setGameStatus('answered');

      if (data.correct) {
        setCorrectCount(data.correctCount);
        const perWordPrize = Math.round((entryFee.current * 2 / totalWords.current) * 100) / 100;
        setCoinsEarned(prev => prev + perWordPrize);
        setShowCoinAnim(true);
        setTimeout(() => setShowCoinAnim(false), 1500);
      }

      if (data.status === 'won' || data.status === 'lost') {
        submittingRef.current = false;
        setTimeout(() => {
          setGameStatus(data.status);
          setScore(data.score || 0);
          setPrizeAmount(data.prizeAmount || 0);
          refreshUser();
        }, 2000);
      } else if (data.nextWord) {
        setTimeout(() => {
          setWordData(data.nextWord);
          setCurrentWordIdx(data.currentWord);
          setSelectedOption(null);
          setIsCorrect(null);
          setGameStatus('playing');
          submittingRef.current = false;
        }, 2000);
      }
    } catch (err: any) {
      const msg = err?.response?.data?.error || err.message || 'Erro ao enviar resposta';
      console.error('[GamePlay] guess error:', msg);
      setErrorMsg(msg);
      setGameStatus('playing');
      submittingRef.current = false;
    } finally {
      setLoading(false);
    }
  };

  // Timer countdown - pure, no side effects in setState
  useEffect(() => {
    if (gameStatus !== 'playing' || !wordData) return;
    setTimer(timePerWord.current);
    const id = setInterval(() => {
      setTimer((prev: number) => {
        if (prev <= 1) return 0;
        return prev - 1;
      });
    }, 1000);
    timerRef.current = id;
    return () => { clearInterval(id); timerRef.current = null; };
  }, [currentWordIdx, gameStatus, wordData]);

  // Handle timeout separately (when timer hits 0)
  useEffect(() => {
    if (timer === 0 && gameStatus === 'playing' && !submittingRef.current) {
      submitAnswer('');
    }
  }, [timer]);

  const timerProgress = (timer / timePerWord.current) * 360;
  const timerColor = timer <= 3 ? '#ff4444' : timer <= 5 ? '#fbbf24' : '#00e5ff';
  const wordLen = wordData?.length || 5;
  const gridRows = 5;
  const gridCols = wordLen + 2;
  const wordRowIdx = Math.floor(gridRows / 2);

  if (!wordData) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div className="gp-spinner" />
      </div>
    );
  }

  return (
    <div className="gp-root">
      {/* Header */}
      <div className="gp-header">
        <div className="gp-mode-label">MODO RODADA</div>
        <div className="gp-coins-display">
          Rodada: <CoinIcon size={16} /> <span>{coinsEarned.toFixed(0)}</span>
        </div>
      </div>

      <p className="gp-instruction">
        Complete <strong>{totalWords.current} palavras</strong> na rodada.
      </p>

      {/* Progress dots */}
      <div className="gp-progress">
        {Array.from({ length: totalWords.current }).map((_, i) => (
          <span key={i} className={`gp-dot ${i < correctCount ? 'correct' : i < currentWordIdx ? 'wrong' : ''}`} />
        ))}
        <b>{correctCount}/{totalWords.current} acertos</b>
      </div>

      {/* Timer */}
      <div className="gp-timer" style={{ '--progress': `${timerProgress}deg`, '--tcolor': timerColor } as any}>
        <span style={{ color: timerColor }}>{timer}</span>
      </div>

      {/* Board */}
      <div className="gp-board-frame">
        <div className="gp-board" style={{ gridTemplateColumns: `repeat(${gridCols}, 1fr)` }}>
          {Array.from({ length: gridRows * gridCols }).map((_, idx) => {
            const row = Math.floor(idx / gridCols);
            const col = idx % gridCols;
            const isWordRow = row === wordRowIdx;
            const wordStart = Math.floor((gridCols - wordLen) / 2);
            const wordCol = col - wordStart;
            const isWordCell = isWordRow && wordCol >= 0 && wordCol < wordLen;

            if (isWordCell) {
              const letter = wordData.letters[wordCol];
              const isMissing = wordCol === wordData.missingIndex;

              if (isMissing) {
                const showAnswer = gameStatus === 'answered' && correctLetter;
                return (
                  <div key={idx} className={`gp-cell gp-cell-missing ${showAnswer ? (isCorrect ? 'gp-cell-correct-answer' : 'gp-cell-wrong-answer') : ''}`}
                    style={!showAnswer ? { background: missingColor } : undefined}>
                    {showAnswer ? correctLetter : ''}
                  </div>
                );
              }

              return (
                <div key={idx} className="gp-cell gp-cell-filled">
                  {letter}
                </div>
              );
            }

            return <div key={idx} className="gp-cell gp-cell-empty" />;
          })}
        </div>
      </div>

      {/* Error */}
      {errorMsg && (
        <div style={{ width: '100%', padding: '0.6rem 1rem', borderRadius: '10px', background: 'rgba(255,68,68,.1)', border: '1px solid rgba(255,68,68,.3)', color: '#ff6b6b', fontSize: '0.82rem', marginBottom: '0.5rem', textAlign: 'center' }}>
          {errorMsg}
        </div>
      )}

      {/* Options */}
      <div className="gp-options-label">ESCOLHA UMA DAS OPÇÕES</div>
      <div className="gp-options">
        {wordData.options.map((opt) => {
          let optClass = 'gp-option';
          if (gameStatus === 'answered') {
            if (opt === correctLetter) optClass += ' gp-option-correct';
            else if (opt === selectedOption && !isCorrect) optClass += ' gp-option-wrong';
            else optClass += ' gp-option-disabled';
          }
          return (
            <button
              key={opt}
              className={optClass}
              onClick={() => submitAnswer(opt)}
              disabled={gameStatus !== 'playing' || loading}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {/* Coin animation */}
      {showCoinAnim && (
        <div className="gp-coin-anim">
          + <CoinIcon size={20} /> {Math.round(entryFee.current * 2 / totalWords.current)} no jogo
        </div>
      )}

      {/* Pricing info */}
      <div className="gp-pricing">
        <div className="gp-pricing-title">RODADA</div>
        <div className="gp-pricing-grid">
          <div className="gp-pricing-item">
            <span>Rodada</span>
            <div className="gp-pricing-val"><CoinIcon size={15} /> {entryFee.current}</div>
          </div>
          <div className="gp-pricing-item">
            <span>Recompensa</span>
            <div className="gp-pricing-val prize"><CoinIcon size={15} /> {Math.round(entryFee.current * 2)}</div>
          </div>
          <div className="gp-pricing-item">
            <span>Total</span>
            <div className="gp-pricing-val"><CoinIcon size={15} /> {coinsEarned.toFixed(0)}</div>
          </div>
        </div>
      </div>

      {/* Final result */}
      {(gameStatus === 'won' || gameStatus === 'lost') && (
        <div className="gp-modal-overlay">
          <div className="gp-modal">
            {gameStatus === 'won' ? (
              <>
                <div className="gp-modal-icon">🏆</div>
                <h2 className="gp-modal-title" style={{ color: '#45ff9a' }}>PARABÉNS!</h2>
                <p className="gp-modal-sub">Você acertou {correctCount} de {totalWords.current} palavras!</p>
              </>
            ) : (
              <>
                <div className="gp-modal-icon">😔</div>
                <h2 className="gp-modal-title" style={{ color: '#ff6b6b' }}>FIM DA RODADA</h2>
                <p className="gp-modal-sub">Você acertou {correctCount} de {totalWords.current} palavras.</p>
              </>
            )}

            <div className="gp-modal-stats">
              <div className="gp-modal-stat">
                <span className="label">Acertos</span>
                <span className="value">{correctCount}/{totalWords.current}</span>
              </div>
              {prizeAmount > 0 && (
                <div className="gp-modal-stat prize">
                  <span className="label">Prêmio</span>
                  <span className="value"><CoinIcon size={18} /> {fmt(prizeAmount)}</span>
                </div>
              )}
            </div>

            <div className="gp-modal-actions">
              <button onClick={() => navigate('/play')} className="gp-modal-btn-primary">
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
          max-width: 460px;
          margin: 0 auto;
          padding-bottom: 2rem;
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        .gp-header {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 0.5rem;
        }
        .gp-mode-label {
          font-family: 'Orbitron', sans-serif;
          font-weight: 800;
          font-size: 0.8rem;
          color: #00e5ff;
          letter-spacing: 0.1em;
        }
        .gp-coins-display {
          font-family: 'Chakra Petch', sans-serif;
          font-size: 0.85rem;
          color: #8fa5bd;
          display: flex;
          align-items: center;
          gap: 0.3rem;
        }
        .gp-coins-display span {
          font-family: 'Orbitron', sans-serif;
          font-weight: 700;
          color: #ffc27a;
        }
        .gp-instruction {
          color: #8fa5bd;
          font-size: 0.88rem;
          margin: 0 0 0.75rem;
          text-align: center;
        }
        .gp-instruction strong { color: #00e5ff; }

        /* Progress */
        .gp-progress {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          margin-bottom: 0.75rem;
          font-size: 0.8rem;
          color: #8fa5bd;
        }
        .gp-dot {
          width: 28px; height: 10px;
          border-radius: 5px;
          background: rgba(0,229,255,.12);
          transition: all 0.3s;
        }
        .gp-dot.correct {
          background: linear-gradient(90deg, #00e5ff, #45ff9a);
          box-shadow: 0 0 8px rgba(69,255,154,.4);
        }
        .gp-dot.wrong {
          background: rgba(255,68,68,.3);
        }
        .gp-progress b {
          margin-left: 0.3rem;
          font-family: 'Chakra Petch', sans-serif;
          font-weight: 600;
        }

        /* Timer */
        .gp-timer {
          width: 52px; height: 52px;
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          background: conic-gradient(var(--tcolor, #00e5ff) var(--progress, 360deg), rgba(0,229,255,.08) 0deg);
          position: relative;
          margin-bottom: 0.75rem;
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
          font-family: 'Orbitron', sans-serif;
          font-weight: 800;
          font-size: 1.2rem;
        }

        /* Board */
        .gp-board-frame {
          width: 100%;
          background: rgba(2,16,20,.7);
          border: 1px solid rgba(0,229,255,.15);
          border-radius: 16px;
          padding: 1rem;
          position: relative;
          box-shadow: 0 0 40px rgba(0,229,255,.06), inset 0 0 25px rgba(0,229,255,.03);
          margin-bottom: 1rem;
        }
        .gp-board-frame::before {
          content: '';
          position: absolute;
          inset: -1px;
          border-radius: 16px;
          padding: 1px;
          background: linear-gradient(135deg, rgba(0,229,255,.5), transparent 30%, transparent 70%, rgba(69,255,154,.35));
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }
        .gp-board {
          display: grid;
          gap: 4px;
        }
        .gp-cell {
          aspect-ratio: 1;
          border-radius: 6px;
          display: flex; align-items: center; justify-content: center;
          font-family: 'Orbitron', sans-serif;
          font-weight: 800;
          font-size: clamp(0.9rem, 4vw, 1.3rem);
          text-transform: uppercase;
          transition: all 0.3s;
        }
        .gp-cell-empty {
          background: rgba(0,229,255,.03);
          border: 1px solid rgba(0,229,255,.06);
        }
        .gp-cell-filled {
          background: rgba(0,229,255,.12);
          border: 2px solid rgba(0,229,255,.4);
          color: #d9faff;
          box-shadow: 0 0 8px rgba(0,229,255,.15);
        }
        .gp-cell-missing {
          border: 2px solid rgba(255,255,255,.2);
          color: transparent;
          animation: missingPulse 1.5s ease-in-out infinite;
        }
        .gp-cell-correct-answer {
          background: linear-gradient(135deg, #2dd47b, #45ff9a) !important;
          border-color: #45ff9a !important;
          color: #050611 !important;
          box-shadow: 0 0 15px rgba(69,255,154,.5);
          animation: correctPop 0.4s ease-out !important;
        }
        .gp-cell-wrong-answer {
          background: linear-gradient(135deg, #dc2626, #ef4444) !important;
          border-color: #ef4444 !important;
          color: #fff !important;
          box-shadow: 0 0 15px rgba(239,68,68,.5);
          animation: shake 0.4s ease-out !important;
        }
        @keyframes missingPulse {
          0%, 100% { opacity: 0.7; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.04); }
        }
        @keyframes correctPop {
          0% { transform: scale(0.8); }
          50% { transform: scale(1.15); }
          100% { transform: scale(1); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }

        /* Options */
        .gp-options-label {
          font-family: 'Orbitron', sans-serif;
          font-size: 0.65rem;
          font-weight: 700;
          letter-spacing: 0.15em;
          color: #8fa5bd;
          margin-bottom: 0.6rem;
          text-align: center;
        }
        .gp-options {
          display: flex;
          gap: 0.75rem;
          width: 100%;
          margin-bottom: 1rem;
        }
        .gp-option {
          flex: 1;
          padding: 1rem 0.5rem;
          border-radius: 12px;
          background: rgba(5,11,18,.9);
          border: 1.5px solid rgba(0,229,255,.15);
          color: #d9faff;
          font-family: 'Orbitron', sans-serif;
          font-weight: 800;
          font-size: 1.3rem;
          cursor: pointer;
          transition: all 0.2s;
          text-transform: uppercase;
          -webkit-tap-highlight-color: transparent;
        }
        .gp-option:hover:not(:disabled) {
          border-color: rgba(0,229,255,.5);
          background: rgba(0,229,255,.08);
          box-shadow: 0 0 15px rgba(0,229,255,.15);
          transform: translateY(-2px);
        }
        .gp-option:active:not(:disabled) {
          transform: scale(0.96);
        }
        .gp-option-correct {
          background: linear-gradient(135deg, rgba(45,212,123,.2), rgba(69,255,154,.15)) !important;
          border-color: #45ff9a !important;
          color: #45ff9a !important;
          box-shadow: 0 0 20px rgba(69,255,154,.3) !important;
          animation: correctPop 0.3s ease-out;
        }
        .gp-option-wrong {
          background: linear-gradient(135deg, rgba(220,38,38,.2), rgba(239,68,68,.15)) !important;
          border-color: #ef4444 !important;
          color: #ef4444 !important;
          box-shadow: 0 0 20px rgba(239,68,68,.3) !important;
          animation: shake 0.3s ease-out;
        }
        .gp-option-disabled {
          opacity: 0.3;
          cursor: not-allowed;
        }
        .gp-option:disabled { cursor: not-allowed; }

        /* Coin animation */
        .gp-coin-anim {
          display: flex;
          align-items: center;
          gap: 0.3rem;
          font-family: 'Orbitron', sans-serif;
          font-weight: 700;
          font-size: 0.9rem;
          color: #45ff9a;
          animation: coinFloat 1.5s ease-out forwards;
          margin-bottom: 0.5rem;
        }
        @keyframes coinFloat {
          0% { opacity: 0; transform: translateY(10px); }
          30% { opacity: 1; transform: translateY(-5px); }
          100% { opacity: 0; transform: translateY(-25px); }
        }

        /* Pricing */
        .gp-pricing {
          width: 100%;
          background: linear-gradient(145deg, rgba(5,11,18,.95), rgba(10,15,30,.95));
          border: 1px solid rgba(0,229,255,.12);
          border-radius: 14px;
          padding: 1rem;
          margin-bottom: 1rem;
        }
        .gp-pricing-title {
          font-family: 'Orbitron', sans-serif;
          font-weight: 800;
          font-size: 0.7rem;
          color: #00e5ff;
          letter-spacing: 0.15em;
          margin-bottom: 0.75rem;
        }
        .gp-pricing-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 0.5rem;
        }
        .gp-pricing-item {
          background: rgba(0,229,255,.03);
          border: 1px solid rgba(0,229,255,.08);
          border-radius: 10px;
          padding: 0.65rem 0.5rem;
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }
        .gp-pricing-item > span {
          font-weight: 600;
          font-size: 0.75rem;
          color: #8fa5bd;
          font-family: 'Chakra Petch', sans-serif;
        }
        .gp-pricing-val {
          display: flex;
          align-items: center;
          gap: 0.3rem;
          font-family: 'Orbitron', sans-serif;
          font-weight: 700;
          font-size: 0.9rem;
          color: #ffc27a;
        }
        .gp-pricing-val.prize { color: #45ff9a; }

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
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .gp-modal {
          background: linear-gradient(145deg, #0a0f1e, #111827);
          border: 1px solid rgba(0,229,255,.2);
          border-radius: 20px;
          padding: 2rem 1.5rem;
          max-width: 340px;
          width: 100%;
          text-align: center;
          box-shadow: 0 0 60px rgba(0,229,255,.1);
          animation: modalSlideUp 0.4s ease-out;
        }
        @keyframes modalSlideUp {
          from { opacity: 0; transform: translateY(30px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .gp-modal-icon { font-size: 3.5rem; margin-bottom: 0.5rem; }
        .gp-modal-title {
          font-family: 'Orbitron', sans-serif;
          font-weight: 800;
          font-size: 1.4rem;
          margin: 0 0 0.3rem;
          letter-spacing: 0.05em;
        }
        .gp-modal-sub {
          color: #8892b0;
          font-size: 0.9rem;
          margin: 0 0 1rem;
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
        .gp-modal-stat .label { color: #8892b0; font-size: 0.85rem; }
        .gp-modal-stat .value {
          font-family: 'Orbitron', sans-serif;
          font-weight: 700;
          color: #e6f1ff;
          display: flex; align-items: center; gap: 0.35rem;
        }
        .gp-modal-stat.prize {
          border-color: rgba(69,255,154,.2);
          background: rgba(69,255,154,.05);
        }
        .gp-modal-stat.prize .label { color: #45ff9a; font-weight: 600; }
        .gp-modal-stat.prize .value { color: #45ff9a; }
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
          transition: all 0.3s;
          text-transform: uppercase;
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
        .gp-modal-btn-secondary:hover { background: rgba(0,229,255,.08); }
        .gp-spinner {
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
