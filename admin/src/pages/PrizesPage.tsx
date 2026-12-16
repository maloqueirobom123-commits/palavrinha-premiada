import React, { useEffect, useState } from 'react';
import api from '../services/api';

export default function PrizesPage() {
  const [settings, setSettings] = useState<any[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchSettings = async () => {
    setLoading(true);
    const { data } = await api.get('/admin/games/settings');
    setSettings(data.settings);
    setLoading(false);
  };

  useEffect(() => { fetchSettings().catch(() => setLoading(false)); }, []);

  const handleSave = async (key: string) => {
    try {
      await api.put(`/admin/games/settings/${key}`, { value: editValue });
      setEditing(null);
      fetchSettings();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erro ao salvar');
    }
  };

  const prizeSettings = settings.filter(s => s.setting_key.includes('prize') || s.setting_key.includes('multiplier'));
  const difficultySettings = settings.filter(s => s.setting_key.includes('difficulty') || s.setting_key.includes('attempts') || s.setting_key.includes('time') || s.setting_key.includes('word_length') || s.setting_key.includes('daily'));
  const otherSettings = settings.filter(s => !prizeSettings.includes(s) && !difficultySettings.includes(s));

  const renderSettingsGroup = (title: string, items: any[]) => (
    <div className="card">
      <h2 className="text-lg font-semibold mb-4">{title}</h2>
      <div className="space-y-3">
        {items.map((s) => (
          <div key={s.id} className="flex items-center justify-between gap-4 py-2 border-b border-gray-100 last:border-0">
            <div className="flex-1">
              <div className="font-medium text-sm">{s.description || s.setting_key}</div>
              <div className="text-xs text-gray-400 font-mono">{s.setting_key}</div>
            </div>
            {editing === s.setting_key ? (
              <div className="flex gap-2 items-center">
                <input type="text" value={editValue} onChange={(e) => setEditValue(e.target.value)} className="input-field w-32" autoFocus />
                <button onClick={() => handleSave(s.setting_key)} className="btn-success text-xs px-2 py-1">Salvar</button>
                <button onClick={() => setEditing(null)} className="btn-secondary text-xs px-2 py-1">Cancelar</button>
              </div>
            ) : (
              <div className="flex gap-2 items-center">
                <span className="font-mono text-sm bg-gray-100 px-3 py-1 rounded">{s.setting_value}</span>
                <button onClick={() => { setEditing(s.setting_key); setEditValue(s.setting_value); }} className="btn-secondary text-xs px-2 py-1">Editar</button>
              </div>
            )}
          </div>
        ))}
        {items.length === 0 && <p className="text-sm text-gray-400">Nenhuma configuração neste grupo</p>}
      </div>
    </div>
  );

  if (loading) return <div className="text-center py-12 text-gray-400">Carregando...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Dificuldade e Premiações</h1>
      {renderSettingsGroup('Multiplicadores de Prêmio', prizeSettings)}
      {renderSettingsGroup('Configurações de Dificuldade', difficultySettings)}
      {renderSettingsGroup('Outras Configurações', otherSettings)}
    </div>
  );
}
