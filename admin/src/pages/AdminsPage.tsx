import React, { useEffect, useState } from 'react';
import api from '../services/api';

const roleLabels: Record<string, string> = {
  super_admin: 'Super Admin',
  manager: 'Gerente',
  financial_operator: 'Operador Financeiro',
  operator: 'Operador',
};

export default function AdminsPage() {
  const [admins, setAdmins] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'operator' });
  const [error, setError] = useState('');

  const fetchAdmins = async () => {
    const { data } = await api.get('/admin/admins');
    setAdmins(data.admins);
  };

  useEffect(() => { fetchAdmins().catch(() => {}); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/admin/admins', form);
      setShowForm(false);
      setForm({ name: '', email: '', password: '', role: 'operator' });
      fetchAdmins();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao criar administrador');
    }
  };

  const toggleStatus = async (admin: any) => {
    const newStatus = admin.status === 'active' ? 'suspended' : 'active';
    if (!confirm(`${newStatus === 'active' ? 'Ativar' : 'Suspender'} ${admin.name}?`)) return;
    try {
      await api.put(`/admin/admins/${admin.id}`, { status: newStatus });
      fetchAdmins();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erro');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Administradores</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary">Novo Administrador</button>
      </div>

      {showForm && (
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Novo Administrador</h2>
          {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Nome</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">E-mail</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Senha</label>
              <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-field" required minLength={8} />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Nível de Acesso</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="input-field">
                <option value="operator">Operador</option>
                <option value="financial_operator">Operador Financeiro</option>
                <option value="manager">Gerente</option>
              </select>
            </div>
            <div className="sm:col-span-2 flex gap-3">
              <button type="submit" className="btn-primary">Criar</button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancelar</button>
            </div>
          </form>
        </div>
      )}

      <div className="table-container bg-white">
        <table className="admin-table">
          <thead>
            <tr><th>Nome</th><th>E-mail</th><th>Nível</th><th>Status</th><th>Último Login</th><th>Criado por</th><th>Ações</th></tr>
          </thead>
          <tbody>
            {admins.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-6 text-gray-400">Nenhum administrador</td></tr>
            ) : admins.map((a) => (
              <tr key={a.id}>
                <td className="font-medium">{a.name}</td>
                <td>{a.email}</td>
                <td><span className={`badge ${a.role === 'super_admin' ? 'badge-purple' : a.role === 'manager' ? 'badge-blue' : a.role === 'financial_operator' ? 'badge-green' : 'badge-gray'}`}>{roleLabels[a.role] || a.role}</span></td>
                <td><span className={`badge ${a.status === 'active' ? 'badge-green' : 'badge-red'}`}>{a.status}</span></td>
                <td>{a.last_login ? new Date(a.last_login).toLocaleString('pt-BR') : 'Nunca'}</td>
                <td>{a.created_by_name || '-'}</td>
                <td>
                  {a.role !== 'super_admin' && (
                    <button onClick={() => toggleStatus(a)} className={`text-xs px-2 py-1 ${a.status === 'active' ? 'btn-warning' : 'btn-success'}`}>
                      {a.status === 'active' ? 'Suspender' : 'Ativar'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
