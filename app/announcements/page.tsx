'use client';

import { useEffect, useState } from 'react';
import { Announcement, supabase } from '@/lib/supabase';
import { fetchWithCache, timeAgo } from '@/lib/offlineCache';
import { BatchSelector, useBatch } from '@/components/BatchContext';
import { Paperclip, Pin, WifiOff } from 'lucide-react';
import { matchesBatchFilter } from '@/lib/timetableResolver';


const TAGS = ['all', 'urgent', 'exam', 'timetable', 'holiday', 'general'];

const TAG_STYLES: Record<string, string> = {
  urgent: 'bg-red-500/20 text-red-300 border-red-500/30',
  exam: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  timetable: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  holiday: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  general: 'bg-zinc-800 text-zinc-300 border-zinc-700',
};

export default function AnnouncementsPage() {
  const { labBatch, tutBatch } = useBatch();
  const [items, setItems] = useState<Announcement[]>([]);
  const [selectedTag, setSelectedTag] = useState('all');
  const [fromCache, setFromCache] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetchWithCache<Announcement[]>(
          'announcements_feed',
          async () => {
            const { data, error } = await supabase
              .from('announcements')
              .select('*')
              .order('is_pinned', { ascending: false })
              .order('created_at', { ascending: false });
            if (error) throw error;
            return data || [];
          }
        );
        setItems(res.data);
        setFromCache(res.fromCache);
        setUpdatedAt(res.updatedAt);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const visible = items.filter((a) => {
    const batchMatch = matchesBatchFilter(a.target_batch, labBatch, tutBatch);
    const tagMatch = selectedTag === 'all' || a.tag === selectedTag;
    return batchMatch && tagMatch;
  });

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold tracking-tight">Updates</h1>
        <p className="text-xs text-zinc-400">
          Official class announcements &amp; notices
        </p>
      </header>

      {fromCache && updatedAt && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>Offline mode • Last synced {timeAgo(updatedAt)}</span>
        </div>
      )}

      <BatchSelector />

      {/* Tag Filters */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {TAGS.map((t) => (
          <button
            key={t}
            onClick={() => setSelectedTag(t)}
            className={`rounded-full px-3 py-1 text-xs font-medium capitalize shrink-0 transition ${
              selectedTag === t
                ? 'bg-blue-600 text-white'
                : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl bg-zinc-900 border border-zinc-800"
            />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 text-center text-sm text-zinc-400">
          No announcements match this filter yet.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((a) => (
            <article
              key={a.id}
              className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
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
                <span className="text-[11px] text-zinc-500 shrink-0">
                  {new Date(a.created_at).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                  })}
                </span>
              </div>

              <h2 className="text-sm font-semibold text-zinc-100">{a.title}</h2>
              <p className="text-xs text-zinc-300 whitespace-pre-line leading-relaxed">
                {a.body}
              </p>

              {a.attachment_url && (
                <a
                  href={a.attachment_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-300 hover:bg-blue-500/20"
                >
                  <Paperclip className="h-3.5 w-3.5" />
                  Open Attachment
                </a>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
