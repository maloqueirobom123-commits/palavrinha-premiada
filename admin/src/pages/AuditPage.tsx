import React, { useEffect, useState } from 'react';
import api from '../services/api';

interface AuditEntry {
  id: string;
  admin_id: string;
  admin_name: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: any;
  ip_address: string;
  created_at: string;
}

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');
  const [adminId, setAdminId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    const params: any = { page, limit: 25 };
    if (action) params.action = action;
    if (entityType) params.entity_type = entityType;
    if (adminId) params.admin_id = adminId;
    if (dateFrom) params.date_from = dateFrom;
    if (dateTo) params.date_to = dateTo;
    try {
      const { data } = await api.get('/admin/audit', { params });
      setLogs(data.logs);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch {
      setLogs([]);
    }
    setLoading(false);
  };

  useEffect(() => { fetchLogs(); }, [page]);

  const handleFilter = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchLogs();
  };

  const fmtDate = (d: string) => new Date(d).toLocaleString('pt-BR');

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Logs de Auditoria</h1>

      <form onSubmit={handleFilter} className="card grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
        <div>
          <label className="text-xs font-medium text-gray-600">Ação</label>
          <input value={action} onChange={(e) => setAction(e.target.value)} placeholder="Ex: approve_deposit" className="input-field" />
        </div>
        <div>
          <label className="text-xs font-medium text-gray-600">Tipo de Entidade</label>
          <select value={entityType} onChange={(e) => setEntityType(e.target.value)} className="input-field">
            <option value="">Todos</option>
            <option value="user">Usuário</option>
            <option value="deposit">Depósito</option>
            <option value="withdrawal">Saque</option>
            <option value="game">Jogo</option>
            <option value="admin">Admin</option>
            <option value="setting">Configuração</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-gray-600">De</label>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="input-field" />
        </div>
        <div>
          <label className="text-xs font-medium text-gray-600">Até</label>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="input-field" />
        </div>
        <button type="submit" className="btn-primary h-10">Filtrar</button>
      </form>

      <div className="card overflow-x-auto">
        {loading ? (
          <div className="text-center py-8 text-gray-400">Carregando...</div>
        ) : logs.length === 0 ? (
          <div className="text-center py-8 text-gray-400">Nenhum log encontrado</div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Data</th>
                <th>Admin</th>
                <th>Ação</th>
                <th>Entidade</th>
                <th>ID Entidade</th>
                <th>IP</th>
                <th>Detalhes</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="whitespace-nowrap text-xs">{fmtDate(log.created_at)}</td>
                  <td className="text-sm">{log.admin_name || log.admin_id?.slice(0, 8)}</td>
                  <td><span className="badge badge-info text-xs">{log.action}</span></td>
                  <td className="text-sm">{log.entity_type}</td>
                  <td className="font-mono text-xs">{log.entity_id?.slice(0, 8)}...</td>
                  <td className="font-mono text-xs">{log.ip_address}</td>
                  <td className="text-xs max-w-xs truncate">{log.details ? JSON.stringify(log.details) : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t">
            <span className="text-sm text-gray-500">Página {page} de {totalPages}</span>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary text-sm px-3 py-1">Anterior</button>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-secondary text-sm px-3 py-1">Próxima</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
