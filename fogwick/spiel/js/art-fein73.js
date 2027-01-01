// Fogwick – 73-FEIN: einheitliche feine Pixelart für Läden und Ämter. Muster-Gebäude: Postamt (postoffice, 3×2, 4 Stufen). Ersetzt das Modell aus art-neu.js über WART.K2.def.
//
// ===== STIL-ANLEITUNG (für die nächsten Gebäude) =====
// Maße (1 Einheit = 1 Bildpunkt bei Zoom 1; 1 Feld = 16): Figur 11 hoch · Tür 9 hoch, 6 breit (Doppeltür) · Fenster 5–6 breit, 6 hoch, Bank auf 2,5 · Erdgeschoss 19 bis zur Traufe
//   (davon 9,5 Mauer mit Tür und Fenstern, 6 Schild, Rest Mauer) · weiteres Geschoss +10 · Hecke 2–2,5, Zaun 3 · Lieferwagen 13 × 5,5 × 7,5 · Mast 24. Alle Maße auf 0,5 runden, sonst schimmert die Wand durch.
// Haus: füllt die ganze Breite (je 1,5–2 Rand), hinten 5 Rand, Vorderwand auf y = 17 (Türpunkt m.door bleibt IMMER wie im alten Modell, davor 3 frei). Vorplatz 15 tief.
// Schild: Tafel an der Wand (SCHRIFTBAND), 6 hoch, nur so breit wie die Schrift + 1 Rand, links und rechts schaut mindestens 1,5 Mauer heraus. Nie auf Stelzen übers Dach. Eine Zeile, 4 Einheiten je Buchstabe („POST OFFICE“ = 39).
//   Vorn und hinten gleich. Das Dach darf nur 0,5 überstehen, sonst verdeckt es die Schrift.
// Farben: warmer Ziegel oder Creme als Wand, heller Sockel und helle Fensterrahmen, EINE Akzentfarbe (Post: Blau) für Schriftband, Tür, Markise, Wagen. Dach: Schiefer oder Ziegel. Keine reinen Neonfarben.
// Jedes Grundstück braucht: Weg bis zur Straße · Hecke oder Zaun am Rand · Rasen mit Beet · 2 Kübel an der Tür · Bank · etwas Typisches vorn (Briefkästen) · Hof seitlich mit Ware · etwas Hohes (Mast, Laterne) ·
//   Rückseite mit Hintertür, Fenstern, Tonne. Nie leerer Boden, auch nicht auf Stufe 1.
// Stufen: Grundriss bleibt, es wächst die Höhe und der Hof. Jede Stufe 2–3 neue Dinge, nichts Altes verschwindet ersatzlos.
// Nacht: Fenster leuchten über WIN/DOOR, dazu je 1–3 warme m.light. Technik: alle vier Seiten selbst zeichnen (f: y vorne, x rechts, b hinten, l links), eine Geometrie für alle Zoomstufen, Feines nur mit m.K > 1.
// Bauteile für andere Dateien: WART.K2.F73 (Liste ganz unten). Lädt nach art-neu.js und art-hd-a.js, auch im Bau-Thread (js/hdworker.js).
(() => {
'use strict';
const K = window.WART && WART.K2, H = K && K.HDA; if (!K || !H) { console.warn('art-fein73: WART.K2.HDA fehlt'); return; }
const { def, P, E, lin, mulc, mixc, hash, pick } = K, { F, TOP, G, B, CYL, T, BMP, WIN, DOOR, AWN, TUBE, TUB, BED, HEDGE, BUSH, BENCH, BIN, BIKE, GABLE, FLAT, LIGHT, gAsph, gBet, gLawn, gKies, mPutz, mKlink, rKies, tw, GLO, GLU, HIGL, TYRE, DARK, NRM, FXY } = H;
// ---------- Farben ----------
const Z = { ziegel: lin('#b5654a'), ziegelD: lin('#9c523c'), creme: lin('#efe2c4'), stein: lin('#cfc4ae'), steinD: lin('#a89c86'), blau: lin('#2a5298'), blauD: lin('#1e3c74'), weiss: lin('#f4efe2'), holz: lin('#a87848'), holzD: lin('#74502e'), karton: lin('#c89a62'), kartonD: lin('#a87a48'), messing: lin('#d0a24a'), rot: lin('#c23c30') };
const fein = m => m.K > 1, PX = m => m.K > 1 ? 0.5 : 1;
// ---------- Wand ----------
// Ziegelwand mit hellem Steinsockel; op: c1, c2, sockel (Höhe), eck (Eckquader aus Stein)
function ZIEGELWAND(op) { op = op || {}; const k = mKlink(op.c1 || Z.ziegel, op.c2 || Z.ziegelD, op.s || 7301), so = op.sockel === undefined ? 1.5 : op.sockel; return (o, u, v, w, h, f) => {
  if (v < so) { o.c = mulc(Z.steinD, v >= so - 0.5 ? 1.16 : 0.96); return; } if (op.eck && w > 6) { const r = Math.floor((v - so) / 2), q = r % 2 ? 1.5 : 2.5; if (u < q || u > w - q) { o.c = mulc(Z.stein, (v - so) % 2 < 0.5 ? 0.8 : 1); return; } } k(o, u, v, w, h, f); }; }
// Flächen auf einer Wand: Sturz aus Stein oder stehenden Ziegeln über Fenster und Tor
function STURZ(m, f, pl, a, w, z, col) { F(m, f, pl, a - 0.5, a + w + 0.5, z, z + 1, (o, u, v) => { o.c = mulc(col || Z.stein, v < 0.5 ? 0.86 : 1.04); if (fein(m) && !col && Math.abs(u - (w + 1) / 2) < 0.5) o.c = mulc(Z.stein, 1.1); }, 0.3); }
// Fenster mit Rahmen, Sprossen, Steinbank und Sturz; op wie WIN, dazu sturz: 0 = ohne
function FENSTER(m, f, pl, a, z, w, h, op) { op = Object.assign({ fr: Z.weiss, sill: Z.stein }, op); if (!fein(m)) { op.mx = 0; op.my = 0; } /* normal: klares Glas statt Sprossen-Gewimmel */ WIN(m, f, pl, a, z, w, h, op); if (op.sturz !== 0) STURZ(m, f, pl, a, w, z + h + 0.5, op.sturz); }
// Blick ins Schaufenster: Schalter mit Theke, dahinter Messing-Postfächer
const SCHALTER = (o, u, v, w, h) => { if (v < 1.75) { o.c = mulc(v >= 1.25 ? Z.holz : Z.holzD, 1.05); o.e = E(o.c, 0.35); return; } if (v > h - 0.75) return; const a = u % 1.5, b = (v - 1.75) % 1.25; if (u > w * 0.55) { o.c = a < 0.5 || b < 0.5 ? mulc(Z.messing, 0.55) : Z.messing; o.e = E(P.warm, 0.4); o.sp = 0.3; } };
// dasselbe als Ladenregal mit Paketen und Umschlägen
const PAKETREGAL = (o, u, v) => { const r = v % 2.5; if (r < 0.5) { o.c = Z.holzD; o.e = null; return; } const i = Math.floor(u / 2) + Math.floor(v / 2.5) * 5, g = u % 2; if (g < 0.5 || r > 1.4 + hash(i, 2, 7305) * 0.8) return; o.c = pick(Math.floor(hash(i, 1, 7306) * 9), [Z.karton, Z.kartonD, Z.weiss, Z.karton, P.himmel]); o.e = E(o.c, 0.45); };
// ---------- Schild ----------
// Breite einer Zeile mit engem Wortabstand (3 statt 4)
const zeile = str => { const W = str.split(' '); return [W, W.reduce((n, w) => n + tw(w) + 3, -3)]; };
// Große Schrift im Normalbild: 3×5 (gleiche Breiten wie T), jeder Buchstabe bleibt in sich gerade
const KLEIN = {}; "A ### #.# ### #.# #.#|B ##. #.# ##. #.# ###|C ### #.. #.. #.. ###|D ##. #.# #.# #.# ##.|E ### #.. ##. #.. ###|F ### #.. ##. #.. #..|G ### #.. #.# #.# ###|H #.# #.# ### #.# #.#|I # # # # #|K #.# #.# ##. #.# #.#|L #.. #.. #.. #.. ###|M #.# ### ### #.# #.#|N ### #.# #.# #.# #.#|O ### #.# #.# #.# ###|P ### #.# ### #.. #..|R ### #.# ##. #.# #.#|S ### #.. ### ..# ###|T ### .#. .#. .#. .#.|U #.# #.# #.# #.# ###|V #.# #.# #.# #.# .#.|W #.# #.# ### ### #.#|X #.# #.# .#. #.# #.#|Y #.# #.# ### .#. .#.|' # # . . .|& ##. ##. ### #.# ###".split('|').forEach(q => { const p = q.split(' '); KLEIN[p[0]] = p.slice(1); });
// Zeichnet Buchstaben als gerade Blöcke; die Treppe der schrägen Wand liegt nur zwischen den Buchstaben (sonst zerfallen 3 Punkte breite Formen). tab = Zeichentabelle, cell = Punktgröße
function BLOCKSCHRIFT(m, f, pl, a, z, str, tab, cell, col, glow) { const ab = 'yxbl'[m.rot | 0] === f ? 1 : -1, fw = f === 'y' || f === 'l', n = H.NRM[f], t = m.K > 2 ? [0, 0.25] : [0], g = [...str].map(c => tab[c === ' ' ? '_' : c]), W = g.reduce((w, q) => w + q[0].length + 1, -1) * cell, e = m.K > 1 ? 0.5 : 1; if (!H.vis(m, f)) return; if (m.K > 2) m.hsOn(); m.ex = (m.ex || 0) + 1; let u0 = 0;
  for (const q of g) { const h = q.length; for (let i = 0; i < h; i++) for (let c = 0; c < q[0].length; c++) { if (q[h - 1 - i][c] !== '#') continue; for (const p of t) for (const r of t) { const du = c * cell + p, u = u0 + du, A = fw ? a + u : a + W - e - u + (m.K > 2 ? 0.25 : 0), o = m.reset(); o.c = col; if (glow) o.e = E(col, glow); o.bias = 2; o.sp = 0.1; o.txt = 1; o.fine = true; o.noH = true; const Zz = z + i * cell + r + ab * du / 2; if (fw && f === 'y' || f === 'b') m.put(A, pl, Zz, n[0], n[1], 0); else m.put(pl, A, Zz, n[0], n[1], 0); } } u0 += (q[0].length + 1) * cell; } m.ex--; if (m.K > 2) m.hsOff(); }
// Schildtafel vorn und hinten, 0,5 vor der Wand: so breit wie die Schrift + 1 Rand je Seite, 6 hoch; links und rechts bleibt Mauer frei. cx = Mitte, op: bg, fg, rim, glow
function SCHRIFTBAND(m, cx, y0, y1, z, str, op) { op = op || {}; const h = 6, bg = op.bg || Z.blau, fg = op.fg || Z.weiss, rim = op.rim || Z.creme, [W, b] = zeile(str), a0 = Math.round((cx - b / 2 - 1) * 2) / 2, a1 = a0 + b + 2;
  for (const f of 'yb') { const ya = f === 'y' ? y1 : y0 - 0.5, yb = ya + 0.5, pl = f === 'y' ? yb : ya; B(m, a0, ya, z, a1, yb, z + h, (o, u, v, w, hh, g) => { const e = fein(m) && (g !== f || v > hh - 0.5 || u < 0.5 || u > w - 0.5); o.c = e ? rim : bg; o.sp = 0.12; if (op.glow && g === f && !e) o.e = E(bg, op.glow * 0.3); }, fein(m) ? rim : bg);
    let a = f === 'y' ? a0 + 1 : a1 - 1; for (const w of W) { const t = tw(w); if (fein(m)) T(m, f, pl, f === 'y' ? a : a - t, z + 0.5, w, fg, { glow: op.glow, hot: 0, bias: 1.4 }); else BLOCKSCHRIFT(m, f, pl, Math.round(f === 'y' ? a : a - t), Math.round(z + 0.5), w, KLEIN, 1, fg, op.glow); a += f === 'y' ? t + 3 : -t - 3; } } }
// Hauszeichen für die Seite: kleine Tafel (7 × 5) mit weißem Briefumschlag (5 × 4)
const BRIEF = { n: ['WWWWW', 'DWWWD', 'WDDDW', 'WWWWW'], h: ['WWWWWWWWWW', 'DDWWWWWWDD', 'WDDWWWWDDW', 'WWDDWWDDWW', 'WWWDDDDWWW', 'WWWWDDWWWW', 'WWWWWWWWWW', 'WWWWWWWWWW'] };
function BRIEFZEICHEN(m, f, pl, c, z) { F(m, f, pl, c - 3.5, c + 3.5, z, z + 5, (o, u, v, w, h) => { o.c = fein(m) && (u < 0.5 || v < 0.5 || u > w - 0.5 || v > h - 0.5) ? Z.creme : Z.blau; }, 0.4); BMP(m, f, pl, c - 2.5, z + 0.5, BRIEF, { W: Z.weiss, D: mixc(Z.blau, Z.weiss, 0.15) }, 1.4); }
// ---------- Dach ----------
// Satteldach (First entlang X) mit Schiefer/Ziegeln, Rinne vorn und hinten, Fallrohren und Kamin. set = [c1, c2, c3]
function SATTELDACH(m, x0, y0, x1, y1, z, rise, set, gab, op) { op = op || {}; GABLE(m, x0, y0, x1, y1, z, rise, 0.5, (o, u, v, X, Y) => K.slate(o, u, v, X, Y, op.s || 7310, set[0], set[1], set[2], -1), gab, Z.creme); FALLROHR(m, x0, y0, x1, y1, z, op.rohr); }
function FALLROHR(m, x0, y0, x1, y1, z, an) { for (const q of an || ['xb', 'lb']) { const rx = q[0] === 'x' ? x1 + 0.75 : x0 - 0.75, ry = q[1] === 'y' ? y1 - 0.5 : y0 + 0.5; TUBE(m, [rx, ry, 0.5], [rx, ry, z - 1], 0.35, P.blech, 0.35); } }
// Gesims mit Zahnschnitt und Flachdach dahinter; col = Steinfarbe. Gibt die Oberkante zurück
function GESIMSDACH(m, x0, y0, x1, y1, z, col, op) { op = op || {}; col = col || Z.stein;
  B(m, x0 - 0.5, y0 - 0.5, z, x1 + 0.5, y1 + 0.5, z + 1, (o, u) => { o.c = mulc(col, u % 2 < 1 ? 0.72 : 0.98); }, 0);
  FLAT(m, x0 - 1, y0 - 1, x1 + 1, y1 + 1, z + 1, op.h || 1.5, rKies(op.dach || lin('#8f8878'), 7320), (o, u, v, w, h, f) => { o.c = mulc(col, f === 't' ? 1.04 : v < 0.5 ? 0.88 : 1.06); });
  return z + 1 + (op.h || 1.5); }
// Zeltdach (vier Seiten) mit Kugel
function ZELTDACH(m, x0, y0, x1, y1, z, rise, mat) { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = (x1 - x0) / 2, s = rise / r, d = m.K > 2 ? 0.125 : 0.25; for (let Y = y0; Y <= y1 + 1e-6; Y += d) for (let X = x0; X <= x1 + 1e-6; X += d) { const dx = X - cx, dy = Y - cy, ax = Math.abs(dx), ay = Math.abs(dy), q = Math.max(ax, ay), o = m.reset(), ex = ax > ay; mat(o, r - q, ex ? dy : dx, q); o.bias = 0.3; if (Math.abs(ax - ay) < 0.3) o.c = mulc(o.c, 1.15); m.put(X, Y, z + rise - q * s, ex ? Math.sign(dx) * s : 0, ex ? 0 : Math.sign(dy) * s, 1); }
  TUBE(m, [cx, cy, z + rise], [cx, cy, z + rise + 3], 0.3, Z.messing, 0.6); m.ell(cx, cy, z + rise + 1, 0.8, 0.8, 0.8, o => { o.c = Z.messing; o.sp = 0.7; o.sh = 40; }); }
function KAMIN(m, x, y, z0, z1) { B(m, x, y, z0, x + 3, y + 3, z1, mKlink(Z.ziegel, Z.ziegelD, 7325), 0); B(m, x - 0.5, y - 0.5, z1, x + 3.5, y + 3.5, z1 + 1, Z.stein, (o, u, v) => { o.c = u > 1 && v > 1 && u < 3 && v < 3 ? DARK : Z.stein; }); m.smoke.push([x + 1.5, y + 1.5, z1 + 2]); }
// Dachgaube mit eigenem Giebel nach vorn (dir 1) oder hinten (-1); yf = Vorderkante, tief = Länge bis ins Dach, rund = rundes Fenster
function GAUBE(m, xc, yf, tief, z, w, h, rise, dir, set, op) { op = op || {}; const f = dir > 0 ? 'y' : 'b', x0 = xc - w / 2, x1 = xc + w / 2, yb = yf - dir * tief, a = Math.min(yf, yb), b = Math.max(yf, yb), s = rise / (w / 2 + 0.5), L = Math.sqrt(1 + s * s), d = m.K > 2 ? 0.125 : 0.25, col = op.col || Z.creme;
  for (const q of 'xl') F(m, q, q === 'x' ? x1 : x0, a, b, z, z + h, mulc(col, 0.96)); F(m, f, yf, x0, x1, z, z + h + rise, (o, u, v) => { if (v > h && v - h > rise - Math.abs(u - w / 2) * s) { o.skip = true; return; } o.c = col; const r = Math.hypot(u - w / 2, v - h * 0.72); if (r < 2) { o.c = r > 1.35 ? Z.blau : GLO; if (r <= 1.35) { o.e = E(P.warm, 0.9); if (fein(m) && (Math.abs(u - w / 2) < 0.25 || Math.abs(v - h * 0.72) < 0.25)) { o.c = Z.blau; o.e = null; } } } });
  for (let Y = a - (dir < 0 ? 0.5 : 0); Y <= b + (dir > 0 ? 0.5 : 0) + 1e-6; Y += m.h5) for (let X = -w / 2 - 0.5; X <= w / 2 + 0.5 + 1e-6; X += d) { const o = m.reset(); K.slate(o, Math.abs(X) * L, Y - a, xc + X, Y, 7330, set[0], set[1], set[2], -1); if (Math.abs(Y - yf) > 0 && (Y - yf) * dir > 0.2) o.c = Z.creme; if (Math.abs(X) < 0.3) o.c = mulc(o.c, 1.3); o.bias = 0.3; m.put(xc + X, Y, z + h + rise + 0.5 - Math.abs(X) * s, X < 0 ? -s : s, 0, 1); } }
// Lüfter auf dem Flachdach, Oberlicht aus Glas
function LUEFTER(m, x, y, z) { B(m, x, y, z, x + 4, y + 3, z + 2.5, (o, u, v) => { o.c = mulc(P.blech, v % 1 < 0.5 ? 0.74 : 1); o.sp = 0.3; }, (o, u, v) => { const d = Math.hypot(u - 2, v - 1.5); o.c = d < 1.2 ? mulc(P.anthr, d < 0.4 ? 1.5 : 1) : P.blech; o.sp = 0.3; }); }
function OBERLICHT(m, x0, y0, x1, y1, z) { B(m, x0, y0, z, x1, y1, z + 1, Z.weiss, (o, u, v) => { if (u < 0.5 || v < 0.5 || u > x1 - x0 - 0.5 || v > y1 - y0 - 0.5 || u % 3 < 0.5) { o.c = Z.weiss; return; } o.c = (u + v) % 4 < 1 ? mixc(GLO, HIGL, 0.4) : GLO; o.sp = 0.8; o.sh = 50; o.e = E(P.warm, 0.45); }); }
// runde Uhr auf einer Wand
function UHR(m, f, pl, cA, cz, r) { F(m, f, pl, cA - r, cA + r, cz - r, cz + r, (o, u, v) => { const du = u - r, dv = v - r, d = Math.hypot(du, dv); if (d > r + 0.1) { o.skip = true; return; } if (d > r - 0.8) { o.c = Z.messing; o.sp = 0.5; return; } o.c = Z.weiss; o.e = E(P.warm, 0.8); const t = m.K > 2 ? 0.3 : PX(m) * 0.55;
    if ((Math.abs(du) < t && dv > -0.1 && dv < r - 1.3) || (Math.abs(dv) < t && du > -0.1 && du < r - 1.9) || (fein(m) && d > r - 1.5 && (Math.abs(du) < 0.3 || Math.abs(dv) < 0.3))) { o.c = P.schwarz; o.e = null; } }, 0.4); }
// ---------- Tore, Rampe, Markise ----------
function ROLLTOR(m, f, pl, a, w, z, h, col) { F(m, f, pl, a, a + w, z, z + h, (o, u, v) => { if (u < 0.5 || u > w - 0.5 || v > h - 0.5) { o.c = Z.creme; return; } o.c = mulc(col || P.blech, v % 1.5 < 0.5 ? 0.76 : 1.02); o.sp = 0.3; if (v < 0.5) o.c = DARK; if (fein(m) && Math.abs(u - w / 2) < 1 && v >= 1.5 && v < 2) o.c = P.anthr; if (v > h - 3.5 && v < h - 2 && u % 2.5 > 0.9 && u > 1 && u < w - 1) { o.c = GLO; o.e = E(P.warm, 0.7); } }, 0.3); STURZ(m, f, pl, a, w, z + h); }
function RAMPE(m, x0, y0, x1, y1, h) { B(m, x0, y0, 0, x1, y1, h, (o, u, v, w) => { o.c = v > h - 0.75 ? (Math.floor((u + v) / 1.5) % 2 ? P.gelb : P.anthr) : P.betonD; }, (o, u, v, X, Y) => { gBet(7330, 5)(o, u, v, X, Y); }); }
const MARKISE = (m, a0, a1, y, c) => AWN(m, 'y', y, a0, a1, 8.5, 2, 1.5, c || Z.blau, Z.weiss, 1.5);
// ---------- Außenanlagen ----------
const HECKE = (m, x0, y0, x1, y1, h) => HEDGE(m, x0, y0, x1, y1, h || 2, 7340 + x0);
// Gartenzaun aus Latten (ruhige Zeichnung aus world-art.js, von allen Seiten), entlang X oder Y
const ZAUN = (m, x0, y0, x1, y1, h, col) => K.hd.picket(m, x0, y0, x1, y1, h || 3, col || Z.weiss);
// Kübel mit Kugelbusch und Blüten
function KUEBEL(m, x, y, sd) { B(m, x - 1.5, y - 1.5, 0, x + 1.5, y + 1.5, 2, (o, u, v) => { o.c = mulc(Z.stein, v > 1.4 ? 1.08 : u < 0.5 || u > 2.5 ? 0.82 : 0.94); }, P.erde); BUSH(m, x, y, 1.5, 7350 + sd); m.ell(x, y, 3.2, 1.6, 1.6, 1.6, (o, t, p, X, Y, Zz) => { const q = hash(Math.round(X * 1.4), Math.round(Y * 1.4 + Zz * 2), 7351 + sd); if (K.hd.laub) K.hd.laub(o, X, Y, Zz, 7350 + sd, P.laub, P.laub2, P.laubH, 0.5, 0.86); if (q > 0.8) o.c = pick(sd, [P.rosa, P.gelb, P.weiss, P.koralle]); }); }
// Fahne am Mast (z0 = 0: Steinfuß auf dem Boden, sonst Dachmast), ruhige Welle, von allen Seiten. Steht nie vor der Schrift, daher meist auf dem First oder Flachdach
function FAHNE(m, x, y, z0, h, c1, c2) { h += z0; if (!z0) CYL(m, x, y, 1.6, 0, 1, Z.steinD, Z.stein); else CYL(m, x, y, 0.8, z0, z0 + 1, P.anthr); TUBE(m, [x, y, z0], [x, y, h], 0.35, Z.weiss, 0.4); m.ell(x, y, h + 0.5, 0.7, 0.7, 0.7, o => { o.c = Z.messing; o.sp = 0.7; });
  const L = 9, HH = 6, s = m.K > 2 ? 0.125 : m.K > 1 ? 0.25 : 0.5, quer = (m.rot | 0) % 2; for (let a = 0.5; a <= L; a += s) for (let b = 0; b <= HH; b += s) for (const sd of [1, -1]) { const o = m.reset(), w = Math.sin(a * 0.75) * 0.3, zz = h - 0.5 - b - a * 0.06; o.c = c1; if (a >= 2 && a <= 7 && b >= 1.25 && b <= 4.75) o.c = Math.abs(b - 1.5 - (2.5 - Math.abs(a - 4.5)) * 0.8) < (m.K > 2 ? 0.3 : 0.45) ? c1 : c2;   /* Postfahne: Briefumschlag */ o.c = mulc(o.c, 1 + Math.cos(a * 0.75) * 0.1); o.noH = true; o.bias = 0.4; if (quer) m.put(x + w, y + a, zz, sd, 0, 0); else m.put(x + a, y + w, zz, 0, sd, 0); } }
// Laterne mit warmem Licht
function LATERNE(m, x, y, h) { CYL(m, x, y, 0.9, 0, 1, P.anthr); TUBE(m, [x, y, 1], [x, y, h], 0.35, P.anthr, 0.3); B(m, x - 1, y - 1, h, x + 1, y + 1, h + 2.5, (o, u, v) => { if (u < 0.5 || u > 1.5) { o.c = P.anthr; return; } o.c = mixc(P.warm, Z.weiss, 0.5); o.e = E(P.warm, 1.6); }, 0); B(m, x - 1.5, y - 1.5, h + 2.5, x + 1.5, y + 1.5, h + 3, P.anthr, mulc(P.anthr, 1.3)); m.light(x, y, h + 1.5, 42, P.warm, 0.75, 'lamp'); }
// Paket (Karton mit Klebeband); Stapel
function PAKET(m, x, y, z, w, d, h, col, band) { col = col || Z.karton; B(m, x, y, z, x + w, y + d, z + h, (o, u, v, ww) => { o.c = mulc(col, v < 0.5 ? 0.82 : 0.97); if (Math.abs(u - ww / 2) < 0.3) o.c = band || mulc(col, 1.25); else if (fein(m) && u > ww - 1.4 && u < ww - 0.4 && v > h - 1.1 && v < h - 0.4) o.c = Z.weiss; }, (o, u, v) => { o.c = Math.abs(u - w / 2) < 0.3 || (band && Math.abs(v - d / 2) < 0.3) ? band || mulc(col, 1.3) : mulc(col, 1.1); }); }
function PAKETSTAPEL(m, x, y, z, n) { const A = [[0, 0, 0, 3, 2.5, 2.5], [3.5, 0, 0, 2.5, 2.5, 2, Z.kartonD], [0.5, 0.25, 2.5, 2.5, 2, 2, Z.kartonD, Z.rot], [3.5, 0.5, 2, 2, 1.5, 1.5, Z.weiss, Z.blau], [0.5, 3, 0, 2.5, 2, 1.5, Z.karton, Z.blau]]; for (let k = 0; k < Math.min(n, 5); k++) { const q = A[k]; PAKET(m, x + q[0], y + q[1], z + q[2], q[3], q[4], q[5], q[6], q[7]); } }
// Sackkarre/Handwagen mit Paketen (entlang Y)
function HANDWAGEN(m, x, y) { B(m, x, y, 1.5, x + 4, y + 6, 2, Z.holzD, (o, u, v) => { o.c = mulc(Z.holz, v % 1.5 < 0.5 ? 0.8 : 1.05); }); for (const a of [1, 5]) for (const s of [0, 3.5]) B(m, x + s, y + a - 0.75, 0, x + s + 0.5, y + a + 0.75, 1.5, TYRE, TYRE); TUBE(m, [x + 2, y + 6, 2], [x + 2, y + 8, 5], 0.25, P.anthr, 0.3); TUBE(m, [x + 1, y + 8, 5], [x + 3, y + 8, 5], 0.25, P.anthr, 0.3); PAKET(m, x + 0.5, y + 0.5, 2, 3, 2.5, 2.5); PAKET(m, x + 0.5, y + 3.5, 2, 2.5, 2, 1.5, Z.kartonD, Z.rot); }
// Blauer Briefkasten auf Beinen, runder Deckel, Klappe vorn
function BRIEFKASTEN(m, x, y, col) { col = col || Z.blau; for (const [a, b] of [[0, 0], [2, 0], [0, 2], [2, 2]]) B(m, x + a, y + b, 0, x + a + 0.5, y + b + 0.5, 1, P.anthr, 0); B(m, x, y, 1, x + 2.5, y + 2.5, 5, (o, u, v, w, h, f) => { o.c = mulc(col, v < 0.5 ? 0.72 : 1); o.sp = 0.3; if (f === 'y' && v >= 1 && v < 2.5 && u >= 0.5 && u < 2) o.c = Z.weiss; }, 0);
  for (let a = 0; a <= 3.1416; a += 0.12) for (let X = 0; X <= 2.5; X += m.h5) { const o = m.reset(), c = Math.cos(a), s = Math.sin(a); o.c = mulc(col, 1.08); o.sp = 0.4; if (c > 0.5 && c < 0.9 && X >= 0.5 && X <= 2) o.c = DARK; m.put(x + X, y + 1.25 + c * 1.25, 5 + s * 1.25, 0, c, s); } for (const f of 'xl') F(m, f, f === 'x' ? x + 2.5 : x, y, y + 2.5, 5, 6.25, (o, u, v) => { if (Math.hypot(u - 1.25, v) > 1.3) { o.skip = true; return; } o.c = mulc(col, 0.95); }); }
// Reihe Land-Briefkästen auf Holzbalken (entlang X), bunte Klappen mit rotem Fähnchen
function KASTENREIHE(m, x, y, n) { const L = n * 2.5; for (const a of [0.5, L - 1]) B(m, x + a, y + 0.75, 0, x + a + 0.5, y + 1.25, 3, Z.holzD, 0); B(m, x - 0.5, y, 3, x + L, y + 2, 3.5, Z.holzD, Z.holz);
  for (let k = 0; k < n; k++) { const c = [P.blech, P.koralleD, P.mintD, P.senf, P.himmel, P.blech][k % 6], X = x + k * 2.5; B(m, X, y, 3.5, X + 1.75, y + 2, 5.25, (o, u, v, w, h, f) => { o.c = mulc(c, (f === 'y' || f === 'b') && fein(m) && (u < 0.5 || u > 1.25) && v > 1.25 ? 0.7 : 0.95); o.sp = 0.3; if (fein(m) && f === 'y' && v >= 0.75 && v < 1.25 && u > 0.5 && u < 1.25) o.c = mulc(c, 0.5); }, o => { o.c = mulc(c, 1.15); o.sp = 0.3; }); if (k % 2 === 0) B(m, X + 1.75, y + 0.5, 4.5, X + 2, y + 1, 6, Z.rot, Z.rot); } }
// Fahrradständer mit Rädern (Räder entlang Y)
function RADSTAENDER(m, x, y, cols) { const n = cols.length; TUBE(m, [x - 0.5, y + 0.5, 0], [x - 0.5, y + 0.5, 2.5], 0.25, P.blech, 0.4); TUBE(m, [x + n * 2, y + 0.5, 0], [x + n * 2, y + 0.5, 2.5], 0.25, P.blech, 0.4); TUBE(m, [x - 0.5, y + 0.5, 2.5], [x + n * 2, y + 0.5, 2.5], 0.25, P.blech, 0.4); cols.forEach((c, k) => { if (c) BIKE(m, x + 0.75 + k * 2, y + 1.5, c, 'y'); }); }
// Lieferwagen 13 × 5,5 × 7,5 (80er-Kastenwagen), Länge entlang Y, Nase nach +Y. c = Grund, s = Streifen; rundum gezeichnet
function LIEFERWAGEN(m, x, y, c, s) { const W = 5.5, L = 13, nase = 3, x1 = x + W, y1 = y + L, rad = [2.75, 10.25]; c = c || Z.weiss; s = s || Z.blau; const lack = o => { o.sp = 0.25; o.sh = 30; };
  const seite = (o, a, v, hoch) => { for (const q of rad) { const d = Math.hypot(a - q, v - 0.35); if (d < 1.55) { o.c = d < 0.7 ? P.chrom : TYRE; return; } } o.c = mulc(c, v < 0.5 ? 0.6 : 0.96); if (v >= 2 && v < 3) o.c = s; if (fein(m) && v >= 1.5 && v < 2) o.c = Z.rot; lack(o); };
  for (const f of 'xl') F(m, f, f === 'x' ? x1 : x, y, y1, 0.75, 7.5, (o, u, v, w) => { const a = f === 'l' ? u : w - u; const kante = a > L - nase ? 3.25 : a > L - nase - 1.25 ? 3.25 + (L - nase - a) * 2.8 : 9; if (v > kante) { o.skip = true; return; } seite(o, a, v);
    if (a > 6.75 && a < 9.75 && v > 3.75 && v < 6 && v < kante - 0.6) { o.c = a < 7.25 ? mulc(c, 0.9) : mixc(GLU, GLO, (v - 3.5) / 2.5); o.sp = 0.6; } if (fein(m) && Math.abs(a - 6.25) < 0.3 && v > 0.9) o.c = mulc(o.c, 0.72); if (fein(m) && a > 7 && a < 7.8 && v >= 3.1 && v < 3.5) o.c = P.anthr; }, 0);
  for (const f of 'xl') BMP(m, f, f === 'x' ? x1 : x, y + 1, 4.5, { n: ['WWWW', 'WDDW', 'WWWW'].map(r => r.replace(/W/g, 'B').replace(/D/g, 'W')), h: ['BBBBBBBB', 'BWBBBBWB', 'BBWBBWBB', 'BBBWWBBB', 'BBBBBBBB', 'BBBBBBBB'] }, { B: s, W: Z.weiss }, 1.2);
  F(m, 'b', y, x, x1, 0.75, 7.5, (o, u, v, w, h) => { o.c = mulc(c, 0.95); lack(o); if (v < 0.75) { o.c = P.blechD; return; } if (v < 2 && (u < 0.75 || u > w - 0.75)) { o.c = Z.rot; o.e = E(P.nRot, 0.4); return; } if (v >= 2 && v < 3) o.c = s; if (Math.abs(u - w / 2) < 0.3) o.c = mulc(c, 0.6); if (v > 4 && v < 6 && u > 0.75 && u < w - 0.75 && Math.abs(u - w / 2) > 0.6) { o.c = GLU; o.sp = 0.5; } });
  F(m, 'y', y1, x, x1, 0.75, 4, (o, u, v, w) => { o.c = mulc(c, 1); lack(o); if (v < 0.75) { o.c = P.chrom; return; } if (v >= 1.25 && v < 2.25) { if (u < 1.25 || u > w - 1.25) { o.c = P.warm; o.e = E(P.warm, 0.9); } else o.c = fein(m) && (v * 2 | 0) % 2 ? P.blechD : P.anthr; } });
  TOP(m, x, y1 - nase, x1, y1, 4, (o, u) => { o.c = mulc(c, Math.abs(u - W / 2) < 1 ? 1.08 : 1); lack(o); });
  for (let t = 0; t <= 1.0001; t += m.K > 2 ? 0.06 : 0.1) F(m, 'y', y1 - nase - t * 1.25, x, x1, 4 + t * 3.5, 4 + t * 3.5 + 0.25, (o, u, v, w) => { const e = u < 0.5 || u > w - 0.5 || t > 0.9 || t < 0.1; o.c = e ? c : mixc(GLU, GLO, t); if (!e && Math.abs(u - 1.5 - t * 2) < 0.4) o.c = mixc(o.c, HIGL, 0.5); o.sp = e ? 0.25 : 0.7; });
  TOP(m, x, y, x1, y1 - nase - 1.25, 7.5, (o, u, v) => { o.c = mulc(c, u < 0.5 || u > W - 0.5 ? 0.9 : 1.03); if (fein(m) && v % 2 < 0.5 && u > 1 && u < W - 1) o.c = mulc(c, 0.93); lack(o); });
  for (const q of rad) for (const sx of [0, 1]) B(m, sx ? x1 - 0.5 : x, y + q - 1, 0, sx ? x1 : x + 0.5, y + q + 1, 0.75, TYRE, 0); }
// Boden: zonen = [[x0, y0, x1, y1, fn], …] (die letzte passende gewinnt), sonst Rasen
function GRUND(m, W, H2, zonen) { const r = gLawn(7360); G(m, 0.5, 0.5, W - 0.5, H2 - 0.5, (o, u, v, X, Y) => { let f = r; for (const q of zonen) if (X >= q[0] && Y >= q[1] && X <= q[2] && Y <= q[3]) f = q[4]; f(o, u, v, X, Y); }); }
// fein gepflasterter Weg mit Randstein
const gWeg = (x0, x1) => (o, u, v, X, Y) => { gBet(7361, 4)(o, u, v, X, Y); if (X < x0 + 0.75 || X > x1 - 0.75) o.c = mulc(Z.stein, 0.86); };
const reg = (id, fw, fh, tops, fn) => tops.forEach((t, i) => def(i ? id + (i + 1) : id, fw, fh, t, (m, v) => { if (m.rec) return; fn(m, v, i + 1); }));
const DAECHER = [[P.zRot, P.zRot2, P.zRot3], [P.zGrau2, P.zGrau, P.zGrau3], [P.zBraun3, P.zBraun, P.zBraun2], [P.zGrau2, P.zGrau, P.zGrau3]];   // je Haus-Variante: Ziegelrot, Schiefer, Braun, Schiefer

// =====================================================================================================
// Postamt „POST OFFICE“ (3×2): 1 Dorfpostamt mit offener Paket-Laube → 2 Laube wird Paketannahme mit Tor, Markisen, Postwagen → 3 hohe Sortierhalle mit Rampe → 4 Hauptpost mit Obergeschoss und Uhrturm
// =====================================================================================================
const TUER = [24, 25, 30, 30];   // wie im alten Modell (Türpunkt für alte Städte)
reg('postoffice', 3, 2, [56, 56, 58, 76], (m, v, lv) => {
  const dx = TUER[lv - 1], x0 = 1.5, x1 = 46.5, y0 = 5, y1 = 17, hx = lv >= 3 ? 18 : 12, zs = 9.5, zt = 19, wand = ZIEGELWAND({ s: 7301 }), hofB = lv >= 3 ? 17 : 12, dach = pick(v, DAECHER), hof = lv === 1 ? gKies(7362) : gAsph(7363);
  // --- Boden: Hof links, Weg zur Tür, Platz vor den Briefkästen, sonst Rasen
  const linie = (o, u, vv, X, Y) => { hof(o, u, vv, X, Y); if (lv >= 2 && Y > 19 && lv >= 3 && Math.abs(X - 9.25) < 0.4) o.c = mulc(Z.weiss, 0.85); };
  GRUND(m, 48, 32, [[0, 17, hofB, 32, linie], [dx - 3.5, 17, dx + 3.5, 32, gWeg(dx - 3.5, dx + 3.5)], [dx + 3.5, 24.5, lv <= 2 ? 45 : dx + 12, 29.5, gBet(7364, 4)], [x0 + 20, 2, x0 + 27, 5, gBet(7365, 4)]]);
  // --- Hauptbau
  B(m, hx, y0, 0, x1, y1, zs, wand, 0);
  const inn = lv === 1 ? [SCHALTER, PAKETREGAL, SCHALTER] : [PAKETREGAL, SCHALTER, PAKETREGAL], FE = lv <= 2 ? [[14, 5.5], [dx + 5, 5.5], [38.5, 5.5]] : [[20, 5.5], [35, 4.5], [41, 4]];
  FE.forEach(([a, w], i) => { FENSTER(m, 'y', y1, a, 2.5, w, 5.5, { mx: w > 5 ? 2.5 : 2, my: 4, inner: inn[i], light: i < 2 ? 0.45 : 0, lr: 30, sturz: lv >= 2 ? 0 : undefined }); if (lv >= 2) MARKISE(m, a - 0.5, a + w + 0.5, y1); });
  DOOR(m, 'y', y1, dx - 3, 6, 9, { dbl: 1, glass: 2, col: Z.blau, fr: Z.weiss, lit: 0.9 }); B(m, dx - 3.5, y1 + 0.5, 0, dx + 3.5, y1 + 2, 0.75, Z.steinD, Z.stein);
  for (const s of [-4, 4]) { B(m, dx + s - 0.25, y1, 6, dx + s + 0.5, y1 + 1, 7.5, o => { o.c = mixc(P.warm, Z.weiss, 0.4); o.e = E(P.warm, 1.4); }, P.anthr); } m.light(dx, y1 + 3, 8, 38, P.warm, 0.8, 'lamp');
  // Seite rechts: Fenster, Umschlag-Zeichen; hinten: Fenster mit Gittern, Hintertür, Zähler
  FENSTER(m, 'x', x1, 8.5, 2.5, 5, 5.5, { mx: 2.5, my: 4, light: 0.3, inner: PAKETREGAL });
  for (const a of lv >= 3 ? [31, 36.5, 41] : [14, 31, 36.5, 41]) FENSTER(m, 'b', y0, a, 3, 3.5, 5, { mx: 1.5, light: a === 31 ? 0.4 : 0, lr: 26 });
  DOOR(m, 'b', y0, 23.5, 4, 8.5, { glass: 1, col: Z.blauD }); B(m, 23, y0 - 1.5, 0, 28, y0, 0.75, Z.steinD, Z.stein); B(m, 20.5, y0 - 0.75, 3, 22, y0, 5.5, P.blechD, P.blech);
  // --- links: Laube (1), Paketannahme (2), Sortierhalle (3/4)
  if (lv === 1) {
    G(m, x0, y0, hx, y1, gBet(7366, 5)); const br = (o, u, vv) => { o.c = mulc(Z.holz, (vv % 2 < 0.5 ? 0.7 : 0.94) + hash(Math.floor(vv / 2), 1, 7367) * 0.1); };
    B(m, x0, y0, 0, hx, y0 + 0.5, zs, br, 0); for (const y of [y0, y1 - 1]) B(m, x0, y, 0, x0 + 1, y + 1, zs, Z.creme, 0); B(m, x0, y0 + 1, 0, x0 + 0.5, y1 - 1, 3, br, Z.holz);
    PAKETSTAPEL(m, 4, 7, 0.3, 5); PAKET(m, 8.5, 12, 0.3, 3, 3, 3, Z.kartonD, Z.blau); m.light(7, 13, 8, 24, P.warm, 0.5, 'lamp'); HANDWAGEN(m, 4.5, 19.5);
  } else {
    const hh = lv >= 3 ? 24 : zs, hw = lv >= 3 ? ZIEGELWAND({ s: 7302, c1: lin('#c07254'), c2: lin('#a65e46') }) : wand; B(m, x0, y0, 0, hx, y1, hh, hw, 0);
    if (lv === 2) { ROLLTOR(m, 'y', y1, 3.5, 7, 0, 8, P.blech); FENSTER(m, 'l', x0, 9, 3, 5, 5, { mx: 2.5, light: 0.3 }); ROLLTOR(m, 'b', y0, 4, 6, 0, 7.5, Z.blau); }
    else {
      RAMPE(m, x0 + 0.5, y1 + 0.5, hx - 1, y1 + 2, 1.5); for (const a of [3, 10.5]) ROLLTOR(m, 'y', y1, a, 6, 1.5, 7, P.blech); 
      FENSTER(m, 'l', x0, 6, 3, 4, 5, { mx: 2 }); FENSTER(m, 'l', x0, 12, 3, 4, 5, { mx: 2, light: 0.3 }); ROLLTOR(m, 'b', y0, 5, 7, 0, 8, Z.blau);
      for (const f of 'yb') for (const a of [3.5, 8.5, 13]) FENSTER(m, f, f === 'y' ? y1 : y0, a, 18.5, 3.5, 3.5, { mx: 1.5, sill: 0, sturz: 0 }); for (const a of [6.5, 11.5]) FENSTER(m, 'l', x0, a, 18.5, 3.5, 3.5, { mx: 1.5, sill: 0, sturz: 0 }); F(m, 'x', hx, y0, y1, zs, hh, hw);
      const t = GESIMSDACH(m, x0, y0, hx, y1, hh, Z.creme); OBERLICHT(m, 4.5, 7.5, 11, 14, t - 1.5); LUEFTER(m, 12.5, 7.5, t - 1.5);
    }
  }
  // --- Schriftband rundum, Dach bzw. Obergeschoss
  SCHRIFTBAND(m, 24, y0, y1, zs, 'POST OFFICE', { glow: lv >= 3 ? 0.35 : 0 }); for (const a of [dx - 11, dx + 11]) m.light(a, y1 + 4, 15, 26, P.warm, 0.45, 'lamp');
  const oben = ZIEGELWAND({ s: 7301, sockel: 0 }); if (lv <= 2) { B(m, x0, y0, zs, x1, y1, zt, oben, 0); SATTELDACH(m, x0, y0, x1, y1, zt, 7, dach, mKlink(Z.ziegel, Z.ziegelD, 7303)); KAMIN(m, 38, 6.5, 19, 28); GAUBE(m, dx, y1, 7, zt, 7, 2.5, 3.5, 1, dach); GAUBE(m, dx, y0, 7, zt, 7, 2.5, 3.5, -1, dach); for (const f of 'xl') F(m, f, f === 'x' ? x1 : x0, 9.5, 12.5, 19.5, 22, (o, u, vv) => { o.c = u < 0.5 || u > 2.5 || vv < 0.5 || vv > 2 ? Z.creme : mulc(P.anthr, vv % 1 < 0.5 ? 1 : 1.6); }, 0.3);
  } else if (lv === 3) { B(m, hx, y0, zs, x1, y1, zt, oben, 0); SATTELDACH(m, hx + 0.5, y0, x1, y1, zt, 7, dach, mKlink(Z.ziegel, Z.ziegelD, 7303), { rohr: ['xb'] }); KAMIN(m, 40, 6.5, 19, 28); GAUBE(m, dx, y1, 7, zt, 7, 2.5, 3.5, 1, dach); GAUBE(m, dx, y0, 7, zt, 7, 2.5, 3.5, -1, dach); }
  else {
    const ho = 28, og = ZIEGELWAND({ s: 7304, sockel: 0, eck: 1 }); B(m, hx, y0, zs, x1, y1, ho, og, 0);
    for (const f of 'yb') for (const a of [21.5, 28, 34.5, 40]) FENSTER(m, f, f === 'y' ? y1 : y0, a, 19, 4, 6, { mx: 2, my: 4, light: a === 28 ? 0.3 : 0, lr: 26, sturz: 0 }); FENSTER(m, 'x', x1, 9, 19, 4, 6, { mx: 2, my: 4, sturz: 0 });
    const t = GESIMSDACH(m, hx, y0, x1, y1, ho, Z.creme), a = dx - 4.5, b = 6.5, c = t - 1.5, h = 11.5; LUEFTER(m, 38, 8, c); KAMIN(m, 20.5, 6.5, c, c + 6);
    B(m, a, b, c, a + 9, b + 9, c + h, ZIEGELWAND({ s: 7305, sockel: 1, eck: 1 }), 0); for (const f of 'yxbl') UHR(m, f, f === 'y' ? b + 9 : f === 'b' ? b : f === 'x' ? a + 9 : a, (f === 'y' || f === 'b' ? a : b) + 4.5, c + 6.5, 3.5); m.light(dx, b + 12, c + 7, 30, P.warm, 0.4, 'win');
    B(m, a - 0.5, b - 0.5, c + h, a + 9.5, b + 9.5, c + h + 1, Z.creme, Z.stein); ZELTDACH(m, a - 1, b - 1, a + 10, b + 10, c + h + 1, 6.5, (o, d) => { o.c = mulc(P.kupfer, d % 1.5 < 0.5 ? 0.8 : 1); o.sp = 0.15; });
  }
  BRIEFZEICHEN(m, 'x', x1 + 0.5, 11, zs + 0.5); BRIEFZEICHEN(m, 'l', x0 - 0.5, 11, zs + 0.5);
  // --- Hof: Postwagen
  if (lv === 2) { LIEFERWAGEN(m, 3.5, 18.5); PAKETSTAPEL(m, hofB + 0.5, 18.5, 0.3, 2); }
  if (lv >= 3) { LIEFERWAGEN(m, 2.5, 19); if (lv === 4) LIEFERWAGEN(m, 10.5, 19); else { HANDWAGEN(m, 11.5, 20); PAKETSTAPEL(m, 10.5, 17.6, 1.5, 2); } }
  ZAUN(m, 0.75, 18.5, 0.75, 31, 3);
  // --- Vorgarten links vom Weg
  const gl = hofB + 1, gr = dx - 4.5; HECKE(m, gl, 29.5, gr, 31, 2); BED(m, lv === 2 ? gl + 7 : gl, 17.7, gr - 1.5, 19.2, 7370, [P.rosa, P.weiss, P.gelb]); KUEBEL(m, dx - 5.5, 20, 1); KUEBEL(m, dx + 5.5, 20, 1);
  RADSTAENDER(m, gl + 1, 22.5, lv === 1 ? [P.gelb, 0, P.rot] : lv === 2 ? [P.gelb, P.rot, P.himmel] : [P.gelb, P.gelb, P.rot]);
  // --- Vorgarten rechts: Beet, Bank, Briefkästen, Fahne, Hecke
  BED(m, dx + 7.5, 17.7, 44.5, 18.7, 7371, [P.koralle, P.gelb, P.weiss]); BRIEFKASTEN(m, dx + 4.5, 26); if (lv >= 2) BRIEFKASTEN(m, dx + 8, 26, lv >= 3 ? Z.rot : Z.blau); BENCH(m, 36.5, 20.5, 'x', Z.holz, 'b'); if (lv <= 2) KASTENREIHE(m, 37, 26.5, 3); else BUSH(m, 42.5, 25, 1.5, 7372, P.rosa);
  HECKE(m, dx + 4.5, 29.5, 47, 31, 2); HECKE(m, 45.5, 19.5, 47, 29.5, 2); FAHNE(m, lv <= 2 ? 8 : 13, lv <= 2 ? 11 : 13.5, lv <= 2 ? 26 : 25, 13, Z.blau, Z.weiss); LATERNE(m, dx - 5, 28, 9); if (lv >= 3) LATERNE(m, 44, 28, 9);
  // --- hinten und seitlich
  HECKE(m, x0, 0.75, x0 + 18, 2.25, 2.5); HECKE(m, x0 + 28, 0.75, 47, 2.25, 2.5); BIN(m, x0 + 29, 3.5, P.zGruen); PAKETSTAPEL(m, 16.5, 2.5, 0.3, 1);
  m.door = [dx / 16, 1.25]; m.sign = { X: 24, Y: y1, Z: zs + 4, c: 'blue' };
});
// ---------- Deckung für große Dachflächen (Großbauten) ----------
// Blech mit Stehfalz: a = quer zu den Falzen, b = Gefälle; einzelne Tafeln in leicht anderem Ton, versetzte Stöße, wenige Rostflecken
function BLECHDACH(o, a, b, col, s) { const n = Math.floor(a / 3 + 1e-4), q = a - n * 3, v = b + hash(n, 1, s) * 7, k = Math.floor(v / 8), h = hash(n, k, s + 1), r = v - k * 8; let c = mulc(col, 0.93 + h * 0.13); if (h > 0.93) c = mixc(c, P.rost, 0.28); if (r < 0.5) c = mulc(c, 0.8); else if (r < 1) c = mulc(c, 1.08); if (q < 0.5) c = mulc(col, 1.3); else if (q < 1) c = mulc(col, 0.72); o.c = c; o.sp = 0.3; o.sh = 20; }
// Dachpappe in Bahnen entlang X mit Nähten, Flicken und dunklen Wasserflecken
function PAPPDACH(o, X, Y, col, s) { const n = Math.floor(Y / 5 + 1e-4), q = Y - n * 5, x = X + hash(n, 2, s) * 17, k = Math.floor(x / 17), r = x - k * 17; let c = mulc(col, 0.93 + hash(n, k, s + 1) * 0.1); const gx = Math.floor(X / 13), gy = Math.floor(Y / 11), h = hash(gx, gy, s + 2), u = X - gx * 13 - 2 - h * 4, v = Y - gy * 11 - 2.5;
  if (h > 0.55) { const w = 3 + Math.floor(h * 8) % 3, d = 3.5; if (u >= 0 && u < w && v >= 0 && v < d) { o.c = mulc(col, u < 0.5 || v < 0.5 || u >= w - 0.5 || v >= d - 0.5 ? 0.72 : 0.86); o.sp = 0.05; return; } } else if (h < 0.25) { const d = Math.hypot((u - 3) / 1.6, v - 2.5) + (hash(Math.floor(X), Math.floor(Y), s + 3) - 0.5) * 0.5; if (d < 2) c = mulc(c, d < 1.4 ? 0.84 : 0.9); }
  if (q < 0.5) c = mulc(c, 0.76); else if (q < 1) c = mulc(c, 1.1); else if (r < 0.5) c = mulc(c, 0.82); else if (hash(Math.floor(X * 2), Math.floor(Y * 2), s + 4) > 0.94) c = mulc(c, 0.9); o.c = c; o.sp = 0.05; }
K.F73 = { Z, BLECHDACH, PAPPDACH, ZIEGELWAND, STURZ, FENSTER, SCHALTER, PAKETREGAL, SCHRIFTBAND, KLEIN, BLOCKSCHRIFT, BRIEFZEICHEN, SATTELDACH, FALLROHR, GESIMSDACH, ZELTDACH, KAMIN, LUEFTER, OBERLICHT, UHR, GAUBE, ROLLTOR, RAMPE, MARKISE, HECKE, ZAUN, KUEBEL, FAHNE, LATERNE, PAKET, PAKETSTAPEL, HANDWAGEN, BRIEFKASTEN, KASTENREIHE, RADSTAENDER, LIEFERWAGEN, GRUND, gWeg, reg, DAECHER };
})();
