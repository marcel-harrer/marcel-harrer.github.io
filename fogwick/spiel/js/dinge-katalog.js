// dinge-katalog.js – DINGE: was ein Haushalt besitzt (Möbel, Geräte, Deko der 80er) // DINGE // INNEN
// Datenmodell: G.S.dinge = { [Haushalts-ID p.hh]: [{ i: 'tv_farb', z: Tag+Uhrzeit beim Kauf (-1 = Start-Besitz) }] }
// Alte Spielstände: fehlt der Eintrag eines Haushalts, wird der Start-Besitz einmalig aus Wohlstand, Hobbys (interests), Eigenschaften und Alter abgeleitet und gespeichert.
// Kauf-Logik baut ein anderer Agent: DINGE.add(hh, id) legt ein Ding dazu (Haus-Ansicht zeichnet neu, neues Ding glänzt kurz), DINGE.wuensche(p) liefert passende Kauf-Ziele.
// Zeichnen: jede Zeichenfunktion bekommt A (Zeichen-Helfer aus hausansicht.js: R, P, sh, mix, box, an, blink, lampAt, slot, NF …).
//   platz 'boden': draw(A, x, fy) – x links, fy Fußboden | 'wand': draw(A, x, y) – y Oberkante | 'tisch': draw(A, x, ty) – ty Tischplatte
//   'decke': hängt von der Decke, draw(A, x, y) – y Decke | 'teppich': draw(A, x, fy, w) | 'tv': steht auf/an dem Fernseher, draw(A, x, fy, o.tv)
(() => {
'use strict';
const L = (de, en) => ({ de, en });
// Läden: vorhandene Gebäude-Typen zuerst, mögliche spätere Fachläden (elektro, musik, zoo) dahinter
const EL = ['grossmarkt', 'elektro', 'supermarkt'], MOE = ['moebelhaus'], BAU = ['baumarkt'], GEM = ['gemischt', 'supermarkt'], KIO = ['kiosk', 'gemischt'], MUS = ['musik', 'grossmarkt'], ZOO = ['zoo', 'baumarkt', 'gemischt'], SPO = ['sport', 'grossmarkt'];
const ALL = ['living', 'bedroom', 'kidroom', 'study', 'kitchen', 'flat', 'trailer'];
const LIV = ['living', 'flat', 'trailer'], KIT = ['kitchen', 'flat', 'trailer'];

// ---------- Zeichenfunktionen ----------
function tvBox(A, x, fy, t, on, bw) {   // t: 0 tragbar s/w, 1 Farbe auf Schränkchen, 2 Truhe
  const { R, P, sh, box } = A;
  if (t === 0) { R(x + 1, fy - 7, 11, 1, '#7a5434'); R(x + 1, fy - 6, 11, 1, '#5a3a22'); R(x + 2, fy - 5, 1, 5, '#5a3a22'); R(x + 10, fy - 5, 1, 5, '#5a3a22'); R(x + 6, fy - 5, 1, 4, '#5a3a22'); R(x + 3, fy - 3, 7, 1, '#6a4a2a');
    box(x, fy - 18, 13, 11, '#d6d0be'); R(x + 1, fy - 17, 11, 1, '#f0ecdc'); R(x + 2, fy - 16, 7, 7, '#2a2e2c'); R(x + 10, fy - 16, 2, 7, '#bcb6a4'); P(x + 10, fy - 15, '#3a3c44'); P(x + 10, fy - 12, '#3a3c44'); P(x + 11, fy - 10, '#c8302c');
    R(x + 4, fy - 22, 1, 4, '#8a8c92'); R(x + 8, fy - 23, 1, 5, '#8a8c92'); P(x + 3, fy - 23, '#8a8c92'); P(x + 9, fy - 24, '#8a8c92'); R(x + 5, fy - 19, 3, 1, '#8a8c92');
    if (on) { A.an(() => { const f = A.blink(0.7, x) % 3, g = ['#b8c0c4', '#8a9498', '#d8e0e2'][f]; R(x + 2, fy - 16, 7, 7, g); R(x + 3, fy - 15, 3, 3, sh(g, 0.25)); R(x + 2, fy - 11, 7, 1, sh(g, -0.25)); if (A.blink(6) & 1) R(x + 2, fy - 16 + (A.blink(3) % 7), 7, 1, 'rgba(255,255,255,.3)'); }); A.lampAt(x + 6, fy - 13, '#c8d8ff', 24, 0, 'tv'); }
    else { P(x + 3, fy - 15, '#4a5250'); P(x + 4, fy - 15, '#3e4644'); }
    return { x: x, w: 13, top: fy - 18, cab: fy - 7 }; }
  const ww = t === 2 ? 20 : 16, wood = t === 2 ? '#6a3e22' : '#9a6a3a';
  box(x, fy - 8, ww, 8, wood); R(x + 1, fy - 7, ww - 2, 1, sh(wood, 0.18)); R(x + 2, fy - 5, ww - 4, 3, sh(wood, -0.3)); R(x + 3, fy - 4, ww - 6, 1, sh(wood, -0.45)); R(x + 1, fy - 1, 2, 1, '#2a1c14'); R(x + ww - 3, fy - 1, 2, 1, '#2a1c14');
  const th = t === 2 ? 14 : 12; box(x + 1, fy - 8 - th, ww - 2, th, t === 2 ? wood : '#5a5c64'); if (t === 1) R(x + 2, fy - 7 - th, ww - 4, 1, '#7a7c84');
  A.screen(x + 2, fy - 7 - th, ww - 8, th - 2, on, x); R(x + ww - 5, fy - 7 - th, 3, th - 2, t === 2 ? sh(wood, -0.25) : '#3a3c44'); P(x + ww - 4, fy - 5 - th, '#e8dcc0'); P(x + ww - 4, fy - 3 - th, '#e8dcc0'); P(x + ww - 4, fy - 10, '#c8302c');
  if (t === 2) { R(x + 7, fy - 11 - th, 6, 3, '#c8a040'); P(x + 9, fy - 12 - th, '#c8a040'); R(x + 1, fy - 9 - th, ww - 2, 1, sh(wood, 0.2)); }
  else { R(x + 5, fy - 12 - th, 1, 4, '#8a8c92'); R(x + 10, fy - 13 - th, 1, 5, '#8a8c92'); P(x + 4, fy - 13 - th, '#8a8c92'); P(x + 11, fy - 14 - th, '#8a8c92'); R(x + 6, fy - 9 - th, 4, 1, '#3a3c44'); }
  if (on) A.lampAt(x + ww / 2 - 2, fy - 8 - th / 2, '#a8c8ff', t === 2 ? 34 : 30, 0, 'tv');
  return { x, w: ww, top: fy - 8 - th, cab: fy - 8 };
}
const tvOn = A => !!(A.room && A.room.tvOn);
function bwTV(A, x, fy) { return tvBox(A, x, fy, 0, tvOn(A)); }
function colTV(A, x, fy) { return tvBox(A, x, fy, 1, tvOn(A)); }
function chestTV(A, x, fy) { return tvBox(A, x, fy, 2, tvOn(A)); }
function vcr(A, x, fy, tv) {   // Videorekorder im Fernsehschrank, Uhr blinkt „12:00“
  const { R, P } = A; if (!tv || tv.w < 14) { R(x, fy - 3, 11, 3, '#3a3c44'); R(x + 1, fy - 2, 5, 1, '#1e1c22'); return; }
  const y = tv.cab + 2, w = tv.w - 4; R(tv.x + 2, y, w, 4, '#4a4c54'); R(tv.x + 2, y, w, 1, '#6a6c74'); R(tv.x + 3, y + 2, 6, 1, '#1e1c22'); P(tv.x + w - 1, y + 2, '#8a8c92');
  A.an(() => { const on = A.blink(1.2) & 1; R(tv.x + w - 5, y + 1, 3, 1, on ? '#ff5040' : '#6a2a24'); });
}
function konsole(A, x, fy) { const { R, P } = A; R(x, fy - 4, 9, 4, '#3a3c44'); R(x, fy - 4, 9, 1, '#5a5c64'); R(x + 1, fy - 2, 3, 1, '#c8302c'); P(x + 7, fy - 3, '#5de870'); R(x + 3, fy - 7, 3, 3, '#f2ee40'); P(x + 4, fy - 6, '#c8302c');   // Steckmodul
  R(x + 10, fy - 2, 4, 2, '#2a2a30'); P(x + 11, fy - 2, '#c8302c'); P(x + 13, fy - 1, '#f0c82c'); R(x + 9, fy - 3, 1, 1, '#2a2a30'); }
function heimcomputer(A, x, fy) {   // Schreibtisch mit Brotkasten-Computer und Monitor; Platz am Stuhl
  const { R, P, box } = A, c = '#b8844a'; A.desk(x + 6, fy, 18, c, 'desk|game|idle', 1, { st: 'desk' });
  const on = A.N('desk') + A.N('game') > 0; A.front(() => { box(x + 9, fy - 19, 11, 9, '#d8d0b8'); R(x + 10, fy - 18, 9, 6, on ? '#2a2a8a' : '#26302e'); if (on) A.an(() => { R(x + 11, fy - 17, 7, 1, '#8a8cf0'); R(x + 11, fy - 15, 4, 1, '#8a8cf0'); if (A.blink(2) & 1) R(x + 15, fy - 15, 1, 1, '#8a8cf0'); }); R(x + 12, fy - 10, 5, 1, '#b8b098');
    R(x + 7, fy - 12, 9, 2, '#8a7a5a'); R(x + 7, fy - 12, 9, 1, '#a8987a'); for (let i = 0; i < 4; i++) P(x + 8 + i * 2, fy - 12, '#5a4a3a'); P(x + 14, fy - 11, '#c8302c'); R(x + 17, fy - 12, 3, 2, '#5a5c64'); });
  if (on) A.lampAt(x + 14, fy - 15, '#8a8cff', 16, 0, 'tv'); }
function plattenspieler(A, x, fy) { const { R, P, box, sh } = A, c = '#7a4e2c'; box(x, fy - 9, 13, 9, c); R(x + 1, fy - 8, 11, 1, sh(c, 0.2)); for (let i = 0; i < 4; i++) R(x + 2 + i * 2, fy - 6, 1, 5, ['#c8302c', '#2c58b0', '#f0c82c', '#1e1c22'][i]);   // Plattenhüllen im Fach
  R(x + 1, fy - 12, 11, 3, '#c8c0a8'); R(x + 1, fy - 12, 11, 1, '#e8e0c8'); R(x + 2, fy - 13, 7, 1, '#1e1c22'); P(x + 5, fy - 13, '#c8302c'); R(x + 10, fy - 14, 1, 2, '#8a8c92'); P(x + 9, fy - 14, '#8a8c92');
  if (A.N('music') > 0) A.an(() => { const f = A.blink(3) % 4; P(x + 2 + f * 2, fy - 13, '#5a5c64'); A.notes(x + 6, fy - 16); }); }
function stereoturm(A, x, fy) { A.stereo(x + 6, fy, A.tier > 1 ? 2 : 1); if (A.N('music') > 0) A.an(() => A.notes(x + 12, fy - 21)); }
function ghetto(A, x, fy) { A.boombox(x, fy); if (A.N('music') > 0) A.an(() => A.notes(x + 5, fy - 10)); }
function gitarre(A, x, y) {   // hängt an der Wand; wird gespielt, hält sie die Figur
  const { R, P } = A; A.slot('guitar', 'stand', x + 3, { st: 'guitar' }); const hold = A.N('guitar') > 0; R(x + 2, y, 3, 1, '#4a3020'); P(x + 3, y + 1, '#4a3020');
  if (hold) { R(x + 3, y + 2, 1, 1, '#8a8c92'); return; }
  const b = A.seed & 1 ? '#c8302c' : '#d8842c', d = A.sh(b, -0.3); R(x + 3, y + 2, 1, 7, '#6a3e22'); R(x + 2, y + 1, 3, 2, '#2a1c14'); for (let i = 0; i < 3; i++) P(x + 3, y + 3 + i * 2, '#c4ccd4');
  R(x + 1, y + 9, 5, 3, b); R(x, y + 12, 7, 3, b); R(x + 1, y + 15, 5, 1, d); R(x + 2, y + 10, 3, 1, A.sh(b, 0.25)); R(x + 3, y + 12, 1, 3, '#2a1c14'); R(x + 2, y + 13, 3, 1, '#e8dcc0'); }
function keyboard(A, x, fy) { const { R, P } = A; R(x + 2, fy - 7, 1, 7, '#3a3c44'); R(x + 11, fy - 7, 1, 7, '#3a3c44'); R(x + 3, fy - 4, 8, 1, '#3a3c44'); R(x, fy - 10, 14, 3, '#2a2a30'); R(x + 1, fy - 9, 12, 1, '#f2efe6'); for (let i = 1; i < 13; i += 2) P(x + i + 1, fy - 9, '#1e1c22'); P(x + 2, fy - 10, '#c8302c'); P(x + 4, fy - 10, '#5de870');
  A.slot('keys|music', 'back', x + 7, { st: 'keys', y: fy }); if (A.N('keys') > 0) A.an(() => A.notes(x + 7, fy - 18)); }
function telWand(A, x, y) { const { R, P } = A, c = A.seed & 2 ? '#e8dcc0' : '#d8842c'; R(x, y + 3, 5, 8, c); R(x, y + 3, 5, 1, A.sh(c, 0.2)); R(x + 4, y + 4, 1, 7, A.sh(c, -0.3)); R(x - 1, y + 2, 2, 7, A.sh(c, -0.12)); P(x - 1, y + 2, A.sh(c, 0.15));
  for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) P(x + 1 + i * 2, y + 5 + j * 2, '#5a4a3a');
  for (let j = 0; j < 9; j++) P(x - 1 + (j & 1), y + 11 + j, '#3a3030'); }
function telTisch(A, x, ty) { const { R, P } = A, c = ['#c8302c', '#e8dcc0', '#d8842c'][A.seed % 3]; R(x, ty - 3, 7, 3, c); R(x + 1, ty - 4, 5, 1, A.sh(c, -0.15)); R(x, ty - 5, 7, 1, c); P(x, ty - 6, c); P(x + 6, ty - 6, c); R(x + 2, ty - 2, 3, 1, '#f2efe6'); for (let i = 0; i < 3; i++) P(x + 7 + i, ty - 1 - (i & 1), '#3a3030'); }
function lava(A, x, ty) { const { R, P } = A, c = A.seed & 1 ? '#ff5a8a' : '#ff9a2c'; R(x, ty - 2, 4, 2, '#8a8c92'); R(x + 1, ty - 9, 2, 7, '#3a2a5a'); R(x, ty - 7, 4, 4, '#3a2a5a'); R(x + 1, ty - 10, 2, 1, '#8a8c92');
  A.an(() => { const f = A.blink(0.8, x) % 4; P(x + 1 + (f & 1), ty - 4 - f, c); P(x + 2 - (f & 1), ty - 8 + (f >> 1), c); P(x + 1, ty - 3, c); P(x + 2, ty - 3, c); }); A.lampAt(x + 2, ty - 6, c, 12); }
function bogenlampe(A, x, fy) { const { R, P } = A; R(x, fy - 2, 5, 2, '#5a5c64'); R(x + 2, fy - 22, 1, 20, '#c4ccd4'); for (let i = 0; i < 6; i++) P(x + 3 + i, fy - 23 - (i < 3 ? 1 : 0) + (i > 3 ? i - 3 : 0), '#c4ccd4'); R(x + 7, fy - 21, 5, 3, '#f0e4c6'); R(x + 8, fy - 22, 3, 1, '#f0e4c6');
  const on = A.room && A.room.lit; R(x + 8, fy - 18, 3, 1, on ? '#fff6c0' : '#d8d2b8'); A.lampAt(x + 9, fy - 17, '#ffd890', 30, 0, 'cone'); }
function poster(A, x, y, ks) { A.poster(x, y + 1, ks[A.seed % ks.length]); }
function hirsch(A, x, y) {   // „Röhrender Hirsch“ im Goldrahmen
  const { R, P } = A; R(x, y + 1, 13, 10, '#b8902c'); R(x, y + 1, 13, 1, '#e8c860'); R(x + 1, y + 2, 11, 8, '#e8a050'); R(x + 1, y + 6, 11, 4, '#5a6a3a'); R(x + 1, y + 2, 11, 2, '#f0c070');
  R(x + 5, y + 6, 4, 2, '#4a2a1a'); R(x + 8, y + 4, 1, 3, '#4a2a1a'); P(x + 9, y + 4, '#4a2a1a'); P(x + 8, y + 3, '#4a2a1a'); P(x + 7, y + 3, '#4a2a1a'); P(x + 10, y + 3, '#4a2a1a'); R(x + 5, y + 8, 1, 2, '#4a2a1a'); R(x + 8, y + 8, 1, 2, '#4a2a1a'); P(x + 3, y + 5, '#3a5a2a'); P(x + 2, y + 6, '#3a5a2a'); }
function fotos(A, x, y) { const { R, P } = A, r = A.rnd(A.seed); for (let i = 0; i < 3; i++) { const w = 4 + (i & 1), h = 4 + ((i + 1) & 1), xx = x + i * 5, yy = y + 2 + (i & 1) * 3; R(xx, yy, w, h, i === 1 ? '#c8a040' : '#5e4226'); R(xx + 1, yy + 1, w - 2, h - 2, ['#9cc4d8', '#e8d0a0', '#c4d8b0'][(r() * 3) | 0]); P(xx + 1 + ((w - 2) >> 1), yy + 1, '#eab890'); } }
function kuckuck(A, x, y) { const { R, P } = A, c = '#6a3e22'; R(x + 1, y + 3, 6, 7, c); R(x, y + 2, 8, 1, '#4a2a14'); P(x + 1, y + 1, '#4a2a14'); P(x + 6, y + 1, '#4a2a14'); R(x + 2, y, 4, 1, '#4a2a14'); R(x + 2, y + 5, 4, 3, '#f6f0dc'); P(x + 3, y + 6, '#2a2020'); P(x + 4, y + 5, '#2a2020'); R(x + 3, y + 3, 2, 1, '#2a1c14'); P(x + 2, y + 10, '#c8a040');
  A.an(() => { const s = A.blink(1.4) & 1; R(x + 3 + (s ? 1 : -1), y + 10, 1, 3, '#c8a040'); P(x + 3 + (s ? 1 : -1), y + 13, '#e8c860'); }); R(x + 1, y + 10, 1, 4, '#8a8c92'); R(x + 6, y + 10, 1, 5, '#8a8c92'); R(x + 1, y + 14, 1, 2, '#4a2a14'); R(x + 6, y + 15, 1, 2, '#4a2a14'); }
function regal(A, x, fy) { A.shelf(x, fy, 14, 24, 'books', A.tier > 1 ? '#6a3e22' : '#9a6a3a'); A.front(() => { if (A.seed & 1) { A.R(x + 9, fy - 27, 3, 3, '#3c8a4a'); A.R(x + 9, fy - 25, 3, 1, '#b0603c'); } else { A.R(x + 3, fy - 26, 4, 2, '#c8a040'); } }); }
function gummibaum(A, x, fy) { const { R, P } = A; R(x + 1, fy - 5, 6, 5, '#b0603c'); R(x, fy - 6, 8, 1, '#c87a4c'); R(x + 1, fy - 1, 6, 1, '#8a4a2c'); R(x + 3, fy - 20, 1, 14, '#5a4a2a');
  for (const [a, b, d] of [[-1, -20, 1], [4, -18, 0], [-2, -15, 1], [4, -13, 0], [-1, -10, 1], [4, -8, 0]]) { R(x + a, fy + b, 4, 3, '#2e6a3a'); R(x + a + (d ? 0 : 1), fy + b, 3, 1, '#4c9a54'); } P(x + 3, fy - 22, '#4c9a54'); }
function ampel(A, x, y) { const { R, P } = A; for (let j = 0; j < 7; j++) { P(x + 1 + (j >> 2), y + j, '#e8dcc0'); P(x + 6 - (j >> 2), y + j, '#e8dcc0'); } P(x + 3, y + 2, '#c8a878'); P(x + 4, y + 4, '#c8a878');
  R(x + 1, y + 7, 6, 4, '#c87a4c'); R(x + 1, y + 7, 6, 1, '#e8dcc0'); R(x, y + 6, 8, 1, '#3e8a48'); for (const [a, b] of [[0, 7], [-1, 9], [7, 8], [8, 10], [0, 12], [7, 13], [-1, 14], [8, 15]]) P(x + a, y + b, b & 1 ? '#3e8a48' : '#56a258'); }
function rugF(c1, c2, fringe, kind) { return (A, x, fy, w) => { const { R, P } = A; R(x, fy - 1, w, 1, c1); R(x + 1, fy - 2, w - 2, 1, c1);
  if (kind === 'orient') { for (let i = x + 2; i < x + w - 2; i += 4) { P(i, fy - 1, c2); P(i + 2, fy - 2, '#e8c860'); } R(x, fy - 1, 1, 1, c2); R(x + w - 1, fy - 1, 1, 1, c2); }
  else if (kind === 'flokati') { for (let i = x + 1; i < x + w - 1; i += 2) P(i, fy - 3, c1); for (let i = x + 2; i < x + w - 1; i += 3) P(i, fy - 2, c2); }
  else { for (let i = x + 1; i < x + w - 1; i += 3) R(i, fy - 2, 2, 2, [c1, c2, '#3e68a4', '#d8a430'][((i - x) / 3) & 3]); }
  if (fringe) for (const e of [x - 1, x + w]) { P(e, fy - 1, fringe); } }; }
function ohrensessel(A, x, fy) { const { R, P, sh } = A, c = A.seed & 1 ? '#5a6a3a' : '#7a3a2a', d = sh(c, -0.25), l = sh(c, 0.18);
  R(x + 2, fy - 19, 9, 12, c); R(x + 3, fy - 20, 7, 1, d); R(x + 3, fy - 18, 7, 1, l); R(x, fy - 17, 3, 7, d); R(x + 10, fy - 17, 3, 7, d); R(x, fy - 11, 3, 9, c); R(x + 10, fy - 11, 3, 9, c); R(x + 3, fy - 7, 7, 3, l); R(x + 3, fy - 4, 7, 2, d);
  R(x + 4, fy - 19, 5, 3, '#f6f2e8'); P(x + 4, fy - 16, '#f6f2e8'); P(x + 6, fy - 16, '#f6f2e8'); P(x + 8, fy - 16, '#f6f2e8'); R(x + 1, fy - 1, 2, 1, '#3a2a1a'); R(x + 10, fy - 1, 2, 1, '#3a2a1a');
  A.slot('knit|read|tv|nap|idle', 'sitF', x + 7, { st: 'read', y: fy }); }
function schaukel(A, x, fy) { const { R, P } = A, c = '#9a6a3a', d = A.sh(c, -0.3);
  for (let i = 0; i < 13; i++) P(x + i, fy - 1 - (i < 2 || i > 10 ? 1 : 0), d); R(x + 2, fy - 7, 1, 6, c); R(x + 10, fy - 7, 1, 6, c); R(x + 1, fy - 7, 11, 2, c); R(x + 10, fy - 20, 2, 13, c); for (let j = fy - 18; j < fy - 8; j += 3) R(x + 5, j, 6, 1, d); R(x + 5, fy - 20, 6, 1, c); R(x + 2, fy - 11, 2, 1, c); R(x + 2, fy - 11, 1, 4, c);
  R(x + 4, fy - 9, 6, 2, '#c8302c'); A.slot('knit|read|nap|idle', 'sitF', x + 6, { st: 'read', y: fy }); }
function strickkorb(A, x, fy) { const { R, P } = A; R(x, fy - 5, 7, 5, '#c8a060'); R(x, fy - 5, 7, 1, '#a8803c'); for (let i = x + 1; i < x + 7; i += 2) R(i, fy - 4, 1, 3, '#b8904c'); R(x + 1, fy - 7, 3, 2, '#c8302c'); R(x + 4, fy - 7, 2, 2, '#3e68a4'); P(x + 3, fy - 8, '#e0509a'); R(x + 5, fy - 10, 1, 4, '#c4ccd4'); P(x + 6, fy - 11, '#c4ccd4'); }
function hanteln(A, x, fy) { const { R, P } = A; R(x, fy - 3, 12, 1, '#3a3c44'); R(x + 1, fy - 2, 1, 2, '#3a3c44'); R(x + 10, fy - 2, 1, 2, '#3a3c44');   // Bank
  R(x + 2, fy - 11, 1, 8, '#8a8c92'); R(x + 9, fy - 11, 1, 8, '#8a8c92'); R(x - 2, fy - 12, 16, 1, '#c4ccd4'); R(x - 2, fy - 14, 2, 5, '#2a2a30'); R(x + 12, fy - 14, 2, 5, '#2a2a30'); R(x - 1, fy - 13, 1, 3, '#c8302c'); R(x + 13, fy - 13, 1, 3, '#c8302c');
  R(x + 3, fy - 2, 2, 2, '#2a2a30'); R(x + 5, fy - 2, 2, 1, '#8a8c92'); R(x + 7, fy - 2, 2, 2, '#2a2a30'); }
function rollschuhe(A, x, fy) { const { R, P } = A; for (const o of [0, 5]) { R(x + o, fy - 6, 3, 4, '#f2efe6'); R(x + o, fy - 3, 5, 1, '#f2efe6'); R(x + o, fy - 6, 3, 1, '#e0509a'); P(x + o + 1, fy - 5, '#3fd8f0'); P(x + o, fy - 1, '#e0509a'); P(x + o + 3, fy - 1, '#e0509a'); R(x + o + 4, fy - 4, 1, 1, '#c8302c'); } }
function sporttasche(A, x, fy) { const { R, P } = A; R(x, fy - 5, 10, 5, '#2c58b0'); R(x + 1, fy - 6, 8, 1, '#2c58b0'); R(x, fy - 3, 10, 1, '#f2efe6'); R(x + 3, fy - 8, 1, 2, '#1e1c22'); R(x + 6, fy - 8, 1, 2, '#1e1c22'); R(x + 3, fy - 8, 4, 1, '#1e1c22');
  R(x + 10, fy - 13, 1, 13, '#f2efe6'); R(x + 9, fy - 17, 4, 5, '#c8302c'); R(x + 10, fy - 16, 2, 3, '#f2efe6'); P(x + 13, fy - 2, '#e8f070'); P(x + 13, fy - 3, '#c8d040'); }
function aquarium(A, x, fy) { const { R, P } = A; A.box(x, fy - 8, 15, 8, '#3a3c44'); R(x + 2, fy - 6, 11, 4, '#2a2a30'); R(x, fy - 18, 15, 10, '#2a3a44'); R(x + 1, fy - 17, 13, 8, '#5ab0c8'); R(x + 1, fy - 17, 13, 1, '#8ad0e0'); R(x, fy - 19, 15, 1, '#3a3c44'); R(x + 1, fy - 10, 13, 1, '#d8c890');
  R(x + 3, fy - 14, 1, 4, '#3e8a48'); P(x + 2, fy - 13, '#3e8a48'); R(x + 11, fy - 15, 1, 5, '#56a258'); P(x + 12, fy - 13, '#56a258'); R(x + 7, fy - 12, 3, 2, '#8a8c92');
  A.an(() => { const t = A.T(); for (let i = 0; i < 3; i++) { const fx = x + 2 + Math.round((Math.sin(t * (0.4 + i * 0.13) + i * 2) * 0.5 + 0.5) * 10), fy2 = fy - 16 + i * 2; P(fx, fy2, ['#ff8a3c', '#f0c82c', '#e0509a'][i]); P(fx + (Math.cos(t * (0.4 + i * 0.13) + i * 2) > 0 ? -1 : 1), fy2, ['#ff8a3c', '#f0c82c', '#e0509a'][i]); } const b = A.blink(2) % 6; P(x + 9, fy - 11 - b, '#d8f0f8'); });
  A.lampAt(x + 7, fy - 14, '#6ad0e8', 16); }
function vogel(A, x, fy) { const { R, P } = A; R(x + 3, fy - 13, 1, 13, '#8a8c92'); R(x + 1, fy - 1, 5, 1, '#8a8c92'); R(x - 1, fy - 22, 9, 1, '#c8a040'); for (let i = 0; i < 9; i += 2) R(x - 1 + i, fy - 27, 1, 5, '#c8a040'); R(x, fy - 28, 7, 1, '#c8a040'); R(x + 2, fy - 29, 3, 1, '#c8a040'); P(x + 3, fy - 30, '#c8a040'); R(x - 1, fy - 14, 9, 1, '#c8a040');
  A.an(() => { const h = A.blink(0.9, x) % 5 === 0 ? 1 : 0, c = A.seed & 1 ? '#5ac85a' : '#4a9ae0'; R(x + 2, fy - 25 - h, 3, 2, c); P(x + 4, fy - 26 - h, '#f2ee40'); P(x + 5, fy - 26 - h, '#e8a040'); P(x + 1, fy - 24 - h, A.sh(c, -0.3)); }); R(x, fy - 23, 7, 1, '#9a6a3a'); }
function mikro(A, x, ty) { const { R, P } = A; R(x, ty - 6, 10, 6, '#e8e4d8'); R(x, ty - 6, 10, 1, '#f6f2e8'); R(x + 1, ty - 5, 6, 4, '#3a3c44'); R(x + 8, ty - 5, 1, 4, '#8a8c92'); P(x + 8, ty - 5, '#5de870'); }
function kaffee(A, x, ty) { const { R, P } = A; R(x, ty - 9, 5, 9, '#2a2a30'); R(x, ty - 9, 5, 2, '#c8302c'); R(x + 1, ty - 5, 3, 4, '#c8d8e0'); R(x + 1, ty - 3, 3, 2, '#5a3a22'); P(x + 4, ty - 7, '#5de870'); if (A.N('eat') + A.N('cook') > 0) A.an(() => { const f = A.blink(2) % 3; P(x + 2, ty - 11 - f, 'rgba(255,255,255,.7)'); }); }
function kuechenradio(A, x, ty) { const { R, P } = A; R(x, ty - 5, 8, 5, '#d8842c'); R(x + 1, ty - 4, 3, 3, '#5a3a22'); for (let j = 0; j < 3; j++) R(x + 1, ty - 4 + j, 3, 1, j & 1 ? '#7a5a3a' : '#5a3a22'); R(x + 5, ty - 4, 2, 1, '#f2efe6'); P(x + 6, ty - 2, '#2a2a30'); R(x + 7, ty - 9, 1, 4, '#c4ccd4'); }
function wein(A, x, fy) { const { R, P } = A; A.box(x, fy - 14, 11, 14, '#6a3e22'); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { R(x + 1 + i * 3, fy - 13 + j * 4, 3, 3, '#3a2214'); P(x + 2 + i * 3, fy - 12 + j * 4, (i + j) % 3 ? '#7c1c30' : '#2e6a3a'); } }
function burg(A, x, fy) { const { R, P } = A; R(x, fy - 7, 13, 7, '#8a8c92'); R(x, fy - 9, 3, 2, '#8a8c92'); R(x + 10, fy - 9, 3, 2, '#8a8c92'); R(x + 5, fy - 11, 3, 4, '#8a8c92'); R(x + 5, fy - 4, 3, 4, '#3a3c44'); P(x + 1, fy - 10, '#8a8c92'); P(x + 11, fy - 10, '#8a8c92'); R(x + 6, fy - 15, 1, 4, '#4a3020'); R(x + 7, fy - 15, 3, 2, '#c8302c'); R(x, fy - 7, 13, 1, '#a8aab0'); P(x + 2, fy - 5, '#3a3c44'); P(x + 10, fy - 5, '#3a3c44'); }
function puppenhaus(A, x, fy) { const { R, P } = A; R(x, fy - 9, 12, 9, '#f6d2e0'); for (let j = 0; j < 5; j++) R(x + j, fy - 10 - j, 12 - j * 2, 1, '#e0509a'); R(x + 2, fy - 7, 3, 3, '#bfe4f4'); R(x + 7, fy - 7, 3, 3, '#bfe4f4'); R(x + 5, fy - 4, 2, 4, '#c8642a'); R(x, fy - 1, 12, 1, '#c8a0b0'); }
function modellautos(A, x, y) { const { R, P } = A; for (const j of [6, 12]) { R(x, y + j, 15, 1, '#8a5a34'); R(x, y + j + 1, 15, 1, '#5a3a22'); } const cs = ['#c8302c', '#f0c82c', '#2c58b0', '#2e8a44', '#f2efe6', '#e07a2c']; for (let k = 0; k < 4; k++) { const cx = x + 1 + (k & 1) * 7, cy = y + (k < 2 ? 6 : 12), c = cs[(A.seed + k) % 6]; R(cx, cy - 2, 5, 2, c); R(cx + 1, cy - 3, 3, 1, A.sh(c, 0.2)); P(cx + 1, cy - 1, '#1e1c22'); P(cx + 3, cy - 1, '#1e1c22'); } }
function angel(A, x, y) { const { R, P } = A; for (let i = 0; i < 16; i++) P(x + i, y + 3 + (i >> 3), i < 4 ? '#3a2a1a' : '#8a8c92'); R(x + 3, y + 4, 2, 2, '#c4ccd4'); for (let j = 0; j < 4; j++) P(x + 15, y + 5 + j, '#d8d8d0'); P(x + 15, y + 9, '#c8302c');
  R(x + 2, y + 7, 11, 6, '#7a4e2c'); R(x + 3, y + 8, 9, 4, '#a87444'); R(x + 4, y + 9, 6, 2, '#8aa0a8'); R(x + 10, y + 8, 2, 4, '#8aa0a8'); P(x + 5, y + 9, '#1e1c22'); R(x + 5, y + 10, 4, 1, '#c8d8e0'); }
function staffelei(A, x, fy) { const { R, P } = A; R(x + 1, fy - 22, 1, 22, '#9a6a3a'); R(x + 9, fy - 22, 1, 22, '#9a6a3a'); R(x + 5, fy - 24, 1, 24, '#7a4e2c'); R(x, fy - 9, 11, 1, '#7a4e2c'); R(x + 1, fy - 20, 9, 11, '#f6f2e8'); R(x + 2, fy - 19, 7, 3, '#7ab4dc'); R(x + 2, fy - 16, 7, 4, '#5e8a5a'); R(x + 3, fy - 18, 2, 2, '#f0c82c'); R(x + 5, fy - 14, 3, 2, '#c8302c'); P(x + 7, fy - 17, '#e0509a'); }
function dart(A, x, y) { const { R, P } = A; R(x + 1, y + 1, 7, 9, '#5e4226'); R(x, y + 2, 9, 7, '#5e4226'); R(x + 2, y + 2, 5, 7, '#1e1c22'); R(x + 1, y + 3, 7, 5, '#1e1c22'); R(x + 3, y + 3, 3, 5, '#e8dcc0'); R(x + 2, y + 4, 5, 3, '#e8dcc0'); P(x + 4, y + 5, '#c8302c'); P(x + 3, y + 4, '#2e8a44'); P(x + 5, y + 6, '#2e8a44'); R(x + 5, y + 3, 2, 1, '#f0c82c'); R(x + 2, y + 6, 1, 2, '#3e68a4'); }
function wuerfel(A, x, ty) { const { R, P } = A; R(x, ty - 3, 3, 3, '#1e1c22'); P(x, ty - 3, '#c8302c'); P(x + 1, ty - 3, '#f0c82c'); P(x + 2, ty - 3, '#2e8a44'); P(x, ty - 2, '#3e68a4'); P(x + 1, ty - 2, '#f2efe6'); P(x + 2, ty - 2, '#e07a2c'); P(x + 1, ty - 1, '#c8302c'); }
function pokal(A, x, y) { const { R, P } = A; R(x, y + 11, 9, 1, '#6a3e22'); R(x, y + 12, 9, 1, '#4a2a14'); R(x + 3, y + 9, 3, 2, '#5a3a22'); R(x + 4, y + 7, 1, 2, '#c8a040'); R(x + 2, y + 3, 5, 4, '#e8c860'); R(x + 1, y + 3, 1, 2, '#c8a040'); R(x + 7, y + 3, 1, 2, '#c8a040'); P(x + 3, y + 4, '#fff6c0'); R(x + 3, y + 1, 3, 2, '#f2efe6'); P(x + 4, y, '#f2efe6'); P(x + 4, y + 2, '#c8302c'); }
function werkzeugwand(A, x, y) { A.toolwall(x, y + 2, 16, 11); }
function disko(A, x, y) { const { R, P } = A; R(x + 3, y, 1, 4, '#8a8c92'); R(x + 1, y + 4, 5, 5, '#c4ccd4'); R(x, y + 5, 7, 3, '#c4ccd4'); A.an(() => { const f = A.blink(2) % 4; P(x + 1 + f, y + 5 + (f & 1), '#fff'); P(x + 5 - f, y + 7 - (f & 1), '#e8f0ff'); if (A.room && A.room.lit) for (let i = 0; i < 3; i++) P(x - 6 + ((f * 7 + i * 11) % 20), y + 12 + ((f * 3 + i * 5) % 14), ['#ff4fa6', '#3fd8f0', '#f2ee40'][i]); }); }
function teddyK(A, x, fy) { A.teddy(x + 1, fy); A.toysAt(x + 7, fy, A.seed); }
function typewriter(A, x, ty) { const { R, P } = A; R(x, ty - 4, 10, 4, '#3a5a4a'); R(x + 1, ty - 2, 8, 1, '#1e1c22'); for (let i = 0; i < 4; i++) P(x + 1 + i * 2, ty - 2, '#e8dcc0'); R(x + 1, ty - 6, 8, 2, '#2a2a30'); R(x + 3, ty - 9, 4, 3, '#f6f2e8'); }

// ---------- Katalog ----------
// grp: Gruppe (tv, sitz, musik, licht, deko, pflanze, sport, kind, kueche, tier, hobby, teppich); prio: wer zuerst einen Platz bekommt; h: Höhe (für Wand-Freiraum)
const KAT = [
  { id: 'tv_sw', name: L('Schwarzweiß-Fernseher', 'Black-and-white TV'), laden: EL, preis: 2, platz: 'boden', raum: LIV, w: 13, h: 24, grp: 'tv', prio: 100, draw: bwTV },
  { id: 'tv_farb', name: L('Farbfernseher', 'Colour TV'), laden: EL, preis: 3, platz: 'boden', raum: LIV, w: 16, h: 28, grp: 'tv', prio: 101, draw: colTV },
  { id: 'tv_truhe', name: L('Fernsehtruhe', 'TV console cabinet'), laden: ['moebelhaus', 'grossmarkt'], preis: 4, platz: 'boden', raum: LIV, w: 20, h: 26, grp: 'tv', prio: 102, draw: chestTV },
  { id: 'videorekorder', name: L('Videorekorder', 'VCR'), laden: EL.concat(['videothek']), preis: 3, platz: 'tv', raum: LIV, w: 11, h: 4, grp: 'tv2', prio: 90, draw: vcr },
  { id: 'spielkonsole', name: L('Spielkonsole', 'Games console'), laden: EL, preis: 2, platz: 'boden', raum: ['kidroom', 'living', 'flat', 'trailer'], w: 14, h: 7, grp: 'kind', prio: 60, draw: konsole },
  { id: 'heimcomputer', name: L('Heimcomputer', 'Home computer'), laden: EL, preis: 3, platz: 'boden', raum: ['study', 'kidroom', 'flat', 'bedroom'], w: 26, h: 20, grp: 'hobby', prio: 85, draw: heimcomputer },
  { id: 'plattenspieler', name: L('Plattenspieler', 'Record player'), laden: MUS.concat(EL), preis: 2, platz: 'boden', raum: ['living', 'flat', 'study', 'bedroom', 'trailer'], w: 13, h: 15, grp: 'musik', prio: 80, draw: plattenspieler },
  { id: 'stereoanlage', name: L('Stereo-Turm', 'Hi-fi stack'), laden: EL, preis: 3, platz: 'boden', raum: ['living', 'flat', 'bedroom', 'study'], w: 18, h: 18, grp: 'musik', prio: 82, draw: stereoturm },
  { id: 'kassettenrekorder', name: L('Ghettoblaster', 'Boombox'), laden: EL.concat(['kiosk']), preis: 1, platz: 'boden', raum: ['kidroom', 'flat', 'trailer', 'bedroom', 'living', 'study'], w: 11, h: 11, grp: 'musik', prio: 70, draw: ghetto },
  { id: 'gitarre', name: L('Gitarre', 'Guitar'), laden: MUS, preis: 2, platz: 'wand', raum: ['bedroom', 'study', 'kidroom', 'living', 'flat', 'trailer'], w: 7, h: 16, grp: 'musik', prio: 75, draw: gitarre },
  { id: 'keyboard', name: L('Keyboard', 'Synth keyboard'), laden: MUS, preis: 3, platz: 'boden', raum: ['study', 'bedroom', 'kidroom', 'living', 'flat'], w: 14, h: 10, grp: 'musik', prio: 72, draw: keyboard },
  { id: 'telefon_wand', name: L('Wandtelefon', 'Wall telephone'), laden: EL.concat(['gemischt']), preis: 1, platz: 'wand', raum: KIT.concat(['living']), w: 6, h: 20, grp: 'kueche', prio: 66, draw: telWand },
  { id: 'telefon_tisch', name: L('Tastentelefon', 'Push-button phone'), laden: EL, preis: 1, platz: 'tisch', raum: ['living', 'bedroom', 'flat', 'study', 'trailer'], w: 10, h: 6, grp: 'deko', prio: 50, draw: telTisch },
  { id: 'lavalampe', name: L('Lavalampe', 'Lava lamp'), laden: KIO.concat(['grossmarkt']), preis: 1, platz: 'tisch', raum: ['bedroom', 'kidroom', 'flat', 'living', 'study', 'trailer'], w: 4, h: 10, grp: 'licht', prio: 55, draw: lava },
  { id: 'stehlampe', name: L('Bogenlampe', 'Arc floor lamp'), laden: MOE, preis: 2, platz: 'boden', raum: ['living', 'study', 'flat'], w: 12, h: 24, grp: 'licht', prio: 45, draw: bogenlampe },
  { id: 'poster_band', name: L('Band-Poster', 'Band poster'), laden: KIO, preis: 1, platz: 'wand', raum: ['kidroom', 'bedroom', 'flat', 'study', 'trailer'], w: 11, h: 13, grp: 'deko', prio: 40, draw: (A, x, y) => poster(A, x, y, [0, 1, 3]) },
  { id: 'poster_film', name: L('Film-Poster', 'Movie poster'), laden: ['videothek', 'kiosk'], preis: 1, platz: 'wand', raum: ['kidroom', 'bedroom', 'flat', 'study', 'trailer', 'living'], w: 11, h: 13, grp: 'deko', prio: 39, draw: (A, x, y) => poster(A, x, y, [2, 4, 5]) },
  { id: 'bild_hirsch', name: L('Röhrender Hirsch', 'Stag painting'), laden: MOE, preis: 2, platz: 'wand', raum: ['living', 'bedroom', 'flat', 'kitchen'], w: 13, h: 11, grp: 'deko', prio: 38, draw: hirsch },
  { id: 'fotowand', name: L('Familienfotos', 'Family photos'), laden: GEM, preis: 1, platz: 'wand', raum: ['living', 'bedroom', 'kitchen', 'flat', 'trailer'], w: 15, h: 10, grp: 'deko', prio: 37, draw: fotos },
  { id: 'kuckucksuhr', name: L('Kuckucksuhr', 'Cuckoo clock'), laden: MOE.concat(['gemischt']), preis: 2, platz: 'wand', raum: ['living', 'kitchen', 'flat', 'bedroom'], w: 8, h: 17, grp: 'deko', prio: 36, draw: kuckuck },
  { id: 'buecherregal', name: L('Bücherregal', 'Bookcase'), laden: MOE.concat(BAU), preis: 2, platz: 'boden', raum: ['study', 'living', 'bedroom', 'flat'], w: 14, h: 27, grp: 'hobby', prio: 62, draw: regal },
  { id: 'gummibaum', name: L('Gummibaum', 'Rubber plant'), laden: BAU, preis: 1, platz: 'boden', raum: ['living', 'study', 'bedroom', 'flat', 'kitchen'], w: 8, h: 23, grp: 'pflanze', prio: 30, draw: gummibaum },
  { id: 'blumenampel', name: L('Blumenampel aus Makramee', 'Macramé plant hanger'), laden: BAU, preis: 1, platz: 'decke', raum: ['kitchen', 'living', 'bedroom', 'flat', 'trailer', 'study'], w: 9, h: 16, grp: 'pflanze', prio: 31, draw: ampel },
  { id: 'teppich_flicken', name: L('Flickenteppich', 'Rag rug'), laden: GEM, preis: 1, platz: 'teppich', raum: ALL, w: 0, h: 2, grp: 'teppich', prio: 20, draw: rugF('#c8642a', '#2e8a44', '#e8dcc0', 'flicken') },
  { id: 'teppich_flokati', name: L('Flokati-Teppich', 'Flokati rug'), laden: MOE, preis: 2, platz: 'teppich', raum: ALL, w: 0, h: 3, grp: 'teppich', prio: 21, draw: rugF('#f2ecd8', '#d8d0b8', null, 'flokati') },
  { id: 'teppich_orient', name: L('Perserteppich', 'Persian rug'), laden: MOE, preis: 3, platz: 'teppich', raum: ALL, w: 0, h: 2, grp: 'teppich', prio: 22, draw: rugF('#8a1c2c', '#1e2a5a', '#e8dcc0', 'orient') },
  { id: 'ohrensessel', name: L('Ohrensessel', 'Wingback chair'), laden: MOE, preis: 3, platz: 'boden', raum: ['living', 'flat', 'study', 'bedroom'], w: 13, h: 20, grp: 'sitz', prio: 88, draw: ohrensessel },
  { id: 'schaukelstuhl', name: L('Schaukelstuhl', 'Rocking chair'), laden: MOE, preis: 2, platz: 'boden', raum: ['living', 'flat', 'bedroom', 'study'], w: 13, h: 20, grp: 'sitz', prio: 87, draw: schaukel },
  { id: 'strickkorb', name: L('Strickkorb', 'Knitting basket'), laden: GEM, preis: 1, platz: 'boden', raum: ['living', 'flat', 'bedroom'], w: 7, h: 11, grp: 'hobby', prio: 52, draw: strickkorb },
  { id: 'hantelbank', name: L('Hantelbank', 'Weight bench'), laden: SPO, preis: 2, platz: 'boden', raum: ['bedroom', 'study', 'kidroom', 'flat', 'trailer'], w: 16, h: 14, grp: 'sport', prio: 48, draw: (A, x, fy) => hanteln(A, x + 2, fy) },
  { id: 'rollschuhe', name: L('Rollschuhe', 'Roller skates'), laden: SPO, preis: 1, platz: 'boden', raum: ['kidroom', 'bedroom', 'flat', 'trailer'], w: 10, h: 6, grp: 'sport', prio: 35, draw: rollschuhe },
  { id: 'sporttasche', name: L('Sporttasche mit Tennisschläger', 'Gym bag and racket'), laden: SPO, preis: 1, platz: 'boden', raum: ['bedroom', 'kidroom', 'flat', 'study', 'trailer'], w: 14, h: 17, grp: 'sport', prio: 34, draw: sporttasche },
  { id: 'aquarium', name: L('Aquarium', 'Fish tank'), laden: ZOO, preis: 2, platz: 'boden', raum: ['living', 'study', 'flat', 'kidroom'], w: 15, h: 19, grp: 'tier', prio: 58, draw: aquarium },
  { id: 'vogelkaefig', name: L('Wellensittich im Käfig', 'Budgie in a cage'), laden: ZOO, preis: 2, platz: 'boden', raum: ['living', 'kitchen', 'flat', 'trailer'], w: 9, h: 30, grp: 'tier', prio: 57, draw: (A, x, fy) => vogel(A, x + 1, fy) },
  { id: 'mikrowelle', name: L('Mikrowelle', 'Microwave'), laden: EL, preis: 3, platz: 'tisch', raum: KIT, w: 10, h: 6, grp: 'kueche', prio: 64, draw: mikro },
  { id: 'kaffeemaschine', name: L('Kaffeemaschine', 'Coffee maker'), laden: EL.concat(['gemischt']), preis: 1, platz: 'tisch', raum: KIT, w: 5, h: 11, grp: 'kueche', prio: 63, draw: kaffee },
  { id: 'kuechenradio', name: L('Küchenradio', 'Kitchen radio'), laden: EL.concat(['gemischt']), preis: 1, platz: 'tisch', raum: KIT, w: 8, h: 9, grp: 'kueche', prio: 61, draw: kuechenradio },
  { id: 'weinregal', name: L('Weinregal', 'Wine rack'), laden: MOE.concat(['grossmarkt']), preis: 2, platz: 'boden', raum: ['kitchen', 'living', 'flat'], w: 11, h: 14, grp: 'kueche', prio: 44, draw: wein },
  { id: 'ritterburg', name: L('Ritterburg', 'Toy castle'), laden: GEM.concat(['spielwaren']), preis: 1, platz: 'boden', raum: ['kidroom', 'flat', 'living', 'trailer'], w: 13, h: 15, grp: 'kind', prio: 54, draw: burg },
  { id: 'puppenhaus', name: L('Puppenhaus', 'Dollhouse'), laden: GEM.concat(['spielwaren']), preis: 2, platz: 'boden', raum: ['kidroom', 'flat', 'living', 'trailer'], w: 12, h: 15, grp: 'kind', prio: 53, draw: puppenhaus },
  { id: 'teddy', name: L('Teddy und Bauklötze', 'Teddy and blocks'), laden: GEM.concat(['spielwaren']), preis: 1, platz: 'boden', raum: ['kidroom', 'flat', 'living', 'trailer'], w: 22, h: 10, grp: 'kind', prio: 51, draw: teddyK },
  { id: 'modellautos', name: L('Modellauto-Sammlung', 'Model car collection'), laden: GEM.concat(['spielwaren']), preis: 2, platz: 'wand', raum: ['study', 'kidroom', 'bedroom', 'flat', 'living'], w: 15, h: 13, grp: 'hobby', prio: 42, draw: modellautos },
  { id: 'angel', name: L('Angelrute mit Trophäe', 'Fishing rod and trophy'), laden: BAU.concat(['sport']), preis: 1, platz: 'wand', raum: ['study', 'living', 'bedroom', 'flat', 'trailer'], w: 16, h: 13, grp: 'hobby', prio: 41, draw: angel },
  { id: 'staffelei', name: L('Staffelei', 'Easel'), laden: BAU.concat(['gemischt']), preis: 2, platz: 'boden', raum: ['study', 'bedroom', 'flat', 'living'], w: 11, h: 24, grp: 'hobby', prio: 47, draw: staffelei },
  { id: 'dartscheibe', name: L('Dartscheibe', 'Dartboard'), laden: SPO.concat(['gemischt']), preis: 1, platz: 'wand', raum: ['study', 'living', 'kidroom', 'flat', 'trailer', 'bedroom'], w: 9, h: 11, grp: 'sport', prio: 33, draw: dart },
  { id: 'zauberwuerfel', name: L('Zauberwürfel', 'Puzzle cube'), laden: KIO, preis: 1, platz: 'tisch', raum: ['kidroom', 'study', 'flat', 'living', 'bedroom', 'trailer'], w: 4, h: 3, grp: 'kind', prio: 29, draw: wuerfel },
  { id: 'kegelpokal', name: L('Kegel-Pokal', 'Bowling trophy'), laden: ['gemischt'], preis: 1, platz: 'wand', raum: ['living', 'study', 'kitchen', 'flat', 'trailer'], w: 9, h: 13, grp: 'hobby', prio: 32, draw: pokal },
  { id: 'werkzeugwand', name: L('Werkzeugwand', 'Tool pegboard'), laden: BAU, preis: 2, platz: 'wand', raum: ['study', 'trailer', 'flat', 'kitchen'], w: 16, h: 13, grp: 'hobby', prio: 43, draw: werkzeugwand },
  { id: 'diskokugel', name: L('Diskokugel', 'Mirror ball'), laden: KIO.concat(['grossmarkt']), preis: 2, platz: 'decke', raum: ['kidroom', 'bedroom', 'flat', 'living', 'trailer'], w: 7, h: 9, grp: 'licht', prio: 27, draw: disko },
  { id: 'schreibmaschine', name: L('Schreibmaschine', 'Typewriter'), laden: EL.concat(['gemischt']), preis: 2, platz: 'tisch', raum: ['study', 'flat', 'bedroom', 'living'], w: 10, h: 9, grp: 'hobby', prio: 46, draw: typewriter },
];
const BY = {}; KAT.forEach((k, i) => { k.n = i; BY[k.id] = k; });
const LG = () => (window.LANG === 'en' ? 'en' : 'de');

// ---------- Spielstand ----------
const S = () => (window.G && G.S) || null;
const store = () => { const s = S(); if (!s) return null; if (!s.dinge || typeof s.dinge !== 'object') s.dinge = {}; return s.dinge; };
const now = () => { const s = S(); return s ? (s.day || 0) + (s.time || 0) : 0; };
const members = hh => { const s = S(); return s ? s.people.filter(p => p.hh === hh) : []; };
const rnd = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const WL = { arm: 0, knapp: 0.5, normal: 1, wohlhabend: 2, reich: 2 };
function tierOfHH(ps) { const ad = ps.filter(p => p.age >= 18); if (!ad.length) return 1; let v = 0; for (const p of ad) { let w = 'normal'; try { w = window.SIM && SIM.wealthOf ? SIM.wealthOf(p) : p.wealth || 'normal'; } catch (e) { /* egal */ } v += WL[w] != null ? WL[w] : 1; } return Math.round(v / ad.length); }

// Start-Besitz: einmalig aus den Bewohnern abgeleitet (fest per Haushalts-ID)
function startSet(hh, ps) {
  const r = rnd((hh * 7919 + 13) | 0), tier = tierOfHH(ps), out = new Set(), int = new Set(), tr = new Set(); let maxAge = 0, minAge = 99; const kids = ps.filter(p => p.age < 13).length, teens = ps.filter(p => p.age >= 13 && p.age < 19).length;
  for (const p of ps) { (p.interests || []).forEach(i => int.add(i)); (p.traits || []).forEach(t => tr.add(t)); maxAge = Math.max(maxAge, p.age || 0); minAge = Math.min(minAge, p.age || 0); }
  const t = getHomeType(ps), small = t === 'studentenheim' || t === 'seniorenheim' || t === 'wohnwagen';
  const add = id => out.add(id), ch = q => r() < q;
  // Fernseher nach Wohlstand
  if (tier >= 2) add(ch(0.55) ? 'tv_truhe' : 'tv_farb'); else if (tier >= 1) add(ch(0.85) ? 'tv_farb' : 'tv_sw'); else if (ch(0.75)) add('tv_sw');
  if (tier >= 2 || (tier >= 1 && int.has('film') && ch(0.6))) add('videorekorder');
  if (tier >= 1 || ch(0.35)) add('telefon_wand'); if (tier >= 2 || (int.has('klatsch') && tier >= 1)) add('telefon_tisch');
  if (tier >= 1 && ch(0.7)) add('kaffeemaschine'); if (tier >= 2 && ch(0.6)) add('mikrowelle'); if (ch(0.45)) add('kuechenradio');
  // Musik
  if (int.has('musik') || int.has('tanz')) { if (maxAge >= 45 && minAge >= 30) add('plattenspieler'); else if (tier >= 1) add(ch(0.5) ? 'stereoanlage' : 'plattenspieler'); else add('kassettenrekorder'); if (ch(0.55)) add('gitarre'); if (tier >= 2 && ch(0.4)) add('keyboard'); if (minAge < 30) add('poster_band'); }
  else if (tier >= 1 && ch(0.35)) add(maxAge >= 50 ? 'plattenspieler' : 'stereoanlage');
  if (teens && ch(0.7)) add('kassettenrekorder'); if (teens) add(ch(0.5) ? 'poster_band' : 'poster_film');
  // Hobbys
  if (int.has('lesen')) add('buecherregal'); if (int.has('film') || int.has('duester')) add('poster_film'); if (int.has('arcade')) { add('spielkonsole'); if (tier >= 1 && ch(0.6)) add('heimcomputer'); }
  if (int.has('sport')) add(ch(0.5) ? 'hantelbank' : 'sporttasche'); if (int.has('sport') && minAge < 30 && ch(0.5)) add('rollschuhe'); if (int.has('angeln')) add('angel'); if (int.has('kunst')) add('staffelei');
  if (int.has('natur')) add(ch(0.5) ? 'gummibaum' : 'blumenampel'); if (int.has('autos')) add('modellautos'); if (int.has('kegeln')) add('kegelpokal'); if (int.has('basteln')) add('werkzeugwand');
  if ((int.has('trinken') || tr.has('geniesser')) && tier >= 1) add('weinregal'); if (int.has('trinken') && ch(0.5)) add('dartscheibe'); if (int.has('tanz') && ch(0.5)) add('diskokugel');
  if (int.has('tiere') || tr.has('tierlieb')) add(ch(0.5) ? 'aquarium' : 'vogelkaefig');
  if (int.has('lesen') && tier >= 1 && maxAge >= 40 && ch(0.4)) add('schreibmaschine');
  // Alter
  if (maxAge >= 60) { add(tier >= 1 && ch(0.6) ? 'ohrensessel' : 'schaukelstuhl'); if (ch(0.65)) add('strickkorb'); if (ch(0.6)) add('kuckucksuhr'); if (ch(0.5)) add('bild_hirsch'); if (ch(0.5)) add('blumenampel'); }
  if (minAge >= 16 && minAge < 32 && ch(0.35)) add('lavalampe'); if (minAge < 30 && ps.length === 1 && ch(0.3)) add('zauberwuerfel');
  // Kinder
  if (kids) { add('teddy'); add(r() < 0.5 ? 'ritterburg' : 'puppenhaus'); if (kids > 1 && ch(0.5)) add('ritterburg'); if (tier >= 1 && ch(0.4)) add('spielkonsole'); }
  if (ps.length > 1 && ch(0.7)) add('fotowand');
  // Wohnliches nach Wohlstand
  if (tier >= 2) { add(ch(0.6) ? 'teppich_orient' : 'teppich_flokati'); if (ch(0.6)) add('stehlampe'); if (ch(0.5)) add('gummibaum'); if (!out.has('ohrensessel') && maxAge >= 40 && ch(0.4)) add('ohrensessel'); }
  else if (tier >= 1) { if (ch(0.5)) add(ch(0.5) ? 'teppich_flokati' : 'teppich_flicken'); if (ch(0.3)) add('stehlampe'); if (ch(0.35)) add('gummibaum'); }
  else if (ch(0.5)) add('teppich_flicken');
  // Arme Haushalte: wenig Zeug (Fernseher bleibt das Wichtigste)
  let ids = [...out]; const cap = tier >= 2 ? 99 : tier >= 1 ? 14 : small ? 5 : 7; if (ids.length > cap) ids = ids.sort((a, b) => BY[b].prio - BY[a].prio).slice(0, cap);
  return ids;
}
function getHomeType(ps) { try { const s = S(), h = ps[0] && s.b.find(b => b.id === ps[0].home); return h ? h.t : ''; } catch (e) { return ''; } }

let ver = 1;
function of(hh) {   // Besitz eines Haushalts (legt den Start-Besitz einmalig an)
  const st = store(); if (!st || !hh) return []; let L0 = st[hh];
  if (!Array.isArray(L0)) { const ps = members(hh); if (!ps.length) return []; L0 = st[hh] = startSet(hh, ps).map(i => ({ i, z: -1 })); ver++; }
  return L0.filter(e => e && BY[e.i]);
}
function has(hh, id) { return of(hh).some(e => e.i === id); }
function add(hh, id, o) {
  if (!BY[id] || !hh) return false; const L0 = of(hh), st = store(); if (!st) return false; if (!st[hh]) st[hh] = L0;
  if (L0.some(e => e.i === id)) return false;
  // Ersetzen innerhalb derselben Gruppe (neuer Fernseher ersetzt den alten, neuer Teppich den alten)
  const k = BY[id]; if (k.grp === 'tv' || k.grp === 'teppich') st[hh] = st[hh].filter(e => !BY[e.i] || BY[e.i].grp !== k.grp);
  st[hh].push({ i: id, z: o && o.start ? -1 : now() }); ver++;
  try { window.HAUS && HAUS.dirty && HAUS.dirty(); } catch (e) { /* egal */ }
  return true;
}
function remove(hh, id) { const st = store(); if (!st || !st[hh]) return false; const n = st[hh].length; st[hh] = st[hh].filter(e => e.i !== id); if (st[hh].length !== n) { ver++; try { window.HAUS && HAUS.dirty && HAUS.dirty(); } catch (e) { /* egal */ } return true; } return false; }
const isNew = e => e && e.z >= 0 && now() - e.z < 1;   // neu gekauft: glänzt einen Spieltag lang
// Kauf-Ziele für eine Person: passende Dinge, die der Haushalt noch nicht hat (beste zuerst)
function wuensche(p, n) {
  if (!p || !p.hh) return []; const own = new Set(of(p.hh).map(e => e.i)), int = new Set(p.interests || []), tier = tierOfHH(members(p.hh)), sc = [];
  const fit = { musik: ['plattenspieler', 'stereoanlage', 'kassettenrekorder', 'gitarre', 'keyboard', 'poster_band'], tanz: ['diskokugel', 'kassettenrekorder', 'rollschuhe'], film: ['videorekorder', 'tv_farb', 'poster_film'], arcade: ['spielkonsole', 'heimcomputer'], lesen: ['buecherregal', 'ohrensessel', 'schreibmaschine'], sport: ['hantelbank', 'sporttasche', 'rollschuhe'], natur: ['gummibaum', 'blumenampel'], tiere: ['aquarium', 'vogelkaefig'], angeln: ['angel'], kunst: ['staffelei', 'bild_hirsch'], autos: ['modellautos'], kegeln: ['kegelpokal'], basteln: ['werkzeugwand'], trinken: ['weinregal', 'dartscheibe'], essen: ['mikrowelle', 'kaffeemaschine', 'kuechenradio'], klatsch: ['telefon_tisch', 'telefon_wand'], duester: ['lavalampe', 'poster_film'], shopping: ['lavalampe', 'teppich_flokati', 'stehlampe'], ruhe: ['ohrensessel', 'gummibaum'] };
  const tvRank = ['tv_sw', 'tv_farb', 'tv_truhe']; let tvHave = -1; for (const e of of(p.hh)) tvHave = Math.max(tvHave, tvRank.indexOf(e.i));
  for (const k of KAT) { if (own.has(k.id)) continue; let s = 0; for (const i in fit) if (int.has(i) && fit[i].includes(k.id)) s += 3;
    if (k.grp === 'tv') { const r = tvRank.indexOf(k.id); if (r <= tvHave) continue; s += tvHave < 0 ? 5 : 2; }
    if (k.grp === 'kind' && !(p.age < 16 || members(p.hh).some(q => q.age < 13))) continue; if (k.id === 'strickkorb' && p.age < 50) continue; if (k.id === 'videorekorder' && tvHave < 1) continue;
    if (k.preis > tier + 2) s -= 2; if (s > 0) sc.push([s - k.preis * 0.3, k.id]); }
  return sc.sort((a, b) => b[0] - a[0]).slice(0, n || 5).map(x => x[1]);
}
function ensureAll() { const s = S(); if (!s) return 0; let n = 0; const seen = new Set(); for (const p of s.people) if (p.hh && !seen.has(p.hh)) { seen.add(p.hh); const st = store(); if (!Array.isArray(st[p.hh])) { of(p.hh); n++; } } return n; }

window.DINGE = { KAT, get: id => BY[id] || null, name: id => (BY[id] ? BY[id].name[LG()] : id), of, has, add, remove, isNew, wuensche, ensureAll, tier: hh => tierOfHH(members(hh)), get ver() { return ver; }, startSet };
})();
