import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const typeLabels: Record<string, string> = {
  deposit: 'Deposito',
  withdrawal: 'Saque',
  game_entry: 'Entrada no jogo',
  prize: 'Premio',
  refund: 'Estorno',
  bonus: 'Bonus',
  adjustment: 'Ajuste',
};

export default function Wallet() {
  const { wallet, refreshUser } = useAuth();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filterType, setFilterType] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (filterType) params.set('type', filterType);
      const { data } = await api.get(`/wallet/history?${params}`);
      setTransactions(data.transactions);
      setTotalPages(data.totalPages);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchHistory(); }, [page, filterType]);
  useEffect(() => { refreshUser(); }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Carteira</h1>

      {/* Balance */}
      <div className="bg-gradient-to-r from-primary-600 to-accent-600 rounded-xl p-6 text-white">
        <p className="text-sm text-white/80">Saldo disponivel</p>
        <p className="text-3xl font-bold mt-1">{wallet ? fmt(wallet.balance) : 'R$ 0,00'}</p>
        {wallet && wallet.bonus_balance > 0 && (
          <p className="text-sm text-white/70 mt-1">+ {fmt(wallet.bonus_balance)} bonus</p>
        )}
        <div className="flex gap-3 mt-4">
          <Link to="/deposits" className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors">Depositar</Link>
          <Link to="/withdrawals" className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors">Sacar</Link>
        </div>
      </div>

      {/* Stats */}
      {wallet && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Depositado', value: fmt(wallet.total_deposited), color: 'text-blue-600' },
            { label: 'Total Sacado', value: fmt(wallet.total_withdrawn), color: 'text-red-600' },
            { label: 'Total Ganho', value: fmt(wallet.total_won), color: 'text-green-600' },
            { label: 'Total Gasto', value: fmt(wallet.total_spent), color: 'text-orange-600' },
          ].map((s) => (
            <div key={s.label} className="card">
              <p className="text-xs text-gray-500">{s.label}</p>
              <p className={`text-lg font-bold mt-1 ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Transactions */}
      <div className="card">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
          <h2 className="text-lg font-semibold">Movimentacoes</h2>
          <select
            className="input-field py-2 w-full sm:w-auto"
            value={filterType}
            onChange={(e) => { setFilterType(e.target.value); setPage(1); }}
          >
            <option value="">Todos</option>
            <option value="deposit">Depositos</option>
            <option value="withdrawal">Saques</option>
            <option value="game_entry">Entradas</option>
            <option value="prize">Premios</option>
            <option value="refund">Estornos</option>
            <option value="bonus">Bonus</option>
          </select>
        </div>

        {loading ? (
          <div className="text-center py-8 text-gray-500">Carregando...</div>
        ) : transactions.length === 0 ? (
          <p className="text-center text-gray-500 py-8">Nenhuma movimentacao encontrada.</p>
        ) : (
          <div className="space-y-2">
            {transactions.map((t: any) => (
              <div key={t.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                <div>
                  <p className="font-medium text-sm">{typeLabels[t.type] || t.type}</p>
                  <p className="text-xs text-gray-500">{t.description}</p>
                  <p className="text-xs text-gray-400">{new Date(t.created_at).toLocaleString('pt-BR')}</p>
                </div>
                <div className="text-right">
                  <p className={`font-bold text-sm ${parseFloat(t.amount) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {parseFloat(t.amount) >= 0 ? '+' : ''}{fmt(parseFloat(t.amount))}
                  </p>
                  <p className="text-xs text-gray-500">Saldo: {fmt(parseFloat(t.balance_after))}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex justify-center gap-2 mt-4">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-secondary py-2 px-4 text-sm disabled:opacity-50">Anterior</button>
            <span className="py-2 px-4 text-sm text-gray-600">{page} / {totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="btn-secondary py-2 px-4 text-sm disabled:opacity-50">Proximo</button>
          </div>
        )}
      </div>
    </div>
  );
}
