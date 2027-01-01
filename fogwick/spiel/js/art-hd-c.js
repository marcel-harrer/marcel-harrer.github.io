// Fogwick – HD-Phase 2, Gruppe C (Handarbeit): Feinschliff der Demo-Gebäude – Werkstatt, Taxi, Spielhalle, Disco, Seniorenheim, Steinbruch,
// Sternwarte, Telefonzelle, Molkerei, Spielplatz, Arzt, Waschsalon. Arbeitsweise wie Gruppe B: Das bisherige Modell wird unverändert gebaut,
// danach kommen die feinen Bauteile darüber – nur bei Maßstab 2 (m.K > 1). Der normale Maßstab bleibt pixelgleich.
// Lädt nach art-hd-b.js (nutzt dessen Rundungs-Schutz und die HD-Rückseiten). 1 feiner Bildpunkt = 0,5 Welt-Einheiten.
(() => {
'use strict';
const K = window.WART && WART.K2, B2 = K && K.B2; if (!K || !B2 || !K.hd) { console.warn('art-hd-c: WART.K2.B2 fehlt'); return; }
const { def, P, C, E, lin, mulc, mixc, hash, fbm, pick } = K, HD = K.hd, { FN, DIM, TOPS } = B2;
const R2 = x => Math.round(x * 2), GLAS_O = lin('#5f8aa2'), GLAS_U = lin('#2f4a60'), HIGL = lin('#cfe4ee'), TYRE = lin('#22242a'), DARK = lin('#14151c'), ALU = lin('#aab4ba');
// ---------- Werkzeug ----------
// Fläche Punkt für Punkt: f = 'y' (+Y-Wand), 'x' (+X-Wand), 'Y' (Rückseite, −Y), 'X' (Rückseite, −X). iu läuft im Bild von links nach rechts.
function face(m, f, pl, a, z, w, h, bias, fn) { if (m.K > 2) return HD.faceE(m, f, pl, a, z, w, h, bias, fn, 1); if (m.rec) return; const nu = R2(w), nv = R2(h);
  for (let iu = 0; iu <= nu; iu++) for (let iv = 0; iv <= nv; iv++) { const o = m.reset(); o.bias = bias; o.fine = true; o.noH = true; fn(o, iu, iv, nu, nv); if (o.skip) continue; const Z = z + iv * 0.5;
    if (f === 'y') m.put(a + iu * 0.5, pl, Z, 0, 1, 0); else if (f === 'x') m.put(pl, a + w - iu * 0.5, Z, 1, 0, 0); else if (f === 'Y') m.put(a + w - iu * 0.5, pl, Z, 0, -1, 0); else m.put(pl, a + iu * 0.5, Z, -1, 0, 0); } }
// Deckfläche Punkt für Punkt (ix nach +X, iy nach +Y)
function topF(m, x0, y0, w, d, z, bias, fn) { if (m.K > 2) return HD.topE(m, x0, y0, w, d, z, bias, fn, 1); if (m.rec) return; const nx = R2(w), ny = R2(d);
  for (let iy = 0; iy <= ny; iy++) for (let ix = 0; ix <= nx; ix++) { const o = m.reset(); o.bias = bias; o.fine = true; o.noH = true; fn(o, ix, iy, nx, ny); if (o.skip) continue; m.put(x0 + ix * 0.5, y0 + iy * 0.5, z, 0, 0, 1); } }
// Zeichen-Bild (Zeilen von oben nach unten, 1 Zeichen = sc feine Punkte); pal: Zeichen -> Farbe oder { c, e, sp }
function bmp(m, f, pl, a, z, rows, pal, bias, sc) { sc = sc || 1; const H = rows.length, W = Math.max(...rows.map(r => r.length));
  face(m, f, pl, a, z, (W * sc - 1) / 2, (H * sc - 1) / 2, bias === undefined ? 0.5 : bias, (o, iu, iv) => { const ch = (rows[H - 1 - Math.floor(iv / sc)] || '')[Math.floor(iu / sc)], p = ch && pal[ch]; if (!p) { o.skip = true; return; } if (p.c) { o.c = p.c; o.e = p.e || null; o.sp = p.sp || 0.1; } else o.c = p; }); }
// Kleine 3×5-Schrift (feine Punkte) für Plakate, Preisschilder, Anzeigen
const MF = {}; ('A ###/# #/###/# #/# #|B ## /# #/## /# #/## |C ###/#  /#  /#  /###|D ## /# #/# #/# #/## |E ###/#  /## /#  /###|F ###/#  /## /#  /#  |G ###/#  /# #/# #/###|H # #/# #/###/# #/# #|I #/#/#/#/#|J   #/  #/  #/# #/###|K # #/# #/## /# #/# #|L #  /#  /#  /#  /###|M # #/###/###/# #/# #|N ###/# #/# #/# #/# #|O  # /# #/# #/# #/ # |P ###/# #/###/#  /#  |R ## /# #/## /# #/# #|S ###/#  /###/  #/###|T ###/ # / # / # / # |U # #/# #/# #/# #/###|V # #/# #/# #/# #/ # |W # #/# #/###/###/# #|X # #/# #/ # /# #/# #|Y # #/# #/ # / # / # |Z ###/  #/ # /#  /###|' +
  '0 ###/# #/# #/# #/###|1  # /## / # / # /###|2 ###/  #/###/#  /###|3 ###/  #/###/  #/###|4 # #/# #/###/  #/  #|5 ###/#  /###/  #/###|6 ###/#  /###/# #/###|7 ###/  #/  #/  #/  #|8 ###/# #/###/# #/###|9 ###/# #/###/  #/###|: _/#/_/#/_|- ___/___/###/___/___|! #/#/#/_/#|. _/_/_/_/#|* ___/# #/ # /# #/___')
  .split('|').forEach(s => { MF[s[0]] = s.slice(2).replace(/_/g, ' ').split('/'); }); MF[' '] = ['  ', '  ', '  ', '  ', '  '];
MF.Q = ['###', '# #', '# #', '###', '  #'];
const mrows = s => { const r = ['', '', '', '', '']; [...s].forEach((ch, k) => { const g = MF[ch] || MF[' ']; for (let i = 0; i < 5; i++) r[i] += (k ? ' ' : '') + g[i]; }); return r; };
// Große 6×10-Schrift aus world-art.js; das O hier bewusst runder (eindeutig kein D)
const O8 = ['..####..', '.######.', '###..###', '##....##', '##....##', '##....##', '##....##', '###..###', '.######.', '..####..'].map(r => r.replace(/\./g, ' '));
const brows = (s, roundO) => { const r = Array(10).fill(''); [...s].forEach((ch, k) => { const g = (roundO && ch === 'O') ? O8 : (HD.FONT6[ch] || HD.FONT6[' ']); if (HD.add6) HD.add6(r, ch, g, '  '); /* SCHILD: M/W mit Mittelspitze */ else for (let i = 0; i < 10; i++) r[i] += (k ? '  ' : '') + g[i]; }); return r; };
const glass = (o, iu, iv, nv, glow, lit, sd) => { let c = iv > nv * 0.55 ? GLAS_O : GLAS_U; const d = (iu + iv + (sd || 0)) % 11; if (d < 2 && iv > 1) c = mixc(c, HIGL, d ? 0.22 : 0.4); o.c = c; o.sp = 0.9; o.sh = 60; o.e = lit ? E(glow || P.warm, lit) : null; };
const wrapAll = (id, fn) => { const old = FN[id]; if (!old) return; def(id, DIM[id][0], DIM[id][1], TOPS[id], (m, v) => { old(m, v); fn(m, v); }); };
const wrap = (id, fn) => { const old = FN[id]; if (!old) return; def(id, DIM[id][0], DIM[id][1], TOPS[id], (m, v) => { old(m, v); if (m.K > 1) fn(m, v); }); };
// 80er-Auto (Länge entlang Y, Heck nach vorne): Seitenwand mit Türfuge, Griff, Stoßstangen, Fenster mit Säulen; Heck mit Rücklichtern und Kennzeichen
function carHD(m, x, y, col, stripe) { if (window.WART && WART.PARK) return;   /* 74-MASS: das Auto der Fahrzeug-Familie ist selbst fein */
  const wheelAt = (iu, iv) => Math.hypot(iu - 3.2, iv) < 2.4 || Math.hypot(iu - 10.8, iv) < 2.4;
  face(m, 'x', x + 3.45, y, 1, 7, 1.5, 0.45, (o, iu, iv, nu) => { if (wheelAt(iu, iv)) { o.skip = true; return; }
    if (iu === 0 || iu === nu) { o.c = iv === 1 ? P.chrom : mulc(col, 0.7); o.sp = 0.7; return; }
    let f = iv === 3 ? 1.14 : iv === 1 ? 0.8 : iv === 0 ? 0.55 : 1; if (iu === 7) f *= 0.68; o.c = mulc(col, f); o.sp = 0.5; o.sh = 40;
    if (stripe && iv === 2) { o.c = stripe; }
    if (iu === 8 && iv === 3) { o.c = P.chrom; o.sp = 0.9; } });
  face(m, 'x', x + 3.15, y + 1.6, 2.9, 3.8, 1.5, 0.45, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iu === 4 || iv === nv) { o.c = mulc(col, iv === nv ? 1.1 : 0.8); o.sp = 0.5; return; }
    o.c = (iu + iv) % 4 === 1 ? mixc(P.glasT, HIGL, 0.45) : mulc(P.glasT, iv === 0 ? 0.8 : 1); o.sp = 0.9; o.sh = 60; });
  face(m, 'y', y + 7.25, x, 1, 3.4, 1.8, 0.45, (o, iu, iv, nu) => { const side = iu <= 1 || iu >= nu - 1;
    if (iv === 0) { o.c = side ? mulc(P.chrom, 0.6) : P.chrom; o.sp = 0.8; return; }
    if (iv === 1 && side) { o.c = P.rot; o.e = E(P.nRot, 0.5); return; }
    if (iv === 1 && (iu === 3 || iu === 4)) { o.c = P.weiss; return; }
    o.c = mulc(col, iv === 3 ? 1.12 : iv === 2 ? 1 : 0.85); o.sp = 0.5; if (stripe && iv === 2) o.c = stripe; });
  face(m, 'y', y + 5.45, x + 0.3, 2.9, 2.8, 1.5, 0.45, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iv === nv) { o.c = mulc(col, iv === nv ? 1.1 : 0.85); o.sp = 0.5; return; }
    o.c = (iu + iv) % 4 === 0 ? mixc(P.glasT, HIGL, 0.45) : mulc(P.glasT, iv === 0 ? 0.8 : 1); o.sp = 0.9; o.sh = 60; });
}
// Lüftungsgerät auf dem Dach: Lamellen vorne, Lüfterrad oben
function acHD(m, x0, y0, x1, y1, z0, z1) {
  face(m, 'y', y1 + 0.06, x0, z0, x1 - x0, z1 - z0, 0.3, (o, iu, iv, nu, nv) => { const e = iu === 0 || iu === nu || iv === 0 || iv === nv; o.c = e ? mulc(P.blech, 1.12) : iv % 2 ? mulc(P.blechD, 0.7) : P.blech; o.sp = 0.4; });
  face(m, 'x', x1 + 0.06, y0, z0, y1 - y0, z1 - z0, 0.3, (o, iu, iv, nu, nv) => { const e = iu === 0 || iu === nu || iv === 0 || iv === nv; o.c = e ? P.blech : mulc(P.blechD, 1.05); o.sp = 0.4; if (!e && iu === nu - 2 && iv === nv - 2) { o.c = P.rot; } });
  const cx = (x1 - x0), cy = (y1 - y0), r = Math.min(cx, cy) - 1.2;
  topF(m, x0, y0, x1 - x0, y1 - y0, z1 + 0.06, 0.3, (o, ix, iy, nx, ny) => { const d = Math.hypot(ix - cx, iy - cy); if (ix === 0 || iy === 0 || ix === nx || iy === ny) { o.c = mulc(P.blech, 1.15); return; }
    if (d < r) { o.c = d < 1.1 ? P.blech : mulc(P.anthr, 0.8); o.sp = 0.3; return; } o.c = d < r + 1 ? mulc(P.blechD, 0.9) : mulc(P.blech, 0.96); o.sp = 0.4; });
}
// Zifferblatt: f 'y' oder 'Y', Mitte (ca, cz), Halbmesser r in feinen Punkten, Zeit h:mm
function clockHD(m, f, pl, ca, cz, r, hh, mm, rim, glowK) { const am = mm / 60 * Math.PI * 2, ah = ((hh % 12) + mm / 60) / 12 * Math.PI * 2, seg = (x, y, an, L) => { const dx = Math.sin(an), dy = Math.cos(an), t = Math.max(0, Math.min(L, x * dx + y * dy)); return Math.hypot(x - dx * t, y - dy * t) < 0.56; };
  face(m, f, pl, ca - r / 2, cz - r / 2, r, r, 0.6, (o, iu, iv) => { const x = iu - r, y = iv - r, d = Math.hypot(x, y); if (d > r + 0.35) { o.skip = true; return; } if (d > r - 0.75) { o.c = rim; o.sp = 0.7; o.sh = 40; return; }
    o.c = lin('#f4ecd4'); o.e = E(P.warm, glowK); o.sp = 0.2;
    if (seg(x, y, am, r - 1.4) || seg(x, y, ah, r * 0.5) || d < 0.6) { o.c = P.schwarz; o.e = null; return; }
    if (d > r - 2.2 && ((Math.abs(x) < 0.5) || (Math.abs(y) < 0.5))) { o.c = mulc(P.braunD, 0.9); o.e = null; } }); }
const lit = (c, k) => ({ c, e: E(c, k) });
// Seitenfenster der Hallen-Gebäude (+X-Wand): Rahmen, Bank, innen frei gestaltbar (in: 11 × 8 feine Punkte, von links unten)
function sideWin(m, o, fr, fn) { const a = o.y0 + 3;
  face(m, 'x', o.x1 + 0.4, a, 3.5, 6, 4.5, 0.42, (q, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iv === 0 || iv === nv) { q.c = mulc(fr, iv === nv ? 1.08 : iu === nu ? 0.82 : iv === 0 ? 0.88 : 1); q.sp = 0.3; return; } fn(q, iu - 1, iv - 1, nu - 2, nv - 2); });
  face(m, 'x', o.x1 + 0.5, a - 0.5, 3, 7, 0, 0.4, (q, iu, iv, nu) => { q.c = mulc(P.beton, iu === 0 || iu === nu ? 0.8 : 1.15); }); }
const icon = (rows, pal, bg) => (q, x, y, nx, ny) => { const ch = (rows[ny - y] || '')[x], p = ch && pal[ch]; if (p) { q.c = p.c || p; q.e = p.e || null; q.sp = 0.2; } else bg(q, x, y); };
// Dach-Lüfter als eigenes Bauteil (Kasten + feine Lamellen)
function roofAC(m, x0, y0, x1, y1, z) { m.box(x0, y0, z, x1, y1, z + 1.8, o => { o.c = P.blech; o.sp = 0.4; }, o => { o.c = P.blech; }); acHD(m, x0, y0, x1, y1, z, z + 1.8); }
// Rahmen-Plakat an der Vorderwand
const poster = (m, pl, a, z, rows, pal) => bmp(m, 'y', pl, a, z, rows, pal, 0.3);

// ====================== Autowerkstatt (garage1–4): offene Hebebühne, Sektionaltor, Werkzeugwagen, Ölregal ======================
const BAY = ['###############', '#sssssssssssss#', '#SSSSSSSSSSSSS#', '#......L......#', '#.............#', '#.pppppp..tt..#', '#.prwpyp..tt..#', '#.pppppp......#', '#.............#', '#...RRRRRRR...#', '#..RGGgGGGGR..#', '#..RGgGGGGGR..#', '#.RRRRRRRRRRR.#', '#.HHRKKKKKRHH.#', '#.CCCCCCCCCCC.#', '#.TT.......TT.#', '#ooooooooooooo#'];
function bayOpen(m, pl, gx, col) { const IN = lin('#2c3038');
  bmp(m, 'y', pl, gx, 0, BAY, { '#': P.betonD, s: lit(mulc(P.blech, 1.05), 0), S: mulc(P.blechD, 0.7), '.': { c: IN, e: E(P.warm, 0.2) }, t: TYRE, l: lit(lin('#ffe9b0'), 1.2), L: lit(lin('#fff6d8'), 2.4), p: { c: lin('#8a6a48'), e: E(P.warm, 0.2) }, r: P.rot, w: P.chrom, y: P.gelb, b: P.blau,
    Y: { c: P.gelb, e: E(P.gelb, 0.12) }, R: { c: col, e: E(col, 0.15), sp: 0.5 }, G: { c: GLAS_O, sp: 0.9 }, g: { c: HIGL, sp: 0.9 }, H: lit(lin('#fff2b0'), 0.7), K: mulc(P.anthr, 0.7), C: { c: P.chrom, sp: 0.8 }, T: TYRE, '=': mulc(P.gelb, 0.75), '+': mulc(P.gelb, 0.55), o: mulc(IN, 0.6) }, 0.27); }
function bayShut(m, pl, gx) { face(m, 'y', pl, gx, 0, 7, 8, 0.27, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iv === nv) { o.c = mulc(P.betonD, iv === nv ? 1.1 : 0.9); return; }
  const sec = iv % 4; let c = mulc(P.blech, sec === 0 ? 0.62 : sec === 3 ? 1.08 : 0.97); if (iv >= 9 && iv <= 11 && iu > 1 && iu < nu - 1) { if (iv !== 10 || iu % 4 === 3) c = mulc(P.blechD, 0.8); else { o.c = P.glasT; o.sp = 0.9; o.e = E(P.warm, 0.5); return; } }
  if (iv === 1) c = mulc(P.schwarz, 1.6); if (iv === 5 && Math.abs(iu - nu / 2) <= 1) c = P.schwarz; o.c = c; o.sp = 0.4; }); }
const OILS = ['RRRRRRRRRRR', 'RWWWWWWWWWR', 'RW#W#W#WWWR'.replace(/W#W#W#W/, 'WOWIWLW'), 'RWWWWWWWWWR', 'RRRRRRRRRRR'];
function oilSign(m, f, pl, a, z) { const t = mrows('OIL'), W = t[0].length + 4, rows = ['R'.repeat(W), 'R' + 'W'.repeat(W - 2) + 'R'].concat(t.map(r => 'RW' + r.replace(/#/g, 'K').replace(/ /g, 'W') + 'WR'), ['R' + 'W'.repeat(W - 2) + 'R', 'R'.repeat(W)]);
  bmp(m, f, pl, a, z, rows, { R: { c: P.rot, sp: 0.5 }, W: { c: P.weiss, sp: 0.5, e: E(P.weiss, 0.12) }, K: lin('#1c3c80') }, 0.3); }
for (let lv = 1; lv <= 4; lv++) wrap('garage' + lv, (m, v) => { const o = { x0: lv === 1 ? 6 : 4, x1: lv === 1 ? 26 : 28, y0: 3, y1: 15.5, wh: [0, 11, 12, 18, 24][lv] }, pl = o.y1 + 0.3;
  if (lv === 1) bayShut(m, pl, 12.4); else { bayOpen(m, pl, 12.4, P.rot); if (lv === 3) bayShut(m, pl, 20.2); if (lv === 4) bayOpen(m, pl, 20.2, P.senf); }
  // Seitenfenster: Regal mit Öldosen
  sideWin(m, o, P.blau, (q, x, y) => { if (y === 3) { q.c = lin('#c9b48a'); q.e = E(P.warm, 0.3); return; } if (y < 7 && y !== 6 && x % 3 !== 2 && x > 0 && x < 10) { const c = [P.rot, P.gelb, P.blau, P.weiss][(Math.floor(x / 3) + (y > 3 ? 2 : 0)) % 4]; if (y === 6 || (y === 2 && x % 3 === 1)) { glass(q, x, y, 8, P.warm, 0.7, 2); return; } q.c = mulc(c, x % 3 ? 0.85 : 1.1); q.e = E(c, 0.35); q.sp = 0.3; return; } glass(q, x, y, 8, P.warm, 0.7, 2); });
  if (lv === 2) oilSign(m, 'y', pl, 21, 4.5); if (lv >= 3) oilSign(m, 'x', o.x1 + 0.14, 6.5, 10);
  if (lv >= 2) carHD(m, 18, 22, P.senf); if (lv >= 3) { carHD(m, 22.4, 22.4, P.rot);
    // Werkzeugwagen: Schubladen mit Griffen, Werkzeug auf der Ablage
    face(m, 'y', 24.06, 8, 0, 3, 3, 0.3, (q, iu, iv, nu, nv) => { if (iv === 0) { if (iu !== 0 && iu !== nu) { q.skip = true; return; } q.c = TYRE; return; } const e = iu === 0 || iu === nu; q.c = mulc(P.rot, e ? 0.7 : iv % 2 ? 1.08 : 0.72); q.sp = 0.5; if (!e && iv % 2 && iu >= 2 && iu <= nu - 2) { q.c = P.chrom; q.sp = 0.9; } });
    face(m, 'x', 11.06, 20, 0.5, 4, 2.5, 0.3, (q, iu, iv, nu, nv) => { q.c = mulc(P.rot, iu === 0 || iu === nu ? 0.55 : iv === nv ? 0.9 : 0.72); q.sp = 0.4; });
    topF(m, 8, 20, 3, 4, 3.26, 0.3, (q, ix, iy, nx, ny) => { const e = ix === 0 || iy === 0 || ix === nx || iy === ny; q.c = e ? mulc(P.blech, 1.15) : mulc(P.blechD, 0.9); q.sp = 0.5; if (!e && iy >= 2 && iy <= 6 && ix === 2) { q.c = P.chrom; q.sp = 0.9; } if (!e && ix === 4 && iy >= 3 && iy <= 5) q.c = P.gelb; if (!e && ix === 4 && iy === 6) q.c = P.rot; }); }
  if (lv === 2 || lv === 3) roofAC(m, o.x1 - 8, o.y0 + 2.5, o.x1 - 4, o.y0 + 5.5, o.wh + 0.2);
});

// ====================== Taxi-Zentrale (taxi1–4): Funkzentrale im Fenster, Schachbrett-Band, Taxis mit Streifen ======================
const MAPR = ['BBBBBBB', 'BgggbgB', 'BgrgbgB', 'BggbbgB', 'BgbgrgB', 'BBBBBBB'];
for (let lv = 1; lv <= 4; lv++) wrap('taxi' + lv, (m, v) => { const o = { x0: lv === 1 ? 8 : 4, x1: lv === 1 ? 24 : 28, y0: 3, y1: 15.5, wh: [0, 10, 12, 14, 21][lv], dx: lv === 1 ? 12 : 8 }, pl = o.y1 + 0.3;
  const chk = (q, iu, iv) => { q.c = ((iu >> 2) + (iv >> 1)) % 2 ? P.anthr : P.gelb; q.sp = 0.3; };
  face(m, 'y', pl, o.x0, 2, o.x1 - o.x0, 1.5, 0.26, (q, iu, iv) => { const X = o.x0 + iu * 0.5; if (Math.abs(X - o.dx) < 2.9) { q.skip = true; return; } chk(q, iu, iv); });
  face(m, 'x', o.x1 + 0.1, o.y0, 1.5, o.y1 - o.y0, 1.5, 0.26, (q, iu, iv) => chk(q, iu + 1, iv));
  if (lv >= 2) face(m, 'y', pl + 0.04, 13, 4, 13, 4.5, 0.27, (q, iu, iv, nu, nv) => { const mu = iu === 0 || iu === 9 || iu === 17 || iu === nu;
    if (mu || iv === 0 || iv === nv) { q.c = mulc(P.weiss, iv === 0 ? 0.8 : iu === nu ? 0.85 : 1); q.sp = 0.3; return; }
    glass(q, iu, iv, nv, P.warm, 0.85, 4);
    if (iu < 9) { const r = MAPR[7 - iv], ch = r && r[iu - 1]; if (ch && iv >= 2) { q.c = { B: P.braunD, g: lin('#b9d39a'), b: lin('#8fc0dc'), r: P.rot }[ch]; q.e = E(P.warm, 0.4); q.sp = 0.1; } if (iv === 1) { q.c = iu === 3 ? P.nGruen : iu === 5 ? P.rot : mulc(P.braun, 0.9); q.e = iu === 3 ? E(P.nGruen, 1.4) : E(P.warm, 0.25); } }
    else if (iu < 17) { if (iv >= 5 && iv <= 7 && iu >= 11 && iu <= 15) { q.c = lin('#6a4a30'); q.e = E(P.warm, 0.3); if (iv === 6 && iu % 2 === 0) { q.c = P.gold; q.sp = 0.9; } } if (iv <= 2 && iu >= 11 && iu <= 15) { q.c = iv === 2 ? mulc(P.zGruen, 1.2) : P.zGruen; q.e = E(P.warm, 0.2); } }
    else { const tr = mrows('24'), ty = 7 - iv, tx = iu - 19; if (iv >= 2 && iv <= 8 && iu >= 18 && iu <= 25) { const on = ty >= 0 && ty < 5 && tr[ty][tx] === '#'; q.c = on ? P.schwarz : P.gelb; q.e = on ? null : E(P.nGelb, 0.6); q.sp = 0.1; } } });
  sideWin(m, o, P.anthr, (q, x, y) => { glass(q, x, y, 8, P.warm, 0.7, 6); if (y >= 5 && x >= 1 && x <= 9) { q.c = y === 6 && x % 2 ? P.schwarz : P.gelb; q.e = E(P.nGelb, 0.5); } if (y <= 1 && x >= 2 && x <= 8) { q.c = mulc(P.braun, y ? 1.1 : 0.85); q.e = E(P.warm, 0.25); } });
  const n = [1, 2, 2, 3][lv - 1]; for (let k = 0; k < n; k++) { const px = 22 - k * 6.4, py = 20.4; carHD(m, px, py, P.gelb, P.anthr); if (window.WART && WART.PARK) continue;   /* 74-MASS */
    face(m, 'x', px + 3.5, py + 0.5, 2, 6, 0, 0.5, (q, iu) => { q.c = iu % 2 ? P.anthr : P.weiss; });
    bmp(m, 'y', py + 4.26, px + 1, 4.5, ['KKK', 'YYY'], { K: P.anthr, Y: lit(lin('#fff3a0'), 1.8) }, 0.5); }
  if (lv >= 2) roofAC(m, o.x0 + 3, o.y0 + 2.5, o.x0 + 7, o.y0 + 5.5, o.wh + 0.2);
});

// ====================== Spielhalle (arc2–4; arc1 ist die alte „arcade“): Automaten im Schaufenster, Neon-Blitz, Plakat ======================
const BLITZ = ['......GGGG.', '.....GGGG..', '....GGGG...', '...GGGGGGG.', '......GGG..', '.....GGG...', '....GG.....', '...G.......'];
for (let lv = 2; lv <= 4; lv++) wrap('arc' + lv, (m, v) => { const o = { x0: 4, x1: 28, y0: 3, y1: 15.5, wh: [0, 0, 13, 15, 22][lv] }, pl = o.y1 + 0.3, ROOM = lin('#241c3a');
  const SCR = [P.nCyan, P.nGruen, P.nPink, P.nGelb], CAB = [lin('#2a4a9a'), lin('#9a2a3a'), lin('#2a7a5a'), lin('#7a3a9a')];
  face(m, 'y', pl + 0.04, 6, 2.5, 12, 6, 0.27, (q, iu, iv, nu, nv) => { const k = Math.min(3, Math.floor(iu / 6)), ju = iu - k * 6;
    if (iu === 0 || iu === nu || iv === 0 || iv === nv || iu === 12) { q.c = mulc(P.weiss, iv === 0 ? 0.8 : iu === nu ? 0.85 : 1); q.sp = 0.3; return; }
    q.c = ROOM; q.e = E(P.nLila, 0.28); q.sp = 0.6;
    if (iv === nv - 1) { q.c = (iu % 4 < 2) ? P.nPink : P.nCyan; q.e = E(q.c, 1.6); return; }
    if (ju === 0 || ju === 6) return; const c = CAB[(k + lv) % 4], s = SCR[(k * 3 + lv) % 4];
    if (iv <= 3) { q.c = mulc(c, ju === 1 || ju === 5 ? 0.6 : iv === 2 ? 1.25 : 0.9); q.e = E(c, 0.2); if (iv === 2 && ju === 3) { q.c = P.gelb; q.e = E(P.nGelb, 0.5); } }
    else if (iv === 4) { q.c = mulc(P.blech, 0.9); q.e = E(P.kalt, 0.25); if (ju === 2) { q.c = P.rot; q.e = E(P.nRot, 0.8); } if (ju === 4) { q.c = P.gelb; q.e = E(P.nGelb, 0.8); } }
    else if (iv <= 7) { if (ju === 1 || ju === 5) { q.c = mulc(c, 0.5); return; } const h = hash(iu, iv, 7301 + lv); q.c = h > 0.55 ? s : lin('#0c1024'); q.e = E(s, h > 0.55 ? 1.5 : 0.35); q.sp = 0.8; }
    else if (iv === 8) { q.c = ju % 2 ? P.weiss : s; q.e = E(s, 1.2); }
    else if (iv === 9) { q.c = mulc(c, 0.7); } });
  sideWin(m, o, P.tuerkis, icon(BLITZ, { G: lit(P.nGruen, 1.7) }, (q, x, y) => { q.c = ROOM; q.e = E(P.nLila, 0.3); q.sp = 0.7; if ((x + y) % 9 === 0) q.c = mulc(ROOM, 1.5); }));
  // Plakat neben der Tür: Rakete vor Sternenhimmel
  poster(m, pl, 25, 3, ['WWWWWW', 'WnnynW', 'WnrnnW', 'WrwrnW', 'WrwrnW', 'WrrrnW', 'WryrnW', 'WnynyW', 'WWWWWW'], { W: P.weiss, n: lit(lin('#1a2050'), 0.3), y: lit(P.nGelb, 1), r: lit(P.rot, 0.4), w: lit(P.weiss, 0.6) });
  roofAC(m, o.x1 - 8, o.y0 + 2.5, o.x1 - 4, o.y0 + 5.5, o.wh + 0.2);
});

// ====================== Disco (disco1–4): Glasbaustein-Lichtwände, Lauflichter am Vordach, Neon-Note, Plakat-Kasten ======================
const NOTE = ['...........', '....ccccc..', '....c...c..', '....c...c..', '....c...c..', '..ccc.ccc..', '.cccc.cccc.', '..cc...cc..'];
for (let lv = 1; lv <= 4; lv++) wrap('disco' + lv, (m, v) => { const o = { x0: lv === 1 ? 7 : 4, x1: lv === 1 ? 25 : 28, y0: 3, y1: 15.5, wh: [0, 11, 13, 15, 22][lv] }, pl = o.y1 + 0.3, dx = 22, NC = [P.nPink, P.nCyan, P.nGelb];
  for (let k = 0; k < (lv === 1 ? 2 : 3); k++) { const c = NC[k]; face(m, 'y', pl, 6 + k * 5 + (lv === 1 ? 2 : 0) * 0, 3, 3, 5, 0.27, (q, iu, iv, nu, nv) => { if (iv > 9) { q.c = P.anthr; return; }
    if (iu % 3 === 0 || iv % 3 === 0) { q.c = mulc(P.anthr, iu === 0 || iv === 0 ? 0.8 : 1.3); return; } const h = hash(Math.floor(iu / 3) + k * 7, Math.floor(iv / 3), 7411 + lv), hi = (iu % 3 === 1 && iv % 3 === 2);
    q.c = hi ? mixc(c, P.weiss, 0.55) : mulc(c, 0.75 + h * 0.4); q.e = E(c, 0.35 + h * 1.1); q.sp = 0.9; q.sh = 50; }); }
  // Lauflichter am Türvordach
  face(m, 'y', o.y1 + 2.26, dx - 3, 9, 6, 0, 0.5, (q, iu) => { q.c = iu % 2 ? lin('#fff3b0') : mulc(P.gold, 0.7); q.e = iu % 2 ? E(P.nGelb, 1.8) : null; });
  face(m, 'x', dx + 3.06, o.y1, 9, 2, 0, 0.5, (q, iu) => { q.c = iu % 2 ? lin('#fff3b0') : mulc(P.gold, 0.7); q.e = iu % 2 ? E(P.nGelb, 1.8) : null; });
  if (lv >= 2) { poster(m, pl, 25.25, 3, ['GGGGGG', 'GppwpG', 'GpwwwG', 'GppwpG', 'GpcppG', 'GpccpG', 'GpcppG', 'GGGGGG'], { G: { c: P.gold, sp: 0.8 }, p: lit(lin('#5a1a5a'), 0.4), w: lit(P.weiss, 1), c: lit(P.nCyan, 1.2) });
    sideWin(m, o, P.flieder, icon(NOTE, { c: lit(P.nCyan, 1.8) }, (q, x, y) => { q.c = lin('#1c1430'); q.e = E(P.nPink, 0.25); q.sp = 0.7; if (hash(x, y, 7420) > 0.9) { q.c = P.nPink; q.e = E(P.nPink, 1.4); } })); }
  if (lv === 2 || lv === 3) roofAC(m, 6, o.y0 + 2.5, 10, o.y0 + 5.5, o.wh + 0.2);
});

// ---------- Rundes: Punkte auf einem Zylinder-Mantel (Winkel a0..a1 im Bogenmaß) ----------
function cylF(m, cx, cy, R, a0, a1, z0, z1, bias, fn) { if (m.rec) return; const da = 0.3 / R, na = Math.max(1, Math.round((a1 - a0) / da)), nz = R2(z1 - z0);
  for (let ia = 0; ia <= na; ia++) { const a = a0 + (a1 - a0) * ia / na, cs = Math.cos(a), sn = Math.sin(a); for (let iz = 0; iz <= nz; iz++) { const o = m.reset(); o.bias = bias; o.fine = true; o.noH = true; fn(o, ia, iz, na, nz, a); if (o.skip) continue; m.put(cx + cs * R, cy + sn * R, z0 + iz * 0.5, cs, sn, 0); } } }
// Steh-Schild auf zwei Pfosten, von vorne und hinten lesbar (Zeilen in 3×5-Schrift)
// SCHILD: dieselbe Tafel flach an einer Wand (f = 'Y' Rückwand, 'X' linke Wand)
function wandTafel(m, f, pl, a, z, lines, bg, fg, rim) { const rws = []; lines.forEach((s, k) => { if (k) rws.push(''); mrows(s).forEach(r => rws.push(r)); }); const Wp = Math.max(...rws.map(r => r.length)) + 4, Hp = rws.length + 4;
  face(m, f, pl, a, z, (Wp - 1) / 2, (Hp - 1) / 2, 0.9, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iv === 0 || iv === nv) { o.c = rim; return; } const r = rws[nv - 2 - iv] || '', off = Math.floor((Wp - 4 - r.length) / 2); o.c = r[iu - 2 - off] === '#' ? fg : bg; o.sp = 0.2; o.e = E(o.c, 0.1); }); }
function standSign(m, x, y, z, lines, bg, fg, rim, post) { const rws = []; lines.forEach((s, k) => { if (k) rws.push(''); mrows(s).forEach(r => rws.push(r)); }); const Wp = Math.max(...rws.map(r => r.length)) + 4, Hp = rws.length + 4, w = (Wp - 1) / 2, h = (Hp - 1) / 2;
  for (const px of [x + 0.5, x + w - 0.5]) m.tube([px, y, 0], [px, y, z + h], 0.3, o => { o.c = post; });
  if (!m.rec) m.box(x, y - 0.2, z, x + w, y + 0.2, z + h, o => { o.c = rim; }, o => { o.c = rim; });
  for (const f of ['y', 'Y']) face(m, f, f === 'y' ? y + 0.26 : y - 0.26, x, z, w, h, 0.4, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iv === 0 || iv === nv) { o.c = rim; return; } const r = rws[nv - 2 - iv] || '', off = Math.floor((Wp - 4 - r.length) / 2); o.c = r[iu - 2 - off] === '#' ? fg : bg; o.sp = 0.2; o.e = E(o.c, 0.1); });
  return w; }

B2.back(old => (m, rc, ax, FA, FB, sd) => { if (m.K > 1 && m._noBack) return; return old(m, rc, ax, FA, FB, sd); });

// ====================== Seniorenheim (senior1–4): „ROSE HILL“-Gartenschild, feine Balkongitter, Handlauf an der Rampe, Seerosen ======================
for (let lv = 1; lv <= 4; lv++) wrap('senior' + lv, (m, v) => { const F = lv, fh = 8.4, x0 = 4, x1 = lv >= 3 ? 34 : 32, y0 = 3, y1 = 16, dx = 18, wc = [P.creme, P.creme, P.senf, P.creme][lv - 1];
  standSign(m, 25.5, 30, 2, ['ROSE', 'HILL'], lin('#f3ead0'), lin('#2f6a3c'), lin('#2f6a3c'), P.weiss);
  if (lv >= 2 && !m.rec && (m.rot === 1 || m.rot === 2)) wandTafel(m, 'Y', y0 - 0.3, 7, fh + 1, ['ROSE', 'HILL'], lin('#f3ead0'), lin('#2f6a3c'), lin('#2f6a3c'));   // SCHILD: von hinten verdeckt das Haus das Gartenschild → Tafel an der Rückwand
  bmp(m, 'y', 30.3, 34.5, 5, ['.r.', 'rRr', '.r.', '.g.', 'gg.'], { r: P.rot, R: lin('#ff8a8a'), g: P.gruen }, 0.5);
  for (let f = 1; f < F; f++) { const z = 3 + f * fh;   // Balkon: Handlauf, Stäbe, Blumenkästen, Bodenplatte mit Schattenkante
    face(m, 'y', y1 + 2.26, x0 + 1.5, z - 1.5, 11, 3, 0.3, (o, iu, iv, nu, nv) => { if (iv === 0) { o.c = mulc(P.stein, 0.72); return; } if (iv === 1) { o.c = mulc(P.stein, 1.12); return; }
      if (iv === nv) { o.c = P.weiss; o.sp = 0.4; return; } if (iu === 0 || iu === nu || iu % 6 === 0) { o.c = P.weiss; return; } if (iv === nv - 1 && (iu % 6 === 2 || iu % 6 === 3)) { o.c = [P.rot, P.rosa, P.gelb, P.flieder][(Math.floor(iu / 6) + f) % 4]; return; } if (iv === nv - 2 && iu % 6 >= 2 && iu % 6 <= 4) { o.c = P.gruen; return; } if (iu % 2) { o.c = mulc(P.weiss, 0.9); return; } o.skip = true; });
    face(m, 'x', x0 + 12.66, y1, z - 1.5, 2, 3, 0.3, (o, iu, iv, nu, nv) => { if (iv <= 1) { o.c = mulc(P.stein, iv ? 0.95 : 0.6); return; } if (iv === nv || iu === 0) { o.c = mulc(P.weiss, 0.85); return; } if (iu % 2) { o.c = mulc(P.weiss, 0.75); return; } o.skip = true; }); }
  // Geschossgesims
  for (let f = 1; f < F; f++) { face(m, 'y', y1 + 0.12, x0 + 13, f * fh + 1, x1 - x0 - 13, 0.5, 0.2, (o, iu, iv) => { o.c = mulc(wc, iv ? 1.18 : 0.8); }); face(m, 'x', x1 + 0.12, y0, f * fh + 1, y1 - y0, 0.5, 0.2, (o, iu, iv) => { o.c = mulc(wc, iv ? 1.0 : 0.7); }); }
  // Rampe mit Handlauf
  face(m, 'y', y1 + 2.66, dx + 3, 0.5, 5, 2.5, 0.4, (o, iu, iv, nu, nv) => { if (iv === 0) { o.c = mulc(P.stein, 0.8); return; } if (iv === nv) { o.c = P.chrom; o.sp = 0.9; return; } if (iu % 5 === 0) { o.c = mulc(P.chrom, 0.8); o.sp = 0.7; return; } o.skip = true; });
  // Türschild aus Messing, Klingel
  bmp(m, 'y', y1 + 0.3, dx + 3.5, 4.5, ['GGG', 'GkG', 'GGG', '...', '.w.'], { G: { c: P.gold, sp: 0.8 }, k: P.braunD, w: lit(lin('#fff0c0'), 1.2) }, 0.3);
  // Teich: Seerosenblätter, Blüten, ein Goldfisch
  const pr = 3.6 + lv * 0.3; topF(m, 38 - pr, 25 - pr, pr * 2, pr * 2, 0.56, 0.3, (o, ix, iy) => { const X = ix * 0.5 - pr, Y = iy * 0.5 - pr, d = Math.hypot(X, Y); if (d > pr - 0.05) { o.skip = true; return; } if (d > pr - 0.75) { o.c = mulc(P.stein, 0.8 + hash(ix >> 1, iy >> 1, 7503) * 0.35); return; } o.c = mixc(mulc(P.himmel, 0.8), lin('#7fb6cc'), d / pr * 0.6); o.sp = 0.9; o.sh = 60; const gx = Math.floor(ix / 4), gy = Math.floor(iy / 3), h = hash(gx, gy, 7501 + lv), lx = ix % 4, ly = iy % 3;
    if (h > 0.62 && lx < 3 && ly < 2) { o.c = mulc(lin('#3f9a4a'), lx === 1 && ly === 0 ? 1.25 : 0.95); if (h > 0.86 && lx === 1 && ly === 1) { o.c = lin('#ffb4d0'); } return; }
    if (h < 0.07 && ly === 1 && lx < 2) { o.c = lx ? P.orange : lin('#ffd070'); return; } if (hash(ix, iy, 7502) > 0.97) { o.c = HIGL; o.sp = 1; } });
});

// ====================== Steinbruch (quarry1–4): Schild, Lore auf Gleis, Leiter am Fels, Ofentür mit Glut ======================
for (let lv = 1; lv <= 4; lv++) wrap('quarry' + lv, (m, v) => { m._noBack = 1;   // Felsblöcke bekommen keine Hintertür/Fenster
  standSign(m, 2, 29.4, 4.5, ['QUARRY'], P.gelb, P.schwarz, P.schwarz, P.braunD);
  // Gleis: Schwellen und zwei Schienen, die Lore steht darauf
  topF(m, 3, 23, 25, 3.5, 0.12, 0.2, (o, ix, iy, nx, ny) => { if (iy === 1 || iy === ny - 1) { o.c = mulc(P.blechD, ix % 9 === 0 ? 0.6 : 0.85); o.sp = 0.6; return; } if (ix % 4 === 0 && iy >= 0) { o.c = mulc(P.braunD, 0.85 + hash(ix, 0, 7601) * 0.3); return; } o.skip = true; });
  // Lore: Blechwanne mit Nieten, beladen mit Steinbrocken
  face(m, 'y', 26.46, 12, 1, 7, 2, 0.3, (o, iu, iv, nu, nv) => { const e = iu === 0 || iu === nu; o.c = mulc(P.blechD, iv === nv ? 1.25 : e ? 0.7 : iu % 4 === 2 ? 0.8 : 1); o.sp = 0.5; if (!e && iv === nv - 1 && iu % 2 === 0) o.c = mulc(P.rost, 1.1); if (iv === 0) o.c = mulc(P.blechD, 0.6); });
  face(m, 'x', 19.06, 23, 1, 3.5, 2, 0.3, (o, iu, iv, nu, nv) => { o.c = mulc(P.blechD, iv === nv ? 1.05 : iu === 0 || iu === nu ? 0.55 : 0.75); o.sp = 0.5; });
  topF(m, 12, 23, 7, 3.5, 3.1, 0.3, (o, ix, iy, nx, ny) => { if (ix === 0 || iy === 0 || ix === nx || iy === ny) { o.c = mulc(P.blechD, 1.2); return; } const h = hash(Math.floor((ix + (iy >> 1)) / 3), iy >> 1, 7602); o.c = mulc(h > 0.5 ? P.stein : P.steinD, 0.85 + hash(ix, iy, 7603) * 0.35); });
  // Leiter am hohen Block
  face(m, 'y', 9.08, 22.5, 8, 1.5, 9, 0.3, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu) { o.c = mulc(P.holzH, iu ? 0.8 : 1.05); return; } if (iv % 3 === 1) { o.c = mulc(P.holzM, 0.9); return; } o.skip = true; });
  // Bohrlöcher und Keil-Reihe am vorderen Block
  face(m, 'y', 14.08, 9, 5.5, 10, 0, 0.3, (o, iu) => { if (iu % 4 !== 1) { o.skip = true; return; } o.c = mulc(P.steinD, 0.45); });
  if (lv >= 2) {   // Ziegelofen: gemauerter Bogen, Glut
    face(m, 'y', 14.58, 34, 0, 4, 4.5, 0.32, (o, iu, iv, nu, nv) => { const d = Math.hypot((iu - 4) * 0.5, iv * 0.5 * 0.9); if (d > 2.3) { o.skip = true; return; } if (d > 1.7) { o.c = mulc(P.klinker2, Math.floor(Math.atan2(iv, iu - 4) * 3.2) % 2 ? 0.75 : 1.1); return; }
      const hot = 1 - d / 1.7, fl = hash(iu, iv, 7604); o.c = hot > 0.55 ? lin('#fff0a0') : hot > 0.25 || fl > 0.7 ? P.orange : lin('#b02a10'); o.e = E(o.c, 1.2 + hot * 1.6); if (iv === 0) { o.c = lin('#3a1a10'); o.e = E(P.orange, 0.4); } });
    for (let k = 0; k < 3; k++) cylF(m, 36, 9, 5.46, 0, 6.283, 2.5 + k * 3, 2.5 + k * 3, 0.2, (o, ia) => { o.c = mulc(P.blechD, ia % 7 === 0 ? 1.3 : 0.75); o.sp = 0.5; }); }
  if (lv >= 3) { const y1 = 25, wh = lv === 4 ? 12 : 10;   // Büro-Fenster am Hallenbau: Jalousie, Fensterbank, Helm auf der Bank
    face(m, 'y', y1 + 0.3, 29.5, 3.5, 5.5, 4.5, 0.27, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iv === 0 || iv === nv || iu === 6) { o.c = mulc(P.klinker, iv === nv ? 1.15 : iv === 0 ? 0.75 : 1); return; } glass(o, iu, iv, nv, P.warm, 0.8, 3); if (iv >= 5) { o.c = mulc(P.weiss, iv % 2 ? 0.95 : 0.7); o.e = E(P.warm, 0.4); o.sp = 0.2; } if (iv === 1 && (iu === 2 || iu === 3)) { o.c = P.gelb; o.e = E(P.gelb, 0.3); } });
    face(m, 'y', y1 + 0.6, 29, 3, 6.5, 0, 0.4, (o, iu, iv, nu) => { o.c = mulc(P.beton, iu === 0 || iu === nu ? 0.8 : 1.15); }); }
});

// ====================== Sternwarte (sternwarte1–4, Story-Ort): Efeu am alten Turm, Linse der Signallampe, Schlitzfenster, Wetterfahne, Sternen-Tafel ======================
const CREAM = lin('#efe3c4'), VERD = lin('#2f6a5c'), BRASS = lin('#c8a046'), BRASSD = lin('#8a6a2a');
function observatoryHD(m, v, lv) { const on = !!(v & 1), cx = 21, cy = 20, r = 10.5, th = 24, lz = th - 7, hd = m.K > 1;
  // Turm-Rückseite: Das alte Modell mauert nur die vordere Hälfte – von hinten (Drehung 1–3) sah man durch den Turm. Hier wird der Mantel rundum geschlossen (beide Maßstäbe).
  if (m.rot) { const c1 = lv >= 3 ? P.stein : C.rock, c2 = lv >= 3 ? P.steinD : C.rock2; for (const [R, z0, z1, cr] of [[r + 0.5, 0, th, 0], [r + 0.9, th, th + 1, 1]]) cylF(m, cx, cy, R, 0, 6.283, z0, z1, 0.5, (o, ia, iz, na, nz, a) => { o.fine = hd; const z = z0 + iz * 0.5; if (cr) { o.c = CREAM; o.sp = 0.1; return; } K.stoneBlocks(o, a * R, z, cx + Math.cos(a) * R, cy + Math.sin(a) * R, z, 623, 4.5, 2.4, c1, c2); if (lv >= 4 && z > th - 3) { o.c = CREAM; o.dn = null; } }); }
  if (!hd) return;
  // Efeu: unten dicht, nach oben ausfransend – nur solange der Turm verlassen ist (Stufe 1–2)
  const rb = m.rot ? 0.5 : 0;
  if (lv <= 2) cylF(m, cx, cy, r + 0.12 + rb, 0, 6.283, 0, lv === 1 ? 17 : 11, 0.2, (o, ia, iz, na, nz, a) => { const z = iz * 0.5, n = fbm(a * 5.2, z * 0.42, 7701, 3) + hash(ia, iz, 7702) * 0.16 - z * (lv === 1 ? 0.026 : 0.04) - Math.max(0, 1 - Math.abs(a - 1.571) * 1.6) * 0.35; o.bias = 0.55;
    if (n < (lv === 1 ? 0.4 : 0.5)) { o.skip = true; return; } const h = hash(ia, iz, 7703); o.c = h > 0.8 ? P.laubH : h > 0.4 ? P.laub : P.laub2; if (n < (lv === 1 ? 0.45 : 0.52)) o.c = mulc(P.laub2, 0.7); });
  // Schlitzfenster rund um den Turm (bei brennender Lampe warm erleuchtet)
  for (const a0 of [0.35, 2.8, 3.9, 5.5]) cylF(m, cx, cy, r + 0.14 + rb, a0 - 0.1, a0 + 0.1, 11, 15, 0.6, (o, ia, iz, na, nz) => { const e = ia === 0 || ia === na || iz === 0 || iz === nz; if (e) { o.c = mulc(lv >= 3 ? P.stein : C.rock, iz === 0 ? 1.25 : 0.6); return; } o.c = on ? lin('#ffe2a0') : lin('#1c2630'); o.e = on ? E(P.warm, 1.4) : E(P.kalt, 0.05); o.sp = 0.8; if (iz === Math.round(nz / 2)) o.c = mulc(o.c, 0.55); });
  // Kuppel: Nietenband über dem Gesims
  cylF(m, cx, cy, r + 0.5, 0, 6.283, th + 1.5, th + 1.5, 0.3, (o, ia) => { if (ia % 3) { o.skip = true; return; } o.c = lv >= 3 ? lin('#f0d890') : VERD; o.sp = 0.8; });
  // Signallampe: Linse mit Ringen und Messing-Kreuz, Nieten am Gehäuse
  face(m, 'y', cy + r + 4.36, cx - 2, lz + 0.8, 4, 4, 0.4, (o, iu, iv) => { const d = Math.hypot((iu - 4) * 0.5, (iv - 4) * 0.5); if (d > 1.95) { o.skip = true; return; }
    const ring = d > 1.5 || (d > 0.75 && d < 1.05); o.c = on ? (ring ? lin('#ffd070') : d < 0.6 ? P.weiss : lin('#fff2c0')) : (ring ? lin('#56636a') : d < 0.6 ? lin('#aab8be') : lin('#7d8a90')); o.sp = 0.95; o.sh = 80; o.e = on ? E(P.warm, ring ? 2.2 : 3.4) : E(P.kalt, 0.08);
    if (!on && iu === 3 && iv === 5) { o.c = HIGL; } });
  for (const z of [lz + 0.25, lz + 5.25]) face(m, 'y', cy + r + 4.26, cx - 3.5, z, 7, 0, 0.3, (o, iu) => { if (iu % 3 !== 1) { o.skip = true; return; } o.c = lin('#f0d890'); o.sp = 0.9; });
  for (const z of [lz + 0.25, lz + 5.25]) face(m, 'x', cx + 3.66, cy + r - 1, z, 5, 0, 0.3, (o, iu) => { if (iu % 3 !== 1) { o.skip = true; return; } o.c = lin('#d0b060'); o.sp = 0.9; });
  // Wetterfahne mit Stern (Stufe 2–3; Stufe 4 trägt die goldene Kugel)
  if (lv === 2 || lv === 3) { m.tube([cx, cy, th + 11], [cx, cy, th + 15.5], 0.22, o => { o.c = DARK; });
    for (const f of ['y', 'Y']) bmp(m, f, cy, cx - 3.5, th + 12.5, ['......s........', '.....sss.......', '......s........', '......i......a.', 'aaaaaaaaaaaaaaa', '......i......a.'], { a: DARK, s: { c: P.gold, sp: 0.9 }, i: DARK }, 0.4); }
  // Anbau: Messingtafel mit Stern neben der Tür, Türbeschlag, Fensterkreuz
  bmp(m, 'y', 38.14, 32, 4.5, ['BBBBB', 'B.s.B', 'BsssB', 'B.s.B', 'BBBBB'], { B: { c: BRASSD, sp: 0.6 }, '.': { c: BRASS, sp: 0.8 }, s: { c: lin('#fff0b0'), sp: 0.9, e: E(P.warm, on ? 0.8 : 0.1) } }, 0.4);
  face(m, 'y', 38.2, 35, 0.5, 5, 7.5, 0.3, (o, iu, iv, nu, nv) => { if ((iv === 3 || iv === nv - 3) && iu >= 1 && iu <= nu - 3) { o.c = DARK; o.sp = 0.5; return; } if (iu === nu - 2 && (iv === 7 || iv === 8)) { o.c = BRASS; o.sp = 0.9; return; } o.skip = true; });
  if (lv >= 2) bmp(m, 'y', 38.2, 41, 2.5, ['ttttttt', 'rgrgrgr', 'ggggggg'], { t: P.zBraun || P.braun, r: P.rot, g: P.gruen }, 0.4);   // Blumenkasten am Fenster
}
for (const id of ['sternwarte', 'sternwarte1', 'sternwarte2', 'sternwarte3', 'sternwarte4']) { const lv = +id.slice(10) || 1; wrapAll(id, (m, v) => observatoryHD(m, v, lv)); }

// ====================== Molkerei (dairy1–4): Käse und Flaschen im Schaufenster, Flaschenkästen, Leitern und Reifen an den Tanks ======================
for (let lv = 1; lv <= 4; lv++) wrap('dairy' + lv, (m, v) => { const F = lv >= 3 ? 2 : 1, x0 = 3, x1 = [0, 24, 30, 30, 34][lv], y0 = 3, y1 = 17, bl = P.himmel, W = 48, CH = lin('#f2c84a');
  // Schaufenster neben der Tür: Käselaib mit Anschnitt, Milchflaschen mit blauem Deckel
  face(m, 'y', y1 + 0.42, 14, 3.5, 4, 4.5, 0.42, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iv === 0 || iv === nv) { o.c = mulc(bl, iv === nv ? 1.1 : iv === 0 ? 0.8 : 1); return; }
    glass(o, iu, iv, nv, P.warm, 0.8, 2); if (iv === 4) { o.c = lin('#e8dcc0'); o.e = E(P.warm, 0.4); o.sp = 0.1; return; }
    if (iv < 4) { if (iu % 2 === 1) { o.c = iv === 3 ? P.blau : P.weiss; o.e = E(P.weiss, 0.4); o.sp = 0.5; } return; }
    if (iv <= 7 && iu >= 1 && iu <= 6) { const top = iv === 7; if (top && (iu === 1 || iu === 6)) return; o.c = (iu === 5 && iv < 7) ? lin('#fff0b0') : mulc(CH, top ? 1.12 : iv === 5 ? 0.82 : 1); o.e = E(CH, 0.4); o.sp = 0.2; if (iu === 2 && iv === 6) o.c = mulc(CH, 0.7); } });
  // Flaschenkästen neben dem Eingang
  for (let k = 0; k < Math.min(3, lv); k++) { const bx = 3.5 + (k % 2) * 0.5, by = 18.5, z = k * 1.5; m.box(bx, by, z, bx + 2.5, by + 2, z + 1.5, o => { o.c = P.blau; }, o => { o.c = P.blau; });
    face(m, 'y', by + 2.06, bx, z, 2.5, 1.5, 0.3, (o, iu, iv, nu, nv) => { o.c = mulc(P.blau, iu === 0 || iu === nu ? 0.7 : iv === nv ? 1.2 : iv === 1 && iu % 2 ? 0.55 : 1); });
    face(m, 'x', bx + 2.56, by, z, 2, 1.5, 0.3, (o, iu, iv, nu, nv) => { o.c = mulc(P.blau, iu === 0 || iu === nu ? 0.5 : iv === nv ? 0.95 : iv === 1 && iu % 2 ? 0.45 : 0.75); });
    if (k === Math.min(3, lv) - 1) topF(m, bx, by, 2.5, 2, z + 1.56, 0.3, (o, ix, iy, nx, ny) => { const e = ix === 0 || iy === 0 || ix === nx || iy === ny; o.c = e ? mulc(P.blau, 1.15) : (ix % 2 && iy % 2) ? P.weiss : mulc(P.blau, 0.6); if (!e && ix % 2 && iy % 2) o.sp = 0.8; }); }
  // Tanks: Leiter mit Rückenschutz, Spannreifen, Typenschild
  const nt = [0, 1, 2, 3, 4][lv]; for (let k = 0; k < nt; k++) { const tx = x1 + 4.4 + (k % 2) * 6, ty = 6 + Math.floor(k / 2) * 7, h = 12 + lv * 1.5, R = 2.56; if (tx >= W - 3) continue;
    for (const z of [3, h - 2]) cylF(m, tx, ty, R, 0, 6.283, z, z, 0.2, (o, ia) => { o.c = mulc(P.blechD, ia % 5 === 0 ? 1.4 : 0.8); o.sp = 0.6; });
    cylF(m, tx, ty, R + 0.1, 0.785 - 0.24, 0.785 + 0.24, 0.5, h, 0.3, (o, ia, iz, na) => { if (ia === 0 || ia === na) { o.c = mulc(P.blechD, 0.6); return; } if (iz % 3 === 1) { o.c = mulc(P.blechD, 0.75); return; } o.skip = true; });
    cylF(m, tx, ty, R + 0.06, 2.0, 2.5, 5, 6.5, 0.3, (o, ia, iz, na, nz) => { o.c = ia === 0 || ia === na || iz === 0 || iz === nz ? P.blau : P.weiss; }); }
  // Laderampe: gelbe Kante, Gummipuffer
  face(m, 'y', y1 + 3.06, x1 - 9, 0, 8, 2, 0.3, (o, iu, iv, nu, nv) => { if (iv === nv) { o.c = (iu >> 1) % 2 ? P.gelb : P.schwarz; return; } if (iv >= 1 && iv <= 2 && (iu === 3 || iu === nu - 3)) { o.c = TYRE; return; } o.skip = true; });
  if (lv === 4) carHD(m, 24.6, 22.6, P.weiss, bl);
});

// ====================== Telefonzelle (phonebox, phonebox2–4): Sprossentür, Apparat mit Hörer und Schnur, Telefonbuch, Hörer-Zeichen im Leuchtkasten ======================
function boothHD(m, x, y, c, lv, glow) { const dk = mulc(c, 0.62), BODY = lin('#1c1d22');
  face(m, 'y', y + 5.26, x, 1, 5, 15, 0.3, (o, iu, iv, nu, nv) => { const e = iu === 0 || iu === nu;
    if (e || iv === nv || iv === 0) { o.c = mulc(c, iu === nu ? 0.8 : iv === 0 ? 0.7 : 1.05); o.sp = 0.4; return; }
    if (iv <= 4) { o.c = (iv === 1 || iv === 4 || iu === 1 || iu === nu - 1) ? c : dk; o.sp = 0.4; return; }
    if (iv === 13 || iv === 22 || iu === 1 || iu === nu - 1) { o.c = c; o.sp = 0.4; return; }
    glass(o, iu, iv, nv, glow, 0.7, 1); o.c = mulc(o.c, 0.8); o.e = E(glow, 0.32);
    if (iv >= 15 && iv <= 20 && iu >= 3 && iu <= 7) { o.c = BODY; o.e = null; o.sp = 0.3; if (iv === 19 && iu >= 4 && iu <= 6) { o.c = P.chrom; o.sp = 0.9; } if (iv >= 16 && iv <= 17 && iu >= 4 && iu <= 6) { o.c = lin('#c8ccd0'); } if (iv === 20) o.c = mulc(BODY, 1.8); }
    if (iu === 2 && iv >= 15 && iv <= 20) { o.c = iv === 15 || iv === 20 ? mulc(BODY, 2.4) : BODY; o.e = null; }
    if (iu === 2 && iv === 14) { o.c = BODY; o.e = null; }
    if (iv >= 10 && iv <= 11 && iu >= 2 && iu <= 5) { o.c = iv === 11 ? P.gelb : mulc(P.gelb, 0.75); o.e = E(P.gelb, 0.2); }
    if (iv === 9 && iu >= 2 && iu <= 6) { o.c = P.blech; o.e = null; }
    if (iu === nu - 2 && iv >= 10 && iv <= 12) { o.c = P.chrom; o.sp = 0.9; o.e = null; } });
  face(m, 'x', x + 5.26, y, 1, 5, 15, 0.3, (o, iu, iv, nu, nv) => { const e = iu === 0 || iu === nu;
    if (e || iv === nv || iv === 0) { o.c = mulc(c, iu === nu ? 0.62 : iv === 0 ? 0.55 : 0.82); o.sp = 0.4; return; }
    if (iv <= 4) { o.c = (iv === 1 || iv === 4 || iu === 1 || iu === nu - 1) ? mulc(c, 0.8) : mulc(dk, 0.8); return; }
    if (iv === 13 || iv === 22 || iu === 1 || iu === nu - 1 || iu === 5) { o.c = mulc(c, 0.8); return; }
    glass(o, iu, iv, nv, glow, 0.7, 4); o.c = mulc(o.c, 0.7); o.e = E(glow, 0.26); if (iv >= 15 && iv <= 20 && iu >= 6 && iu <= 8) { o.c = BODY; o.e = null; } });
  // Leuchtkasten: Hörer-Zeichen
  const ov = lv >= 2 ? 0.8 : 0.3, SB = lin('#1f4f9a'); bmp(m, 'y', y + 5.2 + ov + 0.06, x + 1, 16.25, ['.bbbbb.', 'bb...bb', 'bb...bb'], { b: { c: SB, e: E(SB, 0.3) } }, 0.4); }
for (let lv = 1; lv <= 4; lv++) wrap(lv > 1 ? 'phonebox' + lv : 'phonebox', (m, v) => { const c1 = pick(v, [P.gelb, P.rot, P.gelb, P.rot]), c2 = pick(v, [P.rot, P.gelb, P.tuerkis, P.orange]);
  if (lv <= 2) boothHD(m, 5.4 + 0.1, 4.6 - 0.1, c1, lv, P.kalt); else { boothHD(m, 2, 4.6 - 0.1, c1, lv, P.kalt); boothHD(m, 8.8 + 0.2, 4.6 - 0.1, lv === 4 ? P.chrom : c2, lv, lv === 4 ? P.nCyan : P.kalt); }
});
})();
