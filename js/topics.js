import Anthropic from '@anthropic-ai/sdk';
const client = new Anthropic();

const SYSTEM = `You are the creative director for a short-video Facebook Page. Output ONLY valid JSON, no markdown.
Schema:
{"title": str, "topic": str, "genre": str, "description": str (post caption with 3-5 hashtags),
 "scenes": [{"narration": str (1-2 sentences, spoken), "caption": str (max 8 words, on screen),
             "visual": "stars"|"nebula"|"ice"|"ocean"|"city"|"fire"}]}
Rules: 5-7 scenes, total narration 30-45 seconds when spoken. Strong hook in scene 1. Reuse a small stable set of genre labels
(e.g. "space", "history", "mystery", "science", "story") so analytics can compare them.
Original content only. Never reproduce copyrighted text or lyrics. Be factually accurate.`;

export async function planVideo(stats) {
  const hasData = stats.measuredVideos >= 6;
  const strategy = hasData
    ? 'About 75% of the time pick a topic in the top-performing genres/slots and echo what the top videos do. About 25% of the time explore a genre with few or no videos.'
    : 'There is little data yet: explore a variety of genres.';
  const msg = await client.messages.create({
    model: process.env.MODEL || 'claude-sonnet-5-5',
    max_tokens: 3000,
    system: SYSTEM,
    messages: [{
      role: 'user',
      content: `Performance stats:\n${JSON.stringify(stats, null, 1)}\n\nStrategy: ${strategy}\nDo not repeat recent titles. Return the JSON for the next video.`,
    }],
  });
  const text = msg.content.filter(b => b.type === 'text').map(b => b.text).join('');
  const plan = JSON.parse(text.replace(/```json|```/g, '').trim());
  if (!plan.scenes?.length) throw new Error('Bad plan: no scenes');
  return plan;
    }
