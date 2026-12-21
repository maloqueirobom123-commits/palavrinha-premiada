import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

export default function UserDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [tab, setTab] = useState<'deposits' | 'withdrawals' | 'games' | 'transactions'>('deposits');
  const [tabData, setTabData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddBalance, setShowAddBalance] = useState(false);
  const [balanceAmount, setBalanceAmount] = useState('');
  const [balanceDesc, setBalanceDesc] = useState('');
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [influencerLoading, setInfluencerLoading] = useState(false);

  useEffect(() => {
    api.get(`/admin/users/${id}`).then(({ data }) => { setUser(data.user); setLoading(false); }).catch(() => { setLoading(false); });
  }, [id]);

  useEffect(() => {
    if (!id) return;
    api.get(`/admin/users/${id}/${tab}`).then(({ data }) => {
      setTabData(data[tab] || data.games || data.transactions || []);
    }).catch(() => setTabData([]));
  }, [id, tab]);

  if (loading) return <div className="text-center py-12 text-gray-400">Carregando...</div>;
  if (!user) return <div className="text-center py-12 text-gray-400">Usuário não encontrado</div>;

  const handleToggleInfluencer = async () => {
    const next = !user.is_influencer;
    if (!confirm(`${next ? 'Ativar' : 'Desativar'} modo influenciador para ${user.name}?`)) return;
    setInfluencerLoading(true);
    try {
      const { data } = await api.put(`/admin/users/${id}/influencer`, { is_influencer: next });
      setUser({ ...user, is_influencer: data.user.is_influencer });
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erro');
    } finally { setInfluencerLoading(false); }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!confirm(`Deseja alterar o status para ${newStatus}?`)) return;
    try {
      await api.put(`/admin/users/${id}/status`, { status: newStatus });
      setUser({ ...user, status: newStatus });
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erro');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/users')} className="btn-secondary">← Voltar</button>
        <h1 className="text-2xl font-bold text-gray-900">Detalhes do Usuário</h1>
      </div>

      {/* User Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card lg:col-span-2">
          <h2 className="text-lg font-semibold mb-4">Informações</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div><span className="text-gray-500">Nome:</span> <span className="font-medium">{user.name}</span></div>
            <div><span className="text-gray-500">E-mail:</span> <span className="font-medium">{user.email}</span></div>
            <div><span className="text-gray-500">Telefone:</span> <span className="font-medium">{user.phone || '-'}</span></div>
            <div><span className="text-gray-500">CPF:</span> <span className="font-medium">{user.cpf || '-'}</span></div>
            <div><span className="text-gray-500">Status:</span> <span className={`badge ${user.status === 'active' ? 'badge-green' : user.status === 'suspended' ? 'badge-yellow' : 'badge-red'}`}>{user.status}</span></div>
            <div><span className="text-gray-500">Cadastro:</span> <span className="font-medium">{new Date(user.created_at).toLocaleString('pt-BR')}</span></div>
            <div><span className="text-gray-500">Último Login:</span> <span className="font-medium">{user.last_login ? new Date(user.last_login).toLocaleString('pt-BR') : 'Nunca'}</span></div>
            <div><span className="text-gray-500">ID:</span> <span className="font-mono text-xs">{user.id}</span></div>
            <div><span className="text-gray-500">Influenciador:</span> <span className={`badge ${user.is_influencer ? 'badge-purple' : 'badge-gray'}`}>{user.is_influencer ? 'Sim' : 'Nao'}</span></div>
          </div>
          <div className="flex gap-2 mt-4 flex-wrap">
            {user.status !== 'active' && <button onClick={() => handleStatusChange('active')} className="btn-success">Ativar</button>}
            {user.status !== 'blocked' && <button onClick={() => handleStatusChange('blocked')} className="btn-danger">Bloquear</button>}
            {user.status === 'active' && <button onClick={() => handleStatusChange('suspended')} className="btn-warning">Suspender</button>}
            <button onClick={handleToggleInfluencer} disabled={influencerLoading} className={user.is_influencer ? 'btn-secondary' : 'btn-primary'} style={{ marginLeft: 'auto' }}>
              {influencerLoading ? '...' : user.is_influencer ? 'Remover Influenciador' : 'Ativar Influenciador'}
            </button>
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Carteira</h2>
          <div className="space-y-3">
            <div className="flex justify-between"><span className="text-gray-500">Saldo:</span><span className="font-bold text-lg">{fmt(parseFloat(user.balance || 0))}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Bônus:</span><span>{fmt(parseFloat(user.bonus_balance || 0))}</span></div>
            <hr />
            <div className="flex justify-between text-sm"><span className="text-gray-500">Total Depositado:</span><span className="text-green-600">{fmt(parseFloat(user.total_deposited || 0))}</span></div>
            <div className="flex justify-between text-sm"><span className="text-gray-500">Total Sacado:</span><span className="text-red-600">{fmt(parseFloat(user.total_withdrawn || 0))}</span></div>
            <div className="flex justify-between text-sm"><span className="text-gray-500">Total Ganho:</span><span className="text-blue-600">{fmt(parseFloat(user.total_won || 0))}</span></div>
            <div className="flex justify-between text-sm"><span className="text-gray-500">Total Gasto:</span><span>{fmt(parseFloat(user.total_spent || 0))}</span></div>
          </div>
          <button onClick={() => setShowAddBalance(true)} className="btn-primary w-full mt-4">+ Adicionar Saldo</button>
          {showAddBalance && (
            <div className="mt-3 p-3 bg-gray-50 rounded-lg space-y-2">
              <input type="number" placeholder="Valor (ex: 50)" value={balanceAmount} onChange={e => setBalanceAmount(e.target.value)} className="input-field" step="0.01" min="0.01" />
              <input type="text" placeholder="Descrição (opcional)" value={balanceDesc} onChange={e => setBalanceDesc(e.target.value)} className="input-field" />
              <div className="flex gap-2">
                <button disabled={balanceLoading || !balanceAmount} onClick={async () => {
                  setBalanceLoading(true);
                  try {
                    const { data } = await api.post(`/admin/users/${id}/balance`, { amount: balanceAmount, description: balanceDesc });
                    alert(data.message);
                    setUser({ ...user, balance: data.wallet.balance, bonus_balance: data.wallet.bonus_balance });
                    setShowAddBalance(false); setBalanceAmount(''); setBalanceDesc('');
                  } catch (err: any) { alert(err.response?.data?.error || 'Erro'); }
                  finally { setBalanceLoading(false); }
                }} className="btn-success flex-1">{balanceLoading ? 'Creditando...' : 'Creditar'}</button>
                <button onClick={() => { setShowAddBalance(false); setBalanceAmount(''); setBalanceDesc(''); }} className="btn-secondary flex-1">Cancelar</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="card">
        <div className="flex gap-2 border-b border-gray-200 mb-4 overflow-x-auto">
          {(['deposits', 'withdrawals', 'games', 'transactions'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${tab === t ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              {t === 'deposits' ? 'Depósitos' : t === 'withdrawals' ? 'Saques' : t === 'games' ? 'Partidas' : 'Transações'}
            </button>
          ))}
        </div>

        <div className="table-container">
          <table className="admin-table">
            <thead>
              <tr>
                {tab === 'deposits' && <><th>Valor</th><th>Método</th><th>Status</th><th>Data</th></>}
                {tab === 'withdrawals' && <><th>Valor</th><th>Chave PIX</th><th>Status</th><th>Data</th></>}
                {tab === 'games' && <><th>Jogo</th><th>Status</th><th>Entrada</th><th>Prêmio</th><th>Data</th></>}
                {tab === 'transactions' && <><th>Tipo</th><th>Valor</th><th>Saldo Antes</th><th>Saldo Depois</th><th>Data</th></>}
              </tr>
            </thead>
            <tbody>
              {tabData.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-6 text-gray-400">Nenhum registro</td></tr>
              ) : tabData.map((item: any) => (
                <tr key={item.id}>
                  {tab === 'deposits' && <>
                    <td>{fmt(parseFloat(item.amount))}</td>
                    <td>{item.payment_method}</td>
                    <td><span className={`badge ${item.status === 'approved' ? 'badge-green' : item.status === 'pending' ? 'badge-yellow' : 'badge-red'}`}>{item.status}</span></td>
                    <td>{new Date(item.created_at).toLocaleString('pt-BR')}</td>
                  </>}
                  {tab === 'withdrawals' && <>
                    <td>{fmt(parseFloat(item.amount))}</td>
                    <td>{item.pix_key}</td>
                    <td><span className={`badge ${item.status === 'completed' ? 'badge-green' : item.status === 'pending' ? 'badge-yellow' : 'badge-red'}`}>{item.status}</span></td>
                    <td>{new Date(item.created_at).toLocaleString('pt-BR')}</td>
                  </>}
                  {tab === 'games' && <>
                    <td>{item.game_name}</td>
                    <td><span className={`badge ${item.status === 'won' ? 'badge-green' : item.status === 'lost' ? 'badge-red' : 'badge-yellow'}`}>{item.status}</span></td>
                    <td>{fmt(parseFloat(item.entry_fee))}</td>
                    <td>{fmt(parseFloat(item.prize_amount || 0))}</td>
                    <td>{new Date(item.created_at).toLocaleString('pt-BR')}</td>
                  </>}
                  {tab === 'transactions' && <>
                    <td><span className="badge badge-blue">{item.type}</span></td>
                    <td className={parseFloat(item.amount) >= 0 ? 'text-green-600' : 'text-red-600'}>{fmt(parseFloat(item.amount))}</td>
                    <td>{fmt(parseFloat(item.balance_before))}</td>
                    <td>{fmt(parseFloat(item.balance_after))}</td>
                    <td>{new Date(item.created_at).toLocaleString('pt-BR')}</td>
                  </>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
