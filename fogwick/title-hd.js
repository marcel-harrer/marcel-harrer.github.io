// Fogwick – Titelbild in HD (37-TITEL): gleiche Szene wie title.js, aber mit feinen Punkten neu gezeichnet.
// Die Stadt im Tal ist ein gebackenes Foto der echten Spielgrafik (feine Ebene, img/titel/tal_*.png, siehe titel-werkzeug/).
(function () {
'use strict';
const MH = window.MH, U = MH.u, { clamp, lerp, smooth, hash, fbm, cv, hex, bay, IndexMap, glow, tint, mix, tick } = U, PH = MH.PH;
const SEQ = ['dusk', 'night', 'dawn', 'day'], NUM = ['fogK', 'star', 'fly', 'lampK', 'pnight'];
const IMG = { dusk: 'img/titel/tal_dusk.webp', night: 'img/titel/tal_night.webp', dawn: 'img/titel/tal_dawn.webp', day: 'img/titel/tal_day.webp', A: 'img/titel/maske_A.png', B: 'img/titel/maske_B.png' }, IMG_W = 1600, IMG_H = 640, IMG_CX = 800, IMG_TOWN = 300, VER = '37b';
// Feld (u, v) der Spielkarte → Punkt im Foto (Straße A: v 28…29, Straße B: u 40…41, Kreuzung 40/28)
const ipx = (u, v) => [410 + 32 * (u - v), 16 * (u + v) - 733], SMOKE = [[842, 166], [888, 144], [665, 170], [728, 176], [688, 106]];
const P4 = c => [c[0], c[1], c[2], 255];
const tri = v => { v = v - Math.floor(v); return v < 0.5 ? v * 4 - 1 : 3 - v * 4; };   /* Dreieckswelle −1…1 */
// Stufen mit feinem Raster nur an der Naht: v → ganze Stufe
const stepQ = (v, x, y, seam) => { const k = Math.floor(v), fr = v - k, s = seam || 0.3; return fr > 1 - s && bay(x, y) < (fr - (1 - s)) / s ? k + 1 : k; };

// ---------- Aufteilung ----------
function layout(W, H) {
  const portrait = H > W * 1.1, f = clamp(Math.min(W, H) / 210, 1.5, 3.05), L = { W, H, portrait, f }, R = v => Math.round(v * f); L.R = R;
  L.hy = Math.round(H * (portrait ? 0.365 : 0.36)); L.vy = L.hy + R(6);
  L.crestC = portrait ? H - Math.round(H * 0.3) : H - R(20); L.crestE = L.crestC - R(portrait ? 7 : 12);
  L.g = f * (portrait ? 1.12 : 1.36); L.imgTop = portrait ? 100 : 128; L.tcy = L.vy + (IMG_TOWN - L.imgTop); L.P = R(portrait ? 30 : 44); L.obsX = portrait ? 0.76 : 0.81;
  return L;
}

// ---------- Himmel: ruhige Bänder, Sonne/Mond mit Lichtringen ----------
function buildSky(L, p) {
  const R = L.R, w = L.W, h = L.hy + R(4), c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), D = im.data, S = p.sky.map(hex), n = S.length - 1, NB = n * 3, band = [];
  for (let i = 0; i <= NB + 1; i++) { const t = Math.min(n, i / 3), k = Math.min(n - 1, Math.floor(t)); band.push(mix(S[k], S[k + 1], t - k)); }
  const o = p.orb, ox = o ? Math.round(w * o.x) : 0, oy = o ? (o.kind === 'moon' ? Math.round(L.hy * (L.portrait ? 0.74 : 0.3)) : L.hy - R(24)) : 0, r = o ? R(o.r * (o.kind === 'moon' ? 1 : 0.86)) : 0;
  const C = o && hex(o.c), G1 = o && hex(o.g1), G2 = o && hex(o.g2), TR = [0, R(4), R(13), R(30), R(56)];
  for (let y = 0; y < h; y++) { const tv = Math.pow(y / (h - 1), 0.85) * NB;
    for (let x = 0; x < w; x++) {
      let col = band[clamp(stepQ(tv + 0.35 * Math.sin(x / R(60) + 1.3), x, y, 0.34), 0, NB + 1)];
      if (o) { const d = Math.hypot(x - ox, y - oy);
        if (d < r) {
          if (o.kind === 'sun') col = d < r - R(1.6) ? [255, 250, 214] : C;
          else { const q = r / 8, cr = Math.hypot(x - ox - 3 * q, y - oy + 2 * q) < 2.2 * q || Math.hypot(x - ox + 3 * q, y - oy - 3 * q) < 1.6 * q || Math.hypot(x - ox + q, y - oy + 4 * q) < 1.2 * q; col = cr ? [206, 204, 196] : (Math.hypot(x - ox + 2.5 * q, y - oy + 2.5 * q) < r * 0.62 ? [255, 253, 240] : C); }
        } else if (d - r < TR[4]) {
          const e = d - r; let k = 0; while (k < 3 && e >= TR[k + 1]) k++; k = stepQ(k + (e - TR[k]) / (TR[k + 1] - TR[k]), x, y, 0.3);
          const sun = o.kind === 'sun'; col = k === 0 ? (sun ? G1 : mix(col, G1, 0.8)) : k === 1 ? mix(col, G1, sun ? 0.6 : 0.4) : k === 2 ? mix(col, G2, sun ? 0.5 : 0.3) : k === 3 ? mix(col, G2, sun ? 0.22 : 0.12) : col;
        } }
      const j = (y * w + x) * 4; D[j] = col[0]; D[j + 1] = col[1]; D[j + 2] = col[2]; D[j + 3] = 255;
    } }
  g.putImageData(im, 0, 0); return c;
}
// Wolken: flache Unterseite, runde Köpfe, 4 Töne (1 Körper, 2 Unterseite, 3 Lichtkante, 4 Mittelton); in x gekachelt
function buildClouds(L) {
  const R = L.R, f = L.f, w = L.W + R(90), h = Math.max(R(40), L.hy - R(26)), m = new IndexMap(w, h), n = L.portrait ? 4 : 6;
  for (let k = 0; k < n; k++) {
    const cx = Math.round((k + 0.5) * w / n + (hash(k * 7 + 3, 31, 1) - 0.5) * R(30)), cy = Math.round(h * [0.5, 0.86, 0.3, 0.7, 0.42, 0.94][k % 6]), len = R(12 + hash(k * 5 + 1, 17, 3) * 22), th = R(4 + hash(k * 3 + 2, 9, 4) * 4);
    const bl = []; for (let i = 0; i < 7; i++) bl.push([(hash(k * 11 + i * 3, i * 7 + 1, 11) - 0.5) * len * 1.7, -hash(k * 5 + i, i * 13 + 2, 12) * th * 0.9, th * (0.55 + 0.6 * hash(k * 3 + i * 5, i + 4, 13))]);
    for (let y = -th * 2; y <= 1; y++) for (let x = -len - th * 2; x <= len + th * 2; x++) {
      const taper = (len + th - Math.abs(x)) * 0.5; let ins = y <= 0 && y > -Math.min(R(1.6), taper) && Math.abs(x) < len + th * 0.6, top = false, dm = 9;
      for (const b of bl) { const d = Math.hypot(x - b[0], (y - b[1]) * 1.25); if (d < b[2] && y <= 0) { ins = true; dm = Math.min(dm, (b[2] - d) / f); if (d > b[2] - 1.3 * f && y < b[1] && x < b[0] + b[2] * 0.5) top = true; } }
      if (!ins) continue; const X = ((cx + x) % w + w) % w, Y = cy + y;
      m.set(X, Y, y > -R(0.9) ? 2 : top ? 3 : y > -th * 0.5 - tri(x / R(7)) * f ? 4 : 1);
    }
  }
  return m;
}

// ---------- Berge: klare Flächen, Schneekanten ----------
// 1 Schatten, 2 Licht, 3 Schnee im Licht, 4 Dunst, 5 Schnee im Schatten, 6 Licht unten
function buildMtn(L, o) {
  const R = L.R, f = L.f, w = L.W + Math.ceil(L.P * o.par) + 2, h = R(o.hMax) + 8, m = new IndexMap(w, h), pk = [], sunX = o.sunX == null ? -1e6 : o.sunX;
  for (let x = -R(30) + hash(1, o.seed, 3) * R(30), i = 0; x < w + R(50); i++) { const dip = 1 - 0.5 * Math.exp(-Math.pow((x - sunX) / R(34), 2)); pk.push({ x, h: lerp(o.hMin, o.hMax, Math.pow(hash(i, o.seed, 5), 0.75)) * f * dip, s: o.slope * (0.75 + 0.6 * hash(i, o.seed, 7)), z: hash(i, o.seed, 9) }); x += R(o.gap) * (0.5 + hash(i, o.seed, 11)); }
  const hz = R(o.haze), snow = o.snow ? o.snow * f : 1e9;
  for (let x = 0; x < w; x++) {
    let best = -1, P = pk[0]; for (const q of pk) { const v = q.h - Math.abs(x - q.x) * q.s; if (v > best) { best = v; P = q; } }
    best = Math.max(best, R(o.base)) + (fbm(x / R(6), 1.3, o.seed, 2) - 0.5) * R(2.4); const top = h - best;
    for (let y = Math.floor(top); y < h; y++) {
      const e = h - y, dp = y - (h - P.h), rx = P.x + tri(dp / R(11) + P.z * 7) * R(2.6) + dp * (P.z - 0.5) * 0.5, lit = (x - rx) * o.dir > 0; let i = lit ? 2 : 1;
      if (lit && dp > P.h * 0.42 + tri((x + P.z * 90) / R(8)) * R(3)) i = 6;
      if (e > snow + tri((x + P.z * 50) / R(4.2)) * R(3.2) + (lit ? 0 : R(4)) && y - top < (best - snow) * 0.8 + R(2)) i = lit ? 3 : 5;
      if (e < hz) { const q = stepQ((1 - e / hz) * 4, x, y, 0.4); if (q >= 4 || (q > 0 && bay(x, y) < q / 4)) i = 4; }
      m.set(x, y, i);
    }
  }
  return m;
}

// ---------- Tanne (für Waldrücken und Vordergrund) ----------
// T = { d, m, l, rim, deep, trunk }; dir −1 = Licht von links
function pine(m, cx, base, ht, wd, T, dir, seed, big) {
  const tiers = Math.max(3, Math.round(ht / (big ? ht / 7 : 4.2))), tr = Math.max(1, Math.round(wd * 0.1));
  for (let y = 0; y < Math.round(ht * 0.16); y++) for (let x = -tr; x <= tr; x++) m.set(cx + x, base - y, T.trunk);
  const b0 = base - Math.round(ht * 0.1);
  for (let y = 0; y < ht; y++) {
    const t = y / ht, Y = b0 - ht + y, zs = Math.max(4, wd * 0.24), za = big ? 0.11 / tiers : 0;
    for (let x = -Math.ceil(wd) - 1; x <= Math.ceil(wd) + 1; x++) {
      const X = cx + x, ph = (Math.max(0, t + za * tri(X / zs)) * tiers) % 1, hw = wd * (0.06 + 0.94 * Math.pow(t, 0.9)) * (0.42 + 0.58 * ph) + 0.4, rag = (hash(X, Y, seed) - 0.5) * (big ? 2.2 : 0.9); if (Math.abs(x) > hw + rag) continue;
      const s = x * dir / hw; let i = T.m;   /* s > 0 = Lichtseite */
      if (s < -0.25) i = T.d; else if (s > 0.3 && (ph > 0.45 || hash(X, Y, seed + 1) < 0.35)) i = T.l;
      if (big) {
        if (ph < 0.16 && s < 0.5 && t > 0.12) i = T.deep; else if (s < -0.55 && hash(X >> 1, Y, seed + 2) < 0.5) i = T.deep;
        if (s > 0.62 && ph > 0.55 && Math.abs(x) > hw + rag - 2.2) i = T.rim; else if (s > 0.1 && s < 0.6 && hash(X, Y >> 1, seed + 3) < 0.16) i = T.l;
      } else if (s > 0.55 && ph > 0.7) i = T.rim || T.l;
      m.set(X, Y, i);
    }
  }
}

// ---------- Waldrücken mit Sternwarte ----------
// Reihe r (0 hinten … 3 vorn): dunkel 1+3r, mittel 2+3r, hell 3+3r · 13 Wand, 14 Wand dunkel, 15 Kuppel, 16 Kuppel hell, 17 Spalt, 18 Fenster, 19 Mast, 20 Wand hell, 21 Kuppel dunkel
function buildRidge(L, dir) {
  const R = L.R, f = L.f, w = L.W + Math.ceil(L.P * 0.38) + 2, h = R(66), m = new IndexMap(w, h), xo = Math.round(w * L.obsX), top = new Float32Array(w), flatW = R(9);
  const gy0 = h - R(18) - R(11) * fbm(xo / R(46), 1.7, 41, 3) - R(L.portrait ? 14 : 24);
  for (let x = 0; x < w; x++) { let y = h - R(18) - R(11) * fbm(x / R(46), 1.7, 41, 3) - R(L.portrait ? 14 : 24) * Math.exp(-Math.pow((x - xo) / R(36), 2)); if (Math.abs(x - xo) < flatW) y = Math.min(y, gy0 + R(0.6)); top[x] = y; }
  { const kw = R(11), gk = Math.round(gy0) + R(1.2); for (let x = xo - kw - R(22); x <= xo + kw + R(22); x++) { const dx = Math.max(0, Math.abs(x - xo) - kw), y0 = gk + Math.round(dx * dx * 0.5 / R(9) + dx * 0.25); for (let y = y0; y < h; y++) m.set(x, y, y === y0 || (y === y0 + 1 && hash(x, 3, 87) < 0.5) ? 2 : 1); } }   /* Kuppe, auf der die Sternwarte steht */
  for (let r = 0; r < 4; r++) {
    const T = { d: 1 + 3 * r, m: 2 + 3 * r, l: 3 + 3 * r, trunk: 1 + 3 * r }, off = R(2 + r * 5.2);
    for (let x = 0; x < w; x++) for (let y = Math.floor(top[x] + off + R(1.5)); y < h; y++) m.set(x, y, hash(x >> 1, y >> 1, 13 + r) < 0.2 ? T.m : T.d);
    for (let x = -R(2) + Math.round(hash(r, 3, 61) * R(3)), i = 0; x < w + R(3); i++) {
      const ht = R((5.2 + 3.6 * hash(i, r, 62)) * (0.86 + 0.1 * r)), cxp = clamp(x, 0, w - 1), near = Math.abs(x - xo) < R(14);
      pine(m, x, Math.round(top[cxp] + off + R(1.8) + (near ? R(1.6) + Math.abs(x - xo) * 0.5 : 0)), near ? Math.round(ht * 0.8) : ht, ht * (0.3 + 0.08 * hash(i, r, 63)), T, dir, 64 + r, false);
      x += Math.max(2, Math.round(R(1.7 + 1.5 * hash(i, r, 65))));
    }
  }
  { const hz = R(9); for (let x = 0; x < w; x++) for (let y = h - hz; y < h; y++) { const q = stepQ((y - (h - hz)) / hz * 4.6 + (fbm(x / R(20), 3.1, 85, 2) - 0.5) * 2, x, y, 0.5); if (q >= 4 || (q > 0 && bay(x, y) < q / 4)) m.set(x, y, 22); } }
  // Sternwarte (etwas größer als der Rest)
  const fo = f * 1.2, gy = Math.round(gy0) + R(1.2), X = v => xo + Math.round(v * fo), Yy = v => gy - Math.round(v * fo), rect = (a, b, ww, hh, i) => m.rect(X(a), Yy(b + hh), Math.max(1, Math.round(ww * fo)), Math.max(1, Math.round(hh * fo)), i);
  rect(-13, 0, 5.4, 4.6, 14); rect(-13.5, 4.6, 6.4, 0.7, 20); rect(-11.6, 1.6, 1.6, 1.8, 18);                                   /* Anbau */
  rect(-9, 0, 18, 1.1, 14); rect(-8, 1.1, 16, 8, 13); rect(3, 1.1, 5, 8, 14); rect(-8, 1.1, 0.6, 8, 20);                         /* Sockel, Wand, Schattenseite */
  { const cx = X(-0.4), cy = Yy(9.6), rr = 8 * fo, e1 = Math.max(1, Math.round(fo * 0.45)); for (let y = -Math.ceil(rr); y <= 0; y++) for (let x = -Math.ceil(rr); x <= Math.ceil(rr); x++) { const d = Math.hypot(x, y); if (d > rr) continue; const li = (x * 0.62 * dir + y * -0.78) / rr + (d / rr) * 0.25; m.set(cx + x, cy + y, li > 0.62 ? 16 : li < 0.12 ? 21 : 15); }
    const s0 = Math.round(1.2 * fo), s1 = Math.round(3.4 * fo); for (let y = -Math.ceil(rr) - e1; y <= 0; y++) for (let x = s0 - e1; x < s1 + e1; x++) if (Math.hypot(x, y) <= rr + e1) m.set(cx + x, cy + y, x < s0 || x >= s1 || Math.hypot(x, y) > rr ? 16 : 17); }
  rect(-8.7, 9.1, 17.4, 0.9, 20); rect(-8.7, 8.5, 17.4, 0.6, 14);                                                               /* Gesims */
  for (const wx of [-6, -2]) { rect(wx - 0.3, 2.9, 2.6, 4, 14); rect(wx, 3.2, 2, 3.4, 18); m.rect(X(wx + 1), Yy(6.6), 1, Math.round(3.4 * fo), 14); m.rect(X(wx), Yy(5), Math.round(2 * fo), 1, 14); }
  rect(4.2, 1.1, 2.4, 5.2, 17); rect(4.5, 5, 1.8, 1, 18); rect(3.4, 0, 4, 0.5, 20);                                              /* Tür mit Oberlicht, Stufe */
  rect(9.6, 0, 0.8, 18.5, 19); rect(8.5, 12, 3, 0.6, 19); rect(8.8, 8.2, 2.4, 0.6, 19); rect(9.2, 15.2, 1.6, 0.5, 19);           /* Mast */
  return { m, w, h, beacon: { x: X(10), y: Yy(19.6) } };
}

// ---------- Nebel: dünne Schwaden (Maske, in x kachelbar) ----------
function buildFog(L, seed, hh, o) {
  const TW = 512, h = L.R(hh), c = cv(TW, h), g = c.getContext('2d'), im = g.createImageData(TW, h), D = im.data, sy = L.f * o.sy, lv = o.lv || 3;
  for (let y = 0; y < h; y++) { const pr = o.profile(y / (h - 1)); for (let x = 0; x < TW; x++) {
    const n = fbm(x / 128, y / sy, seed, 3, 4) * 0.8 + fbm(x / 32 + 3, y / (sy * 0.6), seed + 5, 2, 16) * 0.2;
    const a = clamp(stepQ(smooth((n - o.thr) * o.gain) * pr * lv, x, y, 0.45) / lv, 0, 1), j = (y * TW + x) * 4; D[j] = D[j + 1] = D[j + 2] = 255; D[j + 3] = a * 255;
  } }
  g.putImageData(im, 0, 0); return c;
}

// ---------- Tal: Foto der Spielstadt, oben in Dunst ----------
const imgs = {};
function loadImg(k) { return imgs[k] || (imgs[k] = new Promise((res, rej) => { const i = new Image(); i.onload = () => { imgsOk[k] = 1; (i.decode ? i.decode().then(() => res(i), () => res(i)) : res(i)); }; i.onerror = () => rej(new Error('Titelbild fehlt: ' + k)); i.src = IMG[k] + '?v=' + VER; })); }
function compValley(L, img, p) {
  const R = L.R, EXT = R(13), Wv = Math.min(IMG_W, L.W + Math.ceil(L.P * 0.62) + 2), Hv = Math.min(IMG_H - L.imgTop + EXT, L.crestC + R(10) - L.vy + EXT), c = cv(Wv, Hv), g = c.getContext('2d');
  g.imageSmoothingEnabled = false; g.drawImage(img, Math.round(IMG_CX - Wv / 2), L.imgTop - EXT, Wv, Hv, 0, 0, Wv, Hv);
  const hzH = Math.min(Hv, EXT + R(30)), hz = cv(Wv, hzH), hg = hz.getContext('2d'), im = hg.createImageData(Wv, hzH), D = im.data, hc = p.haze;
  for (let y = 0; y < hzH; y++) for (let x = 0; x < Wv; x++) { const t = 1 - y / hzH, a = stepQ((t * t * 0.42 + t * 0.06) * 8, x, y, 0.4) / 8, j = (y * Wv + x) * 4; D[j] = hc[0]; D[j + 1] = hc[1]; D[j + 2] = hc[2]; D[j + 3] = clamp(a, 0, 1) * 255; }
  hg.putImageData(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.drawImage(hz, 0, 0); g.globalCompositeOperation = 'source-over';
  return { c, EXT, Wv, Hv };
}
// Baumgürtel am hinteren Talrand (deckt die Naht zum Waldrücken): hinten 1–3, vorn 4–6
function buildBelt(L) {
  const R = L.R, w = L.W + Math.ceil(L.P * 0.62) + 2, h = R(22), m = new IndexMap(w, h);
  for (let r = 0; r < 2; r++) { const T = { d: 1 + 3 * r, m: 2 + 3 * r, l: 3 + 3 * r, trunk: 1 + 3 * r }, base = x => Math.round(h - R(r ? 3.5 : 7.5) - R(2.4) * fbm(x / R(30), 4.4 + r, 71, 2));
    for (let x = 0; x < w; x++) { const b = base(x), lo = b + Math.round(R(0.3) + R(4.2) * Math.pow(fbm(x / R(3), 1.1 + r, 73, 2), 1.5)); for (let y = b - R(1.8) - Math.round(R(1.4) * hash(x >> 1, r, 72)); y < lo; y++) m.set(x, y, hash(x >> 1, y >> 1, 74) < 0.25 ? T.m : T.d); }
    for (let x = -R(2), i = 0; x < w + R(4); i++) { const ht = R((r ? 8 : 6) + 5 * hash(i, r, 75)); if (hash(i, r, 76) < 0.8) pine(m, x, base(clamp(x, 0, w - 1)), ht, ht * (0.27 + 0.07 * hash(i, r, 77)), T, -1, 78 + r, false); x += Math.max(3, R(2 + 2.8 * hash(i, r, 79))); } }
  return m;
}

// ---------- Fahrzeuge (Iso-Quader, fein gerastert), Leute, Geist ----------
function boxCar(alongX, front, night, o) {
  const s = 4, hx = alongX ? o.len : o.wid, hyy = alongX ? o.wid : o.len, Z1 = o.Z, w = 26 * s, h = 20 * s, ax = 13, ay = 13, c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), D = im.data;
  const body = o.body, stripe = o.stripe || body, glass = night ? [255, 226, 140] : [104, 168, 190], dark = [40, 34, 34], roof = o.roof;
  const put = (x, y, col, k, emi) => { const j = (y * w + x) * 4, n = night && !emi ? [0.34 * k, 0.4 * k, 0.6 * k] : [k, k, k]; D[j] = clamp(col[0] * n[0], 0, 255); D[j + 1] = clamp(col[1] * n[1], 0, 255); D[j + 2] = clamp(col[2] * n[2], 0, 255); D[j + 3] = 255; };
  const side = (a, half, Z, k, x, y) => { const z = Z / Z1, wh = Math.abs(Math.abs(a) - half * 0.6);
    if (z < 0.1) { if (wh < 1.0) put(x, y, dark, 1); return; }
    if (z < 0.3 && wh < 1.2) return put(x, y, Math.hypot(wh, (z - 0.1) * Z1) < 0.45 ? [150, 150, 150] : dark, 1);
    if (o.bus ? (z > 0.55 && z < 0.87 && Math.abs(a) < half - 0.5 && ((a + half) % 2.2) > 0.5) : (z > 0.56 && z < 0.9 && Math.abs(a) < half * 0.62 && Math.abs(a - 0.2) > 0.16)) return put(x, y, glass, night ? 1 : k, night);
    if (!o.bus && z > 0.56 && Math.abs(a) > half * 0.7) return;   /* Auto: Haube und Heck sind niedriger */
    if (z > 0.33 && z < 0.5) return put(x, y, stripe, k);
    put(x, y, body, z > 0.5 && z < 0.56 ? k * 0.86 : k); };
  const end = (a, half, Z, k, x, y) => { const z = Z / Z1; if (z < 0.1) return; if (!o.bus && z > 0.56) return;
    if (front) { if (o.bus && z > 0.54 && z < 0.87 && Math.abs(a) < half - 0.3) return put(x, y, glass, night ? 0.9 : k * 1.1, night); if (z > 0.17 && z < 0.37 && Math.abs(a) > half - 1.1) return put(x, y, [255, 248, 200], 1, true); if (o.bus && z > 0.88) return put(x, y, [255, 190, 70], 1, true); }
    else { if (o.bus && z > 0.6 && z < 0.85 && Math.abs(a) < half - 0.6) return put(x, y, glass, night ? 0.7 : k, night); if (z > 0.19 && z < 0.39 && Math.abs(a) > half - 1) return put(x, y, [255, 70, 60], 1, true); }
    if (z > 0.33 && z < 0.5) return put(x, y, stripe, k);
    put(x, y, body, k); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = (x + 0.5) / s - ax, sy = (y + 0.5) / s - ay, t = 2 * (sy + Z1), X = (t + sx) / 2, Y = (t - sx) / 2;
    if (!o.bus) { const cabL = o.len * 0.62, tc = 2 * (sy + Z1), Xc = (tc + sx) / 2, Yc = (tc - sx) / 2, al = alongX ? Xc : Yc, ac = alongX ? Yc : Xc; if (Math.abs(al) <= cabL && Math.abs(ac) <= o.wid) { put(x, y, Math.min(cabL - Math.abs(al), o.wid - Math.abs(ac)) < 0.35 ? roof.map(v => v * 0.82) : roof, 1); continue; }
      const th = 2 * (sy + Z1 * 0.56), Xh = (th + sx) / 2, Yh = (th - sx) / 2; if (Math.abs(Xh) <= hx && Math.abs(Yh) <= hyy && Math.abs(alongX ? Xh : Yh) > cabL) { put(x, y, body, 1.06); continue; } }
    else if (Math.abs(X) <= hx && Math.abs(Y) <= hyy) { const e = Math.min(hx - Math.abs(X), hyy - Math.abs(Y)), al = alongX ? X : Y; put(x, y, e < 0.45 ? [214, 196, 160] : (Math.abs(alongX ? Y : X) < 0.9 && Math.abs(Math.abs(al) - 2.6) < 0.9 ? [200, 190, 170] : roof), 1); continue; }
    const Xa = sx + hyy, Za = (Xa + hyy) / 2 - sy;
    if (Math.abs(Xa) <= hx && Za >= 0 && Za <= Z1) { alongX ? side(Xa, hx, Za, 0.86, x, y) : end(Xa, hx, Za, 0.86, x, y); continue; }
    const Yb = hx - sx, Zb = (hx + Yb) / 2 - sy;
    if (Math.abs(Yb) <= hyy && Zb >= 0 && Zb <= Z1) { alongX ? end(Yb, hyy, Zb, 0.7, x, y) : side(Yb, hyy, Zb, 0.7, x, y); }
  }
  g.putImageData(im, 0, 0); return { c, ax: ax * s, ay: ay * s };
}
const BUS = { bus: 1, len: 5.6, wid: 2.3, Z: 5.4, body: [244, 226, 184], stripe: [232, 112, 56], roof: [255, 246, 220] }, CARS = [{ len: 3.5, wid: 1.75, Z: 2.9, body: [196, 64, 56], roof: [226, 96, 84] }, { len: 3.5, wid: 1.75, Z: 2.9, body: [70, 120, 168], roof: [104, 152, 196] }, { len: 3.7, wid: 1.8, Z: 3, body: [226, 190, 96], roof: [246, 216, 132] }];
function carSet(o) { const r = {}; for (const ax of [1, 0]) for (const fr of [1, 0]) r[ax + '' + fr] = { d: boxCar(!!ax, !!fr, false, o), n: boxCar(!!ax, !!fr, true, o) }; return r; }
function ghostSprite(blink) {
  const w = 26, h = 32, c = cv(w, h), g = c.getContext('2d'), P = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); }, ins = (x, y) => { const dx = x - 12.5; if (y < 13) return Math.hypot(dx, (y - 13) * 1.02) < 12.2; if (y > 29.5) return false; return Math.abs(dx) < 12.2 && y < 26.5 + 3 * Math.abs(Math.sin((x + 0.5) * 0.74)); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!ins(x, y)) continue; const edge = !ins(x - 1, y) || !ins(x + 1, y) || !ins(x, y - 1) || !ins(x, y + 1); P(x, y, edge ? '#8aa0d8' : x > 17 && y > 6 ? '#dfe8fb' : '#f4f8ff'); }
  for (const ex of [7, 15]) { if (blink) { g.fillStyle = '#2a2a4a'; g.fillRect(ex, 13, 4, 1); } else { g.fillStyle = '#2a2a4a'; g.fillRect(ex, 10, 3, 5); g.fillRect(ex + 1, 9, 1, 7); g.fillStyle = '#fff'; g.fillRect(ex, 10, 1, 2); } }
  g.fillStyle = '#ffb0c8'; g.fillRect(11, 17, 3, 2); g.fillRect(4, 16, 2, 1); g.fillRect(20, 16, 2, 1);
  return c;
}

// ---------- Vordergrund ----------
// 1 Hügel, 2 Hügel hell, 3 Lichtkante, 4 Gras hell, 5 Rinde, 6 Rinde Licht, 7 Laub dunkel, 8 Laub mittel, 9 Laub hell, 10 Laub Kante, 11 Holz, 12 Holz hell, 13 Blume A, 14 Blume B, 15 Lampe, 16 tiefer Schatten
function buildFg(L) {
  const f = L.g, R = v => Math.round(v * f), w = L.W + Math.ceil(L.P * 1.25) + 2, up = R(92), h = (L.H - L.crestE) + up + 8, m = new IndexMap(w, h), crest = new Float32Array(w), sag = L.crestC - L.crestE;   /* f = Maßstab des Vordergrunds (näher = größer) */
  const oakX = Math.round(L.P * 0.625 + L.W * (L.portrait ? 0.15 : 0.085)), x0 = w * 0.2, x1 = w * 0.86;
  for (let x = 0; x < w; x++) crest[x] = up + sag * (0.5 - 0.5 * Math.cos(clamp((x - x0) / (x1 - x0), 0, 1) * 6.2832)) + R(3) * Math.sin(x * 0.021 / f * 2.5 + 1) + R(1.6) * Math.sin(x * 0.053 / f * 2.5 + 2) - R(5) * Math.exp(-Math.pow((x - oakX) / R(50), 2)) - R(4) * Math.exp(-Math.pow((w - x) / R(60), 2));
  for (let x = 0; x < w; x++) {
    const cy = Math.floor(crest[x]), cl = fbm(x / R(7), 2.2, 31, 2), tall = hash(x, 5, 31) < 0.075 ? R(2.5 + 3.5 * hash(x, 6, 31)) : 0, bl = Math.round(R(0.8) + R(3.4) * cl * (0.35 + 0.65 * hash(x, 1, 31)) + tall), band = R(1.6) + R(1.4) * fbm(x / R(14), 5.5, 36, 2);
    for (let y = cy - bl; y < h; y++) {
      const d = y - cy; let i = 1;
      if (d < 0) i = (y - (cy - bl) < Math.max(1, R(0.5)) && (tall ? hash(x, 2, 31) < 0.85 : hash(x, 2, 31) < 0.4)) ? 3 : 4;
      else if (d < Math.max(1, R(0.5))) i = hash(x, 3, 31) < 0.3 ? 3 : 4;
      else if (d < band) i = hash(x, y >> 1, 33) < 0.5 ? 4 : 2;
      else if (d < R(9) && hash(x, y >> 2, 33) < 0.2 * (1 - d / R(9))) i = 4;
      else if (d < R(26) && hash(x >> 1, Math.floor(y / 3), 35) < 0.05 * (1 - d / R(26))) i = 2;
      m.set(x, y, i);
    }
  }
  const gy = x => Math.floor(crest[clamp(x | 0, 0, w - 1)]);
  // Blumen (auf Stielen an der Kante) und Laub im Gras
  for (let k = 0; k < Math.round(w / R(5)); k++) {
    const x = Math.floor(hash(k, 1, 51) * w), i = hash(k, 3, 51) < 0.5 ? 13 : 14, onEdge = hash(k, 4, 51) < 0.45, y = gy(x) + (onEdge ? -R(1.2 + 2.6 * hash(k, 2, 51)) : R(1.5 + 9 * hash(k, 2, 51)));
    if (onEdge) for (let yy = y; yy <= gy(x); yy++) m.set(x, yy, 4);
    m.set(x, y, 15); m.set(x - 1, y, i); m.set(x + 1, y, i); m.set(x, y - 1, i); m.set(x, y + 1, i); if (hash(k, 5, 51) < 0.4) { m.set(x - 1, y - 1, i); m.set(x + 1, y - 1, i); }
  }
  for (let k = 0; k < Math.round(w / R(4)); k++) { const x = Math.floor(hash(k, 1, 53) * w), y = gy(x) + R(2 + 16 * hash(k, 2, 53) * hash(k, 4, 53)); m.set(x, y, 10); m.set(x + 1, y, hash(k, 3, 53) < 0.5 ? 10 : 3); }
  { const n = Math.round(w / R(L.portrait ? 7 : 16)), deep = L.portrait ? 24 : 7;
    for (let k = 0; k < n; k++) { const x = Math.floor(hash(k, 1, 57) * w), y = gy(x) + R(3 + deep * Math.pow(hash(k, 2, 57), 1.6)), hh = R(2.6 + 3.4 * hash(k, 3, 57)), nb = 4 + Math.floor(hash(k, 4, 57) * 4);
      for (let b = 0; b < nb; b++) { const an = (b / (nb - 1) - 0.5) * 1.5, bh = hh * (0.6 + 0.4 * hash(k, b, 58)); for (let q = 0; q < bh; q++) m.set(x + Math.round(Math.sin(an) * q * (0.35 + q / bh * 0.5)), y - q, q > bh - Math.max(1, R(0.5)) && hash(k, b, 59) < 0.5 ? 3 : q > bh * 0.5 ? 4 : 2); }
      if (hash(k, 5, 57) < 0.45) { const fx = x + R(1.2) * (hash(k, 6, 57) < 0.5 ? -1 : 1), fy = y - hh - 1, i = hash(k, 7, 57) < 0.5 ? 13 : 14, r = Math.max(1, R(0.55)); for (let q = 0; q < hh; q++) m.set(fx, y - q, 4); for (let a = -r - 1; a <= r + 1; a++) for (let b = -r - 1; b <= r + 1; b++) if (Math.abs(a) + Math.abs(b) <= r + 1 && (a === 0 || b === 0 || Math.abs(a) + Math.abs(b) <= r)) m.set(fx + a, fy + b, a === 0 && b === 0 ? 15 : i); } } }
  // Zaun (rechts der Mitte)
  const fx0 = Math.round(w * (L.portrait ? 0.46 : 0.57)), fx1 = Math.round(w * (L.portrait ? 0.72 : 0.76)), sp = R(10), pw = Math.max(2, R(1.5)), rt = Math.max(2, R(0.9));
  for (let x = fx0; x <= fx1; x++) { const q = (x - fx0) % sp, k = Math.floor((x - fx0) / sp), cy = gy(x), lean = Math.round((hash(k, 1, 55) - 0.5) * R(1.2));
    if (q >= pw) for (const rh of [6.2, 3.1]) { const y0 = cy - R(rh) + Math.round((q / sp - 0.5) * lean * 2); if (rh > 4 && k === 5 && q > sp * 0.6) continue; for (let t = 0; t < rt; t++) m.set(x, y0 + t, t === 0 ? 12 : 11); } }
  for (let x = fx0; x <= fx1; x += sp) { const cy = gy(x), ph = R(8.6 + 1.2 * hash(x, 2, 55)); for (let a = 0; a < pw; a++) for (let y = cy - ph + (a === 0 || a === pw - 1 ? 1 : 0); y < cy + 2; y++) m.set(x + a, y, a === 0 ? 12 : 11); }
  // Laterne
  const lx = Math.round(w * 0.8), ly = gy(lx), pwL = Math.max(3, R(1.3)), hd = R(5.2), hwL = R(2.3), pt = ly - R(22), lcx = lx + (pwL >> 1);
  m.rect(lx, pt, pwL, R(22) + 2, 11); m.rect(lx, pt, 1, R(22), 12);
  for (const [yy, ex, hh] of [[0, 1.3, 1.4], [1.4, 0.7, 1.2], [8, 0.5, 0.7], [20.6, 0.6, 0.6]]) { m.rect(lx - R(ex), ly - R(yy + hh), pwL + 2 * R(ex), R(hh) + (yy ? 0 : 2), 11); m.rect(lx - R(ex), ly - R(yy + hh), pwL + 2 * R(ex), 1, 12); }
  const gb = pt - R(1); m.rect(lcx - hwL - 1, gb, 2 * hwL + 3, R(1), 11); m.rect(lcx - hwL - 1, gb, 2 * hwL + 3, 1, 12);
  for (let y = 0; y < hd; y++) { const ww = Math.round(hwL * (0.72 + 0.28 * (1 - y / hd))); for (let x = -ww; x <= ww; x++) m.set(lcx + x, gb - hd + y, Math.abs(x) >= ww - (R(0.4) > 1 ? 1 : 0) || Math.abs(x) < Math.max(1, R(0.3)) ? 11 : 15); }
  { const rh = R(2.6), rw = hwL + R(1.2); for (let y = 0; y < rh; y++) { const ww = Math.max(1, Math.round(rw * Math.pow((y + 1) / rh, 0.8))); for (let x = -ww; x <= ww; x++) m.set(lcx + x, gb - hd - rh + y, y === rh - 1 ? 11 : x < -ww * 0.2 ? 12 : 11); } m.rect(lcx - 1, gb - hd - rh - R(1.2), 3, R(1.2), 11); m.set(lcx, gb - hd - rh - R(1.2) - 1, 12); }
  // Tannen rechts
  const PT = { d: 7, m: 8, l: 9, rim: 10, deep: 16, trunk: 5 };
  for (const [px, ph] of [[0.855, 30], [0.9, L.portrait ? 44 : 50], [0.965, L.portrait ? 60 : 66]]) { const X = Math.round(w * px); pine(m, X, gy(X) + R(2), R(ph), R(ph * 0.27), PT, -1, 40 + ph, true); }
  // Eiche links
  const ob = gy(oakX) + R(3), th = R(36);
  for (let y = 0; y < th + R(6); y++) { const t = y / th, hw = (3.6 + (y < R(7) ? (R(7) - y) / f * 0.75 : 0) + (t > 0.75 ? (t - 0.75) * 8 : 0)) * f, lean = Math.round(Math.sin(t * 2.2) * 2.5 * f);
    for (let x = -Math.round(hw); x <= Math.round(hw); x++) { const X = oakX + x + lean, Y = ob - y, s = x / hw; m.set(X, Y, s > 0.74 ? 6 : s < -0.6 || hash(X >> 1, Math.floor(Y / 5), 45) < 0.34 ? 16 : (s > 0.45 && hash(X, Math.floor(Y / 3), 46) < 0.3 ? 6 : 5)); } }
  for (const [dx, dy, len, an] of [[2, 30, 20, -2.5], [1, 33, 18, -0.75]]) for (let q = 0; q < R(len); q++) { const X = oakX + R(dx) + Math.cos(an) * q, Y = ob - R(dy) + Math.sin(an) * q - q * q * 0.004, r = Math.max(1, R(1.9) * (1 - q / R(len) * 0.6)); for (let a = -r; a <= r; a++) m.set(X, Y + a, a < -r * 0.4 ? 5 : 16); }
  const tx0 = oakX + R(2), ty0 = ob - th - R(6), bl = [[-16, -6, 16], [7, -14, 18], [25, -3, 14], [-5, -27, 15], [15, -29, 13], [-27, 5, 10], [34, 8, 9], [-2, 0, 14], [14, 4, 12]];
  for (let y = -R(48); y <= R(24); y++) for (let x = -R(42); x <= R(48); x++) {
    const X = tx0 + x, Y = ty0 + y, xs = x / f, ys = y / f; let best = 1e9, bi = null; for (const b of bl) { const d = Math.hypot(xs - b[0], (ys - b[1]) * 1.12) - b[2]; if (d < best) { best = d; bi = b; } }
    const rag = (hash(X >> 1, Y >> 1, 47) - 0.5) * 1.5 + (fbm(X / R(2.6), Y / R(2.2), 48, 2) - 0.5) * 4.2; if (best > rag - 1) continue;
    const dl = ((xs - bi[0]) * -0.62 + (ys - bi[1]) * -0.78) / bi[2], li = dl + (dl > 0.15 ? clamp(1 + best / 4.5, 0, 1) * 0.5 : 0) + (hash(Math.floor(X / 3), Y >> 1, 49) - 0.5) * 0.22 + (fbm(X / R(5), Y / R(3.4), 50, 2) - 0.5) * 0.9 - (ys + 12) / 60;
    m.set(X, Y, best > rag - 1.9 && li > 0.05 ? 10 : li > 0.6 ? 9 : li > 0 ? 8 : li > -0.62 ? 7 : 16);
  }
  let cmax = 0; for (let x = 0; x < w; x++) cmax = Math.max(cmax, crest[x]);
  return { cut: Math.min(h, Math.ceil(cmax) + R(34)), m, w, h, up, crest, oakX, ob, lamp: { x: lcx, y: gb - (hd >> 1) }, leaves: { x: tx0, y: ty0 } };
}

// ---------- Aufbau: erst die Tageszeit des Starts, die anderen danach im Hintergrund ----------
const T = MH.titleHD = { hd: true, ready: false, L: null, lay: {}, force: null, camX: 0, have: {}, lag: 0, times: [], tok: 0, fail: {} };
const lightDir = k => (k === 'dawn' || k === 'night' ? 1 : -1);
function buildPhase(L, lay, M, k, img) {
  const p = PH[k], W = L.W, sunX = p.orb && p.orb.kind === 'sun' ? Math.round(W * p.orb.x) : null, dir = lightDir(k);
  const mtn = o => { const id = o.seed + ':' + dir + ':' + (o.far ? sunX : ''); return M.mt[id] || (M.mt[id] = buildMtn(L, Object.assign({ dir, sunX: o.far ? sunX : null }, o))); };
  const FAR = { far: 1, seed: 21, par: 0.12, hMin: 30, hMax: 60, gap: 34, slope: 0.66, snow: 38, base: 10, haze: 10 }, MID = { seed: 77, par: 0.22, hMin: 16, hMax: 36, gap: 26, slope: 0.52, snow: 0, base: 8, haze: 8 };
  lay.sky[k] = buildSky(L, p);
  lay.cloud[k] = M.cl.colorize(p.cloud.concat([P4(mix(hex(p.cloud[1]), hex(p.cloud[2]), 0.5))]));
  { const c = hex(p.far[1]), l = hex(p.far[2]), sn = hex(p.far[3]), m = mtn(FAR); lay.far[k] = m.colorize([null, p.far[1], p.far[2], p.far[3], p.far[4], P4(mix(c, sn, 0.42)), P4(mix(l, c, 0.45))]); lay.farH = m.h; }
  { const m = mtn(MID); lay.mid[k] = m.colorize([null, p.mid[1], p.mid[2], p.mid[2], p.mid[3], p.mid[1], P4(mix(hex(p.mid[2]), hex(p.mid[1]), 0.5))]); lay.midH = m.h; }
  const rd = M.rdg[dir] || (M.rdg[dir] = buildRidge(L, dir)), q = p.ridge.map(c => c && hex(c)), hz = p.haze, pal = [null];
  for (let r = 0; r < 4; r++) { const a = [0.46, 0.3, 0.15, 0][r]; pal.push(P4(mix(q[3], hz, a)), P4(mix(q[1], hz, a)), P4(mix(q[2], hz, a * 0.8))); }
  lay.ridge[k] = rd.m.colorize(pal.concat([p.ridge[4], p.ridge[5], p.ridge[6], p.ridge[7], p.ridge[8], p.ridge[9], p.ridge[10], P4(mix(q[4], [255, 255, 255], 0.3)), P4(mix(q[6], q[8], 0.45)), P4(mix(hz, q[1], 0.25))])); lay.ridgeH = rd.h; lay.beacon = rd.beacon;
  { const gr = hex(p.fg[k === 'day' ? 2 : 1]), b = a => P4(mix(mix(q[a], gr, 0.35), hz, 0.2)), fr = a => P4(mix(q[a], gr, 0.5)); lay.belt[k] = M.belt.colorize([null, b(3), b(1), b(2), fr(3), fr(1), fr(2)]); }
  { const full = M.fg.m.colorize(p.fg), c = cv(M.fg.w, M.fg.cut); c.getContext('2d').drawImage(full, 0, 0); lay.fg[k] = c; }   /* darunter ist der Hügel einfarbig → wird als Fläche gefüllt (schneller) */
  lay.fogA[k] = tint(M.fogA, p.fog); lay.fogB[k] = tint(M.fogB, p.fog); lay.fogC[k] = tint(M.fogC, p.fog);
  const v = compValley(L, img, p); lay.valley[k] = v.c; lay.vEXT = v.EXT; lay.vW = v.Wv; lay.vH = v.Hv;
  T.have[k] = true;
}
T.build = async function (W, H, onStep) {
  T.ready = false; T.have = {}; T.lag = 0; T.last = null; T.first = null; const tok = ++T.tok, L = layout(W, H), R = L.R, lay = { sky: {}, cloud: {}, far: {}, mid: {}, ridge: {}, belt: {}, fg: {}, fogA: {}, fogB: {}, fogC: {}, valley: {} }, t0 = performance.now(), times = T.times = [], step = async s => { times.push(s + ':' + Math.round(performance.now() - t0)); if (onStep) onStep(s); await tick(); };
  const O = MH.title, f0 = T.force || (O && O.force), first = SEQ.includes(f0) ? f0 : MH.phaseAt(MH.stage.t || 0).a, pre = loadImg(first); pre.catch(() => { });
  const M = { mt: {}, rdg: {} }; M.cl = buildClouds(L); lay.cloudW = M.cl.w; await step(0.15);
  M.fg = buildFg(L); lay.fgI = M.fg; await step(0.45);
  const bell = t => Math.sin(Math.PI * t); M.fogA = buildFog(L, 3, 20, { sy: 5.5, thr: 0.4, gain: 4, profile: bell }); M.fogB = buildFog(L, 8, 14, { sy: 3.6, thr: 0.5, gain: 5, profile: bell, lv: 2 }); M.fogC = buildFog(L, 5, 26, { sy: 6, thr: 0.38, gain: 3.4, profile: t => smooth(t * 1.7) * (1 - smooth((t - 0.8) * 5) * 0.4) });
  M.belt = buildBelt(L); await step(0.6);
  let im = null; try { im = await pre; } catch (e) { console.warn(e && e.message); for (const k of SEQ) { if (im) break; try { im = await loadImg(k); T.first = k; } catch (e2) { /* nächste */ } } }
  if (tok !== T.tok) return; const fk = im && T.first && !imgsOk[first] ? T.first : first;
  if (im) buildPhase(L, lay, M, fk, im); else { const e = cv(8, 8); buildPhase(L, lay, M, fk, e); lay.valley = null; }
  await step(0.85);
  lay.gLamp = glow(Math.round(19 * L.g), '#ffc860', 1.5); lay.gFly = glow(R(3), '#e8ff8a', 1.2); lay.gBeacon = glow(R(9), '#fff2c0', 1.3); lay.gHead = glow(22, '#ffe9a0', 1.3); lay.gRed = glow(8, '#ff5a4a', 1.2);
  { const bw = R(70), bh = R(21) | 1, c = lay.beam = cv(bw, bh), g = c.getContext('2d'), imd = g.createImageData(bw, bh), D = imd.data, mid = bh >> 1; for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const hw = 0.6 * L.f + x * 0.14, d = Math.abs(y - mid) / hw; if (d > 1) continue; const a = stepQ((1 - x / bw) * (1 - d * d) * 0.6 * 5, x, y, 0.4) / 5, j = (y * bw + x) * 4; D[j] = 255; D[j + 1] = 244; D[j + 2] = 200; D[j + 3] = a * 255; } g.putImageData(imd, 0, 0); }
  const Rn = (i, s) => hash(i, s, 91);
  lay.stars = []; for (let i = 0; i < Math.round(W * L.hy / (190 * L.f)); i++) lay.stars.push({ x: Math.floor(Rn(i, 1) * W), y: Math.floor(Math.pow(Rn(i, 2), 1.5) * (L.hy - R(26))), p: Rn(i, 3) * 6.28, s: 0.6 + Rn(i, 4) * 2, b: Rn(i, 5) < 0.14 });
  lay.flies = []; for (let i = 0; i < (L.portrait ? 12 : 18); i++) lay.flies.push({ x: Rn(i, 6) * W, y: L.crestE - R(40) + Rn(i, 7) * R(56), a: 0.2 + Rn(i, 8) * 0.4, b: 0.3 + Rn(i, 9) * 0.5, p: Rn(i, 10) * 6.28, c: 0.7 + Rn(i, 11) * 1.4, r: R(6 + Rn(i, 12) * 14) });
  lay.leaf = []; for (let i = 0; i < 7; i++) lay.leaf.push({ p: Rn(i, 13) * 9, d: 7 + Rn(i, 14) * 5, sx: R(-14 + Rn(i, 15) * 44), sw: R(4 + Rn(i, 16) * 6), col: i % 2 ? '#e8a04a' : '#d86a3a' });
  lay.puffs = []; lay.tmp = cv(104, 80); lay.bus = carSet(BUS); lay.cars = CARS.map(carSet); lay.ghost = [ghostSprite(false), ghostSprite(true)];
  const pp = [['#6a4a2a', '#e8b890', '#d84a4a', '#3a4a7a'], ['#e8d070', '#f0c8a0', '#6ab0d8', '#f0f0e0'], ['#201820', '#e8c8b0', '#3a2a4a', '#201820'], ['#c8c8d0', '#e8b890', '#b04a6a', '#4a6a4a'], ['#8a3a2a', '#d8a078', '#f0c040', '#5a4a3a'], ['#3a2a1a', '#f0c8a0', '#58a868', '#2a3a5a']];
  lay.walk = [{ v: 28.04, a: 31, b: 39.6, s: 0.42 }, { v: 28.96, a: 35, b: 46, s: 0.36 }, { u: 40.96, a: 22, b: 27.8, s: 0.4 }, { v: 28.04, a: 41.2, b: 50, s: 0.47 }, { u: 40.04, a: 29.2, b: 37, s: 0.38 }, { v: 28.96, a: 27, b: 34.5, s: 0.44 }, { u: 40.04, a: 20, b: 27.6, s: 0.34 }].map((d, i) => Object.assign({ o: i * 4.7, pal: pp[i % pp.length] }, d));
  T.veh = [{ t: -5, k: 'bus', route: 0 }, { t: -11, k: 0, route: 1 }, { t: -19, k: 1, route: 2 }, { t: -30, k: 2, route: 3 }]; T.ghost = { next: 13, t: -1 }; T.shoot = { next: 9, t: -1 }; T.birds = { next: 4, t: -1 };
  T.L = L; T.lay = lay; T.M = M; await step(1);
  T.ready = true;
  // Rest im Hintergrund: Masken, dann die übrigen Tageszeiten. Fällt ein Bild aus, bleibt die geladene Tageszeit stehen.
  (async () => {
    try { const mk = await Promise.all([loadImg('A'), loadImg('B')]); if (tok !== T.tok || !lay.valley) return; const x0 = Math.round(IMG_CX - lay.vW / 2), y0 = L.imgTop - lay.vEXT;
      mk.forEach((m, i) => { const c = cv(lay.vW, lay.vH), g = c.getContext('2d'); g.drawImage(m, x0, y0, lay.vW, lay.vH, 0, 0, lay.vW, lay.vH); const d = g.getImageData(0, 0, lay.vW, lay.vH), D = d.data; for (let j = 0; j < D.length; j += 4) D[j + 3] = D[j] > 127 ? 255 : 0; g.putImageData(d, 0, 0); lay[i ? 'maskB' : 'maskA'] = c; }); } catch (e) { console.warn(e && e.message); }
    const i0 = SEQ.indexOf(fk); for (let n = 1; n < SEQ.length; n++) { const k = SEQ[(i0 + n) % SEQ.length]; await new Promise(r => setTimeout(r, 250)); if (tok !== T.tok) return; try { const img = await loadImg(k); if (tok !== T.tok) return; buildPhase(L, lay, M, k, img); } catch (e) { T.fail[k] = 1; console.warn(e && e.message); } }
  })();
};
const imgsOk = {};

// ---------- Zeichnen ----------
T.draw = function (g, t, dt, W, H) {
  const L = T.L, lay = T.lay, R = L.R, O = MH.title, f0 = T.force || (O && O.force);
  let ph = f0 && T.have[f0] ? { a: f0, b: f0, k: 0 } : MH.phaseAt(t - T.lag);
  if (!T.have[ph.a] || !T.have[ph.b]) { T.lag += dt; ph = T.last || { a: Object.keys(T.have)[0], b: Object.keys(T.have)[0], k: 0 }; } else if (!ph.k) T.last = ph;
  const A = PH[ph.a], B = PH[ph.b], k = ph.k, V = {}; for (const n of NUM) V[n] = lerp(A[n], B[n], k);
  T.phase = ph; const reduce = MH.reduceMotion;
  // Flüssig bleiben: läuft das Bild nach dem Laden 3 s lang unter 38 Bildern je Sekunde, einmal eine Stufe gröber neu aufbauen (und merken)
  { const pf = T.perf || (T.perf = { t0: 0, n: 0, last: 0 }), now = performance.now(); if (!pf.done && !document.hidden && Object.keys(T.have).length + Object.keys(T.fail).length >= SEQ.length) { if (!pf.t0 || now - pf.last > 400) { pf.t0 = now; pf.n = 0; } else if (++pf.n && now - pf.t0 > 3000) { pf.done = 1; pf.fps = pf.n * 1000 / (now - pf.t0); if (pf.fps < 38 && !MH.stage.hdBias) { MH.stage.hdBias = 1; try { localStorage.setItem('fogwick_titel_grob', '1'); } catch (e) { /* egal */ } if (MH.stage.onResize) setTimeout(MH.stage.onResize, 0); } } pf.last = now; } }
  const target = (reduce ? 0 : Math.sin(t * 0.045) * 0.62) + ((O && O.ptr) || 0) * 0.38; T.camX += (target - T.camX) * Math.min(1, dt * 2.2);
  const cam = clamp(T.camX * 0.5 + 0.5, 0, 1), off = q => -Math.round(cam * L.P * q);
  const X = (lyr, x, y, al) => { g.globalAlpha = al === undefined ? 1 : al; g.drawImage(lyr[ph.a], x, y); if (k > 0) { g.globalAlpha = (al === undefined ? 1 : al) * k; g.drawImage(lyr[ph.b], x, y); } g.globalAlpha = 1; };
  const tile = (lyr, tw, x, y, al) => { x = Math.round(x) % tw; if (x > 0) x -= tw; for (let xx = x; xx < W; xx += tw) { g.globalAlpha = al * (1 - k); g.drawImage(lyr[ph.a], xx, y); if (k > 0) { g.globalAlpha = al * k; g.drawImage(lyr[ph.b], xx, y); } } g.globalAlpha = 1; };
  const fogMul = clamp(V.fogK, 0, 1.6), f = L.f;
  const sh = T.shoot; if (sh.t < 0 && t > sh.next && V.star > 0.8) { sh.t = 0; sh.x = W * (0.15 + 0.6 * hash(Math.floor(t), 1, 5)); sh.y = R(6) + L.hy * 0.25 * hash(Math.floor(t), 2, 5); }
  // Himmel bis Waldrücken ändern sich nur ein paar Mal je Sekunde → in ein Zwischenbild, je Bild nur ein Stück kopieren
  const rx = off(0.38), ry = L.vy + R(3) - lay.ridgeH, bk = lay.back || (lay.back = cv(W, L.vy + R(3))), bkey = [ph.a, ph.b, Math.round(k * 30), off(0.12), off(0.22), rx, Math.round(t * 1.6 * f), Math.round(t * 2.2 * f), Math.floor(t * 5), sh.t >= 0 ? t : 0].join();
  const g0 = g; if (bkey !== lay.backKey) { lay.backKey = bkey; g = bk.getContext('2d');
  X(lay.sky, 0, 0);
  if (V.star > 0.02) { g.fillStyle = '#fff'; for (const s of lay.stars) { const a = V.star * (0.45 + 0.55 * Math.sin(t * s.s + s.p)); if (a < 0.08) continue; g.globalAlpha = Math.min(1, a); g.fillRect(s.x, s.y, s.b ? 2 : 1, s.b ? 2 : 1); if (s.b && a > 0.75) { g.globalAlpha = a * 0.5; g.fillRect(s.x - 2, s.y, 6, 2); g.fillRect(s.x, s.y - 2, 2, 6); } } g.globalAlpha = 1; }
  if (sh.t >= 0) { sh.t += dt; const q = sh.t / 0.7; if (q > 1) { sh.t = -1; sh.next = t + 16 + 22 * hash(Math.floor(t), 3, 5); } else { g.fillStyle = '#fff'; for (let i = 0; i < 16; i++) { g.globalAlpha = (1 - q) * (1 - i / 16); g.fillRect(Math.round(sh.x + q * R(46) - i * 2), Math.round(sh.y + q * R(20) - i), i < 4 ? 2 : 1, i < 4 ? 2 : 1); } g.globalAlpha = 1; } }
  tile(lay.cloud, lay.cloudW, -t * 1.6 * f, R(6), 1);
  X(lay.far, off(0.12), L.hy - lay.farH + R(2));
  X(lay.mid, off(0.22), L.hy - lay.midH + R(4));
  tile(lay.fogA, 512, -t * 2.2 * f + off(0.25), L.hy - R(24), 0.55 * fogMul);
  X(lay.ridge, rx, ry);
  g = g0; }
  g.drawImage(bk, 0, 0);
  // Vögel (morgens und am Tag)
  const bd = T.birds; if (bd.t < 0 && t > bd.next && (ph.a === 'day' || ph.a === 'dawn') && k < 0.3 && !reduce) { bd.t = 0; bd.y = L.hy * (0.3 + 0.3 * hash(Math.floor(t), 4, 5)); bd.dir = hash(Math.floor(t), 5, 5) < 0.5 ? 1 : -1; }
  if (bd.t >= 0) { bd.t += dt; const sp = 15 * f, bx0 = bd.dir > 0 ? -R(14) + bd.t * sp : W + R(14) - bd.t * sp; if (bx0 < -R(40) || bx0 > W + R(40)) { bd.t = -1; bd.next = t + 14 + 12 * hash(Math.floor(t), 6, 5); } else { g.fillStyle = ph.a === 'day' ? '#2c3a4a' : '#4a3a5a'; for (let i = 0; i < 5; i++) { const x = Math.round(bx0 - bd.dir * i * R(7) + (i % 2) * R(2)), y = Math.round(bd.y + i * R(3) * (i % 2 ? 1 : -1) + Math.sin(t * 2 + i) * R(1.5)), w = Math.sin(t * 9 + i * 1.7), up = w > 0.3 ? -1 : w < -0.3 ? 1 : 0; g.fillRect(x - 1, y, 3, 2); for (let q = 1; q <= 4; q++) { const yy = y + Math.round(up * q * 0.8); g.fillRect(x - 1 - q, yy, 1, q < 3 ? 2 : 1); g.fillRect(x + 1 + q, yy, 1, q < 3 ? 2 : 1); } } } }
  const bx = rx + lay.beacon.x, by = ry + lay.beacon.y, bs = Math.max(1, R(0.7));
  // Fahne am Mast der Sternwarte
  { const fw = R(5), wy = by + R(3.4); g.fillStyle = U.rgb(mix([226, 92, 80], [70, 60, 110], V.pnight * 0.7)); for (let i = 0; i < fw; i++) { const d = reduce ? 0 : Math.round(Math.sin(t * 4.2 - i * 0.9 / f * 2.5) * (i / fw) * R(0.9)); g.fillRect(bx + bs + i, wy + d + (i > fw - 3 ? 1 : 0), 1, R(2.6) - (i > fw - 3 ? 2 : 0)); } }
  if (V.lampK > 0.05) {
    const an = t * 0.55, cs = Math.cos(an), sn = Math.sin(an), bw = lay.beam.width, bh = lay.beam.height, len = Math.round(Math.abs(cs) * bw), gr = (lay.gBeacon.width - 1) / 2;
    g.globalCompositeOperation = 'lighter';
    if (len > 3) { g.globalAlpha = V.lampK * 0.55; if (cs > 0) g.drawImage(lay.beam, bx, by - (bh >> 1), len, bh); else { g.save(); g.translate(bx + 1, by - (bh >> 1)); g.scale(-1, 1); g.drawImage(lay.beam, 0, 0, len, bh); g.restore(); } }
    g.globalAlpha = V.lampK * (0.5 + 0.5 * Math.max(0, sn)); g.drawImage(lay.gBeacon, bx - gr, by - gr);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#fffbe0'; g.fillRect(bx, by, bs, bs);
  }
  g.fillStyle = Math.sin(t * 3.1) > 0.2 ? '#ff5a4a' : '#7a2a2a'; g.fillRect(bx, by - bs, bs, bs);
  const vx = off(0.62) + Math.round((W + Math.ceil(L.P * 0.62) + 2 - (lay.vW || 0)) / 2), vyy = L.vy - (lay.vEXT || 0);
  if (lay.valley) { X(lay.valley, vx, vyy); drawTown(g, t, dt, vx, vyy, V, ph); X(lay.belt, off(0.62), L.vy - R(12)); }
  else { g.fillStyle = U.rgb(mix(hex(A.fg[2]), hex(B.fg[2]), k)); g.fillRect(0, L.vy, W, H - L.vy); }
  tile(lay.fogA, 512, -t * 3.4 * f + off(0.5) + 190, L.vy + R(2), 0.75 * fogMul);
  tile(lay.fogC, 512, t * 2.6 * f + off(0.55) + 300, L.vy + R(12), 0.26 * fogMul);
  tile(lay.fogB, 512, -t * 5 * f + off(0.7) + 260, L.tcy - R(L.portrait ? 6 : 30), 0.16 * fogMul);
  tile(lay.fogC, 512, -t * 4.2 * f + off(0.85) + 90, L.crestE - R(L.portrait ? 22 : 12), 0.42 * fogMul);
  const F = lay.fgI, fx = -Math.round(cam * L.P * 1.25), fy = L.crestE - F.up;
  // Geist (Wilma) schaut hinter der Eiche hervor
  const gh = T.ghost; if (gh.t < 0 && t > gh.next && ph.a !== 'day' && !T.quiet) gh.t = 0;
  if (gh.t >= 0) { gh.t += dt; const q = gh.t, sl = smooth(q / 1.2) - smooth((q - 4.2) / 0.9); if (q > 5.2) { gh.t = -1; gh.next = t + 38 + 40 * hash(Math.floor(t), 7, 5); gh.seen = (gh.seen || 0) + 1; } else { g.globalAlpha = 0.86 * clamp(sl * 1.4, 0, 1); g.drawImage(lay.ghost[(q % 2.6) > 2.4 ? 1 : 0], fx + F.oakX - 10 + Math.round(sl * 7 * L.g), fy + F.ob - Math.round(27 * L.g) + Math.round(Math.sin(q * 2.4) * 3)); g.globalAlpha = 1; } }
  g.fillStyle = U.rgb(mix(hex(A.fg[1]), hex(B.fg[1]), k)); g.fillRect(0, fy + F.cut, W, H - fy - F.cut);
  X(lay.fg, fx, fy);
  if (V.lampK > 0.05) { const fl = 0.88 + 0.12 * Math.sin(t * 13) * Math.sin(t * 5.3), gr = (lay.gLamp.width - 1) / 2; g.globalCompositeOperation = 'lighter'; g.globalAlpha = V.lampK * 0.8 * fl; g.drawImage(lay.gLamp, fx + F.lamp.x - gr, fy + F.lamp.y - gr); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  if (!reduce) for (const lf of lay.leaf) { const q = ((t + lf.p) % lf.d) / lf.d, x = fx + F.leaves.x + lf.sx + q * R(34) + Math.sin(q * 9 + lf.p) * lf.sw, y = fy + F.leaves.y + R(4) + q * q * R(70); g.globalAlpha = (1 - V.pnight * 0.6) * Math.min(1, (1 - q) * 4, q * 6); g.fillStyle = lf.col; const fl = Math.sin(q * 20 + lf.p) > 0; g.fillRect(Math.round(x), Math.round(y), fl ? 3 : 2, fl ? 2 : 3); }
  g.globalAlpha = 1;
  if (V.fly > 0.03) { g.fillStyle = '#f2ffa0'; const gr = (lay.gFly.width - 1) / 2; for (const q of lay.flies) { const x = Math.round(q.x + Math.sin(t * q.a + q.p) * q.r + Math.sin(t * 0.9 + q.p * 2) * R(3) + off(0.9)), y = Math.round(q.y + Math.sin(t * q.b + q.p * 1.7) * q.r * 0.5), bl2 = Math.max(0, Math.sin(t * q.c + q.p)); if (bl2 < 0.15) continue; g.globalAlpha = V.fly * bl2; g.fillRect(x, y, 2, 2); if (bl2 > 0.5) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = V.fly * bl2 * 0.5; g.drawImage(lay.gFly, x - gr, y - gr); g.globalCompositeOperation = 'source-over'; } } g.globalAlpha = 1; }
  if (MH.logo && MH.logo.draw && !T.noLogo) MH.logo.draw(g, t, W, H, L, V);
};

// ---------- Leben in der Stadt: Leute, Bus, Autos, Rauch ----------
function vehPos(v, t) {   /* → { u, v, ax, front, stop } oder null (Fahrt zu Ende) */
  const sp = 2.3;
  if (v.route === 0) { const stopU = 41.9, d0 = 20, tA = (stopU - d0) / sp, wait = 3.6; if (t < tA - 1) return { u: d0 + t * sp, v: 28.7, ax: 1, front: 1 }; if (t < tA) { const q = tA - t; return { u: stopU - sp * q * q * 0.5 - 0 * q, v: 28.7, ax: 1, front: 1 }; } if (t < tA + wait) return { u: stopU, v: 28.7, ax: 1, front: 1, stop: 1 }; const q = t - tA - wait, d = q < 1.6 ? sp * q * q / 3.2 : sp * (q - 0.8); return stopU + d < 58 ? { u: stopU + d, v: 28.7, ax: 1, front: 1 } : null; }
  if (v.route === 1) { const u = 58 - t * sp * 1.25; return u > 20 ? { u, v: 28.3, ax: 1, front: 0 } : null; }
  if (v.route === 2) { const vv = 6 + t * sp * 1.2; return vv < 46 ? { u: 40.3, v: vv, ax: 0, front: 1 } : null; }
  const vv = 46 - t * sp * 1.1; return vv > 6 ? { u: 40.7, v: vv, ax: 0, front: 0 } : null;
}
function masked(lay, w, h, draw, x, y, mask) { const tmp = lay.tmp, tg = tmp.getContext('2d'); tg.globalCompositeOperation = 'source-over'; tg.globalAlpha = 1; tg.clearRect(0, 0, w, h); draw(tg); if (mask) { tg.globalCompositeOperation = 'destination-out'; tg.drawImage(mask, -x, -y); } return tmp; }
function drawTown(g, t, dt, vx, vy, V, ph) {
  const L = T.L, lay = T.lay, nightK = clamp((V.pnight - 0.25) * 2.2, 0, 1), x0 = Math.round(IMG_CX - lay.vW / 2), y0 = L.imgTop - lay.vEXT, P = (u, v) => { const p = ipx(u, v); return [p[0] - x0, p[1] - y0]; }, yMin = lay.vEXT + L.R(16);
  if (!lay.maskA || !lay.maskB) return;   /* erst wenn die Abdeck-Masken da sind (sonst führen Bus und Leute durch Häuser) */
  for (const w of lay.walk) {
    const span = w.b - w.a, per = span / w.s, cyc = 2 * per + 9, q = ((t + w.o * 3) % cyc + cyc) % cyc; let pos, idle = false, back = false;
    if (q < per) pos = w.a + q * w.s; else if (q < per + 4.5) { pos = w.b; idle = true; } else if (q < 2 * per + 4.5) { pos = w.b - (q - per - 4.5) * w.s; back = true; } else { pos = w.a; idle = true; }
    const onB = w.u !== undefined, p = onB ? P(w.u, pos) : P(pos, w.v); if (p[1] < yMin || p[0] < 4 || p[0] > lay.vW - 4) continue; const x = Math.round(p[0]) - 3, y = Math.round(p[1]) - 16, st = idle || MH.reduceMotion ? 0 : 1 + (Math.floor(t * 5 + w.o) & 1), C = w.pal;
    const tmp = masked(lay, 7, 17, tg => { tg.fillStyle = C[0]; tg.fillRect(1, 0, 4, 2); tg.fillRect(back ? 1 : 4, 2, 1, 2); tg.fillStyle = C[1]; tg.fillRect(1, 2, 4, 3); tg.fillRect(back ? 2 : 1, 2, 3, 3); tg.fillStyle = C[0]; if (back) tg.fillRect(1, 1, 4, 3); tg.fillStyle = C[2]; tg.fillRect(0, 5, 6, 6); tg.fillStyle = C[1]; tg.fillRect(st === 1 ? 0 : 5, 9, 1, 2); tg.fillStyle = C[3]; tg.fillRect(1, 11, 4, 3); if (st === 1) { tg.fillRect(0, 14, 2, 2); tg.fillRect(4, 13, 2, 2); } else if (st === 2) { tg.fillRect(4, 14, 2, 2); tg.fillRect(0, 13, 2, 2); } else { tg.fillRect(1, 14, 2, 2); tg.fillRect(3, 14, 2, 2); }
      if (nightK > 0) { tg.globalCompositeOperation = 'source-atop'; tg.globalAlpha = nightK * 0.6; tg.fillStyle = '#0a1030'; tg.fillRect(0, 0, 7, 17); tg.globalAlpha = 1; tg.globalCompositeOperation = 'source-over'; } }, x, y, onB ? lay.maskB : lay.maskA);
    g.drawImage(tmp, 0, 0, 7, 17, vx + x, vy + y, 7, 17);
  }
  for (const v of T.veh) {
    v.t += dt; if (v.t < 0) continue; const p = vehPos(v, v.t);
    if (!p) { v.t = -(7 + 14 * hash(Math.floor(t), 8 + v.route, 5)); if (v.k === 'bus') v.route = 0; continue; }
    const q = P(p.u, p.v); if (q[1] < yMin) continue; const set = v.k === 'bus' ? lay.bus : lay.cars[v.k], s = set[p.ax + '' + p.front], x = Math.round(q[0] - s.d.ax), y = Math.round(q[1] - s.d.ay);
    if (x < -104 || x > lay.vW || y > lay.vH) continue;
    const tmp = masked(lay, 104, 80, tg => { tg.drawImage(s.d.c, 0, 0); if (nightK > 0.02) { tg.globalAlpha = nightK; tg.drawImage(s.n.c, 0, 0); tg.globalAlpha = 1; } }, x, y, p.ax ? lay.maskA : lay.maskB);
    g.drawImage(tmp, vx + x, vy + y);
    if (nightK > 0.02 && p.front) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = nightK * 0.6; const hx = p.ax ? x + 84 : x + 20, hy2 = y + 60; g.drawImage(lay.gHead, vx + hx - 22, vy + hy2 - 22); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  }
  if (!MH.reduceMotion) {
    T.puffT = (T.puffT || 0) + dt; if (T.puffT > 0.3) { T.puffT = 0; const s = SMOKE[Math.floor(hash(Math.floor(t * 9), 1, 7) * SMOKE.length)]; if (lay.puffs.length < 40) lay.puffs.push({ x: s[0] - x0, y: s[1] - y0, t: 0, d: 3 + hash(Math.floor(t * 10), 2, 7) * 2.5, w: hash(Math.floor(t * 10), 3, 7) }); }
    g.fillStyle = U.rgb(mix(hex(PH[ph.a].fog), hex(PH[ph.b].fog), ph.k));
    for (let i = lay.puffs.length - 1; i >= 0; i--) { const p = lay.puffs[i]; p.t += dt; const q = p.t / p.d; if (q >= 1) { lay.puffs.splice(i, 1); continue; } if (p.y < yMin) continue; const x = Math.round(vx + p.x + q * (10 + p.w * 14) + Math.sin(q * 5 + p.w * 6) * 3), y = Math.round(vy + p.y - q * 34), sz = q < 0.3 ? 2 : q < 0.65 ? 3 : 4; g.globalAlpha = 0.34 * (1 - q) * (q < 0.1 ? q * 10 : 1); g.fillRect(x, y, sz, sz - 1); if (sz > 2) g.fillRect(x + 1, y - 1, sz - 2, sz + 1); }
    g.globalAlpha = 1;
  }
}
T.layout = layout;
})();
