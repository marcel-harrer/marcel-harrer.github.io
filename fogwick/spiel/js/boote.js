// boote.js – Boote auf dem See (29-BOOTE). Teil 1 (Grafik) läuft auch im Bau-Thread (hdworker.js), Teil 2 (Logik) nur im Spiel.
// Grafik: eigene 3D-Modelle im Stil der Welt (WART.K2): Ruderboot, Tretboot, Segeljolle, Ausflugsdampfer „Misty Belle“, Winterlager unter Plane.
//   v-Bits: 0–1 Richtung (0 Ost +x, 1 Süd +y, 2 West −x, 3 Nord −y), 2–3 Farbe/Art, 4 Nacht (Laterne/Positionslichter), 5 fährt (Bugwelle),
//   6 Takt, 7 besetzt (keine losen Ruder, Segel gesetzt, Fahrgäste), 8 nur Segel (vordere Ebene), 9 Schnee (Winterlager).
// Logik: Der Hafen am See (BESONDER 'hafen', 4 Stufen) ist ein Bootsverleih. Je Stufe liegen mehr Boote am Steg:
//   1 Steg: 1 Ruderboot · 2 Bootssteg: + Ruderboot, Tretboot (Angler im Boot) · 3 Kleiner Hafen: + Segeljolle · 4 Leuchtfeuer: + 2. Jolle, Ausflugsdampfer mit fester Runde.
//   Bewohner holen sich in ihrer Freizeit ein Boot (AKT.boot in aktivitaet.js), fahren hinaus und legen wieder an – so lange liegt der Platz am Steg leer.
//   Nachts vertäut mit Laterne, bei Regen kommen alle zurück, im Winter liegen die Boote abgedeckt an Land und der See friert zu (eisQ → render.js).
//   Wer im Boot sitzt, ist eine echte Figur (antippen → Akte, Verfolgen); der Rumpf kommt von hier, die Person + Ruder/Pinne/Angel aus aktivitaet-art.js.
// Nichts davon steht im Spielstand (alte Stände laufen unverändert).
(() => {
'use strict';
const root = typeof window !== 'undefined' ? window : self;
const K2 = root.WART && root.WART.K2;

// =====================================================================================================================
// Teil 1: Modelle
// =====================================================================================================================
if (K2) {
const { def, P, E, lin, mulc, mixc, hash } = K2;
const FV = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const L = h => lin(h);
const WOOD = L('#b07a48'), WOODD = L('#7a4e2a'), WOODT = L('#9a6a3a'), RAIL = L('#6a4020'), OAR = L('#c8a070'), IRONC = L('#2e3238'), BRASS = L('#c8a04a');
const WARM = P.warm || L('#ffc070');
const ROW = [[L('#2e5f96'), L('#f0ece0')], [L('#a83a2e'), L('#f0ece0')], [L('#3c7650'), L('#e8dcb8')], [L('#8a5a30'), L('#5a3418')]];
const PED = [L('#c83a3a'), L('#e8b830'), L('#3a6ac8'), L('#2a9a8a')];
const JOL = [L('#24406e'), L('#2a8a8a'), L('#a83a2e'), L('#d8a830')];
const TARP = [L('#2c4a6a'), L('#3a5a3a'), L('#8a4a3a'), L('#5a5a62')];
const SNOW = L('#eef3f8');
// ein Punkt mit Normale (normalisiert)
function pt(m, X, Y, Z, nx, ny, nz, c, sp, sh, e) { const o = m.reset(); o.c = c; o.sp = sp == null ? 0.1 : sp; if (sh) o.sh = sh; if (e) o.e = e; const n = Math.hypot(nx, ny, nz) || 1; m.put(X, Y, Z, nx / n, ny / n, nz / n); }
// Rumpf: Mitte (cx, cy), Richtung d, Länge Ln, Breite Wd, Bordhöhe H. opt: col(l, z, side) Außenhaut, inner, rail, floor, thw (Duchten), transom, blunt (Bug stumpf), deck(l) = Vordeck ab l
function hull(m, cx, cy, d, Ln, Wd, H, opt) {
  const f = FV[d], s = [-f[1], f[0]], hl = Ln / 2, st = 0.4 / (m.K || 1);
  const P3 = (l, q, z) => [cx + f[0] * l + s[0] * q, cy + f[1] * l + s[1] * q, z];
  const hw = l => { const u = l / hl; return u > 0 ? Wd / 2 * Math.pow(Math.max(0, 1 - Math.pow(u, opt.blunt ? 4 : 2.2)), 0.55) : Wd / 2 * (1 - 0.3 * u * u); };
  const sheer = l => { const u = l / hl; return H + (u > 0 ? 0.9 : 0.35) * u * u; };
  const fz = H * 0.4;
  for (let l = -hl; l <= hl + 1e-6; l += st) {
    const w = hw(l), sh = sheer(l), dw = (hw(Math.min(hl, l + 0.2)) - hw(Math.max(-hl, l - 0.2))) / 0.4;
    for (let z = 0; z <= sh + 1e-6; z += st) { const k = 0.74 + 0.26 * z / sh, q = w * k;
      for (const sg of [-1, 1]) { const p = P3(l, q * sg, z), nf = -dw * 0.8; pt(m, p[0], p[1], p[2], s[0] * sg + f[0] * nf, s[1] * sg + f[1] * nf, 0.22, opt.col(l, z, sg, sh), 0.32, 26); } }
    // Innenseite + Boden (von oben sichtbar)
    const wi = w * 0.74 - 0.35;
    if (opt.deck && l > opt.deck) { for (let q = -w * 0.98; q <= w * 0.98 + 1e-6; q += st) { const p = P3(l, q, sh - 0.05); pt(m, p[0], p[1], p[2], 0, 0, 1, opt.deckC || L('#f2efe6'), 0.35, 30); } continue; }
    for (let q = -wi; q <= wi + 1e-6; q += st) { const p = P3(l, q, fz); pt(m, p[0], p[1], p[2], 0, 0, 1, opt.floor ? opt.floor(l, q) : mulc(WOOD, (Math.floor((q + 9) / 0.9) % 2) ? 0.82 : 0.95), 0.06); }
    for (let z = fz; z <= sh - 0.2 + 1e-6; z += st) { const k = 0.74 + 0.26 * z / sh, q = w * k - 0.4; for (const sg of [-1, 1]) { const p = P3(l, q * sg, z); pt(m, p[0], p[1], p[2], -s[0] * sg, -s[1] * sg, 0.4, opt.inner || mulc(WOOD, 0.78), 0.06); } }
    // Dollbord (Handlauf)
    for (const sg of [-1, 1]) { const q = w * 1.0 - 0.2, p = P3(l, q * sg, sh + 0.12); pt(m, p[0], p[1], p[2], s[0] * sg * 0.3, s[1] * sg * 0.3, 1, opt.rail || RAIL, 0.3, 24); }
  }
  // Spiegel (Heck)
  { const l = -hl, w = hw(l), sh = sheer(l); for (let z = 0; z <= sh + 1e-6; z += st) { const k = 0.74 + 0.26 * z / sh; for (let q = -w * k; q <= w * k + 1e-6; q += st) { const p = P3(l, q, z); pt(m, p[0], p[1], p[2], -f[0], -f[1], 0.15, opt.transom ? opt.transom(q, z, sh) : opt.col(l, z, q < 0 ? -1 : 1, sh), 0.3, 24); } } }
  // Duchten (Sitzbretter)
  for (const t of opt.thw || []) { const w = hw(t) * 0.74 - 0.2, z = H * 0.78; for (let l = t - 0.7; l <= t + 0.7 + 1e-6; l += st) for (let q = -w; q <= w + 1e-6; q += st) { const p = P3(l, q, z); pt(m, p[0], p[1], p[2], 0, 0, 1, WOODT, 0.15); } }
  return { P3, hw, sheer, f, s, st };
}
// kleine Laterne (leuchtet nachts) an einem Haken
function lantern(m, X, Y, Z, on) {
  const st = 0.3 / (m.K || 1);
  for (let z = Z; z <= Z + 1.4; z += st) for (const [dx, dy] of [[-0.5, 0], [0.5, 0], [0, -0.5], [0, 0.5]]) { const fr = z < Z + 0.25 || z > Z + 1.15; pt(m, X + dx, Y + dy, z, dx, dy, 0, fr ? IRONC : on ? L('#fff0c0') : L('#c8b890'), 0.5, 30, !fr && on ? E(WARM, 2.6) : null); }
  for (let z = Z + 1.4; z <= Z + 1.9; z += st) pt(m, X, Y, z, 0, 0, 1, IRONC, 0.4);
}
function rod(m, a, b, r, c) { m.tube(a, b, r, o => { o.c = c; o.sp = 0.2; }); }

// ---------- Ruderboot (Holz, lackiert) ----------
function ruderboot(m, v) {
  const d = v & 3, cl = ROW[(v >> 2) & 3], night = v & 16, crew = v & 128;
  const H = hull(m, 8, 8, d, 10.5, 4.4, 2.4, { thw: [-2.2, 1.4], transom: (q, z) => mulc(cl[0], 0.9),
    col: (l, z, sg, sh) => z > sh - 0.75 ? cl[1] : z < 0.45 ? mulc(cl[0], 0.55) : mulc(cl[0], (Math.floor(z / 0.75) % 2) ? 0.9 : 1.02) });
  if (!crew) for (const sg of [-1, 1]) { const a = H.P3(-3.4, 0.7 * sg, 1.35), b = H.P3(3.6, 0.9 * sg, 1.5); rod(m, a, b, 0.18, OAR); const c = H.P3(3.4, 0.9 * sg, 1.52); m.box(c[0] - 0.5, c[1] - 0.5, 1.4, c[0] + 0.5, c[1] + 0.5, 1.62, o => { o.c = WOODT; o.sp = 0.2; }); }
  for (const sg of [-1, 1]) { const p = H.P3(0, 1.85 * sg, 2.6); m.cyl(p[0], p[1], 0.22, 2.4, 3, o => { o.c = BRASS; o.sp = 0.7; o.sh = 40; }); }   // Dollen
  if (night && !crew) { const p = H.P3(4.2, 0, 0); rod(m, [p[0], p[1], 2.8], [p[0], p[1], 4.2], 0.12, IRONC); lantern(m, p[0], p[1], 3.2, true); }
}
// ---------- Tretboot (80er, Kunststoff, zwei Sitze, Schaufelrad hinten) ----------
function tretboot(m, v) {
  const d = v & 3, c = PED[(v >> 2) & 3], night = v & 16, crew = v & 128, ph = (v >> 6) & 1, W = L('#eeeae0');
  const H = hull(m, 8, 8, d, 9.2, 6.2, 2.0, { blunt: 1, floor: () => mulc(W, 0.86), inner: mulc(W, 0.8), rail: mulc(c, 0.9), transom: () => W,
    col: (l, z, sg, sh) => z < 0.4 ? mulc(W, 0.62) : Math.abs(z - sh * 0.62) < 0.35 ? c : W });
  // Sitzbank mit Lehne (zwei Schalensitze)
  for (const sg of [-1, 1]) { for (let l = -1.6; l <= 0.4; l += H.st) for (let q = 0.3; q <= 2.2; q += H.st) { const p = H.P3(l, q * sg, 1.45); pt(m, p[0], p[1], p[2], 0, 0, 1, mulc(c, 0.95), 0.35, 30); }
    for (let z = 1.45; z <= 3.6; z += H.st) for (let q = 0.3; q <= 2.2; q += H.st) { const p = H.P3(-1.7 - (z - 1.45) * 0.25, q * sg, z); pt(m, p[0], p[1], p[2], -H.f[0], -H.f[1], 0.3, mulc(c, z > 3.3 ? 1.1 : 0.92), 0.4, 30); } }
  // Schaufelrad-Kasten hinten (Halbkreis, seitlich Speichen)
  for (let a = 0; a <= Math.PI; a += 0.14) for (let q = -0.9; q <= 0.9 + 1e-6; q += H.st) { const p = H.P3(-3.5 + Math.cos(a) * 1.1, q, 1.5 + Math.sin(a) * 1.1); pt(m, p[0], p[1], p[2], H.f[0] * Math.cos(a), H.f[1] * Math.cos(a), Math.sin(a), mulc(c, 0.95), 0.45, 30); }   // Radkasten
  for (const sg of [-1, 1]) { for (let k = 0; k < 4; k++) { const a = (k / 4 + ph * 0.125) * Math.PI * 2; const p0 = H.P3(-3.5, 0.95 * sg, 1.5), p1 = H.P3(-3.5 + Math.cos(a) * 1.0, 0.95 * sg, 1.5 + Math.sin(a) * 1.0); if (p1[2] > 0.3) rod(m, p0, p1, 0.1, W); } }
  { const p = H.P3(1.2, 0, 1.45); rod(m, p, [p[0], p[1], 2.5], 0.12, L('#5a5a62')); pt(m, p[0], p[1], 2.6, 0, 0, 1, L('#2a2a2e'), 0.5); }   // kleiner Steuerknüppel
  if (night && !crew) { const p = H.P3(3.9, 0, 0); rod(m, [p[0], p[1], 2.4], [p[0], p[1], 3.8], 0.12, IRONC); lantern(m, p[0], p[1], 2.8, true); }
}
// ---------- Segeljolle (weißer Rumpf, Vordeck, Mast, Großsegel) ----------
// teil: 0 = Rumpf (+ Mast/Segel bei Fahrt vom Betrachter weg), 1 = nur Mast/Baum/Segel (wird nach den Figuren gezeichnet)
function jolle(m, v) {
  const d = v & 3, c = JOL[(v >> 2) & 3], night = v & 16, crew = v & 128, tack = (v >> 6) & 1, only = v & 256, W = L('#f2efe6');
  const f = FV[d], s = [-f[1], f[0]], st = 0.4 / (m.K || 1), cx = 8, cy = 8, P3 = (l, q, z) => [cx + f[0] * l + s[0] * q, cy + f[1] * l + s[1] * q, z];
  const toCam = d === 0 || d === 1, rig = only ? true : !(crew && toCam);
  if (!only) {
    const H = hull(m, cx, cy, d, 11, 4.6, 2.2, { deck: 1.6, deckC: W, thw: [-1.6], transom: () => W, inner: mulc(W, 0.82), rail: L('#8a6a4a'), floor: (l, q) => mulc(WOOD, (Math.floor((q + 9) / 0.8) % 2) ? 0.85 : 1),
      col: (l, z, sg, sh) => z < 0.4 ? mulc(c, 0.55) : Math.abs(z - sh * 0.7) < 0.32 ? c : W });
    // Schwert-Kasten + Pinne
    { const a = H.P3(-5.4, 0, 2.5), b = H.P3(-2.8, 0, 2.7); rod(m, a, b, 0.16, L('#8a5a30')); }
    if (night && !crew) { const p = H.P3(5, 0, 0); lantern(m, p[0], p[1], 2.6, true); }
  }
  if (!rig) return;
  const mz0 = 2.1, mz1 = 17, ml = 2.2, mp = P3(ml, 0, 0);
  rod(m, [mp[0], mp[1], mz0], [mp[0], mp[1], mz1], 0.24, L('#c8ccd0'));   // Mast (Alu)
  pt(m, mp[0], mp[1], mz1 + 0.3, 0, 0, 1, c, 0.4);   // Verklicker
  if (!crew) {   // vertäut: Segel aufgetucht auf dem Baum
    const a = P3(ml, 0, 4.2), b = P3(-4.6, 0, 4.2); rod(m, a, b, 0.2, L('#c8ccd0')); m.tube([a[0], a[1], 4.7], [b[0] * 0.7 + a[0] * 0.3, b[1] * 0.7 + a[1] * 0.3, 4.6], 0.55, o => { o.c = L('#ece2c8'); o.sp = 0.1; });
    if (night) lantern(m, mp[0] + s[0] * 0.4, mp[1] + s[1] * 0.4, 6.4, true);
    return; }
  // gesetztes Großsegel, etwas zur Seite ausgestellt (Takt = Bug-Seite)
  const th = 0.42, bOf = g => [-f[0] * Math.cos(th) + s[0] * Math.sin(th) * g, -f[1] * Math.cos(th) + s[1] * Math.sin(th) * g], wOf = g => { const q = bOf(g); return Math.abs(q[0] - q[1]); };
  const sg = Math.abs(wOf(1) - wOf(-1)) < 0.05 ? (tack ? 1 : -1) : wOf(1) > wOf(-1) ? 1 : -1, [bx, by] = bOf(sg), Lb = 7;   // Segel zur Seite, auf der es breit zu sehen ist
  rod(m, [mp[0], mp[1], 4.2], [mp[0] + bx * Lb, mp[1] + by * Lb, 4.2], 0.2, L('#c8ccd0'));   // Baum
  let nx = by, ny = -bx; if (nx + ny < 0) { nx = -nx; ny = -ny; }   // Seite zum Betrachter
  for (let a = 0; a <= Lb - 0.3; a += st) { const top = 4.5 + (mz1 - 0.6 - 4.5) * Math.pow(1 - a / Lb, 1.08), belly = Math.sin(a / Lb * Math.PI) * 0.7;
    for (let z = 4.5; z <= top + 1e-6; z += st) { const X = mp[0] + bx * a + nx * belly * (z - 4.5) / (top - 4.5 + 1), Y = mp[1] + by * a + ny * belly * (z - 4.5) / (top - 4.5 + 1);
      const band = z < 6.2 && z > 5.3, num = Math.abs(a - 2.2) < 0.9 && Math.abs(z - 11.5) < 1.1;
      pt(m, X, Y, z, nx, ny, 0.15, band ? c : num ? mulc(c, 0.85) : mulc(L('#f4ecd6'), 0.96 + (Math.floor(z / 2.6) % 2) * 0.04), 0.12); } }
}
// ---------- Ausflugsdampfer „Misty Belle“ (2×2 Felder, Mitte 16/16) ----------
function dampfer(m, v) {
  const d = v & 3, night = v & 16, run = v & 128, ph = (v >> 6) & 1, W = L('#f2efe6'), GRN = L('#2c5a3e'), RED = L('#b8342a');
  const H = hull(m, 16, 16, d, 24, 8, 2.6, { inner: mulc(W, 0.84), rail: L('#5a3418'), floor: (l, q) => mulc(WOOD, (Math.floor((q + 9) / 0.8) % 2) ? 0.82 : 0.96), transom: (q, z, sh) => z > sh - 0.45 ? RED : z < 0.7 ? GRN : W,
    col: (l, z, sg, sh) => z < 0.7 ? GRN : z > sh - 0.45 ? RED : W });
  const P3 = H.P3, st = H.st, fz = 2.6 * 0.4;
  // Bänke längs, Sonnendach (rot-weiß gestreift) auf Stützen
  for (const sg of [-1, 1]) for (let l = -6.5; l <= 5; l += st) for (let q = 1.7; q <= 2.7; q += st) { const p = P3(l, q * sg, fz + 1.2); pt(m, p[0], p[1], p[2], 0, 0, 1, WOODT, 0.15); }
  for (const l of [-7, -1, 5]) for (const sg of [-1, 1]) { const p = P3(l, 3.1 * sg, 0); rod(m, [p[0], p[1], fz], [p[0], p[1], 9], 0.18, L('#e8e4da')); }
  for (let l = -7.6; l <= 5.6; l += st) for (let q = -3.6; q <= 3.6 + 1e-6; q += st) { const z = 9 + 0.35 * (1 - (q / 3.6) ** 2), p = P3(l, q, z); pt(m, p[0], p[1], p[2], 0, 0, 1, (Math.floor((l + 20) / 1.6) % 2) ? RED : L('#f4eee0'), 0.25, 20); }
  for (const sg of [-1, 1]) for (let l = -7.6; l <= 5.6; l += st) { const sc = 0.5 + 0.5 * Math.abs(Math.sin((l + 20) * Math.PI / 1.6)); for (let z = 9 - 0.8 * sc; z <= 9; z += st) { const p = P3(l, 3.65 * sg, z); pt(m, p[0], p[1], p[2], H.s[0] * sg, H.s[1] * sg, 0, (Math.floor((l + 20) / 1.6) % 2) ? RED : L('#f4eee0'), 0.2); } }
  if (night) for (const l of [-4, 2]) { const p = P3(l, 0, 0); lantern(m, p[0], p[1], 7.2, true); }
  // Fahrgäste (nur unterwegs): Köpfe und Schultern auf den Bänken
  if (run) { const HAIR = ['#3a2416', '#c89a4a', '#6a3a1e', '#1a1a1e', '#a8a8a8', '#d86a2a'], SHIRT = ['#e04f8a', '#2fb0a8', '#e8c030', '#3a6ac8', '#f4f0e8', '#7a4ad0', '#c83a3a'];
    let n = 0; for (const sg of [-1, 1]) for (let l = -5.8; l <= 4.4; l += 2.05) { n++; if (hash(n, d, 811) < 0.22) continue; const p = P3(l, 2.2 * sg, 0), sc = L(SHIRT[(hash(n, 3, 812) * SHIRT.length) | 0]), hc = L(HAIR[(hash(n, 5, 813) * HAIR.length) | 0]);
      m.ell(p[0], p[1], fz + 2.6, 0.75, 0.75, 1.1, o => { o.c = sc; o.sp = 0.1; }); m.ell(p[0], p[1], fz + 4.1, 0.55, 0.55, 0.6, (o, t, pp, X, Y, Z) => { o.c = Z > fz + 4.3 ? hc : L('#e8b48e'); o.sp = 0.15; }); } }
  // Kessel + Schornstein (schwarz, rotes Band, Messingkrone) vorn
  { const p = P3(7.4, 0, 0); m.cyl(p[0], p[1], 1.7, fz, fz + 3, o => { o.c = L('#3a3a40'); o.sp = 0.4; o.sh = 30; }, o => { o.c = L('#2a2a30'); }); m.cyl(p[0], p[1], 0.75, fz + 3, 12, (o, u, vv) => { o.c = vv > 7.6 && vv < 8.6 ? RED : L('#1e1e22'); o.sp = 0.5; o.sh = 40; }); m.cyl(p[0], p[1], 1.0, 12, 12.6, o => { o.c = BRASS; o.sp = 0.8; o.sh = 50; }); }
  // Steuerstand hinten: Rad + Kapitän (weiße Mütze, blaue Jacke)
  { const w = P3(-9.2, 0, 0); m.box(w[0] - 0.6, w[1] - 0.6, fz, w[0] + 0.6, w[1] + 0.6, fz + 2.6, o => { o.c = L('#5a3418'); o.sp = 0.2; }); const r = P3(-8.6, 0, 0);
    m.tube([r[0], r[1], fz + 2.4], [r[0], r[1], fz + 3.6], 0.5, o => { o.c = L('#8a5a30'); });
    const c = P3(-10.2, 0, 0); m.ell(c[0], c[1], fz + 2.4, 0.85, 0.85, 1.4, o => { o.c = L('#1e2e5a'); o.sp = 0.1; }); m.ell(c[0], c[1], fz + 4.3, 0.6, 0.6, 0.65, (o, t, pp, X, Y, Z) => { o.c = Z > fz + 4.55 ? L('#f4f4f0') : L('#e8b48e'); o.sp = 0.2; }); }
  // Flaggenstock am Heck (Fogwick-Grün/Creme)
  { const p = P3(-11.4, 0, 0); rod(m, [p[0], p[1], 2.4], [p[0], p[1], 9.4], 0.1, L('#e8e4da')); for (let a = 0; a <= 1.8; a += st) for (let z = 8.2; z <= 9.3; z += st) { const q = Math.sin(a * 2.2 + ph * 2) * 0.25; pt(m, p[0] - H.f[0] * a + H.s[0] * q, p[1] - H.f[1] * a + H.s[1] * q, z, H.s[0], H.s[1], 0.2, z > 8.75 ? L('#3a7a4a') : L('#f0e6c8'), 0.1); } }
  // Positionslichter (nachts): Backbord rot, Steuerbord grün, Topplicht weiß am Schornstein
  if (night) { const pr = P3(5.6, -3.7, 3.4), pg = P3(5.6, 3.7, 3.4); pt(m, pr[0], pr[1], pr[2], -H.s[0], -H.s[1], 0.2, L('#ff4030'), 0.6, 30, E(L('#ff3020'), 3)); pt(m, pg[0], pg[1], pg[2], H.s[0], H.s[1], 0.2, L('#40ff60'), 0.6, 30, E(L('#30ff50'), 3)); const t = P3(7.4, 0, 0); pt(m, t[0], t[1], 12.9, 0, 0, 1, L('#fff8e0'), 0.6, 30, E(WARM, 3)); }
  // Bugwelle / Kielwasser
  if (v & 32) wake(m, H, 12, 4.2, ph);
  // vertäut: zwei Dalben (Pfähle) mit Laterne
  if (!run) for (const l of [-9, 8]) { const p = P3(l, 5.6, 0); m.cyl(p[0], p[1], 0.7, 0, 6, (o, u, vv) => { o.c = mulc(WOODD, vv < 1.2 ? 0.5 : 0.9); o.sp = 0.05; }, o => { o.c = WOODD; }); if (night && l > 0) lantern(m, p[0], p[1], 6, true); }
}
// Bugwelle + Kielwasser (flach auf dem Wasser)
function wake(m, H, hl, hw, ph) {   // zwei feine Bugwellen-Linien + kurzes, lückiges Kielwasser (hellblau, nicht weiß)
  const st = H.st, foam = L('#cfe6ee');
  for (let a = 0.08; a <= 1; a += st / 5) for (const sg of [-1, 1]) { if ((Math.floor(a * 16 + ph * 4) % 4) === 0) continue; const l = hl * 0.75 - a * hl * 1.5, q = (hw * 0.55 + a * hw * 1.1) * sg, p = H.P3(l, q, 0.04); pt(m, p[0], p[1], p[2], 0, 0, 1, mulc(foam, 1 - a * 0.25), 0.6, 30); }
  for (let a = 0; a <= 4.5; a += st) for (const q of [-0.9, 0.9]) { if (((a * 2.5 + ph * 2) | 0) % 2) continue; const p = H.P3(-hl - 0.4 - a, q * (1 + a * 0.2), 0.04); pt(m, p[0], p[1], p[2], 0, 0, 1, mulc(foam, 0.95 - a * 0.1), 0.5, 30); }
}
// ---------- Winterlager: kieloben auf Böcken, unter Plane (Schnee obendrauf) ----------
function winter(m, v) {
  const d = v & 3, k = (v >> 2) & 3, snow = v & 512, f = FV[d], s = [-f[1], f[0]], tc = TARP[k], hl = k === 2 ? 5.6 : k === 1 ? 4.8 : 5.3, hw = k === 1 ? 3.1 : 2.3;
  const P3 = (l, q, z) => [8 + f[0] * l + s[0] * q, 8 + f[1] * l + s[1] * q, z];
  for (const l of [-hl * 0.6, hl * 0.6]) for (const sg of [-1, 1]) { const a = P3(l, hw * 0.85 * sg, 0), b = P3(l, hw * 0.55 * sg, 1.6); rod(m, a, b, 0.22, WOODD); }
  for (const l of [-hl * 0.6, hl * 0.6]) { const a = P3(l, -hw, 1.6), b = P3(l, hw, 1.6); rod(m, a, b, 0.25, WOODD); }
  const st = 0.4 / (m.K || 1);
  for (let l = -hl - 0.3; l <= hl + 0.3 + 1e-6; l += st) { const u = l / hl, w = hw * Math.sqrt(Math.max(0.05, 1 - Math.pow(Math.abs(u), 2.4))) + 0.25;
    for (let a = 0; a <= Math.PI + 1e-6; a += st / Math.max(1, w)) { const q = Math.cos(a) * w, z = 1.7 + Math.sin(a) * 1.9 * (0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - u * u))), p = P3(l, q, z);
      const rope = Math.abs(((l + 20) % 3.2) - 1.6) < 0.18, top = Math.sin(a) > 0.9;   /* 31-BUG: nur ein Schnee-Streifen am First, die Plane bleibt farbig sichtbar */
      let c = rope ? L('#d8c8a0') : mulc(tc, 0.85 + 0.15 * KORN(l * 2, a * 4, 821)); if (snow && top && hash(Math.floor(l * 3), Math.floor(a * 9), 822) > 0.4) c = SNOW;
      pt(m, p[0], p[1], p[2], s[0] * Math.cos(a), s[1] * Math.cos(a), Math.sin(a) + 0.2, c, snow && top ? 0.35 : 0.12, 20); } }
  // Plane hängt an den Enden etwas herab
  for (const sg of [-1, 1]) for (let q = -hw; q <= hw; q += st) for (let z = 0.4; z <= 1.8; z += st) { const p = P3(sg * (hl + 0.3), q * 0.9, z); pt(m, p[0], p[1], p[2], f[0] * sg, f[1] * sg, 0.1, mulc(tc, 0.78), 0.1); }
}
def('bo_ruder', 1, 1, 36, (m, v) => { if (m.rec) return; ruderboot(m, v); });
def('bo_tret', 1, 1, 36, (m, v) => { if (m.rec) return; tretboot(m, v); });
def('bo_jolle', 1, 1, 44, (m, v) => { if (m.rec) return; jolle(m, v); });
def('bo_dampfer', 2, 2, 44, (m, v) => { if (m.rec) return; dampfer(m, v); });
def('bo_winter', 1, 1, 30, (m, v) => { if (m.rec) return; winter(m, v); });
}

// =====================================================================================================================
// Teil 2: Logik (nur im Spiel)
// =====================================================================================================================
if (typeof document === 'undefined' || !document.body || !root.SIM || !root.G) return;
const T = 16, R = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const S = () => SIM.S;
const MDIR = [0, 1, 3, 2];   // Figuren-Richtung (0 +x, 1 +y, 2 −y, 3 −x) → Modell-Richtung (0 Ost, 1 Süd, 2 West, 3 Nord)
// Liegeplätze relativ zur linken oberen Ecke des Hafens (Modell-Einheiten, 16 je Feld). dir = Bug-Richtung am Steg.
// Ruderboote liegen im geschützten Becken südlich des Querstegs und fahren seitlich hinaus, Tretboot/Jollen mit dem Bug zum See am Quersteg.
const SLOTS = [   /* 31-BUG: Liegeplätze mit Abstand – längs am Hauptsteg (West: Ruderboot, Tretboot; Ost: Ruderboot), Jolle quer im Ostbecken, nichts unter dem Leuchtfeuer */
  { id: 'r1', typ: 'ruder', mod: 'bo_ruder', col: 0, lv: 1, berth: [12, 20], dir: 3, board: [20.6, 20], walk: [[24, 30], [24, 20]], out: [[12, 13], [4, 12], [3, -12]] },
  { id: 'r2', typ: 'ruder', mod: 'bo_ruder', col: 1, lv: 2, berth: [30, 25], dir: 3, board: [25.4, 25], walk: [[24, 30], [24, 25]], out: [[30, 22], [45.8, 22], [45.8, -12]] },
  { id: 't1', typ: 'tret', mod: 'bo_tret', col: 0, lv: 2, berth: [6, 24.5], dir: 3, board: [20.6, 24.5], walk: [[24, 30], [24, 24.5]], out: [[5, 12], [2, -12]] },
  { id: 'j1', typ: 'jolle', mod: 'bo_jolle', col: 0, lv: 3, berth: [40, 16], dir: 2, board: [25.4, 16], walk: [[24, 30], [24, 16]], out: [[45.8, 16], [45.8, -12]] },
  { id: 'j2', typ: 'jolle', mod: 'bo_jolle', col: 1, lv: 4, berth: [9, -4.5], dir: 3, board: [10.5, 5.6], walk: [[24, 30], [24, 5.6]], out: [[9, -16]] },
];
const WINTER = { r1: [22, 49, 1], r2: [30, 47, 1], t1: [6, 60, 0], j1: [41, 59.5, 0], j2: [40, 37, 0] };   /* 31-BUG: Lagerplatz an Land (Mitte, Richtung) – frei sichtbar, nicht hinter Hütte oder Netz-Gestell */
const WK = { ruder: 0, tret: 1, jolle: 2 };
// Dampfer: Liegeplatz westlich vor dem Hafen, feste Runde gegen den Uhrzeigersinn um den See
const DAMPF = { berth: [-8, 1], route: [[-8, 1], [-8, -33], [84, -33], [84, -19], [-8, -19], [-8, 1]] };   // Liegeplatz längs am Westrand vor dem Becken (Bug nach Norden)
const SEASON_H = [[10, 18], [9, 20], [11, 17], null];   // Verleih offen (Frühling, Sommer, Herbst, Winter)
const DEP = [[11, 14], [10, 13, 16, 19], [11, 14], []];   // Abfahrten des Dampfers (volle Stunde), Fahrt 2 Spielstunden
const TRIP_H = 2;

// ---------- Hafen ----------
let HB = null, hbT = -1;
function harbor() {
  const now = performance.now(); if (now - hbT < 500) return HB; hbT = now; HB = null;
  try { const v = window.BESONDER && BESONDER.vis(); if (v) for (const s of v) if (s.id === 'hafen') { HB = { x: s.x, y: s.y, lv: s.lv || 1, ox: s.x * T, oy: s.y * T }; break; } } catch (e) { /* egal */ }
  return HB;
}
const W = (H, p) => [H.ox + p[0], H.oy + p[1]];   // Hafen-Einheiten → Welt (ohne Figuren-Versatz)
const PY = q => [q[0], q[1] + 3];                 // Welt → Figuren-Koordinaten (Füße 3 tiefer)
const isW = (x, y) => SIM.ter(x, y) === SIM.TER.WATER;
const inHarbor = (H, x, y) => x >= H.ox - 2 && x <= H.ox + 50 && y >= H.oy - 2 && y <= H.oy + 34;
const hour = () => S().time * 24, season = () => SIM.season(), raining = () => (S().rainT || 0) > 0;
function dark() { try { return SIM.dayLight ? clamp(1 - SIM.dayLight() * 1.6, 0, 1) : 0; } catch (e) { return 0; } }

// ---------- Bootsverleih ----------
const RES = new Map();   // Platz → Bewohner (vergeben, nicht im Spielstand)
let lastDisp = 0;
function slotsOf(H) { return SLOTS.filter(s => s.lv <= H.lv); }
function infoFor(H, sl) {
  return { slot: sl.id, tile: [H.x + 1, H.y + 3], walk: sl.walk.map(w => PY(W(H, w))).concat([PY(W(H, sl.board))]), pier: PY(W(H, sl.board)), board: PY(W(H, sl.berth)), out: sl.out.map(w => PY(W(H, w))),
    dur: 7 + ((R() * 6) | 0), ok: (x, y) => inHarbor(H, x, y - 3), back: () => {} };
}
function pickPerson(H, id) {
  const P = S().people, c = []; const hx = H.ox + 24, hy = H.oy + 40;
  for (const p of P) { if (!AKT.frei(p) || !AKT.ageOk(p, id) || p.verletzt > 0) continue; if (p.age < 13 && (hour() >= 19 || hour() < 8)) continue; c.push([p, Math.hypot(p.x - hx, p.y - hy) + R() * 160]); }
  if (!c.length) return null; c.sort((a, b) => a[1] - b[1]); return c[(R() * Math.min(5, c.length)) | 0][0];
}
function dispatch(H) {
  const sea = season(), win = SEASON_H[sea], h = hour(); if (!win || raining() || h < win[0] || h >= win[1] - 1) return;
  const used = new Set(); for (const [sid, pid] of RES) { const p = SIM.personById(pid), st = p && AKT.state(p); if (!st || !['ruder', 'tret', 'segeln', 'bootangeln'].includes(st.id)) RES.delete(sid); else used.add(sid); }
  const list = slotsOf(H), max = [0, 1, 2, 3, 3][H.lv], want = Math.max(1, max - (h >= 13 && h < 18 ? 0 : 1) - (sea === 1 ? 0 : 1));   // Hauptzeit nachmittags im Sommer: alle, sonst weniger
  if (used.size >= want) return;
  const free = list.filter(s => !used.has(s.id)); if (!free.length) return; const sl = free[(R() * free.length) | 0];
  const ang = (h < 10 || h >= 15) && R() < 0.45, id = sl.typ === 'tret' ? 'tret' : sl.typ === 'jolle' ? 'segeln' : ang ? 'bootangeln' : 'ruder';
  const p = pickPerson(H, id); if (!p) return;
  if (AKT.boot(p.id, id, infoFor(H, sl))) RES.set(sl.id, p.id);
}

// ---------- Dampfer ----------
let DL = null, dlK = '';
function dampfRoute(H) {   // Wegpunkte in Welt-Koordinaten + Länge; ungültig, wenn die Strecke nicht mehr ganz auf tiefem Wasser liegt (zugeschüttet)
  const k = H.x + ',' + H.y + ',' + (SIM.terVer || 0); if (dlK === k) return DL; dlK = k; DL = null;
  const pts = DAMPF.route.map(p => W(H, p)); let len = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push(l); len += l;
    for (let t = 0; t <= l; t += 3) { const x = a[0] + (b[0] - a[0]) * t / l, y = a[1] + (b[1] - a[1]) * t / l; for (const [dx, dy] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) if (!isW(Math.floor((x + dx) / T), Math.floor((y + dy) / T))) return null; } }
  return DL = { pts, seg, len };
}
function dampfState(H) {   // { x, y, dir, run, mov } – rein aus der Spieluhr (läuft bei jedem Tempo gleich)
  if (H.lv < 4) return null; const rt = dampfRoute(H); if (!rt) return null; const sea = season(), h = hour();
  const berth = W(H, DAMPF.berth), idle = { x: berth[0], y: berth[1], dir: 3, run: 0, mov: 0 };
  if (raining() && !dampf.on) return idle;
  let t0 = null; for (const dh of DEP[sea]) if (h >= dh && h < dh + TRIP_H) t0 = dh; if (t0 == null) { dampf.on = 0; return idle; }
  dampf.on = 1; let q = (h - t0) / TRIP_H * rt.len, i = 0; while (i < rt.seg.length - 1 && q > rt.seg[i]) { q -= rt.seg[i]; i++; }
  const a = rt.pts[i], b = rt.pts[i + 1], k = clamp(q / rt.seg[i], 0, 1), dx = b[0] - a[0], dy = b[1] - a[1];
  return { x: a[0] + dx * k, y: a[1] + dy * k, dir: Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3), run: 1, mov: 1 };
}
const dampf = { on: 0, puff: 0 };

// ---------- Zeichnen (render.js ruft das zweimal je Bild: teil 0 vor den Figuren, teil 1 danach) ----------
let tLast = 0, eis = 0, perfMs = 0, nDraw = 0;
const LIVE = [];   // Boote dieses Bildes (für Tests)
function view(api, wx, wy, big) { const sx = api.OX + wx - wy - api.cx, sy = api.OY + (wx + wy) / 2 - api.cy, m = big ? 70 : 40; return sx > -m && sy > -m && sx < api.VW + m && sy < api.VH + m + 20; }
function put(api, id, v, wx, wy, big, dz, p) {
  const sp = api.A.model(id, v, 0); if (!sp) return; const o = big ? 16 : 8;
  if (dz != null && dz < 0 && p && window.REIHE) { api.spr(sp, Math.round(api.OX + (wx - o) - (wy - o) - sp.ax), Math.round(api.OY + (wx - o + wy - o) / 2 - sp.ay), api.cx, api.cy, wx + wy + 6, { an: p, u: dz === -2 ? 1 : -1 }); nDraw++; return; }   /* 46-REIHE: Rumpf – Figur – Segel gehören zusammen, in jeder Ansicht */
  if (dz != null && dz < 0 && api.lit) { api.lit(sp, Math.round(api.OX + (wx - o) - (wy - o) - sp.ax), Math.round(api.OY + (wx - o + wy - o) / 2 - sp.ay), 1, api.cx, api.cy, wx + wy + 6); nDraw++; return; }   // besetzt: im normalen Bild (wie die Figur darin) – ein feines Modell in der Nahansicht läge sonst über der Person
  api.spr(sp, Math.round(api.OX + (wx - o) - (wy - o) - sp.ax), Math.round(api.OY + (wx - o + wy - o) / 2 - sp.ay), api.cx, api.cy, wx + wy + (dz != null ? dz : big ? 14 : 6)); nDraw++;   // dz: Tiefe (besetzte Rümpfe knapp hinter der Figur, sonst wäre der Rumpf in der Nahansicht vor der Person)
}
const AUFST = [], STEGH = 3;
function zeichne(api, teil) {
  const t0 = performance.now();
  try {
    if (teil === 0) { LIVE.length = 0; nDraw = 0; const s = S(), se = season(); eis = se === 3 ? clamp(((s.snow || 0) - 0.12) / 0.25, 0, 1) : se === 0 ? clamp(((s.snow || 0) - 0.3) / 0.3, 0, 1) : 0;   // See friert mit liegendem Schnee zu (wie Eislaufen), taut im Frühling mit
      const now = performance.now(); if (now - lastDisp > 1500 && !G.paused) { lastDisp = now; const H0 = harbor(); if (H0) try { dispatch(H0); } catch (e) { console.warn('boote', e); } } }
    const H = harbor(), dk = api.dark != null ? api.dark : dark(), night = dk > 0.35 ? 16 : 0, sea = season(), winterL = sea === 3, ph = (SIM.clockT * 2.2) & 1, tk = SIM.clockT;
    // Boote mit Leuten (echte Figuren aus aktivitaet.js)
    const crew = window.AKT && AKT.boote ? AKT.boote() : [], out = new Set();
    if (teil === 0) { for (const p of AUFST) delete p.lift; AUFST.length = 0; if (H) for (const c of crew) if (c.land && inHarbor(H, c.p.x, c.p.y) && isW(Math.floor(c.p.x / T), Math.floor((c.p.y - 3) / T))) { c.p.lift = STEGH; AUFST.push(c.p); } }   /* 74-MASS: steht auf den Planken, nicht bis zur Brust darin */
    for (const c of crew) { if (c.land) continue; if (c.slot) out.add(c.slot); const p = c.p, wx = p.x, wy = p.y - 3; if (!view(api, wx, wy)) continue;
      const sl = c.slot ? SLOTS.find(s => s.id === c.slot) : null, md = MDIR[(p._dir || 0) & 3];
      if (c.id === 'segeln') { const v = md | ((sl ? sl.col : 0) << 2) | 128 | ((Math.floor(tk / 9 + p.id) & 1) << 6); if (teil === 0) put(api, 'bo_jolle', v, wx, wy, 0, -1, p); else if (md <= 1) put(api, 'bo_jolle', v | 256, wx, wy, 0, -2, p); LIVE.push({ k: 'jolle', pid: p.id, x: wx, y: wy }); continue; }
      if (teil !== 0) continue;
      if (c.id === 'tret') put(api, 'bo_tret', md | ((sl ? sl.col : p.id & 3) << 2) | 128 | ((c.moving ? ph : 0) << 6), wx, wy, 0, -1, p);
      else put(api, 'bo_ruder', md | ((sl ? sl.col : 3) << 2) | 128, wx, wy, 0, -1, p);
      LIVE.push({ k: c.id, pid: p.id, x: wx, y: wy });
    }
    if (H) {
      // vertäute Boote / Winterlager
      for (const sl of slotsOf(H)) { if (out.has(sl.id)) continue;
        if (winterL) { if (teil !== 0) continue; const w = WINTER[sl.id], q = W(H, w); if (!view(api, q[0], q[1])) continue; put(api, 'bo_winter', w[2] | (WK[sl.typ] << 2) | ((S().snow || 0) >= 0.2 ? 512 : 0), q[0], q[1]); LIVE.push({ k: 'winter', slot: sl.id, x: q[0], y: q[1] }); continue; }
        const q = W(H, sl.berth); if (!isW(Math.floor(q[0] / T), Math.floor(q[1] / T)) || !view(api, q[0], q[1])) continue;
        if (teil === 0) put(api, sl.mod, sl.dir | (sl.col << 2) | night, q[0], q[1]);
        if (teil === 0) LIVE.push({ k: 'liegt', slot: sl.id, x: q[0], y: q[1] });
      }
      // Ausflugsdampfer
      if (!winterL && teil === 0) { const d = dampfState(H); if (d && view(api, d.x, d.y, 1) && isW(Math.floor(d.x / T), Math.floor(d.y / T))) { put(api, 'bo_dampfer', d.dir | night | (d.run ? 128 : 0) | (d.mov ? 32 : 0) | (ph << 6), d.x, d.y, 1); LIVE.push({ k: 'dampfer', x: d.x, y: d.y, run: d.run });
        if (d.run && !G.paused && SIM.addP) { const dt = tk - (dampf.lt || tk); dampf.lt = tk; dampf.puff -= dt; if (dampf.puff <= 0) { dampf.puff = 0.35; const f = [[1, 0], [0, 1], [-1, 0], [0, -1]][d.dir]; SIM.addP('dust', d.x + f[0] * 7.4, d.y + f[1] * 7.4 + 3, { z: 12.5, vz: 5 + R() * 2, vx: -f[0] * 3 + (R() - 0.5) * 2, vy: -f[1] * 3 + (R() - 0.5) * 2, life: 1.6 + R() * 0.8, col: 'w' }); } } } }
    }
  } catch (e) { if (!zeichne._w) { zeichne._w = 1; console.warn('boote', e); } }
  perfMs = perfMs * 0.95 + (performance.now() - t0) * 0.05;
}

// ---------- Test-Hilfen ----------
function testStufe(n) {   // Hafen sofort auf Stufe n (1–4) setzen (nur Test)
  const s = S(); s.flags = s.flags || {}; const st = s.flags.besonder = s.flags.besonder || {}, r = st.hafen; if (!r) return false; r.f = 1; r.lv = clamp(n | 0, 1, 4);
  try { const o = BESONDER.obj.hafen; if (o) { o.kind = 'bs_hafen' + r.lv; window.VIEW && VIEW.changed('o', o); } } catch (e) { console.warn(e); } hbT = -1; return true;
}
window.BOOTE = { zeichne, get da() { return !!harbor(); }, get eisQ() { return eis; }, get live() { return LIVE.slice(); }, get perf() { return { ms: +perfMs.toFixed(3), n: nDraw }; }, SLOTS, harbor: () => (hbT = -1, harbor()), testStufe, dispatch: () => { const H = harbor(); if (H) dispatch(H); return [...RES]; }, get res() { return [...RES]; }, dampfState: () => { const H = harbor(); return H ? dampfState(H) : null; } };
})();
