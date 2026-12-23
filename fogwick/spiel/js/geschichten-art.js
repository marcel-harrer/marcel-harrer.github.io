// Fogwick – Versteckte Geschichten: Bildchen (Pixel-Art, einmal gezeichnet, zwischengespeichert). // GESCH
// Denkblasen (kleiner als die Wunsch-Blasen, Wolkenform, ohne farbigen Rahmen) · Andenken am Ort · kleine Requisiten (Baumstumpf, Notizbuch, Angel)
// · Rindenschiffchen · Stiefel/Fisch · leeres Polaroid mit „?“ fürs Album. Keine System-Emojis, keine Platzhalter.
// Welt-Teile werden im Iso-Raster gebaut (Welt-Punkte → Bildpunkte wie render.js: sx = x − y, sy = (x + y) / 2) und je Helligkeit getönt.
(function (root) {
'use strict';
const C = {}, cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function raster(rows, pal) { const h = rows.length, w = Math.max(...rows.map(r => r.length)), c = cv(w, h), g = c.getContext('2d');
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const col = pal[r[x]]; if (!col) continue; g.fillStyle = col; g.fillRect(x, y, 1, 1); } }); return c; }

// ---------- Denkblase (14 × 12): Wolke aus drei Bögen + zwei kleine Kreise, cremefarben, sanfter Rand (kleiner als die Wunsch-Blase 13 × 16) ----------
const WOLKE = [
  '...oooo.ooo...',
  '..owwwwowwwo..',
  '.owwwwwwwwwwo.',
  'owwwwwwwwwwwwo',
  'owwwwwwwwwwwwo',
  'owwwwwwwwwwwwo',
  '.owwwwwwwwwwo.',
  '..oeeeeeeeeo..',
  '...oooooooo...',
  '.o............',
  'owo...........',
  '.o............'];
const wolke = () => WOLKE;
const BPAL = { o: '#a8977e', w: '#fffaf0', e: '#efe5cf' };
// Bildchen 10 × 5 (Platz in der Blase: x 2–11, y 2–6)
const ICO = {
  punkte: { rows: ['..........', '..........', 'kk..kk..kk', 'kk..kk..kk', '..........'], pal: { k: '#7a6a58' } },
  boot: { rows: ['....gG....', '....ggG...', '...Nn.....', 'NnnnnnnnN.', '.cNNNNNc..'], pal: { g: '#7cbc4c', G: '#3f7a2c', n: '#a8743e', N: '#6e4a2a', c: '#7ab8d8' } },
  laterne: { rows: ['l..kkk..l.', '..kyyyk...', 'l.kywyk.l.', '..kyyyk...', '...kkk....'], pal: { k: '#3a3028', y: '#f6c843', w: '#fff7c8', l: '#f0d070' } },
  fisch: { rows: ['..bbbb..b.', '.bBBBbbbb.', 'bkbbbbbb..', '.bwwwbbbb.', '..bbbb..b.'], pal: { b: '#5a86a8', B: '#86b0cc', w: '#d8e8f0', k: '#1d2430' } },
  herz: { rows: ['..rr.rr...', '.rRrrrrr..', '.rrrrrrr..', '..rrrrr...', '....r.....'].map(r => ' ' + r.slice(0, 9)), pal: { r: '#d0304a', R: '#ff8aa0' } },
};
function blase(id) { const k = 'b:' + id; if (C[k]) return C[k]; const c = raster(wolke(), BPAL), g = c.getContext('2d'), I = ICO[id] || ICO.punkte, im = raster(I.rows, I.pal); g.drawImage(im, 2, 2); return (C[k] = c); }

// ---------- kleine Bildschirm-Bildchen (Requisiten) ----------
const SPR = {   // Maßstab: Figuren sind ~10 Weltpunkte hoch (PEOPLEART.headZ)
  stumpf: { rows: ['..yyy..', '.yrRry.', 'nyyyyyn', 'nNnnnNn', 'NnnNnnN'], pal: { y: '#d8b07a', r: '#b88a52', R: '#8a6038', n: '#8a5a30', N: '#5a3a1c' } },
  heft: { rows: ['wk', 'Kk'], pal: { w: '#f4ecd8', k: '#3a2a20', K: '#7a2a24' } },
  schiff: { rows: ['.G..', '.gG.', 'NnnN', '.NN.'], pal: { g: '#8acb5a', G: '#3f7a2c', n: '#a8743e', N: '#5e3e22' } },
  stiefel: { rows: ['kk.', 'bb.', 'bbb', 'kkk'], pal: { k: '#2a2018', b: '#5a4030' } },
  fisch: { rows: ['ss..s', 'kssss', '.ww.s'], pal: { s: '#9ab8cc', w: '#e8f2f6', k: '#1d2430' } },
  heftAuf: { rows: ['wwkww', 'sKKKs'], pal: { w: '#f6eedb', s: '#c8b89a', k: '#6a5a48', K: '#7a2a24' } },
};
const spr = id => C['s:' + id] || (C['s:' + id] = raster(SPR[id].rows, SPR[id].pal));

// ---------- Iso-Raster: lokale Welt-Fläche (u × v Welt-Punkte, Höhe z) → Bild; fn(u, v) liefert Farbe oder null ----------
function iso(W, H, Z, fn, posts) {
  const pad = 2, ox = H + pad, oy = Z + pad + 6, c = cv(W + H + pad * 2 + 1, Math.ceil((W + H) / 2) + Z + pad * 2 + 8), g = c.getContext('2d');
  const put = (x, y, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
  for (const p of posts || []) { const sx = ox + p.u - p.v, sy = oy + (p.u + p.v) / 2; for (let k = p.z0; k <= p.z1; k++) { put(sx, sy - k, p.c); if (p.w) put(sx + 1, sy - k, p.c2 || p.c); } }
  for (let v = 0; v <= H; v += 0.5) for (let u = 0; u <= W; u += 0.5) { const col = fn(u, v); if (col) put(ox + u - v, oy + (u + v) / 2 - Z, col); }
  return { c, ax: ox, ay: oy };   // ax, ay = Bildpunkt der Welt-Ecke (u 0, v 0, Höhe 0)
}
// Bark Boat Landing: kleiner Anleger (6 × 8 Welt-Punkte), Bretter quer, Uferkante bei v 3 · lange Seite zeigt ins Wasser (+v)
function anleger() { if (C.anl) return C.anl; const P = ['#a8784a', '#946638', '#b88a56'], S = '#5e3e22';
  C.anl = iso(6, 8, 1.5, (u, v) => { if (u > 6 || v > 8) return null; if (u === 0 || u === 6) return S; if (v % 2 === 0 && v > 0 && v < 8) return S; return P[Math.floor(v / 2) % 3]; },
    [{ u: 0, v: 8, z0: -2, z1: 1, c: '#4a3018' }, { u: 6, v: 8, z0: -2, z1: 1, c: '#4a3018' }, { u: 6, v: 8, z0: 2, z1: 3, c: '#6a4626' }]);
  return C.anl; }
// Steg-Pfosten mit Stiefel (The Boot): Pfosten 2 Punkte breit, Stiefel am Nagel
function pfosten() { if (C.pf) return C.pf; const c = cv(5, 9), g = c.getContext('2d'), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  R(3, 0, 2, 9, '#4a3018'); R(3, 0, 1, 9, '#6a4626'); R(3, 0, 2, 1, '#8a6038'); R(2, 1, 1, 1, '#9aa0a8'); R(1, 1, 1, 1, '#2a2018');   // Pfosten, Nagel, Schlaufe
  g.drawImage(spr('stiefel'), 0, 2); return (C.pf = c); }

// ---------- Helligkeit: Bild je Dunkel-Stufe abdunkeln (Nacht leicht bläulich), 7 Stufen ----------
function tint(img, dark) { const q = Math.max(0, Math.min(6, Math.round(dark * 6))); if (!q) return img; const key = '_t' + q; if (img[key]) return img[key];
  const c = cv(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), a = d.data, L = 1 - q / 6 * 0.62, B = q / 6 * 0.1;
  for (let i = 0; i < a.length; i += 4) { a[i] = a[i] * L; a[i + 1] = a[i + 1] * (L + B * 0.3); a[i + 2] = Math.min(255, a[i + 2] * (L + B)); } g.putImageData(d, 0, 0); return (img[key] = c); }

// ---------- leeres Polaroid mit „?“ (Album) ----------
const FRAGE = ['.xxxx.', 'xx..xx', '....xx', '...xx.', '..xx..', '..xx..', '......', '..xx..'];
function polaroidFrage(w, h) { const c = cv(w, h), g = c.getContext('2d'), grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#e9e3d2'); grd.addColorStop(1, '#d9d0ba'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
  const s = Math.max(2, Math.floor(Math.min(w / 6, h / 8) * 0.55)), x0 = Math.round(w / 2 - 3 * s), y0 = Math.round(h / 2 - 4 * s);
  FRAGE.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === 'x') { g.fillStyle = '#b8ac90'; g.fillRect(x0 + x * s + Math.max(1, s / 4), y0 + y * s + Math.max(1, s / 4), s, s); g.fillStyle = '#8a7c62'; g.fillRect(x0 + x * s, y0 + y * s, s, s); } });
  return c; }

function pixel(img) { if (img._px) return img._px; const g = img.getContext('2d'), d = g.getImageData(0, 0, img.width, img.height).data, out = []; for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) { const i = (y * img.width + x) * 4; if (d[i + 3] > 40) out.push(x, y, d[i], d[i + 1], d[i + 2]); } return (img._px = out); }   // [x, y, r, g, b, …]
root.GESCHART = { blase, spr, anleger, pfosten, tint, polaroidFrage, pixel, ICO: Object.keys(ICO) };
})(window);
