import { fault } from './faults.mjs';

export function makeYouTubeProvider(env = process.env, fetcher = fetch) {
  const key = env.YOUTUBE_API_KEY;
  let used = 0;
  let reset = 0;

  return {
    async search(query, lang) {
      if (!key) throw fault(503, 'youtubeSetup');
      if (Date.now() >= reset) { used = 0; reset = Date.now() + 60000; }
      if (used >= 10) throw fault(429, 'youtubeBusy');
      used++;
      try {
        const url = new URL('https://www.googleapis.com/youtube/v3/search');
        url.searchParams.set('part', 'snippet');
        url.searchParams.set('q', query);
        url.searchParams.set('type', 'video');
        url.searchParams.set('maxResults', '1');
        url.searchParams.set('relevanceLanguage', lang === 'ko' ? 'ko' : 'en');
        url.searchParams.set('safeSearch', 'strict');
        url.searchParams.set('key', key);
        const response = await fetcher(url.href, {
          signal: AbortSignal.timeout(6000),
          redirect: 'follow',
        });
        if (response.status === 403) throw fault(503, 'youtubeSetup');
        if (response.status === 429) throw fault(429, 'youtubeBusy');
        if (!response.ok) throw fault(502, 'youtubeError');
        const data = await response.json();
        if (data.error?.code === 403) throw fault(503, 'youtubeSetup');
        if (data.error) throw fault(502, 'youtubeError');
        const item = data.items?.[0];
        if (!item?.id?.videoId) return null;
        const videoId = String(item.id.videoId).replace(/[^A-Za-z0-9_-]/g, '');
        if (!videoId) return null;
        return {
          videoId,
          title: String(item.snippet?.title ?? '').slice(0, 300),
          channel: String(item.snippet?.channelTitle ?? '').slice(0, 100),
        };
      } catch (error) {
        if (error.status) throw error;
        throw fault(502, 'youtubeError');
      }
    },
  };
}
