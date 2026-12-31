/* Tubeauté & More – 3D-Strähnen
   420 Strähnen, die sich beim Scrollen in neue Formen legen:
   Band um Tuba → Gesicht → Auge → Bein (Laser) → langes Haar → Silhouette → Herz → Uhr.
   Reines WebGL2, keine Bibliothek. Ohne WebGL bleibt die Seite vollständig nutzbar. */
(() => {
  'use strict';
  const cv = document.getElementById('straehnen');
  if (!cv) return;
  const gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) { cv.remove(); return; }

  const N = 420, S = 96, PI = Math.PI, TAU = PI * 2;
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const misch = (a, b, t) => a + (b - a) * t;
  const weich = (a, b, x) => { const t = klemm((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const glocke = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - (((y - cy) / sy) ** 2));

  // feste Zufallswerte pro Strähne
  const R = (() => {
    let s = 20260;
    const z = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    return Array.from({ length: N }, () => [z(), z(), z(), z(), z(), z()]);
  })();

  /* ---------- Formen ---------- */
  const leer = () => new Float32Array(N * S * 4);
  const setze = (d, i, j, x, y, z, w) => { const k = (i * S + j) * 4; d[k] = x; d[k + 1] = y; d[k + 2] = z; d[k + 3] = w; };

  function kurve(p, t) { // Catmull-Rom
    const n = p.length - 1, f = klemm(t) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i;
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)];
    return [0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u));
  }

  // Strähnenband entlang einer Linie
  function band(pfad, breite, dreh, streu, dicke) {
    const d = leer(), m = [], K = 900, sum = [0], pk = Array.from({ length: K + 1 }, (_, i) => pfad(i / K));
    for (let i = 1; i <= K; i++) {
      const p = pk[Math.max(0, i - 2)], q = pk[i - 1], e = pk[i], a = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], b = [e[0] - q[0], e[1] - q[1], e[2] - q[2]], la = Math.hypot(...a), lb = Math.hypot(...b);
      const bieg = la && lb ? Math.acos(klemm((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / la / lb, -1, 1)) * (i > 1 ? 1 : 0) : 0; sum.push(sum[i - 1] + lb * .45 + Math.min(bieg, .06) * .55);
    }
    const lage = v => { const z = v * sum[K]; let a = 0, b = K; while (b - a > 1) { const h = a + b >> 1; if (sum[h] < z) a = h; else b = h; } return (a + (z - sum[a]) / (sum[b] - sum[a] || 1)) / K; };
    for (let j = 0; j < S; j++) {
      const t = lage(j / (S - 1)), c = pfad(t), a = pfad(Math.max(0, t - .01)), b = pfad(Math.min(1, t + .01));
      let T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...T) || 1; T = T.map(v => v / l);
      let q = [T[1], -T[0], 0]; const ql = Math.hypot(...q) || 1; q = q.map(v => v / ql);
      const b2 = [T[1] * q[2] - T[2] * q[1], T[2] * q[0] - T[0] * q[2], T[0] * q[1] - T[1] * q[0]];
      m.push({ t, c, q, b2, br: breite(t), ph: dreh(t) });
    }
    for (let i = 0; i < N; i++) {
      const r = R[i], u = (i + .5) / N * 2 - 1, aus = r[4] > .93 ? 1.5 + r[5] * 1.1 : 1;
      for (let j = 0; j < S; j++) {
        const o = m[j], s = u * o.br * aus + Math.sin(o.t * (5 + r[1] * 5) + r[0] * TAU) * streu * (.4 + r[2]);
        const h = Math.cos(o.t * (4 + r[3] * 4) + r[2] * TAU) * streu * .7, c = Math.cos(o.ph), n = Math.sin(o.ph);
        const w = dicke * (.55 + r[1] * .8) * weich(0, .06, o.t) * weich(1, .9, o.t);
        setze(d, i, j,
          o.c[0] + o.q[0] * (s * c - h * n) + o.b2[0] * (s * n + h * c),
          o.c[1] + o.q[1] * (s * c - h * n) + o.b2[1] * (s * n + h * c),
          o.c[2] + o.q[2] * (s * c - h * n) + o.b2[2] * (s * n + h * c), w);
      }
    }
    return d;
  }

  function formBand(schmal) {
    const p = schmal
      ? [[-1.3, -.42, .5], [-.75, -.22, .5], [-.3, -.13, .5], [.12, -.08, .48], [.42, .04, .12], [.3, .17, -.4], [-.2, .24, -.45], [-.46, .36, -.3], [-.2, .56, -.45], [.35, .66, -.4], [.9, .95, .1], [1.4, 1.3, .3]]
      : [[-2.6, -1.75, .4], [-1.95, -1.32, .5], [-1.35, -.97, .55], [-.8, -.68, .55], [-.22, -.48, .55], [.3, -.32, .42], [.47, -.13, -.05], [.12, .03, -.5], [-.42, .14, -.4], [-.6, .34, -.3], [-.2, .53, -.5], [.45, .55, -.45], [1.1, .8, .05], [2.2, 1.5, .4]];
    return band(t => kurve(p, t), t => (schmal ? .075 : .105) + .05 * Math.sin(t * 7 + 1) + .16 * (1 - weich(0, .3, t)) + .12 * weich(.82, 1, t),
      t => 1.15 * Math.sin(t * 9.5 + .4) + .5, .017, .85);
  }

  function formHerz() {
    const herz = a => [Math.sin(a) ** 3 * .93, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17 * .93 + .1];
    const pfad = t => {
      const a = PI + (t - .5) * TAU * 1.0 + PI, k = (t - .5) * 2; // startet und endet unten in der Spitze
      const aa = misch(-PI, PI, klemm((t - .1) / .8));
      let [x, y] = herz(aa); let z = .22 * Math.sin(aa) + k * .16;
      if (t < .1) { const e = (.1 - t) / .1; x += e * .62; y -= e * .34 - e * e * .12; }
      if (t > .9) { const e = (t - .9) / .1; x -= e * .62; y -= e * .34 - e * e * .12; }
      return [x, y, z, a];
    };
    return band(pfad, t => .06 + .035 * Math.sin(t * 11) + .07 * (weich(.12, 0, t) + weich(.88, 1, t)), t => 1.2 * Math.sin(t * 8) + .6, .014, .8);
  }

  // Gesicht aus waagerechten Linien (Höhenprofil)
  function formGesicht() {
    const d = leer(), yaw = -.62;
    const ell = (x, y, c, r) => { const q = 1 - ((x - c[0]) / r[0]) ** 2 - ((y - c[1]) / r[1]) ** 2; return q > 0 ? c[2] + r[2] * Math.sqrt(q) : -9; };
    const smax = (a, b, k) => { const h = klemm(.5 + .5 * (a - b) / k); return misch(b, a, h) + k * h * (1 - h); };
    const hoehe = (x, y) => {
      const ax = Math.abs(x);
      let z = smax(ell(x, y, [0, .3, -.12], [.575, .66, .66]), ell(x, y, [0, -.1, -.04], [.46, .665, .58]), .1);
      z = smax(z, y < -.45 ? ell(x, y, [0, -1.6, -.24], [.27 + .1 * weich(-.8, -1.1, y), 1.4, .27]) : -9, .05);
      z += .13 * glocke(x, y, 0, .04, .06, .17) + .27 * glocke(x, y, 0, -.135, .07, .078) + .1 * glocke(ax, y, .075, -.165, .045, .04);
      z -= .13 * glocke(ax, y, .195, .1, .12, .075); z += .075 * glocke(ax, y, .195, .083, .085, .04);
      z += .055 * glocke(ax, y, .19, .215, .16, .045) + .055 * glocke(ax, y, .31, -.09, .11, .1) - .05 * glocke(ax, y, .3, -.34, .1, .13);
      z += .095 * glocke(ax, y, .045, -.345, .07, .027) + .1 * glocke(x, y, 0, -.43, .095, .034) - .05 * glocke(x, y, 0, -.386, .13, .011);
      z += .11 * glocke(x, y, 0, -.625, .12, .08) - .045 * glocke(x, y, 0, -.51, .12, .03);
      return z;
    };
    const halb = y => { let a = 0, b = .75; for (let n = 0; n < 24; n++) { const x = (a + b) / 2; if (hoehe(x, y) > -1) a = x; else b = x; } return a; };
    const L = 200;
    for (let i = 0; i < L; i++) {
      const y = misch(-1.02, .955, i / (L - 1)), h = halb(y);
      for (let j = 0; j < S; j++) {
        const k = j / (S - 1) * 2 - 1, x = h * .998 * (.72 * k + .28 * Math.sin(k * PI / 2) * Math.abs(k)), e = .006;
        let z = hoehe(x, y); if (z < -1) z = -.12;
        const zx = (hoehe(klemm(x + e, -h * .995, h * .995), y) - hoehe(klemm(x - e, -h * .995, h * .995), y)) / (2 * e);
        const zy = (hoehe(x, y + e) - hoehe(x, y - e)) / (2 * e), l = Math.hypot(zx, isFinite(zy) && Math.abs(zy) < 40 ? zy : 0, 1);
        const zu = (1 * Math.cos(yaw) + zx * Math.sin(yaw)) / l; // zeigt zur Kamera?
        const licht = klemm((-zx * -.55 - (Math.abs(zy) < 40 ? zy : 0) * .62 + .55) / l);
        const w = weich(-.02, .22, zu) * (1.42 - 1.08 * licht) * weich(-1.02, -.78, y) * weich(1, .8, k);
        setze(d, i, j, x, y, z, w);
      }
    }
    // Haar, das hinter dem Gesicht wegweht
    for (let i = L; i < N; i++) {
      const r = R[i], v = (i - L) / (N - L - 1), a = misch(-.35, 2.75, v) + (r[0] - .5) * .1;
      const px = Math.cos(a) * -.5, py = .3 + Math.sin(a) * .62, lang = 1.0 + r[1] * .75, tief = -.22 - r[2] * .28;
      for (let j = 0; j < S; j++) {
        const t = j / (S - 1), s = Math.sin(t * 5.2 + v * 4.5 + r[3] * .8) * .075 * t;
        const x = px * (1 - t * .25) + t * t * lang * 1.05 * (.55 + .45 * (1 - v)) + t * .28 - (1 - t) * .02;
        const y = py + (.2 * Math.sin(t * PI) * (.4 + v) - t * t * (.55 + .75 * (1 - v)) * .75) + s;
        setze(d, i, j, x, y, tief - t * .38 + s, (.55 + r[4] * .75) * weich(0, .08, t) * Math.pow(1 - t, .55) * .95);
      }
    }
    return d;
  }

  // Auge mit Wimpern, Braue und Iris
  function formAuge(offen) {
    const d = leer(), G = new Float32Array(N);
    const unten = u => [-.95 + 1.93 * u, .02 - .25 * Math.pow(Math.sin(PI * Math.pow(klemm(u, .001, .999), 1.12)), .9) + .1 * u, .24 * Math.sin(PI * u)];
    const obenAuf = u => [-.95 + 1.93 * u, .02 + .4 * Math.pow(Math.sin(PI * Math.pow(klemm(u, .001, .999), .9)), .82) + .1 * u, .27 * Math.sin(PI * u)];
    const oben = offen ? obenAuf : u => { const p = unten(u); return [p[0], p[1] + .018, p[2] + .03]; };
    const lauf = (i, von, bis, f) => { for (let j = 0; j < S; j++) f(j / (S - 1), j); };
    let i = 0;
    for (let n = 0; n < 156; n++, i++) { // obere Wimpern
      const r = R[i], u = klemm(.035 + .955 * ((n + .5) / 156) + (r[0] - .5) * .01), p = oben(u), sp = n % 7 === 0 ? 1.18 : 1;
      const l = (.2 + .39 * Math.exp(-(((u - .76) / .3) ** 2))) * (.8 + r[1] * .3) * sp, a = misch(-.62, 1.02, Math.pow(u, 1.05)) + (r[2] - .5) * .16;
      const sx = Math.sin(a), cy = Math.cos(a), v = offen ? 1 : -1;
      const b1 = [p[0] + sx * l * .22, p[1] + v * cy * l * (offen ? .05 : .42), p[2] + l * .5];
      const b2 = offen ? [p[0] + sx * l * .72, p[1] + cy * l * .62, p[2] + l * .72] : [p[0] + sx * l * .62, p[1] - cy * l * .74, p[2] + l * .75];
      const b3 = offen ? [p[0] + sx * l * 1.02, p[1] + cy * l * 1.14, p[2] + l * .5] : [p[0] + sx * l * .95, p[1] - cy * l * .82, p[2] + l * 1.0];
      lauf(i, 0, 1, (t, j) => { const q = 1 - t, A = q * q * q, B = 3 * q * q * t, C = 3 * q * t * t, D = t * t * t; setze(d, i, j, A * p[0] + B * b1[0] + C * b2[0] + D * b3[0], A * p[1] + B * b1[1] + C * b2[1] + D * b3[1], A * p[2] + B * b1[2] + C * b2[2] + D * b3[2], 1.75 * Math.pow(1 - t, .75) * (.8 + r[3] * .35)); });
    }
    for (let n = 0; n < 46; n++, i++) { // untere Wimpern
      const r = R[i], u = .24 + .72 * ((n + .5) / 46) + (r[0] - .5) * .012, p = unten(u), l = (.1 + .1 * u) * (.7 + r[1] * .5), a = misch(-.3, .95, u) + (r[2] - .5) * .2;
      lauf(i, 0, 1, (t, j) => setze(d, i, j, p[0] + Math.sin(a) * l * t, p[1] - Math.cos(a) * l * (t - .18 * t * t), p[2] + l * .6 * t, .85 * Math.pow(1 - t, .8)));
    }
    for (let n = 0; n < 122; n++, i++) { // Braue
      const r = R[i], u = Math.pow((n + .5) / 122, .92), bx = -.98 + 2.06 * u, by = (offen ? 1.0 : .95) + .21 * Math.sin(PI * Math.pow(u, 1.35) * .86) - .16 * weich(.7, 1, u);
      const th = .125 * Math.pow(1 - u, .42) * weich(-.12, .1, u) + .012, y0 = by + (r[0] - .62) * th, a = misch(.12, 1.28, weich(0, .42, u)) + weich(.6, 1, u) * .38 - (r[0] - .5) * -.5 * weich(.15, .5, u), l = misch(.17, .2, weich(0, .3, u)) * (.75 + r[1] * .45) * (1 - .35 * weich(.75, 1, u));
      lauf(i, 0, 1, (t, j) => { const aa = a + t * .28; setze(d, i, j, bx + (r[2] - .5) * .02 + Math.sin(aa) * l * t, y0 + Math.cos(aa) * l * t, .3 * Math.sin(PI * klemm(u)) + .05 * t, 1.5 * Math.sin(PI * klemm(.12 + t * .88)) * (.7 + r[3] * .5)); });
    }
    for (let n = 0; n < 26; n++, i++) { // Lidstrich
      const o = n / 25, bis = .985;
      lauf(i, 0, 1, (t, j) => { const u = .01 + t * bis, p = oben(klemm(u)), f = weich(.86, 1, t), st = o * .038 * weich(0, .5, t); setze(d, i, j, p[0] + f * f * .16, p[1] + st * (1 - f) + f * f * (offen ? .13 : .06), p[2] + .012, 1.0 * weich(0, .1, t) * (1 - weich(.93, 1, t))); });
    }
    for (let n = 0; n < 12; n++, i++) { // Lidfalte
      lauf(i, 0, 1, (t, j) => { const u = .07 + t * .87, p = obenAuf(u), h = (offen ? .115 : -.02) + n * .0065; setze(d, i, j, p[0], p[1] + h * Math.pow(Math.sin(PI * (.1 + t * .82)), .5), p[2] - .02, .42 * Math.sin(PI * t)); });
    }
    const cx = .05, cy = .165, sichtbar = (x, y) => { if (!offen) return 0; const u = klemm((x + .95) / 1.93); return weich(.0, .03, obenAuf(u)[1] - y) * weich(.0, .03, y - unten(u)[1]); };
    for (; i < N; i++) { // Iris
      const n = i - 362, r = R[i];
      if (n < 46) { G[i] = 1; const a = n / 46 * TAU + (r[0] - .5) * .05; lauf(i, 0, 1, (t, j) => { const q = misch(.125, .335 - r[1] * .02, t), aa = a + Math.sin(t * 3 + r[2] * 6) * .03, x = cx + Math.cos(aa) * q, y = cy + Math.sin(aa) * q; setze(d, i, j, x, y, .2 - q * .12, sichtbar(x, y) * (.5 + .9 * Math.sin(PI * t))); }); }
      else { const q = n < 52 ? .335 + (n - 46) * .004 : .118 - (n - 52) * .0215; lauf(i, 0, 1, (t, j) => { const a = t * TAU + n, x = cx + Math.cos(a) * Math.max(.006, q), y = cy + Math.sin(a) * Math.max(.006, q); setze(d, i, j, x, y, .2, sichtbar(x, y) * (n < 52 ? .8 : 3.6)); }); }
    }
    for (let k = 1; k < d.length; k += 4) d[k] -= .42;
    d.gold = G; return d;
  }

  // Bein: plastisch aus Querlinien wie das Gesicht. Härchen verschwinden, während der goldene Ring darübergleitet.
  // Je Schnitt: vorn x/y, hinten x/y, halbe Tiefe
  const beinSchnitt = [
    [-.23, 1.3, .5, 1.24, .33], [-.24, 1.03, .42, .98, .3], [-.246, .75, .325, .71, .262], [-.224, .47, .228, .45, .218], [-.19, .28, .15, .27, .18],
    [-.202, .15, .118, .16, .166], [-.2, .04, .112, .06, .16], [-.15, -.07, .128, -.05, .148], [-.116, -.2, .186, -.19, .154], [-.094, -.34, .218, -.34, .154], [-.074, -.5, .196, -.5, .132],
    [-.05, -.66, .138, -.66, .098], [-.032, -.8, .092, -.79, .073], [-.04, -.89, .09, -.88, .071], [-.072, -.955, .124, -.955, .075], [-.122, -1.01, .132, -1.03, .08], [-.172, -1.053, .088, -1.1, .083],
    [-.222, -1.09, .005, -1.12, .088], [-.27, -1.122, -.075, -1.165, .097], [-.315, -1.15, -.155, -1.222, .107], [-.362, -1.176, -.235, -1.25, .108], [-.41, -1.2, -.32, -1.256, .1], [-.45, -1.22, -.4, -1.256, .085]];
  const schnitt = (() => { // gleichmäßig nach Länge verteilt
    const K = 600, roh = Array.from({ length: K + 1 }, (_, n) => { const a = kurve(beinSchnitt.map(s => [s[0], s[1], s[4]]), n / K), b = kurve(beinSchnitt.map(s => [s[2], s[3], 0]), n / K); return [a[0], a[1], b[0], b[1], a[2]]; }), len = [0];
    for (let n = 1; n <= K; n++) len.push(len[n - 1] + Math.hypot(roh[n][0] + roh[n][2] - roh[n - 1][0] - roh[n - 1][2], roh[n][1] + roh[n][3] - roh[n - 1][1] - roh[n - 1][3]) / 2);
    return t => { const z = klemm(t) * len[K]; let a = 0, b = K; while (b - a > 1) { const h = a + b >> 1; if (len[h] < z) a = h; else b = h; } const u = klemm((z - len[a]) / (len[b] - len[a] || 1)); return roh[a].map((v, n) => misch(v, roh[b][n], u)); };
  })();
  function formBein(d = leer(), lauf = 0) {
    const RINGE = 158, ZEHEN = 10, LICHT = 14, G = d.gold || new Float32Array(N), scan = misch(-.03, .87, lauf);
    const flaeche = (t, a, h = 0) => { const [fx, fy, bx, by, tief] = schnitt(t), mx = (fx + bx) / 2, my = (fy + by) / 2, ux = (fx - bx) / 2, uy = (fy - by) / 2, l = Math.hypot(ux, uy) || 1, c = Math.cos(a), s = Math.sin(a); return [mx + c * ux * (1 + h / l), my + c * uy * (1 + h / l), s * (tief + h), c * ux / l, c * uy / l, s]; };
    for (let i = 0; i < RINGE; i++) { // Querlinien, Stärke folgt dem Licht
      const t0 = misch(.004, .985, i / (RINGE - 1)), an = weich(0, .1, t0) * weich(1, .972, t0), nah = Math.exp(-(((t0 - scan) / .03) ** 2)) * weich(0, .06, lauf) * weich(1, .94, lauf);
      for (let j = 0; j < S; j++) {
        const a = misch(-.32, PI + .32, j / (S - 1)), p = flaeche(t0, a), c = Math.cos(a), schatten = Math.pow(weich(.35, -.97, c), 1.7), knie = .55 * glocke(p[1], c, -.075, .45, .05, .4) + .3 * glocke(p[1], c, .19, .3, .035, .45), wade = .3 * glocke(p[1], c, -.42, -.15, .16, .3), kante = weich(-.3, .06, Math.sin(a)), rand = Math.pow(1 - Math.abs(p[5]), 5);
        setze(d, i, j, p[0], p[1], p[2], an * kante * (.36 + 1.15 * schatten + knie + wade + rand * .5 + nah * .6));
      }
      G[i] = nah * 2 - 1; // unter 0: keine zufälligen Goldlinien auf der Haut
    }
    for (let i = RINGE; i < RINGE + ZEHEN; i++) { // fünf Zehen, je zwei Linien
      const n = (i - RINGE) % 5, innen = i - RINGE >= 5 ? .55 : 1, z0 = [-.068, -.026, .008, .04, .069][n], b = [.026, .0175, .0165, .0155, .0145][n] * innen, l = [.085, .083, .07, .053, .034][n] - (innen < 1 ? .012 : 0);
      for (let j = 0; j < S; j++) { const v = j / (S - 1) * 2 - 1, k = 1 - Math.pow(Math.abs(v), 2.6), q = -.405 - l * k, w = Math.sign(v) * Math.min(1, Math.pow(Math.abs(v) * 2.2, .75)) * b; setze(d, i, j, q, -1.2 - .034 * k * k + (innen < 1 ? .008 : 0), z0 + w, (innen < 1 ? .5 : 1.0) * weich(1, .8, Math.abs(v))); }
      G[i] = 0;
    }
    for (let i = RINGE + ZEHEN; i < N - LICHT; i++) { // Härchen, am Unterschenkel dichter
      const r = R[i], q = (i * .61803) % 1, t0 = .1 + .6 * Math.pow(q, .72), a = r[1] < .3 ? (r[1] < .15 ? r[0] * .28 : PI - r[0] * .28) : PI * misch(.06, .94, (r[1] - .3) / .7), fort = weich(.012, -.022, scan - t0), p = flaeche(t0, a), l = (.06 + .055 * r[2]) * (.05 + .95 * fort) * weich(.72, .62, t0) * weich(.08, .2, t0), sx = (r[3] - .5) * .9;
      for (let j = 0; j < S; j++) { const t = j / (S - 1), h = l * (t - .28 * t * t); setze(d, i, j, p[0] + p[3] * h + sx * l * t * .5, p[1] + p[4] * h - l * (.25 * t + .62 * t * t), p[2] + p[5] * h * .9 + .004, (.95 + .35 * r[4]) * Math.pow(1 - t, .55) * fort); }
      G[i] = 0;
    }
    const m = klemm(scan), o = schnitt(m - .012), u = schnitt(m + .012), ax = o[0] + o[2] - u[0] - u[2], ay = o[1] + o[3] - u[1] - u[3], al = Math.hypot(ax, ay) || 1, an = weich(0, .05, lauf) * weich(1, .95, lauf);
    for (let i = N - LICHT; i < N; i++) { // Lichtring
      const n = i - N + LICHT - (LICHT - 1) / 2; G[i] = 1;
      for (let j = 0; j < S; j++) { const p = flaeche(m, j / (S - 1) * TAU, .034); setze(d, i, j, p[0] + ax / al * n * .0036, p[1] + ay / al * n * .0036, p[2], an * (.95 - Math.abs(n) * .1)); }
    }
    d.gold = G; return d;
  }

  // langes Haar, Blick von hinten
  function formHaar() {
    const d = leer();
    for (let i = 0; i < N; i++) {
      const r = R[i], v = (i + .5) / N, innen = r[1] > .62 ? 1 : 0, az = misch(-.2, PI + .2, v) + (r[0] - .5) * .05, lang = 1.62 + r[2] * .34 - .5 * Math.pow(v * 2 - 1, 2) * .6, ph = az * 2.1 + r[3] * .32 + innen * .5, wild = r[5] > .95 ? 1 : 0;
      for (let j = 0; j < S; j++) {
        const t = j / (S - 1), k = klemm(t / .24), f = klemm((t - .17) / .83), al = k * PI * .5, rad = (.45 - innen * .05 + wild * .03) * Math.sin(al);
        const weit = 1 + .3 * weich(.15, .75, f) - .28 * weich(.72, 1, f), amp = .015 + .1 * weich(0, .55, f), wx = Math.sin(f * 10.5 + ph) * amp, wz = Math.cos(f * 10.5 + ph) * amp * .9;
        setze(d, i, j, -Math.cos(az) * rad * weit + wx + (r[4] - .5) * .1 * f, .62 + Math.cos(al) * .5 - Math.pow(f, 1.1) * lang, Math.sin(az) * rad * .9 * weit + wz, (1.0 + r[4] * .75) * weich(0, .04, t) * Math.pow(1 - weich(.66, 1, t), .8));
      }
    }
    return d;
  }

  // Silhouette aus verdrehten Fäden
  function formKoerper() {
    const d = leer(), prof = [[1.16, .2], [1.0, .33], [.74, .43], [.42, .37], [.13, .275], [-.16, .345], [-.5, .485], [-.84, .455], [-1.18, .35]];
    const rad = t => { const f = klemm(t) * 8, i = Math.min(7, Math.floor(f)), u = f - i, a = prof[Math.max(0, i - 1)], b = prof[i], c = prof[i + 1], e = prof[Math.min(8, i + 2)]; const h = k => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * u * u * u); return [h(0), h(1)]; };
    for (let i = 0; i < N; i++) {
      const r = R[i], hin = i % 2 ? 1 : -1, a0 = i / N * TAU, aus = r[5] > .94 ? 1.1 + r[4] * .22 : 1;
      for (let j = 0; j < S; j++) { const t = j / (S - 1), [y, q] = rad(t), a = a0 + hin * (t - .42) * 1.5; setze(d, i, j, Math.cos(a) * q * aus, y, Math.sin(a) * q * .68 * aus, (.42 + r[1] * .5) * weich(0, .1, t) * weich(1, .86, t) * (.45 + .55 * weich(-.5, .4, Math.sin(a)))); }
    }
    return d;
  }

  // Uhr: Reif aus verdrehten Strähnen, zwölf Marken, drei Zeiger. Die Zeiger liegen in den letzten Zeilen und werden einzeln bewegt.
  const ZEIGER = 62;
  function formUhr() {
    const d = leer(), REIF = 190, INNEN = 34, MARKEN = 84, frei = N - REIF - INNEN - MARKEN - ZEIGER;
    for (let i = 0; i < REIF; i++) { // Reif, Strähnen laufen schräg umeinander
      const r = R[i], a0 = i / REIF * TAU, start = r[0] * TAU, lang = TAU * misch(.5, .82, r[1]);
      for (let j = 0; j < S; j++) { const v = j / (S - 1), a = start + v * lang, q = a0 + a * 3 + Math.sin(a * 2 + r[2] * TAU) * .25, k = .062 + .016 * Math.sin(a * 5 + 1), m = 1 + Math.cos(q) * k; setze(d, i, j, Math.sin(a) * m, Math.cos(a) * m, Math.sin(q) * k * 1.5, (.7 + r[3] * .7) * weich(0, .08, v) * weich(1, .9, v)); }
    }
    for (let i = REIF; i < REIF + INNEN; i++) { // feiner Innenring
      const n = i - REIF, r = R[i], q = .845 + (n % 3) * .009;
      for (let j = 0; j < S; j++) { const v = j / (S - 1), a = n / INNEN * TAU + v * TAU * .16; setze(d, i, j, Math.sin(a) * q, Math.cos(a) * q, .02, (.3 + r[1] * .25) * weich(0, .14, v) * weich(1, .86, v)); }
    }
    for (let i = REIF + INNEN; i < REIF + INNEN + MARKEN; i++) { // zwölf Marken aus je sieben Strähnen
      const n = i - REIF - INNEN, h = Math.floor(n / 7), u = (n % 7) - 3, gross = h % 3 === 0, a = h / 12 * TAU, s = Math.sin(a), c = Math.cos(a), lang = gross ? .2 : .1, br = gross ? .0088 : .0056;
      for (let j = 0; j < S; j++) { const v = j / (S - 1), q = .8 - v * lang, x = u * br * (1 - .55 * v); setze(d, i, j, s * q + c * x, c * q - s * x, .03, (gross ? 1.25 : 1) * weich(0, .06, v) * weich(1, .84, v)); }
    }
    for (let i = N - ZEIGER - frei; i < N - ZEIGER; i++) { // lose Strähnen, die aus dem Reif auslaufen
      const r = R[i], a0 = -2.1 + r[0] * 1.1, hin = 1.5 + r[1] * .9;
      for (let j = 0; j < S; j++) { const v = j / (S - 1), a = a0 - v * hin, q = 1 + Math.pow(v, 1.7) * (.24 + r[2] * .46) + (r[3] - .5) * .1; setze(d, i, j, Math.sin(a) * q, Math.cos(a) * q, (r[4] - .5) * .2 + v * .3 * (r[5] - .4), (.5 + r[1] * .6) * weich(0, .1, v) * weich(1, .5, v)); }
    }
    d.gold = new Float32Array(N).fill(-1); for (let i = 0; i < REIF; i++) d.gold[i] = 0; d.gold.fill(1, N - ZEIGER);
    formZeiger(d, 10.15, 0); return d;
  }
  // stunden: Uhrzeit als Kommazahl, sek: Sekunde. Schreibt nur die Zeigerzeilen.
  function formZeiger(d, stunden, sek) {
    const teile = [[24, stunden / 12 * TAU, .47, .034, .07, .11], [24, stunden % 1 * TAU, .7, .024, .105, .14], [4, sek / 60 * TAU, .78, .003, .135, .22]]; let i = N - ZEIGER;
    for (const [anz, w, lang, br, z, hinten] of teile) { const s = Math.sin(w), c = Math.cos(w); for (let n = 0; n < anz; n++, i++) { const u = (n + .5) / anz * 2 - 1; for (let j = 0; j < S; j++) { const v = j / (S - 1), q = misch(-hinten, lang, v), b = br * u * Math.pow(Math.sin(PI * klemm(.14 + v * .86)), .8); setze(d, i, j, s * q + c * b, c * q - s * b, z + .012 * (1 - u * u), (anz < 9 ? .75 : 1) * weich(0, .05, v) * weich(1, .93, v)); } } }
    for (let n = 0; n < 10; n++, i++) for (let j = 0; j < S; j++) { const a = j / (S - 1) * TAU * 1.02, q = .012 + n * .0042; setze(d, i, j, Math.sin(a) * q, Math.cos(a) * q, .15 + .012 * (1 - n / 10), 1); }
  }

  /* ---------- WebGL ---------- */
  // Licht wird pro Punkt statt pro Pixel berechnet, damit es auch auf einfachen Geräten flüssig läuft
  const VS = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2D;
  layout(location=0) in vec2 a;
  uniform sampler2D uA,uB,uG; uniform float uM,uT,uPx,uDick,uAsp,uWachs,uStill;
  uniform vec3 uSA,uSB; uniform vec2 uWA,uWB,uHero; uniform mat3 uRA,uRB; uniform ivec2 uF;
  out float vS,vZ,vA,vHero; out vec3 vD0,vD1,vL0,vL1;
  const int S=${S}; const float D=5.0;
  float mm,bg,iu; bool zwei;
  vec4 pt(int j,vec3 w,out vec2 scr){
    float t=float(j)/float(S-1); vec4 A=texelFetch(uA,ivec2(j,gl_InstanceID),0);
    vec3 p=uRA*(A.xyz+w*mix(uWA.x,uWA.y,t))*uSA.z; float wd=A.w*uSA.z; vec2 of=uSA.xy;
    if(zwei){
      vec4 B=texelFetch(uB,ivec2(j,gl_InstanceID),0); float sk=mix(uSA.z,uSB.z,mm);
      p=mix(p,uRB*(B.xyz+w*mix(uWB.x,uWB.y,t))*uSB.z,mm); of=mix(of,uSB.xy,mm);
      p+=bg*uStill*.15*sk*sin(iu*vec3(19.,29.,13.)+t*vec3(4.,3.,5.)+vec3(0.,1.57,0.));
      wd=max(mix(A.w,B.w,mm),bg*.35*min(1.,A.w+B.w+.3))*sk;
    }
    float f=D/(D-p.z); scr=p.xy*f+of; return vec4(p,wd*f);
  }
  void main(){
    int j=int(a.x); iu=float(gl_InstanceID)/${N}.0; float h=fract(sin(float(gl_InstanceID+1)*12.9898)*43758.5453),t=float(j)/float(S-1);
    mm=smoothstep(0.,1.,clamp(uM*1.55-h*.55,0.,1.)); bg=sin(mm*3.14159); zwei=mm>0.;
    vec3 w=sin(t*vec3(4.,5.,3.6)+uT*vec3(.55,-.47,.4)+iu*vec3(3.,4.,5.)+vec3(0.,1.57,0.)); w.xy+=.35*sin(t*vec2(11.,9.)+uT*vec2(1.1,.9)+iu*vec2(40.,31.));
    vec2 s0,s1,s2; vec4 p=pt(j,w,s0),p1=pt(max(j-1,0),w,s1),p2=pt(min(j+1,S-1),w,s2);
    vec2 dd=s2-s1; float l=length(dd); vec2 n=l>1e-6?vec2(-dd.y,dd.x)/l:vec2(0.);
    float b=p.w*uDick,mn=uPx*.5; vA=clamp(b/mn,0.,1.)*smoothstep(t-.02,t+.06,uWachs*1.1); b=vA<.01?0.:max(b,mn); s0+=n*a.y*b;
    vS=a.y; vZ=p.z/mix(uSA.z,uSB.z,mm); vHero=mix(uHero.x,uHero.y,mm);
    float vG=mix(texelFetch(uG,ivec2(gl_InstanceID,uF.x),0).r,texelFetch(uG,ivec2(gl_InstanceID,uF.y),0).r,mm);
    vec3 T=normalize(p2.xyz-p1.xyz+vec3(1e-5)); T=normalize(T+vec3(0.,0.,(h-.5)*.32));
    float a1=dot(T,vec3(.2606,.4633,.8470)),a2=dot(T,vec3(-.5321,.0887,.8420)),a3=dot(T,vec3(.4002,.7115,.5781)),d=sqrt(max(0.,1.-a3*a3));
    float g1=pow(max(0.,1.-a1*a1),35.),g2=pow(max(0.,1.-a2*a2),14.),tief=smoothstep(-.75,.5,vZ),kd=(.35+.65*d)*(.55+.6*h),td=mix(.34,1.,tief),tl=mix(.3,1.,tief);
    vec3 kh=vec3(.565,.425,.225)*kd;
    vD0=(vec3(.155,.095,.045)+kh*.25)*td; vD1=(kh*.75+vec3(1.,.86,.6)*(g1*.75+g2*.22))*td;
    float ig=max(max(vG,0.),step(.9,h)*(1.+min(vG,0.))),k=d*(.4+.6*h);
    vec3 l0=mix(vec3(.105,.066,.045),vec3(.45,.30,.12)+vec3(.34,.29,.19)*.3*d,ig),l1=mix(vec3(.165,.109,.07)*k,vec3(.34,.29,.19)*.7*d,ig)+vec3(.82,.6,.33)*(g1*.5+g2*.12);
    vL0=mix(vec3(.86,.79,.69),l0,tl); vL1=l1*tl;
    gl_Position=vec4(s0.x/uAsp,s0.y,-p.z*.2,1.);
  }`;
  const FS = `#version 300 es
  precision mediump float;
  in highp float vS,vZ,vA,vHero; in vec3 vD0,vD1,vL0,vL1; out vec4 o;
  uniform highp vec2 uHell; uniform highp vec4 uBild; uniform sampler2D uMaske;
  void main(){
    float rund=sqrt(max(0.,1.-vS*vS)),al=vA;
    vec3 c=(gl_FragCoord.y>=uHell.x&&gl_FragCoord.y<=uHell.y)?vL0+vL1*rund:vD0+vD1*rund;
    if(vHero>.01&&vZ<.04){highp vec2 uv=(gl_FragCoord.xy-uBild.xy)/uBild.zw; if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.)al*=1.-textureLod(uMaske,vec2(uv.x,1.-uv.y),0.).r*smoothstep(.04,-.04,vZ)*vHero;}
    o=vec4(c*al,al);
  }`;
  const bau = (art, q) => { const s = gl.createShader(art); gl.shaderSource(s, q); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let prog;
  try {
    prog = gl.createProgram(); gl.attachShader(prog, bau(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, bau(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) { console.warn('3D aus:', e.message); cv.remove(); return; }
  gl.useProgram(prog);
  const U = {}; for (let i = 0, n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(prog, i); U[a.name] = gl.getUniformLocation(prog, a.name); }
  const ecken = new Float32Array(S * 4); for (let j = 0; j < S; j++) ecken.set([j, -1, j, 1], j * 4);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, ecken, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const textur = d => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, S, N, 0, gl.RGBA, gl.FLOAT, d); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); return t; };

  gl.activeTexture(gl.TEXTURE0);
  // Reihenfolge = Kapitel auf der Seite. wind: [Wurzel, Spitze], dreh: [seitlich, kippen], pendel: Eigenbewegung
  const FORM = [
    { d: () => formBand(innerWidth < 800), wind: [.02, .02], dreh: [0, 0], pendel: .02, zeiger: .05, mass: 1 },
    { d: formGesicht, wind: [.0015, .012], dreh: [-.62, .04], pendel: .13, zeiger: .22, mass: .94 },
    { d: () => formAuge(true), wind: [0, .007], dreh: [-.2, .02], pendel: .1, zeiger: .28, mass: .84 },
    { d: () => formBein(), wind: [0, .002], dreh: [.52, .13], pendel: .14, zeiger: .28, mass: .9 },
    { d: formHaar, wind: [.001, .035], dreh: [.35, .05], pendel: .22, zeiger: .3, mass: .92 },
    { d: formKoerper, wind: [.004, .008], dreh: [0, .06], pendel: .5, zeiger: .4, mass: .86 },
    { d: formHerz, wind: [.01, .01], dreh: [-.12, .05], pendel: .22, zeiger: .3, mass: 1.22 },
    { d: formUhr, wind: [.004, .006], dreh: [-.3, .1], pendel: .16, zeiger: .32, mass: .98 }
  ];
  const gold = new Float32Array(N * 8);
  FORM.forEach((f, i) => { const d = f.d(); f.t = textur(d); if (d.gold) gold.set(d.gold, i * N); if (i === 3 || i === 7) f.daten = d; });
  const augeZu = textur(formAuge(false));
  const gt = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, gt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, N, 8, 0, gl.RED, gl.FLOAT, gold); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
  const mt = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, mt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const mb = new Image(); mb.onload = () => { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, mt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mb); wach(); }; mb.src = cv.dataset.maske;
  gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1); gl.uniform1i(U.uG, 2); gl.uniform1i(U.uMaske, 3);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);

  /* ---------- Ablauf ---------- */
  const foto = document.querySelector('[data-anker="foto"]'), buehne = document.querySelector('[data-anker="buehne"]'), herz = document.querySelector('[data-anker="herz"]'), uhren = [...document.querySelectorAll('[data-anker="uhr"]')], uhr = () => uhren.find(u => u.offsetWidth); // am Handy steht die Uhr im Formular, sonst daneben
  const hellZone = document.querySelector('[data-hell]'), kapitel = [...document.querySelectorAll('[data-kapitel]')];
  let B = 1, H = 1, dpr = 1, grenze = Math.min(devicePixelRatio || 1, 2), schmal = innerWidth < 800, p = 0, start = null, letzte = 0, laeuft = false, wachs = ruhig.matches ? 1 : 0, zx = 0, zy = 0, mx = 0, my = 0, beinStand = -1, traege = 0, bilder = 0, bereit = false, dran = 0, cy = 0;

  /* Handy: Jede Figur steht fest über ihrem Text und scrollt mit der Seite. Nichts verwandelt sich über dem Text, die nächste Figur zeichnet sich neu, sobald die alte aus dem Bild ist. */
  const anfang = foto.closest('section'), rahmen = kapitel.map(k => { const d = document.createElement('div'); d.className = 'kapitel__bild'; d.setAttribute('aria-hidden', 'true'); k.prepend(d); return d; });
  const teil = i => { // wie viel von Figur i zu sehen ist, 0 bis 1
    if (i === 0) return klemm((anfang.getBoundingClientRect().bottom / innerHeight - .45) / .55);
    const el = i === 6 ? herz : i === 7 ? uhr() : rahmen[i - 1], r = el && el.getBoundingClientRect(); return r && r.height ? klemm((Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / r.height) : 0;
  };
  function waehle() {
    if (teil(dran) < .2) { let neu = dran, viel = teil(dran); for (let i = 0; i < 8; i++) { const t = teil(i); if (t > viel) { viel = t; neu = i; } } if (neu !== dran) { dran = neu; wachs = ruhig.matches ? 1 : 0; } }
    kapitel.forEach((k, i) => k.classList.toggle('ist-dran', i + 1 === dran));
    if (!teil(dran)) return false;
    const r = platz(dran).getBoundingClientRect(), y = dran ? Math.round(r.top + r.height / 2 + scrollY - H / 2) : 0; if (Math.abs(y - (parseFloat(cv.style.top) || 0)) > 1) cv.style.top = y + 'px';
    return true;
  }
  const platz = i => i === 0 ? foto : i === 6 ? herz : i === 7 ? uhr() || herz : schmal ? rahmen[i - 1] : buehne;

  function groesse() {
    const b = cv.clientWidth, h = cv.clientHeight; // nur bei echter Änderung, sonst flackert es, wenn am Handy die Adressleiste ein- und ausfährt
    if (b !== B || h !== H || dpr !== grenze || !bereit) { bereit = true; B = b; H = h; dpr = grenze; cv.width = Math.round(B * dpr); cv.height = Math.round(H * dpr); gl.viewport(0, 0, cv.width, cv.height); }
    const s = innerWidth < 800; if (s !== schmal) { schmal = s; cv.style.top = ''; wachs = 1; gl.activeTexture(gl.TEXTURE0); gl.deleteTexture(FORM[0].t); FORM[0].t = textur(formBand(s)); }
    wach();
  }
  function ziel() {
    const h = innerHeight, el = uhr(), u = el ? el.getBoundingClientRect().top : 1e9; if (u < h * 1.5) return 6 + weich(1.35, .8, u / h); if (herz && herz.getBoundingClientRect().top < h * 1.15) return 6;
    const oben = hellZone.getBoundingClientRect().top; if (oben > h) return 0;
    const m = kapitel.map(k => { const r = k.getBoundingClientRect(); return (r.top + r.height / 2 - h / 2) / r.height; }); // 0 = Kapitel mittig
    if (m[0] > 0) return weich(1, .12, klemm(m[0], 0, 1) * 1.0);
    for (let i = 0; i < m.length - 1; i++) if (m[i] <= 0 && m[i + 1] > 0) return i + 1 + weich(.28, .82, -m[i] / (m[i + 1] - m[i]));
    return kapitel.length;
  }
  const kapitelStand = i => { if (schmal) { const r = rahmen[i].getBoundingClientRect(); return klemm(.65 + (.32 - (r.top + r.height / 2) / innerHeight)); } const r = kapitel[i].getBoundingClientRect(); return klemm((innerHeight * .62 - r.top) / (r.height * .98)); };
  function anker(i) {
    const r = platz(i).getBoundingClientRect(), e = H / 2, oben = r.top - cy;
    const s = i === 0 ? r.height / H : Math.min(r.height / (2.35 * e), r.width / (2.25 * e)) * (i === 6 && schmal ? .98 : FORM[i].mass);
    const gross = i === 3 ? (schmal ? 1.36 : 1.14) : 1; // Bein größer: Fuß bleibt stehen, Oberschenkel läuft oben aus dem Bild
    return [(r.left + r.width / 2 - B / 2) / e, (H / 2 - (oben + r.height / 2)) / e + 1.22 * s * (gross - 1), s * gross];
  }
  const sicht = el => { const r = el && el.getBoundingClientRect(); return r && r.bottom > -80 && r.top < innerHeight + 80; };

  const matrix = ([y, x]) => { const c = Math.cos(y), s = Math.sin(y), k = Math.cos(x), n = Math.sin(x); return [c, n * s, -k * s, 0, k, n, s, -n * c, k * c]; };

  // Zeiger: zeigen die echte Uhrzeit oder schwingen zur gewählten Tageszeit (Ereignis „wunschzeit“)
  let zeigt = null, wunsch = null;
  const zeilen = FORM[7].daten.subarray((N - ZEIGER) * S * 4);
  function stelleUhr(dt, still) {
    const j = new Date(), sek = j.getSeconds() + j.getMilliseconds() / 1000, echt = j.getHours() % 12 + j.getMinutes() / 60 + sek / 3600, hin = wunsch === null ? echt : wunsch % 12;
    if (zeigt === null || still) zeigt = hin; else { const w = ((hin - zeigt) % 12 + 18) % 12 - 6; zeigt = (zeigt + w * (1 - Math.exp(-dt * 3.2)) + 12) % 12; }
    formZeiger(FORM[7].daten, zeigt, still ? 0 : sek); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, FORM[7].t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, N - ZEIGER, S, ZEIGER, gl.RGBA, gl.FLOAT, zeilen);
  }
  addEventListener('wunschzeit', e => { wunsch = e.detail; wach(); });

  function bild(jetzt) {
    laeuft = false; if (document.hidden) return;
    if (schmal ? !waehle() : !(sicht(foto) || sicht(buehne) || sicht(herz) || sicht(uhr()))) { if (cv.style.visibility !== 'hidden') cv.style.visibility = 'hidden'; return; }
    cv.style.visibility = '';
    const s = jetzt / 1000, dt = Math.min(.05, s - letzte || .016); letzte = s; if (start === null) start = s;
    const still = ruhig.matches, z = schmal ? dran : ziel(); cy = schmal ? cv.getBoundingClientRect().top : 0;
    p = still || schmal || Math.abs(z - p) > 2.2 || start === s ? z : p + (z - p) * (1 - Math.exp(-dt * 7));
    if (!still) wachs = Math.min(1, wachs + dt / (schmal && dran ? 1.5 : 2.6));
    mx += (zx - mx) * (1 - Math.exp(-dt * 3)); my += (zy - my) * (1 - Math.exp(-dt * 3));
    let a = Math.floor(klemm(p, 0, 7)), b = Math.min(7, a + 1), m = p - a; if (m > .999) { a = b; b = Math.min(7, a + 1); m = 0; } if (m < .001) m = 0;
    const zeit = still ? 2 : s - start;
    let ta = FORM[a].t, tb = FORM[b].t, mi = m;
    if (a === 2 && m === 0 && !still) { const l = zeit % 5.2, zu = l < .42 ? Math.sin(l / .42 * PI) : 0; if (zu > 0) { tb = augeZu; mi = -1; gl.uniform1f(U.uM, zu * 1.0); } }
    if ((a === 3 || (b === 3 && m > 0))) { const q = still ? .5 : Math.round(kapitelStand(2) * 400) / 400; if (q !== beinStand) { beinStand = q; formBein(FORM[3].daten, klemm((q - .35) / .6)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, FORM[3].t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, S, N, gl.RGBA, gl.FLOAT, FORM[3].daten); gl.activeTexture(gl.TEXTURE2); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 3, N, 1, gl.RED, gl.FLOAT, FORM[3].daten.gold); } }
    if (a === 7 || (b === 7 && m > 0)) stelleUhr(dt, still);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ta); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tb);
    const b2 = mi === -1 ? a : b, A = FORM[a], C = FORM[b2], dr = f => [f.dreh[0] + mx * f.zeiger + (still ? 0 : Math.sin(zeit * .32) * f.pendel), f.dreh[1] + my * f.zeiger * .4];
    if (mi !== -1) gl.uniform1f(U.uM, mi);
    gl.uniform1f(U.uStill, mi === -1 ? 0 : 1);
    gl.uniform1f(U.uT, zeit); gl.uniform1f(U.uPx, 2 / H / dpr * 1.15); gl.uniform1f(U.uDick, .0037); gl.uniform1f(U.uAsp, B / H);
    gl.uniform1f(U.uWachs, 1 - Math.pow(1 - wachs, 2.4));
    gl.uniform3fv(U.uSA, anker(a)); gl.uniform3fv(U.uSB, anker(b2)); gl.uniform2fv(U.uWA, still ? [0, 0] : A.wind); gl.uniform2fv(U.uWB, still ? [0, 0] : C.wind);
    gl.uniformMatrix3fv(U.uRA, false, matrix(dr(A))); gl.uniformMatrix3fv(U.uRB, false, matrix(dr(C))); gl.uniform2f(U.uHero, a === 0 ? 1 : 0, b2 === 0 ? 1 : 0); gl.uniform2i(U.uF, a, b2);
    const h = hellZone.getBoundingClientRect(), f = foto.getBoundingClientRect(), y = v => (H - v + cy) * dpr;
    gl.uniform2f(U.uHell, y(h.bottom), y(h.top)); gl.uniform4f(U.uBild, f.left * dpr, y(f.bottom), f.width * dpr, f.height * dpr);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, S * 2, N);
    // langsame Geräte: Auflösung senken statt ruckeln
    if (bilder++ > 20) { traege = traege * .95 + dt * .05; if (bilder > 90 && traege > .027 && grenze > .75) { grenze = Math.max(.75, grenze - .3); bilder = 21; traege = .016; groesse(); } }
    if (!still) wach();
  }
  function wach() { if (!laeuft) { laeuft = true; requestAnimationFrame(bild); } }

  addEventListener('resize', groesse); addEventListener('scroll', wach, { passive: true }); document.addEventListener('visibilitychange', wach); ruhig.addEventListener('change', wach);
  if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', e => { zx = e.clientX / innerWidth * 2 - 1; zy = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); cv.remove(); document.documentElement.classList.remove('hat3d'); });
  document.documentElement.classList.add('hat3d');
  groesse();
})();
