import { findPlaces } from '../dist/index.js';
import { regionAt } from '../dist/reverse.js';
const rows = findPlaces('', { kind: 'municipality' });
for (const marginKm of [0, 1, 2, 3, 4, 5]) {
  const counts = { correct: 0, wrong: 0, ambiguous: 0, unmatched: 0 };
  const wrong = [];
  for (const p of rows) {
    const r = regionAt(p.lat, p.lng, { marginKm });
    if (r.status !== 'inside') counts[r.status]++;
    else if (r.prefecture.code === p.prefecture) counts.correct++;
    else {
      counts.wrong++;
      wrong.push([p.name, r.prefecture.name, r.edgeDistanceKm.toFixed(2)]);
    }
  }
  console.log(marginKm, counts);
  if (!marginKm) console.log(wrong);
}
console.log('Tokyo Station', regionAt(35.6812, 139.7671).edgeDistanceKm);
