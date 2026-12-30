// Fogwick – Logo: eigene Strich-Buchstaben, auf Pixel gerastert, mit Neon-Schild 1985
(function () {
'use strict';
const MH = window.MH, U = MH.u, { clamp, cv, hex, bay, glow } = U;
const ell = (cx, cy, rx, ry, n) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; };
const GL = {
  F: { w: 0.95, s: [{ p: [[0, 0], [0, 1.62]] }, { p: [[0, 1.62], [0.95, 1.62]] }, { p: [[0, 0.9], [0.7, 0.9]] }] },
  g: { w: 0.86, s: [{ c: 1, closed: 1, p: ell(0.42, 0.5, 0.42, 0.5, 14) }, { c: 1, p: [[0.86, 1.0], [0.86, 0.4], [0.86, -0.22], [0.68, -0.5], [0.4, -0.56], [0.12, -0.44]] }] },
  c: { w: 0.76, s: [{ c: 1, p: [[0.74, 0.8], [0.58, 0.96], [0.36, 1.0], [0.12, 0.86], [0, 0.5], [0.12, 0.14], [0.36, 0], [0.58, 0.04], [0.74, 0.2]] }] },
  k: { w: 0.7, s: [{ p: [[0, 1.7], [0, 0]] }, { p: [[0.03, 0.42], [0.64, 1.0]] }, { p: [[0.26, 0.64], [0.7, 0]] }] },
  1: { w: 0.36, s: [{ p: [[0.04, 0.76], [0.3, 1.0], [0.3, 0]] }] },
  9: { w: 0.6, s: [{ c: 1, closed: 1, p: ell(0.3, 0.7, 0.25, 0.29, 12) }, { c: 1, p: [[0.55, 0.7], [0.54, 0.4], [0.44, 0.14], [0.26, 0.0], [0.06, 0.06]] }] },
  M: { w: 1.5, s: [{ p: [[0, 0], [0, 1.62]] }, { p: [[0, 1.62], [0.75, 0.52], [1.5, 1.62]] }, { p: [[1.5, 1.62], [1.5, 0]] }] },
  i: { w: 0.02, s: [{ p: [[0, 0], [0, 1.0]] }], dot: [0, 1.56] },
  s: { w: 0.7, s: [{ c: 1, p: [[0.67, 0.8], [0.5, 0.98], [0.24, 0.98], [0.05, 0.8], [0.13, 0.6], [0.36, 0.5], [0.58, 0.4], [0.66, 0.2], [0.48, 0.02], [0.22, 0.02], [0.02, 0.19]] }] },
  t: { w: 0.66, s: [{ c: 1, p: [[0.26, 1.5], [0.26, 0.9], [0.26, 0.32], [0.34, 0.08], [0.52, 0.01], [0.68, 0.1]] }, { p: [[-0.06, 1.0], [0.62, 1.0]] }] },
  h: { w: 0.74, s: [{ p: [[0, 1.7], [0, 0]] }, { c: 1, p: [[0, 0.6], [0.14, 0.9], [0.4, 1.0], [0.64, 0.9], [0.74, 0.62], [0.74, 0.3], [0.74, 0]] }] },
  o: { w: 0.88, s: [{ c: 1, closed: 1, p: ell(0.44, 0.5, 0.44, 0.5, 14) }] },
  l: { w: 0.24, s: [{ c: 1, p: [[0, 1.7], [0, 0.9], [0, 0.32], [0.06, 0.09], [0.24, 0.01]] }] },
  w: { w: 1.3, s: [{ p: [[0, 1.0], [0.3, 0], [0.65, 0.84], [1.0, 0], [1.3, 1.0]] }] },
  "'": { w: 0.1, s: [{ p: [[0.1, 1.0], [0.02, 0.7]] }] },
  8: { w: 0.6, s: [{ c: 1, closed: 1, p: ell(0.3, 0.75, 0.21, 0.23, 12) }, { c: 1, closed: 1, p: ell(0.3, 0.26, 0.27, 0.26, 12) }] },
  5: { w: 0.6, s: [{ p: [[0.56, 1.0], [0.12, 1.0], [0.07, 0.56]] }, { c: 1, p: [[0.07, 0.56], [0.3, 0.63], [0.52, 0.52], [0.58, 0.3], [0.46, 0.07], [0.24, 0.0], [0.03, 0.1]] }] },
};
function smoothPts(p, closed) { // Catmull-Rom
  const out = [], n = p.length, at = i => closed ? p[(i % n + n) % n] : p[clamp(i, 0, n - 1)];
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); for (let k = 0; k < 6; k++) { const t = k / 6, t2 = t * t, t3 = t2 * t; out.push([0.5 * (2 * b[0] + (c[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * t3), 0.5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * t3)]); } }
  out.push(closed ? out[0] : p[n - 1]); return out;
}
const KERN = { Fo: -0.25 };   /* 59: unter dem F-Balken ist Luft, darum rückt das o heran – Abstand wie bei den anderen Buchstaben */
// Text → Strecken in Pixeln (y nach unten); gibt Breite zurück
function segsOf(text, xh, gap, shear, x0, base, arc) {
  const segs = [], dots = []; let x = x0; const n = text.length;
  for (let i = 0; i < n; i++) {
    const G = GL[text[i]]; if (!G) { x += xh * 0.5; continue; }
    const dy = arc ? Math.round(arc * Math.pow((i - (n - 1) / 2) / ((n - 1) / 2), 2)) : 0;
    const map = q => [x + (q[0] + (shear || 0) * q[1]) * xh, base + dy - q[1] * xh];
    for (const s of G.s) { const pts = (s.c ? smoothPts(s.p, s.closed) : s.p).map(map); for (let k = 0; k < pts.length - 1; k++) segs.push([pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], i]); }
    if (G.dot) dots.push(map(G.dot));
    x += (G.w + gap + (KERN[text.substr(i, 2)] || 0)) * xh;
  }
  return { segs, dots, x1: x - gap * xh };
}
function distField(w, h, segs, mg) {
  const d = new Float32Array(w * h).fill(1e9); mg = mg || 8;
  for (const s of segs) {
    const x0 = Math.max(0, Math.floor(Math.min(s[0], s[2]) - mg)), x1 = Math.min(w - 1, Math.ceil(Math.max(s[0], s[2]) + mg)), y0 = Math.max(0, Math.floor(Math.min(s[1], s[3]) - mg)), y1 = Math.min(h - 1, Math.ceil(Math.max(s[1], s[3]) + mg)), ex = s[2] - s[0], ey = s[3] - s[1], L = ex * ex + ey * ey || 1e-6;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + 0.5 - s[0], py = y + 0.5 - s[1], t = clamp((px * ex + py * ey) / L, 0, 1), dd = Math.hypot(px - ex * t, py - ey * t), i = y * w + x; if (dd < d[i]) d[i] = dd; }
  }
  return d;
}
const LG = MH.logo = { c: null, neon: null, w: 0, h: 0 };
LG.build = function (xh) {   /* 37-TITEL: e = Strichstärke der Kanten; bei großem Logo (HD) wachsen Umriss, Schatten, Leiste und Schild mit, die Form bleibt */
  const e = Math.max(1, Math.round(xh / 15)), r = xh * 0.2, gap = 0.6, pad = 3 + 2 * e, base = pad + Math.round(1.7 * xh + r) + 1, arc = Math.max(1, Math.round(xh * 0.16));
  const T = segsOf('Fogwick', xh, gap, 0, pad + r + 1, base, arc), tw = Math.ceil(T.x1 + r + 1 + pad);
  const nh = Math.round(xh * 0.92), N = segsOf('1985', nh, 0.34, 0.2, 0, 0, 0), plateW = Math.round(N.x1 + nh * 0.2) + 3 + 8 * e, plateH = nh + 1 + 8 * e, plateX = tw - plateW - 2 * e - Math.round(xh * 0.2), plateY = base + arc + Math.round(r) + 2 * e;
  const w = tw, h = plateY + plateH + 5 * e, c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), D = im.data;
  const d = distField(w, h, T.segs, r + 2 * e + 3), ink = new Uint8Array(w * h), I = (x, y) => x >= 0 && y >= 0 && x < w && y < h ? ink[y * w + x] : 0;
  for (let i = 0; i < w * h; i++) ink[i] = d[i] <= r ? 1 : 0;
  // Umriss (2 Ringe)
  const ring = new Uint8Array(w * h);
  if (e === 1) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (ink[y * w + x]) continue; let n1 = 0, n2 = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { if (!I(x + a, y + b)) continue; if (Math.abs(a) <= 1 && Math.abs(b) <= 1) n1 = 1; else if (Math.abs(a) + Math.abs(b) <= 3) n2 = 1; } ring[y * w + x] = n1 ? 1 : n2 ? 2 : 0; } }
  else for (let i = 0; i < w * h; i++) if (!ink[i]) ring[i] = d[i] <= r + e + 0.3 ? 1 : d[i] <= r + 2 * e + 0.1 ? 2 : 0;
  const put = (x, y, col, a) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const j = (y * w + x) * 4, A = a === undefined ? 1 : a, ia = D[j + 3] / 255, oa = A + ia * (1 - A); if (oa <= 0) return; for (let q = 0; q < 3; q++) D[j + q] = (col[q] * A + D[j + q] * ia * (1 - A)) / oa; D[j + 3] = oa * 255; };
  const box = (x, y, ww, hh, col, a) => { for (let b = 0; b < hh; b++) for (let q = 0; q < ww; q++) put(x + q, y + b, col, a); };
  const top = base - 1.7 * xh - r, bot = base + arc + r;
  // Schatten
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (ink[y * w + x] || ring[y * w + x]) put(x + 2 * e, y + 3 * e, [24, 10, 34], 0.5);
  // Unterstrich (Neon-Bernstein) von links bis vor das Schild
  const uy = plateY + Math.round(plateH * 0.42), ux0 = pad + 2 * e, ux1 = plateX - 5 * e;
  for (let x = ux0; x <= ux1; x++) { const tt = (x - ux0) / (ux1 - ux0); box(x, uy + 2 * e, 1, e, [42, 18, 32], 0.9); box(x, uy - e, 1, e, [74, 36, 24]); box(x, uy, 1, e, tt > 0.97 ? [255, 190, 90] : [255, 244, 200]); box(x, uy + e, 1, e, [255, 150, 60]); }
  { const sx = ux0 - 4 * e, sy = uy; for (const [a, b] of [[0, -3], [0, -2], [0, 3], [-3, 0], [-2, 0], [3, 0], [2, 0], [0, 2], [0, 1], [0, -1], [-1, 0], [1, 0]]) box(sx + a * e, sy + b * e, e, e, [255, 240, 190]); box(sx, sy, e, e, [255, 255, 255]); }
  // Buchstaben
  const B1 = [255, 250, 228], B2 = [255, 230, 164], B3 = [255, 196, 108], B4 = [244, 152, 72], hl = e, In = (x, y, a, b) => { for (let q = 1; q <= hl; q++) if (!I(x + a * q, y + b * q)) return false; return true; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (ring[i] === 2) put(x, y, [42, 18, 32]); else if (ring[i] === 1) put(x, y, [78, 38, 24]);
    if (!ink[i]) continue;
    const t = clamp((y - top) / (bot - top), 0, 1), b = (bay(x, y) - 0.5) * (e > 1 ? 0.06 : 0.2) + (e > 1 ? 0 : 0.05); let col = t + b < 0.34 ? B1 : t + b < 0.58 ? B2 : t + b < 0.8 ? B3 : B4;
    if (!In(x, y, 0, -1)) col = [255, 255, 255]; else if (!In(x, y, 0, 1)) col = [196, 106, 44]; else if (!In(x, y, 1, 0)) col = [226, 150, 70]; else if (!In(x, y, -1, 0) && t < 0.6) col = [255, 255, 244];
    put(x, y, col);
  }
  // Schild für 1985
  const rr = (x, y, ww, hh, col, rad) => { for (let b = 0; b < hh; b++) for (let a = 0; a < ww; a++) { const cx = a < rad ? rad - a : a >= ww - rad ? a - (ww - rad - 1) : 0, cy = b < rad ? rad - b : b >= hh - rad ? b - (hh - rad - 1) : 0; if (e === 1 ? cx + cy > rad + 0.5 : Math.hypot(cx, cy) > rad + 0.3) continue; put(x + a, y + b, col); } };
  rr(plateX + 2 * e, plateY + 3 * e, plateW, plateH, [24, 10, 34], 3 * e); if (e === 1) { /* alter Stand: Schatten unter dem Schild unsichtbar */ } 
  rr(plateX - e, plateY - e, plateW + 2 * e, plateH + 2 * e, [42, 18, 32], 4 * e); rr(plateX, plateY, plateW, plateH, [150, 96, 56], 3 * e); rr(plateX + e, plateY + e, plateW - 2 * e, plateH - 2 * e, [58, 26, 52], 2 * e); rr(plateX + 2 * e, plateY + 2 * e, plateW - 4 * e, plateH - 4 * e, [40, 16, 44], 2 * e);
  if (e > 1) { box(plateX + 3 * e, plateY, plateW - 6 * e, 1, [196, 140, 84]); box(plateX + 3 * e, plateY + plateH - 1, plateW - 6 * e, 1, [104, 62, 40]); }
  for (const [a, b] of [[3, 3], [plateW / e - 4, 3], [3, plateH / e - 4], [plateW / e - 4, plateH / e - 4]]) { box(plateX + Math.round(a * e), plateY + Math.round(b * e), e, e, [214, 160, 92]); if (e > 1) put(plateX + Math.round(a * e), plateY + Math.round(b * e), [255, 226, 160]); }
  // Ketten zum Schriftzug
  for (const cx of [plateX + 6 * e, plateX + plateW - 7 * e]) for (let y = plateY - 2 * e; y > plateY - 9 * e; y--) { if (I(cx, y) || ring[y * w + cx]) break; const lk = Math.floor(y / e) & 1; box(cx, y, e, 1, lk ? [214, 160, 92] : [110, 70, 44]); if (e > 1 && lk) { put(cx - 1, y, [150, 100, 60]); put(cx + e, y, [150, 100, 60]); } }
  g.putImageData(im, 0, 0);
  // Neon 1985 (eigene Ebene zum Flackern)
  const nw = N.x1, nx = plateX + Math.round((plateW - nw - nh * 0.2) / 2), ny = plateY + Math.round((plateH + nh) / 2);
  const core = Math.max(0.8, nh * 0.065), ow = e === 1 ? 1 : e * 0.8, gw = 5 * e, NS = N.segs.map(s => [s[0] + nx, s[1] + ny, s[2] + nx, s[3] + ny]), nd = distField(w, h, NS, core + ow + gw + 3);
  const mk = fn => { const c2 = cv(w, h), g2 = c2.getContext('2d'), im2 = g2.createImageData(w, h), D2 = im2.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = fn(nd[y * w + x], x, y); if (!v) continue; const j = (y * w + x) * 4; D2[j] = v[0]; D2[j + 1] = v[1]; D2[j + 2] = v[2]; D2[j + 3] = v[3]; } g2.putImageData(im2, 0, 0); return c2; };
  LG.neonOn = mk(dd => dd < core ? [255, 240, 248, 255] : dd < core + ow ? [255, 96, 176, 255] : null);
  LG.neonOff = mk(dd => dd < core ? [150, 70, 110, 255] : dd < core + ow ? [92, 34, 76, 255] : null);
  LG.neonGlow = mk((dd, x, y) => { if (dd < core + ow || dd > core + ow + gw) return null; const a = Math.floor((1 - (dd - core - ow) / gw) * 0.75 * 4 + bay(x, y)) / 4; return a > 0 ? [255, 60, 150, a * 255] : null; });
  LG.sub = { x: pad, y: uy + 4 * e, w: plateX - pad - 5 * e, h: plateY + plateH - uy - 4 * e }; LG.c = c; LG.w = w; LG.h = h; LG.dots = T.dots.map(p => [Math.round(p[0]), Math.round(p[1])]); LG.gDot = glow(Math.round(xh * 0.55), '#ffd870', 1.4); LG.xh = xh; LG.rDot = Math.max(1, Math.round(r * 0.75)); LG.e = e;
  // Lichtpunkt des i als kleines Bild
  { const s = LG.rDot * 2 + 1 + 2 * e, dc = LG.dot = cv(s, s), dg = dc.getContext('2d'); const m = (s - 1) / 2; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const q = Math.hypot(x - m, y - m); if (q <= LG.rDot + 0.3 + e) { dg.fillStyle = q <= LG.rDot - 0.6 * e ? '#fffbe0' : q <= LG.rDot + 0.4 ? '#ffd870' : '#4e2618'; dg.fillRect(x, y, 1, 1); } } }
  return LG;
};
LG.size = function (L) { if (L.f) return L.portrait ? clamp(Math.floor((L.W - 14 * L.f) / 10.4), 20, 52) : clamp(Math.floor(Math.min(L.hy * 0.62 / 2.9, (L.W * 0.5) / 10.4)), 20, 52);   /* 37-TITEL: HD */
  return L.portrait ? clamp(Math.floor((L.W - 14) / 10.4), 9, 17) : clamp(Math.floor(L.hy * 0.5 / 2.9), 9, 17); };
LG.place = function (W, H, L) { if (L.f) { const sc = (MH.stage.hd && MH.stage.hd.scale) || 1, y = L.portrait ? Math.max(8, Math.round(60 / sc)) : Math.round(3 * L.f) - 2; let x = Math.round((W - LG.w) / 2);   /* 37-TITEL: HD */
    if (!L.portrait) { const hud = document.getElementById('hud'), r = hud && hud.getBoundingClientRect(); if (r && r.width && r.left / sc < x + LG.w + 6 && r.bottom / sc > y) x = Math.max(2, Math.floor(r.left / sc) - LG.w - 8); }   /* Querformat am Handy: Logo links neben die Knöpfe oben rechts */
    return { x, y }; }
  return { x: Math.round((W - LG.w) / 2), y: L.portrait ? Math.max(8, Math.round(60 / (MH.stage.scale || 2))) : 3 }; };
LG.draw = function (g, t, W, H, L, V) {
  if (!LG.c) return; const p = LG.place(W, H, L), x = p.x, y = p.y;
  g.drawImage(LG.c, x, y);
  // Neon: meistens an, selten kurzes Flackern
  const cyc = t % 11.5; let on = 1; if (cyc > 9.6 && cyc < 10.5) on = (Math.floor(cyc * 17) % 3 === 0) ? 0.15 : 1;
  g.drawImage(LG.neonOff, x, y);
  g.globalAlpha = on; g.drawImage(LG.neonOn, x, y);
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = on * (0.55 + 0.25 * (V ? V.pnight : 0) + 0.08 * Math.sin(t * 2.3)); g.drawImage(LG.neonGlow, x, y);
  // i-Punkt: warmes Licht
  for (const d of LG.dots) { const pu = 0.6 + 0.3 * Math.sin(t * 1.7) + 0.1 * Math.sin(t * 7.1); g.globalAlpha = pu * 0.9; const r = (LG.gDot.width - 1) / 2; g.drawImage(LG.gDot, x + d[0] - r, y + d[1] - r); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  for (const d of LG.dots) { const s = (LG.dot.width - 1) / 2; g.drawImage(LG.dot, x + d[0] - s, y + d[1] - s); }
};
})();
