// Fogwick 1985 – Bau-Moment (js/bau-moment.js): Gerüst wächst → Staub → Gerüst fällt weg → kleiner Glanz.
// Nur Bild (und Ton-Aufrufe). Sperrt nichts, ändert keinen Spielstand, fasst die Simulation nicht an: Das Gebäude ist längst fertig gebaut,
// der Spieler kann sofort weiterbauen. Läuft in echter Zeit (auch bei Pause und Zeitraffer gleich lang).
//  · Gerüst und Haus werden wie Autos direkt ins Spielbild gestempelt (gleiches Licht, Nacht, Nebel) – render.js ruft anfang()/vor() (Haken „// BAUMOMENT“).
//    Leute vor der Baustelle bleiben davor, Häuser davor verdecken sie.
//  · Staub, Funken, Sternchen kommen als kleine Rechtecke obendrauf – draw() in overlays().
// Braucht js/art-moment.js (MOMENTART). Töne über window.TONMOMENT (js/ton-moment.js), falls geladen.
(() => {
'use strict';
const M = () => window.MOMENTART, TON = (n, o) => { try { if (window.TONMOMENT) TONMOMENT.spiel(n, o); } catch (e) { /* Ton ist nie ein Grund zu stolpern */ } };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), now = () => UHR ? UHR() : performance.now() / 1000;
const MAXP = 24, MAXPG = 60, MAXVOLL = 3;   // Teilchen je Bau / gesamt; ab dem 4. gleichzeitigen Bau läuft die Kurzfassung
const L = [];        // laufende Momente
const PT = [];       // Teilchen (Welt-Koordinaten)
let API = null, SUN = null, frameNo = 0, UHR = null;

// ---------- Vorbereitung je Modell: Höhe je Bildpunkt (für das Aufdecken von unten) ----------
const PREP = new WeakMap();
function prep(S) {
  let p = PREP.get(S); if (p) return p;
  const n = S.w * S.h, zq = new Uint8Array(n), row = new Uint8Array(S.h).fill(255); let zmax = 0;
  for (let y = 0; y < S.h; y++) { let mn = 255; const sy = y - S.ay; for (let x = 0; x < S.w; x++) { const k = y * S.w + x, d = S.dep[k]; if (d < -1e8) { zq[k] = 255; continue; } const Z = (d - 2 * sy) / 3, q = Z <= 0.7 ? 0 : Z >= 63 ? 252 : Math.round(Z * 4); zq[k] = q; if (q < mn) mn = q; if (Z > zmax) zmax = Z; } row[y] = mn; }
  p = { zq, row, zmax: Math.min(63, zmax), key: '', buf: null }; PREP.set(S, p); return p;
}
// fertig beleuchtete Farben (Himmel + Sonne/Mond + Eigenleuchten, wie die gebackene Welt) – neu nur, wenn sich das Tageslicht merklich ändert
function light(S, p, F) {
  const key = ((F.amb[0] * 48) | 0) + ',' + ((F.amb[1] * 48) | 0) + ',' + ((F.amb[2] * 48) | 0) + ',' + ((F.sun[0] * 48) | 0) + ',' + ((F.sun[2] * 48) | 0) + ',' + ((F.lamp * 24) | 0) + ',' + ((F.emiK * 12) | 0);
  if (p.key === key) return p.buf; const n = S.w * S.h, buf = p.buf || (p.buf = new Float32Array(n * 3)), amb = F.amb, sun = F.sun, lamp = F.lamp;
  for (let k = 0; k < n; k++) { if (S.dep[k] < -1e8) continue; const k3 = k * 3, nl = Math.max(0, S.nrm[k3] * SUN[0] + S.nrm[k3 + 1] * SUN[1] + S.nrm[k3 + 2] * SUN[2]) * (p.zq[k] === 0 ? 0.3 : 1), sk = (0.55 + 0.45 * S.nrm[k3 + 2]) * (p.zq[k] === 0 ? 0.78 : 1);   // Boden des Grundstücks liegt später großteils im Schatten des Hauses
    buf[k3] = S.alb[k3] * (amb[0] * sk + sun[0] * nl + lamp * 0.03) + S.emi[k3] * F.emiK; buf[k3 + 1] = S.alb[k3 + 1] * (amb[1] * sk + sun[1] * nl + lamp * 0.025) + S.emi[k3 + 1] * F.emiK; buf[k3 + 2] = S.alb[k3 + 2] * (amb[2] * sk + sun[2] * nl + lamp * 0.02) + S.emi[k3 + 2] * F.emiK; }   // wie gebackene Häuser (ohne den Lampen-Zuschlag der Autos): nachts gleich dunkel wie die Nachbarn
  p.key = key; return buf;
}
// Modell ins Spielbild stempeln: nur bis Höhe zShow, hinter gebackenen Häusern verdeckt. o: { a: Deckkraft, dy: Versatz, fall: Zeit seit Abbau-Beginn (Spalten fallen versetzt), glanz: Lage des Glanz-Streifens }
function blit(S, tx, ty, zShow, o) {
  const A = API, p = prep(S), buf = light(S, p, A.F), VW = A.VW, VH = A.VH, cx = A.cx, cy = A.cy, W = A.W, fR = A.fR, fG = A.fG, fB = A.fB, KIND = A.KIND, DEP = A.DEP;
  const bx = Math.round(A.OX + (tx - ty) * 16 - S.ax), by0 = Math.round(A.OY + (tx + ty) * 8 - S.ay), base = (tx + ty) * 16 + 1, zq = zShow >= 63 ? 254 : Math.max(0, Math.round(zShow * 4)), zqA = p.zq, rowA = p.row, dep = S.dep, w = S.w;
  const a = o && o.a != null ? o.a : 1, dy = (o && o.dy) | 0, fall = o && o.fall != null ? o.fall : -1, gl = o && o.glanz != null ? o.glanz : null, sq = (o && o.sq) | 0, hell = o && o.hell ? o.hell : 1, nur = (o && o.nur) | 0;
  if (a <= 0.01) return;
  const x0 = Math.max(0, cx - bx), x1 = Math.min(w, VW + cx - bx); if (x1 <= x0) return;
  if (fall < 0) {
    const by = by0 + dy, y0 = Math.max(0, cy - by), y1 = Math.min(S.h, VH + cy - by);
    const yB = Math.max(1, S.ay + 8);   // Stauchen: oben rückt das Haus um sq Punkte nach unten, am Boden um 0 (untere Zeilen übermalen obere)
    for (let y = y0; y < y1; y++) { if (rowA[y] > zq) continue; const vy = by + y - cy + (sq && y < yB ? Math.round(sq * (yB - y) / yB) : 0); if (vy < 0 || vy >= VH) continue; const row = y * w, wrow = (vy + cy) * W + bx, orow = vy * VW + bx - cx;
      for (let x = x0; x < x1; x++) { const k = row + x, q0 = zqA[k]; if (q0 > zq || (nur === 1 && q0 > 0) || (nur === 2 && q0 === 0)) continue; const wi = wrow + x; if (KIND[wi] === 2 && DEP[wi] > dep[k] + base) continue; const oo = orow + x, k3 = k * 3; let r = buf[k3], g = buf[k3 + 1], b = buf[k3 + 2];
        if (hell !== 1) { r *= hell; g *= hell; b *= hell; }
        if (gl !== null) { const q = Math.abs(x + y * 0.6 - gl); if (q < 8) { const s = 1 + (1 - q / 8) * 0.8; r *= s; g *= s; b *= s; } }
        if (a >= 0.99) { fR[oo] = r; fG[oo] = g; fB[oo] = b; } else { fR[oo] += (r - fR[oo]) * a; fG[oo] += (g - fG[oo]) * a; fB[oo] += (b - fB[oo]) * a; } } }
    return;
  }
  // Abbau: Das Gerüst zerfällt in schmale Streifen, die von links nach rechts versetzt nach unten wegsacken und verblassen
  for (let x = x0; x < x1; x++) { const tt = fall - ((x >> 3) / Math.max(1, w >> 3)) * 0.16; let cdy = 0, ca = a; if (tt > 0) { cdy = Math.round(tt * tt * 380 + tt * 26) + ((x >> 3) & 1 ? Math.round(tt * 14) : 0); ca = a * clamp(1 - tt / 0.3, 0, 1); } if (ca <= 0.02) continue;
    const by = by0 + cdy, y0 = Math.max(0, cy - by), y1 = Math.min(S.h, VH + cy - by), gnd = by0 + S.h + 2;   // nicht tiefer als der Boden der Baustelle
    for (let y = y0; y < y1; y++) { const vy = by + y - cy; if (by + y > gnd) break; const k = y * w + x; if (zqA[k] === 255) continue; const wi = (vy + cy) * W + bx + x; if (KIND[wi] === 2 && DEP[wi] > dep[k] + base) continue; const oo = vy * VW + bx + x - cx, k3 = k * 3;
      fR[oo] += (buf[k3] - fR[oo]) * ca; fG[oo] += (buf[k3 + 1] - fG[oo]) * ca; fB[oo] += (buf[k3 + 2] - fB[oo]) * ca; } }
}

// ---------- Teilchen ----------
function part(m, kind, x, y, z, vx, vy, vz, life, size, col) { if (kind === 'staub' && (m.np >= MAXP || PT.length >= MAXPG)) return; if (PT.length >= MAXPG + 24) return; m.np++; PT.push({ m, kind, x, y, z, vx, vy, vz, t: 0, life, size, col }); }
function staubRing(m, n, kraft) { const cxw = (m.tx + m.w / 2) * 16, cyw = (m.ty + m.h / 2) * 16, rx = m.w * 8 + 1, ry = m.h * 8 + 1;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + m.seed, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c), Math.abs(s)); part(m, 'staub', cxw + c * k * rx, cyw + s * k * ry, 1, c * (10 + kraft * 10), s * (10 + kraft * 10), 5 + (i % 3) * 3, 0.55 + (i % 4) * 0.1, 2 + (i % 3), 0); } }
function funken(m, x, y, z, n, col) { for (let i = 0; i < n; i++) { const a = m.seed + i * 2.4 + z; part(m, 'funke', x, y, z, Math.cos(a) * 14, Math.sin(a) * 14, 16 + (i % 3) * 8, 0.3 + (i % 3) * 0.08, 1, col || 0); } }
function bretter(m, n) { const cxw = (m.tx + m.w / 2) * 16, cyw = (m.ty + m.h / 2) * 16; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + m.seed * 2, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c), Math.abs(s)); if (PT.length >= MAXPG + 24) return; PT.push({ m, kind: 'brett', x: cxw + c * k * m.w * 8, y: cyw + s * k * m.h * 8, z: 4 + (i % 4) * Math.min(7, m.zH / 4), vx: c * (16 + (i % 3) * 7), vy: s * (16 + (i % 3) * 7), vz: 26 + (i % 4) * 9, t: 0, life: 0.75 + (i % 3) * 0.12, size: 3 + (i % 2), col: i % 3 }); } }
function konfetti(m, n) { const cxw = (m.tx + m.w / 2) * 16, cyw = (m.ty + m.h / 2) * 16; for (let i = 0; i < n; i++) { const a = i * 2.4 + m.seed; if (PT.length >= MAXPG + 24) return; PT.push({ m, kind: 'konf', x: cxw + Math.cos(a) * m.w * 5, y: cyw + Math.sin(a) * m.h * 5, z: m.zH + 2, vx: Math.cos(a) * (8 + (i % 4) * 4), vy: Math.sin(a) * (8 + (i % 4) * 4), vz: 22 + (i % 5) * 6, t: 0, life: 0.9 + (i % 4) * 0.12, size: 1, col: i % 5 }); } }
function sterne(m, n, o) { const cxw = (m.tx + m.w / 2) * 16, cyw = (m.ty + m.h / 2) * 16; for (let i = 0; i < n; i++) { const a = (i + o) * 2.1 + m.seed; if (PT.length >= MAXPG + 24) return; PT.push({ m, kind: 'stern', x: cxw + Math.cos(a) * m.w * 7, y: cyw + Math.sin(a) * m.h * 7, z: m.zH * (0.55 + ((i + o) % 3) * 0.25) + 3, vx: 0, vy: 0, vz: 6, t: 0, life: 0.45 + ((i + o) % 3) * 0.1, size: (i + o) % 2 ? 2 : 3, col: 0 }); } }
function rnd(m) { m.rs = (m.rs * 16807) % 2147483647; return m.rs / 2147483647; }

// ---------- Ablauf ----------
function dauer(w, h, art, kurz) { if (art === 'flaeche') return 0.3; if (art === 'deko') return 0.6; if (kurz) return 1.0; const a = w * h; return a <= 1 ? 1.2 : a <= 2 ? 1.6 : a <= 4 ? 2.0 : a <= 6 ? 2.8 : 3.6; }
function start(o) {
  if (!o) return null; const art = o.art || 'haus';
  if (art === 'flaeche') { const m = { id: o.id || 0, art, tx: 0, ty: 0, w: 1, h: 1, t0: now(), T: 0.3, np: 0, seed: 1, rs: 7, done: 1, ende: 1 }; L.push(m);
    (o.felder || []).forEach((f, i) => { if (i & 1) return; for (let k = 0; k < 2; k++) part(m, 'staub', f[0] * 16 + 5 + k * 6, f[1] * 16 + 8, 1, (k ? 6 : -6), (i % 3 - 1) * 5, 5 + k * 3, 0.4 + k * 0.1, 2, 0); }); TON('staub', { x: o.felder && o.felder[0] ? o.felder[0][0] * 16 : null, y: o.felder && o.felder[0] ? o.felder[0][1] * 16 : null }); return m; }
  const voll = L.filter(q => q.art === 'haus' && !q.ende).length, kurz = !!o.kurz || voll >= MAXVOLL, spr = o.gebacken ? null : (o.spr || null);
  const zH = spr ? prep(spr).zmax : (o.hoehe || 0), stufen = art === 'haus' ? M().etagen(o.w, o.h, zH || (M().hoeheVon(o.spr))) : 0;
  const m = { id: o.id || 0, art, tx: o.tx, ty: o.ty, w: o.w, h: o.h, dreh: o.dreh | 0, spr, zH: zH || stufen * 7.5 + 6, stufen, t0: now(), T: 0, fin: 0, kurz, onFinale: o.onFinale || null, np: 0, seed: (o.tx * 7 + o.ty * 13) % 6.28, rs: (o.tx * 131 + o.ty * 71 + 17) | 1, hamN: 0, ger: null, onDone: o.onDone || null, klang: o.klang || null, done: 0, ende: 0, tEnde: 0, glanzT: 0, lastHam: -1, farbe: o.farbe || null, warte: !!o.warteAufFertig };
  { const T0 = o.dauer || dauer(o.w, o.h, art, kurz); m.fin = art === 'haus' ? (kurz ? 0.6 : T0 <= 1.6 ? 0.9 : 1.2) : art === 'farbe' ? 0.5 : 0; m.T = art === 'haus' ? Math.max(0.5, T0 - 0.4) + m.fin : T0; }   // Wachsen wie im Drehbuch, danach das Finale als Belohnung (höchstens 1,2 s)
  if (art === 'haus') M().bereite(o.w, o.h, stufen, m.dreh);
  L.push(m); staubRing(m, art === 'deko' ? 6 : 8, 0.4); TON(art === 'deko' ? 'plopp' : 'setzen', { x: (m.tx + m.w / 2) * 16, y: (m.ty + m.h / 2) * 16 });
  return m;
}
// Zustand eines Moments zur Zeit t: Höhen, Abbau, Glanz
function zustand(m, t) {
  const T = m.T, tA = 0.15, tF = Math.max(tA + 0.1, T - (m.fin || 0.4)), zG = m.stufen * 7.5 + 13;
  if (m.art === 'deko') return { zS: 0, zH: m.zH * ease((t - 0.08) / 0.3) + 0.01, fall: -1, dyH: t > 0.38 && t < 0.5 ? 1 : 0, glanz: t > 0.4 ? (t - 0.4) / 0.2 : -1 };
  if (m.art === 'farbe') return { zS: 0, zH: 99, fall: -1, dyH: 0, glanz: t > tF ? (t - tF) / 0.4 : -1 };
  const pS = (t - tA * 0.4) / ((tF - tA) * 0.62), pH = (t - tA - (tF - tA) * 0.22) / ((tF - tA) * 0.78 - 0.04), k = m.fin / 1.2, u = (t - tF) / k;   // u = Zeit im Finale, auf 1,2 s gerechnet
  // Finale: Gerüst sackt weg (0–0,35) · Haus duckt sich (0,28–0,40) · Hüpfer (0,40–0,56) · landet weich (0,56–0,66) · Leuchten und Glanz-Streifen (0,58–1,0)
  let sq = 0, dyH = 0; if (u >= 0.28 && u < 0.36) sq = 2; else if (u >= 0.36 && u < 0.40) sq = 1; else if (u >= 0.40 && u < 0.56) dyH = -Math.round(5 * Math.sin(Math.PI * (u - 0.40) / 0.16)); else if (u >= 0.56 && u < 0.62) sq = 2; else if (u >= 0.62 && u < 0.67) sq = 1;
  return { zS: zG * ease(pS), zH: Math.max(0.01, (m.zH + 1) * ease(pH)), fall: t >= tF ? (t - tF) / Math.max(0.6, k) : -1, dyH, sq, u: t >= tF ? u : -1, hell: u > 0.5 ? 1 + 0.34 * Math.max(0, 1 - Math.abs(u - 0.68) / 0.3) : 1, glanz: u > 0.6 && u < 1.02 ? (u - 0.6) / 0.42 : -1, pS };
}
function ereignisse(m, t, st) {   // Hammer-Schläge mit Funken und Staub, Abbau-Staub, Sternchen
  const T = m.T, tF = Math.max(0.25, T - (m.fin || 0.4)), u = st.u == null ? -1 : st.u;
  if (m.art === 'haus' && t < tF) { const nH = m.kurz ? 2 : clamp(m.stufen + 2, 3, 5), i = Math.floor(clamp((t - 0.15) / (tF - 0.15), 0, 0.999) * nH);
    if (t > 0.15 && i > m.lastHam) { m.lastHam = i; const side = rnd(m) < 0.5, a = 0.15 + rnd(m) * 0.7, x = side ? (m.tx + m.w * a) * 16 : (m.tx + m.w) * 16 - 1, y = side ? (m.ty + m.h) * 16 - 1 : (m.ty + m.h * a) * 16, z = Math.max(3, Math.min(st.zS, m.zH) * (0.55 + rnd(m) * 0.4));
      funken(m, x, y, z, 3, 0); part(m, 'staub', x, y, z, side ? 0 : 5, side ? 5 : 0, 3, 0.4, 2, 0); TON('hammer', { x, y, hoch: i % 3 }); } }
  if (m.art === 'farbe' && t < tF && frameNo % 7 === 0) { const a = rnd(m) * 6.283, x = (m.tx + m.w / 2) * 16 + Math.cos(a) * m.w * 8, y = (m.ty + m.h / 2) * 16 + Math.sin(a) * m.h * 8; part(m, 'funke', x, y, 4 + rnd(m) * m.zH, 0, 0, 10, 0.5, 1, 1 + Math.floor(rnd(m) * 4)); }
  const cxw = (m.tx + m.w / 2) * 16, cyw = (m.ty + m.h / 2) * 16;
  if (m.art !== 'haus') { if (st.glanz >= 0 && !m.glanzDone) { m.glanzDone = 1; sterne(m, m.art === 'deko' ? 3 : 6, 0); TON('glanz', { x: cxw, y: cyw, laut: m.art === 'deko' ? 0.6 : 1 }); if (m.klang) TON(m.klang, { x: cxw, y: cyw }); } return; }
  if (u >= 0 && !m.fallDone) { m.fallDone = 1; staubRing(m, 12, 1.2); bretter(m, m.kurz ? 4 : Math.min(9, 4 + m.w + m.h)); TON('klapper', { x: cxw, y: cyw }); TON('staub', { x: cxw, y: cyw }); }       // Gerüst fällt: Bretter fliegen, Staubring
  if (u >= 0.56 && !m.glanzDone) { m.glanzDone = 1; staubRing(m, 6, 0.3); sterne(m, 4, 0); PT.push({ m, kind: 'ring', x: cxw, y: cyw, z: 0, vx: 0, vy: 0, vz: 0, t: 0, life: 0.42, size: Math.max(m.w, m.h) * 8 + 4, col: 0 }); if (!m.kurz) konfetti(m, 10); TON('glanz', { x: cxw, y: cyw }); if (m.klang) TON(m.klang, { x: cxw, y: cyw });                  // Landung: Glanz-Ton genau jetzt
    if (m.onFinale) { try { m.onFinale(m); } catch (e) { /* egal */ } } }
  if (u >= 0.76 && !m.st2) { m.st2 = 1; sterne(m, 3, 4); } if (u >= 0.94 && !m.st3) { m.st3 = 1; sterne(m, 2, 7); }
}

// ---------- Schnittstelle fürs Spielbild (render.js) ----------
let pend = [];
function anfang(api) {
  API = api; SUN = api.SUN || (window.WART && WART.SUN); frameNo++;
  const t = now(); if (M() && M().wartet && L.some(m => m.art === 'haus' && !m.ger && !m.done)) M().arbeite(api.budget == null ? 1.5 : api.budget);   // nur wenn eine Baustelle gerade auf ihr Gerüst wartet; sonst baut die Leerlauf-Pumpe
  pend = [];
  for (let i = L.length - 1; i >= 0; i--) { const m = L[i], el = t - m.t0;
    if (!m.ger && m.art === 'haus') m.ger = M().fertig(m.w, m.h, m.stufen, m.dreh);
    m.st = zustand(m, Math.min(el, m.T)); ereignisse(m, el, m.st);
    if (el >= m.T && !m.done) { m.done = 1; m.tEnde = t; if (m.onDone) { try { m.onDone(m); } catch (e) { console.warn('BAUMOMENT onDone', e); } } }
    if (m.done && !m.ende && (m.frei || t - m.tEnde > (m.warte ? 5 : 0.6) || !m.spr)) { m.ende = 1; m.tAus = t; }
    if (m.ende && (!m.spr || t - m.tAus > 0.16) && !PT.some(p => p.m === m)) { L.splice(i, 1); continue; }
    if (m.art !== 'flaeche') pend.push(m);
  }
  pend.sort((a, b) => (a.tx + a.w + a.ty + a.h) - (b.tx + b.w + b.ty + b.h));
}
function eins(m) {
  const st = m.st, t = now(), aus = m.ende ? clamp(1 - (t - m.tAus) / 0.15, 0, 1) : 1;
  if (m.ger && st.fall < 0.2 && !m.done) blit(m.ger.h, m.tx, m.ty, st.zS, st.fall >= 0 ? { a: clamp(1 - st.fall / 0.18, 0, 1) } : null);
  if (m.spr) { const gl = !m.done && st.glanz >= 0 && st.glanz <= 1 ? -8 + st.glanz * (m.spr.w + m.spr.h * 0.6 + 16) : null, bew = !m.done && (st.dyH || st.sq);
    if (bew) { blit(m.spr, m.tx, m.ty, 99, { nur: 1 }); blit(m.spr, m.tx, m.ty, 99, { nur: 2, dy: st.dyH, sq: st.sq, hell: st.hell }); }   // Hüpfer: der Boden bleibt liegen, nur das Haus bewegt sich
    else blit(m.spr, m.tx, m.ty, m.done ? 99 : st.zH, { a: aus, hell: m.done ? 1 : st.hell, glanz: gl }); }
  if (m.ger && !m.done && st.fall < 0.5) blit(m.ger.v, m.tx, m.ty, st.zS, st.fall >= 0 ? { fall: st.fall } : null);
}
// vor jeder Figur aufrufen: zeichnet alle Baustellen, vor denen diese Figur steht (x, y in Welt-Punkten); am Ende vor(1e9, 1e9)
function vor(x, y) { if (!pend.length) return; for (let i = 0; i < pend.length; i++) { const m = pend[i]; if (x >= (m.tx + m.w) * 16 - 2 || y >= (m.ty + m.h) * 16 - 2) { eins(m); pend.splice(i, 1); i--; } } }
// Staub, Funken, Sternchen über dem fertigen Bild (Koordinaten wie BESONDER.draw / VIERTEL.draw)
const BRETT = ['#d2a86c', '#bb8c52', '#e0bc84'], KONF = ['#ff5a48', '#ffd24a', '#58d878', '#58a8ff', '#ff8ad0'];
const STAUB = ['#e8dcc0', '#d8c8a4', '#c8b48c'], FUNK = ['#fff3b0', '#ff9a6a', '#8fe0c8', '#ffd24a', '#f2a0c8'];
function draw(ctx, toScreen, cx, cy, VW, VH, dark) {
  if (!PT.length) return; const t = now(), dt = Math.min(0.05, draw.t ? t - draw.t : 0.016); draw.t = t;
  for (let i = PT.length - 1; i >= 0; i--) { const p = PT[i]; p.t += dt; if (p.t >= p.life) { PT.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.kind === 'funke') p.vz -= 70 * dt; else if (p.kind === 'brett') { p.vz -= 150 * dt; if (p.z <= 0 && p.vz < 0) { p.z = 0; p.vz = -p.vz * 0.35; p.vx *= 0.5; p.vy *= 0.5; } } else if (p.kind === 'konf') { p.vz -= 55 * dt; p.vx *= 0.97; p.vy *= 0.97; } else if (p.kind === 'staub') { p.vx *= 0.94; p.vy *= 0.94; p.vz *= 0.96; }
    const s = toScreen(p.x, p.y, Math.max(0, p.z)), X = Math.round(s[0] - cx), Y = Math.round(s[1] - cy); if (X < -6 || Y < -6 || X > VW + 6 || Y > VH + 6) continue; const k = p.t / p.life;
    if (p.kind === 'staub') { const r = p.size + Math.round(k * 2); ctx.globalAlpha = (1 - k) * 0.62 * (1 - (dark || 0) * 0.45); ctx.fillStyle = STAUB[i % 3]; ctx.fillRect(X - r + 1, Y - r, r * 2 - 2, r * 2); ctx.fillRect(X - r, Y - r + 1, r * 2, r * 2 - 2); }
    else if (p.kind === 'ring') { const r = p.size + k * 16, n = Math.min(44, Math.round(r * 1.1)); ctx.globalAlpha = (1 - k) * 0.85; ctx.fillStyle = '#fff3c4'; for (let q = 0; q < n; q++) { const an = q / n * 6.283; ctx.fillRect(Math.round(X + Math.cos(an) * r * 1.42), Math.round(Y + Math.sin(an) * r * 0.71), k < 0.5 ? 2 : 1, 1); } }   // Lichtring am Boden bei der Landung
    else if (p.kind === 'brett') { const fl = Math.floor(p.t * 14 + i) & 1; ctx.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1; ctx.fillStyle = BRETT[p.col]; if (fl) ctx.fillRect(X - p.size, Y, p.size * 2, 1); else ctx.fillRect(X, Y - p.size + 1, 1, p.size * 2 - 1); ctx.fillStyle = '#6e4a2a'; ctx.fillRect(X, Y, 1, 1); }
    else if (p.kind === 'konf') { ctx.globalAlpha = k > 0.7 ? (1 - k) * 3.3 : 1; ctx.fillStyle = KONF[p.col]; ctx.fillRect(X + (Math.floor(p.t * 9 + i) & 1), Y, 1, 1 + (i & 1)); }
    else if (p.kind === 'funke') { ctx.globalAlpha = 1 - k * k; ctx.fillStyle = FUNK[p.col] || FUNK[0]; ctx.fillRect(X, Y, 1, 1); if (k < 0.5) { ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.8 - k; ctx.fillRect(X, Y - 1, 1, 1); } }
    else { const a = Math.sin(Math.PI * k), r = k < 0.5 ? p.size : p.size - 1; ctx.globalAlpha = a; ctx.fillStyle = '#fff7cf'; ctx.fillRect(X - r, Y, r * 2 + 1, 1); ctx.fillRect(X, Y - r, 1, r * 2 + 1); ctx.fillStyle = '#ffffff'; ctx.fillRect(X - 1, Y - 1, 3, 3); ctx.fillStyle = '#f6c843'; ctx.fillRect(X, Y, 1, 1); } }
  ctx.globalAlpha = 1;
}

window.BAUMOMENT = {
  start, anfang, vor, draw, dauer,
  reihe(Q) { for (const m of pend) Q.welt(() => eins(m), m.tx, m.ty, m.w, m.h, Math.max(m.zH || 0, m.ger ? m.stufen * 7.5 + 13 : 0)); pend = []; },   /* 46-REIHE: Baustellen in der gemeinsamen Reihenfolge */
  get n() { return L.length; }, get teilchen() { return PT.length; },
  has: id => L.some(m => m.id === id && !m.ende),
  // Kennungen der Momente, die fertig sind und nur noch auf das gebackene Bild warten (render.js ruft dann fertig(id))
  get wartend() { const r = []; for (const m of L) if (m.done && !m.ende && m.spr) r.push(m.id); return r; },
  // render.js meldet: das Gebäude id ist jetzt fertig gebacken → unser Haus-Bild blendet in 0,15 s aus (sonst von selbst nach 0,6 s)
  fertig(id) { for (const m of L) if (m.id === id) m.frei = 1; },
  // Gebäude während des Moments abgerissen/verschoben: ohne onDone entfernen
  abbruch(id) { for (let i = L.length - 1; i >= 0; i--) if (L[i].id === id) { const m = L[i]; L.splice(i, 1); for (let k = PT.length - 1; k >= 0; k--) if (PT[k].m === m) PT.splice(k, 1); } },
  // alles sofort beenden (Spielstand laden, Kapitelwechsel): onDone wird für jeden noch offenen Moment aufgerufen, damit kein Haus unsichtbar bleibt
  clear() { for (const m of L.splice(0)) if (!m.done && m.onDone) { try { m.onDone(m); } catch (e) { /* egal */ } } PT.length = 0; pend = []; },
  _liste: L, _zustand: zustand, _zeit(d) { for (const m of L) m.t0 -= d; }, _uhr(f) { UHR = f || null; },   // für Tests und die Vorschau
};

// ---------- K1 NEU (22.12.2026): Anbindung im Spiel ----------
// Jubel bei der Landung (render.js ruft BAUMOMENT.jubel(b) über onFinale): 1–2 Leute in der Nähe, die schon draußen im Bild sind, freuen sich – keine neuen Wege.
window.BAUMOMENT.jubel = function (b) { try { if (!window.SIM || !window.G || !G.S) return; const d = G.BDEF[b.t] || { w: 1, h: 1 }, cx = (b.x + d.w / 2) * 16, cy = (b.y + d.h / 2) * 16;
  const nah = G.S.people.filter(p => (p.st === 'walk' || p.st === 'out') && Math.abs(p.x - cx) + Math.abs(p.y - cy) < 120).sort((a, c) => (Math.abs(a.x - cx) + Math.abs(a.y - cy)) - (Math.abs(c.x - cx) + Math.abs(c.y - cy))).slice(0, 2);
  nah.forEach((p, i) => setTimeout(() => { try { SIM.bubble(p, i ? 'herz' : 'lachen', false); } catch (e) { /* egal */ } }, i * 260)); } catch (e) { /* egal */ } };
// Gerüst vorwärmen, sobald ein Bau-Schatten gewählt oder gedreht wird (dann ist es beim Tippen sicher fertig)
{ let last = ''; setInterval(() => { try { const g = window.G && G.ghost; if (!g || !window.MOMENTART || !window.SIM) { last = ''; return; } const d = SIM.PD ? SIM.PD(g.t) : G.BDEF[g.t]; if (!d || d.flat || d.paint || d.fl) return;
  const dreh = SIM.rotOf ? SIM.rotOf({ t: g.t, r: SIM.rot }) : 0, k = g.t + ':' + dreh; if (k === last) return; last = k;
  let spr = null; try { spr = window.WART && WART.model ? WART.model(g.t, 0) : null; } catch (e) { /* egal */ } const M2 = window.MOMENTART; M2.bereite(d.w, d.h, M2.etagen(d.w, d.h, M2.hoeheVon(spr)), dreh); } catch (e) { /* egal */ } }, 250); }
})();
