// K3-P3 – Fogwick, Grafik Kapitel 3, Teil C (gezeichnete Bilder, braucht ein Dokument – NICHT im Bau-Thread laden):
//   K3ART.keller(opt) → Canvas 160×100: Keller der Sternwarte mit vier antippbaren Stellen (K3ART.KELLER_HOT, Anteile 0..1 von Breite/Höhe)
//       opt = { herz: 0..1 (Zeiger der Messuhr), hebel: null | 'schleier' | 'morgen', wahl: 'orgel' | 'messuhr' | 'hebel' | 'seite' (heller Rahmen) }
//   K3ART.fundIco (= K3ART.FUND) / K3ART.FUNDPAL → 13 Fund-Symbole 16×16 im Format von fund.js (IMAP / IPAL), Schlüssel = Fund-id
//   K3ART.fundBild(id, sc) → Canvas (Symbol mit dunkler Umrandung, wie icoURL in fund.js)
//   K3ART.WILMA → Aussehen für PEOPLEART.make(): Wilma in Farbe als Bewohnerin (kein Geist)
// Die sechs Spurbilder stehen in js/spurbild.js (Schlüssel: werktor, stempeluhr, kreuzung, motel, post, hotel).
(() => {
'use strict';
const KW = 160, KH = 100;
const KELLER_HOT = { orgel: [0.03, 0.04, 0.44, 0.76], messuhr: [0.50, 0.08, 0.22, 0.38], seite: [0.75, 0.10, 0.19, 0.38], hebel: [0.71, 0.52, 0.26, 0.38] };
function keller(opt) { opt = opt || {}; const c = document.createElement('canvas'); c.width = KW; c.height = KH; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, w | 0, h | 0); }, P = (x, y, col) => R(x, y, 1, 1, col);
  const ell = (cx, cy, rx, ry, col) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + 0.3) + (y * y) / (ry * ry + 0.3) <= 1) P(cx + x, cy + y, col); };
  const line = (x0, y0, x1, y1, col) => { x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0; const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (;;) { P(x0, y0, col); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } };
  const glow = (cx, cy, r, rgb, a) => { for (let y = Math.max(0, cy - r | 0); y < Math.min(KH, cy + r); y++) for (let x = Math.max(0, cx - r | 0); x < Math.min(KW, cx + r); x++) { const d = Math.hypot(x - cx, y - cy) / r; if (d < 1) { const k = d < 0.3 ? 1 : d < 0.6 ? 0.62 : d < 0.82 ? 0.34 : 0.16; g.fillStyle = 'rgba(' + rgb + ',' + (a * k).toFixed(3) + ')'; g.fillRect(x, y, 1, 1); } } };
  const h2 = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 1013904223) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // Gewölbe aus Ziegeln
  for (let y = 0; y < 76; y += 4) for (let x = -8; x < KW; x += 8) { const ox = (y / 4 % 2) * 4, k = h2(x + ox, y, 3), col = k > 0.7 ? '#5a3a2c' : k > 0.35 ? '#4e3226' : '#44291f'; R(x + ox, y, 8, 4, col); R(x + ox, y + 3, 8, 1, '#2c1a14'); R(x + ox + 7, y, 1, 4, '#2c1a14'); if (k > 0.9) R(x + ox + 1, y, 5, 1, '#6a4634'); }
  for (let x = 0; x < KW; x++) { const a = Math.round(10 * Math.pow(Math.abs(x - 80) / 80, 2.2)); R(x, 0, 1, a, '#1c100c'); if (a > 1) P(x, a, '#2c1a14'); }
  // Steinboden
  for (let y = 76; y < KH; y += 6) for (let x = -12; x < KW; x += 14) { const ox = ((y - 76) / 6 % 2) * 7, k = h2(x + ox, y, 5); R(x + ox, y, 14, 6, k > 0.6 ? '#5e5850' : k > 0.3 ? '#544e47' : '#4a453f'); R(x + ox, y, 14, 1, '#6e6860'); R(x + ox + 13, y, 1, 6, '#34302c'); }
  R(0, 75, KW, 1, '#221612');
  // warmes Kupferrohr von links zur Orgel
  R(0, 68, 14, 4, '#b86a3c'); R(0, 68, 14, 1, '#e8a06a'); R(0, 71, 14, 1, '#7a4222'); for (const x of [3, 10]) { R(x, 67, 2, 6, '#8a4e2a'); P(x, 67, '#e8a06a'); }
  // ----- Nebelorgel: Messingpfeifen vom Boden bis zur Decke -----
  R(8, 62, 62, 14, '#4a2e1a'); R(8, 62, 62, 1, '#7a5030'); R(8, 75, 62, 1, '#22140c'); for (let x = 12; x < 68; x += 8) R(x, 65, 5, 8, '#3a2212');
  const tops = [30, 22, 15, 10, 6, 4, 6, 10, 15, 22, 30];
  tops.forEach((ty, i) => { const x = 10 + i * 5.4 | 0; R(x, ty, 4, 62 - ty, '#b88a34'); R(x, ty, 1, 62 - ty, '#f6dc86'); R(x + 1, ty, 1, 62 - ty, '#d8ae4c'); R(x + 3, ty, 1, 62 - ty, '#7a5a1c'); R(x, ty, 4, 1, '#fff2b0'); R(x + 1, 50, 2, 2, '#2a1a08'); R(x, 53, 4, 1, '#7a5a1c'); P(x, 49, '#fff2b0'); });
  R(22, 58, 34, 4, '#3a2212'); for (let x = 23; x < 55; x += 2) { R(x, 59, 1, 2, '#f2ead8'); } for (let x = 24; x < 55; x += 6) P(x, 59, '#1c1410');
  // Nebel aus den Pfeifen
  g.fillStyle = 'rgba(214,224,232,0.20)'; for (const [x, y, rx, ry] of [[22, 18, 9, 3], [38, 3, 12, 3], [54, 16, 9, 3], [30, 9, 8, 2], [47, 8, 8, 2], [14, 27, 6, 2], [63, 27, 6, 2]]) for (let yy = -ry; yy <= ry; yy++) for (let xx = -rx; xx <= rx; xx++) if ((xx * xx) / (rx * rx) + (yy * yy) / (ry * ry) <= 1) g.fillRect(x + xx, y + yy, 1, 1);
  // ----- Messuhr „Heart of the Valley“ -----
  { const cx = 97, cy = 28; ell(cx, cy, 16, 16, '#6a4a14'); ell(cx, cy, 15, 15, '#c89a3a'); ell(cx - 1, cy - 1, 14, 14, '#e8c060'); ell(cx, cy, 12, 12, '#f2ead2'); ell(cx, cy + 1, 12, 11, '#e6dcc0'); ell(cx, cy, 11, 11, '#f2ead2');
    for (let k = 0; k <= 10; k++) { const a = (-210 + k * 24) * Math.PI / 180; line(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, cx + Math.cos(a) * 11, cy + Math.sin(a) * 11, k > 7 ? '#c8342c' : '#3a2a20'); }
    // kleines Herz oben im Zifferblatt
    R(cx - 2, cy - 7, 2, 2, '#c8342c'); R(cx + 1, cy - 7, 2, 2, '#c8342c'); R(cx - 2, cy - 6, 5, 2, '#c8342c'); R(cx - 1, cy - 4, 3, 1, '#c8342c'); P(cx, cy - 3, '#c8342c'); P(cx - 2, cy - 7, '#f08a80');
    for (let x = -6; x <= 6; x += 2) P(cx + x, cy + 6, '#6a5a48'); for (let x = -4; x <= 4; x += 2) P(cx + x, cy + 8, '#8a7a66');
    const hz = Math.max(0, Math.min(1, opt.herz === undefined ? 0.6 : opt.herz)), a = (-210 + hz * 240) * Math.PI / 180; line(cx, cy, cx + Math.cos(a) * 10, cy + Math.sin(a) * 10, '#1c1410'); line(cx, cy + 1, cx + Math.cos(a) * 9, cy + 1 + Math.sin(a) * 9, '#5a2a20'); ell(cx, cy, 1, 1, '#c89a3a'); P(cx, cy, '#fff2b0');
    R(cx - 9, cy + 18, 19, 5, '#c89a3a'); R(cx - 9, cy + 18, 19, 1, '#f6dc86'); for (let x = -7; x <= 7; x += 2) P(cx + x, cy + 20, '#4a3414'); P(cx - 12, cy - 11, '#fff6c8'); P(cx - 11, cy - 12, '#fff6c8'); }
  // ----- Letzte Seite aus dem Beobachtungsbuch, an die Wand gepinnt -----
  { const x = 123, y = 13; R(x + 1, y + 1, 26, 32, 'rgba(20,10,6,0.5)'); R(x, y, 26, 32, '#eadcb4'); R(x, y, 26, 1, '#fff4d0'); R(x + 25, y, 1, 32, '#bfae84'); R(x, y + 31, 26, 1, '#bfae84'); for (let k = 0; k < 8; k++) { const w = k === 7 ? 9 : 16 + (h2(k, 1, 9) * 6 | 0); for (let i = 0; i < w; i++) if (h2(i, k, 11) > 0.2) P(x + 3 + i, y + 5 + k * 3, '#3a3450'); } R(x + 16, y + 27, 6, 1, '#3a3450'); P(x + 17, y + 26, '#3a3450');
    R(x + 12, y - 1, 2, 2, '#c8342c'); P(x + 12, y - 1, '#f08a80'); R(x + 21, y + 28, 5, 4, '#d8c898'); P(x + 22, y + 29, '#bfae84'); }
  // ----- Nebel-Hebel: zwei Stellungen, Zettel „Das entscheide nicht ich. – A.“ -----
  { const x = 116, y = 54; R(x, y, 38, 32, '#3a2416'); R(x + 1, y + 1, 36, 30, '#5e3c22'); R(x + 1, y + 1, 36, 1, '#8a5c34'); for (const yy of [y + 11, y + 21]) R(x + 1, yy, 36, 1, '#4a2e1a'); for (const [bx, by] of [[x + 2, y + 2], [x + 35, y + 2], [x + 2, y + 29], [x + 35, y + 29]]) P(bx, by, '#c8ccd0');
    // Schilder: links „Thick Veil“ (dichter Nebel), rechts „Morning Mist Only“ (Sonne über Dunst)
    R(x + 3, y + 4, 11, 8, '#56606c'); R(x + 3, y + 4, 11, 1, '#8a96a4'); ell(x + 7, y + 8, 3, 2, '#c8d0d8'); ell(x + 10, y + 9, 3, 2, '#aab4be'); R(x + 5, y + 10, 8, 1, '#dfe6ec');
    R(x + 24, y + 4, 11, 8, '#e8c868'); R(x + 24, y + 4, 11, 1, '#fff0a8'); ell(x + 29, y + 7, 2, 2, '#fff6c8'); P(x + 29, y + 7, '#ffffff'); R(x + 25, y + 10, 9, 1, '#f4f0e2'); R(x + 26, y + 9, 3, 1, '#f4f0e2');
    // Schlitz und Hebel
    for (let k = -8; k <= 8; k++) P(x + 19 + k, y + 19 - Math.round(Math.sqrt(Math.max(0, 64 - k * k)) * 0.35), '#1c1410'); R(x + 11, y + 19, 17, 2, '#1c1410');
    const pos = opt.hebel === 'schleier' ? -1 : opt.hebel === 'morgen' ? 1 : 0, hx = x + 19 + pos * 8, hy = y + 9 + Math.abs(pos) * 3; line(x + 19, y + 26, hx, hy, '#8e969c'); line(x + 20, y + 26, hx + 1, hy, '#5a626a'); line(x + 18, y + 26, hx - 1, hy, '#c8ccd0'); ell(hx, hy - 1, 2, 2, '#c89a3a'); P(hx - 1, hy - 2, '#fff2b0'); ell(x + 19, y + 26, 2, 2, '#3c4048'); P(x + 19, y + 26, '#8e969c');
    // Zettel am Faden
    line(x + 30, y + 16, x + 32, y + 20, '#d8c898'); R(x + 29, y + 20, 8, 9, '#f2e6c0'); R(x + 29, y + 20, 8, 1, '#fff6d8'); for (const yy of [23, 25]) R(x + 30, y + yy, 6, 1, '#4a4460'); R(x + 33, y + 27, 3, 1, '#4a4460'); }
  // Stufen rechts unten, Kiste, Glühbirne
  R(150, 88, 10, 12, '#3a342e'); R(150, 88, 10, 1, '#6e6860'); R(154, 82, 6, 6, '#342e28'); R(154, 82, 6, 1, '#625c54');
  R(76, 78, 12, 9, '#5a3c22'); R(76, 78, 12, 1, '#8a5c34'); R(76, 82, 12, 1, '#3a2412'); R(81, 78, 1, 9, '#3a2412'); R(77, 86, 12, 2, 'rgba(10,6,4,0.4)');
  line(80, 0, 80, 7, '#1c1410'); R(79, 7, 3, 2, '#4a4a50'); ell(80, 11, 2, 2, '#fff2b0'); P(80, 11, '#ffffff');
  glow(80, 12, 70, '255,196,110', 0.30); glow(42, 40, 44, '255,210,120', 0.14); glow(97, 28, 24, '255,220,150', 0.16);
  // Rand dunkler
  for (let y = 0; y < KH; y++) for (let x = 0; x < KW; x++) { const d = Math.max(Math.abs(x - 79.5) / 80, Math.abs(y - 49.5) / 50); if (d > 0.86) { g.fillStyle = 'rgba(14,8,4,' + (d > 0.95 ? 0.4 : 0.2) + ')'; g.fillRect(x, y, 1, 1); } }
  if (opt.wahl && KELLER_HOT[opt.wahl]) { const q = KELLER_HOT[opt.wahl], x = Math.round(q[0] * KW), y = Math.round(q[1] * KH), w = Math.round(q[2] * KW), h = Math.round(q[3] * KH); g.fillStyle = 'rgba(255,236,170,0.85)'; for (let i = 0; i < w; i += 2) { g.fillRect(x + i, y, 1, 1); g.fillRect(x + i, y + h - 1, 1, 1); } for (let j = 0; j < h; j += 2) { g.fillRect(x, y + j, 1, 1); g.fillRect(x + w - 1, y + j, 1, 1); } }
  return c; }

// ---------- 12 Fund-Symbole (16×16; nur die Farben aus fund.js IPAL) ----------
const FUNDPAL = { w: '#fff6dc', y: '#ffd23c', Y: '#c9872a', g: '#6fd08a', G: '#2e8a44', d: '#1d5a2e', n: '#a8703f', N: '#5e3c22', s: '#f3e0ae', S: '#d4b072', r: '#e0303a', R: '#8a1420', b: '#7ab4dc', B: '#2c58b0', a: '#b8c0c8', A: '#6a7480', l: '#fffbd0', c: '#cfeef4', C: '#8cc4d2', o: '#ff9a30', e: '#4a3a2a', p: '#ff9ab0' };
const FUND = {
  stechkarte: ['................', '...ssssssssss...', '...swwwwwwwwS...', '...swBBwBBBwS...', '...swwwwwwwwS...', '...sweewweewS...', '...sweewweewS...', '...sweewweewS...', '...sweewweewS...', '...sweewweewS...', '...sweewweewS...', '...sweewrrewS...', '...swwwwwwwwS...', '...swwwee.wwS...', '...sSSSS..SSS...', '................'],
  kesselbuch: ['................', '..NNNNNNNNNNN...', '..NnnnnnnnnnNs..', '..NnsssssssnNs..', '..NnseeeeesnNs..', '..NnsssssssnNs..', '..NnnnnnnnnnNs..', '..NnnnnnnennNs..', '..NnnnneeeenNs..', '..NnnneeeeenNs..', '..NnnnneeennNs..', '..NnnnnnnnnnNs..', '..NnnnnnnnnnNs..', '..NNNNNNNNNNNs..', '...sssssssssss..', '................'],
  helm: ['................', '................', '.....yyyyyy.....', '....yylyyyyY....', '...yylyyyyyyY...', '...yllyyrryyY...', '..yylyyyrryyyY..', '..yyyyyyyyyyyY..', '..yyyyyyyyyyyY..', '.YYYYYYYYYYYYYY.', 'yyyyyyyyyyyyyyyY', '.YYYYYYYYYYYYYY.', '...e........e...', '....eeeeeeee....', '................', '................'],
  mundstueck: ['................', '................', '..........yyyy..', '.........ylllyY.', '........yllyyyY.', '........ylyyyYY.', '.......yyyyyYY..', '......yyyyYYY...', '.....yyyYY......', '....ylyYY.......', '...ylyYY........', '..ylyYY.........', '..yyYY..........', '..YYY...........', '................', '................'],
  gaestebuch27: ['................', '................', '.NNNNNNN.NNNNNN.', '.NwwwwwwNwwwwwN.', '.NweeeewNweeewN.', '.NwwwwwwNwwwwwN.', '.NweeewwNweeewN.', '.NwwwwwwNwwwwwN.', '.NweeeewNwBBBwN.', '.NwwwwwwNwwwwwN.', '.NweewwwNweewwN.', '.NwwwwwwNwwwwwN.', '.NNNNNNNrNNNNNN.', '..SSSSSSrSSSSS..', '........r.......', '................'],
  schluessel13: ['................', '...aaaa.........', '..aA..aa........', '..a....a........', '..aA..aa........', '...aaaa.........', '....aA..........', '....aA....yyyy..', '....aA...yyllyY.', '....aAaa.yleeyY.', '....aA...yleeyY.', '....aAaa.yyeeyY.', '....aA...yyyyyY.', '....AA....YYYY..', '................', '................'],
  spaten: ['................', '............nn..', '...........nNNn.', '...........nNn..', '..........nN....', '.........nN.....', '........nN......', '.......nN.......', '......yN........', '....aaaN........', '...aaaaA........', '..aaaaaA........', '..aaaaA.........', '..aaaA..........', '...AA...........', '................'],
  meilenstein: ['................', '.....aaaaaa.....', '....awwwwwwA....', '...awwwwwwwwA...', '...awweeeewwA...', '...awwewwewwA...', '...awwewwewwA...', '...awweeeewwA...', '...awwwwwwwwA...', '...awewewwewA...', '...aweweeeewA...', '...awewwwwewA...', '...aawwwwwwAA...', '.GdaaaaaaaaAdG..', 'GdGGdGGdGGdGGdG.', '................'],
  fahrplan59: ['................', '..ssssssssssss..', '..sBBBBBBBBBBS..', '..swwwwwwwwwwS..', '..sweewweeewwS..', '..swwwwwwwwwwS..', '..sweewwrrrwwS..', '..swwwwrwwwrwS..', '..sweewrweewrS..', '..swwwwrwwwrwS..', '..sweewwrrrwwS..', '..swwwwwwwwwwS..', '..sweewweeewwS..', '..swwwwwwwwwwS..', '..sSSSSSSSSSSS..', '................'],
  glocke: ['................', '.......NN.......', '......NnnN......', '.......yy.......', '.....yyyyyy.....', '....yylyyyyY....', '....ylyyyyyY....', '...yylyyyyyyY...', '...ylyyyyyyyY...', '...ylyyyyyyyY...', '..yylyyyyyyyyY..', '..yyyyyyyyyyyY..', '.yyyyyyyyyyyyyY.', '.YYYYYYYYYYYYYY.', '.......AA.......', '.......AA.......'],
  anhaenger: ['................', '...........e....', '..........e.e...', '.........e...e..', '....nnnnne...e..', '...nsssssn..e...', '..nsseesssnn....', '..nsseesssssn...', '..nsssssssssn...', '..nseeeeeessn...', '..nsssssssssn...', '..nseeeessssn...', '..nsssssssssn...', '..nssssGGGssn...', '..nnnnnnnnnnn...', '................'],
  pfeife: ['................', '................', '...........ee...', '..........e..e..', '..........e..e..', '...........ee...', '...........a....', '..aaaaaaaaaaa...', '.awwaaaaaaaaaA..', '.awaaaaaeeaaaaA.', '.aaaaaaaeeaaaaA.', '.aaaaaaaaaaaaaA.', '..AAAAAaaaaaaA..', '.......AAAAAA...', '................', '................'],
  portierszettel: ['................', '..NNNNNNNNNNNN..', '..NnnnnnnnnnnN..', '..Nnnyynnyynn N.'.replace(' ','n'), '..NnnnYnnnYnnN..', '.....a....a.....', '.....a...sssss..', '....aaa..swwwS..', '....aAa..sweeS..', '....aaa..swwwS..', '.....a...sweeS..', '.....a...swwwS..', '.....aa..sweeS..', '.....a...swwwS..', '.........sSSSS..', '................'],
};
FUND.kapelle = FUND.mundstueck; FUND.gepaeckschein = FUND.anhaenger;   // weitere Kennungen (Drehbuch W31, i18n-k3.js)
function fundBild(id, sc) { const rows = FUND[id]; if (!rows) return null; sc = sc || 3; const W = 18, c = document.createElement('canvas'); c.width = c.height = W * sc; const x2 = c.getContext('2d'), at = (x, y) => { const r = rows[y - 1]; const ch = r && r[x - 1]; return ch && ch !== '.' ? ch : null; };
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const ch = at(x, y); let col = ch ? FUNDPAL[ch] : null; if (!col && (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1))) col = '#3a2412'; if (col) { x2.fillStyle = col; x2.fillRect(x * sc, y * sc, sc, sc); } } return c; }

// ---------- Wilma in Farbe: junge Frau von 1926, Bubikopf, blaues Kleid, Perlenkette, helle Strümpfe ----------
const WILMA = { body: 'slim', skin: 's1', hair: { style: 'bob', color: 'braun' }, face: { shape: 'oval', lashes: true }, age: 22, sex: 'f', top: 'kleid:flieder', shoes: 'halbschuhe:beige', tights: 'creme', accessory: ['perlenkette'], k3fig: 'wilma' };   // k3fig: Zusatzteile in js/people-art.js (wilmaTeile); Porträt: CHARSK3.wilmaFarbe(mood)

window.K3ART = Object.assign(window.K3ART || {}, { keller, KELLER_HOT, KELLER_W: KW, KELLER_H: KH, FUND, fundIco: FUND, FUNDPAL, fundBild, WILMA, wilmaLook: () => JSON.parse(JSON.stringify(WILMA)) });
})();
