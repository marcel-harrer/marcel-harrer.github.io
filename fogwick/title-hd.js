// Fogwick – Titelbild in HD (37-TITEL): gleiche Szene wie title.js, aber mit feinen Punkten neu gezeichnet.
// Die Stadt im Tal ist ein gebackenes Foto der echten Spielgrafik (feine Ebene, img/titel/tal_*.webp, siehe titel-werkzeug/).
(function () {
'use strict';
const MH = window.MH, U = MH.u, { clamp, lerp, smooth, hash, fbm, cv, hex, bay, IndexMap, glow, tint, mix, tick } = U, PH = MH.PH;
const SEQ = ['dusk', 'night', 'dawn', 'day'], NUM = ['fogK', 'star', 'fly', 'lampK', 'pnight'];
const IMG = { dusk: 'img/titel/tal_dusk.webp', night: 'img/titel/tal_night.webp', dawn: 'img/titel/tal_dawn.webp', day: 'img/titel/tal_day.webp', A: 'img/titel/maske_A.png', B: 'img/titel/maske_B.png' }, IMG_W = 1600, IMG_H = 640, IMG_CX = 800, IMG_TOWN = 300, VER = '61b';
// Feld (u, v) der Spielkarte → Punkt im Foto (Straße A: v 28…29, Straße B: u 40…41, Kreuzung 40/28)
const ipx = (u, v) => [410 + 32 * (u - v), 16 * (u + v) - 733], SMOKE = [[843, 176], [890, 148], [662, 163], [730, 178], [676, 100]];
const P4 = c => [c[0], c[1], c[2], 255];
const tri = v => { v = v - Math.floor(v); return v < 0.5 ? v * 4 - 1 : 3 - v * 4; };   /* Dreieckswelle −1…1 */
// Stufen mit feinem Raster nur an der Naht: v → ganze Stufe
const stepQ = (v, x, y, seam) => { const k = Math.floor(v), fr = v - k, s = seam || 0.3; return fr > 1 - s && bay(x, y) < (fr - (1 - s)) / s ? k + 1 : k; };

// ---------- Aufteilung ----------
function layout(W, H) {
  const portrait = H > W * 1.1, f = clamp(Math.min(W, H) / 210, 1.5, 3.05), L = { W, H, portrait, f }, R = v => Math.round(v * f); L.R = R;
  L.hy = Math.round(H * (portrait ? 0.365 : 0.36)); L.vy = portrait ? L.hy + R(6) : L.hy - R(2);
  L.crestC = portrait ? H - Math.round(H * 0.3) : H - R(20); L.crestE = L.crestC - R(portrait ? 7 : 12);
  L.g = f * (portrait ? 1.12 : 1.36); L.imgTop = portrait ? 100 : clamp(432 - (L.crestC - R(1) - L.vy), 96, 138);   /* quer: Foto so hoch, dass die vorderen Schilder (bis Foto-Zeile 432) über der Hügelkante bleiben */ L.tcy = L.vy + (IMG_TOWN - L.imgTop); L.P = R(portrait ? 30 : 44); L.obsX = portrait ? 0.76 : 0.81;
  /* 61-MOND: freier Himmel links, weg von Sternwarte und Knöpfen: sehr hohe Handys unter dem Schriftzug, sonst oben links */
  L.moon = portrait && H > W * 1.95 ? { x: Math.round(W * 0.2), y: Math.round(L.hy * 0.74), r: R(8) } : { x: Math.round(W * (portrait ? 0.13 : 0.18)), y: R(portrait ? 20 : 14), r: R(8) };
  return L;
}

// ---------- Himmel: ruhige Bänder, Sonne/Mond mit Lichtringen ----------
function buildSky(L, p) {
  const R = L.R, w = L.W, h = L.hy + R(4), c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), D = im.data, S = p.sky.map(hex), n = S.length - 1, NB = n * 3, band = [];
  for (let i = 0; i <= NB + 1; i++) { const t = Math.min(n, i / 3), k = Math.min(n - 1, Math.floor(t)); band.push(mix(S[k], S[k + 1], t - k)); }
  const o = p.orb, ox = o ? (o.kind === 'moon' ? L.moon.x : Math.round(w * o.x)) : 0, oy = o ? (o.kind === 'moon' ? L.moon.y : L.hy - R(24)) : 0, r = o ? R(o.r * (o.kind === 'moon' ? 1 : 0.86)) : 0;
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
    const cx = Math.round((k + 0.5) * w / n + (hash(k * 7 + 3, 31, 1) - 0.5) * R(30)), len = R(12 + hash(k * 5 + 1, 17, 3) * 22), th = R(4 + hash(k * 3 + 2, 9, 4) * 4); let cy = Math.round(h * [0.5, 0.86, 0.3, 0.7, 0.42, 0.94][k % 6]);
    { const mt = L.moon.y - L.moon.r - R(2) - R(6), mb = L.moon.y + L.moon.r + R(2) - R(6), up = Math.ceil(th * 2); if (cy + 2 > mt && cy - up < mb) cy = mb + up <= h || mt - 2 - up < 0 ? mb + up : mt - 2; }   /* 61-MOND: jede Wolke zieht in einer Bahn über oder unter dem Mond, nie davor (Wolkenebene liegt R(6) tiefer) */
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
  const gy0 = h - R(18) - R(11) * fbm(xo / R(46), 1.7, 41, 3) - R(L.portrait ? 14 : 16);
  for (let x = 0; x < w; x++) { let y = h - R(18) - R(11) * fbm(x / R(46), 1.7, 41, 3) - R(L.portrait ? 14 : 16) * Math.exp(-Math.pow((x - xo) / R(36), 2)); if (Math.abs(x - xo) < flatW) y = Math.min(y, gy0 + R(0.6)); top[x] = y; }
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
  const R = L.R, EXT = R(8), Wv = Math.min(IMG_W, L.W + Math.ceil(L.P * 0.62) + 2), Hv = Math.min(IMG_H - L.imgTop + EXT, L.crestC + R(10) - L.vy + EXT), c = cv(Wv, Hv), g = c.getContext('2d');
  g.imageSmoothingEnabled = false; g.drawImage(img, Math.round(IMG_CX - Wv / 2), L.imgTop - EXT, Wv, Hv, 0, 0, Wv, Hv);
  const hzH = Math.min(Hv, EXT + R(30)), hz = cv(Wv, hzH), hg = hz.getContext('2d'), im = hg.createImageData(Wv, hzH), D = im.data, hc = p.haze;
  for (let y = 0; y < hzH; y++) for (let x = 0; x < Wv; x++) { const t = 1 - y / hzH, a = stepQ((t * t * 0.42 + t * 0.06) * 8, x, y, 0.4) / 8, j = (y * Wv + x) * 4; D[j] = hc[0]; D[j + 1] = hc[1]; D[j + 2] = hc[2]; D[j + 3] = clamp(a, 0, 1) * 255; }
  hg.putImageData(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.drawImage(hz, 0, 0); g.globalCompositeOperation = 'source-over';
  return { c, EXT, Wv, Hv };
}
// Baumgürtel am hinteren Talrand: setzt den Waldrücken ohne Lücke fort (hinten 1–3 wie die vorderste Reihe des Rückens, vorn 4–6 größer und dunkler),
// Unterkante unregelmäßig mit vorgezogenen großen und jungen Tannen. Das Stadtfoto beginnt erst unter dem Gürtel.
// OBJ: was im Foto hoch aufragt (Foto-x von/bis, oberste Zeile) – dort weicht der Gürtel zurück: Rathausturm, BAKERY-Schild, SAVINGS-Schild
const OBJ = [[885, 946, 119], [538, 614, 132], [975, 1070, 148]];
function buildBelt(L) {
  const R = L.R, w = L.W + Math.ceil(L.P * 0.62) + 2, up = R(22), EXT = R(8), h = up + R(30), m = new IndexMap(w, h), edge = new Float32Array(w), free = new Uint8Array(w);
  for (let x = 0; x < w; x++) { let e = R(3.5) + R(5) * fbm(x / R(24), 2.2, 71, 2); const px = x - w / 2 + IMG_CX;
    for (const o of OBJ) { const d = px < o[0] ? o[0] - px : px > o[1] ? px - o[1] : 0, mg = R(5); if (d < mg * 3) free[x] = 1; e = Math.min(e, o[2] - L.imgTop - R(2) + Math.max(0, d - mg) * 0.6 + R(1.6) * (fbm(x / R(5), 7.7, 71, 2) - 0.5)); }   /* 61-TITEL: der Waldrand läuft schräg aus, bis er den übrigen Rand trifft (vorher sprang er: senkrechte Kante am See) */
    edge[x] = up + Math.max(-EXT + R(1.5), e); }
  const B = { d: 1, m: 2, l: 3, trunk: 1 }, F = { d: 4, m: 5, l: 6, trunk: 4 }, base0 = x => Math.round(up - R(7) - R(2.4) * fbm(x / R(30), 4.4, 71, 2));
  for (let x = 0; x < w; x++) { const lo = Math.max(up - EXT + 3, edge[x] - R(0.5) - R(3.2) * Math.pow(fbm(x / R(2.6), 1.1, 73, 2), 1.4)); for (let y = base0(x) - R(1.8) - Math.round(R(1.4) * hash(x >> 1, 0, 72)); y < lo; y++) m.set(x, y, y > lo - R(2.2) ? (hash(x >> 1, y >> 1, 74) < 0.3 ? F.m : F.d) : hash(x >> 1, y >> 1, 74) < 0.25 ? B.m : B.d); }
  for (let x = -R(2), i = 0; x < w + R(4); i++) { const ht = R(6 + 4.5 * hash(i, 0, 75)); pine(m, x, base0(clamp(x, 0, w - 1)), ht, ht * (0.28 + 0.07 * hash(i, 0, 77)), B, -1, 78, false); x += Math.max(2, R(1.7 + 1.6 * hash(i, 0, 79))); }
  for (let x = -R(2), i = 0; x < w + R(4); i++) { const xc = clamp(x, 0, w - 1), ht = R(7.5 + 4 * hash(i, 4, 75)), by = Math.round((base0(xc) + edge[xc]) / 2 + R(1.5) * (hash(i, 4, 80) - 0.5)); if (by < edge[xc] - R(2)) pine(m, x, by, ht, ht * (0.28 + 0.07 * hash(i, 4, 77)), B, -1, 85, false); x += Math.max(2, R(2 + 2 * hash(i, 4, 79))); }
  for (let x = -R(2), i = 0; x < w + R(4); i++) { const xc = clamp(x, 0, w - 1), ht = R(8.5 + 6 * hash(i, 1, 75)); if (hash(i, 1, 76) < 0.84) pine(m, x, Math.round(edge[xc] + R(0.6) - R(2.4) * hash(i, 1, 80)), Math.min(ht, Math.round(edge[xc]) - 2), ht * (0.27 + 0.07 * hash(i, 1, 77)), F, -1, 79, false); x += Math.max(3, R(2.2 + 2.8 * hash(i, 1, 79))); }
  for (let x = R(3), i = 0; x < w - R(3); i++) { const k = hash(i, 2, 81), dep = R(1 + 9 * hash(i, 3, 81) * hash(i, 5, 81)), y = Math.round(edge[x]) + dep;
    if (!free[x] && !free[Math.min(w - 1, x + R(5))] && !free[Math.max(0, x - R(5))]) {
      if (k < 0.5) { const ht = R(4.5 + 3.5 * hash(i, 4, 81)); pine(m, x, y, ht, ht * 0.34, F, -1, 82, false); }                                               /* junge Tanne */
      else if (k < 0.9) { const ht = R(9 + 6 * hash(i, 4, 81)); pine(m, x, y, ht, ht * 0.3, F, -1, 84, false); } }                                           /* einzelne Tanne weiter vorn */
    x += R(2.5 + 6 * hash(i, 7, 81)); }
  return { m, up };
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
const T = MH.titleHD = { hd: true, ready: false, L: null, lay: {}, force: null, camX: 0, have: {}, busy: {}, lag: 0, times: [], tok: 0, fail: {} };
const lightDir = k => (k === 'dawn' ? 1 : -1);
const LAYS = ['sky', 'cloud', 'far', 'mid', 'ridge', 'belt', 'fg', 'fogA', 'fogB', 'fogC', 'valley'];
function freePhase(lay, k) { for (const n of LAYS) { const c = lay[n] && lay[n][k]; if (c) { c.width = c.height = 0; delete lay[n][k]; } } delete T.have[k]; }   /* Leinwand auf 0 = Speicher sofort frei (iPhone) */
async function buildPhase(L, lay, M, k, img, tok) {
  const p = PH[k], W = L.W, sunX = p.orb && p.orb.kind === 'sun' ? Math.round(W * p.orb.x) : null, dir = lightDir(k), o = {}, gone = () => tok !== T.tok;
  const mtn = q => { const id = q.seed + ':' + dir + ':' + (q.far ? sunX : ''); return M.mt[id] || (M.mt[id] = buildMtn(L, Object.assign({ dir, sunX: q.far ? sunX : null }, q))); };
  const FAR = { far: 1, seed: 21, par: 0.12, hMin: 30, hMax: 60, gap: 34, slope: 0.66, snow: 38, base: 10, haze: 10 }, MID = { seed: 77, par: 0.22, hMin: 16, hMax: 36, gap: 26, slope: 0.52, snow: 0, base: 8, haze: 8 };
  o.sky = buildSky(L, p); await tick(); if (gone()) return;
  o.cloud = M.cl.colorize(p.cloud.concat([P4(mix(hex(p.cloud[1]), hex(p.cloud[2]), 0.5))]));
  { const c = hex(p.far[1]), l = hex(p.far[2]), sn = hex(p.far[3]), m = mtn(FAR); o.far = m.colorize([null, p.far[1], p.far[2], p.far[3], p.far[4], P4(mix(c, sn, 0.42)), P4(mix(l, c, 0.45))]); lay.farH = m.h; }
  { const m = mtn(MID); o.mid = m.colorize([null, p.mid[1], p.mid[2], p.mid[2], p.mid[3], p.mid[1], P4(mix(hex(p.mid[2]), hex(p.mid[1]), 0.5))]); lay.midH = m.h; }
  await tick(); if (gone()) return;
  const rd = M.rdg[dir] || (M.rdg[dir] = buildRidge(L, dir)), q = p.ridge.map(c => c && hex(c)), hz = p.haze, pal = [null];
  for (let r = 0; r < 4; r++) { const a = [0.46, 0.3, 0.15, 0][r]; pal.push(P4(mix(q[3], hz, a)), P4(mix(q[1], hz, a)), P4(mix(q[2], hz, a * 0.8))); }
  o.ridge = rd.m.colorize(pal.concat([p.ridge[4], p.ridge[5], p.ridge[6], p.ridge[7], p.ridge[8], p.ridge[9], p.ridge[10], P4(mix(q[4], [255, 255, 255], 0.3)), P4(mix(q[6], q[8], 0.45)), P4(mix(hz, q[1], 0.25))])); lay.ridgeH = rd.h; lay.beacon = rd.beacon;
  { const dk = hex(p.fg[16]), fr = (a, v) => P4(mix(q[a], dk, v)), lf = (a, i) => P4(mix(q[a], hex(p.fg[i]), 0.5)), wm = hex(p.fg[10]); o.belt = M.belt.m.colorize([null, P4(q[3]), P4(q[1]), P4(q[2]), fr(3, 0.35), fr(1, 0.25), P4(mix(q[2], wm, 0.18)), lf(3, 7), lf(1, 8), P4(mix(q[2], wm, 0.3))]); }
  await tick(); if (gone()) return;
  { const full = M.fg.m.colorize(p.fg), c = cv(M.fg.w, M.fg.cut); c.getContext('2d').drawImage(full, 0, 0); full.width = full.height = 0; o.fg = c; }   /* darunter ist der Hügel einfarbig → wird als Fläche gefüllt */
  o.fogA = tint(M.fogA, p.fog); o.fogB = tint(M.fogB, p.fog); o.fogC = tint(M.fogC, p.fog);
  await tick(); if (gone()) return;
  if (lay.valley && img) { const v = compValley(L, img, p); o.valley = v.c; lay.vEXT = v.EXT; lay.vW = v.Wv; lay.vH = v.Hv; }
  for (const n of LAYS) if (o[n]) lay[n][k] = o[n];
  T.have[k] = true;
}
// Tageszeit nachladen und aufbauen (Bild kommt aus dem Browser-Zwischenspeicher, das entpackte Bild wird danach wieder losgelassen)
T.ensure = function (k) {
  if (T.have[k] || T.busy[k] || !T.ready) return; const now = performance.now(); if (T.fail[k] && now - T.fail[k] < 20000) return;
  const tok = T.tok; T.busy[k] = 1;
  loadImg(k).then(img => (tok === T.tok ? buildPhase(T.L, T.lay, T.M, k, img, tok) : null)).catch(e => { T.fail[k] = performance.now(); console.warn(e && e.message); }).then(() => { delete T.busy[k]; delete imgs[k]; });
};
T.build = async function (W, H, onStep) {
  T.ready = false; if (T.lay && T.lay.sky) for (const k of Object.keys(T.have)) freePhase(T.lay, k); if (T.lay && T.lay.back) T.lay.back.width = T.lay.back.height = 0;
  T.have = {}; T.busy = {}; T.fail = {}; T.perf = null; T.lag = 0; T.last = null; T.first = null; const tok = ++T.tok, L = layout(W, H), R = L.R, lay = { sky: {}, cloud: {}, far: {}, mid: {}, ridge: {}, belt: {}, fg: {}, fogA: {}, fogB: {}, fogC: {}, valley: {} }, t0 = performance.now(), times = T.times = [], step = async s => { times.push(s + ':' + Math.round(performance.now() - t0)); if (onStep) onStep(s); await tick(); };
  const O = MH.title, f0 = T.force || (O && O.force), first = SEQ.includes(f0) ? f0 : MH.phaseAt(MH.stage.t || 0).a, pre = loadImg(first); pre.catch(() => { });
  const M = { mt: {}, rdg: {} }; M.cl = buildClouds(L); lay.cloudW = M.cl.w; await step(0.15);
  M.fg = buildFg(L); lay.fgI = M.fg; await step(0.45);
  const bell = t => Math.sin(Math.PI * t); M.fogA = buildFog(L, 3, 20, { sy: 5.5, thr: 0.4, gain: 4, profile: bell }); M.fogB = buildFog(L, 8, 14, { sy: 3.6, thr: 0.5, gain: 5, profile: bell, lv: 2 }); M.fogC = buildFog(L, 5, 26, { sy: 6, thr: 0.38, gain: 3.4, profile: t => smooth(t * 1.7) * (1 - smooth((t - 0.8) * 5) * 0.4) });
  M.belt = buildBelt(L); await step(0.6);
  let im = null; try { im = await pre; } catch (e) { console.warn(e && e.message); for (const k of SEQ) { if (im) break; try { im = await loadImg(k); T.first = k; } catch (e2) { /* nächste */ } } }
  if (tok !== T.tok) return; const fk = im && T.first && !imgsOk[first] ? T.first : first;
  if (!im) lay.valley = null; await buildPhase(L, lay, M, fk, im, tok); if (tok !== T.tok) return; delete imgs[fk];
  await step(0.85);
  lay.gLamp = glow(Math.round(19 * L.g), '#ffc860', 1.5); lay.gFly = glow(R(3), '#e8ff8a', 1.2); lay.gBeacon = glow(R(9), '#fff2c0', 1.3); lay.gHead = glow(22, '#ffe9a0', 1.3); lay.gRed = glow(8, '#ff5a4a', 1.2);
  { const bw = R(70), bh = R(21) | 1, c = lay.beam = cv(bw, bh), g = c.getContext('2d'), imd = g.createImageData(bw, bh), D = imd.data, mid = bh >> 1; for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const hw = 0.6 * L.f + x * 0.14, d = Math.abs(y - mid) / hw; if (d > 1) continue; const a = stepQ((1 - x / bw) * (1 - d * d) * 0.6 * 5, x, y, 0.4) / 5, j = (y * bw + x) * 4; D[j] = 255; D[j + 1] = 244; D[j + 2] = 200; D[j + 3] = a * 255; } g.putImageData(imd, 0, 0); }
  const Rn = (i, s) => hash(i, s, 91);
  lay.stars = []; for (let i = 0; i < Math.round(W * L.hy / (190 * L.f)); i++) lay.stars.push({ x: Math.floor(Rn(i, 1) * W), y: Math.floor(Math.pow(Rn(i, 2), 1.5) * (L.hy - R(26))), p: Rn(i, 3) * 6.28, s: 0.6 + Rn(i, 4) * 2, b: Rn(i, 5) < 0.14 });
  lay.flies = []; for (let i = 0; i < (L.portrait ? 12 : 18); i++) lay.flies.push({ x: Rn(i, 6) * W, y: L.crestE - R(40) + Rn(i, 7) * R(56), a: 0.2 + Rn(i, 8) * 0.4, b: 0.3 + Rn(i, 9) * 0.5, p: Rn(i, 10) * 6.28, c: 0.7 + Rn(i, 11) * 1.4, r: R(6 + Rn(i, 12) * 14) });
  lay.leaf = []; for (let i = 0; i < 7; i++) lay.leaf.push({ p: Rn(i, 13) * 9, d: 7 + Rn(i, 14) * 5, sx: R(-14 + Rn(i, 15) * 44), sw: R(4 + Rn(i, 16) * 6), col: i % 2 ? '#e8a04a' : '#d86a3a' });
  lay.tmp = cv(104, 80); lay.bus = carSet(BUS); lay.cars = CARS.map(carSet); lay.ghost = [ghostSprite(false), ghostSprite(true)];
  lay.walk = [{ v: 28.04, a: 31, b: 39.6, s: 0.42 }, { v: 28.96, a: 35, b: 46, s: 0.36 }, { u: 40.96, a: 22, b: 27.8, s: 0.4 }, { v: 28.04, a: 41.2, b: 50, s: 0.47 }, { u: 40.04, a: 29.2, b: 37, s: 0.38 }, { v: 28.96, a: 27, b: 34.5, s: 0.44 }, { u: 40.04, a: 20, b: 27.6, s: 0.34 }].map((d, i) => Object.assign({ o: i * 4.7, seed: 11 + i * 7 }, d));
  T.veh = [{ t: -5, k: 'bus', route: 0 }, { t: -11, k: 0, route: 1 }, { t: -19, k: 1, route: 2 }, { t: -30, k: 2, route: 3 }]; T.ghost = { next: 13, t: -1 }; T.shoot = { next: 9, t: -1 }; T.birds = { next: 4, t: -1 };
  T.L = L; T.lay = lay; T.M = M; await step(1);
  T.ready = true;
  T.readyAt = performance.now();
  // Rest im Hintergrund: Masken, Figuren, dann die übrigen Tageszeiten nur in den Zwischenspeicher des Browsers holen (aufgebaut wird erst kurz vor der Überblendung).
  (async () => {
    try { const mk = await Promise.all([loadImg('A'), loadImg('B')]); if (tok !== T.tok || !lay.valley) return; const x0 = Math.round(IMG_CX - lay.vW / 2), y0 = L.imgTop - lay.vEXT;
      mk.forEach((m, i) => { const c = cv(lay.vW, lay.vH), g = c.getContext('2d'); g.drawImage(m, x0, y0, lay.vW, lay.vH, 0, 0, lay.vW, lay.vH); const d = g.getImageData(0, 0, lay.vW, lay.vH), D = d.data; for (let j = 0; j < D.length; j += 4) D[j + 3] = D[j] > 127 ? 255 : 0; g.putImageData(d, 0, 0); lay[i ? 'maskB' : 'maskA'] = c; }); delete imgs.A; delete imgs.B; } catch (e) { console.warn(e && e.message); }
    try { const PA = window.PEOPLEART; if (PA && PA.hires && PA.random) { const FK2 = 2 * (PA.FIG || 0.54); for (const w of lay.walk) { const look = PA.random(w.seed), sp = { f: [], b: [] }, onB = w.u !== undefined;
        for (const [key, dir] of [['f', onB ? FIGDIR.vF : FIGDIR.uF], ['b', onB ? FIGDIR.vB : FIGDIR.uB]]) { for (let fr = 0; fr < 4; fr++) { sp[key].push(shadeFig(PA.hires(look, 'walk', dir, fr, FK2))); await new Promise(r => setTimeout(r, 25)); if (tok !== T.tok) return; } sp[key].idle = shadeFig(PA.hires(look, 'idle', dir, 0, FK2)); }
        w.sp = sp; } } } catch (e) { console.warn('Titel-Figuren:', e && e.message); }
    for (const k of SEQ) { if (k === fk) continue; await new Promise(r => setTimeout(r, 300)); if (tok !== T.tok) return; try { const r = await fetch(IMG[k] + '?v=' + VER); await r.blob(); } catch (e) { /* dann eben später */ } }
  })();
};
// Spielfigur (PEOPLEART.hires liefert Farbe + Flächenrichtung) mit festem, weichem Licht einfärben
const FIGDIR = { uF: 0, uB: 2, vF: 1, vB: 3 };
function shadeFig(s) { const c = cv(s.w, s.h), g = c.getContext('2d'), id = g.createImageData(s.w, s.h), D = id.data; for (let i = 0, n = s.w * s.h; i < n; i++) { const a = s.a[i]; if (!a) continue; const l = 255 * (0.72 + 0.28 * clamp(-s.nrm[i * 3] * 0.5 - s.nrm[i * 3 + 1] * 0.3 + s.nrm[i * 3 + 2] * 0.8, 0, 1)); D[i * 4] = s.alb[i * 3] * l; D[i * 4 + 1] = s.alb[i * 3 + 1] * l; D[i * 4 + 2] = s.alb[i * 3 + 2] * l; D[i * 4 + 3] = a * 255; } g.putImageData(id, 0, 0); c.ax = s.ax; c.ay = s.ay; return c; }
const imgsOk = {};

// ---------- Zeichnen ----------
T.draw = function (g, t, dt, W, H) {
  const L = T.L, lay = T.lay, R = L.R, O = MH.title, f0 = T.force || (O && O.force);
  const want = {}, forced = SEQ.includes(f0); let d;
  if (forced) { d = { a: f0, b: f0, k: 0 }; want[f0] = 1; } else { d = MH.phaseAt(t - T.lag); const s2 = MH.phaseAt(t - T.lag + 7); want[d.a] = want[d.b] = want[s2.a] = want[s2.b] = 1; }
  for (const q in want) if (!T.have[q]) T.ensure(q);
  let ph = d; if (!T.have[d.a] || !T.have[d.b]) { if (!forced) T.lag += dt; const k0 = T.last && T.have[T.last] ? T.last : Object.keys(T.have)[0]; ph = { a: k0, b: k0, k: 0 }; } else T.last = d.k > 0.5 ? d.b : d.a;
  for (const q of Object.keys(T.have)) if (!want[q] && q !== ph.a && q !== ph.b && !T.busy[q]) freePhase(lay, q);   /* nie mehr als zwei Tageszeiten im Speicher */
  const A = PH[ph.a], B = PH[ph.b], k = ph.k, V = {}; for (const n of NUM) V[n] = lerp(A[n], B[n], k);
  T.phase = ph; const reduce = MH.reduceMotion;
  // Flüssig bleiben (nur Geräte mit Finger-Bedienung): läuft das Bild nach dem Laden zweimal 3 s lang unter 38 Bildern je Sekunde, einmal eine Stufe gröber neu aufbauen (und merken)
  { const pf = T.perf || (T.perf = { t0: 0, n: 0, last: 0 }), now = performance.now(); if (!pf.done && !document.hidden && now - T.readyAt > 2500) { if (!pf.t0 || now - pf.last > 400 || Object.keys(T.busy).length) { pf.t0 = now; pf.n = 0; } else if (++pf.n && now - pf.t0 > 3000) { pf.fps = pf.n * 1000 / (now - pf.t0); const slow = pf.fps < 38 && !MH.stage.hdBias && window.matchMedia && matchMedia('(pointer:coarse)').matches; if (slow && !pf.again) { pf.again = 1; pf.t0 = 0; } else pf.done = 1;   /* nur Handy/Tablet, und erst nach zwei schlechten Messungen hintereinander */
      if (slow && pf.done) { MH.stage.hdBias = 1; try { localStorage.setItem('fogwick_titel_grob', String(Date.now())); } catch (e) { /* egal */ } if (MH.stage.onResize) setTimeout(MH.stage.onResize, 0); } } pf.last = now; } }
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
  if (V.star > 0.02) { g.fillStyle = '#fff'; for (const s of lay.stars) { if (Math.hypot(s.x - L.moon.x, s.y - L.moon.y) < L.moon.r + 5) continue; const a = V.star * (0.45 + 0.55 * Math.sin(t * s.s + s.p)); if (a < 0.08) continue; g.globalAlpha = Math.min(1, a); g.fillRect(s.x, s.y, s.b ? 2 : 1, s.b ? 2 : 1); if (s.b && a > 0.75) { g.globalAlpha = a * 0.5; g.fillRect(s.x - 2, s.y, 6, 2); g.fillRect(s.x, s.y - 2, 2, 6); } } g.globalAlpha = 1; }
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
  if (V.lampK > 0.05) {
    const an = t * 0.55, cs = Math.cos(an), sn = Math.sin(an), bw = lay.beam.width, bh = lay.beam.height, len = Math.round(Math.abs(cs) * bw), gr = (lay.gBeacon.width - 1) / 2;
    g.globalCompositeOperation = 'lighter';
    if (len > 3) { g.globalAlpha = V.lampK * 0.55; if (cs > 0) g.drawImage(lay.beam, bx, by - (bh >> 1), len, bh); else { g.save(); g.translate(bx + 1, by - (bh >> 1)); g.scale(-1, 1); g.drawImage(lay.beam, 0, 0, len, bh); g.restore(); } }
    g.globalAlpha = V.lampK * (0.5 + 0.5 * Math.max(0, sn)); g.drawImage(lay.gBeacon, bx - gr, by - gr);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#fffbe0'; g.fillRect(bx, by, bs, bs);
  }
  // Fahne am Mast der Sternwarte (nach dem Lichtkegel): eine ruhige Welle, heller Streifen, dunkler Rand. Liegt sie unter den Knöpfen oben (Handy quer), bleibt sie weg statt als Rest hervorzuschauen.
  { const fw = R(7), fh = R(4), wy = by + R(3.2); if (L.portrait || wy * innerHeight / H > 62) { const n = V.pnight * 0.45, dim = c => U.rgb(mix(c, [60, 70, 130], n)), tuch = dim([38, 158, 146]), lite = dim([255, 208, 92]), dk = dim([20, 40, 62]), s0 = Math.round(fh * 0.38), s1 = Math.max(1, Math.round(fh * 0.26));
    for (let i = 0; i <= fw; i++) { const y = wy + (reduce ? 0 : Math.round(Math.sin(t * 2.6 - i / fw * 4.2) * (i / fw) * R(0.8))); g.fillStyle = dk; g.fillRect(bx + bs + i, y - 1, 1, fh + 2); if (i === fw) break; g.fillStyle = tuch; g.fillRect(bx + bs + i, y, 1, fh); g.fillStyle = lite; g.fillRect(bx + bs + i, y + s0, 1, s1); } } }
  g.fillStyle = Math.sin(t * 3.1) > 0.2 ? '#ff5a4a' : '#7a2a2a'; g.fillRect(bx, by - bs, bs, bs);
  const vx = off(0.62) + Math.round((W + Math.ceil(L.P * 0.62) + 2 - (lay.vW || 0)) / 2), vyy = L.vy - (lay.vEXT || 0);
  if (lay.valley) { X(lay.valley, vx, vyy); drawTown(g, t, dt, vx, vyy, V, ph); X(lay.belt, off(0.62), L.vy - T.M.belt.up); }
  else { g.fillStyle = U.rgb(mix(hex(A.fg[2]), hex(B.fg[2]), k)); g.fillRect(0, L.vy, W, H - L.vy); }
  tile(lay.fogB, 512, t * 2 * f + off(0.5) + 70, L.vy - R(15), 0.4 * fogMul);   /* dünner Dunst zieht über den Baumgürtel */
  tile(lay.fogA, 512, -t * 3.4 * f + off(0.5) + 190, L.vy - R(1), 0.45 * fogMul);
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
// Rauchwölkchen: Form und Licht wie rauchBild() in js/render.js, drei nahe Töne je Tageszeit (Schatten, Mitte, Licht)
const PUFF = { takt: 2.6, life: 7, ton: { dusk: [[150, 122, 134], [172, 142, 146], [198, 166, 158]], night: [[62, 72, 104], [74, 86, 120], [90, 104, 138]], dawn: [[176, 164, 176], [198, 184, 188], [220, 204, 200]], day: [[188, 194, 196], [210, 214, 212], [232, 234, 230]] }, b: {} };
const PBALL = [[[0, 0, 0.78], [0.62, 0.2, 0.52], [-0.6, 0.24, 0.5], [0.16, -0.42, 0.52]], [[0, 0, 0.76], [-0.62, 0.12, 0.54], [0.58, 0.3, 0.46], [-0.2, -0.44, 0.5]], [[0, 0.04, 0.8], [0.56, -0.16, 0.5], [-0.58, 0.26, 0.48], [-0.1, -0.4, 0.48]], [[0, 0, 0.78], [-0.56, -0.14, 0.5], [0.6, 0.24, 0.5], [0.24, 0.34, 0.5]]];
function puffBild(k, form) { const id = k + form; if (PUFF.b[id]) return PUFF.b[id]; const N = 24, G = 15, m = N * 2, c = cv(m, m), x = c.getContext('2d'), im = x.createImageData(m, m), D = im.data, C = PUFF.ton[k], st = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  for (let v = 0; v < m; v++) for (let u = 0; u < m; u++) { let d = -1e9, l = -9; for (const [a, b, q] of PBALL[form]) { const r = q * G, dx = u + 0.5 - N - a * G, dy = (v + 0.5 - N - b * G) * 1.08, e = Math.sqrt(dx * dx + dy * dy), h = (-dx * 0.5 - dy) / r; if (r - e > d) d = r - e; if (e < r + 3 && h > l) l = h; }
    const al = st(-5, 4, d); if (al <= 0) continue; const w0 = 1 - st(-0.5, 0, l), w2 = st(0.25, 0.75, l), o = (v * m + u) * 4; for (let j = 0; j < 3; j++) D[o + j] = C[0][j] * w0 + C[1][j] * (1 - w0 - w2) + C[2][j] * w2; D[o + 3] = 255 * al; }
  x.putImageData(im, 0, 0); return (PUFF.b[id] = c); }
// in halben Punkten fertig verkleinert (rund 20 Größen): beim Zeichnen muss nichts mehr umgerechnet werden
function puffKlein(k, form, n) { const id = k + form + '_' + n; if (PUFF.b[id]) return PUFF.b[id]; const c = cv(n + 2, n + 2), x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(puffBild(k, form), 1, 1, n, n); return (PUFF.b[id] = c); }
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
    if (!w.sp) continue; const span = w.b - w.a, per = span / w.s, cyc = 2 * per + 9, q = ((t + w.o * 3) % cyc + cyc) % cyc; let pos, idle = false, back = false;
    if (q < per) pos = w.a + q * w.s; else if (q < per + 4.5) { pos = w.b; idle = true; } else if (q < 2 * per + 4.5) { pos = w.b - (q - per - 4.5) * w.s; back = true; } else { pos = w.a; idle = true; back = true; }
    const onB = w.u !== undefined, p = onB ? P(w.u, pos) : P(pos, w.v); if (p[1] < yMin || p[0] < 30 || p[0] > lay.vW - 30) continue;
    const set = w.sp[back ? 'b' : 'f'], im = idle || MH.reduceMotion ? set.idle : set[Math.floor(t * 6 + w.o) & 3], x = Math.round(p[0]) - im.ax, y = Math.round(p[1]) - im.ay;
    const tmp = masked(lay, im.width, im.height, tg => { tg.drawImage(im, 0, 0); if (nightK > 0) { tg.globalCompositeOperation = 'source-atop'; tg.globalAlpha = nightK * 0.55; tg.fillStyle = '#0a1030'; tg.fillRect(0, 0, im.width, im.height); tg.globalAlpha = 1; tg.globalCompositeOperation = 'source-over'; } }, x, y, onB ? lay.maskB : lay.maskA);
    g.drawImage(tmp, 0, 0, im.width, im.height, vx + x, vy + y, im.width, im.height);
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
    /* 61-TITEL: derselbe ruhige, runde Rauch wie im Spiel (js/render.js, 61-RAUCH): je Schornstein im festen Takt ein Wölkchen, weich verschoben. Hängt nur an der Zeit t, merkt sich nichts. */
    const gs = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true;
    SMOKE.forEach((s, i) => { const tk = t + i * 1.13, n0 = Math.floor(tk / PUFF.takt);
      for (let n = n0; n >= 0 && tk - n * PUFF.takt < PUFF.life; n--) { const q = tk - n * PUFF.takt, a = q / PUFF.life, al = 0.72 * Math.min(1, a / 0.14) * Math.min(1, (1 - a) / 0.7); if (al < 0.02) continue;
        const px = s[0] - x0 + q * 5 + q * q * 0.35, py = s[1] - y0 - q * 7 + q * q * 0.2, hz = clamp((py - lay.vEXT) / L.R(9), 0, 1); if (hz <= 0) continue;   /* oben löst er sich im Dunst am Waldrand auf */
        const r = (1.8 + a * 3.2) * 3.2, f = (n + i) & 3, put = (k, m) => { if (m > 0.01) { g.globalAlpha = al * hz * m; const b = puffKlein(k, f, Math.round(r * 2)); g.drawImage(b, vx + px - b.width / 2, vy + py - b.width / 2); } }; put(ph.a, 1); put(ph.b, ph.k); } });
    g.imageSmoothingEnabled = gs;
    g.globalAlpha = 1;
  }
}
T.layout = layout;
})();
