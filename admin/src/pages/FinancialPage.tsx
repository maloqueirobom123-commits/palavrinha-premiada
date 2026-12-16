import React, { useEffect, useState } from 'react';
import api from '../services/api';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

export default function FinancialPage() {
  const [summary, setSummary] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [type, setType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchSummary = async () => {
    const params: any = {};
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;
    const { data } = await api.get('/admin/financial/summary', { params });
    setSummary(data);
  };

  const fetchTransactions = async () => {
    const params: any = { page, limit: 20 };
    if (type) params.type = type;
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;
    const { data } = await api.get('/admin/financial/transactions', { params });
    setTransactions(data.transactions);
    setTotal(data.total);
  };

  useEffect(() => { fetchSummary().catch(() => {}); fetchTransactions().catch(() => {}); }, [page, type, startDate, endDate]);

  const handleExport = () => {
    const params = new URLSearchParams();
    if (type) params.set('type', type);
    if (startDate) params.set('start_date', startDate);
    if (endDate) params.set('end_date', endDate);
    const token = localStorage.getItem('adminToken');
    window.open(`/api/admin/financial/export?${params.toString()}&token=${token}`, '_blank');
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Financeiro</h1>
        <button onClick={handleExport} className="btn-primary">Exportar CSV</button>
      </div>

      {/* Date Filters */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-3">
          <div>
            <label className="text-xs text-gray-500">Data Início</label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="text-xs text-gray-500">Data Fim</label>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input-field" />
          </div>
          <div className="flex items-end">
            <button onClick={() => { setStartDate(''); setEndDate(''); }} className="btn-secondary">Limpar</button>
          </div>
        </div>
      </div>

      {/* Summary */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="stat-card"><div className="stat-icon bg-green-100 text-green-600">📥</div><div><div className="stat-value text-lg">{fmt(summary.totalDeposits)}</div><div className="stat-label">Total Depósitos</div></div></div>
          <div className="stat-card"><div className="stat-icon bg-red-100 text-red-600">📤</div><div><div className="stat-value text-lg">{fmt(summary.totalWithdrawals)}</div><div className="stat-label">Total Saques</div></div></div>
          <div className="stat-card"><div className="stat-icon bg-blue-100 text-blue-600">💰</div><div><div className="stat-value text-lg">{fmt(summary.netRevenue)}</div><div className="stat-label">Receita Líquida</div></div></div>
          <div className="stat-card"><div className="stat-icon bg-purple-100 text-purple-600">🎮</div><div><div className="stat-value text-lg">{fmt(summary.gameRevenue)}</div><div className="stat-label">Receita de Jogos</div></div></div>
          <div className="stat-card"><div className="stat-icon bg-amber-100 text-amber-600">🏆</div><div><div className="stat-value text-lg">{fmt(summary.totalPrizes)}</div><div className="stat-label">Total Prêmios</div></div></div>
          <div className="stat-card"><div className="stat-icon bg-orange-100 text-orange-600">↩️</div><div><div className="stat-value text-lg">{fmt(summary.totalRefunds)}</div><div className="stat-label">Estornos</div></div></div>
          <div className="stat-card"><div className="stat-icon bg-emerald-100 text-emerald-600">🎯</div><div><div className="stat-value text-lg">{fmt(summary.totalEntryFees)}</div><div className="stat-label">Total Entradas</div></div></div>
        </div>
      )}

      {/* Transactions */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">Extrato Geral</h2>
          <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className="input-field w-auto">
            <option value="">Todos os tipos</option>
            <option value="deposit">Depósitos</option>
            <option value="withdrawal">Saques</option>
            <option value="game_entry">Entradas de Jogo</option>
            <option value="prize">Prêmios</option>
            <option value="refund">Estornos</option>
            <option value="bonus">Bônus</option>
          </select>
        </div>

        <div className="table-container">
          <table className="admin-table">
            <thead>
              <tr><th>Tipo</th><th>Usuário</th><th>Valor</th><th>Status</th><th>Descrição</th><th>Data</th></tr>
            </thead>
            <tbody>
              {transactions.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-6 text-gray-400">Nenhuma transação</td></tr>
              ) : transactions.map((t) => (
                <tr key={t.id}>
                  <td><span className={`badge ${t.type === 'deposit' ? 'badge-green' : t.type === 'withdrawal' ? 'badge-red' : t.type === 'prize' ? 'badge-purple' : 'badge-blue'}`}>{t.type}</span></td>
                  <td>{t.user_name || '-'}</td>
                  <td className={`font-medium ${parseFloat(t.amount) >= 0 ? 'text-green-600' : 'text-red-600'}`}>{fmt(parseFloat(t.amount))}</td>
                  <td><span className="badge badge-gray">{t.status}</span></td>
                  <td className="max-w-xs truncate">{t.description || '-'}</td>
                  <td>{new Date(t.created_at).toLocaleString('pt-BR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex justify-between items-center mt-4">
            <span className="text-sm text-gray-500">{total} transações</span>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary">Anterior</button>
              <span className="px-3 py-2 text-sm">Página {page} de {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-secondary">Próxima</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
