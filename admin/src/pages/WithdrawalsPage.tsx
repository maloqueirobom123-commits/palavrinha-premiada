import React, { useEffect, useState } from 'react';
import api from '../services/api';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

export default function WithdrawalsPage() {
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [rejectModal, setRejectModal] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (status) params.status = status;
      if (search) params.search = search;
      const { data } = await api.get('/admin/withdrawals', { params });
      setWithdrawals(data.withdrawals);
      setTotal(data.total);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [page, status]);
  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); setPage(1); fetchData(); };

  const handleApprove = async (id: string) => {
    if (!confirm('Aprovar este saque e processar o pagamento?')) return;
    try {
      await api.post(`/admin/withdrawals/${id}/approve`);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erro ao aprovar');
    }
  };

  const handleReject = async () => {
    if (!rejectModal || !rejectReason) return;
    try {
      await api.post(`/admin/withdrawals/${rejectModal}/reject`, { reason: rejectReason });
      setRejectModal(null);
      setRejectReason('');
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erro ao rejeitar');
    }
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Gerenciamento de Saques</h1>

      <div className="card">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por usuário, chave PIX..." className="input-field flex-1" />
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input-field sm:w-40">
            <option value="">Todos</option>
            <option value="pending">Pendentes</option>
            <option value="approved">Aprovados</option>
            <option value="processing">Processando</option>
            <option value="completed">Concluídos</option>
            <option value="rejected">Rejeitados</option>
          </select>
          <button type="submit" className="btn-primary">Buscar</button>
        </form>
      </div>

      <div className="table-container bg-white">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Usuário</th>
              <th>Valor</th>
              <th>Chave PIX</th>
              <th>Titular</th>
              <th>Status</th>
              <th>Data</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="text-center py-8 text-gray-400">Carregando...</td></tr>
            ) : withdrawals.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-8 text-gray-400">Nenhum saque encontrado</td></tr>
            ) : withdrawals.map((w) => (
              <tr key={w.id}>
                <td>
                  <div className="font-medium">{w.user_name}</div>
                  <div className="text-xs text-gray-400">{w.user_email}</div>
                </td>
                <td className="font-medium">{fmt(parseFloat(w.amount))}</td>
                <td>
                  <div className="text-xs text-gray-400">{w.pix_key_type}</div>
                  <div className="font-mono text-xs">{w.pix_key}</div>
                </td>
                <td>{w.holder_name}</td>
                <td>
                  <span className={`badge ${w.status === 'completed' ? 'badge-green' : w.status === 'pending' ? 'badge-yellow' : w.status === 'processing' || w.status === 'approved' ? 'badge-blue' : 'badge-red'}`}>
                    {w.status}
                  </span>
                </td>
                <td>{new Date(w.created_at).toLocaleString('pt-BR')}</td>
                <td>
                  {w.status === 'pending' && (
                    <div className="flex gap-1">
                      <button onClick={() => handleApprove(w.id)} className="btn-success text-xs px-2 py-1">Aprovar</button>
                      <button onClick={() => setRejectModal(w.id)} className="btn-danger text-xs px-2 py-1">Rejeitar</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-500">{total} saques</span>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary">Anterior</button>
            <span className="px-3 py-2 text-sm">Página {page} de {totalPages}</span>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-secondary">Próxima</button>
          </div>
        </div>
      )}

      {rejectModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Rejeitar Saque</h3>
            <p className="text-sm text-gray-500 mb-3">O valor será estornado para a carteira do usuário.</p>
            <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Motivo da rejeição..." className="input-field mb-4" rows={3} />
            <div className="flex gap-3 justify-end">
              <button onClick={() => { setRejectModal(null); setRejectReason(''); }} className="btn-secondary">Cancelar</button>
              <button onClick={handleReject} disabled={!rejectReason} className="btn-danger">Rejeitar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
