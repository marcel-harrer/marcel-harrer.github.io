// Fogwick – Grafik der Besonderheiten (eine pro Erweiterungsgebiet), Stil wie world-art.js / art-k2.js.
// Nutzt das Bau-Werkzeug window.WART.K2. Kennungen: bs_brunnen, bs_zwerge, bs_marterl, bs_scheuche, bs_hafen1..4, bs_waggon,
// bs_muehle, bs_steine, bs_mine, bs_liebe, bs_picknick, bs_baumhaus, bs_hexe, bs_telefon, bs_turm, bs_x (leer: nur Platzhalter-Kachel zum Sperren).
(() => {
'use strict';
const K = window.WART && WART.K2; if (!K) { console.warn('besonder-art: WART.K2 fehlt'); return; }
const { def, P, C, E, lin, mulc, mixc, hash, fbm, mFlat, gnd, disc, bench, lampGlobe, windowY, windowX, doorY, stoneBlocks, planks, slate, Q } = K;
const IRON = lin('#2e3238'), SKIN = lin('#e8b48e'), BEARD = lin('#f2eee6'), STRAW = lin('#d8bc62'), MOSS = lin('#4d602a'), WATER = lin('#1d4a4c'), WATER2 = lin('#2f6a64');
const GLOW = lin('#7dff6a'), GLOWD = lin('#2e8a3a'), CANDLE = lin('#ffcf7a'), RUNE = lin('#8fd8ff');
const H2 = (x, y, s) => KORN(x * 2, y * 2, s);
const grass = s => (o, u, v, X, Y) => { const n = fbm(X * 0.2, Y * 0.2, s, 2); o.c = mulc(n > 0.5 ? P.rasen2 : P.rasen, 0.8 + H2(X, Y, s + 1) * 0.35); if (H2(X, Y, s + 7) > 0.985) o.c = [P.gelb, P.weiss, P.rosa][Math.floor(H2(Y, X, s) * 3)]; };
const moss = s => (o, u, v, X, Y) => { const n = fbm(X * 0.18, Y * 0.18, s, 3); o.c = mulc(mixc(lin('#3a4a26'), lin('#56622e'), n), 0.75 + H2(X, Y, s + 1) * 0.35); };
const dirt = s => (o, u, v, X, Y) => { o.c = mulc(mixc(P.erde, P.erde2, fbm(X * 0.2, Y * 0.2, s, 2)), 0.85 + H2(X, Y, s + 1) * 0.3); };
const gravel = s => (o, u, v, X, Y) => { o.c = mulc(H2(X, Y, s) > 0.5 ? P.kies : P.kies2, 0.85 + H2(X, Y, s + 1) * 0.25); };
const wood = (c, s) => (o, u, v) => { const g = (u % 3) < 0.5; o.c = mulc(c || C.wood, g ? 0.62 : 0.85 + hash(Math.floor(u / 3), Math.floor(v / 7), s || 5) * 0.3); o.sp = 0.05; };
const stone = s => (o, u, v, X, Y, Z) => stoneBlocks(o, u, v, X, Y, Z, s, 4.5, 2.4, C.rock, C.rock2);
// Bodenfleck mit weichem, unregelmäßigem Rand (kein harter Kachel-Rand)
const blob = (fn, cx, cy, rx, ry, sd) => (o, u, v, X, Y) => { const d = ((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 + (fbm(X * 0.35, Y * 0.35, sd || 9, 2) - 0.5) * 0.9; if (d > 1) { o.skip = true; return; } fn(o, u, v, X, Y); };
const flower = (m, x, y, col, h) => m.ell(x, y, (h || 1), 0.9, 0.9, 0.9, (o, t, p) => { o.c = p < 1.1 ? col : P.laub; o.sp = 0.1; });
function tree(m, x, y, s, c1, c2, c3, seed, fruit) {
  m.tube([x, y, 0], [x, y, 9 * s], 1.2 * s, (o, t, k, X, Y, Z) => { if (WART.K2.hd.on() && WART.K2.hd.ruhe && self.NAT73) { const [sx, sy] = WART.K2.hd.lage(o, X, Y, Z); return NAT73.borke(o, sx, sy, m.K, C.bark, 131, 1.25); } /* 73-NATUR */ o.c = mulc(C.bark, 0.85 + hash(Math.floor(t * 3), Math.floor(k * 9), 131) * 0.4); });
  for (const [dx, dy, dz, r] of [[0, 0, 15, 6.2], [-3.4, 1.5, 11.5, 4.4], [3.2, -1, 12, 4.6], [0.5, 3.2, 11, 4], [-1, -3, 13, 4.2]]) m.ell(x + dx * s, y + dy * s, dz * s, r * s, r * s, r * s * 0.9, (o, t, p, X, Y, Z) => { if (WART.K2.hd.fein() || WART.K2.hd.ruhe) return WART.K2.hd.laub(o, X, Y, Z, seed || 151, c1, c2, c3, 0.5, 0.86); const n = KORN(X * 2, Y * 2 + Z * 2, seed || 151); o.c = mulc(n > 0.86 ? c3 : n > 0.5 ? c2 : c1, 0.72 + n * 0.5); o.sp = 0.06; o.dn = [(n - 0.5) * 0.9, (KORN(Z * 2, X * 2, 152) - 0.5) * 0.9, 0]; if (fruit && n > 0.955) { o.c = fruit; o.sp = 0.4; o.sh = 30; o.dn = null; } });
  if (fruit && WART.K2.hd.on()) for (let i = 0; i < 22; i++) { const t = hash(i, 1, (seed || 151) + 9) * 6.283, p = 0.5 + hash(i, 2, (seed || 151) + 9) * 1.5, r = 6.25 * s;   /* 46-HD: Äpfel auch im feinen Baum (vorher verschwanden sie nah heran) */
    m.ell(x + Math.cos(t) * Math.sin(p) * r, y + Math.sin(t) * Math.sin(p) * r, 15 * s + Math.cos(p) * r * 0.9, 0.62, 0.62, 0.6, (o, tt, pp) => { o.c = mulc(fruit, pp < 0.9 ? 1.15 : 0.85); o.sp = 0.12; o.sh = 12; }); }
}
function fence(m, pts, h, col) { if (WART.K2.hd.ruhe && WART.K2.hd.zFence(m, pts, h, col, 1)) return; const w = o => { o.c = col; o.sp = 0.05; };
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 3)); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; m.box(x - 0.35, y - 0.35, 0, x + 0.35, y + 0.35, h, w); } m.tube([a[0], a[1], h * 0.6], [b[0], b[1], h * 0.6], 0.25, w); } }
function pumpkin(m, x, y, r) { m.ell(x, y, r * 0.8, r, r, r * 0.8, (o, t) => { o.c = mulc(Math.abs(Math.sin(t * 4)) < 0.25 ? C.pumpkin2 : C.pumpkin, 1); o.sp = 0.2; }); m.tube([x, y, r * 1.5], [x + 0.3, y, r * 1.5 + 0.9], 0.3, o => { o.c = C.stem; }); }
function lantern(m, x, y, z, col, k) {   // kleine Laterne (hängt oder steht)
  m.box(x - 1, y - 1, z, x + 1, y + 1, z + 2.4, (o, u, v) => { const f = u < 0.4 || u > 1.6 || v < 0.4 || v > 2; o.c = f ? IRON : mixc(col, [1, 1, 1], 0.4); if (!f) o.e = E(col, 2.4); });
  m.box(x - 1.3, y - 1.3, z + 2.4, x + 1.3, y + 1.3, z + 3, mFlat(IRON)); m.light(x, y, z + 1.4, 40 * (k || 1), col, 0.9 * (k || 1), 'lamp');
}
function gnome(m, x, y, coat, hat, s) {
  s = s || 1; m.ell(x, y, 1.8 * s, 1.5 * s, 1.4 * s, 1.8 * s, o => { o.c = coat; o.sp = 0.15; });
  m.ell(x + 0.3, y + 0.4, 3.9 * s, 1.1 * s, 1.1 * s, 1.1 * s, o => { o.c = SKIN; o.sp = 0.2; });
  m.ell(x + 0.6, y + 0.8, 3.2 * s, 1 * s, 0.9 * s, 1.1 * s, o => { o.c = BEARD; });
  m.ell(x + 1.1, y + 1.2, 4 * s, 0.35, 0.35, 0.35, o => { o.c = lin('#e07a6a'); });
  m.cone(x, y, 1.3 * s, 0.1, 4.6 * s, 3.4 * s, o => { o.c = hat; o.sp = 0.25; o.sh = 20; });
}
// ---------- 1 Wunschbrunnen (1×1) ----------
def('bs_brunnen', 1, 1, 64, m => {
  gnd(m, 0.5, 0.5, 15.5, 15.5, blob(gravel(701), 8, 8.5, 7.6, 7.2, 700));
  // runder Steinkranz aus hellen Feldsteinen, Efeu, Wasser mit Münzen
  m.cyl(8, 8, 5.8, 0, 5.4, (o, u, v, X, Y, Z) => { stoneBlocks(o, u, v, X, Y, Z, 702, 2.9, 1.8, lin('#b8b0a0'), lin('#948c7e')); if (fbm(u * 0.5, Z * 0.6, 707, 2) > 0.6 && Z < 4.5) { o.c = mulc(mixc(P.hecke2, P.laub2, H2(u, Z, 708)), 0.8 + H2(Z, u, 709) * 0.4); o.dn = [(H2(u, Z, 710) - 0.5) * 0.8, 0, 0.3]; } },
    (o, X, Y) => { const d = Math.hypot(X, Y); if (d > 4.6) { o.c = mulc(lin('#c8c0b0'), 0.9 + H2(X, Y, 711) * 0.2); o.sp = 0.1; return; } o.c = mixc(WATER, WATER2, fbm(X * 0.8, Y * 0.8, 703, 2)); o.sp = 0.95; o.sh = 80; o.wet = 1; if (KORN(X * 2 + 9, Y * 2 + 9, 704) > 0.86) { o.c = KORN(X * 2, Y * 2, 705) > 0.5 ? P.gold : lin('#d8d8d0'); o.e = E(P.gold, 0.7); o.sp = 1; o.sh = 90; } });
  for (let a = 0; a < 6.28; a += 0.7) { const x = 8 + Math.cos(a) * 5.9, y = 8 + Math.sin(a) * 5.9; if (Math.cos(a) + Math.sin(a) > -0.2) m.ell(x, y, 2.2 + Math.sin(a * 3) * 1.2, 0.9, 0.9, 1.3, o => { o.c = mulc(P.hecke2, 0.85 + hash(Math.floor(a * 9), 1, 712) * 0.3); o.dn = [0.2, 0.2, 0.3]; }); }
  // Pfosten, kleines Schindeldach (First entlang X), Kurbel, Seil, Eimer
  for (const x of [2.4, 13.6]) m.box(x - 0.55, 7.45, 5.4, x + 0.55, 8.55, 15.5, wood(C.wood2, 705));
  m.roofX(1.4, 5.8, 14.6, 10.2, 15.5, 3.6, 0.5, (o, u, v, X, Y) => slate(o, u, v, X, Y, 706, P.zRot, P.zRot2, P.zRot3, 0.15), wood(C.wood2, 713));
  m.tube([2.4, 8, 12.4], [15, 8, 12.4], 0.5, o => { o.c = mulc(C.wood, 0.9); });
  m.tube([15, 8, 12.4], [15, 8.2, 10.2], 0.28, o => { o.c = IRON; o.sp = 0.6; }); m.tube([15, 8.2, 10.2], [15.6, 9.6, 10.2], 0.32, o => { o.c = C.woodD; });
  m.tube([8, 8, 12], [8, 8, 9.4], 0.14, o => { o.c = C.rope; });
  m.cyl(8, 8, 1.3, 7.2, 9.4, (o, u, v) => { o.c = mulc(C.wood, (Math.floor(u * 1.3) % 2) ? 0.78 : 1); if (v < 0.4 || v > 1.8) o.c = IRON; }, mFlat(WATER));
  m.cyl(12.2, 12.3, 1.2, 5.4, 7.2, (o, u, v) => { o.c = mulc(C.wood, (Math.floor(u * 1.3) % 2) ? 0.78 : 1); if (v < 0.4 || v > 1.4) o.c = IRON; }, mFlat(WATER));   // zweiter Eimer auf dem Rand
  flower(m, 14, 14, P.rosa); flower(m, 2.2, 13.6, P.gelb); flower(m, 3.6, 14.6, P.weiss); flower(m, 14.6, 3, P.flieder);
});
// ---------- 2 Gnomgarten (2×2) ----------
def('bs_zwerge', 2, 2, 56, m => {
  gnd(m, 4, 20, 28, 24, gravel(712));
  // kleiner Teich
  m.top(18, 5, 28, 13, 0.5, (o, u, v, X, Y) => { const d = ((X - 23) / 5) ** 2 + ((Y - 9) / 4) ** 2; if (d > 1) { o.skip = true; return; } o.c = d > 0.8 ? C.bank : mixc(WATER, WATER2, fbm(X * 0.4, Y * 0.4, 713, 2)); o.sp = d > 0.8 ? 0.05 : 0.9; o.sh = 70; o.noH = true; });
  for (let a = 0; a < 6.28; a += 0.5) m.ell(23 + Math.cos(a) * 5.2, 9 + Math.sin(a) * 4.2, 0.6, 0.9, 0.8, 0.7, o => { o.c = mulc(C.rock, 0.9 + hash(Math.floor(a * 3), 1, 714) * 0.3); });
  // Blumenbeete
  for (let i = 0; i < 18; i++) { const x = 3 + hash(i, 1, 715) * 12, y = 3 + hash(i, 2, 715) * 13; flower(m, x, y, [P.rot, P.gelb, P.rosa, P.flieder, P.weiss][i % 5], 1 + hash(i, 3, 715)); }
  // Pilz
  m.cyl(10, 26, 0.9, 0, 3, mFlat(P.creme)); m.ell(10, 26, 3.4, 2.6, 2.6, 1.6, (o, t, p) => { o.c = (hash(Math.floor(t * 5), Math.floor(p * 6), 716) > 0.78) ? P.weiss : P.rot; o.sp = 0.3; }, null, 3);
  // Zwerge
  gnome(m, 6, 13, P.blau, P.rot); gnome(m, 15, 17, P.gruen, P.rot, 1.15); gnome(m, 21, 16, lin('#8a5ab0'), P.gelb); gnome(m, 26, 22, P.rot, P.blau, 0.9); gnome(m, 17, 26, P.senf, P.rot, 1.05);
  // Gnom mit Angel am Teich
  m.tube([20.5, 14, 3.5], [22.5, 10, 7.5], 0.18, o => { o.c = C.woodD; }); m.tube([22.5, 10, 7.5], [22.6, 9.8, 1], 0.06, o => { o.c = P.weiss; });
  // Lattenzaun vorne
  fence(m, [[1, 30.5], [31, 30.5], [31, 1]], 3.2, P.weiss);
});
// ---------- 3 Bildstock am Waldrand (1×1) ----------
def('bs_marterl', 1, 1, 72, m => {
  gnd(m, 0.5, 0.5, 15.5, 15.5, blob(gravel(721), 7, 9, 7, 6.5, 720));
  m.box(2, 3, 0, 9, 10, 1.4, stone(722), (o, u, v, X, Y) => { o.c = mulc(lin('#b0a898'), 0.85 + H2(X, Y, 726) * 0.25); });   // Steinplatte
  m.box(4.6, 5.6, 1.4, 6.6, 7.6, 12, wood(C.woodD, 723), mFlat(C.woodD));   // Pfahl
  m.tube([3, 6.6, 8], [5, 6.6, 10.5], 0.35, o => { o.c = C.woodD; }); m.tube([8.2, 6.6, 8], [6.2, 6.6, 10.5], 0.35, o => { o.c = C.woodD; });
  m.box(2.4, 4, 12, 8.8, 9.6, 20, wood(lin('#9a6a40'), 724), mFlat(C.woodD));   // Kästchen
  Q(m, 'y', 9.7, 3.2, 8, 12.8, 19, (o, u, v) => { o.bias = 0.2; const arch = v > 4.6 && (u - 2.4) ** 2 + (v - 4.6) ** 2 > 2.4 * 2.4; if (arch || u < 0.4 || u > 4.4 || v < 0.4) { o.c = C.woodD; return; } o.c = lin('#2c3c64'); if (Math.hypot(u - 2.4, v - 3.6) < 1.5) { o.c = lin('#e8d8b0'); o.e = E(CANDLE, 0.5); if (Math.hypot(u - 2.4, v - 4.2) < 0.6) o.c = lin('#c8a070'); } if (Math.abs(u - 2.4) < 1.6 && v > 1.2 && v < 2.6 && Math.hypot(u - 2.4, v - 3.6) >= 1.5) o.c = lin('#5a7ab8'); });
  m.roofX(1.2, 3, 10, 10.6, 20, 4.4, 0.6, (o, u, v, X, Y) => slate(o, u, v, X, Y, 725, C.shin, C.shin2, C.shin3, 0.25), wood(lin('#9a6a40'), 727));
  m.tube([5.6, 8, 24.4], [5.6, 8, 27], 0.25, o => { o.c = C.woodD; }); m.tube([4.4, 8, 26], [6.8, 8, 26], 0.25, o => { o.c = C.woodD; });   // kleines Kreuz am First
  // Kerze in Laterne vorne auf der Platte, Blumenstrauß in Vase
  lantern(m, 3.6, 10.6, 1.4, CANDLE, 0.8);
  m.cyl(8, 10.6, 0.8, 1.4, 3.4, (o, u) => { o.c = lin('#7a9ab8'); o.sp = 0.7; o.sh = 50; });
  for (let i = 0; i < 6; i++) { const a = i * 1.05, x = 8 + Math.cos(a) * 0.9, y = 10.6 + Math.sin(a) * 0.9; m.tube([8, 10.6, 3.2], [x, y, 5], 0.12, o => { o.c = P.laub; }); m.ell(x, y, 5.2, 0.6, 0.6, 0.5, o => { o.c = [P.rot, P.gelb, P.weiss, P.rosa, P.flieder, P.rot][i]; }); }
  // Bänkchen
  m.box(10, 11.6, 2, 15, 14, 2.7, wood(P.holzM, 728), (o, u, v) => { o.c = mulc(P.holzM, (Math.floor(v / 0.8) % 2) ? 1 : 0.82); });
  for (const x of [10.6, 14.4]) m.box(x - 0.4, 11.8, 0, x + 0.4, 13.8, 2, mFlat(C.woodD));
  flower(m, 1.6, 12.5, P.gelb); flower(m, 14.4, 6, P.weiss); flower(m, 13, 3, P.rosa);
});
// ---------- 4 Vogelscheuche im Kürbisbeet (2×2) ----------
def('bs_scheuche', 2, 2, 72, m => {
  gnd(m, 0.5, 0.5, 31.5, 31.5, blob((o, u, v, X, Y) => { dirt(731)(o, u, v, X, Y); if ((Y % 5) < 1.4) o.c = mulc(o.c, 0.7); }, 16, 16, 15.5, 15.5, 730));
  for (let i = 0; i < 9; i++) pumpkin(m, 3 + (i % 3) * 10 + hash(i, 1, 732) * 3, 3 + Math.floor(i / 3) * 10 + hash(i, 2, 732) * 3, 1.4 + hash(i, 3, 732) * 0.9);
  for (let i = 0; i < 14; i++) m.ell(2 + hash(i, 4, 733) * 28, 2 + hash(i, 5, 733) * 28, 0.8, 1.4, 1.4, 0.8, o => { o.c = mulc(P.laub, 0.8 + hash(i, 6, 733) * 0.4); });
  const x = 17, y = 16;
  m.tube([x, y, 0], [x, y, 22], 0.6, o => { o.c = C.woodD; }); m.tube([x - 8, y + 0.5, 16], [x + 8, y - 0.5, 16], 0.45, o => { o.c = C.woodD; });
  m.box(x - 2.6, y - 1.6, 10, x + 2.6, y + 1.6, 17.5, (o, u, v) => { const a = Math.floor(u / 1.2) % 2, b = Math.floor(v / 1.2) % 2; o.c = a ^ b ? P.rot : lin('#7a2a26'); if ((u % 1.2) < 0.25 || (v % 1.2) < 0.25) o.c = lin('#2c3a6a'); }, mFlat(P.rot));
  for (const s of [-1, 1]) { m.tube([x + s * 2.6, y - s * 0.2, 16], [x + s * 7, y - s * 0.4, 16], 1, o => { o.c = P.rot; }); m.cone(x + s * 7.6, y - s * 0.4, 0.9, 0.2, 13.6, 2.4, o => { o.c = STRAW; }); }
  m.box(x - 2.4, y - 1.4, 6, x + 2.4, y + 1.4, 10, wood(lin('#4a5a7a'), 734));
  m.ell(x, y, 19.6, 2.3, 2.3, 2.4, (o, t, p, X, Y, Z) => { o.c = mulc(lin('#c8a878'), 0.85 + H2(X, Z, 735) * 0.3); if (Y > y + 1.6 && Math.abs(Z - 20.3) < 0.4 && Math.abs(Math.abs(X - x) - 0.9) < 0.4) o.c = P.schwarz; if (Y > y + 1.8 && Math.abs(Z - 18.8) < 0.3 && Math.abs(X - x) < 1) o.c = lin('#6a3a2a'); });
  m.cyl(x, y, 4.2, 21.4, 21.8, mFlat(STRAW), (o, X, Y) => { o.c = mulc(STRAW, 0.9 + H2(X, Y, 736) * 0.2); });
  m.cyl(x, y, 2.2, 21.8, 24, mFlat(STRAW), mFlat(mulc(STRAW, 0.9))); m.cyl(x, y, 2.25, 22, 22.8, mFlat(P.rot));
  // Krähe auf dem Arm
  m.ell(x + 6, y - 0.4, 17.6, 1.2, 0.8, 1, o => { o.c = lin('#1c1c24'); o.sp = 0.4; o.sh = 30; }); m.ell(x + 6.9, y - 0.2, 18.5, 0.6, 0.6, 0.6, o => { o.c = lin('#1c1c24'); }); m.ell(x + 7.5, y, 18.4, 0.4, 0.25, 0.2, o => { o.c = P.gelb; });
});
// ---------- 5 Hafen (3 breit × 4 tief; Reihen 0–1 Wasser, 2–3 Ufer), 4 Stufen ----------
function boat(m, x, y, L, col, sail) {
  const cx = x + L / 2, cy = y, rx = L / 2, ry = 2.8;
  m.ell(cx, cy, 2.4, rx, ry, 2.6, (o, t, p, X, Y, Z) => { if (Z > 3.6) { o.skip = true; return; } o.c = Z > 3 ? P.weiss : Z > 1.6 ? col : mulc(col, 0.7); o.sp = 0.3; o.sh = 25; });
  m.top(cx - rx, cy - ry, cx + rx, cy + ry, 2.6, (o, u, v, X, Y) => { if (((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 > 0.82) { o.skip = true; return; } o.c = mulc(C.wood, (Math.floor(X / 1.5) % 2) ? 0.8 : 1); });
  m.box(cx - 0.8, cy - 2.2, 2.6, cx + 0.8, cy + 2.2, 3.4, mFlat(C.wood2));
  if (sail) { m.tube([cx + 1, cy, 3], [cx + 1, cy, 17], 0.3, o => { o.c = C.woodD; }); Q(m, 'y', cy + 0.1, cx + 1.4, cx + rx - 0.5, 5, 16, (o, u, v) => { if (u > (16 - 5 - v) * 0.75 + 0.5 && false) { o.skip = true; return; } if (u > (v + 1) * 0.6) { o.skip = true; return; } o.c = mulc(P.creme, 0.95 + (Math.floor(v / 3) % 2) * 0.05); o.bias = 0.2; }); }
}
function harbor(m, lv) {
  gnd(m, 14, 33, 34, 46, blob(gravel(741), 24, 38, 10, 6, 740));
  const deck = (x0, y0, x1, y1, z) => { m.box(x0, y0, z - 0.8, x1, y1, z, (o, u) => { o.c = mulc(C.wood2, 0.8); }, (o, u, v, X, Y) => { const ax = (x1 - x0) > (y1 - y0); const a = ax ? X : Y, b = ax ? Y : X; const g = (a % 2.2) < 0.35; o.c = g ? C.gap : mulc(mixc(C.wood, P.holzM, hash(Math.floor(a / 2.2), Math.floor(b / 9), 743)), 0.85 + hash(Math.floor(a / 2.2), Math.floor(b / 9), 744) * 0.3); o.sp = 0.06; o.wet = 0.2; }); };
  const post = (x, y, h) => m.cyl(x, y, 0.6, 0, h - 1.7, (o, u, v) => { o.c = mulc(C.woodD, v < 1.4 ? 0.55 : 0.85); });
  const y0 = lv >= 2 ? 3 : 12, z = 3.2;
  deck(19, y0, 27, 38, z); for (let y = y0 + 1; y < 34; y += 6) { post(19.3, y, z + 1.6); post(26.7, y, z + 1.6); }
  if (lv >= 2) { deck(9, 3, 39, 9, z); for (const x of [10, 16, 32, 38]) { post(x, 3.4, z + 1.6); post(x, 8.6, z + 1.6); } }
  // 29-BOOTE: Boote liegen nicht mehr fest im Bild – js/boote.js zeichnet sie (vertäut, fahren los und kommen zurück); Poller bleiben
  if (lv >= 2) m.cyl(28, 11, 0.7, z, z + 1.8, mFlat(IRON));
  m.cyl(19.9, 13.5, 0.6, z, z + 1.6, mFlat(IRON)); m.cyl(26.1, 13.5, 0.6, z, z + 1.6, mFlat(IRON));
  // Rettungsring
  if (lv >= 2) { m.box(26.4, 30, z, 27, 30.6, z + 7, mFlat(C.woodD)); disc(m, 'x', 27.2, 30.3, z + 5, 1.8, (o, d, an) => { if (d < 1) { o.skip = true; return; } o.c = (Math.floor((an + 3.2) / 0.785) % 2) ? P.rot : P.weiss; }); }
  // Laterne am Steganfang
  m.tube([27.5, 37, 0], [27.5, 37, 11], 0.4, o => { o.c = IRON; }); m.tube([27.5, 37, 11], [25.5, 37, 11], 0.25, o => { o.c = IRON; }); lantern(m, 25.5, 37, 8.2, P.warm, 1);
  if (lv >= 2) bench(m, 31, 40, 'x', P.zGruen);
  // Fischerhütte
  if (lv >= 3) {
    const x0 = 1.5, x1 = 15.5, yA = 41, yB = 56;
    m.box(x0, yA, 0, x1, yB, 10, (o, u, v) => { const g = (v % 2.4) < 0.4; o.c = mulc(lin('#4a7a9a'), g ? 0.65 : 0.9 + hash(Math.floor(u / 7), Math.floor(v / 2.4), 745) * 0.2); o.sp = 0.06; }, mFlat(C.woodD));
    m.roofX(x0, yA, x1, yB, 10, 5, 1.2, (o, u, v, X) => { o.c = mulc(P.rost, (Math.floor(X / 1.6) % 2) ? 0.85 : 1.05); o.sp = 0.3; o.sh = 20; }, wood(lin('#4a7a9a'), 746));
    doorY(m, 4, 5, 8, yB, P.weiss); windowY(m, 11, 4, 3.4, 3.4, yB + 0.1); windowX(m, 45, 4, 3.4, 3.4, x1 + 0.1);
    m.box(x0 + 2, yA + 3, 13, x0 + 4, yA + 5, 17, mFlat(C.rock2));
    for (const [cx, cy] of [[19, 59], [22.5, 60.5]]) { m.box(cx - 2, cy - 1.4, 0, cx + 2, cy + 1.4, 2.4, wood(P.holzH, 747), (o, u, v) => { o.c = hash(Math.floor(u * 1.5), Math.floor(v * 1.5), 748) > 0.4 ? lin('#9aa8b8') : lin('#c8d4dc'); o.sp = 0.6; o.sh = 40; }); }
    // Netz-Gestell
    for (const x of [34, 44]) m.tube([x, 52, 0], [x, 52, 9], 0.4, o => { o.c = C.woodD; });
    m.tube([34, 52, 9], [44, 52, 9], 0.3, o => { o.c = C.woodD; });
    Q(m, 'y', 52.2, 34.4, 43.6, 2.5, 8.8, (o, u, v) => { if ((u % 1.4) > 0.3 && ((v + u * 0.2) % 1.4) > 0.3) { o.skip = true; return; } o.c = lin('#a89a6a'); o.bias = 0.2; });
    lampGlobe(m, 18, 44, 10, P.warm);
  }
  // Leuchtfeuer am Kopf des Stegs
  if (lv >= 4) {
    const cx = 35, cy = 6;
    m.box(31, 2.5, 0, 39, 9.5, z, stone(749), mFlat(C.rock));
    m.cyl(cx, cy, 3, z, z + 22, (o, u, v) => { o.c = (Math.floor(v / 4) % 2) ? P.rot : P.weiss; o.sp = 0.2; });
    m.cyl(cx, cy, 3.8, z + 22, z + 23, mFlat(IRON), mFlat(IRON));
    m.cyl(cx, cy, 2.4, z + 23, z + 27, (o, u) => { o.c = (Math.floor(u / 1.6) % 2) ? IRON : lin('#fff2c0'); if (o.c !== IRON) { o.e = E(P.warm, 3.4); o.sp = 0.9; } });
    m.cone(cx, cy, 3.2, 0.3, z + 27, 4.6, o => { o.c = P.rot; o.sp = 0.3; });
    m.light(cx, cy, z + 25, 150, lin('#ffd890'), 2.2, 'lamp');
    for (const [x, c] of [[11, P.rot], [37.5, P.gelb]]) { m.tube([x, 3.5, z], [x, 3.5, z + 13], 0.25, o => { o.c = P.weiss; }); Q(m, 'y', 3.7, x + 0.3, x + 4, z + 9.5, z + 12.5, o => { o.c = c; o.bias = 0.2; }); }
    lampGlobe(m, 46, 44, 10, P.warm);
  }
}
for (let lv = 1; lv <= 4; lv++) def('bs_hafen' + lv, 3, 4, 96, m => harbor(m, lv));
// ---------- 6 Verlassener Bahnwagen (3×1) ----------
def('bs_waggon', 3, 1, 60, m => {
  gnd(m, 0.5, 0.5, 47.5, 15.5, blob(gravel(751), 24, 8, 24, 7.5, 750));
  for (let x = 1; x < 47; x += 3.4) m.box(x, 2, 0, x + 1.6, 14, 0.9, mFlat(lin('#4a3a2c')));
  for (const y of [4.5, 11.5]) m.box(0.5, y, 0.9, 47.5, y + 0.8, 1.7, o => { o.c = P.rost; o.sp = 0.4; }, o => { o.c = lin('#8a8a90'); o.sp = 0.7; o.sh = 40; });
  const GRN = lin('#3a5a46'), x0 = 4, x1 = 44, y0 = 3.5, y1 = 12.5;
  const body = (o, u, v, X, Y, Z) => { o.c = mixc(GRN, P.rost, fbm(X * 0.15, Z * 0.25, 754, 3) > 0.58 ? 0.7 : 0.08); if (Math.abs(v - 3) < 0.4) o.c = lin('#c8a046'); o.sp = 0.2; };
  m.box(x0, y0, 3.4, x1, y1, 13, body, body);
  for (let x = x0 + 3; x < x1 - 4; x += 6) {   // Fenster: manche zerbrochen, eines leuchtet nachts kalt
    const k = Math.floor((x - x0) / 6), broken = k === 1 || k === 4, lit = k === 3;
    Q(m, 'y', y1 + 0.1, x, x + 3.6, 7, 11, (o, u, v) => { o.bias = 0.2; const f = u < 0.5 || u > 3.1 || v < 0.5 || v > 3.5; if (f) { o.c = lin('#c8a046'); return; } o.c = lit ? lin('#3a4a5a') : P.glas; o.sp = 0.9; o.sh = 60; if (lit) o.e = E(RUNE, 0.9); if (broken && KORN(u * 2, v * 2, 755 + k) > 0.55) { o.c = lin('#14161a'); o.sp = 0; } });
  }
  Q(m, 'x', x1 + 0.1, y0 + 2, y0 + 6.5, 3.8, 11.6, (o, u, v) => { o.bias = 0.2; o.c = mulc(GRN, 0.75); if (v > 5 && u > 0.6 && u < 3.9 && v < 7.4) { o.c = P.glas; o.sp = 0.8; } });
  m.roofX(x0, y0, x1, y1, 13, 2.2, 0.8, (o, u, v, X) => { o.c = mulc(mixc(lin('#5a5e62'), P.rost, fbm(X * 0.2, v * 0.3, 756, 2) > 0.5 ? 0.6 : 0.1), 0.9); o.sp = 0.3; });
  for (const x of [9, 15, 33, 39]) disc(m, 'y', y1 + 0.2, x, 3, 2.4, (o, d) => { o.c = d < 0.8 ? P.rost : mulc(IRON, 1.2); o.sp = 0.5; });
  m.ell(46, 13, 1, 2.6, 1.8, 2.6, o => { o.c = mulc(P.laub, 0.8); }); m.ell(2, 14, 1, 2.2, 1.6, 2, o => { o.c = mulc(P.laub2, 0.8); });
  Q(m, 'y', y1 + 0.15, 20, 27, 3.5, 4.4, o => { o.c = lin('#e8e0c8'); o.bias = 0.3; });   // kleines Schild „Night Coach 7“
  m.light(30, 16, 9, 30, RUNE, 0.45, 'lamp');
});
// ---------- 7 Alte Mühle am Bach (3×2, Spalte 2 = Bach) ----------
def('bs_muehle', 3, 2, 90, m => {
  gnd(m, 2, 24, 30, 31.5, blob(gravel(760), 13, 28, 9, 3.6, 761));
  const x0 = 4, x1 = 30, y0 = 5, y1 = 25;
  m.box(x0, y0, 0, x1, y1, 9, stone(762), mFlat(C.rock));
  m.box(x0, y0, 9, x1, y1, 17, wood(C.wood, 763), mFlat(C.wood));
  m.roofX(x0, y0, x1, y1, 17, 9, 1.6, (o, u, v, X, Y) => slate(o, u, v, X, Y, 764, C.slate, C.slate2, C.slate3, 0.12), wood(C.wood2, 765));
  doorY(m, 9, 5, 8, y1, P.braunD); windowY(m, 20, 11, 4, 3.6, y1 + 0.1); windowX(m, 9, 11, 4, 3.6, x1 + 0.1);
  m.box(x0 + 3, y0 + 2, 21, x0 + 6, y0 + 5, 30, stone(766)); m.smoke.push([x0 + 4.5, y0 + 3.5, 30.5]);
  // Achse + Wasserrad im Bach (Seite +X)
  m.tube([x1, 15, 11], [40, 15, 11], 0.8, o => { o.c = IRON; o.sp = 0.5; });
  for (const X of [36, 40.5]) disc(m, 'x', X, 15, 11, 9.5, (o, d, an) => { const spoke = (Math.abs((an + 6.3) % (Math.PI / 4)) < 0.14); if (d < 1.2) { o.c = IRON; return; } if (d < 8.4 && !spoke) { o.skip = true; return; } o.c = mulc(C.wood2, X > 38 ? 1 : 0.7); o.wet = 0.4; });
  for (let a = 0; a < 6.28; a += Math.PI / 8) { const yy = 15 + Math.cos(a) * 9, zz = 11 + Math.sin(a) * 9; if (zz < -0.5) continue; m.box(36, yy - 0.5, Math.max(0, zz - 1.4), 40.5, yy + 0.5, Math.max(0.6, zz + 1.4), mFlat(C.wood), mFlat(mulc(C.wood, 1.1))); }
  // Wasserrinne
  m.box(34, 2, 18, 42, 5, 19.5, wood(C.wood2, 767), (o, u, v) => { o.c = v > 0.6 && v < 2.4 ? WATER2 : C.wood2; o.sp = v > 0.6 && v < 2.4 ? 0.9 : 0.05; });
  for (const x of [35, 41]) m.box(x, 2.5, 0, x + 1, 3.5, 18, mFlat(C.woodD));
  // Mehlsäcke
  for (const [x, y] of [[16, 27.5], [18.6, 28]]) m.ell(x, y, 2, 1.6, 1.4, 2, o => { o.c = lin('#e0d4b0'); });
  m.light(22, 29, 8, 36, P.warm, 0.6, 'lamp');
});
// ---------- 8 Flüstersteine – Steinkreis aus Menhiren (2×2) ----------
const MENHIR = [[0, 11, 2.2, 1.6], [1, 8, 1.8, 1.4], [2, 13, 2.4, 1.8], [3, 7, 1.7, 1.5], [4, 10, 2.1, 1.6], [5, 12, 2, 1.7], [6, 8.5, 1.9, 1.5], [7, 9.5, 2.2, 1.6]];
def('bs_steine', 2, 2, 72, m => {
  gnd(m, 0.5, 0.5, 31.5, 31.5, (o, u, v, X, Y) => { const d = Math.hypot(X - 16, Y - 16) + (fbm(X * 0.4, Y * 0.4, 770, 2) - 0.5) * 2; if (d > 13.5) { o.skip = true; return; } if (d > 9.6 && d < 12.2) { o.c = mulc(P.kies2, 0.8 + H2(X, Y, 772) * 0.3); return; } if (d < 9.6) { o.c = mulc(mixc(lin('#5a8a3a'), lin('#6e9a44'), fbm(X * 0.3, Y * 0.3, 771, 2)), 0.85 + H2(X, Y, 773) * 0.25); if (H2(X, Y, 774) > 0.96) o.c = [P.weiss, P.gelb, P.flieder][Math.floor(H2(Y, X, 775) * 3)]; return; } o.skip = true; });
  for (const [i, h, rx, ry] of MENHIR) {
    const a = i / 8 * Math.PI * 2 + 0.25, x = 16 + Math.cos(a) * 10.8, y = 16 + Math.sin(a) * 10.8, tw = (hash(i, 9, 776) - 0.5) * 0.25;
    m.ell(x, y, h * 0.42, rx, ry, h * 0.62, (o, t, p, X, Y, Z) => {
      if (Z < 0) { o.skip = true; return; }
      const n = fbm(X * 0.5 + i, Z * 0.35, 777 + i, 3); o.c = mulc(mixc(lin('#8a867c'), lin('#6a665e'), n), 0.82 + H2(X + Y, Z, 778 + i) * 0.3);
      if (Z < 2.6 + n * 2) o.c = mixc(o.c, MOSS, 0.7);   // Moos unten
      else if (fbm(X * 0.9, Z * 0.9, 779 + i, 2) > 0.66) o.c = mixc(o.c, hash(i, 4, 780) > 0.5 ? lin('#c8c070') : lin('#a8b8a0'), 0.55);   // Flechten
      const f = -(Math.cos(t) * Math.cos(a) + Math.sin(t) * Math.sin(a)), cz = h * 0.55, lat = -(X - x) * Math.sin(a) + (Y - y) * Math.cos(a), d = Math.hypot(lat, (Z - cz) * 0.8);
      if (i % 2 === 0 && f > 0.45 && (Math.abs(d - 1.5) < 0.32 || d < 0.45 || (Math.abs(lat) < 0.25 && Z > cz + 1.8 && Z < cz + 3.4))) { o.c = RUNE; o.e = E(RUNE, 1.3); o.sp = 0.3; }
      o.dn = [(H2(X, Z, 781 + i) - 0.5) * 0.5, (H2(Z, Y, 782 + i) - 0.5) * 0.4, tw]; o.sp = 0.08;
    }, (t, p) => 1 + (KORN(t * 3, p * 4, 783 + i) - 0.5) * 0.12 - (p < 0.5 ? (0.5 - p) * 0.35 : 0));
  }
  // liegender Altarstein mit Rune in der Mitte
  m.ell(16, 16, 0.6, 3.6, 2.4, 1.6, (o, t, p, X, Y, Z) => { o.c = mulc(mixc(lin('#9a968c'), lin('#7a766e'), fbm(X * 0.5, Y * 0.5, 784, 2)), 0.85 + H2(X, Y, 785) * 0.25); if (Z > 1.6 && Math.abs(Math.hypot(X - 16, Y - 16) - 1.2) < 0.35) { o.c = RUNE; o.e = E(RUNE, 1); } if (Z < 0.8) o.c = mixc(o.c, MOSS, 0.6); });
  for (let i = 0; i < 10; i++) { const a = hash(i, 1, 786) * 6.28, d = 3.5 + hash(i, 2, 786) * 4.5; flower(m, 16 + Math.cos(a) * d, 16 + Math.sin(a) * d, [P.weiss, P.gelb, P.flieder, P.weiss][i % 4], 0.8); }
  m.light(16, 16, 5, 64, RUNE, 0.55, 'lamp');
});
// ---------- 9 Alter Stollen mit Lore (2×2) ----------
def('bs_mine', 2, 2, 64, m => {
  gnd(m, 0.5, 0.5, 31.5, 31.5, blob(gravel(781), 16, 22, 11, 10, 780));
  m.ell(16, 7, 0, 17, 9, 15, (o, t, p, X, Y, Z) => { o.c = mulc(mixc(C.rock, C.rock2, fbm(X * 0.25, Z * 0.25, 782, 3)), 0.8 + H2(X, Z, 783) * 0.3); if (Z > 10 && fbm(X * 0.2, Y * 0.2, 784, 2) > 0.5) o.c = mixc(o.c, MOSS, 0.6); if (Z > 13) o.c = mixc(o.c, P.laub, 0.5); o.dn = [(H2(X, Z, 785) - 0.5) * 0.6, 0, 0]; });
  Q(m, 'y', 15.2, 11, 21, 0, 10, (o, u, v) => { o.bias = 0.3; o.c = lin('#0e0d0c'); if (v > 8 - Math.abs(u - 5) * 0.4) o.c = lin('#1a1612'); });
  for (const x of [10, 21]) m.box(x, 15, 0, x + 1.4, 16.4, 11, wood(C.woodD, 786));
  m.box(9, 15, 11, 22.6, 16.6, 12.6, wood(C.wood2, 787));
  for (const x of [13, 18]) m.box(x, 15.5, 0.3, x + 0.8, 31, 1.1, o => { o.c = P.rost; }, o => { o.c = lin('#8a8a90'); o.sp = 0.6; });
  for (let y = 17; y < 31; y += 3) m.box(12, y, 0, 20, y + 1.4, 0.4, mFlat(lin('#4a3a2c')));
  // Lore mit Erz
  m.box(12.2, 21, 1.6, 19.8, 27, 6.4, (o, u, v) => { o.c = mulc(P.rost, (u % 2.4) < 0.4 ? 0.7 : 0.95 + hash(Math.floor(u), Math.floor(v), 788) * 0.15); o.sp = 0.3; }, mFlat(P.rost));
  for (let i = 0; i < 7; i++) m.ell(13.5 + hash(i, 1, 789) * 5, 22.5 + hash(i, 2, 789) * 3, 6.6, 1.3, 1.3, 1, o => { const g = hash(i, 3, 789) > 0.7; o.c = g ? P.gold : C.rock2; if (g) { o.sp = 0.8; o.sh = 50; } });
  for (const y of [22.5, 25.5]) disc(m, 'x', 19.9, y, 1.4, 1.3, (o, d) => { o.c = d < 0.5 ? P.rost : IRON; });
  m.tube([22, 16.5, 11], [22, 18.5, 9], 0.2, o => { o.c = IRON; }); lantern(m, 22, 18.5, 6.4, P.warm, 0.9);
  m.box(26, 22, 0, 26.8, 22.8, 7, mFlat(C.woodD)); Q(m, 'y', 23, 24, 30, 5, 8, (o, u, v) => { o.c = mulc(P.holzH, 0.9); if (v > 1.2 && v < 1.8 && u > 1 && u < 5) o.c = C.woodD; o.bias = 0.3; });
});
// ---------- 10 Liebesbank am Fluss (2×1) ----------
def('bs_liebe', 2, 1, 72, m => {
  gnd(m, 0.5, 0.5, 31.5, 15.5, blob(gravel(792), 15, 8, 12, 5.5, 790));
  const WH = lin('#f0ece0'), GRN = lin('#3e6a4a');
  // Rosenbogen (weißes Spalier) hinter der Bank
  for (const x of [5, 25]) { m.box(x - 0.6, 2, 0, x + 0.6, 3.2, 13, mFlat(WH), mFlat(WH)); m.box(x - 0.6, 4.6, 0, x + 0.6, 5.8, 13, mFlat(WH), mFlat(WH)); for (let z = 2; z < 13; z += 2.2) m.tube([x, 2.6, z], [x, 5.2, z], 0.18, o => { o.c = WH; }); }
  for (const yy of [2.6, 5.2]) { const pts = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * Math.PI; pts.push([15 - Math.cos(a) * 10, yy, 13 + Math.sin(a) * 4.5]); } m.poly(pts, 0.35, o => { o.c = WH; }); }
  for (let i = 0; i < 46; i++) { const k = hash(i, 1, 793); let x, z; if (i < 12) { x = 5 + (hash(i, 5, 793) - 0.5) * 2; z = 1 + i * 1.05; } else if (i < 24) { x = 25 + (hash(i, 5, 793) - 0.5) * 2; z = 1 + (i - 12) * 1.05; } else { const a = (i - 24) / 21 * Math.PI; x = 15 - Math.cos(a) * 10; z = 13 + Math.sin(a) * 4.5 + (k - 0.5) * 1.2; }
    const rose = hash(i, 2, 794) > 0.45; m.ell(x, 4 + (k - 0.5) * 1.4, z, rose ? 0.9 : 1.2, rose ? 0.8 : 1, rose ? 0.9 : 1, (o, t) => { o.c = rose ? (hash(i, 3, 795) > 0.4 ? lin('#e05070') : lin('#f4a0b4')) : mulc(P.hecke2, 0.8 + hash(i, Math.floor(t * 2), 796) * 0.4); o.sp = 0.12; }); }
  // Bank mit Lehne und Armlehnen (Holz weiß-grün), zeigt zum Fluss (+Y)
  const slat = (o, u, v) => { o.c = mulc(WH, (Math.floor(v / 0.9) % 2) ? 1 : 0.86); o.sp = 0.1; };
  m.box(8, 6.4, 3.2, 22, 9.6, 4, mFlat(mulc(WH, 0.8)), (o, u, v) => { o.c = mulc(WH, (Math.floor(v / 0.8) % 2) ? 1 : 0.84); });
  m.box(8, 6, 4.6, 22, 6.6, 9.6, slat, mFlat(WH));
  Q(m, 'y', 6.7, 13.6, 16.4, 6, 8.4, (o, u, v) => { const x = (u - 1.4) / 1.2, y = (v - 1.4) / 1.2; if ((x * x + y * y - 1) ** 3 - x * x * y * y * y > 0) { o.skip = true; return; } o.c = lin('#d0304a'); o.bias = 0.5; });
  for (const x of [8.3, 21.7]) { m.box(x - 0.5, 6.4, 0, x + 0.5, 9.8, 3.2, mFlat(GRN), mFlat(GRN)); m.box(x - 0.5, 6.2, 4, x + 0.5, 9.8, 6.2, mFlat(GRN), mFlat(GRN)); m.box(x - 0.7, 6.2, 6.2, x + 0.7, 10.2, 6.8, mFlat(GRN), mFlat(GRN)); }
  // Laterne (grüner Mast, warmes Licht)
  m.tube([27.5, 10, 0], [27.5, 10, 13], 0.45, o => { o.c = GRN; o.sp = 0.4; o.sh = 30; }); m.cyl(27.5, 10, 1, 0, 1.2, mFlat(GRN));
  m.box(26.3, 8.8, 13, 28.7, 11.2, 16.2, (o, u, v) => { const f = u < 0.35 || u > 2.05 || v < 0.4 || v > 2.8; o.c = f ? GRN : lin('#ffe2a0'); if (!f) { o.e = E(P.warm, 2.8); o.sp = 0.8; } }, mFlat(GRN));
  m.cone(27.5, 10, 1.9, 0.2, 16.2, 2, o => { o.c = GRN; o.sp = 0.4; }); m.light(27.5, 10, 14.6, 58, P.warm, 1.2, 'lamp');
  // Geländer am Fluss mit Liebesschlössern
  m.tube([1, 14.2, 3.4], [31, 14.2, 3.4], 0.3, o => { o.c = IRON; o.sp = 0.5; }); m.tube([1, 14.2, 1.8], [31, 14.2, 1.8], 0.2, o => { o.c = IRON; });
  for (let x = 1; x <= 31; x += 5) m.box(x - 0.3, 13.9, 0, x + 0.3, 14.5, 3.6, mFlat(IRON));
  for (let i = 0; i < 13; i++) { const x = 2.4 + i * 2.2 + (hash(i, 1, 797) - 0.5); m.box(x, 14.4, 2.2 + hash(i, 2, 797) * 0.6, x + 0.9, 14.8, 3.1 + hash(i, 2, 797) * 0.6, o => { o.c = [P.gold, lin('#d0304a'), P.blau, P.rosa, lin('#c0c8d0')][i % 5]; o.sp = 0.8; o.sh = 50; }); }
  flower(m, 2.5, 9, P.rosa); flower(m, 3, 11.5, P.rot); flower(m, 29.5, 4, P.weiss);
});
// ---------- 11 Picknick unterm Apfelbaum (2×2) ----------
def('bs_picknick', 2, 2, 70, m => {
  tree(m, 10, 10, 1.25, P.laub, P.laub2, P.laubH, 802, P.rot);
  for (let i = 0; i < 6; i++) { const ax = 5 + hash(i, 1, 803) * 12, ay = 5 + hash(i, 2, 803) * 12; m.ell(ax, ay, 0.9, 0.8, 0.8, 0.8, (o, t, p) => { o.c = mulc(P.rot, p < 0.9 ? 1.12 : p > 2 ? 0.7 : 0.92); o.sp = 0.1; o.sh = 10; }); if (WART.K2.hd.fein()) m.tube([ax, ay, 1.6], [ax + 0.15, ay, 2.1], 0.12, o => { o.c = C.bark; }); }   /* 46-HD: matte Äpfel mit Stiel statt Glanzstrichen */
  m.top(15, 16, 27, 26, 0.6, (o, u, v) => { const a = Math.floor(u / 2) % 2, b = Math.floor(v / 2) % 2; o.c = a ^ b ? P.rot : P.weiss; if (a && b) o.c = lin('#e8c0b8'); o.noH = true; });
  m.box(17, 18, 0.6, 21, 21, 3.4, (o, u, v) => { o.c = mulc(STRAW, (Math.floor(u * 1.5) + Math.floor(v * 1.5)) % 2 ? 0.8 : 1); }, mFlat(lin('#c8a0a0')));
  m.poly([[17.5, 19.5, 3.4], [19, 19.5, 6], [20.5, 19.5, 3.4]], 0.25, o => { o.c = C.woodD; });
  m.ell(23.5, 22, 1.5, 0.9, 0.9, 1.3, o => { o.c = lin('#5a2a4a'); o.sp = 0.7; o.sh = 50; }); m.cyl(23.5, 22, 0.35, 2.6, 3.8, mFlat(lin('#3a1a2a')));
  for (const [x, y] of [[22, 18], [25, 24]]) m.cyl(x, y, 1.2, 0.6, 1, mFlat(P.weiss), mFlat(P.weiss));
  m.ell(21.5, 24.5, 1.1, 1.2, 1.2, 0.5, o => { o.c = P.brot; });
  bench(m, 5, 25, 'x', P.braun);
});
// kleine Pixelschrift (3×5) für Holzschilder
const FONT = { A: ['010', '101', '111', '101', '101'], R: ['110', '101', '110', '101', '101'], T: ['111', '010', '010', '010', '010'], H: ['101', '101', '111', '101', '101'], U: ['101', '101', '101', '101', '111'], S: ['011', '100', '010', '001', '110'], "'": ['010', '010', '000', '000', '000'] };
function signText(m, f, pl, a0, z0, txt, px, bg, fg) {   // Schild auf +Y- (f='y') oder +X-Fläche, a0 = linke Kante, z0 = Unterkante
  const cols = txt.length * 4 + 1, w = cols * px, h = 7 * px;
  Q(m, f, pl, a0, a0 + w, z0, z0 + h, (o, u, v) => { o.bias = 0.4; const c = Math.floor(u / px), r = 4 - Math.floor((v - px) / px), ch = txt[Math.floor((c - 1) / 4)], k = (c - 1) % 4;
    o.c = mulc(bg, 0.9 + hash(Math.floor(u / 2), 1, 830) * 0.15); if (u < px * 0.6 || u > w - px * 0.6 || v < px * 0.6 || v > h - px * 0.6) { o.c = mulc(bg, 0.6); return; }
    if (c >= 1 && k < 3 && r >= 0 && r < 5 && FONT[ch] && FONT[ch][r][k] === '1') o.c = fg; });
}
// ---------- 12 Arthurs Baumhaus (2×2) ----------
def('bs_baumhaus', 2, 2, 100, m => {
  gnd(m, 0.5, 0.5, 31.5, 31.5, blob(dirt(811), 15, 16, 10, 10, 812));
  m.cyl(13, 12, 3.4, 0, 34, (o, u, v) => { o.c = mulc(C.bark, 0.8 + hash(Math.floor(u * 1.5), Math.floor(v / 2), 813) * 0.4); o.dn = [(hash(Math.floor(u * 1.5), 1, 814) - 0.5) * 0.6, 0, 0]; });
  for (const [dx, dy] of [[-4, 3], [4, -2], [3, 4]]) m.tube([13, 12, 1.5], [13 + dx, 12 + dy, 0], 1.2, o => { o.c = C.bark; });
  for (const [dx, dy, dz, r] of [[0, 0, 38, 11], [-7, 4, 33, 7], [7, -4, 34, 7.5], [-5, -6, 36, 7]]) m.ell(13 + dx, 12 + dy, dz, r, r, r * 0.8, (o, t, p, X, Y, Z) => { const n = KORN(X * 2, Y * 2 + Z * 2, 815); o.c = mulc(n > 0.86 ? P.laubH : n > 0.5 ? P.laub2 : P.laub, 0.72 + n * 0.5); o.dn = [(n - 0.5) * 0.9, (KORN(Z * 2, X * 2, 816) - 0.5) * 0.9, 0]; }, null, 26);
  // Plattform
  m.box(3, 4, 15.5, 25, 24, 16.8, wood(C.wood2, 817), (o, u, v, X) => { o.c = mulc(C.wood, (X % 2.4) < 0.4 ? 0.6 : 0.95 + hash(Math.floor(X / 2.4), 1, 818) * 0.2); });
  for (const [x, y] of [[3.6, 23.4], [24.4, 23.4], [24.4, 4.6]]) m.tube([x, y, 0], [x, y, 15.5], 0.7, o => { o.c = C.woodD; });
  m.tube([3.6, 23.4, 6], [10, 23.4, 15.4], 0.35, o => { o.c = C.woodD; }); m.tube([24.4, 23.4, 6], [18, 23.4, 15.4], 0.35, o => { o.c = C.woodD; });
  // Hütte: Bretter, rotes Dach, Fenster mit Vorhang, Tür
  const BR = lin('#a8744a');
  m.box(6, 6, 16.8, 20, 18, 26, (o, u, v) => { o.c = mulc(BR, (v % 2.6) < 0.45 ? 0.62 : 0.88 + hash(Math.floor(u / 6), Math.floor(v / 2.6), 819) * 0.22); o.sp = 0.05; }, mFlat(C.wood));
  m.roofX(5, 5.4, 21, 18.6, 26, 5, 1.1, (o, u, v, X, Y) => slate(o, u, v, X, Y, 820, P.zRot, P.zRot2, P.zRot3, 0.2), wood(BR, 821));
  Q(m, 'y', 18.1, 7.6, 11.6, 16.8, 23.6, (o, u, v) => { o.bias = 0.3; o.c = (u < 0.5 || u > 3.5 || v > 6.3) ? C.woodD : mulc(lin('#3a5a8a'), (Math.floor(u) % 2) ? 0.85 : 1); if (Math.abs(u - 2.9) < 0.35 && Math.abs(v - 3.4) < 0.35) o.c = P.gold; });   // blaue Tür
  const curtain = (o, u, v, w) => { o.bias = 0.3; const f = u < 0.5 || v < 0.5 || u > w - 0.5 || v > 3.9; if (f) { o.c = P.weiss; return; } const side = u < 1.3 || u > w - 1.3; if (side) { o.c = mulc(lin('#d04a3a'), (Math.floor(v * 2) % 2) ? 0.85 : 1); return; } o.c = C.glass; o.sp = 0.9; o.sh = 60; o.e = E(P.warm, 1.2); };
  Q(m, 'y', 18.1, 13.6, 18, 19.4, 23.8, (o, u, v) => curtain(o, u, v, 4.4)); m.light(15.8, 21, 21.5, 40, P.warm, 0.8, 'win');
  Q(m, 'x', 20.1, 9, 13.4, 19.4, 23.8, (o, u, v) => curtain(o, u, v, 4.4));
  // Geländer vorne + Schild „ARTHUR'S“
  for (let x = 3.4; x <= 25; x += 2.4) m.box(x - 0.25, 23.6, 16.8, x + 0.25, 24, 19.6, mFlat(C.woodD));
  m.box(3, 23.6, 19.6, 25, 24.2, 20.3, mFlat(C.wood), mFlat(C.wood));
  // Strickleiter an der rechten Seite (+X)
  for (const y of [17.5, 20.5]) m.tube([26.6, y, 0.4], [25.4, y, 16], 0.18, o => { o.c = C.rope; });
  for (let z = 1.6; z < 16; z += 2.2) m.tube([26.6 - z * 0.075, 17.5, z], [26.6 - z * 0.075, 20.5, z], 0.28, o => { o.c = C.wood; });
  // Seilschaukel an einem Ast rechts hinten
  m.tube([14, 10, 27], [30, 6, 24.5], 0.8, o => { o.c = C.bark; });
  for (const y of [5, 8]) m.tube([28.6, y, 24.2], [28.6, y, 5.2], 0.12, o => { o.c = C.rope; });
  m.box(27.4, 4.4, 4.6, 29.8, 8.6, 5.3, mFlat(lin('#d04a3a')), mFlat(lin('#e05a48')));
  // Fähnchen auf dem Dach
  m.tube([19.5, 12, 30], [19.5, 12, 36], 0.2, o => { o.c = C.woodD; }); Q(m, 'y', 12.1, 19.7, 23.5, 33.4, 36, (o, u, v) => { o.c = (u + v) % 2 < 1 ? P.gelb : P.blau; o.bias = 0.2; });
  lantern(m, 4.5, 20.5, 16.8, P.warm, 0.8);
});
// ---------- 13 Hexenhütte im Moor (2×2) ----------
def('bs_hexe', 2, 2, 90, m => {
  gnd(m, 0.5, 0.5, 31.5, 31.5, blob(moss(831), 15, 15, 15, 15, 830));
  m.top(22, 3, 30, 10, 0.5, (o, u, v, X, Y) => { const d = ((X - 26) / 4) ** 2 + ((Y - 6.5) / 3.2) ** 2; if (d > 1) { o.skip = true; return; } o.c = d > 0.75 ? lin('#2a2a1a') : mixc(lin('#1a2a1e'), lin('#2a4a2a'), fbm(X * 0.4, Y * 0.4, 832, 2)); o.sp = 0.8; o.sh = 60; o.noH = true; });
  const x0 = 4, x1 = 21, y0 = 5, y1 = 20;
  m.box(x0, y0, 0, x1, y1, 3, stone(833), mFlat(C.rock2));
  m.box(x0, y0, 3, x1, y1, 11, (o, u, v, X, Y, Z) => { wood(lin('#4a3828'), 834)(o, u, v); if (fbm(X * 0.2 + Y * 0.2, Z * 0.3, 835, 2) > 0.62) o.c = mixc(o.c, MOSS, 0.6); }, mFlat(lin('#3a2a1e')));
  // schiefes, tiefes Dach (Stroh mit Moos)
  m.roofX(x0, y0, x1, y1, 11, 9, 1.2, (o, u, v, X, Y, Z) => { const n = fbm(X * 0.3, Y * 0.3 + Z * 0.2, 836, 3); o.c = mulc(mixc(lin('#6a5a32'), MOSS, n > 0.5 ? 0.75 : 0.25), 0.75 + KORN(X * 2, Z * 3, 837) * 0.35); o.dn = [0, 0, (hash(Math.floor(X * 3), Math.floor(Y), 838) - 0.5) * 0.5]; }, wood(lin('#4a3828'), 839));
  m.box(7, 8, 17, 10, 11, 27, stone(840)); m.box(6.5, 7.5, 27, 10.5, 11.5, 28, mFlat(C.rock2)); m.smoke.push([8.5, 9.5, 28.5]);
  doorY(m, 7, 4.4, 8, y1, lin('#3a2a3a'));
  disc(m, 'y', y1 + 0.2, 15.5, 7.2, 2.2, (o, d, an) => { if (d > 1.7) { o.c = lin('#2a1f16'); return; } o.c = mixc(GLOW, P.gelb, 0.1); o.e = E(GLOW, 2.2); o.sp = 0.9; if (Math.abs(Math.sin(an * 2)) < 0.12) { o.c = lin('#2a1f16'); o.e = null; } });
  windowX(m, 10, 5.5, 3, 3, x1 + 0.1);
  m.light(16, y1 + 4, 7, 56, GLOW, 1.1, 'lamp');
  // Kessel mit grünem Gebräu
  m.ell(14, 26, 2.6, 3, 3, 2.6, (o, t, p, X, Y, Z) => { if (Z > 4.6) { o.skip = true; return; } o.c = lin('#1c1c22'); o.sp = 0.6; o.sh = 40; });
  m.top(11.2, 23.2, 16.8, 28.8, 4.4, (o, u, v, X, Y) => { const d = Math.hypot(X - 14, Y - 26); if (d > 2.7) { o.skip = true; return; } o.c = d > 2.3 ? lin('#2a2a30') : GLOW; if (d <= 2.3) { o.e = E(GLOW, 1.6 + KORN(X * 2, Y * 2, 841) * 1.2); o.sp = 0.6; } });
  for (const [x, y] of [[11.5, 24], [16.5, 24], [14, 28.6]]) m.tube([x, y, 0], [x, y, 2], 0.3, o => { o.c = IRON; });
  m.ell(14, 26, 0.4, 1.4, 1.4, 0.6, o => { o.c = C.fire; o.e = E(C.fire, 2); });
  m.light(14, 26, 6, 40, GLOW, 0.9, 'lamp');
  // Besen an der Wand, Kürbisse, toter Baum
  m.tube([21.6, 17, 0.5], [21.6, 14, 10], 0.25, o => { o.c = C.woodD; }); m.cone(21.6, 17.2, 1.3, 0.4, 0, 3, o => { o.c = STRAW; });
  pumpkin(m, 4, 24, 1.6); pumpkin(m, 6.5, 26.5, 1.1); pumpkin(m, 24, 15, 1.3);
  m.tube([27, 26, 0], [27.5, 25, 14], 0.9, o => { o.c = C.bark2; }); m.tube([27.4, 25.4, 9], [31, 23, 13], 0.4, o => { o.c = C.bark2; }); m.tube([27.5, 25, 12], [24.5, 27, 16], 0.35, o => { o.c = C.bark2; }); m.tube([27.5, 25, 14], [28.5, 24, 18], 0.3, o => { o.c = C.bark2; });
  m.ell(30.6, 23.2, 13.8, 0.9, 0.7, 1.1, o => { o.c = lin('#2a2420'); }); m.ell(31, 23.6, 14.4, 0.35, 0.3, 0.3, o => { o.c = P.gelb; o.e = E(P.gelb, 1.2); });   // Eule
});
// ---------- 14 Telefonzelle (1×1) ----------
def('bs_telefon', 1, 1, 64, m => {
  gnd(m, 0.5, 0.5, 15.5, 15.5, (o, u, v, X, Y) => { o.c = mulc(P.beton, 0.86 + H2(X, Y, 851) * 0.16); if ((X % 8) < 0.5 || (Y % 8) < 0.5) o.c = mulc(o.c, 0.78); });
  const x0 = 4, x1 = 12, y0 = 4, y1 = 12, RED = lin('#c8302a');
  m.box(x0, y0, 0, x1, y1, 0.8, mFlat(mulc(RED, 0.7)));
  const pane = (o, u, v) => { const fr = u < 1 || u > 7 || v < 2 || v > 15 || Math.abs(u - 4) < 0.45 || Math.abs(v - 8.5) < 0.5; o.bias = 0.1; if (fr) { o.c = RED; o.sp = 0.35; o.sh = 30; return; } o.c = mixc(lin('#6a8a9a'), lin('#a8c4d0'), (u + v) % 3 < 0.6 ? 0.8 : 0.1); o.sp = 0.9; o.sh = 70; o.e = E(lin('#fff2d0'), 0.12); };
  m.box(x0, y0, 0.8, x1, y1, 17.6, pane, mFlat(RED));
  for (const f of ['x', 'y']) Q(m, f, (f === 'x' ? x1 : y1) + 0.15, 4.5, 11.5, 15.8, 17.4, (o, u) => { o.bias = 0.3; o.c = P.weiss; o.e = E(P.weiss, 1.4); if (u > 1 && u < 6 && hash(Math.floor(u * 1.5), 1, 852 + f.length) > 0.45) { o.c = P.schwarz; o.e = null; } });
  m.box(x0 - 0.4, y0 - 0.4, 17.6, x1 + 0.4, y1 + 0.4, 18.6, mFlat(RED)); m.ell(8, 8, 18.6, 4.2, 4.2, 1.6, o => { o.c = RED; o.sp = 0.3; }, null, 18.6);
  m.box(6, 6, 7, 10, 7, 11, mFlat(P.schwarz)); m.box(7, 7, 9.5, 8.5, 7.8, 10.5, mFlat(P.anthr));
  m.light(8, 8, 14, 40, lin('#fff2d0'), 0.9, 'lamp');
  m.ell(13.5, 13.5, 1, 1.2, 1.2, 1, o => { o.c = P.hecke2; });
});
// ---------- 15 Hölzerner Aussichtsturm auf Steinsockel (2×2) ----------
def('bs_turm', 2, 2, 110, m => {
  gnd(m, 0.5, 0.5, 31.5, 31.5, blob(gravel(862), 16, 17, 13, 13, 860));
  const B0 = 7, B1 = 25, top = 30, PL = 3.2;
  m.box(B0 - 1, B0 - 1, 0, B1 + 1, B1 + 1, PL, (o, u, v, X, Y, Z) => stoneBlocks(o, u, v, X, Y, Z, 863, 4, 1.6, lin('#a8a090'), lin('#8a8274')), (o, u, v, X, Y) => { o.c = mulc(lin('#b0a898'), 0.85 + H2(X, Y, 864) * 0.2); });
  const BW = lin('#8a5e38'), BWd = lin('#6a4428');
  const post = (x, y) => m.box(x - 0.9, y - 0.9, PL, x + 0.9, y + 0.9, top, (o, u, v) => { o.c = mulc(BW, 0.85 + hash(Math.floor(u * 2), Math.floor(v / 3), 865) * 0.2); o.sp = 0.05; }, mFlat(BWd));
  post(B0 + 1, B0 + 1); post(B1 - 1, B0 + 1); post(B0 + 1, B1 - 1); post(B1 - 1, B1 - 1);
  const brace = (a, b) => m.tube(a, b, 0.45, o => { o.c = BWd; });
  for (const [z0, z1] of [[PL, PL + 9], [PL + 9, PL + 18], [PL + 18, top]]) {   // Andreaskreuze auf den sichtbaren Seiten (+X, +Y)
    brace([B1 - 1, B0 + 1, z0], [B1 - 1, B1 - 1, z1]); brace([B1 - 1, B1 - 1, z0], [B1 - 1, B0 + 1, z1]);
    brace([B0 + 1, B1 - 1, z0], [B1 - 1, B1 - 1, z1]); brace([B1 - 1, B1 - 1, z0], [B0 + 1, B1 - 1, z1]);
    m.box(B0 + 0.4, B1 - 1.4, z1 - 0.6, B1 - 0.4, B1 - 0.4, z1, mFlat(BW), mFlat(BW)); m.box(B1 - 1.4, B0 + 0.4, z1 - 0.6, B1 - 0.4, B1 - 0.4, z1, mFlat(BW), mFlat(BW));
  }
  // Treppe im Inneren: Wangen + Stufen, zwei Läufe mit Podest
  const stairs = (x0, y0, x1, y1, z0, z1) => { const n = 9; m.tube([x0, y0 - 1.2, z0], [x1, y1 - 1.2, z1], 0.35, o => { o.c = BWd; }); m.tube([x0, y0 + 1.2, z0], [x1, y1 + 1.2, z1], 0.35, o => { o.c = BWd; }); for (let k = 0; k <= n; k++) { const t = k / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, z = z0 + (z1 - z0) * t; m.box(x - 0.8, y - 1.3, z, x + 0.8, y + 1.3, z + 0.5, mFlat(BW), mFlat(lin('#a07448'))); } };
  stairs(10, 21, 21, 21, PL, PL + 13); m.box(19.5, 11, PL + 13, 23, 22.5, PL + 13.6, mFlat(BW), mFlat(lin('#a07448')));
  stairs(21, 12.5, 11, 12.5, PL + 13, top - 0.2);
  // Plattform mit Geländer
  m.box(B0 - 1, B0 - 1, top, B1 + 1, B1 + 1, top + 1.2, wood(BWd, 866), (o, u, v, X) => { o.c = mulc(lin('#a87c4e'), (X % 2.2) < 0.35 ? 0.62 : 0.92 + hash(Math.floor(X / 2.2), 1, 867) * 0.15); });
  for (let a = B0 - 0.6; a <= B1 + 0.6; a += 2) { m.box(a - 0.25, B1 + 0.4, top + 1.2, a + 0.25, B1 + 0.9, top + 5, mFlat(BW)); m.box(B1 + 0.4, a - 0.25, top + 1.2, B1 + 0.9, a + 0.25, top + 5, mFlat(BW)); }
  m.box(B0 - 1, B1 + 0.2, top + 5, B1 + 1, B1 + 1, top + 5.8, mFlat(BW), mFlat(lin('#a87c4e'))); m.box(B1 + 0.2, B0 - 1, top + 5, B1 + 1, B1 + 1, top + 5.8, mFlat(BW), mFlat(lin('#a87c4e')));
  // Dach auf vier Eckpfosten
  for (const [x, y] of [[B0 + 2, B0 + 2], [B1 - 2, B0 + 2], [B0 + 2, B1 - 2], [B1 - 2, B1 - 2]]) m.box(x - 0.5, y - 0.5, top + 1.2, x + 0.5, y + 0.5, top + 12, mFlat(BWd));
  m.hip(B0 + 2, B0 + 2, B1 - 2, B1 - 2, top + 12, 8, 1.2, (o, u, v, X, Y) => slate(o, u, v, X, Y, 868, P.zGruen, P.zGruen2, P.zGruen3, 0.1));
  m.tube([16, 16, top + 19], [16, 16, top + 27], 0.25, o => { o.c = IRON; o.sp = 0.5; }); Q(m, 'y', 16.15, 16.3, 22.5, top + 23, top + 27, (o, u, v) => { o.bias = 0.2; o.c = v > 1.5 ? P.rot : P.weiss; });
  // Fernrohr auf der Plattform (Messing auf Dreibein)
  for (const [dx, dy] of [[-1, 0.6], [1, 0.6], [0, -1.1]]) m.tube([21.5 + dx, 21.5 + dy, top + 1.2], [21.5, 21.5, top + 4.6], 0.18, o => { o.c = IRON; });
  m.tube([20.2, 20.2, top + 4.4], [23.6, 23.6, top + 5.6], 0.6, o => { o.c = lin('#c8a046'); o.sp = 0.8; o.sh = 50; });
  // unten: Bank und Wegweiser
  bench(m, 2, 27.5, 'x', P.braun);
  m.box(28, 27.5, 0, 28.6, 28.1, 8, mFlat(C.woodD)); Q(m, 'y', 28.3, 26.4, 31, 5.6, 7.4, (o, u, v) => { o.bias = 0.3; o.c = mulc(lin('#e8d6a8'), 0.95); if (v > 0.5 && v < 1.3 && u > 0.8 && u < 3.8 && (Math.floor(u * 2) % 2)) o.c = lin('#5a2a14'); });
  lantern(m, 16, 16, top + 6.6, P.warm, 0.8);
});
def('bs_x', 1, 1, 8, () => {});
})();
