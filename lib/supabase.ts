import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseKey);

export type Subject = {
  id: string;
  code: string;
  name: string;
  semester: number;
  display_order: number;
};

export type Resource = {
  id: string;
  subject_id: string;
  title: string;
  category: 'notes' | 'lab' | 'assignment' | 'pyq' | 'syllabus';
  unit: string | null;
  file_url: string;
  is_external: boolean;
  file_size_kb: number | null;
  is_pinned: boolean;
  created_at: string;
};

export type Announcement = {
  id: string;
  title: string;
  body: string;
  tag: 'urgent' | 'exam' | 'timetable' | 'holiday' | 'general';
  target_batch: string;
  attachment_url: string | null;
  is_pinned: boolean;
  created_at: string;
};

export type TimetableSlot = {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  subject_id: string | null;
  custom_label: string | null;
  slot_type: 'lecture' | 'lab' | 'tutorial';
  room: string;
  batch: string;
};

export type TimetableOverride = {
  id: string;
  override_date: string;
  slot_id: string | null;
  status: 'cancelled' | 'room_changed' | 'swapped' | 'extra';
  new_subject_id: string | null;
  new_room: string | null;
  start_time: string | null;
  end_time: string | null;
  batch: string | null;
  note: string | null;
};

export type DayOrderSwap = {
  override_date: string;
  follows_day_of_week: number;
  note: string | null;
};
