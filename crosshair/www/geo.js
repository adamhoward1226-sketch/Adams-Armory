/* Small geodesy helpers: distance, bearing, UTM, formatting. WGS84. */
const Geo = (() => {
  const R = 6371008.8, d2r = Math.PI / 180;
  function distance(a, b) { // [lon,lat] -> metres
    const dLat = (b[1] - a[1]) * d2r, dLon = (b[0] - a[0]) * d2r;
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * d2r) * Math.cos(b[1] * d2r) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
  }
  function bearing(a, b) { // true bearing degrees 0..360
    const f1 = a[1] * d2r, f2 = b[1] * d2r, dl = (b[0] - a[0]) * d2r;
    const y = Math.sin(dl) * Math.cos(f2), x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl);
    return (Math.atan2(y, x) / d2r + 360) % 360;
  }
  function dest(a, distM, brgDeg) {
    const d = distM / R, t = brgDeg * d2r, f1 = a[1] * d2r, l1 = a[0] * d2r;
    const f2 = Math.asin(Math.sin(f1) * Math.cos(d) + Math.cos(f1) * Math.sin(d) * Math.cos(t));
    const l2 = l1 + Math.atan2(Math.sin(t) * Math.sin(d) * Math.cos(f1), Math.cos(d) - Math.sin(f1) * Math.sin(f2));
    return [l2 / d2r, f2 / d2r];
  }
  function circle(center, radiusM, n = 48) {
    const ring = [];
    for (let i = 0; i <= n; i++) ring.push(dest(center, radiusM, i * 360 / n));
    return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] }, properties: {} };
  }
  /* Lat/lon -> UTM (WGS84). Returns {zone, band, e, n}. */
  function utm(lat, lon) {
    const a = 6378137, f = 1 / 298.257223563, k0 = 0.9996;
    const zone = Math.floor((lon + 180) / 6) + 1;
    const lon0 = ((zone - 1) * 6 - 180 + 3) * d2r;
    const e2 = f * (2 - f), ep2 = e2 / (1 - e2);
    const phi = lat * d2r, lam = lon * d2r;
    const N = a / Math.sqrt(1 - e2 * Math.sin(phi) ** 2);
    const T = Math.tan(phi) ** 2, C = ep2 * Math.cos(phi) ** 2, A = Math.cos(phi) * (lam - lon0);
    const M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * phi
      - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * phi)
      + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * phi)
      - (35 * e2 ** 3 / 3072) * Math.sin(6 * phi));
    const e = k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep2) * A ** 5 / 120) + 500000;
    let n = k0 * (M + N * Math.tan(phi) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep2) * A ** 6 / 720));
    if (lat < 0) n += 10000000;
    const band = 'CDEFGHJKLMNPQRSTUVWXX'[Math.floor((lat + 80) / 8)] || '';
    return { zone, band, e, n };
  }
  const fmtUtm = (lat, lon) => { const u = utm(lat, lon); return `${u.zone}${u.band} ${Math.round(u.e)}E ${Math.round(u.n)}N`; };
  const fmtLatLon = (lat, lon) => `${Math.abs(lat).toFixed(5)}°${lat >= 0 ? 'N' : 'S'} ${Math.abs(lon).toFixed(5)}°${lon >= 0 ? 'E' : 'W'}`;
  const fmtDist = m => m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(m < 10000 ? 2 : 1)} km`;
  const compass = b => ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'][Math.round(b / 22.5) % 16];
  return { distance, bearing, dest, circle, utm, fmtUtm, fmtLatLon, fmtDist, compass };
})();
