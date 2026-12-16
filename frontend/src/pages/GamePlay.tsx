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

  // Timer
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

  // Physical keyboard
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

  // Build grid rows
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

  const tileClass = (status?: string) => {
    switch (status) {
      case 'correct': return 'game-tile game-tile-correct';
      case 'present': return 'game-tile game-tile-present';
      case 'absent': return 'game-tile game-tile-absent';
      case 'active': return 'game-tile game-tile-active';
      default: return 'game-tile game-tile-empty';
    }
  };

  const keyClass = (key: string) => {
    const st = keyboardState[key];
    if (st === 'correct') return 'keyboard-key keyboard-key-correct';
    if (st === 'present') return 'keyboard-key keyboard-key-present';
    if (st === 'absent') return 'keyboard-key keyboard-key-absent';
    return 'keyboard-key keyboard-key-default';
  };

  return (
    <div className="max-w-lg mx-auto pb-8">
      {/* Timer */}
      {timeLimit > 0 && gameStatus === 'playing' && (
        <div className={`text-center mb-4 text-2xl font-mono font-bold ${timer <= 10 ? 'text-red-500 animate-pulse' : 'text-gray-700'}`}>
          {formatTime(timer)}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-50 text-red-600 text-center px-4 py-2 rounded-lg mb-4 text-sm font-medium">
          {error}
        </div>
      )}

      {/* Grid */}
      <div className="flex flex-col items-center gap-1.5 mb-6">
        {rows.map((row, ri) => (
          <div
            key={ri}
            className={`flex gap-1.5 ${row.animate ? 'animate-[shake_0.5s_ease-in-out]' : ''}`}
          >
            {row.letters.map((cell, ci) => (
              <div key={ci} className={tileClass(cell.status)}>
                {cell.letter}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Keyboard */}
      <div className="flex flex-col items-center gap-1.5">
        {KEYBOARD_ROWS.map((row, ri) => (
          <div key={ri} className="flex gap-1">
            {row.map((key) => (
              <button
                key={key}
                onClick={() => handleKeyPress(key)}
                className={`${keyClass(key)} ${key === 'ENTER' || key === '⌫' ? 'px-4 text-xs' : 'min-w-[2rem] sm:min-w-[2.5rem]'}`}
                disabled={gameStatus !== 'playing'}
              >
                {key}
              </button>
            ))}
          </div>
        ))}
      </div>

      {/* Result Modal */}
      {gameStatus !== 'playing' && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 max-w-sm w-full text-center shadow-2xl">
            {gameStatus === 'won' ? (
              <>
                <div className="text-5xl mb-4">🎉</div>
                <h2 className="text-2xl font-bold text-green-600 mb-2">Parabéns!</h2>
                <p className="text-gray-600 mb-1">Você acertou a palavra!</p>
                <p className="text-3xl font-bold text-gray-900 mb-1">{revealedWord}</p>
                <div className="bg-gray-50 rounded-lg p-4 my-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Pontuação</span>
                    <span className="font-bold">{score}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Tentativas</span>
                    <span className="font-bold">{guesses.length}/{maxAttempts}</span>
                  </div>
                  {prizeAmount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span className="font-medium">Prêmio</span>
                      <span className="font-bold">{formatMoney(prizeAmount)}</span>
                    </div>
                  )}
                </div>
              </>
            ) : gameStatus === 'expired' ? (
              <>
                <div className="text-5xl mb-4">⏰</div>
                <h2 className="text-2xl font-bold text-orange-600 mb-2">Tempo esgotado!</h2>
                <p className="text-gray-600 mb-1">A palavra era:</p>
                <p className="text-3xl font-bold text-gray-900 mb-4">{revealedWord}</p>
              </>
            ) : (
              <>
                <div className="text-5xl mb-4">😔</div>
                <h2 className="text-2xl font-bold text-red-600 mb-2">Não foi dessa vez!</h2>
                <p className="text-gray-600 mb-1">A palavra era:</p>
                <p className="text-3xl font-bold text-gray-900 mb-4">{revealedWord}</p>
              </>
            )}

            <div className="flex gap-3 mt-4">
              <button onClick={() => navigate('/play')} className="btn-primary flex-1">
                Jogar novamente
              </button>
              <button onClick={() => navigate('/dashboard')} className="btn-secondary flex-1">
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
      `}</style>
    </div>
  );
}
