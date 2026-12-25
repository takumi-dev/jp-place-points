import { findPlaces } from '../dist/index.js';
import { regionAtWithConfidence } from '../dist/reverse.js';
const rows = findPlaces('', { kind: 'municipality' });
for (const fallbackKm of [0, 3]) {
  const counts = {
    correct: 0,
    wrong: 0,
    unmatched: 0,
    high: 0,
    medium: 0,
    low: 0,
    office: 0,
  };
  for (const p of rows) {
    const r = regionAtWithConfidence(p.lat, p.lng, { fallbackKm });
    if (!r.prefecture) {
      counts.unmatched++;
      continue;
    }
    counts[r.confidence]++;
    if (r.method === 'nearby-office') counts.office++;
    if (r.prefecture.code === p.prefecture) counts.correct++;
    else counts.wrong++;
  }
  console.log({ fallbackKm, ...counts });
}
