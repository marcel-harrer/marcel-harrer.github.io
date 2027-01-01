// Fogwick – Grafik „Neue Gebäude 32“ (Stil wie HD-Phase 2 / js/art-hd-a.js). Etappe 1a: Getränkemarkt „Fizz & Barrel“ (3×2), Brauerei „Old Fogger Brewing Co.“ (3×3),
// Gärtnerei „Dewleaf Market Garden“ (3×2), Imkerei „Humblebee Apiary“ (2×2). Etappe 1b: Fischteich + Räucherei „Mistwater Trout“ (3×2), Strickerei „Loom & Lamb“ (2×2),
// Kaffeerösterei „Fogbean Roasters“ (2×2), Druckerei „Inkwell & Sons Press“ (2×2).
// Je 4 Ausbaustufen (<id> = Stufe 1, <id>2 … <id>4), Grundstück von Anfang an in Endgröße. Alle vier Seiten sind von Hand gezeichnet
// (kein nachträglicher Rückwand-Ersatz), Schilder vorne und hinten lesbar. Eine Geometrie für normal (1) und HD (2).
// Werkzeug: WART.K2.HDA (js/art-hd-a.js, // 32-NEU). Lädt nach art-hd-a.js; auch im Bau-Thread (js/hdworker.js).
(() => {
'use strict';
const K = window.WART && WART.K2, H = K && K.HDA; if (!K || !H) { console.warn('art-neu32: WART.K2.HDA fehlt'); return; }
const { def, P, C, E, lin, mulc, mixc, hash, fbm, pick } = K, HD = K.hd;
const { F: F0, TOP, G, B, CYL, T, Tt, BMP, WIN: WIN0, DOOR: DOOR0, AWN, NEON, TUBE, LAMP, CHAIN, TUB, BED, HEDGE, BUSH, TREE, BENCH, BIN, PARASOL, TABLE, FLAG, CAR, BIKE, SHED, STAND, DISCY, GABLE, ARCHWIN: ARCHWIN0, BARREL, FENCE, FLAT, LIGHT,
  gAsph, gBet, gLawn, gKies, gTile, mPutz, mSiding, mVSid, mKlink, rKies, mLeaf, VA, ttw, tw, vis, FXY, PL, NRM, H2, px, fnOf, BLOOM, GLO, GLU, HIGL, NAVY, TYRE, TERRA, DARK, W1 } = H;
// Wandteile auf das 0,5-Raster der Wände legen (sonst schimmert die Wand zwischen Fenster-Punkten durch, weil ein höherer Wandpunkt im selben Bildpunkt „vorne“ liegt)
const SN = x => Math.round(x * 2) / 2;
const F = (m, f, pl, a0, a1, z0, z1, fn, bias) => { const a = SN(a0), z = SN(z0); return F0(m, f, pl, a, a1 + (a - a0), z, z1 + (z - z0), fn, bias); };
const WIN = (m, f, pl, a, z, w, h, op) => WIN0(m, f, pl, SN(a), SN(z), SN(w), SN(h), op), DOOR = (m, f, pl, a, w, h, op) => DOOR0(m, f, pl, SN(a), SN(w), SN(h), op), ARCHWIN = (m, f, pl, a, z, w, h, op) => ARCHWIN0(m, f, pl, SN(a), SN(z), SN(w), SN(h), op);
const reg = (id, fw, fh, tops, fn) => tops.forEach((t, i) => def(i ? id + (i + 1) : id, fw, fh, t, (m, v) => { if (m.rec) return; fn(m, v, i + 1); }));
const HONIG = lin('#e8a62a'), HONIGD = lin('#b8741a'), HONIGH = lin('#ffd36a'), WACHS = lin('#f2dc8c'), HOLZ = lin('#b88a52'), HOLZD = lin('#7a5632'), LAV = lin('#9a7ad0'), SALAT = lin('#8cc85a'), KOHL = lin('#5a9a5a'),
  TOM = lin('#d8402a'), MOEHRE = lin('#e8822a'), KUPF = lin('#c8763c'), KUPFD = lin('#8a4a24'), STAHL = lin('#c8d0d6'), BIER = lin('#e0a028'), KRONE = lin('#d8b048');
const ZZ = m => m.K > 1 ? 0.5 : 1;   // ein Bildpunkt (Schritt der feinen Bauteile)
// Text mittig auf einer Fläche (a0…a1 = Weltbereich), beidseitig nutzbar
function TC(m, f, pl, a0, a1, z, s, col, op) { const w = tw(s, (op && op.size) || 1); if (WART.K2.hd.ruhe && w > a1 - a0 + 0.3) return TCt(m, f, pl, a0, a1, z + ((op && op.size) || 1) * 1.2, s, col, (op && op.glow) || 0, op && op.bias);   /* 57-SCHILD: passt nicht -> kleine Schrift -> Zeichen */  T(m, f, pl, (a0 + a1) / 2 - w / 2, z, s, col, op); }
function TCt(m, f, pl, a0, a1, z, s, col, glow, bias) { const w = ttw(m, s); if (WART.K2.hd.ruhe && w > a1 - a0 + 0.3) return WART.K2.HDA.ZEICHEN(m, f, pl, a0, a1, z, s, col, glow, bias);  Tt(m, f, pl, Math.round(((a0 + a1) / 2 - w / 2) * 2) / 2, z, s, col, glow, bias); }
// Schildtafel quer zur Y-Achse (vorne/hinten lesbar), mit Rahmen; lines: Zeilen von oben; op: bg, fg, rim, glow, size
function boardY(m, x0, x1, y, z0, lines, op) { op = op || {}; if (WART.K2.hd.ruhe) { const b = Math.max(...lines.map(s => op.tiny ? ttw(m, s) : tw(s, op.size || 1))) + 2.4 - (x1 - x0); if (b > 0) { x0 -= b / 2; x1 += b / 2; } }   /* 57-SCHILD: Tafel so breit wie die Schrift */ const sz = op.size || 1, lh = 6 * sz, h = lines.length * lh + 2, bg = op.bg || P.anthr, rim = op.rim || HOLZD;
  B(m, x0, y - 0.5, z0, x1, y + 0.5, z0 + h, (o, u, vv, w, hh, f) => { const e = u < 0.6 || u > w - 0.6 || vv < 0.6 || vv > hh - 0.6; o.c = e || f === 'x' || f === 'l' ? rim : bg; o.sp = 0.15; if (!e && op.glow && (f === 'y' || f === 'b')) o.e = E(bg, op.glow * 0.25); }, o => { o.c = rim; });
  lines.forEach((s, i) => { const fg = Array.isArray(WART.K2.hd.ruhe ? op.fg && op.fg[0] : op.fg) /* 57-SCHILD */ ? op.fg[i % op.fg.length] : op.fg || P.creme; for (const f of 'yb') TC(m, f, f === 'y' ? y + 0.5 : y - 0.5, x0, x1, z0 + 1.5 + (lines.length - 1 - i) * lh, s, fg, { size: sz, glow: op.glow, bias: 1.4 }); });
  return z0 + h; }
// dasselbe quer zur X-Achse (rechts/links lesbar)
function boardX(m, y0, y1, x, z0, lines, op) { op = op || {}; if (WART.K2.hd.ruhe) { const b = Math.max(...lines.map(s => op.tiny ? ttw(m, s) : tw(s, op.size || 1))) + 2.4 - (y1 - y0); if (b > 0) { y0 -= b / 2; y1 += b / 2; } } const sz = op.size || 1, lh = 6 * sz, h = lines.length * lh + 2, bg = op.bg || P.anthr, rim = op.rim || HOLZD;
  B(m, x - 0.5, y0, z0, x + 0.5, y1, z0 + h, (o, u, vv, w, hh, f) => { const e = u < 0.6 || u > w - 0.6 || vv < 0.6 || vv > hh - 0.6; o.c = e || f === 'y' || f === 'b' ? rim : bg; o.sp = 0.15; if (!e && op.glow && (f === 'x' || f === 'l')) o.e = E(bg, op.glow * 0.25); }, o => { o.c = rim; });
  lines.forEach((s, i) => { const fg = Array.isArray(WART.K2.hd.ruhe ? op.fg && op.fg[0] : op.fg) /* 57-SCHILD */ ? op.fg[i % op.fg.length] : op.fg || P.creme; for (const f of 'xl') TC(m, f, f === 'x' ? x + 0.5 : x - 0.5, y0, y1, z0 + 1.5 + (lines.length - 1 - i) * lh, s, fg, { size: sz, glow: op.glow, bias: 1.4 }); });
  return z0 + h; }
// kleine Punkte (Bienen, Glühwürmchen-Lichter): immer sichtbar, kein Schatten
function dots(m, cx, cy, cz, n, rad, sd, cols, glow) { for (let k = 0; k < n; k++) { const a = hash(k, 1, sd) * 6.283, r = rad * (0.3 + 0.7 * hash(k, 2, sd)), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, z = cz + (hash(k, 3, sd) - 0.5) * rad * 0.8, c = cols[k % cols.length];
  const o = m.reset(); o.c = c; o.fine = true; o.noH = true; o.bias = 2; if (glow) o.e = E(c, glow); m.put(x, y, z, 0, 0, 1); if (m.K > 1) { const o2 = m.reset(); o2.c = P.schwarz; o2.fine = true; o2.noH = true; o2.bias = 2; m.put(x + 0.25, y, z, 0, 0, 1); } } }
// Pfosten (eckig, rundum)
// 73-FEIN Paket 5: zweite Schildzeile in klaren Blockbuchstaben (3,5 hoch), mittig zwischen a0 und a1; Normalbild wie bisher
function MINIZ(m, f, pl, a0, a1, z, s, col) { const S7 = K.F73, M = S7 && S7.MINI; if (m.K < 2 || !M || !S7.BLOCKSCHRIFT) return TCt(m, f, pl, a0, a1, z, s, col, 0, 1.4); const w = [...s].reduce((n, c) => n + (M[c === ' ' ? '_' : c] || M.I)[0].length + 1, -1) / 2; S7.BLOCKSCHRIFT(m, f, pl, Math.round(a0 + a1 - w) / 2, z, s, M, 0.5, col); }
const post = (m, x, y, h, col, r) => { r = r || 0.5; B(m, x - r, y - r, 0, x + r, y + r, h, (o, u, vv) => { o.c = mulc(col, 0.9 + (vv % 2 < 0.5 ? 0.1 : 0)); }, mulc(col, 1.1)); };
// Holzkiste / Steige (offen oben), fill = Inhalt (Farbe oder Funktion)
function crate(m, x, y, z, w, d, h, col, fill) { B(m, x, y, z, x + w, y + d, z + h, (o, u, vv, ww, hh) => { o.c = mulc(col, (vv % 1.2) < 0.4 ? 0.72 : 0.95 + H2(u, vv, 7) * 0.1); if (u < 0.4 || u > ww - 0.4) o.c = mulc(col, 0.78); }, (o, u, vv, X, Y) => { const e = u < 0.5 || vv < 0.5 || u > w - 0.5 || vv > d - 0.5; if (e) { o.c = mulc(col, 1.05); return; } if (typeof fill === 'function') fill(o, u, vv, X, Y); else o.c = fill || mulc(col, 0.6); }); }

// =====================================================================================================
// ---------- Imkerei „HUMBLEBEE APIARY“ (2×2): 3 Kästen + Schleuderhütte → Honigstand, 5 Kästen → Anbau mit Honigfenster, Strohkörbe → Bienenhaus, Honigglas-Schild, Lichter ----------
// =====================================================================================================
const HIVE = [lin('#f0c84a'), lin('#9fd0b8'), lin('#e9a0b0'), lin('#8fbfdc'), lin('#f2efe6'), lin('#e08a4a')];
// Bienenkasten (Magazin) auf Bock: Breite 4,4 (X) · Tiefe 4 (Y), n Zargen à 2,2; Flugloch vorne (+Y) mit Anflugbrett
function hive(m, x, y, col, n, sd) { const w = 4.4, d = 4, z0 = 2;
  for (const [px, py] of [[x + 0.6, y + 0.6], [x + w - 0.6, y + 0.6], [x + 0.6, y + d - 0.6], [x + w - 0.6, y + d - 0.6]]) post(m, px, py, z0, HOLZD, 0.35);
  B(m, x - 0.2, y - 0.2, z0, x + w + 0.2, y + d + 0.6, z0 + 0.6, mulc(HOLZ, 0.9), (o, u, vv) => { o.c = vv > d + 0.2 ? mulc(HOLZ, 1.12) : HOLZ; });
  const zt = z0 + 0.6 + n * 2.2;
  B(m, x, y, z0 + 0.6, x + w, y + d, zt, (o, u, vv, ww, hh, f) => { const k = vv % 2.2; o.c = mulc(col, k < 0.4 ? 0.72 : 0.94 + H2(u, vv, sd) * 0.1); o.sp = 0.12;
    if (f === 'y' && vv < 0.6 && u > 1 && u < ww - 1) { o.c = DARK; }
    if ((f === 'x' || f === 'l') && Math.abs(u - ww / 2) < 0.9 && k > 1.2 && k < 1.8) o.c = mulc(col, 0.6); }, 0);
  B(m, x - 0.35, y - 0.35, zt, x + w + 0.35, y + d + 0.35, zt + 0.9, (o, u, vv) => { o.c = vv > 0.5 ? mulc(P.blech, 0.85) : P.blechD; o.sp = 0.35; o.sh = 24; }, (o, u, vv) => { o.c = mulc(mixc(P.blech, P.blechD, 0.45), 0.92 + H2(u, vv, sd + 1) * 0.1); o.sp = 0.3; o.sh = 24; });
  if (n >= 2) F(m, 'y', y + d, x + 1.6, x + 2.8, zt - 1.3, zt - 0.8, o => { o.c = P.weiss; }, 0.4);   // Nummernschildchen
  return zt + 0.9; }
// Strohkorb (Bienenkorb) auf Brett
function skep(m, x, y, z, r) { m.ell(x, y, z, r, r, r * 1.25, (o, t, p, X, Y, Z) => { const ring = Math.floor((Z - z) / 0.6); o.c = mulc(P.stroh, (ring % 2 ? 0.86 : 1.02) * (0.94 + hash(Math.floor(t * 6), ring, 31) * 0.1)); o.sp = 0.06; if (Z - z < 0.9 && Math.abs(Math.sin(t)) > 0.9 && Math.cos(t) > 0) o.c = DARK; }, null, z); }
// Honigglas (mit Deckel); sc 1 = klein
function jar(m, x, y, z, sc, lid) { CYL(m, x, y, 0.55 * sc, z, z + 1.2 * sc, (o, u, vv) => { o.c = vv > 0.9 * sc ? WACHS : HONIG; o.sp = 0.8; o.sh = 50; o.e = E(HONIG, 0.12); }, HONIGH); CYL(m, x, y, 0.6 * sc, z + 1.2 * sc, z + 1.5 * sc, lid || P.rot, lid || P.rot); }
// Glas-Inhalt im Fenster: Regale voller Honiggläser
const inJars = (o, u, vv) => { const r = vv % 2.5; if (r < 0.5) { o.c = HOLZD; o.e = null; return; } if (r > 2.1) return; const k = u % 1.5; if (k < 1) { o.c = r > 1.6 ? pick(Math.floor(u / 1.5) + Math.floor(vv / 2.5), [P.rot, P.weiss, lin('#5a8a3a'), P.rot]) : mixc(HONIG, HONIGH, KORN(u * 2, vv * 2, 5) * 0.6); o.e = E(HONIG, 0.7); o.sp = 0.7; } };
// Biene als kleines Bild (Schild): 5×4
const BEE = { n: [' w w ', 'ykyky', 'kykyk', ' y y '], h: ['  ww  ww  ', ' wwww wwww', '  ww  ww  ', 'yykkyykkyy', 'ykkyykkyyk', 'kyykkyykky', ' yykkyykk ', '  y    y  '] }, BEEP = { y: HONIGH, k: P.schwarz, w: lin('#e8f2f6') };
// Wildblumen-Streifen
function meadow(m, x0, y0, x1, y1, sd) { BED(m, x0, y0, x1, y1, sd, [P.gelb, P.weiss, LAV, P.rosa, P.koralle, lin('#5a7ad8')]); }
reg('imkerei', 2, 2, [56, 58, 62, 74], (m, v, lv) => {
  const sc = pick(v, [HOLZ, lin('#8aa874'), lin('#c8946a'), lin('#a8b4bc')]), roofC = pick(v, [P.zGruen, P.zRot, P.zBraun, P.zGrau]), roof2 = pick(v, [P.zGruen2, P.zRot2, P.zBraun2, P.zGrau2]), roof3 = pick(v, [P.zGruen3, P.zRot3, P.zBraun3, P.zGrau3]);
  const sx0 = 3, sx1 = lv >= 3 ? 19.5 : 14.5, sy0 = 2.5, sy1 = 11.5, wh = 8, d0 = 4.4, doorC = pick(v, [lin('#3a6a4a'), lin('#8a3a2a'), lin('#2a4a6a'), lin('#6a4a2a')]);
  // Boden: Wiese, Kiesweg vom vorderen Rand zur Hüttentür
  G(m, 0.5, 0.5, 31.5, 31.5, (o, u, vv, X, Y) => { gLawn(661)(o, u, vv, X, Y); const px = d0 + 1.7 + Math.sin(Y * 0.25) * 0.9; if (Y > sy1 && Math.abs(X - px) < 1.5) gKies(662)(o, u, vv, X, Y); });
  // Schleuderhütte: senkrechte Bretter auf Steinsockel, Satteldach; ab Stufe 3 breiter mit Schaufenster
  const wall = (o, u, vv, w, h, f) => { mVSid(sc, 663, 1.5)(o, u, vv); if (vv < 1) o.c = mulc(P.steinD, 0.9 + H2(u, vv, 664) * 0.15); };
  B(m, sx0, sy0, 0, sx1, sy1, wh, wall, 0);
  GABLE(m, sx0, sy0, sx1, sy1, wh, 4.2, 0.9, (o, u, vv, X, Y) => K.slate(o, u, vv, X, Y, 665 + v, roofC, roof2, roof3, -1), (o, u, vv) => wall(o, u, vv + 99, 1, 1), P.creme);
  DOOR(m, 'y', sy1, d0, 3.4, 6.8, { col: doorC, fr: P.creme, glass: 1, lit: 0.7, mat: HONIGD });
  WIN(m, 'y', sy1, 9.4, 2.8, 3.6, 3.4, { fr: P.creme, inner: inJars, glow: HONIG, light: 0.4, sill: HOLZD });
  for (const [f, pl] of [['x', sx1], ['l', sx0]]) BMP(m, f, pl, (sy0 + sy1) / 2 - 2.5, wh + 0.6, BEE, BEEP, 1.5);   // gemalte Biene in beiden Giebeln
  WIN(m, 'x', sx1, 4.4, 3, 2.6, 3, { fr: P.creme, lit: 0.6, glow: HONIG });
  // Rückseite: Fenster, Imkeranzug am Haken, Regentonne; links: Fenster + gestapelte leere Zargen
  WIN(m, 'b', sy0, sx0 + 2.2, 3, 3.2, 3.2, { fr: P.creme, lit: 0.5 });
  F(m, 'b', sy0, sx0 + 7.2, sx0 + 8.8, 2.2, 6.2, (o, u, vv) => { o.c = vv > 3 ? mixc(P.weiss, P.schwarz, (Math.floor(u * 2) + Math.floor(vv * 2)) % 2 ? 0.35 : 0.1) : P.weiss; if (vv < 0.5) o.c = mulc(P.weiss, 0.85); }, 0.4);
  CYL(m, sx1 - 2, sy0 - 1.4, 1.1, 0, 3, (o, u, vv) => { o.c = mulc(HOLZD, (vv % 1.4) < 0.3 ? 0.6 : 1); }, o => { o.c = P.blau; o.sp = 0.9; });
  WIN(m, 'l', sx0, 6.4, 3, 2.6, 3, { fr: P.creme, lit: 0.5 });
  for (let k = 0; k < 2 + (lv >= 2 ? 1 : 0); k++) B(m, 0.8, 4 + (k % 2) * 0.3, k * 2.2, sx0 - 0.3, 8.2 + (k % 2) * 0.3, k * 2.2 + 2.1, (o, u, vv) => { o.c = mulc(pick(k + v + 2, HIVE), (vv % 2.1) < 0.3 ? 0.7 : 0.95); }, mulc(HOLZ, 0.8));
  if (lv >= 3) {   // Anbau mit Schaufenster (Honig-Regal), Markise, Strohkörbe auf der Bank
    WIN(m, 'y', sy1, 14.4, 2.2, 4, 4.4, { fr: P.creme, inner: inJars, glow: HONIG, light: 0.5 }); AWN(m, 'y', sy1, 13.8, 19, 7.4, 1.8, 1, HONIG, P.creme, 1.3);
    B(m, 15.6, 0.8, 0, 19.6, 2.4, 2, HOLZ, mulc(HOLZ, 1.08)); skep(m, 16.6, 1.6, 2, 0.95); skep(m, 18.7, 1.6, 2, 0.9); }
  // Bienenkästen: Stufe 1 drei in einer Reihe, Stufe 2 fünf, Stufe 3 sechs (höher), Stufe 4 vier + Bienenhaus
  const hv = lv === 1 ? [[17.5, 15.5], [23, 15.5], [26.5, 23]] : lv === 2 ? [[17, 15], [22, 15], [27, 15], [22, 22.5], [27, 22.5]] : lv === 3 ? [[22.5, 14], [27, 14], [18, 21.5], [22.5, 21.5], [27, 21.5]] : [[17.5, 22.5], [22, 22.5], [26.5, 22.5]];
  hv.forEach(([x, y], i) => { hive(m, x, y, pick(i + v, HIVE), lv >= 3 && i % 2 === 0 ? 3 : 2, 670 + i); dots(m, x + 2.2, y + 5, 3.2 + (i % 2), 3 + lv, 2.2, 671 + i, [HONIGH]); });
  // Wildblumen hinten rechts (Bienenweide) und vorne
  meadow(m, sx1 + 1.5, 1, 31, 3.4, 672); if (lv >= 2) meadow(m, 9, 28.8, 16.5, 31, 673); if (lv >= 3) BED(m, 9.6, 13.4, 13.6, 15.2, 675, [LAV, LAV, lin('#b89ae0')]);
  dots(m, 25, 2.2, 2.4, 5 + lv, 4, 674, [HONIGH]);
  // Wegschild am linken Rand (quer zur X-Achse, von rechts und links lesbar): HONEY groß, darunter klein HUMBLEBEE, dazu die Biene
  { const sx = 1.4, y0 = 11.2, y1 = 31, zb = 1.2, hh = 12, bg = lv >= 2 ? lin('#3a2a18') : HOLZD; post(m, sx, y0 + 1.5, zb + 0.5, HOLZD); post(m, sx, y1 - 1.5, zb + 0.5, HOLZD);
    B(m, sx - 0.5, y0, zb, sx + 0.5, y1, zb + hh, (o, u, vv, w, h, f) => { const e = u < 0.6 || u > w - 0.6 || vv < 0.6 || vv > h - 0.6; o.c = e || f === 'y' || f === 'b' ? HONIGD : bg; o.sp = 0.15; }, HONIGD);
    for (const f of 'xl') { const pl = f === 'x' ? sx + 0.5 : sx - 0.5; T(m, f, pl, VA(f, y0, y1, 0.5, tw('HONEY')), zb + 5.75, 'HONEY', HONIGH, { bias: 1.4, glow: lv >= 4 ? 0.8 : 0 }); BMP(m, f, pl, VA(f, y0, y1, 7.5, 5), zb + hh - 0.25, BEE, BEEP, 1.6);
      MINIZ(m, f, pl, y0, y1, zb + 1.25, 'HUMBLEBEE', P.creme); }
    m.sign = { X: sx, Y: (y0 + y1) / 2, Z: zb + hh - 3, c: 'yellow' }; if (lv >= 4) m.light(sx + 3, (y0 + y1) / 2, zb + 6, 26, HONIG, 0.45, 'neon'); }
  if (lv >= 2) {   // Honigtisch am Weg: Gläser, Kasse (Blechdose), vorne HONEY
    B(m, 8.4, 19.4, 0, 14, 21.8, 3, (o, u, vv) => { o.c = mulc(HOLZ, (vv % 1) < 0.3 ? 0.7 : 1); }, (o, u, vv) => { o.c = mulc(P.weiss, (Math.floor(u) + Math.floor(vv)) % 2 ? 0.92 : 1.02); });
    for (let k = 0; k < 4; k++) jar(m, 9.2 + k * 1.25, 20.1 + (k % 2) * 0.9, 3, 1, pick(k, [P.rot, lin('#4a7a3a'), P.weiss, lin('#d8a020')])); CYL(m, 13.3, 20.8, 0.45, 3, 4, P.blech, P.blechD);
    if (lv >= 4) PARASOL(m, 11.2, 20.6, HONIG, P.weiss, 7.6); }
  if (lv >= 4) {   // Bienenhaus: Kästen auf zwei Etagen unter Pultdach · großes Honigglas auf dem Dach · Lichterkette · Bank
    const bx0 = 20.5, bx1 = 31, by0 = 6, by1 = 15;
    for (const [px, py] of [[bx0 + 0.5, by0 + 0.5], [bx1 - 0.5, by0 + 0.5], [bx0 + 0.5, by1 - 0.5], [bx1 - 0.5, by1 - 0.5]]) post(m, px, py, 10.5, HOLZD, 0.45);
    B(m, bx0, by0, 0, bx1, by0 + 0.6, 10.5, wall, 0);
    for (let r = 0; r < 2; r++) { B(m, bx0 + 0.5, by0 + 0.6, r * 5 + 0.2, bx1 - 0.5, by1 - 0.4, r * 5 + 0.7, HOLZ, mulc(HOLZ, 1.08)); for (let k = 0; k < 3; k++) { const hx = bx0 + 0.9 + k * 3.3, c = pick(k + r * 3 + v, HIVE);
        B(m, hx, by0 + 2, r * 5 + 0.7, hx + 2.8, by1 - 1, r * 5 + 4.3, (o, u, vv, ww, hh, f) => { o.c = mulc(c, (vv % 1.8) < 0.3 ? 0.72 : 0.96); if (f === 'y' && vv < 0.6 && u > 0.6 && u < ww - 0.6) o.c = DARK; }, mulc(c, 1.05)); } }
    SHED(m, bx0 - 0.6, by0 - 0.6, bx1 + 0.4, by1 + 1.2, 10.5, 12.2, (o, u, vv, X, Y) => K.slate(o, u, vv, X, Y, 676, roofC, roof2, roof3, -1), roof2);
    dots(m, (bx0 + bx1) / 2, by1 + 1.5, 4, 10, 3.6, 677, [HONIGH]);
    { const jx = (sx0 + sx1) / 2 + 1.5, jy = (sy0 + sy1) / 2, jz = wh + 3.4;   // Honigglas mit Holzlöffel auf dem First
      CYL(m, jx, jy, 2.4, jz, jz + 5.6, (o, u, vv) => { o.c = vv > 4.2 ? WACHS : mixc(HONIG, HONIGH, 0.15 + 0.4 * Math.max(0, Math.sin(u * 0.7))); o.sp = 0.8; o.sh = 50; o.e = E(HONIG, 0.5); }, HONIGH);
      CYL(m, jx, jy, 2.6, jz + 5.6, jz + 6.8, P.rot, P.rot); m.ell(jx, jy, jz + 7.2, 1.1, 1.1, 0.6, o => { o.c = mulc(P.rot, 1.1); }); TUBE(m, [jx + 0.8, jy + 0.4, jz + 5], [jx + 2.6, jy + 1.2, jz + 9.4], 0.35, HOLZ);
      for (const f of 'yb') BMP(m, f, f === 'y' ? jy + 2.45 : jy - 2.45, jx - 2.5, jz + 1.4, BEE, BEEP, 1.6);
      m.light(jx, jy + 4, jz + 3, 30, HONIG, 0.6, 'neon'); }
    CHAIN(m, [sx1 + 0.4, sy1 + 0.6, wh + 0.4], [bx1, by1 + 1.2, 9.6], 1, 0, [P.nGelb, P.warm, P.nGelb]); CHAIN(m, [1.4, 11.2, zbTop()], [sx0, sy1 + 0.6, wh], 0.8, 2, [P.nGelb, P.warm, P.nGelb]);
    BENCH(m, 16.5, 27.4, 'x', HOLZ, 'b'); TUB(m, 29.6, 29.6, 3); }
  if (lv >= 2) LAMP(m, d0 + 9, sy1 + 4.5, 7, P.warm, 0.6);
  m.light(d0 + 1.7, sy1 + 3, 5, 30, P.warm, 0.6, 'lamp'); m.door = [(d0 + 1.7) / 16, (sy1 + 1) / 16];
  function zbTop() { return 11.7; }
});

// =====================================================================================================
// ---------- Getränkemarkt „FIZZ & BARREL“ (3×2): Flachbau mit Kistenstapeln → Leergut-Annahme + Markise + Lieferwagen → Laderampe, Fässer, Neon-Flasche → Büro-Etage, Dachtafel, Lastwagen ----------
// =====================================================================================================
const KISTE = [lin('#c8342c'), lin('#f0c82c'), lin('#2c6cc0'), lin('#2e8a3e'), lin('#e07a2a')], KAP = [lin('#e8e0c8'), lin('#c8a838'), lin('#d0d8e0'), lin('#8a2a20')];
// Getränkekiste 2,6 × 1,8 × 1,3 (Länge entlang X bzw. Y), oben Flaschen mit Kronkorken
function bcrate(m, x, y, z, col, cap, ax) { const w = ax === 'y' ? 1.8 : 2.6, d = ax === 'y' ? 2.6 : 1.8;
  B(m, x, y, z, x + w, y + d, z + 1.3, (o, u, vv, ww, hh, f) => { o.c = mulc(col, vv < 0.3 ? 0.7 : 0.96); o.sp = 0.3; o.sh = 20; const lng = ww > 2; if (lng && vv > 0.6 && vv < 1 && Math.abs(u - ww / 2) < 0.6) o.c = mulc(col, 0.45); }, (o, u, vv) => { const a = u % 0.65, b = vv % 0.6; if (a > 0.15 && a < 0.5 && b > 0.1 && b < 0.45) { o.c = cap; o.sp = 0.7; o.sh = 40; } else o.c = mulc(lin('#2a3a24'), 0.8); }); }
// Stapel: n Kisten übereinander, leicht versetzt
function cstack(m, x, y, n, sd, ax) { for (let k = 0; k < n; k++) { const c = pick(sd + k * 3, KISTE), j = (hash(k, sd, 81) - 0.5) * 0.3; bcrate(m, x + j, y + (ax === 'y' ? 0 : j), k * 1.3, c, pick(sd + k, KAP), ax); } }
// Palette mit 2×2 Stapeln
function cpallet(m, x, y, h, sd) { B(m, x, y, 0, x + 5.6, y + 4, 0.6, (o, u, vv, w, hh, f) => { o.c = mulc(HOLZ, (u % 1.4) < 0.4 && (f === 'y' || f === 'b') ? 0.45 : 0.95); }, HOLZ); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const n = Math.max(1, h - ((i + j + sd) % 2)); for (let k = 0; k < n; k++) bcrate(m, x + 0.1 + i * 2.7, y + 0.1 + j * 1.95, 0.6 + k * 1.3, pick(sd + i * 2 + j + k, KISTE), pick(sd + k + i, KAP)); } }
// Holzfass (liegend gestapelt nicht nötig) – stehendes Fass mit Reifen; steel = Edelstahl-Fass
function keg(m, x, y, z, r, h, steel) { const c = steel ? STAHL : HOLZ; CYL(m, x, y, r, z, z + h, (o, u, vv) => { const hoop = Math.abs(vv - h * 0.15) < 0.25 || Math.abs(vv - h * 0.85) < 0.25 || (!steel && Math.abs(vv - h * 0.5) < 0.2); o.c = hoop ? (steel ? mulc(STAHL, 0.75) : P.anthr) : mulc(c, steel ? 1 : 0.88 + 0.2 * Math.sin(vv / h * Math.PI) + (Math.floor(u * 1.3) % 2 ? 0.06 : 0)); o.sp = steel ? 0.8 : 0.15; o.sh = steel ? 50 : 10; }, (o, dx, dy) => { const d = Math.hypot(dx, dy); o.c = steel ? (d < r * 0.3 ? P.anthr : STAHL) : mulc(HOLZD, d > r - 0.4 ? 0.7 : 1); o.sp = steel ? 0.7 : 0.1; }); }
// Kastenwagen (Länge 9,8 entlang X, Front +X), Schrift auf beiden Längsseiten
function boxvan(m, x, y, col, st, txt, night) { const yw = 3.8, L = 9.8;
  B(m, x, y, 1.1, x + 7, y + yw, 6.4, (o, u, vv, w, h, f) => { o.c = col; o.sp = 0.45; o.sh = 30; if (vv > 0.5 && vv < 1.2) o.c = st; if (f === 'l') { if (Math.abs(u - w / 2) < 0.15) o.c = mulc(col, 0.7); if (vv < 1.6 && (u < 0.8 || u > w - 0.8)) { o.c = P.nRot; o.e = E(P.nRot, night ? 1.2 : 0.3); } } }, mulc(col, 1.06));
  B(m, x + 7, y + 0.1, 1.1, x + L, y + yw - 0.1, 4.9, (o, u, vv, w, h, f) => { o.c = col; o.sp = 0.45; o.sh = 30; if (vv > 0.5 && vv < 1.2) o.c = st; if (vv > 2 && vv < 3.4 && (f === 'x' || ((f === 'y' || f === 'b') && u > 0.4 && u < w - 0.7))) { o.c = mixc(GLU, GLO, (vv - 2) / 1.4); o.sp = 0.9; o.sh = 60; }
    if (f === 'x' && vv < 1.4 && vv > 0.6 && (u < 0.9 || u > w - 0.9)) { o.c = P.nGelb; o.e = E(P.warm, night ? 2 : 0.4); } if (f === 'x' && vv <= 0.5) { o.c = P.chrom; o.sp = 0.8; } }, mulc(col, 1.05));
  for (const wx of [1.8, 8]) for (const wy of [y - 0.1, y + yw - 0.5]) B(m, x + wx - 1, wy, 0, x + wx + 1, wy + 0.6, 1.9, (o, u, vv, w, h, f) => { o.c = (f === 'y' || f === 'b') && Math.abs(u - 1) < 0.5 && Math.abs(vv - 0.95) < 0.5 ? P.chrom : TYRE; }, TYRE);
  if (txt) for (const f of 'yb') { const pl = f === 'y' ? y + yw : y; TCt(m, f, pl, x, x + 7, 3.2, txt, st, 0, 1.2); }
  if (night) m.light(x + L + 3, y + yw / 2, 2, 24, P.warm, 0.6, 'lamp'); }
// Neon-Flasche (Umriss im Raum, rundum sichtbar) mit Schrift-Band: Grundlinie z, Breite 2r
function neonBottle(m, cx, cy, z, hgt, col) { const r = hgt * 0.2, nk = hgt * 0.62, pts = [[cx - r * 0.35, cy, z + hgt], [cx - r * 0.35, cy, z + nk + r * 0.5], [cx - r, cy, z + nk - r * 0.4], [cx - r, cy, z + 0.4], [cx + r, cy, z + 0.4], [cx + r, cy, z + nk - r * 0.4], [cx + r * 0.35, cy, z + nk + r * 0.5], [cx + r * 0.35, cy, z + hgt]];
  NEON(m, pts, col, 0.4, 3); NEON(m, [[cx - r * 0.45, cy, z + hgt], [cx + r * 0.45, cy, z + hgt]], P.nRot, 0.45, 3); NEON(m, [[cx - r, cy, z + nk * 0.45], [cx + r, cy, z + nk * 0.45]], P.weiss, 0.3, 2.4); m.light(cx, cy + 3, z + hgt * 0.5, 40, col, 0.6, 'neon'); }
const inCrates = (o, u, vv) => { if (vv > 4.4) return; const r = vv % 1.5, k = u % 2.8; if (r < 0.3 || k < 0.25) { o.c = mulc(lin('#3a3030'), 1); o.e = null; return; } const c = pick(Math.floor(u / 2.8) * 3 + Math.floor(vv / 1.5) * 2, KISTE); o.c = r > 1.05 && (k % 0.6) < 0.35 ? pick(Math.floor(u * 2), KAP) : c; o.e = E(o.c, 0.35); o.sp = 0.3; };
reg('getraenkemarkt', 3, 2, [60, 64, 74, 86], (m, v, lv) => {
  const wc = pick(v, [lin('#e8e0c8'), lin('#d8e8e0'), lin('#f0dcc4'), lin('#e0e4ec')]), ac = pick(v, [lin('#2c8a86'), lin('#c8342c'), lin('#2c5cb0'), lin('#3a7a3a')]), ac2 = pick(v, [P.rot, P.gelb, P.gelb, P.rot]);
  const x0 = 3, x1 = lv >= 3 ? 32 : 28, y0 = 3, y1 = 16.5, wh = 11, dx = 19.5, night = 0;
  // Boden: Beton-Vorplatz, ab Stufe 3 Parkstreifen; hinten Kies; links ein Grünstreifen
  G(m, 0.5, 0.5, 47.5, 31.5, (o, u, vv, X, Y) => { if (Y > 29.6 || (X < 2.4 && Y > 17)) { gLawn(681)(o, u, vv, X, Y); return; } if (Y < y0 - 0.5) { gKies(682)(o, u, vv, X, Y); return; }
    if (Y > y1 + 0.5 && Y < y1 + 3 && X < x1 + 0.5) { gTile(lin('#c8b8a0'), lin('#b8a890'), 2, 688)(o, u, vv, X, Y); return; } gAsph(683)(o, u, vv, X, Y);
    if (Y > 20.5 && Y < 29.6 && X > 29 && ((X - 29) % 6) < 0.5) o.c = mixc(o.c, P.weiss, 0.8); if (Y > 20.3 && Y < 20.8 && X > 29) o.c = mixc(o.c, P.weiss, 0.8); });
  // Halle: Putz, farbiges Band, Sockel; Flachdach mit Attika in Akzentfarbe
  const wall = (o, u, vv, w, h, f) => { mPutz(wc, 684, mulc(ac, 0.7))(o, u, vv); if (vv > 6.6 && vv < 7.6) o.c = ac; if (vv > h - 1.2) o.c = mulc(ac, 0.9); };
  B(m, x0, y0, 0, x1, y1, wh, wall, 0); FLAT(m, x0, y0, x1, y1, wh, 1, rKies(P.kies2, 685), o => { o.c = ac; o.sp = 0.25; });
  DOOR(m, 'y', y1, dx, 5, 8.2, { col: P.blech, fr: P.chrom, frsp: 0.7, glass: 2, dbl: 1, glow: P.warm, mat: ac });
  WIN(m, 'y', y1, 4.5, 1.6, 13.5, 4.8, { fr: P.weiss, mx: 4.5, inner: inCrates, light: 0.6 });
  Tt(m, 'y', y1, 5.5, 4.8, 'COLD DRINKS', P.nCyan, lv >= 2 ? 1.6 : 0.6, 1.5);
  // rechte Seite: Fenster + Leergut-Klappe; Rückseite: Ladetor, Kistenberg, Regenrohr; links: gemaltes Fass
  WIN(m, 'x', x1, 5, 3.4, 4, 3.4, { fr: P.weiss, lit: 0.6 });
  F(m, 'b', y0, x0 + 4, x0 + 11, 0, 8, (o, u, vv, w, h) => { if (u < 0.5 || u > w - 0.5 || vv > h - 0.5) { o.c = P.betonD; return; } o.c = mulc(P.blech, (vv % 1) < 0.5 ? 0.78 : 1.02); o.sp = 0.4; o.sh = 20; }, 0.25);
  DOOR(m, 'b', y0, x1 - 7, 3.4, 8, { col: mulc(ac, 0.8), fr: P.weiss }); WIN(m, 'b', y0, x0 + 14, 4.5, 4, 3, { fr: P.weiss, lit: 0.4 });
  TUBE(m, [x0 + 12.5, y0 - 0.4, 0], [x0 + 12.5, y0 - 0.4, wh + 0.5], 0.3, P.blech, 0.5);
  cstack(m, x0 + 1, 0.8, 3, 1); cstack(m, x0 + 13.5, 0.6, 2, 4); BIN(m, x1 - 2, 1.4, P.zGruen);
  { const r = 3.2, cz = 5.5, cxl = 9.5; F(m, 'l', x0, cxl - r - 1, cxl + r + 1, cz - r - 1, cz + r + 1, (o, u, vv) => { const du = u - r - 1, dv = vv - r - 1, k = Math.abs(du) / (r * (0.82 + 0.18 * Math.cos(dv / r * 1.5))); if (Math.abs(dv) > r || k > 1) { o.skip = true; return; } o.c = mulc(HOLZ, 0.85 + 0.25 * Math.cos(du / r * 1.4)); if (Math.abs(Math.abs(dv) - r * 0.6) < 0.35) o.c = P.anthr; if (k > 0.9) o.c = HOLZD; }, 0.3); }
  WIN(m, 'l', x0, 4, 4, 3, 3, { fr: P.weiss, lit: 0.5 });
  // Dachschild: zwei Zeilen FIZZ & / BARREL, vorne und hinten lesbar
  const sx0 = 4.5, sx1 = sx0 + 26, sy = lv >= 4 ? 12 : y1 - 2.2, sz = lv >= 4 ? wh + 8 : wh + 0.2;
  for (const px of [sx0 + 2, sx1 - 2]) TUBE(m, [px, sy - 0.6, sz], [px, sy - 0.6, sz + 1.4], 0.35, P.anthr, 0.3);
  const ztop = boardY(m, sx0, sx1, sy, sz + 1.2, ['FIZZ &', 'BARREL'], { bg: lv >= 3 ? lin('#1c2a3a') : mulc(ac, 0.7), rim: lv >= 2 ? ac2 : P.creme, fg: [P.weiss, lv >= 3 ? ac2 : P.gelb], glow: lv >= 3 ? 1.6 : 0 });
  m.sign = { X: (sx0 + sx1) / 2, Y: sy, Z: ztop - 4, c: lv >= 3 ? 'cyan' : 'white' };
  // Kistenstapel vor dem Laden
  cpallet(m, 4.5, 19.5, lv >= 2 ? 3 : 2, 2 + v); cstack(m, 12, 19.6, 4, 7); cstack(m, 12.3, 21.6, 2, 9);
  if (lv === 1) { cstack(m, 26, 19.3, 3, 11); keg(m, 24, 19.6, 0, 1.1, 2.6); }
  if (lv <= 2) CAR(m, lv === 1 ? 36.5 : 30.5, 22.5, pick(v, [P.rot, lin('#3a6aa8'), lin('#d8b040'), lin('#4a7a4a')]), 'y', 1);   // Kunde auf dem Parkplatz
  { const A = [P.weiss, P.anthr]; B(m, 16.5, 23, 0, 17, 25.6, 4.4, (o, u, vv, w, h, f) => { o.c = HOLZD; if ((f === 'x' || f === 'l') && vv > 1 && u > 0.3 && u < w - 0.3) o.c = mulc(P.anthr, 0.9); }, HOLZD); for (const f of 'xl') TCt(m, f, f === 'x' ? 17 : 16.5, 23, 25.6, 2.6, 'SALE', P.weiss, 0, 1.3); void A; }   // Aufsteller
  if (lv >= 2) for (const [hx0, hx1] of [[3, 14], [22, 28]]) HEDGE(m, hx0, 30, hx1, 31.4, 1.6, 689);
  if (lv >= 2) {   // Leergut-Annahme rechts (Rolltor), Markise über dem Fenster, Lieferwagen, Kühlschrank
    const ax0 = x1, ax1 = x1 + 8, ay0 = 6, ay1 = 15.5, ah = 7.5;
    B(m, ax0, ay0, 0, ax1, ay1, ah, wall, 0); FLAT(m, ax0, ay0, ax1, ay1, ah, 0.8, rKies(P.kies, 686), o => { o.c = mulc(ac, 0.9); });
    F(m, 'y', ay1, ax0 + 1, ax1 - 1, 0, 5.6, (o, u, vv, w, h) => { if (u < 0.5 || u > w - 0.5 || vv > h - 0.5) { o.c = P.betonD; return; } o.c = mulc(P.blech, (vv % 0.8) < 0.3 ? 0.75 : 1); o.sp = 0.4; }, 0.25);
    TCt(m, 'y', ay1, ax0, ax1, 6, 'EMPTIES', P.weiss, 0, 1.4); TCt(m, 'b', ay0, ax0, ax1, 4, 'EMPTIES', P.weiss, 0, 1.4); WIN(m, 'x', ax1, 8.5, 2.5, 4, 3, { fr: P.weiss, lit: 0.4 }); DOOR(m, 'b', ay0, ax0 + 2, 3, 6.6, { col: P.blechD, fr: P.betonD });
    AWN(m, 'y', y1, 4, 18, 7.4, 2.6, 1.3, ac2, P.weiss, 2);
    B(m, 25.5, y1, 0, 27.8, y1 + 1.6, 6.8, (o, u, vv, w, h, f) => { o.c = P.weiss; o.sp = 0.5; if (f === 'y' && vv > 1.2 && vv < 6 && u > 0.3 && u < w - 0.3) { o.c = mixc(GLU, P.nCyan, 0.25); o.e = E(P.kalt, 0.8); if ((vv % 1.2) < 0.25) o.c = P.blech; else if ((u % 0.6) < 0.3) { o.c = pick(Math.floor(vv / 1.2), [P.rot, P.gelb, P.gruen, P.blau]); o.e = E(o.c, 0.6); } } }, P.weiss);
    boxvan(m, 34, 21, pick(v, [P.weiss, lin('#e8d8a0'), P.weiss, lin('#c8e0e8')]), ac, lv >= 4 ? 'FIZZ' : null, night); }
  if (lv >= 3) {   // Laderampe mit Rolltor rechts hinten, Fässer, Neon-Flasche auf dem Dach
    const rx0 = 33, rx1 = 46, ry0 = 1.5, ry1 = 6; B(m, rx0, ry0, 0, rx1, ry1, 1.6, (o, u, vv) => { o.c = mulc(P.beton, (u % 3) < 0.3 ? 0.8 : 0.96); }, (o, u, vv) => { o.c = mulc(P.beton, 1.04); if (vv > 4) o.c = (Math.floor(u / 1.5) % 2) ? P.gelb : P.anthr; });
    for (let k = 0; k < 3; k++) keg(m, 36 + k * 2.4, 3.8, 1.6, 1, 2.6, k === 1); for (let k = 0; k < 2; k++) keg(m, 42.5 + k * 2.2, 3.6, 1.6, 1, 2.6, true); keg(m, 43.6, 3.6, 4.2, 1, 2.6, true);
    neonBottle(m, x1 + 4, 10.5, 8.3, 11, lv >= 4 ? P.nGruen : P.nCyan); }
  if (lv >= 4) {   // Obergeschoss (Büro + Lager) über der ganzen Halle, zurückgesetzt; Fenster ringsum
    const oy1 = 13.5;
    B(m, x0, y0, wh + 1, x1, oy1, wh + 8, wall, 0); FLAT(m, x0, y0, x1, oy1, wh + 8, 1, rKies(P.kies2, 687), o => { o.c = ac; });
    for (let wx = x0 + 1.6; wx + 3.6 < x1 - 1; wx += 5.4) WIN(m, 'y', oy1, wx, wh + 2.8, 3.6, 3.6, { fr: P.weiss, lit: hash(Math.round(wx), 3, 690) < 0.7 ? 0.9 : 0.25, light: 0.25 });
    for (let wx = x0 + 2; wx + 4 < x1 - 1; wx += 7) WIN(m, 'b', y0, wx, wh + 2.8, 4, 3.6, { fr: P.weiss, lit: 0.6 });
    WIN(m, 'x', x1, y0 + 3, wh + 2.8, 4, 3.6, { fr: P.weiss, lit: 0.8 }); WIN(m, 'l', x0, y0 + 3, wh + 2.8, 4, 3.6, { fr: P.weiss, lit: 0.6 });
    FLAG(m, 1.6, 17.8, 0, 13, ac, ac2); CHAIN(m, [x0, y1 + 0.4, wh - 0.5], [1.6, 17.8, 11], 1, 1); CHAIN(m, [x1 + 8, 15.8, 7], [46.5, 30.5, 7.6], 1.2, 2); post(m, 46.5, 30.5, 7.8, P.anthr, 0.35);
    BENCH(m, 6, 28.4, 'x', ac, 'b'); TUB(m, 13.6, 29.6, 2); }
  if (lv >= 2) LAMP(m, 23.6, 29.6, 9, P.warm, 0.7);
  m.light(dx + 2.5, y1 + 4, 7, 46, P.warm, 0.8, 'lamp'); m.door = [(dx + 2.5) / 16, (y1 + 1) / 16];
});

// =====================================================================================================
// ---------- Brauerei „OLD FOGGER BREWING CO.“ (3×3): Backstein-Sudhaus mit Kupferkessel → Gärtanks + Hopfen → Malzturm, Bierwagen → Bierkeller-Garten, Leuchtschild ----------
// =====================================================================================================
// Kupferkessel hinter dem Bogenfenster (Fenster-Inhalt)
const inKessel = (o, u, vv, w, h) => { const cx = w / 2, r = w * 0.36, k = vv - 1.2; if (k < 0) { o.c = mulc(P.anthr, 1.2); o.e = E(P.warm, 0.2); return; } const dome = k < r * 1.6 ? Math.abs(u - cx) < r * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, k - r * 0.6) / (r * 1.1), 2))) : false;
  if (dome) { o.c = mixc(KUPF, lin('#f0b070'), Math.max(0, 0.6 - Math.abs(u - cx - r * 0.3) / r)); o.e = E(lin('#ff9a40'), 0.75); o.sp = 0.9; } else if (Math.abs(u - cx) < 0.4 && k > r * 1.5) { o.c = KUPFD; o.e = E(KUPF, 0.4); } };
// Edelstahl-Gärtank: Zylinder mit Kuppel, Ringe, Leiter
function tank(m, x, y, r, z0, h, sd) { CYL(m, x, y, r, z0, z0 + h, (o, u, vv) => { o.c = mulc(STAHL, (vv % 4) < 0.35 ? 0.72 : 0.86 + 0.2 * Math.cos(u / r * 1.3 + 0.6)); o.sp = 0.85; o.sh = 60; }, 0); m.ell(x, y, z0 + h, r, r, r * 0.55, o => { o.c = mulc(STAHL, 1.04); o.sp = 0.85; o.sh = 60; }, null, z0 + h);
  for (const [dx, dy] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) TUBE(m, [x + dx * r, y + dy * r, 0], [x + dx * r, y + dy * r, z0 + 0.6], 0.3, P.blechD, 0.5); m.cone(x, y, r, 0.6, z0 - 1.2, 1.2, o => { o.c = mulc(STAHL, 0.8); o.sp = 0.7; }); void sd; }
// Hopfengerüst: Masten, Draht, grüne Ranken mit Dolden
function hops(m, x0, x1, y, h, sd) { for (let x = x0; x <= x1 + 1e-6; x += (x1 - x0) / 3) TUBE(m, [x, y, 0], [x, y, h], 0.3, HOLZD, 0.1); TUBE(m, [x0, y, h], [x1, y, h], 0.1, P.anthr);
  for (let x = x0 + 1; x < x1; x += 2.2) for (let z = 0.5; z < h - 0.3; z += 1) { const n = hash(Math.round(x * 3), Math.round(z * 2), sd); if (n < 0.25) continue; m.ell(x + (n - 0.5) * 0.8, y + (n - 0.5) * 0.4, z, 0.7, 0.6, 0.6, (o, t, pp, X, Y, Z) => { const q = KORN(X * 3, Z * 3, sd + 1); o.c = q > 0.82 ? lin('#c8e07a') : mulc(q > 0.4 ? P.laub2 : P.laub, 0.8 + q * 0.4); o.noH = true; }); } }
// Bierbank-Garnitur (Tisch + 2 Bänke), Länge entlang X
function beerset(m, x, y, col) { B(m, x, y + 1.1, 2.9, x + 7, y + 2.9, 3.3, mulc(col, 0.85), col); for (const yy of [y, y + 3.4]) B(m, x, yy, 1.7, x + 7, yy + 0.7, 2, mulc(col, 0.85), mulc(col, 1.05)); for (const xx of [x + 0.8, x + 6]) { B(m, xx, y + 1.3, 0, xx + 0.3, y + 2.7, 2.9, P.anthr, 0); B(m, xx, y + 0.1, 0, xx + 0.3, y + 0.6, 1.7, P.anthr, 0); B(m, xx, y + 3.5, 0, xx + 0.3, y + 4, 1.7, P.anthr, 0); }
  for (const [bx, by] of [[x + 2, y + 1.6], [x + 4.6, y + 2.2]]) { CYL(m, bx, by, 0.4, 3.3, 4.5, (o, u, vv) => { o.c = vv > 0.9 ? P.weiss : BIER; o.sp = 0.8; o.e = E(BIER, 0.15); }, P.weiss); } }
// Ziegel-Schornstein (rund) mit Rauch
function stack(m, x, y, r, h, sd) { CYL(m, x, y, r, 0, h, (o, u, vv) => { const rw = Math.floor(vv / 0.8), b = Math.floor((u + (rw % 2) * 0.8) / 1.6); o.c = mulc(mixc(P.klinker, P.klinker2, hash(b, rw, sd)), (vv % 0.8) < 0.25 ? 0.75 : 0.95); if (vv > h - 1.6) o.c = mulc(P.anthr, 1.2); }, o => { o.c = DARK; }); CYL(m, x, y, r + 0.3, h - 2.2, h - 1.6, mulc(P.klinker2, 0.9), 0); m.smoke.push([x, y, h + 1]); }
reg('brauerei', 3, 3, [80, 84, 92, 100], (m, v, lv) => {
  const roofC = pick(v, [P.zGrau, P.zRot, P.zGruen, P.zBraun]), roof2 = pick(v, [P.zGrau2, P.zRot2, P.zGruen2, P.zBraun2]), roof3 = pick(v, [P.zGrau3, P.zRot3, P.zGruen3, P.zBraun3]), trim = pick(v, [lin('#2c4a3a'), lin('#3a2a5a'), lin('#5a2a22'), lin('#2a3a5a')]);
  const kl1 = pick(v, [P.klinker, lin('#9a4a36'), P.klinker, lin('#b0604a')]), kl2 = pick(v, [P.klinker2, lin('#7c3a2c'), lin('#8c4836'), P.klinker2]);
  const x0 = 3.5, x1 = 44.5, y0 = 14, y1 = 28, wh = 21, rise = 6, band = [11.4, 17.4] /* 73-FEIN: Mauer höher, das Dach schnitt die Schrift ab */;
  // Boden: Kopfsteinpflaster vorne, Kies hinten, Wiese am Rand
  G(m, 0.5, 0.5, 47.5, 47.5, (o, u, vv, X, Y) => { if (X < 1.8 || X > 46.2 || Y > 45.8 || Y < 1.5) { gLawn(701)(o, u, vv, X, Y); return; } if (Y < y0) { gKies(702)(o, u, vv, X, Y); return; }
    if (HD.on()) { HD.pave(o, X, Y); return; } const e = (Math.floor(X) + Math.floor(Y * 0.5) * 3) % 3 === 0; o.c = mulc(P.stein, (e ? 0.82 : 0.95) + H2(X, Y, 703) * 0.1); });
  // Sudhaus: Backstein, Sockel, gemaltes Namensband (vorne + hinten), Satteldach, Bogenfenster mit Kupferkessel, Holztor
  const wall = (o, u, vv, w, h, f) => { mKlink(kl1, kl2, 704)(o, u, vv); if (vv < 1.5) o.c = mulc(P.steinD, 0.88 + H2(u, vv, 705) * 0.14); if (vv > h - 1 && vv <= h) o.c = mulc(P.creme, 0.92);
    if ((f === 'y' || f === 'b') && vv >= band[0] && vv <= band[1] && u > 1.5 && u < w - 1.5) { o.c = mulc(trim, 0.92 + H2(u, vv, 712) * 0.1); if (vv < band[0] + 0.5 || vv > band[1] - 0.5) o.c = KRONE; } };
  B(m, x0, y0, 0, x1, y1, wh, wall, 0);
  GABLE(m, x0, y0, x1, y1, wh, rise, 1, (o, u, vv, X, Y) => K.slate(o, u, vv, X, Y, 706 + v, roofC, roof2, roof3, -1), (o, u, vv) => wall(o, u, vv, 1, 99, 'x'), P.creme);
  for (const f of 'yb') TC(m, f, f === 'y' ? y1 : y0, x0, x1, band[0] + 1, 'OLD FOGGER', lv >= 4 ? lin('#ffd870') : KRONE, { bias: 1.5, glow: lv >= 4 ? 1.6 : 0 });
  for (const ax of [x0 + 3, x0 + 10, x1 - 16, x1 - 9]) ARCHWIN(m, 'y', y1, ax, 2, 5.4, 8, { fr: P.creme, inner: inKessel, glow: lin('#ff9a40'), light: 0.4, sill: P.steinD });
  DOOR(m, 'y', y1, 20.5, 7, 9, { col: lin('#6a3a1c'), fr: trim, dbl: 1, glass: 0, lit: 0.4 }); F(m, 'y', y1, 20, 28, 9.2, 10.2, trim, 0.3);
  for (const f of 'xl') { const pl = f === 'x' ? x1 : x0; ARCHWIN(m, f, pl, y0 + 2, 2.4, 4, 7, { fr: P.creme, lit: 0.7, glow: P.warm }); ARCHWIN(m, f, pl, y1 - 6, 2.4, 4, 7, { fr: P.creme, inner: inKessel, lit: 0.7, glow: lin('#ff9a40') }); WIN(m, f, pl, (y0 + y1) / 2 - 1.5, 11.5, 3, 3.4, { fr: P.creme, lit: 0.5 }); }
  for (const wx of [x0 + 3, x0 + 11, x1 - 15]) WIN(m, 'b', y0, wx, 2.4, 4, 5.6, { fr: P.creme, lit: 0.55, mx: 2 });
  DOOR(m, 'b', y0, x1 - 8, 4, 8.6, { col: trim, fr: P.creme });
  if (K.F73.SCHILD) { const cx = 21, b = 1.75; for (const q of [cx - 9, cx + 8.5]) B(m, q, b - 0.25, 0, q + 0.5, b + 0.25, 2, HOLZD, 0); K.F73.SCHILD(m, cx, b, b + 0.25, 2, ['OLD', 'FOGGER'], { bg: trim, fg: lv >= 4 ? lin('#ffd870') : KRONE, rim: KRONE, glow: lv >= 4 ? 0.8 : 0 }); F(m, 'y', b + 0.8, cx - 12.5, cx + 12.5, 2, 14.5, (o, u, vv) => { o.c = mulc(HOLZD, vv % 2 < 0.5 ? 0.75 : 1); }, 2); }   /* 73-FEIN: hinten verdecken Tanks und Kamin die Wand, daher Tafel am Zaun */
  // Schornstein hinten mit Rauch; Leergut-Kisten hinten rechts
  stack(m, 22, y0 - 2.6, 1.8, lv >= 3 ? 34 : 28, 707);
  for (let k = 0; k < 1 + lv; k++) cstack(m, 40 - (k % 3) * 3, 9.6 - Math.floor(k / 3) * 2.4, 2 + (k % 2), 30 + k);
  // Fassrampe vor dem Tor
  B(m, 13, y1, 0, 35, y1 + 4, 1.4, mulc(P.steinD, 0.95), (o, u, vv) => { o.c = mulc(HOLZ, (Math.floor(u / 1.2) % 2 ? 0.9 : 1.02)); });
  for (let k = 0; k < (lv >= 2 ? 4 : 3); k++) keg(m, 14.5 + k * 2.6 + (k >= 2 ? 11 : 0), y1 + 2, 1.4, 1.15, 2.8); keg(m, 15.8, y1 + 2, 4.2, 1.1, 2.6);
  m.sign = { X: (x0 + x1) / 2, Y: y1, Z: band[0] + 3, c: lv >= 4 ? 'gold' : 'white' };
  LAMP(m, 11, y1 + 6, 8, P.warm, 0.7); TUB(m, 37, y1 + 1.6, 3); TUB(m, 11, y1 + 1.4, 5);
  if (lv >= 2) {   // Gärtanks hinten rechts (über das Dach sichtbar), Hopfengerüst hinten links, Rohre
    for (const [tx, ty, th] of [[33, 6.5, 19], [40, 6.5, 17], [26.5, 6.5, 16]].slice(0, lv >= 3 ? 3 : 2)) tank(m, tx, ty, 2.7, 2, th, 708);
    TUBE(m, [33, 9.2, 11], [33, y0, 11], 0.45, STAHL, 0.8); TUBE(m, [40, 9.2, 9], [40, y0, 9], 0.45, STAHL, 0.8);
    hops(m, lv >= 3 ? 12.5 : 3, 19.5, 4, 9, 709); }
  if (lv >= 3) {   // Malzturm hinten links (über das Dach sichtbar, eigenes Dach, grüne Lüftungshaube), Bierwagen im Hof
    const tx0 = 2.5, tx1 = 11.5, ty0 = 2.5, ty1 = 12.5, th = 29;
    B(m, tx0, ty0, 0, tx1, ty1, th, wall, 0); GABLE(m, tx0, ty0, tx1, ty1, th, 4.4, 0.8, (o, u, vv, X, Y) => K.slate(o, u, vv, X, Y, 710, roofC, roof2, roof3, -1), (o, u, vv) => wall(o, u, vv, 1, 99, 'x'), P.creme);
    for (const f of 'yblx') { const ya = f === 'y' || f === 'b', pl = f === 'y' ? ty1 : f === 'b' ? ty0 : f === 'x' ? tx1 : tx0, a0 = ya ? tx0 : ty0, a1 = ya ? tx1 : ty1;
      WIN(m, f, pl, (a0 + a1) / 2 - 1.6, 19.5, 3.2, 3.6, { fr: P.creme, lit: 0.7, mx: 1.6 }); WIN(m, f, pl, (a0 + a1) / 2 - 1.6, 8, 3.2, 3.6, { fr: P.creme, lit: 0.5 });
      if (f !== 'x') TCt(m, f, pl, a0, a1, th - 5.75, 'MALT', P.creme, 0, 1.4); else if (lv >= 4) TCt(m, f, pl, a0, a1, th - 5.75, '1885', KRONE, 0, 1.4); }
    DOOR(m, 'l', tx0, ty0 + 2.5, 4, 7.4, { col: trim, fr: P.creme, glass: 1 });
    const cx = (tx0 + tx1) / 2, cy = (ty0 + ty1) / 2; CYL(m, cx, cy, 1.1, th + 3.6, th + 6.4, (o, u, vv) => { o.c = mulc(lin('#5ea890'), vv % 0.8 < 0.3 ? 0.8 : 1); o.sp = 0.5; }, 0); m.cone(cx, cy, 1.7, 0.2, th + 6.4, 1.6, o => { o.c = lin('#5ea890'); o.sp = 0.5; });
    boxvan(m, 34.5, 37.5, pick(v, [lin('#2a4a3a'), lin('#5a2a22'), lin('#2a3a5a'), lin('#3a3a3a')]), KRONE, 'LAGER', 0); }
  if (lv >= 4) {   // Biergarten vorne links: Bänke, Schirme, Lichterketten, Kastanie, Fahne
    beerset(m, 3, 35, HOLZ); beerset(m, 14, 35, HOLZ); beerset(m, 8.5, 41, HOLZ); PARASOL(m, 6.5, 37, KRONE, P.weiss, 9); PARASOL(m, 17.5, 37, trim, P.weiss, 9);
    TREE(m, 27, 41.5, 1.1, 711); CHAIN(m, [2, 33.6, 8.5], [25, 33.6, 9], 1.4, 0, [P.nGelb, P.warm, P.nGelb]); CHAIN(m, [2, 45.6, 8], [25, 45.6, 8.5], 1.4, 1, [P.warm, P.nGelb]); for (const [px, py] of [[2, 33.6], [25, 33.6], [2, 45.6], [25, 45.6]]) post(m, px, py, 9, HOLZD, 0.35);
    FENCE(m, 25, 34, 25, 45.6, 2.4, HOLZ); FLAG(m, 46, 31, 0, 14, trim, KRONE);
    for (const [fx, fy] of [[9, 31.5], [38, 31.5]]) { CYL(m, fx, fy, 0.5, 0, 1.2, P.anthr); m.light(fx, fy + 1, 3, 40, P.warm, 0.6, 'lamp'); } }
  m.light(24, y1 + 5, 8, 50, P.warm, 0.8, 'lamp'); m.door = [24 / 16, (y1 + 1.5) / 16];
});

// =====================================================================================================
// ---------- Gärtnerei „DEWLEAF MARKET GARDEN“ (3×2): Glashaus + Beete → längeres Glashaus, Frühbeete, Blumenreihen → Folientunnel, Verkaufstisch, Vogelscheuche → Hofladen-Hütte, Pritschenwagen, Sonnenblumen ----------
// =====================================================================================================
// Beet-Reihe entlang X: typ 0 Salat, 1 Möhren, 2 Tomaten an Stäben, 3 Kohl, 4 Blumen, 5 Sonnenblumen
function vegRow(m, x0, x1, y, typ, sd) { TOP(m, x0, y - 0.9, x1, y + 0.9, 0.45, (o, u, vv, X, Y) => { o.c = mulc(mixc(P.erde, P.erde2, H2(X, Y, sd)), 0.85 + H2(X, Y, sd + 1) * 0.25); }, 1);
  for (let x = x0 + 0.8; x < x1 - 0.5; x += typ === 2 ? 2.4 : typ === 5 ? 2.6 : 1.4) { const n = hash(Math.round(x * 5), typ, sd);
    if (typ === 0) m.ell(x, y, 0.9, 0.75, 0.7, 0.55, (o, t, pp, X, Y, Z) => { const q = H2(X * 2, Z * 2, sd); o.c = mulc(SALAT, 0.75 + q * 0.45); o.noH = true; });
    else if (typ === 1) { for (const dx of [-0.3, 0.3]) TUBE(m, [x + dx, y, 0.5], [x + dx * 1.6, y + (n - 0.5) * 0.4, 1.7 + n * 0.5], 0.22, mulc(P.laub2, 0.9 + n * 0.3)); if (n > 0.6) m.ell(x, y + 0.2, 0.5, 0.3, 0.3, 0.25, o => { o.c = MOEHRE; o.noH = true; }); }
    else if (typ === 2) { TUBE(m, [x, y, 0], [x, y, 4.2], 0.15, HOLZ); m.ell(x, y, 2.4, 0.9, 0.8, 1.6, (o, t, pp, X, Y, Z) => { const q = KORN(X * 3, Z * 3, sd + 2); o.c = q > 0.84 ? TOM : mulc(P.laub, 0.75 + q * 0.4); o.noH = true; }); }
    else if (typ === 3) m.ell(x, y, 0.9, 0.7, 0.7, 0.65, (o, t, pp) => { o.c = mulc(KOHL, pp < 0.9 ? 1.15 : 0.85); o.noH = true; });
    else if (typ === 4) { const c = pick(Math.floor(n * 40), BLOOM); TUBE(m, [x, y, 0.5], [x, y, 1.6], 0.15, P.laub); m.ell(x, y, 1.9, 0.6, 0.6, 0.45, (o, t, pp) => { o.c = pp < 1.2 ? c : P.laub; o.noH = true; }); }
    else { TUBE(m, [x, y, 0], [x, y, 6 + n * 1.4], 0.22, P.laub); m.ell(x + 0.4, y + 0.3, 6.4 + n * 1.4, 0.4, 1.3, 1.3, (o, t, pp, X, Y, Z) => { const d = Math.hypot(Y - y - 0.3, Z - 6.4 - n * 1.4); o.c = d < 0.55 ? lin('#5a3a1a') : P.gelb; o.noH = true; }); m.ell(x - 0.4, y, 3.6, 0.8, 0.5, 0.3, o => { o.c = P.laub2; o.noH = true; }); } } }
// Glashaus: Glaswände (beschlagen, innen grün), Glas-Satteldach; open = Lüftungsklappen oben
const mGlas = (sd, mist) => (o, u, vv) => { const e = (u % 2.4) < 0.45 || (vv % 3) < 0.45; if (e) { o.c = lin('#dfe6dc'); o.sp = 0.3; return; } const plant = vv < 3.2 + 1.4 * hash(Math.floor(u * 1.2), 1, sd);
  let c = plant ? mulc(pick(Math.floor(u * 1.7), [P.laub, P.laub2, P.laubH, P.laub]), 0.9) : mixc(lin('#7eaaa2'), lin('#b8d8d0'), vv / 8); if (plant && KORN(u * 2, vv * 2, sd + 3) > 0.9) c = pick(Math.floor(u), [TOM, P.gelb, P.rosa]); o.c = mixc(c, lin('#d8ece4'), mist); o.sp = 0.85; o.sh = 50; o.e = E(P.warm, 0.1); };
function glasshouse(m, x0, y0, x1, y1, wh, rise, sd) { const g = mGlas(sd, 0.18); B(m, x0, y0, 0, x1, y1, wh, (o, u, vv, w, h) => { if (vv < 1) { o.c = mulc(P.steinD, 0.95); return; } g(o, u, vv); }, 0);
  GABLE(m, x0, y0, x1, y1, wh, rise, 0.3, (o, u, vv) => { const e = (u % 2.2) < 0.4 || (vv % 2.4) < 0.4; o.c = e ? lin('#d4dcd2') : mixc(lin('#3a6662'), lin('#8ab8b0'), 0.1 + 0.25 * hash(Math.floor(u), Math.floor(vv), sd)); o.sp = 0.45; o.sh = 40; if (!e) o.e = E(P.warm, 0.05); }, (o, u, vv) => g(o, u, vv), lin('#dfe6dc')); }
// Schubkarre (grün) mit Erde/Gemüse
function barrow2(m, x, y, fill) { B(m, x, y, 1.3, x + 3.6, y + 2.4, 2.6, P.zGruen, (o, u, vv) => { const e = u < 0.4 || vv < 0.4 || u > 3.2 || vv > 2; o.c = e ? P.zGruen2 : fill; }); CYL(m, x + 4.2, y + 1.2, 0.8, 0.8, 0.8, P.anthr, 0);
  B(m, x + 3.9, y + 0.9, 0, x + 4.5, y + 1.5, 1.6, TYRE, TYRE); TUBE(m, [x, y + 0.3, 2.2], [x - 2.2, y + 0.3, 2.9], 0.2, HOLZ); TUBE(m, [x, y + 2.1, 2.2], [x - 2.2, y + 2.1, 2.9], 0.2, HOLZ); for (const yy of [y + 0.3, y + 2.1]) TUBE(m, [x + 0.6, yy, 0], [x + 0.6, yy, 1.3], 0.18, P.anthr); }
// Vogelscheuche
function scarecrow(m, x, y) { TUBE(m, [x, y, 0], [x, y, 7.4], 0.25, HOLZD); TUBE(m, [x - 2.6, y, 5.6], [x + 2.6, y, 5.6], 0.22, HOLZD); B(m, x - 1.2, y - 0.6, 3.2, x + 1.2, y + 0.6, 6, (o, u, vv) => { o.c = (Math.floor(u * 1.5) + Math.floor(vv * 1.5)) % 2 ? P.rot : lin('#8a2a20'); }, P.rot);
  m.ell(x, y, 6.9, 0.8, 0.8, 0.8, o => { o.c = P.stroh; }); CYL(m, x, y, 1.4, 7.4, 7.6, P.stroh, P.stroh); CYL(m, x, y, 0.8, 7.6, 8.6, P.stroh, lin('#b89a50')); for (const s of [-1, 1]) m.ell(x + s * 2.7, y, 5.6, 0.4, 0.4, 0.4, o => { o.c = P.stroh; }); }
reg('gaertnerei', 3, 2, [50, 54, 60, 66], (m, v, lv) => {
  const acc = pick(v, [lin('#3a7a4a'), lin('#2c6c8a'), lin('#8a4a2a'), lin('#6a5a2a')]), sc = pick(v, [lin('#c8a878'), lin('#a8b890'), lin('#d0b090'), lin('#b8b0a0')]);
  const gx0 = 3, gx1 = lv >= 2 ? 22 : 16, gy0 = 3, gy1 = 13.5, gwh = 7, grise = 4.2;
  // Boden: Gras, Kieswege zwischen den Beeten, vorne Rasenrand
  G(m, 0.5, 0.5, 47.5, 31.5, (o, u, vv, X, Y) => { if ((X > 23 && X < 25.4) || (Y > 14.5 && Y < 17.5 && X < 23.5) || (Y > 27.6 && Y < 29.6)) { gKies(721)(o, u, vv, X, Y); return; } gLawn(722)(o, u, vv, X, Y); });
  glasshouse(m, gx0, gy0, gx1, gy1, gwh, grise, 723);
  DOOR(m, 'y', gy1, gx0 + 2, 3, 6.4, { col: P.weiss, fr: P.weiss, glass: 2, lit: 0.3 }); DOOR(m, 'b', gy0, gx1 - 5, 3, 6.4, { col: P.weiss, fr: P.weiss, glass: 2, lit: 0.3 });
  m.light((gx0 + gx1) / 2, gy1 + 2, 5, 36, P.warm, 0.5, 'win');
  // Beete rechts (Reihen entlang X), Stufe 3: Folientunnel hinten rechts
  const rows = lv >= 3 ? [[17, 0], [19.6, 4], [22.2, 1], [24.8, 2]] : [[4, 0], [6.6, 1], [9.2, 3], [11.8, 2], [14.4, 4], [17, 0], [19.6, 1], [22.2, 4], [24.8, 3]];
  for (const [y, typ] of rows.slice(0, lv === 1 ? 6 : 99)) vegRow(m, 26, 46.5, y, typ, 724 + y);
  if (lv === 1) for (const [y, typ] of [[19.6, 3], [22.2, 0], [24.8, 1]]) vegRow(m, 26, 40, y, typ, 730 + y);
  // Kompost und Regentonne hinten, Gießkanne
  B(m, 17.5, 0.8, 0, 22, 3.8, 2.4, (o, u, vv, w, h, f) => { o.c = mulc(HOLZ, (vv % 0.8) < 0.3 ? 0.6 : 0.9); if ((f === 'y' || f === 'b') && (u % 1.5) < 0.3) o.c = HOLZD; }, (o, u, vv, X, Y) => { o.c = mulc(mixc(P.erde, P.laub, H2(X, Y, 725) * 0.5), 0.8 + H2(X, Y, 726) * 0.3); });
  CYL(m, 1.6, 5, 1.1, 0, 3.2, (o, u, vv) => { o.c = mulc(lin('#3a5a8a'), (vv % 1.2) < 0.3 ? 0.7 : 1); o.sp = 0.4; }, o => { o.c = lin('#2a4a6a'); o.sp = 0.9; }); TUBE(m, [1.6, 5, 3.2], [1.6, 5, 7.2], 0.2, P.blech);
  CYL(m, 21, 15.8, 0.6, 0, 1.4, lin('#2a7a4a'), lin('#2a7a4a')); TUBE(m, [21.4, 15.8, 1.1], [22.6, 15.8, 1.8], 0.15, lin('#2a7a4a'));
  barrow2(m, 6, 15.4, mulc(P.erde, 1.1));
  // Schild am vorderen Rand: DEWLEAF groß, MARKET GARDEN klein (vorne + hinten lesbar)
  { const bx0 = 3.5, bx1 = 32.5, by = 30.4, zb = 1.6, hh = 11.5, bg = lv >= 2 ? lin('#264a30') : HOLZD; post(m, bx0 + 2, by, zb + 0.5, HOLZD); post(m, bx1 - 2, by, zb + 0.5, HOLZD);
    B(m, bx0, by - 0.5, zb, bx1, by + 0.5, zb + hh, (o, u, vv, w, h, f) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e || f === 'x' || f === 'l' ? (lv >= 2 ? lin('#c8b888') : HOLZ) : bg; o.sp = 0.15; }, lv >= 2 ? lin('#c8b888') : HOLZ);
    for (const f of 'yb') { const pl = f === 'y' ? by + 0.5 : by - 0.5; TC(m, f, pl, bx0, bx1, zb + 5.5, 'DEWLEAF', lv >= 2 ? lin('#c8f0a0') : P.creme, { bias: 1.4, glow: lv >= 4 ? 0.8 : 0 }); MINIZ(m, f, pl, bx0, bx1, zb + 0.75, 'MARKET GARDEN', lv >= 2 ? P.creme : lin('#f0e0a0')); }
    m.sign = { X: (bx0 + bx1) / 2, Y: by, Z: zb + hh - 3, c: 'white' }; }
  if (lv >= 2) {   // Frühbeete vor dem Glashaus, Schlauchtrommel, Blumen-Eimer
    for (const fx of [9.5, 15]) B(m, fx, 15, 0, fx + 4.8, 17.6, 1.6, (o, u, vv) => { o.c = mulc(HOLZ, 0.85); }, (o, u, vv) => { const e = u < 0.4 || u > 4.4 || vv < 0.4 || vv > 2.2; o.c = e ? P.weiss : mixc(SALAT, lin('#c8e8e0'), 0.45); o.sp = 0.9; o.sh = 50; });
    CYL(m, 24.2, 1.8, 1, 0.6, 1.4, lin('#2a7a4a'), lin('#2a7a4a')); B(m, 23.2, 1.2, 0, 25.2, 2.4, 1.6, P.anthr, 0); }
  if (lv >= 3) {   // Folientunnel hinten rechts, Verkaufstisch unter Markise, Vogelscheuche
    const tx0 = 26, tx1 = 46.5, ty0 = 2, ty1 = 13.5;
    BARREL(m, tx0, tx1, ty0, ty1, 0, 6.6, (o, u, vv) => { const rib = (u % 3) < 0.45, side = 1 - Math.sin(vv * Math.PI); o.c = rib ? lin('#e8ece4') : mixc(lin('#d4e2d6'), P.laub, 0.12 + side * 0.45 * (0.6 + 0.4 * hash(Math.floor(u * 0.8), Math.floor(vv * 6), 727))); o.sp = 0.5; o.sh = 30; o.e = E(P.warm, 0.08); }, null);
    for (const f of 'xl') F(m, f, f === 'x' ? tx1 : tx0, ty0, ty1, 0, 6.6, (o, u, vv, w) => { const r = w / 2, d = Math.hypot((u - r) / r, vv / 6.6); if (d > 1) { o.skip = true; return; } o.c = Math.abs(u - r) < 1.6 && vv < 5 ? mulc(P.laub, 0.7) : mixc(lin('#e8f0e8'), P.weiss, 0.2); o.sp = 0.6; if (Math.abs(u - r) < 1.6 && vv < 5) { o.c = DARK; o.e = E(P.warm, 0.25); } }, 0.2);
    scarecrow(m, 40, 23.5);
    B(m, 27, 26.4, 0, 35, 28.2, 2.8, (o, u, vv) => { o.c = mulc(HOLZ, (vv % 0.9) < 0.3 ? 0.7 : 1); }, HOLZ);
    for (let k = 0; k < 3; k++) crate(m, 27.4 + k * 2.6, 26.6, 2.8, 2.3, 1.4, 1, HOLZ, pick(k, [TOM, SALAT, MOEHRE]));
    for (let k = 0; k < 3; k++) { const bx = 36.4 + k * 1.6; CYL(m, bx, 27.3, 0.7, 0, 1.6, P.blech, P.laub); m.ell(bx, 27.3, 2.4, 0.9, 0.9, 0.9, (o, t, pp) => { o.c = pp < 1.2 ? pick(k + v, BLOOM) : P.laub; o.noH = true; }); }
    AWN(m, 'y', 26, 26.5, 35.5, 6, 2.8, 1.2, acc, P.weiss, 1.5); for (const px of [27, 35]) TUBE(m, [px, 28.6, 0], [px, 28.6, 4.8], 0.25, P.weiss); }
  if (lv >= 4) {   // Hofladen-Hütte vorne links, Pritschenwagen, Sonnenblumen, Lichterkette
    const hx0 = 3, hx1 = 15, hy0 = 18.2, hy1 = 26.4, hh = 7.4;
    B(m, hx0, hy0, 0, hx1, hy1, hh, (o, u, vv) => { mVSid(sc, 728, 1.5)(o, u, vv); if (vv < 0.8) o.c = mulc(P.steinD, 0.9); }, 0);
    GABLE(m, hx0, hy0, hx1, hy1, hh, 3.6, 0.8, (o, u, vv, X, Y) => K.slate(o, u, vv, X, Y, 729, P.zGruen, P.zGruen2, P.zGruen3, -1), (o, u, vv) => mVSid(sc, 728, 1.5)(o, u, vv + 99), P.creme);
    WIN(m, 'y', hy1, hx0 + 1.2, 1.6, 6, 3.6, { fr: P.creme, mx: 2, inner: (o, u, vv) => { if (vv < 1.6) { o.c = pick(Math.floor(u * 1.4), [TOM, SALAT, MOEHRE, KOHL]); o.e = E(o.c, 0.4); } }, light: 0.4 });
    DOOR(m, 'y', hy1, hx1 - 3.8, 3, 6, { col: acc, fr: P.creme, glass: 1 }); for (const f of 'xl') WIN(m, f, f === 'x' ? hx1 : hx0, hy0 + 2.6, 2.4, 3, 3, { fr: P.creme, lit: 0.6 }); WIN(m, 'b', hy0, hx0 + 4, 2.4, 3.4, 3, { fr: P.creme, lit: 0.5 });
    AWN(m, 'y', hy1, hx0 + 0.5, hx1 - 4.4, 6.2, 2, 1, acc, P.weiss, 1.5); for (const f of 'yb') TCt(m, f, f === 'y' ? hy1 : hy0, hx0, hx1, 6.4, 'FRESH', lin('#f0f0d0'), 0, 1.4);
    vegRow(m, 16.5, 23, 19.6, 5, 731); vegRow(m, 16.5, 23, 24.8, 5, 732);
    { const px = 37.5, py = 27.8; B(m, px, py, 1.2, px + 6.6, py + 3.4, 2.8, (o, u, vv, w, h, f) => { o.c = acc; o.sp = 0.4; }, (o, u, vv) => { const e = u < 0.4 || vv < 0.4 || u > 6.2 || vv > 3; o.c = e ? acc : pick(Math.floor(u * 0.8) + Math.floor(vv), [TOM, SALAT, KOHL, MOEHRE]); });
      B(m, px + 6.6, py, 1.2, px + 9.4, py + 3.4, 4.8, (o, u, vv, w, h, f) => { o.c = acc; o.sp = 0.4; if (vv > 2.2 && vv < 3.3 && (f === 'x' || u > 0.3)) { o.c = mixc(GLU, GLO, 0.5); o.sp = 0.9; } }, mulc(acc, 1.08));
      for (const wx of [px + 1.6, px + 7.8]) for (const wy of [py - 0.1, py + 2.9]) B(m, wx - 0.9, wy, 0, wx + 0.9, wy + 0.6, 1.8, TYRE, TYRE); }
    CHAIN(m, [hx1, hy1 + 0.4, hh], [26, 26, 5.8], 1, 0, [P.nGelb, P.warm, P.nPink]); }
  m.door = [(gx0 + 3.5) / 16, (gy1 + 1) / 16];
});

// =====================================================================================================
// ---------- Fischteich + Räucherei „MISTWATER TROUT“ (3×2): Teich mit Steg + Räucherhaus → Ruderboot, Seerosen, 2. Netzgestell → Räucherladen mit Fenster → überdachter Steg, Holzfisch, Kater, Lichter ----------
// =====================================================================================================
const WASSER = lin('#3c6f80'), WASSERD = lin('#24485a'), WASSERH = lin('#8cc0cc'), SCHILF = lin('#6a8a3a'), KOLBEN = lin('#5a3a1e');
// Wasserfläche (flach, kein Schatten); inside(X, Y) → true im Teich
function pond(m, x0, y0, x1, y1, inside, sd) { TOP(m, x0, y0, x1, y1, 0.35, (o, u, vv, X, Y) => { if (!inside(X, Y)) { o.skip = true; return; } const w = Math.sin(X * 0.9 + Y * 0.35 + sd) + Math.sin(Y * 1.3 - X * 0.2); let c = mixc(WASSERD, WASSER, 0.5 + 0.25 * w);
  if (H2(X, Y, sd) > 0.93) c = mixc(c, WASSERH, 0.55); if (!inside(X - 1, Y) || !inside(X, Y - 1) || !inside(X + 1, Y) || !inside(X, Y + 1)) c = mixc(c, lin('#7a8a6a'), 0.35); o.c = c; o.sp = 0.95; o.sh = 70; }, 1); }
// Netz an zwei Pfosten (Fläche quer zur Y-Achse, von vorne und hinten sichtbar) mit Schwimmern
function net(m, x0, x1, y, h, col, sd) { for (const x of [x0, x1]) post(m, x, y, h + 0.6, HOLZD, 0.3); TUBE(m, [x0, y, h + 0.3], [x1, y, h + 0.3], 0.12, P.anthr);
  for (const f of 'yb') F(m, f, f === 'y' ? y + 0.12 : y - 0.12, x0 + 0.4, x1 - 0.4, 1.2, h, (o, u, vv, w, hh) => { const sag = Math.sin(u / w * Math.PI) * 0.8; if (vv > hh - sag) { o.skip = true; return; } const g = m.K > 1 ? 0.5 : 1, mesh = ((u + vv) % (2 * g) < g * 0.6) || ((u - vv + 100) % (2 * g) < g * 0.6); if (!mesh) { o.skip = true; return; } o.c = mulc(col, 0.85 + H2(u, vv, sd) * 0.2); o.noH = true; }, 0.2);
  for (let x = x0 + 1.2; x < x1 - 0.6; x += 1.6) m.ell(x, y, h - 0.3 - Math.sin((x - x0) / (x1 - x0) * Math.PI) * 0.8, 0.35, 0.35, 0.35, o => { o.c = (Math.round(x * 2) % 2) ? P.rot : P.weiss; o.noH = true; }); }
// Ruderboot (Länge entlang Y)
function rowboat(m, x, y, col) { B(m, x, y + 0.8, 0.2, x + 2.6, y + 5.2, 1.3, (o, u, vv, w, h, f) => { o.c = mulc(col, vv > 0.7 ? 1.08 : 0.85); if (vv > 0.8) o.c = P.weiss; o.sp = 0.3; }, (o, u, vv) => { const e = u < 0.4 || u > 2.2 || vv < 0.4 || vv > 4; o.c = e ? P.weiss : (Math.abs(vv - 1.2) < 0.3 || Math.abs(vv - 3) < 0.3) ? HOLZ : mulc(HOLZD, 1.1); });
  for (const [yy, s] of [[y, 1], [y + 5.2, -1]]) B(m, x + 0.5, yy + (s > 0 ? 0 : -0.8), 0.4, x + 2.1, yy + (s > 0 ? 0.8 : 0), 1.2, mulc(col, 0.9), mulc(col, 1.05)); TUBE(m, [x + 1.3, y + 2.4, 1.3], [x + 4.2, y + 1.4, 0.5], 0.15, HOLZ); }
function fishBox(m, x, y, z, fish) { crate(m, x, y, z, 2.8, 1.8, 1.1, lin('#8aa0a8'), fish ? (o, u, vv, X, Y) => { o.c = (Math.floor(u * 1.6) % 2) ? lin('#a8b8c0') : lin('#6a7a84'); o.sp = 0.8; o.sh = 40; } : null); }
function kater(m, x, y, z) { m.ell(x, y, z + 0.7, 1.1, 0.6, 0.6, o => { o.c = lin('#d88a3a'); }); m.ell(x + 0.9, y, z + 1.3, 0.5, 0.5, 0.5, o => { o.c = lin('#e09a4a'); }); for (const dy of [-0.25, 0.25]) m.cone(x + 1, y + dy, 0.18, 0.02, z + 1.6, 0.4, o => { o.c = lin('#c07a2a'); }); TUBE(m, [x - 1, y, z + 0.6], [x - 1.6, y + 0.6, z + 1.4], 0.15, lin('#c07a2a')); }
reg('fischteich', 3, 2, [54, 58, 62, 70], (m, v, lv) => {
  const wc = pick(v, [lin('#5a4632'), lin('#4a5a5e'), lin('#6a4a3a'), lin('#55604a')]), roofC = pick(v, [P.zGrau, P.zBraun, P.zGruen, P.zRot]), roof2 = pick(v, [P.zGrau2, P.zBraun2, P.zGruen2, P.zRot2]), roof3 = pick(v, [P.zGrau3, P.zBraun3, P.zGruen3, P.zRot3]), ac = pick(v, [lin('#2c6c8a'), lin('#8a3a2a'), lin('#c8a030'), lin('#3a7a5a')]);
  const inP = (X, Y) => { const a = (X - 14) / 12, b = (Y - 15) / 11.6, r = 1 + 0.07 * Math.sin(Math.atan2(b, a) * 3 + 1); return a * a + b * b < r * r; };
  G(m, 0.5, 0.5, 47.5, 31.5, (o, u, vv, X, Y) => { const a = (X - 14) / 13.4, b = (Y - 15) / 13; if (a * a + b * b < 1.05 && !inP(X, Y)) { o.c = mulc(lin('#a89a78'), 0.85 + H2(X, Y, 741) * 0.3); return; } if (X > 28 && Y > 2 && Y < 26) { gKies(742)(o, u, vv, X, Y); return; } gLawn(743)(o, u, vv, X, Y); });
  pond(m, 1, 2, 27, 28, inP, 744);
  // Schilf am Ufer, Seerosen (ab Stufe 2)
  for (let k = 0; k < 26; k++) { const an = k / 26 * 6.283 + 0.2, x = 14 + Math.cos(an) * 12.6, y = 15 + Math.sin(an) * 12.2; if (hash(k, 3, 745) < 0.45 || (y > 22 && Math.abs(x - 14) < 4)) continue; for (let j = 0; j < 3; j++) { const dx = (hash(k, j, 746) - 0.5) * 1.4, h = 2.2 + hash(k, j, 747) * 1.6; TUBE(m, [x + dx, y, 0.3], [x + dx * 1.3, y + 0.2, h], 0.12, SCHILF); if (j === 0) m.ell(x + dx * 1.3, y + 0.2, h - 0.5, 0.2, 0.2, 0.5, o => { o.c = KOLBEN; o.noH = true; }); } }
  if (lv >= 2) for (let k = 0; k < 7; k++) { const x = 6 + hash(k, 1, 748) * 16, y = 6 + hash(k, 2, 748) * 14; if (!inP(x, y) || (x > 11 && x < 17)) continue; TOP(m, x - 0.9, y - 0.9, x + 0.9, y + 0.9, 0.45, (o, u, vv) => { const d = Math.hypot(u - 0.9, vv - 0.9); if (d > 0.9 || (u > 0.9 && Math.abs(vv - 0.9) < 0.2)) { o.skip = true; return; } o.c = mulc(lin('#4a8a3a'), 0.9 + d * 0.2); }, 1); if (k % 3 === 0) m.ell(x, y, 0.8, 0.35, 0.35, 0.3, o => { o.c = P.rosa; o.noH = true; }); }
  // Steg: vom vorderen Ufer in den Teich, Pfosten, Stufe 4 mit Dach
  const jy0 = lv >= 2 ? 13 : 18, jx0 = 12, jx1 = 15.6; B(m, jx0, jy0, 0.9, jx1, 31, 1.4, mulc(HOLZ, 0.8), (o, u, vv) => { o.c = mulc(HOLZ, (vv % 1.2) < 0.25 ? 0.7 : 0.95 + H2(u, vv, 749) * 0.12); });
  for (let y = jy0 + 0.5; y < 30; y += 4) for (const x of [jx0 + 0.3, jx1 - 0.3]) post(m, x, y, 1.6, HOLZD, 0.25);
  if (lv >= 2) rowboat(m, 16.5, jy0 + 1, pick(v, [lin('#2c6c8a'), P.rot, lin('#3a7a5a'), lin('#d8b040')]));
  // Räucherhaus: dunkle Bretter, Satteldach, gemauerter Räucherkamin mit Rauch, Tür + Luke vorne, Fenster seitlich
  const hx0 = lv >= 3 ? 29.5 : 31.5, hx1 = 45.5, hy0 = 4, hy1 = 14, wh = 7.4;
  const wall = (o, u, vv) => { mVSid(wc, 750, 1.5)(o, u, vv); if (vv < 0.8) o.c = mulc(P.steinD, 0.9); };
  B(m, hx0, hy0, 0, hx1, hy1, wh, wall, 0); GABLE(m, hx0, hy0, hx1, hy1, wh, 3.8, 0.8, (o, u, vv, X, Y) => K.slate(o, u, vv, X, Y, 751 + v, roofC, roof2, roof3, -1), (o, u, vv) => wall(o, u, vv + 99), P.creme);
  DOOR(m, 'y', hy1, hx1 - 6, 3.2, 6.2, { col: mulc(wc, 0.7), fr: P.creme, lit: 0.5, mat: ac });
  F(m, 'y', hy1, hx1 - 11, hx1 - 8, 3, 5.6, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e ? P.creme : DARK; if (!e) o.e = E(C.fire, 0.6 + 0.4 * H2(u, vv, 752)); }, 0.3);   // Glut-Luke
  for (const f of 'xl') WIN(m, f, f === 'x' ? hx1 : hx0, hy0 + 3, 2.8, 3, 2.8, { fr: P.creme, lit: 0.6 }); WIN(m, 'b', hy0, hx0 + 3, 2.8, 3, 2.8, { fr: P.creme, lit: 0.4 }); DOOR(m, 'b', hy0, hx1 - 5, 3, 6, { col: mulc(wc, 0.7), fr: P.creme });
  const kx = hx1 - 4, ky = hy0 + 3.4; B(m, kx - 1.2, ky - 1.2, wh, kx + 1.2, ky + 1.2, wh + 7.4, (o, u, vv) => { mKlink(P.klinker, P.klinker2, 753)(o, u, vv); if (vv > 6.6) o.c = P.anthr; }, DARK); m.smoke.push([kx, ky, wh + 8.4]);
  if (lv >= 3) { B(m, hx0 + 2.8, hy0 + 2.2, wh, hx0 + 4.6, hy0 + 4, wh + 5.4, (o, u, vv) => { mKlink(P.klinker, P.klinker2, 754)(o, u, vv); if (vv > 4.8) o.c = P.anthr; }, DARK); m.smoke.push([hx0 + 3.7, hy0 + 3.1, wh + 6.2]); }
  // Fischkisten und Kater hinten, Holz für das Räucherfeuer
  fishBox(m, hx0 + 0.5, 1, 0, true); fishBox(m, hx0 + 0.5, 1, 1.1, false); fishBox(m, hx0 + 3.6, 1.2, 0, true); if (lv >= 4) kater(m, hx0 + 1.8, 1.8, 2.2);
  for (let k = 0; k < 4; k++) TUBE(m, [hx1 + 0.8, hy0 + 1 + k * 0.9, 0.5 + (k % 2) * 0.8], [hx1 + 0.8, hy0 + 1 + k * 0.9 + 0.01, 0.5 + (k % 2) * 0.8], 0.45, HOLZ);
  B(m, hx1 + 0.2, hy0 + 0.6, 0, hx1 + 1.6, hy0 + 5, 1.6, (o, u, vv) => { o.c = mulc(HOLZ, (u % 1) < 0.3 ? 0.65 : 0.95); }, (o, u, vv, X, Y) => { const d = ((Y * 2) % 1.8); o.c = d < 0.3 ? HOLZD : mulc(lin('#c8a070'), 0.9 + H2(X, Y, 755) * 0.2); });
  // Netzgestelle
  net(m, 30.5, 45, 20.5, 6, lin('#5a7a6a'), 756); if (lv >= 2) net(m, 30.5, 45, 24.8, 5.4, lin('#8a6a4a'), 757);
  fishBox(m, 33, 26.8, 0, true); fishBox(m, 36, 27, 0, lv >= 2);
  if (lv >= 3) {   // Räucherladen: Verkaufsfenster mit Fischen, Markise, Tafel
    F(m, 'y', hy1, hx0 + 0.8, hx0 + 6.6, 2.6, 6, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; if (e) { o.c = P.creme; return; } o.c = mixc(GLU, GLO, vv / h); o.sp = 0.9; o.e = E(P.warm, 0.6); if (vv < 1.6 && (u % 1.3) < 0.9) { o.c = lin('#c88a3a'); o.e = E(lin('#c88a3a'), 0.4); } if (vv > h - 1.4 && (u % 1.1) < 0.35) { o.c = lin('#b87a3a'); } }, 0.3);
    AWN(m, 'y', hy1, hx0 + 0.4, hx0 + 7, 7, 2, 1, ac, P.weiss, 1.4); for (const f of 'yb') TCt(m, f, f === 'y' ? hy1 : hy0, hx0, hx0 + 8, 1, f === 'y' ? 'SMOKED' : 'FISH', P.creme, 0, 1.4);
    for (let y = jy0 + 2; y < 30; y += 8) LAMP(m, jx0 - 0.6, y, 5, P.warm, 0.5); }
  if (lv >= 4) {   // Dach über dem Steg-Ende, Holzfisch auf dem First, Lichterkette, Bank auf dem Steg
    for (const [px, py] of [[jx0 - 0.4, jy0 + 0.5], [jx1 + 2.4, jy0 + 0.5], [jx0 - 0.4, jy0 + 6], [jx1 + 2.4, jy0 + 6]]) post(m, px, py, 6.4, HOLZ, 0.3);
    B(m, jx0 - 0.4, jy0 + 0.5, 0.9, jx1 + 2.4, jy0 + 6, 1.4, mulc(HOLZ, 0.8), mulc(HOLZ, 1.02)); GABLE(m, jx0 - 0.4, jy0 + 0.5, jx1 + 2.4, jy0 + 6, 6.4, 2.4, 0.6, (o, u, vv, X, Y) => K.slate(o, u, vv, X, Y, 758, roofC, roof2, roof3, -1), o => { o.c = HOLZ; }, P.creme);
    BENCH(m, jx0, jy0 + 8, 'y', HOLZ, 'l');
    const FISCH = { n: ['  ##   ', ' #####g', '###o##g', ' #####g', '  ##   '], h: ['    ####     ', '  ########  g', ' ######### gg', '####o#######g', '############g', ' ######### gg', '  ########  g', '    ####     '] }, FP = { '#': lin('#b8c4c8'), o: P.schwarz, g: lin('#8a9aa2') };
    for (const f of 'yb') BMP(m, f, (hy0 + hy1) / 2 + (f === 'y' ? 0.2 : -0.2), (hx0 + hx1) / 2 - 4, wh + 4.2, FISCH, FP, 0.4);
    CHAIN(m, [jx0, 30.6, 3.2], [hx0, hy1 + 0.4, wh - 0.4], 1, 0, [P.nGelb, P.warm, P.nCyan]); post(m, jx0, 30.6, 3.4, HOLZD, 0.25); }
  // Schild vorne rechts: TROUT groß, MISTWATER klein
  { const bx0 = 26.5, bx1 = 47.5, by = 30.6, zb = 1.2, hh = 8.2, bg = lv >= 2 ? lin('#1e3a4a') : HOLZD; post(m, bx0 + 2, by, zb + 0.5, HOLZD); post(m, bx1 - 2, by, zb + 0.5, HOLZD);
    B(m, bx0, by - 0.5, zb, bx1, by + 0.5, zb + hh, (o, u, vv, w, h, f) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e || f === 'x' || f === 'l' ? HOLZ : bg; o.sp = 0.15; }, HOLZ);
    for (const f of 'yb') { const pl = f === 'y' ? by + 0.5 : by - 0.5; TC(m, f, pl, bx0, bx1, zb + 2.6, 'TROUT', lv >= 2 ? lin('#9ad0e0') : P.creme, { bias: 1.4, glow: lv >= 4 ? 0.8 : 0 }); TCt(m, f, pl, bx0, bx1, zb + 0.6, 'MISTWATER', P.creme, 0, 1.4); }
    m.sign = { X: (bx0 + bx1) / 2, Y: by, Z: zb + hh - 3, c: 'cyan' }; }
  m.light(hx1 - 4.4, hy1 + 3, 5, 30, P.warm, 0.6, 'lamp'); m.door = [(hx1 - 4.4) / 16, (hy1 + 1) / 16];
});

// =====================================================================================================
// ---------- Strickerei „LOOM & LAMB“ (2×2): kleine Sheddach-Halle → Wollballen + Markise → breiter, 3 Sheds, Lieferwagen → Neon-Schaf, Strick-Baum, Lichter ----------
// =====================================================================================================
const GARN = [lin('#c8342c'), lin('#f0c82c'), lin('#2c6cc0'), lin('#e9a0b0'), lin('#5aa860'), lin('#f2efe6'), lin('#9a7ad0'), lin('#e07a2a')];
const inGarn = (o, u, vv) => { const r = vv % 2.4, k = u % 1.4; if (r < 0.4) { o.c = HOLZD; o.e = null; return; } if (k < 1.1 && r > 0.5 && r < 2.2 - (k > 0.55 ? (k - 0.55) * 1.2 : (0.55 - k) * 1.2) * 1.4) { o.c = pick(Math.floor(u / 1.4) * 3 + Math.floor(vv / 2.4), GARN); o.e = E(o.c, 0.45); o.sp = 0.2; } };
// Schaf als kleines Bild: 6×4 (normal) / 12×8 (HD)
const SCHAF = { n: [' wwww ', 'wwwwwk', 'wwwwww', ' k  k '], h: ['   wwwwww   ', ' wwwwwwwwww ', 'wwwwwwwwwwkk', 'wwwwwwwwwkek', 'wwwwwwwwwwkk', ' wwwwwwwwww ', '  k  k k  k ', '  k  k k  k '] }, SCHAFP = { w: lin('#f2efe6'), k: lin('#2a2a2e'), e: P.weiss };
function woolBale(m, x, y, z) { B(m, x, y, z, x + 2.6, y + 2, z + 1.8, (o, u, vv, w, h, f) => { o.c = mulc(lin('#e8e0cc'), 0.88 + H2(u, vv, 761) * 0.18); if (Math.abs(vv - 0.9) < 0.2 || Math.abs(u - w / 2) < 0.15) o.c = lin('#8a6a3a'); }, (o, u, vv) => { o.c = mulc(lin('#f0e8d4'), 0.9 + H2(u, vv, 762) * 0.15); }); }
reg('strickerei', 2, 2, [58, 58, 64, 66], (m, v, lv) => {
  const wc = pick(v, [lin('#e8dcc4'), lin('#d8c0a8'), lin('#c8d4d8'), lin('#e0d0e0')]), ac = pick(v, [lin('#8a3a5a'), lin('#2c5c8a'), lin('#3a7a5a'), lin('#c86a2a')]);
  const x0 = lv >= 3 ? 2.5 : 4.5, x1 = lv >= 3 ? 29.5 : 27.5, y0 = 5, y1 = 19, wh = 10, n = lv >= 3 ? 3 : 2, rise = 3.6;
  G(m, 0.5, 0.5, 31.5, 31.5, (o, u, vv, X, Y) => { if (Y > y1 && Y < y1 + 3.5 && X > x0 && X < x1) { gTile(lin('#c8b8a0'), lin('#b8a890'), 2, 763)(o, u, vv, X, Y); return; } gLawn(764)(o, u, vv, X, Y); });
  const wall = (o, u, vv, w, h) => { mKlink(lin('#b86a4a'), lin('#9a5238'), 765)(o, u, vv); if (vv > 3.2 && vv < 3.8) o.c = mulc(wc, 0.9); if (vv >= 3.8) { mPutz(wc, 766)(o, u, vv); } if (vv > h - 0.8) o.c = ac; };
  B(m, x0, y0, 0, x1, y1, wh, wall, 0);
  // Sheddach: n Zähne entlang Y, jeder vorne hoch mit Glasband nach vorne (+Y), nach hinten abfallend
  const L = (y1 - y0) / n; for (let k = 0; k < n; k++) { const ya = y0 + k * L, yb = ya + L;
    SHED(m, x0 - 0.3, ya, x1 + 0.3, yb, wh + rise, wh, (o, u, vv, X, Y) => K.slate(o, u, vv, X, Y, 767 + k, P.zGrau, P.zGrau2, P.zGrau3, -1), P.anthr);
    F(m, 'y', yb, x0, x1, wh, wh + rise - 0.6, (o, u, vv) => { const fr = (u % 3) < 0.45 || vv < 0.4; o.c = fr ? P.weiss : mixc(GLU, GLO, vv / rise); o.sp = fr ? 0.2 : 0.9; o.sh = 50; if (!fr) o.e = E(P.warm, 0.55); }, 0.3);
    for (const [f, pl] of [['x', x1], ['l', x0]]) F(m, f, pl, ya, yb, wh, wh + rise, (o, u, vv, w) => { const Y = f === 'x' ? yb - u : ya + u, top = rise * (Y - ya) / L; if (vv > top + 0.01) { o.skip = true; return; } wall(o, u, vv + wh, w, 99); }); }
  // Front: Schaufenster mit Garnkegeln, Tür, Firmenschild über dem Eingang
  WIN(m, 'y', y1, x0 + 1.6, 1.4, 9, 4.6, { fr: P.weiss, mx: 3, inner: inGarn, light: 0.5 });
  DOOR(m, 'y', y1, x1 - 6.5, 3.6, 6.4, { col: ac, fr: P.weiss, glass: 1, mat: ac });
  WIN(m, 'y', y1, x1 - 2.2 - (lv >= 3 ? 0 : 0), 2.6, 1.4, 3, { fr: P.weiss, lit: 0.5 });
  /* 32-GROSS: Schild kleiner – Firmenband an der Fassade (vorn und hinten) + Schaf-Ausleger an der Tür statt Dachtafel über das ganze Grundstück */
  { const fbg = lv >= 2 ? lin('#2a2236') : ac, frim = lv >= 2 ? ac : P.weiss, fz0 = 7.2, fz1 = wh - 0.2, band = (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e ? frim : fbg; o.sp = 0.15; if (!e && lv >= 4) o.e = E(fbg, 0.5); };
    F(m, 'y', y1 + 0.3, x0 + 0.5, x1 - 0.5, fz0, fz1, band, 0.35); F(m, 'b', y0 - 0.3, x0 + 0.5, x1 - 0.5, fz0, fz1, band, 0.35);
    for (const [f, pl] of [['y', y1 + 0.3], ['b', y0 - 0.3]]) TCt(m, f, pl, x0, x1, fz0 + 0.4, 'LOOM & LAMB', lv >= 2 ? lin('#f0b8c8') : P.creme, lv >= 4 ? 1.6 : 0, 1.5);
    const sx = x1 - 1.6, sy0 = y1 + 0.6, sy1 = y1 + 6.4, sz0 = 6.6, sz1 = 12.2;
    TUBE(m, [sx, y1 + 0.3, sz1 + 0.6], [sx, sy1, sz1 + 0.6], 0.2, P.anthr, 0.4); for (const yy of [sy0 + 0.8, sy1 - 0.8]) TUBE(m, [sx, yy, sz1], [sx, yy, sz1 + 0.6], 0.12, P.anthr);
    B(m, sx - 0.4, sy0, sz0, sx + 0.4, sy1, sz1, (o, u, vv, w, h, f) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e || f === 'y' || f === 'b' ? frim : fbg; o.sp = 0.15; if (!e && lv >= 4 && (f === 'x' || f === 'l')) o.e = E(fbg, 0.5); }, frim);
    for (const f of 'xl') BMP(m, f, f === 'x' ? sx + 0.4 : sx - 0.4, sy0 + 0.4, sz0 + 1, SCHAF, SCHAFP, 1.6);
    m.sign = { X: (x0 + x1) / 2, Y: y1, Z: fz1, c: 'pink' }; if (lv >= 4) m.light((x0 + x1) / 2, y1 + 3, fz1, 36, lin('#ff8ab0'), 0.6, 'neon'); }
  // Seiten und Rückseite: Fenster, Ladetor mit Wollballen, Wäscheleine mit Probestücken
  for (const f of 'xl') WIN(m, f, f === 'x' ? x1 : x0, y0 + 4.5, 2, 4, 3.6, { fr: P.weiss, lit: 0.6, mx: 2 });
  for (let wx = x0 + 2; wx + 3.4 < x1 - 6; wx += 5.4) WIN(m, 'b', y0, wx, 2.4, 3.4, 3.6, { fr: P.weiss, lit: 0.5 });
  F(m, 'b', y0, x1 - 6.2, x1 - 1.4, 0, 6, (o, u, vv, w, h) => { if (u < 0.5 || u > w - 0.5 || vv > h - 0.5) { o.c = P.betonD; return; } o.c = mulc(ac, (vv % 1) < 0.4 ? 0.7 : 0.95); o.sp = 0.3; }, 0.25);
  woolBale(m, x1 - 5.8, 1.4, 0); if (lv >= 2) { woolBale(m, x1 - 2.8, 1.6, 0); woolBale(m, x1 - 4.3, 1.5, 1.8); }
  { const lx0 = x0 + 0.6, lx1 = x0 + 12; for (const px of [lx0, lx1]) post(m, px, 1.4, 5.2, HOLZD, 0.25); TUBE(m, [lx0, 1.4, 5], [lx1, 1.4, 4.8], 0.08, P.weiss);
    for (let k = 0; k < (lv >= 2 ? 4 : 3); k++) { const cx = lx0 + 1.4 + k * 2.6, c = pick(k + v, GARN); for (const f of 'yb') F(m, f, f === 'y' ? 1.5 : 1.3, cx, cx + 1.8, 2.6, 4.8, (o, u, vv) => { o.c = mulc(c, ((Math.floor(u * 2) + Math.floor(vv * 2)) % 2) ? 0.85 : 1.05); if ((Math.floor(vv / 0.8)) % 3 === 1) o.c = mulc(mixc(c, P.weiss, 0.6), 1); }, 0.2); } }
  BIN(m, 1.6, 27.5, P.zGruen);   /* 32-GROSS: Platz für die Laterne */
  if (lv >= 2) { AWN(m, 'y', y1, x0 + 1, x0 + 11.2, 6.8, 2.2, 1, ac, P.weiss, 1.5); for (let k = 0; k < 2; k++) CYL(m, x0 + 2 + k * 1.6, y1 + 2.2, 0.6, 0, 1.4 + k * 0.3, pick(k + 2, GARN), mulc(pick(k + 2, GARN), 1.1)); }
  if (lv >= 3) boxvan(m, 6, 26.6, pick(v, [P.weiss, lin('#e9d0d8'), lin('#c8d8e0'), P.weiss]), ac, 'KNITS', 0);
  if (lv >= 4) {   // Strick-Baum (bunte Banderolen am Stamm), Bank, Lichterkette
    TREE(m, 26.5, 26.5, 0.8, 768); for (let k = 0; k < 4; k++) CYL(m, 26.5, 26.5, 0.75, 0.6 + k * 1.1, 1.5 + k * 1.1, pick(k + v, GARN), 0);
    BENCH(m, 17.5, 27.4, 'x', ac, 'b'); CHAIN(m, [x0, y1 + 0.6, wh], [x1, y1 + 0.6, wh], 1, 0, [P.nPink, P.nGelb, P.nCyan]); }
  LAMP(m, x0 - 0.6, y1 + 2.4, 7, P.warm, 0.6); m.light(x1 - 4.7, y1 + 3, 6, 34, P.warm, 0.7, 'lamp'); m.door = [(x1 - 4.7) / 16, (y1 + 1) / 16];   /* 32-GROSS: Laterne links, damit der Schaf-Ausleger frei bleibt */
});

// =====================================================================================================
// ---------- Kaffeerösterei „FOGBEAN ROASTERS“ (2×2): Röstwerkstatt mit Röstrohr → Markise, Bistrotische → Lieferrad, Bohnen-Schild → Neon-Tasse, Lichter ----------
// =====================================================================================================
const BOHNE = lin('#5a3418'), BOHNEH = lin('#8a5a30'), JUTE = lin('#c8a878');
const inRoester = (o, u, vv, w, h) => { const cx = w * 0.42, d = Math.hypot((u - cx) / 1.25, vv - h * 0.46); if (d < h * 0.32) { o.c = mulc(P.anthr, 1.2 + 0.4 * Math.cos(u * 2)); o.e = E(lin('#ff8a3a'), 0.12); o.sp = 0.7; if (d < h * 0.12) { o.c = KUPF; o.e = E(KUPF, 0.5); } return; }
  if (u > cx - 1.2 && u < cx + 1.2 && vv > h * 0.75) { o.c = KUPF; o.e = E(KUPF, 0.4); o.sp = 0.8; return; } if (vv < 1.2) { o.c = mulc(BOHNEH, 0.9 + H2(u, vv, 771) * 0.2); o.e = E(BOHNEH, 0.3); } };
function sack(m, x, y, z, s) { m.ell(x, y, z + 1.1 * s, 1.1 * s, 0.9 * s, 1.15 * s, (o, t, pp, X, Y, Z) => { o.c = mulc(JUTE, 0.82 + H2(X * 2, Z * 2, 772) * 0.22); if (Math.abs(Z - z - 1.1 * s) < 0.25 && Math.cos(t) > 0.3) o.c = lin('#8a3a2a'); }); m.ell(x, y, z + 2.3 * s, 0.5 * s, 0.4 * s, 0.3 * s, o => { o.c = mulc(JUTE, 0.8); }); }
const BEAN = { n: [' ### ', '#####', '##.##', '#.###', '#####', ' ### '], h: ['   ####   ', '  ######  ', ' ######## ', '####.#####', '#####.####', '#####.####', '####.#####', ' ######## ', '  ######  ', '   ####   '] }, BEANP = { '#': BOHNEH, '.': lin('#3a2010') };
reg('roesterei', 2, 2, [56, 58, 66, 74], (m, v, lv) => {
  const wc = pick(v, [lin('#e8d8b8'), lin('#d8e0d0'), lin('#f0d8c8'), lin('#e0dcd0')]), ac = pick(v, [lin('#2f5a3a'), lin('#6a2a2a'), lin('#2a3a5a'), lin('#5a3a1a')]), roofC = pick(v, [P.zRot, P.zBraun, P.zGrau, P.zGruen]), roof2 = pick(v, [P.zRot2, P.zBraun2, P.zGrau2, P.zGruen2]), roof3 = pick(v, [P.zRot3, P.zBraun3, P.zGrau3, P.zGruen3]);
  const x0 = 2, x1 = 30, y0 = 5.5, y1 = 18.5, wh = 16, band = [6.5, 12.5] /* 73-FEIN: Mauer höher, das Dach schnitt die Schrift ab */;
  G(m, 0.5, 0.5, 31.5, 31.5, (o, u, vv, X, Y) => { if (Y > y1 && Y < 27.5) { gTile(lin('#b8a68a'), lin('#a8967a'), 2, 773)(o, u, vv, X, Y); return; } if (Y < y0) { gKies(774)(o, u, vv, X, Y); return; } gLawn(775)(o, u, vv, X, Y); });
  const wall = (o, u, vv, w, h, f) => { mPutz(wc, 776, mulc(ac, 0.8))(o, u, vv); if ((f === 'y' || f === 'b') && vv >= band[0] && vv <= band[1] && u > 0.8 && u < w - 0.8) { o.c = mulc(ac, 0.95 + H2(u, vv, 777) * 0.06); if (vv < band[0] + 0.4 || vv > band[1] - 0.4) o.c = KRONE; } };
  B(m, x0, y0, 0, x1, y1, wh, wall, 0);
  GABLE(m, x0, y0, x1, y1, wh, 5, 0.9, (o, u, vv, X, Y) => K.slate(o, u, vv, X, Y, 778 + v, roofC, roof2, roof3, -1), (o, u, vv) => wall(o, u, vv, 1, 99, 'x'), P.creme);
  for (const f of 'yb') TC(m, f, f === 'y' ? y1 : y0, x0, x1, band[0] + 0.5, 'FOGBEAN', lv >= 4 ? lin('#ffd890') : KRONE, { bias: 1.5, glow: lv >= 4 ? 1.2 : 0 });
  WIN(m, 'y', y1, x0 + 1.5, 1, 11, 4, { fr: P.creme, inner: inRoester, glow: lin('#ffb060'), light: 0.6 });
  DOOR(m, 'y', y1, x0 + 14, 4, 5.5, { col: ac, fr: P.creme, glass: 2, mat: ac });
  WIN(m, 'y', y1, x0 + 19.5, 1, 6.5, 4, { fr: P.creme, mx: 3.25, light: 0.4, inner: (o, u, vv) => { if (vv < 1.4 && (u % 1.6) < 1.2) { o.c = pick(Math.floor(u / 1.6), [BOHNEH, JUTE, KUPF, P.rot]); o.e = E(o.c, 0.4); } } });
  for (const f of 'xl') { const pl = f === 'x' ? x1 : x0; WIN(m, f, pl, y0 + 2, 2.2, 3, 4, { fr: P.creme, lit: 0.7 }); WIN(m, f, pl, y1 - 5, 2.2, 3, 4, { fr: P.creme, lit: 0.6 }); WIN(m, f, pl, (y0 + y1) / 2 - 1.3, wh + 0.8, 2.6, 2.6, { fr: P.creme, lit: 0.5 }); }
  for (const wx of [x0 + 2, x0 + 8]) WIN(m, 'b', y0, wx, 2.2, 3, 4, { fr: P.creme, lit: 0.5 }); DOOR(m, 'b', y0, x1 - 8, 3.4, 6.6, { col: ac, fr: P.creme });
  // Röstrohr mit Dampf (ab Stufe 3 zwei)
  for (const [rx, rh] of (lv >= 3 ? [[x1 - 6, 9], [x0 + 6, 7]] : [[x1 - 6, 8]])) { const ry = (y0 + y1) / 2 - 1.5; TUBE(m, [rx, ry, wh + 2], [rx, ry, wh + 5 + rh], 0.7, STAHL, 0.8); CYL(m, rx, ry, 1.2, wh + 5 + rh, wh + 5.6 + rh, STAHL, P.anthr); m.steam.push([rx, ry, wh + 6.4 + rh]); }
  // Jutesäcke an der Tür, Kaffeesäcke hinten
  sack(m, x0 + 19, y1 + 1.4, 0, 1); sack(m, x0 + 21, y1 + 1.2, 0, 0.9); sack(m, x0 + 20, y1 + 1.3, 2.2, 0.85);
  for (let k = 0; k < 3 + (lv >= 2 ? 2 : 0); k++) sack(m, x0 + 2 + k * 2.2, 2.8 - (k % 2) * 0.5, 0, 1);
  if (lv >= 2) {   // Markise, Bistrotische, Aufsteller
    AWN(m, 'y', y1, x0 + 1, x0 + 13, 5.4, 2, 1, ac, P.creme, 1.5); TABLE(m, 6, 23.4, ac, 'x'); TABLE(m, 14, 24.2, ac, 'x');
    B(m, 24, 22.8, 0, 24.4, 25.2, 4, (o, u, vv, w, h, f) => { o.c = HOLZD; if ((f === 'x' || f === 'l') && vv > 1 && u > 0.3 && u < w - 0.3) o.c = mulc(P.anthr, 0.9); }, HOLZD); for (const f of 'xl') TCt(m, f, f === 'x' ? 24.4 : 24, 22.8, 25.2, 2.2, 'CUP', P.weiss, 0, 1.3); }
  if (lv >= 3) {   // Lieferrad hinten, Bohnen-Schild am Giebel
    BIKE(m, x1 - 3, 2.6, ac, 'x'); B(m, x1 + 0.2, 2.1, 1.6, x1 + 1.6, 3.1, 2.6, HOLZ, (o) => { o.c = BOHNEH; });
    for (const [f, pl] of [['x', x1], ['l', x0]]) BMP(m, f, pl, (y0 + y1) / 2 - 2.5, wh + 0.4, BEAN, BEANP, 0.6); }
  if (lv >= 4) {   // Neon-Tasse mit Dampf auf dem Dach, Lichterkette, Sonnenschirm, Kübel
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = wh + 5.4;
    NEON(m, [[cx - 2.4, cy, cz + 3.6], [cx - 2, cy, cz + 0.6], [cx + 2, cy, cz + 0.6], [cx + 2.4, cy, cz + 3.6], [cx - 2.4, cy, cz + 3.6]], lin('#ff9a50'), 0.35, 3);
    NEON(m, [[cx + 2.3, cy, cz + 3], [cx + 3.4, cy, cz + 2.8], [cx + 3.2, cy, cz + 1.6], [cx + 2.1, cy, cz + 1.5]], lin('#ff9a50'), 0.3, 3);
    for (const dx of [-1, 0.2, 1.4]) NEON(m, [[cx + dx, cy, cz + 4.4], [cx + dx + 0.5, cy, cz + 5.4], [cx + dx, cy, cz + 6.4]], P.weiss, 0.22, 2);
    TUBE(m, [cx, cy, wh + 4.4], [cx, cy, cz + 0.6], 0.3, P.anthr); m.light(cx, cy + 3, cz + 2, 32, lin('#ff9a50'), 0.6, 'neon');
    CHAIN(m, [x0, y1 + 0.6, 7.4], [x0, 28.6, 6], 1, 0); CHAIN(m, [x1, y1 + 0.6, 7.4], [x1, 28.6, 6], 1, 1); for (const px of [x0, x1]) post(m, px, 28.6, 6.2, P.anthr, 0.3);
    PARASOL(m, 22, 25, ac, P.creme, 8); TUB(m, 28.6, 20.6, 4); }
  LAMP(m, 1.4, 21, 7.6, P.warm, 0.6); m.light(x0 + 16, y1 + 3, 6, 36, P.warm, 0.8, 'lamp'); m.door = [(x0 + 16) / 16, (y1 + 1) / 16];
});

// =====================================================================================================
// ---------- Druckerei „INKWELL & SONS PRESS“ (2×2): Werkstatt mit Presse im Fenster → Papierlager, Zeitungsrad → Litfaßsäule, Wassertank → Neon PRESS, Zeitungswagen, Lichter ----------
// =====================================================================================================
const TINTE = [lin('#1a1a22'), lin('#1f9ad0'), lin('#d0307a'), lin('#f0c820')];
const inPresse = (o, u, vv, w, h) => { const rc = w * 0.62, d = Math.hypot(u - rc, vv - h * 0.58); if (d < h * 0.34 && d > h * 0.24) { o.c = mulc(P.anthr, 1.3); o.sp = 0.6; o.e = null; return; } if (Math.abs(d - h * 0.06) < 0.35) { o.c = P.chrom; o.e = null; return; }
  if (u > w * 0.12 && u < w * 0.48 && vv < h * 0.62 && vv > 0.6) { o.c = mulc(lin('#3a4a5a'), 1 + 0.2 * Math.sin(vv * 3)); o.sp = 0.5; o.e = E(P.warm, 0.1); if (Math.abs(vv - h * 0.42) < 0.35) { o.c = P.weiss; o.e = E(P.weiss, 0.4); } return; } if (vv < 0.9) { o.c = P.weiss; o.e = E(P.weiss, 0.35); } };
// liegende Papierrolle (Achse entlang X), weiß mit grauem Kern
function roll(m, x, y, z, L, r) { m.tube([x, y, z + r], [x + L, y, z + r], r, (o, t, k) => { o.c = mulc(P.weiss, 0.88 + 0.12 * Math.cos(t)); o.sp = 0.3; }); for (const xx of [x, x + L]) F(m, xx === x ? 'l' : 'x', xx, y - r, y + r, z, z + 2 * r, (o, u, vv) => { const d = Math.hypot(u - r, vv - r); if (d > r) { o.skip = true; return; } o.c = d < r * 0.25 ? lin('#8a7a6a') : mulc(P.weiss, 0.9 + ((d * 3) % 1) * 0.08); }, 0.2); }
// Litfaßsäule mit Plakaten (rundum)
function pillar(m, x, y, sd) { CYL(m, x, y, 1.9, 0, 0.8, P.anthr); CYL(m, x, y, 1.6, 0.8, 8.6, (o, u, vv) => { const seg = Math.floor(u / 2.2), k = hash(seg, Math.floor(vv / 2.6), sd); o.c = pick(Math.floor(k * 30), [P.rot, P.gelb, lin('#2c6cc0'), P.weiss, lin('#5aa860'), P.rosa, P.orange]); if ((u % 2.2) < 0.25 || (vv % 2.6) < 0.25) o.c = P.weiss; if (KORN(u * 2, vv * 2, sd + 1) > 0.78) o.c = mulc(o.c, 0.6); o.sp = 0.1; }, 0);
  CYL(m, x, y, 1.95, 8.6, 9.4, lin('#2a4a3a'), lin('#2a4a3a')); m.ell(x, y, 9.4, 1.7, 1.7, 1.2, o => { o.c = lin('#2f5a44'); o.sp = 0.4; }, null, 9.4); m.ell(x, y, 10.8, 0.35, 0.35, 0.35, o => { o.c = P.gold; o.sp = 0.8; }); }
reg('druckerei', 2, 2, [60, 62, 68, 80], (m, v, lv) => {
  const kl1 = pick(v, [lin('#8a4a3a'), lin('#6a5a4a'), lin('#9a5a3a'), lin('#5a4a52')]), kl2 = pick(v, [lin('#6a3a2c'), lin('#504438'), lin('#7a4630'), lin('#443a40')]), ac = pick(v, [lin('#1f6a8a'), lin('#8a2a3a'), lin('#2a5a3a'), lin('#c89a2a')]);
  const x0 = 2, x1 = 30, y0 = 4.5, y1 = 18.5, wh = lv >= 4 ? 26 : 20, band = [12.9, 18.9] /* 73-FEIN: zwei lesbare Zeilen INKWELL und & SONS PRESS */;
  G(m, 0.5, 0.5, 31.5, 31.5, (o, u, vv, X, Y) => { if (Y > y1 && Y < 26) { HD.on() ? HD.pave(o, X, Y) : gTile(lin('#b0a898'), lin('#a09888'), 2, 781)(o, u, vv, X, Y); return; } if (Y < y0) { gBet(782, 6)(o, u, vv, X, Y); return; } gLawn(783)(o, u, vv, X, Y); });
  const wall = (o, u, vv, w, h, f) => { mKlink(kl1, kl2, 784)(o, u, vv); if (vv < 1) o.c = mulc(P.steinD, 0.9); if ((f === 'y' || f === 'b') && vv >= band[0] && vv <= band[1] && u > 1 && u < w - 1) { o.c = mulc(P.creme, 0.95 + H2(u, vv, 785) * 0.05); if (vv < band[0] + 0.4 || vv > band[1] - 0.4) o.c = ac; } if (vv > h - 1) o.c = mulc(P.creme, 0.9); };
  B(m, x0, y0, 0, x1, y1, wh, wall, 0); FLAT(m, x0, y0, x1, y1, wh, 1, rKies(P.kies2, 786), o => { o.c = mulc(P.creme, 0.92); });
  for (const sx of (lv >= 4 ? [x0 + 3] : [x0 + 3, x0 + 10.5])) B(m, sx, y0 + 3, wh, sx + 5, y0 + 7.5, wh + 1.4, P.creme, (o, u, vv) => { const e = u < 0.5 || vv < 0.5 || u > 4.5 || vv > 4; o.c = e ? P.creme : mixc(GLU, GLO, 0.5 + 0.3 * Math.sin(u + vv)); o.sp = e ? 0.1 : 0.9; if (!e) o.e = E(P.warm, 0.4); });   // Oberlichter
  CYL(m, x0 + 18, y0 + 3, 0.7, wh, wh + 2.6, P.blech, P.blechD); CYL(m, x0 + 18, y0 + 3, 1, wh + 2.6, wh + 3, P.blechD, P.blechD);
  for (const f of 'yb') { const pl = f === 'y' ? y1 : y0; TC(m, f, pl, x0, x1, band[0] + 0.5, 'INKWELL', lv >= 4 ? lin('#1a3a8a') : P.anthr, { bias: 1.5 }); }
  WIN(m, 'y', y1, x0 + 1.4, 1.2, 12, 6.4, { fr: P.anthr, inner: inPresse, light: 0.6, glow: P.warm });
  DOOR(m, 'y', y1, x0 + 15, 3.8, 7.4, { col: ac, fr: P.anthr, glass: 1, mat: ac }); if (K.F73.TAFEL) K.F73.TAFEL(m, 16, y0, y1, 7.9, ['& SONS PRESS'], { bg: P.creme, fg: ac, rim: ac });
  WIN(m, 'y', y1, x0 + 19.4, 1.2, 6.4, 2.8, { fr: P.anthr, lit: 0.6, inner: (o, u, vv) => { if ((u % 1.6) < 1.2 && vv < 2) { o.c = pick(Math.floor(u / 1.6), [P.weiss, P.gelb, P.weiss, P.rot]); o.e = E(o.c, 0.4); } } });
  for (const f of 'xl') { const pl = f === 'x' ? x1 : x0; WIN(m, f, pl, y0 + 2, 2.4, 3.4, 4.4, { fr: P.anthr, lit: 0.6, mx: 1.7 }); WIN(m, f, pl, y1 - 5.4, 2.4, 3.4, 4.4, { fr: P.anthr, lit: 0.6, mx: 1.7 }); }
  // linke Seite: großer Setzkasten (Buchstabenfächer) als Werbetafel
  F(m, 'l', x0, y0 + 6.4, y0 + 9.6, 1.6, 6.8, (o, u, vv, w, h) => { const e = u < 0.4 || u > w - 0.4 || vv < 0.4 || vv > h - 0.4 || (u % 1) < 0.2 || (vv % 1.1) < 0.2; o.c = e ? HOLZD : mulc(HOLZ, 0.8); if (!e && H2(u, vv, 787) > 0.55) { o.c = P.anthr; } }, 0.3);
  for (const wx of [x0 + 2.5, x0 + 9]) WIN(m, 'b', y0, wx, 2.4, 4, 4.4, { fr: P.anthr, lit: 0.5, mx: 2 }); F(m, 'b', y0, x1 - 9, x1 - 2, 0, 7, (o, u, vv, w, h) => { if (u < 0.5 || u > w - 0.5 || vv > h - 0.5) { o.c = P.betonD; return; } o.c = mulc(P.blech, (vv % 1) < 0.5 ? 0.78 : 1.02); o.sp = 0.4; }, 0.25);
  // Tintenfässer hinten
  for (let k = 0; k < 2 + Math.min(2, lv - 1); k++) { const c = TINTE[k % 4]; CYL(m, x0 + 2 + k * 2.4, 2.2, 1, 0, 2.8, (o, u, vv) => { o.c = mulc(P.anthr, (vv % 1.3) < 0.3 ? 0.7 : 1.05); o.sp = 0.4; }, o => { o.c = c; o.sp = 0.6; }); }
  if (lv >= 4) { for (let wx = x0 + 2; wx + 4 < x1 - 1; wx += 6.6) WIN(m, 'y', y1, wx, 20.25, 4, 3.6, { fr: P.anthr, lit: 0.8, light: 0.2 }); for (let wx = x0 + 3; wx + 4 < x1 - 1; wx += 8) WIN(m, 'b', y0, wx, 20.25, 4, 3.6, { fr: P.anthr, lit: 0.6 }); for (const f of 'xl') WIN(m, f, f === 'x' ? x1 : x0, y0 + 5, 20.25, 4, 3.6, { fr: P.anthr, lit: 0.6 }); }
  if (lv >= 2) {   // Papierlager: Rollen vorne rechts, Fahrrad mit Zeitungen, Zeitungskasten
    roll(m, 23.5, 22.6, 0, 5.4, 1.1); roll(m, 23.8, 24.9, 0, 5, 1.1); roll(m, 24.6, 23.75, 2.2, 4.4, 1.05);
    BIKE(m, 15.5, 25.6, ac, 'x'); B(m, 18.8, 25.2, 1.6, 20, 26.2, 2.4, HOLZ, (o, u, vv) => { o.c = (Math.floor(u * 3) % 2) ? P.weiss : lin('#d8d4c8'); });
    B(m, 12.5, 22.6, 2, 14.3, 24, 5, (o, u, vv, w, h, f) => { o.c = ac; o.sp = 0.4; if (f === 'y' && vv > 1 && vv < 2.4 && u > 0.3 && u < w - 0.3) o.c = P.weiss; }, mulc(ac, 1.1)); TUBE(m, [13.4, 23.3, 0], [13.4, 23.3, 2], 0.3, P.anthr); }
  if (lv >= 3) {   // Litfaßsäule vorne links, Wassertank auf dem Dach
    pillar(m, 3.6, 25, 788 + v);
    const tx = x1 - 5, ty = y0 + 4; for (const [dx, dy] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) TUBE(m, [tx + dx, ty + dy, wh + 0.6], [tx + dx, ty + dy, wh + 3.6], 0.25, HOLZD);
    CYL(m, tx, ty, 2, wh + 3.6, wh + 7.6, (o, u, vv) => { o.c = mulc(HOLZ, (vv % 1.4) < 0.25 ? 0.55 : 0.85 + (Math.floor(u * 1.5) % 2) * 0.1); }, HOLZD); m.cone(tx, ty, 2.2, 0.2, wh + 7.6, 1.6, o => { o.c = P.anthr; }); }
  if (lv >= 4) {   // Neon PRESS auf dem Dach, Zeitungswagen, Lichterkette
    const sx0 = 6, sx1 = 26, sy = y0 + 8; for (const px of [sx0 + 2, sx1 - 2]) TUBE(m, [px, sy - 0.6, wh + 0.8], [px, sy - 0.6, wh + 2.4], 0.3, P.anthr, 0.3);
    const zt = boardY(m, sx0, sx1, sy, wh + 2.2, ['PRESS'], { bg: lin('#141a26'), rim: ac, fg: lin('#7ad8ff'), glow: 2 }); m.light((sx0 + sx1) / 2, sy + 3, zt - 3, 40, lin('#7ad8ff'), 0.6, 'neon');
    boxvan(m, 17, 27.6, pick(v, [P.weiss, lin('#d8d0b8'), P.weiss, lin('#c8d0d8')]), ac, 'NEWS', 0);
    CHAIN(m, [x0, y1 + 0.5, 19.75], [x1, y1 + 0.5, 19.75], 1.2, 0, [P.nGelb, P.warm, P.nCyan]); }
  m.sign = { X: (x0 + x1) / 2, Y: y1, Z: band[0] + 3, c: lv >= 4 ? 'cyan' : 'white' };
  LAMP(m, x1 + 0.6, y1 + 3, 7.6, P.warm, 0.6); m.light(x0 + 17, y1 + 3, 6, 36, P.warm, 0.8, 'lamp'); m.door = [(x0 + 17) / 16, (y1 + 1) / 16];
});

})();
