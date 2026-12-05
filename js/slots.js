import { DateTime } from 'luxon';

// Returns the next posting slot (local time in tz) that is >= minLeadMin away and not yet used.
export function nextOpenSlot(history, tz, slots = ['00:00', '18:00'], minLeadMin = 60) {
  const now = DateTime.now().setZone(tz);
  const taken = new Set(history.map(h => h.publishAt));
  for (let d = 0; d < 4; d++) {
    for (const s of slots) {
      const [H, M] = s.split(':').map(Number);
      const t = now.startOf('day').plus({ days: d }).set({ hour: H, minute: M });
      if (t.diff(now, 'minutes').minutes < minLeadMin) continue;
      if (!taken.has(t.toUTC().toISO())) return t;
    }
  }
  return null;
                                         }
