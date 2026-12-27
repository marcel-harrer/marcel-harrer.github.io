// Fogwick – 29-SCHULE Grafik: Hauptschule „Fogwick Junior High“ → Gymnasium „Fogwick High School“ (4×3, 4 Stufen), College-Gelände
// (Old Main 2×2 / 3×3, Uhrturm, Torbogen, Fahrradständer, Getränkeautomat, Anschlagbrett, Fahnenmast) und benannte Wohnheime (Halls).
// Stil und Werkzeug wie art-dienste.js / art-k3.js (window.WART.K2), normal und HD (m.K > 1). Lädt nach flaechen-art.js und VOR sim.js.
// Kennungen: jhs1..4 (+ hauptschule = jhs1) · cp_main2 / cp_main3 (v = Campus-Stufe − 1) · cp_uhr · cp_tor · cp_rad · cp_auto · cp_brett · cp_fahne
//            hall1..4 (v & 3 = Variante des Wohnheims, (v >> 2) & 7 = Hall 0–7) · campusfl (Bild fürs Baumenü)
// Gelände: hängt sich an window.FLART (GRUND, TEIL, teil, kante, bodenPlan) – nur für Flächen der Art „campus“, alles andere bleibt unverändert.
(() => {
'use strict';
const K = window.WART && WART.K2; if (!K || !K.hd) { console.warn('art-campus: WART.K2 fehlt'); return; }
const { def, P, C, E, lin, mulc, mixc, hash, fbm, pick, mFlat, gnd, disc, bench, lampGlobe, slate, Q, win } = K, HD = K.hd;
const R2 = x => Math.round(x * 2), hdOn = () => HD.on();
const NAVY = lin('#1d3461'), NAVYD = lin('#13223f'), GOLD = lin('#e3b443'), GOLDD = lin('#a8802a'), IRON = lin('#2b2d32'), DARK = lin('#15161c'), CREAM = lin('#efe5c8'),
  IVY = lin('#3f6e2e'), IVY2 = lin('#5c8c3a'), IVY3 = lin('#2c5222'), HOLZ = lin('#b88a52'), ZINK = lin('#aab4ba'), ORANGE = lin('#e0782a'), GLAS_O = lin('#5f8aa2'), GLAS_U = lin('#2f4a60'), HIGL = lin('#cfe4ee'),
  BOARD = lin('#2f5a3c'), BOARD2 = lin('#22442c'), KORK = lin('#b7864e');
// Hall-Farben (Konzept D.5): Bernstein, Dunkelblau, Moosgrün, Ziegelrot, Taubenblau, Weiß-Grün, Weinrot, Apfelgrün
const HALLC = [lin('#e0a032'), lin('#22407a'), lin('#4f6e34'), lin('#a8462e'), lin('#7c97b8'), lin('#e8efe2'), lin('#7a2436'), lin('#8cc04a')];
const HALLT = [P.weiss, P.weiss, P.weiss, P.weiss, P.weiss, lin('#2f6a3a'), P.weiss, lin('#2c4a1e')];
const HALLN = ['LANTERN', 'FOGHORN', 'ALDER', 'MILLRACE', 'HERON', 'JUNIPER', 'BELLWETHER', 'OLD ORCHARD'], HALLK = ['HALL', 'HALL', 'HOUSE', 'HOUSE', 'HALL', 'HOUSE', 'HALL', 'HOUSE'];

// ---------- Werkzeug ----------
function F(m, f, pl, a, z, w, h, bias, fn, st) { if (m.rec) return; st = st || 0.5; a = R2(a) / 2; z = R2(z) / 2; pl = R2(pl) / 2; if (m.K > 2 && st === 0.5) return WART.K2.hd.faceE(m, f, pl, a, z, w, h, bias, (o, iu, iv, nu, nv) => fn(o, iu / 2, iv / 2, iu, iv, nu, nv), 1); const nu = Math.round(w / st), nv = Math.round(h / st);
  for (let iu = 0; iu <= nu; iu++) for (let iv = 0; iv <= nv; iv++) { const o = m.reset(); o.bias = bias; o.fine = true; o.noH = true; fn(o, iu * st, iv * st, iu, iv, nu, nv); if (o.skip) continue; const Z = z + iv * st;
    if (f === 'y') m.put(a + iu * st, pl, Z, 0, 1, 0); else if (f === 'x') m.put(pl, a + (nu - iu) * st, Z, 1, 0, 0); else if (f === 'Y') m.put(a + (nu - iu) * st, pl, Z, 0, -1, 0); else m.put(pl, a + iu * st, Z, -1, 0, 0); } }
// 3×5-Schrift (wie art-k3.js); HD nimmt über HD.tag die feine 6×10-Schrift aus world-art.js
const FN3 = {}; ('A ###/# #/###/# #/# #|B ## /# #/## /# #/## |C ###/#  /#  /#  /###|D ## /# #/# #/# #/## |E ###/#  /## /#  /###|F ###/#  /## /#  /#  |G ###/#  /# #/# #/###|H # #/# #/###/# #/# #|I #/#/#/#/#|J   #/  #/  #/# #/###|K # #/# #/## /# #/# #|L #  /#  /#  /#  /###|M # #/###/###/# #/# #|N ## /# #/# #/# #/# #|O ###/# #/# #/# #/###|P ###/# #/###/#  /#  |Q ###/# #/# #/###/  #|R ## /# #/## /# #/# #|S ###/#  /###/  #/###|T ###/ # / # / # / # |U # #/# #/# #/# #/###|V # #/# #/# #/# #/ # |W # #/# #/###/###/# #|X # #/# #/ # /# #/# #|Y # #/# #/ # / # / # |Z ###/  #/ # /#  /###|' +
  '0 ###/# #/# #/# #/###|1  # /## / # / # /###|2 ###/  #/###/#  /###|3 ###/  #/ ##/  #/###|4 # #/# #/###/  #/  #|5 ###/#  /###/  #/###|6 ###/#  /###/# #/###|7 ###/  #/ # / # / # |8 ###/# #/###/# #/###|9 ###/# #/###/  #/###|& ## / # /###/# #/###|-    /   /###/   /   |.  / / / /#|\' #/#/ / / ').split('|').forEach(s => { FN3[s[0]] = s.slice(2).split('/'); }); FN3[' '] = ['  ', '  ', '  ', '  ', '  '];
const TR = {};
const txt = s => { if (TR[s]) return TR[s]; const r = ['', '', '', '', '']; for (const ch of s) { const g = FN3[ch] || FN3[' ']; for (let i = 0; i < 5; i++) r[i] += g[i] + ' '; } return TR[s] = HD.tag(r, s, false, FN3); };
const txtW = s => txt(s)[0].length - 1;
// feine 3×5-Schrift nur in HD (Kleingedrucktes), 1 Zeichen = 1 feiner Punkt
const fineRows = s => { const r = ['', '', '', '', '']; [...s].forEach((ch, k) => { const g = FN3[ch] || FN3[' ']; for (let i = 0; i < 5; i++) r[i] += (k ? ' ' : '') + g[i]; }); return r; };
function fine(m, f, pl, a0, z0, s, col, glow, bias) { if (m.K < 2) return 0; const rows = fineRows(s), H = rows.length, W = rows[0].length;
  F(m, f, pl, a0, z0, (W - 1) / 2, (H - 1) / 2, bias === undefined ? 0.7 : bias, (o, u, v, iu, iv) => { const ch = rows[H - 1 - iv][iu]; if (ch !== '#') { o.skip = true; return; } o.c = col; if (glow) o.e = E(col, glow); o.sp = 0.1; }); return W / 2; }
const fineW = s => fineRows(s)[0].length / 2;
// Tafel mit Schrift (eine oder mehrere Zeilen, mittig) auf einer +Y-Fläche; Schrift über HD.pixTextN (alle Drehungen lesbar)
function tafel(m, pl, a0, z0, lines, bg, fg, op) { op = op || {}; const ZH = 7, wI = Math.max(...lines.map(txtW)), w = op.w || wI + 3, h = lines.length * ZH + 1, rim = op.rim || mulc(bg, 0.6), gl = op.glow || 0;
  Q(m, 'y', pl, a0, a0 + w, z0, z0 + h, (o, u, v) => { o.bias = 0.35; const e = u < 0.6 || v < 0.6 || u > w - 0.6 || v > h - 0.6; o.c = e ? rim : bg; o.sp = e ? 0.4 : 0.15; if (gl && !e) o.e = E(bg, gl * 0.3); });
  lines.forEach((s, k) => { if (!s.trim()) return; const r = txt(s), x = Math.round(a0 + (w - txtW(s)) / 2), z = Math.round(z0 + 1.6 + (lines.length - 1 - k) * ZH); HD.pixTextN(m, pl + 0.05, x, z, r, fg, gl); });
  return w; }
// ---------- Materialien ----------
const mKl = (c1, c2, s) => hdOn() ? HD.mKlinker(c1, c2, s) : (o, u, v) => { const r = Math.floor(v / 2), off = (r % 2) * 2, b = Math.floor((u + off) / 4), edge = ((u + off) % 4) < 0.5 || (v % 2) < 0.5; o.c = mulc(mixc(c1, c2, hash(b, r, s)), (edge ? 0.72 : 0.9 + hash(b, r, s + 1) * 0.22)); o.sp = 0.05; };
const mPutz = (col, s, sock) => hdOn() ? HD.mPutz(col, s, sock) : (o, u, v, X, Y, Z) => { let c = mulc(col, (0.93 + fbm(u * 0.3, v * 0.3, s, 2) * 0.14) * (0.95 + 0.07 * Math.min(1, v / 12))); if (fbm(u * 0.5, v * 0.12, s + 11, 2) > 0.7) c = mulc(c, 0.93); if (Z < 2.4) c = mulc(sock || mulc(col, 0.6), 0.9 + hash(Math.floor(u), Math.floor(v), s) * 0.15); o.c = c; o.sp = 0.04; };
const rSlate = s => (o, u, v, X, Y) => slate(o, u, v, X, Y, s, C.shin, C.shin2, C.shin3, 0.03);
const rKies = (col, s) => (o, u, v, X, Y) => { o.c = mulc(col, 0.84 + hash(Math.floor(X * 2), Math.floor(Y * 2), s) * 0.3); o.sp = 0.04; };
const rKupfer = s => (o, u, v, X, Y) => { const n = fbm(X * 0.4, Y * 0.4, s, 2); o.c = mixc(lin('#5fa58e'), lin('#7cc0a4'), n); if ((Math.floor(u) % 3) === 0) o.c = mulc(o.c, 0.82); o.sp = 0.35; o.sh = 24; };
const LAWN = (o, u, v, X, Y) => { const s = Math.floor((X + Y) / 3) % 2; o.c = mulc(s ? P.rasen : P.rasen2, 0.92 + hash(Math.floor(X * 2), Math.floor(Y * 2), 811) * 0.16); if (hdOn()) HD.lawn(o, X, Y); };
const PAVE = (o, u, v, X, Y) => { if (hdOn()) return HD.pave(o, X, Y); const e = (Math.floor(X) % 3 === 0) || (Math.floor(Y) % 3 === 0); o.c = mulc(P.stein, e ? 0.78 : 0.95 + hash(Math.floor(X / 3), Math.floor(Y / 3), 812) * 0.12); };
const ASPH = (o, u, v, X, Y) => { if (WART.K2.hd.fein()) return WART.K2.hd.asph(o, X, Y, P.asphalt, 815); o.c = mulc(P.asphalt, 0.9 + hash(Math.floor(X * 2), Math.floor(Y * 2), 815) * 0.2); };
const GRAVEL = (o, u, v, X, Y) => { if (WART.K2.hd.fein()) return WART.K2.hd.kies(o, X, Y, P.kies, P.kies2, 813); o.c = mulc(hash(Math.floor(X * 2), Math.floor(Y * 2), 813) > 0.5 ? P.kies : P.kies2, 0.9 + hash(Math.floor(X * 3), Math.floor(Y * 3), 814) * 0.2); };
const lack = (c, sp) => o => { o.c = c; o.sp = sp == null ? 0.45 : sp; o.sh = 30; };
// Efeu über einer Wandfläche: lässt Fenster frei (frei(u, v) = true), dichter unten
const efeu = (mat, s, k, frei) => (o, u, v, X, Y, Z, f) => { mat(o, u, v, X, Y, Z, f); if (frei && frei(u, v)) return; const n = fbm(u * 0.35, v * 0.3, s, 3) + (1 - Math.min(1, v / (14 * k))) * 0.35; if (n > 0.78) { const g = hash(Math.floor(u * 2), Math.floor(v * 2), s + 3); o.c = mulc(g > 0.66 ? IVY2 : g > 0.25 ? IVY : IVY3, 0.85 + g * 0.3); o.sp = 0.08; o.dn = [(g - 0.5) * 0.6, (g - 0.5) * 0.6, 0.2]; } };

// ---------- Bauteile ----------
function flat(m, x0, y0, x1, y1, z, ph, topMat, rimMat) { m.top(x0, y0, x1, y1, z, topMat); if (ph > 0) { m.box(x0, y0, z, x1, y0 + 1, z + ph, rimMat); m.box(x0, y0, z, x0 + 1, y1, z + ph, rimMat); m.box(x1 - 1, y0, z, x1, y1, z + ph, rimMat); m.box(x0, y1 - 1, z, x1, y1, z + ph, rimMat); } }
function door(m, pl, a, w, h, op) { op = op || {};
  if (m.K > 1) HD.door(m, 'y', pl, a, w, h, op);
  else { const col = op.col || P.braun, fr = op.fr || P.weiss;
    K.Q(m, 'y', pl + 0.3, a, a + w, 0, h, (o, u, v) => { o.bias = 0.3; if (op.arch && v > h - w / 2) { const d = (u - w / 2) ** 2 + (v - (h - w / 2)) ** 2; if (d > (w / 2) ** 2) { o.skip = true; return; } if (d > (w / 2 - 0.9) ** 2) { o.c = fr; return; } }
      if (u < 0.8 || u > w - 0.8 || v > h - 0.8) { o.c = fr; return; } if (op.dbl && Math.abs(u - w / 2) < 0.4) { o.c = mulc(col, 0.5); return; }
      if (op.glass && v > h * (op.glass === 2 ? 0.12 : 0.45) && v < h - 1.8 && u > 1.6 && u < w - 1.6) { o.c = P.glas; o.sp = 0.9; o.sh = 60; o.e = E(op.glow || P.warm, 0.9); return; }
      o.c = mulc(col, (Math.floor(u / 1.5) % 2 ? 0.88 : 1) * (0.92 + hash(Math.floor(u), Math.floor(v), 9) * 0.14)); o.sp = 0.1; if (Math.abs(u - (op.dbl ? w / 2 - 1 : w - 1.9)) < 0.5 && Math.abs(v - h * 0.45) < 0.5) { o.c = P.gold; o.sp = 0.8; o.sh = 40; } });
    if (op.step !== 0) m.box(a - 0.8, pl, 0, a + w + 0.8, pl + 2, 1, mFlat(op.stepC || P.stein)); } }
function hedge(m, x0, y0, x1, y1, h, s) { m.box(x0, y0, 0, x1, y1, h, (o, u, v, X, Y, Z) => { if (WART.K2.hd.fein()) return WART.K2.hd.laub(o, X, Y, Z, s || 3, P.hecke, P.hecke2, P.laub, 0.5, 0.88); const n = hash(Math.floor(X * 2 + Y * 2), Math.floor(Z * 2), s || 3); o.c = mulc(n > 0.55 ? P.hecke2 : P.hecke, 0.75 + n * 0.5); o.dn = [(n - 0.5) * 0.8, (n - 0.5) * 0.6, 0]; }, (o, u, v, X, Y) => { if (WART.K2.hd.fein()) return WART.K2.hd.laub(o, X, Y, h, (s || 3) + 1, P.laub, P.hecke2, P.laub2, 0.5, 0.85); const n = hash(Math.floor(X * 2), Math.floor(Y * 2), (s || 3) + 1); o.c = mulc(n > 0.5 ? P.hecke2 : P.laub, 0.8 + n * 0.45); o.dn = [(n - 0.5) * 0.7, (n - 0.5) * 0.7, 0]; }); }
function tree(m, x, y, s, c1, c2, c3, seed) { s = s || 1; m.tube([x, y, 0], [x, y, 9 * s], 1.1 * s, (o, t, k) => { o.c = mulc(C.bark, 0.85 + hash(Math.floor(t * 3), Math.floor(k * 9), 131) * 0.4); });
  for (const [dx, dy, dz, r] of [[0, 0, 15, 6.2], [-3.4, 1.5, 11.5, 4.4], [3.2, -1, 12, 4.6], [0.5, 3.2, 11, 4], [-1, -3, 13, 4.2]]) m.ell(x + dx * s, y + dy * s, dz * s, r * s, r * s, r * s * 0.9, (o, t, p, X, Y, Z) => { if (WART.K2.hd.fein()) return WART.K2.hd.laub(o, X, Y, Z, seed || 151, c1, c2, c3, 0.5, 0.86); const n = hash(Math.floor(X * 2), Math.floor(Y * 2 + Z * 2), seed || 151); o.c = mulc(n > 0.86 ? c3 : n > 0.5 ? c2 : c1, 0.72 + n * 0.5); o.sp = 0.06; o.dn = [(n - 0.5) * 0.9, (hash(Math.floor(Z * 2), Math.floor(X * 2), 152) - 0.5) * 0.9, 0]; }); }
function bike(m, x, y, col) { for (const dx of [0, 3.2]) m.cyl(x + dx, y, 1.2, 0.2, 0.5, o => { o.c = P.schwarz; o.sp = 0.3; }, o => { o.c = P.blechD; }); m.tube([x, y, 1.4], [x + 3.2, y, 1.4], 0.25, o => { o.c = col; o.sp = 0.5; }); m.tube([x + 1.4, y, 1.4], [x + 1.2, y, 2.8], 0.22, o => { o.c = col; }); m.box(x + 0.8, y - 0.4, 2.8, x + 1.8, y + 0.4, 3.1, o => { o.c = P.schwarz; }); m.tube([x + 3, y, 1.4], [x + 3, y, 3.2], 0.2, o => { o.c = P.blech; }); }
function rack(m, x, y, n, cols) { m.tube([x - 0.6, y - 0.8, 1.6], [x + n * 3.8, y - 0.8, 1.6], 0.24, lack(ZINK, 0.6)); for (let k = 0; k <= n; k++) m.tube([x + k * 3.8 - 0.3, y - 0.8, 0], [x + k * 3.8 - 0.3, y - 0.8, 1.6], 0.24, lack(ZINK, 0.6)); for (let k = 0; k < n; k++) bike(m, x + k * 3.8, y + (k % 2) * 0.5, cols[k % cols.length]); }
function bin(m, x, y, col) { m.cyl(x, y, 1.4, 0, 3.8, (o, u) => { o.c = mulc(col || P.blechD, (Math.floor(u * 1.2) % 2 ? 0.85 : 1)); o.sp = 0.4; o.sh = 20; }, o => { o.c = mulc(col || P.blechD, 0.7); }); m.cyl(x, y, 1.6, 3.8, 4.4, o => { o.c = P.blech; o.sp = 0.5; }, o => { o.c = P.blech; o.sp = 0.5; }); }
function tub(m, x, y, s) { m.cyl(x, y, 1.3, 0, 1.8, (o, u, vv) => { o.c = mulc(lin('#b5623c'), vv > 1.2 ? 1.15 : 0.9); }, o => { o.c = P.erde; }); for (const [ax, ay, k] of [[-0.6, -0.3, 0], [0.6, 0.2, 1], [0, 0.7, 2], [0.1, -0.6, 3]]) m.ell(x + ax, y + ay, 2.7, 0.75, 0.75, 0.8, (o, t, pp) => { o.c = pp < 1.2 ? pick(s + k, [P.rot, P.gelb, P.rosa, P.weiss, P.koralle, P.flieder]) : P.laub; }); }
// Fahnenmast mit Fahne (rows: Bild, pal: Farben), Fahne zeigt nach +Y
function flagPole(m, x, y, h, rows, pal) { m.cyl(x, y, 1, 0, 0.9, mFlat(P.stein), mFlat(P.steinD)); m.tube([x, y, 0.9], [x, y, h], 0.3, lack(P.weiss, 0.4)); m.ell(x, y, h + 0.5, 0.55, 0.55, 0.55, o => { o.c = P.gold; o.sp = 0.9; o.sh = 50; });
  const H = rows.length, W = rows[0].length; Q(m, 'y', y + 0.1, x + 0.3, x + 0.3 + W - 0.5, h - H, h - 0.5, (o, u, v) => { const ch = rows[H - 1 - Math.min(H - 1, Math.floor(v))][Math.min(W - 1, Math.floor(u))], c = pal[ch]; if (!c) { o.skip = true; return; } o.c = mulc(c, 0.92 + 0.1 * Math.sin(u * 1.4)); o.bias = 0.4; o.sp = 0.12; }); }
const FOGFLAG = ['NNNNNNN', 'NGGGNNN', 'NGNNNNN', 'NGGNNNN', 'NGNNNNN', 'NNNNNNN'];   // Foghorns-Wimpel: Navy mit goldenem F
// Basketballkorb (Brett zeigt nach +Y)
function hoop(m, x, y) { m.tube([x, y - 2.6, 0], [x, y - 2.6, 9.6], 0.38, lack(P.anthr)); m.tube([x, y - 2.6, 9.6], [x, y - 0.6, 10.4], 0.3, lack(P.anthr));
  Q(m, 'y', y - 0.4, x - 3, x + 3, 9.4, 13.2, (o, u, v) => { const e = u < 0.4 || u > 5.6 || v < 0.4 || v > 3.4, sq = Math.abs(u - 3) < 1.3 && v < 2.1 && (Math.abs(Math.abs(u - 3) - 1.2) < 0.25 || Math.abs(v - 2) < 0.25); o.c = e || sq ? ORANGE : P.weiss; o.bias = 0.4; o.sp = 0.3; });
  const ring = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2; ring.push([x + Math.cos(a) * 1.2, y + 0.9 + Math.sin(a) * 1.2, 9.6]); } m.poly(ring, 0.16, lack(ORANGE, 0.5));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; m.tube([x + Math.cos(a) * 1.2, y + 0.9 + Math.sin(a) * 1.2, 9.6], [x + Math.cos(a) * 0.7, y + 0.9 + Math.sin(a) * 0.7, 8.2], 0.08, lack(P.weiss, 0.1)); } }
// Glockentürmchen (Dachreiter) mit Kupferhaube
function cupola(m, cx, cy, z, s) { s = s || 1; const a = 1.8 * s; m.box(cx - a, cy - a, z, cx + a, cy + a, z + 4 * s, (o, u, v) => { if (v > 1.2 * s && v < 3.2 * s && Math.abs(u - a) < 0.9 * s) { o.c = DARK; return; } o.c = P.weiss; o.sp = 0.2; }, mFlat(P.weiss));
  m.hip(cx - a, cy - a, cx + a, cy + a, z + 4 * s, 2.8 * s, 0.5, rKupfer(2901)); m.tube([cx, cy, z + 6.8 * s], [cx, cy, z + 8.6 * s], 0.18, lack(GOLD, 0.8)); m.ell(cx, cy, z + 8.8 * s, 0.45, 0.45, 0.45, lack(GOLD, 0.9)); }
// Uhr auf einer Wand (f = 'y' | 'x')
function clock(m, f, pl, a, z, r) { disc(m, f, pl, a, z, r, (o, d, an) => { o.c = d > r - 0.55 ? GOLD : CREAM; o.sp = d > r - 0.55 ? 0.8 : 0.2; if (d < r - 0.7) { const h1 = Math.abs(an - 1.57) < 0.14 && d < r * 0.62, h2 = Math.abs(an - 0.35) < 0.16 && d < r * 0.82; if (h1 || h2 || d < 0.35) o.c = DARK; if (Math.abs(((an + 6.283) % 0.5236) - 0.26) > 0.2 && d > r - 1.2) o.c = mulc(DARK, 1.6); } o.e = E(P.warm, 0.12); }); }

// ====================== Hauptschule „Fogwick Junior High“ → Gymnasium „Fogwick High School“ (4×3) ======================
// Stufe 1 Backsteinbau mit Fahnenmast und Schulhof · 2 + Klassentrakt · 3 + Turnhalle mit Fahrradständer · 4 + Laborflügel, „HIGH SCHOOL“, Anzeigetafel der Foghorns
function jhs(lv) { return (m, v) => {
  const W = 64, H = 48, hd = m.K > 1, kc = P.klinker, kc2 = P.klinker2, fh = 10.4, x0 = 4, x1 = 36, y0 = 4, y1 = 19, wh = 2 * fh + 9, dx = 20;
  // Boden: Rasen, vorne rechts der asphaltierte Schulhof mit Spielfeld-Linien, Weg zum Eingang
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => {
    if (X > 38.5 && Y > 25 && X < W - 1.4 && Y < H - 1.6) { ASPH(o, u, vv, X, Y); const hx = X - 40, hy = Y - 26.5;   // Spielfeld: Mittelkreis, Zone unter dem Korb, Rahmen
      if ((Math.abs(hx) < 0.35 || Math.abs(hx - 21.6) < 0.35) && hy > 0 && hy < 18) o.c = mixc(o.c, P.weiss, 0.85); else if ((Math.abs(hy) < 0.35 || Math.abs(hy - 18) < 0.35) && hx > 0 && hx < 21.6) o.c = mixc(o.c, P.weiss, 0.85);
      else if (Math.abs(Math.hypot(hx - 10.8, hy - 9) - 3) < 0.35) o.c = mixc(o.c, P.weiss, 0.8); else if (hy > 0 && hy < 4.2 && Math.abs(hx - 10.8) < 3 && (Math.abs(Math.abs(hx - 10.8) - 3) < 0.35 || Math.abs(hy - 4.2) < 0.35)) o.c = mixc(o.c, P.weiss, 0.8);
      if (lv >= 2 && hx > 1.5 && hx < 4.5 && hy > 12 && hy < 17.4) { const q = Math.floor((hy - 12) / 1.8); if (((hy - 12) % 1.8) < 0.3 || Math.abs(hx - 3) < 0.15 && q !== 1) o.c = mixc(o.c, P.gelb, 0.85); }   // Hüpfkästchen
      return; }
    if (Math.abs(X - dx) < 3.2 && Y > y1 + 3 && Y < H - 0.6) { PAVE(o, u, vv, X, Y); return; }
    if (Y > y1 && Y < y1 + 3.4 && X > x0 - 1 && X < x1 + 1) { PAVE(o, u, vv, X, Y); return; }
    LAWN(o, u, vv, X, Y); });
  hedge(m, 0.4, 0.4, W - 0.4, 1.6, 2.8, 2911 + lv); hedge(m, 0.4, 0.4, 1.6, H - 1, 2.8, 2912 + lv);
  const wall = (o, u, vv, X, Y, Z) => { mKl(kc, kc2, 2913)(o, u, vv); if (Z < 2.2) o.c = P.betonD; const k = Z % fh; if (Z > fh - 0.5 && k < 0.9) o.c = mulc(CREAM, 0.95); if (Z > wh - 9.8 && Z <= wh) o.c = mulc(CREAM, 0.96 + 0.04 * ((Z * 2) % 2)); };
  // Hauptbau: zweistöckig, Schieferdach; Stufe 4 mit Fries „FOGWICK“ in Gold
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  m.roofX(x0, y0, x1, y1, wh, 7.5, 1.1, rSlate(2914), mKl(kc, kc2, 2929));
  for (let f = 0; f < 2; f++) { let k = 0; for (let wx = x0 + 1.8; wx + 3.6 < x1 - 0.6; wx += 4.6) { if (wx + 3.6 > dx - 4.8 && wx < dx + 4.8) continue; const lit = hash(f, k, 2915) < 0.5 ? 0.85 : 0.15;
      win(m, 'y', y1, wx, f * fh + 3.2, 3.6, 5.4, { bars: 2, fr: P.weiss, sill: P.stein, lit, light: !f && k === 1 ? 0.6 : 0, inner: !f && k % 2 ? (o, u, w2) => { if (w2 < 1.5) o.c = [P.rot, P.gelb, P.blau][Math.floor(u) % 3]; } : null }); k++; }
    for (const wy of [y0 + 2.2, y0 + 7.4]) win(m, 'x', x1, wy, f * fh + 3.2, 3.6, 5.4, { bars: 2, fr: P.weiss, sill: 0, lit: hash(f, wy, 2916) < 0.5 ? 0.7 : 0.1 }); }
  // Fries unter der Traufe: „FOGWICK“ gemalt (Stufe 4 Gold auf Navy, nachts angestrahlt)
  { const s = 'FOGWICK', tw = txtW(s), fz = wh - 9; Q(m, 'y', y1 + 0.2, dx - tw / 2 - 2, dx + tw / 2 + 2, fz - 0.6, fz + 5.6, (o, u) => { o.bias = 0.3; o.c = lv === 4 ? NAVY : mulc(CREAM, 0.97); o.sp = 0.15; if (u < 0.5 || u > tw + 3.5) o.c = lv === 4 ? GOLDD : mulc(CREAM, 0.8); });
    HD.pixTextN(m, y1 + 0.3, Math.round(dx - tw / 2), Math.round(fz), txt(s), lv === 4 ? GOLD : P.braunD, lv === 4 ? 0.6 : 0); }
  // Mittelbau: einstöckiges Säulenportal mit Giebel, Uhr im Giebelfeld
  const py = y1 + 3, pz = fh + 0.6;
  m.box(dx - 5.4, y1, pz - 1.2, dx + 5.4, py + 0.4, pz, mFlat(CREAM), mFlat(mulc(CREAM, 1.04)));
  m.roofY(dx - 5.4, y1 - 0.6, dx + 5.4, py + 0.4, pz, 4.2, 0.5, rSlate(2919), (o, u, vv) => { o.c = mulc(CREAM, vv < 0.6 ? 0.78 : 0.97); o.sp = 0.1; });
  clock(m, 'y', py + 0.5, dx, pz + 1.7, 1.3);
  for (const cx of [dx - 4.4, dx - 1.5, dx + 1.5, dx + 4.4]) if (Math.abs(cx) > 0) m.tube([cx, py - 0.4, 0.6], [cx, py - 0.4, pz - 1.2], 0.5, (o, t) => { o.c = mulc(P.weiss, 0.86 + 0.14 * Math.cos(t)); o.sp = 0.25; });
  door(m, y1, dx - 2.6, 5.2, 8.4, { col: lv === 4 ? NAVY : P.zGruen, fr: P.weiss, glass: 1, dbl: 1, arch: 1, stepC: P.beton });
  m.box(dx - 6, y1, 0, dx + 6, py + 1.2, 0.6, mFlat(P.stein), mFlat(mulc(P.stein, 1.06)));
  win(m, 'y', y1, dx - 1.8, fh + 3.2, 3.6, 5.4, { bars: 2, fr: P.weiss, sill: P.stein, lit: 0.6, arch: 1 });
  cupola(m, dx, (y0 + y1) / 2, wh + 7, 1);
  // Fahnenmast links vorne (Foghorns-Wimpel), Bank, Bäume, Blumen
  flagPole(m, 7, 30, 18, FOGFLAG, { N: NAVY, G: GOLD });
  tree(m, 6, 41.5, 0.85, P.laub, P.laub2, P.laubH, 2921 + lv); if (lv >= 2) tree(m, 32, 43.5, 0.7, P.orange, P.senf, P.koralle, 2922);
  bench(m, 10, 36.6, 'x', P.zGruen);
  // Schulhof: Basketballkorb (Brett nach vorne), ab Stufe 2 Pausenbank, ab 3 Fahrradständer an der Turnhalle, ab 4 Anzeigetafel
  hoop(m, 50.8, 28.2);
  if (lv >= 2) bench(m, 41, 44.2, 'x', NAVY);
  // Monument-Schild am Weg (niedrig): HD „FOGWICK / JUNIOR HIGH“ bzw. „FOGWICK / HIGH SCHOOL“, normal Kürzel „JHS“ / „FHS“
  { const sx = 25.6, sy = 41.4, w = 24, nv = lv === 4, bg = nv ? NAVY : P.weiss, fg = nv ? GOLD : NAVY; m.box(sx - 0.6, sy - 1.8, 0, sx + w + 0.6, sy, 1.8, mKl(kc, kc2, 2923), mFlat(P.steinD));
    for (const px of [sx, sx + w - 1.6]) m.box(px, sy - 1.6, 1.8, px + 1.6, sy - 0.2, 8.6, mKl(kc, kc2, 2924), mFlat(P.steinD));
    Q(m, 'y', sy - 0.3, sx + 1.6, sx + w - 1.6, 2.2, 8.2, (o, u, vv) => { o.bias = 0.35; const e = u < 0.5 || u > w - 3.7 || vv < 0.5 || vv > 5.5; o.c = e ? (nv ? GOLDD : mulc(P.weiss, 0.75)) : bg; o.sp = 0.2; });
    if (hd) { const l2 = nv ? 'HIGH SCHOOL' : 'JUNIOR HIGH'; fine(m, 'y', sy - 0.25, sx + (w - fineW('FOGWICK')) / 2, 5.6, 'FOGWICK', fg, nv ? 0.4 : 0, 0.7); fine(m, 'y', sy - 0.25, sx + (w - fineW(l2)) / 2, 3, l2, fg, nv ? 0.4 : 0, 0.7); }
    else { const k = nv ? 'FHS' : 'JHS'; HD.pixTextN(m, sy - 0.25, Math.round(sx + (w - txtW(k)) / 2), 3, txt(k), fg, 0); }
    if (lv >= 3) { for (const fx of [sx + 4, sx + w - 4]) { m.tube([fx, sy + 1.6, 0], [fx, sy + 1.6, 1.2], 0.25, lack(P.anthr)); m.ell(fx, sy + 1.6, 1.6, 0.6, 0.6, 0.4, o => { o.c = P.weiss; o.e = E(P.warm, 2); }); } m.light(sx + w / 2, sy + 3, 4, 30, P.warm, 0.6, 'lamp'); } }
  // Stufe 2+: Klassentrakt rechts hinten (zweistöckig, Flachdach, Fensterbänder)
  if (lv >= 2) { const a0 = x1, a1 = 52, b0 = y0 + 1, b1 = 16, h2 = 2 * fh, wl = (o, u, vv, X, Y, Z) => { mKl(kc, kc2, 2925)(o, u, vv); if (Z < 2.2) o.c = P.betonD; if (Math.abs(Z - fh) < 0.6 || Z > h2 - 1.2) o.c = CREAM; };
    m.wallX(a1, b0, b1, 0, h2, wl); m.wallY(b1, a0, a1, 0, h2, wl); flat(m, a0, b0, a1, b1, h2, 1.2, rKies(P.kies, 2926), mFlat(CREAM));
    for (let f = 0; f < 2; f++) { Q(m, 'y', b1 + 0.25, a0 + 1.4, a1 - 1.4, f * fh + 3, f * fh + 7.6, (o, u, vv) => { o.bias = 0.25; const e = (u % 3.6) < 0.5 || vv < 0.5 || vv > 4.1; if (e) { o.c = P.weiss; o.sp = 0.2; return; } o.c = vv > 2.4 ? GLAS_O : GLAS_U; o.sp = 0.9; o.sh = 60; if (hash(Math.floor(u / 3.6), f, 2927) < 0.55) o.e = E(P.warm, 0.8); });
      win(m, 'x', a1, b0 + 3.4, f * fh + 3, 4.4, 4.6, { bars: 1, fr: P.weiss, sill: 0, lit: f ? 0.2 : 0.7 }); }
    m.box(a1 - 8, b0 + 2, h2 + 1.2, a1 - 4, b0 + 6, h2 + 3, (o, u, vv) => { o.c = (Math.round(vv * 2) % 2) ? P.blechD : P.blech; o.sp = 0.4; }, o => { o.c = P.blech; o.sp = 0.5; }); }
  // Stufe 3+: Turnhalle rechts (hoch, Oberlichtband, Tor), davor Fahrradständer
  if (lv >= 3) { const g0 = 52.6, g1 = 62.4, gy0 = y0, gy1 = 23, gh = 14.5, wl = (o, u, vv, X, Y, Z) => { mKl(P.klinker2, kc, 2928)(o, u, vv); if (Z < 2.2) o.c = P.betonD; if (Z > gh - 1.6) o.c = NAVY; };
    m.wallX(g1, gy0, gy1, 0, gh, wl); m.wallY(gy1, g0, g1, 0, gh, wl);
    for (let Y = gy0; Y <= gy1 + 1e-6; Y += m.h5) for (let X = g0; X <= g1 + 1e-6; X += m.h5) { const t = (X - g0) / (g1 - g0), z = gh + Math.sin(t * Math.PI) * 3.2, o = m.reset(); o.c = mulc(P.blech, (Math.floor(Y / 1.5) % 2 ? 0.86 : 1)); o.sp = 0.5; o.sh = 26; o.bias = 0.2; m.put(X, Y, z, -Math.cos(t * Math.PI) * 1, 0, 1); }   // Tonnendach
    Q(m, 'x', g1 + 0.25, gy0 + 1.2, gy1 - 1.2, 9, 12.6, (o, u) => { o.bias = 0.25; const e = (u % 2.6) < 0.45; o.c = e ? P.weiss : GLAS_O; if (!e) { o.sp = 0.9; o.e = E(P.warm, 0.45); } });
    door(m, gy1, g0 + 2.4, 5, 7, { col: NAVY, fr: P.weiss, dbl: 1, step: 0 });
    if (hd) fine(m, 'y', gy1, g0 + 1.8, 8.6, 'GYM', P.weiss, 0, 0.6);
    rack(m, 54.4, gy1 + 3.6, lv >= 4 ? 2 : 2, [P.rot, P.blau, P.senf]);
    lampGlobe(m, 39.4, 25.4, 10, P.warm); }
  // Stufe 4: Laborflügel links vorne (große Fenster, Abzugsrohre), Anzeigetafel der Foghorns, Blumenkübel, Laternen
  if (lv === 4) { const l0 = x0, l1 = 15.6, ly0 = y1, ly1 = 31, lh = 11.5, wl = (o, u, vv, X, Y, Z) => { mKl(kc, kc2, 2930)(o, u, vv); if (Z < 2.2) o.c = P.betonD; if (Z > lh - 1.4) o.c = CREAM; };
    m.wallX(l1, ly0, ly1, 0, lh, wl); m.wallY(ly1, l0, l1, 0, lh, wl); flat(m, l0, ly0, l1, ly1, lh, 1, rKies(P.kies2, 2931), mFlat(CREAM));
    Q(m, 'y', ly1 + 0.25, l0 + 1.2, l1 - 1.2, 3, 9, (o, u, vv) => { o.bias = 0.25; const e = (u % 3.4) < 0.45 || vv < 0.45 || vv > 5.55; if (e) { o.c = P.weiss; return; } o.c = vv > 3 ? GLAS_O : GLAS_U; o.sp = 0.9; o.sh = 60; o.e = E(lin('#dff0ff'), 0.7); if (vv < 1.3 && (Math.floor(u * 1.5) % 3) === 0) { o.c = [P.gruen, P.blau, P.orange][Math.floor(u) % 3]; o.e = E(o.c, 0.3); } });   // Laborfenster: kühles Licht, Kolben auf der Bank
    Q(m, 'x', l1 + 0.25, ly0 + 1.2, ly1 - 1.2, 3, 9, (o, u, vv) => { o.bias = 0.25; const e = (u % 3.4) < 0.45 || vv < 0.45 || vv > 5.55; if (e) { o.c = P.weiss; return; } o.c = vv > 3 ? GLAS_O : GLAS_U; o.sp = 0.9; o.sh = 60; o.e = E(lin('#dff0ff'), 0.55); });
    for (const [px, py2] of [[7, ly0 + 4], [11.6, ly0 + 4]]) { m.cyl(px, py2, 0.7, lh, lh + 5, lack(ZINK, 0.6), mFlat(DARK)); m.cyl(px, py2, 1.1, lh + 5, lh + 5.6, lack(P.blech, 0.6), mFlat(P.blech)); }
    m.light((l0 + l1) / 2, ly1 + 3, 5, 36, lin('#dff0ff'), 0.6, 'win');
    // Anzeigetafel am Schulhof (rechts vorne): FOGHORNS · HOME 21 · GUEST 14
    const bx = 49, by = 46, bw = 13; for (const px of [bx + 1, bx + bw - 1]) m.tube([px, by - 0.6, 0], [px, by - 0.6, 11], 0.35, lack(P.anthr));
    Q(m, 'y', by, bx, bx + bw, 6, 11.6, (o, u, vv) => { o.bias = 0.3; const e = u < 0.5 || u > bw - 0.5 || vv < 0.5 || vv > 5.1; o.c = e ? GOLD : lin('#12281c'); o.sp = e ? 0.6 : 0.1; });
    if (hd) { fine(m, 'y', by, bx + (bw - fineW('FOGHORNS')) / 2, 9.4, 'FOGHORNS', P.weiss, 0.4, 0.6); fine(m, 'y', by, bx + 1.4, 6.8, 'HOME 21', lin('#ffcf4a'), 1.6, 0.6); fine(m, 'y', by, bx + bw - 1.2 - fineW('14 GUEST'), 6.8, '14 GUEST', lin('#ffcf4a'), 1.6, 0.6); }
    else Q(m, 'y', by + 0.1, bx + 1.5, bx + bw - 1.5, 7.2, 9.6, (o, u, vv) => { o.bias = 0.5; const k = Math.floor(u); if (k % 3 === 2 || (vv > 1 && vv < 1.6) || (k === 4 || k === 5)) { o.skip = true; return; } o.c = lin('#ffcf4a'); o.e = E(lin('#ffcf4a'), 1.4); });
    tub(m, dx - 6.4, py + 2.2, 3); tub(m, dx + 6.4, py + 2.2, 5); lampGlobe(m, dx - 4.2, H - 2.4, 9, P.warm); lampGlobe(m, dx + 4.2, H - 2.4, 9, P.warm); }
  m.light(dx, py + 3, 8, 44, P.warm, 0.9, 'lamp'); m.door = [dx / 16, H / 16 + 0.2];
}; }
[118, 122, 126, 130].forEach((top, i) => def('jhs' + (i + 1), 4, 3, top, jhs(i + 1)));
def('hauptschule', 4, 3, 118, jhs(1));

// ====================== College-Gelände ======================
// Old Main: Backsteinbau mit Säulenportal. s = 2 (32×32) oder 3 (48×48), v = Campus-Stufe − 1. Eingang nach +Y.
const SIGN = lv => lv === 1 ? ['TRADE', 'SCHOOL'] : lv === 4 ? ['FOGWICK', 'VALLEY', 'COLLEGE'] : ['VALLEY', 'COLLEGE'];
function oldMain(s) { return (m, v) => {
  const lv = (v & 3) + 1, W = s * 16, hd = m.K > 1, big = s === 3, fh = 9.6, Fl = big ? (lv >= 2 ? 3 : 2) : (lv >= 2 ? 2 : 1), x0 = big ? 4 : 3, x1 = W - (big ? 4 : 3), y0 = big ? 4 : 3, y1 = big ? 30 : 19, wh = Fl * fh + 8.4, dx = W / 2;
  gnd(m, 0.4, 0.4, W - 0.4, W - 0.4, (o, u, vv, X, Y) => { if (Math.abs(X - dx) < 3 && Y > y1) PAVE(o, u, vv, X, Y); else if (Y > y1 && Y < y1 + 2.6 && X > x0 - 1 && X < x1 + 1) PAVE(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  const ivy = lv >= 3, wbase = (o, u, vv, X, Y, Z) => { mKl(P.klinker, P.klinker2, 2941)(o, u, vv); if (Z < 2) o.c = P.steinD; if (Math.abs((Z % fh) - 0.2) < 0.5 && Z > 2 && Z < wh - 8) o.c = CREAM; if (Z > wh - 9.6) o.c = mulc(CREAM, 0.95); };
  const wall = ivy ? efeu(wbase, 2942, 1, null) : wbase;
  // Fenster zuerst merken (damit der Efeu sie frei lässt): Efeu wird nach den Wänden über die Fenster gelegt – win() liegt mit eigener Tiefe davor
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  if (lv === 1 && !big) m.roofX(x0, y0, x1, y1, wh, 6, 1.2, rSlate(2943), wall);
  else m.hip(x0, y0, x1, y1, wh, big ? 9 : 7, 1.2, rSlate(2944));
  for (let f = 0; f < Fl; f++) { for (let wx = x0 + 1.4; wx + 3 < x1 - 0.8; wx += 4.4) { if (Math.abs(wx + 1.5 - dx) < 4.4) continue; win(m, 'y', y1, wx, f * fh + 3, 3, f === Fl - 1 && lv >= 2 ? 4.6 : 4.8, { bars: 2, fr: P.weiss, sill: P.stein, arch: f === 0 && lv >= 2, lit: hash(f, Math.floor(wx), 2945) < 0.6 ? 0.85 : 0.15 }); }
    for (let wy = y0 + 2; wy + 3 < y1 - 1; wy += 4.6) win(m, 'x', x1, wy, f * fh + 3, 3, 4.8, { bars: 2, fr: P.weiss, sill: 0, lit: hash(f, Math.floor(wy), 2946) < 0.5 ? 0.7 : 0.1 }); }
  // Portal: Säulen, Giebel mit Schrift
  const py = y1 + 2.2, ph = Math.min(wh, fh + 3.4), pw = big ? 7 : 5.4;
  m.box(dx - pw, y1, ph - 1.2, dx + pw, py + 0.4, ph, mFlat(CREAM), mFlat(mulc(CREAM, 1.04)));
  m.roofY(dx - pw, y1 - 1, dx + pw, py + 0.4, ph, big ? 4 : 3, 0.5, rSlate(2947), (o, u, vv) => { o.c = mulc(CREAM, vv < 0.6 ? 0.78 : 0.97); o.sp = 0.1; });
  for (const cx of [dx - pw + 1.2, dx - pw / 3, dx + pw / 3, dx + pw - 1.2]) m.tube([cx, py - 0.6, 0.4], [cx, py - 0.6, ph - 1.2], 0.5, (o, t) => { o.c = mulc(P.weiss, 0.86 + 0.14 * Math.cos(t)); o.sp = 0.25; });
  door(m, y1, dx - 2.2, 4.4, 7.6, { col: lv >= 3 ? NAVY : P.braun, fr: P.weiss, glass: 1, dbl: 1, arch: 1, stepC: P.beton });
  m.box(dx - pw - 0.4, y1, 0, dx + pw + 0.4, py + 1.4, 0.6, mFlat(P.stein), mFlat(mulc(P.stein, 1.06)));
  // Fries unter der Traufe: großes Wort (VALLEY / FOGWICK) gemalt, darunter in HD die feine Zeile (TRADE SCHOOL / COLLEGE / VALLEY COLLEGE), normal eine goldene Zierlinie
  { const big1 = lv === 4 ? 'FOGWICK' : 'VALLEY', sub = lv === 1 ? 'TRADE SCHOOL' : lv === 4 && big ? 'VALLEY COLLEGE' : 'COLLEGE', tw = txtW(big1), fz = wh - 8, nv = lv === 4;
    Q(m, 'y', y1 + 0.2, x0 + 0.6, x1 - 0.6, wh - 9.4, wh - 0.4, (o, u, vv) => { o.bias = 0.3; o.c = nv ? NAVY : mulc(CREAM, 0.97); o.sp = 0.15; if (vv < 0.5 || vv > 8.5) o.c = nv ? GOLDD : mulc(CREAM, 0.8); });
    HD.pixTextN(m, y1 + 0.3, Math.round(dx - tw / 2), Math.round(fz), txt(big1), nv ? GOLD : P.braunD, nv ? 0.6 : 0);
    Q(m, 'y', y1 + 0.3, dx - tw / 2, dx + tw / 2, wh - 9, wh - 8.5, o => { o.bias = 0.6; o.c = nv ? GOLD : GOLDD; o.sp = 0.6; }); void sub; }
  // Dachreiter ab Stufe 2 (großes Haus), Kupferspitze
  if (lv >= 2 && big) cupola(m, dx, (y0 + y1) / 2, wh + 6, 1.3);
  // Vorplatz: Laternen ab 2, Kübel ab 3, Bank
  if (lv >= 2) { lampGlobe(m, dx - 5, W - 2.2, big ? 9 : 7.6, P.warm); lampGlobe(m, dx + 5, W - 2.2, big ? 9 : 7.6, P.warm); }
  if (lv >= 3) { tub(m, dx - pw - 2.6, py + 1, 2); tub(m, dx + pw + 2.6, py + 1, 4); }
  if (big) { bench(m, 3, W - 5.4, 'x', P.zGruen); if (lv >= 2) tree(m, W - 5, W - 6, 0.75, P.laub, P.laub2, P.laubH, 2948); }
  m.light(dx, py + 3, 7, 40, P.warm, 0.85, 'lamp'); m.door = [dx / 16, W / 16 + 0.1];
}; }
[0, 1, 2, 3].forEach(k => { /* Stufe = v */ });
def('cp_main2', 2, 2, 96, oldMain(2)); def('cp_main3', 3, 3, 130, oldMain(3));
// Uhrturm (1×1): Backstein, vier Uhren (+Y, +X), Glockenstube, Kupferhelm; Efeu am Fuß
def('cp_uhr', 1, 1, 118, (m, v) => { const a0 = 3.5, a1 = 12.5, h = 34, wl = efeu((o, u, vv, X, Y, Z) => { mKl(P.klinker, P.klinker2, 2951)(o, u, vv); if (Z < 1.6) o.c = P.steinD; if (Math.abs(Z - 22) < 0.6 || Z > h - 1) o.c = CREAM; }, 2952, 0.9, (u, vv) => vv > 18);
  gnd(m, 0.4, 0.4, 15.6, 15.6, (o, u, vv, X, Y) => { if (X > 2 && X < 14 && Y > 2 && Y < 14) PAVE(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  m.wallX(a1, a0, a1, 0, h, wl); m.wallY(a1, a0, a1, 0, h, wl); m.top(a0, a0, a1, a1, h, mFlat(CREAM));
  for (const f of ['y', 'x']) { clock(m, f, a1 + 0.2, 8, 27.4, 3.2); Q(m, f, a1 + 0.15, 5.6, 10.4, 6, 14, (o, u, vv) => { o.bias = 0.2; const r = 2.4; if (vv > 8 - r) { const d = (u - r) ** 2 + (vv - (8 - r)) ** 2; if (d > r * r) { o.skip = true; return; } if (d > (r - 0.7) ** 2) { o.c = CREAM; return; } } if (u < 0.6 || u > 4.2) { o.c = CREAM; return; } o.c = vv > 4 ? GLAS_O : GLAS_U; o.sp = 0.9; o.e = E(P.warm, 0.6); }); }
  // Glockenstube mit Bogen-Öffnungen, Helm
  m.box(a0 + 0.6, a0 + 0.6, h, a1 - 0.6, a1 - 0.6, h + 7, (o, u, vv) => { if (vv > 1.2 && vv < 6 && Math.abs(u - 3.9) < 1.7) { o.c = DARK; if (vv > 4.6 && Math.abs(u - 3.9) > 1.1) o.c = CREAM; return; } o.c = CREAM; o.sp = 0.15; }, mFlat(CREAM));
  m.ell(8, 8, h + 3.2, 1.2, 1.2, 1.4, lack(GOLDD, 0.8));
  m.hip(a0 + 0.2, a0 + 0.2, a1 - 0.2, a1 - 0.2, h + 7, 9, 0.6, rKupfer(2953)); m.tube([8, 8, h + 16], [8, 8, h + 19], 0.2, lack(GOLD, 0.8)); m.ell(8, 8, h + 19.4, 0.5, 0.5, 0.5, lack(GOLD, 0.9));
  m.light(8, 15, 27, 40, P.warm, 0.5, 'lamp'); m.door = [0.5, 1.1]; });
// Torbogen (Kante, 1 Feld): Backsteinpfeiler, eiserner Bogen, Schild „COLLEGE“ (HD: „FOGWICK VALLEY COLLEGE“); steht an der +Y-Kante
def('cp_tor', 1, 1, 64, (m, v) => { const y = 15.2, st = mKl(P.klinker, P.klinker2, 2961);
  for (const x of [1.6, 14.4]) { m.box(x - 1.4, y - 1.4, 0, x + 1.4, y + 1.4, 12, st, mFlat(CREAM)); m.box(x - 1.7, y - 1.7, 12, x + 1.7, y + 1.7, 12.8, mFlat(CREAM)); m.ell(x, y, 13.6, 0.9, 0.9, 0.9, o => { o.c = lin('#fff0c8'); o.e = E(P.warm, 2.2); o.sp = 0.6; }); m.light(x, y + 1, 13, 40, P.warm, 0.75, 'lamp'); }
  const arc = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; arc.push([8 - Math.cos(a) * 6.2, y, 11.6 + Math.sin(a) * 4.4]); } m.poly(arc, 0.3, lack(IRON, 0.5));
  Q(m, 'y', y + 0.3, 3.2, 12.8, 12.4, 15.6, (o, u, vv) => { o.bias = 0.4; const e = u < 0.4 || u > 9.2 || vv < 0.4 || vv > 2.8; o.c = e ? GOLD : NAVY; o.sp = e ? 0.7 : 0.15; });
  if (m.K > 1) { fine(m, 'y', y + 0.35, 8 - fineW('VALLEY COLLEGE') / 2, 12.9, 'VALLEY COLLEGE', GOLD, 0.3, 0.7); fine(m, 'y', y + 0.35, 8 - fineW('FOGWICK') / 2, 15.9, 'FOGWICK', GOLD, 0.3, 0.7); }
  else Q(m, 'y', y + 0.35, 4.4, 11.6, 13.6, 14.4, (o, u) => { o.bias = 0.6; if ((Math.floor(u) % 2) === 1) { o.skip = true; return; } o.c = GOLD; }); });
// Fahrradständer mit Rädern (1×1)
def('cp_rad', 1, 1, 40, (m, v) => { const cols = [[P.rot, P.blau, P.senf], [P.tuerkis, P.koralle, P.weiss], [P.gruen, P.orange, P.blau], [P.flieder, P.rot, P.gelb]][v & 3]; rack(m, 2.4, 9.4, 3, cols); if (v & 4) bin(m, 13, 4, P.zGruen); });
// Getränkeautomat „FIZZ“ (1×1), Front nach +Y, leuchtet abends
def('cp_auto', 1, 1, 50, (m, v) => { const c = (v & 1) ? lin('#c8282c') : lin('#2a5ec4'), x0 = 4.4, x1 = 11.6, y0 = 6, y1 = 10;
  m.box(x0, y0, 0, x1, y1, 12, (o, u, vv, X, Y, Z, f) => { o.c = c; o.sp = 0.5; o.sh = 40; if (Z < 0.8) o.c = DARK; }, lack(mulc(c, 0.8)));
  Q(m, 'y', y1 + 0.25, x0 + 0.8, x1 - 2.6, 4.2, 10.6, (o, u, vv) => { o.bias = 0.3; const e = u < 0.4 || vv < 0.4 || u > 3.6 || vv > 6; if (e) { o.c = P.weiss; return; } const row = Math.floor((vv - 0.4) / 1.4); o.c = [P.rot, P.gelb, P.gruen, P.orange][(row + Math.floor(u)) % 4]; o.e = E(P.warm, 0.9); o.sp = 0.6; });
  Q(m, 'y', y1 + 0.25, x1 - 2.2, x1 - 0.6, 6.6, 9.6, (o, u, vv) => { o.bias = 0.3; o.c = (Math.floor(vv * 2) % 2) ? P.chrom : P.anthr; o.sp = 0.7; });
  Q(m, 'y', y1 + 0.25, x0 + 0.8, x1 - 0.8, 1.4, 3, o => { o.bias = 0.3; o.c = DARK; });
  if (m.K > 1) fine(m, 'y', y1 + 0.3, x0 + 1.2, 11, 'FIZZ', P.weiss, 1.2, 0.7);
  m.light(8, y1 + 3, 7, 26, P.warm, 0.55, 'neon'); bin(m, 13.4, 12.6, P.blechD); });
// Anschlagbrett (1×1): Holztafel mit Zetteln und Dach, nach +Y
def('cp_brett', 1, 1, 48, (m, v) => { const y = 9; for (const x of [2.4, 13.6]) m.box(x - 0.6, y - 0.6, 0, x + 0.6, y + 0.6, 11.4, mFlat(HOLZ), mFlat(HOLZ));
  Q(m, 'y', y + 0.3, 1.8, 14.2, 3, 10, (o, u, vv) => { o.bias = 0.3; const e = u < 0.6 || u > 11.8 || vv < 0.6 || vv > 6.4; if (e) { o.c = mulc(HOLZ, 0.8); return; } o.c = mulc(KORK, 0.9 + hash(Math.floor(u * 2), Math.floor(vv * 2), 2971) * 0.18);
    const k = Math.floor(u / 2.3) + Math.floor(vv / 2.2) * 7, h = hash(k, v, 2972); if (h < 0.6) { const pu = (u % 2.3), pv = (vv % 2.2); if (pu > 0.3 && pu < 2 && pv > 0.2 && pv < 1.9) { o.c = [P.weiss, P.gelb, lin('#f4b8c8'), lin('#bfe0f4'), P.weiss][Math.floor(h * 8) % 5]; if (pv > 1.5 && pu > 0.9 && pu < 1.3) o.c = P.rot; else if (Math.floor(pv * 3) % 2 === 0 && pu > 0.6 && pu < 1.8) o.c = mulc(o.c, 0.75); } } });
  for (let Y = y - 1.6; Y <= y + 1.8; Y += m.h5) for (let X = 1.2; X <= 14.8; X += m.h5) { const o = m.reset(), z = 11.4 + (y - Y) * 0.4; o.c = mulc(lin('#7a3a2a'), (Math.floor(X) % 2) ? 0.9 : 1); o.bias = 0.2; o.sp = 0.2; m.put(X, Y, z, 0, 0.4, 1); } });
// Fahnenmast mit College-Wimpel und Gedenkstein (1×1)
def('cp_fahne', 1, 1, 70, (m, v) => { m.box(5.6, 7.4, 0, 10.4, 10.6, 2.4, mFlat(P.steinD), mFlat(P.stein)); if (m.K > 1) fine(m, 'y', 10.6, 6.2, 0.8, '1985', P.weiss, 0, 0.6);
  flagPole(m, 8, 7.4, 26, ['NNNNNNNN', 'NGGGGNNN', 'NGNNNNNN', 'NGGGNNNN', 'NGNNNNNN', 'NNNNNNNN'].map((r, i) => i === 0 || i === 5 ? r : r), { N: NAVY, G: GOLD }); });
// Baumenü-Bild: kleines Old Main (Stufe 2) auf dem Rasen
def('campusfl', 2, 2, 96, (m, v) => oldMain(2)(m, 1));

// ====================== Halls: Studentenbude am Campus mit Namensschild, Hausfarbe und Wimpel ======================
// Nutzt das vorhandene Wohnheim-Bild (dorm1..4) und setzt davor: farbige Tafel auf zwei Pfosten (HD: voller Name), Wimpel am Mast, farbiges Vordach-Band
const FN = K.B2 && K.B2.FN;
function hall(lv) { return (m, v) => { const base = FN && FN['dorm' + lv]; if (base) base(m, v & 3); const hi = (v >> 2) & 7, c = HALLC[hi], tc = HALLT[hi], hd = m.K > 1;
  // Tafel vorne links (Platz zwischen Hecke und Weg): Name + HALL/HOUSE, normal: Initialen
  const sx = 14.4, sy = 27.6, w = 6.6; for (const px of [sx + 0.6, sx + w - 0.6]) m.tube([px, sy - 0.4, 0], [px, sy - 0.4, 7.4], 0.3, lack(P.weiss, 0.3));
  Q(m, 'y', sy, sx, sx + w, 3.2, 7.8, (o, u, vv) => { o.bias = 0.35; const e = u < 0.45 || u > w - 0.45 || vv < 0.45 || vv > 4.15; o.c = e ? P.weiss : c; o.sp = 0.2; });
  if (hd) { const n = HALLN[hi], k = HALLK[hi]; fine(m, 'y', sy + 0.05, sx + (w - fineW(n)) / 2, 5.6, n, tc, 0, 0.7); fine(m, 'y', sy + 0.05, sx + (w - fineW(k)) / 2, 3.9, k, tc, 0, 0.7); }
  else { const ini = HALLN[hi][0] + HALLK[hi][0]; HD.pixTextN(m, sy + 0.05, Math.round(sx + (w - txtW(ini)) / 2), 3, txt(ini), tc, 0); }
  // Wimpel am Mast rechts vom Eingang
  const fx = 28.6, fy = 20.4, fh2 = 15; m.tube([fx, fy, 0], [fx, fy, fh2], 0.25, lack(P.weiss, 0.4)); m.ell(fx, fy, fh2 + 0.4, 0.45, 0.45, 0.45, lack(P.gold, 0.9));
  F(m, 'y', fy + 0.1, fx + 0.3, fh2 - 5.4, 7, 5, 0.4, (o, u, vv) => { const t = u / 7, half = 2.5 * (1 - t); if (Math.abs(vv - 2.5) > half + 0.01) { o.skip = true; return; } o.c = mulc(c, 0.92 + 0.12 * Math.sin(u * 1.6)); o.sp = 0.15; if (Math.abs(vv - 2.5) > half - 0.5 && t < 0.85) o.c = tc; });
  if (!hd) Q(m, 'y', fy + 0.1, fx + 0.3, fx + 6.3, fh2 - 4.8, fh2 - 0.6, (o, u, vv) => { if (Math.abs(vv - 2.1) > 2.1 * (1 - u / 6.2) + 0.2) { o.skip = true; return; } o.c = c; o.bias = 0.4; });
  // Namensschild über der Tür statt „UNI“: Hausfarbe, weißer Rand, HD voller Name
  { const a0 = 16.8, a1 = 29.6, z0 = 8.9, z1 = 15.4, pl = 19.2; Q(m, 'y', pl, a0, a1, z0, z1, (o, u, vv) => { o.bias = 0.6; const e = u < 0.6 || u > a1 - a0 - 0.6 || vv < 0.6 || vv > z1 - z0 - 0.6; o.c = e ? P.weiss : c; o.sp = 0.25; });
    if (hd) { const n = HALLN[hi], k = HALLK[hi]; fine(m, 'y', pl + 0.05, (a0 + a1) / 2 - fineW(n) / 2, z0 + 3.4, n, tc, 0, 0.9); fine(m, 'y', pl + 0.05, (a0 + a1) / 2 - fineW(k) / 2, z0 + 1, k, tc, 0, 0.9); }
    else { const ini = HALLN[hi][0] + HALLK[hi][0]; HD.pixTextN(m, pl + 0.05, Math.round((a0 + a1) / 2 - txtW(ini) / 2), z0 + 1, txt(ini), tc, 0); } }
  // Vordach-Band in Hausfarbe (über dem vorhandenen Vordach)
  Q(m, 'y', 20.5, 19.4, 26.6, 7.8, 8.6, o => { o.c = c; o.bias = 0.6; o.sp = 0.3; });
  m.light(sx + w / 2, sy + 2, 6, 24, P.warm, 0.35, 'lamp');
}; }
[86, 104, 120, 140].forEach((top, i) => def('hall' + (i + 1), 3, 2, top, hall(i + 1)));

// ====================== Anschluss an das Flächen-Bild (window.FLART) ======================
const FA = window.FLART;
if (FA) {
  FA.GRUND.campus = 'rasen';
  Object.assign(FA.TEIL, { oldmain: 'cp_main2', uhrturm: 'cp_uhr', fahrrad: 'cp_rad', automat: 'cp_auto', brett: 'cp_brett', fahne: 'cp_fahne' });
  let cur = null;   // zuletzt geplante Fläche (bodenPlan läuft vor teil/kante, je Fläche)
  const bp0 = FA.bodenPlan, teil0 = FA.teil, kante0 = FA.kante, ROT = FA.ROT || [0, 3, 2, 1];
  FA.bodenPlan = plan => { cur = plan && plan.typ === 'campus' ? plan : null; return bp0(plan); };
  FA.teil = (t, typ, wx, wy, o) => { if (typ !== 'campus') return teil0(t, typ, wx, wy, o); const lv = cur ? cur.lv : 1;
    if (t.k === 'oldmain') return { id: (t.s || 2) >= 3 ? 'cp_main3' : 'cp_main2', v: lv - 1, rot: ROT[(t.dir | 0) & 3], tx: t.x, ty: t.y };
    if (t.k === 'fahrrad') return { id: 'cp_rad', v: ((t.x * 7 + t.y * 3) & 3) | (lv >= 2 ? 4 : 0), rot: ROT[(t.dir | 0) & 3], tx: t.x, ty: t.y };
    if (t.k === 'automat') return { id: 'cp_auto', v: (t.x + t.y) & 1, rot: ROT[(t.dir | 0) & 3], tx: t.x, ty: t.y };
    if (t.k === 'uhrturm' || t.k === 'brett' || t.k === 'fahne') return { id: FA.TEIL[t.k], v: 0, rot: ROT[(t.dir | 0) & 3], tx: t.x, ty: t.y };
    return teil0(t, 'park', wx, wy, o); };
  FA.kante = (k, wx, wy) => cur && k.k === 'tor' ? { id: 'cp_tor', v: 0, rot: ROT[k.seite & 3] } : kante0(k, wx, wy);
}
window.ARTCAMPUS = { ids: ['jhs1', 'jhs2', 'jhs3', 'jhs4', 'hauptschule', 'cp_main2', 'cp_main3', 'cp_uhr', 'cp_tor', 'cp_rad', 'cp_auto', 'cp_brett', 'cp_fahne', 'campusfl', 'hall1', 'hall2', 'hall3', 'hall4'], HALLC, HALLN, HALLK };
})();
