// spurfilm.js – 27B-FILM: Spuren-Filmchen. Beim Finden einer Orts-Spur (Lupe antippen) läuft ein kleiner Pixel-Film:
// ein Eingangsbild mit leichtem Schwenk und Bewegung (Nebel, Licht, Blätter), danach 3–4 Einzelbilder, als Schluss das Spurbild (js/spurbild.js).
// Eigene kleine Leinwand (320×180 Bildpunkte, doppelt gezeichnet), Antippen überspringt, nie über eine laufende Aktion.
// Leistung: alle festen Ebenen werden vorab in kleinen Häppchen gebaut (je Häppchen wenige ms), solange eine Lupe auf der Karte steht;
// je Bild werden nur fertige Ebenen kopiert und ein paar Punkte gesetzt.
// API: window.SPURFILM = { has(id), play(id, label, done) -> true, wenn ein Film läuft; prewarm(id); welt(objs, startTer, cut) }
// Schlüssel = Spur-Kennung (sp.id): halt, theke, hang, tisch, quill, mantel (Fälle 1–3), tor, uhr, kreuz, zimmer, karte, buch (Fälle 4–6)
(() => {
'use strict';
const W = 320, H = 180, S = 2;
// ---------- Grundlagen ----------
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }
const lerp = (a, b, t) => a + (b - a) * t, cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16), bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
function noise2(seed) { const r = rng(seed), P = []; for (let i = 0; i < 512; i++) P.push(r()); const v = (x, y) => P[((x * 73856093) ^ (y * 19349663)) & 511];
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf); return lerp(lerp(v(xi, yi), v(xi + 1, yi), u), lerp(v(xi, yi + 1), v(xi + 1, yi + 1), u), w); }; }
const N1 = noise2(7), N2 = noise2(19), N3 = noise2(41), fbm = (x, y) => N1(x, y) * 0.55 + N2(x * 2.1, y * 2.1) * 0.3 + N3(x * 4.3, y * 4.3) * 0.15;
const P = s => s.split(' ').map(hex);
function pick(pal, v, x, y) { v = cl(v, 0, 0.999) * (pal.length - 1); const i = Math.floor(v), f = v - i; return pal[i + (f > bay(x, y) ? 1 : 0)] || pal[pal.length - 1]; }
// Pixel-Puffer für feste Ebenen
class Buf { constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); }
  set(x, y, c, a) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4, d = this.d; if (a == null || a >= 1) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; return; }
    const oa = d[i + 3] / 255, na = a + oa * (1 - a); if (na <= 0) return; d[i] = (c[0] * a + d[i] * oa * (1 - a)) / na; d[i + 1] = (c[1] * a + d[i + 1] * oa * (1 - a)) / na; d[i + 2] = (c[2] * a + d[i + 2] * oa * (1 - a)) / na; d[i + 3] = na * 255; }
  has(x, y) { x |= 0; y |= 0; return x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[(y * this.w + x) * 4 + 3] > 0; }
  rect(x, y, w, h, c, a) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, a); }
  canvas() { const [c, g] = mk(this.w, this.h); g.putImageData(new ImageData(this.d, this.w, this.h), 0, 0); if (!WARM) WARM = mk(4, 4)[1]; WARM.drawImage(c, 0, 0, 1, 1); return c; } }   // einmal benutzen: Umwandlung passiert gleich im Bau-Häppchen
let WARM = null;
// Fläche zeilenweise füllen, in Häppchen (je n Zeilen ein Auftrag)
function fillJobs(J, B, fn, y0, y1, n) { y0 = y0 || 0; y1 = y1 == null ? B.h : y1; n = n || 45; for (let a = y0; a < y1; a += n) { const b = Math.min(y1, a + n), s = a; J.push(() => { for (let y = s; y < b; y++) for (let x = 0; x < B.w; x++) { const c = fn(x, y); if (c) B.set(x, y, c); } }); } }
// ---------- Bausteine ----------
const SKY = P('#0b0d26 #12143a #1a1a48 #241f52 #2f2758 #3b2f5e'), SKYD = P('#141a3a #22284e #3a3a62 #5e4a6a #8a5a62 #c07a5e #e8a668'), SKYT = P('#5a7ab8 #7a96c8 #9ab2d6 #bccbe0 #e2dcd0 #f4e4c4');
const LEAF = P('#0c1519 #132228 #1a3033 #24413f #33564f #4c7466 #7fa08a'), LEAFW = P('#3a2a1c #5c3e20 #8a5a26 #c08436'), LEAFD = P('#2a4a2a #3a6232 #52803a #6e9c44 #9cc060 #d8e8a0');
const BARK = P('#120c10 #1e1418 #2c1f22 #3d2c2a #56403a'), GRASS = P('#0c1716 #12211e #1a2e27 #253d31 #35523e'), GRASSD = P('#2a4422 #3a5a2a #4e7032 #64863c #84a24c');
const DIRT = P('#17121a #221a22 #2f2429 #3f3130 #554238 #6e5640'), HILL = P('#0e0f24 #15162f #1c1d3b #262850 #353868');
const WOOD = P('#140c08 #24160e #3a2414 #563620 #74492a #946034 #b67c44 #d49c5c'), PAPER = P('#8a7a5a #b8a682 #d8c8a2 #eadfb8 #f6ecd2 #fffbea');
const STONE = P('#16141c #22202a #302c36 #403a44 #554e56 #6e666c'), BRICKP = P('#2a1210 #44201a #5e2e22 #7a3c2a #9c4c38 #b8664a');
function shade(B, x0, y0, w, h, pal, fn) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const v = fn(x - x0, y - y0, x, y); if (v != null) B.set(x, y, pick(pal, v, x, y)); } }
function clump(B, cx, cy, r, o) { o = o || {}; const lx = o.lx == null ? -0.55 : o.lx, ly = o.ly == null ? -0.8 : o.ly, pal = o.pal || LEAF, seed = o.seed || (cx * 31 + cy * 7 | 0);
  for (let y = Math.floor(cy - r * 1.3); y <= cy + r * 1.3; y++) for (let x = Math.floor(cx - r * 1.3); x <= cx + r * 1.3; x++) {
    const dx = x - cx, dy = y - cy, dd = dx * dx + dy * dy, n = fbm(x * 0.18 + seed % 97, y * 0.18), edge = r * (0.78 + n * 0.5); if (dd > edge * edge) continue;
    const d = Math.sqrt(dd) || 1; let v = ((dx / d) * lx + (dy / d) * ly) * (d / edge) * 0.55 + 0.42 + (N3(x * 0.5, y * 0.5) - 0.5) * 0.38; v += (o.bright || 0); v *= (o.dim == null ? 1 : o.dim);
    if (((x * 7 + y * 13) & 7) === 0) v -= 0.12; let c = pick(pal.slice(0, o.maxi || pal.length), v, x, y);
    if (o.warm) { const wx = o.warm[0] - x, wy = o.warm[1] - y, wd = Math.sqrt(wx * wx + wy * wy), wr = o.warm[2]; if (wd < wr) { const k = (1 - wd / wr) * (0.6 + ((dx * wx + dy * wy) > 0 ? 0.4 : 0)); if (k > bay(x, y) * 1.1 + 0.15) c = pick(LEAFW, k * 0.9, x, y); } }
    B.set(x, y, c, o.a); } }
function trunk(B, x, yb, h, w, o) { o = o || {}; for (let j = 0; j < h; j++) { const y = yb - j, t = j / h, ww = w * (1 - t * 0.35) + (j < 3 ? 2 : 0), xx = x + Math.sin(j * 0.09 + (o.seed || 0)) * (o.bend || 1);
  for (let i = -ww / 2; i < ww / 2; i++) { const u = (i + ww / 2) / ww; let v = 0.15 + u * 0.1 + (u < 0.35 ? 0.25 * (1 - u / 0.35) : 0) + (N2((xx + i) * 0.6, y * 0.15) - 0.5) * 0.35; if (o.warmR && u > 0.6) v += 0.25 * (u - 0.6) / 0.4; B.set(xx + i, y, pick(o.pal || BARK, v, Math.round(xx + i), y)); } } }
// Laubbaum (Allee): Stamm + 4 Laubwolken
function tree(B, x, y, s, side, seed, o) { o = o || {}; const th = 150 * s, tw = Math.max(1, 10 * s); if (s < 0.12) { clump(B, x, y - th * 0.75, Math.max(2, th * 0.32), { seed: seed, maxi: 4, dim: 0.8, pal: o.pal }); trunk(B, x, y, th * 0.35, Math.max(1, tw), { seed }); return; }
  trunk(B, x, y, th * 0.62, tw, { seed, warmR: o.warmR }); const r = th * 0.26, pal = o.pal;
  clump(B, x - side * r * 0.15, y - th * 0.58, r * 1.05, { seed: seed * 7 | 0, dim: 0.9, pal, warm: o.warm }); clump(B, x + side * r * 0.55, y - th * 0.74, r * 0.9, { seed: seed * 11 | 0, pal, warm: o.warm });
  clump(B, x - side * r * 0.35, y - th * 0.86, r * 0.8, { seed: seed * 13 | 0, bright: 0.05, pal, warm: o.warm }); clump(B, x + side * r * 0.1, y - th * 0.42, r * 0.7, { seed: seed * 17 | 0, dim: 0.85, pal, warm: o.warm }); }
function skyFill(J, B, pal, k, y1) { fillJobs(J, B, (x, y) => pick(pal, y / (k || 120) + (N1(x * 0.03, y * 0.05) - 0.5) * 0.12, x, y), 0, y1 == null ? B.h : y1); }
function moon(B, mx, my, mr) { const M = P('#9a92a8 #c9c0bc #e8e0cc #fbf5de'); for (let y = -mr - 2; y <= mr + 2; y++) for (let x = -mr - 2; x <= mr + 2; x++) { const d = Math.hypot(x, y); if (d > mr) continue; let v = 0.75 + (-x - y) / (mr * 4) + (N2((x + 50) * 0.4, (y + 50) * 0.4) - 0.5) * 0.35; if (Math.hypot(x - mr * 0.33, y + mr * 0.22) < mr * 0.28 || Math.hypot(x + mr * 0.33, y - mr * 0.44) < mr * 0.2) v -= 0.25; B.set(mx + x, my + y, pick(M, v, x, y)); } }
function starsInto(B, seed, n, maxY, keep) { const R = rng(seed), out = []; for (let i = 0; i < n; i++) { const x = R() * B.w | 0, y = R() * maxY | 0, b = R(); if (b > 0.85) out.push([x, y, R() * 6]); else B.set(x, y, hex(b > 0.5 ? '#8f8cc4' : '#55548e')); } return keep ? out : null; }
// Leuchtpunkte (Bayer-gestuft)
const glowC = {};
function glowSpr(r, c, soft) { soft = soft || 1.6; const k = r + c + soft; if (glowC[k]) return glowC[k]; const sz = r * 2 + 1, [cv, g] = mk(sz, sz), id = g.createImageData(sz, sz), col = hex(c);
  const T = new Float32Array(257); for (let k = 0; k <= 256; k++) T[k] = Math.pow(1 - k / 256, soft); const r2 = r * r;
  for (let y = 0; y < sz; y++) { const dy = (y - r) * (y - r); for (let x = 0; x < sz; x++) { const q = ((x - r) * (x - r) + dy) / r2; if (q > 1) continue; const a = Math.floor(T[(Math.sqrt(q) * 256) | 0] * 6 + bay(x, y)) / 6; if (a <= 0) continue; const i = (y * sz + x) * 4; id.data[i] = col[0]; id.data[i + 1] = col[1]; id.data[i + 2] = col[2]; id.data[i + 3] = a * 255; } }
  g.putImageData(id, 0, 0); return glowC[k] = cv; }
// Nebel (kachelbar in x)
function fogTex(w, h, seed, col) { const [c, g] = mk(w, h), id = g.createImageData(w, h), n = noise2(seed), cc = hex(col);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const fx = x / w * 8, v1 = n(fx, y * 0.09) * 0.6 + n(fx * 2.3, y * 0.2) * 0.4, v2 = n(fx - 8, y * 0.09) * 0.6 + n((fx - 8) * 2.3, y * 0.2) * 0.4, v = lerp(v1, v2, x / w);
    let a = cl((v - 0.38) * 2.2, 0, 1) * Math.sin(Math.PI * y / h); a = Math.floor(a * 5 + bay(x, y)) / 5; const i = (y * w + x) * 4; id.data[i] = cc[0]; id.data[i + 1] = cc[1]; id.data[i + 2] = cc[2]; id.data[i + 3] = a * 255; }
  g.putImageData(id, 0, 0); return c; }
let FOG1, FOG2, FOGW, VIG;
function common(J) { if (FOG1) return; J.push(() => { FOG1 = fogTex(320, 34, 3, '#8a8fb8'); }); J.push(() => { FOG2 = fogTex(320, 26, 9, '#a7a3c4'); }); J.push(() => { FOGW = fogTex(320, 30, 23, '#c9a27a'); });
  J.push(() => { const [c, g] = mk(W, H), id = g.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = (x - W / 2) / (W / 2), dy = (y - H / 2) / (H / 2); let a = cl((dx * dx * 0.7 + dy * dy * 0.9 - 0.35) * 0.9, 0, 1); a = Math.floor(a * 6 + bay(x, y)) / 6; const i = (y * W + x) * 4; id.data[i] = 6; id.data[i + 1] = 6; id.data[i + 2] = 18; id.data[i + 3] = a * 200; } g.putImageData(id, 0, 0); VIG = c; }); }
// kleine Schilder-Schrift 3×5
const FONT = {}; ('A ###/# #/###/# #/# #|B ## /# #/## /# #/## |C ###/#  /#  /#  /###|D ## /# #/# #/# #/## |E ###/#  /## /#  /###|F ###/#  /## /#  /#  |G ###/#  /# #/# #/###|H # #/# #/###/# #/# #|I ###/ # / # / # /###|J   #/  #/  #/# #/###|K # #/# #/## /# #/# #|L #  /#  /#  /#  /###|M #   #/## ##/# # #/#   #/#   #|N ## /# #/# #/# #/# #|O ###/# #/# #/# #/###|P ###/# #/###/#  /#  |R ## /# #/## /# #/# #|S ###/#  /###/  #/###|T ###/ # / # / # / # |U # #/# #/# #/# #/###|V # #/# #/# #/# #/ # |W #   #/#   #/# # #/## ##/#   #|Y # #/# #/ # / # / # |Z ###/  #/ # /#  /###|\' # / # /   /   /   |1  # /## / # / # /###|2 ###/  #/###/#  /###|3 ###/  #/ ##/  #/###|4 # #/# #/###/  #/  #|5 ###/#  /###/  #/###|6 ###/#  /###/# #/###|7 ###/  #/ # / # / # |8 ###/# #/###/# #/###|9 ###/# #/###/  #/###|0 ###/# #/# #/# #/###|& ## / # /###/# #/###|.    /   /   /   / # |   /   /   /   /   ').split('|').forEach(s => { FONT[s[0]] = s.slice(2).split('/'); });
function text(B, s, x, y, c, sc) { sc = sc || 1; for (const ch of s) { const g = FONT[ch] || FONT[' '], gw = g[0].length; for (let j = 0; j < 5; j++) for (let i = 0; i < gw; i++) if (g[j][i] === '#') B.rect(x + i * sc, y + j * sc, sc, sc, c); x += (gw + 1) * sc; } }
const textW = (s, sc) => { let w = 0; for (const ch of s) w += ((FONT[ch] || FONT[' '])[0].length + 1); return (w - 1) * (sc || 1); };
// Fassaden-Baukasten (Eingangsbilder): Wand mit Ziegel/Holz, Fenster (warm/dunkel), Satteldach
function wall(B, x0, y0, w, h, pal, o) { o = o || {}; shade(B, x0, y0, w, h, pal, (u, v, x, y) => { let k = 0.42 + (N2(x * 0.3, y * 0.3) - 0.5) * 0.2 - v / h * 0.12 + (o.lit ? o.lit(x, y) : 0); if (o.brick && ((v % 4 === 3) || ((u + (Math.floor(v / 4) % 2) * 4) % 8 === 0))) k -= 0.18; if (o.plank && v % 5 === 4) k -= 0.2; if (u === 0) k -= 0.15; if (u === w - 1) k -= 0.25; return k; }); }
function roof(B, x0, yb, w, hh, pal, o) { o = o || {}; for (let j = 0; j < hh; j++) { const ins = Math.round(j * (w / 2) / hh), y = yb - j; for (let x = x0 + ins - 1; x <= x0 + w - ins; x++) { let v = 0.35 + (x < x0 + w / 2 ? 0.15 : -0.05) + ((j % 3 === 0) ? -0.12 : 0) + (N3(x * 0.4, y * 0.4) - 0.5) * 0.2; if (x === x0 + ins - 1 || x === x0 + w - ins) v = 0.08; B.set(x, y, pick(pal, v, x, y)); } } }
function win(B, x, y, w, h, lit, o) { o = o || {}; const fr = hex(o.fr || '#1a1214'), A = hex(lit ? '#ffd27a' : '#1c2238'), A2 = hex(lit ? '#fff0c0' : '#2e3a5a'), A3 = hex(lit ? '#e89a40' : '#141a2c');
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) { const e = i < 0 || j < 0 || i >= w || j >= h; if (e) { B.set(x + i, y + j, fr); continue; } const mid = (o.cross !== false) && (i === (w >> 1) || j === (h >> 1)); B.set(x + i, y + j, mid ? fr : (j < 2 && i < 2 ? A2 : (j >= h - 2 ? A3 : A))); }
  if (o.sill !== false) for (let i = -2; i <= w + 1; i++) B.set(x + i, y + h + 1, hex(o.sill || '#5a4a48')); }
// Holzbretter (Tischplatten, Theken): Maserung, Fugen, Licht von (lx, ly)
function planks(J, B, y0, y1, ph, pal, light, seed) { fillJobs(J, B, (x, y) => { if (y < y0 || y >= y1) return null; const row = Math.floor((y - y0) / ph), k = ((y - y0) % ph) / (ph - 1); let v = 0.2 + (light ? light(x, y) : 0.25) + (k < 0.12 ? 0.18 : 0) - (k > 0.85 ? 0.28 : 0) + (N2(x * 0.035 + row * 9 + seed, y * 0.7) - 0.5) * 0.28 + (N3(x * 0.2, y * 1.5 + row) - 0.5) * 0.1; const kn = Math.hypot((x - ((60 + row * 97 + seed * 31) % 300)) / 5, (y - (y0 + row * ph + ph / 2)) / 2.2); if (kn < 1) v -= 0.25 * (1 - kn); return pick(pal, v, x, y); }, y0, y1, 30); }
// ---------- Darstellung ----------
let X = null, XM = null;
function blit(cv, ox, oy, a, op) { if (!cv) return; X.globalAlpha = a == null ? 1 : a; if (op) X.globalCompositeOperation = op; X.drawImage(cv, Math.round(ox * S), Math.round(oy * S), cv.width * S, cv.height * S); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; }
let DY = null, dg = null;
function dynStart() { if (!DY) { [DY, dg] = mk(W + 40, H + 40); } dg.clearRect(0, 0, DY.width, DY.height); }
function dynEnd(ox, oy, op, a) { blit(DY, (ox || 0) - 20, (oy || 0) - 20, a, op); }
function dp(x, y, c, a) { dg.globalAlpha = a == null ? 1 : a; dg.fillStyle = c; dg.fillRect(Math.round(x) + 20, Math.round(y) + 20, 1, 1); dg.globalAlpha = 1; }
function dr(x, y, w, h, c, a) { dg.globalAlpha = a == null ? 1 : a; dg.fillStyle = c; dg.fillRect(Math.round(x) + 20, Math.round(y) + 20, w, h); dg.globalAlpha = 1; }
function dglow(x, y, r, c, a, soft) { dg.globalAlpha = cl(a, 0, 1); r = Math.max(1, Math.round(r)); if (r > 36) { const k = r / 36; dg.imageSmoothingEnabled = true; dg.drawImage(glowSpr(36, c, soft), Math.round(x - r) + 20, Math.round(y - r) + 20, Math.round(73 * k), Math.round(73 * k)); dg.imageSmoothingEnabled = false; } else dg.drawImage(glowSpr(r, c, soft), Math.round(x - r) + 20, Math.round(y - r) + 20); dg.globalAlpha = 1; }   // große Lichter: kleines Bild weich vergrößert (schnell gebaut)
function fogBand(tex, y, speed, t, a, ox) { if (!tex) return; ox = ox || 0; const off = ((t * speed) % tex.width + tex.width) % tex.width; blit(tex, -off + ox, y, a); blit(tex, -off + tex.width + ox, y, a); }
const vignette = a => blit(VIG, 0, 0, a);
const flick = (t, i) => 0.8 + 0.12 * Math.sin(t * 9 + (i || 0) * 2) + 0.07 * Math.sin(t * 23 + (i || 0));
// gemeinsame Partikel: Glühwürmchen, Blätter, Staub, Rauch
function pts(seed, n, f) { const R = rng(seed), a = []; for (let i = 0; i < n; i++) a.push(f(R, i)); return a; }
function fireflies(L, t, ox) { for (const [x, y, ph, sp] of L) { const xx = x + Math.sin(t * sp + ph) * 8 + t * 2 + (ox || 0), yy = y + Math.cos(t * sp * 1.3 + ph) * 5, b = Math.max(0, Math.sin(t * 2.2 * sp + ph * 2)); if (b > 0.05) { dglow(xx, yy, 3, '#d8f070', b * 0.6, 1.2); dp(xx, yy, '#f6ffc0', b); } } }
function leaves(L, t, ox) { for (const [x, y, ph, sp, c] of L) { const yy = y + ((t * 14 * sp) % 190) - 10, xx = x + Math.sin(t * 1.6 + ph) * 10 + t * 4 + (ox || 0); dp(xx, yy, c); if (Math.sin(t * 6 + ph) > 0) dp(xx + 1, yy, c); } }
function motes(L, t, c, a) { for (const [x, y, ph, sp] of L) { const xx = x + Math.sin(t * 0.5 * sp + ph) * 6, yy = y - ((t * 3 * sp) % 30) + Math.cos(t * sp + ph) * 2, b = 0.5 + 0.5 * Math.sin(t * 2 + ph * 3); dp(xx, yy, c, (a || 0.7) * b); } }
function smoke(x, y, t, n, c, a, wind) { for (let i = 0; i < n; i++) { const k = ((t * 0.35 + i / n) % 1), r = 1 + k * 5; const xx = x + k * (wind || 10) + Math.sin(t + i * 2) * 1.5, yy = y - k * 26; dglow(xx, yy, Math.round(r + 1), c, (a || 0.5) * (1 - k), 1.1); } }
// Bild in Fläche mit Rahmen (Schlussbild): Spurbild 48×48 vergrößert
// ======================================================================================================
// FILME: jede Szene { d: Dauer s, jobs: [...], draw(t) }. Erzeugt wird alles erst bei Bedarf (prewarm/play).
// ======================================================================================================
const FILMS = {};
const film = (id, f) => { FILMS[id] = f; };
// ------------------------------------------------------------------------------------------------------
// HANG – Weg am Hang (Fall 2): Allee zur Sternwarte → Stiefelabdrücke + Gehstock → Bank unter der Laterne → Wollknäuel
// ------------------------------------------------------------------------------------------------------
film('hang', () => {
  const J = [], A = {}, VPx = 196, VPy = 78; common(J);
  // 1 Allee: Himmel, Mond, Sterne
  { const B = new Buf(W + 20, H); skyFill(J, B, SKY, 120); J.push(() => { A.stars = starsInto(B, 5, 70, 80, true).filter(s => Math.hypot(s[0] - 112, s[1] - 30) > 20); moon(B, 112, 30, 9); A.L0 = B.canvas(); }); }
  // ferner Hügel mit Sternwarte
  { const B = new Buf(W + 28, H); J.push(() => { const hy = x => { x -= 14; const p = x < 205 ? lerp(96, 47, Math.pow(Math.max(0, x) / 205, 1.6)) : lerp(47, 82, Math.pow((x - 205) / 115, 0.8)); return p + Math.sin(x * 0.13) * 1.2 + (N1(x * 0.1, 1) - 0.5) * 3; };
    for (let x = 0; x < B.w; x++) { const ry = 86 + Math.sin(x * 0.035) * 6 + (N2(x * 0.08, 3) - 0.5) * 6; for (let y = ry | 0; y < H; y++) B.set(x, y, pick(HILL, 0.55 - (y - ry) / 90, x, y)); }
    for (let x = 0; x < B.w; x++) { const top = hy(x) | 0; for (let y = top; y < H; y++) { let v = 0.38 - (y - top) / 120 + (N3(x * 0.2, y * 0.2) - 0.5) * 0.18; if (y - top < 2) v += 0.35; B.set(x, y, pick(HILL, v, x, y)); } }
    const R = rng(11); for (let i = 0; i < 26; i++) { const x = R() * B.w | 0; if (Math.abs(x - 219) < 16) continue; const y = hy(x), h = 3 + R() * 4 | 0; for (let j = 0; j < h; j++) for (let k = -((h - j) / 2.4 | 0); k <= ((h - j) / 2.4 | 0); k++) B.set(x + k, (y - j + 2) | 0, HILL[j === h - 1 ? 3 : 1]); }
    const ox = 219, oy = 46, wl = P('#1a1c33 #262844 #353854 #4a4c68'), dome = P('#202238 #2e3150 #464a6e #6e7398 #a3a8c6');
    for (let y = 0; y < 9; y++) for (let x = -8; x <= 8; x++) { let v = 0.45 + (-x) / 30 - y / 30; if (x === -8 || x === 8) v = 0.15; B.set(ox + x, oy - y, pick(wl, v, x, y)); }
    for (let x = -9; x <= 9; x++) B.set(ox + x, oy - 9, wl[3]);
    for (let y = 0; y <= 9; y++) for (let x = -9; x <= 9; x++) { if (x * x + y * y * 1.15 > 81) continue; B.set(ox + x, oy - 10 - y, pick(dome, 0.55 + (-x * 0.6 - y * 0.9) / 14, x, y)); }
    for (let y = 1; y <= 8; y++) { B.set(ox + 1, oy - 10 - y, hex('#0e0f1e')); B.set(ox + 2, oy - 10 - y, hex('#14152a')); }
    B.rect(ox - 4, oy - 4, 2, 1, hex('#ffcf78')); B.rect(ox - 4, oy - 3, 2, 1, hex('#e8a24c'));
    for (let y = 0; y < 6; y++) for (let x = 11; x < 17; x++) B.set(ox + x, oy - y + 1, wl[x === 11 ? 3 : 1]); for (let x = 10; x < 18; x++) B.set(ox + x, oy - 6, wl[2]);
    A.L1 = B.canvas(); A.obs = [ox - 14, oy]; }); }
  // Allee: Boden, Weg, Bäume beidseits, Laternen
  { const B = new Buf(W + 40, H), o = 20; A.lamps = [];
    J.push(() => { const gt = x => { x -= o; return x < 205 ? lerp(98, 66, Math.pow(cl(x / 205, 0, 1), 1.2)) : lerp(66, 92, (x - 205) / 115); };
      for (let x = 0; x < B.w; x++) { const g = gt(x) | 0; for (let y = g; y < H; y++) { let v = 0.12 + (y - g) / 170 + (N1(x * 0.15, y * 0.3) - 0.5) * 0.3; if (((x * 5 + y * 3) % 11) === 0 && y > 130) v += 0.2; B.set(x, y, pick(GRASS, v, x, y)); } }
      const pl = y => lerp(VPx - 2, 96, Math.pow((y - VPy) / (H - VPy), 1.05)) + o, pr = y => lerp(VPx + 3, 236, Math.pow((y - VPy) / (H - VPy), 1.05)) + o;
      for (let y = VPy; y < H; y++) { const a = pl(y), b = pr(y); for (let x = Math.floor(a); x <= b; x++) { const u = (x - a) / (b - a || 1); let v = 0.18 + (y - VPy) / 200 + (N2(x * 0.5, y * 0.5) - 0.5) * 0.3 + (u < 0.12 || u > 0.88 ? -0.12 : 0); if (N3(x * 0.9, y * 0.9) > 0.82) v += 0.18; B.set(x, y, pick(DIRT, v, x, y)); } } });
    const fs = [0.92, 0.88, 0.83, 0.77, 0.69, 0.58, 0.43, 0.22];
    for (const f of fs) J.push(() => { for (const side of [-1, 1]) { const xb = side < 0 ? 44 : 300, x = lerp(xb, VPx + side * 6, f) + o, y = lerp(186, VPy + 2, f); tree(B, x, y, 1 - f, side, x * 3 + y | 0, { warmR: side < 0 }); }
      if ([0.88, 0.77, 0.58, 0.22].includes(f)) { const fl = f - 0.06, s = 1 - fl, x = lerp(256, VPx + 5, fl) + o, y = lerp(182, VPy + 2, fl), ph = Math.max(4, 46 * s);
        for (let j = 0; j < ph; j++) { B.set(x, y - j, hex('#1a1418')); if (s > 0.4) B.set(x + 1, y - j, hex('#2e2428')); }
        const lw = Math.max(1, Math.round(4 * s)); for (let j = 0; j < lw + 1; j++) for (let i = -lw; i <= lw; i++) B.set(x + i, y - ph - j, hex(j === 0 || Math.abs(i) === lw ? '#2a1e1c' : '#ffd98a'));
        for (let i = -lw - 1; i <= lw + 1; i++) B.set(x + i, y - ph - lw - 1, hex('#1a1418')); A.lamps.push([x, y - ph - lw / 2, s]); } });
    J.push(() => { A.L2 = B.canvas(); }); }
  // Vordergrund-Rahmen
  { const B = new Buf(W + 60, H), o = 30; J.push(() => { trunk(B, o + 8, H + 4, 180, 26, { seed: 2, bend: 3 }); clump(B, o + 2, 10, 40, { seed: 91, dim: 0.7 }); clump(B, o + 40, -6, 30, { seed: 92, dim: 0.75 }); });
    J.push(() => { clump(B, o + 20, 34, 22, { seed: 93, dim: 0.6 }); clump(B, o + W + 4, 4, 34, { seed: 95, dim: 0.7 }); clump(B, o + W - 24, -10, 26, { seed: 96, dim: 0.72 }); clump(B, o + W + 6, 44, 22, { seed: 97, dim: 0.6 });
      for (let x = 0; x < B.w; x++) { const hh = 4 + N1(x * 0.3, 5) * 10; for (let j = 0; j < hh; j++) B.set(x + (j / hh) * Math.sin(x) * 2, H - 1 - j, pick(GRASS, 0.1 + j / hh * 0.5, x, j)); } A.L3 = B.canvas(); }); }
  A.ff = pts(77, 16, R => [30 + R() * 270, 70 + R() * 95, R() * 6.28, R() * 0.7 + 0.4]); A.lv = pts(78, 7, R => [R() * W, R() * 10, R() * 6.28, R() * 0.6 + 0.6, R() < 0.5 ? '#7a5a2c' : '#3e5a3e']);
  const s1 = { d: 4.4, draw(t) { const pan = Math.sin((t / 4.4 - 0.5) * Math.PI), p0 = -10 - pan * 1.2, p1 = -14 - pan * 2.6, p2 = -20 - pan * 5, p3 = -30 - pan * 11;
    blit(A.L0, p0, 0); dynStart(); for (const [x, y, ph] of A.stars) { const a = 0.45 + 0.55 * Math.max(0, Math.sin(t * 2.3 + ph * 3)); dp(x, y, '#e8e4ff', a); if (a > 0.9) { dp(x - 1, y, '#8f8cc4', 0.6); dp(x + 1, y, '#8f8cc4', 0.6); } } dglow(112, 30, 26, '#8a86c0', 0.35, 2.2); dynEnd(p0, 0, 'screen');
    blit(A.L1, p1, 0); dynStart(); dglow(A.obs[0] + 10.5, A.obs[1] - 3.5, 5, '#ffb060', 0.55 + 0.1 * Math.sin(t * 5)); dynEnd(p1, 0, 'screen'); fogBand(FOG1, 60, 6, t, 0.32, p1);
    blit(A.L2, p2, 0); dynStart(); A.lamps.forEach(([x, y, s], i) => { const f = flick(t, i); dglow(x, y, Math.max(6, Math.round(34 * s)), '#ffb050', 0.55 * f, 1.8); dglow(x, y, Math.max(3, Math.round(12 * s)), '#ffe0a0', 0.6 * f, 1.2); }); dynEnd(p2, 0, 'screen');
    fogBand(FOG2, 92, -9, t, 0.3, p2); fogBand(FOG1, 118, 12, t + 3, 0.22, p2); blit(A.L3, p3, 0); dynStart(); fireflies(A.ff, t); leaves(A.lv, t); dynEnd(-pan * 3.3, 0); } };
  // 2 Stiefelabdrücke + Gehstock (Kamera wandert den Weg hinauf)
  { const B = new Buf(W, 300); fillJobs(J, B, (x, y) => { const eL = 88 + Math.sin(y * 0.05) * 6 + (N1(x * 0.1, y * 0.1) - 0.5) * 14, eR = 236 + Math.sin(y * 0.04 + 2) * 6 + (N2(x * 0.1, y * 0.1) - 0.5) * 14;
      if (x < eL || x > eR) { let v = 0.24 + (N1(x * 0.2, y * 0.2) - 0.5) * 0.4 + (N3(x * 0.7, y * 0.35) - 0.5) * 0.3; if (((x * 3 + y * 7) % 9) === 0) v += 0.25; return pick(GRASS, v, x, y); }
      let v = 0.44 + (N2(x * 0.35, y * 0.35) - 0.5) * 0.3 + (N3(x * 0.12, y * 0.12) - 0.5) * 0.2; const de = Math.min(x - eL, eR - x); if (de < 6) v -= 0.15 * (1 - de / 6); return pick(DIRT, v, x, y); }, 0, 300, 50);
    J.push(() => { const R = rng(55); for (let i = 0; i < 140; i++) { const x = 95 + R() * 135 | 0, y = R() * 300 | 0; B.set(x, y, hex(R() < 0.5 ? '#5e5150' : '#4a3e40')); B.set(x + 1, y, hex('#7a6a62')); B.set(x, y + 1, hex('#2a2026')); }
      for (let i = 0; i < 70; i++) { const x = R() * 80 | 0, y = R() * 300 | 0, x2 = 245 + R() * 75 | 0; for (const xx of [x, x2]) for (let j = 0; j < 6; j++) { B.set(xx + j * 0.35, y - j, GRASS[1 + Math.min(3, j >> 1)]); B.set(xx + 3 - j * 0.3, y - j * 0.8, GRASS[2 + (j > 3 ? 2 : 0)]); } }
      for (let i = 0; i < 22; i++) { const x = 100 + R() * 125 | 0, y = R() * 300 | 0, c = (R() < 0.6 ? ['#6a4424', '#8a5a2a', '#a8742e'] : ['#3a4a2e', '#52633a', '#6a7a44']).map(hex); B.set(x, y, c[1]); B.set(x + 1, y, c[2]); B.set(x - 1, y + 1, c[0]); B.set(x, y + 1, c[1]); B.set(x + 1, y + 1, c[1]); B.set(x, y + 2, c[0]); }
      A.road = B.canvas(); const mkPrint = mir => { const w = 15, h = 28, b = new Buf(w, h), cx = 7 + (mir ? -0.7 : 0.7);
        const inside = (i, j) => { if (i < 0 || j < 0 || i >= w || j >= h) return false; const fx = (i - cx) / 5.4, fy = (j - 8.5) / 8.3; if (fx * fx + fy * fy <= 1) return true; if (j >= 15 && j <= 18 && Math.abs(i - (cx + (mir ? 0.6 : -0.6))) <= 3.1) return true; const hx = (i - cx) / 4.3, hy = (j - 21.5) / 4.3; return hx * hx + hy * hy <= 1; };
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (!inside(i, j)) continue; const up = !inside(i, j - 1), lf = !inside(i - 1, j), dn = !inside(i, j + 1), rt = !inside(i + 1, j); let c = '#1c1318'; if (j % 3 === 1 && !(j >= 15 && j <= 18)) c = '#2e2226'; if (j % 3 === 2) c = '#140d12'; if (up || lf) c = '#0c080c'; else if (dn || rt) c = '#3a2c2a'; b.set(i, j, hex(c)); }
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (inside(i, j)) continue; if (inside(i + 1, j) || inside(i, j + 1)) b.set(i, j, hex('#8a7058'), 0.7); else if (inside(i - 1, j) || inside(i, j - 1)) b.set(i, j, hex('#100a0e'), 0.5); } return b.canvas(); };
      A.pL = mkPrint(false); A.pR = mkPrint(true); A.steps = []; for (let k = 0; k < 9; k++) { const y = 270 - k * 26, left = k % 2 === 0; A.steps.push({ x: left ? 148 : 170, y, left, at: 0.15 + k * 0.3, cane: [190 + (k % 3 === 1 ? 1 : 0), y - 6] }); } }); }
  const s2 = { d: 3.2, draw(t) { const top = Math.round(120 * (1 - ss(0.8, 2.9, t)) * 2) / 2, sx = Math.sin(t * 0.6) * 1.5; blit(A.road, sx, -top); dynStart();
    A.steps.forEach((s, k) => { if (t < s.at) return; const age = t - s.at; dg.globalAlpha = ss(0, 0.15, age); dg.drawImage(s.left ? A.pL : A.pR, Math.round(s.x - 7 + 20 + sx), Math.round(s.y - 13 - top) + 20); dg.globalAlpha = 1;
      const ca = s.at + 0.18; if (t > ca) { const [cx, cy] = s.cane, xx = cx + sx, yy = cy - top, a = ss(0, 0.1, t - ca); dp(xx - 1, yy - 2, '#9a8064', 0.8 * a); dp(xx, yy - 2, '#9a8064', 0.8 * a); dp(xx - 2, yy - 1, '#8a7058', 0.7 * a);
        for (const [i, j, c] of [[-1, -1, '#0c080c'], [0, -1, '#0c080c'], [1, -1, '#140d12'], [-1, 0, '#0c080c'], [0, 0, '#100a0e'], [1, 0, '#1c1318'], [-1, 1, '#140d12'], [0, 1, '#1c1318'], [1, 1, '#3a2c2a']]) dp(xx + i, yy + j, c, a); }
      if (age < 0.4) { const r = 3 + age * 16; for (let i = 0; i < 8; i++) { const an = i / 8 * 6.28 + k; dp(s.x + sx + Math.cos(an) * r, s.y - top + Math.sin(an) * r * 0.6, '#b09a7a', (1 - age / 0.4) * 0.6); } } });
    dynEnd(0, 0); const f = flick(t); dynStart(); dglow(290, -10, 170, '#ffa850', 0.55 * f, 1.3); dglow(205, 60, 70, '#ffcf8a', 0.16 * f, 1.2); dglow(40, -20, 150, '#7a86d8', 0.3, 1.4); dynEnd(0, 0, 'screen');
    vignette(0.6); fogBand(FOG2, 140, 10, t, 0.24, 0); fogBand(FOG1, 4, -7, t, 0.16, 0); } };
  // 3 Bank auf halber Höhe – Allee: Bäume in gleichem Abstand oberhalb des Wegs, vorn eine zweite Reihe Stämme, Laternen dazwischen
  { const B = new Buf(W + 24, H), o = 12; const slope = x => { const xx = x - o, f = v => lerp(150, 104, v / W); if (xx >= 150 && xx <= 214) return f(150); return xx > 214 ? f(xx - 64) : f(xx); };
    skyFill(J, B, SKY, 110, 110);
    J.push(() => { const R = rng(9); for (let i = 0; i < 40; i++) B.set(R() * B.w | 0, R() * 60 | 0, hex(R() < 0.3 ? '#c8c4f0' : '#5a5890')); const ridge = x => 58 + ((x - o) < 250 ? (250 - (x - o)) * 0.12 : 0) + Math.sin(x * 0.07) * 2;
      for (let x = 0; x < B.w; x++) { const r = ridge(x) | 0; for (let y = r; y < H; y++) B.set(x, y, pick(HILL, 0.35 - (y - r) / 80 + (y - r < 2 ? 0.3 : 0), x, y)); }
      const sx = o + 268, sy = ridge(o + 268) | 0; for (let y = 0; y < 5; y++) for (let x = -4; x <= 4; x++) B.set(sx + x, sy - y, HILL[3]); for (let y = 0; y <= 5; y++) for (let x = -5; x <= 5; x++) if (x * x + y * y <= 26) B.set(sx + x, sy - 5 - y, HILL[4]); B.set(sx - 2, sy - 2, hex('#ffcf78')); A.obs3 = [sx - o - 2, sy - 2];
      for (let x = 0; x < B.w; x++) { const s = slope(x) | 0; for (let y = s - 14; y < H; y++) { let v = 0.1 + (y - s + 14) / 180 + (N1(x * 0.12, y * 0.25) - 0.5) * 0.3; if (y < s - 10) v = 0.06; B.set(x, y, pick(GRASS, v, x, y)); } } });
    // hintere Allee-Reihe: gleicher Abstand, gleiche Art (Linden), etwas kleiner nach rechts oben
    const backX = [8, 52, 96, 236, 280, 324]; backX.forEach((bx, i) => J.push(() => { const x = o + bx - o, y = slope(x) - 14, h = 48 - i * 1.5; trunk(B, x, y, h * 0.62, 6, { seed: i }); clump(B, x, y - h * 0.62, h * 0.31, { seed: 200 + i, dim: 0.85 }); clump(B, x + 7, y - h * 0.8, h * 0.25, { seed: 220 + i, dim: 0.9 }); clump(B, x - 7, y - h * 0.76, h * 0.23, { seed: 240 + i, dim: 0.8 }); }));
    J.push(() => { for (let x = 0; x < B.w; x++) { const s = slope(x); for (let y = Math.floor(s); y < s + 18; y++) { let v = 0.25 + (y - s) / 40 + (N2(x * 0.4, y * 0.4) - 0.5) * 0.3; if (y - s < 1.5) v -= 0.15; B.set(x, y, pick(DIRT, v, x, y)); } }
      const lx = o + 124, ly = slope(o + 124) | 0; A.lamp3 = [lx - o, ly - 74]; for (let j = 0; j < 70; j++) { B.set(lx, ly - j, hex('#16101a')); B.set(lx + 1, ly - j, hex('#2c2228')); B.set(lx - 1, ly - j, hex('#0e0a10')); }
      for (let i = -3; i <= 4; i++) B.set(lx + i, ly, hex('#1e161c')); for (let j = 0; j < 9; j++) for (let i = -4; i <= 5; i++) { const e = i === -4 || i === 5 || j === 0 || j === 8; B.set(lx + i, ly - 71 - j, hex(e ? '#241a1c' : (j < 3 ? '#fff0c0' : '#ffd27a'))); }
      for (let i = -5; i <= 6; i++) B.set(lx + i, ly - 80, hex('#1a1216')); for (let i = -3; i <= 4; i++) B.set(lx + i, ly - 81, hex('#1a1216')); B.set(lx, ly - 82, hex('#1a1216')); B.set(lx + 1, ly - 82, hex('#1a1216'));
      // Bank
      const bx = o + 152, gy = Math.round(slope(o + 160)) - 1, wood = P('#2a1a10 #4a2e18 #6e4626 #946234 #b88048 #d8a464'), iron = hex('#120e14'), ironL = hex('#3a3040'), bl = 56, seatY = gy - 14;
      for (const ix of [4, bl - 4]) for (let y = gy - 32; y <= gy - 3; y++) B.set(bx + ix + 3, y, iron);
      for (const [yy, h] of [[-31, 3], [-26, 3]]) for (let i = -1; i < bl + 2; i++) for (let k = 0; k < h; k++) { const x = bx + i + 3, y = gy + yy + k; B.set(x, y, pick(wood, 0.42 + (k === 0 ? 0.32 : 0) - (k === h - 1 ? 0.22 : 0) + (N2(x * 0.45, y * 1.3) - 0.5) * 0.18 - (i / bl) * 0.12, x, y)); }
      for (let k = 0; k < 4; k++) for (let i = 0; i < bl; i++) { const x = bx + i + (3 - k), y = seatY - k; let v = 0.55 + (k === 1 || k === 3 ? 0.12 : -0.05) + (N2(x * 0.45, y * 1.7) - 0.5) * 0.16 - (i / bl) * 0.12; if (k === 2) v -= 0.25; B.set(x, y, pick(wood, v, x, y)); }
      for (let i = -1; i < bl + 1; i++) { B.set(bx + i, seatY + 1, pick(wood, 0.32, bx + i, 0)); B.set(bx + i, seatY + 2, pick(wood, 0.14, bx + i, 1)); }
      for (const ix of [2, bl - 3]) { for (let y = seatY + 1; y <= gy; y++) { B.set(bx + ix, y, iron); B.set(bx + ix + 1, y, ironL); } for (let k = 0; k < 4; k++) B.set(bx + ix - 1 + k, gy, iron); for (let y = seatY - 9; y <= seatY; y++) B.set(bx + ix + Math.round(Math.sin((y - seatY + 9) / 9 * Math.PI) * 1.2), y, iron); for (let k = 0; k < 5; k++) B.set(bx + ix + k - (ix < 9 ? 0 : 2), seatY - 9, iron); }
      for (let i = -3; i < bl + 5; i++) for (let k = 0; k < 3; k++) B.set(bx + i, gy + 1 + k, hex('#06050a'), 0.45 - k * 0.12);
      // Wollknäuel: unregelmäßig gewickelt (Rauschen statt Streifenmuster)
      const wx = bx + 40, wy = seatY - 5, wool = P('#16245a #20367e #2e50a8 #4a72cc #82a4e8');
      for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { if (x * x + y * y > 11) continue; const n = N2((x + 40) * 0.9, (y + 9) * 1.3) - 0.5; B.set(wx + x, wy + y, pick(wool, 0.55 + (-x - y) / 9 + n * 0.45, x, y)); }
      B.set(wx - 1, wy - 2, wool[4]); B.set(wx + 1, wy, wool[1]); for (let j = 0; j < 4; j++) B.set(wx + 3 + j, wy + 2 + (j >> 1), wool[2]); for (let j = 0; j < 9; j++) B.set(wx + 7 + (j > 5 ? 1 : 0), seatY + 1 + j, wool[j % 4 === 0 ? 3 : 2]); });
    // vordere Allee-Reihe: dunkle Stämme im gleichen Takt wie hinten (unterhalb des Wegs), Laub oben angeschnitten
    const FR = [22, 104, 250, 334]; J.push(() => { FR.forEach((fx, i) => { trunk(B, fx, H + 6, 150, 15, { seed: 40 + i, bend: 2, pal: P('#08060a #0e0a10 #161016 #1e161c #2a1f24') }); }); A.L = B.canvas(); });
    J.push(() => { const Bf = new Buf(W + 24, 56); FR.forEach((fx, i) => { clump(Bf, fx, 14, 30, { seed: 300 + i, dim: 0.5, maxi: 5 }); clump(Bf, fx + 22, 4, 22, { seed: 320 + i, dim: 0.45, maxi: 5 }); clump(Bf, fx - 20, 6, 20, { seed: 340 + i, dim: 0.42, maxi: 4 }); }); A.Lt = Bf.canvas(); }); A.moths = pts(66, 4, R => [R() * 6.28, R() * 0.8 + 1.2, R() * 8 + 6]); }
  const s3 = { d: 3.0, draw(t) { const pan = -12 + lerp(-5, 5, ss(0, 3, t)); blit(A.L, pan, 0); /* vordere Stämme liegen in A.L (gleiche Ebene) */ const [lx, ly] = A.lamp3, f = flick(t);
    dynStart(); dglow(lx, ly, 70, '#ffa850', 0.5 * f, 1.7); dglow(lx, ly, 22, '#ffe2a0', 0.55 * f, 1.2); dglow(lx + 30, ly + 70, 50, '#ffb060', 0.25 * f, 1.3); dglow(A.obs3[0], A.obs3[1], 4, '#ffb060', 0.6); dynEnd(pan + 12, 0, 'screen');
    dynStart(); A.moths.forEach(([ph, sp, r], i) => { const x = lx + Math.cos(t * sp * 2 + ph) * r, y = ly + Math.sin(t * sp * 2.7 + ph) * r * 0.6; dp(x, y, '#e8dcc0'); if (Math.sin(t * 20 + i) > 0) dp(x + 1, y, '#a89c80'); }); dynEnd(pan + 12, 0);
    fogBand(FOG1, 120, 8, t, 0.35, 0); fogBand(FOGW, 96, -5, t, 0.12, 0); fogBand(FOG2, 150, 14, t + 2, 0.25, 0); blit(A.Lt, pan * 1.6 + 4, -14); vignette(0.6); } };
  // 4 Nahaufnahme Wollknäuel: Fäden kreuzen sich in mehreren Lagen, unregelmäßig (keine gleichmäßigen Streifen)
  { const B = new Buf(W + 16, H), o = 8, light = (x, y) => cl(1 - Math.hypot(x - 40, y + 40) / 300, 0, 1);
    fillJobs(J, B, (x, y) => { let v = 0.3 + (N1(x * 0.03, y * 0.04) - 0.5) * 0.3 + light(x, y) * 0.25; if (N2(x * 0.02 + 5, y * 0.015) > 0.62) v -= 0.2; return pick(P('#05050c #0a0b18 #111628 #1a2234 #262c3e'), v, x, y); }, 0, H, 45);
    J.push(() => { const slat = (y0, h, base, seed) => { for (let y = y0; y < y0 + h; y++) for (let x = 0; x < B.w; x++) { const k = (y - y0) / (h - 1); let v = base + light(x, y) * 0.5 + (k < 0.12 ? 0.2 : 0) - (k > 0.82 ? 0.28 : 0) + (N2(x * 0.035 + seed, y * 0.7) - 0.5) * 0.28 + (N3(x * 0.2, y * 1.5 + seed) - 0.5) * 0.1; const kn = Math.hypot((x - (60 + seed * 47) % 300) / 5, (y - (y0 + h * 0.5)) / 2.2); if (kn < 1) v -= 0.25 * (1 - kn); B.set(x, y, pick(WOOD, v, x, y)); } };
      slat(18, 13, -0.12, 1); slat(37, 13, -0.1, 2); for (const px of [52, 300]) for (let y = 10; y < 78; y++) for (let i = 0; i < 5; i++) B.set(o + px - 2 + i, y, pick(WOOD, 0.08 + (i === 1 ? 0.15 : 0) + light(px, y) * 0.3, i, y)); });
    J.push(() => { const slat = (y0, h, base, seed) => { for (let y = y0; y < y0 + h; y++) for (let x = 0; x < B.w; x++) { const k = (y - y0) / (h - 1); let v = base + light(x, y) * 0.5 + (k < 0.12 ? 0.2 : 0) - (k > 0.82 ? 0.28 : 0) + (N2(x * 0.035 + seed, y * 0.7) - 0.5) * 0.28; B.set(x, y, pick(WOOD, v, x, y)); } };
      slat(76, 19, 0.2, 3); slat(97, 23, 0.24, 4); slat(122, 28, 0.27, 5);
      for (let x = 0; x < B.w; x++) { B.set(x, 150, pick(WOOD, 0.2 + light(x, 150) * 0.3, x, 0)); B.set(x, 151, WOOD[1]); B.set(x, 152, WOOD[0]); for (let y = 153; y < H; y++) { let v = 0.25 - (y - 153) / 50 + (N1(x * 0.05, y * 0.1) - 0.5) * 0.3; if (((x * 7 + y * 3) % 13) === 0) v += 0.2; B.set(x, y, pick(P('#040306 #08090e #0e1614 #16221c'), v, x, y)); } }
      for (const [x, y] of [[52, 24], [52, 43], [52, 85], [52, 108], [52, 136], [300, 24], [300, 43], [300, 85], [300, 108], [300, 136]]) { B.set(x + o, y, hex('#0e0a0a')); B.set(x + o + 1, y, hex('#7a6656')); B.set(x + o, y + 1, hex('#2a201c')); B.set(x + o + 1, y + 1, hex('#0e0a0a')); } });
    J.push(() => { const cx = o + 190, cy = 104, r = 22, wool = P('#0a1030 #121e50 #1a2e74 #26449c #3c64c4 #6a90e2 #a8c2f4'); A.ball = [cx - o, cy, r];
      for (let y = -6; y < 10; y++) for (let x = -r; x <= r + 16; x++) { const e = (x - 9) * (x - 9) / ((r + 5) * (r + 5)) + y * y / 42; if (e < 1) B.set(cx + x, cy + r - 3 + y, hex('#0a0604'), 0.7 * (1 - e * e)); }
      // Wickel-Lagen: je Lage eine eigene Achse; Fadenabstand schwankt, Fäden laufen gebogen (Kugel-Koordinaten + Rauschen), Lagen überdecken sich fleckig
      const LAY = [[0.82, 0.57, 0.0, 17], [-0.45, 0.89, 0.3, 21], [0.2, 0.98, -0.5, 15], [0.95, -0.3, 0.4, 19], [-0.7, -0.6, 0.6, 23]];
      for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) { const d = Math.hypot(x, y); if (d > r + (N3(x * 0.7 + 3, y * 0.7) - 0.5) * 1.6) continue;
        const nx = x / r, ny = y / r, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)); let best = -1, bz = -9;
        for (let L = 0; L < LAY.length; L++) { const z = N1(nx * 1.9 + L * 7.3, ny * 1.9 + L * 3.1) + (L === 0 ? 0.08 : 0); if (z > bz) { bz = z; best = L; } }
        const [ax, ay, az, fq] = LAY[best], u = (nx * ax + ny * ay + nz * az), warp = (N2(x * 0.11 + best * 9, y * 0.11) - 0.5) * 2.4 + (N3(x * 0.3, y * 0.3 + best) - 0.5) * 0.6, f = fq * (0.85 + N1(best * 5 + nx, ny) * 0.3), band = Math.sin(u * f + warp + nz * 3);
        let v = 0.4 + (-nx * 0.55 - ny * 0.5) * 0.5 + nz * 0.22 + band * 0.16; const edgeL = Math.abs(bz - 0.5) < 0.012; if (edgeL) v -= 0.22;
        let c = pick(wool, v, x, y); if (band > 0.86 && v > 0.45) c = wool[Math.min(6, Math.floor(v * 6) + 1)]; if (band < -0.8) c = wool[Math.max(0, Math.floor(v * 6) - 2)]; B.set(cx + x, cy + y, c); }
      for (let a = 0; a < 70; a++) { const an = -2.5 + a * 0.014, x = Math.round(Math.cos(an) * (r - 0.5)), y = Math.round(Math.sin(an) * (r - 0.5)); if (a % 3) B.set(cx + x, cy + y, hex('#f0d0a0'), 0.5); }
      const R = rng(17); for (let i = 0; i < 40; i++) { const an = R() * 6.28, d = r + R() * 1.8; B.set(cx + Math.cos(an) * d, cy + Math.sin(an) * d, wool[3 + (i % 2)], 0.55); } A.L4 = B.canvas(); }); }
  const s4 = { d: 3.0, draw(t) { const pan = -8 + lerp(4, -4, ss(0, 3, t)); blit(A.L4, pan, 0); const [bx, by, r] = A.ball; dynStart(); const sw = Math.sin(t * 1.4) * 2.5;
    const bez = (p0, p1, p2, c, c2, hl) => { let lx = null, ly = null; for (let i = 0; i <= 120; i++) { const u = i / 120, x = (1 - u) * (1 - u) * p0[0] + 2 * (1 - u) * u * p1[0] + u * u * p2[0], y = (1 - u) * (1 - u) * p0[1] + 2 * (1 - u) * u * p1[1] + u * u * p2[1], rx = Math.round(x), ry = Math.round(y); if (rx === lx && ry === ly) continue; lx = rx; ly = ry; dp(rx, ry, c); dp(rx + 1, ry, c2, 0.7); if (hl) dp(rx, ry - 1, hl, 0.35); } };
    bez([bx + r - 6, by + r - 7], [bx + r + 16, by + r + 4], [bx + r + 30, 150], '#2e50a8', '#121e50', '#6a90e2'); bez([bx + r + 30, 150], [bx + r + 31 + sw * 0.3, 165], [bx + r + 30 + sw, H + 4], '#2e50a8', '#121e50'); dynEnd(pan + 8, 0);
    const f = flick(t); dynStart(); dglow(30, -20, 150, '#ffa850', 0.38 * f, 1.6); dglow(20, 10, 18, '#ffe0a0', 0.35 * f, 1.3); dglow(350, 60, 110, '#6a78c8', 0.16, 1.6); dglow(250, 62, 7, '#ffc070', 0.55 * f, 1.2); dglow(250, 62, 16, '#ff9a40', 0.25 * f, 1.5); dynEnd(0, 0, 'screen');
    fogBand(FOG2, 152, 12, t, 0.3, 0); fogBand(FOG1, 54, -6, t, 0.18, 0); vignette(0.7); } };
  return { jobs: J, scenes: [s1, s2, s3, s4], tone: '#ffb050' };
});
// ---------- weitere Bausteine ----------
function ell(B, cx, cy, rx, ry, c, a) { for (let y = -Math.ceil(ry); y <= ry; y++) for (let x = -Math.ceil(rx); x <= rx; x++) if ((x * x) / (rx * rx + 0.3) + (y * y) / (ry * ry + 0.3) <= 1) B.set(cx + x, cy + y, c, a); }
function ball(B, cx, cy, rx, ry, pal, o) { o = o || {}; const lx = o.lx == null ? -0.6 : o.lx, ly = o.ly == null ? -0.7 : o.ly; for (let y = -Math.ceil(ry); y <= ry; y++) for (let x = -Math.ceil(rx); x <= rx; x++) { const u = x / (rx + 0.5), v = y / (ry + 0.5), d = u * u + v * v; if (d > 1) continue; const z = Math.sqrt(1 - d); let k = 0.35 + (u * lx + v * ly) * 0.45 + z * 0.25 + (o.n ? (N2((cx + x) * o.n, (cy + y) * o.n) - 0.5) * 0.3 : 0); B.set(cx + x, cy + y, pick(pal, k, cx + x, cy + y)); } }
function line(B, x0, y0, x1, y1, c, w, a) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5)); w = w || 1; for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), y = lerp(y0, y1, i / n); if (w === 1) B.set(Math.round(x), Math.round(y), c, a); else B.rect(Math.round(x - w / 2), Math.round(y - w / 2), w, w, c, a); } }
function polyPts(pts, n) { const out = []; let L = 0; const seg = []; for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); seg.push(l); L += l; } const step = L / n; for (let k = 0; k <= n; k++) { let d = k * step, i = 0; while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; } const f = seg[i] ? Math.min(1, d / seg[i]) : 0; out.push([lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)]); } return out; }
// Strich, der sich zeichnet (dyn): Punkte bis Anteil f
function drawTo(ptsA, f, c, w, a) { const n = Math.floor(ptsA.length * cl(f, 0, 1)); for (let i = 0; i < n; i++) { const [x, y] = ptsA[i]; if (w > 1) dr(x - (w >> 1), y - (w >> 1), w, w, c, a); else dp(x, y, c, a); } return n ? ptsA[n - 1] : null; }
function lampPost(B, x, yb, h, A, L) { for (let j = 0; j < h; j++) { B.set(x, yb - j, hex('#16101a')); B.set(x + 1, yb - j, hex('#2c2228')); B.set(x - 1, yb - j, hex('#0e0a10')); } for (let i = -3; i <= 4; i++) B.set(x + i, yb, hex('#1e161c'));
  for (let j = 0; j < 8; j++) for (let i = -3; i <= 4; i++) { const e = i === -3 || i === 4 || j === 0 || j === 7; B.set(x + i, yb - h - 1 - j, hex(e ? '#241a1c' : (j < 3 ? '#fff0c0' : '#ffd27a'))); } for (let i = -4; i <= 5; i++) B.set(x + i, yb - h - 9, hex('#1a1216')); for (let i = -2; i <= 3; i++) B.set(x + i, yb - h - 10, hex('#1a1216'));
  if (A) (A[L || 'gl'] = A[L || 'gl'] || []).push([x + 0.5, yb - h - 5, 56, '#ffa850', 0.5, 1], [x + 0.5, yb - h - 5, 16, '#ffe2a0', 0.55, 1]); }
const WALLN = P('#10121e #181c2c #22283c #2e3650 #3e4866 #56627e'), WALLR = P('#160c10 #24141a #341c20 #46262a #5c3432 #76443e'), WALLH = P('#120c0a #1e1410 #2c1e16 #3c2a1e #503828 #6a4a32'), ROOFN = P('#0a0a14 #12121e #1c1c2c #282838 #36364a');
const WALLD = P('#2a2430 #3e3440 #5a4a52 #7a6262 #9c7e74 #c4a088'), ROOFD = P('#1c1620 #2a2030 #3e2e3c #56404a');
const GRAV = P('#141218 #1e1b22 #2a262c #38333a #4a444a #5e575c'), GRAVD = P('#3a3236 #4e4448 #665a5a #80726c #9c8c82 #b8a898');
// gemeinsames Eingangsbild (Ebenen: Himmel, Ferne, Hauptbild mit Gebäude, Vordergrund)
function intro(J, A, c) { const k = c.k || 'I'; common(J); A.gl = [];
  { const B = new Buf(W + 20, H); skyFill(J, B, c.sky || SKY, c.skyK || 120, c.skyY); J.push(() => { if (c.stars) A[k + 'st'] = starsInto(B, c.seed || 5, c.stars, c.starY || 70, true).filter(s => !c.moon || Math.hypot(s[0] - c.moon[0], s[1] - c.moon[1]) > c.moon[2] + 10); if (c.moon) moon(B, c.moon[0], c.moon[1], c.moon[2]); if (c.sky2) c.sky2(B); A[k + '0'] = B.canvas(); }); }
  { const B = new Buf(W + 28, H); J.push(() => { c.far(B, A); A[k + '1'] = B.canvas(); }); }
  { const B = new Buf(W + 40, H); c.main(J, B, A); J.push(() => { A[k + '2'] = B.canvas(); }); }
  if (c.fg) { const B = new Buf(W + 60, H); J.push(() => { c.fg(B, A); A[k + '3'] = B.canvas(); }); }
  if (c.parts) c.parts(A);
  return { d: c.d || 4, draw(t) { const pan = Math.sin((t / this.d - 0.5) * Math.PI) * (c.dir || 1), p0 = -10 - pan * 1.2, p1 = -14 - pan * 2.6, p2 = -20 - pan * 5, p3 = -30 - pan * 11;
    blit(A[k + '0'], p0, 0); if (A[k + 'st'] || c.moon) { dynStart(); for (const [x, y, ph] of A[k + 'st'] || []) { const a = 0.45 + 0.55 * Math.max(0, Math.sin(t * 2.3 + ph * 3)); dp(x, y, '#e8e4ff', a * (c.starA || 1)); } if (c.moon) dglow(c.moon[0], c.moon[1], c.moon[2] * 3, '#8a86c0', 0.35, 2.2); dynEnd(p0, 0, 'screen'); }
    if (c.sun) { dynStart(); dglow(c.sun[0], c.sun[1], c.sun[2], c.sun[3], c.sun[4], 1.4); dynEnd(p0, 0, 'screen'); }
    blit(A[k + '1'], p1, 0); if (c.farDyn) { dynStart(); c.farDyn(t, A); dynEnd(p1, 0, c.farOp); } (c.fog1 || [[FOG1, 70, 6, 0.3]]).forEach(f => fogBand(f[0], f[1], f[2], t, f[3], p1));
    blit(A[k + '2'], p2, 0); dynStart(); A.gl.forEach(([x, y, r, col, a, fl], i) => dglow(x, y, r, col, a * (fl ? flick(t, i) : 1), 1.6)); if (c.glow) c.glow(t, A); dynEnd(p2, 0, 'screen');
    if (c.dyn) { dynStart(); c.dyn(t, A); dynEnd(p2, 0); }
    (c.fog2 || [[FOG2, 112, -9, 0.26]]).forEach(f => fogBand(f[0], f[1], f[2], t + 2, f[3], p2));
    if (A[k + '3']) blit(A[k + '3'], p3, 0); if (c.top) { dynStart(); c.top(t, A); dynEnd(-pan * 3.3, 0); } vignette(c.vig == null ? 0.55 : c.vig); } }; }
// Nahaufnahme: eine Fläche (W+e breit), leichter Schwenk, Bewegung darüber
function closeup(J, A, k, c) { const e = c.e || 16, B = new Buf(W + e, c.h || H); common(J); c.paint(J, B, A); J.push(() => { A[k] = B.canvas(); if (c.after) c.after(A); });
  return { d: c.d || 2.6, draw(t) { const f = ss(0, this.d, t), pan = -e / 2 + lerp(c.p0 == null ? e / 3 : c.p0, c.p1 == null ? -e / 3 : c.p1, f), py = c.py ? lerp(c.py[0], c.py[1], ss(c.py[2] || 0, c.py[3] || this.d, t)) : 0;
    blit(A[k], pan, py); if (c.anim) { dynStart(); c.anim(t, A); dynEnd(pan, py); } if (c.light) { dynStart(); c.light(t, A); dynEnd(pan, py, 'screen'); } if (c.fog) c.fog.forEach(q => fogBand(q[0](), q[1], q[2], t, q[3], 0)); vignette(c.vig == null ? 0.6 : c.vig); } }; }
const F_ = n => () => n === 1 ? FOG1 : n === 2 ? FOG2 : FOGW;
// Bodenwiese im Eingangsbild
function meadow(B, y0f, pal, seed) { for (let x = 0; x < B.w; x++) { const g = y0f(x) | 0; for (let y = g; y < H; y++) { let v = 0.12 + (y - g) / 170 + (N1(x * 0.15 + seed, y * 0.3) - 0.5) * 0.3; if (((x * 5 + y * 3) % 11) === 0 && y > 130) v += 0.2; B.set(x, y, pick(pal || GRASS, v, x, y)); } } }
function farHills(B, base, amp, pal, seed, trees) { for (let x = 0; x < B.w; x++) { const ry = base + Math.sin(x * 0.03 + seed) * amp + (N2(x * 0.06, seed) - 0.5) * amp; for (let y = ry | 0; y < H; y++) B.set(x, y, pick(pal || HILL, 0.5 - (y - ry) / 90 + (y - ry < 2 ? 0.25 : 0), x, y)); }
  if (trees) { const R = rng(seed * 7 + 1); for (let i = 0; i < trees; i++) { const x = R() * B.w | 0, y = base + Math.sin(x * 0.03 + seed) * amp + (N2(x * 0.06, seed) - 0.5) * amp, h = 3 + R() * 5 | 0; for (let j = 0; j < h; j++) for (let k = -((h - j) / 2.4 | 0); k <= ((h - j) / 2.4 | 0); k++) B.set(x + k, (y - j + 2) | 0, (pal || HILL)[j === h - 1 ? 3 : 1]); } } }
// ------------------------------------------------------------------------------------------------------
// HALT – Bushaltestelle (Fall 1): fünf kleine Lichter → nasses Gras ohne Spuren → fünf Zwerge auf der Bank → die winzige Laterne
// ------------------------------------------------------------------------------------------------------
function gnome(B, x, yb, hat, coat, s) { s = s || 1; const hp = P(hat), cp = P(coat), sk = hex('#e8b090'), bd = P('#9a9a94 #c8c8c0 #eeeeE6'.toLowerCase());
  // Rücken (Mantel), Ohren, Bart seitlich, Zipfelmütze
  for (let j = 0; j < 14 * s; j++) for (let i = -6 * s; i <= 6 * s; i++) { const w = (6 + j / (14 * s) * 2) * s; if (Math.abs(i) > w) continue; B.set(x + i, yb - j, pick(cp, 0.45 + i / (w * 3) - j / 40 + (N2(x + i, j) - 0.5) * 0.15, x + i, j)); }
  for (const sd of [-1, 1]) { B.set(x + sd * 6 * s, yb - 16 * s, sk); B.set(x + sd * 6 * s, yb - 15 * s, sk); for (let j = 0; j < 4 * s; j++) B.set(x + sd * (6 * s + 1), yb - 13 * s - j, pick(bd, 0.6 - j / 8, x, j)); }
  for (let j = 0; j < 6 * s; j++) for (let i = -5 * s; i <= 5 * s; i++) { const side = Math.abs(i) > 3.2 * s; B.set(x + i, yb - 14 * s - j, side ? pick(bd, 0.55 + (j % 2 ? 0.1 : 0), x + i, j) : pick(P('#3a2a20 #5a4030 #7a5a40'), 0.45 + (N2(x + i, j) - 0.5) * 0.5, x + i, j)); }   // Haar hinten, Bart nur seitlich
  const hh = 20 * s; for (let j = 0; j < hh; j++) { const w = (6 * s) * (1 - j / hh) + 0.5, bend = Math.pow(j / hh, 2) * 5 * s; for (let i = -w; i <= w; i++) B.set(x + i + bend, yb - 19 * s - j, pick(hp, 0.5 + i / (w * 2.5) - j / hh * 0.2, x + i, j)); } }
film('halt', () => { const J = [], A = {};
  const s1 = intro(J, A, { sky: SKY, stars: 60, moon: [70, 32, 8], seed: 21,
    far: B => { farHills(B, 92, 5, HILL, 3, 30); },
    main: (J, B, A) => { J.push(() => { meadow(B, x => 112 + Math.sin(x * 0.02) * 3, GRASS, 1);
      // alte Gleise (zwei Schienen, Schwellen) quer durchs Bild
      for (let x = 0; x < B.w; x++) { for (let k = 0; k < 2; k++) { const y = 118 + k * 5; B.set(x, y, hex('#3a3c46')); B.set(x, y - 1, hex('#8a8ea0')); } if (x % 6 < 3) for (let y = 117; y < 125; y++) B.set(x, y, pick(WOOD, 0.18 + (N1(x, y) - 0.5) * 0.2, x, y)); }
      for (let x = 0; x < B.w; x++) for (let k = 0; k < 2; k++) { const y = 118 + k * 5; B.set(x, y, hex('#4a4c56')); B.set(x, y - 1, hex('#a8acbc')); }
      // Weg zur Haltestelle (vorn)
      for (let y = 130; y < H; y++) for (let x = 0; x < B.w; x++) { const c0 = 150 + (y - 130) * 0.4; if (Math.abs(x - c0 - Math.sin(y * 0.1) * 3) < 40 + (y - 130) * 0.9) B.set(x, y, pick(DIRT, 0.25 + (y - 130) / 140 + (N2(x * 0.4, y * 0.4) - 0.5) * 0.3, x, y)); } });
      J.push(() => { // Wartehäuschen aus Holz mit Bank, Schild mit H
        const x0 = 190, yb = 134, w = 64, h = 38; wall(B, x0, yb - h, w, h, WALLH, { plank: 1, lit: (x, y) => -0.08 });
        for (let y = yb - h + 4; y < yb - 2; y++) for (let x = x0 + 4; x < x0 + w - 4; x++) B.set(x, y, pick(P('#06060c #0c0c16 #141420'), 0.3 + (N1(x * 0.2, y * 0.2) - 0.5) * 0.4, x, y));
        for (let x = x0 - 4; x < x0 + w + 4; x++) for (let j = 0; j < 5; j++) B.set(x, yb - h - j, pick(ROOFN, 0.55 - j * 0.08 + (x % 4 === 0 ? -0.1 : 0), x, j));
        for (let x = x0 + 8; x < x0 + w - 8; x++) { B.set(x, yb - 12, pick(WOOD, 0.45, x, 0)); B.set(x, yb - 11, pick(WOOD, 0.3, x, 1)); } for (const xx of [x0 + 10, x0 + w - 11]) for (let y = yb - 10; y < yb; y++) B.set(xx, y, WOOD[1]);
        const sx = x0 + w + 12; for (let y = yb - 46; y <= yb; y++) { B.set(sx, y, hex('#7a7a84')); B.set(sx + 1, y, hex('#4a4a54')); } ell(B, sx, yb - 50, 6, 6, hex('#2e7a3e')); ell(B, sx, yb - 50, 4.6, 4.6, hex('#f0cc40')); for (let j = -2; j <= 2; j++) { B.set(sx - 2, yb - 50 + j, hex('#2e7a3e')); B.set(sx + 2, yb - 50 + j, hex('#2e7a3e')); } B.set(sx - 1, yb - 50, hex('#2e7a3e')); B.set(sx + 1, yb - 50, hex('#2e7a3e'));
        A.gl.push([sx, yb - 50, 10, '#f0d060', 0.25, 0]); lampPost(B, x0 - 18, yb + 2, 52, A); A.sx = x0; });
      J.push(() => { for (const [x, y, h] of [[40, 116, 42], [90, 114, 36], [330, 112, 40]]) { trunk(B, x, y, h * 0.6, 5, { seed: x }); clump(B, x, y - h * 0.62, h * 0.3, { seed: x * 3, dim: 0.8 }); clump(B, x + 6, y - h * 0.8, h * 0.22, { seed: x * 5, dim: 0.85 }); } }); },
    fg: B => { for (let x = 0; x < B.w; x++) { const hh = 5 + N1(x * 0.3, 7) * 12; for (let j = 0; j < hh; j++) B.set(x + (j / hh) * Math.sin(x) * 2, H - 1 - j, pick(GRASS, 0.08 + j / hh * 0.5, x, j)); } clump(B, 12, 160, 26, { seed: 61, dim: 0.5, maxi: 4 }); clump(B, W + 50, 166, 24, { seed: 62, dim: 0.5, maxi: 4 }); },
    // fünf kleine Lichter wandern hintereinander zur Haltestelle
    dyn: (t, A) => { for (let i = 0; i < 5; i++) { const u = cl((t - 0.3) / 3.6 - i * 0.05, 0, 1), x = lerp(40, A.sx + 18 + i * 7, u), y = 140 - Math.sin(u * Math.PI) * 6 + Math.abs(Math.sin(t * 7 + i)) * -1.2; dglow(x, y - 3, 5, '#ffcf78', 0.5, 1.2); dp(x, y - 3, '#fff6c8'); dp(x, y - 2, '#c08030'); } } });
  // nasses Gras: Tautropfen glitzern, keine einzige Fußspur
  const s2 = closeup(J, A, 'gras', { d: 2.4, paint: (J, B) => { fillJobs(J, B, (x, y) => pick(GRASS, 0.2 + y / 300 + (N1(x * 0.08, y * 0.12) - 0.5) * 0.45 + (N3(x * 0.6, y * 0.3) - 0.5) * 0.25, x, y), 0, H, 45);
      J.push(() => { const R = rng(31); for (let i = 0; i < 520; i++) { const x = R() * B.w | 0, y = R() * H | 0, h = 6 + R() * 14 | 0, bend = (R() - 0.5) * 6; for (let j = 0; j < h; j++) B.set(x + bend * (j / h) * (j / h), y - j, GRASS[Math.min(4, 1 + (j * 4 / h | 0))]); } A.dew = []; for (let i = 0; i < 90; i++) A.dew.push([R() * B.w, R() * H, R() * 6.28]); }); },
    anim: (t, A) => { for (const [x, y, ph] of A.dew) { const b = Math.max(0, Math.sin(t * 2.5 + ph * 3)); dp(x, y, '#cfe8ff', 0.5 + b * 0.5); if (b > 0.85) { dp(x - 1, y, '#9ab8e8', 0.6); dp(x + 1, y, '#9ab8e8', 0.6); dp(x, y - 1, '#9ab8e8', 0.6); } } },
    light: t => { dglow(260, 10, 120, '#7a86d8', 0.35, 1.4); }, fog: [[F_(2), 130, 9, 0.3], [F_(1), 20, -6, 0.2]] });
  // Bank von hinten: fünf Zwerge, Blick auf die alten Gleise
  const HATS = [['#5a1e14 #8a2a1c #c0402a #e06a4a', '#2a2018 #3e2e22 #5a4232 #6a4a34'], ['#1a2a5a #2a3e7a #3a5aa8 #6a8ad8', '#2a2c34 #3a3e48 #50566a #5a5e6a'], ['#1a3e22 #2a5a32 #3a8a4a #6ab06a', '#2e2418 #44341e #5e4a2a #7a5a3a'], ['#6a4a12 #9a7420 #d8a83a #f0d070', '#262c24 #34402e #44523c #4e5a4a'], ['#2e1a3e #4a2a5e #7a4a9a #a87ac8', '#2e2218 #443222 #5a4430 #6a5040']];
  const s3 = closeup(J, A, 'zwerg', { d: 3.0, e: 20, paint: (J, B) => { skyFill(J, B, SKY, 130, 100); J.push(() => { starsInto(B, 9, 40, 60); farHills(B, 78, 4, HILL, 9, 20);
      for (let x = 0; x < B.w; x++) for (let y = 92; y < H; y++) B.set(x, y, pick(GRASS, 0.1 + (y - 92) / 160 + (N1(x * 0.1, y * 0.2) - 0.5) * 0.3, x, y));
      for (let x = 0; x < B.w; x++) { if (x % 7 < 4) for (let y = 100; y < 108; y++) B.set(x, y, pick(WOOD, 0.2 + (N1(x, y) - 0.5) * 0.2, x, y)); for (const yy of [101, 106]) { B.set(x, yy, hex('#a8acbc')); B.set(x, yy + 1, hex('#4a4c56')); } } });
      J.push(() => { // Banklehne von hinten (vorn im Bild), Zwerge sitzen dahinter → werden einzeln eingeblendet (eigene Bilder)
        A.gn = HATS.map((h, i) => { const b = new Buf(70, 120); gnome(b, 30, 116, h[0], h[1], 2.3); return b.canvas(); }); });
      J.push(() => { const BL = new Buf(W + 20, 60); for (const [y0, hh] of [[8, 9], [22, 9]]) for (let y = y0; y < y0 + hh; y++) for (let x = 6; x < W + 14; x++) { const k = (y - y0) / (hh - 1); BL.set(x, y, pick(WOOD, 0.3 + (k < 0.15 ? 0.25 : 0) - (k > 0.8 ? 0.25 : 0) + (N2(x * 0.04, y * 0.6) - 0.5) * 0.25, x, y)); }
        for (const px of [20, 160, 300]) for (let y = 4; y < 60; y++) for (let i = 0; i < 6; i++) BL.set(px + i, y, pick(WOOD, 0.12 + (i === 1 ? 0.15 : 0), i, y)); A.lehne = BL.canvas(); }); },
    anim: (t, A) => { A.gn.forEach((g, i) => { const a = ss(0.15 + i * 0.3, 0.5 + i * 0.3, t); if (a <= 0) return; dg.globalAlpha = a; dg.drawImage(g, 48 + i * 58 - 30 + 20, 160 - 116 + 20 + Math.round((1 - a) * 8)); dg.globalAlpha = 1; });
      if (t > 1.9) { const x = 48 + 2 * 58 + 26, y = 92, f = flick(t); for (let j = 0; j < 22; j++) dp(x - 8 + j * 0.4, y + 22 - j, '#4a2c14'); dr(x - 2, y - 4, 5, 6, '#2a1a10'); dr(x - 1, y - 3, 3, 4, '#ffd27a', ss(1.9, 2.3, t)); dglow(x + 0.5, y - 1, 14, '#ffc46e', 0.45 * f * ss(1.9, 2.3, t), 1.3); } },
    after: A => { }, light: (t, A) => { dglow(170, 30, 120, '#7a86d8', 0.2, 1.4); }, fog: [[F_(1), 96, 6, 0.25]] });
  const s3d = s3.draw; s3.draw = function (t) { s3d.call(this, t); blit(A.lehne, -10 + lerp(4, -4, ss(0, this.d, t)) * 1.4, 132); vignette(0.3); };
  // die winzige Laterne (nah): Flackern, Nachtfalter
  const s4 = closeup(J, A, 'lat', { d: 2.6, paint: (J, B) => { fillJobs(J, B, (x, y) => pick(P('#05050c #0a0b18 #111628 #1a2234 #262c3e'), 0.25 + (N1(x * 0.03, y * 0.04) - 0.5) * 0.3 + cl(1 - Math.hypot(x - 168, y - 80) / 160, 0, 1) * 0.35, x, y), 0, H, 45);
      J.push(() => { const x = 168, y = 70, fr = P('#120a06 #2a1a10 #4a2c14 #6a4424'); // Laterne: Messingrahmen, Glas, Henkel, Stock
        for (let j = 0; j < 46; j++) for (let i = -16; i <= 16; i++) { const e = Math.abs(i) > 13 || j < 3 || j > 42 || Math.abs(i) < 1.5; const xx = x + i, yy = y - 18 + j; if (e) B.set(xx, yy, pick(fr, 0.4 + (i < 0 ? 0.2 : 0) - j / 120, xx, yy)); else B.set(xx, yy, pick(P('#c86a20 #e89a40 #ffd27a #fff0c0'), 0.95 - Math.hypot(i, j - 24) / 26, xx, yy)); }
        for (let i = -18; i <= 18; i++) { B.set(x + i, y - 19, fr[2]); B.set(x + i, y - 20, fr[3]); B.set(x + i, y + 27, fr[1]); B.set(x + i, y + 28, fr[2]); } for (let i = -10; i <= 10; i++) B.set(x + i, y - 21 - Math.round(Math.sqrt(100 - i * i) * 0.6), fr[3]);
        ell(B, x, y + 8, 3, 6, hex('#fff6c8')); ell(B, x, y + 9, 2, 3, hex('#ffffff'));
        for (let j = 0; j < 120; j++) { const xx = x + 40 - j * 0.6, yy = y - 30 + j * 1.2; for (let k = 0; k < 4; k++) B.set(xx + k, yy, pick(WOOD, 0.3 + k * 0.12, xx, yy)); } // Stock
        }); A.moth = pts(81, 5, R => [R() * 6.28, R() * 0.8 + 1.4, R() * 16 + 18]); },
    anim: (t, A) => { A.moth.forEach(([ph, sp, r], i) => { const x = 168 + Math.cos(t * sp * 2 + ph) * r, y = 74 + Math.sin(t * sp * 2.7 + ph) * r * 0.6; dp(x, y, '#e8dcc0'); if (Math.sin(t * 20 + i) > 0) dp(x + 1, y, '#a89c80'); }); },
    light: t => { const f = flick(t); dglow(168, 78, 110, '#ffa850', 0.5 * f, 1.6); dglow(168, 78, 30, '#ffe0a0', 0.45 * f, 1.2); }, fog: [[F_(3), 140, 8, 0.15]] });
  return { jobs: J, scenes: [s1, s2, s3, s4] }; });
// Handschrift-Kringel entlang einer Grundlinie (für Zettel, Gästebuch, Karten)
function scrib(x0, y0, len, h, seed) { const R = rng(seed), pts = []; let x = x0, y = y0;   // Schreibschrift: Bögen (n/m), kleine Schleifen (e), Oberlängen (l/h), Rundungen (o), verbunden und leicht schräg
  const add = (dx, dy) => pts.push([x + dx + (y0 - (y + dy)) * 0.25, y + dy]);
  while (x < x0 + len) { const k = R(), w = (0.5 + R() * 0.25) * h;
    if (k < 0.32) { for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; add(i / 10 * w, -Math.sin(a) * h * 0.55); } x += w; }
    else if (k < 0.52) { for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2; add(w * 0.5 + Math.sin(a) * w * 0.45, -h * 0.3 + Math.cos(a) * h * 0.28); } x += w * 0.9; }
    else if (k < 0.68) { for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2; add(w * 0.35 + Math.sin(a) * w * 0.3, -h * 0.75 + Math.cos(a) * h * 0.75 - h * 0.05); } x += w * 0.7; }
    else if (k < 0.82) { for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2 + Math.PI; add(w * 0.5 - Math.sin(a) * w * 0.45, -h * 0.28 - Math.cos(a) * h * 0.26); } x += w; }
    else { for (let i = 0; i <= 6; i++) add(i / 6 * w, -i / 6 * h * 0.2); x += w + h * 0.5; }
  } return polyPts(pts, Math.round(len * 3.2)); }
function coinSpr(r, ry) { const b = new Buf(r * 2 + 3, ry * 2 + 6); const cx = r + 1, cy = ry + 1; for (let j = 0; j < 3; j++) ell(b, cx, cy + 2 - j * 0 + j, r, ry, hex(j === 2 ? '#6a4a14' : '#a87a28')); ell(b, cx, cy, r, ry, hex('#d8aa48')); ell(b, cx, cy, r - 1.5, ry - 1, hex('#e8c060')); ell(b, cx - 1, cy - 0.5, r - 3, ry - 2, hex('#f6d880')); b.set(cx - r + 2, cy - 1, hex('#fff6c8')); b.set(cx - r + 3, cy - 1, hex('#fff6c8')); return b.canvas(); }
function bottle(B, x, yb, w, h, o) { o = o || {}; const gl = P('#2a1406 #4a240a #7a3c10 #a85a18 #d08a2a #f0c060'); // Bernstein-Glas mit Öl, Hals, Korken, Etikett
  for (let j = 0; j < h; j++) { const neck = j > h * 0.62, ww = neck ? w * 0.28 : (j > h * 0.52 ? w * (0.5 - (j - h * 0.52) / h * 2) : w / 2); for (let i = -ww; i <= ww; i++) { const u = i / (ww + 0.5); let v = 0.45 + u * -0.35 + (Math.abs(u) > 0.8 ? -0.2 : 0) + (u < -0.45 && u > -0.7 ? 0.35 : 0) - (j > h * 0.85 ? 0.2 : 0); if (j > h * 0.45 && !neck) v -= 0.15; B.set(x + i, yb - j, pick(gl, v, x + i, j)); } }
  for (let j = 0; j < 4; j++) for (let i = -w * 0.28; i <= w * 0.28; i++) B.set(x + i, yb - h - j, pick(P('#4a2c14 #7a5030 #a87a50'), 0.5 - i * 0.1, x + i, j));
  const ly = yb - h * 0.42; for (let j = 0; j < h * 0.2; j++) for (let i = -w / 2 + 1; i <= w / 2 - 1; i++) B.set(x + i, ly + j, pick(PAPER, 0.75 - Math.abs(i) / w * 0.4 - (j === 0 ? 0.2 : 0), x + i, j)); B.rect(x - w / 4, ly + 2, w / 2, 1, hex(o.lab || '#c0402a')); B.rect(x - w / 5, ly + 4, w / 2.5, 1, hex('#5a4a3a')); }
// ------------------------------------------------------------------------------------------------------
// THEKE – Milos Laden (Fall 2): nachts → Regal mit Lampenöl, eine Flasche fehlt → Münzen, sauber gestapelt → ein Faden blaue Wolle
// ------------------------------------------------------------------------------------------------------
film('theke', () => { const J = [], A = {};
  const s1 = intro(J, A, { sky: SKY, stars: 50, moon: [262, 28, 7], seed: 33,
    far: B => { for (const [x0, w, h, r] of [[0, 60, 50, 1], [70, 46, 62, 0], [250, 70, 56, 1], [326, 40, 48, 0]]) { wall(B, x0, 140 - h, w, h, WALLN, { lit: () => -0.15 }); roof(B, x0, 140 - h, w, 14, ROOFN); if (r) win(B, x0 + 12, 140 - h + 14, 8, 10, false); } },
    main: (J, B, A) => { J.push(() => { for (let y = 140; y < H; y++) for (let x = 0; x < B.w; x++) B.set(x, y, pick(GRAV, 0.3 + (y - 140) / 120 + (N2(x * 0.3, y * 0.3) - 0.5) * 0.3 + (y === 146 ? 0.25 : 0), x, y));
      const x0 = 112, yb = 146, w = 136, h = 74; wall(B, x0, yb - h, w, h, WALLH, { plank: 1, lit: (x, y) => cl(1 - Math.hypot(x - 175, y - 120) / 90, 0, 1) * 0.3 });
      for (let x = x0 - 6; x < x0 + w + 6; x++) for (let j = 0; j < 12; j++) B.set(x, yb - h - j, pick(ROOFN, 0.5 - j * 0.03 + (x % 5 === 0 ? -0.1 : 0), x, j)); for (let x = x0 - 6; x < x0 + w + 6; x++) B.set(x, yb - h, hex('#0a0a12'));
      // Schild MILO'S
      const sw = textW("MILO'S", 2) + 12, sx = x0 + w / 2 - sw / 2; B.rect(sx, yb - h + 4, sw, 16, hex('#2a1a10')); B.rect(sx + 1, yb - h + 5, sw - 2, 14, hex('#6a2a1e')); text(B, "MILO'S", sx + 6, yb - h + 7, hex('#f0d8a0'), 2);
      // Schaufenster (innen warmes Nachtlicht, Regale mit Flaschen)
      const wx = x0 + 10, wy = yb - 50, ww = 74, wh = 38; for (let y = wy; y < wy + wh; y++) for (let x = wx; x < wx + ww; x++) B.set(x, y, pick(P('#1a0e06 #2e1a0c #4a2c14 #7a4a20 #a8702e'), 0.2 + cl(1 - Math.hypot(x - wx - 30, y - wy - 30) / 50, 0, 1) * 0.6, x, y));
      for (const sy of [wy + 14, wy + 28]) { B.rect(wx, sy, ww, 2, hex('#2a1a10')); for (let i = 0; i < 9; i++) { const bx = wx + 5 + i * 8; for (let j = 1; j < 10; j++) for (let k = -1; k <= 1; k++) B.set(bx + k, sy - j, hex(j > 7 ? '#3a1c08' : (k < 0 ? '#e0a040' : '#a86020'))); } }
      for (let i = -1; i <= ww; i++) { B.set(wx + i, wy - 1, hex('#1a1214')); B.set(wx + i, wy + wh, hex('#1a1214')); } for (let j = -1; j <= wh; j++) { B.set(wx - 1, wy + j, hex('#1a1214')); B.set(wx + ww, wy + j, hex('#1a1214')); B.set(wx + ww / 2, wy + j, hex('#1a1214')); }
      for (let j = 0; j < 6; j++) for (let i = -2; i < ww + 2; i++) B.set(wx + i, wy - 8 + j, hex(((i >> 3) % 2) ? (j < 5 ? '#6a2a28' : '#3a1414') : (j < 5 ? '#b8a890' : '#6a5e50'))); // Markise
      const dx = x0 + 96, dy = yb - 52; wall(B, dx, dy, 26, 52, P('#140c08 #24160e #3a2414 #563620'), { plank: 1 }); win(B, dx + 7, dy + 8, 12, 12, true, { sill: false }); B.set(dx + 21, dy + 28, hex('#e8c060'));
      A.gl.push([wx + 37, wy + 22, 40, '#ffb050', 0.35, 0], [dx + 13, dy + 14, 16, '#ffd27a', 0.3, 0]); lampPost(B, 82, yb + 6, 60, A); });
      J.push(() => { for (const [x, h] of [[18, 40], [300, 44], [352, 38]]) { trunk(B, x, 146, h * 0.6, 5, { seed: x }); clump(B, x, 146 - h * 0.62, h * 0.32, { seed: x * 3, dim: 0.8 }); } }); },
    fg: B => { for (let x = 0; x < B.w; x++) { const hh = 3 + N1(x * 0.3, 9) * 7; for (let j = 0; j < hh; j++) B.set(x, H - 1 - j, pick(GRAV, 0.15 + j / hh * 0.2, x, j)); } trunk(B, 340, H + 4, 180, 22, { seed: 5, bend: 2 }); clump(B, 350, 6, 40, { seed: 71, dim: 0.6, maxi: 5 }); },
    parts: A => { A.moth = pts(12, 4, R => [R() * 6.28, R() * 0.8 + 1.2, R() * 8 + 6]); }, dyn: (t, A) => { A.moth.forEach(([ph, sp, r], i) => { dp(82 + Math.cos(t * sp * 2 + ph) * r, 80 + Math.sin(t * sp * 2.7 + ph) * r * 0.6, '#e8dcc0'); }); } });
  // Regal mit Lampenöl – eine Flasche verschwindet (Staubring bleibt)
  const s2 = closeup(J, A, 'regal', { d: 2.6, paint: (J, B, A) => { const light = (x, y) => cl(1 - Math.hypot(x - 260, y - 20) / 260, 0, 1) * 0.35;
      fillJobs(J, B, (x, y) => pick(WOOD, 0.08 + light(x, y) + (N2(x * 0.02, y * 0.3) - 0.5) * 0.12 + (x % 22 === 0 ? -0.1 : 0), x, y), 0, H, 45);
      J.push(() => { for (const sy of [70, 150]) { for (let y = sy; y < sy + 8; y++) for (let x = 0; x < B.w; x++) B.set(x, y, pick(WOOD, 0.35 + light(x, y) + (y === sy ? 0.25 : 0) - (y > sy + 5 ? 0.25 : 0) + (N2(x * 0.05, y) - 0.5) * 0.2, x, y)); for (let x = 0; x < B.w; x++) for (let k = 1; k < 6; k++) B.set(x, sy + 7 + k, hex('#0a0604'), 0.4 - k * 0.07); }
        for (let i = 0; i < 9; i++) { if (i === 4) continue; bottle(B, 22 + i * 36, 70, 18, 52, { lab: i % 2 ? '#2e6a3e' : '#c0402a' }); }
        for (let i = 0; i < 10; i++) { const x = 6 + i * 32, cols = ['#7a2a24 #a8402e #d86a4a', '#6a5a1a #a8902a #d8c050', '#3a4a2a #5a7a3a #8aa85a'][i % 3]; // Einmachgläser unten: Glas, Inhalt, Deckel mit Stoff
          for (let j = 0; j < 26; j++) for (let k = 0; k < 22; k++) { const e = k === 0 || k === 21; B.set(x + k, 150 - j, e ? hex('#2a2a2e') : pick(P(cols), 0.5 + (k < 5 ? 0.3 : 0) - j / 80 + (N1(x + k, j) - 0.5) * 0.3, x + k, j)); }
          for (let k = -1; k < 23; k++) for (let j = 0; j < 4; j++) B.set(x + k, 124 - j, hex(j === 0 ? '#c8b8a0' : i % 2 ? '#c8402a' : '#e8d8b0')); B.rect(x + 2, 128, 3, 16, hex('#ffffff'), 0.25); }
        // Staubring, wo die Flasche stand
        for (let a = 0; a < 6.28; a += 0.05) B.set(22 + 4 * 36 + Math.cos(a) * 9, 69 + Math.sin(a) * 1.5, hex('#8a6a4a'), 0.6);
        const b = new Buf(30, 66); bottle(b, 15, 62, 18, 52, { lab: '#c0402a' }); A.fl = b.canvas(); }); },
    anim: (t, A) => { const a = 1 - ss(0.6, 1.6, t); if (a > 0) { dg.globalAlpha = a; dg.drawImage(A.fl, 22 + 4 * 36 - 15 + 20, 70 - 62 + 20 - Math.round((1 - a) * 3)); dg.globalAlpha = 1; } },
    light: t => { dglow(270, 0, 150, '#7a86d8', 0.3, 1.4); dglow(40, 100, 90, '#ffa850', 0.2 * flick(t), 1.5); } });
  // Theke: Münzen stapeln sich, eine nach der anderen
  const s3 = closeup(J, A, 'theke', { d: 2.8, paint: (J, B, A) => { const light = (x, y) => cl(1 - Math.hypot(x - 80, y + 10) / 280, 0, 1) * 0.45;
      fillJobs(J, B, (x, y) => y < 60 ? pick(P('#0a0604 #140c08 #20140c #2c1c10'), 0.3 + light(x, y) * 0.6 + (N1(x * 0.05, y * 0.1) - 0.5) * 0.3, x, y) : null, 0, 60, 30);
      planks(J, B, 60, 172, 28, WOOD, light, 3); J.push(() => { for (let x = 0; x < B.w; x++) { B.set(x, 60, hex('#d49c5c')); for (let y = 172; y < H; y++) B.set(x, y, pick(WOOD, 0.1 + (y === 172 ? 0.3 : 0), x, y)); } A.coin = coinSpr(13, 5); }); },
    anim: (t, A) => { const st = [[110, 6], [160, 8], [210, 5]]; let k = 0; for (const [x, n] of st) for (let i = 0; i < n; i++, k++) { const at = 0.15 + k * 0.12, u = ss(at, at + 0.14, t); if (u <= 0) continue; const y = 128 - i * 4 - (1 - u) * 14; dg.globalAlpha = u; dg.drawImage(A.coin, x - 14 + 20, Math.round(y) + 20); dg.globalAlpha = 1; } },
    light: t => { dglow(80, -10, 160, '#ffb060', 0.32 * flick(t), 1.5); dglow(300, 40, 100, '#6a78c8', 0.15, 1.6); } });
  // daneben ein Faden blaue Wolle
  const thr = (() => { const q = []; for (let i = 0; i <= 120; i++) { const u = i / 120; q.push([196 + u * 150 + Math.sin(u * 9) * 10, 190 - u * 110 + Math.sin(u * 6 + 1) * 14 - Math.sin(u * 17) * 3]); } return polyPts(q, 360); })();
  const s4 = closeup(J, A, 'theke2', { d: 2.6, paint: (J, B, A) => { const light = (x, y) => cl(1 - Math.hypot(x - 80, y + 10) / 280, 0, 1) * 0.45;
      planks(J, B, 0, H, 34, WOOD, light, 9); J.push(() => { const c = coinSpr(18, 7); const g = new Buf(1, 1); A.c2 = c; }); },
    after: A => { }, anim: (t, A) => { for (const [x, n] of [[60, 7], [118, 9]]) for (let i = 0; i < n; i++) dg.drawImage(A.c2, x - 19 + 20, 150 - i * 5 + 20); const f = ss(0.2, 1.8, t), n = Math.floor(thr.length * f); for (let i = 0; i < n; i++) { const [x, y] = thr[i]; dr(x - 1, y, 3, 2, '#1a2e74'); } for (let i = 0; i < n; i++) { const [x, y] = thr[i]; dr(x - 1, y - 1, 2, 2, (i >> 2) % 2 ? '#2f58b8' : '#4a76d8'); if ((i % 8) === 2) dp(x, y - 1, '#9ab8f4'); } if (n) { const [x, y] = thr[n - 1]; for (let k = 0; k < 4; k++) dp(x + 1 + k, y - 1 + (k & 1), '#6f9af0', 0.6); } },
    light: t => { dglow(80, -10, 170, '#ffb060', 0.32 * flick(t), 1.5); } });
  return { jobs: J, scenes: [s1, s2, s3, s4] }; });
// ------------------------------------------------------------------------------------------------------
// TISCH – Idas Schreibtisch im Rathaus (Fall 3): Rathaus in der Dämmerung → Schloss ohne Kratzer (Taschenlampe) → Schlüssel dreht sich, Lade geht auf → feuchter Tintenfleck
// ------------------------------------------------------------------------------------------------------
function brassPlate(B, cx, cy, w, h) { const br = P('#3a2408 #6a4a14 #a87a28 #d8aa48 #f6d880 #fff4c0'); for (let y = -h; y <= h; y++) for (let x = -w; x <= w; x++) { const e = Math.abs(x) === w || Math.abs(y) === h; B.set(cx + x, cy + y, pick(br, e ? 0.2 : 0.55 + (-x - y) / (w + h) * 0.35 + (N2((cx + x) * 0.5, (cy + y) * 0.5) - 0.5) * 0.12, x, y)); }
  for (const [sx, sy] of [[-w + 3, -h + 3], [w - 3, -h + 3], [-w + 3, h - 3], [w - 3, h - 3]]) { ell(B, cx + sx, cy + sy, 1.6, 1.6, br[1]); B.set(cx + sx - 1, cy + sy - 1, br[5]); B.set(cx + sx, cy + sy, br[0]); } }
function keyhole(B, cx, cy, s) { const k = hex('#0a0604'); ell(B, cx, cy, 2 * s, 2 * s, k); for (let j = 0; j < 5 * s; j++) for (let i = -Math.round(s * (0.6 + j / (5 * s))); i <= Math.round(s * (0.6 + j / (5 * s))); i++) B.set(cx + i, cy + 1 + j, k); }
film('tisch', () => { const J = [], A = {};
  const s1 = intro(J, A, { sky: SKYD, skyK: 150, stars: 18, starY: 40, starA: 0.6, seed: 44, sun: [250, 150, 140, '#ff9a50', 0.28],
    far: B => { farHills(B, 108, 5, P('#2a2034 #3a2c44 #4e3a54 #6a4a62'), 5, 24); },
    main: (J, B, A) => { J.push(() => { for (let y = 140; y < H; y++) for (let x = 0; x < B.w; x++) B.set(x, y, pick(GRAVD, 0.25 + (y - 140) / 140 + (N2(x * 0.3, y * 0.3) - 0.5) * 0.3, x, y));
      const x0 = 96, yb = 142, w = 168, h = 66, lit = (x, y) => cl(1 - Math.hypot(x - 300, y - 150) / 260, 0, 1) * 0.25; wall(B, x0, yb - h, w, h, WALLR, { brick: 1, lit });
      roof(B, x0 - 4, yb - h, w + 8, 18, ROOFD); // Uhrturm
      const tx = x0 + w / 2 - 14; wall(B, tx, yb - h - 46, 28, 46, WALLR, { brick: 1, lit }); roof(B, tx - 3, yb - h - 46, 34, 20, ROOFD); for (let j = 0; j < 14; j++) B.set(tx + 14, yb - h - 66 - j, hex('#2a2030')); for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) B.set(tx + 15 + i, yb - h - 79 + j + Math.round(Math.sin(i * 0.7) * 0.8), hex(j < 3 ? '#c8402a' : '#f2efe6'));
      ell(B, tx + 14, yb - h - 30, 8, 8, hex('#2a2030')); ell(B, tx + 14, yb - h - 30, 7, 7, hex('#f2ead2')); line(B, tx + 14, yb - h - 30, tx + 14, yb - h - 35, hex('#1c1410')); line(B, tx + 14, yb - h - 30, tx + 18, yb - h - 30, hex('#1c1410')); A.clk = [tx + 14, yb - h - 30];
      for (let i = 0; i < 6; i++) { const wx = x0 + 10 + i * 26 + (i > 2 ? 14 : 0); if (i === 3 || i === 2) { if (i === 2) continue; } win(B, wx, yb - h + 12, 10, 14, i === 0); win(B, wx, yb - h + 40, 10, 14, false); }
      A.gl.push([x0 + 15, yb - h + 19, 22, '#ffd27a', 0.4, 0]); const dx = x0 + w / 2 - 10; wall(B, dx, yb - 30, 20, 30, P('#140c08 #24160e #3a2414 #563620'), { plank: 1 }); for (let i = -4; i < 24; i++) for (let k = 0; k < 4; k++) B.set(dx + i, yb + k - 1, pick(STONE, 0.5 - k * 0.1, dx + i, k));
      lampPost(B, x0 - 20, yb + 4, 56, A); lampPost(B, x0 + w + 20, yb + 4, 56, A); }); },
    fg: B => { for (let x = 0; x < B.w; x++) { const hh = 4 + N1(x * 0.3, 3) * 9; for (let j = 0; j < hh; j++) B.set(x + (j / hh) * Math.sin(x) * 2, H - 1 - j, pick(GRASSD, 0.05 + j / hh * 0.4, x, j)); } clump(B, 10, 150, 30, { seed: 81, dim: 0.55, pal: LEAFD, maxi: 4 }); clump(B, W + 54, 140, 30, { seed: 82, dim: 0.55, pal: LEAFD, maxi: 4 }); },
    parts: A => { A.bird = pts(5, 3, R => [R() * 300, 20 + R() * 30, R() * 6.28]); }, top: (t, A) => { for (const [x, y, ph] of A.bird) { const xx = (x + t * 18) % 340 - 10, yy = y + Math.sin(t + ph) * 3, up = Math.sin(t * 8 + ph) > 0; dp(xx, yy, '#1a1420'); dp(xx - 1, yy + (up ? -1 : 0), '#1a1420'); dp(xx + 1, yy + (up ? -1 : 0), '#1a1420'); } } });
  // Schublade: der Schlüssel dreht sich, die Lade gleitet auf
  const s2 = closeup(J, A, 'lade', { d: 2.2,   /* 31-BUG: kürzer, Film bleibt gleich lang */ paint: (J, B, A) => { const light = (x, y) => cl(1 - Math.hypot(x - 40, y + 30) / 300, 0, 1) * 0.5;
      fillJobs(J, B, (x, y) => { const pan = y > 30 && y < 150 && x > 30 && x < W - 14; let v = 0.12 + light(x, y) + (N2(x * 0.5, y * 0.03) - 0.5) * 0.2; if (pan) v += 0.12 + ((x - 30) % 60 < 2 ? -0.2 : 0); if (y === 30 || y === 149) v -= 0.3; return pick(WOOD, v, x, y); }, 0, H, 45);
      J.push(() => { brassPlate(B, 168, 92, 16, 20); keyhole(B, 168, 88, 1.5); for (const hx of [90, 246]) { for (let i = -14; i <= 14; i++) for (let j = 0; j < 5; j++) B.set(hx + i, 70 + j, pick(P('#3a2408 #6a4a14 #a87a28 #d8aa48 #f6d880'), 0.6 - j * 0.12, i, j)); } }); },
    anim: (t, A) => { const r = ss(0.25, 1.05, t), bw = Math.max(1, Math.round(9 * Math.abs(Math.cos(r * Math.PI / 2)))), y = 88; // Schlüsselbart (sichtbar) + Reide (dreht sich: Breite schwankt)
      for (let j = 0; j < 16; j++) dr(167, y - 16 + j, 3, 1, '#c89a3a'); dr(166, y - 16, 5, 1, '#f6d880'); for (let j = -6; j <= 6; j++) { const w = Math.round(bw * Math.sqrt(1 - (j * j) / 40)); dr(168 - w, y - 26 + j, w * 2 + 1, 1, j < -3 ? '#f6d880' : j > 3 ? '#8a6420' : '#d8aa48'); } if (bw > 3) dr(167, y - 27, 3, 3, '#3a2408');
      const o = Math.round(ss(1.15, 1.7, t) * 4); if (o > 0) { dr(32, 30, W - 48, o, '#0a0604'); } },
    light: t => { dglow(40, -20, 190, '#ffcf80', 0.3, 1.5); dglow(168, 70, 30, '#fff0b0', 0.15 + 0.15 * ss(0.25, 1.05, t), 1.2); } });
  // Schloss nah (31-BUG): eine Taschenlampe streift das Schloss von außen – glattes Messing, kein einziger Kratzer am Schlüsselloch → jemand hatte den Schlüssel
  const s3 = closeup(J, A, 'schloss', { d: 2.9, paint: (J, B, A) => { fillJobs(J, B, (x, y) => pick(WOOD, 0.2 + cl(1 - Math.hypot(x - 60, y + 30) / 320, 0, 1) * 0.45 + (N2(x * 0.4, y * 0.02) - 0.5) * 0.25, x, y), 0, H, 45); J.push(() => { brassPlate(B, 168, 92, 52, 64); keyhole(B, 168, 80, 5); }); },
    anim: (t, A) => { const u = ss(0.15, 1.4, t), sx = lerp(124, 212, u), sy = 70 + Math.sin(u * Math.PI) * 8;
      // Taschenlampe unten links (rotes Gehäuse, Chromkopf), zeigt auf den Lichtfleck
      const hx = 62, hy = 146, an = Math.atan2(sy - hy, sx - hx), ca = Math.cos(an), sa = Math.sin(an);
      for (let k = -46; k <= 0; k++) for (let w = -6; w <= 6; w++) { const hw = k > -12 ? 6 : 4.5; if (Math.abs(w) > hw) continue; const x = hx + ca * k - sa * w, y = hy + sa * k + ca * w, head = k > -12, ed = Math.abs(w) > hw - 1.2; dp(x, y, head ? (ed ? '#4a4e56' : w < -2 ? '#eef2f6' : '#a8b0b8') : (ed ? '#3a0c0a' : w < -1 ? '#c8463a' : (k + 30) % 9 === 0 ? '#5a1a14' : '#8a2a22')); }
      for (let w = -5; w <= 5; w++) { dp(hx - sa * w + ca, hy + ca * w + sa, '#fff6d0'); dp(hx - sa * w, hy + ca * w, '#ffe8a0'); }
      // Rand des Schlüssellochs: glatt poliert, glänzt dort, wo das Licht gerade ist (keine Kerben)
      for (let a = 0; a < 6.283; a += 0.03) { const x = 168 + Math.cos(a) * 11.5, y = 80 + Math.sin(a) * 11.5; if (y > 86 && Math.abs(x - 168) < 7) continue; const g = cl(1 - Math.hypot(x - sx, y - sy) / 46, 0, 1); if (g > 0.05) dp(x, y, '#fff2b8', g * 0.9); }
      for (let j = 0; j < 26; j++) for (const sd of [-1, 1]) { const x = 168 + sd * (5.5 + j / 26 * 3.5), y = 87 + j, g = cl(1 - Math.hypot(x - sx, y - sy) / 46, 0, 1); if (g > 0.05) dp(x + sd, y, '#fff2b8', g * 0.85); }
      // Glanzstreifen im Lichtfleck (blankes Messing)
      for (let k = -14; k <= 14; k++) { const x = sx + k, y = sy + k * 0.35; if (Math.hypot(x - 168, y - 80) < 10.5) continue; dp(x, y, '#fffbe6', 0.55 * (1 - Math.abs(k) / 15)); }
      // Bildtext
      const c = ss(1.45, 1.75, t); if (c > 0) { const s = tx({ de: 'KEIN KRATZER.', en: 'NOT A SCRATCH.' }), w = textW(s, 2), x0 = Math.round(168 - w / 2), y0 = 160;
        dr(x0 - 6, y0 - 4, w + 12, 18, '#140c08', 0.72 * c); let x = x0; for (const ch of s) { const g = FONT[ch] || FONT[' ']; for (let j = 0; j < 5; j++) for (let i = 0; i < g[j].length; i++) if (g[j][i] === '#') dr(x + i * 2, y0 + j * 2, 2, 2, '#f6d880', c); x += (g[0].length + 1) * 2; } } },
    light: t => { const u = ss(0.15, 1.4, t), sx = lerp(124, 212, u), sy = 70 + Math.sin(u * Math.PI) * 8; for (let k = 1; k <= 8; k++) { const f = k / 9; dglow(lerp(62, sx, f), lerp(146, sy, f), lerp(7, 26, f), '#fff6d0', 0.11, 1.4); } dglow(sx, sy, 36, '#fff6d0', 0.6, 1.2); } });
  // Tintenfleck, noch feucht: breitet sich aus und glänzt
  const s4 = closeup(J, A, 'tinte', { d: 2.6, paint: (J, B, A) => { const light = (x, y) => cl(1 - Math.hypot(x - 60, y + 20) / 300, 0, 1) * 0.45; planks(J, B, 0, H, 40, WOOD, light, 5);
      J.push(() => { for (let y = 26; y < 160; y++) for (let x = 40; x < 210; x++) { const e = x === 40 || y === 26; B.set(x + Math.round((y - 26) * 0.06), y, pick(PAPER, 0.7 + light(x, y) * 0.4 - (e ? 0.2 : 0) - (N1(x * 0.1, y * 0.1) - 0.5) * 0.1, x, y)); } for (let y = 44; y < 140; y += 12) for (let x = 56; x < 190; x++) if ((x * 7 + y) % 23 > 2) B.set(x + Math.round((y - 26) * 0.06), y, hex('#a89878'), 0.7);
        { const ink = P('#04050e #0a0e24 #141e46 #26346a #4a5a9a #8a9ad0'); for (let j = 0; j < 40; j++) { const sh = j > 30 ? 30 - (j - 30) * 2.4 : 30; for (let i = -sh / 2; i <= sh / 2; i++) { const u = i / (sh / 2 + 0.5); B.set(262 + i, 92 - j, pick(ink, 0.4 - u * 0.3 + (u < -0.5 && u > -0.75 ? 0.4 : 0) - j / 120, 262 + i, j)); } } for (let j = 0; j < 7; j++) for (let i = -7; i <= 7; i++) B.set(262 + i, 52 - j, pick(ink, 0.45 - i * 0.04 + (i === -4 ? 0.35 : 0), i, j)); B.rect(255, 43, 15, 3, hex('#3a2a1a')); for (let i = -16; i <= 16; i++) B.set(262 + i, 93, hex('#0a0604'), 0.5); }
        for (let k = 0; k < 90; k++) { const x = 300 - k * 0.9, y = 10 + k * 1.1; B.set(x, y, hex(k < 70 ? '#e8e0d0' : '#2a2418')); B.set(x + 1, y, hex('#c8c0b0')); if (k < 60 && k % 3 === 0) { B.set(x + 2, y - 1, hex('#f2ece0')); B.set(x + 3, y - 2, hex('#d8d0c0')); } } }); A.blot = pts(91, 26, R => [R() * 6.28, 0.6 + R() * 0.5]); },
    anim: (t, A) => { const g = ss(0.2, 1.9, t), cx = 150, cy = 104, R0 = 4 + g * 26; for (let y = -R0 - 8; y <= R0 + 8; y++) for (let x = -R0 - 10; x <= R0 + 10; x++) { const an = Math.atan2(y, x), r = R0 * (0.82 + (N2(Math.cos(an) * 2 + 9, Math.sin(an) * 2) - 0.5) * 0.6) * (x > 0 ? 1.15 : 1); const d = Math.hypot(x * 0.9, y * 1.2); if (d > r) continue; dp(cx + x, cy + y, d > r - 1.5 ? '#1e2a5a' : '#0c1230'); }
      for (const [an, k] of A.blot) { const d = R0 * (1.1 + k), x = cx + Math.cos(an) * d, y = cy + Math.sin(an) * d * 0.8; if (g > 0.3) dp(x, y, '#18264e'); } dr(cx - R0 * 0.4, cy - R0 * 0.35, Math.max(1, R0 * 0.3), 1, '#5a7ac8'); dp(cx - R0 * 0.4 + 1, cy - R0 * 0.35 - 1, '#9ab4f0'); },
    light: t => { dglow(60, -10, 180, '#ffcf80', 0.3, 1.5); } });
  return { jobs: J, scenes: [s1, s3, s2, s4] }; });   /* 31-BUG: erst das Schloss prüfen, dann geht die Lade auf */
function clockFace(B, cx, cy, r, hh, mm) { ell(B, cx, cy, r + 1, r + 1, hex('#3a2a14')); ell(B, cx, cy, r, r, hex('#c89a3a')); ell(B, cx, cy, r - 1.5, r - 1.5, hex('#f2ead2')); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; B.set(cx + Math.round(Math.cos(a) * (r - 3)), cy + Math.round(Math.sin(a) * (r - 3)), hex('#5a4a3a')); }
  if (hh != null) { const ah = ((hh % 12) + mm / 60) / 12 * 6.283 - 1.5708, am = mm / 60 * 6.283 - 1.5708; line(B, cx, cy, cx + Math.cos(ah) * r * 0.5, cy + Math.sin(ah) * r * 0.5, hex('#1c1410')); line(B, cx, cy, cx + Math.cos(am) * r * 0.78, cy + Math.sin(am) * r * 0.78, hex('#1c1410')); B.set(cx, cy, hex('#c8342c')); } }
// ------------------------------------------------------------------------------------------------------
// QUILL – die Bank (Fall 3): Bank um 17:58 → Einzahlungsbeleg 600 G → kleine Münzen → Tinte am Ärmel, sie summte
// ------------------------------------------------------------------------------------------------------
film('quill', () => { const J = [], A = {};
  const s1 = intro(J, A, { sky: SKYD, skyK: 150, stars: 10, starY: 30, starA: 0.5, seed: 52, sun: [60, 150, 150, '#ff9a50', 0.3], dir: -1,
    far: B => { for (const [x0, w, h] of [[0, 70, 56], [280, 68, 60]]) { wall(B, x0, 140 - h, w, h, WALLD, { lit: () => -0.25 }); roof(B, x0, 140 - h, w, 16, ROOFD); win(B, x0 + 14, 140 - h + 16, 9, 12, false); win(B, x0 + 40, 140 - h + 16, 9, 12, true); } farHills(B, 120, 3, P('#2a2034 #3a2c44 #4e3a54'), 2, 0); },
    main: (J, B, A) => { J.push(() => { for (let y = 140; y < H; y++) for (let x = 0; x < B.w; x++) B.set(x, y, pick(GRAVD, 0.25 + (y - 140) / 140 + (N2(x * 0.3, y * 0.3) - 0.5) * 0.3 + ((x + (y >> 2) * 3) % 16 === 0 ? -0.15 : 0), x, y));
      const x0 = 104, yb = 142, w = 150, h = 72, ST = P('#2a2430 #3e3846 #5a5262 #7a707e #9c909a #c0b4b8'), lit = (x, y) => cl(1 - Math.hypot(x - 40, y - 150) / 260, 0, 1) * 0.3;
      wall(B, x0, yb - h, w, h, ST, { brick: 0, lit }); for (let y = yb - h; y < yb; y += 8) for (let x = x0; x < x0 + w; x++) B.set(x, y, hex('#2a2430'), 0.5);
      // Giebel (Dreieck) mit Schrift BANK, vier Säulen
      for (let j = 0; j < 22; j++) { const ins = j * (w / 2 + 6) / 22; for (let x = x0 - 6 + ins; x <= x0 + w + 6 - ins; x++) B.set(x, yb - h - 4 - j, pick(ST, 0.55 - j / 60 + (j < 2 ? 0.2 : 0), x, j)); } for (let x = x0 - 8; x < x0 + w + 8; x++) for (let k = 0; k < 5; k++) B.set(x, yb - h - k, pick(ST, 0.7 - k * 0.1, x, k));
      const tw = textW('BANK', 2); text(B, 'BANK', x0 + w / 2 - tw / 2, yb - h - 19, hex('#2a2430'), 2);
      for (const cx of [x0 + 14, x0 + 48, x0 + w - 48, x0 + w - 14]) for (let y = yb - h + 5; y < yb - 4; y++) for (let i = -5; i <= 5; i++) B.set(cx + i, y, pick(ST, 0.65 - Math.abs(i + 2) / 10 + (i % 3 === 0 ? -0.12 : 0), cx + i, y));
      for (let i = -8; i < w + 8; i++) for (let k = 0; k < 4; k++) B.set(x0 + i, yb - 4 + k, pick(ST, 0.6 - k * 0.12, x0 + i, k));
      const dx = x0 + w / 2 - 12; for (let y = yb - 44; y < yb - 4; y++) for (let x = dx; x < dx + 24; x++) B.set(x, y, pick(P('#140c08 #24160e #3a2414 #563620'), 0.35 + (x - dx < 2 ? 0.2 : 0) + ((x - dx) % 12 === 0 ? -0.2 : 0), x, y)); B.rect(dx + 2, yb - 26, 20, 1, hex('#c89a3a'));
      clockFace(B, x0 + w / 2, yb - 54, 7, 5, 58); A.clk = [x0 + w / 2, yb - 54];
      for (const wx of [x0 + 26, x0 + w - 36]) { win(B, wx, yb - 52, 10, 26, wx < x0 + 50, { cross: false }); for (let k = 1; k < 10; k += 3) for (let j = 0; j < 26; j++) B.set(wx + k, yb - 52 + j, hex('#1a1214')); }
      A.gl.push([x0 + 31, yb - 39, 22, '#ffd27a', 0.35, 0], [A.clk[0], A.clk[1], 12, '#fff0c0', 0.2, 0]); lampPost(B, x0 - 18, yb + 4, 58, A); }); },
    fg: B => { for (let x = 0; x < B.w; x++) { const hh = 3 + N1(x * 0.3, 4) * 6; for (let j = 0; j < hh; j++) B.set(x, H - 1 - j, pick(GRAVD, 0.15 + j / hh * 0.2, x, j)); } trunk(B, 22, H + 4, 180, 20, { seed: 8, bend: 2 }); clump(B, 18, 8, 40, { seed: 72, dim: 0.6, maxi: 5, pal: LEAFD }); },
    glow: (t, A) => { const [x, y] = A.clk; dglow(x, y, 9, '#fff6d0', 0.15 + 0.1 * Math.sin(t * 3), 1.2); } });
  // Einzahlungsbeleg: 600 G, der Stempel kommt herunter
  const s2 = closeup(J, A, 'beleg', { d: 2.6, paint: (J, B, A) => { const M = P('#2a3a34 #3a4e46 #4e665c #688070 #8aa290 #b0c8b4'), light = (x, y) => cl(1 - Math.hypot(x - 260, y + 20) / 320, 0, 1) * 0.4;
      fillJobs(J, B, (x, y) => { const vn = Math.abs(fbm(x * 0.012 + 3, y * 0.03) - 0.5); return pick(M, 0.25 + light(x, y) + (N1(x * 0.04, y * 0.04) - 0.5) * 0.3 + (vn < 0.012 ? 0.22 : vn < 0.025 ? 0.08 : 0), x, y); }, 0, H, 45);   // grüner Marmor-Tresen mit feinen Adern
      J.push(() => { const x0 = 70, y0 = 30, w = 170, h = 120; for (let y = y0 + 4; y < y0 + h + 4; y++) for (let x = x0 + 5; x < x0 + w + 5; x++) B.set(x, y, hex('#0a1410'), 0.4);
        for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) B.set(x, y, pick(PAPER, 0.78 + light(x, y) * 0.3 - (N1(x * 0.1, y * 0.1) - 0.5) * 0.08 - (y === y0 ? 0.15 : 0), x, y));
        B.rect(x0 + 8, y0 + 8, w - 16, 6, hex('#2e6a5a')); text(B, 'DEPOSIT', x0 + 12, y0 + 9, hex('#e8f0e0'), 1); for (const yy of [y0 + 30, y0 + 46, y0 + 62, y0 + 96]) B.rect(x0 + 10, yy, w - 20, 1, hex('#a89878'));
        text(B, '600 G', x0 + 22, y0 + 70, hex('#1e2a5a'), 4); text(B, '17.58', x0 + 12, y0 + 34, hex('#1e2a5a'), 2);
        for (let k = 0; k < 40; k++) B.set(x0 + 110 + k, y0 + 100 + Math.round(Math.sin(k * 0.6) * 2), hex('#1e2a5a')); // Unterschrift (Kringel)
        const st = new Buf(60, 60); for (let a = 0; a < 6.283; a += 0.02) for (const r of [22, 23, 16]) st.set(30 + Math.cos(a) * r, 30 + Math.sin(a) * r, hex('#b82a2a')); text(st, 'PAID', 30 - textW('PAID', 2) / 2, 25, hex('#b82a2a'), 2); A.stamp = st.canvas(); }); },
    anim: (t, A) => { const u = ss(1.0, 1.25, t); if (t > 1.0) { const sc = 1 + (1 - u) * 0.5; dg.globalAlpha = u * 0.85; dg.drawImage(A.stamp, Math.round(200 - 30 * sc) + 20, Math.round(60 - 30 * sc) + 20, Math.round(60 * sc), Math.round(60 * sc)); dg.globalAlpha = 1; } },
    light: t => { dglow(270, -10, 170, '#ffcf80', 0.32, 1.5); if (t > 1.2 && t < 1.45) dglow(200, 60, 50, '#ffffff', 0.4 * (1 - (t - 1.2) / 0.25), 1.2); } });
  // kleine Münzen, ein ganzer Haufen
  const s3 = closeup(J, A, 'muenz', { d: 2.4, paint: (J, B, A) => { const M = P('#2a3a34 #3a4e46 #4e665c #688070 #8aa290'); fillJobs(J, B, (x, y) => pick(M, 0.25 + (N1(x * 0.04, y * 0.04) - 0.5) * 0.35 + cl(1 - Math.hypot(x - 160, y - 40) / 260, 0, 1) * 0.3, x, y), 0, H, 45); J.push(() => { A.cs = coinSpr(7, 3); A.heap = pts(13, 150, R => { const a = R() * 6.28, d = Math.pow(R(), 0.7), gy = 124 + Math.sin(a) * d * 26; return [168 + Math.cos(a) * d * 84, gy, (1 - d * d) * 26 + R() * 3, R()]; }); }); },
    anim: (t, A) => { const n = Math.floor(A.heap.length * ss(0.1, 1.6, t)), vis = A.heap.slice(0, n).sort((a, b) => (a[1] - a[2] * 0.15) - (b[1] - b[2] * 0.15)); for (const [x, gy, h] of vis) dg.drawImage(A.cs, Math.round(x) - 8 + 20, Math.round(gy - h) - 4 + 20); },
    light: t => { dglow(160, 30, 160, '#ffcf80', 0.28, 1.5); } });
  // Ärmel mit Tinte, sie summte (Notenköpfe steigen auf)
  const s4 = closeup(J, A, 'aermel', { d: 2.6, paint: (J, B, A) => { const M = P('#2a3a34 #3a4e46 #4e665c #688070 #8aa290'); fillJobs(J, B, (x, y) => pick(M, 0.25 + (N1(x * 0.04, y * 0.04) - 0.5) * 0.35 + cl(1 - Math.hypot(x - 100, y + 10) / 280, 0, 1) * 0.35, x, y), 0, H, 45);
      J.push(() => { // Ärmel liegt quer auf dem Tresen: Stoffrohr (oben hell), Falten, Manschette mit zwei Knöpfen, Tintenflecken
        for (let x = 0; x <= 214; x++) { const cy = 112 + x * 0.06, r = lerp(40, 30, x / 214); for (let y = Math.floor(cy - r); y <= cy + r; y++) { const u = (y - cy) / r; let v = 0.62 - u * 0.4 - u * u * 0.25 + Math.sin(x * 0.11 + u * 2) * 0.07 + (N2(x * 0.07, y * 0.2) - 0.5) * 0.18; const cuff = x > 178; if (cuff) v -= 0.08 + (x === 179 || x === 180 ? 0.25 : 0); B.set(x, y, pick(COAT, v, x, y)); } }
        for (let y = 84; y < 144; y++) for (let x = 0; x < 214; x++) { const cy = 112 + x * 0.06, r = lerp(40, 30, x / 214); if (Math.abs(y - cy) > r - 0.5 && Math.abs(y - cy) < r + 0.8) B.set(x, y, hex('#3a120a')); }
        ell(B, 214, 113, 4, 29, hex('#2a0c08')); ell(B, 213, 113, 2, 26, hex('#160604')); for (let x = 0; x < 216; x++) for (let k = 0; k < 5; k++) B.set(x + 4, 146 + x * 0.06 + k, hex('#0a1410'), 0.35 - k * 0.06);
        for (const by of [96, 118]) { ell(B, 196, by, 3, 3, hex('#e8d4a0')); B.set(195, by - 1, hex('#fff4d0')); B.set(197, by + 1, hex('#8a6a40')); }
        for (const [x, y, r] of [[186, 104, 5], [200, 126, 3], [172, 116, 4], [192, 88, 2], [164, 98, 2]]) { ell(B, x, y, r, r * 0.7, hex('#141e46')); B.set(x - 1, y - 1, hex('#4a5a9a')); } }); },
    anim: (t, A) => { for (let i = 0; i < 4; i++) { const k = ((t * 0.45 + i / 4) % 1), x = 200 + i * 14 + Math.sin(t * 2 + i) * 6, y = 96 - k * 80, a = Math.sin(k * Math.PI); if (t < 0.3 + i * 0.25) continue; dr(x, y, 3, 2, '#fff6dc', a); dr(x + 2, y - 6, 1, 6, '#fff6dc', a); if (i % 2) dr(x + 3, y - 6, 2, 1, '#fff6dc', a); } },
    light: t => { dglow(100, -10, 180, '#ffcf80', 0.3, 1.5); } });
  return { jobs: J, scenes: [s1, s2, s3, s4] }; });
// ------------------------------------------------------------------------------------------------------
// MANTEL – Idas Mantel an der Garderobe (Fall 3): Flur im Rathaus → der Mantel → Zettel aus der Tasche → Idas Schrift
// ------------------------------------------------------------------------------------------------------
const COAT = P('#4a1a10 #7a2e1c #a8442e #c4563a #d8704e #e88a66');
function coat(B, x, y0, s) { for (let y = 0; y < 120 * s; y++) { const t = y / (120 * s), w = Math.round((26 + t * 26) * s), xl = x - w / 2; for (let i = 0; i < w; i++) { const u = i / w; let v = 0.5 + (u < 0.15 ? -0.2 : u > 0.85 ? -0.28 : 0) + Math.sin(u * 9 + t * 2) * 0.08 + (N2((xl + i) * 0.1, y * 0.05) - 0.5) * 0.2 - t * 0.1; if (Math.abs(u - 0.52) < 0.02 && y > 14 * s) v -= 0.25; B.set(xl + i, y0 + y, pick(COAT, v, xl + i, y)); } }
  for (let j = 0; j < 26 * s; j++) for (let i = 0; i < 10 * s; i++) { B.set(x - 12 * s + i + j * 0.15, y0 + j, pick(COAT, 0.72 - i / (40 * s), x, j)); B.set(x + 2 * s + i - j * 0.15, y0 + j, pick(COAT, 0.3 - i / (40 * s), x, j)); } // Kragen/Revers
  for (const k of [0, 1, 2, 3]) { const by = y0 + (32 + k * 22) * s, bx = x + 4 * s; ell(B, bx, by, 2 * s, 2 * s, hex('#e8d4a0')); B.set(bx - 1, by - 1, hex('#fff4d0')); } }
film('mantel', () => { const J = [], A = {};
  const s1 = (() => { const B = new Buf(W + 40, H), Bf = new Buf(W + 60, H), o = 20; common(J); A.mot = pts(41, 24, R => [R() * W, 30 + R() * 120, R() * 6.28, R() * 0.6 + 0.4]);
    // Flur: Tapete mit Streifen oben, Holzvertäfelung unten, Dielen, Fenster mit Abendhimmel, Wandlampe, Garderobe
    fillJobs(J, B, (x, y) => { const lt = cl(1 - Math.hypot(x - 250, y - 30) / 220, 0, 1) * 0.4; if (y < 96) return pick(P('#2a1e1a #3a2a22 #4e382a #664a34 #806048'), 0.3 + lt + ((x >> 2) % 3 === 0 ? -0.08 : 0) + (N1(x * 0.05, y * 0.05) - 0.5) * 0.1, x, y); if (y < 142) return pick(WOOD, 0.22 + lt * 0.8 + (y === 96 ? 0.35 : 0) + (x % 34 < 2 ? -0.2 : 0) + (N2(x * 0.3, y * 0.05) - 0.5) * 0.2, x, y); return pick(WOOD, 0.2 + (y - 142) / 90 + (y % 9 === 0 ? -0.2 : 0) + (N2(x * 0.03, y * 0.8) - 0.5) * 0.25, x, y); }, 0, H, 45);
    J.push(() => { const wx = 40, wy = 18, ww = 50, wh = 64; for (let y = wy; y < wy + wh; y++) for (let x = wx; x < wx + ww; x++) B.set(x, y, pick(SKYD, (y - wy) / wh * 0.9 + 0.1, x, y)); for (let x = wx; x < wx + ww; x++) { const h = wy + 52 + Math.sin(x * 0.3) * 2; for (let y = h; y < wy + wh; y++) B.set(x, y, hex('#2a2034')); }
      for (let i = -3; i < ww + 3; i++) for (let k = 0; k < 3; k++) { B.set(wx + i, wy - 3 + k, WOOD[4]); B.set(wx + i, wy + wh + k, WOOD[5 - k]); } for (let j = 0; j < wh; j++) for (let k = 0; k < 3; k++) { B.set(wx - 3 + k, wy + j, WOOD[4]); B.set(wx + ww + k, wy + j, WOOD[3]); B.set(wx + ww / 2 - 1 + k, wy + j, WOOD[3]); } for (let i = 0; i < ww; i++) B.set(wx + i, wy + wh / 2, WOOD[3]);
      // Wandlampe
      const lx = 250, ly = 34; B.rect(lx - 3, ly - 8, 7, 3, hex('#8a6420')); for (let j = 0; j < 8; j++) for (let i = -5 + (j >> 1); i <= 5 - (j >> 1); i++) B.set(lx + i, ly - 5 + j, hex(j < 3 ? '#fff0b0' : '#e8c070')); A.lamp = [lx, ly];
      // Hakenleiste + Garderobe
      for (let x = 150; x < 330; x++) for (let k = 0; k < 6; k++) B.set(x, 40 + k, pick(WOOD, 0.55 - k * 0.08 + (k === 0 ? 0.2 : 0), x, k)); for (const hx of [170, 214, 262, 306]) { B.rect(hx, 46, 3, 5, hex('#c89a3a')); B.set(hx, 46, hex('#f6d880')); }
      // Hut links, Schal rechts
      for (let j = 0; j < 8; j++) for (let i = -10 + (j < 3 ? 4 : 0); i <= 10 - (j < 3 ? 4 : 0); i++) B.set(171 + i, 44 + j, pick(P('#1a1a24 #2a2a38 #3a3a4a #5a5a6a'), 0.5 - j / 20 + i / 40, i, j)); B.rect(165, 49, 13, 2, hex('#c8583a'));
      for (let j = 0; j < 64; j++) for (let i = 0; i < 8; i++) B.set(304 + i + Math.round(Math.sin(j * 0.1) * 1.5), 50 + j, pick(P('#141a3a #1e2a5a #26306a #3a4a8a'), 0.5 + (i < 2 ? 0.2 : 0) - (i > 5 ? 0.2 : 0), i, j)); for (let j = 54; j < 112; j += 8) B.rect(304, j, 9, 2, hex('#c8583a')); });
    J.push(() => { coat(B, 238, 48, 0.95); for (let x = 196; x < 286; x++) for (let k = 0; k < 4; k++) B.set(x, 166 + k, hex('#0a0604'), 0.3); A.F2 = B.canvas(); });
    J.push(() => { for (let x = 0; x < Bf.w; x++) for (let y = 0; y < 12; y++) Bf.set(x, y, pick(WOOD, 0.15 + y / 40, x, y)); for (let j = 0; j < H; j++) for (let i = 0; i < 18; i++) Bf.set(Bf.w - 26 + i, j, pick(WOOD, 0.12 + i / 40 + (N2(i, j * 0.1) - 0.5) * 0.2, i, j)); A.F3 = Bf.canvas(); });
    return { d: 4, draw(t) { const pan = Math.sin((t / 4 - 0.5) * Math.PI), p2 = -20 - pan * 5, p3 = -30 - pan * 11; blit(A.F2, p2, 0); const f = flick(t);
      dynStart(); dglow(A.lamp[0], A.lamp[1], 90, '#ffb050', 0.45 * f, 1.6); dglow(A.lamp[0], A.lamp[1], 20, '#fff0c0', 0.5 * f, 1.2); dglow(65, 50, 60, '#c08070', 0.2, 1.5); dynEnd(p2, 0, 'screen'); dynStart(); motes(A.mot, t, '#ffe8b0', 0.6); dynEnd(p2, 0); blit(A.F3, p3, -4); vignette(0.55); } }; })();
  // der Mantel, er schwingt ein wenig
  const s2 = closeup(J, A, 'mant', { d: 2.4, paint: (J, B, A) => { fillJobs(J, B, (x, y) => pick(P('#2a1e1a #3a2a22 #4e382a #664a34 #806048'), 0.35 + cl(1 - Math.hypot(x - 300, y) / 250, 0, 1) * 0.4 + ((x >> 2) % 3 === 0 ? -0.08 : 0), x, y), 0, H, 45); J.push(() => { const b = new Buf(160, 200); coat(b, 80, 2, 1.55); A.cs = b.canvas(); for (let x = 0; x < B.w; x++) for (let k = 0; k < 8; k++) B.set(x, k, pick(WOOD, 0.5 - k * 0.06, x, k)); }); },
    anim: (t, A) => { const sw = Math.round(Math.sin(t * 2.2) * 2); dg.drawImage(A.cs, 168 - 80 + sw + 20, 4 + 20); dr(166, 0, 5, 8, '#c89a3a'); }, light: t => { dglow(300, 0, 160, '#ffb050', 0.35 * flick(t), 1.5); } });
  // Tasche: ein Zettel schiebt sich heraus
  const s3 = closeup(J, A, 'tasche', { d: 2.5, paint: (J, B, A) => { fillJobs(J, B, (x, y) => pick(COAT, 0.45 + (N2(x * 0.06, y * 0.2) - 0.5) * 0.3 + Math.sin(x * 0.08 + y * 0.02) * 0.06 + cl(1 - Math.hypot(x - 280, y + 20) / 300, 0, 1) * 0.3 + ((x * 3 + y * 5) % 7 === 0 ? -0.06 : 0), x, y), 0, H, 45);
      J.push(() => { const pf = new Buf(W + 16, 90); for (let y = 0; y < 90; y++) for (let x = 90; x < 250; x++) { let v = 0.4 + (N2(x * 0.06, y * 0.2) - 0.5) * 0.3 + (y < 4 ? 0.25 : 0) - (y > 84 ? 0.2 : 0); if ((x === 96 || x === 243) && y % 4 < 2) v += 0.3; if (y === 7 && x % 5 < 3) v += 0.3; pf.set(x, y, pick(COAT, v, x, y)); } A.pf = pf.canvas();
        const n = new Buf(110, 120); for (let y = 0; y < 120; y++) for (let x = 0; x < 110; x++) n.set(x, y, pick(PAPER, 0.8 - (x > 104 ? 0.2 : 0) - (y < 2 ? 0.1 : 0) - (N1(x * 0.1, y * 0.1) - 0.5) * 0.1, x, y)); for (const yy of [14, 30, 46]) for (let k = 0; k < 80; k++) n.set(12 + k, yy + Math.round(Math.sin(k * 0.7) * 1.5), hex('#2a3a8a')); A.note = n.canvas();
        for (let y = 0; y < 8; y++) for (let x = 90; x < 250; x++) B.set(x, 82 + y, hex('#2a0e08'), 0.5); }); },
    anim: (t, A) => { const u = ss(0.3, 1.8, t); dg.drawImage(A.note, 115 + 20, Math.round(100 - u * 70) + 20); dg.drawImage(A.pf, 0 + 20, 90 + 20); }, light: t => { dglow(280, -10, 180, '#ffb050', 0.3 * flick(t), 1.5); } });
  // Idas Schrift: Kasse → Bank!! – darunter, kleiner, ein zweiter Satz
  const L1 = scrib(40, 62, 70, 16, 3), L2 = scrib(160, 62, 64, 16, 4), L3 = scrib(60, 128, 150, 9, 5), UL = polyPts([[160, 70], [226, 68]], 70), UL2 = polyPts([[160, 74], [224, 73]], 70), AR = polyPts([[116, 54], [148, 54], [142, 50], [148, 54], [142, 58]], 60);
  const s4 = closeup(J, A, 'zettel', { d: 3.0, paint: (J, B, A) => { fillJobs(J, B, (x, y) => pick(PAPER, 0.74 + cl(1 - Math.hypot(x - 280, y + 20) / 340, 0, 1) * 0.25 - (N1(x * 0.06, y * 0.06) - 0.5) * 0.1 - ((y % 22) === 0 ? 0.12 : 0), x, y), 0, H, 45); J.push(() => { for (let y = 0; y < H; y++) B.set(30, y, hex('#d08080')); }); },
    anim: (t, A) => { const c = '#1e2e7a'; drawTo(L1, ss(0.1, 0.6, t), c, 2); drawTo(AR, ss(0.6, 0.8, t), c, 2); drawTo(L2, ss(0.8, 1.3, t), c, 2); for (const [x, k] of [[236, 0], [246, 1]]) if (t > 1.35 + k * 0.1) { dr(x, 36, 3, 18, c); dr(x, 58, 3, 3, c); } drawTo(UL, ss(1.5, 1.7, t), c, 2); drawTo(UL2, ss(1.7, 1.9, t), c, 2); drawTo(L3, ss(2.0, 2.6, t), '#3a4a9a', 1); if (t > 2.6) { dr(216, 116, 2, 8, '#3a4a9a'); dr(214, 123, 3, 2, '#3a4a9a'); dr(218, 116, 4, 1, '#3a4a9a'); } },
    light: t => { dglow(280, -10, 200, '#ffcf80', 0.25, 1.5); } });
  return { jobs: J, scenes: [s1, s2, s3, s4] }; });
// ------------------------------------------------------------------------------------------------------
// TOR – Werkstor (Fall 4): vor Tag am Werk → drei schmale Spuren → Kohlenstaub → frisch geölte Kette
// ------------------------------------------------------------------------------------------------------
const SKYM = P('#141a3a #1e2448 #2e3258 #4a4466 #7a5a6a #b47c6a #dca070'), IRON = P('#0e0f12 #1a1c22 #2a2d34 #3c4048 #555a64 #7a808a');
function works(B, x0, yb, A) { const BR = P('#1a0e10 #2a1616 #3c1e1c #4e2a24 #5e3a30'); wall(B, x0, yb - 52, 120, 52, BR, { brick: 1, lit: () => -0.1 }); roof(B, x0 - 2, yb - 52, 124, 10, ROOFN);
  for (const [cx, h] of [[x0 + 24, 70], [x0 + 60, 84], [x0 + 96, 64]]) { for (let j = 0; j < h; j++) for (let i = -4; i <= 4; i++) B.set(cx + i, yb - 52 - j, pick(BR, 0.4 - i / 14 + (j % 6 === 0 ? -0.15 : 0), cx + i, j)); for (let i = -6; i <= 6; i++) B.set(cx + i, yb - 52 - h, BR[4]); }
  for (let i = 0; i < 7; i++) win(B, x0 + 8 + i * 16, yb - 40, 8, 12, false, { sill: false }); if (A) A.chim = [x0 + 60, yb - 52 - 84]; }
film('tor', () => { const J = [], A = {};
  const s1 = intro(J, A, { sky: SKYM, skyK: 150, stars: 30, starY: 50, starA: 0.6, seed: 61, sun: [300, 160, 160, '#ff9a50', 0.32],
    far: (B, A) => { farHills(B, 120, 4, P('#1a1a30 #24243c #30304a #403e58'), 6, 20); works(B, 120, 130, A); },
    farDyn: (t, A) => { smoke(A.chim[0], A.chim[1] - 2, t, 6, '#8a8a9a', 0.35, 14); },
    main: (J, B, A) => { J.push(() => { for (let y = 128; y < H; y++) for (let x = 0; x < B.w; x++) B.set(x, y, pick(GRAV, 0.25 + (y - 128) / 110 + (N2(x * 0.3, y * 0.3) - 0.5) * 0.35, x, y));
      // Zaun + Tor mit Bogen „HOLLOW WORKS“, Kette in der Mitte
      for (let x = 0; x < B.w; x++) { if (x > 120 && x < 240) continue; for (const yy of [96, 122]) { B.set(x, yy, IRON[3]); B.set(x, yy + 1, IRON[1]); } if (x % 6 === 0) for (let y = 92; y < 132; y++) { B.set(x, y, IRON[2]); B.set(x + 1, y, IRON[1]); } }
      for (const px of [118, 240]) for (let y = 70; y < 134; y++) for (let i = -4; i <= 4; i++) B.set(px + i, y, pick(IRON, 0.5 - i / 10 + (y % 10 === 0 ? 0.15 : 0), px + i, y));
      for (let x = 122; x < 238; x++) { if (x % 6 < 2) for (let y = 86; y < 132; y++) B.set(x, y, IRON[x % 6 ? 1 : 3]); for (const yy of [92, 128]) { B.set(x, yy, IRON[3]); B.set(x, yy + 1, IRON[1]); } }
      for (let a = 0; a <= 3.1416; a += 0.004) for (let k = 0; k < 10; k++) { const r = 60 + k; B.set(179 + Math.cos(a) * r, 92 - Math.sin(a) * r * 0.42, IRON[k < 2 || k > 7 ? 1 : 3]); }
      text(B, 'HOLLOW WORKS', 179 - textW('HOLLOW WORKS') / 2, 59, hex('#c8a046'), 1); for (let x = 178; x < 182; x++) for (let y = 86; y < 132; y++) B.set(x, y, IRON[0]);
      for (let k = 0; k < 9; k++) { const x = 162 + k * 4, y = 104 + Math.round(Math.sin(k / 8 * Math.PI) * 6); B.rect(x, y, 3, 3, hex(k % 2 ? '#c8ced4' : '#8e969e')); B.set(x, y, hex('#f4f8fa')); } B.rect(176, 110, 7, 8, hex('#c89a3a')); B.rect(176, 110, 7, 1, hex('#f6d880')); B.set(179, 113, hex('#2a1808')); B.rect(177, 106, 1, 4, hex('#8e969e')); B.rect(181, 106, 1, 4, hex('#8e969e'));
      // drei schmale Spuren im Staub vor dem Tor
      for (const x of [166, 179, 192]) for (let y = 134; y < H; y++) { const xx = x + (y - 134) * (x - 179) * 0.025; B.set(xx, y, hex('#141218')); B.set(xx + 1, y, hex('#2a262c')); }
      A.gl.push([130, 50, 10, '#ffd27a', 0.2, 1]); lampPost(B, 80, 136, 60, A); lampPost(B, 280, 136, 60, A); }); },
    fg: B => { for (let x = 0; x < B.w; x++) { const hh = 3 + N1(x * 0.3, 6) * 10; for (let j = 0; j < hh; j++) B.set(x + (j / hh) * Math.sin(x) * 2, H - 1 - j, pick(GRASS, 0.08 + j / hh * 0.45, x, j)); } clump(B, 6, 156, 28, { seed: 83, dim: 0.5, maxi: 4 }); } });
  // Staub: drei schmale Spuren ziehen sich von unten nach oben
  const s2 = closeup(J, A, 'staub', { d: 2.6, paint: (J, B) => { fillJobs(J, B, (x, y) => pick(GRAVD, 0.3 + (N2(x * 0.2, y * 0.2) - 0.5) * 0.4 + (N3(x * 0.8, y * 0.8) > 0.8 ? 0.2 : 0) + cl(1 - Math.hypot(x - 300, y + 20) / 320, 0, 1) * 0.25 - 0.15, x, y), 0, H, 45); J.push(() => { const R = rng(71); for (let i = 0; i < 160; i++) { const x = R() * B.w | 0, y = R() * H | 0; B.set(x, y, hex('#b8a898')); B.set(x + 1, y + 1, hex('#3a3236')); } }); },
    anim: (t, A) => { const tr = [[120, -0.12], [166, 0], [212, 0.12]]; tr.forEach(([x0, sl], k) => { const u = ss(0.2 + k * 0.15, 1.8 + k * 0.15, t), yEnd = H - u * (H + 10); for (let y = H; y > yEnd; y--) { const x = x0 + (H - y) * sl; dr(x - 7, y, 2, 1, '#b8a898', 0.8); dr(x + 6, y, 2, 1, '#b8a898', 0.8); dr(x - 5, y, 11, 1, '#4e4448'); dr(x - 4, y, 9, 1, '#3a3236'); const p = (y + k * 2) % 6; if (p < 2) { dr(x - 4, y, 3, 1, '#262024'); dr(x + 2, y, 3, 1, '#262024'); } else if (p < 4) dr(x - 1, y, 3, 1, '#262024'); } }); },
    light: t => { dglow(300, -20, 190, '#ffb070', 0.28, 1.5); }, fog: [[F_(1), 150, 8, 0.2]] });
  // Kohlenstaub zwischen den Spuren
  const s3 = closeup(J, A, 'kohle', { d: 2.3, paint: (J, B) => { fillJobs(J, B, (x, y) => { const tr = [80, 240].some(c => Math.abs(x - c - (y - 90) * 0.05) < 12); return pick(GRAVD, (tr ? 0.05 : 0.32) + (N2(x * 0.15, y * 0.15) - 0.5) * 0.4 + cl(1 - Math.hypot(x - 300, y + 20) / 320, 0, 1) * 0.25 - 0.15 + (tr && y % 7 === 0 ? 0.1 : 0), x, y); }, 0, H, 45);
      J.push(() => { const KO = P('#060608 #0e0e12 #1a1a20 #2a2a32 #4a4a58'); for (const [x, y, r] of [[160, 100, 16], [196, 128, 9], [132, 136, 7]]) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.max(Math.abs(i) * 0.9 + Math.abs(j) * 0.4, Math.hypot(i, j)); if (d > r * (0.8 + (N2(i * 0.3 + x, j * 0.3) - 0.5) * 0.5)) continue; B.set(x + i, y + j, pick(KO, 0.4 + (-i - j) / (r * 3) + ((i * 3 + j * 5) % 7 === 0 ? 0.25 : 0), i, j)); } }); A.dust = pts(73, 260, R => [100 + R() * 120, 20 + R() * 150, R() * 6.28]); },
    anim: (t, A) => { const n = Math.floor(A.dust.length * ss(0, 1.4, t)); for (let i = 0; i < n; i++) { const [x, y, ph] = A.dust[i]; dp(x, y, '#08080a'); if (Math.sin(t * 3 + ph * 5) > 0.92) dp(x, y, '#8a8aa0'); } },
    light: t => { dglow(300, -20, 190, '#ffb070', 0.28, 1.5); } });
  // die Kette: frisch geölt, ein Tropfen glänzt und fällt
  const s4 = closeup(J, A, 'kette', { d: 2.7, paint: (J, B, A) => { fillJobs(J, B, (x, y) => pick(SKYM, 0.35 + y / 500 + (N1(x * 0.02, y * 0.02) - 0.5) * 0.2, x, y), 0, H, 45);
      J.push(() => { for (let x = 0; x < B.w; x++) if (x % 40 < 12) for (let y = 0; y < H; y++) { const u = (x % 40) / 12; B.set(x, y, pick(IRON, 0.5 - Math.abs(u - 0.4) * 0.8 + (y % 30 === 0 ? 0.2 : 0), x, y)); }
        // Kettenglieder (große Ovale, abwechselnd flach/hochkant), Schloss
        A.links = []; for (let k = 0; k < 9; k++) { const x = 20 + k * 36, y = 76 + Math.sin(k / 8 * Math.PI) * 24; A.links.push([x, y]); if (k % 2) { for (let a = 0; a < 6.283; a += 0.02) for (let w = 0; w < 5; w++) B.set(x + Math.cos(a) * (6 + w * 0.3), y + Math.sin(a) * (18 - w), pick(P('#3a3e46 #6a7280 #a8b0ba #e4eaf0'), 0.6 - Math.sin(a) * 0.3 - w * 0.1, x, w)); } else { for (let a = 0; a < 6.283; a += 0.015) for (let w = 0; w < 5; w++) B.set(x + Math.cos(a) * (22 - w), y + Math.sin(a) * (8 + w * 0.3), pick(P('#3a3e46 #6a7280 #a8b0ba #e4eaf0'), 0.6 - Math.sin(a) * 0.35 - w * 0.08, x, w)); } }
        const lx = 168, ly = 126; for (let a = 3.1416; a < 6.283; a += 0.01) for (let w = 0; w < 5; w++) B.set(lx + Math.cos(a) * (14 - w), ly - 10 + Math.sin(a) * (18 - w), pick(P('#3a3e46 #6a7280 #a8b0ba #e4eaf0'), 0.6 - w * 0.1, lx, w)); brassPlate(B, lx, ly + 10, 20, 18); keyhole(B, lx, ly + 6, 2); }); },
    anim: (t, A) => { const g = (t * 0.6) % 1, gx = lerp(0, W, g); A.links.forEach(([x, y]) => { if (Math.abs(x - gx) < 20) { dr(x - 10, y - 9, 4, 1, '#ffffff', 0.8); dp(x - 6, y - 10, '#ffffff'); } });
      const d = ((t - 0.6) % 1.6 + 1.6) % 1.6, dy = d < 0.6 ? 0 : (d - 0.6) * (d - 0.6) * 90; const [x, y] = A.links[4]; dr(x - 1, y + 20 + dy, 3, 4, '#c8b060', 0.9); dp(x - 1, y + 20 + dy, '#fff6c8'); },
    light: t => { dglow(290, 160, 200, '#ffa860', 0.3, 1.5); } });
  return { jobs: J, scenes: [s1, s2, s3, s4] }; });
// ------------------------------------------------------------------------------------------------------
// UHR – Stempeluhr im Pförtnerhaus (Fall 4): Licht im Pförtnerhaus → dreihundert leere Fächer → Fach 117 → 5:58, Stempel
// ------------------------------------------------------------------------------------------------------
film('uhr', () => { const J = [], A = {};
  const s1 = intro(J, A, { sky: SKYM, skyK: 150, stars: 30, starY: 50, starA: 0.6, seed: 64, sun: [40, 160, 160, '#ff9a50', 0.3], dir: -1,
    far: (B, A) => { farHills(B, 120, 4, P('#1a1a30 #24243c #30304a #403e58'), 7, 18); works(B, 30, 128, A); },
    farDyn: (t, A) => { smoke(A.chim[0], A.chim[1] - 2, t, 6, '#8a8a9a', 0.3, 12); },
    main: (J, B, A) => { J.push(() => { for (let y = 132; y < H; y++) for (let x = 0; x < B.w; x++) B.set(x, y, pick(GRAV, 0.25 + (y - 132) / 110 + (N2(x * 0.3, y * 0.3) - 0.5) * 0.35, x, y));
      const x0 = 160, yb = 136, w = 72, h = 46, BR = P('#1a0e10 #2a1616 #3c1e1c #4e2a24 #6a3a30'); wall(B, x0, yb - h, w, h, BR, { brick: 1, lit: (x, y) => cl(1 - Math.hypot(x - 186, y - 110) / 60, 0, 1) * 0.3 }); roof(B, x0 - 4, yb - h, w + 8, 18, ROOFN);
      win(B, x0 + 12, yb - 34, 20, 16, true); B.rect(x0 + 48, yb - 32, 14, 32, hex('#1a100a')); B.rect(x0 + 49, yb - 31, 12, 30, hex('#2a1a10')); B.set(x0 + 58, yb - 16, hex('#e8c060'));
      B.rect(x0 + 18, yb - h - 6, textW('GATE') + 4, 9, hex('#2a1a10')); text(B, 'GATE', x0 + 20, yb - h - 4, hex('#f0d8a0'), 1);
      for (let x = 0; x < B.w; x++) { if (x > x0 - 6 && x < x0 + w + 6) continue; for (const yy of [104, 128]) { B.set(x, yy, IRON[3]); B.set(x, yy + 1, IRON[1]); } if (x % 6 === 0) for (let y = 100; y < 134; y++) { B.set(x, y, IRON[2]); B.set(x + 1, y, IRON[1]); } }
      A.gl.push([x0 + 22, yb - 26, 40, '#ffc070', 0.45, 1], [x0 + 22, yb - 26, 14, '#fff0c0', 0.4, 0]); for (let y = yb; y < yb + 30; y++) for (let x = x0 + 4; x < x0 + 44; x++) if (Math.abs(x - x0 - 22) < (y - yb) * 0.7 + 10) B.set(x, y, hex('#ffc070'), 0.12); }); },
    fg: B => { for (let x = 0; x < B.w; x++) { const hh = 3 + N1(x * 0.3, 2) * 10; for (let j = 0; j < hh; j++) B.set(x + (j / hh) * Math.sin(x) * 2, H - 1 - j, pick(GRASS, 0.08 + j / hh * 0.45, x, j)); } } });
  // Fächer-Regal: Schwenk über viele leere Fächer
  const RACK = (B, x0, y0, cols, rows, cw, ch, j0, j1) => { for (let j = j0 || 0; j < (j1 == null ? rows : j1); j++) for (let i = 0; i < cols; i++) { const x = x0 + i * cw, y = y0 + j * ch; for (let yy = 0; yy < ch; yy++) for (let xx = 0; xx < cw; xx++) { const e = xx < 2 || yy < 2; B.set(x + xx, y + yy, e ? pick(WOOD, 0.45 + (xx === 0 || yy === 0 ? 0.2 : 0), x + xx, y + yy) : pick(P('#06040a #0e0a10 #1a120e'), 0.4 - yy / ch * 0.4, x + xx, y + yy)); } B.rect(x + cw / 2 - 3, y + ch - 5, 7, 3, hex('#c89a3a')); B.set(x + cw / 2 - 3, y + ch - 5, hex('#f6d880')); } };
  const s2 = closeup(J, A, 'faecher', { d: 2.4, e: 140, p0: 60, p1: -60, paint: (J, B) => { fillJobs(J, B, (x, y) => pick(WOOD, 0.1 + (N1(x * 0.03, y * 0.3) - 0.5) * 0.2, x, y), 0, H, 45); for (let r = 0; r < 6; r++) J.push(() => { RACK(B, 4, 8, 16, 6, 28, 28, r, r + 1); }); },
    light: t => { dglow(160, 60, 200, '#ffc070', 0.25, 1.5); } });
  // Fach 117: eine einzige Karte
  const s3 = closeup(J, A, 'fach', { d: 2.4, paint: (J, B, A) => { fillJobs(J, B, (x, y) => pick(WOOD, 0.1 + (N1(x * 0.03, y * 0.3) - 0.5) * 0.2, x, y), 0, H, 45); for (let r = 0; r < 4; r++) J.push(() => RACK(B, -30, -40, 5, 4, 90, 80, r, r + 1)); J.push(() => { const x = -30 + 2 * 90, y = -40 + 1 * 80; B.rect(x + 30, y + 60, 30, 12, hex('#c89a3a')); B.rect(x + 30, y + 60, 30, 1, hex('#f6d880')); text(B, '117', x + 33, y + 63, hex('#2a1808'), 2);
        const c = new Buf(44, 70); for (let yy = 0; yy < 70; yy++) for (let xx = 0; xx < 44; xx++) c.set(xx, yy, pick(PAPER, 0.85 - (xx > 41 ? 0.2 : 0) - (N1(xx * 0.2, yy * 0.2) - 0.5) * 0.1, xx, yy)); for (let k = 0; k < 10; k++) { c.rect(4, 14 + k * 5, 36, 1, hex('#c8b898')); if (k < 8) text(c, '5.58', 6, 15 + k * 5 - 1, hex('#5a5470'), 1); } c.rect(0, 0, 44, 8, hex('#8a3a2a')); A.card = c.canvas(); A.cp = [x + 45, y + 4]; }); },
    anim: (t, A) => { const u = ss(0.2, 1.1, t); dg.drawImage(A.card, A.cp[0] - 22 + 20, Math.round(A.cp[1] - 50 + u * 26) + 20); }, light: t => { dglow(160, 60, 140, '#ffc070', 0.3, 1.5); } });
  // die Stempeluhr: Zeiger laufen auf 5:58, klack
  const s4 = closeup(J, A, 'stempel', { d: 2.6, paint: (J, B, A) => { fillJobs(J, B, (x, y) => pick(WOOD, 0.14 + cl(1 - Math.hypot(x - 168, y - 60) / 200, 0, 1) * 0.35 + (N1(x * 0.03, y * 0.3) - 0.5) * 0.2, x, y), 0, H, 45);
      J.push(() => { for (let y = 10; y < 170; y++) for (let x = 108; x < 228; x++) { const e = x < 112 || x > 223 || y < 14 || y > 165; B.set(x, y, pick(P('#2a1a10 #4a2e18 #6a4426 #8a5a30 #a06a36'), (e ? 0.2 : 0.55) + (x - 168) / -300 + (N2(x * 0.3, y * 0.05) - 0.5) * 0.15, x, y)); }
        ell(B, 168, 64, 38, 38, hex('#5a3e10')); ell(B, 168, 64, 36, 36, hex('#c89a3a')); ell(B, 168, 64, 33, 33, hex('#f2ead2')); for (let k = 0; k < 60; k++) { const a = k * Math.PI / 30, r = k % 5 ? 30 : 27; line(B, 168 + Math.cos(a) * r, 64 + Math.sin(a) * r, 168 + Math.cos(a) * 31, 64 + Math.sin(a) * 31, hex('#5a4a3a')); }
        for (let k = 1; k <= 12; k++) { const a = k * Math.PI / 6 - Math.PI / 2, s = String(k); text(B, s, 168 + Math.cos(a) * 22 - textW(s) / 2, 64 + Math.sin(a) * 22 - 2, hex('#3a2a1a'), 1); }
        for (let y = 118; y < 150; y++) for (let x = 132; x < 204; x++) B.set(x, y, pick(IRON, 0.35 + (y < 121 ? 0.3 : 0) + (x - 168) / -200, x, y)); B.rect(150, 124, 36, 6, hex('#06040a')); B.rect(160, 132, 16, 14, hex('#c89a3a')); B.rect(160, 132, 16, 2, hex('#f6d880')); }); },
    anim: (t, A) => { const u = ss(0.2, 1.4, t), mm = lerp(40, 58, u), hh = 5 + mm / 60, ah = hh / 12 * 6.283 - 1.5708, am = mm / 60 * 6.283 - 1.5708; for (let k = 0; k < 18; k++) { dr(168 + Math.cos(ah) * k - 1, 64 + Math.sin(ah) * k - 1, 3, 3, '#1c1410'); } for (let k = 0; k < 27; k++) dr(168 + Math.cos(am) * k, 64 + Math.sin(am) * k, 2, 2, '#1c1410'); dr(166, 62, 5, 5, '#c8342c');
      const kl = ss(1.5, 1.6, t) - ss(1.7, 1.9, t); dr(150, 124 - kl * 6, 36, 6, '#2a2d34'); if (t > 1.6) { dr(158, 100, 20, 14, '#f6ecc8'); dr(158, 100, 20, 2, '#8a3a2a'); dr(160, 106, 16, 1, '#5a5470'); } },
    light: t => { dglow(168, 64, 90, '#ffd890', 0.25, 1.5); if (t > 1.55 && t < 1.85) dglow(168, 126, 50, '#ffffff', 0.5 * (1 - (t - 1.55) / 0.3), 1.2); } });
  return { jobs: J, scenes: [s1, s2, s3, s4] }; });
// ------------------------------------------------------------------------------------------------------
// KREUZ – Wegweiser an der Kreuzung (Fall 5): Nacht an der Kreuzung → Kreidestriche → drei Löcher im Gras → rot-weißer Pflock
// ------------------------------------------------------------------------------------------------------
const SIGNW = P('#3a3628 #6a6450 #a8a290 #d8d2c0 #f0ead8 #ffffff');
film('kreuz', () => { const J = [], A = {};
  const s1 = intro(J, A, { sky: SKY, stars: 70, moon: [80, 30, 7], seed: 71,
    far: B => { farHills(B, 96, 6, HILL, 8, 30); for (let x = 0; x < B.w; x++) for (let y = 112; y < 124; y++) if (((x >> 3) + (y >> 1)) % 2) B.set(x, y, pick(GRASS, 0.2, x, y), 0.5); },
    main: (J, B, A) => { J.push(() => { meadow(B, () => 118, GRASS, 4); for (let y = 118; y < H; y++) for (let x = 0; x < B.w; x++) { const hw = Math.abs(y - 140) < 6 + (y - 118) * 0.2, vw = Math.abs(x - 180 - (y - 118) * 0.3) < 8 + (y - 118) * 0.55; if (hw || vw) B.set(x, y, pick(DIRT, 0.3 + (y - 118) / 160 + (N2(x * 0.4, y * 0.4) - 0.5) * 0.3, x, y)); }
      // Wegweiser: Pfahl, drei Schilder (eins verdreht)
      const px = 206; for (let y = 62; y < 146; y++) for (let i = -2; i <= 2; i++) B.set(px + i, y, pick(SIGNW, 0.6 - i * 0.12, px + i, y));
      const sign = (y, dir, len, lbl, tilt) => { for (let k = 0; k < len; k++) for (let j = 0; j < 9; j++) { const x = px + (dir > 0 ? 3 + k : -3 - k), yy = y + j + Math.round(k * tilt); B.set(x, yy, pick(SIGNW, 0.75 - (j === 0 ? -0.15 : 0) - (j === 8 ? 0.3 : 0), x, yy)); } for (let j = 0; j < 5; j++) { const x = px + dir * (3 + len + j), yy = y + 2 + j - (j > 2 ? (j - 2) * 2 : 0) + Math.round(len * tilt); B.set(x, yy, SIGNW[4]); B.set(x, yy + 1, SIGNW[4]); } text(B, lbl, px + (dir > 0 ? 7 : -len + 1), y + 2 + Math.round(len * 0.5 * tilt), hex('#1c2230'), 1); };
      sign(66, 1, 34, 'LAKE', 0); sign(80, -1, 40, 'WORKS', 0.08); sign(94, 1, 30, 'HILL', -0.1); A.gl.push([px, 80, 50, '#8a96d8', 0.18, 0]); }); },
    fg: B => { for (let x = 0; x < B.w; x++) { const hh = 6 + N1(x * 0.25, 5) * 14; for (let j = 0; j < hh; j++) B.set(x + (j / hh) * Math.sin(x * 1.3) * 3, H - 1 - j, pick(GRASS, 0.05 + j / hh * 0.45, x, j)); } },
    fog1: [[FOG1, 92, 6, 0.4]], fog2: [[FOG2, 118, -9, 0.35], [FOG1, 132, 11, 0.25]], parts: A => { A.ff = pts(75, 10, R => [R() * 300, 120 + R() * 50, R() * 6.28, R() * 0.6 + 0.4]); }, top: (t, A) => { fireflies(A.ff, t); } });
  // Kreidestriche auf Augenhöhe
  const CH = [[[120, 50], [124, 90]], [[134, 48], [137, 92]], [[148, 52], [150, 88]], [[162, 49], [165, 91]], [[112, 64], [176, 76]], [[196, 52], [200, 90]], [[210, 50], [212, 92]]].map(q => polyPts(q, 40));
  const s2 = closeup(J, A, 'pfahl', { d: 2.6, paint: (J, B) => { fillJobs(J, B, (x, y) => pick(SKY, 0.4 + (N1(x * 0.02, y * 0.02) - 0.5) * 0.2, x, y), 0, H, 45); J.push(() => { for (let y = 0; y < H; y++) for (let x = 90; x < 240; x++) { const u = (x - 90) / 150; B.set(x, y, pick(SIGNW, 0.35 + Math.sin(u * Math.PI) * 0.35 - (u > 0.8 ? 0.2 : 0) + (N2(x * 0.5, y * 0.03) - 0.5) * 0.15 + ((x * 7 + y) % 31 === 0 ? -0.2 : 0), x, y)); } }); },
    anim: t => { CH.forEach((q, i) => drawTo(q, ss(0.1 + i * 0.22, 0.3 + i * 0.22, t), '#fbfaf2', 2, 0.9)); }, light: t => { dglow(260, 10, 160, '#8a96d8', 0.25, 1.4); } });
  // drei Löcher im Dreieck (wie von einem Stativ)
  const s3 = closeup(J, A, 'loecher', { d: 2.4, paint: (J, B, A) => { fillJobs(J, B, (x, y) => pick(GRASS, 0.22 + y / 400 + (N1(x * 0.08, y * 0.12) - 0.5) * 0.45, x, y), 0, H, 45); J.push(() => { const R = rng(37); for (let i = 0; i < 420; i++) { const x = R() * B.w | 0, y = R() * H | 0, h = 5 + R() * 12 | 0, bd = (R() - 0.5) * 5; for (let j = 0; j < h; j++) B.set(x + bd * (j / h) ** 2, y - j, GRASS[Math.min(4, 1 + (j * 4 / h | 0))]); } A.holes = [[110, 80], [220, 92], [160, 150]]; }); },
    anim: (t, A) => { A.holes.forEach(([x, y], i) => { const a = ss(0.2 + i * 0.4, 0.45 + i * 0.4, t); if (a <= 0) return; for (let j = -5; j <= 5; j++) for (let k = -7; k <= 7; k++) if (k * k / 49 + j * j / 25 <= 1) dp(x + k, y + j, k * k / 49 + j * j / 25 > 0.6 ? '#3a2a1a' : '#0a0604', a); dr(x - 6, y - 6, 12, 1, '#7a5a34', a); }); if (t > 1.5) { const a = ss(1.5, 1.9, t) * 0.5, [p, q, r] = A.holes; for (const [u, v] of [[p, q], [q, r], [r, p]]) for (let k = 0; k <= 40; k++) dp(lerp(u[0], v[0], k / 40), lerp(u[1], v[1], k / 40), '#fff6d0', a * ((k % 4) < 2 ? 1 : 0)); } },
    light: t => { dglow(270, 0, 180, '#8a96d8', 0.3, 1.4); } });
  // rot-weißer Holzpflock
  const s4 = closeup(J, A, 'pflock', { d: 2.4, paint: (J, B) => { fillJobs(J, B, (x, y) => pick(GRASS, 0.22 + y / 400 + (N1(x * 0.08, y * 0.12) - 0.5) * 0.45, x, y), 0, H, 45);
      J.push(() => { for (let y = 20; y < 150; y++) for (let i = -8; i <= 8; i++) { const band = Math.floor((y - 20) / 18) % 2, v = 0.5 - i / 20; B.set(168 + i, y, band ? pick(SIGNW, v + 0.2, i, y) : pick(P('#4a0e0a #7a1a14 #b8342c #e0584a'), v, i, y)); } for (let j = 0; j < 12; j++) for (let i = -8 + j * 0.6; i <= 8 - j * 0.6; i++) B.set(168 + i, 20 - j, pick(P('#4a0e0a #7a1a14 #b8342c #e0584a'), 0.5 - i / 20, i, j));
        const R = rng(39); for (let i = 0; i < 300; i++) { const x = R() * B.w | 0, y = 120 + R() * 60 | 0, h = 6 + R() * 14 | 0, bd = (R() - 0.5) * 5; for (let j = 0; j < h; j++) B.set(x + bd * (j / h) ** 2, y - j, GRASS[Math.min(4, 1 + (j * 4 / h | 0))]); } }); },
    light: t => { dglow(270, 0, 180, '#8a96d8', 0.3, 1.4); dglow(168, 80, 40, '#c8d0ff', 0.12 + 0.05 * Math.sin(t * 2), 1.4); }, fog: [[F_(1), 130, 8, 0.3]] });
  return { jobs: J, scenes: [s1, s2, s3, s4] }; });
// ------------------------------------------------------------------------------------------------------
// ZIMMER – Sleepy Owl, Zimmer 4 (Fall 5): Motel bei Nacht → Karte mit roten Linien → Briefkopf → kalter Tee, Wecker 22:45
// ------------------------------------------------------------------------------------------------------
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 4: 'fgbc', 5: 'afgcd' };
function seg7(x, y, d, c, s) { const on = SEG[d] || ''; const H2 = (xx, yy) => dr(x + xx * s, y + yy * s, 4 * s, s, c), V = (xx, yy) => dr(x + xx * s, y + yy * s, s, 4 * s, c);
  if (on.includes('a')) H2(1, 0); if (on.includes('g')) H2(1, 5); if (on.includes('d')) H2(1, 10); if (on.includes('f')) V(0, 1); if (on.includes('b')) V(5, 1); if (on.includes('e')) V(0, 6); if (on.includes('c')) V(5, 6); }
film('zimmer', () => { const J = [], A = {};
  const s1 = intro(J, A, { sky: SKY, stars: 60, seed: 81,
    far: B => { farHills(B, 100, 5, HILL, 9, 26); },
    main: (J, B, A) => { J.push(() => { for (let y = 132; y < H; y++) for (let x = 0; x < B.w; x++) B.set(x, y, pick(GRAV, 0.22 + (y - 132) / 120 + (N2(x * 0.3, y * 0.3) - 0.5) * 0.3 + ((x % 40 === 0 && y > 140) ? 0.3 : 0), x, y));
      const x0 = 40, yb = 134, w = 250, h = 40; wall(B, x0, yb - h, w, h, P('#141a1e #1e2a2e #2a3a3e #3a4e50 #50686a'), { plank: 1 }); for (let x = x0 - 6; x < x0 + w + 6; x++) for (let j = 0; j < 7; j++) B.set(x, yb - h - j + 3, pick(ROOFN, 0.5 - j * 0.05, x, j));
      for (let i = 0; i < 6; i++) { const dx = x0 + 14 + i * 40; B.rect(dx, yb - 30, 14, 30, hex(i === 3 ? '#3a1c10' : '#1a1010')); B.rect(dx + 1, yb - 29, 12, 28, hex(i === 3 ? '#5a2e18' : '#2a1a14')); text(B, String(i + 1), dx + 5, yb - 26, hex('#c8a046'), 1); win(B, dx + 18, yb - 26, 12, 10, i === 3, { sill: false }); if (i === 3) A.gl.push([dx + 24, yb - 21, 22, '#ffd27a', 0.45, 0]); }
      // Leuchtschild: Eule + SLEEPY OWL (Neon)
      const sx = 290, sy = 40; for (let y = sy + 34; y < yb; y++) { B.set(sx + 20, y, IRON[2]); B.set(sx + 21, y, IRON[1]); } B.rect(sx, sy, 44, 36, hex('#14141e')); B.rect(sx + 1, sy + 1, 42, 34, hex('#1e1e2c')); A.neon = [sx, sy]; }); },
    glow: (t, A) => { const [sx, sy] = A.neon, on = !(Math.sin(t * 13) > 0.92 && t > 1.5 && t < 2.6), c = on ? '#ff5ab8' : '#5a2a48', c2 = on ? '#5af0e0' : '#2a5a58';
      dglow(sx + 22, sy + 18, 30, '#ff5ab8', on ? 0.35 : 0.1, 1.5); for (let a = 0; a < 6.28; a += 0.08) { dp(sx + 14 + Math.cos(a) * 5, sy + 12 + Math.sin(a) * 5, c); dp(sx + 30 + Math.cos(a) * 5, sy + 12 + Math.sin(a) * 5, c); } dp(sx + 14, sy + 12, c2); dp(sx + 30, sy + 12, c2); dp(sx + 22, sy + 17, '#f0c050'); dp(sx + 21, sy + 18, '#f0c050'); dp(sx + 23, sy + 18, '#f0c050');
      const L = ['SLEEPY', 'OWL']; L.forEach((s, j) => { let x = sx + 22 - (s.length * 4 - 1) / 2; for (const ch of s) { const g = FONT[ch]; for (let jj = 0; jj < 5; jj++) for (let i = 0; i < g[0].length; i++) if (g[jj][i] === '#') dp(x + i, sy + 22 + j * 7 + jj - 1, c2); x += g[0].length + 1; } }); },
    fg: B => { for (let x = 0; x < B.w; x++) { const hh = 3 + N1(x * 0.3, 8) * 6; for (let j = 0; j < hh; j++) B.set(x, H - 1 - j, pick(GRAV, 0.12 + j / hh * 0.2, x, j)); } /* geparktes Auto (Silhouette) */ for (let y = 0; y < 26; y++) for (let x = 0; x < 80; x++) { const top = y < 10 ? (x > 18 && x < 58) : true; if (!top) continue; B.set(250 + x, 150 + y, pick(P('#0a0a12 #12121e #1c1c2c #2a2a3e'), 0.4 + (y < 2 || (y === 10) ? 0.3 : 0) - y / 60, x, y)); } for (const wx of [266, 314]) ell(B, wx, 176, 7, 7, hex('#06060a')); } });
  // Karte vom Tal: rote Linien ziehen sich vom Werk zum Hügel
  const RL = [polyPts([[96, 128], [140, 108], [180, 96], [222, 70]], 120), polyPts([[100, 134], [150, 124], [196, 104], [228, 78]], 120)];
  const s2 = closeup(J, A, 'karte', { d: 2.7, paint: (J, B) => { planks(J, B, 0, H, 34, WOOD, (x, y) => cl(1 - Math.hypot(x - 280, y + 20) / 300, 0, 1) * 0.35, 4);
      J.push(() => { const x0 = 40, y0 = 20, w = 240, h = 146; for (let y = y0 + 5; y < y0 + h + 5; y++) for (let x = x0 + 6; x < x0 + w + 6; x++) B.set(x, y, hex('#0a0604'), 0.4); for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) B.set(x, y, pick(PAPER, 0.72 - ((x - x0) % 80 < 2 ? 0.15 : 0) - (N1(x * 0.05, y * 0.05) - 0.5) * 0.1, x, y));
        for (let x = x0 + 4; x < x0 + w - 4; x++) { const yy = 150 + Math.round(4 * Math.sin(x * 0.06)); B.rect(x, yy, 1, 3, hex('#8cc4dc')); } for (const [cx, cy, r] of [[110, 60, 26], [240, 130, 20]]) for (let a = 0; a < 6.28; a += 0.02) for (const k of [0, 6, 12]) B.set(cx + Math.cos(a) * (r - k), cy + Math.sin(a) * (r - k) * 0.6, hex('#b0a080'));
        for (let y = 112; y < 140; y++) for (let x = 80; x < 110; x++) if ((x + y) % 2) B.set(x, y, hex('#9c4c38')); B.rect(96, 104, 4, 10, hex('#7e3a2c')); text(B, 'WORKS', 78, 142, hex('#5a3a2a'), 1);
        for (let k = 0; k < 18; k++) for (let j = 0; j <= Math.min(k, 17 - k); j++) B.set(214 + k, 74 - j, hex('#7aa05c')); ell(B, 223, 62, 3, 3, hex('#5ea890')); text(B, 'HILL', 214, 78, hex('#5a3a2a'), 1); }); },
    anim: t => { RL.forEach((q, i) => { drawTo(q, ss(0.3 + i * 0.5, 1.3 + i * 0.5, t), '#e0242c', 2); }); if (t > 2.1) for (const [x, y] of [[140, 108], [150, 124]]) { dr(x - 1, y - 1, 3, 3, '#fff6d6'); dp(x, y, '#e0242c'); } }, light: t => { dglow(280, -10, 190, '#ffd080', 0.28, 1.5); } });
  // Briefkopf: Thorne & Sons
  const s3 = closeup(J, A, 'kopf', { d: 2.3, paint: (J, B) => { fillJobs(J, B, (x, y) => pick(PAPER, 0.76 + cl(1 - Math.hypot(x - 280, y + 20) / 320, 0, 1) * 0.2 - (N1(x * 0.06, y * 0.06) - 0.5) * 0.08, x, y), 0, H, 45);
      J.push(() => { B.rect(40, 30, 250, 10, hex('#1e3a6e')); B.rect(40, 46, 150, 4, hex('#1e3a6e')); text(B, 'THORNE & SONS', 52, 58, hex('#1e3a6e'), 3); text(B, 'SURVEYORS', 52, 80, hex('#5a6a8a'), 2); for (let y = 108; y < 170; y += 10) B.rect(52, y, 200 - (y % 30), 1, hex('#c4bca4')); }); },
    light: t => { dglow(280, -10, 200, '#ffd080', 0.25, 1.5); } });
  // kalter Tee (kein Dampf) und der Wecker: 22:45
  const s4 = closeup(J, A, 'wecker', { d: 2.6, paint: (J, B) => { planks(J, B, 100, H, 30, WOOD, (x, y) => cl(1 - Math.hypot(x - 240, y - 40) / 300, 0, 1) * 0.35, 6); fillJobs(J, B, (x, y) => pick(P('#141a1e #1e2a2e #2a3a3e #3a4e50'), 0.25 + (N1(x * 0.03, y * 0.03) - 0.5) * 0.2, x, y), 0, 100, 50);
      J.push(() => { // Tasse (von der Seite), Tee, Teebeutel-Faden mit Zettel
        for (let y = 0; y < 44; y++) for (let x = -24; x <= 24; x++) { if (Math.abs(x) > 24 - (y > 36 ? (y - 36) * 1.2 : 0)) continue; B.set(80 + x, 112 + y, pick(P('#8a8678 #b8b4a8 #dad6cc #f2f0e8'), 0.75 - x / 70 - y / 140, x, y)); } ell(B, 80, 112, 24, 6, hex('#c8c4b8')); ell(B, 80, 112, 21, 4.5, hex('#4a2e18')); ell(B, 78, 111, 8, 1.5, hex('#6a4426'));
        for (let a = -1.4; a < 1.4; a += 0.02) for (let k = 0; k < 4; k++) B.set(104 + Math.cos(a) * (12 - k), 130 + Math.sin(a) * (10 - k), hex('#dad6cc')); line(B, 70, 112, 60, 92, hex('#f2f0e8')); line(B, 60, 92, 64, 130, hex('#f2f0e8')); B.rect(58, 128, 10, 10, hex('#d8c070'));
        for (let y = 0; y < 64; y++) for (let x = 0; x < 120; x++) { const e = x < 3 || x > 116 || y < 3 || y > 60; B.set(190 + x, 84 + y, pick(P('#4a0e0c #8a1c18 #b83a30 #e8605a'), e ? 0.25 : 0.55 - y / 140, x, y)); } B.rect(198, 92, 104, 44, hex('#081008')); for (const lx of [186, 308]) { B.rect(lx, 78, 10, 6, hex('#c8ccd0')); } B.rect(194, 148, 8, 6, hex('#3a3a40')); B.rect(298, 148, 8, 6, hex('#3a3a40')); }); },
    anim: t => { const on = Math.floor(t * 2) % 2 === 0 || t < 0.4; const c = '#7dff8a'; [[2, 204], [2, 228], [4, 262], [5, 286]].forEach(([d, x]) => seg7(x, 98, d, c, 3)); if (on) { dr(254, 104, 3, 3, c); dr(254, 118, 3, 3, c); } },
    light: t => { dglow(250, 114, 70, '#7dff8a', 0.18, 1.4); dglow(240, 30, 170, '#ffd080', 0.18, 1.5); } });
  return { jobs: J, scenes: [s1, s2, s3, s4] }; });
// ------------------------------------------------------------------------------------------------------
// KARTE – Fogwick Post Office (Fall 6): Post im Frühling mit Linde → Karte fällt in Fach 13 → Stempel Marrow Junction → das W mit dem Haken
// ------------------------------------------------------------------------------------------------------
const LIND = P('#1e3a1e #2e5a2a #46803a #64a048 #8ac060 #c4e08a'), BLUE = P('#f6efb8 #fff8d8');
film('karte', () => { const J = [], A = {};
  const s1 = intro(J, A, { sky: SKYT, skyK: 140, seed: 91, sun: [60, 20, 90, '#fff0c0', 0.35],
    far: B => { farHills(B, 108, 5, P('#6a8aa8 #7a9ab4 #8aaabe #a0bccc'), 3, 30); },
    main: (J, B, A) => { J.push(() => { for (let y = 140; y < H; y++) for (let x = 0; x < B.w; x++) B.set(x, y, pick(GRAVD, 0.5 + (y - 140) / 160 + (N2(x * 0.3, y * 0.3) - 0.5) * 0.3 + ((x + (y >> 2) * 5) % 18 === 0 ? -0.15 : 0), x, y));
      const x0 = 120, yb = 142, w = 130, h = 62, WP = P('#6a5a50 #8a7868 #a89480 #c8b49a #e0d0b4 #f2e6cc'); wall(B, x0, yb - h, w, h, WP, { brick: 1, lit: (x, y) => cl(1 - Math.hypot(x - 100, y - 20) / 260, 0, 1) * 0.25 }); roof(B, x0 - 4, yb - h, w + 8, 24, P('#3a2a2e #5a3a3a #7a4a44 #9a5a4e'));
      B.rect(x0 + w / 2 - 22, yb - h + 6, 44, 12, hex('#e8c040')); B.rect(x0 + w / 2 - 21, yb - h + 7, 42, 10, hex('#f6d860')); text(B, 'POST', x0 + w / 2 - textW('POST', 2) / 2, yb - h + 8, hex('#2a3a6a'), 2);
      for (const wx of [x0 + 12, x0 + w - 32]) { win(B, wx, yb - 40, 20, 22, false); for (let j = 0; j < 22; j++) for (let i = 0; i < 20; i++) if (j < 6 || i < 3) B.set(wx + i, yb - 40 + j, hex('#a8c8e0'), 0.5); }
      const dx = x0 + w / 2 - 10; B.rect(dx, yb - 34, 20, 34, hex('#2e4a7a')); B.rect(dx + 1, yb - 33, 18, 32, hex('#3a5a8e')); win(B, dx + 4, yb - 30, 12, 10, false, { sill: false }); B.set(dx + 16, yb - 16, hex('#f0c040'));
      // gelber Briefkasten
      const mx = x0 + w + 16; B.rect(mx, yb - 30, 16, 22, hex('#c89a20')); B.rect(mx + 1, yb - 29, 14, 20, hex('#f0c040')); B.rect(mx + 3, yb - 26, 10, 2, hex('#2a1a10')); B.rect(mx + 6, yb - 8, 4, 8, hex('#3a3a40')); });
      J.push(() => { // Linde in Blüte links
        trunk(B, 70, 142, 70, 12, { seed: 4 }); for (const [cx, cy, r, sd] of [[70, 66, 34, 1], [44, 82, 24, 2], [98, 80, 26, 3], [72, 40, 26, 4], [56, 56, 22, 5], [90, 54, 22, 6]]) clump(B, cx, cy, r, { seed: sd * 31, pal: LIND, lx: -0.7, ly: -0.6 });
        const R = rng(93); for (let i = 0; i < 160; i++) { const a = R() * 6.28, d = R() * 40; B.set(70 + Math.cos(a) * d * 1.2, 66 + Math.sin(a) * d * 0.9, BLUE[i % 2]); } }); },
    fg: B => { for (let x = 0; x < B.w; x++) { const hh = 4 + N1(x * 0.3, 9) * 8; for (let j = 0; j < hh; j++) B.set(x + (j / hh) * Math.sin(x) * 2, H - 1 - j, pick(GRASSD, 0.25 + j / hh * 0.5, x, j)); } const R = rng(95); for (let i = 0; i < 30; i++) { const x = R() * B.w, y = H - 2 - R() * 8; B.set(x, y, hex(i % 3 ? '#f6efb8' : '#e8a0b0')); } },
    fog1: [], fog2: [], vig: 0.35, parts: A => { A.bl = pts(97, 18, R => [R() * W, R() * 120, R() * 6.28, R() * 0.6 + 0.5, R() < 0.5 ? '#f6efb8' : '#fff8d8']); }, top: (t, A) => { leaves(A.bl, t * 0.6); } });
  // Postfächer: die Karte fällt in Fach 13
  const s2 = closeup(J, A, 'faecher', { d: 2.5, paint: (J, B, A) => { fillJobs(J, B, (x, y) => pick(WOOD, 0.3 + (N1(x * 0.03, y * 0.3) - 0.5) * 0.2, x, y), 0, H, 45);
      for (let jr = 0; jr < 3; jr++) J.push(() => { for (let j = jr; j < jr + 1; j++) for (let i = 0; i < 5; i++) { const x = 10 + i * 66, y = 12 + j * 56, n = 6 + j * 5 + i + 1; for (let yy = 0; yy < 52; yy++) for (let xx = 0; xx < 62; xx++) { const e = xx < 3 || yy < 3; B.set(x + xx, y + yy, e ? pick(WOOD, 0.55, x + xx, y + yy) : pick(P('#140c08 #24160e #3a2414'), 0.5 - yy / 100, x + xx, y + yy)); } B.rect(x + 22, y + 42, 20, 9, hex('#c89a3a')); B.rect(x + 22, y + 42, 20, 1, hex('#f6d880')); text(B, String(n), x + 32 - textW(String(n)) / 2, y + 44, hex('#2a1808'), 1); if (n === 13) A.f13 = [x + 31, y]; } });
      J.push(() => { const c = new Buf(48, 32); for (let yy = 0; yy < 32; yy++) for (let xx = 0; xx < 48; xx++) c.set(xx, yy, pick(PAPER, 0.82 - (yy > 29 ? 0.2 : 0), xx, yy)); c.rect(34, 3, 10, 12, hex('#3f8a5c')); for (let k = 0; k < 3; k++) c.rect(4, 18 + k * 4, 26, 1, hex('#1e2a5a')); line(c, 4, 6, 6, 12, hex('#1e2a5a')); line(c, 6, 12, 8, 8, hex('#1e2a5a')); line(c, 8, 8, 10, 12, hex('#1e2a5a')); line(c, 10, 12, 12, 5, hex('#1e2a5a')); A.pk = c.canvas(); }); },
    anim: (t, A) => { const [x, y] = A.f13, u = ss(0.3, 1.2, t), yy = lerp(-40, y + 14, u * u); dg.drawImage(A.pk, x - 24 + 20, Math.round(yy) + 20); }, light: t => { dglow(40, -10, 180, '#fff0c0', 0.3, 1.5); } });
  // der Stempel: Marrow Junction, über die Briefmarke gedrückt
  const s3 = closeup(J, A, 'stempel', { d: 2.3, paint: (J, B, A) => { fillJobs(J, B, (x, y) => pick(PAPER, 0.8 - (N1(x * 0.05, y * 0.05) - 0.5) * 0.1, x, y), 0, H, 45);
      J.push(() => { const sx = 200, sy = 30; for (let y = 0; y < 110; y++) for (let x = 0; x < 90; x++) { const e = (x < 4 || x > 85 || y < 4 || y > 105) && ((x + y) % 6 < 3); B.set(sx + x, sy + y, e ? PAPER[4] : pick(P('#1e4a30 #2e6a44 #3f8a5c #7ac89a'), 0.5 + (y < 30 ? 0.15 : 0), x, y)); }
        ell(B, sx + 45, sy + 56, 18, 26, hex('#d8e8a0')); line(B, sx + 45, sy + 30, sx + 45, sy + 90, hex('#5a8a3a'), 2); for (let k = 0; k < 6; k++) { line(B, sx + 45, sy + 40 + k * 8, sx + 30, sy + 34 + k * 8, hex('#5a8a3a')); line(B, sx + 45, sy + 40 + k * 8, sx + 60, sy + 34 + k * 8, hex('#5a8a3a')); }
        const st = new Buf(110, 110); for (let a = 0; a < 6.283; a += 0.01) for (const r of [50, 51, 34]) st.set(55 + Math.cos(a) * r, 55 + Math.sin(a) * r, hex('#2a2440')); text(st, 'MARROW', 55 - textW('MARROW', 2) / 2, 20, hex('#2a2440'), 2); text(st, 'JCT', 55 - textW('JCT', 2) / 2, 80, hex('#2a2440'), 2); st.rect(28, 52, 54, 2, hex('#2a2440')); text(st, '1986', 55 - textW('1986', 2) / 2, 40, hex('#2a2440'), 2); for (let k = 0; k < 5; k++) st.rect(4, 62 + k * 6, 102, 1, hex('#2a2440'), 0); A.st = st.canvas();
        for (let k = 0; k < 4; k++) for (let x = 40; x < 190; x++) B.set(x, 60 + k * 16 + Math.round(Math.sin(x * 0.3 + k) * 1.5), hex('#2a2440'), 0.0); }); },
    anim: (t, A) => { const u = ss(0.5, 0.75, t); if (t > 0.5) { const sc = 1 + (1 - u) * 0.4, s = Math.round(110 * sc); dg.globalAlpha = 0.85 * u; dg.drawImage(A.st, Math.round(190 - s / 2) + 20, Math.round(84 - s / 2) + 20, s, s); dg.globalAlpha = 1; } if (t > 0.8) for (let k = 0; k < 4; k++) for (let x = 250; x < 320; x++) dp(x, 60 + k * 14 + Math.round(Math.sin(x * 0.3 + k) * 2), '#2a2440', ss(0.8, 1.1, t) * 0.8); },
    light: t => { dglow(40, -10, 200, '#fff0c0', 0.25, 1.5); if (t > 0.72 && t < 1.0) dglow(190, 84, 60, '#ffffff', 0.4 * (1 - (t - 0.72) / 0.28), 1.2); } });
  // das W mit dem kleinen Haken, Strich für Strich; eine Lindenblüte weht vorbei
  const WS = polyPts([[70, 50], [90, 140], [118, 70], [146, 140], [176, 40], [190, 26], [204, 36], [198, 52], [184, 50]], 260);
  const s4 = closeup(J, A, 'w', { d: 2.8, paint: (J, B) => { fillJobs(J, B, (x, y) => pick(PAPER, 0.8 + cl(1 - Math.hypot(x - 60, y + 20) / 340, 0, 1) * 0.15 - (N1(x * 0.05, y * 0.05) - 0.5) * 0.1, x, y), 0, H, 45); },
    anim: t => { drawTo(WS, ss(0.1, 1.7, t), '#1e2a5a', 4); drawTo(WS, ss(0.1, 1.7, t), '#3a4a8a', 2); const u = ss(1.2, 2.8, t), x = lerp(-10, 330, u), y = 40 + Math.sin(u * 8) * 16 + u * 60; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) dr(x + i * 2, y + j * 2, 2, 2, i || j ? '#f6efb8' : '#e0c860'); dr(x + 5, y - 3, 6, 3, '#6aa646'); },
    light: t => { dglow(60, -10, 200, '#fff0c0', 0.25, 1.5); } });
  return { jobs: J, scenes: [s1, s2, s3, s4] }; });
// ------------------------------------------------------------------------------------------------------
// BUCH – Gästebuch im Grand (Fall 6): die Ruine am See → das Gästebuch blättert zurück → 1927 H. Ashby → 1986 N. Ashby: dasselbe A
// ------------------------------------------------------------------------------------------------------
function bigA(x, y, s) { const q = (pts, n) => polyPts(pts.map(([a, b]) => [x + a * s, y + b * s]), Math.round(n * s));   // Ashby-A: hoher Bogen, Querstrich mit kleiner Schleife rechts, Schwung unten
  return [q([[-2, 30], [2, 22], [6, 10], [10, 1], [12, 0], [14, 4], [17, 18], [20, 30], [23, 32], [26, 29]], 90), q([[3, 19], [10, 17], [18, 15], [22, 12], [21, 9], [18, 10], [17, 14], [19, 17]], 60)]; }
function drawA(L, f, c, w) { const n = L.length; L.forEach((p, i) => drawTo(p, f * n - i, c, w)); }
film('buch', () => { const J = [], A = {};
  const s1 = intro(J, A, { sky: SKYD, skyK: 130, stars: 26, starY: 40, starA: 0.7, seed: 101, sun: [230, 120, 120, '#ff9a50', 0.3],
    far: B => { farHills(B, 92, 6, P('#2a2034 #3a2c44 #4e3a54 #6a4a62'), 4, 30); },
    main: (J, B, A) => { J.push(() => { // See mit Spiegelung, Ufer, Hotel-Ruine
      for (let y = 112; y < H; y++) for (let x = 0; x < B.w; x++) { const ref = 112 - (y - 112); B.set(x, y, pick(P('#141a3a #22284e #3a3a62 #5e4a6a #8a5a62'), 0.55 - (y - 112) / 120 + (Math.sin(x * 0.2 + y * 1.3) > 0.85 ? 0.2 : 0), x, y)); }
      const x0 = 90, yb = 112, w = 150, h = 66, RU = P('#140e14 #22182a #30223a #42304a #58405a'); wall(B, x0, yb - h, w, h, RU, { brick: 1, lit: () => -0.05 });
      for (let x = x0; x < x0 + w; x++) { const gap = (x > x0 + 96 && x < x0 + 122) ? 10 + Math.abs(x - x0 - 109) * -0.8 + 12 : 0; for (let j = 0; j < 18 - Math.max(0, gap); j++) B.set(x, yb - h - j, pick(ROOFN, 0.5 - j * 0.03, x, j)); }
      for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const wx = x0 + 10 + i * 23, wy = yb - h + 10 + j * 18; const lit = i === 2 && j === 0; win(B, wx, wy, 10, 12, lit, { sill: false }); if (lit) { for (let k = 0; k < 12; k++) B.set(wx + 1, wy + k, hex('#c86a5a')); B.set(wx + 2, wy + 3, hex('#c86a5a')); A.gl.push([wx + 5, wy + 6, 26, '#ffc070', 0.45, 1]); } }
      text(B, 'FOGW CK', x0 + w / 2 - textW('FOGW CK') / 2, yb - h - 26, hex('#8a6a3a'), 1); text(B, 'GR ND', x0 + w / 2 - textW('GR ND') / 2, yb - h - 19, hex('#8a6a3a'), 1);
      for (let x = x0 - 10; x < x0 + w + 10; x++) for (let y = yb; y < yb + 30; y++) { const s = B.d[((2 * yb - y) * B.w + x) * 4]; if (s != null && B.has(x, 2 * yb - y) && Math.sin(y * 1.7 + x * 0.1) > -0.3) { const i = ((2 * yb - y) * B.w + x) * 4; B.set(x, y, [B.d[i] * 0.6, B.d[i + 1] * 0.6, B.d[i + 2] * 0.75], 0.55); } }
      for (let x = 0; x < B.w; x++) for (let k = 0; k < 2; k++) B.set(x, yb + k, hex('#1a1424')); }); },
    glow: (t, A) => { for (let k = 0; k < 4; k++) dglow(113 + 23 * 2 - 15 + Math.sin(t * 2 + k) * 2, 140 + k * 6, 6, '#ffc070', 0.25 * flick(t, k), 1.2); },
    fog1: [[FOG1, 84, 6, 0.3]], fog2: [[FOG2, 104, -7, 0.45], [FOG1, 120, 9, 0.35]],
    fg: B => { for (let x = 0; x < B.w; x++) { const hh = 8 + N1(x * 0.2, 6) * 16; for (let j = 0; j < hh; j++) B.set(x + (j / hh) * Math.sin(x * 1.3) * 3, H - 1 - j, pick(P('#0a0c10 #10161a #182024 #222c2e'), 0.1 + j / hh * 0.5, x, j)); } } });
  // das Gästebuch blättert zurück
  const PG = P('#8a7a5a #b8a682 #d8c8a2 #e8dcb8 #f4ead0'), bookBg = (J, B) => fillJobs(J, B, (x, y) => { if (y < 26) return pick(P('#1a2a22 #24342a #2e3e30'), 0.4 + ((x + y) % 12 === 0 ? 0.3 : 0), x, y); return pick(P('#3a1214 #521e20 #622628 #6a2a2e'), 0.45 + (N1(x * 0.05, y * 0.05) - 0.5) * 0.3 - (y - 26) / 400, x, y); }, 0, H, 45);
  const pages = (B, lit, y0, y1) => { for (let y = y0 || 30; y < (y1 || 172); y++) for (let x = 28; x < 308; x++) { const mid = Math.abs(x - 168), curl = mid < 6 ? (6 - mid) * 0.06 : 0; B.set(x, y, pick(PG, 0.78 - curl - (N1(x * 0.06, y * 0.06) - 0.5) * 0.08 - (y > 168 ? 0.3 : 0) + (lit ? lit(x, y) : 0), x, y)); } if ((y1 || 172) < 172) return; for (let y = 30; y < 172; y++) { B.set(167, y, PG[1]); B.set(168, y, PG[0]); } for (let y = 52; y < 168; y += 14) { for (let x = 40; x < 160; x++) B.set(x, y, hex('#cfc09a')); for (let x = 176; x < 296; x++) B.set(x, y, hex('#cfc09a')); } };
  const s2 = closeup(J, A, 'blatt', { d: 2.4, paint: (J, B) => { bookBg(J, B); J.push(() => pages(B, null, 30, 100)); J.push(() => pages(B, null, 100, 172)); },
    anim: t => { for (let k = 0; k < 4; k++) { const u = cl((t - 0.2 - k * 0.42) / 0.5, 0, 1); if (u <= 0 || u >= 1) continue; const a = u * Math.PI, w = Math.cos(a) * 140; // Seite dreht sich um den Bund (168)
        const x0 = Math.min(168, 168 + w), x1 = Math.max(168, 168 + w), col = u < 0.5 ? '#f4ead0' : '#d8c8a2'; for (let x = Math.floor(x0); x < x1; x++) { const lift = Math.sin(a) * 10 * Math.abs((x - 168) / (w || 1)); dr(x, 30 - lift, 1, 142, col); if (x === Math.floor(x1) - 1 || x === Math.floor(x0)) dr(x, 30 - lift, 1, 142, '#b8a682'); } } },   // Seite als Spalten (schnell)
    light: t => { dglow(168, 10, 200, '#ffd090', 0.25, 1.5); } });
  // 1927: H. Ashby, Zimmer 13 – die Schrift erscheint
  const A1 = bigA(70, 84, 1.3), H1 = polyPts([[44, 84], [44, 122], [44, 104], [60, 104], [60, 84], [60, 122]], 80), R1 = scrib(104, 120, 60, 10, 27), N13 = polyPts([[200, 92], [204, 88], [204, 120], [212, 90], [226, 90], [218, 104], [228, 112], [216, 122]], 80);
  const s3 = closeup(J, A, 'eintrag1', { d: 2.6, paint: (J, B) => { bookBg(J, B); J.push(() => pages(B, () => -0.08, 30, 100)); J.push(() => { pages(B, () => -0.08, 100, 172); text(B, '1927', 44, 60, hex('#8a7a5a'), 2); }); },
    anim: t => { const c = '#3a2a4a'; drawTo(H1, ss(0.1, 0.5, t), c, 2); dr(66, 120, 2, 2, c, ss(0.5, 0.55, t)); drawA(A1, ss(0.55, 1.2, t), c, 2); drawTo(R1, ss(1.2, 1.7, t), c, 2); drawTo(N13, ss(1.8, 2.3, t), c, 2); }, light: t => { dglow(120, 80, 120, '#ffd090', 0.2, 1.5); } });
  // 1986: N. Ashby, Zimmer 12 – dasselbe A leuchtet in beiden Einträgen
  const A2 = bigA(214, 84, 1.3), N2 = polyPts([[184, 122], [184, 84], [202, 122], [202, 84]], 80), R2 = scrib(248, 120, 50, 10, 27);
  const s4 = closeup(J, A, 'eintrag2', { d: 2.8, e: 16, paint: (J, B) => { bookBg(J, B); J.push(() => pages(B, null, 30, 100)); J.push(() => { pages(B, null, 100, 172); text(B, '1927', 44, 60, hex('#8a7a5a'), 2); text(B, '1986', 184, 60, hex('#8a7a5a'), 2); }); },
    anim: t => { drawTo(H1, 1, '#3a2a4a', 2); dr(66, 120, 2, 2, '#3a2a4a'); drawA(A1, 1, '#3a2a4a', 2); drawTo(R1, 1, '#3a2a4a', 2); drawTo(N13, 1, '#3a2a4a', 2); const c = '#1e3a6e'; drawTo(N2, ss(0.1, 0.5, t), c, 2); dr(206, 120, 2, 2, c, ss(0.5, 0.55, t)); drawA(A2, ss(0.55, 1.2, t), c, 2); drawTo(R2, ss(1.2, 1.7, t), c, 2); },
    light: t => { const g = ss(1.6, 2.1, t) * (0.75 + 0.25 * Math.sin(t * 5)); dglow(88, 104, 34, '#ffd070', 0.45 * g, 1.2); dglow(232, 104, 34, '#ffd070', 0.45 * g, 1.2); dglow(168, 10, 200, '#ffd090', 0.22, 1.5); } });
  return { jobs: J, scenes: [s1, s2, s3, s4] }; });
// ======================================================================================================
// Abspieler
// ======================================================================================================
const BUILT = {}, QUEUE = [];
function prep(id) { if (BUILT[id] || !FILMS[id]) return BUILT[id] || null; const F = FILMS[id](); F.id = id;
  // Probelauf: jede Szene zu mehreren Zeiten einmal unsichtbar zeichnen (baut Leuchtpunkte und Zwischenleinwände vorab), dann Schlussbild
  F.scenes.forEach(sc => [0.05, 0.6, 1.2, 1.7, 2.3, sc.d - 0.05].forEach(t => F.jobs.push(() => { const k = X; if (!SCR) { [SCR] = mk(W * S, H * S); } X = SCR.getContext('2d'); try { sc.draw(t); } finally { X = k; } })));
  F.jobs.push(() => { if (window.SPURBILD) SPURBILD.get(SPURBILD.key ? SPURBILD.key(id) : id); if (!OFF) { [OFF, og] = mk(W * S, H * S); } });
  F.left = F.jobs.slice(); F.ready = false; BUILT[id] = F; return F; }
let SCR = null;
// Häppchen bauen, höchstens ms Millisekunden am Stück
function work(F, ms) { const t0 = performance.now(); while (F.left.length && performance.now() - t0 < ms) { const j = F.left.shift(), a = performance.now(); try { j(); } catch (e) { console.warn('spurfilm', e); } const d = performance.now() - a; if (d > STAT.job) { STAT.job = d; STAT.jobAt = (F.id || '') + '#' + (F.jobs.length - F.left.length - 1); } } if (!F.left.length) F.ready = true; return F.ready; }
let idleOn = false;
function idlePump() { idleOn = false; const F = QUEUE.find(f => !f.ready); if (!F) return; if (PLAY) { idleOn = true; setTimeout(idlePump, 200); return; } work(F, 6); idleOn = true; (window.requestIdleCallback ? requestIdleCallback(idlePump, { timeout: 400 }) : setTimeout(idlePump, 60)); }
function prewarm(id) { const F = prep(id); if (!F || F.ready) return; if (!QUEUE.includes(F)) QUEUE.push(F); if (!idleOn) { idleOn = true; setTimeout(idlePump, 50); } }
// Lupen auf der Karte beobachten (story-k2.js legt .k2-lupe mit b._sp an) → passende Filme vorab bauen
setInterval(() => { try { for (const b of document.querySelectorAll('.k2-lupe')) if (b._sp && b.style.display !== 'none') prewarm(b._sp.id); } catch (e) { /* egal */ } }, 2500);
let PLAY = null, CSS = 0; const STAT = { n: 0, sum: 0, max: 0, over: 0, job: 0 };   // Messung: Zeichenzeit je Bild, längstes Bau-Häppchen
const busy = () => { try { const sh = document.getElementById('sheet'); return !!(window.ui && ui.open) || !!(window.G && (G.ghost || G.tool)) || !!(window.STORY && STORY.showing) || !!(window.REGIE && REGIE.busy) || !!(sh && !sh.hidden) || !!document.getElementById('sfb-panel') || !!(window.LERN && LERN.current) || !!document.querySelector('.fd-card,#gb-card,.k-open'); } catch (e) { return true; } };
const TX = { skip: { de: 'Tippen: überspringen', en: 'Tap to skip' }, spur: { de: 'Spur gefunden', en: 'Clue found' } };
const tx = o => (o && (o[window.LANG] || o.de)) || '';
function css() { if (CSS) return; CSS = 1; const s = document.createElement('style');
  s.textContent = '#spf{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(6,4,10,0);transition:background .35s;touch-action:none;cursor:pointer}#spf.on{background:rgba(6,4,10,0)}'   // 28-FLACKERN: Spielwelt hinter dem Film nicht mehr abdunkeln
    + '#spf .spf-box{position:relative;width:min(94vw,calc((100vh - 70px)*1.7778),880px);aspect-ratio:16/9;border:4px solid var(--wood,#8a5228);border-radius:10px;box-shadow:0 0 0 3px var(--woodD,#5a3010),0 10px 0 2px rgba(20,8,2,.5);background:#000;overflow:hidden;opacity:0;transform:scale(.96);transition:opacity .35s,transform .35s}'
    + '#spf.on .spf-box{opacity:1;transform:none}#spf canvas{display:block;width:100%;height:100%;image-rendering:pixelated}'
    + '#spf .spf-cap{position:absolute;left:0;right:0;bottom:0;padding:6px 10px 8px;text-align:center;font-family:Px,monospace;color:#fff6dc;text-shadow:0 2px 0 #2a1406,0 0 6px #000;opacity:0;transition:opacity .4s;font-size:clamp(15px,3.6vmin,26px);line-height:1.1}'
    + '#spf .spf-cap small{display:block;font-size:.72em;color:#f0c870}#spf .spf-cap.on{opacity:1}'
    + '#spf .spf-skip{position:absolute;right:8px;top:6px;font-family:Px,monospace;font-size:12px;color:#fff6dc;opacity:.55;text-shadow:0 1px 0 #000}';
  document.head.appendChild(s); }
// Schlussbild: Spurbild 48×48 in Holzrahmen, wächst aus der Bildmitte
function card(t, key) { const sb = window.SPURBILD && SPURBILD.get(key); const a = ss(0, 0.35, t); if (a <= 0) return; X.fillStyle = 'rgba(8,5,12,' + (0.55 * a) + ')'; X.fillRect(0, 0, W * S, H * S);
  const pop = t < 0.35 ? 1 - Math.pow(1 - t / 0.35, 3) * 0.1 : 1, sz = 112 * S * pop, cx = W * S / 2, cy = (H / 2 - 17) * S, x0 = Math.round(cx - sz / 2), y0 = Math.round(cy - sz / 2), b = 4 * S;
  X.globalAlpha = a; X.fillStyle = 'rgba(20,8,2,.55)'; X.fillRect(x0 - b + 6, y0 - b + 8, sz + b * 2, sz + b * 2); X.fillStyle = '#4a2a12'; X.fillRect(x0 - b, y0 - b, sz + b * 2, sz + b * 2); X.fillStyle = '#8a5228'; X.fillRect(x0 - b + 2, y0 - b + 2, sz + b * 2 - 4, sz + b * 2 - 4);
  X.fillStyle = '#c99a5a'; X.fillRect(x0 - 2, y0 - 2, sz + 4, sz + 4); if (sb) { X.imageSmoothingEnabled = false; X.drawImage(sb, x0, y0, sz, sz); }
  for (const [x, y] of [[x0 - b + 3, y0 - b + 3], [x0 + sz + b - 7, y0 - b + 3], [x0 - b + 3, y0 + sz + b - 7], [x0 + sz + b - 7, y0 + sz + b - 7]]) { X.fillStyle = '#7a4a10'; X.fillRect(x, y, 4, 4); X.fillStyle = '#e8b860'; X.fillRect(x, y, 2, 2); }
  X.globalAlpha = 1; }
function black(a) { if (a <= 0) return; X.fillStyle = 'rgba(0,0,0,' + Math.min(1, a) + ')'; X.fillRect(0, 0, W * S, H * S); }
let OFF = null, og = null;
function drawFade(fn, a) { if (a >= 1) { fn(); return; } if (!OFF) { [OFF, og] = mk(W * S, H * S); } og.globalAlpha = 1; og.globalCompositeOperation = 'source-over'; og.fillStyle = '#000'; og.fillRect(0, 0, OFF.width, OFF.height); X = og; fn(); X = XM; X.globalAlpha = a; X.drawImage(OFF, 0, 0); X.globalAlpha = 1; }
const XF = 0.45, CARD = 2.6;   // Überblendung, Dauer Schlussbild
function timeline(F) { let t = 0; F.at = F.scenes.map((s, i) => { const a = t; t += s.d - (i < F.scenes.length - 1 ? XF : 0); return a; }); F.cardAt = t - 0.15; F.total = F.cardAt + CARD; }
// ein Bild des Films zur Zeit T (auch für Aufnahme/Prüfung)
function frame(F, T, key) { X = XM; X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.fillStyle = '#000'; X.fillRect(0, 0, W * S, H * S);
  F.scenes.forEach((s, i) => { const a = F.at[i], e = a + s.d; if (T < a || T >= e + (i === F.scenes.length - 1 ? 99 : 0)) return; const last = i === F.scenes.length - 1, lt = last ? T - a : Math.min(T - a, s.d); if (i === 0) s.draw(lt); else drawFade(() => s.draw(lt), ss(a, a + XF, T)); });
  /* 28-FLACKERN: kein Einblenden aus Schwarz – der Rahmen blendet selbst weich ein */ if (T >= F.cardAt) card(T - F.cardAt, key); }
function play(id, label, done) {
  const F = prep(id); if (!F || PLAY || busy()) return false;
  css(); const el = document.createElement('div'); el.id = 'spf'; el.innerHTML = '<div class="spf-box"><canvas width="' + W * S + '" height="' + H * S + '"></canvas><div class="spf-cap"></div><div class="spf-skip"></div></div>';
  document.body.appendChild(el); const cv = el.querySelector('canvas'); XM = cv.getContext('2d'); XM.imageSmoothingEnabled = false; X = XM; XM.fillStyle = '#000'; XM.fillRect(0, 0, cv.width, cv.height);
  el.querySelector('.spf-skip').textContent = tx(TX.skip); const cap = el.querySelector('.spf-cap'); cap.innerHTML = '<small>' + esc(tx(TX.spur)) + '</small>' + esc(String(label || '').replace(/^(Ort|Place):\s*/, ''));
  const key = window.SPURBILD && SPURBILD.key ? SPURBILD.key(id) : id; let t0 = 0, raf = 0, end = false; const wasD = window.G && G.dialogOpen; if (window.G) G.dialogOpen = true;
  PLAY = { id, el, get t() { return t0 ? (performance.now() - t0) / 1000 : 0; } };
  const snd = 'film_' + id; let sndOn = false;   // 28-TON2: eigener Film-Ton (audio/film_<id>.mp3) über den Szenen-Kanal, Musik duckt wie bei SND.scene
  const fin = () => { if (end) return; end = true; cancelAnimationFrame(raf); try { if (sndOn && window.SND && SND.amb.scene === snd) SND.sceneEnd(); } catch (e) { /* egal */ } /* 28-TON2 */ el.classList.remove('on'); setTimeout(() => el.remove(), 320); PLAY = null; if (window.G) G.dialogOpen = !!wasD; try { done && done(); } catch (e) { console.error(e); } };
  const stop = e => { e.stopPropagation(); e.preventDefault(); };
  el.addEventListener('pointerdown', e => { stop(e); fin(); }); el.addEventListener('click', stop); el.addEventListener('pointerup', stop);
  const tick = () => { if (end) return; if (!F.ready) { work(F, 8); raf = requestAnimationFrame(tick); return; } if (!F.at) timeline(F); if (!t0) { t0 = performance.now(); el.classList.add('on'); try { sndOn = !!(window.SND && SND.scene(snd, { max: F.total + 1 })); } catch (e) { /* egal */ } /* 28-TON2 */ } const T =   /* 28-FLACKERN: Rahmen erst zeigen, wenn der Film fertig gebaut ist (vorher stand kurz ein schwarzer Kasten da) */ (performance.now() - t0) / 1000;
    const f0 = performance.now(); try { frame(F, T, key); } catch (e) { console.warn('spurfilm', e); fin(); return; } const fd = performance.now() - f0; STAT.n++; STAT.sum += fd; if (fd > STAT.max) STAT.max = fd; if (fd > 50) STAT.over++; if (T >= F.cardAt + 0.3) cap.classList.add('on'); if (T >= F.total) { fin(); return; } raf = requestAnimationFrame(tick); };
  raf = requestAnimationFrame(tick); return true; }   // 28-FLACKERN: 'on' setzt tick()
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// Prüf-/Aufnahme-Zugang: Film fertig bauen und ein Einzelbild in eine eigene Leinwand zeichnen
function still(id, T, cv) { const F = prep(id); if (!F) return null; while (!F.ready) work(F, 1000); if (!F.at) timeline(F); const key = window.SPURBILD && SPURBILD.key ? SPURBILD.key(id) : id; const keep = XM; XM = cv.getContext('2d'); XM.imageSmoothingEnabled = false; frame(F, T, key); XM = keep; X = keep; return F.total; }
// ---------- Welt: Linden-Allee mit Laternen und einer Bank am alten Sternwarten-Weg (x 50, y 2–14) – was der Hang-Film zeigt, gibt es auch im Spiel ----------
// Feste Objekt-Nummern 33000 + i (gefällt/bebaut bleibt weg wie bei allen Bäumen). Läuft in SIM.genMap über GEBIET.gen (Haken // 27B-FILM in gebiet.js).
const ALLEE = [[49, 3, 'b'], [49, 5, 'b'], [49, 7, 'b'], [49, 9, 'b'], [49, 11, 'b'], [49, 13, 'b'], [51, 3, 'b'], [51, 5, 'b'], [51, 6, 'l'], [51, 7, 'bank'], [51, 9, 'b'], [51, 11, 'b'], [51, 12, 'l'], [51, 13, 'b']];
function welt(objs, startTer, cut) { const SIMr = window.SIM; if (!SIMr) return; const MW = SIMr.MW, MH = SIMr.MH, S0 = SIMr.S || {}; if (MW < 52 || MH < 15) return;
  const ts = S0.ter, tw = ts ? (ts.length === MW * MH ? MW : ts.length === 80 * 56 ? 80 : ts.length === 64 * 44 ? 64 : ts.length === 44 * 30 ? 44 : 0) : 0;
  const terAt = (x, y) => { if (tw && x < tw && y * tw + x < ts.length) return ts.charCodeAt(y * tw + x) - 48; return startTer(x, y) || 0; };
  const used = new Set(); for (const b of S0.b || []) { try { const d = SIMr.DB(b); if (!d) continue; for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) used.add((b.y + j) * 4096 + b.x + i); } catch (e) { /* egal */ } }
  const jz = (window.FLART && FLART.jz != null ? FLART.jz : 1) & 3;
  // 27B-FIX: kein Allee-Stück direkt neben einem Gebäude (verdeckt sonst Fassade/Eingang) und ein ruhiger Wiesenstreifen ohne wilde Bäume/Felsen daneben
  const nearB = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (used.has((y + dy) * 4096 + x + dx)) return true; return false; };
  for (let q = objs.length - 1; q >= 0; q--) { const o = objs[q]; if (o.x >= 47 && o.x <= 53 && o.y >= 1 && o.y <= 15 && o.n >= 5000 && o.n < 33000 && !o.bs) objs.splice(q, 1); }
  ALLEE.forEach(([x, y, k], i) => { const n = 33000 + i; if ((cut && cut[n]) || used.has(y * 4096 + x) || nearB(x, y) || terAt(x, y)) return;   // 27B-FIX: nearB
    for (let q = objs.length - 1; q >= 0; q--) if (objs[q].x === x && objs[q].y === y) objs.splice(q, 1);   // Zufallsbaum auf dem Allee-Feld weicht
    objs.push(k === 'b' ? { kind: 'fl_baum', x, y, v: (i % 3 === 2 ? 2 : 0) | (jz << 4), block: true, n } : k === 'l' ? { kind: 'fl_laterne', x, y, v: 0, block: true, n } : { kind: 'fl_bank', x, y, v: 0, block: true, n }); }); }
window.SPURFILM = { stat: STAT, welt, ALLEE, has: id => !!FILMS[id], ids: () => Object.keys(FILMS), play, prewarm, still, get playing() { return PLAY ? PLAY.id : null; }, _built: BUILT, W, H, S };
})();
