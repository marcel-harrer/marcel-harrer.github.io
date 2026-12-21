// Fogwick – Titelbild: Tal in Parallax-Ebenen, Tageszeiten, Nebel, Bus, Glühwürmchen, Geist
(function () {
'use strict';
const MH = window.MH, U = MH.u, { clamp, lerp, smooth, hash, fbm, cv, hex, bay, IndexMap, bitmap, glow, tint, mix, tick } = U;

// ---------- Tageszeiten ----------
const SEQ = ['dusk', 'night', 'dawn', 'day'], HOLD = { dusk: 24, night: 24, dawn: 18, day: 20 }, TRANS = 10;
const PH = {
  dusk: {
    night: 0.5, sky: ['#241d4a', '#4a2f6b', '#8c3f72', '#d45d66', '#f5975a', '#ffd28a'],
    orb: { kind: 'sun', x: 0.27, dy: -7, r: 13, c: '#fff2b8', g1: '#ffd890', g2: '#f8a868' },
    far: [null, '#6b4a7e', '#b0687c', '#f6c0a8', '#b8708a'], mid: [null, '#4d3868', '#7c4a70', '#8a5078'], ridge: [null, '#2e2a4e', '#4c3558', '#211d3c', '#d8b0a8', '#8a6a80', '#7a8aa0', '#e0d0c8', '#2a2440', '#ffd870', '#3a3048'],
    fg: [null, '#161b2c', '#1d2536', '#d8845a', '#2c3a44', '#120f1c', '#5a3a3a', '#121a28', '#1a2634', '#2c3a40', '#c87a52', '#2a2030', '#8a5a48', '#b86a80', '#d8a860', '#fff0a8', '#0e1220'],
    cloud: [null, '#e8829a', '#a8507e', '#ffd0a0'], fog: '#ffc8ae', fogK: 0.78, star: 0.3, mul: [1.1, 0.94, 0.9], add: [14, 2, 10], haze: [236, 150, 138], fly: 0.85, lampK: 0.75, pnight: 0.55,
  },
  night: {
    night: 1, sky: ['#070a22', '#0c1236', '#14204e', '#1f3066', '#30467e', '#4a6292'],
    orb: { kind: 'moon', x: 0.86, dy: 0, r: 8, c: '#f6f2dc', g1: '#8aa0d8', g2: '#4a62a0' },
    far: [null, '#1c2a58', '#2f4476', '#9ab0e0', '#3a5088'], mid: [null, '#14204a', '#22346a', '#2c4078'], ridge: [null, '#0c1630', '#162446', '#080f24', '#5a6a98', '#3a4670', '#48587e', '#a8b8d8', '#060a18', '#ffd870', '#101a34'],
    fg: [null, '#060c18', '#0a1422', '#3a5a8a', '#12203a', '#04070f', '#1c2a48', '#050a14', '#0a1220', '#12203a', '#3a5a8a', '#0a0e1c', '#28385a', '#3a4a7a', '#4a5a80', '#fff0a8', '#03060c'],
    cloud: [null, '#24346a', '#1a2654', '#3a4e8a'], fog: '#9ab4e6', fogK: 0.85, star: 1, mul: [0.92, 0.96, 1.12], add: [0, 2, 10], haze: [70, 96, 150], fly: 1, lampK: 1, pnight: 1,
  },
  dawn: {
    night: 0.5, sky: ['#3b3a72', '#6e5a94', '#b47aa4', '#ee9aa0', '#ffc6a0', '#fff0c8'],
    orb: { kind: 'sun', x: 0.7, dy: -3, r: 11, c: '#fffbe0', g1: '#ffe6b0', g2: '#ffc6a0' },
    far: [null, '#8a7aa8', '#e0a0a8', '#fff0e0', '#eab0b0'], mid: [null, '#6a5a90', '#a87a9a', '#c090a8'], ridge: [null, '#3e4468', '#5a5a80', '#2e3454', '#f0d8d0', '#a890a8', '#8a9ab0', '#f6ece4', '#2a2c48', '#ffe08a', '#4a4a6a'],
    fg: [null, '#1e2a38', '#263444', '#f0a890', '#3e5450', '#181a26', '#6a4a4a', '#1a2634', '#22323e', '#36504a', '#e8a088', '#30283a', '#9a6a5a', '#d88aa0', '#e8c070', '#fff4c0', '#141a26'],
    cloud: [null, '#ffd4c0', '#d898a8', '#fff0d8'], fog: '#ffe4d8', fogK: 1, star: 0.12, mul: [1.04, 0.97, 1.03], add: [16, 8, 18], haze: [250, 196, 190], fly: 0.25, lampK: 0.5, pnight: 0.4,
  },
  day: {
    night: 0, sky: ['#3f86c8', '#62a4dc', '#8cc2ec', '#b4daf4', '#d8ecf4', '#f4f2dc'],
    orb: null,
    far: [null, '#7fa4c8', '#a8c6dc', '#ffffff', '#b8d4e4'], mid: [null, '#5f8cae', '#86b0c4', '#9cc0d0'], ridge: [null, '#3a6a5e', '#5a8a62', '#2c5650', '#f4ead0', '#c0b090', '#8aa0a8', '#f8f8f0', '#2a3a40', '#5a7a90', '#4a6a5a'],
    fg: [null, '#1e4a2c', '#286030', '#a8d870', '#3c8038', '#3a2618', '#7a5230', '#1c4a2a', '#2c6a32', '#4c9040', '#b0e078', '#5a3a22', '#b08050', '#ff8ab0', '#ffe070', '#e8e4d0', '#163a22'],
    cloud: [null, '#ffffff', '#c4d8ec', '#ffffff'], fog: '#ffffff', fogK: 0.5, star: 0, mul: [1.03, 1.02, 0.97], add: [4, 4, 0], haze: [206, 226, 236], fly: 0, lampK: 0, pnight: 0,
  },
};
const NUM = ['fogK', 'star', 'fly', 'lampK', 'pnight'];

// ---------- Aufteilung ----------
function layout(W, H) {
  const portrait = H > W * 1.1, L = { W, H, portrait };
  L.hy = Math.round(H * (portrait ? 0.345 : 0.45));
  L.crest = portrait ? H - Math.round(H * 0.31) : H - 35;
  L.vy = L.hy + 10; L.tcy = L.vy + (portrait ? 54 : 28); L.P = portrait ? 30 : 44;
  L.obsX = portrait ? 0.74 : 0.8;
  return L;
}

// ---------- Himmel ----------
function buildSky(L, p) {
  const w = L.W, h = L.hy + 14, c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), D = im.data, S = p.sky.map(hex), n = S.length - 1;
  const o = p.orb, ox = o ? Math.round(w * o.x) : 0, oy = o ? (o.kind === 'moon' ? (L.portrait ? L.hy - 47 : Math.round(L.hy * 0.3)) : L.hy + o.dy) : 0;
  const C = o && hex(o.c), G1 = o && hex(o.g1), G2 = o && hex(o.g2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = Math.pow(y / (h - 1), 0.85) * n, i = Math.min(n - 1, Math.floor(t)), f = t - i, b = bay(x, y);
    let col = f > b * 0.9 + 0.05 ? S[i + 1] : S[i];
    if (o) {
      const d = Math.hypot(x - ox, (y - oy));
      if (o.kind === 'sun') {
        if (d < o.r) col = C; else if (d < o.r + 5 + 2 * Math.sin(Math.atan2(y - oy, x - ox) * 8)) { if (b < 0.7) col = G1; } else if (d < o.r + 15) { if (b < 0.5 - (d - o.r - 5) * 0.04) col = G1; else if (b < 0.75) col = mix(col, G2, 0.6); } else if (d < o.r + 34) { if (b < 0.42 - (d - o.r - 15) * 0.02) col = mix(col, G2, 0.7); }
      } else {
        if (d < o.r) { const cr = Math.hypot(x - ox - 3, y - oy + 2) < 2.2 || Math.hypot(x - ox + 3, y - oy - 3) < 1.6 || Math.hypot(x - ox + 1, y - oy + 4) < 1.2; col = cr ? [206, 204, 196] : (Math.hypot(x - ox + 2.5, y - oy + 2.5) < o.r * 0.62 ? [255, 253, 240] : C); }
        else if (d < o.r + 4) { if (b < 0.55) col = G1; } else if (d < o.r + 13) { if (b < 0.4 - (d - o.r - 4) * 0.035) col = G1; else if (b < 0.6) col = mix(col, G2, 0.5); } else if (d < o.r + 24) { if (b < 0.3 - (d - o.r - 13) * 0.025) col = mix(col, G2, 0.6); }
      }
    }
    const j = (y * w + x) * 4; D[j] = col[0]; D[j + 1] = col[1]; D[j + 2] = col[2]; D[j + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}
function buildClouds(L) { // Index-Bild, in x gekachelt
  const w = L.W + 90, h = Math.max(40, L.hy - 14), m = new IndexMap(w, h), n = L.portrait ? 4 : 6;
  for (let k = 0; k < n; k++) {
    const cx = Math.round((k + 0.5) * w / n + (hash(k * 7 + 3, 31, 1) - 0.5) * 30), cy = Math.round(h * [0.5, 0.86, 0.3, 0.7, 0.42, 0.94][k % 6]), len = 12 + Math.round(hash(k * 5 + 1, 17, 3) * 22), th = 4 + Math.round(hash(k * 3 + 2, 9, 4) * 4);
    const bl = []; for (let i = 0; i < 6; i++) bl.push([(hash(k * 11 + i * 3, i * 7 + 1, 11) - 0.5) * len * 1.7, -hash(k * 5 + i, i * 13 + 2, 12) * th * 0.9, th * (0.55 + 0.6 * hash(k * 3 + i * 5, i + 4, 13))]);
    for (let y = -th * 2; y <= 2; y++) for (let x = -len - th; x <= len + th; x++) {
      let ins = y <= 0 && y > -2 && Math.abs(x) < len, top = false;
      for (const b of bl) { const d = Math.hypot(x - b[0], (y - b[1]) * 1.25); if (d < b[2] && y <= 0) { ins = true; if (d > b[2] - 1.6 && y < b[1]) top = true; } }
      if (!ins) continue; const X = ((cx + x) % w + w) % w, Y = cy + y;
      m.set(X, Y, y >= -1 ? 2 : top ? 3 : 1);
    }
  }
  return m;
}

// ---------- Berge ----------
function ridgeProfile(w, seed, lo, hi, sharp, scale) {
  const a = new Float32Array(w);
  for (let x = 0; x < w; x++) { let n = fbm(x / scale, 3.3, seed, 4); n = 1 - Math.abs(2 * n - 1); n = Math.pow(n, sharp); a[x] = lo + (hi - lo) * n; }
  return a;
}
function litFace(prof, w, x, d, dir, reach) { const xs = clamp(Math.round(x + dir * d * 1.5), 0, w - 1); return d < reach && prof[xs] <= prof[x] - d * 0.9; }
function buildFar(L, dir) {
  const w = L.W + Math.ceil(L.P * 0.12) + 2, h = 70, m = new IndexMap(w, h), prof = ridgeProfile(w, 21, 22, L.portrait ? 52 : 60, 1.5, 54);
  for (let x = 0; x < w; x++) {
    const top = h - prof[x];
    for (let y = Math.floor(top); y < h; y++) {
      const d = y - top; let i = 1;
      if (litFace(prof, w, x, d, dir, 30) && (d < 22 || bay(x, y) < (30 - d) / 8)) i = 2;
      if (prof[x] > 42 && d < (prof[x] - 42) * 0.5 + 1.2 * Math.sin(x * 1.3)) i = i === 2 ? 3 : (bay(x, y) < 0.5 ? 3 : 2);
      if (h - y < 16 && bay(x, y) < (16 - (h - y)) / 15) i = 4;
      m.set(x, y, i);
    }
  }
  return m;
}
function buildMid(L, dir) {
  const w = L.W + Math.ceil(L.P * 0.22) + 2, h = 46, m = new IndexMap(w, h), prof = ridgeProfile(w, 77, 14, 38, 1.2, 38);
  for (let x = 0; x < w; x++) {
    const top = h - prof[x];
    for (let y = Math.floor(top); y < h; y++) {
      const d = y - top; let i = 1;
      if (litFace(prof, w, x, d, dir, 18) && (d < 12 || bay(x, y) < (18 - d) / 6)) i = 2;
      if (h - y < 12 && bay(x, y) < (12 - (h - y)) / 12) i = 3;
      m.set(x, y, i);
    }
  }
  return m;
}
// Waldrücken mit Sternwarte: 1 Wald, 2 Licht, 3 dunkel, 4 Wand, 5 Wand dunkel, 6 Kuppel, 7 Kuppel hell, 8 Spalt, 9 Fenster, 10 Mast
function buildRidge(L) {
  const w = L.W + Math.ceil(L.P * 0.38) + 2, h = 84, m = new IndexMap(w, h), xo = Math.round(w * L.obsX), top = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    let p = 14 + 14 * fbm(x / 46, 1.7, 41, 3) + 22 * Math.exp(-Math.pow((x - xo) / 34, 2));
    const flat = Math.abs(x - xo) < 11; if (flat) p = Math.max(p, 14 + 14 * fbm(xo / 46, 1.7, 41, 3) + 21.5);
    const per = 4 + Math.floor(hash(Math.floor(x / 5), 1, 9) * 2), ph = x % per, tooth = flat ? 0 : (1 - Math.abs(ph - per / 2) / (per / 2)) * (2 + 3 * hash(Math.floor(x / per), 2, 9));
    top[x] = h - 20 - p - tooth;
    for (let y = Math.floor(top[x]); y < h; y++) {
      const d = y - top[x]; let i = 1;
      if (!flat && ph < per / 2 && d < 5 && bay(x, y) < 0.55) i = 2;
      else if (hash(x >> 1, y >> 1, 13) < 0.16 && d > 3) i = 3;
      else if (d > 4 && d < 26 && fbm(x / 6, y / 4, 15, 2) > 0.62 && bay(x, y) < 0.5) i = 2;
      m.set(x, y, i);
    }
  }
  // Sternwarte
  const by = Math.floor(top[xo]) + 1, bx = xo - 7;
  m.rect(bx, by - 8, 14, 8, 4); m.rect(bx + 9, by - 8, 5, 8, 5); m.rect(bx - 1, by - 1, 16, 1, 5);
  for (let y = -7; y <= 0; y++) for (let x = -7; x <= 7; x++) { const d = Math.hypot(x + 0.0, y * 1.05); if (d <= 7.2) m.set(xo + x, by - 9 + y, x < -1 && y < -2 && d < 6.2 ? 7 : 6); }
  m.rect(xo + 1, by - 16, 2, 6, 8); m.rect(bx - 1, by - 9, 16, 1, 5);
  m.rect(bx + 2, by - 6, 2, 3, 9); m.rect(bx + 6, by - 6, 2, 3, 9); m.rect(bx + 11, by - 5, 2, 5, 8);
  m.rect(bx + 16, by - 17, 1, 17, 10); m.rect(bx + 15, by - 12, 3, 1, 10); m.rect(bx + 15, by - 8, 3, 1, 10);
  return { m, beacon: { x: bx + 16, y: by - 19 }, w, h };
}

// ---------- Nebel (Maske, in x kachelbar) ----------
function buildFog(seed, h, thr, gain, profile, sy) {
  const TW = 256, c = cv(TW, h), g = c.getContext('2d'), im = g.createImageData(TW, h), D = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < TW; x++) {
    const n = fbm(x / 64, y / (sy || 13), seed, 4, 4), a0 = clamp((n - thr) * gain, 0, 1) * profile(y / (h - 1)), a = Math.floor(a0 * 5 + bay(x, y)) / 5, j = (y * TW + x) * 4;
    D[j] = D[j + 1] = D[j + 2] = 255; D[j + 3] = clamp(a, 0, 1) * 255;
  }
  g.putImageData(im, 0, 0); return c;
}

// ---------- Tal: Gebäude, Straßen und Bäume aus der Spielgrafik (ART2), als Miniatur (halbe Größe) ----------
const TOWN = [['townhall', 0, 0], ['bakery', -2, 2], ['kiosk', -3, 2], ['general', -5, 2], ['rowhouse', -8, 2, 1], ['cabin', -10, 2, 2], ['cafe', 4, 2], ['video', 6, 1], ['laundry', 9, 2], ['rowhouse', 11, 2, 3],
  ['inn', 0, 4], ['busstop', 2, 4], ['slamp', -1, 4], ['arcade', -3, 4], ['phone', -4, 4], ['farm', -8, 5], ['field', -5, 4], ['field', -6, 4], ['field', -7, 4], ['field', -9, 5], ['field', -9, 6], ['field', -5, 5], ['field', -5, 6], ['snack', 4, 4], ['bungalow', 5, 5], ['gas', 8, 4],
  ['police', 4, -1], ['bench', 4, 1], ['slamp', 5, 1], ['park', 4, -4], ['cemetery', 8, -5], ['bungalow', 0, -3, 2], ['cabin', -2, -1], ['cabin', -3, -3, 1], ['henhouse', -5, 0], ['slamp', -6, 2], ['caravan', -6, -2], ['hedge', 2, -1], ['bench', -1, -1],
  ['rowhouse', 7, -1, 2], ['bungalow', -1, 7, 1], ['cabin', 2, 7, 3], ['minigolf', 5, 8], ['cabin', -4, 8], ['sawmill', -14, -1], ['caravan', 13, 4, 1], ['cabin', -12, 4, 1], ['bungalow', 4, -7, 3], ['cabin', -7, -5, 2], ['farmshop', -12, 7],
  ['slamp', 2, -4], ['slamp', -9, 4], ['slamp', 8, 2], ['slamp', 4, 7], ['bench', 2, 5], ['trash', -1, 2], ['hedge', -4, 0], ['hedge', -3, 0]];
const ROAD_U = 3, ROAD_V = 3;
async function buildValley(L, lay, step) {
  const A = window.ART2, Wv = L.W + Math.ceil(L.P * 0.62) + 2, EXT = 30, Hv = (L.crest + 16) - L.vy, HL = Hv + EXT, townOff = L.tcy - L.vy;
  const top = 8, c = Math.ceil((2 * (townOff + EXT) - top) / 16) + 2, N = Math.max(Math.ceil(2 * Wv / 32) + 1, c + Math.ceil((Hv - townOff) / 8) + 2), ox = N * 16 + 4, oy = top, cropX2 = ox - Wv, cropY2 = oy + 16 * c - 2 * (townOff + EXT);
  const px = (u, v) => [(u - v) * 8 + Wv / 2, (u + v) * 4 + townOff + EXT];
  const vis = (u, v, m) => { const p = px(u, v); return p[0] > -m && p[0] < Wv + m && p[1] > EXT + 1 && p[1] < HL + 44; };
  const occ = new Set(), items = [];
  for (const t of TOWN) { if (!A.has(t[0])) continue; const d = A.dim(t[0]); for (let a = 0; a < d[0]; a++) for (let b = 0; b < d[1]; b++) occ.add((t[1] + a) + ',' + (t[2] + b)); if (!vis(t[1] + d[0] / 2, t[2] + d[1] / 2, 40)) continue; items.push({ id: t[0], tx: c + t[1], ty: c + t[2], v: t[3] || 0, u: t[1], vv: t[2] }); }
  const hasOld = id => { try { return !!(window.WART && WART.has(id)); } catch (e) { return false; } }, pine = hasOld('pine'), bush = hasOld('bush'), rock = hasOld('rock');
  const dens = (u, v) => { const e = Math.pow((u - v + 1) / 17, 2) + Math.pow((u + v - 3) / 10.5, 2); return (clamp((e - 0.5) * 1.25, 0, 0.9) + 0.03) * (0.45 + 1.1 * fbm(u / 6 + 9, v / 6 + 4, 61, 2)); };
  for (let v = -70; v <= 70; v++) for (let u = -70; u <= 70; u++) {
    if (!vis(u + 0.5, v + 0.5, 20)) continue;
    if (u === ROAD_U || v === ROAD_V) { const m = (u === ROAD_U && v === ROAD_V) ? 15 : u === ROAD_U ? 5 : 10; items.push({ spr: A.road('street', m), tx: c + u, ty: c + v, u, vv: v, road: 1 }); continue; }
    if (occ.has(u + ',' + v) || hash(u, v, 71) > dens(u, v)) continue;
    const k = hash(u, v, 72); let id = 'tree'; if (pine && k < 0.42) id = 'pine'; else if (bush && k > 0.94) id = 'bush'; else if (rock && k > 0.915) id = 'rock';
    items.push({ id, tx: c + u, ty: c + v, v: Math.floor(hash(u, v, 73) * 4), u, vv: v });
  }
  const base = { tw: N, th: N, top, ground: false, items };
  // Bild halbieren (2×2 gemittelt, harte Kante)
  const half = src => { const s = src.getContext('2d').getImageData(cropX2, cropY2, Wv * 2, HL * 2).data, o = new Uint8ClampedArray(Wv * HL * 4), w2 = Wv * 2; for (let y = 0; y < HL; y++) for (let x = 0; x < Wv; x++) { let r = 0, g = 0, b = 0, n = 0; for (let q = 0; q < 4; q++) { const j = ((y * 2 + (q >> 1)) * w2 + x * 2 + (q & 1)) * 4; if (s[j + 3] > 127) { r += s[j]; g += s[j + 1]; b += s[j + 2]; n++; } } if (n < 2) continue; const i = (y * Wv + x) * 4; o[i] = r / n; o[i + 1] = g / n; o[i + 2] = b / n; o[i + 3] = 255; } return o; };
  const noL = new Map(), dayItems = items.map(it => { if (it.road) return it; const S = A.building(it.id, it.v); if (!noL.has(S)) noL.set(S, Object.assign({}, S, { lights: [] })); return { spr: noL.get(S), tx: it.tx, ty: it.ty }; });
  const r0 = half(A.scene(Object.assign({}, base, { night: 0, items: dayItems }))); await step(0.62);
  const r1 = half(A.scene(Object.assign({ night: 1 }, base))); await step(0.84);
  // Boden-Grundfarbe aus dem Spiel abnehmen (Tag / Nacht)
  const avg = n => { const s = A.scene({ tw: 2, th: 2, top: 2, night: n }), d = s.getContext('2d').getImageData(0, 0, s.width, s.height).data; let r = 0, g = 0, b = 0, k = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { r += d[i]; g += d[i + 1]; b += d[i + 2]; k++; } return [r / k, g / k, b / k]; }, g0 = avg(0), g1 = avg(1);
  // Lichter am Boden
  const lights = []; for (const it of items) { if (it.road) continue; const S = A.building(it.id, it.v); for (const l of (S.lights || [])) { const p = px(it.u + l.X / 16, it.vv + l.Y / 16); lights.push([p[0], p[1], clamp((l.r || 40) * 0.2, 5, 13)]); } }
  // Boden-Muster (für alle Tageszeiten gleich): 0 A, 1 B hell, 2 dunkel, 3 Blume
  const gi = new Uint8Array(Wv * HL);
  for (let y = 0; y < HL; y++) for (let x = 0; x < Wv; x++) { const sx = x - Wv / 2, sy = y - townOff - EXT, u = (sy / 4 + sx / 8) / 2, v = (sy / 4 - sx / 8) / 2, d = dens(u, v), n = fbm(u / 2.3, v / 2.3, 55, 3); let i = 0; if (d > 0.42 + (bay(x, y) - 0.5) * 0.25) i = 2; else if (n > 0.56 + (bay(x, y) - 0.5) * 0.12) i = 1; if (i !== 2 && hash(x, y, 57) < 0.012) i = 3; gi[y * Wv + x] = i; }
  const comp = (p, key) => {
    const cvs = cv(Wv, HL), g = cvs.getContext('2d'), im = g.createImageData(Wv, HL), D = im.data, n = p.night, hz = p.haze, fl = hex(p.fg[13]);
    const gb = [0, 1, 2].map(q => lerp(g0[q], g1[q], n)), pal = [gb, gb.map(v => v * 1.1 + 5), gb.map(v => v * 0.74), n > 0.8 ? gb.map(v => v * 1.5 + 10) : fl];
    const glowA = new Float32Array(Wv * HL); if (p.lampK > 0) for (const l of lights) { const R = l[2] * 1.5; for (let y = Math.max(0, Math.floor(l[1] - R / 2)); y <= Math.min(HL - 1, l[1] + R / 2); y++) for (let x = Math.max(0, Math.floor(l[0] - R)); x <= Math.min(Wv - 1, l[0] + R); x++) { const d = Math.hypot(x - l[0], (y - l[1]) * 2) / R; if (d < 1) glowA[y * Wv + x] += (1 - d) * (1 - d) * p.lampK; } }
    for (let y = 0; y < HL; y++) for (let x = 0; x < Wv; x++) {
      const i = y * Wv + x, j = i * 4; let col, item = false;
      if (r0[j + 3]) { item = true; col = n === 0 ? [r0[j], r0[j + 1], r0[j + 2]] : n === 1 ? [r1[j], r1[j + 1], r1[j + 2]] : [(r0[j] + r1[j]) / 2 * 0.86 + r1[j] * 0.14, (r0[j + 1] + r1[j + 1]) / 2 * 0.86 + r1[j + 1] * 0.14, (r0[j + 2] + r1[j + 2]) / 2 * 0.86 + r1[j + 2] * 0.14]; }
      else { if (y < EXT || (y < EXT + 6 && bay(x, y) > (y - EXT + 1) / 7)) continue; col = pal[gi[i]].slice(); const ga = Math.min(1, glowA[i]); if (ga > 0.02) { const q = Math.floor(ga * 5 + bay(x, y)) / 5 * 0.55; col[0] += (255 - col[0]) * q; col[1] += (196 - col[1]) * q * 0.9; col[2] += (110 - col[2]) * q * 0.5; } }
      let k = clamp(1 - (y - EXT + 12) / 44, 0, 1); k = Math.min(0.5, k * k * 1.3) * (item ? 1 : 0.8);
      for (let q = 0; q < 3; q++) { let v = col[q] * p.mul[q] + p.add[q]; v += (hz[q] - v) * k; D[j + q] = v < 0 ? 0 : v > 255 ? 255 : v; } D[j + 3] = 255;
    }
    g.putImageData(im, 0, 0); return cvs;
  };
  lay.valley = {}; for (const k of SEQ) lay.valley[k] = comp(PH[k], k);
  // Abdeck-Masken für Bus und Leute (was steht vor der Straße?)
  const maskOf = f => { const cnt = new Uint8Array(Wv * HL); for (const it of items) { if (it.road || !f(it)) continue; const S = A.building(it.id, it.v), bx = ox + (it.tx - it.ty) * 16 - S.ax - cropX2, by = oy + (it.tx + it.ty) * 8 - S.ay - cropY2; for (let y = 0; y < S.h; y++) { const Y = (by + y) >> 1; if (Y < 0 || Y >= HL) continue; for (let x = 0; x < S.w; x++) { if (S.dep[y * S.w + x] < -1e8) continue; const X = (bx + x) >> 1; if (X >= 0 && X < Wv) cnt[Y * Wv + X]++; } } } const m = cv(Wv, HL), g = m.getContext('2d'), im = g.createImageData(Wv, HL); for (let i = 0; i < cnt.length; i++) if (cnt[i] >= 2) im.data[i * 4 + 3] = 255; g.putImageData(im, 0, 0); return m; };
  lay.maskA = maskOf(it => it.vv >= ROAD_V + 1); lay.maskB = maskOf(it => it.u >= ROAD_U + 1);
  lay.smoke = [];
  for (const it of items) { if (it.road || !['townhall', 'bakery', 'inn', 'cabin', 'bungalow', 'farm', 'rowhouse'].includes(it.id)) continue; const S = A.building(it.id, it.v); if (!S.smoke || !S.smoke.length) continue; const s = S.smoke[0], p = px(it.u + s[0] / 16, it.vv + s[1] / 16); if (p[0] > 8 && p[0] < Wv - 8 && lay.smoke.length < 9) lay.smoke.push({ x: p[0], y: p[1] - s[2] / 2 }); }
  lay.G = { Wv, HL, EXT, px, N };
}

// ---------- Bus (kleiner Iso-Quader, von Hand gerastert) ----------
function busSprite(alongX, front, night) {
  const hx = alongX ? 5.6 : 2.3, hyy = alongX ? 2.3 : 5.6, Z1 = 5.4, w = 26, h = 20, ax = 13, ay = 13, c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), D = im.data;
  const body = [244, 226, 184], stripe = [232, 112, 56], glass = night ? [255, 226, 140] : [104, 168, 190], dark = [40, 34, 34], roof = [255, 246, 220];
  const put = (x, y, col, k, emi) => { const j = (y * w + x) * 4, n = night && !emi ? [0.34 * k, 0.4 * k, 0.6 * k] : [k, k, k]; D[j] = clamp(col[0] * n[0], 0, 255); D[j + 1] = clamp(col[1] * n[1], 0, 255); D[j + 2] = clamp(col[2] * n[2], 0, 255); D[j + 3] = 255; };
  const side = (a, half, Z, k, x, y) => { // lange Seite: a = Koordinate längs
    const wh = Math.abs(Math.abs(a) - half * 0.6);
    if (Z < 0.5) { if (wh < 1.0) put(x, y, dark, 1); return; }
    if (Z < 1.5 && wh < 1.3) return put(x, y, dark, 1);
    if (Z > 3.0 && Z < 4.7 && Math.abs(a) < half - 0.5 && ((a + half) % 2.2) > 0.6) return put(x, y, glass, night ? 1 : k, night);
    if (Z > 1.8 && Z < 2.7) return put(x, y, stripe, k);
    put(x, y, body, k);
  };
  const end = (a, half, Z, k, x, y) => { // kurze Seite: vorne oder hinten
    if (Z < 0.5) return;
    if (front) { if (Z > 2.9 && Z < 4.7 && Math.abs(a) < half - 0.3) return put(x, y, glass, night ? 0.9 : k * 1.1, night); if (Z > 0.9 && Z < 2 && Math.abs(a) > half - 1.1) return put(x, y, [255, 248, 200], 1, true); if (Z > 4.7) return put(x, y, [255, 190, 70], 1, true); }
    else { if (Z > 3.2 && Z < 4.6 && Math.abs(a) < half - 0.6) return put(x, y, glass, night ? 0.7 : k, night); if (Z > 1 && Z < 2.1 && Math.abs(a) > half - 1) return put(x, y, [255, 70, 60], 1, true); }
    if (Z > 1.8 && Z < 2.7) return put(x, y, stripe, k);
    put(x, y, body, k);
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = x + 0.5 - ax, sy = y + 0.5 - ay, s = 2 * (sy + Z1), X = (s + sx) / 2, Y = (s - sx) / 2;
    if (Math.abs(X) <= hx && Math.abs(Y) <= hyy) { const e = Math.min(hx - Math.abs(X), hyy - Math.abs(Y)); put(x, y, e < 0.55 ? [214, 196, 160] : (Math.abs(alongX ? X : Y) < 1.4 && e > 0.9 ? [226, 210, 180] : roof), 1); continue; }
    const Xa = sx + hyy, Za = (Xa + hyy) / 2 - sy;
    if (Math.abs(Xa) <= hx && Za >= 0 && Za <= Z1) { alongX ? side(Xa, hx, Za, 0.86, x, y) : end(Xa, hx, Za, 0.86, x, y); continue; }
    const Yb = hx - sx, Zb = (hx + Yb) / 2 - sy;
    if (Math.abs(Yb) <= hyy && Zb >= 0 && Zb <= Z1) { alongX ? end(Yb, hyy, Zb, 0.7, x, y) : side(Yb, hyy, Zb, 0.7, x, y); }
  }
  g.putImageData(im, 0, 0); return { c, ax, ay };
}

// ---------- Vordergrund ----------
// 1 Hügel, 2 Hügel hell, 3 Lichtkante, 4 Gras hell, 5 Rinde, 6 Rinde Licht, 7 Laub dunkel, 8 Laub mittel, 9 Laub hell, 10 Laub Kante, 11 Holz, 12 Holz hell, 13 Blume A, 14 Blume B, 15 Lampe, 16 tiefer Schatten
function buildFg(L) {
  const w = L.W + Math.ceil(L.P * 1.25) + 2, up = 92, h = (L.H - L.crest) + up + 8, m = new IndexMap(w, h), crest = new Float32Array(w);
  const oakX = Math.round(L.P * 1.25) + (L.portrait ? 20 : 30);
  for (let x = 0; x < w; x++) crest[x] = up + 4 * Math.sin(x * 0.021 + 1) + 2.5 * Math.sin(x * 0.053 + 2) - 9 * Math.exp(-Math.pow((x - oakX) / 55, 2)) - 7 * Math.exp(-Math.pow((w - x) / 60, 2)) + 5;
  for (let x = 0; x < w; x++) {
    const cy = Math.floor(crest[x]), bl = Math.floor(hash(x, 1, 31) * 4.2);
    for (let y = cy - bl; y < h; y++) {
      const d = y - cy; let i = 1;
      if (d < 0) i = (y === cy - bl && hash(x, 2, 31) < 0.6) ? 3 : 4;
      else if (d === 0) i = hash(x, 3, 31) < 0.55 ? 3 : 4;
      else if (d < 5 && hash(x, y, 33) < 0.3) i = 4;
      else if (fbm(x / 14, y / 7, 35, 3) > 0.55 && bay(x, y) < 0.6) i = 2;
      else if (d > 14 && fbm(x / 22, y / 10, 37, 2) < 0.4 && bay(x, y) < 0.5) i = 16;
      m.set(x, y, i);
    }
  }
  // Zaun (rechts der Mitte)
  const f0 = Math.round(w * (L.portrait ? 0.46 : 0.57)), f1 = Math.round(w * (L.portrait ? 0.72 : 0.76));
  for (let x = f0; x <= f1; x++) { const cy = Math.floor(crest[x]); if ((x - f0) % 10 === 0 || (x - f0) % 10 === 1) { for (let y = cy - 8; y < cy + 1; y++) m.set(x, y, (x - f0) % 10 === 0 ? 12 : 11); } else { m.set(x, cy - 6, 12); m.set(x, cy - 5, 11); m.set(x, cy - 3, 11); } }
  // Laterne
  const lx = Math.round(w * (L.portrait ? 0.8 : 0.8)), ly = Math.floor(crest[lx]);
  m.rect(lx, ly - 19, 2, 20, 11); m.rect(lx - 2, ly - 20, 6, 1, 11); m.rect(lx - 1, ly - 25, 4, 5, 15); m.rect(lx - 2, ly - 26, 6, 1, 11); m.rect(lx, ly - 27, 2, 1, 11); m.set(lx - 1, ly, 11); m.set(lx + 2, ly, 11);
  // Tannen rechts
  const pineAt = (px, ph) => { const base = Math.floor(crest[clamp(px, 0, w - 1)]) + 2; m.rect(px - 1, base - 6, 3, 7, 5); for (let y = 0; y < ph; y++) { const tier = y % 9, hw = Math.max(0.6, (2 + tier * 0.95) * (0.35 + 0.65 * y / ph) + y * 0.16); for (let x = -Math.round(hw); x <= Math.round(hw); x++) { const Y = base - 5 - ph + y, X = px + x; let i = 7; if (x < -hw * 0.3 && tier < 7) i = hash(X, Y, 41) < 0.5 ? 8 : 7; if (x <= -Math.round(hw) + 1 && tier > 5) i = 10; else if (x < -hw * 0.55 && hash(X, Y, 43) < 0.35) i = 9; if (tier === 8 && x > 0) i = 16; m.set(X, Y, i); } } };
  pineAt(Math.round(w * 0.9), L.portrait ? 44 : 50); pineAt(Math.round(w * 0.965), L.portrait ? 60 : 66); pineAt(Math.round(w * 0.855), 30);
  // Eiche links
  const ob = Math.floor(crest[oakX]) + 3, th = 36;
  for (let y = 0; y < th + 6; y++) { const t = y / th, hw = 3.6 + (y < 7 ? (7 - y) * 0.75 : 0) + (t > 0.75 ? (t - 0.75) * 8 : 0), lean = Math.round(Math.sin(t * 2.2) * 2.5); for (let x = -Math.round(hw); x <= Math.round(hw); x++) { const X = oakX + x + lean, Y = ob - y; m.set(X, Y, x >= Math.round(hw) - 1 ? 6 : (hash(X >> 1, Y >> 2, 45) < 0.3 ? 16 : 5)); } }
  const tx0 = oakX + 2, ty0 = ob - th - 6, bl = [[-16, -6, 16], [7, -14, 18], [25, -3, 14], [-5, -27, 15], [15, -29, 13], [-27, 5, 10], [34, 8, 9], [-2, 0, 14], [14, 4, 12]];
  const leafAt = (x, y) => {
    let best = 1e9, bi = null; for (const b of bl) { const d = Math.hypot(x - b[0], (y - b[1]) * 1.12) - b[2]; if (d < best) { best = d; bi = b; } }
    const rag = (hash((tx0 + x) >> 1, (ty0 + y) >> 1, 47) - 0.5) * 4.5; if (best > rag - 1) return 0;
    const li = ((x - bi[0]) * -0.62 + (y - bi[1]) * -0.78) / bi[2] + (hash(Math.floor((tx0 + x) / 3), Math.floor((ty0 + y) / 2), 49) - 0.5) * 0.9 + (-(y + 12) / 60);
    if (best > rag - 2.6 && li > 0.1) return 10;
    return li > 0.55 ? 9 : li > -0.05 ? 8 : li > -0.7 ? 7 : 16;
  };
  for (let y = -46; y <= 22; y++) for (let x = -40; x <= 46; x++) { const i = leafAt(x, y); if (i) m.set(tx0 + x, ty0 + y, i); }
  // Blumen und Pilze
  for (let k = 0; k < Math.round(w / 9); k++) { const x = Math.floor(hash(k, 1, 51) * w), y = Math.floor(crest[x]) + 2 + Math.floor(hash(k, 2, 51) * 9), i = hash(k, 3, 51) < 0.5 ? 13 : 14; m.set(x, y, i); if (hash(k, 4, 51) < 0.4) { m.set(x + 1, y, i); m.set(x, y - 1, i); } m.set(x, y + 1, 4); }
  return { m, w, h, up, crest, oakX, ob, lamp: { x: lx + 1, y: ly - 23 }, leaves: { x: tx0, y: ty0 } };
}

const GHOST = bitmap(['...ooooo...', '..owwwwwo..', '.owwwwwwwo.', '.owwwwwwwo.', 'owwkwwwkwwo', 'owwkwwwkwwo', 'owwwwwwwwwo', 'owwwwpwwwwo', 'owwwwwwwwwo', 'owwwwwwwwwo', 'owwwwwwwwwo', 'owwowwwowwo', '.oo.owo.oo.', '....ooo....'], { o: '#8aa0d8', w: '#f4f8ff', k: '#2a2a4a', p: '#ffb0c8' });
const GHOST_B = bitmap(['...ooooo...', '..owwwwwo..', '.owwwwwwwo.', '.owwwwwwwo.', 'owwwwwwwwwo', 'owkkwwwkkwo', 'owwwwwwwwwo', 'owwwwpwwwwo', 'owwwwwwwwwo', 'owwwwwwwwwo', 'owwwwwwwwwo', 'owwowwwowwo', '.oo.owo.oo.', '....ooo....'], { o: '#8aa0d8', w: '#f4f8ff', k: '#2a2a4a', p: '#ffb0c8' });

// ---------- Aufbau ----------
const T = MH.title = { ready: false, L: null, lay: {}, force: null, camX: 0, ptr: 0, t0: 0, fogBoost: 0, clear: 0, quiet: false };
T.build = async function (W, H, onStep) {
  T.ready = false; const L = T.L = layout(W, H), lay = T.lay = {}, t0 = performance.now(), times = T.times = [], step = async s => { times.push(s + ':' + Math.round(performance.now() - t0)); if (onStep) onStep(s); await tick(); };
  const each = fn => { const o = {}; for (const k of SEQ) o[k] = fn(PH[k], k); return o; };
  lay.sky = each(p => buildSky(L, p));
  const cl = buildClouds(L); lay.cloud = each(p => cl.colorize(p.cloud)); lay.cloudW = cl.w;
  const farL = buildFar(L, -1), farR = buildFar(L, 1); lay.far = each((p, k) => (k === 'dawn' || k === 'night' ? farR : farL).colorize(p.far)); lay.farH = farL.h;
  const midL = buildMid(L, -1), midR = buildMid(L, 1); lay.mid = each((p, k) => (k === 'dawn' || k === 'night' ? midR : midL).colorize(p.mid)); lay.midH = midL.h;
  const rd = buildRidge(L); lay.ridge = each(p => rd.m.colorize(p.ridge)); lay.ridgeH = rd.h; lay.beacon = rd.beacon;
  await step(0.15);
  const fg = buildFg(L); lay.fg = each(p => fg.m.colorize(p.fg)); lay.fgI = fg;
  const fogA = buildFog(3, 52, 0.3, 2.6, t => Math.exp(-Math.pow((t - 0.55) / 0.33, 2)), 12), fogB = buildFog(8, 34, 0.5, 3.2, t => Math.sin(Math.PI * t), 7), fogC = buildFog(5, 60, 0.26, 2.4, t => smooth(t * 1.5) * (1 - smooth((t - 0.8) * 5) * 0.3), 14);
  lay.fogA = each(p => tint(fogA, p.fog)); lay.fogB = each(p => tint(fogB, p.fog)); lay.fogC = each(p => tint(fogC, p.fog));
  await step(0.3);
  // Tal
  lay.valley = null; lay.smoke = []; lay.walk = [];
  try {
    if (!window.ART2) throw new Error('ART2 fehlt');
    await buildValley(L, lay, step);
    const pp = [['#6a4a2a', '#e8b890', '#d84a4a', '#3a4a7a'], ['#e8d070', '#f0c8a0', '#6ab0d8', '#f0f0e0'], ['#201820', '#e8c8b0', '#3a2a4a', '#201820'], ['#c8c8d0', '#e8b890', '#b04a6a', '#4a6a4a'], ['#8a3a2a', '#d8a078', '#f0c040', '#5a4a3a'], ['#3a2a1a', '#f0c8a0', '#58a868', '#2a3a5a']];
    const defs = [{ v: ROAD_V + 0.06, a: -9, b: -0.8, s: 0.5 }, { v: ROAD_V + 0.08, a: -4.4, b: 2.6, s: 0.42 }, { u: ROAD_U + 0.94, a: -6, b: 2.4, s: 0.46 }, { v: ROAD_V + 0.94, a: -6, b: 1.8, s: 0.55 }, { u: ROAD_U + 0.06, a: -4.5, b: -0.2, s: 0.4 }, { v: ROAD_V + 0.06, a: 4.4, b: 10.5, s: 0.48 }];
    defs.forEach((d, i) => lay.walk.push(Object.assign({ o: i * 4.7, pal: pp[i % pp.length] }, d)));
  } catch (e) { console.warn('Tal ohne Spielgrafik:', e && e.message); lay.valley = null; }
  lay.bus = {}; for (const ax of [1, 0]) for (const fr of [1, 0]) lay.bus[ax + '' + fr] = { d: busSprite(!!ax, !!fr, false), n: busSprite(!!ax, !!fr, true) };
  lay.tmp = cv(28, 22);
  lay.gLamp = glow(16, '#ffc860', 1.5); lay.gFly = glow(3, '#e8ff8a', 1.2); lay.gBeacon = glow(9, '#fff2c0', 1.3); lay.gHead = glow(5, '#ffe9a0', 1.3); lay.gRed = glow(2, '#ff5a4a', 1.2);
  // Leuchtfeuer-Keil
  { const c = lay.beam = cv(70, 21), g = c.getContext('2d'), im = g.createImageData(70, 21), D = im.data; for (let y = 0; y < 21; y++) for (let x = 0; x < 70; x++) { const hw = 0.6 + x * 0.14, d = Math.abs(y - 10) / hw; if (d > 1) continue; let a = (1 - x / 70) * (1 - d * d) * 0.6; a = Math.floor(a * 5 + bay(x, y)) / 5; const j = (y * 70 + x) * 4; D[j] = 255; D[j + 1] = 244; D[j + 2] = 200; D[j + 3] = a * 255; } g.putImageData(im, 0, 0); }
  // Teilchen
  const R = (i, s) => hash(i, s, 91);
  lay.stars = []; for (let i = 0; i < Math.round(W * L.hy / 190); i++) lay.stars.push({ x: Math.floor(R(i, 1) * W), y: Math.floor(Math.pow(R(i, 2), 1.5) * (L.hy - 18)), p: R(i, 3) * 6.28, s: 0.6 + R(i, 4) * 2, b: R(i, 5) < 0.14 });
  lay.flies = []; for (let i = 0; i < (L.portrait ? 12 : 18); i++) lay.flies.push({ x: R(i, 6) * W, y: L.crest - 46 + R(i, 7) * 60, a: 0.2 + R(i, 8) * 0.4, b: 0.3 + R(i, 9) * 0.5, p: R(i, 10) * 6.28, c: 0.7 + R(i, 11) * 1.4, r: 6 + R(i, 12) * 14 });
  lay.leaf = []; for (let i = 0; i < 6; i++) lay.leaf.push({ p: R(i, 13) * 9, d: 7 + R(i, 14) * 5, sx: -14 + R(i, 15) * 44, sw: 4 + R(i, 16) * 6, col: i % 2 ? '#e8a04a' : '#d86a3a' });
  lay.puffs = [];
  T.busS = { t: -6, route: 0 }; T.ghost = { next: 13, t: -1 }; T.shoot = { next: 9, t: -1 }; T.birds = { next: 4, t: -1 };
  await step(1);
  T.ready = true;
};

// ---------- Zeit ----------
function phaseAt(time) {
  if (T.force) return { a: T.force, b: T.force, k: 0 };
  let cyc = 0; for (const s of SEQ) cyc += HOLD[s] + TRANS; let t = ((time + 6) % cyc + cyc) % cyc;
  for (let i = 0; i < SEQ.length; i++) { const s = SEQ[i]; if (t < HOLD[s]) return { a: s, b: s, k: 0 }; t -= HOLD[s]; if (t < TRANS) return { a: s, b: SEQ[(i + 1) % SEQ.length], k: smooth(t / TRANS) }; t -= TRANS; }
  return { a: 'dusk', b: 'dusk', k: 0 };
}

// ---------- Zeichnen ----------
T.draw = function (g, t, dt, W, H) {
  const L = T.L, lay = T.lay, ph = phaseAt(t), A = PH[ph.a], B = PH[ph.b], k = ph.k, V = {}; for (const n of NUM) V[n] = lerp(A[n], B[n], k);
  T.phase = ph;
  const reduce = MH.reduceMotion;
  const target = (reduce ? 0 : Math.sin(t * 0.045) * 0.62) + T.ptr * 0.38; T.camX += (target - T.camX) * Math.min(1, dt * 2.2);
  const cam = clamp(T.camX * 0.5 + 0.5, 0, 1), off = f => -Math.round(cam * L.P * f);
  const X = (lyr, x, y, al) => { g.globalAlpha = al === undefined ? 1 : al; g.drawImage(lyr[ph.a], x, y); if (k > 0) { g.globalAlpha = (al === undefined ? 1 : al) * k; g.drawImage(lyr[ph.b], x, y); } g.globalAlpha = 1; };
  const tile = (lyr, tw, x, y, al) => { x = Math.round(x) % tw; if (x > 0) x -= tw; for (let xx = x; xx < W; xx += tw) { g.globalAlpha = al * (1 - k); g.drawImage(lyr[ph.a], xx, y); if (k > 0) { g.globalAlpha = al * k; g.drawImage(lyr[ph.b], xx, y); } } g.globalAlpha = 1; };
  const fogMul = clamp(V.fogK + T.fogBoost - T.clear, 0, 1.6);
  // Himmel
  X(lay.sky, 0, 0);
  if (V.star > 0.02) { g.fillStyle = '#fff'; for (const s of lay.stars) { const a = V.star * (0.45 + 0.55 * Math.sin(t * s.s + s.p)); if (a < 0.08) continue; g.globalAlpha = Math.min(1, a); g.fillRect(s.x, s.y, 1, 1); if (s.b && a > 0.75) { g.globalAlpha = a * 0.5; g.fillRect(s.x - 1, s.y, 3, 1); g.fillRect(s.x, s.y - 1, 1, 3); } } g.globalAlpha = 1; }
  // Sternschnuppe
  const sh = T.shoot; if (sh.t < 0 && t > sh.next && V.star > 0.8) { sh.t = 0; sh.x = W * (0.15 + 0.6 * hash(Math.floor(t), 1, 5)); sh.y = 6 + L.hy * 0.25 * hash(Math.floor(t), 2, 5); }
  if (sh.t >= 0) { sh.t += dt; const q = sh.t / 0.7; if (q > 1) { sh.t = -1; sh.next = t + 16 + 22 * hash(Math.floor(t), 3, 5); } else { g.fillStyle = '#fff'; for (let i = 0; i < 7; i++) { g.globalAlpha = (1 - q) * (1 - i / 7); g.fillRect(Math.round(sh.x + q * 46 - i * 2), Math.round(sh.y + q * 20 - i), i < 2 ? 2 : 1, 1); } g.globalAlpha = 1; } }
  tile(lay.cloud, lay.cloudW, -t * 1.6, 8, 1); // Wolken (deckend überblendet)
  X(lay.far, off(0.12), L.hy - lay.farH + 2);
  // Vögel
  const bd = T.birds; if (bd.t < 0 && t > bd.next && (ph.a === 'day' || ph.a === 'dawn') && k < 0.3) { bd.t = 0; bd.y = L.hy * (0.3 + 0.3 * hash(Math.floor(t), 4, 5)); bd.dir = hash(Math.floor(t), 5, 5) < 0.5 ? 1 : -1; }
  if (bd.t >= 0) { bd.t += dt; const bx = bd.dir > 0 ? -14 + bd.t * 15 : W + 14 - bd.t * 15; if (bx < -30 || bx > W + 30) { bd.t = -1; bd.next = t + 14 + 12 * hash(Math.floor(t), 6, 5); } else { g.fillStyle = ph.a === 'day' ? '#2c3a4a' : '#4a3a5a'; for (let i = 0; i < 4; i++) { const x = Math.round(bx - bd.dir * i * 7 + (i % 2) * 2), y = Math.round(bd.y + i * 3 * (i % 2 ? 1 : -1) + Math.sin(t * 2 + i) * 1.5), up = Math.sin(t * 9 + i * 1.7) > 0; g.fillRect(x, y, 1, 1); g.fillRect(x - 1, y + (up ? -1 : 1), 1, 1); g.fillRect(x + 1, y + (up ? -1 : 1), 1, 1); if (!up) { g.fillRect(x - 2, y + 1, 1, 1); g.fillRect(x + 2, y + 1, 1, 1); } } } }
  X(lay.mid, off(0.22), L.hy - lay.midH + 4);
  tile(lay.fogA, 256, -t * 2.2 + off(0.25), L.hy - 44, 0.5 * fogMul);
  const rx = off(0.38), ry = L.hy - lay.ridgeH + 22;
  X(lay.ridge, rx, ry);
  // Leuchtfeuer
  const bx = rx + lay.beacon.x, by = ry + lay.beacon.y, bl = Math.sin(t * 3.1) > 0.2;
  if (V.lampK > 0.05) {
    const an = t * 0.55, cs = Math.cos(an), sn = Math.sin(an), len = Math.round(Math.abs(cs) * 70);
    g.globalCompositeOperation = 'lighter';
    if (len > 3) { g.globalAlpha = V.lampK * 0.55; if (cs > 0) g.drawImage(lay.beam, bx, by - 10, len, 21); else { g.save(); g.translate(bx + 1, by - 10); g.scale(-1, 1); g.drawImage(lay.beam, 0, 0, len, 21); g.restore(); } }
    g.globalAlpha = V.lampK * (0.5 + 0.5 * Math.max(0, sn)); g.drawImage(lay.gBeacon, bx - 9, by - 9);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#fffbe0'; g.fillRect(bx, by, 1, 1);
  }
  g.fillStyle = bl ? '#ff5a4a' : '#7a2a2a'; g.fillRect(bx, by - 1, 1, 1);
  // Tal
  const vx = off(0.62), G = lay.G;
  if (lay.valley) {
    const vyy = L.vy - G.EXT;
    X(lay.valley, vx, vyy);
    drawTown(g, t, dt, vx, vyy, V, ph);
  } else { g.fillStyle = U.rgb(mix(hex(A.fg[2]), hex(B.fg[2]), k)); g.fillRect(0, L.vy, W, H - L.vy); }
  tile(lay.fogA, 256, -t * 3.4 + off(0.5) + 90, L.vy - 30, 0.62 * fogMul);
  tile(lay.fogB, 256, t * 5 + off(0.62), L.tcy - 4, 0.5 * fogMul);
  tile(lay.fogB, 256, -t * 6.5 + off(0.7) + 120, L.tcy + (L.portrait ? 46 : 26), 0.42 * fogMul);
  tile(lay.fogC, 256, -t * 4.2 + off(0.85) + 40, L.crest - 44, 0.72 * fogMul);
  // Geist
  const F = lay.fgI, fx = -Math.round(cam * L.P * 1.25), fy = L.crest - F.up - 5;
  const gh = T.ghost; if (gh.t < 0 && t > gh.next && ph.a !== 'day' && !T.quiet) gh.t = 0;
  if (gh.t >= 0) { gh.t += dt; const q = gh.t, sl = smooth(q / 1.2) - smooth((q - 4.2) / 0.9); if (q > 5.2) { gh.t = -1; gh.next = t + 38 + 40 * hash(Math.floor(t), 7, 5); gh.seen = (gh.seen || 0) + 1; } else { g.globalAlpha = 0.86 * clamp(sl * 1.4, 0, 1); g.drawImage((q % 2.6) > 2.4 ? GHOST_B : GHOST, fx + F.oakX - 6 + Math.round(sl * 13), fy + F.ob - 30 + Math.round(Math.sin(q * 2.4) * 1.6)); g.globalAlpha = 1; } }
  X(lay.fg, fx, fy);
  // Laterne
  if (V.lampK > 0.05) { const fl = 0.88 + 0.12 * Math.sin(t * 13) * Math.sin(t * 5.3); g.globalCompositeOperation = 'lighter'; g.globalAlpha = V.lampK * 0.8 * fl; g.drawImage(lay.gLamp, fx + F.lamp.x - 16, fy + F.lamp.y - 16); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  // Blätter
  if (!reduce) for (const lf of lay.leaf) { const q = ((t + lf.p) % lf.d) / lf.d, x = fx + F.leaves.x + lf.sx + q * 34 + Math.sin(q * 9 + lf.p) * lf.sw, y = fy + F.leaves.y + 4 + q * q * 70; g.globalAlpha = (1 - V.pnight * 0.6) * Math.min(1, (1 - q) * 4, q * 6); g.fillStyle = lf.col; const fl = Math.sin(q * 20 + lf.p) > 0; g.fillRect(Math.round(x), Math.round(y), fl ? 2 : 1, fl ? 1 : 2); }
  g.globalAlpha = 1;
  // Glühwürmchen
  if (V.fly > 0.03) { g.fillStyle = '#f2ffa0'; for (const f of lay.flies) { const x = Math.round(f.x + Math.sin(t * f.a + f.p) * f.r + Math.sin(t * 0.9 + f.p * 2) * 3 + off(0.9)), y = Math.round(f.y + Math.sin(t * f.b + f.p * 1.7) * f.r * 0.5), bl2 = Math.max(0, Math.sin(t * f.c + f.p)); if (bl2 < 0.15) continue; g.globalAlpha = V.fly * bl2; g.fillRect(x, y, 1, 1); if (bl2 > 0.5) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = V.fly * bl2 * 0.5; g.drawImage(lay.gFly, x - 3, y - 3); g.globalCompositeOperation = 'source-over'; } } g.globalAlpha = 1; }
  if (MH.logo && MH.logo.draw && !T.noLogo) MH.logo.draw(g, t, W, H, L, V);
};

function busPos(s, G) { // → {u, v, ax, front, stop}
  const r = s.route, t = s.t, sp = 2.1, half = Math.ceil(G.Wv / 16) + 3;
  // Route 0: Straße A von links oben → Halt → Kreuzung → Straße B nach rechts oben. Route 1: umgekehrt.
  const stopU = 2.4, cu = ROAD_U + 0.5, cv2 = ROAD_V + 0.5, start = -half, lenA = stopU - start, brake = 3, tA = (lenA - brake) / sp + 2 * brake / sp, wait = 3.6;
  const decel = q => { const d = q * sp; if (d < lenA - brake) return d; const tt = clamp((q - (lenA - brake) / sp) / (2 * brake / sp), 0, 1); return lenA - brake + brake * (1 - (1 - tt) * (1 - tt)); };
  const accel = q => q < 1.6 ? sp * q * q / 3.2 : sp * (q - 0.8);
  if (r === 0) {
    if (t < tA) return { u: start + decel(t), v: ROAD_V + 0.66, ax: 1, front: 1 };
    if (t < tA + wait) return { u: stopU, v: ROAD_V + 0.66, ax: 1, front: 1, stop: 1 };
    let q = t - tA - wait; const d = accel(q), toC = cu + 0.16 - stopU; if (d < toC) return { u: stopU + d, v: ROAD_V + 0.66 - 0.16 * d / toC, ax: 1, front: 1 };
    const d2 = d - toC; if (d2 < half + 4) return { u: cu + 0.16, v: cv2 - d2, ax: 0, front: 0 };
    return null;
  }
  const lenC = half + 4, tC = lenC / sp; if (t < tC) return { u: cu - 0.16, v: cv2 - lenC + t * sp, ax: 0, front: 1 };
  let q = t - tC; const toS = cu - 0.16 - stopU, tS = toS / (sp * 0.6); if (q < tS) return { u: cu - 0.16 - q * sp * 0.6, v: ROAD_V + 0.34, ax: 1, front: 0 };
  q -= tS; if (q < wait) return { u: stopU, v: ROAD_V + 0.34, ax: 1, front: 0, stop: 1 };
  q -= wait; const d = accel(q); if (d < lenA + 2) return { u: stopU - d, v: ROAD_V + 0.34, ax: 1, front: 0 };
  return null;
}
function masked(lay, draw, x, y, mask) { // zeichnet in ein kleines Zwischenbild und schneidet aus, was davor steht
  const tmp = lay.tmp, tg = tmp.getContext('2d'); tg.globalCompositeOperation = 'source-over'; tg.globalAlpha = 1; tg.clearRect(0, 0, tmp.width, tmp.height); draw(tg);
  if (mask) { tg.globalCompositeOperation = 'destination-out'; tg.drawImage(mask, -x, -y); }
  return tmp;
}
function drawTown(g, t, dt, vx, vy, V, ph) {
  const lay = T.lay, G = lay.G, nightK = clamp((V.pnight - 0.25) * 2.2, 0, 1), dim = 1 - nightK * 0.55;
  // Leute (winzig: 2×6 Pixel)
  for (const w of lay.walk) {
    const span = w.b - w.a, per = span / w.s, cyc = 2 * per + 9, q = ((t + w.o * 3) % cyc + cyc) % cyc; let pos, idle = false;
    if (q < per) pos = w.a + q * w.s; else if (q < per + 4.5) { pos = w.b; idle = true; } else if (q < 2 * per + 4.5) pos = w.b - (q - per - 4.5) * w.s; else { pos = w.a; idle = true; }
    const onB = w.u !== undefined, p = onB ? G.px(w.u, pos) : G.px(pos, w.v); if (p[1] < G.EXT + 8) continue; const x = Math.round(p[0]) - 1, y = Math.round(p[1]) - 6, st = idle ? 0 : Math.floor(t * 5 + w.o) & 1, P = w.pal;
    const tmp = masked(lay, tg => { tg.fillStyle = P[0]; tg.fillRect(0, 0, 2, 1); tg.fillStyle = P[1]; tg.fillRect(0, 1, 2, 1); tg.fillStyle = P[2]; tg.fillRect(0, 2, 2, 2); tg.fillStyle = P[3]; tg.fillRect(0, 4, 2, 1); tg.fillRect(st ? 0 : 1, 5, 1, 1); if (idle) tg.fillRect(0, 5, 2, 1); if (nightK > 0) { tg.globalAlpha = nightK * 0.6; tg.fillStyle = '#0a1030'; tg.fillRect(0, 0, 2, 6); tg.globalAlpha = 1; } }, x, y, onB ? lay.maskB : lay.maskA);
    g.drawImage(tmp, 0, 0, 2, 6, vx + x, vy + y, 2, 6);
  }
  // Bus
  const bs = T.busS; bs.t += dt;
  if (bs.t >= 0) {
    const p = busPos(bs, G);
    if (!p) { bs.t = -(8 + 8 * hash(Math.floor(t), 8, 5)); bs.route = 1 - bs.route; }
    else if (G.px(p.u, p.v)[1] > G.EXT + 9) {
      const s = lay.bus[p.ax + '' + p.front], q = G.px(p.u, p.v), x = Math.round(q[0] - s.d.ax), y = Math.round(q[1] - s.d.ay), mk = p.ax ? lay.maskA : lay.maskB;
      const tmp = masked(lay, tg => { tg.drawImage(s.d.c, 0, 0); if (nightK > 0.02) { tg.globalAlpha = nightK; tg.drawImage(s.n.c, 0, 0); tg.globalAlpha = 1; } }, x, y, mk);
      g.drawImage(tmp, vx + x, vy + y);
      if (nightK > 0.02) {
        g.globalCompositeOperation = 'lighter';
        if (p.front) { g.globalAlpha = nightK * 0.75; const hx = p.ax ? x + 21 : x + 5, hy2 = y + 15; g.drawImage(lay.gHead, vx + hx - 5, vy + hy2 - 5); }
        else { g.globalAlpha = nightK * 0.6; const hx = p.ax ? x + 6 : x + 20, hy2 = y + 13; g.drawImage(lay.gRed, vx + hx - 2, vy + hy2 - 2); }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      }
    }
  }
  // Rauch aus den Schornsteinen
  if (!MH.reduceMotion) {
    T.puffT = (T.puffT || 0) + dt; if (T.puffT > 0.5) { T.puffT = 0; const s = lay.smoke[Math.floor(hash(Math.floor(t * 9), 1, 7) * lay.smoke.length)]; if (s && lay.puffs.length < 30) lay.puffs.push({ x: s.x, y: s.y, t: 0, d: 3 + hash(Math.floor(t * 10), 2, 7) * 2.5, w: hash(Math.floor(t * 10), 3, 7) }); }
    const fc = mix(hex(PH[ph.a].fog), hex(PH[ph.b].fog), ph.k); g.fillStyle = U.rgb(fc);
    for (let i = lay.puffs.length - 1; i >= 0; i--) { const p = lay.puffs[i]; p.t += dt; const q = p.t / p.d; if (q >= 1) { lay.puffs.splice(i, 1); continue; } const x = Math.round(vx + p.x + q * (4 + p.w * 5) + Math.sin(q * 5 + p.w * 6) * 1.2), y = Math.round(vy + p.y - q * 12), sz = q < 0.4 ? 1 : 2; g.globalAlpha = 0.6 * (1 - q) * (q < 0.1 ? q * 10 : 1); g.fillRect(x, y, sz, sz); }
    g.globalAlpha = 1;
  }
}
MH.PH = PH; MH.phaseAt = phaseAt; MH.busSprite = busSprite; MH.buildFog = buildFog;
})();
