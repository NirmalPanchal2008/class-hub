'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Resource, Subject, supabase } from '@/lib/supabase';
import { fetchWithCache } from '@/lib/offlineCache';
import { BookOpen, ExternalLink, FileText, Search } from 'lucide-react';

type ResourcesBundle = {
  subjects: Subject[];
  resources: Resource[];
};

export default function ResourcesPage() {
  const [data, setData] = useState<ResourcesBundle | null>(null);
  const [semester, setSemester] = useState<number | 'all'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetchWithCache<ResourcesBundle>(
          'resources_bundle',
          async () => {
            const [subRes, fileRes] = await Promise.all([
              supabase.from('subjects').select('*').order('display_order'),
              supabase
                .from('resources')
                .select('*')
                .order('is_pinned', { ascending: false })
                .order('created_at', { ascending: false }),
            ]);
            if (subRes.error) throw subRes.error;
            if (fileRes.error) throw fileRes.error;
            return {
              subjects: subRes.data || [],
              resources: fileRes.data || [],
            };
          }
        );
        setData(res.data);

        // Default to the latest semester that has subjects
        const sems = Array.from(
          new Set(res.data.subjects.map((s) => s.semester))
        ).sort((a, b) => b - a);
        if (sems.length > 0) setSemester(sems[0]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const subjects = data?.subjects || [];
  const resources = data?.resources || [];
  const semesters = Array.from(new Set(subjects.map((s) => s.semester))).sort(
    (a, b) => b - a
  );

  const visibleSubjects =
    semester === 'all'
      ? subjects
      : subjects.filter((s) => s.semester === semester);

  const query = search.trim().toLowerCase();
  const searchResults = query
    ? resources.filter(
        (r) =>
          r.title.toLowerCase().includes(query) ||
          (r.unit && r.unit.toLowerCase().includes(query)) ||
          r.category.toLowerCase().includes(query)
      )
    : [];

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Study PDFs</h1>
          <p className="text-xs text-zinc-400">
            Notes, lab manuals, PYQs &amp; syllabus
          </p>
        </div>

        {semesters.length > 0 && (
          <select
            value={semester}
            onChange={(e) =>
              setSemester(
                e.target.value === 'all' ? 'all' : Number(e.target.value)
              )
            }
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-200"
          >
            {semesters.map((sem) => (
              <option key={sem} value={sem}>
                Sem {sem}
              </option>
            ))}
            <option value="all">All Sems</option>
          </select>
        )}
      </header>

      {/* Global Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search PDFs, units, PYQs across all subjects..."
          className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2.5 pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
        />
      </div>

      {/* Search Results OR Subject Grid */}
      {query ? (
        <div className="space-y-2.5">
          <p className="text-xs text-zinc-400">
            {searchResults.length} result{searchResults.length === 1 ? '' : 's'}
          </p>
          {searchResults.length === 0 ? (
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 text-center text-sm text-zinc-400">
              No matching PDFs found.
            </div>
          ) : (
            searchResults.map((r) => {
              const sub = subjectMap.get(r.subject_id);
              return (
                <a
                  key={r.id}
                  href={r.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3.5 hover:border-zinc-700"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-100">
                      {r.title}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {sub?.name || 'Subject'} •{' '}
                      <span className="uppercase">{r.category}</span>
                      {r.unit ? ` • ${r.unit}` : ''}
                    </p>
                  </div>
                  {r.is_external ? (
                    <ExternalLink className="h-4 w-4 shrink-0 text-blue-400" />
                  ) : (
                    <FileText className="h-4 w-4 shrink-0 text-blue-400" />
                  )}
                </a>
              );
            })
          )}
        </div>
      ) : loading ? (
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl bg-zinc-900 border border-zinc-800"
            />
          ))}
        </div>
      ) : visibleSubjects.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 text-center text-sm text-zinc-400">
          No subjects added yet. Add them from CR Admin.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {visibleSubjects.map((sub) => {
            const count = resources.filter(
              (r) => r.subject_id === sub.id
            ).length;
            return (
              <Link
                key={sub.id}
                href={`/resources/${sub.id}`}
                className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 hover:border-blue-500/50 transition"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-blue-300">
                      {sub.code}
                    </span>
                    <BookOpen className="h-4 w-4 text-zinc-500" />
                  </div>
                  <h2 className="mt-2 text-sm font-semibold text-zinc-100 line-clamp-2">
                    {sub.name}
                  </h2>
                </div>
                <p className="mt-3 text-xs text-zinc-400">
                  {count} {count === 1 ? 'file' : 'files'}
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
