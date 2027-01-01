// Fogwick – Grafik Welle 1 (28+1 neue Gebäude der Demo), Stil wie world-art.js (3D-Punktwolke, Iso, Pixel).
// Nutzt das Bau-Werkzeug window.WART.K2 (wie art-k2.js / besonder-art.js). world-art.js bleibt unverändert; die dort nicht
// weitergegebenen Helfer (Wand-Materialien, Tür, Markise, Schild-Schrift 3×5 / 5×7, pixText …) stehen hier als 1:1-Kopie.
// Je Gebäude 4 Stufen: <id> (= Stufe 1), <id>2, <id>3, <id>4. Grundstück von Anfang an in Endgröße.
// Schilder: englisch, pixelgenau (pixText), in den Drehungen 1/2 trägt die Rückseite denselben Schriftzug.
//
// id            Größe  Schild (so steht es auf der Tafel; „/“ = neue Zeile)
// phonebox      1×1    PHONE
// farmstand     2×2    FARM / STAND
// orchard       3×2    APPLEWOOD (Stufe 4: + ORCHARD)
// fireshed      2×2    FIRE / SHED
// salon         2×2    BIG HAIR (ab Stufe 2: + SALON)
// square        3×3    TOWN SQUARE
// dairyfarm     3×3    MEADOW / DAIRY
// postoffice    3×2    POST OFFICE (ab Stufe 3: FOGWICK / POST OFFICE)
// florist       2×2    PETAL / & POT
// pharmacy      2×2    WILLOW / PHARMACY
// pizzeria      3×2    LUIGI'S / FLYING SLICE
// records       2×2    GROOVE / ATTIC
// grange        3×2    FOGWICK / GRANGE HALL
// motel         3×3    SLEEPY OWL / MOTEL + VACANCY
// sportsground  3×3    FOGWICK / ROVERS
// carwash       3×2    CAR WASH (ab Stufe 3: BUBBLE / TUNNEL + CAR WASH)
// apartments    2×2    MAPLE / COURT
// library       2×2    LANTERN / LIBRARY
// chapel        2×2    CHAPEL
// vet           2×2    PAWS & / CLAWS + VET
// diner         3×2    DOT'S / CHROME DINER + EAT
// comics        2×2    CAPTAIN / PANEL'S (ab Stufe 3: + COMICS)
// computers     2×2    BYTE / BARN
// photo         2×2    SNAP / HOUR / PHOTO
// bmx           3×3    DIRT DEVILS (ab Stufe 2: + TRACK)
// skatepark     3×3    THE CONCRETE / WAVE
// hangout       2×2    THE / HANGOUT
// villa         3×3    POOL VILLA
// lido          3×3    LAKE LIDO
(() => {
'use strict';
const K = window.WART && WART.K2; if (!K) { console.warn('art-neu: WART.K2 fehlt'); return; }
const { def, P, C, E, lin, mulc, mixc, hash, fbm, vary, pick, mFlat, gnd, gBeton, disc, bench, lampGlobe, stoneBlocks, planks, slate, Q, win } = K;
const vnoise = WART.vnoise, MIR = 0, GLAS_O = lin('#5f8aa2'), GLAS_U = lin('#2f4a60');
// HD (Maßstab 2): Die Helfer-Kopien unten leiten bei WART.modelK(…, 2) auf die feinen Bauteile in world-art.js um (K.hd). Normal bleibt alles pixelgleich.
const HD = K.hd, HIGL = lin('#cfe4ee');
// ---------- 1:1 aus world-art.js übernommene Helfer (dort nicht über K2 weitergegeben) ----------
const TRIM = lin('#e6dcc2'), GUT = lin('#c4cace'), GUT2 = lin('#8e989e');   // Windbrett am Giebel, Dachrinne
const TILES = [[P.zRot, P.zRot2, P.zRot3], [P.zBraun, P.zBraun2, P.zBraun3], [P.zGrau, P.zGrau2, P.zGrau3], [P.zGruen, P.zGruen2, P.zGruen3]];
const mPutz = (col, s, sock) => HD.on() || HD.ruhe ? HD.mPutz(col, s, sock) : (o, u, v, X, Y, Z) => { let c = mulc(col, (0.93 + fbm(u * 0.3, v * 0.3, s, 2) * 0.14) * (0.95 + 0.07 * Math.min(1, v / 12))); if (v > 2.4 && v < 6.5 && fbm(u * 0.35, v * 0.6, s + 9, 2) > 0.66) c = mixc(c, C.moss2, 0.22); else if (fbm(u * 0.5, v * 0.12, s + 11, 2) > 0.7) c = mulc(c, 0.93);   /* Moos am Sockel, Regenspuren */ if (Z < 2.4) c = mulc(sock || mulc(col, 0.6), 0.9 + hash(Math.floor(u), Math.floor(v), s) * 0.15); o.c = c; o.sp = 0.04; };
const mKlinker = (c1, c2, s) => HD.on() || HD.ruhe ? HD.mKlinker(c1, c2, s) : (o, u, v) => { const r = Math.floor(v / 2), off = (r % 2) * 2, b = Math.floor((u + off) / 4), edge = ((u + off) % 4) < 0.5 || (v % 2) < 0.5; o.c = mulc(mixc(c1, c2, hash(b, r, s)), (edge ? 0.72 : 0.9 + hash(b, r, s + 1) * 0.22)); o.sp = 0.05; };
const mSiding = (col, s, h) => HD.on() || HD.ruhe ? HD.mSiding(col, s, h) : (o, u, v) => { h = h || 2; const row = Math.floor(v / h), k = v % h; o.c = mulc(col, (k < 0.5 ? 0.72 : 1) * (0.92 + hash(row, Math.floor(u / 9 + row * 3), s) * 0.14)); o.dn = [0, 0, (k - h / 2) * 0.15]; o.sp = 0.05; };
const mVSiding = (col, s, w) => HD.on() || HD.ruhe ? HD.mVSiding(col, s, w) : (o, u, v) => { w = w || 2; const row = Math.floor(u / w), k = u % w; o.c = mulc(col, (k < 0.5 ? 0.7 : 1) * (0.9 + hash(row, 3, s) * 0.18) * (0.95 + vnoise(row * 3.1, v * 0.4, s) * 0.1)); o.sp = 0.05; };
const mBlech = (col, s) => HD.ruhe ? HD.blech(col, s) : (o, u, v, X, Y, Z, f) => { const k = (u % 2) * Math.PI; let c = mulc(col, 0.84 + 0.16 * Math.cos(k)); if (fbm(u * 0.5, v * 0.07, s, 2) > 0.7) c = mixc(c, P.rost, 0.45); o.c = c; const d = Math.sin(k) * 0.45; o.dn = f === 'x' ? [0, d, 0] : [d, 0, 0]; o.sp = 0.35; o.sh = 20; };
const mWasch = (col, s) => HD.on() || HD.ruhe ? HD.mWasch(col, s) : (o, u, v) => { let c = mulc(col, 0.8 + KORN(u * 2, v * 2, s) * 0.38); if ((u % 8) < 0.5) c = mulc(c, 0.7); o.c = c; o.sp = 0.06; };
const mLogs = (s, w) => HD.ruhe ? HD.zLogs(mixc(P.holzM, C.shin, 0.45), P.braunD, s, w) : (o, u, v) => { const row = Math.floor(v / 2.5), k = v % 2.5; o.c = mulc(mixc(P.holzM, C.shin, hash(row, Math.floor((u + row * 5) / 11), s)), 0.75 + Math.sin(k / 2.5 * Math.PI) * 0.38); o.dn = [0, 0, (k - 1.25) * 0.4]; o.sp = 0.06; if (u < 1.5 || u > w - 1.5) o.c = mulc(P.braunD, 0.85 + Math.sin(k / 2.5 * Math.PI) * 0.4); };
const rTiles = (set, s) => (o, u, v, X, Y) => slate(o, u, v, X, Y, s, set[0], set[1], set[2], -1);
const rKies = (col, s) => (o, u, v, X, Y) => { o.c = mulc(col, 0.84 + KORN(X * 2, Y * 2, s) * 0.3); o.sp = 0.04; };
const rBlech = (col, s) => (o, u, v) => { const k = (v % 3); o.c = mulc(col, k < 0.5 ? 0.72 : 0.94 + hash(Math.floor(v / 3), Math.floor(u / 6), s) * 0.1); o.sp = 0.4; o.sh = 24; if (fbm(v * 0.3, u * 0.1, s, 2) > 0.72) o.c = mixc(o.c, P.rost, 0.4); };
function door(m, f, pl, a, w, h, op) {
  if (m.K > 1) return HD.door(m, f, pl, a, w, h, op);   // HD
  op = op || {}; const col = op.col || P.braun, fr = op.fr || P.weiss, r = w / 2, z0 = op.z || 0;
  Q(m, f, pl + 0.3, a, a + w, z0, z0 + h, (o, u, v) => {
    o.bias = 0.3;
    if (op.arch && v > h - r) { const d = (u - r) ** 2 + (v - (h - r)) ** 2; if (d > r * r) { o.skip = true; return; } if (d > (r - 0.9) ** 2) { o.c = fr; return; } }
    if (u < 0.8 || u > w - 0.8 || v > h - 0.8) { o.c = fr; return; }
    if (op.dbl && Math.abs(u - w / 2) < 0.4) { o.c = mulc(col, 0.5); return; }
    if (op.glass && v > h * (op.glass === 2 ? 0.12 : 0.45) && v < h - 1.8 && u > 1.6 && u < w - 1.6) { o.c = P.glas; o.sp = 0.9; o.sh = 60; o.e = E(op.glow || P.warm, 0.9); return; }
    o.c = mulc(col, (Math.floor(u / 1.5) % 2 ? 0.88 : 1) * (0.92 + hash(Math.floor(u), Math.floor(v), 9) * 0.14)); o.sp = 0.1;
    if (Math.abs(u - (op.dbl ? w / 2 - 1 : w - 1.9)) < 0.5 && Math.abs(v - h * 0.45) < 0.5) { o.c = P.gold; o.sp = 0.8; o.sh = 40; }
  });
  if (op.step !== 0) { const sc = op.stepC || P.stein; f === 'y' ? m.box(a - 0.8, pl, 0, a + w + 0.8, pl + 2, 1, mFlat(sc)) : m.box(pl, a - 0.8, 0, pl + 2, a + w + 0.8, 1, mFlat(sc)); }
  const c = a + w / 2; m.door = f === 'y' ? [c / 16, (pl + 4) / 16] : [(pl + 4) / 16, c / 16];
}
function awning(m, f, pl, a0, a1, zt, d, drop, c1, c2, sw) {
  if (m.K > 2) return WART.K2.hd.awning(m, f, pl, a0, a1, zt, d, drop, c1, c2, sw);   // FEIN
  const L = Math.hypot(d, drop); sw = sw || 2;
  for (let t = 0; t <= 1.0001; t += 0.45 / L) for (let A = a0; A <= a1 + 1e-6; A += m.h5) { const o = m.reset(); o.c = mulc(Math.floor((A - a0) / sw) % 2 ? c1 : c2, 0.9 + t * 0.15); o.bias = 0.45; const z = zt - t * drop; if (f === 'y') m.put(A, pl + t * d, z, 0, drop, d); else m.put(pl + t * d, A, z, drop, 0, d); }
  Q(m, f, pl + d, a0, a1, zt - drop - 1.6, zt - drop, (o, u, v) => { o.c = mulc(Math.floor(u / sw) % 2 ? (f === 'y' ? c1 : c2) : (f === 'y' ? c2 : c1), v < 0.5 && Math.floor(u) % 2 ? 0.6 : 0.85); o.bias = 0.5; });
}
function flat(m, x0, y0, x1, y1, z, ph, topMat, rimMat) {
  m.top(x0, y0, x1, y1, z, topMat);
  if (ph > 0) { m.box(x0, y0, z, x1, y0 + 1, z + ph, rimMat); m.box(x0, y0, z, x0 + 1, y1, z + ph, rimMat); m.box(x1 - 1, y0, z, x1, y1, z + ph, rimMat); m.box(x0, y1 - 1, z, x1, y1, z + ph, rimMat); }
}
function bitmap(m, f, pl, a0, z0, rows, pal, sc, bias) {
  if (HD.bitmapN) return HD.bitmapN(m, f, pl, a0, z0, rows, pal, sc, bias);   // SCHILD: ein Helfer für alle Drehungen (world-art.js)
  if (m.K > 1) return HD.bitmap(m, f, pl, a0, z0, rows, pal, sc, bias);   // HD
  sc = sc || 1; const H = rows.length, Wd = Math.max(...rows.map(r => r.length));
  Q(m, f, pl, a0, a0 + Wd * sc - 0.5, z0, z0 + H * sc - 0.5, (o, u, v) => {
    const ch = rows[H - 1 - Math.min(H - 1, Math.floor(v / sc))][Math.min(Wd - 1, Math.floor(u / sc))]; if (ch === ' ' || ch === undefined) { o.skip = true; return; }
    const p = pal[ch]; if (!p) { o.skip = true; return; } o.bias = bias === undefined ? 0.5 : bias;
    if (p.c) { o.c = p.c; if (p.e) o.e = p.e; o.sp = p.sp || 0.1; o.sh = 30; } else o.c = p;
  });
}
function wheel(m, ax, cx, cy, cz, r, t, hub) {
  const tyre = lin('#22242a');
  const face = (o, d, an) => { if (d > r * 0.55) { o.c = mulc(tyre, 0.9 + (Math.floor(an * 4) % 2) * 0.25); o.sp = 0.1; } else { o.c = d < r * 0.2 ? mulc(hub, 0.6) : hub; o.sp = 0.5; o.sh = 30; } };
  if (ax === 'y') disc(m, 'y', cy, cx, cz, r, face); else disc(m, 'x', cx, cy, cz, r, face);
  for (let an = 0; an < 6.283; an += (m.K > 2 ? 0.4 / 2 : 0.4) / r) for (let d = 0; d <= t; d += m.h5) { const o = m.reset(); o.c = mulc(tyre, 0.85 + (Math.floor(an * r) % 2) * 0.25); const c = Math.cos(an), s = Math.sin(an); if (ax === 'y') m.put(cx + c * r, cy - d, cz + s * r, c, 0, s); else m.put(cx - d, cy + c * r, cz + s * r, 0, c, s); }
}
function chimney80(m, x0, y0, x1, y1, z0, z1, col, col2) {
  m.box(x0, y0, z0, x1, y1, z1, mKlinker(col || P.klinker, col2 || P.klinker2, 31), (o, u, v) => { o.c = (u > 0.9 && v > 0.9 && u < x1 - x0 - 0.9 && v < y1 - y0 - 0.9) ? C.dark : P.betonD; });
  m.box(x0 - 0.5, y0 - 0.5, z1 - 1.2, x1 + 0.5, y1 + 0.5, z1 - 0.4, mFlat(P.betonD));
  m.smoke.push([(x0 + x1) / 2, (y0 + y1) / 2, z1 + 1]);
}
function antenna(m, x, y, z, h) { if (HD.ruhe) return HD.zAntenne(m, x, y, z, h);
  const mt = o => { o.c = P.blech; o.sp = 0.6; o.sh = 30; };
  m.tube([x, y, z], [x, y, z + h], 0.3, mt);
  for (const [k, l] of [[0.95, 2.4], [0.8, 3], [0.65, 3.6]]) m.tube([x - l, y, z + h * k], [x + l, y, z + h * k], 0.25, mt);
  m.tube([x, y - 2, z + h * 0.5], [x, y + 2, z + h * 0.5], 0.25, mt);
}
function dish(m, x, y, z) { m.tube([x, y, z], [x, y, z + 2], 0.4, o => { o.c = P.blechD; }); m.ell(x + 0.6, y + 0.6, z + 3.2, 2.4, 2.4, 2, (o, t, p, X, Y) => { const k = (X - x) + (Y - y); o.c = k > 1.2 ? P.weiss : P.blech; o.sp = 0.3; if (k > 2.2) o.c = P.blechD; }); }
function bin(m, x, y, col) { m.cyl(x, y, 1.5, 0, 4, (o, u, v) => { o.c = mulc(col || P.blechD, (Math.floor(u * 1.2) % 2 ? 0.85 : 1)); o.sp = 0.4; o.sh = 20; }, o => { o.c = mulc(col || P.blechD, 0.7); }); m.cyl(x, y, 1.7, 4, 4.6, o => { o.c = P.blech; o.sp = 0.5; }, o => { o.c = P.blech; o.sp = 0.5; }); }
function hedge(m, x0, y0, x1, y1, h, s) { m.box(x0, y0, 0, x1, y1, h, (o, u, v, X, Y, Z) => { if (WART.K2.hd.fein() || WART.K2.hd.ruhe) return WART.K2.hd.laub(o, X, Y, Z, s || 3, P.hecke, P.hecke2, P.laub, 0.5, 0.88); const n = KORN(X * 2 + Y * 2, Z * 2, s || 3); o.c = mulc(n > 0.55 ? P.hecke2 : P.hecke, 0.75 + n * 0.5); o.dn = [(n - 0.5) * 0.8, (n - 0.5) * 0.6, 0]; }, (o, u, v, X, Y) => { if (WART.K2.hd.fein() || WART.K2.hd.ruhe) return WART.K2.hd.laub(o, X, Y, h, (s || 3) + 1, P.laub, P.hecke2, P.laub2, 0.5, 0.85); const n = KORN(X * 2, Y * 2, (s || 3) + 1); o.c = mulc(n > 0.5 ? P.hecke2 : P.laub, 0.8 + n * 0.45); o.dn = [(n - 0.5) * 0.7, (n - 0.5) * 0.7, 0]; }); }
function tree(m, x, y, s, c1, c2, c3, seed) {
  s = s || 1; m.tube([x, y, 0], [x, y, 9 * s], 1.1 * s, (o, t, k) => { o.c = mulc(C.bark, 0.85 + hash(Math.floor(t * 3), Math.floor(k * 9), 131) * 0.4); });
  for (const [dx, dy, dz, r] of [[0, 0, 15, 6.2], [-3.4, 1.5, 11.5, 4.4], [3.2, -1, 12, 4.6], [0.5, 3.2, 11, 4], [-1, -3, 13, 4.2]]) m.ell(x + dx * s, y + dy * s, dz * s, r * s, r * s, r * s * 0.9, (o, t, p, X, Y, Z) => { if (WART.K2.hd.fein() || WART.K2.hd.ruhe) return WART.K2.hd.laub(o, X, Y, Z, seed || 151, c1, c2, c3, 0.5, 0.86); const n = KORN(X * 2, Y * 2 + Z * 2, seed || 151); o.c = mulc(n > 0.86 ? c3 : n > 0.5 ? c2 : c1, 0.72 + n * 0.5); o.sp = 0.06; o.dn = [(n - 0.5) * 0.9, (KORN(Z * 2, X * 2, 152) - 0.5) * 0.9, 0]; });
}
function fence(m, pts, h, col, rails) { if (HD.ruhe && HD.zFence(m, pts, h, col, rails)) return;
  const w = o => { o.c = col; o.sp = 0.05; };
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 4)); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; m.box(x - 0.4, y - 0.4, 0, x + 0.4, y + 0.4, h, w); } for (let r = 0; r < (rails || 2); r++) { const z = h * (0.45 + r * 0.4); m.tube([a[0], a[1], z], [b[0], b[1], z], 0.3, w); } }
}
function crate(m, x, y, z, w, d, h, col, fill) { m.box(x, y, z, x + w, y + d, z + h, (o, u, v) => { o.c = mulc(col || P.holzH, (v % 1.5) < 0.5 ? 0.7 : 1); }, (o, u, v) => { const e = u < 0.6 || v < 0.6 || u > w - 0.6 || v > d - 0.6; o.c = e ? mulc(col || P.holzH, 0.8) : (fill ? mulc(pick(Math.floor(u * 1.3) + Math.floor(v * 1.3) * 3, fill), 0.85 + KORN(u * 2, v * 2, 5) * 0.3) : P.braunD); if (!e && fill) o.sp = 0.3; }); }
function neon(m, pts, col, r) { m.poly(pts, r || 0.45, o => { o.c = mixc(col, [1, 1, 1], 0.5); o.e = E(col, 3.2); o.bias = 0.6; }); }
const gKies = s => (o, u, v, X, Y) => { if (WART.K2.hd.fein() || WART.K2.hd.ruhe) return WART.K2.hd.kies(o, X, Y, P.kies, P.kies2, s); o.c = mulc(KORN(X * 2, Y * 2, s) > 0.5 ? P.kies : P.kies2, 0.85 + KORN(X * 2, Y * 2, s + 1) * 0.25); };
const gRasen = s => (o, u, v, X, Y) => { o.c = mulc((Math.floor((X + Y) / 4) % 2) ? P.rasen : P.rasen2, 0.85 + KORN(X * 2, Y * 2, s) * 0.28); if (HD.on()) HD.lawn(o, X, Y); };
const gErde = s => (o, u, v, X, Y) => { o.c = mulc(mixc(P.erde, P.erde2, fbm(X * 0.2, Y * 0.2, s, 2)), 0.85 + KORN(X * 2, Y * 2, s + 1) * 0.3); };
function hen(m, x, y, col, rooster, z0) { const k = (rooster ? 1.25 : 1) * (window.WART && WART.figPx < 9.5 ? 0.7 : 1) /* 47-MASS */; z0 = z0 || 0; m.ell(x, y, z0 + 1.6 * k, 1.5 * k, 1.3 * k, 1.4 * k, o => { o.c = col; o.sp = 0.1; }); m.ell(x + 1.1 * k, y + 0.9 * k, z0 + 2.9 * k, 0.9 * k, 0.9 * k, 0.9 * k, o => { o.c = col; }); m.ell(x + 1.2 * k, y + 1 * k, z0 + 3.9 * k, 0.5, 0.5, 0.55, o => { o.c = P.rot; }); m.ell(x + 1.9 * k, y + 1.6 * k, z0 + 2.7 * k, 0.45, 0.45, 0.3, o => { o.c = P.gelb; }); m.ell(x - 1.3 * k, y - 0.9 * k, z0 + 2.4 * k, 0.9 * k, 0.8 * k, 1.1 * k, o => { o.c = rooster ? P.gruen : mulc(col, 0.85); }); }
const LAWN = (o, u, v, X, Y) => { const s = Math.floor((X + Y) / 3) % 2; o.c = mulc(s ? P.rasen : P.rasen2, 0.92 + KORN(X * 2, Y * 2, 811) * 0.16); if (HD.on()) HD.lawn(o, X, Y); };
const PAVE = (o, u, v, X, Y) => { if (HD.on()) return HD.pave(o, X, Y); const e = (Math.floor(X) % 3 === 0) || (Math.floor(Y) % 3 === 0); o.c = mulc(P.stein, e ? 0.78 : 0.95 + hash(Math.floor(X / 3), Math.floor(Y / 3), 812) * 0.12); };
const GRAVEL = (o, u, v, X, Y) => { if (WART.K2.hd.fein() || WART.K2.hd.ruhe) return WART.K2.hd.kies(o, X, Y, P.kies, P.kies2, 813); o.c = mulc(KORN(X * 2, Y * 2, 813) > 0.5 ? P.kies : P.kies2, 0.9 + KORN(X * 3, Y * 3, 814) * 0.2); };
const ASPH = (o, u, v, X, Y) => { if (WART.K2.hd.fein() || WART.K2.hd.ruhe) return WART.K2.hd.asph(o, X, Y, P.asphalt, 815); o.c = mulc(P.asphalt, 0.9 + KORN(X * 2, Y * 2, 815) * 0.2); };
function picket(m, x0, y0, x1, y1, h, col) { if (m.K > 1 || HD.ruhe) return HD.picket(m, x0, y0, x1, y1, h, col); const hor = Math.abs(x1 - x0) > Math.abs(y1 - y0), L = hor ? x1 - x0 : y1 - y0; const n = Math.max(1, Math.round(L / 3)); for (let k = 0; k <= n; k++) { const x = hor ? x0 + L * k / n : x0, y = hor ? y0 : y0 + L * k / n; m.box(x - 0.4, y - 0.4, 0, x + 0.4, y + 0.4, h, o => { o.c = col; }); } const r = o => { o.c = mulc(col, 0.88); }; m.tube([x0, y0, h * 0.7], [x1, y1, h * 0.7], 0.3, r); }
function path(m, x, y0, y1, w, mat) { const mt = mat || PAVE; gnd(m, x - w / 2, y0, x + w / 2, y1, HD.ruhe ? (o, u, v, X, Y, Z) => { mt(o, u, v, X, Y, Z); if (m.K === 2) o.bias += 0.7; } /* 57-KANTE: liegt auf dem Rasen (gleiche Höhe → Streifen) */ : mt); }
function mailbox(m, x, y, col) { m.tube([x, y, 0], [x, y, 3.2], 0.3, o => { o.c = P.braunD; }); m.box(x - 0.9, y - 0.6, 3.2, x + 0.9, y + 0.6, 4.6, o => { o.c = col; o.sp = 0.4; }, o => { o.c = mulc(col, 1.15); }); }
function car(m, x, y, col, ax, o) { const PK = window.WART && WART.PARK; if (PK) return PK.auto(m, x, y, col, ax, 0, o);   /* 74-MASS */
  // kleines 80er-Auto (7 lang, 3.4 breit), ax 'x' = Länge entlang X
  const body = o => { o.c = col; o.sp = 0.5; o.sh = 40; }, glass = o => { o.c = P.glasT; o.sp = 0.9; o.sh = 60; };
  if (ax === 'y') { m.box(x, y, 1, x + 3.4, y + 7, 2.8, body); m.box(x + 0.3, y + 1.6, 2.8, x + 3.1, y + 5.4, 4.4, glass, body); wheel(m, 'x', x + 3.4, y + 1.6, 1, 1, 0.6, P.chrom); wheel(m, 'x', x + 3.4, y + 5.4, 1, 1, 0.6, P.chrom); m.box(x + 0.4, y + 7, 1.6, x + 1.1, y + 7.2, 2.2, o => { o.c = P.rot; o.e = E(P.nRot, 0.3); }); m.box(x + 2.3, y + 7, 1.6, x + 3, y + 7.2, 2.2, o => { o.c = P.rot; o.e = E(P.nRot, 0.3); }); }
  else { m.box(x, y, 1, x + 7, y + 3.4, 2.8, body); m.box(x + 1.6, y + 0.3, 2.8, x + 5.4, y + 3.1, 4.4, glass, body); wheel(m, 'y', x + 1.6, y + 3.4, 1, 1, 0.6, P.chrom); wheel(m, 'y', x + 5.4, y + 3.4, 1, 1, 0.6, P.chrom); m.box(x + 7, y + 0.4, 1.6, x + 7.2, y + 1.1, 2.2, o => { o.c = P.gelb; o.e = E(P.warm, 0.3); }); m.box(x + 7, y + 2.3, 1.6, x + 7.2, y + 3, 2.2, o => { o.c = P.gelb; o.e = E(P.warm, 0.3); }); }
}
const FONT = { A: ['###', '# #', '###', '# #', '# #'], B: ['###', '# #', '## ', '# #', '###'], E: ['###', '#  ', '## ', '#  ', '###'], H: ['# #', '# #', '###', '# #', '# #'], G: ['###', '#  ', '# #', '# #', '###'], I: ['#', '#', '#', '#', '#'], K: ['# #', '# #', '## ', '# #', '# #'], L: ['#  ', '#  ', '#  ', '#  ', '###'], M: ['# #', '###', '###', '# #', '# #'], N: ['## ', '# #', '# #', '# #', '# #'], O: ['###', '# #', '# #', '# #', '###'], P: ['###', '# #', '###', '#  ', '#  '], R: ['## ', '# #', '## ', '# #', '# #'], T: ['###', ' # ', ' # ', ' # ', ' # '], U: ['# #', '# #', '# #', '# #', '###'], Z: ['###', '  #', ' # ', '#  ', '###'], C: ['###', '#  ', '#  ', '#  ', '###'], D: ['## ', '# #', '# #', '# #', '## '], W: ['# #', '# #', '###', '###', '# #'], Q: ['###', '# #', '# #', '###', '  #'], V: ['# #', '# #', '# #', '# #', ' # '], X: ['# #', '# #', ' # ', '# #', '# #'], Y: ['# #', '# #', ' # ', ' # ', ' # '], S: ['###', '#  ', '###', '  #', '###'], F: ['###', '#  ', '## ', '#  ', '#  '], ' ': ['  ', '  ', '  ', '  ', '  '] };
const FONT7 = { 'A': [' ### ', '#   #', '#   #', '#####', '#   #', '#   #', '#   #'], 'B': ['#####', '#   #', '#   #', '#### ', '#   #', '#   #', '#####'], 'C': [' ####', '#    ', '#    ', '#    ', '#    ', '#    ', ' ####'], 'D': ['#### ', '#   #', '#   #', '#   #', '#   #', '#   #', '#### '], 'E': ['#####', '#    ', '#    ', '#### ', '#    ', '#    ', '#####'], 'F': ['#####', '#    ', '#    ', '#### ', '#    ', '#    ', '#    '], 'G': [' ####', '#    ', '#    ', '# ###', '#   #', '#   #', ' ####'], 'H': ['#   #', '#   #', '#   #', '#####', '#   #', '#   #', '#   #'], 'I': ['###', ' # ', ' # ', ' # ', ' # ', ' # ', '###'], 'K': ['#   #', '#  # ', '# #  ', '##   ', '# #  ', '#  # ', '#   #'], 'L': ['#    ', '#    ', '#    ', '#    ', '#    ', '#    ', '#####'], 'M': ['#   #', '## ##', '# # #', '# # #', '#   #', '#   #', '#   #'], 'N': ['#   #', '##  #', '# # #', '# # #', '#  ##', '#   #', '#   #'], 'O': [' ### ', '#   #', '#   #', '#   #', '#   #', '#   #', ' ### '], 'P': ['#### ', '#   #', '#   #', '#### ', '#    ', '#    ', '#    '], 'R': ['#### ', '#   #', '#   #', '#### ', '# #  ', '#  # ', '#   #'], 'S': [' ####', '#    ', '#    ', ' ### ', '    #', '    #', '#### '], 'T': ['#####', '  #  ', '  #  ', '  #  ', '  #  ', '  #  ', '  #  '], 'U': ['#   #', '#   #', '#   #', '#   #', '#   #', '#   #', ' ### '], 'V': ['#   #', '#   #', '#   #', '#   #', ' # # ', ' # # ', '  #  '], 'W': ['#   #', '#   #', '#   #', '# # #', '# # #', '## ##', '#   #'], 'X': ['#   #', '#   #', ' # # ', '  #  ', ' # # ', '#   #', '#   #'], 'Y': ['#   #', '#   #', ' # # ', '  #  ', '  #  ', '  #  ', '  #  '], ' ': ['  ', '  ', '  ', '  ', '  ', '  ', '  '] };
function textRows(s, big) { const F = big ? FONT7 : FONT, n = big ? 7 : 5, r = Array(n).fill(''); for (const ch of s) { const g = F[ch] || F[' ']; for (let i = 0; i < n; i++) r[i] += g[i] + ' '; } return HD.tag(MIR ? r.map(x => [...x].reverse().join('')) : r, s, big, F); }
const textW = (s, big) => textRows(s, big)[0].length;
function pixText(m, y, a0, z0, rows, col, glow) { if (HD.pixTextN) return HD.pixTextN(m, y, a0, z0, rows, col, glow);   /* SCHILD: ein Helfer für alle Drehungen (world-art.js) */ if (m.K > 1) return HD.pixText(m, y, a0, z0, rows, col, glow); const H = rows.length, yr = y; a0 = Math.round(a0); y = Math.ceil(y - 1e-6); z0 = Math.round(z0); const gm = gMid(rows);   // POLISH: jeder Buchstabe aufrecht (Treppe je Buchstabe statt je Spalte – sonst las sich O wie D)
  if (!m.rec && (m.rot === 1 || m.rot === 2)) { const Wd = rows[0].length, yb = Math.floor(yr + 1e-6) - 1; for (let r = 0; r < H; r++) for (let c = 0; c < Wd; c++) { if (rows[H - 1 - r][Wd - 1 - c] !== '#') continue; const X = a0 + c, o = m.reset(), fr = (X - a0 - (Wd - 1 - gm[Wd - 1 - c])) / 2; o.c = col; if (glow) o.e = E(col, glow); o.bias = 1.7; o.sp = 0.1; m.put(X, yb, z0 + r + (m.rot === 1 ? -fr : fr), 0, -1, 0); } } for (let r = 0; r < H; r++) for (let c = 0; c < rows[r].length; c++) { if (rows[H - 1 - r][c] !== '#') continue; const X = a0 + c, o = m.reset(); o.c = col; if (glow) o.e = E(col, glow); o.bias = 1.7; o.sp = 0.1; m.put(X, y, z0 + r + (c - gm[c]) / 2, 0, 1, 0); } }
function gMid(rows) { if (rows._gm) return rows._gm; const Wd = Math.max(...rows.map(r => r.length)), on = c => rows.some(r => r[c] === '#'), gm = new Array(Wd).fill(0); let c = 0; while (c < Wd) { if (!on(c)) { gm[c] = c; c++; continue; } let e = c; while (e + 1 < Wd && on(e + 1)) e++; for (let k = c; k <= e; k++) gm[k] = (c + e) / 2; c = e + 1; } rows._gm = gm; return gm; }   // POLISH: Mitte des Buchstabens je Spalte
function bike(m, x, y, col) { for (const dx of [0, 3.2]) m.cyl(x + dx, y, 1.2, 0.2, 0.5, o => { o.c = P.schwarz; o.sp = 0.3; }, o => { o.c = P.blechD; }); m.tube([x, y, 1.4], [x + 3.2, y, 1.4], 0.25, o => { o.c = col; o.sp = 0.5; }); m.tube([x + 1.4, y, 1.4], [x + 1.2, y, 2.8], 0.22, o => { o.c = col; }); m.box(x + 0.8, y - 0.4, 2.8, x + 1.8, y + 0.4, 3.1, o => { o.c = P.schwarz; }); m.tube([x + 3, y, 1.4], [x + 3, y, 3.2], 0.2, o => { o.c = P.blech; }); }
function parasol(m, x, y, c) { const st = m.st; if (st) st.busy++;   /* steht am Boden: die Aufstockung darf ihn nicht strecken */ try { schirm(m, x, y, c); } finally { if (st) st.busy--; } }
function schirm(m, x, y, c) { m.cyl(x, y, 1.6, 3, 3.4, o => { o.c = P.weiss; }); m.tube([x, y, 0], [x, y, 9], 0.25, o => { o.c = P.blech; }); m.cone(x, y, 4, 0.3, 8.4, 2.2, (o, t) => { o.c = Math.floor(t * 8 / 6.283) % 2 ? c : P.weiss; }); }
function bulbs(m, x0, x1, y, z, n) { for (let k = 0; k < n; k++) m.ell(x0 + (x1 - x0) * k / (n - 1), y, z, 0.4, 0.4, 0.4, o => { const c = [P.nGelb, P.nPink, P.nCyan][k % 3]; o.c = c; o.e = E(c, 2.2); }); }
function tub(m, x, y, s) { m.cyl(x, y, 1.3, 0, 1.8, (o, u, vv) => { o.c = mulc(lin('#b5623c'), vv > 1.2 ? 1.15 : 0.9); }, o => { o.c = P.erde; }); for (const [ax, ay, k] of [[-0.6, -0.3, 0], [0.6, 0.2, 1], [0, 0.7, 2], [0.1, -0.6, 3]]) m.ell(x + ax, y + ay, 2.7, 0.75, 0.75, 0.8, (o, t, pp) => { o.c = pp < 1.2 ? pick(s + k, [P.rot, P.gelb, P.rosa, P.weiss, P.koralle, P.flieder]) : P.laub; }); }
const ring = (m, x0, y0, x1, y1, z0, z1, mat) => { m.box(x0, y0, z0, x1, y0 + 1, z1, mat); m.box(x0, y0, z0, x0 + 1, y1, z1, mat); m.box(x1 - 1, y0, z0, x1, y1, z1, mat); m.box(x0, y1 - 1, z0, x1, y1, z1, mat); };
const items = (cols, k) => (o, u, v) => { if ((v % 2.4) < 0.6) { o.c = P.braunD; o.e = null; return; } const c = pick(Math.floor(u / (k || 1)) * 7 + Math.floor(v / 2.4) * 3 + Math.floor(hash(Math.floor(u / (k || 1)), Math.floor(v / 2.4), 77) * 5), cols); o.c = c; o.e = E(c, 0.55); o.sp = 0.2; };
function fireTruck(m, x, y, big) { const PK = window.WART && WART.PARK; if (PK) return PK.feuerwehr(m, x, y, big);   /* 74-MASS */
  // rotes Löschfahrzeug, Länge entlang Y (Front nach vorne)
  const L = big ? 11 : 8.4, red = o => { o.c = P.rot; o.sp = 0.5; o.sh = 40; };
  m.box(x, y, 1.2, x + 4.2, y + L, 5.2, (o, u, vv) => { red(o); if (vv > 1.4 && vv < 2) o.c = P.weiss; if (vv < 0.5) o.c = P.blechD; }, red);
  m.box(x + 0.2, y + L - 3, 5.2, x + 4, y + L - 0.2, 7.2, (o, u, vv) => { if (vv > 0.4 && vv < 1.6) { o.c = P.glasT; o.sp = 0.9; } else red(o); }, red);
  m.box(x + 1.5, y + L - 2, 7.2, x + 2.7, y + L - 1, 8, o => { o.c = P.blau; o.e = E(P.nBlau, 2.2); });
  if (big) { for (const px of [x + 1.2, x + 3]) m.tube([px, y + 0.4, 5.6], [px, y + L - 3.4, 5.9], 0.2, o => { o.c = P.chrom; o.sp = 0.7; }); for (let k = 0; k < 6; k++) m.tube([x + 1.2, y + 0.8 + k * 1.2, 5.7], [x + 3, y + 0.8 + k * 1.2, 5.7], 0.15, o => { o.c = P.chrom; }); } else m.cyl(x + 2.1, y + 2.2, 1.3, 5.2, 6.4, o => { o.c = P.gelb; }, o => { o.c = P.blechD; });
  for (const wy of [y + 1.8, y + L - 2]) wheel(m, 'x', x + 4.2, wy, 1.2, 1.2, 0.7, P.chrom);
  for (const lx of [x + 0.5, x + 3.1]) m.box(lx, y + L, 2, lx + 0.7, y + L + 0.2, 2.7, o => { o.c = P.gelb; o.e = E(P.warm, 0.5); });
}
function sacks(m, x, y, n, s) { for (let k = 0; k < n; k++) m.ell(x + (k % 3) * 2.1, y + Math.floor(k / 3) * 0.6, 1.1 + Math.floor(k / 3) * 1.5, 1.1, 0.9, 1.1, (o, t, p) => { o.c = mulc(P.creme, 0.85 + hash(k, s, 991) * 0.2); if (p < 0.5) o.c = P.braun; }); }
function silo(m, x, y, r, h, col) { m.cyl(x, y, r, 0, h, (o, u, vv) => { o.c = mulc(col, 0.88 + 0.12 * Math.cos(u * 1.6)); o.sp = 0.5; o.sh = 30; if ((vv * h) % 5 < 0.4) o.c = mulc(col, 0.7); }); m.cone(x, y, r, 0.4, h, r * 0.6, o => { o.c = mulc(col, 0.8); o.sp = 0.4; }); m.tube([x + r, y, 0], [x + r, y, h], 0.2, o => { o.c = P.blechD; }); }
function churn(m, x, y) { m.cyl(x, y, 0.8, 0, 2.2, o => { o.c = P.chrom; o.sp = 0.7; o.sh = 40; }); m.cyl(x, y, 0.5, 2.2, 3, o => { o.c = P.blech; o.sp = 0.6; }, o => { o.c = P.blechD; }); }
function pallet(m, x, y, col) { m.box(x, y, 0, x + 3, y + 2.6, 0.5, o => { o.c = P.holzH; }); m.box(x + 0.2, y + 0.2, 0.5, x + 2.8, y + 2.4, 2.6, (o, u, vv) => { o.c = mulc(col, (Math.floor(u * 0.9) + Math.floor(vv * 0.9)) % 2 ? 0.85 : 1); }, o => { o.c = mulc(col, 1.1); }); }
const SAND = (o, u, v, X, Y) => { o.c = mulc(P.stroh, 0.95 + KORN(X * 2, Y * 2, 931) * 0.12); };
function slide(m, x, y, col) { const st = o => { o.c = col; o.sp = 0.5; }; for (const px of [x, x + 2.4]) { m.tube([px, y, 0], [px, y, 8.4], 0.25, st); } for (let k = 1; k < 5; k++) m.tube([x, y, k * 1.6], [x + 2.4, y, k * 1.6], 0.18, o => { o.c = P.blech; }); for (let t = 0; t <= 1.001; t += 0.04) for (let X = x; X <= x + 2.4; X += m.h5) { const o = m.reset(); const e = X < x + 0.4 || X > x + 2; o.c = e ? col : P.chrom; o.sp = 0.7; o.sh = 40; o.bias = 0.2; m.put(X, y + 0.4 + t * 9, 7.6 - t * 7, 0, 7, 9); } }
function cow(m, x, y) { const pat = s => (o, u, vv) => { o.c = hash(Math.floor(u * 1.2), Math.floor(vv * 1.2), s) > 0.55 ? P.schwarz : P.weiss; }; m.box(x, y, 1.6, x + 4, y + 2, 3.8, pat(1099), pat(1098)); for (const [lx, ly] of [[x + 0.4, y + 0.3], [x + 3.4, y + 0.3], [x + 0.4, y + 1.7], [x + 3.4, y + 1.7]]) m.tube([lx, ly, 0], [lx, ly, 1.6], 0.3, o => { o.c = P.weiss; }); m.box(x + 4, y + 0.4, 2.6, x + 5.4, y + 1.6, 4.2, o => { o.c = P.weiss; }, o => { o.c = P.schwarz; }); m.ell(x + 5.5, y + 1, 2.9, 0.5, 0.6, 0.5, o => { o.c = P.rosa; }); }
// ---------- eigene Werkzeuge für Welle 1 ----------
// Schrift: fehlende Zeichen ergänzen (J, Apostroph, &, Ziffern)
Object.assign(FONT, { J: ['  #', '  #', '  #', '# #', '###'], "'": ['#', '#', ' ', ' ', ' '], '&': [' #  ', '# # ', ' #  ', '# ##', ' ###'], '1': [' #', '##', ' #', ' #', ' #'], '2': ['###', '  #', '###', '#  ', '###'], '4': ['# #', '# #', '###', '  #', '  #'], '8': ['###', '# #', '###', '# #', '###'], '5': ['###', '#  ', '###', '  #', '###'], '-': ['  ', '  ', '##', '  ', '  '] });
const H2 = (x, y, s) => KORN(x * 2, y * 2, s);
const tw = (s, big) => textW(s, big) - 1;   // sichtbare Breite eines Schriftzugs
const ground = (m, W, H, fn) => gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, fn);
const walls = (m, x0, y0, x1, y1, z0, z1, mat) => { m.wallX(x1, y0, y1, z0, z1, mat); m.wallY(y1, x0, x1, z0, z1, mat); };
const reg = (id, fw, fh, tops, fn) => tops.forEach((t, i) => def(i ? id + (i + 1) : id, fw, fh, t, (m, v) => fn(m, v, i + 1)));
const NEONC = { pink: P.nPink, cyan: P.nCyan, yellow: P.nGelb, red: P.nRot, blue: P.nBlau, white: P.weiss, warm: P.warm, gold: P.gold };
// Schildtafel mit 1–3 Zeilen, pixelgenau (y ganzzahlig, Tafel zeigt nach vorne). op: bg, fg (Farbe oder Liste je Zeile), glow, rim, rimGlow, big
function board(m, y, xc, z, lines, op) {
  op = op || {}; const big = op.big, ch = big ? 7 : 5, ws = lines.map(l => tw(l, big)), wi = Math.max(...ws), W = wi + 3, Hh = lines.length * (ch + 1) + 2, x0 = Math.round(xc - W / 2), bg = op.bg || P.anthr, rim = op.rim; z = Math.round(z);
  Q(m, 'y', y, x0, x0 + W, z, z + Hh, (o, u, v) => { o.bias = 0.35; const e = rim && (u < 0.9 || u > W - 0.9 || v < 0.9 || v > Hh - 0.9); o.c = e ? rim : bg; if (e && op.rimGlow) o.e = E(rim, op.rimGlow); else if (op.glow) o.e = E(bg, op.glow * 0.3); });
  lines.forEach((l, i) => { const fg = Array.isArray(op.fg[0]) ? op.fg[i % op.fg.length] : op.fg; pixText(m, y, x0 + 2 + Math.floor((wi - ws[i]) / 2), z + 2 + (lines.length - 1 - i) * (ch + 1), textRows(l, big), fg, op.glow || 0); });
  return { x0, x1: x0 + W, z0: z, z1: z + Hh, xc: x0 + W / 2 };
}
// Tafel auf zwei Pfosten (frei stehend oder auf dem Dach): zf = Fußhöhe der Pfosten
function sign(m, y, xc, zf, z, lines, op) { const b = board(m, y, xc, z, lines, op), pc = (op && op.post) || P.anthr; for (const px of [b.x0 + 2, b.x1 - 2]) m.tube([px, y - 0.6, zf], [px, y - 0.6, z + 1], 0.35, o => { o.c = pc; o.sp = 0.3; }); if (op && op.lamp) m.light(b.xc, y + 2.5, (b.z0 + b.z1) / 2, 40, op.lamp, op.lampK || 0.5, 'neon'); return b; }
// Schaufenster: op = { fr, glow, lit, mull, inner(o,u,v,w,h), light }
function vit(m, f, pl, a0, a1, z0, z1, op) { op = op || {}; const w = a1 - a0, h = z1 - z0, fr = op.fr || P.weiss, mu = op.mull || 0, glow = op.glow || P.warm, lit = op.lit === undefined ? 0.8 : op.lit;
  if (m.K > 1) { const sd = Math.floor(a0 * 7 + z0 * 3), mq = Math.max(2, Math.round(mu * 2));   // HD: Rahmen und Pfosten 1 Punkt, Spiegelung, Schatten der Laibung
    HD.face(m, f, pl + 0.25, a0, z0, w, h, 0.25, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iv === 0 || iv === nv || (mu && iu > 2 && iu < nu - 1 && (iu % mq) === 0)) { o.c = mulc(fr, iv === nv ? 1.06 : iv === 0 ? 0.8 : iu === nu ? 0.86 : 1); o.sp = 0.15; return; }
      let c = iv > nv * 0.6 ? GLAS_O : GLAS_U; const d = (iu + iv + sd) % 13; if (d < 2 && iv > 2) c = mixc(c, HIGL, d ? 0.2 : 0.36); if (iv === nv - 1 || iu === 1) c = mulc(c, 0.6);
      o.c = c; o.sp = 0.9; o.sh = 60; o.e = E(glow, lit * (0.9 + hash(iu >> 1, iv >> 1, 7) * 0.3)); if (op.inner) op.inner(o, iu * 0.5, iv * 0.5, w, h); });
    if (op.light) { const c = (a0 + a1) / 2; if (f === 'y') m.light(c, pl + 4, (z0 + z1) / 2, op.lr || 40, glow, op.light, 'win'); else m.light(pl + 4, c, (z0 + z1) / 2, op.lr || 40, glow, op.light, 'win'); } return; }
  Q(m, f, pl + 0.25, a0, a1, z0, z1, (o, u, v) => { o.bias = 0.25; if (u < 0.6 || u > w - 0.6 || v < 0.6 || v > h - 0.6 || (mu && (u % mu) < 0.4 && u > 1)) { o.c = fr; o.sp = 0.15; return; }
    o.c = v > h * 0.6 ? GLAS_O : GLAS_U; o.sp = 0.9; o.sh = 60; o.e = E(glow, lit * (0.9 + hash(Math.floor(u), Math.floor(v), 7) * 0.3)); if (op.inner) HD.ruhe && m.K === 1 ? op.inner(o, Math.floor(u / 2) * 2 + 0.75, Math.floor(v / 2) * 2 + 0.75, w, h) : op.inner(o, u, v, w, h); });
  if (op.light) { const c = (a0 + a1) / 2; if (f === 'y') m.light(c, pl + 4, (z0 + z1) / 2, op.lr || 40, glow, op.light, 'win'); else m.light(pl + 4, c, (z0 + z1) / 2, op.lr || 40, glow, op.light, 'win'); } }
// Auslagen hinter dem Glas (80er): Röhren-Fernseher, Schallplatten, grüne Monitore, Blumen, Hefte, Trockenhauben
const inTV = (o, u, v) => { const k = u % 5.6, s = Math.floor(u / 5.6); if (v > 4.6 || k < 0.9 || k > 5.1) return; if (k > 1.5 && k < 4.1 && v > 1.4 && v < 4) { const c = [P.nCyan, P.kalt, P.nPink, P.nGruen][s % 4]; o.c = mixc(c, [1, 1, 1], 0.3 + 0.35 * KORN(u * 2, v * 2, 31)); o.e = E(c, 1.3); } else { o.c = v < 1 ? P.braunD : P.braun; o.e = null; o.sp = 0.2; } };
const inRec = cols => (o, u, v) => { const k = (u % 3.6) - 1.8, s = Math.floor(u / 3.6), r = Math.floor(v / 3.6), d = Math.hypot(k, (v % 3.6) - 1.8); if (d < 1.55) { const lab = d < 0.6; o.c = lab ? pick(s * 3 + r, cols) : Math.abs(d - 1.05) < 0.2 ? P.anthr : P.schwarz; o.e = lab ? E(o.c, 0.5) : null; o.sp = 0.5; } };
const inMon = (o, u, v) => { const k = u % 5.6; if (v > 5 || k < 0.9 || k > 5.1) return; if (v < 1.4) { o.c = P.cremeD; o.e = null; o.sp = 0.2; if (v > 0.6 && Math.floor(k * 2) % 2) o.c = P.betonD; return; } if (k > 1.5 && k < 4.5 && v > 2 && v < 4.6) { const t = KORN(u * 2, v * 2, 33) > 0.5 && Math.floor(v * 2) % 2; o.c = t ? lin('#9dff9d') : lin('#0c3a16'); o.e = E(P.nGruen, t ? 1.6 : 0.35); } else { o.c = P.creme; o.e = null; o.sp = 0.2; } };
const inFlow = (o, u, v) => { if (v > 4) return; const n = hash(Math.floor(u * 1.4), Math.floor(v * 1.4), 41); o.c = v < 1 ? lin('#b5623c') : n > 0.42 ? pick(Math.floor(n * 40), [P.rot, P.gelb, P.rosa, P.weiss, P.flieder, P.koralle]) : P.laub; o.e = E(o.c, 0.3); o.sp = 0.1; };
const inMag = cols => (o, u, v) => { const r = v % 3.2, k = u % 2.2; if (v > 6.4) return; if (r < 0.5) { o.c = P.braunD; o.e = null; return; } if (k < 0.4) return; o.c = pick(Math.floor(u / 2.2) * 5 + Math.floor(v / 3.2) * 3, cols); if (r > 2 && k > 0.9 && k < 1.8) o.c = mixc(o.c, [1, 1, 1], 0.6); o.e = E(o.c, 0.45); o.sp = 0.2; };
const inHood = (o, u, v) => { const k = (u % 5) - 2.5; if (v > 6) return; if (Math.hypot(k, v - 4.4) < 1.5 && v > 3.9) { o.c = P.chrom; o.e = E(P.kalt, 0.3); o.sp = 0.7; } else if (Math.hypot(k, v - 3.3) < 0.8) { o.c = lin('#e8b48e'); o.e = E(o.c, 0.4); } else if (v < 2.6 && Math.abs(k) < 1.3) { o.c = pick(Math.floor(u / 5), [P.flieder, P.tuerkis, P.rosaD]); o.e = E(o.c, 0.4); } };
// Kürbis, Heuballen, Blumenbeet, Zapfsäulen-artige Kleinteile
function pumpkin(m, x, y, r) { m.ell(x, y, r * 0.8, r, r, r * 0.8, (o, t) => { o.c = Math.abs(Math.sin(t * 4)) < 0.25 ? C.pumpkin2 : C.pumpkin; o.sp = 0.2; }); m.tube([x, y, r * 1.5], [x + 0.3, y, r * 1.5 + 0.8], 0.3, o => { o.c = C.stem; }); }
function hay(m, x, y, ax) { const w = ax === 'y' ? 2.4 : 3.6, d = ax === 'y' ? 3.6 : 2.4; m.box(x, y, 0, x + w, y + d, 2.2, (o, u, v) => { o.c = mulc(P.stroh, 0.8 + KORN(u * 2, v * 3, 61) * 0.3); if (Math.abs(u - 1) < 0.3 || Math.abs(u - (ax === 'y' ? d : w) + 1) < 0.3) o.c = P.braunD; }, (o, u, v) => { o.c = mulc(P.stroh, 0.9 + KORN(u * 2, v * 3, 62) * 0.25); }); }
function flowers(m, x0, y0, x1, y1, cols, s) { m.box(x0, y0, 0, x1, y1, 0.8, mFlat(P.steinD), (o, u, v, X, Y) => { o.c = mulc(P.erde, 0.9 + H2(X, Y, s) * 0.2); }); for (let y = y0 + 0.9; y <= y1 - 0.8; y += 1.5) for (let x = x0 + 0.9; x <= x1 - 0.8; x += 1.5) { const n = hash(Math.round(x * 3), Math.round(y * 3), s), c = pick(Math.floor(n * 97), cols); m.ell(x + (n - 0.5) * 0.5, y, 1.5 + n * 0.5, 0.8, 0.8, 0.8, (o, t, p) => { o.c = p < 1.15 ? c : P.laub; o.sp = 0.1; }); } }
// Apfelbaum (Krone mit roten Früchten / Blüten)
function fruitTree(m, x, y, s, seed, fruit, k) {
  m.tube([x, y, 0], [x, y, 8 * s], 1.1 * s, (o, t, q) => { o.c = mulc(C.bark, 0.85 + hash(Math.floor(t * 3), Math.floor(q * 9), 131) * 0.4); });
  for (const [dx, dy, dz, r] of [[0, 0, 13, 5.4], [-2.8, 1.6, 10.4, 4], [3, 0.6, 10.8, 4.1]]) m.ell(x + dx * s, y + dy * s, dz * s, r * s, r * s, r * s * 0.88, (o, t, p, X, Y, Z) => { const n = KORN(X * 2, Y * 2 + Z * 2, seed); if (WART.K2.hd.fein() || WART.K2.hd.ruhe) WART.K2.hd.laub(o, X, Y, Z, seed, P.laub, P.laub2, P.laubH, 0.5, 0.86); else o.c = mulc(n > 0.86 ? P.laubH : n > 0.5 ? P.laub2 : P.laub, 0.72 + n * 0.5); o.sp = 0.06; o.dn = [(n - 0.5) * 0.9, (KORN(Z * 2, X * 2, seed + 1) - 0.5) * 0.9, 0]; if (fruit && (WART.K2.hd.fein() || WART.K2.hd.ruhe)) WART.K2.hd.frucht(o, seed + 2, (1 - (k || 0.93)) * 5, fruit); else if (fruit && hash(Math.floor(X * 1.3), Math.floor(Y * 1.3 + Z * 1.3), seed + 2) > (k || 0.93)) { o.c = fruit; o.sp = 0.4; o.sh = 30; o.dn = null; } }, null, 5 * s);
}
// Telefonzelle (5,2 breit), lv 2+: Leuchtdach mit Überstand
function booth(m, x, y, c, lv, glow) { glow = glow || P.kalt;
  m.box(x - 0.6, y - 0.6, 0, x + 5.8, y + 5.8, 1, mFlat(P.betonD), mFlat(P.beton));
  m.box(x, y, 1, x + 5.2, y + 5.2, 16, (o, u, vv) => { const e = u < 0.8 || u > 4.4 || vv < 2.4 || vv > 12.6 || Math.abs(vv - 7.4) < 0.4; o.c = e ? c : P.glas; if (!e) { o.sp = 0.9; o.sh = 60; o.e = E(glow, 0.75); if (vv > 8 && vv < 11 && u > 1.9 && u < 3.5) { o.c = P.schwarz; o.e = null; } if (vv > 5 && vv < 7 && u > 2.3 && u < 3.1) { o.c = P.chrom; o.e = null; } } else o.sp = 0.4; }, mFlat(mulc(c, 0.9)));
  const ov = lv >= 2 ? 0.8 : 0.3; m.box(x - ov, y - ov, 16, x + 5.2 + ov, y + 5.2 + ov, lv >= 2 ? 18.4 : 17.4, (o, u, vv) => { o.c = P.weiss; o.e = E(glow, lv >= 2 ? 1.2 : 0.6); if (vv > 1.8) { o.c = c; o.e = null; } }, mFlat(mulc(c, 0.95)));
  m.light(x + 2.6, y + 7, 10, 30, glow, 0.6, 'lamp'); }
// kleines Mofa mit Lieferbox, BMX-Rad, Rollbrett, Ghettoblaster, Zeitungskasten, Hydrant, Fahne
function moped(m, x, y, col, boxC) { const PK = window.WART && WART.PARK; if (PK && PK.moped) return PK.moped(m, x, y, col, boxC);   /* 74-REST */ wheel(m, 'y', x, y, 1.2, 1.2, 0.5, P.chrom); wheel(m, 'y', x + 4.2, y, 1.2, 1.2, 0.5, P.chrom); m.box(x + 0.6, y - 0.5, 1.6, x + 3.6, y + 0.3, 3, o => { o.c = col; o.sp = 0.5; o.sh = 30; }); m.tube([x + 4, y - 0.1, 2], [x + 3.6, y - 0.1, 4.6], 0.25, o => { o.c = P.chrom; o.sp = 0.7; }); m.box(x + 1.4, y - 0.5, 3, x + 2.8, y + 0.3, 3.5, mFlat(P.schwarz)); if (boxC) m.box(x - 0.4, y - 0.8, 3, x + 1.4, y + 0.6, 4.8, o => { o.c = boxC; o.sp = 0.3; }, mFlat(mulc(boxC, 1.15))); }
function bmxBike(m, x, y, col) { bike(m, x, y, col); m.tube([x + 2.6, y, 3], [x + 3.8, y, 3.2], 0.25, o => { o.c = P.chrom; o.sp = 0.7; }); m.box(x + 0.6, y - 0.3, 2.9, x + 1.6, y + 0.3, 3.3, mFlat(P.schwarz)); }
function skateb(m, x, y, col, ax) { const a = ax === 'y'; m.box(x, y, 0.5, x + (a ? 0.9 : 3), y + (a ? 3 : 0.9), 0.9, mFlat(P.schwarz), (o, u, v) => { o.c = (Math.floor((a ? v : u) * 1.4) % 2) ? col : mixc(col, [1, 1, 1], 0.5); o.sp = 0.3; }); }
function boombox(m, x, y) { m.box(x, y, 0, x + 3.4, y + 1.2, 2.2, (o, u, v) => { o.c = P.blech; o.sp = 0.5; for (const cx of [0.9, 2.5]) { const d = Math.hypot(u - cx, v - 1); if (d < 0.75) o.c = d < 0.3 ? P.chrom : P.schwarz; } if (v > 1.8 && u > 1.3 && u < 2.1) { o.c = P.nRot; o.e = E(P.nRot, 0.8); } }, mFlat(P.blechD)); m.tube([x + 0.4, y + 0.6, 2.2], [x + 0.4, y + 0.6, 3], 0.15, mFlat(P.schwarz)); m.tube([x + 3, y + 0.6, 2.2], [x + 3, y + 0.6, 3], 0.15, mFlat(P.schwarz)); m.tube([x + 0.4, y + 0.6, 3], [x + 3, y + 0.6, 3], 0.15, mFlat(P.schwarz)); }
function newsbox(m, x, y, col) { m.tube([x + 0.9, y + 0.7, 0], [x + 0.9, y + 0.7, 2], 0.35, mFlat(P.anthr)); m.box(x, y, 2, x + 1.8, y + 1.4, 5, (o, u, v) => { o.c = col; o.sp = 0.4; if (v > 1 && v < 2.4 && u > 0.3 && u < 1.5) { o.c = P.weiss; o.e = E(P.weiss, 0.15); } }, mFlat(mulc(col, 1.15))); }
function hydrant(m, x, y) { m.cyl(x, y, 0.7, 0, 2.2, o => { o.c = P.rot; o.sp = 0.4; }); m.ell(x, y, 2.4, 0.8, 0.8, 0.7, o => { o.c = P.rot; o.sp = 0.5; }); m.box(x - 1.1, y - 0.3, 1.2, x + 1.1, y + 0.3, 1.8, mFlat(P.gelb)); }
function flag(m, x, y, h, c1, c2) { m.tube([x, y, 0], [x, y, h], 0.3, o => { o.c = P.chrom; o.sp = 0.6; }); m.ell(x, y, h + 0.4, 0.5, 0.5, 0.5, o => { o.c = P.gold; o.sp = 0.8; }); Q(m, 'y', y, x + 0.4, x + 5.4, h - 3.6, h - 0.4, (o, u, v) => { o.c = (c2 && v < 1.6) ? c2 : c1; o.dn = [0, 0, Math.sin(u * 1.6) * 0.4]; o.bias = 0.2; }); }
// Friseur-Stange (rot/weiß/blau gedreht)
function barberPole(m, x, y, z0, z1) { m.cyl(x, y, 0.8, z0, z1, (o, u, v) => { const k = ((u * 1.3 + v * 1.1) % 3 + 3) % 3; o.c = k < 1 ? P.rot : k < 2 ? P.weiss : P.blau; o.e = E(o.c, 0.5); o.sp = 0.5; }); for (const z of [z0 - 0.8, z1]) m.cyl(x, y, 1, z, z + 0.8, o => { o.c = P.chrom; o.sp = 0.8; o.sh = 40; }, o => { o.c = P.chrom; }); }
// Marktstand: 4 Pfosten, gestreiftes Dach, Tisch mit Ware
function stall(m, x0, y0, x1, y1, c1, c2, fill) { const z = 9.5; for (const [px, py] of [[x0 + 0.5, y0 + 0.5], [x1 - 0.5, y0 + 0.5], [x0 + 0.5, y1 - 0.5], [x1 - 0.5, y1 - 0.5]]) m.tube([px, py, 0], [px, py, z], 0.35, o => { o.c = P.holzM; });
  m.box(x0 + 1, y0 + 1.4, 0, x1 - 1, y1 - 1.6, 3, (o, u, v) => { o.c = mulc(P.holzH, (v % 1.5) < 0.5 ? 0.7 : 1); }, (o, u, v, X, Y) => { const n = hash(Math.floor(X / 1.3), Math.floor(Y / 1.3), 71); o.c = pick(Math.floor(n * 50), fill); o.sp = 0.15; });
  awning(m, 'y', y0, x0 - 0.8, x1 + 0.8, z + 2.2, y1 - y0 + 1.6, 2, c1, c2, 2); }
// 80er-Laden mit Flachdach: Putzwand mit Farbband, Schaufenster, Tür, Seitenfenster, Obergeschoss-Fenster (ab wh 17), Markise, Neonband, Dachschild
function shop(m, o) {
  const { x0, x1, y0, y1, wh, wc, ac } = o, s = o.s || 1, fr = o.fr || P.weiss, glow = o.glow || P.warm;
  const wall = o.wall || ((q, u, vv, X, Y, Z) => { mPutz(wc, s, mulc(wc, 0.7))(q, u, vv, X, Y, Z); if (Z > wh - 2.4) { q.c = Z > wh - 1.7 && Z < wh - 1 ? P.weiss : ac; q.sp = 0.3; } if (o.chrome && Z < 10.6 && Z > 9.6) { q.c = P.chrom; q.sp = 0.8; q.sh = 40; } });
  walls(m, x0, y0, x1, y1, 0, wh, wall);
  if (o.roof) o.roof(wall); else flat(m, x0, y0, x1, y1, wh, 1.2, rKies(P.kies, s + 1), mFlat(ac));
  const dx = o.dx === undefined ? x1 - 6 : o.dx, dw = o.dw || 4.2, va = o.vit || [x0 + 1.6, dx - 1.4];
  if (va[1] - va[0] > 3) vit(m, 'y', y1, va[0], va[1], 2.2, o.vz || 8.8, { fr: o.chrome ? P.chrom : fr, mull: o.mull || 5, inner: o.inner, light: 0.9, glow });
  door(m, 'y', y1, dx, dw, 8, Object.assign({ col: ac, fr, glass: 2, glow }, o.door || {}));
  if (o.side !== 0) win(m, 'x', x1, y0 + 3, 3.4, Math.min(5, y1 - y0 - 6), 4.6, { fr, lit: 0.8, bars: 1, glow });
  for (let f = 1; f * 9 + 8 <= wh; f++) { for (let wx = x0 + 2.4; wx + 4 <= x1 - 1.6; wx += 6.6) win(m, 'y', y1, wx, f * 9 + 4, 4, 4.6, { fr, lit: hash(Math.round(wx), f, s) < 0.7 ? 1 : 0.25, sh: o.shut ? ac : null, box: o.box, glow }); win(m, 'x', x1, y0 + 3.6, f * 9 + 4, 4, 4.6, { fr, lit: 0.9, glow }); }
  if (o.awn) awning(m, 'y', y1, o.awn[2] === undefined ? x0 + 1 : o.awn[2], o.awn[3] === undefined ? dx - 1 : o.awn[3], 10.6, 3.4, 1.4, o.awn[0], o.awn[1], 2);
  if (o.tube) { neon(m, [[x0, y1 + 0.3, wh - 3], [x1, y1 + 0.3, wh - 3]], o.tube, 0.3); neon(m, [[x1 + 0.3, y0, wh - 3], [x1 + 0.3, y1, wh - 3]], o.tube, 0.3); }
  if (o.sign) { const b = sign(m, y1 - 1, o.sx === undefined ? (x0 + x1) / 2 : o.sx, wh + 1.2, wh + 2.4, o.sign, o.sop); m.sign = { X: b.xc, Y: y1, Z: b.z1 - 3, c: o.sc || 'pink' }; o.b = b; }
  m.light((x0 + x1) / 2, y1 + 3, 7, 44, glow, 0.8, 'lamp');
}
// Lieferwagen (9,4 lang entlang X, Front nach +X) mit Farbstreifen
function van(m, x, y, col, st) { m.box(x, y, 1, x + 9.4, y + 3.8, 5.6, (o, u, vv, X, Y, Z, f) => { o.c = col; o.sp = 0.45; o.sh = 30; if (st && vv > 1.4 && vv < 2.2) o.c = st; if (f === 'x' && vv > 2.6 && vv < 4.2 && u > 0.4 && u < 3.4) { o.c = P.glasT; o.sp = 0.9; } if (f === 'y' && u > 7 && u < 8.8 && vv > 2.6 && vv < 4.2) { o.c = P.glasT; o.sp = 0.9; } }, o => { o.c = mulc(col, 1.06); o.sp = 0.4; }); wheel(m, 'y', x + 2, y + 3.8, 1, 1, 0.6, P.chrom); wheel(m, 'y', x + 7.4, y + 3.8, 1, 1, 0.6, P.chrom); }
// Leuchtkreuz (Apotheke / Tierarzt) auf einer nach vorne zeigenden Fläche
function cross(m, y, xc, zc, r, col, k) { Q(m, 'y', y, xc - r, xc + r, zc - r, zc + r, (o, u, v) => { const a = Math.abs(u - r), b = Math.abs(v - r), t = r * 0.36; if (!(a < t || b < t)) { o.skip = true; return; } o.bias = 0.5; const e = (a < t && b > r - 0.6) || (b < t && a > r - 0.6) || (Math.abs(a - t) < 0.3 && b > t) || (Math.abs(b - t) < 0.3 && a > t); o.c = e ? P.weiss : mixc(col, [1, 1, 1], 0.25); o.e = E(col, k); }); }
// Tisch mit zwei Stühlen (Straßencafé), Briefkasten (blau, runde Haube), Palme im Kübel, Flutlichtmast, Wimpelkette
function cafeTable(m, x, y, c) { m.cyl(x, y, 1.5, 2.6, 3, o => { o.c = c; }, (o, X, Y) => { o.c = (Math.floor(X * 1.2 + 9) + Math.floor(Y * 1.2 + 9)) % 2 ? c : P.weiss; }); m.tube([x, y, 0], [x, y, 2.6], 0.25, o => { o.c = P.blech; }); for (const a of [0.5, 3.6]) m.box(x + Math.cos(a) * 2.5 - 0.6, y + Math.sin(a) * 2.5 - 0.6, 0, x + Math.cos(a) * 2.5 + 0.6, y + Math.sin(a) * 2.5 + 0.6, 1.8, o => { o.c = P.weiss; }); }
function postbox(m, x, y, col) { for (const [dx, dy] of [[0.3, 0.3], [2.3, 0.3], [0.3, 1.9], [2.3, 1.9]]) m.tube([x + dx, y + dy, 0], [x + dx, y + dy, 1.2], 0.2, mFlat(P.anthr)); m.box(x, y, 1.2, x + 2.6, y + 2.2, 4.4, (o, u, vv) => { o.c = col; o.sp = 0.4; if (vv > 2.2 && vv < 2.8 && u > 0.4) o.c = P.weiss; }, mFlat(col)); m.ell(x + 1.3, y + 1.1, 4.4, 1.3, 1.1, 1.2, o => { o.c = mulc(col, 1.1); o.sp = 0.5; }, null, 4.4); }
function palm(m, x, y, h) { m.cyl(x, y, 1.4, 0, 2, o => { o.c = P.weiss; }, o => { o.c = P.erde; }); m.tube([x, y, 2], [x + 0.5, y, h], 0.45, (o, t, k) => { o.c = mulc(P.braun, (Math.floor(k * 9) % 2) ? 0.8 : 1); }); for (let a = 0; a < 7; a++) { const c = Math.cos(a * 0.9), s = Math.sin(a * 0.9); m.poly([[x + 0.5, y, h], [x + 0.5 + c * 2, y + s * 2, h + 0.9], [x + 0.5 + c * 3.6, y + s * 3.6, h - 0.6 - (a % 2) * 0.6]], 0.4, o => { o.c = a % 2 ? P.laub2 : P.laub; }); } }
function floodlight(m, x, y, h, k) { m.tube([x, y, 0], [x, y, h], 0.45, o => { o.c = P.blechD; o.sp = 0.4; }); m.box(x - 2.2, y - 0.4, h, x + 2.2, y + 0.6, h + 3, (o, u, vv, X, Y, Z, f) => { o.c = P.anthr; if (f === 'y' && (u % 1.5) > 0.4 && (vv % 1.5) > 0.4) { o.c = P.weiss; o.e = E(P.kalt, k ? 2.6 : 0.3); } }, mFlat(P.anthr)); if (k) m.light(x, y + 8, h, 90, P.kalt, k, 'lamp'); }
function bunting(m, x0, x1, y, z, n, cols) { for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = x0 + (x1 - x0) * t, zz = z - Math.sin(t * Math.PI) * 1.6; Q(m, 'y', y, x - 0.75, x + 0.75, zz - 1.6, zz, (o, u, v) => { if (Math.abs(u - 0.75) > v * 0.5 + 0.1) { o.skip = true; return; } o.c = cols[k % cols.length]; o.bias = 0.3; }); } }
// Nebentür (Anbau, Poolhaus …): zeichnet eine Tür, ohne den Haupteingang (m.door) zu verstellen
function sideDoor(m, f, pl, a, w, h, op) { const d = m.door; door(m, f, pl, a, w, h, op); if (d) m.door = d; }
// =====================================================================================================
// Block 1: Telefonzelle, Hofladen, Obstgarten, Spritzenhaus, Friseur, Marktplatz, Kuhstall
// =====================================================================================================
// ---------- Telefonzelle „PHONE“ (1×1): 1 Zelle → Leuchtdach + Telefonbuch → Doppelzelle → Karten-Telefon ----------
reg('phonebox', 1, 1, [46, 48, 48, 50], (m, v, lv) => {
  const c1 = pick(v, [P.gelb, P.rot, P.gelb, P.rot]), c2 = pick(v, [P.rot, P.gelb, P.tuerkis, P.orange]), SB = lin('#1f4f9a');
  gnd(m, 1, 1, 15, 15, (o, u, vv, X, Y) => { const e = (Math.floor(X) % 4 === 1) || (Math.floor(Y) % 4 === 1); o.c = mulc(P.stein, e ? 0.8 : 0.95 + hash(Math.floor(X / 4), Math.floor(Y / 4), 2001) * 0.1); });
  if (lv <= 2) booth(m, 5.4, 4.6, c1, lv); else { booth(m, 2, 4.6, c1, lv); booth(m, 8.8, 4.6, lv === 4 ? P.chrom : c2, lv, lv === 4 ? P.nCyan : P.kalt); }
  if (lv === 2) { m.box(10.6, 6, 6.4, 12.2, 9, 6.9, mFlat(P.blech), mFlat(P.blech)); m.box(10.8, 6.5, 6.9, 12, 8.4, 7.7, mFlat(P.gelb), mFlat(P.senf)); }   // Ablage mit Telefonbuch
  if (lv === 4) { for (const z of [3, 15]) neon(m, [[8.8, 10, z], [14, 10, z]], P.nCyan, 0.3); Q(m, 'y', 10, 10, 12.8, 9, 11, (o, u, vv) => { o.c = P.gold; o.sp = 0.8; o.bias = 0.5; if (vv > 0.6 && vv < 1.4) o.c = P.blau; }); }   // Karten-Telefon: Chrom, Neonband, Karten-Schild
  // Schild auf Mast hinter der Zelle
  m.tube([8, 3.4, 0], [8, 3.4, 24], 0.45, o => { o.c = P.anthr; o.sp = 0.4; });
  board(m, 4, 8, lv >= 3 ? 21 : 20, ['PHONE'], { bg: SB, fg: P.weiss, glow: lv >= 2 ? 1.1 : 0, rim: lv >= 3 ? P.weiss : null });
  if (lv >= 2) tub(m, 13.2, 13, 3); if (lv >= 3) bin(m, 2.4, 13.4, P.zGruen); if (lv === 4) newsbox(m, 6.4, 12.6, P.rot);
  if (lv >= 2) m.light(8, 6, 22, 30, P.kalt, 0.45, 'neon');
  m.sign = { X: 8, Y: 4, Z: 23, c: 'blue' }; m.door = [8 / 16, 12 / 16];
});

// ---------- Hofladen „FARM STAND“ (2×2): Tisch unter Markise → Bretterwand + mehr Ware → Holzhütte → rote Scheune ----------
reg('farmstand', 2, 2, [44, 46, 56, 64], (m, v, lv) => {
  const W = 32, H = 32, c1 = pick(v, [P.gruen, P.rot, P.blau, P.senf]), VEG = [P.rot, P.gruen, P.gelb, P.orange, P.laubH];
  ground(m, W, H, (o, u, vv, X, Y) => { if (Y > 15.5 + fbm(X * 0.3, 3, 2011, 2) * 2.4) GRAVEL(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  // Gemüsebeet hinten links
  for (let r = 0; r < 3; r++) { gnd(m, 1.5, 2 + r * 3.2, lv >= 3 ? 5.4 : 12, 3.8 + r * 3.2, gErde(2012 + r)); for (let x = 2.2; x < (lv >= 3 ? 5 : 11.6); x += 1.6) m.ell(x, 2.9 + r * 3.2, 1, 0.7, 0.7, 0.9, o => { o.c = r === 1 ? P.laubH : P.laub; o.sp = 0.1; }); }
  let sy = 9, sz = 13;
  if (lv <= 2) {
    if (lv === 2) { walls(m, 7, 7, 25, 9, 0, 12.5, (o, u, vv) => planks(o, u, vv, 2013, false)); m.top(7, 7, 25, 9, 12.5, mFlat(P.braunD)); for (const z of [5.5, 8.5]) m.box(8, 9, z, 24, 10.2, z + 0.5, mFlat(P.braun), (o, u, vv, X) => { o.c = pick(Math.floor(X / 1.4), [P.gelb, P.rot, lin('#e8a020'), P.creme, P.gruen]); o.sp = 0.3; }); }
    for (const [px, py] of [[8, 9.6], [24, 9.6], [8, 16.4], [24, 16.4]]) m.tube([px, py, 0], [px, py, py > 12 ? 10.6 : 12.4], 0.4, o => { o.c = P.holzM; });
    m.box(9, 11, 0, 23, 15, 3.4, (o, u, vv) => { planks(o, u, vv, 2014, true); }, (o, u, vv, X, Y) => { const n = hash(Math.floor(X / 1.4), Math.floor(Y / 1.4), 2015); o.c = pick(Math.floor(n * 60), VEG); o.sp = 0.15; });
    awning(m, 'y', 9, 6.6, 25.4, 12.8, 8, 2.2, c1, P.weiss, 2);
  } else {
    const x0 = lv === 4 ? 5 : 7, x1 = lv === 4 ? 27 : 25, y0 = 4, y1 = 14, wh = lv === 4 ? 12 : 10, L = x1 - x0, rise = lv === 4 ? 6 : 5;
    const wall = lv === 4 ? (o, u, vv, X, Y, Z, f) => { mVSiding(P.scheune, 2016)(o, u, vv); const l = f === 'y' ? L : y1 - y0; if (u < 0.9 || u > l - 0.9 || vv < 0.6) o.c = P.weiss; } : (o, u, vv) => planks(o, u, vv, 2017, false);
    walls(m, x0, y0, x1, y1, 0, wh, wall); m.roofX(x0, y0, x1, y1, wh, rise, 1.5, rTiles(TILES[lv === 4 ? 2 : 1], 2018), wall);
    vit(m, 'y', y1, x0 + 2, x1 - 7.5, 3.4, 8.6, { fr: lv === 4 ? P.weiss : P.braunD, mull: 4.6, inner: items([P.rot, P.gelb, P.gruen, P.orange, lin('#e8a020')], 1.1), light: 0.8 });
    door(m, 'y', y1, x1 - 6, 4, 7.6, { col: lv === 4 ? P.weiss : P.braun, fr: lv === 4 ? P.weiss : P.braunD, glass: 1 });
    win(m, 'x', x1, y0 + 3, 4, 4, 4.4, { fr: lv === 4 ? P.weiss : P.braunD, lit: 0.8 });
    awning(m, 'y', y1, x0 + 1, x1 - 7, 10, 4.4, 1.6, c1, P.weiss, 2);
    m.box(x0 + 2, y1 + 1, 0, x1 - 8, y1 + 3.6, 3, (o, u, vv) => planks(o, u, vv, 2019, true), (o, u, vv, X, Y) => { const n = hash(Math.floor(X / 1.4), Math.floor(Y / 1.4), 2015); o.c = pick(Math.floor(n * 60), VEG); o.sp = 0.15; });
    sy = 9; sz = wh + rise + 1;
    if (lv === 4) { m.box(14.5, 7.6, wh + 4.4, 17.5, 10.4, wh + 9, (o, u, vv) => { o.c = P.weiss; if (vv > 1.4 && vv < 3.4 && u > 0.7 && u < 2.3) { o.c = P.glas; o.e = E(P.warm, 1); } }, mFlat(P.weiss)); m.hip(14.5, 7.6, 17.5, 10.4, wh + 9, 2, 0.6, rTiles(TILES[2], 2020)); sz = wh + rise + 6; }
  }
  if (lv === 4) { m.tube([10, 8.4, 16], [10, 8.4, sz + 1], 0.3, mFlat(P.anthr)); m.tube([22, 8.4, 16], [22, 8.4, sz + 1], 0.3, mFlat(P.anthr)); }
  board(m, sy, 16, sz, ['FARM', 'STAND'], { bg: lv >= 3 ? lin('#2f5a34') : P.creme, fg: lv >= 3 ? P.nGelb : lin('#2f5a34'), glow: lv >= 3 ? 1.2 : 0, rim: lv >= 3 ? P.creme : lv === 2 ? lin('#2f5a34') : P.braun });
  // Ware vor dem Stand
  crate(m, 4, 19, 0, 3.4, 2.8, 2.2, P.holzH, [P.rot, P.gruen]); crate(m, 24.6, 19, 0, 3.4, 2.8, 2.2, P.holzH, [P.orange, P.gelb]);
  pumpkin(m, 9.5, 21, 1.4); pumpkin(m, 12.4, 20.2, 1);
  if (lv >= 2) { crate(m, 4, 22.6, 0, 3.4, 2.8, 2.2, P.holzH, [P.gelb, P.laubH]); churn(m, 21, 20); churn(m, 22.8, 21); for (const fx of [26, 28]) m.ell(fx, 24.4, 4, 1.1, 1.1, 1.1, (o, t, p) => { o.c = p < 0.9 ? P.braunD : p < 1.9 ? P.gelb : P.laub; }); for (const fx of [26, 28]) m.tube([fx, 24.4, 0], [fx, 24.4, 3.4], 0.25, o => { o.c = P.laub; }); }
  if (lv >= 3) { hay(m, 26.5, 5, 'y'); hay(m, 27, 9.4, 'y'); pumpkin(m, 14.6, 22.2, 1.6); for (const px of [3, 29]) lampGlobe(m, px, 28.6, 7, P.warm); }
  if (lv === 4) { bulbs(m, 3, 29, 28.6, 7.6, 10); car(m, 12, 25.6, pick(v, [P.tuerkis, P.rot, P.senf, P.himmel]), 'x'); pumpkin(m, 7, 24.6, 1.2); pumpkin(m, 9.4, 25.4, 0.9); }
  m.light(16, 17, 8, 44, P.warm, 0.6 + lv * 0.1, 'lamp'); m.sign = { X: 16, Y: sy, Z: sz + 6, c: 'yellow' };
});

// ---------- Obstgarten „APPLEWOOD“ (3×2): junge Bäume → Obstwiese mit Leiter → Pflückerhütte + Zaun → Hofverkauf mit Lichterkette ----------
reg('orchard', 3, 2, [50, 52, 56, 60], (m, v, lv) => {
  const W = 48, H = 32, fr = pick(v, [P.rot, P.rot, P.gelb, lin('#d8442c')]);
  ground(m, W, H, (o, u, vv, X, Y) => { const g = fbm(X * 0.2, Y * 0.2, 2031, 2); o.c = mulc(g > 0.5 ? P.rasen2 : P.rasen, 0.82 + H2(X, Y, 2032) * 0.3); if ((Math.floor((Y + 3) / 5) % 2) && g > 0.35) o.c = mulc(o.c, 1.08); if (H2(X, Y, 2033) > 0.985) o.c = pick(Math.floor(X + Y), [P.weiss, P.gelb, P.rosa]); if (Math.abs(X - 39) < 2 && Y > 22) GRAVEL(o, u, vv, X, Y); });
  const spots = [[8, 9], [20, 8], [32, 8.6], [9, 21], [21, 21.4], [33, 20.6]], n = [3, 5, 6, 6][lv - 1], s = [0.56, 0.64, 0.66, 0.68][lv - 1];
  spots.slice(0, n).forEach(([x, y], i) => fruitTree(m, x, y, s * (0.94 + hash(i, lv, 2034) * 0.14), 2035 + i * 3, lv === 1 ? (i === 1 ? P.rosa : null) : fr, lv === 4 ? 0.9 : 0.93));
  if (lv === 1) for (const [x, y] of spots.slice(3)) { m.tube([x, y, 0], [x, y, 5], 0.3, o => { o.c = C.bark; }); m.ell(x, y, 5.6, 1.7, 1.7, 1.9, o => { o.c = P.laub2; }); m.tube([x + 0.8, y, 0], [x + 0.8, y, 4.4], 0.2, o => { o.c = P.holzH; }); }   // frisch gepflanzt, mit Stützpfahl
  // Schild hinten auf hohen Pfosten (über den Baumkronen), vorne rechts ein niedriges Gatter
  const sz0 = lv >= 3 ? 14 : 12, sb = sign(m, 3, 22, 0, sz0, lv === 4 ? ['APPLEWOOD', 'ORCHARD'] : ['APPLEWOOD'], { bg: lv >= 3 ? lin('#2f5a34') : P.creme, fg: lv >= 3 ? [P.nGelb, P.creme] : lin('#8a2a22'), glow: lv >= 3 ? 1.1 : 0, rim: lv >= 3 ? P.creme : lv === 2 ? lin('#8a2a22') : P.braun, post: P.holzM });
  if (lv >= 2) { m.ell(22, 3, sb.z1 + 1.6, 1.7, 1.2, 1.7, o => { o.c = fr; o.sp = 0.5; o.sh = 30; }); m.tube([22, 3, sb.z1 + 3], [22.5, 3, sb.z1 + 4.2], 0.25, o => { o.c = C.stem; }); }
  for (const px of [35.5, 42.5]) m.box(px - 0.6, 29.6, 0, px + 0.6, 30.8, 5, (o, u, vv) => { o.c = mulc(P.holzM, 0.85 + hash(Math.floor(vv), 3, 2036) * 0.25); }, mFlat(P.braunD));
  if (lv >= 2) m.tube([35.5, 30.2, 4.6], [42.5, 30.2, 4.6], 0.3, o => { o.c = P.holzM; });
  if (lv >= 2) { m.tube([12, 10.4, 0], [10.4, 9.6, 9], 0.25, o => { o.c = P.holzH; }); m.tube([13.6, 11.2, 0], [12, 10.4, 9], 0.25, o => { o.c = P.holzH; }); for (let k = 1; k < 6; k++) m.tube([12 - k * 0.27, 10.4 - k * 0.13, k * 1.5], [13.6 - k * 0.27, 11.2 - k * 0.13, k * 1.5], 0.18, o => { o.c = P.holzH; }); crate(m, 14.6, 12.6, 0, 3.2, 2.6, 2, P.holzH, [fr, mulc(fr, 0.8)]); crate(m, 26, 25, 0, 3.2, 2.6, 2, P.holzH, [fr, P.gelb]); }
  if (lv >= 3) {   // Pflückerhütte hinten rechts + Lattenzaun
    const x0 = 37.5, x1 = 46, y0 = 3, y1 = 11, wh = 7.4; walls(m, x0, y0, x1, y1, 0, wh, (o, u, vv) => planks(o, u, vv, 2037, false)); m.roofX(x0, y0, x1, y1, wh, 3.6, 1.2, rTiles(TILES[lv === 4 ? 0 : 1], 2038), (o, u, vv) => planks(o, u, vv, 2037, false));
    door(m, 'y', y1, x0 + 1, 3.2, 6, { col: P.zGruen, fr: P.creme, step: 0 }); win(m, 'y', y1, x0 + 5, 2.6, 2.6, 2.8, { fr: P.creme, lit: 1, bars: 1, light: 0.6 });
    picket(m, 1.5, 30.4, 34.5, 30.4, 2.4, P.weiss); picket(m, 1.4, 2, 1.4, 30, 2.4, P.weiss); m.cyl(35, 14.6, 1.6, 0, 3.4, (o, u, vv) => { o.c = mulc(P.holzM, (Math.floor(u * 1.2) % 2) ? 0.82 : 1); if (Math.abs(vv - 0.8) < 0.3 || Math.abs(vv - 2.6) < 0.3) o.c = P.anthr; }, o => { o.c = fr; o.sp = 0.3; });
  }
  if (lv === 4) { for (const px of [2, 18, 34]) m.tube([px, 30.4, 0], [px, 30.4, 8.4], 0.3, o => { o.c = P.weiss; }); bulbs(m, 2, 18, 30.4, 7.6, 6); bulbs(m, 18, 34, 30.4, 7.6, 6); crate(m, 40, 13.4, 0, 3.2, 2.6, 2, P.holzH, [fr, P.gelb]); crate(m, 40.4, 13.8, 2, 2.6, 2, 1.6, P.holzH, [P.gelb, fr]); bench(m, 4, 26.5, 'x', P.zGruen); m.light(22, 6, 16, 40, P.warm, 0.5, 'neon'); }
  if (lv >= 3) m.light(42, 13, 6, 34, P.warm, 0.6, 'lamp');
  m.sign = { X: 22, Y: 3, Z: sb.z1 - 3, c: 'yellow' };
});

// ---------- Spritzenhaus „FIRE SHED“ (2×2): roter Schuppen mit Glocke → Schlauchturm → 2 Tore + Sirene + Löschwagen → hoher Turm, Leuchtschild ----------
reg('fireshed', 2, 2, [52, 70, 72, 84], (m, v, lv) => {
  const W = 32, H = 32, x0 = lv >= 3 ? 3 : 7, x1 = lv >= 3 ? 25 : 23, y0 = 3, y1 = 15, wh = 11, L = x1 - x0, rc = pick(v, [P.scheune, P.rot, P.scheune, P.klinker2]);
  ground(m, W, H, (o, u, vv, X, Y) => { if (Y > 15 && X > x0 - 1 && X < x1 + 1) gBeton(2041)(o, u, vv, X, Y); else if (Y > 22) GRAVEL(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  const wall = (o, u, vv, X, Y, Z, f) => { mVSiding(rc, 2042)(o, u, vv); const l = f === 'y' ? L : y1 - y0; if (u < 0.9 || u > l - 0.9 || vv < 0.7 || vv > wh - 0.7) o.c = P.weiss; };
  walls(m, x0, y0, x1, y1, 0, wh, wall); m.roofX(x0, y0, x1, y1, wh, 5, 1.4, rTiles(TILES[2], 2043), wall);
  const gate = (gx, w) => Q(m, 'y', y1 + 0.2, gx, gx + w, 0, 8.4, (o, u, vv) => { o.bias = 0.25; const e = u < 0.6 || u > w - 0.6 || vv > 7.8; if (e) { o.c = P.weiss; return; } if (vv > 5 && vv < 7 && (u % 2.6) > 0.7) { o.c = P.glas; o.sp = 0.9; o.e = E(P.warm, 0.9); return; } const d = Math.abs((u / w) * 5 - vv) < 0.45 || Math.abs((1 - u / w) * 5 - vv) < 0.45; o.c = d && vv < 5 ? P.weiss : mulc(P.rot, (u % 1.6) < 0.35 ? 0.72 : 1); o.sp = 0.2; });
  if (lv >= 3) { gate(x0 + 1.6, 8.6); gate(x0 + 11.8, 8.6); } else gate(x0 + 2, 9);
  if (lv <= 2) door(m, 'y', y1, x1 - 4.4, 3.2, 6.6, { col: P.weiss, fr: P.weiss, glass: 1, step: 0 });
  win(m, 'x', x1, y0 + 3.4, 4, 4, 4, { fr: P.weiss, lit: 0.8 });
  // Glocke (Stufe 1–2) / Sirene (ab 3) auf dem Dach
  if (lv <= 2) { const bx = x1 + 3.6; m.tube([bx, 19, 0], [bx, 19, 11], 0.45, o => { o.c = P.holzM; }); m.tube([bx - 2, 19, 10.4], [bx + 0.4, 19, 10.4], 0.3, o => { o.c = P.holzM; }); m.ell(bx - 1.6, 19, 8.6, 1.3, 1.3, 1.5, o => { o.c = P.gold; o.sp = 0.8; o.sh = 40; }, null, 7.6); }
  else { m.cyl(x0 + 2.6, 9, 1.2, wh + 5, wh + 7.4, o => { o.c = P.blech; o.sp = 0.5; }); m.cone(x0 + 2.6, 9, 2.2, 0.8, wh + 7.4, 1.4, o => { o.c = P.rot; o.sp = 0.4; }); m.ell(x0 + 2.6, 9, wh + 9.6, 0.9, 0.9, 0.9, o => { o.c = P.rot; o.e = E(P.nRot, lv === 4 ? 2.6 : 1.4); }); m.light(x0 + 2.6, 10, wh + 10, 30, P.nRot, lv === 4 ? 0.6 : 0.3, 'neon'); }
  // Schlauchturm hinten rechts (ab 2), ab 4 höher mit Leuchtfenster und Fahne
  if (lv >= 2) { const tx0 = lv >= 3 ? 25 : 23.5, tx1 = tx0 + 5.5, ty0 = 3, ty1 = 9, th = lv === 4 ? 40 : 30; const tw2 = (o, u, vv, X, Y, Z, f) => { mVSiding(rc, 2044, 1.6)(o, u, vv); const l = f === 'y' ? 5.5 : 6; if (u < 0.7 || u > l - 0.7 || vv < 0.7 || (Z > th - 7 && Z < th - 6.2)) o.c = P.weiss; };
    walls(m, tx0, ty0, tx1, ty1, 0, th, tw2); m.hip(tx0, ty0, tx1, ty1, th, 4, 1, rTiles(TILES[2], 2045)); win(m, 'y', ty1, tx0 + 1.4, th - 5.4, 2.8, 3.6, { fr: P.weiss, lit: lv === 4 ? 1.2 : 0.5, bars: 1, sill: 0, light: lv === 4 ? 0.6 : 0 }); win(m, 'y', ty1, tx0 + 1.4, 14, 2.8, 3.6, { fr: P.weiss, lit: 0, bars: 1, sill: 0 });
    if (lv === 4) { flag(m, tx0 + 2.8, 6, th + 12, P.rot, P.weiss); win(m, 'x', tx1, ty0 + 1.6, th - 5.4, 2.8, 3.6, { fr: P.weiss, lit: 1.2, bars: 1, sill: 0 }); } }
  // Schild auf dem First
  sign(m, 9, (x0 + x1) / 2 + (lv >= 3 ? 2 : 0), wh + 5, wh + 6.4, ['FIRE', 'SHED'], { bg: lv >= 3 ? P.rot : P.weiss, fg: lv >= 3 ? P.weiss : P.rot, glow: lv === 4 ? 1.3 : lv === 3 ? 0.5 : 0, rim: lv >= 2 ? (lv >= 3 ? P.weiss : P.rot) : null, post: P.anthr });
  // Hof: Eimer, Schlauchwagen, Hydrant, Löschwagen
  for (let k = 0; k < 3; k++) m.cyl(x0 - 2 + k * 0.1, 17 + k * 2, 0.8, 0, 1.6, o => { o.c = P.rot; o.sp = 0.3; }, o => { o.c = P.schwarz; });
  if (lv >= 2) { wheel(m, 'y', 26.6, 20.4, 1.6, 1.6, 0.5, P.rot); m.cyl(26.6, 19.6, 1.2, 1.2, 2, o => { o.c = P.creme; }); m.tube([26.6, 19.8, 1.6], [29.6, 19.8, 3.4], 0.25, o => { o.c = P.rot; }); hydrant(m, 4, 27.5); }
  if (lv >= 3) { fireTruck(m, x0 + 3.6, 16.4, lv === 4); bench(m, 23, 27.4, 'x', P.rot); }
  if (lv === 4) { lampGlobe(m, 28.6, 28.6, 9, P.warm); tub(m, 2.6, 17.4, 5); tub(m, 27.6, 16.6, 2); }
  m.light(16, 18, 8, 44, P.warm, 0.6 + lv * 0.1, 'lamp'); m.sign = { X: 15, Y: 9, Z: wh + 9, c: 'red' }; m.door = [(x0 + (lv >= 3 ? 16 : 6.5)) / 16, H / 16 + 0.1];
});

// ---------- Friseur „BIG HAIR“ (2×2): kleiner Salon → Markise + SALON → Aufstockung + Neon → Chrom-Front, Riesen-Haarspraydose ----------
reg('salon', 2, 2, [50, 52, 62, 70], (m, v, lv) => {
  const W = 32, H = 32, x0 = 5, x1 = 27, y0 = 4, y1 = 16, wh = lv >= 3 ? 20 : 11, wc = pick(v, [P.rosa, P.flieder, P.mint, P.himmel]), ac = pick(v, [P.tuerkis, P.nPink, P.koralle, P.tuerkisD]);
  ground(m, W, H, (o, u, vv, X, Y) => { if (Y > 16.5) { PAVE(o, u, vv, X, Y); if (lv === 4 && (Math.floor(X / 3) + Math.floor(Y / 3)) % 2) o.c = mulc(mixc(o.c, wc, 0.35), 1); } else LAWN(o, u, vv, X, Y); });
  const wall = (o, u, vv, X, Y, Z) => { mPutz(wc, 2051, mulc(wc, 0.7))(o, u, vv, X, Y, Z); if (Z > wh - 2.4) { o.c = Z > wh - 1.7 && Z < wh - 1 ? P.weiss : ac; o.sp = 0.3; } if (lv === 4 && Z < 10.6 && Z > 9.6) { o.c = P.chrom; o.sp = 0.8; o.sh = 40; } };
  walls(m, x0, y0, x1, y1, 0, wh, wall); flat(m, x0, y0, x1, y1, wh, 1.2, rKies(P.kies, 2052), mFlat(ac));
  vit(m, 'y', y1, x0 + 1.6, x1 - 7.4, 2.2, 8.8, { fr: lv === 4 ? P.chrom : P.weiss, mull: 5, inner: inHood, light: 0.9, glow: P.warm });
  door(m, 'y', y1, x1 - 6, 4.2, 8, { col: ac, fr: P.weiss, glass: 2, glow: P.warm });
  win(m, 'x', x1, y0 + 3, 3.4, 5, 4.6, { fr: P.weiss, lit: 0.8, bars: 1 });
  if (lv >= 3) { for (const wx of [x0 + 2.4, x0 + 9, x0 + 15.6]) win(m, 'y', y1, wx, 13, 4, 4.6, { fr: P.weiss, lit: wx === x0 + 9 ? 0.25 : 1, sh: ac, glow: P.warm }); win(m, 'x', x1, y0 + 3.6, 13, 4, 4.6, { fr: P.weiss, lit: 0.9 }); }
  if (lv >= 2) awning(m, 'y', y1, x0 + 1, x1 - 7, 10.6, 3.4, 1.4, ac, P.weiss, 2);
  barberPole(m, x1 - 0.2, y1 + 1.2, 3, 8.4);
  // Dachschild
  sign(m, y1 - 1, 16, wh + 1.2, wh + 2.4, lv >= 2 ? ['BIG HAIR', 'SALON'] : ['BIG HAIR'], { bg: lin('#2a1c34'), fg: [P.nPink, P.nCyan], glow: lv >= 3 ? 1.9 : 1, rim: lv >= 3 ? P.nPink : P.weiss, rimGlow: lv >= 3 ? 1.6 : 0, lamp: P.nPink, lampK: lv >= 3 ? 0.6 : 0.3 });
  if (lv >= 3) { neon(m, [[x0, y1 + 0.3, wh - 3], [x1, y1 + 0.3, wh - 3]], P.nPink, 0.3); neon(m, [[x1 + 0.3, y0, wh - 3], [x1 + 0.3, y1, wh - 3]], P.nPink, 0.3); }
  if (lv === 4) {   // Riesen-Haarspraydose auf dem Dach + Zickzack-Neon
    const cx = 9, cy = 8; m.cyl(cx, cy, 2.6, wh + 1.2, wh + 9.6, (o, u, vv) => { o.c = vv > 2.4 && vv < 6 ? (Math.abs(vv - 4.2 - Math.sin(u * 1.4) * 0.9) < 0.5 ? P.nGelb : P.nPink) : P.tuerkis; o.sp = 0.6; o.sh = 40; o.e = E(o.c, 0.25); }, o => { o.c = P.chrom; }); m.cyl(cx, cy, 1.3, wh + 9.6, wh + 11.4, o => { o.c = P.weiss; o.sp = 0.5; }, o => { o.c = P.weiss; }); m.box(cx + 0.6, cy - 0.4, wh + 11.4, cx + 1.6, cy + 0.4, wh + 12.2, mFlat(P.rot));
    const zz = []; for (let k = 0; k <= 8; k++) zz.push([x0 + 1.5 + k * 1.9, y1 + 0.4, 12 + (k % 2) * 1.6]); neon(m, zz, P.nCyan, 0.3);
  }
  // Vorplatz
  tub(m, x0 + 0.5, 19, 1); if (lv >= 2) { tub(m, x1 - 8.6, 19, 4); bench(m, 6.5, 24.5, 'x', ac); }
  if (lv >= 3) { lampGlobe(m, 3, 28.6, 9, P.warm); bike(m, 22, 24, P.nPink); }
  if (lv === 4) { for (const px of [9, 25]) { m.cyl(px, 28, 1.4, 0, 2.2, o => { o.c = P.weiss; }, o => { o.c = P.erde; }); m.tube([px, 28, 2], [px + 0.4, 28, 7], 0.4, o => { o.c = P.braun; }); for (let a = 0; a < 6; a++) m.tube([px + 0.4, 28, 7], [px + 0.4 + Math.cos(a) * 2.6, 28 + Math.sin(a) * 2.6, 6.4 + (a % 2)], 0.35, o => { o.c = P.laub2; }); } }
  m.light(16, 19, 7, 44, P.warm, 0.8, 'lamp'); m.sign = { X: 16, Y: y1, Z: wh + 6, c: 'pink' };
});

// ---------- Marktplatz „TOWN SQUARE“ (3×3): Pflaster + Fahnenmast → Brunnen → Marktstände + Uhr → Musikpavillon + Lichterketten ----------
reg('square', 3, 3, [44, 46, 50, 56], (m, v, lv) => {
  const W = 48, H = 48, cx = 24, cy = 25, K1 = lin('#b89a78'), K2 = lin('#9a7a5c');
  ground(m, W, H, (o, u, vv, X, Y) => { const d = Math.hypot(X - cx, Y - cy), an = Math.atan2(Y - cy, X - cx), rg = Math.floor(d / 3), sg = Math.floor((an + 3.2) * (rg + 1) * 0.9), edge = X < 2.4 || Y < 2.4 || X > W - 2.4 || Y > H - 2.4;
    let c = mixc(P.stein, K1, 0.25 + 0.2 * hash(rg, sg, 2061)); if (rg % 3 === 2 && d < 21) c = mixc(K2, P.klinker, 0.12); if (d >= 21) c = mulc(mixc(P.stein, K1, 0.15), (Math.floor(X / 3) + Math.floor(Y / 3)) % 2 ? 0.92 : 1.02); if (edge) c = mixc(K2, P.klinker, 0.3);
    if ((d % 3) < 0.5 && d < 21) c = mulc(c, 0.8); o.c = mulc(c, 0.94 + H2(X, Y, 2062) * 0.1); o.sp = 0.05; });
  // Mitte: Sockel mit Fahnenmast (1) / Brunnen (2+)
  if (lv === 1) { m.cyl(cx, cy, 3, 0, 1.4, (o, u, vv, X, Y, Z) => stoneBlocks(o, u, vv, X, Y, Z, 2063, 3, 1.4, P.stein, P.steinD), o => { o.c = P.stein; }); flag(m, cx, cy, 22, pick(v, [P.blau, P.rot, P.gruen, P.tuerkis]), P.weiss); }
  else { const r = lv >= 4 ? 7 : 6; m.cyl(cx, cy, r, 0, 2.4, (o, u, vv, X, Y, Z) => stoneBlocks(o, u, vv, X, Y, Z, 2064, 3.4, 1.2, P.stein, P.steinD), (o, X, Y) => { const d = Math.hypot(X, Y); if (d > r - 1.1) { o.c = mulc(P.stein, 1.08); return; } o.c = mixc(lin('#2f7a8c'), lin('#7fc8d8'), 0.3 + 0.4 * fbm(X * 0.5 + 9, Y * 0.5 + 9, 2065, 2)); o.sp = 0.9; o.sh = 60; o.e = E(P.nCyan, lv >= 4 ? 0.35 : 0.08); });
    m.cyl(cx, cy, 1.2, 2.4, lv >= 4 ? 8 : 6, o => { o.c = P.stein; o.sp = 0.2; }); m.cyl(cx, cy, lv >= 4 ? 3.2 : 2.4, lv >= 4 ? 8 : 6, lv >= 4 ? 8.8 : 6.8, o => { o.c = P.steinD; }, o => { o.c = lin('#7fc8d8'); o.sp = 0.9; o.e = E(P.nCyan, lv >= 4 ? 0.4 : 0.08); });
    if (lv >= 4) { m.cyl(cx, cy, 0.7, 8.8, 12, o => { o.c = P.stein; }); m.ell(cx, cy, 12.6, 1.2, 1.2, 1.2, o => { o.c = P.gold; o.sp = 0.8; o.sh = 40; }); m.light(cx, cy, 6, 40, P.nCyan, 0.5, 'lamp'); }
    for (let a = 0; a < 6; a++) m.ell(cx + Math.cos(a * 1.05) * (lv >= 4 ? 2.4 : 1.8), cy + Math.sin(a * 1.05) * (lv >= 4 ? 2.4 : 1.8), (lv >= 4 ? 7 : 5.2) - (a % 2), 0.4, 0.4, 0.9, o => { o.c = P.weiss; o.e = E(P.kalt, 0.3); }); }
  // Schild hinten (Bogen auf zwei Pfosten)
  for (const px of [1.8, 46.2]) { m.box(px - 0.7, 2.3, 0, px + 0.7, 3.7, 14, (o, u, vv) => { o.c = vv < 2 ? P.steinD : P.zGruen; o.sp = 0.2; }, mFlat(P.zGruen2)); m.ell(px, 3, 14.8, 1, 1, 1, o => { o.c = P.gold; o.sp = 0.8; }); }
  board(m, 3, 24, 8, ['TOWN SQUARE'], { bg: P.zGruen2, fg: lv >= 3 ? P.nGelb : P.creme, glow: lv >= 3 ? 1.2 : 0.3, rim: P.gold });
  // Bänke, Laternen, Kübel
  bench(m, 10, 39.5, 'x', P.zGruen); bench(m, 32, 39.5, 'x', P.zGruen); lampGlobe(m, 5, 43, 11, P.warm);
  if (lv >= 2) { lampGlobe(m, 43, 43, 11, P.warm); bench(m, 4, 20, 'y', P.zGruen); bench(m, 42.5, 20, 'y', P.zGruen); tub(m, 20, 43.6, 1); tub(m, 28, 43.6, 3); }
  if (lv >= 3) {   // Marktstände links und rechts, Blumenbeete, Uhr-Säule
    stall(m, 4, 7, 15, 13, P.rot, P.weiss, [P.rot, P.gelb, P.gruen, P.orange]); stall(m, 33, 7, 44, 13, P.blau, P.weiss, [P.brot, P.creme, P.gelb, P.brotD]);
    flowers(m, 3, 44, 9.5, 46.4, [P.rot, P.gelb, P.weiss], 2066); flowers(m, 38.5, 44, 45, 46.4, [P.rosa, P.flieder, P.weiss], 2067);
    const ux = 38, uy = 33; m.cyl(ux, uy, 0.7, 0, 12, o => { o.c = P.zGruen2; o.sp = 0.3; }); m.box(ux - 2, uy - 0.8, 12, ux + 2, uy + 0.8, 16, (o, u, vv, X, Y, Z, f) => { o.c = P.zGruen2; if (f === 'y') { const d = Math.hypot(u - 2, vv - 2); if (d < 1.7) { o.c = P.weiss; o.e = E(P.warm, 0.8); if ((Math.abs(u - 2) < 0.3 && vv > 2 && vv < 3.4) || (Math.abs(vv - 2) < 0.3 && u > 2 && u < 3.2)) { o.c = P.schwarz; o.e = null; } } } }, mFlat(P.gold)); m.light(ux, uy + 2, 14, 24, P.warm, 0.4, 'lamp'); }
  if (lv === 4) {   // Musikpavillon vorne links + Lichterketten
    const px = 11, py = 30, r = 5.6; m.cyl(px, py, r, 0, 1.6, (o, u, vv, X, Y, Z) => stoneBlocks(o, u, vv, X, Y, Z, 2068, 3, 1.6, P.stein, P.steinD), (o, X, Y) => { o.c = mulc(P.holzH, (Math.floor(X * 0.8) % 2) ? 0.9 : 1.02); });
    for (let a = 0; a < 6; a++) { const ax = px + Math.cos(a * 1.047 + 0.52) * (r - 0.6), ay = py + Math.sin(a * 1.047 + 0.52) * (r - 0.6); m.tube([ax, ay, 1.6], [ax, ay, 10], 0.35, o => { o.c = P.weiss; }); }
    m.cyl(px, py, r + 0.4, 10, 10.8, o => { o.c = P.weiss; }); m.cone(px, py, r + 0.8, 0.4, 10.8, 5, (o, t) => { o.c = mulc(Math.floor(t * 6 / 6.283 * 2) % 2 ? P.zGruen : P.zGruen3, 1); o.sp = 0.2; }); m.ell(px, py, 16.4, 0.8, 0.8, 0.8, o => { o.c = P.gold; o.sp = 0.8; o.e = E(P.warm, 0.4); }); m.light(px, py, 8, 34, P.warm, 0.8, 'lamp');
    for (const [a, b] of [[5, 43], [43, 43]]) for (let k = 1; k < 9; k++) { const t = k / 9, bx = a + (cx - a) * t, by = b + (cy - b) * t, bz = 12.6 + (lv >= 4 ? 0 : 0) - Math.sin(t * Math.PI) * 2.4 + t * 0.4; m.ell(bx, by, bz, 0.4, 0.4, 0.4, o => { const c = [P.nGelb, P.nPink, P.nCyan][k % 3]; o.c = c; o.e = E(c, 2.2); }); }
    flag(m, 44, 4.6, 24, P.rot, P.weiss); flag(m, 4, 4.6, 24, P.blau, P.weiss);
  }
  m.light(24, 40, 9, 50, P.warm, 0.5, 'lamp'); m.sign = { X: 24, Y: 3, Z: 13, c: 'gold' };
});

// ---------- Kuhstall „MEADOW DAIRY“ (3×3): Unterstand + Weide → rote Scheune → Silo + Milchkammer → 2. Silo, Milchwagen ----------
reg('dairyfarm', 3, 3, [50, 60, 72, 74], (m, v, lv) => {
  const W = 48, H = 48, big = lv >= 2, x0 = big ? 4 : 6, x1 = big ? 22 : 20, y0 = 4, y1 = big ? 21 : 16, wh = big ? 11 : 8.4, xm = (x0 + x1) / 2, rise = big ? 7.5 : 0;
  ground(m, W, H, (o, u, vv, X, Y) => { const yard = Y < 25.5 && Y > 14 && X > 2; if (yard && fbm(X * 0.25, Y * 0.25, 2071, 2) > 0.36) { GRAVEL(o, u, vv, X, Y); return; } const g = fbm(X * 0.18, Y * 0.18, 2072, 2); o.c = mulc(g > 0.5 ? P.rasen2 : P.rasen, 0.82 + H2(X, Y, 2073) * 0.3); if (H2(X, Y, 2074) > 0.988 && Y > 26) o.c = pick(Math.floor(X + Y), [P.weiss, P.gelb]); });
  let sz, sy;
  if (!big) {   // offener Unterstand aus Brettern mit Blechdach
    const wl = (o, u, vv) => planks(o, u, vv, 2075, false); m.wallX(x1, y0, y1, 0, wh, wl); m.wallY(y0 + 1, x0, x1, 0, wh + 2.4, wl);
    for (const px of [x0 + 0.6, xm, x1 - 0.6]) m.tube([px, y1 - 0.6, 0], [px, y1 - 0.6, wh], 0.5, o => { o.c = P.holzM; });
    for (let Y = y0; Y <= y1 + 1.5; Y += m.h5) for (let X = x0 - 1; X <= x1 + 1; X += m.h5) { const o = m.reset(); rBlech(P.blech, 2076)(o, Y - y0, X - x0); o.bias = 0.3; m.put(X, Y, wh + 2.6 - (Y - y0) * 0.2, 0, 0.2, 1); }
    hay(m, x0 + 2, y0 + 3, 'x'); hay(m, x0 + 6.4, y0 + 3.4, 'x'); hay(m, x0 + 3.6, y0 + 3.2, 'x'); cow(m, x0 + 7, y0 + 8);
    sy = y0 + 1; sz = wh + 3.4;
  } else {   // rote Scheune, Giebel nach vorne
    const rc = pick(v, [P.scheune, P.scheune, P.zGruen, P.scheuneD]), wall = (o, u, vv, X, Y, Z, f) => { mVSiding(rc, 2077)(o, u, vv); const l = f === 'y' ? x1 - x0 : y1 - y0; if (u < 0.9 || u > l - 0.9 || (vv < 0.7 && Z < 1)) o.c = P.weiss; };
    walls(m, x0, y0, x1, y1, 0, wh, wall); m.roofY(x0, y0, x1, y1, wh, rise, 1.4, rTiles(TILES[lv >= 3 ? 2 : 1], 2078), (o, u, vv, X, Y, Z, f) => { mVSiding(rc, 2077)(o, u, vv); });
    Q(m, 'y', y1 + 0.2, xm - 4.5, xm + 4.5, 0, 9, (o, u, vv) => { o.bias = 0.25; const e = u < 0.6 || u > 8.4 || vv > 8.4 || Math.abs(u - 4.5) < 0.35; if (e) { o.c = P.weiss; return; } const k = u < 4.5 ? u : 9 - u, d = Math.abs(k / 4.5 * 8.4 - vv) < 0.5 || Math.abs((1 - k / 4.5) * 8.4 - vv) < 0.5; o.c = d ? P.weiss : mulc(rc, 0.82 + ((u % 1.5) < 0.4 ? -0.12 : 0.06)); });
    win(m, 'y', y1, xm - 1.8, wh + 1.2, 3.6, 3.6, { fr: P.weiss, lit: lv >= 3 ? 0.9 : 0.3, sill: 0, light: lv >= 3 ? 0.5 : 0 });
    for (const wy of [y0 + 3, y0 + 10]) win(m, 'x', x1, wy, 4.4, 3.6, 3.6, { fr: P.weiss, lit: 0.7, bars: 1 });
    m.door = [xm / 16, (y1 + 3) / 16]; sy = y1 - 3; sz = wh + rise + 1.4;
    if (lv === 4) { m.tube([xm, y0 + 4, wh + rise], [xm, y0 + 4, wh + rise + 5], 0.25, mFlat(P.anthr)); m.tube([xm - 1.6, y0 + 4, wh + rise + 3.6], [xm + 1.6, y0 + 4, wh + rise + 3.6], 0.25, mFlat(P.anthr)); m.ell(xm + 1.4, y0 + 4, wh + rise + 4.6, 1.2, 0.3, 0.7, o => { o.c = P.gold; o.sp = 0.8; }); }
  }
  sign(m, sy, xm, sz - 1.4, sz, ['MEADOW', 'DAIRY'], { bg: lv >= 3 ? lin('#f2efe6') : P.creme, fg: lv >= 3 ? [P.blau, P.rot] : P.braunD, glow: lv >= 3 ? 0.9 : 0, rim: lv >= 3 ? P.blau : lv === 2 ? P.braunD : P.braun, post: P.braunD });
  if (lv >= 3) {   // Silo + Milchkammer rechts neben der Scheune
    silo(m, 28, 8, 4.4, 30, P.blech); if (lv === 4) silo(m, 37.5, 7, 3.8, 25, lin('#2f4f8a'));
    const a0 = x1, a1 = lv === 4 ? 34 : 31, b0 = 12, b1 = 21, ah = 8; walls(m, a0, b0, a1, b1, 0, ah, (o, u, vv, X, Y, Z) => { mPutz(P.weiss, 2079, P.betonD)(o, u, vv, X, Y, Z); if (Z > ah - 1.4) o.c = P.blau; }); flat(m, a0, b0, a1, b1, ah, 0.8, rBlech(P.blech, 2080), mFlat(P.blau));
    sideDoor(m, 'y', b1, a0 + 1.4, 3.4, 6.4, { col: P.blau, fr: P.weiss, glass: 1, step: 0 }); win(m, 'y', b1, a0 + 6, 2.8, lv === 4 ? 4.6 : 3, 3.2, { fr: P.weiss, lit: 1, glow: P.kalt, light: 0.6 }); win(m, 'x', a1, b0 + 2.6, 3, 3.6, 3.2, { fr: P.weiss, lit: 0.8, glow: P.kalt });
  }
  // Weide vorne mit Zaun, Tränke, Kühen
  const fc = big ? P.weiss : P.holzM; picket(m, 2.5, 26.5, 45.5, 26.5, 2.6, fc); picket(m, 2.5, 45.5, 45.5, 45.5, 2.2, fc); picket(m, 45.5, 26.5, 45.5, 45.5, 2.2, fc); picket(m, 2.5, 26.5, 2.5, 45.5, 2.6, fc);
  m.box(6, 28.4, 0, 12, 30.4, 1.8, (o, u, vv) => planks(o, u, vv, 2081, true), (o, u, vv) => { const e = u < 0.5 || vv < 0.5 || u > 5.5 || vv > 1.5; o.c = e ? P.holzM : lin('#4f8fa8'); if (!e) { o.sp = 0.9; o.sh = 50; } });
  const cows = [[16, 34], [30, 38], [38, 30.5], [9, 40], [24, 30]]; cows.slice(0, [2, 3, 4, 5][lv - 1]).forEach(([x, y]) => cow(m, x, y));
  // Hof: Milchkannen, Heu, Wagen
  for (let k = 0; k < (lv >= 2 ? 4 : 2); k++) churn(m, x1 + 2 + (k % 2) * 2, 23 - Math.floor(k / 2) * 2 + (lv >= 3 ? 0.6 : -3));
  if (lv === 2) { hay(m, 27, 6, 'x'); hay(m, 31, 6.4, 'x'); hay(m, 29, 6.2, 'x'); hay(m, 27.4, 10, 'x'); }
  if (lv >= 2) tree(m, 41, lv === 4 ? 16.5 : 10, 0.82, P.laub, P.laub2, P.laubH, 2082);
  if (lv === 4) {   // Milchwagen (weißer Tank), Laterne, Blumen
    const tx = 35.5, ty = 20.4; m.box(tx, ty, 1, tx + 9.4, ty + 3.6, 2.6, o => { o.c = P.blau; o.sp = 0.4; }); m.box(tx + 6.8, ty + 0.2, 2.6, tx + 9.2, ty + 3.4, 5, (o, u, vv) => { o.c = vv > 0.8 && vv < 2 ? P.glasT : P.blau; o.sp = 0.5; }, o => { o.c = P.blau; }); m.ell(tx + 3.3, ty + 1.8, 4.4, 3.4, 1.8, 1.9, o => { o.c = P.chrom; o.sp = 0.8; o.sh = 50; }); wheel(m, 'y', tx + 1.8, ty + 3.6, 1, 1, 0.6, P.chrom); wheel(m, 'y', tx + 7.4, ty + 3.6, 1, 1, 0.6, P.chrom);
    lampGlobe(m, 26, 24.4, 9, P.warm); tub(m, x0 + 2.4, y1 + 2, 2); tub(m, x1 - 2.4, y1 + 2, 6); }
  m.light(xm, y1 + 4, 8, 46, P.warm, 0.5 + lv * 0.1, 'lamp'); m.sign = { X: xm, Y: sy, Z: sz + 8, c: 'warm' }; if (!big) m.door = [xm / 16, (y1 + 3) / 16];
});
// =====================================================================================================
// Block 2: Postamt, Blumenladen, Apotheke, Pizzeria, Plattenladen, Gemeindesaal, Motel, Sportplatz
// =====================================================================================================
// ---------- Postamt „POST OFFICE“ (3×2): Schalter → breiter + Zustell-Rad → Sortierhalle + Paketwagen → Hauptpost mit Uhr ----------
reg('postoffice', 3, 2, [48, 48, 50, 60], (m, v, lv) => {
  const W = 48, H = 32, x0 = [14, 11, 17, 17][lv - 1], x1 = [34, 39, 43, 43][lv - 1], y0 = 5, y1 = 16, wh = lv === 4 ? 20 : 11, BL = lin('#24509a'), cx = (x0 + x1) / 2;
  ground(m, W, H, (o, u, vv, X, Y) => { if (Y > 16.5) PAVE(o, u, vv, X, Y); else if (lv >= 3 && X < 17 && Y > 4) ASPH(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  shop(m, { x0, x1, y0, y1, wh, wc: P.creme, ac: BL, s: 3001, dx: cx - 2.4, dw: 4.8, door: { dbl: 1, col: BL }, vit: [x0 + 1.6, cx - 4], inner: items([P.creme, P.braun, P.weiss, P.rot, P.holzH], 1.4), awn: lv >= 2 ? [BL, P.weiss, cx + 3.6, x1 - 1] : null });
  vit(m, 'y', y1, cx + 4, x1 - 1.6, 2.2, 8.8, { mull: 5, inner: items([P.weiss, P.creme, P.himmel, P.rot], 1), light: 0.6 });
  if (lv === 4) { disc(m, 'y', y1 + 0.3, cx, 15.4, 2.6, (o, d, an, du, dv) => { if (d > 2) { o.c = P.gold; o.sp = 0.8; return; } o.c = P.weiss; o.e = E(P.warm, 0.8); if ((Math.abs(du) < 0.3 && dv > 0 && dv < 1.7) || (Math.abs(dv) < 0.3 && du > 0 && du < 1.3)) { o.c = P.schwarz; o.e = null; } }); m.light(cx, y1 + 3, 15, 30, P.warm, 0.4, 'win'); }
  // Schild: Stufe 1–2 zweizeilig, ab 3 breit mit Ortsnamen
  const sop = { bg: BL, fg: [P.weiss, P.nGelb], glow: lv >= 3 ? 1.2 : lv === 2 ? 0.6 : 0, rim: lv >= 2 ? P.weiss : null };
  let b; if (lv <= 2) b = sign(m, y1 - 1, cx, wh + 1.2, wh + 2.4, ['POST', 'OFFICE'], sop); else { b = board(m, y1 - 1, 24, wh + 2.4, ['FOGWICK', 'POST OFFICE'], Object.assign(sop, { fg: [P.nGelb, P.weiss], rim: P.rot })); for (const px of [x0 + 2, x1 - 2]) m.tube([px, y1 - 1.6, wh + 1.2], [px, y1 - 1.6, wh + 3.4], 0.35, mFlat(P.anthr)); m.light(24, y1 + 1.5, wh + 9, 44, P.kalt, 0.5, 'neon'); }
  // Sortierhalle links (ab 3): Blechhalle mit Rolltor, Rampe, Paketwagen
  if (lv >= 3) { const a0 = 4, a1 = x0, b0 = 5, b1 = 15, ah = 9; walls(m, a0, b0, a1, b1, 0, ah, (o, u, vv, X, Y, Z, f) => { mBlech(P.weiss, 3002)(o, u, vv, X, Y, Z, f); if (Z > ah - 1.6) { o.c = BL; o.sp = 0.3; } if (Z < 1.4) o.c = P.betonD; }); flat(m, a0, b0, a1, b1, ah, 0.8, rBlech(P.blech, 3003), mFlat(BL));
    Q(m, 'y', b1 + 0.2, a0 + 2, a1 - 2.6, 1.4, 7.4, (o, u, vv) => { o.bias = 0.25; o.c = mulc(P.blech, (vv % 1) < 0.35 ? 0.75 : 1); o.sp = 0.4; if (u < 0.5 || u > a1 - a0 - 5.1 || vv > 5.6) o.c = BL; }); m.box(a0 + 1, b1, 0, a1 - 1.6, b1 + 2.4, 1.4, mFlat(P.betonD), mFlat(P.beton));
    crate(m, a0 + 1.4, b1 + 0.3, 1.4, 2.6, 1.8, 1.8, P.holzH, [P.braun, P.creme]); van(m, 5, 21.6, P.weiss, BL); if (lv === 4) { van(m, 5, 26.4, P.weiss, P.rot); antenna(m, a0 + 3, b0 + 3, ah + 0.8, 8); } }
  // Vorplatz: Briefkästen, Fahne, Zustell-Rad, Bank
  postbox(m, x1 - 4.4, 19, BL); if (lv >= 2) { postbox(m, x1 - 8, 19, P.rot); bike(m, x0 + 2.4, 20.4, P.gelb); m.box(x0 + 2, 19.8, 2.4, x0 + 3.6, 21, 3.8, mFlat(P.gelb), mFlat(P.braun)); }
  flag(m, x1 + 2.6, 18.6, lv >= 3 ? 22 : 17, BL, P.weiss);
  if (lv >= 3) { bench(m, 24, 26, 'x', BL); lampGlobe(m, 44.6, 28.6, 9, P.warm); }
  if (lv === 4) { tub(m, cx - 5, 18.4, 3); tub(m, cx + 5, 18.4, 6); lampGlobe(m, 20, 28.6, 9, P.warm); }
  m.sign = { X: b.xc, Y: y1, Z: b.z1 - 3, c: 'blue' };
});

// ---------- Blumenladen „PETAL & POT“ (2×2): kleiner Laden → Markise + Eimer → Glashaus → Obergeschoss mit Blumenkästen ----------
reg('florist', 2, 2, [50, 50, 52, 62], (m, v, lv) => {
  const W = 32, H = 32, x0 = [9, 6, 13, 13][lv - 1], x1 = [25, 26, 29, 29][lv - 1], y0 = 4, y1 = 15, wh = lv === 4 ? 20 : 10.6, wc = pick(v, [P.mint, P.rosa, P.creme, P.himmel]), ac = pick(v, [P.rosaD, P.zGruen, P.koralle, P.flieder]), FL = [P.rot, P.gelb, P.rosa, P.weiss, P.flieder, P.koralle];
  ground(m, W, H, (o, u, vv, X, Y) => { if (Y > 15.5) PAVE(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  shop(m, { x0, x1, y0, y1, wh, wc, ac, s: 3011, inner: inFlow, awn: lv >= 2 ? [ac, P.weiss] : null, box: lv === 4, shut: lv === 4, sign: ['PETAL', '& POT'], sop: { bg: lin('#2f5a34'), fg: [P.rosa, P.creme], glow: lv >= 3 ? 1.3 : lv === 2 ? 0.5 : 0, rim: lv >= 2 ? P.rosa : null, rimGlow: lv >= 3 ? 0.9 : 0, lamp: lv >= 3 ? P.nPink : null }, sc: 'pink' });
  if (lv >= 3) {   // Glashaus links
    const a0 = 3, a1 = x0, b0 = 6, b1 = 15, gh = 7.4, gm = (o, u, vv) => { const e = (u % 3) < 0.45 || (vv % 3.7) < 0.45; o.c = e ? P.weiss : lin('#a9d6cf'); o.sp = e ? 0.2 : 0.8; o.sh = 40; if (!e) { o.e = E(P.warm, 0.5); if (vv < 4.4 && hash(Math.floor(u * 1.5), Math.floor(vv * 1.5), 3012) > 0.4) { o.c = pick(Math.floor(u * 3 + vv * 5), [P.laub, P.laub2, P.rot, P.rosa, P.gelb, P.laubH]); o.e = E(o.c, 0.35); } } };
    walls(m, a0, b0, a1, b1, 0, gh, gm); m.roofX(a0, b0, a1, b1, gh, 3, 0.4, (o, u, vv) => { const e = (u % 2.6) < 0.45 || (vv % 3) < 0.45; o.c = e ? P.weiss : lin('#b9e2da'); o.sp = 0.8; o.sh = 40; if (!e) o.e = E(P.warm, 0.3); }, gm); m.light((a0 + a1) / 2, b1 + 3, 5, 34, P.warm, 0.7, 'win'); }
  // Blumen vor dem Laden
  flowers(m, x0 + 1, 16.4, x1 - 7.4, 18.6, FL, 3013); tub(m, x1 - 0.6, 17.4, 2);
  if (lv >= 2) { flowers(m, 3, 26, 12, 28.6, [P.gelb, P.weiss, P.koralle], 3014); for (let k = 0; k < 3; k++) { const bx = 20 + k * 3, by = 21 + (k % 2) * 1.6; m.cyl(bx, by, 1, 0, 2, o => { o.c = P.blech; o.sp = 0.5; }, o => { o.c = P.laub; }); m.ell(bx, by, 3.3, 1.3, 1.3, 1.3, (o, t, p) => { o.c = p < 1.2 ? FL[k * 2] : P.laub; }); } }
  if (lv >= 3) { flowers(m, 20, 26, 29, 28.6, [P.rosa, P.flieder, P.rot], 3015); lampGlobe(m, 16, 28.4, 8, P.warm); }
  if (lv === 4) {   // Blumenkarren + Lichterkette
    m.box(4, 20, 2, 11, 23.4, 3.4, (o, u, vv) => { o.c = mulc(ac, (u % 1.4) < 0.4 ? 0.8 : 1); }, (o, u, vv, X, Y) => { const n = H2(X, Y, 3016); o.c = n > 0.4 ? pick(Math.floor(n * 50), FL) : P.laub; }); wheel(m, 'y', 6, 23.4, 1.6, 1.6, 0.5, P.holzH); m.tube([11, 20.6, 3], [13.4, 20.6, 4.4], 0.25, o => { o.c = P.holzM; }); m.tube([11, 22.8, 3], [13.4, 22.8, 4.4], 0.25, o => { o.c = P.holzM; });
    for (const px of [2, 30]) m.tube([px, 30.4, 0], [px, 30.4, 8.2], 0.3, o => { o.c = P.weiss; }); bulbs(m, 2, 30, 30.4, 7.4, 10); }
});

// ---------- Apotheke „WILLOW PHARMACY“ (2×2): weißer Laden → Markise + Kreuz → Obergeschoss + Neonkreuz → Chrom, Personenwaage, Nachtdienst ----------
reg('pharmacy', 2, 2, [52, 56, 66, 66], (m, v, lv) => {
  const W = 32, H = 32, x0 = lv >= 2 ? 4 : 7, x1 = lv >= 2 ? 28 : 25, y0 = 4, y1 = 15, wh = lv >= 3 ? 20 : 11, GR = lin('#1f8a4c'), NG = P.nGruen;
  ground(m, W, H, (o, u, vv, X, Y) => { if (Y > 15.5) { PAVE(o, u, vv, X, Y); if (lv === 4 && Math.abs(X - (x1 - 3.9)) < 2.6) o.c = mixc(o.c, GR, 0.3); } else LAWN(o, u, vv, X, Y); });
  shop(m, { x0, x1, y0, y1, wh, wc: P.weiss, ac: GR, s: 3021, chrome: lv === 4, glow: lv >= 3 ? P.kalt : P.warm, inner: items([P.weiss, P.mint, P.rot, P.himmel, P.gelb], 0.9), awn: lv >= 2 ? [GR, P.weiss] : null, shut: lv >= 3, tube: lv === 4 ? NG : null, sign: ['WILLOW', 'PHARMACY'], sop: { bg: P.weiss, fg: [lin('#0f5a30'), P.rot], glow: lv >= 3 ? 0.9 : lv === 2 ? 0.4 : 0, rim: lv >= 2 ? GR : null, rimGlow: lv >= 3 ? 1.2 : 0, lamp: lv >= 3 ? NG : null }, sc: 'white' });
  const bz = wh + 2.4 + 14;
  if (lv >= 2) { m.tube([16, y1 - 1.6, bz - 1], [16, y1 - 1.6, bz + 2], 0.35, mFlat(P.anthr)); cross(m, y1 - 1, 16, bz + 4, 3.5, lv >= 3 ? NG : GR, lv >= 3 ? 2.6 : 0.5); if (lv >= 3) m.light(16, y1 + 1, bz + 4, 34, NG, 0.6, 'neon'); }
  else Q(m, 'y', y1 + 0.5, x0 + 4, x0 + 7, 4.6, 7.6, (o, u, vv) => { if (Math.abs(u - 1.5) > 0.55 && Math.abs(vv - 1.5) > 0.55) { o.skip = true; return; } o.c = GR; o.e = E(GR, 0.6); o.bias = 0.5; });
  tub(m, x0 + 0.6, 18, 1);
  if (lv >= 2) { bench(m, 5, 24.6, 'x', GR); tub(m, x1 - 8, 18, 4); }
  if (lv >= 3) { lampGlobe(m, 28.6, 28.4, 9, P.kalt); bike(m, 18, 25, P.rot); }
  if (lv === 4) {   // Personenwaage (Münz-Waage) + Nachtdienst-Klappe mit Lämpchen + Thermometer-Säule
    m.box(x0 + 1.4, 19.6, 0, x0 + 4, 21.6, 0.8, mFlat(P.anthr), mFlat(P.blech)); m.box(x0 + 2.2, 19.6, 0.8, x0 + 3.2, 20.4, 7, o => { o.c = P.rot; o.sp = 0.4; }); disc(m, 'y', 20.5, x0 + 2.7, 8, 1.5, (o, d, an) => { o.c = d > 1.1 ? P.chrom : P.weiss; o.e = d > 1.1 ? null : E(P.warm, 0.5); if (d < 1.1 && Math.abs(an - 1.2) < 0.25) { o.c = P.rot; } o.sp = 0.5; });
    Q(m, 'y', y1 + 0.5, x1 - 1.6, x1 - 0.2, 4, 5.6, o => { o.c = P.nRot; o.e = E(P.nRot, 1.6); o.bias = 0.5; });
    const tx = 3, ty = 28; m.tube([tx, ty, 0], [tx, ty, 7], 0.4, mFlat(P.anthr)); m.box(tx - 1.6, ty - 0.5, 7, tx + 1.6, ty + 0.5, 12.4, (o, u, vv, X, Y, Z, f) => { o.c = P.schwarz; if (f === 'y' && u > 0.5 && u < 2.7 && vv > 0.6 && vv < 4.8 && hash(Math.floor(u * 2), Math.floor(vv * 1.2), 3022) > 0.42) { o.c = P.nRot; o.e = E(P.nRot, 1.8); } }, mFlat(P.anthr)); }
});

// ---------- Pizzeria „LUIGI'S FLYING SLICE“ (3×2): Ofen-Häuschen → Gastraum → Liefer-Mofa + Neon-Stück → 3 Mofas, Flügel-Neon ----------
reg('pizzeria', 3, 2, [50, 52, 62, 64], (m, v, lv) => {
  const W = 48, H = 32, x0 = lv === 1 ? 15 : 6, x1 = lv === 1 ? 33 : 42, y0 = 4, y1 = 15, wh = 11, GR = lin('#2a7a44'), cx = 24;
  ground(m, W, H, (o, u, vv, X, Y) => { if (Y > 15.5) { PAVE(o, u, vv, X, Y); if (lv >= 2 && Y < 24 && (Math.floor(X / 3) + Math.floor(Y / 3)) % 2) o.c = mixc(o.c, P.klinker, 0.3); } else LAWN(o, u, vv, X, Y); });
  const wall = (o, u, vv, X, Y, Z) => { if (Z < 5) mKlinker(P.klinker, P.klinker2, 3031)(o, u, vv); else mPutz(P.creme, 3032)(o, u, vv, X, Y, 9); if (Z > wh - 2.2) { const k = Math.floor((X + Y) / 3) % 3; o.c = Z > wh - 0.8 ? P.weiss : [GR, P.weiss, P.rot][k]; o.sp = 0.2; } };
  const oven = (o, u, vv, w) => { const d = Math.hypot(u - w / 2, (vv - 0.4) * 1.3); if (d < 3) { o.c = d < 1.7 ? lin('#ffd070') : lin('#e0621e'); o.e = E(C.fire, d < 1.7 ? 2.4 : 1.2); } else if (d < 3.7) { o.c = P.klinker2; o.e = null; } };
  shop(m, { x0, x1, y0, y1, wh, wc: P.creme, ac: P.rot, s: 3033, wall, dx: lv === 1 ? x1 - 6 : cx - 2.2, dw: 4.4, door: { col: GR, dbl: lv >= 2 }, vit: lv === 1 ? [x0 + 1.6, x1 - 7.4] : [x0 + 1.6, cx - 4], mull: 99, inner: oven, awn: [P.rot, P.weiss, lv === 1 ? x0 + 1 : x0 + 1, lv === 1 ? x1 - 7 : cx - 3.4] });
  if (lv >= 2) { vit(m, 'y', y1, cx + 4, x1 - 1.6, 2.2, 8.8, { mull: 5.4, light: 0.8, inner: (o, u, vv) => { const k = (u % 5.4) - 2.7; if (vv < 2.6 && Math.abs(k) < 1.7) { o.c = (Math.floor(u * 1.5) + Math.floor(vv * 1.5)) % 2 ? P.rot : P.weiss; o.e = E(o.c, 0.4); } else if (Math.hypot(k, vv - 3.6) < 0.7) { o.c = P.nGelb; o.e = E(P.warm, 1.6); } } }); awning(m, 'y', y1, cx + 3.4, x1 - 1, 10.6, 3.4, 1.4, GR, P.weiss, 2); }
  chimney80(m, x1 - 5.4, y0 + 1.6, x1 - 1.8, y0 + 5, wh, wh + 7);
  // Dachschild + Neon-Pizzastück (ab 3), mit Flügeln (4)
  const b = sign(m, y1 - 1, cx, wh + 1.2, wh + 2.4, lv === 1 ? ["LUIGI'S"] : ["LUIGI'S", 'FLYING SLICE'], { bg: lin('#1c3a26'), fg: [P.nRot, P.creme], glow: lv >= 3 ? 1.6 : lv === 2 ? 0.7 : 0, rim: lv >= 2 ? P.creme : null, lamp: lv >= 2 ? P.nRot : null, lampK: 0.4 });
  if (lv >= 3) { const sw = lv === 4 ? 23 : 9, a0 = cx - sw / 2, z0 = b.z1 + 0.5; Q(m, 'y', y1 - 1, a0, a0 + sw, z0, z0 + 8, (o, u, vv) => { const k = Math.abs(u - sw / 2); o.bias = 0.5; if (k < vv * 0.56 + 0.3) { if (vv > 6.6) { o.c = P.brot; o.e = E(P.brot, 0.6); } else if (hash(Math.floor(u * 0.8), Math.floor(vv * 0.8), 3034) > 0.72) { o.c = P.nRot; o.e = E(P.nRot, 1.4); } else { o.c = P.nGelb; o.e = E(P.nGelb, 1.5); } return; } if (lv === 4 && k > 5 && vv > 2.2 + (k - 5) * 0.5 && vv < 7.6 - ((k * 1.3) % 2 < 0.6 ? 1 : 0) && k < 11.5) { o.c = P.weiss; o.e = E(P.kalt, 1.2); return; } o.skip = true; }); m.light(cx, y1 + 1, z0 + 4, 40, P.nGelb, 0.5, 'neon'); }
  if (lv === 4) { neon(m, [[x0, y1 + 0.3, wh - 2.8], [x1, y1 + 0.3, wh - 2.8]], NEONC.red, 0.3); antenna(m, x0 + 4, y0 + 4, wh + 1.2, 9); }
  // Terrasse: Tische mit karierten Decken, Kübel, Mofas mit roter Box
  cafeTable(m, lv === 1 ? 9 : 10, 21.5, P.rot); if (lv >= 2) { cafeTable(m, 19, 23.5, P.rot); tub(m, x0 + 0.4, 18, 1); tub(m, x1 - 0.4, 18, 5); }
  if (lv >= 3) { moped(m, 36, 21, P.weiss, P.rot); bulbs(m, 3, 26, 29.6, 7.6, 9); for (const px of [3, 26]) m.tube([px, 29.6, 0], [px, 29.6, 8.4], 0.3, o => { o.c = GR; }); }
  if (lv === 4) { moped(m, 36, 24.6, P.weiss, P.rot); moped(m, 36, 28.2, GR, P.rot); cafeTable(m, 28, 21.5, P.rot); lampGlobe(m, 45, 19, 9, P.warm); }
  m.sign = { X: cx, Y: y1, Z: b.z1 - 3, c: 'red' };
});

// ---------- Plattenladen „GROOVE ATTIC“ (2×2): Kisten vor der Tür → Markise + Hörkabine → Dachboden + Riesenplatte → Neon-Noten, Kassettenwand ----------
reg('records', 2, 2, [52, 52, 68, 70], (m, v, lv) => {
  const W = 32, H = 32, x0 = 5, x1 = 27, y0 = 4, y1 = 15, wh = lv >= 3 ? 17 : 11, wc = pick(v, [lin('#5a3f78'), lin('#2f5a6a'), lin('#7a3a4a'), lin('#3a4a7a')]), ac = pick(v, [P.nGelb, P.nPink, P.nCyan, P.orange]), LAB = [P.rot, P.nGelb, P.nCyan, P.nPink, P.weiss], att = lv >= 3, rise = 6;
  ground(m, W, H, (o, u, vv, X, Y) => { if (Y > 15.5) PAVE(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  const wall = (o, u, vv, X, Y, Z) => { mPutz(wc, 3041, mulc(wc, 0.7))(o, u, vv, X, Y, Z); if (Z > 9.6 && Z < 11) { o.c = Z > 10 && Z < 10.5 ? P.schwarz : ac; o.sp = 0.3; o.e = E(ac, 0.12); } };
  const rec = (o, d, an, R, k) => { if (d > R - 0.5) { o.c = P.schwarz; o.sp = 0.6; if (k) o.e = E(ac, k); return; } if (d < R * 0.32) { o.c = d < 0.5 ? P.schwarz : ac; o.e = E(ac, 0.5); return; } o.c = mulc(lin('#22222a'), (Math.floor(d * 2) % 2) ? 1 : 1.5); o.sp = 0.7; o.sh = 50; if (Math.abs(((an + 6.3) % 3.14) - 0.9) < 0.14) o.c = lin('#5a5a66'); };
  shop(m, { x0, x1, y0, y1, wh, wc, ac, s: 3042, wall, side: 0, inner: att ? (o, u, vv) => (u < 7 ? inRec(LAB)(o, u, vv) : inMag([P.rot, P.gelb, P.tuerkis, P.weiss, P.orange, P.flieder])(o, u, vv)) : inRec(LAB), awn: lv >= 2 ? [P.schwarz, ac] : null, roof: att ? (wl) => m.roofX(x0, y0, x1, y1, wh, rise, 1.3, rTiles(TILES[2], 3043), wl) : null });
  disc(m, 'x', x1 + 0.3, 5.5, 5.6, 4.2, (o, d, an) => rec(o, d, an, 4.2, 0));   // Riesenplatte an der Seitenwand
  if (att) { win(m, 'y', y1, x0 + 3, 12, 4, 4, { fr: ac, lit: 1, sill: 0, glow: P.nPink }); win(m, 'y', y1, x0 + 15, 12, 4, 4, { fr: ac, lit: 0.3, sill: 0 }); disc(m, 'x', x1 + 0.3, 5.5, wh + 2.4, 1.9, (o, d) => { o.c = d > 1.3 ? ac : P.glas; if (d <= 1.3) { o.sp = 0.9; o.e = E(P.nPink, 1); } }); }
  // Schild (Flachdach: am Dachrand, Dachboden: auf dem First) + aufgehende Riesenplatte dahinter
  const sy = att ? 9 : y1 - 1, zf = att ? wh + rise : wh + 1.2, b = sign(m, sy, 16, zf, zf + 1.4, ['GROOVE', 'ATTIC'], { bg: lin('#16161e'), fg: [ac, P.weiss], glow: lv >= 3 ? 1.7 : lv === 2 ? 0.8 : 0.3, rim: lv >= 2 ? ac : null, rimGlow: lv >= 3 ? 1.5 : 0, lamp: lv >= 2 ? ac : null, lampK: 0.45 });
  if (att) disc(m, 'y', sy - 1, 16, b.z1 + 0.4, 6.4, (o, d, an, du, dv) => { if (dv < -0.4) { o.skip = true; return; } rec(o, d, an, 6.4, lv === 4 ? 1.8 : 0); });
  if (lv === 4) { for (const [nx, nz, c] of [[x0 + 2.6, 13.4, P.nCyan], [x1 - 3.6, 12.4, P.nPink]]) { neon(m, [[nx, y1 + 0.5, nz], [nx, y1 + 0.5, nz + 3.2], [nx + 1.6, y1 + 0.5, nz + 2.6]], c, 0.3); m.ell(nx - 0.6, y1 + 0.6, nz, 0.8, 0.4, 0.6, o => { o.c = c; o.e = E(c, 2.6); }); } neon(m, [[x0, y1 + 0.3, 9.4], [x1, y1 + 0.3, 9.4]], ac, 0.3); }
  // Kisten mit Platten vor der Tür, Aufsteller, Ghettoblaster
  const rc = (x, y) => crate(m, x, y, 0, 3.4, 2.4, 2.4, P.holzH, [P.schwarz, P.rot, P.anthr, P.nGelb, P.schwarz, P.tuerkis]);
  rc(x0 + 1.4, 17.4); if (lv >= 2) { rc(x0 + 5.6, 17.4); rc(x0 + 9.8, 17.4); bench(m, 4, 25, 'x', P.anthr); }
  if (lv >= 3) { boombox(m, 9, 26.6); lampGlobe(m, 28.6, 28.4, 9, P.warm); bike(m, 20, 24.6, ac); }
  if (lv === 4) { for (const [px, c] of [[23, P.nPink], [26, P.nCyan]]) { m.tube([px, 20, 0], [px, 20, 2], 0.2, mFlat(P.anthr)); Q(m, 'y', 20, px - 1.3, px + 1.3, 2, 6.4, (o, u, vv) => { const e = u < 0.4 || u > 2.2 || vv < 0.4 || vv > 4; o.c = e ? P.weiss : mulc(c, 0.7 + vv * 0.08); if (!e && Math.hypot(u - 1.3, vv - 2.4) < 0.8) o.c = P.nGelb; o.bias = 0.3; }); } tub(m, 3, 18, 3); }
  m.sign = { X: 16, Y: sy, Z: b.z1 - 3, c: 'yellow' };
});

// ---------- Gemeindesaal „FOGWICK GRANGE HALL“ (3×2): weißer Holzsaal → Vordach + Fahne → breiter Saal mit Wimpeln → Küchen-Anbau, Lichterketten ----------
reg('grange', 3, 2, [52, 54, 56, 58], (m, v, lv) => {
  const W = 48, H = 32, wide = lv >= 3, x0 = wide ? 4 : 10, x1 = lv === 4 ? 37 : wide ? 44 : 38, y0 = 4, y1 = 15, wh = 11.4, rise = 6, cx = (x0 + x1) / 2, rc = TILES[pick(v, [3, 2, 0, 3])], tc = pick(v, [P.zGruen, P.blau, P.scheune, P.zGruen]);
  ground(m, W, H, (o, u, vv, X, Y) => { if (Y > 15.5 && Math.abs(X - cx) < 4) PAVE(o, u, vv, X, Y); else if (Y > 24.5) GRAVEL(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  const wall = (o, u, vv, X, Y, Z, f) => { mSiding(P.weiss, 3051, 1.5)(o, u, vv); const l = f === 'y' ? x1 - x0 : y1 - y0; if (u < 0.8 || u > l - 0.8) o.c = mulc(P.weiss, 1.05); if (Z < 1.6) { o.c = P.steinD; o.dn = null; } };
  walls(m, x0, y0, x1, y1, 0, wh, wall); m.roofX(x0, y0, x1, y1, wh, rise, 1.5, rTiles(rc, 3052), wall);
  door(m, 'y', y1, cx - 2.6, 5.2, 8.4, { col: tc, fr: P.weiss, dbl: 1, glass: 1, stepC: P.stein });
  for (let wx = cx - 9.6; wx > x0 + 1.5; wx -= 6.4) win(m, 'y', y1, wx, 3, 3.4, 6.2, { fr: P.weiss, arch: 1, bars: 1, lit: hash(Math.round(wx), 3, 3053) < 0.75 ? 1 : 0.3, sh: lv >= 2 ? tc : null, light: wx === cx - 9.6 ? 0.6 : 0 });
  for (let wx = cx + 6.2; wx + 3.4 < x1 - 1.5; wx += 6.4) win(m, 'y', y1, wx, 3, 3.4, 6.2, { fr: P.weiss, arch: 1, bars: 1, lit: hash(Math.round(wx), 4, 3053) < 0.75 ? 1 : 0.3, sh: lv >= 2 ? tc : null, light: wx === cx + 6.2 ? 0.6 : 0 });
  win(m, 'x', x1, y0 + 3.6, 3, 3.4, 6.2, { fr: P.weiss, arch: 1, bars: 1, lit: 0.9 }); disc(m, 'x', x1 + 0.3, 5.5, wh + 2.2, 1.6, (o, d) => { o.c = d > 1.1 ? P.weiss : P.glas; if (d <= 1.1) { o.sp = 0.9; o.e = E(P.warm, 0.8); } });
  if (lv >= 2) {   // Vordach auf Pfosten
    for (const px of [cx - 4.2, cx + 4.2]) m.tube([px, y1 + 4, 0], [px, y1 + 4, 9.6], 0.45, o => { o.c = P.weiss; }); m.box(cx - 5, y1, 9.6, cx + 5, y1 + 4.8, 10.6, (o, u, vv) => { o.c = vv > 0.5 ? tc : P.weiss; }, rTiles(rc, 3054)); m.box(cx - 4.6, y1, 0, cx + 4.6, y1 + 4.4, 0.9, mFlat(P.stein), (o, u, vv) => planks(o, u, vv, 3055, true)); }
  // Schild auf dem First
  const b = sign(m, 10, wide ? 24 : cx, wh + rise - 0.6, wh + rise + 1.2, wide ? ['FOGWICK', 'GRANGE HALL'] : ['GRANGE', 'HALL'], { bg: P.weiss, fg: [mulc(tc, 0.6), P.braunD], glow: lv >= 3 ? 0.7 : 0, rim: lv >= 2 ? tc : P.braun, lamp: lv >= 3 ? P.warm : null, lampK: 0.4, post: P.braunD });
  if (lv === 4) {   // Küchen-Anbau rechts mit Schornstein
    const a0 = x1, a1 = 45, b0 = 6, b1 = 14, ah = 8.6; walls(m, a0, b0, a1, b1, 0, ah, wall); m.roofX(a0, b0, a1, b1, ah, 3.4, 1, rTiles(rc, 3056), wall); win(m, 'y', b1, a0 + 2.2, 3.2, 3.6, 3.6, { fr: P.weiss, lit: 1, sh: tc, light: 0.5 }); win(m, 'x', a1, b0 + 2.2, 3.2, 3.4, 3.6, { fr: P.weiss, lit: 0.8 }); chimney80(m, a1 - 3.6, b0 + 1, a1 - 1.2, b0 + 3.4, ah + 1, ah + 7); }
  // Vorplatz: Aushang, Fahne, Bänke, Wimpel, Autos
  const nx = cx + 9; for (const px of [nx, nx + 5]) m.tube([px, 19.4, 0], [px, 19.4, 6.4], 0.3, o => { o.c = P.braunD; }); Q(m, 'y', 19.6, nx - 0.4, nx + 5.4, 2.6, 6.8, (o, u, vv) => { const e = u < 0.5 || u > 5.3 || vv < 0.5 || vv > 3.7; o.c = e ? tc : P.creme; if (!e && hash(Math.floor(u * 1.2), Math.floor(vv * 1.4), 3057) > 0.55) o.c = pick(Math.floor(u * 3 + vv), [P.weiss, P.gelb, P.rosa, P.himmel]); o.bias = 0.3; });
  if (lv >= 2) { flag(m, cx - 12, 19, 18, P.rot, P.weiss); bench(m, cx - 10, 21.4, 'x', tc); flowers(m, x0 + 1, 16.2, cx - 7, 18, [P.rot, P.weiss, P.gelb], 3058); }
  if (lv >= 3) { for (const px of [3, 45]) m.tube([px, 23.6, 0], [px, 23.6, 9.4], 0.3, o => { o.c = P.weiss; }); bunting(m, 3, 45, 23.6, 9.2, 15, [P.rot, P.gelb, P.blau, P.weiss, P.gruen]); car(m, 6, 26.6, P.himmel, 'x'); lampGlobe(m, cx + 7, 22, 8, P.warm); }
  if (lv === 4) { car(m, 16, 26.8, P.senf, 'x'); car(m, 34, 26.4, P.koralle, 'x'); bulbs(m, 3, 45, 23.8, 7, 14); m.light(24, 25, 8, 50, P.warm, 0.6, 'lamp'); }
  m.light(cx, y1 + 4, 7, 44, P.warm, 0.8, 'lamp'); m.sign = { X: b.xc, Y: 10, Z: b.z1 - 3, c: 'warm' };
});

// ---------- Motel „THE SLEEPY OWL MOTEL“ (3×3): 4 Zimmer → Neon-Eule + VACANCY → Pool + Seitenflügel → Obergeschoss mit Laubengang ----------
const OWL = ['b       b', 'bb     bb', 'bbbbbbbbb', 'byyybbbbb', 'bykybkkkb', 'byyyobbbb', 'bbbbobbbb', 'bwwwwwwwb', 'bwbwbwbwb', ' bwwwwwb ', '  tt tt  '];
reg('motel', 3, 3, [50, 58, 58, 66], (m, v, lv) => {
  const W = 48, H = 48, x0 = 4, x1 = 44, y0 = 4, y1 = 13, fl = lv === 4 ? 2 : 1, fh = 9.4, wh = fl * fh, tc = pick(v, [P.tuerkis, P.koralle, P.tuerkisD, P.rosaD]), DC = [P.koralle, P.senf, P.tuerkis, P.rosaD, P.himmel, P.flieder], neo = lv >= 2;
  ground(m, W, H, (o, u, vv, X, Y) => { const lot = Y > 15.4 && X > (lv >= 3 ? 15.4 : 2) && !(lv >= 3 && X > 17 && X < 37 && Y > 30); if (lot) { if (lv === 1) GRAVEL(o, u, vv, X, Y); else { ASPH(o, u, vv, X, Y); if (Y > 16 && Y < 24.6 && X > 17 && X < 43 && ((X - 17.2) % 6.4) < 0.5) o.c = P.weiss; } } else if (Y > 13 && Y <= 15.4 && X > 3) PAVE(o, u, vv, X, Y); else if (lv >= 3 && X <= 15.4 && X > 13 && Y > 13 && Y < 37) PAVE(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  const wall = (o, u, vv, X, Y, Z) => { mPutz(P.creme, 3061)(o, u, vv, X, Y, 9); if (Z < 1.6) o.c = mulc(tc, 0.8); if (Z > wh - 1.6) { o.c = tc; o.sp = 0.3; } if (fl === 2 && Z > fh - 0.5 && Z < fh + 0.5) o.c = P.weiss; };
  walls(m, x0, y0, x1, y1, 0, wh, wall); flat(m, x0, y0, x1, y1, wh, 1, rKies(P.kies, 3062), mFlat(tc));
  const room = (f, pl, a, z, k) => { door(m, f, pl, a, 3.2, 7, { col: DC[k % 6], fr: P.weiss, step: 0, z }); win(m, f, pl, a + 4.2, z + 2.6, 3.2, 3.8, { fr: P.weiss, sill: 0, bars: 1, lit: hash(k, lv, 3063) < 0.55 ? 1 : 0.12, glow: hash(k, 7, 3064) < 0.3 ? P.kalt : P.warm, light: k % 3 === 0 ? 0.5 : 0 }); if (f === 'y') Q(m, 'y', pl + 0.5, a + 1, a + 2.2, z + 7.3, z + 8.3, o => { o.c = P.warm; o.e = E(P.warm, 1.8); o.bias = 0.5; }); };
  for (let f = 0; f < fl; f++) for (let k = 0; k < 4; k++) room('y', y1, x0 + 1.4 + k * 8, f * fh, k + f * 4);
  if (fl === 2) {   // Laubengang + Treppe
    m.box(x0, y1, fh - 0.6, x1 - 8, y1 + 2.6, fh, (o) => { o.c = P.betonD; }, mFlat(P.beton)); for (let px = x0 + 0.4; px <= x1 - 8; px += 3.9) m.tube([px, y1 + 2.4, 0], [px, y1 + 2.4, fh + 3], 0.3, o => { o.c = P.weiss; });
    m.tube([x0, y1 + 2.5, fh + 3], [x1 - 8, y1 + 2.5, fh + 3], 0.3, o => { o.c = tc; }); m.tube([x0, y1 + 2.5, fh + 1.6], [x1 - 8, y1 + 2.5, fh + 1.6], 0.2, o => { o.c = P.weiss; }); for (let k = 0; k < 8; k++) m.box(x1, y0 + 1 + k, 0, x1 + 2.6, y0 + 2 + k, (k + 1) * 1.1, mFlat(P.betonD), mFlat(P.beton)); }
  // Büro rechts (Rezeption) mit Glasfront
  const ox0 = 35, oy1 = 19; walls(m, ox0, y1, x1, oy1, 0, fh, wall); flat(m, ox0, y1 - 1, x1, oy1, fh, 1, rKies(P.kies, 3065), mFlat(tc)); vit(m, 'y', oy1, ox0 + 0.8, ox0 + 4.6, 2, 7.4, { mull: 99, light: 0.9, inner: (o, u, vv) => { if (vv < 2.6) { o.c = P.braun; o.e = E(P.braun, 0.3); } } }); door(m, 'y', oy1, ox0 + 5, 3.2, 7.2, { col: tc, fr: P.weiss, glass: 2, step: 0 });
  if (neo) Q(m, 'y', oy1 + 0.5, ox0 + 0.6, x1 - 0.6, 7.6, 8.8, (o, u, vv) => { o.c = P.schwarz; o.bias = 0.4; if (vv > 0.3 && vv < 1 && (u % 1.4) > 0.4 && u > 0.6 && u < 7.2) { o.c = P.nRot; o.e = E(P.nRot, 2); } });
  // Seitenflügel links (ab 3), Türen zum Hof
  if (lv >= 3) { const a1 = 13, b1 = 36; walls(m, x0, y1, a1, b1, 0, fh, wall); flat(m, x0, y1 - 1, a1, b1, fh, 1, rKies(P.kies, 3066), mFlat(tc)); for (let k = 0; k < 3; k++) { const a = y1 + 1.6 + k * 7.2; door(m, 'x', a1, a + 3.6, 3.2, 7, { col: DC[(k + 4) % 6], fr: P.weiss, step: 0 }); win(m, 'x', a1, a, 2.8, 2.8, 3.8, { fr: P.weiss, sill: 0, bars: 1, lit: k === 1 ? 1 : 0.15 }); } win(m, 'y', b1, x0 + 2.6, 2.6, 3.6, 3.8, { fr: P.weiss, lit: 0.9 }); }
  // Dachschild SLEEPY OWL
  const b = sign(m, y1 - 1, 22, wh + 1, wh + 2.2, ['SLEEPY OWL'], { bg: neo ? lin('#1a1830') : P.weiss, fg: neo ? P.nPink : P.rot, glow: neo ? 1.9 : 0, rim: neo ? P.nCyan : tc, rimGlow: neo ? 1.4 : 0, lamp: neo ? P.nPink : null, lampK: 0.5 });
  // Straßenschild: Eule, MOTEL, VACANCY (ein Buchstabe flackert nicht mehr)
  const px = 31, py = 44; for (const q of [px - 8, px + 8]) m.tube([q, py - 0.6, 0], [q, py - 0.6, neo ? 32 : 18], 0.5, o => { o.c = P.anthr; o.sp = 0.3; });
  const bm = board(m, py, px, neo ? 24 : 12, ['MOTEL'], { bg: neo ? lin('#1a1830') : P.weiss, fg: neo ? P.nGelb : P.rot, glow: neo ? 2 : 0, rim: neo ? P.nPink : tc, rimGlow: neo ? 1.5 : 0 });
  if (neo) { const rows = textRows('VACANCY'), on = rows.map(r => r.slice(0, 12) + '   ' + r.slice(15)), off = rows.map(r => ' '.repeat(12) + r.slice(12, 15) + ' '.repeat(r.length - 15)), vx = px - 14;
    Q(m, 'y', py, vx - 2, vx + 28, 15, 23, (o, u, vv) => { const e = u < 0.9 || u > 29.1 || vv < 0.9 || vv > 7.1; o.c = e ? P.nCyan : lin('#1a1830'); if (e) o.e = E(P.nCyan, 1); o.bias = 0.35; }); pixText(m, py, vx, 17, on, P.nRot, 2.2); pixText(m, py, vx, 17, off, lin('#5a2630'), 0);
    bitmap(m, 'y', py, px - 4.5, 33, OWL, { b: { c: lin('#8a5a34'), e: E(P.nPink, 0.5) }, y: { c: P.nGelb, e: E(P.nGelb, 2.6) }, k: { c: P.schwarz }, o: { c: P.orange, e: E(P.orange, 1.2) }, w: { c: P.creme, e: E(P.warm, 0.6) }, t: { c: P.orange } }, 1, 0.5);
    Q(m, 'y', py - 1, px - 5.5, px + 5.5, 32, 44.5, o => { o.c = lin('#1a1830'); o.bias = 0.1; }); m.light(px, py + 3, 26, 50, P.nPink, 0.7, 'neon'); m.light(px, py + 2, 38, 30, P.nGelb, 0.4, 'neon'); }
  // Parkplatz, Eisautomat, Pool
  car(m, 19, 17, pick(v, [P.rot, P.himmel, P.senf, P.weiss]), 'y'); if (lv >= 2) { car(m, 31.6, 17, P.creme, 'y'); m.box(x1 - 12.6, y1, 0, x1 - 9.6, y1 + 2, 6.4, (o, u, vv, X, Y, Z, f) => { o.c = P.weiss; o.sp = 0.4; if (f === 'y' && vv > 3.4 && vv < 5.6 && u > 0.4 && u < 2.6) { o.c = P.himmel; o.e = E(P.kalt, 1.2); } }, mFlat(P.blech)); }
  if (lv >= 3) { const a0 = 19, a1 = 35, b0 = 32, b1 = 41; ring(m, a0, b0, a1, b1, 0, 1, mFlat(P.weiss)); m.top(a0 + 1, b0 + 1, a1 - 1, b1 - 1, 0.6, (o, u, vv, X, Y) => { o.c = mixc(lin('#2f9ab8'), lin('#8fe0ee'), 0.3 + 0.5 * fbm(X * 0.5, Y * 0.5, 3067, 2)); o.sp = 0.9; o.sh = 60; o.e = E(P.nCyan, 0.3); o.noH = true; }); m.light(27, 36.5, 3, 34, P.nCyan, 0.6, 'lamp');
    for (const lx of [20.5, 25]) { m.box(lx, 27.6, 0.6, lx + 3, 29, 1.2, mFlat(P.weiss), (o, u) => { o.c = (Math.floor(u * 1.4) % 2) ? P.gelb : P.weiss; }); } parasol(m, 31, 28.6, P.gelb); car(m, 25.2, 17, P.tuerkis, 'y'); }
  if (lv === 4) { palm(m, 16.6, 39, 11); palm(m, 38, 27.4, 10); neon(m, [[x0, y1 + 0.3, wh - 0.8], [x1, y1 + 0.3, wh - 0.8]], P.nPink, 0.3); neon(m, [[x1 + 0.3, y0, wh - 0.8], [x1 + 0.3, y1, wh - 0.8]], P.nPink, 0.3); car(m, 38, 17, P.rot, 'y'); }
  else if (lv >= 2) tub(m, 33, 20.4, 2);
  m.light(24, 17, 7, 50, P.warm, 0.6, 'lamp'); m.sign = { X: px, Y: py, Z: 28, c: 'pink' }; m.door = [(ox0 + 6.6) / 16, (oy1 + 3) / 16];
});

// ---------- Sportplatz „FOGWICK ROVERS“ (3×3): Bolzplatz + Hütte → Vereinsheim + Anzeigetafel → Tribüne + Flutlicht → 4 Masten, große Tribüne ----------
reg('sportsground', 3, 3, [44, 46, 62, 62], (m, v, lv) => {
  const W = 48, H = 48, px0 = 3, px1 = 45, py0 = 18, py1 = 45, tc = pick(v, [P.rot, P.blau, P.gruen, P.orange]), t2 = P.weiss, cxp = 24, cyp = (py0 + py1) / 2;
  const line = (X, Y) => { const inX = X >= px0 - 0.3 && X <= px1 + 0.3, inY = Y >= py0 - 0.3 && Y <= py1 + 0.3; if (!inX || !inY) return false; if (Math.abs(X - px0) < 0.4 || Math.abs(X - px1) < 0.4 || Math.abs(Y - py0) < 0.4 || Math.abs(Y - py1) < 0.4 || Math.abs(X - cxp) < 0.4) return true; if (Math.abs(Math.hypot(X - cxp, Y - cyp) - 4.6) < 0.4) return true;
    for (const gx of [px0, px1]) { const d = Math.abs(X - gx); if (Y > cyp - 7.4 && Y < cyp + 7.4 && (Math.abs(d - 7) < 0.4 || (d < 7 && (Math.abs(Y - cyp + 7) < 0.4 || Math.abs(Y - cyp - 7) < 0.4)))) return true; } return false; };
  ground(m, W, H, (o, u, vv, X, Y) => { if (Y > 14 && Y < 16.6) { GRAVEL(o, u, vv, X, Y); return; } const pit = X > px0 - 1.5 && X < px1 + 1.5 && Y > py0 - 1.2 && Y < py1 + 1.2; if (pit) { o.c = mulc((Math.floor((X - px0) / 4.2) % 2) ? lin('#4c9a36') : lin('#5cae40'), 0.94 + H2(X, Y, 3071) * 0.1); if (lv === 1 && fbm(X * 0.3, Y * 0.3, 3072, 2) > 0.66) o.c = mixc(o.c, P.erde2, 0.5); if (line(X, Y)) o.c = lv === 1 ? mixc(o.c, P.weiss, 0.6) : P.weiss; } else LAWN(o, u, vv, X, Y); });
  // Tore mit Netz, Eckfahnen
  for (const [gx, s] of [[px0, -1], [px1, 1]]) { const wm = o => { o.c = P.weiss; o.sp = 0.3; }; for (const gy of [cyp - 3.2, cyp + 3.2]) { m.tube([gx, gy, 0], [gx, gy, 4.6], 0.3, wm); m.tube([gx, gy, 4.6], [gx + s * 2.2, gy, 0], 0.2, wm); } m.tube([gx, cyp - 3.2, 4.6], [gx, cyp + 3.2, 4.6], 0.3, wm); m.wallX(gx + s * 1.1, cyp - 3.2, cyp + 3.2, 0.5, 3.6, (o, u, vv) => { if ((u % 1) >= 0.5 && (vv % 1) >= 0.5) { o.skip = true; return; } o.c = P.weiss; o.noH = true; }); }
  for (const [fx, fy] of [[px0, py0], [px1, py0], [px0, py1], [px1, py1]]) { m.tube([fx, fy, 0], [fx, fy, 3.6], 0.2, o => { o.c = P.weiss; }); m.box(fx, fy - 0.2, 2.6, fx + 1.4, fy + 0.2, 3.6, mFlat(tc)); }
  m.ell(cxp + 1.2, cyp + 0.8, 0.9, 0.7, 0.7, 0.7, (o, t, p) => { o.c = (Math.floor(t * 2) + Math.floor(p * 2)) % 2 ? P.weiss : P.schwarz; o.sp = 0.3; });
  // Vereinsheim hinten: Hütte (1) → Haus mit Veranda (2+)
  const hx0 = lv === 1 ? 18 : lv === 2 ? 12 : 22, hx1 = lv === 1 ? 30 : lv === 2 ? 36 : 44, hy0 = 3, hy1 = 12, wh = lv === 1 ? 8 : 10, hc = (hx0 + hx1) / 2;
  const wall = lv === 1 ? (o, u, vv) => planks(o, u, vv, 3073, false) : (o, u, vv, X, Y, Z) => { mSiding(P.weiss, 3074, 1.6)(o, u, vv); if (Z < 1.4) { o.c = P.steinD; o.dn = null; } if (Z > wh - 1.6) { o.c = tc; o.dn = null; } };
  walls(m, hx0, hy0, hx1, hy1, 0, wh, wall); m.roofX(hx0, hy0, hx1, hy1, wh, lv === 1 ? 3.6 : 4.6, 1.4, rTiles(TILES[lv === 1 ? 1 : 2], 3075), wall);
  door(m, 'y', hy1, hc - 1.8, 3.6, 7, { col: tc, fr: P.weiss, step: 0, glass: lv >= 2 ? 1 : 0 }); win(m, 'y', hy1, hc - 7.6, 3, 4, 3.8, { fr: P.weiss, lit: 1, light: 0.5 }); if (lv >= 2) { win(m, 'y', hy1, hc + 3.8, 3, 4, 3.8, { fr: P.weiss, lit: 0.8 }); win(m, 'y', hy1, hc + 8.6, 3, 2.6, 3.8, { fr: P.weiss, lit: 0.3 }); awning(m, 'y', hy1, hx0 + 0.6, hx1 - 0.6, wh - 0.4, 3.6, 1.4, tc, t2, 2); for (const q of [hx0 + 1, hx1 - 1]) m.tube([q, hy1 + 3.4, 0], [q, hy1 + 3.4, wh - 1.8], 0.3, o => { o.c = P.weiss; }); }
  win(m, 'x', hx1, hy0 + 2.6, 3, 3.4, 3.8, { fr: P.weiss, lit: 0.7 });
  const b = sign(m, 8, hc, wh + (lv === 1 ? 3.4 : 4.4), wh + (lv === 1 ? 4.6 : 5.8), ['FOGWICK', 'ROVERS'], { bg: lv >= 2 ? tc : P.creme, fg: lv >= 2 ? [P.weiss, P.nGelb] : P.braunD, glow: lv >= 3 ? 1.1 : 0, rim: lv >= 2 ? P.weiss : P.braun, post: P.anthr });
  // Anzeigetafel (ab 2), Auswechselbänke
  if (lv >= 2) { const sx = lv === 2 ? 40.4 : 10, sy2 = lv === 2 ? 13 : 5, sz2 = lv === 2 ? 8 : (lv === 4 ? 17.5 : 15.5); for (const q of [sx - 2.6, sx + 2.6]) m.tube([q, sy2 - 0.6, lv === 2 ? 0 : sz2 - 3], [q, sy2 - 0.6, sz2 + 1], 0.35, mFlat(P.anthr)); Q(m, 'y', sy2, sx - 4, sx + 4, sz2, sz2 + 6, (o, u, vv) => { o.c = u < 0.5 || u > 7.5 || vv < 0.5 || vv > 5.5 ? P.weiss : P.schwarz; o.bias = 0.35; }); pixText(m, sy2, sx - 3, sz2 + 1, textRows('2-1'), P.nGelb, lv >= 3 ? 2 : 0.8);
    for (const bx of [14, 29]) { m.box(bx, 16.2, 0, bx + 5, 17.4, 1.2, mFlat(tc)); m.box(bx, 16, 1.2, bx + 5, 16.4, 3, mFlat(P.weiss)); } }
  // Tribüne hinten links (ab 3): Stufen mit Sitzreihen, Blechdach auf Pfosten
  if (lv >= 3) { const sx0 = 3, sx1 = lv === 4 ? 20.4 : 17, n = lv === 4 ? 5 : 4; for (let k = 0; k < n; k++) { const ya = 13.4 - (k + 1) * 2, z = (k + 1) * 1.8; m.box(sx0, ya, 0, sx1, ya + 2, z, o => { o.c = P.betonD; }, (o, u, vv) => { o.c = vv < 1.1 ? ((Math.floor(u / 1.4) % 5 === 4) ? P.beton : (k % 2 ? tc : t2)) : P.beton; }); }
    const rz = n * 1.8 + 7; for (const q of [sx0 + 0.4, (sx0 + sx1) / 2, sx1 - 0.4]) m.tube([q, 13.2 - n * 2, n * 1.8], [q, 13.2 - n * 2, rz], 0.35, o => { o.c = P.weiss; }); for (const q of [sx0 + 0.4, sx1 - 0.4]) m.tube([q, 13, 0], [q, 13, rz - 1.6], 0.3, o => { o.c = P.weiss; });
    for (let Y = 13.2 - n * 2 - 0.6; Y <= 14.2; Y += m.h5) for (let X = sx0 - 0.6; X <= sx1 + 0.6; X += m.h5) { const o = m.reset(); rBlech(tc, 3076)(o, Y, X); o.bias = 0.3; o.noH = true; m.put(X, Y, rz - (Y - 3) * 0.16, 0, 0.16, 1); }
    floodlight(m, 1.6, 16, 26, 1.5); floodlight(m, 46.4, 16, 26, 1.5); }
  if (lv === 4) { floodlight(m, 1.6, 46.6, 22, 1.4); floodlight(m, 46.4, 46.6, 22, 1.4); flag(m, hx1 - 2, hy0 + 2, wh + 16, tc, t2); }
  else if (lv === 1) { bench(m, 33, 13, 'x', P.braun); }
  if (lv >= 2) bike(m, hx0 - 5.4 > 2 ? hx0 - 5.4 : 3, 12.6, tc);
  m.light(hc, hy1 + 4, 7, 44, P.warm, 0.7, 'lamp'); m.sign = { X: hc, Y: 8, Z: b.z1 - 3, c: 'white' }; m.door = [hc / 16, (hy1 + 3) / 16];
});
// =====================================================================================================
// Block 3: Waschstraße, Mehrfamilienhaus, Bücherei, Kapelle, Tierarzt, Diner, Comic-Laden
// =====================================================================================================
// ---------- Waschstraße „BUBBLE TUNNEL CAR WASH“ (3×2): Handwäsche → Bürstenanlage → Tunnel → Neon-Schaumshow ----------
reg('carwash', 3, 2, [46, 48, 56, 60], (m, v, lv) => {
  const W = 48, H = 32, tun = lv >= 3, x0 = tun ? 6 : 14, x1 = tun ? 40 : 34, y0 = 5, y1 = 16, wh = 11, bc = pick(v, [P.tuerkis, P.blau, P.nPink, P.tuerkisD]), BR = [P.blau, P.rot, P.gelb, P.tuerkis];
  ground(m, W, H, (o, u, vv, X, Y) => { ASPH(o, u, vv, X, Y); if (Y > 6 && Y < 15.4 && X > x0 - 3) { gBeton(4001)(o, u, vv, X, Y); o.sp = 0.5; if (fbm(X * 0.4, Y * 0.4, 4002, 2) > 0.55) { o.c = mulc(o.c, 0.85); o.sp = 0.8; } } if (Y < 4 || X < 2.4) LAWN(o, u, vv, X, Y); if (Y > 20 && Y < 20.6 && X > 4 && X < 44 && (X % 5) < 3) o.c = P.gelb; });
  const bubble = (x, y, z, r, c) => m.ell(x, y, z, r, r, r, (o, t, p) => { o.c = mixc(c, [1, 1, 1], p < 0.9 && t > 0.6 && t < 2 ? 0.85 : 0.35); o.sp = 0.9; o.sh = 60; o.e = E(c, lv === 4 ? 1.1 : 0.25); });
  const brush = (x, y, k) => m.cyl(x, y, 1.5, 0.6, 8, (o, u, vv) => { const c = BR[k % 4]; o.c = mulc((Math.floor(u * 0.9 + vv * 0.7) % 2) ? c : mixc(c, [1, 1, 1], 0.45), 0.9 + KORN(u * 2, vv * 2, 4003) * 0.2); o.dn = [Math.sin(u * 3) * 0.4, Math.cos(u * 3) * 0.4, 0]; });
  if (!tun) {   // offene Waschbox: Pfosten + Dach, hinten Wand
    walls(m, x0, y0, x1, y0 + 1, 0, wh - 1, (o, u, vv, X, Y, Z) => { mBlech(P.weiss, 4004)(o, u, vv, X, Y, Z, 'y'); if (Z > 4 && Z < 5.4) { o.c = bc; o.sp = 0.3; } });
    m.top(x0, y0, x1, y0 + 1, wh - 1, mFlat(bc)); m.box(x1 - 1, y0, 0, x1, y1 - 3, 6, (o, u, vv) => { o.c = vv > 4.6 ? bc : P.weiss; o.sp = 0.3; }, mFlat(bc)); m.box(x0, y0, 0, x0 + 1, y1 - 3, 6, (o, u, vv) => { o.c = vv > 4.6 ? bc : P.weiss; o.sp = 0.3; }, mFlat(bc));
    car(m, 20, 9.6, pick(v, [P.rot, P.senf, P.weiss, P.koralle]), 'x'); for (const [fx, fy, fz] of [[21, 10.4, 4.6], [23.4, 11.6, 4.9], [25.4, 10.6, 4.4], [22.4, 12.6, 3], [19.6, 12.4, 2.4]]) m.ell(fx, fy, fz, 1, 1, 0.8, o => { o.c = P.weiss; o.sp = 0.3; });
    if (lv === 2) { for (const gx of [18.4, 28.4]) { m.box(gx, y0 + 2, 0, gx + 1.2, y1 - 1.5, 0.8, mFlat(P.gelb)); m.tube([gx + 0.6, y0 + 2.4, 0], [gx + 0.6, y0 + 2.4, 9.4], 0.45, o => { o.c = P.gelb; o.sp = 0.4; }); m.tube([gx + 0.6, y1 - 1.8, 0], [gx + 0.6, y1 - 1.8, 9.4], 0.45, o => { o.c = P.gelb; o.sp = 0.4; }); m.tube([gx + 0.6, y0 + 2.4, 9.4], [gx + 0.6, y1 - 1.8, 9.4], 0.45, o => { o.c = P.gelb; }); } brush(19, y1 - 1.4, 0); brush(29, y1 - 1.4, 1); brush(19, y0 + 2.6, 2); }
    else { m.cyl(x1 - 3, y1 - 2, 1, 0, 2, o => { o.c = P.blau; o.sp = 0.3; }, o => { o.c = P.weiss; }); m.tube([x0 + 2, y0 + 1.6, 6], [x0 + 2, y0 + 1.6, 7.4], 1.2, o => { o.c = P.rot; }); }
  } else {   // Tunnel: lange Halle, vorne Glas mit Bürsten, rechts die Ausfahrt
    const wall = (o, u, vv, X, Y, Z, f) => { mBlech(P.weiss, 4006)(o, u, vv, X, Y, Z, f); if (Z < 1.6) o.c = P.betonD; if (Z > wh - 2.6) { o.c = Z > wh - 1.8 && Z < wh - 1.1 ? P.weiss : bc; o.sp = 0.3; } };
    walls(m, x0, y0, x1, y1, 0, wh, wall); flat(m, x0, y0, x1, y1, wh, 1, rBlech(P.blech, 4007), mFlat(bc));
    vit(m, 'y', y1, x0 + 2, x1 - 2, 2, 8, { mull: 8, glow: lv === 4 ? P.nCyan : P.kalt, lit: 0.9, light: 0.8, inner: (o, u, vv) => { const k = (u % 5.6) - 2.8, s = Math.floor(u / 5.6); if (Math.abs(k) < 1.7 && vv < 5.4) { const c = BR[s % 4]; o.c = (Math.floor(u * 1.2 + vv * 0.8) % 2) ? c : mixc(c, [1, 1, 1], 0.5); o.e = E(o.c, lv === 4 ? 0.9 : 0.45); } else if (hash(Math.floor(u * 1.5), Math.floor(vv * 1.5), 4008) > 0.8) { o.c = P.weiss; o.e = E(P.weiss, 0.6); } } });
    Q(m, 'x', x1 + 0.2, y0 + 2, y1 - 2, 0, 8.4, (o, u, vv) => { o.bias = 0.25; const e = u < 0.6 || u > 6.4 || vv > 7.8; if (e) { o.c = lv === 4 ? P.nPink : P.gelb; if (lv === 4) o.e = E(P.nPink, 1.6); return; } o.c = vv > 5.6 ? mulc((Math.floor(u * 1.2) % 2) ? bc : P.weiss, 0.9) : lin('#14181e'); if (vv <= 5.6) o.e = E(lv === 4 ? P.nCyan : P.kalt, 0.25); });
    car(m, x1 - 1.6, 8.8, pick(v, [P.rot, P.senf, P.weiss, P.koralle]), 'x'); m.steam.push([x1 + 3, 10.5, 5]);
    for (const [bx, bz, r, c] of [[12, wh + 3, 2.2, P.nCyan], [15.4, wh + 5.6, 1.4, P.weiss], [10, wh + 6.4, 1, P.nPink]]) bubble(bx, 9, bz, r, c);
    if (lv === 4) { for (const [bx, bz, r, c] of [[35, wh + 3.4, 2.6, P.nPink], [31.6, wh + 6.4, 1.6, P.nCyan], [37.4, wh + 7.4, 1.1, P.weiss], [13.4, wh + 9, 0.8, P.nGelb]]) bubble(bx, 9, bz, r, c); neon(m, [[x0, y1 + 0.3, wh - 3], [x1, y1 + 0.3, wh - 3]], P.nCyan, 0.3); neon(m, [[x1 + 0.3, y0, wh - 3], [x1 + 0.3, y1, wh - 3]], P.nPink, 0.3); m.light(24, 9, wh + 5, 50, P.nCyan, 0.5, 'neon'); }
  }
  // Schild
  const sop = { bg: lin('#12283a'), fg: [P.nCyan, P.nPink], glow: lv >= 3 ? 1.8 : lv === 2 ? 0.9 : 0.3, rim: lv >= 2 ? P.weiss : null, rimGlow: lv >= 3 ? 0.8 : 0, lamp: lv >= 2 ? P.nCyan : null, lampK: 0.5 };
  const b = tun ? sign(m, y1 - 1, 24, wh + 1, wh + 2.2, ['BUBBLE', 'TUNNEL'], sop) : sign(m, y0 + 1, 24, wh - 1, wh, ['CAR WASH'], sop);
  if (tun) { const cb = board(m, 30, 19, 2, ['CAR WASH'], { bg: P.weiss, fg: bc === P.nPink ? P.blau : P.rot, rim: bc, glow: lv === 4 ? 0.8 : 0.3 }); for (const px of [cb.x0 + 2, cb.x1 - 2]) m.tube([px, 29.4, 0], [px, 29.4, 3], 0.35, mFlat(P.anthr)); if (lv === 4) { for (const k of [0, 1, 2]) { const ax = cb.x1 + 2.5 + k * 2.4; neon(m, [[ax, 30, 4.4], [ax + 1.4, 30, 6], [ax, 30, 7.6]], P.nGelb, 0.3); } } }
  // Hof: Eimer, Staubsauger-Säulen, Reifen, wartendes Auto
  m.cyl(4.6, 22.6, 0.9, 0, 1.6, o => { o.c = P.rot; }, o => { o.c = lin('#7fc8d8'); o.sp = 0.8; }); if (lv >= 2) { for (const vx of [40, 44]) { m.box(vx - 0.9, 22, 0, vx + 0.9, 23.6, 5.4, (o, u, vv) => { o.c = vv > 3.6 ? bc : P.blech; o.sp = 0.5; }, mFlat(P.blechD)); m.poly([[vx, 23.6, 4], [vx + 0.8, 24.8, 2.4], [vx, 25.4, 0.6]], 0.3, mFlat(P.schwarz)); } }
  if (lv >= 3) { car(m, 32, 22.6, P.himmel, 'x'); lampGlobe(m, 45, 28.6, 9, P.kalt); for (let k = 0; k < 2; k++) wheel(m, 'y', 3.4 + k * 0.4, 12 + k * 1.4, 1.1, 1.1, 0.5, P.blechD); }
  if (lv === 4) { car(m, 34, 27, P.koralle, 'x'); tub(m, 45, 22.6, 4); }
  m.light(24, 18, 8, 50, P.kalt, 0.7, 'lamp'); m.sign = { X: 24, Y: tun ? y1 : y0 + 1, Z: b.z1 - 3, c: 'cyan' };
});

// ---------- Mehrfamilienhaus „MAPLE COURT“ (2×2): 2 Stockwerke → 3 + Balkone → Vordach, Ahorn, Räder → 4 Stockwerke, Dachgarten ----------
reg('apartments', 2, 2, [60, 70, 70, 80], (m, v, lv) => {
  const W = 32, H = 32, x0 = 4, x1 = 28, y0 = 4, y1 = 17, fl = [2, 3, 3, 4][lv - 1], fh = 9, wh = fl * fh + 1, kc = pick(v, [P.klinker, P.klinkerG, P.klinker2, P.klinkerG2]), kc2 = pick(v, [P.klinker2, P.klinkerG2, P.klinker, P.klinkerG]), bc = pick(v, [P.creme, P.zGruen, P.senf, P.tuerkis]), AW = [P.orange, P.zGruen, P.rot, P.blau, P.senf, P.tuerkis];
  ground(m, W, H, (o, u, vv, X, Y) => { if (Y > 17.5 && Math.abs(X - 16) < 2.6) PAVE(o, u, vv, X, Y); else if (Y > 28.5) PAVE(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  const wall = (o, u, vv, X, Y, Z) => { mKlinker(kc, kc2, 4011)(o, u, vv); const k = (Z - 1) % fh; if (Z > 1 && k < 0.8) o.c = mulc(P.beton, 0.96); if (Z < 1.6) o.c = P.betonD; if (X > 14 && X < 18 && Y > y1 - 0.2) { o.c = mulc(P.creme, 0.95 + hash(Math.floor(u), Math.floor(vv * 2), 4012) * 0.06); } };
  walls(m, x0, y0, x1, y1, 0, wh, wall); flat(m, x0, y0, x1, y1, wh, 1.2, rKies(P.kies2, 4013), mFlat(P.beton));
  // Treppenhaus in der Mitte: Tür + Glasband, links und rechts je ein Fenster und ab Stufe 2 ein Balkon je Wohnung
  door(m, 'y', y1, 14.2, 3.6, 7.4, { col: bc, fr: P.weiss, glass: 2, stepC: P.beton });
  for (let f = 1; f < fl; f++) Q(m, 'y', y1 + 0.25, 14.6, 17.4, f * fh + 2.6, f * fh + 7.4, (o, u, vv) => { o.bias = 0.2; const e = u < 0.5 || u > 2.3 || (vv % 1.6) < 0.4; o.c = e ? P.weiss : P.glas; if (!e) { o.sp = 0.9; o.e = E(P.warm, 0.5); } });
  for (let f = 0; f < fl; f++) for (const s of [0, 1]) { const z = f * fh + 3.2, wx = s ? 19.6 : 5.6, k = f * 2 + s, lit = hash(k, v + 3, 4014) < 0.62 ? 1 : 0.12, glow = hash(k, 5, 4015) < 0.25 ? P.kalt : P.warm;
    win(m, 'y', y1, wx, z, 3, 4.4, { fr: P.weiss, lit, glow, bars: 1, sill: lv >= 2 && f > 0 ? 0 : undefined, light: lit === 1 && k % 3 === 0 ? 0.5 : 0 }); win(m, 'y', y1, wx + 4, z, 2.6, 4.4, { fr: P.weiss, lit: lit * 0.8, glow, bars: 0, sill: 0, inner: (o, u) => { if (u < 1.4) { o.c = AW[(k + 2) % 6]; o.e = E(o.c, 0.3 * lit); } } });
    if (lv >= 2 && f > 0) { const bz = f * fh + 1; m.box(wx - 0.6, y1, bz, wx + 7.4, y1 + 2.6, bz + 0.6, mFlat(P.betonD), mFlat(P.beton)); m.wallY(y1 + 2.6, wx - 0.6, wx + 7.4, bz + 0.6, bz + 2.8, (o, u, vv) => { o.c = (lv >= 3) ? mulc(AW[k % 6], vv > 1.8 ? 1.15 : 1) : ((u % 1) < 0.5 || vv > 1.8 ? P.weiss : (o.skip = true, P.weiss)); o.bias = 0.2; }); m.wallX(wx + 7.4, y1, y1 + 2.6, bz + 0.6, bz + 2.8, o => { o.c = lv >= 3 ? mulc(AW[k % 6], 0.9) : P.weiss; });
      if (hash(k, 9, 4016) < 0.5) m.ell(wx + 0.8, y1 + 1.6, bz + 2.4, 0.9, 0.9, 1.1, (o, t, p) => { o.c = p < 1 ? pick(k, [P.rot, P.rosa, P.gelb]) : P.laub; }); } }
  for (let f = 0; f < fl; f++) for (const a of [y0 + 2.4, y0 + 8]) win(m, 'x', x1, a, f * fh + 3.2, 3, 4.4, { fr: P.weiss, lit: hash(f, Math.round(a), 4017) < 0.55 ? 1 : 0.12, bars: 1 });
  if (lv >= 3) { m.box(12.6, y1, 8.2, 19.4, y1 + 3.6, 9, (o, u, vv) => { o.c = vv > 0.4 ? bc : P.weiss; }, mFlat(bc)); for (const px of [13, 19]) m.tube([px, y1 + 3.3, 0], [px, y1 + 3.3, 8.2], 0.3, o => { o.c = P.weiss; }); Q(m, 'y', y1 + 0.5, 12.4, 13.6, 8, 9.2, o => { o.c = P.warm; o.e = E(P.warm, 2); o.bias = 0.5; }); dish(m, x1 - 4, y0 + 3, wh + 1.2); }
  // Dachschild
  const b = sign(m, y1 - 1, 16, wh + 1.2, wh + 2.4, ['MAPLE', 'COURT'], { bg: lin('#3a2418'), fg: [P.orange, P.creme], glow: lv >= 3 ? 1.2 : lv === 2 ? 0.5 : 0, rim: lv >= 2 ? P.orange : null, lamp: lv >= 3 ? P.orange : null, lampK: 0.4 });
  if (lv === 4) { antenna(m, x0 + 4, y0 + 4, wh + 1.2, 10); m.box(x1 - 9, y0 + 1.4, wh, x1 - 1.4, y0 + 3.4, wh + 2.6, (o, u, vv, X, Y, Z) => { const n = KORN(X * 2 + Y * 2, Z * 2, 4019); o.c = mulc(n > 0.55 ? P.hecke2 : P.hecke, 0.75 + n * 0.5); if (n > 0.9) o.c = P.rosa; }); parasol(m, x1 - 12, y0 + 5, P.orange); }
  // Hof: Ahorn (orange-rot), Briefkästen, Räder, Wäschespinne
  if (lv >= 2) tree(m, 7, 24.5, lv >= 3 ? 0.74 : 0.6, P.orange, lin('#c8482a'), P.senf, 4020); else { m.tube([7, 24.5, 0], [7, 24.5, 5], 0.3, o => { o.c = C.bark; }); m.ell(7, 24.5, 6, 2, 2, 2.2, o => { o.c = P.orange; }); }
  m.box(19.6, 19.4, 2.4, 23.2, 20.2, 5, (o, u, vv) => { o.c = (u % 1.2) < 0.25 || vv < 0.3 ? P.blechD : P.blech; o.sp = 0.5; if (vv > 1.6 && vv < 2 && (u % 1.2) > 0.4) o.c = P.schwarz; }, mFlat(P.blechD)); for (const px of [20, 22.8]) m.tube([px, 19.8, 0], [px, 19.8, 2.4], 0.25, mFlat(P.anthr));
  bin(m, 27, 21, P.zGruen); if (lv >= 2) { bike(m, 22, 25.4, P.rot); hedge(m, 0.8, 28.8, 12.6, 30.4, 2.4, 4021); hedge(m, 19.4, 28.8, 31.2, 30.4, 2.4, 4022); }
  if (lv >= 3) { bike(m, 22.6, 27, P.blau); bench(m, 11, 26.6, 'x', P.zGruen); lampGlobe(m, 13, 20.4, 8, P.warm); }
  if (lv === 4) { skateb(m, 18.4, 23, P.nPink, 'x'); flowers(m, 5, 18.2, 12, 19.8, [P.rot, P.gelb, P.weiss], 4023); }
  m.light(16, y1 + 4, 7, 40, P.warm, 0.7, 'lamp'); m.sign = { X: 16, Y: y1, Z: b.z1 - 3, c: 'warm' };
});

// ---------- Bücherei „LANTERN LIBRARY“ (2×2): Bücherbus → Backsteinhaus → Lesesaal → Archiv-Anbau, große Laterne ----------
reg('library', 2, 2, [44, 60, 70, 74], (m, v, lv) => {
  const W = 32, H = 32, GRN = lin('#1f4a3a'), gl = lin('#b8ffb0'), x0 = lv >= 3 ? 4 : 6, x1 = lv === 4 ? 23 : lv === 3 ? 28 : 26, y0 = 4, y1 = 15, wh = lv >= 3 ? 19 : 11, rise = 5, cx = (x0 + x1) / 2;
  ground(m, W, H, (o, u, vv, X, Y) => { if (lv === 1 ? Y > 17 : (Y > 15.5 && Math.abs(X - cx) < 3) || Y > 27.5) PAVE(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  const lantern = (x, y, z, s) => { m.box(x - s, y - s, z, x + s, y + s, z + s * 2.6, (o, u, vv) => { const f = u < 0.5 || u > s * 2 - 0.5 || vv < 0.5 || vv > s * 2.6 - 0.5; o.c = f ? GRN : lin('#ffe9a8'); if (!f) o.e = E(P.warm, 2.6); }, mFlat(GRN)); m.hip(x - s, y - s, x + s, y + s, z + s * 2.6, s * 1.2, 0.5, o => { o.c = GRN; o.sp = 0.3; }); m.light(x, y + s + 1, z + s, 36 + s * 8, P.warm, 0.8, 'lamp'); };
  let b;
  if (lv === 1) {   // Bücherbus mit Markise und Regal davor; Schild auf Pfosten
    const bx = 5, by = 8; m.box(bx, by, 1.2, bx + 20, by + 6, 9, (o, u, vv, X, Y, Z, f) => { o.c = vv > 5 ? P.creme : vv > 4.4 ? P.gold : GRN; o.sp = 0.4; o.sh = 30; if (f === 'y' && vv > 5.4 && vv < 7.2 && ((u % 4) > 0.8) && u > 1 && u < 14) { o.c = P.glasT; o.sp = 0.9; o.e = E(P.warm, 0.7); } if (f === 'x' && vv > 4.6 && vv < 7.2 && u > 0.6 && u < 5.4) { o.c = P.glasT; o.sp = 0.9; } if (f === 'y' && u > 15 && u < 18.4 && vv < 6.6 && vv > 0.4) { o.c = lin('#3a2a1a'); o.e = E(P.warm, 0.8); } }, o => { o.c = P.creme; o.sp = 0.3; });
    wheel(m, 'y', bx + 4, by + 6, 1.4, 1.4, 0.6, P.chrom); wheel(m, 'y', bx + 13, by + 6, 1.4, 1.4, 0.6, P.chrom); awning(m, 'y', by + 6, bx + 1, bx + 14, 9, 4, 1.4, GRN, P.creme, 2);
    m.box(7, 16.6, 0, 16, 18, 5, (o, u, vv) => { if ((vv % 1.7) < 0.4 || u < 0.4 || u > 8.6) { o.c = P.braun; return; } o.c = pick(Math.floor(u / 0.7) * 3 + Math.floor(vv / 1.7), [P.rot, P.blau, P.gruen, P.senf, P.creme, P.flieder, P.braunD]); }, mFlat(P.braun)); bench(m, 19, 20, 'x', GRN);
    b = sign(m, 5, 16, 0, 11, ['LANTERN', 'LIBRARY'], { bg: P.creme, fg: [GRN, P.braunD], rim: GRN, post: P.braunD });
  } else {
    const kc = pick(v, [P.klinker, P.klinkerG, P.klinker2, P.klinker]), wall = (o, u, vv, X, Y, Z) => { mKlinker(kc, mulc(kc, 0.82), 4031)(o, u, vv); if (Z < 2) stoneBlocks(o, u, vv, X, Y, 99, 4032, 4, 2, P.stein, P.steinD); if (Z > wh - 1.4) { o.c = P.creme; } if (lv >= 3 && Z > 9.6 && Z < 10.6) o.c = P.creme; };
    walls(m, x0, y0, x1, y1, 0, wh, wall); m.hip(x0, y0, x1, y1, wh, rise, 1.2, rTiles(TILES[3], 4033));
    door(m, 'y', y1, cx - 2.4, 4.8, 8.6, { col: GRN, fr: P.creme, arch: 1, dbl: 1, glass: 1, stepC: P.stein });
    const lw = (wx, z, h, k) => win(m, 'y', y1, wx, z, 3.6, h, { fr: P.creme, arch: 1, bars: 1, lit: 1, glow: P.warm, sill: P.stein, light: k ? 0.5 : 0, inner: (o, u, vv) => { if (vv < 2.2 && Math.abs(u - 1.8) < 0.9 && vv > 0.9) { o.c = gl; o.e = E(P.nGruen, 1.5); } else if (vv > 2.4 && vv < h - 2 && (vv % 1.6) > 0.5) { o.c = pick(Math.floor(u * 1.6) + Math.floor(vv / 1.6) * 3, [P.rot, P.blau, P.braun, P.senf, P.gruen]); o.e = E(o.c, 0.3); } } });
    for (let wx = cx - 8.4; wx > x0 + 1; wx -= 5.6) lw(wx, 3, lv >= 3 ? 6 : 6, wx === cx - 8.4); for (let wx = cx + 4.8; wx + 3.6 < x1 - 1; wx += 5.6) lw(wx, 3, 6, wx === cx + 4.8);
    if (lv >= 3) { win(m, 'y', y1, cx - 3.2, 11.6, 6.4, 6, { fr: P.creme, arch: 1, bars: 2, lit: 1, glow: P.warm, sill: P.stein, light: 0.6 }); for (const wx of [cx - 9, cx + 5.4]) if (wx > x0 + 1 && wx + 3.6 < x1 - 0.6) lw(wx, 12, 5, 0); win(m, 'x', x1, y0 + 3.6, 12, 3.6, 5, { fr: P.creme, arch: 1, lit: 0.9 }); }
    win(m, 'x', x1, y0 + 3.6, 3, 3.6, 6, { fr: P.creme, arch: 1, bars: 1, lit: 0.9 });
    lantern(cx, (y0 + y1) / 2, wh + rise - 1.4, lv === 4 ? 1.9 : lv === 3 ? 1.5 : 1.2);
    for (const px of [cx - 3.6, cx + 3.6]) { m.tube([px, y1 + 1.2, 0], [px, y1 + 1.2, 6], 0.3, o => { o.c = GRN; }); m.box(px - 0.7, y1 + 0.5, 6, px + 0.7, y1 + 1.9, 8, (o, u, vv) => { const f = u < 0.4 || u > 1 || vv < 0.4 || vv > 1.6; o.c = f ? GRN : lin('#ffe9a8'); if (!f) o.e = E(P.warm, 2.4); }, mFlat(GRN)); }
    b = sign(m, y1 - 1, lv === 4 ? 16 : cx, wh + 0.4, wh + 1.4, ['LANTERN', 'LIBRARY'], { bg: GRN, fg: [P.gold, P.creme], glow: lv >= 3 ? 1.1 : 0.4, rim: P.gold, post: GRN, lamp: lv >= 3 ? P.warm : null, lampK: 0.4 });
    if (lv === 4) {   // Archiv-Anbau rechts: niedriger, kleine Fenster, Kupferdach
      const a0 = x1, a1 = 30, b0 = 6, b1 = 14, ah = 12; walls(m, a0, b0, a1, b1, 0, ah, (o, u, vv, X, Y, Z) => { mKlinker(mulc(kc, 0.9), mulc(kc, 0.75), 4034)(o, u, vv); if (Z < 2) o.c = P.steinD; if (Z > ah - 1.2) o.c = P.creme; }); flat(m, a0, b0, a1, b1, ah, 1, (o, u, vv) => { o.c = mulc(P.kupfer, (u % 2.4) < 0.4 ? 0.8 : 1); o.sp = 0.4; }, mFlat(P.kupferD));
      for (const z of [3.4, 8]) { win(m, 'y', b1, a0 + 2, z, 2.6, 2.6, { fr: P.creme, lit: z > 5 ? 0.9 : 0.2, bars: 1, sill: 0 }); win(m, 'x', a1, b0 + 2.6, z, 2.6, 2.6, { fr: P.creme, lit: 0.5, bars: 1, sill: 0 }); } }
  }
  // Garten: Bänke, Fahrradständer, Bücherkiste, Laternen
  if (lv >= 2) { m.tube([3.4, 26.6, 0], [3.4, 26.6, 8], 0.4, o => { o.c = GRN; o.sp = 0.3; }); lantern(3.4, 26.6, 8, 1.3); bench(m, 4, 22.6, 'x', GRN); tub(m, x0 + 1.4, 17.6, 2); tub(m, x1 - 1.4, 17.6, 5); }
  if (lv >= 3) { bench(m, 21, 22.6, 'x', GRN); bike(m, 23, 19.4, P.rot); hedge(m, 0.8, 28.4, 12, 30.2, 2.4, 4035); hedge(m, 20, 28.4, 31.2, 30.2, 2.4, 4036); }
  if (lv === 4) { tree(m, 5.4, 6, 0.6, P.laub, P.laub2, P.laubH, 4037); crate(m, 12.6, 21.4, 0, 3, 2.4, 2, P.holzH, [P.rot, P.blau, P.senf, P.creme]); lampGlobe(m, 29, 26, 8, P.warm); }
  m.light(cx, 19, 7, 44, P.warm, 0.7, 'lamp'); m.sign = { X: b.xc, Y: lv === 1 ? 5 : y1, Z: b.z1 - 3, c: 'gold' };
});

// ---------- Kapelle „CHAPEL OF THE VALLEY“ (2×2): Holzkapelle → Turm + Glocke → Pfarrsaal + bunte Fenster → hoher Turmhelm, Garten ----------
reg('chapel', 2, 2, [52, 70, 70, 84], (m, v, lv) => {
  const W = 32, H = 32, x0 = lv >= 3 ? 10 : 6, x1 = 22, y0 = 5, y1 = 17, wh = 12, rise = 7, ym = (y0 + y1) / 2, rc = TILES[pick(v, [2, 1, 3, 2])], GL = [P.nPink, P.nCyan, P.nGelb, P.nLila, P.nGruen], DR = lin('#6a2a22');
  ground(m, W, H, (o, u, vv, X, Y) => { if (X > 22 && Math.abs(Y - ym) < 2.2) GRAVEL(o, u, vv, X, Y); else if (X > 27.5 && Y > ym) GRAVEL(o, u, vv, X, Y); else { LAWN(o, u, vv, X, Y); if (H2(X, Y, 4041) > 0.985) o.c = pick(Math.floor(X + Y), [P.weiss, P.gelb, P.flieder]); } });
  const sid = (o, u, vv) => mSiding(P.weiss, 4042, 1.5)(o, u, vv), wall = (o, u, vv, X, Y, Z) => { sid(o, u, vv); if (Z < 1.6) { stoneBlocks(o, u, vv, X, Y, 99, 4043, 4, 1.6, P.stein, P.steinD); o.dn = null; } };
  walls(m, x0, y0, x1, y1, 0, wh, wall); m.roofX(x0, y0, x1, y1, wh, rise, 1.4, rTiles(rc, 4044), sid);
  // bunte Bogenfenster vorne, Rundfenster im Giebel
  const nw = lv >= 3 ? 2 : 3; for (let k = 0; k < nw; k++) win(m, 'y', y1, x0 + 2 + k * 5.2, 3.4, 3, 6.6, { fr: P.weiss, arch: 1, bars: 1, sill: P.stein, lit: lv >= 3 ? 1.3 : 0.9, glow: lv >= 3 ? GL[k] : P.warm, glass: lv >= 3 ? mixc(GL[k], P.glas, 0.55) : undefined, light: k === 1 ? 0.6 : 0, inner: lv >= 3 ? (o, u, vv) => { if ((Math.floor(u * 1.2) + Math.floor(vv * 1.2)) % 3 === 0) { o.c = mixc(GL[(k + 2) % 5], P.glas, 0.5); o.e = E(GL[(k + 2) % 5], 1.1); } } : null });
  disc(m, 'x', x1 + 0.3, (y1 - y0) / 2, wh + 2.6, 1.9, (o, d, an) => { if (d > 1.3) { o.c = P.weiss; return; } const c = lv >= 3 ? GL[Math.floor((an + 3.2) * 1.2) % 5] : P.warm; o.c = mixc(c, P.glas, 0.5); o.sp = 0.9; o.e = E(c, 1.1); });
  const tow = lv >= 2, th = lv === 4 ? 29 : 24, sp = lv === 4 ? 15 : 9, tx0 = x1, tx1 = x1 + 5, ty0 = ym - 2.6, ty1 = ym + 2.6;
  if (tow) {   // Glockenturm vor dem Giebel (rechts)
    const tw2 = (o, u, vv, X, Y, Z) => { sid(o, u, vv); if (Z < 1.6) { o.c = P.steinD; o.dn = null; } if (Z > th - 1) o.c = P.cremeD; };
    walls(m, tx0, ty0, tx1, ty1, 0, th, tw2); for (const f of ['y', 'x']) Q(m, f, f === 'y' ? ty1 + 0.25 : tx1 + 0.25, f === 'y' ? tx0 + 1 : ty0 + 1, f === 'y' ? tx1 - 1 : ty1 - 1, th - 7, th - 2, (o, u, vv) => { o.bias = 0.2; const e = (vv % 1.2) < 0.5; o.c = e ? P.cremeD : lin('#2a2420'); if (!e) o.e = E(P.warm, lv >= 3 ? 0.9 : 0.4); if (Math.hypot(u - 1.5, vv - 2.4) < 1.1) { o.c = P.gold; o.sp = 0.8; o.e = E(P.warm, 0.5); } });
    m.hip(tx0, ty0, tx1, ty1, th, sp, 0.8, rTiles(rc, 4046)); const cz = th + sp, cm = o => { o.c = P.gold; o.sp = 0.8; o.e = E(P.warm, lv === 4 ? 1.4 : 0.3); }; m.tube([tx0 + 2.5, ym, cz - 1], [tx0 + 2.5, ym, cz + 5], 0.3, cm); m.tube([tx0 + 1, ym, cz + 3.2], [tx0 + 4, ym, cz + 3.2], 0.3, cm);
    door(m, 'x', tx1, ty0 + 0.8, 3.6, 7.4, { col: DR, fr: P.weiss, arch: 1, stepC: P.stein }); if (lv === 4) { disc(m, 'x', tx1 + 0.3, ym, 14, 1.8, (o, d, an, du, dv) => { if (d > 1.4) { o.c = P.gold; o.sp = 0.8; return; } o.c = P.weiss; o.e = E(P.warm, 0.8); if ((Math.abs(du) < 0.3 && dv > 0 && dv < 1.2) || (Math.abs(dv) < 0.3 && du > 0 && du < 0.9)) { o.c = P.schwarz; o.e = null; } }); m.light(tx1 + 2, ym, cz, 40, P.warm, 0.5, 'lamp'); }
    m.light(tx1 + 2, ym, th - 4, 30, P.warm, 0.4, 'win');
  } else { door(m, 'x', x1, ym - 2, 4, 8, { col: DR, fr: P.weiss, arch: 1, stepC: P.stein }); const cz = wh + rise; m.tube([x1 - 2, ym, cz], [x1 - 2, ym, cz + 6], 0.3, o => { o.c = P.braunD; }); m.tube([x1 - 2, ym - 1.6, cz + 4], [x1 - 2, ym + 1.6, cz + 4], 0.3, o => { o.c = P.braunD; }); }
  if (lv >= 3) {   // Pfarrsaal links
    const a0 = 2, a1 = x0, b0 = 6.4, b1 = 16, ah = 8.4; walls(m, a0, b0, a1, b1, 0, ah, wall); m.roofX(a0, b0, a1, b1, ah, 3.8, 1, rTiles(rc, 4047), sid); sideDoor(m, 'y', b1, a0 + 1, 3, 6.4, { col: DR, fr: P.weiss, step: 0 }); win(m, 'y', b1, a0 + 4.6, 3, 2.8, 3.6, { fr: P.weiss, lit: 1, light: 0.5 }); chimney80(m, a0 + 1.4, b0 + 1, a0 + 3.6, b0 + 3, ah + 1, ah + 6.4); }
  // Aushang-Tafel auf dem Rasen vorne (mit kleinem Schindeldach ab Stufe 2)
  const b = board(m, 27, 14, 1.4, ['CHAPEL'], { bg: lin('#3a2a1e'), fg: lv >= 3 ? P.nGelb : P.creme, glow: lv >= 3 ? 1.1 : lv === 2 ? 0.4 : 0, rim: lv >= 2 ? P.gold : P.holzH });
  for (const px of [b.x0 - 0.6, b.x1 + 0.6]) m.box(px - 0.6, 26.4, 0, px + 0.6, 27.6, b.z1 + (lv >= 2 ? 1 : 0.4), (o, u, vv) => { o.c = mulc(P.holzM, 0.85 + hash(Math.floor(vv), 5, 4048) * 0.2); }, mFlat(P.braunD));
  if (lv >= 2) for (let Y = 25.6; Y <= 28.4; Y += m.h5) for (let X = b.x0 - 1.6; X <= b.x1 + 1.6; X += m.h5) { const o = m.reset(), k = Math.abs(Y - 27); slate(o, k * 1.4, X, X, Y, 4049, rc[0], rc[1], rc[2], -1); o.bias = 0.3; o.noH = true; m.put(X, Y, b.z1 + 2.4 - k * 0.9, 0, Y > 27 ? 0.9 : -0.9, 1); }
  // Garten: Blumen, Bank, Laternen
  flowers(m, 2, 20, 8, 22.4, [P.weiss, P.gelb, P.flieder], 4050); if (lv >= 2) { bench(m, 22, 22, 'x', P.braun); flowers(m, 12, 20, 19, 22.4, [P.rosa, P.weiss, P.rot], 4051); }
  if (lv >= 3) { lampGlobe(m, 29.4, ym - 4.4, 7, P.warm); lampGlobe(m, 29.4, ym + 4.4, 7, P.warm); tree(m, 27.4, 4.6, 0.56, P.laub, P.laub2, P.laubH, 4052); }
  if (lv === 4) { picket(m, 1.4, 31, 30.6, 31, 2.2, P.weiss); hedge(m, 0.6, 18, 1.8, 30, 2.4, 4053); flowers(m, 22, 26, 29, 28.4, [P.rot, P.weiss, P.rosa], 4054); m.light(14, 29, 6, 34, P.warm, 0.5, 'lamp'); }
  m.light(tx1 + 3, ym, 6, 40, P.warm, 0.6, 'lamp'); m.sign = { X: 14, Y: 27, Z: b.z1 - 3, c: 'gold' };
});

// ---------- Tierarzt „PAWS & CLAWS VET“ (2×2): kleine Praxis → Markise + Hundehütte → Neonkreuz + Auslauf → Obergeschoss, Tier-Rettungswagen ----------
reg('vet', 2, 2, [52, 52, 52, 62], (m, v, lv) => {
  const W = 32, H = 32, x0 = lv >= 2 ? 5 : 8, x1 = lv >= 2 ? 27 : 24, y0 = 4, y1 = 15, wh = lv === 4 ? 20 : 11, wc = pick(v, [P.mint, P.himmel, P.creme, P.weiss]), BL = lin('#2a6ac0'), NB = P.nBlau;
  ground(m, W, H, (o, u, vv, X, Y) => { if (Y > 15.5 && (X > 13 || Y > 26.5)) PAVE(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  const pets = (o, u, vv) => { const k = u % 6; if (vv > 4.6) return; if (k > 0.8 && k < 2.6 && vv < 2.4 || (k > 2 && k < 3 && vv < 3.4) || (Math.abs(k - 2.1) < 0.25 && vv < 4.2) || (Math.abs(k - 2.9) < 0.25 && vv < 4.2)) { o.c = Math.floor(u / 6) % 2 ? P.orange : P.anthr; o.e = E(o.c, 0.35); } if (k > 3.8 && k < 5.4 && vv < 1.6) { o.c = P.rot; o.e = E(P.rot, 0.3); } };
  shop(m, { x0, x1, y0, y1, wh, wc, ac: BL, s: 4061, inner: pets, mull: 6, glow: lv >= 3 ? P.kalt : P.warm, awn: lv >= 2 ? [BL, P.weiss] : null, shut: lv === 4, sign: ['PAWS &', 'CLAWS'], sop: { bg: P.weiss, fg: [BL, P.rot], glow: lv >= 3 ? 0.9 : lv === 2 ? 0.4 : 0, rim: lv >= 2 ? BL : null, rimGlow: lv >= 3 ? 1.1 : 0, lamp: lv >= 3 ? NB : null }, sc: 'blue', side: 0 });
  // Pfotenabdruck an der Seitenwand
  const paw = (cy, cz, s, c) => { disc(m, 'x', x1 + 0.3, cy, cz, 1.7 * s, (o, d) => { o.c = c; if (lv >= 3) o.e = E(c, 0.5); }); for (const [dy, dz] of [[-2, 2.2], [-0.7, 3], [0.7, 3], [2, 2.2]]) disc(m, 'x', x1 + 0.3, cy + dy * s, cz + dz * s, 0.75 * s, (o, d) => { o.c = c; if (lv >= 3) o.e = E(c, 0.5); }); };
  paw(5.5, 4.6, 1, BL); if (lv === 4) paw(5.5, 13, 0.8, P.rot);
  // VET mit Kreuz auf einem Mast vorne rechts (ab 2), ab 3 Neon
  if (lv >= 2) { const px = 24, py = 30; m.tube([px, py - 0.6, 0], [px, py - 0.6, 11], 0.45, mFlat(P.anthr)); board(m, py, px, 2, ['VET'], { bg: BL, fg: P.weiss, glow: lv >= 3 ? 1.6 : 0.4, rim: P.weiss }); cross(m, py, px, 13.6, 3, lv >= 3 ? NB : BL, lv >= 3 ? 2.4 : 0.5); if (lv >= 3) m.light(px, py + 2, 10, 36, NB, 0.6, 'neon'); }
  // Hof: Hundehütte, Napf, Auslauf mit Hund, Rettungswagen
  const dog = (x, y, c) => { m.box(x, y, 1, x + 2.8, y + 1.2, 2.4, mFlat(c), mFlat(mulc(c, 1.1))); m.box(x + 2.2, y, 2, x + 3.6, y + 1.2, 3.4, mFlat(c), mFlat(mulc(c, 1.1))); for (const dx of [0.2, 2.2]) m.box(x + dx, y + 0.8, 0, x + dx + 0.5, y + 1.2, 1, mFlat(mulc(c, 0.8))); m.tube([x, y + 0.6, 2.2], [x - 0.8, y + 0.6, 3.2], 0.2, mFlat(c)); };
  tub(m, x0 + 0.6, 18, 2);
  if (lv >= 2) { const hx = 3, hy = 20; walls(m, hx, hy, hx + 5, hy + 4.4, 0, 3.4, (o, u, vv, X, Y, Z, f) => { planks(o, u, vv, 4062, true); if (f === 'y' && Math.hypot(u - 2.5, vv - 0.6) < 1.5) o.c = C.dark; }); m.roofY(hx, hy, hx + 5, hy + 4.4, 3.4, 2.2, 0.6, o => { o.c = P.rot; o.sp = 0.2; }, (o, u, vv) => planks(o, u, vv, 4062, true)); m.cyl(9.6, 25.4, 0.8, 0, 0.6, o => { o.c = P.rot; }, o => { o.c = P.braun; }); dog(6, 26.2, P.holzM); }
  if (lv >= 3) { picket(m, 1.4, 17, 12.4, 17, 2.4, P.weiss); picket(m, 12.4, 17, 12.4, 29.6, 2.4, P.weiss); picket(m, 1.4, 29.6, 12.4, 29.6, 2.4, P.weiss); dog(3.4, 27.4, P.weiss); if (lv === 3) bench(m, 14.6, 22.6, 'x', BL); lampGlobe(m, 29.4, 21, 8, P.kalt); }
  if (lv === 4) { van(m, 14.5, 21.6, P.weiss, BL); m.ell(19, 23.4, 6, 0.7, 0.7, 0.5, o => { o.c = P.nBlau; o.e = E(P.nBlau, 2); }); tub(m, x1 - 8, 18, 6); }
});

// ---------- Diner „DOT'S CHROME DINER“ (3×2): Imbisswagen → Chrom-Bau → Jukebox + Neon + EAT → 24 Stunden, Küchen-Anbau ----------
reg('diner', 3, 2, [46, 52, 54, 56], (m, v, lv) => {
  const W = 48, H = 32, x0 = lv === 1 ? 14 : 9, x1 = lv === 1 ? 32 : 39, y0 = 5, y1 = lv === 1 ? 12 : 15, wh = lv === 1 ? 9 : 10.4, ym = (y0 + y1) / 2, r = (y1 - y0) / 2, rc = pick(v, [P.rot, P.tuerkis, P.nPink, P.rot]), CH = P.chrom;
  ground(m, W, H, (o, u, vv, X, Y) => { if (lv === 1) { if (Y > 12.5) GRAVEL(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); return; } if (Y > 15.5 && Y < 22.5 && X > 4 && X < 44) { o.c = mulc((Math.floor(X / 2.4) + Math.floor(Y / 2.4)) % 2 ? P.weiss : (lv >= 3 ? P.schwarz : P.betonD), 0.9 + H2(X, Y, 4071) * 0.1); o.sp = 0.3; } else if (Y > 22.5) { ASPH(o, u, vv, X, Y); if (Y > 23 && Y < 30 && ((X - 5) % 7.4) < 0.5 && X > 4 && X < 30) o.c = P.weiss; } else LAWN(o, u, vv, X, Y); });
  const body = (o, u, vv, X, Y, Z) => { const rib = (Z % 1) < 0.4; o.c = mulc(CH, rib ? 0.78 : 1); o.sp = 0.85; o.sh = 50; o.dn = [0, 0, rib ? -0.3 : 0.1]; if (Z < 1.6) { o.c = P.anthr; o.sp = 0.2; o.dn = null; } if (Z > 1.6 && Z < 2.6) { o.c = rc; o.sp = 0.5; o.dn = null; } if (Z > wh - 2.2 && Z < wh - 1) { o.c = rc; o.sp = 0.5; o.dn = null; o.e = lv >= 3 ? E(rc, 0.4) : null; } };
  const booths = (o, u, vv, w, h) => { const k = u % 4.4; if (vv < 1.5) { o.c = k < 2.6 ? rc : P.weiss; o.e = E(o.c, 0.5); } else if (vv < 2.6 && k > 3 && k < 3.9) { o.c = lin('#e8b48e'); o.e = E(o.c, 0.4); } };
  if (lv === 1) {   // Imbisswagen aus Chrom mit Klappe und Markise
    m.box(x0, y0, 1.6, x1, y1, wh, (o, u, vv, X, Y, Z, f) => { body(o, u, vv, X, Y, Z); if (f === 'y' && u > 2 && u < 12 && Z > 4.6 && Z < 7.6) { o.c = P.glas; o.sp = 0.9; o.dn = null; o.e = E(P.warm, 1); if (Z < 5.4) { o.c = P.weiss; o.e = E(P.warm, 0.4); } } }, o => { o.c = mulc(CH, 0.95); o.sp = 0.7; });
    wheel(m, 'y', x0 + 4, y1, 1.5, 1.5, 0.6, CH); wheel(m, 'y', x1 - 4, y1, 1.5, 1.5, 0.6, CH); awning(m, 'y', y1, x0 + 1.4, x0 + 12.6, 9.4, 3.6, 1.4, rc, P.weiss, 2); m.tube([x1, ym, 2.4], [x1 + 3, ym, 1.6], 0.3, mFlat(P.anthr));
    cafeTable(m, 10, 19, rc); cafeTable(m, 24, 21, rc); m.light(x0 + 7, y1 + 3, 6, 40, P.warm, 0.9, 'lamp');
  } else {   // Chrom-Diner mit runden Enden
    walls(m, x0, y0, x1, y1, 0, wh, body); m.cyl(x1, ym, r, 0, wh, body, o => { o.c = mulc(CH, 0.95); o.sp = 0.7; }); m.cyl(x0, ym, r, 0, wh, body, o => { o.c = mulc(CH, 0.95); o.sp = 0.7; }); m.top(x0, y0, x1, y1, wh, o => { o.c = mulc(CH, 0.95); o.sp = 0.7; });
    m.box(x0 - 2, y0 + 1.6, wh, x1 + 2, y1 - 1.6, wh + 1.6, (o, u, vv) => { o.c = vv > 0.9 ? rc : CH; o.sp = 0.6; }, o => { o.c = mulc(CH, 0.9); o.sp = 0.6; });
    const dxx = 22; vit(m, 'y', y1, x0 + 0.6, dxx - 0.8, 3.6, 7.8, { fr: CH, mull: 4.4, inner: booths, light: 0.9, lit: 1 }); vit(m, 'y', y1, dxx + 5, x1 - 0.6, 3.6, 7.8, { fr: CH, mull: 4.4, light: 0.9, lit: 1, inner: lv >= 3 ? (o, u, vv, w, h) => { if (u > w - 4.6 && u < w - 1.4 && vv < 3.8) { const d = Math.hypot(u - (w - 3), vv - 2.2); o.c = vv > 2.2 && d < 1.6 ? P.nGelb : vv > 2.2 && d < 2 ? P.nPink : P.braun; if (vv <= 2.2) o.c = (Math.floor(u * 2) % 2) ? P.nCyan : P.braun; o.e = E(o.c, 1.5); } else booths(o, u, vv, w, h); } : booths });
    door(m, 'y', y1, dxx, 4.2, 8, { col: rc, fr: CH, glass: 2, stepC: P.beton }); m.box(dxx - 1, y1, 8.2, dxx + 5.2, y1 + 2.4, 9, (o, u, vv) => { o.c = CH; o.sp = 0.8; }, o => { o.c = rc; o.sp = 0.4; });
    if (lv >= 3) { for (const z of [wh - 1.6, wh + 1.9]) { neon(m, [[x0 - 1, y1 + 0.4, z], [x1 + 1, y1 + 0.4, z]], z > wh ? P.nCyan : P.nPink, 0.3); } m.light(24, y1 + 2, wh, 50, P.nPink, 0.5, 'neon'); }
    if (lv === 4) {   // Küchen-Anbau hinten rechts mit Abzug + „24“-Leuchte
      const a0 = 30, a1 = 43, b0 = 2, b1 = y0 + 1; walls(m, a0, b0, a1, b1, 0, wh + 3, (o, u, vv, X, Y, Z) => { mKlinker(P.klinker, P.klinker2, 4072)(o, u, vv); if (Z > wh + 1.8) o.c = P.betonD; }); flat(m, a0, b0, a1, b1, wh + 3, 0.8, rKies(P.kies2, 4073), mFlat(P.betonD)); m.cyl(a0 + 3, b0 + 2, 1.1, wh + 3, wh + 7, o => { o.c = P.blech; o.sp = 0.6; }, o => { o.c = C.dark; }); m.steam.push([a0 + 3, b0 + 2, wh + 8]); win(m, 'x', a1, b0 + 0.8, 4, 2.6, 3.4, { fr: P.weiss, lit: 1, sill: 0 });
      const ex = 43, ey = 21; m.tube([ex, ey - 0.6, 0], [ex, ey - 0.6, 9], 0.4, mFlat(P.anthr)); const nb = board(m, ey, ex, 9, ['24'], { bg: lin('#1a1830'), fg: P.nGelb, glow: 2.2, rim: P.nPink, rimGlow: 1.6 }); m.light(ex, ey + 2, 12, 30, P.nGelb, 0.5, 'neon'); }
    for (const [cx2, cy2] of [[6.5, 19], [42, 18.6]]) tub(m, cx2, cy2, 3);
  }
  // Dachschild + EAT-Pfeil (ab 3)
  const sop = { bg: lin('#1a1830'), fg: [rc === P.tuerkis ? P.nCyan : P.nPink, P.nCyan], glow: lv >= 3 ? 2 : lv === 2 ? 1 : 0.4, rim: lv >= 2 ? CH : null, lamp: lv >= 2 ? P.nPink : null, lampK: 0.5 };
  const b = lv === 1 ? sign(m, 8, 23, wh, wh + 1.2, ["DOT'S"], sop) : sign(m, ym, 24, wh + 1.6, wh + 2.8, ["DOT'S", 'CHROME DINER'], sop);
  if (lv >= 3) { const ex = 5.5, ey = 27; m.tube([ex, ey - 0.6, 0], [ex, ey - 0.6, 10], 0.45, mFlat(P.anthr)); board(m, ey, ex, 10, ['EAT'], { bg: lin('#1a1830'), fg: P.nRot, glow: 2.4, rim: P.nGelb, rimGlow: 1.8 }); neon(m, [[ex - 3, ey + 0.4, 8.4], [ex + 3, ey + 0.4, 8.4], [ex + 1.4, ey + 0.4, 6.6]], P.nGelb, 0.3); neon(m, [[ex + 3, ey + 0.4, 8.4], [ex + 1.4, ey + 0.4, 9.6]], P.nGelb, 0.3); m.light(ex, ey + 2, 12, 34, P.nRot, 0.6, 'neon'); }
  if (lv >= 2) { car(m, 7, 25, pick(v, [P.tuerkis, P.rot, P.creme, P.senf]), 'y'); }
  if (lv >= 3) { car(m, 14.4, 25, P.rot, 'y'); newsbox(m, 28, 17.4, P.blau); newsbox(m, 30.4, 17.4, P.rot); lampGlobe(m, 45, 28.6, 9, P.warm); }
  if (lv === 4) { car(m, 21.8, 25, P.weiss, 'y'); moped(m, 33, 26.4, P.rot); }
  m.sign = { X: 24, Y: lv === 1 ? 8 : ym, Z: b.z1 - 3, c: 'pink' };
});

// ---------- Comic-Laden „CAPTAIN PANEL'S COMICS“ (2×2): Drehständer → Markise + Held → Sammler-Etage + POW → Neon, Helden-Figur, Rollenspiel-Tisch ----------
const HERO = ['    hh     ', '   hsss    ', 'r  hsss    ', 'rr bbbbb  s', 'rrrbbybbbbs', ' rrbbybb   ', '  rbbbb    ', '   bbbb    ', '   b  b    ', '  rr  rr   '];
const POW = ['  y   y  y  ', ' yyy yyy yy ', 'yyyyyyyyyyyy', ' yrrryrryry ', 'yyryryryryry', ' yrrryryyyry', 'yyryyyrryyry'.slice(0, 12), ' yyy yyyyyy ', '  y   y  y  '];
reg('comics', 2, 2, [52, 54, 70, 80], (m, v, lv) => {
  const W = 32, H = 32, x0 = lv >= 2 ? 4 : 7, x1 = lv >= 2 ? 28 : 25, y0 = 4, y1 = 15, wh = lv >= 3 ? 20 : 11, wc = pick(v, [P.gelb, P.himmel, P.koralle, P.senf]), ac = pick(v, [P.rot, P.rot, P.blau, P.blau]), CM = [P.rot, P.gelb, P.blau, P.gruen, P.orange, P.flieder, P.weiss];
  ground(m, W, H, (o, u, vv, X, Y) => { if (Y > 15.5) { PAVE(o, u, vv, X, Y); if (lv === 4 && Y < 22 && (Math.floor(X / 3) + Math.floor(Y / 3)) % 2) o.c = mixc(o.c, wc, 0.4); } else LAWN(o, u, vv, X, Y); });
  const dots = (o, u, vv, X, Y, Z) => { mPutz(wc, 4081, mulc(wc, 0.7))(o, u, vv, X, Y, Z); if (Z > 10 && Z < wh - 2.4 && Math.hypot((u % 2.4) - 1.2, ((vv + (Math.floor(u / 2.4) % 2) * 1.2) % 2.4) - 1.2) < 0.5) o.c = mulc(wc, 0.82); if (Z > wh - 2.4) { o.c = Z > wh - 1.7 && Z < wh - 1 ? P.gelb : ac; o.sp = 0.3; } };
  const sop = { bg: ac, fg: [P.nGelb, P.weiss, P.nGelb], glow: lv >= 3 ? 1.5 : lv === 2 ? 0.7 : 0, rim: lv >= 2 ? P.nGelb : null, rimGlow: lv >= 3 ? 1.2 : 0, lamp: lv >= 3 ? P.nGelb : null, lampK: 0.5 };
  shop(m, { x0, x1, y0, y1, wh, wc, ac, s: 4082, wall: dots, inner: inMag(CM), awn: lv >= 2 ? [ac, P.gelb] : null, tube: lv === 4 ? P.nGelb : null, sign: lv >= 3 ? ['CAPTAIN', "PANEL'S", 'COMICS'] : ['CAPTAIN', "PANEL'S"], sop, sc: 'yellow', side: 0 });
  const hp = { h: lin('#6a4a2a'), s: lin('#e8b48e'), r: { c: P.rot, e: E(P.rot, lv >= 3 ? 0.6 : 0) }, b: { c: P.blau, e: E(P.nBlau, lv >= 3 ? 0.5 : 0) }, y: { c: P.nGelb, e: E(P.nGelb, 1) } };
  // Held an der Seitenwand (ab 2), POW-Zacken (ab 3), Figur auf dem Dach (4)
  if (lv >= 2) { const rows = HERO.map(r => [...r].reverse().join('')); bitmap(m, 'x', x1 + 0.3, 5, lv >= 3 ? 9 : 1, rows, hp, 1, 0.4); }
  if (lv >= 3) bitmap(m, 'x', x1 + 0.3, 5.4, 1, POW.map(r => r.slice(0, 10)), { y: { c: P.nGelb, e: E(P.nGelb, 0.5) }, r: { c: P.rot, e: E(P.rot, 0.5) } }, 1, 0.4);
  if (lv === 4) { const hz = 0, hx = 26.5, hy = 21.5; m.box(hx - 1.6, hy - 1.6, hz, hx + 1.6, hy + 1.6, hz + 1.4, mFlat(P.betonD), mFlat(P.beton)); for (const dx of [-0.8, 0.4]) m.box(hx + dx, hy - 0.4, hz + 1.4, hx + dx + 0.6, hy + 0.4, hz + 4, mFlat(P.blau)); m.box(hx - 1, hy - 0.6, hz + 4, hx + 1.2, hy + 0.6, hz + 7, (o, u, vv, X, Y, Z, f) => { o.c = P.blau; if (f === 'y' && Math.abs(u - 1.1) < 0.5 && Math.abs(vv - 1.8) < 0.6) { o.c = P.nGelb; o.e = E(P.nGelb, 1.2); } }, mFlat(P.blau)); m.ell(hx + 0.1, hy, hz + 7.9, 0.9, 0.9, 0.9, o => { o.c = lin('#e8b48e'); }); m.tube([hx + 1.2, hy, hz + 6.6], [hx + 2.8, hy, hz + 9.4], 0.35, mFlat(P.blau));
    for (let Z = hz + 2; Z <= hz + 6.8; Z += m.h5) for (let X = hx - 2.6 - (hz + 6.8 - Z) * 0.3; X <= hx + 1; X += m.h5) { const o = m.reset(); o.c = P.rot; o.e = E(P.rot, 0.3); m.put(X, hy - 0.8, Z, 0, 1, 0.2); } }
  // Vorplatz: Drehständer, Kiste, Aufsteller, Rollenspiel-Tisch
  const rack = (x, y) => { m.tube([x, y, 0], [x, y, 6.4], 0.25, mFlat(P.anthr)); m.cyl(x, y, 1.3, 1.4, 6, (o, u, vv) => { o.c = (vv % 1.5) < 0.3 ? P.anthr : pick(Math.floor(u * 0.8) + Math.floor(vv / 1.5) * 3, CM); o.sp = 0.2; }, o => { o.c = P.anthr; }); };
  rack(x0 + 3, 18.6); if (lv >= 2) { rack(x0 + 7.4, 19.4); crate(m, x0 + 11, 17.6, 0, 3.2, 2.4, 2, P.holzH, CM); bench(m, 4, 25, 'x', ac); }
  if (lv >= 3) { bmxBike(m, 21, 24.6, P.rot); skateb(m, 15, 26.6, P.nGruen, 'x'); lampGlobe(m, 29, 28.4, 8, P.warm); }
  if (lv === 4) { m.box(4.6, 19.6, 0, 5.4, 20.4, 2.6, mFlat(P.braun)); m.box(9.6, 19.6, 0, 10.4, 20.4, 2.6, mFlat(P.braun)); m.box(3.6, 18.6, 2.6, 11.4, 22, 3.2, mFlat(P.braun), (o, u, vv) => { o.c = mulc(P.gruen, 0.8); if (hash(Math.floor(u * 1.2), Math.floor(vv * 1.2), 4083) > 0.86) o.c = pick(Math.floor(u * 7 + vv), [P.rot, P.weiss, P.gelb]); if (u > 5.4 && u < 7 && vv > 0.8 && vv < 2.4) o.c = P.creme; });
    for (const px of [2, 30]) m.tube([px, 30.4, 0], [px, 30.4, 8.2], 0.3, o => { o.c = ac; }); bulbs(m, 2, 30, 30.4, 7.4, 10); }
});
// =====================================================================================================
// Block 4: Heimcomputer-Laden, 1-Stunden-Foto, BMX-Bahn, Skatepark, Jugendzentrum, Villa mit Pool, Freibad
// =====================================================================================================
// ---------- Heimcomputer-Laden „BYTE BARN“ (2×2): 1 Gerät im Fenster → Spiele-Regal → Computerclub (Obergeschoss) → Software-Schmiede ----------
const FLOPPY = ['kkkkkkkkk ', 'kwwwwwwkkk', 'kwwwwwwkkk', 'kwwwwwwkkk', 'kkkkkkkkkk', 'kkssssskkk', 'kkssksskkk', 'kkssksskkk', 'kkkkkkkkkk'];
reg('computers', 2, 2, [52, 54, 64, 68], (m, v, lv) => {
  const W = 32, H = 32, x0 = lv >= 2 ? 4 : 8, x1 = lv === 4 ? 22 : lv >= 2 ? 27 : 24, y0 = 4, y1 = 15, wh = lv >= 3 ? 19 : 10.6, rise = 5.4, rc = pick(v, [P.scheune, P.scheuneD, lin('#2f5a8a'), P.scheune]), NG = P.nGruen, cx = (x0 + x1) / 2;
  ground(m, W, H, (o, u, vv, X, Y) => { if (Y > 15.5) PAVE(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  const wall = (o, u, vv, X, Y, Z, f) => { mVSiding(rc, 5001)(o, u, vv); const l = f === 'y' ? x1 - x0 : y1 - y0; if (u < 0.9 || u > l - 0.9 || vv < 0.7 || (lv >= 3 && Z > 9.8 && Z < 10.8)) o.c = P.weiss; };
  shop(m, { x0, x1, y0, y1, wh, wc: rc, ac: P.weiss, s: 5002, wall, glow: mixc(NG, P.warm, 0.5), inner: lv >= 2 ? (o, u, vv) => (u < 6 ? inMon(o, u, vv) : inMag([P.rot, P.gelb, P.blau, P.nGruen, P.orange, P.weiss])(o, u, vv)) : inMon, mull: 99, door: { col: rc }, awn: lv >= 2 ? [P.weiss, lin('#1a3a22')] : null, roof: (wl) => m.roofX(x0, y0, x1, y1, wh, rise, 1.3, rTiles(TILES[2], 5003), wl) });
  if (lv >= 3) for (const wx of [x0 + 2.4, x0 + 8.6, x0 + 14.8]) if (wx + 4 < x1 - 1) win(m, 'y', y1, wx, 12.6, 4, 4.4, { fr: P.weiss, lit: 1, glow: NG, sill: 0, bars: 1, light: wx === x0 + 8.6 ? 0.5 : 0, inner: (o, u, vv) => { if (vv < 2.6 && u > 0.9 && u < 3.1 && KORN(u * 2, vv * 2, 5004) > 0.4) { o.c = lin('#9dff9d'); o.e = E(NG, 1.5); } } });
  const b = sign(m, 9, cx, wh + rise - 0.4, wh + rise + 1, ['BYTE', 'BARN'], { bg: lin('#0c1c10'), fg: [lin('#9dff9d'), lin('#9dff9d')], glow: lv >= 3 ? 1.8 : lv === 2 ? 1 : 0.4, rim: lv >= 2 ? P.weiss : null, lamp: lv >= 2 ? NG : null, lampK: 0.45 });
  if (lv >= 2) bitmap(m, 'x', x1 + 0.3, 2, 2.6, FLOPPY, { k: { c: lin('#2a3a6a'), e: E(P.nBlau, lv >= 3 ? 0.4 : 0) }, w: { c: P.weiss, e: E(P.weiss, lv >= 3 ? 0.3 : 0) }, s: P.chrom }, 1, 0.4);
  if (lv >= 3) { dish(m, x0 + 4, y0 + 2.6, wh + 2.4); antenna(m, x1 - 3, y0 + 3, wh + 2, 9); }
  if (lv === 4) {   // Software-Schmiede: Büro-Anbau mit Jalousien-Fenstern und grünem Neonband
    const a0 = x1, a1 = 30, b0 = 5, b1 = 14, ah = 14; walls(m, a0, b0, a1, b1, 0, ah, (o, u, vv, X, Y, Z) => { mPutz(P.weiss, 5005, P.betonD)(o, u, vv, X, Y, Z); if (Z > ah - 1.6) { o.c = lin('#1a3a22'); } }); flat(m, a0, b0, a1, b1, ah, 1, rKies(P.kies, 5006), mFlat(lin('#1a3a22')));
    for (const z of [3, 8.4]) { Q(m, 'y', b1 + 0.25, a0 + 1.2, a1 - 1.2, z, z + 3.8, (o, u, vv) => { o.bias = 0.2; const e = u < 0.5 || u > a1 - a0 - 2.9 || vv < 0.5 || vv > 3.3; o.c = e ? P.anthr : (vv % 0.9) < 0.4 ? P.weiss : P.glas; if (!e) { o.sp = 0.6; o.e = E(mixc(NG, P.kalt, 0.5), z > 5 ? 0.9 : 0.5); } }); win(m, 'x', a1, b0 + 2.6, z, 3.4, 3.8, { fr: P.anthr, lit: 0.8, glow: P.kalt, sill: 0 }); }
    neon(m, [[a0, b1 + 0.3, ah - 2.2], [a1, b1 + 0.3, ah - 2.2]], NG, 0.3); neon(m, [[a1 + 0.3, b0, ah - 2.2], [a1 + 0.3, b1, ah - 2.2]], NG, 0.3); m.light(26, b1 + 3, 8, 36, NG, 0.5, 'win'); }
  // Vorplatz: Karton mit Rechner, Aufsteller mit Pixel-Herz, BMX-Räder der Club-Kinder
  crate(m, x0 + 1.4, 17.4, 0, 3, 2.4, 2.2, P.holzH, [P.creme, P.cremeD]); if (lv >= 2) { m.box(x0 + 5.6, 17.6, 0, x0 + 8.6, 19.8, 2.6, (o, u, vv) => { o.c = P.creme; if (vv > 0.6 && vv < 2.2 && u > 0.5 && u < 2.5) { o.c = lin('#0c3a16'); o.e = E(NG, 0.9); } }, mFlat(P.cremeD)); bench(m, 4, 25, 'x', rc); }
  if (lv >= 3) { bmxBike(m, 19, 24.4, P.gelb); bmxBike(m, 20, 26.4, P.rot); lampGlobe(m, 29, 28.4, 8, P.warm); }
  if (lv === 4) { car(m, 22.5, 19.6, P.weiss, 'x'); tub(m, 3, 18.6, 4); skateb(m, 12, 27, P.nGruen, 'x'); }
  m.sign = { X: cx, Y: 9, Z: b.z1 - 3, c: 'cyan' };
});

// ---------- 1-Stunden-Foto „SNAP HOUR PHOTO“ (2×2): Abhol-Kiosk → Minilabor im Fenster → Studio (Obergeschoss) → Foto-Archiv ----------
reg('photo', 2, 2, [56, 62, 72, 72], (m, v, lv) => {
  const W = 32, H = 32, YL = lin('#f2c21c'), RD = lin('#d0301e'), x0 = lv === 1 ? 10 : lv === 4 ? 4 : 6, x1 = lv === 1 ? 22 : lv === 4 ? 21 : 24, y0 = lv === 1 ? 8 : 4, y1 = lv === 1 ? 16 : 15, wh = lv >= 3 ? 19 : lv === 2 ? 11 : 8.6, cx = (x0 + x1) / 2;
  ground(m, W, H, (o, u, vv, X, Y) => { if (lv === 1) { ASPH(o, u, vv, X, Y); if ((Math.abs(X - 6.5) < 0.3 || Math.abs(X - 25.5) < 0.3) && Y > 4 && Y < 28 && (Y % 4) < 2.4) o.c = P.gelb; if (Y < 3) LAWN(o, u, vv, X, Y); return; } if (Y > 15.5) PAVE(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  const lab = (o, u, vv, w) => { if (vv < 3.6 && u > 1 && u < 6.4) { o.c = vv > 2.6 ? P.blech : P.creme; o.e = E(o.c, 0.3); if (vv > 1 && vv < 2 && u > 1.6 && u < 5.6) { o.c = (Math.floor(u * 1.6) % 2) ? pick(Math.floor(u * 1.6), [P.rot, P.himmel, P.gruen, P.orange]) : P.schwarz; o.e = E(o.c, 0.6); } } else if (u > 7.4 && vv > 1 && vv < 5 && (u % 2.4) > 0.5) { o.c = pick(Math.floor(u / 2.4) + Math.floor(vv), [P.himmel, P.orange, P.rosa, P.laubH, P.creme]); o.e = E(o.c, 0.5); } };
  if (lv === 1) {   // Abhol-Kiosk mit gelbem Zeltdach
    walls(m, x0, y0, x1, y1, 0, wh, (o, u, vv, X, Y, Z) => { o.c = Z < 3.4 ? mulc(RD, (u % 1.6) < 0.4 ? 0.82 : 1) : P.weiss; o.sp = 0.2; }); vit(m, 'y', y1, x0 + 1.4, x1 - 1.4, 3.6, 7.4, { mull: 99, light: 0.9, inner: (o, u, vv) => { if (vv < 1.4) { o.c = P.creme; o.e = E(P.creme, 0.4); } } }); win(m, 'x', x1, y0 + 2, 3.6, 4, 3.6, { fr: P.weiss, lit: 1, sill: 0, bars: 0 });
    m.hip(x0, y0, x1, y1, wh, 4.4, 2, (o, u, vv) => { o.c = mulc(YL, (vv % 2) < 0.4 ? 0.82 : 1); o.sp = 0.3; }); m.box(x0 + 3, y1, 3, x1 - 3, y1 + 1.4, 3.6, mFlat(P.chrom)); car(m, 24, 17, pick(v, [P.himmel, P.rot, P.creme, P.senf]), 'y');
  } else {
    shop(m, { x0, x1, y0, y1, wh, wc: P.weiss, ac: YL, s: 5011, inner: lab, mull: 99, door: { col: RD }, awn: [YL, RD], shut: false, tube: lv === 4 ? P.nGelb : null, glow: P.warm });
    if (lv >= 3) { Q(m, 'y', y1 + 0.25, x0 + 2, x1 - 2, 11.6, 17, (o, u, vv) => { o.bias = 0.3; const w = x1 - x0 - 4, e = u < 0.6 || u > w - 0.6 || vv < 0.6 || vv > 4.8 || Math.abs(u - w / 2) < 0.3; if (e) { o.c = P.anthr; return; } o.c = GLAS_U; o.sp = 0.9; o.e = E(P.kalt, 1.1); const d = Math.hypot(u - w * 0.72, vv - 3); if (d < 2 && vv > 2.2) { o.c = P.weiss; o.e = E(P.weiss, 1.8); } if (Math.abs(u - w * 0.25) < 0.6 && vv < 3.4) { o.c = P.schwarz; o.e = null; } if (Math.abs(u - w * 0.25) < 1.1 && vv > 2.6 && vv < 3.8) { o.c = P.schwarz; o.e = null; } }); m.light(cx, y1 + 3, 14, 40, P.kalt, 0.6, 'win'); }
    // Filmrolle auf dem Dach
    const fx = x1 - 5, fy = y0 + 4.4, fz = wh + 1.2; m.cyl(fx, fy, 2.4, fz, fz + 5.6, (o, u, vv) => { o.c = vv < 0.8 || vv > 4.8 ? P.schwarz : (vv > 2 && vv < 3.6 ? RD : YL); o.sp = 0.5; o.e = E(o.c, 0.2); }, o => { o.c = P.schwarz; }); m.cyl(fx, fy, 0.9, fz + 5.6, fz + 6.8, o => { o.c = P.chrom; o.sp = 0.8; }, o => { o.c = P.chrom; });
    m.box(fx + 2.2, fy - 0.3, fz + 1, fx + 6.4, fy + 0.3, fz + 4.6, (o, u, vv, X, Y, Z, f) => { o.c = lin('#3a2a1e'); if (f === 'y' && (vv < 0.6 || vv > 3) && (u % 1) > 0.5) o.c = P.weiss; if (f === 'y' && vv > 0.9 && vv < 2.7 && (u % 2.1) > 0.4) { o.c = pick(Math.floor(u / 2.1), [P.himmel, P.orange]); o.e = E(o.c, 0.4); } }, mFlat(lin('#3a2a1e')));
  }
  // Schild-Säule mit Uhr (immer „eine Stunde“ später fertig)
  const sx = lv === 1 ? 7 : lv === 4 ? 12 : cx - 3, sy = lv === 1 ? 6 : y1 - 1, zf = lv === 1 ? 0 : wh + 1.2, z0 = lv === 1 ? 12 : wh + 2.4, lines = lv === 1 ? ['SNAP', 'HOUR'] : ['SNAP', 'HOUR', 'PHOTO'];
  const b = sign(m, sy, sx, zf, z0, lines, { bg: RD, fg: [YL, P.weiss, YL], glow: lv >= 3 ? 1.5 : lv === 2 ? 0.7 : 0.2, rim: YL, rimGlow: lv >= 3 ? 1 : 0, lamp: lv >= 2 ? P.nGelb : null, lampK: 0.45 });
  disc(m, 'y', sy, b.xc, b.z1 + 3.6, 3.4, (o, d, an, du, dv) => { if (d > 2.7) { o.c = YL; o.e = E(YL, lv >= 3 ? 0.9 : 0.2); return; } o.c = P.weiss; o.e = E(P.warm, 0.9); if ((Math.abs(du) < 0.35 && dv > 0 && dv < 2.2) || (Math.abs(dv) < 0.35 && du > 0 && du < 1.6)) { o.c = P.schwarz; o.e = null; } else if (d > 2.1 && Math.abs(((an + 6.3) % 0.524) - 0.26) > 0.2) o.c = mulc(P.weiss, 0.7); });
  if (lv === 4) {   // Foto-Archiv: Klinker-Anbau ohne Schaufenster, kleines rotes Dunkelkammer-Licht
    const a0 = x1, a1 = 29, b0 = 5, b1 = 14, ah = 13; walls(m, a0, b0, a1, b1, 0, ah, (o, u, vv, X, Y, Z) => { mKlinker(P.klinkerG, P.klinkerG2, 5012)(o, u, vv); if (Z > ah - 1.4) o.c = YL; if (Z < 1.6) o.c = P.betonD; }); flat(m, a0, b0, a1, b1, ah, 1, rKies(P.kies, 5013), mFlat(YL)); for (const z of [3.4, 8.4]) win(m, 'y', b1, a0 + 2.4, z, 3.2, 2.6, { fr: P.weiss, lit: 1, glow: z < 5 ? P.nRot : P.warm, bars: 1, sill: 0 }); sideDoor(m, 'x', a1, b0 + 2.6, 3.2, 6.8, { col: RD, fr: P.weiss, step: 0 }); Q(m, 'x', a1 + 0.5, b0 + 3.6, b0 + 4.8, 7.4, 8.4, o => { o.c = P.nRot; o.e = E(P.nRot, 2.2); o.bias = 0.5; }); }
  // Vorplatz: Aufsteller mit Fotos, Passbild-Automat (ab 3), Bank
  if (lv >= 2) { const px = x0 + 3; m.tube([px, 19, 0], [px, 19, 2], 0.2, mFlat(P.anthr)); Q(m, 'y', 19.2, px - 1.6, px + 1.6, 2, 7, (o, u, vv) => { const e = u < 0.4 || u > 2.8 || vv < 0.4 || vv > 4.6; o.c = e ? YL : pick(Math.floor(u * 0.9) + Math.floor(vv * 0.9) * 2, [P.himmel, P.orange, P.laubH, P.rosa]); o.bias = 0.3; }); tub(m, x1 - 0.8, 18, 3); bench(m, 12, 25, 'x', RD); }
  if (lv >= 3) { m.box(25.4, 19, 0, 29.4, 22.4, 9, (o, u, vv, X, Y, Z, f) => { o.c = P.creme; o.sp = 0.2; if (vv > 7.4) { o.c = RD; } if (f === 'y' && u > 0.6 && u < 2.4 && vv > 0.8 && vv < 6.6) { o.c = lin('#3a4a7a'); if (vv > 5.6) { o.c = P.weiss; o.e = E(P.kalt, 1.6); } } if (f === 'y' && u > 2.8 && u < 3.6 && vv > 3 && vv < 5.4) { o.c = pick(Math.floor(vv * 1.4), [P.himmel, P.orange, P.rosa]); } }, mFlat(P.cremeD)); lampGlobe(m, 3.4, 28.4, 8, P.warm); }
  if (lv === 4) { bike(m, 6, 21.6, YL); tub(m, 3.2, 18.4, 6); }
  m.light(cx, y1 + 3, 7, 40, P.warm, 0.7, 'lamp'); m.sign = { X: b.xc, Y: sy, Z: b.z1 - 3, c: 'yellow' };
});

// ---------- BMX-Bahn „DIRT DEVILS TRACK“ (3×3): Erdhügel → Startrampe → Tribüne → Talrennen mit Zielbogen ----------
reg('bmx', 3, 3, [40, 46, 48, 52], (m, v, lv) => {
  const W = 48, H = 48, cx = 24, cy = 28, tc = pick(v, [P.rot, P.gelb, P.blau, P.orange]), D1 = lin('#8a6a48'), D2 = lin('#6e5236');
  const ring = (X, Y) => Math.hypot((X - cx) / 19, (Y - cy) / 15.5);
  const dirt = (o, X, Y, k) => { o.c = mulc(mixc(D1, D2, fbm(X * 0.25, Y * 0.25, 5021, 2)), (0.85 + H2(X, Y, 5022) * 0.28) * (k || 1)); if (hash(Math.floor(X * 1.2 + Y * 0.3), Math.floor(Y * 0.25), 5023) > 0.9) o.c = mulc(o.c, 0.8); };
  ground(m, W, H, (o, u, vv, X, Y) => { const d = ring(X, Y), tr = (d > 0.58 && d < 1) || (Y < 16 && Y > 5 && X > 17 && X < 31 && lv >= 2) || (lv === 1 && fbm(X * 0.2, Y * 0.2, 5024, 2) > 0.62 && d < 0.5); if (tr) { dirt(o, X, Y); if (lv >= 3 && (Math.abs(d - 0.6) < 0.018 || Math.abs(d - 0.985) < 0.012)) o.c = P.weiss; } else { const g = fbm(X * 0.2, Y * 0.2, 5025, 2); o.c = mulc(g > 0.5 ? P.rasen2 : P.rasen, 0.8 + H2(X, Y, 5026) * 0.32); } });
  // Erdhügel auf der Strecke (Sprünge) und Steilkurven
  const mound = (x, y, rx, ry, h, s) => m.ell(x, y, 0, rx, ry, h, (o, t, p, X, Y, Z) => { dirt(o, X, Y, 0.92 + Z / h * 0.2); o.dn = [(H2(X, Y, s) - 0.5) * 0.3, 0, 0]; }, null, 0.3);
  const J = [[24, 41.5, 3.4, 2.6, 2.6], [15, 39.6, 2.6, 2.4, 2], [33, 39.6, 2.6, 2.4, 2], [7, 28, 2.4, 3.4, 2.6], [41, 28, 2.4, 3.4, 2.6], [24, 15.6, 3, 2.2, 2], [12, 17.6, 2.6, 2.2, 1.8], [36, 17.6, 2.6, 2.2, 1.8]];
  J.slice(0, [3, 5, 7, 8][lv - 1]).forEach((j, i) => mound(j[0], j[1], j[2], j[3], j[4] * (lv === 1 ? 0.8 : 1), 5027 + i));
  if (lv >= 2) { mound(3.6, 38.5, 2.6, 5, 3.2, 5040); mound(44.4, 38.5, 2.6, 5, 3.2, 5041); }
  // Reifen als Streckenbegrenzung, Fähnchen
  for (let a = 0; a < 6.28; a += lv >= 3 ? 0.52 : 0.9) { const x = cx + Math.cos(a) * 19 * 0.5, y = cy + Math.sin(a) * 15.5 * 0.5; if (y < 21 && Math.abs(x - cx) < 5 && lv >= 2) continue; m.cyl(x, y, 1.1, 0, 0.9, o => { o.c = P.schwarz; o.sp = 0.2; }, (o, X, Y) => { o.c = Math.hypot(X, Y) < 0.5 ? P.rasen : P.anthr; }); }
  if (lv === 1) { for (const [x, y] of [[20, 26], [27, 30]]) m.cyl(x, y, 1.1, 0, 0.9, o => { o.c = P.schwarz; }, (o, X, Y) => { o.c = Math.hypot(X, Y) < 0.5 ? P.rasen : P.anthr; }); }
  // Startrampe hinten (ab 2): Holzgerüst mit schräger Bahn und Startgatter
  if (lv >= 2) { const rx0 = 18, rx1 = 30, top = lv >= 3 ? 8 : 6.4; m.box(rx0, 4, 0, rx1, 8, top, (o, u, vv) => { planks(o, u, vv, 5028, true); if ((u % 4) < 0.5) o.c = P.braunD; }, (o, u, vv) => planks(o, vv, u, 5029, false));
    for (let Y = 8; Y <= 16; Y += m.h5) { const z = top * (1 - (Y - 8) / 8); for (let X = rx0; X <= rx1; X += m.h5) { const o = m.reset(); planks(o, X, Y, 5030, false); if (Math.abs(X - cx) < 0.3) o.c = P.weiss; o.bias = 0.2; m.put(X, Y, z, 0, top / 8, 1); } for (let Z = 0; Z <= z; Z += m.h5) { const o = m.reset(); planks(o, Y, Z, 5031, true); m.put(rx1, Y, Z, 1, 0, 0); } }
    Q(m, 'y', 8.2, rx0, rx1, top, top + 1.6, (o, u, vv) => { o.c = (Math.floor(u / 1.5) % 2) ? tc : P.weiss; o.bias = 0.3; o.sp = 0.3; }); for (const q of [rx0 + 0.4, rx1 - 0.4]) m.tube([q, 4.4, top], [q, 4.4, top + 3.4], 0.3, o => { o.c = P.holzM; }); m.tube([rx0, 4.4, top + 3], [rx1, 4.4, top + 3], 0.25, o => { o.c = P.holzM; }); bmxBike(m, 20.6, 6, P.gelb); if (lv >= 3) bmxBike(m, 25.4, 6.4, P.blau); }
  // Schild hinten links / über der Rampe
  const b = lv === 1 ? sign(m, 4, 24, 0, 7, ['DIRT DEVILS'], { bg: P.creme, fg: lin('#7a2a1e'), rim: P.braun, post: P.braunD }) : sign(m, 3, 24, 0, (lv >= 3 ? 8 : 6.4) + 6.4, ['DIRT DEVILS', 'TRACK'], { bg: lin('#1c1c22'), fg: [tc === P.blau ? P.nCyan : P.nGelb, P.weiss], glow: lv >= 3 ? 1.5 : 0.5, rim: tc, rimGlow: lv === 4 ? 1.2 : 0, post: P.holzM, lamp: lv >= 3 ? P.nGelb : null, lampK: 0.5 });
  // Tribüne links (ab 3), Fahrer-Räder, Zielbogen (4)
  if (lv >= 3) { const n = lv === 4 ? 4 : 3; for (let k = 0; k < n; k++) m.box(2, 9.6 - k * 2 + 4, 0, 14.6, 11.6 - k * 2 + 4, (k + 1) * 1.7, (o, u, vv) => planks(o, u, vv, 5032, true), (o, u, vv) => { o.c = vv < 1.1 ? (k % 2 ? tc : P.weiss) : P.holzH; }); bmxBike(m, 34, 12, tc); flag(m, 2.6, 4.6, 15, tc, P.weiss); flag(m, 45.4, 4.6, 15, P.weiss, tc); bin(m, 16.6, 14, P.zGruen); }
  if (lv === 4) { for (const q of [16.2, 31.8]) m.box(q - 0.6, 44.2, 0, q + 0.6, 45.4, 12, (o, u, vv) => { o.c = (Math.floor(vv / 1.5) % 2) ? tc : P.weiss; }, mFlat(P.weiss)); Q(m, 'y', 45, 16, 32, 9.4, 12.6, (o, u, vv) => { o.c = (Math.floor(u / 1.6) + Math.floor(vv / 1.6)) % 2 ? P.schwarz : P.weiss; o.bias = 0.3; }); floodlight(m, 45.6, 46, 20, 1.3); floodlight(m, 2.4, 46, 20, 1.3); bmxBike(m, 36, 34.6, P.rot);
    m.box(34.5, 10, 0, 38.5, 12, 2.4, mFlat(P.holzM), mFlat(tc)); for (const [dx, h] of [[0.6, 2.4], [2, 3.4], [3.2, 1.8]]) { m.cyl(34.5 + dx, 11, 0.4, 2.4, 2.4 + h * 0.5, o => { o.c = P.gold; o.sp = 0.8; }); m.ell(34.5 + dx, 11, 2.8 + h * 0.5, 0.6, 0.6, 0.6, o => { o.c = P.gold; o.sp = 0.9; o.e = E(P.gold, 0.3); }); } }
  if (lv <= 2) { bmxBike(m, 36, 12, tc); bench(m, 6, 9, 'x', P.braun); }
  m.light(24, 20, 9, 50, P.warm, 0.4 + lv * 0.1, 'lamp'); m.sign = { X: 24, Y: 3, Z: b.z1 - 3, c: 'yellow' };
});

// ---------- Skatepark „THE CONCRETE WAVE“ (3×3): Holzrampe → Halfpipe → Betonschale → Flutlicht-Contest ----------
reg('skatepark', 3, 3, [44, 46, 48, 58], (m, v, lv) => {
  const W = 48, H = 48, GC = [P.nPink, P.nCyan, P.nGelb, P.nGruen, P.orange, P.nLila], wy = 4, whh = 13;
  const graf = (s, base) => (o, u, vv) => { const n = fbm(u * 0.22 + s, vv * 0.3, s, 3), k = Math.floor(fbm(u * 0.09, vv * 0.12 + 3, s + 5, 2) * 9); o.c = mulc(base, 0.9 + hash(Math.floor(u), Math.floor(vv), s) * 0.12); if (n > 0.52 && vv > 1.2) { o.c = mixc(GC[k % 6], [1, 1, 1], n > 0.66 ? 0.3 : 0); if (Math.abs(n - 0.535) < 0.015) o.c = P.schwarz; } };
  ground(m, W, H, (o, u, vv, X, Y) => { gBeton(5051)(o, u, vv, X, Y); if (lv === 1 && Math.abs(fbm(X * 0.15, Y * 0.15, 5052, 3) - 0.5) < 0.012) o.c = mulc(o.c, 0.6); if (X < 1.8 || Y > 46.2 || X > 46.2) LAWN(o, u, vv, X, Y); });
  // Graffiti-Mauer hinten mit Schriftzug
  walls(m, 2, wy - 1.4, 46, wy, 0, whh, (o, u, vv, X, Y, Z, f) => { if (f === 'x') { mWasch(P.beton, 5053)(o, u, vv); return; } graf(5054 + lv, P.beton)(o, u, vv); if (vv > whh - 0.8) o.c = P.betonD; }); m.top(2, wy - 1.4, 46, wy, whh, mFlat(P.betonD));
  Q(m, 'y', wy + 1, 6, 42, 1.4, 8.6 + 6.6, (o, u, vv) => { o.c = lin('#16161e'); o.bias = 0.3; if (u < 0.9 || u > 35.1 || vv < 0.9 || vv > 12.9) { o.c = lv >= 2 ? P.nPink : P.weiss; if (lv >= 3) o.e = E(P.nPink, 1.3); } });
  pixText(m, wy + 1, 24 - Math.floor(tw('CONCRETE') / 2), 9.4, textRows('CONCRETE'), lv >= 2 ? P.nCyan : P.weiss, lv >= 3 ? 1.8 : lv === 2 ? 0.6 : 0); pixText(m, wy + 1, 24 - Math.floor(tw('WAVE') / 2), 3.4, textRows('WAVE'), lv >= 2 ? P.nGelb : P.weiss, lv >= 3 ? 1.8 : lv === 2 ? 0.6 : 0);
  if (lv >= 3) m.light(24, wy + 4, 8, 50, P.nPink, 0.5, 'neon');
  // Viertelkreis-Rampe: Fläche + Seitenwange; dir = +1 steigt nach +X, −1 nach −X
  const quarter = (xa, ya, yb, R, hmax, dir, mat, side) => { for (let d = 0; d <= R; d += (m.K > 2 ? 0.2 : 0.4)) { const z = Math.min(hmax, R - Math.sqrt(Math.max(0, R * R - d * d))), X = xa + dir * d, sl = d / Math.sqrt(Math.max(0.05, R * R - d * d)); for (let Y = ya; Y <= yb; Y += m.h5) { const o = m.reset(); mat(o, d, Y - ya, X, Y); o.bias = 0.2; m.put(X, Y, z, -dir * sl, 0, 1); } for (let Z = 0; Z <= z; Z += m.h5) { const o = m.reset(); side(o, d, Z, X, yb, Z); m.put(X, yb, Z, 0, 1, 0); } }
    const zt = Math.min(hmax, R), xe = xa + dir * R; m.box(Math.min(xe, xe + dir * 3), ya, 0, Math.max(xe, xe + dir * 3), yb, zt, side, mat); m.tube([xe, ya, zt + 0.2], [xe, yb, zt + 0.2], 0.25, o => { o.c = P.chrom; o.sp = 0.8; }); };
  const woodT = (o, u, vv) => { o.c = mulc(P.holzH, (vv % 2) < 0.4 ? 0.8 : 0.95 + hash(Math.floor(u), Math.floor(vv / 2), 5055) * 0.1); o.sp = 0.15; }, woodS = (o, u, vv) => { planks(o, u, vv, 5056, false); }, conT = (o, u, vv, X, Y) => { o.c = mulc(lin('#c4c0b4'), 0.92 + H2(X, Y, 5057) * 0.1); o.sp = 0.25; }, conS = (o, u, vv) => { mWasch(P.beton, 5058)(o, u, vv); const n = fbm(u * 0.12, vv * 0.2, 5059, 2); if (n > 0.6 && vv > 0.8) o.c = mixc(GC[Math.floor(u / 9) % 6], P.beton, 0.25); };
  if (lv === 1) {   // Holz-Kicker, Rail, Hütchen
    quarter(18, 20, 28, 9, 4.4, 1, woodT, woodS); m.tube([8, 36, 1.8], [22, 36, 1.8], 0.3, o => { o.c = P.chrom; o.sp = 0.8; }); for (const px of [9, 15, 21]) m.tube([px, 36, 0], [px, 36, 1.8], 0.25, o => { o.c = P.blechD; });
  } else if (lv === 2) {   // Halfpipe aus Holz
    quarter(18, 18, 30, 8, 7, -1, woodT, woodS); quarter(30, 18, 30, 8, 7, 1, woodT, woodS); m.top(18, 18, 30, 30, 0.4, woodT);
    m.tube([8, 38, 1.8], [22, 38, 1.8], 0.3, o => { o.c = P.chrom; o.sp = 0.8; }); for (const px of [9, 15, 21]) m.tube([px, 38, 0], [px, 38, 1.8], 0.25, o => { o.c = P.blechD; });
  } else {   // Betonschale (Podest mit Mulde) + Halfpipe aus Beton + Funbox
    const bx = 14, by = 26, br = 11.5, bh = 4.6; m.cyl(bx, by, br, 0, bh, (o, u, vv) => conS(o, u, vv), (o, X, Y) => { const d = Math.hypot(X, Y) / br; if (d > 0.86) { o.c = mulc(lin('#d0ccc0'), 1.02); o.sp = 0.3; if (d > 0.94) o.c = P.nPink; return; } const sh = 0.5 + 0.5 * d * d + (X - Y) / br * 0.12; o.c = mulc(lin('#bcb8ac'), sh); o.sp = 0.3; if (Math.abs(d - 0.45) < 0.02) o.c = mulc(o.c, 0.9); });
    quarter(31, 28, 40, 7.4, 6.4, 1, conT, conS); quarter(31, 28, 40, 3, 3, -1, conT, conS);
    m.box(22, 40.4, 0, 30, 44, 1.6, conS, conT); m.tube([22.5, 42.2, 3.2], [29.5, 42.2, 3.2], 0.3, o => { o.c = P.chrom; o.sp = 0.8; }); for (const px of [23, 29]) m.tube([px, 42.2, 1.6], [px, 42.2, 3.2], 0.25, o => { o.c = P.blechD; });
  }
  // Skater-Kram: Rollbretter, Ghettoblaster, Hütchen, Bank, Getränkekiste
  skateb(m, 30, 34, P.nPink, 'x'); skateb(m, 9, 16, P.nGruen, 'y'); for (const [x, y] of [[36, 20], [38.6, 22], [41, 20.4]].slice(0, lv === 1 ? 3 : 2)) m.cone(x, y, 0.9, 0.2, 0, 2.2, (o, t, k) => { o.c = k > 0.4 && k < 0.65 ? P.weiss : P.orange; });
  if (lv >= 2) { boombox(m, 39, 9); bench(m, 34, 6.6, 'x', P.anthr); skateb(m, 42, 35, P.nGelb, 'x'); }
  if (lv >= 3) { bin(m, 44, 8, P.orange); crate(m, 3.4, 7, 0, 3, 2.4, 2, P.rot, [P.braunD, P.gruen]); bmxBike(m, 4, 41, P.nGelb); }
  if (lv === 4) {   // Contest: Flutlicht, Wimpel, kleine Tribüne, Siegerpodest
    floodlight(m, 2.6, 46, 24, 1.4); floodlight(m, 45.4, 46, 24, 1.4); floodlight(m, 45.4, 7, 24, 1);
    for (const px of [3, 45]) m.tube([px, 15.4, 0], [px, 15.4, 12], 0.3, o => { o.c = P.weiss; }); bunting(m, 3, 45, 15.4, 11.6, 16, GC);
    for (let k = 0; k < 3; k++) m.box(36, 11 - k * 1.8 + 3.6, 0, 46, 12.8 - k * 1.8 + 3.6, (k + 1) * 1.6, mFlat(P.betonD), (o, u, vv) => { o.c = vv < 1 ? GC[k] : P.beton; });
    for (const [dx, h, c] of [[0, 1.4, P.chrom], [2.2, 2.2, P.gold], [4.4, 1, lin('#b87a4a')]]) m.box(4 + dx, 34.6, 0, 6.2 + dx, 36.6, h, o => { o.c = P.weiss; }, mFlat(c)); }
  m.light(24, 24, 9, 54, P.warm, 0.35 + lv * 0.08, 'lamp'); m.sign = { X: 24, Y: wy + 1, Z: 9, c: 'pink' };
});

// ---------- Jugendzentrum „THE HANGOUT“ (2×2): Baracke + Sofa → Tischfußball → Proberaum → eigene Festival-Bühne ----------
reg('hangout', 2, 2, [50, 52, 56, 58], (m, v, lv) => {
  const W = 32, H = 32, x0 = 4, x1 = lv >= 3 ? 28 : 24, y0 = 4, y1 = 14, wh = 10.4, GC = [P.nPink, P.nCyan, P.nGelb, P.nGruen, P.orange, P.nLila], bc = pick(v, [P.tuerkis, P.orange, P.flieder, P.gelb]);
  ground(m, W, H, (o, u, vv, X, Y) => { if (Y > 14.5 && (lv >= 2 || fbm(X * 0.25, Y * 0.25, 5061, 2) > 0.4)) { GRAVEL(o, u, vv, X, Y); if (lv >= 3) gBeton(5062)(o, u, vv, X, Y); } else LAWN(o, u, vv, X, Y); });
  const graf = (o, u, vv, X, Y, Z, f) => { mBlech(lin('#c8c2b0'), 5063)(o, u, vv, X, Y, Z, f); if (Z < 1.4) { o.c = P.betonD; return; } const n = fbm(u * 0.25 + (f === 'x' ? 9 : 0), vv * 0.3, 5064 + lv, 3), k = Math.floor(fbm(u * 0.1, vv * 0.12 + 5, 5065, 2) * 9 + (f === 'x' ? 2 : 0)); if (n > 0.5 && vv < wh - 1.2 && lv >= 1) { o.c = mixc(GC[k % 6], [1, 1, 1], n > 0.64 ? 0.3 : 0); o.dn = null; if (Math.abs(n - 0.515) < 0.015) o.c = P.schwarz; } if (Z > wh - 1.2) { o.c = bc; o.dn = null; } };
  walls(m, x0, y0, x1, y1, 0, wh, graf); flat(m, x0, y0, x1, y1, wh, 0.8, rBlech(P.blech, 5066), mFlat(bc));
  door(m, 'y', y1, x0 + 9.4, 3.6, 7.6, { col: bc, fr: P.anthr, step: 0 }); win(m, 'y', y1, x0 + 2.4, 4, 4.4, 3.8, { fr: P.anthr, lit: 1, glow: P.nPink, bars: 1, sill: 0, light: 0.5 }); win(m, 'y', y1, x0 + 14.6, 4, 4, 3.8, { fr: P.anthr, lit: 0.8, glow: P.nCyan, bars: 1, sill: 0 }); win(m, 'x', x1, y0 + 3, 4, 4, 3.8, { fr: P.anthr, lit: 0.7, glow: P.warm, sill: 0 });
  // Dachschild (bunt gesprüht)
  const b = sign(m, y1 - 1, (x0 + x1) / 2, wh + 0.8, wh + 2, ['THE', 'HANGOUT'], { bg: lin('#1c1c22'), fg: [P.nGelb, P.nPink], glow: lv >= 3 ? 1.8 : lv === 2 ? 0.9 : 0.3, rim: lv >= 2 ? P.nCyan : null, rimGlow: lv >= 3 ? 1.4 : 0, lamp: lv >= 2 ? P.nPink : null, lampK: 0.5 });
  // altes Sofa vor der Tür, Kabeltrommel-Tisch
  const sofa = (x, y, c) => { m.box(x, y, 0, x + 6.4, y + 2.6, 1.6, mFlat(mulc(c, 0.8)), (o, u, vv) => { o.c = mulc(c, (u % 3.2) < 0.4 ? 0.8 : 1.05); }); m.box(x, y, 1.6, x + 6.4, y + 0.9, 3.4, mFlat(mulc(c, 0.9)), mFlat(c)); for (const dx of [0, 5.6]) m.box(x + dx, y, 1.6, x + dx + 0.8, y + 2.6, 2.6, mFlat(mulc(c, 0.85)), mFlat(c)); };
  sofa(x0 + 0.6, 16.4, pick(v, [lin('#8a5a3a'), lin('#6a7a3a'), lin('#8a3a4a'), lin('#4a5a7a')])); m.cyl(x0 + 10.6, 18.6, 1.7, 0, 1.8, (o, u, vv) => { o.c = mulc(P.holzM, (Math.floor(u * 1.2) % 2) ? 0.85 : 1); }, o => { o.c = P.holzH; }); bmxBike(m, 20, 16.6, P.rot);
  if (lv >= 2) {   // Tischfußball unter Vordach, Lichterkette, Tischtennis
    awning(m, 'y', y1, x0 + 14, x1 - 0.4, wh - 0.6, 4.4, 1.4, bc, P.weiss, 2); const kx = 17, ky = 22; m.box(kx, ky, 2.2, kx + 6, ky + 3.4, 3.6, (o, u, vv) => { o.c = mulc(P.holzM, 0.9); if (vv > 0.9) o.c = P.blau; }, (o, u, vv) => { const e = u < 0.5 || u > 5.5 || vv < 0.5 || vv > 2.9; o.c = e ? P.holzM : P.gruen; if (!e && (Math.abs(u - 3) < 0.2)) o.c = P.weiss; if (!e && (Math.floor(u * 1.1) % 2) && (Math.floor(vv * 1.3) % 2)) o.c = (u < 3) ? P.rot : P.gelb; }); for (const [dx, dy] of [[0.4, 0.4], [5.6, 0.4], [0.4, 3], [5.6, 3]]) m.tube([kx + dx, ky + dy, 0], [kx + dx, ky + dy, 2.2], 0.25, mFlat(P.anthr)); for (const dx of [1.2, 3, 4.8]) m.tube([kx + dx, ky - 0.8, 3.9], [kx + dx, ky + 4.2, 3.9], 0.15, o => { o.c = P.chrom; o.sp = 0.8; });
    for (const px of [2, 30]) m.tube([px, 30.4, 0], [px, 30.4, 8.2], 0.3, o => { o.c = P.anthr; }); bulbs(m, 2, 30, 30.4, 7.4, 10); skateb(m, 4, 23, P.nGruen, 'x'); boombox(m, x0 + 8.6, 21.4); }
  if (lv >= 3) {   // Proberaum: Anbau-Tür mit Notenschild, Boxenturm, Neon-Gitarre an der Wand
    for (const z of [0, 3]) m.box(x1 - 3.6, y1 + 0.6, z, x1 - 0.6, y1 + 2.8, z + 3, (o, u, vv, X, Y, Z, f) => { o.c = P.schwarz; if (f === 'y') { const d = Math.hypot(u - 1.5, vv - 1.5); if (d < 1.1) o.c = d < 0.4 ? P.chrom : P.anthr; } }, mFlat(P.anthr));
    const gx = x0 + 21, gz = 4.4; neon(m, [[gx, y1 + 0.5, gz], [gx + 1.6, y1 + 0.5, gz + 0.9], [gx + 1.6, y1 + 0.5, gz + 2.2], [gx, y1 + 0.5, gz + 1.6], [gx, y1 + 0.5, gz]], P.nGelb, 0.3); neon(m, [[gx + 0.9, y1 + 0.5, gz + 2], [gx + 2.4, y1 + 0.5, gz + 5]], P.nPink, 0.3); m.light(gx + 1, y1 + 2, gz + 2, 26, P.nGelb, 0.5, 'neon'); antenna(m, x0 + 3, y0 + 3, wh + 0.8, 8); }
  if (lv === 4) {   // Festival-Bühne vorne rechts: Podest, Traverse mit Scheinwerfern, Banner
    const sx0 = 3, sx1 = 15, sy0 = 23.4, sy1 = 29; m.box(sx0, sy0, 0, sx1, sy1, 1.8, (o, u, vv) => { o.c = P.schwarz; if (vv > 1.3) o.c = P.anthr; }, (o, u, vv) => planks(o, u, vv, 5067, true)); for (const px of [sx0 + 0.4, sx1 - 0.4]) m.tube([px, sy0 + 0.4, 1.8], [px, sy0 + 0.4, 11], 0.35, o => { o.c = P.blech; o.sp = 0.5; }); m.tube([sx0 + 0.4, sy0 + 0.4, 11], [sx1 - 0.4, sy0 + 0.4, 11], 0.4, o => { o.c = P.blech; o.sp = 0.5; });
    [P.nPink, P.nCyan, P.nGelb, P.nGruen].forEach((c, k) => { const lx = sx0 + 2 + k * 2.7; m.ell(lx, sy0 + 0.6, 10.2, 0.7, 0.7, 0.7, o => { o.c = mixc(c, [1, 1, 1], 0.4); o.e = E(c, 2.6); }); m.light(lx, sy0 + 2.5, 7, 22, c, 0.5, 'lamp'); });
    m.box(sx0 + 1, sy0 + 1, 1.8, sx0 + 2.8, sy0 + 2.4, 4.4, (o, u, vv, X, Y, Z, f) => { o.c = P.schwarz; if (f === 'y' && Math.hypot(u - 0.9, vv - 1.3) < 0.7) o.c = P.anthr; }, mFlat(P.anthr)); m.cyl(sx0 + 8.6, sy0 + 2, 1, 1.8, 3.2, o => { o.c = P.rot; o.sp = 0.5; }, o => { o.c = P.creme; }); m.cyl(sx0 + 6.6, sy0 + 2.6, 0.7, 1.8, 2.8, o => { o.c = P.rot; o.sp = 0.5; }, o => { o.c = P.creme; }); m.tube([sx0 + 4.4, sy0 + 3.4, 1.8], [sx0 + 4.4, sy0 + 3.4, 5.2], 0.15, mFlat(P.chrom));
    flag(m, 29.6, 20, 14, P.nPink, P.nGelb); }
  m.light(16, 18, 7, 44, P.warm, 0.6 + lv * 0.08, 'lamp'); m.sign = { X: (x0 + x1) / 2, Y: y1, Z: b.z1 - 3, c: 'pink' };
});

// ---------- Villa mit Pool „POOL VILLA“ (3×3): Bungalow + kleiner Pool → Terrasse + Sprungbrett → Obergeschoss + Garage → Poolhaus, Palmen, Unterwasserlicht ----------
reg('villa', 3, 3, [50, 52, 64, 66], (m, v, lv) => {
  const W = 48, H = 48, wc = pick(v, [P.weiss, P.creme, P.rosa, P.weiss]), ac = pick(v, [P.tuerkis, P.koralle, P.tuerkisD, P.flieder]), fh = 10, up = lv >= 3, x0 = 4, x1 = 28, y0 = 4, y1 = 18, PW = lin('#2f9ab8'), PW2 = lin('#8fe0ee');
  const px0 = lv === 1 ? 30 : 26, px1 = 44, py0 = lv === 1 ? 27 : 25, py1 = lv === 1 ? 38 : 42;
  ground(m, W, H, (o, u, vv, X, Y) => { const terr = X > px0 - 3.4 && X < px1 + 2.4 && Y > py0 - 3 && Y < py1 + 2.4, path = (Y > 18.4 && Y < 24 && X > 8 && X < px0 - 2) || (X > 9 && X < 14.5 && Y >= 24), drive = lv >= 3 && X > 31 && X < 44 && Y > 18.4 && Y < py0 - 3;
    if (lv >= 2 && terr) { o.c = mulc((Math.floor(X / 3) + Math.floor(Y / 3)) % 2 ? lin('#e8d8c0') : lin('#d8c4a8'), 0.94 + H2(X, Y, 5071) * 0.08); o.sp = 0.1; } else if (terr && X > px0 - 1.6 && X < px1 + 1.4 && Y > py0 - 1.6 && Y < py1 + 1.4) PAVE(o, u, vv, X, Y); else if (path) PAVE(o, u, vv, X, Y); else if (drive) gBeton(5072)(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  // Haus: weiß verputzt, Flachdach mit Farbkante, große Glasfront zur Terrasse
  const wall = h => (o, u, vv, X, Y, Z) => { mPutz(wc, 5073, mulc(wc, 0.8))(o, u, vv, X, Y, Z); if (Z > h - 1.4) { o.c = ac; o.sp = 0.3; } };
  walls(m, x0, y0, x1, y1, 0, fh, wall(up ? 99 : fh)); if (!up) flat(m, x0, y0, x1, y1, fh, 1, rKies(P.kies, 5074), mFlat(ac));
  vit(m, 'y', y1, x0 + 11, x1 - 1.4, 1.2, 8, { fr: P.anthr, mull: 4.2, lit: 0.9, light: 0.9, inner: (o, u, vv) => { if (vv < 2.4 && u > 2 && u < 8) { o.c = ac; o.e = E(ac, 0.4); } if (Math.hypot(u - 10.4, vv - 4.6) < 0.8) { o.c = P.nGelb; o.e = E(P.warm, 1.8); } } });
  door(m, 'y', y1, x0 + 5.4, 3.8, 8, { col: ac, fr: P.weiss, glass: 1, stepC: P.stein }); win(m, 'y', y1, x0 + 1.2, 3.4, 3, 4.4, { fr: P.anthr, lit: 0.7, sill: 0 }); win(m, 'x', x1, y0 + 2.4, 2.4, 5, 5.4, { fr: P.anthr, lit: 0.9, bars: 1, sill: 0, light: 0.5 }); win(m, 'x', x1, y0 + 9, 2.4, 3.4, 5.4, { fr: P.anthr, lit: 0.5, bars: 0, sill: 0 });
  let rz = fh + 1;
  if (up) {   // Obergeschoss links, Dachterrasse rechts mit Geländer
    const ux1 = 19, uh = fh * 2; walls(m, x0, y0, ux1, y1, fh, uh, wall(uh)); flat(m, x0, y0, ux1, y1, uh, 1, rKies(P.kies, 5075), mFlat(ac)); m.top(ux1, y0, x1, y1, fh, (o, u, vv, X, Y) => { o.c = mulc((Math.floor(X / 2.4) + Math.floor(Y / 2.4)) % 2 ? lin('#e8d8c0') : lin('#d8c4a8'), 1); });
    for (const q of [[ux1, y1, x1, y1], [x1, y0, x1, y1]]) { m.tube([q[0], q[1], fh + 2.6], [q[2], q[3], fh + 2.6], 0.25, o => { o.c = P.chrom; o.sp = 0.8; }); } for (let X = ux1; X <= x1; X += 3) m.tube([X, y1, fh], [X, y1, fh + 2.6], 0.2, o => { o.c = P.chrom; }); for (let Y = y0; Y <= y1; Y += 3.5) m.tube([x1, Y, fh], [x1, Y, fh + 2.6], 0.2, o => { o.c = P.chrom; });
    win(m, 'y', y1, x0 + 2, fh + 2.4, 5, 5.2, { fr: P.anthr, lit: 1, bars: 1, sill: 0 }); win(m, 'y', y1, x0 + 9, fh + 2.4, 4.4, 5.2, { fr: P.anthr, lit: 0.3, bars: 1, sill: 0 }); vit(m, 'x', ux1, y0 + 2.6, y1 - 2.6, fh + 1, fh + 8, { fr: P.anthr, mull: 4.4, lit: 0.9, light: 0.6 });
    parasol(m, 24, 9, ac); m.box(21.4, 12.6, fh, 24.4, 14, fh + 0.9, mFlat(P.weiss), (o, u) => { o.c = (Math.floor(u * 1.4) % 2) ? ac : P.weiss; }); dish(m, x0 + 3, y0 + 3, uh + 1); rz = uh + 1;
    // Garage rechts mit Sportwagen
    const g0 = 31, g1 = 44, gy0 = 5, gy1 = 15, gh = 8.4; walls(m, g0, gy0, g1, gy1, 0, gh, wall(gh)); flat(m, g0, gy0, g1, gy1, gh, 0.8, rKies(P.kies, 5076), mFlat(ac)); Q(m, 'y', gy1 + 0.2, g0 + 1.6, g1 - 1.6, 0, 6.6, (o, u, vv) => { o.bias = 0.25; o.c = mulc(P.weiss, (vv % 1.3) < 0.35 ? 0.78 : 1); if (lv === 4 && vv > 4.2 && vv < 5.4 && (u % 2.4) > 0.6) { o.c = P.glas; o.e = E(P.warm, 0.7); } });
    const cx = 34, cy = 19.6, cc = pick(v, [P.rot, P.weiss, P.gelb, P.schwarz]); m.box(cx, cy, 0.8, cx + 8, cy + 3.6, 2.3, o => { o.c = cc; o.sp = 0.7; o.sh = 50; }); m.box(cx + 2.4, cy + 0.3, 2.3, cx + 5.4, cy + 3.3, 3.4, o => { o.c = P.glasT; o.sp = 0.9; }, o => { o.c = cc; o.sp = 0.7; }); wheel(m, 'y', cx + 1.6, cy + 3.6, 0.9, 0.9, 0.6, P.chrom); wheel(m, 'y', cx + 6.4, cy + 3.6, 0.9, 0.9, 0.6, P.chrom); m.box(cx - 0.3, cy + 0.2, 2.3, cx + 0.5, cy + 3.4, 2.8, mFlat(cc));
  }
  // Dachschild (schlicht, Messing auf Weiß)
  const b = sign(m, y1 - 1, up ? 12 : 16, rz, rz + 1.2, ['POOL VILLA'], { bg: P.weiss, fg: lin('#7a5a1e'), glow: lv === 4 ? 0.6 : lv === 3 ? 0.3 : 0, rim: P.gold, post: P.chrom, lamp: lv === 4 ? P.warm : null, lampK: 0.4 });
  // Pool
  ring(m, px0, py0, px1, py1, 0, 1, (o, u, vv) => { o.c = mulc(P.weiss, vv > 0.6 ? 1 : 0.85); }); m.top(px0 + 1, py0 + 1, px1 - 1, py1 - 1, 0.6, (o, u, vv, X, Y) => { o.c = mixc(PW, PW2, 0.25 + 0.5 * fbm(X * 0.45, Y * 0.45, 5077, 2)); o.sp = 0.9; o.sh = 60; o.e = E(P.nCyan, lv === 4 ? 0.9 : 0.15); o.noH = true; if (lv >= 2 && Math.abs(Y - (py0 + 4.4)) < 0.25 && (X % 2) < 1) o.c = P.weiss; });
  if (lv === 4) m.light((px0 + px1) / 2, (py0 + py1) / 2, 3, 44, P.nCyan, 0.9, 'lamp');
  for (const dx of [0, 1.4]) m.poly([[px1 - 3 + dx, py0 + 1.6, 0.6], [px1 - 3 + dx, py0 + 0.6, 2.6], [px1 - 3 + dx, py0 - 0.6, 1]], 0.2, o => { o.c = P.chrom; o.sp = 0.8; });
  const lounger = (x, y, c) => { m.box(x, y, 0.6, x + 2, y + 4.4, 1.2, mFlat(P.weiss), (o, u, vv) => { o.c = (Math.floor(vv * 1.2) % 2) ? c : P.weiss; }); m.box(x, y, 1.2, x + 2, y + 1, 2.4, mFlat(c), mFlat(c)); };
  lounger(px0 - 3, py0 + 3, ac);
  if (lv >= 2) { lounger(px0 - 3, py0 + 9, P.gelb); parasol(m, px0 - 2, py0 + 7.6, ac); m.box(px1 - 6, py1 - 1.6, 1, px1 - 4.4, py1 + 1.6, 1.5, mFlat(P.blech), mFlat(P.himmel)); m.box(px1 - 6, py1 + 0.6, 0, px1 - 4.4, py1 + 1.6, 1, mFlat(P.blechD)); hedge(m, 0.6, 0.6, 47.4, 2, 3, 5078); hedge(m, 0.6, 0.6, 2, 44, 3, 5079); m.ell(px0 + 6, py0 + 6, 0.9, 1.4, 1.4, 0.5, (o, t) => { o.c = (Math.floor(t * 1.6) % 2) ? P.rot : P.weiss; o.sp = 0.4; }); }
  else { hedge(m, 0.6, 0.6, 47.4, 2, 2.4, 5078); }
  if (lv >= 3) { palm(m, 22, 30, 10); flowers(m, 3, 20, 7.4, 23, [P.rosa, P.weiss, P.flieder], 5080); lampGlobe(m, 16.4, 26, 7, P.warm); }
  if (lv === 4) {   // Poolhaus mit Bar, zweite Palme, Springbrunnen-Schale, Gartentor
    const a0 = 5, a1 = 18, b0 = 34, b1 = 42, ah = 7.6; walls(m, a0, b0, a1, b1, 0, ah, wall(ah)); flat(m, a0, b0, a1, b1, ah, 0.8, rKies(P.kies, 5081), mFlat(ac)); vit(m, 'x', a1, b0 + 1.2, b1 - 1.2, 3, 6.4, { fr: P.anthr, mull: 99, lit: 1, light: 0.7, glow: P.nPink, inner: (o, u, vv) => { if (vv < 1.2) { o.c = P.braun; o.e = E(P.braun, 0.3); } else if (vv > 1.6 && vv < 2.6 && (u % 1.2) > 0.6) { o.c = pick(Math.floor(u), [P.nGruen, P.nGelb, P.nRot, P.nCyan]); o.e = E(o.c, 1.2); } } }); sideDoor(m, 'y', b1, a0 + 2, 3.2, 6.4, { col: ac, fr: P.weiss, step: 0 }); neon(m, [[a1 + 0.3, b0, ah - 1], [a1 + 0.3, b1, ah - 1]], P.nPink, 0.3);
    palm(m, 44.4, 44.6, 11); palm(m, 4.4, 28.6, 9); m.cyl(19.6, 21.2, 1.8, 0, 1.6, o => { o.c = P.stein; }, o => { o.c = PW2; o.sp = 0.9; o.e = E(P.nCyan, 0.3); }); m.cyl(19.6, 21.2, 0.4, 1.6, 3.4, o => { o.c = P.stein; }); m.ell(19.6, 21.2, 3.8, 0.7, 0.7, 0.5, o => { o.c = P.weiss; o.e = E(P.kalt, 0.4); });
    for (const q of [8, 15.6]) m.box(q - 0.8, 45.4, 0, q + 0.8, 47, 5, (o, u, vv) => { o.c = mulc(wc, vv > 4.2 ? 1 : 0.92); if (vv > 4.2) o.c = ac; }, mFlat(ac)); for (const q of [8, 15.6]) { m.ell(q, 46.2, 5.8, 0.9, 0.9, 0.9, o => { o.c = P.weiss; o.e = E(P.warm, 2); }); m.light(q, 47, 5, 22, P.warm, 0.5, 'lamp'); } }
  m.light(18, y1 + 4, 7, 46, P.warm, 0.7, 'lamp'); m.sign = { X: b.xc, Y: y1, Z: b.z1 - 3, c: 'gold' };
});

// ---------- Freibad „LAKE LIDO“ (3×3): Badeteich mit Steg → Becken + Kabinen → Sprungturm + Rutsche + Kiosk → Kinderbecken, Neon, Lichterketten ----------
reg('lido', 3, 3, [46, 48, 58, 62], (m, v, lv) => {
  const W = 48, H = 48, PW = lin('#2a8eb0'), PW2 = lin('#86dcec'), LK = lin('#2f6a70'), LK2 = lin('#5a9a94'), ac = pick(v, [P.tuerkis, P.koralle, P.blau, P.gelb]), pool = lv >= 2, px0 = 5, px1 = 37, py0 = 22, py1 = 41;
  const inLake = (X, Y) => ((X - 23) / 17) ** 2 + ((Y - 31) / 10.5) ** 2 + (fbm(X * 0.3, Y * 0.3, 5091, 2) - 0.5) * 0.5 < 1;
  ground(m, W, H, (o, u, vv, X, Y) => { if (!pool) { const d = ((X - 23) / 17) ** 2 + ((Y - 31) / 10.5) ** 2 + (fbm(X * 0.3, Y * 0.3, 5091, 2) - 0.5) * 0.5; if (d < 1) { o.c = mixc(LK, LK2, 0.2 + 0.5 * fbm(X * 0.3, Y * 0.5, 5092, 2)); if (d > 0.86) o.c = mixc(o.c, P.stroh, 0.45); o.sp = 0.9; o.sh = 50; return; } if (d < 1.22) { SAND(o, u, vv, X, Y); return; } LAWN(o, u, vv, X, Y); return; }
    const deck = X > px0 - 3 && X < px1 + 3 && Y > py0 - 3 && Y < py1 + 3; if (deck) { o.c = mulc((Math.floor(X / 3) + Math.floor(Y / 3)) % 2 ? lin('#e4d6bc') : lin('#d4c2a4'), 0.94 + H2(X, Y, 5093) * 0.08); o.sp = 0.1; } else if (Y > 14.6 && Y <= py0 - 3 && X > 12 && X < 36) PAVE(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  // Eingangsgebäude hinten: Holzhütte (1) → Kassenhaus mit Drehkreuz (2+)
  const hx0 = pool ? 12 : 17, hx1 = pool ? 36 : 31, hy0 = 4, hy1 = pool ? 13 : 12, wh = pool ? 9.6 : 8, hc = 24;
  const wall = pool ? (o, u, vv, X, Y, Z) => { mPutz(P.weiss, 5094, P.betonD)(o, u, vv, X, Y, Z); if (Z < 3) { o.c = mulc(ac, (u % 2) < 0.4 ? 0.82 : 1); } if (Z > wh - 1.4) { o.c = ac; o.sp = 0.3; } } : (o, u, vv) => planks(o, u, vv, 5095, false);
  walls(m, hx0, hy0, hx1, hy1, 0, wh, wall); if (pool) flat(m, hx0, hy0, hx1, hy1, wh, 1, rKies(P.kies, 5096), mFlat(ac)); else m.roofX(hx0, hy0, hx1, hy1, wh, 3.6, 1.4, rTiles(TILES[1], 5097), wall);
  if (pool) { Q(m, 'y', hy1 + 0.2, hc - 3, hc + 3, 0, 7.4, (o, u, vv) => { o.bias = 0.25; o.c = lin('#20262e'); o.e = E(P.warm, 0.3); if (u < 0.5 || u > 5.5 || vv > 6.9) { o.c = P.weiss; o.e = null; } }); for (const q of [hc - 1.4, hc + 1.4]) { m.tube([q, hy1 + 1.4, 0], [q, hy1 + 1.4, 3], 0.3, o => { o.c = P.chrom; o.sp = 0.8; }); m.tube([q - 1, hy1 + 1.4, 2.6], [q + 1, hy1 + 1.4, 2.6], 0.2, o => { o.c = P.chrom; o.sp = 0.8; }); } m.door = [hc / 16, (hy1 + 3) / 16];
    vit(m, 'y', hy1, hx0 + 1.4, hc - 4.4, 3.4, 7.4, { mull: 99, light: 0.7, inner: (o, u, vv) => { if (vv < 1.2) { o.c = P.creme; o.e = E(P.creme, 0.4); } } }); vit(m, 'y', hy1, hc + 4.4, hx1 - 1.4, 3.4, 7.4, { mull: 3.6, light: 0.6, inner: items([P.rot, P.gelb, P.himmel, P.orange, P.weiss], 1) }); win(m, 'x', hx1, hy0 + 2.4, 3.6, 4, 3.6, { fr: P.weiss, lit: 0.8, sill: 0 }); }
  else { door(m, 'y', hy1, hc - 1.8, 3.6, 6.8, { col: ac, fr: P.creme, step: 0 }); win(m, 'y', hy1, hc + 3, 3.2, 3, 3.2, { fr: P.creme, lit: 0.9, light: 0.5 }); win(m, 'y', hy1, hc - 6, 3.2, 3, 3.2, { fr: P.creme, lit: 0.4 }); }
  const b = sign(m, pool ? hy1 - 1 : 8, hc, pool ? wh + 1 : wh + 3, pool ? wh + 2.2 : wh + 4.4, ['LAKE LIDO'], { bg: lv >= 3 ? lin('#12283a') : P.weiss, fg: lv >= 3 ? P.nCyan : P.blau, glow: lv >= 3 ? 1.9 : lv === 2 ? 0.5 : 0, rim: lv >= 3 ? P.nPink : ac, rimGlow: lv === 4 ? 1.5 : lv === 3 ? 0.8 : 0, lamp: lv >= 3 ? P.nCyan : null, lampK: 0.5, post: pool ? P.anthr : P.braunD });
  if (lv >= 3) for (const dx of [-1, 1]) { const wx = hc + dx * 21; neon(m, [[wx - 2.4, hy1 - 1, wh + 5], [wx - 1.2, hy1 - 1, wh + 6.2], [wx, hy1 - 1, wh + 5], [wx + 1.2, hy1 - 1, wh + 6.2], [wx + 2.4, hy1 - 1, wh + 5]], P.nCyan, 0.3); }
  if (!pool) {   // Badeteich: Holzsteg, Schilf, Ruderboot, Handtücher
    m.box(20, 17, 0, 24, 27, 1.4, (o, u, vv) => planks(o, u, vv, 5098, true), (o, u, vv) => planks(o, vv, u, 5099, false)); for (const [qx, qy] of [[20.4, 22], [23.6, 22], [20.4, 26.6], [23.6, 26.6]]) m.tube([qx, qy, 0], [qx, qy, 2.4], 0.4, o => { o.c = P.braunD; });
    for (let k = 0; k < 16; k++) { const a = k * 0.42 + 2.2, rx = 23 + Math.cos(a) * 16.4, ry = 31 + Math.sin(a) * 10; if (ry > 36 || k % 3 === 0) m.tube([rx, ry, 0], [rx + 0.3, ry, 3 + (k % 3)], 0.25, o => { o.c = C.reed; }); }
    m.ell(31, 33, 0.6, 3.4, 1.5, 1.2, (o, t, p) => { o.c = p < 1.2 ? P.braunD : mulc(P.rot, 0.9); }, null, 0.3); for (const [tx, ty, c] of [[8, 20.6, P.rot], [36, 19.4, P.gelb]]) gnd(m, tx, ty, tx + 2.4, ty + 4.4, (o, u, vv) => { o.c = (Math.floor(vv * 1.2) % 2) ? c : P.weiss; }); parasol(m, 39.6, 22, ac); tree(m, 6, 8, 0.7, P.laub, P.laub2, P.laubH, 5100); tree(m, 41, 9, 0.62, P.hecke, P.laub, P.laub2, 5101);
  } else {   // Schwimmbecken mit Bahnen
    ring(m, px0, py0, px1, py1, 0, 1, (o, u, vv) => { o.c = mulc(P.weiss, vv > 0.6 ? 1 : 0.85); }); m.top(px0 + 1, py0 + 1, px1 - 1, py1 - 1, 0.6, (o, u, vv, X, Y) => { o.c = mixc(PW, PW2, 0.25 + 0.5 * fbm(X * 0.4, Y * 0.4, 5102, 2)); o.sp = 0.9; o.sh = 60; o.e = E(P.nCyan, lv === 4 ? 0.5 : 0.12); o.noH = true; const ln = (Y - py0 - 1) % 4.25; if (X < px1 - 9 && ln > 3.9 && (X % 3) < 1.5) o.c = (Math.floor(X / 3) % 2) ? P.rot : P.weiss; if (X < px1 - 9 && Math.abs(ln - 2) < 0.2) o.c = mulc(o.c, 0.72); });
    for (let k = 0; k < 4; k++) { const sy2 = py0 + 2 + k * 4.25; m.box(px0 - 1.6, sy2, 0, px0, sy2 + 1.6, 1.8, mFlat(P.weiss), (o, u, vv) => { o.c = u < 0.5 ? ac : P.weiss; }); }
    if (lv === 4) m.light(21, 31, 4, 50, P.nCyan, 0.45, 'lamp');
    // Umkleidekabinen (gestreift) links hinten, Bademeister-Hochsitz
    for (let k = 0; k < (lv >= 3 ? 3 : 4); k++) { const cx0 = 2 + k * 3.2, c = [P.rot, P.blau, P.gelb, P.tuerkis][k]; m.box(cx0, 5, 0, cx0 + 3, 9, 7, (o, u, vv, X, Y, Z, f) => { o.c = (Math.floor(u / 0.9) % 2) ? c : P.weiss; if (f === 'y' && vv > 5.6) o.c = c; if (f === 'y' && Math.abs(u - 1.5) < 0.2 && vv < 5.4) o.c = mulc(c, 0.6); }, mFlat(c)); }
    const lx = px1 + 4.4, ly = py0 + 4; for (const [dx, dy] of [[0, 0], [2, 0], [0, 2], [2, 2]]) m.tube([lx + dx, ly + dy, 0], [lx + dx * 0.8 + 0.2, ly + dy * 0.8 + 0.2, 6], 0.25, o => { o.c = P.weiss; }); m.box(lx, ly, 6, lx + 2, ly + 2, 6.6, mFlat(P.weiss), mFlat(P.rot)); m.box(lx, ly, 6.6, lx + 2, ly + 0.5, 8.6, mFlat(P.weiss)); m.ell(lx + 2.6, ly + 1, 7.4, 1, 0.4, 1, (o, t, p) => { o.c = (Math.floor(p * 2.5) % 2) ? P.rot : P.weiss; });
    for (const [tx, ty, c] of [[40.4, 36, P.rot], [43.6, 30, P.gelb], [2.6, 44, P.flieder]]) gnd(m, tx, ty, tx + 2.4, ty + 4.4, (o, u, vv) => { o.c = (Math.floor(vv * 1.2) % 2) ? c : P.weiss; }); parasol(m, 44, 37.6, ac); tree(m, 42.6, 6.6, 0.62, P.laub, P.laub2, P.laubH, 5103);
  }
  if (lv >= 3) {   // Sprungturm (rechts am Becken), Rutsche (links), Kiosk
    const tx = px1 - 4.6, ty = py0 - 2.4, th = lv === 4 ? 13 : 9; for (const [dx, dy] of [[0, 0], [3, 0], [0, 2], [3, 2]]) m.tube([tx + dx, ty + dy, 0], [tx + dx, ty + dy, th], 0.3, o => { o.c = P.weiss; o.sp = 0.3; }); for (let z = 1.6; z < th; z += 1.6) m.tube([tx, ty, z], [tx + 3, ty, z], 0.18, o => { o.c = P.blech; });
    m.box(tx - 0.3, ty - 0.3, th, tx + 3.3, ty + 6.6, th + 0.6, mFlat(P.weiss), (o, u, vv) => { o.c = vv > 2.6 ? ac : P.weiss; }); if (lv === 4) m.box(tx - 0.3, ty - 0.3, 5, tx + 3.3, ty + 5, 5.6, mFlat(P.weiss), (o, u, vv) => { o.c = vv > 2.6 ? P.gelb : P.weiss; }); m.tube([tx, ty, th + 2.4], [tx + 3, ty, th + 2.4], 0.2, o => { o.c = P.chrom; o.sp = 0.8; });
    // Rutsche: Turm + gebogene Röhre ins Becken
    const sx = 9, sy2 = py0 - 3.4, sh = lv === 4 ? 12 : 8.4; for (const [dx, dy] of [[0, 0], [2.6, 0], [0, 2.6], [2.6, 2.6]]) m.tube([sx + dx, sy2 + dy, 0], [sx + dx, sy2 + dy, sh], 0.3, o => { o.c = P.weiss; }); m.box(sx - 0.3, sy2 - 0.3, sh, sx + 2.9, sy2 + 2.9, sh + 0.5, mFlat(P.weiss), mFlat(P.gelb));
    const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push([sx + 2.9 + t * 7 + Math.sin(t * 6.283) * (lv === 4 ? 2.2 : 1), sy2 + 1.4 + t * 7.4 + (lv === 4 ? Math.sin(t * 3.14) * 2 : 0), sh + 0.6 - t * (sh - 0.9)]); } m.poly(pts, 1.1, (o, t, k, X, Y, Z) => { o.c = mulc(pick(Math.floor(Z / 2.4), lv === 4 ? [P.nPink, P.gelb, P.tuerkis] : [P.tuerkis, P.weiss]), 0.9 + Math.cos(t) * 0.12); o.sp = 0.6; o.sh = 40; });
    stall(m, 39, 14.4, 46, 19.4, ac, P.weiss, [P.rot, P.gelb, P.orange, P.weiss]);
  }
  if (lv === 4) {   // Kinderbecken, Lichterketten, Fahnen
    const kx = 43, ky = 42.6, kr = 3.6; m.cyl(kx, ky, kr, 0, 0.9, o => { o.c = P.weiss; }, (o, X, Y) => { const d = Math.hypot(X, Y); if (d > kr - 0.9) { o.c = P.weiss; return; } o.c = mixc(PW2, P.weiss, 0.2 + 0.2 * fbm(X + 9, Y + 9, 5104, 2)); o.sp = 0.9; o.e = E(P.nCyan, 0.6); }); m.cyl(kx, ky, 0.5, 0.9, 3, o => { o.c = P.gelb; }); m.cone(kx, ky, 2, 0.3, 3, 1.4, (o, t) => { o.c = (Math.floor(t * 1.6) % 2) ? P.rot : P.weiss; });
    for (const px of [3, 45]) m.tube([px, 18.6, 0], [px, 18.6, 10], 0.3, o => { o.c = P.weiss; }); bulbs(m, 3, 21, 18.6, 9, 7); bulbs(m, 27, 45, 18.6, 9, 7); flag(m, hx0 + 1.6, hy0 + 2, wh + 12, ac, P.weiss); flag(m, hx1 - 3, hy0 + 2, wh + 12, P.weiss, ac); palm(m, 2.8, 20.4, 9); }
  m.light(hc, hy1 + 4, 7, 46, P.warm, 0.7, 'lamp'); m.sign = { X: hc, Y: pool ? hy1 : 8, Z: b.z1 - 3, c: 'cyan' };
});
})();
