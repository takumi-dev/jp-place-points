import { polygons } from './boundaries.js';
import { getPlace, nearestPlace } from './index.js';
type Point = readonly number[];
type Ring = readonly Point[];
type Polygon = readonly Ring[];
/** A minimal GeoJSON feature. Coordinates must be [longitude, latitude] in degrees. */
export interface RegionFeature<T> {
  readonly properties: T;
  readonly geometry:
    | { readonly type: 'Polygon'; readonly coordinates: Polygon }
    | {
        readonly type: 'MultiPolygon';
        readonly coordinates: readonly Polygon[];
      };
}
function decode(data: string): Ring {
  const points: number[][] = [];
  let x = 0,
    y = 0,
    i = 0;
  function read() {
    let result = 0,
      shift = 0,
      b;
    do {
      b = data.charCodeAt(i++) - 63;
      result |= (b & 31) << shift;
      shift += 5;
    } while (b >= 32);
    return result & 1 ? ~(result >>> 1) : result >>> 1;
  }
  while (i < data.length) {
    x += read();
    y += read();
    points.push([x / 1e5, y / 1e5]);
  }
  return points;
}
function checkPoint(lat: number, lng: number) {
  if (
    !Number.isFinite(lat) ||
    Math.abs(lat) > 90 ||
    !Number.isFinite(lng) ||
    Math.abs(lng) > 180
  )
    throw new RangeError('Invalid latitude or longitude');
}
// A ray through a vertex crosses it only once. Report shared borders separately.
function ringTest(
  ring: Ring,
  x: number,
  y: number,
): 'outside' | 'inside' | 'boundary' {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[j]!,
      b = ring[i]!,
      ax = a[0]!,
      ay = a[1]!,
      bx = b[0]!,
      by = b[1]!;
    const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (
      Math.abs(cross) <= 1e-12 &&
      x >= Math.min(ax, bx) &&
      x <= Math.max(ax, bx) &&
      y >= Math.min(ay, by) &&
      y <= Math.max(ay, by)
    )
      return 'boundary';
    if (ay > y !== by > y && cross > 0 === by > ay) inside = !inside;
  }
  return inside ? 'inside' : 'outside';
}
/** Index optional local boundaries once, e.g. municipalities, districts or service areas.
 * Pass coordinates in Japan. Holes exclude their interiors.
 * @example
 * const locate = createLocator([{properties:'A',geometry:{type:'Polygon',coordinates:[[[139,35],[140,35],[139,36],[139,35]]]}}])
 * locate(35.1,139.1)
 */
export function createLocator<T>(features: readonly RegionFeature<T>[]) {
  const index = features.flatMap(({ properties, geometry }) => {
    const parts =
      geometry.type === 'Polygon'
        ? [geometry.coordinates]
        : geometry.coordinates;
    return parts.map((rings) => {
      let west = 180,
        east = -180,
        north = -90,
        south = 90;
      if (!rings.length) throw new RangeError('Empty polygon');
      for (const line of rings) {
        if (line.length < 3) throw new RangeError('Invalid ring');
        for (const p of line) {
          const x = p[0]!,
            y = p[1]!;
          checkPoint(y, x);
          if (x < 120 || x > 156 || y < 18 || y > 48)
            throw new RangeError(
              'Use Japanese coordinates in longitude, latitude order',
            );
          west = Math.min(x, west);
          east = Math.max(x, east);
          north = Math.max(y, north);
          south = Math.min(y, south);
        }
      }
      return { west, east, north, south, rings, properties };
    });
  });
  return (lat: number, lng: number) => {
    checkPoint(lat, lng);
    const hits = new Map<T, 'inside' | 'boundary'>();
    for (const { west, east, north, south, rings, properties } of index) {
      if (lng < west || lng > east || lat < south || lat > north) continue;
      let result = ringTest(rings[0]!, lng, lat);
      if (result === 'outside') continue;
      for (let i = 1; i < rings.length; i++) {
        const hole = ringTest(rings[i]!, lng, lat);
        if (hole === 'inside') {
          result = 'outside';
          break;
        }
        if (hole === 'boundary') result = 'boundary';
      }
      if (result !== 'outside' && hits.get(properties) !== 'inside')
        hits.set(properties, result);
    }
    return Array.from(hits, ([properties, relation]) => ({
      properties,
      relation,
    }));
  };
}

const features = polygons.map(([code, rings]) => ({
  properties: getPlace(code)!,
  geometry: { type: 'Polygon' as const, coordinates: rings.map(decode) },
}));
const locate = createLocator(features);
// An equirectangular approximation is sufficient for short distances to a nearby edge.
function edgeDistance(lat: number, lng: number, code: string) {
  const scale = Math.cos((lat * Math.PI) / 180);
  let best = Infinity;
  for (const f of features)
    if (f.properties.code === code)
      for (const ring of f.geometry.coordinates) {
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          const a = ring[j]!,
            b = ring[i]!;
          const x = (a[0]! - lng) * scale,
            y = a[1]! - lat,
            dx = (b[0]! - a[0]!) * scale,
            dy = b[1]! - a[1]!;
          const t = Math.min(
            1,
            Math.max(0, -(x * dx + y * dy) / (dx * dx + dy * dy || 1)),
          );
          best = Math.min(best, (x + t * dx) ** 2 + (y + t * dy) ** 2);
        }
      }
  return 111.195 * Math.sqrt(best);
}
export interface RegionOptions {
  /** Distance from a simplified edge that lowers confidence. Defaults to 3 km. */
  marginKm?: number;
  /** Maximum distance to a reference office for missing polygons. Zero disables all office corrections. */
  fallbackKm?: number;
}
export type RegionConfidence = 'high' | 'medium' | 'low' | 'none';
/** Return a best estimate even near a border. Confidence is a distance-based
 * indicator, not a calibrated probability. No polygon and no nearby reference
 * means no match, e.g. in the open ocean.
 * @example
 * regionAtWithConfidence(35.6812,139.7671).prefecture?.name // 東京都
 */
export function regionAtWithConfidence(
  lat: number,
  lng: number,
  { marginKm = 3, fallbackKm = 3 }: RegionOptions = {},
) {
  for (const km of [marginKm, fallbackKm])
    if (!Number.isFinite(km) || km < 0)
      throw new RangeError('Expected a non-negative distance in km');
  const hits = locate(lat, lng).sort((a, b) =>
    a.properties.code.localeCompare(b.properties.code),
  );
  const candidates = hits.map((h) => h.properties);
  const first = candidates[0];
  const edge = first ? edgeDistance(lat, lng, first.code) : undefined;
  const shared = hits.length > 1 || hits.some((h) => h.relation === 'boundary');
  // A distant office in the next prefecture should never overrule a polygon.
  // Constrain corrections to the immediate vicinity of an office near the edge.
  const nearby =
    fallbackKm > 0 && (edge === undefined || edge <= 3 || shared)
      ? nearestPlace(lat, lng, { kind: 'municipality' })
      : undefined;
  const limit = first ? Math.min(fallbackKm, 0.25) : fallbackKm;
  const office =
    nearby && nearby.distanceKm <= limit
      ? getPlace(nearby.place.prefecture!)
      : undefined;
  const useOffice = !!office && office !== first;
  const prefecture = useOffice ? office : first;
  if (useOffice) {
    const i = candidates.indexOf(office);
    if (i >= 0) candidates.splice(i, 1);
    candidates.unshift(office);
  }
  const edgeDistanceKm = useOffice ? edgeDistance(lat, lng, office.code) : edge;
  const confidence: RegionConfidence = !prefecture
    ? 'none'
    : useOffice || shared || (edge ?? 0) <= Math.min(1, marginKm)
      ? 'low'
      : (edge ?? 0) <= marginKm
        ? 'medium'
        : 'high';
  return {
    status: !prefecture
      ? ('unmatched' as const)
      : useOffice
        ? ('estimated' as const)
        : ('inside' as const),
    prefecture,
    confidence,
    method: !prefecture
      ? ('none' as const)
      : useOffice
        ? ('nearby-office' as const)
        : ('polygon' as const),
    candidates,
    edgeDistanceKm,
    referenceDistanceKm: useOffice ? nearby?.distanceKm : undefined,
  };
}
/** Resolve a prefecture without suppressing near-edge matches. */
export function regionAt(
  lat: number,
  lng: number,
  options: RegionOptions = {},
) {
  const { status, prefecture, candidates, edgeDistanceKm } =
    regionAtWithConfidence(lat, lng, options);
  return { status, prefecture, candidates, edgeDistanceKm };
}
