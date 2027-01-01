// Fogwick – HD-Phase 2, Gruppe D (Handarbeit): Feinschliff für Obstgarten, Milchhof, Sparkasse, Baufirma, Spielplatz, Arzt, Feuerwehr, Bauernhof,
// Treffpunkt, Waschstraße, Wohnblock, Waschsalon, Großhandel, Villa, Sägewerk, Motel, Autohaus, Polizei und die alte Spielhalle (arc1) – je alle 4 Stufen.
// Arbeitsweise wie Gruppe B/C: Das bisherige Modell wird unverändert gebaut, danach kommen die feinen Bauteile darüber – nur bei Maßstab 2 (m.K > 1).
// Der normale Maßstab bleibt pixelgleich. Lädt nach art-hd-c.js. 1 feiner Bildpunkt = 0,5 Welt-Einheiten.
// Feine Flächen (face/topF/cylF) werden im Mess-Durchgang (m.rec) übersprungen; eigene 3D-Teile (m.box/m.tube) laufen dort mit.
(() => {
'use strict';
const K = window.WART && WART.K2, B2 = K && K.B2; if (!K || !B2 || !K.hd) { console.warn('art-hd-d: WART.K2.B2 fehlt'); return; }
const { def, P, C, E, lin, mulc, mixc, hash, fbm, pick } = K, { FN, DIM, TOPS } = B2;
const R2 = x => Math.round(x * 2), GLAS_O = lin('#5f8aa2'), GLAS_U = lin('#2f4a60'), HIGL = lin('#cfe4ee'), TYRE = lin('#22242a'), DARK = lin('#14151c'), NAVY = lin('#1c3c80'), IRON = lin('#2b2d32'), PAPER = lin('#f4ecd4');
// ---------- Werkzeug ----------
// Fläche Punkt für Punkt: f = 'y' (+Y-Wand), 'x' (+X-Wand), 'Y' (Rückseite, −Y), 'X' (Rückseite, −X). iu läuft im Bild von links nach rechts.
function face(m, f, pl, a, z, w, h, bias, fn) { if (m.K > 2) return WART.K2.hd.faceE(m, f, pl, a, z, w, h, bias, fn, 1); if (m.rec) return; const nu = R2(w), nv = R2(h);
  for (let iu = 0; iu <= nu; iu++) for (let iv = 0; iv <= nv; iv++) { const o = m.reset(); o.bias = bias; o.fine = true; o.noH = true; fn(o, iu, iv, nu, nv); if (o.skip) continue; const Z = z + iv * 0.5;
    if (f === 'y') m.put(a + iu * 0.5, pl, Z, 0, 1, 0); else if (f === 'x') m.put(pl, a + w - iu * 0.5, Z, 1, 0, 0); else if (f === 'Y') m.put(a + w - iu * 0.5, pl, Z, 0, -1, 0); else m.put(pl, a + iu * 0.5, Z, -1, 0, 0); } }
// Deckfläche Punkt für Punkt (ix nach +X, iy nach +Y)
function topF(m, x0, y0, w, d, z, bias, fn) { if (m.K > 2) return WART.K2.hd.topE(m, x0, y0, w, d, z, bias + 0.4, fn, 1); if (m.rec) return; const nx = R2(w), ny = R2(d); bias += 0.4;   // der Boden liegt auf 0,3 und ist um bis zu einen halben Punkt versetzt abgetastet – ohne den Zuschlag gingen einzelne Punkte verloren
  for (let iy = 0; iy <= ny; iy++) for (let ix = 0; ix <= nx; ix++) { const o = m.reset(); o.bias = bias; o.fine = true; o.noH = true; fn(o, ix, iy, nx, ny); if (o.skip) continue; m.put(x0 + ix * 0.5, y0 + iy * 0.5, z, 0, 0, 1); } }
// Zeichen-Bild (Zeilen von oben nach unten); pal: Zeichen -> Farbe oder { c, e, sp }
function bmp(m, f, pl, a, z, rows, pal, bias) { const H = rows.length, W = Math.max(...rows.map(r => r.length));
  face(m, f, pl, a, z, (W - 1) / 2, (H - 1) / 2, bias === undefined ? 0.5 : bias, (o, iu, iv) => { const ch = (rows[H - 1 - iv] || '')[iu], p = ch && pal[ch]; if (!p) { o.skip = true; return; } if (p.c) { o.c = p.c; o.e = p.e || null; o.sp = p.sp || 0.1; } else o.c = p; }); }
// Dasselbe Bild auf dem Boden (Zeile 0 liegt hinten)
function bmpTop(m, x0, y0, z, rows, pal, bias) { const H = rows.length, W = Math.max(...rows.map(r => r.length));
  topF(m, x0, y0, (W - 1) / 2, (H - 1) / 2, z, bias === undefined ? 0.2 : bias, (o, ix, iy) => { const ch = (rows[iy] || '')[ix], p = ch && pal[ch]; if (!p) { o.skip = true; return; } if (p.c) { o.c = p.c; o.e = p.e || null; o.sp = p.sp || 0.1; } else o.c = p; }); }
// Kleine 3×5-Schrift. M und W sind 5 breit und haben eine echte Mittelspitze; S ist rund, die 5 eckig (eindeutig verschieden).
const MF = {}; ('A ###/# #/###/# #/# #|B ## /# #/## /# #/## |C ###/#  /#  /#  /###|D ## /# #/# #/# #/## |E ###/#  /## /#  /###|F ###/#  /## /#  /#  |G ###/#  /# #/# #/###|H # #/# #/###/# #/# #|I #/#/#/#/#|J   #/  #/  #/# #/###|K # #/# #/## /# #/# #|L #  /#  /#  /#  /###|M #   #/## ##/# # #/#   #/#   #|N ###/# #/# #/# #/# #|O ###/# #/# #/# #/###|P ###/# #/###/#  /#  |Q ###/# #/# #/###/  #|R ## /# #/## /# #/# #|S ###/#  /###/  #/###|T ###/ # / # / # / # |U # #/# #/# #/# #/###|V # #/# #/# #/# #/ # |W #   #/#   #/# # #/## ##/#   #|X # #/# #/ # /# #/# #|Y # #/# #/ # / # / # |Z ###/  #/ # /#  /###|' +
  '0 ###/# #/# #/# #/###|1  # /## / # / # /###|2 ###/  #/###/#  /###|3 ###/  #/ ##/  #/###|4 # #/# #/###/  #/  #|5 ###/#__/##_/__#/##_|6 ###/#  /###/# #/###|7 ###/  #/ # / # / # |8 ###/# #/###/# #/###|9 ###/# #/###/  #/###|: _/#/_/#/_|- ___/___/###/___/___|! #/#/#/_/#|. _/_/_/_/#|* ___/# #/ # /# #/___')
  .split('|').forEach(s => { MF[s[0]] = s.slice(2).replace(/_/g, ' ').split('/'); }); MF[' '] = ['  ', '  ', '  ', '  ', '  '];
const mrows = s => { const r = ['', '', '', '', '']; [...s].forEach((ch, k) => { const g = MF[ch] || MF[' ']; for (let i = 0; i < 5; i++) r[i] += (k ? ' ' : '') + g[i]; }); return r; };
const glass = (o, iu, iv, nv, glow, lit, sd) => { let c = iv > nv * 0.55 ? GLAS_O : GLAS_U; const d = (iu + iv + (sd || 0)) % 11; if (d < 2 && iv > 1) c = mixc(c, HIGL, d ? 0.22 : 0.4); o.c = c; o.sp = 0.9; o.sh = 60; o.e = lit ? E(glow || P.warm, lit) : null; };
const wrap = (id, fn) => { const old = FN[id]; if (!old) return; def(id, DIM[id][0], DIM[id][1], TOPS[id], (m, v) => { old(m, v); if (m.K > 1) fn(m, v); }); };
const lvId = (b, lv) => lv > 1 ? b + lv : b, lit = (c, k) => ({ c, e: E(c, k) });
const lvOf = m => { const d = m.st ? m.st.dh : 0; return d >= 8 ? 4 : d >= 5 ? 3 : d > 0 ? 2 : 1; };   // Stufe der aufgestockten Gebäude (farm, laundry, wholesale)
// Tafel mit Schrift an einer Wand (Zeilen in 3×5-Schrift, Rand 1 Punkt, innen 1 Punkt Luft)
function plate(m, f, pl, a, z, lines, bg, fg, rim, glow, nurVorn) { const rws = []; lines.forEach((s, k) => { if (k) rws.push(''); mrows(s).forEach(r => rws.push(r)); }); const Wp = Math.max(...rws.map(r => r.length)) + 4, Hp = rws.length + 4;
  face(m, f, pl, a, z, (Wp - 1) / 2, (Hp - 1) / 2, 0.5, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iv === 0 || iv === nv) { o.c = rim; o.sp = 0.3; return; } const r = rws[nv - 2 - iv] || '', off = Math.floor((Wp - 4 - r.length) / 2); o.c = r[iu - 2 - off] === '#' ? fg : bg; o.sp = 0.2; o.e = E(o.c, glow === undefined ? 0.1 : glow); });
  if (!nurVorn && (f === 'y' || f === 'x') && K.schild && K.schild.hinten) { const h = K.schild.hinten(m, f, pl, a, (Wp - 1) / 2, z, (Hp - 1) / 2); if (h && h.wand) plate(m, f === 'y' ? 'Y' : 'X', h.p - 0.06, a, h.z, lines, bg, fg, rim, glow, 1); }   // SCHILD: Wand-Tafel in den abgewandten Drehungen noch einmal an der Rückwand
  return (Wp - 1) / 2; }
// Steh-Schild auf zwei Pfosten, von vorne und hinten lesbar
function standSign(m, x, y, z, lines, bg, fg, rim, post, glow) { const rws = []; lines.forEach((s, k) => { if (k) rws.push(''); mrows(s).forEach(r => rws.push(r)); }); const Wp = Math.max(...rws.map(r => r.length)) + 4, Hp = rws.length + 4, w = (Wp - 1) / 2, h = (Hp - 1) / 2;
  for (const px of [x + 0.5, x + w - 0.5]) m.tube([px, y, 0], [px, y, z + h], 0.3, o => { o.c = post; });
  if (!m.rec) m.box(x, y - 0.2, z, x + w, y + 0.2, z + h, o => { o.c = rim; }, o => { o.c = rim; });
  for (const f of ['y', 'Y']) plate(m, f, f === 'y' ? y + 0.26 : y - 0.26, x, z, lines, bg, fg, rim, glow, 1);
  return w; }
// Flaches Bildchen, von vorne und hinten zu sehen (Katze, Flamingo, Hängeschild)
const flat2 = (m, y, a, z, rows, pal) => { bmp(m, 'y', y + 0.05, a, z, rows, pal, 0.3); bmp(m, 'Y', y - 0.05, a, z, rows.map(r => [...r].reverse().join('')), pal, 0.3); };
// 80er-Auto, Länge entlang Y, Heck nach vorne (wie Gruppe B/C)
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
// 80er-Auto, Länge entlang X, Front nach rechts (+X): Seitenwand vorne, Kühlergrill mit Scheinwerfern an der Stirnseite
function carHDx(m, x, y, col, stripe) { if (window.WART && WART.PARK) return;   /* 74-MASS */
  const wheelAt = (iu, iv) => Math.hypot(iu - 3.2, iv) < 2.4 || Math.hypot(iu - 10.8, iv) < 2.4;
  face(m, 'y', y + 3.45, x, 1, 7, 1.5, 0.45, (o, iu, iv, nu) => { if (wheelAt(iu, iv)) { o.skip = true; return; }
    if (iu === 0 || iu === nu) { o.c = iv === 1 ? P.chrom : mulc(col, 0.7); o.sp = 0.7; return; }
    let f = iv === 3 ? 1.14 : iv === 1 ? 0.8 : iv === 0 ? 0.55 : 1; if (iu === 7) f *= 0.68; o.c = mulc(col, f); o.sp = 0.5; o.sh = 40;
    if (stripe && iv === 2) { o.c = stripe; }
    if (iu === 6 && iv === 3) { o.c = P.chrom; o.sp = 0.9; } });
  face(m, 'y', y + 3.15, x + 1.6, 2.9, 3.8, 1.5, 0.45, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iu === 4 || iv === nv) { o.c = mulc(col, iv === nv ? 1.1 : 0.8); o.sp = 0.5; return; }
    o.c = (iu + iv) % 4 === 1 ? mixc(P.glasT, HIGL, 0.45) : mulc(P.glasT, iv === 0 ? 0.8 : 1); o.sp = 0.9; o.sh = 60; });
  face(m, 'x', x + 7.25, y, 1, 3.4, 1.8, 0.45, (o, iu, iv, nu) => { const side = iu <= 1 || iu >= nu - 1;
    if (iv === 0) { o.c = side ? mulc(P.chrom, 0.6) : P.chrom; o.sp = 0.8; return; }
    if (iv === 1 && side) { o.c = lin('#fff2b0'); o.e = E(P.warm, 0.6); return; }
    if (iv === 1) { o.c = iu % 2 ? P.anthr : mulc(P.chrom, 0.8); o.sp = 0.6; return; }
    o.c = mulc(col, iv === 3 ? 1.12 : iv === 2 ? 1 : 0.85); o.sp = 0.5; if (stripe && iv === 2) o.c = stripe; });
  face(m, 'x', x + 5.45, y + 0.3, 2.9, 2.8, 1.5, 0.45, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iv === nv) { o.c = mulc(col, iv === nv ? 1.1 : 0.85); o.sp = 0.5; return; }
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
function roofAC(m, x0, y0, x1, y1, z) { m.box(x0, y0, z, x1, y1, z + 1.8, o => { o.c = P.blech; o.sp = 0.4; }, o => { o.c = P.blech; }); acHD(m, x0, y0, x1, y1, z, z + 1.8); }
// Zifferblatt auf beliebiger Wand: Mitte (ca, cz), Halbmesser r in feinen Punkten, Zeit hh:mm
function clockHD(m, f, pl, ca, cz, r, hh, mm, rim, glowK) { const am = mm / 60 * Math.PI * 2, ah = ((hh % 12) + mm / 60) / 12 * Math.PI * 2, seg = (x, y, an, L) => { const dx = Math.sin(an), dy = Math.cos(an), t = Math.max(0, Math.min(L, x * dx + y * dy)); return Math.hypot(x - dx * t, y - dy * t) < 0.56; };
  face(m, f, pl, ca - r / 2, cz - r / 2, r, r, 0.6, (o, iu, iv) => { const x = iu - r, y = iv - r, d = Math.hypot(x, y); if (d > r + 0.35) { o.skip = true; return; } if (d > r - 0.75) { o.c = rim; o.sp = 0.7; o.sh = 40; return; }
    o.c = PAPER; o.e = E(P.warm, glowK); o.sp = 0.2;
    if (seg(x, y, am, r - 1.4) || seg(x, y, ah, r * 0.5) || d < 0.6) { o.c = P.schwarz; o.e = null; return; }
    if (d > r - 2.2 && ((Math.abs(x) < 0.5) || (Math.abs(y) < 0.5))) { o.c = mulc(P.braunD, 0.9); o.e = null; } }); }
// Seitenfenster der Hallen-Gebäude (+X-Wand): Rahmen, Bank, innen frei gestaltbar (11 × 8 feine Punkte, von links unten)
function sideWin(m, o, fr, fn) { const a = o.y0 + 3;
  face(m, 'x', o.x1 + 0.4, a, 3.5, 6, 4.5, 0.42, (q, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iv === 0 || iv === nv) { q.c = mulc(fr, iv === nv ? 1.08 : iu === nu ? 0.82 : iv === 0 ? 0.88 : 1); q.sp = 0.3; return; } fn(q, iu - 1, iv - 1, nu - 2, nv - 2); });
  face(m, 'x', o.x1 + 0.5, a - 0.5, 3, 7, 0, 0.4, (q, iu, iv, nu) => { q.c = mulc(P.beton, iu === 0 || iu === nu ? 0.8 : 1.15); }); }
const icon = (rows, pal, bg) => (q, x, y, nx, ny) => { const ch = (rows[ny - y] || '')[x], p = ch && pal[ch]; if (p) { q.c = p.c || p; q.e = p.e || null; q.sp = 0.2; } else bg(q, x, y); };
// Sektionaltor: Rahmen, Fugen, Fensterreihe, Griff (f 'y' oder 'x')
function gateHD(m, f, pl, a, w, h, col, glow, win) { face(m, f, pl, a, 0, w, h, 0.27, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iv === nv) { o.c = mulc(P.betonD, iv === nv ? 1.1 : 0.9); return; }
  const sec = iv % 4; let c = mulc(col, sec === 0 ? 0.62 : sec === 3 ? 1.08 : 0.97); if (win && iv >= nv - 7 && iv <= nv - 5 && iu > 1 && iu < nu - 1) { if (iv !== nv - 6 || iu % 4 === 3) c = mulc(col, 0.72); else { o.c = P.glasT; o.sp = 0.9; o.e = E(glow || P.warm, 0.5); return; } }
  if (iv === 1) c = mulc(P.schwarz, 1.6); if (iv === 5 && Math.abs(iu - nu / 2) <= 1) c = P.schwarz; o.c = c; o.sp = 0.4; }); }
// Punkte auf einem Zylinder-Mantel (Winkel a0..a1 im Bogenmaß)
function cylF(m, cx, cy, R, a0, a1, z0, z1, bias, fn) { if (m.rec) return; const da = 0.3 / R, na = Math.max(1, Math.round((a1 - a0) / da)), nz = R2(z1 - z0);
  for (let ia = 0; ia <= na; ia++) { const a = a0 + (a1 - a0) * ia / na, cs = Math.cos(a), sn = Math.sin(a); for (let iz = 0; iz <= nz; iz++) { const o = m.reset(); o.bias = bias; o.fine = true; o.noH = true; fn(o, ia, iz, na, nz, a); if (o.skip) continue; m.put(cx + cs * R, cy + sn * R, z0 + iz * 0.5, cs, sn, 0); } } }
// Wasser: Glitzerpunkte und kleine Wellen (Becken x0..x1, y0..y1 auf Höhe z)
function sparkle(m, x0, y0, x1, y1, z, sd, glowC, glowK) { topF(m, x0, y0, x1 - x0, y1 - y0, z, 0.15, (o, ix, iy) => { const h = hash(ix, iy, sd); if (h > 0.99) { o.c = P.weiss; o.e = E(P.weiss, 0.7); o.sp = 1; o.sh = 80; return; }
  if (((ix + iy * 5) % 23) < 3 && hash(ix >> 2, iy, sd + 1) > 0.5) { o.c = lin('#b6ecf4'); o.sp = 0.9; o.sh = 60; o.e = E(glowC || P.nCyan, glowK || 0.12); return; } o.skip = true; }); }
// Sandkasten: Harkenspuren, Sandburg mit Fähnchen, Förmchen
function sandHD(m, x0, y0, x1, y1) { const SA = lin('#e4cf96');
  topF(m, x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 2, 0.96, 0.15, (o, ix, iy, nx, ny) => { const cx = Math.round(nx * 0.42), cy = Math.round(ny * 0.45), d = Math.max(Math.abs(ix - cx), Math.abs(iy - cy));
    if (d <= 2) { const tw = (Math.abs(ix - cx) === 2 && Math.abs(iy - cy) === 2); o.c = tw ? mulc(SA, 1.3) : d === 2 ? mulc(SA, 0.66) : mulc(SA, 1.12); if (d === 0) o.c = P.rot; return; }
    if (d === 3) { o.c = lin('#58a8c8'); o.sp = 0.8; return; }
    if (iy === ny - 2 && ix >= nx - 5 && ix <= nx - 4) { o.c = P.gelb; return; } if (iy === ny - 3 && ix === nx - 4) { o.c = P.gruen; return; }
    if ((ix + iy * 3) % 7 === 0 && hash(ix, iy, 9301) > 0.4) { o.c = mulc(SA, 0.86); return; } o.skip = true; }); }

// ====================== Obstgarten (orchard, orchard2–4): Blüten / Fallobst, Äpfel in den Kisten, Apfel-Schild am Gatter, „FRESH CIDER“ ======================
const APPLE = ['WWWWWWWWW', 'W...b...W', 'W..rbg..W', 'W.rrrrr.W', 'W.rhrrr.W', 'W.rrrrr.W', 'W..rrr..W', 'WWWWWWWWW'];
const OSPOT = [[8, 9], [20, 8], [32, 8.6], [9, 21], [21, 21.4], [33, 20.6]];
for (let lv = 1; lv <= 4; lv++) wrap(lvId('orchard', lv), (m, v) => { const fr = pick(v, [P.rot, P.rot, P.gelb, lin('#d8442c')]), n = [3, 5, 6, 6][lv - 1];
  OSPOT.slice(0, n).forEach(([x, y], i) => topF(m, x - 4.5, y - 2.5, 9, 7, 0.3, 0.2, (o, ix, iy) => { const d = Math.hypot(ix - 9, (iy - 6) * 1.25), h = hash(ix + i * 31, iy, 9101 + lv); if (d > 9 || d < 1.5 || h < (lv === 1 ? 0.955 : 0.955)) { o.skip = true; return; }
    if (lv === 1) { o.c = h > 0.985 ? P.weiss : P.rosa; return; } o.c = h > 0.985 ? mulc(fr, 0.62) : h > 0.965 ? mulc(fr, 1.18) : fr; o.sp = 0.4; }));
  if (lv === 1) for (const [x, y] of OSPOT.slice(3)) bmp(m, 'y', y + 0.3, x + 0.55, 3, ['W', 'W', 'k'], { W: P.weiss, k: P.rot }, 0.4);   // Sortenschildchen am Stützpfahl
  if (lv >= 2) { for (const [cx, cy] of [[14.6, 12.6], [26, 25]]) topF(m, cx + 0.5, cy + 0.5, 2.2, 1.6, 2.06, 0.3, (o, ix, iy) => { const k = (ix % 2) + (iy % 2) * 2; o.c = k === 0 ? mixc(fr, P.weiss, 0.45) : mulc(fr, k === 3 ? 0.62 : k === 1 ? 1 : 0.84); o.sp = 0.5; });
    flat2(m, 31.2, 37, 1.2, APPLE, { W: mulc(P.holzH, 1.1), '.': P.creme, r: fr, h: mixc(fr, P.weiss, 0.6), g: P.gruen, b: P.braunD }); }   // Apfel-Tafel am Gatter
  if (lv >= 3) { bmp(m, 'y', 11.3, 45.2, 3.4, ['k', 'Y', 'Y', 'k'], { k: IRON, Y: lit(lin('#ffe9a0'), 1.6) }, 0.4);   // Laterne an der Hütte
    face(m, 'y', 11.3, 42.5, 1.5, 2.5, 0.5, 0.3, (o, iu, iv, nu) => { o.c = iv === 1 ? mulc(P.holzH, 1.15) : (iu === 0 || iu === nu) ? P.braunD : null; if (!o.c) o.skip = true; });
    bmp(m, 'y', 11.34, 42.75, 2.25, ['j.j.j', 'j.j.j'], { j: { c: lin('#d8a030'), e: E(P.warm, 0.3), sp: 0.7 } }, 0.35); }   // Brett mit Saftgläsern
  if (lv === 4) standSign(m, 36.4, 18.4, 3, ['CIDER'], lin('#2f5a34'), P.nGelb, P.creme, P.holzM, 0.5);
});

// ====================== Milchhof (dairyfarm, 2–4): Blechschild „MILK“, Torbeschläge, Stalllaterne, Milchkisten, Silo-Banderole, Tränke ======================
const BOTTLE = ['.ww.', '.ww.', 'wwww', 'wbbw', 'wwww', 'wwww'];
for (let lv = 1; lv <= 4; lv++) wrap(lvId('dairyfarm', lv), (m, v) => { const big = lv >= 2, x1 = big ? 22 : 20, y1 = big ? 21 : 16, xm = big ? 13 : 13;
  topF(m, 6.5, 28.9, 5, 1, 1.86, 0.2, (o, ix, iy) => { if ((ix + iy * 3) % 5 === 0) { o.c = lin('#bfe6f0'); o.sp = 0.9; o.sh = 60; } else o.skip = true; });   // Tränke
  topF(m, 3.5, 27.5, 41, 17, 0.3, 0.1, (o, ix, iy) => { const h = hash(ix, iy, 9151); if (h > 0.9965) { o.c = P.weiss; return; } if (h > 0.994) { o.c = P.gelb; return; } o.skip = true; });   // Gänseblümchen, Löwenzahn
  if (!big) { plate(m, 'x', x1 + 0.3, 5.5, 3, ['MILK'], PAPER, NAVY, NAVY);
    bmp(m, 'x', x1 + 0.3, 12.2, 7, ['k.k', 'k.k', 'kkk'], { k: IRON }, 0.4); return; }   // Hufeisen über dem Schild
  face(m, 'y', y1 + 0.3, xm - 4.5, 0, 9, 9, 0.3, (o, iu, iv, nu) => { const hinge = (iv === 4 || iv === 13) && (iu >= 1 && iu <= 5 || iu >= nu - 5 && iu <= nu - 1), bolt = iv === 9 && iu >= 7 && iu <= 11, ring = iv === 8 && (iu === 8 || iu === 10) || iv === 7 && iu === 9;
    if (hinge || bolt || ring) { o.c = IRON; o.sp = 0.5; } else o.skip = true; });
  bmp(m, 'y', y1 + 0.3, xm + 5.5, 6.5, ['k', 'Y', 'Y', 'k'], { k: IRON, Y: lit(lin('#ffe9a0'), 1.7) }, 0.4);   // Stalllaterne
  bmp(m, 'y', y1 + 0.3, xm - 6.5, 5.5, ['k.k', 'k.k', 'kkk'], { k: IRON }, 0.4);   // Hufeisen
  if (lv >= 3) { const a0 = 22, a1 = lv === 4 ? 34 : 31, BL = P.blau;
    cylF(m, 28, 8, 4.46, 0.1, 1.5, 17, 18.5, 0.3, (o, ia, iz, na, nz) => { o.c = iz === 0 || iz === nz ? P.weiss : BL; o.sp = 0.5; });   // blaue Banderole am Silo
    cylF(m, 28, 8, 4.5, 0.62, 0.95, 12.5, 15, 0.32, (o, ia, iz, na, nz) => { const ch = BOTTLE[nz - iz] && BOTTLE[nz - iz][Math.min(3, Math.floor(ia / (na + 1) * 4))]; if (ch === 'w') { o.c = P.weiss; o.sp = 0.6; } else if (ch === 'b') o.c = BL; else o.skip = true; });
    // Milchkisten neben der Tür der Milchkammer
    const kx = a0 + 0.2; for (const z of [0, 1.5]) { m.box(kx, 21, z, kx + 1.1, 22.6, z + 1.5, o => { o.c = BL; o.sp = 0.3; }, o => { o.c = mulc(BL, 0.8); });
      face(m, 'y', 22.66, kx, z, 1, 1.5, 0.3, (o, iu, iv, nu, nv) => { o.c = iv === nv ? mulc(BL, 1.2) : iu === 1 && iv > 0 ? mulc(BL, 0.6) : BL; }); }
    topF(m, kx, 21.25, 1, 1.25, 3.06, 0.3, (o, ix, iy) => { if (ix === 1 || iy % 2) { o.c = mulc(BL, 0.7); return; } o.c = P.weiss; o.sp = 0.7; });
  }
  if (lv === 4) { const tx = 35.5, ty = 20.4;   // Milchwagen: Front mit Scheinwerfern, Zierstreifen
    face(m, 'x', tx + 9.46, ty, 1, 3.6, 1.5, 0.4, (o, iu, iv, nu) => { const side = iu <= 1 || iu >= nu - 1; if (iv === 0) { o.c = P.chrom; o.sp = 0.8; return; } if (iv === 1 && side) { o.c = lin('#fff2b0'); o.e = E(P.warm, 0.6); return; } if (iv === 1) { o.c = iu % 2 ? P.anthr : P.chrom; return; } o.c = mulc(P.blau, 1.1); });
    face(m, 'y', ty + 3.66, tx, 1, 6.5, 1.5, 0.4, (o, iu, iv, nu) => { if (Math.hypot(iu - 3.6, iv) < 2.4) { o.skip = true; return; } o.c = iv === 2 ? P.weiss : mulc(P.blau, iv === 3 ? 1.15 : iv === 0 ? 0.6 : 0.9); o.sp = 0.4; }); }
});

// ====================== Sparkasse (savings1–4): Nachttresor, Geldautomat mit Anzeige, roter Läufer auf der Treppe, Turmuhr auf allen vier Seiten ======================
for (let lv = 1; lv <= 4; lv++) wrap('savings' + lv, (m, v) => { const SG = lin('#1f4a3a'), F = [1, 1, 2, 3][lv - 1], fh = 9.6, x0 = lv === 1 ? 7 : 3, x1 = lv === 1 ? 25 : 30, y0 = 3.4, y1 = lv === 1 ? 15 : 16.5, wh = lv === 1 ? 12.5 : lv === 2 ? 14.5 : F * fh + 5, dx = 16, pd = lv === 1 ? 2.6 : 3.6, py = y1 + pd;
  // Läufer: liegt auf beiden Stufen, goldene Kanten
  const RUG = lin('#8a1c24'), rug = (o, ix, iy, nx) => { o.c = ix === 0 || ix === nx ? P.gold : mulc(RUG, (ix + iy) % 2 ? 1.08 : 0.94); o.sp = 0.1; };
  if (lv >= 2) { topF(m, dx - 1.5, y1 + 0.5, 3, pd, 2.06, 0.2, rug); topF(m, dx - 1.5, py + 0.6, 3, 1, 1.06, 0.2, rug);
    face(m, 'y', py + 0.66, dx - 1.5, 1, 3, 1, 0.2, (o, iu, iv, nu) => { o.c = iu === 0 || iu === nu ? mulc(P.gold, 0.8) : mulc(RUG, 0.75); }); face(m, 'y', py + 1.66, dx - 1.5, 0, 3, 1, 0.2, (o, iu, iv, nu) => { o.c = iu === 0 || iu === nu ? mulc(P.gold, 0.8) : mulc(RUG, 0.75); }); }
  if (lv === 1) {   // Nachttresor-Säule: Messingklappe, Schlitz, „24H“
    face(m, 'y', y1 + 1.26, 8.6, 0, 2, 4.5, 0.3, (o, iu, iv, nu, nv) => { const e = iu === 0 || iu === nu || iv === nv; o.c = e ? mulc(SG, 0.7) : SG; o.sp = 0.4; if (!e && iv >= 5 && iv <= 7) { o.c = iv === 6 ? DARK : P.gold; o.sp = 0.8; } if (!e && iv === 2 && iu === 2) o.c = P.gold; });
    plate(m, 'x', x1 + 0.3, 10.2, 3, ['SAVE', 'NOW'], PAPER, SG, P.gold); }
  else {   // Geldautomat: Leuchtschrift, grüne Anzeige mit Zeilen, Tastenfeld, Kartenschlitz, Geldfach
    face(m, 'y', y1 + 0.36, x1 - 4.6, 3, 3, 5, 0.32, (o, iu, iv, nu, nv) => { const e = iu === 0 || iu === nu || iv === 0 || iv === nv; if (e) { o.c = mulc(P.blechD, iv === nv ? 1.2 : 0.8); o.sp = 0.5; return; }
      if (iv === nv - 1) { o.c = iu % 2 ? P.gold : SG; o.e = E(P.gold, 0.5); return; }
      if (iv >= 5 && iv <= nv - 2) { const ln = iv % 2 === 0 && iu >= 2 && iu <= nu - 2 - (iv === 6 ? 1 : 0); o.c = ln ? lin('#9cf5b0') : lin('#0c3a20'); o.e = E(P.nGruen, ln ? 1.6 : 0.45); o.sp = 0.7; return; }
      if (iv === 4) { o.c = P.blech; o.sp = 0.6; if (iu === nu - 1) { o.c = DARK; } return; }
      if (iv >= 2) { o.c = (iu % 2) ? mulc(P.blech, 1.1) : P.anthr; if (iu === nu - 1 && iv === 2) o.c = P.rot; if (iu === nu - 1 && iv === 3) o.c = P.gruen; o.sp = 0.5; return; }
      o.c = iu > 1 && iu < nu - 1 ? DARK : P.blech; });
  }
  if (lv === 4) { const tx0 = x0, tx1 = x0 + 9, ty0 = y0, ty1 = y0 + 8, cz = wh + 25.4, tmx = x0 + 4.5, tmy = y0 + 4;
    clockHD(m, 'y', ty1 + 0.36, tmx, cz, 6, 10, 10, P.gold, 0.8); clockHD(m, 'x', tx1 + 0.36, tmy, cz, 6, 10, 10, P.gold, 0.8); clockHD(m, 'Y', ty0 - 0.36, tmx, cz, 6, 10, 10, P.gold, 0.8); clockHD(m, 'X', tx0 - 0.36, tmy, cz, 6, 10, 10, P.gold, 0.8);
    acHD(m, x1 - 7, y0 + 2.5, x1 - 3, y0 + 6, wh + 1.4, wh + 3.6); }
  if (lv >= 3) { const px = dx + pd + 1.2;   // Messingtafel mit Öffnungszeiten rechts vom Portal
    face(m, 'y', y1 + 0.3, x1 - 9.9, 3.5, 1.5, 2.5, 0.3, (o, iu, iv, nu, nv) => { const e = iu === 0 || iu === nu || iv === 0 || iv === nv; o.c = e ? mulc(P.gold, 0.7) : iv % 2 ? mulc(P.gold, 1.1) : lin('#5a4210'); o.sp = 0.8; o.sh = 40; }); }
});

// ====================== Baufirma (build1–4): Pläne und Helme im Bürofenster, Absperrband am Gerüst, Zementsäcke, Pritschenwagen, Warnschild ======================
const TOOLB = ['bbbbbbbbbbbbbbbbbbb', 'b.................b', 'b.ssssss..hhh..yy.b', 'b.s....s...w...yg.b', 'b.ssssss...w...yy.b', 'b.rr.......w...yg.b', 'b.rr...........yy.b', 'b.................b', 'bbbbbbbbbbbbbbbbbbb'];
const HELM = ['...........', '...........', '...yyyyy...', '..yyyyyyy..', '..yyhyyyy..', '.yyyyyyyyy.', '.ooooooooo.', '...........'];
for (let lv = 1; lv <= 4; lv++) wrap('build' + lv, (m, v) => { const o = { x0: 4, x1: 36, y0: 3, y1: 16, wh: [0, 0, 12, 21, 30][lv] };
  // Absperrband zwischen den Gerüststangen, Bohle mit Maserung
  face(m, 'y', 20.26, 28, 2, 6, 0.5, 0.3, (q, iu, iv) => { q.c = ((iu + iv) >> 1) % 2 ? P.rot : P.weiss; q.sp = 0.2; });
  face(m, 'y', 20.66, 28, 4, 6, 0.5, 0.3, (q, iu, iv, nu) => { q.c = mulc(P.holzH, iu % 4 === 0 ? 0.7 : iv ? 1.12 : 0.9); });
  // Zementsäcke auf der hellen Palette, Ziegel mit Fugen
  topF(m, 40, 6.6, 3, 2.6, 0.56, 0.3, (q, ix, iy, nx, ny) => { const bx = ix % 3, by = iy % 3; q.c = bx === 2 || by === 2 ? mulc(P.cremeD, 0.75) : (bx === 0 && by === 0) ? mulc(P.creme, 1.12) : P.creme; if (bx === 1 && by === 1 && (ix + iy) % 2) q.c = P.blau; });
  for (const [px, py] of [[38, 3], [42, 3.4]]) topF(m, px, py, 3, 2.6, 0.56, 0.3, (q, ix, iy) => { q.c = mulc(P.klinker, (ix + (iy >> 1 & 1)) % 3 === 0 || iy % 2 === 1 ? 0.7 : 1.05); });
  carHD(m, 40, 23.6, P.orange, P.weiss);
  // Pritsche: Bordwand mit Streben, Ladung Kies
  face(m, 'y', 30.46, 40, 2.6, 3.4, 0.5, 0.46, (q, iu, iv, nu) => { q.c = mulc(P.blechD, iu % 3 === 0 ? 0.7 : iv ? 1.15 : 0.95); q.sp = 0.4; });
  face(m, 'x', 43.46, 25.6, 2.6, 4.8, 0.5, 0.46, (q, iu, iv, nu) => { q.c = mulc(P.blechD, iu % 3 === 0 ? 0.62 : iv ? 1 : 0.82); q.sp = 0.4; });
  topF(m, 40.5, 26, 2.5, 4, 3.26, 0.46, (q, ix, iy) => { const h = hash(ix, iy, 9201); q.c = mulc(h > 0.5 ? P.kies : P.kies2, 0.8 + h * 0.35); });
  // Warnraute am Zaun-Eck vorne links: von beiden Seiten
  if (lv === 1) { standSign(m, 13, 19.5, 4, ['BUILD', 'YARD'], P.gelb, P.schwarz, P.schwarz, P.blechD, 0.15);   // der Bauhof hat sonst kein Schild
    bmp(m, 'y', 15.3, 14, 3.5, TOOLB, { b: P.holzM, '.': mulc(P.holzH, 1.1), s: { c: P.blech, sp: 0.7 }, h: IRON, w: P.holzM, y: P.gelb, g: lin('#b8f0c0'), r: P.rot }, 0.3); return; }
  // Bürofenster: Zeichenbrett mit Plan, Helme auf dem Regal, Kaffeebecher, Topfpflanze (Sprossen bleiben frei)
  const g0 = 15, BLUE = lin('#2c5fa8');
  face(m, 'y', o.y1 + 0.32, g0, 2.4, 19, 5.5, 0.26, (q, iu, iv, nu, nv) => { const u = iu * 0.5, e = u < 0.5 || u > 18.5 || iv >= nv || (u % 4) < 0.4; if (e) { q.skip = true; return; } const seg = Math.floor(u / 4), ju = iu - seg * 8;
    if (seg === 0) { if (iv >= 3 && iv <= 8 && ju >= 2 && ju <= 6) { const ln = (iv === 5 && ju > 2 && ju < 6) || (ju === 4 && iv > 3 && iv < 8) || (iv === 7 && ju === 5); q.c = ln ? P.weiss : BLUE; q.e = E(BLUE, 0.5); return; } if (iv <= 2 && (ju === 2 || ju === 6)) { q.c = P.holzM; q.e = E(P.warm, 0.2); return; } }
    if (seg === 1 || seg === 3) { if (iv === 6 && ju >= 1) { q.c = P.holzM; q.e = E(P.warm, 0.25); return; } const hx = ju - 2 - (ju > 4 ? 3 : 0); if ((iv === 7 || iv === 8) && ju >= 1 && ju <= 7 && ju !== 4) { const c = [P.gelb, P.weiss, P.orange, P.rot][(seg + (ju > 4 ? 1 : 0)) % 4]; if (iv === 8 && (ju === 1 || ju === 3 || ju === 5 || ju === 7)) { q.skip = true; return; } q.c = iv === 8 ? mulc(c, 1.15) : c; q.e = E(c, 0.45); return; }
      if (iv <= 3 && ju >= 2 && ju <= 6) { q.c = iv === 3 ? mulc(P.holzH, 1.1) : mulc(P.holzM, 0.9); q.e = E(P.warm, 0.25); if (iv === 3 && ju === 5) { q.c = P.weiss; } return; } }
    if (seg === 2) { if (iv <= 2 && ju >= 3 && ju <= 5) { q.c = lin('#b5623c'); q.e = E(P.warm, 0.2); return; } if (iv >= 3 && iv <= 6 && ju >= 2 && ju <= 6 && (ju + iv) % 2 === 0) { q.c = P.gruen; q.e = E(P.gruen, 0.3); return; } }
    if (seg === 4) { if (iv >= 2 && iv <= 8 && ju >= 1 && ju <= 3) { q.c = iv === 8 ? P.gelb : iv > 4 ? P.orange : NAVY; q.e = E(q.c, 0.4); return; } }
    q.skip = true; });
  sideWin(m, o, P.orange, icon(HELM, { y: lit(P.gelb, 0.6), h: lit(lin('#fff6c0'), 0.8), o: lit(P.orange, 0.5) }, (q, x, y) => { glass(q, x, y, 8, P.warm, 0.7, 3); if (y <= 0) { q.c = P.holzM; q.e = E(P.warm, 0.3); } }));
  roofAC(m, o.x1 - 9, o.y0 + 2.5, o.x1 - 5, o.y0 + 5.5, o.wh + 0.2);
  if (lv >= 3) { const cx = 42, cy = 12, ch = lv === 4 ? 40 : 30;   // Kran: Gegengewicht gestreift, Haken mit Last
    face(m, 'y', cy + 1.26, cx + 1.4, ch - 2.4, 3, 2, 0.3, (q, iu, iv) => { q.c = ((iu + iv) >> 1) % 2 ? P.gelb : P.schwarz; });
    face(m, 'x', cx + 4.46, cy - 1.2, ch - 2.4, 2.4, 2, 0.3, (q, iu, iv) => { q.c = ((iu + iv) >> 1) % 2 ? mulc(P.gelb, 0.85) : P.schwarz; });
    face(m, 'y', cy + 1.06, cx - 15, ch - 11, 2, 2, 0.3, (q, iu, iv, nu, nv) => { q.c = mulc(P.klinker, iv % 2 ? (iu % 2 ? 1.1 : 0.8) : 0.66); }); }
});

// ====================== Spielplatz (play1–4): Hüpfkästchen mit Kreide, Sandburg, Ente im Planschbecken, Schild „PLAY PARK“ ======================
const HOP = ['.www.', '.wpw.', '.www.', 'wwwww', 'wbwyw', 'wwwww', '.www.', '.wgw.', '.www.', '.www.', '.wpw.', '.www.', 'wwwww', 'wywbw', 'wwwww', '.www.', '.wrw.', '.www.'];
for (let lv = 1; lv <= 4; lv++) wrap('play' + lv, (m, v) => { const CH = { w: lin('#f6f4ec'), p: P.rosa, b: P.himmel, y: P.gelb, g: P.mint, r: P.koralle };
  bmpTop(m, 14.75, 21, 0.3, HOP.slice(0, 15), CH, 0.2); sandHD(m, 3, 19, 12, 28);
  if (lv >= 3) { const cx = 25.5, cy = 16.5; topF(m, cx - 3.5, cy - 3.5, 7, 7, 1.26, 0.2, (o, ix, iy) => { const d = Math.hypot(ix - 7, iy - 7), h = hash(ix, iy, 9311); if (d > 6.6) { o.skip = true; return; }
      if (ix >= 9 && ix <= 10 && iy === 10) { o.c = P.gelb; o.sp = 0.5; return; } if (ix === 11 && iy === 10) { o.c = P.orange; return; } if (ix === 10 && iy === 9) { o.c = mulc(P.gelb, 1.15); return; }   // Quietsche-Ente
      if (h > 0.97) { o.c = P.weiss; o.sp = 1; o.sh = 80; return; } if (Math.abs(d - 3.2) < 0.5 && (ix + iy) % 3) { o.c = lin('#d4f2f8'); o.sp = 0.9; return; } o.skip = true; }); }
  if (lv >= 2) bmp(m, 'y', 10.66, 5.5, 6.4, ['r.y.b', '.....', 'g.r.y'], { r: P.rot, y: P.gelb, b: P.blau, g: P.gruen }, 0.3);   // Klettergriffe am Turm
});

// ====================== Arzt (med1–4; Stufe 1 = clinic, Stufe 2 = medhouse): Praxisschild mit Kreuz, Sprechzeiten, Rettungswagen in fein, Dachlüfter ======================
const CROSS = ['WWWWWWW', 'W..r..W', 'W.rrr.W', 'W..r..W', 'W.....W', 'W.kkk.W', 'W.....W', 'W.kk..W', 'WWWWWWW'], CPAL = { W: { c: P.chrom, sp: 0.7 }, '.': P.weiss, r: P.rot, k: lin('#5a6068') };
wrap('clinic', (m, v) => { bmp(m, 'x', 13.3, 8.9, 3.4, CROSS, CPAL, 0.3);
  bmpTop(m, 4.2, 11.9, 0.3, ['bbbbbb', 'bttttb', 'bbbbbb'], { b: mulc(P.tuerkis, 0.7), t: P.tuerkis }, 0.2); });
wrap('medhouse', (m, v) => { const y1 = 22; bmp(m, 'y', y1 + 0.3, 11.75, 3.6, CROSS, CPAL, 0.3);
  topF(m, 29.6, 13.4, 3.4, 6.6, 0.3, 0.15, (o, ix, iy, nx, ny) => { const e = ix === 0 || iy === 0 || ix === nx || iy === ny, cx = Math.abs(ix - nx / 2), cy = Math.abs(iy - ny / 2); o.c = e ? P.weiss : (cx <= 1 && cy <= 4) || (cy <= 1 && cx <= 3) ? P.rot : mulc(P.beton, 1.1); });
  acHD(m, 17, 13, 21, 16.5, 22.4, 22.4); });
for (let lv = 3; lv <= 4; lv++) wrap('med' + lv, (m, v) => { const F = lv - 1, y0 = 3, y1 = 19, wh = F * 10 + 1;
  bmp(m, 'y', y1 + 0.3, 14.4, 3.4, CROSS, CPAL, 0.3); acHD(m, 6, y0 + 3, 10, y0 + 7, wh + 1.4, wh + 3.4);
  bmpTop(m, 8, y1 + 2.5, 0.3, ['bbbbbbbbb', 'bttttttb', 'bbbbbbbbb'], { b: mulc(P.tuerkis, 0.7), t: P.tuerkis }, 0.2);
  if (lv === 4) { const bx = 20, by = y1 + 1.2;   // Rettungswagen: Seitenwand mit Tür, Fenster, Kreuz; Heck mit Flügeltüren
    face(m, 'x', bx + 4.26, by, 1.2, 7.4, 5, 0.4, (o, iu, iv, nu, nv) => { if (Math.hypot(iu - 3.2, iv + 0.2) < 2.5 || Math.hypot(iu - 11.6, iv + 0.2) < 2.5) { o.skip = true; return; }
      o.c = iv === 3 || iv === 4 ? P.rot : mulc(P.weiss, iv === nv ? 1.05 : iv === 0 ? 0.7 : 0.97); o.sp = 0.4;
      if (iu === 4 && iv > 0 && iv < nv) o.c = mulc(P.weiss, 0.72); if (iu >= 1 && iu <= 3 && iv >= 6 && iv <= 8) { o.c = (iu + iv) % 3 ? P.glasT : HIGL; o.sp = 0.9; }
      if (iu >= 8 && iu <= 12 && iv >= 6 && iv <= 9) { const cx = Math.abs(iu - 10), cy = Math.abs(iv - 7.5); if ((cx === 0 && cy < 2) || (cy < 1 && cx <= 1)) o.c = P.rot; }
      if (iu === 0 || iu === nu) o.c = iv === 1 ? P.chrom : mulc(P.weiss, 0.8); });
    face(m, 'y', by + 7.46, bx, 1.2, 4.2, 5, 0.4, (o, iu, iv, nu, nv) => { if (iv === 0) { o.c = P.chrom; o.sp = 0.8; return; } if (iv === 1 && (iu <= 1 || iu >= nu - 1)) { o.c = P.rot; o.e = E(P.nRot, 0.6); return; }
      o.c = iv === 3 || iv === 4 ? P.rot : mulc(P.weiss, iu === 0 || iu === nu ? 0.8 : 1); o.sp = 0.4; if (iu === 4 && iv > 1) o.c = mulc(P.weiss, 0.68);
      if (iv >= 6 && iv <= 8 && iu >= 1 && iu <= nu - 1 && iu !== 4) { o.c = (iu + iv) % 3 ? P.glasT : HIGL; o.sp = 0.9; } if (iv === 5 && (iu === 3 || iu === 5)) o.c = P.chrom; }); }
});

// ====================== Feuerwehr (fire1–4): Löschfahrzeuge in fein, Tor-Nummern, Schlauchkasten, Uhr am Turm, Sperrfläche vor den Toren ======================
function truckHD(m, x, y, big) { if (window.WART && WART.PARK) return;   /* 74-MASS */ const L = big ? 11 : 8.4, nuL = R2(L);
  face(m, 'x', x + 4.26, y, 1.2, L, 4, 0.4, (o, iu, iv, nu, nv) => { if (Math.hypot(iu - 4, iv) < 2.7 || Math.hypot(iu - (nu - 3.6), iv) < 2.7) { o.skip = true; return; }
    if (iv === 0) { o.c = P.blechD; return; } if (iu === 0 || iu === nu) { o.c = iv === 1 ? P.chrom : mulc(P.rot, 0.7); o.sp = 0.7; return; }
    if (iv === 3) { o.c = iu % 6 === 5 ? P.gold : P.weiss; return; } o.c = mulc(P.rot, iv === nv ? 1.15 : 1); o.sp = 0.5; o.sh = 40;
    if (iu === 6) { o.c = mulc(P.rot, 0.62); return; } if (iu < 6) { if (iu === 5 && iv === 5) { o.c = P.chrom; o.sp = 0.9; } if (iu >= 2 && iu <= 3 && iv === 5) o.c = P.gold; return; }
    if (iv >= 4 && iv <= 7) { const k = (iu - 7) % 5; o.c = k === 4 ? mulc(P.rot, 0.7) : mulc(P.blech, iv === 7 ? 1.1 : iv % 2 ? 0.8 : 0.95); o.sp = 0.5; if (k === 2 && iv === 4) o.c = IRON; } });
  face(m, 'x', x + 4.06, y + L - 3, 5.6, 2.8, 1, 0.4, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iu === 3) { o.c = mulc(P.rot, 0.8); return; } o.c = (iu + iv) % 3 === 0 ? mixc(P.glasT, HIGL, 0.5) : P.glasT; o.sp = 0.9; });
  face(m, 'y', y + L + 0.26, x, 1.2, 4.2, 4, 0.4, (o, iu, iv, nu, nv) => { const side = iu <= 1 || iu >= nu - 1; if (iv === 0) { o.c = P.chrom; o.sp = 0.8; return; }
    if ((iv === 1 || iv === 2) && side) { o.c = lin('#fff2b0'); o.e = E(P.warm, 0.7); return; } if (iv === 1 || iv === 2) { o.c = iu % 2 ? IRON : mulc(P.chrom, 0.9); o.sp = 0.6; return; }
    if (iv === 3) { o.c = P.weiss; return; } o.c = mulc(P.rot, iv === nv ? 1.15 : 1); o.sp = 0.5; if (iv === 5 && iu >= 3 && iu <= 5) o.c = P.gold; });
  face(m, 'y', y + L - 0.14, x + 0.2, 5.6, 3.8, 1, 0.4, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iu === 4) { o.c = mulc(P.rot, 0.85); return; } if (iv === 0 && (iu === 2 || iu === 6)) { o.c = IRON; return; } o.c = (iu + iv) % 4 === 0 ? mixc(P.glasT, HIGL, 0.5) : P.glasT; o.sp = 0.9; }); }
const HOSE = ['RRRRRRR', 'RwwwwwR', 'Rw.k.wR', 'Rwk.kwR', 'Rw.k.wR', 'RwwwwwR', 'RRRRRRR'];
for (let lv = 1; lv <= 4; lv++) wrap('fire' + lv, (m, v) => {
  if (lv === 1) { truckHD(m, 35.5, 18, false); standSign(m, 1.6, 21, 3, ['FIRE', 'SHED'], P.rot, P.weiss, P.weiss, P.blechD, 0.2);
    face(m, 'y', 13.3, 15.5, 0, 9, 8.4, 0.28, (o, iu, iv, nu, nv) => { const hinge = (iv === 3 || iv === 12) && (iu >= 1 && iu <= 4 || iu >= nu - 4 && iu <= nu - 1), mid = iu === nu / 2 && iv < nv - 1, bolt = iv === 7 && Math.abs(iu - nu / 2) <= 2; if (hinge || bolt) { o.c = IRON; o.sp = 0.5; } else if (mid) o.c = mulc(P.rot, 0.55); else o.skip = true; });
    bmp(m, 'y', 13.3, 25.4, 4, ['k', 'Y', 'Y', 'k'], { k: IRON, Y: lit(lin('#ffe9a0'), 1.6) }, 0.4); return; }
  const bays = lv - 1, F = lv >= 3 ? 2 : 1, x0 = 3, x1 = [0, 0, 30, 38, 45][lv], y0 = 3, y1 = 16.5, wh = F * 11 + 1, th = wh + [0, 0, 12, 16, 24][lv];
  for (let b = 0; b < bays; b++) { const gx = 13.5 + b * 10.4; gateHD(m, 'y', y1 + 0.26, gx, 9, 9.4, P.rot, P.warm, 1);
    bmp(m, 'y', y1 + 0.3, gx + 3.5, 9.75, ['WWWWW'].concat(MF['' + (b + 1)].map(r => 'W' + (r + '   ').slice(0, 3).replace(/#/g, 'k').replace(/ /g, 'W') + 'W'), ['WWWWW']), { W: P.weiss, k: P.schwarz }, 0.4); }
  topF(m, 13.5, 17, bays * 10.4 - 1.4, 1.5, 0.3, 0.15, (o, ix, iy, nx, ny) => { if (ix === 0 || ix === nx || iy === 0 || iy === ny || (ix + iy) % 6 === 0) { o.c = P.gelb; } else o.skip = true; });
  bmp(m, 'y', y1 + 0.3, 10.5, 3, HOSE, { R: P.rot, w: P.weiss, k: IRON, '.': P.creme }, 0.3);   // Schlauchkasten neben der Tür
  if (lv >= 3) clockHD(m, 'y', 9.36, x0 + 3, th - 8, 4, 8, 5, P.gold, 0.7);
  const nt = [0, 0, 1, 1, 2][lv]; for (let k = 0; k < nt; k++) truckHD(m, 16 + k * 10.4, 19, lv >= 3);
  if (lv === 4) acHD(m, x1 - 3.4, y0 + 8, x1 - 1, y0 + 11, wh + 1.4, wh + 1.4);
});

// ====================== Bauernhof (farm, farm2–4): Torbeschläge, Brennholz an der Hauswand, Scheunenstern, Katze auf dem Heu, Werkzeug ======================
const CAT = ['k...k', 'kkkkk', 'kgkgk', 'kkkkk', '.kkk.', 'kkkkk', 'kkkkk.k', 'kkkkkkk'], STAR = ['..rrr..', '.ryyyr.', 'ryybyyr', 'rybbbyr', 'ryybyyr', '.ryyyr.', '..rrr..'];
wrap('farm', (m, v) => { const lv = lvOf(m);
  face(m, 'y', 27.36, 30, 0, 11, 11.5, 0.32, (o, iu, iv, nu) => { const hinge = (iv === 4 || iv === 18) && (iu >= 2 && iu <= 6 || iu >= nu - 6 && iu <= nu - 2), bolt = iv === 11 && Math.abs(iu - nu / 2) <= 2; if (hinge || bolt) { o.c = IRON; o.sp = 0.5; } else o.skip = true; });
  // Brennholz unter dem Seitenfenster: Stapel mit Stirnholz
  const wy0 = 12.4, wy1 = 17.4, wz = lv >= 2 ? 3.5 : 2.5; m.box(22, wy0, 0, 23.2, wy1, wz, o => { o.c = mulc(P.holzM, 0.8); }, o => { o.c = P.holzM; });
  face(m, 'x', 23.26, wy0, 0, wy1 - wy0, wz, 0.3, (o, iu, iv) => { const k = (iu + (iv >> 1 & 1)) % 2, r = iv % 2; o.c = k === 0 && r === 0 ? lin('#e2c088') : k === 1 && r === 1 ? lin('#cfa46a') : mulc(P.braunD, 0.9); });
  topF(m, 22, wy0, 1.2, wy1 - wy0, wz + 0.06, 0.3, (o, ix, iy) => { o.c = mulc(P.holzM, iy % 2 ? 1.1 : 0.75); });
  if (lv >= 2) bmp(m, 'y', 27.36, 41.5, 3, ['.k.k.k.', '.k.k.k.', '.kkkkk.', '...h...', '...h...', '...h...', '...h...', '...h...', '...h...'], { k: IRON, h: P.holzH }, 0.3);   // Mistgabel lehnt an der Scheune
  if (lv >= 3) bmp(m, 'x', 44.3, 12.2, 8, STAR, { r: P.rot, y: P.gelb, b: P.blau }, 0.3);   // Scheunenstern
  if (lv >= 3) flat2(m, 46, 35, 4.5, CAT, { k: lin('#2a2624'), g: lin('#b8e060') });   // Katze sitzt auf dem Heu
});

// ====================== Treffpunkt (hangout, 2–4): Konzertplakate, Pizzakarton auf der Kabeltrommel, Flicken auf dem Sofa, Boxen, „LIVE“ über der Bühne ======================
const POST1 = ['yyyyy', 'ykyky', 'yykyy', 'ykyky', 'yyyyy', 'ppppp', 'pwwwp'], POST2 = ['ccccc', 'ckkkc', 'ckrkc', 'ckkkc', 'ccccc', 'wwwww', 'ckckc'];
for (let lv = 1; lv <= 4; lv++) wrap(lvId('hangout', lv), (m, v) => { const x0 = 4, x1 = lv >= 3 ? 28 : 24, y1 = 14;
  bmp(m, 'y', y1 + 0.3, 11.1, 3.5, POST1, { y: P.nGelb, k: P.schwarz, p: P.nPink, w: P.weiss }, 0.3);
  if (lv >= 2) bmp(m, 'y', y1 + 0.34, 11.4, 7.2, POST2.slice(0, 5), { c: P.nCyan, k: P.schwarz, r: P.rot, w: P.weiss }, 0.3);
  // Kabeltrommel: Pizzakarton, Dose
  topF(m, 13.6, 17.6, 2, 2, 1.86, 0.3, (o, ix, iy) => { if (ix <= 2 && iy >= 1 && iy <= 3) { o.c = ix === 1 && iy === 2 ? P.rot : P.weiss; return; } if (ix === 4 && iy === 1) { o.c = P.rot; o.sp = 0.6; return; } if (ix === 3 && iy === 4) { o.c = P.nCyan; return; } o.skip = true; });
  // Sofa: Flicken und Kissen
  topF(m, 5.5, 17.4, 5, 1, 1.66, 0.3, (o, ix, iy) => { if (ix >= 1 && ix <= 2 && iy <= 1) { o.c = P.senf; return; } if (ix >= 7 && ix <= 9 && iy >= 1) { o.c = (ix + iy) % 2 ? P.koralle : P.weiss; return; } o.skip = true; });
  if (lv >= 3) for (const z of [0, 3]) face(m, 'y', y1 + 2.86, x1 - 3.6, z, 3, 3, 0.3, (o, iu, iv) => { const d = Math.hypot(iu - 3, iv - 3); o.c = d < 0.8 ? P.chrom : d < 1.8 ? lin('#3a3c44') : d < 2.6 ? IRON : d < 3.1 ? lin('#55585f') : P.schwarz; if (d < 0.8) o.sp = 0.8; if (iu === 0 || iu === 6 || iv === 0 || iv === 6) o.c = mulc(P.anthr, 1.3); });
  if (lv === 4) { for (const f of ['y', 'Y']) plate(m, f, f === 'y' ? 23.96 : 23.64, 5.25, 6, ['LIVE'], DARK, P.nPink, P.nCyan, 1.4); }
});

// Beckenrand: Mosaik-Kante innen
function poolRim(m, x0, y0, x1, y1, c) { topF(m, x0, y0, x1 - x0, y1 - y0, 1.06, 0.2, (o, ix, iy, nx, ny) => { const on = (ix === 2 && iy >= 2 && iy <= ny - 2) || (ix === nx - 2 && iy >= 2 && iy <= ny - 2) || (iy === 2 && ix >= 2 && ix <= nx - 2) || (iy === ny - 2 && ix >= 2 && ix <= nx - 2); if (!on) { o.skip = true; return; } o.c = (ix + iy) % 2 ? c : P.weiss; o.sp = 0.6; }); }
const digit = (d, ch) => MF[d].map(r => r.replace(/#/g, ch));

// ====================== Waschstraße (carwash, 2–4): Preistafel, Autos in fein, Sauger mit Uhr und Münzschlitz, Lappenvorhang und Ampel an der Ausfahrt ======================
for (let lv = 1; lv <= 4; lv++) wrap(lvId('carwash', lv), (m, v) => { const tun = lv >= 3, x0 = tun ? 6 : 14, x1 = tun ? 40 : 34, y0 = 5, y1 = 16, bc = pick(v, [P.tuerkis, P.blau, P.nPink, P.tuerkisD]), cc = pick(v, [P.rot, P.senf, P.weiss, P.koralle]);
  sparkle(m, x0 + 1, 7, x1 + 6, 15, 0.3, 9401 + lv, P.kalt, 0.1);
  bmpTop(m, x1 + 2, 10, 0.32, ['kkkkk', 'k.k.k', 'kkkkk', 'k.k.k', 'kkkkk'], { k: IRON, '.': mulc(P.betonD, 0.5) }, 0.2);   // Ablaufrost
  if (!tun) { plate(m, 'y', y0 + 1.06, 15.4, 5.6, ['WASH 2'], NAVY, P.weiss, P.nCyan, 0.4); carHDx(m, 20, 9.6, cc); }
  else { carHDx(m, x1 - 1.6, 8.8, cc);
    face(m, 'x', x1 + 0.26, y0 + 2, 3.5, y1 - y0 - 4, 4.5, 0.27, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iv >= nv - 1) { o.skip = true; return; } if (iv === 0 && iu % 2) { o.skip = true; return; } const c = [P.blau, P.weiss, P.rot][iu % 3]; o.c = mulc(c, iv % 4 === 0 ? 0.72 : iv % 4 === 2 ? 1.08 : 0.92); o.e = E(c, 0.15); });
    bmp(m, 'x', x1 + 0.3, y1 - 1.4, 5.5, ['k', 'r', 'G', 'k'], { k: IRON, r: mulc(P.rot, 0.5), G: lit(P.nGruen, 1.8) }, 0.4);   // Ampel: grün
    carHDx(m, 32, 22.6, P.himmel); if (lv === 4) carHDx(m, 34, 27, P.koralle); }
  if (lv >= 2) for (const vx of [40, 44]) face(m, 'y', 23.66, vx - 0.9, 0, 1.8, 3.5, 0.3, (o, iu, iv, nu) => { if (iu === 0 || iu === nu) { o.c = mulc(P.blechD, 0.8); return; } if (iv === 6) { o.c = iu === 2 ? P.rot : P.weiss; o.sp = 0.6; return; } if (iv === 4) { o.c = iu === 2 ? DARK : P.chrom; o.sp = 0.7; return; } if (iv === 2 && iu === 2) { o.c = P.gelb; return; } o.skip = true; });
});

// ====================== Wohnblock (apt1–4; Stufe 1 = estate): Kellerfenster, Fußmatte, Klingelbrett, Balkone mit Blumen und Handtüchern, Autos, Sandburg ======================
const MAT = ['rrrrrr', 'rwwwwr', 'rrrrrr'], MATP = { r: lin('#7a2a22'), w: lin('#b0563c') }, CELL = ['fffff', 'fkgkf'], CELLP = { f: mulc(P.betonD, 0.8), k: DARK, g: lin('#3a4450') };
wrap('estate', (m, v) => { for (const a of [3.5, 9, 21.5, 26.5]) bmp(m, 'y', 22.3, a, 0.75, CELL, CELLP, 0.3); bmpTop(m, 14.75, 24.8, 1.06, MAT, MATP, 0.3); });
wrap('apt1', (m, v) => { carHD(m, 30.9, 24.4, P.blau); });
for (let lv = 2; lv <= 4; lv++) wrap('apt' + lv, (m, v) => { const F = [0, 0, 3, 5, 8][lv], fh = 8.6, x0 = lv === 4 ? 9 : 4, x1 = lv === 4 ? 39 : 44, y0 = 3, y1 = lv === 4 ? 20 : 19, wh = F * fh + 2.4, dx = 24, sy = y1 + 1.8;
  for (let k = 0; k < (lv >= 3 ? 2 : 1); k++) carHD(m, 30.9 + k * 6.6, 24.4, [P.rot, P.blau, P.senf][(k + lv) % 3]);
  for (let a = x0 + 3; a < x1 - 4; a += 6) if (Math.abs(a + 1 - dx) > 5) bmp(m, 'y', y1 + 0.3, a, 0.75, CELL, CELLP, 0.3);
  bmpTop(m, dx - 1.25, sy + 0.6, 1.06, MAT, MATP, 0.3);
  bmp(m, 'y', sy + 0.3, dx + 2.2, 3.5, ['GG', 'kG', 'kG', 'kG', 'kG', 'GG'], { G: { c: P.gold, sp: 0.8 }, k: DARK }, 0.35);   // Klingelbrett
  if (lv >= 3) { for (let f = 1; f < F; f++) for (const side of [0, 1]) { const z = 3.6 + f * fh, n = lv === 4 ? 2 : 3, xa = side ? dx + 4.4 : x0 + 1.6, xb = side ? x1 - 1.6 : dx - 4.4, sw = (xb - xa) / n, ba = side ? xb - sw * 1.6 : xa, bb = ba + sw * 1.6, h = hash(f, side, 9501 + lv);
      face(m, 'y', y1 + 2.06, ba, z - 1, bb - ba, 3, 0.25, (o, iu, iv, nu, nv) => { if (iv === 5) { o.c = P.weiss; o.sp = 0.5; return; }
        if (iv === 6) { if (h < 0.5 && iu > 0 && iu < nu) { o.c = iu % 3 === 0 ? P.laub : [P.rot, P.rosa, P.gelb, P.weiss][(iu + f) % 4]; return; } o.skip = true; return; }
        if (h > 0.62 && iu >= 3 && iu <= 6 && iv >= 2) { o.c = iv % 2 ? [P.himmel, P.koralle, P.gelb][f % 3] : P.weiss; return; } o.skip = true; }); }
    face(m, 'y', y0 + 9.06, dx - 1, wh + 1.5, 2, 3, 0.3, (o, iu, iv, nu, nv) => { o.c = iu === 0 || iu === nu || iv === nv ? mulc(P.betonD, 0.7) : mulc(P.blech, 0.9); if (iu === 3 && iv === 2) o.c = DARK; });   // Tür zum Dach
    sandHD(m, 4, 23, 12, 30); }
  bmpTop(m, 43.5, 25.4, 0.3, ['wwww.', 'w...w', 'w...w', 'wwww.', 'w....', 'w....', 'w....'], { w: P.weiss }, 0.2);
});

// ====================== Waschsalon (laundry, 2–4): Waschmaschinen mit Bullauge hinter der Scheibe, Waschmittel-Plakat ======================
const SUDS = ['WWWWWWW', 'WbbbbbW', 'WbwwwbW', 'WbwrwbW', 'WbwwwbW', 'WbbbbbW', 'WyyyyyW', 'WyyyyyW', 'WWWWWWW'];
wrap('laundry', (m, v) => { const y1 = 11.5, WM = lin('#d5dde2');
  face(m, 'y', y1 + 0.42, 3.5, 2.5, 6, 5, 0.3, (o, iu, iv, nu, nv) => { const k = iu > 6 ? 1 : 0, ju = iu - k * 7; if (iu === 6) { o.skip = true; return; } const d = Math.hypot(ju - 2.5, iv - 3.5);
    if (iv === 0) { o.c = mulc(P.blechD, 0.6); return; }
    if (iv === 10) { if (k === 0 && ju >= 1 && ju <= 2) { o.c = P.orange; o.e = E(P.orange, 0.3); return; } if (k === 1 && ju >= 2 && ju <= 4) { o.c = P.rosa; o.e = E(P.rosa, 0.3); return; } o.skip = true; return; }
    if (iv >= 8) { o.c = iv === 9 ? mulc(WM, 0.8) : mulc(P.blech, 1.05); o.e = E(P.kalt, 0.3); if (iv === 8 && ju === 1) { o.c = P.rot; o.e = E(P.nRot, 0.8); } if (iv === 8 && ju === 4) o.c = DARK; return; }
    if (d < 1.6) { o.c = (ju + iv + k) % 2 ? lin('#2a6ab0') : lin('#8fd0f0'); o.e = E(P.nCyan, 1.1); o.sp = 0.9; return; } if (d < 2.7) { o.c = mulc(P.blechD, 0.75); o.sp = 0.8; o.sh = 50; return; }
    o.c = mulc(WM, ju === 0 || ju === 5 ? 0.82 : 1); o.e = E(P.kalt, 0.35); o.sp = 0.5; });
  bmp(m, 'x', 14.3, 7.6, 2.5, SUDS, { W: P.weiss, b: NAVY, w: P.weiss, r: P.rot, y: P.gelb }, 0.3);
});

// ====================== Großhandel (wholesale, 2–4): Tor-Nummern, Rampenpuffer, Sperrfläche, Stapler-Heck, „CASH + CARRY“ ======================
wrap('wholesale', (m, v) => { const y1 = 32, bc = pick(v, [P.tuerkis, P.orange, P.rot, P.blau]);
  [8, 19, 30].forEach((a, i) => { bmp(m, 'y', y1 + 5.08, a + 3.5, 0.25, ['WWWWW'].concat(digit('' + (i + 1), 'k').map(r => 'W' + r.replace(/ /g, 'W') + 'W'), ['WWWWW']), { W: P.weiss, k: P.schwarz }, 0.4);
    if (i !== 1) bmp(m, 'y', y1 + 0.36, a + 3.5, 4.1, ['kkkkk', '..k..'], { k: IRON }, 0.3);
    for (const bx of [a + 0.6, a + 7.4]) bmp(m, 'y', y1 + 5.06, bx, 0.75, ['kk', 'kk', 'kk', 'kk'], { k: TYRE }, 0.3); });
  topF(m, 6, y1 + 4.5, 35, 0.5, 3.66, 0.3, (o, ix, iy) => { o.c = iy === 0 ? P.gelb : (ix >> 1) % 2 ? P.gelb : P.schwarz; });
  topF(m, 8, 37.8, 32, 1.5, 0.3, 0.15, (o, ix, iy, nx, ny) => { if (ix === 0 || ix === nx || iy === 0 || iy === ny || (ix + iy) % 6 === 0) o.c = P.gelb; else o.skip = true; });
  face(m, 'y', 43.66, 21, 1, 5.4, 3.4, 0.3, (o, iu, iv, nu, nv) => { if (iv <= 1) { o.c = ((iu + iv) >> 1) % 2 ? P.gelb : P.schwarz; return; } if (iv === 4 && (iu <= 1 || iu >= nu - 1)) { o.c = P.rot; o.e = E(P.nRot, 0.5); return; } if (iv >= 3 && iv <= 5 && iu >= 4 && iu <= 7) { o.c = iv === 4 ? DARK : mulc(P.gelb, 0.7); return; } o.c = mulc(P.gelb, iv === nv ? 1.15 : iu === 0 || iu === nu ? 0.8 : 1); o.sp = 0.4; });
  face(m, 'x', 60.36, 8, 0, 5, 9, 0.32, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iv >= nv - 1) { o.skip = true; return; } if (iv <= 2) { o.c = mulc(P.blech, iv === 2 ? 1.1 : 0.85); o.sp = 0.6; return; } if (iu === 7 && iv === 9) { o.c = P.chrom; o.sp = 0.9; return; } if (iu >= 3 && iu <= 6 && iv >= 12 && iv <= 15) { glass(o, iu, iv, 18, P.warm, 0.5, 2); return; } o.skip = true; });
  plate(m, 'x', 60.3, 20.2, 3, ['CASH', 'CARRY'], lin('#2f5a34'), P.nGelb, P.creme, 0.3);
});

// ====================== Villa (villa, 2–4): Mosaik am Becken, Glitzern, Leiter, Flamingos im Rasen, Badetuch, Garagentor mit Korb, Sportwagen in fein ======================
const FLAM = ['.pp..', 'p.pk.', '.p...', '.ppp.', 'pppp.', '..k..', '..k..', '..k..'];
for (let lv = 1; lv <= 4; lv++) wrap(lvId('villa', lv), (m, v) => { const ac = pick(v, [P.tuerkis, P.koralle, P.tuerkisD, P.flieder]), px0 = lv === 1 ? 30 : 26, px1 = 44, py0 = lv === 1 ? 27 : 25, py1 = lv === 1 ? 38 : 42, PK = { p: lin('#ff7fb0'), k: lin('#3a2a30') };
  poolRim(m, px0, py0, px1, py1, ac); sparkle(m, px0 + 1.5, py0 + 1.5, px1 - 1.5, py1 - 1.5, 0.62, 9601, P.nCyan, lv === 4 ? 0.5 : 0.12);
  bmp(m, 'y', py0 + 1.1, px0 + 2, 0.75, ['c.c', 'ccc', 'c.c', 'ccc', 'c.c'], { c: { c: P.chrom, sp: 0.9 } }, 0.3);
  bmp(m, 'y', 18.3, 13.75, 5, ['k', 'Y', 'Y'], { k: IRON, Y: lit(lin('#ffe9a0'), 1.5) }, 0.4);
  if (lv >= 2) { flat2(m, 37, 17, 0, FLAM, PK); flat2(m, 39.4, 20, 0, FLAM.map(r => [...r].reverse().join('')), PK);
    topF(m, px0 - 2.6, py0 + 7, 1.5, 3, 0.3, 0.2, (o, ix, iy, nx, ny) => { o.c = iy === 0 || iy === ny ? P.weiss : iy % 2 ? ac : P.gelb; }); }
  if (lv >= 3) { const g0 = 31, g1 = 44, gy1 = 15, cx = 34, cy = 19.6, cc = pick(v, [P.rot, P.weiss, P.gelb, P.schwarz]);
    gateHD(m, 'y', gy1 + 0.26, g0 + 1.6, g1 - g0 - 3.2, 6.6, P.weiss, P.warm, lv === 4);
    bmp(m, 'y', gy1 + 0.3, 36.5, 6.25, ['WWWWW', 'WrrrW', 'WrWrW', 'WWWWW', '.ooo.'], { W: P.weiss, r: P.rot, o: P.orange }, 0.4);   // Basketballkorb
    face(m, 'y', cy + 3.66, cx, 0.8, 8, 1.5, 0.45, (o, iu, iv, nu) => { if (Math.hypot(iu - 3.2, iv - 0.2) < 2.1 || Math.hypot(iu - 12.8, iv - 0.2) < 2.1) { o.skip = true; return; } if (iu === 0) { o.c = iv === 2 ? P.rot : mulc(cc, 0.7); if (iv === 2) o.e = E(P.nRot, 0.5); return; } if (iu === nu) { o.c = P.chrom; o.sp = 0.8; return; }
      o.c = iv === 1 ? IRON : mulc(cc, iv === 3 ? 1.15 : iv === 0 ? 0.6 : 1); o.sp = 0.7; o.sh = 50; if (iu === 6 || iu === 11) o.c = mulc(o.c, 0.7); });
    face(m, 'x', cx + 8.06, cy, 0.8, 3.6, 1.5, 0.45, (o, iu, iv, nu) => { const side = iu <= 1 || iu >= nu - 1; if (iv === 0) { o.c = P.chrom; o.sp = 0.8; return; } if (iv === 2 && side) { o.c = lin('#fff2b0'); o.e = E(P.warm, 0.6); return; } o.c = mulc(cc, iv === 3 ? 1.1 : 0.85); o.sp = 0.7; });
    face(m, 'y', cy + 3.36, cx + 2.4, 2.4, 3, 1, 0.45, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iu === 3 || iv === nv) { o.c = mulc(cc, 0.85); return; } o.c = (iu + iv) % 3 === 0 ? mixc(P.glasT, HIGL, 0.5) : P.glasT; o.sp = 0.9; }); }
});

// ====================== Sägewerk (saw1–4 über sawmill): Jahresringe, Brettstapel mit Stirnholz, Kreissäge in der Halle, Warnschild, Sägespäne ======================
const plankEnd = sd => (o, iu, iv) => { if (iv % 2 === 0) { o.c = mulc(P.holzM, 0.7); return; } o.c = iu % 3 === 0 ? mulc(P.holzM, 0.85) : lin('#e6c68c'); if (iu % 3 === 1 && hash(iu, iv, sd) > 0.72) o.c = hash(iu, iv, sd + 1) > 0.5 ? P.rot : P.blau; };
wrap('sawmill', (m, v) => {
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4 - r; k++) { const cx = 35 + k * 2.9 + r * 1.45, cz = 1.5 + r * 2.5, h = hash(r, k, 9701);
    face(m, 'y', 30.12, cx - 1.5, cz - 1.5, 3, 3, 0.3, (o, iu, iv) => { const d = Math.hypot(iu - 3, iv - 3); if (d > 3.2) { o.skip = true; return; } if (d > 2.5) { o.c = mulc(C.bark, 0.9); return; }
      o.c = d < 0.6 ? mulc(P.holzM, 0.7) : Math.floor(d * 1.25) % 2 ? lin('#e2c088') : lin('#c9a066'); if (h > 0.55 && iu === 3 && iv >= 4) o.c = mulc(P.holzM, 0.6); if (h < 0.35 && d < 1.5 && iv <= 3) o.c = h < 0.18 ? P.rot : P.blau; }); }
  face(m, 'x', 15.06, 23.5, 0, 4, 3.5, 0.3, plankEnd(9711)); face(m, 'x', 13.56, 23.9, 3.5, 3.2, 1.5, 0.3, plankEnd(9713)); face(m, 'x', 26.06, 25, 0, 4, 2.5, 0.3, plankEnd(9715));
  face(m, 'x', 22.36, 7.4, 5.8, 9.2, 4.5, 0.32, (o, iu, iv, nu, nv) => { const d = Math.hypot(iu - 8, iv + 1), an = Math.atan2(iv + 1, iu - 8);
    if (iu === 15 && iv >= 6) { o.c = IRON; return; } if (iu >= 14 && iu <= 16 && (iv === 4 || iv === 5)) { o.c = lin('#fff0b0'); o.e = E(P.warm, 2.2); return; }
    if (d < 1.6) { o.c = P.rot; o.e = E(P.warm, 0.2); return; } if (d < 6.2) { o.c = mulc(P.blech, d > 5 ? (Math.floor(an * 7) % 2 ? 0.5 : 0.95) : Math.abs(d - 3.4) < 0.5 ? 0.55 : 0.78); o.sp = 0.7; o.e = E(P.warm, 0.18); return; } o.skip = true; });
  bmp(m, 'x', 22.3, 17.6, 5, ['.yyy.', 'yykyy', 'yykyy', 'yyyyy', 'yykyy', '.yyy.'], { y: P.gelb, k: P.schwarz }, 0.3);
  topF(m, 24, 15, 18, 3.5, 0.3, 0.12, (o, ix, iy) => { if (hash(ix, iy, 9721) > 0.9) o.c = lin('#f0d8a4'); else o.skip = true; });
});
for (let lv = 2; lv <= 4; lv++) wrap('saw' + lv, (m, v) => { face(m, 'x', 8.06, 27.6, 0, 2.6, 2.5, 0.3, plankEnd(9731)); face(m, 'x', 15.46, 28, 0, 2.6, 1.5, 0.3, plankEnd(9733));
  if (lv >= 3) { face(m, 'x', 44.06, 27.4, 0, 2.6, 3.5, 0.3, plankEnd(9735));
    cylF(m, 43.6, 5, 2.47, 0.5, 1.05, 0.5, 15.5, 0.3, (o, ia, iz, na) => { if (ia === 0 || ia === na) { o.c = mulc(P.blechD, 0.55); return; } if (iz % 3 === 1) { o.c = mulc(P.blechD, 0.7); return; } o.skip = true; }); }
});

// ====================== Motel (motel, 2–4): Zimmernummern, Fußmatten, Schlüsselbrett im Büro, Eiswürfel-Zeichen, Stellplatz-Nummern, Autos, Becken ======================
for (let lv = 1; lv <= 4; lv++) wrap(lvId('motel', lv), (m, v) => { const x0 = 4, x1 = 44, y1 = 13, fl = lv === 4 ? 2 : 1, fh = 9.4, GD = { g: { c: P.gold, sp: 0.8, e: E(P.gold, 0.25) } };
  for (let f = 0; f < fl; f++) for (let k = 0; k < 4; k++) { const a = x0 + 1.4 + k * 8; bmp(m, 'y', y1 + 0.46, a + 1.1, f * fh + 4.25, digit('' + (k + 1 + f * 4), 'g'), GD, 0.5);
    if (!f && lv >= 2) bmpTop(m, a + 0.4, y1 + 0.7, 0.3, ['mmmmmm', 'mnnnnm', 'mmmmmm'], { m: k % 2 ? lin('#2f5a34') : lin('#7a2a22'), n: k % 2 ? lin('#4a7a4a') : lin('#a0483c') }, 0.2); }
  if (lv >= 3) for (let k = 0; k < 3; k++) bmp(m, 'x', 13.46, y1 + 1.6 + k * 7.2 + 3.6 + 1.1, 4.25, MF['ABC'[k]].map(r => r.replace(/#/g, 'g')), GD, 0.5);
  bmp(m, 'y', 19.42, 36.5, 4.75, ['bbbbbb', 'bgbgbg', 'bbbbbb', 'bgbgbg', 'bbbbbb'], { b: lit(lin('#5a3a22'), 0.3), g: lit(P.gold, 0.6) }, 0.3);   // Schlüsselbrett
  carHD(m, 19, 17, pick(v, [P.rot, P.himmel, P.senf, P.weiss]));
  if (lv >= 2) { carHD(m, 31.6, 17, P.creme); bmp(m, 'y', y1 + 2.06, x1 - 12.1, 3.4, ['w.w.w', '.www.', 'wwwww', '.www.', 'w.w.w'], { w: lit(P.weiss, 0.9), '.': lit(lin('#5aa8d8'), 0.6) }, 0.3);
    for (let j = 0; j < 4; j++) bmpTop(m, 19.9 + j * 6.4, 25.2, 0.3, digit('' + (j + 1), 'w'), { w: P.weiss }, 0.2); }
  if (lv >= 3) { carHD(m, 25.2, 17, P.tuerkis); poolRim(m, 19, 32, 35, 41, P.tuerkis); sparkle(m, 20.5, 33.5, 33.5, 39.5, 0.62, 9801, P.nCyan, 0.3); }
  if (lv === 4) carHD(m, 38, 17, P.rot);
});

// ====================== Autohaus (dealer1–4): alle Wagen in fein mit Preiszettel, Preisschilder, Schauraum mit Autos im Licht, „CARS“ auf der Bude ======================
const CARP = ['....bbbbbb....', '...bGGbGGGb...', '.bbbbbbbbbbbbb.', 'cbbbbbdbbbbbbbh', '.bbkkbbbbbkkbb.', '...kk.....kk...'], KEY = ['...........', '..ggg......', '.g...g.....', '.g...ggggg.', '.g...g.g.g.', '..ggg......', '...........', '...........'];
for (let lv = 1; lv <= 4; lv++) wrap('dealer' + lv, (m, v) => { const cc = [P.rot, P.blau, P.senf, P.mint, P.weiss, P.anthr, P.zGruen, P.flieder], n = [3, 3, 4, 5][lv - 1];
  const tagHD = (x, y) => { if (WART.PARK) return; for (const f of ['y', 'Y']) face(m, f, f === 'y' ? y + 0.26 : y - 0.26, x - 0.9, 4.6, 1.8, 1.5, 0.4, (o, iu, iv) => { if ((iv === 2 && iu >= 1 && iu <= 3) || (iv === 1 && iu >= 1 && iu <= 2)) o.c = P.schwarz; else o.skip = true; }); };
  const show = (x, y, c) => { carHD(m, x, y, c); if (WART.PARK) return;   /* 74-MASS */ bmp(m, 'y', y + 5.5, x + 1, 3.4, ['ww', 'ww'], { w: lit(lin('#fff6c0'), 0.4) }, 0.5); };
  for (let k = 0; k < n; k++) { show(16.6 + k * 6.2, 21.4, mulc(cc[(k * 3 + v + lv) & 7], lv === 1 ? 0.8 : 1)); if (lv > 1) tagHD(20 + k * 6.2, 29.6); }
  if (lv === 1) { for (let k = 0; k < 4; k++) { show(17 + k * 7, 7, mulc(cc[(k + v) & 7], 0.8)); tagHD(20.4 + k * 7, 15); }
    standSign(m, 3.25, 8.5, 8.2, ['CARS'], P.rot, P.weiss, P.weiss, P.weiss, 0.3); return; }
  const o = { x0: 4, x1: [0, 0, 34, 42, 44][lv], y0: 3, y1: 16, wh: [0, 0, 12, 13, 23][lv] }, bc = lv === 4 ? P.anthr : P.rot, g1 = [0, 0, 32, 40, 42][lv];
  face(m, 'y', o.y1 + 0.32, 13, 2.4, g1 - 13, 5.5, 0.26, (q, iu, iv, nu, nv) => { const u = iu * 0.5, w = g1 - 13; if (u < 0.5 || u > w - 0.5 || iv >= nv || (u % 4) < 0.4) { q.skip = true; return; } const seg = Math.floor(u / 8), ju = iu - seg * 16 - 1, c = cc[(seg * 3 + lv + 1) & 7];
    if (seg * 8 + 8 > w + 0.6) { q.skip = true; return; }
    if (iv <= 5) { const ch = CARP[5 - iv][ju]; if (ch && ch !== '.') { q.c = ch === 'b' ? c : ch === 'd' ? mulc(c, 0.7) : ch === 'G' ? mixc(P.glasT, HIGL, 0.35) : ch === 'k' ? TYRE : ch === 'c' ? P.chrom : lin('#fff2b0'); q.e = E(ch === 'h' ? P.warm : q.c, ch === 'h' ? 1.2 : ch === 'k' ? 0 : 0.45); q.sp = 0.6; return; } }
    if (iv === 10 && (ju === 4 || ju === 10)) { q.c = lin('#fff6d8'); q.e = E(P.warm, 2); return; }
    q.skip = true; });
  sideWin(m, o, bc, icon(KEY, { g: lit(P.gold, 0.7) }, (q, x, y) => { q.c = lin('#1c2430'); q.e = E(P.kalt, 0.3); q.sp = 0.7; }));
  if (lv <= 3) roofAC(m, o.x1 - 9, o.y0 + 2.5, o.x1 - 5, o.y0 + 5.5, o.wh + 0.2);
});

// ====================== Polizei (pol1–4 über police / station): Dienststern, Steckbrief-Kasten, Sektionaltore, Blaulaterne, Landeplatz, Dachlüfter ======================
const BADGE = ['....w....', '....w....', '...www...', 'wwwwwwwww', '.wwwgwww.', '..wwwww..', '..wwwww..', '.www.www.', '.w.....w.'], BADP = { '.': lit(P.blau, 0.9), w: lit(P.weiss, 1.3), g: lit(P.gold, 0.8) };
const stripeX = (m, f, pl, a, w) => face(m, f, pl, a, 3.5, w, 1.5, 0.3, (o, iu, iv, nu) => { if (iu === 0 || iu === nu) { o.skip = true; return; } o.c = mulc(P.blau, iv === 0 ? 0.7 : iv === 3 ? 1.1 : 1); o.sp = 0.4; });
wrap('police', (m, v) => { const y1 = 23, x1 = 29;
  bmp(m, 'y', y1 + 3.62, 14, 11.5, BADGE, BADP, 0.6);
  bmp(m, 'y', y1 + 0.36, 20.25, 4.5, ['kkkk', 'pppp', 'pkkp', 'pkkp', 'pppp', 'pkkp', 'pppp', 'kkkk'], { k: lin('#3a2c20'), p: PAPER }, 0.35);
  gateHD(m, 'x', x1 + 0.36, 5.6, 10, 9.4, P.weiss, P.kalt, 0); stripeX(m, 'x', x1 + 0.4, 5.6, 10); });
wrap('station', (m, v) => { const y1 = 23; bmp(m, 'y', y1 + 3.82, 15, 11.5, BADGE, BADP, 0.6); gateHD(m, 'y', y1 + 0.36, 34.5, 10, 9.4, P.weiss, P.kalt, 0); stripeX(m, 'y', y1 + 0.4, 34.5, 10); });
for (let lv = 3; lv <= 4; lv++) wrap('pol' + lv, (m, v) => { const y0 = 3, y1 = 20, wh = lv * 10.4 + 1;
  bmp(m, 'y', y1 + 0.3, 22, 3.5, ['fffff', 'fpkpf', 'fpppf', 'fkkkf', 'fpppf', 'fpkpf', 'fpppf', 'fffff'], { f: { c: P.blech, sp: 0.6 }, p: PAPER, k: lin('#3a2c20') }, 0.35);
  bmp(m, 'y', y1 + 0.3, 15.5, 6, ['k', 'B', 'B', 'k'], { k: IRON, B: lit(lin('#6aa0ff'), 2) }, 0.4);
  acHD(m, 8, y0 + 4, 11, y0 + 7, wh + 1.6, wh + 3.4);
  if (lv === 4) topF(m, 32.8, 7.8, 6.4, 6.4, wh + 2.06, 0.3, (o, ix, iy) => { const dx = ix - 6.4, dy = iy - 6.4, d = Math.hypot(dx, dy); if (d > 6.7) { o.skip = true; return; } if (d > 5.3) { o.c = P.gelb; return; }
    o.c = (Math.abs(Math.abs(dx) - 2.4) < 0.7 && Math.abs(dy) <= 3.4) || (Math.abs(dy) < 0.7 && Math.abs(dx) <= 2.4) ? P.weiss : mulc(P.betonD, 0.85); });
});

// ====================== Alte Spielhalle (arc1 über arcade): drei Automaten mit Spiel, Steuerpult und Münzfach im Eingang ======================
const GAME = [['g.g.g.', '.g.g.g', '......', '...y..', '......', '..ww..'], ['bbbbbb', 'b....b', 'yy.p.p', 'b....b', 'bbbbbb', '..p...'], ['.w..w.', '.w..w.', '.wr.w.', '.w..w.', '.wc.w.', '.w..w.']];
wrap('arcade', (m, v) => { const y1 = 25, CAB = [lin('#2a4a9a'), lin('#9a2a3a'), lin('#2a7a5a')], SCR = [P.nGruen, P.nGelb, P.nCyan], GP = { g: P.nGruen, y: P.nGelb, w: P.weiss, b: P.nBlau, p: P.nPink, r: P.rot, c: P.nCyan };
  face(m, 'y', y1 + 0.36, 13.8, 0, 12.5, 8, 0.32, (o, iu, iv, nu, nv) => { const k = Math.min(2, Math.floor(iu / 9)), ju = iu - k * 9, c = CAB[k], s = SCR[k]; if (ju >= 8) { o.skip = true; return; }
    if (iv <= 1) { o.c = mulc(c, 0.45); return; }
    if (iv <= 4) { o.c = mulc(c, ju === 0 || ju === 7 ? 0.6 : 0.95); o.e = E(c, 0.2); if ((ju === 3 || ju === 4) && iv <= 3) { o.c = DARK; if (iv === 3) { o.c = ju === 3 ? P.rot : P.gelb; o.e = E(o.c, 1); } } return; }
    if (iv <= 6) { o.c = mulc(P.blech, iv === 6 ? 1.1 : 0.85); o.e = E(P.kalt, 0.3); if (iv === 6 && ju === 2) { o.c = P.rot; o.e = E(P.nRot, 0.9); } if (iv === 5 && ju === 5) { o.c = P.gelb; o.e = E(P.nGelb, 0.9); } if (iv === 5 && ju === 6) { o.c = P.nCyan; o.e = E(P.nCyan, 0.9); } return; }
    if (iv <= 12) { if (ju === 0 || ju === 7) { o.c = mulc(c, 0.55); return; } const ch = GAME[k][12 - iv][ju - 1], g = ch && ch !== '.' ? GP[ch] : null; o.c = g || lin('#0c1024'); o.e = E(g || s, g ? 1.7 : 0.3); o.sp = 0.8; return; }
    if (iv === 13) { o.c = mulc(c, 0.7); return; }
    if (iv <= 15) { o.c = (ju + iv) % 2 ? P.weiss : s; o.e = E(s, 1.4); return; }
    o.skip = true; });
});
})();
