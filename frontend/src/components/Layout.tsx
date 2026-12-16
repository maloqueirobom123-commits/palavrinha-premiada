import React, { useState, useEffect } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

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

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const formatMoney = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

  const navItems = [
    { path: '/dashboard', label: 'Inicio', icon: '🏠' },
    { path: '/play', label: 'Jogar', icon: '🎮' },
    { path: '/wallet', label: 'Carteira', icon: '💰' },
    { path: '/deposits', label: 'Depósitos', icon: '📥' },
    { path: '/withdrawals', label: 'Saques', icon: '📤' },
    { path: '/history', label: 'Histórico', icon: '📋' },
    { path: '/support', label: 'Suporte', icon: '💬' },
    { path: '/profile', label: 'Perfil', icon: '👤' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-primary-600 to-accent-600 text-white shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex justify-between items-center h-16">
            <Link to="/dashboard" className="flex items-center gap-2">
              <span className="text-2xl font-bold tracking-tight">Palavrinha</span>
              <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">Premiada</span>
            </Link>

            <div className="hidden md:flex items-center gap-4">
              {wallet && (
                <div className="bg-white/10 backdrop-blur-sm rounded-lg px-4 py-2">
                  <span className="text-sm opacity-80">Saldo:</span>
                  <span className="ml-2 font-bold">{formatMoney(wallet.balance)}</span>
                </div>
              )}
              <Link to="/notifications" className="relative p-2 hover:bg-white/10 rounded-lg">
                <span>🔔</span>
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{unreadCount}</span>
                )}
              </Link>
              <button onClick={handleLogout} className="text-sm hover:bg-white/10 px-3 py-2 rounded-lg transition-colors">Sair</button>
            </div>

            <button className="md:hidden p-2" onClick={() => setMenuOpen(!menuOpen)}>
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {menuOpen
                  ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                }
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden border-t border-white/20">
            {wallet && (
              <div className="px-4 py-3 bg-white/5">
                <span className="text-sm opacity-80">Saldo:</span>
                <span className="ml-2 font-bold">{formatMoney(wallet.balance)}</span>
              </div>
            )}
            <nav className="px-2 pb-3 space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMenuOpen(false)}
                  className={`block px-3 py-2 rounded-lg text-sm ${location.pathname === item.path ? 'bg-white/20' : 'hover:bg-white/10'}`}
                >
                  {item.icon} {item.label}
                </Link>
              ))}
              <button onClick={handleLogout} className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-white/10">🚪 Sair</button>
            </nav>
          </div>
        )}
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex gap-6">
          {/* Desktop Sidebar */}
          <aside className="hidden md:block w-56 shrink-0">
            <nav className="card space-y-1 sticky top-24">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                    location.pathname === item.path
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <span>{item.icon}</span>
                  {item.label}
                </Link>
              ))}
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1 min-w-0">
            <Outlet />
          </main>
        </div>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
        <div className="flex justify-around py-2">
          {[navItems[0], navItems[1], navItems[2], navItems[3], navItems[7]].map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center py-1 px-3 text-xs ${
                location.pathname === item.path ? 'text-primary-600' : 'text-gray-500'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
