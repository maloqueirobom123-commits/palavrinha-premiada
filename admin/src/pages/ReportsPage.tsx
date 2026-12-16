import React, { useEffect, useState } from 'react';
import api from '../services/api';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

export default function ReportsPage() {
  const [tab, setTab] = useState<'users' | 'games' | 'financial'>('users');
  const [days, setDays] = useState(30);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    setData(null);
    api.get(`/admin/reports/${tab}`, { params: { days } })
      .then(({ data: d }) => setData(d))
      .catch(() => {});
  }, [tab, days]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Relatórios</h1>
        <select value={days} onChange={(e) => setDays(parseInt(e.target.value))} className="input-field w-auto">
          <option value={7}>7 dias</option>
          <option value={30}>30 dias</option>
          <option value={90}>90 dias</option>
          <option value={365}>365 dias</option>
        </select>
      </div>

      <div className="flex gap-2 border-b border-gray-200">
        {(['users', 'games', 'financial'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === t ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {t === 'users' ? 'Crescimento de Usuários' : t === 'games' ? 'Estatísticas de Jogos' : 'Financeiro'}
          </button>
        ))}
      </div>

      {!data ? (
        <div className="text-center py-12 text-gray-400">Carregando...</div>
      ) : tab === 'users' ? (
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Novos Usuários por Dia</h2>
          {data.data && data.data.length > 0 ? (
            <div className="space-y-2">
              {data.data.map((d: any, i: number) => {
                const max = Math.max(...data.data.map((x: any) => parseInt(x.count)), 1);
                const pct = (parseInt(d.count) / max) * 100;
                return (
                  <div key={i} className="flex items-center gap-3 text-sm">
                    <span className="w-20 text-gray-500 shrink-0">{new Date(d.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</span>
                    <div className="flex-1 bg-gray-100 rounded-full h-6 overflow-hidden">
                      <div className="bg-primary-500 h-full rounded-full flex items-center justify-end pr-2" style={{ width: `${Math.max(pct, 8)}%` }}>
                        <span className="text-white text-xs font-medium">{d.count}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-gray-400">Nenhum dado para o período</p>
          )}
        </div>
      ) : tab === 'games' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="card">
            <h3 className="text-base font-semibold mb-3">Por Status</h3>
            <div className="space-y-2">
              {data.byStatus?.map((s: any) => (
                <div key={s.status} className="flex justify-between text-sm">
                  <span className={`badge ${s.status === 'won' ? 'badge-green' : s.status === 'lost' ? 'badge-red' : 'badge-yellow'}`}>{s.status}</span>
                  <span className="font-medium">{s.count}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <h3 className="text-base font-semibold mb-3">Por Dificuldade</h3>
            <div className="space-y-2">
              {data.byDifficulty?.map((d: any) => (
                <div key={d.difficulty} className="flex justify-between text-sm">
                  <span className={`badge ${d.difficulty === 'easy' ? 'badge-green' : d.difficulty === 'hard' ? 'badge-red' : 'badge-yellow'}`}>{d.difficulty}</span>
                  <span className="font-medium">{d.count}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <h3 className="text-base font-semibold mb-3">Por Jogo</h3>
            <div className="space-y-2">
              {data.byGame?.map((g: any) => (
                <div key={g.name} className="text-sm border-b border-gray-50 pb-2">
                  <div className="flex justify-between font-medium">
                    <span>{g.name}</span>
                    <span>{g.count} partidas</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-400">
                    <span>Entradas: {fmt(parseFloat(g.total_fees))}</span>
                    <span>Prêmios: {fmt(parseFloat(g.total_prizes))}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="card">
            <h3 className="text-base font-semibold mb-3">Resumo por Tipo</h3>
            <div className="table-container">
              <table className="admin-table">
                <thead><tr><th>Tipo</th><th>Quantidade</th><th>Total</th></tr></thead>
                <tbody>
                  {data.summary?.map((s: any) => (
                    <tr key={s.type}>
                      <td><span className="badge badge-blue">{s.type}</span></td>
                      <td>{s.count}</td>
                      <td className="font-medium">{fmt(parseFloat(s.total))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="card">
            <h3 className="text-base font-semibold mb-3">Movimentação Diária</h3>
            {data.daily && data.daily.length > 0 ? (
              <div className="table-container">
                <table className="admin-table">
                  <thead><tr><th>Data</th><th>Depósitos</th><th>Saques</th><th>Prêmios</th><th>Entradas</th></tr></thead>
                  <tbody>
                    {data.daily.map((d: any, i: number) => (
                      <tr key={i}>
                        <td>{new Date(d.date).toLocaleDateString('pt-BR')}</td>
                        <td className="text-green-600">{fmt(parseFloat(d.deposits || 0))}</td>
                        <td className="text-red-600">{fmt(parseFloat(d.withdrawals || 0))}</td>
                        <td className="text-purple-600">{fmt(parseFloat(d.prizes || 0))}</td>
                        <td>{fmt(parseFloat(d.entries || 0))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-gray-400">Nenhum dado para o período</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
