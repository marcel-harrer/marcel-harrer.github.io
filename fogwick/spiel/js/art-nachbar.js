// art-nachbar.js – Grafik für die Nachbarorte (js/nachbarorte.js): Talbaum-Setzling und Laternen-Girlande.   // NA26
// Gebäude-Modelle über WART.K2.def (wie art-sport.js / art-stadtleben2.js), auch im Bau-Thread (hdworker.js).
//   talbaum1…4 (= talbaum)   Geschenkter Talbaum, wächst von selbst: 1 Setzling mit Stützpfahl, 2 junger Baum, 3 Baum, 4 alter Baum.
//                             v = Baumart: 0 Nebelkiefer (Fogwick), 1 Silberbirke, 2 Weißdorn, 3 Eberesche. Schleife am Pfahl, Holztäfelchen am Fuß.
//   girlande1…4 (= girlande) Laternen-Girlande zwischen zwei Pfosten, je geschaffter Laternen-Kette eine Stufe reicher (mehr Laternen,
//                             Wimpel, Eisenbogen). Laternen leuchten nachts. v = Farbmischung 0–3.
(function (root) {
'use strict';
const WA = root.WART, K2 = WA && WA.K2; if (!K2) { if (root.console) console.warn('art-nachbar: WART.K2 fehlt'); return; }
const { def: def0, P, C, E, lin, mulc, mixc, hash, gnd } = K2;
const def = (id, fw, fh, top, fn) => def0(id, fw, fh, top, (m, v) => { if (m.rec) return; fn(m, v); });   // organisch: kein Rückwand-Füller in gedrehten Ansichten
const TAU = Math.PI * 2;
const ERDE = lin('#4e3624'), ERDE2 = lin('#6a4a30'), HOLZ = lin('#a47a4c'), HOLZD = lin('#6e5234'), HOLZH = lin('#c79d66'), SCHNUR = lin('#e8dcc0'), BAND = lin('#d8322a'), BAND2 = lin('#a8221c');
const RINDE = lin('#5a4230'), RINDE2 = lin('#3e2e22'), BIRKE = lin('#ece8da'), BIRKEK = lin('#2e2a26'), EISEN = lin('#2e3238'), EISEN2 = lin('#4a4f58');
const laub = (c1, c2, c3, s) => (o, t, p, X, Y, Z) => { if (WART.K2.hd.fein()) return WART.K2.hd.laub(o, X, Y, Z, s, c1, c2, c3, 0.45, 0.84); const n = hash(Math.floor(X * 2), Math.floor(Y * 2 + Z * 2), s), n2 = hash(Math.floor(Z * 2), Math.floor(X * 2 + Y), s + 1);
  o.c = mulc(n > 0.84 ? c3 : n > 0.45 ? c2 : c1, 0.74 + n2 * 0.32 + (p < 1.2 ? 0.12 : 0)); o.sp = 0.06; o.dn = [(n - 0.5) * 0.9, (n2 - 0.5) * 0.9, 0]; };
const rinde = (c, s) => (o, t, k) => { const n = hash(Math.floor(t * 3), Math.floor(k * 9), s); o.c = mulc(c, 0.78 + n * 0.4); o.sp = 0.05; };
const birkeM = (o, t, k) => { const n = hash(Math.floor(t * 3), Math.floor(k * 14), 8801); o.c = n < 0.2 ? BIRKEK : mulc(BIRKE, 0.86 + n * 0.16); o.sp = 0.1; };
// Baumscheibe: frisch gelockerte Erde (Setzling) bzw. Mulch-Kranz mit Rasenrand
function scheibe(m, x, y, r, frisch, s) { gnd(m, x - r - 1, y - r - 1, x + r + 1, y + r + 1, (o, u, v, X, Y) => { const d = Math.hypot(X - x, Y - y), n = hash(Math.floor(X * 2), Math.floor(Y * 2), s); if (d > r + (n - 0.5) * 0.8) { o.skip = true; return; }
  o.c = mulc(d > r - 0.8 ? ERDE2 : frisch ? (n > 0.7 ? ERDE2 : ERDE) : (n > 0.6 ? lin('#7a5a3a') : lin('#5e4430')), 0.86 + n * 0.24); o.sp = 0.04; }); }
// Holztäfelchen am Fuß: kleiner Pfosten, schräges Brettchen mit heller Schrift-Zeile und rotem Punkt (Herz der Nachbarn)
function taefelchen(m, x, y) { m.box(x - 0.4, y - 0.4, 0, x + 0.4, y + 0.4, 2.4, o => { o.c = HOLZD; o.sp = 0.05; });
  m.box(x - 1.6, y - 0.2, 2.2, x + 1.6, y + 0.4, 3.8, (o, u, v) => { o.c = HOLZH; o.sp = 0.08; if (v > 0.5 && v < 1.1 && u > 0.5 && u < 2.7) o.c = mulc(lin('#f4ead0'), 0.95); if (Math.hypot(u - 2.6, v - 0.8) < 0.4) o.c = BAND; }, o => { o.c = mulc(HOLZH, 1.08); }); }
// Stützpfahl mit Bindeschnur und roter Schleife (Geschenk)
function pfahl(m, x, y, h, bx, by, bz) { m.tube([x, y, 0], [x, y, h], 0.42, o => { o.c = mulc(HOLZ, 0.9); o.sp = 0.04; }); m.ell(x, y, h, 0.46, 0.46, 0.25, o => { o.c = HOLZH; });
  m.rod([x, y, bz], [bx, by, bz - 0.2], 0.22, o => { o.c = SCHNUR; });
  for (const s of [-1, 1]) m.ell(x + s * 0.55, y - s * 0.15, bz + 0.4, 0.55, 0.32, 0.42, o => { o.c = s > 0 ? BAND : mulc(BAND, 0.9); o.sp = 0.3; });
  m.ell(x, y, bz + 0.38, 0.26, 0.26, 0.26, o => { o.c = BAND2; });
  for (const s of [-1, 1]) m.rod([x + s * 0.12, y, bz + 0.25], [x + s * 0.45, y + 0.25, bz - 0.9], 0.16, o => { o.c = BAND; o.sp = 0.3; }); }
// ---------- vier Baumarten ----------
// g = Größe 1–4 (Stufe), s = Saat
function nebelkiefer(m, x, y, g, s) { const H = [6, 10, 14.5, 18.5][g - 1], r = [2.1, 3.4, 4.6, 5.7][g - 1];
  m.tube([x, y, 0], [x, y, H * 0.7], [0.22, 0.42, 0.66, 0.9][g - 1], rinde(RINDE, s));
  const n = [2, 3, 3, 4][g - 1], D1 = lin('#0c2422'), D2 = lin('#22504a'), D3 = lin('#3f7a66'), F = lin('#b4d4cc');   // dunkles Blaugrün, Zweigspitzen im Nebel bereift
  const z0 = H * 0.1, step = (H - z0) / (n + 0.5);
  for (let k = 0; k < n; k++) { const q = k / n, zb = z0 + k * step, rr = r * (1 - q * 0.7) + 0.5, th = step * 1.18;   // jede Etage ein hängender Kegel, die nächste sitzt darauf
    m.cone(x, y, rr, rr * 0.3, zb, th, (o, t, p, X, Y, Z) => { const h = hash(Math.floor(X * 2.2), Math.floor(Y * 2.2 + Z * 2), s + k), a = Math.atan2(Y - y, X - x), zack = hash(Math.floor(a * 6 + k * 3), k, s + 3), lo = (Z - zb) / th;
      const du = Z - zb, ob = zb + step - Z; if (du < 0.6 && h > 0.4 + zack * 0.4) { o.skip = true; return; }   // ausgefranster Saum
      o.c = mulc(du < 0.9 ? (h > 0.5 ? F : D3) : (k < n - 1 && ob > -0.2 && ob < 1.2) ? D1 : du < 2 ? (h > 0.45 ? D3 : D2) : D2, 0.84 + h * 0.24); o.sp = 0.05; o.dn = [(h - 0.5) * 0.9, (zack - 0.5) * 0.6, 0]; }); }   // Saum hell/bereift, darüber im Schatten der nächsten Etage dunkel
  m.cone(x, y, 0.9, 0.08, z0 + n * step, step * 1.2, o => { o.c = D3; }); }
function birke(m, x, y, g, s) { const H = [6, 10, 14.5, 18][g - 1], w = [0.25, 0.4, 0.6, 0.8][g - 1];
  m.tube([x, y, 0], [x + 0.3, y - 0.2, H * 0.8], w, birkeM); if (g >= 3) m.tube([x + 0.1, y, H * 0.45], [x - 2.2, y + 1, H * 0.78], w * 0.55, birkeM);
  const C1 = lin('#5e9a3a'), C2 = lin('#82bc4c'), C3 = lin('#b8dc6c'), sc = [0.6, 0.8, 1, 1.2][g - 1];
  const bl = [[0, 0, 0.62, 2.4], [-1.4, 0.8, 0.5, 1.8], [1.3, -0.5, 0.56, 1.9], [0.3, 0.6, 0.8, 1.7], [-0.4, -0.8, 0.92, 1.3]];
  for (const [dx, dy, dz, r] of bl) m.ell(x + dx * sc * 1.6, y + dy * sc * 1.6, H * dz + 1, r * sc * 1.25, r * sc * 1.25, r * sc * 1.5, laub(C1, C2, C3, s)); }
function weissdorn(m, x, y, g, s) { const H = [5, 7.6, 10, 12.5][g - 1], sc = [0.62, 0.84, 1.05, 1.3][g - 1];
  m.tube([x, y, 0], [x - 0.6 * sc, y + 0.3, H * 0.45], [0.22, 0.36, 0.55, 0.75][g - 1], rinde(RINDE2, s)); if (g >= 2) m.tube([x - 0.4 * sc, y + 0.2, H * 0.35], [x + 1.6 * sc, y - 0.6, H * 0.6], 0.3 * sc, rinde(RINDE2, s + 1));
  const bl = [[0, 0, 1, 3.2], [-2.2, 1, 0.82, 2.4], [2.1, -0.8, 0.86, 2.5], [0.6, 1.9, 0.78, 2.1], [-0.8, -1.8, 0.95, 2.2]], G1 = lin('#2f5a2a'), G2 = lin('#447a34'), G3 = lin('#6a9a44');
  for (const [dx, dy, dz, r] of bl) m.ell(x + dx * sc, y + dy * sc, H * dz * 0.92, r * sc, r * sc, r * sc * 0.8, (o, t, p, X, Y, Z) => { laub(G1, G2, G3, s)(o, t, p, X, Y, Z); const h = hash(Math.floor(X * 2.5), Math.floor(Y * 2.5 + Z * 2), s + 7);
    if (p < 1.3 && h > 0.8) { o.c = h > 0.93 ? lin('#c8282a') : mulc(lin('#fbf6ee'), 0.96); o.sp = 0.2; } }); }   // weiße Blüten, rote Mehlbeeren
function eberesche(m, x, y, g, s) { const H = [5.6, 9.4, 13, 16][g - 1], sc = [0.6, 0.82, 1, 1.2][g - 1];
  m.tube([x, y, 0], [x + 0.2, y, H * 0.62], [0.24, 0.38, 0.55, 0.74][g - 1], rinde(lin('#6e6258'), s));
  const bl = [[0, 0, 1, 3], [-2, 1, 0.84, 2.2], [2, -0.8, 0.88, 2.3], [0.4, 1.8, 0.8, 2], [-0.6, -1.7, 1.02, 2]], G1 = lin('#3a6a2c'), G2 = lin('#58903a'), G3 = lin('#86b44c');
  for (const [dx, dy, dz, r] of bl) m.ell(x + dx * sc, y + dy * sc, H * dz * 0.95, r * sc, r * sc, r * sc * 0.78, laub(G1, G2, G3, s));
  if (g >= 2) for (let k = 0; k < 4 + g * 3; k++) { const b = bl[k % bl.length], a = k * 2.39 + s, r = b[3] * sc * 0.9;   // Beerendolden
    const el = -0.2 + hash(k, 3, s) * 1.1, X = x + b[0] * sc + Math.cos(a) * Math.cos(el) * r * 0.92, Y = y + b[1] * sc + Math.sin(a) * Math.cos(el) * r * 0.92, Z = H * b[2] * 0.95 + Math.sin(el) * r * 0.78 * 0.92;   // über die ganze Krone verteilt
    for (const [dx, dy, dz] of [[0, 0, 0], [0.5, 0.2, -0.3], [-0.4, 0.3, -0.35], [0.1, -0.4, -0.45]]) m.ell(X + dx, Y + dy, Z + dz, 0.38, 0.38, 0.38, o => { o.c = k % 3 ? lin('#e0501e') : lin('#f07a24'); o.sp = 0.45; }); } }
const ART = [nebelkiefer, birke, weissdorn, eberesche];
for (let g = 1; g <= 4; g++) {
  const fn = (m, v) => { const sp = v & 3, x = 8, y = 8.6, s = 8810 + sp * 7 + g;
    scheibe(m, x, y, [2.4, 3, 3.6, 4.2][g - 1], g === 1, s);
    if (g === 4) for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.4; m.rod([x, y, 0.6], [x + Math.cos(a) * 3, y + Math.sin(a) * 3, 0.05], 0.45, rinde(RINDE, s + k)); }   // Wurzelanläufe
    ART[sp](m, x, y, g, s);
    if (g <= 2) pfahl(m, x + 1.3, y + 1.1, g === 1 ? 4.2 : 6, x + 0.2, y + 0.1, g === 1 ? 2.2 : 3.2);
    taefelchen(m, x - 2.6, y + 2.9);
    if (g === 1) for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.5; m.ell(x + Math.cos(a) * 2.2, y + Math.sin(a) * 2.2, 0.35, 0.55, 0.5, 0.35, o => { o.c = mulc(lin('#9a948a'), 0.9 + k * 0.06); o.sp = 0.2; }); }   // Steinchen am Rand
  };
  def('talbaum' + g, 1, 1, [20, 32, 44, 52][g - 1], fn); if (g === 1) def('talbaum', 1, 1, 20, fn);
}
// ---------- Laternen-Girlande ----------
const LCOL = [[lin('#d8402a'), lin('#f0c82c'), lin('#f08a2a')], [lin('#e05a8a'), lin('#f4d86a'), lin('#6aa8e0')], [lin('#d8402a'), lin('#f4efe0'), lin('#3a8a5a')], [lin('#f08a2a'), lin('#c8342c'), lin('#f4d86a')]];
function laterne(m, x, y, z, c, r) { r = r || 1;
  m.rod([x, y, z + 1.5 * r], [x, y, z + 1.95 * r], 0.12, o => { o.c = SCHNUR; });
  m.ell(x, y, z + 1.55 * r, 0.55 * r, 0.55 * r, 0.16, o => { o.c = EISEN2; o.sp = 0.4; });
  m.ell(x, y, z + 0.7 * r, 1.05 * r, 1.05 * r, 0.95 * r, (o, t, p, X, Y, Z) => { const rip = Math.abs(((Z - z) * 3.2) % 1 - 0.5) < 0.12; o.c = rip ? mulc(c, 0.72) : c; o.e = E(c, rip ? 1.4 : 2.6); o.sp = 0.2; o.bias = 0.3; });
  m.ell(x, y, z - 0.1 * r, 0.5 * r, 0.5 * r, 0.14, o => { o.c = EISEN2; });
  m.light(x, y, z + 0.7 * r, 34, c, 0.7, 'lamp'); }
function haengen(a, b, t, durch) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - Math.sin(t * Math.PI) * durch]; }
for (let g = 1; g <= 4; g++) {
  const fn = (m, v) => { const cols = LCOL[v & 3], y = 8.4, x0 = 1.6, x1 = 14.4, H = [10, 11, 12, 13][g - 1], durch = [2.6, 2.4, 2.2, 2][g - 1], n = [3, 5, 7, 9][g - 1];
    // Pfosten: 1–2 Holz mit Querholz, 3 Holz mit Eisenhaken und Steinsockel, 4 Eisenbogen mit Schnörkeln
    for (const x of [x0, x1]) {
      if (g >= 3) m.box(x - 1, y - 1, 0, x + 1, y + 1, 1.2, (o, u, vv) => { const h = hash(Math.floor(u * 2), Math.floor(vv * 2), 8830); o.c = mulc(lin('#a8a296'), 0.82 + h * 0.25); o.sp = 0.1; });
      if (g === 4) m.tube([x, y, 0.8], [x, y, H], 0.42, o => { o.c = EISEN; o.sp = 0.5; o.sh = 30; });
      else m.box(x - 0.5, y - 0.5, g >= 3 ? 1.2 : 0, x + 0.5, y + 0.5, H, (o, u, vv) => { const n2 = hash(Math.floor(u * 3), Math.floor(vv * 1.5), 8831); o.c = mulc(HOLZ, 0.8 + n2 * 0.3); o.sp = 0.05; }, o => { o.c = HOLZH; });
      m.ell(x, y, H + 0.3, 0.7, 0.7, 0.55, o => { o.c = g === 4 ? lin('#c8a046') : HOLZD; o.sp = g === 4 ? 0.6 : 0.1; });
      if (g <= 2) m.rod([x - 0.2, y, H - 1.4], [x + (x === x0 ? 1.6 : -1.6), y, H - 0.4], 0.28, o => { o.c = HOLZD; });   // Kopfband
    }
    if (g === 4) { for (let k = 0; k <= 24; k++) { const t = k / 24, X = x0 + (x1 - x0) * t, Z = H + Math.sin(t * Math.PI) * 2.6; m.ell(X, y, Z, 0.36, 0.36, 0.36, o => { o.c = EISEN; o.sp = 0.5; }); }   // Bogen
      for (const s of [-1, 1]) for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, X = 8 + s * 3.4 + Math.cos(a) * 1.2, Z = H + 2.2 + Math.sin(a) * 1.0; m.ell(X, y, Z, 0.22, 0.22, 0.22, o => { o.c = EISEN2; }); } }   // Schnörkel
    const A = [x0 + 0.4, y, H - 0.8], B = [x1 - 0.4, y, H - 0.8];
    for (let k = 0; k <= 40; k++) { const q = haengen(A, B, k / 40, durch); m.ell(q[0], q[1], q[2], 0.17, 0.17, 0.17, o => { o.c = SCHNUR; }); }   // Leine
    if (g >= 3) { const A2 = [x0 + 0.4, y, H - 2.2], B2 = [x1 - 0.4, y, H - 2.2], WC = [lin('#d8402a'), lin('#f4d86a'), lin('#3a7ac8'), lin('#f4efe0'), lin('#3a8a5a')];   // Wimpel-Leine darunter
      for (let k = 0; k <= 30; k++) { const q = haengen(A2, B2, k / 30, durch * 0.8); m.ell(q[0], q[1], q[2], 0.12, 0.12, 0.12, o => { o.c = SCHNUR; }); }
      for (let k = 1; k < 12; k++) { const q = haengen(A2, B2, k / 12, durch * 0.8), c = WC[k % WC.length];
        for (let j = 0; j < 4; j++) for (let i = -2 + j * 0.5; i <= 2 - j * 0.5; i += m.h5) for (const ny of [1, -1]) { const o = m.reset(); o.c = mulc(c, ny > 0 ? 1 : 0.8); o.sp = 0.1; m.put(q[0] + i * 0.32, q[1], q[2] - 0.2 - j * 0.42, 0, ny, 0); }
      } }
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, q = haengen(A, B, t, durch), c = cols[k % cols.length]; laterne(m, q[0], q[1] + 0.1, q[2] - 2.1, c, g >= 3 && k % 2 ? 0.8 : 1); }
  };
  def('girlande' + g, 1, 1, [28, 30, 32, 36][g - 1], fn); if (g === 1) def('girlande', 1, 1, 28, fn);
}
})(typeof window !== 'undefined' ? window : globalThis);
