import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const difficultyLabels: Record<string, string> = { easy: 'Facil', medium: 'Medio', hard: 'Dificil', expert: 'Expert', mixed: 'Misto' };
const difficultyColors: Record<string, string> = {
  easy: 'bg-green-100 text-green-700',
  medium: 'bg-yellow-100 text-yellow-700',
  hard: 'bg-red-100 text-red-700',
  expert: 'bg-purple-100 text-purple-700',
  mixed: 'bg-blue-100 text-blue-700',
};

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
    if (wallet && wallet.balance < entryFee) {
      setError('Saldo insuficiente. Faca um deposito para jogar.');
      return;
    }
    setStarting(gameId);
    try {
      const { data } = await api.post('/games/start', { gameId });
      navigate(`/play/${data.sessionId}`);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao iniciar partida');
    } finally {
      setStarting(null);
    }
  };

  if (loading) return <div className="text-center py-12 text-gray-500">Carregando jogos...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Escolha um Jogo</h1>
        {wallet && <span className="text-sm text-gray-600">Saldo: <strong className="text-primary-600">{fmt(wallet.balance)}</strong></span>}
      </div>

      {error && <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm">{error}</div>}

      {games.length === 0 ? (
        <div className="card text-center py-12 text-gray-500">Nenhum jogo disponivel no momento.</div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {games.map((g: any) => (
            <div key={g.id} className="card hover:shadow-md transition-shadow flex flex-col">
              <div className="flex justify-between items-start mb-3">
                <h3 className="font-semibold text-lg">{g.name}</h3>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${difficultyColors[g.difficulty] || 'bg-gray-100 text-gray-700'}`}>
                  {difficultyLabels[g.difficulty] || g.difficulty}
                </span>
              </div>

              {g.description && <p className="text-sm text-gray-600 mb-4 flex-1">{g.description}</p>}

              <div className="grid grid-cols-2 gap-2 text-sm text-gray-600 mb-4">
                <div><span className="text-gray-400">Tentativas:</span> {g.max_attempts}</div>
                <div><span className="text-gray-400">Tempo:</span> {g.time_limit_seconds}s</div>
                <div><span className="text-gray-400">Letras:</span> {g.word_length || 5}</div>
                <div><span className="text-gray-400">Modo:</span> {g.mode}</div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                <div>
                  <p className="text-xs text-gray-500">Entrada</p>
                  <p className="text-lg font-bold text-primary-600">{fmt(parseFloat(g.entry_fee))}</p>
                </div>
                <button
                  onClick={() => startGame(g.id, parseFloat(g.entry_fee))}
                  disabled={starting === g.id}
                  className="btn-primary py-2 px-6"
                >
                  {starting === g.id ? 'Iniciando...' : 'Jogar'}
                </button>
              </div>

              {g.prize_rules?.multiplier && (
                <p className="text-xs text-green-600 mt-2 text-center">
                  Premio: {g.prize_rules.multiplier}x a entrada
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
