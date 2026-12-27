'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Announcement,
  DayOrderSwap,
  Resource,
  Subject,
  supabase,
  TimetableOverride,
  TimetableSlot,
} from '@/lib/supabase';
import { BATCHES } from '@/components/BatchContext';
import { WhatsAppCopyButton } from '@/components/WhatsAppCopyButton';
import { OverridesTab } from '@/components/admin/OverridesTab';
import { SetupTab } from '@/components/admin/SetupTab';
import { ArrowLeft, LogOut, Pin, Trash2 } from 'lucide-react';

type AdminTab = 'updates' | 'pdfs' | 'overrides' | 'setup';

export default function AdminPage() {
  const [authLoading, setAuthLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');

  // Login form
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard data
  const [tab, setTab] = useState<AdminTab>('updates');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [overrides, setOverrides] = useState<TimetableOverride[]>([]);
  const [daySwaps, setDaySwaps] = useState<DayOrderSwap[]>([]);

  // Announcement form
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annTag, setAnnTag] = useState<Announcement['tag']>('general');
  const [annBatch, setAnnBatch] = useState('All');
  const [annPinned, setAnnPinned] = useState(false);
  const [annFile, setAnnFile] = useState<File | null>(null);
  const [savingAnn, setSavingAnn] = useState(false);
  const [lastAnn, setLastAnn] = useState<{ title: string; body: string } | null>(
    null
  );

  // Resource (PDF/Link) form
  const [resSubjectId, setResSubjectId] = useState('');
  const [resTitle, setResTitle] = useState('');
  const [resCategory, setResCategory] = useState<Resource['category']>('notes');
  const [resUnit, setResUnit] = useState('');
  const [resPinned, setResPinned] = useState(false);
  const [resMode, setResMode] = useState<'upload' | 'link'>('upload');
  const [resFile, setResFile] = useState<File | null>(null);
  const [resExternalUrl, setResExternalUrl] = useState('');
  const [savingRes, setSavingRes] = useState(false);
  const [lastRes, setLastRes] = useState<{
    title: string;
    subjectId: string;
    subjectName: string;
  } | null>(null);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [subRes, resRes, annRes, slotRes, ovRes, swapRes] = await Promise.all([
      supabase.from('subjects').select('*').order('display_order'),
      supabase
        .from('resources')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('announcements')
        .select('*')
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase.from('timetable_slots').select('*'),
      supabase
        .from('timetable_overrides')
        .select('*')
        .order('override_date', { ascending: false }),
      supabase
        .from('day_order_swaps')
        .select('*')
        .order('override_date', { ascending: false }),
    ]);

    setSubjects(subRes.data || []);
    setResources(resRes.data || []);
    setAnnouncements(annRes.data || []);
    setSlots(slotRes.data || []);
    setOverrides(ovRes.data || []);
    setDaySwaps(swapRes.data || []);
  }, []);

  const verifyAdmin = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setIsAdmin(false);
      setAuthLoading(false);
      return;
    }

    const { data: adminRow } = await supabase
      .from('admins')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (adminRow) {
      setIsAdmin(true);
      setAdminEmail(user.email || '');
      await loadAll();
    } else {
      await supabase.auth.signOut();
      setIsAdmin(false);
      setLoginError('This account is not listed in the admins table.');
    }
    setAuthLoading(false);
  }, [loadAll]);

  useEffect(() => {
    verifyAdmin();
  }, [verifyAdmin]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError(null);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setLoginError(error.message);
      setLoggingIn(false);
      return;
    }

    await verifyAdmin();
    setLoggingIn(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setIsAdmin(false);
    setEmail('');
    setPassword('');
  }

  async function uploadToBucket(file: File, folder: string): Promise<string> {
    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${folder}/${Date.now()}-${cleanName}`;
    const { error } = await supabase.storage.from('resources').upload(path, file);
    if (error) throw error;
    const { data } = supabase.storage.from('resources').getPublicUrl(path);
    return data.publicUrl;
  }

  async function postAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    setSavingAnn(true);
    setStatusMsg(null);

    try {
      let attachmentUrl: string | null = null;
      if (annFile) {
        attachmentUrl = await uploadToBucket(annFile, 'announcements');
      }

      const { error } = await supabase.from('announcements').insert({
        title: annTitle.trim(),
        body: annBody.trim(),
        tag: annTag,
        target_batch: annBatch,
        attachment_url: attachmentUrl,
        is_pinned: annPinned,
      });

      if (error) throw error;

      setLastAnn({ title: annTitle.trim(), body: annBody.trim() });
      setAnnTitle('');
      setAnnBody('');
      setAnnFile(null);
      setAnnPinned(false);
      setStatusMsg('Announcement posted!');
      await loadAll();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to post');
    } finally {
      setSavingAnn(false);
    }
  }

  async function addResource(e: React.FormEvent) {
    e.preventDefault();
    if (!resSubjectId) {
      setStatusMsg('Create a subject in the Setup tab first.');
      return;
    }

    setSavingRes(true);
    setStatusMsg(null);

    try {
      let fileUrl = resExternalUrl.trim();
      let fileSizeKb: number | null = null;
      const isExternal = resMode === 'link';

      if (!isExternal) {
        if (!resFile) throw new Error('Please choose a PDF file to upload.');
        fileUrl = await uploadToBucket(resFile, 'pdfs');
        fileSizeKb = Math.max(1, Math.round(resFile.size / 1024));
      } else if (!fileUrl) {
        throw new Error('Please paste a valid link.');
      }

      const { error } = await supabase.from('resources').insert({
        subject_id: resSubjectId,
        title: resTitle.trim(),
        category: resCategory,
        unit: resUnit.trim() || null,
        file_url: fileUrl,
        is_external: isExternal,
        file_size_kb: fileSizeKb,
        is_pinned: resPinned,
      });

      if (error) throw error;

      const subName =
        subjects.find((s) => s.id === resSubjectId)?.name || 'Class Resources';
      setLastRes({
        title: resTitle.trim(),
        subjectId: resSubjectId,
        subjectName: subName,
      });
      setResTitle('');
      setResUnit('');
      setResFile(null);
      setResExternalUrl('');
      setResPinned(false);
      setStatusMsg('Resource saved!');
      await loadAll();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to save PDF');
    } finally {
      setSavingRes(false);
    }
  }

  async function togglePin(
    table: 'announcements' | 'resources',
    id: string,
    current: boolean
  ) {
    await supabase.from(table).update({ is_pinned: !current }).eq('id', id);
    await loadAll();
  }

  async function deleteRow(table: 'announcements' | 'resources', id: string) {
    await supabase.from(table).delete().eq('id', id);
    await loadAll();
  }

  // Loading Screen
  if (authLoading) {
    return (
      <div className="py-20 text-center text-sm text-zinc-400">
        Checking CR session...
      </div>
    );
  }

  // Login Screen
  if (!isAdmin) {
    return (
      <div className="space-y-6 pt-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Class Hub
        </Link>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-6 space-y-5">
          <div>
            <h1 className="text-xl font-bold">CR Admin Login</h1>
            <p className="mt-1 text-xs text-zinc-400">
              Only authorized CR accounts can post updates, upload PDFs, or edit
              the timetable.
            </p>
          </div>

          {loginError && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100"
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {loggingIn ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Authenticated Admin Dashboard
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  return (
    <div className="space-y-5 pb-10">
      <header className="flex items-center justify-between gap-2">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs text-blue-400 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Student View
          </Link>
          <h1 className="text-xl font-bold tracking-tight">CR Admin</h1>
          <p className="text-[11px] text-zinc-500">{adminEmail}</p>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" /> Logout
        </button>
      </header>

      {/* 4 Mobile-First Admin Tabs */}
      <div className="grid grid-cols-4 gap-1.5">
        {(
          [
            { key: 'updates', label: 'Updates' },
            { key: 'pdfs', label: 'PDFs' },
            { key: 'overrides', label: 'Overrides' },
            { key: 'setup', label: 'Setup' },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            onClick={() => {
              setTab(t.key);
              setStatusMsg(null);
            }}
            className={`rounded-xl py-2 text-xs font-medium transition border ${
              tab === t.key
                ? 'border-blue-500 bg-blue-600 text-white'
                : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs text-blue-200">
          {statusMsg}
        </div>
      )}

      {/* TAB 1: POST ANNOUNCEMENT */}
      {tab === 'updates' && (
        <div className="space-y-6">
          <form
            onSubmit={postAnnouncement}
            className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-3"
          >
            <h2 className="text-sm font-semibold">New Announcement</h2>

            <input
              type="text"
              required
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Title (e.g. Physics Lab Cancelled Tomorrow)"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />

            <textarea
              required
              rows={3}
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              placeholder="Details..."
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />

            <div className="grid grid-cols-2 gap-2">
              <select
                value={annTag}
                onChange={(e) =>
                  setAnnTag(e.target.value as Announcement['tag'])
                }
                className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              >
                <option value="general">General</option>
                <option value="urgent">Urgent</option>
                <option value="exam">Exam</option>
                <option value="timetable">Timetable</option>
                <option value="holiday">Holiday</option>
              </select>

              <select
                value={annBatch}
                onChange={(e) => setAnnBatch(e.target.value)}
                className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              >
                {BATCHES.map((b) => (
                  <option key={b} value={b}>
                    Target: {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Optional Attachment (PDF / Image)
              </label>
              <input
                type="file"
                onChange={(e) => setAnnFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-zinc-400 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-3 file:py-1.5 file:text-xs file:text-zinc-200"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={annPinned}
                onChange={(e) => setAnnPinned(e.target.checked)}
              />
              Pin to top
            </label>

            <button
              type="submit"
              disabled={savingAnn}
              className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {savingAnn ? 'Posting...' : 'Post Announcement'}
            </button>

            {lastAnn && (
              <div className="pt-2 border-t border-zinc-800 flex items-center justify-between gap-2">
                <span className="text-xs text-zinc-400 truncate">
                  Share &ldquo;{lastAnn.title}&rdquo;
                </span>
                <WhatsAppCopyButton
                  getMessage={() =>
                    `📌 *${lastAnn.title}*\n${lastAnn.body}\n\n🔗 ${window.location.origin}/announcements`
                  }
                />
              </div>
            )}
          </form>

          {/* Existing Announcements */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase text-zinc-400">
              Recent Announcements ({announcements.length})
            </h3>
            {announcements.map((a) => (
              <div
                key={a.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-zinc-100 truncate">
                    {a.title}
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    {a.tag.toUpperCase()} • {a.target_batch}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <WhatsAppCopyButton
                    label="Copy"
                    getMessage={() =>
                      `📌 *${a.title}*\n${a.body}\n\n🔗 ${window.location.origin}/announcements`
                    }
                  />
                  <button
                    onClick={() => togglePin('announcements', a.id, a.is_pinned)}
                    className={`p-1.5 ${
                      a.is_pinned ? 'text-blue-400' : 'text-zinc-500'
                    }`}
                    title="Toggle Pin"
                  >
                    <Pin className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => deleteRow('announcements', a.id)}
                    className="p-1.5 text-zinc-500 hover:text-red-400"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: UPLOAD PDF OR EXTERNAL LINK */}
      {tab === 'pdfs' && (
        <div className="space-y-6">
          <form
            onSubmit={addResource}
            className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-3"
          >
            <h2 className="text-sm font-semibold">Add Study Material</h2>

            {subjects.length === 0 && (
              <p className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-2.5 text-xs text-amber-200">
                Add at least one subject in the <strong>Setup</strong> tab first.
              </p>
            )}

            <select
              required
              value={resSubjectId}
              onChange={(e) => setResSubjectId(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            >
              <option value="">-- Choose Subject --</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name} (Sem {s.semester})
                </option>
              ))}
            </select>

            <input
              type="text"
              required
              value={resTitle}
              onChange={(e) => setResTitle(e.target.value)}
              placeholder="Title (e.g. Unit 1 Handwritten Notes)"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />

            <div className="grid grid-cols-2 gap-2">
              <select
                value={resCategory}
                onChange={(e) =>
                  setResCategory(e.target.value as Resource['category'])
                }
                className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              >
                <option value="notes">Notes</option>
                <option value="lab">Lab Manual</option>
                <option value="pyq">PYQs</option>
                <option value="assignment">Assignment</option>
                <option value="syllabus">Syllabus</option>
              </select>

              <input
                type="text"
                value={resUnit}
                onChange={(e) => setResUnit(e.target.value)}
                placeholder="Unit (optional, e.g. Unit 2)"
                className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>

            {/* Hybrid Toggle: Direct PDF Upload vs External Link */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setResMode('upload')}
                className={`rounded-lg py-2 text-xs font-medium ${
                  resMode === 'upload'
                    ? 'bg-blue-600 text-white'
                    : 'bg-zinc-800 text-zinc-300'
                }`}
              >
                Upload PDF File
              </button>
              <button
                type="button"
                onClick={() => setResMode('link')}
                className={`rounded-lg py-2 text-xs font-medium ${
                  resMode === 'link'
                    ? 'bg-blue-600 text-white'
                    : 'bg-zinc-800 text-zinc-300'
                }`}
              >
                Paste Drive / YT Link
              </button>
            </div>

            {resMode === 'upload' ? (
              <input
                key="file-upload"
                type="file"
                accept=".pdf,image/*,.doc,.docx,.ppt,.pptx"
                onChange={(e) => setResFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-zinc-400 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-3 file:py-1.5 file:text-xs file:text-zinc-200"
              />
            ) : (
              <input
                key="external-url"
                type="url"
                value={resExternalUrl}
                onChange={(e) => setResExternalUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            )}


            <label className="flex items-center gap-2 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={resPinned}
                onChange={(e) => setResPinned(e.target.checked)}
              />
              Pin under &ldquo;Exam Essentials&rdquo;
            </label>

            <button
              type="submit"
              disabled={savingRes}
              className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {savingRes ? 'Uploading...' : 'Save Material'}
            </button>

            {lastRes && (
              <div className="pt-2 border-t border-zinc-800 flex items-center justify-between gap-2">
                <span className="text-xs text-zinc-400 truncate">
                  Share &ldquo;{lastRes.title}&rdquo;
                </span>
                <WhatsAppCopyButton
                  getMessage={() =>
                    `📚 *New Material Uploaded (${lastRes.subjectName})*\n${lastRes.title}\n\n🔗 ${window.location.origin}/resources/${lastRes.subjectId}`
                  }
                />
              </div>
            )}
          </form>

          {/* Existing Resources */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase text-zinc-400">
              Uploaded Materials ({resources.length})
            </h3>
            {resources.map((r) => {
              const sub = subjectMap.get(r.subject_id);
              return (
                <div
                  key={r.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-zinc-100 truncate">
                      {r.title}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      {sub?.code || 'Subject'} • {r.category.toUpperCase()}
                      {r.unit ? ` • ${r.unit}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => togglePin('resources', r.id, r.is_pinned)}
                      className={`p-1.5 ${
                        r.is_pinned ? 'text-blue-400' : 'text-zinc-500'
                      }`}
                      title="Toggle Exam Essential Pin"
                    >
                      <Pin className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => deleteRow('resources', r.id)}
                      className="p-1.5 text-zinc-500 hover:text-red-400"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: TIMETABLE OVERRIDES & DAY SWAPS */}
      {tab === 'overrides' && (
        <OverridesTab
          subjects={subjects}
          slots={slots}
          overrides={overrides}
          daySwaps={daySwaps}
          onRefresh={loadAll}
        />
      )}

      {/* TAB 4: SUBJECTS & WEEKLY TIMETABLE SETUP */}
      {tab === 'setup' && (
        <SetupTab subjects={subjects} slots={slots} onRefresh={loadAll} />
      )}
    </div>
  );
}
