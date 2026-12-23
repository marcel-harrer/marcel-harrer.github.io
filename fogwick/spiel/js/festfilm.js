// festfilm.js – 29-FEST: Kurzfilme der Kalender-Feste (Etappe 1: „fest_frostlight“ – Die Lichter gehen an, Drehbuch Feste Konzept.md C1).
// Technik wie js/eroeffnungsfilm.js (28-EROEFFNUNG): 320×180 Bildpunkte, doppelt gezeichnet, feste Ebenen vorab in Häppchen gebaut (je Häppchen wenige ms),
// je Bild nur fertige Ebenen kopiert + wenige Punkte. Überblendung ohne Schwarz, Antippen überspringt, Ton über SND.scene('film_frostlight') (fehlt die Datei: still).
// Die Pixel-Grundlagen (Puffer, Paletten, Bayer-Raster, Nebel, Leuchtpunkte, Schrift, Figuren, Rathaus-Fassade) sind dieselben wie in eroeffnungsfilm.js;
// dort liegen sie in einer geschlossenen Hülle, darum hier eine gleich arbeitende Abschrift (keine fremde Datei ändern).
// Wann der Film läuft, entscheidet js/feste.js (nie über einer laufenden Aktion, nur beim ersten Mal je Spielstand, verpasst → Fest-Planer „Film noch einmal ansehen“).
// API: window.FESTFILM = { has(id), play(id, done, opt{j}), prewarm(id), still(id, T, canvas, opt), playing, stat }
(() => {
'use strict';
const L = (de, en) => ({ de, en });
const W = 320, H = 180, S = 2;
// ---------- Grundlagen ----------
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }
const lerp = (a, b, t) => a + (b - a) * t, cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16), bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
function noise2(seed) { const r = rng(seed), Pp = []; for (let i = 0; i < 512; i++) Pp.push(r()); const v = (x, y) => Pp[((x * 73856093) ^ (y * 19349663)) & 511];
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf); return lerp(lerp(v(xi, yi), v(xi + 1, yi), u), lerp(v(xi, yi + 1), v(xi + 1, yi + 1), u), w); }; }
const N1 = noise2(7), N2 = noise2(19), N3 = noise2(41);
const P = s => s.split(' ').map(hex);
function pick(pal, v, x, y) { v = cl(v, 0, 0.999) * (pal.length - 1); const i = Math.floor(v), f = v - i; return pal[i + (f > bay(x, y) ? 1 : 0)] || pal[pal.length - 1]; }
class Buf { constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); }
  set(x, y, c, a) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4, d = this.d; if (a == null || a >= 1) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; return; }
    const oa = d[i + 3] / 255, na = a + oa * (1 - a); if (na <= 0) return; d[i] = (c[0] * a + d[i] * oa * (1 - a)) / na; d[i + 1] = (c[1] * a + d[i + 1] * oa * (1 - a)) / na; d[i + 2] = (c[2] * a + d[i + 2] * oa * (1 - a)) / na; d[i + 3] = na * 255; }
  get(x, y) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null; const i = (y * this.w + x) * 4; return this.d[i + 3] ? [this.d[i], this.d[i + 1], this.d[i + 2]] : null; }
  rect(x, y, w, h, c, a) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, a); }
  canvas() { const [c, g] = mk(this.w, this.h); g.putImageData(new ImageData(this.d, this.w, this.h), 0, 0); if (!WARM) WARM = mk(4, 4)[1]; WARM.drawImage(c, 0, 0, 1, 1); return c; } }
let WARM = null;
function fillJobs(J, B, fn, y0, y1, n) { y0 = y0 || 0; y1 = y1 == null ? B.h : y1; n = n || 40; for (let a = y0; a < y1; a += n) { const b = Math.min(y1, a + n), s = a; J.push(() => { for (let y = s; y < b; y++) for (let x = 0; x < B.w; x++) { const c = fn(x, y); if (c) B.set(x, y, c); } }); } }
// ---------- Paletten ----------
const SKY = P('#0b0d26 #12143a #1a1a48 #241f52 #2f2758 #3b2f5e'), SKYD = P('#1c1a44 #2a2656 #42345e #6a4462 #9a5a5e #c8785a #eaa060 #f6c878');
const HILL = P('#0e0f24 #15162f #1c1d3b #262850 #353868'), HILLD = P('#241c38 #30243f #3e2e4a #523a56 #6a4a62');
const GRASS = P('#0c1716 #12211e #1a2e27 #253d31 #35523e'), GRASSD = P('#1e2a26 #2a3a2c #3a4c32 #4e6038 #667a44');
const DIRT = P('#17121a #221a22 #2f2429 #3f3130 #554238 #6e5640'), GRAVD = P('#3a3236 #4e4448 #665a5a #80726c #9c8c82 #b8a898');
const WOOD = P('#140c08 #24160e #3a2414 #563620 #74492a #946034 #b67c44 #d49c5c'), BRASS = P('#4a3010 #7a5418 #a87a28 #d4a444 #f0cc70 #fff0b0');
const STONE = P('#2a2630 #3e3840 #545058 #6e6870 #8c8486 #aaa29e'), CREAM = P('#6e6450 #8e826a #b0a486 #cec2a2 #e6dabc #f6ecd2'), RUINW = P('#3e3a34 #57524a #706a5e #8a8474 #a39c8a #bab29e');
const ZGRUEN = P('#0e1a16 #16261e #1e3428 #2a4634 #3a5c44 #507858'), RUINR = P('#141a18 #1e2622 #28322c #344038 #445048'), WINE = P('#2a0a10 #44141c #5e1e26 #7a2a30 #9c3a3c #c05048');
const PAPERC = P('#6a5a40 #8a7a5a #b8a682 #d8c8a2 #eadfb8');
const LAKE = P('#0c1028 #141a3a #1e2650 #2c3462 #3e4676');
// Leuchtpunkte (Bayer-gestuft)
const glowC = {};
function glowSpr(r, c, soft) { soft = soft || 1.6; const k = r + c + soft; if (glowC[k]) return glowC[k]; const sz = r * 2 + 1, [cv, g] = mk(sz, sz), id = g.createImageData(sz, sz), col = hex(c);
  const T = new Float32Array(257); for (let q = 0; q <= 256; q++) T[q] = Math.pow(1 - q / 256, soft); const r2 = r * r;
  for (let y = 0; y < sz; y++) { const dy = (y - r) * (y - r); for (let x = 0; x < sz; x++) { const q = ((x - r) * (x - r) + dy) / r2; if (q > 1) continue; const a = Math.floor(T[(Math.sqrt(q) * 256) | 0] * 6 + bay(x, y)) / 6; if (a <= 0) continue; const i = (y * sz + x) * 4; id.data[i] = col[0]; id.data[i + 1] = col[1]; id.data[i + 2] = col[2]; id.data[i + 3] = a * 255; } }
  g.putImageData(id, 0, 0); return glowC[k] = cv; }
function fogTex(w, h, seed, col) { const [c, g] = mk(w, h), id = g.createImageData(w, h), n = noise2(seed), cc = hex(col);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const fx = x / w * 8, v1 = n(fx, y * 0.09) * 0.6 + n(fx * 2.3, y * 0.2) * 0.4, v2 = n(fx - 8, y * 0.09) * 0.6 + n((fx - 8) * 2.3, y * 0.2) * 0.4, v = lerp(v1, v2, x / w);
    let a = cl((v - 0.38) * 2.2, 0, 1) * Math.sin(Math.PI * y / h); a = Math.floor(a * 5 + bay(x, y)) / 5; const i = (y * w + x) * 4; id.data[i] = cc[0]; id.data[i + 1] = cc[1]; id.data[i + 2] = cc[2]; id.data[i + 3] = a * 255; }
  g.putImageData(id, 0, 0); return c; }
let FOG1, FOG2, FOGW, VIG;
function common(J) { if (FOG1) return; J.push(() => { FOG1 = fogTex(320, 34, 3, '#8a8fb8'); }); J.push(() => { FOG2 = fogTex(320, 26, 9, '#a7a3c4'); }); J.push(() => { FOGW = fogTex(320, 30, 23, '#c9a27a'); });
  J.push(() => { const [c, g] = mk(W, H), id = g.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = (x - W / 2) / (W / 2), dy = (y - H / 2) / (H / 2); let a = cl((dx * dx * 0.7 + dy * dy * 0.9 - 0.35) * 0.9, 0, 1); a = Math.floor(a * 6 + bay(x, y)) / 6; const i = (y * W + x) * 4; id.data[i] = 6; id.data[i + 1] = 6; id.data[i + 2] = 18; id.data[i + 3] = a * 200; } g.putImageData(id, 0, 0); VIG = c; }); }
// kleine Schilder-Schrift 3×5 (W/M 5 breit)
const FONT = {}; ('A ###/# #/###/# #/# #|B ## /# #/## /# #/## |C ###/#  /#  /#  /###|D ## /# #/# #/# #/## |E ###/#  /## /#  /###|F ###/#  /## /#  /#  |G ###/#  /# #/# #/###|H # #/# #/###/# #/# #|I ###/ # / # / # /###|K # #/# #/## /# #/# #|L #  /#  /#  /#  /###|M #   #/## ##/# # #/#   #/#   #|N ## /# #/# #/# #/# #|O ###/# #/# #/# #/###|P ###/# #/###/#  /#  |R ## /# #/## /# #/# #|S ###/#  /###/  #/###|T ###/ # / # / # / # |U # #/# #/# #/# #/###|V # #/# #/# #/# #/ # |W #   #/#   #/# # #/# # #/ # # |Y # #/# #/ # / # / # |1  # /## / # / # /###|3 ###/  #/ ##/  #/###|&  # /# #/ # /# #/ ##|.    /   /   /   / # |   /   /   /   /   ').split('|').forEach(s => { FONT[s[0]] = s.slice(2).split('/'); });
function text(B, s, x, y, c, sc) { sc = sc || 1; for (const ch of s) { const g = FONT[ch] || FONT[' '], gw = g[0].length; for (let j = 0; j < 5; j++) for (let i = 0; i < gw; i++) if (g[j][i] === '#') B.rect(x + i * sc, y + j * sc, sc, sc, c); x += (gw + 1) * sc; } }
const textW = (s, sc) => { let w = 0; for (const ch of s) w += ((FONT[ch] || FONT[' '])[0].length + 1); return (w - 1) * (sc || 1); };
// ---------- Bausteine ----------
function shade(B, x0, y0, w, h, pal, fn) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const v = fn(x - x0, y - y0, x, y); if (v != null) B.set(x, y, pick(pal, v, x, y)); } }
function skyFill(J, B, pal, k, y1, off) { fillJobs(J, B, (x, y) => pick(pal, (off || 0) + y / (k || 120) + (N1(x * 0.03, y * 0.05) - 0.5) * 0.1, x, y), 0, y1 == null ? B.h : y1); }
function starsInto(B, seed, n, maxY, keep) { const R = rng(seed), out = []; for (let i = 0; i < n; i++) { const x = R() * B.w | 0, y = R() * maxY | 0, b = R(); if (b > 0.85) out.push([x, y, R() * 6]); else B.set(x, y, hex(b > 0.5 ? '#8f8cc4' : '#55548e'), 0.5 + (1 - y / maxY) * 0.5); } return keep ? out : null; }
function farHills(B, base, amp, pal, seed, trees) { for (let x = 0; x < B.w; x++) { const ry = base + Math.sin(x * 0.03 + seed) * amp + (N2(x * 0.06, seed) - 0.5) * amp; for (let y = ry | 0; y < H; y++) B.set(x, y, pick(pal || HILL, 0.5 - (y - ry) / 90 + (y - ry < 2 ? 0.25 : 0), x, y)); }
  if (trees) { const R = rng(seed * 7 + 1); for (let i = 0; i < trees; i++) { const x = R() * B.w | 0, y = base + Math.sin(x * 0.03 + seed) * amp + (N2(x * 0.06, seed) - 0.5) * amp, h = 3 + R() * 5 | 0; for (let j = 0; j < h; j++) for (let k = -((h - j) / 2.4 | 0); k <= ((h - j) / 2.4 | 0); k++) B.set(x + k, (y - j + 2) | 0, (pal || HILL)[j === h - 1 ? 3 : 1]); } } }
function clump(B, cx, cy, r, o) { o = o || {}; const pal = o.pal || P('#0c1519 #132228 #1a3033 #24413f #33564f #4c7466 #7fa08a'), seed = o.seed || (cx * 31 + cy * 7 | 0);
  for (let y = Math.floor(cy - r * 1.3); y <= cy + r * 1.3; y++) for (let x = Math.floor(cx - r * 1.3); x <= cx + r * 1.3; x++) { const dx = x - cx, dy = y - cy, dd = dx * dx + dy * dy, n = N1(x * 0.18 + seed % 97, y * 0.18) * 0.6 + N2(x * 0.4, y * 0.4) * 0.4, edge = r * (0.78 + n * 0.5); if (dd > edge * edge) continue;
    const d = Math.sqrt(dd) || 1; let v = ((dx / d) * -0.55 + (dy / d) * -0.8) * (d / edge) * 0.55 + 0.42 + (N3(x * 0.5, y * 0.5) - 0.5) * 0.38; v *= (o.dim == null ? 1 : o.dim); if (((x * 7 + y * 13) & 7) === 0) v -= 0.12; B.set(x, y, pick(pal, v, x, y)); } }
// Fenster: Rahmen, Kreuz, Glas warm (lit) oder dunkel; arch = Rundbogen oben
function win(B, x, y, w, h, lit, o) { o = o || {}; const fr = hex(o.fr || '#1a1214'), A = hex(lit ? (o.g1 || '#ffd27a') : '#1c2238'), A2 = hex(lit ? (o.g2 || '#fff0c0') : '#2e3a5a'), A3 = hex(lit ? (o.g3 || '#e89a40') : '#141a2c');
  const inA = (i, j) => !o.arch || j >= w / 2 || Math.hypot(i - (w - 1) / 2, j - w / 2) <= w / 2 + 0.2;
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) { const e = i < 0 || j < 0 || i >= w || j >= h || !inA(i, j); if (e) { if (inA(cl(i, 0, w - 1), cl(j, 0, h - 1)) || j >= w / 2 || !o.arch) B.set(x + i, y + j, fr); continue; } const mid = (o.cross !== false) && (i === (w >> 1) || j === (h * 0.45 | 0)); B.set(x + i, y + j, mid ? fr : (j < 2 + (o.arch ? 2 : 0) && i < 2 ? A2 : (j >= h - 2 ? A3 : A))); }
  if (o.sill !== false) for (let i = -2; i <= w + 1; i++) B.set(x + i, y + h + 1, hex(o.sill || '#5a4a48')); }
function boards(B, x, y, w, h, seed) { const R = rng(seed); B.rect(x - 1, y - 1, w + 2, h + 2, hex('#151014')); for (let k = 0; k < 3; k++) { const yy = y + 1 + k * (h / 3) | 0, tilt = (R() - 0.5) * 3; for (let i = -2; i < w + 2; i++) for (let q = 0; q < 3; q++) B.set(x + i, yy + q + tilt * i / w, pick(WOOD, 0.35 + (q === 0 ? 0.2 : 0) - (q === 2 ? 0.15 : 0) + (N2((x + i) * 0.5, yy) - 0.5) * 0.3, x + i, yy + q)); B.set(x, yy + 1, hex('#c8b890')); B.set(x + w - 1, yy + 1, hex('#c8b890')); } }
// ---------- Darstellung ----------
let X = null, XM = null;
// feste Ebenen einmal doppelt groß ablegen (beim Vorab-Bau) – je Bild dann nur 1:1 kopieren
function x2(cv) { if (cv._x2) return cv._x2; const [c, g] = mk(cv.width * S, cv.height * S); g.drawImage(cv, 0, 0, c.width, c.height); cv._x2 = c; return c; }
function blit(cv, ox, oy, a, op) { if (!cv) return; X.globalAlpha = a == null ? 1 : a; if (op) X.globalCompositeOperation = op; if (cv === DY) X.drawImage(cv, Math.round(ox * S), Math.round(oy * S), cv.width * S, cv.height * S); else X.drawImage(x2(cv), Math.round(ox * S), Math.round(oy * S)); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; }
let DY = null, dg = null;
function dynStart() { if (!DY) { [DY, dg] = mk(W + 40, H + 40); } dg.clearRect(0, 0, DY.width, DY.height); }
function dynEnd(ox, oy, op, a) { blit(DY, (ox || 0) - 20, (oy || 0) - 20, a, op); }
function dp(x, y, c, a) { dg.globalAlpha = a == null ? 1 : a; dg.fillStyle = c; dg.fillRect(Math.round(x) + 20, Math.round(y) + 20, 1, 1); dg.globalAlpha = 1; }
function dr(x, y, w, h, c, a) { dg.globalAlpha = a == null ? 1 : a; dg.fillStyle = c; dg.fillRect(Math.round(x) + 20, Math.round(y) + 20, w, h); dg.globalAlpha = 1; }
function dimg(cv, x, y, a, sx, sy, sw, sh) { if (!cv) return; dg.globalAlpha = a == null ? 1 : a; if (sw) dg.drawImage(cv, sx, sy, sw, sh, Math.round(x) + 20, Math.round(y) + 20, sw, sh); else dg.drawImage(cv, Math.round(x) + 20, Math.round(y) + 20); dg.globalAlpha = 1; }
function dglow(x, y, r, c, a, soft) { dg.globalAlpha = cl(a, 0, 1); r = Math.max(1, Math.round(r)); if (r > 36) { const k = r / 36; dg.imageSmoothingEnabled = true; dg.drawImage(glowSpr(36, c, soft), Math.round(x - r) + 20, Math.round(y - r) + 20, Math.round(73 * k), Math.round(73 * k)); dg.imageSmoothingEnabled = false; } else dg.drawImage(glowSpr(r, c, soft), Math.round(x - r) + 20, Math.round(y - r) + 20); dg.globalAlpha = 1; }
function fogBand(tex, y, speed, t, a, ox) { if (!tex) return; ox = ox || 0; const off = ((t * speed) % tex.width + tex.width) % tex.width; blit(tex, -off + ox, y, a); blit(tex, -off + tex.width + ox, y, a); }
const vignette = a => blit(VIG, 0, 0, a);
const flick = (t, i) => 0.8 + 0.12 * Math.sin(t * 9 + (i || 0) * 2) + 0.07 * Math.sin(t * 23 + (i || 0));
function pts(seed, n, f) { const R = rng(seed), a = []; for (let i = 0; i < n; i++) a.push(f(R, i)); return a; }
function motes(L, t, c, a) { for (const [x, y, ph, sp] of L) { const xx = x + Math.sin(t * 0.5 * sp + ph) * 6, yy = y - ((t * 3 * sp) % 30) + Math.cos(t * sp + ph) * 2, b = 0.5 + 0.5 * Math.sin(t * 2 + ph * 3); dp(xx, yy, c, (a || 0.7) * b); } }
function puff(x, y, age, c, n) { if (age < 0 || age > 0.9) return; for (let i = 0; i < (n || 6); i++) { const an = i / (n || 6) * 6.28 + 0.4, r = 2 + age * 12; dp(x + Math.cos(an) * r, y + Math.sin(an) * r * 0.6 - age * 6, c, (1 - age / 0.9) * 0.7); } }
// Konfetti (fest verteilt, fällt ab t0)
function confetti(L, t, t0) { if (t < t0) return; const k = t - t0; for (const [x, vx, vy, ph, c] of L) { const xx = x + vx * k + Math.sin(k * 5 + ph) * 3, yy = 110 - vy * k + 40 * k * k; if (yy > H + 4) continue; dr(xx, yy, Math.sin(k * 9 + ph) > 0 ? 2 : 1, 1, c); } }
// ---------- Figuren (von vorn, leicht gedreht; Licht von links oben) ----------
// o: h Höhe, skin, hair (Farbe), hs Frisur (dutt|kurz|kappe|hut|zopf|glatze), top, top2 (Kragen/Bluse), bot (Farbe), rock, glasses, arm (unten|hoch|vor|winken), step (0/1 Gehschritt), dir (1 rechts, -1 links), koffer (Farbe), body (rund)
function figur(o) { const h = o.h || 34, w = Math.round(h * 0.62) + 8, B = new Buf(w, h + 3), cx = w / 2 | 0, yb = h + 1, dir = o.dir || 1;
  const sk = P(o.skin || '#8a5a44 #c88a68 #e8b090 #f6d0b0'), top = P(o.top || '#2a3a5a #3e527a #5a729a #7a92b8'), bot = P(o.bot || '#1a1a26 #2a2a3a #3c3c50'), hair = P(o.hair || '#2a1a12 #4a3020 #6a4630'), shoe = hex(o.shoe || '#1a1210');
  const head = h * 0.13, legL = h * 0.4, torso = h * 0.3, sh = h * (o.body === 'rund' ? 0.17 : 0.14), hip = h * (o.body === 'rund' ? 0.16 : 0.12);
  const yHip = yb - legL, ySh = yHip - torso, yHead = ySh - head * 0.95;
  // Beine
  for (const s of [-1, 1]) { const off = (o.step ? s * (o.step === 1 ? 1.6 : -1.6) : 0); for (let j = 0; j < legL; j++) { const y = yHip + j, lx = cx + s * hip * 0.45 + off * (j / legL) - 1; for (let i = 0; i < Math.max(2, h * 0.07); i++) B.set(lx + i, y, pick(o.rock ? P(o.tights || '#8a6a5a #b08a74 #c8a088') : bot, 0.45 + (i === 0 ? 0.2 : 0) - j / legL * 0.15, lx + i, y)); }
    const fx = cx + s * hip * 0.45 + off - 1; for (let i = -1; i < Math.max(3, h * 0.09); i++) B.set(fx + i * dir, yb, shoe), B.set(fx + i * dir, yb - 1, shoe); }
  // Rock / Mantel unten
  if (o.rock) { const rl = legL * (o.lang ? 0.85 : 0.55), rc = P(o.rock); for (let j = 0; j < rl; j++) { const ww = hip + j * 0.35; for (let i = -ww; i <= ww; i++) B.set(cx + i, yHip + j, pick(rc, 0.5 - i / (ww * 3) - j / rl * 0.15 + (((i + 40) | 0) % 4 === 0 ? -0.08 : 0), cx + i, yHip + j)); } }
  // Rumpf
  for (let j = 0; j <= torso; j++) { const k = j / torso, ww = lerp(sh, hip, k) + (o.body === 'rund' ? Math.sin(k * Math.PI) * h * 0.03 : 0); for (let i = -ww; i <= ww; i++) { let v = 0.55 - i / (ww * 2.6) - k * 0.1; if (Math.abs(i) < 1.2 && o.knopf) v -= 0.25; B.set(cx + i, ySh + j, pick(top, v, cx + i, ySh + j)); } }
  if (o.top2) { const t2 = P(o.top2); for (let j = 0; j < torso * 0.45; j++) { const ww = Math.max(0.5, sh * 0.35 * (1 - j / (torso * 0.45))); for (let i = -ww; i <= ww; i++) B.set(cx + i, ySh + j, pick(t2, 0.6 - j * 0.03, cx + i, j)); } }
  if (o.kette) for (let i = -2; i <= 2; i++) B.set(cx + i, ySh + 2 + (Math.abs(i) < 2 ? 1 : 0), hex('#f4ecdc'));
  if (o.knoepfe) for (let j = 2; j < torso - 1; j += 3) B.set(cx + 1, ySh + j, hex('#f0cc70'));
  // Arme
  const arm = (s, mode) => { const ax = cx + s * (sh + 0.5); let pts2;
    if (mode === 'hoch') pts2 = [[ax, ySh + 1], [ax + s * 2, ySh - torso * 0.3], [ax + s * 1, ySh - torso * 0.75]];
    else if (mode === 'vor') pts2 = [[ax, ySh + 1], [ax + s * 1.5, ySh + torso * 0.5], [ax + dir * torso * 0.55, ySh + torso * 0.45]];
    else if (mode === 'winken') pts2 = [[ax, ySh + 1], [ax + s * 4, ySh - torso * 0.1], [ax + s * 5, ySh - torso * 0.6]];
    else pts2 = [[ax, ySh + 1], [ax + s * 1.2, ySh + torso * 0.55], [ax + s * 1, ySh + torso * 0.95]];
    const thick = Math.max(2, h * 0.07); for (let q = 0; q < 2; q++) { const [x0, y0] = pts2[q], [x1, y1] = pts2[q + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1; for (let k = 0; k <= n; k++) { const x = lerp(x0, x1, k / n), y = lerp(y0, y1, k / n); for (let i = 0; i < thick; i++) B.set(x + i - thick / 2, y, pick(top, 0.4 + (s < 0 ? 0.15 : -0.05) + (i === 0 ? 0.1 : 0), x, y)); } }
    const [hx, hy] = pts2[2]; B.rect(hx - 1, hy, 2, 2, sk[2]); B.set(hx - 1, hy + 1, sk[1]); return [hx, hy]; };
  const hL = arm(-1, o.armL || 'unten'), hR = arm(1, o.arm || 'unten'); o.hand = [hL, hR];
  if (o.koffer) { const kc = P(o.koffer), kx = hR[0] - 3, ky = hR[1] + 2, kw = Math.round(h * 0.34), kh = Math.round(h * 0.26); for (let j = 0; j < kh; j++) for (let i = 0; i < kw; i++) B.set(kx + i - (dir < 0 ? kw - 6 : 0), ky + j, pick(kc, 0.5 - j / kh * 0.25 + (i === 0 || j === 0 ? 0.2 : 0) - (i === kw - 1 ? 0.2 : 0) + ((i === 2 || i === kw - 3) ? -0.18 : 0), i, j)); B.rect(kx - (dir < 0 ? kw - 6 : 0) + kw / 2 - 1, ky - 1, 3, 1, hex('#1a1210')); }
  // Hals + Kopf
  B.rect(cx - 1, ySh - 2, 3, 3, sk[1]);
  const hr = head; for (let y = -hr * 1.1; y <= hr * 1.1; y++) for (let x = -hr; x <= hr; x++) { if ((x / hr) ** 2 + (y / (hr * 1.1)) ** 2 > 1) continue; let v = 0.62 - x / (hr * 3) - y / (hr * 5); B.set(cx + x, yHead + y, pick(sk, v, cx + x, yHead + y)); }
  const ex = dir * hr * 0.15; B.set(cx - hr * 0.4 + ex, yHead, hex('#1a1014')); B.set(cx + hr * 0.4 + ex, yHead, hex('#1a1014')); B.set(cx + dir * hr * 0.05 + ex, yHead + hr * 0.35, sk[1]); B.set(cx + ex, yHead + hr * 0.6, hex('#a85a4a')); if (hr > 4) B.set(cx + ex + 1, yHead + hr * 0.6, hex('#a85a4a'));
  if (o.backe !== false) { B.set(cx - hr * 0.65 + ex, yHead + hr * 0.35, hex('#e89080'), 0.5); B.set(cx + hr * 0.65 + ex, yHead + hr * 0.35, hex('#e89080'), 0.5); }
  if (o.glasses) for (const s of [-1, 1]) { const gx = cx + s * hr * 0.4 + ex; for (const [i, j] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) B.set(gx + i, yHead + j, hex(o.glasses), 0.9); }
  // Haare
  const hs = o.hs || 'kurz';
  if (hs !== 'glatze') for (let y = -hr * 1.25; y <= hr * 0.2; y++) for (let x = -hr - 1; x <= hr + 1; x++) { const inHead = (x / (hr + 1)) ** 2 + (y / (hr * 1.2)) ** 2 <= 1; if (!inHead) continue; const top2 = y < -hr * 0.45 || (Math.abs(x) > hr * 0.72 && y < hr * (hs === 'kurz' ? -0.1 : 0.2)); if (!top2) continue; B.set(cx + x, yHead + y, pick(hair, 0.5 - x / (hr * 3) - y / (hr * 6) + (((x + y) & 3) === 0 ? 0.15 : 0), cx + x, yHead + y)); }
  if (hs === 'dutt') for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= 9) B.set(cx + x + 1, yHead - hr * 1.15 - 2 + y, pick(hair, 0.65 - x / 8 - y / 8, x, y));
  if (hs === 'zopf') for (let j = 0; j < h * 0.22; j++) B.set(cx + hr + 1, yHead + j, pick(hair, 0.4 - j / 30, 0, j)), B.set(cx + hr + 2, yHead + j, pick(hair, 0.3, 1, j));
  if (hs === 'kappe' || hs === 'hut') { const hc = P(o.hutF || '#2a0a10 #5e1e26 #9c3a3c'), y0 = yHead - hr * 1.05, br = hs === 'hut' ? hr + 3 : hr + 1; for (let i = -br; i <= br; i++) B.set(cx + i, y0 + 1, pick(hc, 0.3 - i / (br * 4), i, 0)); for (let j = 0; j < hr * (hs === 'hut' ? 0.9 : 0.75); j++) for (let i = -hr + 1; i <= hr - 1; i++) B.set(cx + i, y0 - j, pick(hc, 0.55 - i / (hr * 3) - j * 0.03, i, j)); if (hs === 'kappe') { for (let i = -hr + 1; i <= hr - 1; i++) B.set(cx + i, y0 - 1, hex('#f0cc70')); B.rect(cx + dir * 1 - 1, y0 + 2, 3, 1, hex('#1a0a0c')); } else for (let i = -hr + 1; i <= hr - 1; i++) B.set(cx + i, y0 - 1, hex(o.band || '#1a1014')); }
  return B.canvas(); }
// ---------- Rathaus-Fassade (Abschrift aus eroeffnungsfilm.js) ----------
const SENF = P('#5a4418 #8a6a24 #b8902e #d8b04a #e6c468 #f4dc8a'), SENFA = P('#4a4030 #6a5c40 #8a7a54 #a89670 #bcac84 #d0c29a'), ZIEGEL = P('#3a1210 #5e1e16 #82301e #a4442a #c25a36 #d87a4c'), ZIEGELA = P('#2a1a18 #3e2622 #54342c #6a463a #7e5a4a');
const KUPFER = P('#1e3a34 #2a5a4c #3a7a64 #5a9a80 #8ac0a4'), KUPFERN = P('#4a2410 #7a3c18 #a85a28 #d07a3a #f0a060'), WEISS = P('#7a7a80 #a8a8ae #d0d0d4 #ececee #ffffff');
function rathausFassade(J, B, ox, yb, o) { const alt = o.alt, A = o.A, wp = alt ? SENFA : SENF, rp = alt ? ZIEGELA : ZIEGEL, x0 = ox + 40, x1 = ox + 280, top = yb - 96, stoneTop = yb - 38;
  const lit = (c, r) => !alt && o.lit && ((c * 5 + r * 3) % 4 !== 1);
  J.push(() => { shade(B, x0, top, x1 - x0, stoneTop - top, wp, (u, v, x, y) => { let k = 0.62 + (N2(x * 0.3, y * 0.3) - 0.5) * 0.12 - v / 300; if (alt) { const st = N1(x * 0.07, y * 0.06); if (st > 0.6) k -= (st - 0.6) * 1.2; if (N3(x * 0.5, y * 0.2) > 0.84) k = 0.15; } if (u < 8 || u > x1 - x0 - 9) { k = (Math.floor(v / 8) % 2) ? 0.95 : 0.8; return pick(alt ? RUINW : WEISS, k, x, y) && null; } return k; });
    for (let y = top; y < stoneTop; y++) for (const xs of [x0, x1 - 8]) for (let i = 0; i < 8; i++) B.set(xs + i, y, pick(alt ? RUINW : WEISS, ((Math.floor((y - top) / 8) % 2) ? 0.78 : 0.62) - (i === 7 ? 0.2 : 0) + (alt && N1(xs * 0.2, y * 0.2) > 0.6 ? -0.2 : 0), xs + i, y)); });
  J.push(() => { shade(B, x0, stoneTop, x1 - x0, yb - stoneTop, STONE, (u, v, x, y) => { const row = Math.floor(v / 7), off = (row % 2) * 9, jx = (u + off) % 18; let k = 0.62 + (N2(x * 0.4, y * 0.4) - 0.5) * 0.15; if (v % 7 === 6 || jx === 0) k = 0.25; if (alt && N1(x * 0.1, y * 0.2) > 0.62) k -= 0.15; return k; });
    for (let x = x0 - 2; x <= x1 + 2; x++) for (let j = 0; j < 4; j++) B.set(x, stoneTop - 1 + j, pick(alt ? RUINW : WEISS, 0.92 - j * 0.18, x, j)); });
  // Walmdach
  J.push(() => { for (let j = 0; j < 30; j++) { const ins = j * 1.4; for (let x = x0 - 6 + ins; x <= x1 + 6 - ins; x++) { let v = 0.5 + ((j % 4) === 0 ? -0.16 : 0) + (((x + (j >> 2) * 3) | 0) % 6 === 0 ? -0.08 : 0) + (N3(x * 0.4, j * 0.4) - 0.5) * 0.18 + (x < x0 + ins + 3 ? 0.1 : 0); if (alt && N1(x * 0.15, j * 0.3) > 0.7 && j > 3) { B.set(x, top - j, hex(((x | 0) % 7 === 0) ? '#3a281c' : '#140e12')); continue; } B.set(x, top - j, pick(rp, v, x, j)); } }
    for (let x = x0 - 6; x <= x1 + 6; x++) { B.set(x, top, pick(alt ? RUINW : WEISS, 0.9, x, 0)); B.set(x, top + 1, pick(alt ? RUINW : WEISS, 0.5, x, 0)); }
    for (const sx of [x0 + 30, x1 - 40]) for (let j = 0; j < 20; j++) for (let i = 0; i < 9; i++) B.set(sx + i, top - 26 - 6 + j, pick(ZIEGEL, 0.45 - i / 22 + ((j % 3) === 0 ? -0.15 : 0), sx + i, j)); });
  // Fenster: unten Rundbogen, oben Rechteck, mit weißen Rahmen; alt = Läden zu / blind
  J.push(() => { const cols = [62, 90, 118, 202, 230, 258]; cols.forEach((cx, c) => { for (const r of [0, 1]) { const wx = ox + cx - 6, wy = r ? top + 16 : stoneTop + 8, hh = r ? 22 : 24, L = lit(c, r);
      if (alt && (r === 0 || c % 2)) { for (const s of [0, 1]) shade(B, wx + s * 6, wy, 6, hh, P('#2a3a2a #3a4e3a #52684e #6a8262'), (u, v, x, y) => 0.45 - (u === 0 ? 0.15 : 0) + ((v % 4 === 0) ? -0.2 : 0) + (N1(x * 0.4, y * 0.3) - 0.5) * 0.3); continue; }
      win(B, wx, wy, 12, hh, L, { arch: r === 0, fr: alt ? '#8a8474' : '#f4f4f0', sill: alt ? '#706a5e' : '#e8e8e4' }); if (L) A.gl.push([wx + 6 - ox, wy + hh / 2, 18, '#ffc070', 0.3, 1]);
      if (!alt && r === 1 && o.blumen) for (let i = -1; i < 13; i++) { B.set(wx + i, wy + hh + 2, hex('#6a3a1a')); B.set(wx + i, wy + hh + 3, hex('#4a2a10')); if (i % 2 === 0) { B.set(wx + i, wy + hh + 1, hex(i % 4 ? '#e8384a' : '#ffd040')); B.set(wx + i, wy + hh, hex('#3a7a32')); } } } }); });
  // Uhrturm (Mitte) + Portal
  J.push(() => { const tx0 = ox + 140, tw = 40, ttop = yb - 122; shade(B, tx0, ttop, tw, yb - 96 - ttop + 8, wp, (u, v, x, y) => { let k = 0.66 - u / 160 + (N2(x * 0.3, y * 0.3) - 0.5) * 0.1; if (alt && N1(x * 0.08, y * 0.07) > 0.6) k -= 0.25; if (u < 3 || u > tw - 4) k = 0.9; return k; });
    for (let x = tx0 - 3; x <= tx0 + tw + 3; x++) for (let j = 0; j < 4; j++) B.set(x, ttop + j, pick(alt ? RUINW : WEISS, 0.95 - j * 0.15, x, j));
    for (let j = 0; j < 16; j++) { const ins = j * 1.3; for (let x = tx0 - 3 + ins; x <= tx0 + tw + 3 - ins; x++) B.set(x, ttop - j, pick(alt ? KUPFER : KUPFERN, 0.5 + (x < tx0 + tw / 2 ? 0.15 : -0.1) + ((j % 3) === 0 ? -0.15 : 0), x, j)); }
    for (let j = 0; j < 8; j++) B.set(tx0 + tw / 2, ttop - 16 - j, hex(alt ? '#6a5a30' : '#d4a444')); A.spitze = [tx0 + tw / 2 - ox, ttop - 16]; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= 5) B.set(tx0 + tw / 2 + x, ttop - 20 + y, pick(BRASS, 0.8 - x / 6 - y / 6, x, y));
    const ccx = tx0 + tw / 2, ccy = ttop + 18; A.uhr = [ccx - ox, ccy]; for (let y = -12; y <= 12; y++) for (let x = -12; x <= 12; x++) { const d = Math.hypot(x, y); if (d > 12) continue; B.set(ccx + x, ccy + y, d > 10.5 ? pick(BRASS, 0.6 - y / 30, x, y) : pick(alt ? P('#8a8474 #a39c8a #bab29e') : P('#d8d0b8 #ece4cc #fbf6e6'), 0.6 - x / 40 - y / 40, x, y)); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; B.set(ccx + Math.cos(a) * 9, ccy + Math.sin(a) * 9, hex('#2a2022')); }
    win(B, ccx - 4, ttop + 36, 8, 10, lit(9, 9), { arch: 1, fr: alt ? '#8a8474' : '#f4f4f0', sill: false });
    // Portal: zwei Säulen, Balkon, Doppeltür
    const dx = ccx - 10, dy = yb - 34; A.tuer = [dx - ox, dy, 20, 34]; shade(B, dx, dy, 20, 34, alt ? P('#2a1a10 #3a2414 #4a3020 #5a3c28') : P('#2a1408 #4a2810 #6a3c1a #8a5228 #a86a36'), (u, v, x, y) => { if (v < 10 && Math.hypot(u - 9.5, v - 10) > 10) return null; return 0.5 - (u === 9 || u === 10 ? 0.3 : 0) + ((u % 10 === 2 || u % 10 === 7) && v > 12 ? -0.15 : 0) + (N2(x * 0.5, y * 0.2) - 0.5) * 0.2; });
    for (const s of [-1, 1]) for (let y = dy - 8; y < yb; y++) for (let i = -2; i <= 2; i++) B.set(ccx + s * 15 + i, y, pick(alt ? RUINW : WEISS, 0.85 - i * 0.12, i, y));
    for (let x = ccx - 19; x <= ccx + 19; x++) { for (let j = 0; j < 3; j++) B.set(x, dy - 9 - j, pick(alt ? RUINW : WEISS, 0.8 - j * 0.2, x, j)); if ((x - ccx) % 3 === 0) for (let j = 0; j < 6; j++) B.set(x, dy - 12 - j, pick(alt ? RUINW : WEISS, 0.6, x, j)); } for (let x = ccx - 19; x <= ccx + 19; x++) B.set(x, dy - 18, pick(alt ? RUINW : WEISS, 0.9, x, 0));
    for (let i = -24; i <= 24; i++) for (let j = 0; j < 4; j++) B.set(ccx + i - (j > 1 ? 0 : 0), yb - j, pick(STONE, 0.75 - j * 0.1 - Math.abs(i) / 100, i, j)); });
  if (alt) J.push(() => { const R = rng(3); for (let k = 0; k < 7; k++) { const x = x0 + 10 + R() * (x1 - x0 - 20), y = stoneTop - 10 - R() * 40; for (let j = 0; j < 18; j++) B.set(x + Math.sin(j * 0.7) * 1.5, y + j, pick(P('#1a2a1a #2a4026 #3e5a32'), 0.5, x, j)); } });
}
const FILMS = {}, film = (id, f) => { FILMS[id] = f; };
// ======================================================================================================
// FROSTLIGHT – „Die Lichter gehen an“ (Drehbuch: Feste Konzept.md C1, 8 Einstellungen, ≈ 22 s)
// ======================================================================================================
const SKYW = P('#0a0e26 #10183a #18244e #223262 #2e4176 #3e5288 #56649a #7a78a8 #a088a8'), SNOWN = P('#3a4470 #4e5a86 #66749e #8290b6 #a2aecc #c4cee2 #e2e8f4 #f6f8fc');
const HILLW = P('#1a2244 #263058 #34406c #4a5884 #66749c'), TANNE = P('#050d0c #0a1814 #10241c #183226 #224230 #30563c #426c4a'), TANNEW = P('#2a2a1c #3e3a22 #5a4e2a #7a6630 #a08438 #c8a444');
const MITT1 = P('#5a0e14 #82161c #a82428 #c83c36 #e05a48'), MITT2 = P('#123a22 #1c5430 #28703e #3a8a50'), WOLLE = P('#3a2448 #54346a #6e4a8a #8a64a8 #a684c4');
const BIRN = ['#ffe6a8', '#ffa040', '#ff5038', '#58d070', '#6a9aff', '#ffe6a8'];
// Tanne von vorn (Pixel-Zeichnung): Etagen mit hängenden Zweigspitzen, Licht von links oben, Schnee auf den Etagen; liefert Birnchen-Stellen
function fichte(B, cx, yb, h, w, o) { o = o || {}; const n = o.n || 7, trunkH = Math.round(h * 0.07), pal = o.pal || TANNE, top = yb - h, sn = o.snow !== false, Bl = o.birnen;
  for (let y = yb - trunkH; y <= yb; y++) for (let x = -2; x <= 2; x++) B.set(cx + x, y, pick(P('#1a0e08 #2e1a10 #46281a'), 0.5 - x / 6, x, y));
  for (let t = 0; t < n; t++) { const ty0 = top + (h - trunkH) * (t / n) * 0.92, ty1 = top + (h - trunkH) * ((t + 1.6) / n) * 0.9 + 2, hw = w / 2 * (0.25 + 0.75 * (t + 1) / n);
    for (let y = Math.floor(ty0); y <= ty1; y++) { const k = (y - ty0) / (ty1 - ty0), half = hw * Math.pow(k, 0.85) + 1; for (let x = -Math.ceil(half) - 2; x <= half + 2; x++) {
        const edge = Math.abs(x) / half, tip = Math.sin(x * 0.9 + t * 2) * 1.4 + (N1(x * 0.4 + t * 7, y * 0.2) - 0.5) * 3, droop = k > 0.78 ? (Math.abs(x) % 5 < 2 ? 1 : 0) : 0;
        if (edge > 1 + tip / Math.max(6, half) || (k > 0.9 && droop === 0 && N2(x * 0.7, y) > 0.55)) continue;
        let v = 0.55 - x / (half * 2.6) - k * 0.18 + (N3(x * 0.6 + t * 3, y * 0.6) - 0.5) * 0.35 + (((x + y * 2 + t) & 3) === 0 ? 0.1 : 0) - (edge > 0.85 ? 0.12 : 0);
        if (sn && k < 0.42 + N2(x * 0.3, t) * 0.2 && v > 0.38 && N1(x * 0.5, y * 0.5 + t) > 0.42) { B.set(cx + x, y, pick(SNOWN, 0.55 + (x < 0 ? 0.25 : 0) - k * 0.4, cx + x, y)); continue; }
        B.set(cx + x, y, pick(pal, v, cx + x, y)); } }
    if (Bl) { const nb = Math.max(4, Math.round(hw / 3.2)); for (let q = 0; q < nb; q++) { const u = (q + 0.5) / nb * 2 - 1, k = 0.55 + 0.4 * Math.abs(Math.sin(u * 1.7 + t)), y = ty0 + (ty1 - ty0) * k, x = u * hw * Math.pow(k, 0.85) * 0.92 + Math.sin(t * 3 + q) * 1.2;
        Bl.push([cx + x, y, Bl.length % BIRN.length]); } } }
  return [cx, top]; }
function snowField(B, y0, seed, o) { o = o || {}; for (let y = y0; y < B.h; y++) for (let x = 0; x < B.w; x++) { const v = 0.42 + (y - y0) / (B.h - y0) * 0.45 + (N1(x * 0.05 + seed, y * 0.11) - 0.5) * 0.28 + (N3(x * 0.3, y * 0.6) - 0.5) * 0.08 + (o.warm ? 0.05 : 0); B.set(x, y, pick(o.pal || SNOWN, v, x, y)); } }
function flocken(seed, n) { return pts(seed, n, R => [R() * 340 - 10, R() * 190, R() * 6.28, 0.5 + R() * 0.8, R() < 0.3 ? 1 : 0]); }
function schnee(L, t, a) { for (const [x, y, ph, sp, big] of L) { const yy = ((y + t * 18 * sp) % 196) - 8, xx = x + Math.sin(t * 1.3 * sp + ph) * 5 + t * 4; dp(xx, yy, '#f4f8ff', (a || 0.85) * (big ? 1 : 0.7)); if (big) { dp(xx + 1, yy, '#dfe8f8', 0.5 * (a || 0.85)); dp(xx, yy + 1, '#dfe8f8', 0.5 * (a || 0.85)); } } }
// Traktor von der Seite (nach rechts), Hugo mit Wollmütze; fr = Radstellung
function traktor(fr) { const B = new Buf(56, 40), red = P('#4a0a0c #7a1612 #a8261c #cc3e2a #e8604a'), dark = P('#141418 #24242c #383842'), tyre = P('#0e0e10 #1a1a1e #2a2a30');
  const rad = (cx, cy, r) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d > r) continue; let c; if (d > r - 2.2) c = pick(tyre, 0.5 - y / (r * 3) + ((Math.round(Math.atan2(y, x) * 4 + fr * 1.5)) % 2 ? 0.15 : 0), x, y); else if (d > r * 0.4) c = pick(P('#a88a40 #c8a850 #e8d080'), 0.5 - (x + y) / (r * 4), x, y); else c = pick(P('#6a5428 #8a7034'), 0.5, x, y); B.set(cx + x, cy + y, c); }
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + fr * 0.4; for (let s = r * 0.45; s < r - 2.2; s += 0.5) B.set(cx + Math.cos(a) * s, cy + Math.sin(a) * s, hex('#6a5428')); } };
  // Motorhaube + Kühler
  shade(B, 20, 17, 30, 11, red, (u, v) => 0.55 + (v < 2 ? 0.3 : 0) - v / 30 - (u > 27 ? 0.25 : 0)); for (let v = 18; v < 27; v += 2) for (let u = 47; u < 50; u++) B.set(u, v, hex('#1a1a1e'));
  B.rect(48, 19, 2, 3, hex('#fff0c0')); shade(B, 8, 18, 14, 10, red, (u, v) => 0.45 - v / 30);
  // Kabine (Rahmen + Dach) mit Hugo
  for (let y = 4; y < 19; y++) { B.set(9, y, hex('#141418')); B.set(21, y, hex('#141418')); } shade(B, 7, 2, 17, 3, red, (u, v) => 0.6 - v * 0.15); for (let i = 7; i < 24; i++) B.set(i, 1, pick(SNOWN, 0.85, i, 1));
  const hug = figur({ h: 20, top: '#2a3a5a #3e527a #5a729a #7a92b8', hs: 'kappe', hutF: '#6a1418 #a8242a #d04a40', backe: true, skin: '#8a5a44 #c88a68 #e8b090 #f6d0b0', arm: 'vor', dir: 1 }); const tmp = hug.getContext('2d').getImageData(0, 0, hug.width, hug.height).data;
  for (let y = 0; y < Math.min(15, hug.height); y++) for (let x = 0; x < hug.width; x++) { const i = (y * hug.width + x) * 4; if (tmp[i + 3] > 100) B.set(15 - hug.width / 2 + x, 5 + y, [tmp[i], tmp[i + 1], tmp[i + 2]]); }
  for (let y = 0; y < 9; y++) B.set(40, 8 + y, hex('#24242c')); B.set(40, 7, hex('#3a3a40'));   // Auspuff
  rad(14, 28, 10); rad(42, 32, 6); return B.canvas(); }
// Tanne liegend auf dem Schlitten (Stamm rechts, zum Traktor)
function tanneLiegend() { const B0 = new Buf(52, 98); fichte(B0, 26, 95, 90, 46, { n: 6 }); const c0 = B0.canvas(), [c, g] = mk(100, 54); g.save(); g.translate(0, 52); g.rotate(-Math.PI / 2); g.drawImage(c0, 0, 0); g.restore();
  const B = new Buf(100, 60), id = g.getImageData(0, 0, 100, 54).data; for (let y = 0; y < 54; y++) for (let x = 0; x < 100; x++) { const i = (y * 100 + x) * 4; if (id[i + 3] > 100) B.set(x, y, [id[i], id[i + 1], id[i + 2]]); }
  for (let x = 22; x < 99; x++) { B.set(x, 52, pick(WOOD, 0.62, x, 0)); B.set(x, 53, pick(WOOD, 0.4, x, 1)); B.set(x, 54, pick(WOOD, 0.2, x, 2)); } for (const x of [20, 96]) for (let j = 0; j < 4; j++) { B.set(x + j, 54 - j, pick(WOOD, 0.5, x, j)); B.set(x + j + 1, 54 - j, pick(WOOD, 0.3, x, j)); }
  for (const x of [40, 70]) for (let y = 22; y < 52; y++) B.set(x, y, pick(P('#5a4a30 #8a7448 #b89a64'), 0.5, x, y)); void c; return B.canvas(); }
film('frostlight', () => { const J = [], A = { gl: [] }; common(J);
  // ===== 1 Waldrand im Schnee, blaue Dämmerung: Hugo zieht die Tanne mit dem Traktor =====
  { const B = new Buf(W + 20, H); skyFill(J, B, SKYW, 150, 120, 0.25); J.push(() => { starsInto(B, 5, 60, 60); A.a0 = B.canvas(); }); }
  { const B = new Buf(W + 28, H); J.push(() => { farHills(B, 84, 7, HILLW, 3, 0); for (let x = 0; x < B.w; x++) for (let y = 70; y < 100; y++) { const c = B.get(x, y); if (c && N1(x * 0.08, y * 0.2) > 0.5 && y < 84 + Math.sin(x * 0.03 + 3) * 7 + 6) B.set(x, y, pick(SNOWN, 0.4, x, y), 0.5); } A.a1 = B.canvas(); }); }
  { const B = new Buf(W + 40, H); const R = rng(11), FW = []; for (let i = 0; i < 46; i++) { const x = i * 8 + R() * 6, h = 26 + R() * 22; FW.push([x, 122 + R() * 4, h, 4 + (R() * 3 | 0)]); } for (let q = 0; q < 46; q += 12) J.push(() => { for (const [x, yb, h, n] of FW.slice(q, q + 12)) fichte(B, x, yb, h, h * 0.55, { n, pal: P('#040a10 #08121a #0e1a24 #142430 #1c3040 #26405a') }); }); J.push(() => { A.a2 = B.canvas(); }); }
  { const B = new Buf(W + 40, H); J.push(() => { snowField(B, 120, 4); for (let x = 0; x < B.w; x++) { const y = 150 + Math.sin(x * 0.02) * 2; for (let j = 0; j < 3; j++) B.set(x, y + j, pick(SNOWN, 0.42 - j * 0.04, x, y), 0.5); } A.a3 = B.canvas(); }); }
  J.push(() => { A.trak = [0, 1, 2].map(f => traktor(f)); A.lieg = tanneLiegend(); }); A.fl1 = flocken(3, 70);
  const s1 = { d: 3.4, draw(t) { const pan = t * 3; blit(A.a0, -10 - pan * 0.2, 0); dynStart(); dglow(250, 70, 90, '#f0a8a0', 0.18, 1.4); dynEnd(0, 0, 'screen'); blit(A.a1, -14 - pan * 0.4, 0); fogBand(FOG2, 96, 4, t, 0.3, -14); blit(A.a2, -20 - pan * 0.7, 0); blit(A.a3, -20 - pan, 0);
    dynStart(); const tx0 = -90 + t * 62, yb = 152; for (let x = -40; x < tx0 - 70; x++) { dp(x, yb + 1, '#4e5a86', 0.6); dp(x, yb + 3, '#4e5a86', 0.4); }   // Spur
    dimg(A.lieg, tx0 - 98, yb - 56); for (let i = 0; i < 9; i++) dp(tx0 - 3 + i, yb - 3 - i * 0.7, '#c8b080');   // Seil
    const tr = A.trak[(t * 7 | 0) % 3]; dimg(tr, tx0, yb - 38); dglow(tx0 + 52, yb - 18, 22, '#fff0c0', 0.45, 1.2); puff(tx0 + 40, yb - 34, ((t * 1.4) % 1), '#c8ccd8', 6);
    schnee(A.fl1, t, 0.8); dynEnd(0, 0); vignette(0.5); } };
  // ===== 2 Nah: Fäustlinge ziehen das Seil straff, die Tanne richtet sich auf =====
  { const B = new Buf(W + 20, H); skyFill(J, B, SKYW, 120, H, 0.35); J.push(() => { A.b0 = B.canvas(); }); }
  { const B = new Buf(90, 170); J.push(() => { fichte(B, 45, 166, 160, 84, { n: 7 }); A.b1 = B.canvas(); }); }
  { const mkHand = (pal, arm) => { const B = new Buf(76, 52);
      for (let y = 10; y < 46; y++) for (let x = 26; x < 38; x++) { if (y < 44 - (x - 26) * 2.6 || y > 48 - (x - 26) * 0.6) continue; B.set(x, y, pick(P('#b8b0a0 #d8d0c0 #f0ece0 #ffffff'), 0.7 - (x % 2) * 0.25 - (y - 10) / 90, x, y)); }   // Bündchen
      for (let y = 2; y < 46; y++) for (let x = 30; x < 76; x++) { const fx = (x - 52) / 21, fy = (y - 26) / 17, inF = fx * fx + fy * fy <= 1, inT = ((x - 45) / 9) ** 2 + ((y - 9) / 6.5) ** 2 <= 1; if (!inF && !inT) continue;
        const rib = (x + (y >> 1)) % 4 === 0, stern = inF && Math.abs(fy) < 0.55 && ((x * 5 + y * 3) % 19) === 0, band = Math.abs(y - 33) < 2 && inF; let v = 0.64 - fx * 0.2 - fy * 0.24 + (rib ? -0.12 : 0) + (inT && !inF ? 0.1 : 0) - (inT && inF && y > 13 ? 0.2 : 0);
        B.set(x, y, stern || band ? pick(P('#c8c0b0 #e8e0d0 #ffffff'), 0.7 - fy * 0.2, x, y) : pick(pal, v, x, y)); }
      for (let x = 36; x < 70; x++) B.set(x, 19 + Math.round((x - 52) * (x - 52) / 120), pick(pal, 0.15, x, 0));   // Fingerkante
      return B; };
    J.push(() => { A.h1 = mkHand(MITT1, P('#121a28 #1e2a40 #2e3e5a #44567a')).canvas(); A.h2 = mkHand(MITT2, P('#24160c #3a2616 #563c24 #765636')).canvas(); }); }
  A.fl2 = flocken(9, 40);
  const s2 = { d: 3.4, draw(t) { blit(A.b0, -10, 0); dynStart(); dglow(240, 160, 140, '#f0b088', 0.2, 1.4); dynEnd(0, 0, 'screen'); fogBand(FOG1, 120, 6, t, 0.3);
    dynStart(); const k = ss(0.2, 3.0, t), jerk = Math.max(0, Math.sin(t * 9)) * (1 - k) * 2, ang = lerp(-1.05, -0.02, k) + Math.sin(t * 12) * 0.01 * (1 - k);
    const px = 262, py = 196; dg.save(); dg.translate(px + 20, py + 20); dg.rotate(ang); dg.drawImage(A.b1, -45, -168); dg.restore();
    // Seil: von den Händen (links unten) zur Tanne
    const tipX = px + Math.sin(ang) * 120, tipY = py - Math.cos(ang) * 120, hx = 96 - jerk * 2, hy = 146 + jerk; const n = 80; for (let i = 0; i <= n; i++) { const q = i / n, x = lerp(hx, tipX, q), y = lerp(hy, tipY, q) + Math.sin(q * Math.PI) * 3 * (1 - k * 0.6); dp(x, y, '#c8b080'); dp(x, y + 1, '#7a6440'); }
    const q2 = 0.16, h2x = lerp(hx, tipX, q2), h2y = lerp(hy, tipY, q2) + Math.sin(q2 * Math.PI) * 3 * (1 - k * 0.6); const arm = (x, y, c0, c1, c2) => { for (let r = 0; r < 120; r += 0.5) for (let w = -11; w <= 11; w++) { const X = x - r * 0.72 - w * 0.6, Y = y + r * 0.6 - w * 0.72; dp(X, Y, w < -9 ? c2 : w > 8 ? c0 : ((Math.round(r) + w) % 9 === 0 ? c0 : c1)); } };
    arm(h2x - 18 + jerk, h2y + 10, '#1a1008', '#3a2616', '#5a4028'); dimg(A.h2, h2x - 52 + jerk, h2y - 26 + jerk * 0.5); arm(hx - 18, hy + 10, '#0e1420', '#1e2a40', '#3a4c6a'); dimg(A.h1, hx - 52, hy - 26); puff(20, 120, ((t * 0.8) % 1), '#e8eef8', 7);
    schnee(A.fl2, t, 0.6); dynEnd(0, 0); vignette(0.55); } };
  // ===== 3 Kind auf den Schultern reicht den Papierstern nach oben =====
  { const B = new Buf(W + 20, H); skyFill(J, B, SKYW, 110, H, 0.42); J.push(() => { starsInto(B, 21, 40, 90); A.c0 = B.canvas(); }); }
  { const B = new Buf(170, 260); J.push(() => { fichte(B, 85, 256, 250, 150, { n: 8 }); A.c1 = B.canvas(); }); }
  J.push(() => { A.papa = figur({ h: 112, top: '#3a2a1a #5a4028 #7a5a38 #9a7650', bot: '#1a1a26 #2a2a3a #3c3c50', hs: 'kappe', hutF: '#123a22 #1c5430 #3a8a50', arm: 'hoch', armL: 'hoch', dir: 1 }); const ok = { h: 56, top: '#6a1418 #a8242a #d04a40 #e8705a', bot: '#1a2a4a #2a3e6a #3a5288', hs: 'kappe', hutF: '#d8d0c0 #f0ece0 #ffffff', arm: 'hoch', armL: 'unten', dir: 1 }; A.kind = figur(ok); A.kh = ok.hand[1]; });
  const starPx = (B, cx, cy, r) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const a = Math.atan2(y, x) + Math.PI / 2, d = Math.hypot(x, y), kk = (((a / (Math.PI * 2 / 5)) % 1) + 1) % 1, rr = r * (0.45 + 0.55 * Math.abs(kk - 0.5) * 2); if (d <= rr) B.push([cx + x, cy + y, d / r]); } };
  { const L0 = []; starPx(L0, 0, 0, 4); A.stern = L0; const L1 = []; starPx(L1, 0, 0, 6); A.stern6 = L1; }
  const s3 = { d: 2.4, draw(t) { const tilt = ss(0, 2.4, t) * 10; blit(A.c0, -10, tilt * 0.3); dynStart(); dglow(80, 40, 90, '#d8b8d0', 0.15, 1.4); dynEnd(0, 0, 'screen');
    blit(A.c1, 140, 18 + tilt); const tip = [225, 24 + tilt];
    dynStart(); const bx = 30, by = 206 + tilt * 0.6, ky = by - A.papa.height - A.kind.height * 0.52, kx = bx + A.papa.width / 2 - A.kind.width / 2 + 2; dimg(A.papa, bx, by - A.papa.height); dimg(A.kind, kx, ky);
    const hk = [kx + A.kh[0], ky + A.kh[1] - 5], q = ss(0.45, 1.35, t), sx = lerp(hk[0], tip[0], q), sy = lerp(hk[1], tip[1] + 1, q) - Math.sin(q * Math.PI) * 14, St = q < 1 ? A.stern6 : A.stern;
    for (const [x, y, d] of St) dp(sx + x, sy + y, d > 0.75 ? '#d8c080' : '#f4e6b0'); if (q >= 1) dglow(tip[0], tip[1] + 1, 12, '#fff0c0', 0.3 + 0.1 * Math.sin(t * 6), 1.4);
    dynEnd(0, 0); vignette(0.5); } };
  // ===== 4 Rathausplatz von oben (hohe Kamera): Leute im Kreis um die dunkle Tanne, Atemwolken, Buden mit kleinen Lichtern =====
  const budeV = (B, x0, yb, w, Lm) => { const h = 30, top = yb - h; shade(B, x0, top, w, h, WOOD, (u, v, X, Y) => 0.42 + ((u % 6) === 0 ? -0.18 : 0) + (N2(X * 0.3, Y * 0.1) - 0.5) * 0.12 - v / 200);
    shade(B, x0 + 6, top + 8, w - 12, 13, P('#2a1406 #5a3010 #a86a2a #e8a850 #ffd890'), (u, v) => 0.55 + 0.25 * Math.sin(u * 0.4) * 0.3 - v / 40); for (let u = x0 + 4; u < x0 + w - 4; u++) { B.set(u, top + 21, pick(WOOD, 0.75, u, 0)); B.set(u, top + 22, pick(WOOD, 0.45, u, 1)); }
    for (let i = 0; i < 6; i++) { const cx2 = x0 + 10 + i * (w - 20) / 5; for (let j = 0; j < 3; j++) B.set(cx2, top + 18 - j, hex(['#c8382a', '#e8d0a0', '#c0703a'][i % 3])); }
    for (let j = 0; j < 14; j++) { const ins = j * (w / 2 + 6) / 14; for (let x = x0 - 6 + ins; x <= x0 + w + 6 - ins; x++) B.set(x, top - j, j < 4 || N1(x * 0.25, j * 0.5) > 0.3 ? pick(SNOWN, 0.62 - j * 0.012, x, j) : pick(ZIEGELA, 0.4, x, j)); }
    for (let i = 0; i <= 10; i++) Lm.push([x0 - 4 + i * (w + 8) / 10, top + 1 + Math.sin(i / 10 * Math.PI) * 2, i]); };
  { const B = new Buf(W + 20, H); A.lam4 = []; J.push(() => { for (let y = 0; y < 46; y++) for (let x = 0; x < B.w; x++) B.set(x, y, pick(SKYW, 0.08 + y / 110 + (N1(x * 0.03, y * 0.05) - 0.5) * 0.08, x, y)); }); J.push(() => {
      const HC = [P('#1a1012 #2a1a1c #3a2628'), P('#101822 #1a2634 #263446'), P('#1e1c12 #2e2a1a #403a24'), P('#18121e #261c2e #34283e')]; let x = -4, k = 0;
      while (x < B.w) { const w = 34 + (k * 13) % 22, h = 20 + (k * 7) % 14, top = 46 - h; shade(B, x, top, w, h, HC[k % 4], (u, v) => 0.5 - u / (w * 3)); for (let j = 0; j < 7; j++) for (let xx = x - 2 + j; xx <= x + w + 2 - j; xx++) B.set(xx, top - j, pick(SNOWN, 0.35 + j * 0.02, xx, j));
        for (let wi = 0; wi < Math.floor(w / 12); wi++) { const fx = x + 5 + wi * 12, fy = top + 6; if ((k + wi) % 3 === 0) continue; B.rect(fx, fy, 4, 5, hex('#3a2410')); B.rect(fx + 1, fy + 1, 2, 3, hex(((k + wi) % 2) ? '#ffc870' : '#e8a050')); } x += w + 3; k++; } });
      for (let y0 = 46; y0 < H; y0 += 34) J.push(() => { for (let y = y0; y < Math.min(H, y0 + 34); y++) { const pr = (y - 46) / (H - 46), row = Math.floor(Math.pow(pr, 0.7) * 22); for (let x = 0; x < B.w; x++) { const off = row % 2 ? 4 + pr * 6 : 0, cw = 5 + pr * 12, joint = ((x + off) % cw) < 1 || Math.abs(Math.pow(pr, 0.7) * 22 - row) < 0.06 + pr * 0.04;
          let v = 0.2 + pr * 0.22 + (N1(x * 0.05, y * 0.08) - 0.5) * 0.16 + (joint ? -0.06 : 0); if (N2(x * 0.11, y * 0.16) > 0.6) v += 0.05; B.set(x, y, pick(SNOWN, v, x, y)); } } });
      J.push(() => { budeV(B, 12, 130, 66, A.lam4); budeV(B, 262, 134, 66, A.lam4); A.d0 = B.canvas(); }); }
  { const B = new Buf(120, 134); J.push(() => { fichte(B, 60, 130, 122, 84, { n: 7, pal: P('#03080a #061210 #0a1a16 #10241e #183028 #224034') }); A.d1 = B.canvas(); }); }
  J.push(() => { const OUT = [['#6a1418 #a8242a #d04a40 #e8705a', 'kappe', '#123a22 #1c5430 #3a8a50'], ['#2a3a6a #3a4e8a #5a6eaa #7a8eca', 'kappe', '#d8d0c0 #f0ece0 #ffffff'], ['#3a2a1a #5a4028 #7a5a38 #9a7650', 'hut', '#2a1a10 #3a2414 #5a3c28'], ['#123a22 #1c5430 #28703e #3a8a50', 'kappe', '#6a1418 #a8242a #d04a40'], ['#3a2448 #54346a #6e4a8a #8a64a8', 'dutt', '#2a0a10 #5e1e26 #9c3a3c']];
    A.vorn4 = [18, 23].map(h => OUT.map(([tp, hs, hf]) => figur({ h, top: tp, hs, hutF: hf, bot: '#1a1a26 #2a2a3a #3c3c50', backe: false, arm: 'unten', skin: '#5a3a2c #8a6050 #a87a64 #c09078' })));
    A.ruck4 = [20, 24].map(h => OUT.map(([tp, hs, hf]) => { const B = new Buf(Math.round(h * 0.7), h + 2), cx2 = B.w / 2, hr = h * 0.16, sh = h * 0.19, ct = P(tp), hc = P(hf); for (let y = 0; y <= h; y++) for (let x = -sh - 2; x <= sh + 2; x++) { const yy = y - hr * 1.9; if (yy < 0) continue; const k = yy / (h - hr * 1.9), ww = k < 0.12 ? sh * (0.55 + k * 3.7) : sh * (1 - (k - 0.12) * 0.12); if (Math.abs(x) > ww) continue; B.set(cx2 + x, y, k > 0.88 ? pick(P('#14141c #22222e'), 0.5, x, y) : pick(ct, 0.42 - x / (ww * 3) - k * 0.2 + (Math.abs(x) < 0.6 && k > 0.2 ? -0.1 : 0), x, y)); }
      for (let y = -hr; y <= hr; y++) for (let x = -hr; x <= hr; x++) if (x * x + y * y <= hr * hr) B.set(cx2 + x, hr + 1 + y, y < hr * 0.2 && hs !== 'dutt' ? pick(hc, 0.5 - x / (hr * 3), x, y) : pick(P('#1a120e #2e2018 #42302a'), 0.5 - x / (hr * 3), x, y)); return B.canvas(); })); });
  A.ring = pts(44, 30, (R, i) => { const a = i / 30 * Math.PI * 2 + R() * 0.1; return [170 + Math.cos(a) * (86 + R() * 8), 150 + Math.sin(a) * (20 + R() * 4), i % 5, R() * 6.28, Math.sin(a)]; }).sort((a, b) => a[1] - b[1]);
  const s4 = { d: 3.4, draw(t) { const py = lerp(4, -6, ss(0, 3.4, t)); blit(A.d0, -10, py);
    dynStart(); let tree = false; const tr = () => { tree = true; dimg(A.d1, 170 - 60 - 10, 150 - 130 + py); };
    for (const [x, y, k, ph, sn] of A.ring) { if (!tree && y >= 150) tr(); const xx = x - 10, yy = y + py, near = y > 158 ? 1 : 0;
      if (sn < 0) { const f = A.vorn4[y > 140 ? 1 : 0][k]; dimg(f, xx - f.width / 2, yy - f.height + 1); const br = ((t * 0.75 + ph) % 1.7); if (br < 0.9) for (let q = 0; q < 3; q++) dp(xx + 1 + br * 4 + q, yy - f.height * 0.82 - br * 6 - q * 0.6, '#eef4ff', (1 - br / 0.9) * 0.5); }
      else { const f = A.ruck4[near][k]; dimg(f, xx - f.width / 2, yy - f.height + 1); } }
    if (!tree) tr();
    for (const [x, y, k] of A.lam4) { const on = Math.sin(t * 3 + k * 1.7) > -0.5, c = BIRN[k % BIRN.length]; dp(x - 10, y + py, on ? c : '#5a5048'); if (on) dglow(x - 10, y + py, 3, c, 0.35, 1.2); }
    for (const [bx0] of [[12], [262]]) dglow(bx0 + 33 - 10, 112 + py, 26, '#ffb060', 0.22, 1.4);
    dynEnd(0, 0); vignette(0.6); } };
  // ===== 5 Nah: Rosies Hand im Strickhandschuh am Messing-Schalter. Pause. =====
  { const B = new Buf(W + 16, H); J.push(() => { for (let y = 0; y < H; y++) for (let x = 0; x < B.w; x++) { const pl = Math.floor(x / 22), seam = x % 22 === 0; B.set(x, y, pick(WOOD, 0.22 + (pl % 2 ? 0.06 : 0) + (N2(x * 0.15, y * 0.04 + pl * 3) - 0.5) * 0.18 + (seam ? -0.15 : 0), x, y)); }
      // Kabel nach oben, Schaltkasten aus Messing
      for (let y = 0; y < 60; y++) for (let i = 0; i < 3; i++) B.set(150 + i, y, pick(P('#101012 #1e1e22 #30303a'), 0.5 - i * 0.15, i, y));
      shade(B, 110, 56, 84, 88, BRASS, (u, v) => { const e = u < 3 || v < 3 || u > 80 || v > 84; return 0.5 - (u + v) / 400 + (e ? 0.25 : 0) + (N1(u * 0.2, v * 0.2) - 0.5) * 0.12; });
      for (const [sx, sy] of [[116, 62], [186, 62], [116, 136], [186, 136]]) { B.set(sx, sy, hex('#4a3010')); B.set(sx + 1, sy, hex('#fff0b0')); }
      shade(B, 136, 70, 32, 18, P('#1a1410 #2a2018 #3a2c22'), (u, v) => 0.5 - v / 40); text(B, 'ON', 146, 75, hex('#f0cc70')); shade(B, 136, 112, 32, 18, P('#1a1410 #2a2018 #3a2c22'), (u, v) => 0.5 - v / 40); text(B, 'OFF', 143, 117, hex('#b89850'));
      for (let y = 92; y < 108; y++) for (let x = 146; x < 158; x++) B.set(x, y, pick(P('#2a2a30 #4a4a52 #6a6a74'), 0.5 - (x - 152) / 14, x, y));   // Drehpunkt
      A.e0 = B.canvas(); }); }
  { const B = new Buf(46, 40); J.push(() => { // Strickhandschuh von rechts, Finger um den Knauf (Knauf-Mitte bei 13/18)
      for (let y = 0; y < 40; y++) for (let x = 0; x < 46; x++) { const pal = ((x - 22) / 17) ** 2 + ((y - 19) / 13) ** 2 <= 1, fin = x < 22 && ((x - 13) / 9) ** 2 + ((y - 18) / 10) ** 2 <= 1 && ((x - 13) / 4.6) ** 2 + ((y - 18) / 4.6) ** 2 > 1 && x > 5, dau = ((x - 20) / 6) ** 2 + ((y - 7) / 4.5) ** 2 <= 1, cuff = x >= 34 && y > 8 && y < 33;
        if (!pal && !fin && !dau && !cuff) continue; const rib = (x * 2 + y) % 5 === 0; let c;
        if (cuff) c = pick(P('#8a7aa0 #b0a0c8 #d0c4e4 #ece4f8'), 0.6 - (x % 2) * 0.3 - y / 120, x, y); else { const fold = fin && (y === 12 || y === 17 || y === 22); c = pick(WOLLE, 0.6 - (x - 22) / 60 - (y - 19) / 50 + (rib ? -0.12 : 0) + (dau ? 0.08 : 0) - (fold ? 0.25 : 0), x, y); }
        B.set(x, y, c); } A.hand = B.canvas(); }); }
  const s5 = { d: 2.4, draw(t) { blit(A.e0, -8, 0); dynStart(); dglow(150, 40, 110, '#ffc070', 0.22, 1.4); dynEnd(0, 0, 'screen');
    dynStart(); const k = ss(1.5, 1.72, t), ang = lerp(2.55, 0.55, k) + (t < 1.5 ? Math.sin(t * 3) * 0.015 : 0), cx = 152, cy = 100, kx = cx + Math.sin(ang) * 30, ky = cy - Math.cos(ang) * 30;
    for (let r = 0; r < 28; r++) for (let w = -2.5; w <= 2.5; w += 0.5) { const x = cx + Math.sin(ang) * r + Math.cos(ang) * w, y = cy - Math.cos(ang) * r + Math.sin(ang) * w; dp(x, y, w < -1.8 ? '#fff0b0' : w > 1.8 ? '#6a4a18' : '#c8983a'); }
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if (x * x + y * y <= 25) dp(kx + x, ky + y, x + y < -4 ? '#6a6a74' : '#141418');
    // Ärmel (Rosies lila Mantel) aus dem rechten Bildrand
    const hx = kx - 13, hy = ky - 18; for (let x = hx + 40; x < 330; x++) { const yy = hy + 10 + (x - hx - 40) * 0.25; for (let j = 0; j < 22; j++) dp(x, yy + j, j < 2 ? '#8a7ab0' : j > 18 ? '#2a1e3e' : ((x + j) % 6 === 0 ? '#4a3a66' : '#5a4a7a')); }
    dimg(A.hand, hx, hy);
    if (t > 1.72 && t < 2.1) { const a = 1 - (t - 1.72) / 0.38; dglow(cx, cy, 20, '#fff6c0', a, 1.2); for (let i = 0; i < 10; i++) dp(cx + Math.cos(i * 0.7) * (6 + (t - 1.72) * 50), cy + Math.sin(i * 1.9) * 7, '#fff0a0', a); }
    dynEnd(0, 0); vignette(0.55); } };
  // ===== 6 Lichter laufen den Baum hinauf, Gesichter werden warm-gold, Nebel leuchtet bernstein =====
  { const B = new Buf(W + 20, H); skyFill(J, B, SKYW, 130, H, 0.18); J.push(() => { starsInto(B, 33, 50, 70); A.f0 = B.canvas(); }); }
  { const B = new Buf(W + 20, H); A.fb = []; J.push(() => { fichte(B, 170, 176, 166, 132, { n: 8, birnen: A.fb }); A.f1 = B.canvas(); }); }
  { const mkK = (pal, glowy) => { const B = new Buf(W + 20, 60); const R = rng(17); for (let i = 0; i < 15; i++) { const x = 10 + i * 23 + R() * 8, r = 11 + R() * 4, hat = R() < 0.7, hc = ['#6a1418', '#123a22', '#2a3a6a', '#6e4a8a', '#8a6a20'][i % 5];
        for (let y = -r * 1.2; y <= r * 2.4; y++) for (let x2 = -r * 1.5; x2 <= r * 1.5; x2++) { const head = (x2 / r) ** 2 + (y / (r * 1.15)) ** 2 <= 1, sh = y > r * 0.8 && (x2 / (r * 1.55)) ** 2 + ((y - r * 2.4) / (r * 1.7)) ** 2 <= 1; if (!head && !sh) continue; let v = 0.35 - y / (r * 8) + (glowy ? 0.25 - (Math.abs(x2) / r) * 0.1 : -x2 / (r * 6)); const isHat = hat && head && y < -r * 0.25;
          B.set(x + x2, 30 + y, isHat ? pick(glowy ? P('#4a1a10 ' + hc + ' #e8a050') : P('#08080e ' + hc), v + 0.1, x2, y) : pick(pal, v, x + x2, y)); } } return B; };
    J.push(() => { A.kk = mkK(P('#05060c #0a0c18 #121626 #1a2034 #242a40'), 0).canvas(); }); J.push(() => { A.kw = mkK(P('#0e0806 #1e120a #3a2212 #5e3a1c #8e5a28 #c8883a'), 1).canvas(); }); }
  const s6 = { d: 4.4, draw(t) { const up = ss(0.4, 2.8, t), pan = -lerp(0, 8, ss(0, 4.4, t)); blit(A.f0, -10, pan * 0.3);
    dynStart(); dglow(170, 100, 150, '#ffb860', 0.12 + up * 0.5, 1.5); dynEnd(0, 0, 'screen'); fogBand(FOGW, 128, 5, t, 0.1 + up * 0.35); blit(A.f1, -10, pan + 4);
    dynStart(); const yTop = 10, yBot = 172, lvl = lerp(yBot, yTop - 6, up); for (const [x, y, ci] of A.fb) { if (y < lvl) { dp(x - 10, y + pan + 4, '#3a3428'); continue; } const c = BIRN[ci], tw = 0.75 + 0.25 * Math.sin(t * 7 + x * 0.3 + y); dglow(x - 10, y + pan + 4, 4, c, 0.45 * tw, 1.3); dp(x - 10, y + pan + 4, '#fffbe8'); dp(x - 11, y + pan + 4, c); dp(x - 9, y + pan + 4, c); }
    if (up > 0.97) { const a = ss(2.8, 3.3, t); dglow(160, 4 + pan + 4, 16, '#fff0c0', 0.6 * a, 1.2); for (const [x, y, d] of A.stern) dp(160 + x * 0.8, 6 + pan + 4 + y * 0.8, d > 0.75 ? '#e8c070' : '#fff6c8'); }
    dynEnd(0, 0); blit(A.kk, -10, 140); if (up > 0) blit(A.kw, -10, 140, up * 0.9); vignette(0.45); } };
  // ===== 7 Fenster: eine Kerze nach der anderen; ganz hinten oben blinkt die Sternwarte einmal =====
  { const B = new Buf(W + 20, H); skyFill(J, B, SKYW, 140, H, 0.1); J.push(() => { starsInto(B, 41, 70, 80); farHills(B, 70, 9, HILLW, 5, 0); const ox = 266, oy = 62; shade(B, ox - 10, oy, 20, 12, STONE, (u, v) => 0.4 - u / 60); for (let y = -9; y <= 0; y++) for (let x = -10; x <= 10; x++) if (x * x + (y * 1.1) ** 2 <= 100) B.set(ox + x, oy + y, pick(P('#2a3448 #3e4a62 #56627c'), 0.5 - x / 30 - y / 20, x, y)); A.ow = [ox, oy - 3]; A.g0 = B.canvas(); }); }
  { const B = new Buf(W + 30, H); A.kz = []; J.push(() => { const HC = [P('#2a1a18 #3e2622 #54342c #6a463a #7e5a4a'), P('#1e2a36 #2a3a4a #3a4e60 #4e6476'), P('#3a3420 #50482c #686038 #807848'), P('#2a2030 #3c2e44 #504058 #66546e')];
      let x = 0, k = 0; while (x < B.w) { const w = 64 + (k * 17) % 22, hgt = 84 + (k * 29) % 26, yb = H, top = yb - hgt, pal = HC[k % 4]; shade(B, x, top, w, hgt, pal, (u, v, X, Y) => 0.5 - u / (w * 3) + (N2(X * 0.3, Y * 0.3) - 0.5) * 0.12 + ((v % 9) === 0 ? -0.05 : 0));
        for (let j = 0; j < 14; j++) { const ins = j * (w / 2 + 4) / 14; for (let xx = x - 4 + ins; xx <= x + w + 4 - ins; xx++) B.set(xx, top - j, pick(SNOWN, 0.75 - j * 0.01 - (N1(xx * 0.2, j * 0.4) < 0.35 ? 0.16 : 0), xx, j)); }
        for (const [fx, fy] of [[x + 12, top + 22], [x + w - 26, top + 22], [x + 12, top + 54], [x + w - 26, top + 54]]) { win(B, fx, fy, 14, 18, false, { fr: '#e6dabc', sill: '#cec2a2' }); for (let i = -1; i <= 15; i++) B.set(fx + i, fy + 19, pick(SNOWN, 0.8, i, 0)); A.kz.push([fx + 7 - 10, fy + 15]); }
        x += w + 6; k++; } A.g1 = B.canvas(); }); }
  const s7 = { d: 2.4, draw(t) { const pan = -lerp(0, 10, ss(0, 2.4, t)); blit(A.g0, -10, 0); dynStart(); const bl = t > 1.5 && t < 1.85 ? Math.sin((t - 1.5) / 0.35 * Math.PI) : 0; if (bl > 0) { dglow(A.ow[0] - 10, A.ow[1], 22, '#fff0c0', bl * 0.9, 1.2); dp(A.ow[0] - 10, A.ow[1], '#ffffff'); } dynEnd(0, 0, 'screen');
    blit(A.g1, -10 + pan, 0); dynStart(); const order = A.kz.map((q, i) => [q, (i * 7) % A.kz.length]); for (const [q, o] of order) { const ton = 0.1 + o / A.kz.length * 1.6; if (t < ton) continue; const a = Math.min(1, (t - ton) * 5), x = q[0] + pan, y = q[1], fl = 0.8 + 0.2 * Math.sin(t * 13 + o); dglow(x, y - 4, 10, '#ffb060', 0.45 * a * fl, 1.3); dr(x, y - 3, 2, 4, '#f4ecd8', a); dp(x, y - 4, '#ffd060', a); dp(x + 1, y - 5, '#fff0a0', a * fl); }
    dynEnd(0, 0); vignette(0.5); } };
  // ===== 8 Schlussbild: Baum im Schneefall, Platz voll =====
  { const B = new Buf(W + 20, H); skyFill(J, B, SKYW, 170, H, 0.05); J.push(() => { starsInto(B, 51, 40, 40); A.q0 = B.canvas(); }); }
  { const B = new Buf(W + 40, H), o = 20, yb = 150, AF = { gl: [] }; rathausFassade(J, B, o, yb, { alt: false, lit: true, A: AF });
    J.push(() => { for (let x = 0; x < B.w; x++) for (let y = 0; y < H; y++) { const c = B.get(x, y); if (!c) continue; const above = B.get(x, y - 1); if (!above && N1(x * 0.3, y) > 0.2) for (let j = 0; j < 3; j++) B.set(x, y + j, pick(SNOWN, 0.85 - j * 0.1, x, y)); }
      for (let y = yb - 96 - 30; y <= yb - 96; y++) for (let x = 0; x < B.w; x++) { const c = B.get(x, y); if (c && c[0] > c[2] + 30 && N1(x * 0.15, y * 0.4) > 0.32) B.set(x, y, pick(SNOWN, 0.8 - (yb - 96 - y) * 0.004 + (N3(x * 0.5, y) - 0.5) * 0.1, x, y)); }   // Schnee auf dem Dach
      snowField(B, yb, 9); A.q2 = B.canvas(); A.qgl = AF.gl; }); }
  { const B = new Buf(W + 40, H); A.qb = []; J.push(() => { fichte(B, 180, 166, 128, 96, { n: 7, birnen: A.qb }); A.q3 = B.canvas(); }); }
  J.push(() => { A.mini = [['#6a1418 #a8242a #d04a40 #e8705a', 'kappe', '#123a22 #1c5430 #3a8a50'], ['#2a3a6a #3a4e8a #5a6eaa #7a8eca', 'kappe', '#d8d0c0 #f0ece0 #ffffff'], ['#3a2a1a #5a4028 #7a5a38 #9a7650', 'hut', '#2a1a10 #3a2414 #5a3c28'], ['#123a22 #1c5430 #28703e #3a8a50', 'kappe', '#6a1418 #a8242a #d04a40'], ['#3a2448 #54346a #6e4a8a #8a64a8', 'dutt', '#2a0a10 #5e1e26 #9c3a3c']].map(([tp, hs, hf]) => figur({ h: 22, top: tp, hs, hutF: hf, bot: '#1a1a26 #2a2a3a #3c3c50', backe: false, arm: 'unten' })); });
  A.crowd = pts(61, 26, (R, i) => [10 + (i / 26) * 320 + R() * 8, 168 + (i % 3) * 5 + R() * 3, i % 5, R() * 6.28]); A.fl8 = flocken(13, 90);
  const s8 = { d: 3.6, draw(t) { const z = ss(0, 3.6, t), p2 = -20 + z * 4; blit(A.q0, -10, 0); blit(A.q2, p2, 0); dynStart(); A.qgl.forEach(([x, y, r, c, a], i) => dglow(x + 20, y, r, c, a * 0.6 * flick(t, i), 1.6)); dynEnd(p2, 0, 'screen');
    dynStart(); dglow(180, 105, 130, '#ffb860', 0.55, 1.5); dynEnd(-20 + z * 6, 0, 'screen'); blit(A.q3, -20 + z * 6, 0);
    dynStart(); for (const [x, y, ci] of A.qb) { const c = BIRN[ci], tw = 0.7 + 0.3 * Math.sin(t * 6 + x + y * 0.5); dglow(x, y, 5, c, 0.75 * tw, 1.2); dp(x, y, '#fffbe8'); dp(x - 1, y, c); dp(x + 1, y, c); } dglow(180, 36, 10, '#fff0c0', 0.5, 1.2); for (const [x, y, d] of A.stern) dp(180 + x * 0.7, 37 + y * 0.7, d > 0.75 ? '#e8c070' : '#fff6c8'); dynEnd(-20 + z * 6, 0);
    dynStart(); for (const [x, y, k, ph] of A.crowd) { const f = A.mini[k]; dimg(f, x + Math.sin(t * 0.7 + ph) * 1.5, y - f.height + 1); } schnee(A.fl8, t, 0.9); dynEnd(0, 0); vignette(0.4); } };
  return { A, jobs: J, scenes: [s1, s2, s3, s4, s5, s6, s7, s8], ton: 'frostlight', cap: { klein: L('Rathausplatz, 3. Dezember', 'Town hall square, December 3'), gross: L('Frostlight {j}', 'Frostlight {j}') } }; });

// ======================================================================================================
// Abspielen (wie eroeffnungsfilm.js)
// ======================================================================================================
const BUILT = {}, QUEUE = [], STAT = { n: 0, sum: 0, max: 0, over: 0, job: 0, jobAt: '', jobs: [] };
function prep(id) { if (BUILT[id] || !FILMS[id]) return BUILT[id] || null; const F = FILMS[id](); F.id = id;
  F.jobs.push(() => { if (!SCR) { [SCR] = mk(W * S, H * S); } if (!DY) { [DY, dg] = mk(W + 40, H + 40); } if (!OFF) { [OFF, og] = mk(W * S, H * S); } const g0 = SCR.getContext('2d'); g0.globalCompositeOperation = 'screen'; g0.drawImage(DY, 0, 0, DY.width * S, DY.height * S); g0.globalCompositeOperation = 'source-over'; g0.drawImage(OFF, 0, 0); dg.imageSmoothingEnabled = true; dg.drawImage(glowSpr(36, '#f0a8a0', 1.4), 0, 0, 180, 180); dg.imageSmoothingEnabled = false; dg.clearRect(0, 0, DY.width, DY.height); });   // Leinwände vorab (Leistung: kein großes Häppchen beim ersten Bild)
  for (let k = 0; k < 48; k++) F.jobs.push(() => { for (const v of Object.values(F.A || {}).concat([FOG1, FOG2, FOGW, VIG])) if (v && v.getContext && !v._x2) { x2(v); return; } });
  for (const r of [36, 30, 24, 20, 16, 12, 10, 6, 5, 4, 3]) for (const c of ['#ffb860', '#fff0c0', '#ffc070', '#f0a8a0', '#d8b8d0', '#ffb060', '#fff6c0', '#f0b088']) F.jobs.push(() => { glowSpr(r, c, 1.4); glowSpr(r, c, 1.2); glowSpr(r, c, 1.5); glowSpr(r, c, 1.3); glowSpr(r, c, 1.6); });
  F.scenes.forEach(sc => [0.05, sc.d - 0.05].forEach(t => F.jobs.push(() => { const k = X; if (!SCR) { [SCR] = mk(W * S, H * S); } X = SCR.getContext('2d'); try { sc.draw(t); } finally { X = k; } })));
  F.jobs.push(() => { if (!OFF) { [OFF, og] = mk(W * S, H * S); } });
  F.left = F.jobs.slice(); F.ready = false; BUILT[id] = F; return F; }
let SCR = null;
function work(F, ms) { const t0 = performance.now(); while (F.left.length && performance.now() - t0 < ms) { const j = F.left.shift(), a = performance.now(); try { j(); } catch (e) { console.warn('festfilm', e); } const d = performance.now() - a; if (d > 12) STAT.jobs.push([(F.id || '') + '#' + (F.jobs.length - F.left.length - 1), +d.toFixed(1)]); if (d > STAT.job) { STAT.job = d; STAT.jobAt = (F.id || '') + '#' + (F.jobs.length - F.left.length - 1); } } if (!F.left.length) F.ready = true; return F.ready; }
let idleOn = false;
function idlePump() { idleOn = false; const F = QUEUE.find(f => !f.ready); if (!F) return; if (PLAY) { idleOn = true; setTimeout(idlePump, 200); return; } work(F, 6); idleOn = true; (window.requestIdleCallback ? requestIdleCallback(idlePump, { timeout: 400 }) : setTimeout(idlePump, 60)); }
function prewarm(id) { const F = prep(id); if (!F || F.ready) return; if (!QUEUE.includes(F)) QUEUE.push(F); if (!idleOn) { idleOn = true; setTimeout(idlePump, 50); } }
let PLAY = null, CSS = 0;
const tx = o => (o && (o[window.LANG] || o.de)) || '';
const TX = { skip: L('Tippen: überspringen', 'Tap to skip') };
function css() { if (CSS) return; CSS = 1; const s = document.createElement('style');
  s.textContent = '#ffm{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:transparent;touch-action:none;cursor:pointer}'
    + '#ffm .ffm-box{position:relative;width:min(94vw,calc((100vh - 70px)*1.7778),880px);aspect-ratio:16/9;border:4px solid var(--wood,#8a5228);border-radius:10px;box-shadow:0 0 0 3px var(--woodD,#5a3010),0 10px 0 2px rgba(20,8,2,.5);background:#000;overflow:hidden;opacity:0;transform:scale(.96);transition:opacity .35s,transform .35s}'
    + '#ffm.on .ffm-box{opacity:1;transform:none}#ffm canvas{display:block;width:100%;height:100%;image-rendering:pixelated}'
    + '#ffm .ffm-cap{position:absolute;left:0;right:0;bottom:0;padding:6px 10px 8px;text-align:center;font-family:Px,monospace;color:#fff6dc;text-shadow:0 2px 0 #2a1406,0 0 6px #000;opacity:0;transition:opacity .5s;font-size:clamp(15px,3.6vmin,26px);line-height:1.1}'
    + '#ffm .ffm-cap small{display:block;font-size:.72em;color:#f0c870}#ffm .ffm-cap.on{opacity:1}'
    + '#ffm .ffm-skip{position:absolute;right:8px;top:6px;font-family:Px,monospace;font-size:12px;color:#fff6dc;opacity:.55;text-shadow:0 1px 0 #000}';
  document.head.appendChild(s); }
let OFF = null, og = null;
function drawFade(fn, a) { if (a >= 1) { fn(); return; } if (!OFF) { [OFF, og] = mk(W * S, H * S); } og.globalAlpha = 1; og.globalCompositeOperation = 'source-over'; og.fillStyle = '#000'; og.fillRect(0, 0, OFF.width, OFF.height); X = og; fn(); X = XM; X.globalAlpha = a; X.drawImage(OFF, 0, 0); X.globalAlpha = 1; }
const XF = 0.45;
function timeline(F) { let t = 0; F.at = F.scenes.map((s, i) => { const a = t; t += s.d - (i < F.scenes.length - 1 ? XF : 0); return a; }); F.capAt = F.at[F.at.length - 1] + 0.5; F.total = t; }
function frame(F, T) { X = XM; X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.fillStyle = '#000'; X.fillRect(0, 0, W * S, H * S);
  F.scenes.forEach((s, i) => { const a = F.at[i], e = a + s.d; if (T < a || T >= e + (i === F.scenes.length - 1 ? 99 : 0)) return; const lt = Math.min(T - a, s.d); if (i === 0) s.draw(lt); else drawFade(() => s.draw(lt), ss(a, a + XF, T)); }); }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fremd = () => !!(window.SPURFILM && SPURFILM.playing) || !!(window.EROEFFNUNG && EROEFFNUNG.playing);
function play(id, done, opt) {
  const F = prep(id); if (!F || PLAY || fremd()) return false; opt = opt || {};
  css(); const el = document.createElement('div'); el.id = 'ffm'; el.dataset.open = '1';   // data-open: Dialog-Warteschlangen (story.js uiBusy) warten
  el.innerHTML = '<div class="ffm-box"><canvas width="' + W * S + '" height="' + H * S + '"></canvas><div class="ffm-cap"></div><div class="ffm-skip"></div></div>';
  document.body.appendChild(el); const cv = el.querySelector('canvas'); XM = cv.getContext('2d'); XM.imageSmoothingEnabled = false; X = XM; XM.fillStyle = '#000'; XM.fillRect(0, 0, cv.width, cv.height);
  const j = opt.j || 1985, jf = s => String(s).split('{j}').join(j).split('{j1}').join(j + 1);
  el.querySelector('.ffm-skip').textContent = tx(TX.skip); const cap = el.querySelector('.ffm-cap'), C = F.cap || {}; cap.innerHTML = '<small>' + esc(jf(tx(C.klein))) + '</small>' + esc(jf(tx(C.gross)));
  let t0 = 0, raf = 0, end = false; const wasD = window.G && G.dialogOpen; if (window.G) G.dialogOpen = true;
  try { window.ui && ui.tempo1 && ui.tempo1('festfilm'); } catch (e) { /* egal */ }
  PLAY = { id, el, get t() { return t0 ? (performance.now() - t0) / 1000 : 0; } };
  const snd = 'film_' + (F.ton || id); let sndOn = false;
  const fin = () => { if (end) return; end = true; cancelAnimationFrame(raf); try { if (sndOn && window.SND && SND.amb && SND.amb.scene === snd) SND.sceneEnd(); else if (sndOn && window.SND && SND.sceneEnd) SND.sceneEnd(); } catch (e) { /* egal */ }
    el.classList.remove('on'); setTimeout(() => el.remove(), 320); PLAY = null; if (window.G) G.dialogOpen = !!wasD; try { window.ui && ui.tempoZurueck && ui.tempoZurueck('festfilm'); } catch (e) { /* egal */ }
    try { done && done(); } catch (e) { console.error(e); } };
  const stop = e => { e.stopPropagation(); e.preventDefault(); };
  el.addEventListener('pointerdown', e => { stop(e); if (t0) fin(); }); el.addEventListener('click', stop); el.addEventListener('pointerup', stop);
  const tick = () => { if (end) return; if (!F.ready) { work(F, 8); raf = requestAnimationFrame(tick); return; } if (!F.at) timeline(F);
    if (!t0) { t0 = performance.now(); el.classList.add('on'); try { sndOn = !!(window.SND && SND.scene && SND.scene(snd, { max: F.total + 1 })); } catch (e) { /* egal */ } }
    const T = (performance.now() - t0) / 1000, f0 = performance.now(); try { frame(F, T); } catch (e) { console.warn('festfilm', e); fin(); return; }
    const fd = performance.now() - f0; STAT.n++; STAT.sum += fd; if (fd > STAT.max) STAT.max = fd; if (fd > 50) STAT.over++; if (T >= F.capAt) cap.classList.add('on'); if (T >= F.total) { fin(); return; } raf = requestAnimationFrame(tick); };
  raf = requestAnimationFrame(tick); return true; }
function still(id, T, cv) { const F = prep(id); if (!F) return null; while (!F.ready) work(F, 1000); if (!F.at) timeline(F); const keep = XM; XM = cv.getContext('2d'); XM.imageSmoothingEnabled = false; frame(F, T); XM = keep; X = keep; return { total: F.total, capAt: F.capAt, cap: F.cap, at: F.at }; }
// vorab bauen, sobald der Dezember naht (Tag im Jahr 34–38), in kleinen Häppchen im Leerlauf
setInterval(() => { try { const s = window.G && G.S; if (!s || PLAY) return; const dj = ((s.day % 48) + 48) % 48; if (dj >= 34 && dj <= 38 && !(s.feste && s.feste.film && s.feste.film.frostlight)) prewarm('frostlight'); } catch (e) { /* egal */ } }, 5000);
window.FESTFILM = { stat: STAT, has: id => !!FILMS[id], ids: () => Object.keys(FILMS), play, prewarm, still, get playing() { return PLAY ? PLAY.id : null; }, _built: BUILT, W, H, S };
})();
