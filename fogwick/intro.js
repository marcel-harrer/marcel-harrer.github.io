// Fogwick – Intro-Szenen: Brief, Busfahrt, Blick ins Tal, Ankunft
(function () {
'use strict';
const MH = window.MH, U = MH.u, { clamp, lerp, smooth, hash, fbm, cv, hex, bay, IndexMap, glow, tint } = U;
const I = MH.intro = {};
const dither = (w, h, cols, pow) => { const c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), D = im.data, S = cols.map(hex), n = S.length - 1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = Math.pow(y / (h - 1), pow || 1) * n, i = Math.min(n - 1, Math.floor(t)), col = (t - i) > bay(x, y) * 0.9 + 0.05 ? S[i + 1] : S[i], j = (y * w + x) * 4; D[j] = col[0]; D[j + 1] = col[1]; D[j + 2] = col[2]; D[j + 3] = 255; } g.putImageData(im, 0, 0); return c; };

// ---------- 1: Schreibtisch mit Brief ----------
I.letter = { ready: false,
  build(W, H) {
    const m = new IndexMap(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const pl = Math.floor(y / 26), off = pl * 37, seam = y % 26 === 0 || ((x + off) % 90 === 0 && true), gr = fbm((x + off) / 30, y / 3 + pl * 9, 5, 3); let i = gr > 0.58 ? 2 : gr < 0.4 ? 3 : 1; if (seam) i = 4; else if (y % 26 === 1) i = 2; m.set(x, y, i); }
    const R = (x, y, w, h, i) => m.rect(Math.round(x), Math.round(y), w, h, i), P = H > W * 1.1;
    // Umschlag (oben rechts)
    // Umschlag tiefer, damit „Überspringen“ ihn nicht verdeckt
    const ex = W - (P ? 64 : 92), ey = P ? H - 112 : Math.round(H * 0.42); R(ex + 2, ey + 3, 70, 42, 4); R(ex, ey, 70, 42, 5); for (let i = 0; i < 35; i++) { m.set(ex + i, ey + Math.round(i * 0.62), 6); m.set(ex + 69 - i, ey + Math.round(i * 0.62), 6); } R(ex, ey, 70, 1, 6); R(ex, ey + 41, 70, 1, 6); R(ex, ey, 1, 42, 6); R(ex + 69, ey, 1, 42, 6);
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if (Math.hypot(x, y) < 5.4) m.set(ex + 35 + x, ey + 22 + y, Math.hypot(x + 1.5, y + 1.5) < 2.2 ? 8 : 7);
    // Fahrkarte (unten links)
    const tx = P ? 8 : 16, ty = H - (P ? 40 : 46); R(tx + 2, ty + 2, 58, 26, 4); R(tx, ty, 58, 26, 9); R(tx, ty, 58, 5, 10); R(tx + 42, ty + 5, 1, 21, 10); for (let i = 0; i < 4; i++) R(tx + 5, ty + 9 + i * 4, 30 - (i % 2) * 9, 2, 11); R(tx + 46, ty + 10, 8, 8, 10); R(tx + 48, ty + 12, 4, 4, 9); for (let y = 0; y < 26; y += 3) m.set(tx + 42, ty + y, 9);
    // Kerze (oben links)
    const cx = P ? 20 : 34, cy = P ? 30 : 40; for (let y = -9; y <= 9; y++) for (let x = -12; x <= 12; x++) if (Math.hypot(x, y * 1.8) < 12) m.set(cx + x, cy + 16 + y, Math.hypot(x, y * 1.8) < 9.5 ? 13 : 12); R(cx - 4, cy - 6, 8, 22, 5); R(cx + 2, cy - 6, 2, 22, 6); R(cx - 4, cy - 7, 8, 1, 6); m.set(cx, cy - 8, 4); m.set(cx, cy - 9, 4);
    this.flame = { x: cx, y: cy - 10 };
    // Füller (unten rechts)
    const px = W - (P ? 70 : 110), py = H - (P ? 16 : 22); for (let i = 0; i < 56; i++) { const y = py - Math.round(i * 0.18); R(px + i, y, 1, 4, i < 8 ? 12 : i > 46 ? 7 : 14); m.set(px + i, y, i < 8 ? 13 : 15); } R(px - 4, py + 1, 4, 2, 13); m.set(px - 5, py + 2, 13);
    this.bg = m.colorize([null, '#4a2c18', '#5a3620', '#3e2412', '#24140a', '#f2e6c6', '#cdb88e', '#b02a2a', '#e86a5a', '#f0a04a', '#b8642c', '#7a4a22', '#8a7a5a', '#d8c690', '#22304a', '#3a5078']);
    this.gl = glow(Math.round(Math.max(W, H) * 0.62), '#ffb860', 1.25); this.W = W; this.H = H; this.ready = true;
  },
  draw(g, t, dt, W, H) {
    g.drawImage(this.bg, 0, 0);
    g.globalAlpha = 0.5; g.fillStyle = '#140a06'; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    const f = this.flame, fl = 0.86 + 0.08 * Math.sin(t * 11) + 0.06 * Math.sin(t * 4.7), r = (this.gl.width - 1) / 2;
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6 * fl; g.drawImage(this.gl, f.x - r, f.y - r); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const sw = Math.round(Math.sin(t * 6) * 0.8); g.fillStyle = '#ff9a3a'; g.fillRect(f.x - 1 + sw, f.y - 5, 3, 5); g.fillRect(f.x + sw, f.y - 7, 1, 2); g.fillStyle = '#fff2a0'; g.fillRect(f.x + sw, f.y - 4, 1, 4); g.fillStyle = '#6a8aff'; g.fillRect(f.x, f.y - 1, 1, 1);
  } };

// ---------- 2: Busfahrt durch den Nebel ----------
function pines(w, h, seed, minH, maxH, gapMin, gapVar) { // 1 dunkel, 2 hell
  const m = new IndexMap(w, h); let x = 4;
  while (x < w - 10) { const ph = Math.round(lerp(minH, maxH, hash(x, 1, seed))), hw0 = ph * 0.2; for (let y = 0; y < ph; y++) { const tier = y % 8, hw = Math.max(0.6, (1 + tier * 0.5) * (0.3 + 0.7 * y / ph) * hw0 * 0.24 + y * 0.12); for (let a = -Math.round(hw); a <= Math.round(hw); a++) m.set(x + a, h - ph + y, a < -hw * 0.35 && tier < 6 && hash(x + a, y, seed + 1) < 0.4 ? 2 : 1); } m.rect(x, h - 3, 1, 3, 1); x += Math.round(gapMin + hash(x, 2, seed) * gapVar); }
  return m;
}
function busSide() {
  const w = 78, h = 36, c = cv(w, h), g = c.getContext('2d'), R = (x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); };
  R(2, 3, 72, 25, '#3a2418'); R(3, 2, 70, 1, '#3a2418'); R(3, 3, 70, 24, '#f2e2b8'); R(3, 3, 70, 2, '#fff6dc'); R(3, 17, 70, 3, '#e8763a'); R(3, 20, 70, 1, '#b8501e'); R(3, 23, 70, 4, '#d8c090'); R(73, 8, 2, 18, '#f2e2b8'); R(75, 9, 1, 17, '#3a2418');
  for (let i = 0; i < 6; i++) { R(6 + i * 10, 6, 8, 9, '#3a2418'); R(7 + i * 10, 7, 6, 7, '#ffe9a0'); R(7 + i * 10, 7, 6, 1, '#fff8d0'); }
  R(66, 6, 8, 10, '#3a2418'); R(67, 7, 7, 8, '#ffe9a0');
  // Mitfahrende: du (Fenster 4) und ein Hut
  R(38, 10, 4, 4, '#5a3a2a'); R(39, 9, 2, 1, '#5a3a2a'); R(18, 11, 4, 3, '#4a4a5a'); R(17, 10, 6, 1, '#4a4a5a'); R(69, 10, 3, 5, '#3a4a6a');
  R(54, 21, 9, 1, '#b8501e'); R(73, 20, 2, 3, '#fff8c8'); R(2, 21, 1, 3, '#ff5a4a'); R(30, 0, 14, 2, '#d8c090'); R(31, 1, 12, 1, '#3a2418');
  for (const wx of [16, 58]) { for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(x, y); if (d < 6.3) R(wx + x, 28 + y, 1, 1, d < 2 ? '#c8c8c8' : d < 3.4 ? '#6a6a70' : '#1c1a1e'); } }
  return c;
}
I.bus = { ready: false,
  build(W, H) {
    const road = Math.round(H * (H > W * 1.1 ? 0.6 : 0.64)); this.road = road; this.W = W; this.H = H;
    this.sky = dither(W, road + 4, ['#0a1228', '#12203e', '#1d3256', '#30486e', '#4e6686'], 0.9);
    const TW = 240; this.TW = TW;
    this.p1 = pines(TW, 60, 3, 22, 40, 9, 8).colorize([null, '#24385a', '#2e4668']);
    this.p2 = pines(TW, 90, 5, 40, 70, 14, 12).colorize([null, '#152540', '#1e3252']);
    this.p3 = pines(TW, 150, 7, 90, 140, 46, 60).colorize([null, '#070d18', '#0c1626']);
    const rm = new IndexMap(TW, H - road + 2); for (let y = 0; y < rm.h; y++) for (let x = 0; x < TW; x++) { let i = y < 3 ? (hash(x, y, 9) < 0.5 ? 1 : 2) : y < 5 ? 3 : y < 26 ? (hash(x >> 1, y >> 1, 11) < 0.12 ? 5 : 4) : y < 28 ? 3 : (fbm(x / 9, y / 5, 13, 2) > 0.5 ? 1 : 2); if (y >= 14 && y < 16 && x % 40 < 22) i = 6; rm.set(x, y, i); }
    this.rd = rm.colorize([null, '#12241e', '#0c1a18', '#3a4048', '#1c222c', '#232a36', '#b8a868']);
    this.busC = busSide(); const f = MH.buildFog; this.f1 = tint(f(3, 70, 0.3, 2.6, t => Math.sin(Math.PI * t), 14), '#b8cce8'); this.f2 = tint(f(8, 90, 0.26, 2.4, t => smooth(t * 1.4), 18), '#d0dcf0');
    this.gh = glow(26, '#ffe9a0', 1.3); this.moon = glow(22, '#c8d8ff', 1.8);
    { const c = this.beam = cv(90, 31), g = c.getContext('2d'), im = g.createImageData(90, 31), D = im.data; for (let y = 0; y < 31; y++) for (let x = 0; x < 90; x++) { const hw = 1.5 + x * 0.16, d = Math.abs(y - 15) / hw; if (d > 1) continue; let a = (1 - x / 90) * (1 - d * d) * 0.55; a = Math.floor(a * 5 + bay(x, y)) / 5; const j = (y * 90 + x) * 4; D[j] = 255; D[j + 1] = 236; D[j + 2] = 170; D[j + 3] = a * 255; } g.putImageData(im, 0, 0); }
    this.ready = true;
  },
  draw(g, t, dt, W, H) {
    const road = this.road, TW = this.TW, til = (img, sp, y, al) => { const tw = img.width; let x = -Math.round(t * sp) % tw; g.globalAlpha = al === undefined ? 1 : al; for (; x < W; x += tw) g.drawImage(img, x, y); g.globalAlpha = 1; };
    g.drawImage(this.sky, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.7; g.drawImage(this.moon, Math.round(W * 0.76) - 22, Math.round(road * 0.2) - 22); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#eef2ff'; g.fillRect(Math.round(W * 0.76) - 3, Math.round(road * 0.2) - 3, 7, 7); g.fillRect(Math.round(W * 0.76) - 4, Math.round(road * 0.2) - 2, 9, 5); g.fillRect(Math.round(W * 0.76) - 2, Math.round(road * 0.2) - 4, 5, 9);
    til(this.p1, 7, road - 58); til(this.f1, 12, road - 74, 0.55); til(this.p2, 18, road - 86); til(this.f1, 26, road - 52, 0.6);
    til(this.rd, 70, road - 1);
    const bx = Math.round(W * 0.44 - 39), bob = Math.sin(t * 9) > 0.6 ? 1 : 0, by = road - 23 + bob;
    g.globalAlpha = 0.4; g.fillStyle = '#04060c'; g.fillRect(bx + 4, road + 11, 70, 3); g.globalAlpha = 1;
    g.drawImage(this.busC, bx, by);
    g.fillStyle = '#c8c8c8'; for (const wx of [16, 58]) { const a = t * 14; g.fillRect(bx + wx + Math.round(Math.cos(a) * 2.6), by + 28 + Math.round(Math.sin(a) * 2.6), 1, 1); }
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.85; g.drawImage(this.beam, bx + 75, by + 6); g.globalAlpha = 0.7; g.drawImage(this.gh, bx + 74 - 26, by + 21 - 26); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    til(this.f2, 44, road - 50, 0.7); til(this.p3, 120, road - 118); til(this.f2, 95, H - 84, 0.8); til(this.f1, 150, road - 30, 0.5);
  } };

// ---------- 3: Der Nebel reißt auf (Titelbild ohne Logo) ----------
I.valley = { ready: true, t0: -1,
  build() { this.t0 = -1; },
  draw(g, t, dt, W, H) { const T = MH.title; if (this.t0 < 0) this.t0 = t; const q = t - this.t0; T.force = 'dawn'; T.noLogo = true; T.quiet = true; T.fogBoost = 1.1 * (1 - smooth(q / 6)); T.clear = 0.45 * smooth((q - 3) / 6); T.draw(g, t, dt, W, H); if (q < 2.5) { g.globalAlpha = 1 - smooth(q / 2.5); g.fillStyle = '#ffe4d8'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } },
  leave() { const T = MH.title; T.force = MH.forcePhase || null; T.noLogo = false; T.quiet = false; T.fogBoost = 0; T.clear = 0; } };

// ---------- 4: Ankunft an der Haltestelle ----------
I.arrive = { ready: false,
  build(W, H) {
    this.W = W; this.H = H; this.sky = dither(W, H, ['#8a7ab0', '#d49ab0', '#f6c0a8', '#ffe4c8', '#fff0dc'], 0.8); this.sc = null;
    try {
      const A = window.ART2, tw = 9, th = 8, top = 96, items = [['townhall', 1, 0], ['bakery', 5, 2], ['cabin', 7, 0, 1], ['busstop', 4, 5], ['slamp', 6, 5], ['bench', 2, 5], ['tree', 0, 3, 1], ['tree', 8, 3, 2], ['tree', 0, 6, 3], ['tree', 7, 6], ['hedge', 1, 3], ['tree', 4, 0, 2], ['phone', 7, 3]].filter(i => A.has(i[0])).map(i => ({ id: i[0], tx: i[1], ty: i[2], v: i[3] || 0 }));
      const s = A.scene({ tw, th, top, items, terr: (i, j) => j === 4 ? 4 : 0, night: 0.32 }), g = s.getContext('2d'), im = g.getImageData(0, 0, s.width, s.height), D = im.data, cx = th * 16 + 4 + (tw - th) * 8, cy = top + (tw + th) * 4;
      for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) { const j = (y * s.width + x) * 4; if (!D[j + 3]) continue; const dy = y - cy, r = Math.hypot((x - cx) / (s.width * 0.47), dy < 0 ? dy / ((tw + th) * 9) : dy / ((tw + th) * 4.1)); if (bay(x, y) > (0.98 - r) * 3) { D[j + 3] = 0; continue; } D[j] = Math.min(255, D[j] * 1.05 + 16); D[j + 1] = Math.min(255, D[j + 1] * 0.99 + 8); D[j + 2] = Math.min(255, D[j + 2] * 1.02 + 16); }
      g.putImageData(im, 0, 0); this.sc = s; const ox = th * 16 + 4, P = (u, v) => [ox + (u - v) * 16, top + (u + v) * 8];
      this.stop = P(4.5, 4.6); this.rosie = null;
      if (window.PEOPLEART) { const f = PEOPLEART.make(PEOPLEART.preset('rosi')), sp = f.get('idle', 1, 0); this.rosie = { c: PEOPLEART.shade(sp), ax: sp.ax, ay: sp.ay, p: P(3.7, 5.75) }; }
    } catch (e) { console.warn('Ankunft ohne Spielgrafik:', e && e.message); }
    const f = MH.buildFog; this.f1 = tint(f(4, 80, 0.24, 2.6, t => Math.sin(Math.PI * t), 16), '#fff0e6'); this.ready = true;
  },
  draw(g, t, dt, W, H) {
    g.drawImage(this.sky, 0, 0); const til = (y, sp, al) => { let x = -Math.round(t * sp) % 256; if (x > 0) x -= 256; g.globalAlpha = al; for (; x < W; x += 256) g.drawImage(this.f1, x, y); g.globalAlpha = 1; };
    const P = H > W * 1.1, ty = Math.round(H * (P ? 0.43 : 0.5));
    til(ty - 110, 5, 0.8);
    if (this.sc) { const ox = Math.round(W / 2 - this.stop[0] + 6), oy = ty - this.stop[1]; g.drawImage(this.sc, ox, oy); if (this.rosie) { const r = this.rosie, bob = Math.sin(t * 2.4) > 0.3 ? -1 : 0; g.drawImage(r.c, ox + Math.round(r.p[0] - r.ax), oy + Math.round(r.p[1] - r.ay) + bob); } }
    til(ty - 96, -7, 0.5); til(ty - 40, 6, 0.45); til(ty + 4, -8, 0.4); til(ty + 34, 9, 0.9); til(ty + 70, -6, 0.95); til(ty + 120, 8, 1); if (P) { til(ty + 170, -5, 1); til(ty + 220, 7, 1); }
  } };
})();
