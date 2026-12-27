'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Resource, Subject, supabase } from '@/lib/supabase';
import { ArrowLeft, ExternalLink, FileText, Pin } from 'lucide-react';

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'notes', label: 'Notes' },
  { key: 'lab', label: 'Lab' },
  { key: 'pyq', label: 'PYQs' },
  { key: 'assignment', label: 'Assignments' },
  { key: 'syllabus', label: 'Syllabus' },
];

function SubjectDetailContent() {
  const params = useParams();
  const subjectId = typeof params.id === 'string' ? params.id : '';

  const [subject, setSubject] = useState<Subject | null>(null);
  const [resources, setResources] = useState<Resource[]>([]);
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!subjectId) return;

    async function load() {
      const [subRes, fileRes] = await Promise.all([
        supabase.from('subjects').select('*').eq('id', subjectId).single(),
        supabase
          .from('resources')
          .select('*')
          .eq('subject_id', subjectId)
          .order('is_pinned', { ascending: false })
          .order('created_at', { ascending: false }),
      ]);

      if (subRes.data) setSubject(subRes.data);
      if (fileRes.data) setResources(fileRes.data);
      setLoading(false);
    }

    load();
  }, [subjectId]);

  const pinned = resources.filter((r) => r.is_pinned);
  const filtered =
    category === 'all'
      ? resources
      : resources.filter((r) => r.category === category);

  const renderCard = (r: Resource) => (
    <a
      key={r.id}
      href={r.file_url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3.5 hover:border-blue-500/50 transition"
    >
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium uppercase text-zinc-300">
            {r.category}
          </span>
          {r.unit && (
            <span className="rounded bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-medium text-blue-300">
              {r.unit}
            </span>
          )}
          {r.is_external && (
            <span className="rounded bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-medium text-purple-300">
              Link
            </span>
          )}
        </div>
        <h3 className="mt-1.5 text-sm font-medium text-zinc-100">{r.title}</h3>
        {r.file_size_kb && (
          <p className="mt-0.5 text-[11px] text-zinc-500">
            {r.file_size_kb >= 1024
              ? `${(r.file_size_kb / 1024).toFixed(1)} MB`
              : `${r.file_size_kb} KB`}
          </p>
        )}
      </div>
      {r.is_external ? (
        <ExternalLink className="h-4 w-4 shrink-0 text-blue-400" />
      ) : (
        <FileText className="h-4 w-4 shrink-0 text-blue-400" />
      )}
    </a>
  );

  return (
    <div className="space-y-5">
      <Link
        href="/resources"
        className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-100"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Subjects
      </Link>

      {loading ? (
        <div className="h-24 animate-pulse rounded-xl bg-zinc-900 border border-zinc-800" />
      ) : !subject ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 text-center text-sm text-zinc-400">
          Subject not found.
        </div>
      ) : (
        <>
          <header>
            <div className="flex items-center gap-2">
              <span className="rounded bg-blue-500/15 px-2 py-0.5 text-xs font-semibold text-blue-300">
                {subject.code}
              </span>
              <span className="text-xs text-zinc-500">
                Semester {subject.semester}
              </span>
            </div>
            <h1 className="mt-1.5 text-xl font-bold tracking-tight">
              {subject.name}
            </h1>
          </header>

          {pinned.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-400">
                <Pin className="h-3.5 w-3.5" />
                <span>Exam Essentials</span>
              </div>
              <div className="space-y-2">{pinned.map(renderCard)}</div>
            </section>
          )}

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                onClick={() => setCategory(c.key)}
                className={`rounded-full px-3 py-1 text-xs font-medium shrink-0 transition ${
                  category === c.key
                    ? 'bg-blue-600 text-white'
                    : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 text-center text-sm text-zinc-400">
              No files in this category yet.
            </div>
          ) : (
            <div className="space-y-2.5">{filtered.map(renderCard)}</div>
          )}
        </>
      )}
    </div>
  );
}

export default function SubjectDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="h-24 animate-pulse rounded-xl bg-zinc-900 border border-zinc-800" />
      }
    >
      <SubjectDetailContent />
    </Suspense>
  );
}
