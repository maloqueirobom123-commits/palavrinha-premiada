import React, { useState, useEffect } from 'react';
import api from '../services/api';

interface Ticket {
  id: string;
  subject: string;
  category: string;
  status: string;
  created_at: string;
}

interface Message {
  id: string;
  sender_type: string;
  message: string;
  created_at: string;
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

  const fetchTickets = async () => {
    try {
      const { data } = await api.get('/support/tickets');
      setTickets(data.tickets);
    } catch {}
  };

  useEffect(() => { fetchTickets(); }, []);

  const fetchMessages = async (ticketId: string) => {
    try {
      const { data } = await api.get(`/support/tickets/${ticketId}`);
      setSelectedTicket(data.ticket);
      setMessages(data.messages);
    } catch {}
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.subject.trim() || !newForm.message.trim()) { setError('Preencha todos os campos'); return; }
    setLoading(true);
    setError('');
    try {
      await api.post('/support/tickets', newForm);
      setShowNew(false);
      setNewForm({ subject: '', category: 'general', message: '' });
      fetchTickets();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao criar ticket');
    } finally {
      setLoading(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedTicket) return;
    setLoading(true);
    try {
      await api.post(`/support/tickets/${selectedTicket.id}/messages`, { message: replyText });
      setReplyText('');
      fetchMessages(selectedTicket.id);
    } catch {} finally {
      setLoading(false);
    }
  };

  const statusBadge = (s: string) => {
    const map: Record<string, string> = {
      open: 'bg-green-100 text-green-800', in_progress: 'bg-blue-100 text-blue-800',
      waiting_user: 'bg-yellow-100 text-yellow-800', resolved: 'bg-gray-100 text-gray-600',
      closed: 'bg-gray-100 text-gray-500',
    };
    const labels: Record<string, string> = {
      open: 'Aberto', in_progress: 'Em andamento', waiting_user: 'Aguardando resposta',
      resolved: 'Resolvido', closed: 'Fechado',
    };
    return <span className={`px-2 py-1 rounded-full text-xs font-medium ${map[s] || ''}`}>{labels[s] || s}</span>;
  };

  const categoryLabels: Record<string, string> = {
    general: 'Geral', deposit: 'Depósito', withdrawal: 'Saque', game: 'Jogo',
    account: 'Conta', technical: 'Técnico', other: 'Outro',
  };

  if (selectedTicket) {
    return (
      <div className="space-y-4">
        <button onClick={() => setSelectedTicket(null)} className="text-primary-600 text-sm font-medium hover:underline">&larr; Voltar aos tickets</button>
        <div className="card">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold">{selectedTicket.subject}</h2>
              <p className="text-xs text-gray-500">{categoryLabels[selectedTicket.category]} · {new Date(selectedTicket.created_at).toLocaleDateString('pt-BR')}</p>
            </div>
            {statusBadge(selectedTicket.status)}
          </div>
          <div className="space-y-3 max-h-96 overflow-y-auto mb-4">
            {messages.map((m) => (
              <div key={m.id} className={`p-3 rounded-lg ${m.sender_type === 'user' ? 'bg-primary-50 ml-8' : 'bg-gray-50 mr-8'}`}>
                <p className="text-xs font-medium mb-1 text-gray-500">{m.sender_type === 'user' ? 'Você' : 'Suporte'}</p>
                <p className="text-sm text-gray-800 whitespace-pre-wrap">{m.message}</p>
                <p className="text-xs text-gray-400 mt-1">{new Date(m.created_at).toLocaleString('pt-BR')}</p>
              </div>
            ))}
          </div>
          {selectedTicket.status !== 'closed' && (
            <form onSubmit={handleReply} className="flex gap-2">
              <input type="text" value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Digite sua mensagem..." className="input-field flex-1" />
              <button type="submit" disabled={loading} className="btn-primary">Enviar</button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Suporte</h1>
        <button onClick={() => setShowNew(true)} className="btn-primary text-sm py-2">Novo Ticket</button>
      </div>

      {/* New Ticket Form */}
      {showNew && (
        <div className="card border-primary-200">
          <h2 className="text-lg font-semibold mb-4">Novo Ticket</h2>
          {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>}
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Assunto</label>
              <input type="text" value={newForm.subject} onChange={(e) => setNewForm({ ...newForm, subject: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Categoria</label>
              <select value={newForm.category} onChange={(e) => setNewForm({ ...newForm, category: e.target.value })} className="input-field">
                {Object.entries(categoryLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Mensagem</label>
              <textarea value={newForm.message} onChange={(e) => setNewForm({ ...newForm, message: e.target.value })} rows={4} className="input-field resize-none" />
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={loading} className="btn-primary">{loading ? 'Enviando...' : 'Enviar'}</button>
              <button type="button" onClick={() => { setShowNew(false); setError(''); }} className="btn-secondary">Cancelar</button>
            </div>
          </form>
        </div>
      )}

      {/* Ticket List */}
      <div className="card">
        <h2 className="text-lg font-semibold mb-4">Seus Tickets</h2>
        {tickets.length === 0 ? (
          <p className="text-gray-400 text-center py-8">Nenhum ticket de suporte</p>
        ) : (
          <div className="space-y-2">
            {tickets.map((t) => (
              <button key={t.id} onClick={() => fetchMessages(t.id)} className="w-full text-left p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">{t.subject}</p>
                  <p className="text-xs text-gray-500">{categoryLabels[t.category]} · {new Date(t.created_at).toLocaleDateString('pt-BR')}</p>
                </div>
                {statusBadge(t.status)}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
