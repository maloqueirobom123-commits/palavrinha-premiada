import React, { useEffect, useState } from 'react';
import api from '../services/api';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

export default function DepositsPage() {
  const [deposits, setDeposits] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [rejectModal, setRejectModal] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchDeposits = async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (status) params.status = status;
      if (search) params.search = search;
      const { data } = await api.get('/admin/deposits', { params });
      setDeposits(data.deposits);
      setTotal(data.total);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchDeposits(); }, [page, status]);

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); setPage(1); fetchDeposits(); };

  const handleApprove = async (id: string) => {
    if (!confirm('Aprovar este depósito?')) return;
    try {
      await api.post(`/admin/deposits/${id}/approve`);
      fetchDeposits();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erro ao aprovar');
    }
  };

  const handleReject = async () => {
    if (!rejectModal || !rejectReason) return;
    try {
      await api.post(`/admin/deposits/${rejectModal}/reject`, { reason: rejectReason });
      setRejectModal(null);
      setRejectReason('');
      fetchDeposits();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erro ao rejeitar');
    }
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Gerenciamento de Depósitos</h1>

      <div className="card">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por usuário, ID ou ID externo..." className="input-field flex-1" />
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input-field sm:w-40">
            <option value="">Todos</option>
            <option value="pending">Pendentes</option>
            <option value="confirmed">Confirmados</option>
            <option value="approved">Aprovados</option>
            <option value="rejected">Rejeitados</option>
            <option value="expired">Expirados</option>
          </select>
          <button type="submit" className="btn-primary">Buscar</button>
        </form>
      </div>

      <div className="table-container bg-white">
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Usuário</th>
              <th>Valor</th>
              <th>Método</th>
              <th>Status</th>
              <th>Data</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="text-center py-8 text-gray-400">Carregando...</td></tr>
            ) : deposits.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-8 text-gray-400">Nenhum depósito encontrado</td></tr>
            ) : deposits.map((d) => (
              <tr key={d.id}>
                <td className="font-mono text-xs">{d.id.slice(0, 8)}...</td>
                <td>
                  <div className="font-medium">{d.user_name}</div>
                  <div className="text-xs text-gray-400">{d.user_email}</div>
                </td>
                <td className="font-medium">{fmt(parseFloat(d.amount))}</td>
                <td>{d.payment_method}</td>
                <td>
                  <span className={`badge ${d.status === 'approved' ? 'badge-green' : d.status === 'confirmed' ? 'badge-blue' : d.status === 'pending' ? 'badge-yellow' : d.status === 'rejected' ? 'badge-red' : 'badge-gray'}`}>
                    {d.status}
                  </span>
                </td>
                <td>{new Date(d.created_at).toLocaleString('pt-BR')}</td>
                <td>
                  {(d.status === 'pending' || d.status === 'confirmed') && (
                    <div className="flex gap-1">
                      <button onClick={() => handleApprove(d.id)} className="btn-success text-xs px-2 py-1">Aprovar</button>
                      <button onClick={() => setRejectModal(d.id)} className="btn-danger text-xs px-2 py-1">Rejeitar</button>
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
          <span className="text-sm text-gray-500">{total} depósitos</span>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary">Anterior</button>
            <span className="px-3 py-2 text-sm">Página {page} de {totalPages}</span>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-secondary">Próxima</button>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Rejeitar Depósito</h3>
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
