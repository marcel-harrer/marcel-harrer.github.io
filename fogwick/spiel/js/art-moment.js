// Fogwick 1985 – Grafik für die großen Momente (js/art-moment.js). Nur Zeichnen, keine Logik.
//  · Bau-Gerüst: Holzgerüst mit Planen, Leiter, Eimer am Seilzug, Bau-Laterne – für jede Grundfläche (1×1 bis 6×6) und 1–4 Etagen,
//    getrennt in „hinten“ und „vorn“ (das Haus liegt dazwischen), 4 Anordnungen je Drehung des Gebäudes.
//  · Ortsschild „FOGWICK – Pop. N“ in 6 Stufen (Holzschild → bemalt → Blumenkasten → Emaille mit Wappen → Steinsockel mit Laternen → leuchtende Ziegelmauer), beidseitig lesbar, alle 4 Drehungen.
//  · Markttag-Deko: Wimpelkette, Lichterkette, Lampion-Kette, Banner „MARKET DAY“ – Farben wie die Marktstände (flaechen-art.js).
// Alles sind normale Modelle des Bau-Werkzeugs WART.K2 (wie art-k2.js / flaechen-art.js): Licht, Nacht, Nah-Detail (2× fein) kommen von selbst.
// Schnittstelle: window.MOMENTART (siehe unten). Braucht world-art.js davor.
(() => {
'use strict';
const WA = window.WART, K = WA && WA.K2; if (!K) { console.warn('art-moment: WART.K2 fehlt'); return; }
const { def: def0, P, C, E, lin, mulc, mixc, hash, fbm, pick } = K;
const def = (id, fw, fh, top, fn) => def0(id, fw, fh, top, (m, v) => { if (m.rec) return; fn(m, v); });   // kein Rückwand-Füller: wir zeichnen alle Seiten selbst
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2;

// ---------- Farben ----------
const HOLZ = lin('#d2a86c'), HOLZ2 = lin('#bb8c52'), HOLZD = lin('#8c6238'), HOLZA = lin('#7c5c3e'), HOLZA2 = lin('#684a30');
const SEIL = lin('#d9c79a'), SEILD = lin('#a8946a'), PLANE = lin('#eadfbe'), PLANE2 = lin('#d5c69c'), PLANEM = lin('#7fb8a4'), PLANEK = lin('#de7a5c');
const EISEN = lin('#2e3238'), MESSING = lin('#c8a046'), CREME = lin('#f3e8c8'), GRUEN = lin('#3f6a4c'), GRUEND = lin('#2f5240'), ROTL = lin('#b03a2e'), GOLDL = lin('#e0b040');
const STANDF = [P.rot, P.weiss, P.senf, lin('#2f6ac0'), lin('#3e8a5a'), P.weiss];   // Wimpel: die Farben der Marktstände
const BIRNEN = [lin('#ff5a48'), lin('#ffd24a'), lin('#58d878'), lin('#58a8ff'), lin('#ff8ad0')];
const STRICK = [P.koralle, P.senf, P.tuerkis, P.flieder];   // Rosies Schild-Wärmer: je Stadtstufe ein Streifen

// ---------- kleine Bau-Helfer ----------
// Kasten mit allen Seiten (verdeckte Seiten wirft put() selbst weg) – so stimmt jede Drehung
function B(m, x0, y0, z0, x1, y1, z1, side, top) {
  m.ex = (m.ex || 0) + 1;
  for (let X = x0; X <= x1 + 1e-6; X += 0.5) for (let Z = z0; Z <= z1 + 1e-6; Z += 0.5) { let o = m.reset(); side(o, X - x0, Z - z0, X, y1, Z, 'y'); m.put(X, y1, Z, 0, 1, 0); o = m.reset(); side(o, x1 - X, Z - z0, X, y0, Z, 'y'); m.put(X, y0, Z, 0, -1, 0); }
  for (let Y = y0; Y <= y1 + 1e-6; Y += 0.5) for (let Z = z0; Z <= z1 + 1e-6; Z += 0.5) { let o = m.reset(); side(o, y1 - Y, Z - z0, x1, Y, Z, 'x'); m.put(x1, Y, Z, 1, 0, 0); o = m.reset(); side(o, Y - y0, Z - z0, x0, Y, Z, 'x'); m.put(x0, Y, Z, -1, 0, 0); }
  for (let Y = y0; Y <= y1 + 1e-6; Y += 0.5) for (let X = x0; X <= x1 + 1e-6; X += 0.5) { const o = m.reset(); (top || side)(o, X - x0, Y - y0, X, Y, z1, 'z'); m.put(X, Y, z1, 0, 0, 1); }
  m.ex--;
}
// dünnes Tuch/Brett in einer senkrechten Ebene, von beiden Seiten sichtbar. ax 'x': Ebene y = pl, läuft entlang X; ax 'y': Ebene x = pl, läuft entlang Y.
// mat(o, u, v, vorn): u entlang der Kante (von a0), v = Höhe über z0; vorn = Blick auf die +Seite (dort läuft u von links nach rechts)
function tuch(m, ax, pl, a0, a1, z0, z1, mat, th) {
  th = th || 0; m.ex = (m.ex || 0) + 1;
  for (let a = a0; a <= a1 + 1e-6; a += 0.5) for (let Z = z0; Z <= z1 + 1e-6; Z += 0.5) for (let s = 0; s < 2; s++) {
    const o = m.reset(), u = ax === 'x' ? (s ? a1 - a : a - a0) : (s ? a - a0 : a1 - a); mat(o, u, Z - z0, !s, a, Z); if (o.skip) continue;
    if (ax === 'x') m.put(a, pl + (s ? -th : th), Z, 0, s ? -1 : 1, 0); else m.put(pl + (s ? -th : th), a, Z, s ? -1 : 1, 0, 0);
  }
  m.ex--;
}
const holzM = (c1, c2, s) => (o, t, k, X, Y, Z) => { const n = hash(Math.floor(Z * 1.4 + X * 0.7), Math.floor(t * 2 + Y * 0.7), s); o.c = mulc(mixc(c1, c2, n), 0.9 + n * 0.2); o.sp = 0.05; };
const flach = (c, sp) => o => { o.c = c; if (sp) { o.sp = sp; o.sh = 28; } };
const brettM = (c1, c2, s, hor) => (o, u, v, X, Y, Z, f) => { const a = f === 'z' ? (hor ? v : u) : v, b = f === 'z' ? (hor ? u : v) : u, row = Math.floor(a / 1.2), n = hash(row, Math.floor((b + row * 5) / 8), s); let c = mulc(mixc(c1, c2, n), 0.9 + 0.2 * hash(Math.floor(b * 1.3), row, s + 1)); if (f === 'z' && (a % 1.2) < 0.3) c = mulc(HOLZD, 0.75); if (f !== 'z') c = mulc(c, 0.82); o.c = c; o.sp = 0.05; };
function blume(m, x, y, z, c, r) { r = r || 0.6; m.ell(x, y, z, r, r, r * 0.9, (o, t, p) => { o.c = p < 1.25 ? c : P.laub; o.sp = 0.12; }); }
function grasbueschel(m, x, y, s) { for (let k = 0; k < 5; k++) { const a = k * 1.3 + s, r = 0.3 + (k % 3) * 0.35; m.rod([x + Math.cos(a) * r, y + Math.sin(a) * r, 0], [x + Math.cos(a) * r * 2.2, y + Math.sin(a) * r * 2.2, 1.4 + (k % 2) * 0.7], 0.22, o => { o.c = k % 2 ? P.laub2 : P.laubH; }); } }
// Zylinder rundum (m.cyl zeichnet nur die vordere Hälfte – in gedrehten Ansichten fehlte sonst eine Seite)
function zyl(m, cx, cy, r, z0, z1, mat, cap) { const nt = Math.ceil(TAU * r / 0.45) + 4;
  for (let b = 0; b < nt; b++) { const t = b / nt * TAU, c = Math.cos(t), s = Math.sin(t); for (let Z = z0; Z <= z1 + 1e-6; Z += 0.5) { const o = m.reset(); mat(o, t * r, Z - z0, cx + c * r, cy + s * r, Z); m.put(cx + c * r, cy + s * r, Z, c, s, 0); } }
  if (cap) for (let Y = -r; Y <= r; Y += 0.5) for (let X = -r; X <= r; X += 0.5) if (X * X + Y * Y <= r * r) { const o = m.reset(); cap(o, X, Y, cx + X, cy + Y, z1); m.put(cx + X, cy + Y, z1, 0, 0, 1); } }
function eimer(m, x, y, z, c) { zyl(m, x, y, 0.85, z, z + 1.7, (o, u, v) => { o.c = mulc(c || P.blech, v > 1.3 ? 1.15 : 0.95); o.sp = 0.5; o.sh = 30; }, o => { o.c = mulc(lin('#8c8478'), 0.8); }); }

// ---------- Schrift (auf Schildern und Bannern) ----------
const F5 = { A: '01110,10001,10001,11111,10001,10001,10001', B: '11110,10001,10001,11110,10001,10001,11110', C: '01110,10001,10000,10000,10000,10001,01110', D: '11110,10001,10001,10001,10001,10001,11110', E: '11111,10000,10000,11110,10000,10000,11111', F: '11111,10000,10000,11110,10000,10000,10000', G: '01110,10001,10000,10111,10001,10001,01111', H: '10001,10001,10001,11111,10001,10001,10001', I: '01110,00100,00100,00100,00100,00100,01110', J: '00111,00010,00010,00010,00010,10010,01100', K: '10001,10010,10100,11000,10100,10010,10001', L: '10000,10000,10000,10000,10000,10000,11111', M: '10001,11011,10101,10101,10001,10001,10001', N: '10001,11001,10101,10011,10001,10001,10001', O: '01110,10001,10001,10001,10001,10001,01110', P: '11110,10001,10001,11110,10000,10000,10000', Q: '01110,10001,10001,10001,10101,10010,01101', R: '11110,10001,10001,11110,10100,10010,10001', S: '01111,10000,10000,01110,00001,00001,11110', T: '11111,00100,00100,00100,00100,00100,00100', U: '10001,10001,10001,10001,10001,10001,01110', V: '10001,10001,10001,10001,10001,01010,00100', W: '10001,10001,10001,10101,10101,11011,10001', X: '10001,10001,01010,00100,01010,10001,10001', Y: '10001,10001,01010,00100,00100,00100,00100', Z: '11111,00001,00010,00100,01000,10000,11111',
  0: '01110,10001,10011,10101,11001,10001,01110', 1: '00100,01100,00100,00100,00100,00100,01110', 2: '01110,10001,00001,00010,00100,01000,11111', 3: '11110,00001,00001,01110,00001,00001,11110', 4: '00010,00110,01010,10010,11111,00010,00010', 5: '11111,10000,11110,00001,00001,10001,01110', 6: '00110,01000,10000,11110,10001,10001,01110', 7: '11111,00001,00010,00100,01000,01000,01000', 8: '01110,10001,10001,01110,10001,10001,01110', 9: '01110,10001,10001,01111,00001,00010,01100', '.': '0,0,0,0,0,0,1', ' ': '00,00,00,00,00,00,00', '-': '000,000,000,111,000,000,000' };
const F3 = { A: '010,101,111,101,101', B: '110,101,110,101,110', C: '011,100,100,100,011', D: '110,101,101,101,110', E: '111,100,110,100,111', F: '111,100,110,100,100', G: '011,100,101,101,011', H: '101,101,111,101,101', I: '111,010,010,010,111', J: '001,001,001,101,010', K: '101,101,110,101,101', L: '100,100,100,100,111', M: '101,111,111,101,101', N: '110,101,101,101,101', O: '010,101,101,101,010', P: '110,101,110,100,100', Q: '010,101,101,111,011', R: '110,101,110,101,101', S: '011,100,010,001,110', T: '111,010,010,010,010', U: '101,101,101,101,111', V: '101,101,101,101,010', W: '101,101,111,111,101', X: '101,101,010,101,101', Y: '101,101,010,010,010', Z: '111,001,010,100,111',
  0: '111,101,101,101,111', 1: '010,110,010,010,111', 2: '111,001,111,100,111', 3: '111,001,111,001,111', 4: '101,101,111,001,001', 5: '111,100,111,001,111', 6: '111,100,111,101,111', 7: '111,001,001,010,010', 8: '111,101,111,101,111', 9: '111,101,111,001,111', '.': '0,0,0,0,1', ' ': '0,0,0,0,0', '-': '00,00,11,00,00' };
// Text → { w, h, at(u, v) }: at = Farbe gesetzt? u von links, v von unten (in Schrift-Punkten)
function schrift(str, font, gap) {
  const F = font === 3 ? F3 : F5, h = font === 3 ? 5 : 7, cols = []; gap = gap == null ? 1 : gap;
  for (const ch of String(str).toUpperCase()) { const g = (F[ch] || F[' ']).split(','), w = g[0].length; for (let i = 0; i < w; i++) { let bits = 0; for (let j = 0; j < h; j++) if (g[j][i] === '1') bits |= 1 << (h - 1 - j); cols.push(bits); } for (let i = 0; i < gap; i++) cols.push(0); }
  while (cols.length && !cols[cols.length - 1]) cols.pop();
  return { w: cols.length, h, at: (u, v) => { const i = Math.floor(u), j = Math.floor(v); return i >= 0 && i < cols.length && j >= 0 && j < h && !!(cols[i] >> j & 1); } };
}

// zwei Texte nebeneinander (Abstand in Punkten)
function neben(a, b, gap) { return { w: a.w + gap + b.w, h: Math.max(a.h, b.h), at: (u, v) => a.at(u, v) || b.at(u - a.w - gap, v) }; }
const POPT = { w: 16, h: 7, at: (u, v) => { const i = Math.floor(u), j = 6 - Math.floor(v); if (i < 0 || i > 15 || j < 0 || j > 6) return false; return ['1110011001110', '1001100101001', '1001100101001', '1110100101110', '1000100101000', '1000100101000', '10000110010001'][j][i] === '1'; } };   // „POP.“ schmal (4 breit)

const POP5 = (() => { const t = schrift('POP', 5), w = t.w + 3; return { w, h: 7, at: (u, v) => t.at(u, v) || (u >= t.w + 1 && u < t.w + 3 && v >= 0 && v < 2) }; })();   // Punkt 2×2, damit er auch schräg auf der Tafel sichtbar bleibt

// ====================== Bau-Gerüst ======================
const GH = 7.5;   // Höhe einer Gerüst-Etage (Tür ~9, Figur ~11)
// teil 'v' = die beiden Seiten zum Betrachter (+X, +Y) samt Leiter, Eimer, Laterne; 'h' = die beiden hinteren Seiten.
// dreh 0–3 = Drehung des Gebäudes: Leiter und Baustellen-Kram stehen auf der Tür-Seite, die Planen hängen jedes Mal anders.
function geruest(m, W, H, L, teil, dreh, jobs) {
  const J = fn => { if (jobs) jobs.push(fn); else fn(); };   // jobs: Bau in kleinen Häppchen (je Bild ein paar) statt am Stück
  const AX = W * 16, BY = H * 16, e = 1.4, d = 2.3, zT = L * GH, sd = W * 31 + H * 17 + L * 7 + dreh * 101, klein = W * H <= 1;
  const S = { yp: { len: AX, pt: (a, q) => [a, BY - e - q], n: [0, 1], ax: 'x', i: 0 }, xp: { len: BY, pt: (a, q) => [AX - e - q, a], n: [1, 0], ax: 'y', i: 1 }, yn: { len: AX, pt: (a, q) => [a, e + q], n: [0, -1], ax: 'x', i: 2 }, xn: { len: BY, pt: (a, q) => [e + q, a], n: [-1, 0], ax: 'y', i: 3 } };
  const stange = holzM(HOLZ2, HOLZD, sd), strebe = holzM(HOLZ2, HOLZD, sd + 3), deck = brettM(HOLZ, HOLZ2, sd + 5, true), seen = new Set();
  const pole = (x, y, top) => { const k = Math.round(x * 2) + ',' + Math.round(y * 2); if (seen.has(k)) return; seen.add(k);
    m.tube([x, y, 0], [x, y, top], 0.55, stange);
    B(m, x - 1.1, y - 1.1, 0, x + 1.1, y + 1.1, 0.4, flach(HOLZD));   // Fußbrett
    for (let k2 = 1; k2 <= L; k2++) m.tube([x, y, k2 * GH - 1.3], [x, y, k2 * GH - 0.3], 0.72, o => { o.c = SEILD; });   // Seil-Bindung am Knoten
    zyl(m, x, y, 0.55, top, top, flach(HOLZ), o => { o.c = mulc(HOLZ, 1.15); }); };
  const sides = teil === 'v' ? ['yp', 'xp'] : ['yn', 'xn'];
  for (const sk of sides) {
    const s = S[sk], a0 = e, a1 = s.len - e, n = Math.max(1, Math.round((a1 - a0) / 13)), st = (a1 - a0) / n, vorn = teil === 'v';
    const along = (a, q, z) => { const p = s.pt(a, q); return [p[0], p[1], z]; };
    // Pfosten (Ecken, die zu einer vorderen Seite gehören, zeichnet die vordere Seite)
    for (let i = 0; i <= n; i++) { if (!vorn && ((sk === 'yn' && i === n) || (sk === 'xn' && i === n))) continue; const a = a0 + i * st, p = s.pt(a, 0); J(() => pole(p[0], p[1], zT + 4.4 + hash(s.i * 9 + i, 3, sd) * 1.1)); }
    // je Etage: Längsholz, Querhölzer, Bohlen
    for (let k = 1; k <= L; k++) { const z = k * GH;
      J(() => m.tube(along(a0 - 0.8, 0, z - 0.8), along(a1 + 0.8, 0, z - 0.8), 0.36, stange));
      J(() => { for (let i = 0; i <= n; i++) m.tube(along(a0 + i * st, -0.3, z - 0.45), along(a0 + i * st, d + 0.2, z - 0.45), 0.36, strebe); });
      J(() => { const p0 = s.pt(a0 - 0.6, 0.35), p1 = s.pt(a1 + 0.6, d); B(m, Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), z - 0.1, Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1]), z + 0.5, (o, u, v, X, Y, Z, f) => { o.c = mulc(HOLZ2, 0.78); }, (o, u, v, X, Y) => { deck(o, s.ax === 'x' ? X : Y, s.ax === 'x' ? Y : X, X, Y, z, 'z'); }); });
    }
    // Geländer oben (Hand- und Knieleiste)
    J(() => m.tube(along(a0, 0, zT + 3.6), along(a1, 0, zT + 3.6), 0.34, stange));
    // Kreuz-Streben und Planen je Feld
    for (let i = 0; i < n; i++) for (let k = 1; k <= L; k++) J(() => { const aL = a0 + i * st, aR = aL + st, zb = (k - 1) * GH + 0.6, zt = k * GH - 1.2, r = hash(s.i * 13 + i, k, sd);
      if (r > 0.52 || (L === 1 && n === 1 && sk === 'xp')) { const up = (i + k) & 1; m.tube(along(up ? aL : aR, 0.15, zb), along(up ? aR : aL, 0.15, zt), 0.3, strebe); }
      const tarp = r < 0.27 || (vorn && k === L && L > 1 && hash(s.i, i, sd + 9) < 0.34) || (vorn && L === 1 && i === (sk === 'yp' ? 0 : n - 1) && n > 1);
      if (tarp && !(k === 1 && vorn && ((dreh & 1) ? sk === 'xp' : sk === 'yp') && i === Math.min(n - 1, Math.floor(((dreh & 2) ? 0.68 : 0.32) * n)))) {
        const ci = hash(s.i * 5 + i, k * 3, sd + 21), col = ci < 0.55 ? PLANE : ci < 0.8 ? PLANEM : PLANEK, col2 = ci < 0.55 ? PLANEK : PLANE, len = st - 1.6, h = zt + 0.9 - zb - 0.4, ph = hash(i, k, sd + 4) * 6;
        const pl = sk === 'yp' ? BY - e + 0.55 : sk === 'xp' ? AX - e + 0.55 : sk === 'yn' ? e - 0.55 : e - 0.55;
        tuch(m, s.ax, pl, aL + 0.8, aR - 0.8, zb + 0.4, zt + 0.9, (o, u, v, front, a) => { const t = (a - aL - 0.8) / len, sagB = Math.sin(Math.PI * t) * 1.1, sagT = Math.sin(Math.PI * t) * 0.7;
          if (v < sagB * (0.6 + 0.4 * Math.sin(t * 9 + ph)) || v > h - sagT) { o.skip = true; return; }
          const fold = Math.sin(t * len * 1.25 + ph) * 0.5 + Math.sin(t * len * 0.5 + ph * 2) * 0.5; let c = mulc(col, 0.9 + fold * 0.1 + (v / h) * 0.06);
          if (v > 1.6 && v < 2.9) c = mulc(col2, 0.92 + fold * 0.08);                                       // Farbstreifen unten
          if (v > h - sagT - 0.9 && (Math.round(t * len * 2) % 5) === 0) { c = MESSING; o.sp = 0.6; }       // Ösen
          if (!front) c = mulc(c, 0.82);
          o.c = c; o.sp = o.sp || 0.04; o.dn = s.ax === 'x' ? [fold * 0.35, 0, 0] : [0, fold * 0.35, 0]; o.bias = 0.2; }, 0.05);
        for (const tt of [0.02, 0.5, 0.98]) m.tube(along(aL + 0.8 + tt * len, -0.5, zt + 0.7 - (tt === 0.5 ? 0.7 : 0)), along(aL + 0.8 + tt * len, 0, zt + 1.35 - (k === L ? 0 : 0)), 0.16, o => { o.c = SEIL; });   // Bändel zum Längsholz
      }
    });
    // eingerollte Plane auf dem obersten Geländer (wartet auf Regen)
    if (vorn && !klein && n >= 2 && sk === ((dreh & 1) ? 'yp' : 'xp')) J(() => { const i = (dreh & 2) ? 0 : n - 1, aL = a0 + i * st + 1.4, aR = aL + st - 2.8;
      m.tube(along(aL, -0.2, zT + 2.7), along(aR, -0.2, zT + 2.7), 1.05, (o, t, k) => { const ring = Math.abs(k - 0.2) < 0.04 || Math.abs(k - 0.8) < 0.04; o.c = ring ? SEILD : mulc(PLANE, 0.86 + 0.14 * Math.sin(t * 3)); });
      for (const a of [aL, aR]) { const p = s.pt(a, -0.2); m.ell(p[0], p[1], zT + 2.7, 0.9, 0.9, 0.9, o => { o.c = mulc(PLANE2, 0.9); }); } });
  }
  if (teil !== 'v') return;
  // ---- Tür-Seite: Leiter, Warn-Bock, Eimer, Säcke, Bretterstapel ----
  const tk = (dreh & 1) ? 'xp' : 'yp', ts = S[tk], fr = (dreh & 2) ? 0.68 : 0.32, n = Math.max(1, Math.round((ts.len - 2 * e) / 13)), st = (ts.len - 2 * e) / n, bay = Math.min(n - 1, Math.floor(fr * n)), aM = e + (bay + 0.5) * st;
  const T = (a, q, z) => { const p = ts.pt(a, q); return [p[0], p[1], z]; };
  J(() => { const top = GH + 3.2, lean = klein ? 1.6 : 2.6; for (const da of [-1, 1]) m.tube(T(aM + da, -lean, 0), T(aM + da, -0.2, top), 0.3, holzM(HOLZ2, HOLZD, sd + 31));
    for (let z = 1.3; z < top - 0.6; z += 1.5) { const q = -lean + (lean - 0.2) * z / top; m.tube(T(aM - 1, q, z), T(aM + 1, q, z), 0.24, flach(HOLZ)); } });
  if (!klein) J(() => {
    // Warn-Bock (rot-weiß) auf der anderen Hälfte der Tür-Seite
    const aW = e + (fr < 0.5 ? 0.74 : 0.2) * (ts.len - 2 * e), w = Math.min(6.4, st * 0.6);
    for (const da of [-w / 2 + 0.5, w / 2 - 0.5]) { m.tube(T(aW + da, -2.3, 0), T(aW + da, -1.5, 3.4), 0.26, flach(HOLZA)); m.tube(T(aW + da, -0.7, 0), T(aW + da, -1.5, 3.4), 0.26, flach(HOLZA)); }
    { const p0 = ts.pt(aW - w / 2, -1.7), p1 = ts.pt(aW + w / 2, -1.3); B(m, Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), 2.3, Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1]), 3.7, (o, u, v, X, Y) => { const a = tk === 'yp' ? X : Y; o.c = Math.floor((a + v * 0.9) / 1.5) % 2 ? P.rot : P.weiss; o.sp = 0.15; }); }
    // Eimer, Zementsäcke, Bretterstapel, Farbdosen unter der ersten Etage
    const aE = aM + (fr < 0.5 ? -st * 0.55 : st * 0.55), q1 = ts.pt(aE, 1.9); eimer(m, q1[0], q1[1], 0, P.blech);
    const aS = e + (fr < 0.5 ? 0.6 : 0.36) * (ts.len - 2 * e); for (let k = 0; k < 3; k++) { const p = ts.pt(aS + (k === 2 ? 0.7 : k * 2.3), 1.7 + (k % 2) * 0.3); m.ell(p[0], p[1], k === 2 ? 2.3 : 0.9, 1.25, 1.25, 0.95, (o, t, ph) => { o.c = mulc(lin('#cfc3a6'), 0.88 + 0.16 * hash(Math.floor(t * 3), Math.floor(ph * 3), sd + k)); if (Math.abs(ph - 1.57) < 0.18) o.c = lin('#8fa6b4'); }); }
    if (W + H >= 4) { const aP = e + (fr < 0.5 ? 0.9 : 0.08) * (ts.len - 2 * e); for (let k = 0; k < 3; k++) { const p0 = ts.pt(aP - 3 + k * 0.4, -2.4 + k * 0.2), p1 = ts.pt(aP + 3 + k * 0.4, -0.6 + k * 0.2); B(m, Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), k * 0.6, Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1]), k * 0.6 + 0.5, (o, u, v, X, Y) => { o.c = mulc(HOLZ2, 0.8); }, (o, u, v, X, Y) => { o.c = mulc(mixc(HOLZ, HOLZ2, hash(Math.floor((tk === 'yp' ? Y : X) * 1.2), k, sd)), 1.02); }); } }
  });
  // Bau-Laterne an der ersten Etage (nachts ein warmer Punkt)
  J(() => { const aL = klein ? e + 1 : aM + (fr < 0.5 ? st * 0.42 : -st * 0.42), p = ts.pt(aL, -0.7), zl = GH - 3.4; m.tube([p[0], p[1], zl + 1.2], [p[0], p[1], GH - 0.8], 0.14, flach(EISEN));
    zyl(m, p[0], p[1], 0.62, zl + 0.9, zl + 1.3, flach(EISEN), flach(EISEN)); m.ell(p[0], p[1], zl + 0.3, 0.6, 0.6, 0.7, o => { o.c = lin('#fff0c8'); o.e = E(P.warm, 2.2); o.sp = 0.5; }); zyl(m, p[0], p[1], 0.5, zl - 0.6, zl - 0.3, flach(EISEN));
    m.light(p[0] + ts.n[0] * 1.5, p[1] + ts.n[1] * 1.5, zl, 26, P.warm, 0.75, 'lamp'); });
  if (klein) return;
  // ---- oben: Galgen mit Seilzug und Eimer, Wimpel am höchsten Pfosten ----
  J(() => { const ok = (dreh & 1) ? 'yp' : 'xp', os = S[ok], n2 = Math.max(1, Math.round((os.len - 2 * e) / 13)), st2 = (os.len - 2 * e) / n2, a = e + ((dreh & 2) ? 1 : Math.max(1, n2 - 1)) * st2 * (n2 > 1 ? 1 : 0.5), O = (q, z) => { const p = os.pt(a, q); return [p[0], p[1], z]; };
    m.tube(O(0.4, zT + 3.2), O(-3.4, zT + 5.6), 0.34, holzM(HOLZ2, HOLZD, sd + 41)); m.tube(O(0.2, zT + 0.6), O(-1.9, zT + 4.5), 0.26, holzM(HOLZ2, HOLZD, sd + 42));
    { const p = O(-3.2, zT + 5.0); m.ell(p[0], p[1], p[2], 0.7, 0.7, 0.7, flach(EISEN, 0.5)); const zB = Math.max(3.4, zT - 4.2); m.tube([p[0], p[1], p[2] - 0.5], [p[0], p[1], zB + 2.6], 0.13, flach(SEIL)); m.tube([p[0] - 0.7, p[1], zB + 1.7], [p[0], p[1], zB + 2.7], 0.1, flach(SEIL)); m.tube([p[0] + 0.7, p[1], zB + 1.7], [p[0], p[1], zB + 2.7], 0.1, flach(SEIL)); eimer(m, p[0], p[1], zB, lin('#b8c2c8')); } });
  J(() => { const x = AX - e, y = BY - e, zt = zT + 5.6; m.tube([x, y, zT + 4.2], [x, y, zt + 3.6], 0.2, flach(HOLZD));
    for (let u = 0; u <= 4.2; u += 0.5) for (let v = 0; v <= 2.6; v += 0.5) { if (Math.abs(v - 1.3) > 1.3 * (1 - u / 4.4)) continue; for (const sg of [1, -1]) { const o = m.reset(); o.c = mulc(P.rot, 0.92 + 0.12 * Math.sin(u * 1.6)); o.bias = 0.3; if (dreh & 1) m.put(x - 0.2 - u, y, zt + 0.8 + v + Math.sin(u * 1.4) * 0.25, 0, sg, 0); else m.put(x, y - 0.2 - u, zt + 0.8 + v + Math.sin(u * 1.4) * 0.25, sg, 0, 0); } } });
}
// Gerüste liegen in einem eigenen Speicher und werden in Häppchen gebaut (ein ganzes Gerüst am Stück kostet 5–15 ms, am Handy das Vierfache → würde ruckeln).
const GC = new Map(), GQ = [];
function gNorm(W, H, L, teil, dreh) { W = clamp(W | 0, 1, 6); H = clamp(H | 0, 1, 6); L = clamp(L | 0, 1, W * H <= 1 ? 2 : 4); dreh = teil === 'h' ? 0 : dreh & 3; return [W, H, L, teil, dreh, teil + W + 'x' + H + '_' + L + '_' + dreh]; }
function gStart(W, H, L, teil, dreh, key) { const m = new K.Model(W, H, L * GH + 26), jobs = []; geruest(m, W, H, L, teil, dreh, jobs); const e = { m, jobs, s: null, key }; GC.set(key, e); return e; }
function gEnde(e) { const S = e.m.finish(); S.door = null; S.sign = null; S.id = 'bm_ger_' + e.key; S.variant = 0; S.rot = 0; e.s = S; e.m = null; e.jobs = null; return S; }
function gSofort(W, H, L, teil, dreh) { const q = gNorm(W, H, L, teil, dreh); let e = GC.get(q[5]); if (!e) e = gStart(...q); if (!e.s) { for (const j of e.jobs) j(); gEnde(e); const i = GQ.indexOf(e); if (i >= 0) GQ.splice(i, 1); } return e.s; }
function gWunsch(W, H, L, teil, dreh) { const q = gNorm(W, H, L, teil, dreh); let e = GC.get(q[5]); if (!e) { e = gStart(...q); GQ.push(e); pumpe(); } return e.s; }
// Leerlauf-Pumpe: gebaut wird zwischen den Bildern, solange der Browser Zeit übrig hat (requestIdleCallback); ohne die Funktion in kleinen Zeit-Häppchen
let pumpT = 0;
function pumpe() { if (pumpT || !GQ.length) return; const go = d => { pumpT = 0; if (!GQ.length) return; const frei = d && d.timeRemaining ? d.timeRemaining() : 4; if (frei > 1.5) gArbeit(Math.min(6, frei - 1)); pumpe(); };
  pumpT = window.requestIdleCallback ? requestIdleCallback(go, { timeout: 400 }) : setTimeout(go, 24); }
// arbeitet höchstens ms Millisekunden an wartenden Gerüsten; gibt zurück, wie viele noch warten
const GST = { job: 0, ende: 0 };
function gArbeit(ms) { const t0 = performance.now(); let t = t0; while (GQ.length) { const e = GQ[0]; while (e.jobs.length) { e.jobs.shift()(); const n = performance.now(); if (n - t > GST.job) GST.job = n - t; t = n; if (n - t0 >= ms) return GQ.length; } gEnde(e); GQ.shift(); const n = performance.now(); if (n - t > GST.ende) GST.ende = n - t; t = n; if (n - t0 >= ms) break; } return GQ.length; }
// Etagen passend zur Haus-Höhe (hoehe = höchster Punkt in Welt-Punkten; fehlt sie: aus der Grundfläche geschätzt)
function etagen(w, h, hoehe) { if (!(hoehe > 0)) hoehe = w * h <= 1 ? 10 : w * h <= 4 ? 20 : 26; return clamp(Math.round(hoehe * 0.72 / GH), 1, w * h <= 1 ? 2 : 4); }
function hoeheVon(spr) { let z = 0; if (spr && spr.hmap) for (let i = 0; i < spr.hmap.length; i++) if (spr.hmap[i] > z) z = spr.hmap[i]; return z; }

// ====================== Ortsschild ======================
// 3×1 Felder, Tafel-Ebene y = 8. v = Einwohner (0–65535) | Rang << 16 (0 Dorf, 1 Markt, 2 Stadt, 3 Großstadt) | (zweite Zeile zeigt den Rang statt „POP. N“) << 20
const RANG = ['VILLAGE', 'MARKET TOWN', 'TOWN', 'CITY'];
function ortsschild(m, v, st) {
  const pop = v & 0xffff, rang = (v >> 16) & 3, modus = (v >> 20) & 1, y = 8, xL = 4, xR = 44, bx0 = 2, bx1 = 46, bz0 = 15, bz1 = 25, bw = bx1 - bx0;
  const T1 = schrift('FOGWICK', 5), zahl = schrift(String(pop), 5), T2 = modus ? schrift(RANG[rang], RANG[rang].length > 7 ? 3 : 5) : pop > 9999 ? neben(POPT, zahl, 2) : neben(POP5, zahl, pop > 999 ? 2 : 4), gemalt = st >= 2;
  // Boden: ausgetretene Erde um die Pfosten, Grasbüschel
  for (const x of [xL, xR]) { zyl(m, x, y, 2.2, 0, 0.3, flach(P.erde), (o, X, Y) => { o.c = mulc(P.erde2, 0.85 + hash(Math.floor(X * 2), Math.floor(Y * 2), 811) * 0.3); o.noH = true; }); grasbueschel(m, x - 2.4, y + 1.6, x); grasbueschel(m, x + 2.2, y - 1.8, x + 3); }
  if (gemalt) for (const x of [xL, xR]) B(m, x - 1.6, y - 1.6, 0, x + 1.6, y + 1.6, 1.4, (o, u, vv) => { o.c = mulc(P.stein, 0.85 + hash(Math.floor(u * 0.8), Math.floor(vv * 1.4), 812) * 0.25); }, o => { o.c = P.stein; });
  // Pfosten: roh und ungleich hoch (1) → weiß gestrichen mit grüner Kappe (2+) → Messing-Kugel (4)
  const pH = [st === 1 ? 30 : 30.2, st === 1 ? 28.6 : 30.2];
  [xL, xR].forEach((x, i) => { const h = pH[i];
    if (gemalt) { B(m, x - 0.9, y - 0.9, 1.4, x + 0.9, y + 0.9, h, (o, u, vv) => { o.c = mulc(CREME, 0.9 + hash(Math.floor(vv * 0.7), i, 813) * 0.1); o.sp = 0.12; }); B(m, x - 1.3, y - 1.3, h, x + 1.3, y + 1.3, h + 0.8, flach(GRUEN, 0.2)); if (st >= 4) m.ell(x, y, h + 1.9, 1.05, 1.05, 1.05, o => { o.c = MESSING; o.sp = 0.85; o.sh = 40; }); else m.cone(x, y, 1.1, 0.1, h + 0.8, 1.6, flach(GRUEND, 0.2)); }
    else { m.tube([x, y, 0], [x, y, h], 0.95, holzM(HOLZA, HOLZA2, 814 + i)); zyl(m, x, y, 0.95, h, h, flach(HOLZA), o => { o.c = mulc(HOLZ2, 0.95); }); } });
  // Rosies gestrickter Schild-Wärmer am linken Pfosten: je Stufe ein Streifen
  for (let k = 0; k < st; k++) m.tube([xL, y, 25.7 + k * 0.95], [xL, y, 25.7 + k * 0.95 + 0.9], gemalt ? 1.5 : 1.25, (o, t, kk, X, Y, Z) => { o.c = mulc(STRICK[k], 0.86 + 0.2 * ((Math.floor(t * 3) + Math.floor(Z * 2)) & 1)); o.sp = 0.02; });
  for (let j = 0; j < 4; j++) { const a = j * 1.57 + 0.6, r = gemalt ? 1.5 : 1.25; m.tube([xL + Math.cos(a) * r, y + Math.sin(a) * r, 25.8], [xL + Math.cos(a) * (r + 0.25), y + Math.sin(a) * (r + 0.25), 25], 0.16, flach(STRICK[st - 1])); }
  // Haupt-Tafel, ab Stufe 2 mit Bogen und kleinem Bild: Sonne über den Nebelhügeln
  const bogen = X => gemalt ? Math.max(0, 3.6 * (1 - ((X - 24) / 13) ** 2)) : 0, tu0 = (bw - T1.w) / 2, tv0 = 1.5;
  tuch(m, 'x', y, bx0, bx1, bz0, bz1 + 3.6, (o, u, vv, front, X) => { const top = bz1 - bz0 + bogen(X); if (vv > top) { o.skip = true; return; }
    const rand = u < 0.9 || u > bw - 0.9 || vv < 0.9 || vv > top - 0.9, ink = T1.at(u - tu0, vv - tv0);
    if (!gemalt) {   // drei rohe Bretter, Schrift von Hand mit heller Farbe
      const row = Math.floor(vv / 3.4), n = hash(row, Math.floor((u + row * 9) / 15), 815); let c = mulc(mixc(HOLZA, HOLZ2, n * 0.7), 0.88 + 0.2 * hash(Math.floor(u * 1.2), row, 816)); if ((vv % 3.4) < 0.5 && vv > 0.6) c = mulc(HOLZA2, 0.6);
      if (ink && hash(Math.floor(u), Math.floor(vv), 817) > 0.07) c = mulc(CREME, 0.92 + hash(Math.floor(u), Math.floor(vv), 818) * 0.1);
      if ((Math.abs(u - 2.2) < 0.3 || Math.abs(u - bw + 2.2) < 0.3) && (Math.abs(vv - 1.6) < 0.3 || Math.abs(vv - 8.4) < 0.3)) { c = EISEN; o.sp = 0.5; }   // Nägel
      o.c = c; o.sp = o.sp || 0.05; return; }
    let c = mulc(CREME, 0.96 + 0.05 * hash(Math.floor(u * 0.5), Math.floor(vv * 0.5), 819));
    if (vv > bz1 - bz0 - 0.2) {   // Bogen-Feld: Himmel, Sonne mit Strahlen, zwei Hügel, ein Nebelband
      const dx = X - 24, dz = vv - (bz1 - bz0) - 0.2, rr = Math.hypot(dx, dz);
      c = P.himmel; if (rr < 2.1) c = GOLDL; else if (rr < 3.4 && (Math.round(Math.atan2(dz, dx) * 5) & 1)) c = mulc(GOLDL, 1.05);
      if (dz < 1.3 - ((dx + 8) / 5.5) ** 2 || dz < 1.0 - ((dx - 8.5) / 6) ** 2) c = GRUEN; if (dz < 0.45) c = CREME;
    }
    if (rand) c = GRUEN;
    if (!rand && Math.abs(vv - (bz1 - bz0 - 0.55)) < 0.3 && vv < bz1 - bz0) c = GOLDL;
    if (ink) c = ROTL;
    o.c = c; o.sp = 0.14; o.sh = 24; if (st >= 4 && !rand) o.e = E(c, 0.16); }, 1.2);   // dicker als die Pfosten: die Tafel liegt auf beiden Seiten davor
  B(m, bx0, y - 1.2, bz0 - 0.5, bx1, y + 1.2, bz0, flach(gemalt ? GRUEND : HOLZA2)); for (let X = bx0; X <= bx1; X += 0.5) for (let Y = y - 1.2; Y <= y + 1.2; Y += 0.5) { const o = m.reset(); o.c = gemalt ? GRUEN : HOLZA; m.put(X, Y, bz1 + bogen(X), 0, 0, 1); }   // Unterkante
  // zweite Tafel an Haken: Einwohner (oder Rang)
  { const w2 = T2.w + 4, x0 = 24 - w2 / 2, x1 = 24 + w2 / 2, th2 = T2.h + 2.6, z1 = 13.8, z0 = z1 - th2;
    for (const x of [x0 + 2.6, x1 - 2.6]) m.tube([x, y, z1 - 0.2], [x, y, bz0 - 0.4], 0.2, flach(EISEN, 0.4));
    tuch(m, 'x', y, x0, x1, z0, z1, (o, u, vv) => { const rand = u < 0.7 || u > w2 - 0.7 || vv < 0.6 || vv > z1 - z0 - 0.6, ink = T2.at(u - 2, vv - 1.3);
      if (!gemalt) { o.c = ink ? mulc(lin('#3a2616'), 0.9) : mulc(mixc(HOLZ, HOLZ2, hash(Math.floor(u / 9), 2, 821)), 0.9 + 0.16 * hash(Math.floor(u * 1.2), Math.floor(vv), 822)); o.sp = 0.05; return; }
      o.c = rand ? GRUEN : ink ? GRUEND : mulc(CREME, 0.97); o.sp = 0.14; if (st >= 4 && !rand) o.e = E(o.c, 0.12); }, 1.2); B(m, x0, y - 1.2, z1, x1, y + 1.2, z1 + 0.01, flach(gemalt ? GRUEN : HOLZA)); }
  // Stufe 3+: je ein Blumenkasten um die Pfosten-Füße (grün gestrichen, bunt bepflanzt, Ranken hängen über)
  if (st >= 3) for (const [xa, xb, sd2] of [[0.8, 9.2, 3], [38.8, 47.2, 7]]) { const BL = [P.rot, P.gelb, P.weiss, P.rosa, P.koralle, P.flieder];
    B(m, xa, y - 3.6, 0, xb, y + 3.6, 2.6, (o, u, vv) => { o.c = mulc((u % 2.8) < 0.4 ? GRUEND : GRUEN, vv > 2.1 ? 1.18 : 0.95); o.sp = 0.15; }, (o, u, vv) => { o.c = u < 0.6 || vv < 0.6 || u > xb - xa - 0.6 || vv > 6.6 ? GRUEN : P.erde; });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const x = xa + 1 + i * 1.3, yy = y - 2.8 + j * 1.4; if (Math.hypot(x - (xa + xb) / 2, yy - y) < 1.5) continue; const hh = hash(i, j, 823 + sd2); m.ell(x, yy, 3, 0.8, 0.8, 0.6, o => { o.c = mulc((i + j) & 1 ? P.laub : P.laub2, 0.95); }); if (hh > 0.25) blume(m, x, yy, 3.8 + hh * 0.7, BL[Math.floor(hh * 97) % 6], 0.6); }
    for (let k = 0; k < 4; k++) for (const sg of [1, -1]) { const x = xa + 1.4 + k * 2; m.rod([x, y + sg * 3.6, 2.7], [x + 0.3, y + sg * 4.1, 1 + (k % 2) * 0.5], 0.26, o => { o.c = P.laubH; }); } }
  // Stufe 4: zwei Schwanenhals-Lampen je Seite, die Tafel leuchtet nachts warm
  if (st >= 4) for (const x of [14, 34]) for (const sg of [1, -1]) { const zt = bz1 + bogen(x);
    m.poly([[x, y, zt - 0.2], [x, y + sg * 0.6, zt + 2.2], [x, y + sg * 2.4, zt + 3], [x, y + sg * 3.6, zt + 2.1]], 0.2, flach(EISEN, 0.5));
    m.cone(x, y + sg * 3.7, 1.25, 0.35, zt + 0.9, 1.3, flach(GRUEND, 0.4)); m.ell(x, y + sg * 3.7, zt + 0.9, 0.62, 0.62, 0.5, o => { o.c = lin('#fff0c8'); o.e = E(P.warm, 2.6); });
    m.light(x, y + sg * 4, zt + 0.4, 34, P.warm, 1.05, 'lamp'); }
  m.sign = { X: 24, Y: y, Z: 16, c: 'warm' };
}
// ---------- 31-ORT: drei neue, immer schönere Stufen (4 Kleinstadt · 5 Große Kleinstadt · 6 Mittelstadt) ----------
// v wie oben, dazu Bit 21–22 = Wappen (0 keins gewählt → Laterne, 1 Laterne, 2 Stern, 3 Semmel – Wahl am Ende von Kapitel 2, F.wappen)
const BLAU = lin('#224a88'), BLAUD = lin('#1a3766'), WEISS = lin('#f7f3e8'), ROT2 = lin('#9c2c24');
const ZIEGEL = lin('#a5482f'), ZIEGEL2 = lin('#8b3a27'), ZIEGELH = lin('#bd5e3d'), MOERTEL = lin('#bfae90'), GRANIT = lin('#a8a196'), GRANIT2 = lin('#8c867c'), GRANITH = lin('#c4beb0');
const STRICK6 = [P.koralle, P.senf, P.tuerkis, P.flieder, lin('#e86a8a'), lin('#7cc0e8')];
const WICON = [   // 5 breit × 7 hoch, oberste Zeile zuerst
  ['..#..', '.###.', '#...#', '#.#.#', '#...#', '.###.', '.#.#.'],   // Laterne
  ['..#..', '..#..', '#####', '.###.', '.###.', '.#.#.', '#...#'],   // Stern
  ['.....', '.###.', '##.##', '#.#.#', '##.##', '.###.', '.....'],   // Semmel
];
// Wappen-Schild (10 breit, 12 hoch): u, vv im Schild (vv von unten) → Farbe oder null
function wappenC(u, vv, w) { const half = vv >= 4.5 ? 5 : 5 * Math.pow(Math.max(0, vv) / 4.5, 0.62); if (vv < 0 || vv > 12 || Math.abs(u - 5) > half) return null;
  if (Math.abs(u - 5) > half - 0.8 || vv > 11.2 || vv < 0.8) return GOLDL;
  const I = WICON[(w > 0 ? w : 1) - 1], i = Math.floor(u - 2.5), j = 6 - Math.floor(vv - 3);
  if (i >= 0 && i < 5 && j >= 0 && j < 7 && I[j][i] === '#') return lin('#ffe9a8');
  return vv > 9.6 ? mulc(ROTL, 1.12) : ROTL; }
// Rosies Strick-Wärmer: je Stadtstufe ein Streifen (an einem senkrechten Pfosten bei x, y; ab z0)
function strickW(m, x, y, z0, n, r) { for (let k = 0; k < n; k++) m.tube([x, y, z0 + k * 0.95], [x, y, z0 + k * 0.95 + 0.9], r, (o, t, kk, X, Y, Z) => { o.c = mulc(STRICK6[k % 6], 0.86 + 0.2 * ((Math.floor(t * 3) + Math.floor(Z * 2)) & 1)); o.sp = 0.02; }); }
// Blumenkasten (grün) wie Stufe 3 – xa…xb, um y
function kasten(m, xa, xb, y, sd2, farbe) { const BL = [P.rot, P.gelb, P.weiss, P.rosa, P.koralle, P.flieder], kc = farbe || GRUEN, kd = mulc(kc, 0.75);
  B(m, xa, y - 3.6, 0, xb, y + 3.6, 2.6, (o, u, vv) => { o.c = mulc((u % 2.8) < 0.4 ? kd : kc, vv > 2.1 ? 1.18 : 0.95); o.sp = 0.15; }, (o, u, vv) => { o.c = u < 0.6 || vv < 0.6 || u > xb - xa - 0.6 || vv > 6.6 ? kc : P.erde; });
  const ni = Math.max(2, Math.round((xb - xa - 1.6) / 1.3)); for (let i = 0; i < ni; i++) for (let j = 0; j < 5; j++) { const x = xa + 1 + i * 1.3, yy = y - 2.8 + j * 1.4; if (Math.hypot(x - (xa + xb) / 2, yy - y) < 1.5) continue; const hh = hash(i, j, 823 + sd2); m.ell(x, yy, 3, 0.8, 0.8, 0.6, o => { o.c = mulc((i + j) & 1 ? P.laub : P.laub2, 0.95); }); if (hh > 0.25) blume(m, x, yy, 3.8 + hh * 0.7, BL[Math.floor(hh * 97) % 6], 0.6); }
  for (let k = 0; k < Math.floor((xb - xa) / 2.1); k++) for (const sg of [1, -1]) { const x = xa + 1.4 + k * 2; m.rod([x, y + sg * 3.6, 2.7], [x + 0.3, y + sg * 4.1, 1 + (k % 2) * 0.5], 0.26, o => { o.c = P.laubH; }); } }
// flaches Blumenbeet mit Steinkante (z 0…1.6) – xa…xb, ya…yb
function beet(m, xa, xb, ya, yb, sd) { const BL = [P.rot, P.gelb, P.weiss, P.rosa, P.koralle, P.flieder];
  B(m, xa, ya, 0, xb, yb, 1.1, (o, u, vv) => { o.c = mulc(GRANIT, 0.86 + 0.22 * hash(Math.floor(u / 1.6), Math.floor(vv), sd)); }, (o, u, vv) => { const rd = u < 0.6 || vv < 0.6 || u > xb - xa - 0.6 || vv > yb - ya - 0.6; o.c = rd ? GRANITH : P.erde; });
  for (let x = xa + 1; x <= xb - 1; x += 1.25) for (let yy = ya + 1; yy <= yb - 0.9; yy += 1.3) { const hh = hash(Math.floor(x * 3), Math.floor(yy * 3), sd + 1); m.ell(x, yy, 1.6, 0.75, 0.75, 0.6, o => { o.c = mulc(hh > 0.5 ? P.laub : P.laub2, 0.95); }); if (hh > 0.3) blume(m, x + 0.2, yy, 2.3 + hh * 0.6, BL[Math.floor(hh * 61) % 6], 0.55); } }
// Laterne (gusseisern, Glas leuchtet warm) auf Höhe z bei x, y
function laterne(m, x, y, z, gross) { const r = gross ? 1.55 : 1.25, hg = gross ? 3.4 : 2.8;
  zyl(m, x, y, r * 0.75, z, z + 0.7, flach(EISEN, 0.4), flach(EISEN, 0.4));
  B(m, x - r, y - r, z + 0.7, x + r, y + r, z + 0.7 + hg, (o, u, vv, X, Y) => { const kante = (Math.abs(X - x) > r - 0.45 && Math.abs(Y - y) > r - 0.45) || vv < 0.35 || vv > hg - 0.35; if (kante) { o.c = EISEN; o.sp = 0.5; return; } o.c = lin('#fff1c4'); o.e = E(P.warm, 2.4); o.sp = 0.6; }, o => { o.c = EISEN; });
  m.cone(x, y, r + 0.55, 0.2, z + 0.7 + hg, gross ? 2 : 1.6, flach(EISEN, 0.5)); m.ell(x, y, z + 0.9 + hg + (gross ? 2 : 1.6), 0.45, 0.45, 0.45, o => { o.c = MESSING; o.sp = 0.85; o.sh = 40; });
  m.light(x, y, z + 0.7 + hg / 2, gross ? 40 : 34, P.warm, gross ? 1.15 : 1, 'lamp'); }
// zweite Zeile: „POP. N“ (oder Rang) als Schrift-Objekt in Schriftgröße f
function popT(v, f) { const pop = v & 0xffff, rang = (v >> 16) & 3, modus = (v >> 20) & 1; if (modus) return schrift(RANG[rang], 3); const z = schrift(String(pop), f); if (f === 3) return neben(schrift('POP.', 3), z, 2); return pop > 9999 ? neben(POPT, z, 2) : neben(POP5, z, pop > 999 ? 2 : 4); }

// Stufe 4 – Kleinstadt: blaues Emaille-Schild mit weißem Rand, Wappen obenauf, Stahlpfosten, Blumenkästen
function ortsschild4(m, v) {
  const y = 8, xL = 4, xR = 44, bx0 = 2, bx1 = 46, bz0 = 15, bz1 = 27, bw = bx1 - bx0, bh = bz1 - bz0, wp = (v >> 21) & 3, T1 = schrift('FOGWICK', 5), T2 = popT(v, 5);
  for (const x of [xL, xR]) zyl(m, x, y, 2.2, 0, 0.3, flach(P.erde), (o, X, Y) => { o.c = mulc(P.erde2, 0.85 + hash(Math.floor(X * 2), Math.floor(Y * 2), 841) * 0.3); o.noH = true; });
  for (const x of [xL, xR]) { m.tube([x, y, 0], [x, y, 31], 0.85, (o, t, k) => { o.c = mulc(GRUEND, 0.9 + 0.12 * Math.sin(k * 3)); o.sp = 0.45; o.sh = 34; }); zyl(m, x, y, 1.25, 0, 1.6, flach(GRUEND, 0.35), flach(GRUEN, 0.3)); m.ell(x, y, 31.7, 1.05, 1.05, 1.05, o => { o.c = MESSING; o.sp = 0.85; o.sh = 40; }); }
  strickW(m, xL, y, 27.5, 4, 1.25);
  // Emaille-Tafel: runde Ecken, weißer Rand + feine weiße Linie, Schrift weiß mit dunklem Schatten, kleine abgeplatzte Stelle unten rechts
  const tu0 = (bw - T1.w) / 2, tv0 = 2.5;   // halbe Punkte wie Stufe 2: jede Schrift-Zeile trifft gleich viele Bildpunkte
  tuch(m, 'x', y, bx0, bx1, bz0, bz1, (o, u, vv) => { const cx = Math.min(u, bw - u), cz = Math.min(vv, bh - vv); if (cx < 1.4 && cz < 1.4 && Math.hypot(1.4 - cx, 1.4 - cz) > 1.4) { o.skip = true; return; }
    let c = mulc(WEISS, 0.98); const rd = Math.min(cx, cz);
    if (rd < 1) c = BLAU;   // blauer Emaille-Rand
    if (T1.at(u - tu0, vv - tv0)) c = BLAUD;   // klare dunkelblaue Blockbuchstaben auf weißer Emaille
    if (Math.hypot(u - (bw - 3.2), vv - 1.6) < 0.7) c = lin('#202428');   // abgeplatzt
    o.c = c; o.sp = c === WEISS ? 0.12 : 0.2; o.sh = 44; }, 1.2);
  B(m, bx0 + 1.3, y - 1.2, bz0 - 0.4, bx1 - 1.3, y + 1.2, bz0, flach(BLAU, 0.3)); B(m, bx0 + 1.3, y - 1.2, bz1, bx1 - 1.3, y + 1.2, bz1 + 0.01, flach(BLAU, 0.3));
  // Wappen obenauf: Schild über der Tafelmitte, mit kleinem goldenen Lorbeer links/rechts
  tuch(m, 'x', y, 19, 29, bz1 + 0.4, bz1 + 12.4, (o, u, vv) => { const c = wappenC(u, vv, wp); if (!c) { o.skip = true; return; } o.c = c; o.sp = c === GOLDL ? 0.7 : 0.3; o.sh = 40; }, 1.55);
  // zweite Tafel: weiße Emaille, blaue Schrift, an zwei Ketten
  { const w2 = T2.w + 4, x0 = 24 - w2 / 2, x1 = 24 + w2 / 2, th2 = T2.h + 2.6, z1 = 13.8, z0 = z1 - th2;
    for (const x of [x0 + 2.6, x1 - 2.6]) for (let zz = z1; zz < bz0 - 0.4; zz += 0.7) m.ell(x, y, zz + 0.3, 0.28, 0.28, 0.3, flach(EISEN, 0.5));
    tuch(m, 'x', y, x0, x1, z0, z1, (o, u, vv) => { const cx = Math.min(u, w2 - u), cz = Math.min(vv, th2 - vv); if (cx < 1 && cz < 1 && Math.hypot(1 - cx, 1 - cz) > 1) { o.skip = true; return; }
      o.c = Math.min(cx, cz) < 0.7 ? BLAU : T2.at(u - 2, vv - 1.3) ? BLAUD : mulc(WEISS, 0.98); o.sp = 0.12; o.sh = 44; }, 1.2); }
  kasten(m, 0.8, 9.2, y, 3); kasten(m, 38.8, 47.2, y, 7);
  // zwei kleine Schwanenhals-Lampen je Seite: nachts ist die Tafel lesbar
  for (const x of [11, 37]) for (const sg of [1, -1]) { const zt = bz1;
    m.poly([[x, y, zt - 0.2], [x, y + sg * 0.5, zt + 2.8], [x, y + sg * 1.8, zt + 3.6], [x, y + sg * 2.6, zt + 3.1]], 0.2, flach(EISEN, 0.5));   // kurzer Arm: der Schirm hängt über der Tafel, nie vor der Schrift
    m.cone(x, y + sg * 2.7, 1.2, 0.35, zt + 1.9, 1.3, flach(BLAUD, 0.4)); m.ell(x, y + sg * 2.7, zt + 1.9, 0.6, 0.6, 0.5, o => { o.c = lin('#fff0c8'); o.e = E(P.warm, 2.4); });
    m.light(x, y + sg * 3.4, zt + 1, 32, P.warm, 0.95, 'lamp'); }
  m.sign = { X: 24, Y: y, Z: 18, c: 'warm' };
}
// Stufe 5 – Große Kleinstadt: großes Schild auf Steinsockel, Laternen auf beiden Enden, Blumenbeete davor und dahinter
function ortsschild5(m, v) {
  const y = 8, wp = (v >> 21) & 3, T0 = schrift((v >> 20) & 1 ? 'CITY OF' : 'WELCOME TO', 3) /* 33-ZIEL: Etappe City */, T1 = schrift('FOGWICK', 5), T2 = popT(v & ~(1 << 20), 3), TE = schrift('EST. 1902', 3);
  // Sockel aus Granit-Quadern, Deckplatte, Inschrift „EST. 1902“ auf beiden Seiten
  const sx0 = 3, sx1 = 45, sz1 = 7;
  B(m, sx0, y - 3, 0, sx1, y + 3, sz1, (o, u, vv, X, Y, Z, f) => { const row = Math.floor(vv / 2.35), off = row & 1 ? 2.6 : 0, n = hash(Math.floor((u + off) / 5.2), row, 851); let c = mulc(mixc(GRANIT, GRANIT2, n * 0.6), 0.9 + 0.14 * hash(Math.floor(u * 1.4), Math.floor(vv * 1.4), 852));
    if ((vv % 2.35) < 0.4 || ((u + off) % 5.2) < 0.4) c = mulc(GRANIT2, 0.78); o.c = c; o.sp = 0.08; });
  B(m, sx0 - 0.6, y - 3.6, sz1, sx1 + 0.6, y + 3.6, sz1 + 1, (o, u, vv) => { o.c = mulc(GRANITH, 0.95 + 0.08 * hash(Math.floor(u / 3), Math.floor(vv), 853)); o.sp = 0.12; });
  { const tu = (sx1 - sx0 - TE.w) / 2; tuch(m, 'x', y, sx0 + tu - 1, sx1 - tu + 1, 1.6, 5.6, (o, u, vv) => { if (!TE.at(u - 1, vv - 0.4)) { o.skip = true; return; } o.c = mulc(GRANIT2, 0.62); o.sp = 0.05; }, 3.05); }
  // Tafel auf dem Sockel: creme, dunkelgrüner Rahmen mit Goldlinie, oben leicht gewölbt
  const bx0 = 2, bx1 = 46, bz0 = 9, bz1 = 32, bw = bx1 - bx0, bogen = X => Math.max(0, 2.2 * (1 - ((X - 24) / 21) ** 2));
  for (const x of [5, 43]) B(m, x - 0.8, y - 0.8, sz1 + 1, x + 0.8, y + 0.8, bz0 + 0.4, flach(EISEN, 0.4));
  tuch(m, 'x', y, bx0, bx1, bz0, bz1 + 2.2, (o, u, vv, front, X) => { const top = bz1 - bz0 + bogen(X); if (vv > top) { o.skip = true; return; }
    const rd = Math.min(u, bw - u, vv, top - vv); let c = mulc(CREME, 0.96 + 0.05 * hash(Math.floor(u * 0.5), Math.floor(vv * 0.5), 854));
    if (rd < 1.1) c = GRUEN; else if (rd < 1.5) c = GOLDL;
    if (T0.at(u - (bw - T0.w) / 2, vv - 16.3)) c = GRUEND;
    if (T1.at(u - (bw - T1.w) / 2, vv - 8)) c = ROTL;
    if (T2.at(u - (bw - T2.w) / 2, vv - 1.6)) c = GRUEND;
    if (Math.abs(vv - 7.1) < 0.3 && u > 6 && u < bw - 6) c = GOLDL; if (Math.abs(vv - 15.5) < 0.3 && u > 4 && u < bw - 4) c = GOLDL;
    o.c = c; o.sp = 0.16; o.sh = 26; }, 1.2);
  B(m, bx0, y - 1.2, bz0 - 0.5, bx1, y + 1.2, bz0, flach(GRUEND));
  for (let X = bx0; X <= bx1; X += 0.5) for (let Y = y - 1.2; Y <= y + 1.2; Y += 0.5) { const o = m.reset(); o.c = GRUEN; m.put(X, Y, bz1 + bogen(X), 0, 0, 1); }
  // Wappen in der Mitte oben auf dem Bogen
  tuch(m, 'x', y, 19, 29, bz1 + 0.6, bz1 + 12.6, (o, u, vv) => { const c = wappenC(u, vv, wp); if (!c) { o.skip = true; return; } o.c = c; o.sp = c === GOLDL ? 0.7 : 0.3; o.sh = 40; }, 1.55);
  // Laternen auf kurzen Eisen-Masten an beiden Enden des Sockels, Strick-Wärmer am linken Mast
  for (const x of [1.6, 46.4]) { B(m, x - 1.4, y - 1.4, 0, x + 1.4, y + 1.4, 2.2, (o, u, vv) => { o.c = mulc(GRANIT, 0.9 + 0.1 * hash(Math.floor(u * 2), Math.floor(vv * 2), 855)); }, flach(GRANITH)); m.tube([x, y, 2.2], [x, y, 27], 0.6, (o, t, k) => { o.c = mulc(EISEN, 1 + 0.25 * Math.sin(k * 3)); o.sp = 0.5; o.sh = 34; }); for (const zz of [6, 26.2]) zyl(m, x, y, 0.95, zz, zz + 0.6, flach(MESSING, 0.7)); laterne(m, x, y, 27, 1); }
  strickW(m, 1.6, y, 9, 5, 0.95);
  // Beete vorn und hinten am Sockel
  beet(m, 4, 44, y + 3.6, y + 7.4, 856); beet(m, 4, 44, y - 7.4, y - 3.6, 857);
  m.sign = { X: 24, Y: y, Z: 18, c: 'warm' };
}
// Stufe 6 – Mittelstadt: Ziegelmauer mit Bogen, „WELCOME TO“ + leuchtende Messing-Buchstaben, Ziegel-Pfeiler mit Kugel-Laternen, Strahler, Beete
function ortsschild6(m, v) {
  const y = 8, wp = (v >> 21) & 3, T0 = schrift((v >> 20) & 1 ? 'CITY OF' : 'WELCOME TO', 3) /* 33-ZIEL: Etappe City */, T1 = schrift('FOGWICK', 5), T2 = popT(v & ~(1 << 20), 3), TE = schrift('EST. 1902', 3), ct = (v >> 20) & 1;   /* 33-ZIEL: City – Zeilen rücken etwas tiefer, damit „CITY OF“ ganz auf dem Band steht */
  const wx0 = 4.5, wx1 = 43.5, wh = 23.6, hump = X => Math.max(0, 5 * (1 - ((X - 24) / 17) ** 2)), wt = 1.7;
  const ziegel = (o, u, vv, X) => { const row = Math.floor(vv / 1.5), off = row & 1 ? 1.7 : 0, n = hash(Math.floor((X + off) / 3.4), row, 861); let c = mulc(mixc(ZIEGEL, n > 0.7 ? ZIEGELH : ZIEGEL2, n * 0.8), 0.9 + 0.12 * hash(Math.floor(X * 2), row, 862)); if ((vv % 1.5) < 0.3 || ((X + off) % 3.4) < 0.3) c = MOERTEL; o.c = c; o.sp = 0.05; };
  // Mauerkörper (oben gewölbt) + Deckstein
  for (let X = wx0; X <= wx1 + 1e-6; X += 0.5) { const top = wh + hump(X); for (let Z = 0; Z <= top + 1e-6; Z += 0.5) for (const Y of [y - wt, y + wt]) { const o = m.reset(); ziegel(o, X - wx0, Z, X); m.put(X, Y, Z, 0, Y > y ? 1 : -1, 0); }
    for (let Y = y - wt - 0.4; Y <= y + wt + 0.4 + 1e-6; Y += 0.5) { const o = m.reset(); o.c = mulc(GRANIT, 0.95 + 0.06 * hash(Math.floor(X / 2.4), 3, 863)); o.sp = 0.12; m.put(X, Y, top + 0.8, 0, 0, 1); }
    for (const sg of [-1, 1]) for (let Z = top; Z <= top + 0.8; Z += 0.4) { const o = m.reset(); o.c = mulc(GRANIT2, 0.95); m.put(X, y + sg * (wt + 0.4), Z, 0, sg, 0); } }
  // Schrift-Band (dunkler Schiefer, Messing-Rahmen): „WELCOME TO“ creme, „FOGWICK“ in leuchtenden Messing-Buchstaben; darunter Messing-Tafel „POP. N“
  const band0 = 8, band1 = 23, bh = band1 - band0, bw = 42.8, ba = 24 - bw / 2;
  tuch(m, 'x', y, ba, ba + bw, band0, band1, (o, u, vv) => { const rd = Math.min(u, bw - u, vv, bh - vv); let c = mulc(lin('#26332e'), 0.92 + 0.1 * hash(Math.floor(u / 2.2), Math.floor(vv / 1.6), 864));
    if (rd < 0.7) { o.c = MESSING; o.sp = 0.85; o.sh = 44; return; }
    if (T1.at(u - (bw - T1.w) / 2, vv - (ct ? 1.5 : 2.6))) { o.c = mixc(MESSING, GOLDL, 0.55); o.sp = 0.9; o.sh = 46; o.e = E(lin('#ffcf6a'), 1.0); return; }
    if (T0.at(u - (bw - T0.w) / 2, vv - (ct ? 9.1 : 10.6))) { o.c = WEISS; o.sp = 0.2; o.e = E(lin('#fff0c8'), 0.6); return; }
    if (!ct && Math.abs(vv - 10) < 0.25 && u > 6 && u < bw - 6) c = mulc(MESSING, 0.8);
    o.c = c; o.sp = 0.1; }, 2.5);   // vor den Pfeilern: die Tafel ist quer über die Mauer geschraubt
  { const w2 = T2.w + 3.4, x0 = 24 - w2 / 2; tuch(m, 'x', y, x0, x0 + w2, 2, 8, (o, u, vv) => { const rd = Math.min(u, w2 - u, vv, 6 - vv); o.c = rd < 0.5 ? mulc(MESSING, 0.75) : T2.at(u - 1.7, vv - 0.5) ? lin('#3a2a14') : MESSING; o.sp = 0.85; o.sh = 44; }, wt + 0.5); }
  // Wappen vorn auf der Bogen-Mitte (über dem Band)
  tuch(m, 'x', y, 20.2, 27.8, band1 - 0.2, band1 + 9, (o, u, vv) => { const c = wappenC(u * 10 / 7.6, vv * 12 / 9.2, wp); if (!c) { o.skip = true; return; } o.c = c; o.sp = c === GOLDL ? 0.7 : 0.3; o.sh = 40; }, wt + 0.9);
  // Pfeiler aus Ziegel mit Steinkappe und Kugel-Laterne
  for (const [x0, x1] of [[0.6, 5.4], [42.6, 47.4]]) { B(m, x0, y - 2.1, 0, x1, y + 2.1, 26, (o, u, vv, X, Y, Z, f) => ziegel(o, u, vv, f === 'x' ? Y * 1.3 : X)); B(m, x0 - 0.5, y - 2.7, 26, x1 + 0.5, y + 2.7, 27.2, (o, u, vv) => { o.c = mulc(GRANITH, 0.95 + 0.06 * hash(Math.floor(u), Math.floor(vv), 865)); o.sp = 0.14; });
    const cx = (x0 + x1) / 2; zyl(m, cx, y, 1, 27.2, 28.4, flach(EISEN, 0.5), flach(EISEN, 0.5)); m.ell(cx, y, 30.4, 2.05, 2.05, 2.05, o => { o.c = lin('#fff4d6'); o.e = E(P.warm, 2.2); o.sp = 0.6; }); m.ell(cx, y, 32.6, 0.4, 0.4, 0.4, flach(EISEN)); m.light(cx, y, 30.4, 46, P.warm, 1.2, 'lamp'); }
  // Rosies Strick-Wärmer: hier als bunte Bänder um den linken Pfeiler, je Stufe eins
  for (let k = 0; k < 6; k++) B(m, 0.4, y - 2.3, 2.6 + k * 0.95, 5.6, y + 2.3, 2.6 + k * 0.95 + 0.85, (o, u, vv, X, Y, Z) => { o.c = mulc(STRICK6[k], 0.86 + 0.2 * ((Math.floor(u * 1.5) + Math.floor(Z * 2)) & 1)); o.sp = 0.02; });
  // Strahler im Beet, Beete vorn und hinten
  beet(m, 6, 42, y + 3, y + 7.4, 866); beet(m, 6, 42, y - 7.4, y - 3, 867);
  for (const x of [14, 34]) for (const sg of [1, -1]) { B(m, x - 0.8, y + sg * 4.6 - 0.7, 1.1, x + 0.8, y + sg * 4.6 + 0.7, 2.4, flach(EISEN, 0.5)); m.ell(x, y + sg * 4.0, 2.2, 0.55, 0.3, 0.5, o => { o.c = lin('#fff6dc'); o.e = E(P.warm, 2); }); m.light(x, y + sg * 3.4, 6, 30, P.warm, 0.85, 'lamp'); }
  m.sign = { X: 24, Y: y, Z: 16, c: 'warm' };
}
// 31-ORT: Farbrolle für den Streich-Moment (Rolle quer zur Tafel bei (8, 8, 12), Bügel + langer Holzstiel zum Betrachter hin), v = neue Stufe → Farbe
const ROLLF = [CREME, HOLZ, CREME, CREME, WEISS, CREME, lin('#26332e')];
function ortsrolle(m, v) { const c = ROLLF[clamp(v | 0, 0, 6)], z = 12;
  m.tube([4.6, 8, z], [11.4, 8, z], 1.6, (o, t, k) => { o.c = mulc(c, 0.92 + 0.12 * Math.sin(k * 5 + t)); o.sp = 0.35; o.sh = 30; });   // frisch getränkte Rolle
  for (const x of [4.4, 11.6]) zyl(m, x, 8, 0.6, z - 0.4, z + 0.4, flach(EISEN, 0.5));
  m.poly([[11.8, 8, z], [12.4, 8.4, z], [12.4, 9.8, z - 0.8], [8, 10.6, z - 1.6]], 0.2, flach(lin('#9aa0a6'), 0.7));   // Bügel
  m.tube([8, 10.4, z - 1.4], [8, 15.4, 1.2], 0.42, holzM(HOLZ, HOLZ2, 871));   // Stiel
  m.tube([8, 10.2, z - 1.2], [8, 11.6, z - 3], 0.62, flach(lin('#d24a2e'), 0.3));   // roter Griff-Ring
  for (let k = 0; k < 3; k++) m.ell(6.4 + k * 2.2, 8.3, z - 1.6 - k * 0.5, 0.3, 0.3, 0.45, o => { o.c = c; o.sp = 0.5; });   // Tropfen
}
def('ortsrolle', 1, 1, 30, (m, v) => ortsrolle(m, v));
def('ortsschild4', 3, 1, 52, (m, v) => ortsschild4(m, v)); def('ortsschild5', 3, 1, 52, (m, v) => ortsschild5(m, v)); def('ortsschild6', 3, 1, 52, (m, v) => ortsschild6(m, v));
for (let st = 1; st <= 3; st++) def('ortsschild' + st, 3, 1, 52, (m, v) => ortsschild(m, v, st));
def('ortsschild', 3, 1, 52, (m, v) => ortsschild(m, v, 1));

// ====================== Markttag-Deko ======================
// Mast: weiß gestrichen, goldene Kugel, kleiner Sandsack-Fuß
function mast(m, x, y, h) { m.tube([x, y, 0], [x, y, h], 0.42, (o, t, k) => { o.c = mulc(CREME, 0.9 + 0.1 * Math.sin(k * 40)); o.sp = 0.1; }); zyl(m, x, y, 1.25, 0, 0.9, (o, u, v) => { o.c = mulc(lin('#b89a6a'), 0.85 + 0.15 * hash(Math.floor(u * 2), Math.floor(v * 3), 831)); }, o => { o.c = lin('#c8ac7a'); }); m.ell(x, y, h + 0.7, 0.75, 0.75, 0.75, o => { o.c = MESSING; o.sp = 0.8; o.sh = 40; }); }
const hang = (h, sag) => t => h - sag * 4 * t * (1 - t);
// Wimpelkette zwischen zwei Masten (n Felder × 1). v: Farbfolge
function wimpel(m, v, n) { const y = 8, x0 = 2.2, x1 = n * 16 - 2.2, h = 15, z = hang(h - 0.3, 2.6), L = x1 - x0;
  mast(m, x0, y, h); mast(m, x1, y, h);
  for (let X = x0; X <= x1; X += 0.4) m.tube([X, y, z((X - x0) / L)], [Math.min(x1, X + 0.4), y, z((Math.min(x1, X + 0.4) - x0) / L)], 0.14, flach(SEIL));
  const pw = 2.8, cnt = Math.floor((L - 1) / pw), off = (L - cnt * pw) / 2;
  tuch(m, 'x', y, x0, x1, h - 7, h, (o, u, vv, front, X) => { const ux = X - x0 - off, i = Math.floor(ux / pw); if (ux < 0 || i >= cnt) { o.skip = true; return; }
    const lu = ux - i * pw, zc = z((x0 + off + (i + 0.5) * pw - x0) / L) - (h - 7), dz = zc - 0.2 - vv, half = pw / 2 - 0.2; if (dz < 0 || dz > 3.3 || Math.abs(lu - pw / 2) > half * (1 - dz / 3.4)) { o.skip = true; return; }
    const c = STANDF[(i + (v & 3) * 2) % STANDF.length]; o.c = mulc(c, (front ? 0.98 : 0.84) + 0.06 * Math.sin(lu * 2 + i)); o.sp = 0.05; o.bias = 0.2; }, 0.05);
}
// Lichterkette (v & 1: bunte Birnen, sonst warmweiß), n Felder
function lichter(m, v, n) { const y = 8, x0 = 2.2, x1 = n * 16 - 2.2, h = 14.5, z = hang(h - 0.3, 2.9), L = x1 - x0, bunt = v & 1;
  mast(m, x0, y, h); mast(m, x1, y, h);
  for (let X = x0; X <= x1; X += 0.4) m.tube([X, y, z((X - x0) / L)], [Math.min(x1, X + 0.4), y, z((Math.min(x1, X + 0.4) - x0) / L)], 0.15, flach(EISEN));
  const cnt = Math.round(L / 2.6); for (let i = 1; i < cnt; i++) { const t = i / cnt, X = x0 + L * t, zz = z(t), c = bunt ? BIRNEN[i % BIRNEN.length] : lin('#fff0c8');
    m.tube([X, y, zz - 0.5], [X, y, zz], 0.2, flach(EISEN)); m.ell(X, y, zz - 1.05, 0.55, 0.55, 0.68, o => { o.c = bunt ? mixc(c, P.weiss, 0.25) : c; o.e = E(bunt ? c : P.warm, bunt ? 1.9 : 2.4); o.sp = 0.5; }); }
  for (const t of n > 2 ? [0.2, 0.5, 0.8] : [0.28, 0.72]) m.light(x0 + L * t, y, z(t) - 1.2, 40, P.warm, 0.78, 'lamp');
}
// Lampion-Kette: Papierlaternen in Rot, Orange, Gelb
function lampions(m, v, n) { const y = 8, x0 = 2.2, x1 = n * 16 - 2.2, h = 15.5, z = hang(h - 0.3, 2.4), L = x1 - x0, LC = [lin('#e8483a'), lin('#f08a30'), lin('#f4c63c'), lin('#e86a8a')];
  mast(m, x0, y, h); mast(m, x1, y, h);
  for (let X = x0; X <= x1; X += 0.4) m.tube([X, y, z((X - x0) / L)], [Math.min(x1, X + 0.4), y, z((Math.min(x1, X + 0.4) - x0) / L)], 0.14, flach(SEIL));
  const cnt = Math.round(L / 5.6); for (let i = 0; i < cnt; i++) { const t = (i + 0.5) / cnt, X = x0 + L * t, zz = z(t), c = LC[(i + (v & 3)) % LC.length];
    m.tube([X, y, zz - 0.9], [X, y, zz], 0.12, flach(SEIL)); zyl(m, X, y, 0.55, zz - 1.2, zz - 0.9, flach(EISEN), flach(EISEN));
    m.ell(X, y, zz - 2.9, 1.5, 1.5, 1.75, (o, th, p, Xp, Yp, Z) => { const rib = (Math.round((Z - zz) * 2.4) & 1); o.c = mulc(c, rib ? 0.9 : 1.05); o.e = E(c, rib ? 0.75 : 1.05); o.sp = 0.1; });
    zyl(m, X, y, 0.55, zz - 4.9, zz - 4.6, flach(EISEN), flach(EISEN)); m.tube([X, y, zz - 4.9], [X, y, zz - 6.1], 0.16, o => { o.c = GOLDL; });
    if (i % 2 === 0 || cnt < 3) m.light(X, y, zz - 3, 34, mixc(c, P.warm, 0.5), 0.7, 'lamp'); }
}
// Banner „MARKET DAY“ zwischen zwei hohen Masten (3 Felder)
function banner(m, v) { const y = 8, x0 = 2.2, x1 = 45.8, h = 19.5, T = schrift(v & 1 ? 'FOGWICK MARKET' : 'MARKET DAY', v & 1 ? 3 : 5, 1), bw = Math.max(T.w + 6, 30), bxa = 24 - bw / 2, z0 = h - 11.4, z1 = h - 0.6, bh = z1 - z0;
  mast(m, x0, y, h); mast(m, x1, y, h);
  for (const [xa, xb] of [[x0, bxa], [24 + bw / 2, x1]]) for (const zz of [z0 + 1, z1 - 1]) m.tube([xa, y, zz + (xa === x0 ? 0.6 : 0)], [xb, y, zz + (xb === x1 ? 0.6 : 0)], 0.13, flach(SEIL));
  const tv0 = (bh - T.h) / 2;
  tuch(m, 'x', y, bxa, bxa + bw, z0, z1, (o, u, vv, front) => { const wave = Math.sin(u * 0.42) * 0.35; if (vv < 0.4 + wave * 0.5 && (Math.floor(u / 2) & 1)) { o.skip = true; return; }
    const rand = u < 1 || u > bw - 1 || vv > bh - 1 || vv < 1.4; let c = rand ? ((Math.floor(u / 2) + Math.floor(vv / 2)) & 1 ? P.rot : P.weiss) : mulc(CREME, 0.95 + wave * 0.08);
    if (!rand && T.at(u - (bw - T.w) / 2, vv - tv0)) c = lin('#2f6ac0'); else if (!rand && T.at(u - (bw - T.w) / 2 - 1, vv - tv0 + 1)) c = mulc(GOLDL, 0.98);
    if (!front) c = mulc(c, 0.9); o.c = c; o.sp = 0.05; o.dn = [wave * 0.3, 0, 0]; o.e = E(c, 0.08); }, 0.06);
  for (const x of [bxa + 2, bxa + bw - 2]) m.light(x, y + 3, z0 + 3, 30, P.warm, 0.55, 'lamp');
}
def('mt_wimpel2', 2, 1, 36, (m, v) => wimpel(m, v, 2)); def('mt_wimpel3', 3, 1, 36, (m, v) => wimpel(m, v, 3));
def('mt_lichter2', 2, 1, 36, (m, v) => lichter(m, v, 2)); def('mt_lichter3', 3, 1, 36, (m, v) => lichter(m, v, 3));
def('mt_lampion2', 2, 1, 36, (m, v) => lampions(m, v, 2)); def('mt_lampion3', 3, 1, 36, (m, v) => lampions(m, v, 3));
def('mt_banner', 3, 1, 40, (m, v) => banner(m, v));

// ====================== Schnittstelle ======================
const litC = new WeakMap();
// fertig beleuchtetes Bild eines Modells (Tag 0 … Nacht 1, in 5 Stufen zwischengespeichert)
function bild(S, night) { const q = Math.round(clamp(night || 0, 0, 1) * 4) / 4; let mp = litC.get(S); if (!mp) litC.set(S, mp = {}); return mp[q] || (mp[q] = window.ART2.lit(S, q * 0.95)); }
const schildC = {};
window.MOMENTART = {
  GH, etagen, hoeheVon, RANG, schrift,
  // Gerüst-Modell sofort (blockiert 5–15 ms – nur für Vorschau/Tests): teil 'v' (vorn) | 'h' (hinten); w, h = Grundfläche wie im Bild; stufen = Etagen 1–4; dreh = Drehung des Gebäudes 0–3
  geruest(w, h, stufen, teil, dreh) { return gSofort(w, h, stufen, teil || 'v', dreh | 0); },
  // im Spiel: bereite() meldet den Wunsch an (z. B. sobald der Bau-Schatten gewählt oder gedreht wird), arbeite(ms) baut je Bild ein Häppchen,
  // fertig() liefert { v, h } oder null, solange noch gebaut wird
  bereite(w, h, stufen, dreh) { gWunsch(w, h, stufen, 'v', dreh | 0); gWunsch(w, h, stufen, 'h', 0); },
  arbeite(ms) { return GQ.length ? gArbeit(ms == null ? 2 : ms) : 0; },
  fertig(w, h, stufen, dreh) { const a = GC.get(gNorm(w, h, stufen, 'v', dreh | 0)[5]), b = GC.get(gNorm(w, h, stufen, 'h', 0)[5]); return a && a.s && b && b.s ? { v: a.s, h: b.s } : null; },
  get wartet() { return GQ.length; }, _st: GST,
  // einmal nach dem Laden aufrufen (macht die Datei 3 s nach dem Start selbst): baut die häufigsten Gerüste im Leerlauf vor – das erste echte Gerüst stockt dann nicht
  vorwaermen(liste) { for (const q of liste || [[1, 1, 1, 0], [2, 2, 2, 0], [2, 2, 3, 0], [3, 2, 2, 0], [3, 3, 3, 0], [2, 2, 2, 1], [3, 2, 2, 1]]) this.bereite(q[0], q[1], q[2], q[3]); },
  // Ortsschild: stufe 1–4, pop, dreh 0–3, opt { rang 0–3, zeigeRang }. Nicht im großen Modell-Speicher (sonst bliebe jede Einwohnerzahl für immer liegen)
  schildV(pop, opt) { opt = opt || {}; return (clamp(pop | 0, 0, 65535)) | ((opt.rang | 0) & 3) << 16 | (opt.zeigeRang ? 1 : 0) << 20 | ((opt.wappen | 0) & 3) << 21; },   // 31-ORT: Wappen-Bits
  STUFEN: 6,   // 31-ORT: 1 Dorf · 2 Markt · 3 Marktgemeinde · 4 Kleinstadt · 5 Große Kleinstadt · 6 Mittelstadt
  // 31-ORT: Modell ohne Zwischenspeicher (für den Streich-Moment: altes und neues Schild gleichzeitig)
  schildModell(stufe, pop, dreh, opt, K2) { return WA.modelK('ortsschild' + clamp(stufe | 0, 1, 6), this.schildV(pop, opt), dreh & 3, K2 || 1); },
  schild(stufe, pop, dreh, opt, K2) { const id = 'ortsschild' + clamp(stufe | 0, 1, 6), v = this.schildV(pop, opt), k = (K2 || 1) + ':' + (dreh & 3), c = schildC[k]; if (c && c.id === id && c.v === v) return c.s;
    const s = WA.modelK(id, v, dreh & 3, K2 || 1); s._k = [id, v, dreh & 3]; schildC[k] = { id, v, s }; return s; },
  markt: { wimpel: n => 'mt_wimpel' + (n >= 3 ? 3 : 2), lichter: n => 'mt_lichter' + (n >= 3 ? 3 : 2), lampion: n => 'mt_lampion' + (n >= 3 ? 3 : 2), banner: 'mt_banner' },
  modell: (id, v, dreh) => WA.model(id, v | 0, dreh | 0),
  bild,
};
if (document.getElementById('game')) setTimeout(() => { try { window.MOMENTART.vorwaermen(); } catch (e) { /* egal */ } }, 3000);
})();
