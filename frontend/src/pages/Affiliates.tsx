import React, { useEffect, useState } from 'react';
import api from '../services/api';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

export default function Affiliates() {
  const [data, setData] = useState<any>(null);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get('/affiliates/me'),
      api.get('/affiliates/referrals'),
    ]).then(([me, refs]) => {
      setData(me.data);
      setReferrals(refs.data.referrals);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const copyLink = () => {
    if (data?.link) {
      navigator.clipboard.writeText(data.link).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  if (loading) return <div className="cyber-loading">Carregando...</div>;

  return (
    <div className="cyber-page">
      <h1 className="cyber-page-title">Afiliados</h1>
      <p className="cyber-page-subtitle">Convide amigos e ganhe comissao</p>

      {data && (
        <>
          <div className="cyber-card" style={{ marginBottom: '1.5rem' }}>
            <h2 className="cyber-card-title">Seu Link de Indicacao</h2>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                readOnly value={data.link} className="cyber-input"
                style={{ flex: 1, minWidth: '200px', fontSize: '0.85rem' }}
              />
              <button onClick={copyLink} className="cyber-btn cyber-btn-primary" style={{ whiteSpace: 'nowrap' }}>
                {copied ? 'Copiado!' : 'Copiar Link'}
              </button>
            </div>
            <p style={{ marginTop: '0.5rem', fontSize: '0.8rem', opacity: 0.6 }}>
              Codigo: <strong>{data.code}</strong> | Comissao: <strong>{data.commissionPercent}%</strong>
            </p>
          </div>

          <div className="cyber-stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div className="cyber-card cyber-stat-card">
              <span className="cyber-stat-label">Total Indicados</span>
              <span className="cyber-stat-value">{data.totalReferrals}</span>
            </div>
            <div className="cyber-card cyber-stat-card">
              <span className="cyber-stat-label">Indicados Ativos</span>
              <span className="cyber-stat-value" style={{ color: '#45ff9a' }}>{data.activeReferrals}</span>
            </div>
            <div className="cyber-card cyber-stat-card">
              <span className="cyber-stat-label">Total Ganho</span>
              <span className="cyber-stat-value" style={{ color: '#00e5ff' }}>{fmt(data.totalEarned)}</span>
            </div>
          </div>
        </>
      )}

      <div className="cyber-card">
        <h2 className="cyber-card-title">Seus Indicados</h2>
        {referrals.length === 0 ? (
          <p style={{ textAlign: 'center', opacity: 0.5, padding: '2rem 0' }}>
            Nenhum indicado ainda. Compartilhe seu link!
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="cyber-table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Status</th>
                  <th>Ganho</th>
                  <th>Data</th>
                </tr>
              </thead>
              <tbody>
                {referrals.map((r: any) => (
                  <tr key={r.id}>
                    <td>{r.name}</td>
                    <td>
                      <span className={`cyber-badge ${r.status === 'active' ? 'cyber-badge-green' : 'cyber-badge-red'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td>{fmt(parseFloat(r.earned || 0))}</td>
                    <td>{new Date(r.created_at).toLocaleDateString('pt-BR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
