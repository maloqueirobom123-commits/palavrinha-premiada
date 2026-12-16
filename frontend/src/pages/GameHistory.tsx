import React, { useState, useEffect } from 'react';
import api from '../services/api';

interface GameSession {
  id: string;
  game_name: string;
  mode: string;
  game_difficulty: string;
  status: string;
  score: number;
  entry_fee: string;
  prize_amount: string;
  attempts_count: number;
  max_attempts: number;
  time_spent_seconds: number;
  created_at: string;
}

export default function GameHistory() {
  const [sessions, setSessions] = useState<GameSession[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const formatMoney = (v: number | string) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v));

  const fetchHistory = async (p: number = 1) => {
    try {
      const { data } = await api.get(`/games/history?page=${p}&limit=15`);
      setSessions(data.sessions);
      setTotalPages(data.totalPages);
      setPage(p);
    } catch {}
  };

  useEffect(() => { fetchHistory(); }, []);

  const statusInfo = (s: string) => {
    const map: Record<string, { badge: string; label: string; icon: string }> = {
      won: { badge: 'bg-green-100 text-green-800', label: 'Vitória', icon: '🏆' },
      lost: { badge: 'bg-red-100 text-red-800', label: 'Derrota', icon: '❌' },
      playing: { badge: 'bg-blue-100 text-blue-800', label: 'Jogando', icon: '🎮' },
      abandoned: { badge: 'bg-gray-100 text-gray-600', label: 'Abandonado', icon: '🚪' },
      expired: { badge: 'bg-orange-100 text-orange-800', label: 'Expirado', icon: '⏰' },
    };
    return map[s] || { badge: 'bg-gray-100 text-gray-600', label: s, icon: '❓' };
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Histórico de Partidas</h1>

      <div className="card">
        {sessions.length === 0 ? (
          <p className="text-gray-400 text-center py-8">Nenhuma partida encontrada</p>
        ) : (
          <>
            <div className="space-y-3">
              {sessions.map((s) => {
                const info = statusInfo(s.status);
                return (
                  <div key={s.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{info.icon}</span>
                      <div>
                        <p className="font-medium text-gray-900">{s.game_name}</p>
                        <p className="text-xs text-gray-500">
                          {s.attempts_count}/{s.max_attempts} tentativas
                          {s.time_spent_seconds > 0 && ` · ${Math.floor(s.time_spent_seconds / 60)}m${s.time_spent_seconds % 60}s`}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${info.badge}`}>{info.label}</span>
                      <div className="mt-1 space-y-0.5">
                        {s.score > 0 && <p className="text-xs text-gray-500">{s.score} pts</p>}
                        {Number(s.prize_amount) > 0 && <p className="text-xs text-green-600 font-medium">{formatMoney(s.prize_amount)}</p>}
                      </div>
                      <p className="text-xs text-gray-400 mt-1">{new Date(s.created_at).toLocaleDateString('pt-BR')}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-4">
                <button onClick={() => fetchHistory(page - 1)} disabled={page <= 1} className="btn-secondary text-sm py-2 px-3 disabled:opacity-40">Anterior</button>
                <span className="py-2 text-sm text-gray-500">{page} / {totalPages}</span>
                <button onClick={() => fetchHistory(page + 1)} disabled={page >= totalPages} className="btn-secondary text-sm py-2 px-3 disabled:opacity-40">Próxima</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
