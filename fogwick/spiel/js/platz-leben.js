/* platz-leben.js – 75-LEBEN: Besucher benutzen Freibad, Skatepark, BMX-Bahn und Sportplatz (Modelle: js/art-fein73e.js).
   Nur Darstellung: Wer als Besucher ankommt (people.js start), bekommt einen Platz auf dem Grundstück statt eines Feldes am Rand (SIM.standSpot). Geld, Wege, Besuchsdauer, Bedürfnisse bleiben gleich.
   Der Rückweg zum Tor beginnt vor dem Ende des Besuchs; wird ein Besuch früher beendet, hängt der Weg durchs Tor vor dem normalen Weg (people.js go).
   Alle Stellen in Grundstücks-Maßen des Modells (0–48, Tor bei x = 24, y = 48), welt() dreht sie mit dem Gebäude. Höhe p.lift und Tiefe p._pz sind nicht aufzählbar → kommen nicht in den Spielstand.
   Haken: people.js (spot, tuer, raus), render.js (figuren, _pz), PE.move / PE.lookNow / G.person umhüllt. Posen sitz, liege, pball: js/eigenes-leben-art.js. */
(() => {
'use strict';
if (!window.PEOPLE || !window.SIM || !window.G || !window.AKTART) return;
const PE = window.PEOPLE, T = 16, GEH = 22, TAKT = 300 / 144, R = Math.random, cl = (v, a, b) => v < a ? a : v > b ? b : v;
const glatt = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const S = () => SIM.S, now = () => S().tick, WO = { lido: 1, skatepark: 1, bmx: 1, sportsground: 1 };
const K = new Map(), BALL = new Map();   /* K: Person → Zustand · BALL: Gebäude-id → Ball */
const lvOf = b => cl(b.lv || 1, 1, 4);

/* ---------- Drehung (wie SIM.doorOf) ---------- */
function welt(k, X, Y) { const b = k.b, q = k.q; return q === 0 ? [b.x * T + X, b.y * T + Y] : q === 1 ? [b.x * T + 48 - Y, b.y * T + X] : q === 2 ? [b.x * T + 48 - X, b.y * T + 48 - Y] : [b.x * T + Y, b.y * T + 48 - X]; }
function lokal(k, x, y) { const u = x - k.b.x * T, v = y - k.b.y * T, q = k.q; return q === 0 ? [u, v] : q === 1 ? [v, 48 - u] : q === 2 ? [48 - u, 48 - v] : [48 - v, u]; }
const WV = [[1, 0], [0, 1], [0, -1], [-1, 0]];
function richtung(k, d) { const [a, b] = WV[d], q = k.q, v = q === 0 ? [a, b] : q === 1 ? [-b, a] : q === 2 ? [-a, -b] : [b, -a]; return v[0] > 0 ? 0 : v[1] > 0 ? 1 : v[1] < 0 ? 2 : 3; }

/* ---------- Höhe des Bodens (dieselben Formeln wie im Modell) ---------- */
const viertel = d => d <= 0 ? 0 : Math.min(5.25, 7.5 - Math.sqrt(Math.max(0, 56.25 - d * d)));
function bmxZ(lv, X, Y) {
  const top = lv >= 3 ? 7 : 6; if (X > 18 && X < 30 && Y >= 4 && Y < 18) return Y < 8 ? top : top * (1 - glatt(0, 1, (Y - 8) / 10));
  if (X > 3 && X < 15) { const n = lv >= 3 ? 3 : 2; for (let r = 0; r < n; r++) if (Y >= 14.5 - r * 2.25 && Y < 16.75 - r * 2.25) return 1.5 + r * 1.5; }
  const cx = 24, cy = 30.5, RX = 20, RY = 13, d = Math.hypot((X - cx) / RX, (Y - cy) / RY); if (d < 0.5 || d > 1.12) return 0;
  const a = Math.atan2((Y - cy) / RY, (X - cx) / RX), q = glatt(0.56, 0.66, d) * glatt(1.06, 0.97, d); let z = 0;
  const J = [[24, 41.5, 3.25, 2.6], [15, 40.25, 2.5, 2], [33, 40.25, 2.5, 2], [13.5, 22.25, 2.5, 2], [34.5, 22.25, 2.5, 2]], nJ = lv >= 3 ? 5 : 3;
  for (let i = 0; i < nJ; i++) { const [x, y, r, h] = J[i], b = Math.atan2((y - cy) / RY, (x - cx) / RX); let t = Math.abs(a - b); if (t > Math.PI) t = 6.2832 - t; const w = t * (Math.abs(Math.cos(b)) > 0.8 ? RY : RX * 0.85) / (r * 1.1); if (w < 1) z = Math.max(z, h * Math.pow(Math.cos(w * 1.5708), 2) * q); }
  if (lv >= 2) z = Math.max(z, 3.2 * glatt(0.72, 0.95, Math.abs(Math.cos(a))) * glatt(0.78, 1, d) * glatt(1.12, 1.03, d));
  return z;
}
const HOEHE = {
  lido(lv, X, Y) { if (X < 6 || X > 37 || Y < 21 || Y > 39.5) return 0; return Math.min(X - 6, Y - 21, 37 - X, 39.5 - Y) < 1.25 ? 0.9 : 0; },
  skatepark(lv, X, Y) {
    let z = 0; if (X < 12 && X > 1.5 && Y > 11 && Y < 35) z = viertel(12 - X); else if (lv >= 2 && X > 36 && X < 46.5 && Y > 14 && Y < 40) z = viertel(X - 36);
    const fy = lv >= 3 ? 27.5 : 24; if (X > 17 && X < 32 && Y > fy && Y < fy + 8) z = Math.max(z, 3 * Math.min(glatt(0, 1, (X - 17) / 4.5), glatt(0, 1, (32 - X) / 4.5)));
    if (lv >= 3) { if (X > 13 && X <= 35 && Y > 7.5 && Y < 22.5) { const r = Math.hypot((X - 24) / 9, (Y - 15) / 5.75); z = r >= 1 ? 4.5 : 0.35 + 4.15 * (1 - Math.sqrt(1 - Math.pow(r, 3.2))); }
      else if (X > 35 && X < 37.5 && Y > 13.5 && Y < 17) z = Math.max(z, 1.1 * (4 - Math.floor((X - 35) / 0.75 + 0.67))); }
    return z; },
  bmx: bmxZ,
  sportsground(lv, X, Y) { if (Y >= 18.75 || Y < 12) return 0; const n = Math.min(3, lv), ok = lv >= 3 ? (X > 10 && X < 29) || (X > 37 && X < 46) : (X > 10 && X < 20) || (X > 28 && X < 46), r = Math.floor((18.75 - Y) / 2); return ok && r < n ? 1.5 + r * 1.1 : 0; },
};
const imWasser = (t, X, Y) => t === 'lido' && X > 7 && X < 36 && Y > 22 && Y < 38.6;

/* ---------- Plätze je Ort und Stufe. w = Weg vom Tor, art = was dort geschieht, akt 1 = Sport / 0 = zuschauen, ausruhen ---------- */
const TOR = [[24, 51.5], [24, 45]];
const sitz = (w, x, y, z, d, pose) => ({ art: 'sitz', akt: 0, w: TOR.concat(w, [[x, y]]), z, d, pose: pose || 'sitz' });
const PL = {
  lido(lv) {
    const rein = [[24, 40.6], [24, 37.5]], bahn = (y, a, b) => ({ art: 'bahn', akt: 1, w: TOR.concat(rein, [[cl(24, a, b), y]]), a, b, y }), L = [];
    const o = [[24, 40.6], [37.7, 40.4], [37.8, 37], [42.4, 36.9], [42.4, 22.5]], lg = X => sitz([[24, 40.6], [X + 1, 40.2]], X + 1, 42.4, 1.25, 1, 'liege');
    if (lv === 1) L.push(bahn(31.3, 9, 34), bahn(37, 9, 23.5), bahn(25.2, 26, 34)); else L.push(bahn(28.8, lv >= 3 ? 17.5 : 9, 34), bahn(33.4, 9, 23.5), bahn(24.2, lv >= 3 ? 17 : 9, 27), bahn(37.2, 9, 24));
    L.push(lg(17), lg(30), sitz(o.concat([[32, 20]]), 31.3, 21.7, 0.9, 1), lg(14), sitz([[24, 40.6], [27.6, 40.4]], 27.6, 39, 0.9, 2), lg(7)); if (lv >= 2) L.push(lg(33)); return L; },
  skatepark(lv) {
    const big = lv >= 3, y1 = big ? 25 : 21.5, y2 = big ? 33 : 29.5, L = [], pendel = (y, a, b, w, m) => ({ art: 'pendel', akt: 1, w: TOR.concat(w, [[m, y]]), a, b, m, y, prop: 'skate' });
    L.push(pendel(y1, 5.8, lv >= 2 ? 42.2 : 35, [[14.6, 36]], big ? 14.5 : 14.5), pendel(y2, 5.8, big ? 32 : 32.5, [[14.6, 36]], 14.5));
    if (big) L.push({ art: 'schale', akt: 1, w: TOR.concat([[35.4, 38], [35.4, 18.5], [38.2, 15.8], [35.2, 15.2], [33.2, 15], [31.2, 15]]), prop: 'skate' }); if (lv >= 2) L.push(pendel(37.6, 31, 42.2, [[31, 41]], 33));
    const l = [[14, 38.8], [12.9, 36], [12.9, 9.6]], r = big ? [[35.4, 38], [35.4, 18.5], [38.2, 16], [38, 12.6]] : [[35, 38], [34.6, 13]];
    L.push(sitz(l, 8.4, 6.6, 1.7, 1), sitz(r, 40, 10.1, 1.7, 1), sitz(l, 5, 6.6, 1.7, 1), sitz(r, 43.3, 10.1, 1.7, 1)); return L; },
  bmx(lv) {
    const L = [0, 1, 2, 3].map(i => ({ art: 'runde', akt: 1, w: TOR, n: i, start: i === 0, prop: 'bmx' })), w = [[20, 45.2], [6.3, 44], [1.9, 37], [1.8, 30.5], [4.7, 22.6], [6.4, 17.6]];
    L.push(sitz(w, 9, 15.4, 1.5, 1), sitz(w, 13, 15.4, 1.5, 1), sitz(w, 6, 13.2, 3, 1), sitz(w, 11, 13.2, 3, 1)); return L; },
  sportsground(lv) {
    const F = [[17, 29], [31, 37.5], [16, 38.5], [32, 27.5], [6.3, 33], [41.7, 33]], L = F.map((h, i) => ({ art: 'spiel', akt: 1, w: TOR.concat([[24, 42]]), h, n: i, tor: i > 3 ? 1 : 0 })), s = (x, r) => sitz([[22.6, 41], [22.6, 20.2], [x, 19.4]], x, 18 - 2 * r, 1.5 + 1.1 * r, 1);
    if (lv >= 3) L.push(s(21, 0), s(25.5, 1), s(16, 1), s(39.5, 0), s(12.5, 0), s(43, 1), s(18.5, 2), s(27, 0)); else { L.push(s(18, 0), s(30, 0), s(13, 0), s(35, 0)); if (lv === 2) L.push(s(15.5, 1), s(32.5, 1), s(40, 1)); } return L; },
};
const PC = {}; function plaetze(t, lv) { const k = t + lv; if (!PC[k]) { const L = PC[k] = PL[t](lv); for (const s of L) { let l = 0; for (let i = 1; i < s.w.length; i++) l += Math.hypot(s.w[i][0] - s.w[i - 1][0], s.w[i][1] - s.w[i - 1][1]); s.len = l + 6; s.zeit = (l + 6) / GEH + (s.art === 'bahn' ? 1.8 : 0) + (s.art === 'runde' ? 1.5 : 0); } } return PC[k]; }

/* ---------- Wer darf wann ---------- */
function offen(b) {
  const s = S(), h = s.time * 24; if (b.closed || b.moving || s.rainT > 0 || (s.snowT || 0) > 0 || (s.snow || 0) >= 0.15) return false;
  if (b.t === 'lido') return h >= 8 && h < 20.5 && SIM.season() < 2; return h >= 6.5 && h < 22; }
const gast = a => a && a.bid && (a.type === 'drang' || (a.type === 'freizeit' && (!a.sub || a.sub === 'besuch'))) && !a.akt && !a.innen && !a.gs;
const rest = a => (a.until - now() + 1 - (S().time * 144) % 1) * TAKT;   /* Sekunden bis zum Ende des Besuchs (Spielzeit) */
function sichern(p, k, v) { Object.defineProperty(p, k, { value: v, writable: true, configurable: true, enumerable: false }); }
function vergib(p, b, a, sek) {
  if (!offen(b)) return null; const lv = lvOf(b), L = plaetze(b.t, lv), voll = new Set(); for (const [q, k] of K) if (q !== p && k.b === b) voll.add(k.n);
  const h = (Math.imul(p.id + (S().day | 0) * 7, 2654435761) >>> 8) % 10, sport = b.t === 'lido' ? p.age < 72 && h < (p.age > 60 ? 3 : 6) : p.age >= 7 && p.age < 46 && h < 8, art = sport ? 1 : 0;
  for (const w of [art, 1 - art]) { if (w === 1 && (p.age < 7 || p.age > 71 || (b.t !== 'lido' && p.age > 50))) continue;
    for (let n = 0; n < L.length; n++) if (L[n].akt === w && !voll.has(n) && L[n].zeit * 2 + 3 < sek) return n; }
  return -1;
}
function neu(p, b, a, n) { const lv = lvOf(b), s = plaetze(b.t, lv)[n], k = { b, q: SIM.rotOf(b), lv, n, s, a, mode: 'hin', i: 0, t: 0, z: 0, X: 24, Y: 56, u: R() }; K.set(p, k); return k; }
/* aus people.js start(): Stelle, an der der Besuch beginnt (Tür) – oder null = wie bisher außen herum */
function spot(b, p, a) {
  if (!WO[b.t]) return null; const k0 = K.get(p); if (!gast(a)) { if (k0) weg(p); return null; }
  const sek = (a.until == null ? a.dur || 6 : a.until - now()) * TAKT;
  if (k0 && k0.b === b && k0.mode !== 'weg') { a.until = a.until == null ? now() + (a.dur || 6) : a.until; k0.a = a; if (k0.mode === 'zurueck' && sek > k0.s.zeit * 2 + 2 && offen(b)) { k0.mode = 'hin'; k0.i = naechster(k0); k0.da = 0; } return [p.x, p.y]; }   /* bleibt gleich noch einmal */
  const n = vergib(p, b, a, sek); if (n == null || n < 0) { if (k0) weg(p); return null; }
  const d = SIM.doorOf(b), k = neu(p, b, a, n); let x = d[0] * T + 8, y = d[1] * T + 11; if (k0 && k0.b === b) { x = p.x; y = p.y; k.z = k0.z; } else if (Math.abs(p.x - x) + Math.abs(p.y - y) < 14) { x = p.x; y = p.y; }
  [k.X, k.Y] = lokal(k, x, y - 3); return [x, y]; }
const naechster = k => { let b = 0, bd = 1e9; k.s.w.forEach((q, i) => { const d = Math.hypot(q[0] - k.X, q[1] - k.Y); if (d < bd) { bd = d; b = i; } }); return b; };
function rueckweg(k) { const w = k.s.w; let n = k.mode === 'hin' ? Math.min(k.i, w.length) - 1 : w.length - 1; if (k.s.art === 'spiel' && k.mode !== 'hin') n = 1; if (k.s.art === 'pendel' && k.mode === 'tun') n = w.length - 2; if (k.s.art === 'bahn' && k.mode === 'tun') n = w.length - 2; const o = []; if (k.mode === 'zurueck') return k.raus.slice(k.i); if (k.mode === 'weg') n = naechster(k); for (let i = n; i >= 0; i--) o.push(w[i]); return o; }
/* aus people.js go(): Besuch endet – der Weg durchs Tor kommt vor den normalen Weg */
function raus(p) { const k = K.get(p); if (!k) return; if (!p.path || p.st !== 'walk') return weg(p); const o = rueckweg(k).map(q => { const w = welt(k, q[0], q[1]); return [w[0], w[1] + 3]; }); if (k.Y < 50) p.path = o.concat(p.path); k.mode = 'weg'; k.a = null; }
function tuer(p) { const k = K.get(p); return k && (p.st === 'out' || (k.mode === 'weg' && p.st === 'walk')) ? SIM.doorOf(k.b) : null; }
function weg(p) { K.delete(p); delete p.lift; delete p._pz; }

/* ---------- Bewegung ---------- */
function setz(p, k, dt, hart) { const w = welt(k, k.X, k.Y); p.x = w[0]; p.y = w[1] + 3; const z = k.zs != null ? k.zs : HOEHE[k.b.t](k.lv, k.X, k.Y); k.z = hart ? z : k.z + cl(z - k.z, -26 * dt, 26 * dt); if (p.lift !== k.z) { sichern(p, 'lift', k.z); sichern(p, '_pz', k.z); } }
function geh(k, x, y, v) { const dx = x - k.X, dy = y - k.Y, d = Math.hypot(dx, dy); if (d <= v || d < 0.01) { k.X = x; k.Y = y; return true; } k.X += dx / d * v; k.Y += dy / d * v; return false; }
function schau(p, d) { p._dir = d; p._px = p.x; p._py = p.y; }
const LAP = 3.9, wBmx = () => SIM.clockT * 6.2832 / LAP, norm = a => { a %= 6.2832; return a < 0 ? a + 6.2832 : a; };
function runde(p, k, dt, ende) {   /* BMX: vier feste Lücken im Kreis, jeder fährt in seiner – so stößt keiner zusammen. Der Erste nimmt dazwischen die Startrampe */
  const a = wBmx() + k.s.n * 1.5708, r = 0.84, X = 24 + Math.cos(a) * 20 * r, Y = 30.5 + Math.sin(a) * 13 * r, da = dt * 6.2832 / LAP + 0.05, bei = z => norm(a - z) < da, oben = 30.5 - 13 * r;
  if (!k.an) { schau(p, richtung(k, 2)); if (bei(1.5708)) { k.an = 1; k.rd = 0; k.ein = 0; k.x0 = k.X; k.y0 = k.Y; } return false; }
  if (k.an === 1) { const e = k.ein == null ? 1 : k.ein = Math.min(1, k.ein + dt * 2.5); k.X = e < 1 ? k.x0 + (X - k.x0) * e : X; k.Y = e < 1 ? k.y0 + (Y - k.y0) * e : Y; if (ende && bei(1.5708)) { k.an = 0; return true; } if (k.s.start && bei(4.7124) && rest(k.a) > 9 + k.s.zeit && ++k.rd % 2 === 1) k.an = 2; return false; }
  if (k.an === 2) { if (geh(k, 24, 6.2, 13 * dt)) { k.an = 3; } return false; }
  if (k.an === 3) { schau(p, richtung(k, 1)); const fahr = (oben - 6.2) / 26; if (norm(4.7124 - a) * LAP / 6.2832 < fahr + 0.02 && norm(4.7124 - a) * LAP / 6.2832 > fahr - dt - 0.08) k.an = 4; return false; }
  if (geh(k, 24, oben, 26 * dt)) k.an = 1; return false;
}
function tun(p, k, dt, ende) {   /* true = fertig, darf gehen */
  const s = k.s; p.moving = 0; k.t += dt;
  if (s.art === 'sitz') { k.zs = s.z; setz(p, k, dt); schau(p, richtung(k, s.d)); return ende; }
  if (s.art === 'bahn') { if (k.t > 0 && geh(k, k.vor ? s.a : s.b, s.y, 6.5 * dt)) { k.vor = !k.vor; k.t = -0.5; } setz(p, k, dt); return ende; }
  if (s.art === 'pendel') { const m = (s.a + s.b) / 2, A = (s.b - s.a) / 2, w = 30 / A, t0 = Math.asin((s.m - m) / A); k.X = m + A * Math.sin(t0 + k.t * w * (k.n % 2 ? 0.93 : 1)); k.Y = s.y; setz(p, k, dt, 1); return ende; }
  if (s.art === 'schale') { const a = k.t * 2.3; k.X = 24 + Math.cos(a) * 7.2; k.Y = 15 + Math.sin(a * 2) * 2.9; setz(p, k, dt, 1); return ende && Math.cos(a) > 0.9; }
  if (s.art === 'runde') { const f = runde(p, k, dt, ende); setz(p, k, dt, k.an === 1); return f; }
  return ende;   /* spiel: siehe spielen() */
}
/* Fußball: einer hat den Ball, läuft ein Stück und gibt ab; die anderen rücken mit. Ball = eigene kleine Figur (figuren) */
function spielen(b, L, dt) {
  let B = BALL.get(b.id); if (!B) { B = { X: 25, Y: 36, z: 0, hat: null, t: 0, e: null }; BALL.set(b.id, B); } B.k = L[0][1];
  const hk = B.hat && L.find(q => q[0] === B.hat), nahe = (X, Y) => { let m = null, d0 = 1e9; for (const q of L) { const d = Math.hypot(q[1].X - X, q[1].Y - Y) + (q[1].s.tor ? 9 : 0); if (d < d0) { d0 = d; m = q; } } return m; };
  if (B.flug) { const f = B.flug; f.t += dt; const q = Math.min(1, f.t / f.d); B.X = f.x0 + (f.x1 - f.x0) * q; B.Y = f.y0 + (f.y1 - f.y0) * q; B.z = Math.sin(q * 3.1416) * f.h; if (q >= 1) { B.flug = null; B.z = 0; B.hat = f.zu; B.t = 0.5 + R() * 0.9; } }
  else if (!hk) { const m = nahe(B.X, B.Y); if (Math.hypot(m[1].X - B.X, m[1].Y - B.Y) < 2.6) { B.hat = m[0]; B.t = 0.6; } }
  else { B.t -= dt; const k = hk[1]; if (B.t <= 0 && L.length > 1) { const o = L.filter(q => q !== hk && q[0] !== B.von && Math.hypot(q[1].X - k.X, q[1].Y - k.Y) > 5), z = (o.length ? o : L.filter(q => q !== hk))[(R() * Math.max(1, o.length || L.length - 1)) | 0], zk = z[1], x1 = cl(zk.X + (R() - 0.5) * 6, 7, 41), y1 = cl(zk.Y + (R() - 0.5) * 5, 24, 42), d = Math.hypot(x1 - B.X, y1 - B.Y); B.flug = { x0: B.X, y0: B.Y, x1, y1, t: 0, d: Math.max(0.35, d / 30), h: d > 13 ? 4.5 : 0.8, zu: z[0] }; B.von = hk[0]; B.hat = null; } }
  for (const [p, k] of L) {
    const h = k.s.h; let tx, ty, v = 15;
    if (B.hat === p) { if (!k.zx || Math.hypot(k.zx - k.X, k.zy - k.Y) < 1.5) { k.zx = k.s.tor ? h[0] : cl(h[0] + (R() - 0.4) * 16 * (k.s.n % 2 ? -1 : 1), 9, 39); k.zy = cl(h[1] + (R() - 0.5) * 11, 25, 41.5); } tx = k.zx; ty = k.zy; v = 11; }
    else if (B.flug && B.flug.zu === p) { tx = B.flug.x1; ty = B.flug.y1; v = 20; } else if (!B.flug && !B.hat && nahe(B.X, B.Y)[0] === p) { tx = B.X; ty = B.Y; v = 18; }
    else if (k.s.tor) { tx = h[0]; ty = cl(33 + (B.Y - 33) * 0.35, 30.4, 35.6); } else { tx = h[0] + (B.X - 24) * 0.3; ty = h[1] + (B.Y - 33) * 0.25; }
    for (const [p2, k2] of L) if (p2 !== p) { const dx = k.X - k2.X, dy = k.Y - k2.Y, d = Math.hypot(dx, dy); if (d < 6 && d > 0.01) { tx += dx / d * (6 - d) * 1.6; ty += dy / d * (6 - d) * 1.6; } }
    const d = Math.hypot(tx - k.X, ty - k.Y), los = k.lauf ? d > 0.5 : d > 2; k.lauf = los; if (los) { geh(k, tx, ty, v * dt); p.moving = 1; p.anim += dt * 7; setz(p, k, dt); } else { p.moving = 0; setz(p, k, dt); const g = welt(B.k, B.X, B.Y), dx = g[0] - p.x, dy = g[1] - p.y + 3; schau(p, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 3) : dy > 0 ? 1 : 2); }
    if (B.hat === p && los) { const q = Math.hypot(tx - k.X, ty - k.Y) || 1, f = 2.4 + Math.abs(Math.sin(k.t * 7)) * 0.9; B.X += (k.X + (tx - k.X) / q * f - B.X) * Math.min(1, dt * 14); B.Y += (k.Y + (ty - k.Y) / q * f - B.Y) * Math.min(1, dt * 14); } k.t += dt; }
}
let stand = null;
function aufnehmen() {   /* nach dem Laden: wer schon auf so einem Platz ist, macht dort gleich weiter (ohne Weg vom Tor) */
  stand = S(); for (const p of K.keys()) weg(p); BALL.clear(); if (!stand) return;
  for (const p of stand.people) { if (p.st !== 'out' || !p.loc || !gast(p.act) || p.act.bid !== p.loc) continue; const b = SIM.bOf(p.loc); if (!b || !WO[b.t]) continue; const n = vergib(p, b, p.act, rest(p.act)), d = SIM.doorOf(b);
    if (n == null || n < 0) { const [X, Y] = lokal({ b, q: SIM.rotOf(b) }, p.x, p.y - 3); if (X > 0 && X < 48 && Y > 0 && Y < 48) { p.x = d[0] * T + 8; p.y = d[1] * T + 11; } continue; }
    const k = neu(p, b, p.act, n), e = k.s.w[k.s.w.length - 1]; k.mode = 'tun'; [k.X, k.Y] = k.s.h || e; if (k.s.art === 'runde') k.an = 1; if (k.s.z != null) k.zs = k.s.z; k.t = k.u * 3; setz(p, k, 1, 1); }
}
function bewege(dt) {
  if (stand !== S()) aufnehmen(); if (!K.size) { if (BALL.size) BALL.clear(); return; } let spiel = null;
  for (const [p, k] of K) {
    const b = k.b;
    if (k.mode === 'weg') { if (p.st !== 'walk' || !p.path) { weg(p); continue; } [k.X, k.Y] = lokal(k, p.x, p.y - 3); if (k.Y > 47.5 || k.X < 0 || k.X > 48 || k.Y < 0) { weg(p); continue; } k.zs = null; const z = HOEHE[b.t](k.lv, k.X, k.Y); k.z += cl(z - k.z, -26 * dt, 26 * dt); sichern(p, 'lift', k.z); sichern(p, '_pz', k.z); continue; }
    if (p.act !== k.a || p.st !== 'out' || p.loc !== b.id || !SIM.bOf(b.id)) { const drin = k.Y < 48, da = p.st === 'out' && SIM.bOf(b.id); weg(p); if (drin && da) { const d = SIM.doorOf(b); p.x = d[0] * T + 8; p.y = d[1] * T + 11; } continue; }   /* ausgeliehen, Platz verkauft … */
    k.q = SIM.rotOf(b); const ende = rest(k.a) < k.s.zeit || !offen(b) || k.lv !== lvOf(b);
    if (k.mode === 'hin' && ende && rest(k.a) < k.s.zeit * 0.6 + 1 || (k.mode === 'hin' && !offen(b))) { k.raus = rueckweg(k); k.mode = 'zurueck'; k.i = 0; }
    if (k.mode === 'hin' || k.mode === 'zurueck') {
      const L = k.mode === 'hin' ? k.s.w : k.raus, q = L[k.i]; if (k.mode === 'zurueck') k.zs = null;
      if (!q) { if (k.mode === 'hin') { k.mode = 'tun'; k.t = 0; k.vor = k.u < 0.5; if (k.s.art === 'pendel') { setz(p, k, dt); } } else if (!k.da) { const d = SIM.doorOf(b), e = lokal(k, d[0] * T + 8 + (p.id % 5 - 2) * 2.4, d[1] * T + 8 + (p.id % 3) * 2); L.push(e); k.da = 1; } else { p.moving = 0; setz(p, k, dt); } continue; }
      const nass = imWasser(b.t, k.X, k.Y), letzt = k.mode === 'hin' && k.i === L.length - 1; if (letzt && k.s.z != null) k.zs = k.s.z;
      if (geh(k, q[0], q[1], (nass ? 10 : GEH) * dt)) k.i++; p.moving = nass ? 0 : 1; if (!nass) p.anim += dt * 8; setz(p, k, dt); continue; }
    if (k.s.art === 'spiel' && !ende) { (spiel || (spiel = new Map())).has(b) ? spiel.get(b).push([p, k]) : spiel.set(b, [[p, k]]); continue; }
    if (tun(p, k, dt, ende)) { k.raus = rueckweg(k); k.mode = 'zurueck'; k.i = 0; }
  }
  if (spiel) for (const [b, L] of spiel) spielen(b, L, dt); if (BALL.size) for (const id of BALL.keys()) { let da = false; if (spiel) for (const b of spiel.keys()) if (b.id === id) da = true; if (!da) BALL.delete(id); }
}

/* ---------- Aussehen: Brett, Rad, Wasser, Sitzen, Liegen (nicht im Aussehens-Schlüssel, wie aktivitaet.js) ---------- */
const PHN = { bmx: 2, schwimmen: 2, pball: 2 };
function haltung(k) { if (imWasser(k.b.t, k.X, k.Y)) return 'schwimmen'; if (k.mode !== 'tun') return null; const s = k.s; return s.art === 'sitz' ? s.pose : s.prop || null; }
const LC = new WeakMap();
function mit(L, prop, ph, n, old) { let c = LC.get(L); if (!c) LC.set(L, c = {}); const key = prop + ph + '|' + n; if (c[key]) return c[key]; const o = Object.assign({}, L); Object.defineProperty(o, '__akt', { value: { prop, ph, n, old, season: 1, h3: 0, pl: 1 }, enumerable: false }); return c[key] = o; }
const oMove = PE.move, oLook = PE.lookNow; let fehler = 0;
PE.move = function (dt) { const r = oMove.apply(this, arguments); try { bewege(dt); } catch (e) { if (fehler++ < 5) console.warn('PLATZLEBEN', e); } return r; };
PE.lookNow = function (p) {
  if (p && p.kind === 'pball') return p.L; const L = oLook.apply(this, arguments), k = K.size ? K.get(p) : null; if (!k || !L || L.__akt) return L;
  const pr = haltung(k); if (!pr) return L; return mit(L, pr, PHN[pr] ? Math.floor(SIM.clockT * 3 + k.u * 2) % 2 : 0, p.id, p.age >= 50); };
/* aus render.js: Bälle mitzeichnen */
function figuren(list) {
  if (stand !== S()) try { aufnehmen(); } catch (e) { /* Bild nie stören */ }
  for (const [id, B] of BALL) { if (!B.k) continue; let e = B.e; if (!e) { const p = list.find(q => q.look && q.id && q.kind == null) || S().people[0]; if (!p) continue; e = B.e = { kind: 'pball', id: 'pb' + id, st: 'out', talkT: 0, anim: 0, moving: 0, age: 25, sex: 'm', look: p.look, L0: oLook(p) }; }
    const w = welt(B.k, B.X, B.Y); e.x = w[0]; e.y = w[1] + 3; e._px = e.x; e._py = e.y; e._dir = 1; e.lift = e._pz = B.z; e.L = mit(e.L0, 'pball', Math.floor((B.X + B.Y) * 0.7) & 1, 0, false); list.push(e); } }

/* ---------- Akte: „gerade: …“ ---------- */
const TX = { schwimmen: ['schwimmt im Freibad', 'swimming at the lido'], skate: ['fährt Skateboard im Skatepark', 'skating at the skate park'], bmx: ['dreht Runden auf der BMX-Bahn', 'riding laps on the BMX track'], spiel: ['spielt Fußball auf dem Sportplatz', 'playing football at the sports ground'], liege: ['liegt im Freibad in der Sonne', 'sunbathing at the lido'], lido: ['sitzt am Beckenrand', 'sitting by the pool'], zu: ['schaut zu', 'watching from the seats'] };
{ const gp = G.person; if (gp) { const w = function (id) { const d = gp.apply(this, arguments); try { if (!d || !K.size) return d; const p = id && typeof id === 'object' ? (id.ref || id) : SIM.personById(id), k = p && K.get(p); if (!k || k.mode !== 'tun') return d; const s = k.s, h = haltung(k), t = TX[s.art === 'spiel' ? 'spiel' : h === 'sitz' ? (k.b.t === 'lido' ? 'lido' : 'zu') : h]; if (t) d.doing = d.gerade = t[window.LANG === 'en' ? 1 : 0]; } catch (e) { /* egal */ } return d; }; for (const q in gp) w[q] = gp[q]; G.person = w; } }

window.PLATZ = { spot, raus, tuer, figuren, state: p => K.get(p) || null, get n() { return K.size; }, alle: () => [...K], ball: id => BALL.get(id), plaetze, HOEHE, welt };
})();
