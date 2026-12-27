import {
  DayOrderSwap,
  Subject,
  TimetableOverride,
  TimetableSlot,
} from './supabase';

export const LAB_BATCHES = ['A12', 'B12', 'C12', 'D12'] as const;
export const TUT_BATCHES = ['P12', 'Q12', 'R12'] as const;
export const BATCHES = ['All', ...LAB_BATCHES, ...TUT_BATCHES];

export function matchesBatchFilter(
  targetBatch: string,
  labBatch: string,
  tutBatch: string
): boolean {
  if (!targetBatch || targetBatch === 'All') return true;
  if ((LAB_BATCHES as readonly string[]).includes(targetBatch)) {
    return labBatch === 'All' || targetBatch === labBatch;
  }
  if ((TUT_BATCHES as readonly string[]).includes(targetBatch)) {
    return tutBatch === 'All' || targetBatch === tutBatch;
  }
  return (
    (labBatch === 'All' && tutBatch === 'All') ||
    targetBatch === labBatch ||
    targetBatch === tutBatch
  );
}

export type ResolvedSlot = {
  id: string;
  start_time: string;
  end_time: string;
  title: string;
  subject_code: string | null;
  slot_type: 'lecture' | 'lab' | 'tutorial';
  room: string;
  batch: string;
  status: 'normal' | 'cancelled' | 'room_changed' | 'swapped' | 'extra';
  overrideNote: string | null;
};

export function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTime(timeStr: string): string {
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${mStr} ${suffix}`;
}

export function getSlotLiveStatus(
  start: string,
  end: string,
  isToday: boolean
): 'live' | 'upcoming' | 'past' {
  if (!isToday) return 'upcoming';
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const startMins = sh * 60 + sm;
  const endMins = eh * 60 + em;

  if (nowMins >= startMins && nowMins < endMins) return 'live';
  if (nowMins < startMins) return 'upcoming';
  return 'past';
}

export const DAY_NAMES = [
  '',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function resolveTimetableForDate(params: {
  date: Date;
  labBatch: string;
  tutBatch: string;
  subjects: Subject[];
  slots: TimetableSlot[];
  overrides: TimetableOverride[];
  daySwaps: DayOrderSwap[];
}): {
  slots: ResolvedSlot[];
  swappedFromDay: number | null;
  swapNote: string | null;
} {
  const { date, labBatch, tutBatch, subjects, slots, overrides, daySwaps } =
    params;
  const dateStr = toLocalDateString(date);
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  const daySwap = daySwaps.find((d) => d.override_date === dateStr);
  const effectiveDay = daySwap ? daySwap.follows_day_of_week : date.getDay();

  const dateOverrides = overrides.filter((o) => o.override_date === dateStr);

  const baseSlots =
    effectiveDay >= 1 && effectiveDay <= 6
      ? slots.filter(
          (s) =>
            s.day_of_week === effectiveDay &&
            matchesBatchFilter(s.batch, labBatch, tutBatch)
        )
      : [];

  const resolved: ResolvedSlot[] = baseSlots.map((slot) => {
    const ov = dateOverrides.find((o) => o.slot_id === slot.id);
    const baseSub = slot.subject_id ? subjectMap.get(slot.subject_id) : null;

    let title = baseSub?.name || slot.custom_label || 'Class';
    let subjectCode = baseSub?.code || null;
    let room = slot.room;
    let startTime = slot.start_time;
    let endTime = slot.end_time;
    let status: ResolvedSlot['status'] = 'normal';
    let overrideNote: string | null = null;

    if (ov) {
      status = ov.status;
      overrideNote = ov.note;
      if (ov.new_room) room = ov.new_room;
      if (ov.start_time) startTime = ov.start_time;
      if (ov.end_time) endTime = ov.end_time;
      if (ov.status === 'swapped' && ov.new_subject_id) {
        const newSub = subjectMap.get(ov.new_subject_id);
        if (newSub) {
          title = newSub.name;
          subjectCode = newSub.code;
        }
      }
    }

    return {
      id: slot.id,
      start_time: startTime,
      end_time: endTime,
      title,
      subject_code: subjectCode,
      slot_type: slot.slot_type,
      room,
      batch: slot.batch,
      status,
      overrideNote,
    };
  });

  const extras = dateOverrides.filter(
    (o) =>
      o.status === 'extra' &&
      matchesBatchFilter(o.batch || 'All', labBatch, tutBatch)
  );

  for (const ex of extras) {
    const sub = ex.new_subject_id ? subjectMap.get(ex.new_subject_id) : null;
    resolved.push({
      id: ex.id,
      start_time: ex.start_time || '09:00:00',
      end_time: ex.end_time || '10:00:00',
      title: sub?.name || ex.note || 'Extra Class',
      subject_code: sub?.code || null,
      slot_type: 'lecture',
      room: ex.new_room || 'TBA',
      batch: ex.batch || 'All',
      status: 'extra',
      overrideNote: ex.note,
    });
  }

  resolved.sort((a, b) => a.start_time.localeCompare(b.start_time));

  return {
    slots: resolved,
    swappedFromDay: daySwap ? daySwap.follows_day_of_week : null,
    swapNote: daySwap?.note || null,
  };
}
