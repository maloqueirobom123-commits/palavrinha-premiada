import React, { useState, useEffect } from 'react';
import api from '../services/api';

interface Deposit {
  id: string;
  amount: string;
  status: string;
  payment_method: string;
  pix_qr_code?: string;
  pix_copy_paste?: string;
  pix_expiration?: string;
  created_at: string;
}

export default function Deposits() {
  const [amount, setAmount] = useState('');
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeDeposit, setActiveDeposit] = useState<Deposit | null>(null);
  const [copied, setCopied] = useState(false);

  const formatMoney = (v: number | string) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v));

  const fetchDeposits = async (p: number = 1) => {
    try {
      const { data } = await api.get(`/deposits?page=${p}&limit=10`);
      setDeposits(data.deposits);
      setTotalPages(data.totalPages);
      setPage(p);
    } catch {}
  };

  useEffect(() => { fetchDeposits(); }, []);

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const val = parseFloat(amount.replace(',', '.'));
    if (isNaN(val) || val <= 0) {
      setError('Informe um valor válido');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/deposits', { amount: val });
      setActiveDeposit(data.deposit);
      setSuccess('Depósito criado! Realize o pagamento via PIX.');
      setAmount('');
      fetchDeposits();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao criar depósito');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-blue-100 text-blue-800',
      approved: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
      expired: 'bg-gray-100 text-gray-800',
      cancelled: 'bg-gray-100 text-gray-500',
    };
    const labels: Record<string, string> = {
      pending: 'Pendente', confirmed: 'Confirmado', approved: 'Aprovado',
      rejected: 'Rejeitado', expired: 'Expirado', cancelled: 'Cancelado',
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${map[status] || 'bg-gray-100 text-gray-600'}`}>
        {labels[status] || status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Depósitos</h1>

      {/* Deposit Form */}
      <div className="card">
        <h2 className="text-lg font-semibold mb-4">Novo Depósito via PIX</h2>
        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>}
        {success && <div className="bg-green-50 text-green-600 p-3 rounded-lg mb-4 text-sm">{success}</div>}

        <form onSubmit={handleDeposit} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-600 mb-1">Valor (R$)</label>
            <input
              type="text"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Ex: 50.00"
              className="input-field"
            />
            <p className="text-xs text-gray-400 mt-1">Mínimo: R$ 10,00 | Máximo: R$ 5.000,00</p>
          </div>
          <div className="flex items-end">
            <button type="submit" disabled={loading} className="btn-primary w-full sm:w-auto">
              {loading ? 'Criando...' : 'Depositar'}
            </button>
          </div>
        </form>
      </div>

      {/* Active PIX */}
      {activeDeposit && activeDeposit.pix_copy_paste && (
        <div className="card border-primary-200 bg-primary-50/30">
          <h3 className="font-semibold text-primary-800 mb-3">Pagamento PIX pendente</h3>
          <p className="text-sm text-gray-600 mb-3">Valor: <strong>{formatMoney(activeDeposit.amount)}</strong></p>
          <div className="bg-white rounded-lg p-4 mb-3">
            <p className="text-xs text-gray-500 mb-1">Código PIX (Copia e Cola):</p>
            <div className="flex items-center gap-2">
              <code className="text-xs bg-gray-100 p-2 rounded flex-1 break-all">{activeDeposit.pix_copy_paste}</code>
              <button onClick={() => handleCopy(activeDeposit.pix_copy_paste!)} className="btn-primary text-sm py-2 px-4">
                {copied ? 'Copiado!' : 'Copiar'}
              </button>
            </div>
          </div>
          <p className="text-xs text-gray-400">O saldo será creditado automaticamente após a confirmação do pagamento.</p>
        </div>
      )}

      {/* Deposit History */}
      <div className="card">
        <h2 className="text-lg font-semibold mb-4">Histórico de Depósitos</h2>
        {deposits.length === 0 ? (
          <p className="text-gray-400 text-center py-8">Nenhum depósito realizado</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-500">
                    <th className="pb-3 font-medium">Valor</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium hidden sm:table-cell">Método</th>
                    <th className="pb-3 font-medium">Data</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {deposits.map((d) => (
                    <tr key={d.id} className="hover:bg-gray-50">
                      <td className="py-3 font-medium">{formatMoney(d.amount)}</td>
                      <td className="py-3">{statusBadge(d.status)}</td>
                      <td className="py-3 hidden sm:table-cell text-gray-500">PIX</td>
                      <td className="py-3 text-gray-500">{new Date(d.created_at).toLocaleDateString('pt-BR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-4">
                <button onClick={() => fetchDeposits(page - 1)} disabled={page <= 1} className="btn-secondary text-sm py-2 px-3 disabled:opacity-40">Anterior</button>
                <span className="py-2 text-sm text-gray-500">{page} / {totalPages}</span>
                <button onClick={() => fetchDeposits(page + 1)} disabled={page >= totalPages} className="btn-secondary text-sm py-2 px-3 disabled:opacity-40">Próxima</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
