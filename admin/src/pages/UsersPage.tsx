import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

export default function UsersPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      if (status) params.status = status;
      const { data } = await api.get('/admin/users', { params });
      setUsers(data.users);
      setTotal(data.total);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, [page, status]);

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); setPage(1); fetchUsers(); };

  const handleStatusChange = async (userId: string, newStatus: string) => {
    if (!confirm(`Deseja ${newStatus === 'active' ? 'ativar' : newStatus === 'blocked' ? 'bloquear' : 'suspender'} este usuário?`)) return;
    try {
      await api.put(`/admin/users/${userId}/status`, { status: newStatus });
      fetchUsers();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erro ao atualizar status');
    }
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Gerenciamento de Usuários</h1>

      {/* Filters */}
      <div className="card">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nome, e-mail, CPF ou ID..." className="input-field flex-1" />
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input-field sm:w-40">
            <option value="">Todos</option>
            <option value="active">Ativos</option>
            <option value="suspended">Suspensos</option>
            <option value="blocked">Bloqueados</option>
          </select>
          <button type="submit" className="btn-primary">Buscar</button>
        </form>
      </div>

      {/* Table */}
      <div className="table-container bg-white">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>E-mail</th>
              <th>CPF</th>
              <th>Status</th>
              <th>Saldo</th>
              <th>Último Login</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="text-center py-8 text-gray-400">Carregando...</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-8 text-gray-400">Nenhum usuário encontrado</td></tr>
            ) : users.map((u) => (
              <tr key={u.id} className="cursor-pointer" onClick={() => navigate(`/users/${u.id}`)}>
                <td className="font-medium">{u.name} {u.is_influencer && <span className="badge badge-purple ml-1" style={{ fontSize: '0.65rem' }}>INF</span>}</td>
                <td>{u.email}</td>
                <td>{u.cpf || '-'}</td>
                <td>
                  <span className={`badge ${u.status === 'active' ? 'badge-green' : u.status === 'suspended' ? 'badge-yellow' : 'badge-red'}`}>
                    {u.status === 'active' ? 'Ativo' : u.status === 'suspended' ? 'Suspenso' : 'Bloqueado'}
                  </span>
                </td>
                <td>{u.balance != null ? fmt(parseFloat(u.balance)) : '-'}</td>
                <td>{u.last_login ? new Date(u.last_login).toLocaleString('pt-BR') : 'Nunca'}</td>
                <td onClick={(e) => e.stopPropagation()}>
                  <div className="flex gap-1">
                    {u.status !== 'active' && <button onClick={() => handleStatusChange(u.id, 'active')} className="btn-success text-xs px-2 py-1">Ativar</button>}
                    {u.status !== 'blocked' && <button onClick={() => handleStatusChange(u.id, 'blocked')} className="btn-danger text-xs px-2 py-1">Bloquear</button>}
                    {u.status === 'active' && <button onClick={() => handleStatusChange(u.id, 'suspended')} className="btn-warning text-xs px-2 py-1">Suspender</button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-500">{total} usuários encontrados</span>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary">Anterior</button>
            <span className="px-3 py-2 text-sm">Página {page} de {totalPages}</span>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-secondary">Próxima</button>
          </div>
        </div>
      )}
    </div>
  );
}
