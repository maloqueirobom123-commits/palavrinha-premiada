import React, { useEffect, useState } from 'react';
import api from '../services/api';

export default function WordsPage() {
  const [words, setWords] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterDifficulty, setFilterDifficulty] = useState('');
  const [showWordForm, setShowWordForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [wordForm, setWordForm] = useState({ word: '', categoryId: '', difficulty: 'medium', hint: '' });
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' });
  const [editingWord, setEditingWord] = useState<string | null>(null);

  const fetchWords = async () => {
    const params: any = { page, limit: 50 };
    if (search) params.search = search;
    if (filterCategory) params.category = filterCategory;
    if (filterDifficulty) params.difficulty = filterDifficulty;
    const { data } = await api.get('/admin/games/words', { params });
    setWords(data.words);
    setTotal(data.total);
  };

  const fetchCategories = async () => {
    const { data } = await api.get('/admin/games/categories');
    setCategories(data.categories);
  };

  useEffect(() => { fetchCategories().catch(() => {}); }, []);
  useEffect(() => { fetchWords().catch(() => {}); }, [page, filterCategory, filterDifficulty]);

  const handleSearchSubmit = (e: React.FormEvent) => { e.preventDefault(); setPage(1); fetchWords(); };

  const handleSaveWord = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingWord) {
        await api.put(`/admin/games/words/${editingWord}`, wordForm);
      } else {
        await api.post('/admin/games/words', wordForm);
      }
      setShowWordForm(false);
      setEditingWord(null);
      setWordForm({ word: '', categoryId: '', difficulty: 'medium', hint: '' });
      fetchWords();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erro ao salvar');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/games/categories', categoryForm);
      setCategoryForm({ name: '', description: '' });
      setShowCategoryForm(false);
      fetchCategories();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erro ao salvar');
    }
  };

  const handleEditWord = (w: any) => {
    setWordForm({ word: w.word, categoryId: w.category_id || '', difficulty: w.difficulty, hint: w.hint || '' });
    setEditingWord(w.id);
    setShowWordForm(true);
  };

  const handleDeleteWord = async (id: string) => {
    if (!confirm('Desativar esta palavra?')) return;
    await api.delete(`/admin/games/words/${id}`);
    fetchWords();
  };

  const totalPages = Math.ceil(total / 50);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Banco de Palavras</h1>
        <div className="flex gap-2">
          <button onClick={() => { setWordForm({ word: '', categoryId: '', difficulty: 'medium', hint: '' }); setEditingWord(null); setShowWordForm(true); }} className="btn-primary">Nova Palavra</button>
          <button onClick={() => setShowCategoryForm(true)} className="btn-secondary">Nova Categoria</button>
        </div>
      </div>

      {/* Categories */}
      <div className="card">
        <h2 className="text-base font-semibold mb-3">Categorias</h2>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <span key={c.id} className="badge badge-blue">{c.name} ({c.word_count})</span>
          ))}
          {categories.length === 0 && <p className="text-sm text-gray-400">Nenhuma categoria</p>}
        </div>
      </div>

      {showCategoryForm && (
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Nova Categoria</h2>
          <form onSubmit={handleSaveCategory} className="flex gap-3 items-end">
            <div className="flex-1">
              <label className="text-sm font-medium text-gray-700">Nome</label>
              <input type="text" value={categoryForm.name} onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })} className="input-field" required />
            </div>
            <div className="flex-1">
              <label className="text-sm font-medium text-gray-700">Descrição</label>
              <input type="text" value={categoryForm.description} onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })} className="input-field" />
            </div>
            <button type="submit" className="btn-primary">Salvar</button>
            <button type="button" onClick={() => setShowCategoryForm(false)} className="btn-secondary">Cancelar</button>
          </form>
        </div>
      )}

      {showWordForm && (
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">{editingWord ? 'Editar Palavra' : 'Nova Palavra'}</h2>
          <form onSubmit={handleSaveWord} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Palavra</label>
              <input type="text" value={wordForm.word} onChange={(e) => setWordForm({ ...wordForm, word: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Categoria</label>
              <select value={wordForm.categoryId} onChange={(e) => setWordForm({ ...wordForm, categoryId: e.target.value })} className="input-field">
                <option value="">Sem categoria</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Dificuldade</label>
              <select value={wordForm.difficulty} onChange={(e) => setWordForm({ ...wordForm, difficulty: e.target.value })} className="input-field">
                <option value="easy">Fácil</option>
                <option value="medium">Médio</option>
                <option value="hard">Difícil</option>
                <option value="expert">Expert</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Dica</label>
              <input type="text" value={wordForm.hint} onChange={(e) => setWordForm({ ...wordForm, hint: e.target.value })} className="input-field" />
            </div>
            <div className="sm:col-span-2 lg:col-span-4 flex gap-3">
              <button type="submit" className="btn-primary">Salvar</button>
              <button type="button" onClick={() => { setShowWordForm(false); setEditingWord(null); }} className="btn-secondary">Cancelar</button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="card">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar palavra..." className="input-field flex-1" />
          <select value={filterCategory} onChange={(e) => { setFilterCategory(e.target.value); setPage(1); }} className="input-field sm:w-40">
            <option value="">Todas categorias</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={filterDifficulty} onChange={(e) => { setFilterDifficulty(e.target.value); setPage(1); }} className="input-field sm:w-32">
            <option value="">Todas</option>
            <option value="easy">Fácil</option>
            <option value="medium">Médio</option>
            <option value="hard">Difícil</option>
            <option value="expert">Expert</option>
          </select>
          <button type="submit" className="btn-primary">Buscar</button>
        </form>
      </div>

      <div className="table-container bg-white">
        <table className="admin-table">
          <thead>
            <tr><th>Palavra</th><th>Categoria</th><th>Dificuldade</th><th>Dica</th><th>Usada</th><th>Acertos</th><th>Status</th><th>Ações</th></tr>
          </thead>
          <tbody>
            {words.length === 0 ? (
              <tr><td colSpan={8} className="text-center py-6 text-gray-400">Nenhuma palavra encontrada</td></tr>
            ) : words.map((w) => (
              <tr key={w.id}>
                <td className="font-bold">{w.word}</td>
                <td>{w.category_name || '-'}</td>
                <td><span className={`badge ${w.difficulty === 'easy' ? 'badge-green' : w.difficulty === 'hard' ? 'badge-red' : w.difficulty === 'expert' ? 'badge-purple' : 'badge-yellow'}`}>{w.difficulty}</span></td>
                <td className="max-w-xs truncate">{w.hint || '-'}</td>
                <td>{w.times_used}</td>
                <td>{w.times_solved}</td>
                <td><span className={`badge ${w.is_active ? 'badge-green' : 'badge-gray'}`}>{w.is_active ? 'Ativa' : 'Inativa'}</span></td>
                <td>
                  <div className="flex gap-1">
                    <button onClick={() => handleEditWord(w)} className="btn-secondary text-xs px-2 py-1">Editar</button>
                    {w.is_active && <button onClick={() => handleDeleteWord(w.id)} className="btn-danger text-xs px-2 py-1">Desativar</button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-500">{total} palavras</span>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary">Anterior</button>
            <span className="px-3 py-2 text-sm">Página {page} de {totalPages}</span>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-secondary">Próxima</button>
          </div>
        </div>
      )}
    </div>
  );
}
