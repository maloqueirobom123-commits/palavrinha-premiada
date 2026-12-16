import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const difficultyLabels: Record<string, string> = { easy: 'Facil', medium: 'Medio', hard: 'Dificil', expert: 'Expert', mixed: 'Misto' };
const difficultyColors: Record<string, string> = {
  easy: 'border-green-400 text-green-400',
  medium: 'border-yellow-400 text-yellow-400',
  hard: 'border-red-400 text-red-400',
  expert: 'border-purple-400 text-purple-400',
  mixed: 'border-cyan-400 text-cyan-400',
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

  if (loading) return <div className="text-center py-12" style={{color:'#8892b0'}}>Carregando jogos...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 style={{fontFamily:'Orbitron,sans-serif',color:'#e6f1ff',fontSize:'1.5rem',fontWeight:700}}>Escolha um Jogo</h1>
        {wallet && <span style={{fontSize:'0.875rem',color:'#8892b0'}}>Saldo: <strong style={{color:'#00e5ff',fontFamily:'Orbitron,sans-serif'}}>{fmt(wallet.balance)}</strong></span>}
      </div>

      {error && <div className="cyber-auth-error">{error}</div>}

      {games.length === 0 ? (
        <div className="cyber-card" style={{textAlign:'center',padding:'3rem 1rem',color:'#8892b0'}}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#00e5ff" strokeWidth="1.5" style={{margin:'0 auto 1rem'}}>
            <rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 12h4M8 10v4M15 11h.01M18 13h.01"/>
          </svg>
          Nenhum jogo disponivel no momento.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {games.map((g: any) => (
            <div key={g.id} className="cyber-card" style={{display:'flex',flexDirection:'column',transition:'border-color .2s,box-shadow .2s',cursor:'pointer'}}
              onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.borderColor='#00e5ff';(e.currentTarget as HTMLElement).style.boxShadow='0 0 20px rgba(0,229,255,.15)'}}
              onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.borderColor='rgba(0,229,255,.1)';(e.currentTarget as HTMLElement).style.boxShadow='none'}}
            >
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:'0.75rem'}}>
                <h3 style={{fontFamily:'Orbitron,sans-serif',color:'#e6f1ff',fontWeight:600,fontSize:'1.05rem'}}>{g.name}</h3>
                <span style={{padding:'0.2rem 0.6rem',borderRadius:'999px',fontSize:'0.7rem',fontWeight:600,border:'1px solid',letterSpacing:'.05em'}} className={difficultyColors[g.difficulty] || 'border-gray-500 text-gray-400'}>
                  {difficultyLabels[g.difficulty] || g.difficulty}
                </span>
              </div>

              {g.description && <p style={{fontSize:'0.85rem',color:'#8892b0',marginBottom:'1rem',flex:1}}>{g.description}</p>}

              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'0.5rem',fontSize:'0.8rem',color:'#8892b0',marginBottom:'1rem'}}>
                <div><span style={{color:'#4a5568'}}>Tentativas:</span> {g.max_attempts}</div>
                <div><span style={{color:'#4a5568'}}>Tempo:</span> {g.time_limit_seconds}s</div>
                <div><span style={{color:'#4a5568'}}>Letras:</span> {g.word_length || 5}</div>
                <div><span style={{color:'#4a5568'}}>Modo:</span> {g.mode}</div>
              </div>

              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',paddingTop:'1rem',borderTop:'1px solid rgba(0,229,255,.1)'}}>
                <div>
                  <p style={{fontSize:'0.7rem',color:'#4a5568',textTransform:'uppercase',letterSpacing:'.1em'}}>Entrada</p>
                  <p style={{fontSize:'1.2rem',fontWeight:700,color:'#00e5ff',fontFamily:'Orbitron,sans-serif'}}>{fmt(parseFloat(g.entry_fee))}</p>
                </div>
                <button
                  onClick={() => startGame(g.id, parseFloat(g.entry_fee))}
                  disabled={starting === g.id}
                  className="cyber-auth-btn"
                  style={{padding:'0.6rem 1.5rem',fontSize:'0.85rem',minWidth:0,opacity: starting === g.id ? 0.6 : 1}}
                >
                  {starting === g.id ? 'Iniciando...' : 'Jogar'}
                </button>
              </div>

              {g.prize_rules?.multiplier && (
                <p style={{fontSize:'0.75rem',color:'#45ff9a',marginTop:'0.5rem',textAlign:'center'}}>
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
