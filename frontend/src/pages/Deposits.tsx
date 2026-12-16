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

const fmt = (v: number | string) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v));

const statusStyles: Record<string, { bg: string; border: string; color: string; label: string }> = {
  pending: { bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.25)', color: '#f59e0b', label: 'Pendente' },
  confirmed: { bg: 'rgba(0,229,255,0.08)', border: 'rgba(0,229,255,0.25)', color: '#00e5ff', label: 'Confirmado' },
  approved: { bg: 'rgba(69,255,154,0.08)', border: 'rgba(69,255,154,0.25)', color: '#45ff9a', label: 'Aprovado' },
  rejected: { bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.25)', color: '#fca5a5', label: 'Rejeitado' },
  expired: { bg: 'rgba(199,249,255,0.04)', border: 'rgba(199,249,255,0.1)', color: 'rgba(199,249,255,0.4)', label: 'Expirado' },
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
    setError(''); setSuccess('');
    const val = parseFloat(amount.replace(',', '.'));
    if (isNaN(val) || val <= 0) { setError('Informe um valor valido'); return; }
    setLoading(true);
    try {
      const { data } = await api.post('/deposits', { amount: val });
      setActiveDeposit(data.deposit);
      setSuccess('Deposito criado! Realize o pagamento via PIX.');
      setAmount('');
      fetchDeposits();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao criar deposito');
    } finally { setLoading(false); }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <h1 style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 700, fontSize: '1.35rem', color: '#f5f8ff', margin: 0 }}>Depositos</h1>

      {/* Form */}
      <div className="cyber-card">
        <h2>Novo Deposito via PIX</h2>
        {error && <div className="cyber-auth-error" style={{ marginBottom: '0.75rem' }}>{error}</div>}
        {success && <div className="cyber-auth-success" style={{ marginBottom: '0.75rem' }}>{success}</div>}

        <form onSubmit={handleDeposit} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'flex-end' }}>
          <div style={{ flex: '1 1 200px' }}>
            <label style={{ display: 'block', color: 'rgba(199,249,255,0.7)', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.4rem' }}>Valor (R$)</label>
            <input type="text" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Ex: 50.00" className="cyber-input" style={{ paddingLeft: '0.85rem' }} />
            <p style={{ color: 'rgba(199,249,255,0.3)', fontSize: '0.72rem', marginTop: '0.3rem' }}>Minimo: R$ 10,00 | Maximo: R$ 5.000,00</p>
          </div>
          <button type="submit" disabled={loading} className="cyber-auth-btn" style={{ flex: '0 0 auto', maxWidth: 180 }}>
            {loading ? 'Criando...' : 'Depositar'}
          </button>
        </form>
      </div>

      {/* Active PIX */}
      {activeDeposit && activeDeposit.pix_copy_paste && (
        <div className="cyber-card" style={{ borderColor: 'rgba(0,229,255,0.3)', background: 'rgba(0,229,255,0.04)' }}>
          <h2 style={{ color: '#00e5ff' }}>Pagamento PIX pendente</h2>
          <p style={{ color: 'rgba(199,249,255,0.6)', fontSize: '0.88rem', marginBottom: '0.75rem' }}>
            Valor: <strong style={{ color: '#f5f8ff' }}>{fmt(activeDeposit.amount)}</strong>
          </p>
          <div style={{ background: 'rgba(5,6,17,0.6)', borderRadius: 10, padding: '0.85rem', marginBottom: '0.75rem' }}>
            <p style={{ color: 'rgba(199,249,255,0.4)', fontSize: '0.72rem', marginBottom: '0.4rem' }}>Codigo PIX (Copia e Cola):</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <code style={{ flex: 1, fontSize: '0.72rem', color: '#c7f9ff', background: 'rgba(0,229,255,0.04)', padding: '0.5rem', borderRadius: 6, wordBreak: 'break-all', border: '1px solid rgba(0,229,255,0.1)' }}>
                {activeDeposit.pix_copy_paste}
              </code>
              <button onClick={() => handleCopy(activeDeposit.pix_copy_paste!)} className="cyber-auth-btn" style={{ maxWidth: 100, padding: '0.5rem 0.75rem', fontSize: '0.78rem', marginTop: 0 }}>
                {copied ? 'Copiado!' : 'Copiar'}
              </button>
            </div>
          </div>
          <p style={{ color: 'rgba(199,249,255,0.3)', fontSize: '0.75rem' }}>O saldo sera creditado automaticamente apos a confirmacao do pagamento.</p>
        </div>
      )}

      {/* History */}
      <div className="cyber-card">
        <h2>Historico de Depositos</h2>
        {deposits.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'rgba(199,249,255,0.4)', padding: '2rem 0' }}>Nenhum deposito realizado</p>
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              {deposits.map((d) => (
                <div key={d.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: '1px solid rgba(0,229,255,0.04)' }}>
                  <div>
                    <p style={{ color: '#c7f9ff', fontWeight: 700, fontFamily: "'Orbitron', sans-serif", fontSize: '0.9rem', margin: 0 }}>{fmt(d.amount)}</p>
                    <p style={{ color: 'rgba(199,249,255,0.3)', fontSize: '0.72rem', margin: '0.1rem 0 0' }}>PIX - {new Date(d.created_at).toLocaleDateString('pt-BR')}</p>
                  </div>
                  <StatusBadge status={d.status} />
                </div>
              ))}
            </div>
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.75rem', marginTop: '1rem' }}>
                <button disabled={page <= 1} onClick={() => fetchDeposits(page - 1)} style={{ background: 'rgba(0,229,255,0.06)', border: '1px solid rgba(0,229,255,0.15)', borderRadius: 8, color: '#00e5ff', padding: '0.4rem 1rem', fontSize: '0.82rem', cursor: 'pointer', fontFamily: "'Chakra Petch', system-ui, sans-serif", opacity: page <= 1 ? 0.4 : 1 }}>Anterior</button>
                <span style={{ color: 'rgba(199,249,255,0.5)', fontSize: '0.82rem' }}>{page} / {totalPages}</span>
                <button disabled={page >= totalPages} onClick={() => fetchDeposits(page + 1)} style={{ background: 'rgba(0,229,255,0.06)', border: '1px solid rgba(0,229,255,0.15)', borderRadius: 8, color: '#00e5ff', padding: '0.4rem 1rem', fontSize: '0.82rem', cursor: 'pointer', fontFamily: "'Chakra Petch', system-ui, sans-serif", opacity: page >= totalPages ? 0.4 : 1 }}>Proximo</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
