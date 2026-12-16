import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : '';
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [profileForm, setProfileForm] = useState({ name: user?.name || '', phone: user?.phone ? formatPhone(user.phone) : '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' });
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingPassword, setLoadingPassword] = useState(false);

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });
    setLoadingProfile(true);
    try {
      const phone = profileForm.phone.replace(/\D/g, '') || undefined;
      await api.put('/auth/profile', { name: profileForm.name, phone });
      await refreshUser();
      setProfileMsg({ type: 'success', text: 'Perfil atualizado com sucesso!' });
    } catch (err: any) {
      setProfileMsg({ type: 'error', text: err.response?.data?.error || 'Erro ao atualizar perfil' });
    } finally {
      setLoadingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg({ type: '', text: '' });
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordMsg({ type: 'error', text: 'As senhas nao coincidem' });
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      setPasswordMsg({ type: 'error', text: 'A nova senha deve ter no minimo 8 caracteres' });
      return;
    }
    setLoadingPassword(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordMsg({ type: 'success', text: 'Senha alterada com sucesso!' });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) {
      setPasswordMsg({ type: 'error', text: err.response?.data?.error || 'Erro ao alterar senha' });
    } finally {
      setLoadingPassword(false);
    }
  };

  const formatCPFDisplay = (cpf: string) => {
    if (!cpf || cpf.length !== 11) return cpf || '';
    return `${cpf.slice(0,3)}.${cpf.slice(3,6)}.${cpf.slice(6,9)}-${cpf.slice(9)}`;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <h1 style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 700, fontSize: '1.35rem', color: '#f5f8ff', margin: 0 }}>
        Meu Perfil
      </h1>

      {/* User Info */}
      <div className="cyber-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <div style={{
          width: 56, height: 56, borderRadius: 14,
          background: 'linear-gradient(135deg, rgba(0,229,255,0.15), rgba(69,255,154,0.15))',
          border: '1px solid rgba(0,229,255,0.25)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: "'Orbitron', sans-serif", fontWeight: 900, fontSize: '1.4rem',
          color: '#00e5ff', flexShrink: 0,
        }}>
          {user?.name?.charAt(0).toUpperCase()}
        </div>
        <div>
          <p style={{ color: '#f5f8ff', fontWeight: 700, fontSize: '1rem', margin: 0 }}>{user?.name}</p>
          <p style={{ color: 'rgba(199,249,255,0.5)', fontSize: '0.82rem', margin: '0.15rem 0 0' }}>{user?.email}</p>
          {user?.cpf && <p style={{ color: 'rgba(199,249,255,0.35)', fontSize: '0.75rem', margin: '0.15rem 0 0' }}>CPF: {formatCPFDisplay(user.cpf)}</p>}
        </div>
      </div>

      {/* Edit Profile */}
      <div className="cyber-card">
        <h2 style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 700, fontSize: '0.95rem', color: '#f5f8ff', margin: '0 0 1rem' }}>Editar Perfil</h2>

        {profileMsg.text && (
          <div className={profileMsg.type === 'success' ? 'cyber-auth-success' : 'cyber-auth-error'} style={{ marginBottom: '1rem' }}>
            {profileMsg.text}
          </div>
        )}

        <form onSubmit={handleProfileUpdate}>
          <div className="cyber-field">
            <label>Nome</label>
            <div className="cyber-input-wrap">
              <input type="text" className="cyber-input" value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} />
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            </div>
          </div>
          <div className="cyber-field">
            <label>Telefone</label>
            <div className="cyber-input-wrap">
              <input type="tel" className="cyber-input" value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: formatPhone(e.target.value) })}
                placeholder="(00) 00000-0000" inputMode="numeric" />
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12" y2="18.01"/></svg>
            </div>
          </div>
          <button type="submit" disabled={loadingProfile} className="cyber-auth-btn">
            {loadingProfile ? <div className="spinner" /> : null}
            {loadingProfile ? 'Salvando...' : 'Salvar Alteracoes'}
          </button>
        </form>
      </div>

      {/* Change Password */}
      <div className="cyber-card">
        <h2 style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 700, fontSize: '0.95rem', color: '#f5f8ff', margin: '0 0 1rem' }}>Alterar Senha</h2>

        {passwordMsg.text && (
          <div className={passwordMsg.type === 'success' ? 'cyber-auth-success' : 'cyber-auth-error'} style={{ marginBottom: '1rem' }}>
            {passwordMsg.text}
          </div>
        )}

        <form onSubmit={handlePasswordChange}>
          <div className="cyber-field">
            <label>Senha Atual</label>
            <div className="cyber-input-wrap">
              <input type="password" className="cyber-input" value={passwordForm.currentPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })} />
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
            </div>
          </div>
          <div className="cyber-field">
            <label>Nova Senha</label>
            <div className="cyber-input-wrap">
              <input type="password" className="cyber-input" value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} />
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
            </div>
          </div>
          <div className="cyber-field">
            <label>Confirmar Nova Senha</label>
            <div className="cyber-input-wrap">
              <input type="password" className="cyber-input" value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })} />
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
            </div>
          </div>
          <button type="submit" disabled={loadingPassword} className="cyber-auth-btn">
            {loadingPassword ? <div className="spinner" /> : null}
            {loadingPassword ? 'Alterando...' : 'Alterar Senha'}
          </button>
        </form>
      </div>
    </div>
  );
}
