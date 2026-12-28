// K3-P3 – Fogwick, Grafik Kapitel 3, Teil B: Stadtbus-Halt + Stadtbus, Wilmas Linde, Wegweiser, Lastendreirad, Ostband (Brombeeren, altes Gleis,
// Viadukt, Meilenstein), Zug (Lok + Wagen) und Signalarm. Werkzeug: window.WART.K2 + window.WART.K3 (js/art-k3.js). Normal und HD, alle Drehungen.
//
// id                 Größe  Varianten (v)                                         Schild
// stadtbus1..4       1×1    –  (1 Halt, 2 + Bank, 3 + Dach, 4 + Uhr; stadtbus = 1)  CITY / BUS
// k3_bus             2×1    v & 1 = Licht an (Fahrzeug, Länge entlang X)          –
// k3_linde           1×1    0 kahl, 1 grün, 2 blühend                             –
// k3_wegweiser       1×1    v & 1 = verdreht (mit Kreidestrichen, Stativlöchern, Pflock)   LAKE · WORKS · TOWN
// k3_dreirad         1×1    v & 1 = Laterne an                                    –
// k3_brombeer        1×1    0..3 (Formen)                                         –
// k3_boden           1×1    0..3 (flacher Brombeer-Boden, nicht sperrend gedacht)  –
// k3_gleis           1×1    0..3 (altes, überwuchertes Gleis entlang Y)           –
// k3_gleis_frei      1×1    0..3 (freigeräumtes Gleis entlang Y)                  –
// k3_viadukt         1×3    v & 1 = freigeräumt (Gleis blank)                     –
// k3_meilenstein     1×1    v & 1 = Brombeeren weg                                0 · 14
// k3_lok             3×1    v & 1 = Lampen an + Dampf (Länge entlang X, Front +X)  –
// k3_wagen           3×1    v & 1 = Fenster hell                                  FOGWICK
// k3_signal          1×1    0 Arm unten („noch nicht“), 1 Arm oben („jetzt“)        –
(() => {
'use strict';
const K = window.WART && WART.K2, T = window.WART && WART.K3; if (!K || !T) { console.warn('art-k3b: WART.K3 fehlt'); return; }
const { def, P, C, E, lin, mulc, mixc, hash, fbm, pick, mFlat, gnd, disc, bench, stoneBlocks, Q, win } = K, HD = K.hd;
const { txt, txtRoh, tafel, WILD, GRAVEL, PAVE, COBBLE, LAWN, back, winB, busch, unkraut, laterne, mBlech } = T, { GOLD, BRASS, BRASSD, IRON, IRON2, CREAM, DARK, RUST, RUST2, WINE, GLAS_O, GLAS_U } = T.col;
const TEAL = lin('#2c8a86'), TEALD = lin('#1f6a66'), LINDE = [lin('#4f8a3a'), lin('#6aa646'), lin('#8ec05a')], BERRY = lin('#3a1a3c'), THORN = [lin('#2a4a26'), lin('#3a5c2a'), lin('#4c6e30')];
const eisen = o => { o.c = IRON; o.sp = 0.4; o.sh = 24; o.noH = true; };
// Rad: Scheibe vorne (+Y) und hinten (−Y)
function rad(m, cx, yF, yB, cz, r, hub, rim) { const f = (o, d) => { o.c = d > r * 0.72 ? (rim || lin('#22242a')) : d < r * 0.22 ? mulc(hub, 0.6) : hub; o.sp = d > r * 0.72 ? 0.1 : 0.5; }; disc(m, 'y', yF, cx, cz, r, f); back(m, 'Y', yB, cx - r, cx + r, cz - r, cz + r, (o, u, vv) => { const d = Math.hypot(u - r, vv - r); if (d > r + 0.2) { o.skip = true; return; } f(o, d); }); }

// ==================== Stadtbus-Halt „CITY BUS“ ====================
function halt(m, v, lv) {
  gnd(m, 0.5, 0.5, 15.5, 15.5, (o, u, vv, X, Y) => { PAVE(o, u, vv, X, Y); if (Y > 13.4 && Y < 14.4) { o.c = (Math.floor(X / 2) % 2) ? lin('#e8c832') : lin('#d8d4c8'); } });
  const zS = lv >= 3 ? 11.2 : 8.6, yS = 3.4;
  if (lv >= 3) { // Wartehäuschen: Glasrückwand, Seitenwand, Dach
    for (const [px, py] of [[1.6, 3], [14.4, 3], [1.6, 8], [14.4, 8]]) m.tube([px, py, 0], [px, py, 10.4], 0.3, o => { o.c = TEALD; o.sp = 0.4; });
    m.wallY(3, 1.6, 14.4, 1, 9.6, (o, u, vv) => { const fr = vv < 0.5 || vv > 8.2 || (u % 4.3) < 0.4; o.c = fr ? TEALD : lin('#9fc8d4'); o.sp = fr ? 0.3 : 0.9; o.sh = 60; if (!fr && lv >= 4) o.e = E(P.warm, 0.25); });
    back(m, 'Y', 3, 1.6, 14.4, 1, 9.6, (o, u, vv) => { const fr = vv < 0.5 || vv > 8.2 || (u % 4.3) < 0.4; o.c = fr ? TEALD : lin('#9fc8d4'); o.sp = fr ? 0.3 : 0.9; });
    m.box(1, 2.2, 10.4, 15, 9.4, 11.2, o => { o.c = TEAL; o.noH = true; }, (o, u, vv) => { o.c = mulc(lin('#d9e4e6'), (u % 2) < 0.5 ? 0.86 : 1); o.sp = 0.4; o.noH = true; });
    if (lv >= 4) { Q(m, 'y', 3.3, 3, 6.4, 3.4, 8, (o, u, vv) => { o.bias = 0.3; const e = u < 0.4 || u > 3 || vv < 0.4 || vv > 4.2; o.c = e ? TEALD : CREAM; if (!e && ((vv % 0.9) < 0.35) && u > 0.8 && u < 2.6) o.c = lin('#4a5a6a'); }); m.light(8, 6, 9, 24, P.warm, 0.8, 'lamp'); }
  }
  if (lv >= 2) bench(m, lv >= 3 ? 7 : 2.4, lv >= 3 ? 5.6 : 6.6, 'x', TEAL);
  // Tafel CITY / BUS auf zwei Pfosten (ab Stufe 3 auf dem Dach)
  if (lv < 3) for (const px of [1.2, 14.8]) m.tube([px, yS - 0.4, 0], [px, yS - 0.4, zS + 0.4], 0.35, o => { o.c = TEALD; });
  tafel(m, 'y', yS, 0.2, zS, ['CITY', 'BUS'], TEAL, CREAM, { w: 15.6, rim: TEALD, glow: lv >= 4 ? 1.1 : lv >= 2 ? 0.4 : 0 });
  // Haltestellen-Zeichen: runde Scheibe am Mast
  m.tube([13.6, 12, 0], [13.6, 12, 9.4], 0.3, o => { o.c = lin('#c9d0d4'); o.sp = 0.5; }); const zei = (o, d) => { o.c = d > 1.5 ? TEALD : lin('#f0cc40'); if (d < 1.5 && (Math.abs(d - 0.7) < 0.3)) o.c = TEALD; o.sp = 0.3; };
  disc(m, 'y', 12.3, 13.6, 10.6, 2, zei); back(m, 'Y', 11.7, 11.6, 15.6, 8.6, 12.6, (o, u, vv) => { const d = Math.hypot(u - 2, vv - 2); if (d > 2.2) { o.skip = true; return; } zei(o, d); });
  if (lv >= 2) { m.cyl(2.2, 12.4, 1.1, 0, 3.2, (o, u, vv) => { o.c = mulc(TEALD, (Math.floor(u * 1.4) % 2) ? 0.85 : 1); }, o => { o.c = DARK; }); }
  if (lv >= 4) { // Uhr am Mast + Blumenkübel
    m.tube([2.2, 9.6, 0], [2.2, 9.6, 12.4], 0.3, o => { o.c = TEALD; }); m.box(1.2, 9, 12.4, 3.2, 10.2, 14.6, o => { o.c = TEALD; o.noH = true; });
    const uhr = (o, d, a, du, dv) => { o.c = d > 0.85 ? BRASS : CREAM; if (d <= 0.85) o.e = E(P.warm, 0.6); if (d < 0.8 && ((Math.abs(du) < 0.2 && dv > 0 && dv < 0.75) || (Math.abs(dv) < 0.2 && du > 0 && du < 0.55))) { o.c = P.schwarz; o.e = null; } };
    disc(m, 'y', 10.3, 2.2, 13.5, 1.05, uhr); back(m, 'Y', 8.9, 1.15, 3.25, 12.45, 14.55, (o, u, vv) => { const d = Math.hypot(u - 1.05, vv - 1.05); if (d > 1.1) { o.skip = true; return; } uhr(o, d, 0, u - 1.05, vv - 1.05); });
    m.cyl(5.4, 12.6, 1.1, 0, 1.6, o => { o.c = lin('#b5623c'); }, o => { o.c = P.erde; }); m.ell(5.4, 12.6, 2.5, 1.2, 1.2, 1.1, (o, t, pp) => { o.c = pp < 1.2 ? pick(Math.floor(t * 3), [P.rot, P.gelb, P.weiss]) : P.laub; }); }
  m.door = [0.5, 1.05];
}
for (let lv = 1; lv <= 4; lv++) def('stadtbus' + lv, 1, 1, 40, (m, v) => halt(m, v, lv));
def('stadtbus', 1, 1, 40, (m, v) => halt(m, v, 1));
// ---------- Stadtbus (Fahrzeug, 2×1): cremefarben mit türkisem Band, Linie 1 ----------
function bus(m, v) { const an = v & 1, x0 = 3.5, x1 = 28.5, y0 = 4.4, y1 = 11.6, z0 = 1.6, z1 = 12.2;   /* 47-MASS: war 10,4 – der Bus ist jetzt höher als eine Figur (11); Fensterband, Tür und Zielschild entsprechend */
  const seite = (o, u, vv) => { o.c = vv < 3 ? TEAL : CREAM; o.sp = 0.5; o.sh = 40; if (Math.abs(vv - 3) < 0.3) o.c = lin('#f0cc40'); if (vv > 4.6 && vv < 8.8 && u > 1.2 && u < 22.6 && (u % 3.6) > 0.5) { o.c = vv > 6.8 ? GLAS_O : GLAS_U; o.sp = 0.9; o.sh = 60; if (an) o.e = E(P.warm, 0.9); } if (u > 18.4 && u < 21.6 && vv < 8.8 && vv > 0.4) { o.c = (Math.abs(u - 20) < 0.2) ? TEALD : vv > 3.4 ? GLAS_U : TEALD; if (vv > 3.4 && an) o.e = E(P.warm, 0.7); } };
  m.wallY(y1, x0, x1, z0, z1, seite); back(m, 'Y', y0, x0, x1, z0, z1, (o, u, vv) => seite(o, 25 - u > 18.4 ? 10 : 25 - u, vv));
  m.wallX(x1, y0, y1, z0, z1, (o, u, vv) => { o.c = vv < 3 ? TEAL : CREAM; o.sp = 0.5; if (vv > 4.4 && vv < 8.8 && u > 0.6 && u < 6.6) { o.c = GLAS_O; o.sp = 0.9; o.sh = 60; } if (vv > 9.2 && u > 1.6 && u < 5.6) { o.c = (u > 2.4 && u < 4.8 && vv > 9.5 && vv < 10.1) ? lin('#ffd84a') : DARK; if (o.c !== DARK) o.e = E(lin('#ffd84a'), 1.4); } if (vv > 1 && vv < 2.2 && (u < 1.6 || u > 5.6)) { o.c = lin('#fff2c0'); o.e = E(P.warm, an ? 3 : 0.5); } if (vv < 0.7) o.c = P.chrom; });
  back(m, 'X', x0, y0, y1, z0, z1, (o, u, vv) => { o.c = vv < 3 ? TEAL : CREAM; if (vv > 4.8 && vv < 8.6 && u > 0.8 && u < 6.4) { o.c = GLAS_U; o.sp = 0.9; } if (vv > 1 && vv < 2 && (u < 1.4 || u > 5.8)) { o.c = P.rot; o.e = E(P.nRot, an ? 1.6 : 0.3); } });
  m.top(x0, y0, x1, y1, z1, (o, u, vv) => { o.c = mulc(lin('#e9e2cc'), (u % 5) < 0.4 ? 0.85 : 1); o.sp = 0.4; });
  for (const wx of [8, 23.5]) rad(m, wx, y1 + 0.1, y0 - 0.1, 1.7, 1.7, P.chrom);
  if (an) { m.light(x1 + 5, 8, 3, 30, P.warm, 1, 'lamp'); m.light(16, 8, 10.5, 20, P.warm, 0.4, 'lamp'); }
}
def('k3_bus', 2, 1, 30, bus); def('citybus', 2, 1, 30, bus);

// ==================== Wilmas Linde (kahl / grün / blühend) ====================
function linde(m, v) { const st = ((v | 0) % 3 + 3) % 3, cx = 8, cy = 8;
  gnd(m, 0.5, 0.5, 15.5, 15.5, (o, u, vv, X, Y) => { const d = Math.hypot(X - cx, Y - cy); if (d < 3.2) { o.c = mulc(P.erde, 0.85 + hash(Math.floor(X * 2), Math.floor(Y * 2), 1101) * 0.3); } else LAWN(o, u, vv, X, Y); if (st === 2 && hash(Math.floor(X * 2), Math.floor(Y * 2), 1102) > 0.9) o.c = lin('#f6efb8'); if (st === 0 && d > 3.2 && hash(Math.floor(X * 2), Math.floor(Y * 2), 1103) > 0.86) o.c = lin('#b8873a'); });
  const rinde = (o, t, k) => { o.c = mulc(lin('#5a4634'), 0.8 + hash(Math.floor(t * 4), Math.floor(k * 14), 1104) * 0.45); };
  m.cone(cx, cy, 2, 1.3, 0, 13, rinde);
  const ast = [[-6, 1, 22], [5.5, -1.5, 23], [1, 5.5, 21], [-1.5, -5, 24], [0, 0, 28], [-4, -3.5, 26], [4, 3.6, 25.5]];
  for (const [dx, dy, dz] of ast) m.rod([cx, cy, 11.5], [cx + dx, cy + dy, dz], 0.85, o => { o.c = lin('#4a3828'); o.noH = true; });
  if (st === 0) { for (const [dx, dy, dz] of ast) for (let k = 0; k < 3; k++) { const h = hash(k, dz | 0, 1105); m.rod([cx + dx * 0.7, cy + dy * 0.7, 11.5 + (dz - 11.5) * 0.7], [cx + dx * 1.15 + (h - 0.5) * 5, cy + dy * 1.15 + (hash(k, dz | 0, 1106) - 0.5) * 5, dz + 2 + h * 3], 0.4, o => { o.c = lin('#4a3828'); o.noH = true; }); }
    for (let k = 0; k < 9; k++) m.ell(cx + (hash(k, 1, 1107) - 0.5) * 13, cy + (hash(k, 2, 1107) - 0.5) * 13, 18 + hash(k, 3, 1107) * 10, 0.6, 0.6, 0.5, o => { o.c = lin('#c8963a'); o.noH = true; }); }
  else { const bl = st === 2;
    for (const [dx, dy, dz, r] of [[0, 0, 26, 7.4], [-5.2, 1.4, 21.5, 5.4], [5, -1.2, 22, 5.6], [1, 5, 20.5, 5], [-1.2, -4.8, 23, 5.2], [-3.4, -3, 27, 4.4], [3.6, 3.2, 26.5, 4.4], [0, 0, 31.5, 4.6]])
      m.ell(cx + dx, cy + dy, dz, r, r, r * 0.92, (o, t, pp, X, Y, Z) => { if (WART.K2.hd.fein()) { WART.K2.hd.laub(o, X, Y, Z, 1108, LINDE[0], LINDE[1], LINDE[2], 0.45, 0.82); o.noH = true; if (pp < 1.2) o.c = mulc(o.c, 1.08); const b = WART.K2.hd.bl(); if (bl && b[1] > 0.7 && !b[2]) { o.c = mulc(b[1] > 0.88 ? lin('#fff6c0') : lin('#f0e08a'), 0.9 + b[0] * 0.15); o.e = E(lin('#ffe9a0'), 0.35); } return; } const n = hash(Math.floor(X * 2), Math.floor(Y * 2 + Z * 2), 1108), n2 = hash(Math.floor(X * 1.3 + Z), Math.floor(Y * 1.3 - Z), 1109); o.c = mulc(n > 0.82 ? LINDE[2] : n > 0.42 ? LINDE[1] : LINDE[0], 0.74 + n * 0.5); o.sp = 0.06; o.noH = true; o.dn = [(n - 0.5) * 0.9, (n2 - 0.5) * 0.9, 0];
        if (bl && n2 > 0.72) { o.c = n2 > 0.9 ? lin('#fff6c0') : lin('#f0e08a'); o.e = E(lin('#ffe9a0'), 0.35); } });
    if (bl) { m.light(cx, cy + 6, 20, 34, lin('#ffe9a0'), 0.45, 'lamp'); m.fogE.push([cx, cy, 22]); m.fogE.pop(); } }
  // Schildchen am Pflock: „1927 – H. A.“ (nur ein Messingfleck, den Text zeigt die Baum-Akte)
  m.tube([12.6, 11.6, 0], [12.6, 11.6, 3], 0.25, o => { o.c = C.woodD; }); Q(m, 'y', 11.9, 11.6, 13.6, 2.4, 3.8, o => { o.c = BRASS; o.sp = 0.8; o.sh = 40; o.bias = 0.4; }); back(m, 'Y', 11.3, 11.6, 13.6, 2.4, 3.8, o => { o.c = BRASSD; });
}
def('k3_linde', 1, 1, 52, linde);

// ==================== Wegweiser an der Kreuzung (richtig / verdreht) ====================
function arm(m, a0, z, s, bg, fg, links, yy) { const w = txt(s)[0].length + 1.2, h = 6.6; if (links) a0 -= w;   // TEST27: links = a0 ist die Pfosten-Seite (Arm so lang wie die Schrift)
  tafel(m, 'y', yy, a0, z, [s], bg, fg, { rim: mulc(bg, 0.55) });
  const xT = links ? a0 : a0 + w, d = links ? -1 : 1; for (let k = 0; k <= 2; k += 0.5)   // TEST27: kürzere Pfeilspitze Q(m, 'y', yy, Math.min(xT, xT + d * 0.5) + (links ? -k : k), Math.max(xT, xT + d * 0.5) + (links ? -k : k), z + k * 1.1, z + h - k * 1.1, o => { o.c = bg; o.bias = 0.35; });
  return w; }
function wegweiser(m, v) { const dreh = v & 1, cx = 8, cy = 8, W_ = lin('#f3efe2'), SW = lin('#1c2230');
  gnd(m, 0.5, 0.5, 15.5, 15.5, (o, u, vv, X, Y) => { LAWN(o, u, vv, X, Y); if (Math.hypot(X - cx, Y - cy) < 2) o.c = mulc(P.erde, 0.9 + hash(Math.floor(X * 2), Math.floor(Y * 2), 1111) * 0.2); if (dreh) for (const [hx, hy] of [[4, 11], [7.4, 13.4], [8, 10.2]]) if (Math.hypot(X - hx, Y - hy) < 0.6) o.c = lin('#2a2019'); });
  m.cyl(cx, cy, 1.1, 0, 1.4, o => { o.c = P.stein; }); m.tube([cx, cy, 0], [cx, cy, 21], 0.55, (o, t, k) => { o.c = (dreh && k > 0.3 && k < 0.36 && Math.cos(t) > 0.2) ? lin('#fffdf0') : mulc(W_, 0.92 + 0.08 * Math.cos(t)); o.noH = true; }); m.ell(cx, cy, 21.6, 0.9, 0.9, 0.9, o => { o.c = SW; o.noH = true; });
  // TEST27: kleiner (Straßenschild-Größe statt Gebäude): Pfosten 21 statt 27, zwei Arme auf einer Höhe, Arme direkt am Pfosten
  if (!dreh) { arm(m, cx - 0.7, 13.8, 'LAKE', W_, SW, true, cy + 0.6); arm(m, cx + 0.7, 13.8, 'WORKS', W_, SW, false, cy + 0.6); arm(m, cx - 0.7, 6.8, 'TOWN', W_, SW, true, cy + 0.6); }
  else { arm(m, cx + 0.7, 13.8, 'LAKE', W_, SW, false, cy + 0.6); arm(m, cx - 0.7, 13.8, 'WORKS', W_, SW, true, cy + 0.6); arm(m, cx + 0.7, 6.4, 'TOWN', W_, SW, false, cy + 0.6);
    // rot-weißer Vermesser-Pflock
    m.tube([4.6, 4.4, 0], [4.6, 4.4, 4.6], 0.4, (o, t, k) => { o.c = Math.floor(k * 5) % 2 ? P.rot : P.weiss; }); }
}
def('k3_wegweiser', 1, 1, 46, wegweiser);

// ==================== Victors Lastendreirad ====================
function dreirad(m, v) { const an = v & 1, y0 = 5, y1 = 11, gr = lin('#2f5a44');
  gnd(m, 0.5, 0.5, 15.5, 15.5, (o, u, vv, X, Y) => { COBBLE(1121)(o, u, vv, X, Y); if (Math.abs(Y - 5.2) < 0.4 || Math.abs(Y - 10.8) < 0.4 || Math.abs(Y - 8) < 0.4) { if (X < 4.5 && hash(Math.floor(X * 2), Math.floor(Y * 2), 1122) > 0.3) o.c = mixc(o.c, DARK, 0.6); } });
  // Kasten vorn (+X) zwischen zwei Rädern, Kohlensäcke
  m.box(7.6, y0 + 0.6, 2, 13.6, y1 - 0.6, 5.2, (o, u, vv) => { o.c = mulc(gr, ((u % 1.5) < 0.3 ? 0.72 : 1) * (0.9 + hash(Math.floor(u), Math.floor(vv), 1123) * 0.2)); if (vv > 2.7) o.c = mulc(lin('#7a5a3e'), 0.9); }, (o, u, vv) => { const k = hash(Math.floor(u * 2), Math.floor(vv * 2), 1124); o.c = k > 0.55 ? lin('#1c1a1c') : lin('#34302e'); });
  m.ell(9.4, 7, 5.9, 1.5, 1.3, 1.2, o => { o.c = lin('#8a7a5a'); }); m.ell(12, 9, 5.8, 1.4, 1.3, 1.1, o => { o.c = lin('#7a6a4c'); });
  rad(m, 10.6, y1 + 0.1, y0 - 0.1, 2.2, 2.2, lin('#8e969c')); rad(m, 3.6, 8.3, 7.7, 2.2, 2.2, lin('#8e969c'));
  m.tube([3.6, 8, 2.2], [7.6, 8, 3.6], 0.3, o => { o.c = gr; o.noH = true; }); m.tube([4.4, 8, 2.6], [5, 8, 6], 0.28, o => { o.c = gr; o.noH = true; }); m.box(3.8, 7.3, 6, 5.8, 8.7, 6.6, o => { o.c = lin('#3a2a20'); o.noH = true; });
  m.tube([7.4, 8, 3.6], [6.8, 8, 7.4], 0.25, o => { o.c = lin('#8e969c'); o.noH = true; }); m.tube([6.8, 6.2, 7.4], [6.8, 9.8, 7.4], 0.25, o => { o.c = lin('#8e969c'); o.noH = true; });
  m.box(13.6, 7.4, 3.4, 14.4, 8.6, 4.8, o => { o.c = lin('#fff2c0'); o.e = E(P.warm, an ? 3 : 0.3); o.noH = true; }); if (an) m.light(16, 8, 4, 22, P.warm, 0.9, 'lamp');
}
def('k3_dreirad', 1, 1, 22, dreirad);

// ==================== Ostband: Brombeeren, altes Gleis, Viadukt, Meilenstein ====================
function dornen(m, cx, cy, r, h, s, n) { m.ell(cx, cy, 0, r, r * 0.9, h, (o, t, pp, X, Y, Z) => { const k = hash(Math.floor(X * 2), Math.floor(Y * 2 + Z * 2), s), k2 = hash(Math.floor(X * 3 + Z), Math.floor(Y * 3), s + 1); o.c = mulc(k > 0.7 ? THORN[2] : k > 0.35 ? THORN[1] : THORN[0], 0.72 + k * 0.5); if (k2 > 0.93) o.c = BERRY; else if (k2 > 0.9) o.c = lin('#8a2434'); else if (k2 < 0.02) o.c = lin('#f2ecec'); o.dn = [(k - 0.5) * 1.1, (k2 - 0.5) * 1.1, 0]; o.noH = true; }, (t, pp) => 0.84 + hash(Math.floor(t * 5), Math.floor(pp * 5), s + 2) * 0.3, 0.3);
  for (let k = 0; k < (n || 5); k++) { const a = hash(k, 1, s) * 6.283, l = r * (0.7 + hash(k, 2, s) * 0.6); m.poly([[cx, cy, h * 0.5], [cx + Math.cos(a) * l * 0.6, cy + Math.sin(a) * l * 0.6, h * (0.9 + hash(k, 3, s) * 0.5)], [cx + Math.cos(a) * l * 1.15, cy + Math.sin(a) * l * 1.15, 0.4]], 0.25, o => { o.c = lin('#5a2a3a'); o.noH = true; }); } }
function brombeer(m, v) { gnd(m, 0.5, 0.5, 15.5, 15.5, WILD(1131 + v)); dornen(m, 8 + (v & 1), 8 - (v >> 1), 5.6 + (v & 1) * 0.6, 4.2 + (v >> 1), 1132 + v * 7, 6); dornen(m, 4 + (v >> 1) * 6, 11.4 - (v & 1) * 7, 3, 2.6, 1140 + v * 5, 3); unkraut(m, 1, 1, 15, 15, 1150 + v, 6); }
def('k3_brombeer', 1, 1, 24, brombeer);
function boden(m, v) { gnd(m, 0, 0, 16, 16, (o, u, vv, X, Y) => { WILD(1161)(o, u, vv, X + v * 37, Y + v * 11); const n = fbm((X + v * 9) * 0.35, (Y + v * 5) * 0.35, 1162, 2); if (n > 0.58) { const k = hash(Math.floor(X * 2), Math.floor(Y * 2), 1163); o.c = mulc(k > 0.5 ? THORN[1] : THORN[0], 0.8 + k * 0.4); if (k > 0.94) o.c = BERRY; } }); for (let k = 0; k < 2 + (v & 1); k++) dornen(m, 3 + hash(k, v, 1164) * 10, 3 + hash(k, v, 1165) * 10, 1.8, 1.3, 1166 + k + v * 3, 2); }
def('k3_boden', 1, 1, 16, boden);
// Gleisstück entlang Y: Schotterbett, Schwellen, zwei Schienen. alt = rostig, Schwellen fehlen, Gras und Ranken
function gleisBett(m, y0, y1, alt, s, z) { z = z || 0;
  for (let Y = y0 + 0.4; Y < y1 - 0.6; Y += 2.4) { if (alt && hash(Math.floor(Y * 3), 1, s) > 0.86) continue; const sk = alt ? (hash(Math.floor(Y * 3), 2, s) - 0.5) * 0.8 : 0; m.box(3.8 + sk, Y, z, 12.2 + sk, Y + 1.1, z + 0.7, (o, u, vv) => { o.c = mulc(alt ? lin('#4e4236') : lin('#5e4a38'), 0.85 + hash(Math.floor(u), Math.floor(Y), s + 1) * 0.3); o.noH = true; }); }
  for (const rx of [5.6, 10.4]) m.box(rx - 0.3, y0, z + 0.7, rx + 0.3, y1, z + 1.4, (o, u, vv, X, Y) => { o.c = alt ? mulc(RUST, 0.8 + hash(Math.floor(Y), 3, s + 2) * 0.4) : lin('#8e969c'); o.sp = alt ? 0.1 : 0.5; o.noH = true; }, (o, u, vv, X, Y) => { o.c = alt ? mulc(RUST2, 0.9 + hash(Math.floor(Y), 4, s + 2) * 0.3) : lin('#d4dade'); o.sp = alt ? 0.15 : 0.85; o.sh = 50; o.noH = true; }); }
function gleis(m, v, frei) { gnd(m, 0, 0, 16, 16, (o, u, vv, X, Y) => { const bett = Math.abs(X - 8) < 5.4 - (frei ? 0 : fbm(Y * 0.3 + v * 7, X * 0.1, 1171, 2) * 2.4); if (bett) { GRAVEL(o, u, vv, X, Y + v * 16); o.c = mulc(o.c, frei ? 0.88 : 0.7); if (!frei && fbm(X * 0.45, (Y + v * 16) * 0.45, 1172, 2) > 0.56) o.c = mixc(o.c, C.g2, 0.75); } else WILD(1173)(o, u, vv, X, Y + v * 16); });
  gleisBett(m, 0, 16, !frei, 1174 + v * 9);
  if (!frei) { unkraut(m, 4, 0.5, 12, 15.5, 1180 + v, 7 + v * 2); if (v & 1) dornen(m, 2.4, 4 + v * 3, 2.2, 1.8, 1185 + v, 3); if (v & 2) dornen(m, 13.4, 10, 2.4, 2, 1188 + v, 3); if (v === 3) m.poly([[12, 3, 0.4], [9, 5, 2.2], [6, 6.4, 1.4], [4.5, 9, 0.4]], 0.28, o => { o.c = lin('#5a2a3a'); o.noH = true; }); }
  else if (v === 2) unkraut(m, 1, 1, 3.4, 15, 1190, 3); }
for (const [id, fr] of [['k3_gleis', 0], ['k3_gleis_frei', 1]]) def(id, 1, 1, 18, (m, v) => gleis(m, v & 3, fr));
// Viadukt (1×3, Gleis entlang Y): zwei Steinwiderlager, genietete Eisenträger mit frisch gestrichenen Schrauben, Mittelfeld über dem Wasser
function viadukt(m, v) { const frei = v & 1, stein = s => (o, u, vv, X, Y, Z) => { stoneBlocks(o, u, vv, X, Y, Z, s, 3.4, 1.7, lin('#8f8a80'), lin('#77726a')); if (fbm(u * 0.3, vv * 0.4, s + 3, 2) > 0.6) o.c = mixc(o.c, C.moss, 0.5); };
  gnd(m, 0, 0, 16, 16.5, (o, u, vv, X, Y) => WILD(1201)(o, u, vv, X, Y)); gnd(m, 0, 31.5, 16, 48, (o, u, vv, X, Y) => WILD(1202)(o, u, vv, X, Y));
  for (const [a, b] of [[10, 17.6], [30.4, 38]]) { m.box(2.2, a, 0, 13.8, b, 3.6, stein(1203 + a), (o, u, vv, X, Y) => { GRAVEL(o, u, vv, X, Y); o.c = mulc(o.c, 0.8); }); back(m, 'Y', a, 2.2, 13.8, 0, 3.6, (o, u, vv, A, Z) => stein(1210)(o, u, vv, A, a, Z)); back(m, 'X', 2.2, a, b, 0, 3.6, (o, u, vv, A, Z) => stein(1211)(o, u, vv, 2.2, A, Z)); }
  for (const [a, b, z0, z1] of [[0, 10, 0, 3.6], [38, 48, 3.6, 0]]) for (let Y = a; Y <= b; Y += m.h5) for (let X = 3; X <= 13; X += m.h5) { const o = m.reset(); const t = (Y - a) / (b - a), Z = z0 + (z1 - z0) * t; GRAVEL(o, 0, 0, X, Y); o.c = mulc(o.c, 0.8); o.bias = 0.2; o.noH = true; m.put(X, Y, Math.max(0.35, Z), 0, (z0 - z1) / 10, 1); }
  // Fahrbahn aus Bohlen über dem Wasser
  m.top(3.4, 17.6, 12.6, 30.4, 3.6, (o, u, vv) => { o.c = mulc(lin('#5a4634'), ((vv % 1.6) < 0.3 ? 0.6 : 0.9) + hash(Math.floor(u), Math.floor(vv / 1.6), 1215) * 0.2); });
  const traeger = (o, u, vv) => { o.c = mulc(lin('#3c5a4c'), 0.9 + hash(Math.floor(u), Math.floor(vv), 1216) * 0.15); o.sp = 0.3; const xx = (u % 4.2); if (Math.abs(xx - vv * 1.2) < 0.45 || Math.abs(4.2 - xx - vv * 1.2) < 0.45) o.c = mulc(lin('#2e463a'), 1); if (vv < 0.5 || vv > 3.2) o.c = lin('#2e463a'); if (((u % 2.1) < 0.5) && (Math.abs(vv - 0.25) < 0.3 || Math.abs(vv - 3.45) < 0.3)) { o.c = lin('#c8442c'); o.sp = 0.6; } };
  for (const x of [2.6, 13.4]) { m.wallX(x, 16.6, 31.4, 2.6, 6.4, (o, u, vv) => traeger(o, u, vv)); back(m, 'X', x, 16.6, 31.4, 2.6, 6.4, (o, u, vv) => traeger(o, u, vv)); m.top(x - 0.3, 16.6, x + 0.3, 31.4, 6.4, o => { o.c = lin('#4a6e5c'); o.noH = true; }); }
  for (const yy of [16.8, 31.2]) for (const x of [2.6, 13.4]) m.box(x - 0.7, yy - 0.7, 3.6, x + 0.7, yy + 0.7, 7.4, stein(1217), mFlat(lin('#77726a')));
  // Gleis: Rampen folgen der Höhe
  for (let k = 0; k < 4; k++) { const a = k === 0 ? 0 : k === 1 ? 10 : k === 2 ? 30.4 : 38, b = k === 0 ? 10 : k === 1 ? 30.4 : k === 2 ? 38 : 48; if (k === 1 || k === 2) gleisBett(m, a, b, !frei, 1220 + k, 3.6); }
  for (const [a, b, z0, z1] of [[0, 10, 0, 3.6], [38, 48, 3.6, 0]]) { for (const rx of [5.6, 10.4]) m.tube([rx, a, z0 + 1.1], [rx, b, z1 + 1.1], 0.32, o => { o.c = frei ? lin('#b0b8bc') : RUST; o.sp = frei ? 0.7 : 0.1; o.noH = true; }); for (let Y = a + 0.6; Y < b - 0.6; Y += 2.4) { const Z = z0 + (z1 - z0) * (Y - a) / (b - a); m.box(3.8, Y, Math.max(0, Z), 12.2, Y + 1.1, Z + 0.7, o => { o.c = lin('#4e4236'); o.noH = true; }); } }
  if (!frei) { dornen(m, 2.6, 5, 2.4, 2.2, 1231, 3); dornen(m, 13.2, 43, 2.6, 2.4, 1232, 3); unkraut(m, 3, 1, 13, 9, 1233, 6); unkraut(m, 3, 39, 13, 47, 1234, 6); efeuX(m, 13.8, 10, 17.6, 1235); }
}
function efeuX(m, x, a0, a1, s) { Q(m, 'x', x + 0.3, a0, a1, 0, 3.4, (o, u, vv) => { if (fbm(u * 0.5, vv * 0.5, s, 2) < 0.5) { o.skip = true; return; } o.c = mulc(C.leaf, 0.8 + hash(Math.floor(u * 2), Math.floor(vv * 2), s + 1) * 0.5); o.bias = 0.5; }); }
def('k3_viadukt', 1, 3, 26, viadukt);
// Meilenstein Null: „Fogwick 0 – Marrow Jn. 14“, darunter mit Kreide „fast“
function meilenstein(m, v) { gnd(m, 0.5, 0.5, 15.5, 15.5, WILD(1241));
  m.box(3.6, 6, 0, 12.4, 9, 13, (o, u, vv, X, Y, Z, f) => { o.c = mulc(lin('#d9d4c4'), 0.9 + hash(Math.floor(u * 2), Math.floor(vv * 2), 1242) * 0.14); if (vv < 2.4 && fbm(u * 0.5, vv * 0.6, 1243, 2) > 0.45) o.c = mixc(o.c, C.moss, 0.6); }, o => { o.c = lin('#c4bfae'); });
  m.ell(8, 7.5, 13, 4.4, 1.5, 2, o => { o.c = lin('#d9d4c4'); }, null, 13);
  HD.bitmapN(m, 'y', 9.15, 6.5, 7.5, txtRoh('0'), { '#': lin('#22262c') }, 1, 0.5); HD.bitmapN(m, 'y', 9.15, 4.5, 1.5, txtRoh('14'), { '#': lin('#22262c') }, 1, 0.5);
  back(m, 'Y', 6, 3.6, 12.4, 0, 13, (o, u, vv) => { o.c = mulc(lin('#c9c4b4'), 0.9 + hash(Math.floor(u * 2), Math.floor(vv * 2), 1245) * 0.14); if (vv < 3 && fbm(u * 0.5, vv * 0.6, 1246, 2) > 0.4) o.c = mixc(o.c, C.moss, 0.7); });
  if (!(v & 1)) { dornen(m, 3, 9.6, 3, 3, 1247, 4); dornen(m, 12.6, 5, 2.6, 2.6, 1248, 3); } unkraut(m, 1, 10, 15, 15, 1249, 6);
}
def('k3_meilenstein', 1, 1, 26, meilenstein);

// ==================== Zug: Lok und Wagen (Länge entlang X, Front nach +X) ====================
function lok(m, v) { const an = v & 1, gr = lin('#1f4a3a'), grD = lin('#16382c'), cy = 8, zb = 7.2;
  // Rahmen, Pufferbohle
  m.box(5, 4.8, 2.4, 44, 11.2, 3.8, o => { o.c = IRON; }); m.box(44, 4.4, 2.2, 45, 11.6, 4.6, o => { o.c = P.rot; }); back(m, 'X', 5, 4.8, 11.2, 2.4, 3.8, o => { o.c = P.rot; });
  for (const yy of [5.6, 10.4]) m.tube([45, yy, 3.4], [46.4, yy, 3.4], 0.5, o => { o.c = lin('#8e969c'); o.sp = 0.6; });
  // Kessel, Rauchkammer, Schornstein, Dom
  m.tube([22, cy, zb], [42, cy, zb], 3.3, (o, t, k) => { o.c = mulc(gr, 0.82 + 0.18 * Math.cos(t - 1)); o.sp = 0.5; o.sh = 40; if (Math.abs(k - 0.33) < 0.012 || Math.abs(k - 0.66) < 0.012) { o.c = BRASS; o.sp = 0.8; } });
  m.tube([42, cy, zb], [44.4, cy, zb], 3.4, o => { o.c = lin('#1c1e22'); o.sp = 0.4; }); disc(m, 'x', 44.5, cy, zb, 3.3, (o, d) => { o.c = d > 2.7 ? lin('#2a2c30') : lin('#1c1e22'); if (Math.abs(d - 1.2) < 0.25) o.c = BRASSD; o.sp = 0.4; });
  m.cone(41.6, cy, 1.3, 1.7, zb + 3, 4.6, o => { o.c = lin('#1c1e22'); o.sp = 0.3; }); m.cyl(41.6, cy, 1.9, zb + 7.6, zb + 8.2, o => { o.c = BRASS; o.sp = 0.8; });
  m.ell(33, cy, zb + 3.2, 1.9, 1.9, 2, o => { o.c = BRASS; o.sp = 0.9; o.sh = 60; }); m.ell(26, cy, zb + 3, 1.2, 1.2, 1.4, o => { o.c = gr; o.sp = 0.5; });
  // Wasserkästen seitlich, Führerhaus, Kohlenkasten
  m.box(23, 4.2, 3.8, 36, 11.8, 8.6, (o, u, vv, X, Y, Z, f) => { o.c = mulc(gr, 0.92 + hash(Math.floor(u), Math.floor(vv), 1301) * 0.1); o.sp = 0.5; if (u < 0.5 || u > 12.5 || vv < 0.4 || vv > 4.3) o.c = grD; if (f === 'y' && Math.abs(vv - 2.5) < 0.25 && u > 1.5 && u < 11.5) o.c = GOLD; }, o => { o.c = grD; });
  back(m, 'Y', 4.2, 23, 36, 3.8, 8.6, (o, u, vv) => { o.c = mulc(gr, 0.95); if (u < 0.5 || u > 12.5 || vv < 0.4 || vv > 4.3) o.c = grD; if (Math.abs(vv - 2.5) < 0.25 && u > 1.5 && u < 11.5) o.c = GOLD; });
  const fh = (o, u, vv, X, Y, Z, f) => { o.c = mulc(gr, 0.95); o.sp = 0.5; if (vv > 5 && vv < 8.6 && u > 1.6 && u < (f === 'y' ? 7.6 : 6)) { o.c = GLAS_U; o.sp = 0.9; if (an) { o.c = lin('#ffb060'); o.e = E(lin('#ff8a2a'), 1.4); } } if (vv < 0.5 || vv > 9.2) o.c = grD; };
  m.box(12, 4, 3.8, 23, 12, 13.6, fh, o => { o.c = lin('#2a2c30'); }); back(m, 'Y', 4, 12, 23, 3.8, 13.6, (o, u, vv) => fh(o, u, vv, 0, 0, 0, 'y')); back(m, 'X', 12, 4, 12, 3.8, 13.6, (o, u, vv) => fh(o, u + 1, vv, 0, 0, 0, 'x'));
  m.box(11.4, 3.4, 13.6, 23.6, 12.6, 14.4, o => { o.c = lin('#2a2c30'); o.noH = true; }, (o, u, vv) => { o.c = mulc(lin('#3a3e46'), (vv % 2) < 0.4 ? 0.8 : 1); o.noH = true; });
  m.box(5.4, 4.6, 3.8, 12, 11.4, 9.4, (o, u, vv) => { o.c = mulc(gr, 0.93); if (vv > 5) o.c = grD; }, (o, u, vv) => { const k = hash(Math.floor(u * 2), Math.floor(vv * 2), 1302); o.c = k > 0.5 ? lin('#1c1a1c') : lin('#34302e'); });
  // Räder mit Kuppelstange
  for (const wx of [27, 33, 39]) rad(m, wx, 11.9, 4.1, 2.6, 2.6, lin('#8a2a24'), lin('#2a2c30')); rad(m, 17, 11.9, 4.1, 2, 2, lin('#8a2a24'), lin('#2a2c30')); rad(m, 9, 11.9, 4.1, 2, 2, lin('#8a2a24'), lin('#2a2c30'));
  m.tube([27, 12.2, 2.2], [39, 12.2, 2.2], 0.3, o => { o.c = lin('#c9d0d4'); o.sp = 0.8; o.noH = true; }); m.tube([27, 3.8, 2.2], [39, 3.8, 2.2], 0.3, o => { o.c = lin('#c9d0d4'); o.sp = 0.8; o.noH = true; });
  // zwei Lampen vorn (durch den Nebel zu sehen)
  for (const yy of [5.4, 10.6]) { m.box(44.4, yy - 0.8, 4.6, 45.4, yy + 0.8, 6.2, o => { o.c = lin('#fff6d0'); o.e = E(lin('#ffd890'), an ? 4.2 : 0.4); o.sp = 0.7; }, o => { o.c = BRASS; }); if (an) m.light(50, yy, 5.4, 46, lin('#ffd890'), 1.4, 'lamp'); }
  if (an) { m.smoke.push([41.6, cy, zb + 9]); m.steam.push([44, 12.6, 3]); m.light(17, 13, 9, 18, lin('#ff8a2a'), 0.8, 'lamp'); }
}
def('k3_lok', 3, 1, 34, lok);
// K3-P7: Wagen-Schrift mit breitem G (4×5). Gleiche Bauform wie txt(): HD.tag liefert die feine Schrift und die Rückseiten-Kopie.
let WTXT = null; const WAGENTXT = () => { if (WTXT) return WTXT; const F2 = Object.assign({}, T.F, { G: [' ###', '#   ', '# ##', '#  #', ' ###'] }), r = ['', '', '', '', '']; for (const ch of 'FOGWICK') { const g = F2[ch]; for (let i = 0; i < 5; i++) r[i] += g[i] + ' '; } return WTXT = HD.tag(r, 'FOGWICK', false, F2); };
function wagen(m, v) { const an = v & 1, x0 = 3, x1 = 45, y0 = 4, y1 = 12, z0 = 3.6, z1 = 15.4;
  m.box(x0 + 1, 4.8, 2.4, x1 - 1, 11.2, 3.6, o => { o.c = IRON; });
  const fen = (u, vv) => vv > 7.4 && vv < 10.6 && u > 3.6 && u < 38.4 && ((u - 3.6) % 5) < 3.6;
  const seite = (o, u, vv) => { o.c = vv < 6.5 ? WINE : CREAM; o.sp = 0.5; o.sh = 40; if (Math.abs(vv - 6.7) < 0.25 || (vv > 11.1 && vv < 11.5)) o.c = GOLD; if (vv >= 11.5) o.c = mulc(WINE, 0.9);
    if (fen(u, vv)) { o.c = an ? lin('#ffe2a8') : vv > 9.2 ? GLAS_O : GLAS_U; o.sp = 0.9; o.sh = 60; if (an) o.e = E(lin('#ffcf82'), 1.5); if (an && vv < 8.6 && ((u - 3.6) % 5) > 1.2 && ((u - 3.6) % 5) < 2.4) { o.c = lin('#6a4a3a'); o.e = E(lin('#ffcf82'), 0.3); } }
    if ((u < 2.8 || u > 39.2) && vv > 0.4 && vv < 10.6) { const du = Math.abs(u - (u < 5 ? 1.5 : 40.5)); o.c = du < 1 ? mulc(WINE, 0.72) : WINE; if (vv > 7.4 && vv < 10 && du < 0.6) { o.c = GLAS_U; if (an) o.e = E(P.warm, 0.8); } } };
  m.wallY(y1, x0, x1, z0, z1, seite); back(m, 'Y', y0, x0, x1, z0, z1, seite);
  const stirn = (o, u, vv) => { o.c = vv < 6.5 ? WINE : CREAM; if (u > 2.6 && u < 5.4 && vv < 10.6) { o.c = mulc(WINE, 0.75); if (vv > 7.4 && vv < 10) { o.c = GLAS_U; if (an) o.e = E(P.warm, 0.8); } } };
  m.wallX(x1, y0, y1, z0, z1, stirn); back(m, 'X', x0, y0, y1, z0, z1, stirn);
  for (let Y = y0 - 0.4; Y <= y1 + 0.4 + 1e-6; Y += m.K > 2 ? 0.125 : m.K > 1 ? 0.25 : 0.5) { const t = (Y - 8) / 4.4, Z = z1 + 1.8 * Math.sqrt(Math.max(0, 1 - t * t)); for (let X = x0 - 0.6; X <= x1 + 0.6; X += m.h5) { const o = m.reset(); o.c = mulc(lin('#5a6068'), 0.9 + ((X % 6) < 0.5 ? -0.15 : 0)); o.sp = 0.3; o.bias = 0.3; if (Y < y0 || Y > y1) o.noH = true; m.put(X, Y, Z, 0, t * 0.9, 1); } }
  HD.pixTextN(m, y1 + 0.1, 10, 4, WAGENTXT(), GOLD, 0);   // K3-P7: G vier Punkte breit mit Querstrich – las sich in der Nahaufnahme sonst als C („FOCWICK“)
  for (const wx of [9, 14, 34, 39]) rad(m, wx, 11.6, 4.4, 1.8, 1.8, lin('#8e969c'), lin('#2a2c30'));
  if (an) { m.light(24, 15, 9, 30, lin('#ffcf82'), 0.8, 'win'); m.light(24, 1, 9, 30, lin('#ffcf82'), 0.8, 'win'); }
}
def('k3_wagen', 3, 1, 34, wagen);

// ==================== Signalarm ====================
function signal(m, v) { const oben = v & 1, cx = 8, cy = 8, W_ = lin('#f1eee2');
  gnd(m, 0.5, 0.5, 15.5, 15.5, (o, u, vv, X, Y) => { if (Math.hypot(X - cx, Y - cy) < 3.4) { GRAVEL(o, u, vv, X, Y); o.c = mulc(o.c, 0.8); } else WILD(1401)(o, u, vv, X, Y); });
  m.box(cx - 1.6, cy - 1.6, 0, cx + 1.6, cy + 1.6, 1.4, (o, u, vv, X, Y, Z) => stoneBlocks(o, u, vv, X, Y, Z, 1402, 2, 1.4, P.stein, P.steinD), mFlat(P.steinD));
  // Gittermast (weiß, unten schwarz), Leiter
  for (const [dx, dy] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) m.tube([cx + dx, cy + dy, 1.4], [cx + dx * 0.5, cy + dy * 0.5, 30], 0.28, (o, t, k) => { o.c = k < 0.18 ? IRON : W_; o.noH = true; });
  for (let z = 4; z < 29; z += 3.4) { const k = 0.9 - (z / 30) * 0.4; m.tube([cx - k, cy + k, z], [cx + k, cy + k, z + 3.4 * 0.9], 0.18, o => { o.c = W_; o.noH = true; }); m.tube([cx + k, cy - k, z], [cx + k, cy + k, z + 3.4 * 0.9], 0.18, o => { o.c = W_; o.noH = true; }); }
  for (let z = 2; z < 26; z += 1.6) m.tube([cx - 1.9, cy - 0.5, z], [cx - 1.9, cy + 0.5, z], 0.15, eisen); for (const dy of [-0.5, 0.5]) m.tube([cx - 1.9, cy + dy, 1], [cx - 1.9, cy + dy, 26], 0.15, eisen);
  m.cone(cx, cy, 0.9, 0.1, 30, 2.2, o => { o.c = P.rot; o.noH = true; });
  // Flügel: rot mit weißem Streifen. unten = schräg nach unten („noch nicht“), oben = schräg nach oben („jetzt“)
  const an = oben ? 0.72 : -0.5, L = 11, ca = Math.cos(an), sa = Math.sin(an), zP = 26.4, fl = (o, u, vv) => { o.c = (u > L - 3.4 && u < L - 1.8) ? W_ : P.rot; o.sp = 0.3; if (u > L - 0.6 || vv < 0.3 || vv > 2.5) o.c = mulc(o.c, 0.75); };
  for (let u = -1.6; u <= L; u += (m.K > 2 ? 0.2 : 0.4)) for (let w = 0; w <= 2.8; w += (m.K > 2 ? 0.2 : 0.4)) { const X = cx + 0.6 + u * ca - (w - 1.4) * sa * 0.0, Z = zP + u * sa + (w - 1.4); for (const [yy, ny] of [[cy + 0.9, 1], [cy + 0.6, -1]]) { const o = m.reset(); fl(o, Math.max(0, u), w); if (u < 0) o.c = IRON; o.bias = 0.4; o.noH = true; o.fine = m.K > 1; m.put(X, yy, Z, 0, ny, 0); } }
  // Laterne mit Farbscheibe (rot / grün)
  const lc = oben ? lin('#4cf08a') : lin('#ff4a3a'); m.box(cx - 2.6, cy + 0.2, zP - 1.2, cx - 0.9, cy + 1.6, zP + 1, o => { o.c = IRON; o.noH = true; }); for (const [yy, ny] of [[cy + 1.7, 1], [cy + 0.1, -1]]) for (let a = 0; a < 6.283; a += (m.K > 2 ? 0.2 : 0.4)) for (let r = 0; r <= 0.7; r += 0.35) { const o = m.reset(); o.c = lc; o.e = E(lc, 3.4); o.bias = 0.6; o.noH = true; m.put(cx - 1.75 + Math.cos(a) * r, yy, zP - 0.1 + Math.sin(a) * r, 0, ny, 0); }
  m.light(cx - 1.75, cy + 4, zP, 26, lc, 0.9, 'lamp'); m.light(cx - 1.75, cy - 4, zP, 26, lc, 0.9, 'lamp');
  unkraut(m, 1, 1, 15, 5, 1403, 5);
}
def('k3_signal', 1, 1, 44, signal);
})();
