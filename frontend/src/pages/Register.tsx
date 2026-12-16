import React, { useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

function formatCPF(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : '';
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function isValidCPF(cpf: string): boolean {
  const digits = cpf.replace(/\D/g, '');
  if (digits.length !== 11 || /^(\d)\1+$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(digits[i]) * (10 - i);
  let rest = (sum * 10) % 11;
  if (rest === 10) rest = 0;
  if (rest !== parseInt(digits[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(digits[i]) * (11 - i);
  rest = (sum * 10) % 11;
  if (rest === 10) rest = 0;
  return rest === parseInt(digits[10]);
}

function getPasswordStrength(pw: string): number {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^a-zA-Z0-9]/.test(pw)) s++;
  return s;
}

const EyeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={18} height={18}>
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={18} height={18}>
    <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
    <line x1="1" y1="1" x2="23" y2="23" />
  </svg>
);

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', phone: '', cpf: '' });
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'cpf') {
      setForm(f => ({ ...f, cpf: formatCPF(value) }));
    } else if (name === 'phone') {
      setForm(f => ({ ...f, phone: formatPhone(value) }));
    } else {
      setForm(f => ({ ...f, [name]: value }));
    }
  }, []);

  const handleBlur = (name: string) => setTouched(t => ({ ...t, [name]: true }));

  const cpfDigits = form.cpf.replace(/\D/g, '');
  const phoneDigits = form.phone.replace(/\D/g, '');
  const cpfValid = cpfDigits.length === 11 && isValidCPF(form.cpf);
  const cpfError = touched.cpf && cpfDigits.length > 0 && !cpfValid;
  const phoneValid = phoneDigits.length === 11;
  const phoneError = touched.phone && phoneDigits.length > 0 && !phoneValid;
  const pwStrength = getPasswordStrength(form.password);
  const pwMatch = form.confirmPassword.length > 0 && form.password === form.confirmPassword;
  const pwMismatch = touched.confirmPassword && form.confirmPassword.length > 0 && !pwMatch;

  const canSubmit = form.name && form.email && form.password.length >= 8 && pwMatch && cpfValid && phoneValid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setTouched({ name: true, email: true, password: true, confirmPassword: true, phone: true, cpf: true });

    if (!canSubmit) {
      if (!cpfValid) { setError('CPF invalido. Digite os 11 digitos corretamente.'); return; }
      if (!phoneValid) { setError('Telefone invalido. Digite os 11 digitos (DDD + numero).'); return; }
      if (!pwMatch) { setError('As senhas nao coincidem.'); return; }
      if (form.password.length < 8) { setError('A senha deve ter no minimo 8 caracteres.'); return; }
      return;
    }

    setLoading(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        password: form.password,
        phone: phoneDigits,
        cpf: cpfDigits,
      });
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao criar conta. Tente novamente.');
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

        <h1 className="cyber-auth-title">Criar Conta</h1>
        <p className="cyber-auth-subtitle">Preencha seus dados para comecar a jogar</p>

        {error && (
          <div className="cyber-auth-error">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {/* Nome */}
          <div className="cyber-field">
            <label>Nome completo <span className="required">*</span></label>
            <div className="cyber-input-wrap">
              <input
                type="text" name="name" className="cyber-input" value={form.name}
                onChange={handleChange} onBlur={() => handleBlur('name')}
                placeholder="Seu nome completo" autoComplete="name"
              />
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            </div>
          </div>

          {/* Email */}
          <div className="cyber-field">
            <label>E-mail <span className="required">*</span></label>
            <div className="cyber-input-wrap">
              <input
                type="email" name="email" className="cyber-input" value={form.email}
                onChange={handleChange} onBlur={() => handleBlur('email')}
                placeholder="seu@email.com" autoComplete="email"
              />
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 7l-10 7L2 7"/></svg>
            </div>
          </div>

          {/* CPF + Telefone */}
          <div className="cyber-row">
            <div className="cyber-field">
              <label>CPF <span className="required">*</span></label>
              <div className="cyber-input-wrap">
                <input
                  type="text" name="cpf" inputMode="numeric"
                  className={`cyber-input ${cpfError ? 'has-error' : cpfValid ? 'is-valid' : ''}`}
                  value={form.cpf} onChange={handleChange} onBlur={() => handleBlur('cpf')}
                  placeholder="000.000.000-00" autoComplete="off"
                />
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="7" y1="9" x2="17" y2="9"/><line x1="7" y1="13" x2="12" y2="13"/></svg>
              </div>
              {cpfError && <p className="cyber-field-error">CPF invalido</p>}
              {!cpfError && cpfDigits.length > 0 && cpfDigits.length < 11 && <p className="cyber-field-hint">{cpfDigits.length}/11 digitos</p>}
            </div>

            <div className="cyber-field">
              <label>Telefone <span className="required">*</span></label>
              <div className="cyber-input-wrap">
                <input
                  type="tel" name="phone" inputMode="numeric"
                  className={`cyber-input ${phoneError ? 'has-error' : phoneValid ? 'is-valid' : ''}`}
                  value={form.phone} onChange={handleChange} onBlur={() => handleBlur('phone')}
                  placeholder="(00) 00000-0000" autoComplete="tel"
                />
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12" y2="18.01"/></svg>
              </div>
              {phoneError && <p className="cyber-field-error">Digite 11 digitos (DDD + numero)</p>}
              {!phoneError && phoneDigits.length > 0 && phoneDigits.length < 11 && <p className="cyber-field-hint">{phoneDigits.length}/11 digitos</p>}
            </div>
          </div>

          {/* Senha */}
          <div className="cyber-row">
            <div className="cyber-field">
              <label>Senha <span className="required">*</span></label>
              <div className="cyber-input-wrap">
                <input
                  type={showPw ? 'text' : 'password'} name="password" className="cyber-input"
                  value={form.password} onChange={handleChange} onBlur={() => handleBlur('password')}
                  placeholder="Min. 8 caracteres" autoComplete="new-password"
                />
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
                <button type="button" className="cyber-toggle-pw" onClick={() => setShowPw(!showPw)} tabIndex={-1}>
                  {showPw ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
              {form.password.length > 0 && (
                <div className={`cyber-pw-strength str-${pwStrength}`}>
                  <div /><div /><div /><div />
                </div>
              )}
            </div>

            <div className="cyber-field">
              <label>Confirmar <span className="required">*</span></label>
              <div className="cyber-input-wrap">
                <input
                  type={showConfirm ? 'text' : 'password'} name="confirmPassword"
                  className={`cyber-input ${pwMismatch ? 'has-error' : pwMatch ? 'is-valid' : ''}`}
                  value={form.confirmPassword} onChange={handleChange} onBlur={() => handleBlur('confirmPassword')}
                  placeholder="Repita a senha" autoComplete="new-password"
                />
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
                <button type="button" className="cyber-toggle-pw" onClick={() => setShowConfirm(!showConfirm)} tabIndex={-1}>
                  {showConfirm ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
              {pwMismatch && <p className="cyber-field-error">Senhas nao coincidem</p>}
            </div>
          </div>

          <button type="submit" disabled={loading} className="cyber-auth-btn">
            {loading ? <div className="spinner" /> : null}
            {loading ? 'Criando conta...' : 'Criar Conta'}
          </button>
        </form>

        <p className="cyber-auth-footer">
          Ja tem uma conta? <Link to="/login">Entrar</Link>
        </p>
      </div>
    </div>
  );
}
