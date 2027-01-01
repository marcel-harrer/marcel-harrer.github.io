// Fogwick – 73-FEIN, Paket 2: Plattenladen, Computerladen, Comicladen, Friseur, Bücherei (je 4 Stufen, 4 Drehungen) in der feinen Pixelart des Postamts.
// Stil-Anleitung und Bauteile: js/art-fein73.js, weitere Bauteile aus js/art-fein73b.js. Ersetzt die Modelle aus art-neu.js, auch im Bau-Thread (js/hdworker.js).
// Jedes Haus hat eine eigene Form: Platten = hoher Dachboden-Giebel in Violett · Computer = rote Scheune mit Schüssel (4: Silo als Rechenturm) · Comics = bunter Flachdach-Eckladen mit Sprechblase · Friseur = rosa Tonnendach mit runden Fenstern · Bücherei = Steinhaus mit Säulen-Vordach.
(() => {
'use strict';
const K = window.WART && WART.K2, H = K && K.HDA, S7 = K && K.F73; if (!K || !H || !S7 || !S7.PROFIL) { console.warn('art-fein73c: Bauteile fehlen'); return; }
const { P, E, lin, mulc, mixc, hash, pick } = K, { F, TOP, G, B, CYL, T, BMP, WIN, DOOR, AWN, NEON, TUBE, BED, BUSH, TREE, BENCH, BIN, BIKE, PARASOL, CHAIN, gBet, gKies, gTile, mPutz, tw, GLO, GLU, DARK } = H;
const { Z, ZIEGELWAND, FENSTER, FALLROHR, GESIMSDACH, KAMIN, LUEFTER, HECKE, ZAUN, KUEBEL, LATERNE, PAKET, PAKETSTAPEL, GRUND, gWeg, reg, GROSS, PROFIL, FALZ, ZIEGELM, KLEIN, BLOCKSCHRIFT, MINI } = S7;
const fein = m => m.K > 1, r5 = x => Math.round(x * 2) / 2;
const C = { viol: lin('#8660a8'), violD: lin('#71509a'), pink: lin('#e8559a'), rot: lin('#cc3b2e'), scheune: lin('#b23a2c'), leucht: lin('#8dff9a'), nacht: lin('#14301e'), gelb: lin('#f4c42c'), blau: lin('#2f66b8'), rosa: lin('#f3b6c6'), rosaD: lin('#dc8ba2'), tuerk: lin('#3fb0a8'), sand: lin('#d6c7a4'), sandD: lin('#bfae8a'), gruen: lin('#2f5c48'), schw: lin('#1c1a24'), grau: lin('#6a6e7c') };
const BUNT = [C.rot, C.gelb, C.blau, P.gruen, P.orange, C.pink, Z.weiss];
// ---------- Bauteile ----------
// Schrift in voller Größe auf jeder Wand (fein und normal)
const SCHRIFT = (m, f, pl, a, z, s, col, glow) => { if (fein(m)) T(m, f, pl, a, z, s, col, { glow, hot: 0, bias: 1.4 }); else BLOCKSCHRIFT(m, f, pl, Math.round(a), Math.round(z), s, KLEIN, 1, col, glow); };
// Schallplatte auf einer Wand: Rillen, Glanz, farbiges Etikett; neon = leuchtender Rand
function PLATTE(m, f, pl, c, z, r, lab, neon) { F(m, f, pl, c - r, c + r, z - r, z + r, (o, u, v) => { const x = u - r, y = v - r, d = Math.hypot(x, y); if (d > r + 0.05) { o.skip = true; return; } if (d > r - 0.6) { o.c = neon ? mixc(neon, Z.weiss, 0.3) : lin('#3a3844'); if (neon) o.e = E(neon, 1.5); return; } if (d < Math.min(0.5, r * 0.1)) { o.c = C.schw; return; } if (d < r * 0.38) { o.c = d > r * 0.38 - 0.5 && fein(m) ? mulc(lab, 1.3) : lab; o.e = E(lab, 0.25); return; } const g = Math.abs(Math.sin(Math.atan2(y, x) + 0.75)); o.c = g < 0.16 ? lin('#7d7a8c') : mulc(C.schw, fein(m) && Math.floor(d * 2) % 2 ? 1.7 : 1); o.sp = 0.5; }, 0.4); }
// Holzkiste mit Schallplatten oder Heften (Reiter entlang X)
function KISTE(m, x, y, w, sd) { B(m, x, y, 0, x + w, y + 3, 2.5, (o, u, v) => { o.c = mulc(Z.holz, v % 1.25 < 0.5 ? 0.72 : 1.04); }, Z.holzD); for (let k = 0; k < (w - 1) * 2; k++) { const c = pick(Math.floor(hash(k, sd, 7801) * 9), BUNT); B(m, x + 0.5 + k * 0.5, y + 0.5, 2.5, x + 1 + k * 0.5, y + 2.5, 3.5 + (hash(k, sd, 7802) > 0.6 ? 0.5 : 0), c, mulc(c, 1.15)); } }
// Lautsprecherbox
function BOX(m, x, y, h, ring) { B(m, x, y, 0, x + 3, y + 2.5, h, (o, u, v, w, hh, f) => { o.c = f === 'y' ? mulc(C.schw, 1.3) : mulc(Z.holzD, 0.9); if (f !== 'y') return; for (const [cz, r] of [[1.5, 1.25], [h - 1.25, 0.75]]) { const d = Math.hypot(u - 1.5, v - cz); if (d < r) { o.c = d > r - 0.5 ? ring : d < 0.4 ? P.chrom : mulc(C.grau, 0.7); return; } } }, mulc(Z.holzD, 1.1)); }
// Giebelrosette, rundes Fenster mit Inhalt
function RUND(m, f, pl, c, z, r, fr, inner, light) { F(m, f, pl, c - r, c + r, z - r, z + r, (o, u, v) => { const x = u - r, y = v - r, d = Math.hypot(x, y); if (d > r + 0.05) { o.skip = true; return; } if (d > r - (fein(m) ? 0.75 : 1)) { o.c = mulc(fr, y < -r * 0.5 ? 0.85 : 1.05); return; } o.c = mixc(GLU, GLO, v / (2 * r)); o.sp = 0.8; o.sh = 50; o.e = E(P.warm, 0.95); if (Math.abs(x + y * 0.8 + r * 0.45) < 0.4) o.c = mixc(o.c, Z.weiss, 0.4); if (inner) inner(o, x, y, r); }, 0.35); if (light) { const q = H.FXY(f, pl, c, 4); m.light(q[0], q[1], z, 30, P.warm, light, 'win'); } }
// Satellitenschüssel: Schale nach vorn oben, Mast und Empfänger
function SCHUESSEL(m, x, y, z, r) { TUBE(m, [x, y, z], [x, y, z + r + 1], 0.45, P.blechD, 0.3); const cz = z + r + 1.5, s = m.K > 2 ? 0.2 : m.K > 1 ? 0.3 : 0.5; for (let d = 0; d <= r + 1e-6; d += s) for (let a = 0; a < 6.283; a += s / Math.max(d, s)) { const u = Math.cos(a) * d, w = Math.sin(a) * d, t = d * d / (r * 3); for (const vo of [1, -1]) { const o = m.reset(); o.c = d > r - 0.5 ? mulc(Z.weiss, 1.05) : vo > 0 ? mixc(lin('#b9c2cc'), Z.weiss, 0.3 + (w / r) * 0.3) : P.blech; o.sp = 0.3; o.noH = true; m.put(x + u, y + t * 0.8 - w * 0.55 + vo * 0.1, cz + w * 0.83 + t * 0.55, 0, vo * 0.83, vo * 0.55); } } TUBE(m, [x, y + 0.5, cz], [x, y + r * 0.75, cz + r * 0.5], 0.25, P.anthr); m.ell(x, y + r * 0.8, cz + r * 0.55, 0.6, 0.6, 0.6, o => { o.c = C.rot; }); }
// Kabeltrommel, steht auf den Scheiben (Achse X), r = Radius
function TROMMEL(m, x, y, r, w, kab) { for (const a of [x, x + w]) for (const f of 'xl') F(m, f, f === 'x' ? a + 0.5 : a, y - r, y + r, 0, 2 * r, (o, u, v) => { const d = Math.hypot(u - r, v - r); if (d > r + 0.05) { o.skip = true; return; } o.c = d < 0.6 ? DARK : mulc(Z.holz, d > r - 0.5 ? 1.15 : Math.floor(u / 1) % 2 ? 0.92 : 1.02); }, 0.2); for (let a = 0; a < 6.283; a += 0.22 / r) { const c = Math.cos(a), s = Math.sin(a); for (let X = 0; X <= w + 0.5; X += m.h5) { const o = m.reset(), rand = X <= 0.5 || X >= w, R = rand ? r : r - 0.9; o.c = rand ? mulc(Z.holz, 1.1) : mulc(kab, Math.floor(X * 2) % 2 ? 0.8 : 1.1); m.put(x + X, y + c * R, r + s * R, 0, c, s); } } }
// Bildschirm mit grüner Schrift auf einem Rechner (Front +Y)
function RECHNER(m, x, y, z) { B(m, x, y, z, x + 4, y + 3, z + 1, (o, u, v, w, h, f) => { o.c = mulc(Z.creme, 0.94); if (f === 'y' && u > 2 && v > 0.4) o.c = P.anthr; }, Z.creme); B(m, x + 0.5, y + 0.25, z + 1, x + 3.5, y + 2.75, z + 4, (o, u, v, w, h, f) => { o.c = mulc(Z.creme, 0.98); if (f === 'y' && u >= 0.5 && u < 2.5 && v >= 0.75 && v < 2.5) { o.c = fein(m) && v % 1 < 0.5 && u < 2 ? C.leucht : C.nacht; o.e = E(C.leucht, 0.8); } }, Z.creme); }
// Drehständer mit Heften
function STAENDER(m, x, y, h, sd) { TUBE(m, [x, y, 0], [x, y, h + 0.75], 0.3, P.anthr); B(m, x - 1.5, y - 1.5, 1, x + 1.5, y + 1.5, h, (o, u, v, w, hh, f) => { const r = Math.floor(v / 2), i = Math.floor(u / 1.5); if (v % 2 < 0.5) { o.c = P.anthr; return; } o.c = pick(Math.floor(hash(i, r, sd + 'yxbl'.indexOf(f)) * 9), BUNT); if (fein(m) && v % 2 > 1.4) o.c = mixc(o.c, Z.weiss, 0.55); }, P.anthr); }
// Regal mit Büchern als Fensterblick (Rückenfarben ruhig und warm)
const BUCHF = [lin('#a8402f'), lin('#2f5c48'), lin('#34588c'), lin('#c8963a'), lin('#7a4a68'), lin('#d8c49a')];
const BUECHER = (o, u, v, w, h) => { const r = Math.floor(v / 2), b = v % 2; if (b < 0.5) { o.c = Z.holzD; o.e = E(o.c, 0.3); return; } const i = Math.floor(u * (WART.K2.hd && WART.K2.hd.on && WART.K2.hd.on() ? 2 : 1)), q = hash(i, r, 7810); if (q > 0.92 || b > 1.4 + q * 0.6) return; o.c = pick(Math.floor(q * 41), BUCHF); o.e = E(o.c, 0.55); };
const abend = (m, x, y, z, r, c, k) => m.light(x, y, z, r, c, k, 'lamp');

// =====================================================================================================
// Plattenladen „GROOVE ATTIC“ (2×2): 1 violettes Giebelhaus mit Riesenplatte, Kisten, Box → 2 Markise, mehr Kisten, Boxenturm → 3 eigenes Stockwerk, Neonrand, Gartenbank → 4 Neon-Noten, Dachgauben-Licht, Lichterkette mit kleiner Bühne
// =====================================================================================================
reg('records', 2, 2, [60, 60, 70, 72], (m, v, lv) => {
  const c1 = pick(v, [C.viol, lin('#4f7f94'), lin('#a05068'), lin('#5a6aa6')]), ac = pick(v, [C.pink, C.gelb, C.tuerk, P.orange]), x0 = 4, x1 = 30, xm = 17, y0 = 5, y1 = 16, dx = 23, e = lv >= 3 ? 27 : 18.5, rise = 14, wand = ZIEGELWAND({ c1, c2: mulc(c1, 0.84), s: 7820, eck: 0 }), giebel = ZIEGELWAND({ c1, c2: mulc(c1, 0.84), s: 7820, sockel: 0 }), neon = lv >= 3 ? ac : lv === 2 ? mulc(ac, 0.9) : 0;
  GRUND(m, 32, 32, [[1, 16, 30.5, 22, gBet(7821, 4)], [dx - 3, 16, dx + 3, 32, gWeg(dx - 3, dx + 3)], [2, 23, 18, 29, lv === 4 ? gTile(lin('#8a6aa8'), lin('#c9b2d8'), 2, 7822) : gKies(7823)], [7, 2, 14, 5, gBet(7824, 4)]]);
  B(m, x0, y0, 0, x1, y1, e, wand, 0);
  PROFIL(m, y0, y1, x0, x1, e, [[x0 - 1, e - 1], [xm, e + rise], [x1 + 1, e - 1]], ZIEGELM(7825, [lin('#4c4760'), lin('#3f3a52'), lin('#5b5672')]), giebel, { trim: Z.creme });
  for (const f of 'yb') { const pl = f === 'y' ? y1 : y0; PLATTE(m, f, pl, xm, e + 4, 5.5, ac, neon); }
  if (neon) abend(m, xm, y1 + 5, e + 4, 28, ac, 0.5);
  // Schaufenster mit Plattenhüllen, Tür, Schild
  const HUELLEN = (o, u, vv) => { const i = Math.floor(u / 2.5), r = Math.floor(vv / 2.5), a = u % 2.5, b = vv % 2.5; if (a < 0.5 || b < 0.5) { if (b < 0.5) o.c = Z.holzD; return; } o.c = pick(i * 3 + r * 4 + lv, BUNT); o.e = E(o.c, 0.45); if (Math.hypot(a - 1.5, b - 1.5) < 0.6) { o.c = C.schw; o.e = null; } };
  FENSTER(m, 'y', y1, 5.5, 2, 12.5, 7, { mx: 6.25, inner: HUELLEN, light: 0.5, lr: 34, sturz: 0, fr: Z.creme }); DOOR(m, 'y', y1, dx - 2.5, 5, 9, { glass: 2, col: ac, fr: Z.creme }); B(m, dx - 3, y1, 0, dx + 3, y1 + 1.5, 0.75, Z.steinD, Z.stein); abend(m, dx, y1 + 3, 8, 34, P.warm, 0.7);
  GROSS(m, xm, y0, y1, 10.5, ['ATTIC'], { bg: C.schw, fg: lv >= 2 ? mixc(ac, Z.weiss, 0.35) : C.gelb, rim: lv >= 2 ? ac : Z.creme, glow: lv === 1 ? 0.25 : lv === 2 ? 0.7 : 1.1 }); if (lv >= 2) abend(m, xm, y1 + 4, 13, 30, ac, 0.55);
  if (lv >= 2) AWN(m, 'y', y1, 5, 18.5, 9.5, 2, 1.5, C.schw, ac, 1.5);
  if (lv >= 3) for (const f of 'yb') for (const a of [6.5, 14.5, 22.5]) FENSTER(m, f, f === 'y' ? y1 : y0, a, 19.5, 5, 5, { mx: 2.5, light: a === 14.5 ? 0.35 : 0, lr: 24, sturz: 0, fr: Z.creme, glow: a === 22.5 ? C.pink : P.warm });
  // Seiten und Rückwand
  for (const f of 'xl') { const pl = f === 'x' ? x1 : x0; FENSTER(m, f, pl, 8, 2.5, 5, 6, { mx: 2.5, light: 0.3, inner: HUELLEN, fr: Z.creme }); if (lv >= 3) FENSTER(m, f, pl, 8.5, 19.5, 4, 5, { mx: 2, light: 0.2, sturz: 0, fr: Z.creme }); else PLATTE(m, f, pl, 10.5, 13.5, 2.5, ac, 0); }
  DOOR(m, 'b', y0, 8.5, 4, 8.5, { glass: 1, col: ac, fr: Z.creme }); for (const a of [16, 23]) FENSTER(m, 'b', y0, a, 3, 4, 5, { mx: 2, light: a === 16 ? 0.3 : 0, sturz: 0, fr: Z.creme }); KAMIN(m, 25, 6.5, e, e + 11);
  // vor der Tür: Kisten, Boxen
  KISTE(m, 7.5, 18.5, 4.5, 1); KISTE(m, 13, 18.5, 4.5, 2); BOX(m, 3.5, 18.5, lv >= 2 ? 6.5 : 4.5, ac); if (lv >= 2) { BOX(m, 27, 17, 5.5, ac); }
  if (lv <= 2) { BENCH(m, 4, 25, 'x', lin('#5f4a80'), 'b'); if (lv === 2) KISTE(m, 13, 25, 4, 3); else BUSH(m, 15, 26.5, 1.75, 7826, P.flieder); }
  else if (lv === 3) { KISTE(m, 4, 24, 5, 3); KISTE(m, 11, 24, 5, 4); BENCH(m, 7, 27.5, 'x', lin('#5f4a80'), 'y'); }
  else {   // kleine Bühne mit Mikrofon und Keyboard unter der Lichterkette
    B(m, 4, 23.5, 0, 17, 29, 1, (o, u) => { o.c = mulc(Z.holz, u % 2 < 0.5 ? 0.7 : 0.95); }, (o, u) => { o.c = mulc(Z.holz, u % 1.5 < 0.5 ? 0.85 : 1.1); }); BOX(m, 4.5, 24, 4.5, ac); BOX(m, 13.5, 24, 4.5, ac); TUBE(m, [10.5, 27, 1], [10.5, 27, 6], 0.25, P.chrom, 0.5); m.ell(10.5, 27, 6.5, 0.6, 0.6, 0.75, o => { o.c = P.anthr; }); B(m, 8.5, 24.5, 3.5, 12.5, 26, 4.25, C.schw, (o, u) => { o.c = u % 1 < 0.5 ? Z.weiss : mulc(Z.weiss, 0.8); }); for (const a of [9, 12]) B(m, a, 25, 1, a + 0.5, 25.5, 3.5, P.anthr, 0);
    for (const X of [2.5, 18.5]) TUBE(m, [X, 29.5, 0], [X, 29.5, 10], 0.3, P.anthr); CHAIN(m, [2.5, 29.5, 10], [18.5, 29.5, 10], 1.5, 0, [P.nPink, P.nCyan, P.nGelb]); abend(m, 10.5, 29, 8, 30, ac, 0.6);
    for (const [nx, nz, c] of [[6.5, 11.5, P.nCyan], [26, 11.5, P.nGelb]]) { NEON(m, [[nx, y1 + 0.5, nz], [nx, y1 + 0.5, nz + 3.5], [nx + 1.5, y1 + 0.5, nz + 2.75]], c, 0.3, 1.8); m.ell(nx - 0.5, y1 + 0.6, nz, 0.8, 0.4, 0.6, o => { o.c = c; o.e = E(c, 1.8); }); } }
  // rechts: Kübel, Rad, Beet, Hecken
  KUEBEL(m, 28.5, 22, 0); if (lv >= 2) BIKE(m, 28.5, 24.25, ac, 'y'); else BED(m, 27, 24.5, 30, 28.5, 7827, [P.flieder, Z.weiss, C.pink]); HECKE(m, 27, 29.75, 31.25, 31.25, 2.5); HECKE(m, 30.25, 19, 31.25, 29.75, 2.5); HECKE(m, 0.75, 17, 2, 31.25, 2.5); HECKE(m, 2, 30.25, 19, 31.25, 2.5); LATERNE(m, lv === 4 ? 20 : 19, 28, 9);
  HECKE(m, 15, 0.75, 31, 2.25, 2.5); HECKE(m, 1, 0.75, 6, 2.25, 2.5); BIN(m, 16, 3.5, ac); PAKETSTAPEL(m, 21, 2.5, 0.3, 2);
  m.door = [23.1 / 16, 19 / 16]; m.sign = { X: xm, Y: y1, Z: 14, c: 'yellow' };
});

// =====================================================================================================
// Computerladen „BYTE BARN“ (2×2): 1 kleine rote Scheune, Kartons, Kabeltrommel, Schüssel → 2 Vorführtisch, große Fenster → 3 höhere Scheune mit Dachfenstern, zweite Schüssel, Antenne → 4 Silo als Rechenturm mit Leuchtringen
// =====================================================================================================
reg('computers', 2, 2, [58, 58, 66, 68], (m, v, lv) => {
  const rc = pick(v, [C.scheune, lin('#a8452c'), lin('#3c6690'), lin('#8e3a4a')]), dx = [20, 23, 23, 18][lv - 1], x0 = lv === 4 ? 1.5 : 3, x1 = lv === 4 ? 25 : 29, xm = (x0 + x1) / 2, y0 = 5, y1 = 16, e = lv >= 3 ? 17 : 14.5, LG = C.leucht;
  const bretter = (o, u) => { o.c = mulc(rc, u % 2 < 0.5 ? 0.78 : 0.97 + hash(Math.floor(u / 2), 1, 7831) * 0.1); }, wand = (o, u, vv, w, h, f) => { if (vv < 1.5) { o.c = mulc(Z.steinD, vv > 1 ? 1.15 : 0.95); return; } bretter(o, u); if (u < 1 || u > w - 1) o.c = Z.weiss; };
  GRUND(m, 32, 32, [[1, 16, 31, 22, gBet(7832, 4)], [dx - 3, 16, dx + 3, 32, gWeg(dx - 3, dx + 3)], [2, 22, dx - 3, 29.5, gKies(7833)], [18, 2, 25, 5, gBet(7834, 4)]]);
  B(m, x0, y0, 0, x1, y1, e, wand, 0);
  const pts = [[x0 - 0.75, e - 1], [x0 + 3, e + 9], [xm, e + 14], [x1 - 3, e + 9], [x1 + 0.75, e - 1]]; PROFIL(m, y0, y1, x0, x1, e, pts, FALZ(lin('#7d8692')), bretter, { ov: 1 });
  // Fenster mit grünen Bildschirmen
  const SCHIRME = (o, u, vv) => { const k = u % 4; if (vv < 1) { o.c = Z.holz; return; } if (k > 0.4 && k < 3.6 && vv < 4.25) { o.c = Z.creme; o.e = E(o.c, 0.25); if (k > 1 && k < 3 && vv > 1.75 && vv < 3.75) { o.c = vv % 1 < 0.5 && k < 2.5 ? LG : C.nacht; o.e = E(LG, 1.1); } } };
  const FE = lv === 1 ? [[5, 8.5]] : lv === 4 ? [[3, 8.5], [21, 3]] : [[4.5, 12.5]];
  for (const [a, w] of FE) FENSTER(m, 'y', y1, a, 2, w, 6.5, { mx: w > 9 ? 4.25 : w > 5 ? 4.25 : 0, inner: SCHIRME, lit: 0.35, light: 0.5, lr: 32, glow: mixc(LG, P.warm, 0.5), sturz: 0 }); if (lv === 1) FENSTER(m, 'y', y1, 24, 2.5, 3.5, 5.5, { mx: 0, sturz: 0 });
  // Scheunentür mit weißem Kreuz
  DOOR(m, 'y', y1, dx - 2.5, 5, 8.5, { glass: 1, col: mulc(rc, 0.75), fr: Z.weiss }); F(m, 'y', y1, dx - 1.5, dx + 1.5, 0.75, 4, (o, u, vv) => { if (Math.abs(u / 3 - vv / 3.25) < 0.13 || Math.abs(1 - u / 3 - vv / 3.25) < 0.13 || u < 0.4 || u > 2.6 || vv > 2.85 || vv < 0.4) { o.c = Z.weiss; return; } o.skip = true; }, 0.5); B(m, dx - 3, y1, 0, dx + 3, y1 + 1.5, 0.75, Z.steinD, Z.stein); abend(m, dx, y1 + 3, 8, 34, P.warm, 0.6);
  GROSS(m, xm, y0, y1, lv >= 3 ? 10.5 : 10, ['BYTE', 'BARN'], { rand: 0.75, bg: C.nacht, fg: LG, rim: Z.weiss, glow: 0.4 + lv * 0.2 }); abend(m, xm, y1 + 5, 14, 32, LG, 0.3 + lv * 0.08);
  for (const f of 'yb') { const pl = f === 'y' ? y1 : y0; if (lv >= 3) FENSTER(m, f, pl, xm - 2.5, 24.5, 5, 3.5, { mx: 2.5, glow: LG, light: 0.3, lr: 22, sturz: 0 }); else F(m, f, pl, xm - 1.5, xm + 1.5, 23.5, 25.5, (o, u, vv) => { o.c = u < 0.5 || u > 2.5 || vv < 0.5 || vv > 1.5 ? Z.weiss : LG; if (o.c === LG) o.e = E(LG, 0.8); }, 0.3); }
  for (const f of 'xl') FENSTER(m, f, f === 'x' ? x1 : x0, 7.5, 2.5, 6, 5.5, { mx: 3, inner: SCHIRME, lit: 0.35, light: 0.3, glow: mixc(LG, P.warm, 0.5), sturz: 0 });
  DOOR(m, 'b', y0, 19.5, 4, 8, { glass: 1, col: mulc(rc, 0.75) }); for (const a of [5, 12]) FENSTER(m, 'b', y0, a, 2.5, 4.5, 5, { mx: 2, light: a < 6 ? 0.3 : 0, sturz: 0 });
  // Dach: Schüssel, Antenne
  SCHUESSEL(m, x1 - 5.5, 11.5, e + 9.5, lv >= 2 ? 4 : 3.25); if (lv >= 3) { SCHUESSEL(m, x0 + 5, 9, e + 9.5, 2.75); const ax = xm, z = e + 13.5; TUBE(m, [ax, 7, z], [ax, 7, z + 9], 0.3, P.blech, 0.4); for (let k = 0; k < 4; k++) TUBE(m, [ax - 2.5 + k * 0.4, 7, z + 4 + k * 1.5], [ax + 2.5 - k * 0.4, 7, z + 4 + k * 1.5], 0.25, P.blech, 0.4); m.ell(ax, 7, z + 9.5, 0.6, 0.6, 0.6, o => { o.c = P.nRot; o.e = E(P.nRot, 1.5); }); }
  // 4: Silo als Rechenturm
  if (lv === 4) { const sx = 28, sy = 11, r = 3.25; CYL(m, sx, sy, r, 0, 23, (o, u, vv) => { const q = vv % 4; if (q > 2.5 && q < 3.5 && vv > 3) { const an = Math.floor(u * (fein(m) ? 2 : 1)) % 3; o.c = an ? LG : C.nacht; o.e = an ? E(LG, 1.2) : null; return; } o.c = mulc(Z.weiss, q < 0.5 ? 0.76 : 0.94); o.sp = 0.2; }, P.blech); m.ell(sx, sy, 23, r, r, 3, (o, t) => { o.c = Math.floor((t + 7) * 2) % 2 ? P.blech : mulc(P.blech, 0.88); o.sp = 0.4; }, null, 23); abend(m, sx, sy + 6, 13, 30, LG, 0.5); }
  // Vorplatz: Kartons, Kabeltrommel, Vorführtisch
  PAKETSTAPEL(m, 4, 18, 0.3, lv === 1 ? 3 : 5); TROMMEL(m, 4, 25.75, 2.25, 3, C.blau); if (lv >= 2) { const tx = 10.5; B(m, tx, 24, 2.5, tx + 5, 27.5, 3, Z.holzD, Z.holz); for (const a of [0, 4.5]) for (const b of [0, 3]) B(m, tx + a, 24 + b, 0, tx + a + 0.5, 24.5 + b, 2.5, Z.holzD, 0); RECHNER(m, tx + 0.5, 24.25, 3); abend(m, tx + 2, 29, 5, 18, LG, 0.4); } else { PAKET(m, 10, 24, 0.3, 4, 3, 3.5, Z.karton, C.blau); BUSH(m, 14.5, 27, 1.5, 7836); }
  if (lv >= 3) TROMMEL(m, lv === 4 ? 9.5 : 11, 19.5, 1.5, 2, C.gelb);
  // Rand
  const q = dx + 4; if (q < 25) { BED(m, q + 0.5, 23, 29, 26.5, 7837, [C.gelb, Z.weiss, C.rot]); if (lv === 4) { BIKE(m, 23.5, 18.5, C.gelb, 'x'); BUSH(m, 27.5, 28, 1.5, 7838); } else BIKE(m, 26.5, 18.5, C.gelb, 'x' === 'y' ? 'x' : 'y'); } else { KUEBEL(m, 28.5, 19, 1); BIKE(m, 28.5, 22.5, lv >= 3 ? C.rot : C.gelb, 'y'); } if (lv === 1) KUEBEL(m, 28.5, 19, 1);
  ZAUN(m, 0.75, 17.5, 0.75, 31, 3); ZAUN(m, 0.75, 31, dx - 4, 31, 3); ZAUN(m, q, 31, 31, 31, 3); ZAUN(m, 31, 17.5, 31, 31, 3); LATERNE(m, dx - 4.25, 29, 9);
  HECKE(m, 1, 0.75, 17, 2.25, 2.5); HECKE(m, 26, 0.75, 31, 2.25, 2.5); BIN(m, 26.5, 3.5, P.blechD); PAKETSTAPEL(m, 7, 2.5, 0.3, 2);
  m.door = [(dx + 0.1) / 16, 19 / 16]; m.sign = { X: xm, Y: y1, Z: 16, c: 'cyan' };
});

// =====================================================================================================
// Comicladen „CAPTAIN PANEL'S“ (2×2): 1 gelber Eckladen mit Sprechblase, Zeitungsständer, Pappheld → 2 zweite Markise, Hefte-Kisten → 3 Obergeschoss aus Comic-Feldern, Sterne leuchten an der Seite → 4 Dachterrasse mit Spieltisch und Lichterkette
// =====================================================================================================
const HELD = ['  hhh  ', '  hss  ', '  sss  ', 'rrbbbrr', 'rbbybbr', 'rbyyybr', 'rsbybsr', 'rrbbbrr', 'r b b r', '  b b  ', '  r r  ', ' rr rr '];
// Sprechblase mit schwarzem Rand und Zipfel, vorn und hinten
function BLASE(m, cx, y0, y1, z, str, fg, glow) { const t = tw(str), w = t + 4, h = 8, ho = h + 2.5; for (const f of 'yb') { const pl = f === 'y' ? y1 + 0.5 : y0 - 0.5, a0 = r5(cx - w / 2); F(m, f, pl, a0, a0 + w, z - 2.5, z + h, (o, u, v) => { const V = v - 2.5, q = (U, W, k) => { const dx = Math.max(3 - U, U - (w - 3), 0), dy = Math.max(3 - W, W - (h - 3), 0), s = 3 - Math.hypot(dx, dy); if (s >= k && W >= k) return true; const l = U - 3.5, br = 3.5 * (1 + W / 2.5); return W < k + 0.5 && W > -2.5 + k * 1.5 && l > k && l < br - k; }; if (!q(u, V, 0)) { o.skip = true; return; } const e = fein(m) ? 0.75 : 1; o.c = q(u, V, e) ? Z.weiss : C.schw; if (glow && o.c === Z.weiss) o.e = E(Z.weiss, glow * 0.35); }, 0.45); SCHRIFT(m, f, pl, r5(cx - t / 2), z + 1.5, str, fg, glow * 0.5); } }
// Zackenstern mit Ausrufezeichen
function ZACKEN(m, f, pl, c, z, r, glow) { F(m, f, pl, c - r, c + r, z - r * 0.8, z + r * 0.8, (o, u, v) => { const x = (u - r) / r, y = (v - r * 0.8) / (r * 0.8), d = Math.hypot(x, y), a = Math.atan2(y, x), q = Math.abs((a * 10 / 6.283 + 20) % 1 - 0.5) * 2, k = 0.76 + q * 0.24; if (d > k) { o.skip = true; return; } o.c = d > k - 0.13 ? C.rot : C.gelb; if (Math.abs(u - r) < 1 - (v < r * 0.8 ? 0.25 : 0) && (v > r * 0.8 - 0.5 && v < r * 0.8 + 3 || v > r * 0.8 - 2.5 && v < r * 0.8 - 1.25)) o.c = C.rot; if (glow) o.e = E(o.c, glow); }, 0.4); }
reg('comics', 2, 2, [54, 54, 64, 68], (m, v, lv) => {
  const wc = pick(v, [C.gelb, lin('#5bb4e0'), lin('#f08a4a'), lin('#8ecb58')]), ac = pick(v, [C.rot, C.rot, C.blau, C.blau]), b2 = pick(v, [C.blau, C.blau, C.gelb, C.gelb]), dx = lv === 1 ? 21 : 24, x0 = 1.5, x1 = 30.5, xm = 16, y0 = 5, y1 = 16, e = 21.5, zo = lv >= 3 ? 31 : e;
  const punkte = (o, u, vv) => { o.c = wc; if (vv < 1.5) { o.c = mulc(b2, vv > 1 ? 1.15 : 0.9); return; } const r = Math.floor(vv / 2); if (fein(m) && vv > 10 && Math.hypot((u + (r % 2) * 1) % 2 - 1, vv % 2 - 1) < 0.45) o.c = mulc(wc, 0.86); };
  const wand = (o, u, vv, w) => { punkte(o, u, vv); if (vv > 1.5 && (u < 1.5 || u > w - 1.5)) o.c = Math.floor(vv / 2) % 2 ? ac : Z.weiss; };
  GRUND(m, 32, 32, [[1, 16, 31, 22.5, gTile(lin('#e6d6b4'), lin('#d2bf9a'), 2, 7841)], [dx - 3, 16, dx + 3, 32, gWeg(dx - 3, dx + 3)], [2, 22.5, dx - 3, 29.5, gBet(7842, 4)], [18, 2, 25, 5, gBet(7843, 4)]]);
  B(m, x0, y0, 0, x1, y1, e, wand, 0);
  const HEFTE = (o, u, vv) => { const a = u % 2, r = Math.floor(vv / 3), b = vv % 3; if (b < 0.5) { o.c = b2; return; } if (a < 0.5) return; const i = Math.floor(u / 2) * 2 + r * 5; o.c = b > 2.25 ? Z.weiss : pick(i, BUNT); o.e = E(o.c, 0.5); };
  const wb = lv === 1 ? 13.5 : 16; FENSTER(m, 'y', y1, 3.5, 2, wb, 6.5, { mx: wb / 2, inner: HEFTE, light: 0.55, lr: 36, sturz: 0 }); AWN(m, 'y', y1, 3, 3 + wb + 1, 9.5, 2.5, 1.5, ac, Z.weiss, 1.5); if (lv === 1) FENSTER(m, 'y', y1, 25, 2.5, 4, 6, { mx: 2, inner: HEFTE, sturz: 0 });
  DOOR(m, 'y', y1, dx - 2.5, 5, 9, { glass: 2, col: b2, fr: Z.weiss }); B(m, dx - 3, y1, 0, dx + 3, y1 + 1.5, 0.75, Z.steinD, Z.stein); abend(m, dx, y1 + 3, 8, 34, P.warm, 0.7); if (lv >= 2) AWN(m, 'y', y1, dx - 3, dx + 3, 10, 2, 1.5, b2, Z.weiss, 1.5);
  BLASE(m, xm, y0, y1, 12.5, 'COMIC', ac, lv >= 3 ? 1 : 0.4); abend(m, xm, y1 + 5, 16, 30, lin('#fff0c8'), 0.3 + lv * 0.08);
  // Seiten, hinten
  for (const f of 'xl') { const pl = f === 'x' ? x1 : x0; FENSTER(m, f, pl, 7.5, 2.5, 6, 6, { mx: 3, inner: HEFTE, light: 0.35, sturz: 0 }); if (f === 'x') AWN(m, f, pl, 7, 14, 9.5, 1.5, 1.5, ac, Z.weiss, 1.5 - 0.1 + 0.1); ZACKEN(m, f, pl + (f === 'x' ? 0.5 : -0.5), 10.5, 15.25, 4.75, lv >= 3 ? 0.6 : 0.1); }
  DOOR(m, 'b', y0, 20, 4, 8.5, { glass: 1, col: b2 }); for (const a of [4.5, 12]) FENSTER(m, 'b', y0, a, 3, 4.5, 5, { mx: 2, light: a < 5 ? 0.3 : 0, sturz: 0 });
  // Obergeschoss aus Comic-Feldern
  if (lv >= 3) { const FELD = [lin('#5bb4e0'), lin('#f08a4a'), lin('#8ecb58'), C.pink]; B(m, x0, y0, e, x1, y1, zo, (o, u, vv, w, h, f) => { const n = f === 'y' || f === 'b' ? 4 : 2, s = w / n, i = Math.min(n - 1, Math.floor(u / s)), a = u - i * s; if (a < 0.5 || a > s - 0.5 || vv < 1 || vv > h - 0.5) { o.c = vv < 1 ? ac : Z.weiss; return; } o.c = pick(i + 'yxbl'.indexOf(f), FELD); if (fein(m) && Math.floor(u * 2 + vv * 2) % 4 === 0 && vv < 3) o.c = mulc(o.c, 0.88); }, 0);
    for (const f of 'yb') for (let i = 0; i < 4; i++) FENSTER(m, f, f === 'y' ? y1 : y0, r5(x0 + 7.25 * i + 1.75), e + 2.5, 4, 5, { mx: 2, fr: C.schw, light: i === 1 ? 0.35 : 0, lr: 24, sturz: 0, sill: 0 }); for (const f of 'xl') for (const a of [6, 11.5]) FENSTER(m, f, f === 'x' ? x1 : x0, a, e + 2.5, 3.5, 5, { mx: 0, fr: C.schw, sturz: 0, sill: 0 }); }
  const t = GESIMSDACH(m, x0, y0, x1, y1, zo, b2, { dach: lin('#a89c88') }); FALLROHR(m, x0, y0, x1, y1, zo, ['xb']);
  if (lv < 4) { LUEFTER(m, 23, 8, t - 1.5); LUEFTER(m, 5, 8, t - 1.5); }
  else { const z = t - 1.5; TOP(m, x0 + 0.5, y0 + 0.5, x1 - 0.5, y1 - 0.5, z + 0.1, gTile(lin('#d9b98a'), lin('#c7a473'), 2, 7844)); B(m, 11, 8, z + 2.5, 17, 12, z + 3, Z.holzD, (o, u, vv) => { o.c = lin('#3f8a58'); const q = hash(Math.floor(u), Math.floor(vv), 7845); if (q > 0.72) o.c = pick(Math.floor(q * 50), [C.rot, Z.weiss, C.gelb]); }); for (const a of [11.5, 16]) for (const b of [8.5, 11]) B(m, a, b, z, a + 0.5, b + 0.5, z + 2.5, Z.holzD, 0); for (const [a, b] of [[8.5, 9], [18, 9], [13, 13]]) B(m, a, b, z, a + 1.5, b + 1.5, z + 1.75, ac, mulc(ac, 1.2)); PARASOL(m, 24.5, 10, ac, C.gelb, z + 8); B(m, 22.5, 7, z, 23.5, 13, z + 1.75, b2, mulc(b2, 1.25));
    for (const [a, b] of [[x0 + 0.5, y1 - 0.5], [x1 - 0.5, y1 - 0.5], [x1 - 0.5, y0 + 0.5], [x0 + 0.5, y0 + 0.5]]) TUBE(m, [a, b, z], [a, b, z + 9], 0.3, P.anthr); CHAIN(m, [x0 + 0.5, y1 - 0.5, z + 9], [x1 - 0.5, y1 - 0.5, z + 9], 2, 0); CHAIN(m, [x1 - 0.5, y1 - 0.5, z + 9], [x1 - 0.5, y0 + 0.5, z + 9], 1.5, 1); abend(m, 15, 12, z + 6, 30, P.warm, 0.5); }
  // Vorplatz: Pappheld, Ständer, Kisten
  const px = lv === 1 ? 12 : 14, pal = { h: lin('#5a3a22'), s: lin('#eab48c'), r: C.rot, b: C.blau, y: C.gelb }; for (const f of 'yb') BMP(m, f, f === 'y' ? 24.5 : 24, px, 0.5, HELD, pal, 0.8); B(m, px + 1, 23, 0, px + 6, 24, 0.5, Z.karton, Z.karton); TUBE(m, [px + 3.5, 23, 0], [px + 3.5, 24, 6], 0.25, Z.karton);
  STAENDER(m, 4.5, 20.5, 6.5, 7846); if (lv >= 2) { STAENDER(m, 9, 20.5, 6.5, 7847); KISTE(m, 3.5, 25, 4.5, 11); KISTE(m, 8.75, 25, 4.5, 12); } else { KISTE(m, 3.5, 25, 5, 11); }
  B(m, dx - 5.5, 18, 0, dx - 3.5, 20, 4, (o, u, vv, w, h, f) => { o.c = ac; if (f === 'y' && vv > 1.5 && vv < 3.5 && u > 0.4 && u < 1.6) o.c = Z.weiss; }, mulc(ac, 1.2));   // Zeitungskasten
  const q = dx + 4; if (lv === 1) { BED(m, 26, 22, 29.5, 26, 7848, [C.rot, C.gelb, Z.weiss]); KUEBEL(m, 27.5, 19.5, 1); BUSH(m, 28, 28, 1.5, 7849); } else { KUEBEL(m, 29, 19, 1); BIKE(m, 29, 22.5, C.rot, 'y'); }
  HECKE(m, 0.5, 23, 1.5, 31.25, 2.5); HECKE(m, 1.5, 30.25, dx - 4, 31.25, 2.5); HECKE(m, q, 30.25, 31.5, 31.25, 2.5); HECKE(m, 30.5, 18, 31.5, 30.25, 2.5); LATERNE(m, dx + 4.5, 28, 9);
  HECKE(m, 1, 0.75, 17, 2.25, 2.5); HECKE(m, 26, 0.75, 31, 2.25, 2.5); BIN(m, 26.5, 3.5, b2); PAKETSTAPEL(m, 7, 2.5, 0.3, 2);
  m.door = [(dx + 0.1) / 16, 19 / 16]; m.sign = { X: xm, Y: y1, Z: 16, c: 'yellow' };
});

// =====================================================================================================
// Friseur „BIG HAIR“ (2×2): 1 rosa Haus mit Tonnendach, runde Fenster, Barbierstange, Riesenschere → 2 Vordach, zweite Stange, Kübel → 3 Obergeschoss mit Bullaugen, Kamm an der Seite → 4 Neonbögen, Palmen, Riesen-Spraydose
// =====================================================================================================
// Trockenhaube mit Kundin als Blick ins runde Fenster
const HAUBE = (o, x, y, r) => { if (y < -r + 1.75) { o.c = C.tuerk; o.e = E(C.tuerk, 0.3); return; } if (y > 0.6 ? Math.hypot(x, (y - 0.6) * 1.1) < 1.6 : Math.abs(x) < 1.6 && y > 0.1) { o.c = y > 1.6 ? mixc(C.pink, Z.weiss, 0.4) : C.pink; o.e = E(o.c, 0.5); return; } if (Math.abs(x) < 0.9 && y > -1.2 && y <= 0.1) { o.c = lin('#eab48c'); o.e = E(o.c, 0.4); return; } if (Math.abs(x) < 1.5 && y <= -1.2) { o.c = C.gelb; o.e = E(o.c, 0.4); } };
function STANGE(m, x, y, z0, z1) { CYL(m, x, y, 1.25, z0, z0 + 1, P.chrom); CYL(m, x, y, 1, z0 + 1, z1, (o, u, v, t) => { const k = ((t / 6.283 * 3 + v / 3) % 1.5 + 1.5) % 1.5; o.c = k < 0.5 ? C.rot : k < 0.75 ? Z.weiss : k < 1.2 ? C.blau : Z.weiss; o.e = E(o.c, 0.35); o.sp = 0.3; }, P.chrom); CYL(m, x, y, 1.25, z1, z1 + 0.75, P.chrom); m.ell(x, y, z1 + 1.75, 1, 1, 1, o => { o.c = Z.weiss; o.e = E(P.warm, 1.2); }); }
// Riesenkamm auf einer Wand (Zinken nach unten)
function KAMM(m, f, pl, c, z, w, col) { F(m, f, pl, c - w / 2, c + w / 2, z, z + 5, (o, u, v) => { if (v < 3 && u > 1 && u < w - 1 && (u - 1) % 1.5 > 0.9) { o.skip = true; return; } o.c = mulc(col, v > 4.4 ? 1.25 : v < 3 ? 0.95 : 1.05); o.sp = 0.3; }, 0.5); }
// stehende Riesenschere (Spitzen nach oben, Ringe unten), quer zur Straße
function SCHERE(m, x, y, h, col) { for (const s of [-1, 1]) { TUBE(m, [x - s * 1.25, y + s * 0.15, 2.5], [x + s * 1.75, y + s * 0.15, h], 0.5, P.chrom, 0.6); for (let a = 0; a < 6.283; a += 0.12) { const o = m.reset(); o.c = col; o.sp = 0.3; for (const R of [1.35, 1.1]) { const q = m.reset(); q.c = mulc(col, R > 1.2 ? 1.1 : 0.85); q.noH = true; m.put(x - s * 1.9 + Math.cos(a) * R, y + s * 0.15, 1.75 + Math.sin(a) * R, 0, 1, 0.2); } } } m.ell(x, y + 0.4, 4.75, 0.6, 0.5, 0.6, o => { o.c = C.gelb; }); }
reg('salon', 2, 2, [54, 54, 64, 70], (m, v, lv) => {
  const wc = pick(v, [C.rosa, lin('#c9b6e8'), lin('#b4e2d0'), lin('#b6d6f0')]), ac = pick(v, [C.tuerk, C.pink, lin('#ef7d6c'), C.tuerk]), dk = mulc(wc, 0.72), dx = 23, x0 = 2, x1 = 30, xm = 16, y0 = 5, y1 = 17, e = lv >= 3 ? 20.5 : 12, rise = 15, wand = mPutz(wc, 7851, dk);
  GRUND(m, 32, 32, [[1, 17, 31, 23, gTile(lin('#f0dfe0'), lin('#dcc3ca'), 2, 7852)], [dx - 3, 17, dx + 3, 32, gWeg(dx - 3, dx + 3)], [18, 2, 25, 5, gBet(7853, 4)]]);
  B(m, x0, y0, 0, x1, y1, e, (o, u, vv, w) => { wand(o, u, vv); if (vv > 1.5 && (u < 1 || u > w - 1)) o.c = Z.weiss; if (lv >= 3 && vv > 10.5 && vv < 11.5) o.c = ac; }, 0);
  const pts = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * (1 - i / 16); pts.push([xm + Math.cos(a) * 14.5, e - 0.5 + Math.sin(a) * rise]); }
  PROFIL(m, y0, y1, x0, x1, e, pts, (o, u, w) => { o.c = mulc(ac, w % 3 < 0.5 ? 1.25 : w % 3 < 1 ? 0.84 : 1); o.sp = 0.25; }, (o, u, vv) => { wand(o, u, vv + 3); const q = Math.hypot((u - 14) / 14, vv / rise); if (q > 0.87) o.c = q > 0.93 ? ac : Z.weiss; }, { trim: Z.weiss });
  // runde Fenster mit Trockenhauben, Tür, Schild
  for (const c of [6.75, 14.5]) RUND(m, 'y', y1, c, 5.5, 3.75, Z.weiss, HAUBE, 0.5); DOOR(m, 'y', y1, dx - 2.5, 5, 9, { glass: 2, col: ac, fr: Z.weiss }); B(m, dx - 3, y1, 0, dx + 3, y1 + 1.5, 0.75, Z.steinD, Z.stein); abend(m, dx, y1 + 3, 8, 34, P.warm, 0.7);
  const sz = e - 0.5; GROSS(m, xm, y0, y1, sz, ['BIG', 'HAIR'], { bg: lin('#4a2c5c'), fg: [lin('#ff8ac0'), lin('#8df0ea')], rim: Z.weiss, glow: [0.35, 0.6, 1, 1.3][lv - 1] }); abend(m, xm, y1 + 5, sz + 5, 30, C.pink, 0.3 + lv * 0.1);
  if (lv >= 2) AWN(m, 'y', y1, dx - 3.5, dx + 3.5, 10, 2.5, 1.5, ac, Z.weiss, 1.5);
  if (lv >= 3) { for (const f of 'yb') for (const c of [6, 12.5, 19.5, 26]) RUND(m, f, f === 'y' ? y1 : y0, c, 16, 2.5, Z.weiss, 0, c === 12.5 ? 0.35 : 0); }
  for (const f of 'xl') { const pl = f === 'x' ? x1 : x0; RUND(m, f, pl, 8.25, 5.5, 2.5, Z.weiss, 0, 0.3); RUND(m, f, pl, 13.75, 5.5, 2.5, Z.weiss, 0, 0); } for (const c of [6, 13]) RUND(m, 'b', y0, c, 5.5, 2.5, Z.weiss, 0, c < 7 ? 0.3 : 0); DOOR(m, 'b', y0, 19.5, 4, 8.5, { glass: 1, col: ac });
  if (lv >= 4) for (const f of 'yb') { const Y = f === 'y' ? y1 + 0.6 : y0 - 0.6, q = []; for (let i = 0; i <= 20; i++) { const a = Math.PI * (1 - i / 20); q.push([xm + Math.cos(a) * 12, Y, e + 0.5 + Math.sin(a) * (rise - 2.5)]); } NEON(m, q, P.nPink, 0.3, 1.6); }
  STANGE(m, 27.75, 18.5, 0, 8); if (lv >= 2) STANGE(m, 18.75, 18.5, 0, 8);
  // Vorgarten: Riesenschere oder Spraydose, Kamm als Zaunschild, Bank
  if (lv === 4) { const a = 5.5, b = 25.5; CYL(m, a, b, 2.5, 0, 10, (o, u, vv) => { o.c = vv < 1 || vv > 9 ? P.chrom : vv > 3.5 && vv < 7 ? (Math.abs(vv - 5.25 - Math.sin(u * 1.6) * 0.9) < 0.5 ? C.gelb : C.pink) : ac; o.sp = 0.4; }, P.chrom); CYL(m, a, b, 1.25, 10, 12, Z.weiss, Z.weiss); SCHERE(m, 12.5, 26, 10.5, C.pink); }
  else SCHERE(m, 6, 26, 11, C.pink);
  BED(m, 3, 28, dx - 4.5, 29.75, 7854, [C.pink, Z.weiss, P.flieder]); if (lv < 4) BENCH(m, 10.5, 23.5, 'x', ac, 'b'); if (lv >= 2) KUEBEL(m, 4, 20, 0); BUSH(m, lv === 4 ? 17 : 16.5, 27, 1.5, 7855, C.pink);
  for (const f of 'xl') { const pl = f === 'x' ? x1 + 0.5 : x0 - 0.5; if (lv >= 3) KAMM(m, f, pl, 11, 12.75, 9, C.gelb); }
  BED(m, 27.5, 25, 30, 29.5, 7856, [C.pink, C.gelb, Z.weiss]);
  KUEBEL(m, 29, 22.5, 2);
  HECKE(m, 0.5, 18, 1.5, 31.25, 2.5); HECKE(m, 1.5, 30.25, dx - 4, 31.25, 2.5); HECKE(m, dx + 4, 30.25, 31.5, 31.25, 2.5); HECKE(m, 30.5, 19, 31.5, 30.25, 2.5); LATERNE(m, dx - 4.25, 28.5, 9);
  HECKE(m, 1, 0.75, 17, 2.25, 2.5); HECKE(m, 26, 0.75, 31, 2.25, 2.5); BIN(m, 26.5, 3.5, ac); PAKETSTAPEL(m, 7, 2.5, 0.3, 1);
  m.door = [23.1 / 16, 20 / 16]; m.sign = { X: xm, Y: y1, Z: sz + 6, c: 'pink' };
});

// =====================================================================================================
// Bücherei „LANTERN LIBRARY“ (2×2): 1 kleines Steinhaus mit Säulen-Vordach und Laterne → 2 Gauben, Fahrräder, zweite Bank → 3 Lesesaal im Obergeschoss → 4 Kuppel-Laterne auf dem Dach, Leselicht im Garten
// =====================================================================================================
// eingemeißelte Schrift steht direkt im hellen Steinband (keine Tafel)
function LATERNENKOPF(m, x, y, z, s, col) { B(m, x - s, y - s, z, x + s, y + s, z + s * 2.5, (o, u, v, w, h) => { const r = u < 0.5 || u > w - 0.5 || v < 0.5 || (w > 3 && Math.abs(u - w / 2) < 0.3); o.c = r ? col : mixc(P.warm, Z.weiss, 0.45); if (!r) o.e = E(P.warm, 1.7); }, 0); if (s <= 1) { B(m, x - 1.5, y - 1.5, z + 2.5, x + 1.5, y + 1.5, z + 3, col, mulc(col, 1.6)); return; } S7.ZELTDACH(m, x - s - 0.5, y - s - 0.5, x + s + 0.5, y + s + 0.5, z + s * 2.5, s * 1.2, o => { o.c = col; }); }
// Büchertausch-Häuschen auf einem Pfosten
function TAUSCHHAUS(m, x, y, col) { B(m, x + 1.5, y + 1, 0, x + 2.25, y + 1.75, 3.5, Z.holzD, 0); B(m, x, y, 3.5, x + 4, y + 2.5, 7, (o, u, v, w, h, f) => { o.c = mulc(col, 1); if ((f === 'y' || f === 'b') && u >= 0.5 && u < 3.5 && v >= 0.5 && v < 3) { BUECHER(o, u, v + 0.0, w, h); if (!o.c) o.c = DARK; } }, 0); H.GABLE(m, x, y, x + 4, y + 2.5, 7, 1.75, 0.5, (o, u) => { o.c = mulc(C.rot, u % 1 < 0.5 ? 0.85 : 1.05); }, o => { o.c = col; }, Z.weiss); }
reg('library', 2, 2, [56, 56, 66, 74], (m, v, lv) => {
  const s1 = pick(v, [C.sand, lin('#c9c4b8'), lin('#d9b99a'), lin('#c6c9b0')]), s2 = mulc(s1, 0.87), GR = C.gruen, dx = lv === 4 ? 13.5 : 16, x0 = 1.5, x1 = 30.5, y0 = 4.5, y1 = 14, e = 21.5, zo = lv >= 3 ? 31 : e, dach = [lin('#5d6b78'), lin('#4f5c69'), lin('#6d7b88')];
  const quader = (o, u, vv, w) => { const r = Math.floor(vv / 2), a = u + (r % 2) * 2, k = Math.floor(a / 4); if (vv < 1.5) { o.c = mulc(s2, vv > 1 ? 0.95 : 0.78); return; } o.c = mulc(mixc(s1, s2, hash(k, r, 7861)), vv % 2 < 0.5 || a % 4 < 0.5 ? 0.84 : 1.02); };
  const wand = (o, u, vv, w) => { if (vv >= 12.5 && vv < 19.5) { o.c = vv < 13 || vv >= 19 ? mulc(Z.creme, 0.8) : Z.creme; return; } quader(o, u, vv, w); };
  GRUND(m, 32, 32, [[dx - 3.5, 14, dx + 3.5, 32, gWeg(dx - 3.5, dx + 3.5)], [dx - 7, 14, dx + 7, 18, gBet(7862, 4)], [18, 2, 25, 5, gBet(7863, 4)], [22, 20.5, 30, 28.5, gKies(7864)]]);
  B(m, x0, y0, 0, x1, y1, e, wand, 0);
  for (const f of 'yb') { const pl = (f === 'y' ? y1 : y0), t = tw('LIBRARY'); SCHRIFT(m, f, pl, r5(16 - t / 2), 13.5, 'LIBRARY', lv >= 3 ? lin('#7a4a1c') : GR, lv >= 3 ? 0.25 : 0); } for (const a of [8, 24]) abend(m, a, y1 + 4, 15, 24, P.warm, 0.75);
  // Fenster mit Bücherregalen, Tür
  const FB = lv === 4 ? [[21, 3.75], [26, 3.75], [2.5, 3.5]] : [[3, 5], [24, 5]]; for (const [a, w] of FB) FENSTER(m, 'y', y1, a, 2.5, w, 7, { mx: w > 4 ? 2.5 : 0, inner: BUECHER, light: 0.5, lr: 30, sturz: 0, fr: Z.weiss });
  DOOR(m, 'y', y1, dx - 3, 6, 9, { dbl: 1, glass: 1, col: GR, fr: Z.creme });
  // Säulen-Vordach mit Laterne
  const a0 = dx - 6, a1 = dx + 6, yv = 17.5; B(m, a0 - 0.5, y1, 0, a1 + 0.5, yv + 0.5, 0.75, Z.steinD, Z.stein); for (const X of [a0 + 0.75, dx - 3.25, dx + 3.25, a1 - 0.75]) { CYL(m, X, yv - 0.75, 0.75, 0.75, 8.5, (o, u) => { o.c = mulc(Z.creme, fein(m) && Math.floor(u * 2) % 2 ? 0.88 : 1.04); }, 0); for (const z of [0.75, 7.75]) B(m, X - 1, yv - 1.75, z, X + 1, yv + 0.25, z + 0.75, Z.creme, Z.creme); }
  B(m, a0 - 0.5, y1, 8.5, a1 + 0.5, yv + 0.5, 10, (o, u, vv) => { o.c = mulc(Z.creme, vv < 0.5 ? 0.82 : vv > 1 ? 1.06 : 0.97); }, (o, u, vv) => { o.c = lin('#6f7f78'); }); LATERNENKOPF(m, dx, yv + 0.25, 5, 1, C.schw); TUBE(m, [dx, yv + 0.25, 8], [dx, yv + 0.25, 8.75], 0.25, C.schw); abend(m, dx, yv + 3, 6.5, 38, P.warm, 1);
  // Seiten, hinten
  for (const f of 'xl') { const pl = f === 'x' ? x1 : x0; for (const a of [5.5, 9.75]) FENSTER(m, f, pl, a, 2.5, 3.5, 7, { mx: 0, inner: BUECHER, light: a < 6 ? 0.35 : 0, sturz: 0 }); } DOOR(m, 'b', y0, 20, 4, 8.5, { glass: 1, col: GR }); for (const a of [4, 11, 26]) FENSTER(m, 'b', y0, a, 2.5, 3.5, 6, { mx: 0, inner: BUECHER, light: a === 4 ? 0.3 : 0, sturz: 0 });
  // Obergeschoss, Dach
  if (lv >= 3) { B(m, x0, y0, e, x1, y1, zo, (o, u, vv, w) => { if (vv < 0.75) { o.c = Z.creme; return; } quader(o, u, vv + 2, w); }, 0); for (const f of 'yb') for (const a of [3.5, 9.5, 15, 20.5, 26]) FENSTER(m, f, f === 'y' ? y1 : y0, a - 0.5, e + 2, 3, 5.5, { mx: 0, my: 3.5, light: a === 15 ? 0.35 : 0, lr: 26, sturz: 0 }); for (const f of 'xl') for (const a of [5.5, 10]) FENSTER(m, f, f === 'x' ? x1 : x0, a, e + 2, 3, 5.5, { my: 3.5, light: a < 6 ? 0.2 : 0, sturz: 0 }); }
  m.hip(x0, y0, x1, y1, zo, 7, 0.5, ZIEGELM(7865, dach)); FALLROHR(m, x0, y0, x1, y1, zo, ['xb', 'lb']); if (lv < 4) KAMIN(m, 23, 7.5, zo + 2, zo + 11);
  if (lv === 2) for (const [Y, d] of [[y1 - 0.5, 1], [y0 + 0.5, -1]]) for (const X of [9, 20]) S7.GAUBE ? S7.GAUBE(m, X, Y, 5, zo, 6, 2, 3, d, dach) : 0;
  if (lv === 3) { const z = zo + 6; B(m, 13.5, 7, z - 2, 18.5, 11.5, z + 1, Z.creme, Z.creme); LATERNENKOPF(m, 16, 9.25, z + 1, 1.5, GR); abend(m, 16, 13, z + 3, 26, P.warm, 0.5); }
  if (lv === 4) { const z = zo + 6; B(m, 11.5, 5, z - 3, 20.5, 13.5, z + 1.5, (o, u, vv) => { o.c = mulc(Z.creme, vv > 4 ? 1.05 : 0.95); }, Z.creme); LATERNENKOPF(m, 16, 9.25, z + 1.5, 3, GR); m.ell(16, 9.25, z + 13.5, 0.7, 0.7, 0.9, o => { o.c = Z.messing; o.sp = 0.6; }); abend(m, 16, 16, z + 4, 40, P.warm, 0.9); }
  // Garten: Baum mit Lesebank, Büchertausch-Häuschen, Beete
  TREE(m, 27.5, 24, lv >= 3 ? 0.8 : 0.7, 7866); BENCH(m, 21.5, 26.5, 'x', Z.holz, 'b'); TAUSCHHAUS(m, 4, 24.5, lin('#4f8f9a')); BED(m, 2.5, 18.5, dx - 8, 21.5, 7867, [P.gelb, Z.weiss, P.flieder]); KUEBEL(m, dx - 8.5 > 4 ? dx - 5 : 8, 21, 0); if (lv !== 4) KUEBEL(m, dx + 5, 21, 1);
  if (lv >= 2) BIKE(m, lv === 4 ? 19.5 : 21.5, 18.5, C.rot, 'y'); if (lv >= 3) { KISTE(m, 3, 21.75, 4, 21); BED(m, 22, 28.25, 29.5, 29.75, 7868, [C.rot, P.gelb, Z.weiss]); } if (lv === 4) { const a = 20, b = 27.5; CYL(m, a, b, 1.6, 0, 1, Z.steinD, Z.stein); for (let k = 0; k < 4; k++) B(m, a - 1.25 + (k % 2) * 0.25, b - 1, 1 + k * 0.75, a + 1.25 - (k % 2) * 0.25, b + 1, 1.75 + k * 0.75, BUCHF[k], BUCHF[k]); }   /* Bücherstapel aus Stein */
  HECKE(m, 0.5, 16, 1.5, 31.25, 2.5); HECKE(m, 1.5, 30.25, dx - 4.5, 31.25, 2.5); HECKE(m, dx + 4.5, 30.25, 31.5, 31.25, 2.5); HECKE(m, 30.5, 16, 31.5, 30.25, 2.5); LATERNE(m, dx - 4.5, 28, 9); BUSH(m, 2.75, 29, 1, 7869, P.rosa);
  HECKE(m, 1, 0.75, 17, 2.25, 2.5); HECKE(m, 26, 0.75, 31, 2.25, 2.5); BIN(m, 26.5, 3.25, GR);
  m.door = lv === 1 ? [1, 2.2] : [dx / 16, 19 / 16]; m.sign = { X: 16, Y: y1, Z: 16, c: 'gold' };
});
})();
