// Fogwick – Menü: gemeinsame Helfer + Bühne (Canvas, niedrige Innen-Auflösung)
(function () {
'use strict';
const MH = window.MH = window.MH || {};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + (s || 0) * 1013904223) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, s, px) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const w = px ? (n => ((n % px) + px) % px) : (n => n);
  const a = hash(w(xi), yi, s), b = hash(w(xi + 1), yi, s), c = hash(w(xi), yi + 1, s), d = hash(w(xi + 1), yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// fbm; px = Periode der ersten Oktave in Gitterzellen (für nahtloses Kacheln in x)
function fbm(x, y, s, o, px) { let t = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < (o || 4); i++) { t += a * vnoise(x * f, y * f, (s || 0) + i * 17, px ? px * f : 0); n += a; a *= 0.5; f *= 2; } return t / n; }
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
const hex = s => { if (Array.isArray(s)) return s; const n = parseInt(s.slice(1), 16); return s.length > 7 ? [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255] : [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255]; };
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bay = (x, y) => (BAY[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
// Index-Bild: Uint8-Feld, wird je Tageszeit mit einer Palette eingefärbt
function IndexMap(w, h) { this.w = w | 0; this.h = h | 0; this.d = new Uint8Array(this.w * this.h); }
IndexMap.prototype.set = function (x, y, i) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = i; };
IndexMap.prototype.get = function (x, y) { x |= 0; y |= 0; return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; };
IndexMap.prototype.rect = function (x, y, w, h, i) { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) this.set(x + a, y + b, i); };
IndexMap.prototype.colorize = function (pal) {
  const c = cv(this.w, this.h), g = c.getContext('2d'), im = g.createImageData(this.w, this.h), D = im.data, P = pal.map(p => p ? hex(p) : [0, 0, 0, 0]);
  for (let i = 0, n = this.d.length; i < n; i++) { const p = P[this.d[i]]; if (!p || !p[3]) continue; const j = i * 4; D[j] = p[0]; D[j + 1] = p[1]; D[j + 2] = p[2]; D[j + 3] = p[3]; }
  g.putImageData(im, 0, 0); return c;
};
// Bild aus Textzeilen + Palette (kleine handgesetzte Pixelbilder)
function bitmap(rows, pal, scale) {
  const s = scale || 1, w = Math.max(...rows.map(r => r.length)), c = cv(w * s, rows.length * s), g = c.getContext('2d');
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const col = pal[r[x]]; if (col) { g.fillStyle = col; g.fillRect(x * s, y * s, s, s); } } });
  return c;
}
// weicher, gerasterter Lichtfleck (für additive Lichter)
function glow(r, col, power) {
  const c = cv(r * 2 + 1, r * 2 + 1), g = c.getContext('2d'), im = g.createImageData(c.width, c.height), D = im.data, C = hex(col);
  for (let y = 0; y <= 2 * r; y++) for (let x = 0; x <= 2 * r; x++) { const d = Math.hypot(x - r, y - r) / r; if (d >= 1) continue; let a = Math.pow(1 - d, power || 1.6); a = Math.floor(a * 6 + bay(x, y)) / 6; const j = (y * c.width + x) * 4; D[j] = C[0]; D[j + 1] = C[1]; D[j + 2] = C[2]; D[j + 3] = a * 255; }
  g.putImageData(im, 0, 0); return c;
}
function tint(src, col) { const c = cv(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; }
const rgb = a => 'rgb(' + (a[0] | 0) + ',' + (a[1] | 0) + ',' + (a[2] | 0) + ')';
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const tick = () => new Promise(r => setTimeout(r, 0));
MH.u = { clamp, lerp, smooth, hash, vnoise, fbm, cv, hex, bay, IndexMap, bitmap, glow, tint, rgb, mix, tick };

// ---------- Bühne ----------
const Stage = MH.stage = { canvas: null, g: null, W: 0, H: 0, scale: 1, scene: null, t: 0, frames: 0, ft: [], paused: false, onResize: null, hd: null };
try { Stage.hdBias = Date.now() - (+localStorage.getItem('fogwick_titel_grob') || 0) < 7 * 864e5 ? 1 : 0; /* nach einer Woche neu messen */; } catch (e) { Stage.hdBias = 0; }
// 37-TITEL: feine Bühne fürs Titelbild. n Gerätepunkte je Szenen-Punkt (PC 1080p: 2, Handy: 2), kurze Seite der Szene 320–640 Punkte.
Stage.measureHD = function () {
  const vw = Math.max(200, window.innerWidth), vh = Math.max(200, window.innerHeight), dpr = Math.max(1, window.devicePixelRatio || 1);
  let n = Math.max(1, Math.ceil(Math.min(vw, vh) * dpr / 640)) + (Stage.hdBias | 0); while (Math.max(vw, vh) * dpr / n > 1500) n++;   /* hdBias 1 = eine Stufe gröber (langsames Gerät, siehe title-hd.js) */
  const s = n / dpr; return { W: Math.ceil(vw / s), H: Math.ceil(vh / s), scale: s, n };
};
Stage.measure = function () {
  const vw = Math.max(200, window.innerWidth), vh = Math.max(200, window.innerHeight);
  const s = Math.max(1, Math.floor(Math.min(vw / 190, vh / 190)));
  return { W: Math.ceil(vw / s), H: Math.ceil(vh / s), scale: s, vw, vh };
};
Stage.init = function (canvas) {
  Stage.canvas = canvas; Stage.g = canvas.getContext('2d', { alpha: false });
  { const h = document.createElement('canvas'); h.id = 'stageHD'; h.setAttribute('aria-hidden', 'true'); h.style.cssText = 'position:fixed;left:0;top:0;image-rendering:pixelated;display:none'; canvas.parentNode.insertBefore(h, canvas.nextSibling); Stage.hd = { canvas: h, g: h.getContext('2d', { alpha: false }), W: 0, H: 0, scale: 1, on: false }; }   /* 37-TITEL */
  Stage.apply();
  let last = performance.now();
  const loop = now => {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (Stage.paused || !Stage.scene || !Stage.scene.ready) return;
    Stage.t += dt; Stage.frames++; Stage.ft.push(now); if (Stage.ft.length > 240) Stage.ft.shift();
    const hd = Stage.scene.hd ? Stage.hd : null; if (!!hd !== Stage.hd.on) { Stage.hd.on = !!hd; Stage.hd.canvas.style.display = hd ? 'block' : 'none'; Stage.canvas.style.visibility = hd ? 'hidden' : ''; }   /* 37-TITEL */
    if (hd) { hd.g.imageSmoothingEnabled = false; Stage.scene.draw(hd.g, Stage.t, dt, hd.W, hd.H); return; }
    Stage.g.imageSmoothingEnabled = false;
    Stage.scene.draw(Stage.g, Stage.t, dt, Stage.W, Stage.H);
  };
  requestAnimationFrame(loop);
  let rt = 0; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { const m = Stage.measure(); const m2 = Stage.measureHD(); if (m.W === Stage.W && m.H === Stage.H && m.scale === Stage.scale && m2.W === Stage.hd.W && m2.H === Stage.hd.H) return; if (Stage.onResize) Stage.onResize(); }, 180); });
  document.addEventListener('visibilitychange', () => { last = performance.now(); });
};
Stage.apply = function () {
  const m = Stage.measure(); Stage.W = m.W; Stage.H = m.H; Stage.scale = m.scale;
  const c = Stage.canvas; c.width = m.W; c.height = m.H; c.style.width = m.W * m.scale + 'px'; c.style.height = m.H * m.scale + 'px';
  document.documentElement.style.setProperty('--px', m.scale + 'px');
  if (Stage.hd) { const q = Stage.measureHD(), h = Stage.hd, hc = h.canvas; h.W = q.W; h.H = q.H; h.scale = q.scale; hc.width = q.W; hc.height = q.H; hc.style.width = q.W * q.scale + 'px'; hc.style.height = q.H * q.scale + 'px'; }   /* 37-TITEL */
  return m;
};
Stage.fps = function () { const a = Stage.ft; if (a.length < 2) return 0; return (a.length - 1) * 1000 / (a[a.length - 1] - a[0]); };
})();
