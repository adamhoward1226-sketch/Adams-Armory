/* Map style for the CrossHair map pack (layers from crosshair/maps/schema.yml).
 * Topo look, readable in sunlight. Logging / forest service roads stand out in orange-brown. */
function crosshairStyle(tilesUrl) {
  const base = location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');
  const F = { r: ['Noto Sans Regular'], m: ['Noto Sans Medium'], i: ['Noto Sans Italic'] };
  const layers = [{ id: 'bg', type: 'background', paint: { 'background-color': '#ece6d6' } }];
  const style = {
    version: 8,
    glyphs: base + 'fonts/{fontstack}/{range}.pbf',
    sources: {},
    layers,
  };
  if (!tilesUrl) return style;
  style.sources.bcab = { type: 'vector', url: tilesUrl, attribution: '© OpenStreetMap contributors' };
  const L = (o) => layers.push({ source: 'bcab', ...o });
  const STOPS = [[8, 0.35], [12, 1], [16, 4], [18, 9]];
  const roadW = (w) => ['interpolate', ['exponential', 1.5], ['zoom'], ...STOPS.flatMap(([z, k]) => [z, w * k])];
  // width per road class: one zoom interpolation with a class match at each stop
  const roadWM = (byClass, dflt) => ['interpolate', ['exponential', 1.5], ['zoom'],
    ...STOPS.flatMap(([z, k]) => [z, ['match', ['get', 'class'], ...Object.entries(byClass).flatMap(([c, w]) => [c, w * k]), dflt * k]])];

  // ---- land cover
  L({ id: 'lc-forest', type: 'fill', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'forest'], paint: { 'fill-color': '#c9dbb0', 'fill-opacity': 0.75 } });
  L({ id: 'lc-grass', type: 'fill', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'grass'], paint: { 'fill-color': '#dfe6bf', 'fill-opacity': 0.8 } });
  L({ id: 'lc-farm', type: 'fill', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'farm'], paint: { 'fill-color': '#efe6c4', 'fill-opacity': 0.8 } });
  L({ id: 'lc-wetland', type: 'fill', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'wetland'], paint: { 'fill-color': '#cfe0d6', 'fill-opacity': 0.85 } });
  L({ id: 'lc-rock', type: 'fill', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'rock'], paint: { 'fill-color': '#dcd6cc' } });
  L({ id: 'lc-urban', type: 'fill', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'urban'], paint: { 'fill-color': '#e0d9cf' } });
  L({ id: 'lc-ice', type: 'fill', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'ice'], paint: { 'fill-color': '#f7fbff' } });
  // ---- parks / protected areas (no-hunting areas often lie inside these – check regulations)
  L({ id: 'park-fill', type: 'fill', 'source-layer': 'park', paint: { 'fill-color': '#5f9a4a', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 5, 0.18, 12, 0.08] } });
  L({ id: 'park-line', type: 'line', 'source-layer': 'park', paint: { 'line-color': '#3f7a32', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.8, 14, 2.5], 'line-dasharray': [3, 1.5], 'line-opacity': 0.8 } });
  // ---- water
  L({ id: 'water', type: 'fill', 'source-layer': 'water', paint: { 'fill-color': '#9ec7e6' } });
  L({ id: 'river', type: 'line', 'source-layer': 'waterway', filter: ['in', ['get', 'class'], ['literal', ['river', 'canal']]],
    paint: { 'line-color': '#7fb2da', 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1, 14, 3, 18, 8] } });
  L({ id: 'stream', type: 'line', 'source-layer': 'waterway', filter: ['in', ['get', 'class'], ['literal', ['stream', 'ditch', 'drain']]],
    paint: { 'line-color': '#86b8dd', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.6, 16, 2] } });
  // ---- boundaries
  L({ id: 'boundary', type: 'line', 'source-layer': 'boundary', paint: { 'line-color': '#8a5aa8', 'line-width': ['interpolate', ['linear'], ['zoom'], 3, 1, 10, 2.5], 'line-dasharray': [4, 2, 1, 2] } });
  // ---- roads: casings then fills
  const cls = (...c) => ['in', ['get', 'class'], ['literal', c]];
  const res = ['==', ['get', 'resource'], 1];
  L({ id: 'trail', type: 'line', 'source-layer': 'road', filter: cls('trail'), minzoom: 11,
    paint: { 'line-color': '#b03a2e', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.8, 16, 2], 'line-dasharray': [2, 1.5] } });
  L({ id: 'road-track', type: 'line', 'source-layer': 'road', filter: ['all', cls('track'), ['!', res]],
    paint: { 'line-color': '#8a5a2b', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.8, 14, 2, 18, 4], 'line-dasharray': [3, 1.5] } });
  L({ id: 'road-case', type: 'line', 'source-layer': 'road', filter: ['all', cls('minor', 'service', 'tertiary', 'secondary', 'primary', 'trunk', 'motorway'), ['!', res]],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#8f8578', 'line-width': roadWM({ motorway: 3.4, trunk: 3.2, primary: 3, secondary: 2.6, tertiary: 2.2, service: 1.3 }, 1.8) } });
  L({ id: 'road-resource-case', type: 'line', 'source-layer': 'road', filter: res, layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#6b3a12', 'line-width': roadW(2.6) } });
  L({ id: 'road', type: 'line', 'source-layer': 'road', filter: ['all', cls('minor', 'service', 'tertiary', 'secondary', 'primary', 'trunk', 'motorway'), ['!', res]],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': ['match', ['get', 'class'], 'motorway', '#e8643c', 'trunk', '#f08a4b', 'primary', '#f6b25a', 'secondary', '#f7d36a', 'tertiary', '#fbe9a0', '#ffffff'],
      'line-width': roadWM({ motorway: 2.4, trunk: 2.2, primary: 2, secondary: 1.7, tertiary: 1.4, service: 0.7 }, 1.1),
    } });
  L({ id: 'road-resource', type: 'line', 'source-layer': 'road', filter: res, layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#d9822b', 'line-width': roadW(1.7) } });
  L({ id: 'road-private', type: 'line', 'source-layer': 'road', filter: ['==', ['get', 'access'], 'no'], minzoom: 12,
    paint: { 'line-color': '#c0392b', 'line-width': 1, 'line-dasharray': [1, 2], 'line-offset': 3 } });
  L({ id: 'rail', type: 'line', 'source-layer': 'rail', paint: { 'line-color': '#6e6e6e', 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.8, 14, 2], 'line-dasharray': [4, 2] } });
  // ---- labels
  const halo = { 'text-halo-color': 'rgba(255,255,255,.9)', 'text-halo-width': 1.4 };
  L({ id: 'waterway-label', type: 'symbol', 'source-layer': 'waterway', minzoom: 12,
    layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': F.i, 'text-size': 12 }, paint: { 'text-color': '#2f6b99', ...halo } });
  L({ id: 'road-label', type: 'symbol', 'source-layer': 'road', minzoom: 11,
    layout: { 'symbol-placement': 'line', 'text-field': ['coalesce', ['get', 'name'], ['get', 'ref']], 'text-font': F.m, 'text-size': ['interpolate', ['linear'], ['zoom'], 11, 10, 16, 13], 'symbol-spacing': 300 },
    paint: { 'text-color': ['case', res, '#7a3d0c', '#333'], ...halo } });
  L({ id: 'water-label', type: 'symbol', 'source-layer': 'water_label',
    layout: { 'text-field': ['get', 'name'], 'text-font': F.i, 'text-size': 12, 'text-max-width': 8 }, paint: { 'text-color': '#2f6b99', ...halo } });
  L({ id: 'park-label', type: 'symbol', 'source-layer': 'park_label',
    layout: { 'text-field': ['get', 'name'], 'text-font': F.i, 'text-size': 12, 'text-max-width': 9 }, paint: { 'text-color': '#2f6a25', ...halo } });
  L({ id: 'poi', type: 'circle', 'source-layer': 'poi', paint: { 'circle-radius': 4, 'circle-color': ['match', ['get', 'class'], 'fuel', '#c0392b', 'camp_site', '#2e7d32', '#6d4c41'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.5 } });
  L({ id: 'poi-label', type: 'symbol', 'source-layer': 'poi', minzoom: 13,
    layout: { 'text-field': ['coalesce', ['get', 'name'], ['match', ['get', 'class'], 'camp_site', 'Campsite', 'fuel', 'Fuel', 'shelter', 'Shelter', 'wilderness_hut', 'Cabin', 'alpine_hut', 'Hut', 'viewpoint', 'Viewpoint', 'hunting_stand', 'Stand', '']],
      'text-font': F.r, 'text-size': 11, 'text-offset': [0, 0.9], 'text-anchor': 'top', 'text-optional': true }, paint: { 'text-color': '#4e342e', ...halo } });
  L({ id: 'peak', type: 'symbol', 'source-layer': 'peak',
    layout: { 'text-field': ['format', ['match', ['get', 'class'], 'pass', '△ ', '▲ '], {}, ['get', 'name'], {}, ['case', ['>', ['get', 'ele'], 0], ['concat', '\n', ['to-string', ['get', 'ele']], ' m'], ''], { 'font-scale': 0.85 }],
      'text-font': F.r, 'text-size': 11, 'text-anchor': 'top' }, paint: { 'text-color': '#5b4636', ...halo } });
  L({ id: 'place-small', type: 'symbol', 'source-layer': 'place', filter: cls('hamlet', 'locality', 'isolated_dwelling'),
    layout: { 'text-field': ['get', 'name'], 'text-font': F.r, 'text-size': 11 }, paint: { 'text-color': '#444', ...halo } });
  L({ id: 'place-town', type: 'symbol', 'source-layer': 'place', filter: cls('village', 'town'),
    layout: { 'text-field': ['get', 'name'], 'text-font': F.m, 'text-size': ['match', ['get', 'class'], 'town', 14, 12] }, paint: { 'text-color': '#222', ...halo } });
  L({ id: 'place-city', type: 'symbol', 'source-layer': 'place', filter: cls('city'),
    layout: { 'text-field': ['get', 'name'], 'text-font': F.m, 'text-size': 16 }, paint: { 'text-color': '#111', ...halo } });
  return style;
}
