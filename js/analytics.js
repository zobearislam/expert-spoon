const G = 'https://graph.facebook.com/v21.0';
// Metric names change often. Check Meta's current Reels insights docs and override via env if needed.
const METRIC = process.env.FB_VIEW_METRIC || 'blue_reels_play_count';

export async function refreshViews(history) {
  const token = process.env.FB_PAGE_TOKEN;
  for (const h of history) {
    if (!h.videoId || new Date(h.publishAt) > new Date()) continue;
    try {
      const r = await fetch(`${G}/${h.videoId}/video_insights?metric=${METRIC}&access_token=${token}`);
      const j = await r.json();
      const v = j.data?.[0]?.values?.[0]?.value;
      if (typeof v === 'number') h.views = v;
      else console.warn('No views for', h.videoId, JSON.stringify(j).slice(0, 200));
    } catch (e) {
      console.warn('Insights failed', h.videoId, e.message);
    }
  }
}

const avg = a => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0);

export function summarize(history) {
  const done = history.filter(h => typeof h.views === 'number');
  const group = key => {
    const m = {};
    for (const h of done) (m[h[key]] ||= []).push(h.views);
    return Object.entries(m)
      .map(([k, v]) => ({ [key]: k, videos: v.length, avgViews: avg(v) }))
      .sort((a, b) => b.avgViews - a.avgViews);
  };
  const sorted = [...done].sort((a, b) => b.views - a.views);
  const pick = h => ({ title: h.title, genre: h.genre, slot: h.slot, views: h.views });
  return {
    measuredVideos: done.length,
    byGenre: group('genre'),
    bySlot: group('slot'),
    top5: sorted.slice(0, 5).map(pick),
    bottom5: sorted.slice(-5).map(pick),
    recentTitles: history.slice(-20).map(h => h.title),
  };
                   }
