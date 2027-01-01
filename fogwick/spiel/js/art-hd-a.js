// Fogwick – HD-Phase 2, Gruppe A (Handarbeit): Tankstelle (gas), Kino (cine), Minigolf (minigolf), Diner (diner), Bowlingbahn (bowl),
// Imbiss (snack), Kiosk (kiosk), Café (cafe) – je 4 Ausbaustufen, neu gezeichnet. Ersetzt die Modelle aus world-art.js / art-neu.js über WART.K2.def.
// Anders als die alten Modelle zeichnen diese hier ALLE vier Seiten selbst (keine nachträglich erzeugten Rückwände): Jede Drehung ist von Hand gestaltet,
// Schilder stehen auf Vorder- und Rückseite lesbar. Dieselbe Geometrie gilt für den normalen Maßstab (1) und für HD (2); Schrift, Logos und feine
// Kanten werden je Maßstab punktgenau gesetzt (normal 3×5-Schrift, HD 6×10-Schrift aus HD-Phase 1).
// Schilder (englisch, eigene Namen): VALLEY FUEL · STARLIGHT · PUTT HOLLOW · DOT'S DINER / EAT / 24 · STRIKE VALLEY · SIZZLE SHACK · CORNER NOOK · MISTY MUG
(() => {
'use strict';
const K = window.WART && WART.K2; if (!K) { console.warn('art-hd-a: WART.K2 fehlt'); return; }
const { def, P, C, E, lin, mulc, mixc, hash, fbm, pick } = K, HD = K.hd, W1 = [1, 1, 1];
const GLO = lin('#6f9ab2'), GLU = lin('#2f4a60'), HIGL = lin('#cfe4ee'), NAVY = lin('#1a1830'), TYRE = lin('#22242a'), TERRA = lin('#b5623c'), DARK = lin('#101014');
const px = m => m.K > 1 ? 0.5 : 1, fnOf = c => typeof c === 'function' ? c : (o => { o.c = c; });
// ---------- Flächen: alle vier Seiten. f: 'y' (+Y, vorne) · 'x' (+X, rechts) · 'b' (−Y, hinten) · 'l' (−X, links). u läuft immer von links nach rechts, wie man die Fläche sieht ----------
const VIS = ['yx', 'xb', 'bl', 'yl'], vis = (m, f) => VIS[m.rot | 0].includes(f);
const PL = (f, pl, off) => f === 'y' || f === 'x' ? pl + off : pl - off;
const FXY = (f, pl, a, off) => f === 'y' ? [a, pl + (off || 0)] : f === 'b' ? [a, pl - (off || 0)] : f === 'x' ? [pl + (off || 0), a] : [pl - (off || 0), a];
const NRM = { y: [0, 1], b: [0, -1], x: [1, 0], l: [-1, 0] };
function F(m, f, pl, a0, a1, z0, z1, fn, bias) {
  if (!vis(m, f)) return; fn = fnOf(fn); if (m.K > 2) return m.wand(f, pl, a0, a1, z0, z1, (o, u, v) => fn(o, u, v, a1 - a0, z1 - z0), bias);   // FEIN
  const hd = m.K > 1, w = a1 - a0, h = z1 - z0, fw = f === 'y' || f === 'l', n = NRM[f], ya = f === 'y' || f === 'b'; if (hd) m.ex = (m.ex || 0) + 1;
  for (let a = a0; a <= a1 + 1e-6; a += m.h5) for (let Z = z0; Z <= z1 + 1e-6; Z += m.h5) { const o = m.reset(); if (bias) o.bias = bias; fn(o, fw ? a - a0 : a1 - a, Z - z0, w, h); if (o.skip) continue; if (ya) m.put(a, pl, Z, n[0], n[1], 0); else m.put(pl, a, Z, n[0], n[1], 0); }
  if (hd) m.ex--;
}
function TOP(m, x0, y0, x1, y1, z, fn, noH) { fn = fnOf(fn); m.top(x0, y0, x1, y1, z, noH ? (o, u, v, X, Y) => { fn(o, u, v, X, Y); o.noH = true; } : fn); }
const G = (m, x0, y0, x1, y1, fn) => TOP(m, x0, y0, x1, y1, 0.3, fn, 1);
// Kasten: side(o, u, v, w, h, f) für alle vier Wände, top(o, u, v, X, Y); top === 0: ohne Deckel
function B(m, x0, y0, z0, x1, y1, z1, side, top) { const s = fnOf(side);
  for (const f of 'yxbl') { const X = f === 'y' || f === 'b'; F(m, f, f === 'y' ? y1 : f === 'b' ? y0 : f === 'x' ? x1 : x0, X ? x0 : y0, X ? x1 : y1, z0, z1, (o, u, v, w, h) => s(o, u, v, w, h, f)); }
  if (top !== 0) TOP(m, x0, y0, x1, y1, z1, top === undefined ? (o => { s(o, 0, z1 - z0, 1, z1 - z0, 't'); }) : top); }
// Zylinder rundum (mat(o, bogen, v, winkel)), cap(o, dx, dy)
function CYL(m, cx, cy, r, z0, z1, mat, cap) { mat = fnOf(mat); const fe = m.K > 2, nt = Math.ceil(2 * Math.PI * r / (fe ? 0.2 : 0.4)) + 4; if (fe) m.hsOn();
  for (let b = 0; b < nt; b++) { const t = b / nt * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); if (fe && m.weg(c, s, 0)) continue; for (let Z = z0; Z <= z1 + 1e-6; Z += m.h5) { const o = m.reset(); mat(o, t * r, Z - z0, t); if (o.skip) continue; m.put(cx + c * r, cy + s * r, Z, c, s, 0); } }
  if (fe) { if (cap !== 0) m.kreis(cx, cy, r, z1, fnOf(cap || mat)); m.hsOff(); return; }
  if (cap !== 0) { cap = fnOf(cap || mat); for (let Y = -r; Y <= r; Y += m.h5) for (let X = -r; X <= r; X += m.h5) if (X * X + Y * Y <= r * r + 0.1) { const o = m.reset(); cap(o, X, Y, 0); if (o.skip) continue; m.put(cx + X, cy + Y, z1, 0, 0, 1); } } }
// ---------- punktgenaue Schrift und Bilder ----------
const F3 = {}; { const S = `A .#. #.# ### #.# #.#|B ##. #.# ##. #.# ##.|C .## #.. #.. #.. .##|D ##. #.# #.# #.# ##.|E ### #.. ##. #.. ###|F ### #.. ##. #.. #..|G .## #.. #.# #.# .##|H #.# #.# ### #.# #.#|I # # # # #|J ..# ..# ..# #.# .#.|K #.# #.# ##. #.# #.#|L #.. #.. #.. #.. ###|M #.# ### ### #.# #.#|N ##. #.# #.# #.# #.#|O ### #.# #.# #.# ###|P ##. #.# ##. #.. #..|Q ### #.# #.# ### ..#|R ##. #.# ##. #.# #.#|S .## #.. .#. ..# ##.|T ### .#. .#. .#. .#.|U #.# #.# #.# #.# ###|V #.# #.# #.# #.# .#.|W #.# #.# ### ### #.#|X #.# #.# .#. #.# #.#|Y #.# #.# .#. .#. .#.|Z ### ..# .#. #.. ###|0 ### #.# #.# #.# ###|1 .#. ##. .#. .#. ###|2 ##. ..# .#. #.. ###|3 ##. ..# .#. ..# ##.|4 #.# #.# ### ..# ..#|5 ### #.. ##. ..# ##.|6 .## #.. ### #.# ###|7 ### ..# .#. .#. .#.|8 ### #.# ### #.# ###|9 ### #.# ### ..# ##.|' # # . . .|. . . . . #|! # # # . #|: . # . # .|- ... ... ### ... ...|+ ... .#. ### .#. ...|* ... #.# .#. #.# ...|& .#.. #.#. .#.# #.#. .#.#|SP .. .. .. .. ..`;
  for (const q of S.split('|')) { const p = q.split(' '); F3[p[0] === 'SP' ? ' ' : p[0]] = p.slice(1).map(r => r.replace(/\./g, ' ')); } }
const GC = {};
function glyph(ch, res) { const k = ch + res; if (GC[k]) return GC[k]; const g3 = F3[ch] || F3[' ']; let g = g3; if (res > 1) { g = HD.FONT6[ch]; let off = 0; if (!g || !F3[ch] || g[0].length !== g3[0].length * 2) g = HD.epx(g3); else if (HD.FONT6W && HD.FONT6W[ch]) { g = HD.FONT6W[ch]; off = 1; }   /* SCHILD: M/W mit Mittelspitze, 1 Punkt in die Lücken */ if (res >= 4) { g = HD.epx(g); off *= 2; } if (res >= 8) { g = HD.epx(g); off *= 2; }   /* FEIN */ if (off) { g = g.slice(); g.off = off; } } return GC[k] = g; }
const G3 = {}, glyph3 = ch => G3[ch] || (G3[ch] = HD.epx(F3[ch] || F3[' ']));
const tw = (s, size) => { let w = 0; for (const ch of s) w += (F3[ch] || F3[' '])[0].length + 1; return (w - 1) * (size || 1); };
function rotS(m, X, Y) { X += m.tx; Y += m.ty; const r = m.rot | 0; return r === 1 ? m.FB - Y + X : r === 2 ? m.FA - X + m.FB - Y : r === 3 ? Y + m.FA - X : X + Y; }
// ein Bildpunkt auf einer Wandfläche, an der Iso-Treppe ausgerichtet (A = Weltkoordinate entlang der Fläche)
function dot(m, f, pl, A, Z, set) { const ya = f === 'y' || f === 'b', X = ya ? A : pl, Y = ya ? pl : A, g = m.K > 2 ? 0.25 : m.K > 1 ? 0.5 : 1, s = rotS(m, X, Y) / 2, fr = s - Math.floor(s / g + 1e-6) * g, n = NRM[f], o = m.reset(); o.fine = true; o.noH = true; set(o); if (o.skip) return; if (m.K > 2) { m.hsOn(); m.ex = (m.ex || 0) + 1; m.put(X, Y, Z + fr - 0.25, n[0], n[1], 0); m.ex--; m.hsOff(); return; } m.put(X, Y, Z + fr, n[0], n[1], 0); }
const snapPl = (f, pl) => f === 'y' || f === 'x' ? Math.ceil(pl * 2 - 1e-6) / 2 : Math.floor(pl * 2 + 1e-6) / 2, snapZ = (m, z) => m.K > 1 ? Math.round(z * 2) / 2 : Math.round(z), snapA = a => Math.round(a * 2) / 2, tBias = m => m.K > 1 ? 1.5 : 2.2;
// Schrift: size 1 = 3×5 Einheiten je Buchstabe (HD 6×10 Punkte), size 2 = doppelt. a = kleinste Weltkoordinate des Schriftzugs. op: glow, bias, hot
function T(m, f, pl, a, z, str, col, op) { op = op || {}; if (!vis(m, f)) return; const size = op.size || 1, hd = m.K > 1, fe = m.K > 2, res = size * (fe ? 4 : hd ? 2 : 1), cell = fe ? 0.25 : hd ? 0.5 : 1, cE = hd ? 0.5 : 1, Wd = tw(str, size), fw = f === 'y' || f === 'l', glow = op.glow, hot = glow ? mixc(col, W1, op.hot === undefined ? 0.4 : op.hot) : col; pl = snapPl(f, pl); z = snapZ(m, z); a = snapA(a);
  let c0 = 0; for (const ch of str) { const g = glyph(ch, res), off = g.off || 0, gw = g[0].length - 2 * off, H = g.length; for (let r = 0; r < H; r++) for (let c = -off; c < gw + off; c++) { if (g[H - 1 - r][c + off] !== '#') continue; const u = (c0 + c) * cell; dot(m, f, pl, fw ? a + u : a + Wd - cE - u, z + r * cell, o => { o.c = hot; if (glow) o.e = E(col, glow); o.bias = Math.max(op.bias || 0, tBias(m)); o.sp = 0.1; o.txt = 1; }); } c0 += gw + res; } }
// winzige Schrift (nur HD lesbar: 3×5 Punkte je Zeichen); normal: kleine Leuchtstriche wie eine Anzeige
function Tt(m, f, pl, a, z, str, col, glow, bias) { if (!vis(m, f)) return; const hd = m.K > 1, fw = f === 'y' || f === 'l', Wd = tw(str, 1) * 0.5, set = o => { o.c = glow ? mixc(col, W1, 0.3) : col; if (glow) o.e = E(col, glow); o.bias = Math.max(bias || 0, tBias(m)); o.txt = 1; }; pl = snapPl(f, pl); z = snapZ(m, z); a = snapA(a);
  let c0 = 0; for (const ch of str) { const g = F3[ch] || F3[' '], gw = g[0].length;
    if (m.K > 2) { const g2 = glyph3(ch); for (let r = 0; r < 10; r++) for (let c = 0; c < gw * 2; c++) if (g2[9 - r][c] === '#') { const u = c0 * 0.5 + c * 0.25; dot(m, f, pl, fw ? a + u : a + Wd - 0.5 - u, z + r * 0.25, set); } }   // FEIN
    else if (hd) { for (let r = 0; r < 5; r++) for (let c = 0; c < gw; c++) if (g[4 - r][c] === '#') { const u = (c0 + c) * 0.5; dot(m, f, pl, fw ? a + u : a + Wd - 0.5 - u, z + r * 0.5, set); } }
    else if (ch !== ' ' && ch !== '.' && ch !== "'") { const u = Math.floor(c0 * 0.5 + 0.25), w1 = Math.ceil(Wd) - 1; for (const r of [0, 1]) dot(m, f, pl, fw ? a + u : a + w1 - u, z + r, set); }
    c0 += gw + 1; } }
// Bild: rows = Zeilen (normal; HD wird geglättet verdoppelt) oder { n: [...], h: [...] } mit eigener HD-Zeichnung. pal: Zeichen -> Farbe | { c, e, sp }
const EC = new Map();
function BMP(m, f, pl, a, z, rows, pal, bias) { if (!vis(m, f)) return; const hd = m.K > 1; let R; if (Array.isArray(rows)) { R = rows; if (hd) { R = EC.get(rows); if (!R) EC.set(rows, R = HD.epx(rows)); } } else R = hd ? rows.h : rows.n;
  const fe = m.K > 2; if (fe) { let q = EC.get(R); if (!q) EC.set(R, q = HD.epx(R)); R = q; }   // FEIN
  const cell = fe ? 0.25 : hd ? 0.5 : 1, cE = hd ? 0.5 : 1, H = R.length, Wn = Math.max(...R.map(r => r.length)), fw = f === 'y' || f === 'l'; pl = snapPl(f, pl); z = snapZ(m, z); a = snapA(a);
  for (let r = 0; r < H; r++) for (let c = 0; c < R[H - 1 - r].length; c++) { const p = pal[R[H - 1 - r][c]]; if (!p) continue; const u = c * cell; dot(m, f, pl, fw ? a + u : a + Wn * cell - cE - u, z + r * cell, o => { if (p.c) { o.c = p.c; if (p.e) o.e = p.e; o.sp = p.sp || 0.1; } else o.c = p; o.bias = Math.max(bias || 0, m.K > 1 ? 1.2 : 2.2); }); } }
// ---------- Bauteile ----------
const LIGHT = (m, f, pl, a, z, off, r, col, k, kind) => { const q = FXY(f, pl, a, off); m.light(q[0], q[1], z, r, col, k, kind || 'lamp'); };
// Fenster. op: fr, lit, glow, mx (Sprosse alle mx Einheiten), my (Kämpfer auf Höhe my), inner(o, u, v, w, h), glass, sill (Farbe), light, lr
function WIN(m, f, pl, a, z, w, h, op) { op = op || {}; const t = px(m), fr = op.fr || P.weiss, lit = op.lit === undefined ? 1 : op.lit, glow = op.glow || P.warm, mx = op.mx || 0, my = op.my || 0, sd = Math.floor(a * 7 + z * 3 + pl * 5);
  F(m, f, pl, a, a + w, z, z + h, (o, u, v) => {
    if (u < t - 1e-6 || u > w - t + 1e-6 || v < t - 1e-6 || v > h - t + 1e-6) { o.c = mulc(fr, v > h - t + 1e-6 ? 1.08 : v < t - 1e-6 ? 0.8 : 1); if (m.K > 2) { const i = Math.min(u, w - u, v, h - v) >= 0.24; if (i) o.c = mulc(o.c, u < t || v > h - t ? 0.74 : 0.95); } o.sp = op.frsp || 0.1; return; }
    if ((mx && u > t && (u % mx) < t - 1e-6) || (my && v >= my - 1e-6 && v < my + t - 1e-6)) { o.c = mulc(fr, 0.92); if (m.K > 2) o.c = mulc(fr, mx && u > t && (u % mx) < t - 1e-6 ? ((u % mx) < 0.24 ? 1.04 : 0.76) : (v - my < 0.24 ? 0.76 : 1.04)); o.sp = op.frsp || 0.1; return; }
    let c = mixc(GLU, GLO, Math.min(1, v / h * 1.1)); const dg = (((u + v) * 2 + sd) % 13 + 13) % 13; if (dg < 2 && v > t * 2) c = mixc(c, HIGL, dg < 1 ? 0.34 : 0.18);
    if (m.K > 2 && (u < t + 0.24 || v > h - t - 0.24)) c = mulc(c, 0.55); o.c = op.glass || c; o.sp = 0.9; o.sh = 60; if (lit) o.e = E(glow, lit * (0.9 + hash(Math.floor(u), Math.floor(v), sd) * 0.25));
    if (op.inner) HD.ruhe && m.K === 1 ? op.inner(o, Math.floor((u - t) / 2) * 2 + 0.75, Math.floor((v - t) / 2) * 2 + 0.75, w - 2 * t, h - 2 * t) : op.inner(o, u - t, v - t, w - 2 * t, h - 2 * t);
  }, 0.25);
  if (op.sill) F(m, f, PL(f, pl, 0.5), a - 0.5, a + w + 0.5, z - 1, z - 0.5, (o, u, v) => { o.c = mulc(op.sill, v > 0.2 ? 1.1 : 0.85); }, 0.3);
  if (op.light) LIGHT(m, f, pl, a + w / 2, z + h / 2, 4, op.lr || 40, glow, op.light, 'win'); }
// Tür. op: col, fr, glass (0 Füllungen | 1 Glas oben | 2 Glastür), dbl, glow, lit, mat (Fußmatte-Farbe)
function DOOR(m, f, pl, a, w, h, op) { op = op || {}; const t = px(m), hd = m.K > 1, col = op.col || P.braun, fr = op.fr || P.weiss, glow = op.glow || P.warm, lit = op.lit === undefined ? 0.9 : op.lit, st = hd ? 1 : 1, hz = Math.round(h * 0.45 * 2) / 2;
  F(m, f, pl, a, a + w, 0, h, (o, u, v) => {
    if (u < t - 1e-6 || u > w - t + 1e-6 || v > h - t + 1e-6) { o.c = mulc(fr, v > h - t ? 1.06 : 1); o.sp = op.frsp || 0.1; return; }
    const half = op.dbl ? (w - 2 * t) / 2 : w - 2 * t, ul = op.dbl ? (u - t) % half : u - t, ur = half - ul; if (op.dbl && Math.abs(u - w / 2) < (hd ? 0.3 : 0.55)) { o.c = mulc(col, 0.4); return; }
    const hx = op.dbl ? (u < w / 2 ? ur : ul) : ur;   // Abstand zur Griffseite
    if (op.glass === 2) { if (ul < st || ur < st || v < (hd ? 1.5 : 1.5) || v > h - t - st) { o.c = mulc(col, v < 1.5 ? 0.78 : 1); o.sp = 0.45; o.sh = 30; if (hd && v < 0.5) { o.c = P.chrom; o.sp = 0.8; } return; }
      let c = mixc(GLU, GLO, v / h); if ((((u + v) * 2) % 9) < 2) c = mixc(c, HIGL, 0.25); o.c = c; o.sp = 0.9; o.sh = 60; if (lit) o.e = E(glow, lit);
      if (Math.abs(v - hz) < t / 2 + 1e-6 && hx < st + (hd ? 1.5 : 1.2)) { o.c = P.chrom; o.sp = 0.9; o.e = null; } return; }
    let fc = 1; if (hd) { const pan = (v0, v1) => { if (v >= v0 && v <= v1 && ul >= 1 && ur >= 1) fc = (ul < 1.5 || v > v1 - 0.5) ? 0.66 : (ur < 1.5 || v < v0 + 0.5) ? 1.2 : 0.94; }; pan(1.5, h * 0.42); if (!op.glass) pan(h * 0.5, h - t - 1.5); if (v < 1) fc = 0.7; }
    else fc = (Math.floor(ul / 1.5) % 2 ? 0.9 : 1) * (v < 1 ? 0.75 : 1);
    o.c = mulc(col, fc); o.sp = 0.1;
    if (op.glass === 1 && v > h * 0.52 && v < h - t - 1 && ul >= (hd ? 1 : 1) && ur >= 1) { o.c = mixc(GLU, GLO, 0.6); o.sp = 0.9; o.sh = 60; if (lit) o.e = E(glow, lit); if (hd && (Math.abs(ul - half / 2) < 0.3)) { o.c = mulc(col, 1.1); o.e = null; } }
    if (hx >= (hd ? 1 : 0.9) && hx < (hd ? 1.5 : 1.6) && v >= hz && v < hz + (hd ? 1 : 0.9)) { o.c = P.gold; o.sp = 0.85; o.sh = 40; o.e = null; }
  }, 0.3);
  if (op.mat) { const q0 = FXY(f, pl, a + 0.5, 0.3), q1 = FXY(f, pl, a + w - 0.5, 2.6); TOP(m, Math.min(q0[0], q1[0]), Math.min(q0[1], q1[1]), Math.max(q0[0], q1[0]), Math.max(q0[1], q1[1]), 0.4, (o, u, v) => { o.c = mulc(op.mat, ((u + v) * 2 % 2) < 1 ? 0.9 : 1.05); }, 1); } }
// Markise an beliebiger Seite: gestreift, mit Volant (Zacken)
function AWN(m, f, pl, a0, a1, zt, d, drop, c1, c2, sw) { sw = sw || 2; const L = Math.hypot(d, drop), n = NRM[f], fw = f === 'y' || f === 'l', ya = f === 'y' || f === 'b', sc = A => Math.floor(((fw ? A - a0 : a1 - A) + 1e-6) / sw) % 2 ? c2 : c1;
  const fe = m.K > 2, ts = fe ? 0.16 / L : 0.4 / L; if (fe) m.hsOn();   // FEIN: Stoff mit Nähten und weichen Falten
  for (let t = 0; t <= 1.0001; t += ts) for (let A = a0; A <= a1 + 1e-6; A += m.h5) { const o = m.reset(); o.c = mulc(sc(A), 0.92 + t * 0.14); if (fe) { const k = ((fw ? A - a0 : a1 - A) + 1e-6) % sw; o.c = mulc(o.c, (k < 0.24 ? 0.82 : 1) * (0.965 + ((Math.round(A * 4) + Math.round(t / ts)) & 1) * 0.035 + (WART.vnoise(A * 0.55, t * 1.5, 71) - 0.5) * 0.1) * (t < 0.06 ? 0.78 : 1)); } o.bias = 0.45; const q = FXY(f, pl, A, t * d); m.put(q[0], q[1], zt - t * drop, n[0] * drop, n[1] * drop, d); }
  if (fe) m.hsOff();
  F(m, f, PL(f, pl, d), a0, a1, zt - drop - 1.5, zt - drop, (o, u, v) => { const k = u % sw; if (fe) { const rd = Math.abs(k - sw / 2 + 0.125) / (sw / 2), bo = 0.6 * rd * rd * rd; if (v < bo) { o.skip = true; return; } o.c = mulc(Math.floor((u + 1e-6) / sw) % 2 ? c2 : c1, v < bo + 0.25 ? 0.64 : v > 1.45 ? 1.06 : v > 1.2 ? 0.76 : 0.9); return; } if (v < 0.5 && (k < 0.5 || k > sw - 0.6)) { o.skip = true; return; } o.c = mulc(Math.floor((u + 1e-6) / sw) % 2 ? c2 : c1, v < 0.5 ? 0.72 : 0.86); }, 0.5);
  for (const A of [a0, a1]) { const side = ya ? (A === a0 ? 'l' : 'x') : (A === a0 ? 'b' : 'y'); if (!vis(m, side)) continue; for (let t = 0; t <= 1.0001; t += 0.4 / L) for (let zz = 0; zz <= 1; zz += m.h5) { const o = m.reset(); o.c = mulc(A === a0 ? c1 : sc(a1), 0.7); o.bias = 0.4; const q = FXY(f, pl, A, t * d), ns = NRM[side]; m.put(q[0], q[1], zt - t * drop - zz, ns[0], ns[1], 0); } } }
const NEON = (m, pts, col, r, k) => m.poly(pts, r || 0.35, o => { o.c = mixc(col, W1, 0.5); o.e = E(col, k || 3); o.bias = 0.6; o.noH = true; });
const TUBE = (m, a, b, r, c, sp) => m.tube(a, b, r, o => { o.c = c; if (sp) { o.sp = sp; o.sh = 30; } });
function LAMP(m, x, y, h, col, k) { TUBE(m, [x, y, 0], [x, y, h], 0.35, P.anthr, 0.4); CYL(m, x, y, 0.7, 0, 0.8, P.anthr); m.ell(x, y, h + 1.1, 1.2, 1.2, 1.2, o => { o.c = lin('#c6c1b2'); o.e = E(col || P.warm, 1.8); o.sp = 0.5; /* 47-MASS: Milchglas, am Tag kein weißer Ball */ }); m.light(x, y, h + 1.2, 46, col || P.warm, k || 0.8, 'lamp'); }
// Lichterkette zwischen zwei Punkten [x, y, z]: dunkles Kabel, bunte Birnen
function CHAIN(m, a, b, sag, sd, cols) { cols = cols || [P.nGelb, P.nPink, P.nCyan, P.nGruen]; const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(4, Math.round(L / 0.5));
  for (let k = 0; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t), bulb = k % 4 === 2, o = m.reset(); o.fine = true; o.noH = true; o.bias = 0.3;
    if (bulb) { const c = cols[((k >> 2) + (sd | 0)) % cols.length]; o.c = mixc(c, W1, 0.35); o.e = E(c, 2.2); o.fine = false; o.bias = 0.5; m.put(x, y, z - 0.5, 0, 0.5, 1); const o2 = m.reset(); o2.fine = true; o2.noH = true; o2.bias = 0.3; o2.c = P.anthr; m.put(x, y, z, 0, 0.5, 1); } else { o.c = P.anthr; m.put(x, y, z, 0, 0.5, 1); } } }
// Blumenkübel, Beet, Hecke, Bäumchen
const BLOOM = [P.rot, P.gelb, P.rosa, P.weiss, P.koralle, P.flieder];
function TUB(m, x, y, sd, r) { r = r || 1.2; CYL(m, x, y, r, 0, 1.6, (o, u, v) => { o.c = mulc(TERRA, v > 1.2 ? 1.18 : 0.9); }, o => { o.c = P.erde; }); for (const [ax, ay, k] of [[-0.5, -0.3, 0], [0.5, 0.2, 1], [0, 0.6, 2], [0.1, -0.5, 3]]) m.ell(x + ax * r, y + ay * r, 2.5, 0.7 * r, 0.7 * r, 0.8, (o, t, pp) => { o.c = pp < 1.1 ? pick(sd + k, BLOOM) : P.laub; }); }
function BED(m, x0, y0, x1, y1, sd, cols) { cols = cols || BLOOM; TOP(m, x0, y0, x1, y1, 0.5, (o, u, v, X, Y) => { o.c = mulc(P.erde, 0.85 + KORN(X * 2, Y * 2, sd) * 0.3); }, 1);
  for (let Y = y0 + 0.5; Y <= y1 - 0.4; Y += 1) for (let X = x0 + 0.5; X <= x1 - 0.4; X += 1) { const h = KORN(X * 2, Y * 2, sd + 1), jx = (hash(Math.floor(X), Math.floor(Y), sd + 2) - 0.5) * 0.5, top = 1 + Math.floor(h * 3) * 0.5;
    for (let z = 0.6; z <= top + 1e-6; z += m.h5) { const o = m.reset(), fl = z > top - 0.3 && h > 0.3; o.c = fl ? pick(Math.floor(h * 97) + sd, cols) : mulc(h > 0.6 ? P.laub2 : P.laub, 0.85 + h * 0.3); o.fine = true; o.noH = true; o.bias = 0.2; m.put(X + jx, Y, z, 0, 0.3, 1); if (m.K > 1) { const o2 = m.reset(); o2.c = fl ? mulc(pick(Math.floor(h * 97) + sd, cols), 0.82) : mulc(P.laub, 0.8); o2.fine = true; o2.noH = true; o2.bias = 0.2; m.put(X + jx + 0.5, Y, z - 0.5, 0, 0.3, 1); } } } }
const mLeaf = s => (o, u, v) => { if (HD.fein() || HD.ruhe) return HD.laub(o, u, 0, v - u / 2, s, P.hecke, P.hecke2, P.laub, 0.5, 0.88); const n = KORN(u * 2, v * 2, s); o.c = mulc(n > 0.55 ? P.hecke2 : P.hecke, 0.78 + n * 0.45); o.dn = [(n - 0.5) * 0.7, (n - 0.5) * 0.5, 0]; };
function HEDGE(m, x0, y0, x1, y1, h, s) { B(m, x0, y0, 0, x1, y1, h, mLeaf(s), (o, u, v, X, Y) => { if (HD.fein() || HD.ruhe) return HD.laub(o, X, Y, h, s + 1, P.laub, P.hecke2, P.laub2, 0.5, 0.85); const n = KORN(X * 2, Y * 2, s + 1); o.c = mulc(n > 0.5 ? P.hecke2 : P.laub, 0.82 + n * 0.42); o.dn = [(n - 0.5) * 0.7, (n - 0.5) * 0.7, 0]; }); }
function BUSH(m, x, y, r, s, col) { m.ell(x, y, r * 0.8, r, r, r * 0.9, (o, t, p, X, Y, Z) => { if (HD.fein() || HD.ruhe) return HD.laub(o, X, Y, Z, s, P.laub, P.laub2, col || P.laubH, 0.5, 0.84); const n = KORN(X * 2, Y * 2 + Z * 2, s); o.c = col && n > 0.82 ? col : mulc(n > 0.5 ? P.laub2 : P.laub, 0.75 + n * 0.45); o.dn = [(n - 0.5) * 0.8, (n - 0.5) * 0.8, 0]; }, null, 0.3); }
function TREE(m, x, y, s, sd) { m.tube([x, y, 0], [x, y, 7 * s], 0.8 * s, (o, t, k) => { o.c = mulc(C.bark, 0.9 + hash(Math.floor(t * 3), Math.floor(k * 9), 131) * 0.4); });
  for (const [dx, dy, dz, r] of [[0, 0, 12, 5], [-2.6, 1.2, 9.5, 3.6], [2.6, -0.8, 10, 3.8], [0.4, 2.6, 9, 3.3], [-0.8, -2.4, 10.5, 3.4]]) m.ell(x + dx * s, y + dy * s, dz * s, r * s, r * s, r * s * 0.9, (o, t, p, X, Y, Z) => { if (HD.fein() || HD.ruhe) return HD.laub(o, X, Y, Z, sd, P.laub, P.laub2, P.laubH, 0.5, 0.86); const n = KORN(X * 2, Y * 2 + Z * 2, sd); o.c = mulc(n > 0.86 ? P.laubH : n > 0.5 ? P.laub2 : P.laub, 0.74 + n * 0.5); o.dn = [(n - 0.5) * 0.9, (KORN(Z * 2, X * 2, sd + 1) - 0.5) * 0.9, 0]; }); }
// Bank (7 lang): ax 'x' = Länge entlang X, Lehne an der Seite back ('b' | 'y' bzw. 'l' | 'x')
function BENCH(m, x, y, ax, col, back) { const c = col || P.braun, slat = (o, u, v) => { o.c = mulc(c, (Math.floor(v * 2) % 2) ? 1.05 : 0.82); }, leg = P.anthr, q = window.WART && WART.figPx < 9.5 ? 0.72 : 1 /* 47-MASS: Sitz und Lehne niedriger (Figur 7) */;
  if (ax === 'x') { const yb = back === 'y' ? y + 2 : y; B(m, x, y, 1.8 * q, x + 7, y + 2.4, 2.4 * q, mulc(c, 0.8), (o, u, v) => { o.c = mulc(c, (Math.floor(v / 0.8) % 2) ? 1.05 : 0.85); }); B(m, x, yb, 2.4 * q, x + 7, yb + 0.4, 4.8 * q, slat, mulc(c, 1.1)); for (const xx of [x + 0.5, x + 6]) B(m, xx, y + 0.2, 0, xx + 0.5, y + 2.2, 1.8 * q, leg); }
  else { const xb = back === 'x' ? x + 2 : x; B(m, x, y, 1.8 * q, x + 2.4, y + 7, 2.4 * q, mulc(c, 0.8), (o, u, v) => { o.c = mulc(c, (Math.floor(u / 0.8) % 2) ? 1.05 : 0.85); }); B(m, xb, y, 2.4 * q, xb + 0.4, y + 7, 4.8 * q, slat, mulc(c, 1.1)); for (const yy of [y + 0.5, y + 6]) B(m, x + 0.2, yy, 0, x + 2.2, yy + 0.5, 1.8 * q, leg); } }
function BIN(m, x, y, col) { CYL(m, x, y, 1.3, 0, 3.6, (o, u, v) => { o.c = mulc(col || P.blechD, (Math.floor(u * 1.4) % 2 ? 0.84 : 1) * (v > 3 ? 1.15 : 1)); o.sp = 0.35; o.sh = 20; }, o => { o.c = DARK; }); }
function PARASOL(m, x, y, c1, c2, h) { h = h || 8.6; TUBE(m, [x, y, 0], [x, y, h + 1.6], 0.25, P.weiss, 0.3); CYL(m, x, y, 0.8, 0, 0.6, P.betonD); m.cone(x, y, 4.2, 0.3, h, 2.2, (o, t) => { o.c = Math.floor(((t % 6.2832) + 6.2832) % 6.2832 / 6.2832 * 8) % 2 ? c1 : (c2 || P.weiss); o.sp = 0.1; o.bias = 0.2; }); m.ell(x, y, h + 2.4, 0.4, 0.4, 0.4, o => { o.c = P.gold; o.sp = 0.8; }); }
// Tisch mit zwei Stühlen
function TABLE(m, x, y, col, ax) { CYL(m, x, y, 1.7, 3.2, 3.7, o => { o.c = mulc(P.weiss, 0.85); }, (o, dx, dy) => { o.c = Math.hypot(dx, dy) > 1.3 ? mulc(P.weiss, 0.9) : P.weiss; o.sp = 0.4; }); TUBE(m, [x, y, 0], [x, y, 3.2], 0.3, P.blechD, 0.4);
  for (const s of [-1, 1]) { const cx = ax === 'y' ? x : x + s * 3, cy = ax === 'y' ? y + s * 3 : y; B(m, cx - 0.8, cy - 0.8, 1.6, cx + 0.8, cy + 0.8, 2.1, mulc(col, 0.8), col); const bx = ax === 'y' ? cx : cx + s * 0.7, by = ax === 'y' ? cy + s * 0.7 : cy; B(m, bx - (ax === 'y' ? 0.8 : 0.2), by - (ax === 'y' ? 0.2 : 0.8), 2.1, bx + (ax === 'y' ? 0.8 : 0.2), by + (ax === 'y' ? 0.2 : 0.8), 4.2, mulc(col, 0.92), col); TUBE(m, [cx, cy, 0], [cx, cy, 1.6], 0.25, P.blechD); } }
// Fahne am Mast (von beiden Seiten gleich)
function FLAG(m, x, y, z0, h, c1, c2) { TUBE(m, [x, y, z0], [x, y, z0 + h], 0.3, P.weiss, 0.4); m.ell(x, y, z0 + h + 0.4, 0.55, 0.55, 0.55, o => { o.c = P.gold; o.sp = 0.9; o.sh = 50; });
  const rows = ['AAAAAA ', 'ABBBAAA', 'ABBBAAA', 'AAAAAA '], pal = { A: c1, B: c2 }; for (const f of 'yblx') { if (f === 'y' || f === 'b') BMP(m, f, y, x + 0.5, z0 + h - 4.5, rows, pal, 0.3); } if ((m.rot | 0) === 1 || (m.rot | 0) === 3) { for (const f of 'xl') BMP(m, f, x, y + 0.5, z0 + h - 4.5, rows, pal, 0.3); } }
// kleines 80er-Auto (7,5 lang, 3,6 breit), rundum gezeichnet. ax 'x' | 'y' = Fahrtrichtung entlang dieser Achse, dir +1 | −1
function CAR(m, x, y, col, ax, dir) { const PK = window.WART && WART.PARK; if (PK) return PK.auto(m, x, y, col, ax, dir || 1);   /* 74-MASS */
  dir = dir || 1; const L = 7.5, Wd = 3.6, x1 = ax === 'x' ? x + L : x + Wd, y1 = ax === 'x' ? y + Wd : y + L, long = f => ax === 'x' ? (f === 'y' || f === 'b') : (f === 'x' || f === 'l'), frontF = ax === 'x' ? (dir > 0 ? 'x' : 'l') : (dir > 0 ? 'y' : 'b');
  B(m, x, y, 0.9, x1, y1, 2.9, (o, u, v, w, h, f) => { o.c = mulc(col, v > 1.5 ? 1.08 : 0.92); o.sp = 0.5; o.sh = 40;
    if (long(f)) { if (v < 0.5) o.c = mulc(col, 0.6); for (const wu of [1.4, w - 1.4]) if (Math.abs(u - wu) < 0.95 && v < 1.05) { o.c = Math.abs(u - wu) < 0.45 && v < 0.6 ? P.chrom : TYRE; o.sp = 0.2; } }
    else { if (v < 0.6) { o.c = P.chrom; o.sp = 0.8; } else if (v >= 1 && v < 1.6 && (u < 0.9 || u > w - 0.9)) { const fr = f === frontF; o.c = fr ? P.nGelb : P.nRot; o.e = E(o.c, fr ? 1.4 : 0.9); } else if (f === frontF && v >= 1 && v < 1.6) o.c = DARK; } },
    o => { o.c = mulc(col, 1.1); o.sp = 0.55; o.sh = 40; });
  const c0 = 1.7, c1 = 5.6, cx0 = ax === 'x' ? x + (dir > 0 ? L - c1 : c0) : x + 0.3, cx1 = ax === 'x' ? x + (dir > 0 ? L - c0 : c1) : x1 - 0.3, cy0 = ax === 'x' ? y + 0.3 : y + (dir > 0 ? L - c1 : c0), cy1 = ax === 'x' ? y1 - 0.3 : y + (dir > 0 ? L - c0 : c1);
  B(m, cx0, cy0, 2.9, cx1, cy1, 4.7, (o, u, v, w, h) => { const fr = u < 0.4 || u > w - 0.4 || v > h - 0.4 || (w > 3 && Math.abs(u - w / 2) < 0.3); if (fr) { o.c = mulc(col, 0.95); o.sp = 0.5; } else { o.c = mixc(GLU, GLO, v / h); o.sp = 0.9; o.sh = 60; } }, o => { o.c = mulc(col, 1.12); o.sp = 0.55; o.sh = 40; });
  for (const wx of [1.4, L - 1.4]) for (const s of [0, 1]) { const px0 = ax === 'x' ? x + wx : (s ? x1 - 0.4 : x - 0.1), py0 = ax === 'x' ? (s ? y1 - 0.4 : y - 0.1) : y + wx; B(m, px0 - (ax === 'x' ? 0.9 : 0), py0 - (ax === 'x' ? 0 : 0.9), 0.2, px0 + (ax === 'x' ? 0.9 : 0.5), py0 + (ax === 'x' ? 0.5 : 0.9), 1.1, TYRE, 0); } }
// Fahrrad am Ständer (Länge entlang ax)
function BIKE(m, x, y, col, ax) { const p = (a, z) => ax === 'x' ? [x + a, y, z] : [x, y + a, z], tyre = o => { o.c = TYRE; o.noH = true; }, fr = o => { o.c = col; o.sp = 0.4; o.noH = true; };
  for (const a of [0, 3.4]) for (let an = 0; an < 6.283; an += 0.35) { const o = m.reset(); tyre(o); o.fine = true; const q = p(a + Math.cos(an) * 1.2, 1.3 + Math.sin(an) * 1.2); m.put(q[0], q[1], q[2], ax === 'x' ? 0 : 0.7, ax === 'x' ? 0.7 : 0, 0.7); }
  m.poly([p(0, 1.3), p(1.3, 2.9), p(3, 2.9), p(3.4, 1.3)], 0.22, fr); m.poly([p(1.3, 2.9), p(1.7, 1.3), p(3, 2.9)], 0.22, fr); m.tube(p(1.2, 2.9), p(1.1, 3.5), 0.2, o => { o.c = DARK; o.noH = true; }); m.tube(p(3, 2.9), p(3.1, 3.7), 0.2, o => { o.c = P.chrom; o.noH = true; }); }
// Böden
const H2 = (X, Y, s) => KORN(X * 2, Y * 2, s);
const gAsph = s => (o, u, v, X, Y) => { if (HD.fein() || HD.ruhe) { HD.asph(o, X, Y, mixc(P.asphalt, P.asphalt2, fbm(X * 0.2, Y * 0.2, s, 2)), s + 1); o.sp = 0.08; return; } o.c = mulc(mixc(P.asphalt, P.asphalt2, fbm(X * 0.2, Y * 0.2, s, 2)), 0.88 + H2(X, Y, s + 1) * 0.22); if (H2(X, Y, s + 2) > 0.965) o.c = mulc(o.c, 1.35); o.sp = 0.08; };
const gBet = (s, n) => (o, u, v, X, Y) => { n = n || 8; o.c = mulc(P.beton, 0.88 + H2(X, Y, s) * 0.14); const hd = HD.on(), j = hd ? 0.5 : 0.5; if ((((X % n) + n) % n) < j || (((Y % n) + n) % n) < j) o.c = mulc(o.c, 0.76); else if (fbm(X * 0.18, Y * 0.22, s + 3, 2) > 0.72) o.c = mulc(o.c, 0.86); o.sp = 0.06; };
const gLawn = s => (o, u, v, X, Y) => { o.c = mulc((Math.floor((X + Y) / 4) % 2) ? P.rasen : P.rasen2, 0.86 + H2(X, Y, s) * 0.26); if (HD.on()) HD.lawn(o, X, Y); };
const gKies = s => (o, u, v, X, Y) => { if (HD.fein() || HD.ruhe) return HD.kies(o, X, Y, P.kies, P.kies2, s); o.c = mulc(H2(X, Y, s) > 0.5 ? P.kies : P.kies2, 0.86 + H2(X, Y, s + 1) * 0.24); };
const gTile = (c1, c2, n, s) => (o, u, v, X, Y) => { const a = ((X % n) + n) % n, b = ((Y % n) + n) % n, j = HD.on() ? 0.5 : 0; o.c = mulc((Math.floor(X / n) + Math.floor(Y / n)) % 2 ? c1 : c2, 0.92 + H2(X, Y, s) * 0.1); if (j && (a < j || b < j)) o.c = mulc(o.c, 0.8); o.sp = 0.2; };
const mPutz = (col, s, sock) => HD.ruhe ? HD.mPutz(col, s, sock) : (o, u, v) => { const g = KORN(u * 2, v * 2, s); let c = mulc(col, (0.94 + fbm(u * 0.3, v * 0.3, s, 2) * 0.12) * (0.975 + g * 0.05)); if (v < 2) c = mulc(sock || mulc(col, 0.62), v >= 1.5 ? 1.14 : 0.94 + g * 0.1); o.c = c; o.sp = 0.04; };
const mSiding = (col, s, hh) => HD.ruhe ? HD.mSiding(col, s, hh) : (o, u, v) => { hh = hh || 2; const hd = HD.on(), k = ((v % hh) + hh) % hh, row = Math.floor(v / hh); o.c = mulc(col, (k < 0.5 ? 0.7 : k >= hh - 0.5 && hd ? 1.07 : 1) * (0.94 + hash(row, Math.floor(u / 9 + row * 3), s) * 0.1)); o.sp = 0.05; };
const mVSid = (col, s, ww) => HD.ruhe ? HD.mVSiding(col, s, ww) : (o, u, v) => { ww = ww || 2; const k = ((u % ww) + ww) % ww, row = Math.floor(u / ww); o.c = mulc(col, (k < 0.5 ? 0.68 : k < 1 && HD.on() ? 1.07 : 1) * (0.92 + hash(row, 3, s) * 0.14)); o.sp = 0.05; };
const mKlink = (c1, c2, s) => HD.on() || HD.ruhe ? HD.mKlinker(c1, c2, s) : (o, u, v) => { const r = Math.floor(v / 2), off = (r % 2) * 2, b = Math.floor((u + off) / 4), edge = ((u + off) % 4) < 0.5 || (v % 2) < 0.5; o.c = mulc(mixc(c1, c2, hash(b, r, s)), edge ? 0.72 : 0.9 + hash(b, r, s + 1) * 0.22); o.sp = 0.05; };
const rKies = (col, s) => (o, u, v, X, Y) => { o.c = mulc(col, 0.86 + H2(X, Y, s) * 0.26); o.sp = 0.04; };
// Flachdach mit Attika (Rand ringsum), fasc(o, u, v, w, h, f) färbt die Außenseite der Attika
function FLAT(m, x0, y0, x1, y1, z, ph, topMat, rim) { TOP(m, x0 + 0.5, y0 + 0.5, x1 - 0.5, y1 - 0.5, z, topMat); const r = fnOf(rim); for (const [a, b, c, d] of [[x0, y0, x1, y0 + 1], [x0, y1 - 1, x1, y1], [x0, y0, x0 + 1, y1], [x1 - 1, y0, x1, y1]]) B(m, a, b, z, c, d, z + ph, r, o => { r(o, 0, ph, 1, ph, 't'); o.c = mulc(o.c, 1.06); }); }
const reg = (id, fw, fh, tops, fn, one) => tops.forEach((t, i) => def(i || one ? id + (i + 1) : id, fw, fh, t, (m, v) => { if (m.rec) return; fn(m, v, i + 1); }));

// ---------- Tankstelle „Valley Fuel“ (2×2): Zapfinsel → mit Laden und Blumen → mit Lichterkette → Großtankstelle mit Werkstatt-Tor ----------
const VA = (f, lo, hi, uoff, Wd) => (f === 'y' || f === 'l') ? lo + uoff : hi - uoff - Wd;
// 57-SCHILD: Wort passt nicht auf die Fläche -> ein kleines Zeichen (Eintrittskarte bzw. Herz) statt abgeschnittener Schrift
const ZKARTE = ['#####', '## ##', '#####'], ZHERZ = ['# #', '###', ' # '];
function ZEICHEN(m, f, pl, a0, a1, z, s, col, glow, bias) { const R = s === 'TICKETS' && a1 - a0 >= 5.4 ? ZKARTE : ZHERZ, w = R[0].length; if (a1 - a0 < w) return; BMP(m, f, pl, Math.round(((a0 + a1) / 2 - w / 2) * 2) / 2, z, R, { '#': glow ? { c: col, e: E(col, glow) } : { c: col } }, bias || 1.2); }
const ttw = (m, s) => m.K > 1 ? tw(s, 1) * 0.5 : Math.ceil(tw(s, 1) * 0.5);
const shelf = cols => (o, u, v, w, h) => { const r = ((v % 2.5) + 2.5) % 2.5; if (r < 0.5) { o.c = mulc(P.blechD, 0.8); o.e = null; return; } if (r > 2) return; const c = pick(Math.floor(u / 1) * 7 + Math.floor(v / 2.5) * 3 + Math.floor(hash(Math.floor(u), Math.floor(v / 2.5), 77) * 5), cols); o.c = c; o.e = E(c, 0.5); o.sp = 0.2; };
function tyres(m, x, y, n) { for (let k = 0; k < n; k++) CYL(m, x, y, 2, k * 1.5, k * 1.5 + 1.3, (o, u) => { o.c = mulc(TYRE, (Math.floor(u * 1.5) % 2) ? 1.25 : 0.95); }, (o, dx, dy) => { const d = Math.hypot(dx, dy); o.c = d < 0.9 ? DARK : d < 1.3 ? mulc(P.blechD, 0.8) : mulc(TYRE, 1.15); }); }
function drum(m, x, y, col, h) { CYL(m, x, y, 1.1, 0, h || 3.2, (o, u, v) => { o.c = mulc(col, (v % 1.5) < 0.5 ? 0.75 : 1); o.sp = 0.4; o.sh = 20; }, (o, dx, dy) => { o.c = Math.hypot(dx, dy) > 0.8 ? mulc(col, 0.8) : mulc(col, 1.1); o.sp = 0.4; }); }
function gasPump(m, x, y, c1, c2, sd) {
  B(m, x, y, 1, x + 2.6, y + 2, 8.6, (o, u, v, w, h, f) => { const fr = f === 'y' || f === 'b'; o.c = v < 3 ? c1 : P.weiss; o.sp = 0.4; o.sh = 30; if (v >= 3 && v < 3.5) o.c = P.chrom;
    if (fr && v >= 4.5 && v < 6.6 && u >= 0.5 && u < 2.2) { o.c = DARK; o.sp = 0.6; if (((u * 2) % 2) >= 1 && ((v * 2) % 2) >= 1 && KORN(u * 2, v * 2, sd) > 0.25) { o.c = P.nGruen; o.e = E(P.nGruen, 1.4); } }
    if (!fr && v >= 4 && v < 6.5 && u >= 0.5 && u < 1.5) { o.c = P.anthr; } }, o => { o.c = P.chrom; o.sp = 0.7; });
  B(m, x + 0.3, y + 0.3, 8.6, x + 2.3, y + 1.7, 10.1, o => { o.c = c2; o.e = E(c2, 0.9); }, o => { o.c = mulc(c2, 0.9); });
  for (const s of [0, 1]) m.poly([[x + (s ? 2.7 : -0.1), y + 1, 7], [x + (s ? 3.4 : -0.8), y + 1.2, 4.4], [x + (s ? 3.2 : -0.6), y + 1.1, 2.2], [x + (s ? 2.7 : -0.1), y + 1, 4.6]], 0.25, o => { o.c = DARK; o.noH = true; }); }
const vLogo = (c1, c2) => (o, du, dv, r) => { const d = Math.hypot(du, dv); if (d > r + 0.7) return false; if (d > r) { o.c = P.weiss; o.e = E(P.weiss, 0.7); return true; } o.c = c2; o.e = E(c2, 0.9); const t = dv + r * 0.62, a = Math.abs(du) - t * 0.42; if (t >= 0 && t < r * 1.3 && a > -0.85 && a < 0.35) { o.c = c1; o.e = E(c1, 0.6); } return true; };
reg('gas', 2, 2, [100, 100, 104, 110], (m, v, lv) => {
  const c1 = pick(v, [P.rot, P.blau, P.gruen, P.orange]), c2 = pick(v, [P.gelb, P.weiss, P.gelb, P.weiss]), logo = vLogo(c1, c2);
  const x0 = lv === 1 ? 14 : 3, x1 = 29, y0 = 2.5, y1 = 11, wh = lv === 4 ? 13 : 12, cx0 = 6, cx1 = 30, cy0 = 12.5, cy1 = 27.5, cz = 17;
  G(m, 0.5, 0.5, 31.5, 31.5, (o, u, vv, X, Y) => { gBet(481)(o, u, vv, X, Y); if (X > cx0 && X < cx1 && Y > cy0 && Y < cy1) o.c = mulc(o.c, 0.9); if (Y > 21.6 && Y < 27 && fbm(X * 0.35, Y * 0.5, 482, 2) > 0.7) o.c = mulc(o.c, 0.7);
    if (Y >= 30 && Y < 30.5 + (HD.on() ? 0 : 0.5) && (X < 5.5 || X > 27) ) o.c = mixc(o.c, P.gelb, 0.75); });
  for (const [k, tc] of [[0, P.rot], [1, P.blau], [2, P.gruen]]) TOP(m, 17.5 + k * 3, 28, 19.5 + k * 3, 30, 0.35, (o, u, vv) => { const d = Math.hypot(u - 1, vv - 1); if (d > 1.05) { o.skip = true; return; } o.c = d > 0.6 ? P.blechD : tc; o.sp = 0.4; }, 1);
  // Laden
  const wall = (o, u, vv, w, h, f) => { mPutz(P.weiss, 483, c1)(o, u, vv); if (vv >= 2 && vv < 2.5) o.c = c2; if (vv > h - 2.6) { o.c = vv > h - 1.6 && vv <= h - 1 ? c2 : c1; o.sp = 0.3; if (lv >= 3 && vv > h - 2.6 && vv <= h - 2.1) { o.c = mixc(c2, W1, 0.5); o.e = E(c2, 1.6); } } };
  B(m, x0, y0, 0, x1, y1, wh, wall, 0); FLAT(m, x0, y0, x1, y1, wh, 1, rKies(P.kies2, 484), o => { o.c = c1; o.sp = 0.3; });
  const items = shelf([P.rot, P.gelb, P.blau, P.weiss, P.gruen, P.orange]);
  DOOR(m, 'y', y1, 20.5, 5, 9.5, { col: P.blech, fr: P.chrom, frsp: 0.7, glass: 2, dbl: 1, glow: P.kalt, mat: c1 });
  if (lv === 1) WIN(m, 'y', y1, 15, 3, 4.5, 6, { fr: P.blech, glow: P.kalt, inner: items, light: 0.5 });
  else if (lv < 4) WIN(m, 'y', y1, 4.5, 2.5, 14, 6.5, { fr: P.blech, glow: P.kalt, mx: 4.5, inner: items, light: 0.6 });
  else { WIN(m, 'y', y1, 13.5, 2.5, 5.5, 6.5, { fr: P.blech, glow: P.kalt, inner: items, light: 0.6 });   // Werkstatt-Tor mit Rolltor
    F(m, 'y', y1, 4, 12, 0, 9.5, (o, u, vv, w, h) => { if (u < 0.5 || u > w - 0.5 || vv > h - 0.5) { o.c = P.betonD; return; } const k = vv % 1; o.c = mulc(P.blech, k < 0.5 ? 0.78 : 1.02); o.sp = 0.4; o.sh = 20; if (vv >= 5 && vv < 6.5 && u > 1.5 && u < w - 1.5 && (u % 2) < 1.5) { o.c = mixc(GLU, GLO, 0.4); o.e = E(P.warm, 0.7); o.sp = 0.9; } }, 0.25);
    T(m, 'y', y1, 4 + (8 - tw('TIRES')) / 2, 10, 'TIRES', P.weiss, { bias: 1.2 }); }
  WIN(m, 'x', x1, 4.5, 4, 4.5, 4.5, { fr: P.blech, glow: P.kalt, mx: 2.5, lit: 0.8 });
  // Rückseite: Lieferantentür, Lüftung, großes gemaltes Logo – die Wand ist Werbefläche
  DOOR(m, 'b', y0, x1 - 6.5, 4, 9, { col: P.blechD, fr: P.betonD });
  F(m, 'b', y0, x1 - 2.4, x1 - 0.6, 6, 8, (o, u, vv) => { o.c = (vv * 2 % 2) < 1 ? P.blechD : P.blech; o.sp = 0.4; }, 0.25);
  if (lv === 1) { const lx = x0 + 4.5, r = 2.8; F(m, 'b', y0, lx - r - 1, lx + r + 1, 2.5 + 3.4 - r - 1, 2.5 + 3.4 + r + 1, (o, u, vv) => { if (!logo(o, u - r - 1, vv - r - 1, r)) o.skip = true; else o.e = null; }, 0.25); }
  else T(m, 'b', y0, VA('b', x0, x1, 9, tw('FUEL')), 3.5, 'FUEL', c1, { bias: 1.2 });
  WIN(m, 'l', x0, 4.5, 5.5, 3.5, 3, { fr: P.blech, glow: P.kalt, lit: 0.7 });
  // Dach über den Zapfsäulen
  const fasc = (o, u, vv, w, h) => { o.sp = 0.3; if (vv < 0.5) { o.c = P.weiss; o.e = E(P.kalt, 1.3); } else if (vv >= 1.5 && vv < 2.2) o.c = c2; else o.c = c1; };
  B(m, cx0, cy0, cz, cx1, cy1, cz + 3, fasc, (o, u, vv, X, Y) => { const e = u < 1 || vv < 1 || u > cx1 - cx0 - 1 || vv > cy1 - cy0 - 1; o.c = e ? c1 : mulc(P.weiss, ((X % 6) < 0.5 ? 0.82 : 0.9) + H2(X, Y, 485) * 0.08); o.sp = e ? 0.3 : 0.1; });
  for (const px0 of [8, 26.4]) B(m, px0, 19.2, 1, px0 + 1.6, 20.8, cz, (o, u, vv) => { o.c = vv < 3 ? c1 : mulc(P.weiss, u < 0.5 ? 0.9 : 1); o.sp = 0.2; }, 0);
  B(m, 7.5, 18.4, 0, 28.5, 21.6, 1, (o, u, vv) => { o.c = vv > 0.4 ? mixc(P.beton, P.gelb, (Math.floor(u / 1.5) % 2) ? 0.85 : 0) : P.betonD; }, o => { o.c = mulc(P.beton, 1.04); });
  const np = [0, 2, 2, 3, 4][lv], pitch = 16 / np; for (let k = 0; k < np; k++) gasPump(m, 10.2 + pitch * (k + 0.5) - 1.3, 19, c1, c2, 31 + k);
  // Schriftzug auf dem Dach (ab Stufe 2), an der Stirn ein Logo
  if (lv >= 2) { const sw = tw('VALLEY'), sx = 18 - (sw + 3) / 2; B(m, sx, cy0 + 0.2, cz + 3, sx + sw + 3, cy0 + 1.2, cz + 10, (o, u, vv, w, h, f) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e ? P.chrom : NAVY; if (e) o.sp = 0.7; }, o => { o.c = P.chrom; o.sp = 0.7; });
    for (const f of 'yb') T(m, f, f === 'y' ? cy0 + 1.2 : cy0 + 0.2, sx + 1.5, cz + 4, 'VALLEY', c2, { glow: lv >= 3 ? 2.2 : 1.2 }); m.light(18, cy0 + 3, cz + 6, 30, c2, lv >= 3 ? 0.6 : 0.35, 'neon'); }
  for (const f of 'xl') { const pl = f === 'x' ? cx1 : cx0, r = 1.1; F(m, f, pl, 20 - r - 0.5, 20 + r + 0.5, cz + 1.5 - r - 0.5, cz + 1.5 + r + 0.5, (o, u, vv) => { const d = Math.hypot(u - r - 0.5, vv - r - 0.5); if (d > r + 0.3) { o.skip = true; return; } o.c = d > r - 0.4 ? P.weiss : c2; o.e = E(o.c, 0.6); }, 0.3); }
  if (lv === 1) { const r = 1.2; F(m, 'y', cy1, 18 - r - 0.5, 18 + r + 0.5, cz + 1.5 - r - 0.5, cz + 1.5 + r + 0.5, (o, u, vv) => { const d = Math.hypot(u - r - 0.5, vv - r - 0.5); if (d > r + 0.3) { o.skip = true; return; } o.c = d > r - 0.4 ? P.weiss : c2; o.e = E(o.c, 0.6); }, 0.3); }
  // Preis-Mast: oben das Logo, darunter drei Preise – von beiden Seiten gleich
  { const py0 = 21, py1 = 31, pz0 = 10.5, pz1 = lv === 4 ? 34 : 29.5, pm = 21;
    for (const y of [22.5, 29.5]) TUBE(m, [3.5, y, 0], [3.5, y, pz0], 0.45, P.blech, 0.5);
    B(m, 2.8, py0, pz0, 4.2, py1, pz1, (o, u, vv, w, h, f) => { o.c = P.weiss; o.sp = 0.3; if (f === 'y' || f === 'b') { o.c = P.blech; return; } const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; if (e) { o.c = P.chrom; o.sp = 0.7; return; }
      if (vv < pm - pz0) { o.c = DARK; const r = Math.floor((vv - 0.5) / 3); if (vv >= 1 + r * 3 && vv < 3 + r * 3 + (HD.on() ? 0.5 : 0) && u >= 1 && u < 2.5 && r < 3) { const tc = [P.gruen, P.blau, P.rot][r]; o.c = tc; o.e = E(tc, 0.7); } return; }
      if (lv === 4 && vv > 19) { o.c = NAVY; return; }
      o.c = c1; o.e = E(c1, 0.5); logo(o, u - w / 2, vv - (pm - pz0) - 4.25, 3); }, o => { o.c = P.blech; });
    for (const f of 'xl') { const pl = f === 'x' ? 4.2 : 2.8; ['1.09', '1.19', '1.29'].forEach((s, r) => Tt(m, f, pl, VA(f, py0, py1, 3, ttw(m, s)), pz0 + 1 + r * 3, s, P.nGelb, 1.8));
      if (lv === 4) T(m, f, pl, VA(f, py0, py1, (10 - tw('24')) / 2, tw('24')), 30, '24', P.nGruen, { glow: 2.2 }); }
    m.light(6, 26, 24, 30, c2, 0.5, 'neon'); }
  // Kleinkram: Reifenstapel, Ölfässer, Wischeimer, Mülleimer
  if (lv === 1) { tyres(m, 5.5, 6, 3); tyres(m, 10, 7.5, 2); drum(m, 5, 10.5, c1); drum(m, 7.6, 10.8, P.blau, 3.6); B(m, 9, 3.5, 0, 12.5, 5.5, 2.4, (o, u, vv) => { o.c = mulc(P.holzH, (vv % 1.2) < 0.5 ? 0.7 : 1); }, o => { o.c = mulc(P.holzH, 0.9); }); }
  else { tyres(m, 31 - 3.4, 4.6, lv >= 3 ? 3 : 2); for (let k = 0; k < 3; k++) drum(m, 5.2 + k * 1.5, 12, pick(k, [c1, c2, P.blau]), 1.6 + (k % 2) * 0.6); }
  BIN(m, 27.3, 23.6, c1); CYL(m, 24.6, 22.6, 0.9, 0, 1.6, P.blau, o => { o.c = C.water2; o.sp = 0.9; });
  if (lv >= 2) {   // Getränkeautomat neben der Tür, Luftstation, Blumen
    B(m, 26.4, y1, 0, 28.6, y1 + 1.4, 6.6, (o, u, vv, w, h, f) => { o.c = lin('#c0392b'); o.sp = 0.4; if (f === 'y') { if (vv > 3 && vv < 6 && u > 0.4 && u < 1.8) { o.c = P.weiss; o.e = E(P.weiss, 0.9); if (Math.abs(vv - 4.5 - Math.sin(u * 3) * 0.4) < 0.4) { o.c = P.nRot; o.e = E(P.nRot, 0.9); } } else if (vv > 1 && vv < 2 && u > 0.4 && u < 1.8) o.c = DARK; } }, o => { o.c = lin('#8e2a20'); });
    B(m, 29.8, 16.2, 0, 31, 17.4, 4.6, (o, u, vv, w, h, f) => { o.c = vv > 3 ? P.weiss : c1; o.sp = 0.4; }, o => { o.c = P.chrom; o.sp = 0.6; }); m.poly([[30.4, 17.5, 3.4], [30.6, 18.6, 1.6], [30.2, 18.2, 0.5], [30.4, 17.5, 1.4]], 0.22, o => { o.c = DARK; o.noH = true; });
    BED(m, 7, 30.2, 15, 31.3, 486); BED(m, 19, 30.2, 26.5, 31.3, 487); TUB(m, 30, 13.6, 3); }
  if (lv >= 3) {   // Lichterkette, Eistruhe, Bank, Laterne
    B(m, 5, y1, 0, 8.6, y1 + 1.6, 3.2, (o, u, vv, w, h, f) => { o.c = vv > 2.6 ? P.chrom : P.weiss; o.sp = 0.4; if (f === 'y' && vv < 0.5) o.c = P.blechD; }, o => { o.c = mulc(P.himmel, 1.1); o.sp = 0.7; }); for (const f of 'y') Tt(m, f, y1 + 1.6, 5.6, 1, 'ICE', P.blau, 0, 1.2);
    BENCH(m, 10.5, y1 + 0.2, 'x', c1, 'b'); LAMP(m, 30.6, 30.6, 9);
    CHAIN(m, [cx0, cy1 + 0.3, cz], [cx1, cy1 + 0.3, cz], 1.6, 0); CHAIN(m, [cx1 + 0.3, cy1, cz], [30.6, 30.6, 9.4], 1.2, 1); CHAIN(m, [3.5, 21, pz1g(lv)], [cx0, cy1 + 0.3, cz + 1], 1.4, 2); }
  if (lv === 4) { FLAG(m, x0 + 2.5, y0 + 2, wh, 11, c1, c2); B(m, 20, 4.5, wh, 25, 8, wh + 2.4, (o, u, vv, w, h, f) => { o.c = mulc(P.blech, (vv % 1) < 0.5 ? 0.8 : 1); o.sp = 0.4; }, (o, u, vv) => { const d = Math.hypot(u - 2.5, vv - 1.75); o.c = d < 1.3 ? (d < 0.3 ? P.blech : DARK) : P.blech; o.sp = 0.4; });
    tyres(m, 2.2, 13.4, 2); }
  m.light(12, 20, 15, 60, P.kalt, 1.1, 'lamp'); m.light(24, 20, 15, 60, P.kalt, 1.1, 'lamp'); m.light(22.9, 13, 7, 34, P.kalt, 0.6, 'win');
  m.sign = { X: 3.5, Y: 26, Z: 25, c: 'yellow' }; m.door = [22.9 / 16, 15 / 16];
});
function pz1g(lv) { return lv === 4 ? 34 : 29.5; }

// Pultdach: vorn (y1) Höhe zf, hinten (y0) Höhe zb, 1 Einheit dick, alle Kanten geschlossen
function SHED(m, x0, y0, x1, y1, zf, zb, mat, edge) { const s = (zb - zf) / (y1 - y0), dS = m.K > 1 ? 0.25 : 0.5, zz = Y => zf + (y1 - Y) * s; edge = fnOf(edge);
  for (let Y = y0; Y <= y1 + 1e-6; Y += dS) for (let X = x0; X <= x1 + 1e-6; X += m.h5) { const o = m.reset(); if (X < x0 + 0.4 || X > x1 - 0.4 || Y < y0 + 0.4 || Y > y1 - 0.4) edge(o, 0, 1, 1, 1); else mat(o, X - x0, Y - y0, X, Y); o.bias = 0.3; m.put(X, Y, zz(Y), 0, s, 1); }
  F(m, 'y', y1, x0, x1, zf - 1.5, zf - 0.5, edge, 0.3); F(m, 'b', y0, x0, x1, zb - 1.5, zb - 0.5, edge, 0.3);
  for (const [f, X] of [['x', x1], ['l', x0]]) if (vis(m, f)) for (let Y = y0; Y <= y1 + 1e-6; Y += m.h5) for (let t = 0.5; t <= 1.5; t += m.h5) { const o = m.reset(); edge(o, 0, 1 - t, 1, 1); o.c = mulc(o.c, 0.9); o.bias = 0.3; o.fine = m.K > 1; m.put(X, Y, zz(Y) - t, NRM[f][0], 0, 0); } }
// Stehtisch
function STAND(m, x, y, c) { CYL(m, x, y, 1.9, 6.2, 6.8, o => { o.c = mulc(c || P.weiss, 0.8); }, (o, dx, dy) => { o.c = Math.hypot(dx, dy) > 1.5 ? mulc(c || P.weiss, 0.85) : (c || P.weiss); o.sp = 0.3; }); TUBE(m, [x, y, 0], [x, y, 6.2], 0.35, P.blechD, 0.5); CYL(m, x, y, 1, 0, 0.5, P.anthr); }
// Scheibe quer zur Y-Achse, von vorn und hinten sichtbar (Lolli, runde Schilder): face(o, du, dv, d)
function DISCY(m, cx, y, cz, r, th, face, rim) { for (const f of 'yb') F(m, f, f === 'y' ? y + th / 2 : y - th / 2, cx - r, cx + r, cz - r, cz + r, (o, u, vv) => { const du = u - r, dv = vv - r, d = Math.hypot(du, dv); if (d > r + 0.2) { o.skip = true; return; } face(o, du, dv, d); }, 0.2);
  rim = fnOf(rim); for (let an = 0; an < 6.2832; an += (m.K > 2 ? 0.4 / 2 : 0.4) / r) for (let t = -th / 2; t <= th / 2 + 1e-6; t += m.h5) { const o = m.reset(); rim(o); o.noH = true; m.put(cx + Math.cos(an) * r, y + t, cz + Math.sin(an) * r, Math.cos(an), 0, Math.sin(an)); } }
// ---------- Kiosk „Corner Nook“ (1×1): Kiosk → mit Vordach → mit Lichterkette → Eckkiosk mit Fahne ----------
reg('kiosk', 1, 1, [70, 72, 76, 86], (m, v, lv) => {
  const col = pick(v, [P.tuerkis, P.koralle, P.senf, P.rosaD]), colD = mulc(col, 0.72), x0 = 2.5, x1 = 13.5, y0 = 2.5, y1 = 11, wh = [0, 11, 11, 12, 13][lv], pop = pick(v, [P.nPink, P.tuerkis, P.nPink, P.senf]);
  G(m, 0.5, 0.5, 15.5, 15.5, gTile(lin('#dccbaa'), lin('#c9b48e'), 2, 501));
  const wall = (o, u, vv, w, h) => { if (vv < 4) mVSid(col, 502, 1.5)(o, u, vv); else if (vv < 4.5) o.c = colD; else o.c = mulc(P.weiss, 0.94 + hash(Math.floor(u), Math.floor(vv), 503) * 0.05); if (vv < 0.5) o.c = mulc(colD, 0.8); o.sp = 0.12; };
  B(m, x0, y0, 0, x1, y1, wh, wall, 0);
  // Verkaufsluke mit Bonbongläsern und Heften, Theke aus Blech
  WIN(m, 'y', y1, 3.5, 4.5, 9, 5, { fr: P.weiss, light: 0.8, inner: (o, u, vv, w, h) => { const r = vv % 2.25; if (r < 0.5) { o.c = P.braunD; o.e = null; return; } const k = u % 1.5, i = Math.floor(u / 1.5) + Math.floor(vv / 2.25) * 5; if (k < 1 && r < 1.75) { const c = pick(i * 3 + (v | 0), [P.rot, P.gelb, P.rosa, P.gruen, P.orange, P.himmel, P.flieder]); o.c = r >= 1.25 ? mulc(P.weiss, 0.9) : c; o.e = E(o.c, 0.55); o.sp = 0.5; } } });
  B(m, 3, y1, 3.9, 14, y1 + 1.4, 4.5, o => { o.c = P.blech; o.sp = 0.5; }, o => { o.c = P.chrom; o.sp = 0.7; });
  // rechts: Zeitungs- und Heftständer an der Wand, kleines Fenster
  F(m, 'x', x1, 3.5, 10, 0.8, 8.4, (o, u, vv, w, h) => { const r = vv % 2.5, k = u % 1.6, i = Math.floor(u / 1.6) + Math.floor(vv / 2.5) * 4; if (u < 0.5 || u > w - 0.5 || r < 0.5) { o.c = mulc(P.braunD, r < 0.5 ? 0.9 : 1.1); return; } if (k < 0.3) { o.c = P.braunD; return; } const c = pick(i * 5 + 1, [P.rot, P.blau, P.gelb, P.weiss, P.gruen, P.rosa, P.orange]); o.c = r > 2 ? P.weiss : r > 1.5 ? mulc(c, 0.75) : c; if (r > 0.9 && r < 1.4 && k > 0.6 && k < 1.2) o.c = mixc(c, P.weiss, 0.6); }, 0.25);
  // Rückseite: Tür, Zeitungsbündel und Kisten; links: Eistafel
  DOOR(m, 'b', y0, 8.5, 3.6, 9, { col: colD, fr: P.weiss, glass: 1, lit: 0.6 });
  for (const [bx, bz] of [[3.4, 0], [3.4, 1.6], [6, 0]]) B(m, bx, 0.9, bz, bx + 2.2, 2.3, bz + 1.5, (o, u, vv) => { o.c = (vv % 0.5) < 0.25 && HD.on() ? mulc(P.weiss, 0.8) : P.weiss; if (Math.abs(u - 1.1) < 0.3) o.c = P.braun; }, (o, u, vv) => { o.c = Math.abs(u - 1.1) < 0.3 || Math.abs(vv - 0.7) < 0.3 ? P.braun : mulc(P.weiss, 0.96); });
  F(m, 'l', x0, 4, 9, 4.8, 9.8, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; if (e) { o.c = P.weiss; return; } o.c = P.himmel; const i = Math.floor((u - 0.5) / 1.4), j = Math.floor((vv - 0.5) / 2), k = (u - 0.5) % 1.4, r = (vv - 0.5) % 2; if (k > 0.3 && k < 1.1) { if (r > 1) o.c = pick(i + j * 3, [P.rosa, P.creme, P.braun, P.mint, P.gelb, P.rot]); else if (r > 0.3) o.c = P.brot; } }, 0.25);
  // Dachplatte mit farbigem Rand
  const rz = wh, rh = 3.5; B(m, 1.5, 1.5, rz, 14.5, 12.5, rz + rh, (o, u, vv) => { o.c = vv < 0.5 ? colD : vv >= 3 ? col : P.weiss; o.sp = 0.2; }, (o, u, vv) => { const e = u < 1 || vv < 1 || u > 12 || vv > 10; o.c = e ? col : mulc(P.weiss, 0.92 + H2(u, vv, 504) * 0.06); });
  // großer Lolli als Erkennungszeichen, daneben ein Leuchtkasten „NOOK“
  { const r = lv >= 3 ? 3.6 : 3, cz = rz + rh + 3.4 + r; TUBE(m, [8, 7, rz + rh], [8, 7, cz - r + 0.5], 0.4, P.weiss, 0.3); CYL(m, 8, 7, 1.4, rz + rh, rz + rh + 0.8, col);
    DISCY(m, 8, 7, cz, r, 1, (o, du, dv, d) => { const an = Math.atan2(dv, du), s = (((an + d * 1.5) / (Math.PI / 2)) % 2 + 2) % 2; o.c = d > r - 0.5 ? mulc(P.weiss, 0.96) : s < 1 ? pop : P.weiss; o.sp = 0.6; o.sh = 40; o.e = E(o.c, 0.18); }, o => { o.c = mulc(P.weiss, 0.9); o.sp = 0.5; }); m.sign = { X: 8, Y: 7, Z: cz, c: 'pink' }; m.light(8, 9, cz, 26, P.nPink, 0.5, 'neon'); }
  for (const f of 'yb') { const s = 'NOOK', Wt = ttw(m, s), pl = f === 'y' ? 12.5 : 1.5; Tt(m, f, pl, VA(f, 1.5, 14.5, Math.round(13 - Wt) / 2, Wt), rz + (m.K > 1 ? 0.5 : 1), s, colD, 0, 1.2); }
  for (const f of 'xl') { const s = 'NEWS', Wt = ttw(m, s), pl = f === 'x' ? 14.5 : 1.5; Tt(m, f, pl, VA(f, 1.5, 12.5, Math.round(11 - Wt) / 2, Wt), rz + (m.K > 1 ? 0.5 : 1), s, colD, 0, 1.2); }
  // Kaugummiautomat
  TUBE(m, [14.2, 14.2, 0], [14.2, 14.2, 3.2], 0.4, P.rot, 0.4); CYL(m, 14.2, 14.2, 0.9, 0, 0.5, P.rot); m.ell(14.2, 14.2, 4.5, 1.3, 1.3, 1.3, (o, t, p, X, Y, Z) => { const n = KORN(X * 3, Z * 3 + Y, 5); o.c = n > 0.66 ? P.gelb : n > 0.33 ? P.rot : P.blau; o.sp = 1; o.sh = 60; }); CYL(m, 14.2, 14.2, 0.7, 5.6, 6, P.rot);
  if (lv >= 2) {   // Vordach, Zeitungskasten, Blumen
    AWN(m, 'y', y1, 2.5, 13.5, wh - 0.4, 2.8, 1.3, col, P.weiss, 2);
    B(m, 1, 13, 0, 3, 14.6, 3.6, (o, u, vv, w, h, f) => { o.c = P.blau; o.sp = 0.4; if (f === 'y' && vv > 1.4 && vv < 3 && u > 0.4 && u < 1.6) { o.c = mulc(P.weiss, vv > 2.4 ? 1 : 0.85); } }, o => { o.c = mulc(P.blau, 1.2); });
    TUB(m, 1.7, 9.6, 2 + (v | 0), 1.1); }
  if (lv >= 3) {   // Lichterkette, Postkartenständer
    CHAIN(m, [1.5, 12.8, rz + 0.2], [14.5, 12.8, rz + 0.2], 1, 0); CHAIN(m, [14.8, 12.5, rz + 0.2], [14.8, 1.5, rz + 0.2], 1, 1); CHAIN(m, [1.2, 12.5, rz + 0.2], [1.2, 1.5, rz + 0.2], 1, 2); CHAIN(m, [1.5, 1.2, rz + 0.2], [14.5, 1.2, rz + 0.2], 1, 3);
    TUBE(m, [11, 14.6, 0], [11, 14.6, 6], 0.25, P.anthr); CYL(m, 11, 14.6, 1, 2.4, 5.6, (o, u, vv) => { o.c = (vv % 1.6) < 0.4 ? P.anthr : pick(Math.floor(u / 1.2) + Math.floor(vv / 1.6) * 3, [P.himmel, P.gelb, P.rosa, P.weiss, P.mint, P.orange]); }, P.anthr); }
  if (lv >= 4) {   // Seitenmarkise, Fahne, zweiter Kübel
    AWN(m, 'x', x1, 3, 10.5, wh - 0.4, 2.2, 1.2, col, P.weiss, 2); FLAG(m, 12.5, 3.5, rz + rh, 9, col, P.weiss); TUB(m, 14.3, 1.8, 4, 1); }
  m.light(8, 13.5, 8, 38, P.warm, 0.9, 'lamp'); m.door = [8 / 16, 15.5 / 16];
});
// ---------- Imbiss „Sizzle Shack“ (1×1): Imbissbude → mit Vordach → mit Sonnenschirm → Imbiss-Treff ----------
reg('snack', 1, 1, [80, 82, 84, 90], (m, v, lv) => {
  const col = pick(v, [P.rot, P.gelb, P.tuerkis, P.orange]), col2 = pick(v, [P.weiss, P.rot, P.weiss, P.braunD]), colD = mulc(col, 0.72), x0 = 2.5, x1 = 13.5, y0 = 2.5, y1 = 10.5, wh = 11.5;
  G(m, 0.5, 0.5, 15.5, 15.5, (o, u, vv, X, Y) => { gBet(511, 4)(o, u, vv, X, Y); if (Math.hypot(X - 8, Y - 13) < 2.2 && fbm(X * 0.5, Y * 0.5, 512, 2) > 0.5) o.c = mulc(o.c, 0.8); });
  const wall = (o, u, vv, w, h, f) => { if (vv < 4.5) mVSid(col, 513, 2)(o, u, vv); else if (vv < 5) { o.c = P.chrom; o.sp = 0.7; } else { o.c = mulc(P.weiss, ((u % 4) < 0.5 && HD.on() ? 0.86 : 0.96)); } if (vv < 0.5) o.c = mulc(colD, 0.8); if (f === 'b' || f === 'l') { /* hinten etwas Fett und Ruß */ if (vv > 8 && fbm(u * 0.4, vv * 0.3, 514, 2) > 0.62) o.c = mulc(o.c, 0.86); } };
  B(m, x0, y0, 0, x1, y1, wh, wall, 0);
  // Luke: unten der glühende Grill, darüber Würste an der Stange, rechts die Friteuse
  WIN(m, 'y', y1, 3.5, 5, 9, 5, { fr: P.blech, frsp: 0.5, light: 0.9, inner: (o, u, vv, w, h) => { if (vv < 1.2) { o.c = lin('#3a1606'); o.e = E(C.fire, 1.1 + hash(Math.floor(u * 2), 1, 3) * 0.9); } else if (vv > h - 1.8 && vv < h - 0.4 && u < w - 2.5 && (u % 1.5) >= 0.5 && (u % 1.5) < 1.2) { o.c = lin('#a84a2a'); o.e = E(lin('#a84a2a'), 0.5); } else if (u > w - 2.2 && vv < 2.8) { o.c = vv > 2 ? P.gelb : P.blech; o.e = E(o.c, 0.4); } } });
  B(m, 3, y1, 4.4, 14, y1 + 1.6, 5, o => { o.c = P.blech; o.sp = 0.5; }, o => { o.c = P.chrom; o.sp = 0.7; });
  for (const [x, c] of [[4.4, P.rot], [5.6, P.gelb]]) { CYL(m, x, y1 + 0.9, 0.45, 5, 6.4, o => { o.c = c; o.sp = 0.5; }); m.cone(x, y1 + 0.9, 0.4, 0.1, 6.4, 0.8, o => { o.c = c; }); }
  B(m, 11.4, y1 + 0.3, 5, 13.2, y1 + 1.3, 6.2, (o, u, vv) => { o.c = vv > 0.6 ? P.weiss : P.chrom; o.sp = 0.5; }, P.weiss);
  // rechts: Speisetafel; hinten: Tür, Gasflasche, Getränkekisten; links: Abluft
  F(m, 'x', x1, 3.5, 9.5, 5, 11.5, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e ? P.holzH : lin('#22262a'); }, 0.25);
  ['DOG', 'FRY'].forEach((s, i) => Tt(m, 'x', x1, VA('x', 3.5, 9.5, m.K > 1 ? 0.5 : 1, ttw(m, s)), m.K > 1 ? 8.5 - i * 3 : 9 - i * 3, s, i ? P.weiss : P.gelb, 0, 1.2));
  DOOR(m, 'b', y0, 4, 3.6, 9, { col: colD, fr: P.blech });
  CYL(m, 10.6, 1.4, 0.9, 0, 3.4, (o, u, vv) => { o.c = vv > 2.8 ? P.blechD : P.rot; o.sp = 0.4; }, P.blechD); CYL(m, 12.6, 1.5, 0.9, 0, 3.4, (o, u, vv) => { o.c = vv > 2.8 ? P.blechD : P.blech; o.sp = 0.4; }, P.blechD);
  B(m, 0.8, 4, 0, 2.3, 7, 1.6, (o, u, vv) => { o.c = (u % 1) < 0.4 ? mulc(P.gelb, 0.7) : P.gelb; }, (o, u, vv) => { o.c = ((u * 2) % 2 < 1) !== ((vv * 2) % 2 < 1) ? lin('#5a3a1c') : mulc(P.gelb, 0.8); });
  F(m, 'l', x0, 7.6, 10.1, 1.4, 3.6, (o, u, vv) => { o.c = (vv % 1) < 0.5 ? P.blechD : P.blech; o.sp = 0.4; }, 0.25);
  // SCHILD: zweite Speisetafel links (Drehung 2/3 zeigt nur Rück- und linke Seite) – die Abluft sitzt dafür unten
  F(m, 'l', x0, 3.3, 9.3, 5, 11.5, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e ? P.holzH : lin('#22262a'); }, 0.25);
  ['DOG', 'FRY'].forEach((s, i) => Tt(m, 'l', x0, VA('l', 3.3, 9.3, m.K > 1 ? 0.5 : 1, ttw(m, s)), m.K > 1 ? 8.5 - i * 3 : 9 - i * 3, s, i ? P.weiss : P.gelb, 0, 1.2));
  // Blech-Pultdach, Abzug mit Rauch
  SHED(m, 1.5, 1.5, 14.5, 13, wh + 0.6, wh + 3.6, (o, u, vv) => { const k = u % 2; o.c = mulc(col2, k < 0.5 ? 0.74 : 0.95 + hash(Math.floor(u / 2), Math.floor(vv / 5), 515) * 0.08); o.sp = 0.4; o.sh = 24; }, o => { o.c = colD; });
  TUBE(m, [12, 3.6, wh + 2.4], [12, 3.6, wh + 7.4], 0.6, P.blech, 0.6); CYL(m, 12, 3.6, 1, wh + 7.2, wh + 7.8, P.blechD); m.smoke.push([12, 3.6, wh + 8.6]);
  // Pommes-Tüte auf dem Dach
  { const s = lv >= 3 ? 1 : 0.85, bx = 7, by = 6.4, bz = wh + 2.2; m.cone(bx, by, 1.5 * s, 3.6 * s, bz, 7 * s, (o, t) => { o.c = Math.floor(((t % 6.2832) + 6.2832) % 6.2832 / 6.2832 * 8) % 2 ? P.rot : P.weiss; o.sp = 0.15; }); m.ell(bx, by, bz + 7 * s, 3.4 * s, 3.4 * s, 0.7, o => { o.c = mulc(P.gelb, 0.85); });
    [[-1.9, -0.6, 5.2], [0, -1.6, 6.6], [1.9, -0.4, 5], [-0.9, 0.9, 4.4], [1.1, 1.3, 5.6], [-2.2, 1.4, 3.6], [0.2, 0.2, 7.2]].forEach(([dx, dy, h], i) => m.tube([bx + dx * s, by + dy * s, bz + 6.2 * s], [bx + dx * 1.3 * s, by + dy * 1.3 * s, bz + (7 + h) * s], 0.7 * s, o => { o.c = mulc(P.gelb, 0.9 + (i % 3) * 0.08); o.e = E(P.gelb, 0.18); o.sp = 0.2; }));
    m.sign = { X: bx, Y: by, Z: bz + 8, c: 'yellow' }; m.light(bx, by + 2, bz + 9, 28, P.nGelb, 0.5, 'neon'); }
  STAND(m, 4.4, 14, P.weiss); BIN(m, 13.8, 14, col);
  if (lv >= 2) AWN(m, 'y', y1, 2.5, 13.5, wh - 0.6, 3, 1.4, col, P.weiss, 2);
  if (lv >= 3) { PARASOL(m, 4.4, 14, col, P.weiss, 10); CHAIN(m, [1.5, 13.3, wh - 0.6], [14.5, 13.3, wh - 0.6], 0.8, 0, [P.nGelb, P.nRot]); CHAIN(m, [14.8, 13, wh - 0.4], [14.8, 1.5, wh + 2.4], 0.8, 1, [P.nGelb, P.nRot]); }
  if (lv >= 4) {   // Treffpunkt: Leuchtschrift HOT, zweiter Stehtisch, Blumen
    for (const px0 of [3, 13]) TUBE(m, [px0, 11.6, wh + 1], [px0, 11.6, wh + 3], 0.3, P.anthr);
    B(m, 1.6, 11.2, wh + 2.6, 14.4, 12, wh + 9.6, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e ? P.nGelb : NAVY; if (e) o.e = E(P.nGelb, 1.5); }, o => { o.c = P.anthr; });
    const hin = !m.rec && (m.rot === 1 || m.rot === 2);   // SCHILD: von hinten verdeckt die Pommes-Tüte das Schild → zweites HOT-Schild an der hinteren Dachkante
    if (hin) { for (const px0 of [3, 13]) TUBE(m, [px0, 2.2, wh + 1], [px0, 2.2, wh + 5], 0.3, P.anthr); B(m, 1.6, 1.8, wh + 4.6, 14.4, 2.6, wh + 11.6, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e ? P.nGelb : NAVY; if (e) o.e = E(P.nGelb, 1.5); }, o => { o.c = P.anthr; }); T(m, 'b', 1.8, 8 - tw('HOT') / 2, wh + 5.6, 'HOT', P.nRot, { glow: 2.4 }); }
    for (const f of hin ? 'y' : 'yb') T(m, f, f === 'y' ? 12 : 11.2, 8 - tw('HOT') / 2, wh + 3.6, 'HOT', P.nRot, { glow: 2.4 }); m.light(8, 14, wh + 6, 30, P.nRot, 0.6, 'neon');
    STAND(m, 11.4, 14.4, P.weiss); TUB(m, 1.6, 1.8, 5, 1); }
  m.light(8, 13, 8, 40, P.warm, 1, 'lamp'); m.door = [8 / 16, 15.5 / 16];
});

// ---------- Café „Misty Mug“ (2×1): Café → mit Blumen → mit Gartentischen → Café-Salon ----------
// Bogenfenster: Glas mit Rundbogen, Sprosse in der Mitte, Fächer im Bogen
function ARCHWIN(m, f, pl, a, z, w, h, op) { op = op || {}; const t = px(m), r = w / 2, fr = op.fr || P.weiss, glow = op.glow || P.warm, lit = op.lit === undefined ? 1 : op.lit, sd = Math.floor(a * 7 + pl), fe = m.K > 2, sb = fe ? 0.2 : t / 2 + 1e-6;   // FEIN: schlanke Sprossen
  F(m, f, pl, a, a + w, z, z + h, (o, u, vv) => { const top = vv > h - r, d = top ? Math.hypot(u - r, vv - (h - r)) : 0; if (top && d > r + 0.2) { o.skip = true; return; }
    if (u < t - 1e-6 || u > w - t + 1e-6 || vv < t - 1e-6 || (top && d > r - t) || Math.abs(u - r) < sb || (vv >= h - r - (fe ? 0.2 : t / 2) && vv < h - r + (fe ? 0.2 : t / 2 + 1e-6))) { o.c = mulc(fr, vv < t ? 0.82 : 1); return; }
    if (top && m.K > 1 && Math.abs(Math.abs(u - r) - (vv - (h - r))) < (fe ? 0.15 : 0.3)) { o.c = fe ? mulc(fr, 0.9) : fr; return; }
    let c = mixc(GLU, GLO, Math.min(1, vv / h * 1.1)); const dg = (((u + vv) * 2 + sd) % 13 + 13) % 13; if (dg < 2) c = mixc(c, HIGL, 0.25); o.c = c; o.sp = 0.9; o.sh = 60; if (lit) o.e = E(glow, lit * (0.9 + hash(Math.floor(u), Math.floor(vv), sd) * 0.25));
    if (op.inner) op.inner(o, u, vv, w, h); }, 0.25);
  if (op.sill) F(m, f, PL(f, pl, 0.5), a - 0.5, a + w + 0.5, z - 1, z - 0.5, (o, u, vv) => { o.c = mulc(op.sill, vv > 0.2 ? 1.1 : 0.85); }, 0.3);
  if (op.box) { const q0 = FXY(f, pl, a - 0.3, 0.2), q1 = FXY(f, pl, a + w + 0.3, 1.4); B(m, Math.min(q0[0], q1[0]), Math.min(q0[1], q1[1]), z - 2.6, Math.max(q0[0], q1[0]), Math.max(q0[1], q1[1]), z - 1.2, P.braunD, 0); for (let k = 0.4; k < w; k += 1.1) { const q = FXY(f, pl, a + k, 0.8), c = pick(Math.floor(k * 3 + a), BLOOM); m.ell(q[0], q[1], z - 0.7, 0.8, 0.8, 0.8, (o, tt, pp) => { o.c = pp < 1.2 ? c : P.laub; o.noH = true; }); } }
  if (op.light) LIGHT(m, f, pl, a + r, z + h / 2, 4, 40, glow, op.light, 'win'); }
// große Tasse mit Untertasse und Henkel
function CUP(m, x, y, z, s, ac) { CYL(m, x, y, 5.4 * s, z, z + 0.8 * s, o => { o.c = P.weiss; o.sp = 0.6; o.sh = 40; }, (o, dx, dy) => { o.c = Math.hypot(dx, dy) > 4.4 * s ? ac : P.weiss; o.sp = 0.6; });
  CYL(m, x, y, 3.9 * s, z + 0.8 * s, z + 7 * s, (o, u, vv) => { o.c = (vv > 3.2 * s && vv < 4.6 * s) ? ac : P.weiss; o.sp = 0.7; o.sh = 40; o.e = E(P.weiss, 0.1); }, (o, dx, dy) => { const d = Math.hypot(dx, dy); o.c = d > 3.2 * s ? P.weiss : (Math.hypot(dx - 0.8, dy + 0.6) < 1.1 * s ? lin('#b88858') : lin('#4a2a14')); o.sp = 0.7; });
  m.poly([[x + 3.8 * s, y, z + 6.2 * s], [x + 6.2 * s, y, z + 5.8 * s], [x + 6.5 * s, y, z + 3.8 * s], [x + 3.9 * s, y, z + 2.6 * s]], 0.65 * s, o => { o.c = P.weiss; o.sp = 0.7; o.sh = 40; }); m.steam.push([x, y, z + 8.6 * s]); }
reg('cafe', 2, 1, [90, 90, 92, 104], (m, v, lv) => {
  const wc = pick(v, [P.rosa, P.mint, lin('#f2d48a'), P.himmel]), ac = pick(v, [P.koralle, P.tuerkis, P.orange, P.rosaD]), x0 = 2, x1 = 30, y0 = 1.2, y1 = 9.5, h1 = 14, up = lv === 4, wh = up ? 24 : h1, tc1 = lin('#c88a64'), tc2 = lin('#e0c8a0');
  G(m, 0.5, 0.5, 31.5, 15.5, (o, u, vv, X, Y) => { if (Y > y1) gTile(tc1, tc2, 2, 423)(o, u, vv, X, Y); else gKies(424)(o, u, vv, X, Y); });
  const wall = (o, u, vv, w, h, f) => { mPutz(wc, 421, mulc(wc, 0.68))(o, u, vv); if (vv >= h1 - 1 && vv < h1 + (up ? 0.5 : 0)) o.c = mulc(P.weiss, 0.97); if (up && vv > h - 1.5) o.c = mulc(P.weiss, (vv < h - 1 && Math.floor(u) % 2) ? 0.8 : 0.98); if (!up && vv > h - 1.5 && vv < h - 1 && Math.floor(u) % 2) o.c = mulc(P.weiss, 0.8); if (m.K > 1 && (u < 0.5 || u > w - 0.5)) o.c = mulc(P.weiss, 0.95); };
  B(m, x0, y0, 0, x1, y1, wh, wall, 0); FLAT(m, x0, y0, x1, y1, wh, 1.2, rKies(P.kies2, 422), o => { o.c = P.weiss; });
  // Front: Tür in der Mitte, links und rechts ein Bogenfenster
  const cur = (o, u, vv, w, h) => { if (vv < 2.2 && vv >= 0.5 && (u < 1.9 || u > w - 1.9) && u > 0.4 && u < w - 0.4) { o.c = mulc(P.weiss, (Math.floor(u * 2) % 2) ? 0.92 : 1); o.e = E(P.warm, 0.6); o.sp = 0.1; } };
  for (const a of [4, 21.5]) ARCHWIN(m, 'y', y1, a, 2.4, 6.5, 8, { fr: P.weiss, sill: lv >= 2 ? 0 : P.weiss, box: lv >= 2, inner: cur, light: a < 10 ? 0.9 : 0 });
  F(m, 'y', y1, 13.2, 18.8, 0, 11.2, (o, u, vv, w, h) => { const r = w / 2; if (vv > h - r && Math.hypot(u - r, vv - (h - r)) > r) { o.skip = true; return; } o.c = P.weiss; }, 0.2); DOOR(m, 'y', y1, 13.7, 4.6, 9.4, { col: ac, fr: P.weiss, glass: 2, mat: ac });
  F(m, 'y', y1, 13.9, 18.1, 9.4, 10.8, (o, u, vv, w, h) => { if (Math.hypot(u - w / 2, vv) > w / 2) { o.skip = true; return; } o.c = mixc(GLU, GLO, 0.7); o.e = E(P.warm, 0.9); o.sp = 0.9; if (m.K > 1 && Math.abs(u - w / 2) < 0.3) { o.c = P.weiss; o.e = null; } }, 0.35);
  // rechte Seite: Bogenfenster mit Markise; hinten: Lieferantentür, Kisten, kleines Küchenfenster; links: Fenster
  ARCHWIN(m, 'x', x1, 3, 2.6, 4.6, 7.4, { fr: P.weiss, lit: 0.6, sill: P.weiss }); AWN(m, 'x', x1, 2.4, 8.2, 12, 1.8, 1, ac, P.weiss, 1.5);
  DOOR(m, 'b', y0, 23, 4, 9, { col: mulc(ac, 0.8), fr: P.weiss, glass: 1, lit: 0.5 }); WIN(m, 'b', y0, 8, 5, 5, 4, { fr: P.weiss, mx: 2.5, lit: 0.9, sill: P.weiss }); WIN(m, 'b', y0, 15.5, 5, 3, 4, { fr: P.weiss, lit: 0.4, sill: P.weiss });
  ARCHWIN(m, 'l', x0, 3, 2.6, 4.6, 7.4, { fr: P.weiss, lit: 0.6, sill: P.weiss });
  // Schriftzug CAFE als Leuchtschrift, davor die Tasse auf dem Dach
  { const s = 'CAFE', sw = tw(s), sx = 19, bz = wh + 1.2; B(m, sx - 1.5, y1 - 1.6, bz, sx + sw + 1.5, y1 - 0.8, bz + 7, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e ? P.weiss : lin('#3a2018'); }, o => { o.c = P.weiss; });
    for (const f of 'yb') T(m, f, f === 'y' ? y1 - 0.8 : y1 - 1.6, sx, bz + 1, s, P.nPink, { glow: lv >= 3 ? 2.4 : 1.4, hot: 0.55 }); m.light(sx + sw / 2, y1 + 1.5, bz + 3, 30, P.nPink, lv >= 3 ? 0.6 : 0.35, 'neon');
    CUP(m, 9.5, 5.3, wh + 1, up ? 1 : 0.88, ac); m.sign = { X: 9.5, Y: 5.3, Z: wh + 5, c: 'white' }; }
  { const tc = mulc(wc, 0.42); if (m.K > 1) { Tt(m, 'b', y0, VA('b', x0, x1, (28 - ttw(m, 'MISTY MUG')) / 2, ttw(m, 'MISTY MUG')), 10.5, 'MISTY MUG', tc, 0, 1.0); Tt(m, 'y', y1, 7.25 - ttw(m, 'MISTY') / 2, 10.5, 'MISTY', tc, 0, 1.0); Tt(m, 'y', y1, 24.75 - ttw(m, 'MUG') / 2, 10.5, 'MUG', tc, 0, 1.0); } }
  B(m, 24, 3, wh, 26.4, 5.4, wh + 2.6, mKlink(P.klinker, P.klinker2, 427), (o, u, vv) => { o.c = u > 0.5 && u < 1.9 && vv > 0.5 && vv < 1.9 ? DARK : P.betonD; }); m.smoke.push([25.2, 4.2, wh + 3.6]);
  // Terrasse
  TABLE(m, 6.5, 13, ac, 'x');
  if (lv >= 2) { BED(m, 0.8, 1, 1.9, 9, 425, [P.rosa, P.weiss, P.rot]); BED(m, 30.3, 9.8, 31.4, 15, 426, [P.gelb, P.weiss, P.rosa]); TUB(m, 12, 11, 2); TUB(m, 20, 11, 4); TABLE(m, 25.5, 13, ac, 'x'); }
  if (lv >= 3) { PARASOL(m, 6.5, 13, ac, P.weiss, 9.4); PARASOL(m, 25.5, 13, ac, P.weiss, 9.4);
    B(m, 15, 13.6, 0, 17.4, 14.2, 3.8, (o, u, vv, w, h, f) => { o.c = lin('#22302a'); if (u < 0.3 || u > w - 0.3 || vv > h - 0.4) o.c = P.holzH; else if (vv > 1 && vv < 3.2 && Math.floor(vv * 2) % 2 && u > 0.5 && u < 2) o.c = P.weiss; }, P.holzH);
    CHAIN(m, [0.8, 15.2, 9], [15, 15.2, 9], 1.4, 0); CHAIN(m, [17, 15.2, 9], [31.2, 15.2, 9], 1.4, 1); for (const px0 of [0.8, 16, 31.2]) TUBE(m, [px0, 15.2, 0], [px0, 15.2, 9], 0.3, P.weiss, 0.3); }
  if (up) {   // Salon im Obergeschoss: drei Bogenfenster, Balkon mit Geländer, Laternen
    for (const a of [4.5, 13.2, 22]) ARCHWIN(m, 'y', y1, a, h1 + 2.4, 5.5, 7, { fr: P.weiss, lit: 1, inner: cur, light: a > 12 && a < 14 ? 0.7 : 0 });
    B(m, 11.5, y1, h1 + 0.4, 20.5, y1 + 2, h1 + 1, o => { o.c = mulc(P.weiss, 0.86); }, o => { o.c = mulc(wc, 0.8); });
    for (const f of 'yxl') { const pl = f === 'y' ? y1 + 2 : f === 'x' ? 20.5 : 11.5, a0 = f === 'y' ? 11.5 : y1, a1 = f === 'y' ? 20.5 : y1 + 2; F(m, f, pl, a0, a1, h1 + 1, h1 + 3.5, (o, u, vv, w, h) => { if (vv < h - 0.4 && (u % 1.5) >= 0.5) { o.skip = true; return; } o.c = P.anthr; o.sp = 0.4; }, 0.3); }
    for (const a of [5, 13.5, 22]) ARCHWIN(m, 'b', y0, a, h1 + 3, 4.5, 6, { fr: P.weiss, lit: 0.7 }); ARCHWIN(m, 'x', x1, 3, h1 + 3, 4.6, 6, { fr: P.weiss, lit: 0.7 }); ARCHWIN(m, 'l', x0, 3, h1 + 3, 4.6, 6, { fr: P.weiss, lit: 0.7 });
    LAMP(m, 1.4, 14.6, 8); LAMP(m, 30.6, 14.6, 8); }
  NEON(m, [[x0, y1 + 0.4, h1 - 0.4], [x1, y1 + 0.4, h1 - 0.4]], P.nPink, 0.3, lv >= 3 ? 3 : 1.6);
  m.light(16, 13, 9, 46, P.warm, 0.9, 'lamp'); m.light(16, 12, 12, 36, P.nPink, 0.4, 'neon'); m.door = [16 / 16, 13.5 / 16];
});

// ---------- Diner „Dot's Chrome Diner“ (3×2): Speisewagen → Chrom-Diner → Diner mit Jukebox → 24-Stunden-Diner ----------
// Tonnendach entlang X über y0..y1 (Scheitel um rise höher), Stirnseiten geschlossen
function BARREL(m, x0, x1, y0, y1, z, rise, mat, end) { const ym = (y0 + y1) / 2, r = (y1 - y0) / 2, n = Math.ceil(Math.PI * r / (m.K > 1 ? 0.22 : 0.4));
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI, Y = ym - Math.cos(a) * r, Z = z + Math.sin(a) * rise, ny = -Math.cos(a) * rise / r, nz = Math.sin(a) + 0.15; for (let X = x0; X <= x1 + 1e-6; X += m.h5) { const o = m.reset(); mat(o, X - x0, a / Math.PI, X, Y); o.bias = 0.2; m.put(X, Y, Z, 0, ny, nz); } }
  if (end) for (const f of 'xl') F(m, f, f === 'x' ? x1 : x0, y0, y1, z, z + rise, (o, u, vv, w) => { const k = (u - r) / r; if (vv > rise * Math.sqrt(Math.max(0, 1 - k * k)) + 0.2) { o.skip = true; return; } end(o, u, vv); }, 0.1); }
// Picknicktisch (Länge entlang X)
function PICNIC(m, x, y, c) { B(m, x, y + 1.4, 3, x + 6, y + 3.6, 3.5, mulc(c, 0.8), (o, u, vv) => { o.c = mulc(c, (Math.floor(vv / 0.75) % 2) ? 1.05 : 0.88); }); for (const dy of [0, 4]) B(m, x + 0.3, y + dy, 1.6, x + 5.7, y + dy + 1, 2, mulc(c, 0.75), mulc(c, 0.95)); for (const dx of [0.8, 4.8]) B(m, x + dx, y + 0.4, 0, x + dx + 0.4, y + 4.6, 1.6, mulc(c, 0.6), 0); for (const dx of [0.8, 4.8]) TUBE(m, [x + dx + 0.2, y + 2.5, 1.6], [x + dx + 0.2, y + 2.5, 3], 0.3, mulc(c, 0.6)); }
reg('diner', 3, 2, [60, 66, 70, 74], (m, v, lv) => {
  const W = 48, H = 32, rc = pick(v, [P.rot, P.tuerkis, P.nPink, P.rot]), nc = rc === P.tuerkis ? P.nCyan : P.nPink, CH = P.chrom, big = lv >= 2;
  const x0 = big ? 9 : 13, x1 = big ? 39 : 35, y0 = 5, y1 = big ? 15 : 13, wh = big ? 10.5 : 9.5, ym = (y0 + y1) / 2, r = (y1 - y0) / 2, dxx = 22;
  G(m, 0.5, 0.5, W - 0.5, H - 0.5, (o, u, vv, X, Y) => { if (Y > 22.5) { gAsph(4071)(o, u, vv, X, Y); if (Y > 23.5 && Y < 30.5 && X > 4 && X < 30 && (((X - 5) % 8) + 8) % 8 < (HD.on() ? 0.5 : 0.6)) o.c = mulc(P.weiss, 0.9); if (Y >= 22.5 && Y < 23) o.c = P.betonD; return; }
    if (big && Y > y1 && Y <= 22.5 && X > 4 && X < 44) { gTile(P.weiss, lv >= 3 ? lin('#26262c') : P.betonD, 2, 4072)(o, u, vv, X, Y); return; } if (!big && Y > y1 && Y <= 22.5) { gKies(4073)(o, u, vv, X, Y); return; } gLawn(4074)(o, u, vv, X, Y); });
  // Wagenkasten aus geripptem Chrom mit farbigen Bändern
  const body = (o, u, vv, w, h, f) => { const rib = (vv % 1) < 0.5; o.c = mulc(CH, rib ? 0.76 : 1); o.sp = 0.85; o.sh = 50; if (vv < 1.5) { o.c = P.anthr; o.sp = 0.2; } else if (vv < 2.5) { o.c = rc; o.sp = 0.5; } else if (vv > h - 2 && vv <= h - 1) { o.c = rc; o.sp = 0.5; if (lv >= 3) o.e = E(rc, 0.5); } };
  const roofM = (o, u, k, X, Y) => { o.c = mulc(CH, ((u % 4) < 0.5 ? 0.78 : 0.94) * (0.9 + 0.12 * Math.sin(k * Math.PI))); o.sp = 0.75; o.sh = 40; };
  const booths = (o, u, vv, w, h) => { const k = u % 4.5; if (vv < 1.5) { o.c = k < 2.6 ? rc : P.weiss; o.e = E(o.c, 0.5); } else if (vv < 2.8 && k > 3.1 && k < 4) { o.c = lin('#e8b48e'); o.e = E(o.c, 0.4); } else if (vv > h - 1.6 && vv < h - 0.6 && k > 1 && k < 1.8) { o.c = P.warm; o.e = E(P.warm, 1.4); } };
  if (!big) {   // Stufe 1: kleiner Speisewagen auf Rädern mit Treppchen
    B(m, x0, y0, 1.6, x1, y1, wh, (o, u, vv, w, h, f) => body(o, u, vv + 1.6, w, h + 1.6, f), 0); BARREL(m, x0, x1, y0, y1, wh, 2.2, roofM, o => { o.c = mulc(CH, 0.85); o.sp = 0.7; });
    for (const wx of [x0 + 3, x1 - 4.4]) for (const f of 'yb') F(m, f, f === 'y' ? y1 + 0.1 : y0 - 0.1, wx, wx + 3.4, 0, 3.2, (o, u, vv) => { const d = Math.hypot(u - 1.7, vv - 1.6); if (d > 1.7) { o.skip = true; return; } o.c = d < 0.7 ? CH : TYRE; if (d < 0.7) o.sp = 0.8; }, 0.2);
    WIN(m, 'y', y1, x0 + 1.5, 4.4, 7, 3.6, { fr: CH, frsp: 0.8, mx: 3.5, inner: booths, light: 0.8 }); WIN(m, 'y', y1, x1 - 8.5, 4.4, 7, 3.6, { fr: CH, frsp: 0.8, mx: 3.5, inner: booths });
    F(m, 'y', y1, dxx - 0.4, dxx + 4.4, 1.6, wh - 0.4, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv > h - 0.5; o.c = e ? CH : rc; o.sp = e ? 0.8 : 0.4; if (!e && vv > 3 && vv < h - 1.2 && u > 1.2 && u < w - 1.2) { o.c = mixc(GLU, GLO, 0.6); o.e = E(P.warm, 0.9); o.sp = 0.9; } if (!e && Math.abs(vv - 2.6) < 0.3 && u > w - 1.8 && u < w - 1) { o.c = CH; o.sp = 0.9; } }, 0.3);
    B(m, dxx, y1, 0, dxx + 4, y1 + 1.2, 1.6, P.blechD, P.blech); B(m, dxx, y1 + 1.2, 0, dxx + 4, y1 + 2.4, 0.8, P.blechD, P.blech);
    WIN(m, 'x', x1, y0 + 1.5, 4.4, 5, 3.6, { fr: CH, frsp: 0.8, lit: 0.8 }); WIN(m, 'l', x0, y0 + 1.5, 4.4, 5, 3.6, { fr: CH, frsp: 0.8, lit: 0.8 }); for (let k = 0; k < 3; k++) WIN(m, 'b', y0, x0 + 2 + k * 7, 5, 4, 3, { fr: CH, frsp: 0.8, lit: 0.6 });
    TUBE(m, [x1, ym, 2.4], [x1 + 3.4, ym, 1.4], 0.3, P.anthr); TUBE(m, [x1 + 3.4, ym, 0], [x1 + 3.4, ym, 1.4], 0.3, P.anthr);
    PICNIC(m, 5, 16.5, P.holzH); PICNIC(m, 37, 17, P.holzH); TREE(m, 42, 6, 0.8, 4075); BUSH(m, 5, 6, 2.2, 4076, P.weiss); BIN(m, 33.5, 15.2, rc);
    m.light(x0 + 7, y1 + 3, 6, 40, P.warm, 0.9, 'lamp');
  } else {   // ab Stufe 2: langer Chrom-Diner mit runden Enden
    B(m, x0, y0, 0, x1, y1, wh, body, 0); for (const cx of [x0, x1]) { CYL(m, cx, ym, r, 0, wh, (o, u, vv) => body(o, u, vv, 1, wh)); m.ell(cx, ym, wh, r, r, 2.4, (o, t, p) => { o.c = mulc(CH, 0.82 + 0.14 * Math.cos(p)); o.sp = 0.75; o.sh = 40; }, null, wh); }
    BARREL(m, x0, x1, y0, y1, wh, 2.4, roofM);
    WIN(m, 'y', y1, x0 + 0.5, 3.6, dxx - 1.5 - x0, 4.6, { fr: CH, frsp: 0.8, mx: 4.5, inner: booths, light: 0.9 });
    WIN(m, 'y', y1, dxx + 5.5, 3.6, x1 - dxx - 6, 4.6, { fr: CH, frsp: 0.8, mx: 4.5, light: 0.9, inner: lv >= 3 ? (o, u, vv, w, h) => { if (u > w - 4.8 && u < w - 1.2 && vv < 4) { const d = Math.hypot(u - (w - 3), vv - 2.4); o.c = vv > 2.4 && d < 1.2 ? P.nGelb : vv > 2.4 && d < 1.8 ? nc : P.braun; if (vv <= 2.4) o.c = vv > 1.2 && (Math.floor(u * 2) % 2) ? P.nCyan : P.braun; o.e = E(o.c, 1.5); } else booths(o, u, vv, w, h); } : booths });
    DOOR(m, 'y', y1, dxx, 4.2, 8.6, { col: rc, fr: CH, frsp: 0.8, glass: 2, mat: rc }); B(m, dxx - 1, y1, 8.8, dxx + 5.2, y1 + 2.6, 9.6, o => { o.c = CH; o.sp = 0.8; }, o => { o.c = rc; o.sp = 0.4; });
    for (let k = 0; k < 4; k++) WIN(m, 'b', y0, x0 + 1.5 + k * 7.2, 5, 4.4, 3, { fr: CH, frsp: 0.8, lit: 0.7 }); if (lv < 4) DOOR(m, 'b', y0, x1 - 5.5, 3.6, 8.4, { col: P.blechD, fr: CH, frsp: 0.8 });
    if (lv >= 3) { for (const [pl, f] of [[y1 + 0.4, 'y'], [y0 - 0.4, 'b']]) NEON(m, [[x0 - 1, pl, wh - 1.5], [x1 + 1, pl, wh - 1.5]], nc, 0.3, 2.6); m.light(24, y1 + 2, wh, 50, nc, 0.5, 'neon'); }
    if (lv === 4) {   // Küchen-Anbau hinten rechts mit Abzug
      const a0 = 29, a1 = 43, b0 = 1.5, b1 = y0 + 1.5, ah = wh + 3; B(m, a0, b0, 0, a1, b1, ah, (o, u, vv, w, h) => { mKlink(P.klinker, P.klinker2, 4077)(o, u, vv); if (vv > h - 1.2) o.c = P.betonD; }, 0); FLAT(m, a0, b0, a1, b1, ah, 0.8, rKies(P.kies2, 4078), P.betonD);
      CYL(m, a0 + 3, b0 + 2.4, 1.1, ah, ah + 4, o => { o.c = P.blech; o.sp = 0.6; }, o => { o.c = DARK; }); m.steam.push([a0 + 3, b0 + 2.4, ah + 5]); B(m, a1 - 5, b0 + 1.4, ah, a1 - 2, b0 + 3.6, ah + 1.8, (o, u, vv) => { o.c = mulc(P.blech, (vv % 1) < 0.5 ? 0.8 : 1); o.sp = 0.4; }, P.blech);
      WIN(m, 'x', a1, b0 + 0.8, 5, 3, 3.6, { fr: P.weiss, lit: 1 }); DOOR(m, 'b', b0, a0 + 2, 3.6, 8.4, { col: P.blechD, fr: P.betonD }); WIN(m, 'b', b0, a0 + 8, 5, 4, 3.6, { fr: P.weiss, lit: 1, mx: 2 }); BIN(m, a0 + 8.5, 0.9, P.zGruen); }
    for (const [cx2, cy2] of [[6, 19.5], [42, 19.5]]) TUB(m, cx2, cy2, 3, 1.3); BUSH(m, 4, 4.5, 2.4, 4076, P.weiss); if (lv < 4) TREE(m, 43, 6, 0.8, 4075);
    CAR(m, 6.2, 24.6, pick(v, [P.tuerkis, P.rot, P.creme, P.senf]), 'y', -1); if (lv >= 4) CAR(m, 14.2, 24.6, P.senf, 'y', -1);
    if (lv >= 3) { BENCH(m, 12, y1 + 0.3, 'x', rc, 'b'); LAMP(m, 45.5, 30.5, 9); } if (lv >= 4) LAMP(m, 2.5, 13, 9);
    m.light(16, y1 + 3, 6, 44, P.warm, 0.8, 'lamp'); m.light(33, y1 + 3, 6, 44, P.warm, 0.8, 'lamp');
  }
  // Dachschild, von beiden Seiten lesbar
  { const s = big ? "DOT'S DINER" : "DOT'S", sw = tw(s), sx = 24 - sw / 2, bz = wh + (big ? 2.2 : 2), glow = lv >= 3 ? 2.2 : lv === 2 ? 1.3 : 0.7; for (const px0 of [sx + 1, sx + sw - 1]) TUBE(m, [px0, ym, wh + 1], [px0, ym, bz], 0.35, P.anthr);
    B(m, sx - 1.5, ym - 0.4, bz, sx + sw + 1.5, ym + 0.4, bz + 7, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e ? CH : NAVY; if (e) o.sp = 0.8; }, o => { o.c = CH; o.sp = 0.8; });
    for (const f of 'yb') { const pl = f === 'y' ? ym + 0.4 : ym - 0.4; if (big) { T(m, f, pl, VA(f, sx, sx + sw, 0, tw("DOT'S")), bz + 1, "DOT'S", nc, { glow }); T(m, f, pl, VA(f, sx, sx + sw, tw("DOT'S") + 3, tw('DINER')), bz + 1, 'DINER', P.nCyan, { glow }); } else T(m, f, pl, sx, bz + 1, s, nc, { glow }); }
    m.light(24, ym + 3, bz + 3, 34, nc, lv >= 3 ? 0.6 : 0.3, 'neon'); m.sign = { X: 24, Y: ym, Z: bz + 3.5, c: 'pink' }; }
  if (lv >= 3) {   // EAT-Mast links an der Straße (quer, von beiden Seiten lesbar); Stufe 4: darüber die 24
    const ex = 2.5, e0 = 17, e1 = 31, bz = 10; for (const py of [e0 + 2, e1 - 2]) TUBE(m, [ex, py, 0], [ex, py, bz], 0.4, P.anthr, 0.4);
    B(m, ex - 0.4, e0, bz, ex + 0.4, e1, bz + 7, (o, u, vv, w, h, f) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e ? P.nGelb : NAVY; if (e && (f === 'x' || f === 'l')) o.e = E(P.nGelb, 1.6); }, P.anthr);
    for (const f of 'xl') T(m, f, f === 'x' ? ex + 0.4 : ex - 0.4, e0 + 1.5, bz + 1, 'EAT', P.nRot, { glow: 2.4 });
    if (lv === 4) { B(m, ex - 0.4, e0 + 2.5, bz + 7, ex + 0.4, e1 - 2.5, bz + 14, (o, u, vv, w, h, f) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e ? nc : NAVY; if (e && (f === 'x' || f === 'l')) o.e = E(nc, 1.6); }, P.anthr); for (const f of 'xl') T(m, f, f === 'x' ? ex + 0.4 : ex - 0.4, 24 - tw('24') / 2, bz + 8, '24', P.nGelb, { glow: 2.4 }); }
    m.light(ex + 3, 24, bz + 4, 34, P.nRot, 0.6, 'neon'); }
  m.door = big ? [24.1 / 16, 19 / 16] : [24 / 16, 35.2 / 16];
});

// ---------- Kino „Starlight“ (3×2): Autokino → Kino → Doppelkino → Multiplex ----------
// Lattenzaun als dünner Kasten (von beiden Seiten gleich)
function FENCE(m, x0, y0, x1, y1, h, col) { const hor = Math.abs(x1 - x0) > Math.abs(y1 - y0); B(m, x0, y0, 0, hor ? x1 : x0 + 0.5, hor ? y0 + 0.5 : y1, h, (o, u, vv, w, hh, f) => { const long = hor ? (f === 'y' || f === 'b') : (f === 'x' || f === 'l'); if (long) { const k = u % 2; if (k >= 1.5 && !(vv >= 1 && vv < 1.5) && !(vv >= hh - 1.5 && vv < hh - 1)) { o.skip = true; return; } o.c = mulc(col, k >= 1.5 ? 0.7 : 0.9 + hash(Math.floor(u / 2), 1, 77) * 0.2); } else o.c = mulc(col, 0.8); o.noH = true; }, 0); }
// Leinwand-Bild: Sonnenuntergang über dem Tal im Synthwave-Stil
const filmSunset = (o, u, vv, w, h) => { const k = vv / h; let c = k > 0.42 ? mixc(lin('#ff8a3a'), lin('#4a2a8e'), Math.min(1, (k - 0.42) / 0.5)) : lin('#2a1840'); const d = Math.hypot(u - w * 0.5, vv - h * 0.42); if (d < h * 0.3 && k > 0.42) c = ((vv - h * 0.42) % 1.5) < 0.5 && k < 0.6 ? lin('#ff4f8a') : lin('#ffe34f');
  const mh = h * (0.3 + 0.2 * Math.abs(Math.sin(u * 0.37 + 1)) + 0.08 * Math.sin(u * 1.3)); if (vv < mh && (u < w * 0.36 || u > w * 0.64)) c = lin('#2a1840'); if (k <= 0.42 && ((Math.abs(u - w / 2) * (0.5 + (0.42 - k) * 4)) % 3) < 0.5) c = lin('#ff4fa6'); if (k <= 0.42 && ((vv * vv * 0.5) % 2) < 0.4) c = lin('#ff4fa6');
  if (k > 0.75 && KORN(u * 2, vv * 2, 1110) > 0.95) c = P.weiss; o.c = c; o.e = E(c, 0.6); };
// Filmplakat k (4 breit, 6 hoch, Goldrahmen)
const posterArt = k => (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; if (e) { o.c = P.gold; o.sp = 0.6; return; } const x = u - w / 2, y = vv - h / 2; let c;
  if (k === 0) { c = vv > h * 0.45 ? mixc(lin('#ff8a3a'), lin('#5a2a8a'), (vv / h - 0.45) * 1.8) : lin('#1c1430'); if (Math.hypot(x, y - 0.6) < 1) c = P.nGelb; }
  else if (k === 1) { c = lin('#101838'); if (Math.hypot(x + 0.4, y - 0.8) < 1.1) c = lin('#5ad0e0'); else if (Math.abs(y - 0.8 + x * 0.3) < 0.3 && Math.abs(x + 0.4) < 1.9) c = P.nGelb; else if (KORN(u * 2, vv * 2, 7) > 0.9) c = P.weiss; }
  else if (k === 2) { c = lin('#c8342c'); const hx = Math.abs(x), hy = y - 0.5; if ((hx - 0.5) ** 2 + (hy - 0.5) ** 2 < 0.5 || (hy <= 0.5 && hy > -1.2 && hx < 1 + (hy - 0.5) * 0.6)) c = P.rosa; }
  else { c = lin('#16301e'); if (Math.abs(y - 0.8) < 0.3 && Math.abs(Math.abs(x) - 0.7) < 0.35) c = P.nGruen; else if (vv < 2 && (u * 2 % 2) < 1) c = lin('#0c1a10'); }
  if (vv < 1.5 && vv >= 1 && Math.abs(x) < 1.2) c = P.weiss; o.c = c; o.e = E(c, 0.4); };
// Leuchtkasten mit Glühbirnen-Rand: lines = Filmtitel (winzige Schrift)
function MARQUEE(m, x0, y0, x1, y1, z0, lines, rc) { const h = lines.length * 3 + 2; B(m, x0, y0, z0, x1, y1, z0 + h, (o, u, vv, w, hh, f) => { if (f === 'b') { o.c = P.weiss; return; } if (vv < 1 || vv > hh - 1) { o.c = rc; if (((u + 0.25) % 1.5) < 0.5 || (m.K === 1 && Math.floor(u) % 2)) { o.c = mixc(P.nGelb, W1, 0.4); o.e = E(P.nGelb, 2.2); } return; } o.c = P.weiss; o.e = E(P.warm, 0.8); }, o => { o.c = mulc(rc, 0.8); });
  for (const f of 'yxl') lines.forEach((s, i) => { const lo = f === 'y' ? x0 : y0, hi = f === 'y' ? x1 : y1, Wt = ttw(m, s); if (Wt > hi - lo - 0.5) return; Tt(m, f, f === 'y' ? y1 : f === 'x' ? x1 : x0, VA(f, lo, hi, Math.round((hi - lo - Wt)) / 2, Wt), z0 + h - 1 - (i + 1) * 3 + (m.K > 1 ? 0.5 : 1), s, DARK, 0, 1.2); }); }
function STAR5(o, du, dv, r) { const an = Math.atan2(dv, du) - Math.PI / 2, d = Math.hypot(du, dv), seg = Math.PI * 0.4, a = ((an % seg) + seg) % seg - seg / 2, ri = r * 0.42, t = Math.abs(a) / (seg / 2), lim = (r * ri * Math.sin(seg / 2)) / (ri * Math.sin(Math.abs(a)) + r * Math.sin(seg / 2 - Math.abs(a))); return d <= lim; }
reg('cine', 3, 2, [80, 92, 100, 112], (m, v, lv) => {
  const W = 48, H = 32, rc = pick(v, [P.rot, lin('#7a2a8a'), P.rot, P.tuerkisD]), wc = P.creme, T1 = 'NEON SKY', T2 = 'ROBO PAL';
  if (lv === 1) {   // Autokino: Leinwand, Autos mit Lautsprecher-Pfosten, Kassenhäuschen, Schranke
    G(m, 0.5, 0.5, W - 0.5, H - 0.5, (o, u, vv, X, Y) => { gAsph(1101)(o, u, vv, X, Y); if (Y < 7.5) gKies(1102)(o, u, vv, X, Y); for (const r of [13.5, 22.5]) { const d = Math.hypot(X - 21, Y - r + 40) - 40; if (Math.abs(d) < 0.4 && X > 3 && X < 39) o.c = mulc(P.weiss, 0.85); } });
    FENCE(m, 0.8, 0.8, 47.2, 0.8, 4, P.braun); FENCE(m, 0.8, 0.8, 0.8, 31.2, 4, P.braun); FENCE(m, 46.7, 0.8, 46.7, 17, 4, P.braun);
    const sx0 = 3, sx1 = 39, sy = 2.6, sz0 = 7, sz1 = 23; for (const px0 of [5, 21, 37]) { TUBE(m, [px0, sy - 0.2, 0], [px0, sy - 0.2, sz0], 0.6, P.blechD, 0.3); TUBE(m, [px0, sy - 0.6, 0], [px0, sy - 2, sz0 + 6], 0.4, P.blechD, 0.3); }
    B(m, sx0, sy - 0.6, sz0, sx1, sy + 0.6, sz1, (o, u, vv, w, h, f) => { if (f === 'y') { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; if (e) { o.c = P.weiss; return; } filmSunset(o, u - 0.5, vv - 0.5, w - 1, h - 1); return; }
      if (f === 'b') { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e ? P.blechD : mulc(NAVY, (u % 6) < 0.5 || (vv % 5) < 0.5 ? 1.5 : 1); return; } o.c = P.anthr; }, o => { o.c = P.anthr; });
    T(m, 'b', sy - 0.6, VA('b', sx0, sx1, (36 - tw('STARLIGHT')) / 2, tw('STARLIGHT')), sz0 + 9, 'STARLIGHT', P.nGelb, { glow: 2 }); T(m, 'b', sy - 0.6, VA('b', sx0, sx1, (36 - tw('DRIVE-IN')) / 2, tw('DRIVE-IN')), sz0 + 2, 'DRIVE-IN', P.nCyan, { glow: 2 });
    m.light(21, 8, 15, 70, lin('#ffb0a0'), 0.9, 'neon'); m.light(21, -2, 15, 40, P.nGelb, 0.5, 'neon');
    for (const [cx2, cy2, c] of [[6, 9.5, P.rot], [15, 10.3, P.senf], [24, 10.3, P.blau], [33, 9.5, P.weiss], [10.5, 19, P.mint], [28.5, 19, lin('#c0392b')]]) { CAR(m, cx2, cy2, c, 'y', -1); TUBE(m, [cx2 - 1.6, cy2 + 2, 0], [cx2 - 1.6, cy2 + 2, 4], 0.25, P.blechD); B(m, cx2 - 2.2, cy2 + 1.6, 4, cx2 - 1, cy2 + 2.4, 5.2, P.blech, P.blechD); }
    // Vorführ-Häuschen und Kasse mit Imbiss
    B(m, 18.5, 26.5, 0, 24.5, 30.5, 6.5, (o, u, vv, w, h, f) => { mVSid(P.creme, 1103, 1.5)(o, u, vv); if (f === 'b' && vv > 3.5 && vv < 5.5 && Math.abs(u - w / 2) < 1.2) { o.c = P.kalt; o.e = E(P.kalt, 2.4); } if (f === 'y' && u > 2 && u < 4.4 && vv < 5.4) o.c = vv > 2.4 && vv < 3 && u > 3.6 ? P.gold : P.braunD; }, o => { o.c = P.blechD; }); m.light(21.5, 25, 5, 24, P.kalt, 0.6, 'lamp');
    const bx0 = 39.5, bx1 = 46.5, by0 = 19, by1 = 27; B(m, bx0, by0, 0, bx1, by1, 8.5, (o, u, vv, w, h) => { mVSid(rc, 1111, 1.5)(o, u, vv); if (vv > h - 1) o.c = P.weiss; }, 0); FLAT(m, bx0, by0, bx1, by1, 8.5, 0.8, rKies(P.kies2, 1112), P.weiss);
    WIN(m, 'y', by1, bx0 + 1, 3.2, 5, 3.6, { fr: P.weiss, light: 0.8, inner: (o, u, vv) => { if (vv < 1.2) { o.c = pick(Math.floor(u / 0.8), [P.gelb, P.rot, P.weiss]); o.e = E(o.c, 0.6); } } }); AWN(m, 'y', by1, bx0, bx1, 8.4, 2.2, 1, rc, P.weiss, 1.5); WIN(m, 'l', bx0, by0 + 1.5, 3.2, 4, 3.6, { fr: P.weiss, lit: 0.9 }); DOOR(m, 'b', by0, bx0 + 2, 3.4, 7.4, { col: mulc(rc, 0.7), fr: P.weiss });
    for (const f of 'y') { const s = 'TICKETS', Wt = ttw(m, s); (HD.ruhe ? (mm, ff, pp, aa, zz, ss, cc) => ZEICHEN(mm, ff, pp, bx0, bx0 + 7, 0.5, ss, cc, 0, 1.2) : Tt)(m, f, by1, bx0 + (7 - Wt) / 2, m.K > 1 ? 0.5 : 1, s, P.weiss, 0, 1.2); }
    // Popcorn-Becher auf dem Dach
    m.cone(43, 23, 1.3, 1.9, 9.3, 3.6, (o, t) => { o.c = Math.floor(((t % 6.2832) + 6.2832) % 6.2832 / 6.2832 * 8) % 2 ? P.rot : P.weiss; }); m.ell(43, 23, 13.4, 2.1, 2.1, 1.5, (o, t, p, X, Y, Z) => { const n = KORN(X * 2, Y * 2 + Z * 2, 1113); o.c = mulc(n > 0.7 ? P.gelb : P.creme, 0.9 + n * 0.15); o.e = E(P.warm, 0.15); });
    // Schranke an der Einfahrt
    TUBE(m, [35.5, 30.5, 0], [35.5, 30.5, 3.4], 0.5, P.weiss, 0.3); for (let t = 0; t <= 9; t += m.h5) for (const dz of [0, 0.5]) { const o = m.reset(); o.c = Math.floor(t / 1.5) % 2 ? P.rot : P.weiss; o.fine = m.K > 1; o.noH = true; m.put(35.5 + t, 30.5, 3 + dz, 0, 0.6, 0.6); m.reset(); m.o.c = Math.floor(t / 1.5) % 2 ? P.rot : P.weiss; m.o.fine = m.K > 1; m.o.noH = true; m.put(35.5 + t, 30.5, 3 + dz, 0, -0.6, 0.6); }
    LAMP(m, 37, 28.5, 9); m.light(43, 28.5, 6, 36, P.warm, 0.8, 'lamp'); m.sign = { X: 21, Y: 3.4, Z: 15, c: 'cyan' }; m.door = [40 / 16, 35.2 / 16]; return; }
  // ---------- Kino-Gebäude (ab Stufe 2) ----------
  const x0 = 3, x1 = lv === 2 ? 39 : 45, y0 = 3, y1 = 17, wh = lv === 4 ? 24 : lv === 3 ? 17 : 16, dx = 14, bw = x1 - x0;
  G(m, 0.5, 0.5, W - 0.5, H - 0.5, (o, u, vv, X, Y) => { if (Y > 22 && X > 21) { gAsph(1101)(o, u, vv, X, Y); if (Y > 23 && X > 24 && (((X - 25) % 7) + 7) % 7 < 0.5 && X < 47) o.c = mulc(P.weiss, 0.88); } else if (Y > y1) gTile(lin('#d6cdb8'), lin('#c4b9a2'), 3, 1104)(o, u, vv, X, Y); else gKies(1102)(o, u, vv, X, Y);
    if (X >= dx - 2 && X <= dx + 2 && Y > y1) { o.c = mulc(rc, 0.85 + (Math.floor(Y) % 2) * 0.1); if (X < dx - 1.5 || X > dx + 1.5) o.c = mulc(P.gold, 0.9); } });
  const wall = (o, u, vv, w, h, f) => { mPutz(wc, 1105, mulc(rc, 0.75))(o, u, vv); if (vv > h - 3) { o.c = vv > h - 1 ? P.weiss : (vv > h - 2.2 && vv <= h - 1.6) ? P.gold : rc; o.sp = 0.2; } else if ((f === 'y' || f === 'b') && vv > 2 && ((u + 1) % 8) < 1) o.c = mulc(wc, 0.86); if (lv === 4 && vv > 14.5 && vv < 15.5) o.c = rc; };
  B(m, x0, y0, 0, x1, y1, wh, wall, 0); FLAT(m, x0, y0, x1, y1, wh, 1, rKies(P.kies2, 1106), P.weiss);
  // Eingang: Doppeltür aus Glas, Kassenfenster, Plakatkästen
  DOOR(m, 'y', y1, dx - 3.5, 7, 9, { col: rc, fr: P.gold, frsp: 0.6, glass: 2, dbl: 1 });
  WIN(m, 'y', y1, x0 + 2, 3.4, 4.2, 4.6, { fr: P.gold, frsp: 0.6, light: 0.6, inner: (o, u, vv, w, h) => { if (vv < 1.4 && Math.abs(u - w / 2) < 1) { o.c = lin('#e8b48e'); o.e = E(o.c, 0.5); } else if (vv < 2.4 && vv >= 1.4 && Math.abs(u - w / 2) < 0.6) { o.c = P.braunD; o.e = null; } } });
  const np = lv >= 3 ? 4 : 2; for (let k = 0; k < np; k++) { const pa = dx + 6.5 + k * 5.2; F(m, 'y', y1, pa, pa + 4, 2.6, 8.6, posterArt((k + (v | 0)) & 3), 0.25); }
  // Vordach mit Leuchtkasten
  MARQUEE(m, dx - 6, y1, dx + 6.5, y1 + 4.5, 9.6, lv >= 3 ? [T1, T2] : [T1], rc); m.light(dx, y1 + 6, 8, 40, P.warm, 0.9, 'lamp');
  // Seiten und Rückseite: Notausgänge, Lüftung, eine alte Plakatwand
  DOOR(m, 'x', x1, 6, 4, 9, { col: mulc(rc, 0.7), fr: P.betonD }); F(m, 'x', x1, 7.4, 8.6, 9.6, 10.6, o => { o.c = P.nGruen; o.e = E(P.nGruen, 1.2); }, 0.3);
  DOOR(m, 'b', y0, x0 + 4, 4, 9, { col: mulc(rc, 0.7), fr: P.betonD }); DOOR(m, 'b', y0, x1 - 8, 4, 9, { col: mulc(rc, 0.7), fr: P.betonD }); for (const a of [x0 + 5.4, x1 - 6.6]) F(m, 'b', y0, a, a + 1.2, 9.6, 10.6, o => { o.c = P.nGruen; o.e = E(P.nGruen, 1.2); }, 0.3);
  F(m, 'b', y0, x0 + 12, x0 + 22, 3, 11, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; if (e) { o.c = P.holzM; return; } filmSunset(o, u - 0.5, vv - 0.5, w - 1, h - 1); o.c = mulc(o.c, 0.8); o.e = null; }, 0.25);
  B(m, x1 - 10, y0 + 2, wh, x1 - 5, y0 + 6, wh + 2.4, (o, u, vv) => { o.c = mulc(P.blech, (vv % 1) < 0.5 ? 0.8 : 1); o.sp = 0.4; }, (o, u, vv) => { const d = Math.hypot(u - 2.5, vv - 2); o.c = d < 1.4 ? (d < 0.3 ? P.blech : DARK) : P.blech; o.sp = 0.4; });
  DOOR(m, 'l', x0, 6, 4, 9, { col: mulc(rc, 0.7), fr: P.betonD });
  // Dachschild STARLIGHT mit Stern, von beiden Seiten lesbar
  { const s = 'STARLIGHT', sw = tw(s), sx = x0 + 1.5 + (lv === 2 ? 0 : 3), bz = wh + 1.6, yb = y1 - 2.4, glow = lv >= 3 ? 2.4 : 1.5; for (const px0 of [sx + 2, sx + sw / 2, sx + sw - 2]) TUBE(m, [px0, yb + 0.4, wh], [px0, yb + 0.4, bz], 0.35, P.anthr);
    B(m, sx - 1.5, yb, bz, sx + sw + 1.5, yb + 0.8, bz + 7, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e ? P.gold : NAVY; if (e) o.sp = 0.6; }, o => { o.c = P.gold; });
    for (const f of 'yb') T(m, f, f === 'y' ? yb + 0.8 : yb, sx, bz + 1, s, P.nGelb, { glow });
    if (lv >= 3) { const r = 3.6, cx = sx + sw / 2, cz = bz + 7 + r - 0.6; for (const f of 'yb') F(m, f, f === 'y' ? yb + 0.8 : yb, cx - r, cx + r, cz - r, cz + r, (o, u, vv) => { if (!STAR5(o, u - r, vv - r, r)) { o.skip = true; return; } o.c = mixc(P.nCyan, W1, 0.45); o.e = E(P.nCyan, glow); }, 0.3); TOP(m, cx - r, yb, cx + r, yb + 0.8, bz + 7, P.gold); }
    m.light(sx + sw / 2, yb + 3, bz + 3, 40, P.nGelb, lv >= 3 ? 0.7 : 0.4, 'neon'); m.sign = { X: sx + sw / 2, Y: yb, Z: bz + 3.5, c: 'yellow' }; }
  if (lv >= 3) {   // Neonröhren an der Attika, senkrechtes Leuchtschild an der Ecke
    for (const [pl, f] of [[y1 + 0.4, 'y']]) NEON(m, [[x0, pl, wh - 2.8], [x1, pl, wh - 2.8]], P.nRot, 0.3, 2.6); NEON(m, [[x1 + 0.4, y0, wh - 2.8], [x1 + 0.4, y1, wh - 2.8]], P.nRot, 0.3, 2.6);
    const fx = x1 - 3, fz0 = 9.5, fz1 = fz0 + 4 * 6 + 1.5; B(m, fx, y1, fz0, fx + 0.8, y1 + 5, fz1, (o, u, vv, w, h, f) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = (f === 'y' || f === 'b') ? rc : e ? P.nGelb : NAVY; if (e && (f === 'x' || f === 'l')) o.e = E(P.nGelb, 1.4); }, o => { o.c = rc; });
    for (const f of 'xl') 'STAR'.split('').forEach((ch, i) => T(m, f, f === 'x' ? fx + 0.8 : fx, y1 + 1, fz1 - 1 - (i + 1) * 6 + 0.5, ch, P.nCyan, { glow: 2.4 })); m.light(fx + 3, y1 + 3, fz0 + 12, 30, P.nCyan, 0.5, 'neon'); }
  if (lv === 4) {   // Multiplex: Glasband des Foyers, Scheinwerfer, Absperr-Kordeln
    for (let a = x0 + 2; a + 5 <= x1 - 1; a += 6) WIN(m, 'y', y1, a, 16.5, 5, 4.5, { fr: P.gold, frsp: 0.6, mx: 2.5, lit: 1.2 }); for (let a = y0 + 2; a + 4 <= y1 - 1; a += 6) WIN(m, 'x', x1, a, 16.5, 4, 4.5, { fr: P.gold, frsp: 0.6, lit: 1 });
    for (const [sx2, dxx] of [[x0 + 5, -3], [x1 - 13, 3]]) { CYL(m, sx2, 8, 1.3, wh, wh + 1.8, P.blechD, DARK); m.tube([sx2, 8, wh + 1.8], [sx2 + dxx, 8, wh + 13], 0.5, o => { o.c = P.weiss; o.e = E(P.kalt, 1.6); o.noH = true; }); }
    for (const py of [20, 24.5, 29]) for (const px0 of [dx - 2.6, dx + 2.6]) { TUBE(m, [px0, py, 0], [px0, py, 2.8], 0.25, P.gold, 0.7); } for (const px0 of [dx - 2.6, dx + 2.6]) m.tube([px0, 20, 2.4], [px0, 29, 2.4], 0.2, o => { o.c = rc; o.noH = true; }); }
  // Vorplatz: Auto(s), Hecke, Laternen, Fahrradständer
  CAR(m, 26.2, 23.8, P.blau, 'y', -1); if (lv >= 3) CAR(m, 33.2, 23.8, P.senf, 'y', -1); if (lv === 4) CAR(m, 40.2, 23.8, lin('#c0392b'), 'y', -1);
  HEDGE(m, 1, 30, dx - 3.5, 31.4, 2.6, 1107); HEDGE(m, dx + 3.5, 30, 22, 31.4, 2.6, 1108); LAMP(m, dx - 4.5, 28.6, 9); LAMP(m, dx + 4.5, 28.6, 9);
  TUBE(m, [3, 21, 1.8], [8, 21, 1.8], 0.25, P.chrom, 0.6); for (const px0 of [3, 8]) TUBE(m, [px0, 21, 0], [px0, 21, 1.8], 0.25, P.chrom, 0.6); BIKE(m, 3.6, 22, P.rot, 'x'); if (lv >= 3) BIKE(m, 4.2, 23.6, P.blau, 'x');
  m.door = [dx / 16, 35.2 / 16];
}, 1);

// ---------- Bowling „Strike Valley“ (3×2): Kegelbahn → Bowlingbahn → Bowling-Center → Bowling-Palast ----------
// Satteldach, First entlang X, beide Giebel und beide Traufen gezeichnet
function GABLE(m, x0, y0, x1, y1, zb, rise, ov, mat, gab, trim) { const ym = (y0 + y1) / 2, hw = (y1 - y0) / 2, s = rise / hw, L = Math.sqrt(1 + s * s), dS = m.K > 1 ? 0.25 : 0.5; trim = trim || lin('#e6dcc2');
  for (let Y = y0 - ov; Y <= y1 + ov + 1e-6; Y += dS) { const Z = zb + rise * (1 - Math.abs(Y - ym) / hw), fr = Y >= ym; for (let X = x0 - ov; X <= x1 + ov + 1e-6; X += m.h5) { const o = m.reset(); mat(o, Math.abs(Y - ym) * L, X - x0 + ov, X, Y); o.bias = 0.3; if (Y < y0 || Y > y1 || X < x0 || X > x1) o.noH = true; m.put(X, Y, Z, 0, fr ? s : -s, 1); }
    for (const [f, X] of [['x', x1 + ov], ['l', x0 - ov]]) if (vis(m, f)) for (let t = 0.5; t <= 1.5; t += m.h5) { const o = m.reset(); o.c = mulc(trim, t > 1 ? 0.8 : 1); o.bias = 0.3; o.fine = m.K > 1; o.noH = true; m.put(X, Y, Z - t, NRM[f][0], 0, 0.2); } }
  const ze = zb - rise * ov / hw; for (const [f, Y] of [['y', y1 + ov], ['b', y0 - ov]]) F(m, f, Y, x0 - ov, x1 + ov, ze - 1.5, ze - 0.5, (o, u, vv) => { o.c = vv > 0.4 ? lin('#c4cace') : lin('#8e989e'); o.sp = 0.4; o.noH = true; }, 0.3);
  for (const f of 'xl') F(m, f, f === 'x' ? x1 : x0, y0, y1, zb, zb + rise, (o, u, vv, w) => { if (vv > rise * (1 - Math.abs(u - hw) / hw) + 0.01) { o.skip = true; return; } gab(o, u, vv + 99); });
  for (let X = x0 - ov; X <= x1 + ov; X += m.h5) for (const dy of [0, 0.5]) { const o = m.reset(); mat(o, 0.9, X - x0 + ov, X, ym); o.c = mulc(o.c, dy ? 1.15 : 1.35); o.bias = 0.5; o.noH = true; m.put(X, ym + dy - 0.25, zb + rise + 0.4, 0, dy ? 0.3 : -0.3, 1); } }
function PIN(m, x, y, z, s) { m.ell(x, y, z + 2.6 * s, 1.7 * s, 1.7 * s, 2.9 * s, (o, t, p) => { o.c = P.weiss; o.sp = 0.6; o.sh = 40; }, null, z); CYL(m, x, y, 0.85 * s, z + 4.6 * s, z + 6.2 * s, (o, u, vv) => { o.c = (vv > 0.3 * s && vv < 0.7 * s) || (vv > 1 * s && vv < 1.4 * s) ? P.rot : P.weiss; o.sp = 0.6; }, 0); m.ell(x, y, z + 7 * s, 1.15 * s, 1.15 * s, 1.3 * s, o => { o.c = P.weiss; o.sp = 0.6; o.sh = 40; }); }
function BALL(m, x, y, z, r, c) { m.ell(x, y, z + r, r, r, r, (o, t, p) => { o.c = mulc(c, 0.9 + 0.2 * Math.sin(t * 3 + p * 5)); o.sp = 0.85; o.sh = 60; if (p > 0.35 && p < 1 && ((Math.abs(t - 1.1) < 0.28 && p < 0.7) || (Math.abs(t - 0.6) < 0.22 && p > 0.6) || (Math.abs(t - 1.6) < 0.22 && p > 0.6))) o.c = DARK; }); }
const lanes = (o, u, vv, w, h) => { const k = ((u % 3.5) + 3.5) % 3.5; if (vv < h * 0.6) { o.c = k < 0.5 ? lin('#2a1c14') : mulc(lin('#d8a860'), 0.9 + (k > 2.5 ? 0.1 : 0)); o.e = E(o.c, 0.5); } else if (vv < h * 0.6 + 1 && k > 1.2 && k < 2.8 && (Math.floor(k * 2) % 2)) { o.c = P.weiss; o.e = E(P.weiss, 0.8); } };
reg('bowl', 3, 2, [80, 92, 96, 104], (m, v, lv) => {
  const W = 48, H = 32, bc = pick(v, [P.blau, P.tuerkisD, lin('#7a2a8a'), P.blau]), dx = 12;
  if (lv === 1) {   // Kegelbahn: grüne Holzhalle mit Biergarten
    const x0 = 4, x1 = 32, y0 = 3, y1 = 15, wh = 10, gc = P.zGruen;
    G(m, 0.5, 0.5, W - 0.5, H - 0.5, (o, u, vv, X, Y) => { if (X > 33 && Y > 3) gKies(1121)(o, u, vv, X, Y); else if (Math.abs(X - dx) < 2 && Y > y1) gTile(P.stein, P.steinD, 2, 1122)(o, u, vv, X, Y); else gLawn(1123)(o, u, vv, X, Y); });
    B(m, x0, y0, 0, x1, y1, wh, (o, u, vv) => { mVSid(gc, 1124, 2)(o, u, vv); if (vv < 1.5) o.c = mulc(P.stein, 0.85 + hash(Math.floor(u / 2), 0, 1125) * 0.2); }, 0);
    GABLE(m, x0, y0, x1, y1, wh, 5.5, 1.4, (o, u, vv, X, Y) => K.slate(o, u, vv, X, Y, 1126, P.zBraun, P.zBraun2, P.zBraun3, -1), (o, u, vv) => { mVSid(gc, 1127, 2)(o, u, vv); });
    DOOR(m, 'y', y1, dx - 2.2, 4.4, 9, { col: P.braunD, fr: P.creme, glass: 1, mat: P.braun }); for (const a of [17, 24]) WIN(m, 'y', y1, a, 3.6, 4.6, 4.6, { fr: P.creme, mx: 2.3, my: 2.3, sill: P.creme, lit: 0.9, light: a < 20 ? 0.7 : 0 }); WIN(m, 'y', y1, 5.2, 3.6, 3.4, 4.6, { fr: P.creme, sill: P.creme, lit: 0.8 });
    for (const a of [5.5, 10]) WIN(m, 'x', x1, a, 4, 3, 4, { fr: P.creme, sill: P.creme, lit: 0.8 }); for (let k = 0; k < 4; k++) WIN(m, 'b', y0, x0 + 3 + k * 6.6, 4.5, 3.4, 3.6, { fr: P.creme, sill: P.creme, lit: 0.7 }); DOOR(m, 'l', x0, 7, 3.6, 8.4, { col: P.braunD, fr: P.creme }); 
    // Holzschild „9 PINS“ über der Tür, von beiden Seiten
    { const s = '9 PINS', sw = tw(s), sx = dx + 6 - sw / 2 - 1.5, bz = wh + 2.6, yb = y1 - 1.8; for (const px0 of [sx + 1.5, sx + sw + 1.5]) TUBE(m, [px0, yb + 0.4, wh - 1], [px0, yb + 0.4, bz], 0.4, P.braunD);
      B(m, sx, yb, bz, sx + sw + 3, yb + 0.8, bz + 7, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e ? P.braunD : mulc(P.holzH, (vv % 2) < 0.5 ? 0.85 : 1); }, P.braunD); for (const f of 'yb') T(m, f, f === 'y' ? yb + 0.8 : yb, sx + 1.5, bz + 1, s, lin('#5a1c14')); m.sign = { X: sx + sw / 2, Y: yb, Z: bz + 3.5, c: 'warm' }; }
    PIN(m, 2.5, 18.5, 0, 0.75); BALL(m, 5.6, 19.4, 0, 1.2, P.schwarz);
    PICNIC(m, 36, 9, P.holzM); PICNIC(m, 38, 19, P.holzM); PARASOL(m, 39, 11.5, gc, P.creme, 9.4); TREE(m, 43.5, 26, 0.9, 1128); BENCH(m, 20, 16, 'x', gc, 'b'); LAMP(m, 34.5, 16.5, 8);
    CHAIN(m, [x1 + 1, y1, 9], [34.5, 16.5, 9], 0.6, 0); CHAIN(m, [34.5, 16.5, 9], [46.5, 5, 8], 2, 1); TUBE(m, [46.5, 5, 0], [46.5, 5, 8], 0.3, P.braunD); FENCE(m, 33, 30.8, 47.2, 30.8, 3, P.braun); FENCE(m, 46.8, 3, 46.8, 30.8, 3, P.braun); HEDGE(m, 1, 30, dx - 3, 31.4, 2.4, 1129); HEDGE(m, dx + 3, 30, 32, 31.4, 2.4, 1130);
    B(m, 26, y0 - 2.2, 0, 31, y0, 3, (o, u, vv) => { o.c = mulc(P.holzM, (vv % 1) < 0.5 ? 0.75 : 1); }, o => { o.c = mulc(P.holzH, 0.9); }); TUBE(m, [28, 7, wh + 3], [28, 7, wh + 9], 0.7, P.klinker2); m.smoke.push([28, 7, wh + 10]);
    m.light(dx, y1 + 3, 7, 40, P.warm, 0.9, 'lamp'); m.door = [dx / 16, 35.2 / 16]; return; }
  // ---------- Bowling-Halle (ab Stufe 2) ----------
  const x0 = 3, x1 = lv >= 3 ? 45 : 39, y0 = 3, y1 = 17, wh = lv === 4 ? 17 : 13;
  G(m, 0.5, 0.5, W - 0.5, H - 0.5, (o, u, vv, X, Y) => { if (Y > 22 && X > 19) { gAsph(1131)(o, u, vv, X, Y); if (Y > 23 && X > 22 && (((X - 23) % 7) + 7) % 7 < 0.5 && X < 47) o.c = mulc(P.weiss, 0.88); } else if (Y > y1) gBet(1132, 6)(o, u, vv, X, Y); else gKies(1133)(o, u, vv, X, Y); if (Math.abs(X - dx) <= 2 && Y > y1) gTile(mixc(bc, P.weiss, 0.5), P.weiss, 2, 1134)(o, u, vv, X, Y); });
  const wall = (o, u, vv, w, h, f) => { mPutz(P.weiss, 1135, mulc(bc, 0.8))(o, u, vv); if (vv > h - 3.5) { o.c = vv > h - 1 ? P.weiss : (vv > h - 2.5 && vv <= h - 1.8) ? P.nGelb : bc; o.sp = 0.25; } if (lv === 4 && vv >= 10 && vv < 10.6) o.c = bc; };
  B(m, x0, y0, 0, x1, y1, wh, wall, 0); FLAT(m, x0, y0, x1, y1, wh, 1, rKies(P.kies2, 1136), P.weiss);
  DOOR(m, 'y', y1, dx - 3, 6, 9, { col: bc, fr: P.chrom, frsp: 0.7, glass: 2, dbl: 1 });
  WIN(m, 'y', y1, dx + 5, 2.6, x1 - dx - 7, 6, { fr: P.chrom, frsp: 0.7, mx: 3.5, inner: lanes, light: 0.9, lit: 1.1 }); WIN(m, 'y', y1, x0 + 1.5, 3.4, 3.5, 5, { fr: P.chrom, frsp: 0.7, lit: 0.9 });
  // Zickzack-Vordach über dem Eingang
  for (let k = 0; k < 4; k++) { const a = dx - 6 + k * 3; for (let t = 0; t <= 3; t += 0.25) for (let d = 0; d <= 4; d += m.h5) { const up = t < 1.5, z = 10 + (up ? t : 3 - t) * 0.9, o = m.reset(); o.c = mulc(k % 2 ? P.weiss : bc, up ? 1.05 : 0.85); o.bias = 0.3; m.put(a + t, y1 + d, z, up ? -0.9 : 0.9, 0, 1); } F(m, 'y', y1 + 4, a, a + 3, 9, 11.4, (o, u, vv) => { const z = (u < 1.5 ? u : 3 - u) * 0.9 + 1; if (vv > z || vv < z - 1) { o.skip = true; return; } o.c = mulc(k % 2 ? P.weiss : bc, 0.8); }, 0.3); }
  for (const px0 of [dx - 5.6, dx + 5.6]) TUBE(m, [px0, y1 + 3.6, 0], [px0, y1 + 3.6, 10], 0.3, P.chrom, 0.7);
  // Seiten/Rückseite: Notausgang, Lüftungen, Mauerbild mit Kegeln
  DOOR(m, 'x', x1, 7, 4, 9, { col: mulc(bc, 0.8), fr: P.betonD }); DOOR(m, 'b', y0, x1 - 9, 4, 9, { col: mulc(bc, 0.8), fr: P.betonD }); DOOR(m, 'l', x0, 7, 4, 9, { col: mulc(bc, 0.8), fr: P.betonD });
  T(m, 'b', y0, VA('b', x0, x1, 14, tw('BOWL')), 4, 'BOWL', bc, {}); F(m, 'b', y0, x0, x1, 2.5, 3, (o, u) => { if (u < 13 || u > 30) { o.skip = true; return; } o.c = P.nGelb; }, 0.25);
  for (const a of [x0 + 26, x1 - 4]) F(m, 'b', y0, a, a + 2.4, 7, 9, (o, u, vv) => { o.c = (vv % 1) < 0.5 ? P.blechD : P.blech; o.sp = 0.4; }, 0.25);
  B(m, x1 - 12, y0 + 2, wh, x1 - 7, y0 + 6, wh + 2.4, (o, u, vv) => { o.c = mulc(P.blech, (vv % 1) < 0.5 ? 0.8 : 1); o.sp = 0.4; }, (o, u, vv) => { const d = Math.hypot(u - 2.5, vv - 2); o.c = d < 1.4 ? (d < 0.3 ? P.blech : DARK) : P.blech; o.sp = 0.4; });
  // Dachschild und Riesen-Kegel mit Kugel
  { const two = lv === 4, s = lv === 2 ? 'BOWL' : 'STRIKE', sw = two ? tw('VALLEY') : tw(s), sx = 18, bz = wh + 1.6, bh = two ? 13 : 7, yb = y1 - 2.4, glow = lv >= 3 ? 2.4 : 1.5; for (const px0 of [sx + 1.5, sx + sw + 1.5]) TUBE(m, [px0, yb + 0.4, wh], [px0, yb + 0.4, bz], 0.35, P.anthr);
    B(m, sx, yb, bz, sx + sw + 3, yb + 0.8, bz + bh, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e ? P.nGelb : NAVY; if (e) o.e = E(P.nGelb, lv >= 3 ? 1.4 : 0.5); }, o => { o.c = P.anthr; });
    for (const f of 'yb') { const pl = f === 'y' ? yb + 0.8 : yb; if (two) { T(m, f, pl, VA(f, sx, sx + sw + 3, 2.5, tw('STRIKE')), bz + 7, 'STRIKE', P.nRot, { glow }); T(m, f, pl, sx + 1.5, bz + 1, 'VALLEY', P.nCyan, { glow }); } else T(m, f, pl, sx + 1.5, bz + 1, s, P.nRot, { glow }); }
    m.light(sx + sw / 2, yb + 3, bz + 3, 40, P.nRot, lv >= 3 ? 0.7 : 0.4, 'neon'); m.sign = { X: sx + sw / 2, Y: yb, Z: bz + 3.5, c: 'red' };
    PIN(m, 10, 9, wh + 1, 1.5); BALL(m, 14.5, 11.5, wh + 1, 2.4, bc); if (lv >= 3) PIN(m, 6.2, 11, wh + 1, 1.15); if (lv === 4) PIN(m, 13, 6, wh + 1, 1.15); }
  if (lv >= 3) { NEON(m, [[x0, y1 + 0.4, wh - 3.2], [x1, y1 + 0.4, wh - 3.2]], P.nCyan, 0.3, 2.6); NEON(m, [[x1 + 0.4, y0, wh - 3.2], [x1 + 0.4, y1, wh - 3.2]], P.nCyan, 0.3, 2.6); m.light(30, y1 + 3, wh - 3, 50, P.nCyan, 0.5, 'neon'); }
  if (lv === 4) { for (let a = x0 + 3; a + 5 <= x1 - 1; a += 7) WIN(m, 'y', y1, a, 11.2, 5, 2.4, { fr: P.chrom, frsp: 0.7, lit: 1.2, glow: P.kalt }); CHAIN(m, [x0, y1 + 0.5, wh + 1], [x1, y1 + 0.5, wh + 1], 0.6, 0, [P.nGelb]); FLAG(m, x1 - 3, y0 + 3, wh, 10, bc, P.nGelb); }
  // Vorplatz
  CAR(m, 24.2, 23.8, P.rot, 'y', -1); if (lv >= 3) CAR(m, 31.2, 23.8, P.mint, 'y', -1); if (lv === 4) CAR(m, 38.2, 23.8, P.senf, 'y', -1);
  HEDGE(m, 1, 30, dx - 3.5, 31.4, 2.6, 1137); HEDGE(m, dx + 3.5, 30, 20, 31.4, 2.6, 1138); LAMP(m, 45.5, 20, 9); if (lv >= 3) LAMP(m, 2.5, 20.5, 9); BENCH(m, 16, y1 + 0.3, 'x', bc, 'b'); TUB(m, dx - 5, 20.5, 2, 1.2); TUB(m, dx + 5, 20.5, 4, 1.2);
  m.light(dx, y1 + 6, 8, 40, P.warm, 0.9, 'lamp'); m.door = [dx / 16, 35.2 / 16];
}, 1);

// ---------- Minigolf „Putt Hollow“ (3×2): 6 einfache Bahnen → Bahnen mit Hindernissen → Windmühle und Brücke → Abenteuer-Minigolf (Wasserlauf, Leuchtturm, Kiosk) ----------
// Gelände als Höhenfeld (halbe Einheiten): paint(api) malt Höhen und Materialien, danach werden Deckflächen und alle Kanten rundum gezeichnet
const GR = 0, GV = 1, FE = 2, KE = 3, WA = 4, RO = 5, WO = 7, TE = 8, HO = 9, BL = 12;
function TERRAIN(m, Wd, Hd, paint, col) { const nx = Wd * 2 + 1, ny = Hd * 2 + 1, Hh = new Float32Array(nx * ny).fill(0.3), Mt = new Uint8Array(nx * ny), I = (X, Y) => Math.round(Y * 2) * nx + Math.round(X * 2);
  const each = (x0, y0, x1, y1, f) => { for (let j = Math.max(1, Math.ceil(y0 * 2 - 1e-6)); j <= Math.min(ny - 2, Math.floor(y1 * 2 + 1e-6)); j++) for (let i = Math.max(1, Math.ceil(x0 * 2 - 1e-6)); i <= Math.min(nx - 2, Math.floor(x1 * 2 + 1e-6)); i++) f(j * nx + i, i / 2, j / 2); };
  const api = { rect(x0, y0, x1, y1, h, mt) { each(x0, y0, x1, y1, k => { if (h !== null) Hh[k] = h; Mt[k] = mt; }); },
    ell(cx, cy, rx, ry, h, mt) { each(cx - rx, cy - ry, cx + rx, cy + ry, (k, X, Y) => { if (((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 <= 1) { if (h !== null) Hh[k] = h; Mt[k] = mt; } }); },
    fn(x0, y0, x1, y1, f) { each(x0, y0, x1, y1, (k, X, Y) => { const r = f(X, Y, Hh[k], Mt[k]); if (r) { Hh[k] = r[0]; Mt[k] = r[1]; } }); }, h: (X, Y) => Hh[I(X, Y)], m: (X, Y) => Mt[I(X, Y)] };
  paint(api); const hd = m.K > 1; if (hd) m.ex = (m.ex || 0) + 1;
  for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i, h = Hh[k], mt = Mt[k], X = i / 2, Y = j / 2; let gx = Mt[k + 1] === mt && Mt[k - 1] === mt ? Hh[k + 1] - Hh[k - 1] : 0, gy = Mt[k + nx] === mt && Mt[k - nx] === mt ? Hh[k + nx] - Hh[k - nx] : 0; if (Math.abs(gx) > 1.3) gx = 0; if (Math.abs(gy) > 1.3) gy = 0;
    const o = m.reset(); let bank = 0; if (mt === GR || mt === GV) for (const d of [1, -1, nx, -nx]) if (Mt[k + d] === WA) bank = 1; col(o, bank ? 99 : mt, X, Y, h, 0); if (h < 1) o.noH = true; m.put(X, Y, h, -gx, -gy, 1);
    for (const [d, dx, dy] of [[1, 1, 0], [-1, -1, 0], [nx, 0, 1], [-nx, 0, -1]]) { const i2 = i + dx, j2 = j + dy, hn = (i2 < 1 || j2 < 1 || i2 > nx - 2 || j2 > ny - 2) ? Math.min(h, 0.3) : Hh[k + d]; if (h - hn < 0.45) continue; for (let Z = Math.ceil(hn * 2 + 1e-6) / 2; Z <= h + 1e-6; Z += m.h5) { const o2 = m.reset(); col(o2, mt, X, Y, Z, 1); if (h < 1) o2.noH = true; m.put(X + dx * 0.25, Y + dy * 0.25, Z, dx, dy, 0); } } }
  if (hd) m.ex--; return api; }
function PYR(m, x0, y0, x1, y1, zb, rise, ov, mat, trim) { const X0 = x0 - ov, X1 = x1 + ov, Y0 = y0 - ov, Y1 = y1 + ov, dm = Math.min(X1 - X0, Y1 - Y0) / 2, s = rise / dm, dS = m.K > 1 ? 0.25 : 0.5;
  for (let Y = Y0; Y <= Y1 + 1e-6; Y += dS) for (let X = X0; X <= X1 + 1e-6; X += dS) { const a = X - X0, b = X1 - X, c = Y - Y0, d = Y1 - Y, q = Math.min(a, b, c, d), o = m.reset(); let nx = 0, ny = 0; if (q === b) nx = s; else if (q === d) ny = s; else if (q === a) nx = -s; else ny = -s; mat(o, q, (q === a || q === b) ? Y - Y0 : X - X0); o.bias = 0.3; if (X < x0 || X > x1 || Y < y0 || Y > y1) o.noH = true; m.put(X, Y, zb + q * s, nx, ny, 1); }
  for (const f of 'yxbl') { const ya = f === 'y' || f === 'b'; F(m, f, f === 'y' ? Y1 : f === 'b' ? Y0 : f === 'x' ? X1 : X0, ya ? X0 : Y0, ya ? X1 : Y1, zb - 1, zb - 0.5, o => { o.c = trim; o.noH = true; }, 0.3); } }
function GFLAG(m, x, y, z, c) { TUBE(m, [x, y, z], [x, y, z + 6], 0.22, P.weiss, 0.3); for (const f of 'yb') BMP(m, f, y, x + 0.5, z + 4.5, { n: ['XX', 'X '], h: ['XXX ', 'XXXX', 'XXX '] }, { X: c }, 0.3); }
const GBALL = (m, x, y, z, c) => m.ell(x, y, z + 0.6, 0.6, 0.6, 0.6, o => { o.c = c; o.sp = 0.8; o.sh = 40; o.noH = true; });
function GNUM(m, x, y, n) { TUBE(m, [x, y, 0], [x, y, 2.4], 0.22, P.braunD); B(m, x - 1, y - 0.2, 2.2, x + 1, y + 0.2, 4.6, lin('#f4e9c8'), P.braunD); for (const f of 'yb') Tt(m, f, f === 'y' ? y + 0.2 : y - 0.2, x - (m.K > 1 ? 0.75 : 0.5), m.K > 1 ? 2.5 : 3, '' + n, P.braunD, 0, 1.2); }
// Windmühle über der Bahn (Bahn läuft entlang X durch den Sockel)
function WINDMILL(m, cx, cy, hc) { const zb = 0.5;
  B(m, cx - 3, cy - 2.6, zb, cx + 3, cy + 2.6, zb + 3.6, (o, u, vv, w, h, f) => { o.c = mulc(P.weiss, 0.95); if (vv > h - 0.6) o.c = hc; if ((f === 'x' || f === 'l') && Math.abs(u - w / 2) < 1.3 && (vv < 1.4 || Math.hypot(u - w / 2, vv - 1.4) < 1.3)) { o.c = DARK; } if ((f === 'y' || f === 'b') && (u % 2) < 0.5) o.c = mulc(o.c, 0.85); }, hc);
  m.cone(cx, cy, 2.7, 1.9, zb + 3.6, 7.4, (o, t, k) => { o.c = mulc(P.weiss, k < 0.08 || k > 0.92 ? 0.82 : 0.97); o.sp = 0.12; }); m.cone(cx, cy, 2.5, 0.2, zb + 11, 3.2, o => { o.c = mulc(hc, 0.75); });
  const hz = zb + 9, py = cy + 2.9, bl = (o, du, dv) => { for (let q = 0; q < 4; q++) { const a = 0.45 + q * Math.PI / 2, r = du * Math.cos(a) + dv * Math.sin(a), t = -du * Math.sin(a) + dv * Math.cos(a); if (r > 0.6 && r < 7.6 && t > -0.35 && t < 2.3) { const spar = t < 0.35, grid = r < 1.9 ? 0 : ((r - 1.9) % 1.9 < 0.45 || t > 1.85 || r > 7.15); o.c = spar || (r < 1.9) ? P.braunD : grid ? P.braun : lin('#efe3c4'); if (r < 1.9 && !spar) return false; return true; } } if (Math.hypot(du, dv) < 0.9) { o.c = P.braunD; return true; } return false; };
  for (const f of 'yb') F(m, f, py, cx - 8, cx + 8, hz - 8, hz + 8, (o, u, vv) => { if (!bl(o, f === 'y' ? u - 8 : 8 - u, vv - 8)) o.skip = true; else o.noH = true; }, 0.3);
  TUBE(m, [cx, cy + 1.6, hz], [cx, py, hz], 0.5, P.braunD); F(m, 'y', cy + 2.3, cx - 0.9, cx + 0.9, zb + 5, zb + 7, (o, u, vv) => { o.c = GLU; o.e = E(P.warm, 1.2); if (Math.abs(u - 0.9) < 0.25) { o.c = P.weiss; o.e = null; } }, 1); }
function LIGHTHOUSE(m, cx, cy, zb) { m.cone(cx, cy, 2.6, 1.7, zb, 11, (o, t, k) => { o.c = Math.floor(k * 3.99) % 2 ? P.weiss : P.rot; o.sp = 0.2; });
  for (const f of 'yb') F(m, f, f === 'y' ? cy + 2.55 : cy - 2.55, cx - 0.9, cx + 0.9, zb, zb + 3, (o, u, vv) => { if (vv > 2.1 && Math.hypot(u - 0.9, vv - 2.1) > 0.9) { o.skip = true; return; } o.c = P.braunD; }, 0.6);
  CYL(m, cx, cy, 2.5, zb + 11, zb + 11.6, P.anthr, P.anthr); for (let an = 0; an < 6.2832; an += 0.4) TUBE(m, [cx + Math.cos(an) * 2.4, cy + Math.sin(an) * 2.4, zb + 11.6], [cx + Math.cos(an) * 2.4, cy + Math.sin(an) * 2.4, zb + 12.8], 0.15, P.anthr);
  CYL(m, cx, cy, 1.4, zb + 11.6, zb + 14.2, (o, u, vv) => { const fr = (u % 1.5) < 0.4 || vv > 2.2; o.c = fr ? P.anthr : lin('#fff2c0'); if (!fr) { o.e = E(P.warm, 3); o.sp = 0.9; } }, 0);
  m.cone(cx, cy, 1.9, 0.2, zb + 14.2, 2.2, o => { o.c = P.rot; o.sp = 0.3; }); m.ell(cx, cy, zb + 16.8, 0.5, 0.5, 0.5, o => { o.c = P.gold; o.sp = 0.9; }); m.light(cx, cy, zb + 13, 70, lin('#ffe6a0'), 1.5, 'lamp'); }
reg('minigolf', 3, 2, [80, 80, 84, 92], (m, v, lv) => {
  const bc = pick(v, [P.weiss, P.creme, P.weiss, P.weiss]), hc = pick(v, [P.rot, P.tuerkis, P.koralle, P.blau]), h2 = pick(v, [P.gelb, P.gelb, P.tuerkis, P.gelb]), h3 = pick(v, [P.blau, P.koralle, P.blau, P.rot]), felt = lin('#35a060'), felt2 = lin('#2c8c52'), w1 = lin('#2a7ab0'), w2 = lin('#5ab8d8');
  const L1 = [4, 4, 31, 9.5], L2 = [4, 12.5, 16, 17.5], L3 = [18.5, 12.5, 30.5, 17.5], L4 = [11, 21, 30.5, 26], L5 = [34, 14.5, 46, 19.5], G6 = [40, 26.2, 6, 4.4], lanes = [L1, L2, L3, L4, L5];
  const col = (o, mt, X, Y, Z, side) => { const n = H2(X, Y, 464);
    if (mt === GR) { gLawn(461)(o, 0, 0, X, Y); if (side) o.c = mulc(P.erde, 0.9 + n * 0.2); }
    else if (mt === GV) gKies(463)(o, 0, 0, X, Y);
    else if (mt === FE) { o.c = mulc((Math.floor((X + Y) / 3) % 2) ? felt : felt2, 0.93 + n * 0.1); }
    else if (mt === KE) { o.c = mulc(bc, side ? 0.8 : 0.97 + n * 0.05); }
    else if (mt === BL) { o.c = mulc(h2, side ? 0.78 : 1.02); o.sp = 0.2; }
    else if (mt === WA) { const f = fbm(X * 0.45, Y * 0.45, 465, 2); o.c = mixc(w1, w2, f); if (n > 0.94) o.c = mixc(o.c, P.weiss, 0.6); o.sp = 0.9; o.sh = 60; o.wet = 1; o.e = E(w2, 0.12); if (side) { o.c = mixc(w2, P.weiss, 0.55 + n * 0.3); o.e = E(P.weiss, 0.2); } }
    else if (mt === RO) { o.c = mulc(mixc(C.rock2, P.stein, Math.min(1, Z / 5.5)), (side ? 0.84 : 1.04) * (0.94 + n * 0.1) * ((Math.floor(Z * 2) % 3) === 0 && side ? 0.86 : 1)); if (!side && n > 0.86 && Z > 1) o.c = mixc(o.c, C.moss2, 0.6); }
    else if (mt === WO) { o.c = mulc(P.holzM, ((X * 2) % 2 < 1 ? 0.82 : 1) * (side ? 0.8 : 1)); }
    else if (mt === TE) o.c = lin('#2c3034'); else if (mt === HO) o.c = DARK;
    else if (mt === 99) { o.c = mulc(P.steinD, 0.85 + n * 0.3); } };
  const T0 = TERRAIN(m, 48, 32, t => {
    // Wege aus Kies
    for (const r of [[3.5, 9.9, 46.5, 12.1], [16.4, 12.1, 18.1, 20.6], [31, 2.6, 33.6, 31.2], [3, 26.4, 33.6, 31.2], [33.6, 9, 46.8, 14.1], [3.2, 17.9, 31, 20.6], [33.6, 19.9, 46.8, 21.6]]) t.rect(r[0], r[1], r[2], r[3], 0.3, GV);
    if (lv >= 3) {   // Teich unter der Brücke
      t.fn(16.5, 18.6, 27, 29.4, (X, Y, h, mt) => { const d = ((X - 21.8) / 5) ** 2 + ((Y - 24) / 5.3) ** 2 + (fbm(X * 0.5, Y * 0.5, 467, 2) - 0.5) * 0.5; return d < 1 ? [0.1, WA] : d < 1.22 ? [0.5, RO] : null; }); }
    if (lv >= 4) {   // Wasserlauf: Felsen mit Wasserfall links, Bach durch die Mitte, rechts hinunter zur Straße
      t.fn(9.6, 18.2, 31.4, 20.8, (X, Y, h, mt) => (Math.abs(Y - 19.5 - Math.sin(X * 0.5) * 0.3) < 1.05 && mt !== RO) ? [0.1, WA] : null); t.fn(30.6, 18.8, 33.6, 31.4, (X, Y, h, mt) => Math.abs(X - 32.1 - Math.sin(Y * 0.6) * 0.3) < 1.05 ? [0.1, WA] : null);
      t.rect(9.4, 19, 10.8, 24.4, 0.1, WA);
      t.fn(2.6, 18.6, 9.6, 26.2, (X, Y, h, mt) => { const d = Math.hypot((X - 6) / 3.5, (Y - 22.4) / 3.7), n = fbm(X * 0.5, Y * 0.5, 468, 2); if (d > 1) return null; const hh = 0.8 + (1 - d * d) * 6 * (0.8 + n * 0.3), fall = Math.abs(Y - 22.6) < 1.05 && X > 5; return [Math.round(hh * 2) / 2, fall ? WA : RO]; });
      t.rect(16.4, 18, 18.1, 21, 1, WO); t.rect(30.4, 27.6, 33.8, 29.4, 1, WO); }
    // Bahnen: erst alle Banden, dann der Filz
    for (const r of lanes) t.rect(r[0], r[1], r[2], r[3], 1.5, KE); t.ell(G6[0], G6[1], G6[2], G6[3], 1.5, KE);
    for (const r of lanes) t.rect(r[0] + 1, r[1] + 1, r[2] - 1, r[3] - 1, 0.5, FE); t.ell(G6[0], G6[1], G6[2] - 1, G6[3] - 1, 0.5, FE);
    for (const [tx, ty] of [[6, 6.75], [6, 15], [20.5, 15], [13, 23.5], [36, 17], [36.4, 26.2]]) t.rect(tx - 0.5, ty - 1, tx + 0.5, ty + 1, null, TE);
    for (const [hx, hy] of [[28.5, 6.75], [13.5, 15], [28, 15], [28, 23.5], [43.5, 17], [43.4, lv >= 2 ? 27.6 : 26.2]]) t.ell(hx, hy, 0.6, 0.6, null, HO);
    if (lv >= 2) {   // Hindernisse
      if (lv === 2) { t.rect(15.5, 5, 16.5, 6.8, 1.5, BL); t.rect(18.5, 6.6, 19.5, 8.5, 1.5, BL); } t.rect(11, 5, 12, 6.2, 1.5, BL); t.rect(23, 7.3, 24, 8.5, 1.5, BL);
      t.fn(L3[0] + 1, L3[1] + 1, L3[2] - 1, L3[3] - 1, (X, Y) => [0.5 + Math.round(2.4 * Math.exp(-(((X - 24.5) / 1.8) ** 2)) * 2) / 2, FE]);
      for (const [bx, by] of [[38, 15.5], [40.5, 17.6], [38, 17.6]]) t.rect(bx, by, bx + 1, by + 0.9, 1.5, BL); }
    if (lv >= 3) { t.fn(L4[0] + 1, L4[1] + 1, L4[2] - 1, L4[3] - 1, (X, Y) => { const k = (X - 21.8) / 5.2; return Math.abs(k) < 1 ? [0.5 + Math.round(2.6 * Math.cos(k * Math.PI / 2) * 2) / 2, WO] : null; }); t.fn(L4[0], L4[1], L4[2], L4[3], (X, Y, h, mt) => { const k = (X - 21.8) / 5.2; return Math.abs(k) < 1 && mt === KE ? [1 + Math.round(2.6 * Math.cos(k * Math.PI / 2) * 2) / 2, WO] : null; }); }
    if (lv >= 4) t.ell(G6[0], G6[1], 3.2, 2.6, 1.5, RO);
    if (lv >= 2) for (const r of [[1, 26.6, 2.6, 31.2], [3, 2.8, 30, 3.6]]) t.rect(r[0], r[1], r[2], r[3], 0.3, GR);
  }, col);
  // Hecke hinten und links
  HEDGE(m, 0.8, 0.8, 30.6, 2.4, 3, 470); HEDGE(m, 0.8, 2.4, 2.4, 26, 3, 471);
  // Fähnchen, Bälle, Nummern
  const fl = [[28.5, 6.75, P.rot], [13.5, 15, P.gelb], [28, 15, hc], [28, 23.5, P.orange], [43.5, 17, P.rot], [43.4, lv >= 2 ? 27.6 : 26.2, P.gelb]]; fl.forEach(q => GFLAG(m, q[0], q[1], T0.h(q[0], q[1]), q[2]));
  [[8, 7.4, P.weiss], [9, 15.6, P.orange], [22, 14.2, P.rosa], [15, 24, P.gelb], [37.4, 16.4, P.weiss], [38, 27.6, P.himmel]].forEach(q => GBALL(m, q[0], q[1], T0.h(q[0], q[1]), q[2]));
  [[4.6, 10.4], [4.6, 18.6], [19, 11.2], [11.6, 27], [34.6, 13.6], [34.2, 22.4]].forEach((q, i) => GNUM(m, q[0], q[1], i + 1));
  if (lv >= 2) {   // Röhre (Bahn 2), Mauer mit Toren (Bahn 4), Looping (Bahn 5), Vulkan (Bahn 6)
    m.tube([9, 15, 1.8], [12, 15, 1.8], 1.25, (o, t, k) => { o.c = mulc(h3, (k < 0.12 || k > 0.88) ? 0.75 : 1); o.sp = 0.4; }); for (const ex of [8.95, 12.05]) F(m, ex < 10 ? 'l' : 'x', ex, 14, 16, 0.7, 2.8, (o, u, vv) => { if (Math.hypot(u - 1, vv - 1.1) > 0.95) { o.skip = true; return; } o.c = DARK; }, 0.5);
    B(m, 15, 22, 0.5, 16, 25, 3.5, (o, u, vv, w, h, f) => { mKlink(P.klinker, P.klinker2, 472)(o, u, vv); if (f === 'x' || f === 'l') for (const a of [0.6, 1.5, 2.4]) if (Math.abs(u - a) < 0.36 && (vv < 1 || Math.hypot(u - a, vv - 1) < 0.36)) o.c = DARK; if (vv > h - 0.5) o.c = P.stein; }, P.stein);
    { const pts = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2 - Math.PI / 2; pts.push([42 + Math.cos(a) * 2.4, 17, 0.7 + 2.4 + Math.sin(a) * 2.4]); } m.poly(pts, 0.5, (o, t, k, X, Y, Z) => { o.c = Math.floor(Math.atan2(Z - 3.3, X - 42) * 2.5 + 20) % 2 ? h2 : P.weiss; o.sp = 0.3; }); }
    if (lv < 4) { m.cone(G6[0], G6[1], 3.2, 1.1, 0.5, 4, (o, t, k) => { o.c = mulc(mixc(C.rock2, P.braunD, hash(Math.floor(t * 4), Math.floor(k * 5), 465)), 0.9 + k * 0.2); if (k > 0.72 && hash(Math.floor(t * 6), 2, 466) > 0.45) { o.c = P.orange; o.e = E(C.fire, 1.6); } }); m.ell(G6[0], G6[1], 4.7, 1.1, 1.1, 0.5, o => { o.c = P.orange; o.e = E(C.fire, 2.6); }); m.light(G6[0], G6[1] + 0.5, 6.5, 28, C.fire, 0.7, 'fire'); }
    BED(m, 1, 26.8, 2.6, 31, 473); BED(m, 3.2, 2.7, 30, 3.7, 474, [P.rot, P.gelb, P.weiss]); }
  if (lv >= 3) {   // Windmühle (Bahn 1), Brückengeländer (Bahn 4), Lichterkette am Weg
    WINDMILL(m, 17.5, 6.75, hc);
    for (const y of [L4[1] + 0.5, L4[3] - 0.5]) { const pts = []; for (let i = 0; i <= 10; i++) { const X = 16.6 + i * 1.04, k = (X - 21.8) / 5.2; pts.push([X, y, 1 + 2.6 * Math.cos(Math.max(-1, Math.min(1, k)) * Math.PI / 2) + 2]); } m.poly(pts, 0.25, o => { o.c = P.braunD; o.noH = true; }); for (const i of [0, 5, 10]) TUBE(m, [pts[i][0], y, pts[i][2] - 2], [pts[i][0], y, pts[i][2]], 0.25, P.braunD); }
    for (const px0 of [3.4, 13, 22.6, 30.4]) TUBE(m, [px0, 30.8, 0], [px0, 30.8, 8], 0.25, P.braunD); for (const [a, b, sd] of [[3.4, 13, 0], [13, 22.6, 1], [22.6, 30.4, 2]]) CHAIN(m, [a, 30.8, 8], [b, 30.8, 8], 1.3, sd); }
  if (lv >= 4) {   // Leuchtturm auf dem runden Grün, Laternen, Felsbrocken am Bach
    LIGHTHOUSE(m, G6[0], G6[1], 1.5); for (const [rx, ry, rr] of [[12.5, 19.3, 0.9], [27.8, 19.8, 0.8], [32.9, 23, 0.8]]) m.ell(rx, ry, 0.4, rr, rr, rr * 0.8, (o, t, p, X, Y, Z) => { o.c = mulc(mixc(C.rock, C.rock2, KORN(X * 2, Y * 2, 469)), 0.9 + hash(Math.floor(Z * 3), 1, 2) * 0.2); });
    m.fogE.push([10, 22.6, 1.4]); }
  // Kassenhäuschen (ab Stufe 4 Kiosk mit Markise und Tischen), Golfball auf dem Dach, Schild PUTT
  { const x0 = 33.5, x1 = 46.5, y0 = 2.5, y1 = 8.5, wh = 8.5;
    B(m, x0, y0, 0, x1, y1, wh, (o, u, vv) => { mVSid(P.weiss, 467, 1.5)(o, u, vv); if (vv < 2) o.c = mulc(hc, (u % 1.5) < 0.5 ? 0.75 : 0.95); }, 0);
    WIN(m, 'y', y1, x0 + 2, 3.4, 7, 4, { fr: hc, light: 0.8, sill: P.holzH, inner: (o, u, vv, w, h) => { if (u > w - 2.4 && vv < 2.6) { o.c = (Math.floor(u * 2) % 2) ? P.chrom : P.braunD; o.e = E(o.c, 0.4); } else if (vv < 1 && u < 3 && (Math.floor(u * 1.4) % 2)) { o.c = pick(Math.floor(u), [P.weiss, P.gelb, P.orange, P.rosa]); o.e = E(o.c, 0.6); } } });
    DOOR(m, 'y', y1, x1 - 3.6, 3, 7.6, { col: hc, fr: P.weiss }); WIN(m, 'x', x1, y0 + 1.5, 3.6, 3, 3.4, { fr: hc, lit: 0.8 }); WIN(m, 'l', x0, y0 + 1.5, 3.6, 3, 3.4, { fr: hc, lit: 0.8 }); DOOR(m, 'b', y0, x0 + 2, 3.2, 7.6, { col: mulc(hc, 0.8), fr: P.weiss }); WIN(m, 'b', y0, x0 + 7.5, 4, 3, 3, { fr: hc, lit: 0.6 });
    PYR(m, x0, y0, x1, y1, wh, 4.6, 1.2, (o, u, vv) => { o.c = mulc(Math.floor(vv / 2) % 2 ? hc : P.weiss, 0.95); o.sp = 0.1; }, mulc(hc, 0.75));
    TUBE(m, [40, 5.5, wh + 3.6], [40, 5.5, wh + 6.4], 0.45, P.holzH); m.ell(40, 5.5, wh + 8.6, 2.5, 2.5, 2.5, (o, t, p, X, Y, Z) => { o.c = mulc(P.weiss, hash(Math.floor(X * 1.6), Math.floor(Z * 1.6 + Y), 469) > 0.78 ? 0.8 : 1); o.sp = 0.6; o.sh = 30; o.e = E(P.weiss, 0.1); });
    const s = 'PUTT', sw = tw(s), sx = 40 - sw / 2, bz = wh + 0.4, yb = y1 + 0.9; B(m, sx - 1.5, yb, bz, sx + sw + 1.5, yb + 0.6, bz + 6.6, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e ? hc : lv >= 4 ? NAVY : P.weiss; }, o => { o.c = hc; });
    for (const f of 'yb') T(m, f, f === 'y' ? yb + 0.6 : yb, sx, bz + 1, s, lv >= 4 ? P.nGelb : hc, lv >= 4 ? { glow: 2.2 } : {}); if (lv >= 4) m.light(40, yb + 3, bz + 3, 30, P.nGelb, 0.6, 'neon');
    if (!m.rec && (m.rot === 1 || m.rot === 2)) { const yr = y0 - 1.5;   // SCHILD: von hinten verdecken Dach und Golfball das Schild → zweites Schild an der hinteren Traufe
      B(m, sx - 1.5, yr, bz, sx + sw + 1.5, yr + 0.6, bz + 6.6, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e ? hc : lv >= 4 ? NAVY : P.weiss; }, o => { o.c = hc; }); for (const px0 of [sx - 0.6, sx + sw + 0.6]) TUBE(m, [px0, yr + 0.3, wh - 1], [px0, yr + 0.3, bz + 0.4], 0.3, P.holzH);
      T(m, 'b', yr, sx, bz + 1, s, lv >= 4 ? P.nGelb : hc, lv >= 4 ? { glow: 2.2 } : {}); }
    if (lv >= 4) { AWN(m, 'y', y1, x0 + 1, x0 + 10, wh - 0.6, 2.4, 1.2, hc, P.weiss, 1.5); TABLE(m, 44.2, 11.6, hc, 'x'); FLAG(m, x1 - 1.5, y0 + 1.5, wh + 1, 9, hc, P.gelb); }
    m.light(39, 11, 6, 40, P.warm, 0.9, 'lamp'); m.sign = { X: 40, Y: 5.5, Z: wh + 8.6, c: 'white' }; }
  // Bank, Mülleimer, Laterne, Bäumchen
  if (lv < 4) { BENCH(m, 3.6, 21.4, 'y', hc, 'l'); TREE(m, 6, 28.6, 0.7, 475); } else BENCH(m, 11.5, 28.2, 'x', P.holzM, 'y');
  BIN(m, 19.4, 28.8, P.zGruen); LAMP(m, lv < 4 ? 32.3 : 18, 29.8, 9); if (lv >= 2) LAMP(m, 32.3, 11, 8);
  m.door = [39 / 16, 12.5 / 16];
});

WART.K2.HDA = { ZEICHEN, F, TOP, G, B, CYL, T, Tt, BMP, WIN, DOOR, AWN, NEON, TUBE, LAMP, CHAIN, TUB, BED, HEDGE, BUSH, TREE, BENCH, BIN, PARASOL, TABLE, FLAG, CAR, BIKE, SHED, STAND, DISCY, GABLE, ARCHWIN, BARREL, FENCE, FLAT, LIGHT, gAsph, gBet, gLawn, gKies, gTile, mPutz, mSiding, mVSid, mKlink, rKies, mLeaf, VA, ttw, tw, vis, FXY, PL, NRM, H2, px, fnOf, tyres, drum, BLOOM, GLO, GLU, HIGL, NAVY, TYRE, TERRA, DARK, W1 };   /* 32-NEU: Werkzeug für js/art-neu32.js (Getränkemarkt, Brauerei, Gärtnerei, Imkerei) */

})();
