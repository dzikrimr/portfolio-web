import { NextResponse } from 'next/server';

export interface AudiusTrack {
  id: string;
  title: string;
  artist: string;
  duration: number;
  artwork: string | null;
  streamUrl: string;
  permalink: string;
}

const APP_NAME = 'dspace_portfolio';

const FALLBACK_HOSTS = [
  'https://discoveryprovider.audius.co',
  'https://discoveryprovider2.audius.co',
  'https://discoveryprovider3.audius.co',
];

async function getDiscoveryHost(): Promise<string> {
  try {
    const res = await fetch('https://api.audius.co', {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(3500),
    });
    if (res.ok) {
      const json = (await res.json()) as { data?: string[] };
      if (Array.isArray(json.data) && json.data.length > 0) {
        return json.data[0];
      }
    }
  } catch {
    // Fallback below
  }
  return FALLBACK_HOSTS[0];
}

interface RawAudiusTrack {
  id: string;
  title?: string;
  duration?: number;
  permalink?: string;
  user?: { name?: string; handle?: string };
  artwork?: { '150x150'?: string; '480x480'?: string; '1000x1000'?: string };
  is_streamable?: boolean;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get('q')?.trim();

  const primaryHost = await getDiscoveryHost();
  const hostsToTry = [primaryHost, ...FALLBACK_HOSTS.filter((h) => h !== primaryHost)];

  for (const host of hostsToTry) {
    try {
      const endpoint = query
        ? `${host}/v1/tracks/search?query=${encodeURIComponent(query)}&limit=12&app_name=${APP_NAME}`
        : `${host}/v1/tracks/trending?time=week&limit=12&app_name=${APP_NAME}`;

      const res = await fetch(endpoint, {
        next: { revalidate: 600 },
        signal: AbortSignal.timeout(5000),
      });

      if (!res.ok) continue;

      const json = (await res.json()) as { data?: RawAudiusTrack[] };
      const rawTracks = json.data ?? [];

      const tracks: AudiusTrack[] = rawTracks
        .filter((t) => t.id && t.title && t.is_streamable !== false)
        .slice(0, 10)
        .map((t) => ({
          id: t.id,
          title: t.title || 'Untitled Track',
          artist: t.user?.name || t.user?.handle || 'Audius Artist',
          duration: typeof t.duration === 'number' && t.duration > 0 ? t.duration : 180,
          artwork: t.artwork?.['480x480'] || t.artwork?.['150x150'] || null,
          streamUrl: `${host}/v1/tracks/${t.id}/stream?app_name=${APP_NAME}`,
          permalink: t.permalink ? `https://audius.co${t.permalink}` : 'https://audius.co',
        }));

      if (tracks.length > 0) {
        return NextResponse.json({ host, tracks });
      }
    } catch {
      continue;
    }
  }

  return NextResponse.json({ host: primaryHost, tracks: [] }, { status: 200 });
}
