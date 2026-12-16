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
    <div className="min-h-screen bg-gradient-to-br from-primary-600 to-accent-700 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="text-3xl font-bold text-white">Palavrinha <span className="text-accent-200">Premiada</span></Link>
        </div>

        <div className="card">
          <h2 className="text-2xl font-bold text-center mb-2">Recuperar Senha</h2>
          <p className="text-gray-600 text-center text-sm mb-6">Informe seu e-mail para receber as instrucoes de recuperacao.</p>

          {sent ? (
            <div className="text-center">
              <div className="bg-green-50 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">
                Se o e-mail estiver cadastrado, voce recebera as instrucoes de recuperacao.
              </div>
              <Link to="/login" className="text-primary-600 font-medium hover:text-primary-700">Voltar para o login</Link>
            </div>
          ) : (
            <>
              {error && <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">E-mail</label>
                  <input type="email" className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" required />
                </div>
                <button type="submit" disabled={loading} className="btn-primary w-full">
                  {loading ? 'Enviando...' : 'Enviar'}
                </button>
              </form>
              <p className="text-center text-sm text-gray-600 mt-4">
                <Link to="/login" className="text-primary-600 font-medium hover:text-primary-700">Voltar para o login</Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
