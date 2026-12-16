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

const fmt = (v: number | string) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v));

export default function GameHistory() {
  const [sessions, setSessions] = useState<GameSession[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchHistory = async (p: number = 1) => {
    try {
      const { data } = await api.get(`/games/history?page=${p}&limit=15`);
      setSessions(data.sessions);
      setTotalPages(data.totalPages);
      setPage(p);
    } catch {}
  };

  useEffect(() => { fetchHistory(); }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <h1 style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 700, fontSize: '1.35rem', color: '#f5f8ff', margin: 0 }}>Historico de Partidas</h1>

      <div className="cyber-card">
        {sessions.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'rgba(199,249,255,0.4)', padding: '2rem 0' }}>Nenhuma partida encontrada</p>
        ) : (
          <>
            {sessions.map((s) => (
              <div key={s.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.85rem 0', borderBottom: '1px solid rgba(0,229,255,0.04)', gap: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                  <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>
                    {s.status === 'won' ? '\u{1F3C6}' : s.status === 'lost' ? '\u{274C}' : s.status === 'playing' ? '\u{1F3AE}' : '\u{23F0}'}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ color: '#c7f9ff', fontWeight: 600, fontSize: '0.88rem', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.game_name}</p>
                    <p style={{ color: 'rgba(199,249,255,0.35)', fontSize: '0.72rem', margin: '0.1rem 0 0' }}>
                      {s.attempts_count}/{s.max_attempts} tentativas
                      {s.time_spent_seconds > 0 && ` \u00B7 ${Math.floor(s.time_spent_seconds / 60)}m${s.time_spent_seconds % 60}s`}
                    </p>
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <span className={`cyber-badge-status ${s.status === 'won' ? 'won' : s.status === 'lost' ? 'lost' : 'playing'}`}>
                    {s.status === 'won' ? 'Vitoria' : s.status === 'lost' ? 'Derrota' : s.status === 'playing' ? 'Jogando' : s.status === 'abandoned' ? 'Abandonado' : s.status}
                  </span>
                  {s.score > 0 && <p style={{ color: 'rgba(199,249,255,0.4)', fontSize: '0.7rem', margin: '0.15rem 0 0' }}>{s.score} pts</p>}
                  {Number(s.prize_amount) > 0 && <p style={{ color: '#45ff9a', fontSize: '0.78rem', fontWeight: 600, margin: '0.1rem 0 0' }}>{fmt(s.prize_amount)}</p>}
                  <p style={{ color: 'rgba(199,249,255,0.25)', fontSize: '0.65rem', margin: '0.1rem 0 0' }}>{new Date(s.created_at).toLocaleDateString('pt-BR')}</p>
                </div>
              </div>
            ))}
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.75rem', marginTop: '1rem' }}>
                <button disabled={page <= 1} onClick={() => fetchHistory(page - 1)} style={{ background: 'rgba(0,229,255,0.06)', border: '1px solid rgba(0,229,255,0.15)', borderRadius: 8, color: '#00e5ff', padding: '0.4rem 1rem', fontSize: '0.82rem', cursor: 'pointer', fontFamily: "'Chakra Petch', system-ui, sans-serif", opacity: page <= 1 ? 0.4 : 1 }}>Anterior</button>
                <span style={{ color: 'rgba(199,249,255,0.5)', fontSize: '0.82rem' }}>{page} / {totalPages}</span>
                <button disabled={page >= totalPages} onClick={() => fetchHistory(page + 1)} style={{ background: 'rgba(0,229,255,0.06)', border: '1px solid rgba(0,229,255,0.15)', borderRadius: 8, color: '#00e5ff', padding: '0.4rem 1rem', fontSize: '0.82rem', cursor: 'pointer', fontFamily: "'Chakra Petch', system-ui, sans-serif", opacity: page >= totalPages ? 0.4 : 1 }}>Proximo</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
