// 57-SCHATTEN: gezeichnete Schlagschatten auf dem Boden (nur Stil „Gezeichnet“).
// Je Modell EINMAL (nicht je Bild): Höhenkarte → Schattenfläche → beruhigt (Lücken zu, Nasen weg) → Vieleck mit wenigen Kanten,
// deren Steigung auf gleichmäßige Treppen einrastet (1:n) → 4×4 feine Punkte je normalem Bildpunkt als 16 Bit.
// render.js stempelt diese Formen beim Backen, die feine Ansicht (nahdetail.js, nahgl.js) liest daraus je feinem Punkt.
// Der Schatten fällt genau waagrecht im Bild; seine Ober- und Unterkanten bleiben dadurch glatt.
{
'use strict';
const A = window.WART, R = 2, HAB = 2, HMIN = 1.5;   // R = Rechen-Raster (Punkte je Bildpunkt); HAB = so viel niedriger wirft ein Teil Schatten (Blumen und Randsteine gar nicht)
const STEIG = [0, 1 / 8, 1 / 6, 1 / 4, 1 / 3, 1 / 2, 1, 2, 3, 4, 1e9];
let C = new WeakMap(), sk = '';
const lauf = () => { const S = A.SUN; return (S[1] - S[0]) / S[2]; };   // Bildpunkte nach rechts je Höhe

// Verdicken (an = 1) bzw. Abtragen (an = 0) entlang (2, dy) um n Schritte; Abtragen = Verdicken des Gegenteils
function lauf1(M, w, h, dy, n, an) {
  const O = new Uint8Array(w * h), D = new Uint8Array(w * h), y0 = dy > 0 ? 0 : h - 1, st = dy > 0 ? 1 : -1;
  for (let y = y0; y >= 0 && y < h; y += st) { const p = y - dy, ok = p >= 0 && p < h;
    for (let x = 0; x < w; x++) { const i = y * w + x; let v; if (M[i] === an) v = 0; else { v = ok && x >= 2 ? D[p * w + x - 2] + 1 : 99; if (v > 99) v = 99; } D[i] = v; O[i] = v <= n ? an : 1 - an; } }
  return O; }
// Raute (Spielfeld-Quadrat) der Kantenlänge n; mittig, damit nichts wandert: erst nach vorn, dann nach hinten
function raute(M, w, h, n, an) { const spiegel = Q => { const O = new Uint8Array(Q.length); for (let i = 0, j = Q.length - 1; j >= 0; i++, j--) O[i] = Q[j]; return O; };
  let Q = M; Q = lauf1(Q, w, h, 1, n, an); Q = lauf1(Q, w, h, -1, n, an); Q = spiegel(Q); Q = lauf1(Q, w, h, 1, n, an); Q = lauf1(Q, w, h, -1, n, an); return spiegel(Q); }

// Umrisse (außen und Löcher) als geschlossene Punktfolgen auf den Gitterecken
function umrisse(M, w, h) {
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && M[y * w + x] === 1, W1 = w + 1, seen = new Uint8Array(W1 * (h + 1)), L = [];
  for (let y = 0; y <= h; y++) for (let x = 0; x < w; x++) { if (on(x, y) === on(x, y - 1) || (seen[y * W1 + x] & 1)) continue;
    // waagrechte Kante (x,y)–(x+1,y): Fläche liegt rechts der Laufrichtung
    let cx = on(x, y) ? x : x + 1, cy = y, d = on(x, y) ? 0 : 2; const P = [], sx = cx, sy = cy, sd = d;   // d: 0 rechts, 1 unten, 2 links, 3 oben
    do { if (d === 0) seen[cy * W1 + cx] |= 1; else if (d === 2) seen[cy * W1 + cx - 1] |= 1; P.push([cx, cy]);
      if (d === 0) cx++; else if (d === 1) cy++; else if (d === 2) cx--; else cy--;
      // vor uns: linke und rechte Zelle
      const l = d === 0 ? on(cx, cy - 1) : d === 1 ? on(cx, cy) : d === 2 ? on(cx - 1, cy) : on(cx - 1, cy - 1), r = d === 0 ? on(cx, cy) : d === 1 ? on(cx - 1, cy) : d === 2 ? on(cx - 1, cy - 1) : on(cx, cy - 1);
      if (!r) d = (d + 1) & 3; else if (l) d = (d + 3) & 3;
    } while (!(cx === sx && cy === sy && d === sd) && P.length < 200000);
    L.push(P); }
  return L; }
const flaeche = P => { let a = 0; for (let i = 0, n = P.length; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
function dp(P, a, b, tol, K) { let m = 0, k = -1; const [ax, ay] = P[a], dx = P[b][0] - ax, dy = P[b][1] - ay, l = Math.hypot(dx, dy) || 1e-9;
  for (let i = a + 1; i < b; i++) { const e = l < 1e-6 ? Math.hypot(P[i][0] - ax, P[i][1] - ay) : Math.abs((P[i][0] - ax) * dy - (P[i][1] - ay) * dx) / l; if (e > m) { m = e; k = i; } }
  if (m > tol) { dp(P, a, k, tol, K); K.push(k); dp(P, k, b, tol, K); } }
function ecken(P0, tol) {   // Kantenmitten statt Ecken: nimmt der Treppe die Zacken schon vor dem Vereinfachen
  const n0 = P0.length, P = P0.map((p, i) => { const q = P0[(i + 1) % n0]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }), n = P.length;
  let a = 0, b = 0, m = -1; for (let i = 0; i < n; i++) if (P[i][0] + P[i][1] * 0.01 < P[a][0] + P[a][1] * 0.01) a = i; for (let i = 0; i < n; i++) { const e = Math.hypot(P[i][0] - P[a][0], P[i][1] - P[a][1]); if (e > m) { m = e; b = i; } }
  const Q = P.slice(a).concat(P.slice(0, a + 1)), t = (b - a + n) % n, K = [0]; dp(Q, 0, t, tol, K); K.push(t); dp(Q, t, n, tol, K); return K.map(i => Q[i]); }
// Kanten auf gleichmäßige Steigungen drehen (um ihre Mitte), Ecken = Schnittpunkte
function einrasten(V, tol) {
  let E = V.map((p, i) => { const q = V[(i + 1) % V.length], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), w = Math.atan2(Math.abs(dy), Math.abs(dx)); let b = 0, e = 9; for (const s of STEIG) { const f = Math.abs(Math.atan(s) - w); if (f < e) { e = f; b = s; } } if (Math.abs(dy) < 1.3 * R && Math.abs(dx) > 3 * Math.abs(dy)) b = 0;   // fast waagrecht = waagrecht
    const t = Math.atan(b), ux = b > 1e8 ? 0 : Math.cos(t) * (dx < 0 ? -1 : 1), uy = Math.sin(t) * (dy < 0 ? -1 : 1); return { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, ux, uy, l }; });
  for (let g = 0; g < 4; g++) { const F = []; for (const e of E) { const v = F[F.length - 1]; if (v && v.ux * e.ux + v.uy * e.uy > 0.9995) { const s = v.l + e.l || 1; v.x = (v.x * v.l + e.x * e.l) / s; v.y = (v.y * v.l + e.y * e.l) / s; v.l = s; } else F.push(Object.assign({}, e)); }
    if (F.length > 3) { const v = F[F.length - 1], e = F[0]; if (v.ux * e.ux + v.uy * e.uy > 0.9995) { const s = v.l + e.l; e.x = (v.x * v.l + e.x * e.l) / s; e.y = (v.y * v.l + e.y * e.l) / s; e.l = s; F.pop(); } } if (F.length === E.length) break; E = F; }
  if (E.length < 3) return null; const O = [], n = E.length;
  for (let i = 0; i < n; i++) { const a = E[(i + n - 1) % n], b = E[i], c = a.ux * b.uy - a.uy * b.ux; if (Math.abs(c) < 0.03) return null; const t = ((b.x - a.x) * b.uy - (b.y - a.y) * b.ux) / c, x = a.x + a.ux * t, y = a.y + a.uy * t;
    const ex = a.x + a.ux * a.l / 2, ey = a.y + a.uy * a.l / 2, gx = b.x - b.ux * b.l / 2, gy = b.y - b.uy * b.l / 2; if (Math.hypot(x - (ex + gx) / 2, y - (ey + gy) / 2) > tol * 6) return null; O.push([x, y]); }
  return O; }
// Vielecke füllen (gerade/ungerade), f = feine Punkte je Einheit
function fuellen(PS, w, h, f) { const O = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { const yy = (y + 0.5) / f, X = []; for (const P of PS) for (let i = 0, n = P.length; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; if ((a[1] <= yy) !== (b[1] <= yy)) X.push(a[0] + (yy - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
    if (!X.length) continue; X.sort((p, q) => p - q); for (let k = 0; k + 1 < X.length; k += 2) { const x0 = Math.max(0, Math.ceil(X[k] * f - 0.5 - 1e-6)), x1 = Math.min(w, Math.ceil(X[k + 1] * f - 0.5 - 1e-6)); if (x1 > x0) O.fill(1, y * w + x0, y * w + x1); } }
  return O; }

// Eine Lage (Liste Z: Mitte x, Mitte y, Länge) → beruhigte Vielecke in Rechen-Punkten
function lage(Z, x0, y0, w2, h2, gr, zu) { let M = new Uint8Array(w2 * h2);
  // jede Zelle wird waagrecht so weit gezogen, wie sie hoch ist (ab ihrer Mitte: auf der Sonnenseite kein dunkler Saum)
  for (let k = 0; k < Z.length; k += 3) { const cx = (Z[k] - x0) * R, cy = (Z[k + 1] - y0) * R, l = Z[k + 2] * R; for (let y = Math.floor(cy - R); y < cy + R; y++) { const b = (R - Math.abs(y + 0.5 - cy)) * 2; if (b <= 0) continue; const a = Math.round(cx + Math.min(0, l) - (l < 0 ? b : 0)), e = Math.round(cx + Math.max(0, l) + (l < 0 ? 0 : b)); M.fill(1, y * w2 + a, y * w2 + e); } }
  if (gr > 14) { M = raute(M, w2, h2, zu, 1); M = raute(M, w2, h2, zu, 0);            // Lücken zu (Latten → Band)
    M = raute(M, w2, h2, 1, 0); M = raute(M, w2, h2, 1, 1); }                         // Nasen weg
  const tol = (gr < 30 ? 1.1 : gr < 70 ? 1.5 : 2) * R, PS = [];
  for (const U of umrisse(M, w2, h2)) { const f = Math.abs(flaeche(U)); if (f < 10 * R * R) continue; const V = ecken(U, tol); if (V.length < 3) continue; const E = einrasten(V, tol); PS.push(E && Math.abs(Math.abs(flaeche(E)) - f) < f * 0.2 + 30 ? E : V); }
  return PS; }
function bauen(sp) {
  const hm = sp.hmap, hw = sp.hw, hh = sp.hh, SX = lauf(), Z = [[], []]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) { const h = Math.min(62, hm[j * hw + i]) - HAB; if (h < HMIN) continue; const X = (i - 16) * 2 + 1, Y = (j - 16) * 2 + 1, sx = X - Y, sy = (X + Y) / 2, e = sx + h * SX; Z[h > 13 ? 1 : 0].push(sx, sy, h * SX); x0 = Math.min(x0, sx, e); x1 = Math.max(x1, sx, e); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
  if (x1 < x0) return null;
  x0 = Math.floor(x0) - 10; y0 = Math.floor(y0) - 8; x1 = Math.ceil(x1) + 10; y1 = Math.ceil(y1) + 8; const w = x1 - x0, h = y1 - y0, gr = Math.min(w - 20, (h - 16) * 2), B = new Uint16Array(w * h);
  // hohe Teile (Haus, Mast, Baum) und niedrige (Zaun, Hecke, Beet) getrennt: sonst verschmilzt der Vorgarten zu einem dunklen Fleck
  for (let q = 0; q < 2; q++) if (Z[q].length) { const F = fuellen(lage(Z[q], x0, y0, w * R, h * R, gr, 1), w * 4, h * 4, 4 / R); for (let y = 0; y < h * 4; y++) for (let x = 0, i = y * w * 4; x < w * 4; x++, i++) if (F[i]) B[(y >> 2) * w + (x >> 2)] |= 1 << (((y & 3) << 2) | (x & 3)); }
  return { x: x0, y: y0, w, h, B }; }

const S57 = window.SCHATTEN57 = { ms: 0, n: 0,
  form(sp) { const k = lauf().toFixed(4); if (k !== sk) { sk = k; C = new WeakMap(); } let f = C.get(sp.hmap); if (f === undefined) { const t = performance.now(); f = bauen(sp); C.set(sp.hmap, f); S57.ms += performance.now() - t; S57.n++; } return f; },
  // Bereich x0…y1 (Welt-Punkte) neu stempeln: B = Uint16-Feld der Breite W, ox/oy = Lage des Feldes (0, 0)
  stempeln(B, W, inst, ox, oy, x0, y0, x1, y1) { for (let y = y0; y <= y1; y++) B.fill(0, y * W + x0, y * W + x1 + 1);
    for (const s of inst) { const bx = ox + (s.tx - s.ty) * 16, by = oy + (s.tx + s.ty) * 8, sp = s.spr; if (!sp || !sp.hmap || by - sp.hh * 2 > y1 || by + sp.hh * 2 + sp.hw * 2 < y0 || bx - sp.hh * 2 - 200 > x1 || bx + sp.hw * 2 + 200 < x0) continue; const f = S57.form(sp); if (!f) continue;
      const fx = Math.round(bx) + f.x, fy = Math.round(by) + f.y, xa = Math.max(x0, fx), xb = Math.min(x1, fx + f.w - 1); if (xb < xa) continue;
      for (let y = Math.max(y0, fy), ye = Math.min(y1, fy + f.h - 1); y <= ye; y++) for (let x = xa, i = y * W + xa, k = (y - fy) * f.w + xa - fx; x <= xb; x++, i++, k++) { const v = f.B[k]; if (v) B[i] |= v; } } } };
}
