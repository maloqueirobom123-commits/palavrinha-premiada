import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

export default function Dashboard() {
  const { user, wallet } = useAuth();
  const [recentGames, setRecentGames] = useState<any[]>([]);

  useEffect(() => {
    api.get('/games/history?limit=5').then(({ data }) => setRecentGames(data.sessions || [])).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Ola, {user?.name?.split(' ')[0]}!</h1>

      {/* Balance Card */}
      <div className="bg-gradient-to-r from-primary-600 to-accent-600 rounded-xl p-6 text-white">
        <p className="text-sm text-white/80">Saldo disponivel</p>
        <p className="text-3xl font-bold mt-1">{wallet ? fmt(wallet.balance) : 'R$ 0,00'}</p>
        {wallet && wallet.bonus_balance > 0 && (
          <p className="text-sm text-white/70 mt-1">+ {fmt(wallet.bonus_balance)} em bonus</p>
        )}
        <div className="flex gap-3 mt-4">
          <Link to="/deposits" className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors">Depositar</Link>
          <Link to="/withdrawals" className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors">Sacar</Link>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { to: '/play', icon: '🎮', label: 'Jogar', color: 'bg-green-50 text-green-700' },
          { to: '/deposits', icon: '📥', label: 'Depositar', color: 'bg-blue-50 text-blue-700' },
          { to: '/withdrawals', icon: '📤', label: 'Sacar', color: 'bg-purple-50 text-purple-700' },
          { to: '/history', icon: '📋', label: 'Historico', color: 'bg-orange-50 text-orange-700' },
        ].map((a) => (
          <Link key={a.to} to={a.to} className={`card flex flex-col items-center gap-2 hover:shadow-md transition-shadow ${a.color}`}>
            <span className="text-3xl">{a.icon}</span>
            <span className="text-sm font-medium">{a.label}</span>
          </Link>
        ))}
      </div>

      {/* Stats */}
      {wallet && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Depositado', value: fmt(wallet.total_deposited) },
            { label: 'Total Sacado', value: fmt(wallet.total_withdrawn) },
            { label: 'Total Ganho', value: fmt(wallet.total_won) },
            { label: 'Total Gasto', value: fmt(wallet.total_spent) },
          ].map((s) => (
            <div key={s.label} className="card">
              <p className="text-xs text-gray-500">{s.label}</p>
              <p className="text-lg font-bold mt-1">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Recent Games */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">Partidas Recentes</h2>
          <Link to="/history" className="text-primary-600 text-sm hover:text-primary-700">Ver todas</Link>
        </div>
        {recentGames.length === 0 ? (
          <p className="text-gray-500 text-sm text-center py-6">Nenhuma partida ainda. <Link to="/play" className="text-primary-600">Jogue agora!</Link></p>
        ) : (
          <div className="space-y-3">
            {recentGames.map((g: any) => (
              <div key={g.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                <div>
                  <p className="font-medium text-sm">{g.game_name || 'Partida'}</p>
                  <p className="text-xs text-gray-500">{new Date(g.created_at).toLocaleDateString('pt-BR')}</p>
                </div>
                <div className="text-right">
                  <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                    g.status === 'won' ? 'bg-green-100 text-green-700' :
                    g.status === 'lost' ? 'bg-red-100 text-red-700' :
                    'bg-gray-100 text-gray-700'
                  }`}>
                    {g.status === 'won' ? 'Vitoria' : g.status === 'lost' ? 'Derrota' : g.status === 'playing' ? 'Jogando' : g.status}
                  </span>
                  {g.prize_amount > 0 && <p className="text-xs text-green-600 font-medium mt-1">+{fmt(parseFloat(g.prize_amount))}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
