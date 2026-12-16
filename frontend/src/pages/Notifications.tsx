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

const typeStyles: Record<string, { bg: string; border: string; color: string; label: string }> = {
  deposit: { bg: 'rgba(69,255,154,0.08)', border: 'rgba(69,255,154,0.25)', color: '#45ff9a', label: 'Deposito' },
  withdrawal: { bg: 'rgba(0,229,255,0.08)', border: 'rgba(0,229,255,0.25)', color: '#00e5ff', label: 'Saque' },
  game: { bg: 'rgba(168,85,247,0.08)', border: 'rgba(168,85,247,0.25)', color: '#c084fc', label: 'Jogo' },
  system: { bg: 'rgba(199,249,255,0.04)', border: 'rgba(199,249,255,0.1)', color: 'rgba(199,249,255,0.5)', label: 'Sistema' },
  info: { bg: 'rgba(0,229,255,0.06)', border: 'rgba(0,229,255,0.15)', color: '#00e5ff', label: 'Info' },
  success: { bg: 'rgba(69,255,154,0.08)', border: 'rgba(69,255,154,0.2)', color: '#45ff9a', label: 'Sucesso' },
  warning: { bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.25)', color: '#f59e0b', label: 'Aviso' },
  error: { bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.25)', color: '#fca5a5', label: 'Erro' },
};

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
    try { await api.put('/notifications/read-all'); fetchNotifications(); } catch {}
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <h1 style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 700, fontSize: '1.35rem', color: '#f5f8ff', margin: 0 }}>
          Notificacoes
          {unreadCount > 0 && <span style={{ fontSize: '0.82rem', fontWeight: 400, color: 'rgba(199,249,255,0.5)', marginLeft: '0.5rem' }}>({unreadCount} nao lidas)</span>}
        </h1>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="cyber-link" style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: "'Chakra Petch', system-ui, sans-serif", fontSize: '0.82rem' }}>
            Marcar todas como lidas
          </button>
        )}
      </div>

      <div className="cyber-card">
        {notifications.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'rgba(199,249,255,0.4)', padding: '2rem 0' }}>Nenhuma notificacao</p>
        ) : (
          <div>
            {notifications.map((n) => {
              const ts = typeStyles[n.type] || typeStyles.system;
              return (
                <div key={n.id} style={{
                  padding: '0.85rem 0', borderBottom: '1px solid rgba(0,229,255,0.04)',
                  background: !n.is_read ? 'rgba(0,229,255,0.03)' : 'transparent',
                  marginLeft: !n.is_read ? '-1.25rem' : 0,
                  marginRight: !n.is_read ? '-1.25rem' : 0,
                  paddingLeft: !n.is_read ? '1.25rem' : 0,
                  paddingRight: !n.is_read ? '1.25rem' : 0,
                  borderRadius: !n.is_read ? 8 : 0,
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem', flexWrap: 'wrap' }}>
                        {!n.is_read && <span style={{ width: 7, height: 7, background: '#00e5ff', borderRadius: '50%', flexShrink: 0 }} />}
                        <h3 style={{ color: '#f5f8ff', fontSize: '0.88rem', fontWeight: !n.is_read ? 700 : 500, margin: 0 }}>{n.title}</h3>
                        <span style={{ display: 'inline-block', padding: '0.15rem 0.5rem', borderRadius: 999, fontSize: '0.65rem', fontWeight: 600, background: ts.bg, border: `1px solid ${ts.border}`, color: ts.color }}>{ts.label}</span>
                      </div>
                      <p style={{ color: 'rgba(199,249,255,0.55)', fontSize: '0.82rem', margin: 0 }}>{n.message}</p>
                    </div>
                    <span style={{ color: 'rgba(199,249,255,0.25)', fontSize: '0.7rem', flexShrink: 0 }}>{new Date(n.created_at).toLocaleDateString('pt-BR')}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
