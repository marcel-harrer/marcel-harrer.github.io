// hexenfilm.js – 29-HEXE: Film „Das Haus im Wald“ / “The House in the Woods” (Endlos-Modus, Hollow's Eve, ca. 40 s, 12 Einstellungen).
// Drehbuch: Endlos-Erlebnisse Konzept.md B4. Technik wie js/eroeffnungsfilm.js: 320×180 Bildpunkte, doppelt gezeichnet, Ebenen mit Schwenk,
// Überblendung ohne Schwarz, Antippen überspringt, Ton über SND.scene('film_hexe') (Datei fehlt → still). Eigene Abschrift der Pixel-Grundlagen
// (keine fremde Datei ändern). Leistung: feste Ebenen in Häppchen vorab (prewarm erst, wenn die Spuren erschienen sind), je Bild nur Kopien + wenige Punkte;
// nach dem Abspielen werden alle Ebenen freigegeben. Texte kommen vom Aufrufer (js/hexe.js, i18n-hexe.js).
// API: window.HEXENFILM = { play(done(foto), opt), prewarm(), still(T, canvas), freigeben(), playing, bereit }
(() => {
'use strict';
const W = 320, H = 180, S = 2;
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
// ======================================================================================================
// 29-HEXE: „Das Haus im Wald“ – 12 Einstellungen (Drehbuch Endlos-Erlebnisse Konzept.md B4), gruselig (1–9), dann lustig-warm (10–12)
// ======================================================================================================
const NBLAU = P('#05060f #0a0d1c #10152a #171e38 #202a48 #2c3858'), STAMM = P('#05060c #0a0d18 #111626 #191f34 #222a44 #2e3856');
const FARN = P('#040a08 #08140f #0e2018 #152c20 #1e3a2a #2a4a34'), MOOS = P('#0a1208 #12200e #1c3016 #28401e #365228 #4a6a34');
const BALK = P('#0e0806 #1a0f0a #28170e #382012 #4a2a18 #5e3620 #74462a'), KUPF = P('#2a1208 #4a200e #6e3416 #964a20 #bc6a30 #de9048 #f6c070');
const LEHM = P('#0a0806 #141008 #1e180e #2a2014 #382a1a #4a3822'), VIOL = P('#12061a #200a2c #301040 #44185a #5a2474 #74348e');
const GLAS2 = P('#1a2624 #28403a #3a5a50 #507a6a #6e9a86'), MUS = P('#1a0814 #2e0e22 #461634 #5e1e44');
const TEEN = [   // vier Jugendliche: Jacken der 80er (Collegejacke, Daunenweste, Jeansjacke, Windjacke), Frisuren
  { top: '#5a1418 #7e2028 #a8323a #c8505a', top2: '#e8e0d0 #fff6e8', bot: '#1c2a44 #2a3c5e #3e527a', hs: 'kurz', hair: '#2a1a10 #4a2e1a #6a4426', h: 40 },
  { top: '#1e4a5a #2a6a7e #3c8aa0 #5aaac0', bot: '#22222a #32323e #46465a', hs: 'zopf', hair: '#8a5a20 #b07a30 #d0a050', h: 37 },
  { top: '#2a3c5e #3e5682 #5a76a8 #7a98c8', bot: '#1a1a22 #2a2a36 #3a3a4a', hs: 'kappe', hutF: '#6a1a1a #a82828 #d84040', hair: '#1a1210 #2a1a14', h: 39 },
  { top: '#6a4a10 #9a7018 #c89a2a #e8c050', bot: '#2a2a3a #3a3a50 #50506a', hs: 'kurz', hair: '#c8a070 #e0c090 #f0dcb0', h: 33 },
];
const NACHT = { skin: '#2a2c48 #3e4266 #586088 #7480a8' };   // Gesichter im Blau der Nacht
function teen(i, o) { const t = TEEN[i]; return figur(Object.assign({ h: t.h, top: t.top, top2: t.top2, bot: t.bot, hs: t.hs, hair: t.hair, hutF: t.hutF, backe: false }, o || {})); }
// Hester Magby (Film-Fassung, von vorn): klein, riesige Stiefel, langer Mantel mit Flicken, Schal, Zopf, Brille, Schlapphut mit geknickter Spitze und Vogelbeeren
// pose: stehen | loeffel (Kochlöffel hoch) | huefte (Faust in der Hüfte, Löffel hoch) | lampe (Taschenlampe in der Hand) | ruehren | kosten | nicken
function hester(o) { o = o || {}; const h = o.h || 34, w = 44, B = new Buf(w, h + 20), cx = 20, yb = h + 18, pose = o.pose || 'stehen';
  const coat = P('#1e2a14 #2c3c1c #3e5228 #526a34 #6a8444'), scarf = P('#6a4a10 #a07420 #d0a038 #ecc860'), boot = P('#1a0e08 #2e1a0e #4a2e18 #6a4428 #8a5e3a');
  const sk = P('#8a5a44 #c88a68 #e8b090 #f6d0b0'), hair = P('#8a867c #b4b0a6 #dcd8ce #f2efe8'), hat = P('#1e140c #33220f #4a321c #64462a #7e5c38');
  const yHem = yb - 5, ySh = yb - h * 0.62, yHead = ySh - 4;
  // Stiefel (viel zu groß, verschiedene Schnürsenkel)
  for (const s of [-1, 1]) { const bx = cx + s * 5 - 4; for (let j = 0; j < 7; j++) for (let i = -1; i < 10; i++) { if (j < 3 && (i < 1 || i > 7)) continue; B.set(bx + i, yb - 6 + j, pick(boot, 0.5 - j * 0.04 + (i === 0 || j === 6 ? -0.25 : 0) + (j === 1 && i > 1 && i < 6 ? 0.25 : 0), bx + i, j)); }
    B.set(bx + 3, yb - 5, hex(s < 0 ? '#c8302a' : '#d0bc8a')); B.set(bx + 5, yb - 4, hex(s < 0 ? '#c8302a' : '#d0bc8a')); B.rect(bx - 1, yb + 1, 11, 1, hex('#0c0604')); }
  // Mantel (lang, nach unten weiter), Flicken senf, rost, kariert
  for (let y = ySh; y <= yHem; y++) { const k = (y - ySh) / (yHem - ySh), ww = 6 + k * 4.5 + (y === yHem && ((y * 7) & 1) ? 1 : 0); for (let i = -ww; i <= ww; i++) { let v = 0.62 - i / (ww * 2.4) - k * 0.12; if (Math.abs(i) < 0.6) v -= 0.15; B.set(cx + i, y, pick(coat, v, cx + i, y)); } }
  const patch = (x, y, c1, c2) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) B.set(cx + x + i, y + j, hex(c2 && ((i + j) & 1) ? c2 : c1)); B.set(cx + x - 1, y + 1, hex('#1a1410')); B.set(cx + x + 4, y + 2, hex('#1a1410')); };
  patch(-6, ySh + 8, '#c9a23a'); patch(2, ySh + 4, '#a8502c'); patch(-1, yHem - 5, '#c9a23a', '#5a3a22');
  // Arme (zu lange Ärmel)
  const sleeve = (s, pts) => { for (let q = 0; q < pts.length - 1; q++) { const [x0, y0] = pts[q], [x1, y1] = pts[q + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1; for (let k = 0; k <= n; k++) { const x = lerp(x0, x1, k / n), y = lerp(y0, y1, k / n); for (let i = -1; i <= 1; i++) B.set(x + i, y, pick(coat, 0.45 + (s < 0 ? 0.12 : -0.08) + (i === -1 ? 0.1 : 0), x, y)); } } return pts[pts.length - 1]; };
  let hL, hR;
  if (pose === 'huefte' || pose === 'loeffel') { hL = sleeve(-1, [[cx - 6, ySh + 1], [cx - 11, ySh + 6], [cx - 7, ySh + 10]]); hR = sleeve(1, [[cx + 6, ySh + 1], [cx + 10, ySh - 3], [cx + 11, ySh - 9]]); }
  else if (pose === 'lampe') { hL = sleeve(-1, [[cx - 6, ySh + 1], [cx - 8, ySh + 8], [cx - 8, ySh + 13]]); hR = sleeve(1, [[cx + 6, ySh + 1], [cx + 9, ySh + 6], [cx + 13, ySh + 7]]); }
  else if (pose === 'ruehren' || pose === 'kosten') { hL = sleeve(-1, [[cx - 6, ySh + 1], [cx - 8, ySh + 8], [cx - 8, ySh + 13]]); hR = sleeve(1, pose === 'kosten' ? [[cx + 6, ySh + 1], [cx + 6, ySh + 5], [cx + 2, ySh - 1]] : [[cx + 6, ySh + 1], [cx + 10, ySh + 6], [cx + 14, ySh + 9]]); }
  else { hL = sleeve(-1, [[cx - 6, ySh + 1], [cx - 8, ySh + 8], [cx - 8, ySh + 13]]); hR = sleeve(1, [[cx + 6, ySh + 1], [cx + 8, ySh + 8], [cx + 8, ySh + 13]]); }
  for (const [x, y] of [hL, hR]) { B.rect(x - 1, y, 3, 2, sk[1]); B.set(x, y, sk[2]); }
  o.hand = [hL, hR];
  // Kochlöffel (langer Holzlöffel – als Schatten eine Kralle)
  if (pose === 'huefte' || pose === 'loeffel' || pose === 'ruehren' || pose === 'kosten') { const [x, y] = hR, up = pose === 'ruehren' ? 1 : -1, wd = P('#4a2a14 #7a4a24 #a87038 #c8945a'); for (let k = 0; k < 16; k++) B.set(x + (pose === 'ruehren' ? k * 0.4 : k * 0.12), y + up * k, pick(wd, 0.6 - k * 0.01, x, k)); const ex = x + (pose === 'ruehren' ? 6.4 : 1.9), ey = y + up * 16; for (let j = -2; j <= 2; j++) for (let i = -1; i <= 1; i++) if (i * i + j * j * 0.5 <= 2.2) B.set(ex + i, ey + j, pick(wd, 0.7 - j * 0.08 - i * 0.1, i, j)); }
  if (pose === 'lampe') { const [x, y] = hR; B.rect(x, y - 1, 6, 3, hex('#3a3a44')); B.rect(x + 5, y - 2, 2, 5, hex('#c8c8d0')); }
  // Schal + Zopf über der Schulter
  for (let i = -6; i <= 6; i++) for (let j = 0; j < 3; j++) B.set(cx + i, ySh - 1 + j, pick(scarf, 0.6 - j * 0.1 - i / 20, i, j)); for (let j = 0; j < 6; j++) B.set(cx - 4, ySh + 2 + j, pick(scarf, 0.5 - j * 0.04, 0, j)), B.set(cx - 3, ySh + 2 + j, pick(scarf, 0.4, 1, j));
  for (let j = 0; j < 10; j++) { B.set(cx + 5, ySh - 2 + j, pick(hair, 0.65 - (j % 3 === 0 ? 0.2 : 0), 0, j)); B.set(cx + 6, ySh - 2 + j, pick(hair, 0.45, 1, j)); } B.set(cx + 5, ySh + 8, hex('#a8502c'));
  // Kopf (klein), runde Brille, Nase
  const hr = 4.2; for (let y = -hr; y <= hr; y++) for (let x = -hr; x <= hr; x++) { if ((x / hr) ** 2 + (y / (hr * 1.1)) ** 2 > 1) continue; B.set(cx + x, yHead + y, pick(sk, 0.62 - x / 14 - y / 20, cx + x, yHead + y)); }
  for (const s of [-1, 1]) { const gx = cx + s * 2 + 1; for (const [i, j] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) B.set(gx + i, yHead + j, hex('#2a2018')); B.set(gx, yHead, hex(o.blitz ? '#d8ffe0' : '#3a3028')); }
  B.set(cx + 1, yHead + 2, sk[1]); B.set(cx + 2, yHead + 2, sk[1]); B.set(cx + 1, yHead + 3, hex('#8a4a3a')); if (o.mund) B.rect(cx, yHead + 3, 3, 1, hex('#6a2a20'));
  for (let x = -hr - 1; x <= hr + 1; x++) for (let y = -2; y <= 1; y++) if (Math.abs(x) > hr - 1.5) B.set(cx + x, yHead + y, pick(hair, 0.6 - y * 0.08, x, y));   // Haar an den Seiten
  // Hut: breite Krempe, weiche Krone, Spitze nach oben geknickt, Vogelbeeren
  const yb2 = yHead - 3; for (let i = -10; i <= 10; i++) { B.set(cx + i, yb2, pick(hat, 0.5 - i / 40 + (Math.abs(i) > 8 ? -0.15 : 0), i, 0)); if (Math.abs(i) < 9) B.set(cx + i, yb2 + 1, hat[0]); }
  for (let j = 1; j <= 6; j++) { const ww = 5.5 - j * 0.55; for (let i = -ww; i <= ww; i++) B.set(cx + i - j * 0.3, yb2 - j, pick(hat, 0.6 - i / 16 - j * 0.03, i, j)); }
  for (let k = 0; k < 5; k++) B.set(cx - 2 + k, yb2 - 7 - Math.min(k, 2) + (k > 2 ? k - 2 : 0) * 0, pick(hat, 0.55, k, 0)); B.set(cx + 3, yb2 - 8, hat[3]); B.set(cx + 4, yb2 - 9, hat[3]); B.set(cx + 4, yb2 - 10, hat[2]);   // geknickte Spitze
  B.set(cx - 4, yb2 - 2, hex('#d63a2a')); B.set(cx - 3, yb2 - 3, hex('#e85040')); B.set(cx - 5, yb2 - 3, hex('#d63a2a')); B.set(cx - 2, yb2 - 2, hex('#4f7a2a')); B.set(cx - 2, yb2 - 1, hex('#3a2010'));
  return B.canvas(); }
// Schatten an der Wand: spitzer Hut, lange Nase (Profil), erhobene Kralle – nur eine Fläche
function schatten5(B, x0, yb, k, col) { const c = hex(col || '#0a0604');
  const seg = (px, py, ax, ay, bx, by, r) => { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)); return Math.hypot(px - ax - dx * t, py - ay - dy * t) <= r; };
  const inS = (x, y) => { const X = -(x - x0) / k, Y = (yb - y) / k;   // X > 0 = nach links (zu den Kindern), Y nach oben
    if (Y < 0) return false;
    if (Y < 27 && Math.abs(X + 0.5) < 6.5 + (27 - Y) * 0.16) return true;   // Mantel, unten weiter
    if (Y >= 25 && Y < 29 && Math.abs(X) < 6) return true;   // Schultern
    if (((X - 0.5) / 4.6) ** 2 + ((Y - 32.5) / 5) ** 2 <= 1) return true;   // Kopf
    if (seg(X, Y, 3.5, 33, 11, 31.2, 1.1) || seg(X, Y, 11, 31.2, 11.6, 30.2, 0.7)) return true;   // lange Hakennase
    if (seg(X, Y, 3, 29.6, 5, 29.2, 0.9)) return true;   // Kinn
    if (Y >= 36.2 && Y < 38.2 && X > -11 && X < 12) return true;   // Krempe
    const hy = Y - 38.2; if (hy >= 0 && hy < 17) { const cx = -hy * 0.22, hw = 5.6 * (1 - hy / 18); if (Math.abs(X - cx) < hw) return true; }   // spitzer Hut
    if (seg(X, Y, -3.4, 54.5, -8.5, 51.5, 1.0) || seg(X, Y, -8.5, 51.5, -9.6, 49.5, 0.7)) return true;   // geknickte Spitze
    if (seg(X, Y, 4, 25.5, 9.5, 35, 1.7) || seg(X, Y, 9.5, 35, 12.5, 43, 1.5)) return true;   // erhobener Arm
    for (const [ex, ey, bx2, by2] of [[11, 47, 9.5, 51], [13, 48, 13, 52.5], [15, 47.2, 16.5, 51], [16.5, 45, 19, 47]]) if (seg(X, Y, 12.6, 43.5, ex, ey, 0.75) || seg(X, Y, ex, ey, bx2, by2, 0.55)) return true;   // Krallen (der Löffel)
    return false; };
  for (let y = 0; y < B.h; y++) for (let x = 0; x < B.w; x++) if (inS(x, y)) B.set(x, y, c, 0.9); }
// Stämme (nächtlicher Wald), Farn, Fliegenpilz
function staemme(B, seed, n, pal, y0, y1, wmin, wmax, o) { o = o || {}; const R = rng(seed);
  for (let k = 0; k < n; k++) { const x = R() * (B.w + 20) - 10, w = wmin + R() * (wmax - wmin), lean = (R() - 0.5) * 0.08; for (let y = y0; y < y1; y++) { const xx = x + (y - y1) * lean, ww = w * (1 + (y1 - y) / (y1 - y0) * -0.15); for (let i = 0; i < ww; i++) { const u = i / ww; let v = 0.25 + (1 - Math.abs(u - 0.32) * 2) * 0.3 + (N2((xx + i) * 0.4, y * 0.08) - 0.5) * 0.25; if (((y + (i * 3 | 0)) % 9) === 0 && R() > 0.4) v -= 0.12; B.set(xx + i, y, pick(pal, v * (o.dim || 1), xx + i, y)); } }
    if (o.ast) for (let a = 0; a < 3; a++) { const ay = y0 + 10 + R() * (y1 - y0 - 30), dir = R() > 0.5 ? 1 : -1, L = 6 + R() * 14; for (let t = 0; t < L; t++) B.set(x + w / 2 + dir * (w / 2 + t), ay - t * 0.4, pal[1]); } } }
function farn(B, seed, n, y0, y1, pal) { const R = rng(seed); for (let k = 0; k < n; k++) { const x = R() * B.w, y = y0 + R() * (y1 - y0), L = 6 + R() * 10; for (let s = -1; s <= 1; s += 2) for (let t = 0; t < L; t++) { const px = x + s * t, py = y - Math.sin(t / L * Math.PI) * L * 0.45; B.set(px, py, pick(pal || FARN, 0.5 - t / L * 0.3, px | 0, py | 0)); if (t % 2 === 0) B.set(px, py + 1, pick(pal || FARN, 0.25, px | 0, py | 0)); } } }
function pilz(B, x, y, k) { k = k || 1; for (let j = 0; j < 4 * k; j++) B.rect(x - k, y - j, 2 * k, 1, hex('#e8dcc0')); for (let j = 0; j < 3 * k; j++) { const ww = (4 - j / k) * k; for (let i = -ww; i <= ww; i++) B.set(x + i, y - 4 * k - j, hex(j === 0 ? '#8a1a14' : '#c8281e')); } B.set(x - k, y - 5 * k - 1, hex('#f4eee0')); B.set(x + 2 * k, y - 5 * k, hex('#f4eee0')); }
// Hütte (Außen, Lichtung): schief, dunkles Holz, Moosdach, krummer Schornstein, Butzenfenster, Kräuter, Windspiel, Regentonne, Holzstoß
function huette(J, B, ox, yb, A) {
  J.push(() => { const x0 = ox + 70, x1 = ox + 190, top = yb - 62, sk = 0.06;   // Wand schief (nach rechts geneigt)
    for (let y = top; y < yb; y++) { const off = (yb - y) * sk; for (let x = x0 + off; x < x1 + off; x++) { const plank = ((x - off - x0) | 0) % 9 === 0, v = 0.36 + (N2(x * 0.15, y * 0.4) - 0.5) * 0.25 + (plank ? -0.18 : 0) - (y - top) * 0.0015; B.set(x, y, pick(BALK, v, x | 0, y)); } }
    // Moos unten an der Wand
    for (let x = x0; x < x1; x++) for (let y = yb - 8; y < yb; y++) if (N1(x * 0.2, y * 0.3) > 0.5) B.set(x, y, pick(MOOS, 0.3 + (N2(x, y) - 0.5) * 0.4, x, y));
    A.hTop = top; A.hx0 = x0; A.hx1 = x1; });
  J.push(() => { const x0 = ox + 70, x1 = ox + 190, top = yb - 62, rL = x0 - 16, rR = x1 + 18, ry = top - 34;   // Dach: dick, Moos, Pilze, hängt tief
    for (let y = ry; y < top + 8; y++) { const k = (y - ry) / (top + 8 - ry), l = lerp((rL + rR) / 2 - 10, rL, k) + Math.sin(y * 0.3) * 1.5, r = lerp((rL + rR) / 2 + 6, rR, k) + (N1(y * 0.2, 3) - 0.5) * 4; for (let x = l; x < r; x++) { const n = N1(x * 0.12, y * 0.18), v = 0.25 + n * 0.45 + (y > top + 4 ? -0.2 : 0) - (x - l) / (r - l) * 0.1; B.set(x, y, pick(MOOS, v, x | 0, y)); if (N3(x * 0.4, y * 0.4) > 0.82) B.set(x, y, pick(P('#2a2a18 #3a3a20 #4a4a2a'), 0.5, x | 0, y)); } }
    for (const [px, py] of [[rL + 30, top - 2], [rL + 38, top], [rR - 40, top - 6]]) pilz(B, px, py, 1);
    // krummer Schornstein
    const cx = ox + 160; for (let y = ry - 18; y < ry + 14; y++) { const xx = cx + Math.sin((y - ry) * 0.12) * 3; for (let i = 0; i < 9; i++) B.set(xx + i, y, pick(STONE, 0.3 + (i < 2 ? 0.15 : 0) + ((y % 4 === 0) ? -0.15 : 0) + (N2(i, y * 0.5) - 0.5) * 0.2, (xx + i) | 0, y)); } A.schlot = [cx + 4 + Math.sin(-18 * 0.12) * 3, ry - 18];
    // Tür (dunkel, einen Spalt offen) und Fenster (Butzen)
    const dx = ox + 92, dy = yb - 44; B.rect(dx, dy, 22, 44, hex('#120a06')); for (let y = dy; y < yb; y++) for (let x = dx + 14; x < dx + 22; x++) B.set(x, y, pick(BALK, 0.42 + ((x - dx) % 4 === 0 ? -0.2 : 0), x, y)); A.tuer = [dx, dy, 22, 44];
    const wx = ox + 132, wy = yb - 42; B.rect(wx - 2, wy - 2, 30, 24, hex('#1a0e08')); A.fen = [wx, wy, 26, 20];
    // Kräuterbündel unterm Vordach, Windspiel, Regentonne, Holzstoß, Besen
    for (let k = 0; k < 5; k++) { const hx = ox + 120 + k * 6, hy = top + 2; for (let j = 0; j < 8; j++) B.set(hx, hy + j, hex('#3a2a14')); for (let j = 0; j < 6; j++) for (let i = -2; i <= 2; i++) if (Math.abs(i) <= j / 2 + 0.5) B.set(hx + i, hy + 6 + j, pick(P('#2a3a14 #3e5220 #56702c #7a9040'), 0.4 + (k % 2) * 0.2 - j * 0.03, hx + i, j)); }
    A.wind = [ox + 192, top + 4];
    for (let y = yb - 18; y < yb; y++) for (let x = ox + 196; x < ox + 212; x++) B.set(x, y, pick(BALK, 0.3 + ((y - yb) % 6 === 0 ? 0.2 : 0) + (x - ox - 196) / 60, x, y));
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6 - r; k++) { const lx = ox + 30 + k * 7 + r * 3.5, ly = yb - 6 - r * 6; for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const d = Math.hypot(i - 2.5, j - 2.5); if (d > 3) continue; B.set(lx + i, ly + j, d < 1.2 ? hex('#8a6a3a') : pick(BALK, 0.5 - d / 8, i, j)); } }
    for (let j = 0; j < 30; j++) B.set(ox + 80 - j * 0.15, yb - 2 - j, hex('#3a2a14')); for (let j = 0; j < 9; j++) for (let i = -3; i <= 3; i++) if (Math.abs(i) < 1 + j * 0.3) B.set(ox + 76 + i, yb - 2 - 30 - j * -1 + 9, hex('#a88a3a'));
    // Eule auf dem First
    A.eule = [ox + 128, ry - 6]; });
}
function eule(x, y, t, kopf, k) { k = k || 1; const q = (i, j, c, a) => dr(x + i * k, y + j * k, k, k, c, a), e = '#3a3026', e2 = '#5a4a38', e3 = '#7a6650';
  for (let j = 0; j < 9; j++) for (let i = -3; i <= 3; i++) if ((i / 3.4) ** 2 + ((j - 4.5) / 4.8) ** 2 <= 1) q(i, j, j > 5 && Math.abs(i) < 2 ? e2 : (j > 3 && Math.abs(i) < 2 && ((i + j) & 1)) ? e3 : e); q(-2, -1, e); q(2, -1, e); q(-3, 0, e); q(3, 0, e);   // Körper, Ohrbüschel
  q(-1, 9, '#c8a040'); q(1, 9, '#c8a040');   // Krallen
  if (kopf > 0.5) { q(-2, 2, '#ffd23a'); q(-1, 2, '#ffd23a'); q(1, 2, '#ffd23a'); q(2, 2, '#ffd23a'); q(-1, 2, '#101010'); q(1, 2, '#101010'); q(0, 3, '#c8a040'); }   // Augen zur Kamera
  else { q(kopf > 0.2 ? -1 : -3, 2, e3, 0.7); q(kopf > 0.2 ? 0 : -2, 3, '#a08a60', 0.6); } }
function hexeFilm() { const J = [], A = {}; common(J);
  // ===== 1 Waldrand: großer Stiefel-Abdruck, ein Turnschuh tritt daneben, Kamera hebt sich: vier Jugendliche, abgeschirmte Lampe, fern das Fest =====
  { const B = new Buf(W + 20, H + 140); skyFill(J, B, SKY, 140, 150); J.push(() => { starsInto(B, 71, 50, 80); farHills(B, 108, 4, HILL, 21, 0); staemme(B, 61, 26, STAMM, 70, 132, 3, 6, { dim: 0.7 });
      for (let x = 0; x < B.w; x++) for (let y = 128; y < B.h; y++) { const tief = (y - 128) / 190; B.set(x, y, pick(LEHM, 0.22 + tief * 0.55 + (N1(x * 0.09 / (0.4 + tief), y * 0.16) - 0.5) * 0.32, x, y)); if (N3(x * 0.05, y * 0.11) > 0.8 && y > 190 && N2(x * 0.6, y * 0.6) > 0.55) B.set(x, y, pick(P('#1e2638 #2a3448 #3e4a64'), 0.45, x, y)); }   // Schlamm, Pfützen-Glanz
      farn(B, 5, 34, 132, 168, FARN); for (let k = 0; k < 40; k++) { const R = rng(500 + k), x = R() * B.w, y = 175 + R() * 130; B.set(x, y, hex(R() > 0.5 ? '#6a3a1a' : '#8a5a20')); B.set(x + 1, y, hex('#4a2a14')); } });   // Laub
    J.push(() => { // Stiefel-Abdruck in Schräg-Ansicht: Sohle mit grobem Profil, Absatz, nasser Rand
      const bx = 150, by = 262, inB = (i, j) => { const u = i / 26, v = j / 9; if (u < -1 || u > 1) return 0; const w = u < 0.25 ? 1 - Math.pow(Math.abs(u + 0.1) / 1.1, 2.2) : u > 0.45 ? 1 - Math.pow((u - 0.45) / 0.55, 2) : 0.72; return Math.abs(v) <= Math.max(0, w) ? 1 : 0; };
      for (let j = -12; j <= 12; j++) for (let i = -28; i <= 28; i++) { if (!inB(i, j)) { if (inB(i, j - 1) || inB(i - 1, j) || inB(i + 1, j)) B.set(bx + i, by + j, pick(LEHM, 0.62, i, j)); continue; } const rillen = ((i + 40) % 5) < 2 && Math.abs(i - 4) > 3; let v = 0.1 + (j < 0 ? 0.05 : 0) + (rillen ? 0.1 : 0); if (j === -Math.floor(9 * 0.7) ) v += 0.1; B.set(bx + i, by + j, pick(LEHM, v, bx + i, by + j)); if (rillen && N2(i, j) > 0.8) B.set(bx + i, by + j, pick(P('#2a3448 #3e4a64'), 0.6, i, j)); }
      A.st = [bx, by]; });
    J.push(() => { A.t1 = [0, 1, 2, 3].map(i => teen(i, { skin: NACHT.skin, step: i % 2, dir: 1 })); A.sneak = [0, 1, 2, 3].map(i => teen(i, { skin: NACHT.skin, step: (i + 1) % 2, dir: 1 }));
      const sb = new Buf(30, 60); for (let y = 0; y < 46; y++) for (let x = 8; x < 20; x++) sb.set(x, y, pick(P('#16203a #22305a #34477a #4a5e94'), 0.5 - (x - 8) / 30 + ((y % 9) === 0 ? -0.1 : 0), x, y));   // Jeansbein
      for (let y = 44; y < 56; y++) for (let x = 2; x < 26; x++) { const ins = y < 50 ? x > 6 && x < 22 : true; if (!ins) continue; sb.set(x, y, y >= 54 ? hex('#8a8a90') : (y === 49 && x > 8 ? hex('#c03030') : pick(P('#a8a8b4 #d0d0d8 #f0f0f6'), 0.7 - (y - 44) / 30, x, y))); } A.schuh = sb.canvas(); A.b1 = B.canvas(); }); }
  const s1 = { d: 4, draw(t) { const up = ss(1.7, 3.9, t), oy = -lerp(140, 0, up); blit(A.b1, -10, oy); dynStart();
    dglow(26, 112 + oy, 30, '#ff9040', 0.55 * flick(t, 1), 1.3);   // fernes Fest
    const k = ss(0.3, 1.3, t); dimg(A.schuh, 196, 262 + oy - 54 - (1 - k) * 70, 1);   // ein Turnschuh tritt neben den Stiefel – halb so groß
    A.t1.forEach((f, i) => dimg(f, 186 + i * 22 + Math.sin(t * 3 + i) * 0.5, 134 + oy - f.height));
    const lx = 190, ly = 112 + oy; for (let r = 0; r < 60; r++) dr(lx - r * 1.4, ly + r * 0.25 - 1, Math.max(1, r * 0.06), 2, '#fff0b0', 0.18 * (1 - r / 60));   // abgeschirmter Lichtschlitz
    dynEnd(-10, 0); fogBand(FOG1, 122 + oy, 5, t, 0.4, -10); vignette(0.7); } };
  // ===== 2 Im Wald: geduckt hintereinander, Lichtkegel streift Stämme, Farn, Fliegenpilz =====
  { const B0 = new Buf(W + 40, H), B1 = new Buf(W + 80, H), B2 = new Buf(W + 160, H);
    J.push(() => { for (let y = 0; y < H; y++) for (let x = 0; x < B0.w; x++) B0.set(x, y, pick(NBLAU, 0.1 + y / 500 + (N1(x * 0.02, y * 0.03) - 0.5) * 0.08, x, y)); staemme(B0, 11, 22, STAMM, 0, 150, 4, 8, { dim: 0.6 }); A.w0 = B0.canvas(); });
    J.push(() => { staemme(B1, 12, 10, STAMM, 0, 160, 8, 14, { ast: 1 }); for (let x = 0; x < B1.w; x++) for (let y = 150; y < H; y++) B1.set(x, y, pick(FARN, 0.15 + (y - 150) / 100, x, y)); farn(B1, 8, 26, 150, 176); A.w1 = B1.canvas(); });
    J.push(() => { staemme(B2, 13, 6, STAMM, 0, H, 16, 26, { ast: 1, dim: 0.7 }); farn(B2, 9, 18, 166, 182); pilz(B2, 214, 176, 2); A.w2 = B2.canvas(); A.pilz = [214, 160]; }); }
  const s2 = { d: 4, draw(t) { const p0 = -t * 4, p1 = -t * 9, p2 = -20 - t * 20; blit(A.w0, p0, 0); fogBand(FOG1, 96, 7, t, 0.3); blit(A.w1, p1, 0); dynStart();
    A.sneak.forEach((f, i) => { const st = Math.floor(t * 3 + i) % 2, g = (st ? A.t1 : A.sneak)[i]; dimg(g, 70 + i * 30 + t * 6, 176 - g.height * 0.9 + 4 + (st ? 1 : 0), 1, 0, 0, g.width, Math.round(g.height * 0.9)); });   // geduckt: Beine halb im Farn
    dynEnd(0, 0); blit(A.w2, p2, 0); dynStart(); const lx = 70 + 3 * 30 + t * 6 + 14, ly = 132, an = -0.25 + Math.sin(t * 0.9) * 0.45; for (let r = 6; r < 170; r += 2) { const w2 = r * 0.22; dr(lx + Math.cos(an) * r - w2 / 2, ly + Math.sin(an) * r - w2 / 2, w2, w2, '#ffe8a8', 0.05 * (1 - r / 170)); } dglow(lx + Math.cos(an) * 110, ly + Math.sin(an) * 110, 26, '#ffe8b0', 0.22, 1.4); dynEnd(0, 0, 'screen');
    fogBand(FOG2, 150, -10, t, 0.35); vignette(0.75); } };
  // ===== 3 Von oben durch kahle Äste: unten der Lichtpunkt, vorn dreht die Eule den Kopf =====
  { const B = new Buf(W + 20, H); J.push(() => { for (let y = 0; y < H; y++) for (let x = 0; x < B.w; x++) B.set(x, y, pick(FARN, 0.08 + (N1(x * 0.05, y * 0.05) - 0.5) * 0.3 + (N2(x * 0.2, y * 0.2) > 0.7 ? 0.15 : 0), x, y)); A.o0 = B.canvas(); });
    const C = new Buf(W + 40, H + 20); J.push(() => { const R = rng(31); for (let k = 0; k < 9; k++) { let x = R() * C.w, y = R() * C.h, a = R() * 6.28; for (let s = 0; s < 120; s++) { a += (R() - 0.5) * 0.5; x += Math.cos(a) * 1.2; y += Math.sin(a) * 1.2; const th = Math.max(1, 4 - s / 30); for (let i = 0; i < th; i++) C.set(x + i, y, hex('#06070c')); if (R() < 0.05) { let x2 = x, y2 = y, a2 = a + (R() - 0.5) * 2; for (let q = 0; q < 30; q++) { x2 += Math.cos(a2); y2 += Math.sin(a2); C.set(x2, y2, hex('#06070c')); } } } }
      for (let i = 0; i < 160; i++) for (let j = 0; j < 5; j++) C.set(80 + i, 120 + j + Math.sin(i * 0.05) * 3, hex('#08090f')); A.o1 = C.canvas(); }); }
  const s3 = { d: 3, draw(t) { blit(A.o0, -10, 0); dynStart(); const px = 120 + t * 14, py = 80 + Math.sin(t * 2) * 4; dglow(px, py, 12, '#fff0b0', 0.8, 1.2); dp(px, py, '#ffffff'); dglow(300, 6, 50, '#c8d0f0', 0.25, 1.4); dynEnd(-10, 0, 'screen'); fogBand(FOG2, 60, 4, t, 0.25);
    const sw = Math.sin(t * 1.4) * 2; blit(A.o1, -20 + sw, -10); dynStart(); eule(206 + sw, 92, t, ss(1.2, 1.6, t), 2); dynEnd(-20, -10); vignette(0.75); } };
  // ===== 4 Die Lichtung: die Hütte, Rauch, flackerndes Fenster (orange, grüner Rand), Windspiel dreht sich, Kräuter hängen still =====
  { const B = new Buf(W + 40, H); skyFill(J, B, SKY, 120, 110); J.push(() => { starsInto(B, 72, 40, 60); staemme(B, 14, 14, STAMM, 20, 140, 6, 12, { dim: 0.8 }); for (let x = 0; x < B.w; x++) for (let y = 132; y < H; y++) B.set(x, y, pick(MOOS, 0.1 + (y - 132) / 220 + (N1(x * 0.1, y * 0.2) - 0.5) * 0.3, x, y)); farn(B, 15, 16, 150, 178); });
    huette(J, B, 40, 148, A); J.push(() => { A.l0 = B.canvas(); }); }
  const s4 = { d: 4, draw(t) { const z = 1 + ss(0, 4, t) * 0.06, ox = -20 - (z - 1) * 150, oy = -(z - 1) * 110; blitZ(A.l0, ox, oy, z);
    dynStart(); const [wx, wy, ww, wh] = A.fen, fl = flick(t, 3); for (let j = 0; j < wh; j++) for (let i = 0; i < ww; i++) { const e = i < 2 || j < 2 || i > ww - 3 || j > wh - 3, cr = (i % 7 < 1) || (j % 7 < 1); dp(wx + i, wy + j, e ? '#4ae070' : cr ? '#3a1a08' : (j < wh / 2 ? '#ffb040' : '#e87a20'), e ? 0.7 * fl : fl); }
    const [sx, sy] = A.schlot; for (let i = 0; i < 6; i++) { const q = ((t * 0.25 + i / 6) % 1); dglow(sx + q * 26 + Math.sin(q * 6 + i) * 3, sy - q * 50, Math.round(3 + q * 7), '#8a8aa0', 0.45 * (1 - q), 1.1); }
    const [cx, cy] = A.wind; for (let k = 0; k < 5; k++) { const a = Math.sin(t * 2.2 + k * 1.3) * 0.6, L = 8 + k; dp(cx - 6 + k * 3, cy, '#5a4a38'); for (let j = 0; j < L; j++) dp(cx - 6 + k * 3 + Math.sin(a) * j * 0.4, cy + j, j > L - 3 ? '#d8d8e0' : '#8a8a96'); if (Math.sin(t * 5 + k) > 0.8) dp(cx - 6 + k * 3 + Math.sin(a) * L * 0.4, cy + L, '#ffffff'); }
    const [ex, ey] = A.eule; eule(ex, ey, t, 0); dynEndZ(ox, oy, z);
    dynStart(); dglow(A.fen[0] + 13, A.fen[1] + 10, 46, '#ff9a40', 0.4 * fl, 1.3); dglow(A.fen[0] + 13, A.fen[1] + 10, 30, '#50ff80', 0.12, 1.4); dynEndZ(ox, oy, z, 'screen');
    fogBand(FOG1, 140, 4, t, 0.45); vignette(0.65); } };
  // ===== 5 Die Tür steht einen Spalt offen: vier Gesichter übereinander, ein Lichtstreifen quer =====
  { const B = new Buf(W + 10, H); J.push(() => { for (let y = 0; y < H; y++) for (let x = 0; x < B.w; x++) { const v = 0.25 + (N2(x * 0.12, y * 0.5) - 0.5) * 0.25 + ((x % 22) < 2 ? -0.2 : 0); B.set(x, y, pick(BALK, v, x, y)); } for (let y = 0; y < H; y++) for (let x = 150; x < 176; x++) B.set(x, y, hex(x < 153 || x > 172 ? '#1a0e08' : '#0a0604')); A.d0 = B.canvas(); });
    J.push(() => { A.ges = [0, 1, 2, 3].map(i => { const t2 = TEEN[i], b = new Buf(24, 22), sk = P(NACHT.skin), hr = P(t2.hair); for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) { const d = ((x - 10) / 8) ** 2 + ((y - 10) / 9) ** 2; if (d > 1) continue; b.set(x, y, pick(sk, 0.6 - x / 40 - y / 60, x, y)); if (y < 6 - Math.abs(x - 10) * 0.1 || (t2.hs === 'zopf' && x > 15)) b.set(x, y, pick(hr, 0.5, x, y)); } if (t2.hs === 'kappe') for (let x = 1; x < 20; x++) for (let y = 0; y < 4; y++) b.set(x, y, pick(P(t2.hutF), 0.5, x, y)); for (const ex of [6, 13]) { b.rect(ex, 9, 3, 3, hex('#f0f0f8')); b.set(ex + 1, 10, hex('#101018')); } b.rect(8, 15, 4, 2, hex('#1a0a10')); return b.canvas(); }); }); }
  const s5 = { d: 3, draw(t) { blit(A.d0, -4, 0); dynStart(); A.ges.forEach((g, i) => { const y = 12 + i * 40 + Math.sin(t * 6 + i) * 0.6, x = 152 + (i % 2 ? 2 : -1); dimg(g, x, y); }); dynEnd(0, 0);
    dynStart(); for (let y = 0; y < H; y++) { const x = 140 + (y - 90) * 0.35; dr(x, y, 34, 1, '#ffb050', 0.22); } dynEnd(0, 0, 'screen'); vignette(0.7); } };
  // ===== 6 Innen: Balken, Kräuter, Regal mit Gläsern (Bleiches, Rundes), Kupferkessel, grüner Dampf; Diele knarrt – alle erstarren =====
  const innen = (J2, B, ox) => { J2.push(() => { for (let y = 0; y < B.h; y++) for (let x = 0; x < B.w; x++) { const v = 0.2 + (N2(x * 0.08, y * 0.3) - 0.5) * 0.18 + ((x + 7) % 26 < 2 ? -0.12 : 0) + (y > 146 ? 0.08 + (y - 146) / 260 : 0) + (y > 146 && (x % 30) < 1 ? -0.1 : 0); B.set(x, y, pick(BALK, v, x, y)); }
      for (const by of [8, 30]) for (let x = 0; x < B.w; x++) for (let j = 0; j < 9; j++) B.set(x, by + j, pick(BALK, 0.42 + (j < 2 ? 0.2 : 0) - j * 0.04 + (N2(x * 0.2, by) - 0.5) * 0.1, x, by + j));   // niedrige Balken
      const KR = [P('#2a2a12 #44441c #626028 #807a38'), P('#3a2a3a #5a3e5a #7a5878 #9a7898'), P('#4a3a14 #6e5a20 #927a30 #b49a48'), P('#1e2e16 #2e4420 #42602c #5a7a3a')];
      for (let k = 0; k < 14; k++) { const hx = ox + 16 + k * 37 + (k % 3) * 3, hy = 39, pal = KR[k % 4], L = 12 + (k % 3) * 3; for (let j = 0; j < 5; j++) B.set(hx, hy + j, hex('#6a5030'));   // Schnur
        for (let j = 0; j < 3; j++) for (let i = -1; i <= 1; i++) B.set(hx + i, hy + 5 + j, hex('#8a6a3a'));   // Bund
        for (let j = 0; j < L; j++) { const ww = 1.5 + j * 0.28 + Math.sin(j * 1.7 + k) * 0.6; for (let i = -ww; i <= ww; i++) { if (j > L - 3 && ((i * 7 + j * 3 + k) & 3) === 0) continue; B.set(hx + i, hy + 8 + j, pick(pal, 0.55 - Math.abs(i) / 8 - j * 0.015 + (N1(i * 2 + k, j) - 0.5) * 0.3, hx + i | 0, j)); } } } });   // getrocknete Kräuter, unten zerzaust
    J2.push(() => { const sx = ox + 30; for (const sy of [72, 104]) { for (let x = sx; x < sx + 122; x++) for (let j = 0; j < 4; j++) B.set(x, sy + j, pick(BALK, 0.6 - j * 0.12, x, j)); for (const kx of [sx + 4, sx + 116]) for (let j = 4; j < 8; j++) B.set(kx, sy + j, BALK[2]); }
      const R = rng(77); for (const sy of [72, 104]) for (let k = 0; k < 8; k++) { if (sy === 72 && k >= 7) continue; const jx = sx + 6 + k * 14, h = 13 + (R() * 6 | 0), w = 10, pale = R() > 0.35, inh = pale ? P('#6a6a52 #9a9a78 #c8c8a2') : P('#4a1a10 #7a3018 #a84e28');
        for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const rund = (y < 2 && (i < 1 || i > w - 2)); if (rund) continue; const rand = i === 0 || i === w - 1; B.set(jx + i, sy - y - 1, rand ? GLAS2[1] : pick(GLAS2, 0.2 + (i === 1 ? 0.35 : 0) + (y > h - 3 ? 0.1 : 0), jx + i, y)); }
        for (let q = 0; q < 3; q++) { const cx = jx + 3 + (q % 2) * 3, cy = sy - 4 - q * 4; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j <= 4) B.set(cx + i, cy + j, pick(inh, 0.55 - j * 0.12 - i * 0.06, i, j)); }   // Bleiches, Rundes (eingelegte Birnen)
        for (let i = -1; i <= w; i++) for (let j = 0; j < 3; j++) B.set(jx + i, sy - h - 1 - j, pick(P('#3a2a1a #5a4028 #7a5a3a'), 0.6 - j * 0.15, i, j)); B.set(jx + 2, sy - h + 2, hex('#e8eee0')); }   // Deckel, Glanzpunkt
      // zwei Tassen im Regal (Goldrand) – ein Samenkorn
      for (const cx of [sx + 102, sx + 112]) { for (let j = 0; j < 6; j++) for (let i = 0; i < 7; i++) B.set(cx + i, 66 + j, pick(P('#b0a890 #d8d0b8 #f0ead8'), 0.6 - i / 14, i, j)); B.rect(cx, 66, 7, 1, hex('#e0b040')); B.set(cx + 7, 68, hex('#d8d0b8')); B.set(cx + 8, 69, hex('#d8d0b8')); }
      // Kamin: Steinumrandung mit Sims, rußige Öffnung
      const kx = ox + 230; for (let y = 58; y < 152; y++) for (let x = kx - 46; x < kx + 46; x++) { const innenK = Math.abs(x - kx) < 32 && y > 74 && !(y < 88 && Math.hypot(x - kx, (y - 88) * 2.2) > 32); if (innenK) { B.set(x, y, pick(P('#030201 #080403 #120906 #1c0e08'), 0.15 + (y - 74) / 140 + (N1(x * 0.2, y * 0.1) - 0.5) * 0.15, x, y)); continue; }
        const st = ((((y - 58) / 7) | 0) % 2 ? 0 : 8), fuge = (y - 58) % 7 === 0 || (x - kx + 46 + st) % 16 === 0; B.set(x, y, pick(STONE, 0.42 + (N2(x * 0.3, y * 0.3) - 0.5) * 0.3 - (fuge ? 0.22 : 0) - Math.abs(x - kx) / 400, x, y)); }
      for (let x = kx - 52; x < kx + 52; x++) for (let j = 0; j < 5; j++) B.set(x, 54 + j, pick(BALK, 0.6 - j * 0.1, x, j));   // Sims
      for (const [lx, ly] of [[kx - 14, 146], [kx + 2, 148], [kx - 4, 144]]) for (let i = 0; i < 18; i++) for (let j = 0; j < 4; j++) B.set(lx + i, ly + j - i * 0.05, pick(BALK, 0.5 - j * 0.1 + (i > 15 ? 0.25 : 0), i, j));   // Scheite
      A.kessel = [kx, 116]; A.feuer = [kx, 146]; });
    J2.push(() => { const [kx, ky] = A.kessel; for (let j = 0; j < 28; j++) { const yy = ky - 8 + j, ww = 25 * Math.sqrt(Math.max(0, 1 - ((j - 6) / 22) ** 2)); for (let i = -ww; i <= ww; i++) { const glanz = Math.abs(i + ww * 0.45) < 2 ? 0.32 : 0; B.set(kx + i, yy, pick(KUPF, 0.46 - i / 70 - Math.max(0, j - 18) * 0.03 + glanz + (N2(i * 0.5, j) - 0.5) * 0.1, kx + i | 0, j)); } }   // bauchiger Kupferkessel
      for (let i = -27; i <= 27; i++) for (let j = -3; j <= 3; j++) { const e = (i / 27) ** 2 + (j / 3.6) ** 2; if (e > 1) continue; B.set(kx + i, ky - 9 + j, e > 0.62 ? pick(KUPF, 0.82 - i / 120, i, j) : pick(VIOL, 0.35 + (N1(i * 0.3, j) - 0.5) * 0.4, i, j)); }   // Rand + Inhalt
      for (const s2 of [-1, 1]) for (let j = 0; j < 6; j++) B.set(kx + s2 * (27 + (j < 3 ? j * 0.5 : (6 - j) * 0.5)), ky - 6 + j, KUPF[1]);   // Henkel
      for (let a = 0; a <= Math.PI; a += 0.03) B.set(kx + Math.cos(a) * 27, ky - 9 - Math.sin(a) * 22, hex('#2a2a30'));   // Bügel
      for (let j = 0; j < 34; j++) B.set(kx + ((j / 3) | 0) % 2, 58 + 16 - j + 0, hex('#3a3a40')); for (let j = 0; j < 22; j++) B.set(kx, ky - 31 - j + 22, hex('#3a3a40')); }); };
  { const B = new Buf(W + 140, H); innen(J, B, 0); J.push(() => { A.i0 = B.canvas(); A.ik = A.kessel.slice(); A.if0 = A.feuer.slice(); }); }
  const feuer = (fx, fy, t, k) => { for (let i = 0; i < 14; i++) { const ph = i * 1.7, q = ((t * 1.6 + i / 14) % 1), x = fx - 14 + (i * 13 % 28) + Math.sin(t * 7 + ph) * 2, y = fy - q * 18 * (k || 1); dr(x, y, 2, 2, q < 0.3 ? '#fff0a0' : q < 0.6 ? '#ffa030' : '#c83a10', 1 - q); } };
  const dampf = (x, y, t, col, n) => { for (let i = 0; i < (n || 6); i++) { const q = ((t * 0.35 + i / (n || 6)) % 1); dglow(x + Math.sin(q * 5 + i) * 8, y - q * 50, Math.round(4 + q * 9), col || '#60ff8a', 0.35 * (1 - q), 1.2); } };
  const s6 = { d: 4, draw(t) { const ox = -lerp(0, 110, ss(0, 4, t)); blit(A.i0, ox, 0); dynStart(); const [kx, ky] = A.ik; feuer(kx, A.if0[1], t); const frz = t > 2 && t < 2.6, wt = frz ? 2 : t > 2.6 ? t - 0.6 : t;
    A.t1.forEach((f, i) => { const st = frz ? 0 : Math.floor(t * 4 + i) % 2, g = st ? A.t1[i] : A.sneak[i]; dimg(g, 20 + i * 26 + wt * 22, 172 - g.height - (st ? 1 : 0)); }); if (frz) for (let i = 0; i < 4; i++) dr(33 + i * 26 + 2 * 22, 120 - A.t1[i].height + 30, 2, 2, '#ffffff', 0.7);
    dynEnd(ox, 0); dynStart(); dampf(kx, ky - 16, t); dglow(kx, A.if0[1] - 10, 70, '#ff8030', 0.45 * flick(t, 2), 1.3); dglow(kx - 40, 80, 90, '#40ff70', 0.08, 1.4); dynEnd(ox, 0, 'screen'); vignette(0.6); } };
  // ===== 7 Von oben in den Kessel: zähe violette Blasen, vier Gesichter am Rand, grün von unten; ein Finger =====
  { const B = new Buf(W, H); J.push(() => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - 160, (y - 92) * 1.15); if (d > 96) B.set(x, y, pick(BALK, 0.12, x, y)); else if (d > 82) B.set(x, y, pick(KUPF, 0.35 + (x - 160) / -400 + (d > 90 ? 0.3 : 0), x, y)); else B.set(x, y, pick(VIOL, 0.3 + (N1(x * 0.05, y * 0.06) - 0.5) * 0.5, x, y)); } A.k0 = B.canvas(); });
    J.push(() => { A.kg = A.ges.map((g, i) => g); A.bl = pts(41, 12, R => [100 + R() * 120, 50 + R() * 90, R() * 6, 0.6 + R()]); }); }
  const s7 = { d: 4, draw(t) { blit(A.k0, 0, 0); dynStart(); for (const [x, y, ph, sp] of A.bl) { const q = ((t * sp * 0.5 + ph) % 1), r = 1 + q * 5; for (let a = 0; a < 6.28; a += 0.4) dp(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, q > 0.85 ? '#c8a0e0' : '#7a3aa0', q > 0.85 ? 1 - (q - 0.85) * 6 : 0.6); }
    const pos = [[60, 20], [230, 14], [42, 120], [244, 128]]; A.kg.forEach((g, i) => { const [x, y] = pos[i]; dimg(g, x, y + Math.sin(t * 4 + i) * 0.5); });
    const fk = ss(2.6, 3.6, t); if (fk > 0) for (let k = 0; k < 18 * fk; k++) dr(232 - k * 2.4, 136 - k * 1.6, 3, 3, '#3e4266');
    dynEnd(0, 0); dynStart(); dglow(160, 92, 80, '#40ff70', 0.35, 1.4); dampf(150, 110, t, '#80ffa0', 5); dynEnd(0, 0, 'screen'); vignette(0.7); } };
  // ===== 8 Die Wand: vier kleine Schatten zittern, ein fünfter wächst – spitzer Hut, lange Nase, erhobene Kralle =====
  { const B = new Buf(W + 20, H); J.push(() => { for (let y = 0; y < H; y++) for (let x = 0; x < B.w; x++) { const d = Math.hypot((x - 150) / 210, (y - 190) / 170); B.set(x, y, pick(BALK, 0.78 - d * 0.42 + (N2(x * 0.06, y * 0.3) - 0.5) * 0.14 + ((x + 9) % 26 < 2 ? -0.14 : 0), x, y)); } for (let x = 0; x < B.w; x++) for (let j = 0; j < 12; j++) B.set(x, j, pick(BALK, 0.3 - j * 0.02, x, j)); A.wa = B.canvas(); });
    J.push(() => { const b = new Buf(130, 180); schatten5(b, 60, 178, 2.95, '#1a0a04'); A.sch5 = b.canvas(); A.sch4 = [0, 1, 2, 3].map(i => { const f = A.t1[i], c = document.createElement('canvas'); c.width = f.width; c.height = f.height; const g = c.getContext('2d'); g.drawImage(f, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#1a0a04'; g.fillRect(0, 0, c.width, c.height); return c; }); }); }
  const s8 = { d: 4, draw(t) { blit(A.wa, -10, 0); dynStart(); A.sch4.forEach((c, i) => dimg(c, 34 + i * 30 + Math.sin(t * 13 + i) * 1.2, 178 - c.height, 0.8)); const g = ss(0.6, 3.2, t), W5 = A.sch5.width, H5 = A.sch5.height; dg.globalAlpha = 0.86 * Math.min(1, g * 2); dg.drawImage(A.sch5, 0, 0, W5, H5, Math.round(250 - W5 * 0.5 * (0.4 + 0.6 * g)), Math.round(20 + 178 - H5 * (0.4 + 0.6 * g)), Math.round(W5 * (0.4 + 0.6 * g)), Math.round(H5 * (0.4 + 0.6 * g))); dg.globalAlpha = 1; dynEnd(0, 0);
    dynStart(); dglow(140, 230, 160, '#ff9040', 0.28 * flick(t, 4), 1.3); dynEnd(0, 0, 'screen'); vignette(0.6); } };
  // ===== 9 Nah: vier Augenpaare wandern zur Seite, die Hand mit der Lampe dreht sich zitternd =====
  { const B = new Buf(W, H); J.push(() => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) B.set(x, y, pick(P('#030204 #07050a #0c0910'), 0.3 + (N1(x * 0.03, y * 0.05) - 0.5) * 0.4, x, y)); A.n0 = B.canvas(); }); }
  const s9 = { d: 3, draw(t) { blit(A.n0, 0, 0); dynStart(); const lk = ss(0.3, 2.2, t) * 3; for (let i = 0; i < 4; i++) { const x = 40 + i * 68, y = 56 + (i % 2) * 10; for (const ex of [0, 18]) { for (let j = 0; j < 6; j++) for (let q = 0; q < 10; q++) if (((q - 4.5) / 5) ** 2 + ((j - 2.5) / 3) ** 2 <= 1) dp(x + ex + q, y + j, '#e8e8f0'); dr(x + ex + 3 + lk, y + 1, 3, 4, '#101018'); dp(x + ex + 3 + lk, y + 1, '#ffffff'); } }
    const a = lerp(0.2, -1.2, ss(0.4, 2.8, t)) + Math.sin(t * 30) * 0.02, hx = 150, hy = 150; for (let k = 0; k < 26; k++) dr(hx + Math.cos(a) * k - 3, hy + Math.sin(a) * k - 3, 7, 7, k < 10 ? '#3e4266' : '#2a2a36'); dr(hx + Math.cos(a) * 26 - 4, hy + Math.sin(a) * 26 - 4, 8, 8, '#c8c8d0');
    dynEnd(0, 0); dynStart(); for (let r = 0; r < 200; r += 2) { const w2 = r * 0.3; dr(hx + Math.cos(a) * (26 + r) - w2 / 2, hy + Math.sin(a) * (26 + r) - w2 / 2, w2, w2, '#fff0b8', 0.05 * (1 - r / 200)); } dynEnd(0, 0, 'screen'); vignette(0.65); } };
  // ===== 10 Der Lichtkegel trifft sie: klein, Schlapphut, riesige Stiefel, Brille blitzt, Kochlöffel, Faust in der Hüfte =====
  { const B = new Buf(W + 20, H); innen(J, B, -150); J.push(() => { A.w10 = B.canvas(); A.k10 = A.kessel.slice(); A.hx = hester({ h: 46, pose: 'huefte', blitz: 1 }); A.hx2 = hester({ h: 46, pose: 'huefte', blitz: 0, mund: 1 }); A.hst = hester({ h: 46, pose: 'stehen' }); A.hla = hester({ h: 46, pose: 'lampe' }); A.hru = hester({ h: 46, pose: 'ruehren' }); A.hko = hester({ h: 46, pose: 'kosten' }); A.hstF = flipC(A.hst); A.hruF = flipC(A.hru); A.hkoF = flipC(A.hko); }); }
  const s10 = { d: 4, draw(t) { blit(A.w10, -10, 0); const g = t > 1.2 && t < 1.5 ? A.hx : A.hx2, gw = g.width * 2, gh = g.height * 2, gx = 186 - gw / 2, gy = 182 - gh;
    const sch = c => c._s || (c._s = (() => { const q = document.createElement('canvas'); q.width = c.width; q.height = c.height; const x = q.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#0a0604'; x.fillRect(0, 0, q.width, q.height); return q; })());
    dynStart(); dg.globalAlpha = 0.55; dg.drawImage(sch(g), gx + 20 + 34, gy + 20 - 92, gw * 1.9, gh * 1.9); dg.globalAlpha = 1; dynEnd(0, 0);   // großer Schatten an der Wand dahinter
    dynStart(); dglow(gx + gw / 2 - 10, gy + gh * 0.45, 72, '#fff2c8', 0.42, 1.7); dynEnd(0, 0, 'screen');   // harter Lampenschein
    dynStart(); dg.drawImage(g, gx + 20, gy + 20, gw, gh); dynEnd(0, 0); if (t > 1.2 && t < 1.5) { dynStart(); dglow(gx + gw / 2 + 2, gy + 40, 10, '#e8fff0', 0.9, 1.1); dynEnd(0, 0, 'screen'); }
    vignette(0.5); }, zeile: 1 };
  // ===== 11 Schrei: alle vier zugleich durch die Tür, stecken fest, ploppen hinaus; Lampe fällt, Kegel dreht sich; draußen fliegt die Eule =====
  { const B = new Buf(W + 20, H); J.push(() => { for (let y = 0; y < H; y++) for (let x = 0; x < B.w; x++) B.set(x, y, pick(BALK, 0.22 + (N2(x * 0.1, y * 0.3) - 0.5) * 0.2 + ((x + 3) % 24 < 2 ? -0.12 : 0) + (y > 150 ? 0.06 : 0), x, y)); for (let y = 20; y < 160; y++) for (let x = 120; x < 190; x++) B.set(x, y, pick(NBLAU, 0.2 + (y - 20) / 400 + (N1(x * 0.05, y * 0.05) - 0.5) * 0.2, x, y)); for (let y = 16; y < 160; y++) for (const x of [116, 117, 118, 119, 190, 191, 192, 193]) B.set(x, y, pick(BALK, 0.5, x, y)); A.t11 = B.canvas(); }); }
  const s11 = { d: 3, draw(t) { const jolt = t < 0.25 ? Math.sin(t * 60) * 3 : 0; blit(A.t11, -10 + jolt, 0); dynStart(); const stuck = t < 1.0, out = ss(1.0, 1.4, t);
    A.t1.forEach((f, i) => { const x = stuck ? 118 + i * 9 + Math.sin(t * 40 + i) * 1.5 : 118 + i * 9 + out * (40 + i * 30), y = 160 - f.height + (stuck ? 0 : -out * 10), a = stuck ? 1 : 1 - out; if (a > 0) dimg(f, x + jolt, y, a); });
    const lt = Math.max(0, t - 0.4), lx = 150 + lt * 30, ly = Math.min(166, 110 + lt * lt * 140), rot = lt * 9; dr(lx - 4, ly - 2, 8, 4, '#3a3a44'); dr(lx + Math.cos(rot) * 5 - 1, ly - 1, 3, 3, '#c8c8d0');
    const eu = ss(1.2, 2.6, t); if (eu > 0) { const ex = 150 + eu * 60, ey = 60 - eu * 40; for (const s of [-1, 1]) for (let k = 0; k < 7; k++) dp(ex + s * k, ey - Math.abs(Math.sin(t * 18)) * k * 0.6, '#2a2420'); dr(ex - 2, ey - 2, 5, 5, '#3a3026'); }
    dynEnd(0, 0); dynStart(); for (let r = 0; r < 160; r += 2) { const w2 = r * 0.25; dr(lx + Math.cos(rot) * r - w2 / 2, ly + Math.sin(rot) * r * 0.5 - w2 / 2, w2, w2, '#fff0b8', 0.06 * (1 - r / 160)); } dynEnd(0, 0, 'screen'); vignette(0.65); } };
  // ===== 12 Hester allein: hebt die Lampe auf, knipst aus, schüttelt den Kopf, rührt im Kessel, kostet, nickt – Schrift =====
  { const B = new Buf(W + 20, H); innen(J, B, -150); J.push(() => { A.w12 = B.canvas(); A.k12 = A.kessel.slice(); A.f12 = A.feuer.slice(); }); }
  const s12 = { d: 5, draw(t) { const z = 1 + ss(0, 5, t) * 0.04, ox = -10 - (z - 1) * 120, oy = -(z - 1) * 100; blitZ(A.w12, ox, oy, z); dynStart(); const [kx, ky] = A.k12; feuer(kx, A.f12[1], t, 0.8);
    let g, gx; const ziel = kx + 6;
    if (t < 0.7) { g = A.hst; gx = 196; dr(204, 166, 8, 4, '#3a3a44'); } else if (t < 1.4) { g = A.hla; gx = 196; } else if (t < 2.2) { g = A.hst; gx = 196 + (t > 1.6 ? Math.sin(t * 9) * 1.5 : 0); } else { const w = ss(2.2, 3.0, t); g = t < 3.0 ? A.hstF : t < 4.2 ? A.hruF : A.hkoF; gx = lerp(196, ziel, w); }
    dimg(g, gx, 172 - g.height + 4 + (t > 4.5 && t < 4.8 ? 1 : 0)); dynEndZ(ox, oy, z);
    dynStart(); dglow(kx, A.f12[1] - 10, 80, '#ff9040', 0.5 * flick(t, 6), 1.3); dampf(kx, ky - 16, t, '#ff9a60', 4); dynEndZ(ox, oy, z, 'screen'); fogBand(FOGW, 150, 3, t, 0.12); vignette(0.5); } };
  return { jobs: J, scenes: [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12], ton: 'hexe' }; }
// ---------- Zusatz: gezoomte Ebenen, Spiegeln ----------
function blitZ(cv, ox, oy, z) { if (!cv) return; X.globalAlpha = 1; X.drawImage(x2(cv), Math.round(ox * S), Math.round(oy * S), Math.round(cv.width * S * z), Math.round(cv.height * S * z)); }
function dynEndZ(ox, oy, z, op, a) { X.globalAlpha = a == null ? 1 : a; if (op) X.globalCompositeOperation = op; X.drawImage(DY, Math.round((ox - 20 * z) * S), Math.round((oy - 20 * z) * S), Math.round(DY.width * S * z), Math.round(DY.height * S * z)); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; }
function flipC(cv) { const [c, g] = mk(cv.width, cv.height); g.translate(cv.width, 0); g.scale(-1, 1); g.drawImage(cv, 0, 0); return c; }
// ======================================================================================================
// Ablauf (wie eroeffnungsfilm.js): Vorab-Bau in Häppchen, Überblendung ohne Schwarz, Antippen überspringt, Ton über SND.scene('film_hexe')
// ======================================================================================================
let F0 = null; const STAT = { n: 0, sum: 0, max: 0, over: 0, job: 0 };
function prep() { if (F0) return F0; const F = hexeFilm(); F.scenes.forEach(sc => [0.05, 0.6, 1.2, 2.3, sc.d - 0.05].forEach(t => F.jobs.push(() => { const k = X; if (!SCR) { [SCR] = mk(W * S, H * S); } X = SCR.getContext('2d'); try { sc.draw(t); } finally { X = k; } })));
  F.left = F.jobs.slice(); F.ready = false; F0 = F; return F; }
let SCR = null;
function work(F, ms) { const t0 = performance.now(); while (F.left.length && performance.now() - t0 < ms) { const j = F.left.shift(), a = performance.now(); try { j(); } catch (e) { console.warn('hexenfilm', e); } const d = performance.now() - a; if (d > STAT.job) STAT.job = d; } if (!F.left.length) F.ready = true; return F.ready; }
let idleOn = false;
function idlePump() { idleOn = false; const F = F0; if (!F || F.ready) return; if (PLAY) { idleOn = true; setTimeout(idlePump, 200); return; } work(F, 6); idleOn = true; (window.requestIdleCallback ? requestIdleCallback(idlePump, { timeout: 400 }) : setTimeout(idlePump, 60)); }
function prewarm() { const F = prep(); if (F.ready || idleOn) return; idleOn = true; setTimeout(idlePump, 50); }
function freigeben() { F0 = null; SCR = null; OFF = null; og = null; }   // Ebenen nach dem Abspielen wieder freigeben (Konzept D3)
let PLAY = null, CSS = 0;
function css() { if (CSS) return; CSS = 1; const s = document.createElement('style');
  s.textContent = '#hxf{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:transparent;touch-action:none;cursor:pointer}'
    + '#hxf .hxf-box{position:relative;width:min(94vw,calc((100vh - 70px)*1.7778),880px);aspect-ratio:16/9;border:4px solid var(--wood,#8a5228);border-radius:10px;box-shadow:0 0 0 3px var(--woodD,#5a3010),0 10px 0 2px rgba(20,8,2,.5);background:#000;overflow:hidden;opacity:0;transform:scale(.96);transition:opacity .35s,transform .35s}'
    + '#hxf.on .hxf-box{opacity:1;transform:none}#hxf canvas{display:block;width:100%;height:100%;image-rendering:pixelated}'
    + '#hxf .hxf-cap,#hxf .hxf-z{position:absolute;left:0;right:0;bottom:0;padding:6px 10px 8px;text-align:center;font-family:Px,monospace;color:#fff6dc;text-shadow:0 2px 0 #2a1406,0 0 6px #000;opacity:0;transition:opacity .5s;font-size:clamp(15px,3.6vmin,26px);line-height:1.1}'
    + '#hxf .hxf-z{font-size:clamp(14px,3.2vmin,22px);color:#fff0c8;transition:opacity .25s}'
    + '#hxf .hxf-cap small{display:block;font-size:.72em;color:#f0c870}#hxf .hxf-cap.on,#hxf .hxf-z.on{opacity:1}'
    + '#hxf .hxf-skip{position:absolute;right:8px;top:6px;font-family:Px,monospace;font-size:12px;color:#fff6dc;opacity:.55;text-shadow:0 1px 0 #000}';
  document.head.appendChild(s); }
let OFF = null, og = null;
function drawFade(fn, a) { if (a >= 1) { fn(); return; } if (!OFF) { [OFF, og] = mk(W * S, H * S); } og.globalAlpha = 1; og.globalCompositeOperation = 'source-over'; og.fillStyle = '#000'; og.fillRect(0, 0, OFF.width, OFF.height); X = og; fn(); X = XM; X.globalAlpha = a; X.drawImage(OFF, 0, 0); X.globalAlpha = 1; }
const XF = 0.45;
function timeline(F) { let t = 0; F.at = F.scenes.map((s, i) => { const a = t; t += s.d - (i < F.scenes.length - 1 ? XF : 0); return a; }); F.capAt = F.at[F.at.length - 1] + 1.4; F.total = t; const zi = F.scenes.findIndex(s => s.zeile); F.zeile = zi >= 0 ? [F.at[zi] + 0.9, F.at[zi] + F.scenes[zi].d - 0.2] : null; }
function frame(F, T) { X = XM; X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.fillStyle = '#000'; X.fillRect(0, 0, W * S, H * S);
  F.scenes.forEach((s, i) => { const a = F.at[i], e = a + s.d; if (T < a || T >= e + (i === F.scenes.length - 1 ? 99 : 0)) return; const lt = Math.min(T - a, s.d); if (i === 0) s.draw(lt); else drawFade(() => s.draw(lt), ss(a, a + XF, T)); }); }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const besetzt = () => !!(window.EROEFFNUNG && EROEFFNUNG.playing) || !!(window.SPURFILM && SPURFILM.playing) || !!document.getElementById('eof');
// opt: { klein, gross, zeile, skip } (fertige Texte in der Spielsprache), done(foto) – foto = Leinwand 240×160 des Schlussbilds fürs Album
function play(done, opt) {
  if (PLAY || besetzt()) return false; const F = prep(); opt = opt || {};
  css(); const el = document.createElement('div'); el.id = 'hxf'; el.dataset.open = '1';
  el.innerHTML = '<div class="hxf-box"><canvas width="' + W * S + '" height="' + H * S + '"></canvas><div class="hxf-z"></div><div class="hxf-cap"></div><div class="hxf-skip"></div></div>';
  document.body.appendChild(el); const cv = el.querySelector('canvas'); XM = cv.getContext('2d'); XM.imageSmoothingEnabled = false; X = XM; XM.fillStyle = '#000'; XM.fillRect(0, 0, cv.width, cv.height);
  el.querySelector('.hxf-skip').textContent = opt.skip || ''; const cap = el.querySelector('.hxf-cap'), zl = el.querySelector('.hxf-z'); cap.innerHTML = '<small>' + esc(opt.klein || '') + '</small>' + esc(opt.gross || ''); zl.textContent = opt.zeile || '';
  let t0 = 0, raf = 0, end = false; const wasD = window.G && G.dialogOpen; if (window.G) G.dialogOpen = true;
  try { window.ui && ui.tempo1 && ui.tempo1('hexe'); } catch (e) { /* egal */ }
  PLAY = { el, get t() { return t0 ? (performance.now() - t0) / 1000 : 0; } }; let sndOn = false;
  const fin = () => { if (end) return; end = true; cancelAnimationFrame(raf); try { if (sndOn && window.SND && SND.amb && SND.amb.scene === 'film_hexe') SND.sceneEnd(); } catch (e) { /* egal */ }
    let foto = null; try { if (!F.at) timeline(F); const [c] = mk(W * S, H * S), keep = XM; XM = c.getContext('2d'); XM.imageSmoothingEnabled = false; frame(F, F.total - 0.6); XM = keep; X = keep; const [f, fg] = mk(240, 160); fg.imageSmoothingEnabled = false; fg.drawImage(c, 20, 30, 480, 320, 0, 0, 240, 160); foto = f; } catch (e) { foto = null; }   // Schlussbild (Hester am Kessel) fürs Album
    el.classList.remove('on'); setTimeout(() => el.remove(), 320); PLAY = null; if (window.G) G.dialogOpen = !!wasD; try { window.ui && ui.tempoZurueck && ui.tempoZurueck('hexe'); } catch (e) { /* egal */ }
    freigeben(); try { done && done(foto); } catch (e) { console.error(e); } };
  const stop = e => { e.stopPropagation(); e.preventDefault(); };
  el.addEventListener('pointerdown', e => { stop(e); if (t0) fin(); }); el.addEventListener('click', stop); el.addEventListener('pointerup', stop);
  const tick = () => { if (end) return; if (!F.ready) { work(F, 8); raf = requestAnimationFrame(tick); return; } if (!F.at) timeline(F);
    if (!t0) { t0 = performance.now(); el.classList.add('on'); try { sndOn = !!(window.SND && SND.scene && SND.scene('film_hexe', { max: F.total + 1 })); } catch (e) { /* egal */ } }
    const T = (performance.now() - t0) / 1000, f0 = performance.now(); try { frame(F, T); } catch (e) { console.warn('hexenfilm', e); fin(); return; }
    const fd = performance.now() - f0; STAT.n++; STAT.sum += fd; if (fd > STAT.max) STAT.max = fd; if (fd > 50) STAT.over++;
    zl.classList.toggle('on', !!(F.zeile && T >= F.zeile[0] && T < F.zeile[1])); if (T >= F.capAt) cap.classList.add('on'); if (T >= F.total) { fin(); return; } raf = requestAnimationFrame(tick); };
  raf = requestAnimationFrame(tick); return true; }
// Standbild für Prüfskripte: T Sekunden in eine Leinwand (640×360)
function still(T, cv) { const F = prep(); while (!F.ready) work(F, 1000); if (!F.at) timeline(F); const keep = XM; XM = cv.getContext('2d'); XM.imageSmoothingEnabled = false; frame(F, T); XM = keep; X = keep; return { total: F.total, at: F.at, zeile: F.zeile }; }
window.HEXENFILM = { play, prewarm, still, freigeben, stat: STAT, get playing() { return !!PLAY; }, get bereit() { return !!(F0 && F0.ready); }, W, H, S };
})();
