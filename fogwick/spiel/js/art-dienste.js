// Fogwick – Grafik „Dienste“ (Stil wie world-art.js / art-k2.js / art-hd-c.js): Bauhof (Municipal Works Yard, 3×2) und
// Plumbing & Electric (2×2), je 4 Ausbaustufen, 4 Drehungen, Normal + HD. Dazu der Dienst-Wagen mit Rundumlicht (1×1, fährt).
// Nutzt das Bau-Werkzeug window.WART.K2. Kennungen: bauhof1..4, handwerk1..4 (+ Kurzname = Stufe 1), dienstwagen.
// Lädt nach art-hd-c.js und VOR sim.js (sim.js fragt ART2.has('bauhof1') beim Laden). Ändert kein vorhandenes Modell.
// Feine Bauteile (Punkt für Punkt) erscheinen nur in HD (m.K > 1); alles andere ist ein Modell für beide Maßstäbe.
(() => {
'use strict';
const K = window.WART && WART.K2; if (!K || !K.hd) { console.warn('art-dienste: WART.K2 fehlt'); return; }
const { def, P, C, E, lin, mulc, mixc, hash, fbm, pick, mFlat, gnd, win, slate } = K, HD = K.hd, vnoise = WART.vnoise;
const R2 = x => Math.round(x * 2), hdOn = () => HD.on();
const ORANGE = lin('#e8822a'), ORANGED = lin('#b85a14'), NAVY = lin('#27406e'), NAVYD = lin('#1b2c4e'), TYRE = lin('#22242a'), DARK = lin('#15161c'), SALT = lin('#e6e9ec'), SALTD = lin('#b9c2cc'), SAND = lin('#cfae6a'), SANDD = lin('#a98a4e'),
  KUPFER = lin('#b8693a'), ROHR = lin('#8f9aa2'), PVC = lin('#3f6fae'), GELBW = lin('#f2c230'), HOLZ = lin('#b88a52'), AMBER = lin('#ffa51e'), GLAS_O = lin('#5f8aa2'), GLAS_U = lin('#2f4a60'), HIGL = lin('#cfe4ee'), ZINK = lin('#aab4ba');

// ---------- Werkzeug ----------
// Fläche Punkt für Punkt (0,5 Einheiten): f = 'y' (+Y-Wand), 'x' (+X-Wand), 'Y' (Rückseite −Y), 'X' (Rückseite −X). u läuft im Bild von links nach rechts.
function F(m, f, pl, a, z, w, h, bias, fn, st) { if (m.rec) return; st = st || 0.5; a = R2(a) / 2; z = R2(z) / 2; pl = R2(pl) / 2; if (m.K > 2 && st === 0.5) return WART.K2.hd.faceE(m, f, pl, a, z, w, h, bias, (o, iu, iv, nu, nv) => fn(o, iu / 2, iv / 2, iu, iv, nu, nv), 1); const nu = Math.round(w / st), nv = Math.round(h / st);   // alles auf dem Halb-Raster: sonst verliert feine Schrift in gedrehten Ansichten Punkte
  for (let iu = 0; iu <= nu; iu++) for (let iv = 0; iv <= nv; iv++) { const o = m.reset(); o.bias = bias; o.fine = true; o.noH = true; fn(o, iu * st, iv * st, iu, iv, nu, nv); if (o.skip) continue; const Z = z + iv * st;
    if (f === 'y') m.put(a + iu * st, pl, Z, 0, 1, 0); else if (f === 'x') m.put(pl, a + (nu - iu) * st, Z, 1, 0, 0); else if (f === 'Y') m.put(a + (nu - iu) * st, pl, Z, 0, -1, 0); else m.put(pl, a + iu * st, Z, -1, 0, 0); } }
// Deckfläche Punkt für Punkt
function T(m, x0, y0, w, d, z, bias, fn) { if (m.rec) return; x0 = R2(x0) / 2; y0 = R2(y0) / 2; const nx = R2(w), ny = R2(d);
  if (m.K > 2) return WART.K2.hd.topE(m, x0, y0, w, d, z, bias, (o, ix, iy, nx, ny) => fn(o, ix / 2, iy / 2, ix, iy, nx, ny), 1);
  for (let iy = 0; iy <= ny; iy++) for (let ix = 0; ix <= nx; ix++) { const o = m.reset(); o.bias = bias; o.fine = true; o.noH = true; fn(o, ix / 2, iy / 2, ix, iy, nx, ny); if (o.skip) continue; m.put(x0 + ix * 0.5, y0 + iy * 0.5, z, 0, 0, 1); } }
// Zeichen-Bild auf einer Wand. rows: 1 Zeichen = 1 Einheit (normal); in HD wird es kantengeglättet verdoppelt (oder rowsHD: 1 Zeichen = 1 feiner Punkt).
function pic(m, f, pl, a, z, rows, pal, bias, rowsHD) { const hd = m.K > 1, R = hd ? (rowsHD || (rows._hd || (rows._hd = HD.epx(rows)))) : rows, Hh = R.length, Wd = Math.max(...R.map(r => r.length)), st = hd ? 0.5 : 1;   // normal: genau 1 Punkt je Zeichen (ganze Schritte) → auch gedreht und von hinten sauber
  F(m, f, pl, hd ? a : Math.round(a), hd ? z : Math.round(z), (Wd - 1) * st, (Hh - 1) * st, (bias === undefined ? 0.5 : bias) + (hd ? 0 : 1.3), (o, u, v, iu, iv) => { const ch = (R[Hh - 1 - iv] || '')[iu], p = ch && ch !== ' ' && pal[ch]; if (!p) { o.skip = true; return; } if (p.c) { o.c = p.c; o.e = p.e || null; o.sp = p.sp || 0.1; o.sh = 30; } else o.c = p; }, st);
  return Wd * st; }
// 3×5-Schrift (normal) und HD.FONT6 (fein, gleiche Breiten): Schild-Texte sind in beiden Maßstäben gleich groß
const F3 = { A: ['###', '# #', '###', '# #', '# #'], B: ['## ', '# #', '## ', '# #', '## '], C: ['###', '#  ', '#  ', '#  ', '###'], D: ['## ', '# #', '# #', '# #', '## '], E: ['###', '#  ', '## ', '#  ', '###'], F: ['###', '#  ', '## ', '#  ', '#  '], G: ['###', '#  ', '# #', '# #', '###'], I: ['#', '#', '#', '#', '#'], K: ['# #', '# #', '## ', '# #', '# #'], L: ['#  ', '#  ', '#  ', '#  ', '###'], M: ['#   #', '## ##', '# # #', '#   #', '#   #'], N: ['## ', '# #', '# #', '# #', '# #'], O: ['###', '# #', '# #', '# #', '###'], P: ['###', '# #', '###', '#  ', '#  '], R: ['## ', '# #', '## ', '# #', '# #'], S: ['###', '#  ', '###', '  #', '###'], T: ['###', ' # ', ' # ', ' # ', ' # '], U: ['# #', '# #', '# #', '# #', '###'], W: ['#   #', '#   #', '# # #', '## ##', '#   #'], Y: ['# #', '# #', ' # ', ' # ', ' # '], '&': [' #  ', '# # ', ' #  ', '# ##', ' ## '], ' ': ['  ', '  ', '  ', '  ', '  '] };
// W und M breit (5 statt 3), damit die Mittelspitze sichtbar ist – sonst liest man „HORKS“ / „PLUNBING“. HD: eigene 10 Punkte breite Fassung.
const F6X = { W: ['##      ##', '##      ##', '##      ##', '##  ##  ##', '##  ##  ##', '## #### ##', '## #### ##', '####  ####', '###    ###', '##      ##'], M: ['##      ##', '###    ###', '####  ####', '## #### ##', '##  ##  ##', '##  ##  ##', '##      ##', '##      ##', '##      ##', '##      ##'] };
const TR = {};
function trows(s, hd) { const k = s + (hd ? '|2' : ''); if (TR[k]) return TR[k]; const n = hd ? 10 : 5, r = Array(n).fill(''); [...s].forEach((ch, i) => { const g = hd ? (F6X[ch] || HD.FONT6[ch] || HD.FONT6[' ']) : (F3[ch] || F3[' ']), w = Math.max(...g.map(q => q.length)); for (let j = 0; j < n; j++) r[j] += (i ? (hd ? '  ' : ' ') : '') + (g[j] || '').padEnd(w, ' '); }); return TR[k] = r; }
const textW = s => trows(s, 0)[0].length;
// Schrift auf einer Wand: glow > 0 = Neon (leuchtet), sonst gemalt
function text(m, f, pl, a0, z0, s, col, glow, bias) { const pal = { '#': glow ? { c: mixc(col, [1, 1, 1], 0.45), e: E(col, glow), sp: 0.2 } : { c: col, sp: 0.1 } }; return pic(m, f, pl, a0, z0, trows(s, 0), pal, bias === undefined ? 0.55 : bias, trows(s, 1)); }
// Kleine 3×5-Schrift nur in HD (Kleingedrucktes auf Schildern, Plakaten, Türen)
const MF = {}; ('A ###/# #/###/# #/# #|B ## /# #/## /# #/## |C ###/#  /#  /#  /###|D ## /# #/# #/# #/## |E ###/#  /## /#  /###|F ###/#  /## /#  /#  |G ###/#  /# #/# #/###|H # #/# #/###/# #/# #|I #/#/#/#/#|K # #/# #/## /# #/# #|L #  /#  /#  /#  /###|M # #/###/###/# #/# #|N ###/# #/# #/# #/# #|O ###/# #/# #/# #/###|P ###/# #/###/#  /#  |R ## /# #/## /# #/# #|S ###/#  /###/  #/###|T ###/ # / # / # / # |U # #/# #/# #/# #/###|V # #/# #/# #/# #/ # |W # #/# #/###/###/# #|Y # #/# #/ # / # / # |' +
  '0 ###/# #/# #/# #/###|1  # /## / # / # /###|2 ###/  #/###/#  /###|4 # #/# #/###/  #/  #|5 ###/#  /###/  #/###|6 ###/#  /###/# #/###|8 ###/# #/###/# #/###|9 ###/# #/###/  #/###|& _# /# #/_# /# #/_##|- ___/___/###/___/___|. _/_/_/_/#|: _/#/_/#/_').split('|').forEach(s => { MF[s[0]] = s.slice(2).replace(/_/g, ' ').split('/'); }); MF[' '] = ['  ', '  ', '  ', '  ', '  '];
const mrows = s => { const r = ['', '', '', '', '']; [...s].forEach((ch, k) => { const g = MF[ch] || MF[' ']; for (let i = 0; i < 5; i++) r[i] += (k ? ' ' : '') + g[i]; }); return r; };
function fine(m, f, pl, a0, z0, s, col, glow, bias) { if (m.K < 2) return 0; const rows = mrows(s); pic(m, f, pl, a0, z0, rows, { '#': glow ? { c: mixc(col, [1, 1, 1], 0.4), e: E(col, glow) } : col }, bias === undefined ? 0.6 : bias, rows); return rows[0].length / 2; }

// ---------- Materialien (normal wie world-art.js, HD über WART.K2.hd) ----------
const klinker = (c1, c2, s) => HD.on() || HD.ruhe ? HD.mKlinker(c1, c2, s) : (o, u, v) => { const r = Math.floor(v / 2), off = (r % 2) * 2, b = Math.floor((u + off) / 4), edge = ((u + off) % 4) < 0.5 || (v % 2) < 0.5; o.c = mulc(mixc(c1, c2, hash(b, r, s)), (edge ? 0.72 : 0.9 + hash(b, r, s + 1) * 0.22)); o.sp = 0.05; };
const putz = (col, s, sock) => HD.on() || HD.ruhe ? HD.mPutz(col, s, sock) : (o, u, v, X, Y, Z) => { let c = mulc(col, (0.93 + fbm(u * 0.3, v * 0.3, s, 2) * 0.14) * (0.95 + 0.07 * Math.min(1, v / 12))); if (fbm(u * 0.5, v * 0.12, s + 11, 2) > 0.7) c = mulc(c, 0.93); if (Z < 2.4) c = mulc(sock || mulc(col, 0.6), 0.9 + hash(Math.floor(u), Math.floor(v), s) * 0.15); o.c = c; o.sp = 0.04; };
const vsiding = (col, s, w) => HD.on() || HD.ruhe ? HD.mVSiding(col, s, w) : (o, u, v) => { w = w || 2; const row = Math.floor(u / w), k = u % w; o.c = mulc(col, (k < 0.5 ? 0.7 : 1) * (0.9 + hash(row, 3, s) * 0.18) * (0.95 + vnoise(row * 3.1, v * 0.4, s) * 0.1)); o.sp = 0.05; };
const blech = (col, s, rust) => WART.K2.hd.ruhe ? WART.K2.hd.blech(col, s, rust) : (o, u, v, X, Y, Z, f) => { const k = (u % 2) * Math.PI; let c = mulc(col, 0.84 + 0.16 * Math.cos(k)); if (rust !== 0 && fbm(u * 0.5, v * 0.07, s, 2) > 0.74) c = mixc(c, P.rost, 0.35); o.c = c; const d = Math.sin(k) * 0.45; o.dn = f === 'x' ? [0, d, 0] : [d, 0, 0]; o.sp = 0.35; o.sh = 20; };
const rKies = (col, s) => (o, u, v, X, Y) => { o.c = mulc(col, 0.84 + KORN(X * 2, Y * 2, s) * 0.3); o.sp = 0.04; };
const rBlech = (col, s) => (o, u, v) => { const k = (v % 3); o.c = mulc(col, k < 0.5 ? 0.72 : 0.94 + hash(Math.floor(v / 3), Math.floor(u / 6), s) * 0.1); o.sp = 0.4; o.sh = 24; };
const ASPH = (o, u, v, X, Y) => { if (WART.K2.hd.fein() || WART.K2.hd.ruhe) return WART.K2.hd.asph(o, X, Y, P.asphalt, 815); o.c = mulc(P.asphalt, 0.9 + KORN(X * 2, Y * 2, 815) * 0.2); };
const GRAVEL = (o, u, v, X, Y) => { if (WART.K2.hd.fein() || WART.K2.hd.ruhe) return WART.K2.hd.kies(o, X, Y, P.kies, P.kies2, 813); o.c = mulc(KORN(X * 2, Y * 2, 813) > 0.5 ? P.kies : P.kies2, 0.9 + KORN(X * 3, Y * 3, 814) * 0.2); };
const LAWN = (o, u, v, X, Y) => { const s = Math.floor((X + Y) / 3) % 2; o.c = mulc(s ? P.rasen : P.rasen2, 0.92 + KORN(X * 2, Y * 2, 811) * 0.16); if (hdOn()) HD.lawn(o, X, Y); };
const PAVE = (o, u, v, X, Y) => { if (hdOn()) return HD.pave(o, X, Y); const e = (Math.floor(X) % 3 === 0) || (Math.floor(Y) % 3 === 0); o.c = mulc(P.stein, e ? 0.78 : 0.95 + hash(Math.floor(X / 3), Math.floor(Y / 3), 812) * 0.12); };
const BETON = s => (o, u, v, X, Y) => { o.c = mulc(P.beton, 0.86 + KORN(X * 2, Y * 2, s) * 0.16); if ((X % 8) < 0.5 || (Y % 8) < 0.5) o.c = mulc(o.c, 0.78); o.sp = 0.06; };
const glass = (o, iu, iv, nv, glow, lit, sd) => { let c = iv > nv * 0.55 ? GLAS_O : GLAS_U; const d = (iu + iv + (sd || 0)) % 11; if (d < 2 && iv > 1) c = mixc(c, HIGL, d ? 0.22 : 0.4); o.c = c; o.sp = 0.9; o.sh = 60; o.e = lit ? E(glow || P.warm, lit) : null; };

// ---------- Bauteile ----------
function flat(m, x0, y0, x1, y1, z, ph, topMat, rimMat) { m.top(x0, y0, x1, y1, z, topMat); if (ph > 0) { m.box(x0, y0, z, x1, y0 + 1, z + ph, rimMat); m.box(x0, y0, z, x0 + 1, y1, z + ph, rimMat); m.box(x1 - 1, y0, z, x1, y1, z + ph, rimMat); m.box(x0, y1 - 1, z, x1, y1, z + ph, rimMat); } }
// Tür in der +Y-Wand (normal: wie world-art.js door, HD: WART.K2.hd.door)
function door(m, pl, a, w, h, op) { op = op || {};
  if (m.K > 1) HD.door(m, 'y', pl, a, w, h, op);
  else { const col = op.col || P.braun, fr = op.fr || P.weiss;
    K.Q(m, 'y', pl + 0.3, a, a + w, 0, h, (o, u, v) => { o.bias = 0.3; if (u < 0.8 || u > w - 0.8 || v > h - 0.8) { o.c = fr; return; } if (op.dbl && Math.abs(u - w / 2) < 0.4) { o.c = mulc(col, 0.5); return; }
      if (op.glass && v > h * (op.glass === 2 ? 0.12 : 0.45) && v < h - 1.8 && u > 1.6 && u < w - 1.6) { o.c = P.glas; o.sp = 0.9; o.sh = 60; o.e = E(op.glow || P.warm, 0.9); return; }
      o.c = mulc(col, (Math.floor(u / 1.5) % 2 ? 0.88 : 1) * (0.92 + hash(Math.floor(u), Math.floor(v), 9) * 0.14)); o.sp = 0.1; if (Math.abs(u - (op.dbl ? w / 2 - 1 : w - 1.9)) < 0.5 && Math.abs(v - h * 0.45) < 0.5) { o.c = P.gold; o.sp = 0.8; o.sh = 40; } });
    if (op.step !== 0) m.box(a - 0.8, pl, 0, a + w + 0.8, pl + 2, 1, mFlat(op.stepC || P.stein)); } }
// Sektionaltor der Fahrzeughalle (+Y-Wand): open 0..1 = hochgefahren; innen dunkel mit warmem Licht, dahinter die Front eines Wagens
function gate(m, pl, a, w, h, col, open, glow) { const zo = h * (open || 0);
  F(m, 'y', pl + 0.2, a, 0, w, h, 0.25, (o, u, v, iu, iv) => { const e = u < 0.5 || u > w - 0.5 || v > h - 0.5; if (e) { o.c = P.weiss; o.sp = 0.2; return; }
    if (v < zo) { const dz = v / h, cab = Math.abs(u - w / 2) < w * 0.33 && v < 6.2;   // offene Halle: Wagenfront im Halbdunkel
      o.c = mulc(DARK, 1 + dz * 0.6); o.e = E(P.warm, 0.1 + 0.28 * (v / Math.max(1, zo)));
      if (cab) { const cu = u - w / 2; if (v > 3.4 && v < 5.6 && Math.abs(cu) < w * 0.27) { o.c = mulc(GLAS_U, 0.9); o.sp = 0.8; } else if (v < 1) { o.c = mulc(P.chrom, 0.5); } else if (v < 2.6 && Math.abs(Math.abs(cu) - w * 0.24) < 0.6 && v > 1.4) { o.c = GELBW; o.e = E(P.warm, 0.7); } else if (v < 2.8 && Math.abs(cu) < w * 0.16) o.c = mulc(DARK, 1.6); else o.c = mulc(ORANGE, 0.5); }
      if (v > 5.8 && v < 6.8 && Math.abs(u - w / 2) < 0.6) { o.c = AMBER; o.e = E(AMBER, 0.9); }
      return; }
    const sv = (v - zo) % 2.2; o.c = mulc(col, sv < 0.4 ? 0.68 : sv > 1.7 ? 1.08 : 1); o.sp = 0.3; o.sh = 20;
    if (v > h - 3.6 && v < h - 1.8 && (u % 2.6) > 0.7 && u > 0.8 && u < w - 0.8) { o.c = P.glasT; o.sp = 0.9; o.e = E(glow || P.warm, 0.55); }
    if (m.K > 1 && Math.abs(u - w / 2) < 0.3 && Math.abs(v - zo - 0.9) < 0.3) { o.c = P.chrom; o.sp = 0.8; } }); }
// Maschendrahtzaun: Pfosten + Geflecht (HD: Rauten, normal: drei Drähte); von beiden Seiten sichtbar
function draht(m, pts, h) { const pc = o => { o.c = ZINK; o.sp = 0.5; o.sh = 24; };
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], alongX = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]), L = alongX ? b[0] - a[0] : b[1] - a[1], n = Math.max(1, Math.round(Math.abs(L) / 5.5));
    for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; m.tube([x, y, 0], [x, y, h + 0.4], 0.32, pc); }
    const a0 = Math.min(alongX ? a[0] : a[1], alongX ? b[0] : b[1]), w = Math.abs(L), pl = alongX ? a[1] : a[0];
    for (const f of alongX ? ['y', 'Y'] : ['x', 'X']) F(m, f, pl, a0, 0.4, w, h - 0.4, 0.1, (o, u, v, iu, iv, nu, nv) => { const top = iv >= nv - (m.K > 1 ? 0 : 1); if (m.K > 1 ? !(top || (iu + iv) % 4 === 0 || (iu - iv + 400) % 4 === 0) : !(top || iv % 3 === 1)) { o.skip = true; return; } o.c = mulc(ZINK, top ? 1.05 : 0.8); o.sp = 0.4; }); } }
function wheel(m, ax, cx, cy, cz, r, t, hub) { const face = (o, d, an) => { if (d > r * 0.55) { o.c = mulc(TYRE, 0.9 + (Math.floor(an * 4) % 2) * 0.25); o.sp = 0.1; } else { o.c = d < r * 0.2 ? mulc(hub, 0.6) : hub; o.sp = 0.5; o.sh = 30; } };
  if (ax === 'y') K.disc(m, 'y', cy, cx, cz, r, face); else K.disc(m, 'x', cx, cy, cz, r, face);
  for (let an = 0; an < 6.283; an += (m.K > 2 ? 0.4 / 2 : 0.4) / r) for (let d = 0; d <= t; d += m.h5) { const o = m.reset(); o.c = mulc(TYRE, 0.85 + (Math.floor(an * r) % 2) * 0.25); const c = Math.cos(an), s = Math.sin(an); if (ax === 'y') m.put(cx + c * r, cy - d, cz + s * r, c, 0, s); else m.put(cx - d, cy + c * r, cz + s * r, 0, c, s); } }
// Haufen (Sand, Streusalz, Splitt): unregelmäßiger Hügel mit Körnung, heller Kuppe und dunklem Fuß
function pile(m, cx, cy, rx, ry, h, c1, c2, s, soft) { const k = soft || 1; m.ell(cx, cy, 0, rx, ry, h, (o, t, p, X, Y, Z) => { const g = KORN(X * 2, Y * 2 + Z * 2, s); o.c = mulc(mixc(c2, c1, Math.min(1, Z / h + 0.25)), 1 - 0.11 * k + g * 0.22 * k); if (g > 0.93) o.c = mulc(c1, 1.1); o.sp = 0.1; o.dn = [(g - 0.5) * 0.5 * k, (KORN(Z * 2, X * 2, s + 1) - 0.5) * 0.5 * k, 0]; },
  (t, p) => 0.86 + 0.14 * Math.sin(t * 3 + s) * Math.sin(p * 2) + 0.07 * Math.sin(t * 7 + s * 2), 0.2); }
// Verkehrshütchen (orange mit weißem Ring), Stapel = n übereinander
function cone(m, x, y, n) { m.box(x - 0.9, y - 0.9, 0, x + 0.9, y + 0.9, 0.4, mFlat(ORANGED), mFlat(ORANGE)); const hh = 2.6 + (n || 1) * 0.6; m.cone(x, y, 0.75, 0.15, 0.4, hh, (o, t, k) => { const z = k * hh; o.c = (z > hh * 0.42 && z < hh * 0.66) ? P.weiss : ORANGE; o.sp = 0.25; }); }
// Absperrbake / Schranke: rot-weiß gestreiftes Brett auf zwei Füßen
function barrier(m, x, y, w, ax) { const st = (o, u) => { o.c = Math.floor(u / 1.2) % 2 ? P.weiss : P.rot; o.sp = 0.2; };
  if (ax === 'y') { for (const yy of [y + 0.5, y + w - 0.5]) m.tube([x, yy, 0], [x, yy, 3.4], 0.3, mFlat(P.anthr)); for (const f of ['x', 'X']) F(m, f, x + (f === 'x' ? 0.3 : -0.3), y, 2, w, 1.2, 0.2, st); }
  else { for (const xx of [x + 0.5, x + w - 0.5]) m.tube([xx, y, 0], [xx, y, 3.4], 0.3, mFlat(P.anthr)); for (const f of ['y', 'Y']) F(m, f, y + (f === 'y' ? 0.3 : -0.3), x, 2, w, 1.2, 0.2, st); } }
// Schubkarre
function barrow(m, x, y, fill) { m.box(x, y, 1.2, x + 3.6, y + 2.6, 2.6, o => { o.c = P.zGruen; o.sp = 0.3; }, (o, u, v) => { const e = u < 0.5 || v < 0.5 || u > 3.1 || v > 2.1; o.c = e ? P.zGruen2 : fill || SAND; });
  wheel(m, 'y', x + 4.3, y + 1.6, 0.9, 0.9, 0.5, P.blech); m.tube([x, y + 0.3, 2.2], [x - 2.4, y + 0.3, 2.9], 0.22, mFlat(HOLZ)); m.tube([x, y + 2.3, 2.2], [x - 2.4, y + 2.3, 2.9], 0.22, mFlat(HOLZ)); m.tube([x + 0.4, y + 1.3, 0], [x + 0.6, y + 1.3, 1.2], 0.22, mFlat(P.anthr)); }
// Leiter als echtes Bauteil zwischen zwei Punkten (zwei Holme + Sprossen)
function ladder(m, a, b, w, dir, col) { const c = o => { o.c = col || ZINK; o.sp = 0.5; o.sh = 24; }, d = dir === 'x' ? [w, 0] : [0, w];
  m.tube(a, b, 0.22, c); m.tube([a[0] + d[0], a[1] + d[1], a[2]], [b[0] + d[0], b[1] + d[1], b[2]], 0.22, c);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(L / 1.6)); for (let k = 1; k < n; k++) { const t = k / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; m.tube(p, [p[0] + d[0], p[1] + d[1], p[2]], 0.18, c); } }
// Kabeltrommel (liegend auf der Seite stehend): zwei Holzscheiben, dazwischen das aufgewickelte Kabel
function drum(m, x, y, r, col) { const wd = r * 0.9;
  for (const yy of [y, y + wd]) { for (let an = 0; an < 6.283; an += (m.K > 2 ? 0.32 / 2 : 0.32) / r) for (let d = 0; d <= 0.5; d += m.h5) { const o = m.reset(); o.c = mulc(HOLZ, 0.8); const c = Math.cos(an), s = Math.sin(an); m.put(x + c * r, yy - d, r + s * r, c, 0, s); } }
  K.disc(m, 'y', y + wd, x, r, r, (o, d, an) => { o.c = d < r * 0.22 ? P.anthr : mulc(HOLZ, 0.92 + (Math.floor(an * 2.5 + 9) % 2) * 0.12); if (d > r * 0.82) o.c = mulc(HOLZ, 0.75); });
  for (let an = 0; an < 6.283; an += 0.3 / r) for (let d = 0.5; d < wd; d += 0.5) { const o = m.reset(), rr = r * 0.68; o.c = mulc(col || DARK, 0.85 + (Math.round(d * 2) % 2) * 0.3); o.sp = 0.3; const c = Math.cos(an), s = Math.sin(an); m.put(x + c * rr, y + d, r + s * rr, c, 0, s); } }
// Rohr-Regal: A-Bock mit liegenden Rohren (Kupfer, Stahl, blaues Kunststoff), Länge entlang X
function pipeRack(m, x, y, L, n) { const st = o => { o.c = P.anthr; o.sp = 0.3; };
  for (const xx of [x + 0.8, x + L - 0.8]) { m.tube([xx, y, 0], [xx, y + 1.4, 6.2], 0.3, st); m.tube([xx, y + 2.8, 0], [xx, y + 1.4, 6.2], 0.3, st); for (const z of [1.6, 3.6]) m.tube([xx, y + 0.2, z], [xx, y + 2.9, z], 0.25, st); }
  const cols = [KUPFER, ROHR, PVC, ROHR, KUPFER, P.weiss]; let k = 0;
  for (const z of [2.2, 4.2]) for (const dy of [0.7, 1.5, 2.3]) { if (k >= n) break; const c = cols[k++ % cols.length], r = 0.38; m.tube([x - 0.6, y + dy, z], [x + L + 0.6, y + dy, z], r, o => { o.c = c; o.sp = 0.55; o.sh = 30; });
    K.disc(m, 'x', x + L + 0.6, y + dy, z, r, (o, d) => { o.c = d < r * 0.5 ? DARK : mulc(c, 1.1); }); } }
// Blumenkübel
function tub(m, x, y, s) { m.cyl(x, y, 1.3, 0, 1.8, (o, u, vv) => { o.c = mulc(lin('#b5623c'), vv > 1.2 ? 1.15 : 0.9); }, o => { o.c = P.erde; }); for (const [ax, ay, k] of [[-0.6, -0.3, 0], [0.6, 0.2, 1], [0, 0.7, 2], [0.1, -0.6, 3]]) m.ell(x + ax, y + ay, 2.7, 0.75, 0.75, 0.8, (o, t, pp) => { o.c = pp < 1.2 ? pick(s + k, [P.rot, P.gelb, P.rosa, P.weiss, P.koralle, P.flieder]) : P.laub; }); }
// Hoflaterne (Mast mit Ausleger und Schirm)
function yardLamp(m, x, y, h, col) { const st = o => { o.c = P.anthr; o.sp = 0.5; o.sh = 30; }; m.tube([x, y, 0], [x, y, h], 0.4, st); m.tube([x, y, h], [x + 2.2, y, h + 0.6], 0.3, st);
  m.box(x + 1.4, y - 0.8, h + 0.2, x + 3.4, y + 0.8, h + 0.9, mFlat(P.blechD), mFlat(P.blech)); F(m, 'y', y + 0.85, x + 1.6, h - 0.1, 1.6, 0.4, 0.3, o => { o.c = P.weiss; o.e = E(col || P.warm, 2.4); }); T(m, x + 1.6, y - 0.6, 1.6, 1.2, h + 0.15, 0.1, o => { o.c = P.weiss; o.e = E(col || P.warm, 2.4); });
  m.light(x + 2.4, y + 1, h - 0.5, 60, col || P.warm, 1.05, 'lamp'); }
// Neonröhre
function neon(m, pts, col, r, k) { m.poly(pts, r || 0.4, o => { o.c = mixc(col, [1, 1, 1], 0.5); o.e = E(col, k || 3); o.bias = 0.6; }); }
// ---------- Dienst-Wagen: Pritschenwagen (Bauhof), Kastenwagen (Plumbing & Electric), auch Sägewerk/Feuerwehr-Farbe ----------
// ax 0 = Länge entlang X, 1 = entlang Y · neg = fährt in die Gegenrichtung (man sieht das Heck) · typ 0 Bauhof, 1 Handwerk, 2 Sägewerk, 3 Feuerwehr
// bc = Rundumlicht (0 aus, 1 an, 2 an und gedreht) · night = Scheinwerfer an
const WAGEN = [{ col: ORANGE, d: ORANGED, st: P.weiss, van: 0 }, { col: P.weiss, d: lin('#c9c6bb'), st: NAVY, van: 1 }, { col: lin('#3f7a4a'), d: lin('#2c5a36'), st: P.creme, van: 0 }, { col: P.rot, d: lin('#961f1a'), st: P.weiss, van: 1 }];
function truck(m, x, y, ax, neg, typ, bc, night, parked) { if (parked && window.WART && WART.PARK) m = WART.PARK.gross(m, x + (ax ? 2.2 : 5.3), y + (ax ? 5.3 : 2.2), 1.28);   /* 74-REST: geparkt so groß wie auf der Straße */
  const Wg = WAGEN[typ] || WAGEN[0], L = 10.6, Wd = 4.4, hd = m.K > 1, col = Wg.col, body = o => { o.c = col; o.sp = 0.5; o.sh = 40; };
  // lokale Achsen: l = längs (0 = Heck … L = Bug), q = quer. B = Kasten in lokalen Maßen, die sichtbare Stirnseite ist bei neg das Heck.
  const lo = l => neg ? L - l : l, B = (l0, q0, z0, l1, q1, z1, side, top) => { const a0 = Math.min(lo(l0), lo(l1)), a1 = Math.max(lo(l0), lo(l1)); ax ? m.box(x + q0, y + a0, z0, x + q1, y + a1, z1, side, top) : m.box(x + a0, y + q0, z0, x + a1, y + q1, z1, side, top); };
  const along = (X, Y) => { const a = ax ? Y - y : X - x; return neg ? L - a : a; };   // Welt → lokale Längs-Lage
  const cabL0 = 6.6, cabL1 = 9.3, zF = 1.2, zB = Wg.van ? 6.2 : 3.5, zC = 5.9;
  const sideM = (o, u, v, X, Y, Z) => { const l = along(X, Y), endF = (ax ? 'y' : 'x'); body(o);
    if (Z < 1.7) { o.c = mulc(DARK, 1.6); o.sp = 0.2; return; }
    if (Z > 2.3 && Z < 2.9) o.c = Wg.st;
    if (hd && Math.abs(l - cabL0) < 0.26 && Z > 1.7) o.c = mulc(col, 0.62); void endF; };
  // Pritsche bzw. Kasten
  B(0, 0, zF, cabL0, Wd, zB, (o, u, v, X, Y, Z) => { sideM(o, u, v, X, Y, Z); if (Wg.van && typ === 1 && Z > 3.2 && Z < 5.4) { const l = along(X, Y); if (l > 1.2 && l < 5.4 && hd) { /* Platz für das Zeichen */ } } },
    (o, u, v, X, Y) => { if (Wg.van) { o.c = mulc(col, 1.06); o.sp = 0.4; return; } const l = along(X, Y), q = ax ? X - x : Y - y, e = l < 0.5 || l > cabL0 - 0.5 || q < 0.5 || q > Wd - 0.5; o.c = e ? mulc(col, 1.08) : mulc(DARK, 2.2); o.sp = e ? 0.4 : 0.1; });
  // Fahrerhaus
  B(cabL0, 0, zF, cabL1, Wd, zC, (o, u, v, X, Y, Z) => { sideM(o, u, v, X, Y, Z); const l = along(X, Y); if (Z > 3.7 && Z < 5.3 && l > cabL0 + 0.5 && l < cabL1 - 0.3) { o.c = night ? mixc(P.glasT, P.warm, 0.25) : P.glasT; o.sp = 0.9; o.sh = 60; if (night) o.e = E(P.warm, 0.25); } }, o => { o.c = mulc(col, 1.08); o.sp = 0.45; });
  // Motorhaube
  B(cabL1, 0, zF, L, Wd, 3.5, sideM, o => { o.c = mulc(col, 1.05); o.sp = 0.5; });
  // sichtbare Stirnseite: Bug (Scheibe, Grill, Scheinwerfer) oder Heck (Warnstreifen, Rücklichter)
  const endPl = ax ? y + L : x + L, e0 = ax ? x : y, ef = ax ? 'y' : 'x';
  if (!neg) { F(m, ef, endPl + 0.06, e0, zF, Wd, 2.3, 0.3, (o, u, v) => { const side = u < 1.1 || u > Wd - 1.1; if (v < 0.5) { o.c = P.chrom; o.sp = 0.8; return; } if (side && v > 0.7 && v < 1.7) { o.c = GELBW; o.e = E(P.warm, night ? 2.4 : 0.6); return; } if (!side && v > 0.6 && v < 1.8) { o.c = (Math.round(u * 2) % 2) ? DARK : mulc(P.chrom, 0.7); return; } body(o); });
    const wpl = (ax ? y : x) + cabL1 + 0.06; F(m, ef, wpl, e0 + 0.4, 3.7, Wd - 0.8, 1.7, 0.3, (o, u, v, iu, iv, nu, nv) => { glass(o, iu, iv, nv, P.warm, night ? 0.2 : 0, 3); });
    if (night || parked === 2) { const fx = ax ? x + Wd / 2 : x + L + 3.5, fy = ax ? y + L + 3.5 : y + Wd / 2; if (night) m.light(fx, fy, 2, 24, P.warm, 0.7, 'lamp'); } }
  else { F(m, ef, endPl + 0.06, e0, zF, Wd, zB - zF, 0.3, (o, u, v, iu, iv) => { if (v < 0.5) { o.c = mulc(P.chrom, 0.8); o.sp = 0.7; return; } const side = u < 0.9 || u > Wd - 0.9; if (side && v > 0.7 && v < 1.6) { o.c = P.rot; o.e = E(P.nRot, night ? 1.6 : 0.5); return; }
      if (v > 0.6 && v < 2.2) { o.c = (Math.floor((u + v) * 1.1) % 2) ? P.rot : P.weiss; return; } if (Wg.van && v > 3 && v < 4.4 && Math.abs(u - Wd / 2) > 0.3 && u > 0.7 && u < Wd - 0.7) { o.c = P.glasT; o.sp = 0.9; return; } body(o); if (Wg.van && Math.abs(u - Wd / 2) < 0.26) o.c = mulc(col, 0.62); }); }
  // Räder auf der sichtbaren Längsseite
  for (const l of [2, 8.3]) { const a = lo(l); ax ? wheel(m, 'x', x + Wd, y + a, 1.15, 1.15, 0.6, P.chrom) : wheel(m, 'y', x + a, y + Wd, 1.15, 1.15, 0.6, P.chrom); }
  // Ladung
  const mid = l => ax ? [x + Wd / 2, y + lo(l)] : [x + lo(l), y + Wd / 2];
  if (!Wg.van) { if (typ === 2) { for (let k = 0; k < 3; k++) { const p0 = mid(0.6), p1 = mid(6); m.tube([p0[0] + (ax ? (k - 1) * 1.2 : 0), p0[1] + (ax ? 0 : (k - 1) * 1.2), 4], [p1[0] + (ax ? (k - 1) * 1.2 : 0), p1[1] + (ax ? 0 : (k - 1) * 1.2), 4], 0.6, (o, t, kk) => { o.c = mulc(C.bark, 0.9 + hash(Math.floor(t * 3), Math.floor(kk * 9), 31) * 0.4); }); } }
    else { const p = mid(2.4); pile(m, p[0], p[1], ax ? 1.5 : 2, ax ? 2 : 1.5, 1.5, SAND, SANDD, 71); const c = mid(5.2); m.cone(c[0], c[1], 0.7, 0.15, 3.5, 2.2, (o, t, k) => { o.c = k > 0.42 && k < 0.66 ? P.weiss : ORANGE; }); } }
  else { const a = mid(0.8), b = mid(8.6), off = ax ? [-1.1, 0] : [0, -1.1]; ladder(m, [a[0] + off[0], a[1] + off[1], zB + 0.6], [b[0] + off[0], b[1] + off[1], zB + 0.6], 1.6, ax ? 'x' : 'y', typ === 3 ? P.chrom : GELBW);
    for (const l of [1.4, 7.6]) { const p = mid(l); m.tube([p[0] + (ax ? -1.6 : 0), p[1] + (ax ? 0 : -1.6), zB], [p[0] + (ax ? 1.6 : 0), p[1] + (ax ? 0 : 1.6), zB], 0, o => { o.c = P.anthr; }); } }
  // Rundumlicht auf dem Fahrerhaus
  { const p = mid(7.9), zt = Wg.van ? zB : zC, on = bc > 0, lc = typ === 3 ? P.nBlau : AMBER; m.box(p[0] - 0.7, p[1] - 0.7, zt, p[0] + 0.7, p[1] + 0.7, zt + 0.3, mFlat(P.anthr));
    m.ell(p[0], p[1], zt + 0.9, 0.62, 0.62, 0.8, (o, t) => { const spot = on && Math.cos(t - (bc === 2 ? 2.4 : 0.4)) > 0.3; o.c = on ? mixc(lc, [1, 1, 1], spot ? 0.7 : 0.3) : mulc(lc, 0.5); o.e = on ? E(lc, spot ? 4.2 : 2.2) : E(lc, 0.12); o.sp = 0.8; o.sh = 50; }); }
  // HD: Türgriff, Spiegel, Zeichen an der Tür bzw. am Kasten
  if (hd) { const sf = ax ? 'x' : 'y', pl = (ax ? x : y) + Wd + 0.06, base = ax ? y : x, L0 = l => { const a = lo(l); return neg ? a - 0 : a; };
    const put = (l, w, z, h, fn) => { const a = Math.min(lo(l), lo(l + w)); F(m, sf, pl, base + (ax ? 0 : 0) + (ax ? (L - a - w) * 0 + a : a), z, w, h, 0.4, fn); }; void L0;
    put(cabL0 + 0.4, 0.5, 3.1, 0, o => { o.c = P.chrom; o.sp = 0.9; });
    if (typ === 1) { put(1.2, 4.4, 3.1, 2.4, (o, u, v, iu, iv) => { const r = [' ..#.. .###', ' .###. ###.', ' ##### .##.', ' ##o## ####', ' .###. ..#.'][4 - Math.min(4, Math.floor(iv))] || '', ch = r[neg ? 9 - iu + 1 : iu + 1]; if (ch === '#') o.c = iu < 5 ? lin('#3f9ad0') : GELBW; else if (ch === 'o') o.c = lin('#bfe3f4'); else o.skip = true; }); }
    else if (typ === 0) { put(cabL0 + 0.9, 1.6, 2.9, 0, o => { o.c = P.weiss; }); } }
}
// fahrender Wagen: Kachel 1×1, Mitte bei (8, 8) wie der Lieferwagen. v: Bit 0 Achse, Bit 1 Gegenrichtung, Bits 2–3 Typ, Bits 4–5 Rundumlicht, Bit 6 Nacht
def('dienstwagen', 1, 1, 44, (m, v) => { const ax = v & 1, neg = (v >> 1) & 1, typ = (v >> 2) & 3, bc = (v >> 4) & 3, night = (v >> 6) & 1; if (window.WART && WART.PARK) m = WART.PARK.gross(m, 8, 8, 1.28); /* 74-MASS */ if (ax) truck(m, 5.8, 2.7, 1, neg, typ, bc, night); else truck(m, 2.7, 5.8, 0, neg, typ, bc, night); });

// ====================== Bauhof – Municipal Works Yard (3×2): Geräteschuppen → Works Yard → Bauhof mit Salzsilo → Valley Works ======================
const BH = [{ wall: () => klinker(P.klinker, P.klinker2, 3101), trim: ORANGE }, { wall: () => klinker(P.klinkerG, P.klinkerG2, 3102), trim: P.zGruen }, { wall: () => putz(P.creme, 3103, P.betonD), trim: ORANGE }, { wall: () => putz(lin('#c9d2c4'), 3104, P.betonD), trim: NAVY }];
// Werkzeugwand an einer +X-Wand: Lochplatte unter kleinem Vordach, Schaufeln, Besen, Rechen, Spitzhacke (HD: einzeln gezeichnet)
function toolWall(m, pl, y0, w, z0) {
  F(m, 'x', pl + 0.15, y0, z0, w, 5.6, 0.3, (o, u, v, iu, iv, nu, nv) => { const e = iu === 0 || iu === nu || iv === 0 || iv === nv; o.c = e ? mulc(HOLZ, 0.7) : mulc(lin('#c7b592'), 0.95 + ((iu + iv) % 2) * 0.05); if (!e && m.K > 1 && iu % 2 === 0 && iv % 2 === 0) o.c = mulc(o.c, 0.8); });
  const tools = [['s', 1.2], ['b', 2.8], ['r', 4.4], ['s', 6], ['p', 7.4], ['b', 8.8]];
  for (const [t, u0] of tools) { if (u0 > w - 1) break;
    F(m, 'x', pl + 0.3, y0 + w - u0 - 0.5, z0 + 0.4, 1, 4.8, 0.45, (o, u, v, iu, iv) => { const mid = iu === 1, top = iv >= 7;
      if (t === 's') { if (iv <= 2 ? iu <= 2 : mid) { o.c = iv <= 2 ? P.blech : HOLZ; o.sp = iv <= 2 ? 0.6 : 0.1; } else o.skip = true; }
      else if (t === 'b') { if (iv <= 1) { o.c = iu === 1 ? GELBW : mulc(GELBW, 0.8); } else if (mid) o.c = HOLZ; else o.skip = true; }
      else if (t === 'r') { if (iv === 0 && iu !== 1) o.c = P.anthr; else if (iv === 1) o.c = P.anthr; else if (mid) o.c = HOLZ; else o.skip = true; }
      else { if (top && iv === 8) o.c = P.blechD; else if (mid) o.c = HOLZ; else o.skip = true; } void top; }); }
  m.box(pl, y0 - 0.4, z0 + 5.8, pl + 1.4, y0 + w + 0.4, z0 + 6.3, mFlat(P.blechD), mFlat(P.blech)); }
// Stapel Verkehrsschilder, an eine −/+Wand oder den Zaun gelehnt (Fläche zeigt nach +Y)
function signStack(m, x, y) { const pal = { r: P.rot, w: P.weiss, b: P.blau, y: GELBW, k: P.schwarz };
  m.tube([x + 1.5, y - 0.2, 0], [x + 1.5, y - 0.5, 4.6], 0.25, mFlat(ZINK)); pic(m, 'y', y, x + 0.5, 3, [' r ', 'rwr', ' r '], pal, 0.3, [' rrrr ', 'rrwwrr', 'rwwwwr', 'rwkkwr', 'rrwwrr', ' rrrr ']);
  m.tube([x + 4.5, y + 0.3, 0], [x + 4.5, y, 3.6], 0.25, mFlat(ZINK)); pic(m, 'y', y + 0.5, x + 3.5, 2, [' y ', 'yky', 'yyy'], pal, 0.3, ['  yy  ', '  yy  ', ' ykky ', ' ykky ', 'yyyyyy', 'yyyyyy']); }
// Salz-Silo: stehender Zylinder auf vier Beinen mit Trichter, Leiter und Füllrohr
function saltSilo(m, x, y, r, h, col) { const z0 = 6.5;
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) m.tube([x + dx * r * 0.72, y + dy * r * 0.72, 0], [x + dx * r * 0.72, y + dy * r * 0.72, z0 + 1], 0.35, o => { o.c = P.blechD; o.sp = 0.4; });
  m.cone(x, y, 0.8, r, z0 - 3, 3, o => { o.c = mulc(col, 0.8); o.sp = 0.4; });
  for (let an = 0; an < 6.283; an += (m.K > 2 ? 0.42 / 2 : 0.42) / r) for (let Z = z0; Z <= z0 + h; Z += m.h5) { const o = m.reset(), c = Math.cos(an), s = Math.sin(an), band = (Z - z0) % 6 < 0.5; o.c = mulc(col, (band ? 0.72 : 0.9 + 0.1 * Math.cos(an * 3)) * (0.96 + hash(Math.floor(an * 5), Math.floor(Z), 3111) * 0.08)); o.sp = 0.5; o.sh = 30; if (Z > z0 + h - 3.2 && Z < z0 + h - 1.4) o.c = ORANGE; m.put(x + c * r, y + s * r, Z, c, s, 0); }
  m.ell(x, y, z0 + h, r, r, 2.2, o => { o.c = mulc(col, 1.05); o.sp = 0.55; o.sh = 30; }, null, z0 + h);
  m.tube([x, y, z0 + h + 2], [x, y, z0 + h + 3.4], 0.5, o => { o.c = P.blechD; });
  ladder(m, [x + r * 0.2, y + r + 0.25, 1], [x + r * 0.2, y + r + 0.25, z0 + h + 0.6], 1.4, 'x', P.anthr);
  m.tube([x + r + 0.3, y, 2], [x + r + 0.3, y, z0 + h - 1], 0.3, o => { o.c = P.blech; o.sp = 0.5; }); }
// Salz-Bucht: Betonwinkel, innen der weiße Haufen; daneben Sand
function saltBay(m, x0, y0, x1, y1, h, big) { const bt = (o, u, v, X, Y, Z) => { o.c = mulc(P.beton, 0.84 + hash(Math.floor(X + Y), Math.floor(Z), 3121) * 0.14); if (Z < 0.8) o.c = mulc(o.c, 0.8); if ((u % 5) < 0.5) o.c = mulc(o.c, 0.82); o.sp = 0.05; };
  m.box(x0, y0, 0, x1, y0 + 1, h, bt, mFlat(mulc(P.beton, 1.08))); m.box(x0, y0, 0, x0 + 1, y1, h, bt, mFlat(mulc(P.beton, 1.08))); m.box(x1 - 1, y0, 0, x1, y1, h, bt, mFlat(mulc(P.beton, 1.08)));
  pile(m, (x0 + x1) / 2, y0 + (y1 - y0) * 0.46, (x1 - x0) / 2 - 1.2, (y1 - y0) / 2 - 0.4, h + (big ? 2.2 : 0.8), SALT, SALTD, 3122, 0.5);
  for (const f of ['y', 'Y']) F(m, f, f === 'y' ? y1 + 0.05 : y1 - 0.05, x1 - 1, 0, 1, h, 0.1, (o, u, v) => { o.c = Math.floor(v / 1.2) % 2 ? GELBW : P.schwarz; }); }
function bauhof(lv) { return (m, v) => {
  const W = 48, H = 32, sc = pick(v, BH), trim = sc.trim, hd = m.K > 1;
  // Boden: Stufe 1 Kieshof mit Rasenrand, ab Stufe 2 Asphalt mit Betonplatte vor den Toren und gelben Linien
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => {
    if (lv === 1) { if (Y < 2.8 || X < 2.6 || (X > 33 && Y < 9)) LAWN(o, u, vv, X, Y); else { GRAVEL(o, u, vv, X, Y); if (fbm(X * 0.25, Y * 0.25, 3131, 2) > 0.66) o.c = mulc(o.c, 0.86); } return; }
    if (Y < 2.6) { GRAVEL(o, u, vv, X, Y); return; }
    if (Y > 15 && Y < 19.5 && X > 3 && X < 36.5) { BETON(3132)(o, u, vv, X, Y); if (Y > 18.6 && Y < 19.3) o.c = (Math.floor(X / 1.5) % 2) ? GELBW : mulc(P.schwarz, 1.6); return; }
    ASPH(o, u, vv, X, Y); const st = fbm(X * 0.3, Y * 0.3, 3133, 2); if (st > 0.7) o.c = mulc(o.c, 0.82);
    if (Y > 21.4 && Y < 29.6 && X > 9 && X < 36 && ((X - 9) % 13.4) < 0.6) o.c = mixc(o.c, P.weiss, 0.75);   // Stellplatz-Linien
    if (hd && KORN(X * 2, Y * 2, 3134) > 0.985) o.c = mulc(o.c, 1.35); });
  draht(m, [[0.9, H - 0.9], [0.9, 0.9], [W - 0.9, 0.9]], lv === 1 ? 3.4 : 4.4);
  let dx = 11.5;
  if (lv === 1) {
    // Geräteschuppen: grünes Bretterhaus mit Doppeltor, daneben offenes Schleppdach
    const x0 = 6, x1 = 22, y0 = 3.4, y1 = 13, wh = 9, wc = v & 1 ? P.scheune : lin('#55785c');
    m.wallX(x1, y0, y1, 0, wh, vsiding(wc, 3141)); m.wallY(y1, x0, x1, 0, wh, vsiding(wc, 3142));
    m.roofX(x0, y0, x1, y1, wh, 4.6, 1.3, (o, u, vv, X, Y) => slate(o, u, vv, X, Y, 3143, C.shin, C.shin2, C.shin3, 0.02), vsiding(wc, 3144));
    door(m, y1, 9, 5, 7.4, { col: P.braunD, fr: P.creme, dbl: 1, step: 0 }); win(m, 'y', y1, 16.2, 3.6, 3.4, 3.4, { bars: 2, fr: P.creme, lit: 0.7 });
    // Schleppdach auf Pfosten: Schubkarre, Bretter, Werkzeug an der Schuppenwand
    for (const [px, py] of [[31, 12.4], [31, 4.4], [22.6, 12.4]]) m.tube([px, py, 0], [px, py, 7], 0.4, mFlat(C.wood));
    for (let Y = 3.6; Y <= 13.2; Y += m.h5) for (let X = 22; X <= 32; X += m.h5) { const o = m.reset(), z = 8.4 - (X - 22) * 0.14; rBlech(P.blechD, 3145)(o, Y, X); o.bias = 0.2; if (X > 31.5 || Y > 12.8) o.noH = true; m.put(X, Y, z, 0.14, 0, 1); }
    for (let Y = 3.6; Y <= 13.2; Y += m.h5) for (const t of [0, 0.5]) { const o = m.reset(); o.c = mulc(P.blechD, 0.6); o.noH = true; m.put(32, Y, 7 - t, 1, 0, 0.2); }
    for (let X = 22; X <= 32; X += m.h5) for (const t of [0, 0.5]) { const o = m.reset(); o.c = mulc(P.blechD, 0.7); o.noH = true; m.put(X, 13.2, 8.4 - (X - 22) * 0.14 - 0.4 - t, 0, 1, 0.2); }
    barrow(m, 25, 7); for (let k = 0; k < 3; k++) m.box(24, 10.6, k * 0.8, 30, 12.2, k * 0.8 + 0.7, (o, u) => { o.c = mulc(C.straw, 0.82 + (k % 2) * 0.14); }, (o, u, vv) => { o.c = mulc(C.straw, (Math.floor(vv / 0.8) % 2) ? 0.92 : 1.06); });
    m.tube([22.5, 6, 0], [22.2, 5.4, 7.6], 0.25, mFlat(HOLZ)); m.tube([22.5, 8, 0], [22.2, 7.6, 7], 0.25, mFlat(HOLZ)); m.box(22.1, 7.2, 6.6, 22.5, 8.4, 7.8, mFlat(P.blech));
    // Sandhaufen mit Schaufel, Hütchen, Bake, Schilder am Zaun
    pile(m, 40.5, 15.5, 5, 4.4, 4.4, SAND, SANDD, 3146); m.tube([37.6, 18.4, 1], [36.6, 19.4, 6], 0.25, mFlat(HOLZ)); m.box(37.3, 18, 0.4, 38.3, 18.8, 1.8, mFlat(P.blech));
    for (const [cx, cy] of [[10, 18.4], [12.6, 18.4], [15.2, 18.4]]) cone(m, cx, cy, 1); barrier(m, 36, 26.4, 7, 'x'); signStack(m, 2.2, 22);
    // Hofschild auf zwei Pfosten
    for (const px of [25.5, 46.5]) m.tube([px, 30.4, 0], [px, 30.4, 9.6], 0.4, mFlat(C.wood));
    for (const f of ['y', 'Y']) { F(m, f, f === 'y' ? 30.7 : 30.1, 25, 3.6, 22, 6, 0.3, (o, u, vv, iu, iv, nu, nv) => { const e = iu === 0 || iu === nu || iv === 0 || iv === nv; o.c = e ? mulc(lin('#3c5e44'), 0.8) : lin('#4a7052'); if (!e && (iv === 1 || iv === nv - 1)) o.c = P.creme; }); text(m, f, f === 'y' ? 30.7 : 30.1, 25.5, 4, 'WORKS', P.creme, 0, 0.6); }
    
    m.light(11.5, 15, 8, 40, P.warm, 0.8, 'lamp'); F(m, 'y', y1 + 0.4, 11, 8.2, 1, 0.6, 0.5, o => { o.c = P.warm; o.e = E(P.warm, 2.2); });
  } else {
    // Halle: Büro links (Tür, Fenster), Fahrzeug-Tore rechts; Flachdach mit oranger Blende
    const bays = [0, 0, 1, 2, 2][lv], x0 = 3, x1 = [0, 0, 26.5, 36, 36][lv], y0 = 3.2, y1 = 15, wh = lv >= 3 ? 12.5 : 11.5, ox1 = 13.4, two = lv === 4, oh = two ? 22.5 : wh, wallM = sc.wall();
    const wall = (o, u, vv, X, Y, Z) => { wallM(o, u, vv, X, Y, Z); if (Z < 1.8) o.c = mulc(P.betonD, 0.95); if (Z > wh - 2.4 && Z <= wh) { o.c = Z > wh - 1.6 && Z < wh - 1 ? P.weiss : trim; o.sp = 0.3; } };
    m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall); flat(m, x0, y0, x1, y1, wh, 1.2, rKies(P.kies, 3151), mFlat(mulc(trim, 0.92)));
    if (two) { const w2 = (o, u, vv, X, Y, Z) => { wallM(o, u, vv, X, Y, Z); if (Z > oh - 2.4) { o.c = Z > oh - 1.6 && Z < oh - 1 ? P.weiss : trim; o.sp = 0.3; } };
      m.wallX(ox1, y0, y1, wh, oh, w2); m.wallY(y1, x0, ox1, wh, oh, w2); flat(m, x0, y0, ox1, y1, oh, 1.2, rKies(P.kies, 3152), mFlat(mulc(trim, 0.92)));
      for (const wx of [4.4, 9]) win(m, 'y', y1, wx, wh + 3, 3.4, 4.4, { bars: 1, fr: P.weiss, sill: 0, lit: wx < 6 ? 0.9 : 0.25, light: wx < 6 ? 0.5 : 0 }); win(m, 'x', ox1, y0 + 3.6, wh + 3, 4.4, 4.4, { bars: 1, fr: P.weiss, sill: 0, lit: 0.5 }); }
    dx = 6.2; door(m, y1, dx - 1.8, 3.6, 8.2, { col: trim === NAVY ? NAVY : lin('#c96a1c'), fr: P.weiss, glass: 1, stepC: P.beton }); win(m, 'y', y1, 9.2, 3.4, 3.6, 4.4, { bars: 1, fr: P.weiss, sill: 0, lit: 0.85, light: 0.5 });
    for (let b = 0; b < bays; b++) gate(m, y1, 14.6 + b * 10.6, 9.4, 9.2, mulc(ORANGE, 0.98), lv >= 3 && b === 0 ? 0.74 : 0, P.warm);
    win(m, 'x', x1, y0 + 6.6, 6.4, 4, 3.2, { bars: 1, fr: P.weiss, sill: 0, lit: 0.45 });
    toolWall(m, x1, y0 + 1, lv === 2 ? 7 : 4.6, 1.6);
    // Schild: Stufe 2 gemalt auf der Blende, ab Stufe 3 Tafel auf dem Dach (Stufe 4 mit Neon und Wappen-Zahnrad)
    if (lv === 2) { m.box(3.5, y1 - 1.6, wh + 1.2, 26.5, y1 - 0.8, wh + 8.2, mFlat(P.anthr), mFlat(P.anthr)); for (const f of ['y', 'Y']) { const pl = f === 'y' ? y1 - 0.75 : y1 - 1.65; F(m, f, pl, 3.5, wh + 1.2, 23, 7, 0.35, (o, u, vv, iu, iv, nu, nv) => { const e = iu <= 1 || iu >= nu - 1 || iv <= 1 || iv >= nv - 1; o.c = e ? trim : P.weiss; if (e) o.sp = 0.3; }); text(m, f, pl, 4.5, wh + 2.2, 'WORKS', lin('#2a3a54'), 0, 0.6); } for (const px of [6.5, 23]) m.tube([px, y1 - 2.6, wh], [px, y1 - 1.7, wh + 5], 0.25, mFlat(P.blechD)); }
    else { const sx = two ? 13.5 : 5, sz = wh + 1.2, glow = lv === 4 ? 1.9 : 0;
      m.box(sx, y1 - 1.6, sz, sx + 23, y1 - 0.8, sz + 13.6, mFlat(P.anthr), mFlat(P.anthr));
      for (const f of ['y', 'Y']) { const pl = f === 'y' ? y1 - 0.75 : y1 - 1.65; F(m, f, pl, sx, sz, 23, 13.6, 0.35, (o, u, vv, iu, iv, nu, nv) => { const e = iu <= 1 || iu >= nu - 1 || iv <= 1 || iv >= nv - 1; o.c = e ? trim : lin('#2a3a54'); if (e) o.sp = 0.3; });
        text(m, f, pl, sx + 1, sz + 7.5, 'WORKS', lv === 4 ? P.nGelb : P.weiss, glow, 0.6); text(m, f, pl, sx + 4, sz + 1.5, 'YARD', lv === 4 ? P.nGelb : P.weiss, glow, 0.6);
      }
      for (const px of [sx + 2.5, sx + 20.5]) m.tube([px, y1 - 2.6, wh], [px, y1 - 1.7, sz + 9], 0.25, mFlat(P.blechD));
      if (lv === 4) { m.light(sx + 11.5, y1 + 2, sz + 6, 46, P.nGelb, 0.55, 'neon'); m.sign = { X: sx + 11.5, Y: y1, Z: sz + 6, c: 'yellow' }; }
      else for (const px of [sx + 5, sx + 18]) { m.tube([px, y1 - 0.8, sz + 13.6], [px, y1 + 0.8, sz + 14.2], 0.2, mFlat(P.anthr)); F(m, 'y', y1 + 0.9, px - 0.5, sz + 13.6, 1, 0.5, 0.5, o => { o.c = P.warm; o.e = E(P.warm, 2); }); }
      if (lv === 3) m.light(sx + 11.5, y1 + 2.5, sz + 9, 40, P.warm, 0.5, 'lamp'); }
    // Dach: Lüfter, Funkantenne, Rundumlicht (Stufe 4)
    m.box(x1 - 8, y0 + 3, wh + 1.2, x1 - 4, y0 + 7, wh + 3.2, (o, u, vv) => { o.c = (Math.round(vv * 2) % 2) ? P.blechD : P.blech; o.sp = 0.4; }, o => { o.c = P.blech; o.sp = 0.5; });
    if (lv >= 3) { const ax0 = two ? 5.5 : x1 - 13, az = two ? oh + 1.2 : wh + 1.2; m.tube([ax0, y0 + 4, az], [ax0, y0 + 4, az + 11], 0.28, o => { o.c = P.blech; o.sp = 0.6; }); for (const [k, l] of [[0.92, 1.6], [0.74, 2.2]]) m.tube([ax0 - l, y0 + 4, az + 11 * k], [ax0 + l, y0 + 4, az + 11 * k], 0.22, o => { o.c = P.blech; }); }
    if (lv === 4) { m.box(11, y1 - 3, oh + 1.2, 12.6, y1 - 1.4, oh + 1.7, mFlat(P.anthr)); m.ell(11.8, y1 - 2.2, oh + 2.4, 0.8, 0.8, 0.9, o => { o.c = mixc(AMBER, [1, 1, 1], 0.4); o.e = E(AMBER, 3); o.sp = 0.8; }); m.light(11.8, y1 - 1, oh + 2.6, 34, AMBER, 0.5, 'neon'); }
    // Hof rechts hinten: Salz-Bucht (ab Stufe 2), Salz-Silo (ab Stufe 3; Stufe 4 zwei)
    const bx0 = lv === 2 ? 30 : 37.4; saltBay(m, bx0, lv === 2 ? 3.4 : 11.4, bx0 + (lv === 2 ? 10 : 9.4), lv === 2 ? 12.4 : 20.6, lv === 2 ? 4.4 : 5, lv >= 3);
    if (lv === 2) pile(m, 43.4, 16.2, 3.4, 3.2, 3.2, SAND, SANDD, 3153); else { saltSilo(m, 42.4, 6, 3.3, lv === 4 ? 18 : 15, lin('#c9d0d6')); if (lv === 4) saltSilo(m, 38.4, 5.2, 2.2, 11, lin('#d8c9a0')); }
    // Wagen auf dem Hof, Hütchen, Baken, Schilder-Stapel, Fass, Hoflaterne
    truck(m, 10.6, 25.2, 0, 0, 0, 0, 0, 1); if (lv >= 3) truck(m, 25.4, 25.2, 0, 1, 0, 0, 0, 1);
    for (const [cx, cy, n] of [[4.4, 21, 3], [6.8, 21, 1], [4.4, 23.4, 1]]) cone(m, cx, cy, n); if (lv >= 3) { cone(m, 6.8, 23.4, 1); barrier(m, 37.4, 26.6, 7.6, 'x'); }
    signStack(m, 2, 27.6); m.cyl(45, 23.4, 1.2, 0, 3, (o, u, vv) => { o.c = Math.abs(vv - 1) < 0.3 || Math.abs(vv - 2.2) < 0.3 ? mulc(P.blau, 0.7) : P.blau; o.sp = 0.4; }, o => { o.c = mulc(P.blau, 0.8); });
    yardLamp(m, 46, 29.4, lv >= 3 ? 12 : 10, P.warm); if (lv >= 3) { yardLamp(m, 3.4, 17.6, 11, P.warm); barrow(m, 31.4, 20.4, SALT); }
    if (lv === 4) { // Fahne, Zapfsäule, Blumenkübel am Büro
      m.cyl(6.4, 29.6, 0.9, 0, 0.8, mFlat(P.stein), mFlat(P.steinD)); m.tube([6.4, 29.6, 0.8], [6.4, 29.6, 20], 0.3, o => { o.c = P.weiss; o.sp = 0.4; }); m.ell(6.4, 29.6, 20.5, 0.55, 0.55, 0.55, o => { o.c = P.gold; o.sp = 0.9; });
      for (const f of ['y', 'Y']) pic(m, f, 29.6, 6.5, 15, ['GGGGGGG ', 'GGwwGGGG', 'GwyywGGG', 'GGwwGGGG', 'GGGGGGG '], { G: lin('#2f6a4a'), w: P.weiss, y: P.gold }, 0.2);
      m.box(33, 16.4, 0, 35, 17.8, 4.6, (o, u, vv) => { o.c = vv > 2.6 && vv < 3.8 ? P.weiss : P.rot; o.sp = 0.4; }, mFlat(P.blechD)); m.tube([35, 17, 3.4], [35.6, 17.4, 1], 0.2, mFlat(DARK));
      tub(m, 2.6 + 0.6, 16.6, 3); tub(m, 9.6, 16.6, 5); }
    for (let b = 0; b < bays; b++) m.light(19.3 + b * 10.6, y1 + 3, 8.5, 42, P.warm, 0.75, 'lamp'); m.light(dx, y1 + 3, 7, 34, P.warm, 0.7, 'lamp');
    if (!m.sign) m.sign = { X: 12, Y: y1, Z: wh + 3, c: 'yellow' };
  }
  // Einfahrt: zwei Torpfosten mit rot-weißen Kappen, rechts niedriger Zaun
  for (const px of [9, 23.4]) { if (lv === 1 && px > 20) continue; m.box(px - 0.6, H - 1.5, 0, px + 0.6, H - 0.3, 3.4, mFlat(P.betonD), mFlat(P.beton)); m.box(px - 0.6, H - 1.5, 3.4, px + 0.6, H - 0.3, 4, (o, u) => { o.c = Math.floor(u * 1.6) % 2 ? P.weiss : P.rot; }, mFlat(P.rot)); }
  draht(m, [[0.9, H - 0.9], [8.4, H - 0.9]], 2.6); if (lv > 1) draht(m, [[24, H - 0.9], [W - 0.9, H - 0.9]], 2.6); draht(m, [[W - 0.9, 0.9], [W - 0.9, H - 0.9]], 2.6);
  m.door = [dx / 16, H / 16 + 0.2];
}; }
[72, 86, 98, 110].forEach((top, i) => def('bauhof' + (i + 1), 3, 2, top, bauhof(i + 1)));
def('bauhof', 3, 2, 72, bauhof(1));

// ====================== Plumbing & Electric (2×2): Werkstatt → Laden mit Schaufenster → Neon-Schild → Fachgeschäft mit Obergeschoss ======================
const HW = [{ wall: () => klinker(P.klinker, P.klinker2, 3201), band: NAVY }, { wall: () => putz(P.creme, 3202, P.betonD), band: NAVY }, { wall: () => klinker(P.klinkerG, P.klinkerG2, 3203), band: lin('#2f5a52') }, { wall: () => putz(P.himmel, 3204, P.betonD), band: NAVY }];
// Schaufenster: Hängelampen (leuchten), Waschbecken, Armaturen, Glühbirnen-Regal
function showWin(m, pl, a, z, w, h, lv) { const nu0 = R2(w);
  F(m, 'y', pl + 0.25, a, z, w, h, 0.25, (o, u, v, iu, iv, nu, nv) => { const e = iu === 0 || iu === nu || iv === 0 || iv === nv || (iu === Math.round(nu / 2)); if (e) { o.c = P.weiss; o.sp = 0.2; return; }
    glass(o, iu, iv, nv, P.warm, 0.75, 5); const k = Math.floor(u / 2.6), lu = u - k * 2.6;
    if (v > h - 1.2 && Math.abs(lu - 1.3) < 0.3) { o.c = P.anthr; o.e = null; }                                             // Kabel der Hängelampen
    else if (v > h - 2.8 && v <= h - 1.2 && Math.abs(lu - 1.3) < (v > h - 2 ? 0.5 : 0.9)) { const c = [P.nGelb, P.warm, P.nCyan, P.koralle, P.warm, P.nGelb][k % 6]; o.c = mixc(c, [1, 1, 1], 0.4); o.e = E(c, 2.2); }   // Lampenschirme
    else if (v < 2.2 && u > 1 && u < w * 0.42) { const s = u - 1; o.c = (v > 1.4 || (Math.floor(s / 2.4) % 2 === 0 && v > 0.4)) ? P.weiss : mulc(P.weiss, 0.75); o.e = E(P.warm, 0.35); if (v > 1.9 && Math.floor(s / 2.4) % 2 === 0 && Math.abs((s % 2.4) - 1.2) < 0.3) { o.c = P.chrom; } }   // Waschbecken / Wanne
    else if (lv >= 3 && v < 2.6 && u > w * 0.56 && u < w - 1) { const s = Math.floor((u - w * 0.56) / 1.2); if (v < 0.6) { o.c = P.braunD; o.e = null; } else if (v > 0.9 && v < 2.2 && ((u - w * 0.56) % 1.2) > 0.3) { const c = [P.nGelb, P.nPink, P.nCyan, P.nGruen][s % 4]; o.c = mixc(c, [1, 1, 1], 0.5); o.e = E(c, 1.6); } } });
  K.Q(m, 'y', pl + 0.8, a - 0.5, a + w + 0.5, z - 1, z - 0.3, o => { o.c = P.stein; o.bias = 0.4; }); void nu0; }
// Straßen-Schild auf einem Mast: Tropfen über Blitz, beidseitig. Stufe 1 Holzpfosten mit handgemalter Tafel, Stufe 2 Blech, ab Stufe 3 Neon, Stufe 4 mit Lauflicht-Birnen
const DROPS = ['  #  ', ' ### ', '##o##', '#####', ' ### '], DROPS2 = ['    ##    ', '   ####   ', '   ####   ', '  ######  ', ' ##o##### ', '##oo######', '##o#######', '##########', ' ######## ', '  ######  '],
  BOLTS = ['  ###', ' ##  ', '#####', '  ## ', ' #   '], BOLTS2 = ['     #####', '    ####  ', '   ####   ', '  ########', '  ####### ', '     ###  ', '    ###   ', '   ##     ', '  ##      ', ' #        '];
function pylon(m, x, y, h, lv) { const glow = lv >= 3 ? 2.4 : 0, wood = lv === 1, w = 7, amp = lv >= 3, bh = amp ? 18 : 12, z0 = h - bh, bg = wood ? P.creme : lv >= 3 ? lin('#14203a') : NAVY, rim = wood ? C.wood : P.chrom;
  if (!wood) m.cyl(x, y, 0.9, 0, 0.8, mFlat(P.stein), mFlat(P.steinD)); m.tube([x, y, 0], [x, y, z0 + 1], wood ? 0.5 : 0.4, o => { o.c = wood ? C.wood : P.anthr; o.sp = wood ? 0.05 : 0.5; });
  m.box(x - w / 2, y - 0.5, z0, x + w / 2, y + 0.5, h, mFlat(mulc(bg, 0.8)), mFlat(rim));
  const cy = glow ? { c: mixc(P.nCyan, [1, 1, 1], 0.4), e: E(P.nCyan, glow) } : lin('#3f9ad0'), hi = glow ? { c: [1, 1, 1], e: E(P.nCyan, glow * 1.2) } : lin('#bfe3f4'), ye = glow ? { c: mixc(P.nGelb, [1, 1, 1], 0.4), e: E(P.nGelb, glow) } : (wood ? lin('#d99a14') : GELBW);
  for (const f of ['y', 'Y']) { const pl = f === 'y' ? y + 0.5 : y - 0.5;
    F(m, f, pl, x - w / 2, z0, w, bh, 0.3, (o, u, v, iu, iv, nu, nv) => { const e = iu === 0 || iu === nu || iv === 0 || iv === nv; o.c = e ? rim : bg; if (e && !wood) o.sp = 0.7; if (lv >= 4 && !e && (iu === 1 || iu === nu - 1 || iv === 1 || iv === nv - 1) && (iu + iv) % 4 === 0) { o.c = P.weiss; o.e = E(P.nGelb, 2.2); } });
    pic(m, f, pl, x - 2.5, z0 + bh - 6, DROPS, { '#': cy, o: hi }, 0.6, DROPS2); if (amp) text(m, f, pl, x - 2, z0 + 6.5, '&', P.nPink, glow, 0.6); pic(m, f, pl, x - 2.5, z0 + 1, BOLTS, { '#': ye }, 0.6, BOLTS2); }
  if (glow) { m.light(x, y + 2, h - 3, 40, P.nCyan, 0.5, 'neon'); m.light(x, y + 2, z0 + 3, 34, P.nGelb, 0.4, 'neon'); } }
function handwerk(lv) { return (m, v) => {
  const W = 32, H = 32, sc = pick(v, HW), band = sc.band, hd = m.K > 1, wallM = sc.wall();
  const x0 = lv === 1 ? 5 : 1, x1 = lv === 1 ? 27 : 31, y0 = 3, y1 = lv === 1 ? 14.5 : 16, fl = lv === 4 ? 2 : 1, wh1 = lv === 1 ? 14.5 : 16, wh = lv === 4 ? 26.5 : wh1, yP = y1 + 1.5;
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { if (Y > yP) { if (lv === 1) GRAVEL(o, u, vv, X, Y); else if (X > 10.5 && Y > 20.5) { ASPH(o, u, vv, X, Y); if (hd && fbm(X * 0.3, Y * 0.3, 3211, 2) > 0.72) o.c = mulc(o.c, 0.84); } else PAVE(o, u, vv, X, Y); } else if (X < x0 || X > x1 || Y < y0) LAWN(o, u, vv, X, Y); else PAVE(o, u, vv, X, Y); });
  // Hecke hinten (Stufe 1 auch links), wie bei den Nachbarn
  const hedge = (a0, b0, a1, b1, s) => m.box(a0, b0, 0, a1, b1, 2.6, (o, u, vv, X, Y, Z) => { const n = KORN(X * 2 + Y * 2, Z * 2, s); o.c = mulc(n > 0.55 ? P.hecke2 : P.hecke, 0.75 + n * 0.5); o.dn = [(n - 0.5) * 0.8, (n - 0.5) * 0.6, 0]; }, (o, u, vv, X, Y) => { const n = KORN(X * 2, Y * 2, s + 1); o.c = mulc(n > 0.5 ? P.hecke2 : P.laub, 0.8 + n * 0.45); o.dn = [(n - 0.5) * 0.7, (n - 0.5) * 0.7, 0]; });
  hedge(0.4, 0.4, W - 0.4, 1.6, 3221); if (lv === 1) hedge(0.4, 0.4, 1.6, H - 1, 3222);
  const dx = lv === 1 ? 9.4 : 5.4;
  if (lv === 1) {
    // Werkstatt: Pultdach (vorne hoch), Rolltor halb offen mit Werkbank im Licht, handgemalte Tafel „P&E“
    const zr = Y => wh1 - 3.4 + (Y - y0) * 0.3;   // Dachhöhe: steigt zur Straße hin
    const wall = (o, u, vv, X, Y, Z) => { wallM(o, u, vv, X, Y, Z); if (Z < 2) o.c = mulc(P.betonD, 0.95); };
    m.wallY(y1, x0, x1, 0, zr(y1), wall);
    for (let Y = y0; Y <= y1 + 1e-6; Y += m.h5) for (let Z = 0; Z <= zr(Y) + 1e-6; Z += m.h5) { const o = m.reset(); wall(o, y1 - Y, Z, x1, Y, Z); m.put(x1, Y, Z, 1, 0, 0); }
    for (let Y = y0 - 0.8; Y <= y1 + 1.2 + 1e-6; Y += m.h5) for (let X = x0 - 0.8; X <= x1 + 0.8 + 1e-6; X += m.h5) { const o = m.reset(); rBlech(P.blechD, 3223)(o, X, Y); o.bias = 0.3; if (X < x0 || X > x1 || Y < y0 || Y > y1) o.noH = true; m.put(X, Y, zr(Y) + 0.4, 0, -0.3, 1); }
    for (let X = x0 - 0.8; X <= x1 + 0.8; X += m.h5) for (const t of [0, 0.5]) { const o = m.reset(); o.c = t ? mulc(P.blechD, 0.6) : ZINK; o.noH = true; o.bias = 0.3; m.put(X, y1 + 1.2, zr(y1 + 1.2) + 0.3 - t, 0, 1, 0.2); }
    for (let Y = y0 - 0.8; Y <= y1 + 1.2; Y += m.h5) for (const t of [0, 0.5]) { const o = m.reset(); o.c = mulc(P.blechD, t ? 0.55 : 0.75); o.noH = true; o.bias = 0.3; m.put(x1 + 0.8, Y, zr(Y) + 0.3 - t, 1, 0, 0.2); }
    door(m, y1, dx - 2, 4, 8, { col: band, fr: P.weiss, glass: 1, stepC: P.beton, glow: P.warm });
    F(m, 'y', y1 + 0.2, 14, 0, 9, 8.4, 0.25, (o, u, vv) => { const e = u < 0.5 || u > 8.5 || vv > 7.9; if (e) { o.c = P.weiss; return; }
      if (vv < 4.6) { o.c = mulc(DARK, 1.3 + vv * 0.1); o.e = E(P.warm, 0.2 + vv * 0.07); if (vv > 1.6 && vv < 2.2 && u > 1 && u < 8) o.c = mulc(HOLZ, 0.7); else if (vv < 1.6 && (Math.abs(u - 1.6) < 0.3 || Math.abs(u - 7.4) < 0.3)) o.c = mulc(HOLZ, 0.5); else if (vv >= 2.2 && vv < 3.4 && u > 2 && u < 3.6) { o.c = P.rot; o.e = E(P.warm, 0.3); } else if (vv >= 2.2 && vv < 2.8 && u > 5 && u < 7) { o.c = KUPFER; o.e = E(P.warm, 0.3); } return; }
      const sv = (vv - 4.6) % 1.2; o.c = mulc(ZINK, sv < 0.3 ? 0.7 : 1); o.sp = 0.4; });
    win(m, 'x', x1, y0 + 3.4, 3.8, 4.4, 4, { bars: 2, fr: P.weiss, lit: 0.7 });
    F(m, 'y', y1 + 0.3, 7, 9.5, 18, 7, 0.35, (o, u, vv, iu, iv, nu, nv) => { const e = iu === 0 || iu === nu || iv === 0 || iv === nv; o.c = e ? band : P.creme; if (!e && m.K > 1 && hash(iu, iv, 3225) > 0.93) o.c = mulc(P.creme, 0.92); });
    pic(m, 'y', y1 + 0.3, 8, 10.5, [' # ', ' # ', '###', '###', ' # '], { '#': lin('#3f9ad0') }, 0.6, ['  ##  ', '  ##  ', ' #### ', ' #### ', '######', '#o####', '#o####', '######', ' #### ', '  ##  ']); text(m, 'y', y1 + 0.3, 11.5, 10.5, 'P&E', band, 0, 0.6);
    F(m, 'Y', y0 - 0.5, 9, 4.5, 14, 6, 0.4, (o, u, vv, iu, iv, nu, nv) => { const e = iu === 0 || iu === nu || iv === 0 || iv === nv; o.c = e ? band : P.creme; }); text(m, 'Y', y0 - 0.5, 10, 5, 'P&E', band, 0, 0.7);   // Tafel auch an der Rückwand pic(m, 'y', y1 + 0.3, 21, 10.5, ['  #', ' ##', '###', ' ##', ' # '], { '#': lin('#d99a14') }, 0.6, ['    ##', '   ###', '  ### ', ' #####', '######', '  ####', '  ### ', '  ##  ', ' ##   ', ' #    ']);
    F(m, 'y', y1 + 0.9, 11.5, 17, 1, 0.5, 0.5, o => { o.c = P.warm; o.e = E(P.warm, 2.2); }); m.tube([12, y1, 17.6], [12, y1 + 0.9, 17.4], 0.2, mFlat(P.anthr)); m.light(12, y1 + 2.5, 15, 34, P.warm, 0.55, 'lamp');
    m.light(18.5, y1 + 3, 5, 38, P.warm, 0.8, 'lamp');
  } else {
    // Laden: Flachdach, Blende in Hausfarbe, Schaufenster, Markise
    const wall = (o, u, vv, X, Y, Z) => { wallM(o, u, vv, X, Y, Z); if (Z < 2) o.c = mulc(P.betonD, 0.95); if (Z > 9.4 && Z <= wh1) { o.c = (Z < 9.9 || Z > wh1 - 0.5) ? P.weiss : band; o.sp = 0.25; } if (fl > 1 && Z > wh - 2) o.c = Z < wh - 1.5 ? P.weiss : band; };
    m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall); flat(m, x0, y0, x1, y1, wh, 1.2, rKies(P.kies, 3224), mFlat(mulc(band, 1.1)));
    door(m, y1, dx - 2, 4, 8, { col: band, fr: P.weiss, glass: 2, stepC: P.beton, glow: P.warm });
    showWin(m, y1, 9.5, 2.5, 20, 6, lv); win(m, 'x', x1, y0 + 3, 3, 5.4, 5, { bars: 1, fr: P.weiss, sill: 0, lit: 0.6 });
    for (let t = 0; t <= 1.0001; t += 0.14) for (let A = 2.5; A <= 30 + 1e-6; A += m.h5) { const o = m.reset(); o.c = mulc(Math.floor((A - 2.5) / 2) % 2 ? P.weiss : band, 0.92 + t * 0.14); o.bias = 0.45; o.noH = true; m.put(A, y1 + t * 2.6, 8.8 - t * 1.2, 0, 1.2, 2.6); }
    K.Q(m, 'y', y1 + 2.6, 2.5, 30, 6.6, 7.6, (o, u, vv) => { o.c = mulc(Math.floor(u / 2) % 2 ? P.weiss : band, vv < 0.5 && Math.floor(u) % 2 ? 0.62 : 0.86); o.bias = 0.5; o.noH = true; });
    if (fl > 1) { for (const wx of [3.5, 9.5, 21.5, 27]) win(m, 'y', y1, wx, wh1 + 3, 3.5, 4.5, { bars: 2, fr: P.weiss, sill: P.stein, lit: hash(wx, 3, 3231) < 0.6 ? 0.9 : 0.15, light: wx < 5 ? 0.5 : 0, box: wx > 20 && wx < 25 }); win(m, 'x', x1, y0 + 4, wh1 + 3, 4.5, 4.5, { bars: 2, fr: P.weiss, sill: P.stein, lit: 0.5 }); }
    // Schrift: Blende „ELECTRIC“, Dach-Tafel „PLUMBING“ (ab Stufe 3 Neon), dazwischen das „&“ im runden Schildchen
    const glow = lv >= 3 ? 2.1 : 0, a0 = 1.5, sz = wh + 1.2, bh = 7.5, bgc = lv >= 3 ? lin('#14203a') : P.weiss;
    text(m, 'y', y1 + 0.3, a0, 10.5, 'ELECTRIC', lv >= 3 ? P.nGelb : lin('#f4d470'), glow, 0.6);
    F(m, 'Y', y0 - 0.5, x0, 9.5, x1 - x0, 6.5, 0.4, (o, u, vv, iu, iv, nu, nv) => { o.c = (iv === 0 || iv === nv) ? P.weiss : band; o.sp = 0.25; }); text(m, 'Y', y0 - 0.5, a0, 10.5, 'ELECTRIC', lv >= 3 ? P.nGelb : lin('#f4d470'), glow, 0.7);   // auch hinten lesbar
    m.box(x0 - 0.5, y1 - 1.6, sz, x1 + 0.5, y1 - 0.8, sz + bh, mFlat(P.anthr), mFlat(P.anthr));
    for (const f of ['y', 'Y']) { const pl = f === 'y' ? y1 - 0.75 : y1 - 1.65; F(m, f, pl, x0 - 0.5, sz, x1 - x0 + 1, bh, 0.35, (o, u, vv, iu, iv, nu, nv) => { const e = iu <= 0 || iu >= nu || iv <= 0 || iv >= nv; o.c = e ? P.chrom : bgc; if (e) o.sp = 0.6; else if (lv < 3 && m.K > 1 && (iv === 2 || iv === nv - 2)) o.c = band; });
      text(m, f, pl, 0.5, sz + 1.5, 'PLUMBING', lv >= 3 ? P.nCyan : band, glow, 0.6); }
    for (const px of [x0 + 3, x1 - 3]) m.tube([px, y1 - 2.8, wh], [px, y1 - 1.7, sz + 5], 0.25, mFlat(P.blechD));
    if (lv >= 3) { m.light(16, y1 + 2, sz + 4, 48, P.nCyan, 0.55, 'neon'); m.light(16, y1 + 3, 11, 40, P.nGelb, 0.4, 'neon'); m.sign = { X: 16, Y: y1, Z: sz + 4, c: 'cyan' }; }
    else { for (const px of [8, 24]) { m.tube([px, y1 - 0.8, sz + bh], [px, y1 + 0.8, sz + bh + 0.6], 0.2, mFlat(P.anthr)); F(m, 'y', y1 + 0.9, px - 0.5, sz + bh, 1, 0.5, 0.5, o => { o.c = P.warm; o.e = E(P.warm, 2); }); } m.light(16, y1 + 2.5, sz + 5, 40, P.warm, 0.5, 'lamp'); }
    // Dach: Lüfter, Antenne; Stufe 4 Lichterkette an der Dachkante
    m.box(x1 - 9, y0 + 3, wh + 1.2, x1 - 5, y0 + 7, wh + 3, (o, u, vv) => { o.c = (Math.round(vv * 2) % 2) ? P.blechD : P.blech; o.sp = 0.4; }, o => { o.c = P.blech; o.sp = 0.5; });
    if (lv >= 3) { m.tube([5, y0 + 4, wh + 1.2], [5, y0 + 4, wh + 9], 0.28, o => { o.c = P.blech; o.sp = 0.6; }); for (const [k, l] of [[0.92, 1.5], [0.72, 2]]) m.tube([5 - l, y0 + 4, wh + 1.2 + 7.8 * k], [5 + l, y0 + 4, wh + 1.2 + 7.8 * k], 0.22, o => { o.c = P.blech; }); }
    if (lv === 4) for (let k = 0; k <= 15; k++) { const Y = y0 + 0.6 + k * (y1 - y0 - 1.2) / 15, c = [P.nGelb, P.nPink, P.nCyan, P.nGruen][k % 4], o = m.reset(); o.c = mixc(c, [1, 1, 1], 0.35); o.e = E(c, 2); o.bias = 0.4; o.noH = true; m.put(x1 + 0.3, Y, wh1 - 0.2 - Math.sin(k / 15 * Math.PI) * 0.9, 1, 0, 0.3); }
    m.sign = m.sign || { X: 16, Y: y1, Z: wh + 4, c: 'cyan' };
  }
  // Hof: Rohr-Regal, Kabeltrommeln, Kiste mit Lampen; Stufe 1 Leiter, Boiler, Handkarren; ab Stufe 2 der weiße Kastenwagen
  const crate = (x, y) => m.box(x, y, 0, x + 3, y + 2.4, 2.2, (o, u, vv) => { o.c = mulc(P.holzH, (vv % 1.1) < 0.4 ? 0.7 : 1); }, (o, u, vv) => { const e = u < 0.5 || vv < 0.5 || u > 2.5 || vv > 1.9; o.c = e ? mulc(P.holzH, 0.8) : pick(Math.floor(u * 1.6) + Math.floor(vv * 1.6) * 3, [P.weiss, GELBW, P.weiss, KUPFER]); });
  if (lv === 1) { pipeRack(m, 2.6, 19, 9, 3); drum(m, 25, 18.4, 1.8, DARK); crate(20, 19);
    ladder(m, [28.2, 6, 0], [27.2, 6, 9.6], 1.6, 'y', GELBW); m.cyl(4, 17.4, 1.1, 0, 3.6, o => { o.c = P.weiss; o.sp = 0.5; }, o => { o.c = P.blech; });
    m.box(14, 24, 1.2, 19, 27, 1.8, mFlat(HOLZ), (o, u, vv) => { o.c = mulc(HOLZ, (Math.floor(vv / 0.8) % 2) ? 0.9 : 1.05); }); wheel(m, 'y', 15.4, 27, 1, 1, 0.5, P.blech); m.box(15, 24.6, 1.8, 18, 26.4, 3.2, o => { o.c = P.rot; o.sp = 0.4; }, o => { o.c = mulc(P.rot, 1.15); o.sp = 0.4; }); m.tube([19, 25.5, 1.6], [21.4, 25.5, 2.6], 0.22, mFlat(HOLZ));
    pylon(m, 4.5, 30, 13, 1);
  } else { pipeRack(m, 2.6, 21.4, 7, 2 + lv); drum(m, 27.4, 18.4, 1.8, DARK); if (lv >= 3) drum(m, 23.6, 18.6, 1.4, lin('#b0421c')); crate(lv >= 3 ? 18.4 : 21.4, 18.2);
    truck(m, 13.2, 23.6, 0, 0, 1, 0, 0, 1); pylon(m, 3.5, 30, [0, 0, 14, 20, 23][lv], lv);
    if (lv >= 3) { tub(m, 2.4, 17.8, 2); tub(m, 8.6, 17.8, 4); } if (lv === 4) lampPost(m, 29.6, 29.4); }
  // Zaun vorne (niedrige Latten in Weiß), Lücke am Weg
  const pk = (a, b) => { if (m.K > 1) HD.picket(m, a, H - 0.9, b, H - 0.9, 2, P.weiss); else { const n = Math.max(1, Math.round((b - a) / 3)); for (let k = 0; k <= n; k++) { const x = a + (b - a) * k / n; m.box(x - 0.4, H - 1.3, 0, x + 0.4, H - 0.5, 2, mFlat(P.weiss)); } m.tube([a, H - 0.9, 1.4], [b, H - 0.9, 1.4], 0.3, mFlat(mulc(P.weiss, 0.88))); } };
  pk(dx + 2.6, lv === 1 ? 12 : 11);
  m.light(dx, y1 + 3, 7, 38, P.warm, 0.85, 'lamp'); m.door = [dx / 16, H / 16 + 0.2];
}; }
function lampPost(m, x, y) { m.tube([x, y, 0], [x, y, 9], 0.4, o => { o.c = P.anthr; o.sp = 0.5; }); m.ell(x, y, 10.2, 1.4, 1.4, 1.4, o => { o.c = P.weiss; o.e = E(P.warm, 2.2); o.sp = 0.6; }); m.light(x, y, 10.2, 52, P.warm, 0.95, 'lamp'); }
[72, 86, 90, 104].forEach((top, i) => def('handwerk' + (i + 1), 2, 2, top, handwerk(i + 1)));
def('handwerk', 2, 2, 72, handwerk(1));
window.ARTDIENSTE = { ids: ['bauhof1', 'bauhof2', 'bauhof3', 'bauhof4', 'handwerk1', 'handwerk2', 'handwerk3', 'handwerk4', 'dienstwagen'], truck, cone, barrier, ladder, drum, pile, F, T, pic, text, trows, col: { ORANGE, ORANGED, AMBER, SALT, SAND, ZINK, HOLZ, GELBW, DARK, NAVY } };
})();
