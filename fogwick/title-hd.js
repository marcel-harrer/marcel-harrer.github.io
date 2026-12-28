// Fogwick – Titelbild in HD (37-TITEL): gleiche Szene wie title.js, aber mit feinen Punkten neu gezeichnet.
// Die Stadt im Tal ist ein gebackenes Foto der echten Spielgrafik (feine Ebene, img/titel/tal_*.png, siehe titel-werkzeug/).
(function () {
'use strict';
const MH = window.MH, U = MH.u, { clamp, lerp, smooth, hash, fbm, cv, hex, bay, IndexMap, glow, tint, mix, tick } = U, PH = MH.PH;
const SEQ = ['dusk', 'night', 'dawn', 'day'], NUM = ['fogK', 'star', 'fly', 'lampK', 'pnight'];
const IMG = { dusk: 'img/titel/tal_dusk.png' }, IMG_W = 1600, IMG_H = 640, IMG_CX = 800, IMG_TOP = 100, IMG_TOWN = 300, VER = '37a';
const P4 = c => [c[0], c[1], c[2], 255];
const tri = v => { v = v - Math.floor(v); return v < 0.5 ? v * 4 - 1 : 3 - v * 4; };   /* Dreieckswelle −1…1 */
// Stufen mit feinem Raster nur an der Naht: v → ganze Stufe
const stepQ = (v, x, y, seam) => { const k = Math.floor(v), fr = v - k, s = seam || 0.3; return fr > 1 - s && bay(x, y) < (fr - (1 - s)) / s ? k + 1 : k; };

// ---------- Aufteilung ----------
function layout(W, H) {
  const portrait = H > W * 1.1, f = clamp(Math.min(W, H) / 210, 1.5, 3.05), L = { W, H, portrait, f }, R = v => Math.round(v * f); L.R = R;
  L.hy = Math.round(H * (portrait ? 0.365 : 0.36)); L.vy = L.hy + R(6);
  L.crestC = portrait ? H - Math.round(H * 0.3) : H - R(20); L.crestE = L.crestC - R(portrait ? 7 : 12);
  L.g = f * (portrait ? 1.12 : 1.36); L.tcy = L.vy + (IMG_TOWN - IMG_TOP); L.P = R(portrait ? 30 : 44); L.obsX = portrait ? 0.76 : 0.81;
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
  const R = L.R, f = L.f, w = L.W + Math.ceil(L.P * 0.38) + 2, h = R(66), m = new IndexMap(w, h), xo = Math.round(w * L.obsX), top = new Float32Array(w), flatW = R(12);
  const gy0 = h - R(18) - R(11) * fbm(xo / R(46), 1.7, 41, 3) - R(L.portrait ? 14 : 24);
  for (let x = 0; x < w; x++) { let y = h - R(18) - R(11) * fbm(x / R(46), 1.7, 41, 3) - R(L.portrait ? 14 : 24) * Math.exp(-Math.pow((x - xo) / R(36), 2)); if (Math.abs(x - xo) < flatW) y = Math.min(y, gy0 + R(0.6)); top[x] = y; }
  { const kw = R(19), gk = Math.round(gy0) + R(1.2); for (let x = xo - kw - R(14); x <= xo + kw + R(14); x++) { const dx = Math.max(0, Math.abs(x - xo) - kw), y0 = gk + Math.round(dx * 0.8 + dx * dx * 0.03); for (let y = y0; y < h; y++) m.set(x, y, y === y0 || (y === y0 + 1 && hash(x, 3, 87) < 0.5) ? 2 : 1); } }   /* Kuppe, auf der die Sternwarte steht */
  for (let r = 0; r < 4; r++) {
    const T = { d: 1 + 3 * r, m: 2 + 3 * r, l: 3 + 3 * r, trunk: 1 + 3 * r }, off = R(2 + r * 5.2);
    for (let x = 0; x < w; x++) for (let y = Math.floor(top[x] + off + R(1.5)); y < h; y++) m.set(x, y, hash(x >> 1, y >> 1, 13 + r) < 0.2 ? T.m : T.d);
    for (let x = -R(2) + Math.round(hash(r, 3, 61) * R(3)), i = 0; x < w + R(3); i++) {
      const ht = R((5.2 + 3.6 * hash(i, r, 62)) * (0.86 + 0.1 * r)), cxp = clamp(x, 0, w - 1), near = Math.abs(x - xo) < flatW + R(1.5);
      pine(m, x, Math.round(top[cxp] + off + R(1.8) + (near ? R(3.4) : 0)), ht, ht * (0.3 + 0.08 * hash(i, r, 63)), T, dir, 64 + r, false);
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
function loadImg(k) { return imgs[k] || (imgs[k] = new Promise((res, rej) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => res(i), () => res(i)) : res(i)); i.onerror = () => rej(new Error('Titelbild fehlt: ' + k)); i.src = IMG[k] + '?v=' + VER; })); }
function compValley(L, img, p) {
  const R = L.R, EXT = R(13), Wv = Math.min(IMG_W, L.W + Math.ceil(L.P * 0.62) + 2), Hv = Math.min(IMG_H - IMG_TOP + EXT, L.crestC + R(10) - L.vy + EXT), c = cv(Wv, Hv), g = c.getContext('2d');
  g.imageSmoothingEnabled = false; g.drawImage(img, Math.round(IMG_CX - Wv / 2), IMG_TOP - EXT, Wv, Hv, 0, 0, Wv, Hv);
  const hzH = Math.min(Hv, EXT + R(44)), hz = cv(Wv, hzH), hg = hz.getContext('2d'), im = hg.createImageData(Wv, hzH), D = im.data, hc = p.haze;
  for (let y = 0; y < hzH; y++) for (let x = 0; x < Wv; x++) { const t = 1 - y / hzH, a = stepQ((t * t * 0.74 + t * 0.14) * 8, x, y, 0.4) / 8, j = (y * Wv + x) * 4; D[j] = hc[0]; D[j + 1] = hc[1]; D[j + 2] = hc[2]; D[j + 3] = clamp(a, 0, 1) * 255; }
  hg.putImageData(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.drawImage(hz, 0, 0);
  // obere Kante: wellig und gerastert auslaufen lassen
  const mk = cv(Wv, EXT), mg = mk.getContext('2d'), mi = mg.createImageData(Wv, EXT), M = mi.data;
  for (let x = 0; x < Wv; x++) { const e = EXT * (0.3 + 0.7 * fbm(x / R(22), 2.1, 83, 2)), sm = R(4); for (let y = 0; y < EXT; y++) if (y < e - sm || (y < e && bay(x, y) > (y - (e - sm)) / sm)) M[(y * Wv + x) * 4 + 3] = 255; }
  mg.putImageData(mi, 0, 0); g.globalCompositeOperation = 'destination-out'; g.drawImage(mk, 0, 0); g.globalCompositeOperation = 'source-over';
  return { c, EXT, Wv };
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
    const dl = ((xs - bi[0]) * -0.62 + (ys - bi[1]) * -0.78) / bi[2], li = dl + (dl > 0.15 ? clamp(1 + best / 4.5, 0, 1) * 0.5 : 0) + (hash(Math.floor(X / 3), Y >> 1, 49) - 0.5) * 0.7 + (fbm(X / R(3.4), Y / R(2.4), 50, 2) - 0.5) * 1.5 - (ys + 12) / 60;
    m.set(X, Y, best > rag - 1.9 && li > 0.05 ? 10 : li > 0.6 ? 9 : li > 0 ? 8 : li > -0.62 ? 7 : 16);
  }
  return { m, w, h, up, crest, oakX, ob, lamp: { x: lcx, y: gb - (hd >> 1) }, leaves: { x: tx0, y: ty0 } };
}

// ---------- Aufbau ----------
const T = MH.titleHD = { hd: true, ready: false, L: null, lay: {}, force: null, camX: 0, avail: Object.keys(IMG), times: [] };
T.build = async function (W, H, onStep) {
  T.ready = false; const L = T.L = layout(W, H), R = L.R, lay = T.lay = {}, t0 = performance.now(), times = T.times = [], step = async s => { times.push(s + ':' + Math.round(performance.now() - t0)); if (onStep) onStep(s); await tick(); };
  const each = fn => { const o = {}; for (const k of T.avail) o[k] = fn(PH[k], k); return o; }, pre = T.avail.map(loadImg);
  lay.sky = each(p => buildSky(L, p));
  const cl = buildClouds(L); lay.cloud = each(p => cl.colorize(p.cloud.concat([P4(mix(hex(p.cloud[1]), hex(p.cloud[2]), 0.5))]))); lay.cloudW = cl.w;
  await step(0.15);
  const sunX = k => PH[k].orb && PH[k].orb.kind === 'sun' ? Math.round(W * PH[k].orb.x) : null, lightDir = k => (k === 'dawn' || k === 'night' ? 1 : -1), mt = {};
  const mtn = (k, o) => { const id = o.seed + ':' + lightDir(k) + ':' + (o.far ? sunX(k) : ''); return mt[id] || (mt[id] = buildMtn(L, Object.assign({ dir: lightDir(k), sunX: o.far ? sunX(k) : null }, o))); };
  const FAR = { far: 1, seed: 21, par: 0.12, hMin: 30, hMax: 60, gap: 34, slope: 0.66, snow: 38, base: 10, haze: 10 }, MID = { seed: 77, par: 0.22, hMin: 16, hMax: 36, gap: 26, slope: 0.52, snow: 0, base: 8, haze: 8 };
  lay.far = each((p, k) => { const c = hex(p.far[1]), l = hex(p.far[2]), s = hex(p.far[3]); return mtn(k, FAR).colorize([null, p.far[1], p.far[2], p.far[3], p.far[4], P4(mix(c, s, 0.42)), P4(mix(l, c, 0.45))]); }); lay.farH = mtn(T.avail[0], FAR).h;
  lay.mid = each((p, k) => mtn(k, MID).colorize([null, p.mid[1], p.mid[2], p.mid[2], p.mid[3], p.mid[1], P4(mix(hex(p.mid[2]), hex(p.mid[1]), 0.5))])); lay.midH = mtn(T.avail[0], MID).h;
  await step(0.3);
  const rdg = {}, ridge = k => rdg[lightDir(k)] || (rdg[lightDir(k)] = buildRidge(L, lightDir(k)));
  lay.ridge = each((p, k) => { const q = p.ridge.map(c => c && hex(c)), hz = p.haze, pal = [null]; for (let r = 0; r < 4; r++) { const a = [0.46, 0.3, 0.15, 0][r]; pal.push(P4(mix(q[3], hz, a)), P4(mix(q[1], hz, a)), P4(mix(q[2], hz, a * 0.8))); }
    return ridge(k).m.colorize(pal.concat([p.ridge[4], p.ridge[5], p.ridge[6], p.ridge[7], p.ridge[8], p.ridge[9], p.ridge[10], P4(mix(q[4], [255, 255, 255], 0.3)), P4(mix(q[6], q[8], 0.45)), P4(mix(hz, q[1], 0.25))])); });
  { const r0 = ridge(T.avail[0]); lay.ridgeH = r0.h; lay.beacon = r0.beacon; }
  await step(0.45);
  const fg = buildFg(L); lay.fg = each(p => fg.m.colorize(p.fg)); lay.fgI = fg;
  await step(0.7);
  const bell = t => Math.sin(Math.PI * t), fogA = buildFog(L, 3, 20, { sy: 5.5, thr: 0.4, gain: 4, profile: bell }), fogB = buildFog(L, 8, 14, { sy: 3.6, thr: 0.5, gain: 5, profile: bell, lv: 2 }), fogC = buildFog(L, 5, 26, { sy: 6, thr: 0.38, gain: 3.4, profile: t => smooth(t * 1.7) * (1 - smooth((t - 0.8) * 5) * 0.4) });
  lay.fogA = each(p => tint(fogA, p.fog)); lay.fogB = each(p => tint(fogB, p.fog)); lay.fogC = each(p => tint(fogC, p.fog));
  lay.valley = {}; try { const im = await Promise.all(pre); T.avail.forEach((k, i) => { const v = compValley(L, im[i], PH[k]); lay.valley[k] = v.c; lay.vEXT = v.EXT; lay.vW = v.Wv; }); } catch (e) { console.warn(e && e.message); lay.valley = null; }
  lay.gLamp = glow(Math.round(19 * L.g), '#ffc860', 1.5); lay.gFly = glow(R(3), '#e8ff8a', 1.2); lay.gBeacon = glow(R(9), '#fff2c0', 1.3);
  { const bw = R(70), bh = R(21) | 1, c = lay.beam = cv(bw, bh), g = c.getContext('2d'), im = g.createImageData(bw, bh), D = im.data, mid = bh >> 1; for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const hw = 0.6 * L.f + x * 0.14, d = Math.abs(y - mid) / hw; if (d > 1) continue; const a = stepQ((1 - x / bw) * (1 - d * d) * 0.6 * 5, x, y, 0.4) / 5, j = (y * bw + x) * 4; D[j] = 255; D[j + 1] = 244; D[j + 2] = 200; D[j + 3] = a * 255; } g.putImageData(im, 0, 0); }
  const Rn = (i, s) => hash(i, s, 91);
  lay.stars = []; for (let i = 0; i < Math.round(W * L.hy / (190 * L.f)); i++) lay.stars.push({ x: Math.floor(Rn(i, 1) * W), y: Math.floor(Math.pow(Rn(i, 2), 1.5) * (L.hy - R(26))), p: Rn(i, 3) * 6.28, s: 0.6 + Rn(i, 4) * 2, b: Rn(i, 5) < 0.14 });
  lay.flies = []; for (let i = 0; i < (L.portrait ? 12 : 18); i++) lay.flies.push({ x: Rn(i, 6) * W, y: L.crestE - R(40) + Rn(i, 7) * R(56), a: 0.2 + Rn(i, 8) * 0.4, b: 0.3 + Rn(i, 9) * 0.5, p: Rn(i, 10) * 6.28, c: 0.7 + Rn(i, 11) * 1.4, r: R(6 + Rn(i, 12) * 14) });
  lay.leaf = []; for (let i = 0; i < 7; i++) lay.leaf.push({ p: Rn(i, 13) * 9, d: 7 + Rn(i, 14) * 5, sx: R(-14 + Rn(i, 15) * 44), sw: R(4 + Rn(i, 16) * 6), col: i % 2 ? '#e8a04a' : '#d86a3a' });
  await step(1);
  T.ready = true;
};

// ---------- Zeichnen ----------
T.draw = function (g, t, dt, W, H) {
  const L = T.L, lay = T.lay, R = L.R, O = MH.title, av = T.avail, f0 = T.force || (O && O.force), one = av.length < SEQ.length ? (av.includes(f0) ? f0 : av[0]) : null;
  const ph = one ? { a: one, b: one, k: 0 } : (T.force ? { a: T.force, b: T.force, k: 0 } : MH.phaseAt(t)), A = PH[ph.a], B = PH[ph.b], k = ph.k, V = {}; for (const n of NUM) V[n] = lerp(A[n], B[n], k);
  T.phase = ph; const reduce = MH.reduceMotion;
  const target = (reduce ? 0 : Math.sin(t * 0.045) * 0.62) + ((O && O.ptr) || 0) * 0.38; T.camX += (target - T.camX) * Math.min(1, dt * 2.2);
  const cam = clamp(T.camX * 0.5 + 0.5, 0, 1), off = q => -Math.round(cam * L.P * q);
  const X = (lyr, x, y, al) => { g.globalAlpha = al === undefined ? 1 : al; g.drawImage(lyr[ph.a], x, y); if (k > 0) { g.globalAlpha = (al === undefined ? 1 : al) * k; g.drawImage(lyr[ph.b], x, y); } g.globalAlpha = 1; };
  const tile = (lyr, tw, x, y, al) => { x = Math.round(x) % tw; if (x > 0) x -= tw; for (let xx = x; xx < W; xx += tw) { g.globalAlpha = al * (1 - k); g.drawImage(lyr[ph.a], xx, y); if (k > 0) { g.globalAlpha = al * k; g.drawImage(lyr[ph.b], xx, y); } } g.globalAlpha = 1; };
  const fogMul = clamp(V.fogK, 0, 1.6), f = L.f;
  X(lay.sky, 0, 0);
  if (V.star > 0.02) { g.fillStyle = '#fff'; for (const s of lay.stars) { const a = V.star * (0.45 + 0.55 * Math.sin(t * s.s + s.p)); if (a < 0.08) continue; g.globalAlpha = Math.min(1, a); g.fillRect(s.x, s.y, s.b ? 2 : 1, s.b ? 2 : 1); if (s.b && a > 0.75) { g.globalAlpha = a * 0.5; g.fillRect(s.x - 2, s.y, 6, 2); g.fillRect(s.x, s.y - 2, 2, 6); } } g.globalAlpha = 1; }
  tile(lay.cloud, lay.cloudW, -t * 1.6 * f, R(6), 1);
  X(lay.far, off(0.12), L.hy - lay.farH + R(2));
  X(lay.mid, off(0.22), L.hy - lay.midH + R(4));
  tile(lay.fogA, 512, -t * 2.2 * f + off(0.25), L.hy - R(24), 0.55 * fogMul);
  const rx = off(0.38), ry = L.vy + R(3) - lay.ridgeH;
  X(lay.ridge, rx, ry);
  const bx = rx + lay.beacon.x, by = ry + lay.beacon.y, bs = Math.max(1, R(0.7));
  if (V.lampK > 0.05) {
    const an = t * 0.55, cs = Math.cos(an), sn = Math.sin(an), bw = lay.beam.width, bh = lay.beam.height, len = Math.round(Math.abs(cs) * bw), gr = (lay.gBeacon.width - 1) / 2;
    g.globalCompositeOperation = 'lighter';
    if (len > 3) { g.globalAlpha = V.lampK * 0.55; if (cs > 0) g.drawImage(lay.beam, bx, by - (bh >> 1), len, bh); else { g.save(); g.translate(bx + 1, by - (bh >> 1)); g.scale(-1, 1); g.drawImage(lay.beam, 0, 0, len, bh); g.restore(); } }
    g.globalAlpha = V.lampK * (0.5 + 0.5 * Math.max(0, sn)); g.drawImage(lay.gBeacon, bx - gr, by - gr);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#fffbe0'; g.fillRect(bx, by, bs, bs);
  }
  g.fillStyle = Math.sin(t * 3.1) > 0.2 ? '#ff5a4a' : '#7a2a2a'; g.fillRect(bx, by - bs, bs, bs);
  if (lay.valley) X(lay.valley, off(0.62) + Math.round((W + Math.ceil(L.P * 0.62) + 2 - lay.vW) / 2), L.vy - lay.vEXT);
  else { g.fillStyle = U.rgb(mix(hex(A.fg[2]), hex(B.fg[2]), k)); g.fillRect(0, L.vy, W, H - L.vy); }
  tile(lay.fogA, 512, -t * 3.4 * f + off(0.5) + 190, L.vy - R(11), 0.7 * fogMul);
  tile(lay.fogC, 512, t * 2.6 * f + off(0.55) + 300, L.vy + R(4), 0.42 * fogMul);
  tile(lay.fogB, 512, -t * 5 * f + off(0.7) + 260, L.tcy - R(L.portrait ? 6 : 22), 0.34 * fogMul);
  tile(lay.fogC, 512, -t * 4.2 * f + off(0.85) + 90, L.crestE - R(L.portrait ? 22 : 12), 0.5 * fogMul);
  const F = lay.fgI, fx = -Math.round(cam * L.P * 1.25), fy = L.crestE - F.up;
  X(lay.fg, fx, fy);
  if (V.lampK > 0.05) { const fl = 0.88 + 0.12 * Math.sin(t * 13) * Math.sin(t * 5.3), gr = (lay.gLamp.width - 1) / 2; g.globalCompositeOperation = 'lighter'; g.globalAlpha = V.lampK * 0.8 * fl; g.drawImage(lay.gLamp, fx + F.lamp.x - gr, fy + F.lamp.y - gr); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  if (!reduce) for (const lf of lay.leaf) { const q = ((t + lf.p) % lf.d) / lf.d, x = fx + F.leaves.x + lf.sx + q * R(34) + Math.sin(q * 9 + lf.p) * lf.sw, y = fy + F.leaves.y + R(4) + q * q * R(70); g.globalAlpha = (1 - V.pnight * 0.6) * Math.min(1, (1 - q) * 4, q * 6); g.fillStyle = lf.col; const fl = Math.sin(q * 20 + lf.p) > 0; g.fillRect(Math.round(x), Math.round(y), fl ? 3 : 2, fl ? 2 : 3); }
  g.globalAlpha = 1;
  if (V.fly > 0.03) { g.fillStyle = '#f2ffa0'; const gr = (lay.gFly.width - 1) / 2; for (const q of lay.flies) { const x = Math.round(q.x + Math.sin(t * q.a + q.p) * q.r + Math.sin(t * 0.9 + q.p * 2) * R(3) + off(0.9)), y = Math.round(q.y + Math.sin(t * q.b + q.p * 1.7) * q.r * 0.5), bl2 = Math.max(0, Math.sin(t * q.c + q.p)); if (bl2 < 0.15) continue; g.globalAlpha = V.fly * bl2; g.fillRect(x, y, 2, 2); if (bl2 > 0.5) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = V.fly * bl2 * 0.5; g.drawImage(lay.gFly, x - gr, y - gr); g.globalCompositeOperation = 'source-over'; } } g.globalAlpha = 1; }
  if (MH.logo && MH.logo.draw && !T.noLogo) MH.logo.draw(g, t, W, H, L, V);
};
T.layout = layout;
})();
