/* Point-mass ballistic solver, copied from Adam's Armory (www/index.html). */
const DRAG_G1= [[0.0,0.2629],[0.05,0.2558],[0.1,0.2487],[0.15,0.2413],[0.2,0.2344],[0.25,0.2278],[0.3,0.2214],[0.35,0.2155],[0.4,0.2104],[0.45,0.2061],[0.5,0.2032],[0.55,0.202],[0.6,0.2034],[0.7,0.2165],[0.725,0.223],[0.75,0.2313],[0.775,0.2417],[0.8,0.2546],[0.825,0.2706],[0.85,0.2901],[0.875,0.3136],[0.9,0.3415],[0.925,0.3734],[0.95,0.4084],[0.975,0.4448],[1.0,0.4805],[1.025,0.5136],[1.05,0.5427],[1.075,0.5677],[1.1,0.5883],[1.125,0.6053],[1.15,0.6191],[1.2,0.6393],[1.25,0.6518],[1.3,0.6589],[1.35,0.6621],[1.4,0.6625],[1.45,0.6607],[1.5,0.6573],[1.55,0.6528],[1.6,0.6474],[1.65,0.6413],[1.7,0.6347],[1.75,0.628],[1.8,0.621],[1.85,0.6141],[1.9,0.6072],[1.95,0.6003],[2.0,0.5934],[2.05,0.5867],[2.1,0.5804],[2.15,0.5743],[2.2,0.5685],[2.25,0.563],[2.3,0.5577],[2.35,0.5527],[2.4,0.5481],[2.45,0.5438],[2.5,0.5397],[2.6,0.5325],[2.7,0.5264],[2.8,0.5211],[2.9,0.5168],[3.0,0.5133],[3.1,0.5105],[3.2,0.5084],[3.3,0.5067],[3.4,0.5054],[3.5,0.504],[3.6,0.503],[3.7,0.5022],[3.8,0.5016],[3.9,0.501],[4.0,0.5006],[4.2,0.4998],[4.4,0.4995],[4.6,0.4992],[4.8,0.499],[5.0,0.4988]] ;
const DRAG_G7= [[0.0,0.1198],[0.05,0.1197],[0.1,0.1196],[0.15,0.1194],[0.2,0.1193],[0.25,0.1194],[0.3,0.1194],[0.35,0.1194],[0.4,0.1193],[0.45,0.1193],[0.5,0.1194],[0.55,0.1193],[0.6,0.1194],[0.65,0.1197],[0.7,0.1202],[0.725,0.1207],[0.75,0.1215],[0.775,0.1226],[0.8,0.1242],[0.825,0.1266],[0.85,0.1306],[0.875,0.1368],[0.9,0.1464],[0.925,0.166],[0.95,0.2054],[0.975,0.2993],[1.0,0.3803],[1.025,0.4015],[1.05,0.4043],[1.075,0.4034],[1.1,0.4014],[1.125,0.3987],[1.15,0.3955],[1.2,0.3884],[1.25,0.381],[1.3,0.3732],[1.35,0.3657],[1.4,0.358],[1.5,0.344],[1.55,0.3376],[1.6,0.3315],[1.65,0.326],[1.7,0.3209],[1.75,0.316],[1.8,0.3117],[1.85,0.3078],[1.9,0.3042],[1.95,0.301],[2.0,0.298],[2.05,0.2951],[2.1,0.2922],[2.15,0.2892],[2.2,0.2864],[2.25,0.2835],[2.3,0.2807],[2.35,0.2779],[2.4,0.2752],[2.45,0.2725],[2.5,0.2697],[2.55,0.267],[2.6,0.2643],[2.65,0.2615],[2.7,0.2588],[2.75,0.2561],[2.8,0.2533],[2.85,0.2506],[2.9,0.2479],[2.95,0.2451],[3.0,0.2424],[3.1,0.2368],[3.2,0.2313],[3.3,0.2258],[3.4,0.2205],[3.5,0.2154],[3.6,0.2106],[3.7,0.206],[3.8,0.2017],[3.9,0.1975],[4.0,0.1935],[4.2,0.1861],[4.4,0.1793],[4.6,0.173],[4.8,0.1672],[5.0,0.1618]] ;
const DRAG_RA4= [[0.0,0.2283],[0.05,0.2283],[0.1,0.2282],[0.15,0.2281],[0.2,0.2281],[0.25,0.2281],[0.3,0.2281],[0.35,0.2281],[0.4,0.2281],[0.45,0.2281],[0.5,0.2281],[0.55,0.2281],[0.6,0.2281],[0.65,0.2281],[0.7,0.2288],[0.725,0.2296],[0.75,0.2307],[0.775,0.232],[0.8,0.2334],[0.825,0.2359],[0.85,0.2389],[0.875,0.248],[0.9,0.2604],[0.925,0.2819],[0.95,0.3111],[0.975,0.3496],[1.0,0.3975],[1.025,0.453],[1.05,0.501],[1.075,0.5476],[1.1,0.5719],[1.125,0.5895],[1.15,0.5943],[1.175,0.5933],[1.2,0.5881],[1.225,0.581],[1.25,0.5736],[1.275,0.569],[1.3,0.5651],[1.325,0.5629],[1.35,0.5609],[1.375,0.5591],[1.4,0.5575],[1.425,0.5558],[1.45,0.5543],[1.475,0.5527],[1.5,0.5513],[1.525,0.5499],[1.55,0.5485],[1.575,0.5472],[1.6,0.546],[1.625,0.5449],[1.65,0.5438],[1.675,0.5428],[1.7,0.5419],[1.725,0.541],[1.75,0.5401],[1.775,0.5393],[1.8,0.5385],[1.825,0.5377],[1.85,0.5369],[1.875,0.5361],[1.9,0.5354],[1.925,0.5346],[1.95,0.5338],[2.0,0.5323],[2.1,0.5294],[2.2,0.5267],[2.3,0.524],[2.4,0.5216],[2.5,0.5193],[2.6,0.517],[2.65,0.516],[2.7,0.5149],[2.8,0.5129],[2.9,0.5109],[3.0,0.5091],[3.1,0.5074],[3.2,0.5058],[3.3,0.5043],[3.4,0.5029],[3.5,0.5017],[3.6,0.5006],[3.7,0.4995],[3.8,0.4986],[3.9,0.4977],[4.0,0.4969]] ;

/* Adam's Armory – point-mass ballistic solver
 * 3-DOF point mass, RK4 integration, standard drag tables (G1/G7/RA4),
 * ICAO atmosphere with humidity, crosswind, inclined shots.
 * Internal units: feet, seconds, fps, grains.
 */
const Ballistics = (() => {
  const TABLES = { G1: DRAG_G1, G7: DRAG_G7, RA4: DRAG_RA4 };
  const G = 32.17405;           // ft/s^2
  const RHO0 = 0.076474;        // lb/ft^3 standard density (59F, 29.92inHg)
  const K = 2.08551e-4;         // pi/(8*144) * RHO0 -> decel = K*dens*Cd*v^2/BC
  const MOA_RAD = Math.PI / (180 * 60);

  // Monotone cubic (PCHIP) interpolation for Cd(Mach)
  const pchipCache = {};
  function buildPchip(tbl) {
    const n = tbl.length, x = tbl.map(r => r[0]), y = tbl.map(r => r[1]);
    const h = [], d = [], m = new Array(n);
    for (let i = 0; i < n - 1; i++) { h[i] = x[i + 1] - x[i]; d[i] = (y[i + 1] - y[i]) / h[i]; }
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) m[i] = 0;
      else { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
    }
    return { x, y, h, m, n };
  }
  function cd(model, mach) {
    const p = pchipCache[model] || (pchipCache[model] = buildPchip(TABLES[model]));
    const { x, y, h, m, n } = p;
    if (mach <= x[0]) return y[0];
    if (mach >= x[n - 1]) return y[n - 1];
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (x[mid] > mach) hi = mid; else lo = mid; }
    const t = (mach - x[lo]) / h[lo], t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y[lo] + (t3 - 2 * t2 + t) * h[lo] * m[lo] + (-2 * t3 + 3 * t2) * y[hi] + (t3 - t2) * h[lo] * m[hi];
  }

  /* Atmosphere. tempF, pressureInHg (station pressure), humidity 0..100.
   * If altitudeFt given and usePressure false, pressure from ICAO standard lapse. */
  function atmosphere({ tempF = 59, pressureInHg = 29.92, humidity = 0, altitudeFt = 0, stationPressure = true } = {}) {
    let P = pressureInHg;
    if (!stationPressure) P = 29.92 * Math.pow(1 - 6.8756e-6 * altitudeFt, 5.2559); // std pressure at altitude
    const tC = (tempF - 32) * 5 / 9, tK = tC + 273.15;
    const Pmb = P * 33.8639;
    // vapour pressure (Buck)
    const es = 6.1121 * Math.exp((18.678 - tC / 234.5) * (tC / (257.14 + tC)));
    const pv = (humidity / 100) * es;
    // density of moist air: (Pd/(Rd*T) + Pv/(Rv*T)), relative to standard (1013.25mb, 288.15K, dry)
    const rho = ((Pmb - pv) * 100 / (287.058 * tK) + pv * 100 / (461.495 * tK)); // kg/m^3
    const rho0 = 1.2250;
    const sound = 49.0223 * Math.sqrt(tK * 1.8); // fps, Rankine
    return { densityRatio: rho / rho0, sound, pressureInHg: P, tempF };
  }

  /* Integrate a trajectory.
   * opts: mv(fps), bc, model, sightHeightIn, boreAngleRad, lookAngleRad,
   *       atmo, windFps (crosswind, + = from left pushes right), maxRangeFt, stepFt
   * Returns rows sampled at each requested range (slant range along LOS, ft). */
  function integrate(o, ranges) {
    const { mv, bc, model, atmo } = o;
    const sh = o.sightHeightIn / 12;
    const look = o.lookAngleRad || 0;
    const ang = o.boreAngleRad + look;
    const cosL = Math.cos(look), sinL = Math.sin(look);
    // start: muzzle is sightHeight below LOS, perpendicular to LOS
    let x = sh * sinL, y = -sh * cosL, z = 0;
    let vx = mv * Math.cos(ang), vy = mv * Math.sin(ang), vz = 0;
    const wind = o.windFps || 0;
    const kBase = K / bc;
    const T0 = (atmo.tempF - 32) * 5 / 9 + 273.15; // K at shooter
    let kdens = kBase * atmo.densityRatio, sound = atmo.sound;
    const updateAir = (h) => { // lapse-rate model: density & speed of sound vary with bullet height
      const T = T0 - 0.0019812 * h, r = T / T0;
      kdens = kBase * atmo.densityRatio * Math.pow(r, 4.2559);
      sound = atmo.sound * Math.sqrt(r);
    };
    const out = [];
    let ri = 0, t = 0;
    const maxR = ranges[ranges.length - 1];
    const acc = (vx, vy, vz) => {
      const rvx = vx, rvy = vy, rvz = vz - wind;
      const v = Math.sqrt(rvx * rvx + rvy * rvy + rvz * rvz);
      const f = kdens * cd(model, v / sound) * v;
      return [-f * rvx, -f * rvy - G, -f * rvz];
    };
    let prev = null;
    let guard = 0;
    while (ri < ranges.length && guard++ < 2e6) {
      const v = Math.hypot(vx, vy, vz);
      updateAir(y);
      const dt = Math.min(0.0025, 0.5 / v); // ~0.5 ft step or 2.5ms
      // RK4
      const a1 = acc(vx, vy, vz);
      const b = [vx + a1[0] * dt / 2, vy + a1[1] * dt / 2, vz + a1[2] * dt / 2];
      const a2 = acc(b[0], b[1], b[2]);
      const c = [vx + a2[0] * dt / 2, vy + a2[1] * dt / 2, vz + a2[2] * dt / 2];
      const a3 = acc(c[0], c[1], c[2]);
      const d = [vx + a3[0] * dt, vy + a3[1] * dt, vz + a3[2] * dt];
      const a4 = acc(d[0], d[1], d[2]);
      const nx = x + dt * (vx + 2 * b[0] + 2 * c[0] + d[0]) / 6;
      const ny = y + dt * (vy + 2 * b[1] + 2 * c[1] + d[1]) / 6;
      const nz = z + dt * (vz + 2 * b[2] + 2 * c[2] + d[2]) / 6;
      const nvx = vx + dt * (a1[0] + 2 * a2[0] + 2 * a3[0] + a4[0]) / 6;
      const nvy = vy + dt * (a1[1] + 2 * a2[1] + 2 * a3[1] + a4[1]) / 6;
      const nvz = vz + dt * (a1[2] + 2 * a2[2] + 2 * a3[2] + a4[2]) / 6;
      // project onto LOS frame
      const sOld = x * cosL + y * sinL, sNew = nx * cosL + ny * sinL;
      while (ri < ranges.length && sNew >= ranges[ri]) {
        const f = (ranges[ri] - sOld) / (sNew - sOld);
        const ix = x + (nx - x) * f, iy = y + (ny - y) * f, iz = z + (nz - z) * f;
        const ivx = vx + (nvx - vx) * f, ivy = vy + (nvy - vy) * f, ivz = vz + (nvz - vz) * f;
        const path = -ix * sinL + iy * cosL; // perpendicular to LOS, ft
        out.push({ rangeFt: ranges[ri], pathFt: path, windFt: iz, v: Math.hypot(ivx, ivy, ivz), t: t + dt * f });
        ri++;
      }
      x = nx; y = ny; z = nz; vx = nvx; vy = nvy; vz = nvz; t += dt;
      if (Math.hypot(vx, vy) < 50 || y < -20000) break;
    }
    return out;
  }

  // Find bore angle so path = 0 at zeroRangeFt (level, no wind)
  function zeroAngle(o, zeroRangeFt) {
    let a = Math.atan((o.sightHeightIn / 12) / zeroRangeFt) + 0.001;
    for (let i = 0; i < 30; i++) {
      const r = integrate({ ...o, boreAngleRad: a, lookAngleRad: 0, windFps: 0 }, [zeroRangeFt])[0];
      if (!r) { a += 0.005; continue; }
      const err = r.pathFt;
      if (Math.abs(err) < 1e-6) break;
      a -= err / zeroRangeFt; // small-angle Newton step
    }
    return a;
  }

  /* High-level solve.
   * load: {mv, bc, model, weightGr}
   * rifle: {sightHeightIn}
   * env: {tempF, pressureInHg, humidity, altitudeFt, stationPressure, windMph, windDirClock, lookAngleDeg}
   * zeroYd, distances: array, unit: 'yd'|'m'
   */
  function solve({ load, rifle, env = {}, zeroYd = 100, distances, unit = 'yd', zeroAtmo }) {
    const toFt = unit === 'm' ? 3.28084 : 3;
    const atmo = atmosphere(env);
    const za = zeroAtmo ? atmosphere(zeroAtmo) : atmo;
    const base = { mv: load.mv, bc: load.bc, model: load.model || 'G1', sightHeightIn: rifle.sightHeightIn };
    const bore = zeroAngle({ ...base, atmo: za }, zeroYd * 3);
    // crosswind component (clock: 3 o'clock = full value from right; 9 = from left)
    const clock = env.windDirClock == null ? 9 : env.windDirClock;
    const crossFps = (env.windMph || 0) * 1.46667 * Math.sin(clock / 12 * 2 * Math.PI) * -1; // from right(3) -> push left (negative)
    const ranges = distances.map(d => d * toFt);
    const rows = integrate({ ...base, atmo, boreAngleRad: bore, lookAngleRad: (env.lookAngleDeg || 0) * Math.PI / 180, windFps: crossFps }, ranges);
    return rows.map((r, i) => {
      const dropIn = r.pathFt * 12;
      const windIn = r.windFt * 12;
      const moa = -Math.atan2(r.pathFt, r.rangeFt) / MOA_RAD; // + = dial UP
      const windMoa = -Math.atan2(r.windFt, r.rangeFt) / MOA_RAD; // + = dial RIGHT
      return {
        distance: distances[i], dropIn, dropCm: dropIn * 2.54, moa, mil: moa * MOA_RAD * 1000,
        windIn, windMoa, windMil: windMoa * MOA_RAD * 1000,
        velocity: r.v, energy: (load.weightGr || 0) * r.v * r.v / 450436, time: r.t,
        mach: r.v / atmo.sound,
      };
    }).concat(Array(Math.max(0, distances.length - rows.length)).fill(null).map((_, k) => ({ distance: distances[rows.length + k], invalid: true })));
  }

  /* Truing: find muzzle velocity scale so solver matches user's observed MOA dope.
   * observations: [{distance, moa}] (moa = actual dial up that hit). Returns best mv. */
  function trueVelocity(args, observations, param = 'mv') {
    const obs = observations.filter(o => isFinite(o.distance) && isFinite(o.moa) && o.distance > args.zeroYd * (args.unit === 'm' ? 0.9144 : 1) * 1.2);
    if (!obs.length) return null;
    const cost = v => {
      const load = { ...args.load, [param]: v };
      const res = solve({ ...args, load, distances: obs.map(o => o.distance).sort((a, b) => a - b) });
      const sorted = [...obs].sort((a, b) => a.distance - b.distance);
      return res.reduce((s, r, i) => s + (r.invalid ? 1e6 : Math.pow(r.moa - sorted[i].moa, 2)), 0);
    };
    let lo = args.load[param] * (param === 'mv' ? 0.7 : 0.4), hi = args.load[param] * (param === 'mv' ? 1.3 : 2.0);
    // golden-section search
    const gr = (Math.sqrt(5) - 1) / 2;
    let c = hi - gr * (hi - lo), d = lo + gr * (hi - lo), fc = cost(c), fd = cost(d);
    for (let i = 0; i < 50; i++) {
      if (fc < fd) { hi = d; d = c; fd = fc; c = hi - gr * (hi - lo); fc = cost(c); }
      else { lo = c; c = d; fc = fd; d = lo + gr * (hi - lo); fd = cost(d); }
    }
    const best = (lo + hi) / 2;
    return { value: best, rms: Math.sqrt(cost(best) / obs.length) };
  }

  return { solve, atmosphere, trueVelocity, cd };
})();

window.Ballistics = Ballistics;
