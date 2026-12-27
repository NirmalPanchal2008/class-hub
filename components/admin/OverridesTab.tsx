'use client';

import { useEffect, useState } from 'react';
import {
  DayOrderSwap,
  Subject,
  supabase,
  TimetableOverride,
  TimetableSlot,
} from '@/lib/supabase';
import {
  DAY_NAMES,
  formatTime,
  toLocalDateString,
} from '@/lib/timetableResolver';
import { BATCHES } from '@/components/BatchContext';
import { Trash2 } from 'lucide-react';

type Props = {
  subjects: Subject[];
  slots: TimetableSlot[];
  overrides: TimetableOverride[];
  daySwaps: DayOrderSwap[];
  onRefresh: () => Promise<void>;
};

export function OverridesTab({
  subjects,
  slots,
  overrides,
  daySwaps,
  onRefresh,
}: Props) {
  const [date, setDate] = useState('');
  const [mode, setMode] = useState<'slot' | 'extra' | 'daySwap'>('slot');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  // Slot override fields
  const [slotId, setSlotId] = useState('');
  const [status, setStatus] = useState<'cancelled' | 'room_changed' | 'swapped'>(
    'cancelled'
  );
  const [newSubjectId, setNewSubjectId] = useState('');
  const [newRoom, setNewRoom] = useState('');
  const [note, setNote] = useState('');

  // Extra class fields
  const [extraStart, setExtraStart] = useState('10:00');
  const [extraEnd, setExtraEnd] = useState('11:00');
  const [extraBatch, setExtraBatch] = useState('All');

  // Day-order swap fields
  const [followsDay, setFollowsDay] = useState(1);
  const [swapNote, setSwapNote] = useState('');

  useEffect(() => {
    setDate(toLocalDateString(new Date()));
  }, []);

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  // Figure out which weekday's slots apply to the selected date
  const effectiveDay = (() => {
    if (!date) return 1;
    const swap = daySwaps.find((d) => d.override_date === date);
    if (swap) return swap.follows_day_of_week;
    const [y, m, d] = date.split('-').map(Number);
    return new Date(y, m - 1, d).getDay();
  })();

  const daySlots = slots
    .filter((s) => s.day_of_week === effectiveDay)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));

  async function saveSlotOverride(e: React.FormEvent) {
    e.preventDefault();
    if (!date || !slotId) return;
    setSaving(true);
    setMsg(null);

    const { error } = await supabase.from('timetable_overrides').insert({
      override_date: date,
      slot_id: slotId,
      status,
      new_subject_id: status === 'swapped' && newSubjectId ? newSubjectId : null,
      new_room: newRoom.trim() || null,
      note: note.trim() || null,
    });

    setSaving(false);
    if (error) {
      setMsg(`Error: ${error.message}`);
    } else {
      setMsg('Override saved!');
      setSlotId('');
      setNewRoom('');
      setNote('');
      await onRefresh();
    }
  }

  async function saveExtraClass(e: React.FormEvent) {
    e.preventDefault();
    if (!date) return;
    setSaving(true);
    setMsg(null);

    const { error } = await supabase.from('timetable_overrides').insert({
      override_date: date,
      slot_id: null,
      status: 'extra',
      new_subject_id: newSubjectId || null,
      new_room: newRoom.trim() || 'TBA',
      start_time: extraStart,
      end_time: extraEnd,
      batch: extraBatch,
      note: note.trim() || 'Extra Class',
    });

    setSaving(false);
    if (error) {
      setMsg(`Error: ${error.message}`);
    } else {
      setMsg('Extra class added!');
      setNewRoom('');
      setNote('');
      await onRefresh();
    }
  }

  async function saveDaySwap(e: React.FormEvent) {
    e.preventDefault();
    if (!date) return;
    setSaving(true);
    setMsg(null);

    const { error } = await supabase.from('day_order_swaps').upsert(
      {
        override_date: date,
        follows_day_of_week: followsDay,
        note: swapNote.trim() || null,
      },
      { onConflict: 'override_date' }
    );

    setSaving(false);
    if (error) {
      setMsg(`Error: ${error.message}`);
    } else {
      setMsg('Day-order swap saved!');
      setSwapNote('');
      await onRefresh();
    }
  }

  async function deleteOverride(id: string) {
    await supabase.from('timetable_overrides').delete().eq('id', id);
    await onRefresh();
  }

  async function deleteDaySwap(overrideDate: string) {
    await supabase
      .from('day_order_swaps')
      .delete()
      .eq('override_date', overrideDate);
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      {/* Date Picker + Mode Switcher */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-4">
        <div>
          <label className="block text-xs text-zinc-400 mb-1">Select Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {[
            { key: 'slot', label: 'Edit / Cancel' },
            { key: 'extra', label: 'Extra Class' },
            { key: 'daySwap', label: 'Day Swap' },
          ].map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => {
                setMode(m.key as 'slot' | 'extra' | 'daySwap');
                setMsg(null);
              }}
              className={`rounded-lg py-2 text-xs font-medium transition ${
                mode === m.key
                  ? 'bg-blue-600 text-white'
                  : 'bg-zinc-800 text-zinc-300'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {msg && (
          <p className="rounded-lg bg-blue-500/10 border border-blue-500/30 px-3 py-2 text-xs text-blue-200">
            {msg}
          </p>
        )}

        {/* Mode 1: Cancel / Room Change / Swap */}
        {mode === 'slot' && (
          <form onSubmit={saveSlotOverride} className="space-y-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Class Slot ({DAY_NAMES[effectiveDay] || 'Sunday'})
              </label>
              <select
                required
                value={slotId}
                onChange={(e) => setSlotId(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              >
                <option value="">-- Choose a class slot --</option>
                {daySlots.map((s) => {
                  const sub = s.subject_id ? subjectMap.get(s.subject_id) : null;
                  return (
                    <option key={s.id} value={s.id}>
                      {formatTime(s.start_time)} • {sub?.name || s.custom_label}{' '}
                      ({s.batch}) • {s.room}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Change Type</label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(
                    e.target.value as 'cancelled' | 'room_changed' | 'swapped'
                  )
                }
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              >
                <option value="cancelled">Cancelled</option>
                <option value="room_changed">Room Changed</option>
                <option value="swapped">Swapped Subject</option>
              </select>
            </div>

            {status === 'swapped' && (
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Replacement Subject
                </label>
                <select
                  value={newSubjectId}
                  onChange={(e) => setNewSubjectId(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                >
                  <option value="">-- Select subject --</option>
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.code} — {sub.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {status !== 'cancelled' && (
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  New Room / Lab (optional)
                </label>
                <input
                  type="text"
                  value={newRoom}
                  onChange={(e) => setNewRoom(e.target.value)}
                  placeholder="e.g. Lab 3 / Room 204"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                />
              </div>
            )}

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Short Note (optional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Prof on leave"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>

            <button
              type="submit"
              disabled={saving || daySlots.length === 0}
              className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Override'}
            </button>
          </form>
        )}

        {/* Mode 2: One-off Extra Class */}
        {mode === 'extra' && (
          <form onSubmit={saveExtraClass} className="space-y-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Subject (optional)
              </label>
              <select
                value={newSubjectId}
                onChange={(e) => setNewSubjectId(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              >
                <option value="">-- Custom / Viva / Seminar --</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.code} — {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Start</label>
                <input
                  type="time"
                  required
                  value={extraStart}
                  onChange={(e) => setExtraStart(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">End</label>
                <input
                  type="time"
                  required
                  value={extraEnd}
                  onChange={(e) => setExtraEnd(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Room</label>
                <input
                  type="text"
                  required
                  value={newRoom}
                  onChange={(e) => setNewRoom(e.target.value)}
                  placeholder="Room 101"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Batch</label>
                <select
                  value={extraBatch}
                  onChange={(e) => setExtraBatch(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                >
                  {BATCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Label / Note
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Maths Revision / Viva"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {saving ? 'Adding...' : 'Add Extra Class'}
            </button>
          </form>
        )}

        {/* Mode 3: Working Saturday / Day-Order Swap */}
        {mode === 'daySwap' && (
          <form onSubmit={saveDaySwap} className="space-y-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Follow Which Day&apos;s Timetable?
              </label>
              <select
                value={followsDay}
                onChange={(e) => setFollowsDay(Number(e.target.value))}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              >
                {[1, 2, 3, 4, 5, 6].map((d) => (
                  <option key={d} value={d}>
                    {DAY_NAMES[d]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Reason (optional)
              </label>
              <input
                type="text"
                value={swapNote}
                onChange={(e) => setSwapNote(e.target.value)}
                placeholder="e.g. Working Saturday"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Day-Order Swap'}
            </button>
          </form>
        )}
      </div>

      {/* Active Overrides List */}
      {overrides.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase text-zinc-400">
            Saved Slot Overrides
          </h3>
          {overrides.map((o) => (
            <div
              key={o.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-xs"
            >
              <div>
                <p className="font-medium text-zinc-200">
                  {o.override_date} •{' '}
                  <span className="uppercase text-amber-300">
                    {o.status.replace('_', ' ')}
                  </span>
                </p>
                {o.note && <p className="text-zinc-400 mt-0.5">{o.note}</p>}
              </div>
              <button
                onClick={() => deleteOverride(o.id)}
                className="p-1.5 text-zinc-400 hover:text-red-400"
                title="Delete"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Active Day Swaps List */}
      {daySwaps.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase text-zinc-400">
            Saved Day-Order Swaps
          </h3>
          {daySwaps.map((d) => (
            <div
              key={d.override_date}
              className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-xs"
            >
              <div>
                <p className="font-medium text-zinc-200">
                  {d.override_date} → Follows {DAY_NAMES[d.follows_day_of_week]}
                </p>
                {d.note && <p className="text-zinc-400 mt-0.5">{d.note}</p>}
              </div>
              <button
                onClick={() => deleteDaySwap(d.override_date)}
                className="p-1.5 text-zinc-400 hover:text-red-400"
                title="Delete"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
