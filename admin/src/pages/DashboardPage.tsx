import React, { useEffect, useState } from 'react';
import api from '../services/api';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

export default function DashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [chart, setChart] = useState<any>(null);
  const [recent, setRecent] = useState<any>(null);

  useEffect(() => {
    api.get('/admin/dashboard/stats').then(({ data }) => setStats(data)).catch(() => {});
    api.get('/admin/dashboard/chart/daily?days=14').then(({ data }) => setChart(data)).catch(() => {});
    api.get('/admin/dashboard/recent-activity').then(({ data }) => setRecent(data)).catch(() => {});
  }, []);

  const statCards = stats ? [
    { label: 'Total de Usuários', value: stats.totalUsers, icon: '👥', color: 'bg-blue-100 text-blue-600' },
    { label: 'Usuários Ativos', value: stats.activeUsers, icon: '✅', color: 'bg-green-100 text-green-600' },
    { label: 'Total Depositado', value: fmt(stats.totalDeposited), icon: '📥', color: 'bg-emerald-100 text-emerald-600' },
    { label: 'Total Saques Solicitados', value: fmt(stats.totalWithdrawalRequested), icon: '📤', color: 'bg-orange-100 text-orange-600' },
    { label: 'Total Saques Aprovados', value: fmt(stats.totalWithdrawalApproved), icon: '✔️', color: 'bg-teal-100 text-teal-600' },
    { label: 'Depósitos Pendentes', value: stats.pendingDeposits, icon: '⏳', color: 'bg-yellow-100 text-yellow-600' },
    { label: 'Saques Pendentes', value: stats.pendingWithdrawals, icon: '⏱️', color: 'bg-red-100 text-red-600' },
    { label: 'Saldo Total Carteiras', value: fmt(stats.totalWalletBalance), icon: '💰', color: 'bg-purple-100 text-purple-600' },
    { label: 'Partidas Hoje', value: stats.todayGames, icon: '🎮', color: 'bg-indigo-100 text-indigo-600' },
    { label: 'Total em Prêmios', value: fmt(stats.totalPrizes), icon: '🏆', color: 'bg-amber-100 text-amber-600' },
  ] : [];

  const maxDeposit = chart ? Math.max(...(chart.deposits || []).map((d: any) => parseFloat(d.total)), 1) : 1;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {statCards.map((card, i) => (
          <div key={i} className="stat-card">
            <div className={`stat-icon ${card.color}`}>{card.icon}</div>
            <div>
              <div className="stat-value text-lg">{card.value}</div>
              <div className="stat-label">{card.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Chart */}
      {chart && chart.deposits && chart.deposits.length > 0 && (
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Depósitos - Últimos 14 dias</h2>
          <div className="flex items-end gap-2 h-40">
            {chart.deposits.map((d: any, i: number) => {
              const pct = Math.max((parseFloat(d.total) / maxDeposit) * 100, 4);
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div className="text-xs text-gray-500">{fmt(parseFloat(d.total))}</div>
                  <div className="w-full bg-primary-500 rounded-t" style={{ height: `${pct}%` }} title={`${d.date}: ${fmt(parseFloat(d.total))}`} />
                  <div className="text-xs text-gray-400">{new Date(d.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Deposits */}
        <div className="card">
          <h3 className="text-base font-semibold mb-3">Depósitos Recentes</h3>
          <div className="space-y-2">
            {recent?.recentDeposits?.slice(0, 5).map((d: any) => (
              <div key={d.id} className="flex justify-between items-center text-sm py-1 border-b border-gray-50">
                <div>
                  <div className="font-medium text-gray-800">{d.user_name}</div>
                  <div className="text-xs text-gray-400">{new Date(d.created_at).toLocaleString('pt-BR')}</div>
                </div>
                <div className="text-right">
                  <div className="font-medium">{fmt(parseFloat(d.amount))}</div>
                  <span className={`badge ${d.status === 'approved' ? 'badge-green' : d.status === 'pending' ? 'badge-yellow' : 'badge-red'}`}>{d.status}</span>
                </div>
              </div>
            ))}
            {(!recent?.recentDeposits || recent.recentDeposits.length === 0) && <p className="text-sm text-gray-400">Nenhum depósito recente</p>}
          </div>
        </div>

        {/* Recent Withdrawals */}
        <div className="card">
          <h3 className="text-base font-semibold mb-3">Saques Recentes</h3>
          <div className="space-y-2">
            {recent?.recentWithdrawals?.slice(0, 5).map((w: any) => (
              <div key={w.id} className="flex justify-between items-center text-sm py-1 border-b border-gray-50">
                <div>
                  <div className="font-medium text-gray-800">{w.user_name}</div>
                  <div className="text-xs text-gray-400">{new Date(w.created_at).toLocaleString('pt-BR')}</div>
                </div>
                <div className="text-right">
                  <div className="font-medium">{fmt(parseFloat(w.amount))}</div>
                  <span className={`badge ${w.status === 'completed' ? 'badge-green' : w.status === 'pending' ? 'badge-yellow' : 'badge-red'}`}>{w.status}</span>
                </div>
              </div>
            ))}
            {(!recent?.recentWithdrawals || recent.recentWithdrawals.length === 0) && <p className="text-sm text-gray-400">Nenhum saque recente</p>}
          </div>
        </div>

        {/* Recent Users */}
        <div className="card">
          <h3 className="text-base font-semibold mb-3">Novos Usuários</h3>
          <div className="space-y-2">
            {recent?.recentUsers?.slice(0, 5).map((u: any) => (
              <div key={u.id} className="flex justify-between items-center text-sm py-1 border-b border-gray-50">
                <div>
                  <div className="font-medium text-gray-800">{u.name}</div>
                  <div className="text-xs text-gray-400">{u.email}</div>
                </div>
                <div className="text-xs text-gray-400">{new Date(u.created_at).toLocaleString('pt-BR')}</div>
              </div>
            ))}
            {(!recent?.recentUsers || recent.recentUsers.length === 0) && <p className="text-sm text-gray-400">Nenhum usuário recente</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
