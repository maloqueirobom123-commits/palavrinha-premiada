import React, { useState, useEffect } from 'react';
import api from '../services/api';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

export default function Notifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get('/notifications?limit=50');
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {}
  };

  useEffect(() => { fetchNotifications(); }, []);

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      fetchNotifications();
    } catch {}
  };

  const typeBadge = (type: string) => {
    const map: Record<string, { bg: string; label: string }> = {
      deposit: { bg: 'bg-green-100 text-green-800', label: 'Depósito' },
      withdrawal: { bg: 'bg-blue-100 text-blue-800', label: 'Saque' },
      game: { bg: 'bg-purple-100 text-purple-800', label: 'Jogo' },
      system: { bg: 'bg-gray-100 text-gray-800', label: 'Sistema' },
      info: { bg: 'bg-sky-100 text-sky-800', label: 'Info' },
      success: { bg: 'bg-green-100 text-green-800', label: 'Sucesso' },
      warning: { bg: 'bg-yellow-100 text-yellow-800', label: 'Aviso' },
      error: { bg: 'bg-red-100 text-red-800', label: 'Erro' },
    };
    const info = map[type] || { bg: 'bg-gray-100 text-gray-600', label: type };
    return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${info.bg}`}>{info.label}</span>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">
          Notificações
          {unreadCount > 0 && <span className="ml-2 text-sm font-normal text-gray-500">({unreadCount} não lidas)</span>}
        </h1>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="text-primary-600 text-sm font-medium hover:underline">Marcar todas como lidas</button>
        )}
      </div>

      <div className="card">
        {notifications.length === 0 ? (
          <p className="text-gray-400 text-center py-8">Nenhuma notificação</p>
        ) : (
          <div className="divide-y">
            {notifications.map((n) => (
              <div key={n.id} className={`py-4 ${!n.is_read ? 'bg-primary-50/30 -mx-6 px-6' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {!n.is_read && <span className="w-2 h-2 bg-primary-500 rounded-full shrink-0" />}
                      <h3 className={`text-sm ${!n.is_read ? 'font-semibold' : 'font-medium'} text-gray-900`}>{n.title}</h3>
                      {typeBadge(n.type)}
                    </div>
                    <p className="text-sm text-gray-600">{n.message}</p>
                  </div>
                  <span className="text-xs text-gray-400 shrink-0">{new Date(n.created_at).toLocaleDateString('pt-BR')}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
