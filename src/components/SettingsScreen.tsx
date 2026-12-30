import React, { useRef, useState } from 'react';
import { Bell, Download, Upload } from 'lucide-react';
import { PhaseId, SteelCutState, UserSettings } from '../types';
import { PHASE_CONFIG } from '../data/presets';

interface SettingsScreenProps {
  state: SteelCutState;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onSetPhase: (phase: PhaseId) => void;
  onSetJuneTarget: (target: '102' | '100') => void;
  onImportState: (json: string) => boolean;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  state,
  onUpdateSettings,
  onSetPhase,
  onSetJuneTarget,
  onImportState
}) => {
  const { settings } = state;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const requestNotifications = async () => {
    if (!('Notification' in window)) {
      setStatusMsg('Browser notifications not supported; in-app alerts will be used.');
      return;
    }
    const perm = await Notification.requestPermission();
    setStatusMsg(
      perm === 'granted'
        ? 'Notifications enabled.'
        : 'Notifications blocked; in-app banners will be used.'
    );
  };

  const toggleReminder = (id: string) => {
    onUpdateSettings({
      reminders: settings.reminders.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    });
  };

  const updateReminderTime = (id: string, time: string) => {
    onUpdateSettings({
      reminders: settings.reminders.map((r) => (r.id === id ? { ...r, time } : r))
    });
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `steelcut-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Backup exported.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportState(String(reader.result || ''));
      setStatusMsg(ok ? 'Backup imported successfully.' : 'Invalid backup file.');
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex flex-col h-full px-4 pt-4 pb-3 overflow-y-auto space-y-3.5">
      <h1 className="text-lg font-bold tracking-tight px-1">Settings</h1>

      {statusMsg && (
        <div className="rounded-xl px-3.5 py-2.5 bg-[#f4f4f2] text-[#141517] text-xs font-semibold">
          {statusMsg}
        </div>
      )}

      {/* Profile: Height, Starting Weight, Age */}
      <div className="rounded-2xl p-4 bg-[#1e2024] border border-[#2a2d33] space-y-3">
        <div className="text-xs font-semibold text-[#8a8f98]">Your Stats</div>
        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[11px] text-[#8a8f98] mb-1">Height (cm)</label>
            <input
              type="number"
              inputMode="numeric"
              value={settings.heightCm}
              onChange={(e) => onUpdateSettings({ heightCm: parseInt(e.target.value, 10) || 0 })}
              className="w-full min-h-[42px] rounded-xl bg-[#141517] border border-[#2e3239] px-3 text-sm font-bold text-[#f4f4f2] tabular-nums outline-none focus:border-[#e63946]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#8a8f98] mb-1">Start (kg)</label>
            <input
              type="number"
              step="0.1"
              inputMode="decimal"
              value={settings.startWeightKg}
              onChange={(e) =>
                onUpdateSettings({ startWeightKg: parseFloat(e.target.value) || 0 })
              }
              className="w-full min-h-[42px] rounded-xl bg-[#141517] border border-[#2e3239] px-3 text-sm font-bold text-[#f4f4f2] tabular-nums outline-none focus:border-[#e63946]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#8a8f98] mb-1">Age</label>
            <input
              type="number"
              inputMode="numeric"
              value={settings.age}
              onChange={(e) => onUpdateSettings({ age: parseInt(e.target.value, 10) || 0 })}
              className="w-full min-h-[42px] rounded-xl bg-[#141517] border border-[#2e3239] px-3 text-sm font-bold text-[#f4f4f2] tabular-nums outline-none focus:border-[#e63946]"
            />
          </div>
        </div>
      </div>

      {/* Phase & June Target */}
      <div className="rounded-2xl p-4 bg-[#1e2024] border border-[#2a2d33] space-y-3">
        <div className="text-xs font-semibold text-[#8a8f98]">Active Phase</div>
        <div className="grid grid-cols-3 gap-1.5 text-xs font-semibold">
          {(['phase1', 'dietBreak', 'phase2'] as PhaseId[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onSetPhase(p)}
              className={`min-h-[40px] rounded-xl cursor-pointer transition ${
                settings.phase === p
                  ? 'bg-[#f4f4f2] text-[#141517]'
                  : 'bg-[#141517] text-[#8a8f98]'
              }`}
            >
              {PHASE_CONFIG[p].label}
            </button>
          ))}
        </div>
        <div className="text-[11px] text-[#9ca3af]">
          {PHASE_CONFIG[settings.phase].subtitle} · {settings.dailyCalorieTarget} kcal ·{' '}
          {settings.dailyProteinTarget}g protein
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[#2a2d33] text-xs">
          <span className="text-[#d1d5db] font-medium">June 1 Goal</span>
          <div className="inline-flex rounded-lg p-0.5 bg-[#141517] text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => onSetJuneTarget('102')}
              className={`px-2.5 py-1.5 rounded-md cursor-pointer ${
                settings.juneTarget === '102' ? 'bg-[#e63946] text-white' : 'text-[#8a8f98]'
              }`}
            >
              102 kg · 14k
            </button>
            <button
              type="button"
              onClick={() => onSetJuneTarget('100')}
              className={`px-2.5 py-1.5 rounded-md cursor-pointer ${
                settings.juneTarget === '100' ? 'bg-[#e63946] text-white' : 'text-[#8a8f98]'
              }`}
            >
              100 kg · 16k
            </button>
          </div>
        </div>
      </div>

      {/* Reminders */}
      <div className="rounded-2xl p-4 bg-[#1e2024] border border-[#2a2d33] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#8a8f98]">Reminders</span>
          <button
            type="button"
            onClick={requestNotifications}
            className="text-[11px] font-semibold text-[#e63946] flex items-center gap-1 cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5" /> Enable Alerts
          </button>
        </div>
        <div className="divide-y divide-[#2a2d33]">
          {settings.reminders.map((r) => (
            <div key={r.id} className="py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <input
                  type="time"
                  value={r.time}
                  onChange={(e) => updateReminderTime(r.id, e.target.value)}
                  className="bg-[#141517] border border-[#2e3239] rounded-lg px-2 py-1 text-xs font-semibold text-[#f4f4f2] tabular-nums"
                />
                <span className="text-xs text-[#d1d5db] truncate">{r.label}</span>
              </div>
              <button
                type="button"
                onClick={() => toggleReminder(r.id)}
                className={`w-10 h-6 rounded-full p-0.5 transition flex items-center shrink-0 cursor-pointer ${
                  r.enabled ? 'bg-[#e63946] justify-end' : 'bg-[#141517] justify-start'
                }`}
                aria-label={`Toggle ${r.label}`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* JSON Backup */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleExport}
          className="min-h-[46px] rounded-xl bg-[#1e2024] border border-[#2a2d33] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Download className="w-4 h-4" /> Export JSON
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[46px] rounded-xl bg-[#1e2024] border border-[#2a2d33] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Upload className="w-4 h-4" /> Import JSON
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          onChange={handleImportFile}
          className="hidden"
        />
      </div>
    </div>
  );
};
