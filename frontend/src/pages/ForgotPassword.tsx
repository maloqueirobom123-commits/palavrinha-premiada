import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao enviar. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="cyber-auth">
      <div className="cyber-auth-card">
        <Link to="/" className="cyber-auth-logo">
          <div className="cyber-auth-logo-icon">P</div>
          <span>PALAVRINHA</span>
        </Link>

        <h1 className="cyber-auth-title">Recuperar Senha</h1>
        <p className="cyber-auth-subtitle">Informe seu e-mail para receber as instrucoes</p>

        {sent ? (
          <div style={{ textAlign: 'center' }}>
            <div className="cyber-auth-success">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              Se o e-mail estiver cadastrado, voce recebera as instrucoes de recuperacao.
            </div>
            <Link to="/login" className="cyber-link">Voltar para o login</Link>
          </div>
        ) : (
          <>
            {error && (
              <div className="cyber-auth-error">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} noValidate>
              <div className="cyber-field">
                <label>E-mail</label>
                <div className="cyber-input-wrap">
                  <input
                    type="email" className="cyber-input" value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu@email.com" required
                  />
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 7l-10 7L2 7"/></svg>
                </div>
              </div>
              <button type="submit" disabled={loading} className="cyber-auth-btn">
                {loading ? <div className="spinner" /> : null}
                {loading ? 'Enviando...' : 'Enviar'}
              </button>
            </form>
            <p className="cyber-auth-footer">
              <Link to="/login">Voltar para o login</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
