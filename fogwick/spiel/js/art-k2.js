// Fogwick – Grafik Kapitel 2 (Stil wie world-art.js): Alter Bahnsteig (2×1) und Arthurs Sternwarte (3×3), je 4 Ausbaustufen.
// Nutzt das Bau-Werkzeug window.WART.K2 (Haken am Ende von world-art.js). Kennungen: bahnsteig1..4, sternwarte1..4 (+ Kurzname = Stufe 1).
// Sternwarte: Variante v & 1 = Lampe brennt (nach dem Finale).
(() => {
'use strict';
const K = window.WART && WART.K2; if (!K) { console.warn('art-k2: WART.K2 fehlt'); return; }
const { def, P, C, E, lin, mulc, mixc, hash, fbm, mFlat, gnd, disc, bench, lampGlobe, windowY, doorY, stoneBlocks, slate, Q } = K;
const BRASS = lin('#c8a046'), BRASSD = lin('#8a6a2a'), IRON = lin('#2e3238'), CREAM = lin('#efe3c4'), DOME = lin('#5ea890'), DOMED = lin('#3e8470');
const grass = s => (o, u, v, X, Y) => { const n = fbm(X * 0.2, Y * 0.2, s, 2); o.c = mulc(n > 0.5 ? P.rasen2 : P.rasen, 0.8 + hash(Math.floor(X * 2), Math.floor(Y * 2), s + 1) * 0.35); };
const gravel = s => (o, u, v, X, Y) => { o.c = mulc(mixc(P.kies, P.kies2, hash(Math.floor(X * 2), Math.floor(Y * 2), s)), 0.85 + hash(Math.floor(X), Math.floor(Y), s + 2) * 0.25); };
const stone = s => (o, u, v, X, Y, Z) => stoneBlocks(o, u, v, X, Y, Z, s, 5, 2.5, C.rock, C.rock2);
// Bahnhofsuhr auf einer +Y-Fläche: steht immer auf 21:40
function clock(m, y, x, z, r) {
  m.box(x - r - 0.6, y - 1.2, z - r - 0.6, x + r + 0.6, y, z + r + 0.6, mFlat(IRON), mFlat(IRON));
  const seg = (du, dv, ax, ay, L, w) => { const t = Math.max(0, Math.min(L, du * ax + dv * ay)); return Math.hypot(du - ax * t, dv - ay * t) < w; };
  disc(m, 'y', y + 0.1, x, z, r, (o, d, an, du, dv) => { if (d > r - 0.6) { o.c = BRASS; o.sp = 0.7; o.sh = 40; return; } o.c = CREAM; o.e = E(P.warm, 0.25);
    if (seg(du, dv, -0.866, -0.5, r * 0.8, 0.35) || seg(du, dv, -0.94, 0.34, r * 0.55, 0.45)) { o.c = P.schwarz; o.e = null; }
    else if (d > r - 1.4 && Math.abs(((an + 7) % (Math.PI / 6)) - Math.PI / 12) > Math.PI / 14) { o.c = mulc(CREAM, 0.6); } });
}
function post(m, x, y, h) { m.cyl(x, y, 0.55, 0, h, o => { o.c = IRON; o.sp = 0.4; o.sh = 25; }); m.cyl(x, y, 0.9, 0, 1.2, o => { o.c = IRON; }); }
// ---------- Alter Bahnsteig ----------
function platform(m, v, lv) {
  gnd(m, 0.5, 0.5, 31.5, 15.5, gravel(611));
  m.box(1, 2, 0, 31, 14.5, 2.4, stone(612), (o, u, vv, X, Y) => { o.c = mulc(P.stein, 0.85 + hash(Math.floor(X / 3), Math.floor(Y / 3), 613) * 0.25); if (Y > 13 && Y < 13.8) o.c = P.weiss; });
  const roofX0 = lv >= 3 ? 2 : lv >= 2 ? 6 : 10, roofX1 = lv >= 2 ? 30 : 23, rz = lv >= 2 ? 15 : 13;
  for (let x = roofX0 + 1; x <= roofX1 - 1; x += lv >= 2 ? 9 : 11) post(m, x, 11.5, rz);
  // Dach: Blech in Bahnfarbe, ab Stufe 2 mit Holz-Volant
  m.box(roofX0, 4.5, rz, roofX1, 13.5, rz + 1, o => { o.c = lv >= 2 ? P.zGruen : P.blechD; o.sp = 0.3; }, (o, u, vv, X) => { o.c = mulc(lv >= 2 ? P.zGruen2 : P.blech, (Math.floor(X / 2) % 2) ? 0.92 : 1.04); o.sp = 0.3; });
  if (lv >= 2) Q(m, 'y', 13.6, roofX0, roofX1, rz - 1.8, rz, (o, u, vv) => { if (vv < 0.9 && (u % 2) > 1.2) { o.skip = true; return; } o.c = mulc(CREAM, 0.95); o.bias = 0.2; });
  bench(m, 14, 9.5, 'x', lv >= 3 ? P.zGruen : P.braun); if (lv >= 2) bench(m, 22, 9.5, 'x', P.zGruen);
  clock(m, 13.4, (roofX0 + roofX1) / 2 + 2, rz - 3.4, 2.2);
  if (lv >= 2) lampGlobe(m, roofX1 - 1, 13, 10, P.warm);
  if (lv >= 4) lampGlobe(m, roofX0 + 1.5, 13, 10, P.warm);
  if (lv >= 3) { // kleines Wartehäuschen
    m.box(2.5, 3, 2.4, 9, 9, 11, (o, u, vv) => { const g = (u % 3) < 0.5; o.c = mulc(lv >= 4 ? P.koralle : P.creme, g ? 0.8 : 1); }, mFlat(P.braunD));
    windowY(m, 4.2, 5.6, 3, 3.4, 9.1);
  }
  if (lv >= 3) for (const x of [27.5, 29.5]) m.ell(x, 13.2, 3.4, 1.1, 0.8, 1, (o, t, p) => { o.c = p < 1.2 ? (x > 28 ? P.rot : P.gelb) : P.laub; });
  if (lv >= 4) { // Ortsschild „FOGWICK“ + Gepäckwagen
    post(m, 3.5, 13.5, 9); post(m, 11.5, 13.5, 9);
    Q(m, 'y', 13.8, 3, 12, 6.2, 9.2, (o, u, vv) => { o.bias = 0.3; const e = u < 0.5 || u > 8.5 || vv < 0.5 || vv > 2.5; o.c = e ? IRON : P.weiss; if (!e && hash(Math.floor(u * 1.3), Math.floor(vv * 1.6), 615) < 0.38 && vv > 0.9 && vv < 2.1) o.c = P.blau; });
    m.box(24, 5, 2.4, 29, 8, 4.4, mFlat(P.braun), mFlat(P.holzH)); m.box(25, 5.5, 4.4, 28, 7.5, 6.4, mFlat(P.rost), mFlat(P.braunD));
  }
  m.light(18, 11, rz - 2, 46 + lv * 6, P.warm, 0.5 + lv * 0.12, 'lamp');
}
for (let lv = 1; lv <= 4; lv++) def('bahnsteig' + lv, 2, 1, 70, (m, v) => platform(m, v, lv));
def('bahnsteig', 2, 1, 70, (m, v) => platform(m, v, 1));
// ---------- Arthurs Sternwarte ----------
function observatory(m, v, lv) {
  const lit = !!(v & 1), cx = 21, cy = 20, r = 10.5, th = 24;
  gnd(m, 0.5, 0.5, 47.5, 47.5, grass(621));
  gnd(m, 18, 30, 26, 47.5, gravel(622));   // Weg zur Tür
  if (lv >= 2) for (let x = 3; x < 46; x += 3.4) m.rod([x, 45.5, 0], [x, 45.5, 3.4], 0.35, o => { o.c = P.braunD; });
  if (lv >= 2) m.box(2.5, 45.2, 2.4, 45.5, 45.6, 2.9, mFlat(P.braun), mFlat(P.braun));
  // Turm aus Bruchstein, oben ein Gesims
  m.cyl(cx, cy, r, 0, th, (o, u, vv, X, Y, Z) => { stoneBlocks(o, u, vv, X, Y, Z, 623, 4.5, 2.4, lv >= 3 ? P.stein : C.rock, lv >= 3 ? P.steinD : C.rock2); if (lv >= 4 && vv > th - 3) { o.c = CREAM; o.dn = null; } });
  m.cyl(cx, cy, r + 0.8, th, th + 1.2, o => { o.c = CREAM; o.sp = 0.1; });
  // Kuppel aus grünem Kupfer mit Spalt (zeigt nach Süden)
  m.ell(cx, cy, th + 1.2, r + 0.4, r + 0.4, 10, (o, t, p, X, Y, Z) => { const ribs = Math.abs(Math.sin(t * 6)) < 0.08; const slit = Math.abs(t - 1.35) < 0.12 && p < 1.35; o.c = slit ? lin('#18202a') : mulc(mixc(DOME, DOMED, fbm(X * 0.3, Z * 0.3, 624, 2)), ribs ? 0.8 : 1); o.sp = slit ? 0.1 : 0.55; o.sh = 35; if (lv >= 3 && !slit && p < 0.25) o.c = BRASS; }, null, th + 1.2);
  if (lv >= 4) { m.rod([cx, cy, th + 11], [cx, cy, th + 16], 0.3, o => { o.c = BRASS; o.sp = 0.8; }); m.ell(cx, cy, th + 16.8, 1.2, 1.2, 1.2, o => { o.c = P.gold; o.e = E(P.warm, lit ? 0.8 : 0.2); o.sp = 0.9; }); }
  // Signallampe: Messinggehäuse, Glas nach Süden (+Y)
  const lz = th - 7;
  m.box(cx - 3.6, cy + r - 1, lz, cx + 3.6, cy + r + 4.2, lz + 5.6, (o, u, vv) => { o.c = (vv < 0.6 || vv > 5) ? BRASSD : BRASS; o.sp = 0.75; o.sh = 40; }, mFlat(BRASSD));
  disc(m, 'y', cy + r + 4.3, cx, lz + 2.8, 2.4, (o, d) => { if (d > 1.9) { o.c = BRASSD; o.sp = 0.8; return; } o.c = lit ? lin('#fff2c0') : lin('#7d8a90'); o.sp = 0.95; o.sh = 80; o.e = lit ? E(P.warm, 3.2) : E(P.kalt, 0.08); });
  m.light(cx, cy + r + 7, lz + 3, lit ? 150 : 30, lit ? lin('#ffd890') : P.kalt, lit ? 2.2 : 0.15, 'lamp');
  // Turmfenster und Tür
  windowY(m, cx - 1.6, 6, 3.2, 4.5, cy + r + 0.1);
  // Anbau (Werkstatt) mit Schieferdach, Tür nach vorne
  const x0 = 31, x1 = 45, y0 = 22, y1 = 38, wh = 11;
  m.box(x0, y0, 0, x1, y1, wh, stone(625), mFlat(C.rock2));
  m.roofX(x0, y0, x1, y1, wh, 6, 1.5, (o, u, vv, X, Y) => slate(o, u, vv, X, Y, 626, C.slate, C.slate2, C.slate3, lv >= 3 ? 0 : 0.05), (o, u, vv, X, Y, Z) => stoneBlocks(o, u, vv, X, Y, Z, 627, 5, 2.5, C.rock, C.rock2));
  doorY(m, 35, 5, 8, y1, lv >= 2 ? P.zGruen : P.braunD);
  windowY(m, 41, 4, 3, 3.5, y1 + 0.1);
  if (lv >= 2) { bench(m, 8, 38, 'x', P.zGruen); for (const [fx, c] of [[27, P.rot], [28.6, P.gelb], [30.2, P.rosa]]) m.ell(fx, 40.5, 1, 0.9, 0.9, 1, (o, t, p) => { o.c = p < 1.2 ? c : P.laub; }); }
  if (lv >= 3) { lampGlobe(m, 16.5, 42, 10, P.warm); lampGlobe(m, 27.5, 42, 10, P.warm); }
  if (lv >= 4) { // kleines Fernrohr auf der Terrasse
    m.box(4, 26, 0, 12, 34, 0.8, mFlat(P.stein), mFlat(P.stein));
    m.rod([8, 30, 0.8], [8, 30, 5], 0.4, o => { o.c = IRON; }); m.rod([6.5, 31.5, 4.4], [10.5, 27.5, 7.4], 0.8, o => { o.c = BRASS; o.sp = 0.8; o.sh = 40; });
  }
  m.light(cx, cy + r + 2, 6, 30, P.warm, 0.35, 'lamp');
}
for (let lv = 1; lv <= 4; lv++) def('sternwarte' + lv, 3, 3, 128, (m, v) => observatory(m, v, lv));
def('sternwarte', 3, 3, 128, (m, v) => observatory(m, v, 1));
})();
