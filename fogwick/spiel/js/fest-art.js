// fest-art.js – 29-FEST: Grafik der Kalender-Feste (Etappe 1), echte 3D-Punktmodelle über das Bau-Werkzeug window.WART.K2
// (gleiches Licht, gleiche Schatten-Seiten, gleiche Nacht wie Häuser und Autos). Wird von js/feste.js über render.js-Haken gezeichnet.
//  fest_tanne      2×2  Frostlight-Tanne aufrecht. v = Größe (0 Hugos kleine, 1 große, 2 große mit Lichterketten) | Lichter an << 2 | Schnee << 3 | Pakete << 4 (34-KRAFT)
//  fest_tanne_auf  4×4  dieselbe Tanne beim Aufstellen (liegt auf dem Platz → halb → fast). v = Größe | Neigung (0 liegt, 1 35°, 2 65°) << 2 | Schnee << 4
//  fest_bude       1×1  Holzbude am Platz. v = Art (0 Punsch, 1 Lebkuchen & Kugeln) | Schnee << 1 | Licht << 2
//  fest_mast       1×1  Holzmast für die Lichterketten (Tannengirlande, Messinglaterne). v = Schnee | Licht << 1
//  fest_schatten   2×2  weicher Bodenschatten unter der Tanne (wird halb durchsichtig gelegt). v = Größe
// Nichts wird gespiegelt, alles von vorn gebaut; die Kamera sieht die +X- und +Y-Seiten. Lichter (Birnchen) sind Leuchtpunkte im Modell;
// das Funkeln und das Hochlaufen der Lichter macht feste.js mit FESTART.birnen(größe) (gleiche Liste, gleiche Lage wie im Modell).
(function (root) {
'use strict';
const WA = root.WART, K2 = WA && WA.K2; if (!K2) { if (root.console) console.warn('fest-art: WART.K2 fehlt'); return; }
const { def, lin, mulc, mixc, hash } = K2, E = (c, k) => mulc(c, k);
const C = {
  nadel: lin('#1f4a2c'), nadel2: lin('#2a5e36'), nadel3: lin('#3f7a42'), nadelD: lin('#14321e'), stamm: lin('#5a3c26'), stammD: lin('#3e2818'),
  schnee: lin('#eef2f6'), schneeB: lin('#c8d4e2'), holz: lin('#a8784a'), holzD: lin('#6e4a2a'), holzH: lin('#c8965c'), dach: lin('#5a3424'), dachD: lin('#3e2218'),
  rot: lin('#c8302c'), rotD: lin('#8a1c1a'), gold: lin('#e0b448'), goldH: lin('#ffe08a'), blau: lin('#2a4a9a'), silber: lin('#d2d9df'), gruen: lin('#2f7a44'),
  papier: lin('#f4e6b0'), papierD: lin('#d8c080'), warm: lin('#ffad5e'), weiss: lin('#fff3d6'), kupfer: lin('#c0703a'), kupferD: lin('#7a4220'), braun: lin('#8a5228'), creme: lin('#f6ecd2'),
  stroh: lin('#d8b860'), seil: lin('#9a8456'), dunkel: lin('#1a1410'), eisen: lin('#3a3a40'),
};
// Birnchen-Farben (80er: bunte Glühbirnchen, dazwischen warmweiß) – an: kräftig leuchtend, aus: farbiges Glas ohne Licht
const BIRNE = [lin('#ffe6a8'), lin('#ff9a3a'), lin('#e8402e'), lin('#3fae5a'), lin('#4a7ae8'), lin('#ffe6a8')], BIRNE_HEX = ['#ffe6a8', '#ffa040', '#ff5038', '#58d070', '#6a9aff', '#ffe6a8'];
// Größen: H Höhe, R Radius unten, n Etagen, zb Stammhöhe, w Windungen der Lichterkette
const GR = [{ H: 28, R: 6.4, n: 4, zb: 5.2, w: 3, sc: 0.62 }, { H: 60, R: 12.6, n: 7, zb: 5.5, w: 5, sc: 1 }, { H: 60, R: 12.6, n: 7, zb: 5.5, w: 5, sc: 1 }];
function spitze(g) { const t = g.n - 1, z0 = g.zb + t * (g.H - g.zb) / g.n * 0.92, r = g.R * (1 - t / (g.n + 0.4)); return z0 + r * 1.45; }
function huelle(g, z) {   // Radius der Tanne in Höhe z (Etagen überlappen)
  let r = 0; const n = g.n, top = g.H; for (let t = 0; t < n; t++) { const z0 = g.zb + t * (top - g.zb) / n * 0.92, rr = g.R * (1 - t / (n + 0.4)), h = rr * 1.45; if (z < z0 || z > z0 + h) continue; const q = rr * (1 - (z - z0) / h); if (q > r) r = q; } return r; }
// Birnchen-Liste in Modell-Koordinaten (Tanne steht bei 16/16): [x, y, z, Farbe, nx, ny]
const BL = {};
function birnen(size) { if (BL[size]) return BL[size]; const g = GR[size], out = [], ketten = size === 2 ? 2 : 1;
  for (let k = 0; k < ketten; k++) { const ph = k * Math.PI, w = g.w + k; let last = null;
    for (let u = 0.02; u <= 0.97; u += 0.0025) { const z = g.zb + 1.5 + u * (g.H - g.zb - 3), a = u * w * Math.PI * 2 + ph, r = huelle(g, z) * 0.93 + 0.25; if (r < 0.8) continue;
      const x = 16 + Math.cos(a) * r, y = 16 + Math.sin(a) * r; if (last && Math.hypot(x - last[0], y - last[1], z - last[2]) < (size ? 3.1 : 2.5)) continue; last = [x, y, z];
      out.push([x, y, z, out.length % BIRNE.length, Math.cos(a), Math.sin(a)]); } }
  return BL[size] = out; }
// ---------- eigene Grundformen über eine Abbildung P (für die geneigte Tanne) ----------
function mk(m, f) { const o = m.o; return (x, y, z, nx, ny, nz) => { const q = f ? f(x, y, z, nx, ny, nz) : [x, y, z, nx, ny, nz]; m.put(q[0], q[1], q[2], q[3], q[4], q[5]); }; }
function kugel(m, P, cx, cy, cz, r, mat) { const st = 0.42 / Math.max(r, 0.6); for (let p = 0; p <= Math.PI + 1e-6; p += st) for (let t = 0; t < Math.PI * 2; t += st / Math.max(0.2, Math.sin(p))) { const nx = Math.cos(t) * Math.sin(p), ny = Math.sin(t) * Math.sin(p), nz = Math.cos(p); const o = m.reset(); mat(o, nx, ny, nz); P(cx + nx * r, cy + ny * r, cz + nz * r, nx, ny, nz); } }
function zyl(m, P, cx, cy, r, z0, z1, mat, cap) { const nt = Math.ceil(2 * Math.PI * r / 0.42) + 4; for (let b = 0; b < nt; b++) { const t = b / nt * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); for (let z = z0; z <= z1 + 1e-6; z += 0.5) { const o = m.reset(); mat(o, t, z - z0, c, s); P(cx + c * r, cy + s * r, z, c, s, 0); } }
  if (cap) for (let y = -r; y <= r; y += 0.5) for (let x = -r; x <= r; x += 0.5) if (x * x + y * y <= r * r) { const o = m.reset(); cap(o, x, y); P(cx + x, cy + y, z1, 0, 0, 1); } }
// Papierstern (das Kind aus dem Film hat ihn gebastelt – zu klein für die Spitze, er bleibt trotzdem)
function stern(m, P, cx, cy, cz, R, an) { const ins = (u, v) => { const a = Math.atan2(v, u), d = Math.hypot(u, v), k = (((a / (Math.PI * 2 / 5)) % 1) + 1) % 1, rr = R * (0.45 + 0.55 * Math.abs(k - 0.5) * 2); return d <= rr; };
  const ux = 0.7071, uy = -0.7071; for (let u = -R; u <= R; u += 0.25) for (let v = -R; v <= R; v += 0.25) { if (!ins(u, v - R * 0.05)) continue; const o = m.reset(); const e = Math.hypot(u, v) / R; o.c = e > 0.8 ? C.papierD : C.papier; o.sp = 0.1; o.fine = true; if (an) o.e = E(C.goldH, 0.5 + (1 - e) * 0.9); o.bias = 0.6; P(cx + u * ux, cy + u * uy, cz + v, 0.7071, 0.7071, 0.1); } }
// ---------- Tanne ----------
function tanne(m, P, size, an, sn, nurAufrecht) { const g = GR[size], sc = g.sc;
  // Stamm
  zyl(m, P, 16, 16, 1.1 + sc * 0.5, 0, g.zb + 4, (o, t, z) => { o.c = mulc(hash(Math.floor(t * 4), Math.floor(z), 7) > 0.5 ? C.stamm : C.stammD, 0.85 + hash(Math.floor(t * 3), Math.floor(z * 2), 3) * 0.3); o.sp = 0.04; });
  // Fuß: kleine Tanne im Holzbottich mit rotem Band, große auf einem Holzkreuz mit Strohkranz
  if (nurAufrecht) {
    if (size === 0) { zyl(m, P, 16, 16, 3.4, 0, 4.2, (o, t, z) => { const st = Math.floor(t * 3.4 / 1.2) % 2; o.c = z > 2.6 && z < 3.4 ? C.rot : mulc(st ? C.holz : C.holzD, 0.9 + hash(Math.floor(t * 6), Math.floor(z * 2), 5) * 0.2); o.sp = 0.06; if (z > 2.6 && z < 3.4) o.sp = 0.2; }, o => { o.c = C.stroh; if (sn) o.c = C.schnee; }); }
    else { for (const [dx, dy] of [[1, 0], [0, 1]]) for (let k = -7; k <= 7; k += 0.5) for (let z = 0; z <= 1.6; z += 0.5) { const o = m.reset(); o.c = mulc(C.holzD, 0.85 + hash(k * 2 | 0, z * 2 | 0, dx) * 0.25); P(16 + dx * k, 16 + dy * k, z, dx ? 0 : 1, dx ? 1 : 0, 0.2); }
      for (let t = 0; t < Math.PI * 2; t += 0.08) for (let rr = 2.4; rr <= 4.2; rr += 0.45) { const o = m.reset(); const n = hash(Math.floor(t * 9), Math.floor(rr * 3), 11); o.c = sn && n > 0.35 ? C.schnee : mulc(n > 0.5 ? C.stroh : mulc(C.stroh, 0.75), 0.85 + n * 0.3); P(16 + Math.cos(t) * rr, 16 + Math.sin(t) * rr, 1.6 + (n * 0.7), Math.cos(t) * 0.3, Math.sin(t) * 0.3, 1); }
      // Geschenke am Fuß (rot, grün, creme mit Schleifen)
      for (const [x, y, w, d, h, c, b] of [[20.5, 21, 3.2, 3.2, 2.6, C.rot, C.gold], [22.6, 15.4, 2.6, 2.8, 2, C.gruen, C.rot], [14.2, 22.2, 3, 2.4, 2.2, C.creme, C.rot], [11.8, 19.6, 2.2, 2.2, 3, C.blau, C.silber]]) {
        const mat = (o, u, v) => { const bx = Math.abs(u - w / 2) < 0.5 || Math.abs(v - d / 2) < 0.5; o.c = bx ? b : c; o.sp = bx ? 0.4 : 0.12; if (sn && !bx && hash(u * 2 | 0, v * 2 | 0, 9) > 0.6) o.c = C.schnee; };
        for (let u = 0; u <= w + 1e-6; u += 0.5) for (let z = 0; z <= h + 1e-6; z += 0.5) { const o = m.reset(); const bx = Math.abs(u - w / 2) < 0.5 || (z > h - 0.6 && false); o.c = bx ? b : c; o.sp = 0.12; P(x + u, y + d, z, 0, 1, 0); }
        for (let v = 0; v <= d + 1e-6; v += 0.5) for (let z = 0; z <= h + 1e-6; z += 0.5) { const o = m.reset(); const bx = Math.abs(v - d / 2) < 0.5; o.c = bx ? b : mulc(c, 0.92); o.sp = 0.12; P(x + w, y + v, z, 1, 0, 0); }
        for (let u = 0; u <= w + 1e-6; u += 0.5) for (let v = 0; v <= d + 1e-6; v += 0.5) { const o = m.reset(); mat(o, u, v); P(x + u, y + v, h, 0, 0, 1); }
        kugel(m, P, x + w / 2, y + d / 2, h + 0.5, 0.6, o => { o.c = b; o.sp = 0.4; }); } } }
  // Etagen aus Nadelzweigen: Ränder hängen leicht durch, Zweigspitzen heller, oben Schnee
  for (let t = 0; t < g.n; t++) { const z0 = g.zb + t * (g.H - g.zb) / g.n * 0.92, r = g.R * (1 - t / (g.n + 0.4)), h = r * 1.45, nt = Math.ceil(2 * Math.PI * r / 0.42) + 6, sl = r / h;
    for (let b = 0; b < nt; b++) { const a = b / nt * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); if (c + s < -0.55) continue; const zw = 0.86 + 0.14 * hash(Math.floor(a * r / 1.6), t, 21) + 0.06 * Math.sin(a * 7 + t);
      for (let z = 0; z <= h + 1e-6; z += 0.45) { const k = z / h, rr = r * (1 - k) * (k < 0.25 ? zw : 1), droop = k < 0.12 ? (0.12 - k) * 4 * (1 - zw) * 6 : 0; if (rr < 0.25) continue;
        const X = 16 + c * rr, Y = 16 + s * rr, Z = z0 + z - droop, nd = hash(Math.floor(X * 2), Math.floor(Z * 2), 31 + t + Math.floor(Y * 2) * 3);
        if (k < 0.1 && nd < 0.35) continue;   // ausgefranster Rand
        const o = m.reset(); o.c = mulc(nd > 0.94 ? C.nadel3 : nd > 0.6 ? C.nadel2 : nd < 0.12 ? C.nadelD : C.nadel, 0.74 + nd * 0.46 + (1 - k) * 0.08); if (k < 0.16 && nd > 0.72) o.c = C.nadel3;
        if (sn && nd > 0.46 && k > 0.18 && k < 0.8 && ((z * 2.2 + nd * 3) % 3) < 1.3) { o.c = mulc(C.schnee, 0.9 + nd * 0.1); o.sp = 0.2; }
        o.sp = o.sp || 0.04; o.dn = [(nd - 0.5) * 0.5, (hash(Math.floor(Y * 2), Math.floor(Z * 2), 77 + t) - 0.5) * 0.5, 0.15]; P(X, Y, Z, c, s, sl); } } }
  // Kugeln (rot, gold, blau, silber) am unteren Rand jeder Etage
  if (nurAufrecht) { const KC = [C.rot, C.gold, C.blau, C.silber, C.rot, C.gold]; let i = 0;
    for (let t = 0; t < g.n; t++) { const z0 = g.zb + t * (g.H - g.zb) / g.n * 0.92, r = g.R * (1 - t / (g.n + 0.4)), nk = Math.max(3, Math.round(r * 0.9));
      for (let q = 0; q < nk; q++) { const a = (q + 0.5 * (t & 1)) / nk * Math.PI * 2 + t * 0.7, c = Math.cos(a), s = Math.sin(a); if (c + s < -0.2) continue; const f = 0.16 + 0.12 * hash(q, t, 5), rr = r * (1 - f) + 0.35, col = KC[(i++) % KC.length], kr = size ? 0.95 : 0.68;
        kugel(m, P, 16 + c * rr, 16 + s * rr, z0 + f * r * 1.45 - kr * 0.6, kr, (o, nx, ny, nz) => { o.c = col; o.sp = 0.85; o.sh = 50; o.bias = 0.4; if (nx * 0.5 + ny * 0.3 + nz * 0.8 > 0.75) o.c = mixc(col, [1, 1, 1], 0.55); }); } } }
  // Lichterkette (Birnchen + dunkles Kabel)
  if (nurAufrecht) for (const [x, y, z, ci, nx, ny] of birnen(size)) { if (nx + ny < -0.45) continue; const col = BIRNE[ci];
    kugel(m, P, x, y, z, size ? 0.58 : 0.48, o => { o.c = an ? mixc(col, [1, 1, 1], 0.35) : mixc(mulc(col, 0.5), C.nadelD, 0.45); o.e = an ? E(col, 2) : null; o.sp = 0.6; o.bias = 0.9; o.fine = true; }); }
  // Papierstern auf der Spitze
  if (nurAufrecht) stern(m, P, 16.3, 16.3, spitze(g) + (size ? 1.4 : 1.1), size ? 2.4 : 1.8, an);
  else { const o = m.reset(); void o; }
}
// 34-KRAFT: Pakete der Spielzeugfabrik rund um die Tanne (Bit 4): [x, y, Breite, Tiefe, Höhe, Sockel-Höhe, Papier, Band, Muster 0 glatt | 1 Streifen | 2 Punkte | 3 Karo]
const PAP = { tk: lin('#2aa8a0'), li: lin('#7a4ab8'), ro: lin('#f07aa8'), ge: lin('#f0bc30'), hb: lin('#7ac0e8'), ap: lin('#8cc04a') };
const PAKETE = [
  [[18.6, 20.4, 3.6, 3.4, 3.4, 0, C.rot, C.gold, 0], [22.4, 17.6, 3, 3.2, 2.4, 0, PAP.tk, C.creme, 1], [14.6, 22.4, 3, 2.8, 4, 0, PAP.li, C.goldH, 2], [22.6, 21.6, 2.8, 2.6, 2, 0, PAP.ge, C.rot, 0], [19.2, 21, 2.2, 2, 1.8, 3.4, PAP.hb, C.weiss, 0], [18.6, 25, 3.4, 2.2, 1.8, 0, C.creme, C.gruen, 3], [23.4, 13.6, 2.4, 2.6, 3.2, 0, PAP.ro, C.weiss, 0]],
  [[24.2, 21.8, 4.6, 4.2, 4.4, 0, PAP.tk, C.creme, 1], [19, 25.2, 4.8, 3.6, 3, 0, PAP.ge, C.rot, 0], [27, 15.6, 3.6, 4.4, 3.4, 0, PAP.li, C.goldH, 2], [13.6, 25.8, 3.8, 3.6, 5.4, 0, C.rot, C.gold, 0], [25, 22.4, 2.8, 2.6, 2.4, 4.4, PAP.ro, C.weiss, 0], [24.6, 27.4, 3.4, 2.8, 2, 0, C.creme, C.gruen, 3], [9.4, 24.6, 3.2, 3, 2.4, 0, PAP.hb, C.weiss, 2], [27.4, 10.6, 3, 3.2, 4.8, 0, C.blau, C.silber, 1], [28.8, 21.2, 2.4, 2.6, 2, 0, PAP.ap, C.rot, 0], [18.2, 29.2, 2.6, 2.2, 1.8, 0, PAP.ro, C.goldH, 0]] ];
function paket(m, P, [x, y, w, d, h, z0, c, b, mu], sn) { const st = 0.45, bw = Math.min(0.55, w * 0.16), pap = (o, u, z, f) => { let q = c; if (mu === 1 && Math.floor((u + z) / 0.9) % 2) q = mulc(c, 0.72); else if (mu === 2 && (Math.floor(u / 0.9) + Math.floor(z / 0.9)) % 3 === 0) q = mixc(c, [1, 1, 1], 0.55); else if (mu === 3 && (Math.floor(u / 0.9) % 2) !== (Math.floor(z / 0.9) % 2)) q = mixc(c, C.rot, 0.55); o.c = mulc(q, f); o.sp = 0.14; };
  const band = o => { o.c = b; o.sp = 0.45; o.sh = 30; o.bias = 0.35; };
  for (let u = 0; u <= w + 1e-6; u += st) for (let z = 0; z <= h + 1e-6; z += st) { const o = m.reset(); pap(o, u, z, 1); if (Math.abs(u - w / 2) < bw || Math.abs(z - h * 0.5) < bw * 0.7) band(o); P(x + u, y + d, z0 + z, 0, 1, 0); }
  for (let v = 0; v <= d + 1e-6; v += st) for (let z = 0; z <= h + 1e-6; z += st) { const o = m.reset(); pap(o, v, z, 0.9); if (Math.abs(v - d / 2) < bw || Math.abs(z - h * 0.5) < bw * 0.7) band(o); P(x + w, y + v, z0 + z, 1, 0, 0); }
  for (let u = 0; u <= w + 1e-6; u += st) for (let v = 0; v <= d + 1e-6; v += st) { const o = m.reset(); pap(o, u, v, 1.08); if (sn && hash(Math.floor((x + u) * 2), Math.floor((y + v) * 2), 81) > 0.72) o.c = C.schnee; if (Math.abs(u - w / 2) < bw || Math.abs(v - d / 2) < bw) band(o); P(x + u, y + v, z0 + h, 0, 0, 1); }
  const cx = x + w / 2, cy = y + d / 2, r = Math.min(0.95, w * 0.26); for (const s of [-1, 1]) kugel(m, P, cx + s * r * 0.95, cy - s * r * 0.35, z0 + h + r * 0.75, r * 0.8, o => { o.c = mulc(b, 1.08); o.sp = 0.5; o.bias = 0.7; }); kugel(m, P, cx, cy + 0.2, z0 + h + r * 0.6, r * 0.5, o => { o.c = mulc(b, 0.7); o.bias = 1; }); }   // Schleife: zwei Schlaufen und Knoten
def('fest_tanne', 2, 2, 74, (m, v) => { const size = v & 3, an = (v >> 2) & 1, sn = (v >> 3) & 1, P = mk(m); tanne(m, P, Math.min(2, size), an, sn, true); if (v & 16) for (const q of PAKETE[size ? 1 : 0]) paket(m, P, q, sn); });
// beim Aufstellen: liegt in Richtung −X auf dem Platz (Stamm am Standplatz), Neigung um die Achse durch den Fuß
def('fest_tanne_auf', 4, 4, 74, (m, v) => { const size = Math.min(2, v & 3), tl = (v >> 2) & 3, sn = (v >> 4) & 1, g = GR[size], th = [Math.PI / 2 * 0.96, Math.PI * 0.32, Math.PI * 0.14][Math.min(2, tl)], c = Math.cos(th), s = Math.sin(th), lift = tl === 0 ? g.R * 0.55 : 0;
  const f = (x, y, z, nx, ny, nz) => { const dx = x - 16; return [32 + dx * c - z * s, 32 + (y - 16), dx * s + z * c + lift * (1 - Math.min(1, z / 4) * 0), nx * c - nz * s, ny, nx * s + nz * c]; };
  tanne(m, mk(m, f), size, 0, sn, false);
  // Seile von der Spitze zu den Helfern (straff gezogen), nur beim Aufrichten
  if (tl > 0) { const tip = f(16, 16, g.H * 0.82, 0, 0, 1); for (const [ex, ey] of [[48, 30], [44, 46]]) { const L = Math.hypot(ex - tip[0], ey - tip[1], tip[2] - 6), n = Math.ceil(L / 0.4); for (let i = 0; i <= n; i++) { const k = i / n, o = m.reset(); o.c = C.seil; o.fine = true; m.put(tip[0] + (ex - tip[0]) * k, tip[1] + (ey - tip[1]) * k, tip[2] + (6 - tip[2]) * k - Math.sin(k * Math.PI) * 0.8, 0.5, 0.5, 0.7); } } }
});
// weicher Bodenschatten (halb durchsichtig gelegt)
def('fest_schatten', 2, 2, 4, (m, v) => { const g = GR[Math.min(2, v & 3)], R = g.R * 1.05 + 1, L = g.H * 0.55; for (let y = -R; y <= R; y += 0.5) for (let x = -R; x <= R + L; x += 0.5) { const k = x > 0 ? x / (R + L) : 0, rr = R * (1 - k * 0.85), d = x > 0 ? Math.abs(y) / Math.max(0.5, rr) : Math.hypot(x, y) / R; if (d > 1) continue; const o = m.reset(); o.c = mulc(lin('#10141c'), 0.5 + Math.max(d, k) * 0.5); o.noH = true; m.put(16 + x, 16 + y, 0.05, 0, 0, 1); } });
// ---------- Bude ----------
def('fest_bude', 1, 1, 40, (m, v) => { const art = v & 1, sn = (v >> 1) & 1, li = (v >> 2) & 1, x0 = 2, x1 = 14, y0 = 3.5, y1 = 12.5, zt = 9.5, P = mk(m);
  const planke = (o, u, z) => { const bd = Math.floor(u / 1.5); o.c = mulc(C.holz, 0.84 + hash(bd, 3, 13) * 0.18 + (hash(bd, Math.floor(z / 3), 17) - 0.5) * 0.06); if ((u % 1.5) < 0.5) o.c = mulc(C.holzD, 0.95); if (z < 0.8) o.c = mulc(C.holzD, 0.8); o.sp = 0.05; };
  // Seitenwand (+X) und Rückwand-Kante
  m.wallX(x1, y0, y1, 0, zt, (o, u, z) => planke(o, u, z));
  // Front (+Y): unten Theke, oben Öffnung mit warmem Innenraum
  m.wallY(y1, x0, x1, 0, zt, (o, u, z) => { if (z >= 4.6 && z <= 8.4 && u > 0.8 && u < x1 - x0 - 0.8) { o.c = li ? mixc(C.dunkel, C.warm, 0.35) : C.dunkel; o.e = li ? E(C.warm, 0.55 + 0.25 * hash(u * 2 | 0, z * 2 | 0, 4)) : null; o.bias = -0.2; return; } planke(o, u, z); if (z > 4 && z < 4.6) o.c = C.holzD; });
  // Theke (Brett, vorstehend)
  m.box(x0 - 0.4, y1, 4.2, x1 + 0.4, y1 + 1.6, 4.8, o => { o.c = C.holzH; o.sp = 0.1; }, o => { o.c = sn ? C.schnee : C.holzH; o.sp = 0.1; });
  // Waren auf der Theke
  if (art === 0) { zyl(m, P, 6, y1 + 0.6, 1.5, 4.8, 7.2, (o, t) => { o.c = mulc(C.kupfer, 0.85 + 0.25 * Math.cos(t)); o.sp = 0.8; o.sh = 40; }, o => { o.c = lin('#6a1a1e'); o.e = li ? E(lin('#ff7040'), 0.25) : null; });
    for (const [x, c] of [[9.6, C.rot], [11, C.creme], [12.4, C.rot]]) zyl(m, P, x, y1 + 0.8, 0.55, 4.8, 5.9, o => { o.c = c; o.sp = 0.4; }, o => { o.c = lin('#5a1418'); }); }
  else { for (let i = 0; i < 5; i++) { const x = 3.6 + i * 2.2; for (let u = -0.9; u <= 0.9; u += 0.25) for (let z = -0.9; z <= 0.9; z += 0.25) { const hx = Math.abs(u), inH = z > -0.9 + hx * 0.9 && (z < 0.35 || Math.hypot(hx - 0.45, z - 0.35) < 0.5); if (!inH) continue; const o = m.reset(); const rim = !(z > -0.6 + hx * 0.9 && (z < 0.2 || Math.hypot(hx - 0.45, z - 0.35) < 0.3)); o.c = rim ? C.creme : C.braun; o.fine = true; o.bias = 0.5; P(x + u, y1 + 0.2, 7.6 + z, 0, 1, 0.1); }
      const o = m.reset(); o.c = C.seil; P(x, y1 + 0.2, 8.6, 0, 1, 0); }
    for (const [x, c] of [[4.5, C.rot], [6.2, C.gold], [7.9, C.blau], [9.6, C.silber], [11.3, C.rot]]) kugel(m, P, x, y1 + 0.8, 5.4, 0.62, o => { o.c = c; o.sp = 0.85; o.sh = 50; }); }
  // Satteldach (First entlang X), Schnee auf den Ziegeln
  m.roofX(x0, y0, x1, y1, zt, 4.2, 1.2, (o, u, w, X, Y, Z, f) => { const r = Math.floor(u / 1.1); o.c = mulc(r % 2 ? C.dach : C.dachD, 0.9 + hash(Math.floor(w / 1.6) + r * 5, r, 3) * 0.2); if (sn && f !== 'e' && hash(Math.floor(X * 2), Math.floor(Y * 2), 41) > 0.12) { o.c = mulc(C.schnee, 0.88 + hash(X * 2 | 0, Y * 2 | 0, 7) * 0.12); o.sp = 0.2; } }, (o, u, z) => planke(o, u, z));
  // Schild über der Öffnung (Art: rot = Punsch, grün = Lebkuchen), kleine Messing-Kanten
  m.box(x0 + 2.4, y1 + 0.1, 8.6, x1 - 2.4, y1 + 0.5, 9.4, o => { o.c = art ? C.gruen : C.rotD; }, o => { o.c = C.gold; });
  for (let u = x0 + 3.2; u <= x1 - 3.2; u += 0.5) { const o = m.reset(); o.c = (Math.floor(u * 2) % 3) ? C.creme : (art ? C.gruen : C.rotD); o.fine = true; o.bias = 0.6; m.put(u, y1 + 0.55, 9, 0, 1, 0); }
  // Tannengirlande mit Birnchen an der Traufe
  for (let u = x0 - 0.8; u <= x1 + 0.8; u += 0.5) { const k = (u - x0 + 0.8) / (x1 - x0 + 1.6), sag = Math.sin(k * Math.PI * 2) ** 2 * 0.9; for (const dz of [0, 0.5]) { const o = m.reset(); const n = hash(Math.floor(u * 2), dz * 2, 51); o.c = mulc(n > 0.5 ? C.nadel2 : C.nadel, 0.8 + n * 0.4); o.bias = 0.8; m.put(u, y1 + 1.5, zt - 0.4 - sag - dz, 0, 1, 0.3); } }
  for (let i = 0; i < 7; i++) { const u = x0 - 0.2 + i * (x1 - x0 + 0.4) / 6, k = (u - x0 + 0.8) / (x1 - x0 + 1.6), sag = Math.sin(k * Math.PI * 2) ** 2 * 0.9, col = BIRNE[(i + art * 2) % BIRNE.length]; kugel(m, P, u, y1 + 1.8, zt - 1.3 - sag, 0.42, o => { o.c = li ? mixc(col, [1, 1, 1], 0.3) : mulc(col, 0.55); o.e = li ? E(col, 2.2) : null; o.bias = 1; o.fine = true; }); }
  if (li) m.light(8, y1 + 2, 6, 22, C.warm, 0.5, 'lamp');
});
// ---------- Mast für die Lichterketten ----------
const MAST_Z = 26;
def('fest_mast', 1, 1, 34, (m, v) => { const sn = v & 1, li = (v >> 1) & 1, P = mk(m);
  zyl(m, P, 8, 8, 0.75, 0, MAST_Z, (o, t, z) => { o.c = mulc(C.holzD, 0.85 + hash(Math.floor(t * 3), Math.floor(z), 9) * 0.25); }, o => { o.c = C.holzD; });
  zyl(m, P, 8, 8, 1.6, 0, 1.2, o => { o.c = C.eisen; o.sp = 0.3; }, o => { o.c = sn ? C.schnee : C.eisen; });
  // gewickelte Tannengirlande mit roter Schleife
  for (let z = 2; z < MAST_Z - 2; z += 0.18) { const a = z * 1.1, o = m.reset(), n = hash(Math.floor(z * 4), 0, 61); if (Math.cos(a) + Math.sin(a) < -0.5) continue; o.c = mulc(n > 0.5 ? C.nadel2 : C.nadel, 0.8 + n * 0.4); if (sn && n > 0.72) o.c = C.schnee; P(8 + Math.cos(a) * 1.15, 8 + Math.sin(a) * 1.15, z, Math.cos(a), Math.sin(a), 0.2); }
  for (const s of [-1, 1]) for (let k = 0; k <= 1.6; k += 0.25) { const o = m.reset(); o.c = C.rot; o.sp = 0.3; o.bias = 0.8; m.put(8.8 + k * 0.6, 8.8 + k * 0.6 * s * 0.4, MAST_Z - 3 - k * (s > 0 ? 0.9 : -0.3), 0.7, 0.7, 0); }
  // Messinglaterne oben
  m.box(6.9, 6.9, MAST_Z, 9.1, 9.1, MAST_Z + 2.6, (o, u, z) => { const fr = u < 0.4 || u > 1.8 || z < 0.4 || z > 2.2; o.c = fr ? C.gold : (li ? C.weiss : lin('#b8b090')); o.sp = fr ? 0.7 : 0.6; if (!fr && li) o.e = E(C.warm, 1.8); }, o => { o.c = sn ? C.schnee : C.gold; });
  kugel(m, P, 8, 8, MAST_Z + 3.3, 0.55, o => { o.c = C.gold; o.sp = 0.8; });
  if (li) m.light(8, 8, MAST_Z + 1.3, 30, C.warm, 0.6, 'lamp');
});
root.FESTART = { spitze, birnen, GR, BIRNE_HEX, MAST_Z, huelle, ids: ['fest_tanne', 'fest_tanne_auf', 'fest_bude', 'fest_mast', 'fest_schatten'] };
})(window);
