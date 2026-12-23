// eroeffnungsfilm.js – 28-EROEFFNUNG: kleine Eröffnungsfilme, wenn ein Bau der Geschichte fertig hergerichtet ist
// (Hotel „The Fogwick Grand“, Rathaus, Sternwarte, Bäckerei, Werk, Bahnhof/Haltepunkt).
// Technik wie js/spurfilm.js (27B-FILM): 320×180 Bildpunkte, doppelt gezeichnet, Ebenen mit Schwenk, 3 gemalte Bilder + Schlussbild,
// Überblendung ohne Schwarz (28-FLACKERN), Spielwelt dahinter wird nicht abgedunkelt, Antippen überspringt, Ton über SND.scene (audio/film_<id>.mp3).
// Die Pixel-Grundlagen (Puffer, Paletten, Bayer-Raster, Nebel, Leuchtpunkte, Schrift) sind dieselben wie in spurfilm.js; dort liegen sie
// in einer geschlossenen Hülle, darum hier eine eigene, gleich arbeitende Fassung (keine fremde Datei ändern).
// Leistung: alle festen Ebenen werden vorab in Häppchen gebaut (je Häppchen wenige ms), je Bild nur fertige Ebenen kopiert + wenige Punkte.
// Ablauf: Ereignis (renovated / k3werk / upgraded Haltestelle → Haltepunkt / Sternwarte offen) → Film wartet, bis nichts anderes läuft
// (Regie-Szene, Karte) → Tempo 1× (ui.tempo1) → Film → Tempo zurück → erst dann kommen Dialoge (ui.dialog wird solange zurückgehalten).
// Alte Spielstände: Filme starten nur auf ein frisches Ereignis in dieser Sitzung – fertige Bauten zeigen nie einen Film.
// API: window.EROEFFNUNG = { has(id), ids(), play(id, done), prewarm(id), still(id, T, canvas), ausloesen(id, opt), stat }
(() => {
'use strict';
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
// ---------- Fassaden: The Fogwick Grand (Vorderansicht) ----------
// ruin: Ruine (grauer Putz, Löcher im Dach, vernagelt, Buchstaben fehlen); lit: Abendlicht in allen Fenstern; zi13: 0 dunkel / 1 Licht
// Lage (in Bildpunkten, Puffer-Koordinaten mit Versatz ox): Turm x 46–86, Hauptbau 86–262, Ostflügel 262–300, Boden y yb
function grandFassade(J, B, ox, yb, o) { const ruin = o.ruin, wp = ruin ? RUINW : CREAM, A = o.A, roofP = ruin ? RUINR : ZGRUEN;
  const lit = (i, j) => ruin ? false : o.lit ? ((i * 7 + j * 3) % 5 !== 1) : false;
  const wallFn = (x0, w, y0, h) => shade(B, x0, y0, w, h, wp, (u, v, x, y) => { let k = 0.6 + (N2(x * 0.3, y * 0.3) - 0.5) * 0.14 - v / h * 0.08 + (o.warmL ? -0.06 : 0); if (ruin) { const st = N1(x * 0.08, y * 0.05); if (st > 0.62) k -= 0.22 * (st - 0.62) / 0.38 * 2; if (N3(x * 0.6, y * 0.15) > 0.86 && v > h * 0.5) k -= 0.25; if (v > h - 10 && N2(x * 0.3, y) > 0.55) return null; }
    if (u === 0) k -= 0.12; if (u === w - 1) k -= 0.22; if (v % 9 === 0 && !ruin) k -= 0.03; return k; });
  // Turm (links), Spitzdach, Zimmer 13 ganz oben
  J.push(() => { const tx = ox + 46, tw = 40, ty = yb - 128; wallFn(tx, tw, ty, 128); for (const yy of [ty + 40, ty + 74, ty + 102]) for (let x = tx - 1; x <= tx + tw; x++) B.set(x, yy, pick(wp, 0.85, x, yy)), B.set(x, yy + 1, pick(wp, 0.35, x, yy));
    for (let j = 0; j < 40; j++) { const ins = j * (tw / 2 + 3) / 40; for (let x = tx - 3 + ins; x <= tx + tw + 3 - ins; x++) { let v = 0.45 + (x < tx + tw / 2 ? 0.12 : -0.08) + ((j % 3) === 0 ? -0.12 : 0) + (N3(x * 0.4, j * 0.4) - 0.5) * 0.2; if (ruin && N1(x * 0.2, j * 0.25) > 0.68 && j > 6 && j < 34) { B.set(x, ty - j, hex(((x | 0) % 5 === 0) ? '#2a1c14' : '#0c0a10')); continue; } B.set(x, ty - j, pick(roofP, v, x, j)); } }
    for (let j = 0; j < 8; j++) B.set(tx + tw / 2, ty - 40 - j, hex(ruin ? '#5a3a28' : '#c8a044')); if (!ruin) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= 4) B.set(tx + tw / 2 + x, ty - 50 + y, pick(BRASS, 0.7 - x / 6 - y / 6, x, y));
    const ww = 10, wx = tx + tw / 2 - ww / 2; A.zi13 = [wx - ox, ty + 14, ww, 16]; win(B, wx, ty + 14, ww, 16, false, { arch: 1, fr: ruin ? '#3a332c' : '#e6dabc', sill: ruin ? '#57524a' : '#cec2a2' });
    for (const [yy, hh] of [[ty + 50, 14], [ty + 82, 14], [ty + 108, 14]]) { if (ruin && yy > ty + 100) boards(B, wx, yy, ww, hh, yy); else win(B, wx, yy, ww, hh, lit(0, yy), { fr: ruin ? '#3a332c' : '#e6dabc', sill: ruin ? '#57524a' : '#cec2a2' }); if (lit(0, yy)) A.gl.push([wx + 5 - ox, yy + 7, 16, '#ffb860', 0.35, 1]); } });
  // Hauptbau: 3 Geschosse + Mansarde mit Gauben
  J.push(() => { const x0 = ox + 86, w = 176, top = yb - 92; wallFn(x0, w, top, 92); for (const yy of [top + 30, top + 60, top]) for (let x = x0 - 1; x <= x0 + w; x++) { B.set(x, yy, pick(wp, 0.9, x, yy)); B.set(x, yy + 1, pick(wp, 0.7, x, yy)); B.set(x, yy + 2, pick(wp, 0.3, x, yy)); } });
  J.push(() => { const x0 = ox + 86, w = 176, top = yb - 92, cols = 7;
    for (let r = 0; r < 3; r++) for (let c = 0; c < cols; c++) { if (r === 0 && c === 3) continue; const wx = x0 + 12 + c * 23, wy = top + 8 + r * 30 + (r === 2 ? -2 : 0), hh = r === 2 ? 22 : 18, L = lit(c, r);
      if (ruin && (r === 2 || (r === 1 && c % 3 === 0))) { boards(B, wx, wy, 11, hh, c * 17 + r); continue; } win(B, wx, wy, 11, hh, L, { arch: r === 2, fr: ruin ? '#3a332c' : '#e6dabc', sill: ruin ? '#57524a' : '#cec2a2' }); if (ruin && (c + r) % 2) { for (let k = 0; k < 6; k++) B.set(wx + 2 + k, wy + 3 + (k * 7) % 9, hex('#8a94a8')); }
      if (L) A.gl.push([wx + 5.5 - ox, wy + hh / 2, 18, '#ffb860', 0.3, 1]); } });
  // Eingang mit Säulen und Vordach
  J.push(() => { const cx = ox + 86 + 88, dw = 22, dy = yb - 30; B.rect(cx - 30, yb - 4, 60, 4, pick(STONE, 0.5, 0, 0)); for (let i = -30; i < 30; i++) { B.set(cx + i, yb - 4, pick(STONE, 0.8, i, 0)); B.set(cx + i - 2, yb - 2, pick(STONE, 0.65, i, 1)); }
    if (ruin) boards(B, cx - dw / 2, dy, dw, 26, 99); else { shade(B, cx - dw / 2, dy, dw, 26, o.lit ? P('#6a3a1a #a8642a #e8a040 #ffd27a #fff0c0') : WINE, (u, v) => 0.55 + (v < 8 ? 0.2 : 0) - Math.abs(u - dw / 2) / dw * 0.4); for (let j = 0; j < 26; j++) { B.set(cx, dy + j, pick(BRASS, 0.5, 0, j)); B.set(cx - dw / 2, dy + j, pick(BRASS, 0.3, 0, j)); B.set(cx + dw / 2, dy + j, pick(BRASS, 0.3, 0, j)); } if (o.lit) A.gl.push([cx - ox, dy + 14, 30, '#ffc070', 0.5, 1]); }
    for (const s of [-1, 1]) { const px = cx + s * 22; for (let j = 0; j < 34; j++) for (let i = -2; i <= 2; i++) B.set(px + i, yb - 4 - j, pick(ruin ? RUINW : CREAM, 0.75 - i * 0.14 + (ruin && N1(px * 0.3, j * 0.3) > 0.6 ? -0.3 : 0), px + i, j)); }
    for (let j = 0; j < 6; j++) for (let i = -28; i <= 28; i++) B.set(cx + i, yb - 38 - j, j === 0 ? pick(wp, 0.9, i, j) : pick(ruin ? RUINR : WINE, 0.55 - j * 0.05, cx + i, j)); });
  // Mansarddach mit Gauben
  J.push(() => { const x0 = ox + 86, w = 176, top = yb - 92, mh = 26; for (let j = 0; j < mh; j++) { const ins = j * 0.55; for (let x = x0 - 3 + ins; x <= x0 + w + 3 - ins; x++) { let v = 0.42 + ((j % 3) === 0 ? -0.12 : 0) + (N3(x * 0.4, j * 0.4) - 0.5) * 0.2 - j * 0.004; if (ruin && N1(x * 0.12, j * 0.3) > 0.7 && j > 3) { B.set(x, top - j, hex(((x | 0) % 6 === 0) ? '#3a281c' : '#0c0a12')); continue; } B.set(x, top - j, pick(roofP, v, x, j)); } }
    for (let x = x0 - 3; x <= x0 + w + 3; x++) B.set(x, top, pick(wp, 0.85, x, 0));
    for (let g = 0; g < 4; g++) { const gx = x0 + 26 + g * 38, gy = top - 22; shade(B, gx, gy, 14, 16, wp, (u, v) => 0.65 - u / 40); for (let j = 0; j < 6; j++) for (let i = -1 - j; i <= 14 + j; i++) if (j < 6) B.set(gx + i + (j > 0 ? 0 : 0), gy - 6 + j, pick(roofP, 0.4 - j * 0.03, gx + i, j)); win(B, gx + 3, gy + 3, 8, 10, lit(g, 5), { fr: ruin ? '#3a332c' : '#e6dabc', sill: false, cross: true }); if (lit(g, 5)) A.gl.push([gx + 7 - ox, gy + 8, 12, '#ffb860', 0.3, 1]); }
    // Schornsteine
    for (const sx of [x0 + 20, x0 + w - 30]) for (let j = 0; j < 18; j++) for (let i = 0; i < 9; i++) B.set(sx + i, top - mh - 4 + j - 6, pick(P('#2a1210 #44201a #5e2e22 #7a3c2a #9c4c38'), 0.5 - i / 20 + ((j % 3) === 0 ? -0.15 : 0) + ((i + (j / 3 | 0) * 2) % 5 === 0 ? -0.12 : 0), sx + i, j)); });
  // Ostflügel (niedriger)
  J.push(() => { const x0 = ox + 262, w = 40, top = yb - 62; wallFn(x0, w, top, 62); for (let j = 0; j < 14; j++) for (let x = x0 - 2; x <= x0 + w + 2 - j * 0.6; x++) B.set(x, top - j, pick(roofP, 0.38 + ((j % 3) === 0 ? -0.1 : 0), x, j)); for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { const wx = x0 + 6 + c * 18, wy = top + 8 + r * 28; if (ruin) boards(B, wx, wy, 10, 16, 300 + c + r * 2); else { win(B, wx, wy, 10, 16, lit(c + 8, r), { fr: '#e6dabc', sill: '#cec2a2' }); if (lit(c + 8, r)) A.gl.push([wx + 5 - ox, wy + 8, 16, '#ffb860', 0.3, 1]); } } });
  // Galerie Turm–Hauptbau: Mauerrest / Verbindungsbau
  J.push(() => { const x0 = ox + 86 - 2; for (let j = 0; j < 4; j++) for (let x = x0; x < x0 + 4; x++) B.set(x, yb - 92 + j, pick(wp, 0.4, x, j)); });
  // Dachschild FOGWICK / GRAND auf zwei Pfosten
  J.push(() => { const cx = ox + 174, sy = yb - 92 - 26 - 20, sw = 64, shh = 20; for (const px of [cx - 22, cx + 22]) for (let j = 0; j < 12; j++) { B.set(px, sy + shh + j, hex(ruin ? '#5a3020' : '#1a1418')); B.set(px + 1, sy + shh + j, hex(ruin ? '#3a2018' : '#2c2428')); }
    for (let j = 0; j < shh; j++) for (let i = 0; i < sw; i++) { const e = i === 0 || j === 0 || i === sw - 1 || j === shh - 1; B.set(cx - sw / 2 + i, sy + j, e ? pick(ruin ? P('#3a2018 #5a3020 #7a4a28') : BRASS, 0.5 - j / 50, i, j) : pick(ruin ? P('#2a2622 #3d3a34 #4a4640') : P('#0c1a16 #122620 #17302a'), 0.55 - j / 40 + (ruin && N1(i * 0.3, j * 0.3) > 0.6 ? -0.3 : 0), i, j)); }
    if (ruin) { const c = hex('#9c8f6c'); text(B, 'FOGW CK', cx - textW('FOGWICK') / 2, sy + 3, c); text(B, 'GR ND', cx - textW('GRAND') / 2, sy + 11, c); }
    else { const c = hex('#ffe9a0'); text(B, 'FOGWICK', cx - textW('FOGWICK') / 2, sy + 3, c); text(B, 'GRAND', cx - textW('GRAND') / 2, sy + 11, c); A.sign = [cx - ox, sy + shh / 2]; } });
}
// Gerüst vor der Fassade (Holzstangen, Bretter, Streben)
function geruest(B, x0, x1, yb, levels) { const pole = (x, ytop) => { for (let y = ytop; y < yb; y++) { B.set(x, y, pick(WOOD, 0.55, x, y)); B.set(x + 1, y, pick(WOOD, 0.35, x, y)); } };
  for (let x = x0; x <= x1; x += 30) pole(x, levels[levels.length - 1] - 10);
  for (const ly of levels) { for (let x = x0 - 3; x <= x1 + 4; x++) { B.set(x, ly, pick(WOOD, 0.75 + (N2(x * 0.3, ly) - 0.5) * 0.2, x, ly)); B.set(x, ly + 1, pick(WOOD, 0.5, x, ly)); B.set(x, ly + 2, pick(WOOD, 0.2, x, ly)); } for (let x = x0; x <= x1; x += 2) B.set(x, ly - 8, pick(WOOD, 0.45, x, ly)); }
  for (let k = 0; k < levels.length - 1; k++) { const a = levels[k], b = levels[k + 1]; for (let x = x0; x < x1; x += 60) { const n = 30; for (let i = 0; i <= n; i++) B.set(x + i, a - (a - b) * i / n, pick(WOOD, 0.4, x + i, a)); } } }
// ======================================================================================================
// FILME
// ======================================================================================================
const FILMS = {}, film = (id, f) => { FILMS[id] = f; };
// ------------------------------------------------------------------------------------------------------
// HOTEL – The Fogwick Grand: Ruine mit Gerüst → Neonschrift geht an → Band durchschneiden, Gäste, Drehtür → Abend am See, Licht in Zimmer 13
// ------------------------------------------------------------------------------------------------------
film('hotel', () => { const J = [], A = { gl: [] }; common(J);
  // ===== 1 Ruine mit Gerüst, Handwerker hämmern und streichen (Abendsonne) =====
  { const B = new Buf(W + 20, H); skyFill(J, B, SKYD, 150, 120, 0.2); J.push(() => { A.h0 = B.canvas(); }); }
  { const B = new Buf(W + 28, H); J.push(() => { farHills(B, 96, 6, HILLD, 4, 40); A.h1 = B.canvas(); }); }
  { const B = new Buf(W + 40, H), o = 20, yb = 156; const A1 = { gl: [] };
    grandFassade(J, B, o, yb, { ruin: true, A: A1 });
    J.push(() => { for (let x = 0; x < B.w; x++) for (let y = yb; y < H; y++) { let v = 0.3 + (y - yb) / 80 + (N1(x * 0.2, y * 0.3) - 0.5) * 0.3; B.set(x, y, pick(GRAVD, v, x, y)); } geruest(B, o + 92, o + 270, yb, [yb - 36, yb - 66, yb - 96]);
      // Material: Ziegelstapel, Farbeimer, Schubkarre
      for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) B.set(o + 290 + i, yb + 8 - j, pick(P('#44201a #5e2e22 #7a3c2a #9c4c38'), 0.5 - i / 40 + (j % 2 ? -0.1 : 0) + ((i + j * 2) % 6 === 0 ? -0.2 : 0), i, j));
      for (const [bx, c] of [[o + 70, '#e6dabc'], [o + 80, '#4e6e58']]) { for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) B.set(bx + i, yb + 10 - j, pick(P('#3e3a40 #6a6670 #9a96a0'), 0.5 - i / 16, i, j)); B.rect(bx, yb + 3, 7, 1, hex(c)); } });
    J.push(() => { A.h2 = B.canvas(); A.h2fresh = null; });
    // frische Fassade (gleiche Stelle, schon gestrichen) für die wachsende Farbfläche
    const B2 = new Buf(W + 40, H), A2 = { gl: [] }; grandFassade(J, B2, o, yb, { ruin: false, A: A2 }); J.push(() => { A.h2b = B2.canvas(); }); }
  A.arb1 = [0, 1].map(k => () => figur({ h: 26, top: '#3a4a6a #4e6a92 #6a8ab2 #8aa8cc', bot: '#22303e #34465a #4a5e74', hs: 'kappe', hutF: '#6a4a10 #c89a2a #f0cc60', arm: k ? 'hoch' : 'vor', armL: 'unten', dir: 1 }));
  A.arb2 = [0, 1].map(k => () => figur({ h: 26, top: '#e6dabc #f4ecd8 #ffffff #ffffff', bot: '#3a4a6a #4e6a92 #6a8ab2', hs: 'kurz', hair: '#5a3a1a #8a5a2a #b07a3a', arm: k ? 'hoch' : 'vor', dir: -1 }));
  J.push(() => { A.arb1 = A.arb1.map(f => f()); A.arb2 = A.arb2.map(f => f()); });
  A.dust = pts(31, 14, R => [60 + R() * 230, 40 + R() * 100, R() * 6.28, R() * 0.6 + 0.4]);
  const s1 = { d: 3.7, draw(t) { const pan = Math.sin((t / 3.7 - 0.5) * Math.PI), p0 = -10 - pan * 1.2, p1 = -14 - pan * 2.6, p2 = -20 - pan * 5;
    blit(A.h0, p0, 0); dynStart(); dglow(250, 104, 70, '#ffb060', 0.45, 1.6); dynEnd(p0, 0, 'screen'); blit(A.h1, p1, 0); fogBand(FOGW, 84, 6, t, 0.35, p1);
    blit(A.h2, p2, 0);
    // frische Farbe wächst über die Wand (Maler auf der mittleren Ebene)
    const fx0 = 20 + 190, fw = Math.round(ss(0.2, 3.4, t) * 70), fy0 = 156 - 92 + 3; if (fw > 0) { X.drawImage(A.h2b, fx0, fy0, fw, 25, Math.round((p2 + fx0) * S), Math.round(fy0 * S), fw * S, 25 * S); }
    dynStart(); const hit = (t * 2.6) % 1 < 0.5 ? 1 : 0; dimg(A.arb1[hit], 128, 156 - 96 - 28); if (hit && (t * 2.6) % 1 < 0.12) { dp(144, 156 - 96 - 24, '#fff0b0'); dp(145, 156 - 96 - 25, '#ffd27a'); }
    puff(142, 156 - 96 - 20, ((t * 2.6) % 1) - 0.05, '#c8bca0', 5);
    const pa = (t * 1.8) % 1 < 0.5 ? 1 : 0, mx = 190 + 20 + fw - 10; dimg(A.arb2[pa], mx, 156 - 66 - 28); dr(mx + 3, 156 - 66 - 24 - (pa ? 6 : 0), 2, 3, '#e6dabc'); dr(mx + 3, 156 - 66 - 21 - (pa ? 6 : 0), 1, 3, '#5a3a1a');
    motes(A.dust, t, '#f0d8a8', 0.5); dynEnd(p2, 0);
    dynStart(); dglow(300, 30, 120, '#ffa850', 0.3, 1.4); dynEnd(0, 0, 'screen'); fogBand(FOG2, 140, -8, t, 0.25, p2); vignette(0.5); } };
  // ===== 2 Neonschrift FOGWICK GRAND geht flackernd an =====
  { const B = new Buf(W + 16, H), e = 8; skyFill(J, B, SKY, 140, H);
    J.push(() => { starsInto(B, 21, 50, 40); // Dachkante unten, Pfosten
      for (let x = 0; x < B.w; x++) for (let y = 150; y < H; y++) B.set(x, y, pick(ZGRUEN, 0.4 - (y - 150) / 60 + ((y % 3) === 0 ? -0.1 : 0) + (N3(x * 0.4, y * 0.4) - 0.5) * 0.2, x, y));
      for (const px of [70 + e, 250 + e]) for (let y = 130; y < 152; y++) for (let i = 0; i < 4; i++) B.set(px + i, y, pick(P('#0e0a10 #1a1418 #2c2428 #3e3438'), 0.6 - i / 5, i, y));
      for (let y = 26; y < 134; y++) for (let x = 14 + e; x < 306 + e; x++) { const ex = x - 14 - e, ey = y - 26, rim = ex < 4 || ey < 4 || ex > 287 || ey > 103; B.set(x, y, rim ? pick(BRASS, 0.55 - ey / 260 + (ex < 2 || ey < 2 ? 0.25 : 0) - (ex > 289 || ey > 105 ? 0.25 : 0), x, y) : pick(P('#06100c #0c1a16 #122620 #17302a #1e3c34'), 0.45 - ey / 300 + (N1(x * 0.05, y * 0.05) - 0.5) * 0.2, x, y)); }
      for (const [rx, ry] of [[18, 30], [300, 30], [18, 128], [300, 128]]) { B.set(rx + e, ry, hex('#fff0b0')); B.set(rx + e + 1, ry, hex('#a87a28')); } });
    J.push(() => { A.n0 = B.canvas(); });
    // Neonröhren: je Buchstabe ein unbeleuchtetes und ein leuchtendes Bild
    const sc = 7, lines = [['FOGWICK', 36], ['GRAND', 88]]; A.letters = [];
    for (const [word, y] of lines) { let x = 160 - textW(word, sc) / 2; for (const ch of word) { const g = FONT[ch], gw = g[0].length, L = { ch, x, y, w: gw * sc, h: 5 * sc, neu: (word === 'FOGWICK' && ch === 'I') || (word === 'GRAND' && ch === 'A') };
        J.push(() => { for (const lit of [0, 1]) { const b = new Buf(gw * sc + 2, 5 * sc + 2); const on = (i, j) => i >= 0 && j >= 0 && i < gw && j < 5 && g[j][i] === '#';
            const seg = [], c = (i, j) => [i * sc + 1 + sc / 2 - 0.5, j * sc + 1 + sc / 2 - 0.5];
            for (let j = 0; j < 5; j++) for (let i = 0; i < gw; i++) if (on(i, j)) { seg.push([c(i, j), c(i, j)]); if (on(i + 1, j)) seg.push([c(i, j), c(i + 1, j)]); if (on(i, j + 1)) seg.push([c(i, j), c(i, j + 1)]); if (on(i + 1, j + 1) && !on(i + 1, j) && !on(i, j + 1)) seg.push([c(i, j), c(i + 1, j + 1)]); if (on(i - 1, j + 1) && !on(i - 1, j) && !on(i, j + 1)) seg.push([c(i, j), c(i - 1, j + 1)]); }
            const dist = (x, y) => { let m = 99; for (const [[ax, ay], [bx, by]] of seg) { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, q = l ? cl(((x - ax) * dx + (y - ay) * dy) / l, 0, 1) : 0, d = Math.hypot(x - ax - dx * q, y - ay - dy * q); if (d < m) m = d; } return m; };
            for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const d = dist(x, y); if (d > 2.3) continue;
              if (lit) b.set(x, y, hex(d < 0.8 ? '#fffbe8' : d < 1.6 ? '#ffd98a' : '#ff9e3a')); else b.set(x, y, hex(d < 0.8 ? (L.neu ? '#d8d0c8' : '#8a7a78') : d < 1.6 ? (L.neu ? '#9a8a86' : '#5a4a4c') : (L.neu ? '#6a5a56' : '#3a2c2e'))); }
            // Halter (kleine Messingklammern) unten an jedem Strich
            if (!lit) for (let j = 0; j < 5; j++) for (let i = 0; i < gw; i++) if (on(i, j) && !on(i, j + 1)) b.set(i * sc + 1 + sc / 2, j * sc + sc, hex('#a87a28'));
            L[lit ? 'on' : 'off'] = b.canvas(); } }); A.letters.push(L); x += (gw + 1) * sc; } }
    A.sp = pts(44, 10, R => [R() * 320, R() * 6.28]); }
  const onAt = i => [0.35, 0.55, 0.7, 1.25, 0.85, 1.0, 1.1][i] != null ? [0.35, 0.55, 0.7, 1.25, 0.85, 1.0, 1.1][i] : 1.75;   // FOGWICK einzeln (I = neu, kommt zuletzt), GRAND zusammen
  const s2 = { d: 3.5, draw(t) { const pan = lerp(-2, -6, ss(0, 3.5, t)); blit(A.n0, pan, 0);
    dynStart(); let allOn = 0; A.letters.forEach((L, i) => { const t0 = onAt(i), k = t - t0; let a = 0;
      if (k > 0) { a = 1; if (k < 0.45) a = (Math.sin(k * 61 + i * 3) > (L.neu ? 0.2 : -0.1) ? 1 : 0.12); if (L.neu && k > 0.45 && k < 0.7) a = Math.sin(k * 90) > 0.6 ? 0.2 : 1; }
      dimg(L.off, L.x - 1 + 8, L.y - 1); if (a > 0) { dimg(L.on, L.x - 1 + 8, L.y - 1, a); allOn++; }
      if (k > 0 && k < 0.12) for (let q = 0; q < 4; q++) dp(L.x + 8 + L.w / 2 + Math.cos(q * 1.7 + i) * (4 + k * 60), L.y + L.h + Math.sin(q * 2.3) * 3 + k * 40, '#fff0b0', 1 - k / 0.12); });
    dynEnd(pan, 0);
    dynStart(); A.letters.forEach((L, i) => { const k = t - onAt(i); if (k <= 0) return; let a = k < 0.45 ? (Math.sin(k * 61 + i * 3) > -0.1 ? 1 : 0.1) : 1; a *= 0.9 + 0.1 * Math.sin(t * 17 + i); dglow(L.x + 8 + L.w / 2, L.y + L.h / 2, 26, '#ff9a40', 0.32 * a, 1.5); dglow(L.x + 8 + L.w / 2, L.y + L.h / 2, 12, '#ffe0a0', 0.25 * a, 1.2); });
    const all = ss(1.8, 2.4, t); if (all > 0) dglow(168, 80, 150, '#ff9a40', 0.22 * all, 1.3); dynEnd(pan, 0, 'screen');
    fogBand(FOG1, 140, 8, t, 0.3, 0); fogBand(FOG2, 4, -5, t, 0.15, 0); vignette(0.55); } };
  // ===== 3 Eröffnung: Rosie schneidet das Band, Portier an der Drehtür, Gäste mit Koffern =====
  { const B = new Buf(W + 20, H), e = 10;
    fillJobs(J, B, (x, y) => { const X0 = x - e; if (y >= 146) return pick(STONE, 0.3 + (y - 146) / 60 + ((y === 146 || y === 153 || y === 160) ? 0.35 : 0) + (N2(x * 0.3, y * 0.3) - 0.5) * 0.15, x, y);
      if (y < 22) return pick(P('#3a1218 #5e1e26 #7a2a30 #9c3a3c'), 0.45 - y / 60 + (y === 20 || y === 21 ? 0.4 : 0), x, y);   // Vordach (weinrot)
      let v = 0.62 + (N2(x * 0.3, y * 0.3) - 0.5) * 0.12 - Math.abs(X0 - 160) / 900; if (y % 10 === 0) v -= 0.06; return pick(CREAM, v, x, y); }, 0, H, 30);
    J.push(() => { text(B, 'THE FOGWICK GRAND', e + 160 - textW('THE FOGWICK GRAND') / 2, 8, hex('#f0cc70'));
      // Seitenfenster (Rundbogen, warm)
      for (const wx of [24, 270]) { win(B, e + wx, 50, 22, 50, true, { arch: 1, fr: '#e6dabc', sill: '#b0a486' }); A.gl.push([wx + 11, 76, 34, '#ffb860', 0.35, 1]); }
      // Drehtür: Messingrahmen, warme Halle dahinter (Kronleuchter)
      const dx0 = e + 124, dx1 = e + 196; shade(B, dx0, 52, dx1 - dx0, 94, P('#5a2a14 #8a4a1e #c07a30 #e8a850 #ffd890'), (u, v) => 0.62 - v / 300 - Math.abs(u - 36) / 140 + (N1(u * 0.2, v * 0.1) - 0.5) * 0.1);
      for (let x = dx0 - 4; x <= dx1 + 4; x++) for (let j = 0; j < 5; j++) B.set(x, 47 + j, pick(BRASS, 0.75 - j * 0.12, x, j)); for (let y = 47; y < 146; y++) for (let i = 0; i < 4; i++) { B.set(dx0 - 4 + i, y, pick(BRASS, 0.7 - i * 0.15, i, y)); B.set(dx1 + i, y, pick(BRASS, 0.3 + i * 0.12, i, y)); }
      // Kronleuchter
      for (let j = 0; j < 8; j++) B.set(e + 160, 52 + j, hex('#a87a28')); for (let i = -9; i <= 9; i++) B.set(e + 160 + i, 60 + Math.abs(i) * 0.2, hex('#d4a444')); for (let i = -8; i <= 8; i += 4) { B.set(e + 160 + i, 58, hex('#fff0c0')); B.set(e + 160 + i, 57, hex('#ffd27a')); } A.gl.push([160, 60, 40, '#ffd27a', 0.55, 1]);
      // Säulen (kanneliert) + Sockel + Kapitell
      for (const px of [98, 222]) { for (let y = 22; y < 146; y++) for (let i = -8; i <= 8; i++) { let v = 0.7 - i / 18 + (((i + 8) % 4 === 0) ? -0.15 : 0); if (y < 30 || y > 136) v = 0.75 - i / 22 + ((y === 30 || y === 136) ? -0.3 : 0); B.set(e + px + i + (y < 30 || y > 136 ? 0 : 0), y, pick(CREAM, v, i, y)); } for (const yy of [22, 140]) for (let i = -11; i <= 11; i++) for (let j = 0; j < 6; j++) B.set(e + px + i, yy + j, pick(CREAM, 0.78 - i / 30 - j * 0.04, i, j)); }
      // Messingpfosten für das Band
      for (const px of [104, 216]) { for (let y = 112; y < 148; y++) for (let i = -1; i <= 1; i++) B.set(e + px + i, y, pick(BRASS, 0.6 - i * 0.2, i, y)); for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= 5) B.set(e + px + x, 112 + y, pick(BRASS, 0.8 - x / 6 - y / 6, x, y)); for (let i = -4; i <= 4; i++) B.set(e + px + i, 147, pick(BRASS, 0.4, i, 0)); }
      // Topfpflanzen
      for (const px of [70, 250]) { for (let j = 0; j < 12; j++) for (let i = -7 + j * 0.2; i <= 7 - j * 0.2; i++) B.set(e + px + i, 145 - j, pick(P('#3a1a10 #6a3218 #9a5228 #c07040'), 0.55 - i / 16, i, j)); clump(B, e + px, 124, 12, { seed: px }); }
      A.e0 = B.canvas(); });
    A.rosie = () => figur({ h: 46, body: 'rund', skin: '#9a6a52 #d09878 #ecbc9c #f8d8bc', hair: '#8a8a94 #b8b8c2 #e4e4ec', hs: 'dutt', top: '#5a4a72 #7a6a98 #9a8abc #b8aad4', top2: '#c8bca8 #e8dcc8 #f8f0e0', kette: 1, rock: '#3a0a14 #5e1e26 #7a2a30', glasses: '#d4a444', arm: 'vor', dir: 1 });
    A.portier = () => figur({ h: 48, top: '#2a0a10 #5e1e26 #7a2a30 #9c3a3c', bot: '#1a0a0e #2a0a10 #44141c', knoepfe: 1, hs: 'kappe', hutF: '#2a0a10 #5e1e26 #9c3a3c', hair: '#2a1a12 #4a3020', arm: 'winken', dir: -1 });
    A.gast = [0, 1, 2].map(k => () => figur({ h: 44, top: '#2a2a22 #4a4a3a #6a6a52 #8a8a6e', bot: '#1a1a20 #2a2a34 #3a3a48', hs: 'hut', hutF: '#1a1414 #3a2a24 #5a4434', band: '#7a2a30', koffer: '#3a1a0c #6a3a18 #9a5a28 #c08040', arm: 'unten', dir: -1, step: k }));
    A.gast2 = [0, 1, 2].map(k => () => figur({ h: 40, top: '#2a4a5a #3e6a7a #5a8a9a #7aaab8', rock: '#1a2a3a #2a3e52 #3a5470', lang: 1, hs: 'zopf', hair: '#6a3a1a #9a5a2a #c07a3a', koffer: '#5a4a30 #8a7448 #b09a64 #d4c08a', dir: -1, step: k }));
    J.push(() => { A.rosie = A.rosie(); A.portier = A.portier(); A.gast = A.gast.map(f => f()); A.gast2 = A.gast2.map(f => f()); });
    // Zuschauer im Vordergrund (Hinterköpfe), einmal gemalt
    { const B2 = new Buf(W + 60, 40); J.push(() => { const R = rng(5); for (let k = 0; k < 9; k++) { const cx = 10 + k * 42 + R() * 10, top = 6 + R() * 8, hairC = [P('#1a1210 #2a1a14 #3a2a1e'), P('#4a3020 #6a4630 #8a5e40'), P('#6a6a72 #9a9aa2 #c0c0c8'), P('#5a2a10 #8a4218 #b05a20')][k % 4], coat = [P('#14181e #1e2630 #2a3442'), P('#2a1a1a #3e2626 #523434'), P('#1a2418 #263424 #344632')][k % 3];
        for (let y = top + 12; y < 40; y++) for (let x = -16; x <= 16; x++) { const ww = 9 + (y - top - 12) * 0.9; if (Math.abs(x) > ww) continue; B2.set(cx + x, y, pick(coat, 0.5 - x / 40, cx + x, y)); }
        for (let y = -8; y <= 8; y++) for (let x = -7; x <= 7; x++) if (x * x / 49 + y * y / 64 <= 1) B2.set(cx + x, top + 6 + y, pick(hairC, 0.5 - x / 20 - y / 30 + (((x + y) & 3) === 0 ? 0.1 : 0), cx + x, y)); } A.crowd = B2.canvas(); }); }
    A.konf = pts(61, 46, R => [120 + R() * 80, (R() - 0.5) * 90, 40 + R() * 50, R() * 6.28, ['#f0cc70', '#c05048', '#fff6dc', '#7aa8d8', '#9cc060'][R() * 5 | 0]]); }
  const CUT = 1.15;
  const s3 = { d: 4.0, draw(t) { const pan = lerp(0, -10, ss(0, 4, t)); blit(A.e0, pan - 10 + 10, 0);
    dynStart(); const ox = 10;
    // Drehtür: 4 Flügel aus Glas mit Messingkante, drehen sich nach dem Schnitt
    const ang = t < CUT + 0.6 ? 0.3 : 0.3 + (t - CUT - 0.6) * 2.2, cxd = 160 + ox, r = 32; const wings = [0, 1, 2, 3].map(i => { const a = ang + i * Math.PI / 2; return { x: cxd + Math.cos(a) * r, z: Math.sin(a) }; }).sort((a, b) => a.z - b.z);
    for (const wg of wings) { const x0 = Math.min(cxd, wg.x), w = Math.abs(wg.x - cxd); dr(x0, 56, Math.max(1, w), 86, wg.z > 0 ? '#fff0d0' : '#ffd890', 0.16 + 0.1 * (1 - Math.abs(wg.z))); dr(wg.x - 1, 54, 2, 90, '#d4a444', 0.95); dr(wg.x - 1, 54, 1, 90, '#fff0b0', 0.8); }
    dr(cxd - 1, 52, 2, 94, '#a87a28');
    // Gäste kommen von rechts zur Tür und verschwinden darin
    const g1 = t - CUT - 0.5, g2 = t - CUT - 1.1;
    const guest = (fr, tt, y, sp) => { if (tt < 0) return; const x = 340 - tt * sp; if (x < cxd - 10) return; const a = x < cxd + 18 ? cl((x - cxd + 10) / 28, 0, 1) : 1; dimg(fr[(tt * 6 | 0) % 2 ? 0 : 2], x - fr[0].width / 2, y - fr[0].height + 1, a); };
    guest(A.gast, g1, 147, 62); guest(A.gast2, g2, 148, 58);
    // Portier rechts neben der Tür, winkt
    dimg(A.portier, 222 + ox - A.portier.width / 2 + 16, 147 - A.portier.height + 1);
    // Band (rot, durchhängend) – nach dem Schnitt fallen beide Hälften
    const bandY = x => 114 + Math.sin((x - 104) / 112 * Math.PI) * 6, cutX = 150;
    if (t < CUT) { for (let x = 104; x <= 216; x++) { dr(x + ox, bandY(x), 1, 2, '#c02a30'); dp(x + ox, bandY(x), '#e85048'); } for (const [i, j] of [[-3, -2], [-2, -1], [2, -1], [3, -2], [-1, 1], [1, 1], [-2, 3], [2, 3]]) dp(cutX + ox + i + 26, bandY(cutX + 26) + j, '#e85048'); dr(cutX + ox + 25, bandY(cutX + 26) - 1, 3, 3, '#a01a20'); }
    else { const k = ss(0, 0.7, t - CUT); for (const [piv, cut0] of [[104, cutX + 26], [216, cutX + 26]]) { const ex = lerp(cut0, piv + (piv < 160 ? 4 : -4), k), ey = lerp(bandY(cut0), 145, k), n = 40; for (let q = 0; q <= n; q++) { const u = q / n, x = lerp(piv, ex, u), sag = Math.sin(u * Math.PI) * 6 * (1 - k), y = lerp(114, ey, u * u * (0.3 + 0.7 * k) + u * (1 - (0.3 + 0.7 * k))) + sag; dr(x + ox, y, 1, 2, '#c02a30'); dp(x + ox, y, '#e85048'); } } }
    // Rosie mit großer Schere
    const rx = 124 + ox - 14, ry = 147 - A.rosie.height + 1; dimg(A.rosie, rx, ry); const sx = rx + A.rosie.width / 2 + 14, sy = 112, op = t < CUT ? 0.5 + 0.5 * Math.sin(t * 5) : 0.1; for (let k = 0; k < 8; k++) { dp(sx + k, sy - k * op * 0.4, '#d8d8e0'); dp(sx + k, sy + k * op * 0.4, '#a8a8b8'); } dr(sx - 3, sy - 2, 3, 2, '#c02a30'); dr(sx - 3, sy + 1, 3, 2, '#c02a30');
    confetti(A.konf, t, CUT); dynEnd(pan, 0);
    dynStart(); A.gl.forEach(([x, y, rr, c, a, fl], i) => dglow(x + 10, y, rr, c, a * (fl ? flick(t, i) : 1), 1.6)); dynEnd(pan, 0, 'screen');
    const bob = k => Math.max(0, Math.sin(t * 9 + k)) * (t > CUT ? 2 : 0.4); blit(A.crowd, pan * 1.8 - 20, 140 - bob(0)); vignette(0.5); } };
  // ===== 4 Schlussbild: das Grand am Abend über dem See, Licht in Zimmer 13 =====
  { const B = new Buf(W + 20, H); skyFill(J, B, SKYD, 170, H, -0.05); J.push(() => { A.f0st = starsInto(B, 77, 40, 50, true); A.f0 = B.canvas(); }); }
  { const B = new Buf(W + 28, H); J.push(() => { farHills(B, 92, 6, HILLD, 9, 36); A.f1 = B.canvas(); }); }
  { const B = new Buf(W + 40, H), o = 20, yb = 136; A.gl = A.gl || []; const AF = { gl: [] };
    grandFassade(J, B, o, yb, { ruin: false, lit: true, A: AF });
    J.push(() => { for (let x = 0; x < B.w; x++) { for (let y = yb; y < yb + 4; y++) B.set(x, y, pick(GRASSD, 0.4 - (y - yb) / 10, x, y)); }
      for (let y = yb + 4; y < H; y++) for (let x = 0; x < B.w; x++) { const sy = 2 * (yb + 4) - y - 2, wob = Math.round(Math.sin(y * 0.9 + x * 0.05) * 1.5), c = B.get(x + wob, sy); let base = pick(LAKE, 0.4 - (y - yb) / 120 + (Math.sin(x * 0.2 + y * 1.3) > 0.9 ? 0.25 : 0), x, y); B.set(x, y, base); if (c && (y & 1) === 0) B.set(x, y, [c[0] * 0.55, c[1] * 0.55, c[2] * 0.7], 0.75); else if (c) B.set(x, y, [c[0] * 0.45, c[1] * 0.45, c[2] * 0.6], 0.5); } });
    J.push(() => { A.f2 = B.canvas(); A.fgl = AF.gl; A.fz13 = AF.zi13; A.fsign = AF.sign; }); }
  { const B = new Buf(W + 60, H); J.push(() => { const R = rng(17), sp = P('#06080c #0c1014 #12181c #1a2226 #243034'); for (const [cx0, n] of [[14, 16], [70, 6], [300, 9], [352, 14]]) for (let k = 0; k < n; k++) { const x0 = cx0 + (R() - 0.5) * 30, hh = 14 + R() * 26, bend = (R() - 0.5) * 8; for (let j = 0; j < hh; j++) { const u = j / hh, x = x0 + bend * u * u; B.set(x, H - 1 - j, pick(sp, 0.15 + u * 0.5, x, j)); } if (R() < 0.45) for (let j = 0; j < 6; j++) { B.set(x0 + bend - 1, H - hh - j, hex('#2a1a12')); B.set(x0 + bend, H - hh - j, hex('#3e2618')); } } A.f3 = B.canvas(); }); }
  const s4 = { d: 4.4, draw(t) { const pan = Math.sin((t / 4.4) * Math.PI * 0.5), p0 = -10 + pan * 2, p1 = -14 + pan * 3, p2 = -20 + pan * 6, p3 = -30 + pan * 12;
    blit(A.f0, p0, 0); dynStart(); for (const [x, y, ph] of A.f0st) dp(x, y, '#f0ecff', 0.35 + 0.5 * Math.max(0, Math.sin(t * 2.3 + ph * 3))); dglow(270, 150, 110, '#ff9050', 0.4, 1.5); dynEnd(p0, 0, 'screen');
    blit(A.f1, p1, 0); fogBand(FOG1, 80, 6, t, 0.28, p1); blit(A.f2, p2, 0);
    dynStart(); A.fgl.forEach(([x, y, r, c, a, fl], i) => { dglow(x + 20, y, r, c, a * (fl ? flick(t, i) : 1), 1.6); dglow(x + 20, 2 * 140 - y - 2, r * 0.8, c, a * 0.4, 1.8); });
    if (A.fsign) { dglow(A.fsign[0] + 20, A.fsign[1], 40, '#ff9a40', 0.4 * (0.92 + 0.08 * Math.sin(t * 13)), 1.4); }
    // Zimmer 13: ein blasses, kühles Licht wächst langsam – nur angedeutet
    const z = A.fz13, k = ss(1.4, 3.2, t) * (0.85 + 0.15 * Math.sin(t * 2.1)); if (z && k > 0) { dr(z[0] + 20 + 1, z[1] + 1, z[2] - 2, z[3] - 2, '#b8d8e0', 0.5 * k); dglow(z[0] + 20 + z[2] / 2, z[1] + z[3] / 2, 16, '#a8e0d0', 0.5 * k, 1.4); dr(z[0] + 20 + z[2] / 2 + Math.sin(t * 0.9) * 2 - 1, z[1] + 5, 2, z[3] - 6, '#5a7a84', 0.45 * k); }
    dynEnd(p2, 0, 'screen'); fogBand(FOG2, 128, -7, t, 0.3, p2); fogBand(FOGW, 150, 9, t + 1, 0.18, p2); blit(A.f3, p3, 0); vignette(0.5); } };
  return { jobs: J, scenes: [s1, s2, s3, s4], cap: { klein: { de: 'Feierliche Eröffnung', en: 'Grand opening' }, gross: { de: 'The Fogwick Grand', en: 'The Fogwick Grand' } } }; });
// ------------------------------------------------------------------------------------------------------
// RATHAUS (Kapitel 1): Gerüst, Leitern, frischer Senf-Putz → die stehengebliebene Uhr läuft wieder, Tauben fliegen auf →
// Rosie schließt die große Tür auf, Leute kommen → Rathaus im Morgenlicht mit Fahne
// ------------------------------------------------------------------------------------------------------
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
film('rathaus', () => { const J = [], A = { gl: [] }; common(J);
  const SKYM = P('#4a5a8a #6a7aa8 #8a9ac0 #b0b8d0 #d8d0c8 #f0dcb8 #f8e8c8');
  // ===== 1 Gerüst und Leitern, frischer Putz wächst =====
  { const B = new Buf(W + 20, H); skyFill(J, B, SKYM, 170, H); J.push(() => { A.r0 = B.canvas(); }); }
  { const B = new Buf(W + 28, H); J.push(() => { farHills(B, 100, 6, P('#3a4a6a #4a5a7a #5a6a88 #6e7c96 #8290a8'), 2, 40); A.r1 = B.canvas(); }); }
  { const B = new Buf(W + 40, H), o = 20, yb = 158; rathausFassade(J, B, o, yb, { alt: true, A: { gl: [] } });
    J.push(() => { for (let x = 0; x < B.w; x++) for (let y = yb; y < H; y++) { const row = Math.floor((y - yb) / 4), jx = (x + row * 3) % 8; B.set(x, y, pick(STONE, 0.45 + (y - yb) / 90 + ((y - yb) % 4 === 0 || jx === 0 ? -0.2 : 0) + (N1(x * 0.3, y * 0.3) - 0.5) * 0.15, x, y)); }
      geruest(B, o + 46, o + 132, yb, [yb - 40, yb - 72]);
      // Leiter rechts
      for (let j = 0; j < 70; j++) { B.set(o + 224, yb - j, pick(WOOD, 0.6, 0, j)); B.set(o + 236, yb - j, pick(WOOD, 0.4, 0, j)); if (j % 7 === 3) for (let i = 225; i < 236; i++) B.set(o + i, yb - j, pick(WOOD, 0.7, i, j)); } });
    J.push(() => { A.r2 = B.canvas(); });
    const B2 = new Buf(W + 40, H); rathausFassade(J, B2, o, yb, { alt: false, A: { gl: [] } }); J.push(() => { A.r2b = B2.canvas(); }); }
  A.maler = [0, 1].map(k => () => figur({ h: 26, top: '#e6dabc #f4ecd8 #ffffff #ffffff', bot: '#3a4a6a #4e6a92 #6a8ab2', hs: 'kappe', hutF: '#c8c0a8 #e8e0c8 #ffffff', arm: k ? 'hoch' : 'vor', dir: -1 }));
  A.dach = [0, 1].map(k => () => figur({ h: 24, top: '#6a2a10 #9a4a1a #c06a28 #e08a40', bot: '#22303e #34465a #4a5e74', hs: 'kappe', hutF: '#6a4a10 #c89a2a #f0cc60', arm: k ? 'hoch' : 'vor', dir: 1 }));
  A.rosieK = () => figur({ h: 34, body: 'rund', skin: '#9a6a52 #d09878 #ecbc9c #f8d8bc', hair: '#8a8a94 #b8b8c2 #e4e4ec', hs: 'dutt', top: '#5a4a72 #7a6a98 #9a8abc #b8aad4', top2: '#c8bca8 #e8dcc8 #f8f0e0', kette: 1, rock: '#3a0a14 #5e1e26 #7a2a30', glasses: '#d4a444', arm: 'vor', dir: 1 });
  J.push(() => { A.maler = A.maler.map(f => f()); A.dach = A.dach.map(f => f()); A.rosieK = A.rosieK(); });
  A.dust = pts(32, 12, R => [60 + R() * 230, 50 + R() * 90, R() * 6.28, R() * 0.6 + 0.4]);
  const s1 = { d: 3.7, draw(t) { const pan = Math.sin((t / 3.7 - 0.5) * Math.PI), p0 = -10 - pan * 1.2, p1 = -14 - pan * 2.6, p2 = -20 - pan * 5;
    blit(A.r0, p0, 0); dynStart(); dglow(60, 40, 90, '#fff0c8', 0.35, 1.5); dynEnd(p0, 0, 'screen'); blit(A.r1, p1, 0); fogBand(FOG2, 88, 5, t, 0.25, p1); blit(A.r2, p2, 0);
    // frischer Senf-Putz wächst von links (Maler auf dem Gerüst) und rechts (Leiter)
    const yb = 158, fw = Math.round(ss(0.15, 3.4, t) * 80); if (fw > 0) X.drawImage(A.r2b, 20 + 48, yb - 96, fw, 58, Math.round((p2 + 20 + 48) * S), Math.round((yb - 96) * S), fw * S, 58 * S);
    const fw2 = Math.round(ss(0.4, 3.5, t) * 40); if (fw2 > 0) X.drawImage(A.r2b, 20 + 258, yb - 96, fw2, 58, Math.round((p2 + 20 + 258) * S), Math.round((yb - 96) * S), fw2 * S, 58 * S);
    dynStart(); const pa = (t * 1.8) % 1 < 0.5 ? 1 : 0, mx = 48 + 20 + fw - 6; dimg(A.maler[pa], mx, yb - 72 - 27); dr(mx + 13, yb - 72 - 22 - (pa ? 6 : 0), 2, 3, '#e6c468');
    const pb = (t * 1.6 + 0.3) % 1 < 0.5 ? 1 : 0; dimg(A.maler[pb], 20 + 230, yb - 50 - 27);
    const hit = (t * 2.4) % 1 < 0.5 ? 1 : 0; dimg(A.dach[hit], 20 + 214, yb - 96 - 26); puff(20 + 230, yb - 96 - 20, ((t * 2.4) % 1) - 0.05, '#c8a088', 5);
    dimg(A.rosieK, 20 + 18, yb - A.rosieK.height + 1); // Rosie mit der Keksdose
    const kx = 20 + 18 + A.rosieK.width / 2 + 8, ky = yb - 20; dr(kx, ky, 9, 6, '#3a6a9a'); dr(kx, ky, 9, 1, '#f0cc70'); dr(kx + 1, ky + 2, 7, 2, '#6a9ac8'); dr(kx + 3, ky - 1, 3, 1, '#d4a444');
    motes(A.dust, t, '#fff0d0', 0.45); dynEnd(p2, 0); fogBand(FOGW, 146, -6, t, 0.16, p2); vignette(0.45); } };
  // ===== 2 die Uhr läuft wieder, Tauben fliegen auf =====
  { const B = new Buf(W + 16, H), e = 8, cx = 160 + e, cy = 92, R0 = 56;
    J.push(() => { for (let y = 0; y < H; y++) for (let x = 0; x < B.w; x++) { let v = 0.6 + (N2(x * 0.25, y * 0.25) - 0.5) * 0.14 - Math.abs(x - cx) / 900; if (y < 12) { B.set(x, y, pick(KUPFERN, 0.45 - y / 40 + ((y % 3) === 0 ? -0.15 : 0), x, y)); continue; } if (y < 16) { B.set(x, y, pick(WEISS, 0.9 - (y - 12) * 0.15, x, y)); continue; } if (x < e + 40 || x > B.w - e - 40) v = (Math.floor(y / 14) % 2) ? 0.92 : 0.78; B.set(x, y, pick(x < e + 40 || x > B.w - e - 40 ? WEISS : SENF, v, x, y)); } });
    J.push(() => { for (let y = -R0 - 6; y <= R0 + 6; y++) for (let x = -R0 - 6; x <= R0 + 6; x++) { const d = Math.hypot(x, y); if (d > R0 + 6) continue; let c;
        if (d > R0) c = pick(BRASS, 0.7 - (x + y) / (R0 * 4) + (d > R0 + 4 ? -0.3 : 0), x, y); else c = pick(P('#b8ae94 #d8d0b8 #ece4cc #fbf6e6 #ffffff'), 0.65 - (x + y) / (R0 * 5) + (N1(x * 0.2, y * 0.2) - 0.5) * 0.1 - (d > R0 - 3 ? 0.2 : 0), x, y); B.set(cx + x, cy + y, c); }
      const RN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']; for (let k = 0; k < 60; k++) { const a = k / 60 * 6.283 - 1.5708, r1 = R0 - 4, r2 = k % 5 ? R0 - 6 : R0 - 10; for (let r = r2; r <= r1; r += 0.5) B.set(cx + Math.cos(a) * r, cy + Math.sin(a) * r, hex(k % 5 ? '#6a5a50' : '#1e1418')); }
      for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283 - 1.5708, tx2 = cx + Math.cos(a) * (R0 - 18), ty2 = cy + Math.sin(a) * (R0 - 18); const s = k === 0 ? 'XII' : k === 3 ? 'III' : k === 6 ? 'VI' : k === 9 ? 'IX' : ''; if (s) { const ww = s.length * 4; for (let q = 0; q < s.length; q++) { const ch = s[q], g = ch === 'I' ? ['#', '#', '#', '#', '#'] : ch === 'V' ? ['# #', '# #', '# #', '# #', ' # '] : ['# #', '# #', ' # ', '# #', '# #']; g.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') { B.set(tx2 - ww / 2 + q * 4 + i, ty2 - 5 + j * 2, hex('#1e1418')); B.set(tx2 - ww / 2 + q * 4 + i, ty2 - 4 + j * 2, hex('#1e1418')); } }); } } else { B.rect(tx2 - 1, ty2 - 1, 2, 2, hex('#1e1418')); } }
      // Gesims unter der Uhr (Taubenbrett)
      for (let x = e + 40; x < B.w - e - 40; x++) for (let j = 0; j < 5; j++) B.set(x, 158 + j, pick(WEISS, 0.95 - j * 0.15, x, j)); A.u0 = B.canvas(); });
    A.uc = [cx - e, cy, R0];
    A.taube = [0, 1, 2].map(k => { const b = new Buf(12, 9); const body = P('#3a3a48 #5a5a6a #7a7a8e #9a9ab0'); for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) if (((x - 4) / 4) ** 2 + ((y - 2.5) / 2.6) ** 2 <= 1) b.set(x + 2, y + 3, pick(body, 0.6 - y / 10, x, y)); b.set(9, 3, hex('#5a5a6a')); b.set(10, 3, hex('#7a7a8e')); b.set(10, 2, hex('#7a7a8e')); b.set(11, 3, hex('#d8a040')); b.set(10, 4, hex('#4a8a6a'));
      if (k === 1) for (let i = 0; i < 6; i++) { b.set(3 + i, 2 - (i > 2 ? 1 : 0), hex('#6a6a80')); b.set(3 + i, 1 - (i > 3 ? 1 : 0), hex('#8a8aa0')); } if (k === 2) for (let i = 0; i < 6; i++) { b.set(3 + i, 7 + (i > 2 ? 1 : 0), hex('#6a6a80')); } return b; });
    J.push(() => { A.taube = A.taube.map(b => b.canvas()); }); A.tb = pts(15, 5, R => [70 + R() * 180, R() * 6.28, 0.6 + R() * 0.6]); }
  const s2 = { d: 3.5, draw(t) { const pan = lerp(-2, -6, ss(0, 3.5, t)), py = lerp(0, -3, ss(0, 3.5, t)); blit(A.u0, pan, py);
    dynStart(); const [cx, cy, R0] = A.uc, run = ss(0.7, 1.0, t), ang = t < 0.7 ? 0 : (t - 0.7) * 2.6 + Math.sin(t * 20) * 0.02 * (1 - run);
    // Zeiger: stand 11:55 – läuft nach dem Ruck weiter (Minutenzeiger dreht sichtbar)
    const hand = (a, len, wd, c) => { for (let r = -4; r <= len; r += 0.5) for (let q = -wd; q <= wd; q++) dp(cx + 8 + Math.cos(a) * r - Math.sin(a) * q * 0.5, cy + Math.sin(a) * r + Math.cos(a) * q * 0.5, c); };
    const mA = -1.5708 - 5 / 60 * 6.283 + ang, hA = -1.5708 - 0.2 / 12 * 6.283 + ang / 12; hand(hA, R0 * 0.5, 2, '#1e1418'); hand(mA, R0 * 0.8, 1, '#1e1418'); dr(cx + 8 - 2, cy - 2, 4, 4, '#d4a444'); dp(cx + 8, cy, '#fff0b0');
    // Ruck: Staub springt vom Zifferblatt
    if (t > 0.7) for (let k = 0; k < 14; k++) { const a = k * 2.4, r = R0 * 0.6 + (t - 0.7) * 30, al = 1 - (t - 0.7) / 0.8; if (al > 0) dp(cx + 8 + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8 + (t - 0.7) * 20, '#e8dcc0', al * 0.7); }
    // Tauben: sitzen, schrecken beim Ruck auf und fliegen davon
    A.tb.forEach(([x, ph, sp], i) => { const k = t - 0.75 - i * 0.06; if (k <= 0) { dimg(A.taube[0], x + 8, 150); return; } const fr = ((k * 14 + i) | 0) % 2 ? 1 : 2; dimg(A.taube[fr], x + 8 + k * 60 * sp * (i % 2 ? 1 : -0.6), 150 - k * 70 * sp - k * k * 20); });
    dynEnd(pan, py); dynStart(); dglow(20, 10, 120, '#fff0c8', 0.3, 1.4); dynEnd(0, 0, 'screen'); vignette(0.5); } };
  // ===== 3 Rosie schließt die große Tür auf, Leute kommen =====
  { const B = new Buf(W + 20, H), e = 10;
    fillJobs(J, B, (x, y) => { if (y >= 150) { const row = Math.floor((y - 150) / 5), jx = (x + row * 4) % 10; return pick(STONE, 0.45 + (y - 150) / 70 + ((y - 150) % 5 === 0 || jx === 0 ? -0.2 : 0), x, y); } if (y >= 60) { const row = Math.floor((y - 60) / 9), off = (row % 2) * 12, jx = (x + off) % 24; return pick(STONE, 0.62 + (N2(x * 0.4, y * 0.4) - 0.5) * 0.15 + ((y - 60) % 9 === 8 || jx === 0 ? -0.35 : 0), x, y); } return pick(SENF, 0.62 + (N2(x * 0.3, y * 0.3) - 0.5) * 0.12, x, y); }, 0, H, 30);
    J.push(() => { for (let x = 0; x < B.w; x++) for (let j = 0; j < 5; j++) B.set(x, 56 + j, pick(WEISS, 0.95 - j * 0.15, x, j));
      // Säulen und Bogen um die Tür
      for (const s of [-1, 1]) for (let y = 30; y < 150; y++) for (let i = -6; i <= 6; i++) B.set(e + 160 + s * 52 + i, y, pick(WEISS, 0.8 - i / 16 + ((i + 6) % 4 === 0 ? -0.1 : 0), i, y));
      for (let a = 0; a <= 180; a++) { const r0 = 44, rad = a * Math.PI / 180; for (let w = 0; w < 6; w++) B.set(e + 160 + Math.cos(rad) * (r0 + w), 76 - Math.sin(rad) * (r0 + w) * 0.9, pick(WEISS, 0.85 - w * 0.08, a, w)); }
      // Halle hinter der Tür (warm)
      shade(B, e + 116, 40, 88, 110, P('#4a2410 #7a4018 #b06a28 #e0a048 #ffd890'), (u, v, x, y) => { if (v < 38 && Math.hypot(u - 44, (38 - v) / 0.9) > 44) return null; return 0.55 - v / 400 + (N1(u * 0.1, v * 0.1) - 0.5) * 0.1 - Math.abs(u - 44) / 200; });
      for (let j = 0; j < 4; j++) for (let i = -10; i <= 10; i++) B.set(e + 160 + i, 98 + j, pick(P('#6a2a10 #9a4a1a #c06a28'), 0.5, i, j)); // Teppich-Ende
      for (let k = -1; k <= 1; k++) { for (let j = 0; j < 30; j++) B.set(e + 160 + k * 26, 58 + j, pick(WOOD, 0.6, 0, j)); } A.gl.push([160, 80, 46, '#ffc070', 0.45, 1]);
      // Treppe
      for (let s = 0; s < 3; s++) for (let x = e + 104 - s * 6; x < e + 216 + s * 6; x++) for (let j = 0; j < 4; j++) B.set(x, 150 + s * 4 + j - 4, pick(STONE, 0.8 - j * 0.15, x, j));
      A.t0 = B.canvas(); });
    // Türflügel (Holz, Rundbogen-Hälften), als eigene Bilder
    for (const s of [0, 1]) { const b = new Buf(44, 110); J.push(() => { shade(b, 0, 0, 44, 110, P('#1e0e06 #3a200e #5a3416 #7a4a22 #9a6230'), (u, v, x, y) => { const uu = s ? u : 43 - u; if (v < 38 && Math.hypot(uu, (38 - v) / 0.9) > 44) return null; let k = 0.5 - (u === 0 || u === 43 ? 0.25 : 0) + ((u % 11 === 0) ? -0.2 : 0) + (N2(x * 0.5, y * 0.15) - 0.5) * 0.25; if ((v > 48 && v < 52) || (v > 90 && v < 94)) k += 0.15; return k; });
        for (const [yy] of [[50], [92]]) for (let i = 2; i < 42; i++) b.set(i, yy, hex('#2a1a10')); b.set(s ? 4 : 39, 70, hex('#f0cc70')); b.set(s ? 4 : 39, 71, hex('#a87a28')); A['fl' + s] = b.canvas(); }); }
    A.rosieS = () => figur({ h: 52, body: 'rund', skin: '#9a6a52 #d09878 #ecbc9c #f8d8bc', hair: '#8a8a94 #b8b8c2 #e4e4ec', hs: 'dutt', top: '#5a4a72 #7a6a98 #9a8abc #b8aad4', top2: '#c8bca8 #e8dcc8 #f8f0e0', kette: 1, rock: '#3a0a14 #5e1e26 #7a2a30', glasses: '#d4a444', arm: 'vor', dir: 1 });
    A.leute = [['#6a3a1a #9a5a2a #c07a3a #e0a060', 'kurz', '#1a1210 #2a1a14 #3a2a1e', null, 46], ['#2a5a3a #3a7a4e #5a9a6a #7aba8a', 'zopf', '#8a5a10 #c08a2a #e8b84a', '#3a2a4a #5a4a6a #7a6a8a', 42], ['#7a2a3a #9a3a4a #c05a68 #e07a88', 'kurz', '#5a5a62 #8a8a92 #b8b8c0', null, 48]].map(([tp, hs, hr, rock, h], i) => [0, 1, 2].map(k => () => figur({ h, top: tp, hs, hair: hr, rock, bot: '#1a1a26 #2a2a3a #3c3c50', arm: k === 1 ? 'winken' : 'unten', dir: i === 1 ? 1 : -1, step: k })));
    J.push(() => { A.rosieS = A.rosieS(); A.leute = A.leute.map(fs => fs.map(f => f())); }); A.blat = pts(71, 30, R => [100 + R() * 120, (R() - 0.5) * 60, 20 + R() * 40, R() * 6.28, ['#e8384a', '#ffd040', '#fff6dc', '#f08ab0'][R() * 4 | 0]]); }
  const AUF = 1.0;
  const s3 = { d: 3.9, draw(t) { const pan = lerp(0, -8, ss(0, 3.9, t)); blit(A.t0, pan, 0); const ox = 10;
    dynStart(); const k = ss(AUF, AUF + 1.0, t), w = Math.round(44 * (1 - k * 0.82)); if (w > 0) { dimg(A.fl0, 116 + ox, 40, 1, 0, 0, Math.max(1, w), 110); const sx2 = 204 + ox - w; dg.drawImage(A.fl1, 44 - w, 0, w, 110, sx2 + 20, 60, w, 110); }
    // Lichtkeil aus der offenen Tür
    if (k > 0) for (let y = 150; y < 180; y++) { const ww = (88 - 88 * (1 - k)) * (1 + (y - 150) / 40); dr(160 + ox - ww / 2, y, ww, 1, '#ffd890', 0.18 * k); }
    // Leute kommen dazu (links/rechts) und winken
    const L = A.leute; const walk = (fr, x0, x1, t0, y) => { const q = cl((t - t0) / 1.6, 0, 1); if (t < t0) return; const x = lerp(x0, x1, ss(0, 1, q)), f = q < 1 ? fr[((t * 6) | 0) % 2 ? 0 : 2] : fr[(t * 2 | 0) % 2 ? 1 : 0]; dimg(f, x, y - f.height + 1); };
    const nL = (() => { try { return Math.max(1, Math.min(3, window.G && G.S ? G.S.people.filter(q => !q.main).length : 3)); } catch (e) { return 3; } })();   // 29-FIX: nur so viele Leute wie wirklich im Ort wohnen
    walk(L[0], 330, 230, 1.3, 168); if (nL > 1) walk(L[1], -40, 40, 1.5, 172); if (nL > 2) walk(L[2], 350, 262, 1.9, 172);
    // Rosie mit dem großen Schlüssel vor der Tür
    const rx = 92 + ox, ry = 156 - A.rosieS.height + 1; dimg(A.rosieS, rx, ry); const kx = rx + A.rosieS.width / 2 + 14, ky = ry + 26, tw = t < AUF ? Math.sin(t * 8) * 0.5 : 0; dr(kx, ky + tw, 10, 2, '#d4a444'); dr(kx + 8, ky - 2 + tw, 4, 6, '#d4a444'); dr(kx + 9, ky - 1 + tw, 2, 4, '#7a5418'); dr(kx - 2, ky - 1, 3, 4, '#f0cc70');
    confetti(A.blat, t, AUF + 0.6); dynEnd(pan, 0);
    dynStart(); A.gl.forEach(([x, y, r, c, a], i) => dglow(x + 10, y, r, c, a * (0.3 + 0.7 * k) * flick(t, i), 1.6)); dynEnd(pan, 0, 'screen'); vignette(0.45); } };
  // ===== 4 Schlussbild: Rathaus im Morgenlicht, Fahne, Blumen =====
  { const B = new Buf(W + 20, H); skyFill(J, B, SKYM, 200, H, -0.05); J.push(() => { A.q0 = B.canvas(); }); }
  { const B = new Buf(W + 28, H); J.push(() => { farHills(B, 104, 6, P('#3a4a6a #4a5a7a #5a6a88 #6e7c96 #8290a8'), 6, 40); A.q1 = B.canvas(); }); }
  { const B = new Buf(W + 40, H), o = 20, yb = 156, AF = { gl: [] }; rathausFassade(J, B, o, yb, { alt: false, lit: true, blumen: true, A: AF });
    J.push(() => { for (let x = 0; x < B.w; x++) for (let y = yb; y < H; y++) { const row = Math.floor((y - yb) / 4), jx = (x + row * 3) % 8; B.set(x, y, pick(STONE, 0.5 + (y - yb) / 90 + ((y - yb) % 4 === 0 || jx === 0 ? -0.2 : 0) + (N1(x * 0.3, y * 0.3) - 0.5) * 0.15, x, y)); }
      for (const tx3 of [o + 14, o + 300]) { for (let j = 0; j < 40; j++) for (let i = -2; i <= 2; i++) B.set(tx3 + i, yb + 6 - j, pick(P('#1a120e #2e2018 #42302a'), 0.5 - i / 6, i, j)); clump(B, tx3, yb - 46, 20, { seed: tx3, pal: P('#1a3018 #24461e #326026 #44802e #62a03a #8ac050') }); }
      A.q2 = B.canvas(); A.qgl = AF.gl; A.quhr = AF.uhr; A.qsp = AF.spitze; }); }
  A.vogel = pts(9, 6, R => [R() * 320, 20 + R() * 40, R() * 6.28, 0.6 + R() * 0.6]);
  A.leuteF = pts(23, 7, R => [30 + R() * 260, R() * 6.28, R() < 0.5 ? -1 : 1, R() * 3 | 0]);
  J.push(() => { A.mini = [['#6a3a1a #9a5a2a #c07a3a #e0a060', 'kurz'], ['#2a5a3a #3a7a4e #5a9a6a #7aba8a', 'zopf'], ['#7a2a3a #9a3a4a #c05a68 #e07a88', 'dutt'], ['#2a3a6a #3a4e8a #5a6eaa #7a8eca', 'hut']].map(([tp, hs]) => [0, 2].map(st => figur({ h: 20, top: tp, hs, bot: '#1a1a26 #2a2a3a #3c3c50', step: st, backe: false }))); });
  const s4 = { d: 4.4, draw(t) { const pan = Math.sin((t / 4.4) * Math.PI * 0.5), p0 = -10 + pan * 2, p1 = -14 + pan * 3, p2 = -20 + pan * 6;
    blit(A.q0, p0, 0); dynStart(); dglow(40, 30, 120, '#fff0c8', 0.45, 1.4); A.vogel.forEach(([x, y, ph, sp]) => { const xx = (x + t * 30 * sp) % 340 - 10, yy = y + Math.sin(t * 3 + ph) * 3, f = Math.sin(t * 12 + ph) > 0; dp(xx, yy, '#2a2a3a'); dp(xx - 1, yy - (f ? 1 : -1), '#2a2a3a'); dp(xx + 1, yy - (f ? 1 : -1), '#2a2a3a'); }); dynEnd(p0, 0);
    blit(A.q1, p1, 0); fogBand(FOG2, 92, 5, t, 0.2, p1); blit(A.q2, p2, 0);
    dynStart(); // Fahne auf dem Uhrturm (weht)
    const fx = A.qsp[0] + 20, fy = A.qsp[1] - 22; for (let j = 0; j < 22; j++) dp(fx, fy + j, '#3a2a20'); for (let i = 1; i < 22; i++) { const wv = Math.sin(t * 6 - i * 0.45) * (i / 22) * 2.5; for (let j = 0; j < 12; j++) dp(fx + i, fy + j + wv, j < 4 ? '#3a7a64' : j < 8 ? '#f4ecd8' : '#d8b04a', 1); }
    // Leute auf dem Platz
    A.leuteF.forEach(([x, ph, d, k]) => { const xx = x + Math.sin(t * 0.8 + ph) * 12 * d, fr = A.mini[k][((t * 5 + ph) | 0) % 2]; dimg(fr, xx, 176 - fr.height); });
    dynEnd(p2, 0); dynStart(); A.qgl.forEach(([x, y, r, c, a], i) => dglow(x + 20, y, r, c, a * 0.5 * flick(t, i), 1.6)); dynEnd(p2, 0, 'screen'); vignette(0.4); } };
  return { jobs: J, scenes: [s1, s2, s3, s4], cap: { klein: { de: 'Wieder geöffnet', en: 'Open again' }, gross: { de: 'Rathaus Fogwick', en: 'Fogwick Town Hall' } } }; });
// ------------------------------------------------------------------------------------------------------
// STERNWARTE (Kapitel 2): Laternen am Hügel, Rosie öffnet die Tür → Tuch fällt vom Fernrohr → Kuppelspalt öffnet sich zu den Sternen →
// die Signallampe brennt wieder, ihr Licht reicht über den Nebel bis zum alten Bahnsteig
// ------------------------------------------------------------------------------------------------------
const STEIN = P('#141420 #1e1e2c #2a2a3a #3a3a4c #4e4e62 #66667a'), VERD = P('#0e2420 #163630 #204a40 #2f6a5c #4a8a76 #74ae96'), EFEU = P('#0c1810 #142616 #1e381e #2a4c26 #3a6430');
function sternTurm(J, B, cx, yb, o) { const A = o.A, R0 = 27, th = 66, r = 29;
  J.push(() => { for (let y = yb - th; y < yb; y++) for (let x = -R0; x <= R0; x++) { const u = x / R0, n = Math.sqrt(1 - u * u), row = Math.floor((y - yb) / 6), bx = Math.floor((Math.asin(u) * 30 + (row % 2) * 4) / 8); let v = 0.2 + (n * 0.5 + (-u) * 0.25) * 0.9 + (N2(bx * 3.1, row * 1.7) - 0.5) * 0.18; if (((y - yb) % 6 + 6) % 6 === 0 || Math.abs(((Math.asin(u) * 30 + (row % 2) * 4) % 8 + 8) % 8) < 0.6) v -= 0.18;
      if (o.mond) v += 0.05; B.set(cx + x, y, pick(STEIN, v, cx + x, y)); }
    // Gesims (creme) und Nietenband
    for (let x = -R0 - 3; x <= R0 + 3; x++) for (let j = 0; j < 4; j++) B.set(cx + x, yb - th - j, pick(CREAM, 0.75 - x / (R0 * 3) - j * 0.12, x, j));
    // Kuppel (Halbkugel, Grünspan)
    for (let y = -r; y <= 0; y++) for (let x = -r; x <= r; x++) { const d = (x * x + y * y) / (r * r); if (d > 1) continue; const nz = Math.sqrt(1 - d); let v = 0.3 + nz * 0.35 + (-x / r) * 0.2 + (-y / r) * 0.1 + (N3(x * 0.3, y * 0.3) - 0.5) * 0.12; if (Math.abs(Math.asin(x / r / Math.sqrt(1 - (y / r) ** 2 || 1e-6))) % 0.5 < 0.04) v -= 0.12; B.set(cx + x, yb - th - 4 + y, pick(VERD, v, x, y)); }
    for (let x = -r; x <= r; x += 3) B.set(cx + x, yb - th - 5, hex('#c8e0d0'));
    // Spalt (geschlossen: dunkler Streifen mit Klappe)
    for (let y = -r + 2; y <= -2; y++) for (let x = -4; x <= 4; x++) B.set(cx + x, yb - th - 4 + y, pick(VERD, Math.abs(x) > 3 ? 0.15 : 0.45 - x / 20, x, y));
    A.kuppel = [cx, yb - th - 4, r];
    // Schlitzfenster
    for (const sx of [-17, 14]) for (let j = 0; j < 12; j++) for (let i = 0; i < 4; i++) B.set(cx + sx + i, yb - 34 + j, hex(o.licht ? (j < 3 ? '#fff0c0' : '#ffd27a') : '#1c2630'));
    if (o.licht) for (const sx of [-15, 16]) A.gl.push([cx + sx, yb - 28, 16, '#ffb860', 0.45, 1]);
    // Signallampe (Linse mit Messingring)
    const lx = cx, ly = yb - 52; A.lampe = [lx, ly]; for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const d = Math.hypot(x, y); if (d > 7) continue; let c; if (d > 5.5) c = pick(BRASS, 0.7 - (x + y) / 20, x, y); else if (o.licht) c = hex(d < 2 ? '#ffffff' : d > 3.5 && d < 4.3 ? '#ffd070' : '#fff2c0'); else c = hex(d < 2 ? '#aab8be' : d > 3.5 && d < 4.3 ? '#56636a' : '#7d8a90'); B.set(lx + x, ly + y, c); } if (!o.licht) B.set(lx - 2, ly - 2, hex('#e8f4ff'));
    // Efeu unten (solange verlassen)
    if (o.efeu) for (let y = yb - 48; y < yb; y++) for (let x = -R0; x <= R0; x++) { const n = N1(x * 0.25 + 9, y * 0.2) + (yb - y) / 90; if (n < 0.75) continue; B.set(cx + x, y, pick(EFEU, 0.3 + N3(x * 0.6, y * 0.6) * 0.6 - x / (R0 * 3), x, y)); }
    // Anbau rechts mit Tür und Messingtafel
    const ax = cx + R0 - 2, aw = 40, ah = 34; shade(B, ax, yb - ah, aw, ah, STEIN, (u, v, x, y) => 0.35 + (v % 6 === 0 ? -0.15 : 0) - u / 160 + (N2(x * 0.4, y * 0.4) - 0.5) * 0.15); for (let j = 0; j < 8; j++) for (let x = ax - 2; x <= ax + aw + 2 - j; x++) B.set(x, yb - ah - j, pick(VERD, 0.35 + ((j % 3) === 0 ? -0.1 : 0), x, j));
    const tx = ax + 16; A.tuer = [tx, yb - 22]; shade(B, tx, yb - 22, 12, 22, o.offen ? P('#6a3a1a #a86a2a #e8a850 #ffd890') : WOOD, (u, v) => 0.5 - (u === 0 || u === 11 ? 0.3 : 0) + (v === 8 ? -0.2 : 0)); for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) B.set(ax + 6 + x, yb - 16 + y, hex(x || y ? '#a87a28' : '#fff0b0'));
  }); }
film('sternwarte', () => { const J = [], A = { gl: [] }; common(J);
  // ===== 1 Laternen am Hügel, die Tür geht auf =====
  { const B = new Buf(W + 20, H); skyFill(J, B, SKY, 130, H); J.push(() => { A.st0 = starsInto(B, 12, 70, 110, true); A.s0 = B.canvas(); }); }
  { const B = new Buf(W + 28, H); J.push(() => { farHills(B, 110, 5, HILL, 3, 30); A.s1 = B.canvas(); }); }
  { const B = new Buf(W + 40, H), o = 20, A1 = { gl: [] };
    J.push(() => { for (let x = 0; x < B.w; x++) { const gy = 146 - Math.cos((x - o - 170) / 160 * 1.4) * 22; for (let y = gy | 0; y < H; y++) B.set(x, y, pick(GRASS, 0.2 + (y - gy) / 140 + (N1(x * 0.15, y * 0.3) - 0.5) * 0.3 + (y - gy < 2 ? 0.25 : 0), x, y)); }
      // Weg den Hügel hinauf (Serpentine)
      for (let y = 126; y < H; y++) { const px = o + 170 + Math.sin(y * 0.06) * 30 * (y - 126) / 54 + (y - 126) * 0.4, ww = 3 + (y - 126) / 7; for (let x = -ww; x <= ww; x++) B.set(px + x, y, pick(DIRT, 0.45 + (N2(x, y) - 0.5) * 0.3 - Math.abs(x) / ww * 0.15, px + x, y)); } });
    sternTurm(J, B, o + 170, 130, { A: A1, efeu: true });
    J.push(() => { A.s2 = B.canvas(); A.s1tuer = A1.tuer; A.s1lampe = A1.lampe; }); }
  J.push(() => { A.lat = [0, 2].map(st => figur({ h: 20, top: '#2a2a40 #3a3a58 #4a4a70 #5a5a88', bot: '#14141e #1e1e2a #2a2a38', hs: 'kurz', arm: 'vor', dir: 1, step: st, backe: false })); A.latR = figur({ h: 22, body: 'rund', hair: '#8a8a94 #b8b8c2 #e4e4ec', hs: 'dutt', top: '#4a3a62 #6a5a88 #8a7aac #a89ac4', rock: '#3a0a14 #5e1e26 #7a2a30', glasses: '#d4a444', arm: 'vor', dir: 1, backe: false }); });
  const s1 = { d: 3.7, draw(t) { const pan = Math.sin((t / 3.7 - 0.5) * Math.PI), p0 = -10 - pan * 1.2, p1 = -14 - pan * 2.6, p2 = -20 - pan * 5;
    blit(A.s0, p0, 0); dynStart(); for (const [x, y, ph] of A.st0) dp(x, y, '#e8e4ff', 0.45 + 0.55 * Math.max(0, Math.sin(t * 2.3 + ph * 3))); dynEnd(p0, 0, 'screen'); blit(A.s1, p1, 0); fogBand(FOG1, 104, 6, t, 0.35, p1); blit(A.s2, p2, 0);
    dynStart(); const [tx, ty] = A.s1tuer, op = ss(1.6, 2.4, t); if (op > 0) { dr(tx, ty, 12, 22, '#ffd890', op); dr(tx + 12 - 12 * (1 - op), ty, Math.max(1, Math.round(3 * (1 - op))), 22, '#3a2414'); for (let y = 0; y < 22; y++) dr(tx + 12, ty + y, Math.round(op * (10 + y)), 1, '#ffd890', 0.12 * op); }
    // drei Laternen den Weg hinauf; Rosie oben an der Tür
    const path = q => { const y = lerp(184, 134, q); return [20 + 170 + Math.sin(y * 0.06) * 30 * (y - 126) / 54 + (y - 126) * 0.4, y]; };
    [0, 0.18, 0.34].forEach((d, i) => { const q = cl(t / 3.6 * 0.75 + 0.15 - d, 0, 0.9), [x, y] = path(q), s = 0.7 + (y - 100) / 120, fr = A.lat[((t * 5 + i) | 0) % 2], hx = x + 5, hy = y - fr.height * 0.42; dimg(fr, x - fr.width / 2, y - fr.height); dglow(hx, hy, Math.round(10 * s), '#ffb050', 0.7 * flick(t, i), 1.3); dr(hx - 1, hy - 1, 2, 3, '#ffe9a0'); });
    dimg(A.latR, tx - 16 - 20 + 20, ty + 22 - A.latR.height); dglow(tx - 16 + 13, ty + 22 - A.latR.height + 12, 12, '#ffb050', 0.75 * flick(t, 5), 1.3);
    dynEnd(p2, 0); dynStart(); if (op > 0) dglow(tx + 6 + p2 - p2, ty + 10, 40, '#ffc070', 0.4 * op, 1.4); dynEnd(p2, 0, 'screen'); fogBand(FOG2, 140, -8, t, 0.3, p2); vignette(0.55); } };
  // ===== 2 Das Tuch rutscht vom Fernrohr =====
  { const B = new Buf(W + 16, H), e = 8; fillJobs(J, B, (x, y) => { const xx = x - e - 160, row = Math.floor(y / 9), cur = Math.abs(xx) / 200, bx = Math.floor((xx * (1 + cur) + (row % 2) * 10) / 20); let v = 0.32 + (N2(bx * 2.1, row * 1.3) - 0.5) * 0.2 - cur * 0.25 - y / 500; if (y % 9 === 0 || ((xx * (1 + cur) + (row % 2) * 10) % 20 + 20) % 20 < 1) v -= 0.12; if (y > 150) return pick(WOOD, 0.4 + (y - 150) / 80 + (((x / 18) | 0) % 2 ? 0.05 : -0.05) + ((x % 18) === 0 ? -0.2 : 0), x, y); return pick(STEIN, v + 0.12, x, y); }, 0, H, 30);
    J.push(() => { // Sternkarte an der Wand
      shade(B, e + 24, 30, 56, 44, PAPERC, (u, v, x, y) => 0.55 + (N1(x * 0.2, y * 0.2) - 0.5) * 0.2 - (u < 1 || v < 1 || u > 54 || v > 42 ? 0.35 : 0)); const R = rng(8); for (let i = 0; i < 18; i++) B.set(e + 28 + R() * 48, 34 + R() * 36, hex('#3a2a4a')); for (const [a, b2, c, d] of [[32, 40, 44, 46], [44, 46, 52, 38], [52, 38, 64, 44], [60, 58, 70, 62]]) for (let k = 0; k <= 10; k++) B.set(e + lerp(a, c, k / 10), lerp(b2, d, k / 10), hex('#8a7a6a'));
      // Fernrohr (Messing) auf Dreibein
      const fx = e + 176, fy = 98; for (const [dx, dy] of [[-30, 56], [26, 56], [4, 60]]) for (let k = 0; k <= 40; k++) { const x = fx + dx * k / 40, y = fy + 8 + dy * k / 40; B.set(x, y, pick(WOOD, 0.55, x, y)); B.set(x + 1, y, pick(WOOD, 0.35, x, y)); }
      for (let k = -60; k <= 50; k++) { const x = fx + k, y = fy - k * 0.42, rr = k < -40 ? 7 : k > 30 ? 4 : 5.5; for (let q = -rr; q <= rr; q++) B.set(x + q * 0.4, y + q, pick(BRASS, 0.55 - q / (rr * 2.2) + (k % 18 === 0 ? 0.25 : 0), x, y + q)); }
      for (let q = -7; q <= 7; q++) B.set(fx - 61 + q * 0.4, fy + 25 + q, hex(Math.abs(q) < 5 ? '#4a6a8a' : '#7a5418'));
      A.k0 = B.canvas(); A.fr = [fx - e, fy]; }); }
  { const b = new Buf(150, 110); J.push(() => { const tuch = P('#3a3a2e #56564a #74705e #928c76 #b0a890 #ccc4aa'); for (let y = 0; y < 110; y++) for (let x = 0; x < 150; x++) { const top = 20 + Math.abs(x - 75) * 0.25 + Math.sin(x * 0.3) * 2; if (y < top) continue; const fold = Math.sin(x * 0.18 + y * 0.03) * 0.25; b.set(x, y, pick(tuch, 0.5 + fold - (y - top) / 300 - (y > 104 ? 0.2 : 0), x, y)); } A.tuch = b.canvas(); }); }
  A.staub = pts(33, 30, R => [80 + R() * 180, 30 + R() * 110, R() * 6.28, 0.4 + R() * 0.6]);
  const s2 = { d: 3.4, draw(t) { const pan = lerp(-2, -7, ss(0, 3.4, t)); blit(A.k0, pan, 0); dynStart(); const k = ss(0.5, 1.6, t);
    dimg(A.tuch, A.fr[0] - 75 + 8 + k * 30, 42 + k * 150, 1 - ss(1.4, 1.7, t));
    motes(A.staub, t, '#f8e0b0', 0.6 * (0.4 + k)); dynEnd(pan, 0); dynStart(); dglow(60, 90, 110, '#ffb050', 0.45 * flick(t, 1), 1.4); dglow(A.fr[0] + 8, A.fr[1] - 20, 70, '#ffd890', 0.3 * k, 1.4); dynEnd(pan, 0, 'screen'); vignette(0.6); } };
  // ===== 3 Der Kuppelspalt öffnet sich, das Fernrohr schwenkt zu den Sternen =====
  { const B = new Buf(W + 16, H), e = 8; fillJobs(J, B, (x, y) => { const dx = (x - e - 160) / 170, dy = (y - 200) / 200, d = Math.hypot(dx, dy); let v = 0.35 - d * 0.25 + ((Math.atan2(dy, dx) * 12 / Math.PI) % 1 + 1) % 1 * 0 + (N2(x * 0.2, y * 0.2) - 0.5) * 0.1; const rib = Math.abs(((Math.atan2(dy, dx) * 6 / Math.PI) % 1 + 1) % 1 - 0.5) > 0.46; if (rib) v += 0.18; return pick(VERD, v * 0.9, x, y); }, 0, H, 30);
    J.push(() => { A.d0 = B.canvas(); }); const S2 = new Buf(70, 190); skyFill(J, S2, SKY, 200, 190); J.push(() => { A.dst = starsInto(S2, 41, 40, 190, true); A.dsky = S2.canvas(); }); }
  const s3 = { d: 3.6, draw(t) { blit(A.d0, -8, 0); const k = ss(0.3, 1.6, t), w = Math.round(6 + k * 56);
    X.drawImage(A.dsky, 35 - w / 2, 0, w, 180, Math.round((160 - w / 2) * S), 0, w * S, 180 * S);
    dynStart(); for (const [x, y, ph] of A.dst) { const xx = 160 - 35 + x; if (Math.abs(xx - 160) < w / 2) dp(xx, y, '#f0ecff', 0.4 + 0.6 * Math.max(0, Math.sin(t * 2.5 + ph * 3))); }
    // Schalen-Kanten der Klappe
    dr(160 - w / 2 - 3, 0, 3, 180, '#204a40'); dr(160 + w / 2, 0, 3, 180, '#204a40'); dr(160 - w / 2 - 1, 0, 1, 180, '#74ae96'); dr(160 + w / 2 + 2, 0, 1, 180, '#0e2420');
    // Fernrohr (Silhouette im Vordergrund) schwenkt hoch
    const ang = lerp(0.25, 1.05, ss(1.2, 2.8, t)), bx = 120, by = 196; for (let r = 0; r < 170; r++) { const x = bx + Math.cos(ang) * r * 0.55, y = by - Math.sin(ang) * r, rr = r < 20 ? 11 : r > 150 ? 8 : 9; for (let q = -rr; q <= rr; q += 1) dp(x + Math.sin(ang) * q * 0.9, y + Math.cos(ang) * q * 0.4, Math.abs(q) > rr - 2 ? '#3a2a10' : q < -rr / 3 ? '#c8a044' : q < rr / 3 ? '#8a6420' : '#4a3010'); if (r % 28 === 0) for (let q = -rr; q <= rr; q++) dp(x + Math.sin(ang) * q * 0.9, y + Math.cos(ang) * q * 0.4, '#f0cc70'); }
    dynEnd(0, 0); dynStart(); dglow(160, 30, 50, '#8a86c0', 0.35 * k, 1.8); dynEnd(0, 0, 'screen'); vignette(0.6); } };
  // ===== 4 Schlussbild: die Lampe brennt wieder, Lichtstrahl über den Nebel zum alten Bahnsteig =====
  { const B = new Buf(W + 20, H); skyFill(J, B, SKY, 120, H); J.push(() => { A.f0st = starsInto(B, 99, 80, 100, true); A.f0 = B.canvas(); }); }
  { const B = new Buf(W + 28, H); J.push(() => { farHills(B, 120, 6, HILL, 5, 40); // ferner Bahnsteig mit kleiner Lampe links unten
      for (let x = 20; x < 70; x++) B.set(x, 132, hex('#2a2a40')); for (let j = 0; j < 8; j++) B.set(30, 132 - j, hex('#1a1a2a')); B.set(30, 123, hex('#ffd27a')); A.bahnsteig = [30, 123]; A.f1 = B.canvas(); }); }
  { const B = new Buf(W + 40, H), o = 20, AF = { gl: [] };
    J.push(() => { for (let x = 0; x < B.w; x++) { const gy = 136 - Math.cos((x - o - 220) / 160 * 1.4) * 24; for (let y = gy | 0; y < H; y++) B.set(x, y, pick(GRASS, 0.2 + (y - gy) / 140 + (N1(x * 0.15, y * 0.3) - 0.5) * 0.3 + (y - gy < 2 ? 0.25 : 0), x, y)); } });
    sternTurm(J, B, o + 220, 120, { A: AF, licht: true, offen: true }); J.push(() => { A.f2 = B.canvas(); A.fgl = AF.gl; A.flampe = AF.lampe; }); }
  const s4 = { d: 4.4, draw(t) { const pan = Math.sin((t / 4.4) * Math.PI * 0.5), p0 = -10 + pan * 2, p1 = -14 + pan * 3, p2 = -20 + pan * 6;
    blit(A.f0, p0, 0); dynStart(); for (const [x, y, ph] of A.f0st) dp(x, y, '#f0ecff', 0.4 + 0.6 * Math.max(0, Math.sin(t * 2.3 + ph * 3))); dynEnd(p0, 0, 'screen'); blit(A.f1, p1, 0);
    dynStart(); const on = ss(0.4, 1.2, t), [bx, by] = A.bahnsteig; dglow(bx, by, 6, '#ffd27a', 0.6 * ss(2.4, 3.0, t) * (0.7 + 0.3 * Math.sin(t * 7)), 1.2); dynEnd(p1, 0, 'screen');
    fogBand(FOG1, 112, 6, t, 0.4, p1); blit(A.f2, p2, 0);
    dynStart(); const [lx, ly] = A.flampe; // Lichtkegel von der Lampe zum Bahnsteig (in Welt-Koordinaten der vorderen Ebene)
    const tx2 = bx + p1 - p2, ty2 = by; for (let k = 0; k <= 1; k += 0.004) { const x = lerp(lx, tx2, k), y = lerp(ly, ty2, k), wv = 2 + k * 14; dr(x, y - wv / 2, 2, wv, '#ffe9a0', 0.05 * on * (1 - k * 0.6)); }
    dglow(lx, ly, 30, '#ffd070', 0.7 * on * flick(t, 2), 1.4); dglow(lx, ly, 10, '#ffffff', 0.8 * on, 1.2); AF_gl(A, t); dynEnd(p2, 0, 'screen');
    fogBand(FOG2, 140, -7, t, 0.35, p2); vignette(0.5); } };
  const AF_gl = (A2, t) => A2.fgl.forEach(([x, y, r, c, a], i) => dglow(x, y, r, c, a * flick(t, i), 1.6));
  return { jobs: J, scenes: [s1, s2, s3, s4], cap: { klein: { de: 'Das Licht brennt wieder', en: 'The light shines again' }, gross: { de: 'Arthurs Sternwarte', en: 'Arthur’s Observatory' } } }; });
// ------------------------------------------------------------------------------------------------------
// BÄCKEREI (Kapitel 1): neue Markise rollt aus, Schild wird gestrichen → der Ofen glüht, Semmeln kommen aufs Brett →
// volle Körbe im Fenster, die Türglocke, die erste Kundin → Bäckerei im ersten Morgenlicht, Rauch aus dem Kamin
// ------------------------------------------------------------------------------------------------------
const BACK = P('#6a5040 #8a6e58 #ac8e74 #ccae90 #e6cca8 #f6e4c4'), KLINKER = P('#2a120c #44201a #62301e #823e26 #a04e30'), BROT = P('#4a2408 #7a3c10 #a85a1c #cc7a2c #e8a048 #f8c878');
function bakeryFassade(J, B, ox, yb, o) { const alt = o.alt, A = o.A, x0 = ox + 70, x1 = ox + 250, top = yb - 74;
  J.push(() => { shade(B, x0, top, x1 - x0, 58, alt ? RUINW : BACK, (u, v, x, y) => { let k = 0.62 + (N2(x * 0.3, y * 0.3) - 0.5) * 0.12 - v / 250; if (alt && N1(x * 0.07, y * 0.06) > 0.6) k -= 0.25; if (u < 2) k -= 0.1; if (u > x1 - x0 - 3) k -= 0.2; return k; });
    shade(B, x0, yb - 16, x1 - x0, 16, KLINKER, (u, v, x, y) => { const row = v >> 2, jx = (u + (row % 2) * 4) % 8; return 0.55 + (N2(x * 0.5, y) - 0.5) * 0.25 + (v % 4 === 3 || jx === 0 ? -0.3 : 0); });
    for (let j = 0; j < 34; j++) { const ins = j * 0.2; for (let x = x0 - 8 - (j < 3 ? 2 : 0) + ins; x <= x1 + 8 - ins; x++) { let v = 0.5 + ((j % 4) === 0 ? -0.18 : 0) + (((x + (j >> 2) * 3) | 0) % 6 === 0 ? -0.08 : 0) + (N3(x * 0.4, j * 0.4) - 0.5) * 0.18 - j * 0.004; if (alt && N1(x * 0.15, j * 0.3) > 0.72 && j > 3) { B.set(x, top - j, hex('#140e12')); continue; } B.set(x, top - j, pick(alt ? ZIEGELA : ZIEGEL, v, x, j)); } }
    for (let j = 0; j < 22; j++) for (let i = 0; i < 12; i++) B.set(x1 - 36 + i, top - 30 - j + 8, pick(KLINKER, 0.5 - i / 26 + ((j % 3) === 0 ? -0.15 : 0), i, j)); A.kamin = [x1 - 30 - ox, top - 44];
    // Schaufenster, Tür, Fenster oben
    const wx = x0 + 14, wy = yb - 46; A.fenster = [wx - ox, wy, 74, 34];
    if (alt) boards(B, wx, wy, 74, 34, 7); else { shade(B, wx, wy, 74, 34, P('#6a3a1a #a8642a #e8a040 #ffd27a #fff0c0'), (u, v) => 0.62 - v / 120 + (u < 3 ? 0.2 : 0)); for (let i = -2; i < 76; i++) { B.set(wx + i, wy - 2, hex('#3a2414')); B.set(wx + i, wy + 34, hex('#3a2414')); B.set(wx + i, wy + 35, hex('#5a3a20')); } for (const xx of [-2, -1, 24, 25, 49, 50, 74, 75]) for (let j = -2; j < 35; j++) B.set(wx + xx, wy + j, hex('#3a2414'));
      for (let r = 0; r < 2; r++) for (let k = 0; k < 9; k++) { const bx = wx + 4 + k * 8, by = wy + 12 + r * 12; for (let y = -3; y <= 3; y++) for (let x = -4; x <= 4; x++) if ((x / 4) ** 2 + (y / 3) ** 2 <= 1) B.set(bx + x, by + y, pick(BROT, 0.62 - x / 12 - y / 8, x, y)); B.set(bx, by - 1, pick(BROT, 0.2, 0, 0)); } for (let i = 0; i < 74; i++) B.set(wx + i, wy + 16, hex('#c8a060')); A.gl.push([wx + 37 - ox, wy + 17, 40, '#ffb860', 0.35, 1]); }
    const dx = x0 + 104, dy = yb - 50; A.tuer = [dx - ox, dy]; shade(B, dx, dy, 22, 50, alt ? P('#2a2018 #3a2c20 #4a3a2a') : P('#2a1408 #4a2810 #6a3c1a #8a5228'), (u, v) => 0.5 - (u === 0 || u === 21 ? 0.3 : 0) + (v === 22 ? -0.2 : 0)); if (!alt) shade(B, dx + 4, dy + 4, 14, 16, P('#a8642a #e8a040 #ffd27a #fff0c0'), (u, v) => 0.6 - v / 40);
    for (const wx2 of [x0 + 140, x0 + 30]) win(B, wx2, top + 8, 14, 14, !alt && o.lit, { fr: alt ? '#706a5e' : '#5a3a20', sill: alt ? '#57524a' : '#8a6a4a' });
    // Schild
    const sx = x0 + 50, sy = top + 6; shade(B, sx, sy, 80, 13, alt ? P('#2a2622 #3d3a34 #4a4640') : P('#2a1408 #4a2810 #6a3c1a'), (u, v) => 0.55 - v / 30 - (u === 0 || v === 0 || u === 79 || v === 12 ? 0.3 : 0));
    if (alt) text(B, 'B KE Y', sx + 40 - textW('BAKERY') / 2, sy + 4, hex('#7a6a4a')); else text(B, 'FOGWICK BAKERY', sx + 40 - textW('FOGWICK BAKERY') / 2, sy + 4, hex('#f0cc70'));
  }); }
function brezel(B, cx, cy, s, pal) { for (let a = 0; a < 6.283; a += 0.02) { const r = s * (1 + 0.15 * Math.cos(2 * a)); for (const [px, py] of [[Math.sin(a) * r * 1.1, -Math.cos(a) * r * 0.75 + s * 0.2]]) for (let q = -1.5; q <= 1.5; q += 0.5) B.set(cx + px + q * 0.3, cy + py + q, pick(pal, 0.6 - q / 5, cx, cy)); } for (let k = -s; k <= s; k++) for (let q = -1; q <= 1; q++) { B.set(cx + k * 0.6, cy + s * 0.1 + k * 0.5 + q, pick(pal, 0.45, k, q)); B.set(cx - k * 0.6, cy + s * 0.1 + k * 0.5 + q, pick(pal, 0.55, k, q)); } }
film('baeckerei', () => { const J = [], A = { gl: [] }; common(J); const SKYM = P('#3a3a6a #5a5a8a #8a7a9a #c89a8a #f0b884 #f8d8a8');
  // ===== 1 Markise rollt aus, das Schild wird gestrichen =====
  { const B = new Buf(W + 20, H); skyFill(J, B, SKYM, 170, H); J.push(() => { A.b0 = B.canvas(); }); }
  { const B = new Buf(W + 40, H), o = 20, yb = 160; bakeryFassade(J, B, o, yb, { alt: true, A: { gl: [] } }); J.push(() => { for (let x = 0; x < B.w; x++) for (let y = yb; y < H; y++) B.set(x, y, pick(STONE, 0.45 + (y - yb) / 70 + ((y - yb) % 5 === 0 || (x + ((y - yb) / 5 | 0) * 4) % 9 === 0 ? -0.2 : 0), x, y)); for (let j = 0; j < 60; j++) { B.set(o + 66, yb - j, pick(WOOD, 0.6, 0, j)); B.set(o + 78, yb - j, pick(WOOD, 0.4, 0, j)); if (j % 7 === 3) for (let i = 67; i < 78; i++) B.set(o + i, yb - j, pick(WOOD, 0.7, i, j)); } A.b2 = B.canvas(); });
    const B2 = new Buf(W + 40, H), A2 = { gl: [] }; bakeryFassade(J, B2, o, yb, { alt: false, A: A2 }); J.push(() => { A.b2b = B2.canvas(); }); }
  J.push(() => { A.mal = [0, 1].map(k => figur({ h: 26, top: '#e6dabc #f4ecd8 #ffffff #ffffff', bot: '#3a4a6a #4e6a92 #6a8ab2', hs: 'kappe', hutF: '#c8c0a8 #e8e0c8 #ffffff', arm: k ? 'hoch' : 'vor', dir: 1 })); });
  const s1 = { d: 3.6, draw(t) { const pan = Math.sin((t / 3.6 - 0.5) * Math.PI), p0 = -10 - pan * 1.2, p2 = -20 - pan * 5, yb = 160; blit(A.b0, p0, 0); dynStart(); dglow(290, 150, 110, '#ffb070', 0.5, 1.5); dynEnd(p0, 0, 'screen'); blit(A.b2, p2, 0);
    // neues Schild wird von links nach rechts gestrichen
    const sw = Math.round(ss(0.3, 3.0, t) * 80), sx = 20 + 70 + 50, sy = yb - 74 + 6; if (sw > 0) X.drawImage(A.b2b, sx, sy, sw, 13, Math.round((p2 + sx) * S), sy * S, sw * S, 13 * S);
    dynStart(); const pa = (t * 1.8) % 1 < 0.5 ? 1 : 0; dimg(A.mal[pa], 20 + 58 + Math.min(sw, 60), yb - 46 - 27 + 6);
    // Markise rollt aus (gestreift braun/creme)
    const mk2 = ss(1.6, 3.0, t), mh = Math.round(4 + mk2 * 14), mx0 = 20 + 76, mw = 168; for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i += 1) { const st = ((i / 8) | 0) % 2; dp(mx0 + i - j * 0.15, yb - 52 + j, st ? (j > mh - 3 ? '#d8c8a8' : '#f4ecd8') : (j > mh - 3 ? '#5a2a10' : '#8a4a1e'), 1); }
    for (let i = 0; i < mw; i += 8) { dp(mx0 + i + 4 - mh * 0.15, yb - 52 + mh, '#f4ecd8'); dp(mx0 + i - mh * 0.15, yb - 52 + mh, '#8a4a1e'); }
    dynEnd(p2, 0); vignette(0.45); } };
  // ===== 2 Der Ofen glüht, das Blech mit Semmeln kommt heraus =====
  { const B = new Buf(W + 16, H), e = 8; fillJobs(J, B, (x, y) => { const dx = x - e - 160, dy = y - 86; if (Math.hypot(dx / 70, (dy + 10) / 64) < 1 && dy < 40) { const d = Math.hypot(dx / 70, (dy + 10) / 64); return pick(P('#1a0a06 #2a120a #44200e'), 0.5 - d * 0.4, x, y); } if (Math.hypot(dx / 80, (dy + 10) / 74) < 1 && dy < 46) { const row = Math.floor(y / 5), jx = (x + (row % 2) * 6) % 12; return pick(KLINKER, 0.5 + (N2(x * 0.5, y * 0.5) - 0.5) * 0.2 + (y % 5 === 4 || jx === 0 ? -0.25 : 0) + (dy < -50 ? 0.1 : 0), x, y); } const row = Math.floor(y / 8), jx = (x + (row % 2) * 10) % 20; if (y > 132) return pick(WOOD, 0.35 + (y - 132) / 120 + ((x % 22) === 0 ? -0.2 : 0), x, y); return pick(P('#3a3028 #54463a #6e5e4e #8a7864 #a8947c'), 0.42 + (y % 8 === 7 || jx === 0 ? -0.2 : 0) + (N1(x * 0.1, y * 0.1) - 0.5) * 0.15 - Math.abs(dx) / 500, x, y); }, 0, H, 30);
    J.push(() => { A.o0 = B.canvas(); }); A.fl = pts(18, 24, R => [100 + R() * 120, R() * 6.28, 0.5 + R()]); A.dampf = pts(19, 10, R => [110 + R() * 100, R() * 6.28, 0.6 + R() * 0.5]);
    { const b = new Buf(140, 40); J.push(() => { for (let x = 0; x < 120; x++) for (let j = 0; j < 4; j++) b.set(x, 30 + j, pick(P('#2a2a30 #4a4a54 #7a7a88 #a8a8b4'), 0.7 - j * 0.2, x, j)); for (let x = 116; x < 140; x++) for (let j = 0; j < 3; j++) b.set(x, 31 + j, pick(WOOD, 0.6 - j * 0.15, x, j));
        for (let k = 0; k < 6; k++) { const bx = 10 + k * 18, by = 24; for (let y = -6; y <= 6; y++) for (let x = -8; x <= 8; x++) if ((x / 8) ** 2 + (y / 6) ** 2 <= 1 && y < 5) b.set(bx + x, by + y, pick(BROT, 0.62 - x / 16 - y / 10 + (Math.abs(x + y * 0.3) < 1 && y < 0 ? -0.35 : 0), x, y)); } A.blech = b.canvas(); }); } }
  const s2 = { d: 3.4, draw(t) { blit(A.o0, -4 - t, 0); dynStart(); // Feuer im Ofen
    for (const [x, ph, sp] of A.fl) { const h = 14 + Math.sin(t * 9 * sp + ph) * 8; for (let j = 0; j < h; j++) dp(x + Math.sin(t * 6 + ph + j * 0.3) * 2, 118 - j, j < h * 0.3 ? '#fff0a0' : j < h * 0.7 ? '#ffa030' : '#c83a10', 0.9 - j / h * 0.5); }
    const k = ss(0.9, 2.2, t); dimg(A.blech, 90 + k * 40 - 8, 96 + k * 30); if (k > 0.3) for (const [x, ph, sp] of A.dampf) { const q = ((t * sp + ph) % 1.4); dp(x + k * 40 + Math.sin(q * 6 + ph) * 3, 110 + k * 30 - q * 40, '#fff6e8', 0.5 * (1 - q / 1.4)); }
    dynEnd(0, 0); dynStart(); dglow(160, 100, 90, '#ff8020', 0.55 * flick(t, 0), 1.3); dglow(160, 110, 30, '#ffe080', 0.4, 1.2); dynEnd(0, 0, 'screen'); vignette(0.6); } };
  // ===== 3 Volle Körbe, die Türglocke, die erste Kundin (Rosie) =====
  { const B = new Buf(W + 20, H), e = 10; fillJobs(J, B, (x, y) => { if (y < 100) return pick(P('#5a4030 #7a5a40 #9a7a58 #b89a72'), 0.5 + ((x % 30) < 2 ? -0.25 : 0) + (N1(x * 0.1, y * 0.1) - 0.5) * 0.1 - (y > 66 ? (y - 66) / 200 : 0), x, y); return pick(WOOD, 0.3 + (y - 100) / 220 + ((x % 26) === 0 ? -0.2 : 0) + (((y - 100) % 9) === 0 ? -0.08 : 0), x, y); }, 0, H, 30);
    { const T = new Buf(W + 20, H); J.push(() => { for (let y = 90; y < 142; y++) for (let x = 0; x < T.w; x++) { let v; if (y < 96) v = 0.82 - (y - 90) * 0.05 + (N2(x * 0.05, y * 0.7) - 0.5) * 0.15; else { const px = (x - 4) % 52; v = 0.5 + (N2(x * 0.06, y * 0.5) - 0.5) * 0.2 - (y - 96) / 300; if (px < 3 || y === 98 || y === 139) v -= 0.25; else if (px < 5 || y === 100) v += 0.15; } T.set(x, y, pick(WOOD, v, x, y)); }
        for (const kx of [60, 130, 290]) { for (let y = 0; y < 14; y++) for (let x = -18 + y * 0.3; x <= 18 - y * 0.3; x++) T.set(e + kx + x, 76 + y, pick(P('#5a3a14 #8a5a24 #b07a34 #d09a4a'), 0.5 + ((x + y) % 4 === 0 ? 0.2 : -0.05), x, y)); for (let k = 0; k < 7; k++) { const bx = e + kx - 13 + (k % 4) * 9, by = 76 - (k >> 2) * 5; for (let y = -4; y <= 3; y++) for (let x = -5; x <= 5; x++) if ((x / 5) ** 2 + (y / 4) ** 2 <= 1) T.set(bx + x, by + y, pick(BROT, 0.6 - x / 12 - y / 8, x, y)); } }
        A.theke = T.canvas(); }); }
    J.push(() => { // Regale mit Brot und Brezeln, Körbe auf der Theke
      for (let r = 0; r < 2; r++) { for (let x = e + 10; x < e + 310; x++) for (let j = 0; j < 3; j++) B.set(x, 32 + r * 28 + j, pick(WOOD, 0.75 - j * 0.2, x, j)); for (let k = 0; k < 13; k++) { const bx = e + 22 + k * 22, by = 26 + r * 28; if ((k + r) % 3 === 0) brezel(B, bx, by - 2, 6, BROT); else for (let y = -6; y <= 4; y++) for (let x = -9; x <= 9; x++) if ((x / 9) ** 2 + (y / 6) ** 2 <= 1) B.set(bx + x, by + y, pick(BROT, 0.6 - x / 20 - y / 10 + (((x + 20) % 6 === 0) && y < 0 ? -0.25 : 0), x, y)); } }
      A.l0 = B.canvas(); });
    J.push(() => { A.rosieB = figur({ h: 54, body: 'rund', skin: '#9a6a52 #d09878 #ecbc9c #f8d8bc', hair: '#8a8a94 #b8b8c2 #e4e4ec', hs: 'dutt', top: '#5a4a72 #7a6a98 #9a8abc #b8aad4', top2: '#c8bca8 #e8dcc8 #f8f0e0', kette: 1, rock: '#3a0a14 #5e1e26 #7a2a30', glasses: '#d4a444', arm: 'vor', dir: 1 }); A.baecker = figur({ h: 58, top: '#c8c0b0 #e4dccc #f8f4ec #ffffff', bot: '#3a3a40 #54545c #6e6e78', hs: 'hut', hutF: '#d8d0c0 #f0ece0 #ffffff', band: '#e8e0d0', hair: '#4a3020 #6a4630', arm: 'vor', dir: -1 }); }); }
  const s3 = { d: 3.6, draw(t) { const pan = lerp(0, -8, ss(0, 3.6, t)); blit(A.l0, pan, 0); dynStart();
    dimg(A.baecker, 214, 98 - A.baecker.height * 0.62); dynEnd(pan, 0); blit(A.theke, pan, 0); dynStart(); const rk = ss(0.3, 1.4, t), rx = lerp(-40, 70, rk); dimg(A.rosieB, rx, 180 - A.rosieB.height + 2);
    // Semmel wandert über die Theke in Rosies Tüte
    const q = ss(1.8, 2.8, t), hx = rx + A.rosieB.width / 2 + 16, hy = 180 - A.rosieB.height + 26; if (q > 0 && q < 1) { const x = lerp(214, hx, q), y = lerp(80, hy, q) - Math.sin(q * Math.PI) * 22; dr(x - 4, y - 2, 8, 5, '#cc7a2c'); dr(x - 3, y - 2, 6, 1, '#f8c878'); }
    if (q >= 1) { dr(hx - 4, hy, 12, 14, '#e8d8b8'); dr(hx - 4, hy, 12, 1, '#c8b898'); dr(hx - 2, hy - 3, 8, 4, '#cc7a2c'); }
    // Türglocke links oben schwingt
    const sw = Math.sin(t * 12) * Math.exp(-t * 0.8) * 4; for (let j = 0; j < 10; j++) dp(30 + sw * j / 10, 4 + j, '#7a5418'); for (let y = 0; y < 6; y++) for (let x = -3 + (5 - y) * 0.3; x <= 3 - (5 - y) * 0.3; x++) dp(30 + sw + x, 14 + y, y > 4 ? '#a87a28' : '#f0cc70');
    dynEnd(pan, 0); dynStart(); dglow(160, 30, 140, '#ffd090', 0.25, 1.4); dynEnd(pan, 0, 'screen'); vignette(0.45); } };
  // ===== 4 Schlussbild: Bäckerei im Morgenlicht, Rauch aus dem Kamin =====
  { const B = new Buf(W + 20, H); skyFill(J, B, SKYM, 160, H, 0.05); J.push(() => { A.f0 = B.canvas(); }); }
  { const B = new Buf(W + 28, H); J.push(() => { farHills(B, 108, 5, P('#3a3a5a #4a4a6a #5a5a7a #6e6c88'), 8, 30); A.f1 = B.canvas(); }); }
  { const B = new Buf(W + 40, H), o = 20, yb = 156, AF = { gl: [] }; bakeryFassade(J, B, o, yb, { alt: false, lit: true, A: AF });
    J.push(() => { for (let x = 0; x < B.w; x++) for (let y = yb; y < H; y++) B.set(x, y, pick(STONE, 0.45 + (y - yb) / 70 + ((y - yb) % 5 === 0 || (x + ((y - yb) / 5 | 0) * 4) % 9 === 0 ? -0.2 : 0), x, y));
      for (let j = 0; j < 18; j++) for (let i = 0; i < 168; i++) { const st = ((i / 8) | 0) % 2; B.set(o + 76 + i - j * 0.15, yb - 52 + j, hex(st ? (j > 15 ? '#d8c8a8' : '#f4ecd8') : (j > 15 ? '#5a2a10' : '#8a4a1e'))); }
      // Brezel-Zeichen am Ausleger
      for (let i = 0; i < 16; i++) B.set(o + 250 + i, yb - 66, hex('#1a1418')); brezel(B, o + 262, yb - 56, 7, P('#7a5418 #a87a28 #d4a444 #f0cc70')); for (const tx3 of [o + 30, o + 296]) { for (let j = 0; j < 36; j++) for (let i = -2; i <= 2; i++) B.set(tx3 + i, yb + 4 - j, pick(P('#1a120e #2e2018 #42302a'), 0.5 - i / 6, i, j)); clump(B, tx3, yb - 42, 18, { seed: tx3, pal: P('#1a3018 #24461e #326026 #44802e #62a03a #8ac050') }); }
      A.f2 = B.canvas(); A.fgl = AF.gl; A.fk = AF.kamin; }); }
  J.push(() => { A.kund = [['#6a3a1a #9a5a2a #c07a3a #e0a060', 'kurz'], ['#2a5a3a #3a7a4e #5a9a6a #7aba8a', 'zopf']].map(([tp, hs]) => [0, 2].map(st => figur({ h: 26, top: tp, hs, bot: '#1a1a26 #2a2a3a #3c3c50', step: st, dir: -1, backe: false, koffer: '#8a7a5a #b8a682 #d8c8a2 #eadfb8' }))); });
  const s4 = { d: 4.4, draw(t) { const pan = Math.sin((t / 4.4) * Math.PI * 0.5), p0 = -10 + pan * 2, p1 = -14 + pan * 3, p2 = -20 + pan * 6;
    blit(A.f0, p0, 0); dynStart(); dglow(290, 120, 120, '#ffc080', 0.5, 1.4); dynEnd(p0, 0, 'screen'); blit(A.f1, p1, 0); fogBand(FOGW, 96, 5, t, 0.3, p1); blit(A.f2, p2, 0);
    dynStart(); const [kx, ky] = A.fk; for (let i = 0; i < 7; i++) { const q = ((t * 0.35 + i / 7) % 1), r = 2 + q * 8; dglow(kx + 20 + q * 22 + Math.sin(t + i * 2) * 2, ky - q * 50, Math.round(r + 1), '#d8d0d8', 0.45 * (1 - q), 1.1); }
    A.kund.forEach((fr, i) => { const x = 330 - ((t * 26 + i * 120) % 380); dimg(fr[((t * 6) | 0) % 2], x, 176 - fr[0].height); });
    dynEnd(p2, 0); dynStart(); A.fgl.forEach(([x, y, r, c, a], i) => dglow(x + 20, y, r, c, a * flick(t, i), 1.6)); dynEnd(p2, 0, 'screen'); vignette(0.4); } };
  return { jobs: J, scenes: [s1, s2, s3, s4], cap: { klein: { de: 'Frische Semmeln für alle', en: 'Fresh rolls for everyone' }, gross: { de: 'Fogwick Bakery', en: 'Fogwick Bakery' } } }; });
// ------------------------------------------------------------------------------------------------------
// WERK – Hollow Works (Kapitel 3), drei Fassungen je nach Wahl: Thorne & Sons / Genossenschaft / Kulturfabrik.
// Tor geht auf → der Kessel erwacht → (Thorne: Maschinen laufen · Genossenschaft: Hände hoch, Banner · Kultur: Bühne, Licht) → Werk in der Nacht
// ------------------------------------------------------------------------------------------------------
const BRICK = P('#1e0c0a #321410 #4a1e16 #64281c #7e3424 #9a4430');
function werkHalle(J, B, ox, yb, o) { const A = o.A, x0 = ox + 30, x1 = ox + 290, top = yb - 62, w = o.wahl;
  J.push(() => { shade(B, x0, top, x1 - x0, 62, BRICK, (u, v, x, y) => { const row = v >> 2, jx = (u + (row % 2) * 4) % 8; let k = 0.5 + (N2(x * 0.5, y) - 0.5) * 0.25 + (v % 4 === 3 || jx === 0 ? -0.28 : 0); if (o.alt && N1(x * 0.06, y * 0.08) > 0.62) k -= 0.2; return k; });
    // Sägezahndach
    for (let s = 0; s < 6; s++) { const sx = x0 + s * 44; for (let j = 0; j < 22; j++) { for (let i = 0; i < 44 - j * 1.6; i++) B.set(sx + i, top - j, pick(P('#141418 #1e1e26 #2a2a34 #3a3a48'), 0.45 + ((j % 3) === 0 ? -0.15 : 0) - i / 200, sx + i, j)); const gx = sx + 44 - j * 1.6; for (let i = 0; i < 2; i++) B.set(gx + i, top - j, hex(o.licht ? (w === 'kultur' ? ['#ff60c0', '#60e0ff', '#ffe060'][s % 3] : '#ffd27a') : '#2e3a5a')); } if (o.licht) A.gl.push([sx + 40 - ox, top - 12, 18, w === 'kultur' ? ['#ff60c0', '#60e0ff', '#ffe060'][s % 3] : '#ffb860', 0.35, 1]); }
    // Schornstein
    const cx = x1 - 30; for (let y = top - 66; y < top; y++) { const ww = 7 + (y - top + 66) * 0.04; for (let i = -ww; i <= ww; i++) B.set(cx + i, y, pick(BRICK, 0.5 - i / (ww * 2.5) + (y % 4 === 3 ? -0.2 : 0), cx + i, y)); } for (let i = -9; i <= 9; i++) for (let j = 0; j < 3; j++) B.set(cx + i, top - 68 + j, pick(BRICK, 0.7 - j * 0.2, i, j)); A.schlot = [cx - ox, top - 70];
    { const tx2 = 'HOLLOW WORKS'; text(B, tx2, x0 + 54 - textW(tx2) / 2, top + 3, hex(o.alt ? '#7a5a48' : w === 'kultur' ? '#ff9ad8' : '#e8d8b8')); }
    // Fensterreihe (Rundbögen)
    for (let k = 0; k < 9; k++) { const wx = x0 + 12 + k * 28; if (k === 4) continue; win(B, wx, top + 12, 12, 22, o.licht, { arch: 1, fr: '#2a1810', sill: '#5a3a2a', g1: w === 'kultur' && k % 2 ? '#ff9ad8' : undefined }); if (o.alt && k % 3 === 1) for (let q = 0; q < 6; q++) B.set(wx + 2 + q, top + 16 + (q * 5) % 14, hex('#8a94a8')); if (o.licht) A.gl.push([wx + 6 - ox, top + 23, 16, '#ffb860', 0.3, 1]); }
    // Tor (Mitte)
    const gx = x0 + 120, gw = 26, gy = yb - 40; A.tor = [gx - ox, gy, gw, 40]; shade(B, gx, gy, gw, 40, o.licht ? P('#6a3a1a #a8642a #e8a040 #ffd27a') : P('#08080c #101018 #181822'), (u, v) => 0.5 - v / 200);
    for (let a = 0; a <= 180; a += 2) { const rr = gw / 2 + 3, r2 = a * Math.PI / 180; for (let q = 0; q < 3; q++) B.set(gx + gw / 2 + Math.cos(r2) * (rr + q), gy - Math.sin(r2) * (rr + q) * 0.5, pick(STONE, 0.7 - q * 0.15, a, q)); }
    // Schild über dem Tor je nach Wahl
    if (!o.alt) { const sgn = w === 'thorne' ? 'THORNE & SONS' : w === 'genoss' ? 'WORKERS CO.OP' : 'THE WORKS', sc = hex(w === 'thorne' ? '#d4d0c8' : w === 'genoss' ? '#f0cc70' : '#ff8ad0'), bw = textW(sgn) + 8; shade(B, gx + gw / 2 - bw / 2, gy - 22, bw, 9, w === 'thorne' ? P('#0a0a0e #14141a #1e1e26') : w === 'genoss' ? P('#2a1408 #4a2810 #6a3c1a') : P('#1a0a20 #2a1036 #3a1a4a'), (u, v) => 0.55 - v / 20); text(B, sgn, gx + gw / 2 - bw / 2 + 4, gy - 20, sc); A.schild = [gx + gw / 2 - ox, gy - 18, w]; }
    // Zaun + Pfosten
    for (let x = ox; x < ox + W + 40; x++) { if (x > gx - 30 && x < gx + gw + 30) continue; if ((x - ox) % 6 === 0) for (let j = 0; j < 18; j++) B.set(x, yb + 2 - j, hex('#14141a')); B.set(x, yb - 14, hex('#22222a')); B.set(x, yb - 6, hex('#22222a')); }
  }); }
function werkFilm(wahl) { return () => { const J = [], A = { gl: [] }; common(J);
  // ===== 1 Das Tor geht auf (Abenddämmerung) =====
  { const B = new Buf(W + 20, H); skyFill(J, B, SKYD, 150, H, 0.05); J.push(() => { A.w0 = B.canvas(); }); }
  { const B = new Buf(W + 28, H); J.push(() => { farHills(B, 104, 6, HILLD, 11, 30); A.w1 = B.canvas(); }); }
  { const B = new Buf(W + 40, H), o = 20, yb = 158, A1 = { gl: [] }; J.push(() => { for (let x = 0; x < B.w; x++) for (let y = yb; y < H; y++) B.set(x, y, pick(GRAVD, 0.25 + (y - yb) / 70 + (N1(x * 0.2, y * 0.3) - 0.5) * 0.3, x, y)); }); werkHalle(J, B, o, yb, { alt: true, A: A1, wahl }); J.push(() => { A.w2 = B.canvas(); A.wtor = A1.tor; }); }
  J.push(() => { const b = new Buf(16, 42); for (let y = 0; y < 42; y++) for (let x = 0; x < 16; x++) { if ((x % 5 === 0) || y === 0 || y === 41 || y === 20) b.set(x, y, pick(P('#2a1a14 #4a2a1a #6a3a20 #8a5030'), 0.5 + (N2(x, y * 0.3) - 0.5) * 0.4, x, y)); } A.torF = b.canvas(); });
  const s1 = { d: 3.6, draw(t) { const pan = Math.sin((t / 3.6 - 0.5) * Math.PI), p0 = -10 - pan * 1.2, p1 = -14 - pan * 2.6, p2 = -20 - pan * 5; blit(A.w0, p0, 0); dynStart(); dglow(60, 120, 90, '#ff9050', 0.4, 1.5); dynEnd(p0, 0, 'screen'); blit(A.w1, p1, 0); fogBand(FOG1, 100, 6, t, 0.3, p1); blit(A.w2, p2, 0);
    dynStart(); const [gx, gy, gw] = A.wtor, k = ss(1.0, 2.2, t); if (k > 0) { dr(gx + 20, gy, gw, 40, '#ffc070', 0.6 * k); } for (const s of [0, 1]) { const ww = Math.max(1, Math.round(13 * (1 - k * 0.85))); dg.drawImage(A.torF, 0, 0, 13, 42, gx + 20 + (s ? gw - ww : 0), gy - 1, ww, 42); }
    // Kette fällt
    if (t < 1.0) for (let i = 0; i < 6; i++) dr(gx + 20 + gw / 2 - 6 + i * 2, gy + 18, 2, 2, i % 2 ? '#8a8a94' : '#5a5a64'); else for (let i = 0; i < 6; i++) dr(gx + 20 + gw / 2 - 6 + i * 2 + i * (t - 1) * 3, gy + 18 + (t - 1) * 60 * (1 + i * 0.1), 2, 2, i % 2 ? '#8a8a94' : '#5a5a64');
    dynEnd(p2, 0); dynStart(); if (k > 0) dglow(A.wtor[0] + gw / 2 + 20, gy + 26, 50, '#ffb050', 0.4 * k, 1.4); dynEnd(p2, 0, 'screen'); fogBand(FOG2, 140, -8, t, 0.3, p2); vignette(0.55); } };
  // ===== 2 Der Kessel erwacht: Manometer, Ventilrad, Dampf =====
  { const B = new Buf(W + 16, H), e = 8; fillJobs(J, B, (x, y) => { const dx = x - e - 150, dy = y - 100; if ((dx / 110) ** 2 + (dy / 120) ** 2 < 1) { const nx = dx / 110; return pick(P('#141418 #22222a #32323e #464656 #5e5e72 #7a7a90'), 0.35 + Math.sqrt(Math.max(0, 1 - nx * nx)) * 0.35 - nx * 0.2 + ((y % 22) < 2 ? -0.2 : 0) + ((((dx + 300) % 18) < 2 && (y % 22) === 3) ? 0.3 : 0), x, y); } return pick(BRICK, 0.35 + ((y % 6) === 5 || ((x + ((y / 6) | 0) % 2 * 6) % 12 === 0) ? -0.25 : 0) + (N1(x * 0.1, y * 0.1) - 0.5) * 0.15, x, y); }, 0, H, 30);
    J.push(() => { // Feuertür unten
      shade(B, e + 120, 140, 60, 30, P('#1a1a20 #2e2e38 #4a4a58'), (u, v) => 0.5 - (u < 2 || v < 2 ? -0.2 : 0)); for (let x = 0; x < 50; x++) for (let j = 0; j < 4; j++) if (x % 8 < 5) B.set(e + 125 + x, 152 + j, hex('#ff8020'));
      // Manometer
      const mx = e + 228, my = 52; for (let y = -22; y <= 22; y++) for (let x = -22; x <= 22; x++) { const d = Math.hypot(x, y); if (d > 22) continue; B.set(mx + x, my + y, d > 19 ? pick(BRASS, 0.6 - (x + y) / 60, x, y) : pick(P('#c8c0a8 #e4dcc4 #f8f2e0'), 0.6 - y / 60, x, y)); } for (let k = 0; k <= 10; k++) { const a = Math.PI * (0.75 + k * 0.15); for (let r = 14; r <= 17; r++) B.set(mx + Math.cos(a) * r, my + Math.sin(a) * r, hex(k > 7 ? '#c02a30' : '#2a2022')); } A.mano = [mx - e, my];
      // Ventilrad
      A.rad = [e + 70 - e, 50]; for (let y = 50; y < 100; y++) for (let i = -2; i <= 2; i++) B.set(e + 70 + i, y + 16, pick(P('#2a2a34 #4a4a58 #6a6a7c'), 0.6 - i / 5, i, y));
      A.k0 = B.canvas(); }); A.dpf = pts(27, 16, R => [60 + R() * 200, R() * 6.28, 0.5 + R() * 0.7]); }
  const s2 = { d: 3.4, draw(t) { const sh = t > 1.0 && t < 1.4 ? Math.sin(t * 80) : 0; blit(A.k0, -4 + sh, 0); dynStart();
    const [rx, ry] = A.rad, ra = ss(0.2, 1.4, t) * 5; for (let k = 0; k < 5; k++) { const a = ra + k * 1.2566; for (let r = 0; r < 16; r++) dp(rx + Math.cos(a) * r, ry + Math.sin(a) * r, '#c02a30'); } for (let a = 0; a < 6.283; a += 0.05) { dp(rx + Math.cos(a) * 16, ry + Math.sin(a) * 16, '#e04a40'); dp(rx + Math.cos(a) * 17, ry + Math.sin(a) * 17, '#8a1a20'); } dr(rx - 2, ry - 2, 4, 4, '#d4a444');
    const [mx, my] = A.mano, na = Math.PI * (0.75 + ss(0.5, 2.4, t) * 1.2 + Math.sin(t * 20) * 0.02); for (let r = 0; r < 16; r++) dp(mx + Math.cos(na) * r, my + Math.sin(na) * r, '#1a1014'); dr(mx - 1, my - 1, 3, 3, '#a87a28');
    if (t > 1.0) for (const [x, ph, sp] of A.dpf) { const q = ((t * sp + ph) % 1.2); dglow(x + Math.sin(q * 5 + ph) * 6, 30 - q * 40 + (x % 3) * 10, Math.round(4 + q * 10), '#e8e8f0', 0.35 * (1 - q / 1.2) * ss(1, 1.6, t), 1.1); }
    dynEnd(0, 0); dynStart(); dglow(150, 160, 70, '#ff7020', 0.55 * ss(0.4, 1.8, t) * flick(t, 0), 1.3); dynEnd(0, 0, 'screen'); vignette(0.6); } };
  // ===== 3 je nach Wahl =====
  let s3;
  if (wahl === 'kultur') { { const B = new Buf(W + 20, H), e = 10; fillJobs(J, B, (x, y) => { if (y > 130) return pick(WOOD, 0.3 + (y - 130) / 120 + ((x % 24) === 0 ? -0.2 : 0), x, y); return pick(BRICK, 0.22 + ((y % 6) === 5 || ((x + ((y / 6) | 0) % 2 * 6) % 12 === 0) ? -0.15 : 0) + (N1(x * 0.1, y * 0.1) - 0.5) * 0.1, x, y); }, 0, H, 30);
      J.push(() => { for (let x = e + 40; x < e + 280; x++) for (let j = 0; j < 8; j++) B.set(x, 122 + j, pick(WOOD, 0.6 - j * 0.06, x, j)); // Bühne
        for (const [px, c] of [[e + 30, '#ff60c0'], [e + 290, '#60e0ff']]) for (let j = 0; j < 40; j++) for (let i = 0; i < 10; i++) B.set(px - 5 + i, 30 + j, pick(P('#2a1a2a #4a2a4a #6a3a6a'), 0.5, i, j)); // Plakate
        text(B, 'THE WORKS', e + 160 - textW('THE WORKS', 2) / 2, 14, hex('#ff8ad0'), 2); A.c0 = B.canvas(); });
      J.push(() => { A.band = [figur({ h: 44, top: '#1a1a24 #2a2a3a #3a3a50', bot: '#101018 #1a1a24', hs: 'kurz', hair: '#c04020 #e06030', arm: 'vor', dir: 1, backe: false }), figur({ h: 46, top: '#3a1a4a #5a2a6a #7a3a8a', rock: '#1a1a24 #2a2a3a', hs: 'zopf', hair: '#1a1210 #2a1a14', arm: 'hoch', dir: -1, backe: false }), figur({ h: 42, top: '#1a3a3a #2a5a5a #3a7a7a', bot: '#101018 #1a1a24', hs: 'hut', hutF: '#1a1a1a #2a2a2a #3a3a3a', arm: 'vor', dir: -1, backe: false })]; A.crowd = pts(12, 14, R => [R() * 320, R() * 6.28, R() * 3 | 0]); }); }
    s3 = { d: 3.6, draw(t) { blit(A.c0, -6 - t, 0); dynStart(); const cols = ['#ff60c0', '#60e0ff', '#ffe060']; for (let k = 0; k < 3; k++) { const a = Math.sin(t * 1.5 + k * 2) * 0.5; for (let r = 0; r < 120; r += 1) { const x = 60 + k * 100 + Math.sin(a) * r, y = r; dr(x - r * 0.15, y, r * 0.3, 1, cols[k], 0.05); } }
      A.band.forEach((f, i) => { const b = Math.sin(t * 8 + i) > 0 ? 1 : 0; dimg(f, 100 + i * 50, 122 - f.height + 1 - b); });
      for (const [x, ph, k] of A.crowd) { const by = Math.max(0, Math.sin(t * 7 + ph)) * 3; for (let y = 0; y < 26; y++) for (let i = -8; i <= 8; i++) if ((i / 8) ** 2 + ((y - 6) / 7) ** 2 <= 1 || (y > 10 && Math.abs(i) < 9)) dp(x + i, 158 + y - by, '#0a0a12'); if (Math.sin(t * 7 + ph) > 0.7) dr(x - 2, 146 - by, 2, 10, '#0a0a12'); }
      dynEnd(0, 0); dynStart(); for (let k = 0; k < 3; k++) dglow(60 + k * 100 + Math.sin(t * 1.5 + k * 2) * 40, 110, 50, cols[k], 0.35, 1.4); dynEnd(0, 0, 'screen'); vignette(0.55); } };
  } else { { const B = new Buf(W + 20, H), e = 10; fillJobs(J, B, (x, y) => { if (y > 140) return pick(P('#2a2a30 #3a3a42 #4a4a54'), 0.4 + (y - 140) / 100 + (N2(x * 0.3, y * 0.3) - 0.5) * 0.2, x, y); return pick(BRICK, 0.3 + ((y % 6) === 5 || ((x + ((y / 6) | 0) % 2 * 6) % 12 === 0) ? -0.18 : 0) + (N1(x * 0.1, y * 0.1) - 0.5) * 0.1 - Math.abs(x - 170) / 800, x, y); }, 0, H, 30);
      J.push(() => { for (let k = 0; k < 6; k++) win(B, e + 20 + k * 52, 20, 30, 40, true, { arch: 1, fr: '#2a1810', sill: '#5a3a2a', g1: '#d8c8a0', g2: '#f0e8d0', g3: '#b0a080' });
        if (wahl === 'genoss') { shade(B, e + 60, 70, 200, 16, P('#5e1e26 #7a2a30 #9c3a3c'), (u, v) => 0.6 - v / 30 + ((u % 40) < 1 ? -0.2 : 0)); text(B, 'WORKERS CO.OP', e + 160 - textW('WORKERS CO.OP', 2) / 2, 73, hex('#f0cc70'), 2); }
        else { for (let k = 0; k < 2; k++) { const mx = e + 70 + k * 160; for (let y = 90; y < 140; y++) for (let x = -30; x <= 30; x++) B.set(mx + x, y, pick(P('#1a1a22 #2a2a36 #3e3e4e #56566a #74748a'), 0.5 - x / 80 - (y - 90) / 200 + ((x + 40) % 12 < 1 ? -0.2 : 0), x, y)); } }
        A.m0 = B.canvas(); });
      J.push(() => { A.arb = [['#3a4a6a #4e6a92 #6a8ab2 #8aa8cc', 'kappe'], ['#6a3a1a #9a5a2a #c07a3a #e0a060', 'kurz'], ['#2a5a3a #3a7a4e #5a9a6a #7aba8a', 'zopf'], ['#3a4a6a #4e6a92 #6a8ab2 #8aa8cc', 'kurz'], ['#7a2a3a #9a3a4a #c05a68 #e07a88', 'kappe']].map(([tp, hs], i) => [0, 1].map(k => figur({ h: 40, top: tp, bot: '#22303e #34465a #4a5e74', hs, hutF: '#6a4a10 #c89a2a #f0cc60', arm: k ? (wahl === 'genoss' ? 'winken' : 'vor') : 'unten', dir: i % 2 ? -1 : 1 })));
        A.thorne = figur({ h: 50, top: '#14141a #22222c #32323e #44445a', top2: '#c8c8d0 #e8e8f0 #ffffff', bot: '#0e0e14 #18181e #22222c', hs: 'hut', hutF: '#0a0a0e #14141a #22222a', hair: '#6a6a72 #9a9aa2', arm: 'vor', dir: 1 }); }); }
    s3 = { d: 3.6, draw(t) { blit(A.m0, -6 - t * 1.2, 0); dynStart();
      if (wahl === 'thorne') { for (let k = 0; k < 2; k++) { const mx = 70 + k * 160, rot = t * 6; for (let a = 0; a < 6.283; a += 0.7) { dr(mx + Math.cos(a + rot) * 18 - 1, 112 + Math.sin(a + rot) * 18 - 1, 3, 3, '#a8a8b8'); } dr(mx - 3, 109, 6, 6, '#d4a444'); for (let x = 0; x < 300; x += 10) dr(((x + t * 40) % 320), 138, 6, 3, '#5a5a6a'); }
        dimg(A.thorne, 20, 180 - A.thorne.height + 2); A.arb.slice(0, 3).forEach((f, i) => dimg(f[((t * 3 + i) | 0) % 2], 180 + i * 40, 180 - f[0].height + 2)); }
      else { A.arb.forEach((f, i) => { const up = t > 0.6 + i * 0.12; dimg(f[up ? 1 : 0], 30 + i * 58, 180 - f[0].height + 2 - (up ? Math.max(0, Math.sin(t * 6 + i)) * 2 : 0)); }); for (let i = 0; i < 30; i++) { const q = ((t * 0.6 + i / 30) % 1); dp(20 + (i * 37) % 300, q * 180, ['#f0cc70', '#c05048', '#fff6dc'][i % 3], ss(0.8, 1.2, t)); } }
      dynEnd(0, 0); dynStart(); dglow(160, 20, 140, '#ffd8a0', 0.25, 1.4); dynEnd(0, 0, 'screen'); vignette(0.5); } }; }
  // ===== 4 Schlussbild: das Werk in der Nacht =====
  { const B = new Buf(W + 20, H); skyFill(J, B, SKY, 130, H); J.push(() => { A.f0st = starsInto(B, 55, 60, 80, true); A.f0 = B.canvas(); }); }
  { const B = new Buf(W + 28, H); J.push(() => { farHills(B, 104, 6, HILL, 13, 30); A.f1 = B.canvas(); }); }
  { const B = new Buf(W + 40, H), o = 20, yb = 158, AF = { gl: [] }; J.push(() => { for (let x = 0; x < B.w; x++) for (let y = yb; y < H; y++) B.set(x, y, pick(GRAVD, 0.2 + (y - yb) / 80 + (N1(x * 0.2, y * 0.3) - 0.5) * 0.3, x, y)); }); werkHalle(J, B, o, yb, { licht: true, A: AF, wahl }); J.push(() => { A.f2 = B.canvas(); A.fgl = AF.gl; A.fs = AF.schlot; A.fsch = AF.schild; }); }
  const s4 = { d: 4.4, draw(t) { const pan = Math.sin((t / 4.4) * Math.PI * 0.5), p0 = -10 + pan * 2, p1 = -14 + pan * 3, p2 = -20 + pan * 6;
    blit(A.f0, p0, 0); dynStart(); for (const [x, y, ph] of A.f0st) dp(x, y, '#f0ecff', 0.4 + 0.6 * Math.max(0, Math.sin(t * 2.3 + ph * 3))); dynEnd(p0, 0, 'screen'); blit(A.f1, p1, 0); fogBand(FOG1, 100, 6, t, 0.35, p1); blit(A.f2, p2, 0);
    dynStart(); const [sx, sy] = A.fs, n = wahl === 'thorne' ? 9 : wahl === 'genoss' ? 5 : 0; for (let i = 0; i < n; i++) { const q = ((t * 0.3 + i / n) % 1), r = 3 + q * 12; dglow(sx + 20 + q * 70, sy - q * 34, Math.round(r + 1), wahl === 'thorne' ? '#8a8a96' : '#b8b8c4', 0.6 * (1 - q), 1.1); } dynEnd(p2, 0);
    dynStart(); A.fgl.forEach(([x, y, r, c, a], i) => dglow(x + 20, y, r, c, a * flick(t, i), 1.6)); if (A.fsch) dglow(A.fsch[0] + 20, A.fsch[1], 30, wahl === 'kultur' ? '#ff60c0' : '#ffd27a', 0.4 * (0.9 + 0.1 * Math.sin(t * 11)), 1.4);
    if (wahl === 'kultur') for (let k = 0; k < 3; k++) { const a = -1.2 + Math.sin(t * 0.8 + k * 2) * 0.5; for (let r = 0; r < 140; r += 2) dr(60 + k * 100 + Math.cos(a) * r, 120 + Math.sin(a) * r, 2, 2, ['#ff60c0', '#60e0ff', '#ffe060'][k], 0.08); } dynEnd(p2, 0, 'screen'); fogBand(FOG2, 140, -7, t, 0.3, p2); vignette(0.5); } };
  const C = { thorne: { de: 'Thorne & Sons übernimmt', en: 'Thorne & Sons takes over' }, genoss: { de: 'Die Genossenschaft der Arbeiter', en: 'The workers’ cooperative' }, kultur: { de: 'Bühne frei in der Kulturfabrik', en: 'Curtain up at the culture factory' } }[wahl];
  return { jobs: J, scenes: [s1, s2, s3, s4], ton: 'werk', cap: { klein: C, gross: { de: 'Hollow Works', en: 'Hollow Works' } } }; }; }
for (const w of ['thorne', 'genoss', 'kultur']) film('werk_' + w, werkFilm(w));
// ------------------------------------------------------------------------------------------------------
// BAHNHOF – „Wieder ein Bahnhof“ (Kapitel 3, Haltepunkt): neues Bahnsteigdach, die Lampe → Signal springt auf Grün → der Zug hält, Türen auf → Haltepunkt am Abend
// ------------------------------------------------------------------------------------------------------
function halt(J, B, ox, yb, o) { const A = o.A; J.push(() => { // Gleis unten, Bahnsteig, Dach auf Gusseisensäulen, Bank, Lampe, Schild
    for (let x = ox - 20; x < ox + W + 40; x++) { for (let y = yb; y < yb + 8; y++) B.set(x, y, pick(STONE, 0.6 - (y - yb) / 20 + ((x % 14) === 0 ? -0.2 : 0), x, y)); B.set(x, yb, pick(STONE, 0.9, x, 0)); for (let y = yb + 8; y < H; y++) B.set(x, y, pick(GRAVD, 0.2 + (N1(x * 0.4, y * 0.4) - 0.5) * 0.4 + (y - yb) / 100, x, y)); if (x % 9 < 6) for (let j = 0; j < 2; j++) B.set(x, yb + 14 + j, pick(WOOD, 0.4, x, j)); B.set(x, yb + 12, hex('#8a8a94')); B.set(x, yb + 13, hex('#4a4a54')); B.set(x, yb + 20, hex('#9a9aa4')); B.set(x, yb + 21, hex('#4a4a54')); }
    const x0 = ox + 60, x1 = ox + 260, ry = yb - 54; for (let x = x0; x <= x1; x += 40) for (let y = ry; y < yb; y++) { B.set(x, y, hex('#2a4a3a')); B.set(x + 1, y, hex('#4a7a5a')); B.set(x + 2, y, hex('#1a3028')); }
    for (let j = 0; j < 10; j++) for (let x = x0 - 12 - j; x <= x1 + 12 + j; x++) B.set(x, ry - 10 + j, pick(o.alt ? RUINR : P('#5e1e26 #7a2a30 #9c3a3c #c05048'), 0.55 - j * 0.03 + ((x % 6) === 0 ? -0.1 : 0) + (o.alt && N1(x * 0.2, j * 0.3) > 0.65 ? -0.4 : 0), x, j)); for (let x = x0 - 22; x <= x1 + 22; x += 4) for (let j = 0; j < 3; j++) B.set(x + j * 0.5, ry + j, hex(o.alt ? '#3a3a34' : '#f4ecd8'));
    const sx = ox + 160, sg = o.alt ? 'F GW CK' : 'FOGWICK'; shade(B, sx - 30, ry + 6, 60, 11, o.alt ? P('#2a2622 #3d3a34') : P('#0c1a3a #12264e #1a3462'), (u, v) => 0.55 - v / 30); text(B, sg, sx - textW('FOGWICK') / 2, ry + 9, hex(o.alt ? '#7a7464' : '#f4ecd8'));
    for (let k = 0; k < 2; k++) { const bx = ox + 90 + k * 140; for (let i = 0; i < 26; i++) { B.set(bx + i, yb - 9, pick(WOOD, 0.7, i, 0)); B.set(bx + i, yb - 15, pick(WOOD, 0.6, i, 0)); B.set(bx + i, yb - 16, pick(WOOD, 0.5, i, 0)); } for (const lx of [bx + 2, bx + 23]) for (let j = 0; j < 9; j++) B.set(lx, yb - j, hex('#1a1418')); }
    const lx = ox + 200; for (let j = 0; j < 40; j++) { B.set(lx, yb - j, hex('#1a1418')); B.set(lx + 1, yb - j, hex('#2c2428')); } for (let j = 0; j < 6; j++) for (let i = -3; i <= 4; i++) B.set(lx + i, yb - 46 + j, hex(j === 0 || j === 5 || i === -3 || i === 4 ? '#241a1c' : o.licht ? '#ffd27a' : '#3a4050')); A.lampe = [lx - ox, yb - 43];
    if (o.licht) A.gl.push([lx - ox, yb - 43, 40, '#ffb050', 0.5, 1], [lx - ox, yb - 43, 12, '#ffe0a0', 0.55, 1]);
    // Signal rechts
    const gx = ox + 300; for (let j = 0; j < 50; j++) B.set(gx, yb - j, hex('#1a1418')); for (let j = 0; j < 16; j++) for (let i = -4; i <= 4; i++) B.set(gx + i, yb - 66 + j, hex('#14141a')); A.signal = [gx - ox, yb - 62];
  }); }
film('bahnhof', () => { const J = [], A = { gl: [] }; common(J);
  { const B = new Buf(W + 20, H); skyFill(J, B, SKYD, 160, H, 0.1); J.push(() => { A.h0 = B.canvas(); }); }
  { const B = new Buf(W + 28, H); J.push(() => { farHills(B, 96, 6, HILLD, 15, 40); A.h1 = B.canvas(); }); }
  { const B = new Buf(W + 40, H), o = 20, A1 = { gl: [] }; halt(J, B, o, 140, { alt: true, A: A1 }); J.push(() => { A.h2 = B.canvas(); }); const B2 = new Buf(W + 40, H); halt(J, B2, o, 140, { alt: false, A: { gl: [] } }); J.push(() => { A.h2b = B2.canvas(); }); }
  J.push(() => { A.arb = [0, 1].map(k => figur({ h: 24, top: '#e08a20 #f0a030 #ffc050 #ffe080', bot: '#22303e #34465a #4a5e74', hs: 'kappe', hutF: '#c8a020 #f0cc40 #fff080', arm: k ? 'hoch' : 'vor', dir: 1 })); });
  const s1 = { d: 3.5, draw(t) { const pan = Math.sin((t / 3.5 - 0.5) * Math.PI), p0 = -10 - pan * 1.2, p1 = -14 - pan * 2.6, p2 = -20 - pan * 5; blit(A.h0, p0, 0); dynStart(); dglow(260, 110, 100, '#ffa060', 0.45, 1.5); dynEnd(p0, 0, 'screen'); blit(A.h1, p1, 0); fogBand(FOGW, 90, 6, t, 0.3, p1); blit(A.h2, p2, 0);
    const fw = Math.round(ss(0.2, 3.2, t) * 250); if (fw > 0) X.drawImage(A.h2b, 20 + 36, 140 - 66, fw, 26, Math.round((p2 + 56) * S), (140 - 66) * S, fw * S, 26 * S);
    dynStart(); const pa = (t * 2.2) % 1 < 0.5 ? 1 : 0; dimg(A.arb[pa], 56 + fw - 18, 140 - 70 - 22); puff(56 + fw - 4, 140 - 66, ((t * 2.2) % 1) - 0.05, '#e8d8b8', 5); dynEnd(p2, 0); vignette(0.5); } };
  // ===== 2 Signal springt auf Grün =====
  { const B = new Buf(W + 16, H), e = 8; skyFill(J, B, SKY, 160, H, 0.1); J.push(() => { for (let y = 0; y < H; y++) for (let i = -6; i <= 6; i++) B.set(e + 160 + i, y + 100, pick(P('#0e0e14 #1a1a22 #2a2a34'), 0.5 - i / 20, i, y));
      for (let y = 10; y < 110; y++) for (let x = -34; x <= 34; x++) { const r = Math.min(Math.abs(x) - 26, Math.abs(y - 60) - 42); B.set(e + 160 + x, y, pick(P('#08080c #101018 #1a1a24 #262634'), 0.5 - x / 90 + (r > -3 ? 0.25 : 0), x, y)); }
      for (const cy of [36, 82]) for (let y = -16; y <= 16; y++) for (let x = -16; x <= 16; x++) { const d = Math.hypot(x, y); if (d > 16) continue; B.set(e + 160 + x, cy + y, d > 13 ? pick(P('#1a1a22 #3a3a48 #5a5a6a'), 0.6 - y / 40, x, y) : hex(cy < 50 ? '#3a0c0c' : '#0c2a14')); } A.s0 = B.canvas(); }); }
  const s2 = { d: 3.0, draw(t) { blit(A.s0, -4 - t, 0); dynStart(); const g = t > 1.0, rr = !g; if (rr) { for (let y = -12; y <= 12; y++) for (let x = -12; x <= 12; x++) if (x * x + y * y <= 144) dp(156 + x, 36 + y, x * x + y * y < 30 ? '#ffd0c0' : '#e02a20'); } else for (let y = -12; y <= 12; y++) for (let x = -12; x <= 12; x++) if (x * x + y * y <= 144) dp(156 + x, 82 + y, x * x + y * y < 30 ? '#e0ffe0' : '#30e060');
    dynEnd(0, 0); dynStart(); if (rr) dglow(156, 36, 40, '#ff3020', 0.55, 1.4); else dglow(156, 82, 46, '#30ff70', 0.6 * (0.9 + 0.1 * Math.sin(t * 20)), 1.4); dynEnd(0, 0, 'screen'); fogBand(FOG1, 120, 8, t, 0.35, 0); vignette(0.55); } };
  // ===== 3 Der Zug hält, Türen auf, Leute steigen aus (Blick vom Bahnsteig) =====
  { const B = new Buf(W + 40, H); skyFill(J, B, SKYD, 160, H, 0.15); J.push(() => { farHills(B, 88, 6, HILLD, 15, 40); for (let x = 0; x < B.w; x++) for (let y = 128; y < H; y++) B.set(x, y, pick(GRAVD, 0.15 + (N1(x * 0.4, y * 0.4) - 0.5) * 0.3, x, y)); for (let x = 0; x < B.w; x++) { B.set(x, 132, hex('#8a8a94')); B.set(x, 133, hex('#4a4a54')); } A.z0 = B.canvas(); });
    { const F2 = new Buf(W + 40, H); J.push(() => { for (let y = 140; y < H; y++) for (let x = 0; x < F2.w; x++) { let v = 0.45 + (y - 140) / 120 + (N2(x * 0.3, y * 0.3) - 0.5) * 0.15; if (y < 143) v = 0.95 - (y - 140) * 0.2; else if (((y - 143) % 9) === 0 || ((x + ((y - 143) / 9 | 0) * 7) % 16) === 0) v -= 0.18; F2.set(x, y, pick(STONE, v, x, y)); }
        for (let x = 0; x < F2.w; x += 2) F2.set(x, 144, hex('#f0e8c8'));
        for (const px of [40, 300]) { for (let y = 0; y < 140; y++) { F2.set(px, y + 12, hex('#2a4a3a')); F2.set(px + 1, y + 12, hex('#4a7a5a')); F2.set(px + 2, y + 12, hex('#1a3028')); } } for (let x = 0; x < F2.w; x++) for (let j = 0; j < 12; j++) F2.set(x, j, pick(P('#5e1e26 #7a2a30 #9c3a3c #c05048'), 0.6 - j * 0.04 + ((x % 6) === 0 ? -0.1 : 0), x, j)); for (let x = 0; x < F2.w; x += 4) for (let j = 0; j < 3; j++) F2.set(x + j * 0.5, 12 + j, hex('#f4ecd8'));
        const lx = 262; for (let j = 0; j < 70; j++) { F2.set(lx, 170 - j, hex('#1a1418')); F2.set(lx + 1, 170 - j, hex('#2c2428')); } for (let j = 0; j < 7; j++) for (let i = -3; i <= 4; i++) F2.set(lx + i, 100 - 7 + j, hex(j === 0 || j === 6 || i === -3 || i === 4 ? '#241a1c' : '#ffd27a')); A.zl = [lx, 97];
        A.zfg = F2.canvas(); }); }
    { const b = new Buf(420, 70); J.push(() => { for (let k = 0; k < 2; k++) { const x0 = k * 212; shade(b, x0, 6, 206, 54, P('#0a2a3a #124058 #1a5674 #2a6e90 #4a8ab0'), (u, v) => 0.6 - v / 120 + (v > 40 && v < 44 ? 0.3 : 0) - (u < 2 || u > 203 ? 0.3 : 0)); for (let x = x0 + 2; x < x0 + 204; x++) for (let j = 0; j < 6; j++) b.set(x, j, pick(P('#2a2a30 #4a4a54 #6a6a78'), 0.5 + j / 12, x, j)); for (let w2 = 0; w2 < 7; w2++) { const wx = x0 + 12 + w2 * 27; if (w2 === 3) { shade(b, wx, 14, 18, 44, P('#0a2a3a #124058 #1a5674'), (u, v) => 0.4 - (u === 0 || u === 17 ? 0.2 : 0) + (u === 8 ? -0.2 : 0)); A['tur' + k] = [wx, 14]; continue; } win(b, wx, 14, 18, 16, true, { fr: '#0a1a24', sill: false, cross: false, g1: '#f0d8a0', g2: '#fff6d8', g3: '#d8b878' }); } text(b, 'FOGWICK', x0 + 100 - textW('FOGWICK') / 2, 36, hex('#e8d8a8')); } A.zug = b.canvas(); }); }
    J.push(() => { A.aus = [['#7a2a3a #9a3a4a #c05a68 #e07a88', 'zopf', null, 50], ['#2a2a22 #4a4a3a #6a6a52 #8a8a6e', 'hut', '#3a1a0c #6a3a18 #9a5a28 #c08040', 54]].map(([tp, hs, kf, h]) => [0, 2].map(st => figur({ h, top: tp, hs, koffer: kf, bot: '#1a1a26 #2a2a3a #3c3c50', step: st, dir: -1 }))); A.schaffner = figur({ h: 56, top: '#0c1a3a #12264e #1a3462 #24447a', bot: '#0c1424 #141e34', hs: 'kappe', hutF: '#0c1a3a #12264e #1a3462', knoepfe: 1, arm: 'winken', dir: -1 }); }); }
  const s3 = { d: 3.8, draw(t) { blit(A.z0, -20, 0); const zx = lerp(330, 10, ss(0, 1.6, t)); dynStart(); dimg(A.zug, zx, 72);
    const [tdx, tdy] = A.tur0, op = ss(1.8, 2.2, t); if (op > 0) dr(zx + tdx + 1, 72 + tdy, Math.round(16 * op), 44, '#fff0c8', 0.85); dynEnd(0, 0);
    blit(A.zfg, -20, 0); dynStart(); dglow(A.zl[0] - 20, A.zl[1], 36, '#ffb050', 0.45 * flick(t, 1), 1.6); dynEnd(0, 0, 'screen');
    dynStart(); A.aus.forEach((fr, i) => { const q = t - 2.2 - i * 0.45; if (q < 0) return; const x = zx + tdx + 2 - q * 46 - i * 6 - fr[0].width / 2 + 8, a = cl(q * 4, 0, 1); dimg(fr[((q * 6) | 0) % 2], x, 176 - fr[0].height + 1, a); });
    dimg(A.schaffner, 236, 178 - A.schaffner.height + 1); dynEnd(0, 0); if (t < 1.8) fogBand(FOG2, 100, -30, t, 0.25 * (1.8 - t), 0); vignette(0.5); } };
  // ===== 4 Schlussbild: Haltepunkt am Abend, Lampe brennt, Zug fährt weiter =====
  { const B = new Buf(W + 20, H); skyFill(J, B, SKYD, 140, H, -0.05); J.push(() => { A.f0st = starsInto(B, 61, 40, 50, true); A.f0 = B.canvas(); }); }
  { const B = new Buf(W + 28, H); J.push(() => { farHills(B, 96, 6, HILLD, 17, 40); A.f1 = B.canvas(); }); }
  { const B = new Buf(W + 40, H), o = 20, AF = { gl: [] }; halt(J, B, o, 140, { alt: false, licht: true, A: AF }); J.push(() => { A.f2 = B.canvas(); A.fgl = AF.gl; A.fsig = AF.signal; }); }
  const s4 = { d: 4.4, draw(t) { const pan = Math.sin((t / 4.4) * Math.PI * 0.5), p0 = -10 + pan * 2, p1 = -14 + pan * 3, p2 = -20 + pan * 6;
    blit(A.f0, p0, 0); dynStart(); for (const [x, y, ph] of A.f0st) dp(x, y, '#f0ecff', 0.35 + 0.5 * Math.max(0, Math.sin(t * 2.3 + ph * 3))); dglow(270, 120, 110, '#ff9050', 0.4, 1.5); dynEnd(p0, 0, 'screen'); blit(A.f1, p1, 0); fogBand(FOG1, 90, 6, t, 0.3, p1); blit(A.f2, p2, 0);
    dynStart(); dimg(A.zug, lerp(20, -460, ss(0.3, 3.6, t)) + 20, 140 - 46 + 4); dynEnd(p2, 0);
    dynStart(); A.fgl.forEach(([x, y, r, c, a], i) => dglow(x + 20, y, r, c, a * flick(t, i), 1.6)); dglow(A.fsig[0] + 20, A.fsig[1], 12, '#30ff70', 0.6, 1.3); dynEnd(p2, 0, 'screen'); fogBand(FOG2, 130, -7, t, 0.3, p2); vignette(0.5); } };
  return { jobs: J, scenes: [s1, s2, s3, s4], cap: { klein: { de: 'Wieder ein Bahnhof', en: 'A station again' }, gross: { de: 'Fogwick Halt', en: 'Fogwick Halt' } } }; });
// ======================================================================================================
// Abspieler
// ======================================================================================================
const BUILT = {}, QUEUE = [], STAT = { n: 0, sum: 0, max: 0, over: 0, job: 0, jobAt: '' };
function prep(id) { if (BUILT[id] || !FILMS[id]) return BUILT[id] || null; const F = FILMS[id](); F.id = id;
  F.scenes.forEach(sc => [0.05, 0.6, 1.2, 1.7, 2.3, sc.d - 0.05].forEach(t => F.jobs.push(() => { const k = X; if (!SCR) { [SCR] = mk(W * S, H * S); } X = SCR.getContext('2d'); try { sc.draw(t); } finally { X = k; } })));
  F.jobs.push(() => { if (!OFF) { [OFF, og] = mk(W * S, H * S); } });
  F.left = F.jobs.slice(); F.ready = false; BUILT[id] = F; return F; }
let SCR = null;
function work(F, ms) { const t0 = performance.now(); while (F.left.length && performance.now() - t0 < ms) { const j = F.left.shift(), a = performance.now(); try { j(); } catch (e) { console.warn('eroeffnungsfilm', e); } const d = performance.now() - a; if (d > STAT.job) { STAT.job = d; STAT.jobAt = (F.id || '') + '#' + (F.jobs.length - F.left.length - 1); } } if (!F.left.length) F.ready = true; return F.ready; }
let idleOn = false;
function idlePump() { idleOn = false; const F = QUEUE.find(f => !f.ready); if (!F) return; if (PLAY) { idleOn = true; setTimeout(idlePump, 200); return; } work(F, 6); idleOn = true; (window.requestIdleCallback ? requestIdleCallback(idlePump, { timeout: 400 }) : setTimeout(idlePump, 60)); }
function prewarm(id) { const F = prep(id); if (!F || F.ready) return; if (!QUEUE.includes(F)) QUEUE.push(F); if (!idleOn) { idleOn = true; setTimeout(idlePump, 50); } }
let PLAY = null, CSS = 0;
const tx = o => (o && (o[window.LANG] || o.de)) || '';
const TX = { skip: { de: 'Tippen: überspringen', en: 'Tap to skip' } };
function css() { if (CSS) return; CSS = 1; const s = document.createElement('style');
  s.textContent = '#eof{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:transparent;touch-action:none;cursor:pointer}'
    + '#eof .eof-box{position:relative;width:min(94vw,calc((100vh - 70px)*1.7778),880px);aspect-ratio:16/9;border:4px solid var(--wood,#8a5228);border-radius:10px;box-shadow:0 0 0 3px var(--woodD,#5a3010),0 10px 0 2px rgba(20,8,2,.5);background:#000;overflow:hidden;opacity:0;transform:scale(.96);transition:opacity .35s,transform .35s}'
    + '#eof.on .eof-box{opacity:1;transform:none}#eof canvas{display:block;width:100%;height:100%;image-rendering:pixelated}'
    + '#eof .eof-cap{position:absolute;left:0;right:0;bottom:0;padding:6px 10px 8px;text-align:center;font-family:Px,monospace;color:#fff6dc;text-shadow:0 2px 0 #2a1406,0 0 6px #000;opacity:0;transition:opacity .5s;font-size:clamp(15px,3.6vmin,26px);line-height:1.1}'
    + '#eof .eof-cap small{display:block;font-size:.72em;color:#f0c870}#eof .eof-cap.on{opacity:1}'
    + '#eof .eof-skip{position:absolute;right:8px;top:6px;font-family:Px,monospace;font-size:12px;color:#fff6dc;opacity:.55;text-shadow:0 1px 0 #000}';
  document.head.appendChild(s); }
let OFF = null, og = null;
function drawFade(fn, a) { if (a >= 1) { fn(); return; } if (!OFF) { [OFF, og] = mk(W * S, H * S); } og.globalAlpha = 1; og.globalCompositeOperation = 'source-over'; og.fillStyle = '#000'; og.fillRect(0, 0, OFF.width, OFF.height); X = og; fn(); X = XM; X.globalAlpha = a; X.drawImage(OFF, 0, 0); X.globalAlpha = 1; }
const XF = 0.45;
function timeline(F) { let t = 0; F.at = F.scenes.map((s, i) => { const a = t; t += s.d - (i < F.scenes.length - 1 ? XF : 0); return a; }); F.capAt = F.at[F.at.length - 1] + 0.5; F.total = t; }
function frame(F, T) { X = XM; X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.fillStyle = '#000'; X.fillRect(0, 0, W * S, H * S);
  F.scenes.forEach((s, i) => { const a = F.at[i], e = a + s.d; if (T < a || T >= e + (i === F.scenes.length - 1 ? 99 : 0)) return; const lt = Math.min(T - a, s.d); if (i === 0) s.draw(lt); else drawFade(() => s.draw(lt), ss(a, a + XF, T)); }); }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const SFILM = () => !!(window.SPURFILM && SPURFILM.playing);
function play(id, done, opt) {
  const F = prep(id); if (!F || PLAY || SFILM()) return false; opt = opt || {};
  css(); const el = document.createElement('div'); el.id = 'eof'; el.dataset.open = '1';   // data-open: Dialog-Warteschlangen (story.js uiBusy) warten
  el.innerHTML = '<div class="eof-box"><canvas width="' + W * S + '" height="' + H * S + '"></canvas><div class="eof-cap"></div><div class="eof-skip"></div></div>';
  document.body.appendChild(el); const cv = el.querySelector('canvas'); XM = cv.getContext('2d'); XM.imageSmoothingEnabled = false; X = XM; XM.fillStyle = '#000'; XM.fillRect(0, 0, cv.width, cv.height);
  el.querySelector('.eof-skip').textContent = tx(TX.skip); const cap = el.querySelector('.eof-cap'), C = (opt.cap || F.cap || {}); cap.innerHTML = '<small>' + esc(tx(C.klein)) + '</small>' + esc(tx(C.gross));
  let t0 = 0, raf = 0, end = false; const wasD = window.G && G.dialogOpen; if (window.G) G.dialogOpen = true;
  try { window.ui && ui.tempo1 && ui.tempo1('eroeffnung'); } catch (e) { /* egal */ }
  PLAY = { id, el, get t() { return t0 ? (performance.now() - t0) / 1000 : 0; } };
  const snd = 'film_' + (F.ton || id); let sndOn = false;   // gemeinsamer Ton je Familie (Werk: film_werk)
  const fin = () => { if (end) return; end = true; cancelAnimationFrame(raf); try { if (sndOn && window.SND && SND.amb && SND.amb.scene === snd) SND.sceneEnd(); } catch (e) { /* egal */ }
    el.classList.remove('on'); setTimeout(() => el.remove(), 320); PLAY = null; if (window.G) G.dialogOpen = !!wasD; try { window.ui && ui.tempoZurueck && ui.tempoZurueck('eroeffnung'); } catch (e) { /* egal */ }
    try { done && done(); } catch (e) { console.error(e); } setTimeout(dialogeNachholen, 350); };
  const stop = e => { e.stopPropagation(); e.preventDefault(); };
  el.addEventListener('pointerdown', e => { stop(e); if (t0) fin(); }); el.addEventListener('click', stop); el.addEventListener('pointerup', stop);
  const tick = () => { if (end) return; if (!F.ready) { work(F, 8); raf = requestAnimationFrame(tick); return; } if (!F.at) timeline(F);
    if (!t0) { t0 = performance.now(); el.classList.add('on'); try { sndOn = !!(window.SND && SND.scene && SND.scene(snd, { max: F.total + 1 })); } catch (e) { /* egal */ } }
    const T = (performance.now() - t0) / 1000, f0 = performance.now(); try { frame(F, T); } catch (e) { console.warn('eroeffnungsfilm', e); fin(); return; }
    const fd = performance.now() - f0; STAT.n++; STAT.sum += fd; if (fd > STAT.max) STAT.max = fd; if (fd > 50) STAT.over++; if (T >= F.capAt) cap.classList.add('on'); if (T >= F.total) { fin(); return; } raf = requestAnimationFrame(tick); };
  raf = requestAnimationFrame(tick); return true; }
function still(id, T, cv) { const F = prep(id); if (!F) return null; while (!F.ready) work(F, 1000); if (!F.at) timeline(F); const keep = XM; XM = cv.getContext('2d'); XM.imageSmoothingEnabled = false; frame(F, T); XM = keep; X = keep; return { total: F.total, capAt: F.capAt, cap: F.cap }; }
// ======================================================================================================
// Auslöser: frische Ereignisse dieser Sitzung → Film steht an → startet, sobald nichts anderes läuft
// ======================================================================================================
const PEND = []; let HELD = [], heldT = 0;
const busy = () => { try { const sh = document.getElementById('sheet'); return !!(window.ui && ui.open) || !!(window.G && (G.ghost || G.tool)) || !!(window.STORY && STORY.showing && !HELD.some(h => h[1] && h[1][0] === STORY.showing)) || !!(window.REGIE && REGIE.busy) || !!(sh && !sh.hidden) || !!document.getElementById('sfb-panel') || !!document.querySelector('#kdlg,.fd-card,#gb-card,.k-open') || SFILM(); } catch (e) { return true; } };   // 28-EROEFFNUNG: eine offene Lern-Karte (nicht modal, bleibt bis zum Wegtippen) hält den Film nicht auf   // 28-HAENGER: ein vom Film selbst zurückgehaltener Dialog zählt nicht als belegt (sonst Sperre bis zur 20-s-Notbremse)
function ausloesen(id, opt) { if (!FILMS[id] || PEND.some(p => p.id === id) || (PLAY && PLAY.id === id)) return false; PEND.push({ id, opt: opt || {}, t0: performance.now() }); prewarm(id);
  // die Karte des gerade hergerichteten Gebäudes (oder das Ruinen-Fenster) schließen – der Spieler hat seine Aktion beendet
  setTimeout(() => { try { if (window.ui && ['binfo', 'k3hotel', 'k3werk', 'k3weiche'].includes(ui.open)) ui.close(); } catch (e) { /* egal */ } }, 60); pump(); return true; }
let pumpT = 0;
function pump() { clearTimeout(pumpT); if (!PEND.length) return; const p = PEND[0];
  if (performance.now() - p.t0 > 90000) { PEND.shift(); return pump(); }   // nie ewig warten
  const pf = BUILT[p.id], fertig = !pf || pf.ready || performance.now() - p.t0 > 4000;   // 28-HAENGER: erst starten, wenn vorab gebaut (sonst unsichtbare Sperre ohne Bild)
  if (!PLAY && fertig && performance.now() - p.t0 > 600 && !busy()) { PEND.shift(); if (!play(p.id, null, p.opt)) { PEND.unshift(p); } }
  pumpT = setTimeout(pump, 150); }
// Dialoge, die während des Films (oder solange er ansteht) kommen, warten und erscheinen danach der Reihe nach
const filmAn = () => !!PLAY || PEND.length > 0;
function dialogHaken() { const u = window.ui; if (!u || u._eofDlg || typeof u.dialog !== 'function') return; const orig = u.dialog; u._eofDlg = 1;
  u.dialog = function (d) { if (PLAY || (filmAn() && !(d && d.choices && d.choices.length && !d.auto))) { HELD.push([this, arguments]); return undefined; } return orig.apply(this, arguments); }; u.dialog._orig = orig; }   // 28-HAENGER: zurückgehaltener Dialog blockiert den Film nicht mehr; Fenster mit Auswahl (Spieler hat getippt) kommen sofort, der Film wartet
function dialogeNachholen() { if (filmAn()) return; clearTimeout(heldT); if (!HELD.length) return; if (document.getElementById('kdlg')) { heldT = setTimeout(dialogeNachholen, 300); return; }
  const [ctx, args] = HELD.shift(); try { window.ui.dialog._orig.apply(ctx, args); } catch (e) { console.warn('eroeffnungsfilm dialog', e); } if (HELD.length) heldT = setTimeout(dialogeNachholen, 400); }
// Regie-Szenen während eines Films zurückstellen (Rathaus/Sternwarte haben eine eigene kurze Kamerafahrt – die läuft vor dem Film)
// Ereignisse → Film
const RENO_FILM = { hotel: 'hotel', rathaus: 'rathaus', baeckerei: 'baeckerei' };
let gesehenZu = null;   // Sternwarte: in dieser Sitzung geschlossen gesehen?
function anschluss() { if (!window.G || !G.on || anschluss._ok) return; anschluss._ok = 1; dialogHaken();
  G.on('event', e => { try { if (!G.S) return;
    if (e.type === 'renovated' && e.b && RENO_FILM[e.b.t]) ausloesen(RENO_FILM[e.b.t]);
    if (e.type === 'k3werk' && !e.wechsel && e.wahl) ausloesen('werk_' + e.wahl);
    if (e.type === 'upgraded' && e.b && e.b.t === 'bushalt' && (e.from || 1) === 1 && (+G.S.flags.kapitel || 1) >= 3) ausloesen('bahnhof');
  } catch (x) { console.warn('eroeffnungsfilm', x); } }); }
// Sternwarte (story-k2.js sternReno: kein Ereignis) – Wechsel geschlossen → offen in dieser Sitzung beobachten
function sternBlick() { try { if (!window.G || !G.S || !FILMS.sternwarte) return; const b = G.S.b.find(x => x.t === 'sternwarte'); if (!b) return; if (b.closed) { gesehenZu = b.id; prewarm('sternwarte'); return; } if (gesehenZu === b.id) { gesehenZu = null; ausloesen('sternwarte'); } } catch (e) { /* egal */ } }
// Vorab bauen, solange ein Bau kurz vor dem Herrichten steht (in kleinen Häppchen im Leerlauf)
function vorab() { try { if (!window.G || !G.S || PLAY) return; const f = G.S.flags || {}, bs = G.S.b;
  if (!f.reno_hotel && (+f.kapitel || 1) >= 3 && FILMS.hotel) prewarm('hotel');
  if (!f.reno_rathaus && FILMS.rathaus && bs.some(b => b.t === 'rathaus' && b.closed)) prewarm('rathaus');
  if (!f.reno_baeckerei && FILMS.baeckerei && bs.some(b => b.t === 'baeckerei' && b.closed)) prewarm('baeckerei');
  } catch (e) { /* egal */ } }
setInterval(() => { anschluss(); sternBlick(); }, 700); setInterval(vorab, 4000); setTimeout(anschluss, 300);
window.EROEFFNUNG = { stat: STAT, has: id => !!FILMS[id], ids: () => Object.keys(FILMS), play, prewarm, still, ausloesen, get playing() { return PLAY ? PLAY.id : null; }, get wartet() { return PEND.map(p => p.id); }, _built: BUILT, W, H, S };
})();
