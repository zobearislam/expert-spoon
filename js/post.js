import fs from 'node:fs';
const G = 'https://graph.facebook.com/v21.0';

// Uploads a Reel and schedules it. Flow: start -> upload bytes -> finish (SCHEDULED).
export async function scheduleReel({ file, description, publishAtUnix }) {
  const page = process.env.FB_PAGE_ID;
  const token = process.env.FB_PAGE_TOKEN;
  const j = async r => {
    const o = await r.json();
    if (!r.ok || o.error) throw new Error(JSON.stringify(o));
    return o;
  };

  const start = await j(await fetch(`${G}/${page}/video_reels`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ upload_phase: 'start', access_token: token }),
  }));

  const buf = fs.readFileSync(file);
  await j(await fetch(start.upload_url, {
    method: 'POST',
    headers: { Authorization: `OAuth ${token}`, offset: '0', file_size: String(buf.length) },
    body: buf,
  }));

  const p = new URLSearchParams({
    access_token: token,
    video_id: start.video_id,
    upload_phase: 'finish',
    video_state: 'SCHEDULED',
    scheduled_publish_time: String(publishAtUnix),
    description,
  });
  await j(await fetch(`${G}/${page}/video_reels?${p}`, { method: 'POST' }));
  return start.video_id;
  }
