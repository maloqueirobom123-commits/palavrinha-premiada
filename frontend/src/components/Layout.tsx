import React, { useState, useEffect } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const HomeIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;
const GameIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><rect x="2" y="6" width="20" height="12" rx="2"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="16" cy="10" r="1"/><circle cx="18" cy="13" r="1"/></svg>;
const WalletIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><rect x="1" y="5" width="22" height="16" rx="2"/><path d="M1 10h22"/><circle cx="18" cy="15" r="1"/></svg>;
const DepositIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M12 2v20M2 12l10 10 10-10"/></svg>;
const WithdrawIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M12 22V2M2 12l10-10 10 10"/></svg>;
const HistoryIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;
const SupportIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>;
const ProfileIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
const AffiliateIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>;
const BellIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>;
const LogoutIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>;
const MenuIcon = () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>;
const CloseIcon = () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;

const navItems = [
  { path: '/dashboard', label: 'Inicio', Icon: HomeIcon },
  { path: '/play', label: 'Jogar', Icon: GameIcon },
  { path: '/wallet', label: 'Carteira', Icon: WalletIcon },
  { path: '/deposits', label: 'Depositos', Icon: DepositIcon },
  { path: '/withdrawals', label: 'Saques', Icon: WithdrawIcon },
  { path: '/history', label: 'Historico', Icon: HistoryIcon },
  { path: '/affiliates', label: 'Afiliados', Icon: AffiliateIcon },
  { path: '/support', label: 'Suporte', Icon: SupportIcon },
  { path: '/profile', label: 'Perfil', Icon: ProfileIcon },
];

const bottomNavItems = [navItems[0], navItems[1], navItems[2], navItems[3], navItems[7]];

export default function Layout() {
  const { user, wallet, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (user) {
      api.get('/notifications').then(({ data }) => setUnreadCount(data.unreadCount)).catch(() => {});
    }
  }, [user, location.pathname]);

  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="cyber-layout">
      <div className="cyber-layout-bg" />

      {/* Top Bar */}
      <header className="cyber-topbar">
        <Link to="/dashboard" className="cyber-topbar-brand">
          <div className="cyber-topbar-brand-icon">P</div>
          <span>PALAVRINHA</span>
        </Link>

        <div className="cyber-topbar-right">
          {wallet && (
            <div className="cyber-balance-pill">
              <span className="label">Saldo</span>
              <span className="amount">{fmt(wallet.balance)}</span>
            </div>
          )}

          <Link to="/notifications" className="cyber-notif-btn" style={{ textDecoration: 'none' }}>
            <BellIcon />
            {unreadCount > 0 && <span className="cyber-notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
          </Link>

          <button onClick={handleLogout} className="cyber-logout-btn">Sair</button>

          <button className="cyber-mobile-toggle" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </header>

      {/* Mobile Menu */}
      <div className={`cyber-mobile-menu ${menuOpen ? 'open' : ''}`}>
        {wallet && (
          <div className="balance-row">
            Saldo: <strong>{fmt(wallet.balance)}</strong>
          </div>
        )}
        {navItems.map((item) => (
          <Link key={item.path} to={item.path} className={location.pathname === item.path ? 'active' : ''}>
            <item.Icon /> {item.label}
          </Link>
        ))}
        <Link to="/notifications" className={location.pathname === '/notifications' ? 'active' : ''}>
          <BellIcon /> Notificacoes {unreadCount > 0 ? `(${unreadCount})` : ''}
        </Link>
        <button onClick={handleLogout}>
          <LogoutIcon /> Sair
        </button>
      </div>

      {/* Body */}
      <div className="cyber-layout-body">
        {/* Desktop Sidebar */}
        <aside className="cyber-sidebar">
          {navItems.map((item) => (
            <Link key={item.path} to={item.path} className={location.pathname === item.path ? 'active' : ''}>
              <item.Icon />
              {item.label}
            </Link>
          ))}
        </aside>

        {/* Main Content */}
        <main className="cyber-main">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="cyber-bottom-nav">
        {bottomNavItems.map((item) => (
          <Link key={item.path} to={item.path} className={location.pathname === item.path ? 'active' : ''}>
            <item.Icon />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
