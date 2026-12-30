// Fogwick – 32-WEG: Straßen- und Wege-Arten (Grafik). Boden wird wie alle Wege einmal in den Boden gebacken (Licht, Nacht, Nebel und HD kommen aus dem Boden-Bild).
// Lädt nach art-strassen.js (umhüllt WART.ground noch einmal) und im Bau-Thread (nur die Modelle: Allee-Bäumchen, Promenaden-Laterne).
// Daten-Tabelle W32ARTEN (Kosten, Tempo, Wirkung, Namen) liegt hier, damit Logik (wege32.js) und Grafik dieselben Werte lesen.
// Kennzahlen der Arten sind fest (werden gespeichert) – nie umnummerieren, nur anhängen.
(() => {
'use strict';
const A = self.WART, K = A && A.K2; if (!K) { console.warn('art-wege32: WART.K2 fehlt'); return; }
const { def, P, C, E, lin, mulc, mixc, hash, fbm } = K, clamp = A.clamp || ((v, a, b) => v < a ? a : v > b ? b : v);

// ---------- Arten ----------
// fahr 1 = Fahrstraße (Gelände Straße: Autos, Bus, Lieferwagen, Kreuzungen) · 0 = Fußweg (Gelände Feldweg, nur Leute)
// hw = halbe Wegbreite (Fußwege, Einheiten; Feld = 16) · tempo = Autos (1 = Asphalt) · fuss = Weg-Kosten für Fußgänger (kleiner = lieber, 1 = wie Feldweg)
// P = Schönheit/Anziehung, L = Lärm (negativ = leiser) – kleine Werte, Radius 1 Feld
const ARTEN = [
  { id: 'asphalt', code: 0, fahr: 1, cost: 8, tempo: 1, fuss: 0.62, P: 0, L: 0, basis: 'road_street', de: ['Asphalt', 'Zwei Spuren mit Gehsteig. Schnell, Kreuzungen wachsen mit dem Verkehr.'], en: ['Asphalt', 'Two lanes with sidewalk. Fast; intersections grow with traffic.'] },
  { id: 'feldweg', code: 0, fahr: 0, cost: 2, tempo: 0.45, fuss: 1, P: 0, L: 0, basis: 'road_dirt', de: ['Feldweg', 'Billige Zufahrt. Autos fahren nur langsam bis vor die Tür.'], en: ['Dirt path', 'Cheap driveway. Cars only crawl up to the door.'] },
  { id: 'flicken', code: 1, fahr: 1, cost: 5, tempo: 0.85, fuss: 0.66, P: -0.08, L: 0.05, de: ['Alte Landstraße', 'Geflickter Asphalt, Gras in den Fugen. Billig, etwas holprig.'], en: ['Old county road', 'Patched blacktop, grass in the cracks. Cheap, a bit bumpy.'] },
  { id: 'haupt', code: 2, fahr: 1, cost: 15, tempo: 1.15, fuss: 0.58, P: 0.15, L: 0.12, de: ['Hauptstraße', 'Frischer Asphalt, doppelte gelbe Linie, Klinker-Gehsteig. Am schnellsten.'], en: ['Main Street', 'Fresh blacktop, double yellow line, brick sidewalk. The fastest.'] },
  { id: 'kopf', code: 3, fahr: 1, cost: 16, tempo: 0.6, fuss: 0.6, P: 0.32, L: 0.15, de: ['Kopfsteinpflaster', 'Granit-Pflaster wie in der Altstadt. Schön, aber es rumpelt.'], en: ['Cobblestone', 'Granite setts like an old town. Pretty, but it rattles.'] },
  { id: 'pflaster', code: 4, fahr: 1, cost: 12, tempo: 0.7, fuss: 0.55, P: 0.22, L: -0.06, de: ['Pflasterstraße', 'Graues Pflaster mit roten Bändern, ohne Bordstein. Autos fahren gemächlich.'], en: ['Paver street', 'Grey pavers with red bands, no curb. Cars take it slow.'] },
  { id: 'ziegel', code: 5, fahr: 1, cost: 18, tempo: 0.7, fuss: 0.58, P: 0.36, L: 0.06, de: ['Ziegelstraße', 'Rote Klinker im Fischgrät-Verband, wie früher in der Stadtmitte.'], en: ['Brick street', 'Red brick in herringbone, like the old town centre.'] },
  { id: 'schotter', code: 6, fahr: 1, cost: 4, tempo: 0.55, fuss: 0.8, P: -0.04, L: -0.05, de: ['Schotterstraße', 'Festgefahrener Schotter mit Grasrand. Billig und langsam.'], en: ['Gravel road', 'Packed gravel with grass shoulders. Cheap and slow.'] },
  { id: 'beton', code: 7, fahr: 1, cost: 7, tempo: 0.9, fuss: 0.7, P: -0.1, L: 0.08, de: ['Betonplatten', 'Alte Platten mit Teerfugen. Hält ewig, klackert ein wenig.'], en: ['Concrete slabs', 'Old slabs with tar joints. Lasts forever, clacks a little.'] },
  { id: 'allee', code: 8, fahr: 1, cost: 22, tempo: 1, fuss: 0.55, P: 0.45, L: -0.15, de: ['Allee', 'Asphalt mit Grünstreifen und jungen Bäumen. Leiser und schöner.'], en: ['Tree-lined avenue', 'Blacktop with a grass strip and young trees. Quieter and prettier.'] },
  { id: 'kies', code: 9, fahr: 0, hw: 3.6, cost: 4, fuss: 0.8, P: 0.15, L: -0.05, de: ['Kiesweg', 'Heller Kies mit Holzkante. Knirscht unter den Schuhen.'], en: ['Gravel walk', 'Light pea gravel with a timber edge. Crunches underfoot.'] },
  { id: 'wald', code: 10, fahr: 0, hw: 3.2, cost: 3, fuss: 0.86, P: 0.2, L: -0.05, de: ['Waldweg', 'Weiche Erde mit Nadeln, Wurzeln und Zapfen.'], en: ['Forest trail', 'Soft earth with needles, roots and cones.'] },
  { id: 'sand', code: 11, fahr: 0, hw: 3.4, cost: 3, fuss: 0.92, P: 0.1, L: 0, de: ['Sandweg', 'Heller Sand mit Fußspuren und Grasbüscheln.'], en: ['Sandy path', 'Pale sand with footprints and tufts of grass.'] },
  { id: 'tritt', code: 12, fahr: 0, hw: 2.4, cost: 5, fuss: 0.95, P: 0.22, L: -0.04, de: ['Trittsteine', 'Flache Steine im Rasen. Der Rasen bleibt.'], en: ['Stepping stones', 'Flat stones in the lawn. The lawn stays.'] },
  { id: 'platten', code: 13, fahr: 0, hw: 3, cost: 6, fuss: 0.72, P: 0.1, L: 0, de: ['Plattenweg', 'Waschbeton-Platten, ganz in 80er-Manier.'], en: ['Slab walk', 'Exposed-aggregate slabs, pure eighties.'] },
  { id: 'garten', code: 14, fahr: 0, hw: 3, cost: 8, fuss: 0.8, P: 0.32, L: -0.04, de: ['Gartenweg', 'Roter Splitt mit Ziegelkante, Blumen am Rand.'], en: ['Garden path', 'Red chippings with a brick edge, flowers alongside.'] },
  { id: 'bohlen', code: 15, fahr: 0, hw: 3, cost: 9, fuss: 0.75, P: 0.26, L: 0, de: ['Bohlenweg', 'Holzbohlen auf Balken, leicht über dem Gras.'], en: ['Boardwalk', 'Wooden planks on beams, raised above the grass.'] },
  { id: 'promenade', code: 16, fahr: 0, hw: 6, cost: 22, fuss: 0.55, P: 0.5, L: 0.04, de: ['Promenade', 'Breiter Klinker mit Granitbändern und Laternen. Zum Flanieren.'], en: ['Promenade', 'Wide brick with granite bands and lamps. Made for strolling.'] },
  { id: 'fussg', code: 17, fahr: 0, hw: 7.6, cost: 14, fuss: 0.56, P: 0.36, L: -0.08, de: ['Fußgängerzone', 'Graues und rotes Pflaster im Muster, ganz ohne Autos.'], en: ['Pedestrian zone', 'Grey and red pavers in a pattern, car-free.'] },
  { id: 'trampel', code: 18, fahr: 0, hw: 2.4, cost: 1, fuss: 0.95, P: 0, L: 0, de: ['Trampelpfad', 'Schmaler, ausgetretener Pfad durchs Gras. Fast umsonst.'], en: ['Footpath', 'A narrow worn track through the grass. Almost free.'] },
  { id: 'rinde', code: 19, fahr: 0, hw: 3, cost: 4, fuss: 0.85, P: 0.16, L: -0.1, de: ['Rindenmulch', 'Weicher Pfad aus Rindenstücken, wie im Kurpark.'], en: ['Bark mulch', 'A soft trail of bark chips, like in a spa park.'] },
];
const BYC = []; for (const a of ARTEN) if (a.code) BYC[a.code] = a;
self.W32ARTEN = { ARTEN, BYC };

// ---------- Werkzeug ----------
const ASP0 = 3, ASP1 = 13, LINIE = lin('#e8e2c8'), GELB = lin('#e2b43a');
const H = (x, y, s) => hash(Math.floor(x), Math.floor(y), s);
const dSeg = (px, py, ax, ay, bx, by) => { const vx = bx - ax, vy = by - ay, t = clamp(((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy), 0, 1); return Math.hypot(px - ax - vx * t, py - ay - vy * t); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
const O = { c: [0, 0, 0], h: 0, sp: 0.05, sh: 8, wet: 0, kind: 1 };
const set = (c, h, sp, sh) => { O.c = c; O.h = h; O.sp = sp; O.sh = sh; O.wet = 0; O.kind = 1; return O; };
const pud = (X, Y, k0, o) => { const p = fbm(X * 0.05 + 3, Y * 0.07, 211, 3); if (p > k0) { const k = clamp((p - k0) * 7, 0, 1); o.wet = k; o.c = mulc(o.c, 1 - 0.42 * k); o.sp = 0.25 + k * 0.8; o.sh = 20 + k * 100; if (k > 0.5) o.h = Math.min(o.h, 0); } return o; };
// Voronoi-Steine: [Kantenabstand, Stein-Kennung]
function vor(X, Y, cell, seed) { const gx = Math.floor(X / cell), gy = Math.floor(Y / cell); let d1 = 1e9, d2 = 1e9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = (gx + i + 0.15 + hash(gx + i, gy + j, seed) * 0.7) * cell, cy = (gy + j + 0.15 + hash(gx + i, gy + j, seed + 1) * 0.7) * cell, d = (X - cx) ** 2 + (Y - cy) ** 2; if (d < d1) { d2 = d1; d1 = d; id = hash(gx + i, gy + j, seed + 2); } else if (d < d2) d2 = d; }
  VR[0] = Math.sqrt(d2) - Math.sqrt(d1); VR[1] = id; return VR; }
const VR = [0, 0];
// Reihen-Steine (Läuferverband): a = entlang der Reihe, b = quer; Steinlänge L, Reihenbreite B → [Rand-Abstand, Kennung]
function bond(a, b, L, B, seed) { const r = Math.floor(b / B), off = (r & 1) ? L / 2 : 0, k = Math.floor((a + off) / L), fa = (a + off) - k * L, fb = b - r * B;
  BR[0] = Math.min(fa, L - fa, fb, B - fb); BR[1] = hash(k, r, seed); return BR; }
const BR = [0, 0];
// Fischgrät (Zickzack-Streifen): Streifen quer zu a, Klinker schräg → [Rand-Abstand, Kennung]
function fisch(a, b, seed) { const SW = 2.4, s = Math.floor(a / SW), fa = a - s * SW, q = b + ((s & 1) ? fa : SW - fa), L = 1.2, k = Math.floor(q / L), fq = q - k * L;
  FR[0] = Math.min(fa * 0.7, (SW - fa) * 0.7, fq, L - fq) ; FR[1] = hash(k, s, seed); return FR; }
const FR = [0, 0];

// ---------- Fahrstraßen: Fahrbahn + Rand je Art ----------
const S36 = window.WART.STR36, W36 = { '#56575b': '#5a5651', '#47484c': '#4b4844', '#36373c': '#383634', '#2e2f34': '#302e2c', '#2e2f35': '#34312f', '#26272c': '#2c2a28', '#44464c': '#4b4844', '#3a3c42': '#43403c' };   /* 36-GRAFIK: warme Töne wie die neue Straße */
const ASPH = (X, Y, a, b, d) => S36 && S36.an() ? mulc(mixc(lin(W36[a] || a), lin(W36[b] || b), fbm(X * 0.06 + 2, Y * 0.06, 604, 2)), 0.975 + hash(Math.floor(X * 2), Math.floor(Y * 2), 605) * d * 0.35) /* 36-GRAFIK */ : mulc(mixc(lin(a), lin(b), fbm(X * 0.3, Y * 0.3, 604, 2)), 0.9 + hash(Math.floor(X * 2), Math.floor(Y * 2), 605) * d);
const FB = {   // Fahrbahn: (X, Y, lx, ly, sx, sy, ax) → O; ax = Richtung (0 entlang X, 1 entlang Y, 2 Kreuzung/Kurve)
  flicken(X, Y) { let c = ASPH(X, Y, '#56575b', '#47484c', 0.16); const cx = Math.floor(X / 9), cy = Math.floor(Y / 9), pt = hash(cx, cy, 9101), fx = X - cx * 9, fy = Y - cy * 9, x0 = 0.5 + hash(cx, cy, 9104) * 3, x1 = x0 + 2.5 + hash(cx, cy, 9105) * 4, y0 = 0.5 + hash(cx, cy, 9106) * 3, y1 = y0 + 2 + hash(cx, cy, 9107) * 4.5;
    if (pt > 0.5 && fx > x0 && fx < x1 && fy > y0 && fy < y1) c = mulc(ASPH(X, Y, '#36373c', '#2e2f34', 0.08), (fx < x0 + 0.5 || fx > x1 - 0.5 || fy < y0 + 0.5 || fy > y1 - 0.5) ? 0.78 : 1);   // Flicken (frischer Teer, dunkler Rand)
    const cr = Math.abs(fbm(X * 0.22, Y * 0.22, 9102, 3) - 0.5); if (cr < 0.012) c = mulc(c, 0.6); else if (cr < 0.02 && H(X * 2, Y * 2, 9103) > 0.6) c = mixc(c, C.g2, 0.5);   // Risse, Gras darin
    return pud(X, Y, 0.66, set(c, 0, 0.1, 14)); },
  haupt(X, Y) { const c = ASPH(X, Y, '#2e2f35', '#26272c', 0.12); return set(fbm(X * 0.6, Y * 0.6, 9111, 2) > 0.7 ? mulc(c, 1.12) : c, 0, 0.16, 20); },
  kopf(X, Y, lx, ly, sx, sy, ax) { const a0 = ax === 1 ? Y : X, b = ax === 1 ? X : Y, fb = ((b % 8) + 8) % 8 - 4, a = a0 + 2.2 * (1 - fb * fb / 16), r = bond(b, a, 2.2, 1.9, 9121), e = r[0], id = r[1];   // Bogenpflaster: Reihen in flachen Bögen
    if (e < 0.24) return set(mixc(lin('#56524a'), C.moss, H(X * 2, Y * 2, 9122) > 0.85 ? 0.6 : 0.08), -0.4, 0.04, 6);
    const c = mulc(mixc(C.st[(id * 6) | 0], lin('#a49f95'), 0.45 + hash(Math.floor(id * 97), 3, 9124) * 0.25), 0.9 + hash(Math.floor(X * 2), Math.floor(Y * 2), 9123) * 0.12 + Math.min(0.16, e * 0.2)); const o = set(c, Math.min(0.9, e * 0.9), 0.14, 14); return pud(X, Y, 0.68, o); },
  pflaster(X, Y, lx, ly, sx, sy, ax) { const a = ax === 1 ? Y : X, b = ax === 1 ? X : Y, r = bond(b, a, 3, 1.5, 9131), q = ax === 2 ? 99 : Math.abs((ax === 1 ? lx : ly) - 8);
    if (r[0] < 0.22) return set(lin('#76726a'), -0.1, 0.04, 6); const rot = q > 4.2 && q < 5.2 || (ax !== 2 && Math.abs(((ax === 1 ? Y : X) % 32) - 16) < 1.1);   // rote Bänder an den Rändern + Querbänder
    return set(mulc(rot ? lin('#8f4236') : lin('#8e8c86'), 0.9 + r[1] * 0.14 + hash(Math.floor(X * 2), Math.floor(Y * 2), 9132) * 0.06), 0.1, 0.08, 10); },
  ziegel(X, Y) { const r = fisch(X, Y, 9141); if (r[0] < 0.14) return set(lin('#64483a'), -0.2, 0.04, 6);
    const c = mulc(r[1] > 0.66 ? lin('#9a4430') : r[1] > 0.33 ? lin('#86392a') : lin('#a5523a'), 0.9 + hash(Math.floor(X * 2), Math.floor(Y * 2), 9142) * 0.14); return pud(X, Y, 0.7, set(c, 0.2, 0.1, 12)); },
  schotter(X, Y, lx, ly, sx, sy, ax) { const n2 = fbm(X * 0.2, Y * 0.2, 9151, 3); let c = mulc(mixc(lin('#8c8476'), lin('#76705f'), n2), 0.86 + hash(sx, sy, 9152) * 0.2);
    const q = ax === 2 ? 99 : Math.abs((ax === 1 ? lx : ly) - 8); if (Math.abs(q - 2.6) < 1) c = mulc(c, 0.84);   // Fahrspuren
    const ph = H(X / 1.4, Y / 1.4, 9153); if (ph < 0.18) { const cx = (Math.floor(X / 1.4) + 0.5) * 1.4, cy = (Math.floor(Y / 1.4) + 0.5) * 1.4, d = (X - cx) ** 2 + (Y - cy) ** 2; if (d < 0.35) c = mulc(C.peb[(ph * 17 | 0) % 3], 0.95 + ph); }
    return pud(X, Y, 0.62, set(c, n2 * 0.4, 0.06, 8)); },
  beton(X, Y, lx, ly, sx, sy, ax) { const a = ax === 1 ? Y : X, b = ax === 1 ? X : Y, fa = ((a % 8) + 8) % 8, fb = ((b - 8) % 5 + 5) % 5;
    if (fa < 0.6 || (ax !== 2 && Math.abs((ax === 1 ? lx : ly) - 8) < 0.35)) return set(mixc(lin('#3a3632'), lin('#8d8b84'), 0.25), -0.1, 0.2, 20);   // Teerfuge quer und Mittelfuge
    let c = mulc(mixc(lin('#a19f98'), lin('#8d8b84'), fbm(X * 0.15, Y * 0.15, 9161, 2)), 0.92 + hash(Math.floor(a / 8), Math.floor(b / 5), 9162) * 0.12 + hash(Math.floor(X * 2), Math.floor(Y * 2), 9163) * 0.06);
    if (fbm(X * 0.4, Y * 0.4, 9164, 2) > 0.72) c = mulc(c, 0.86); if (fb < 0.2 && H(a, b, 9165) > 0.7) c = mulc(c, 0.75);   // Flecken, Haarrisse
    return pud(X, Y, 0.7, set(c, 0, 0.07, 10)); },
  allee(X, Y) { return pud(X, Y, 0.7, set(ASPH(X, Y, '#44464c', '#3a3c42', 0.18), 0, 0.12, 16)); },
};
// Rand (außerhalb der Fahrbahn): dK = Abstand zum Bordstein, rd = Abstand zum Feldrand (quer), ax wie oben
function gehsteig(X, Y, sx, sy, dK, rissig) { const e = (X % 4) < 0.5 || (Y % 4) < 0.5, n = hash(Math.floor(X / 4), Math.floor(Y / 4), 601);
  const n36 = S36 && S36.an(); let c = n36 ? mulc(mixc(S36.geh, S36.geh2, n), e ? 0.84 : 0.975 + hash(sx, sy, 602) * 0.05) /* 36-GRAFIK */ : mulc(mixc(P.beton, P.cremeD, n * 0.5), (e ? 0.8 : 0.94 + hash(sx, sy, 602) * 0.1)); let h = 1.1;
  if (rissig) { if (e && H(X * 2, Y * 2, 9171) > 0.55) c = mixc(c, C.g2, 0.7); if (n > 0.86) c = mulc(c, 0.82); if (Math.abs(fbm(X * 0.3, Y * 0.3, 9172, 2) - 0.5) < 0.015) c = mulc(c, 0.7); }
  if (dK < 0.55) { c = n36 ? mulc(S36.rand, 0.96 + hash(Math.floor(X / 4), Math.floor(Y / 4), 603) * 0.1) : mulc(P.stein, 1.02 + hash(Math.floor(X / 2), Math.floor(Y / 2), 603) * 0.1); h = 1.3; } return set(c, h, 0.08, 10); }
const RAND = {
  flicken(X, Y, sx, sy, dK) { return gehsteig(X, Y, sx, sy, dK, 1); },
  haupt(X, Y, sx, sy, dK) { if (dK < 0.6) return set(mulc(lin('#b9b6ae'), 1 + hash(Math.floor(X / 2), Math.floor(Y / 2), 9181) * 0.08), 1.3, 0.12, 14);
    const r = bond(X, Y, 2.5, 1.25, 9182); if (r[0] < 0.12) return set(lin('#6e4a3a'), 1.02, 0.04, 6); return set(mulc(r[1] > 0.66 ? lin('#9a4632') : r[1] > 0.33 ? lin('#a5503a') : lin('#8e4030'), 0.92 + hash(Math.floor(X * 2), Math.floor(Y * 2), 9183) * 0.08), 1.12, 0.08, 10); },
  kopf(X, Y, sx, sy, dK) { if (dK < 1.6) { const r = bond(X + Y, dK, 1.6, 0.8, 9191); return set(mulc(C.st[(r[1] * 6) | 0], r[0] < 0.14 ? 0.55 : 1.05), r[0] < 0.14 ? 0.4 : 0.6, 0.12, 12); }   // Rinne aus zwei Reihen größerer Steine
    const e = (X % 5) < 0.4 || (Y % 5) < 0.4; return set(mulc(lin('#a9a59c'), e ? 0.72 : 0.94 + hash(Math.floor(X / 5), Math.floor(Y / 5), 9192) * 0.1 + hash(sx, sy, 9193) * 0.05), 1.1, 0.1, 12); },
  pflaster(X, Y, sx, sy, dK) { const r = bond(X, Y, 3, 1.5, 9201); if (dK < 0.5) return set(mulc(P.stein, 1.05), 0.4, 0.1, 12); if (r[0] < 0.2) return set(lin('#6e5048'), 0.3, 0.04, 6);
    return set(mulc(lin('#9a4c3c'), 0.9 + r[1] * 0.14), 0.4, 0.08, 10); },
  ziegel(X, Y, sx, sy, dK) { return gehsteig(X, Y, sx, sy, dK, 0); },
  allee(X, Y, sx, sy, dK, g0f, ox, oy) { if (dK < 0.55) return set(mulc(P.stein, 1.02 + hash(Math.floor(X / 2), Math.floor(Y / 2), 603) * 0.1), 1.3, 0.08, 10);
    const gr = g0f(); const q = Math.max(Math.abs(ox), Math.abs(oy)); if (q < 1.6) { const k = (Math.floor(X * 2) + Math.floor(Y * 2)) & 1; return set(q < 1.25 ? mulc(lin('#2a2c30'), k ? 0.9 : 1.15) : lin('#52504a'), 0.6, 0.4, 30); }   // Baumscheibe mit Gitter
    return gr; },
};
const SCHULTER = { schotter: 1, beton: 1 };   // ohne Gehsteig: Rand ist Wiese (beton: mit Kies-Bankett)

// Feld-Infos (Nachbarn) – Kennzahlen: 3 Feldweg, 4 Straße, 5 Zebra, 6 Brücke, 7 Steg
let CT = null, PROBE = null;
const artAt = (i, j) => PROBE ? PROBE(i, j) : (self.WEGE32 ? self.WEGE32.at(i, j) : 0);
const fussArt = (i, j) => { const c = artAt(i, j); return c && BYC[c] && !BYC[c].fahr; };
const T0 = (i, j) => { const q = CT(i, j); return q === 3 && fussArt(i, j) ? 0 : q; };   // Fußweg-Arten zählen für den alten Boden als Wiese (kein Erd-Rand)
const T1 = (i, j) => CT(i, j);
let WI = -1, WJ = -1; const TW = (i, j) => i === WI && j === WJ ? 0 : T0(i, j);   // Wiese unter einem Fahrstraßen-Feld (Bankett, Grünstreifen)   // im Feldweg-Feld: alles wie bisher (Erde läuft bis an den Rand)
/* 44-WEGE: Wer schließt an wen an? (nur Aussehen – Laufwege und Verkehr rechnen unverändert)
   Gleiche Art: immer verbunden (nebeneinander = geschlossene Fläche). Verschiedene Arten: nur, wenn eine von beiden dort ENDET (Ende trifft Seite oder Ende trifft Ende).
   Seite an Seite = gerade Kante bis zum Feldrand, kein Stummel. Richtungen: 0 Ost, 1 Süd, 2 West, 3 Nord. */
const DX4 = [1, 0, -1, 0], DY4 = [0, 1, 0, -1], ECKE = [[1, 1], [-1, 1], [-1, -1], [1, -1]];   // Ecke e liegt zwischen Richtung e und e + 1
const artK = (i, j) => { const q = CT(i, j); if (q === 4) { const c = artAt(i, j); return c && BYC[c] && BYC[c].fahr ? c : 100; } if (q === 3) { const c = artAt(i, j); return c && BYC[c] && !BYC[c].fahr ? c : 101; } return q === 5 ? 100 : q === 6 ? 102 : q === 7 ? 103 : 0; };
const wiesig = k => k === 12 || k === 18, istStrK = k => k === 100 || k === 102 || !!(BYC[k] && BYC[k].fahr);   // Trittsteine und Trampelpfad: der Rasen bleibt
function endet(i, j, d) { const k = artK(i, j), dx = DX4[d], dy = DY4[d]; let n = 0, br = 1; while (n < 4 && artK(i - dx * (n + 1), j - dy * (n + 1)) === k) n++;
  for (const s of [1, -1]) for (let w = 1; w <= 3; w++) { const x = i + dy * s * w, y = j + dx * s * w; if (artK(x, y) !== k) break; if (artK(x - dx, y - dy) !== k) return false; br++; }
  return n + 1 > br || (n === 0 && br === 1); }
function anschluss(i, j, d) { const a = artK(i, j), x = i + DX4[d], y = j + DY4[d], b = artK(x, y); return !a || !b ? 0 : a === b ? 1 : endet(i, j, d) || endet(x, y, (d + 2) & 3) ? 1 : 0; }
// Feld-Info: li = Anschlüsse, se = Seiten (0 Wiese, 1 Anschluss, 2 fremder Weg daneben), ec = Ecken gefüllt, ef = Ecke stößt an fremde Art, linie = einfacher Weg wie bisher
let LI = -1, LJ = -1, LX = null, IM = new Map(), IST = '', ITV = -1, IWV = -1, ITE = null; const SIGS = new Map();
function rechne(i, j) { const k = artK(i, j), li = [0, 0, 0, 0], se = [0, 0, 0, 0], nk = [0, 0, 0, 0], ec = [0, 0, 0, 0], ef = [0, 0, 0, 0]; let linie = true;
  for (let d = 0; d < 4; d++) { const b = nk[d] = artK(i + DX4[d], j + DY4[d]); li[d] = anschluss(i, j, d); se[d] = li[d] ? 1 : b && b < 102 && !wiesig(b) && !wiesig(k) ? 2 : 0; if (se[d] === 2) linie = false; }
  for (let e = 0; e < 4; e++) { const dk = artK(i + ECKE[e][0], j + ECKE[e][1]), f = (e + 1) & 3; if (se[e] && se[f] && dk && dk < 102 && (dk === k || (!wiesig(dk) && !wiesig(k)))) { ec[e] = 1; linie = false; if (dk !== k && nk[e] === k && nk[f] === k) ef[e] = 1; } }
  let rx = 1, ry = 1; for (const s of [1, -1]) { for (let n = 1; n < 6 && artK(i + s * n, j) === k; n++) rx++; for (let n = 1; n < 6 && artK(i, j + s * n) === k; n++) ry++; }
  const innen = [0, 1, 2, 3].filter(d => se[d] === 1); let ring = -1; if (innen.length === 2) for (let e = 0; e < 4; e++) if (se[e] === 1 && se[(e + 1) & 3] === 1 && ec[e] && !se[(e + 2) & 3] && !se[(e + 3) & 3]) ring = e;
  const breit = (ry > rx ? nk[0] === k || nk[2] === k : nk[1] === k || nk[3] === k), I = { k, li, se, nk, ec, ef, linie, ax: ry > rx ? 1 : 0, ring, breit };
  I.rein = [0, 1, 2, 3].every(d => { const dk = artK(i + ECKE[d][0], j + ECKE[d][1]); return (!nk[d] || li[d]) && (!dk || dk === k); });   // nur gleiche oder angeschlossene Wege ringsum: Boden rechnet wie immer, ohne Umweg
  I.sig = [k, ...li, ...se, ...ec, ...ef, I.ax, breit ? 1 : 0].join(','); return I; }
function info(i, j) { if (PROBE) return rechne(i, j); const tv = self.SIM ? SIM.terVer : 0, wv = self.WEGE32 ? WEGE32.ver : 0; if (tv !== ITV || wv !== IWV || ITE !== CT) { IM.clear(); LX = null; ITV = tv; IWV = wv; ITE = CT; }
  if (LX && i === LI && j === LJ) return LX; const q = j * 4096 + i; let I = IM.get(q); if (!I) { I = rechne(i, j); IM.set(q, I); SIGS.set(q, I.sig); } LI = i; LJ = j; return LX = I; }
const echt = (f, terr) => { const alt = CT; CT = terr; try { return f(); } finally { CT = alt; } };
// Nach einer Änderung bei (x, y): welche weiteren Felder (weiter weg als 1) sehen jetzt anders aus als zuletzt gebacken?
function anders44(terr, x, y) { return echt(() => { const out = []; for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { if (Math.abs(i) <= 1 && Math.abs(j) <= 1) continue; const q = (y + j) * 4096 + x + i, a = SIGS.get(q); if (a !== undefined && x + i >= 0 && y + j >= 0 && artK(x + i, y + j) && rechne(x + i, y + j).sig !== a) out.push([x + i, y + j]); } return out; }, terr); }
// Gelände, wie es dieses eine Feld sieht: nicht angeschlossene Nachbarwege zählen nicht als Weg
let MI = 0, MJ = 0, MF = null, MT0 = null, MOFF = 0;
const MT = (i, j) => { const q = MT0(i, j), di = i - MI, dj = j - MJ; if (q < 3 || (!di && !dj) || Math.abs(di) > 1 || Math.abs(dj) > 1) return q;
  if (!di || !dj) return MF.li[di === 1 ? 0 : dj === 1 ? 1 : di === -1 ? 2 : 3] ? q : MOFF; const a = CT; CT = MT0; const k = artK(i, j); CT = a; return k === MF.k ? q : MOFF; };
const isF = q => q === 4 || q === 5 || q === 6, isWeg = q => q >= 3 && q <= 7;

// Zebrastreifen an Kreuzungs-Armen (wie art-strassen.js)
function zebra(X, Y, sx, sy, ti, tj, lx, ly, o) { const VK = self.VERKEHR; if (!VK || !VK.zebraArm) return false; const zb = VK.zebraArm(ti, tj); if (!zb) return false; let a, q;
  if (zb & 1) { a = 16 - lx; q = ly; } else if (zb & 4) { a = lx; q = ly; } else if (zb & 2) { a = 16 - ly; q = lx; } else { a = ly; q = lx; }
  if (!(a >= 1 && a < 7 && q >= 3 && q < 13)) return false; const streifen = (Math.floor((q - 3) / 1.667) % 2) === 0, spur = Math.abs(q - 5.5) < 1 || Math.abs(q - 10.5) < 1, w = fbm(X * 0.55, Y * 0.55, 941, 2);
  if (streifen) { if (w > (spur ? 0.4 : 0.22)) { o.c = mulc(LINIE, 0.84 + hash(sx, sy, 607) * 0.12); o.h = Math.max(o.h, 0.1); o.sp = 0.2; } else o.c = mixc(o.c, LINIE, 0.22); }
  return true; }

function fahrT(X, Y, sx, sy, terr, ti, tj, t, a, I) {
  const lx = X - ti * 16, ly = Y - tj * 16, qE = terr(ti + 1, tj), qW = terr(ti - 1, tj), qS = terr(ti, tj + 1), qN = terr(ti, tj - 1);
  const nE = isF(qE), nW = isF(qW), nS = isF(qS), nN = isF(qN), cnt = nE + nW + nS + nN;
  const inX = lx >= ASP0 && lx < ASP1, inY = ly >= ASP0 && ly < ASP1;
  let asp = (inX && inY) || (inY && ((lx >= ASP1 && nE) || (lx < ASP0 && nW))) || (inX && ((ly >= ASP1 && nS) || (ly < ASP0 && nN)));
  /* 44-WEGE: gleiche Straßen nebeneinander = eine breite Straße (wie Asphalt in grafik36.js) */
  const bSE = nE && nS && isF(terr(ti + 1, tj + 1)), bSW = nW && nS && isF(terr(ti - 1, tj + 1)), bNE = nE && nN && isF(terr(ti + 1, tj - 1)), bNW = nW && nN && isF(terr(ti - 1, tj - 1)), block = bSE || bSW || bNE || bNW;
  if (!asp && block) asp = (lx >= ASP1 && ly >= ASP1 && bSE) || (lx < ASP0 && ly >= ASP1 && bSW) || (lx >= ASP1 && ly < ASP0 && bNE) || (lx < ASP0 && ly < ASP0 && bNW);
  const breitX = nE && nW && nS !== nN && (nS ? bSE && bSW : bNE && bNW), breitY = nN && nS && nE !== nW && (nE ? bNE && bSE : bNW && bSW);
  let curve = null; if (cnt === 2 && !block && !(nE && nW) && !(nN && nS)) { const cx = nE ? ASP1 : ASP0, cy = nS ? ASP1 : ASP0; curve = [cx, cy]; if (inX && inY && Math.hypot(lx - cx, ly - cy) > ASP1 - ASP0) asp = false; }
  const ax = breitX ? 0 : breitY ? 1 : block ? (I.breit || I.ax ? I.ax : 0) : (nE || nW) && !(nN || nS) ? 0 : (nN || nS) && !(nE || nW) ? 1 : cnt === 0 ? 0 : 2;
  if (!asp) {
    // Einmündung eines Fußwegs / Feldwegs: Gehsteig abgesenkt, Weg bis an die Fahrbahn
    const gE = inY && lx >= ASP1 && (qE === 3 || qE === 7), gW = inY && lx < ASP0 && (qW === 3 || qW === 7), gS = inX && ly >= ASP1 && (qS === 3 || qS === 7), gN = inX && ly < ASP0 && (qN === 3 || qN === 7);
    if (gE || gW || gS || gN) { const r = einm(X, Y, sx, sy, ti + (gE ? 1 : gW ? -1 : 0), tj + (gS ? 1 : gN ? -1 : 0), gE || gW ? ly - 8 : lx - 8, gE || gW ? X : Y, gE ? 16 - lx : gW ? lx : gS ? 16 - ly : ly); if (r) return r; }
    const kx = (inY || (ly < ASP0 && nN) || (ly >= ASP1 && nS)), ky = (inX || (lx < ASP0 && nW) || (lx >= ASP1 && nE));
    const dK = Math.min(kx ? Math.min(Math.abs(lx - ASP0 + 0.25), Math.abs(lx - ASP1 + 0.25)) : 9, ky ? Math.min(Math.abs(ly - ASP0 + 0.25), Math.abs(ly - ASP1 + 0.25)) : 9, curve ? Math.abs(Math.hypot(lx - curve[0], ly - curve[1]) - (ASP1 - ASP0) - 0.25) : 9);
    const g0f = () => { CT = terr; WI = ti; WJ = tj; return g0(X, Y, sx, sy, TW); };
    if (SCHULTER[a.id] && ((I.se[0] === 2 && lx >= ASP1) || (I.se[1] === 2 && ly >= ASP1) || (I.se[2] === 2 && lx < ASP0) || (I.se[3] === 2 && ly < ASP0) || (I.ef[0] && lx >= ASP1 && ly >= ASP1) || (I.ef[1] && lx < ASP0 && ly >= ASP1) || (I.ef[2] && lx < ASP0 && ly < ASP0) || (I.ef[3] && lx >= ASP1 && ly < ASP0) || (curve && I.se[nE ? 2 : 0] === 2 && I.se[nS ? 3 : 1] === 2))) {   // 44-WEGE: fremder Weg direkt daneben → Belag bis an die Kante
      const o = FB[a.id](X, Y, lx, ly, sx, sy, a.id === 'beton' ? ax : 2), rd = Math.min(I.se[0] === 2 ? 16 - lx : 9, I.se[1] === 2 ? 16 - ly : 9, I.se[2] === 2 ? lx : 9, I.se[3] === 2 ? ly : 9); if (rd < 0.7) o.c = mulc(o.c, 0.68); return o; }
    if (SCHULTER[a.id]) { const gr = g0f(), rn = dK + (fbm(X * 0.3, Y * 0.3, 9211, 2) - 0.5) * 1.6;
      if (a.id === 'beton' && rn < 1.4) return set(mulc(mixc(P.kies, P.kies2, H(X * 2, Y * 2, 9212)), 0.88 + hash(sx, sy, 9213) * 0.2), 0.2, 0.06, 8);   // Kies-Bankett
      if (a.id === 'schotter' && rn < 0.9) { const o = FB.schotter(X, Y, lx, ly, sx, sy, 2); o.c = mixc(o.c, gr.c, 0.4); o.h = 0.4; return o; }
      if (rn < 2.2) { gr.c = mixc(gr.c, C.gDry, 0.3); gr.h = Math.max(gr.h, 0.6); } return gr; }
    const R44 = self.RAND44; if (R44 && a.id !== 'allee') { const N0 = I.nk, d = Math.min(N0[0] ? 9 : 16 - lx, N0[1] ? 9 : 16 - ly, N0[2] ? 9 : lx, N0[3] ? 9 : ly, -R44.bogen(lx, ly, N0[0], N0[1], N0[2], N0[3], 4.2)); if (d < 0 || ueberwuchs(X, Y, d, 0.8)) { const g = g0f(); if (d > 0 && R44.erdig(X, Y) > 0.4) g.c = mixc(g.c, C.dirt, 0.45); return g; } }   // 44-WEGE: runde Ecken am Ende, Gras über der Kante
    let ox = 0, oy = 0; if (a.id === 'allee') { ox = ax === 0 ? lx - 8 : lx < 8 ? lx - 1.5 : lx - 14.5; oy = ax === 1 ? ly - 8 : ly < 8 ? ly - 1.5 : ly - 14.5; if (ax === 2) ox = oy = 9; }
    return (RAND[a.id] || RAND.ziegel)(X, Y, sx, sy, dK, g0f, ox, oy);
  }
  const o = FB[a.id](X, Y, breitY && (nE ? lx > 8 : lx < 8) ? 8 : lx, breitX && (nS ? ly > 8 : ly < 8) ? 8 : ly, sx, sy, ax);   /* 44-WEGE: rote Bänder nur außen */
  if (t === 4 && zebra(X, Y, sx, sy, ti, tj, lx, ly, o)) return o;
  // Markierungen
  const mid = 8, LW = a.id === 'haupt' ? 1.5 : 0.8, dashX = ((X + 2) % 8) < 5, dashY = ((Y + 2) % 8) < 5; let mark = 0;
  if (a.id === 'flicken' || a.id === 'allee' || a.id === 'haupt') {
    if (block) { const e = breitX ? (nS ? 16 - ly : ly) : breitY ? (nE ? 16 - lx : lx) : 9; mark = a.id === 'haupt' ? (e > 0.5 && e < 1.5 ? 3 : 0) : e < 0.8 && (breitX ? dashX : dashY); }   /* 44-WEGE: eine Mittellinie auf der Naht */
    else if (cnt <= 2) { if (curve) { const d = Math.hypot(lx - curve[0], ly - curve[1]); if (inX && inY) mark = Math.abs(d - 5) < LW && (a.id === 'haupt' || Math.floor(Math.atan2(ly - curve[1], lx - curve[0]) * 3 + 20) % 2 === 0); else mark = (inY && Math.abs(ly - mid) < LW && dashX) || (inX && Math.abs(lx - mid) < LW && dashY); }
      else if (ax === 0 || (cnt === 1 && (nE || nW))) mark = Math.abs(ly - mid) < LW && (dashX || a.id === 'haupt') && (cnt === 2 || (nE ? lx > 6 : lx < 10));
      else if (ax === 1 || (cnt === 1 && (nN || nS))) mark = Math.abs(lx - mid) < LW && (dashY || a.id === 'haupt') && (cnt === 2 || (nS ? ly > 6 : ly < 10)); }
    else { if (nE && lx >= ASP1 - 1.8 && lx < ASP1 - 0.2 && ly > mid && inY) mark = 2; if (nW && lx >= ASP0 + 0.2 && lx < ASP0 + 1.8 && ly < mid && inY) mark = 2; if (nS && ly >= ASP1 - 1.8 && ly < ASP1 - 0.2 && lx < mid && inX) mark = 2; if (nN && ly >= ASP0 + 0.2 && ly < ASP0 + 1.8 && lx > mid && inX) mark = 2; }
    mark = +mark; if (mark === 1 && a.id === 'haupt') { const q = ax === 0 ? Math.abs(ly - mid) : ax === 1 ? Math.abs(lx - mid) : curve ? Math.abs(Math.hypot(lx - curve[0], ly - curve[1]) - 5) : 0.5; mark = q > 0.5 ? 3 : 0; }   // doppelte gelbe Linie mit Spalt
  }
  mark = +mark; if (mark) { const w = fbm(X * 0.5, Y * 0.5, 9221, 2), blass = a.id === 'flicken' ? w > 0.42 : true; if (blass) { o.c = mulc(mark === 3 ? GELB : LINIE, (a.id === 'flicken' ? 0.72 : 0.9) + hash(sx, sy, 608) * 0.12); o.sp = 0.2; o.wet = 0; } }
  else if (a.id !== 'kopf' && a.id !== 'ziegel' && a.id !== 'pflaster' && cnt <= 2 && hash(ti, tj, 609) < 0.16) { const d = Math.hypot(lx - 5.6, ly - 10.4); if (d < 1.5 && inX && inY) { o.c = d > 1.05 ? lin('#5a5c62') : mulc(lin('#34363c'), (Math.floor(lx * 2) + Math.floor(ly * 2)) % 2 ? 0.85 : 1.1); o.sp = 0.5; o.sh = 30; o.h = 0; } }   // Kanaldeckel
  return o;
}

// ---------- Fußwege ----------
// Weg-Gerüst je Feld: d = Abstand zur Mittellinie, u = entlang, v = quer (Ergebnis in SK)
const SK = { d: 0, u: 0, v: 0, n: 0, mitte: 0 };
function gerust(lx, ly, X, Y, e, s, w, n) { const cnt = e + s + w + n; SK.n = cnt; SK.mitte = 0;
  if (cnt === 0) { SK.d = Math.hypot(lx - 8, ly - 8) * 1.15; SK.u = X; SK.v = ly - 8; return; }
  if (cnt === 1) { const ux = e ? 1 : w ? -1 : 0, uy = s ? 1 : n ? -1 : 0; SK.d = dSeg(lx, ly, 8 - ux * 5, 8 - uy * 5, 8 + ux * 9, 8 + uy * 9); SK.u = ux ? X : Y; SK.v = ux ? ly - 8 : lx - 8; return; }
  if (cnt === 2 && e && w) { SK.d = Math.abs(ly - 8); SK.u = X; SK.v = ly - 8; return; }
  if (cnt === 2 && n && s) { SK.d = Math.abs(lx - 8); SK.u = Y; SK.v = lx - 8; return; }
  if (cnt === 2) { const cx = e ? 16 : 0, cy = s ? 16 : 0, r = Math.hypot(lx - cx, ly - cy); SK.d = Math.abs(r - 8); SK.v = r - 8; SK.u = Math.atan2(ly - cy, lx - cx) * 8 + (X + Y) * 0; return; }
  let best = 99, bu = 0, bv = 0; const seg = (bx, by, hor) => { const dd = dSeg(lx, ly, 8, 8, bx, by); if (dd < best) { best = dd; bu = hor ? X : Y; bv = hor ? ly - 8 : lx - 8; } return dd; };
  let d = 99, dd; if (e) { dd = seg(17, 8, 1); d = d === 99 ? dd : smin(d, dd, 3); } if (w) { dd = seg(-1, 8, 1); d = d === 99 ? dd : smin(d, dd, 3); } if (s) { dd = seg(8, 17, 0); d = d === 99 ? dd : smin(d, dd, 3); } if (n) { dd = seg(8, -1, 0); d = d === 99 ? dd : smin(d, dd, 3); }
  SK.d = Math.max(0, d); SK.u = bu; SK.v = bv; SK.mitte = Math.hypot(lx - 8, ly - 8) < 3 ? 1 : 0; }
// Material je Fußweg-Art: (X, Y, sx, sy, d, u, v, hw, gr) – gr() = Wiese darunter. Rückgabe O oder Wiese (null = Wiese unverändert)
const FW = {
  kies(X, Y, sx, sy, d, u, v, hw, gr) { if (d > hw - 0.7) return set(mulc(lin('#6b5238'), 0.85 + hash(Math.floor(u / 3), 1, 9301) * 0.2 + (d > hw - 0.35 ? 0.12 : 0)), 0.7, 0.05, 8);   // Holzkante
    let c = mulc(mixc(lin('#cfc6b2'), lin('#b7ad98'), H(X * 2, Y * 2, 9302)), 0.88 + hash(sx, sy, 9303) * 0.22); const k = H(X * 3, Y * 3, 9304); if (k > 0.9) c = mulc(lin('#e6dfcf'), 1.05); else if (k < 0.07) c = mulc(lin('#8d8574'), 0.95);
    return pud(X, Y, 0.72, set(c, 0.15 + k * 0.25, 0.08, 10)); },
  wald(X, Y, sx, sy, d, u, v, hw, gr) { const n2 = fbm(X * 0.2, Y * 0.2, 9311, 3); let c = mulc(mixc(lin('#5a4532'), lin('#6e553c'), n2), 0.86 + hash(sx, sy, 9312) * 0.18), h = 0.2;
    const nd = H(X * 2.5 + Y * 0.6, Y * 2.5 - X * 0.6, 9313); if (nd > 0.62) c = mulc(nd > 0.86 ? lin('#a5703a') : lin('#8a5a2e'), 0.85 + nd * 0.2);   // Nadeln
    const wr = Math.abs(fbm(X * 0.12 + 4, Y * 0.12, 9314, 2) - 0.5); if (wr < 0.014 && fbm(X * 0.05, Y * 0.05, 9316, 2) > 0.55) { c = mulc(lin('#4a3524'), 1.1); h = 0.8; }   // Wurzel
    const zp = H(X / 3.1, Y / 3.1, 9315); if (zp < 0.05) { const cx = (Math.floor(X / 3.1) + 0.5) * 3.1, cy = (Math.floor(Y / 3.1) + 0.5) * 3.1, dd = Math.hypot((X - cx) * 1.6, Y - cy); if (dd < 0.75) { c = mulc(lin('#7a5232'), (Math.floor(X * 2 + Y * 2) & 1) ? 0.8 : 1.1); h = 0.9 - dd * 0.4; } }   // Zapfen
    if (d > hw - 0.9) { const g = gr(); c = mixc(c, mixc(g.c, lin('#5b7a34'), 0.3), clamp((d - hw + 0.9) / 0.9, 0, 1) * 0.8); }   // Moos am Rand
    return pud(X, Y, 0.66, set(c, h, 0.04, 6)); },
  sand(X, Y, sx, sy, d, u, v, hw, gr) { const n2 = fbm(X * 0.15, Y * 0.15, 9321, 3); let c = mulc(mixc(lin('#d9c391'), lin('#c9b07a'), n2), 0.92 + hash(sx, sy, 9322) * 0.1), h = 0.2 + n2 * 0.3;
    const st = Math.floor(u / 1.6), fu = u - st * 1.6, side = (st & 1) ? 0.9 : -0.9, fp = Math.hypot((fu - 0.8) * 1.1, (v - side) * 1.8); if (fp < 0.55 && H(st, 1, 9323) > 0.25) { c = mulc(c, 0.84); h -= 0.2; }   // Fußspuren
    if (d > hw - 1.1 && H(X * 1.5, Y * 1.5, 9324) > 0.72) { const g = gr(); g.h = 1.1; return g; }   // Grasbüschel am Rand
    return set(c, h, 0.05, 6); },
  tritt(X, Y, sx, sy, d, u, v, hw, gr) { const k = Math.floor(u / 3.4), fu = u - k * 3.4 - 1.7, off = (k & 1) ? 0.8 : -0.8, rr = 1.25 + hash(k, 2, 9331) * 0.35, dd = Math.hypot(fu / 1.05, (v - off) / 1.25);
    if (dd < rr / 1.25) { const ed = rr / 1.25 - dd; return set(mulc(mixc(lin('#9d9a92'), lin('#b5b1a6'), hash(k, 3, 9332)), 0.86 + Math.min(0.18, ed * 0.5) + hash(sx, sy, 9333) * 0.06), 0.4 + Math.min(0.5, ed), 0.1, 12); }
    const g = gr(); if (dd < rr / 1.25 + 0.3) { g.c = mulc(g.c, 0.7); g.h = 0.1; } return g; },
  platten(X, Y, sx, sy, d, u, v, hw, gr) { const L = 3, fu = ((u % L) + L) % L, fv = ((v + hw) % L + L) % L; if (fu < 0.5 || fv < 0.5 || d > hw - 0.3) return set(lin('#6a675e'), 0.3, 0.05, 6);
    const pl = hash(Math.floor(u / L), Math.floor((v + hw) / L), 9341); let c = mulc(mixc(lin('#a8a196'), lin('#9c958a'), pl), 0.92 + pl * 0.08); const k = hash(Math.floor(X * 3), Math.floor(Y * 3), 9342);
    if (k > 0.8) c = mulc(lin('#c9bfae'), 1); else if (k < 0.16) c = mulc(lin('#6f675c'), 1); else if (k < 0.3) c = mulc(lin('#8a7f70'), 1);   // Waschbeton-Körner
    if (pl > 0.93) c = mulc(c, 0.82); return pud(X, Y, 0.72, set(c, 0.6, 0.08, 10)); },
  garten(X, Y, sx, sy, d, u, v, hw, gr) { if (d > hw - 0.8) { const r = bond(u, d, 1.4, 0.8, 9351); return set(mulc(lin('#8f3b2a'), r[0] < 0.12 ? 0.6 : 0.92 + r[1] * 0.16), 0.7, 0.06, 8); }   // Ziegelkante (hochkant)
    let c = mulc(mixc(lin('#a2553a'), lin('#b96a48'), H(X * 2, Y * 2, 9352)), 0.86 + hash(sx, sy, 9353) * 0.22); if (H(X * 3, Y * 3, 9354) > 0.9) c = mulc(lin('#d08a62'), 1);
    return pud(X, Y, 0.74, set(c, 0.25, 0.06, 8)); },
  bohlen(X, Y, sx, sy, d, u, v, hw, gr) { if (d > hw) { const g = gr(); if (d < hw + 0.4) { g.c = mulc(g.c, 0.6); } return g; }
    if (d > hw - 0.5) return set(mulc(lin('#5d4128'), 0.9 + hash(Math.floor(u / 4), 1, 9361) * 0.15), 0.9, 0.04, 6);   // Längsbalken
    const k = Math.floor(u / 2), fu = u - k * 2; if (fu < 0.5) return set(lin('#3a2c20'), 0.4, 0.04, 6);   // Fuge
    const g2 = hash(k, 5, 9362); let c = mulc(g2 > 0.86 ? mixc(lin('#8c8478'), lin('#8a6a45'), 0.4) : mixc(lin('#9a7449'), lin('#7d5b37'), g2 / 0.86), 0.9 + hash(k, Math.floor(v * 2), 9363) * 0.12 + (fu > 1.7 ? -0.08 : 0));
    if (Math.abs(fbm(u * 0.9, v * 0.5, 9364, 2) - 0.5) < 0.03) c = mulc(c, 0.8);   // Maserung
    return set(c, 1.1, 0.06, 10); },
  promenade(X, Y, sx, sy, d, u, v, hw, gr) { if (d > hw - 1.3) { const r = bond(u, d, 3, 1.3, 9371); return set(mulc(lin('#b8b4ab'), r[0] < 0.12 ? 0.62 : 0.92 + r[1] * 0.12), 0.7, 0.14, 16); }   // Granitband
    { const fu = ((u % 16) + 16) % 16; if (fu < 1.2) { const r = bond(v, fu, 2.4, 1.2, 9372); return set(mulc(lin('#aaa59b'), r[0] < 0.12 ? 0.62 : 0.94 + r[1] * 0.1), 0.6, 0.14, 16); } }   // Granit-Querband alle 16 Einheiten
    const r = fisch(u, v + 20, 9373); if (r[0] < 0.15) return set(lin('#4e4036'), 0.4, 0.04, 6);
    return pud(X, Y, 0.74, set(mulc(r[1] > 0.66 ? lin('#8e4a34') : r[1] > 0.33 ? lin('#7a3e2c') : lin('#a35a3e'), 0.9 + hash(Math.floor(X * 2), Math.floor(Y * 2), 9374) * 0.12), 0.6, 0.1, 12)); },
  fussg(X, Y, sx, sy, d, u, v, hw, gr) { if (d > hw - 0.3) return set(mulc(P.stein, 1.02), 0.6, 0.1, 12); const L = 2, kx = Math.floor(X / L), ky = Math.floor(Y / L), fx = X - kx * L, fy = Y - ky * L;
    const rot = ((kx + ky) % 8 + 8) % 8 === 0 || ((kx - ky) % 8 + 8) % 8 === 0;   // rotes Rautengitter im grauen Pflaster
    if (fx < 0.16 || fy < 0.16) return set(rot ? lin('#7a4034') : lin('#7a766e'), 0.3, 0.04, 6);
    const c = mulc(rot ? lin('#9a4a3c') : lin('#a9a6a0'), 0.9 + hash(kx, ky, 9381) * 0.12 + hash(sx, sy, 9382) * 0.04); return pud(X, Y, 0.74, set(c, 0.6, 0.1, 12)); },
  trampel(X, Y, sx, sy, d, u, v, hw, gr) { const g = gr(), k = clamp(1 - d / hw, 0, 1); const n2 = fbm(X * 0.25, Y * 0.25, 9391, 2);
    if (k < 0.25) { g.c = mixc(g.c, C.gDry, 0.5); g.h = Math.min(g.h, 0.5); return g; }
    if (H(X * 2, Y * 2, 9392) > 0.55 + k * 0.6) { g.c = mixc(g.c, C.gDry, 0.6); g.h = 0.3; return g; }   // Gras wächst herein
    return pud(X, Y, 0.64, set(mulc(mixc(lin('#7a6448'), lin('#655238'), n2), 0.88 + hash(sx, sy, 9393) * 0.18), 0.05, 0.05, 8)); },
  rinde(X, Y, sx, sy, d, u, v, hw, gr) { if (d > hw - 0.3) { const g = gr(); g.c = mixc(g.c, lin('#5a3a22'), 0.4); return g; }
    const k = H(X * 1.7 + Y * 0.9, Y * 2.6 - X * 0.5, 9401), k2 = H(X * 3, Y * 3, 9402); let c = k > 0.7 ? lin('#6e4628') : k > 0.35 ? lin('#5a3a22') : lin('#3e281a'); if (k2 > 0.92) c = lin('#8a6040');
    return set(mulc(c, 0.86 + hash(sx, sy, 9403) * 0.22), 0.3 + k * 0.5, 0.04, 6); },
};
/* 44-WEGE: Fläche aus Fußwegen. Das Feld ist in 3 × 3 Zellen geteilt (Kern = Wegbreite); gefüllt wird, wo gleiche Wege oder ein fremder Weg daneben liegen.
   dG = Abstand zur Wiese, dW = Abstand zur Kante an eine fremde Art – Holzkante, Ziegelkante, Granitband sitzen nur dort. */
const FELD = { id: 'feldweg', hw: 7.4 }, WEICH = { sand: 1, wald: 1, rinde: 1, feldweg: 1, kies: 0 };
const RG = { dG: 0, dW: 0, aus: 0 };
function rechteck(I, hw, lx, ly) { const a = 8 - hw, b = 8 + hw, cx = lx < a ? 0 : lx < b ? 1 : 2, cy = ly < a ? 0 : ly < b ? 1 : 2; let dG = 99, dW = 99, aus = 99, drin = false;
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const v = x === 1 && y === 1 ? 1 : x === 1 ? I.se[y === 2 ? 1 : 3] : y === 1 ? I.se[x === 2 ? 0 : 2] : I.ec[x === 2 ? (y === 2 ? 0 : 3) : (y === 2 ? 1 : 2)]; if (x === cx && y === cy) drin = !!v;
    const x0 = x === 0 ? 0 : x === 1 ? a : b, x1 = x === 0 ? a : x === 1 ? b : 16, y0 = y === 0 ? 0 : y === 1 ? a : b, y1 = y === 0 ? a : y === 1 ? b : 16, q = Math.hypot(Math.max(x0 - lx, 0, lx - x1), Math.max(y0 - ly, 0, ly - y1)); if (v) { if (q < aus) aus = q; } else if (q < dG) dG = q; }
  if (I.ring >= 0) { const e = ECKE[I.ring], r = Math.hypot(lx - (e[0] > 0 ? 16 : 0), ly - (e[1] > 0 ? 16 : 0)) - 8 - hw; drin = r <= 0; dG = -r; aus = Math.max(0, r); }   // Außenkurve bleibt rund
  if (I.se[0] === 2) dW = 16 - lx; if (I.se[1] === 2) dW = Math.min(dW, 16 - ly); if (I.se[2] === 2) dW = Math.min(dW, lx); if (I.se[3] === 2) dW = Math.min(dW, ly);
  for (let e = 0; e < 4; e++) if (I.ef[e]) dW = Math.min(dW, Math.hypot(lx - (ECKE[e][0] > 0 ? 16 : 0), ly - (ECKE[e][1] > 0 ? 16 : 0)));
  RG.dG = drin ? dG : 0; RG.dW = dW; RG.aus = drin ? 0 : aus; return drin; }
FW.feldweg = function (X, Y, sx, sy, d, u, v, hw, gr, ein) { const n2 = fbm(X * 0.18, Y * 0.18, 231, 3); let c = mulc(mixc(C.dirt, C.dirt2, n2 * 0.85), 0.93 + hash(sx, sy, 232) * 0.1), h = n2 * 0.4; const q = Math.abs(Math.abs(v) - 2.8 + (fbm(X * 0.2, Y * 0.2, 951, 2) - 0.5) * 1.5);
  if (ein && q < 0.9) { c = mulc(c, 0.85); h = -0.2; } const px = Math.floor(X / 2.2), py = Math.floor(Y / 2.2), ph = hash(px, py, 233); if (ph < 0.05) { const dd = (X - (px + 0.5) * 2.2) ** 2 + (Y - (py + 0.5) * 2.2) ** 2; if (dd < 0.8) { c = mulc(C.peb[(ph * 97 | 0) % 3], 0.75); h = 0.6; } }
  return pud(X, Y, 0.68, set(c, h, 0.05, 8)); };
// Trittsteine als Fläche: gleichmäßiges Raster, 4 × 4 Steine je Feld, jede zweite Reihe versetzt
function trittF(X, Y, sx, sy, gr) { const r = Math.floor(Y / 4), off = (r & 1) ? 2 : 0, k = Math.floor((X + off) / 4), fx = X + off - k * 4 - 2 + (hash(k, r, 9334) - 0.5) * 0.5, fy = Y - r * 4 - 2 + (hash(k, r, 9335) - 0.5) * 0.5, rr = 1.15 + hash(k, r, 9331) * 0.3, dd = Math.hypot(fx, fy * 1.08);
  if (dd < rr) return set(mulc(mixc(lin('#9d9a92'), lin('#b5b1a6'), hash(k, r, 9332)), 0.86 + Math.min(0.18, (rr - dd) * 0.5) + hash(sx, sy, 9333) * 0.06), 0.4 + Math.min(0.5, rr - dd), 0.1, 12);
  const g = gr(); if (dd < rr + 0.3) { g.c = mulc(g.c, 0.7); g.h = 0.1; } return g; }
function flaecheT(X, Y, sx, sy, terr, ti, tj, a, I) { const lx = X - ti * 16, ly = Y - tj * 16, hw = a.hw, drin = rechteck(I, hw, lx, ly), dG = RG.dG, dW = RG.dW, aus = RG.aus;
  const gr = () => { const alt = CT; CT = terr; try { return g0(X, Y, sx, sy, T0); } finally { CT = alt; } };
  const rough = a.id === 'trampel' || a.id === 'wald' || a.id === 'sand' || a.id === 'feldweg' ? 1.2 : a.id === 'rinde' ? 0.7 : 0, eG = dG + (rough ? (fbm(X * 0.21, Y * 0.21, 951, 2) - 0.5) * rough : 0);
  if (!drin || eG < 0) { const g = gr(); if (a.id === 'garten' && aus < 1.6) { const f = hash(Math.floor(X / 1.3), Math.floor(Y / 1.3), 9411); if (f < 0.16) { g.c = mulc(C.fl[(f * 31 | 0) % 5], 0.95); g.h = 1.4; g.sp = 0.1; } } else if (a.id !== 'tritt' && a.id !== 'trampel' && aus < 0.8) { g.c = mixc(g.c, C.gDry, 0.2); g.h = Math.min(g.h, 0.5); } return g; }
  if (a.id === 'tritt') return trittF(X, Y, sx, sy, gr);
  if (a.id !== 'trampel' && ueberwuchs(X, Y, dG, a.id === 'bohlen' || a.id === 'promenade' || a.id === 'fussg' ? 0.35 : 0.6)) return gr();
  const weich = WEICH[a.id], e = weich ? eG : Math.min(eG, dW), lok = a.id === 'sand' || a.id === 'feldweg', ax = I.ax;
  const o = FW[a.id](X, Y, sx, sy, hw - Math.min(e, hw), ax ? Y : X, lok ? (ax ? lx : ly) - 8 : ax ? X : Y, hw, gr, !I.breit);
  if (weich && dW < 0.45) { o.c = mulc(o.c, 0.8); o.h = Math.min(o.h, 0.1); } return o; }   // weicher Belag: feine dunkle Fuge zur fremden Art
function fussT(X, Y, sx, sy, terr, ti, tj, a, I) { if (!I.linie) return flaecheT(X, Y, sx, sy, terr, ti, tj, a, I);
  const lx = X - ti * 16, ly = Y - tj * 16, e = !!I.li[0], s = !!I.li[1], w = !!I.li[2], n = !!I.li[3];
  gerust(lx, ly, X, Y, e, s, w, n); let hw = a.hw; if (SK.n === 0) hw = Math.min(hw + 1, 7.6);
  const rough = a.id === 'trampel' || a.id === 'wald' || a.id === 'sand' ? 1.2 : a.id === 'rinde' ? 0.7 : 0, d = SK.d + (rough ? (fbm(X * 0.21, Y * 0.21, 951, 2) - 0.5) * rough : 0);
  let gc = null; const gr = () => { if (!gc) { CT = terr; const g = g0(X, Y, sx, sy, T0); gc = g; } return gc; };
  if (d > hw + (a.id === 'bohlen' ? 0.5 : 0)) { const g = gr();
    if (a.id === 'garten' && d < hw + 1.6) { const f = hash(Math.floor(X / 1.3), Math.floor(Y / 1.3), 9411); if (f < 0.16) { g.c = mulc(C.fl[(f * 31 | 0) % 5], 0.95); g.h = 1.4; g.sp = 0.1; } else g.h = Math.max(g.h, 0.8); }   // Blumen am Wegrand
    else if (a.id === 'tritt' || a.id === 'trampel') { /* Wiese bleibt */ }
    else if (d < hw + 0.8) { const tr = clamp((fbm(X * 0.3, Y * 0.3, 9421, 2) - 0.48) * 5, 0, 1); if (tr > 0) g.c = mixc(g.c, C.gDry, 0.24 * tr); g.h = Math.min(g.h, 0.5); }   // plattgetretener Rand
    return g; }
  if (a.id !== 'tritt' && a.id !== 'trampel' && ueberwuchs(X, Y, hw - d, a.id === 'bohlen' || a.id === 'promenade' || a.id === 'fussg' ? 0.35 : 0.6)) return gr();   /* 44-WEGE */
  return FW[a.id](X, Y, sx, sy, d, SK.u, SK.v, hw, gr);
}
// Einmündung eines Fußwegs in eine Straße (Gehsteig-Lücke): v = quer zur Wegrichtung, u = entlang, r = Abstand zum Feldrand des Fußwegs
function einm(X, Y, sx, sy, ni, nj, v, u, r) { const c = artAt(ni, nj), a = c && BYC[c]; if (!a || a.fahr) return null; const hw = a.hw;
  if (Math.abs(v) > hw) return null; const o = FW[a.id](X, Y, sx, sy, Math.abs(v), u, v, hw, () => { const g = set(mulc(mixc(P.beton, P.cremeD, 0.3), 0.9), 0.9, 0.08, 10); return g; });
  if (o) { o.h = Math.min(o.h, 0.5); o.kind = 1; } return o; }

// ---------- Hülle um den Boden ----------
const g0 = A.ground;
// 44-WEGE: Grasbüschel über der Außenkante. d = Abstand zur Wiese; true = hier steht Gras (bei harten Kanten nur stellenweise)
const ueberwuchs = (X, Y, d, k) => { const R = self.RAND44; return !!R && d < 1.1 && d < R.saum(X, Y, 2) * k; };
// 44-WEGE: Außenkurve einer Asphaltstraße direkt an einem fremden Weg: Gehsteig statt Wiesen-Zwickel
function kurveAussen(g, X, Y, sx, sy, ti, tj, I) { if (I.linie || I.k !== 100) return g; const lx = X - ti * 16, ly = Y - tj * 16;
  for (let e = 0; e < 4; e++) { const f = (e + 1) & 3; if (I.li[e] && I.li[f] && I.se[(e + 2) & 3] === 2 && I.se[(e + 3) & 3] === 2 && !(I.ec[e] && !I.ef[e])) {
    const cx = ECKE[e][0] > 0 ? ASP1 : ASP0, cy = ECKE[e][1] > 0 ? ASP1 : ASP0; if (Math.hypot(lx - cx, ly - cy) > 12.6) return gehsteig(X, Y, sx, sy, 9, 0); } } return g; }
/* 44-WEGE: Höhen flach halten (nur fürs Licht im normalen Bild): große Sprünge gaben eine Reihe dunkler Kästchen an jeder Wegkante, in HD als grober Reißverschluss sichtbar */
function boden(X, Y, sx, sy, terr) { const g = boden0(X, Y, sx, sy, terr); if (g && g.kind !== 3) { if (g.h > 0.3) g.h = 0.3 + (g.h - 0.3) * 0.22; else if (g.h < 0) g.h *= 0.2; } return g; }
function boden0(X, Y, sx, sy, terr) { const ti = Math.floor(X / 16), tj = Math.floor(Y / 16), t = terr(ti, tj), alt = CT; CT = terr; let g;
  try {
    const c = t === 3 || t === 4 ? artAt(ti, tj) : 0, a = c ? BYC[c] : null, I = t >= 3 && t <= 5 ? info(ti, tj) : null;   /* 44-WEGE */
    const M = I && !I.rein ? MT : terr; if (I) { MI = ti; MJ = tj; MF = I; MT0 = terr; MOFF = (t === 4 || t === 5) && !a ? 1 : 0; }
    if (a && a.fahr && t === 4) { CT = M; g = fahrT(X, Y, sx, sy, M, ti, tj, t, a, I); }
    else if (a && !a.fahr && t === 3) g = fussT(X, Y, sx, sy, terr, ti, tj, a, I);
    else if (t === 3 && !I.linie) g = flaecheT(X, Y, sx, sy, terr, ti, tj, FELD, I);   /* 44-WEGE */
    else if (t === 4 || t === 5) { CT = M; g = g0(X, Y, sx, sy, T0); g = kurveAussen(g, X, Y, sx, sy, ti, tj, I); if (g.h > 0.9 || g.kind === 1) { const lx = X - ti * 16, ly = Y - tj * 16, inX = lx >= ASP0 && lx < ASP1, inY = ly >= ASP0 && ly < ASP1;   // Asphalt neben Fußweg-Art: Lücke im Gehsteig
        const gE = inY && lx >= ASP1 && I.li[0] && fussArt(ti + 1, tj) && terr(ti + 1, tj) === 3, gW = inY && lx < ASP0 && I.li[2] && fussArt(ti - 1, tj) && terr(ti - 1, tj) === 3, gS = inX && ly >= ASP1 && I.li[1] && fussArt(ti, tj + 1) && terr(ti, tj + 1) === 3, gN = inX && ly < ASP0 && I.li[3] && fussArt(ti, tj - 1) && terr(ti, tj - 1) === 3;
        if (gE || gW || gS || gN) { const r = einm(X, Y, sx, sy, ti + (gE ? 1 : gW ? -1 : 0), tj + (gS ? 1 : gN ? -1 : 0), gE || gW ? ly - 8 : lx - 8, gE || gW ? X : Y, 0); if (r) g = r; } } }
    else if (t === 3) { CT = M; g = g0(X, Y, sx, sy, T1); } else g = g0(X, Y, sx, sy, T0);
  } finally { CT = alt; }
  return g; }
A.ground = boden; A.groundVorWege32 = g0;
// Vorschau (Vorschaubilder im Menü): fn(i, j) → Art-Kennzahl statt der Karte
self.W32GROUND = { probe(fn) { PROBE = fn || null; }, arme: (terr, i, j) => echt(() => { let m = 0; for (let d = 0; d < 4; d++) m |= anschluss(i, j, d) << d; return m; }, terr), art: (terr, i, j) => echt(() => artK(i, j), terr), anders: anders44 };   /* 44-WEGE: arme = Anschluss-Bits Ost 1, Süd 2, West 4, Nord 8 */

// ====================== Modelle (Normal + HD, auch im Bau-Thread) ======================
const BARK = lin('#5a4634'), PFAHL = lin('#a08060'), LAUB = [lin('#3f7a30'), lin('#58963c'), lin('#7ab04a')], LAUB2 = [lin('#4a7a2e'), lin('#6b9a3a'), lin('#9ab858')];
// Junger Alleebaum mit Stützpfahl. v: Bit 0 = Straße entlang Y (Bäume links/rechts), sonst entlang X (Bäume vorn/hinten); Bit 1 = andere Sorte
function jungbaum(m, x, y, s, sorte, kahl /* 48-FEHLER: Winter */) { const L = sorte ? LAUB2 : LAUB, k = m.K > 1;
  m.tube([x, y, 0], [x, y, 9 * s], 0.45, (o, t2, kk) => { o.c = mulc(BARK, 0.85 + hash(Math.floor(t2 * 3), Math.floor(kk * 9), 9501) * 0.3); o.sp = 0.05; });
  m.tube([x + 0.9, y + 0.6, 0], [x + 0.6, y + 0.4, 6 * s], 0.22, o => { o.c = PFAHL; o.sp = 0.05; });
  if (k) m.tube([x + 0.65, y + 0.42, 4.6 * s], [x + 0.05, y + 0.05, 4.6 * s], 0.12, o => { o.c = lin('#3a3a36'); });
  const bl = [[0, 0, 13.5, 3.6], [-1.9, 0.9, 11.2, 2.6], [1.9, -0.6, 11.6, 2.7], [0.4, 1.9, 10.6, 2.4], [-0.5, -1.7, 12.4, 2.5]];
  for (const [dx, dy, dz, r] of bl) m.ell(x + dx * s, y + dy * s, dz * s, r * s, r * s, r * s * 0.92, (o, t2, p, X, Y, Z) => { if (kahl) { const h = hash(Math.floor(X * 2), Math.floor(Y * 2 + Z * 2), 9512 + sorte); if (h < 0.62) { o.skip = true; return; } o.c = p < 0.95 && h > 0.74 ? lin('#e6edf4') : mulc(BARK, 0.85 + h * 0.3); return; } if (WART.K2.hd.fein()) return WART.K2.hd.laub(o, X, Y, Z, 9502 + sorte, L[0], L[1], L[2], 0.45, 0.86); const n = hash(Math.floor(X * 2), Math.floor(Y * 2 + Z * 2), 9502 + sorte); o.c = mulc(n > 0.86 ? L[2] : n > 0.45 ? L[1] : L[0], 0.74 + n * 0.46); o.sp = 0.06; }); }
def('w32_baum', 1, 1, 40, (m, v) => { if (m.rec) return; const ay = v & 1, so = (v >> 1) & 1, s = 0.82 - ((v >> 2) & 1) * 0.08, wi = (v >> 5) & 1;
  const e1 = !(v & 8), e2 = !(v & 16);   /* 44-WEGE: Bit 3/4 = ohne Baum an der ersten/zweiten Seite (breite Allee) */
  if (ay) { if (e1) jungbaum(m, 1.5, 8, s, so, wi); if (e2) jungbaum(m, 14.5, 8, s * 0.95, so ^ 1, wi); } else { if (e1) jungbaum(m, 8, 1.5, s, so, wi); if (e2) jungbaum(m, 8, 14.5, s * 0.95, so ^ 1, wi); } });
// Promenaden-Laterne (Gusseisen grün, Kugel-Leuchte, kleiner Sockel). v: Bit 0 = Weg entlang Y (Laterne am Westrand), sonst am Nordrand
const GUSS = lin('#2f4a3a'), GUSSH = lin('#46685a');
def('w32_lampe', 1, 1, 34, (m, v) => { if (m.rec) return; const ay = v & 1, x = ay ? 8 - 4.9 : 8, y = ay ? 8 : 8 - 4.9, H2 = 12.5;
  m.tube([x, y, 0], [x, y, 1.4], 0.9, o => { o.c = GUSS; o.sp = 0.3; o.sh = 24; });
  m.tube([x, y, 1.4], [x, y, H2], 0.38, (o, t2, k) => { o.c = mulc(mixc(GUSS, GUSSH, 0.3 + 0.4 * Math.cos(t2)), (Math.floor(k * 22) % 6 === 0) ? 1.2 : 1); o.sp = 0.4; o.sh = 30; });
  m.tube([x, y, H2], [x, y, H2 + 0.6], 0.7, o => { o.c = GUSSH; o.sp = 0.4; });
  m.ell(x, y, H2 + 2, 1.6, 1.6, 1.7, o => { o.c = lin('#fff4da'); o.e = E(P.warm, 2.3); o.sp = 0.6; });
  m.tube([x, y, H2 + 3.6], [x, y, H2 + 4.3], 0.35, o => { o.c = GUSS; });
  m.light(x, y, H2 + 2, 56, P.warm, 1.05, 'lamp'); });
})();
