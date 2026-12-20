/* CrossHair – ballistic calculator + offline backroads map for BC and Alberta. */
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const MAP_URL = 'https://github.com/adamhoward1226-sketch/Adams-Armory/releases/download/crosshair-maps/bcab.pmtiles';
const MAP_SIZE_HINT = 'about 1 GB';
const Cap = window.Capacitor;
const isNative = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
/* Talk to native plugins through the bridge Capacitor injects into the WebView
 * (no bundler here, so @capacitor/core's registerPlugin is not available). */
function safePlugin(name) {
  if (!isNative || typeof Cap.nativePromise !== 'function') return null;
  return new Proxy({}, { get: (_, method) => method === 'then' ? undefined : (opts) => Cap.nativePromise(name, method, opts || {}) });
}
const MapPack = safePlugin('MapPack');
const NativeGeo = safePlugin('Geolocation');

/* ------------------------------------------------------------ state */
const KEY = 'crosshair.v1';
const DEFAULTS = {
  tab: 'calc', cal: '308', barrel: 20, load: {}, zero: 100, dist: 300,
  clickMoa: 0.25, sightCm: 3.8, tempC: 10, altM: 600, windKmh: 0, windClock: 3, angle: 0,
  waypoints: [], track: [], recording: false, follow: true, wifiOnly: true,
  view: { center: [-120.5, 52.5], zoom: 5 },
};
let S = (() => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEFAULTS }; } })();
let saveT;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => localStorage.setItem(KEY, JSON.stringify(S)), 150); };

function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add('hidden'), ms);
}
function modal(html) { $('#modalCard').innerHTML = html; $('#modal').classList.remove('hidden'); }
function closeModal() { $('#modal').classList.add('hidden'); }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });

/* ------------------------------------------------------------ tabs */
function showTab(tab) {
  S.tab = tab; save();
  $$('#bottom .navbtn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  $('#pageCalc').classList.toggle('hidden', tab !== 'calc');
  $('#pageMap').classList.toggle('hidden', tab !== 'map');
  document.body.classList.toggle('map-mode', tab === 'map');
  try { if (tab === 'map') MapView.show(); else MapView.hide(); } catch (e) { window.__showErr && window.__showErr('Map: ' + (e.message || e)); }
  if (tab === 'calc') renderCalc();
}
$$('#bottom .navbtn').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));

/* ============================================================ BALLISTICS */
const cal = () => CALIBERS.find(c => c.id === S.cal) || CALIBERS[0];
const load = () => { const c = cal(); return c.loads.find(l => l.id === S.load[c.id]) || c.loads[Math.min(1, c.loads.length - 1)]; };
const barrelMv = (c, l, barrel) => Math.round(l.mv - (l.testIn - barrel) * c.fpsPerIn);
const clampDist = d => Math.max(50, Math.min(1000, Math.round(d / 5) * 5));
const fmtMoa = m => (Math.abs(m) < 0.005 ? 0 : Math.abs(m)).toFixed(2);
const clickLabel = c => ({ 0.125: '⅛', 0.25: '¼', 0.5: '½', 1: '1' }[c] || c) + ' MOA';

function solveFor(distances) {
  const c = cal(), l = load();
  const mv = barrelMv(c, l, S.barrel);
  const env = {
    tempF: S.tempC * 9 / 5 + 32, altitudeFt: S.altM * 3.28084, stationPressure: false, humidity: 50,
    windMph: S.windKmh / 1.609344, windDirClock: S.windClock, lookAngleDeg: S.angle,
  };
  const zeroEnv = { ...env, windMph: 0, lookAngleDeg: 0 };
  const rows = Ballistics.solve({
    load: { mv, bc: l.bc, model: l.model || 'G1', weightGr: l.gr },
    rifle: { sightHeightIn: S.sightCm / 2.54 }, env, zeroAtmo: zeroEnv,
    zeroYd: S.zero / 0.9144, distances, unit: 'm',
  });
  return { rows, mv, sound: Ballistics.atmosphere(env).sound };
}

function dialText(moa) {
  const half = S.clickMoa / 2;
  if (Math.abs(moa) < half) return { dir: 'none', label: 'NO ADJUSTMENT' };
  return moa > 0 ? { dir: 'up', label: 'DIAL UP' } : { dir: 'down', label: 'DIAL DOWN' };
}

function renderPicker() {
  $('#calPills').innerHTML = CALIBERS.map(c => `<button class="pill ${c.id === S.cal ? 'active' : ''}" data-cal="${c.id}">${esc(c.name)}</button>`).join('');
  $('#barrelSeg').innerHTML = BARRELS.map(b => `<button class="${b === S.barrel ? 'active' : ''}" data-barrel="${b}">${b}"</button>`).join('');
  $('#zeroSeg').innerHTML = ZEROS.map(z => `<button class="${z === S.zero ? 'active' : ''}" data-zero="${z}">${z} m</button>`).join('');
  const c = cal(), l = load();
  $('#loadPills').innerHTML = c.loads.map(x => `<button class="pill ${x.id === l.id ? 'active' : ''}" data-load="${x.id}">${esc(x.name)}</button>`).join('');
  const mv = barrelMv(c, l, S.barrel);
  const mvNote = c.fpsPerIn && l.testIn !== S.barrel ? `factory ${l.mv} fps from ${l.testIn}" → <b>${mv} fps</b> from your ${S.barrel}"` : `<b>${mv} fps</b>`;
  $('#loadInfo').innerHTML = `${mvNote} (${Math.round(mv * 0.3048)} m/s) · ${l.model || 'G1'} BC ${l.bc.toFixed(3)}<br>${esc(l.src)}`;
}

function renderResult() {
  const c = cal(), l = load();
  const { rows, sound } = solveFor([S.dist]);
  const r = rows[0];
  const el = $('#result');
  if (!r || r.invalid) { el.className = 'card result'; el.innerHTML = `<div class="dir">OUT OF RANGE</div><p class="muted">This load does not reach ${S.dist} m.</p>`; return; }
  const d = dialText(r.moa);
  const clicks = Math.round(Math.abs(r.moa) / S.clickMoa);
  const ftlb = r.energy, joule = ftlb * 1.35582;
  const notes = [];
  if (S.windKmh > 0 && Math.abs(r.windMoa) >= S.clickMoa / 2) {
    const wd = r.windMoa > 0 ? 'RIGHT' : 'LEFT';
    notes.push(`<div class="note">Wind: dial or hold <b>${fmtMoa(r.windMoa)} MOA ${wd}</b> (${Math.round(Math.abs(r.windMoa) / S.clickMoa)} clicks) – drift ${Math.abs(r.windIn * 2.54).toFixed(0)} cm.</div>`);
  }
  const muzzleSuper = barrelMv(c, l, S.barrel) > sound * 1.05;
  if (muzzleSuper && r.velocity < sound * 1.1) notes.push(`<div class="note bad">The bullet is going transonic or subsonic here (${Math.round(r.velocity)} fps). Accuracy past this point is unpredictable.</div>`);
  if (c.game === 'small') {
    if (S.dist > 150) notes.push(`<div class="note warn">.22 LR is a small-game round out to about 100–150 m. Past that, wind drift and the steep drop make hits unreliable.</div>`);
  } else if (c.game === 'varmint') {
    notes.push(`<div class="note ${ftlb >= 400 ? 'good' : 'warn'}">${ftlb >= 400 ? 'Enough energy for coyotes and varmints at this range.' : 'Getting light even for coyotes at this range.'} Check the BC/Alberta regulations before using .223 on big game.</div>`);
  } else {
    const deer = ftlb >= 1000, elk = ftlb >= 1500;
    notes.push(`<div class="note ${elk ? 'good' : deer ? 'warn' : 'bad'}">Energy guide: ${elk ? 'enough for elk and moose (≥1500 ft·lb)' : deer ? 'enough for deer (≥1000 ft·lb), light for elk and moose' : 'below 1000 ft·lb, too light for an ethical shot on deer-sized game'}.</div>`);
  }
  el.className = `card result ${d.dir}`;
  el.innerHTML = `
    <div class="dir">${d.label}</div>
    ${d.dir === 'none' ? `<div class="big">0<small> MOA</small></div><div class="clicks">On zero – hold dead on</div>`
      : `<div class="big">${fmtMoa(r.moa)}<small> MOA</small></div><div class="clicks">${clicks} click${clicks === 1 ? '' : 's'} ${d.dir} at ${clickLabel(S.clickMoa)} per click</div>`}
    <div class="small muted" style="margin-top:6px">${S.dist} m with a ${S.zero} m zero</div>
    <div class="stats">
      <div><b>${(-r.dropCm).toFixed(r.dropCm > -10 && r.dropCm < 10 ? 1 : 0)}</b><span>${r.dropCm <= 0 ? 'cm low' : 'cm high'}</span></div>
      <div><b>${Math.round(r.velocity * 0.3048)}</b><span>m/s</span></div>
      <div><b>${Math.round(ftlb)}</b><span>ft·lb (${Math.round(joule)} J)</span></div>
      <div><b>${r.time.toFixed(2)}</b><span>sec flight</span></div>
    </div>
    ${notes.join('')}`;
}

function renderRangeCard() {
  const ds = []; for (let d = 50; d <= 1000; d += 50) ds.push(d);
  const { rows } = solveFor(ds);
  $('#rcSub').textContent = `${cal().name} ${load().name}, ${S.barrel}", ${S.zero} m zero`;
  $('#rangeCard').innerHTML = `<thead><tr><th>m</th><th>Dial</th><th>Clicks</th><th>Drop cm</th><th>m/s</th><th>ft·lb</th></tr></thead><tbody>` +
    rows.map(r => {
      if (!r || r.invalid) return `<tr><td>${r ? r.distance : ''}</td><td colspan="5" class="muted">out of range</td></tr>`;
      const d = dialText(r.moa), cls = d.dir === 'up' ? 'up-t' : d.dir === 'down' ? 'down-t' : '';
      const dial = d.dir === 'none' ? '0' : `${d.dir === 'up' ? '▲' : '▼'} ${fmtMoa(r.moa)}`;
      return `<tr data-d="${r.distance}" class="${r.distance === S.dist ? 'sel' : ''} ${r.distance === S.zero ? 'zero' : ''}"><td>${r.distance}</td><td class="${cls}">${dial}</td><td class="${cls}">${d.dir === 'none' ? 0 : Math.round(Math.abs(r.moa) / S.clickMoa)}</td><td>${Math.round(-r.dropCm) || 0}</td><td>${Math.round(r.velocity * 0.3048)}</td><td>${Math.round(r.energy)}</td></tr>`;
    }).join('') + '</tbody>';
}

function renderDist() {
  $('#distInput').value = S.dist;
  $('#distSlider').value = S.dist;
}
function renderCalc() { renderPicker(); renderDist(); renderResult(); renderRangeCard(); }
function setDist(d) { S.dist = clampDist(d); save(); renderDist(); renderResult(); $$('#rangeCard tr[data-d]').forEach(tr => tr.classList.toggle('sel', +tr.dataset.d === S.dist)); }

document.addEventListener('click', e => {
  const t = e.target.closest('[data-cal],[data-barrel],[data-zero],[data-load],[data-step],#rangeCard tr[data-d]');
  if (!t) return;
  if (t.dataset.cal) { S.cal = t.dataset.cal; }
  else if (t.dataset.barrel) { S.barrel = +t.dataset.barrel; }
  else if (t.dataset.zero) { S.zero = +t.dataset.zero; }
  else if (t.dataset.load) { S.load = { ...S.load, [S.cal]: t.dataset.load }; }
  else if (t.dataset.step) { setDist(S.dist + +t.dataset.step); return; }
  else if (t.dataset.d) { setDist(+t.dataset.d); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  save(); renderCalc();
});
$('#distSlider').addEventListener('input', e => { S.dist = +e.target.value; $('#distInput').value = S.dist; save(); renderResult(); });
$('#distSlider').addEventListener('change', () => setDist(S.dist));
$('#distInput').addEventListener('change', e => setDist(+e.target.value || S.dist));

// setup fields
const FIELDS = [['#setClick', 'clickMoa'], ['#setSight', 'sightCm'], ['#setTemp', 'tempC'], ['#setAlt', 'altM'], ['#setWind', 'windKmh'], ['#setWindDir', 'windClock'], ['#setAngle', 'angle']];
FIELDS.forEach(([sel, key]) => {
  const el = $(sel); el.value = S[key];
  el.addEventListener('change', () => {
    const v = parseFloat(el.value);
    if (!isFinite(v)) { el.value = S[key]; return; }
    S[key] = key === 'sightCm' ? Math.max(1, Math.min(15, v)) : key === 'angle' ? Math.max(-60, Math.min(60, v)) : key === 'windKmh' ? Math.max(0, v) : v;
    el.value = S[key]; save(); renderResult(); renderRangeCard();
  });
});
$('#useGpsAlt').addEventListener('click', () => {
  const alt = GPS.last && GPS.last.altitude;
  if (alt == null) { toast('No GPS elevation yet – open the Map tab outdoors first'); GPS.start(); return; }
  S.altM = Math.round(alt); $('#setAlt').value = S.altM; save(); renderResult(); renderRangeCard();
  toast(`Elevation set to ${S.altM} m`);
});

/* ============================================================ GPS */
const GPS = {
  last: null, watchId: null, listeners: [], started: false,
  on(fn) { this.listeners.push(fn); },
  emit(p) { this.last = p; this.listeners.forEach(f => f(p)); },
  error(msg) { this.listeners.forEach(f => f(null, msg)); },
  async start() {
    if (this.started) return; this.started = true;
    const handle = (pos, err) => {
      if (err || !pos) { this.error(err && (err.message || err) || 'No position'); return; }
      const c = pos.coords;
      this.emit({ lon: c.longitude, lat: c.latitude, accuracy: c.accuracy, altitude: c.altitude, heading: c.heading, speed: c.speed, t: pos.timestamp || Date.now() });
    };
    try {
      if (NativeGeo) {
        let p = await NativeGeo.checkPermissions().catch(() => ({ location: 'prompt' }));
        if (p.location !== 'granted') p = await NativeGeo.requestPermissions({ permissions: ['location'] });
        if (p.location !== 'granted') { this.started = false; this.error('Location permission was denied. Allow it in Android Settings › Apps › CrossHair › Permissions.'); return; }
        this.watchId = Cap.nativeCallback('Geolocation', 'watchPosition', { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 }, handle);
      } else if (navigator.geolocation) {
        this.watchId = navigator.geolocation.watchPosition(p => handle(p), e => handle(null, e), { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
      } else this.error('GPS not available');
    } catch (e) { this.started = false; this.error(e.message || String(e)); }
  },
};

/* ============================================================ MAP */
const b64ToBuf = b64 => {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(b64).buffer;
  const s = atob(b64), u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return u.buffer;
};
class NativeSource {
  getKey() { return 'bcab'; }
  async getBytes(offset, length) { const r = await MapPack.read({ offset, length }); return { data: b64ToBuf(r.data) }; }
}

const MAP_FAILED = { show() { toast('Map could not start: ' + MAP_FAILED.err); }, hide() {}, checkDownload() {}, err: '' };
const MapView = (() => { try { return makeMapView(); } catch (e) { MAP_FAILED.err = e.message || String(e); window.__showErr && window.__showErr('Map: ' + MAP_FAILED.err); return MAP_FAILED; } })();
function makeMapView() {
  let map = null, ready = false, packOk = false, me = null, target = null, firstFix = true, pollT = null;
  const protocol = new pmtiles.Protocol();
  maplibregl.addProtocol('pmtiles', protocol.tile);

  async function packInfo() {
    if (MapPack) return MapPack.info();
    try { const r = await fetch('bcab.pmtiles', { method: 'HEAD' }); return { exists: r.ok, size: +r.headers.get('content-length') || 0 }; } catch { return { exists: false, size: 0 }; }
  }

  async function init() {
    const info = await packInfo();
    packOk = !!info.exists;
    let url = null;
    if (packOk) {
      const src = MapPack ? new NativeSource() : new pmtiles.FetchSource(new URL('bcab.pmtiles', location.href).href);
      const p = new pmtiles.PMTiles(src);
      protocol.add(p);
      url = 'pmtiles://' + src.getKey();
    }
    $('#mapEmpty').classList.toggle('hidden', packOk);
    map = new maplibregl.Map({
      container: 'map', style: crosshairStyle(url), center: S.view.center, zoom: S.view.zoom,
      maxZoom: 18, minZoom: 3, attributionControl: { compact: true }, pitchWithRotate: false, dragRotate: true,
    });
    map.addControl(new maplibregl.NavigationControl({ showZoom: false, visualizePitch: false }), 'top-right');
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric', maxWidth: 120 }), 'bottom-left');
    map.on('load', () => { ready = true; addOverlays(); });
    map.on('moveend', () => { const c = map.getCenter(); S.view = { center: [c.lng, c.lat], zoom: map.getZoom() }; save(); });
    map.on('dragstart', () => setFollow(false));
    map.on('click', e => setTarget([e.lngLat.lng, e.lngLat.lat]));
    map.on('error', e => console.warn('map', e && e.error));
  }

  function emptyFC() { return { type: 'FeatureCollection', features: [] }; }
  function addOverlays() {
    map.addSource('track', { type: 'geojson', data: trackFC() });
    map.addLayer({ id: 'track', type: 'line', source: 'track', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#d63384', 'line-width': 3.5, 'line-opacity': 0.85 } });
    map.addSource('wps', { type: 'geojson', data: wpFC() });
    map.addLayer({ id: 'wps', type: 'circle', source: 'wps', paint: { 'circle-radius': 7, 'circle-color': '#1565c0', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
    map.addLayer({ id: 'wps-label', type: 'symbol', source: 'wps', layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Medium'], 'text-size': 12, 'text-offset': [0, 1.1], 'text-anchor': 'top' }, paint: { 'text-color': '#0d47a1', 'text-halo-color': '#fff', 'text-halo-width': 1.5 } });
    map.addSource('line', { type: 'geojson', data: emptyFC() });
    map.addLayer({ id: 'line', type: 'line', source: 'line', paint: { 'line-color': '#111', 'line-width': 2, 'line-dasharray': [2, 2] } });
    map.addSource('target', { type: 'geojson', data: emptyFC() });
    map.addLayer({ id: 'target', type: 'circle', source: 'target', paint: { 'circle-radius': 9, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': '#e53935', 'circle-stroke-width': 3 } });
    map.addLayer({ id: 'target-dot', type: 'circle', source: 'target', paint: { 'circle-radius': 2.5, 'circle-color': '#e53935' } });
    map.addSource('acc', { type: 'geojson', data: emptyFC() });
    map.addLayer({ id: 'acc', type: 'fill', source: 'acc', paint: { 'fill-color': '#1e88e5', 'fill-opacity': 0.15 } });
    map.addSource('me', { type: 'geojson', data: emptyFC() });
    map.addLayer({ id: 'me-halo', type: 'circle', source: 'me', paint: { 'circle-radius': 11, 'circle-color': '#fff' } });
    map.addLayer({ id: 'me', type: 'circle', source: 'me', paint: { 'circle-radius': 7.5, 'circle-color': '#1e88e5' } });
    map.addLayer({ id: 'me-head', type: 'symbol', source: 'me', filter: ['has', 'heading'], layout: { 'text-field': '▲', 'text-font': ['Noto Sans Regular'], 'text-size': 13, 'text-rotate': ['get', 'heading'], 'text-rotation-alignment': 'map', 'text-offset': [0, -1.25], 'text-allow-overlap': true, 'text-ignore-placement': true }, paint: { 'text-color': '#1e88e5', 'text-halo-color': '#fff', 'text-halo-width': 1 } });
    if (me) updateMe(me);
    if (target) setTarget(target, true);
  }

  const trackFC = () => ({ type: 'FeatureCollection', features: S.track.length > 1 ? [{ type: 'Feature', geometry: { type: 'LineString', coordinates: S.track }, properties: {} }] : [] });
  const wpFC = () => ({ type: 'FeatureCollection', features: S.waypoints.map(w => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [w.lon, w.lat] }, properties: { name: w.name } })) });
  const setData = (id, data) => { if (ready && map.getSource(id)) map.getSource(id).setData(data); };

  function setFollow(on) { S.follow = on; save(); $('#btnLocate').classList.toggle('on', on); if (on && me && map) map.easeTo({ center: [me.lon, me.lat], zoom: Math.max(map.getZoom(), 14) }); }

  function updateMe(p) {
    me = p;
    const ll = [p.lon, p.lat];
    const props = p.heading != null && isFinite(p.heading) && (p.speed || 0) > 0.7 ? { heading: p.heading } : {};
    setData('me', { type: 'Feature', geometry: { type: 'Point', coordinates: ll }, properties: props });
    setData('acc', Geo.circle(ll, Math.max(3, p.accuracy || 0)));
    $('#hudCoords').textContent = Geo.fmtUtm(p.lat, p.lon);
    $('#hudSub').textContent = `${Geo.fmtLatLon(p.lat, p.lon)} · ±${Math.round(p.accuracy || 0)} m${p.altitude != null ? ` · elev ${Math.round(p.altitude)} m` : ''}`;
    if (S.recording) {
      const last = S.track[S.track.length - 1];
      if (!last || Geo.distance(last, ll) >= Math.max(8, (p.accuracy || 0) * 0.8)) { S.track.push([+p.lon.toFixed(6), +p.lat.toFixed(6)]); save(); setData('track', trackFC()); }
    }
    if (map && (S.follow || firstFix)) {
      map.easeTo({ center: ll, zoom: firstFix ? Math.max(map.getZoom(), 14) : map.getZoom(), duration: firstFix ? 800 : 400 });
      firstFix = false;
    }
    if (target) updateTargetInfo();
  }

  function setTarget(ll, silent) {
    target = ll;
    setData('target', { type: 'Feature', geometry: { type: 'Point', coordinates: ll }, properties: {} });
    if (!silent) updateTargetInfo(true);
  }
  function clearTarget() { target = null; setData('target', emptyFC()); setData('line', emptyFC()); closeSheet(); }

  function updateTargetInfo(open) {
    const sheet = $('#sheet');
    if (!open && sheet.dataset.kind !== 'target') return;
    const [lon, lat] = target;
    let distRow = '<div class="small muted">Waiting for GPS to measure distance…</div>', d = null;
    if (me) {
      d = Geo.distance([me.lon, me.lat], target);
      const b = Geo.bearing([me.lon, me.lat], target);
      setData('line', { type: 'Feature', geometry: { type: 'LineString', coordinates: [[me.lon, me.lat], target] }, properties: {} });
      distRow = `<div class="kv"><span>Distance</span><b>${Geo.fmtDist(d)}</b><span>Bearing</span><b>${Math.round(b)}° ${Geo.compass(b)} (true)</b></div>`;
    }
    const canShoot = d != null && d >= 40 && d <= 1050;
    openSheet('target', `<button class="btn sm ghost x" data-act="close">✕</button>
      <h3>Selected point</h3>
      <div class="kv"><span>UTM</span><b>${Geo.fmtUtm(lat, lon)}</b><span>Lat/Lon</span><b>${Geo.fmtLatLon(lat, lon)}</b></div>
      ${distRow}
      <div class="row">
        ${canShoot ? `<button class="btn primary" data-act="shoot">Use ${clampDist(d)} m in calculator</button>` : ''}
        <button class="btn" data-act="savewp">Save waypoint</button>
        <button class="btn" data-act="cleartarget">Clear</button>
      </div>`, d);
  }

  function openSheet(kind, html, extra) { const s = $('#sheet'); s.dataset.kind = kind; s.innerHTML = html; s.classList.remove('hidden'); s._extra = extra; }
  function closeSheet() { const s = $('#sheet'); s.classList.add('hidden'); s.dataset.kind = ''; }

  function showWaypoints() {
    const list = S.waypoints.map((w, i) => {
      const d = me ? Geo.fmtDist(Geo.distance([me.lon, me.lat], [w.lon, w.lat])) : '';
      return `<div class="wp"><div class="grow"><b>${esc(w.name)}</b><div class="small muted">${Geo.fmtUtm(w.lat, w.lon)}${d ? ' · ' + d : ''}</div></div>
        <button class="btn sm" data-act="gowp" data-i="${i}">Show</button><button class="btn sm danger" data-act="delwp" data-i="${i}">✕</button></div>`;
    }).join('') || '<p class="muted small">No waypoints yet. Tap the map, then “Save waypoint”. Use “Mark here” to save where you are standing (truck, stand, kill site).</p>';
    openSheet('wps', `<button class="btn sm ghost x" data-act="close">✕</button><h3>Waypoints</h3>
      <div class="row"><button class="btn primary" data-act="markhere">Mark here</button></div>${list}`);
  }

  function showTrackMenu() {
    const len = S.track.reduce((s, p, i) => i ? s + Geo.distance(S.track[i - 1], p) : 0, 0);
    openSheet('track', `<button class="btn sm ghost x" data-act="close">✕</button><h3>Trail recording</h3>
      <p class="small muted">Records your path so you can follow it back to the truck. Keep CrossHair open on the Map tab while recording; the screen stays on.</p>
      <div class="kv"><span>Recorded</span><b>${Geo.fmtDist(len)} · ${S.track.length} points</b></div>
      <div class="row"><button class="btn ${S.recording ? 'danger' : 'primary'}" data-act="rec">${S.recording ? 'Stop recording' : 'Start recording'}</button>
      <button class="btn" data-act="cleartrack">Clear trail</button></div>`);
  }

  function setRecording(on) {
    S.recording = on; save();
    $('#btnTrack').classList.toggle('rec', on);
    if (MapPack) MapPack.keepAwake({ on: on || !$('#pageMap').classList.contains('hidden') }).catch(() => {});
    if (on && me) { S.track.push([me.lon, me.lat]); setData('track', trackFC()); }
  }

  /* -------- map pack download */
  async function showPack() {
    const info = await packInfo();
    let st = MapPack ? await MapPack.status().catch(() => ({ state: 'none' })) : { state: 'none' };
    const running = st.state === 'running' || st.state === 'paused';
    const gb = b => (b / 1e9).toFixed(2) + ' GB';
    modal(`<h2>Offline map pack</h2>
      <p class="muted small">BC + Alberta from OpenStreetMap: highways, logging and forest service roads, 4x4 tracks, trails, rivers, lakes, peaks, campsites, parks and protected areas. Roads named “FSR” or “Forest Service Road” show in orange; unnamed dirt tracks are dashed brown.</p>
      ${info.exists ? `<div class="note good">Installed (${gb(info.size)}). The map works with no signal.</div>` : `<div class="note warn">Not installed yet. Download is ${MAP_SIZE_HINT}.</div>`}
      <div id="dlBox" class="${running ? '' : 'hidden'}"><div class="bar"><i id="dlBar"></i></div><div class="small muted" id="dlText">Starting…</div></div>
      ${MapPack ? `<label class="chk"><input type="checkbox" id="wifiOnly" ${S.wifiOnly ? 'checked' : ''}> Download on Wi-Fi only</label>` : '<p class="small muted">Downloads work in the Android app.</p>'}
      ${info.free ? `<p class="small muted">Free space on phone: ${gb(info.free)}</p>` : ''}
      <div class="row" style="gap:8px;display:flex;flex-wrap:wrap">
        ${MapPack && !running ? `<button class="btn primary" id="dlGo">${info.exists ? 'Update map pack' : 'Download map pack'}</button>` : ''}
        ${running ? `<button class="btn danger" id="dlCancel">Cancel download</button>` : ''}
        ${info.exists && !running ? `<button class="btn danger" id="dlDel">Delete</button>` : ''}
        <button class="btn" id="dlClose">Close</button>
      </div>`);
    $('#dlClose').onclick = closeModal;
    if ($('#wifiOnly')) $('#wifiOnly').onchange = e => { S.wifiOnly = e.target.checked; save(); };
    if ($('#dlGo')) $('#dlGo').onclick = async () => {
      try {
        await MapPack.download({ url: MAP_URL, wifiOnly: S.wifiOnly });
        $('#dlBox').classList.remove('hidden'); $('#dlGo').remove(); pollDownload();
        toast('Download started – you can leave the app, Android keeps downloading');
      } catch (e) { toast('Could not start download: ' + (e.message || e)); }
    };
    if ($('#dlCancel')) $('#dlCancel').onclick = async () => { await MapPack.cancel(); closeModal(); toast('Download cancelled'); };
    if ($('#dlDel')) $('#dlDel').onclick = async () => {
      if (!confirm('Delete the offline map pack from this phone?')) return;
      await MapPack.remove(); closeModal(); location.reload();
    };
    if (running) pollDownload();
  }

  async function pollDownload() {
    clearTimeout(pollT);
    if (!MapPack) return;
    const st = await MapPack.status().catch(() => ({ state: 'none' }));
    const bar = $('#dlBar'), txt = $('#dlText');
    if (st.state === 'running' || st.state === 'paused') {
      const pct = st.total > 0 ? st.received / st.total * 100 : 0;
      if (bar) bar.style.width = pct.toFixed(1) + '%';
      if (txt) txt.textContent = st.state === 'paused'
        ? (S.wifiOnly ? 'Waiting for Wi-Fi…' : 'Paused – waiting for a connection…')
        : `${(st.received / 1e6).toFixed(0)} of ${st.total > 0 ? (st.total / 1e6).toFixed(0) : '?'} MB (${pct.toFixed(0)}%)`;
      $('#topStatus').textContent = `Map ${pct.toFixed(0)}%`;
      pollT = setTimeout(pollDownload, 1000);
    } else if (st.state === 'done') {
      $('#topStatus').textContent = '';
      closeModal(); toast('Map pack installed', 3500);
      setTimeout(() => location.reload(), 900);
    } else if (st.state === 'failed') {
      $('#topStatus').textContent = '';
      if (txt) txt.textContent = 'Download failed (code ' + st.reason + '). Check your connection and storage, then try again.';
      toast('Map download failed');
    }
  }

  /* -------- sheet actions */
  $('#sheet').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'close') { if ($('#sheet').dataset.kind === 'target') clearTarget(); else closeSheet(); }
    else if (act === 'cleartarget') clearTarget();
    else if (act === 'shoot') {
      const d = $('#sheet')._extra; setDist(d); toast(`Calculator set to ${clampDist(d)} m`); showTab('calc'); window.scrollTo(0, 0);
    } else if (act === 'savewp' || act === 'markhere') {
      const ll = act === 'markhere' ? (me ? [me.lon, me.lat] : null) : target;
      if (!ll) { toast('Waiting for GPS'); return; }
      const name = prompt('Waypoint name', act === 'markhere' ? 'Truck' : `WP ${S.waypoints.length + 1}`);
      if (name == null) return;
      S.waypoints.push({ name: name.trim() || `WP ${S.waypoints.length + 1}`, lon: ll[0], lat: ll[1], t: Date.now() }); save();
      setData('wps', wpFC()); toast('Waypoint saved');
      if (act === 'markhere') showWaypoints(); else clearTarget();
    } else if (act === 'gowp') {
      const w = S.waypoints[+b.dataset.i]; setFollow(false); map.flyTo({ center: [w.lon, w.lat], zoom: Math.max(map.getZoom(), 15) }); setTarget([w.lon, w.lat]);
    } else if (act === 'delwp') {
      const w = S.waypoints[+b.dataset.i];
      if (!confirm(`Delete waypoint “${w.name}”?`)) return;
      S.waypoints.splice(+b.dataset.i, 1); save(); setData('wps', wpFC()); showWaypoints();
    } else if (act === 'rec') { setRecording(!S.recording); showTrackMenu(); }
    else if (act === 'cleartrack') {
      if (S.track.length && !confirm('Clear the recorded trail?')) return;
      S.track = []; save(); setData('track', trackFC()); showTrackMenu();
    }
  });
  $('#btnLocate').addEventListener('click', () => { GPS.start(); if (!me) toast('Looking for GPS… go outside with a clear view of the sky'); setFollow(true); });
  $('#btnPins').addEventListener('click', showWaypoints);
  $('#btnTrack').addEventListener('click', showTrackMenu);
  $('#btnPack').addEventListener('click', showPack);
  $('#emptyGet').addEventListener('click', showPack);

  GPS.on((p, err) => {
    if (err) { $('#hudCoords').textContent = 'GPS: ' + err; return; }
    updateMe(p);
  });

  return {
    async show() {
      GPS.start();
      if (!map) await init(); else map.resize();
      $('#btnLocate').classList.toggle('on', S.follow);
      $('#btnTrack').classList.toggle('rec', S.recording);
      if (MapPack) MapPack.keepAwake({ on: true }).catch(() => {});
    },
    checkDownload() { if (MapPack) MapPack.status().then(st => { if (st.state !== 'none') pollDownload(); }).catch(() => {}); },
    hide() { if (MapPack) MapPack.keepAwake({ on: S.recording }).catch(() => {}); },
    get map() { return map; },
  };
}

/* ------------------------------------------------------------ boot */
document.addEventListener('focusin', e => { if (e.target.matches('input[type=number]')) setTimeout(() => e.target.select(), 0); });
try { renderCalc(); } catch (e) { window.__showErr && window.__showErr('Calculator: ' + (e.message || e)); }
try { showTab(S.tab === 'map' ? 'map' : 'calc'); } catch (e) { window.__showErr && window.__showErr('Start: ' + (e.message || e)); }
try { MapView.checkDownload(); } catch (e) { console.warn(e); }
