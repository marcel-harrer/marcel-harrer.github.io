// aktivitaet-art.js – Requisiten für Freizeit-Aktivitäten der Bewohner (Agent AKT).
// Malt Requisiten Pixel für Pixel in eine Kopie des Figuren-Bildes (gleiches Format wie PEOPLEART: alb/nrm/emi linear, a, spec),
// damit Licht, Nacht, Lampen und Verdeckung durch Häuser genauso wirken wie bei der Figur selbst.
// AKTART.compose(base, prop, dir, ph, o) -> neues Bild. dir: 0 = +x (rechts unten), 1 = +y (links unten), 2 = -y (rechts oben), 3 = -x (links oben).
(() => {
'use strict';
const LC = {};
const lin = h => LC[h] || (LC[h] = [1, 3, 5].map(i => Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2)));
const WV = [[1, 0], [0, 1], [0, -1], [-1, 0]];                       // Blickrichtung in der Welt
const scr = (wx, wy) => [wx - wy, (wx + wy) / 2];                     // Welt → Bildschirm (isometrisch)
const FW = WV.map(v => scr(v[0], v[1])), SD = WV.map(v => scr(-v[1], v[0]));   // vorwärts / seitwärts (am Boden)
const N_UP = [0, 0.15, 0.99], N_FR = [0, 0.75, 0.66], N_SIDE = [0.6, 0.5, 0.62];
const hsh = (n, k) => { let a = Math.imul((n | 0) ^ 0x9e3779b9, 2654435761) ^ Math.imul(k + 7, 40503); a ^= a >>> 15; return (a >>> 0) / 4294967296; };
const pickC = (arr, n, k) => arr[(hsh(n, k) * arr.length) | 0];

// ---------- Leinwand ----------
// KF: Größe der Figuren gegenüber der alten Grundgröße (PEOPLEART.FIG). Alle Requisiten sind in alten Bildpunkten gezeichnet und werden über
// die Grund-Helfer (canvas, blit, blitTop, sampleC, px) im selben Maß verkleinert – Fahrräder, Boote, Schlitten … passen so wieder zur Figur.
let KF = 1; const kc = v => v > 0 ? Math.ceil(v * KF) : 0;
function canvas(base, L, T, Rr, B) {
  if (KF !== 1) { L = kc(L); T = kc(T); Rr = kc(Rr); B = kc(B); }
  const w = base.w + L + Rr, h = base.h + T + B, n = w * h;
  return { w, h, ax: base.ax + L, ay: base.ay + T, alb: new Float32Array(n * 3), nrm: new Float32Array(n * 3), emi: new Float32Array(n * 3), a: new Float32Array(n), spec: new Float32Array(n) };
}
// Figur hineinkopieren (dx/dy Versatz; keep = nur Zeilen bis so weit über den Füßen; tint = Wasser-Färbung der untersten Zeilen)
function blit(s, base, dx, dy, keep, tint) {
  if (KF !== 1) { dx = Math.round((dx || 0) * KF); dy = Math.round((dy || 0) * KF); if (keep != null) keep = Math.round(keep * KF); if (tint) tint = { c: tint.c, k: tint.k, rows: Math.max(1, Math.round(tint.rows * KF)) }; }
  const ox = s.ax - base.ax + (dx | 0), oy = s.ay - base.ay + (dy | 0), cut = keep == null ? 1e9 : base.ay - keep;
  for (let y = 0; y < base.h; y++) {
    if (y > cut) break; const ty = y + oy; if (ty < 0 || ty >= s.h) continue;
    const wt = tint && cut - y < tint.rows ? (1 - (cut - y) / tint.rows) * tint.k : 0;
    for (let x = 0; x < base.w; x++) {
      const i = y * base.w + x, a = base.a[i]; if (a <= 0.02) continue; const tx = x + ox; if (tx < 0 || tx >= s.w) continue;
      const o = ty * s.w + tx, i3 = i * 3, o3 = o * 3;
      for (let k = 0; k < 3; k++) { s.alb[o3 + k] = base.alb[i3 + k] * (1 - wt) + (tint ? tint.c[k] : 0) * wt; s.nrm[o3 + k] = base.nrm[i3 + k]; s.emi[o3 + k] = base.emi[i3 + k]; }
      s.a[o] = a; s.spec[o] = base.spec[i];
    }
  }
}
const sampleC = (b, x, y) => { x = Math.round(x * KF); y = Math.round(y * KF); for (let k = 0; k < 4; k++) { const X = b.ax + x + (k & 1 ? 1 : 0) - (k & 2 ? 1 : 0), Y = b.ay + y, i = Y * b.w + X; if (b.a[i] > 0.5) return [b.alb[i * 3], b.alb[i * 3 + 1], b.alb[i * 3 + 2]]; } return lin('#3a4a6a'); };
const topOf = b => { for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (b.a[y * b.w + x] > 0.5) return y; return 0; };
// nur Kopf/Oberkörper (n Zeilen ab Scheitel), unterste Zeile landet auf Höhe yb (relativ zu den Füßen) – für Boot, Schwimmen, Schlitten
function blitTop(s, base, n, yb, tint, dx) { if (KF !== 1) { const t = topOf(base), last = t + n - 1, k0 = KF;   /* n kommt schon aus der echten Figurenhöhe */ if (tint) tint = { c: tint.c, k: tint.k, rows: Math.max(1, Math.round(tint.rows * KF)) }; dx = Math.round((dx || 0) * KF); yb = Math.round(yb * KF); KF = 1; try { blit(s, base, dx, yb - (last - base.ay), base.ay - last, tint); } finally { KF = k0; } return; }
  const t = topOf(base), last = t + n - 1; blit(s, base, dx || 0, yb - (last - base.ay), base.ay - last, tint); }
// ein Bildpunkt relativ zu den Füßen; m: 0 = drüber, 1 = nur wo keine Figur ist (dahinter)
function px(s, x, y, col, o) {
  const X = Math.round(s.ax + x * KF), Y = Math.round(s.ay + y * KF);
  if (KF > 1) { const X1 = Math.max(X + 1, Math.round(s.ax + (x + 1) * KF)), Y1 = Math.max(Y + 1, Math.round(s.ay + (y + 1) * KF)); for (let yy = Y; yy < Y1; yy++) for (let xx = X; xx < X1; xx++) px0(s, xx, yy, col, o); return; }   // 31-HDFIG: in der HD-Fassung (KF > 1) die ganze Fläche des alten Punktes füllen, sonst bleiben Lücken
  px0(s, X, Y, col, o);
}
function px0(s, X, Y, col, o) {   // 31-HDFIG: ein Bildpunkt in Bild-Koordinaten
  if (X < 0 || Y < 0 || X >= s.w || Y >= s.h) return;
  const i = Y * s.w + X; o = o || {}; if (o.u && s.a[i] > 0.5) return;
  const c = typeof col === 'string' ? lin(col) : col, n = o.n || N_FR, al = o.al == null ? 1 : o.al, i3 = i * 3;
  if (al < 1 && s.a[i] > 0) { for (let k = 0; k < 3; k++) s.alb[i3 + k] = s.alb[i3 + k] * (1 - al) + c[k] * al; s.a[i] = Math.max(s.a[i], al); return; }
  s.alb[i3] = c[0]; s.alb[i3 + 1] = c[1]; s.alb[i3 + 2] = c[2]; s.nrm[i3] = n[0]; s.nrm[i3 + 1] = n[1]; s.nrm[i3 + 2] = n[2];
  const e = o.e; s.emi[i3] = e ? e[0] : 0; s.emi[i3 + 1] = e ? e[1] : 0; s.emi[i3 + 2] = e ? e[2] : 0; s.a[i] = al; s.spec[i] = o.sp || 0.08;
}
function line(s, x0, y0, x1, y1, col, o) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 1.4)); for (let k = 0; k <= n; k++) { const t = k / n; px(s, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, typeof col === 'function' ? col(t) : col, o); } }
// flache Fläche am Boden (Ellipse in Weltmaßen, rx entlang f, ry entlang Seite) – fn(u,v) liefert Farbe oder null
function ground(s, cx, cy, dir, rx, ry, fn, o) {
  const f = FW[dir], sd = SD[dir];
  for (let u = -rx; u <= rx; u += 0.45) for (let v = -ry; v <= ry; v += 0.45) {
    const q = (u / rx) ** 2 + (v / ry) ** 2; if (q > 1) continue; const c = fn(u, v, q); if (!c) continue;
    px(s, cx + f[0] * u + sd[0] * v, cy + f[1] * u + sd[1] * v, c, Object.assign({ n: N_UP, u: 1 }, o));
  }
}
const ell = (s, cx, cy, rx, ry, col, o) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x / (rx + 0.4)) ** 2 + (y / (ry + 0.4)) ** 2 <= 1) px(s, cx + x, cy + y, typeof col === 'function' ? col(x, y) : col, o); };
const front = d => d < 2;   // Blick zum Betrachter

// ---------- Fahrzeuge ----------
function wheel(s, cx, cy, f, r, col, o, spin) {
  for (let k = 0; k < 28; k++) { const q = k / 28 * Math.PI * 2; px(s, cx + f[0] * Math.cos(q) * r, cy + f[1] * Math.cos(q) * r - Math.sin(q) * r, col, o); }
  const q = spin || 0; line(s, cx - f[0] * Math.cos(q) * (r - 1), cy - f[1] * Math.cos(q) * (r - 1) + Math.sin(q) * (r - 1), cx + f[0] * Math.cos(q) * (r - 1), cy + f[1] * Math.cos(q) * (r - 1) - Math.sin(q) * (r - 1), '#9aa2ac', o);
  px(s, cx, cy, '#c8ccd2', Object.assign({ sp: 0.6 }, o));
}
function bike(s, d, kind, o) {
  const f = FW[d], r = kind === 'bmx' ? 2.6 : 3.2, L = kind === 'bmx' ? 4.4 : 5.4, frame = kind === 'bmx' ? pickC(['#d8dce2', '#e03a3a', '#2a6ad8', '#202020'], o.n, 3) : pickC(['#2f6a9a', '#a83232', '#2f7a46', '#d8c8a0', '#5a5a62'], o.n, 3);
  const c1 = [-f[0] * L, -f[1] * L - r], c2 = [f[0] * L, f[1] * L - r], nearer = c2[1] > c1[1];
  const spin = (o.ph || 0) * 1.3;
  wheel(s, c1[0], c1[1], f, r, '#1c1c22', { u: nearer ? 1 : 0 }, spin); wheel(s, c2[0], c2[1], f, r, '#1c1c22', { u: nearer ? 0 : 1 }, spin + 0.7);
  const seat = [-f[0] * 1.5, -f[1] * 1.5 - (kind === 'bmx' ? 7 : 9)], bar = [f[0] * (L - 1), f[1] * (L - 1) - (kind === 'bmx' ? 9 : 11)], ped = [0, -r + 0.5];
  const fo = { u: 1, sp: 0.45 }, fu = { u: 1, sp: 0.45 };
  line(s, c1[0], c1[1], ped[0], ped[1], frame, fo); line(s, ped[0], ped[1], seat[0], seat[1] + 1, frame, fu); line(s, seat[0], seat[1] + 1, c1[0], c1[1], frame, fu);
  line(s, ped[0], ped[1], bar[0], bar[1] + 1.5, frame, fo); line(s, bar[0], bar[1], c2[0], c2[1], frame, fo);
  line(s, seat[0] - 1, seat[1], seat[0] + 1, seat[1], '#1a1a1a', fu);
  const sd = SD[d]; line(s, bar[0] - sd[0] * 2, bar[1] - sd[1] * 2, bar[0] + sd[0] * 2, bar[1] + sd[1] * 2, '#c8ccd2', { sp: 0.7 });
  if (kind === 'bmx') { px(s, bar[0] + f[0], bar[1] + 1, '#f0e8c8'); px(s, bar[0] + f[0], bar[1] + 2, '#f0e8c8'); }   // Startnummer
  if (kind === 'rad' && o.old) { ell(s, bar[0] + f[0] * 1.5, bar[1] + 1.5, 1, 1, '#9a6a34'); px(s, bar[0] + f[0] * 1.5, bar[1] + 0.5, '#6a4422'); }   // Korb
}
function hull(s, d, len, hw, inner, rim, wall, stripe) {
  const f = FW[d], sd = SD[d];
  for (let t = -len; t <= len; t += 0.4) { const k = 1 - (t / (len + 0.5)) ** 2, w = hw * Math.sqrt(Math.max(0, k)) * (t > len * 0.4 ? 1 - (t - len * 0.4) / (len * 1.3) : 1);
    for (let v = -w; v <= w; v += 0.4) { const x = f[0] * t + sd[0] * v, y = f[1] * t + sd[1] * v, edge = Math.abs(v) > w - 0.8;
      if (!edge) px(s, x, y, inner, { n: N_UP, u: 1 }); else { px(s, x, y, rim, { n: N_UP, sp: 0.25 }); const near = (sd[1] * v + f[1] * t) >= 0; if (near) { px(s, x, y + 1, wall, { n: N_FR }); px(s, x, y + 2, stripe || wall, { n: N_FR }); } } } }
}
function ripples(s, d, len, ph, rx) { const f = FW[d], sd = SD[d], k = ph & 1; for (let q = 0; q < 14; q++) { const a = q / 14 * Math.PI * 2, r = rx + k * 1.5 + (q & 1) * 0.5; px(s, f[0] * Math.cos(a) * r * len + sd[0] * Math.sin(a) * r, f[1] * Math.cos(a) * r * len + sd[1] * Math.sin(a) * r + 0.5, '#d8eef6', { n: N_UP, u: 1, al: 0.55, sp: 0.8 }); } }

// ---------- Requisiten ----------
const PAD = { skate: [4, 0, 4, 3], bmx: [6, 0, 6, 3], rad: [7, 0, 7, 3], rollschuh: [0, 0, 0, 2], ball: [6, 0, 6, 3], huepfen: [10, 0, 10, 7], seil: [3, 2, 3, 3],
  drachen: [5, 20, 8, 2], schneemann: [11, 0, 11, 6], schlitten: [11, 0, 11, 7], eislauf: [9, 0, 9, 6], angeln: [12, 8, 12, 9], ruder: [13, 0, 13, 9], tret: [12, 0, 12, 9], segeln: [13, 0, 13, 9], bootangeln: [16, 10, 16, 9] /* 29-BOOTE */,
  schwimmen: [6, 0, 6, 4], enten: [13, 0, 13, 8], zeitung: [2, 0, 2, 0], schach: [8, 0, 8, 5], stock: [3, 0, 3, 1], picknick: [10, 0, 10, 7], grill: [9, 0, 9, 4],
  garten: [10, 0, 10, 6], schrauben: [11, 0, 11, 6], gitarre: [3, 0, 3, 0], malen: [9, 0, 9, 4], sterne: [8, 2, 8, 4], frisbee: [16, 2, 16, 9], schirm: [4, 6, 4, 0] };
const PH = { segeln: 2, bootangeln: 2 /* 29-BOOTE */, ball: 4, huepfen: 2, seil: 4, drachen: 2, ruder: 2, tret: 2, schwimmen: 2, enten: 2, grill: 3, garten: 2, frisbee: 6, schrauben: 2, bmx: 2, rad: 2, eislauf: 1, angeln: 2 };

function compose(base, prop, dir, ph, o) {
  KF = (o && o.kf) || (window.PEOPLEART && PEOPLEART.FIG) || 1;   // 31-HDFIG: o.kf = Maßstab der HD-Figur (PEOPLEART.hires K)
  o = o || {}; const p = PAD[prop] || [4, 4, 4, 4], s = canvas(base, p[0], p[1], p[2], p[3]), d = dir & 3, f = FW[d], sd = SD[d], fr = front(d);
  ph = ph | 0; o.ph = ph; const n = o.n | 0;
  switch (prop) {
    case 'skate': { const deck = pickC(['#e04f8a', '#2fb0a8', '#e8c030', '#b07a40', '#7a4ad0'], n, 1);
      blit(s, base, 0, -2); for (let t = -4.6; t <= 4.6; t += 0.4) for (let v = -1; v <= 1; v += 0.5) { const tip = Math.abs(t) > 4; px(s, f[0] * t + sd[0] * v * (tip ? 0.5 : 1), f[1] * t + sd[1] * v * (tip ? 0.5 : 1) + 0.5, Math.abs(v) > 0.9 && !tip ? '#2a2020' : deck, { n: N_UP, sp: 0.2 }); } for (let t = -4.4; t <= 4.4; t += 0.5) px(s, f[0] * t, f[1] * t + 1.5, '#3a2a22', { n: N_FR, u: 1 });
      for (const t of [-3.4, 3.4]) for (const v of [-0.8, 0.8]) px(s, f[0] * t + sd[0] * v, f[1] * t + sd[1] * v + 2.5, '#f2ead0', { sp: 0.3 }); break; }
    case 'bmx': case 'rad': { const tp = topOf(base), hgt = base.ay - tp, legC = sampleC(base, 0, -4), shoe = sampleC(base, 1, -1); blitTop(s, base, Math.round(hgt * 0.62), prop === 'bmx' ? -6 : -8); bike(s, d, prop, o);
      const ped = [0, prop === 'bmx' ? -2.1 : -2.7]; for (const q of [-1, 1]) { const k = [ped[0] + sd[0] * q * 1.5 + f[0] * q * 1.2, ped[1] + sd[1] * q * 1.5]; line(s, k[0], k[1] - (prop === 'bmx' ? 4.5 : 5.5), k[0], k[1], legC, { u: q * sd[1] < 0 ? 1 : 0 }); px(s, k[0], k[1] + 0.5, shoe); } break; }
    case 'rollschuh': { blit(s, base, 0, -2); const boot = pickC(['#f4f0e8', '#ff7ab0', '#8ad8f0'], n, 2), wh = pickC(['#ff3a7a', '#ffd23a', '#3ad8c8'], n, 4);
      for (let y = -4; y <= -2; y++) for (let x = -6; x <= 6; x++) { const X = s.ax + Math.round(x * KF), Y = s.ay + Math.round(y * KF), i = Y * s.w + X; if (s.a[i] > 0.5) px(s, x, y, boot, { n: N_FR, sp: 0.3 }); }   // 31-HDFIG: Prüfpunkt im selben Maß wie px
      for (let x = -6; x <= 6; x++) { const i = (s.ay - Math.round(2 * KF)) * s.w + s.ax + Math.round(x * KF); if (s.a[i] > 0.5 && (x & 1)) px(s, x, -1, wh, { sp: 0.4 }); } break; }
    case 'ball': { blit(s, base, 0, 0); const q = (ph % 4) / 4, t = 3.5 + q * 3, y = -Math.abs(Math.sin(q * Math.PI)) * 3;
      px(s, f[0] * t, f[1] * t + 1, '#000', { n: N_UP, al: 0.25, u: 1 });
      ell(s, f[0] * t, f[1] * t + y - 0.5, 1, 1, (x, yy) => (x + yy + ph) & 1 ? '#f4f4f0' : '#26262a', { sp: 0.3, u: fr ? 0 : 1 }); break; }
    case 'huepfen': { const ch = '#f2f0e6'; for (let c = 0; c < 4; c++) { const t0 = -3 + c * 3.2;
        line(s, f[0] * t0 + sd[0] * -1.8, f[1] * t0 + sd[1] * -1.8, f[0] * t0 + sd[0] * 1.8, f[1] * t0 + sd[1] * 1.8, ch, { n: N_UP, u: 1, al: 0.9 });
        line(s, f[0] * t0 + sd[0] * -1.8, f[1] * t0 + sd[1] * -1.8, f[0] * (t0 + 3.2) + sd[0] * -1.8, f[1] * (t0 + 3.2) + sd[1] * -1.8, ch, { n: N_UP, u: 1, al: 0.9 });
        line(s, f[0] * t0 + sd[0] * 1.8, f[1] * t0 + sd[1] * 1.8, f[0] * (t0 + 3.2) + sd[0] * 1.8, f[1] * (t0 + 3.2) + sd[1] * 1.8, ch, { n: N_UP, u: 1, al: 0.9 }); }
      line(s, f[0] * 9.8 + sd[0] * -1.8, f[1] * 9.8 + sd[1] * -1.8, f[0] * 9.8 + sd[0] * 1.8, f[1] * 9.8 + sd[1] * 1.8, ch, { n: N_UP, u: 1, al: 0.9 });
      px(s, f[0] * 5 + sd[0] * 0.5, f[1] * 5 + sd[1] * 0.5, '#d04a4a', { n: N_UP, u: 1 });   // Steinchen
      blit(s, base, 0, ph & 1 ? -2 : 0); if (ph & 1) px(s, 0, 0, '#000', { n: N_UP, al: 0.22, u: 1 }); break; }
    case 'seil': { const hop = ph === 2 ? -2 : 0, col = t => (t * 8 | 0) & 1 ? '#e03a3a' : '#f4ece0', hx = sd[0] * 4.5, hy = sd[1] * 4.5;
      const H = [[-hx, -hy - 9 + hop], [hx, hy - 9 + hop]], ctl = [[0, -42 + hop], [f[0] * 5, f[1] * 5 - 6], [0, 2], [-f[0] * 5, -f[1] * 5 - 6]][ph & 3], back = ph === 3 ? fr : ph === 1 ? !fr : false;
      const q = t => [(1 - t) ** 2 * H[0][0] + 2 * (1 - t) * t * ctl[0] + t * t * H[1][0], (1 - t) ** 2 * H[0][1] + 2 * (1 - t) * t * ctl[1] + t * t * H[1][1]];
      if (back || ph === 0) for (let k = 0; k <= 24; k++) { const r = q(k / 24); px(s, r[0], r[1], col(k / 24), { u: 1 }); }
      blit(s, base, 0, hop); if (hop) px(s, 0, 0, '#000', { n: N_UP, al: 0.22, u: 1 });
      if (!back && ph !== 0) for (let k = 0; k <= 24; k++) { const r = q(k / 24); px(s, r[0], r[1], col(k / 24)); }
      if (ph === 0) for (let k = 0; k <= 24; k++) { const r = q(k / 24); if (r[1] < -20) px(s, r[0], r[1], col(k / 24)); } break; }
    case 'drachen': { blit(s, base, 0, 0); const sw = ph ? 1 : 0, kx = 9 + sw, ky = -36, hand = [3, -11];
      const c1 = pickC(['#e03a3a', '#2a6ad8', '#e8c030', '#2fb070', '#e06ad0'], n, 5), c2 = pickC(['#f4e8c8', '#ffd23a', '#202a5a', '#ff8a2a'], n, 6);
      line(s, hand[0], hand[1], kx, ky + 4, '#e8e4dc', { al: 0.55 });
      for (let y = -4; y <= 4; y++) { const w = Math.round((y < 0 ? 4 + y : 4 - y) * 0.75); for (let x = -w; x <= w; x++) px(s, kx + x, ky + y, (x < 0) === (y < 0) ? c1 : c2, { n: [0.1, 0.8, 0.55], sp: 0.2 }); }
      line(s, kx, ky - 4, kx, ky + 4, '#5a3a22'); line(s, kx - 3, ky, kx + 3, ky, '#5a3a22');
      for (let k = 0; k < 6; k++) { const yy = ky + 5 + k * 1.6, xx = kx - k * 0.6 + Math.sin(k * 1.4 + ph * 2.5) * 1.2; px(s, xx, yy, k & 1 ? c1 : '#5a3a22'); if (k & 1) { px(s, xx - 1, yy, c1); px(s, xx + 1, yy, c1); } }
      break; }
    case 'schneemann': { const c = [f[0] * 8 + sd[0] * 3.5, f[1] * 8 + sd[1] * 3.5];
      ground(s, f[0] * 3.5, f[1] * 3.5, d, 9, 5.5, (u, v, q) => q > 0.82 && (u * 3 + v) % 2 > 1 ? null : '#eef3f8', { sp: 0.35 });
      const snow = (x, y) => y < -0.5 && x < 0.5 ? '#ffffff' : '#dfe8f2', far = !fr, ov = { sp: 0.3, u: far ? 1 : 0 };
      ell(s, c[0], c[1] - 3, 4, 3, snow, ov); ell(s, c[0], c[1] - 8.5, 3, 3, snow, ov); ell(s, c[0], c[1] - 12.5, 2, 2, snow, ov);
      px(s, c[0] - 0.8, c[1] - 13, '#1a1a1e', ov); px(s, c[0] + 0.8, c[1] - 13, '#1a1a1e', ov); px(s, c[0] + 1.5, c[1] - 12.2, '#f08a2a', ov); px(s, c[0] + 2.5, c[1] - 12.2, '#f08a2a', ov);
      px(s, c[0], c[1] - 9, '#1a1a1e', ov); px(s, c[0], c[1] - 7, '#1a1a1e', ov); px(s, c[0], c[1] - 4, '#1a1a1e', ov);
      for (let x = -2; x <= 2; x++) px(s, c[0] + x, c[1] - 15, '#26262c', ov); for (let x = -1; x <= 1; x++) { px(s, c[0] + x, c[1] - 16, '#26262c', ov); px(s, c[0] + x, c[1] - 17, '#26262c', ov); }
      line(s, c[0] - 3, c[1] - 9, c[0] - 6, c[1] - 11.5, '#6a4426', ov); line(s, c[0] + 3, c[1] - 9, c[0] + 6, c[1] - 11.5, '#6a4426', ov);
      blit(s, base, 0, 0); break; }
    case 'schlitten': { ground(s, 0, 0, d, 10, 6, (u, v, q) => q > 0.85 && ((u * 7 + v * 3) | 0) % 3 ? null : '#eef3f8', { sp: 0.35 });
      for (const v of [-1.9, 1.9]) { for (let t = -5; t <= 5; t += 0.4) px(s, f[0] * t + sd[0] * v, f[1] * t + sd[1] * v + 1, '#3a2414', { n: N_FR }); for (let k = 0; k <= 3; k++) px(s, f[0] * (5.3 + k * 0.3) + sd[0] * v, f[1] * (5.3 + k * 0.3) + sd[1] * v + 1 - k, '#3a2414'); }
      for (let t = -4.5; t <= 3.5; t += 0.4) for (let v = -1.8; v <= 1.8; v += 0.4) px(s, f[0] * t + sd[0] * v, f[1] * t + sd[1] * v - 0.5, (Math.floor(t + 5) % 2) ? '#c0503a' : '#9a3424', { n: N_UP });
      { const tp = topOf(base), hgt = base.ay - tp; blitTop(s, base, Math.round(hgt * 0.72), -1, null, -f[0] * 1.5); }
      line(s, f[0] * 5.5, f[1] * 5.5 - 1, f[0] * 8 + sd[0] * 1, f[1] * 8 + sd[1] * 1 - 1, '#d8c8a0', { al: 0.8 }); break; }
    case 'eislauf': { ground(s, 0, 0, d, 10, 6, (u, v, q) => q > 0.9 && ((u * 5 + v * 7) | 0) & 1 ? null : Math.abs(u * 0.6 - v + 1) < 0.35 || Math.abs(u * 0.3 + v - 2) < 0.3 ? '#f4fbff' : q > 0.7 ? '#a8d4e8' : '#c4e6f2', { sp: 0.75 });
      blit(s, base, 0, -1); for (let x = -6; x <= 6; x++) { const i = (s.ay - 2) * s.w + s.ax + x; if (s.a[i] > 0.5) { px(s, x, -2, '#f4f0ea', { sp: 0.3 }); px(s, x, 0, '#c8d0d8', { sp: 0.9 }); } } break; }
    case 'angeln': { blit(s, base, 0, 0); const h = [f[0] * 2 + sd[0] * 2.5, f[1] * 2 + sd[1] * 2.5 - 9], tip = [h[0] + f[0] * 9, h[1] + f[1] * 9 - 8], bob = [f[0] * 15, f[1] * 15 + 3 + (ph ? 0.6 : 0)];
      line(s, h[0], h[1], tip[0], tip[1], t => t < 0.25 ? '#3a2a1a' : '#7a5a34', { u: fr ? 0 : 1, sp: 0.3 }); line(s, tip[0], tip[1], bob[0], bob[1] - 1, '#e8e8e0', { al: 0.45 });
      px(s, bob[0], bob[1] - 1, '#e83a2a', { sp: 0.4 }); px(s, bob[0], bob[1], '#f4f4f0', { sp: 0.4 });
      for (let q = 0; q < 10; q++) { const a = q / 10 * Math.PI * 2; px(s, bob[0] + Math.cos(a) * 2.5, bob[1] + 0.5 + Math.sin(a) * 1.2, '#d8eef6', { n: N_UP, u: 1, al: ph ? 0.5 : 0.25 }); }
      const b = [-f[0] * 2 - sd[0] * 4, -f[1] * 2 - sd[1] * 4]; ell(s, b[0], b[1] - 1.5, 1, 1, '#8a929c', { sp: 0.5, u: 1 }); px(s, b[0], b[1] - 2.5, '#5a626c', { u: 1 }); break; }
    case 'ruder': case 'tret': { const tr = prop === 'tret', len = tr ? 8 : 9.5, hw = tr ? 4.6 : 3.8;
      ripples(s, d, 1.6, ph, 6.5);
      if (o.h3) {   // 29-BOOTE: Rumpf, Rückenlehne und Schaufelräder zeichnet js/boote.js (3D, wie die vertäuten Boote) – hier nur Person und Ruder
        { const tp = topOf(base), hgt = base.ay - tp; blitTop(s, base, Math.round(hgt * 0.6), tr ? -3 : -2, null, -f[0] * (tr ? 1 : 0)); }
        if (!tr) { const st = ph ? 1.8 : -1.8; for (const q of [-1, 1]) { const a = [sd[0] * q * 2.4, sd[1] * q * 2.4 - 4], b = [sd[0] * q * 9.5 + f[0] * st, sd[1] * q * 9.5 + f[1] * st + (ph ? 1.5 : 0)];
          line(s, a[0], a[1], b[0], b[1], '#c8a070', { u: (sd[1] * q < 0) ? 1 : 0 }); px(s, b[0], b[1], '#9a6a3a'); px(s, b[0] + f[0], b[1] + f[1], '#9a6a3a'); if (ph) { px(s, b[0], b[1] + 1, '#f4fbff', { al: 0.7 }); px(s, b[0] - f[0], b[1] + 1, '#f4fbff', { al: 0.4 }); } } }
        break; }
      if (tr) hull(s, d, len, hw, '#d8d4c8', '#f4f2ea', '#ece8de', '#c83a3a'); else hull(s, d, len, hw, '#6a4426', '#9a6a3a', '#b07a48', '#8a5a30');
      if (tr) { const bk = [-f[0] * 3, -f[1] * 3]; for (let v = -3; v <= 3; v += 0.5) for (let z = 0; z <= 3; z++) px(s, bk[0] + sd[0] * v, bk[1] + sd[1] * v - z - 1, '#3a6ac8', { u: 1 }); }
      { const tp = topOf(base), hgt = base.ay - tp; blitTop(s, base, Math.round(hgt * 0.6), -2, { rows: 2, k: 0.3, c: lin(tr ? '#d8d4c8' : '#6a4426') }, -f[0] * (tr ? 1 : 0)); }
      if (!tr) { const st = ph ? 1.8 : -1.8; for (const q of [-1, 1]) { const a = [sd[0] * q * 3, sd[1] * q * 3 - 4], b = [sd[0] * q * 11 + f[0] * st, sd[1] * q * 11 + f[1] * st + (ph ? 1 : -0.5)];
          line(s, a[0], a[1], b[0], b[1], '#c8a070', { u: (sd[1] * q < 0) ? 1 : 0 }); px(s, b[0], b[1], '#9a6a3a'); px(s, b[0] + f[0], b[1] + f[1], '#9a6a3a'); if (ph) px(s, b[0], b[1] + 1, '#f4fbff', { al: 0.7 }); } }
      else { const wl = [-f[0] * 6, -f[1] * 6]; for (const q of [-1, 1]) { const c = [wl[0] + sd[0] * q * 5, wl[1] + sd[1] * q * 5 - 1]; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + ph; px(s, c[0] + f[0] * Math.cos(a) * 1.6, c[1] + f[1] * Math.cos(a) * 1.6 - Math.sin(a) * 1.6, k & 1 ? '#f4f2ea' : '#c83a3a', { u: sd[1] * q < 0 ? 1 : 0 }); } } }
      break; }
    case 'segeln': {   // 29-BOOTE: Segler sitzt hinten an der Pinne (Rumpf, Mast und Segel zeichnet js/boote.js)
      ripples(s, d, 1.8, ph, 6); { const tp = topOf(base), hgt = base.ay - tp; blitTop(s, base, Math.round(hgt * 0.58), -2, null, -f[0] * 3); }
      const hd = [-f[0] * 3 + sd[0] * 1.6, -f[1] * 3 + sd[1] * 1.6 - 4], tl = [-f[0] * 6.5, -f[1] * 6.5 - 2]; line(s, hd[0], hd[1], tl[0], tl[1], '#8a5a30', { sp: 0.3 }); break; }
    case 'bootangeln': {   // 29-BOOTE: Angler sitzt im vertäuten Ruderboot, Rute über die Bordwand
      ripples(s, d, 1.6, 0, 6.5); { const tp = topOf(base), hgt = base.ay - tp; blitTop(s, base, Math.round(hgt * 0.6), -2); }
      const sg = sd[1] >= 0 ? 1 : -1, h = [sd[0] * 1.5 * sg, sd[1] * 1.5 * sg - 7], tip = [h[0] + sd[0] * 9 * sg + f[0] * 2, h[1] + sd[1] * 9 * sg - 7], bob = [sd[0] * 14 * sg + f[0] * 3, sd[1] * 14 * sg + 2 + (ph ? 0.6 : 0) + f[1] * 3];
      line(s, h[0], h[1], tip[0], tip[1], t => t < 0.25 ? '#3a2a1a' : '#7a5a34', { sp: 0.3 }); line(s, tip[0], tip[1], bob[0], bob[1] - 1, '#e8e8e0', { al: 0.45 });
      px(s, bob[0], bob[1] - 1, '#e83a2a', { sp: 0.4 }); px(s, bob[0], bob[1], '#f4f4f0', { sp: 0.4 });
      for (let q = 0; q < 10; q++) { const a = q / 10 * Math.PI * 2; px(s, bob[0] + Math.cos(a) * 2.5, bob[1] + 0.5 + Math.sin(a) * 1.2, '#d8eef6', { n: N_UP, u: 1, al: ph ? 0.5 : 0.25 }); } break; }
    case 'schwimmen': { ripples(s, d, 1, ph, 4.5); { const tp = topOf(base), hgt = base.ay - tp; blitTop(s, base, Math.round(hgt * 0.45), 0, { rows: 2, k: 0.45, c: lin('#5a9ab8') }); }
      for (let q = 0; q < 16; q++) { const a = q / 16 * Math.PI * 2; px(s, Math.cos(a) * 4, -0.5 + Math.sin(a) * 1.6, '#e8f6fb', { n: N_UP, al: 0.65, sp: 0.9 }); }
      const sp2 = ph ? 1 : -1; px(s, sd[0] * 5 * sp2, sd[1] * 5 * sp2 - 2, '#f4fbff', { al: 0.8, sp: 1 }); px(s, sd[0] * 5 * sp2, sd[1] * 5 * sp2 - 3, '#f4fbff', { al: 0.5 }); break; }
    case 'enten': { blit(s, base, 0, 0); const h = [f[0] * 2.5 + sd[0] * 2.5, f[1] * 2.5 + sd[1] * 2.5 - 9]; ell(s, h[0], h[1], 1, 1, '#f2eedc', { u: fr ? 0 : 1 });
      for (const [u, v] of [[4.5, 1], [5.5, -1.5], [6, 0.5]]) px(s, f[0] * u + sd[0] * v, f[1] * u + sd[1] * v + 1, '#d8c08a', { n: N_UP, u: 1 });
      [[7.5, -3, 0], [9.5, 1, 1], [7, 3.5, 2]].forEach(([u, v, k]) => { const x = f[0] * u + sd[0] * v, y = f[1] * u + sd[1] * v + 1 + ((ph + k) & 1 ? 0.6 : 0), dr = k !== 1, side = (k & 1) ? 1 : -1;
        ell(s, x, y - 1, 2, 1, dr ? '#b8a890' : '#8a6a48', { sp: 0.25 }); px(s, x + side * 1.5, y - 2, dr ? '#2e7a3a' : '#7a5a3a'); px(s, x + side * 1.5, y - 3, dr ? '#2e7a3a' : '#7a5a3a'); px(s, x + side * 2.5, y - 2, '#f0a020');
        px(s, x - side * 2, y - 1.5, dr ? '#3a3a3a' : '#6a4a30'); for (let q = -3; q <= 3; q++) px(s, x + q, y + 0.5, '#d8eef6', { n: N_UP, u: 1, al: 0.4 }); }); break; }
    case 'zeitung': { const pc = [f[0] * 2.2, f[1] * 2.2 - 11], o2 = { u: fr ? 0 : 1, sp: 0.1 };
      if (!fr) blit(s, base, 0, 0); for (let y = -2; y <= 2; y++) for (let x = -3; x <= 3; x++) px(s, pc[0] + x, pc[1] + y, x === 0 ? '#c8c4b0' : (y === -2 && x < 0) ? '#3a3a44' : (y & 1) && x !== 0 ? '#8a8a8a' : '#eeeadc', o2);
      if (fr) blit(s, base, 0, 0); if (fr) for (let y = -2; y <= 2; y++) for (let x = -3; x <= 3; x++) px(s, pc[0] + x, pc[1] + y, x === 0 ? '#c8c4b0' : (y === -2 && x < 0) ? '#3a3a44' : (y & 1) && x !== 0 ? '#8a8a8a' : '#eeeadc', o2);
      break; }
    case 'schach': { const c = [f[0] * 5, f[1] * 5], o2 = { u: fr ? 0 : 1 };
      if (fr) blit(s, base, 0, 0); for (const [u, v] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) line(s, c[0] + f[0] * u + sd[0] * v, c[1] + f[1] * u + sd[1] * v, c[0] + f[0] * u + sd[0] * v, c[1] + f[1] * u + sd[1] * v - 5, '#5a3a22', o2);
      for (let u = -2; u <= 2; u += 0.5) for (let v = -2; v <= 2; v += 0.5) px(s, c[0] + f[0] * u + sd[0] * v, c[1] + f[1] * u + sd[1] * v - 6, ((Math.floor(u + 2) + Math.floor(v + 2)) & 1) ? '#2a2a30' : '#f0e8d0', Object.assign({ n: N_UP }, o2));
      px(s, c[0] - 1, c[1] - 7, '#f4f0e0', o2); px(s, c[0] - 1, c[1] - 8, '#f4f0e0', o2); px(s, c[0] + 1, c[1] - 7, '#1a1a1e', o2); px(s, c[0] + 1, c[1] - 8, '#1a1a1e', o2);
      if (!fr) blit(s, base, 0, 0); break; }
    case 'stock': { blit(s, base, 0, 0); const h = [sd[0] * 4 + f[0], sd[1] * 4 + f[1] - 8]; line(s, h[0], h[1], h[0] + f[0] * 1.5, h[1] + 8, '#5a3a22', { u: sd[1] < 0 ? 1 : 0 }); px(s, h[0] - 0.5, h[1] - 0.5, '#3a2414'); break; }
    case 'picknick': { const cx = f[0] * 1.5, cy = f[1] * 1.5, c1 = pickC(['#d83a3a', '#3a6ad8', '#3aa860'], n, 7);
      ground(s, cx, cy, d, 9, 6.5, (u, v, q) => ((Math.floor(u / 2.4 + 10) + Math.floor(v / 2.4 + 10)) & 1) ? c1 : '#f4eee0', { sp: 0.05 });
      const b = [cx + f[0] * 5 + sd[0] * 4, cy + f[1] * 5 + sd[1] * 4]; for (let y = 0; y < 3; y++) for (let x = -2; x <= 2; x++) px(s, b[0] + x, b[1] - y, (x + y) & 1 ? '#b07a40' : '#8a5a2a', { sp: 0.2 });
      line(s, b[0] - 2, b[1] - 3, b[0], b[1] - 5, '#6a4426'); line(s, b[0], b[1] - 5, b[0] + 2, b[1] - 3, '#6a4426'); px(s, b[0] - 3.5, b[1] + 0.5, '#e84a3a', { sp: 0.5 }); px(s, b[0] - 4.5, b[1] + 0.5, '#e84a3a', { sp: 0.5 });
      blit(s, base, 0, 0); break; }
    case 'grill': { const g = [f[0] * 5 + sd[0] * 2.5, f[1] * 5 + sd[1] * 2.5], o2 = { u: fr ? 0 : 1, sp: 0.5 };
      if (fr) blit(s, base, 0, 0); for (const [a, b] of [[-2, 0], [2, 0], [0, 1.4]]) line(s, g[0] + a * 0.8, g[1] - 5, g[0] + a, g[1] + b, '#3a3a40', o2);
      ell(s, g[0], g[1] - 6, 3, 1, (x, y) => y < 0 ? '#3a3a40' : '#1e1e22', o2); for (let x = -2; x <= 2; x++) px(s, g[0] + x, g[1] - 7, (x + ph) & 1 ? '#ff7a2a' : '#c83a1a', Object.assign({ e: lin((x + ph) & 1 ? '#ff8a3a' : '#a82a10') }, o2));
      px(s, g[0] - 1, g[1] - 8, '#8a4a2a', o2); px(s, g[0] + 1, g[1] - 8, '#9a5a32', o2);
      for (let k = 0; k < 3; k++) { const yy = g[1] - 10 - ((ph + k) % 3) * 3, xx = g[0] + Math.sin(k + ph) * 1.2; px(s, xx, yy, '#d8d8d8', { al: 0.45 - ((ph + k) % 3) * 0.12 }); px(s, xx + 1, yy - 1, '#d8d8d8', { al: 0.3 }); }
      if (!fr) blit(s, base, 0, 0); line(s, sd[0] * 3 + f[0] * 2, sd[1] * 3 + f[1] * 2 - 9, sd[0] * 3 + f[0] * 4.5, sd[1] * 3 + f[1] * 4.5 - 8, '#c8ccd2', { sp: 0.8, u: fr ? 0 : 1 }); break; }
    case 'garten': { const herbst = o.season === 2, bed = [f[0] * 7, f[1] * 7];
      if (herbst) ground(s, bed[0], bed[1], d, 3.5, 3, (u, v) => ['#c86a2a', '#a8481a', '#d8a030', '#8a5a2a'][((u * 3 + v * 5) | 0) & 3], { sp: 0.1 });
      else ground(s, bed[0], bed[1], d, 4.5, 3, (u, v) => ((u * 2 + v * 3) | 0) % 4 === 0 ? pickC(['#e84a6a', '#f4d03a', '#f4f0f0', '#9a5ae0'], (u * 7 + v * 13) | 0, n) : ((u + v) | 0) & 1 ? '#5a3a22' : '#6a4a2a', { sp: 0.05 });
      blit(s, base, 0, 0);
      if (herbst) line(s, sd[0] * 3 + f[0] * 1.5, sd[1] * 3 + f[1] * 1.5 - 12, f[0] * 6, f[1] * 6, '#8a6038', { u: fr ? 0 : 1 }), line(s, f[0] * 6 - sd[0] * 2, f[1] * 6 - sd[1] * 2, f[0] * 6 + sd[0] * 2, f[1] * 6 + sd[1] * 2, '#5a5a60', { n: N_UP });
      else { const c = [f[0] * 3.5 + sd[0] * 2.5, f[1] * 3.5 + sd[1] * 2.5 - 7], o2 = { u: fr ? 0 : 1, sp: 0.35 }; ell(s, c[0], c[1], 1.5, 1, '#3a9a5a', o2); line(s, c[0], c[1] - 1.5, c[0] + f[0] * 1.5, c[1] - 2.5, '#2a7a46', o2); line(s, c[0], c[1], c[0] + f[0] * 4, c[1] + f[1] * 4 - 1, '#3a9a5a', o2);
        for (let k = 0; k < 3; k++) px(s, c[0] + f[0] * (4.5 + k * 0.4), c[1] + f[1] * 4 + k * 1.6 + (ph ? 0.8 : 0), '#8ac8f0', { al: 0.75, sp: 0.8 }); } break; }
    case 'schrauben': { const c = [f[0] * 7, f[1] * 7], o2 = { u: fr ? 0 : 1, sp: 0.4 }, fc = pickC(['#2f6a9a', '#a83232', '#2f7a46', '#e8c030'], n, 8);
      if (fr) blit(s, base, 0, 0); const sf = SD[d];
      for (const q of [-1, 1]) { const w = [c[0] + sf[0] * q * 5, c[1] + sf[1] * q * 5 - 6]; wheel(s, w[0], w[1], sf, 3, '#1c1c22', o2, ph * 0.9 + q); }
      line(s, c[0] + sf[0] * -5, c[1] + sf[1] * -5 - 6, c[0] + sf[0] * 5, c[1] + sf[1] * 5 - 6, fc, o2); line(s, c[0], c[1] - 6, c[0], c[1] - 1, fc, o2);
      line(s, c[0] - 1.5, c[1], c[0] + 1.5, c[1], '#1a1a1a', o2); line(s, c[0] + sf[0] * 4 - 1, c[1] + sf[1] * 4 - 1, c[0] + sf[0] * 4 + 1.5, c[1] + sf[1] * 4 - 1, '#c8ccd2', o2);
      if (!fr) blit(s, base, 0, 0); line(s, sd[0] * 3 + f[0] * 2, sd[1] * 3 + f[1] * 2 - 9, sd[0] * 3 + f[0] * 4, sd[1] * 3 + f[1] * 4 - 7, '#b8bec6', { sp: 0.9, u: fr ? 0 : 1 }); break; }
    case 'gitarre': { const o2 = { u: fr ? 0 : 1, sp: 0.35 }, body = pickC(['#a0602a', '#c88a3a', '#2a2a2e', '#b02a2a'], n, 9); blit(s, base, 0, 0);
      const b = [-sd[0] * 1.5 + f[0] * 1.5, -sd[1] * 1.5 + f[1] * 1.5 - 7]; line(s, b[0], b[1] - 1, b[0] + sd[0] * 7, b[1] + sd[1] * 7 - 4, '#3a2414', o2); px(s, b[0] + sd[0] * 7.5, b[1] + sd[1] * 7.5 - 4.5, '#1a1a1e', o2);
      ell(s, b[0], b[1], 2, 2, (x, y) => x * x + y * y < 1.2 ? '#1a120c' : body, o2); ell(s, b[0] + sd[0] * 2.2, b[1] + sd[1] * 2.2 - 1.6, 1, 1, body, o2); break; }
    case 'malen': { const c = [f[0] * 6 + sd[0] * 1, f[1] * 6 + sd[1] * 1], o2 = { u: fr ? 0 : 1 };
      if (fr) blit(s, base, 0, 0); for (const [a, b] of [[-2, 0], [2, 0]]) line(s, c[0] + a, c[1] + b, c[0] + a * 0.4, c[1] - 13, '#8a6038', o2); line(s, c[0], c[1] - 13, c[0] - f[0] * 2, c[1] + 1, '#7a5030', o2);
      for (let y = -11; y <= -5; y++) for (let x = -3; x <= 3; x++) { const k = hsh(n * 31 + x * 7 + y, 11); px(s, c[0] + x, c[1] + y, Math.abs(x) === 3 || y === -11 || y === -5 ? '#d8d0b8' : k < 0.18 ? pickC(['#e8604a', '#4a8ad8', '#f0c83a', '#5ab05a'], n + x, y) : y > -8 ? '#9ac87a' : '#bfe0f0', Object.assign({ sp: 0.05, n: [0.2, 0.85, 0.45] }, o2)); }
      if (!fr) blit(s, base, 0, 0); px(s, sd[0] * 3 + f[0] * 3, sd[1] * 3 + f[1] * 3 - 10, '#d83a3a', { u: fr ? 0 : 1 }); break; }
    case 'sterne': { const c = [f[0] * 4 + sd[0] * 3, f[1] * 4 + sd[1] * 3], o2 = { u: fr ? 0 : 1, sp: 0.6 };
      if (fr) blit(s, base, 0, 0); for (const [a, b] of [[-2, 0], [2, 0], [0, 1.2]]) line(s, c[0], c[1] - 7, c[0] + a, c[1] + b, '#5a4a3a', o2);
      line(s, c[0] - f[0] * 2, c[1] - 6, c[0] + f[0] * 3, c[1] - 13, t => t > 0.85 ? '#d8b048' : '#26305a', o2); line(s, c[0] - f[0] * 2 + 1, c[1] - 6, c[0] + f[0] * 3 + 1, c[1] - 13, '#34406a', o2);
      if (!fr) blit(s, base, 0, 0); break; }
    case 'frisbee': { blit(s, base, 0, 0); const k = ph % 6, t = k < 3 ? k / 3 : (6 - k) / 3, u = 2 + t * 11, y = f[1] * u - 10 - Math.sin(t * Math.PI) * 4, x = f[0] * u, col = pickC(['#ffd23a', '#ff5a8a', '#3ad8f0', '#ff8a2a'], n, 10);
      for (let q = -1; q <= 1; q++) px(s, x + q, y, col, { sp: 0.5, e: lin('#201000') }); px(s, x, y - 1, col, { sp: 0.5 }); px(s, x, y + 0.5 + 10 + Math.sin(t * Math.PI) * 4, '#000', { n: N_UP, al: 0.2, u: 1 }); break; }
    case 'schirm': { blit(s, base, 0, 0); const c1 = pickC(['#d83a3a', '#2a4ad8', '#e8c030', '#2a8a5a', '#8a3ad0'], n, 12), c2 = pickC(['#f4f0e8', '#202024', '#ff7ab0'], n, 13), cx = sd[0] * 1.5, top = (topOf(base) - base.ay) / KF - 7;
      line(s, cx, top, sd[0] * 2.5, -10, '#3a3a40', { u: fr ? 0 : 1 }); px(s, sd[0] * 2.5 - 0.6, -9.5, '#3a2414');
      for (let y = 0; y <= 4; y++) { const w = Math.round(Math.sqrt(1 - ((4 - y) / 4.6) ** 2) * 7); for (let x = -w; x <= w; x++) px(s, cx + x, top + y, (((x + 8) / 2.5) | 0) & 1 ? c1 : c2, { n: [x / 9, 0.4, 0.8], sp: 0.4 }); }
      for (let x = -7; x <= 7; x += 2) px(s, cx + x, top + 5, (((x + 8) / 2.5) | 0) & 1 ? c1 : c2); px(s, cx, top - 1, '#3a3a40'); break; }
    default: if (EXT[prop]) EXT[prop](s, base, d, ph, o, HX); else blit(s, base, 0, 0);   // 29-LEBEN: Requisiten aus Erweiterungen (js/eigenes-leben-art.js)
  }
  return s;
}
// 29-LEBEN: Erweiterungen melden eigene Requisiten an (gleiche Helfer, gleiches Maß KF)
const EXT = {}, HX = { blit, blitTop, px, line, ground, ell, wheel, bike, lin, pickC, hsh, topOf, sampleC, front, FW, SD, N_UP, N_FR, N_SIDE, get KF() { return KF; } };
function ext(prop, pad, nph, fn) { PAD[prop] = pad; if (nph > 1) PH[prop] = nph; EXT[prop] = fn; }
// 31-HDFIG: HD-Fassung (Nahansicht, js/nahdetail.js + Figuren-Thread js/hdworker.js): PEOPLEART.hires(look mit __akt …) = dieselbe Figur fein MIT Requisite,
// gleiche Zeichnung wie oben, nur im Maß der feinen Figur (kf = K). Ohne Haken blieb jede Freizeit-Figur (Angeln, Rad, Zeitung, Schirm …) in der groben Fassung.
let hdOn = false;
function hookHires() { const PA = window.PEOPLEART; if (hdOn) return true; if (!PA || !PA.hires) return false; const h0 = PA.hires;
  const h = function (look, anim, dir, frame, Kx, hi) { const ak = look && look.__akt; if (!ak || hi) return h0.apply(this, arguments);
    const b = h0.call(this, look, anim, dir, frame, Kx); if (!b || !b.alb) return b;
    try { return compose(b, ak.prop, (dir | 0) & 3, ak.ph | 0, { n: ak.n, old: ak.old, season: ak.season, h3: ak.h3, kf: Kx || 2 }); } catch (e) { return b; } };
  for (const k of ['_sl2', '_rep']) if (h0[k]) h[k] = h0[k]; h._akt = 1; PA.hires = h; hdOn = true; return true; }
try { hookHires(); } catch (e) { /* ohne PEOPLEART: grobe Fassung */ }
window.AKTART = { compose, phases: prop => PH[prop] || 1, props: Object.keys(PAD), FW, SD, ext, get hd() { return hdOn || hookHires(); } };   // 31-HDFIG: hd
})();
