'use client';

import { useState } from 'react';
import { Subject, supabase, TimetableSlot } from '@/lib/supabase';
import { DAY_NAMES, formatTime } from '@/lib/timetableResolver';
import { BATCHES } from '@/components/BatchContext';
import { Trash2 } from 'lucide-react';

type Props = {
  subjects: Subject[];
  slots: TimetableSlot[];
  onRefresh: () => Promise<void>;
};

export function SetupTab({ subjects, slots, onRefresh }: Props) {
  // Subject form
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [semester, setSemester] = useState(2);
  const [savingSub, setSavingSub] = useState(false);

  // Timetable slot form
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [startTime, setStartTime] = useState('09:30');
  const [endTime, setEndTime] = useState('10:30');
  const [subjectId, setSubjectId] = useState('');
  const [customLabel, setCustomLabel] = useState('');
  const [slotType, setSlotType] = useState<'lecture' | 'lab' | 'tutorial'>(
    'lecture'
  );
  const [room, setRoom] = useState('');
  const [batch, setBatch] = useState('All');
  const [savingSlot, setSavingSlot] = useState(false);

  const [msg, setMsg] = useState<string | null>(null);
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  async function addSubject(e: React.FormEvent) {
    e.preventDefault();
    setSavingSub(true);
    setMsg(null);

    const { error } = await supabase.from('subjects').insert({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      semester,
      display_order: subjects.length + 1,
    });

    setSavingSub(false);
    if (error) {
      setMsg(`Error: ${error.message}`);
    } else {
      setCode('');
      setName('');
      setMsg('Subject added!');
      await onRefresh();
    }
  }

  async function deleteSubject(id: string) {
    if (!confirm('Delete this subject and all its PDFs?')) return;
    await supabase.from('subjects').delete().eq('id', id);
    await onRefresh();
  }

  async function addSlot(e: React.FormEvent) {
    e.preventDefault();
    if (!subjectId && !customLabel.trim()) {
      setMsg('Pick a subject or enter a custom label.');
      return;
    }
    setSavingSlot(true);
    setMsg(null);

    const { error } = await supabase.from('timetable_slots').insert({
      day_of_week: dayOfWeek,
      start_time: startTime,
      end_time: endTime,
      subject_id: subjectId || null,
      custom_label: customLabel.trim() || null,
      slot_type: slotType,
      room: room.trim(),
      batch,
    });

    setSavingSlot(false);
    if (error) {
      setMsg(`Error: ${error.message}`);
    } else {
      setCustomLabel('');
      setRoom('');
      setMsg('Timetable slot added!');
      await onRefresh();
    }
  }

  async function deleteSlot(id: string) {
    await supabase.from('timetable_slots').delete().eq('id', id);
    await onRefresh();
  }

  const daySlots = slots
    .filter((s) => s.day_of_week === dayOfWeek)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));

  return (
    <div className="space-y-6">
      {msg && (
        <p className="rounded-lg bg-blue-500/10 border border-blue-500/30 px-3 py-2 text-xs text-blue-200">
          {msg}
        </p>
      )}

      {/* 1. Add Subject */}
      <form
        onSubmit={addSubject}
        className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-3"
      >
        <h2 className="text-sm font-semibold text-zinc-100">1. Add Subject</h2>
        <div className="grid grid-cols-3 gap-2">
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Code (CS102)"
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Subject Name"
            className="col-span-2 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-zinc-400">Semester:</label>
          <input
            type="number"
            min={1}
            max={8}
            value={semester}
            onChange={(e) => setSemester(Number(e.target.value))}
            className="w-20 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-zinc-100"
          />
          <button
            type="submit"
            disabled={savingSub}
            className="ml-auto rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {savingSub ? 'Adding...' : 'Add Subject'}
          </button>
        </div>

        {subjects.length > 0 && (
          <div className="pt-2 border-t border-zinc-800 space-y-1.5">
            {subjects.map((sub) => (
              <div
                key={sub.id}
                className="flex items-center justify-between text-xs text-zinc-300"
              >
                <span>
                  <strong className="text-blue-300">{sub.code}</strong> —{' '}
                  {sub.name}{' '}
                  <span className="text-zinc-500">(Sem {sub.semester})</span>
                </span>
                <button
                  type="button"
                  onClick={() => deleteSubject(sub.id)}
                  className="p-1 text-zinc-500 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </form>

      {/* 2. Add Base Weekly Timetable Slot */}
      <form
        onSubmit={addSlot}
        className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-3"
      >
        <h2 className="text-sm font-semibold text-zinc-100">
          2. Add Weekly Timetable Slot
        </h2>

        <div>
          <label className="block text-xs text-zinc-400 mb-1">Day</label>
          <select
            value={dayOfWeek}
            onChange={(e) => setDayOfWeek(Number(e.target.value))}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          >
            {[1, 2, 3, 4, 5, 6].map((d) => (
              <option key={d} value={d}>
                {DAY_NAMES[d]}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Start Time</label>
            <input
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">End Time</label>
            <input
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-1">Subject</label>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          >
            <option value="">-- Use Custom Label Below --</option>
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.code} — {sub.name}
              </option>
            ))}
          </select>
        </div>

        {!subjectId && (
          <input
            type="text"
            value={customLabel}
            onChange={(e) => setCustomLabel(e.target.value)}
            placeholder="Custom Label (e.g. Library / Sports)"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
        )}

        <div className="grid grid-cols-3 gap-2">
          <select
            value={slotType}
            onChange={(e) =>
              setSlotType(e.target.value as 'lecture' | 'lab' | 'tutorial')
            }
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-2 text-sm text-zinc-100"
          >
            <option value="lecture">Lecture</option>
            <option value="lab">Lab</option>
            <option value="tutorial">Tutorial</option>
          </select>

          <select
            value={batch}
            onChange={(e) => setBatch(e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-2 text-sm text-zinc-100"
          >
            {BATCHES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <input
            type="text"
            required
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            placeholder="Room/Lab"
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-sm text-zinc-100"
          />
        </div>

        <button
          type="submit"
          disabled={savingSlot}
          className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
        >
          {savingSlot ? 'Adding...' : `Add to ${DAY_NAMES[dayOfWeek]}`}
        </button>

        {/* Preview of selected day's slots */}
        {daySlots.length > 0 && (
          <div className="pt-3 border-t border-zinc-800 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase text-zinc-400">
              {DAY_NAMES[dayOfWeek]}&apos;s Slots
            </p>
            {daySlots.map((s) => {
              const sub = s.subject_id ? subjectMap.get(s.subject_id) : null;
              return (
                <div
                  key={s.id}
                  className="flex items-center justify-between text-xs text-zinc-300"
                >
                  <span>
                    {formatTime(s.start_time)} •{' '}
                    <strong>{sub?.name || s.custom_label}</strong> ({s.batch},{' '}
                    {s.room})
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteSlot(s.id)}
                    className="p-1 text-zinc-500 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </form>
    </div>
  );
}
