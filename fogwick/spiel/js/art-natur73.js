// Fogwick 1985 – feine Natur (js/art-natur73.js)   // 73-NATUR
// Materialien für die HD-Fassungen (2 und 4 feine Punkte je Welt-Punkt): Laub mit Blattbüscheln, Nadelzweige, Rinde, Feldstein, Ufer und Wellenlinien.
// Das normale Bild (1 Punkt je Welt-Punkt) bleibt unberührt; Umriss, Größe und mittlere Farbe sind gleich, damit beim Zoomen nichts springt.
// Aufruf aus world-art.js (zLaub, pine, tree0, ground …), auch im Bau-Thread (hdworker.js). Ohne diese Datei gilt das alte Material.
// Gemeinsame Regel: Alles liegt im Bild-Raster (SX, SY in Welt-Punkten) und jede Form ist mindestens ein Blatt groß (1 × 0,75 Welt-Punkte) –
// kleinere Flecken räumt ruhig() in world-art.js wieder weg, und ein Rauschen soll es auch nicht werden.
(() => {
'use strict';
const A = self.WART; if (!A) return;
const H = A.K2.hash, mulc = A.K2.mulc, mixc = A.K2.mixc, lin = A.K2.lin, vn = A.vnoise;
const mod = (a, b) => ((a % b) + b) % b;
// ---------- Blatt-Raster: schräg gestellte Rauten (wie überlappende Blättchen). BX, BY = Blattmitte in Welt-Punkten, BH = Zufall je Blatt ----------
let BX = 0, BY = 0, BH = 0;
function blattRaster(sx, sy, K, s) {
  const g = K > 2 ? 5 : 3.3, px = Math.floor(sx * K + 0.02) + 0.5, py = (Math.floor(sy * K + 0.02) + 0.5) * 1.3, a = Math.floor((px + py) / g), b = Math.floor((px - py) / g);
  BX = (a + b + 1) * g / 2 / K; BY = (a - b) * g / 2.6 / K; BH = H(a, b, s);
}
// ---------- Büschel: runde Blattbüschel. Licht oben links, dunkle Kehle unten, wo das nächste Büschel davor sitzt ----------
const CW = 3.9, CH = 3;
let BL_ = 0, BK_ = 0, BI_ = 0;
function bueschel(x, y, s) {
  const r0 = Math.floor(y / CH); let d1 = 9e9, d2 = 9e9, lx = 0, ly = 0;
  for (let r = r0 - 1; r <= r0 + 1; r++) { const v = (r & 1) * CW / 2, c0 = Math.floor((x + v) / CW);
    for (let c = c0 - 1; c <= c0 + 1; c++) { const gx = (c + 0.5 + (H(c, r, s + 11) - 0.5) * 0.55) * CW - v, gy = (r + 0.5 + (H(c, r, s + 12) - 0.5) * 0.5) * CH, ax = (x - gx) / 2.3, ay = (y - gy) / 1.9, d = ax * ax + ay * ay; if (d < d1) { d2 = d1; d1 = d; lx = ax; ly = ay; } else if (d < d2) d2 = d; } }
  BL_ = -(lx * 0.5 + ly * 0.9); BK_ = Math.sqrt(d2) - Math.sqrt(d1);
}
const ZM = new Float64Array(2048 * 7).fill(NaN);
// Laub-Büschel: bewusst unregelmäßig – ganz verschieden groß, frei verstreut, mit krummen Rändern; manche Zelle bleibt leer (dort schließen die Nachbarn nur lose: Lücke)
function laubBueschel(x, y, s) {
  const wx = x + (vn(x * 0.42, y * 0.42, s + 21) - 0.5) * 2.6, wy = y + (vn(x * 0.42 + 9, y * 0.42, s + 22) - 0.5) * 2, g = 2.9, c0 = Math.floor(wx / g), r0 = Math.floor(wy / g); let d1 = 9e9, d2 = 9e9, lx = 0, ly = 0;
  for (let r = r0 - 2; r <= r0 + 2; r++) for (let c = c0 - 2; c <= c0 + 2; c++) { const k = ((c * 73 + r * 151 + s * 31) & 2047) * 7;   /* Zellen-Werte gemerkt: sonst 5 Zufallszahlen je Zelle und Punkt */
    if (ZM[k] !== c || ZM[k + 1] !== r || ZM[k + 2] !== s) { const q = H(c, r, s + 13); ZM[k] = c; ZM[k + 1] = r; ZM[k + 2] = s; ZM[k + 3] = (c + H(c, r, s + 11)) * g; ZM[k + 4] = (r + H(c, r, s + 12)) * g; ZM[k + 5] = q < 0.16 ? 0 : 1 / (0.95 + q * q * 1.9); ZM[k + 6] = H(c, r, s + 14); }
    const ir = ZM[k + 5]; if (!ir) continue; const ax = (wx - ZM[k + 3]) * ir, ay = (wy - ZM[k + 4]) * ir * 1.19, d = ax * ax + ay * ay; if (d < d1) { d2 = d1; d1 = d; lx = ax; ly = ay; BI_ = ZM[k + 6]; } else if (d < d2) d2 = d; }
  d1 = Math.sqrt(d1); d2 = Math.sqrt(d2);
  const m = Math.max(1, d1); BL_ = -(lx * 0.55 + ly * 0.85) / m; BK_ = d2 - d1; return d1;
}
// Laub. kug = Licht auf der Krone (-1…1, NaN = Hecke, Wand), rand = wie sehr die Fläche zum Betrachter schaut (0 = Umriss)
function laub(o, sx, sy, kug, rand, s, c1, c2, c3, K) {
  blattRaster(sx + (vn(sx * 0.5, sy * 0.5, s + 23) - 0.5) * 2.4, sy + (vn(sx * 0.5 + 7, sy * 0.5, s + 24) - 0.5) * 2, K, s); const h = BH;
  const krone = kug === kug; if (krone && rand < 0.02 + 0.42 * vn(sx * 0.62 + 50, sy * 0.62, s + 25) && (rand < 0.12 || h < 0.6)) { o.skip = true; return h; }   /* lockerer Umriss: Büschel stehen vor, dazwischen kleine Buchten */
  const rosa = c2[0] > c2[1] * 1.25 && c2[2] > c2[1] * 1.08, gelb = c2[1] > c2[2] * 4 && c3[2] > c2[2] * 2.2; if (gelb) c3 = [Math.min(1, c2[0] * 1.3), Math.min(1, c2[1] * 1.62), c2[2] * 3 + 0.03];   /* gelbes Laub: helles Gelb statt Korallenrosa */
  const d = laubBueschel(sx + 300, sy + 300, s), k = krone ? kug * 0.8 + (K > 2 ? 0 : 0.07) : 0.42;
  const t = k + BL_ * 0.46 + (BI_ - 0.5) * 0.3 + (h < 0.2 ? -0.24 : h > 0.8 ? 0.24 : 0) - (BK_ < 0.14 && BL_ < 0.15 ? 0.22 : 0);
  const lu = krone && rand > 0.45 && d > 1.2 && vn(sx * 0.8 + 20, sy * 0.95, s + 26) > 0.45; if (lu) o.c = mulc(c1, d > 1.4 ? 0.4 : 0.6);   /* Lücke: Blick ins dunkle Innere */
  else o.c = t > 1 ? mulc(c3, 1.05) : t > 0.68 ? mixc(c2, c3, 0.5) : t > 0.24 ? c2 : t > -0.06 ? mulc(mixc(c1, c2, 0.35), 0.9) : mulc(c1, 0.62);
  if (rosa && t > 0.2 && !lu) {   /* Kirschblüte: lose Blütenbüschel aus runden Tupfen, hell mit zartem Schatten darunter */
    const g = 1.75, r = Math.floor(sy / g), c = Math.floor(sx / g), q = H(c, r, s + 31); if (q < 0.5 && vn(sx * 0.3, sy * 0.3, s + 32) > 0.4) { const dx = sx - (c + 0.3 + H(c, r, s + 33) * 0.4) * g, dy = sy - (r + 0.3 + H(c, r, s + 34) * 0.4) * g, e = dx * dx + dy * dy, ra = 0.32 + q * 0.55; if (e < ra) o.c = dy > 0.28 ? mixc(c1, c2, 0.55) : t > 0.55 ? mulc(c3, 1.06) : mixc(c2, c3, 0.6); } }
  o.sp = 0.05; return h;
}
// ---------- Nadelbaum: überlappende Zweigfächer. Die obere Reihe hängt über die untere; helle Spitzen, darunter Schatten, feine Nadelzähne ----------
function tanne(o, sx, sy, k, a, r, s, K, n1, n2, n3, schnee) {
  /* Saum des Kranzes: Zweigspitzen statt Zinnen */
  const n = Math.max(7, Math.round(r * 2.1)), z = mod(a * n / 6.28319 + s * 0.37, 1), tri = Math.abs(z - 0.5) * 2; if (k < 0.2 * Math.pow(tri, 1.3) - 0.01) { o.skip = true; return; }
  /* Nadelbüschel: schmale, hängende Rauten, die vom Stamm weg nach außen zeigen; Licht je Büschelgruppe, unten am Kranz hell, oben im Schatten des nächsten */
  const sd = Math.cos(a) - Math.sin(a), q = sd > 0.45 ? 0.55 : sd < -0.45 ? -0.55 : 0, g = K > 2 ? 4 : 2.3, px = Math.floor(sx * K + 0.02) + 0.5, py = Math.floor(sy * K + 0.02) + 0.5, u = px - q * py, i = Math.floor((u + py * 0.45) / g), j = Math.floor((u - py * 0.45) / g), h = H(i, j, s), yc = (i - j) * g / 0.9 / K, xc = (i + j + 1) * g / 2 / K + q * yc;
  bueschel(xc + 300, yc * 1.15 + 300, s); const t = 0.84 - k * 1.3 + BL_ * 0.3 + (h - 0.5) * 0.52 - (BK_ < 0.14 && BL_ < 0 ? 0.18 : 0);
  let col = t > 0.92 ? mixc(n2, n3, 0.55) : t > 0.64 ? mixc(n2, n3, 0.12) : t > 0.36 ? mixc(n1, n2, 0.55) : t > 0.08 ? mixc(n1, n2, 0.12) : mulc(n1, 0.72);
  if (schnee && k < 0.8 && BL_ + h * 0.5 > 0.12) col = mulc(schnee, t > 0.6 ? 0.98 : 0.86);
  o.c = col; o.sp = 0.03;
}
// ---------- Rinde: senkrechte, leicht gewundene Borkenstreifen mit dunklen Rissen und einzelnen Astlöchern ----------
function borke(o, sx, sy, K, c, s, hell) {
  const g = sx * 1.15 + (vn(sy * 0.32 + 40, 3.3, s) - 0.5) * 1.5, i = Math.floor(g), f = g - i, h = H(i, Math.floor(sy / 3.4 + H(i, 1, s) * 3), s + 1), kn = H(Math.floor(sx / 2), Math.floor(sy / 5), s + 2);
  o.c = mulc(c, (hell || 1) * (f < 0.3 ? 0.62 : h > 0.62 ? 1.34 : h > 0.24 ? 1.06 : 0.88)); o.sp = 0.03;
  if (kn < 0.12) { const dx = mod(sx, 2) - 1, dy = (mod(sy, 5) - 2.5) * 0.8, d = dx * dx + dy * dy; if (d < 0.3) o.c = mulc(c, 0.45); else if (d < 0.85) o.c = mulc(c, 1.3 * (hell || 1)); }
}
// Birke: helle Papierrinde mit kurzen dunklen Querstrichen, unten schwarze Borke
const BIRK = lin('#dedacb'), BIRKD = lin('#3a342c'); function birke(o, sx, sy, k) { const r = Math.floor(sy / 2.1), h = H(r, 3, 7341), y = sy - r * 2.1 - h * 0.7; o.c = y > 0 && y < 1 && mod(sx * 0.5 + h * 7, 1) < 0.62 ? BIRKD : k < 0.1 ? mulc(BIRKD, 1.5) : mulc(BIRK, h > 0.7 ? 0.9 : 1); o.sp = 0.05; }
// ---------- Feldstein: Bruchflächen mit heller Oberkante, Sprünge, Flechten, Moospolster oben ----------
function fels(o, sx, sy, nz, s, K, c1, c2, moos, mk) {
  const g = 3.1, gx = Math.floor(sx / g), gy = Math.floor(sy / g); let d1 = 9e9, d2 = 9e9, id = 0, dy1 = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = (gx + i + 0.15 + H(gx + i, gy + j, s) * 0.7) * g, cy = (gy + j + 0.15 + H(gx + i, gy + j, s + 1) * 0.7) * g, d = (sx - cx) ** 2 + ((sy - cy) * 1.25) ** 2; if (d < d1) { d2 = d1; d1 = d; id = H(gx + i, gy + j, s + 2); dy1 = sy - cy; } else if (d < d2) d2 = d; }
  const e = Math.sqrt(d2) - Math.sqrt(d1); let c = mixc(c1, c2, id > 0.55 ? 0.85 : id > 0.25 ? 0.4 : 0.05);
  c = mulc(c, e < 0.46 ? (dy1 > 0 ? 0.62 : 1.24) : dy1 > 0.9 ? 0.88 : 1.02);
  if (mk > 0.5 || (nz > 0.6 && vn(sx * 0.55, sy * 0.7, s + 5) > 0.84)) { blattRaster(sx, sy, K, s + 6); c = mk > 0.5 ? mulc(moos, BH > 0.72 ? 1.35 : BH < 0.25 ? 0.72 : 1) : mixc(c2, [0.62, 0.62, 0.42], 0.5); }
  o.c = c; o.sp = 0.05;
}
// ---------- Ufer (Boden der feinen Ebene). w = Wasseranteil 0…1 (0,5 = Wasserkante); liefert true, wenn der Punkt gemalt ist ----------
// Außen Gras-Saum → feuchte Erde → Kiesel; innen heller Flachwasser-Saum mit Schaumlinie. Tiefer im Wasser bleibt das bewegte Wasser des Spielbilds sichtbar, darauf einzelne weiche Wellenlinien.
const KIES = [lin('#a89c86'), lin('#8a8274'), lin('#c2b69c'), lin('#74706a')], NASS = lin('#4a3a28'), ERDE = lin('#6a5236'), SAND = lin('#8a7350'), FL1 = lin('#7ebcb4'), FL2 = lin('#5a9c9c'), TIEF = lin('#2f6c7c'), WELL = lin('#6aacac'), SCHAUM = lin('#cfe8e2'), HALM = [lin('#5d7a34'), lin('#7d9440'), lin('#48632c')], KOLB = lin('#5e3a20');
function kiesel(S, T, s, dicht) { const g = 1.9, r = Math.floor(T / 1.35), q = S + (r & 1) * g / 2, c = Math.floor(q / g), h = H(c, r, s); if (h > dicht) return 0; const dx = (q - c * g - 0.95 - (H(c, r, s + 1) - 0.5) * 0.3) / (0.58 + h * 0.34), dy = (T - r * 1.35 - 0.66) / (0.42 + h * 0.2), d = dx * dx + dy * dy; if (d > 1) return 0; return 1 + ((H(c, r, s + 2) * 4) | 0) + (dy > 0.35 ? 8 : dy < -0.3 && d < 0.85 ? 16 : 0); }
const kFarbe = k => mulc(KIES[(k - 1) & 7 & 3], k & 8 ? 0.66 : k & 16 ? 1.16 : 0.95);
// Schilf-Büschel: gebogene Halme aus einem Fuß, jeder dritte mit Kolben. Bildlage S (rechts), T (unten); liefert Farbe oder null
function schilf(S, T, s, dicht) {
  const cw = 8.5, ch = 6; for (let r = Math.floor(T / ch) + 1; r >= Math.floor(T / ch); r--) { const c = Math.floor(S / cw + (r & 1) * 0.5), hh = H(c, r, s); if (hh > dicht) continue; const fx = (c - (r & 1) * 0.5) * cw + 2.6 + hh / dicht * 3, fy = r * ch + 1.4, b = fy - T; if (b < 0 || b > 6.2) continue;
    for (let i = 0; i < 6; i++) { const hi = 2.8 + H(i, c + r * 31, s + 1) * 3.1, nei = (i - 2.5) * 0.42, x = fx + (i - 2.5) * 0.5 + nei * (b / hi) * (b / hi) * 1.6; if (b > hi) continue; const kol = i % 3 === 1 && hi > 4 && b > hi - 1.5; if (Math.abs(S - x) < (kol ? 0.34 : 0.2)) return kol ? KOLB : mulc(HALM[i % 3], b > hi * 0.6 ? 1.2 : 0.95); } }
  return null; }
function ufer(G, X, Y, w, K, c, bank) {
  const S = X - Y, T = (X + Y) / 2;
  if (w > 0.5) { const d = w - 0.5;
    if (w < 0.66) { const sl = schilf(S, T, 7301, 0.16); if (sl) { G.c = sl; G.kind = 1; G.wet = 0; G.sp = 0.05; G.h = 0.6; return true; } }
    const wo = 0.012 * Math.sin(S * 0.5 + Math.sin(T * 0.4) * 1.4);
    if (d < 0.022 + wo) { G.c = NASS; G.kind = 1; G.wet = 0.2; G.sp = 0.2; G.h = 0; return true; }
    if (d < 0.05 + wo) { G.c = SCHAUM; G.kind = 1; G.wet = 0; G.sp = 0.1; G.h = 0; return true; }
    if (d < 0.15 + wo * 2) { const k = kiesel(S, T, 7311, d < 0.1 ? 0.3 : 0.14); G.c = k ? mixc(kFarbe(k), FL2, 0.55) : d < 0.095 + wo * 2 ? FL1 : FL2; G.kind = 1; G.wet = 0; G.sp = 0.2; G.h = 0; return true; }
    if (d > 0.2) { const z = welle(S, T, K); if (z) { G.c = z === 1 ? WELL : TIEF; G.kind = 1; G.wet = 0; G.sp = 0.1; G.h = 0; return true; } }
    return false; }
  if (w > 0.4) { const k = (w - 0.4) / 0.1, sl = schilf(S, T, 7301, 0.3); G.h = 0.2; G.wet = k * 0.4; G.sp = 0.1; G.sh = 16; if (sl) { G.c = sl; G.h = 1; G.wet = 0; return true; }
    const rau = (vn(X * 0.9, Y * 0.9, 7321) - 0.5) * 0.3, q = k + rau, ks = q > 0.3 ? kiesel(S, T, 7312, q > 0.75 ? 0.62 : 0.34) : 0;
    if (ks) { G.c = mulc(kFarbe(ks), q > 0.8 ? 0.8 : 1); G.h = 0.5; return true; }
    G.c = q > 0.82 ? NASS : q > 0.5 ? ERDE : q > 0.28 ? mixc(SAND, bank, 0.3) : mixc(c, bank, 0.35); return true; }
  return false;
}
// weiche Wellenlinie auf offenem Wasser (fein, flach, mal doppelt): 0 nichts, 1 hell, 2 dunkel darunter
function welle(S, T, K) { const ch = 6.5, r = Math.floor(T / ch), cw = 23, v = H(r, 5, 7331) * 23, c = Math.floor((S + v) / cw), h = H(c, r, 7332); if (h > 0.46) return 0; const p = 1 / K, n = h < 0.14 ? 2 : 1;
  for (let i = 0; i < n; i++) { const x = S + v - c * cw - 1 - h * 18 - i * 3, L = (4 + H(c, r, 7333) * 7) * (i ? 0.55 : 1); if (x < 0 || x > L) continue; const w = x / L, y = T - r * ch - 1.2 - H(c, r, 7334) * 3 - i * 1.3 + Math.sin(w * 3.14) * (0.5 + h) * (h * 50 % 1 < 0.5 ? 1 : -0.7) ; if (y >= 0 && y < p) return 1; if (y >= p && y < 2 * p && w > 0.3 && w < 0.75) return 2; }
  return 0; }
// ---------- Wasser in Becken: gebrochene Ringe, Glanzpunkte, dunkler Rand ----------
function becken(o, X, Y, r, c1, c2) { const d = Math.hypot(X, Y), a = Math.atan2(Y, X), q = d * 1.15 + Math.sin(a * 3 + d) * 0.22, f = q - Math.floor(q), seg = H(Math.floor(a * 2.4 + Math.floor(q) * 1.7), Math.floor(q), 7401);
  o.c = d > r - 0.5 ? mulc(c1, 0.72) : f < 0.3 && seg < 0.58 ? mixc(c2, [1, 1, 1], 0.45) : f < 0.55 && seg < 0.58 ? c2 : mixc(c1, c2, 0.42); }
// Brunnen am TOWN SQUARE (art-neu.js, ab Stufe 2): feine Wasserfläche, Rand mit Fugen, fallende Wasserfäden mit Gischt (nur HD, liegt genau auf dem alten Becken)
function platzbrunnen(m, lv) {
  const cx = 24, cy = 25, gr = lv >= 4, r = gr ? 7 : 6, w1 = lin('#2f7a8c'), w2 = lin('#7fc8d8'), st = A.P.stein, gi = lin('#e4f6fa'), zs = gr ? 8.8 : 6.8, rs = gr ? 3.2 : 2.4, kr = (rr, z, fn) => { m.hsOn(); m.kreis(cx, cy, rr, z, (o, X, Y) => { o.bias = 0.15; o.noH = true; fn(o, X, Y); }); m.hsOff(); };
  kr(r, 2.4, (o, X, Y) => { const d = Math.hypot(X, Y); if (d > r - 1.1) { const a = Math.atan2(Y, X) * 2.6; o.c = mulc(st, a - Math.floor(a) < 0.13 ? 0.72 : d > r - 0.3 ? 1.2 : d < r - 0.85 ? 0.8 : 0.98 + H(Math.floor(a), 2, 7402) * 0.14); return; } becken(o, X, Y, r - 1.1, w1, w2); o.sp = 0.4; });
  kr(rs, zs, (o, X, Y) => { const d = Math.hypot(X, Y); if (d > rs - 0.5) { o.c = mulc(st, d > rs - 0.25 ? 1.16 : 0.86); return; } becken(o, X, Y, rs - 0.5, mixc(w1, w2, 0.5), w2); });
  for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + 0.35, ca = Math.cos(a), sa = Math.sin(a), pts = []; for (let t = 0; t <= 1.001; t += 0.2) { const q = rs + t * 1.5; pts.push([cx + ca * q, cy + sa * q, zs + 0.15 + t * 0.35 - t * t * (zs - 2.3)]); }
    m.poly(pts, 0.16, (o, t, kk) => { o.c = mixc(w2, gi, 0.55); o.bias = 0.2; o.noH = true; o.fine = true; });
    m.ell(cx + ca * (rs + 1.5), cy + sa * (rs + 1.5), 2.5, 0.55, 0.55, 0.22, o => { o.c = gi; o.bias = 0.3; o.noH = true; o.fine = true; }); }
  if (!gr) m.ell(cx, cy, zs + 0.5, 0.45, 0.45, 0.9, o => { o.c = gi; o.bias = 0.2; o.noH = true; });
}
// ---------- Parkbank (world-art bench): gehobelte Latten mit Spalt, Schraubenköpfe, geschwungene Eisenfüße mit Armlehne ----------
function bank(m, x, y, ax, c, eisen, hs) { const zs = hs || 1;   /* hs: Höhe im Figuren-Maß */
  const X = ax === 'x', P3 = (l, q, z) => X ? [x + l, y + q, z * zs] : [x + q, y + l, z * zs], box = (l0, q0, z0, l1, q1, z1, f, g) => (z0 *= zs, z1 *= zs, X) ? m.box(x + l0, y + q0, z0, x + l1, y + q1, z1, f, g || f) : m.box(x + q0, y + l0, z0, x + q1, y + l1, z1, f, g || f);
  const e = o => { o.c = eisen; o.sp = 0.3; }, el = o => { o.c = mulc(eisen, 1.7); o.sp = 0.3; };
  const holz = (k, s) => (o, u, v, Xw, Yw) => { const l = X ? Xw - x : Yw - y, g = H(Math.floor(l / 1.7 + s * 0.4), s, 7411), sr = Math.abs(l - 0.6) < 0.2 || Math.abs(l - 6.4) < 0.2; o.c = mulc(c, sr ? 0.42 : k * (g < 0.18 ? 0.84 : g > 0.8 ? 1.12 : 1)); o.sp = 0.07; };
  for (const l of [0.6, 6.4]) { m.poly([P3(l, 2.5, 0), P3(l, 2.1, 1), P3(l, 2.2, 2)], 0.26, e); m.poly([P3(l, 0.1, 0), P3(l, 0.5, 1), P3(l, 0.3, 2.2), P3(l, -0.15, 5.7)], 0.26, e); m.tube(P3(l, 0.3, 2), P3(l, 2.2, 2), 0.24, e); m.poly([P3(l, 2.2, 2.1), P3(l, 2.3, 3.9), P3(l, 1.7, 4.1), P3(l, 0, 3.9)], 0.22, el); }
  for (let i = 0; i < 3; i++) box(0, 0.25 + i * 0.78, 2.3, 7, 0.83 + i * 0.78, 2.75, holz(0.74, i), holz(1.02 - (i === 0 ? 0.1 : 0), i + 4));
  for (const [z, s] of [[3.3, 7], [4.6, 8]]) box(0, -0.12, z, 7, 0.24, z + 1, holz(s === 8 ? 1.04 : 0.94, s), holz(1.22, s + 3));
}
// ---------- Kugel-Laterne: gerippter Gussmast mit Sockel und Ring, runde Milchglaskugel mit Fassung, Kappe und Glanzlicht ----------
function kugellampe(m, x, y, h, col, eisen, weiss, E) {
  const e = k => o => { o.c = mulc(eisen, k); o.sp = 0.35; };
  m.cyl(x, y, 1, 0, 0.8, e(1.15), e(1.5)); m.cyl(x, y, 0.72, 0.8, 1.9, e(1), e(1.4)); m.tube([x, y, 1.8], [x, y, h - 0.4], 0.44, (o, t) => { o.c = mulc(eisen, Math.floor(t * 2.55) % 2 ? 0.85 : 1.25); o.sp = 0.3; }); m.cyl(x, y, 0.66, h * 0.58, h * 0.58 + 0.45, e(1.3), e(1.6)); m.cyl(x, y, 0.95, h - 0.45, h + 0.05, e(1.2), e(1.6));
  m.ell(x, y, h + 1.4, 1.7, 1.7, 1.7, (o, t, p, X, Y, Z) => { const q = A.K2.hd.lage(o, X, Y, Z), q0 = A.K2.hd.lage(o, x, y, h + 1.4), sx = q[0] - q0[0], sy = q[1] - q0[1], d = Math.hypot(sx / 2.4, sy / 2.08), g = Math.hypot(sx + 0.75, sy + 0.75); o.txt = 1; const k = g < 0.42 ? 1.14 : d > 0.86 && sx + sy > 0 ? 0.74 : d > 0.66 && sx + sy > 0 ? 0.88 : 1; o.c = mulc(weiss, k); o.e = mulc(E, k * k); o.sp = 0; });
  m.ell(x, y, h + 3.05, 0.5, 0.5, 0.32, e(1.4));
}
// ---------- Bild-Schilder und Absteckung (bauantrag.js) als Modelle: normal wie bisher gezeichnet, HD mit 6×10-Schrift, Brettern, Maserung, Nägeln ----------
// Kennung: n73|art|Zeile 1|Zeile 2 …   art: bau (Holzschild), pl (kleines Wunsch-Schild), milo (Leuchtschild); n73|band|x oder y|Länge. Wird beim ersten Gebrauch angemeldet – hier und im Bau-Thread (world-art.js modelK).
const L3 = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2)), FC = new Map(), F = h => { let c = FC.get(h); if (!c) FC.set(h, c = L3(h)); return c; };
const twd = s => { let w = 0; for (const ch of s) w += ch === ' ' ? 2 : 4; return Math.max(0, w - 1); };
// Schriftzeile als Punktmenge im Raster K (2 oder 4): Buchstabe 3 × 5 Einheiten, 1 Einheit Abstand – wie die 3×5-Schrift, nur mit runden Ecken
function zeile(s, K) { const hd = A.K2.hd, W = twd(s) * K, Hh = 5 * K, B = new Uint8Array(W * Hh); let cx = 0;
  for (const ch of s) { if (ch === ' ') { cx += 2; continue; } let g = hd.FONT6[ch]; if (g) { const schmal = Math.max(...g.map(r => r.length)) > 6 && hd.FONT6N[ch] ? hd.FONT6N[ch] : g; if (K > 2) g = schmal._e || (schmal._e = hd.epx(schmal)); else g = schmal; const ww = Math.max(...g.map(r => r.length)), ox = Math.floor((3 * K - ww) / 2); g.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') { const x = cx * K + i + ox; if (x >= 0 && x < W && j < Hh) B[j * W + x] = 1; } }); } cx += 4; }
  return { B, W, H: Hh }; }
function malSchild(art, Z, K) {   // liefert { W, H, px, c: Farbe je Punkt (null = frei), e: leuchtet }
  const mi = art === 'milo', pl = art === 'pl', tw = Math.max(...Z.map(twd)), Wu = tw + (pl ? 4 : 8), Hb = mi ? 23 : pl ? 14 : 15, post = mi ? 9 : pl ? 3 : 7, Hu = Hb + post + (pl ? 1 : 2), px = mi ? (Wu >> 1) - 1 : pl ? Wu >> 1 : 4, W = Wu * K, Hh = Hu * K, c = new Array(W * Hh).fill(null), e = new Uint8Array(W * Hh), p = 1 / K;
  const R = (x, y, w, h, col) => { const q = F(col); for (let b = Math.round(y * K); b < Math.round((y + h) * K); b++) for (let a = Math.round(x * K); a < Math.round((x + w) * K); a++) if (a >= 0 && b >= 0 && a < W && b < Hh) c[b * W + a] = q; };
  const rund = () => { for (const [a, b] of K > 2 ? [[0, 0], [1, 0], [0, 1]] : [[0, 0]]) for (const [x, y] of [[a, b], [W - 1 - a, b], [a, (Hb + (pl ? 0 : 1)) * K - 1 - b], [W - 1 - a, (Hb + (pl ? 0 : 1)) * K - 1 - b]]) c[y * W + x] = null; };
  const T = (s, y, col, sh, hell) => { const g = zeile(s, K), x0 = Math.round((W - g.W) / 2), q = F(col), qs = F(sh), qh = hell && F(hell), leu = mi; const so = Math.max(1, K >> 1); for (let j = 0; j < g.H; j++) for (let i = 0; i < g.W; i++) if (g.B[j * g.W + i]) { const a = x0 + i, b = Math.round(y * K) + j + so; if (b < Hh && !(j + so < g.H && g.B[(j + so) * g.W + i])) c[b * W + a] = qs; }
    for (let j = 0; j < g.H; j++) for (let i = 0; i < g.W; i++) if (g.B[j * g.W + i]) { const k = (Math.round(y * K) + j) * W + x0 + i; c[k] = qh && (j === 0 || !g.B[(j - 1) * g.W + i]) ? qh : q; if (leu) e[k] = 1; } };
  /* Mast */
  if (mi) { R(px - 1, Hb - 1, 4, post + 3, '#1a1a22'); R(px - 0.5, Hb, 3, post + 1, '#6e7380'); R(px, Hb, 1.5, post + 1, '#a8adba'); R(px + p, Hb, p * 2, post + 1, '#e2e6ee'); R(px - 1, Hh / K - 3.5, 4, 1, '#3a3d48'); }
  else { const b = pl ? 2.5 : 4, x = pl ? px - 0.75 : px - 1; R(x, Hb - 1, b, post + (pl ? 2 : 3), '#2a170a'); R(x + 0.5, Hb - 1, b - 1, post + (pl ? 1.5 : 2.5), '#8a5a2a'); R(x + 0.5, Hb - 1, 0.5, post + 2, '#b88448'); R(x + b - 1, Hb - 1, 0.5, post + 2, '#6a421c'); if (!pl) { R(x + 1.5, Hb + 1, p, post - 1, '#6a421c'); R(x + 1, Hb + 3, 1, 0.5, '#5a3416'); R(x + 0.5, Hb + 1, b - 1, 0.5, '#4a2a12'); } }
  /* Tafel */
  if (mi) { R(0, 0, Wu, Hb + 1, '#14121e'); R(0.5, 0.5, Wu - 1, Hb, '#8a90a0'); R(0.5, 0.5, Wu - 1, 0.5, '#f0f3fa'); R(0.5, 0.5, 0.5, Hb, '#d4d8e2'); R(1.5, 1.5, Wu - 3, Hb - 2, '#0e1022'); R(2, 2, Wu - 4, Hb - 3, '#1c1f3a'); R(2, 2, Wu - 4, 0.5, '#343968'); rund();
    for (let i = 4; i < Wu - 4; i += 2.5) { const a = Math.round(i * K), b = Math.round((Hb - 2) * K); R(i, Hb - 2, 1, 1, '#c89a30'); R(i, Hb - 2, 0.5, 0.5, '#fff0a8'); for (let y = 0; y < K; y++) for (let x = 0; x < K; x++) e[(b + y) * W + a + x] = 1; }
    T(Z[0], 3, '#ff5fa2', '#4a1030', '#ffb0d0'); T(Z[1], 9, '#5ff0ff', '#0c3a48', '#c8fbff'); T(Z[2], 15, '#5ff0ff', '#0c3a48', '#c8fbff'); }
  else if (pl) { R(0, 0, Wu, Hb, '#4a2a12'); R(0.5, 0.5, Wu - 1, Hb - 1, '#f0deb2'); R(0.5, 0.5, Wu - 1, 0.5, '#fff8e2'); R(0.5, Hb - 1, Wu - 1, 0.5, '#c8ab74'); R(0.5, 6.75, Wu - 1, p, '#cdb27c'); for (let i = 0; i < Wu / 4; i++) R(1 + H(i, 1, 7421) * (Wu - 6), 1.5 + H(i, 2, 7421) * (Hb - 4), 2 + H(i, 3, 7421) * 3, p, '#e2cc98'); rund(); for (const x of [1, Wu - 1.5]) R(x, 1, 0.5, 0.5, '#7a5a34'); T(Z[0], 1, '#1e0e04', '#dcc692'); T(Z[1], 7, '#7a2e14', '#dcc692'); }
  else { R(0, 0, Wu, Hb + 1, '#2a170a'); const BR = ['#cf9c60', '#c48f52', '#cb965a', '#c08a4e'];
    for (let r = 0; r < 4; r++) { const y = 0.5 + r * 3.75, h = 3.75; R(0.5, y, Wu - 1, h, BR[r]); R(0.5, y, Wu - 1, 0.5, r ? '#dcb078' : '#f0c88c'); R(0.5, y + h - 0.5, Wu - 1, 0.5, r < 3 ? '#8e5f30' : '#7a4c22');
      for (let i = 0; i < Wu / 7; i++) { const gx = 1 + H(i, r, 7422) * (Wu - 9), gy = y + 0.75 + H(i, r, 7423) * 1.9; R(gx, gy, 3 + H(i, r, 7424) * 5, p, '#a8763c'); }
      const kx = 3 + H(r, 3, 7425) * (Wu - 8); R(kx, y + 1.25, 1.5, 1, '#9a6830'); R(kx + 0.5, y + 1.5, 0.5, 0.5, '#6a421c'); }
    rund(); for (const x of [1.5, Wu - 2.5]) for (const y of [1.5, Hb - 2]) { R(x, y, 1, 1, '#4a2c12'); R(x, y, 0.5, 0.5, '#c8ccd0'); }
    T(Z[0], 2, '#c8382a', '#6e2a14', '#e2604a'); T(Z[1], 8, '#2a1406', '#a06a34'); }
  /* Gras am Fuß: einzelne Halme */
  const gy = Hu; for (let i = 0; i < (pl ? 10 : 18); i++) { const x = px - (pl ? 2.5 : 3) + H(i, 4, 7426) * (pl ? 5.5 : 8), h = 0.8 + H(i, 5, 7426) * (pl ? 0.9 : 1.9); R(Math.round(x * 2) / 2, gy - h, 0.5, h, ['#3e7a32', '#5aa040', '#2f6428'][i % 3]); }
  return { W, H: Hh, Wu, Hu, px, c, e }; }
function schildBau(m, art, Z, alt) { const K = m.K, B = K > 1 ? malSchild(art, Z, K) : alt(art, Z); if (!B) return; const n = [0.52, 0.52, 0.677]; m.hsOn(); m.ex = (m.ex || 0) + 1;
  for (let b = 0; b < B.H; b++) for (let a = 0; a < B.W; a++) { const q = B.c[b * B.W + a]; if (!q) continue; const o = m.reset(), l = q[0] * 0.3 + q[1] * 0.55 + q[2] * 0.15, sa = 1 / 1.16; o.c = [l + (q[0] - l) * sa, l + (q[1] - l) * sa, l + (q[2] - l) * sa]; /* polish() kräftigt die Farben wieder */ o.txt = 1; o.sp = 0; o.fine = true; o.noH = true; if (B.e[b * B.W + a]) o.e = mulc(q, 1.1); const sx = (a + 0.5) / K - 0.5, r = (b + 0.5) / K - 0.5; m.put(16 + sx / 2, 16 - sx / 2, B.H / K - r, n[0], n[1], n[2]); }
  m.ex--; m.hsOff(); }
// Absteckung: ein Pflock am Anfang, durchhängendes rot-weißes Band bis zum Ende (Richtung x oder y)
function bandBau(m, dir, L) { const X = dir === 'x', w = F('#9a6a34'), wl = F('#c89458'), wd = F('#5a3416'), rot = F('#d8402a'), we = F('#f4f0e6'), K = m.K, pos = (l, z) => X ? [l, 0, z] : [0, l, z];
  const fl = (l, off) => { const [x, y] = pos(l, 0); m.box(x - 0.55, y - 0.55, 0, x + 0.55, y + 0.55, 5.6, (o, u, v, a, b, z, f) => { o.c = v > 3.2 && v < 4.4 ? mulc(rot, f === 'x' ? 0.75 : 1) : f === 'x' ? wd : w; }, o => { o.c = wl; }); m.top(x - 0.3, y - 0.3, x + 0.3, y + 0.3, 6.1, o => { o.c = wl; }); };
  fl(0); if (K > 1) fl(L);
  const st = 1 / (K * 2), n = X ? [0, 1, 0.2] : [1, 0, 0.2]; for (let l = 0.5; l < L - 0.4; l += st) { const u = l / L, z = 4 - Math.sin(u * Math.PI) * 1.6 + (K > 1 ? Math.sin(l * 1.7) * 0.12 : 0), wg = Math.sin(l * 0.9) * 0.25; for (let h = 0; h < (K > 1 ? 1.01 : 0.4); h += st) { const o = m.reset(); const s = Math.floor((l + h * 0.8) / 2) & 1; o.c = mulc(s ? we : rot, h < st * 1.5 && K > 1 ? 0.78 : 1); o.txt = 1; o.fine = true; o.noH = true; o.sp = 0.1; const [x, y] = pos(l, z); m.put(x + (X ? 0 : wg), y + (X ? wg : 0), z - 0.5 + h, n[0], n[1], n[2]); } } }
// Anmelden auf Zuruf: true, wenn die Kennung hierher gehört
function anmelden(id) { if (typeof id !== 'string' || id.slice(0, 4) !== 'n73|') return false; const T = id.split('|'), def = A.K2.def;
  if (T[1] === 'band') { const L = Math.max(4, Math.min(160, +T[3] || 16)), n = Math.ceil(L / 16) + 1; def(id, n, n, 30, m => { if (!m.rec) bandBau(m, T[2], L); }); return true; }
  def(id, 2, 2, 60, m => { if (!m.rec) schildBau(m, T[1], T.slice(2), NAT.altSchild || (() => null)); }); return true; }
const NAT = self.NAT73 = { laub, tanne, borke, birke, fels, ufer, welle, becken, bank, kugellampe, platzbrunnen, anmelden, altSchild: null, blatt: (sx, sy, K, s) => { blattRaster(sx, sy, K, s); return BH; } };
})();
