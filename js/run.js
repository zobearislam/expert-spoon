import fs from 'node:fs';
import { refreshViews, summarize } from './analytics.js';
import { planVideo } from './topics.js';
import { makeVoiceover } from './tts.js';
import { renderVideo } from './render.js';
import { scheduleReel } from './post.js';
import { nextOpenSlot } from './slots.js';

const TZ = process.env.TZ_NAME || 'America/New_York';
const HIST = 'data/history.json';
const history = JSON.parse(fs.readFileSync(HIST, 'utf8'));
const save = () => fs.writeFileSync(HIST, JSON.stringify(history, null, 2));

// 1. Learn from past performance
if (!process.env.DRY_RUN) await refreshViews(history);
save();
const stats = summarize(history);

// 2. Find the next free slot
const slot = nextOpenSlot(history, TZ);
if (!slot) { console.log('No open slot.'); process.exit(0); }
console.log('Target slot:', slot.toISO());

// 3. Claude picks topic + writes script
const plan = await planVideo(stats);
console.log('Plan:', plan.title, '|', plan.genre);

// 4. Voiceover + render
const work = 'out/' + Date.now();
fs.mkdirSync(work, { recursive: true });
const { audioFile, durations } = makeVoiceover(plan.scenes, work + '/audio');
const total = durations.reduce((a, b) => a + b, 0);
if (total > 88) throw new Error(`Video too long for a Reel: ${total}s`);
const outFile = `${work}/video.mp4`;
await renderVideo({ plan, durations, audioFile, outFile, workDir: work });

// 5. Upload + schedule
let videoId = null;
if (process.env.DRY_RUN) console.log('DRY_RUN: rendered', outFile);
else videoId = await scheduleReel({ file: outFile, description: plan.description, publishAtUnix: Math.floor(slot.toSeconds()) });

history.push({
  videoId, title: plan.title, topic: plan.topic, genre: plan.genre,
  slot: slot.toFormat('HH:mm'), publishAt: slot.toUTC().toISO(), views: null,
});
save();
console.log('Done:', plan.title);
