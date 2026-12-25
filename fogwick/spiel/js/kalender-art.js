// kalender-art.js – H2-Grafik (25.12.2026): Wandkalender aus Papier für den Fest-Planer (Reiter „Jahr“).
// Gezeichnete Pixel-Marken (12×12, doppelt gezoomt, weicher Schlagschatten), keine Schrift-Emojis:
//   bluete (Bloom Day), fahne (Founders' Day), gitarre (Midsummer Rock), aehre (Harvest Fair), kuerbis (Hollow's Eve), kerze (Remembrance Bell),
//   tanne (Frostlight Market), maske (Mask Week), stern (Last Night), zettel (eigenes Fest mit Reißzwecke), punkt (Wochenmarkt-Tag)
// KALART.icon(name) → dataURL · KALART.kreis() → roter Filzstift-Kreis (heute) · KALART.papier() / ringe() → CSS-Hintergründe
(function () {
'use strict';
const PAL = { k: '#2a1e16', w: '#e2d4b4', W: '#fbf3df', r: '#b8282a', R: '#e8503e', y: '#e8b838', Y: '#ffe890', g: '#2c6438', G: '#4a9a50', l: '#62a844', p: '#d8609a', P: '#f8a8c8',
  b: '#7a5230', B: '#3a6aa8', D: '#2a4a80', t: '#6a4426', o: '#c25a1a', O: '#f08a28', q: '#a8c4c8', Q: '#d8ecee', c: '#efe2c2', C: '#fff8e8', m: '#5a2a7a', M: '#a04cc8', s: '#c8ccd2', x: '#8a8478' };
const ICON = {
  tanne: ['.....Y......', '....YyY.....', '.....g......', '....gGg.....', '...gGgrg....', '....gGgg....', '...gGrGgg...', '..gGgGgGgg..', '...gGgGrg...', '..gGrGgGgGg.', '.gGgGgGgGrgg', '.....tt.....'],
  bluete: ['....pp.pp...', '...pPPpPPp..', '...pPPyPPp..', '....pyYyp...', '...pPPyPPp..', '...pPPpPPp..', '....pp.pp...', '......g.....', '...ll.g.....', '....llg.ll..', '......gll...', '......g.....'],
  fahne: ['..b.........', '..bBBBBBBBB.', '..bBBBBBBBBB', '..bBBByyBBBB', '..bBBBYyBBBB', '..bBBBBBBBB.', '..bDBBBBBB..', '..b.........', '..b.........', '..b.........', '..b.........', '.ttt........'],
  gitarre: ['..........kk', '.........kk.', '........sk..', '.......sk...', '......sk....', '..pp.sk.....', '.pPPpk......', 'pPPkPp......', 'pPkkPPp.....', '.pPPPPp.....', '..pPPp......', '...pp.......'],
  aehre: ['...y..y..y..', '..yYy.YyyYy.', '..yYyyYy.Y..', '...yYyyYyy..', '...y.yyy.y..', '.....yyy....', '....rrrrr...', '.....yyy....', '....yy.yy...', '...yy...yy..', '..yy.....yy.', '............'],
  kuerbis: ['......t.....', '.....tg.....', '...oOOoOOo..', '..oOOOoOOOo.', '.oOkkOoOkkOo', '.oOOOOoOOOOo', '.oOOOkkkOOOo', '.oOkOOoOOkOo', '..oOkkkkkOo.', '...oOOoOOo..', '............', '............'],
  kerze: ['.....y......', '....yYy.....', '....yYy.....', '.....k......', '...qCCCq....', '...qCCcq....', '..QqCCcqQ...', '..QqCCcqQ...', '..QqCCcqQ...', '..qqCCcqq...', '..qqqqqqq...', '............'],
  maske: ['............', '............', '..m......m..', '.mMm....mMm.', '.mMMmmmmMMm.', 'mMkkMMMMkkMm', 'mMkkMyyMkkMm', '.mMMMyyMMMm.', '..mMMm.mMMm.', '...mm...mm..', '....Y..Y....', '...Y....Y...'],
  stern: ['.....y......', '..R..y..B...', '...R.y.B....', '....RYB.....', 'yyyyYWYyyyy.', '....BYR.....', '...B.y.R....', '..B..y..R...', '.....y......', '............', '............', '............'],
  zettel: ['.....rr.....', '....rRRr....', '.....rr.....', '..wwwkwwww..', '..wWWWWWWw..', '..wxxxxxxw..', '..wWWWWWWw..', '..wxxxxWWw..', '..wWWWWWWw..', '..wxxxWWWw..', '..wwwwwwww..', '............'],
  blatt: ['..k.k..k.k..', '.rrRrrRrrRr.', '.rRRRRRRRRr.', '.WWWWWWWWWW.', '.WWxxWWxxWW.', '.WWxxWWxxWW.', '.WWWWWWWWWW.', '.WWxxWxxxWW.', '.WWWWxWWWWW.', '.WWWxxxWWWW.', '.WWWWWWWWWx.', '..xxxxxxxx..'],
  punkt: ['............', '............', '............', '............', '.....xx.....', '....xccx....', '....xccx....', '.....xx.....', '............', '............', '............', '............'],
};
const C0 = {};
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function icon(name) { if (C0[name]) return C0[name]; const M = ICON[name]; if (!M) return ''; const z = 2, c = cv(12 * z + 2, 12 * z + 2), g = c.getContext('2d');
  const malen = (dx, dy, schatten) => { for (let y = 0; y < M.length; y++) for (let x = 0; x < M[y].length; x++) { const ch = M[y][x]; if (ch === '.' || !PAL[ch]) continue; g.fillStyle = schatten ? 'rgba(60,40,20,.28)' : PAL[ch]; g.fillRect(dx + x * z, dy + y * z, z, z); } };
  malen(2, 2, true); malen(0, 0, false);
  // Glanzpunkte: oberste Pixel jeder Farbe einen Hauch heller
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(0, 0, c.width, Math.round(c.height * 0.38)); g.globalCompositeOperation = 'source-over';
  return C0[name] = c.toDataURL(); }
// roter Filzstift-Kreis (leicht schief, Enden überlappen), 34×30
function kreis() { if (C0._k) return C0._k; const c = cv(34, 30), g = c.getContext('2d'); g.fillStyle = '#c42a24';
  for (let a = -0.35; a < Math.PI * 2 + 0.5; a += 0.035) { const r = 1 + 0.06 * Math.sin(a * 3 + 1) + (a > Math.PI * 2 ? 0.08 : 0), x = 17 + Math.cos(a - 0.2) * 14.5 * r, y = 15 + Math.sin(a - 0.2) * 12 * r; g.globalAlpha = 0.82; g.fillRect(Math.round(x), Math.round(y), 2, 2); }
  g.globalAlpha = 1; return C0._k = c.toDataURL(); }
// Papier: warmes Creme mit Fasern und Sprenkeln (Kachel 64×64)
function papier() { if (C0._p) return C0._p; const c = cv(64, 64), g = c.getContext('2d'); g.fillStyle = '#f3e7c8'; g.fillRect(0, 0, 64, 64);
  let s = 1985; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { g.fillStyle = R() < 0.5 ? 'rgba(150,110,60,.07)' : 'rgba(255,255,240,.18)'; g.fillRect((R() * 64) | 0, (R() * 64) | 0, 1 + ((R() * 3) | 0), 1); }
  for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(120,80,40,.10)'; g.fillRect((R() * 64) | 0, (R() * 64) | 0, 1, 1); }
  return C0._p = c.toDataURL(); }
// Spiralbindung oben: Drahtschlaufe über einem gestanzten Loch (Kachel 22×14)
function ringe() { if (C0._r) return C0._r; const c = cv(22, 14), g = c.getContext('2d');
  g.fillStyle = '#5a4630'; g.fillRect(8, 8, 6, 4); g.fillStyle = '#2a2018'; g.fillRect(9, 9, 4, 2);
  for (const [x, y, col] of [[9, 1, '#6a6e74'], [8, 2, '#8a9098'], [8, 3, '#b8c0c8'], [8, 4, '#d8dee4'], [8, 5, '#b8c0c8'], [8, 6, '#8a9098'], [9, 7, '#6a6e74'], [13, 1, '#6a6e74'], [13, 2, '#8a9098'], [13, 3, '#9aa2aa'], [13, 4, '#b8c0c8'], [13, 5, '#9aa2aa'], [13, 6, '#8a9098'], [12, 7, '#6a6e74'], [10, 0, '#8a9098'], [11, 0, '#8a9098'], [12, 0, '#6a6e74']]) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
  return C0._r = c.toDataURL(); }
window.KALART = { icon, kreis, papier, ringe, NAMEN: Object.keys(ICON) };
})();
