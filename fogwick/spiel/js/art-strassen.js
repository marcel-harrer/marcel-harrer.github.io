// Fogwick – Grafik „Straßen frei bauen“ (Stil wie world-art.js / art-hd-c.js / art-dienste.js, Bau-Werkzeug window.WART.K2).
// Modelle (alle 1×1, Normal + HD, 4 Drehungen): st_stop, st_yield, st_ped, st_ampel3 (Spanndraht), st_kopf3 (hängende Ampel, bewegt),
// st_mast4 (Mast-Ampel), st_kopf4 (Lichter + Fußgänger-Licht Hand/Männchen, bewegt), st_gatter (Feldeinfahrt), st_steg, st_bruecke, st_steinbruecke,
// st_keinweg (Schild NO ROAD YET + Bauzaun), st_auto (Pkw in 4 Fahrtrichtungen mit Bremslicht).
// Boden (eingebacken, kostet beim Spielen nichts): Zebrastreifen an Kreuzungs-Armen, Ampel-Schatten, Wasser unter Brücke/Steg,
// Feldweg mit Grasnarbe (gerade, Kurve, Ende, Abzweig) für Feldeinfahrten und den alten Sternwarten-Weg.
// Lädt nach art-hd-c.js (und nach art-dienste.js, falls vorhanden). Ändert kein vorhandenes Modell; WART.ground wird umhüllt.
(() => {
'use strict';
const A = window.WART, K = A && A.K2; if (!K || !K.hd) { console.warn('art-strassen: WART.K2 fehlt'); return; }
const { def, P, C, E, lin, mulc, mixc, hash, fbm, disc, stoneBlocks } = K, HD = K.hd, clamp = A.clamp;
const R2 = x => Math.round(x * 2);
// ---------- Farben ----------
const STOPROT = lin('#c4281f'), SCHILDW = lin('#f1eee2'), YGELB = lin('#eeb91e'), SCHW = lin('#16171c'), ZINK = lin('#98a2a6'), ZINKD = lin('#6f797e'), PFOSTEN = lin('#5f7466'),
  AGELB = lin('#e2ae18'), AGELBD = lin('#a87c0e'), LROT = [1, 0.03, 0.015], LGELB = [1, 0.5, 0.01], LGRUEN = [0.03, 1, 0.32], WALKW = lin('#f4f6ff'), DONTO = lin('#ff7a1c'),
  MAST = lin('#8a968f'), MASTD = lin('#5d6963'), HOLZG = lin('#6f6556'), HOLZG2 = lin('#4d4539'), HOLZN = lin('#b08a56'), TEER = lin('#3a2c22'), MOOS = lin('#5b7a34'),
  BRETT = lin('#cdb98c'), BRETT2 = lin('#b59f72'), ROTF = lin('#b5261e'), BETON = P.beton, BETOND = P.betonD, LINIE = lin('#e8e2c8'), DUNKELW = mulc(C.water, 0.55);
const CARC = [P.rot, P.blau, P.senf, P.mint, P.weiss, P.anthr, P.zGruen, P.flieder];

// ---------- Werkzeug ----------
// Fläche Punkt für Punkt: f = 'y' (+Y-Wand), 'x' (+X-Wand), 'Y' (Rückseite −Y), 'X' (Rückseite −X). u läuft im Bild von links nach rechts.
function F(m, f, pl, a, z, w, h, bias, fn, st) { if (m.rec) return; st = st || 0.5; a = R2(a) / 2; z = R2(z) / 2; pl = R2(pl) / 2; if (m.K > 2 && st === 0.5) return WART.K2.hd.faceE(m, f, pl, a, z, w, h, bias, (o, iu, iv, nu, nv) => fn(o, iu / 2, iv / 2, iu, iv, nu, nv), 1); const nu = Math.round(w / st), nv = Math.round(h / st);
  for (let iu = 0; iu <= nu; iu++) for (let iv = 0; iv <= nv; iv++) { const o = m.reset(); o.bias = bias; o.fine = true; o.noH = true; fn(o, iu * st, iv * st, iu, iv, nu, nv); if (o.skip) continue; const Z = z + iv * st;
    if (f === 'y') m.put(a + iu * st, pl, Z, 0, 1, 0); else if (f === 'x') m.put(pl, a + (nu - iu) * st, Z, 1, 0, 0); else if (f === 'Y') m.put(a + (nu - iu) * st, pl, Z, 0, -1, 0); else m.put(pl, a + iu * st, Z, -1, 0, 0); } }
// Kasten mit allen vier Seiten (für gedrehte Ansichten) + Deckel. mat(o, u, v, X, Y, Z, f)
function kasten(m, x0, y0, z0, x1, y1, z1, side, top, nh) { if (m.rec) return; if (m.K > 2) { const w = (f, F2, p, a0, a1) => m.wand(f, p, a0, a1, z0, z1, (q, u, v, X, Y, Z) => { q.noH = !!nh; side(q, u, v, X, Y, Z, F2); }); w('y', 'y', y1, x0, x1); w('b', 'Y', y0, x0, x1); w('x', 'x', x1, y0, y1); w('l', 'X', x0, y0, y1); m.deck(x0, y0, x1, y1, z1, (q, u, v, X, Y) => { q.noH = !!nh; (top || side)(q, u, v, X, Y, z1, 'z'); }); return; }   // FEIN
  const hd = m.K > 1; if (hd) m.ex = (m.ex || 0) + 1; let o;
  for (let Z = z0; Z <= z1 + 1e-6; Z += 0.5) {
    for (let X = x0; X <= x1 + 1e-6; X += m.h5) { o = m.reset(); o.noH = !!nh; side(o, X - x0, Z - z0, X, y1, Z, 'y'); m.put(X, y1, Z, 0, 1, 0); o = m.reset(); o.noH = !!nh; side(o, x1 - X, Z - z0, X, y0, Z, 'Y'); m.put(X, y0, Z, 0, -1, 0); }
    for (let Y = y0; Y <= y1 + 1e-6; Y += m.h5) { o = m.reset(); o.noH = !!nh; side(o, y1 - Y, Z - z0, x1, Y, Z, 'x'); m.put(x1, Y, Z, 1, 0, 0); o = m.reset(); o.noH = !!nh; side(o, Y - y0, Z - z0, x0, Y, Z, 'X'); m.put(x0, Y, Z, -1, 0, 0); } }
  for (let Y = y0; Y <= y1 + 1e-6; Y += m.h5) for (let X = x0; X <= x1 + 1e-6; X += m.h5) { o = m.reset(); o.noH = !!nh; (top || side)(o, X - x0, Y - y0, X, Y, z1, 'z'); m.put(X, Y, z1, 0, 0, 1); }
  if (hd) m.ex--; }
// Deckfläche Punkt für Punkt
function T(m, x0, y0, w, d, z, bias, fn) { if (m.rec) return; x0 = R2(x0) / 2; y0 = R2(y0) / 2; const nx = R2(w), ny = R2(d);
  if (m.K > 2) return WART.K2.hd.topE(m, x0, y0, w, d, z, bias, (o, ix, iy, nx, ny) => fn(o, ix / 2, iy / 2, x0 + ix * 0.5, y0 + iy * 0.5), 1);
  for (let iy = 0; iy <= ny; iy++) for (let ix = 0; ix <= nx; ix++) { const o = m.reset(); o.bias = bias; o.fine = true; o.noH = true; fn(o, ix / 2, iy / 2, x0 + ix * 0.5, y0 + iy * 0.5); if (o.skip) continue; m.put(x0 + ix * 0.5, y0 + iy * 0.5, z, 0, 0, 1); } }
const stab = (m, a, b, r, col, nh, sp) => m.tube(a, b, r, (o, t, k) => { o.c = typeof col === 'function' ? col(t, k) : col; o.sp = sp || 0.1; o.noH = !!nh; });
// dünne Linie (Draht, Holm, Rohr): genau 1 Punkt breit, dick = in HD zwei Punkte hoch (normal bleibt 1 Punkt)
function linie(m, a, b, col, dick, sp) { if (m.rec) return; const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.max(1, Math.ceil(Math.hypot(d[0], d[1], d[2]) / 0.25)), hd = m.K > 1;
  for (let q = 0; q < (dick && hd ? 2 : 1); q++) for (let i = 0; i <= n; i++) { const k = i / n, o = m.reset(); o.fine = true; o.noH = true; o.c = typeof col === 'function' ? col(k) : col; if (q) o.c = mulc(o.c, 1.12); o.sp = sp || 0.08; m.put(a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k + q * 0.5, 0.4, 0.4, 0.82); } }
const holzL = s => k => mulc(mixc(HOLZG, HOLZG2, hash(Math.floor(k * 7), 1, s) * 0.6), 1.25 + hash(Math.floor(k * 31), 2, s) * 0.25);
// Schild-Fläche (Vorderseite +Y bei pl, Rückseite −Y): normal 1 Punkt je Einheit (klare Pixel), HD halbe Einheiten. fn(o, u, v, hd) mit u, v ab Mitte.
function tafel(m, cx, pl, zc, hw, hh, vorn, hinten) { const hd = m.K > 1, st = hd ? 0.5 : 1, a = hd ? cx - hw : Math.round(cx - hw), z = hd ? zc - hh : Math.round(zc - hh);
  F(m, 'y', pl, a, z, 2 * hw, 2 * hh, 0.5, (o, u, v) => vorn(o, u - hw, v - hh, hd), st);
  F(m, 'Y', pl - 0.5, a, z, 2 * hw, 2 * hh, 0.5, (o, u, v) => hinten(o, u - hw, v - hh, hd), st); }
// Schriften: 3×5 (normal: 1 Zeichen-Punkt = 1 Einheit), HD.FONT6 (gleiche Größe, fein), MF = kleine 3×5-Schrift in halben Einheiten (nur HD)
const F3 = { A: ['###', '# #', '###', '# #', '# #'], D: ['## ', '# #', '# #', '# #', '## '], E: ['###', '#  ', '## ', '#  ', '###'], N: ['## ', '# #', '# #', '# #', '# #'], O: ['###', '# #', '# #', '# #', '###'], R: ['## ', '# #', '## ', '# #', '# #'], T: ['###', ' # ', ' # ', ' # ', ' # '], Y: ['# #', '# #', ' # ', ' # ', ' # '], ' ': ['  ', '  ', '  ', '  ', '  '] };
const TR = {};
function trows(s, hd) { const k = s + (hd ? '|2' : ''); if (TR[k]) return TR[k]; const n = hd ? 10 : 5, r = Array(n).fill(''); [...s].forEach((ch, i) => { const g = hd ? (HD.FONT6[ch] || HD.FONT6[' ']) : (F3[ch] || F3[' ']), w = Math.max(...g.map(q => q.length)); if (hd && HD.add6 && g === HD.FONT6[ch] && w === 6) { HD.add6(r, ch, g, '  '); return; }   /* SCHILD: M/W mit Mittelspitze */ for (let j = 0; j < n; j++) r[j] += (i ? (hd ? '  ' : ' ') : '') + (g[j] || '').padEnd(w, ' '); }); return TR[k] = r; }
function pic(m, f, pl, a, z, rows, col, bias) { const hd = m.K > 1, Hh = rows.length, Wd = Math.max(...rows.map(r => r.length)), st = hd ? 0.5 : 1;
  F(m, f, pl, hd ? a : Math.round(a), hd ? z : Math.round(z), (Wd - 1) * st, (Hh - 1) * st, bias + (hd ? 0 : 1.3), (o, u, v, iu, iv) => { const ch = (rows[Hh - 1 - iv] || '')[iu]; if (ch !== '#') { o.skip = true; return; } o.c = col; o.sp = 0.08; }, st); }
const MF = {}; ('A ###/# #/###/# #/# #|D ## /# #/# #/# #/## |E ###/#  /## /#  /###|G ###/#  /# #/# #/###|I #/#/#/#/#|K # #/# #/## /# #/# #|L #  /#  /#  /#  /###|N ###/# #/# #/# #/# #|O ###/# #/# #/# #/###|P ###/# #/###/#  /#  |R ## /# #/## /# #/# #|S ###/#  /###/  #/###|T ###/ # / # / # / # |W # #/# #/###/###/# #|X # #/# #/ # /# #/# #|Y # #/# #/ # / # / # ').split('|').forEach(s => { MF[s[0]] = s.slice(2).split('/'); }); MF[' '] = ['  ', '  ', '  ', '  ', '  '];
const MR = {}, mrows = s => MR[s] || (MR[s] = (() => { const r = ['', '', '', '', '']; [...s].forEach((ch, k) => { const g = MF[ch] || MF[' ']; for (let i = 0; i < 5; i++) r[i] += (k ? ' ' : '') + g[i]; }); return r; })());
// trifft (u, v) einen Punkt der kleinen Schrift? u0 = linker Rand, v0 = Oberkante (Einheiten, halbe Schritte)
const inTxt = (rows, u, v, u0, v0) => { const c = Math.round((u - u0) * 2), r = Math.round((v0 - v) * 2); return r >= 0 && r < 5 && c >= 0 && (rows[r] || '')[c] === '#'; };
const txtW = rows => (rows[0].length - 1) / 2;

// ---------- Materialien ----------
const zinkR = (o, u, v, hd) => { o.c = mulc(ZINK, 0.9 + hash(Math.floor(u * 2), Math.floor(v * 2), 4101) * 0.14); o.sp = 0.45; o.sh = 24; };
const altholz = s => (o, u, v, X, Y, Z) => { const g = hash(Math.floor((X + Y) * 2), Math.floor(Z * 0.7), s); o.c = mulc(mixc(HOLZG, HOLZG2, g), 0.86 + hash(Math.floor(X * 2 + Y * 2), Math.floor(Z * 2), s + 1) * 0.24); if (Z < 1.2) o.c = mixc(o.c, MOOS, 0.35); o.sp = 0.04; };
const holzStab = s => (t, k) => mulc(mixc(HOLZG, HOLZG2, hash(Math.floor(k * 9), Math.floor(t * 2), s)), 0.9 + hash(Math.floor(k * 23), 3, s) * 0.2);
const S36 = A.STR36;   /* 36-GRAFIK */
const asph = (X, Y) => S36 && S36.an() ? mulc(mixc(S36.asp, S36.asp2, fbm(X * 0.06 + 2, Y * 0.06, 604, 2)), 0.975 + hash(Math.floor(X * 2), Math.floor(Y * 2), 605) * 0.05) /* 36-GRAFIK */ : mulc(mixc(P.asphalt, P.asphalt2, fbm(X * 0.3, Y * 0.3, 604, 2)), 0.92 + hash(Math.floor(X * 2), Math.floor(Y * 2), 605) * 0.14);
const grasB = (m, x, y, s) => { if (m.rec) return; for (let k = 0; k < 5; k++) { const dx = (hash(k, s, 4201) - 0.5) * 2.2, dy = (hash(k, s, 4202) - 0.5) * 2.2, h = 1 + hash(k, s, 4203) * 1.6; stab(m, [x + dx, y + dy, 0], [x + dx * 1.3, y + dy * 1.3, h], 0.2, mulc(hash(k, s, 4204) > 0.5 ? C.g3 : C.gTip, 0.9 + hash(k, s, 4205) * 0.3), true); } };

// ====================== Schilder (Stufe 1 und 2) ======================
// Maßstab: eine Figur ist ~11 Punkte hoch. Tafeln sind „Plakate“ (stehen immer flach zum Betrachter): klare Form, unverzerrte Schrift, in jeder
// Drehung von vorn lesbar. Raster in Bildpunkten: normal W×H, HD doppelt so fein (dort passt die 3×5-Schrift: „STOP“ = 15 feine Punkte).
// Grundstellung (Drehung 0) = Arm südlich der Kreuzung: Pfosten am rechten Fahrbahnrand (Ost-Gehsteig), nah an der Kreuzung. 1 = West, 2 = Nord, 3 = Ost.
const SX = 14, SY = 2.5;
const BBR = [[0.5, -0.5], [-0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]], BBN = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
// fn(o, i, j, hd, W2, H2): i von links, j von oben im Raster (normal W×H, HD 2W×2H). zu = Unterkante.
function plakat(m, cx, cy, zu, W, H, fn, bias, fein) { if (m.rec) return; const hd = m.K > 1, k = fein && m.K > 2 ? 4 /* 47-MASS: kleine Tafeln in Nah+ mit eigenem, feinerem Raster */ : hd ? 2 : 1, r = BBR[m.rot || 0], n = BBN[m.rot || 0], W2 = W * k, H2 = H * k;
  for (let i = 0; i < W2; i++) for (let j = 0; j < H2; j++) { const o = m.reset(); o.fine = true; o.noH = true; o.bias = bias === undefined ? 0.6 : bias; o.sp = 0.25; o.sh = 30; fn(o, i, j, hd, W2, H2); if (o.skip) continue; const u = (i + 0.5) / k - W / 2; m.put(cx + u * r[0], cy + u * r[1], zu + (H2 - 1 - j) / k, n[0], n[1], 0.7); } }
const glyph = (rows, i, j, i0, j0) => { const r = rows[j - j0]; return !!r && r[i - i0] === '#'; };
function pfosten(m, x, y, h) { linie(m, [x, y, 0], [x, y, h], k => mulc(PFOSTEN, 0.9 + (Math.floor(k * h) % 2) * 0.14), true, 0.35); }
def('st_stop', 1, 1, 30, (m, v) => { if (m.rec) return; const rows = mrows('STOP'); pfosten(m, SX, SY, 10 /* 47-MASS: war 7 – Tafel über Kopfhöhe (Figur 8,5) */); grasB(m, SX + 0.8, SY - 0.2, 11 + (v & 3));
  plakat(m, SX, SY, 9.8, 7, 7, (o, i, j, hd, W2) => { const k = W2 / 7, c = (W2 - 1) / 2, a = Math.abs(i - c), b = Math.abs(j - c), cut = W2 * 0.68, rd = k > 2 ? 1.5 : 1, in8 = d => a <= c - d && b <= c - d && a + b <= cut - d * 1.41;   /* 47-MASS: Tafel 7 statt 9 Punkte (etwa Kopf und Schultern einer Figur) */
    if (!in8(0)) { o.skip = true; return; } if (!in8(rd)) { o.c = SCHILDW; return; } o.c = STOPROT;
    if (k > 2 ? glyph(rows, i, 9 + ((j - 9) >> 1), 6, 9) && j >= 9 && j < 19 : k > 1 ? j >= 5 && j <= 8 && i >= 2 && i <= 11 && (i - 2) % 3 !== 2 && !((i - 2) % 3 === 1 && (j === 6 || j === 7) && i > 8) : j === 3 && i !== 3 && i > 0 && i < 6) o.c = SCHILDW; }, undefined, true); });
def('st_yield', 1, 1, 30, (m, v) => { if (m.rec) return; pfosten(m, SX, SY, 10 /* 47-MASS: war 7 */); grasB(m, SX + 0.8, SY - 0.2, 12 + (v & 3));
  plakat(m, SX, SY, 10 /* 47-MASS: war 6,5; Tafel 7 statt 9 breit */, 7, 6, (o, i, j, hd, W2, H2) => { const c = (W2 - 1) / 2, a = Math.abs(i - c), k = hd ? 2 : 1, w = d => c + 0.5 - (j + d) * (c + 0.5) / H2;   // Spitze unten
    if (a > w(0)) { o.skip = true; return; } o.c = (j < 1.5 * k || a > w(0) - 1.6 * k) ? STOPROT : SCHILDW; }); });
// PED XING: gelbe Raute mit Fußgänger, darunter Zusatz-Tafel „XING“
const WALK_N = [' # ', '###', ' # ', '# #'], WALK_H = ['  ##  ', '  ##  ', ' ###  ', '# ## #', '  ##  ', '  ##  ', ' #  # ', ' #  # ', '#    #'];
def('st_ped', 1, 1, 34, (m, v) => { if (m.rec) return; const rows = mrows('XING'); pfosten(m, SX, SY, 7.5 /* 47-MASS: war 5 */); grasB(m, SX - 0.9, SY - 0.2, 13 + (v & 3));
  plakat(m, SX, SY, 11.5 /* 47-MASS: war 9 */, 9, 9, (o, i, j, hd, W2) => { const c = (W2 - 1) / 2, d = Math.abs(i - c) + Math.abs(j - c); if (d > c + 0.6) { o.skip = true; return; } o.c = hd && d > c - 1 ? SCHW : YGELB;
    if (hd ? glyph(WALK_H, i, j, 6, 4) : glyph(WALK_N, i, j, 3, 3)) o.c = SCHW; });
  plakat(m, SX, SY, 7.5 /* 47-MASS: war 5 */, 9, 4, (o, i, j, hd, W2, H2) => { o.c = YGELB; if (hd ? (i === 0 || j === 0 || i === W2 - 1 || j === H2 - 1) : false) o.c = SCHW; if (hd ? glyph(rows, i, j, 2, 2) : (j === 2 && (i & 1) && i < 8)) o.c = SCHW; }, 0.7); });

// ====================== Ampel Stufe 3: gelber Kasten am Spanndraht zwischen zwei Holzmasten ======================
// Masten an der West- und Ost-Ecke der Kreuzung (im Bild links und rechts), ~2× Figurhöhe – niedriger ginge der Bus nicht mehr darunter durch.
// Die Ampel hängt frei über der Mitte. Immer Drehung 0. v: Bit 0 = Krähe auf dem Draht, Bit 1 = Schaltkasten am anderen Mast.
const DRAHT = t => 22.5 - 4 * t * (1 - t);   // Durchhang
function holzmast(m, x, y, h, s) { m.tube([x, y, 0], [x, y, h], 0.5, (o, t, k) => { const z = k * h; o.c = mulc(mixc(lin('#6b5440'), lin('#57432f'), hash(Math.floor(t * 3), Math.floor(z / 3), s)), 0.86 + hash(Math.floor(t * 5), Math.floor(z * 2), s + 1) * 0.22); if (z < 2.4) o.c = mixc(o.c, TEER, 0.7); if (m.K > 1 && Math.abs(z - 9) < 0.3) { o.c = ZINK; o.sp = 0.5; } o.sp = o.sp || 0.05; }); }
def('st_ampel3', 1, 1, 36, (m, v) => { if (m.rec) return; const a = [1.5, 14.5], b = [14.5, 1.5], H = 23.5, kb = v & 2 ? b : a, ob = v & 2 ? a : b;
  holzmast(m, a[0], a[1], H, 4301); holzmast(m, b[0], b[1], H, 4311); grasB(m, a[0] - 0.9, a[1] + 0.4, 21); grasB(m, b[0] + 0.9, b[1] - 0.5, 22);
  const N = 26; for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, p = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; const p0 = p(t0), p1 = p(t1);
    linie(m, [p0[0], p0[1], DRAHT(t0)], [p1[0], p1[1], DRAHT(t1)], mulc(SCHW, 1.6), false, 0.3);
    if (m.K > 1 && t0 > 0.03 && t1 < 0.97) linie(m, [p0[0], p0[1], DRAHT(t0) - 0.8 - 1.6 * t0 * (1 - t0)], [p1[0], p1[1], DRAHT(t1) - 0.8 - 1.6 * t1 * (1 - t1)], mulc(SCHW, 1.1)); }
  linie(m, [ob[0] - 1.2, ob[1] - 1.2, H - 1.6], [ob[0] + 1.2, ob[1] + 1.2, H - 1.6], lin('#5e4a36'), true); for (const d of [-1, 1]) linie(m, [ob[0] + d, ob[1] + d, H - 1.1], [ob[0] + d, ob[1] + d, H - 0.7], lin('#dfe6e2'), false, 0.7);   // Querholz mit Isolatoren
  kasten(m, kb[0] - 0.7, kb[1] + 0.5, 3.5, kb[0] + 0.7, kb[1] + 1.4, 6.5, (o, u, vv) => { o.c = mulc(ZINK, 0.82 + (vv > 2.4 ? 0.1 : 0)); o.sp = 0.4; if (Math.abs(u - 1) < 0.3 && Math.abs(vv - 1.5) < 0.3) o.c = SCHW; }, o => { o.c = ZINK; o.sp = 0.5; }, true);   // Schaltkasten
  linie(m, [kb[0] + 0.6, kb[1] + 0.6, 6.5], [kb[0] + 0.6, kb[1] + 0.6, H - 1.5], ZINK, false, 0.4);
  if (v & 1) { const t = 0.22, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = DRAHT(t); m.ell(x, y, z + 0.7, 0.7, 0.5, 0.6, o => { o.c = lin('#1b1c22'); o.sp = 0.3; o.noH = true; }); m.ell(x + 0.6, y - 0.3, z + 1.3, 0.35, 0.35, 0.35, o => { o.c = lin('#1b1c22'); o.noH = true; }); } });
// Linsen einer Ampel-Seite (2 breit, 6 hoch): st 0 rot · 1 gelb · 2 grün · 3 Blinken an (gelb) · 4 Blinken aus · 5 keine Linsen (kein Arm) · 6 alle aus (gebackenes Standbild)
const LINSE = (o, col, on) => { if (on) { o.c = col; o.e = E(col, 2.4); o.sp = 0.6; } else { o.c = mixc(mulc(col, 0.1), SCHW, 0.3); o.sp = 0.7; o.sh = 50; } };
function ampelSeite(st, w, z0) { return (o, u, vv, X, Y, Z, f) => { const k = Z - z0, mid = u >= 0.4 && u <= w - 0.4; o.c = mulc(AGELB, f === 'x' || f === 'X' ? 0.84 : 1); o.sp = 0.35; o.sh = 30;
  if (k < 0.3 || k > 5.7) { o.c = AGELBD; return; } if (st === 5 || !mid) { if (st === 5 && Math.abs(u - w / 2) < 0.3) o.c = AGELBD; return; }
  const q = k >= 4.4 && k <= 5.6 ? 0 : k >= 2.4 && k <= 3.6 ? 1 : k >= 0.4 && k <= 1.6 ? 2 : -1; if (q < 0) { o.c = mulc(SCHW, 1.3); return; }
  LINSE(o, q === 0 ? LROT : q === 1 ? LGELB : LGRUEN, st === q || (st === 3 && q === 1)); }; }
function ampelKasten(m, x0, y0, z0, w, aX, aY) { const sX = ampelSeite(aX, w, z0), sY = ampelSeite(aY, w, z0), bk = ampelSeite(5, w, z0);
  kasten(m, x0, y0, z0, x0 + w, y0 + w, z0 + 6, (o, u, vv, X, Y, Z, f) => (f === 'x' ? sX : f === 'y' ? sY : bk)(o, u, vv, X, Y, Z, f), o => { o.c = mulc(AGELB, 1.1); o.sp = 0.4; }, true); }
// st_kopf3 (bewegt, über der Kreuzungs-Mitte). v: Bits 0–2 Zustand +X-Seite (Autos von Osten, Achse West–Ost = a0), Bits 3–5 Zustand +Y-Seite (Autos von Süden = a1), Bit 6 = schaukelt
def('st_kopf3', 1, 1, 34, (m, v) => { if (m.rec) return; const aX = v & 7, aY = (v >> 3) & 7, sw = (v >> 6) & 1, dx = sw ? 0.5 : 0, dy = sw ? -0.5 : 0, zt = DRAHT(0.5);
  linie(m, [8, 8, zt], [8 + dx, 8 + dy, zt - 1], mulc(SCHW, 1.6), true, 0.3); ampelKasten(m, 7 + dx, 7 + dy, zt - 7, 2, aX, aY); });

// ====================== Ampel Stufe 4: Stahlmast an der Ecke (~1,5× Figurhöhe), Ampel am Mast, Fußgänger-Licht (Hand orange / Männchen weiß), Druckknopf ======================
// Grundstellung (Drehung 0) = Mast für die Autos von Süden: steht an der Nordost-Ecke, Linsen nach +Y. Drehung 3 = für Autos von Osten (Nordwest-Ecke).
const MX = 14, MY = 1.5, KZ = 11, FZ = 5;
const HAND_H = ['  # #   ', '  # # # ', '# # # # ', '# ##### ', '####### ', ' ###### ', '  ####  ', '  ####  '], MANN_H = ['   ##   ', '   ##   ', '  ###   ', ' # ## # ', '   ###  ', '  #  #  ', ' #   #  ', ' #    # '], HAND_N = ['###', '###', ' # '], MANN_N = [' # ', '###', '# #'];
// Fußgänger-Licht: wk 0 = Hand (DON'T WALK, orange), 1 = Männchen (WALK, weiß), 2 = dunkel
function fussLicht(m, wk) { plakat(m, MX, MY + 0.8, FZ, 5, 5, (o, i, j, hd, W2) => { o.c = mulc(SCHW, 1.5); o.sp = 0.5; if (i === 0 || j === 0 || i === W2 - 1 || j === W2 - 1) { o.c = mulc(P.anthr, 0.9); return; }
    const hand = hd ? glyph(HAND_H, i, j, 1, 1) : glyph(HAND_N, i, j, 1, 1), mann = hd ? glyph(MANN_H, i, j, 1, 1) : glyph(MANN_N, i, j, 1, 1);
    if (wk === 1) { if (mann) { o.c = WALKW; o.e = E(WALKW, 2.4); } } else if (hand) { if (wk === 0) { o.c = DONTO; o.e = E(DONTO, 2.8); } else o.c = mulc(DONTO, 0.14); } }, 0.9); }
function mast4(m, lit, a, wk) {   // lit = nur die leuchtenden Vorderseiten (bewegtes Bild), sonst alles mit dunklen Linsen
  if (!lit) { m.tube([MX, MY, 0], [MX, MY, 1], 0.8, o => { o.c = mulc(MASTD, 0.95); o.sp = 0.3; }); m.tube([MX, MY, 1], [MX, MY, 17.5], 0.4, (o, t, k) => { o.c = mulc(mixc(MAST, MASTD, 0.3 + 0.4 * Math.cos(t)), 0.92 + hash(Math.floor(k * 40), 2, 4401) * 0.1); o.sp = 0.5; o.sh = 30; });
    ampelKasten(m, MX - 1, MY + 0.4, KZ, 2, 5, 6);
    linie(m, [MX, MY + 0.5, 3], [MX, MY + 0.5, 3.6], ZINK, true, 0.5); if (m.K > 1) linie(m, [MX, MY + 0.6, 3.5], [MX, MY + 0.6, 3.5], lin('#c9302a'));   // Druckknopf
    grasB(m, MX + 0.9, MY - 0.6, 31); }
  const sY = ampelSeite(lit ? a : 6, 2, KZ); F(m, 'y', MY + 2.4, MX - 1, KZ, 2, 6, 0.6, (o, u, vv) => sY(o, u, vv, 0, 0, KZ + vv, 'y'));
  fussLicht(m, lit ? wk : 2); }
def('st_mast4', 1, 1, 34, (m, v) => { if (m.rec) return; mast4(m, false, 6, 2); });
// st_kopf4 (bewegt, über dem gebackenen Mast): v Bits 0–2 Zustand, Bits 3–4 Fußgänger (0 Hand, 1 Männchen, 2 dunkel)
def('st_kopf4', 1, 1, 34, (m, v) => { if (m.rec) return; mast4(m, true, v & 7, (v >> 3) & 3); });

// ====================== Feldeinfahrt: altes Holzgatter ======================
// Grundstellung (Drehung 0) = Einfahrt nach Norden: Gatter am Nord-Rand des Feldes quer über den Weg. Drehung 1 = nach Osten, 2 = Süden, 3 = Westen.
// v: Bit 0 = offen (steht am Wegrand), Bit 1 = zweite Fassung (anderer Pfosten schief).
def('st_gatter', 1, 1, 26, (m, v) => { if (m.rec) return; const offen = v & 1, alt = (v >> 1) & 1, gy = 1.6, hx = 2.5, lx = 13.5;
  const post = (x, y, h, lean, s) => { for (let z = 0; z < h; z += 0.5) { const xx = x + lean * z / h; kasten(m, xx - 0.4, y - 0.4, z, xx + 0.4, y + 0.4, Math.min(h, z + 0.5), altholz(s), o => { o.c = mulc(HOLZG, 1.2); }, z > 1); } };
  post(hx, gy, 7.5, alt ? 0 : -0.6, 4501); post(lx, gy, 6.5, alt ? 0.7 : 0, 4511);
  // Zaunreste links und rechts (ein Holm hängt herunter)
  linie(m, [hx, gy, 5], [-1.5, gy + 0.2, 4.8], holzL(4521), true); linie(m, [hx, gy, 2.6], [-1.5, gy + 0.2, 2.5], holzL(4522), true); post(-1.6, gy + 0.2, 5.5, 0.4, 4523);
  linie(m, [lx, gy, 4.8], [17.6, gy - 0.1, 4.9], holzL(4524), true); linie(m, [lx, gy, 2.6], [16.6, gy, 0.4], holzL(4525), true); post(17.7, gy - 0.1, 5, -0.3, 4526);
  // Gatterflügel: drei Holme, zwei Stirnhölzer, Schrägstrebe. Angel am linken Pfosten; offen steht er am Wegrand und hängt etwas durch.
  const L = 10.2, an = offen ? 1.5 : 0.03, dx = Math.cos(an), dy = Math.sin(an), o0 = [hx + 0.7, gy + 0.5], p = (l, z) => [o0[0] + dx * l, o0[1] + dy * l, z - (offen ? l * 0.05 : 0)];
  for (const z of [1.6, 3.5, 5.4]) linie(m, p(0, z), p(L, z), holzL(4530 + z * 2), true);
  linie(m, p(0, 1.2), p(0, 6.2), holzL(4541), true); linie(m, p(L, 1.2), p(L, 6), holzL(4542), true); if (m.K > 1) { linie(m, p(5, 1.6), p(5, 5.4), holzL(4544)); linie(m, p(0.3, 1.6), p(L - 0.3, 5.4), holzL(4543)); }
  for (const z of [2.2, 5]) linie(m, [hx + 0.4, gy + 0.4, z], p(0.6, z), lin('#33291f'), false, 0.4);
  if (!offen) linie(m, p(L - 0.8, 3.9), [lx - 0.4, gy + 0.5, 3.9], lin('#33291f'), true, 0.4); else linie(m, [lx - 0.6, gy + 0.3, 3.9], [lx - 0.9, gy + 0.5, 1.9], lin('#4a4038'), false, 0.4);   // Riegel bzw. lose Kette
  grasB(m, hx - 0.4, gy + 1, 41); grasB(m, lx + 0.6, gy + 0.9, 42); grasB(m, hx + 1.4, gy - 0.8, 43); if (offen) grasB(m, o0[0] + dx * 6 - 0.9, o0[1] + dy * 6, 44); });

// ====================== Brücken ======================
// Grundstellung (Drehung 0) = Fahrtrichtung Nord–Süd (entlang Y), Drehung 1 = West–Ost. v: Bit 0 = Land am Nord-Ende, Bit 1 = Land am Süd-Ende
// (in Drehung 1: Bit 0 = Ost-Ende, Bit 1 = West-Ende). Steht kein Land an, kommt in die Feld-Mitte ein Pfeiler bzw. Pfahl-Joch.
const UZ = -2.6;   // Unterkante im Wasser
// Holzsteg für Feldwege: Bohlen, Pfähle im Wasser, Geländer. Bit 2 = alte Laterne an einem Pfosten.
def('st_steg', 1, 1, 24, (m, v) => { if (m.rec) return; const n = v & 1, s = (v >> 1) & 1, lamp = (v >> 2) & 1, x0 = 3.5, x1 = 12.5, dz = 1.4;
  const zAt = () => dz;
  // Bohlen quer zur Laufrichtung, jede etwas anders; Rampen an den Land-Enden
  for (let Y = 0; Y <= 16; Y += m.h5) for (let X = x0; X <= x1; X += m.h5) { const o = m.reset(), b = Math.floor(Y / 1.5), gap = (Y % 1.5) < 0.5; o.fine = true; o.noH = true; o.c = mulc(mixc(HOLZG, HOLZN, 0.25 + hash(b, 7, 4601) * 0.5), (gap ? (m.K > 1 ? 0.55 : 0.78) : 0.88 + hash(b, Math.floor(X * 2), 4602) * 0.2)); if (b === 6 && !gap) o.c = mixc(o.c, HOLZN, 0.55); if (m.K > 1 && !gap && (X === x0 + 0.5 || X === x1 - 0.5) && (Y % 1.5) === 1) o.c = mulc(SCHW, 2); m.put(X, Y, dz, 0, 0, 1); }
  // Längsbalken (Stirnseiten), Enden
  for (const [f, pl] of [['x', x1], ['X', x0]]) F(m, f, pl, 0, 0.4, 16, 1, 0.1, (o, u, vv, iu) => { const Y = f === 'x' ? 16 - u : u; if (0.4 + vv > zAt(Y) - 0.01) { o.skip = true; return; } o.c = mulc(HOLZG2, 0.7 + hash(Math.floor(Y), 2, 4603) * 0.2); });
  for (const [f, pl] of [['y', 16], ['Y', 0]]) F(m, f, pl, x0, 0, x1 - x0, 1.4, 0.1, (o, u, vv) => { o.c = mulc(HOLZG2, vv > 0.9 ? 0.8 : 0.6); });
  // Pfähle und Geländer
  const ys = [n ? 3 : 1, 8, s ? 13 : 15]; for (const x of [x0, x1]) { ys.forEach((y, i) => { const tief = (i === 0 && n) || (i === 2 && s) ? 0 : UZ, lean = i === 1 && x === x1 ? 0.4 : 0, h = 4.9 + (hash(i, x, 4604) > 0.5 ? 0.3 : 0);
      for (let z = tief; z < h; z += 0.5) { const xx = x + lean * Math.max(0, z) / h; kasten(m, xx - 0.45, y - 0.45, z, xx + 0.45, y + 0.45, Math.min(h, z + 0.5), (o, u, vv, X, Y, Z) => { altholz(4605 + i)(o, u, vv, X, Y, Z); if (Z < 0.2) o.c = mixc(mulc(o.c, 0.55), MOOS, 0.4); }, o => { o.c = mulc(HOLZG, 1.12); }, true); } });
    linie(m, [x, ys[0], 4.5], [x, ys[2], 4.5], holzL(4610 + x), true); linie(m, [x, ys[0], 3], [x, ys[2], 3], holzL(4620 + x)); }
  if (lamp) { const lx = x1 + 0.4, ly = ys[1]; kasten(m, lx - 0.5, ly - 0.5, 5.4, lx + 0.5, ly + 0.5, 6.6, o => { o.c = [1, 0.78, 0.4]; o.e = E(P.warm, 2.2); o.sp = 0.5; }, o => { o.c = lin('#2c2620'); }, true); linie(m, [lx, ly, 6.7], [lx, ly, 7.3], lin('#2c2620')); m.light(lx, ly, 6, 46, P.warm, 0.9, 'lamp'); } });
/* 44-WEGE: Holzsteg um Ecken, als T-Stück, Kreuzung oder mehrere Felder breit. v: Bits 0–3 Anschluss Ost/Süd/West/Nord, 4–7 dort Land, 8–11 Ecke SO/SW/NW/NO ist Steg, 12 Laterne, 13 Bohlenrichtung */
def('st_stegk', 1, 1, 24, (m, v) => { if (m.rec) return; const a = 3.5, b = 12.5, dz = 1.4, an = d => (v >> d) & 1, land = d => (v >> (4 + d)) & 1, eck = e => (v >> (8 + e)) & 1, quer = (v >> 13) & 1;
  const voll = (cx, cy) => cx === 1 && cy === 1 ? 1 : cx === 1 ? an(cy === 2 ? 1 : 3) : cy === 1 ? an(cx === 2 ? 0 : 2) : eck(cx === 2 ? (cy === 2 ? 0 : 3) : (cy === 2 ? 1 : 2)), G = [0, a, b, 16], zelle = q => q < a ? 0 : q <= b ? 1 : 2;
  for (let Y = 0; Y <= 16; Y += m.h5) for (let X = 0; X <= 16; X += m.h5) { if (!voll(zelle(X), zelle(Y))) continue; const q = quer ? X : Y, r = quer ? Y : X, o = m.reset(), br = Math.floor(q / 1.5), gap = (q % 1.5) < 0.5; o.fine = true; o.noH = true; o.c = mulc(mixc(HOLZG, HOLZN, 0.25 + hash(br, 7, 4601) * 0.5), (gap ? (m.K > 1 ? 0.55 : 0.78) : 0.88 + hash(br, Math.floor(r * 2), 4602) * 0.2)); if (br === 6 && !gap) o.c = mixc(o.c, HOLZN, 0.55); m.put(X, Y, dz, 0, 0, 1); }
  const pf = (x, y, tief) => { for (let z = tief; z < 5; z += 0.5) kasten(m, x - 0.45, y - 0.45, z, x + 0.45, y + 0.45, Math.min(5, z + 0.5), (o, u, vv, X, Y, Z) => { altholz(4605)(o, u, vv, X, Y, Z); if (Z < 0.2) o.c = mixc(mulc(o.c, 0.55), MOOS, 0.4); }, o => { o.c = mulc(HOLZG, 1.12); }, true); };
  // Ränder: überall, wo eine Zelle offen endet, Stirnbalken, Pfähle und Geländer (nicht zum Land hin)
  for (let cy = 0; cy < 3; cy++) for (let cx = 0; cx < 3; cx++) { if (!voll(cx, cy)) continue; const x0 = G[cx], x1 = G[cx + 1], y0 = G[cy], y1 = G[cy + 1];
    for (let d = 0; d < 4; d++) { const nx = cx + [1, 0, -1, 0][d], ny = cy + [0, 1, 0, -1][d]; if (nx < 0 || ny < 0 || nx > 2 || ny > 2 || voll(nx, ny)) continue;   // Feldrand: dort geht der nächste Steg weiter
      const ox = d === 0 || d === 2, pl = d === 0 ? x1 : d === 2 ? x0 : d === 1 ? y1 : y0, q0 = ox ? y0 : x0, q1 = ox ? y1 : x1, f = ['x', 'y', 'X', 'Y'][d];
      F(m, f, pl, q0, 0.2, q1 - q0, 1.2, 0.1, (o, u, vv) => { o.c = mulc(HOLZG2, vv > 0.9 ? 0.85 : 0.68); });
      const p = q => ox ? [pl, q] : [q, pl], e0 = q0 === 0 ? 0 : q0, e1 = q1; linie(m, [...p(e0), 4.5], [...p(e1), 4.5], holzL(4610 + d), true); linie(m, [...p(e0), 3], [...p(e1), 3], holzL(4620 + d));
      const amLand = q0 === 0 && land(ox ? 3 : 2) ? 1 : q1 === 16 && land(ox ? 1 : 0) ? 2 : 0; const kern = ox ? voll(cx, 1) && !voll(nx, 1) : voll(1, cy) && !voll(1, ny);
      if (q1 - q0 > 6) { const v0 = ox ? voll(cx, 0) && !voll(nx, 0) : voll(0, cy) && !voll(0, ny), v1 = ox ? voll(cx, 2) && !voll(nx, 2) : voll(2, cy) && !voll(2, ny); if (v0 && v1) pf(...p(8), UZ); else { if (!v0) pf(...p(q0), UZ); if (!v1) pf(...p(q1), UZ); } } else if (!kern) pf(...p(q0 === 0 ? 1 : 15), amLand ? 0 : UZ); } }
  if ((v >> 12) & 1) { let l = null; for (const [x, y, d1, d2] of [[b, a, 0, 3], [a, a, 2, 3], [b, b, 0, 1], [a, b, 2, 1]]) if (!l && !(an(d1) && an(d2))) l = [x, y]; if (l) { const lx = l[0], ly = l[1]; kasten(m, lx - 0.5, ly - 0.5, 5.4, lx + 0.5, ly + 0.5, 6.6, o => { o.c = [1, 0.78, 0.4]; o.e = E(P.warm, 2.2); o.sp = 0.5; }, o => { o.c = lin('#2c2620'); }, true); linie(m, [lx, ly, 4.9], [lx, ly, 5.4], lin('#2c2620')); m.light(lx, ly, 6, 46, P.warm, 0.9, 'lamp'); } } });
// Kleine Straßenbrücke: Fahrbahn wie die Straße (Asphalt, Mittellinie, Gehsteige), Beton-Brüstung mit Rohr-Geländer, Pfeiler im Wasser
def('st_bruecke', 1, 1, 24, (m, v) => { if (m.rec) return; const n = v & 1, s = (v >> 1) & 1, dz = 1;
  // Fahrbahn und Gehsteige
  for (let Y = 0; Y <= 16; Y += 0.5) for (let X = 0; X <= 16; X += 0.5) { const o = m.reset(); o.fine = true; o.noH = true; let z = dz;
    const n36 = S36 && S36.an();   /* 36-GRAFIK: Brücke wie die neue Straße */
    if (X < 3 || X >= 13) { const e = (X % 4) < 0.5 || (Y % 4) < 0.5; o.c = n36 ? mulc(mixc(S36.geh, S36.geh2, hash(Math.floor(X / 4), Math.floor(Y / 4), 601)), e ? 0.84 : 0.975 + hash(Math.floor(X * 2), Math.floor(Y * 2), 602) * 0.05) : mulc(mixc(BETON, P.cremeD, hash(Math.floor(X / 4), Math.floor(Y / 4), 601) * 0.5), e ? 0.8 : 0.94 + hash(Math.floor(X * 2), Math.floor(Y * 2), 602) * 0.1); z = dz + 0.3; if (Math.abs(X - 2.75) < 0.3 || Math.abs(X - 13) < 0.3) o.c = n36 ? S36.rand : mulc(P.stein, 1.05); o.sp = 0.08; }
    else { o.c = asph(X, Y); o.sp = 0.12; o.sh = 16; if (n36 ? Math.abs(X - 8) < 0.5 && Y >= 5.5 && Y < 10.5 : Math.abs(X - 8) < 0.8 && ((Y + 2) % 8) < 5) o.c = n36 ? mixc(o.c, S36.linie, 0.62) : mulc(LINIE, 0.9); else if (m.K > 1 && (Math.abs(Y - 0.5) < 0.3 || Math.abs(Y - 15.5) < 0.3)) o.c = mulc(SCHW, 1.6); /* Dehnfuge */ }
    m.put(X, Y, z, 0, 0, 1); }
  // Stirnträger (Beton) außen, darunter Schatten; Widerlager an Land-Enden, sonst Pfeiler in der Mitte
  const seite = (o, u, vv, X, Y, Z) => { const fest = (n && Y < 2.6) || (s && Y > 13.4) || (!n && !s && Math.abs(Y - 8) < 1.6) || ((n ^ s) && Math.abs(Y - (n ? 13.5 : 2.5)) < 1.3);
    if (Z > -0.6) { o.c = mulc(BETON, 0.86 + hash(Math.floor(Y / 4), 1, 4701) * 0.1); if (Z < -0.2) o.c = mulc(BETOND, 0.8); if (fbm(Y * 0.4, Z * 0.9, 4702, 2) > 0.66) o.c = mulc(o.c, 0.86); o.sp = 0.08; return; }
    if (!fest) { o.skip = true; return; } o.c = mulc(BETOND, 0.78 + hash(Math.floor(Y * 2), Math.floor(Z * 2), 4703) * 0.12); if (Z < -1.6) o.c = mixc(mulc(o.c, 0.7), MOOS, 0.45); };
  for (const [f, pl] of [['x', 16], ['X', 0]]) F(m, f, pl, 0, UZ, 16, dz + 0.3 - UZ, 0, (o, u, vv) => { const Y = f === 'x' ? 16 - u : u; seite(o, u, vv, pl, Y, UZ + vv); });
  for (const [f, pl, land] of [['y', 16, s], ['Y', 0, n]]) if (!land) F(m, f, pl, 0, 0, 16, dz, 0, (o, u) => { o.c = mulc(BETOND, 0.7); });
  // Brüstung: Betonpfosten + zwei Rohre
  for (const xa of [0.2, 15]) { if ((v >> (xa < 1 ? 2 : 3)) & 1) continue; /* 44-WEGE: Bit 2/3 = Seite offen (Abzweig oder zweite Spur) */ for (const y of [0.7, 5.6, 10.4, 15.3]) kasten(m, xa, y - 0.5, dz + 0.3, xa + 0.8, y + 0.5, 4.3, (o, u, vv) => { o.c = mulc(BETON, 0.9 + (vv > 2.4 ? 0.08 : 0)); o.sp = 0.08; }, o => { o.c = mulc(BETON, 1.08); }, false);
    for (const z of [2.5, 3.7]) linie(m, [xa + 0.4, 0.7, z], [xa + 0.4, 15.3, z], k => mulc(lin('#4f7868'), 0.9 + (Math.floor(k * 30) % 7 === 0 ? -0.2 : 0.1)), true, 0.5); } });
// Alte Steinbrücke (Landmarke in der Flussaue): Bruchstein-Bogen, bemooste Mauer, Kopfsteinpflaster, vier Eckpfeiler
def('st_steinbruecke', 1, 1, 26, (m, v) => { if (m.rec) return; const dz = 1.2;
  for (let Y = 0; Y <= 16; Y += m.h5) for (let X = 1.5; X <= 14.5; X += m.h5) { const o = m.reset(); o.fine = true; o.noH = true; const bx = Math.floor((X + (Math.floor(Y / 2) % 2)) / 2), by = Math.floor(Y / 2), fu = ((X + (by % 2)) % 2) < 0.5 || (Y % 2) < 0.5; o.c = fu ? mixc(C.mortar, C.moss, hash(bx, by, 4801) > 0.6 ? 0.6 : 0.15) : mulc(C.st[(hash(bx, by, 4802) * 6) | 0], 0.86 + hash(Math.floor(X * 2), Math.floor(Y * 2), 4803) * 0.16); if (Math.abs(X - 5.5) < 0.8 || Math.abs(X - 10.5) < 0.8) o.c = mulc(o.c, 0.88); /* alte Fahrspuren */ o.sp = 0.1; m.put(X, Y, dz, 0, 0, 1); }
  const bogen = Y => -2.7 + 3.1 * Math.sqrt(Math.max(0, 1 - ((Y - 8) / 5.6) ** 2));
  const stein = (o, u, vv, X, Y, Z, s) => { stoneBlocks(o, u, vv, X, Y, Z, s, 3, 1.5, P.stein, P.steinD); const mo = fbm(u * 0.35, vv * 0.5, s + 5, 2); if (Z < -0.9 || mo > 0.62 + Z * 0.035) o.c = mixc(o.c, mo > 0.7 ? C.moss2 : MOOS, Z < -1.6 ? 0.7 : 0.5); o.sp = 0.06; };
  for (const [f, pl] of [['x', 16], ['X', 0]]) F(m, f, pl, 0, UZ, 16, 5 - UZ, 0, (o, u, vv) => { const Y = f === 'x' ? 16 - u : u, Z = UZ + vv, zb = Math.abs(Y - 8) < 5.6 ? bogen(Y) : -9, top = 4.4 + 0.5 * Math.cos((Y - 8) / 8 * 1.5);
    if (Z > top) { o.skip = true; return; } if (Z < zb - 0.01) { o.c = mulc(DUNKELW, 0.8 + 0.5 * (Z - UZ) / 3); o.sp = 0.5; o.bias = -0.6; return; }   // Schatten unter dem Bogen
    if (Z < zb + 0.9 && Math.abs(Y - 8) < 5.6) { const k = Math.floor(Math.atan2(Z + 2.7, Y - 8) * 5); o.c = mulc(mixc(P.stein, P.cremeD, 0.35), (k & 1 ? 0.92 : 1.06)); if (Math.abs(Y - 8) < 0.6) o.c = mulc(o.c, 1.12); /* Schlussstein */ return; }
    stein(o, u, vv, pl, Y, Z, 4810 + (f === 'x' ? 0 : 3)); if (Z > top - 0.6) o.c = mulc(mixc(P.stein, P.cremeD, 0.3), 1.05); });
  // Mauer (Innenseiten + Deckel) mit sanftem Buckel
  for (const [xa, xb] of [[0, 1.5], [14.5, 16]]) for (let Y = 0; Y <= 16; Y += 0.5) { const top = 4.4 + 0.5 * Math.cos((Y - 8) / 8 * 1.5), zt = Math.round(top * 2) / 2;
    for (let X = xa; X <= xb; X += m.h5) { const o = m.reset(); o.fine = true; const cb = Math.floor(Y / 2.5); o.c = mulc(mixc(P.stein, P.cremeD, 0.3), ((Y % 2.5) < 0.5 ? 0.78 : 0.98 + hash(cb, xa, 4820) * 0.12)); if (fbm(X * 0.6, Y * 0.35, 4821 + xa, 2) > 0.6) o.c = mixc(o.c, C.moss2, 0.6); m.put(X, Y, zt, 0, 0, 1); }
    for (let Z = dz; Z < zt; Z += m.h5) { let o = m.reset(); o.fine = true; stein(o, Y, Z, xa, Y, Z, 4830); m.put(xa, Y, Z, -1, 0, 0); o = m.reset(); o.fine = true; stein(o, Y, Z, xb, Y, Z, 4833); m.put(xb, Y, Z, 1, 0, 0); } }
  for (const x of [0, 14.5]) for (const y of [0, 14.5]) kasten(m, x - 0.25, y - 0.25, 0, x + 1.75, y + 1.75, 5.6, (o, u, vv, X, Y, Z) => stein(o, u, vv, X, Y, Z, 4840 + x + y), (o, u, vv) => { o.c = mulc(mixc(P.stein, P.cremeD, 0.35), 1.08); if (u > 0.4 && u < 1.6 && vv > 0.4 && vv < 1.6) o.c = mixc(o.c, C.moss2, 0.5); }, false);
  // Efeu an einer Ecke, Grasbüschel in den Fugen
  for (let k = 0; k < 9; k++) { const o = m.reset(); o.fine = true; o.noH = true; o.c = mulc(k % 3 ? C.leaf2 : C.leaf, 0.9 + hash(k, 1, 4850) * 0.4); m.put(16.05, 13 + hash(k, 2, 4851) * 2.6, 0.5 + hash(k, 3, 4852) * 4, 1, 0, 0); } });

// ====================== Rohbau-Schild „NO ROAD YET“ + Absperrbaken ======================
// Kleines Bauschild (höchstens halbe Haushöhe) als Plakat: in jeder Drehung von vorn lesbar. HD: Schrift „NO ROAD / YET“, normal: Symbol (Straße, rot durchkreuzt).
// Links und rechts je eine rot-weiße Absperrbake mit gelbem Warnlicht.
const KW_SYM = ['...............', '....rr...rr....', '.ggggrr.rrgggg.', '.gwwggrrrggwwg.', '.gwwggrrrggwwg.', '.ggggrr.rrgggg.', '....rr...rr....', '...............'];
def('st_keinweg', 1, 1, 30, (m, v) => { if (m.rec) return; const r = BBR[m.rot || 0], l1 = mrows('NO ROAD'), l2 = mrows('YET'), at = u => [8 + u * r[0], 8 + u * r[1]];
  for (const u of [-6, 6]) { const p = at(u); linie(m, [p[0], p[1], 0], [p[0], p[1], 3.5], holzL(4901 + u), true); }
  plakat(m, 8, 8, 3, 15, 8, (o, i, j, hd, W2, H2) => { const b = Math.floor(j / (hd ? 5.34 : 2.67)); o.c = mulc(mixc(BRETT, BRETT2, hash(b, 3, 4910)), 0.94 + hash(i >> (hd ? 2 : 1), b, 4911) * 0.1); o.sp = 0.05;
    if (i === 0 || i === W2 - 1 || j === H2 - 1) o.c = mulc(BRETT2, 0.75); if (j === 0) o.c = mulc(BRETT, 1.12);
    if (hd) { if (glyph(l1, i, j, 2, 2)) o.c = SCHW; else if (glyph(l2, i, j, 10, 9)) o.c = ROTF; else if ((i === 1 || i === W2 - 2) && (j === 4 || j === 11)) o.c = mulc(SCHW, 2.4); }
    else { const ch = KW_SYM[j][i]; if (ch === 'r') o.c = ROTF; else if (ch === 'g') o.c = P.asphalt; else if (ch === 'w') o.c = LINIE; } });
  for (const [u, s] of [[-11, 0], [11, 1]]) { const p = at(u), q = [p[0] + 2.2, p[1] + 2.2];   // Baken stehen etwas vor der Tafel
    for (const du of [-1.5, 1.5]) { const f = [q[0] + du * r[0], q[1] + du * r[1]]; linie(m, [f[0], f[1], 0], [f[0], f[1], 4], lin('#b9b2a2'), false, 0.3); }
    plakat(m, q[0], q[1], 2, 5, 2, (o, i, j, hd) => { o.c = (Math.floor((i + j) / (hd ? 2 : 1)) + s) % 2 ? lin('#d0362a') : SCHILDW; }, 0.8);
    plakat(m, q[0], q[1], 4.5, 1, 1, o => { o.c = [1, 0.62, 0.05]; o.e = E(LGELB, 1.6); o.sp = 0.6; }, 0.8); }
  grasB(m, 4, 9.5, 51); });

// ====================== Pkw in 4 Fahrtrichtungen mit Bremslicht ======================
// v: Bits 0–1 Fahrtrichtung (0 Ost, 1 Süd, 2 West, 3 Nord – wie VERKEHR c.r), Bits 2–4 Farbe, Bits 5–6 Klasse (0 kleiner Schrägheck mit Rost,
// 1 Limousine mit Chromleiste, 2 Kombi mit Holzdekor und Dachträger), Bit 7 Taxi, Bit 8 Bremslicht (sieht man nur von hinten: Richtung 2/3).
function rad(m, ax, c, pl, r) { const tyre = lin('#1e2026'); disc(m, ax ? 'x' : 'y', pl, c, 1.05, r, (o, d) => { if (d > r * 0.55) { o.c = tyre; o.sp = 0.1; } else { o.c = d < r * 0.22 ? mulc(P.chrom, 0.6) : P.chrom; o.sp = 0.6; o.sh = 30; } o.noH = true; }); }
function auto(m, v) { const r = v & 3, ax = r & 1, neg = r >= 2, kl = (v >> 5) & 3, taxi = (v >> 7) & 1, br = (v >> 8) & 1, hd = m.K > 1;
  const L = kl === 0 ? 6.8 : kl === 2 ? 8 : 7.6, Wd = 3.6, col = taxi ? lin('#f2c21c') : mulc(CARC[(v >> 2) & 7], kl === 0 ? 0.82 : 1), cD = mulc(col, 0.68);
  const bx = ax ? 8 - Wd / 2 : 8 - L / 2, by = ax ? 8 - L / 2 : 8 - Wd / 2, lo = l => neg ? L - l : l;
  const B = (l0, q0, z0, l1, q1, z1, side, top) => { const a0 = Math.min(lo(l0), lo(l1)), a1 = Math.max(lo(l0), lo(l1)); ax ? m.box(bx + q0, by + a0, z0, bx + q1, by + a1, z1, side, top) : m.box(bx + a0, by + q0, z0, bx + a1, by + q1, z1, side, top); };
  const lOf = (X, Y) => { const a = ax ? Y - by : X - bx; return neg ? L - a : a; }, lang = f => f === (ax ? 'x' : 'y');   // lang = Längsseite, sonst Stirnseite
  const c0 = kl === 0 ? 1 : kl === 2 ? 0.5 : 1.8, c1 = kl === 0 ? 4.4 : kl === 2 ? 5.6 : 5.4, zr = 2.6, zd = 4.6;   // Kabine von c0 bis c1 (Heck … Bug)
  B(0, 0, 0.9, L, Wd, zr, (o, u, vv, X, Y, Z, f) => { const l = lOf(X, Y); o.c = col; o.sp = 0.55; o.sh = 44;
    if (lang(f)) { if (Z < 1.4) { o.c = cD; return; }
      if (kl === 2 && Z >= 1.5 && Z < 2.3 && l > 0.6 && l < L - 0.6) { o.c = mulc(lin('#8a5a30'), hd && (Math.floor(l * 2) % 3 === 0) ? 0.85 : 1.02); o.sp = 0.2; }
      else if (kl === 1 && !taxi && hd && Math.abs(Z - 2) < 0.26) { o.c = P.chrom; o.sp = 0.8; } else if (taxi && Z >= 1.9 && Z < 2.5) o.c = (Math.floor(l) + Math.floor(Z * 2)) % 2 ? SCHW : SCHILDW;
      if (hd && kl === 0 && l < 1.6 && Z < 2 && hash(Math.floor(l * 2), Math.floor(Z * 2), 5001) > 0.5) o.c = mixc(col, P.rost, 0.7);
      if (hd && (Math.abs(l - c0 - 0.2) < 0.2 || Math.abs(l - (c0 + c1) / 2) < 0.2 || Math.abs(l - c1) < 0.2) && Z > 1.5) o.c = cD;   // Türfugen
      if (hd && Math.abs(l - (c0 + c1) / 2 + 0.7) < 0.3 && Math.abs(Z - 2.6) < 0.2) { o.c = P.chrom; o.sp = 0.8; } return; }
    // Stirnseite: Bug (Scheinwerfer, Grill) oder Heck (Rücklichter, Kennzeichen)
    const q = u, au = q < 1.1 || q > Wd - 1.1; if (Z < 1.4) { o.c = P.chrom; o.sp = 0.8; return; }
    if (!neg) { if (au && Z >= 1.5 && Z < 2.3) { o.c = lin('#fff2c8'); o.e = E(P.warm, 1.5); o.sp = 0.8; } else if (!au && Z >= 1.5 && Z < 2.3) { o.c = hd && (Math.round(q * 2) % 2) ? mulc(P.chrom, 0.6) : mulc(SCHW, 1.6); o.sp = 0.5; } }
    else { if (au && Z >= 1.5 && Z < 2.3) { o.c = br ? [1, 0.12, 0.06] : lin('#8e1812'); o.e = E(LROT, br ? 2.6 : 0.3); o.sp = 0.6; } else if (hd && !au && Z >= 1.5 && Z < 2.2 && Math.abs(q - Wd / 2) < 0.8) o.c = SCHILDW; } },
    (o, u, vv, X, Y) => { const l = lOf(X, Y); o.c = mulc(col, 1.07); o.sp = 0.6; o.sh = 50; if (hd && l > c1 + 0.4 && Math.abs(l - (c1 + L) / 2) < 0.2) o.c = mulc(col, 0.92); });
  // Kabine: große helle Scheiben, Säulen in Wagenfarbe
  B(c0, 0.3, zr, c1, Wd - 0.3, zd, (o, u, vv, X, Y, Z, f) => { const l = lOf(X, Y); o.c = mulc(col, 0.95); o.sp = 0.5;
    if (Z > zd - 0.3) return; if (lang(f)) { if (l < c0 + 0.3 || l > c1 - 0.3 || (hd && Math.abs(l - (c0 + c1) / 2 - (kl === 2 ? 0.6 : 0)) < 0.25)) return; } else if (u < 0.3 || u > Wd - 0.9) return;
    o.c = lang(f) ? P.glasT : mulc(P.glasT, 0.8); o.sp = 0.95; o.sh = 70; if (hd && Z < zr + 0.3) o.c = mulc(P.glasT, 0.7); },
    (o, u, vv, X, Y) => { o.c = kl === 1 && !taxi ? mulc(col, 0.8) : mulc(col, 1.05); o.sp = kl === 1 ? 0.25 : 0.55; o.sh = 40; });   // Limousine: Vinyldach
  for (const l of [1.5, L - 1.6]) { const a = lo(l); ax ? rad(m, 1, by + a, bx + Wd + 0.05, 1.05) : rad(m, 0, bx + a, by + Wd + 0.05, 1.05); }
  // Kombi: Koffer auf dem Dachträger · Taxi: Dachschild · kleiner Wagen: Antenne
  const mid = (l, q) => ax ? [bx + q, by + lo(l)] : [bx + lo(l), by + q];
  if (kl === 2 && !taxi) { if (hd) for (const q of [0.5, Wd - 0.5]) { const p0 = mid(c0 + 0.5, q), p1 = mid(c1 - 0.6, q); linie(m, [p0[0], p0[1], zd + 0.4], [p1[0], p1[1], zd + 0.4], P.chrom, false, 0.8); }
    const k0 = mid(c0 + 1.2, 0.9), k1 = mid(c0 + 3.2, Wd - 0.9); m.box(Math.min(k0[0], k1[0]), Math.min(k0[1], k1[1]), zd + 0.4, Math.max(k0[0], k1[0]), Math.max(k0[1], k1[1]), zd + 1.4, o => { o.c = lin('#7a4e2c'); o.noH = true; }, o => { o.c = lin('#a06c3e'); o.noH = true; }); }
  if (taxi) { const p = mid((c0 + c1) / 2, Wd / 2); m.box(p[0] - (ax ? 0.9 : 0.5), p[1] - (ax ? 0.5 : 0.9), zd, p[0] + (ax ? 0.9 : 0.5), p[1] + (ax ? 0.5 : 0.9), zd + 0.9, o => { o.c = SCHILDW; o.e = E(P.nGelb, 1.6); o.noH = true; }); }
  if (kl === 0 && hd) { const p = mid(0.3, 0.5); linie(m, [p[0], p[1], zr], [p[0], p[1], zr + 1.8], P.chrom, false, 0.8); }
}
def('st_auto', 1, 1, 40, (m, v) => { if (m.rec) return; auto(m, v); });

// ====================== Boden: Zebra an Kreuzungs-Armen, Ampel-Schatten, Wasser unter Brücken, Feldweg mit Grasnarbe ======================
const TER = { BRUECKE: 6, STEG: 7 };
// Feldeinfahrten laut Konzept 3.6b: [x, y, Richtung der Einfahrt 0 Ost · 1 Süd · 2 West · 3 Nord] je Feld; das zweite Feld trägt das Gatter
const EINFAHRT = [[48, 14, 3], [48, 13, 3], [58, 16, 1], [58, 17, 1], [66, 16, 1], [66, 17, 1], [74, 14, 3], [74, 13, 3], [21, 36, 2], [20, 36, 2], [23, 32, 0], [24, 32, 0], [21, 49, 2], [20, 49, 2], [23, 50, 0], [24, 50, 0]];
const GW = new Set(EINFAHRT.map(e => e[1] * 4096 + e[0])); for (let y = 2; y <= 14; y++) GW.add(y * 4096 + 50);   // + alter Sternwarten-Weg
const API = { TER, EINFAHRT, alleFeldwege: false,
  // welche Feldweg-Felder die Grasnarbe bekommen (überschreibbar). Standard: Einfahrten + Sternwarten-Weg, nur in Spielen mit freien Wegen
  grasweg: (x, y) => { const S = window.SIM && SIM.S; return !!(S && S.flags && S.flags.wegeFrei) && GW.has(y * 4096 + x); },
  steinBruecke: (x, y) => x === 70 && y === 22 };
const g0 = A.ground; let curT = null;
const B_ = q => q === TER.BRUECKE || q === TER.STEG;
const isGW = (i, j) => API.alleFeldwege || API.grasweg(i, j);
const tStr = (i, j) => { const q = curT(i, j); return q === TER.BRUECKE ? 4 : q === TER.STEG ? 3 : q; };
const tWas = (i, j) => { const q = curT(i, j); return B_(q) ? 2 : q; };
const tWie = (i, j) => { const q = curT(i, j); return B_(q) ? 2 : q === 3 && isGW(i, j) ? 0 : q; };
const tDirt = (i, j) => { const q = curT(i, j); return q === TER.BRUECKE ? 2 : q === TER.STEG ? 3 : q; };
// Kreuzungs-Stufen je Feld (für den Ampel-Schatten), neu wenn VERKEHR.stand sich ändert
let kzStand = -1, kzMap = new Map();
function kz(VK) { const st = VK.stand | 0; if (st !== kzStand) { kzStand = st; kzMap = new Map(); for (const k of VK.kreuzungen()) kzMap.set(k.y * 4096 + k.x, k); } return kzMap; }
function strasseExtra(g, X, Y, sx, sy, ti, tj, t) { const VK = window.VERKEHR; if (!VK || !VK.zebraArm) return g; const lx = X - ti * 16, ly = Y - tj * 16;
  const zb = t === 4 ? VK.zebraArm(ti, tj) : 0;
  if (zb) { let a, q; if (zb & 1) { a = 16 - lx; q = ly; } else if (zb & 4) { a = lx; q = ly; } else if (zb & 2) { a = 16 - ly; q = lx; } else { a = ly; q = lx; }
    if (a >= 1 && a < 7 && q >= 3 && q < 13) { let c = window.GRAFIK36 && G36.teile.strasse ? G36.asphalt(X, Y) /* 36-GRAFIK */ : asph(X, Y); const streifen = (Math.floor((q - 3) / 1.667) % 2) === 0, spur = Math.abs(q - 5.5) < 1 || Math.abs(q - 10.5) < 1, w = fbm(X * 0.55, Y * 0.55, 941, 2);
      g.h = 0; g.sp = 0.12; g.sh = 16; g.wet = 0; g.kind = 1;
      if (streifen) { if (w > (spur ? 0.4 : 0.22)) { c = mulc(LINIE, 0.84 + hash(sx, sy, 607) * 0.12); g.h = 0.1; g.sp = 0.2; } else c = mixc(c, LINIE, 0.22); }   // abgefahren: in den Fahrspuren fehlt Farbe
      g.c = c; return g; } }
  const k = kz(VK).get(tj * 4096 + ti);
  if (k && k.lv === 3) { const d = Math.hypot(lx - 9.6, (ly - 6.2) * 1.15); if (d < 2.6 && lx >= 3 && lx < 13 && ly >= 3 && ly < 13) g.c = mulc(g.c, 1 - 0.3 * Math.min(1, (2.6 - d) / 1.1)); }   // Schatten der hängenden Ampel
  return g; }
// Feldweg mit Grasnarbe: zwei Fahrspuren, Gras in der Mitte, ausgefranste Ränder. Schließt an Feldweg, Straße, Brücke und Steg an.
const fahrbar = q => q === 3 || q === 4 || q === 5 || q === TER.BRUECKE || q === TER.STEG;
const dSeg = (px, py, ax, ay, bx, by) => { const vx = bx - ax, vy = by - ay, t = clamp(((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy), 0, 1); return Math.hypot(px - ax - vx * t, py - ay - vy * t); };
function feldweg(X, Y, sx, sy, ti, tj) { const g = g0(X, Y, sx, sy, tWie); if (g.kind === 3) return g; const lx = X - ti * 16, ly = Y - tj * 16;
  const e = fahrbar(curT(ti + 1, tj)), s = fahrbar(curT(ti, tj + 1)), w = fahrbar(curT(ti - 1, tj)), n = fahrbar(curT(ti, tj - 1)), cnt = e + s + w + n;
  let d = 99, mitte = false, ende = 0;
  if (cnt === 2 && !(e && w) && !(n && s)) d = Math.abs(Math.hypot(lx - (e ? 16 : 0), ly - (s ? 16 : 0)) - 8);   // Kurve
  else if (cnt === 0) { d = Math.hypot(lx - 8, ly - 8) + 1.5; ende = 1; }
  else if (cnt === 1) { const ux = e ? 1 : w ? -1 : 0, uy = s ? 1 : n ? -1 : 0, ex = 8 - ux * 4, ey = 8 - uy * 4; d = dSeg(lx, ly, ex, ey, 8 + ux * 9, 8 + uy * 9);   // Ende: läuft bis kurz vor den Feldrand (dort steht das Gatter), Spuren laufen aus
    ende = clamp((2 - ((lx - ex) * ux + (ly - ey) * uy)) / 4.5, 0, 1); d += ende * 1.2; }
  else { if (e) d = Math.min(d, dSeg(lx, ly, 8, 8, 17, 8)); if (w) d = Math.min(d, dSeg(lx, ly, 8, 8, -1, 8)); if (s) d = Math.min(d, dSeg(lx, ly, 8, 8, 8, 17)); if (n) d = Math.min(d, dSeg(lx, ly, 8, 8, 8, -1));
    if (cnt >= 3) mitte = Math.hypot(lx - 8, ly - 8) < 4.2; }
  const dn = d + (fbm(X * 0.21, Y * 0.21, 951, 2) - 0.5) * 2 + (fbm(X * 0.7, Y * 0.7, 952, 2) - 0.5) * 0.7, hs = hash(sx, sy, 953);
  if (dn > 5.7) return g; const wiese = g.c;
  g.sp = 0.05; g.sh = 8; g.wet = 0; g.kind = 1;
  if (dn > 4.5) { g.c = mixc(wiese, C.dirt2, 0.22 * (5.7 - dn) / 1.2 + (hs > 0.8 ? 0.2 : 0)); return g; }   // plattgetretener Rand
  const n2 = fbm(X * 0.18, Y * 0.18, 231, 3), erde = mulc(mixc(C.dirt, C.dirt2, n2), 0.86 + hash(sx, sy, 232) * 0.2);
  const narbe = !mitte && dn < 1.5 - ende * 1.2 + (hs - 0.5) * 0.5;
  if (narbe) { g.c = mulc(mixc(wiese, C.gDry, 0.3), 0.92 + hs * 0.2); g.h = 0.8 + hs * 0.5; if (hs > 0.9) g.c = mixc(g.c, C.gTip, 0.6); return g; }   // Grasnarbe
  if (dn > 3.5) { if (hs < (dn - 3.5) * 0.75) { g.c = mulc(mixc(wiese, C.dirt2, 0.15), 0.95); g.h = 0.7; return g; } g.c = mulc(erde, 1.06); g.h = 0.4; return g; }   // Schulter: Gras wächst herein
  const spur = Math.abs(dn - 2.6) < 0.95 || mitte;
  g.c = spur ? mulc(erde, 0.82) : mulc(erde, 1.02); g.h = spur ? -0.3 : 0.3 + n2 * 0.3;
  const px = Math.floor(X / 2.2), py = Math.floor(Y / 2.2), ph = hash(px, py, 233); if (ph < (spur ? 0.05 : 0.13)) { const cx = (px + 0.5) * 2.2, cy = (py + 0.5) * 2.2, dd = (X - cx) ** 2 + (Y - cy) ** 2; if (dd < 1) { g.c = mulc(C.peb[(ph * 40 | 0) % 3], 0.85 + hash(px, py, 234) * 0.3); g.h = 0.8 - dd * 0.4; g.sp = 0.15; g.sh = 14; } }
  if (spur) { const pud = fbm(X * 0.035 + 3, Y * 0.05, 211, 3); if (pud > 0.62) { const k = clamp((pud - 0.62) * 6, 0, 1); g.wet = k; g.c = mulc(g.c, 1 - 0.5 * k); g.sp = 0.25 + k * 0.85; g.sh = 20 + k * 100; } }   // Pfützen nur in den Spuren
  return g; }
function boden(X, Y, sx, sy, terr) { const ti = Math.floor(X / 16), tj = Math.floor(Y / 16), t = terr(ti, tj), alt = curT; curT = terr; let g;
  if (B_(t)) g = g0(X, Y, sx, sy, tWas);
  else if (t === 4 || t === 5) g = strasseExtra(g0(X, Y, sx, sy, tStr), X, Y, sx, sy, ti, tj, t);
  else if (t === 3) g = isGW(ti, tj) ? feldweg(X, Y, sx, sy, ti, tj) : g0(X, Y, sx, sy, tDirt);
  else g = g0(X, Y, sx, sy, tWie);
  curT = alt; return g; }
A.ground = boden; A.groundVorStrassen = g0;

// ====================== Schnittstelle für render.js (window.STRASSENART) ======================
const ROT_ARM = [3, 0, 1, 2];   // Arm-Richtung (0 Ost, 1 Süd, 2 West, 3 Nord) → Drehung des Schildes / Mastes
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
// Feste Teile aller Kreuzungen: [{ id, v, rot, x, y }] – in buildInst als normale Instanzen (neu holen, wenn VERKEHR.stand sich ändert)
API.instanzen = VK => { const out = []; if (!VK || !VK.kreuzungen) return out;
  for (const k of VK.kreuzungen()) { const h = (k.x * 7 + k.y * 13) & 3;
    if (k.lv === 1 || k.lv === 2) { const haupt = k.arme & ~k.neben, pd = haupt & 2 ? 1 : haupt & 1 ? 0 : haupt & 4 ? 2 : haupt & 8 ? 3 : -1;   // ein PED-XING-Schild je Kreuzung, möglichst mit sichtbarer Vorderseite
      for (let d = 0; d < 4; d++) { if (!(k.arme >> d & 1)) continue; const nb = k.neben >> d & 1, id = nb ? (k.lv === 1 ? 'st_stop' : 'st_yield') : k.lv === 2 && d === pd ? 'st_ped' : null; if (id) out.push({ id, v: (h + d) & 3, rot: ROT_ARM[d], x: k.x + DX[d], y: k.y + DY[d], kz: k }); } }
    else if (k.lv === 3) out.push({ id: 'st_ampel3', v: h & 3, rot: 0, x: k.x, y: k.y, kz: k });
    else if (k.lv >= 4) for (const d of [0, 1]) if (k.arme >> d & 1) out.push({ id: 'st_mast4', v: 0, rot: ROT_ARM[d], x: k.x, y: k.y, kz: k }); }   // nur die beiden hinteren Ecken (Ost- und Süd-Arm): Vorderseiten sichtbar, Kreuzung bleibt frei
  return out; };
// Brücke/Steg auf Feld (x, y): { id, v, rot } oder null. terr(x, y) = Gelände-Kennzahl
API.bruecke = (terr, x, y) => { const t = terr(x, y); if (!B_(t)) return null; const off = q => q != null && q !== 2 && !B_(q), weg = q => fahrbar(q);
  const ns = weg(terr(x, y - 1)) || weg(terr(x, y + 1)), we = weg(terr(x + 1, y)) || weg(terr(x - 1, y)), laengs = ns || !we;   // Achse: dorthin, wo ein Weg anschließt
  const v = laengs ? (off(terr(x, y - 1)) ? 1 : 0) | (off(terr(x, y + 1)) ? 2 : 0) : (off(terr(x + 1, y)) ? 1 : 0) | (off(terr(x - 1, y)) ? 2 : 0);
  const W44 = window.W32GROUND, am = W44 && W44.arme ? W44.arme(terr, x, y) : 0;   /* 44-WEGE: Anschlüsse Ost 1, Süd 2, West 4, Nord 8 */
  if (am) { const lg = (am & 10) && !(am & 5) ? true : (am & 5) && !(am & 10) ? false : null, Q = [[1, 0], [0, 1], [-1, 0], [0, -1]], lamp = ((x * 3 + y * 5) % 3) === 0 ? 1 : 0;
    const vv = l => l ? (off(terr(x, y - 1)) ? 1 : 0) | (off(terr(x, y + 1)) ? 2 : 0) : (off(terr(x + 1, y)) ? 1 : 0) | (off(terr(x - 1, y)) ? 2 : 0);
    if (t === TER.STEG) { if (lg !== null) return { id: 'st_steg', v: vv(lg) | lamp << 2, rot: lg ? 0 : 1, x, y };
      let w = am | lamp << 12; for (let d = 0; d < 4; d++) { const q = terr(x + Q[d][0], y + Q[d][1]); if ((am >> d & 1) && off(q)) w |= 16 << d; const e = Q[d], f = Q[(d + 1) & 3]; if ((am >> d & 1) && (am >> ((d + 1) & 3) & 1) && B_(terr(x + e[0] + f[0], y + e[1] + f[1]))) w |= 256 << d; }
      let rx = 1, ry = 1; for (const s of [1, -1]) { for (let n = 1; n < 5 && terr(x + s * n, y) === t; n++) rx++; for (let n = 1; n < 5 && terr(x, y + s * n) === t; n++) ry++; } if (rx > ry) w |= 8192;
      return { id: 'st_stegk', v: w, rot: 0, x, y }; }
    if (!API.steinBruecke(x, y)) { let l = lg; if (l === null) { let rx = 1, ry = 1; for (const s of [1, -1]) { for (let n = 1; n < 5 && B_(terr(x + s * n, y)); n++) rx++; for (let n = 1; n < 5 && B_(terr(x, y + s * n)); n++) ry++; } l = ry >= rx; }
      const o1 = l ? am & 4 : am & 8, o2 = l ? am & 1 : am & 2; return { id: 'st_bruecke', v: vv(l) | (o1 ? 4 : 0) | (o2 ? 8 : 0), rot: l ? 0 : 1, x, y }; } }
  if (t === TER.STEG) return { id: 'st_steg', v: v | (((x * 3 + y * 5) % 3) === 0 ? 4 : 0), rot: laengs ? 0 : 1, x, y };
  return { id: API.steinBruecke(x, y) ? 'st_steinbruecke' : 'st_bruecke', v, rot: laengs ? 0 : 1, x, y }; };
// Gatter der Feldeinfahrten (zweites Feld jeder Einfahrt): [{ id, v, rot, x, y }]
API.gatter = () => { const out = []; for (let i = 1; i < EINFAHRT.length; i += 2) { const e = EINFAHRT[i]; out.push({ id: 'st_gatter', v: 1 | ((i >> 1) & 1) << 1, rot: [1, 2, 3, 0][e[2]], x: e[0], y: e[1] }); } return out; };
// Schild „NO ROAD YET“ vor einem Gebäude: door = Tür in Feld-Einheiten relativ zum Gebäude (Modell S.door), rot = Drehung des Gebäudes
API.keinWeg = (b, door, rot, schmal) => { const d = door || [0.5, 1.2], r = (rot | 0) & 3, ix = [0, 0.45, 0, -0.45][r], iy = [-0.45, 0, 0.45, 0][r]; return { id: 'st_keinweg', v: schmal ? 1 : 0, rot: r, x: b.x + d[0] - 0.5 + ix, y: b.y + d[1] - 0.5 + iy }; };
// Auto: Kennung des Bildes aus dem Auto-Objekt (c.v wie bisher: Farbe << 1, Klasse << 4, Taxi << 6; c.r, c.brems von VERKEHR)
API.autoV = c => { const r = c.r != null ? c.r & 3 : (c.dir & 1), v = c.v | 0; return r | ((v >> 1) & 7) << 2 | ((v >> 4) & 3) << 5 | ((v >> 6) & 1) << 7 | (c.brems && r >= 2 ? 256 : 0); };
API.auto = c => A.model('st_auto', API.autoV(c));
// Bewegte Ampel-Bilder. api = { spr: drawSpriteFast, A, OX, OY, cx, cy, VW, VH }, tk = Sekunden (Wind-Schaukeln)
const AX = [0, 1, 0, 1];
API.zeichne = (api, VK, tk) => { if (!VK || !VK.lichter) return 0; const L = VK.lichter(), M = kz(VK); let n = 0;
  for (let i = 0; i < L.length; i++) { const o = L[i], sx = api.OX + (o.x - o.y) * 16 - api.cx, sy = api.OY + (o.x + o.y) * 8 - api.cy; if (sx < -30 || sy < -10 || sx > api.VW + 30 || sy > api.VH + 50) continue;
    const k = M.get(o.y * 4096 + o.x), arme = k ? k.arme : 15, bx0 = api.OX + (o.x - o.y) * 16, by0 = api.OY + (o.x + o.y) * 8, occ = (o.x + o.y) * 16 + 38;
    if (o.lv === 3) { const sw = Math.sin((tk || 0) * 1.7 + o.x * 2.1 + o.y) > 0.72 ? 64 : 0, sp = A.model('st_kopf3', (arme & 1 ? o.a0 : 5) | (arme & 2 ? o.a1 : 5) << 3 | sw); api.spr(sp, Math.round(bx0 - sp.ax), Math.round(by0 - sp.ay), api.cx, api.cy, occ); n++; }
    else for (let d = 0; d < 2; d++) { if (!(arme >> d & 1)) continue; const rot = ROT_ARM[d];   // nur Ost- und Süd-Arm tragen einen Mast
      const a = AX[d] ? o.a1 : o.a0, wk = a >= 3 ? 2 : (AX[d] ? o.walk0 : o.walk1) ? 1 : 0, sp = A.model('st_kopf4', a | wk << 3, rot); api.spr(sp, Math.round(bx0 - sp.ax), Math.round(by0 - sp.ay), api.cx, api.cy, occ + 4); n++; } }
  return n; };
// Weicher Lichtschein der Ampeln bei Dämmerung/Nacht (im Nebel größer): Einträge für die Liste der bewegten Lichter [x, y, Radius, Farbe, Stärke]
const GLOW = [[1.7, 0.25, 0.18], [1.6, 0.95, 0.15], [0.2, 1.5, 0.6], [1.6, 0.95, 0.15]];
API.lichter = (dyn, toScreen, cx, cy, dark, VK, nebel, VW, VH) => { if (!VK || !VK.lichter || !(dark > 0.18)) return; const L = VK.lichter(), R = 13 * (1 + 0.6 * (nebel || 0)), I = 0.42 * Math.min(1, dark * 1.3);
  for (let i = 0; i < L.length; i++) { const o = L[i], X = o.x * 16 + 8, Y = o.y * 16 + 8, p = toScreen(X + 3, Y + 3, 0), vx = Math.round(p[0] - cx), vy = Math.round(p[1] - cy); if (vx < -R || vy < -R || (VW && vx > VW + R) || (VH && vy > VH + R)) continue;
    if (o.a0 !== 4) dyn.push([vx + 5, vy, R, GLOW[o.a0], I]); if (o.a1 !== 4) dyn.push([vx - 5, vy, R, GLOW[o.a1], I]); } };
// Bilder vorab bauen (je Aufruf höchstens n Stück) – damit beim ersten Auto / der ersten Ampel kein Bild stockt. Liefert, wie viele noch fehlen.
let warm = null;
API.vorwaermen = n => { if (!warm) { warm = []; for (const a of [[0, 2], [2, 0], [0, 0], [1, 0], [3, 4], [4, 4], [5, 0], [5, 2], [5, 1], [0, 5], [2, 5], [1, 5]]) for (const s of [0, 64]) warm.push(['st_kopf3', a[0] | a[1] << 3 | s, 0]);
    for (const rot of [0, 3]) for (const q of [0, 8, 2, 10, 1, 9, 19, 20]) warm.push(['st_kopf4', q, rot]); for (let v = 0; v < 512; v++) if (!(v & 256) || (v & 3) >= 2) warm.push(['st_auto', v, 0]); }
  for (let i = 0; i < (n || 1) && warm.length; i++) { const w = warm.shift(); A.model(w[0], w[1], w[2]); } return warm.length; };
API.ids = ['st_stop', 'st_yield', 'st_ped', 'st_ampel3', 'st_kopf3', 'st_mast4', 'st_kopf4', 'st_gatter', 'st_steg', 'st_stegk', 'st_bruecke', 'st_steinbruecke', 'st_keinweg', 'st_auto'];
window.STRASSENART = API;
})();
