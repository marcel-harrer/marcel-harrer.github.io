// Fogwick 1985 – Kapitel 3 „Das Signal aus den Hollow Works“: Porträts (Agent K3-ART)
// Neue Gesichter: Victor Kormer, Tilda, Nell Ashby, Magnus Thorne, Herr Pell. Dazu Wilma mit „nett“ und „lachen“.
// Die Figuren entstehen aus demselben Baukasten wie alle Bewohner (js/people-art.js): gleiche Größe 48×48,
// gleicher Umriss, gleiches Licht, gleiche Farben. Diese Datei ändert weder chars.js noch people-art.js.
//
// Benutzung:
//   CHARSK3.look('victor')                 -> Aussehen (für STORY.say({ portraitLook }) und PEOPLEART.make(...))
//   CHARSK3.look('victor', { muetze: 1 })  -> Victor mit Wächter-Mütze (Wahl B nach Fall „Wächter“)
//   CHARSK3.portrait('nell', 'verlegen')   -> Canvas 48×48
//   CHARSK3.look('pell', { mood: 'verlegen' }) -> Aussehen mit fester Porträt-Stimmung: für Stimmungen ohne eigene
//                                             Gefühlsblase (stolz, verlegen, ernst, nachdenklich); d.mood wählt dann nur die Blase
//   CHARSK3.wilma('lachen')                -> Canvas 48×48: Wilmas eigenes Porträt (nett, lachen, angst, nachdenklich, traurig)
// Stimmungen der Leute: nett, lachen, stolz, ernst, nachdenklich, naja, verlegen, genervt, idee, angst
// (alle übrigen Namen laufen wie bisher über froh / neutral / traurig / ueberrascht / wuetend).
// Neue Gefühlsblasen: stolz, verlegen, ernst, nachdenklich; „genervt“ bekommt ein Gesicht statt des roten Zeichens.
// Haken im Dialog-Fenster: eine Zeile in js/ui.js, markiert mit „// K3-ART“. Fehlt sie, erscheinen die
// Leute trotzdem (über portraitLook), nur ohne feine Stimmungen und ohne die von Hand gesetzten Teile, und Wilma bleibt der kleine Geist.
(function () {
'use strict';

// ---------- Aussehen (Kanon: Story Kanon.md, Abschnitt 2 und 9) ----------
const LOOKS = {
  // letzter Wächter der Hollow Works, Heizer von Kessel 3, Ricos Vater: grauer Kopf, dunkler Bart, einfarbige blaue Werksjacke mit Brusttasche und Messingmarke
  victor: { body: 'stout', skin: 's3', hair: { style: 'kurz', color: 'grau' }, face: { shape: 'kantig', detail: 'vollbart' }, age: 56, sex: 'm', top: 'strickpulli:#5a6068', jacket: 'regenjacke:#3f5f86', jAlways: true, bottom: 'stoffhose:dunkelgrau', shoes: 'stiefel:schwarz' },
  // fährt das einzige Taxi: flache gelbe Schirmmütze mit gelb-schwarzem Karoband (im Porträt von Hand gesetzt), braunes Haar, weinrote Blousonjacke, Ohrringe, kräftige Brauen
  tilda: { body: 'normal', skin: 's2', hair: { style: 'kurz', color: 'dunkelbraun' }, face: { shape: 'oval', detail: 'brauen', lashes: true }, age: 42, sex: 'f', top: 'tshirt:weiss', jacket: 'bomber:weinrot', jAlways: true, bottom: 'jeans', shoes: 'turnschuhe:weiss', head: 'kappe:senf:schwarz', accessory: ['ohrringe'] },
  // Reise-Schreiberin, Henrys Großnichte: kupferner Seitenzopf, heller Regenmantel, rot-weißer Schal
  nell: { body: 'slim', skin: 's2', hair: { style: 'seitenzopf', color: 'kupfer', accent: 'tuerkis' }, face: { shape: 'oval', lashes: true }, age: 28, sex: 'f', top: 'strickpulli:creme', jacket: 'regenjacke:#c8a878', jAlways: true, bottom: 'rock:weinrot', shoes: 'stiefel:braun', accessory: ['schal:weinrot:creme'], tights: 'schwarz' },
  // Investor, höflich und eilig: grauer Hut, graumeliertes Haar, Kamelhaar-Mantel, Schnurrbart, senfgelbe Krawatte
  thorne: { body: 'stout', skin: 's2', hair: { style: 'seitenscheitel', color: '#5c5c64' }, face: { shape: 'oval', detail: 'schnauzer' }, age: 52, sex: 'm', top: 'hemd_krawatte:weiss:senf', jacket: 'ledermantel:#b08a5a', jAlways: true, bottom: 'stoffhose:anthrazit', shoes: 'halbschuhe:schwarz', head: 'hut:dunkelgrau:schwarz' },
  // Thornes Vermesser, schläft wenig: schmales Gesicht, dünne eckige Brille (im Porträt von Hand gesetzt, Augen bleiben frei), Feldjacke mit oranger Warnweste
  pell: { body: 'slim', skin: 's1', hair: { style: 'seitenscheitel', color: 'dunkelbraun' }, face: { shape: 'schmal' }, age: 38, sex: 'm', top: 'hemd_krawatte:creme:braun', jacket: 'windbreaker:oliv:orange', jAlways: true, bottom: 'stoffhose:oliv', shoes: 'stiefel:braun', glasses: 'eckig:dunkelgrau' },
};
// Wilma, junge Frau von 1926: Bubikopf, Perlenkette, Kleid. Wellen, Locken, Stirnband mit Stein und Feder und der Kragen sind im Porträt von Hand gesetzt.
const WILMA_LOOK = { body: 'slim', skin: 's1', hair: { style: 'bob', color: 'dunkelbraun' }, face: { shape: 'oval', lashes: true }, age: 22, sex: 'f', top: 'kleid:blau', accessory: ['perlenkette'], k3: 'wilma' };
const KEYS = Object.keys(LOOKS);
const MUETZE = 'polizeimuetze:#2c3a52';   // Victors Wächter-Mütze („Er trägt sie auch beim Schlafen.“)
function look(key, opt) {
  const L = LOOKS[key]; if (!L) return null;
  const o = JSON.parse(JSON.stringify(L)); if (key === 'victor' && opt && opt.muetze) o.head = MUETZE;
  o.k3 = key; if (opt && opt.mood) o.k3m = opt.mood;   // k3m: feine Stimmung nur fürs Porträt (die Blase im Fenster folgt weiter d.mood)
  return o;
}

// ---------- Stimmungen: aus den fünf Grund-Gesichtern des Baukastens zusammengesetzt ----------
// top = Brauen und Augen (ein Grund-Gesicht), mund = Mund (Grund-Gesicht oder eigene, sauber gesetzte Form), rot = rote Wangen
const REZEPT = {
  nett: { top: 'froh', mund: 'froh' }, lachen: { top: 'froh', mund: 'offen' }, stolz: { top: 'froh', mund: 'zu' },
  ernst: { top: 'neutral', mund: 'breit' }, nachdenklich: { top: 'neutral', mund: 'schief' }, naja: { top: 'traurig', mund: 'runter' },
  verlegen: { top: 'traurig', mund: 'klein', rot: 1 }, genervt: { top: 'wuetend', mund: 'schief' },
  idee: { top: 'ueberrascht', mund: 'ueberrascht' }, angst: { top: 'ueberrascht', mund: 'runter' },
};
// eigene Mundformen: a..b = linker/rechter Rand des ruhigen Mundes, m = seine Zeile
const MUND = {
  breit: (a, b, m) => { const P = []; for (let x = a - 1; x <= b + 1; x++) P.push([x, m]); return P; },                                   // fester, gerader Strich
  runter: (a, b, m) => { const P = [[a - 1, m + 1], [b + 1, m + 1]]; for (let x = a; x <= b; x++) P.push([x, m]); return P; },           // Mundwinkel nach unten
  zu: (a, b, m) => { const P = [[a - 1, m - 1], [b + 1, m - 1]]; for (let x = a; x <= b; x++) P.push([x, m]); return P; },               // zufriedenes Lächeln, Mund zu
  schief: (a, b, m) => { const P = [[b + 1, m + 1]]; for (let x = a; x <= b; x++) P.push([x, m]); return P; },                           // ein Mundwinkel hängt
  klein: (a, b, m) => { const P = [], c = (a + b) >> 1; for (let x = c; x <= c + 1; x++) P.push([x, m]); return P; },                     // kleiner, zusammengepresster Mund
};
// alle anderen Namen wie im Dialog-Fenster (ui.js, MOOD2P)
const GRUND = { herz: 'froh', verknallt: 'froh', musik: 'froh', super: 'froh', gut: 'froh', froh: 'froh', traurig: 'traurig', mies: 'traurig', schlimm: 'traurig', wolke: 'traurig', streit: 'wuetend', wut: 'wuetend', wuetend: 'wuetend', frage: 'ueberrascht', ruf: 'ueberrascht', ueberrascht: 'ueberrascht', ok: 'neutral', neutral: 'neutral' };
const MOODS = Object.keys(REZEPT), SZ = 48;
const cache = {};
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const copyOf = src => { const c = mk(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0); return c; };
const scaled = (src, size) => { if (size === src.width) return src; const c = mk(size, size), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0, size, size); return c; };

// Aussehen, mit dem der Baukasten rechnet: Teile, die im Porträt von Hand gesetzt werden, fallen hier weg
function basis(L) {
  if (!L.k3m && !(L.k3 === 'pell' && L.glasses) && !(L.k3 === 'tilda' && L.head)) return L;
  const o = Object.assign({}, L); delete o.k3m; if (o.k3 === 'pell') delete o.glasses; if (o.k3 === 'tilda') delete o.head; return o;
}
function portrait(who, mood, size) {
  let L = typeof who === 'string' ? (who === 'wilma' ? WILMA_LOOK : look(who)) : who; const PA = window.PEOPLEART; size = size || SZ;
  if (!L || !PA || !PA.portrait) return null;
  L = basis(L);
  const key = JSON.stringify(L) + '|' + mood + '|' + size; if (cache[key]) return cache[key];
  if (size !== SZ) return cache[key] = scaled(portrait(L, mood, SZ), size);
  const S = SZ, c = mk(S, S), g = c.getContext('2d'), id = g.createImageData(S, S), O = id.data;
  mische(L, mood, O); if (DEKO[L.k3]) DEKO[L.k3](O);
  g.putImageData(id, 0, 0); return cache[key] = c;
}
// setzt das Gesicht für eine Stimmung zusammen und schreibt es nach O (48×48, RGBA)
const diff = (A, B, o) => Math.abs(A[o] - B[o]) + Math.abs(A[o + 1] - B[o + 1]) + Math.abs(A[o + 2] - B[o + 2]) + Math.abs(A[o + 3] - B[o + 3]);
const lum = (A, o) => (A[o] * 3 + A[o + 1] * 6 + A[o + 2]) / 10;
const traene = (A, o) => A[o + 2] - A[o] > 45 && A[o + 2] > A[o + 1] && A[o + 1] > A[o];   // die Träne von „traurig“ bleibt weg
// Maße eines Gesichts: Trennzeile Augen/Mund, Mund-Bereich (alle Stimmungen), Mund von „froh“, ruhiger Mund.
// Für die festen Köpfe dieser Datei stehen sie in GEO (einmal ausgemessen) – so braucht eine Stimmung nur 1–3 Grundbilder statt 5.
function messen(img) {
  const S = SZ, N = img('neutral'), F = img('froh'), alle = [F, img('traurig'), img('ueberrascht'), img('wuetend')];
  const rows = []; for (let y = 0; y < S; y++) { for (let x = 0; x < S; x++) if (diff(N, F, (y * S + x) * 4) > 60) { rows.push(y); break; } }
  let split = S >> 1, gap = 0; for (let i = 1; i < rows.length; i++) if (rows[i] - rows[i - 1] > gap) { gap = rows[i] - rows[i - 1]; split = (rows[i] + rows[i - 1] + 1) >> 1; }
  const A = [], inA = new Uint8Array(S * S); let x0 = S, x1 = -1, y0 = S, y1 = -1, fx0 = S, fx1 = -1, fy0 = S, fy1 = -1;
  for (let y = split; y < S; y++) for (let x = 0; x < S; x++) { const o = (y * S + x) * 4; for (const X of alle) if (diff(N, X, o) > 60 && !traene(X, o)) { if (!inA[y * S + x]) { inA[y * S + x] = 1; A.push(y * S + x); } if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (X === F) { if (x < fx0) fx0 = x; if (x > fx1) fx1 = x; if (y < fy0) fy0 = y; if (y > fy1) fy1 = y; } } }
  if (!(x1 >= x0 && fx1 >= fx0 && x0 > 1 && x1 < S - 2)) return { split, ok: 0 };
  const haut = (x, y, q) => { const l = (y * S + x0 - 1) * 4 + q, r = (y * S + x1 + 1) * 4 + q, t = (x - x0 + 1) / (x1 - x0 + 2); return N[l] + (N[r] - N[l]) * t; };
  const hl = (x, y) => (haut(x, y, 0) * 3 + haut(x, y, 1) * 6 + haut(x, y, 2)) / 10;
  let m = fy0, a = fx0 + 1, b = fx1 - 1, best = 0;
  for (let y = y0; y <= y1; y++) { let cnt = 0, xa = S, xb = -1; for (let x = x0; x <= x1; x++) if (inA[y * S + x] && lum(N, (y * S + x) * 4) < hl(x, y) - 14) { cnt++; if (x < xa) xa = x; if (x > xb) xb = x; } if (cnt > best) { best = cnt; m = y; a = xa; b = xb; } }
  let wy = fy0, hell = -1; for (let y = fy0; y <= fy1; y++) { let sum = 0; for (let x = fx0; x <= fx1; x++) sum += lum(F, (y * S + x) * 4); if (sum > hell) { hell = sum; wy = y; } }
  return { split, ok: 1, x0, x1, fx0, fx1, wy, a, b, m, lipOk: best >= 2 ? 1 : 0, A };
}
const GEO = {
  victor: {split: 31, ok: 1, x0: 22, x1: 28, fx0: 22, fx1: 28, wy: 33, a: 23, b: 27, m: 33, lipOk: 0, A: [1606, 1607, 1608, 1609, 1610, 1611, 1612, 1654, 1655, 1656, 1657, 1658, 1659, 1704, 1705]},
  tilda: {split: 31, ok: 1, x0: 22, x1: 27, fx0: 22, fx1: 27, wy: 34, a: 23, b: 26, m: 33, lipOk: 1, A: [1559, 1560, 1561, 1562, 1606, 1607, 1608, 1609, 1610, 1611, 1654, 1655, 1656, 1657, 1658, 1659, 1704, 1705]},
  nell: {split: 31, ok: 1, x0: 22, x1: 27, fx0: 22, fx1: 27, wy: 34, a: 23, b: 26, m: 33, lipOk: 1, A: [1559, 1560, 1561, 1562, 1606, 1607, 1608, 1609, 1610, 1611, 1654, 1655, 1656, 1657, 1658, 1659, 1704, 1705]},
  thorne: {split: 31, ok: 1, x0: 22, x1: 27, fx0: 22, fx1: 27, wy: 34, a: 23, b: 26, m: 33, lipOk: 1, A: [1559, 1560, 1561, 1562, 1606, 1607, 1608, 1609, 1610, 1611, 1654, 1655, 1656, 1657, 1658, 1659, 1704, 1705]},
  pell: {split: 30, ok: 1, x0: 22, x1: 27, fx0: 22, fx1: 27, wy: 32, a: 23, b: 26, m: 32, lipOk: 1, A: [1559, 1560, 1561, 1562, 1606, 1607, 1608, 1609, 1610, 1611, 1656, 1657]},
  wilma: {split: 31, ok: 1, x0: 22, x1: 27, fx0: 22, fx1: 27, wy: 34, a: 23, b: 26, m: 33, lipOk: 1, A: [1559, 1560, 1561, 1562, 1606, 1607, 1608, 1609, 1610, 1611, 1654, 1655, 1656, 1657, 1658, 1659, 1704]},
};
const geoCache = {};
// setzt das Gesicht für eine Stimmung zusammen und schreibt es nach O (48×48, RGBA)
function mische(L, mood, O) {
  const PA = window.PEOPLEART, R = REZEPT[mood], S = SZ, n = S * S;
  const imgs = {}, img = m => imgs[m] || (imgs[m] = PA.portrait(L, m, S).getContext('2d').getImageData(0, 0, S, S).data);
  if (!R) { O.set(img(GRUND[mood] || 'neutral')); return; }
  if (R.top === R.mund && !R.rot) { O.set(img(R.top)); return; }   // ganzes Grund-Gesicht (nett, idee)
  const gk = JSON.stringify(L), G = GEO[L.k3] || geoCache[gk] || (geoCache[gk] = messen(img)), split = G.split;
  const N = img('neutral'), T = img(R.top);
  O.set(N);
  const set = (o, A, p) => { O[o] = A[p]; O[o + 1] = A[p + 1]; O[o + 2] = A[p + 2]; O[o + 3] = A[p + 3]; };
  // --- Brauen und Augen ---
  if (T !== N) for (let i = 0; i < split * S; i++) { const o = i * 4; if (diff(N, T, o) > 60 && !traene(T, o)) set(o, T, o); }
  if (R.top === 'traurig') {   // schräge Brauen: Lücken zwischen schräg benachbarten Punkten schließen (sonst wirken sie gepunktet)
    const neu = i => diff(N, T, i * 4) > 60 && lum(T, i * 4) < 95, dk = i => O[i * 4 + 3] > 200 && lum(O, i * 4) < 95, add = [];
    for (let y = 1; y < split - 1; y++) for (let x = 1; x < S - 1; x++) { const i = y * S + x; if (!neu(i)) continue; for (const dx of [-1, 1]) if (neu(i + S + dx) && !dk(i + dx) && !dk(i + S)) add.push([i + dx, i]); }
    for (const [i, from] of add) set(i * 4, O, from * 4);
  }
  // --- Mund ---
  if (!MUND[R.mund] && R.mund !== 'offen') { const M = img(R.mund); if (M !== N) for (let i = split * S; i < n; i++) { const o = i * 4; if (diff(N, M, o) > 60 && !traene(M, o)) set(o, M, o); } }
  else if (G.ok) {
    const put = (x, y, col) => { if (x < 0 || y < 0 || x >= S || y >= S) return; const o = (y * S + x) * 4; if (O[o + 3] < 200) return; O[o] = col[0]; O[o + 1] = col[1]; O[o + 2] = col[2]; };
    if (R.mund === 'offen') {   // lachender Mund: Zahnreihe von „froh“ bleibt, darunter öffnet sich der Mund mit Zunge
      const F = img('froh'); for (let i = split * S; i < n; i++) { const o = i * 4; if (diff(N, F, o) > 60) set(o, F, o); }
      const D = [52, 20, 24], Zg = [204, 84, 92];
      for (let x = G.fx0; x <= G.fx1; x++) put(x, G.wy + 1, D);
      for (let x = G.fx0 + 1; x <= G.fx1 - 1; x++) put(x, G.wy + 2, x > G.fx0 + 1 && x < G.fx1 - 1 ? Zg : D);
    } else {
      // Haut (oder Bart) unter dem Mund: je Zeile zwischen linkem und rechtem Rand gemischt; dann die eigene Mundform
      const haut = (x, y, q) => { const l = (y * S + G.x0 - 1) * 4 + q, r = (y * S + G.x1 + 1) * 4 + q, t = (x - G.x0 + 1) / (G.x1 - G.x0 + 2); return N[l] + (N[r] - N[l]) * t; };
      let lip = null, ll = 1e9; if (G.lipOk) for (let x = G.a; x <= G.b; x++) { const o = (G.m * S + x) * 4, v = lum(N, o); if (v < ll) { ll = v; lip = [N[o], N[o + 1], N[o + 2]]; } }
      if (!lip) lip = [96, 44, 40];
      for (const i of G.A) { const x = i % S, y = (i / S) | 0; put(x, y, [haut(x, y, 0), haut(x, y, 1), haut(x, y, 2)]); }
      for (const [x, y] of MUND[R.mund](G.a, G.b, G.m)) put(x, y, lip);
    }
  }
  // --- rote Wangen (aus „wuetend“, nur wo das Gesicht sonst unverändert ist) ---
  if (R.rot) { const W = img('wuetend'); for (let i = 0; i < n; i++) { const o = i * 4, d = diff(N, W, o); if (d > 5 && d <= 60 && W[o] - W[o + 1] > N[o] - N[o + 1] && O[o] === N[o] && O[o + 1] === N[o + 1]) set(o, W, o); } }
}

// ---------- von Hand gesetzte Teile (Raster 48×48; gilt für die festen Köpfe dieser Datei) ----------
const px = (O, x, y, c, a) => { if (x < 0 || y < 0 || x >= SZ || y >= SZ) return; const o = (y * SZ + x) * 4; a = a == null ? 1 : a; if (a < 1 && O[o + 3] < 200) return; O[o] = O[o] * (1 - a) + c[0] * a; O[o + 1] = O[o + 1] * (1 - a) + c[1] * a; O[o + 2] = O[o + 2] * (1 - a) + c[2] * a; O[o + 3] = 255; };
const DEKO = {
  // Pell: dünner dunkler Brillenrahmen, Gläser fast klar (ein Hauch Aufhellung, ein Lichtpunkt)
  pell(O) {
    const F = [52, 42, 44], hell = [236, 244, 250];
    for (const [x0, x1] of [[17, 23], [26, 32]]) {
      for (let y = 25; y <= 28; y++) for (let x = x0 + 1; x < x1; x++) px(O, x, y, hell, 0.1);
      px(O, x0 + 1, 25, hell, 0.5);
      for (let x = x0 + 1; x < x1; x++) { px(O, x, 24, F); px(O, x, 29, F); }
      for (let y = 25; y <= 28; y++) { px(O, x0, y, F); px(O, x1, y, F); }
    }
    px(O, 24, 26, F); px(O, 25, 26, F); px(O, 16, 26, F, 0.85); px(O, 15, 26, F, 0.6); px(O, 33, 26, F, 0.85); px(O, 34, 26, F, 0.6);
  },
  // Victor: Brusttasche und Messingmarke 117 an der Werksjacke
  victor(O) {
    const D = [38, 58, 88], G1 = [232, 190, 84], G2 = [176, 128, 40];
    for (let x = 30; x <= 35; x++) px(O, x, 43, D, 0.75);
    px(O, 30, 44, D, 0.5); px(O, 35, 44, D, 0.5);
    px(O, 32, 45, G1); px(O, 33, 45, G2); px(O, 32, 46, G2); px(O, 33, 46, G2);
  },
  // Tilda: flache Schirmmütze, gelb, mit gelb-schwarzem Karoband und schwarzem Schirm nach vorn
  tilda(O) {
    const Y1 = [246, 212, 96], Y2 = [230, 180, 48], Y3 = [188, 138, 26], R = [112, 76, 16], K = [26, 24, 30], K2 = [64, 62, 74];
    const rows = { 5: [17, 31], 6: [13, 35], 7: [10, 38], 8: [8, 40], 9: [8, 40], 10: [8, 40], 11: [8, 40], 12: [9, 39], 13: [10, 38] };
    for (const y in rows) { const [a, b] = rows[y], yy = +y; for (let x = a; x <= b; x++) { const rand = x === a || x === b || yy === 5 || (yy === 6 && (x < 17 || x > 31)) || (yy === 7 && (x < 13 || x > 35)) || (yy === 8 && (x < 10 || x > 38)); px(O, x, yy, rand ? R : yy >= 12 || x > 32 ? Y3 : (yy <= 8 && x < 28) || x < 15 ? Y1 : Y2); } }
    for (let x = 15; x <= 24; x++) px(O, x, 7, [255, 238, 156], 0.75); px(O, 24, 5, K); px(O, 25, 5, K);
    for (let y = 14; y <= 15; y++) for (let x = 11; x <= 37; x++) px(O, x, y, x === 11 || x === 37 ? R : (((x - 12) >> 1) + y) & 1 ? K : (x > 31 ? Y2 : Y1));
    for (let x = 10; x <= 38; x++) px(O, x, 16, K); for (let x = 14; x <= 23; x++) px(O, x, 16, K2);
    for (let x = 12; x <= 36; x++) px(O, x, 17, K); for (let x = 15; x <= 33; x++) px(O, x, 18, [14, 12, 18], 0.45);
  },
  // Wilma: blass-bläuliche junge Frau von 1926. Haar dunkler mit Wellen und Locken, schmales Stirnband mit Stein und Feder,
  // helles Gesicht, heller Kragen; nach unten durchscheinend; außen nur ein weicher Schein (kein Rand).
  wilma(O) {
    const S = SZ, n = S * S, H = new Uint8Array(n), A = new Uint8Array(n), mix = (a, b, t) => a + (b - a) * t;
    WHAAR.forEach((row, y) => { for (const [a, b] of row) for (let x = a; x <= b; x++) H[y * S + x] = 1; });
    for (let y = 21; y <= 33; y++) for (let x = 33; x <= 35; x++) H[y * S + x] = 1;   // innere Haarkante rechts
    for (let i = 0; i < n; i++) {
      const o = i * 4; if (O[o + 3] < 20) continue; A[i] = 1;
      const x = i % S, y = (i / S) | 0, R0 = O[o], G0 = O[o + 1], B0 = O[o + 2], l = (R0 * 3 + G0 * 6 + B0) / 2550;
      let r, g, b;
      if (H[i]) {   // Haar: dunkles Blaugrau, Wasserwellen oben, Strähnen an den Seiten
        const t = Math.min(1, l * 1.25); r = mix(60, 126, t); g = mix(80, 152, t); b = mix(136, 208, t);
        const w = y < 20 ? (y + Math.round(1.4 * Math.sin(x * 0.55)) + 40) % 4 : (x + Math.round(Math.sin(y * 0.8)) + 40) % 3 === 0 ? 0 : 2;
        if (w === 0) { r += 44; g += 46; b += 40; } else if (w === 1) { r -= 16; g -= 18; b -= 20; }
      } else if (l < 0.2) { r = 26; g = 34; b = 72; }                                         // Augen, Brauen, Mund, Umriss: Nachtblau
      else if (B0 > R0 + 30) { const t = Math.min(1, l * 1.5); r = mix(48, 132, t); g = mix(70, 164, t); b = mix(132, 226, t); }   // Kleid
      else { const t = Math.pow(Math.min(1, l * 1.2), 1.1); r = mix(104, 248, t) * 0.8 + R0 * 0.2; g = mix(134, 250, t) * 0.82 + G0 * 0.18; b = mix(204, 255, t) * 0.9 + B0 * 0.1; }   // Haut, Perlen: hellstes Blau-Weiß
      O[o] = r; O[o + 1] = g; O[o + 2] = b; O[o + 3] = 255 * (y < 34 ? 0.95 : 0.95 - (y - 34) / 13 * 0.42);
    }
    const P = (x, y, c, frei) => { const i = y * S + x, o = i * 4; if (x < 0 || y < 0 || x >= S || y >= S || (!frei && !A[i])) return; O[o] = c[0]; O[o + 1] = c[1]; O[o + 2] = c[2]; if (!A[i]) { O[o + 3] = 235; A[i] = 1; } };
    const hell = [184, 208, 246], licht = [226, 238, 255], band = [24, 32, 76], band2 = [46, 62, 122];
    // Scheitel
    for (const [x, y] of [[25, 6], [25, 7], [24, 8], [24, 9], [24, 10], [23, 11], [23, 12], [23, 13]]) P(x, y, hell);
    // Locken auf Kinnhöhe: heller Ring um einen dunklen Punkt
    for (const [cx, cy] of [[12, 31], [37, 30]]) { for (const [dx, dy] of [[-1, -1], [0, -2], [1, -1], [1, 0], [1, 1], [0, 2], [-1, 1]]) if (H[(cy + dy) * S + cx + dx]) P(cx + dx, cy + dy, hell); if (H[cy * S + cx]) P(cx, cy, band); }
    // Stirnband, schmal und dunkel
    for (let x = 0; x < S; x++) { if (H[14 * S + x]) P(x, 14, band); if (H[15 * S + x]) P(x, 15, band2); }
    // Schmuckstein und Feder
    P(14, 14, [255, 255, 255]); P(15, 14, [170, 214, 255]); P(14, 15, [170, 214, 255]); P(15, 15, [112, 160, 236]);
    for (const [x, y] of [[13, 13], [12, 12], [12, 11], [11, 10], [11, 9], [10, 8], [10, 7]]) P(x, y, licht, 1);
    for (const [x, y] of [[13, 11], [12, 9], [11, 7], [10, 10], [9, 8], [9, 6]]) P(x, y, hell, 1);
    // Kragen der 20er: zwei helle, runde Kragenecken mit Schattenkante
    for (const [y, a, b] of [[40, 15, 19], [41, 14, 19], [42, 15, 18], [43, 16, 17]]) for (let x = a; x <= b; x++) { P(x, y, licht); P(49 - x, y, licht); }
    for (const [x, y] of [[14, 42], [15, 43], [16, 44], [17, 44], [18, 43], [19, 42]]) { P(x, y, [58, 80, 148]); P(49 - x, y, [58, 80, 148]); }
    // weicher Schein außen: fünf dünne Ringe, schnell ausklingend
    let rand = A;
    for (const al of [58, 42, 28, 17, 8]) { const neu = new Uint8Array(n);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x; if (rand[i]) { neu[i] = 1; continue; } if ((x > 0 && rand[i - 1]) || (x < S - 1 && rand[i + 1]) || (y > 0 && rand[i - S]) || (y < S - 1 && rand[i + S])) { neu[i] = 1; const o = i * 4; O[o] = 150; O[o + 1] = 190; O[o + 2] = 255; O[o + 3] = al; } }
      rand = neu; }
  },
  // K3-P3 – Wilma in Farbe (wenn sie in Fogwick wohnt): dieselbe junge Frau von 1926, jetzt warm und deckend. Kastanienbraunes Haar mit
  // Wasserwellen und Wangenlocken, rosa Haarband mit Perle und heller Feder, fliederfarbenes Kleid, runder cremeweißer Kragen, zartes Rouge.
  wilmaf(O) {
    const S = SZ, n = S * S, H = new Uint8Array(n), A = new Uint8Array(n), mix = (a, b, t) => a + (b - a) * t;
    WHAAR.forEach((row, y) => { for (const [a, b] of row) for (let x = a; x <= b; x++) H[y * S + x] = 1; });
    for (let y = 21; y <= 33; y++) for (let x = 33; x <= 35; x++) H[y * S + x] = 1;
    for (let i = 0; i < n; i++) {
      const o = i * 4; if (O[o + 3] < 20) continue; A[i] = 1;
      const x = i % S, y = (i / S) | 0, R0 = O[o], G0 = O[o + 1], B0 = O[o + 2], l = (R0 * 3 + G0 * 6 + B0) / 2550;
      let r, g, b;
      if (H[i]) { const t = Math.min(1, l * 2.1); r = mix(58, 150, t); g = mix(34, 96, t); b = mix(24, 60, t);
        const w = y < 20 ? (y + Math.round(1.4 * Math.sin(x * 0.55)) + 40) % 4 : (x + Math.round(Math.sin(y * 0.8)) + 40) % 3 === 0 ? 0 : 2;
        if (w === 0) { r += 46; g += 34; b += 22; } else if (w === 1) { r -= 14; g -= 10; b -= 8; } }
      else if (l < 0.2) { r = 52; g = 30; b = 34; }
      else if (R0 > G0 * 1.5 && R0 > B0 * 1.4 && R0 > 120) { r = R0; g = G0; b = B0; }   // Zunge, Lippenrot bleiben
      else if (B0 > R0 + 30) { const t = Math.min(1, l * 1.9); r = mix(118, 214, t); g = mix(102, 196, t); b = mix(168, 240, t); }
      else { const t = Math.pow(Math.min(1, l * 1.35), 0.9); r = mix(188, 255, t); g = mix(132, 226, t); b = mix(112, 202, t); }   // Haut heller und wärmer als im Baukasten-Bild
      O[o] = r; O[o + 1] = g; O[o + 2] = b; O[o + 3] = 255;
    }
    const P = (x, y, c, frei) => { const i = y * S + x, o = i * 4; if (x < 0 || y < 0 || x >= S || y >= S || (!frei && !A[i])) return; O[o] = c[0]; O[o + 1] = c[1]; O[o + 2] = c[2]; if (!A[i]) { O[o + 3] = 255; A[i] = 1; } };
    const blend = (x, y, c, k) => { const i = y * S + x, o = i * 4; if (!A[i] || H[i]) return; O[o] = mix(O[o], c[0], k); O[o + 1] = mix(O[o + 1], c[1], k); O[o + 2] = mix(O[o + 2], c[2], k); };
    const hell = [206, 150, 104], dunkel = [44, 26, 20], band = [240, 176, 190], band2 = [204, 132, 154], feder = [252, 246, 230], feder2 = [226, 212, 190];
    for (const [x, y] of [[25, 6], [25, 7], [24, 8], [24, 9], [24, 10], [23, 11], [23, 12], [23, 13]]) P(x, y, hell);
    for (const [cx, cy] of [[12, 31], [37, 30]]) { for (const [dx, dy] of [[-1, -1], [0, -2], [1, -1], [1, 0], [1, 1], [0, 2], [-1, 1]]) if (H[(cy + dy) * S + cx + dx]) P(cx + dx, cy + dy, hell); if (H[cy * S + cx]) P(cx, cy, dunkel); }
    for (let x = 0; x < S; x++) { if (H[14 * S + x]) P(x, 14, band); if (H[15 * S + x]) P(x, 15, band2); if (H[13 * S + x] && x % 5 === 2) P(x, 13, [252, 214, 222]); }
    P(14, 14, [255, 255, 255]); P(15, 14, [255, 244, 214]); P(14, 15, [250, 226, 160]); P(15, 15, [222, 180, 96]);
    for (const [x, y] of [[13, 13], [12, 12], [12, 11], [11, 10], [11, 9], [10, 8], [10, 7]]) P(x, y, feder, 1);
    for (const [x, y] of [[13, 11], [12, 9], [11, 7], [10, 10], [9, 8], [9, 6]]) P(x, y, feder2, 1);
    for (const [y, a, b] of [[40, 15, 19], [41, 14, 19], [42, 15, 18], [43, 16, 17]]) for (let x = a; x <= b; x++) { P(x, y, [252, 246, 232]); P(49 - x, y, [252, 246, 232]); }
    for (const [x, y] of [[14, 42], [15, 43], [16, 44], [17, 44], [18, 43], [19, 42]]) { P(x, y, [150, 128, 182]); P(49 - x, y, [150, 128, 182]); }
    for (const [x, y, k] of [[18, 30, 0.34], [19, 30, 0.4], [18, 31, 0.26], [19, 31, 0.3], [30, 30, 0.4], [31, 30, 0.34], [30, 31, 0.3], [31, 31, 0.26]]) blend(x, y, [236, 132, 138], k);
  },
};
const WHAAR = [[],[],[],[],[],[[20,27]],[[18,29]],[[16,31]],[[15,32]],[[14,33]],[[13,34]],[[12,35]],[[12,36]],[[11,36]],[[11,37]],[[10,37]],[[10,38]],[[9,38]],[[9,38]],[[9,38]],[[9,22],[29,39]],[[9,16],[36,39]],[[9,16],[36,39]],[[9,16],[36,39]],[[8,16],[36,39]],[[10,16],[36,39]],[[8,16],[36,39]],[[8,16],[36,40]],[[8,16],[36,40]],[[8,16],[36,39]],[[8,15],[36,39]],[[8,15],[36,39]],[[9,15],[36,38]],[[10,15],[36,37]],[[11,16],[36,36]],[[12,16]],[[13,16]],[[14,15],[32,33]],[],[],[],[],[],[],[],[],[],[]];   // Haar-Bereich von Wilmas Kopf, je Zeile [von, bis]

// ---------- Wilma ----------
// Im Dialog: eigenes Porträt (junge Frau von 1926). Der kleine Geist aus chars.js bleibt die Figur in der Spielwelt.
const WMOOD = { nett: 'nett', lachen: 'lachen', angst: 'angst', nachdenklich: 'nachdenklich', traurig: 'naja', naja: 'naja', mies: 'naja', schlimm: 'naja', wolke: 'naja', ernst: 'ernst', stolz: 'stolz', verlegen: 'verlegen', idee: 'idee', frage: 'idee', ruf: 'idee', ueberrascht: 'idee', herz: 'nett', froh: 'nett', gut: 'nett', musik: 'nett', verknallt: 'nett', super: 'lachen', ok: 'nachdenklich', neutral: 'nachdenklich' };
function wilma(mood, size) { return portrait(WILMA_LOOK, WMOOD[mood] || 'nett', size || SZ); }
const WILMAF_LOOK = Object.assign({}, WILMA_LOOK, { k3: 'wilmaf' }); GEO.wilmaf = GEO.wilma;   // K3-P3: gleiches Grundbild wie der Geist → gleiche Maße
function wilmaFarbe(mood, size) { return portrait(WILMAF_LOOK, WMOOD[mood] || 'nett', size || SZ); }   // K3-P3: Wilma in Farbe, 5 Stimmungen wie wilmaMoods
try { const st = document.createElement('style'); st.textContent = '#kdlg.ghost .kd-port{background:radial-gradient(circle at 50% 36%,#3e5c94,#131d40 82%)!important;border-color:#27365e!important}'
  + '#kdlg .kd-port .kbub{right:-16px!important;top:-27px!important;width:26px!important;height:32px!important}'; (document.head || document.documentElement).appendChild(st); } catch (e) { /* ohne Nachtblau */ }

// ---------- Gefühlsblasen für Stimmungen, die noch keine hatten (gleiches Format wie BUBBLES in people-art.js: 13×16) ----------
const BP = { k: '#2a2430', y: '#ffd23c', Y: '#f0a83a', o: '#d8c070', p: '#ff9ab0', r: '#e0303a', w: '#ffffff', b: '#a8c8f0' };
const BI = {
  stolz: ['..yyyyy..', '.yyyyyyy.', 'yyyyyyyyy', 'ykkyyykky', 'yyyyyyyyy', 'ykyyyyyky', 'yykkkkkyy', '.yyyyyyy.', '..yyyyy..'],
  verlegen: ['..yyyyy..', '.yyyyyyy.', 'yykyyykyy', 'yykyyykyy', 'yppyyyppy', 'yyyyyyyyy', 'yyykkkyyy', '.yyyyyyy.', '..yyyyy..'],
  ernst: ['..ooooo..', '.ooooooo.', 'okkoookko', 'ookoookoo', 'ookoookoo', 'ooooooooo', 'ookkkkkoo', '.ooooooo.', '..ooooo..'],
  nachdenklich: ['..ooooo..', '.ooooooo.', 'ookoookoo', 'ookoookoo', 'ooooooooo', 'ooooooooo', 'oooookkoo', '.ooooooo.', '..ooooo..'],
  genervt: ['..YYYYY..', '.kYYYYYk.', 'YYkYYYkYY', 'YYYYYYYYY', 'YYkYYYkYY', 'YYYYYYYYY', 'YYkkkkkYY', '.YYYYYYY.', '..YYYYY..'],   // ersetzt das rote Klammer-Zeichen (las sich wie ein fehlendes Bild)
};
const BUB = {};
function bubble(id) {
  if (BUB[id]) return BUB[id]; const rows = BI[id], c = mk(13, 16), g = c.getContext('2d');
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  R(2, 0, 9, 13, '#2a2430'); R(0, 2, 13, 9, '#2a2430'); R(1, 1, 11, 11, '#2a2430'); R(2, 1, 9, 11, '#fffaf0'); R(1, 2, 11, 9, '#fffaf0'); R(5, 12, 3, 2, '#2a2430'); R(6, 14, 1, 1, '#2a2430'); R(5, 11, 3, 2, '#fffaf0'); R(6, 13, 1, 1, '#fffaf0'); R(2, 11, 9, 1, '#e8dcc8');
  rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const col = BP[row[x]]; if (col) R(2 + x, 2 + y, 1, 1, col); } });
  return BUB[id] = c;
}
let blasenDa = false;
function blasen() {   // hängt die neuen Blasen vor window.BUBBLES (people-art.js lädt später, darum beim Start und beim ersten Gebrauch)
  if (blasenDa || !window.BUBBLES) return; blasenDa = true; const alt = window.BUBBLES;
  try { window.BUBBLES = new Proxy(alt, { get: (t, k) => typeof k === 'string' && BI[k] ? bubble(k) : t[k], has: (t, k) => !!BI[k] || k in t, ownKeys: t => Array.from(new Set(Reflect.ownKeys(t).concat(Object.keys(BI)))), getOwnPropertyDescriptor: (t, k) => BI[k] ? { enumerable: true, configurable: true, value: bubble(k) } : Reflect.getOwnPropertyDescriptor(t, k) }); } catch (e) { window.BUBBLES = alt; }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', blasen); else setTimeout(blasen, 0);

// ---------- Haken für das Dialog-Fenster (ui.js, Zeile „// K3-ART“) ----------
// gibt ein fertiges Bild 48×48 zurück oder null (dann zeichnet ui.js wie bisher)
const warm = {};
function vorwaermen(L) {   // die Grund-Gesichter einzeln in Ruhepausen vorbereiten (je Schritt eines), damit bei der nächsten Stimmung nichts stockt
  const k = JSON.stringify(L); if (warm[k]) return; warm[k] = 1; const list = ['neutral', 'froh', 'traurig', 'ueberrascht', 'wuetend'];
  const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 400);
  const step = () => { const m = list.shift(); if (!m) return; try { window.PEOPLEART.portrait(L, m, SZ); } catch (e) { return; } idle(step); };
  setTimeout(() => idle(step), 600);
}
function ui(lookIn, mood, ghost, who) {
  try {
    blasen();
    if (ghost) { const c = wilma(mood); if (c) vorwaermen(basis(WILMA_LOOK)); return c; }
    if (!lookIn) return null;
    const key = lookIn.k3 || (who && LOOKS[who.key] ? who.key : null); if (!key) return null;
    const L = lookIn.k3 ? lookIn : Object.assign({}, lookIn, { k3: key }), c = portrait(L, lookIn.k3m || mood || 'nett', 48);
    if (c) vorwaermen(basis(L)); return c;
  } catch (e) { return null; }
}

window.CHARSK3 = { wilmaFarbe, /* K3-P3 */ _haar: () => { const g = c => window.PEOPLEART.portrait(Object.assign({}, WILMA_LOOK, { hair: { style: 'bob', color: c } }), 'neutral', SZ).getContext('2d').getImageData(0, 0, SZ, SZ).data, A = g('dunkelbraun'), B = g('hellblond'), R = []; for (let y = 0; y < SZ; y++) { const r = []; let st = -1; for (let x = 0; x <= SZ; x++) { const o = (y * SZ + x) * 4, h = x < SZ && A[o + 3] > 20 && diff(A, B, o) > 24 && !(y >= 21 && y <= 36 && x >= 17 && x <= 35); if (h && st < 0) st = x; if (!h && st >= 0) { r.push([st, x - 1]); st = -1; } } R.push(r); } return R; }, _messen: k => { const L = basis(k === 'wilma' ? WILMA_LOOK : look(k)); return messen(m => window.PEOPLEART.portrait(L, m, SZ).getContext('2d').getImageData(0, 0, SZ, SZ).data); }, keys: KEYS, moods: MOODS, wilmaMoods: ['nett', 'lachen', 'angst', 'nachdenklich', 'traurig'], bubbles: Object.keys(BI), bubble: id => BI[id] ? bubble(id) : null, look, portrait, wilma, ui };
})();
