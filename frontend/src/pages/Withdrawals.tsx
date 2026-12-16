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

const fmt = (v: number | string) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v));

const statusStyles: Record<string, { bg: string; border: string; color: string; label: string }> = {
  pending: { bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.25)', color: '#f59e0b', label: 'Pendente' },
  approved: { bg: 'rgba(0,229,255,0.08)', border: 'rgba(0,229,255,0.25)', color: '#00e5ff', label: 'Aprovado' },
  processing: { bg: 'rgba(0,229,255,0.08)', border: 'rgba(0,229,255,0.25)', color: '#00e5ff', label: 'Processando' },
  completed: { bg: 'rgba(69,255,154,0.08)', border: 'rgba(69,255,154,0.25)', color: '#45ff9a', label: 'Concluido' },
  rejected: { bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.25)', color: '#fca5a5', label: 'Rejeitado' },
  cancelled: { bg: 'rgba(199,249,255,0.04)', border: 'rgba(199,249,255,0.1)', color: 'rgba(199,249,255,0.3)', label: 'Cancelado' },
};

function StatusBadge({ status }: { status: string }) {
  const s = statusStyles[status] || statusStyles.cancelled;
  return (
    <span style={{ display: 'inline-block', padding: '0.2rem 0.65rem', borderRadius: 999, fontSize: '0.72rem', fontWeight: 600, background: s.bg, border: `1px solid ${s.border}`, color: s.color }}>
      {s.label}
    </span>
  );
}

const keyTypeLabels: Record<string, string> = {
  cpf: 'CPF', cnpj: 'CNPJ', email: 'E-mail', phone: 'Telefone', random: 'Chave aleatoria',
};

const selectStyle: React.CSSProperties = {
  width: '100%', background: 'rgba(5,6,17,0.6)', border: '1px solid rgba(199,249,255,0.1)',
  borderRadius: 10, color: '#f5f8ff', padding: '0.75rem 0.85rem', fontSize: '0.92rem',
  fontFamily: "'Chakra Petch', system-ui, sans-serif", outline: 'none',
};

export default function Withdrawals() {
  const { wallet, refreshUser } = useAuth();
  const [form, setForm] = useState({ amount: '', pixKeyType: 'cpf', pixKey: '', holderName: '', holderCpf: '' });
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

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
    setError(''); setSuccess('');
    const val = parseFloat(form.amount.replace(',', '.'));
    if (isNaN(val) || val <= 0) { setError('Informe um valor valido'); return; }
    if (!form.pixKey.trim()) { setError('Informe a chave PIX'); return; }
    if (!form.holderName.trim()) { setError('Informe o nome do titular'); return; }

    setLoading(true);
    try {
      await api.post('/withdrawals', {
        amount: val, pixKeyType: form.pixKeyType, pixKey: form.pixKey.trim(),
        holderName: form.holderName.trim(), holderCpf: form.holderCpf.trim() || undefined,
      });
      setSuccess('Saque solicitado com sucesso! Aguarde a aprovacao.');
      setForm({ amount: '', pixKeyType: 'cpf', pixKey: '', holderName: '', holderCpf: '' });
      fetchWithdrawals();
      refreshUser();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao solicitar saque');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <h1 style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 700, fontSize: '1.35rem', color: '#f5f8ff', margin: 0 }}>Saques</h1>

      {/* Form */}
      <div className="cyber-card">
        <h2>Solicitar Saque via PIX</h2>
        {wallet && (
          <p style={{ color: 'rgba(199,249,255,0.5)', fontSize: '0.85rem', marginBottom: '1rem' }}>
            Saldo disponivel: <strong style={{ color: '#00e5ff', fontFamily: "'Orbitron', sans-serif" }}>{fmt(wallet.balance)}</strong>
          </p>
        )}
        {error && <div className="cyber-auth-error" style={{ marginBottom: '0.75rem' }}>{error}</div>}
        {success && <div className="cyber-auth-success" style={{ marginBottom: '0.75rem' }}>{success}</div>}

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
            <div className="cyber-field">
              <label>Valor (R$)</label>
              <input type="text" className="cyber-input" style={{ paddingLeft: '0.85rem' }} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="Ex: 100.00" />
              <p className="cyber-field-hint">Minimo: R$ 20,00</p>
            </div>
            <div className="cyber-field">
              <label>Tipo de Chave PIX</label>
              <select value={form.pixKeyType} onChange={(e) => setForm({ ...form, pixKeyType: e.target.value })} style={selectStyle}>
                <option value="cpf">CPF</option>
                <option value="cnpj">CNPJ</option>
                <option value="email">E-mail</option>
                <option value="phone">Telefone</option>
                <option value="random">Chave aleatoria</option>
              </select>
            </div>
            <div className="cyber-field">
              <label>Chave PIX</label>
              <input type="text" className="cyber-input" style={{ paddingLeft: '0.85rem' }} value={form.pixKey} onChange={(e) => setForm({ ...form, pixKey: e.target.value })} placeholder="Sua chave PIX" />
            </div>
            <div className="cyber-field">
              <label>Nome do Titular</label>
              <input type="text" className="cyber-input" style={{ paddingLeft: '0.85rem' }} value={form.holderName} onChange={(e) => setForm({ ...form, holderName: e.target.value })} placeholder="Nome completo" />
            </div>
          </div>
          <button type="submit" disabled={loading} className="cyber-auth-btn">
            {loading ? <div className="spinner" /> : null}
            {loading ? 'Solicitando...' : 'Solicitar Saque'}
          </button>
        </form>
      </div>

      {/* History */}
      <div className="cyber-card">
        <h2>Historico de Saques</h2>
        {withdrawals.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'rgba(199,249,255,0.4)', padding: '2rem 0' }}>Nenhum saque solicitado</p>
        ) : (
          <>
            {withdrawals.map((w) => (
              <div key={w.id} style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: '1px solid rgba(0,229,255,0.04)', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div style={{ minWidth: 0 }}>
                  <p style={{ color: '#c7f9ff', fontWeight: 700, fontFamily: "'Orbitron', sans-serif", fontSize: '0.9rem', margin: 0 }}>{fmt(w.amount)}</p>
                  <p style={{ color: 'rgba(199,249,255,0.4)', fontSize: '0.72rem', margin: '0.1rem 0' }}>
                    {keyTypeLabels[w.pix_key_type] || w.pix_key_type}: <span style={{ color: 'rgba(199,249,255,0.55)' }}>{w.pix_key}</span>
                  </p>
                  <p style={{ color: 'rgba(199,249,255,0.3)', fontSize: '0.7rem', margin: 0 }}>{w.holder_name} - {new Date(w.created_at).toLocaleDateString('pt-BR')}</p>
                  {w.rejection_reason && <p style={{ color: '#fca5a5', fontSize: '0.72rem', margin: '0.2rem 0 0' }}>Motivo: {w.rejection_reason}</p>}
                </div>
                <StatusBadge status={w.status} />
              </div>
            ))}
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.75rem', marginTop: '1rem' }}>
                <button disabled={page <= 1} onClick={() => fetchWithdrawals(page - 1)} style={{ background: 'rgba(0,229,255,0.06)', border: '1px solid rgba(0,229,255,0.15)', borderRadius: 8, color: '#00e5ff', padding: '0.4rem 1rem', fontSize: '0.82rem', cursor: 'pointer', fontFamily: "'Chakra Petch', system-ui, sans-serif", opacity: page <= 1 ? 0.4 : 1 }}>Anterior</button>
                <span style={{ color: 'rgba(199,249,255,0.5)', fontSize: '0.82rem' }}>{page} / {totalPages}</span>
                <button disabled={page >= totalPages} onClick={() => fetchWithdrawals(page + 1)} style={{ background: 'rgba(0,229,255,0.06)', border: '1px solid rgba(0,229,255,0.15)', borderRadius: 8, color: '#00e5ff', padding: '0.4rem 1rem', fontSize: '0.82rem', cursor: 'pointer', fontFamily: "'Chakra Petch', system-ui, sans-serif", opacity: page >= totalPages ? 0.4 : 1 }}>Proximo</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
