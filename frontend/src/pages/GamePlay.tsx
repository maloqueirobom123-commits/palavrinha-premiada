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

export default function GamePlay() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { refreshUser } = useAuth();

  const sessionData = (location.state as any) || {};
  const [wordLength, setWordLength] = useState<number>(sessionData.wordLength || 5);
  const [maxAttempts, setMaxAttempts] = useState<number>(sessionData.maxAttempts || 6);
  const [timeLimit, setTimeLimit] = useState<number>(sessionData.timeLimit || 0);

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
      setGuesses((prev) => [...prev, entry]);
      updateKeyboard(data.result);
      setCurrentGuess('');

      if (data.status === 'won') {
        setGameStatus('won');
        setScore(data.score);
        setPrizeAmount(data.prizeAmount);
        setRevealedWord(data.word || '');
        refreshUser();
      } else if (data.status === 'lost' || data.status === 'expired') {
        setGameStatus(data.status);
        setRevealedWord(data.word || '');
      }
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Erro ao enviar tentativa';
      setError(msg);
      setShakeRow(true);
      setTimeout(() => setShakeRow(false), 600);
    } finally {
      setLoading(false);
    }
  }, [currentGuess, wordLength, loading, gameStatus, sessionId, updateKeyboard, refreshUser]);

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
      if (key === 'ENTER' || key === 'BACKSPACE') {
        handleKeyPress(key);
      } else if (/^[A-ZÇ]$/.test(key)) {
        handleKeyPress(key);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleKeyPress]);

  const formatMoney = (v: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  const rows: Array<{ letters: Array<{ letter: string; status?: string }>; animate: boolean }> = [];
  for (let i = 0; i < maxAttempts; i++) {
    if (i < guesses.length) {
      rows.push({
        letters: guesses[i].result.map((r) => ({ letter: r.letter, status: r.status })),
        animate: false,
      });
    } else if (i === guesses.length && gameStatus === 'playing') {
      const letters = [];
      for (let j = 0; j < wordLength; j++) {
        letters.push({ letter: currentGuess[j] || '', status: currentGuess[j] ? 'active' : 'empty' });
      }
      rows.push({ letters, animate: shakeRow });
    } else {
      rows.push({
        letters: Array.from({ length: wordLength }, () => ({ letter: '', status: 'empty' })),
        animate: false,
      });
    }
  }

  const tileStyle = (status?: string): React.CSSProperties => {
    const base: React.CSSProperties = {
      width: 'clamp(2.5rem, 12vw, 3.5rem)',
      height: 'clamp(2.5rem, 12vw, 3.5rem)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'Orbitron, sans-serif',
      fontWeight: 700,
      fontSize: 'clamp(1rem, 4vw, 1.4rem)',
      textTransform: 'uppercase',
      borderRadius: '0.375rem',
      transition: 'all .3s ease',
      border: '2px solid',
    };
    switch (status) {
      case 'correct':
        return { ...base, background: '#45ff9a', color: '#050611', borderColor: '#45ff9a', boxShadow: '0 0 10px rgba(69,255,154,.4)' };
      case 'present':
        return { ...base, background: '#fbbf24', color: '#050611', borderColor: '#fbbf24', boxShadow: '0 0 10px rgba(251,191,36,.3)' };
      case 'absent':
        return { ...base, background: '#1a1f35', color: '#4a5568', borderColor: '#2a3050' };
      case 'active':
        return { ...base, background: 'transparent', color: '#e6f1ff', borderColor: '#00e5ff', boxShadow: '0 0 8px rgba(0,229,255,.2)' };
      default:
        return { ...base, background: 'transparent', color: '#4a5568', borderColor: 'rgba(0,229,255,.15)' };
    }
  };

  const keyStyle = (key: string): React.CSSProperties => {
    const st = keyboardState[key];
    const base: React.CSSProperties = {
      height: '2.8rem',
      borderRadius: '0.375rem',
      fontWeight: 600,
      fontSize: '0.85rem',
      fontFamily: 'Chakra Petch, sans-serif',
      border: 'none',
      cursor: 'pointer',
      transition: 'all .15s ease',
      textTransform: 'uppercase',
    };
    if (st === 'correct') return { ...base, background: '#45ff9a', color: '#050611' };
    if (st === 'present') return { ...base, background: '#fbbf24', color: '#050611' };
    if (st === 'absent') return { ...base, background: '#1a1f35', color: '#4a5568' };
    return { ...base, background: 'rgba(0,229,255,.12)', color: '#ccd6f6' };
  };

  return (
    <div style={{maxWidth:'30rem',margin:'0 auto',paddingBottom:'2rem'}}>
      {timeLimit > 0 && gameStatus === 'playing' && (
        <div style={{
          textAlign:'center',marginBottom:'1rem',fontSize:'1.5rem',fontFamily:'Orbitron,sans-serif',fontWeight:700,
          color: timer <= 10 ? '#ff4444' : '#00e5ff',
          animation: timer <= 10 ? 'pulse 1s infinite' : 'none',
        }}>
          {formatTime(timer)}
        </div>
      )}

      {error && (
        <div className="cyber-auth-error" style={{textAlign:'center',marginBottom:'1rem'}}>
          {error}
        </div>
      )}

      <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:'0.4rem',marginBottom:'1.5rem'}}>
        {rows.map((row, ri) => (
          <div
            key={ri}
            style={{display:'flex',gap:'0.4rem',animation: row.animate ? 'shake 0.5s ease-in-out' : 'none'}}
          >
            {row.letters.map((cell, ci) => (
              <div key={ci} style={tileStyle(cell.status)}>
                {cell.letter}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:'0.35rem'}}>
        {KEYBOARD_ROWS.map((row, ri) => (
          <div key={ri} style={{display:'flex',gap:'0.25rem'}}>
            {row.map((key) => (
              <button
                key={key}
                onClick={() => handleKeyPress(key)}
                style={{
                  ...keyStyle(key),
                  ...(key === 'ENTER' || key === '⌫'
                    ? {padding:'0 0.8rem',fontSize:'0.7rem',letterSpacing:'.05em'}
                    : {minWidth:'clamp(1.8rem,8vw,2.5rem)'}),
                }}
                disabled={gameStatus !== 'playing'}
              >
                {key}
              </button>
            ))}
          </div>
        ))}
      </div>

      {gameStatus !== 'playing' && (
        <div style={{position:'fixed',inset:0,background:'rgba(5,6,17,.85)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:50,padding:'1rem',backdropFilter:'blur(8px)'}}>
          <div style={{
            background:'linear-gradient(145deg,#0a0f1e,#111827)',
            border:'1px solid rgba(0,229,255,.2)',
            borderRadius:'1rem',
            padding:'2rem',
            maxWidth:'22rem',
            width:'100%',
            textAlign:'center',
            boxShadow:'0 0 40px rgba(0,229,255,.1)',
          }}>
            {gameStatus === 'won' ? (
              <>
                <div style={{fontSize:'3rem',marginBottom:'0.75rem'}}>&#127881;</div>
                <h2 style={{fontFamily:'Orbitron,sans-serif',fontSize:'1.5rem',fontWeight:700,color:'#45ff9a',marginBottom:'0.5rem'}}>Parabens!</h2>
                <p style={{color:'#8892b0',marginBottom:'0.25rem'}}>Voce acertou a palavra!</p>
                <p style={{fontFamily:'Orbitron,sans-serif',fontSize:'1.75rem',fontWeight:700,color:'#e6f1ff',marginBottom:'0.25rem'}}>{revealedWord}</p>
                <div style={{background:'rgba(0,229,255,.06)',border:'1px solid rgba(0,229,255,.1)',borderRadius:'0.75rem',padding:'1rem',margin:'1rem 0'}}>
                  <div style={{display:'flex',justifyContent:'space-between',marginBottom:'0.5rem'}}>
                    <span style={{color:'#8892b0',fontSize:'0.875rem'}}>Pontuacao</span>
                    <span style={{fontFamily:'Orbitron,sans-serif',fontWeight:700,color:'#e6f1ff'}}>{score}</span>
                  </div>
                  <div style={{display:'flex',justifyContent:'space-between',marginBottom: prizeAmount > 0 ? '0.5rem' : 0}}>
                    <span style={{color:'#8892b0',fontSize:'0.875rem'}}>Tentativas</span>
                    <span style={{fontFamily:'Orbitron,sans-serif',fontWeight:700,color:'#e6f1ff'}}>{guesses.length}/{maxAttempts}</span>
                  </div>
                  {prizeAmount > 0 && (
                    <div style={{display:'flex',justifyContent:'space-between'}}>
                      <span style={{color:'#45ff9a',fontWeight:600,fontSize:'0.875rem'}}>Premio</span>
                      <span style={{fontFamily:'Orbitron,sans-serif',fontWeight:700,color:'#45ff9a'}}>{formatMoney(prizeAmount)}</span>
                    </div>
                  )}
                </div>
              </>
            ) : gameStatus === 'expired' ? (
              <>
                <div style={{fontSize:'3rem',marginBottom:'0.75rem'}}>&#9200;</div>
                <h2 style={{fontFamily:'Orbitron,sans-serif',fontSize:'1.5rem',fontWeight:700,color:'#fbbf24',marginBottom:'0.5rem'}}>Tempo esgotado!</h2>
                <p style={{color:'#8892b0',marginBottom:'0.25rem'}}>A palavra era:</p>
                <p style={{fontFamily:'Orbitron,sans-serif',fontSize:'1.75rem',fontWeight:700,color:'#e6f1ff',marginBottom:'1rem'}}>{revealedWord}</p>
              </>
            ) : (
              <>
                <div style={{fontSize:'3rem',marginBottom:'0.75rem'}}>&#128532;</div>
                <h2 style={{fontFamily:'Orbitron,sans-serif',fontSize:'1.5rem',fontWeight:700,color:'#ff4444',marginBottom:'0.5rem'}}>Nao foi dessa vez!</h2>
                <p style={{color:'#8892b0',marginBottom:'0.25rem'}}>A palavra era:</p>
                <p style={{fontFamily:'Orbitron,sans-serif',fontSize:'1.75rem',fontWeight:700,color:'#e6f1ff',marginBottom:'1rem'}}>{revealedWord}</p>
              </>
            )}

            <div style={{display:'flex',gap:'0.75rem',marginTop:'1rem'}}>
              <button onClick={() => navigate('/play')} className="cyber-auth-btn" style={{flex:1,padding:'0.7rem 1rem'}}>
                Jogar novamente
              </button>
              <button onClick={() => navigate('/dashboard')} style={{
                flex:1,padding:'0.7rem 1rem',borderRadius:'0.5rem',
                background:'transparent',border:'1px solid rgba(0,229,255,.3)',
                color:'#00e5ff',fontFamily:'Chakra Petch,sans-serif',fontWeight:600,
                cursor:'pointer',transition:'all .2s',fontSize:'0.875rem',
              }}
                onMouseEnter={e=>(e.currentTarget as HTMLElement).style.background='rgba(0,229,255,.1)'}
                onMouseLeave={e=>(e.currentTarget as HTMLElement).style.background='transparent'}
              >
                Voltar
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
}
