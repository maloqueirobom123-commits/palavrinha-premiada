import React, { useState, useEffect } from 'react';
import api from '../services/api';

interface Ticket { id: string; subject: string; category: string; status: string; created_at: string; }
interface Message { id: string; sender_type: string; message: string; created_at: string; }

const statusStyles: Record<string, { bg: string; border: string; color: string; label: string }> = {
  open: { bg: 'rgba(69,255,154,0.08)', border: 'rgba(69,255,154,0.25)', color: '#45ff9a', label: 'Aberto' },
  in_progress: { bg: 'rgba(0,229,255,0.08)', border: 'rgba(0,229,255,0.25)', color: '#00e5ff', label: 'Em andamento' },
  waiting_user: { bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.25)', color: '#f59e0b', label: 'Aguardando' },
  resolved: { bg: 'rgba(199,249,255,0.04)', border: 'rgba(199,249,255,0.1)', color: 'rgba(199,249,255,0.5)', label: 'Resolvido' },
  closed: { bg: 'rgba(199,249,255,0.04)', border: 'rgba(199,249,255,0.08)', color: 'rgba(199,249,255,0.3)', label: 'Fechado' },
};

const categoryLabels: Record<string, string> = {
  general: 'Geral', deposit: 'Deposito', withdrawal: 'Saque', game: 'Jogo',
  account: 'Conta', technical: 'Tecnico', other: 'Outro',
};

const selectStyle: React.CSSProperties = {
  width: '100%', background: 'rgba(5,6,17,0.6)', border: '1px solid rgba(199,249,255,0.1)',
  borderRadius: 10, color: '#f5f8ff', padding: '0.75rem 0.85rem', fontSize: '0.92rem',
  fontFamily: "'Chakra Petch', system-ui, sans-serif", outline: 'none',
};

const textareaStyle: React.CSSProperties = {
  ...selectStyle, resize: 'none' as const, minHeight: 100,
};

function StatusBadge({ status }: { status: string }) {
  const s = statusStyles[status] || statusStyles.closed;
  return <span style={{ display: 'inline-block', padding: '0.2rem 0.65rem', borderRadius: 999, fontSize: '0.72rem', fontWeight: 600, background: s.bg, border: `1px solid ${s.border}`, color: s.color }}>{s.label}</span>;
}

export default function Support() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [newForm, setNewForm] = useState({ subject: '', category: 'general', message: '' });
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchTickets = async () => { try { const { data } = await api.get('/support/tickets'); setTickets(data.tickets); } catch {} };
  useEffect(() => { fetchTickets(); }, []);

  const fetchMessages = async (ticketId: string) => {
    try { const { data } = await api.get(`/support/tickets/${ticketId}`); setSelectedTicket(data.ticket); setMessages(data.messages); } catch {}
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.subject.trim() || !newForm.message.trim()) { setError('Preencha todos os campos'); return; }
    setLoading(true); setError('');
    try { await api.post('/support/tickets', newForm); setShowNew(false); setNewForm({ subject: '', category: 'general', message: '' }); fetchTickets(); }
    catch (err: any) { setError(err.response?.data?.error || 'Erro ao criar ticket'); }
    finally { setLoading(false); }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedTicket) return;
    setLoading(true);
    try { await api.post(`/support/tickets/${selectedTicket.id}/messages`, { message: replyText }); setReplyText(''); fetchMessages(selectedTicket.id); }
    catch {} finally { setLoading(false); }
  };

  if (selectedTicket) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <button onClick={() => setSelectedTicket(null)} className="cyber-link" style={{ alignSelf: 'flex-start', background: 'none', border: 'none', cursor: 'pointer', fontFamily: "'Chakra Petch', system-ui, sans-serif" }}>
          &larr; Voltar aos tickets
        </button>
        <div className="cyber-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <h2 style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 700, fontSize: '1rem', color: '#f5f8ff', margin: 0 }}>{selectedTicket.subject}</h2>
              <p style={{ color: 'rgba(199,249,255,0.4)', fontSize: '0.75rem', margin: '0.2rem 0 0' }}>{categoryLabels[selectedTicket.category]} · {new Date(selectedTicket.created_at).toLocaleDateString('pt-BR')}</p>
            </div>
            <StatusBadge status={selectedTicket.status} />
          </div>

          <div style={{ maxHeight: 400, overflowY: 'auto', marginBottom: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {messages.map((m) => (
              <div key={m.id} style={{
                padding: '0.75rem', borderRadius: 10,
                background: m.sender_type === 'user' ? 'rgba(0,229,255,0.06)' : 'rgba(69,255,154,0.04)',
                border: `1px solid ${m.sender_type === 'user' ? 'rgba(0,229,255,0.12)' : 'rgba(69,255,154,0.1)'}`,
                marginLeft: m.sender_type === 'user' ? '2rem' : 0,
                marginRight: m.sender_type === 'user' ? 0 : '2rem',
              }}>
                <p style={{ color: m.sender_type === 'user' ? '#00e5ff' : '#45ff9a', fontSize: '0.72rem', fontWeight: 600, margin: '0 0 0.3rem' }}>
                  {m.sender_type === 'user' ? 'Voce' : 'Suporte'}
                </p>
                <p style={{ color: '#c7f9ff', fontSize: '0.85rem', margin: 0, whiteSpace: 'pre-wrap' }}>{m.message}</p>
                <p style={{ color: 'rgba(199,249,255,0.25)', fontSize: '0.65rem', margin: '0.3rem 0 0' }}>{new Date(m.created_at).toLocaleString('pt-BR')}</p>
              </div>
            ))}
          </div>

          {selectedTicket.status !== 'closed' && (
            <form onSubmit={handleReply} style={{ display: 'flex', gap: '0.5rem' }}>
              <input type="text" value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Digite sua mensagem..." className="cyber-input" style={{ flex: 1, paddingLeft: '0.85rem' }} />
              <button type="submit" disabled={loading} className="cyber-auth-btn" style={{ maxWidth: 100, marginTop: 0 }}>Enviar</button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 700, fontSize: '1.35rem', color: '#f5f8ff', margin: 0 }}>Suporte</h1>
        <button onClick={() => setShowNew(true)} className="cyber-auth-btn" style={{ maxWidth: 160, padding: '0.5rem 1rem', fontSize: '0.82rem', marginTop: 0 }}>Novo Ticket</button>
      </div>

      {showNew && (
        <div className="cyber-card" style={{ borderColor: 'rgba(0,229,255,0.25)' }}>
          <h2 style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 700, fontSize: '0.95rem', color: '#f5f8ff', margin: '0 0 1rem' }}>Novo Ticket</h2>
          {error && <div className="cyber-auth-error" style={{ marginBottom: '0.75rem' }}>{error}</div>}
          <form onSubmit={handleCreate}>
            <div className="cyber-field">
              <label>Assunto</label>
              <input type="text" className="cyber-input" style={{ paddingLeft: '0.85rem' }} value={newForm.subject} onChange={(e) => setNewForm({ ...newForm, subject: e.target.value })} />
            </div>
            <div className="cyber-field">
              <label>Categoria</label>
              <select value={newForm.category} onChange={(e) => setNewForm({ ...newForm, category: e.target.value })} style={selectStyle}>
                {Object.entries(categoryLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div className="cyber-field">
              <label>Mensagem</label>
              <textarea value={newForm.message} onChange={(e) => setNewForm({ ...newForm, message: e.target.value })} rows={4} style={textareaStyle} />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="submit" disabled={loading} className="cyber-auth-btn" style={{ flex: 1 }}>{loading ? 'Enviando...' : 'Enviar'}</button>
              <button type="button" onClick={() => { setShowNew(false); setError(''); }} style={{ flex: 1, background: 'none', border: '1px solid rgba(199,249,255,0.15)', borderRadius: 12, color: 'rgba(199,249,255,0.6)', padding: '0.75rem', cursor: 'pointer', fontFamily: "'Chakra Petch', system-ui, sans-serif", fontWeight: 600 }}>Cancelar</button>
            </div>
          </form>
        </div>
      )}

      <div className="cyber-card">
        <h2 style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 700, fontSize: '0.95rem', color: '#f5f8ff', margin: '0 0 1rem' }}>Seus Tickets</h2>
        {tickets.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'rgba(199,249,255,0.4)', padding: '2rem 0' }}>Nenhum ticket de suporte</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {tickets.map((t) => (
              <button key={t.id} onClick={() => fetchMessages(t.id)} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%',
                padding: '0.85rem', background: 'rgba(5,6,17,0.5)', border: '1px solid rgba(0,229,255,0.06)',
                borderRadius: 10, cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s',
                fontFamily: "'Chakra Petch', system-ui, sans-serif",
              }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(0,229,255,0.2)'; e.currentTarget.style.background = 'rgba(0,229,255,0.04)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(0,229,255,0.06)'; e.currentTarget.style.background = 'rgba(5,6,17,0.5)'; }}
              >
                <div>
                  <p style={{ color: '#c7f9ff', fontWeight: 600, fontSize: '0.88rem', margin: 0 }}>{t.subject}</p>
                  <p style={{ color: 'rgba(199,249,255,0.3)', fontSize: '0.72rem', margin: '0.1rem 0 0' }}>{categoryLabels[t.category]} · {new Date(t.created_at).toLocaleDateString('pt-BR')}</p>
                </div>
                <StatusBadge status={t.status} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
