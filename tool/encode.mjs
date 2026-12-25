// Keep boundary data in a separate entry point. Delta encoding retains shared edges.
export function encode(shapes, valid) {
  const out = [];
  for (const [code, g] of shapes) {
    if (!valid.has(code)) continue;
    for (const polygon of g.type === 'Polygon'
      ? [g.coordinates]
      : g.coordinates) {
      const rings = polygon.map((points) => {
        let x = 0,
          y = 0,
          s = '';
        function put(delta) {
          let v = delta < 0 ? -2 * delta - 1 : 2 * delta;
          while (v >= 32) {
            s += String.fromCharCode(95 + (v & 31));
            v >>>= 5;
          }
          s += String.fromCharCode(63 + v);
        }
        for (const [lng, lat] of points) {
          const u = Math.round(lng * 100000),
            v = Math.round(lat * 100000);
          put(u - x);
          put(v - y);
          x = u;
          y = v;
        }
        return s;
      });
      out.push([code, rings]);
    }
  }
  return (
    '// Generated boundary rings. See NOTICE.md.\nexport const polygons: [string,string[]][] = ' +
    JSON.stringify(out) +
    ';\n'
  );
}
