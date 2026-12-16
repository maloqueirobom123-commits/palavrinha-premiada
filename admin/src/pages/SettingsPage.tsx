import React, { useEffect, useState } from 'react';
import api from '../services/api';

interface Setting {
  id: string;
  setting_key: string;
  setting_value: string;
  setting_type: string;
  description: string;
}

const groups: Record<string, string[]> = {
  'Regras do Jogo': ['default_max_attempts', 'default_time_limit', 'default_word_length', 'daily_game_limit'],
  'Limites Financeiros': ['min_deposit', 'max_deposit', 'min_withdrawal', 'max_withdrawal', 'min_entry_fee', 'max_entry_fee', 'withdrawal_auto_approve_limit'],
  'Premiação': ['prize_multiplier_easy', 'prize_multiplier_medium', 'prize_multiplier_hard', 'prize_multiplier_expert'],
  'Sistema': ['maintenance_mode', 'pix_enabled'],
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchSettings = async () => {
    setLoading(true);
    const { data } = await api.get('/admin/games/settings');
    setSettings(data.settings);
    setLoading(false);
  };

  useEffect(() => { fetchSettings().catch(() => setLoading(false)); }, []);

  const handleSave = async (key: string) => {
    setSaving(true);
    try {
      await api.put(`/admin/games/settings/${key}`, { value: editValue });
      setEditing(null);
      fetchSettings();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erro ao salvar');
    }
    setSaving(false);
  };

  if (loading) return <div className="text-center py-12 text-gray-400">Carregando...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Configurações do Sistema</h1>

      {Object.entries(groups).map(([groupName, keys]) => {
        const groupSettings = settings.filter(s => keys.includes(s.setting_key));
        if (groupSettings.length === 0) return null;

        return (
          <div key={groupName} className="card">
            <h2 className="text-lg font-semibold mb-4">{groupName}</h2>
            <div className="divide-y divide-gray-100">
              {groupSettings.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm">{s.description || s.setting_key}</div>
                    <div className="text-xs text-gray-400 font-mono">{s.setting_key} ({s.setting_type})</div>
                  </div>
                  {editing === s.setting_key ? (
                    <div className="flex gap-2 items-center shrink-0">
                      {s.setting_type === 'boolean' ? (
                        <select value={editValue} onChange={(e) => setEditValue(e.target.value)} className="input-field w-24">
                          <option value="true">Sim</option>
                          <option value="false">Não</option>
                        </select>
                      ) : (
                        <input type={s.setting_type === 'number' ? 'number' : 'text'} step="any" value={editValue} onChange={(e) => setEditValue(e.target.value)} className="input-field w-32" autoFocus />
                      )}
                      <button onClick={() => handleSave(s.setting_key)} disabled={saving} className="btn-success text-xs px-2 py-1">Salvar</button>
                      <button onClick={() => setEditing(null)} className="btn-secondary text-xs px-2 py-1">Cancelar</button>
                    </div>
                  ) : (
                    <div className="flex gap-2 items-center shrink-0">
                      <span className={`font-mono text-sm px-3 py-1 rounded ${
                        s.setting_type === 'boolean'
                          ? s.setting_value === 'true' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {s.setting_type === 'boolean' ? (s.setting_value === 'true' ? 'Sim' : 'Não') : s.setting_value}
                      </span>
                      <button onClick={() => { setEditing(s.setting_key); setEditValue(s.setting_value); }} className="btn-secondary text-xs px-2 py-1">Editar</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
