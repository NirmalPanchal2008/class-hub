'use client';

import { useEffect, useState } from 'react';
import {
  DayOrderSwap,
  Subject,
  supabase,
  TimetableOverride,
  TimetableSlot,
} from '@/lib/supabase';
import { fetchWithCache, timeAgo } from '@/lib/offlineCache';
import {
  DAY_NAMES,
  formatTime,
  getSlotLiveStatus,
  resolveTimetableForDate,
  toLocalDateString,
} from '@/lib/timetableResolver';
import { BatchSelector, useBatch } from '@/components/BatchContext';
import { Clock, MapPin, WifiOff } from 'lucide-react';

type TimetableData = {
  subjects: Subject[];
  slots: TimetableSlot[];
  overrides: TimetableOverride[];
  daySwaps: DayOrderSwap[];
};

const SHORT_DAYS = [
  { num: 1, label: 'Mon' },
  { num: 2, label: 'Tue' },
  { num: 3, label: 'Wed' },
  { num: 4, label: 'Thu' },
  { num: 5, label: 'Fri' },
  { num: 6, label: 'Sat' },
];

function getWeekDates(baseDate: Date): Record<number, Date> {
  const day = baseDate.getDay(); // 0=Sun, 1=Mon...
  // If Sunday, show upcoming Monday–Saturday; otherwise show current week's Mon–Sat
  const diffToMonday = day === 0 ? 1 : 1 - day;
  const monday = new Date(baseDate);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(baseDate.getDate() + diffToMonday);

  const map: Record<number, Date> = {};
  for (let i = 1; i <= 6; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + (i - 1));
    map[i] = d;
  }
  return map;
}

export default function TimetablePage() {
  const { labBatch, tutBatch } = useBatch();
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [todayStr, setTodayStr] = useState<string>('');
  const [weekDates, setWeekDates] = useState<Record<number, Date> | null>(null);
  const [data, setData] = useState<TimetableData | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const now = new Date();
    setTodayStr(toLocalDateString(now));
    setWeekDates(getWeekDates(now));
    const d = now.getDay();
    setSelectedDay(d >= 1 && d <= 6 ? d : 1);

    async function load() {
      try {
        const result = await fetchWithCache<TimetableData>(
          'timetable_bundle',
          async () => {
            const [subRes, slotRes, ovRes, swapRes] = await Promise.all([
              supabase.from('subjects').select('*').order('display_order'),
              supabase.from('timetable_slots').select('*'),
              supabase.from('timetable_overrides').select('*'),
              supabase.from('day_order_swaps').select('*'),
            ]);
            if (subRes.error) throw subRes.error;
            if (slotRes.error) throw slotRes.error;
            if (ovRes.error) throw ovRes.error;
            if (swapRes.error) throw swapRes.error;
            return {
              subjects: subRes.data || [],
              slots: slotRes.data || [],
              overrides: ovRes.data || [],
              daySwaps: swapRes.data || [],
            };
          }
        );
        setData(result.data);
        setFromCache(result.fromCache);
        setUpdatedAt(result.updatedAt);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const activeDate = weekDates ? weekDates[selectedDay] : null;
  const isToday = activeDate ? toLocalDateString(activeDate) === todayStr : false;

  const resolved =
    data && activeDate
      ? resolveTimetableForDate({
          date: activeDate,
          selectedBatch:labBatch,
                        tutBatch,
          subjects: data.subjects,
          slots: data.slots,
          overrides: data.overrides,
          daySwaps: data.daySwaps,
        })
      : { slots: [], swappedFromDay: null, swapNote: null };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold tracking-tight">Timetable</h1>
        <p className="text-xs text-zinc-400">
          {activeDate
            ? activeDate.toLocaleDateString('en-IN', {
                weekday: 'long',
                day: 'numeric',
                month: 'short',
              })
            : '\u00A0'}
        </p>
      </header>

      {fromCache && updatedAt && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>Offline mode • Last synced {timeAgo(updatedAt)}</span>
        </div>
      )}

      <BatchSelector />

      {/* Mon - Sat Day Tabs */}
      <div className="grid grid-cols-6 gap-1.5">
        {SHORT_DAYS.map(({ num, label }) => {
          const d = weekDates?.[num];
          const isTabToday = d ? toLocalDateString(d) === todayStr : false;
          const active = selectedDay === num;
          return (
            <button
              key={num}
              onClick={() => setSelectedDay(num)}
              className={`flex flex-col items-center rounded-xl py-2 text-xs font-medium transition border ${
                active
                  ? 'border-blue-500 bg-blue-600 text-white'
                  : isTabToday
                  ? 'border-blue-500/40 bg-zinc-900 text-blue-300'
                  : 'border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <span>{label}</span>
              {d && (
                <span className="text-[10px] opacity-80">{d.getDate()}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Working Saturday / Day Swap Banner */}
      {resolved.swappedFromDay && (
        <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs text-blue-200">
          Following <strong>{DAY_NAMES[resolved.swappedFromDay]}</strong>&apos;s
          schedule{resolved.swapNote ? ` — ${resolved.swapNote}` : ''}
        </div>
      )}

      {/* Slots */}
      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-xl bg-zinc-900 border border-zinc-800"
            />
          ))}
        </div>
      ) : resolved.slots.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 text-center text-sm text-zinc-400">
          No classes scheduled for {DAY_NAMES[selectedDay]}.
        </div>
      ) : (
        <div className="space-y-2.5">
          {resolved.slots.map((slot) => {
            const liveState = getSlotLiveStatus(
              slot.start_time,
              slot.end_time,
              isToday
            );
            const isCancelled = slot.status === 'cancelled';

            return (
              <div
                key={slot.id}
                className={`rounded-xl border p-3.5 ${
                  isCancelled
                    ? 'border-red-500/30 bg-red-950/20 opacity-75'
                    : liveState === 'live'
                    ? 'border-blue-500 bg-blue-950/30'
                    : 'border-zinc-800 bg-zinc-900/70'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3
                        className={`font-semibold text-sm ${
                          isCancelled ? 'line-through text-zinc-400' : ''
                        }`}
                      >
                        {slot.title}
                      </h3>
                      {slot.batch !== 'All' && (
                        <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
                          {slot.batch}
                        </span>
                      )}
                      {slot.slot_type !== 'lecture' && (
                        <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-medium uppercase text-purple-300">
                          {slot.slot_type}
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center gap-3 text-xs text-zinc-400">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {slot.room}
                      </span>
                    </div>
                  </div>

                  {liveState === 'live' && !isCancelled && (
                    <span className="rounded-full bg-blue-500 px-2 py-0.5 text-[10px] font-semibold uppercase text-white shrink-0">
                      Now
                    </span>
                  )}
                  {slot.status !== 'normal' && (
                    <span className="rounded-full bg-red-500/20 border border-red-500/30 px-2 py-0.5 text-[10px] font-semibold uppercase text-red-300 shrink-0">
                      {slot.status.replace('_', ' ')}
                    </span>
                  )}
                </div>

                {slot.overrideNote && (
                  <p className="mt-2 text-xs text-amber-300">
                    Note: {slot.overrideNote}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
