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

const QUICK_VALUES = [10, 20, 50, 100, 200, 500];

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
  const [selectedQuick, setSelectedQuick] = useState<number | null>(null);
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

  const selectQuickValue = (val: number) => {
    setSelectedQuick(val);
    setAmount(val.toString());
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess('');
    const val = parseFloat(amount.replace(',', '.'));
    if (isNaN(val) || val <= 0) { setError('Informe um valor valido'); return; }
    if (val < 10) { setError('Valor minimo: R$ 10,00'); return; }
    if (val > 5000) { setError('Valor maximo: R$ 5.000,00'); return; }
    setLoading(true);
    try {
      const { data } = await api.post('/deposits', { amount: val });
      setActiveDeposit(data.deposit);
      setSuccess('Deposito criado! Realize o pagamento via PIX.');
      setAmount('');
      setSelectedQuick(null);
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

  const isQrCodeImage = (qr?: string) => {
    if (!qr) return false;
    return qr.startsWith('data:image') || qr.startsWith('http') || qr.length > 200;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <h1 style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 700, fontSize: '1.35rem', color: '#f5f8ff', margin: 0 }}>Depositos</h1>

      {/* Active PIX - Show at top when pending */}
      {activeDeposit && (activeDeposit.pix_copy_paste || activeDeposit.pix_qr_code) && (
        <div className="cyber-card" style={{ borderColor: 'rgba(0,229,255,0.3)', background: 'rgba(0,229,255,0.04)' }}>
          <h2 style={{ color: '#00e5ff', fontFamily: "'Orbitron', sans-serif", fontWeight: 700, fontSize: '1rem', margin: '0 0 0.75rem' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00e5ff" strokeWidth={2} style={{ verticalAlign: 'middle', marginRight: '0.5rem' }}>
              <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
            </svg>
            Pagamento PIX pendente
          </h2>
          <p style={{ color: 'rgba(199,249,255,0.6)', fontSize: '0.88rem', marginBottom: '1rem' }}>
            Valor: <strong style={{ color: '#45ff9a', fontFamily: "'Orbitron', sans-serif", fontSize: '1.1rem' }}>{fmt(activeDeposit.amount)}</strong>
          </p>

          {/* QR Code Image */}
          {activeDeposit.pix_qr_code && isQrCodeImage(activeDeposit.pix_qr_code) && (
            <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'inline-block', background: '#fff', padding: '12px', borderRadius: 12 }}>
                <img
                  src={activeDeposit.pix_qr_code.startsWith('data:') || activeDeposit.pix_qr_code.startsWith('http')
                    ? activeDeposit.pix_qr_code
                    : `data:image/png;base64,${activeDeposit.pix_qr_code}`}
                  alt="QR Code PIX"
                  style={{ width: 200, height: 200 }}
                />
              </div>
              <p style={{ color: 'rgba(199,249,255,0.5)', fontSize: '0.75rem', marginTop: '0.5rem' }}>
                Escaneie o QR Code com o app do seu banco
              </p>
            </div>
          )}

          {/* Copy-paste code */}
          {activeDeposit.pix_copy_paste && (
            <div style={{ background: 'rgba(5,6,17,0.6)', borderRadius: 10, padding: '0.85rem', marginBottom: '0.75rem' }}>
              <p style={{ color: 'rgba(199,249,255,0.4)', fontSize: '0.72rem', marginBottom: '0.4rem' }}>Codigo PIX (Copia e Cola):</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <code style={{ flex: 1, fontSize: '0.72rem', color: '#c7f9ff', background: 'rgba(0,229,255,0.04)', padding: '0.5rem', borderRadius: 6, wordBreak: 'break-all', border: '1px solid rgba(0,229,255,0.1)', maxHeight: '4rem', overflow: 'auto' }}>
                  {activeDeposit.pix_copy_paste}
                </code>
                <button onClick={() => handleCopy(activeDeposit.pix_copy_paste!)} className="cyber-auth-btn" style={{ maxWidth: 100, padding: '0.5rem 0.75rem', fontSize: '0.78rem', marginTop: 0, flexShrink: 0 }}>
                  {copied ? 'Copiado!' : 'Copiar'}
                </button>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(69,255,154,0.06)', border: '1px solid rgba(69,255,154,0.15)', borderRadius: 8, padding: '0.6rem 0.85rem' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#45ff9a" strokeWidth={2}><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            <p style={{ color: 'rgba(199,249,255,0.5)', fontSize: '0.78rem', margin: 0 }}>O saldo sera creditado automaticamente apos a confirmacao do pagamento.</p>
          </div>
        </div>
      )}

      {/* Quick Values */}
      <div className="cyber-card">
        <h2 style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 700, fontSize: '1rem', color: '#f5f8ff', margin: '0 0 0.75rem' }}>Escolha um valor</h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', marginBottom: '1rem' }}>
          {QUICK_VALUES.map(val => (
            <button
              key={val}
              type="button"
              onClick={() => selectQuickValue(val)}
              style={{
                padding: '0.75rem 0.5rem',
                borderRadius: 10,
                border: selectedQuick === val ? '2px solid #00e5ff' : '1px solid rgba(199,249,255,0.1)',
                background: selectedQuick === val ? 'rgba(0,229,255,0.1)' : 'rgba(15,20,40,0.6)',
                color: selectedQuick === val ? '#00e5ff' : '#c7f9ff',
                fontFamily: "'Orbitron', sans-serif",
                fontWeight: 700,
                fontSize: '0.9rem',
                cursor: 'pointer',
                transition: 'all 0.2s',
                boxShadow: selectedQuick === val ? '0 0 15px rgba(0,229,255,0.2)' : 'none',
              }}
            >
              <span style={{ fontSize: '0.65rem', color: 'rgba(199,249,255,0.4)', display: 'block', marginBottom: '0.15rem' }}>R$</span>
              {val}
            </button>
          ))}
        </div>

        {/* Custom value */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', color: 'rgba(199,249,255,0.5)', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.3rem' }}>Ou digite outro valor:</label>
          <input
            type="text"
            value={amount}
            onChange={(e) => { setAmount(e.target.value); setSelectedQuick(null); }}
            placeholder="Ex: 50.00"
            className="cyber-input"
            style={{ paddingLeft: '0.85rem' }}
          />
        </div>

        {error && <div className="cyber-auth-error" style={{ marginBottom: '0.75rem' }}>{error}</div>}
        {success && <div className="cyber-auth-success" style={{ marginBottom: '0.75rem' }}>{success}</div>}

        <button
          onClick={handleDeposit}
          disabled={loading || !amount}
          className="cyber-deposit-gradient-btn"
          style={{ width: '100%', justifyContent: 'center', padding: '0.85rem', fontSize: '0.95rem', opacity: !amount ? 0.5 : 1 }}
        >
          {loading ? (
            <div className="spinner" style={{ width: 18, height: 18, border: '2px solid rgba(5,6,17,0.3)', borderTopColor: '#050611', borderRadius: '50%' }} />
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
          )}
          {loading ? 'Gerando...' : `Gerar deposito de ${amount ? fmt(parseFloat(amount.replace(',', '.')) || 0) : 'R$ 0,00'}`}
        </button>
      </div>

      {/* History */}
      <div className="cyber-card">
        <h2 style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 700, fontSize: '1rem', color: '#f5f8ff', margin: '0 0 0.75rem' }}>Historico de Depositos</h2>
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
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {d.status === 'pending' && d.pix_copy_paste && (
                      <button
                        onClick={() => setActiveDeposit(d)}
                        style={{ background: 'rgba(0,229,255,0.08)', border: '1px solid rgba(0,229,255,0.2)', borderRadius: 6, color: '#00e5ff', padding: '0.3rem 0.6rem', fontSize: '0.7rem', cursor: 'pointer', fontFamily: "'Chakra Petch', sans-serif", fontWeight: 600 }}
                      >
                        Ver PIX
                      </button>
                    )}
                    <StatusBadge status={d.status} />
                  </div>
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
