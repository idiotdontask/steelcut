import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine
} from 'recharts';
import { AlertTriangle, Plus } from 'lucide-react';
import { DailyLog, UserSettings, WeightEntry } from '../types';
import { getDailyTotals } from '../store/useSteelCutStore';
import { getTodayKey } from '../utils/sound';

interface ProgressScreenProps {
  weights: WeightEntry[];
  dailyLogs: Record<string, DailyLog>;
  settings: UserSettings;
  onLogWeight: (date: string, weightKg: number) => void;
}

export const ProgressScreen: React.FC<ProgressScreenProps> = ({
  weights,
  dailyLogs,
  settings,
  onLogWeight
}) => {
  const [inputWeight, setInputWeight] = useState('');
  const [inputDate, setInputDate] = useState(getTodayKey());
  const [showForm, setShowForm] = useState(false);
  const [range, setRange] = useState<'14d' | '30d' | 'all'>('30d');

  const sorted = useMemo(
    () => [...weights].sort((a, b) => a.date.localeCompare(b.date)),
    [weights]
  );

  // 7-day rolling average
  const chartData = useMemo(() => {
    return sorted.map((entry, idx) => {
      const windowSlice = sorted.slice(Math.max(0, idx - 6), idx + 1);
      const avg =
        windowSlice.reduce((sum, item) => sum + item.weightKg, 0) / windowSlice.length;
      return {
        date: entry.date.slice(5),
        fullDate: entry.date,
        weight: entry.weightKg,
        avg7: Number(avg.toFixed(1))
      };
    });
  }, [sorted]);

  const visibleData = useMemo(() => {
    if (range === '14d') return chartData.slice(-14);
    if (range === '30d') return chartData.slice(-30);
    return chartData;
  }, [chartData, range]);

  const goalWeight = settings.phase === 'phase2' ? 85 : settings.juneTarget === '100' ? 100 : 102;
  const kgToGoal = Math.max(0, Number((latestAvg - goalWeight).toFixed(1)));
  const totalPhaseSpan = Math.max(1, settings.startWeightKg - goalWeight);
  const phasePct = Math.min(100, Math.max(0, Math.round(((settings.startWeightKg - latestAvg) / totalPhaseSpan) * 100)));

  const june1 = new Date('2027-06-01T00:00:00');
  const daysToJune = Math.max(0, Math.ceil((june1.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));

  // 14-day consistency chain
  const last14Days = useMemo(() => {
    const days: { key: string; hit: boolean; partial: boolean }[] = [];
    const today = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const log = dailyLogs[key];
      if (!log) {
        days.push({ key, hit: false, partial: false });
      } else {
        const { calories, effectiveStepTarget } = getDailyTotals(log, settings);
        const hitSteps = log.steps >= effectiveStepTarget;
        const hitCals = calories > 0 && calories <= settings.dailyCalorieTarget + 150;
        days.push({ key, hit: hitSteps && hitCals, partial: hitSteps || hitCals });
      }
    }
    return days;
  }, [dailyLogs, settings]);

  const hitsIn14 = last14Days.filter((d) => d.hit).length;

  const latestAvg = chartData.length > 0 ? chartData[chartData.length - 1].avg7 : settings.startWeightKg;
  const totalLost = Number((settings.startWeightKg - latestAvg).toFixed(1));

  // Weekly pace (compare latest 7d avg vs 7 days earlier if available)
  const weeklyRate = useMemo(() => {
    if (chartData.length < 2) return 0;
    const latest = chartData[chartData.length - 1];
    const earlier = chartData[Math.max(0, chartData.length - 8)];
    const d1 = new Date(latest.fullDate).getTime();
    const d0 = new Date(earlier.fullDate).getTime();
    const days = Math.max(1, (d1 - d0) / (1000 * 60 * 60 * 24));
    return Number((((latest.avg7 - earlier.avg7) / days) * 7).toFixed(2));
  }, [chartData]);

  // Smart Stall Detector: < 0.2 kg drop over 14 consecutive days
  const isStalled = useMemo(() => {
    if (chartData.length < 14) return false;
    const latest = chartData[chartData.length - 1];
    const twoWeeksAgo = chartData[chartData.length - 14];
    return twoWeeksAgo.avg7 - latest.avg7 < 0.2;
  }, [chartData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(inputWeight);
    if (!Number.isNaN(val) && val > 30 && val < 300) {
      onLogWeight(inputDate, Number(val.toFixed(1)));
      setInputWeight('');
      setShowForm(false);
    }
  };

  const milestones = [
    { weight: `${settings.startWeightKg} kg`, date: 'Start', note: 'Baseline', reached: true },
    {
      weight: '100–102 kg',
      date: 'June 1, 2027',
      note: 'Major Face Shift + 1-Week Diet Break',
      reached: latestAvg <= 102
    },
    {
      weight: '90–92 kg',
      date: 'Late Aug 2027',
      note: 'Jawline Visible',
      reached: latestAvg <= 92
    },
    {
      weight: '84–86 kg',
      date: 'Oct–Nov 2027',
      note: '~15% Body Fat · Lean & Defined',
      reached: latestAvg <= 86
    }
  ];

  return (
    <div className="flex flex-col h-full px-4 pt-4 pb-3 overflow-y-auto space-y-3.5">
      <div className="flex items-center justify-between px-1">
        <h1 className="text-lg font-bold tracking-tight">Progress</h1>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="min-h-[40px] px-3.5 rounded-xl bg-[#f4f4f2] text-[#141517] text-xs font-bold flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Log Weight
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl p-4 bg-[#1e2024] border border-[#2a2d33] space-y-3"
        >
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] text-[#8a8f98] mb-1">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                inputMode="decimal"
                value={inputWeight}
                onChange={(e) => setInputWeight(e.target.value)}
                placeholder={String(latestAvg)}
                className="w-full min-h-[42px] rounded-xl bg-[#141517] border border-[#2e3239] px-3 text-sm font-semibold text-[#f4f4f2] outline-none focus:border-[#e63946]"
                required
                autoFocus
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#8a8f98] mb-1">Date</label>
              <input
                type="date"
                value={inputDate}
                onChange={(e) => setInputDate(e.target.value)}
                className="w-full min-h-[42px] rounded-xl bg-[#141517] border border-[#2e3239] px-3 text-sm text-[#f4f4f2] outline-none focus:border-[#e63946]"
                required
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-[#e63946] text-white text-xs font-bold cursor-pointer"
          >
            Save Morning Weigh-In
          </button>
        </form>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl p-4 bg-[#1e2024] border border-[#2a2d33]">
          <div className="text-xs text-[#8a8f98]">7-Day Average</div>
          <div className="text-2xl font-extrabold tabular-nums mt-1">
            {latestAvg.toFixed(1)} <span className="text-xs font-normal text-[#8a8f98]">kg</span>
          </div>
          <div className="text-[11px] text-[#9ca3af] mt-0.5 tabular-nums">
            {totalLost >= 0 ? `-${totalLost} kg total` : `+${Math.abs(totalLost)} kg`}
          </div>
        </div>
        <div className="rounded-2xl p-4 bg-[#1e2024] border border-[#2a2d33]">
          <div className="text-xs text-[#8a8f98]">Weekly Pace</div>
          <div className="text-2xl font-extrabold tabular-nums mt-1 text-[#e63946]">
            {weeklyRate > 0 ? `+${weeklyRate}` : weeklyRate}{' '}
            <span className="text-xs font-normal text-[#8a8f98]">kg/wk</span>
          </div>
          <div className="text-[11px] text-[#9ca3af] mt-0.5">Target: -1.0 to -1.1</div>
        </div>
      </div>

      {/* Smart Stall Detector */}
      {isStalled && (
        <div className="rounded-2xl p-4 bg-[#e63946]/15 border border-[#e63946]/50 space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-[#e63946]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Weekly average stalled for 2 weeks
          </div>
          <p className="text-xs text-[#f4f4f2]/90 leading-relaxed">
            Recommended tweak: Cut 30 g dry rice (~100 kcal) OR add 1,500 daily steps.
          </p>
        </div>
      )}

      {/* Recharts Weight Trend */}
      <div className="rounded-2xl p-4 bg-[#1e2024] border border-[#2a2d33] space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-sm font-bold text-[#f4f4f2]">Weight Trend</div>
            <div className="flex items-center gap-3 text-[11px] text-[#9ca3af] mt-0.5">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#f4f4f2] inline-block rounded" />
                7-day avg
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#8a8f98] inline-block" />
                Daily
              </span>
            </div>
          </div>
          <div className="inline-flex rounded-lg p-0.5 bg-[#141517] text-[11px] font-semibold">
            {(['14d', '30d', 'all'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-2 py-1 rounded-md cursor-pointer ${
                  range === r ? 'bg-[#2a2d33] text-[#f4f4f2]' : 'text-[#6c7078]'
                }`}
              >
                {r === 'all' ? 'All' : r.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={visibleData} margin={{ top: 10, right: 10, left: -14, bottom: 0 }}>
              <defs>
                <linearGradient id="steelcutAvgFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f4f4f2" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#f4f4f2" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#2a2d33" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="date"
                stroke="#8a8f98"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                minTickGap={24}
              />
              <YAxis
                stroke="#8a8f98"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `${v}`}
                domain={['dataMin - 1', 'dataMax + 1']}
                width={42}
              />
              <Tooltip
                formatter={(value: number, name: string) => [`${value} kg`, name]}
                contentStyle={{
                  backgroundColor: '#141517',
                  border: '1px solid #2e3239',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#f4f4f2'
                }}
              />
              <ReferenceLine
                y={goalWeight}
                stroke="#e63946"
                strokeDasharray="4 4"
                strokeOpacity={0.7}
              />
              <Area
                type="monotone"
                dataKey="avg7"
                name="7-Day Avg"
                stroke="#f4f4f2"
                strokeWidth={2.5}
                fill="url(#steelcutAvgFill)"
                activeDot={{ r: 5, fill: '#e63946', stroke: '#1e2024', strokeWidth: 2 }}
              />
              <Line
                type="monotone"
                dataKey="weight"
                name="Daily"
                stroke="#6c7078"
                strokeWidth={1.25}
                dot={{ r: 3, fill: '#8a8f98', strokeWidth: 0 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Next Milestone Motivation Card */}
      <div className="rounded-2xl p-4 bg-[#f4f4f2] text-[#141517] space-y-2.5">
        <div className="flex items-baseline justify-between">
          <div>
            <div className="text-[11px] font-semibold opacity-65">Next Unlock · June 1 ({daysToJune}d left)</div>
            <div className="text-lg font-extrabold tracking-tight">
              {kgToGoal > 0 ? `${kgToGoal} kg to ${goalWeight} kg` : 'Phase 1 Goal Hit!'}
            </div>
          </div>
          <span className="text-sm font-extrabold tabular-nums text-[#e63946]">{phasePct}%</span>
        </div>
        <div className="h-2 rounded-full bg-[#141517]/15 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#e63946] transition-all duration-500"
            style={{ width: `${phasePct}%` }}
          />
        </div>
        <div className="text-[11px] font-medium opacity-75">
          {totalLost > 0
            ? `You've already dropped ${totalLost} kg — keep stacking days.`
            : 'Log your first morning weigh-in to start tracking momentum.'}
        </div>
      </div>

      {/* 14-Day Consistency Chain */}
      <div className="rounded-2xl p-4 bg-[#1e2024] border border-[#2a2d33] space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#8a8f98]">14-Day Consistency</span>
          <span className="font-bold tabular-nums text-[#f4f4f2]">{hitsIn14} / 14 days</span>
        </div>
        <div className="grid grid-cols-14 gap-1.5">
          {last14Days.map((d) => (
            <div
              key={d.key}
              title={d.key}
              className={`h-5 rounded-md ${
                d.hit
                  ? 'bg-[#e63946]'
                  : d.partial
                  ? 'bg-[#f4f4f2]/35'
                  : 'bg-[#141517] border border-[#2a2d33]'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Milestone Timeline */}
      <div className="rounded-2xl p-4 bg-[#1e2024] border border-[#2a2d33] space-y-3">
        <div className="text-xs font-semibold text-[#8a8f98]">Milestones</div>
        <div className="space-y-3">
          {milestones.map((m) => (
            <div key={m.weight} className="flex items-start justify-between gap-2 text-xs">
              <div>
                <div className={`font-bold ${m.reached ? 'text-[#f4f4f2]' : 'text-[#9ca3af]'}`}>
                  {m.weight} · {m.date}
                </div>
                <div className="text-[11px] text-[#8a8f98]">{m.note}</div>
              </div>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                  m.reached ? 'bg-[#f4f4f2] text-[#141517]' : 'bg-[#141517] text-[#6c7078]'
                }`}
              >
                {m.reached ? 'Reached' : 'Target'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
