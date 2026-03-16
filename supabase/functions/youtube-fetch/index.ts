import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const YOUTUBE_API_KEY = Deno.env.get('YOUTUBE_API_KEY');
const VALID_SOURCE_TYPES = ['playlist', 'longVideo', 'singleVideo'] as const;

// ── Auth helper ───────────────────────────────────────────────────────────────

function requireAuth(req: Request): void {
  const authHeader = req.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw Object.assign(new Error("Unauthorized"), { status: 401 });
  }
  const token = authHeader.slice(7).trim();
  if (token.length < 10) {
    throw Object.assign(new Error("Unauthorized"), { status: 401 });
  }
}

// ── Input validation ──────────────────────────────────────────────────────────

function validateInput(body: unknown): { sourceType: string; sourceUrl: string } {
  if (!body || typeof body !== "object") throw new Error("Invalid request body");
  const b = body as Record<string, unknown>;

  const sourceType = b.sourceType;
  if (!VALID_SOURCE_TYPES.includes(sourceType as typeof VALID_SOURCE_TYPES[number])) {
    throw new Error(`sourceType must be one of: ${VALID_SOURCE_TYPES.join(", ")}`);
  }

  const sourceUrl = b.sourceUrl;
  if (typeof sourceUrl !== "string" || sourceUrl.trim().length === 0) {
    throw new Error("sourceUrl must be a non-empty string");
  }
  if (sourceUrl.length > 2000) throw new Error("sourceUrl must be 2000 characters or less");
  // Basic URL format validation
  if (!sourceUrl.trim().startsWith("http")) {
    throw new Error("sourceUrl must be a valid URL starting with http");
  }

  return { sourceType: sourceType as string, sourceUrl: sourceUrl.trim() };
}

// ── Domain types ──────────────────────────────────────────────────────────────

interface VideoItem {
  title: string;
  videoId: string;
  videoUrl: string;
  duration: string;
  order: number;
}

interface ChapterItem {
  title: string;
  timestamp: string;
  duration: string;
  order: number;
  videoId: string;
  videoUrl: string;
}

function extractPlaylistId(url: string): string | null {
  const match = url.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?.*v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

function parseDuration(iso: string): string {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return '0:00';
  const h = parseInt(match[1] || '0');
  const m = parseInt(match[2] || '0');
  const s = parseInt(match[3] || '0');
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function parseTimestamp(ts: string): string {
  const parts = ts.split(':').map(Number);
  if (parts.length === 3) return String(parts[0] * 3600 + parts[1] * 60 + parts[2]);
  if (parts.length === 2) return String(parts[0] * 60 + parts[1]);
  return '0';
}

function parseChaptersFromDescription(description: string): { title: string; timestamp: string }[] {
  const lines = description.split('\n');
  const chapters: { title: string; timestamp: string; seconds: number }[] = [];
  
  const tsRegex = /^(?:\(?(\d{1,2}:\d{2}(?::\d{2})?)\)?\s*[-–—]?\s*(.+)|(.+?)\s*[-–—]?\s*\(?(\d{1,2}:\d{2}(?::\d{2})?)\)?)$/;
  
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    
    const match = trimmed.match(tsRegex);
    if (match) {
      const timestamp = match[1] || match[4];
      const title = (match[2] || match[3] || '').trim();
      if (timestamp && title) {
        const seconds = parseInt(parseTimestamp(timestamp));
        chapters.push({ title, timestamp, seconds });
      }
    }
  }
  
  chapters.sort((a, b) => a.seconds - b.seconds);
  return chapters.map(({ title, timestamp }) => ({ title, timestamp }));
}

async function fetchPlaylistItems(playlistId: string): Promise<VideoItem[]> {
  const videos: VideoItem[] = [];
  let pageToken = '';
  let order = 0;

  do {
    const url = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${encodeURIComponent(playlistId)}&key=${YOUTUBE_API_KEY}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
    const res = await fetch(url);
    if (!res.ok) {
      console.error("YouTube API playlist error:", res.status);
      throw new Error('Failed to fetch playlist from YouTube API');
    }
    const data = await res.json();

    const videoIds = data.items
      .filter((item: any) => item.snippet?.resourceId?.videoId)
      .map((item: any) => item.snippet.resourceId.videoId);

    let durations: Record<string, string> = {};
    if (videoIds.length > 0) {
      const detailsUrl = `https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${videoIds.map(encodeURIComponent).join(',')}&key=${YOUTUBE_API_KEY}`;
      const detailsRes = await fetch(detailsUrl);
      if (detailsRes.ok) {
        const detailsData = await detailsRes.json();
        for (const v of detailsData.items) {
          durations[v.id] = parseDuration(v.contentDetails.duration);
        }
      }
    }

    for (const item of data.items) {
      const vid = item.snippet?.resourceId?.videoId;
      if (!vid) continue;
      videos.push({
        title: item.snippet.title,
        videoId: vid,
        videoUrl: `https://www.youtube.com/watch?v=${vid}`,
        duration: durations[vid] || '',
        order: order++,
      });
    }

    pageToken = data.nextPageToken || '';
  } while (pageToken);

  return videos;
}

async function fetchVideoChapters(videoId: string): Promise<ChapterItem[]> {
  const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${encodeURIComponent(videoId)}&key=${YOUTUBE_API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) {
    console.error("YouTube API video error:", res.status);
    throw new Error('Failed to fetch video from YouTube API');
  }
  const data = await res.json();
  if (!data.items || data.items.length === 0) {
    throw new Error('Video not found');
  }

  const video = data.items[0];
  const description = video.snippet.description || '';
  
  const chapters = parseChaptersFromDescription(description);
  
  if (chapters.length === 0) {
    throw new Error('No chapters found in video description. Try using "Manual" source type instead.');
  }

  return chapters.map((ch, i) => {
    let duration = '';
    if (i < chapters.length - 1) {
      const currentSec = parseInt(parseTimestamp(ch.timestamp));
      const nextSec = parseInt(parseTimestamp(chapters[i + 1].timestamp));
      const diff = nextSec - currentSec;
      const m = Math.floor(diff / 60);
      const s = diff % 60;
      duration = `${m}:${String(s).padStart(2, '0')}`;
    }

    return {
      title: ch.title,
      timestamp: parseTimestamp(ch.timestamp),
      duration,
      order: i,
      videoId,
      videoUrl: `https://www.youtube.com/watch?v=${videoId}&t=${parseTimestamp(ch.timestamp)}s`,
    };
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    requireAuth(req);

    if (!YOUTUBE_API_KEY) {
      throw new Error('YouTube API key not configured');
    }

    const rawBody = await req.json();
    const { sourceType, sourceUrl } = validateInput(rawBody);

    if (sourceType === 'playlist') {
      const playlistId = extractPlaylistId(sourceUrl);
      if (!playlistId) {
        throw new Error('Invalid playlist URL. Make sure it contains a ?list= parameter.');
      }
      const videos = await fetchPlaylistItems(playlistId);
      return new Response(JSON.stringify({ type: 'playlist', items: videos }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (sourceType === 'singleVideo') {
      const videoId = extractVideoId(sourceUrl);
      if (!videoId) {
        throw new Error('Invalid YouTube video URL.');
      }
      const url = `https://www.googleapis.com/youtube/v3/videos?part=contentDetails,snippet&id=${encodeURIComponent(videoId)}&key=${YOUTUBE_API_KEY}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('YouTube API error');
      const data = await res.json();
      if (!data.items?.length) throw new Error('Video not found');
      const duration = parseDuration(data.items[0].contentDetails.duration);
      const title = data.items[0].snippet.title;
      return new Response(JSON.stringify({ videoId, duration, title }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (sourceType === 'longVideo') {
      const videoId = extractVideoId(sourceUrl);
      if (!videoId) {
        throw new Error('Invalid YouTube video URL.');
      }
      const chapters = await fetchVideoChapters(videoId);
      return new Response(JSON.stringify({ type: 'chapters', items: chapters }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    throw new Error(`Unsupported sourceType: ${sourceType}`);
  } catch (error) {
    const status = (error as { status?: number }).status || 400;
    const message = status === 401 ? "Unauthorized" : (error instanceof Error ? error.message : "Unknown error");
    if (status !== 401) console.error("youtube-fetch error:", message);
    return new Response(JSON.stringify({ error: message }), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
