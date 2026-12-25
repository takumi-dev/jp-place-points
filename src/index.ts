import { prefs, cities } from './data.js';
export type Kind = 'prefecture' | 'municipality';
/** Decimal degrees. Coordinate order in GeoJSON is longitude first. */
export interface Place {
  readonly code: string;
  readonly kind: Kind;
  readonly name: string;
  readonly lat: number;
  readonly lng: number;
  readonly source: 'area-center' | 'office';
  readonly prefecture?: string;
  readonly kana?: string;
  readonly en?: string;
  readonly localCode?: string;
}
export interface Filter {
  kind?: Kind;
  /** Restrict municipalities to one prefecture, for example 13 or JP-13. */
  prefecture?: string | number;
  limit?: number;
}
const norm = (v: string) =>
  v
    .normalize('NFKC')
    .replace(/\s/g, '')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));
const prefId = (v: string | number) =>
  'JP-' + String(v).toUpperCase().replace(/^JP-/, '').padStart(2, '0');
const items: Place[] = [
  ...prefs.map(([code, name, kana, en, localCode, lat, lng]): Place => ({
    kind: 'prefecture',
    name,
    code,
    localCode,
    en,
    kana,
    lat,
    lng,
    source: 'area-center',
  })),
  ...cities.map(([code, name, kana, lat, lng]): Place => ({
    kind: 'municipality',
    name,
    kana,
    code,
    prefecture: prefId(code.slice(0, 2)),
    lat,
    lng,
    source: 'office',
  })),
];
const byCode = new Map<string, Place>();
for (const item of items) {
  Object.freeze(item);
  byCode.set(item.code, item);
  if (item.localCode) byCode.set(item.localCode, item);
  byCode.set((item.localCode ?? item.code).slice(0, 5), item);
}
/** Look up a JP-xx prefecture code, a five-digit JIS code or a six-digit local government code.
 * @example
 * getPlace('JP-13')
 */
export function getPlace(code: string): Place | undefined {
  const key = code.trim().toUpperCase();
  return byCode.get(/^\d{1,2}$/.test(key) ? prefId(key) : key);
}
const index = items.map((p) => {
  const parent = p.prefecture ? byCode.get(p.prefecture) : undefined;
  const keys = [
    p.name,
    p.code,
    p.en,
    p.kana,
    p.localCode,
    (p.localCode ?? p.code).slice(0, 5),
    parent && parent.name + p.name,
    parent && parent.kana! + p.kana!,
  ]
    .filter((x): x is string => !!x)
    .map(norm);
  return { p, keys };
});
function accept(filter: Filter) {
  const region =
    filter.prefecture === undefined ? undefined : prefId(filter.prefecture);
  return (p: Place) =>
    (filter.kind === undefined || filter.kind === p.kind) &&
    (region === undefined || region === p.prefecture);
}
/** Exact matches precede prefixes and substrings. Homonyms are kept separate.
 * @example
 * findPlaces('府中市',{prefecture:13})
 */
export function findPlaces(query: string, filter: Filter = {}): Place[] {
  const q = norm(query),
    ok = accept(filter),
    limit = filter.limit ?? items.length;
  if (!Number.isSafeInteger(limit) || limit < 0) throw new RangeError('limit');
  const hits: [Place[], Place[], Place[]] = [[], [], []];
  for (const { p, keys } of index) {
    if (!ok(p)) continue;
    if (keys.includes(q)) hits[0].push(p);
    else if (keys.some((k) => k.startsWith(q))) hits[1].push(p);
    else if (keys.some((k) => k.includes(q))) hits[2].push(p);
  }
  return hits.flat().slice(0, limit);
}
/** Approximate great-circle distance to a reference point. This cannot identify a legal boundary.
 * @example
 * nearestPlace(35.68,139.69,{kind:'municipality'})
 */
export function nearestPlace(
  lat: number,
  lng: number,
  filter: Omit<Filter, 'limit'> = {},
) {
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  )
    throw new RangeError('coordinates');
  const rad = Math.PI / 180,
    ok = accept(filter);
  let best: { place: Place; distanceKm: number } | undefined;
  for (const p of items)
    if (ok(p)) {
      const h =
        Math.sin(((p.lat - lat) * rad) / 2) ** 2 +
        Math.cos(lat * rad) *
          Math.cos(p.lat * rad) *
          Math.sin(((p.lng - lng) * rad) / 2) ** 2;
      const distanceKm = 12742.0176 * Math.asin(Math.min(1, Math.sqrt(h)));
      if (!best || distanceKm < best.distanceKm)
        best = { place: p, distanceKm };
    }
  return best;
}
/** Export point features in longitude, latitude order. */
export function toGeoJSON(places: readonly Place[]) {
  return {
    type: 'FeatureCollection' as const,
    features: places.map(({ lat, lng, ...properties }) => ({
      type: 'Feature' as const,
      properties,
      geometry: {
        type: 'Point' as const,
        coordinates: [lng, lat] as [number, number],
      },
    })),
  };
}
