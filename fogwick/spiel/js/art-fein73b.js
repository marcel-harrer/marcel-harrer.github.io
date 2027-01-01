// Fogwick – 73-FEIN, Paket 1: Apotheke, Pizzeria, Villa, Tierarzt, Blumenladen (je 4 Stufen, 4 Drehungen) in der feinen Pixelart des Postamts.
// Stil-Anleitung und Bauteile: js/art-fein73.js (WART.K2.F73). Ersetzt die Modelle aus art-neu.js; lädt NACH art-hd-d.js (die Villa bekam dort sonst alte Teile darüber), auch im Bau-Thread (js/hdworker.js).
// Jedes Haus hat eine eigene Form: Apotheke = Putzbau mit Stufengiebel und Erker · Pizzeria = Backstein mit Walmdach und Steinofen · Villa = Flachbau mit Glasfront und Pool · Tierarzt = Scheune mit grünem Knickdach · Blumenladen = Spitzgiebel mit Glashaus.
(() => {
'use strict';
const K = window.WART && WART.K2, H = K && K.HDA, S7 = K && K.F73; if (!K || !H || !S7) { console.warn('art-fein73b: WART.K2.F73 fehlt'); return; }
const { P, E, lin, mulc, mixc, hash, pick } = K, { F, TOP, G, B, CYL, T, BMP, WIN, DOOR, AWN, TUBE, BED, BUSH, BENCH, BIN, BIKE, FLAT, CHAIN, GABLE, gBet, gLawn, gKies, gTile, mPutz, mSiding, mKlink, rKies, tw, GLO, GLU, HIGL, TYRE, DARK } = H;
const { Z, ZIEGELWAND, FENSTER, SATTELDACH, FALLROHR, GESIMSDACH, KAMIN, LUEFTER, HECKE, ZAUN, KUEBEL, LATERNE, PAKETSTAPEL, LIEFERWAGEN, GRUND, gWeg, reg, KLEIN, BLOCKSCHRIFT } = S7;
const fein = m => m.K > 1, r5 = x => Math.round(x * 2) / 2;
// ---------- Farben ----------
const C = { putz: lin('#f0e2c2'), gruen: lin('#3f7a56'), gruenD: lin('#2c5a40'), gruenH: lin('#62a077'), ital: lin('#2f7a45'), rot: lin('#c8402f'), fels: lin('#b0a289'), felsD: lin('#8c7e68'), hblau: lin('#a4cbe0'), blech: lin('#4c8a5c'), ton: lin('#b8643f'), glas: lin('#a9d4cc'), lila: lin('#9a7cc4'), rosa: lin('#e58aa4'), wasser: lin('#3aa6c4'), wasserH: lin('#9be4ee') };
// ---------- Schild ----------
const farbe = (i, c) => Array.isArray(c[0]) ? pick(i, c) : c;   // eine Farbe oder je Zeile eine
// Eigene 3×7-Schrift für kleine Tafeln (klare Formen, W, M und V 5 breit): fein 0,5 je Punkt, im Normalbild Striche je Buchstabe
const MINI = {}; 'B ##. #.# #.# ##. #.# #.# ##.|D ##. #.# #.# #.# #.# #.# ##.|F ### #.. #.. ##. #.. #.. #..|G ### #.. #.. #.# #.# #.# ###|K #.# #.# ##. #.. ##. #.# #.#|S ### #.. #.. ### ..# ..# ###|U #.# #.# #.# #.# #.# #.# ###|N #..# ##.# ##.# #.## #.## #..# #..#|A ### #.# #.# ### #.# #.# #.#|C ### #.. #.. #.. #.. #.. ###|E ### #.. #.. ### #.. #.. ###|H #.# #.# #.# ### #.# #.# #.#|I # # # # # # #|L #.. #.. #.. #.. #.. #.. ###|M #...# ##.## ##.## #.#.# #.#.# #...# #...#|O ### #.# #.# #.# #.# #.# ###|P ### #.# #.# ### #.. #.. #..|R ##. #.# #.# ##. #.# #.# #.#|T ### .#. .#. .#. .#. .#. .#.|V #...# #...# #...# #...# .#.#. .#.#. ..#..|W #...# #...# #.#.# #.#.# #.#.# ##.## #...#|Y #.# #.# #.# ### .#. .#. .#.|& .###. .#.#. .##.. ##..# #.##. #..#. .##.#|_ . . . . . . .'.split('|').forEach(q => { const p = q.split(' '); MINI[p[0]] = p.slice(1); });
const mini = str => { const h = ['', '', '', '', '', '', '']; let n = ''; [...str.replace(/ /g, '_')].forEach((c, k) => { const g = MINI[c]; if (k) h.forEach((z, i) => { h[i] += '.'; }); const a = Math.round(h[0].length / 2); g.forEach((z, i) => { h[i] += z; }); if (c !== '_') n = n.padEnd(a, '.') + (g[0].length > 3 ? '##' : '#'); }); return { n: [n, n, n], h, w: h[0].length / 2 }; };
// Kleine Tafel mit halb so großer Schrift (1–2 Zeilen), vorn und hinten; cx = Mitte
function TAFEL(m, cx, y0, y1, z, lines, op) { op = op || {}; const n = lines.length, W = lines.map(mini), w = r5(Math.max(...W.map(s => s.w)) + 2), h = n * 4 + 1, bg = op.bg || Z.weiss, fg = op.fg || C.gruenD, rim = op.rim || C.gruen, a0 = r5(cx - w / 2);
  for (const f of op.f || 'yb') { const ya = f === 'y' ? y1 : y0 - 0.5, yb = ya + 0.5, pl = f === 'y' ? yb : ya; B(m, a0, ya, z, a0 + w, yb, z + h, (o, u, v, ww, hh, g) => { const e = g !== f || u < 0.5 || u > ww - 0.5 || v < 0.5 || v > hh - 0.5; o.c = e && fein(m) ? rim : bg; if (op.glow && g === f && !e) o.e = E(bg, op.glow); }, rim);
    lines.forEach((s, i) => { const q = W[i]; if (fein(m)) BLOCKSCHRIFT(m, f, pl, r5(cx - q.w / 2), z + 1 + (n - 1 - i) * 4, s, MINI, 0.5, farbe(i, fg)); else BMP(m, f, pl, r5(cx - q.w / 2), z + 0.75 + (n - 1 - i) * 4, q, { '#': farbe(i, fg) }, 1.4); }); } return [a0, a0 + w, z + h]; }
// Große Schrift (volle Größe) in Zeilen untereinander auf einer Tafel
function GROSS(m, cx, y0, y1, z, lines, op) { const w = Math.max(...lines.map(s => tw(s))) + 2 * (op.rand || 1), n = lines.length, h = n * 6, a0 = r5(cx - w / 2);
  for (const f of op.f || 'yb') { const ya = f === 'y' ? y1 : y0 - 0.5, yb = ya + 0.5, pl = f === 'y' ? yb : ya; B(m, a0, ya, z, a0 + w, yb, z + h, (o, u, v, ww, hh, g) => { const e = fein(m) && (g !== f || u < 0.5 || u > ww - 0.5 || v < 0.5 || v > hh - 0.5); o.c = e ? op.rim : op.bg; if (op.glow && g === f && !e) o.e = E(op.bg, op.glow * 0.3); }, op.rim);
    lines.forEach((s, i) => { const t = tw(s), a = r5(cx - t / 2), zz = z + 0.5 + (n - 1 - i) * 6; if (fein(m)) T(m, f, pl, a, zz, s, farbe(i, op.fg), { glow: op.glow, hot: 0, bias: 1.4 }); else BLOCKSCHRIFT(m, f, pl, Math.round(a), Math.round(zz), s, KLEIN, 1, farbe(i, op.fg), op.glow); }); } }
// ---------- Dächer ----------
// Dach mit First entlang Y aus einem Profil [[x, z], …] von links nach rechts (Spitzgiebel, Knickdach); Giebelwände ab zg, ov = Überstand vorn und hinten
function PROFIL(m, y0, y1, x0, x1, zg, pts, mat, gab, op) { op = op || {}; const ov = op.ov === undefined ? 0.5 : op.ov, d = m.K > 1 ? 0.25 : 0.5, xm = (x0 + x1) / 2, trim = op.trim || Z.weiss, zt = Math.max(...pts.map(p => p[1])), zmin = Math.min(...pts.map(p => p[1])) - 0.6, hoehe = X => { for (let i = 0; i + 1 < pts.length; i++) if (X <= pts[i + 1][0] + 1e-6) { const a = pts[i], b = pts[i + 1]; return a[1] + (b[1] - a[1]) * (X - a[0]) / (b[0] - a[0]); } return pts[pts.length - 1][1]; };
  let weg = 0; const halb = pts.reduce((s, p, i) => i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0) / 2;
  for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), n = Math.ceil(L / d); for (let k = 0; k <= n; k++) { const t = k / n, X = a[0] + dx * t, Zz = a[1] + dz * t, u = Math.abs(weg + L * t - halb);
    for (let Y = y0 - ov; Y <= y1 + ov + 1e-6; Y += m.h5) { const o = m.reset(); mat(o, u, Y - y0 + ov, Y, X); if (u < 0.5) o.c = mulc(o.c, 1.3); o.bias = 0.3; if (Y < y0 || Y > y1 || X < x0 || X > x1) o.noH = true; m.put(X, Y, Zz, -dz / L, 0, dx / L + 0.05); }
    for (const Y of [y1 + ov, y0 - ov]) for (let q = 0; q <= 1; q += m.h5) { const o = m.reset(); o.c = mulc(trim, q > 0.6 ? 0.8 : 1); if (Zz - q < zmin) continue; o.bias = 0.8; o.noH = true; o.fine = fein(m); m.put(X, Y, Zz - q, 0, Y > y1 ? 1 : -1, 0.2); } } weg += L; }
  for (const f of 'yb') F(m, f, f === 'y' ? y1 : y0, x0, x1, zg, zt, (o, u, v, w, h) => { const X = f === 'y' ? x0 + u : x1 - u; if (v + zg > hoehe(X)) { o.skip = true; return; } gab(o, u, v, w, h, f); }, 0.05); return hoehe; }
// Blechdach mit Stehfalz
const FALZ = col => (o, u, v) => { o.c = mulc(col, v % 2.5 < 0.5 ? 1.25 : v % 2.5 < 1 ? 0.8 : 1); o.sp = 0.25; o.sh = 20; };
const ZIEGELM = (s, set) => (o, u, v, X, Y) => K.slate(o, u, v, X, Y, s, set[0], set[1], set[2], -1);
// ---------- Kleinteile ----------
// Blütenkugel in einer klaren Farbe
function BLUETE(m, x, y, z, r, col, sd) { m.ell(x, y, z, r, r, r * 0.85, (o, t, p, X, Y, Zz) => { const h = hash(Math.round(X * 1.6), Math.round(Y * 1.6 + Zz * 3), 7600 + sd); o.c = p > 1.9 ? P.laub : mulc(col, h > 0.8 ? 0.78 : p < 0.9 ? 1.1 : 0.96); o.noH = true; }); }
function EIMER(m, x, y, z, col, sd) { CYL(m, x, y, 1.1, z, z + 2, (o, u, v) => { o.c = mulc(P.blech, v > 1.4 ? 1.2 : 0.95); o.sp = 0.4; }, P.laub); BLUETE(m, x, y, z + 3, 1.5, col, sd); }
// Blumentreppe aus Holz: n Stufen mit Eimern (entlang X, Front nach +Y)
function BLUMENTREPPE(m, x, y, w, cols, n) { for (let r = 0; r < n; r++) { const a = y + r * 2.5, h = (n - 1 - r) * 1.5 + 0.5; B(m, x, a, 0, x + w, a + 2.5, h, (o, u, v) => { o.c = mulc(Z.holz, v > h - 0.5 ? 1.1 : 0.78); }, Z.holz); for (let k = 0, q = Math.floor(w / 3); k < q; k++) EIMER(m, x + 1.5 + k * 3, a + 1.25, h, pick(r * 2 + k, cols), r * 5 + k); } }
// Zypresse oder Kugelbaum im Kübel
function ZYPRESSE(m, x, y, h, sd) { B(m, x - 1.5, y - 1.5, 0, x + 1.5, y + 1.5, 2, (o, u, v) => { o.c = mulc(Z.weiss, v > 1.4 ? 1.02 : 0.86); }, P.erde); m.ell(x, y, 2 + h / 2, 1.7, 1.7, h / 2, (o, t, p, X, Y, Zz) => K.hd.laub(o, X, Y, Zz, 7620 + sd, P.hecke2, P.laub, P.laub2, 0.5, 0.86)); }
function PALME(m, x, y, h) { CYL(m, x, y, 1.75, 0, 2.5, (o, u, v) => { o.c = mulc(Z.weiss, v > 1.9 ? 1.05 : 0.88); }, P.erde); m.tube([x, y, 2], [x + 0.5, y, h], 0.6, (o, t, k) => { o.c = mulc(P.holzM, Math.floor(k * h * 0.8) % 2 ? 0.8 : 1.05); });
  for (let a = 0; a < 8; a++) { const c = Math.cos(a * 0.785 + 0.3), s = Math.sin(a * 0.785 + 0.3), q = a % 2; m.poly([[x + 0.5, y, h], [x + 0.5 + c * 2.5, y + s * 2.5, h + 1], [x + 0.5 + c * 4.5, y + s * 4.5, h - 0.75 - q]], 0.6, o => { o.c = q ? P.laub2 : P.laub; }); } m.ell(x + 0.5, y, h, 0.9, 0.9, 0.8, o => { o.c = P.laubH; }); }
// Kräuterbeet: Holzrahmen, Erde, Reihen aus Kräuterkugeln, weiße Namensschildchen
function KRAEUTER(m, x0, y0, x1, y1, sd) { B(m, x0, y0, 0, x1, y1, 1, (o, u, v) => { o.c = mulc(Z.holz, v > 0.5 ? 1.05 : 0.8); }, (o, u, v, X, Y) => { o.c = u < 0.5 || v < 0.5 || u > x1 - x0 - 0.5 || v > y1 - y0 - 0.5 ? Z.holz : mulc(P.erde, 0.9); });
  let r = 0; for (let y = y0 + 1.5; y <= y1 - 1.2; y += 2, r++) { const q = (r + sd) % 4; for (let x = x0 + 2.25, k = 0; x <= x1 - 1.2; x += 2, k++) { const c = [P.laubH, C.gruenH, P.laub, P.laub2][q]; m.ell(x, y, 1.6, 0.9, 0.85, q === 1 ? 1.5 : 1, (o, t, p, X, Y, Zz) => { o.c = q === 1 && p < 1.1 ? C.lila : q === 3 && p < 0.7 ? Z.weiss : mulc(c, hash(Math.round(X * 2), Math.round(Zz * 2), sd + k) > 0.5 ? 1 : 0.84); o.noH = true; }); } B(m, x0 + 0.5, y, 1, x0 + 1, y + 0.5, 2.5, Z.weiss, Z.weiss); } }
// Rad quer zur Fahrt (Achse X), für Mofa und Karren
function RAD(m, x, y, r, c, sp) { for (const f of 'xl') F(m, f, f === 'x' ? x + 0.5 : x, y - r, y + r, 0, 2 * r, (o, u, v) => { const du = u - r, dv = v - r, d = Math.hypot(du, dv); if (d > r + 0.05) { o.skip = true; return; } o.c = d > r - 0.6 ? c : d < 0.4 ? P.chrom : (sp ? Math.abs(Math.sin(Math.atan2(dv, du) * 3)) < 0.45 : true) ? P.blech : c; if (sp && d <= r - 0.6 && d >= 0.4 && Math.abs(Math.sin(Math.atan2(dv, du) * 3)) >= 0.45) o.skip = true; o.noH = true; }, 0.2); for (let a = 0; a < 6.283; a += 0.25 / r) { const o = m.reset(); o.c = c; o.noH = true; m.put(x + 0.25, y + Math.cos(a) * r, r + Math.sin(a) * r, 0, Math.cos(a), Math.sin(a)); } }
// Liefer-Mofa mit Pizzabox (entlang Y, Nase nach +Y, 7 lang)
function MOFA(m, x, y, col) { RAD(m, x + 0.75, y + 1.25, 1.25, TYRE); RAD(m, x + 0.75, y + 5.75, 1.25, TYRE); B(m, x + 0.5, y + 1, 1.5, x + 1.5, y + 4, 3, o => { o.c = col; o.sp = 0.4; }, P.anthr); B(m, x + 0.5, y + 4, 1.25, x + 1.5, y + 5, 2, col, P.anthr); B(m, x + 0.25, y + 4.75, 1.75, x + 1.75, y + 5.25, 4, col, col); TUBE(m, [x - 0.5, y + 4.75, 4.5], [x + 2.5, y + 4.75, 4.5], 0.25, P.anthr, 0.3); m.ell(x + 1, y + 5.4, 3.9, 0.5, 0.4, 0.5, o => { o.c = P.warm; o.e = E(P.warm, 0.9); });
  B(m, x - 0.25, y - 0.25, 3, x + 2.25, y + 2.25, 5, (o, u, v, w) => { o.c = C.rot; if (u > 0.5 && u < w - 0.5 && v >= 0.5 && v < 1.5) o.c = Z.weiss; }, (o, u, v) => { o.c = Math.hypot(u - 1.25, v - 1.25) < 0.8 ? P.gelb : mulc(C.rot, 1.1); }); }
// Tisch mit karierter Decke und zwei Stühlen (Stühle entlang X)
const KARO = c => (o, u, v) => { o.c = (Math.floor(u / 1.34 + 1e-6) + Math.floor(v / 1.34 + 1e-6)) % 2 ? c : Z.weiss; };
function KAROTISCH(m, x, y, c) { TUBE(m, [x, y, 0], [x, y, 3], 0.4, Z.holzD); B(m, x - 2, y - 2, 2.5, x + 2, y + 2, 4, (o, u, v) => { o.c = v < 0.5 ? mulc(c, 0.9) : mulc(Z.weiss, 0.92); }, KARO(c)); CYL(m, x, y, 0.5, 4, 5, C.ital, o => { o.c = P.warm; o.e = E(P.warm, 1.3); });
  for (const s of [-1, 1]) { const a = x + s * 3.5; B(m, a - 1, y - 1, 1.5, a + 1, y + 1, 2, mulc(C.ital, 0.9), mulc(C.ital, 1.25)); B(m, a - 1, y - 1, 0, a + 1, y + 1, 1.5, (o, u) => { if (u > 0.5 && u < 1.5) { o.skip = true; return; } o.c = C.gruenD; }, 0); const b = s < 0 ? a - 1 : a + 0.5; B(m, b, y - 1, 2, b + 0.5, y + 1, 4.5, (o, u, v, w, h, f) => { o.c = mulc(C.ital, v > 1.9 ? 1.3 : 1); }, mulc(C.ital, 1.3)); } }
function HOLZSTAPEL(m, x, y, w, d, h) { B(m, x, y, 0, x + w, y + d, h, (o, u, v, ww, hh, f) => { const a = (u + (Math.floor(v / 1.5) % 2) * 0.75) % 1.5 - 0.75, b = v % 1.5 - 0.75, r = Math.hypot(a, b); if (f === 'x' || f === 'l') { o.c = mulc(Z.holzD, v % 1.5 < 0.5 ? 0.7 : 1); return; } o.c = r > 0.8 ? mulc(Z.holzD, 0.55) : r > 0.5 ? Z.holzD : lin('#dcb478'); }, (o, u) => { o.c = mulc(Z.holzD, u % 1.5 < 0.5 ? 0.7 : 1.1); }); }
// Lichterkette über Pfosten
function LICHTER(m, pts, h, col) { for (const [x, y] of pts) TUBE(m, [x, y, 0], [x, y, h], 0.3, col || Z.holzD); for (let i = 0; i + 1 < pts.length; i++) CHAIN(m, [pts[i][0], pts[i][1], h], [pts[i + 1][0], pts[i + 1][1], h], 1.2, i, [P.warm]); }
// Hund (entlang X, Blick nach +X) und sitzende Katze
function HUND(m, x, y, c, c2) { for (const [a, b] of [[0, 0], [2.5, 0], [0, 1.25], [2.5, 1.25]]) B(m, x + a, y + b, 0, x + a + 0.75, y + b + 0.5, 1.5, mulc(c, 0.85), 0); B(m, x, y, 1.25, x + 3.25, y + 1.75, 2.75, (o, u, v, w, h, f) => { o.c = f !== 'x' && u > 1 && u < 2.25 ? c2 : c; }, o => { o.c = mulc(c, 1.08); }); B(m, x + 2.5, y, 2.5, x + 4.25, y + 1.75, 4.25, c, mulc(c, 1.1)); B(m, x + 4.25, y + 0.25, 2.5, x + 5, y + 1.5, 3.25, (o, u, v, w, h, f) => { o.c = f === 'x' && v > 0.25 ? P.schwarz : c2; }, P.schwarz); for (const q of [-0.25, 1.5]) B(m, x + 2.5, y + q, 2.75, x + 3.25, y + q + 0.5, 4.25, c2, c2); TUBE(m, [x, y + 0.9, 2.5], [x - 1, y + 0.9, 4], 0.3, c); }
function KATZE(m, x, y, z, c) { B(m, x, y, z, x + 1.5, y + 1.5, z + 2, c, c); B(m, x, y + 0.25, z + 1.75, x + 1.5, y + 1.75, z + 3.25, (o, u, v, w, h, f) => { o.c = f === 'y' && v > 0.6 && v < 1.1 && (u < 0.5 || u > 1) ? P.gelb : c; }, c); for (const a of [0, 1]) B(m, x + a, y + 1, z + 3.25, x + a + 0.5, y + 1.5, z + 4, c, c); TUBE(m, [x, y + 0.5, z + 0.4], [x - 1.25, y + 1, z + 0.4], 0.3, c); }
// 80er-Coupé, 13 × 5,5 × 5,25, entlang Y, Nase nach +Y; rundum gezeichnet
function AUTO(m, x, y, c) { const W = 5.5, x1 = x + W, y1 = y + 13, rad = [2.75, 10.25], lack = o => { o.sp = 0.4; o.sh = 35; }, K0 = a => a > 9.25 ? 3 : a > 7.5 ? 3 + (9.25 - a) * 1.3 : a > 3.5 ? 5.25 : a > 2 ? 3.25 + (a - 2) * 1.33 : 3.25;
  for (const f of 'xl') F(m, f, f === 'x' ? x1 : x, y, y1, 0.5, 5.25, (o, u, v, w) => { const a = f === 'l' ? u : w - u, z = v + 0.5; if (z > K0(a) + 0.01) { o.skip = true; return; } for (const q of rad) { const d = Math.hypot(a - q, z - 1.25); if (d < 1.55) { o.c = d < 0.8 ? P.chrom : TYRE; return; } } o.c = mulc(c, z < 1 ? 0.55 : 0.97); if (z >= 1.75 && z < 2.25) o.c = mulc(c, 0.72); lack(o); if (z > 3.25 && z < K0(a) - 0.5 && a > 2.5 && a < 9) { if (Math.abs(a - 5.5) < 0.3) return; o.c = mixc(GLU, GLO, (z - 3) / 2); o.sp = 0.7; } if (fein(m) && Math.abs(a - 8) < 0.26 && z < 3.25) o.c = mulc(c, 0.65); });
  F(m, 'y', y1, x, x1, 0.5, 3, (o, u, v, w) => { o.c = c; lack(o); if (v < 0.75) { o.c = P.chrom; return; } if (v >= 1 && v < 2) { if (u < 1.25 || u > w - 1.25) { o.c = P.warm; o.e = E(P.warm, 0.8); } else o.c = P.anthr; } }); F(m, 'b', y, x, x1, 0.5, 3.25, (o, u, v, w) => { o.c = c; lack(o); if (v < 0.75) { o.c = P.chrom; return; } if (v >= 1.25 && v < 2.25) { if (u < 1.5 || u > w - 1.5) { o.c = Z.rot; o.e = E(P.nRot, 0.5); } else if (Math.abs(u - w / 2) < 0.9) o.c = Z.weiss; } });
  TOP(m, x, y1 - 3.75, x1, y1, 3, (o, u) => { o.c = mulc(c, Math.abs(u - W / 2) < 1 ? 1.12 : 1.02); lack(o); }); TOP(m, x, y, x1, y + 2, 3.25, o => { o.c = mulc(c, 1.02); lack(o); }); TOP(m, x + 0.25, y + 3.5, x1 - 0.25, y + 7.5, 5.25, (o, u, v) => { o.c = u > 1 && u < 4 && v > 1.25 && v < 3 ? GLU : mulc(c, 1.08); lack(o); });
  const scheibe = (a0, a1, z0, z1, ny) => { const n = Math.ceil(Math.hypot(a1 - a0, z1 - z0) / (m.K > 2 ? 0.1 : m.K > 1 ? 0.2 : 0.4)); for (let i = 0; i <= n; i++) { const t = i / n, Y = y + a0 + (a1 - a0) * t, Zz = z0 + (z1 - z0) * t; for (let X = x + 0.25; X <= x1 - 0.25 + 1e-6; X += m.K > 2 ? 0.125 : 0.25) { const o = m.reset(), u = X - x, e = u < 0.75 || u > W - 0.75 || t > 0.92; o.c = e ? c : mixc(GLU, GLO, t); if (!e && Math.abs(u - 1.5 - t * 1.5) < 0.4) o.c = mixc(o.c, HIGL, 0.5); o.sp = 0.6; o.bias = 0.15; m.put(X, Y, Zz, 0, ny, 0.9); } } }; scheibe(9.25, 7.5, 3, 5.25, 1); scheibe(2, 3.5, 3.25, 5.25, -1);
  for (const q of rad) for (const s of [0, 1]) B(m, s ? x1 - 0.5 : x, y + q - 1, 0, s ? x1 : x + 0.5, y + q + 1, 0.75, TYRE, 0); }

// =====================================================================================================
// Apotheke „WILLOW PHARMACY“ (2×2): 1 Putzbau mit Stufengiebel, Erker und Kräuterbeet → 2 grüne Markise, Bank, Rad → 3 Obergeschoss mit Läden → 4 Dachgeschoss mit Gauben, Nachtdienst-Laterne
// =====================================================================================================
const MOERSER = ['     PP ', '    PP  ', '   PP   ', 'GGGGGGGG', ' GGGGGG ', ' GGGGGG ', '  GGGG  ', ' GGGGGG '];
const FLASCH = [C.rot, P.gelb, C.gruenH, C.lila, P.himmel, P.orange];
const FLASCHEN = (o, u, v, w, h) => { const r = Math.floor(v / 2.75), b = v % 2.75, i = Math.floor(u / 1.5); if (b < 0.5) { o.c = Z.holzD; o.e = null; return; } const a = u % 1.5; if (a > 0.25 && a < 1.25 && b < 1.9 || a > 0.5 && a < 1 && b < 2.4) { o.c = pick(i * 2 + r * 3 + (i >> 2), FLASCH); o.e = E(o.c, 0.55); o.sp = 0.5; } };
const ap = [C.gruen, lin('#3a7468'), lin('#5c7a3e'), C.gruen];
reg('pharmacy', 2, 2, [56, 56, 66, 74], (m, v, lv) => {
  const gr = pick(v, ap), dx = lv === 1 ? 21 : 24, x0 = 2, x1 = 30, y0 = 5, y1 = 16, zo = lv >= 3 ? 30 : 20, wand = mPutz(C.putz, 7501, Z.steinD);
  const ecke = (o, u, vv, w, h, f) => { wand(o, u, vv, w, h, f); if (vv > 1.5 && (u < 1.5 || u > w - 1.5)) o.c = mulc(Z.weiss, vv % 3 < 0.5 ? 0.82 : 1); };
  GRUND(m, 32, 32, [[dx - 3, 16, dx + 3, 32, gWeg(dx - 3, dx + 3)], [1.5, 16, dx, 21, gBet(7502, 4)], [18, 2, 25, 5, gBet(7503, 4)]]);
  B(m, x0, y0, 0, x1, y1, zo, ecke, 0);
  // Erker mit Flaschen
  const e0 = 4, e1 = 14, ey = y1 + 2; B(m, e0, y1, 0, e1, ey, 2.5, (o, u, vv) => { o.c = mulc(gr, vv < 0.5 ? 0.7 : vv > 2 ? 1.25 : u % 2.5 < 0.5 ? 0.85 : 1); }, 0); WIN(m, 'y', ey, e0, 2.5, e1 - e0, 6.5, { fr: Z.weiss, mx: 5, inner: FLASCHEN, light: 0.6, lr: 34 }); for (const f of 'xl') WIN(m, f, f === 'x' ? e1 : e0, y1, 2.5, 2, 6.5, { fr: Z.weiss }); B(m, e0 - 0.5, y1, 9, e1 + 0.5, ey + 0.5, 10, (o, u, vv) => { o.c = mulc(gr, vv > 0.5 ? 1.2 : 0.9); }, mulc(gr, 1.1)); 
  // Tür, schmales Fenster
  DOOR(m, 'y', y1, dx - 2.5, 5, 9, { glass: 2, col: gr, fr: Z.weiss }); B(m, dx - 3, y1, 0, dx + 3, y1 + 1.5, 0.75, Z.steinD, Z.stein); m.light(dx, y1 + 3, 8, 34, P.warm, 0.7, 'lamp');
  if (lv >= 2) { FENSTER(m, 'y', y1, 16, 2.5, 3.5, 6, { light: 0, sturz: 0 }); AWN(m, 'y', y1, dx - 3.5, dx + 3.5, 10, 2.5, 1.5, gr, Z.weiss, 1.5); }
  // Seiten und Rückwand
  for (const f of 'xl') { FENSTER(m, f, f === 'x' ? x1 : x0, 8, 2.5, 5, 6, { mx: 2.5, my: 4, light: 0.3, inner: f === 'x' ? FLASCHEN : undefined, sturz: 0 }); }
  DOOR(m, 'b', y0, 20, 4, 8.5, { glass: 1, col: gr }); for (const a of [5, 11]) FENSTER(m, 'b', y0, a, 3, 4, 5, { mx: 2, light: a === 5 ? 0.3 : 0, sturz: 0 }); B(m, 26, y0 - 0.75, 3, 27.5, y0, 5.5, P.blechD, P.blech);
  // kleines Schild, Gurtgesims, Obergeschoss
  const sx = lv === 1 ? 16 : 14; GROSS(m, 16, y0, y1, 12.5, ['WILLOW'], { bg: gr, fg: Z.weiss, rim: lv >= 3 ? Z.messing : C.gruenD, glow: lv >= 3 ? 0.35 : 0 });
  if (lv >= 3) { B(m, x0 - 0.5, y0 - 0.5, 20.5, x1 + 0.5, y1 + 0.5, 21.5, (o, u, vv) => { o.c = mulc(gr, vv > 0.5 ? 1.2 : 0.9); }, mulc(gr, 1.1));
    for (const f of 'yb') for (const a of [4.5, 13.5, 22.5]) { const pl = f === 'y' ? y1 : y0; FENSTER(m, f, pl, a + 1, 23.5, 3.5, 5.5, { my: 3.5, mx: 1.5, light: a < 14 ? 0.3 : 0, lr: 24, sturz: 0 }); for (const q of [a - 0.75, a + 4.75]) F(m, f, pl, q, q + 1.5, 23, 29.5, (o, u, vv) => { o.c = mulc(gr, vv % 1 < 0.5 ? 0.82 : 1.08); }, 0.35); }
    for (const f of 'xl') FENSTER(m, f, f === 'x' ? x1 : x0, 8.5, 23.5, 4, 5.5, { my: 3.5, mx: 2, light: 0.2, lr: 20, sturz: 0 }); }
  // grünes Gesims und Stufengiebel mit Mörser
  const t = GESIMSDACH(m, x0, y0, x1, y1, zo, gr, { dach: lin('#9c9078') }); FALLROHR(m, x0, y0, x1, y1, zo, ['xb', 'lb']);
  const giebel = (y, f) => { const q = f === 'y' ? y - 1 : y; B(m, 9, q, zo + 1, 23, q + 1, t + 2, C.putz, mulc(gr, 1.15)); B(m, 11, q, t + 2, 21, q + 1, t + 9, C.putz, mulc(gr, 1.15)); for (const [a, b, z] of [[8.5, 11, t + 2], [21, 23.5, t + 2], [10.5, 21.5, t + 9]]) B(m, a, q - 0.5, z, b, q + 1.5, z + 1, (o, u, vv) => { o.c = mulc(gr, vv > 0.5 ? 1.2 : 0.95); }, mulc(gr, 1.15)); BMP(m, f, f === 'y' ? q + 1 : q, 12, t + 0.5, MOERSER, { G: C.gruenD, P: Z.messing }, 1.3); };
  if (lv < 4) { giebel(y1 + 1, 'y'); giebel(y0 - 1, 'b'); LUEFTER(m, 25, 8, t - 1.5); KAMIN(m, 3.5, 7, t - 1.5, t + 5); }
  else { const set = [lin('#4f7f66'), lin('#447058'), lin('#5d9076')]; m.hip(x0, y0, x1, y1, t, 8, 0.5, ZIEGELM(7505, set)); giebel(y1 + 1, 'y'); giebel(y0 - 1, 'b'); KAMIN(m, 3.5, 9, t, t + 9); KAMIN(m, 25.5, 9, t, t + 9);
    TUBE(m, [dx + 4, y1, 15], [dx + 4, y1 + 2, 15], 0.3, P.anthr); B(m, dx + 3, y1 + 1, 11.5, dx + 5, y1 + 3, 14.5, (o, u) => { o.c = u < 0.5 || u > 1.5 ? P.anthr : C.rot; if (u >= 0.5 && u <= 1.5) o.e = E(P.nRot, 1.3); }, P.anthr); m.light(dx + 4, y1 + 4, 13, 22, P.nRot, 0.5, 'lamp'); }
  // Kräutergarten links, Hecke, Weg
  HECKE(m, 0.75, 17.5, 2.25, 31.25, 2.5); HECKE(m, 2.25, 29.75, dx - 4, 31.25, 2.5); const kb = lv === 1 ? 15.5 : 18.5;
  KRAEUTER(m, 3.5, 22, lv === 1 ? 9 : 10.5, 28.5, 1); KRAEUTER(m, lv === 1 ? 10.5 : 12.5, 22, kb + 0.5, 28.5, 2); KUEBEL(m, dx - 4.5, 18, 1); if (lv >= 2) BENCH(m, 4.5, 19, 'x', gr, 'b');
  // rechts vom Weg
  const rx = dx + 4; if (lv === 1) { BED(m, 25, 17, 29, 19, 7510, [C.lila, Z.weiss]); BIKE(m, 27.5, 21.5, C.rot, 'y'); BUSH(m, 28, 28, 1.6, 7511, C.lila); HECKE(m, 29.75, 17.5, 31.25, 31.25, 2.5); HECKE(m, 25, 29.75, 29.75, 31.25, 2.5); }
  else { HECKE(m, 29.75, 17.5, 31.25, 31.25, 2.5); KUEBEL(m, 29, 18.5, 2); if (lv === 2) BIKE(m, 28.5, 22, C.rot, 'y'); else { CYL(m, 29, 24.5, 1.5, 0, 1, Z.steinD, Z.stein); m.ell(28.9, 24.5, 2.75, 1.75, 1.75, 1.75, o => { o.c = mulc(Z.stein, 1.05); }, null, 1); CYL(m, 28.9, 24.5, 1.75, 2.75, 3.5, Z.stein, (o, a, b) => { o.c = Math.hypot(a, b) > 1.3 ? Z.stein : P.laubH; }); TUBE(m, [28.9, 24.5, 3], [28, 24, 6], 0.45, Z.messing, 0.4); } }
  LATERNE(m, rx + (lv === 1 ? 1 : 0.25), 28, 9);
  HECKE(m, 1.5, 0.75, 17, 2.25, 2.5); HECKE(m, 26, 0.75, 31, 2.25, 2.5); BIN(m, 15.5, 3.5, gr); PAKETSTAPEL(m, 7, 2.5, 0.3, lv >= 2 ? 2 : 1);
  m.door = [(lv === 1 ? 21.1 : 24.1) / 16, 19 / 16]; m.sign = { X: sx, Y: y1, Z: 14, c: 'white' };
});

// =====================================================================================================
// Pizzeria „LUIGI'S“ (3×2): 1 Backsteinhaus mit Steinofen, zwei Tische → 2 großer Gastraum, Terrasse mit Schirm → 3 Obergeschoss mit Balkon, Liefer-Mofa → 4 Dachterrasse mit Wein-Pergola, 3 Mofas
// =====================================================================================================
// Markise rot-weiß-grün
function MARKISE3(m, y, a0, a1, zt, d) { const cs = [C.rot, Z.weiss, C.ital, Z.weiss], n = m.K > 2 ? 0.14 : 0.35, L = Math.hypot(d, 1.5); for (let t = 0; t <= 1.0001; t += n / L) for (let A = a0; A <= a1 + 1e-6; A += m.h5) { const o = m.reset(); o.c = mulc(pick(Math.floor((A - a0 + 1e-6) / 1.5), cs), 0.94 + t * 0.12); o.bias = 0.45; m.put(A, y + t * d, zt - t * 1.5, 0, 1.5, d); } F(m, 'y', y + d, a0, a1, zt - 2.5, zt - 1.5, (o, u, v) => { if (v < 0.5 && u % 1.5 < 0.5) { o.skip = true; return; } o.c = mulc(pick(Math.floor((u + 1e-6) / 1.5), cs), 0.85); }, 0.45); }
const GAST = (o, u, v, w) => { const k = u % 4; if (v < 2 && k > 0.5 && k < 3) { o.c = (Math.floor(u) + Math.floor(v)) % 2 ? C.rot : Z.weiss; o.e = E(o.c, 0.45); } else if (v > 3.5 && v < 4.75 && k > 1 && k < 2.25) { o.c = P.nGelb; o.e = E(P.warm, 1.4); } };
const TERRA = [[lin('#c06a42'), lin('#a85836'), lin('#cf7c50')], [lin('#b4603c'), lin('#9c5032'), lin('#c47048')], [lin('#a85a3e'), lin('#924a32'), lin('#ba6a4a')], [lin('#c87448'), lin('#b0603a'), lin('#d88858')]];
reg('pizzeria', 3, 2, [56, 56, 66, 68], (m, v, lv) => {
  const dx = lv === 1 ? 29 : 24, x0 = 13.5, x1 = 46.5, y0 = 5, y1 = 16, zt = lv <= 2 ? 21 : 18.5, dach = pick(v, TERRA), wand = ZIEGELWAND({ c1: lin('#a8573f'), c2: lin('#8e4634'), s: 7521, eck: 1 }), ohne = ZIEGELWAND({ c1: lin('#a8573f'), c2: lin('#8e4634'), s: 7521, sockel: 0 }), putz = mPutz(lin('#f2dcb0'), 7522, lin('#f2dcb0'));
  const terr = gTile(lin('#e2c39a'), lin('#d3b085'), 4, 7523);
  GRUND(m, 48, 32, [[1, 16, 13, 32, gKies(7524)], [dx - 3, 16, dx + 3, 32, gWeg(dx - 3, dx + 3)], [dx + 3, 16, 46, 29.5, terr], [13, 16, dx - 3, lv === 1 ? 29.5 : 21, terr], [22, 2, 30, 5, gBet(7525, 4)], [1, 4, 14, 17, gBet(7526, 5)]]);
  B(m, x0, y0, 0, x1, y1, zt, wand, 0);
  // Steinofen links: Feldstein, runde Kuppel, dicker Kamin, glühende Öffnung
  const fels = (o, u, vv) => { const r = Math.floor(vv / 2), a = u + (r % 2) * 1.5, h = hash(Math.floor(a / 3), r, 7527); o.c = mulc(mixc(C.felsD, C.fels, h), vv % 2 < 0.5 || a % 3 < 0.5 ? 0.72 : 1.05); };
  B(m, 2.5, 6, 0, x0, 14.5, 7, fels, mulc(C.fels, 0.95)); m.ell(7.5, 10.25, 7, 4.75, 4, 4.5, (o, t, p, X, Y, Zz) => { fels(o, t * 4.5 + 30, p * 4.5); o.c = mulc(mixc(o.c, lin('#c98a5c'), 0.35), 1.02); }, null, 7);
  F(m, 'y', 14.5, 4.25, 10.75, 1.5, 6.5, (o, u, vv, w) => { const d = Math.hypot(u - w / 2, Math.max(0, vv - 2)); if (d > 3.25) { o.skip = true; return; } if (d > 2.25) { o.c = mulc(Z.ziegel, Math.floor(Math.atan2(vv - 2, u - w / 2) * 4) % 2 ? 0.85 : 1.1); return; } if (vv < 0.5) { o.c = Z.stein; return; } o.c = vv < 1.5 + hash(Math.floor(u * 2), 1, 7528) * 1.5 ? P.nGelb : d < 1.5 ? lin('#f08a30') : lin('#a83a18'); o.e = E(lin('#ff8a3a'), vv < 2 ? 1.6 : 0.9); }, 0.3); m.light(7.5, 18, 4, 30, lin('#ff8a3a'), 0.8, 'lamp'); B(m, 4, 14.5, 0.75, 11, 16, 1.5, Z.steinD, Z.stein);
  const kz = lv >= 3 ? 37 : 30; B(m, 9, 5.5, 7, x0, 10, kz, fels, 0); B(m, 8.5, 5, kz, x0 + 0.5, 10.5, kz + 1, Z.steinD, (o, u, vv) => { o.c = u > 1 && u < 4 && vv > 1 && vv < 4 ? DARK : Z.stein; }); for (const q of [[9, 5.5], [12.5, 5.5], [9, 9], [12.5, 9]]) B(m, q[0], q[1], kz + 1, q[0] + 1, q[1] + 1, kz + 2.5, Z.ziegel, 0); B(m, 8.5, 5, kz + 2.5, x0 + 0.5, 10.5, kz + 3, C.ton, C.ton); m.smoke.push([11.25, 7.75, kz + 4]);
  // Fenster, Tür, Markisen
  const FE = lv === 1 ? [[16, 8], [34, 10]] : [[14.5, 5.5], [29.5, 7], [38.5, 6.5]]; for (const [a, w] of FE) { FENSTER(m, 'y', y1, a, 2.5, w, 6, { mx: w > 7 ? w / 2 : w / 2, inner: GAST, light: 0.5, lr: 32, sturz: 0 }); MARKISE3(m, y1, a - 0.75, r5(a - 0.75 + Math.ceil((w + 1) / 1.5) * 1.5), 9.5, 2); }
  DOOR(m, 'y', y1, dx - 2.5, 5, 9, { dbl: 1, glass: 2, col: C.ital, fr: Z.weiss }); B(m, dx - 3, y1, 0, dx + 3, y1 + 1.5, 0.75, Z.steinD, Z.stein); m.light(dx, y1 + 3, 8, 36, P.warm, 0.8, 'lamp');
  FENSTER(m, 'x', x1, 7.5, 2.5, 6, 6, { mx: 3, inner: GAST, light: 0.4 }); for (const a of [16.5, 33, 40]) FENSTER(m, 'b', y0, a, 3, 4, 5, { mx: 2, light: a === 33 ? 0.3 : 0, sturz: 0 }); DOOR(m, 'b', y0, 24, 4, 8.5, { glass: 1, col: C.ital });
  GROSS(m, 30, y0, y1, lv <= 2 ? 12 : 11, ["LUIGI'S"], { rand: 2, bg: lin('#24563a'), fg: lin('#ffe9b8'), rim: C.rot, glow: lv >= 3 ? 0.4 : 0 });
  const band = (z0, z1) => B(m, x0 - 0.5, y0 - 0.5, z0, x1 + 0.5, y1 + 0.5, z1, (o, u, vv) => { o.c = mulc(Z.creme, vv < 0.5 ? 0.85 : 1); }, Z.creme);
  if (lv <= 2) { m.hip(x0, y0, x1, y1, zt, 6.5, 0.5, ZIEGELM(7530, dach)); FALLROHR(m, x0, y0, x1, y1, zt, ['xb']); }
  else {   // Obergeschoss in warmem Putz; Stufe 4: rechts Dachterrasse mit Wein
    const ho = 28.5, ux = lv === 4 ? 31 : x1; band(zt, zt + 1); B(m, x0, y0, zt + 1, ux, y1, ho, putz, 0);
    for (const f of 'yb') for (const a of lv === 4 ? [16, 24] : [16, 25, 34, 41]) { const pl = f === 'y' ? y1 : y0; FENSTER(m, f, pl, a, 21, 3.5, 5.5, { mx: 1.5, light: a === 16 ? 0.3 : 0, lr: 24, sturz: 0 }); for (const q of [a - 1.75, a + 3.75]) F(m, f, pl, q, q + 1.5, 20.5, 27, (o, u, vv) => { o.c = mulc(C.ital, vv % 1 < 0.5 ? 0.82 : 1.1); }, 0.35); if (f === 'y') { B(m, a - 0.5, y1, 19.5, a + 4, y1 + 1, 20.5, C.ton, C.ton); for (const q of [0.5, 1.75, 3]) BLUETE(m, a + q, y1 + 0.5, 21, 0.8, C.rot, a + q); } }
    FENSTER(m, 'x', ux, 8.5, 21, 4, 5.5, { mx: 2, light: 0.3, lr: 24, sturz: 0 }); m.hip(x0, y0, ux, y1, ho, 5.5, 0.5, ZIEGELM(7530, dach));
    if (lv === 4) { TOP(m, ux, y0, x1, y1, zt + 1, terr); for (const [a, b, c, d] of [[ux, y1 - 0.5, x1, y1], [x1 - 0.5, y0, x1, y1], [ux, y0, x1, y0 + 0.5]]) B(m, a, b, zt + 1, c, d, zt + 3.5, (o, u, vv) => { if (vv > 0.4 && vv < 1.9 && u % 1.5 > 0.6) { o.skip = true; return; } o.c = P.anthr; }, P.anthr);
      for (const px of [ux + 1, x1 - 2]) for (const py of [y0 + 1, y1 - 2]) B(m, px, py, zt + 1, px + 0.75, py + 0.75, zt + 8.5, Z.holz, 0); for (let X = ux + 0.5; X < x1 - 0.5; X += 2.5) B(m, X, y0 + 0.5, zt + 8.5, X + 0.75, y1 - 0.5, zt + 9.25, Z.holzD, Z.holz); [[33, 7], [37, 6.5], [42, 7], [44.5, 11], [34, 12], [39.5, 9]].forEach(([a, b], k) => { m.ell(a, b, zt + 9.75, 1.9, 1.8, 0.9, (o, t, p, X, Y, Zz) => K.hd.laub(o, X, Y, Zz, 7531 + k, P.laub, P.laub2, P.laubH, 0.5, 0.86)); m.ell(a + 0.5, b + 1, zt + 7.75, 0.6, 0.6, 1, o => { o.c = C.lila; }); });
      const mm = m.tx; B(m, 36.5, 8.5, zt + 1, 40.5, 12.5, zt + 4, (o, u, vv) => { KARO(C.rot)(o, u, vv); if (vv < 1) o.skip = true; }, KARO(C.rot)); CHAIN(m, [ux + 1, y1 - 1, zt + 8], [x1 - 1, y1 - 1, zt + 8], 1, 0, [P.warm]); m.light(39, 12, zt + 6, 30, P.warm, 0.5, 'lamp'); } }
  // Hof links: Holzstapel, Mofas
  HOLZSTAPEL(m, 2, 17, 5, 3, lv === 1 ? 4.5 : 3); if (lv >= 3) { for (let k = 0; k < (lv === 4 ? 3 : 1); k++) MOFA(m, 2 + k * 3.75, 22.5, k === 1 ? C.ital : Z.weiss); } else { HOLZSTAPEL(m, 8.5, 17.5, 3.5, 2.5, 3); PAKETSTAPEL(m, 3, 23, 0.3, 3); CYL(m, 10.5, 24.5, 1.5, 0, 3.5, (o, u, vv) => { o.c = mulc(Z.holz, vv > 0.8 && vv < 1.3 || vv > 2.4 && vv < 2.9 ? 0.5 : u % 1 < 0.5 ? 0.85 : 1.05); }, Z.holzD); }
  HECKE(m, 0.75, 17, 1.75, 31, 2.5); if (lv <= 2) HECKE(m, 1.75, 29.75, 12, 31.25, 2.5);
  // Terrasse: karierte Tische, Lichterkette, Kübel
  const TI = lv === 1 ? [[18.5, 23.5], [39, 23]] : [[32.5, 23.5], [41.5, 23]]; for (const [a, b] of TI) KAROTISCH(m, a, b, C.rot);
  LICHTER(m, [[dx + 4, 29], [45.5, 29], [45.5, 18.5]], 9.5, P.anthr); m.light(38, 25, 8, 40, P.warm, 0.6, 'lamp'); if (lv === 1) { LICHTER(m, [[14, 29], [24.5, 29]], 9.5, P.anthr); m.light(18, 25, 8, 30, P.warm, 0.5, 'lamp'); HECKE(m, 13.5, 30, 25, 31.25, 2); } else { KUEBEL(m, 15.5, 22.5, 3); BED(m, 14, 25, 20, 29, 7534, [C.rot, P.gelb, Z.weiss]); HECKE(m, 13.5, 30, 20.5, 31.25, 2); }
  KUEBEL(m, dx - 4.25, 18.5, 0); if (lv === 1) KUEBEL(m, dx + 4.25, 18.5, 3); HECKE(m, dx + 4, 30, 47, 31.25, 2);
  // hinten
  HECKE(m, 15, 0.75, 21.5, 2.25, 2.5); HECKE(m, 31, 0.75, 47, 2.25, 2.5); BIN(m, 31.5, 3.5, C.ital); BIN(m, 34.5, 3.5, P.blechD); HOLZSTAPEL(m, 2, 1.5, 9, 2.5, 3.5);
  m.door = [(lv === 1 ? 29.2 : 24) / 16, 19 / 16]; m.sign = { X: 30, Y: y1, Z: 14, c: 'red' };
});

// =====================================================================================================
// Villa „POOL VILLA“ (3×3): 1 Flachbau mit Glasfront, Pool und Auffahrt → 2 Carport, zweite Liege, Sonnenschirm-Terrasse → 3 Obergeschoss mit Dachterrasse, Garage → 4 großes Obergeschoss, Poolhaus mit Bar, Licht im Becken
// =====================================================================================================
// Flachdach mit breiter farbiger Kante und Kies
function FLACH(m, x0, y0, x1, y1, z, col, ov) { B(m, x0 - ov, y0 - ov, z, x1 + ov, y1 + ov, z + 2, (o, u, v) => { o.c = v < 0.5 ? mulc(Z.weiss, 0.82) : v > 1.5 ? mulc(col, 1.2) : col; }, (o, u, v, X, Y) => { const e = Math.min(u, v, x1 - x0 + 2 * ov - u, y1 - y0 + 2 * ov - v); if (e < 1) { o.c = mulc(col, e < 0.5 ? 1.25 : 0.9); return; } rKies(lin('#cfc6b2'), 7541)(o, u, v, X, Y); }); return z + 2; }
const WOHNEN = ac => (o, u, v, w) => { const k = u % 12; if (v < 2.5 && k > 1 && k < 7) { o.c = mulc(ac, v > 1.25 ? 1.1 : 0.85); o.e = E(ac, 0.45); } else if (k > 8.5 && k < 10 && v < 5.5 && v > 4) { o.c = P.nGelb; o.e = E(P.warm, 1.6); } else if (k > 9 && k < 9.5 && v <= 4) { o.c = Z.messing; } else if (v > 4.5 && v < 7 && k > 2.5 && k < 6) { o.c = v > 5.5 ? P.orange : lin('#5a3f78'); o.e = E(o.c, 0.4); } };
function LIEGE(m, x, y, c) { B(m, x, y + 1.5, 1, x + 2.5, y + 6.5, 1.75, Z.weiss, (o, u, v) => { o.c = Math.floor(v) % 2 ? c : Z.weiss; }); for (const a of [2, 5.5]) B(m, x, y + a, 0, x + 2.5, y + a + 0.5, 1, (o, u, v, w) => { if (u > 0.5 && u < w - 0.5) { o.skip = true; return; } o.c = P.blechD; }, 0); for (let t = 0; t <= 1; t += m.K > 2 ? 0.1 : 0.2) B(m, x, y + 1.5 - t * 1.5, 1.5 + t * 2, x + 2.5, y + 1.75 - t * 1.5, 1.75 + t * 2, c, Math.floor(t * 4) % 2 ? c : Z.weiss); }
reg('villa', 3, 3, [52, 52, 64, 66], (m, v, lv) => {
  const wc = pick(v, [lin('#f2c9bd'), lin('#f0e2c0'), lin('#bfe0d2'), lin('#d9cde8')]), ac = pick(v, [lin('#3a9a98'), lin('#d9705a'), lin('#2f7f8c'), lin('#7d68ad')]), dx = 11.3, x0 = 3, x1 = 32.5, y0 = 5, y1 = 19, fh = 11, px0 = 21.5, px1 = 33, py0 = 24.5, py1 = lv === 1 ? 37 : 41;
  const wand = mPutz(wc, 7542, mulc(wc, 0.72)), platte = gTile(lin('#ecdcc2'), lin('#dfcbab'), 3, 7543), fels = (o, u, vv) => { const r = Math.floor(vv / 1.5), a = u + (r % 2) * 1.25, h = hash(Math.floor(a / 2.5), r, 7544); o.c = mulc(mixc(C.felsD, C.fels, h), vv % 1.5 < 0.5 ? 0.75 : 1.05); };
  const auffahrt = (o, u, vv, X, Y) => { const r = Math.floor(Y / 1.5), a = X + (r % 2) * 1.5; o.c = mulc(mixc(lin('#b98a72'), lin('#a5765f'), hash(Math.floor(a / 3), r, 7545)), Y % 1.5 < 0.5 || a % 3 < 0.5 ? 0.82 : 1); if (X < 36 || X > 45) o.c = Z.stein; };
  GRUND(m, 48, 48, [[14.3, 19, 34.5, 44.5, platte], [dx - 3, 19, dx + 3, 48, gWeg(dx - 3, dx + 3)], [35, 19, 46, 48, auffahrt], [20, 2, 27, 5, gBet(7546, 4)]]);
  // --- Haus
  B(m, x0, y0, 0, x1, y1, fh, wand, 0);
  WIN(m, 'y', y1, 17, 1, 14.5, 9, { fr: Z.weiss, mx: 5, inner: WOHNEN(ac), light: 0.8, lr: 46 }); FENSTER(m, 'y', y1, 4, 3, 3.5, 5.5, { mx: 0, light: 0, sturz: 0 }); DOOR(m, 'y', y1, dx - 2.5, 5, 9, { glass: 1, col: ac, fr: Z.weiss }); B(m, dx - 3, y1, 0, dx + 3, y1 + 2, 0.75, Z.steinD, Z.stein); m.light(dx, y1 + 3, 8, 30, P.warm, 0.7, 'lamp');
  B(m, 14.5, y1 - 4, 0, 16.5, y1 + 1, fh + (lv >= 3 ? 14 : 5), fels, Z.stein);   // Natursteinscheibe (Kamin)
  WIN(m, 'x', x1, 11, 1, 7, 9, { fr: Z.weiss, mx: 3.5, inner: WOHNEN(ac), light: 0.4 }); FENSTER(m, 'l', x0, 8, 3, 7, 5, { mx: 3.5, light: 0.3, sturz: 0 }); for (const a of [5, 11, 28]) FENSTER(m, 'b', y0, a, 3.5, 3.5, 4.5, { mx: 0, light: a === 11 ? 0.3 : 0, sturz: 0 }); WIN(m, 'b', y0, 17.5, 1, 8.5, 9, { fr: Z.weiss, mx: 4, light: 0.4 });
  const ux = lv === 4 ? 25 : 20.5, dz = FLACH(m, x0, y0, x1, y1, fh, ac, 1);
  for (const X of [18, 31.5]) CYL(m, X, y1 + 0.75, 0.4, 0, fh, Z.weiss, 0);
  if (lv >= 3) {   // Obergeschoss links, rechts Dachterrasse mit Glasgeländer
    const uh = dz + 9.5; B(m, x0, y0, dz, ux, y1 - 1, uh, mPutz(wc, 7547, wc), 0); WIN(m, 'y', y1 - 1, x0 + 1.5, dz + 1.5, 9, 6.5, { fr: Z.weiss, mx: 4.5, inner: (o, u, vv) => { if (u % 4 < 0.75) { o.c = Z.weiss; o.e = E(P.warm, 0.5); } }, light: 0.5 }); if (lv === 4) WIN(m, 'y', y1 - 1, 17.5, dz + 1.5, 6, 6.5, { fr: Z.weiss, mx: 3, light: 0.3 });
    WIN(m, 'x', ux, 8, dz + 0.5, 7.5, 8, { fr: Z.weiss, mx: 3.75, light: 0.5 }); FENSTER(m, 'l', x0, 9, dz + 2, 5, 5, { mx: 2.5, sturz: 0 }); for (const a of [6, 14]) FENSTER(m, 'b', y0, a, dz + 2, 5, 5, { mx: 2.5, light: a === 6 ? 0.3 : 0, sturz: 0 }); FLACH(m, x0, y0, ux, y1 - 1, uh, ac, 1);
    TOP(m, ux + 1, y0, x1, y1, dz + 0.1, platte); const gel = (o, u, vv) => { o.c = vv > 2.5 || u % 4 < 0.5 ? P.chrom : mixc(C.glas, Z.weiss, 0.3); o.sp = 0.6; }; B(m, ux + 1, y1, dz, x1 + 0.5, y1 + 0.5, dz + 3, gel, P.chrom); B(m, x1, y0, dz, x1 + 0.5, y1, dz + 3, gel, P.chrom);
    if (lv === 3) { H.PARASOL(m, 27, 10, ac, Z.weiss, 8); } LIEGE(m, 28, 10.5, P.gelb); if (lv === 4) KUEBEL(m, 29, 7.5, 2);
    for (const [a, b] of [[x0 + 3, 9], [x0 + 6, 9]]) B(m, a, b, uh + 2, a + 2.25, b + 4, uh + 3.25, (o, u) => { o.c = mulc(P.blau, u % 1 < 0.5 ? 0.8 : 1.1); o.sp = 0.6; }, (o, u, vv) => { o.c = mulc(P.blau, u % 1 < 0.25 || vv % 1.25 < 0.25 ? 1.5 : 0.9); o.sp = 0.7; });
  }
  // --- rechts: Garten (1), Carport (2), Garage (3/4)
  if (lv === 1) { ZYPRESSE(m, 36.5, 9, 13, 1); ZYPRESSE(m, 41, 9, 13, 2); ZYPRESSE(m, 45, 9, 13, 3); BED(m, 35, 12, 46, 16, 7548, [C.rosa, Z.weiss, C.lila]); }
  else if (lv === 2) { G(m, 34, 6, 46.5, 19, auffahrt); for (const a of [34.5, 45.5]) for (const b of [6.5, 17.5]) B(m, a, b, 0, a + 1, b + 1, 9, Z.weiss, 0); FLACH(m, 34.5, 6.5, 46.5, 18.5, 9, ac, 0.5); B(m, 35.5, 6.5, 0, 45.5, 7, 9, (o, u) => { o.c = mulc(Z.holz, u % 1.5 < 0.5 ? 0.78 : 1); }, 0); BIKE(m, 37, 10, C.rot, 'y'); }
  else { B(m, 34.5, 6, 0, 46.5, 18.5, 10, wand, 0); S7.ROLLTOR(m, 'y', 18.5, 35.75, 9.5, 0, 8, Z.weiss); FLACH(m, 34.5, 6, 46.5, 18.5, 10, ac, 0.5); FENSTER(m, 'x', 46.5, 9, 3, 6, 4.5, { mx: 3, light: 0.2, sturz: 0 }); DOOR(m, 'b', 6, 38, 4, 8, { glass: 1, col: ac }); }
  AUTO(m, 37.75, 24, pick(v, [C.rot, lin('#2f5f9a'), lin('#e8b83c'), Z.weiss]));
  // --- Pool
  B(m, px0 - 1, py0 - 1, 0, px1 + 1, py1 + 1, 0.75, Z.weiss, (o, u, vv, X, Y) => { if (X < px0 || X > px1 || Y < py0 || Y > py1) { o.c = mulc(Z.weiss, Math.floor((X + 90) / 2) % 2 === Math.floor((Y + 90) / 2) % 2 ? 1.02 : 0.93); return; } const rd = Math.min(X - px0, Y - py0); if (Y < py0 + 3 && X > px1 - 4 && X < px1 - 1) { o.c = mixc(C.wasserH, Z.weiss, Y < py0 + 1.5 ? 0.6 : 0.2); } else if (rd < 1) { o.c = Math.floor(X * 1 + Y * 1) % 2 ? ac : mixc(ac, Z.weiss, 0.5); } else { const q = Math.sin(X * 1.1 + Math.sin(Y * 0.9) * 1.4) + Math.sin(Y * 1.3 + Math.sin(X * 0.7) * 1.6); o.c = mixc(C.wasser, C.wasserH, q > 1.25 ? 0.95 : q > 0.9 ? 0.5 : 0.12 + (Y - py0) * 0.01); } o.sp = 0.7; o.sh = 50; o.noH = true; o.e = E(lin('#3fc6ff'), lv === 4 ? 0.55 : 0.1); });
  if (lv === 4) m.light((px0 + px1) / 2, (py0 + py1) / 2, 3, 40, lin('#5fd6ff'), 0.9, 'lamp'); else m.light((px0 + px1) / 2, py0 - 3, 5, 30, P.warm, 0.4, 'lamp');
  CYL(m, px0 + 5, py1 - 4, 1.9, 0.75, 1.5, (o, u, vv, t) => { o.c = Math.floor(t * 1.27) % 2 ? C.rot : Z.weiss; }, (o, a, b) => { o.c = Math.hypot(a, b) < 0.9 ? C.wasser : Math.floor((Math.atan2(b, a) + 6.283) * 1.27) % 2 ? C.rot : Z.weiss; }); if (lv >= 2) m.ell(px1 - 3.5, py0 + 4, 1.6, 1.1, 1.1, 1.1, (o, t) => { o.c = pick(Math.floor((t + 7) * 1), [C.rot, Z.weiss, P.gelb, Z.weiss, P.blau, Z.weiss]); });
  if (lv >= 2) { B(m, px0 + 2, py1 - 2, 1.75, px0 + 4.5, py1 + 2.25, 2.25, P.himmel, Z.weiss); B(m, px0 + 2, py1 + 1, 0.75, px0 + 4.5, py1 + 2, 1.75, P.blechD, 0); }
  // --- Liegen links vom Becken (das Glas des Hauses bleibt frei)
  LIEGE(m, 17, 24.5, ac); LIEGE(m, 17, 34.5, lv >= 2 ? P.gelb : ac); H.PARASOL(m, 17.5, 32.75, ac, Z.weiss, 9); BED(m, 21, lv === 1 ? 40 : 43, 33.5, 44.5, 7552, [C.rosa, Z.weiss, P.gelb]);
  // --- Poolhaus mit Bar (4)
  if (lv === 4) { B(m, 1.5, 28, 0, 7.5, 41, 9, wand, 0); FLACH(m, 1.5, 28, 7.5, 41, 9, ac, 0.5); F(m, 'x', 7.5, 30, 39, 3.5, 8, (o, u, vv) => { o.c = vv < 0.5 ? Z.holz : lin('#5a3b28'); if (vv > 1 && vv < 2.75 && u % 1.5 > 0.5) { o.c = pick(Math.floor(u / 1.5), FLASCH); o.e = E(o.c, 0.8); } else if (vv >= 0.5) o.e = E(P.warm, 0.35); }, 0.3); B(m, 7.5, 29.5, 3, 8.5, 39.5, 3.5, Z.holz, Z.holz); DOOR(m, 'y', 41, 2.75, 3.5, 7.5, { glass: 1, col: ac }); FENSTER(m, 'l', 1.5, 32, 3, 5, 4, { mx: 2.5, sturz: 0 }); m.light(11, 34, 7, 28, C.rosa, 0.6, 'lamp'); }
  else { BED(m, 3, 21, 7, 27, 7549, [C.rosa, Z.weiss, P.gelb]); BUSH(m, 5, 31, 2, 7550, C.rosa); if (lv === 1) ZYPRESSE(m, 5, 37, 9, 4); BUSH(m, 5, 42, 2, 7551, Z.weiss); }
  if (lv === 2 || lv === 3) PALME(m, 4.5, 37, 14); if (lv >= 3) PALME(m, 4.5, 23.5, 12); KUEBEL(m, 16.5, 43.5, 1); KUEBEL(m, 16.5, 21.5, 2);
  // --- Hecke ringsum, Torpfeiler, kleines Schild
  HECKE(m, 0.25, 19.5, 1.25, 47.25, 3); HECKE(m, 1.25, 46, 6.75, 47.25, 3); HECKE(m, 46.5, 19.5, 47.5, 47.25, 3); HECKE(m, 1.5, 1, 19, 2.5, 3); HECKE(m, 28, 1, 47, 2.5, 3); HECKE(m, 46.5, 2.5, 47.5, lv === 1 ? 19.5 : 5.5, 3);
  for (const X of [6.75, 13.75]) { B(m, X, 45.5, 0, X + 2, 47.5, 6, (o, u, vv) => { wand(o, u, vv + 2, 2, 8, 'y'); }, 0); B(m, X - 0.25, 45.25, 6, X + 2.25, 47.75, 6.75, ac, mulc(ac, 1.2)); m.ell(X + 1, 46.5, 7.75, 1, 1, 1, o => { o.c = Z.weiss; o.e = E(P.warm, 1.5); }); } m.light(11.3, 47, 7, 28, P.warm, 0.6, 'lamp');
  B(m, 15.75, 45.75, 0, 34.75, 46.75, 7.5, (o, u, vv) => { wand(o, u, vv + 2, 2, 8, 'y'); }, ac); GROSS(m, 25.25, 45.75, 46.75, 1, ['VILLA'], { bg: ac, fg: Z.weiss, rim: Z.messing, glow: lv >= 3 ? 0.45 : 0.1 });
  BIN(m, 18.5, 3.75, ac);
  m.door = [dx / 16, 22 / 16]; m.sign = { X: 24.75, Y: 46.75, Z: 5, c: 'gold' };
});

// =====================================================================================================
// Tierarzt „PAWS & CLAWS“ (2×2): 1 hellblaue Scheune mit Knickdach, Auslauf mit Hütte und Hund → 2 Dachreiter mit Wetterfahne, zweite Hütte → 3 höhere Tierklinik mit Dachfenstern → 4 zweites Geschoss, Tier-Rettungswagen
// =====================================================================================================
const PFOTE = { n: ['  B  B  ', 'B B  B B', 'B      B', '  BBBB  ', ' BBBBBB ', ' BB  BB '], h: ['....BB....BB....', '...BBBB..BBBB...', '...BBBB..BBBB...', '.BB.BB....BB.BB.', 'BBBB........BBBB', 'BBBB..BBBB..BBBB', '.BB..BBBBBB..BB.', '....BBBBBBBB....', '...BBBBBBBBBB...', '...BBBBBBBBBB...', '...BBBB..BBBB...', '....BB....BB....'] };
// runde Tafel mit Pfote auf allen sichtbaren Seiten
function PFOTENTAFEL(m, f, pl, c, z, bg, fg) { F(m, f, pl, c - 5, c + 5, z - 5, z + 5, (o, u, v) => { const d = Math.hypot(u - 5, v - 5); if (d > 5.05) { o.skip = true; return; } o.c = d > 4.4 && fein(m) ? fg : bg; }, 0.4); BMP(m, f, pl, c - 4, z - 3, PFOTE, { B: fg }, 1.3); }
function HUETTE(m, x, y, col) { const br = (o, u, v) => { o.c = mulc(col, v % 1.5 < 0.5 ? 0.78 : 1); }; B(m, x, y, 0, x + 5, y + 5, 3.5, (o, u, v, w, h, f) => { br(o, u, v); if (f === 'y' && (v < 2 ? Math.abs(u - 2.5) < 1.25 : Math.hypot(u - 2.5, v - 2) < 1.25)) o.c = DARK; }, 0); PROFIL(m, y, y + 5, x, x + 5, 3.5, [[x - 0.75, 3], [x + 2.5, 6.5], [x + 5.75, 3]], (o, u, v) => { o.c = mulc(C.rot, u % 1.5 < 0.5 ? 0.8 : 1); }, br); }
reg('vet', 2, 2, [56, 62, 64, 68], (m, v, lv) => {
  const wc = pick(v, [C.hblau, lin('#b9d9c4'), lin('#e9dcbc'), lin('#c9c6e0')]), gr = C.blech, BL = lin('#24598f'), dx = lv === 1 ? 20 : 23, x0 = 1.75, x1 = 30.25, xm = 16, y0 = 5, y1 = 16, e = [11, 11, 15, 21][lv - 1], si = mSiding(wc, 7561, 2);
  const wand = (o, u, vv, w, h, f) => { if (vv < 1.5) { o.c = mulc(Z.steinD, vv > 1 ? 1.15 : 0.95); return; } si(o, u, vv, w, h, f); if (u < 1 || u > w - 1) o.c = Z.weiss; }, oben = (o, u, vv, w, h, f) => { si(o, u, vv + e, w, h, f); };
  const auslauf = dx - 4;
  GRUND(m, 32, 32, [[dx - 3, 16, dx + 3, 32, gWeg(dx - 3, dx + 3)], [1, 16, auslauf, 18, gBet(7562, 4)], [17, 2, 24, 5, gBet(7563, 4)], [7.5, 24, auslauf - 1, 29, (o, u, vv, X, Y) => { const q = Math.hypot((X - 11.5) / 3.5, (Y - 26.5) / 2); if (q < 1) o.c = mulc(lin('#b08a58'), 0.94 + hash(Math.floor(X), Math.floor(Y), 7564) * 0.1); else gLawn(7360)(o, u, vv, X, Y); }]]);
  B(m, x0, y0, 0, x1, y1, e, wand, 0);
  const hz = PROFIL(m, y0, y1, x0, x1, e, [[x0 - 0.75, e - 1], [x0 + 3, e + 9.5], [xm, e + 15], [x1 - 3, e + 9.5], [x1 + 0.75, e - 1]], FALZ(gr), oben, { ov: 1 });
  // Fenster mit Tieren, Tür
  const TIERE = (o, u, vv) => { const k = u % 5; if (vv < 1) { o.c = Z.holz; return; } if (vv < 3.5 && k > 1 && k < 3 || vv < 4.5 && vv >= 3.5 && (k > 1 && k < 1.5 || k > 2.5 && k < 3)) { o.c = Math.floor(u / 5) % 2 ? P.orange : P.anthr; o.e = E(o.c, 0.35); } };
  for (const [a, w] of lv === 1 ? [[4, 5], [10.5, 5]] : [[3.5, 6.5], [12, 6.5]]) FENSTER(m, 'y', y1, a, 3, w, 6, { mx: 0, inner: TIERE, light: 0.45, sturz: 0 }); if (lv === 1) FENSTER(m, 'y', y1, 24.5, 3, 4, 6, { mx: 2, light: 0, sturz: 0 });
  DOOR(m, 'y', y1, dx - 2.5, 5, 8, { glass: 1, col: BL, fr: Z.weiss }); F(m, 'y', y1, dx - 1.25, dx + 1.25, 0.75, 2.5, (o, u, vv) => { o.c = vv > 1.4 || u < 0.4 || u > 2.1 ? Z.weiss : mulc(BL, 0.5); }, 0.5); B(m, dx - 3, y1, 0, dx + 3, y1 + 1.5, 0.75, Z.steinD, Z.stein); m.light(dx, y1 + 3, 8, 34, P.warm, 0.7, 'lamp');
  GROSS(m, xm, y0, y1, 11, ['PAWS'], { bg: Z.weiss, fg: BL, rim: gr, glow: lv >= 3 ? 0.3 : 0 });
  // Giebel: Heuboden-Luke oder Fenster
  const gz = Math.max(21.5, e + 6); if (lv >= 3) for (const f of 'yb') { const pl = f === 'y' ? y1 : y0; for (const a of lv === 4 ? [7.5, 14, 20.5] : [13.75]) FENSTER(m, f, pl, a, lv === 4 ? 22.5 : 22, lv === 4 ? 4 : 4.5, 5, { mx: 2, light: 0.25, lr: 20, sturz: 0 }); }
  else for (const f of 'yb') F(m, f, f === 'y' ? y1 : y0, 14.5, 17.5, 21, 24, (o, u, vv) => { const d = Math.hypot(u - 1.5, vv - 1.5); if (d > 1.55) { o.skip = true; return; } o.c = d > 1 ? Z.weiss : GLO; if (d <= 1) o.e = E(P.warm, 0.8); }, 0.3);
  // Seiten mit Pfotentafel, Rückwand
  for (const f of 'xl') { const pl = f === 'x' ? x1 : x0; FENSTER(m, f, pl, 8, 2.5, 5, lv >= 3 ? 4.5 : 5.5, { mx: 2.5, light: 0.3, sturz: 0 }); if (lv === 4) PFOTENTAFEL(m, f, pl + (f === 'x' ? 0.5 : -0.5), 10.5, 14, Z.weiss, BL); }
  for (const a of [4.5, 11]) FENSTER(m, 'b', y0, a, 2.5, 4.5, 5, { mx: 2, light: a < 5 ? 0.3 : 0, sturz: 0 }); DOOR(m, 'b', y0, 18.5, 4, 8, { glass: 1, col: BL }); 
  if (lv >= 2) { const z = e + 14.5; B(m, xm - 2.5, 8, z - 1.5, xm + 2.5, 13, z + 4, (o, u, vv, w) => { o.c = u < 0.5 || u > w - 0.5 || vv < 2 ? Z.weiss : mulc(wc, vv % 1 < 0.5 ? 0.62 : 0.95); }, 0); S7.ZELTDACH(m, xm - 3, 7.5, xm + 3, 13.5, z + 4, 4, (o, d) => { o.c = mulc(gr, d % 1.5 < 0.5 ? 0.82 : 1.08); }); }
  // Auslauf mit Zaun, Hütte, Hund, Napf, Ball
  ZAUN(m, 0.75, 18.5, 0.75, 31, 3); ZAUN(m, 0.75, 18.5, auslauf, 18.5, 3); ZAUN(m, auslauf, 18.5, auslauf, 31, 3); HUETTE(m, 2, 20, Z.holz); if (lv >= 2) HUETTE(m, 9, 20, wc);
  const hx = lv === 1 ? 8.5 : 10; HUND(m, hx, 27, lin('#b9763c'), Z.weiss); if (lv >= 3) HUND(m, 3.5, 27.75, Z.weiss, P.anthr); else { CYL(m, 4, 28, 1.1, 0, 1, C.rot, P.himmel); m.ell(6.5, 29, 0.9, 0.8, 0.8, 0.8, o => { o.c = P.gelb; }); } ZAUN(m, 0.75, 31, auslauf, 31, 3);
  // rechts: Bank mit Katze und Pfoten-Mast, ab 4 Rettungswagen
  if (lv === 4) { LIEFERWAGEN(m, 26.25, 18.25, Z.weiss, BL); for (const f of 'xl') BMP(m, f, f === 'x' ? 31.75 : 26.25, 19, 3.25, ['WWWWWW', 'WRWWRW', 'WWRRWW', 'WRRRRW', 'WWWWWW'], { W: Z.weiss, R: C.rot }, 1.6); B(m, 28, 27.25, 7.5, 30, 28.25, 8.5, o => { o.c = P.nBlau; o.e = E(P.nBlau, 1.5); }, o => { o.c = P.nBlau; o.e = E(P.nBlau, 1.5); }); }
  else { const q = dx + 4; HECKE(m, q, 29.75, 31.25, 31.25, 2.5); HECKE(m, 29.75, 17.5, 31.25, 29.75, 2.5); if (lv === 1) { BENCH(m, 26.5, 19, 'y', Z.holz, 'x'); KATZE(m, 27, 22, 2.4, P.orange); BED(m, 24, 27, 29.5, 29.5, 7565, [C.rosa, Z.weiss, P.gelb]); } else { KUEBEL(m, 28.25, 18.75, 1); KATZE(m, 28, 22.5, 0, P.orange); BUSH(m, 28.5, 27.25, 1.5, 7566, C.rosa); } }
  if (lv < 4) { const mx = 27.75, my = 30; HECKE(m, dx + 4, 29.75, 31.25, 31.25, 2.5); TUBE(m, [mx, my + 0.25, 0], [mx, my + 0.25, 4], 0.5, Z.weiss); for (const f of 'yb') PFOTENTAFEL(m, f, f === 'y' ? my + 1.75 : my - 0.25, mx, 7.5, Z.weiss, BL); for (const f of 'xl') F(m, f, mx, my - 0.25, my + 1.75, 2.5, 12.5, Z.weiss); }
  LATERNE(m, dx - 3.25, 29.5, 8);
  HECKE(m, 1, 0.75, 16, 2.25, 2.5); HECKE(m, 25, 0.75, 31, 2.25, 2.5); BIN(m, 25.5, 3.5, gr); PAKETSTAPEL(m, 6, 2.5, 0.3, 2);
  m.door = [(lv === 1 ? 20.1 : 23.1) / 16, 19 / 16]; m.sign = { X: xm, Y: y1, Z: 15, c: 'blue' };
});

// =====================================================================================================
// Blumenladen „PETAL & POT“ (2×2): 1 Spitzgiebelhaus mit kleinem Glashaus, Blumentreppe, Karren → 2 Markisen, mehr Eimer, Rankgitter → 3 hohes Glashaus, Rosenbogen → 4 zweites Geschoss mit Blumenkästen
// =====================================================================================================
const TOPF = ['R Y', 'GGG', 'TTT', 'TTT'];
function KARREN(m, x, y, col, cols) { RAD(m, x - 0.5, y + 2, 1.75, Z.holzD, 1); RAD(m, x + 6, y + 2, 1.75, Z.holzD, 1); B(m, x, y, 2.5, x + 6, y + 4.5, 4.5, (o, u, v, w) => { o.c = mulc(col, v > 1.5 ? 1.2 : u % 1.5 < 0.5 ? 0.82 : 1); }, P.laub); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) BLUETE(m, x + 1.6 + i * 2.8, y + 1.2 + j * 2.1, 5.25, 1.5, pick(i + j * 3, cols), 60 + i + j * 3); for (const q of [0.5, 5.5]) { TUBE(m, [x + q, y + 4.5, 3], [x + q, y + 7.5, 4], 0.3, Z.holz); } TUBE(m, [x + 0.5, y + 7.5, 4], [x + 5.5, y + 7.5, 4], 0.3, Z.holz); for (const q of [0.25, 5.25]) B(m, x + q, y + 4, 0, x + q + 0.5, y + 4.5, 2.5, Z.holzD, 0); }
// Rankgitter mit Kletterrosen auf einer Wand
function RANKE(m, f, pl, a, b, z0, z1, col, sd) { F(m, f, pl, a, b, z0, z1, (o, u, v, w, h) => { const q = Math.round(u) % 5, n = hash(Math.floor(u / 1.5), Math.floor(v / 1.5), sd), dicht = 0.85 - (v / h) * 0.5; if (n < dicht) { const k = hash(Math.floor(u), Math.floor(v), sd + 1); o.c = k > 0.78 ? col : k > 0.4 ? P.laub2 : P.laub; return; } if ((u + v) % 2.5 < 0.5 || (u - v + 50) % 2.5 < 0.5) { o.c = Z.weiss; return; } o.skip = true; }, 0.4); }
function GLASHAUS(m, x0, y0, x1, y1, h, rise, lv) { const pfl = (o, u, v) => { if (v < 1.5) { o.c = mulc(Z.ziegel, v > 1 ? 1.15 : 0.9); return; } const s = u % 3 < 0.5 || Math.abs(v - h) < 0.3 || v < 2; o.c = s ? Z.weiss : C.glas; o.sp = s ? 0.1 : 0.7; o.sh = 40; if (!s) { const i = Math.floor(u / 1.5), k = hash(i, 1, 7581) * (h - 4) + 2.5; if (v < k + 1) o.c = v > k ? pick(i * 3 + lv, [C.rot, P.gelb, C.rosa, Z.weiss, C.lila]) : mulc(hash(i, 2, 7582) > 0.5 ? P.laub2 : P.laub, 1.1); o.e = E(o.c, 0.35); } };
  B(m, x0, y0, 0, x1, y1, h, pfl, 0); GABLE(m, x0, y0, x1, y1, h, rise, 0.25, (o, u, v) => { const s = v % 3 < 0.5 || u % 3 < 0.5; o.c = s ? Z.weiss : (Math.floor(v / 3) + Math.floor(u / 3)) % 3 ? C.glas : mixc(C.glas, HIGL, 0.6); o.sp = 0.7; o.sh = 40; if (!s) o.e = E(P.warm, 0.25); }, (o, u) => { o.c = u % 3 < 0.5 ? Z.weiss : C.glas; o.sp = 0.5; o.e = E(P.warm, 0.25); }, Z.weiss); m.light((x0 + x1) / 2, y1 + 3, 5, 32, P.warm, 0.6, 'win'); }
reg('florist', 2, 2, [54, 54, 54, 68], (m, v, lv) => {
  const wc = pick(v, [lin('#edb9b4'), lin('#bfe0c8'), lin('#f0e2c0'), lin('#bcd8e6')]), ac = pick(v, [lin('#4f8f62'), lin('#c96a84'), lin('#4f8f62'), lin('#d9705a')]), FL = [C.rosa, P.gelb, C.lila, Z.weiss, C.rot, P.orange], dx = [21, 22, 25, 25][lv - 1], x0 = 13, x1 = 30, xm = 21.5, y0 = 5, y1 = 16, e = lv === 4 ? 28.5 : 16, wand = mPutz(wc, 7571, Z.steinD), set = pick(v, [[lin('#726c92'), lin('#645e82'), lin('#837da4')], [lin('#8a5a48'), lin('#7a4c3c'), lin('#9a6a56')], [lin('#726c92'), lin('#645e82'), lin('#837da4')], [lin('#5a6a7c'), lin('#4c5b6c'), lin('#6a7b8e')]]);
  GRUND(m, 32, 32, [[1, 16, 30, 24.5, gBet(7572, 4)], [dx - 3, 16, dx + 3, 32, gWeg(dx - 3, dx + 3)], [1, 24.5, dx - 3, 29.5, gKies(7573)], [18, 2, 25, 5, gBet(7574, 4)]]);
  GLASHAUS(m, 1.5, 6.5, x0, y1, lv >= 3 ? 11 : 7.5, lv >= 3 ? 6 : 4, lv);
  B(m, x0, y0, 0, x1, y1, e, (o, u, vv, w, h, f) => { wand(o, u, vv, w, h, f); if (vv > 1.5 && (u < 1 || u > w - 1)) o.c = Z.weiss; }, 0);
  PROFIL(m, y0, y1, x0, x1, e, [[x0 - 1, e - 1], [xm, e + 11], [x1 + 1, e - 1]], ZIEGELM(7575, set), mPutz(wc, 7571, wc), { ov: 0.5 }); KAMIN(m, 25, 6, e, e + 11);
  // Tür, Schaufenster, Markisen
  const STRAUSS = (o, u, vv) => { const k = u % 2.5, i = Math.floor(u / 2.5); if (vv < 1) { o.c = Z.holz; return; } if (vv < 2.5) { if (k > 0.5 && k < 2) { o.c = P.blech; o.e = E(o.c, 0.3); } return; } if (Math.hypot(k - 1.25, vv - 3.25) < 1.15) { o.c = pick(i + lv, FL); o.e = E(o.c, 0.5); } }, FE = lv === 1 ? [[14.5, 3.5], [24.5, 4]] : lv === 2 ? [[14.5, 4.5], [25.25, 3.75]] : [[14.5, 7.5]];
  for (const [a, w] of FE) { FENSTER(m, 'y', y1, a, 2.5, w, 5.5, { inner: STRAUSS, light: 0.5, lr: 30, sturz: 0 }); if (lv >= 2) AWN(m, 'y', y1, a - 0.5, a + w + 0.5, 9.5, 2.5, 1.5, lv >= 2 ? C.rosa : ac, Z.weiss, 1.5); }
  DOOR(m, 'y', y1, dx - 2.5, 5, 9, { glass: 2, col: ac, fr: Z.weiss }); B(m, dx - 3, y1, 0, dx + 3, y1 + 1.5, 0.75, Z.steinD, Z.stein); m.light(dx, y1 + 3, 8, 34, P.warm, 0.7, 'lamp');
  const pz = lv >= 3 ? 11.5 : 10; GROSS(m, 15, y0, y1, pz, ['PETALS'], { bg: lv >= 3 ? ac : Z.weiss, fg: lv >= 3 ? Z.weiss : C.gruenD, rim: lv >= 3 ? Z.messing : ac, glow: lv >= 3 ? 0.35 : 0, f: 'y' }); TAFEL(m, xm, y0, y1, 10, ['PETAL', '& POT'], { bg: Z.weiss, fg: [C.rot, C.gruenD], rim: ac, f: 'b' }); for (const X of [3, 12]) for (const Y of [y1]) B(m, X, Y, 6, X + 0.5, Y + 0.5, pz, Z.weiss, 0); for (const f of 'yb') BMP(m, f, f === 'y' ? y1 : y0, 20, e + 3.5, TOPF, { R: C.rot, Y: P.gelb, G: P.laub, T: C.ton }, 1.3);
  if (lv === 4) { for (const f of 'yb') for (const a of [15, 24]) { const pl = f === 'y' ? y1 : y0; FENSTER(m, f, pl, a, 23, 4, 5, { mx: 2, light: 0.3, lr: 22, sturz: 0 }); if (f === 'y') { B(m, a - 0.5, y1, 21, a + 4.5, y1 + 1.5, 22.25, Z.holz, P.laub); for (const q of [0.25, 2, 3.75]) BLUETE(m, a + q, y1 + 1, 22.75, 1, pick(q | 0, FL), a + q); } } FENSTER(m, 'x', x1, 8.5, 20.5, 4, 5, { mx: 2, sturz: 0 }); FENSTER(m, 'l', x0, 8.5, 20.5, 4, 4.5, { mx: 2, light: 0.2, sturz: 0 }); }
  // Seite: Rankgitter mit Rosen; Rückwand
  FENSTER(m, 'x', x1, 6.25, 2.5, 3.5, 5.5, { mx: 0, light: 0.3, sturz: 0 }); RANKE(m, 'x', x1 + 0.25, 10.5, 15.25, 0.5, lv === 1 ? 10 : 13, C.rosa, 7576); BED(m, 30.25, 10, 31.5, 16, 7577, [C.rosa, Z.weiss]); DOOR(m, 'b', y0, 19.5, 4, 8.5, { glass: 1, col: ac }); FENSTER(m, 'b', y0, 25, 3, 3.5, 5, { mx: 0, light: 0.3, sturz: 0 }); FENSTER(m, 'b', y0, 14.5, 3, 3.5, 5, { mx: 0, sturz: 0 });
  // Blumentreppe vor dem Glashaus, Karren, Eimer
  BLUMENTREPPE(m, 2, 16.75, 9, FL, 2); const kx = 3; KARREN(m, kx + 0.5, 23.75, ac, FL); EIMER(m, 14.75, 18.5, 0, C.rosa, 90); if (lv >= 2) EIMER(m, 17.5, 19.5, 0, P.gelb, 91); if (lv === 1) EIMER(m, 27.5, 18.5, 0, C.lila, 92);
  // Beete, Hecke, Rosenbogen
  BED(m, 13, 25, dx - 4.5, 29, 7578, [C.rosa, Z.weiss, C.lila]); HECKE(m, 0.25, 17, 1.25, 31.25, 2); HECKE(m, 1.25, 30.25, dx - 4, 31.25, 2); HECKE(m, 30.5, 18, 31.5, 31.25, 2);
  if (lv <= 2) { const q = dx + 4; HECKE(m, q, 30.25, 30.5, 31.25, 2); BED(m, q + 0.5, 21.5, 30, 24.5, 7579, [P.gelb, C.rot, Z.weiss]); BUSH(m, 28, 27.5, 1.75, 7580, C.rosa); } else { KUEBEL(m, 29.25, 20, 3); BUSH(m, 29.25, 25, 1.4, 7580, C.rosa); }
  if (lv >= 3) { const a = dx - 3.5, b = dx + 3.5, y = 29.5; for (const X of [a, b]) for (const q of [0, 1.5]) TUBE(m, [X, y + q, 0], [X, y + q, 9], 0.3, Z.weiss); for (let i = 0; i <= 14; i++) { const t = i / 14 * Math.PI, X = dx - Math.cos(t) * 3.5, zz = 9 + Math.sin(t) * 3; BLUETE(m, X, y + 0.75, zz, 1.1, i % 3 === 0 ? C.rosa : P.laub2, 100 + i); } for (const X of [a, b]) for (let z = 1; z < 9; z += 2) BLUETE(m, X, y + 0.75, z, 0.9, z % 4 === 1 ? P.laub : C.rosa, 120 + z + X); }
  LATERNE(m, lv >= 3 ? 13 : dx - 4.25, 29, 8);
  HECKE(m, 1, 0.75, 17, 2.25, 2.5); HECKE(m, 26, 0.75, 31, 2.25, 2.5); BIN(m, 26.5, 3.5, ac); for (let k = 0; k < 3; k++) CYL(m, 4 + k * 2.5, 4.5, 1, 0, 1.75, C.ton, P.erde);
  m.door = [[21.1, 22.1, 25.1, 25.1][lv - 1] / 16, 19 / 16]; m.sign = { X: xm, Y: y1, Z: 13, c: 'pink' };
});
Object.assign(S7, { MINI, TAFEL, GROSS, PROFIL, FALZ, ZIEGELM, BLUETE, EIMER, RAD, PALME, KATZE, LICHTER });   /* für Paket 2 (art-fein73c.js) */
})();
