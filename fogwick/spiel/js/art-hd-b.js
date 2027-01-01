// Fogwick – HD-Phase 2, Gruppe B (Handarbeit): Supermarkt, Baumarkt, Möbelhaus, Hofladen (Landmaschinen), Bungalow, Sportgelände,
// Skatepark, BMX-Bahn, Freibad, Marktplatz, Alter Bahnsteig; dazu Polizei (Seitenfenster), Wohnhaus (Wäsche) und die Rückseiten aller Häuser.
// Arbeitsweise: Das bisherige Modell wird unverändert gebaut, danach kommen die feinen Bauteile darüber – nur bei Maßstab 2
// (WART.modelK(…, 2), m.K > 1). Der normale Maßstab bleibt pixelgleich; einzige Ausnahme ist das Schild „LAKE LIDO“ (klares O in beiden Maßstäben).
// Braucht den Haken WART.K2.B2 (eine Zeile „// HD-B2“ am Ende von world-art.js): FN/DIM/TOPS und der Tausch der Rückseiten-Funktion.
// 1 feiner Bildpunkt = 0,5 Welt-Einheiten. Figuren sind ~11 Einheiten hoch, Türen ~9.
(() => {
'use strict';
const K = window.WART && WART.K2, B2 = K && K.B2; if (!K || !B2 || !K.hd) { console.warn('art-hd-b: WART.K2.B2 fehlt'); return; }
const { def, P, C, E, lin, mulc, mixc, hash, fbm, pick } = K, HD = K.hd, { FN, DIM, TOPS } = B2;
const R2 = x => Math.round(x * 2), GLAS_O = lin('#5f8aa2'), GLAS_U = lin('#2f4a60'), HIGL = lin('#cfe4ee'), TYRE = lin('#22242a'), TERRA = lin('#b5623c'), RO = 64;
const VIV = [P.rot, P.gelb, P.gruen, P.blau, P.orange, P.weiss, P.tuerkis, P.rosa];
// ---------- Werkzeug ----------
// Fläche Punkt für Punkt: f = 'y' (+Y-Wand), 'x' (+X-Wand), 'Y' (Rückseite, −Y), 'X' (Rückseite, −X). iu läuft im Bild von links nach rechts.
function face(m, f, pl, a, z, w, h, bias, fn) { if (m.K > 2) return HD.faceE(m, f, pl, a, z, w, h, bias, fn, 1); const nu = R2(w), nv = R2(h);
  for (let iu = 0; iu <= nu; iu++) for (let iv = 0; iv <= nv; iv++) { const o = m.reset(); o.bias = bias; o.fine = true; o.noH = true; fn(o, iu, iv, nu, nv); if (o.skip) continue; const Z = z + iv * 0.5;
    if (f === 'y') m.put(a + iu * 0.5, pl, Z, 0, 1, 0); else if (f === 'x') m.put(pl, a + w - iu * 0.5, Z, 1, 0, 0); else if (f === 'Y') m.put(a + w - iu * 0.5, pl, Z, 0, -1, 0); else m.put(pl, a + iu * 0.5, Z, -1, 0, 0); } }
// Deckfläche Punkt für Punkt (ix nach +X, iy nach +Y)
function topF(m, x0, y0, w, d, z, bias, fn) { if (m.K > 2) return HD.topE(m, x0, y0, w, d, z, bias, fn, 1); const nx = R2(w), ny = R2(d);
  for (let iy = 0; iy <= ny; iy++) for (let ix = 0; ix <= nx; ix++) { const o = m.reset(); o.bias = bias; o.fine = true; o.noH = true; fn(o, ix, iy, nx, ny); if (o.skip) continue; m.put(x0 + ix * 0.5, y0 + iy * 0.5, z, 0, 0, 1); } }
// Zeichen-Bild (Zeilen von oben nach unten, 1 Zeichen = sc feine Punkte); pal: Zeichen -> Farbe oder { c, e, sp }
function bmp(m, f, pl, a, z, rows, pal, bias, sc) { sc = sc || 1; const H = rows.length, W = Math.max(...rows.map(r => r.length));
  face(m, f, pl, a, z, (W * sc - 1) / 2, (H * sc - 1) / 2, bias === undefined ? 0.5 : bias, (o, iu, iv) => { const ch = (rows[H - 1 - Math.floor(iv / sc)] || '')[Math.floor(iu / sc)], p = ch && pal[ch]; if (!p) { o.skip = true; return; } if (p.c) { o.c = p.c; o.e = p.e || null; o.sp = p.sp || 0.1; } else o.c = p; }); }
// Kleine 3×5-Schrift (feine Punkte) für Plakate, Preisschilder, Anzeigen
const MF = {}; ('A ###/# #/###/# #/# #|B ## /# #/## /# #/## |C ###/#  /#  /#  /###|D ## /# #/# #/# #/## |E ###/#  /## /#  /###|F ###/#  /## /#  /#  |G ###/#  /# #/# #/###|H # #/# #/###/# #/# #|I #/#/#/#/#|J   #/  #/  #/# #/###|K # #/# #/## /# #/# #|L #  /#  /#  /#  /###|M # #/###/###/# #/# #|N ###/# #/# #/# #/# #|O  # /# #/# #/# #/ # |P ###/# #/###/#  /#  |R ## /# #/## /# #/# #|S ###/#  /###/  #/###|T ###/ # / # / # / # |U # #/# #/# #/# #/###|V # #/# #/# #/# #/ # |W # #/# #/###/###/# #|X # #/# #/ # /# #/# #|Y # #/# #/ # / # / # |Z ###/  #/ # /#  /###|' +
  '0 ###/# #/# #/# #/###|1  # /## / # / # /###|2 ###/  #/###/#  /###|3 ###/  #/###/  #/###|4 # #/# #/###/  #/  #|5 ###/#  /###/  #/###|6 ###/#  /###/# #/###|7 ###/  #/  #/  #/  #|8 ###/# #/###/# #/###|9 ###/# #/###/  #/###|: _/#/_/#/_|- ___/___/###/___/___|! #/#/#/_/#|. _/_/_/_/#|* ___/# #/ # /# #/___')
  .split('|').forEach(s => { MF[s[0]] = s.slice(2).replace(/_/g, ' ').split('/'); }); MF[' '] = ['  ', '  ', '  ', '  ', '  '];
const mrows = s => { const r = ['', '', '', '', '']; [...s].forEach((ch, k) => { const g = MF[ch] || MF[' ']; for (let i = 0; i < 5; i++) r[i] += (k ? ' ' : '') + g[i]; }); return r; };
// Große 6×10-Schrift aus world-art.js; das O hier bewusst runder (eindeutig kein D)
const O8 = ['..####..', '.######.', '###..###', '##....##', '##....##', '##....##', '##....##', '###..###', '.######.', '..####..'].map(r => r.replace(/\./g, ' '));
const brows = (s, roundO) => { const r = Array(10).fill(''); [...s].forEach((ch, k) => { const g = (roundO && ch === 'O') ? O8 : (HD.FONT6[ch] || HD.FONT6[' ']); if (HD.add6) HD.add6(r, ch, g, '  '); /* SCHILD: M/W mit Mittelspitze */ else for (let i = 0; i < 10; i++) r[i] += (k ? '  ' : '') + g[i]; }); return r; };
const glass = (o, iu, iv, nv, glow, lit, sd) => { let c = iv > nv * 0.55 ? GLAS_O : GLAS_U; const d = (iu + iv + (sd || 0)) % 11; if (d < 2 && iv > 1) c = mixc(c, HIGL, d ? 0.22 : 0.4); o.c = c; o.sp = 0.9; o.sh = 60; o.e = lit ? E(glow || P.warm, lit) : null; };
// eps: winziger Versatz in HD, damit Punkte, die rechnerisch genau auf einer Bildpunkt-Grenze liegen, nicht durch Rundungsfehler eine Spalte auslassen
// (sonst fehlte bei vielen Grundstücken eine senkrechte Bildspalte im Boden – am deutlichsten bei den 3×3-Plätzen). Richtung je Drehung so, dass Bild-X und Bild-Y beide „knapp darüber“ liegen.
const WRAPPED = new Set();
const wrap = (id, fn) => { const old = FN[id]; if (!old) return; WRAPPED.add(id); def(id, DIM[id][0], DIM[id][1], TOPS[id], (m, v) => {
  if (m.K > 1 && !m.rec && !m._eps) { const e = 1e-6, r = m.rot | 0; m._eps = 1; m.tx += r === 0 ? e : r === 2 ? -e : 0; m.ty += r === 1 ? -e : r === 3 ? e : 0; }   // bleibt bis zum fertigen Bild stehen (auch für die Rückwände)
  if (m.st && !m.rec) m._band = [m.st.zc, m.st.dh, m.st.fr, m.st.lit];
  old(m, v); fn(m, v); }); };
const lvOf = m => { const d = m.st ? m.st.dh : 0; return d >= 8 ? 4 : d >= 5 ? 3 : d > 0 ? 2 : 1; };   // Stufe der aufgestockten Gebäude (bungalow, farmshop, diy)
const free = (m, fn) => { const st = m.st; if (st) st.busy++; try { fn(); } finally { if (st) st.busy--; } };   // ohne Aufstockung zeichnen (Fensterband)
// ---------- Gemeinsame feine Bauteile ----------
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
// Obstkiste: Latten vorne, Früchte einzeln mit Glanzpunkt, Preisschild
function produceHD(m, x, y, w, d, h, cols, sd) {
  face(m, 'y', y + d + 0.06, x, 0, w, h, 0.3, (o, iu, iv, nu, nv) => { o.c = mulc(P.holzH, iu === 0 || iu === nu ? 0.62 : iv % 2 ? 1.08 : 0.8); });
  face(m, 'x', x + w + 0.06, y, 0, d, h, 0.3, (o, iu, iv, nu, nv) => { o.c = mulc(P.holzH, iu === 0 || iu === nu ? 0.55 : iv % 2 ? 0.95 : 0.7); });
  topF(m, x, y, w, d, h + 0.06, 0.3, (o, ix, iy, nx, ny) => { if (ix === 0 || iy === 0 || ix === nx || iy === ny) { o.c = mulc(P.holzH, 0.85); return; }
    const c = pick(Math.floor((ix - 1) / 2) + Math.floor((iy - 1) / 2) * 3 + sd, cols), k = ((ix - 1) % 2) + ((iy - 1) % 2) * 2; o.c = mulc(c, k === 0 ? 1.25 : k === 3 ? 0.72 : 1); o.sp = 0.3; });
  bmp(m, 'y', y + d + 0.12, x + w / 2 - 0.5, h - 1, ['WWW', 'WRW'], { W: P.weiss, R: P.rot }, 0.4);
}
// Fensterband der Aufstockung (Stufe 3/4 von bungalow, farmshop, diy): richtige Oberlichter mit Rahmen, Sprosse, Bank und Spiegelung
function bandHD(m, f, pl, a0, a1, fr) { const st = m.st; if (!st || st.dh < 5) return; const dh = st.dh, z0 = st.zc + (dh >= 7 ? 2 : 1.5), hh = dh - (dh >= 7 ? 3.5 : 3), G = x => a0 + Math.ceil((x - a0) * 2 - 1e-9) / 2;
  free(m, () => { for (let k = 0; k < 14; k++) { const lo = 2.4 + 6.2 * k; let g0, g1; if (f === 'y') { g0 = G(st.x0 + lo); g1 = G(st.x0 + lo + 3.6) - 0.5; } else { g0 = G(st.y1 - lo - 3.6 + 1e-6); g1 = G(st.y1 - lo + 1e-6) - 0.5; }
    if (g0 < a0 + 0.9 || g1 > a1 - 0.9 || g1 - g0 < 2.5) continue; const le = st.lit(k, f === 'y'), w = g1 - g0;
    face(m, f, pl + 0.12, g0, z0, w, hh, 0.2, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iv === 0 || iv === nv) { o.c = mulc(fr || st.fr, iv === nv ? 1.05 : iu === nu ? 0.85 : iv === 0 ? 0.9 : 1); return; } if (iu === Math.round(nu / 2)) { o.c = mulc(fr || st.fr, 0.93); return; }
      glass(o, iu, iv, nv, P.warm, 0, k * 5); o.e = le; if (iv === nv - 1 || iu === 1) o.c = mulc(o.c, 0.62); });
    face(m, f, pl + 0.5, g0 - 0.5, z0 - 0.5, w + 1, 0, 0.35, (o, iu, iv, nu) => { o.c = mulc(P.stein, iu === 0 || iu === nu ? 0.8 : 1.14); }); } }); }
// Wäsche an der Leine: Hemd, Handtuch, Hose, Socken – kräftige Farben, Klammern, weiße Pfosten
const GARM = [['.P...P.', 'AAAAAAA', 'AAAAAAA', 'AAAAAAA', '.AAAAA.', '.AaaaA.', '.AAAAA.', '.AAAAA.'], ['P...P', 'AAAAA', 'AaaaA', 'AAAAA', 'AAAAA', 'AAAAA', 'AAAAA', 'AaaaA', 'AAAAA'], ['P...P', 'AAAAA', 'AAAAA', 'AAAAA', 'AA.AA', 'AA.AA', 'AA.AA', 'AA.AA', 'AA.AA'],
  ['P..P', 'AA.A', 'AA.A', 'AA.AA', 'AAAAA'], ['.P.P.', '.AAA.', '.AAA.', '.AAA.', 'AAaAA', 'AAAAA', 'AaAaA', 'AAAAA', 'AAAAA'], ['P.....P', 'AAAAAAA', 'AaAaAaA', 'AAAAAAA', 'AaAaAaA', 'AAAAAAA', 'AAAAAAA']];
function laundryHD(m, x0, y0, x1, y1, seed) { const cy = (y0 + y1) / 2, a = x0 + 0.6, b = x1 - 0.6, cols = [P.rot, P.weiss, P.blau, P.gelb, P.rosa, P.tuerkis, P.orange, P.flieder];
  for (const f of ['y', 'Y']) { const pl = f === 'y' ? cy + 0.35 : cy - 0.35;
    face(m, f, pl, a, 6, b - a, 0, 0.5, (o, iu, iv, nu) => { o.c = iu === 0 || iu === nu ? P.weiss : mulc(P.blechD, 0.9); });
    let u = a + 1, k = 0; while (true) { const g = GARM[(k + seed) % GARM.length], w = g[0].length; if (u + w * 0.5 > b - 0.6) break; const c = cols[(k * 3 + seed) % cols.length], c2 = c === P.weiss ? P.himmel : P.weiss;
      bmp(m, f, pl, u, 6.5 - g.length * 0.5, g, { A: c, a: c2, P: P.braunD }, 0.55); u += w * 0.5 + 0.5; k++; } } }
// Sonnenschirm: Bahnen mit Naht, Zacken-Volant, Spitze
function parasolHD(m, ...a) { free(m, () => schirm(m, ...a)); }   // steht am Boden: die Aufstockung darf ihn nicht strecken
function schirm(m, x, y, r0, z0, h, c1, c2, n) { const L = Math.hypot(r0, h), fn = m.K > 2, qs = fn ? m.hsOn() : 0;   /* FEIN: bei K = 4 dicht abtasten (sonst Kammzähne an den Bahnen) */
  for (let t = 0; t <= 1.0001; t += (fn ? 0.8 * qs : 0.22) / L) { const r = r0 * (1 - t) + 0.3 * t, z = z0 + h * t, na = Math.max(10, Math.ceil(6.283 * r / (fn ? 0.8 * qs : 0.28)));
    for (let i = 0; i < na; i++) { const an = i / na * 6.283, sg = an / 6.283 * n, k = sg - Math.floor(sg), o = m.reset(); o.c = mulc(Math.floor(sg) % 2 ? c1 : c2, (k < 0.09 || k > 0.91 ? 0.76 : 1) * (t < 0.07 ? 0.84 : 1)); o.sp = 0.1; o.bias = 0.35; o.noH = true; m.put(x + Math.cos(an) * r, y + Math.sin(an) * r, z, Math.cos(an) * h, Math.sin(an) * h, r0); } }
  if (fn) m.hsOff();
  const na = Math.ceil(6.283 * r0 / 0.25); for (let i = 0; i < na; i++) { const an = i / na * 6.283, sg = an / 6.283 * n, k = sg - Math.floor(sg); for (const dz of [0.5, 1]) { if (dz === 1 && Math.abs(k - 0.5) > 0.3) continue; const o = m.reset(); o.c = mulc(Math.floor(sg) % 2 ? c1 : c2, dz === 1 ? 0.7 : 0.82); o.bias = 0.35; o.fine = true; o.noH = true; m.put(x + Math.cos(an) * r0, y + Math.sin(an) * r0, z0 - dz, Math.cos(an), Math.sin(an), 0.3); } }
  for (const dz of [0, 0.5, 1]) { const o = m.reset(); o.c = P.gold; o.sp = 0.8; o.bias = 0.5; o.fine = true; o.noH = true; m.put(x, y, z0 + h + dz, 0.3, 0.3, 1); } }
// Mülltonne (wie in world-art.js)
function bin(m, x, y, col) { m.cyl(x, y, 1.5, 0, 4, (o, u, v) => { o.c = mulc(col || P.blechD, (Math.floor(u * 1.2) % 2 ? 0.85 : 1)); o.sp = 0.4; o.sh = 20; }, o => { o.c = mulc(col || P.blechD, 0.7); }); m.cyl(x, y, 1.7, 4, 4.6, o => { o.c = P.blech; o.sp = 0.5; }, o => { o.c = P.blech; o.sp = 0.5; }); }

// ====================== Rückseiten aller Häuser (Drehung 1–3): echte Fenster, Hintertür mit Füllungen, Stufe, Lampe, Lüftungsgitter ======================
function backWall(m, rc, ax, FA, FB, sd, main) { const n = rc.n, hf = rc.hf, H = (a, b) => ax ? hf[a * n + b] : hf[b * n + a];
  let best = null; for (let q = 2; q < n - 1; q++) { let s = -1; for (let a = 0; a <= n; a++) { const on = a < n && H(a, q) >= 9 && H(a, q - 1) < 2; if (on && s < 0) s = a; else if (!on && s >= 0) { if (!best || a - s > best.l + 3) best = { q, s, l: a - s }; s = -1; } } }
  if (!best || best.l < (main ? 20 : 24)) return; const a0 = (best.s - RO) / 2, L = best.l / 2, pl = (best.q - RO) / 2; let hh = 1e9; for (let a = best.s + 2; a < best.s + best.l - 2; a++) hh = Math.min(hh, H(a, best.q)); if (hh < 9) return;
  if (pl < 0.5 || a0 < -1 || a0 + L > (ax ? FB : FA) + 1) return;
  const f = ax ? 'X' : 'Y', pp = pl - 0.25, wallC = (() => { const mp = ax ? rc.wx : rc.wy; let c = null; for (let z = 12; z >= 8 && !c; z--) { const e = mp.get((best.s + Math.round(best.l / 2)) * 4096 + z); if (e) for (const q of e) if (q.c) { c = q.c; break; } } return c; })(), bright = wallC ? (wallC[0] + wallC[1] + wallC[2]) / 3 : 0.4;
  const fr = bright > 0.55 ? lin('#d9cfb6') : P.weiss, curt = [P.creme, P.rosa, P.mint, P.himmel, P.senf];
  const win = (u, z, w, h, k) => { const lit = hash(k, Math.floor(sd * 97), 411) < 0.6 ? 1.05 : 0.12, cu = hash(k, Math.floor(sd * 53), 412), cc = cu < 0.5 ? pick(k + Math.floor(sd * 9), curt) : null, bl = !cc && cu > 0.8;
    face(m, f, pp, u, z, w, h, 0.3, (o, iu, iv, nu, nv) => { const mid = Math.round(nu / 2), bar = Math.round(nv * 0.62);
      if (iu === 0 || iu === nu || iv === 0 || iv === nv) { o.c = mulc(fr, iv === nv ? 1.06 : iu === nu ? 0.84 : iv === 0 ? 0.9 : 1); return; }
      if (iu === mid || iv === bar) { o.c = mulc(fr, 0.93); return; }
      glass(o, iu, iv, nv, P.warm, lit * (0.9 + hash(iu >> 1, iv >> 1, 413 + k) * 0.3), k * 3); if (iv === nv - 1 || iu === 1) o.c = mulc(o.c, 0.6);
      if (cc) { const dm = Math.min(iu - 1, nu - 1 - iu), top = nv - 1 - iv; if (top === 0 || (dm === 0 && iv > 1) || (dm === 1 && top < 3)) { o.c = mulc(cc, dm % 2 ? 0.85 : 1); o.sp = 0.05; o.e = lit > 0.5 ? E(mixc(cc, P.warm, 0.5), 0.5) : null; } }
      else if (bl && iv > bar) { o.c = mulc(P.weiss, iv % 2 ? 0.92 : 0.7); o.sp = 0.2; o.e = lit > 0.5 ? E(P.warm, iv % 2 ? 0.5 : 0.25) : null; } });
    face(m, f, pp - 0.3, u - 0.5, z - 0.5, w + 1, 0, 0.45, (o, iu, iv, nu) => { o.c = mulc(P.stein, iu === 0 || iu === nu ? 0.8 : 1.15); });
    face(m, f, pp, u, z - 1, w, 0, 0.3, o => { o.c = wallC ? mulc(wallC, 0.7) : mulc(P.stein, 0.6); }); };
  const du = a0 + Math.max(2, Math.min(L - 7, L * (sd < 0.5 ? 0.24 : 0.68) - 2.2)), wu = sd < 0.5 ? [0.6, 0.84] : [0.14, 0.4], dA = du + 2.25, dc = pick(Math.floor(sd * 40), [P.braun, P.zGruen, lin('#3c5a86'), P.koralleD, P.braunD]);
  if (main) {
    face(m, f, pp, du, 0.5, 4.5, 8.5, 0.3, (o, iu, iv, nu, nv) => { const hx = ax ? 2 : nu - 2;
      if (iu === 0 || iu === nu || iv === nv) { o.c = mulc(fr, iv === nv ? 1.05 : iu === nu ? 0.85 : 1); return; }
      if (iv === 0) { o.c = mulc(P.gold, 0.7); o.sp = 0.6; return; }
      const top = iv >= nv - 6 && iv <= nv - 2 && iu >= 2 && iu <= nu - 2;
      if (top) { if (iu === 2 || iu === nu - 2 || iv === nv - 6 || iv === nv - 2 || iu === Math.round(nu / 2)) { o.c = mulc(dc, 0.7); return; } o.c = mixc(P.glas, GLAS_O, 0.35); o.sp = 0.9; o.sh = 60; o.e = E(P.warm, 0.8); return; }
      let k = 0.94 + hash(iu, iv >> 2, 414) * 0.1; if (iv >= 2 && iv <= nv - 8 && iu >= 2 && iu <= nu - 2) k = iu === 2 || iv === nv - 8 ? 0.66 : iu === nu - 2 || iv === 2 ? 1.2 : 0.9;
      o.c = mulc(dc, k); o.sp = 0.1; if (iu === hx && (iv === nv - 8 || iv === nv - 9)) { o.c = P.gold; o.sp = 0.85; o.sh = 40; } });
    face(m, f, pp - 1, du - 0.5, 0, 5.5, 0.5, 0.45, (o, iu, iv, nu) => { o.c = mulc(P.stein, iv ? 1.12 : iu === 0 || iu === nu ? 0.75 : 0.88); });
    bmp(m, f, pp - 0.3, dA - 0.5, 9.5, ['.A.', 'LLL', 'LLL'], { A: P.anthr, L: { c: lin('#fff0c8'), e: E(P.warm, 2.4) } }, 0.5); if (ax) m.light(pl - 2.5, dA, 8, 26, P.warm, 0.55, 'lamp'); else m.light(dA, pl - 2.5, 8, 26, P.warm, 0.55, 'lamp');
  }
  const bd = m._band && hh >= m._band[0] + m._band[1] - 0.6 ? m._band : null;
  let k = 0; for (const fq of (main ? wu : [0.22, 0.5, 0.78])) { const u = a0 + L * fq - 2; k++; if (u < a0 + 1.5 || u + 4 > a0 + L - 1.5 || (main && u < du + 6 && u + 4 > du - 1.5)) continue; win(u, 3.5, 4, 4.5, k + (main ? 0 : 7)); }
  const uz = bd ? bd[0] + bd[1] + 1.5 : Math.min(hh - 7.5, 14); if (hh >= 20 && uz + 5.5 <= hh && uz >= 10) for (const fq of [0.2, 0.5, 0.8]) { const u = a0 + L * fq - 2; k++; if (u >= a0 + 1.5 && u + 4 <= a0 + L - 1.5) win(u, uz, 4, 4.5, k + (main ? 3 : 11)); }
  if (main && hh >= 12 && L >= 16) { const u = a0 + L * (sd < 0.5 ? 0.9 : 0.06), z = bd ? Math.min(8.4, bd[0] - 2.6) : hh >= 20 ? 9.5 : hh - 4.2; if (u + 3 < a0 + L - 0.5 && !(u < du + 5.5 && u + 3 > du - 1)) face(m, f, pp, u, z, 3, 2, 0.3, (o, iu, iv, nu, nv) => { const e = iu === 0 || iu === nu || iv === 0 || iv === nv; o.c = e ? mulc(P.blech, 1.1) : iv % 2 ? mulc(P.blechD, 0.6) : P.blech; o.sp = 0.4; }); }
  if (main && pl >= 3.2) { const u = du + (sd < 0.5 ? -3 : 7.6); if (u > 1.5 && u < (ax ? FB : FA) - 1.5) { if (ax) bin(m, pl - 2, u, sd < 0.3 ? P.zGruen : null); else bin(m, u, pl - 2, sd < 0.3 ? P.zGruen : null); } }
}
B2.back(old => (m, rc, ax, FA, FB, sd) => { if (m.K < 2) return old(m, rc, ax, FA, FB, sd); backWall(m, rc, ax, FA, FB, sd, 1); backWall(m, rc, ax ? 0 : 1, FA, FB, sd * 0.71 + 0.13, 0); });

// ====================== Supermarkt (mart1–4) ======================
for (let lv = 1; lv <= 4; lv++) wrap('mart' + lv, (m, v) => { if (m.K < 2) return;
  const x0 = 3, x1 = [0, 26, 33, 40, 45][lv], y0 = 3, y1 = [0, 15, 16, 17, 17][lv], wh = [0, 11, 12, 13, 15][lv], dx = x0 + 9, SH = lin('#e2dccb');
  // Schaufenster: Alu-Rahmen und Pfosten, rote Brüstung, Regale mit ordentlich aufgereihter Ware, Deckenlampen, Angebots-Plakate
  const ALU = lin('#aab4ba'), SETS = [[P.rot, P.weiss], [P.gelb, P.blau], [P.gruen, P.orange], [P.tuerkis, P.creme], [P.orange, P.weiss], [P.rosa, P.gruen]];
  face(m, 'y', y1 + 0.3, x0 + 1.4, 1.8, x1 - x0 - 2.8, wh - 5.8, 0.27, (o, iu, iv, nu, nv) => { const bay = Math.floor(iu / 10), ju = iu % 10, two = nv >= 16, top = two ? 10 : 6, G = nv - 1 - top;
    if (iv === 0 || iv === nv || ju === 0 || iu === nu) { o.c = mulc(ALU, iv === 0 ? 0.72 : iv === nv ? 1.12 : 1); o.sp = 0.5; return; }
    if (iv <= 2) { o.c = mulc(P.rot, iv === 2 ? 0.95 : 0.74); o.sp = 0.2; return; }
    if (iv <= top) { const k = (iv - 3) % 4, row = Math.floor((iv - 3) / 4); if (k === 3) { o.c = SH; o.e = E(P.warm, 0.3); return; }
      const set = SETS[(bay * 2 + row + lv) % SETS.length], c = set[Math.floor((ju - 1) / 2) % 2]; o.c = mulc(c, k === 2 ? 1.12 : k === 0 ? 0.8 : 1); o.e = E(c, 0.4); o.sp = 0.2; return; }
    glass(o, iu, iv, nv, P.warm, 0.85, 3); if (iv === nv - 1) { o.c = mulc(o.c, 0.6); if (ju === 3 || ju === 7) { o.c = lin('#fff4d0'); o.e = E(P.warm, 1.8); } }
    if (bay % 2 === 0 && bay !== 2 && ju >= 1 && ju <= 9 && nu - bay * 10 >= 10) { const yel = bay % 4 === 0, pc = yel ? P.gelb : P.weiss, tc = yel ? P.rot : P.gruen, pv = iv - (top + 1);
      if (G >= 6) { if (pv >= 0 && pv <= 6) { const rr = mrows(yel ? '99' : '49')[5 - pv] || '', on = pv >= 1 && pv <= 5 && ju >= 2 && rr[ju - 2] === '#'; o.c = on ? tc : pc; o.sp = 0.1; o.e = E(o.c, 0.45); } }
      else if (G >= 3 && pv >= 0 && pv <= 1 && ju >= 2 && ju <= 8) { o.c = pv === 0 ? pc : tc; o.sp = 0.1; o.e = E(o.c, 0.45); } } });
  // Einkaufswagen-Reihe: Drahtkörbe, rote Griffe, Rollen
  const nc = 2 + lv, cx0 = x0 + 15, cw = (nc - 1) * 1.3 + 1, cy = y1 + 3.2, mesh = lin('#7c868e');
  face(m, 'y', cy + 1.86, cx0, 0, cw, 3, 0.5, (o, iu, iv, nu) => { const k = iu % 3; if (iv === 0) { if (k !== 0) { o.skip = true; return; } o.c = P.schwarz; return; } if (iv === 1) { if (k !== 1) { o.skip = true; return; } o.c = mulc(P.chrom, 0.7); return; }
    if (iv === 6) { if (k === 2) { o.skip = true; return; } o.c = P.rot; return; } o.c = (k === 0 || iv === 5) ? P.chrom : (iv % 2 ? mesh : mulc(mesh, 0.75)); o.sp = 0.7; });
  face(m, 'x', cx0 + cw + 0.06, cy, 1, 1.8, 1.5, 0.5, (o, iu, iv, nu, nv) => { o.c = (iu === 0 || iu === nu || iv === nv) ? P.chrom : ((iu + iv) % 2 ? mesh : mulc(mesh, 0.72)); o.sp = 0.7; });
  topF(m, cx0, cy, cw, 1.8, 2.66, 0.5, (o, ix, iy, nx, ny) => { const k = ix % 3; o.c = (iy === ny - 1 && k !== 0) ? P.rot : (k === 0 || iy === 0 || iy === ny) ? P.chrom : mulc(mesh, (ix + iy) % 2 ? 0.8 : 0.62); o.sp = 0.6; });
  produceHD(m, x0 + 1, y1 + 2.6, 3.4, 2.6, 2, [P.rot, P.orange, P.gelb], 0); produceHD(m, x0 + 1.2, y1 + 5.6, 3.4, 2.6, 2, [P.gruen, P.gelb, P.laub2], 1);
  const cars = [0, 1, 2, 2, 3][lv]; for (let k = 0; k < cars; k++) carHD(m, 23.6 + k * 6.2 + 1.2, 24.6, [P.blau, P.senf, P.mint][k % 3]);
  acHD(m, x0 + 4, y0 + 3, x0 + 8, y0 + 6, wh + 1, wh + 2.8); if (lv >= 3) acHD(m, x1 - 9, y0 + 3, x1 - 4, y0 + 7, wh + 1, wh + 3);
  if (lv === 4) { face(m, 'y', 27.52, 42, 16, 4.8, 6, 0.5, (o, iu, iv, nu, nv) => { const e = iu === 0 || iu === nu || iv === 0 || iv === nv; o.c = e ? P.weiss : P.rot; o.e = E(e ? P.weiss : P.nRot, e ? 0.6 : 0.5); }); const WG = { '#': { c: P.weiss, e: E(P.weiss, 1) } }; bmp(m, 'y', 27.6, 42.75, 19.25, mrows('MA'), WG, 0.6); bmp(m, 'y', 27.6, 42.75, 16.5, mrows('RT'), WG, 0.6); }
});

// ====================== Polizei (pol1–4): Seitenfenster mit echten Rahmen, Garagentore, Streifenwagen ======================
for (let lv = 1; lv <= 4; lv++) wrap('pol' + lv, (m, v) => { if (m.K < 2) return;
  if (lv >= 3) { const F = lv, fh = 10.4, x1 = 45, y0 = 3, y1 = 20;
    for (let f = 0; f < F; f++) for (const wy of [y0 + 3, y0 + 10]) HD.win(m, 'x', x1 + 0.12, wy - 0.3, f * fh + 3.7, 4, 4, { fr: P.blau, bars: f ? 2 : 1, cell: f === 0 ? 1 : 0, sill: P.beton, lit: f ? (hash(f, wy, 431) < 0.6 ? 0.8 : 0.15) : 0.25, glow: P.kalt, hd: 0 });
    for (const gx of [25, 35]) face(m, 'y', y1 + 0.26, gx, 0, 8.4, 8.6, 0.27, (o, iu, iv, nu, nv) => { if (iu === 0 || iu === nu || iv === nv) { o.c = mulc(P.betonD, iv === nv ? 1.1 : 0.9); return; }
      const sec = iv % 4; let c = mulc(P.blech, sec === 0 ? 0.62 : sec === 3 ? 1.08 : 0.97); if (iu % 8 === 4 && sec) c = mulc(c, 0.93);
      if (iv >= 11 && iv <= 13 && iu % 4 !== 0 && iu > 1 && iu < nu - 1) { if (iv === 11 || iv === 13) c = mulc(P.blechD, 0.8); else { o.c = P.glasT; o.sp = 0.9; o.e = E(P.kalt, 0.4); return; } }
      if (iv === 1) c = mulc(P.schwarz, 1.6); if (iv === 5 && Math.abs(iu - nu / 2) <= 1) c = P.schwarz; o.c = c; o.sp = 0.4; }); }
  const nc = [1, 2, 2, 3][lv - 1]; for (let k = 0; k < nc; k++) { carHD(m, 32.4 + (lv === 1 ? 6.4 : k * 6.4), 24.4, P.weiss, P.zGruen); if (lv === 1) break; }
});

// ====================== Wohnhaus (haus1–5): Wäsche an der Leine wieder kräftig ======================
for (let lv = 1; lv <= 5; lv++) wrap('haus' + lv, (m, v) => { if (m.K < 2) return;
  const col = v & 3, g = [(v >> 2) & 15, (v >> 6) & 15, (v >> 10) & 15], dx = m.door ? m.door[0] * 16 : 19.4, FRy = lv === 4 ? 24.6 : 20.4;
  if (g[0] === 1) laundryHD(m, 2.6, 20.6, dx - 3.4, 29.8, col + 2);
  if (g[1] === 1) laundryHD(m, dx + 3.6 + (lv === 1 ? 0 : 1.6), FRy, 30, 29.8, col + 4);
  if (g[2] === 1 && lv < 5) laundryHD(m, 2.2, 7, lv >= 3 ? 6.4 : 8.4, 18, col + 5);
  if (lv === 2) { const x = 28.4, z = 7.4, cl = [P.weiss, P.rot, P.himmel, P.gelb, P.rosa]; let k = 0;   // Leine neben dem Haus: gestreifte Tücher mit Klammern
    for (let y = 5.5 + 1; y + 1.6 < 15.5; y += 2.2, k++) { const c = cl[k % 5], hgt = 2.2 + (k % 2) * 0.8, c2 = c === P.weiss ? P.blau : P.weiss;
      face(m, 'x', x + 0.2, y, z - hgt, 1.6, hgt + 0.5, 0.4, (o, iu, iv, nu, nv) => { if (iv === nv) { if (iu !== 0 && iu !== nu) { o.skip = true; return; } o.c = P.braunD; return; } o.c = (iv === 1 || (k % 2 && iv === nv - 2)) ? c2 : mulc(c, iu === nu ? 0.85 : 1.05); if (iv === 0 && iu % 2) o.skip = true; }); } }
});
// ====================== Baumarkt (diy, diy2–4) ======================
if (K.schild) K.schild.aus.add('diy');   // SCHILD: das HD-Dachschild hat hier seine eigene Rückseite (unten), die Grund-Datei legt keine zweite an
wrap('diy', (m, v) => { if (m.K < 2) return; const x0 = 3, x1 = 31, y0 = 3, y1 = 20, wh = 15, oc = P.orange;
  // Eingang: zwei Schiebetüren zwischen festen Scheiben, Farbeimer und Plakat in der Auslage
  face(m, 'y', y1 + 0.3, 13, 0, 10, 9, 0.27, (o, iu, iv, nu, nv) => { const side = iu < 5 || iu > 15;
    if (iu === 0 || iu === nu || iv === nv || iv === nv - 4 || iu === 5 || iu === 15 || iu === 10) { o.c = mulc(P.anthr, iv === nv ? 1.3 : iu === 10 ? 0.7 : 1); o.sp = 0.4; return; }
    if (iv === 0) { o.c = mulc(P.anthr, 0.7); return; }
    glass(o, iu, iv, nv, P.warm, 0.85, 5);
    if (side && iv <= 5) { const k = iu < 5 ? iu - 1 : iu - 16, c = [P.rot, P.weiss, P.blau, P.gelb][(k + (iv > 3 ? 1 : 0)) % 4]; if (iv === 1 || iv === 2 || (iv >= 3 && iv <= 4 && k >= 1 && k <= 2)) { o.c = mulc(c, iv % 2 ? 1 : 1.15); o.e = E(c, 0.4); o.sp = 0.2; } }
    if (side && iv >= 8 && iv <= 12) { const k = iu < 5 ? iu - 1 : iu - 16, r = mrows('%')[12 - iv]; o.c = iu < 5 ? P.gelb : P.weiss; o.e = E(o.c, 0.45); o.sp = 0.1; if ((iv === 9 || iv === 11) && k >= 1 && k <= 2) o.c = iu < 5 ? P.rot : oc; }
    if (!side && iv > nv - 4) { o.c = mulc(oc, 0.95); o.e = E(oc, 0.5); if (iv === nv - 2 && iu % 2 === 0 && iu > 6 && iu < 14) o.c = P.weiss; }
    if (!side && (iu === 9 || iu === 11) && iv >= 6 && iv <= 9) { o.c = P.chrom; o.sp = 0.9; o.e = null; } });
  // Werkzeugtafel statt des groben Hammers: Lochwand mit Hammer, Säge und Wasserwaage
  bmp(m, 'y', y1 + 0.42, 24.75, 2.25, ['BBBBBBBBBB', 'B........B', 'B.HHH..S.B', 'B.HHH..S.B', 'B..W..SS.B', 'B..W..SS.B', 'B..W.SSS.B', 'B..W.SSS.B', 'B..W..r..B', 'B.....r..B', 'B........B', 'B.YYYgYY.B', 'B........B', 'BBBBBBBBBB'],
    { B: P.braunD, '.': P.cremeD, H: P.blechD, W: P.holzM, S: { c: P.chrom, sp: 0.7 }, r: P.rot, Y: P.gelb, g: P.gruen }, 0.6);
  // Säcke im Gartencenter: bedruckt, mit Naht
  for (let k = 0; k < 3; k++) topF(m, 42.4, 14.4 + k * 1.5, 3, 1.2, 1.26 + k * 0.1, 0.3, (o, ix, iy, nx, ny) => { o.c = ix === 0 || ix === nx ? mulc(P.creme, 0.7) : (ix >= 2 && ix <= 4) ? [P.gruen, P.rot, P.blau][k] : mulc(P.creme, iy === 0 ? 0.85 : 1); });
  carHD(m, 5.5, 24.6, P.blau); carHD(m, 18.4, 24.6, P.senf);
  for (const px of [x0 + 6, x1 - 6]) acHD(m, px - 1.2, y0 + 5, px + 1.2, y0 + 7.4, wh + 1, wh + 2.6);
  bandHD(m, 'y', y1, x0, x1, P.weiss); bandHD(m, 'x', x1, y0, y1, P.weiss);
  // Dachschild auch von hinten lesbar (Drehung 1/2)
  if (!m.rec && (m.rot === 1 || m.rot === 2)) { face(m, 'Y', y1 - 1.3, 5, wh + 1, 24, 14.4, 0.6, (o, iu, iv, nu, nv) => { const e = iu <= 1 || iu >= nu - 1 || iv <= 1 || iv >= nv - 1; o.c = e ? P.weiss : oc; o.e = E(o.c, 0.35); });
    const WG = { '#': { c: P.weiss, e: E(P.weiss, 0.9) } }; bmp(m, 'Y', y1 - 1.4, 17 - 4.5, wh + 9, brows('DIY'), WG, 0.7); bmp(m, 'Y', y1 - 1.4, 17 - 9.5, wh + 2.6, brows('STORE'), WG, 0.7); }
});

// ====================== Möbelhaus (furn1–4) ======================
const ROOM = [['.......', '.......', '.SSSSS.', 'SSsssSS', 'SSSSSSS', 'SSSSSSS', '.d...d.'], ['..LLL..', '.LLLLL.', '...p...', '...p...', '...p...', '...p...', '..ppp..'], ['.WWWWW.', '.WwWwW.', '.WwWwW.', '.WkWkW.', '.WwWwW.', '.WwWwW.', '.WWWWW.'], ['.....g.', '....ggg', 'AA...g.', 'AAaa.g.', 'AAAA.t.', 'AAAA.t.', 'd..d...']];
function sofaHD(m, x, y, c) {
  face(m, 'y', y + 2.46, x, 0, 5, 1.8, 0.4, (o, iu, iv, nu, nv) => { if (iv === 0) { if (iu !== 0 && iu !== nu) { o.skip = true; return; } o.c = P.braunD; return; } const arm = iu <= 1 || iu >= nu - 1; o.c = mulc(c, arm ? (iv === nv ? 1.2 : 0.95) : iv === nv ? 1.15 : iu === 5 ? 0.62 : iv === 1 ? 0.78 : 0.92); });
  face(m, 'x', x + 5.06, y, 0, 2.4, 1.8, 0.4, (o, iu, iv, nu, nv) => { if (iv === 0) { if (iu !== 0 && iu !== nu) { o.skip = true; return; } o.c = P.braunD; return; } o.c = mulc(c, iv === nv ? 1.05 : 0.72); });
  topF(m, x, y + 0.8, 5, 1.6, 1.86, 0.4, (o, ix, iy, nx, ny) => { const arm = ix <= 1 || ix >= nx - 1; o.c = mulc(c, arm ? 1.22 : ix === 5 ? 0.66 : iy === ny ? 1.16 : 1.04); });
  face(m, 'y', y + 0.86, x, 1.8, 5, 1.8, 0.4, (o, iu, iv, nu, nv) => { const arm = iu <= 1 || iu >= nu - 1; if (arm && iv > 1) { o.skip = true; return; } o.c = mulc(c, iv === nv ? 1.2 : iu === 5 ? 0.6 : (iv === 2 && (iu === 3 || iu === 7)) ? 0.6 : 0.86); });
}
for (let lv = 1; lv <= 4; lv++) wrap('furn' + lv, (m, v) => { if (m.K < 2) return; const y1 = 17, g0 = 15, g1 = [0, 28, 36, 42, 42][lv], cols = [P.rot, P.tuerkis, P.braun, P.senf, P.rosa], WALLP = lin('#ead9b0');
  // Schaufenster: je Feld eine kleine Wohnszene (Sofa, Stehlampe, Schrank, Sessel mit Zimmerpflanze) vor warmer Tapete
  face(m, 'y', y1 + 0.3, g0, 2.4, g1 - g0, 6, 0.27, (o, iu, iv, nu, nv) => { const bay = Math.floor(iu / 8), ju = iu % 8;
    if (iv === 0 || iv === nv || ju === 0 || iu === nu) { o.c = mulc(P.weiss, iv === 0 ? 0.8 : iv === nv ? 1.05 : 0.97); o.sp = 0.2; return; }
    if (nu - bay * 8 < 8) { glass(o, iu, iv, nv, P.warm, 0.8, 2); return; }
    if (iv === nv - 1) { o.c = mulc(WALLP, 0.6); o.e = E(P.warm, 0.3); if (ju === 4) { o.c = lin('#fff4d0'); o.e = E(P.warm, 1.9); } return; }
    if (iv === 1) { o.c = lin('#8c6a44'); o.e = E(P.warm, 0.2); return; }
    o.c = mulc(WALLP, (iu + iv) % 7 === 0 ? 1.08 : iv > 8 ? 0.92 : 1); o.e = E(P.warm, 0.55); o.sp = 0.5; o.sh = 50;
    const R = ROOM[(bay + lv) % 4], ch = iv >= 2 && iv <= 8 ? R[8 - iv][ju - 1] : '.', c = cols[(bay * 2 + lv) % 5], c2 = cols[(bay * 2 + lv + 2) % 5];
    const col = ch === 'S' ? c : ch === 's' ? mulc(c, 1.3) : ch === 'd' ? P.braunD : ch === 'L' ? lin('#ffe9a8') : ch === 'p' ? P.gold : ch === 'W' ? P.braun : ch === 'w' ? P.holzM : ch === 'k' ? P.gold : ch === 'A' ? c2 : ch === 'a' ? mulc(c2, 1.3) : ch === 'g' ? P.laub2 : ch === 't' ? TERRA : null;
    if (col) { o.c = col; o.sp = 0.15; o.e = ch === 'L' ? E(P.warm, 1.6) : E(col, 0.35); } });
  sofaHD(m, 16, 20.4, P.rot); if (lv >= 2) sofaHD(m, 23, 20.8, P.tuerkis);
  if (lv >= 3) topF(m, 31, 20.4, 3, 2.6, 3.46, 0.3, (o, ix, iy, nx, ny) => { o.c = ix === 0 || iy === 0 || ix === nx || iy === ny ? mulc(P.braun, 0.8) : mulc(P.holzH, ix % 2 ? 1.05 : 0.93); if (ix >= 2 && ix <= 3 && iy >= 2 && iy <= 3) o.c = (ix + iy) % 2 ? P.weiss : P.rot; });
  carHD(m, 38, 24.2, P.blau);
});

// ====================== Hofladen / Landmaschinen (farmshop, farmshop2–4) ======================
wrap('farmshop', (m, v) => { if (m.K < 2) return; const c1 = pick(v, [P.gruen, P.rot, P.blau, P.orange]), c2 = pick(v, [P.rot, P.blau, P.gruen, P.gruen]), x0 = 4, x1 = 34, y0 = 3, y1 = 14, wh = 14;
  // Dachschild: Traktor sauber gezeichnet (Kabine mit Glas, Haube mit Kühlergrill, Auspuff, Räder mit gelben Felgen), Ackerfurche darunter
  face(m, 'y', 8.52, 8.5, wh + 4, 21, 11, 0.6, (o, iu, iv, nu, nv) => { o.c = P.weiss; o.e = E(P.warm, 0.5); const x = iu - 3, y = iv - 2; let c = null;
    const d1 = Math.hypot(x - 10, y - 6), d2 = Math.hypot(x - 29, y - 3.5);
    if (y >= 13 && y <= 19 && x >= 5 && x <= 15) c = (y === 19 || x === 5 || x === 15 || x === 10) ? c1 : (y >= 14 && y <= 18) ? mixc(P.himmel, P.weiss, (x + y) % 3 ? 0.2 : 0.6) : c1;
    if (y === 20 && x >= 4 && x <= 16) c = mulc(c1, 0.8);
    if (y >= 7 && y <= 12 && x >= 5 && x <= 33) c = y === 12 ? mulc(c1, 1.18) : y === 7 ? mulc(c1, 0.75) : c1;
    if (y >= 8 && y <= 11 && x >= 32 && x <= 33) c = y % 2 ? P.schwarz : P.blechD;
    if (y === 10 && x >= 18 && x <= 28) c = P.gelb;
    if (x === 26 && y >= 13 && y <= 17) c = P.schwarz; if (x === 27 && y === 17) c = P.schwarz;
    if (x >= 34 && x <= 34 && y >= 9 && y <= 10) c = P.gelb;
    if (d1 < 7.2) c = d1 < 1.2 ? P.schwarz : d1 < 3.6 ? P.gelb : (d1 > 5.2 && (Math.round(Math.atan2(y - 6, x - 10) * 5) % 2)) ? mulc(TYRE, 1.9) : TYRE;
    if (d2 < 4.2) c = d2 < 0.8 ? P.schwarz : d2 < 2 ? P.gelb : TYRE;
    if (y <= -1 && y >= -2 && iu > 1 && iu < nu - 1) c = (iu + (y === -1 ? 0 : 2)) % 4 < 2 ? P.erde2 : null;
    if (c) { o.c = c; o.e = c === P.gelb ? E(P.gelb, 0.6) : c === c1 ? E(c1, 0.4) : null; } });
  bandHD(m, 'y', y1, x0, x1, c1); bandHD(m, 'x', x1, y0, y1, c1);
});

// ====================== Bungalow (bungalow, bungalow2–4) ======================
wrap('bungalow', (m, v) => { if (m.K < 2) return; const fc = pick(v, [P.braun, P.braunD, P.anthr, P.zBraun]), dc = pick(v, [P.orange, P.tuerkisD, P.koralleD, P.senf]);
  // Glasbausteine neben der Tür: einzelne Steine mit Fuge und Lichtpunkt
  face(m, 'x', 15.3, 25.8, 2, 1.6, 9, 0.3, (o, iu, iv, nu, nv) => { const k = iv % 3; if (k === 0 || iu === 0 || iu === nu) { o.c = lin('#7f9c9c'); o.sp = 0.3; return; } o.c = (k === 2 && iu === 1) ? lin('#e4f6f2') : lin('#b4d8d4'); o.sp = 0.8; o.sh = 50; o.e = E(P.warm, k === 2 ? 0.6 : 0.4); });
  // Wandlampe und Hausnummer an der Tür
  bmp(m, 'x', 15.32, 19.4, 7.5, ['A', 'L', 'L'], { A: P.anthr, L: { c: lin('#fff0c8'), e: E(P.warm, 2.2) } }, 0.5);
  // Sonnenschirm: Bahnen mit Naht und Zacken-Volant; Hocker mit Polster
  parasolHD(m, 24, 25.5, 5.6, 9.6, 2.8, dc, P.weiss, 8);
  for (const [x, y] of [[20.4, 25.5], [27.4, 26.5]]) topF(m, x - 0.9, y - 0.9, 1.8, 1.8, 2.66, 0.3, (o, ix, iy, nx, ny) => { o.c = ix === 0 || iy === 0 || ix === nx || iy === ny ? mulc(dc, 0.8) : mulc(dc, 1.25); });
  bandHD(m, 'x', 29, 4, 19, fc); bandHD(m, 'y', 19, 15, 29, fc); bandHD(m, 'x', 15, 19, 28, fc); bandHD(m, 'y', 28, 3, 15, fc);
});

// ====================== Sportgelände, BMX-Bahn: Tribünen mit einzelnen Sitzen, Tornetze ======================
function seatsHD(m, x0, x1, ya, z, c) { topF(m, x0, ya, x1 - x0, 2, z + 0.06, 0.3, (o, ix, iy, nx, ny) => { if (iy > 2) { o.c = mulc(P.beton, iy === ny ? 1.1 : 0.96); return; } const k = ix % 3; if (k === 2 || ix === 0 || ix === nx) { o.c = mulc(P.betonD, 0.9); return; } o.c = mulc(c, iy === 0 ? 1.25 : iy === 2 ? 0.8 : 1); o.sp = 0.3; });
  face(m, 'y', ya + 2.06, x0, z - 1.8, x1 - x0, 1.8, 0.3, (o, iu, iv, nu, nv) => { if (iv < 0) { o.skip = true; return; } o.c = mulc(P.betonD, iv === nv ? 1.2 : (iu % 12 === 0) ? 0.78 : 0.95); }); }
for (let lv = 1; lv <= 4; lv++) wrap(lv > 1 ? 'sportsground' + lv : 'sportsground', (m, v) => { if (m.K < 2) return; const px0 = 3, px1 = 45, cyp = 31.5, tc = pick(v, [P.rot, P.blau, P.gruen, P.orange]), NG = lin('#2f6a26');
  for (const [gx, s] of [[px0, -1], [px1, 1]]) face(m, 'x', gx + s * 1.1 + 0.06, cyp - 3.2, 0.5, 6.4, 3.1, 0.2, (o, iu, iv, nu, nv) => { const th = (iu + iv) % 3 === 0 || (iu - iv + 30) % 3 === 0 || iv === nv || iu === 0 || iu === nu; o.c = th ? P.weiss : NG; if (!th) o.sp = 0; });
  if (lv >= 3) { const sx0 = 3, sx1 = lv === 4 ? 20.4 : 17, n = lv === 4 ? 5 : 4; for (let k = 0; k < n; k++) seatsHD(m, sx0, sx1, 13.4 - (k + 1) * 2, (k + 1) * 1.8, k % 2 ? tc : P.weiss); }
});
for (let lv = 1; lv <= 4; lv++) wrap(lv > 1 ? 'bmx' + lv : 'bmx', (m, v) => { if (m.K < 2) return; const tc = pick(v, [P.rot, P.gelb, P.blau, P.orange]);
  if (lv >= 3) { const n = lv === 4 ? 4 : 3; for (let k = 0; k < n; k++) topF(m, 2, 13.6 - k * 2, 12.6, 2, (k + 1) * 1.7 + 0.06, 0.3, (o, ix, iy, nx, ny) => { if (iy > 2) { o.c = mulc(P.holzH, iy === ny ? 1.1 : ix % 6 === 0 ? 0.8 : 0.96); return; } const q = ix % 3; if (q === 2 || ix === 0 || ix === nx) { o.c = mulc(P.holzM, 0.8); return; } o.c = mulc(k % 2 ? tc : P.weiss, iy === 0 ? 1.2 : iy === 2 ? 0.8 : 1); }); }
  if (lv >= 2) { const top = lv >= 3 ? 8 : 6.4;   // Startgatter: schmale Warnstreifen, Startnummern
    face(m, 'y', 8.26, 18, top, 12, 1.6, 0.35, (o, iu, iv, nu, nv) => { o.c = iv === 0 || iv === nv ? P.anthr : ((iu + iv) >> 1) % 2 ? tc : P.weiss; o.sp = 0.3; }); }
  if (lv === 4) { face(m, 'y', 45.06, 16, 9.4, 16, 3.2, 0.35, (o, iu, iv, nu, nv) => { const mid = iu >= 6 && iu <= nu - 6; if (!mid) { o.c = ((iu >> 1) + (iv >> 1)) % 2 ? P.schwarz : P.weiss; return; } o.c = P.weiss; if (iu === 6 || iu === nu - 6) o.c = P.schwarz; });
    bmp(m, 'y', 45.12, 16 + 3.75, 9.9, mrows('FINISH'), { '#': P.schwarz }, 0.45); }
});

// ====================== Skatepark ======================
for (let lv = 1; lv <= 4; lv++) wrap(lv > 1 ? 'skatepark' + lv : 'skatepark', (m, v) => { if (m.K < 2) return; const wy = 4;
  // Sticker und Tags an den freien Mauer-Enden, gesprühter Stern und Pfeil auf dem Beton
  const TAG = { '#': P.schwarz, P: P.nPink, C: P.nCyan, G: P.nGelb, W: P.weiss };
  bmp(m, 'y', wy + 0.12, 2.25, 6.5, ['.PPP.', 'P###P', 'P#P#P', 'P###P', '.PPP.', '..P..', '..P..'], TAG, 0.3); bmp(m, 'y', wy + 0.12, 2.5, 2, ['G.G', 'GGG', '.G.', 'GGG', 'G.G'], TAG, 0.3);
  bmp(m, 'y', wy + 0.12, 42.75, 7, mrows('SK8').map(r => r.replace(/#/g, 'C')), TAG, 0.3); bmp(m, 'y', wy + 0.12, 43, 3, ['W###W', '#WWW#', '#W#W#', '#WWW#', 'W###W'], TAG, 0.3);
  const target = (cx, cy, r) => topF(m, cx - r, cy - r, 2 * r, 2 * r, 0.36, 0.25, (o, ix, iy, nx, ny) => { const d = Math.hypot(ix - nx / 2, iy - ny / 2) / 2; if (d > r + 0.1) { o.skip = true; return; } const c = d < r * 0.22 ? P.nPink : d < r * 0.45 ? null : d < r * 0.68 ? P.nCyan : d < r * 0.86 ? null : P.weiss; if (!c) { o.skip = true; return; } o.c = mixc(c, P.beton, 0.25); });
  target(38.5, 41, 3.2); if (lv >= 2) target(7.5, 42.5, 2.4);
  // Ghettoblaster (ab 2): Lautsprecher mit Membran, Kassettenfach, Regler
  if (lv >= 2) face(m, 'y', 10.26, 39, 0, 3.4, 2.2, 0.4, (o, iu, iv, nu, nv) => { o.c = iv === nv || iv === 0 ? mulc(P.blech, 1.15) : P.blechD; o.sp = 0.5; for (const c of [1.5, 5.5]) { const d = Math.hypot(iu - c, iv - 1.8); if (d < 1.6) o.c = d < 0.6 ? P.chrom : P.schwarz; } if (iv === 3 && iu >= 3 && iu <= 4) { o.c = P.nRot; o.e = E(P.nRot, 0.9); } if (iv === 1 && iu >= 3 && iu <= 4) o.c = P.schwarz; });
});

// ====================== Freibad: Schild „LAKE LIDO“ (klares, rundes O – in beiden Maßstäben), Glitzern im Wasser ======================
const L5 = { L: ['#  ', '#  ', '#  ', '#  ', '###'], A: ['###', '# #', '###', '# #', '# #'], K: ['# #', '# #', '## ', '# #', '# #'], E: ['###', '#  ', '## ', '#  ', '###'], I: ['#', '#', '#', '#', '#'], D: ['## ', '# #', '# #', '# #', '## '], O: [' ## ', '#  #', '#  #', '#  #', ' ## '], ' ': [' ', ' ', ' ', ' ', ' '] };
const SP6 = ['  ', '  ', '  ', '  ', '  ', '  ', '  ', '  ', '  ', '  '];
function lidoSign(m, lv, v, pool) { const ac = pick(v, [P.tuerkis, P.koralle, P.blau, P.gelb]), y = pool ? 12 : 8, x0 = 7, W = 35, z = 12, Hh = 8, bg = lv >= 3 ? lin('#12283a') : P.weiss, fg = lv >= 3 ? P.nCyan : P.blau, glow = lv >= 3 ? 1.9 : lv === 2 ? 0.5 : 0, hd = m.K > 1, back = !m.rec && (m.rot === 1 || m.rot === 2), yb = y - 1.2;
  const pt = (X, Yp, Z, ny, c, e, bias) => { const o = m.reset(); o.c = c; o.e = e; o.bias = bias; o.sp = 0.1; o.fine = hd; o.noH = true; m.put(X, Yp, Z, 0, ny, 0); };
  for (let X = x0 + 1; X <= x0 + W - 1 + 1e-6; X += 0.5) for (let Z = z + 1; Z <= z + Hh - 1 + 1e-6; Z += 0.5) { pt(X, y, Z, 1, bg, glow ? E(bg, glow * 0.3) : null, 2); if (back) pt(X, yb, Z, -1, bg, glow ? E(bg, glow * 0.3) : null, 2); }
  const e = glow ? E(fg, glow) : null;
  if (!hd) { let c0 = 0; const s = 'LAKE LIDO', tot = [...s].reduce((a, ch) => a + L5[ch][0].length + 1, -1); for (const ch of s) { const g = L5[ch], w = g[0].length, mid = c0 + Math.floor((w - 1) / 2); for (let r = 0; r < 5; r++) for (let c = 0; c < w; c++) { if (g[4 - r][c] !== '#') continue; const cc = c0 + c; pt(x0 + 2 + cc, y, z + 2 + r + (m.rot === 3 ? -1 : 1) * (cc - mid) / 2, 1, fg, e, 3.7); if (back) { const cb = tot - 1 - cc; pt(x0 + 2 + cb, yb, z + 2 + r + (m.rot === 1 ? 1 : -1) * (cb - (tot - 1 - mid)) / 2, -1, fg, e, 3.7); } } c0 += w + 1; } return; }
  const R = Array(10).fill(''); [...'LAKE LIDO'].forEach((ch, k) => { const g = ch === 'O' ? O8 : ch === ' ' ? SP6 : HD.FONT6[ch]; for (let i = 0; i < 10; i++) R[i] += (k ? '  ' : '') + g[i]; }); const Wd = R[0].length, a0 = x0 + 1.5 + Math.floor((66 - Wd) / 2) * 0.5;
  for (let r = 0; r < 10; r++) for (let c = 0; c < Wd; c++) { if (R[9 - r][c] === '#') { const X = a0 + c * 0.5; pt(X, y, z + 2 + r * 0.5 + (((X + y) % 1) + 1) % 1 / 2, 1, fg, e, 2.6); }
    if (back && R[9 - r][Wd - 1 - c] === '#') { const X = a0 + c * 0.5, fr = (((m.rot === 1 ? X - yb : -X - yb) % 1) + 1) % 1; pt(X, yb, z + 2 + r * 0.5 + fr / 2, -1, fg, e, 2.6); } }
}
for (let lv = 1; lv <= 4; lv++) wrap(lv > 1 ? 'lido' + lv : 'lido', (m, v) => { const pool = lv >= 2; lidoSign(m, lv, v, pool); if (m.K < 2) return;
  const acL = pick(v, [P.tuerkis, P.koralle, P.blau, P.gelb]); if (pool) parasolHD(m, 44, 37.6, 4, 8.4, 2.2, acL, P.weiss, 8); else parasolHD(m, 39.6, 22, 4, 8.4, 2.2, acL, P.weiss, 8);
  if (pool) { const px0 = 5, px1 = 37, py0 = 22, py1 = 41;   // Glitzern und kleine Wellen im Becken (Bahnleinen bleiben frei)
    topF(m, px0 + 1, py0 + 1, px1 - px0 - 2, py1 - py0 - 2, 0.62, 0.15, (o, ix, iy) => { const X = px0 + 1 + ix * 0.5, Y = py0 + 1 + iy * 0.5, ln = (Y - py0 - 1) % 4.25, h = hash(ix, iy, 5201); if ((ln > 3.6 || Math.abs(ln - 2) < 0.4) && X < px1 - 9) { o.skip = true; return; }
      if (h > 0.992) { o.c = P.weiss; o.e = E(P.weiss, 0.7); o.sp = 1; o.sh = 80; return; } if (((ix + iy * 5) % 23) < 3 && hash(ix >> 2, iy, 5202) > 0.45) { o.c = lin('#b6ecf4'); o.sp = 0.9; o.sh = 60; o.e = E(P.nCyan, lv === 4 ? 0.5 : 0.12); return; } o.skip = true; });
    // Startblöcke: Bahn-Nummern
    for (let k = 0; k < 4; k++) bmp(m, 'x', px0 + 0.06, py0 + 2 + k * 4.25 + 0.25, 0.25, MF['' + (4 - k)].slice(1, 4), { '#': P.blau }, 0.4); }
});

// ====================== Marktplatz: Marktstände mit echter Ware, Uhr auf der Säule ======================
// Zifferblatt: f 'y' oder 'Y', Mitte (ca, cz), Halbmesser r in feinen Punkten, Zeit h:mm
function clockHD(m, f, pl, ca, cz, r, hh, mm, rim, glowK) { const am = mm / 60 * Math.PI * 2, ah = ((hh % 12) + mm / 60) / 12 * Math.PI * 2, seg = (x, y, an, L) => { const dx = Math.sin(an), dy = Math.cos(an), t = Math.max(0, Math.min(L, x * dx + y * dy)); return Math.hypot(x - dx * t, y - dy * t) < 0.56; };
  face(m, f, pl, ca - r / 2, cz - r / 2, r, r, 0.6, (o, iu, iv) => { const x = iu - r, y = iv - r, d = Math.hypot(x, y); if (d > r + 0.35) { o.skip = true; return; } if (d > r - 0.75) { o.c = rim; o.sp = 0.7; o.sh = 40; return; }
    o.c = lin('#f4ecd4'); o.e = E(P.warm, glowK); o.sp = 0.2;
    if (seg(x, y, am, r - 1.4) || seg(x, y, ah, r * 0.5) || d < 0.6) { o.c = P.schwarz; o.e = null; return; }
    if (d > r - 2.2 && ((Math.abs(x) < 0.5) || (Math.abs(y) < 0.5))) { o.c = mulc(P.braunD, 0.9); o.e = null; } }); }
function stallHD(m, x0, y0, x1, y1, fill, sd, bread) { const bx = x0 + 1, by = y0 + 1.4, w = x1 - x0 - 2, d = y1 - y0 - 3;
  face(m, 'y', by + d + 0.06, bx, 0, w, 3, 0.3, (o, iu, iv, nu, nv) => { o.c = mulc(P.holzH, iu === 0 || iu === nu ? 0.6 : iv === nv ? 1.15 : iv % 3 === 0 ? 0.68 : 1); if (iv >= 2 && iv <= 4 && iu >= nu / 2 - 3 && iu <= nu / 2 + 3) { o.c = iv === 3 && iu % 2 ? P.schwarz : P.weiss; } });
  topF(m, bx, by, w, d, 3.06, 0.3, (o, ix, iy, nx, ny) => { if (ix === 0 || iy === 0 || ix === nx || iy === ny) { o.c = mulc(P.holzH, 0.8); return; } const box = Math.floor((ix - 1) / 6), jx = (ix - 1) % 6; if (jx === 5) { o.c = mulc(P.holzM, 0.75); return; }
    const c = fill[(box + sd) % fill.length]; if (bread) { const q = (jx + (iy % 3 === 0 ? 1 : 0)); o.c = iy % 3 === 2 ? mulc(P.braunD, 1.1) : mulc(c, q % 2 ? 1.15 : 0.92); } else { const k = (jx % 2) + (iy % 2) * 2; o.c = mulc(c, k === 0 ? 1.25 : k === 3 ? 0.7 : 1); } o.sp = 0.25; }); }
for (let lv = 1; lv <= 4; lv++) wrap(lv > 1 ? 'square' + lv : 'square', (m, v) => { if (m.K < 2) return; if (lv >= 2 && self.NAT73 && K.hd.ruhe && !m.rec) NAT73.platzbrunnen(m, lv); /* 73-NATUR */
  if (lv >= 3) { stallHD(m, 4, 7, 15, 13, [P.rot, P.gelb, P.gruen, P.orange], 0, 0); stallHD(m, 33, 7, 44, 13, [P.brot, P.creme, P.gelb, P.brotD], 1, 1);
    for (const f of ['y', 'Y']) clockHD(m, f, f === 'y' ? 33.86 : 31.9, 38, 14, 4, 10, 10, P.gold, 0.8); }
});

// ====================== Alter Bahnsteig: Bahnhofsuhr steht immer auf 21:40 (beidseitig), Emaille-Schild „FOGWICK“ ======================
for (const id of ['bahnsteig', 'bahnsteig1', 'bahnsteig2', 'bahnsteig3', 'bahnsteig4']) { const lv = +id.slice(9) || 1; wrap(id, (m, v) => {
  const roofX0 = lv >= 3 ? 2 : lv >= 2 ? 6 : 10, roofX1 = lv >= 2 ? 30 : 23, rz = lv >= 2 ? 15 : 13, cx = (roofX0 + roofX1) / 2 + 2, cz = rz - 3.4;
  if (m.K < 2) return;
  for (const f of ['y', 'Y']) clockHD(m, f, f === 'y' ? 13.62 : 11.9, cx, cz, 5, 21, 40, lin('#c8a046'), 0.45);
  const hin = lv >= 4 && K.schild && K.schild.hinten ? K.schild.hinten(m, 'y', 14.2, 0.5, 15, 4.75, 4.5) : null;   // SCHILD: von hinten verdecken Dach und Rückwand das Schild → die Rückseite hängt an der hinteren Dachkante
  if (lv >= 4) for (const f of ['y', 'Y']) { const pl = f === 'y' ? 14.2 : hin ? hin.p - 0.1 : 12.8;   // Ortsschild: weiße Emaille, blauer Rand, blaue Schrift – hängt vor den Pfosten
    face(m, f, pl, 0.5, 4.75, 15, 4.5, 0.5, (o, iu, iv, nu, nv) => { const e = iu === 0 || iu === nu || iv === 0 || iv === nv; o.c = e ? P.blau : P.weiss; o.sp = 0.5; o.sh = 40; o.e = E(o.c, 0.22); if (!e && (iu === 1 || iu === nu - 1) && (iv === 1 || iv === nv - 1)) o.c = P.blechD; });
    bmp(m, f, pl + (f === 'y' ? 0.06 : -0.06), 0.5 + 1.5, 5.75, mrows('FOGWICK'), { '#': lin('#1c3c80') }, 0.6); }
}); }

// Alle übrigen Modelle: nur der Rundungs-Schutz und – bei aufstockbaren Gebäuden – die Marke für das Fensterband auf der Rückseite (sonst unverändert)
for (const id of K.ids()) if (!WRAPPED.has(id)) wrap(id, () => {});
})();
