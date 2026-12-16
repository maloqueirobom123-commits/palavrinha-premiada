import React, { useState } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../contexts/AdminAuthContext';

const menuItems = [
  { path: '/dashboard', label: 'Dashboard', icon: '📊' },
  { path: '/users', label: 'Usuários', icon: '👥' },
  { path: '/deposits', label: 'Depósitos', icon: '📥' },
  { path: '/withdrawals', label: 'Saques', icon: '📤' },
  { path: '/financial', label: 'Financeiro', icon: '💰' },
  { path: '/games', label: 'Jogos', icon: '🎮' },
  { path: '/prizes', label: 'Dificuldade', icon: '⚙️' },
  { path: '/words', label: 'Banco de Palavras', icon: '📝' },
  { path: '/settings', label: 'Premiações', icon: '🏆' },
  { path: '/admins', label: 'Administradores', icon: '🔑' },
  { path: '/reports', label: 'Relatórios', icon: '📈' },
  { path: '/support', label: 'Suporte', icon: '💬' },
  { path: '/audit', label: 'Logs e Auditoria', icon: '📋' },
];

const roleLabels: Record<string, string> = {
  super_admin: 'Super Admin',
  manager: 'Gerente',
  financial_operator: 'Operador Financeiro',
  operator: 'Operador',
};

export default function AdminLayout() {
  const { admin, logout } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-gray-100">
      {/* Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-gray-900 text-white transform transition-transform duration-200 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'} flex flex-col`}>
        <div className="p-5 border-b border-gray-700">
          <h1 className="text-lg font-bold">Palavrinha</h1>
          <p className="text-xs text-gray-400">Painel Administrativo</p>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path));
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  isActive ? 'bg-primary-600 text-white' : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                }`}
              >
                <span className="text-base">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-gray-700">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm text-gray-300 hover:bg-gray-800 hover:text-white transition-colors"
          >
            <span className="text-base">🚪</span>
            Sair
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
          <button className="lg:hidden p-2 -ml-2 text-gray-600 hover:text-gray-900" onClick={() => setSidebarOpen(true)}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="flex-1" />

          <div className="flex items-center gap-3">
            <span className={`badge ${admin?.role === 'super_admin' ? 'badge-purple' : admin?.role === 'manager' ? 'badge-blue' : 'badge-gray'}`}>
              {admin ? roleLabels[admin.role] || admin.role : ''}
            </span>
            <span className="text-sm font-medium text-gray-700">{admin?.name}</span>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
