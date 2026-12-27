// K3-P3 – Fogwick, Grafik Kapitel 3, Teil A: The Fogwick Grand (Ruine + 4 Stufen), Hollow Works (still + 3 Besitz-Arten × 4 Stufen),
// Pförtnerhaus mit Stempeluhr, Werkstor mit Kette. Stil und Werkzeug wie art-k2.js / art-neu.js (window.WART.K2), normal und HD (m.K > 1).
// Alle Modelle laufen über WART.model / WART.modelK (js/hdworker.js lädt diese Datei mit) – nichts wird je Bild neu gebaut.
//
// id                Größe  Varianten (v)                                   Schild
// grand0            4×3    v % 3 = Fenster Zimmer 13: 0 dunkel, 1 Vorhang, 2 Licht   FOGW CK / GR ND (Ruine, Buchstaben fehlen)
// grand1..grand4    4×3    wie oben (grand = grand1)                       FOGWICK / GRAND
// works0            6×4    –  (still, nur Kessel 3 raucht dünn)            HOLLOW / WORKS (verblasst)
// worksT1..4        6×4    –  (Thorne & Sons, viel Rauch)                  THORNE / & SONS
// worksG1..4        6×4    –  (Genossenschaft)                             HOLLOW / WORKS + CO-OP
// worksK1..4        6×4    v & 1 = Ricos Wandbild auf der 40-m-Wand        CULTURE / FACTORY
// gatehouse         2×2    v & 1 = Licht an (5:58 Uhr)                     GATE
// werktor           3×1    v & 1 = Tor offen (ohne Kette)                  HOLLOW WORKS (Bogen)
// Weitere Kennungen (gleiche Bilder): hotelruine, hotel1..4, k3_hotelruine, k3_werkplatz (= works0), k3_pfoertner, k3_werktor
// Gemeinsames Werkzeug für Teil B (js/art-k3b.js): window.WART.K3
(() => {
'use strict';
const K = window.WART && WART.K2; if (!K || !K.hd) { console.warn('art-k3: WART.K2 fehlt'); return; }
const { def, P, C, E, lin, mulc, mixc, hash, fbm, pick, mFlat, gnd, disc, bench, lampGlobe, stoneBlocks, planks, slate, Q, win } = K, HD = K.hd;
const GOLD = lin('#e6b84c'), BRASS = lin('#c8a046'), BRASSD = lin('#8a6a2a'), IRON = lin('#2b2d32'), IRON2 = lin('#3c4048'), CREAM = lin('#f1e6c8'), CREAMD = lin('#d9cba6'), DARK = lin('#101116'), RUST = lin('#8a5234'), RUST2 = lin('#6c3c26'),
  WINE = lin('#8e2c34'), NAVY = lin('#1e3a6e'), SOOT = lin('#3a3632'), BRICK = lin('#9c4c38'), BRICK2 = lin('#7e3a2c'), BRICKO = lin('#8a5a4a'), BRICKO2 = lin('#6a463a'), GLAS_O = lin('#5f8aa2'), GLAS_U = lin('#2f4a60'), GLASD = lin('#1a222c');
// ---------- Schrift 3×5 (Schilder englisch); HD nimmt über HD.tag die feine 6×10-Schrift aus world-art.js ----------
const F = {}; ('A ###/# #/###/# #/# #|B ## /# #/## /# #/## |C ###/#  /#  /#  /###|D ## /# #/# #/# #/## |E ###/#  /## /#  /###|F ###/#  /## /#  /#  |G ###/#  /# #/# #/###|H # #/# #/###/# #/# #|I #/#/#/#/#|J   #/  #/  #/# #/###|K # #/# #/## /# #/# #|L #  /#  /#  /#  /###|M # #/###/###/# #/# #|N ## /# #/# #/# #/# #|O ###/# #/# #/# #/###|P ###/# #/###/#  /#  |Q ###/# #/# #/###/  #|R ## /# #/## /# #/# #|S ###/#  /###/  #/###|T ###/ # / # / # / # |U # #/# #/# #/# #/###|V # #/# #/# #/# #/ # |W # #/# #/###/###/# #|X # #/# #/ # /# #/# #|Y # #/# #/ # / # / # |Z ###/  #/ # /#  /###|' +
  '0 ###/# #/# #/# #/###|1  # /## / # / # /###|2 ###/  #/###/#  /###|3 ###/  #/ ##/  #/###|4 # #/# #/###/  #/  #|5 ###/#  /###/  #/###|6 ###/#  /###/# #/###|7 ###/  #/ # / # / # |8 ###/# #/###/# #/###|9 ###/# #/###/  #/###|& ## / # /###/# #/###|-    /   /###/   /   |.  / / / /#').split('|').forEach(s => { F[s[0]] = s.slice(2).split('/'); }); F[' '] = ['  ', '  ', '  ', '  ', '  '];
const TR = {};
const txt = s => { if (TR[s]) return TR[s]; const r = ['', '', '', '', '']; for (const ch of s) { const g = F[ch] || F[' ']; for (let i = 0; i < 5; i++) r[i] += g[i] + ' '; } return TR[s] = HD.tag(r, s, false, F); };
const txtW = s => txt(s)[0].length;
const txtRoh = s => { const r = ['', '', '', '', '']; for (const ch of s) { const g = F[ch] || F[' ']; for (let i = 0; i < 5; i++) r[i] += g[i] + ' '; } return r; };   // ohne Rückseiten-Kopie (kleine Nummern)
// Tafel mit Schrift (eine oder mehrere Zeilen, mittig). f = 'y' | 'x'. Rückseiten-Kopie für die gedrehten Ansichten legt world-art.js an (// SCHILD).
function tafel(m, f, pl, a0, z0, lines, bg, fg, op) { op = op || {}; const ZH = 7, wI = Math.max(...lines.map(txtW)), w = (op.w || wI + 1.2), h = lines.length * ZH + 0.2, rim = op.rim || mulc(bg, 0.6), gl = op.glow || 0;
  Q(m, f, pl, a0, a0 + w, z0, z0 + h, (o, u, v) => { o.bias = 0.35; const e = u < 0.5 || v < 0.5 || u > w - 0.5 || v > h - 0.5; o.c = e ? rim : bg; if (gl && !e) o.e = E(bg, gl * 0.35); if (op.bg) op.bg(o, u, v, e); });
  const hinten = op.fest && f === 'y' && !m.rec && (m.rot === 1 || m.rot === 2);   // fest: Rückseiten-Schrift bleibt auf dieser Tafel (kein Umzug an eine Wand)
  if (hinten) back(m, 'Y', pl - 0.5, a0, a0 + w, z0, z0 + h, (o, u, v) => { const e = u < 0.5 || v < 0.5 || u > w - 0.5 || v > h - 0.5; o.c = e ? rim : bg; o.bias = 0.9; if (gl && !e) o.e = E(bg, gl * 0.35); });
  lines.forEach((s, k) => { if (!s.trim()) return; const r = txt(s), x = Math.round(a0 + (w - r[0].length) / 2 + 0.5), z = Math.round(z0 + 1.2 + (lines.length - 1 - k) * ZH);
    if (hinten) rueckText(m, pl - 0.5, x, z, r, fg, gl || 0); else if (f === 'y') HD.pixTextN(m, pl, x, z, r, fg, gl || 0); else HD.bitmapN(m, f, pl + 0.15, x, z, r, { '#': gl ? { c: fg, e: E(fg, gl) } : fg }, 1, 0.5); });
  return w; }
// Schrift auf der Rückseite einer Tafel (Drehung 1/2), nicht gespiegelt lesbar; jeder Buchstabe steht aufrecht (wie pixText in world-art.js)
function rueckText(m, yb, a0, z0, rows, col, glow) { const hd = m.K > 1, R2 = hd ? HD.rows(rows) : rows, H = R2.length, Wd = R2[0].length, st = hd ? 0.5 : 1, mid = [];
  for (let c = 0; c < Wd;) { const on = q => R2.some(r => r[q] === '#'); if (!on(c)) { mid[c] = c; c++; continue; } let e = c; while (e + 1 < Wd && on(e + 1)) e++; for (let q = c; q <= e; q++) mid[q] = (c + e) / 2; c = e + 1; }
  for (let r = 0; r < H; r++) for (let c = 0; c < Wd; c++) { const cs = Wd - 1 - c; if (R2[H - 1 - r][cs] !== '#') continue; const X = a0 + c * st, fr = (c - (Wd - 1 - mid[cs])) * st / 2, o = m.reset(); o.c = col; if (glow) o.e = E(col, glow); o.bias = 3.2; o.sp = 0.1; o.fine = hd; m.put(X, yb, z0 + r * st + (m.rot === 1 ? -fr : fr), 0, -1, 0); } }
// ---------- Wände, Böden, Dächer ----------
const mPutz = (col, s, sock) => HD.on() ? HD.mPutz(col, s, sock) : (o, u, v, X, Y, Z) => { let c = mulc(col, (0.93 + fbm(u * 0.3, v * 0.3, s, 2) * 0.14) * (0.95 + 0.07 * Math.min(1, v / 12))); if (fbm(u * 0.5, v * 0.12, s + 11, 2) > 0.7) c = mulc(c, 0.93); if (Z < 2.4) c = mulc(sock || mulc(col, 0.6), 0.9 + hash(Math.floor(u), Math.floor(v), s) * 0.15); o.c = c; o.sp = 0.04; };
const mKlinker = (c1, c2, s) => HD.on() ? HD.mKlinker(c1, c2, s) : (o, u, v) => { const r = Math.floor(v / 2), off = (r % 2) * 2, b = Math.floor((u + off) / 4), edge = ((u + off) % 4) < 0.5 || (v % 2) < 0.5; o.c = mulc(mixc(c1, c2, hash(b, r, s)), (edge ? 0.72 : 0.9 + hash(b, r, s + 1) * 0.22)); o.sp = 0.05; };
// alte Wand: Grundmaterial + Ruß/Moos/Flecken (k = Stärke 0..1)
const alt = (mat, s, k) => (o, u, v, X, Y, Z, f) => { mat(o, u, v, X, Y, Z, f); const n = fbm(u * 0.16 + 3, v * 0.2, s, 3); if (n > 0.62 - k * 0.2) o.c = mixc(o.c, SOOT, Math.min(0.6, (n - 0.5) * 2.2 * k)); if (v < 5 && fbm(u * 0.4, v * 0.5, s + 5, 2) > 0.58) o.c = mixc(o.c, C.moss, 0.5 * k); };
const mBlech = (col, s, rost) => (o, u, v, X, Y, Z, f) => { const k = (u % 2) * Math.PI; let c = mulc(col, 0.84 + 0.16 * Math.cos(k)); if (fbm(u * 0.5, v * 0.07, s, 2) > (rost === undefined ? 0.7 : 1 - rost)) c = mixc(c, RUST, 0.5); o.c = c; const d = Math.sin(k) * 0.45; o.dn = f === 'x' ? [0, d, 0] : [d, 0, 0]; o.sp = 0.35; o.sh = 20; };
const rSlate = (set, s, moss) => (o, u, v, X, Y) => slate(o, u, v, X, Y, s, set[0], set[1], set[2], moss === undefined ? -1 : moss);
const LAWN = (o, u, v, X, Y) => { const s = Math.floor((X + Y) / 3) % 2; o.c = mulc(s ? P.rasen : P.rasen2, 0.92 + hash(Math.floor(X * 2), Math.floor(Y * 2), 811) * 0.16); if (HD.on()) HD.lawn(o, X, Y); };
const WILD = s => (o, u, v, X, Y) => { const n = fbm(X * 0.13, Y * 0.13, s, 3), h = hash(Math.floor(X * 2), Math.floor(Y * 2), s + 1); o.c = mulc(n > 0.56 ? C.gDry : n > 0.42 ? C.g3 : C.g2, 0.78 + h * 0.4); if (h > 0.985) o.c = pick(Math.floor(h * 9000), C.fl); };
const GRAVEL = (o, u, v, X, Y) => { if (WART.K2.hd.fein()) return WART.K2.hd.kies(o, X, Y, P.kies, P.kies2, 813); o.c = mulc(hash(Math.floor(X * 2), Math.floor(Y * 2), 813) > 0.5 ? P.kies : P.kies2, 0.9 + hash(Math.floor(X * 3), Math.floor(Y * 3), 814) * 0.2); };
const PAVE = (o, u, v, X, Y) => { if (HD.on()) return HD.pave(o, X, Y); const e = (Math.floor(X) % 3 === 0) || (Math.floor(Y) % 3 === 0); o.c = mulc(P.stein, e ? 0.78 : 0.95 + hash(Math.floor(X / 3), Math.floor(Y / 3), 812) * 0.12); };
const ASPH = (o, u, v, X, Y) => { if (WART.K2.hd.fein()) return WART.K2.hd.asph(o, X, Y, P.asphalt, 815); o.c = mulc(P.asphalt, 0.9 + hash(Math.floor(X * 2), Math.floor(Y * 2), 815) * 0.2); };
const COBBLE = s => (o, u, v, X, Y) => { const r = Math.floor(Y / 2), b = Math.floor((X + (r % 2)) / 2), e = (Y % 2) < 0.5 || ((X + (r % 2)) % 2) < 0.5; o.c = mulc(mixc(P.steinD, P.betonD, hash(b, r, s)), e ? 0.62 : 0.85 + hash(b, r, s + 1) * 0.3); };
// Rückwand-Fläche für die gedrehten Ansichten: f = 'Y' (zeigt nach −Y) | 'X' (zeigt nach −X). In der Grundansicht unsichtbar → wird dort gar nicht erst gerechnet.
function back(m, f, pl, a0, a1, z0, z1, fn) { if (!m.rot || m.rec) return; const fine = m.K > 1; for (let a = a0; a <= a1 + 1e-6; a += 0.5) for (let Z = z0; Z <= z1 + 1e-6; Z += 0.5) { const o = m.reset(); o.bias = 0.3; o.fine = fine; fn(o, a - a0, Z - z0, a, Z); if (o.skip) continue; if (f === 'Y') m.put(a, pl, Z, 0, -1, 0); else m.put(pl, a, Z, -1, 0, 0); } }
// Fenster auf einer Rückwand (schlicht, gleiche Maße wie vorne). st: 0 dunkel, sonst Leuchtstärke; op.inner wie bei win
function winB(m, f, pl, a, z, w, h, op) { op = op || {}; const fr = op.fr || P.weiss, lit = op.lit === undefined ? 1 : op.lit, glow = op.glow || P.warm, r = w / 2, t = m.K > 1 ? 0.5 : 0.9;
  back(m, f, pl, a, a + w, z, z + h, (o, u, v) => { if (op.arch && v > h - r) { const d = (u - r) ** 2 + (v - (h - r)) ** 2; if (d > r * r + 0.3) { o.skip = true; return; } if (d > (r - t) ** 2) { o.c = fr; return; } }
    if (u < t || v < t || u > w - t || v > h - t || (op.bars !== 0 && Math.abs(u - w / 2) < t / 2 + 0.1) || (op.bars === 2 && Math.abs(v - h * 0.55) < t / 2 + 0.1)) { o.c = fr; return; }
    o.c = op.glass || (v > h * 0.5 ? GLAS_O : GLAS_U); o.sp = 0.9; o.sh = 60; if (lit) o.e = E(glow, lit); if (op.inner) op.inner(o, u, v); });
  if (op.sill !== 0) back(m, f, pl - 0.2, a - 0.5, a + w + 0.5, z - 1, z - 0.5, o => { o.c = op.sill || P.stein; o.bias = 0.4; }); }
// Fensterreihe rund um einen Baukörper (alle vier Seiten). n = Fenster je Seite [x-Seiten, y-Seiten]; lit(k) → Leuchtstärke je Fenster
function fenster(m, x0, y0, x1, y1, z, w, h, nx, ny, op, lit, skip) { const pos = (a0, a1, n) => { const out = [], g = (a1 - a0 - n * w) / (n + 1); for (let k = 0; k < n; k++) out.push(a0 + g + k * (w + g)); return out; };
  pos(x0, x1, nx).forEach((a, k) => { if (skip && skip('y', k)) return; const o = Object.assign({}, op, { lit: lit ? lit(k) : op.lit }); win(m, 'y', y1, a, z, w, h, o); winB(m, 'Y', y0, a, z, w, h, Object.assign({}, op, { lit: lit ? lit(k + 31) : op.lit, sh: 0, box: 0 })); });
  pos(y0, y1, ny).forEach((a, k) => { if (skip && skip('x', k)) return; const o = Object.assign({}, op, { lit: lit ? lit(k + 7) : op.lit }); win(m, 'x', x1, a, z, w, h, o); winB(m, 'X', x0, a, z, w, h, Object.assign({}, op, { lit: lit ? lit(k + 53) : op.lit, sh: 0, box: 0 })); }); }
// Tür (normal: wie art-neu.js; HD: feine Tür aus world-art.js)
function door(m, f, pl, a, w, h, op) { if (m.K > 1) return HD.door(m, f, pl, a, w, h, op);
  op = op || {}; const col = op.col || P.braun, fr = op.fr || P.weiss, r = w / 2, z0 = op.z || 0;
  Q(m, f, pl + 0.3, a, a + w, z0, z0 + h, (o, u, v) => { o.bias = 0.3;
    if (op.arch && v > h - r) { const d = (u - r) ** 2 + (v - (h - r)) ** 2; if (d > r * r) { o.skip = true; return; } if (d > (r - 0.9) ** 2) { o.c = fr; return; } }
    if (u < 0.8 || u > w - 0.8 || v > h - 0.8) { o.c = fr; return; } if (op.dbl && Math.abs(u - w / 2) < 0.4) { o.c = mulc(col, 0.5); return; }
    if (op.glass && v > h * (op.glass === 2 ? 0.12 : 0.45) && v < h - 1.8 && u > 1.6 && u < w - 1.6) { o.c = P.glas; o.sp = 0.9; o.sh = 60; o.e = E(op.glow || P.warm, 0.9); return; }
    o.c = mulc(col, (Math.floor(u / 1.5) % 2 ? 0.88 : 1) * (0.92 + hash(Math.floor(u), Math.floor(v), 9) * 0.14)); o.sp = 0.1; if (Math.abs(u - (op.dbl ? w / 2 - 1 : w - 1.9)) < 0.5 && Math.abs(v - h * 0.45) < 0.5) { o.c = P.gold; o.sp = 0.8; o.sh = 40; } });
  if (op.step !== 0) { const sc = op.stepC || P.stein; f === 'y' ? m.box(a - 0.8, pl, 0, a + w + 0.8, pl + 2, 1, mFlat(sc)) : m.box(pl, a - 0.8, 0, pl + 2, a + w + 0.8, 1, mFlat(sc)); }
  const c = a + w / 2; m.door = f === 'y' ? [c / 16, (pl + 4) / 16] : [(pl + 4) / 16, c / 16]; }
function awning(m, f, pl, a0, a1, zt, d, drop, c1, c2, sw) { if (m.K > 2) return WART.K2.hd.awning(m, f, pl, a0, a1, zt, d, drop, c1, c2, sw); const L = Math.hypot(d, drop); sw = sw || 2;
  for (let t = 0; t <= 1.0001; t += (m.K > 1 ? 0.25 : 0.45) / L) for (let A = a0; A <= a1 + 1e-6; A += m.h5) { const o = m.reset(); o.c = mulc(Math.floor((A - a0) / sw) % 2 ? c1 : c2, 0.9 + t * 0.15); o.bias = 0.45; const z = zt - t * drop; if (f === 'y') m.put(A, pl + t * d, z, 0, drop, d); else m.put(pl + t * d, A, z, drop, 0, d); }
  Q(m, f, pl + d, a0, a1, zt - drop - 1.4, zt - drop, (o, u, v) => { o.c = mulc(Math.floor(u / sw) % 2 ? c1 : c2, v < 0.5 && Math.floor(u) % 2 ? 0.6 : 0.85); o.bias = 0.5; }); }
// Walm-/Mansarddach: vier geneigte Flächen (alle Drehungen), oben flach (inset < halbe Breite) oder spitz. hole(X, Y) → true = Loch (Ruine)
function walm(m, x0, y0, x1, y1, zb, rise, inset, mat, topMat, hole) { const L = Math.hypot(rise, inset), dt = (m.K > 1 ? 0.25 : 0.45) / L, ov = 0.6, put = (X, Y, Z, nx, ny, u, v) => { const o = m.reset(); mat(o, u, v, X, Y, Z); o.bias = 0.3; if (X < x0 + 0.2 || X > x1 - 0.2 || Y < y0 + 0.2 || Y > y1 - 0.2) o.noH = true; if (hole && hole(X, Y, Z)) { o.c = mulc(DARK, 1 + hash(Math.floor(X), Math.floor(Y), 5)); o.sp = 0; o.dn = null; if (((X + Y) % 3) < 0.6) o.c = C.woodD; } m.put(X, Y, Z, nx, ny, inset); };
  for (let t = -ov / inset; t <= 1 + 1e-6; t += dt) { const i = inset * t, Z = zb + rise * t, u = (t + ov / inset) * L;
    for (let X = x0 + i; X <= x1 - i + 1e-6; X += 0.5) { put(X, y1 - i, Z, 0, rise, u, X - x0); put(X, y0 + i, Z, 0, -rise, u, X - x0); }
    for (let Y = y0 + i; Y <= y1 - i + 1e-6; Y += 0.5) { put(x1 - i, Y, Z, rise, 0, u, y1 - Y); put(x0 + i, Y, Z, -rise, 0, u, y1 - Y); } }
  if (topMat && x1 - x0 > 2 * inset + 0.6) m.top(x0 + inset, y0 + inset, x1 - inset, y1 - inset, zb + rise, (o, u, v, X, Y) => { topMat(o, u, v, X, Y); o.bias = 0.35; });
  // Traufkante hell
  for (let X = x0 - ov; X <= x1 + ov; X += m.h5) for (const [Y, ny] of [[y1 + ov, 1], [y0 - ov, -1]]) { const o = m.reset(); o.c = P.cremeD; o.bias = 0.35; o.noH = true; m.put(X, Y, zb - rise * ov / inset - 0.5, 0, ny, 0.2); }
  for (let Y = y0 - ov; Y <= y1 + ov; Y += m.h5) for (const [X, nx] of [[x1 + ov, 1], [x0 - ov, -1]]) { const o = m.reset(); o.c = P.cremeD; o.bias = 0.35; o.noH = true; m.put(X, Y, zb - rise * ov / inset - 0.5, nx, 0, 0.2); } }
// Gesims rund um einen Baukörper (steht d über; zählt nicht zum Höhenfeld, damit in den gedrehten Ansichten keine Scheinwand entsteht)
function sims(m, x0, y0, x1, y1, z, h, col, d) { d = d === undefined ? 0.5 : d; const mt = o => { o.c = col; o.noH = true; }; m.box(x0 - d, y0 - d, z, x1 + d, y1 + d, z + h, mt); back(m, 'Y', y0 - d, x0 - d, x1 + d, z, z + h, o => { o.c = col; }); back(m, 'X', x0 - d, y0 - d, y1 + d, z, z + h, o => { o.c = col; }); }
// Efeu / Bewuchs auf einer Vorderwand
function efeu(m, f, pl, a0, a1, z0, z1, s, dens) { Q(m, f, pl + 0.3, a0, a1, z0, z1, (o, u, v) => { const n = fbm((a0 + u) * 0.22, (z0 + v) * 0.2, s, 3) - (v / (z1 - z0)) * 0.3 + (dens || 0); if (n < 0.5) { o.skip = true; return; } const h = hash(Math.floor((a0 + u) * 2), Math.floor((z0 + v) * 2), s + 3); o.c = mulc(h > 0.6 ? C.leaf2 : h > 0.25 ? C.leaf : C.g1, 0.8 + h * 0.5); o.bias = 0.5; o.dn = [(h - 0.5) * 0.8, (h - 0.5) * 0.8, 0.2]; }); }
// vernageltes Fenster
function vernagelt(m, f, pl, a, z, w, h, s) { Q(m, f, pl + 0.25, a, a + w, z, z + h, (o, u, v) => { o.bias = 0.25; const d1 = Math.abs((u / w) - (v / h)) * w, d2 = Math.abs((u / w) - (1 - v / h)) * w, br = d1 < 0.8 || d2 < 0.8 || Math.abs(v - h * 0.5) < 0.7; if (br) { o.c = mulc(C.wood2, 0.75 + hash(Math.floor(u * 2), Math.floor(v), s) * 0.4); return; } o.c = (u < 0.6 || u > w - 0.6 || v > h - 0.6 || v < 0.6) ? lin('#8f8a78') : GLASD; if (o.c === GLASD) o.sp = 0.4; }); }
function busch(m, x, y, r, s, c1, c2) { m.ell(x, y, r * 0.75, r, r, r * 0.9, (o, t, p, X, Y, Z) => { if (WART.K2.hd.fein()) { WART.K2.hd.laub(o, X, Y, Z, s, c1 || P.hecke, c2 || P.hecke2, c2 || P.laub, 0.5, 0.86); o.noH = true; return; } const n = hash(Math.floor(X * 2), Math.floor(Y * 2 + Z * 2), s); o.c = mulc(n > 0.55 ? (c2 || P.hecke2) : (c1 || P.hecke), 0.75 + n * 0.5); o.noH = true; o.dn = [(n - 0.5) * 0.9, (n - 0.5) * 0.7, 0]; }); }
function baum(m, x, y, s, c1, c2, c3, seed, kahl) { s = s || 1; m.tube([x, y, 0], [x, y, 9 * s], 1.1 * s, (o, t, k) => { o.c = mulc(C.bark, 0.85 + hash(Math.floor(t * 3), Math.floor(k * 9), 131) * 0.4); });
  if (kahl) { for (const [dx, dy, dz] of [[-4, 1, 16], [3.5, -1, 17], [0.5, 3.5, 15], [-1, -3, 18], [0, 0, 20]]) m.rod([x, y, 8 * s], [x + dx * s, y + dy * s, dz * s], 0.6 * s, o => { o.c = C.bark2; }); return; }
  for (const [dx, dy, dz, r] of [[0, 0, 15, 6.2], [-3.4, 1.5, 11.5, 4.4], [3.2, -1, 12, 4.6], [0.5, 3.2, 11, 4], [-1, -3, 13, 4.2]]) m.ell(x + dx * s, y + dy * s, dz * s, r * s, r * s, r * s * 0.9, (o, t, p, X, Y, Z) => { if (WART.K2.hd.fein()) return WART.K2.hd.laub(o, X, Y, Z, seed || 151, c1, c2, c3, 0.5, 0.86); const n = hash(Math.floor(X * 2), Math.floor(Y * 2 + Z * 2), seed || 151); o.c = mulc(n > 0.86 ? c3 : n > 0.5 ? c2 : c1, 0.72 + n * 0.5); o.sp = 0.06; o.noH = true; o.dn = [(n - 0.5) * 0.9, (hash(Math.floor(Z * 2), Math.floor(X * 2), 152) - 0.5) * 0.9, 0]; }); }
function hecke(m, x0, y0, x1, y1, h, s) { m.box(x0, y0, 0, x1, y1, h, (o, u, v, X, Y, Z) => { if (WART.K2.hd.fein()) return WART.K2.hd.laub(o, X, Y, Z, s || 3, P.hecke, P.hecke2, P.laub, 0.5, 0.88); const n = hash(Math.floor(X * 2 + Y * 2), Math.floor(Z * 2), s || 3); o.c = mulc(n > 0.55 ? P.hecke2 : P.hecke, 0.75 + n * 0.5); o.dn = [(n - 0.5) * 0.8, (n - 0.5) * 0.6, 0]; }, (o, u, v, X, Y) => { if (WART.K2.hd.fein()) return WART.K2.hd.laub(o, X, Y, h, (s || 3) + 1, P.laub, P.hecke2, P.laub2, 0.5, 0.85); const n = hash(Math.floor(X * 2), Math.floor(Y * 2), (s || 3) + 1); o.c = mulc(n > 0.5 ? P.hecke2 : P.laub, 0.8 + n * 0.45); }); }
function blumen(m, x0, y0, x1, y1, s, cols) { cols = cols || [P.rot, P.gelb, P.rosa, P.weiss, P.koralle]; for (let x = x0; x <= x1; x += 1.5) for (let y = y0; y <= y1; y += 1.5) { const h = hash(Math.floor(x * 3), Math.floor(y * 3), s); m.ell(x + h * 0.6, y + (1 - h) * 0.6, 0.9, 0.85, 0.85, 0.9, (o, t, p) => { o.c = p < 1.25 ? pick(Math.floor(h * 97), cols) : P.laub; }); } }
function kamin(m, x0, y0, x1, y1, z0, z1, c1, c2, rauch) { m.box(x0, y0, z0, x1, y1, z1, mKlinker(c1 || P.klinker, c2 || P.klinker2, 31), (o, u, v) => { o.c = (u > 0.9 && v > 0.9 && u < x1 - x0 - 0.9 && v < y1 - y0 - 0.9) ? C.dark : P.betonD; }); m.box(x0 - 0.5, y0 - 0.5, z1 - 1.2, x1 + 0.5, y1 + 0.5, z1 - 0.4, mFlat(P.betonD)); if (rauch) m.smoke.push([(x0 + x1) / 2, (y0 + y1) / 2, z1 + 1]); }
function fahne(m, x, y, z0, h, c1, c2) { m.tube([x, y, z0], [x, y, z0 + h], 0.3, o => { o.c = P.weiss; o.sp = 0.3; }); m.ell(x, y, z0 + h + 0.4, 0.5, 0.5, 0.5, o => { o.c = GOLD; o.sp = 0.8; }); for (let u = 0; u <= 5; u += m.h5) for (let v = 0; v <= 3; v += m.h5) { const o = m.reset(); o.c = v > 1.4 ? c1 : c2; o.bias = 0.3; const w = Math.sin(u * 1.2) * 0.5; m.put(x + u + 0.3, y + w, z0 + h - 3.2 + v + Math.sin(u) * 0.3, 0.3, 1, 0.2); const o2 = m.reset(); o2.c = v > 1.4 ? c1 : c2; o2.bias = 0.3; m.put(x + u + 0.3, y + w - 0.3, z0 + h - 3.2 + v + Math.sin(u) * 0.3, -0.3, -1, 0.2); } }
function laterne(m, x, y, h, col, r) { m.cyl(x, y, 0.8, 0, 1, o => { o.c = IRON; }); m.tube([x, y, 0], [x, y, h], 0.4, o => { o.c = IRON; o.sp = 0.4; }); m.ell(x, y, h + 1.2, 1.15, 1.15, 1.3, o => { o.c = lin('#fff0c0'); o.e = E(col || P.warm, 2.6); o.sp = 0.6; o.noH = true; }); m.cyl(x, y, 0.75, h + 2.3, h + 2.7, o => { o.c = IRON; o.noH = true; }, o => { o.c = IRON2; o.noH = true; }); m.tube([x - 1.3, y, h - 0.2], [x + 1.3, y, h - 0.2], 0.22, o => { o.c = IRON; o.noH = true; }); m.light(x, y, h + 1, r || 38, col || P.warm, 0.85, 'lamp'); }
function brunnen(m, x, y, r) { m.cyl(x, y, r, 0, 1.6, (o, u, v, X, Y, Z) => stoneBlocks(o, u, v, X, Y, Z, 91, 3, 1.6, P.stein, P.steinD), (o, X, Y) => { const d = Math.hypot(X, Y); o.c = d > r - 0.9 ? P.stein : mulc(lin('#4f9ab0'), 0.85 + hash(Math.floor(X * 2), Math.floor(Y * 2), 92) * 0.3); if (d <= r - 0.9) { o.sp = 0.8; o.sh = 50; } }); m.cyl(x, y, 0.7, 1.6, 4.2, o => { o.c = P.stein; }); m.cyl(x, y, 1.9, 4.2, 4.7, o => { o.c = P.steinD; }, o => { o.c = lin('#6fb4c8'); o.sp = 0.8; }); m.tube([x, y, 4.7], [x, y, 7], 0.25, o => { o.c = lin('#d8f0f8'); o.e = E(P.kalt, 0.25); }); }
function unkraut(m, x0, y0, x1, y1, s, n) { for (let k = 0; k < n; k++) { const x = x0 + hash(k, 1, s) * (x1 - x0), y = y0 + hash(k, 2, s) * (y1 - y0), h = 1.2 + hash(k, 3, s) * 2.6; m.rod([x, y, 0], [x + (hash(k, 4, s) - 0.5), y + (hash(k, 5, s) - 0.5), h], 0.3, o => { o.c = hash(k, 6, s) > 0.5 ? C.gDry : C.g3; }); } }
const litFn = (s, q, hi, lo) => k => hash(k, 3, s) < q ? (hi || 1.15) + hash(k, 9, s) * 0.3 : (lo === undefined ? 0.1 : lo);

// ==================== The Fogwick Grand ====================
// Fenster von Zimmer 13 (oberstes Turmzimmer, auf allen vier Seiten): st 0 dunkel, 1 Vorhang zugezogen (schwaches Licht), 2 Licht an
function zimmer13(m, st, tx0, ty0, tx1, ty1, z, ruin) { const w = 4, h = 6.5, fr = ruin ? lin('#8f8a78') : P.weiss, cx = (tx0 + tx1) / 2 - w / 2, cy = (ty0 + ty1) / 2 - w / 2;
  const inner = (o, u, v) => { if (st === 0) { o.c = v > h * 0.5 ? lin('#22303c') : GLASD; o.e = null; o.sp = 0.7; }
    else if (st === 1) { const fold = Math.abs(((u * 2) % 1.5) - 0.75) < 0.2; o.c = mulc(lin('#e6d2c4'), fold ? 0.78 : 1); o.e = E(P.warm, fold ? 0.2 : 0.32); o.sp = 0.1; if (Math.abs(u - w / 2) < 0.3) o.c = mulc(lin('#c9b2a4'), 0.8); }
    else { const side = u < 1.5 || u > w - 1.5; o.c = side ? lin('#f0dcc8') : lin('#fff2c4'); o.e = E(lin('#ffcf82'), side ? 1.6 : 4); o.sp = 0.3; } };
  const op = { fr, arch: 1, bars: 0, lit: st ? 1 : 0, inner, sill: ruin ? lin('#8f8a78') : P.stein };
  win(m, 'y', ty1, cx, z, w, h, op); win(m, 'x', tx1, cy, z, w, h, op); winB(m, 'Y', ty0, cx, z, w, h, op); winB(m, 'X', tx0, cy, z, w, h, op);
  if (st === 2) { m.light((tx0 + tx1) / 2, ty1 + 4, z + 3, 34, lin('#ffcf82'), 1.1, 'win'); m.light(tx1 + 4, (ty0 + ty1) / 2, z + 3, 34, lin('#ffcf82'), 1.1, 'win'); m.light((tx0 + tx1) / 2, ty0 - 4, z + 3, 34, lin('#ffcf82'), 1.1, 'win'); m.light(tx0 - 4, (ty0 + ty1) / 2, z + 3, 34, lin('#ffcf82'), 1.1, 'win'); }
  else if (st === 1) m.light((tx0 + tx1) / 2, ty1 + 3, z + 3, 18, P.warm, 0.3, 'win'); }
function grand(m, v, lv) {
  const ruin = lv === 0, st13 = ((v | 0) % 3 + 3) % 3, W = 64, H = 48;
  const wc = ruin ? lin('#b3ab97') : lv >= 3 ? lin('#f4ead0') : lin('#efe3c6'), wall = s => ruin ? alt(mPutz(wc, s, lin('#77705f')), s + 40, 1) : mPutz(wc, s, lin('#a89c84'));
  const RS = ruin ? [lin('#4d5a50'), lin('#42504a'), lin('#59665a')] : [P.zGruen, P.zGruen2, P.zGruen3], roof = s => rSlate(RS, s, ruin ? 0.5 : -1), lead = (o, u, v, X, Y) => { o.c = mulc(ruin ? lin('#5d6468') : lin('#7d8a90'), 0.9 + hash(Math.floor(X), Math.floor(Y), 77) * 0.14); o.sp = 0.25; };
  const trim = ruin ? lin('#8f8a78') : P.weiss, q = ruin ? 0 : [0, 0.34, 0.48, 0.62, 0.78][lv], wop = { fr: trim, bars: 2, sill: ruin ? lin('#8f8a78') : P.stein, glow: P.warm };
  const lit = s => ruin ? (() => 0) : litFn(s, q), dunkel = ruin ? { glass: GLASD } : {};
  // ----- Boden: Rasen, Kiesvorfahrt, Weg -----
  gnd(m, 0.5, 0.5, W - 0.5, H - 0.5, (o, u, vv, X, Y) => { const drive = Y > 33.5 && Y < 45.5 && X > 21 && X < 62 && !(Y > 37 && Y < 42.5 && X > 28 && X < 41 && Math.hypot((X - 34.5) / 6.5, (Y - 39.7) / 2.9) < 1);
    if (ruin) { WILD(701)(o, u, vv, X, Y); if (drive && fbm(X * 0.3, Y * 0.3, 702, 2) > 0.45) { GRAVEL(o, u, vv, X, Y); o.c = mulc(o.c, 0.8); } return; }
    if (drive) GRAVEL(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  // ----- Hauptbau: 3 Geschosse, Mansarddach -----
  const x0 = 19, x1 = 49, y0 = 10, y1 = 30, hM = 30;
  m.box(x0, y0, 0, x1, y1, hM, wall(711), lead);
  sims(m, x0, y0, x1, y1, 10.4, 0.8, trim, 0.5); sims(m, x0, y0, x1, y1, hM - 0.4, 1, trim, 0.7);
  const skipDoor = (f, k) => f === 'y' && k === 2;
  if (ruin) { // Erdgeschoss vernagelt, oben blinde Scheiben
    for (let k = 0; k < 5; k++) if (k !== 2) vernagelt(m, 'y', y1, 21.6 + k * 5.6 + (k > 2 ? 0.4 : 0), 3, 3.4, 6, 720 + k); for (let k = 0; k < 3; k++) vernagelt(m, 'x', x1, 12.4 + k * 6, 3, 3.4, 6, 730 + k);
    fenster(m, x0, y0, x1, y1, 14, 3.2, 6, 5, 3, Object.assign({}, wop, dunkel, { lit: 0 }), null, (f, k) => f === 'y' && k === 3); vernagelt(m, 'y', y1, 38.6, 14, 3.2, 6, 741);
    fenster(m, x0, y0, x1, y1, 22.6, 3.2, 5.4, 5, 3, Object.assign({}, wop, dunkel, { lit: 0 }));
  } else {
    fenster(m, x0, y0, x1, y1, 3, 3.4, 6.2, 5, 3, Object.assign({}, wop, { arch: 1, bars: 1 }), lit(712), skipDoor);
    fenster(m, x0, y0, x1, y1, 14, 3.2, 6, 5, 3, Object.assign({}, wop, lv >= 2 ? { sh: lin('#4e6e58') } : {}, lv >= 4 ? { box: 1 } : {}), lit(713));
    fenster(m, x0, y0, x1, y1, 22.6, 3.2, 5.4, 5, 3, wop, lit(714));
  }
  // Eingang mit Vordach auf zwei Säulen und Freitreppe
  const dx = 31.2;
  m.box(dx - 2.4, y1, 0, dx + 8, y1 + 4.6, 1, mFlat(ruin ? lin('#8a8578') : P.stein)); m.box(dx - 1.4, y1 + 4.6, 0, dx + 7, y1 + 5.8, 0.5, mFlat(ruin ? lin('#7d786c') : P.steinD));
  if (ruin) { vernagelt(m, 'y', y1, dx, 1, 5.6, 8, 745); m.door = [(dx + 2.8) / 16, (y1 + 6.5) / 16]; }
  else door(m, 'y', y1, dx, 5.6, 8.6, { col: lv >= 3 ? lin('#6a2a2e') : lin('#5a3a24'), fr: trim, glass: 1, dbl: 1, arch: 1, step: 0, z: 1 });
  for (const cxp of [dx - 1.6, dx + 7.2]) m.cyl(cxp, y1 + 3.8, 0.75, 1, 10.4, (o, u, vv) => { o.c = mulc(trim, 0.9 + 0.1 * Math.cos(u * 3)); if (ruin && fbm(u, vv * 0.3, 746, 2) > 0.55) o.c = mixc(o.c, C.moss, 0.5); });
  m.box(dx - 2.8, y1, 10.4, dx + 8.4, y1 + 4.8, 11.8, (o, u, vv) => { o.c = vv > 0.9 ? trim : mulc(trim, 0.8); }, (o, u, vv, X, Y) => { o.c = ruin ? lin('#6a6e68') : lv >= 3 ? WINE : P.zGruen; });
  if (!ruin && lv >= 3) for (const a of [21.6, 27.2, 39, 44.6]) awning(m, 'y', y1, a - 0.6, a + 4, 10.2, 2.6, 1.3, WINE, CREAM, 1);
  if (!ruin) { m.light(dx + 2.8, y1 + 6, 6, 30, P.warm, 0.7, 'lamp'); Q(m, 'y', y1 + 4.9, dx + 2.2, dx + 3.4, 9.2, 10.2, o => { o.c = lin('#fff0c0'); o.e = E(P.warm, 2.4); o.bias = 0.6; }); }
  // Mansarddach + Gauben + Schornsteine
  const holeM = ruin ? (X, Y) => fbm(X * 0.16, Y * 0.16, 747, 2) > 0.63 : null;
  walm(m, x0, y0, x1, y1, hM + 0.6, 7, 3.6, roof(715), lead, holeM);
  for (const gx of [24, 32.4, 40.8]) { m.box(gx, y1 - 3.6, hM + 1, gx + 3.4, y1 - 0.9, hM + 5.2, mFlat(trim), (o) => { o.c = RS[1]; }); if (!(ruin && gx > 30 && gx < 34)) win(m, 'y', y1 - 0.9, gx + 0.5, hM + 1.8, 2.4, 2.8, { fr: trim, bars: 1, sill: 0, lit: ruin ? 0 : lit(716)(gx | 0), glass: ruin ? GLASD : undefined }); }
  for (const gy of [14, 22]) { m.box(x1 - 3.6, gy, hM + 1, x1 - 0.9, gy + 3.4, hM + 5.2, mFlat(trim), (o) => { o.c = RS[1]; }); win(m, 'x', x1 - 0.9, gy + 0.5, hM + 1.8, 2.4, 2.8, { fr: trim, bars: 1, sill: 0, lit: ruin ? 0 : lit(717)(gy), glass: ruin ? GLASD : undefined }); }
  kamin(m, 23, 23.2, 26, 26, hM + 7.6, hM + (ruin ? 10 : 13.5), ruin ? BRICKO : P.klinker, ruin ? BRICKO2 : P.klinker2, !ruin);
  kamin(m, 42.5, 23.2, 45.5, 26, hM + 7.6, hM + 13.5, ruin ? BRICKO : P.klinker, ruin ? BRICKO2 : P.klinker2, !ruin && lv >= 3);
  // ----- Dachschild FOGWICK / GRAND auf dem flachen Dach (in der Ruine fehlen Buchstaben, kein Licht) -----
  { const sy = 19, sz = hM + 11.6, sx = 19.5; for (const px of [sx + 2, sx + 15, sx + 28]) { m.tube([px, sy - 0.4, hM + 7.6], [px, sy - 0.4, sz + 0.4], 0.4, o => { o.c = ruin ? RUST2 : IRON; }); }
    const bg = ruin ? lin('#3d3a34') : lin('#17302a'), fg = ruin ? lin('#9c8f6c') : GOLD, glow = ruin ? 0 : lv >= 4 ? 2.2 : lv >= 2 ? 1.5 : 1;
    tafel(m, 'y', sy, sx, sz, ruin ? ['FOGW CK', 'GR ND'] : ['FOGWICK', 'GRAND'], bg, fg, { w: 30, glow, rim: ruin ? RUST2 : BRASSD, bg: ruin ? (o, u, vv) => { if (fbm(u * 0.4, vv * 0.4, 748, 2) > 0.6) o.c = mixc(o.c, RUST, 0.6); } : null });
    if (!ruin && lv >= 4) for (let u = 0.5; u <= 29.5; u += 1.5) for (const zz of [sz + 0.2, sz + 14]) { const o = m.reset(); o.c = lin('#fff2c0'); o.e = E(P.warm, 2.6); o.bias = 0.9; o.fine = m.K > 1; m.put(sx + u, sy + 0.2, zz, 0, 1, 0); }
    if (!ruin) m.light(sx + 15, sy + 6, sz + 6, 40, GOLD, 0.5 + lv * 0.1, 'lamp'); }
  // ----- Turm mit Zimmer 13 (links), Spitzdach -----
  const tx0 = 3, tx1 = 13, ty0 = 16, ty1 = 26, hT = 48;
  m.box(tx0, ty0, 0, tx1, ty1, hT, wall(721), lead);
  for (const zz of [10.4, 20.6, 35.4]) sims(m, tx0, ty0, tx1, ty1, zz, 0.8, trim, 0.5); sims(m, tx0, ty0, tx1, ty1, hT - 0.4, 1.1, trim, 0.8);
  for (const [zz, hh] of [[3, 5.6], [13, 5.6], [24, 6.4]]) { if (ruin && zz < 5) { vernagelt(m, 'y', ty1, 6.4, zz, 3.2, hh, 750); vernagelt(m, 'x', tx1, 19.4, zz, 3.2, hh, 751); } else fenster(m, tx0, ty0, tx1, ty1, zz, 3.2, hh, 1, 1, Object.assign({}, wop, dunkel, { bars: 1 }), ruin ? () => 0 : lit(722 + zz)); }
  zimmer13(m, st13, tx0, ty0, tx1, ty1, 38.4, ruin);
  walm(m, tx0, ty0, tx1, ty1, hT + 0.7, 12, 5.3, roof(723), null, ruin ? (X, Y, Z) => Z < hT + 6 && fbm(X * 0.3, Y * 0.3 + Z * 0.2, 752, 2) > 0.66 : null);
  m.tube([8, 21, hT + 12], [8, 21, hT + 16.5], 0.3, o => { o.c = ruin ? RUST2 : BRASS; o.sp = 0.7; }); if (!ruin) m.ell(8, 21, hT + 17, 0.9, 0.9, 0.9, o => { o.c = GOLD; o.sp = 0.9; o.sh = 50; });
  // Verbindungsbau (Galerie) zwischen Turm und Hauptbau
  if (ruin) { m.box(13, 15, 0, 19, 24, 6, alt(mPutz(wc, 753, lin('#77705f')), 754, 1), (o, u, vv, X, Y) => { o.c = hash(Math.floor(X), Math.floor(Y), 755) > 0.5 ? C.g2 : lin('#6e695c'); }); for (let k = 0; k < 4; k++) m.box(13 + k * 1.6, 23, 6, 14.2 + k * 1.6, 24, 6 + hash(k, 1, 756) * 5, alt(mPutz(wc, 757), 758, 1)); }
  else { m.box(13, 15, 0, 19, 24, 20, wall(724), lead); sims(m, 13, 15, 19, 24, 20, 0.8, trim, 0.4); for (const zz of [3, 13]) { win(m, 'y', 24, 14.4, zz, 3.2, zz < 5 ? 6.2 : 5.6, Object.assign({}, wop, { arch: zz < 5, lit: lit(725)(zz) })); winB(m, 'Y', 15, 14.4, zz, 3.2, 5.6, Object.assign({}, wop, { lit: lit(726)(zz) })); } }
  // ----- Ostflügel (ab Stufe 2; Stufe 4 mit drittem Geschoss), vorher Garten bzw. Mauerreste -----
  const ex0 = 49, ex1 = 62, ey0 = 12, ey1 = 28;
  if (ruin) { for (let k = 0; k < 9; k++) { const a = ex0 + k * 1.45; m.box(a, ey1 - 1, 0, a + 1.45, ey1, 3 + hash(k, 2, 760) * 9, alt(mPutz(wc, 761), 762, 1)); } for (let k = 0; k < 11; k++) { const a = ey0 + k * 1.45; m.box(ex1 - 1, a, 0, ex1, a + 1.45, 2 + hash(k, 3, 763) * 10, alt(mPutz(wc, 764), 765, 1)); }
    efeu(m, 'y', ey1, ex0, ex1, 0, 9, 766, 0.12); busch(m, 54, 20, 3.2, 767, C.g1, C.leaf); busch(m, 58, 23, 2.4, 768, C.leaf, C.g3); baum(m, 55.5, 37.5, 0.8, C.leaf, C.leaf2, C.g3, 769, true); }
  else if (lv < 2) { hecke(m, 50.5, 13, 61.5, 14.4, 2.6, 771); hecke(m, 60.1, 13, 61.5, 27, 2.6, 772); blumen(m, 52, 17, 58, 25, 773); m.box(54, 26, 0, 58, 27.4, 1.6, mFlat(P.braun)); bench(m, 53, 22, 'x', P.zGruen); }
  else { const eh = lv >= 4 ? 30 : 20; m.box(ex0, ey0, 0, ex1, ey1, eh, wall(731), lead); sims(m, ex0, ey0, ex1, ey1, 10.4, 0.8, trim, 0.5); sims(m, ex0, ey0, ex1, ey1, eh - 0.4, 1, trim, 0.7);
    fenster(m, ex0, ey0, ex1, ey1, 3, 3.2, 6.2, 2, 2, Object.assign({}, wop, { arch: 1, bars: 1 }), lit(732)); fenster(m, ex0, ey0, ex1, ey1, 14, 3.2, 5.4, 2, 2, Object.assign({}, wop, { sh: lin('#4e6e58') }), lit(733)); if (lv >= 4) fenster(m, ex0, ey0, ex1, ey1, 22.6, 3.2, 5.4, 2, 2, wop, lit(734));
    walm(m, ex0, ey0, ex1, ey1, eh + 0.6, 6, 3.4, roof(735), lead); if (lv >= 3) for (const a of [51.2, 57]) awning(m, 'y', ey1, a - 0.5, a + 3.8, 10.2, 2.4, 1.2, WINE, CREAM, 1); }
  // ----- Ballsaal (ab Stufe 3): hoher Saal mit Bogenfenstern und Glaslaterne; vorher Terrasse bzw. Trümmer -----
  const bx0 = 4, bx1 = 19, by0 = 28, by1 = 41;
  if (ruin) { for (let k = 0; k < 10; k++) { const a = bx0 + k * 1.5; m.box(a, by1 - 1, 0, a + 1.5, by1, 1 + hash(k, 4, 780) * 6, alt(mPutz(wc, 781), 782, 1)); } for (let k = 0; k < 8; k++) { const a = by0 + k * 1.6; m.box(bx1 - 1, a, 0, bx1, a + 1.6, 1 + hash(k, 5, 783) * 5, alt(mPutz(wc, 784), 785, 1)); } unkraut(m, 5, 29, 18, 40, 786, 26); busch(m, 9, 34, 2.8, 787, C.g1, C.leaf); }
  else if (lv < 3) { m.box(bx0, by0 + 1, 0, bx1, by1, 0.8, (o, u, vv, X, Y, Z) => stoneBlocks(o, u, vv, X, Y, Z, 791, 4, 0.8, P.stein, P.steinD), PAVE); hecke(m, bx0, by1 - 1.2, bx1 - 4, by1, 2.4, 792); if (lv >= 2) { bench(m, 7, 34, 'x', P.zGruen); for (const [px, py] of [[13, 32], [15.5, 37]]) { m.cyl(px, py, 1.6, 2.6, 3, o => { o.c = P.weiss; }, o => { o.c = P.weiss; }); m.tube([px, py, 0.8], [px, py, 2.8], 0.25, o => { o.c = IRON; }); } } blumen(m, 5, 30.5, 10, 32, 793); }
  else { const bh = 14; m.box(bx0, by0, 0, bx1, by1, bh, wall(741), lead); sims(m, bx0, by0, bx1, by1, bh - 0.4, 1, trim, 0.5);
    for (const a of [5.6, 10.2, 14.8]) { win(m, 'y', by1, a, 2.4, 3, 9, { fr: trim, arch: 1, bars: 1, lit: lit(742)(a | 0) + 0.5, glow: lin('#ffd08a'), sill: P.stein }); }
    for (const a of [29.4, 33.6, 37.8]) win(m, 'x', bx1, a, 2.4, 2.8, 9, { fr: trim, arch: 1, bars: 1, lit: lit(743)(a | 0) + 0.5, glow: lin('#ffd08a'), sill: P.stein });
    for (const a of [30.4, 35.8]) winB(m, 'X', bx0, a, 2.4, 2.8, 9, { fr: trim, arch: 1, bars: 1, lit: 1.2, glow: lin('#ffd08a') });
    for (let a = bx0 + 0.5; a <= bx1 - 0.5; a += 1) { m.box(a - 0.2, by1 - 0.5, bh + 0.6, a + 0.2, by1, bh + 2.2, mFlat(trim)); } m.box(bx0, by1 - 0.6, bh + 2.2, bx1, by1, bh + 2.6, mFlat(trim));
    for (let a = by0 + 0.5; a <= by1 - 0.5; a += 1) { m.box(bx1 - 0.5, a - 0.2, bh + 0.6, bx1, a + 0.2, bh + 2.2, mFlat(trim)); } m.box(bx1 - 0.6, by0, bh + 2.2, bx1, by1, bh + 2.6, mFlat(trim));
    m.cyl(11.5, 34.5, 4, bh + 0.6, bh + 1.6, o => { o.c = trim; }); m.ell(11.5, 34.5, bh + 1.6, 3.8, 3.8, 3.4, (o, t, p) => { const rib = Math.abs(Math.sin(t * 4)) < 0.14 || Math.abs((p * 3) % 1 - 0.5) > 0.42; o.c = rib ? (lv >= 4 ? BRASS : trim) : lin('#9fd0d8'); o.sp = rib ? 0.5 : 0.95; o.sh = 60; if (!rib) o.e = E(lin('#ffd08a'), 1.1); }, null, bh + 1.6); m.light(11.5, 34.5, bh + 6, 30, lin('#ffd08a'), 0.8, 'lamp'); m.light(11, 44, 6, 26, lin('#ffd08a'), 0.6, 'win'); }
  // ----- Garten und Vorfahrt -----
  if (ruin) { efeu(m, 'y', y1, x0, x1, 0, hM, 795, 0.02); efeu(m, 'x', x1, y0, y1, 0, 24, 796, 0); efeu(m, 'y', ty1, tx0, tx1, 0, 34, 797, 0.05); efeu(m, 'x', tx1, ty0, ty1, 12, 30, 798, -0.04);
    unkraut(m, 22, 34, 62, 46, 799, 60); busch(m, 26, 36, 2.2, 800, C.g1, C.leaf); busch(m, 46.5, 41.5, 2.8, 801, C.leaf, C.g3);
    m.box(40, 35, 0, 43.5, 37, 1.2, mKlinker(BRICKO, BRICKO2, 802)); m.box(41, 36, 1.2, 42.4, 37.6, 2, mKlinker(BRICKO, BRICKO2, 803));   // herabgefallene Schornsteinziegel
    m.cyl(34.5, 39.7, 5.6, 0, 1.2, (o, u, vv, X, Y, Z) => { stoneBlocks(o, u, vv, X, Y, Z, 804, 3, 1.2, lin('#8a8578'), lin('#6e695c')); }, (o, X, Y) => { o.c = mulc(Math.hypot(X, Y) > 4.6 ? lin('#8a8578') : C.g2, 0.8 + hash(Math.floor(X), Math.floor(Y), 805) * 0.35); });   // trockener Brunnen
    for (const [px, py] of [[20.5, 46], [61.5, 46]]) { m.box(px - 1, py - 1, 0, px + 1, py + 1, 7 - (px > 30 ? 3 : 0), (o, u, vv, X, Y, Z) => stoneBlocks(o, u, vv, X, Y, Z, 806, 2, 1.5, lin('#8a8578'), lin('#6e695c')), mFlat(lin('#6e695c'))); } }
  else { hecke(m, 1, 44.6, 19.5, 46.4, 2.6, 811); hecke(m, 1, 1.4, 2.6, 15, 3, 812); baum(m, 59, 5.5, 0.78, P.laub, P.laub2, P.laubH, 813); if (lv >= 2) baum(m, 12, 6, 0.7, P.hecke, P.laub, P.laub2, 814);
    for (const [px, py] of [[20.5, 46], [61.5, 46]]) { m.box(px - 1, py - 1, 0, px + 1, py + 1, 6, (o, u, vv, X, Y, Z) => stoneBlocks(o, u, vv, X, Y, Z, 815, 2, 1.5, P.stein, P.steinD), mFlat(P.steinD)); m.ell(px, py, 6.9, 1, 1, 1, o => { o.c = lin('#fff0c0'); o.e = E(P.warm, 2.2); }); m.light(px, py, 7, 26, P.warm, 0.6, 'lamp'); }
    blumen(m, 21, 31.5, 27, 32.2, 816); blumen(m, 41, 31.5, 47.5, 32.2, 817);
    if (lv >= 4) { brunnen(m, 34.5, 39.7, 5); } else { m.cyl(34.5, 39.7, 5.6, 0, 0.9, o => { o.c = P.stein; }, (o, X, Y) => { const d = Math.hypot(X, Y); o.c = d > 4.8 ? P.stein : mulc(P.rasen2, 0.9 + hash(Math.floor(X * 2), Math.floor(Y * 2), 818) * 0.2); }); if (lv >= 2) blumen(m, 32, 38, 37, 41.4, 819, [P.rot, P.weiss, P.gelb]); else busch(m, 34.5, 39.7, 1.8, 820); }
    if (lv >= 2) { laterne(m, 25, 44.6, 9, P.warm); laterne(m, 44, 44.6, 9, P.warm); } if (lv >= 4) { laterne(m, 54, 33.5, 9, P.warm); fahne(m, 21.5, 28.4, hM + 7.6, 9, WINE, CREAM); fahne(m, 46.5, 28.4, hM + 7.6, 9, P.zGruen, CREAM); }
    if (lv >= 3) { bench(m, 50, 43.5, 'x', P.zGruen); for (const px of [22.5, 46.5]) { m.cyl(px, 32.6, 1.2, 0, 1.8, o => { o.c = lin('#b5623c'); }, o => { o.c = P.erde; }); m.ell(px, 32.6, 3.2, 1.5, 1.5, 1.7, (o, t, p, X, Y, Z) => { o.c = mulc(P.hecke2, 0.8 + hash(Math.floor(X * 3), Math.floor(Z * 3), 821) * 0.4); }); } }
    m.light(34, 34, 14, 60, P.warm, 0.25 + lv * 0.06, 'lamp'); }
}
for (let lv = 0; lv <= 4; lv++) def('grand' + lv, 4, 3, 78, (m, v) => grand(m, v, lv));
def('grand', 4, 3, 78, (m, v) => grand(m, v, 1));
// Rückseiten dieser Gebäude sind von Hand gezeichnet (Fenster rundum) → die allgemeine Rückwand-Deko von world-art.js bleibt hier aus
if (K.B2 && K.B2.back) K.B2.back(old => function (m) { if (/^(grand|works|gatehouse|werktor|citybus|k3)/.test(String(m.sid))) return; return old.apply(this, arguments); });

// ==================== Hollow Works ====================
// Sheddach (Sägezahn) entlang X: n Zähne, schräge Blechfläche nach −X, senkrechtes Glasband nach +X
function shed(m, x0, y0, x1, y1, zb, n, rise, roofMat, glass, wallMat) { const w = (x1 - x0) / n, L = Math.hypot(w, rise), dt = m.K > 1 ? 0.25 : 0.45;
  for (let k = 0; k < n; k++) { const xa = x0 + k * w, xb = xa + w;
    for (let d = 0; d <= L + 1e-6; d += dt) { const X = xa + w * d / L, Z = zb + rise * d / L; for (let Y = y0; Y <= y1 + 1e-6; Y += m.h5) { const o = m.reset(); roofMat(o, d, Y - y0, X, Y, Z); o.bias = 0.3; m.put(X, Y, Z, -rise, 0, w); } }
    m.wallX(xb, y0, y1, zb, zb + rise, (o, u, v, X, Y, Z) => glass(o, u, v, k));
    Q(m, 'y', y1, xa, xb, zb, zb + rise, (o, u, v, X, Y, Z) => { if (v > rise * u / w + 0.3) { o.skip = true; return; } wallMat(o, xa - x0 + u, zb + v, X, Y, Z, 'y'); });
    back(m, 'Y', y0, xa, xb, zb, zb + rise, (o, u, v, a, Z) => { if (v > rise * u / w + 0.3) { o.skip = true; return; } wallMat(o, u, zb + v, a, y0, Z, 'y'); }); } }
function schlot(m, x, y, r0, r1, z0, h, c1, c2, s, rauch) { m.cone(x, y, r0, r1, z0, h, (o, t, kk, X, Y, Z) => { const row = Math.floor(Z / 1.5), b = Math.floor(t * 4 + (row % 2) * 0.5), e = (Z % 1.5) < 0.4; o.c = mulc(mixc(c1, c2, hash(b, row, s)), e ? 0.7 : 0.9 + hash(b, row, s + 1) * 0.2); if (kk > 0.9) o.c = mixc(o.c, SOOT, 0.6); if (Math.abs(kk - 0.82) < 0.02 || Math.abs(kk - 0.3) < 0.015) { o.c = IRON2; o.sp = 0.4; } });
  m.cyl(x, y, r1 + 0.5, z0 + h, z0 + h + 1, o => { o.c = P.betonD; o.noH = true; }, (o, X, Y) => { o.c = Math.hypot(X, Y) < r1 - 0.2 ? DARK : P.betonD; o.noH = true; }); if (rauch) m.smoke.push([x, y, z0 + h + 2]); }
function rohr(m, x, y, r, z0, z1, col, rauch, rost) { m.cyl(x, y, r, z0, z1, (o, u, v) => { let c = mulc(col, 0.8 + 0.2 * Math.cos(u / r)); if (rost && fbm(u * 0.4, v * 0.12, 77 + x, 2) > 0.52) c = mixc(c, RUST, 0.7); if ((v % 7) < 0.5) c = mulc(c, 0.7); o.c = c; o.sp = 0.4; o.sh = 24; }, (o, X, Y) => { o.c = Math.hypot(X, Y) < r - 0.5 ? DARK : mulc(col, 0.7); }); m.cyl(x, y, r + 0.4, z1 - 1.4, z1 - 0.8, o => { o.c = mulc(col, 0.7); o.noH = true; }); if (rauch) m.smoke.push([x, y, z1 + 1.5]); }
function laster(m, x, y, col, kasten) { const tyre = lin('#22242a'); m.box(x, y + 0.2, 1.3, x + 7.6, y + 4.4, 7, (o, u, v) => { o.c = v > 2.2 && v < 3.4 ? col : kasten || CREAM; o.sp = 0.2; }, o => { o.c = mulc(kasten || CREAM, 0.92); });
  m.box(x + 8, y + 0.2, 1.3, x + 11, y + 4.4, 5.4, (o, u, v, X, Y, Z, f) => { o.c = col; o.sp = 0.5; o.sh = 40; if (v > 2 && v < 3.6 && (f === 'x' ? (u > 0.5 && u < 3.7) : (u > 0.6 && u < 2.4))) { o.c = lin('#5a8ea8'); o.sp = 0.9; o.sh = 60; } if (f === 'x' && v < 1.4 && (u < 1.2 || u > 3) && v > 0.5) { o.c = lin('#fff0b0'); o.e = E(P.warm, 0.8); } }, o => { o.c = mulc(col, 1.1); });
  for (const wx of [x + 2, x + 9.4]) disc(m, 'y', y + 4.45, wx, 1.3, 1.3, (o, d) => { o.c = d > 0.6 ? tyre : P.chrom; o.sp = d > 0.6 ? 0.1 : 0.6; }); }
function fass(m, x, y, col) { m.cyl(x, y, 1.2, 0, 3, (o, u, v) => { o.c = mulc(col, Math.abs(v - 1) < 0.25 || Math.abs(v - 2.2) < 0.25 ? 0.6 : 0.9 + 0.15 * Math.cos(u)); o.sp = 0.3; }, o => { o.c = mulc(col, 0.75); }); }
function kiste(m, x, y, z, w, d, h, col) { m.box(x, y, z, x + w, y + d, z + h, (o, u, v) => { o.c = mulc(col || P.holzH, (v % 1.5) < 0.5 || u < 0.5 ? 0.7 : 1); }, (o, u, v) => { o.c = mulc(col || P.holzH, (u < 0.5 || v < 0.5 || u > w - 0.5 || v > d - 0.5) ? 0.8 : 0.95); }); }
function schirm(m, x, y, c) { m.cyl(x, y, 1.5, 2.6, 3, o => { o.c = P.weiss; }, o => { o.c = P.weiss; }); m.tube([x, y, 0], [x, y, 8.4], 0.25, o => { o.c = P.blech; }); m.cone(x, y, 3.8, 0.3, 7.6, 2, (o, t, kk) => { o.c = kk < 0.14 ? P.weiss : mulc(c, 0.9 + 0.12 * Math.cos(t * 4)); o.noH = true; }); }
function zaun(m, x0, y0, x1, y1, h, col) { const hor = Math.abs(x1 - x0) > Math.abs(y1 - y0), L = hor ? x1 - x0 : y1 - y0, n = Math.max(1, Math.round(L / 4)); for (let k = 0; k <= n; k++) { const x = hor ? x0 + L * k / n : x0, y = hor ? y0 : y0 + L * k / n; m.tube([x, y, 0], [x, y, h], 0.3, o => { o.c = col; o.noH = true; }); } for (const z of [h * 0.45, h * 0.92]) m.tube([x0, y0, z], [x1, y1, z], 0.22, o => { o.c = col; o.noH = true; }); }
// Ricos Wandbild (u 0..38, v 0..13): Tal mit Sonne, Hügeln, Nebelbändern und dem Abendzug
function wandbild(o, u, v) { const sky = mixc(lin('#f08a6a'), lin('#3a7fb8'), Math.min(1, v / 12)); let c = sky; const sun = Math.hypot(u - 28, (v - 8.4)); if (sun < 3) c = lin('#ffd84a'); else if (sun < 3.8) c = lin('#ffb03a');
  const h1 = 4.6 + Math.sin(u * 0.33) * 1.6 + Math.sin(u * 0.11 + 1) * 1.2, h2 = 3 + Math.sin(u * 0.21 + 2) * 1.3; if (v < h1) c = lin('#3f9a6a'); if (v < h2) c = lin('#2c6e50');
  if (Math.abs(v - (6.8 + Math.sin(u * 0.4) * 0.5)) < 0.5 && u > 3 && u < 22) c = lin('#f4f0e2'); if (Math.abs(v - (9.4 + Math.sin(u * 0.3 + 1) * 0.4)) < 0.4 && u > 9 && u < 20) c = lin('#f4f0e2');
  if (v < 1.6) c = lin('#e84f8a'); if (v > 1.6 && v < 3.4 && u > 5 && u < 17 && !(Math.floor(u) % 4 === 0)) c = lin('#1d2440'); if (v >= 3.4 && v < 4.2 && u > 14 && u < 16.4) c = lin('#1d2440'); if (v > 2.2 && v < 3 && u > 5 && u < 13.6 && Math.floor(u * 1.2) % 2) c = lin('#ffe07a');
  for (const [sx, sy] of [[4, 11], [9, 12], [15, 10.6], [21, 12.2], [34, 11.4], [36.5, 6]]) if (Math.abs(u - sx) + Math.abs(v - sy) < 0.7) c = lin('#fff6c8'); o.c = c; o.sp = 0.08; }
function works(m, v, own, lv) {   // own: '0' still, 'T' Thorne, 'G' Genossenschaft, 'K' Kulturfabrik
  const still = own === '0', W = 64, H = 48, b1 = still ? BRICKO : own === 'T' ? lin('#8e4334') : own === 'G' ? lin('#a85a40') : lin('#a2523c'), b2 = still ? BRICKO2 : own === 'T' ? lin('#73342a') : own === 'G' ? lin('#8a4634') : lin('#84402f');
  const brick = s => still ? alt(mKlinker(b1, b2, s), s + 30, 1) : alt(mKlinker(b1, b2, s), s + 30, own === 'T' ? 0.25 : 0.4), acc = own === 'T' ? NAVY : own === 'G' ? lin('#2f6a44') : own === 'K' ? lin('#e84f8a') : RUST2, trim = still ? lin('#8f8a78') : own === 'T' ? lin('#dfe3e6') : CREAM;
  const q = still ? 0 : own === 'K' ? 0.5 + lv * 0.08 : 0.45 + lv * 0.1, lit = s => still ? (() => 0) : litFn(s, q, 1.1, 0.12), mural = own === 'K' && (v & 1);
  // ----- Boden: Hofpflaster, Schotter am Rand -----
  gnd(m, 0.5, 0.5, W - 0.5, H - 0.5, (o, u, vv, X, Y) => { const hof = Y > 28.5 || X > 43; if (still) { if (hof && fbm(X * 0.2, Y * 0.2, 901, 2) > 0.42) { COBBLE(902)(o, u, vv, X, Y); if (fbm(X * 0.5, Y * 0.5, 903, 2) > 0.62) o.c = mixc(o.c, C.g2, 0.7); } else WILD(904)(o, u, vv, X, Y); return; }
    if (own === 'K' && Y > 40 && X < 44) { LAWN(o, u, vv, X, Y); return; } if (hof) (own === 'T' ? ASPH : COBBLE(902))(o, u, vv, X, Y); else GRAVEL(o, u, vv, X, Y); if (own === 'T' && hof && Math.abs(Y - 38.5) < 0.4 && (X % 4) < 2.4 && X < 44) o.c = lin('#d8d4c8'); });
  // ----- Werkhalle mit Sheddach -----
  const x0 = 4, x1 = 42, y0 = 8, y1 = 28, wh = 15;
  const front = brick(911), white = (o, u, vv, X, Y, Z, f) => { if (f === 'y' && own === 'K' && vv > 1.2) { o.c = mulc(lin('#f2eee2'), 0.95 + hash(Math.floor(u), Math.floor(vv), 912) * 0.07); o.sp = 0.05; if (mural && vv < 14.4) wandbild(o, u, vv - 1.2); } else front(o, u, vv, X, Y, Z, f); };
  m.box(x0, y0, 0, x1, y1, wh, white, o => { o.c = SOOT; });
  sims(m, x0, y0, x1, y1, wh - 0.6, 0.8, still ? lin('#6e695c') : P.stein, 0.4);
  const fwop = { fr: still ? lin('#5a5e5c') : own === 'T' ? lin('#dfe3e6') : IRON2, arch: 1, bars: 2, sill: P.steinD, glow: own === 'K' ? lin('#ffb0d0') : lin('#ffd08a') };
  if (own !== 'K') { for (let k = 0; k < 6; k++) { const a = x0 + 2.2 + k * 6; if (k === 2) continue; if (still && (k === 1 || k === 4)) vernagelt(m, 'y', y1, a, 3.4, 3.6, 8, 913 + k); else win(m, 'y', y1, a, 3.4, 3.6, 8, Object.assign({}, fwop, { lit: lit(914)(k), glass: still ? GLASD : undefined })); } }
  for (let k = 0; k < 6; k++) winB(m, 'Y', y0, x0 + 2.2 + k * 6, 3.4, 3.6, 8, Object.assign({}, fwop, { lit: lit(915)(k), glass: still ? GLASD : undefined }));
  for (let k = 0; k < 3; k++) winB(m, 'X', x0, y0 + 2 + k * 6, 3.4, 3.6, 8, Object.assign({}, fwop, { lit: lit(916)(k), glass: still ? GLASD : undefined }));
  // Hallentor
  { const a = x0 + 14.2, gw = own === 'K' ? 5.6 : 6.4; Q(m, 'y', y1 + 0.3, a - 0.6, a + gw + 0.6, 0, 10.8, (o, u, vv) => { o.bias = 0.3; const fr = u < 0.6 || u > gw + 0.6 || vv > 10.2; if (fr) { o.c = P.steinD; return; }
      if (own === 'K') { const gl = vv > 1 && vv < 9.4 && Math.abs(u - 0.6 - gw / 2) > 0.3 && u > 1.2 && u < gw; o.c = gl ? lin('#5a8ea8') : acc; if (gl) { o.sp = 0.9; o.e = E(lin('#ffb0d0'), 0.9); } return; }
      const pl = Math.floor((u - 0.6) / 1.1) % 2; o.c = mulc(still ? RUST2 : own === 'T' ? NAVY : lin('#2f6a44'), (pl ? 0.86 : 1) * (0.9 + hash(Math.floor(u), Math.floor(vv), 917) * 0.2)); if (still && fbm(u * 0.5, vv * 0.3, 918, 2) > 0.5) o.c = mixc(o.c, RUST, 0.6); if (Math.abs(u - 0.6 - gw / 2) < 0.25) o.c = mulc(o.c, 0.5); if (Math.abs(vv - 5) < 0.3) o.c = mulc(o.c, 0.6); });
    m.door = [(a + gw / 2) / 16, (y1 + 4) / 16]; if (!still) m.light(a + gw / 2, y1 + 5, 8, 30, P.warm, 0.6, 'lamp'); }
  const tol = still ? mBlech(lin('#6f6a62'), 921, 0.55) : mBlech(own === 'T' ? lin('#8e99a0') : own === 'G' ? lin('#7e8f86') : lin('#9aa4a8'), 921, own === 'T' ? 0.1 : 0.2);
  shed(m, x0, y0, x1, y1, wh, 4, 6, (o, d, yy, X, Y, Z) => tol(o, yy, d, X, Y, Z, 'x'), (o, u, vv, k) => { const fr = vv < 0.6 || vv > 5.4 || (u % 3.3) < 0.5; if (fr) { o.c = still ? RUST2 : IRON2; return; } const br = still && hash(Math.floor(u / 3.3), k, 922) > 0.6; o.c = br ? DARK : still ? lin('#4a5a60') : own === 'K' && lv >= 4 ? pick(Math.floor(u / 3.3) + k, [lin('#e84f8a'), lin('#4fc4d8'), lin('#ffd84a'), lin('#7ad08a')]) : lin('#7fb0c0'); o.sp = 0.9; o.sh = 60; if (!still) o.e = E(own === 'K' ? o.c : lin('#ffd9a0'), own === 'K' && lv >= 4 ? 0.7 : 0.55 + (hash(Math.floor(u / 3.3), k, 923) > 0.4 ? 0.5 : 0)); }, front);
  // ----- Kesselhaus mit drei Kesseln: 1 und 2 Stahlrohre, 3 der gemauerte Schlot -----
  const kx0 = 44, kx1 = 60, ky0 = 8, ky1 = 24, kh = 22;
  m.box(kx0, ky0, 0, kx1, ky1, kh, brick(931), (o, u, vv, X, Y) => { o.c = mulc(SOOT, 0.9 + hash(Math.floor(X), Math.floor(Y), 932) * 0.3); }); sims(m, kx0, ky0, kx1, ky1, kh - 0.6, 1, still ? lin('#6e695c') : P.stein, 0.5);
  const feuer = own === 'T' ? [1, 1, 1] : own === 'G' ? [0, lv >= 2 ? 1 : 0, 1] : [0, 0, 1];
  for (let k = 0; k < 3; k++) { const a = kx0 + 1.4 + k * 5; Q(m, 'y', ky1 + 0.25, a, a + 3.4, 1, 7.4, (o, u, vv) => { o.bias = 0.3; const r = 1.7, d = vv > 4.7 ? Math.hypot(u - r, vv - 4.7) : Math.abs(u - r); if (d > r) { o.skip = true; return; } if (d > r - 0.6) { o.c = IRON2; return; } const f = feuer[k]; o.c = f ? lin('#ff9a3a') : DARK; if (f) o.e = E(lin('#ff8a2a'), still ? 1.2 : 2.2); if ((u % 1.1) < 0.35 || Math.abs(vv - 3.4) < 0.3) { o.c = IRON; o.e = null; } });
    HD.bitmapN(m, 'y', ky1 + 0.2, a + 1.2, 9, txtRoh(String(k + 1)), { '#': still ? lin('#b9b29a') : CREAM }, 1, 0.5); if (feuer[k]) m.light(a + 1.7, ky1 + 4, 4, 22, lin('#ff8a2a'), still ? 0.5 : 0.9, 'lamp'); }
  fenster(m, kx0, ky0, kx1, ky1, 12.4, 3, 5.6, 0, 2, Object.assign({}, fwop, { arch: 0, glass: still ? GLASD : undefined }), lit(933)); for (const a of [46.4, 51.4, 56.4]) { win(m, 'y', ky1, a, 12.4, 3, 5.6, Object.assign({}, fwop, { arch: 0, lit: lit(934)(a | 0), glass: still ? GLASD : undefined })); winB(m, 'Y', ky0, a, 12.4, 3, 5.6, Object.assign({}, fwop, { arch: 0, lit: lit(935)(a | 0), glass: still ? GLASD : undefined })); }
  rohr(m, 47, 10.5, 1.5, kh, still ? 40 : 44, still ? lin('#6a625a') : lin('#7a848a'), feuer[0], still); rohr(m, 52, 10.5, 1.5, kh, 44, still ? lin('#6a625a') : lin('#7a848a'), feuer[1], still);
  schlot(m, 57, 11, 2.7, 1.8, kh, 38, b1, b2, 936, true);
  if (still) { m.tube([47, 10.5, 40], [45.7, 11.3, 41.6], 0.9, o => { o.c = RUST2; }); }
  // Kupferrohr (warm) vom Kesselhaus Richtung Hang
  m.tube([kx1, 12, 5], [63.5, 12, 5], 0.8, o => { o.c = C.copper2; o.sp = 0.6; o.sh = 30; }); m.tube([62, 12, 0], [62, 12, 5], 0.5, o => { o.c = IRON2; });
  // ----- Schild auf der Hallenkante -----
  { const lines = own === 'T' ? ['THORNE', '& SONS'] : own === 'K' ? ['CULTURE', 'FACTORY'] : own === 'G' ? ['HOLLOW', 'WORKS', 'CO-OP'] : ['HOLLOW', 'WORKS'], bg = still ? lin('#4a3a30') : own === 'T' ? NAVY : own === 'G' ? lin('#24553a') : lin('#1d1a2c'), fg = still ? lin('#b9b29a') : own === 'T' ? lin('#f1f3f4') : own === 'G' ? GOLD : lin('#ff5fb0');
    const wB = own === 'K' ? 30 : 26, sx = own === 'K' ? 10 : 12, sy = 27, sz = wh + 7.5; for (const px of [sx + 2, sx + wB - 2]) m.tube([px - (px > 40 ? 0 : 0), sy - 0.4, wh], [px, sy - 0.4, sz + 0.4], 0.4, o => { o.c = still ? RUST2 : IRON; });
    tafel(m, 'y', sy, sx, sz, lines, bg, fg, { fest: 1, w: wB, glow: still ? 0 : own === 'K' ? 2.4 : own === 'T' ? 1.5 : 1.2, rim: still ? RUST2 : own === 'K' ? lin('#3fe6ff') : mulc(bg, 0.6), bg: still ? (o, u, vv) => { if (fbm(u * 0.4, vv * 0.4, 941, 2) > 0.52) o.c = mixc(o.c, RUST, 0.7); } : null });
    if (!still) m.light(sx + wB / 2, sy + 6, sz + 6, 40, fg, 0.6, 'lamp'); }
  // ----- Hof je Besitz-Art und Stufe -----
  if (still) { unkraut(m, 3, 30, 62, 47, 951, 70); efeu(m, 'y', y1, x0, x0 + 12, 0, wh, 952, 0.08); efeu(m, 'x', kx1, ky0, ky1, 0, 16, 953, 0.02); efeu(m, 'y', ky1, kx0 + 9, kx1, 0, 10, 958, -0.05);
    fass(m, 46, 30, RUST); fass(m, 48.8, 30.6, RUST2); fass(m, 47.2, 33, lin('#5a6a5a')); kiste(m, 8, 31, 0, 5, 3.4, 2.6, lin('#7a6a54')); busch(m, 30, 40, 2.6, 954, C.g1, C.leaf); busch(m, 58, 40, 2.2, 955, C.leaf, C.g3); baum(m, 6, 42, 0.62, C.leaf, C.leaf2, C.g3, 956, true);
    m.light(kx0 + 13, ky1 + 4, 5, 18, lin('#ff8a2a'), 0.5, 'lamp'); return; }
  if (own === 'T') { zaun(m, 1.2, 46.6, 62.8, 46.6, 4.6, lin('#8e99a0')); zaun(m, 62.8, 26, 62.8, 46.6, 4.6, lin('#8e99a0')); laster(m, 46, 31, NAVY, lin('#e9ecee'));
    for (const [px, py] of [[3, 44.5], [42.5, 44.5]]) { m.tube([px, py, 0], [px, py, 17], 0.4, o => { o.c = lin('#8e99a0'); o.noH = true; }); m.box(px - 1.4, py - 0.6, 16.4, px + 1.4, py + 0.6, 17.6, o => { o.c = lin('#fff6d0'); o.e = E(P.kalt, 2.4); o.noH = true; }); m.light(px, py - 3, 15, 54, P.kalt, 0.8, 'lamp'); }
    if (lv >= 2) { m.box(6, 30, 0, 22, 35, 2, mFlat(P.beton), mFlat(P.betonD)); for (const px of [6.6, 21.4]) m.tube([px, 34.4, 2], [px, 34.4, 9], 0.35, o => { o.c = NAVY; }); m.box(5.6, 29, 9, 22.4, 35.4, 9.8, o => { o.c = NAVY; o.noH = true; }, (o, u, vv) => { o.c = mulc(lin('#aeb8be'), (u % 2) < 0.5 ? 0.8 : 1); o.noH = true; }); kiste(m, 8, 31, 2, 4, 3, 3, P.holzH); kiste(m, 12.6, 31, 2, 4, 3, 2.4, P.holzM); kiste(m, 13, 31.2, 4.4, 3, 2.6, 2.2, P.holzH); }
    if (lv >= 3) { for (const [px, r] of [[49, 3.2], [56.4, 3.2]]) { m.cyl(px, 41, r, 0, 12, (o, u, vv) => { o.c = mulc(lin('#c9d0d4'), 0.82 + 0.18 * Math.cos(u / r)); if ((vv % 4) < 0.4) o.c = mulc(o.c, 0.75); o.sp = 0.5; o.sh = 30; }); m.cone(px, 41, r, 0.6, 12, 2.4, o => { o.c = lin('#aeb8be'); o.sp = 0.5; }); } m.tube([49, 41, 13], [56.4, 41, 13], 0.5, o => { o.c = NAVY; }); m.tube([56.4, 38, 9], [56.4, 26, 9], 0.6, o => { o.c = lin('#aeb8be'); o.sp = 0.5; o.noH = true; }); }
    if (lv >= 4) { rohr(m, 60.5, 20, 1.3, 0, 50, lin('#9aa4a8'), true, false); m.tube([60.5, 20, 46], [60.5, 20, 50], 1.34, o => { o.c = P.rot; o.noH = true; }); laster(m, 26, 40.5, NAVY, lin('#e9ecee')); m.box(24, 30, 0, 40, 33, 1.4, (o, u, vv) => { o.c = (Math.floor(u) % 2) ? IRON2 : lin('#8e99a0'); }, (o, u, vv) => { o.c = (Math.floor(u * 1.2) % 3) ? lin('#3c4048') : lin('#6a7480'); }); for (let k = 0; k < 4; k++) kiste(m, 25.4 + k * 3.6, 30.4, 1.4, 2.4, 2.2, 1.8, pick(k, [P.holzH, P.holzM])); }
    return; }
  if (own === 'G') { for (let k = 0; k < 4; k++) { const px = 46 + k * 2.2; m.tube([px, 30, 0], [px, 30, 2.6], 0.25, o => { o.c = P.blech; }); m.cyl(px, 31.6, 1.1, 0.2, 0.5, o => { o.c = P.schwarz; }, o => { o.c = P.blechD; }); m.tube([px, 30.4, 1.6], [px, 32.6, 1.6], 0.22, o => { o.c = pick(k, [P.rot, P.blau, P.zGruen, P.senf]); }); }
    blumen(m, 5, 30, 11, 31, 961); bench(m, 34, 31.5, 'x', lin('#2f6a44')); laterne(m, 24.5, 44, 9, P.warm); baum(m, 59, 42, 0.62, P.laub, P.laub2, P.laubH, 962);
    if (lv >= 2) { m.box(6, 33, 0, 20, 43, 9, mPutz(CREAM, 963, lin('#a89c84')), (o) => { o.c = lin('#5c6a60'); }); sims(m, 6, 33, 20, 43, 8.6, 0.8, lin('#2f6a44'), 0.4); awning(m, 'y', 43, 7, 19, 8.4, 3, 1.4, lin('#2f6a44'), CREAM, 1.5); win(m, 'y', 43, 8, 2.6, 4, 4.4, { fr: P.weiss, lit: 1.2, bars: 1 }); door(m, 'y', 43, 14, 3.6, 7, { col: lin('#2f6a44'), glass: 1 }); win(m, 'x', 20, 35.5, 2.6, 4.4, 4.4, { fr: P.weiss, lit: 1.1 }); winB(m, 'X', 6, 35.5, 2.6, 4.4, 4.4, { fr: P.weiss, lit: 1.1 }); for (const px of [24.5, 29]) { m.cyl(px, 39.5, 1.5, 2.4, 2.8, o => { o.c = P.weiss; }, o => { o.c = P.weiss; }); m.tube([px, 39.5, 0], [px, 39.5, 2.6], 0.25, o => { o.c = IRON; }); } }
    if (lv >= 3) { m.box(46, 34, 0, 60, 44, 10, brick(964), o => { o.c = SOOT; }); m.roofX(46, 34, 60, 44, 10, 4.4, 0.8, rSlate([P.zGrau, P.zGrau2, P.zGrau3], 965), brick(966)); win(m, 'y', 44, 47.4, 2.6, 4, 5, fwop); Q(m, 'y', 44.3, 53, 58.4, 0, 8, (o, u, vv) => { o.bias = 0.3; o.c = mulc(lin('#2f6a44'), (Math.floor(u / 1.1) % 2 ? 0.86 : 1)); if (u < 0.4 || u > 5 || vv > 7.6) o.c = P.steinD; }); win(m, 'x', 60, 36.6, 3, 4, 4.6, fwop); for (let x = 24; x <= 40; x += 2) for (const yy of [42, 44.5]) m.ell(x, yy, 0.8, 0.9, 0.9, 0.9, (o, t, p) => { o.c = p < 1.2 ? pick(x, [P.hecke2, P.laubH, P.koralle, P.laub2]) : P.erde; }); }
    if (lv >= 4) { // Pavillon der Werkskapelle + Fahne + Uhr am Kesselhaus
      const cx = 31, cy = 36.4; m.cyl(cx, cy, 5, 0, 1.4, o => { o.c = P.stein; }, (o, X, Y) => { o.c = mulc(P.holzH, (Math.floor(X + 20) % 2) ? 0.9 : 1); }); for (let k = 0; k < 6; k++) { const an = k / 6 * 6.283 + 0.5; m.tube([cx + Math.cos(an) * 4.4, cy + Math.sin(an) * 4.4, 1.4], [cx + Math.cos(an) * 4.4, cy + Math.sin(an) * 4.4, 8], 0.3, o => { o.c = P.weiss; o.noH = true; }); } m.cone(cx, cy, 5.6, 0.4, 8, 4, (o, t) => { o.c = mulc(Math.floor(t * 12 / 6.283) % 2 ? lin('#2f6a44') : CREAM, 0.95); o.noH = true; }); m.ell(cx, cy, 12.4, 0.6, 0.6, 0.6, o => { o.c = GOLD; o.sp = 0.9; }); m.light(cx, cy, 6, 26, P.warm, 0.8, 'lamp');
      fahne(m, 45, 26.5, kh, 9, lin('#2f6a44'), GOLD); disc(m, 'y', ky1 + 0.3, 52.9, 19.6, 1.6, (o, d, an, du, dv) => { o.c = d > 1.2 ? GOLD : CREAM; if (d <= 1.2) o.e = E(P.warm, 0.4); if (d < 1.1 && ((Math.abs(du) < 0.25 && dv > 0 && dv < 0.9) || (Math.abs(dv) < 0.25 && du > 0 && du < 0.7))) { o.c = P.schwarz; o.e = null; } }); }
    return; }
  // Kulturfabrik
  for (let k = 0; k <= 12; k++) { const t = k / 12, px = 4 + t * 38, zz = 12.5 - Math.sin(t * Math.PI) * 2.2; m.ell(px, 29.2, zz, 0.45, 0.45, 0.45, o => { const c = pick(k, [P.nGelb, P.nPink, P.nCyan, P.nGruen]); o.c = c; o.e = E(c, 2.2); o.noH = true; }); }
  m.cyl(46.5, 30.5, 1.5, 0, 7, (o, u, vv) => { o.c = pick(Math.floor(u / 1.6) + Math.floor(vv / 2.4) * 2, [lin('#e84f8a'), lin('#ffd84a'), lin('#4fc4d8'), CREAM, lin('#7ad08a')]); }, o => { o.c = IRON2; }); m.cone(46.5, 30.5, 1.9, 0.2, 7, 1.6, o => { o.c = lin('#2c2a3a'); o.noH = true; });
  hecke(m, 1, 45.4, 20, 46.8, 1.8, 971); baum(m, 59, 42, 0.62, P.laub, P.laub2, P.laubH, 972); bench(m, 24, 31, 'x', lin('#e84f8a'));
  if (!mural && lv >= 1) { m.box(8, 29, 0, 9.4, 30.4, 1.6, o => { o.c = lin('#e84f8a'); }); m.box(10, 29.2, 0, 11.2, 30.4, 1.4, o => { o.c = lin('#4fc4d8'); }); m.box(11.8, 29, 0, 13, 30.2, 1.6, o => { o.c = lin('#ffd84a'); }); }
  if (lv >= 2) { // Freiluft-Leinwand
    for (const px of [47, 61]) m.tube([px, 44.5, 0], [px, 44.5, 14], 0.4, o => { o.c = IRON; o.noH = true; }); Q(m, 'y', 44.6, 47, 61, 4.5, 13.5, (o, u, vv) => { o.bias = 0.3; const e = u < 0.5 || u > 13.5 || vv < 0.5 || vv > 8.5; o.c = e ? IRON : lin('#f2f0ea'); if (!e) o.e = E(lin('#cfe0ff'), 0.9); }); back(m, 'Y', 44.4, 47, 61, 4.5, 13.5, (o, u, vv) => { const e = u < 0.5 || u > 13.5 || vv < 0.5 || vv > 8.5; o.c = e ? IRON : lin('#f2f0ea'); if (!e) o.e = E(lin('#cfe0ff'), 0.9); }); m.light(54, 40, 9, 30, lin('#cfe0ff'), 0.7, 'lamp');
    for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) m.box(48 + k * 2.6, 33 + r * 3, 0, 49.8 + k * 2.6, 34.6 + r * 3, 1.6, o => { o.c = pick(k + r, [lin('#e84f8a'), lin('#4fc4d8'), lin('#ffd84a')]); }); }
  if (lv >= 3) { m.box(3, 36.5, 0, 17, 44.4, 0.6, mFlat(P.holzM), (o, u, vv) => { o.c = mulc(P.holzH, (Math.floor(u / 1.2) % 2) ? 0.9 : 1); }); schirm(m, 6, 39, lin('#e84f8a')); schirm(m, 13.5, 41.5, lin('#4fc4d8')); schirm(m, 12.5, 38, lin('#ffd84a')); for (const [px, py] of [[7.6, 41.6], [15, 39], [9.6, 38]]) m.box(px, py, 0.6, px + 1.2, py + 1.2, 2, o => { o.c = P.weiss; }); }
  if (lv >= 4) { m.box(17.4, 28, 0, 23.6, 32, 8, (o, u, vv, X, Y, Z, f) => { const e = (u % 2.1) < 0.4 || (vv % 3.8) < 0.4 || vv > 7.5; o.c = e ? lin('#e84f8a') : lin('#8fd0dc'); o.sp = e ? 0.3 : 0.95; o.sh = 60; if (!e) o.e = E(lin('#ffd0e4'), 1); }, o => { o.c = lin('#2c2a3a'); }); m.door = [20.5 / 16, 35 / 16]; m.light(20.5, 35, 6, 30, lin('#ffb0d0'), 0.9, 'lamp');
    m.cyl(30, 42.5, 1.6, 0, 1.2, o => { o.c = P.stein; }, o => { o.c = P.steinD; }); m.ell(30, 42.5, 4.2, 1.5, 1.5, 3, (o, t, p) => { o.c = pick(Math.floor(t * 2 + p * 2), [lin('#e84f8a'), lin('#ffd84a'), lin('#4fc4d8')]); o.sp = 0.6; o.sh = 40; }); laterne(m, 40, 44, 9, lin('#ffb0d0')); }
}
// Werksgelände 6×4 (Grundstück in Endgröße, wie der Bauplatz in js/k3-welt.js): Werk in der Mitte, links Anschlussgleis, rechts Wasserturm und Kohle
function werkplatz(m, v, own, lv) { const still = own === '0', W = 96, H = 64, OX = 16, OY = 8;
  gnd(m, 0.5, 0.5, W - 0.5, H - 0.5, (o, u, vv, X, Y) => { if (X >= OX + 0.5 && X <= OX + 63.5 && Y >= OY + 0.5 && Y <= OY + 47.5) { o.skip = true; return; } const gl = Math.abs(X - 8) < 4.2;
    if (still) { if (gl && fbm(X * 0.3, Y * 0.3, 1001, 2) > 0.35) { GRAVEL(o, u, vv, X, Y); o.c = mulc(o.c, 0.75); } else WILD(1002)(o, u, vv, X, Y); return; }
    if (gl || Y < OY) GRAVEL(o, u, vv, X, Y); else if (own === 'K' && X > 80) LAWN(o, u, vv, X, Y); else (own === 'T' ? ASPH : COBBLE(902))(o, u, vv, X, Y); });
  const nL = m.lights.length, nS = m.smoke.length; m.tx = OX; m.ty = OY; works(m, v, own, lv); m.tx = 0; m.ty = 0; if (m.door) m.door = [m.door[0] + OX / 16, m.door[1] + OY / 16];
  for (let k = nL; k < m.lights.length; k++) { m.lights[k].X += OX; m.lights[k].Y += OY; } for (let k = nS; k < m.smoke.length; k++) m.smoke[k] = [m.smoke[k][0] + OX, m.smoke[k][1] + OY, m.smoke[k][2]];
  // Anschlussgleis (entlang Y) mit Prellbock und Güterwagen
  for (let Y = 3; Y <= 61; Y += 2.4) m.box(4.6, Y, 0, 11.4, Y + 1, 0.7, o => { o.c = mulc(lin('#5a4634'), still ? 0.8 : 1); o.noH = true; });
  for (const rx of [6, 10]) m.box(rx - 0.25, 2.5, 0.7, rx + 0.25, 62, 1.3, o => { o.c = still ? RUST : lin('#9aa4a8'); o.sp = still ? 0.1 : 0.6; o.noH = true; });
  m.box(4.6, 1.2, 0, 11.4, 2.6, 4, o => { o.c = still ? RUST2 : P.rot; }, o => { o.c = IRON2; });
  { const wy = 20, col = still ? RUST2 : own === 'T' ? NAVY : own === 'G' ? lin('#2f6a44') : lin('#e84f8a'); m.box(4.8, wy, 1.6, 11.2, wy + 16, 2.6, o => { o.c = IRON; });
    m.box(4.8, wy, 2.6, 11.2, wy + 16, 7.4, (o, u, vv) => { o.c = mulc(col, ((u % 2.6) < 0.4 ? 0.7 : 1) * (0.9 + hash(Math.floor(u), Math.floor(vv), 1003) * 0.2)); if (still && fbm(u * 0.4, vv * 0.4, 1004, 2) > 0.5) o.c = mixc(o.c, RUST, 0.7); if (vv > 4.4) o.c = mulc(o.c, 0.85); }, (o, u, vv) => { const k = hash(Math.floor(u * 2), Math.floor(vv * 2), 1005); o.c = own === 'K' ? pick(Math.floor(k * 5), [P.rot, P.gelb, P.rosa, P.laub, P.weiss]) : still ? mulc(C.g2, 0.7 + k * 0.5) : (k > 0.5 ? lin('#1c1a1c') : lin('#34302e')); });
    for (const yy of [wy + 2.6, wy + 13.4]) disc(m, 'x', 11.25, yy, 1.5, 1.4, (o, d) => { o.c = d > 0.8 ? IRON : IRON2; }); }
  // Wasserturm
  { const cx = 88, cy = 20; for (const [dx, dy] of [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]]) m.tube([cx + dx * 1.25, cy + dy * 1.25, 0], [cx + dx, cy + dy, 21], 0.45, o => { o.c = still ? RUST2 : IRON2; o.noH = true; }); for (const z of [8, 15]) { const k = 1.25 - z / 84; m.tube([cx - 3.4 * k, cy + 3.4 * k, z], [cx + 3.4 * k, cy + 3.4 * k, z], 0.25, o => { o.c = still ? RUST2 : IRON2; o.noH = true; }); m.tube([cx + 3.4 * k, cy - 3.4 * k, z], [cx + 3.4 * k, cy + 3.4 * k, z], 0.25, o => { o.c = still ? RUST2 : IRON2; o.noH = true; }); }
    const tc = still ? lin('#6f6a62') : own === 'T' ? lin('#dfe3e6') : own === 'G' ? lin('#c9b48a') : lin('#4fc4d8'); m.cyl(cx, cy, 5.2, 21, 31, (o, u, vv) => { let c = mulc(tc, 0.8 + 0.2 * Math.cos(u / 5.2)); if ((vv % 3.3) < 0.4) c = mulc(c, 0.72); if (still && fbm(u * 0.3, vv * 0.2, 1006, 2) > 0.45) c = mixc(c, RUST, 0.7); if (own === 'K' && vv > 3.3 && vv < 6.6) c = mulc(lin('#e84f8a'), 0.85 + 0.15 * Math.cos(u / 5.2)); o.c = c; o.sp = 0.35; o.noH = true; }); m.cone(cx, cy, 5.8, 0.4, 31, 4, o => { o.c = still ? RUST2 : mulc(tc, 0.7); o.noH = true; }); m.tube([cx, cy, 0], [cx, cy, 21], 0.6, o => { o.c = still ? RUST2 : IRON2; o.noH = true; }); }
  // Kohlenhalde (Kulturfabrik: Blumenwiese mit Baum)
  if (own === 'K') { blumen(m, 83, 40, 93, 50, 1007); baum(m, 88, 56, 0.6, P.laub, P.laub2, P.laubH, 1008); }
  else { const r = still ? 3.4 : own === 'T' ? 6 : 4.6; m.ell(88, 45, 0, r, r, r * 0.7, (o, t, pp, X, Y, Z) => { const k = hash(Math.floor(X * 2), Math.floor(Y * 2 + Z * 3), 1009); o.c = mulc(k > 0.8 ? lin('#4a4648') : lin('#1c1a1c'), 0.8 + k * 0.5); o.sp = k > 0.8 ? 0.5 : 0.1; o.noH = true; }, null, 0.3); if (still) { unkraut(m, 82, 30, 95, 62, 1010, 24); unkraut(m, 1, 2, 15, 62, 1011, 30); busch(m, 90, 58, 2.6, 1012, C.g1, C.leaf); } else { m.box(82, 50, 0, 84, 62, 3, (o, u, vv) => { o.c = mulc(lin('#6a5a48'), (vv % 1.5) < 0.4 ? 0.7 : 1); }); } }
  // Mauer hinten
  m.box(13, 2, 0, 95, 3.4, 6, still ? alt(mKlinker(BRICKO, BRICKO2, 1013), 1014, 1) : alt(mKlinker(BRICK, BRICK2, 1013), 1014, 0.4), o => { o.c = P.steinD; });
}
def('works0', 6, 4, 80, (m, v) => werkplatz(m, v, '0', 0));
for (const own of ['T', 'G', 'K']) for (let lv = 1; lv <= 4; lv++) def('works' + own + lv, 6, 4, 80, (m, v) => werkplatz(m, v, own, lv));
def('works', 6, 4, 80, (m, v) => werkplatz(m, v, '0', 0));
def('k3_werkplatz', 6, 4, 80, (m, v) => werkplatz(m, v, '0', 0));   // Kennungen aus js/k3-welt.js
def('k3_hotelruine', 4, 3, 78, (m, v) => grand(m, v, 0));
def('hotelruine', 4, 3, 78, (m, v) => grand(m, v, 0)); for (let lv = 1; lv <= 4; lv++) def('hotel' + lv, 4, 3, 78, (m, v) => grand(m, v, lv)); def('hotel', 4, 3, 78, (m, v) => grand(m, v, 1));

// ==================== Pförtnerhaus mit Stempeluhr (2×1) ====================
function gatehouse(m, v) { const an = v & 1, W = 32, H = 32;
  gnd(m, 0.5, 0.5, W - 0.5, H - 0.5, (o, u, vv, X, Y) => { if (Y > 18.4 || (X > 17 && Y > 8)) COBBLE(981)(o, u, vv, X, Y); else WILD(982)(o, u, vv, X, Y); });
  m.ty = 6;
  const x0 = 3, x1 = 16, y0 = 2.5, y1 = 12.5, wh = 9.5, brick = alt(mKlinker(BRICK, BRICK2, 983), 984, 0.6);
  m.box(x0, y0, 0, x1, y1, wh, brick, o => { o.c = SOOT; }); sims(m, x0, y0, x1, y1, wh - 0.5, 0.7, P.stein, 0.4);
  walm(m, x0, y0, x1, y1, wh + 0.2, 5, 5, rSlate([P.zGrau, P.zGrau2, P.zGrau3], 985, 0.1), null);
  kamin(m, 5, 5.5, 7.4, 7.9, wh + 2, wh + 8.5, BRICK, BRICK2, an);
  door(m, 'y', y1, 4.4, 3.4, 7, { col: lin('#2f5a44'), fr: P.cremeD, step: 1 });
  win(m, 'y', y1, 10, 3, 4.4, 4, { fr: P.cremeD, lit: an ? 1.6 : 0.05, bars: 2, glow: lin('#ffcf82'), light: an ? 0.9 : 0 });
  win(m, 'x', x1, 5.4, 3, 4.4, 4, { fr: P.cremeD, lit: an ? 1.6 : 0.05, bars: 2, glow: lin('#ffcf82'), light: an ? 0.8 : 0 }); winB(m, 'Y', y0, 7, 3, 4.4, 4, { fr: P.cremeD, lit: an ? 1.4 : 0.05, bars: 2 }); winB(m, 'X', x0, 5.4, 3, 4.4, 4, { fr: P.cremeD, lit: an ? 1.4 : 0.05, bars: 2 });
  // Vordach mit Kartenwand (300 Fächer, in Fach 117 steckt eine Karte) und Stempeluhr
  const px0 = 16, px1 = 30, py0 = 3.5, py1 = 11;
  m.box(px0, py0, 0, px1, py0 + 1, 8.4, (o, u, vv, X, Y, Z, f) => { o.c = mulc(lin('#6a4c34'), 0.9 + hash(Math.floor(u), Math.floor(vv), 986) * 0.15); if (f === 'y' && u > 0.8 && u < 13.2 && vv > 2 && vv < 7.6) { const cu = (u - 0.8) % 0.9, cv = (vv - 2) % 0.8, i = Math.floor((u - 0.8) / 0.9), j = Math.floor((vv - 2) / 0.8); if (cu > 0.25 && cv > 0.2) { o.c = lin('#2a2019'); if (i === 9 && j === 4) { o.c = lin('#fff2c8'); o.e = E(P.warm, an ? 0.9 : 0.25); } else if (hash(i, j, 987) > 0.93) o.c = lin('#8a7a5a'); } } }, o => { o.c = lin('#4a3424'); });
  for (const px of [px0 + 0.6, px1 - 0.6]) m.tube([px, py1, 0], [px, py1, 8.6], 0.4, o => { o.c = lin('#2f5a44'); });
  for (let Y = py0 - 0.6; Y <= py1 + 1; Y += m.K > 2 ? 0.125 : m.K > 1 ? 0.25 : 0.5) for (let X = px0; X <= px1 + 0.6; X += 0.5) { const o = m.reset(); const zz = 10 - (Y - py0) * 0.2; rSlate([P.zGrau, P.zGrau2, P.zGrau3], 988, 0.1)(o, Y - py0, X - px0, X, Y); o.bias = 0.3; o.noH = true; m.put(X, Y, zz, 0, 0.2, 1); }
  // Stempeluhr: Holzkasten mit Zifferblatt (5:58) und Kartenschlitz, Messing
  { const cx0 = 24.4, cy1 = 6.6; m.box(cx0, py0 + 1, 0, cx0 + 3.6, cy1, 2.6, o => { o.c = lin('#4a3424'); }); m.box(cx0, py0 + 1, 2.6, cx0 + 3.6, cy1, 7.4, (o, u, vv, X, Y, Z, f) => { o.c = mulc(lin('#7a4e2a'), 0.9 + hash(Math.floor(u * 2), Math.floor(vv), 989) * 0.15); if (f === 'y' && vv < 1.2 && u > 0.8 && u < 2.8) { o.c = vv > 0.5 ? DARK : BRASS; o.sp = 0.7; } }, o => { o.c = lin('#5e3c22'); });
    disc(m, 'y', cy1 + 0.2, cx0 + 1.8, 5.2, 1.5, (o, d, a, du, dv) => { if (d > 1.15) { o.c = BRASS; o.sp = 0.8; o.sh = 40; return; } o.c = CREAM; o.e = E(P.warm, an ? 0.9 : 0.2); const hr = Math.abs(du * 0.87 + dv * 0.5) < 0.22 && (-du * 0.5 + dv * 0.87) < 0 && d < 0.7, mn = Math.abs(du * 0.98 - dv * 0.2) < 0.2 && (du * 0.2 + dv * 0.98) > 0 && d < 1.05; if (hr || mn) { o.c = P.schwarz; o.e = null; } }); if (an) m.light(cx0 + 1.8, 9, 5, 16, P.warm, 0.6, 'lamp'); }
  if (an) { m.light(9, 15, 6, 34, lin('#ffcf82'), 0.9, 'lamp'); m.light(22, 9, 7, 26, P.warm, 0.7, 'lamp'); }
  bench(m, 18, 9.2, 'x', lin('#2f5a44')); unkraut(m, 1, 1, 15, 2.4, 990, 8);
  m.ty = 0; if (m.door) m.door = [m.door[0], m.door[1] + 6 / 16]; for (const l of m.lights) l.Y += 6; for (let k = 0; k < m.smoke.length; k++) m.smoke[k] = [m.smoke[k][0], m.smoke[k][1] + 6, m.smoke[k][2]];
  // Hof: Kohlenkiste, Laterne, Fahrrad, Blumenkübel
  m.box(3, 24, 0, 9, 28, 3, (o, u, vv) => { o.c = mulc(lin('#5a4634'), (vv % 1.5) < 0.4 ? 0.7 : 1); }, (o, u, vv) => { o.c = hash(Math.floor(u * 2), Math.floor(vv * 2), 999) > 0.4 ? lin('#1c1a1c') : lin('#34302e'); });
  laterne(m, 28.5, 28.5, 9, P.warm, 30); if (!an) m.lights.pop();
  m.cyl(13, 26, 1.2, 0, 1.8, o => { o.c = lin('#b5623c'); }, o => { o.c = P.erde; }); m.ell(13, 26, 2.8, 1.2, 1.2, 1.1, (o, t, pp) => { o.c = pp < 1.2 ? pick(Math.floor(t * 3), [P.rot, P.gelb, P.weiss]) : P.laub; });
  hecke(m, 1, 20.4, 2.4, 31, 2.4, 1000);
}
def('gatehouse', 2, 2, 44, gatehouse); def('k3_pfoertner', 2, 2, 44, gatehouse);

// ==================== Werkstor mit Kette (3×1) ====================
function werktor(m, v) { const offen = v & 1, W = 48, H = 16, yT = 8;
  gnd(m, 0.5, 0.5, W - 0.5, H - 0.5, (o, u, vv, X, Y) => { if (X > 12 && X < 36) { COBBLE(991)(o, u, vv, X, Y); const tr = Math.min(Math.abs(X - 20.5), Math.abs(X - 24), Math.abs(X - 27.5)); if (tr < 0.45 && !offen) o.c = mulc(lin('#2a2622'), 0.9 + hash(Math.floor(Y * 2), 3, 992) * 0.3); else if (tr < 1.2 && hash(Math.floor(X * 2), Math.floor(Y * 2), 993) > 0.7 && !offen) o.c = mixc(o.c, DARK, 0.5); } else WILD(994)(o, u, vv, X, Y); });
  const brick = alt(mKlinker(BRICK, BRICK2, 995), 996, 0.7), eisen = o => { o.c = IRON; o.sp = 0.4; o.sh = 24; o.noH = true; };
  for (const px of [8, 36]) { m.box(px, yT - 2, 0, px + 4, yT + 2, 15, brick, mFlat(P.steinD)); m.box(px - 0.5, yT - 2.5, 15, px + 4.5, yT + 2.5, 16.2, o => { o.c = P.stein; o.noH = true; }); m.ell(px + 2, yT, 17.6, 1.3, 1.3, 1.4, o => { o.c = lin('#fff0c0'); o.e = E(P.warm, offen ? 2.4 : 0.5); o.noH = true; }); m.light(px + 2, yT + 2, 17, 30, P.warm, offen ? 0.8 : 0.25, 'lamp'); }
  // niedrige Mauer mit Gitter links und rechts
  for (const [a, b] of [[0.6, 8], [40, 47.4]]) { m.box(a, yT - 0.8, 0, b, yT + 0.8, 3, brick, mFlat(P.steinD)); for (let x = a + 0.5; x <= b - 0.3; x += 1.2) m.tube([x, yT, 3], [x, yT, 9.4], 0.2, eisen); m.tube([a, yT, 8.4], [b, yT, 8.4], 0.22, eisen); }
  // Torflügel
  const leaf = (a0, dir) => { const L = 12; for (let k = 0; k <= 10; k++) { const t = k / 10 * L, X = offen ? a0 : a0 + dir * t, Y = offen ? yT - t : yT, top = 10.6 + Math.sin(k / 10 * Math.PI * (dir > 0 ? 0.5 : 0.5) + (dir > 0 ? 0 : Math.PI / 2)) * 1.6; m.tube([X, Y, 0.6], [X, Y, top], 0.22, eisen); m.ell(X, Y, top + 0.5, 0.35, 0.35, 0.6, o => { o.c = BRASSD; o.noH = true; }); }
    const e = offen ? [a0, yT - L] : [a0 + dir * L, yT]; for (const z of [1.2, 5.4, 9.2]) m.tube([a0, yT, z], [e[0], e[1], z], 0.25, eisen); m.tube([a0, yT, 1.2], [e[0], e[1], 9.2], 0.2, eisen); };
  leaf(12, 1); leaf(36, -1);
  if (!offen) { // Kette (frisch geölt) mit Vorhängeschloss
    for (let k = 0; k <= 8; k++) { const t = k / 8, X = 22.4 + t * 3.2, Z = 5.6 - Math.sin(t * Math.PI) * 1.3; m.ell(X, yT + 0.5, Z, 0.42, 0.3, 0.42, o => { o.c = k % 2 ? lin('#c8ccd0') : lin('#8e969c'); o.sp = 0.9; o.sh = 60; o.noH = true; }); m.ell(X, yT - 0.5, Z, 0.42, 0.3, 0.42, o => { o.c = k % 2 ? lin('#c8ccd0') : lin('#8e969c'); o.sp = 0.9; o.sh = 60; o.noH = true; }); }
    for (const yy of [yT + 0.7, yT - 0.7]) m.box(23.3, Math.min(yy, yy), 2.6, 24.7, yy + 0.01, 4.2, o => { o.c = BRASS; o.sp = 0.8; o.sh = 40; o.noH = true; }); Q(m, 'y', yT + 0.75, 23.3, 24.7, 2.6, 4.2, (o, u, vv) => { o.c = (Math.abs(u - 0.7) < 0.2 && vv > 0.5 && vv < 1.1) ? P.schwarz : BRASS; o.sp = 0.8; o.bias = 0.6; }); back(m, 'Y', yT - 0.75, 23.3, 24.7, 2.6, 4.2, o => { o.c = BRASS; o.sp = 0.8; }); }
  // Schildrahmen über dem Tor
  m.tube([10, yT, 15], [10, yT, 17.2], 0.3, eisen); m.tube([38, yT, 15], [38, yT, 17.2], 0.3, eisen);
  tafel(m, 'y', yT, 11, 16.4, ['HOLLOW', 'WORKS'], lin('#1c2026'), offen ? GOLD : lin('#efe9d4'), { w: 26, rim: IRON, glow: offen ? 1.2 : 0 });
  unkraut(m, 1, 10, 11, 15, 997, offen ? 3 : 10); unkraut(m, 37, 10, 47, 15, 998, offen ? 3 : 10);
}
def('werktor', 3, 1, 48, werktor); def('k3_werktor', 3, 1, 48, werktor);

window.WART.K3 = { F, txt, txtW, txtRoh, tafel, mPutz, mKlinker, alt, mBlech, rSlate, LAWN, WILD, GRAVEL, PAVE, ASPH, COBBLE, back, winB, fenster, door, awning, walm, efeu, vernagelt, busch, baum, hecke, blumen, kamin, fahne, laterne, brunnen, unkraut, litFn, sims, shed, schlot, rohr, laster, fass, kiste, schirm, zaun,
  col: { GOLD, BRASS, BRASSD, IRON, IRON2, CREAM, CREAMD, DARK, RUST, RUST2, WINE, NAVY, SOOT, BRICK, BRICK2, BRICKO, BRICKO2, GLAS_O, GLAS_U, GLASD } };
})();
