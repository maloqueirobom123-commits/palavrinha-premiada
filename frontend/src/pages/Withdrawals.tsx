import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

interface Withdrawal {
  id: string;
  amount: string;
  status: string;
  pix_key_type: string;
  pix_key: string;
  holder_name: string;
  rejection_reason?: string;
  created_at: string;
}

export default function Withdrawals() {
  const { wallet, refreshUser } = useAuth();
  const [form, setForm] = useState({ amount: '', pixKeyType: 'cpf', pixKey: '', holderName: '', holderCpf: '' });
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const formatMoney = (v: number | string) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v));

  const fetchWithdrawals = async (p: number = 1) => {
    try {
      const { data } = await api.get(`/withdrawals?page=${p}&limit=10`);
      setWithdrawals(data.withdrawals);
      setTotalPages(data.totalPages);
      setPage(p);
    } catch {}
  };

  useEffect(() => { fetchWithdrawals(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const val = parseFloat(form.amount.replace(',', '.'));
    if (isNaN(val) || val <= 0) { setError('Informe um valor válido'); return; }
    if (!form.pixKey.trim()) { setError('Informe a chave PIX'); return; }
    if (!form.holderName.trim()) { setError('Informe o nome do titular'); return; }

    setLoading(true);
    try {
      await api.post('/withdrawals', {
        amount: val,
        pixKeyType: form.pixKeyType,
        pixKey: form.pixKey.trim(),
        holderName: form.holderName.trim(),
        holderCpf: form.holderCpf.trim() || undefined,
      });
      setSuccess('Saque solicitado com sucesso! Aguarde a aprovação.');
      setForm({ amount: '', pixKeyType: 'cpf', pixKey: '', holderName: '', holderCpf: '' });
      fetchWithdrawals();
      refreshUser();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao solicitar saque');
    } finally {
      setLoading(false);
    }
  };

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-blue-100 text-blue-800',
      processing: 'bg-blue-100 text-blue-800',
      completed: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
      cancelled: 'bg-gray-100 text-gray-500',
    };
    const labels: Record<string, string> = {
      pending: 'Pendente', approved: 'Aprovado', processing: 'Processando',
      completed: 'Concluído', rejected: 'Rejeitado', cancelled: 'Cancelado',
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${map[status] || 'bg-gray-100 text-gray-600'}`}>
        {labels[status] || status}
      </span>
    );
  };

  const keyTypeLabels: Record<string, string> = {
    cpf: 'CPF', cnpj: 'CNPJ', email: 'E-mail', phone: 'Telefone', random: 'Chave aleatória',
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Saques</h1>

      {/* Withdraw Form */}
      <div className="card">
        <h2 className="text-lg font-semibold mb-2">Solicitar Saque via PIX</h2>
        {wallet && <p className="text-sm text-gray-500 mb-4">Saldo disponível: <strong className="text-gray-900">{formatMoney(wallet.balance)}</strong></p>}
        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>}
        {success && <div className="bg-green-50 text-green-600 p-3 rounded-lg mb-4 text-sm">{success}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Valor (R$)</label>
              <input type="text" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="Ex: 100.00" className="input-field" />
              <p className="text-xs text-gray-400 mt-1">Mínimo: R$ 20,00</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Tipo de Chave PIX</label>
              <select value={form.pixKeyType} onChange={(e) => setForm({ ...form, pixKeyType: e.target.value })} className="input-field">
                <option value="cpf">CPF</option>
                <option value="cnpj">CNPJ</option>
                <option value="email">E-mail</option>
                <option value="phone">Telefone</option>
                <option value="random">Chave aleatória</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Chave PIX</label>
              <input type="text" value={form.pixKey} onChange={(e) => setForm({ ...form, pixKey: e.target.value })} placeholder="Sua chave PIX" className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Nome do Titular</label>
              <input type="text" value={form.holderName} onChange={(e) => setForm({ ...form, holderName: e.target.value })} placeholder="Nome completo" className="input-field" />
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Solicitando...' : 'Solicitar Saque'}
          </button>
        </form>
      </div>

      {/* History */}
      <div className="card">
        <h2 className="text-lg font-semibold mb-4">Histórico de Saques</h2>
        {withdrawals.length === 0 ? (
          <p className="text-gray-400 text-center py-8">Nenhum saque solicitado</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-500">
                    <th className="pb-3 font-medium">Valor</th>
                    <th className="pb-3 font-medium">Chave PIX</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium hidden sm:table-cell">Data</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {withdrawals.map((w) => (
                    <tr key={w.id} className="hover:bg-gray-50">
                      <td className="py-3 font-medium">{formatMoney(w.amount)}</td>
                      <td className="py-3 text-gray-500 text-xs">
                        <span className="text-gray-400">{keyTypeLabels[w.pix_key_type]}:</span> {w.pix_key}
                      </td>
                      <td className="py-3">
                        {statusBadge(w.status)}
                        {w.rejection_reason && <p className="text-xs text-red-500 mt-1">{w.rejection_reason}</p>}
                      </td>
                      <td className="py-3 hidden sm:table-cell text-gray-500">{new Date(w.created_at).toLocaleDateString('pt-BR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-4">
                <button onClick={() => fetchWithdrawals(page - 1)} disabled={page <= 1} className="btn-secondary text-sm py-2 px-3 disabled:opacity-40">Anterior</button>
                <span className="py-2 text-sm text-gray-500">{page} / {totalPages}</span>
                <button onClick={() => fetchWithdrawals(page + 1)} disabled={page >= totalPages} className="btn-secondary text-sm py-2 px-3 disabled:opacity-40">Próxima</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
