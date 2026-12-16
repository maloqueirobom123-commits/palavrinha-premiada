import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', phone: '', cpf: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('As senhas nao coincidem');
      return;
    }
    if (form.password.length < 8) {
      setError('A senha deve ter no minimo 8 caracteres');
      return;
    }

    setLoading(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        password: form.password,
        phone: form.phone || undefined,
        cpf: form.cpf || undefined,
      });
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao criar conta. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-600 to-accent-700 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="text-3xl font-bold text-white">Palavrinha <span className="text-accent-200">Premiada</span></Link>
        </div>

        <div className="card">
          <h2 className="text-2xl font-bold text-center mb-6">Criar Conta</h2>

          {error && (
            <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nome completo *</label>
              <input type="text" name="name" className="input-field" value={form.name} onChange={handleChange} placeholder="Seu nome" required />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">E-mail *</label>
              <input type="email" name="email" className="input-field" value={form.email} onChange={handleChange} placeholder="seu@email.com" required />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Senha *</label>
                <input type="password" name="password" className="input-field" value={form.password} onChange={handleChange} placeholder="Min. 8 caracteres" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Confirmar *</label>
                <input type="password" name="confirmPassword" className="input-field" value={form.confirmPassword} onChange={handleChange} placeholder="Repita a senha" required />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Telefone</label>
              <input type="tel" name="phone" className="input-field" value={form.phone} onChange={handleChange} placeholder="(00) 00000-0000" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">CPF</label>
              <input type="text" name="cpf" className="input-field" value={form.cpf} onChange={handleChange} placeholder="000.000.000-00" />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Criando conta...' : 'Criar Conta'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-600 mt-6">
            Ja tem uma conta?{' '}
            <Link to="/login" className="text-primary-600 font-medium hover:text-primary-700">Entrar</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
