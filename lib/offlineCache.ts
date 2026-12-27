export type CachedResult<T> = {
  data: T;
  fromCache: boolean;
  updatedAt: number;
};

export async function fetchWithCache<T>(
  key: string,
  fetcher: () => Promise<T>
): Promise<CachedResult<T>> {
  const storageKey = `classhub_cache_${key}`;

  try {
    const data = await fetcher();
    const payload = { data, updatedAt: Date.now() };
    if (typeof window !== 'undefined') {
      localStorage.setItem(storageKey, JSON.stringify(payload));
    }
    return { data, fromCache: false, updatedAt: payload.updatedAt };
  } catch (error) {
    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { data: T; updatedAt: number };
        return { data: parsed.data, fromCache: true, updatedAt: parsed.updatedAt };
      }
    }
    throw error;
  }
}

export function timeAgo(timestamp: number): string {
  const mins = Math.floor((Date.now() - timestamp) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}
