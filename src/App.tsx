import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useSteelCutStore, getDailyTotals } from './store/useSteelCutStore';
import { TodayScreen } from './components/TodayScreen';
import { MealPrepScreen } from './components/MealPrepScreen';
import { GymScreen } from './components/GymScreen';
import { ProgressScreen } from './components/ProgressScreen';
import { SettingsScreen } from './components/SettingsScreen';

type TabId = 'today' | 'prep' | 'gym' | 'progress' | 'settings';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [banner, setBanner] = useState<string | null>(null);

  const {
    state,
    todayLog,
    nextWorkoutType,
    streak,
    updateTodayLog,
    updateSettings,
    setPhase,
    setJuneTarget,
    logWeight,
    saveWorkout,
    toggleShoppingItem,
    importState
  } = useSteelCutStore();

  // Check reminders every minute (Web Notification API + in-app banner fallback)
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const dow = now.getDay();

      for (const r of state.settings.reminders) {
        if (!r.enabled || r.time !== hhmm) continue;
        if (r.days && !r.days.includes(dow)) continue;

        let body = r.label;
        const { effectiveStepTarget } = getDailyTotals(todayLog, state.settings);
        const isGymDay = state.settings.gymDays.includes(dow);

        if (r.id === 'daily-brief') {
          const gymText = isGymDay ? `Workout ${nextWorkoutType} today` : 'No gym (Rest day)';
          body = `Today: ${effectiveStepTarget.toLocaleString()} steps · ${gymText}`;
        } else if (r.id === 'steps') {
          const left = Math.max(0, effectiveStepTarget - todayLog.steps);
          body =
            left > 0
              ? `${left.toLocaleString()} steps left today${isGymDay ? ` · Workout ${nextWorkoutType}` : ''}`
              : 'Daily step goal complete!';
        }

        setBanner(body);
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('SteelCut', { body });
        }
      }
    };

    const id = window.setInterval(checkReminders, 60_000);
    return () => window.clearInterval(id);
  }, [state.settings, todayLog]);

  const tabs: { id: TabId; label: string }[] = [
    { id: 'today', label: 'Today' },
    { id: 'prep', label: 'Meal Prep' },
    { id: 'gym', label: 'Gym' },
    { id: 'progress', label: 'Progress' },
    { id: 'settings', label: 'Settings' }
  ];

  return (
    <div className="min-h-[100dvh] bg-[#141517] text-[#f4f4f2] flex justify-center">
      <div className="w-full max-w-md h-[100dvh] flex flex-col relative overflow-hidden">
        {/* In-App Reminder Banner */}
        {banner && (
          <div className="mx-4 mt-3 px-3.5 py-2.5 rounded-xl bg-[#e63946] text-white text-xs font-semibold flex items-center justify-between gap-2 shadow-lg">
            <span>{banner}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="p-1 cursor-pointer"
              aria-label="Dismiss reminder"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Active Screen */}
        <main className="flex-1 overflow-hidden">
          {activeTab === 'today' && (
            <TodayScreen
              todayLog={todayLog}
              settings={state.settings}
              streak={streak}
              nextWorkoutType={nextWorkoutType}
              onUpdateToday={updateTodayLog}
              onStartWorkout={() => setActiveTab('gym')}
            />
          )}
          {activeTab === 'prep' && (
            <MealPrepScreen
              settings={state.settings}
              shoppingChecked={state.shoppingChecked}
              onChangeBatch={(batchMode) => updateSettings({ batchMode })}
              onToggleShopping={toggleShoppingItem}
            />
          )}
          {activeTab === 'gym' && (
            <GymScreen
              workouts={state.workouts}
              nextWorkoutType={nextWorkoutType}
              todayLog={todayLog}
              onSaveWorkout={saveWorkout}
              onToggleIncline={() =>
                updateTodayLog((prev) => ({ ...prev, inclineWalkDone: !prev.inclineWalkDone }))
              }
            />
          )}
          {activeTab === 'progress' && (
            <ProgressScreen
              weights={state.weights}
              dailyLogs={state.dailyLogs}
              settings={state.settings}
              onLogWeight={logWeight}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsScreen
              state={state}
              onUpdateSettings={updateSettings}
              onSetPhase={setPhase}
              onSetJuneTarget={setJuneTarget}
              onImportState={importState}
            />
          )}
        </main>

        {/* Sticky Bottom Navigation Bar */}
        <nav className="grid grid-cols-5 border-t border-[#26282c] bg-[#141517] pb-[env(safe-area-inset-bottom)]">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[52px] flex items-center justify-center text-xs transition cursor-pointer ${
                  active ? 'text-[#f4f4f2] font-bold' : 'text-[#6c7078] font-medium'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export default App;
