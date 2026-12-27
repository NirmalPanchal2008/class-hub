'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Announcement,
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
  matchesBatchFilter,
  resolveTimetableForDate,
} from '@/lib/timetableResolver';
import { BatchSelector, useBatch } from '@/components/BatchContext';
import { Pin, Shield, WifiOff, Clock, MapPin, ArrowRight } from 'lucide-react';

type HomeData = {
  subjects: Subject[];
  slots: TimetableSlot[];
  overrides: TimetableOverride[];
  daySwaps: DayOrderSwap[];
  announcements: Announcement[];
};

const TAG_STYLES: Record<string, string> = {
  urgent: 'bg-red-500/20 text-red-300 border-red-500/30',
  exam: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  timetable: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  holiday: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  general: 'bg-zinc-800 text-zinc-300 border-zinc-700',
};

export default function HomePage() {
  const { labBatch, tutBatch } = useBatch();
  const [today, setToday] = useState<Date | null>(null);
  const [data, setData] = useState<HomeData | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setToday(new Date());

    async function load() {
      try {
        const result = await fetchWithCache<HomeData>('home_bundle', async () => {
          const [subRes, slotRes, ovRes, swapRes, annRes] = await Promise.all([
            supabase.from('subjects').select('*').order('display_order'),
            supabase.from('timetable_slots').select('*'),
            supabase.from('timetable_overrides').select('*'),
            supabase.from('day_order_swaps').select('*'),
            supabase
              .from('announcements')
              .select('*')
              .order('is_pinned', { ascending: false })
              .order('created_at', { ascending: false })
              .limit(15),
          ]);

          if (subRes.error) throw subRes.error;
          if (slotRes.error) throw slotRes.error;
          if (ovRes.error) throw ovRes.error;
          if (swapRes.error) throw swapRes.error;
          if (annRes.error) throw annRes.error;

          return {
            subjects: subRes.data || [],
            slots: slotRes.data || [],
            overrides: ovRes.data || [],
            daySwaps: swapRes.data || [],
            announcements: annRes.data || [],
          };
        });

        setData(result.data);
        setFromCache(result.fromCache);
        setUpdatedAt(result.updatedAt);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  const todayLabel = today
    ? today.toLocaleDateString('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
      })
    : '';

  const resolved =
    data && today
      ? resolveTimetableForDate({
          date: today,
          selectedBatch:labBatch,
                        tutBatch,
          subjects: data.subjects,
          slots: data.slots,
          overrides: data.overrides,
          daySwaps: data.daySwaps,
        })
      : { slots: [], swappedFromDay: null, swapNote: null };

  const visibleAnnouncements = (data?.announcements || [])
  .filter((a) => matchesBatchFilter(a.target_batch, labBatch, tutBatch))
  .slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
            src="/icon-192.png"
            alt="ClassDesk"
            className="h-9 w-9 rounded-xl border border-zinc-800"
          />
          <div>
            <h1 className="text-xl font-bold tracking-tight">ClassDesk</h1>
            <p className="text-xs text-zinc-400">{todayLabel || '\u00A0'}</p>
          </div>
        </div>
        <Link
          href="/admin"
          className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-400 hover:text-zinc-100"
        >
          <Shield className="h-3.5 w-3.5" />
          CR Admin
        </Link>
      </header>


      {/* Offline Banner */}
      {fromCache && updatedAt && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>Offline mode • Last synced {timeAgo(updatedAt)}</span>
        </div>
      )}

      {/* Batch Selector */}
      <BatchSelector />

      {/* Error State */}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
          Could not connect to database: {error}
        </div>
      )}

      {/* Today's Schedule */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-200">
            Today&apos;s Schedule
          </h2>
          <Link
            href="/timetable"
            className="flex items-center gap-1 text-xs text-blue-400 hover:underline"
          >
            Full week <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {resolved.swappedFromDay && (
          <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs text-blue-200">
            Following <strong>{DAY_NAMES[resolved.swappedFromDay]}</strong>&apos;s
            timetable today{resolved.swapNote ? ` — ${resolved.swapNote}` : ''}
          </div>
        )}

        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded-xl bg-zinc-900 border border-zinc-800"
              />
            ))}
          </div>
        ) : resolved.slots.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 text-center text-sm text-zinc-400">
            No classes scheduled for today.
          </div>
        ) : (
          <div className="space-y-2.5">
            {resolved.slots.map((slot) => {
              const liveState = getSlotLiveStatus(
                slot.start_time,
                slot.end_time,
                true
              );
              const isCancelled = slot.status === 'cancelled';

              return (
                <div
                  key={slot.id}
                  className={`rounded-xl border p-3.5 transition ${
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
      </section>

      {/* Latest Announcements */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-200">
            Latest Updates
          </h2>
          <Link
            href="/announcements"
            className="flex items-center gap-1 text-xs text-blue-400 hover:underline"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {!loading && visibleAnnouncements.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 text-center text-sm text-zinc-400">
            No announcements yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleAnnouncements.map((a) => (
              <div
                key={a.id}
                className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3.5 space-y-1.5"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  {a.is_pinned && (
                    <Pin className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                  )}
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase ${
                      TAG_STYLES[a.tag] || TAG_STYLES.general
                    }`}
                  >
                    {a.tag}
                  </span>
                  {a.target_batch !== 'All' && (
                    <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-[10px] font-medium text-blue-300">
                      {a.target_batch} Only
                    </span>
                  )}
                </div>
                <h3 className="font-semibold text-sm text-zinc-100">{a.title}</h3>
                <p className="text-xs text-zinc-400 line-clamp-2 whitespace-pre-line">
                  {a.body}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
