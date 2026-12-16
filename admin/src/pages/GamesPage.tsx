import React, { useEffect, useState } from 'react';
import api from '../services/api';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const emptyForm = { name: '', description: '', mode: 'classic', difficulty: 'medium', entryFee: 0, maxPlayers: 1, maxAttempts: 6, timeLimit: 120, wordLength: 5, prizeRules: { multiplier: 2 } };

export default function GamesPage() {
  const [games, setGames] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<any>(emptyForm);

  const fetchGames = async () => {
    const { data } = await api.get('/admin/games');
    setGames(data.games);
  };

  useEffect(() => { fetchGames().catch(() => {}); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/admin/games/${editing}`, form);
      } else {
        await api.post('/admin/games', form);
      }
      setShowForm(false);
      setEditing(null);
      setForm(emptyForm);
      fetchGames();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erro ao salvar');
    }
  };

  const handleEdit = (game: any) => {
    setForm({
      name: game.name,
      description: game.description || '',
      mode: game.mode,
      difficulty: game.difficulty,
      entryFee: parseFloat(game.entry_fee),
      maxPlayers: game.max_players,
      maxAttempts: game.max_attempts,
      timeLimit: game.time_limit_seconds,
      wordLength: game.word_length,
      prizeRules: game.prize_rules || { multiplier: 2 },
    });
    setEditing(game.id);
    setShowForm(true);
  };

  const toggleActive = async (game: any) => {
    try {
      await api.put(`/admin/games/${game.id}`, { isActive: !game.is_active });
      fetchGames();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erro');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Gerenciamento de Jogos</h1>
        <button onClick={() => { setForm(emptyForm); setEditing(null); setShowForm(true); }} className="btn-primary">Novo Jogo</button>
      </div>

      {showForm && (
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">{editing ? 'Editar Jogo' : 'Novo Jogo'}</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Nome</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Modo</label>
              <select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} className="input-field">
                <option value="classic">Clássico</option>
                <option value="timed">Tempo</option>
                <option value="challenge">Desafio</option>
                <option value="tournament">Torneio</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Dificuldade</label>
              <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })} className="input-field">
                <option value="easy">Fácil</option>
                <option value="medium">Médio</option>
                <option value="hard">Difícil</option>
                <option value="expert">Expert</option>
                <option value="mixed">Misto</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Taxa de Entrada (R$)</label>
              <input type="number" step="0.01" min="0" value={form.entryFee} onChange={(e) => setForm({ ...form, entryFee: parseFloat(e.target.value) })} className="input-field" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Tentativas Máx.</label>
              <input type="number" min="1" value={form.maxAttempts} onChange={(e) => setForm({ ...form, maxAttempts: parseInt(e.target.value) })} className="input-field" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Tempo Limite (seg.)</label>
              <input type="number" min="0" value={form.timeLimit} onChange={(e) => setForm({ ...form, timeLimit: parseInt(e.target.value) })} className="input-field" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Tamanho da Palavra</label>
              <input type="number" min="3" max="10" value={form.wordLength} onChange={(e) => setForm({ ...form, wordLength: parseInt(e.target.value) })} className="input-field" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Multiplicador de Prêmio</label>
              <input type="number" step="0.1" min="1" value={form.prizeRules.multiplier || 2} onChange={(e) => setForm({ ...form, prizeRules: { ...form.prizeRules, multiplier: parseFloat(e.target.value) } })} className="input-field" />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="text-sm font-medium text-gray-700">Descrição</label>
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" rows={2} />
            </div>
            <div className="sm:col-span-2 lg:col-span-3 flex gap-3">
              <button type="submit" className="btn-primary">Salvar</button>
              <button type="button" onClick={() => { setShowForm(false); setEditing(null); }} className="btn-secondary">Cancelar</button>
            </div>
          </form>
        </div>
      )}

      <div className="table-container bg-white">
        <table className="admin-table">
          <thead>
            <tr><th>Nome</th><th>Modo</th><th>Dificuldade</th><th>Entrada</th><th>Multiplicador</th><th>Tentativas</th><th>Tempo</th><th>Status</th><th>Ações</th></tr>
          </thead>
          <tbody>
            {games.length === 0 ? (
              <tr><td colSpan={9} className="text-center py-6 text-gray-400">Nenhum jogo cadastrado</td></tr>
            ) : games.map((g) => (
              <tr key={g.id}>
                <td className="font-medium">{g.name}</td>
                <td><span className="badge badge-blue">{g.mode}</span></td>
                <td><span className={`badge ${g.difficulty === 'easy' ? 'badge-green' : g.difficulty === 'hard' ? 'badge-red' : g.difficulty === 'expert' ? 'badge-purple' : 'badge-yellow'}`}>{g.difficulty}</span></td>
                <td>{fmt(parseFloat(g.entry_fee))}</td>
                <td>{(g.prize_rules as any)?.multiplier || '-'}x</td>
                <td>{g.max_attempts}</td>
                <td>{g.time_limit_seconds}s</td>
                <td><span className={`badge ${g.is_active ? 'badge-green' : 'badge-gray'}`}>{g.is_active ? 'Ativo' : 'Inativo'}</span></td>
                <td>
                  <div className="flex gap-1">
                    <button onClick={() => handleEdit(g)} className="btn-secondary text-xs px-2 py-1">Editar</button>
                    <button onClick={() => toggleActive(g)} className={`text-xs px-2 py-1 ${g.is_active ? 'btn-warning' : 'btn-success'}`}>{g.is_active ? 'Desativar' : 'Ativar'}</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
