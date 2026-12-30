import React, { useState, useEffect } from 'react';
import { Check, Play, Pause, RotateCcw, ShoppingBag } from 'lucide-react';
import { UserSettings } from '../types';
import { SHOPPING_GROUPS } from '../data/presets';
import { playBeep } from '../utils/sound';

interface MealPrepScreenProps {
  settings: UserSettings;
  shoppingChecked: Record<string, boolean>;
  onChangeBatch: (mode: '1-day' | '2-day') => void;
  onToggleShopping: (id: string) => void;
}

type TimerStage = 'pressure' | 'release' | 'veggie';

const STAGE_SECONDS: Record<TimerStage, { label: string; seconds: number; next?: TimerStage }> = {
  pressure: { label: 'High Pressure', seconds: 6 * 60, next: 'release' },
  release: { label: 'Natural Release', seconds: 10 * 60, next: 'veggie' },
  veggie: { label: 'Veggie Thaw (Optional)', seconds: 3 * 60 }
};

export const MealPrepScreen: React.FC<MealPrepScreenProps> = ({
  settings,
  shoppingChecked,
  onChangeBatch,
  onToggleShopping
}) => {
  const [subTab, setSubTab] = useState<'cook' | 'shop'>('cook');
  const [shopDays, setShopDays] = useState<1 | 2 | 7>(2);
  const [prepChecks, setPrepChecks] = useState<boolean[]>([false, false, false, false]);

  const [stage, setStage] = useState<TimerStage>('pressure');
  const [secondsLeft, setSecondsLeft] = useState<number>(STAGE_SECONDS.pressure.seconds);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          playBeep(920, 350);
          const next = STAGE_SECONDS[stage].next;
          if (next && stage === 'pressure') {
            setStage(next);
            return STAGE_SECONDS[next].seconds;
          }
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, stage]);

  const selectStage = (nextStage: TimerStage) => {
    setRunning(false);
    setStage(nextStage);
    setSecondsLeft(STAGE_SECONDS[nextStage].seconds);
  };

  const mult = settings.batchMode === '2-day' ? 2 : 1;
  const ingredients = [
    ['Water', `${300 * mult} ml`],
    ['Chicken Bouillon', mult === 1 ? '1 cube' : '1–2 cubes'],
    ['White Rice (dry, rinsed)', `${180 * mult} g`],
    ['Raw Chicken Breast (2–3 cm)', `${450 * mult} g`],
    ['Frozen Mixed Veggies', `${200 * mult} g`],
    ['Spices & Low-Cal Sauces', 'Salt, garlic, paprika, soy/sriracha']
  ];

  const layeringSteps = [
    'Add water, bouillon, and spices, then stir well.',
    'Rinse rice for 20 sec and spread evenly under water.',
    'Place diced chicken chunks on top of the rice.',
    'Place frozen veggies on very top — DO NOT STIR.'
  ];

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="flex flex-col h-full px-4 pt-4 pb-3 overflow-y-auto space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between px-1">
        <h1 className="text-lg font-bold tracking-tight">Meal Prep</h1>
        <div className="inline-flex rounded-xl p-0.5 bg-[#1e2024] border border-[#2a2d33] text-xs font-semibold">
          <button
            type="button"
            onClick={() => setSubTab('cook')}
            className={`px-3 py-1.5 rounded-lg cursor-pointer ${
              subTab === 'cook' ? 'bg-[#f4f4f2] text-[#141517]' : 'text-[#8a8f98]'
            }`}
          >
            Instant Pot
          </button>
          <button
            type="button"
            onClick={() => setSubTab('shop')}
            className={`px-3 py-1.5 rounded-lg cursor-pointer flex items-center gap-1 ${
              subTab === 'shop' ? 'bg-[#f4f4f2] text-[#141517]' : 'text-[#8a8f98]'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" /> Shop
          </button>
        </div>
      </div>

      {subTab === 'cook' ? (
        <>
          {/* Built-in Cook Timer */}
          <div className="rounded-2xl p-4 bg-[#f4f4f2] text-[#141517] space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold opacity-70">{STAGE_SECONDS[stage].label}</div>
                <div className="text-4xl font-extrabold tabular-nums leading-none mt-1">
                  {mins}:{secs}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className="min-h-[44px] px-4 rounded-xl bg-[#e63946] text-white text-xs font-bold flex items-center gap-1.5 active:scale-95 cursor-pointer"
                >
                  {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {running ? 'Pause' : 'Start'}
                </button>
                <button
                  type="button"
                  onClick={() => selectStage(stage)}
                  className="min-h-[44px] w-[44px] rounded-xl bg-[#e4e4e0] text-[#141517] flex items-center justify-center active:scale-95 cursor-pointer"
                  aria-label="Reset timer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-[11px] font-semibold">
              {(['pressure', 'release', 'veggie'] as TimerStage[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => selectStage(s)}
                  className={`py-1.5 rounded-lg cursor-pointer ${
                    stage === s ? 'bg-[#141517] text-[#f4f4f2]' : 'bg-[#e4e4e0] text-[#4b5563]'
                  }`}
                >
                  {s === 'pressure' ? '6m Pressure' : s === 'release' ? '10m Release' : '3m Veggies'}
                </button>
              ))}
            </div>
          </div>

          {/* Batch Size Switcher + Weights */}
          <div className="rounded-2xl p-4 bg-[#1e2024] border border-[#2a2d33] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#8a8f98]">
                Raw Weights ({mult === 2 ? '4 portions' : '2 portions'})
              </span>
              <div className="inline-flex rounded-lg p-0.5 bg-[#141517] text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => onChangeBatch('1-day')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer ${
                    settings.batchMode === '1-day' ? 'bg-[#f4f4f2] text-[#141517]' : 'text-[#8a8f98]'
                  }`}
                >
                  1 Day
                </button>
                <button
                  type="button"
                  onClick={() => onChangeBatch('2-day')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer ${
                    settings.batchMode === '2-day' ? 'bg-[#f4f4f2] text-[#141517]' : 'text-[#8a8f98]'
                  }`}
                >
                  2 Days
                </button>
              </div>
            </div>

            <div className="divide-y divide-[#2a2d33] text-xs">
              {ingredients.map(([name, amount]) => (
                <div key={name} className="py-2 flex items-center justify-between gap-2">
                  <span className="text-[#d1d5db]">{name}</span>
                  <span className="font-bold text-[#f4f4f2] tabular-nums text-right">{amount}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Burn-Warning Prevention Checklist */}
          <div className="rounded-2xl p-4 bg-[#1e2024] border border-[#2a2d33] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#8a8f98]">Layering Checklist</span>
              <span className="text-[11px] font-semibold text-[#e63946]">No Burn Warning</span>
            </div>
            {layeringSteps.map((step, i) => (
              <button
                key={step}
                type="button"
                onClick={() =>
                  setPrepChecks((prev) => prev.map((v, idx) => (idx === i ? !v : v)))
                }
                className="w-full min-h-[40px] flex items-start gap-3 text-left py-1 cursor-pointer"
              >
                <span
                  className={`w-5 h-5 mt-0.5 rounded-full flex items-center justify-center shrink-0 ${
                    prepChecks[i] ? 'bg-[#f4f4f2] text-[#141517]' : 'bg-[#141517] border border-[#3a3e47]'
                  }`}
                >
                  {prepChecks[i] && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                </span>
                <span
                  className={`text-xs leading-relaxed ${
                    prepChecks[i]
                      ? 'line-through opacity-50'
                      : i === 3
                      ? 'text-[#e63946] font-semibold'
                      : 'text-[#e5e7eb]'
                  }`}
                >
                  {step}
                </span>
              </button>
            ))}
          </div>
        </>
      ) : (
        /* Interactive Shopping List */
        <div className="space-y-3">
          <div className="flex items-center justify-between bg-[#1e2024] border border-[#2a2d33] rounded-2xl p-3">
            <span className="text-xs font-semibold text-[#8a8f98]">Shopping Multiplier</span>
            <div className="inline-flex rounded-lg p-0.5 bg-[#141517] text-xs font-semibold">
              {([1, 2, 7] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setShopDays(d)}
                  className={`px-3 py-1 rounded-md cursor-pointer ${
                    shopDays === d ? 'bg-[#f4f4f2] text-[#141517]' : 'text-[#8a8f98]'
                  }`}
                >
                  {d === 1 ? '1 Day' : `${d} Days`}
                </button>
              ))}
            </div>
          </div>

          {SHOPPING_GROUPS.map((grp) => (
            <div key={grp.group} className="rounded-2xl p-4 bg-[#1e2024] border border-[#2a2d33] space-y-2">
              <div className="text-xs font-semibold text-[#8a8f98]">{grp.group}</div>
              <div className="divide-y divide-[#2a2d33]">
                {grp.items.map((item) => {
                  const checked = !!shoppingChecked[item.id];
                  const qty =
                    item.perDay === 0
                      ? 'In stock'
                      : `${(item.perDay * shopDays).toLocaleString()} ${item.unit}`;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onToggleShopping(item.id)}
                      className="w-full min-h-[44px] py-2 flex items-center justify-between text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                            checked ? 'bg-[#f4f4f2] text-[#141517]' : 'bg-[#141517] border border-[#3a3e47]'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                        </span>
                        <span className={`text-xs font-medium ${checked ? 'line-through opacity-50' : ''}`}>
                          {item.name}
                        </span>
                      </div>
                      <span className="text-xs font-bold tabular-nums text-[#9ca3af]">{qty}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
