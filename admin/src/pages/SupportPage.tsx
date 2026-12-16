import React, { useEffect, useState } from 'react';
import api from '../services/api';

interface Ticket {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  subject: string;
  status: string;
  priority: string;
  created_at: string;
  updated_at: string;
}

interface Message {
  id: string;
  sender_type: string;
  sender_name: string;
  message: string;
  created_at: string;
}

const statusLabel: Record<string, string> = { open: 'Aberto', in_progress: 'Em Andamento', resolved: 'Resolvido', closed: 'Fechado' };
const statusColor: Record<string, string> = { open: 'badge-warning', in_progress: 'badge-info', resolved: 'badge-success', closed: 'badge-danger' };
const priorityLabel: Record<string, string> = { low: 'Baixa', medium: 'Média', high: 'Alta', urgent: 'Urgente' };

export default function SupportPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  const fetchTickets = async () => {
    setLoading(true);
    const params: any = { page, limit: 20 };
    if (statusFilter) params.status = statusFilter;
    try {
      const { data } = await api.get('/admin/support/tickets', { params });
      setTickets(data.tickets);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch {
      setTickets([]);
    }
    setLoading(false);
  };

  useEffect(() => { fetchTickets(); }, [page, statusFilter]);

  const openTicket = async (ticket: Ticket) => {
    setSelectedTicket(ticket);
    setLoadingMessages(true);
    try {
      const { data } = await api.get(`/admin/support/tickets/${ticket.id}`);
      setMessages(data.messages || []);
    } catch {
      setMessages([]);
    }
    setLoadingMessages(false);
  };

  const sendReply = async () => {
    if (!replyText.trim() || !selectedTicket) return;
    setSending(true);
    try {
      await api.post(`/admin/support/tickets/${selectedTicket.id}/reply`, { message: replyText });
      setReplyText('');
      openTicket(selectedTicket);
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erro ao enviar');
    }
    setSending(false);
  };

  const changeStatus = async (ticketId: string, status: string) => {
    try {
      await api.put(`/admin/support/tickets/${ticketId}/status`, { status });
      fetchTickets();
      if (selectedTicket?.id === ticketId) setSelectedTicket({ ...selectedTicket, status });
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erro ao alterar status');
    }
  };

  const fmtDate = (d: string) => new Date(d).toLocaleString('pt-BR');

  if (selectedTicket) {
    return (
      <div className="space-y-4">
        <button onClick={() => setSelectedTicket(null)} className="btn-secondary text-sm">&larr; Voltar aos Tickets</button>

        <div className="card">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold">{selectedTicket.subject}</h2>
              <p className="text-sm text-gray-500">{selectedTicket.user_name} ({selectedTicket.user_email}) &middot; {fmtDate(selectedTicket.created_at)}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`badge ${statusColor[selectedTicket.status] || 'badge-info'}`}>{statusLabel[selectedTicket.status] || selectedTicket.status}</span>
              <select value={selectedTicket.status} onChange={(e) => changeStatus(selectedTicket.id, e.target.value)} className="input-field text-sm w-auto">
                <option value="open">Aberto</option>
                <option value="in_progress">Em Andamento</option>
                <option value="resolved">Resolvido</option>
                <option value="closed">Fechado</option>
              </select>
            </div>
          </div>

          <div className="space-y-3 max-h-96 overflow-y-auto mb-4 border rounded-lg p-3 bg-gray-50">
            {loadingMessages ? (
              <div className="text-center py-4 text-gray-400">Carregando...</div>
            ) : messages.length === 0 ? (
              <div className="text-center py-4 text-gray-400">Nenhuma mensagem</div>
            ) : (
              messages.map((msg) => (
                <div key={msg.id} className={`p-3 rounded-lg ${msg.sender_type === 'admin' ? 'bg-blue-50 ml-8' : 'bg-white mr-8 border'}`}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-medium">{msg.sender_name} {msg.sender_type === 'admin' && <span className="text-blue-600">(Admin)</span>}</span>
                    <span className="text-xs text-gray-400">{fmtDate(msg.created_at)}</span>
                  </div>
                  <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                </div>
              ))
            )}
          </div>

          {selectedTicket.status !== 'closed' && (
            <div className="flex gap-2">
              <textarea value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Escreva sua resposta..." rows={2} className="input-field flex-1" />
              <button onClick={sendReply} disabled={sending || !replyText.trim()} className="btn-primary self-end">Enviar</button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Suporte</h1>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="input-field w-auto">
          <option value="">Todos os status</option>
          <option value="open">Aberto</option>
          <option value="in_progress">Em Andamento</option>
          <option value="resolved">Resolvido</option>
          <option value="closed">Fechado</option>
        </select>
      </div>

      <div className="card overflow-x-auto">
        {loading ? (
          <div className="text-center py-8 text-gray-400">Carregando...</div>
        ) : tickets.length === 0 ? (
          <div className="text-center py-8 text-gray-400">Nenhum ticket encontrado</div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Assunto</th>
                <th>Usuário</th>
                <th>Prioridade</th>
                <th>Status</th>
                <th>Criado em</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.id}>
                  <td className="font-medium">{t.subject}</td>
                  <td className="text-sm">{t.user_name || t.user_email}</td>
                  <td><span className="text-sm">{priorityLabel[t.priority] || t.priority}</span></td>
                  <td><span className={`badge ${statusColor[t.status] || 'badge-info'}`}>{statusLabel[t.status] || t.status}</span></td>
                  <td className="text-sm whitespace-nowrap">{fmtDate(t.created_at)}</td>
                  <td><button onClick={() => openTicket(t)} className="btn-primary text-xs px-2 py-1">Ver</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t">
            <span className="text-sm text-gray-500">Página {page} de {totalPages}</span>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary text-sm px-3 py-1">Anterior</button>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-secondary text-sm px-3 py-1">Próxima</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
