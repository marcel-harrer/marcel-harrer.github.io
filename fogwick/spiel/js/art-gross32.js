// Fogwick – Grafik „Großbauten 32“ (Stil wie js/art-neu32.js / HD-Phase 2). Je 6×4 Felder (so groß wie das Werk), 4 Ausbaustufen (<id> = Stufe 1, <id>2 … <id>4),
// Grundstück von Anfang an in Endgröße. Alle vier Seiten sind von Hand gezeichnet (Rückseiten mit eigenem Inhalt), Schilder vorne und hinten lesbar.
// Getreidespeicher „FOGWICK VALLEY CO-OP“ · Kaufhaus „HARMON'S“ · Theater „THE GASLIGHT PLAYHOUSE“. Eine Geometrie für normal (1) und HD (2).
// Werkzeug: WART.K2.HDA (js/art-hd-a.js). Lädt nach art-hd-a.js; auch im Bau-Thread (js/hdworker.js).
(() => {
'use strict';
const K = window.WART && WART.K2, H = K && K.HDA; if (!K || !H) { console.warn('art-gross32: WART.K2.HDA fehlt'); return; }
const { def, P, E, lin, mulc, mixc, hash, pick } = K;
const { F: F0, TOP, G, B, CYL, T, Tt, BMP, WIN: WIN0, DOOR: DOOR0, AWN, NEON, TUBE, LAMP, CHAIN, TUB, BED, HEDGE, BUSH, TREE, BENCH, BIN, FLAG, CAR, BIKE, GABLE, ARCHWIN: ARCHWIN0, FLAT, SHED,
  gAsph, gBet, gLawn, gKies, gTile, mPutz, mKlink, rKies, VA, ttw, tw, vis, H2, GLO, GLU, HIGL, TYRE, DARK, W1 } = H;
const SN = x => Math.round(x * 2) / 2;
const F = (m, f, pl, a0, a1, z0, z1, fn, bias) => { const a = SN(a0), z = SN(z0); return F0(m, f, pl, a, a1 + (a - a0), z, z1 + (z - z0), fn, bias); };
const WIN = (m, f, pl, a, z, w, h, op) => WIN0(m, f, pl, SN(a), SN(z), SN(w), SN(h), op), DOOR = (m, f, pl, a, w, h, op) => DOOR0(m, f, pl, SN(a), SN(w), SN(h), op), ARCHWIN = (m, f, pl, a, z, w, h, op) => ARCHWIN0(m, f, pl, SN(a), SN(z), SN(w), SN(h), op);
const reg = (id, fw, fh, tops, fn) => tops.forEach((t, i) => def(i ? id + (i + 1) : id, fw, fh, t, (m, v) => { if (m.rec) return; fn(m, v, i + 1); }));
const HOLZ = lin('#b88a52'), HOLZD = lin('#7a5632'), STAHL = lin('#c8d0d6'), KORN = lin('#e0b860'), KORND = lin('#a87e34'), CONC = lin('#cfc8b8'), CONCD = lin('#a8a090');
// Text mittig auf einer Fläche (a0…a1 = Weltbereich), auf jeder Seite richtig herum
function TC(m, f, pl, a0, a1, z, s, col, op) { const w = tw(s, (op && op.size) || 1); if (WART.K2.hd.ruhe && w > a1 - a0 + 0.3) return TCt(m, f, pl, a0, a1, z + ((op && op.size) || 1) * 1.2, s, col, (op && op.glow) || 0, op && op.bias);   /* 57-SCHILD: passt nicht -> kleine Schrift -> Zeichen */  T(m, f, pl, Math.round(((a0 + a1) / 2 - w / 2) * 2) / 2, z, s, col, op); }
function TCt(m, f, pl, a0, a1, z, s, col, glow, bias) { const w = ttw(m, s); if (WART.K2.hd.ruhe && w > a1 - a0 + 0.3) return WART.K2.HDA.ZEICHEN(m, f, pl, a0, a1, z, s, col, glow, bias);  Tt(m, f, pl, Math.round(((a0 + a1) / 2 - w / 2) * 2) / 2, z, s, col, glow, bias); }
// Schildtafel quer zur Y-Achse (vorne/hinten lesbar), mit Rahmen; lines von oben; op: bg, fg, rim, glow, size
function boardY(m, x0, x1, y, z0, lines, op) { op = op || {}; if (WART.K2.hd.ruhe) { const b = Math.max(...lines.map(s => op.tiny ? ttw(m, s) : tw(s, op.size || 1))) + 2.4 - (x1 - x0); if (b > 0) { x0 -= b / 2; x1 += b / 2; } }   /* 57-SCHILD: Tafel so breit wie die Schrift */ const sz = op.size || 1, lh = 6 * sz, h = lines.length * lh + 2, bg = op.bg || P.anthr, rim = op.rim || HOLZD;
  B(m, x0, y - 0.5, z0, x1, y + 0.5, z0 + h, (o, u, vv, w, hh, f) => { const e = u < 0.6 || u > w - 0.6 || vv < 0.6 || vv > hh - 0.6; o.c = e || f === 'x' || f === 'l' ? rim : bg; o.sp = 0.15; if (!e && op.glow && (f === 'y' || f === 'b')) o.e = E(bg, op.glow * 0.25); }, o => { o.c = rim; });
  lines.forEach((s, i) => { const fg = Array.isArray(WART.K2.hd.ruhe ? op.fg && op.fg[0] : op.fg) /* 57-SCHILD: eine einzelne Farbe ist selbst eine Liste – vorher schwarze Schrift */ ? op.fg[i % op.fg.length] : op.fg || P.creme; for (const f of 'yb') TC(m, f, f === 'y' ? y + 0.5 : y - 0.5, x0, x1, z0 + 1.5 + (lines.length - 1 - i) * lh, s, fg, { size: sz, glow: op.glow, bias: 1.4 }); });
  return z0 + h; }
function boardX(m, y0, y1, x, z0, lines, op) { op = op || {}; if (WART.K2.hd.ruhe) { const b = Math.max(...lines.map(s => op.tiny ? ttw(m, s) : tw(s, op.size || 1))) + 2.4 - (y1 - y0); if (b > 0) { y0 -= b / 2; y1 += b / 2; } } const sz = op.size || 1, lh = 6 * sz, h = lines.length * lh + 2, bg = op.bg || P.anthr, rim = op.rim || HOLZD;
  B(m, x - 0.5, y0, z0, x + 0.5, y1, z0 + h, (o, u, vv, w, hh, f) => { const e = u < 0.6 || u > w - 0.6 || vv < 0.6 || vv > hh - 0.6; o.c = e || f === 'y' || f === 'b' ? rim : bg; o.sp = 0.15; if (!e && op.glow && (f === 'x' || f === 'l')) o.e = E(bg, op.glow * 0.25); }, o => { o.c = rim; });
  lines.forEach((s, i) => { const fg = Array.isArray(WART.K2.hd.ruhe ? op.fg && op.fg[0] : op.fg) /* 57-SCHILD: eine einzelne Farbe ist selbst eine Liste – vorher schwarze Schrift */ ? op.fg[i % op.fg.length] : op.fg || P.creme; for (const f of 'xl') TC(m, f, f === 'x' ? x + 0.5 : x - 0.5, y0, y1, z0 + 1.5 + (lines.length - 1 - i) * lh, s, fg, { size: sz, glow: op.glow, bias: 1.4 }); });
  return z0 + h; }
const post = (m, x, y, h, col, r) => { r = r || 0.5; B(m, x - r, y - r, 0, x + r, y + r, h, (o, u, vv) => { o.c = mulc(col, 0.9 + (vv % 2 < 0.5 ? 0.1 : 0)); }, mulc(col, 1.1)); };
// Wellblech senkrecht (Rippen alle 1,5), leicht verwittert
const mWell = (col, s, rost) => WART.K2.hd.ruhe ? WART.K2.hd.blech(col, s, rost ? undefined : 0) : (o, u, v) => { const k = ((u % 1.5) + 1.5) % 1.5, n = H2(u * 0.2, v * 0.15, s); o.c = mulc(col, (k < 0.5 ? 0.76 : k < 1 ? 1.07 : 0.95) * (0.93 + n * 0.12)); if (rost && n > 0.86 && v < 6) o.c = mixc(o.c, P.rost, 0.45); o.sp = 0.25; o.sh = 16; };
// Gleis entlang X: Schotter, Schwellen, zwei Schienen (y0 … y0+6)
function rails(m, x0, x1, y0) { TOP(m, x0, y0, x1, y0 + 6, 0.45, (o, u, v, X, Y) => { o.c = mulc(P.kies2, 0.78 + H2(X, Y, 951) * 0.25); const t = ((X % 2.2) + 2.2) % 2.2; if (t < 0.9 && Y > y0 + 0.6 && Y < y0 + 5.4) o.c = mulc(HOLZD, 0.85 + H2(X, 3, 952) * 0.2); }, 1);
  for (const yy of [y0 + 1.6, y0 + 4.4]) B(m, x0, yy - 0.25, 0.5, x1, yy + 0.25, 1, (o, u, v, w, h, f) => { o.c = f === 'y' || f === 'b' ? mulc(P.rost, 0.9) : P.blechD; }, o => { o.c = STAHL; o.sp = 0.9; o.sh = 60; }); }
// Getreide-Laster (Länge 12 entlang X, Front +X): Fahrerhaus + Kipp-Mulde mit Korn
function grainTruck(m, x, y, col, load) { const PK = window.WART && WART.PARK; if (PK && PK.laster) return PK.laster(m, x, y, col, 1, { box: lin('#9a7844'), korn: load ? 1 : 0, l0: 12 });   /* 74-REST */
  const yw = 4.4;
  B(m, x + 8.6, y + 0.2, 1.2, x + 12, y + yw - 0.2, 6.8, (o, u, vv, w, h, f) => { o.c = col; o.sp = 0.45; o.sh = 30; if (vv > 2.8 && vv < 4.6 && (f !== 'l')) { o.c = mixc(GLU, GLO, (vv - 2.8) / 1.8); o.sp = 0.9; o.sh = 60; } if (f === 'x' && vv < 1.4 && vv > 0.6 && (u < 0.9 || u > w - 0.9)) { o.c = P.nGelb; o.e = E(P.warm, 0.4); } if (f === 'x' && vv <= 0.5) { o.c = P.chrom; o.sp = 0.8; } }, mulc(col, 1.08));
  B(m, x, y, 1.6, x + 8.4, y + yw, 5.2, (o, u, vv, w, h, f) => { o.c = mulc(lin('#8a6a3a'), (u % 1.2) < 0.3 ? 0.7 : 0.95); if (vv < 0.5) o.c = P.anthr; }, (o, u, vv) => { const e = u < 0.5 || vv < 0.5 || u > 7.9 || vv > yw - 0.5; o.c = e ? mulc(lin('#8a6a3a'), 1.05) : load ? mulc(KORN, 0.85 + H2(u, vv, 953) * 0.3) : mulc(lin('#5a4a32'), 0.8); });
  B(m, x - 0.2, y + 0.3, 0.9, x + 12.2, y + yw - 0.3, 1.6, P.anthr, P.anthr);
  for (const wx of [2, 5, 10.4]) for (const wy of [y - 0.1, y + yw - 0.5]) B(m, x + wx - 1.1, wy, 0, x + wx + 1.1, wy + 0.6, 2.2, (o, u, vv, w, h, f) => { o.c = (f === 'y' || f === 'b') && Math.abs(u - 1.1) < 0.5 && Math.abs(vv - 1.1) < 0.5 ? P.chrom : TYRE; }, TYRE); }
// Pritschenwagen (Pickup, 8 lang entlang X)
function pickup(m, x, y, col, ax) { const PK = window.WART && WART.PARK; if (PK) return PK.auto(m, x, y, col, ax, 1, { form: 2 });   /* 74-MASS */
  const L = 8.2, Wd = 3.8; if (ax === 'y') { B(m, x, y, 0.9, x + Wd, y + L, 2.8, (o, u, vv, w, h, f) => { o.c = mulc(col, vv > 1.3 ? 1.06 : 0.9); o.sp = 0.5; o.sh = 30; if ((f === 'y' || f === 'b') && vv > 0.9 && vv < 1.5 && (u < 0.9 || u > w - 0.9)) { o.c = f === 'y' ? P.nGelb : P.nRot; o.e = E(o.c, 0.8); } }, (o, u, vv) => { o.c = vv < 4.4 ? mulc(lin('#3a3430'), 1) : mulc(col, 1.1); });
    B(m, x + 0.3, y + 4.6, 2.8, x + Wd - 0.3, y + 7.4, 4.8, (o, u, vv, w, h, f) => { o.c = (f === 'y' || f === 'b' || u > 0.5 && u < w - 0.5) && vv > 0.4 ? mixc(GLU, GLO, vv / h) : col; o.sp = 0.8; }, mulc(col, 1.12));
    for (const wy of [1.6, 6.6]) for (const wx of [x - 0.1, x + Wd - 0.5]) B(m, wx, y + wy - 1, 0, wx + 0.6, y + wy + 1, 2, TYRE, TYRE); return; }
  B(m, x, y, 0.9, x + L, y + Wd, 2.8, (o, u, vv, w, h, f) => { o.c = mulc(col, vv > 1.3 ? 1.06 : 0.9); o.sp = 0.5; o.sh = 30; if ((f === 'x' || f === 'l') && vv > 0.9 && vv < 1.5 && (u < 0.9 || u > w - 0.9)) { o.c = f === 'x' ? P.nGelb : P.nRot; o.e = E(o.c, 0.8); } }, (o, u) => { o.c = u < 4.4 ? mulc(lin('#3a3430'), 1) : mulc(col, 1.1); });
  B(m, x + 4.6, y + 0.3, 2.8, x + 7.4, y + Wd - 0.3, 4.8, (o, u, vv, w, h, f) => { o.c = (f === 'x' || f === 'l' || u > 0.5 && u < w - 0.5) && vv > 0.4 ? mixc(GLU, GLO, vv / h) : col; o.sp = 0.8; }, mulc(col, 1.12));
  for (const wx of [1.6, 6.6]) for (const wy of [y - 0.1, y + Wd - 0.5]) B(m, x + wx - 1, wy, 0, x + wx + 1, wy + 0.6, 2, TYRE, TYRE); }
// Leiter an einer Wand (Seite f, Ebene pl, Position a)
function ladder(m, f, pl, a, z0, z1, col) { for (const da of [0, 1.5]) F(m, f, pl + (f === 'y' || f === 'x' ? 0.4 : -0.4), a + da, a + da, z0, z1, o => { o.c = col; o.sp = 0.5; }, 0.6);
  for (let z = z0 + 0.5; z < z1; z += 1.5) F(m, f, pl + (f === 'y' || f === 'x' ? 0.4 : -0.4), a, a + 1.5, z, z, o => { o.c = col; o.sp = 0.5; }, 0.6); }

// =====================================================================================================
// ---------- Getreidespeicher „FOGWICK VALLEY CO-OP“ (6×4): Holz-Elevator mit Durchfahrt, Waage + Büro, Gleis → 2 Blechsilos, Förderband → Betonsilos mit Galerie, Güterwagen
// ---------- → Feed & Seed-Laden, Preistafel, Leuchtfeuer, Fahnen, Lichter ----------
// =====================================================================================================
// Rundsilo aus Blech: waagrechte Wellen, Kegeldach mit Haube, Leiter, Lüfter
function steelBin(m, cx, cy, r, h, sd) { CYL(m, cx, cy, r, 0.4, h, (o, u, vv) => { const k = vv % 1; o.c = mulc(STAHL, (k < 0.5 ? 0.82 : 1.02) * (0.86 + 0.2 * Math.cos(u / r * 1.2 + 0.5))); if (vv < 1.2) o.c = mulc(CONCD, 0.95); if (Math.abs(vv - h * 0.5) < 0.3 || Math.abs(vv - h * 0.25) < 0.3 || Math.abs(vv - h * 0.75) < 0.3) o.c = mulc(STAHL, 0.7); o.sp = 0.7; o.sh = 40; }, 0);
  m.cone(cx, cy, r + 0.6, 1.4, h, r * 0.62, (o, t, fr) => { const rib = Math.floor(t / 6.2832 * 28) % 2; o.c = mulc(STAHL, (rib ? 0.9 : 1.06) * (1 - fr * 0.1)); o.sp = 0.7; o.sh = 40; });
  CYL(m, cx, cy, 1.4, h + r * 0.62, h + r * 0.62 + 1.4, mulc(STAHL, 0.9), mulc(STAHL, 1.1)); m.cone(cx, cy, 1.8, 0.3, h + r * 0.62 + 1.4, 1, o => { o.c = mulc(STAHL, 1.05); o.sp = 0.7; });
  void sd; }
// Betonsilo: Schalungsringe, Schmutzstreifen unter dem Rand, flacher Deckel mit Brüstung
function concSilo(m, cx, cy, r, h, sd) { CYL(m, cx, cy, r, 0.4, h, (o, u, vv) => { const k = vv % 3, n = H2(u * 0.4, vv * 0.3, sd); o.c = mulc(CONC, (k < 0.5 ? 0.86 : 0.97) * (0.9 + n * 0.12) * (0.88 + 0.18 * Math.cos(u / r * 1.2 + 0.5))); if (vv > h - 4 && n > 0.45) o.c = mulc(o.c, 0.86); if (vv < 1) o.c = mulc(CONCD, 0.9); o.sp = 0.08; }, (o, dx, dy) => { const d = Math.hypot(dx, dy); o.c = d > r - 0.6 ? mulc(CONC, 1.08) : mulc(CONCD, 0.96 + H2(dx, dy, sd) * 0.08); }); }
// Holz-Elevator mit Wellblech-Verkleidung (Kasten x0…x1, y0…y1, Höhe zh) + Kopfhaus mit Satteldach (First entlang Y)
function elevator(m, x0, y0, x1, y1, zh, col, trim, lv) { const wall = mWell(col, 961, lv < 4);
  B(m, x0, y0, 0, x1, y1, zh, (o, u, vv, w, h, f) => { wall(o, u, vv); if (vv < 1.5) o.c = mulc(CONCD, 0.9 + H2(u, vv, 962) * 0.1); if (vv > h - 1.2) o.c = trim; if (Math.abs(vv - 20) < 0.5 || Math.abs(vv - 40) < 0.5) o.c = mulc(col, 0.7); }, (o, u, vv, X, Y) => { o.c = mulc(col, 0.78); });
  // Kopfhaus (Cupola) quer: Satteldach mit First entlang Y → Giebel vorne/hinten
  const hx0 = x0 + 5, hx1 = x1 - 5, hy0 = y0 + 3, hy1 = y1 - 3, hz = zh + 10;
  B(m, hx0, hy0, zh, hx1, hy1, hz, (o, u, vv, w, h) => { wall(o, u, vv + zh); if (vv > h - 1) o.c = trim; }, 0);
  for (const [f, pl] of [['y', hy1], ['b', hy0]]) { WIN(m, f, pl, (hx0 + hx1) / 2 - 1.5, zh + 3, 3, 4, { fr: trim, lit: 0.5 }); }
  for (const [f, pl] of [['x', hx1], ['l', hx0]]) WIN(m, f, pl, (hy0 + hy1) / 2 - 1.5, zh + 3, 3, 4, { fr: trim, lit: 0.4 });
  // Satteldach: First entlang Y (GABLE hat First entlang X → Dach auf der Seite selbst bauen)
  const rise = 5, hw = (hx1 - hx0) / 2, xm = (hx0 + hx1) / 2, ov = 1, s = rise / hw;
  for (let X = hx0 - ov; X <= hx1 + ov + 1e-6; X += m.K > 2 ? 0.125 : m.K > 1 ? 0.25 : 0.5) { const Z = hz + rise * (1 - Math.abs(X - xm) / hw); for (let Y = hy0 - ov; Y <= hy1 + ov + 1e-6; Y += m.h5) { const o = m.reset(); const sl = Math.floor((Y - hy0) / 1.5) % 2; o.c = mulc(P.zGrau, sl ? 0.9 : 1.02); o.sp = 0.3; o.sh = 20; o.bias = 0.3; if (Y < hy0 || Y > hy1 || X < hx0 || X > hx1) o.noH = true; m.put(X, Y, Z, X >= xm ? s : -s, 0, 1); } }
  for (const [f, pl] of [['y', hy1], ['b', hy0]]) F(m, f, pl, hx0, hx1, hz, hz + rise, (o, u, vv, w) => { if (vv > rise * (1 - Math.abs(u - hw) / hw) + 0.01) { o.skip = true; return; } wall(o, u, vv + hz); }, 0);
  for (let Y = hy0 - ov; Y <= hy1 + ov; Y += m.h5) { const o = m.reset(); o.c = mulc(P.zGrau, 1.25); o.bias = 0.5; o.noH = true; m.put(xm, Y, hz + rise + 0.4, 0, 0, 1); }
  return hz + rise; }
reg('kornspeicher', 6, 4, [88, 90, 92, 98], (m, v, lv) => {
  const col = pick(v, [lin('#a8402e'), lin('#d8d4c8'), lin('#5a7a5a'), lin('#8a9aa6')]), trim = pick(v, [P.creme, lin('#a8402e'), P.creme, P.weiss]), lett = pick(v, [P.weiss, lin('#a8402e'), P.weiss, lin('#2a3a5a')]);
  const ac = pick(v, [lin('#2c6a3a'), lin('#c8902a'), lin('#c8402c'), lin('#2c5c8a')]);
  const ex0 = 32, ex1 = 58, ey0 = 14, ey1 = 34, zh = 56;
  // Boden: Gleis hinten, Kies-Hof, Asphalt-Zufahrt vorne, Wiese an den Rändern
  G(m, 0.5, 0.5, 95.5, 63.5, (o, u, vv, X, Y) => { if (Y < 9.5) { gKies(971)(o, u, vv, X, Y); o.c = mulc(o.c, 0.9); return; } if (Y > 60 || X > 92 || (X < 4 && Y > 40)) { gLawn(972)(o, u, vv, X, Y); return; }
    if (Y > 46 && X > 30 && X < 58) { gAsph(973)(o, u, vv, X, Y); if (Math.abs(X - 44) < 0.4 && Y > 48) o.c = mixc(o.c, P.gelb, 0.6); return; } gKies(974)(o, u, vv, X, Y); if (H2(X, Y, 975) > 0.93) o.c = mixc(o.c, KORN, 0.6); });
  rails(m, 0.5, 95.5, 2);
  // Haupt-Elevator
  const ztop = elevator(m, ex0, ey0, ex1, ey1, zh, col, trim, lv);
  // Schrift vorn (über der Durchfahrt) und hinten: FOGWICK / VALLEY / CO-OP
  for (const [f, pl] of [['y', ey1], ['b', ey0]]) { const L = ['FOGWICK', 'VALLEY', 'CO-OP']; L.forEach((s, i) => TC(m, f, pl, ex0, ex1, zh - 9 - i * 7, s, lett, { bias: 1.2 })); }
  for (const [f, pl] of [['x', ex1], ['l', ex0]]) TC(m, f, pl, ey0, ey1, zh - 9, 'CO-OP', lett, { bias: 1.2 });
  // Fenster/Luken an den Seiten, Leiter rechts, Tür hinten
  for (const z of [26, 36]) { WIN(m, 'x', ex1, ey0 + 4, z, 2.5, 3, { fr: trim, lit: 0.35 }); WIN(m, 'l', ex0, ey1 - 6.5, z, 2.5, 3, { fr: trim, lit: 0.35 }); WIN(m, 'b', ey0, ex1 - 6, z, 2.5, 3, { fr: trim, lit: 0.3 }); }
  ladder(m, 'x', ex1, ey1 - 4, 2, zh, P.anthr);
  DOOR(m, 'b', ey0, ex0 + 4, 3.6, 7, { col: mulc(col, 0.75), fr: trim });
  // Abwurfrohr zum Gleis (hinten) und Staubabsaugung (Zyklon) oben
  TUBE(m, [ex0 + 12, ey0 - 0.5, zh - 6], [ex0 + 12, 5.5, 6], 0.55, P.blechD, 0.5); CYL(m, ex0 + 12, 5.5, 0.9, 4.4, 6.4, P.blechD, P.blechD);
  m.cone(ex1 - 4, ey0 + 4, 1.8, 0.4, ztop - 4, 4, o => { o.c = STAHL; o.sp = 0.7; }); CYL(m, ex1 - 4, ey0 + 4, 1.8, zh, ztop - 4, (o, u, vv) => { o.c = mulc(STAHL, 0.9 + 0.1 * Math.cos(u)); o.sp = 0.7; }, STAHL);
  // Durchfahrt (Treibhaus der Laster): offene Tore vorn und hinten, Pultdach
  { const dx0 = 36, dx1 = 54, dy0 = ey1, dy1 = 46, dh = 13, dw = (o, u, vv) => { mWell(col, 976)(o, u, vv); if (vv < 1.2) o.c = mulc(CONCD, 0.9); };
    B(m, dx0, dy0, 0, dx1, dy1, dh, (o, u, vv, w, h, f) => { dw(o, u, vv); if (f === 'y' && u > 3 && u < w - 3 && vv < 8.5) { o.c = mixc(DARK, lin('#3a2a1a'), 0.35 + vv * 0.03); o.e = vv < 1 ? null : E(P.warm, 0.12); } if ((f === 'x' || f === 'l') && u > 3 && u < w - 3 && vv > 4 && vv < 7) { o.c = mixc(GLU, GLO, 0.5); o.sp = 0.8; } }, 0);
    SHED(m, dx0 - 0.6, dy0, dx1 + 0.6, dy1 + 1.2, dh, dh + 4, (o, u, vv) => { o.c = mulc(P.zGrau, (u % 1.5) < 0.5 ? 0.84 : 1.02); o.sp = 0.35; o.sh = 20; }, trim);
    F(m, 'y', dy1, dx0 + 2, dx1 - 2, 8.5, 11, o => { o.c = trim; }, 0.3); TCt(m, 'y', dy1, dx0, dx1, 9.2, 'GRAIN DUMP', mulc(col, 0.6), 0, 1.4);
    grainTruck(m, 38.5, lv >= 2 ? 50.5 : 40, pick(v + 1, [lin('#c83a2a'), lin('#2a5a9a'), lin('#d8b040'), lin('#3a6a3a')]), 1);
    if (lv >= 2) LAMP(m, dx1 + 2, dy1 + 1.5, 9, P.warm, 0.7); }
  // Waage mit Büro (Scale House) rechts vorne
  { const ox0 = 64, ox1 = lv >= 4 ? 88 : 78, oy0 = 38, oy1 = 50, oh = 9, oc = pick(v, [P.creme, lin('#e8e0cc'), lin('#f0e8d8'), lin('#e0e4e8')]);
    const ow = (o, u, vv) => { H.mSiding ? H.mSiding(oc, 977, 1.5)(o, u, vv) : (o.c = oc); if (vv < 1) o.c = mulc(CONCD, 0.9); };
    B(m, ox0, oy0, 0, ox1, oy1, oh, ow, 0); GABLE(m, ox0, oy0, ox1, oy1, oh, 3.6, 0.8, (o, u, vv, X, Y) => K.slate(o, u, vv, X, Y, 978 + v, P.zRot, P.zRot2, P.zRot3, -1), (o, u, vv) => ow(o, u, vv), trim);
    DOOR(m, 'y', oy1, ox0 + 2, 3.4, 7, { col: ac, fr: P.weiss, glass: 1, mat: ac }); WIN(m, 'y', oy1, ox0 + 7, 2.6, 5, 3.6, { fr: P.weiss, lit: 0.8, light: 0.4, mx: 2.5 });
    WIN(m, 'x', ox1, oy0 + 3.5, 2.6, 4, 3.4, { fr: P.weiss, lit: 0.6 }); WIN(m, 'l', ox0, oy0 + 4, 2.6, 4, 3.4, { fr: P.weiss, lit: 0.6 }); WIN(m, 'b', oy0, ox0 + 4, 2.8, 4, 3, { fr: P.weiss, lit: 0.5 });
    const sz = boardY(m, ox0 + 1, ox0 + 13, oy1 + 0.8, oh + 0.6, ['SCALE'], { bg: ac, rim: P.weiss, fg: P.weiss, glow: lv >= 3 ? 1 : 0 });
    for (const px of [ox0 + 2, ox0 + 12]) post(m, px, oy1 + 0.8, oh + 0.8, P.anthr, 0.25);
    m.sign = { X: ox0 + 7, Y: oy1, Z: sz - 3, c: 'white' };
    // Waagen-Platte
    TOP(m, 58, 52, 82, 59.5, 0.6, (o, u, vv) => { const e = u < 0.6 || vv < 0.6 || u > 23.4 || vv > 6.9; o.c = e ? mulc(P.gelb, 0.9) : mulc(STAHL, 0.72 + ((u % 1) < 0.5 ? 0.06 : 0)); o.sp = e ? 0.2 : 0.6; }, 1);
    if (lv >= 4) {   // Feed & Seed: Laden-Anbau rechts, Markise, Säcke, Preistafel
      AWN(m, 'y', oy1, ox0 + 14, ox1 - 1, 7.4, 2.6, 1.4, ac, P.weiss, 2);
      WIN(m, 'y', oy1, ox0 + 15, 1.8, 7.5, 4.2, { fr: P.weiss, lit: 0.9, light: 0.5, inner: (o, u, vv) => { if (vv < 1.6) { o.c = mulc(lin('#d8c8a0'), 0.9 + ((u % 1.6) < 0.4 ? -0.15 : 0)); o.e = E(P.warm, 0.3); } } });
      B(m, ox0 + 14, oy1 + 0.6, 8.6, ox1 - 1, oy1 + 1.2, 12, (o, u, vv, w, h, f) => { const e = u < 0.6 || u > w - 0.6 || vv < 0.6 || vv > h - 0.6; o.c = e ? ac : P.creme; }, ac); for (const f of 'yb') TCt(m, f, f === 'y' ? oy1 + 1.2 : oy1 + 0.6, ox0 + 14, ox1 - 1, 9.4, 'FEED & SEED', ac, 0, 1.4);
      for (let k = 0; k < 4; k++) B(m, ox0 + 15 + k * 2.1, oy1 + 0.6, 0, ox0 + 16.8 + k * 2.1, oy1 + 2, 1.6 + (k % 2) * 0.4, (o, u, vv) => { o.c = mulc(lin('#e8dcc0'), 0.86 + H2(u, vv, 979 + k) * 0.18); if (Math.abs(vv - 0.8) < 0.25) o.c = ac; }, mulc(lin('#e8dcc0'), 1.05));
      // Preistafel (Tafel mit Kreide-Preisen): beidseitig
      { const by = 56.5, bx0 = 84, bx1 = 94; for (const px of [bx0 + 1, bx1 - 1]) post(m, px, by, 9, HOLZD, 0.35); B(m, bx0, by - 0.4, 4.5, bx1, by + 0.4, 10.5, (o, u, vv, w, h, f) => { const e = u < 0.6 || u > w - 0.6 || vv < 0.6 || vv > h - 0.6; o.c = e ? HOLZD : lin('#203028'); }, HOLZD);
        for (const f of 'yb') { const pl = f === 'y' ? by + 0.4 : by - 0.4; TCt(m, f, pl, bx0, bx1, 8.4, 'WHEAT 3.12', P.weiss, 0, 1.4); TCt(m, f, pl, bx0, bx1, 6.4, 'CORN 2.48', P.gelb, 0, 1.4); } } }
    if (lv >= 3) CHAIN(m, [ox0, oy1 + 0.4, oh], [ox1, oy1 + 0.4, oh], 0.8, 1);
    LAMP(m, ox0 - 2, oy1 + 2, 8, P.warm, 0.7); m.light(ox0 + 4, oy1 + 3, 6, 34, P.warm, 0.7, 'lamp'); }
  // Stufe 1: kleiner Holz-Anbau links; ab Stufe 3 ersetzt durch zwei Betonsilos mit Galerie
  if (lv <= 2) { const ax0 = 18, ax1 = ex0, ay0 = 16, ay1 = 32, ah = 30; B(m, ax0, ay0, 0, ax1, ay1, ah, (o, u, vv, w, h) => { mWell(mulc(col, 0.92), 980, 1)(o, u, vv); if (vv < 1.5) o.c = mulc(CONCD, 0.9); }, 0);
    SHED(m, ax0 - 0.6, ay0 - 0.6, ax1, ay1 + 0.6, ah + 4, ah, (o, u, vv) => { o.c = mulc(P.zGrau, (u % 1.5) < 0.5 ? 0.84 : 1.02); o.sp = 0.35; }, trim);
    WIN(m, 'y', ay1, ax0 + 4, 18, 2.6, 3, { fr: trim, lit: 0.35 }); WIN(m, 'l', ax0, ay0 + 6, 18, 2.6, 3, { fr: trim, lit: 0.35 }); DOOR(m, 'l', ax0, ay0 + 3, 3.4, 6.6, { col: mulc(col, 0.7), fr: trim });
    TC(m, 'l', ax0, ay0, ay1, 24, 'FEED', lett, { bias: 1.2 }); WIN(m, 'b', ay0, ax0 + 5, 18, 2.6, 3, { fr: trim, lit: 0.35 });
    for (let k = 0; k < 3; k++) B(m, ax0 - 4 + k * 0.2, 34 + k * 2.2, 0, ax0 + 2 + k * 0.2, 35.8 + k * 2.2, 1.4 + (k === 1 ? 1.4 : 0), (o, u, vv) => { o.c = mulc(lin('#e8dcc0'), 0.86 + H2(u, vv, 981 + k) * 0.2); }, mulc(lin('#e8dcc0'), 1.05)); }
  else { const sr = 6.2, sh = 50; concSilo(m, 11, 24, sr, sh, 982); concSilo(m, 24, 24, sr, sh, 983);
    B(m, 5, 21, sh, 32, 27, sh + 5, (o, u, vv, w, h, f) => { o.c = mulc(CONC, 0.95 + H2(u, vv, 984) * 0.08); if (vv > h - 0.8) o.c = trim; if ((f === 'y' || f === 'b') && vv > 1.5 && vv < 3.5 && (u % 4) > 1.5 && (u % 4) < 3.5) { o.c = mixc(GLU, GLO, 0.5); o.e = E(P.warm, 0.3); o.sp = 0.8; } }, (o, u, vv) => { o.c = mulc(P.zGrau, 0.9); });
    for (const [f, pl] of [['y', 30.2], ['b', 17.8]]) TC(m, f, pl, 5, 30, 30, 'CO-OP', mulc(CONCD, 0.55), { bias: 0.6 });
    ladder(m, 'l', 4.8, 22.5, 2, sh, P.anthr);
    // Güterwagen (Trichterwagen) auf dem Gleis
    { const wx0 = 6, wx1 = 30, wy0 = 2.2, wy1 = 7.8, wc = pick(v, [lin('#8a3a2a'), lin('#3a4a5a'), lin('#8a7a3a'), lin('#3a5a3a')]);
      B(m, wx0, wy0, 2.4, wx1, wy1, 9, (o, u, vv, w, h, f) => { o.c = mulc(wc, (u % 2.4) < 0.4 && (f === 'y' || f === 'b') ? 0.75 : 0.95); o.sp = 0.3; if (vv < 0.6) o.c = P.anthr; }, (o, u, vv) => { o.c = mulc(wc, (u % 3) < 0.5 ? 0.8 : 1.02); });
      for (const f of 'yb') TC(m, f, f === 'y' ? wy1 : wy0, wx0, wx1, 4.5, 'FVCO 1985', P.weiss, { bias: 1.2 });
      for (const bx of [wx0 + 4, wx1 - 4]) for (const by of [wy0 + 0.6, wy1 - 1.2]) B(m, bx - 2, by, 0.5, bx + 2, by + 0.6, 2.4, TYRE, TYRE); } }
  // Stufe 2+: zwei Blechsilos rechts hinten mit Förderband vom Kopfhaus
  if (lv >= 2) { const r = 6.4, bh = 22; steelBin(m, 69, 22, r, bh, 985); steelBin(m, 84, 22, r, bh, 986);
    TUBE(m, [ex1 - 3, ey0 + 10, zh + 6], [69, 22, bh + r * 0.62 + 1.6], 0.7, mulc(STAHL, 0.8), 0.6); TUBE(m, [69, 22, bh + r * 0.62 + 2.2], [84, 22, bh + r * 0.62 + 1.6], 0.6, mulc(STAHL, 0.8), 0.6);
    for (const [x0, x1] of [[ex1 - 3, 69], [69, 84]]) { const n = 4; for (let k = 1; k < n; k++) { const t = k / n, xx = x0 + (x1 - x0) * t, zz = (x0 === 69 ? bh + 8 : zh + 6 + (bh + 9 - zh - 6) * t); TUBE(m, [xx, 22, 0], [xx, 22, zz - 0.6], 0.3, P.anthr, 0.3); } } }
  if (lv >= 3) { LAMP(m, 31, 44, 10, P.warm, 0.7); TUBE(m, [24, 24, sh32()], [ex0, 24, sh32()], 0.6, mulc(STAHL, 0.8), 0.6); }
  if (lv >= 4) {   // Leuchtfeuer, Fahnen, Lichterkette Elevator, Bänke, Blumen
    { const wx0 = 64, wx1 = 90, wy0 = 2.2, wy1 = 7.8, wc = pick(v + 2, [lin('#3a4a6a'), lin('#8a3a2a'), lin('#4a5a3a'), lin('#6a4a3a')]);   // zweiter Güterwagen (Kastenwagen)
      B(m, wx0, wy0, 2.4, wx1, wy1, 10, (o, u, vv, w, h, f) => { o.c = mulc(wc, (u % 1.6) < 0.35 && (f === 'y' || f === 'b') ? 0.78 : 0.96); o.sp = 0.3; if (vv < 0.6) o.c = P.anthr; if ((f === 'y' || f === 'b') && Math.abs(u - w / 2) < 3 && vv > 0.8 && vv < h - 1) o.c = mulc(wc, (u % 1) < 0.3 ? 0.65 : 0.85); }, (o, u, vv) => { o.c = mulc(wc, 0.75 + ((u % 2) < 0.4 ? 0.1 : 0)); });
      for (const f of 'yb') TCt(m, f, f === 'y' ? wy1 : wy0, wx0, wx0 + 9, 7, 'VALLEY', P.weiss, 0, 1.2);
      for (const bx of [wx0 + 4, wx1 - 4]) for (const by of [wy0 + 0.6, wy1 - 1.2]) B(m, bx - 2, by, 0.5, bx + 2, by + 0.6, 2.4, TYRE, TYRE); }
    m.ell(ex0 + 13, ey0 + 10, ztop + 1.6, 0.9, 0.9, 0.9, o => { o.c = P.nRot; o.e = E(P.nRot, 2.4); }); m.light(ex0 + 13, ey0 + 10, ztop + 2, 40, P.nRot, 0.8, 'neon');
    FLAG(m, 60, 60.5, 0, 16, lin('#2a4a8a'), P.weiss); FLAG(m, 62.5, 60.5, 0, 14, ac, P.gelb);
    CHAIN(m, [ex0, ey1 + 0.4, 14], [ex1, ey1 + 0.4, 14], 1, 2, [P.nGelb, P.warm]);
    BENCH(m, 8, 56, 'x', HOLZ, 'b'); BENCH(m, 18, 56, 'x', HOLZ, 'b'); TUB(m, 6, 52, 3); TUB(m, 27, 52, 5); TREE(m, 7, 44, 0.9, 987); }
  else if (lv >= 2) { pickup(m, 6, 48, pick(v + 2, [lin('#3a5a8a'), lin('#8a3a2a'), lin('#c8c0a8'), lin('#4a6a3a')]), 'y'); }
  if (lv === 1) { BIN(m, 60, 36, P.zGruen); TREE(m, 7, 48, 0.85, 988); }
  if (lv >= 3) pickup(m, 86, 40, pick(v + 3, [lin('#c8b040'), lin('#3a5a8a'), lin('#8a3a2a'), lin('#4a6a3a')]), 'y');
  m.light(44, 47, 9, 48, P.warm, 0.6, 'lamp'); m.door = [(64 + 3.7) / 16, 51 / 16];
  function sh32() { return 50 + 2.5; }
});

// =====================================================================================================
// ---------- Kaufhaus „HARMON'S“ (6×4): zweistöckiges Backstein-Kaufhaus mit Schaufenstern → Markisen, Vordach, Fahnen, Wassertank → 3. Stock + Uhrturm, große Lettern
// ---------- → Imbiss-Theke „LUNCH“ als Anbau, Leuchtschrift auf dem Dach, Lichterketten ----------
// =====================================================================================================
const KLEID = [lin('#c8342c'), lin('#2c6cc0'), lin('#f0c82c'), lin('#e9a0b0'), lin('#5aa860'), lin('#9a7ad0'), lin('#2a2a3a'), lin('#e07a2a'), lin('#2ab0b0')];
// Schaufenster-Inhalt: kind 0 = Mode (Puppen), 1 = Spielwaren (Kisten, Teddy), 2 = Haushalt (Lampen, Töpfe), 3 = Bücher/Platten
const inShop = (kind, sd) => (o, u, vv, w, h) => { o.e = E(P.warm, 0.5); if (vv < 0.8) { o.c = mulc(P.creme, 0.8); return; }
  if (kind === 0) { const k = ((u - 1) % 3.4 + 3.4) % 3.4, i = Math.floor((u - 1) / 3.4); if (u > 1 && u < w - 1) { const c = pick(i * 3 + sd, KLEID);
      if (k > 0.9 && k < 2.3 && vv > 1 && vv < 5.2) { o.c = vv < 1.6 ? mulc(c, 0.7) : c; o.e = E(c, 0.35); o.sp = 0.2; return; } if (k > 1.2 && k < 2 && vv >= 5.2 && vv < 6.4) { o.c = lin('#f0d8c0'); o.e = E(P.warm, 0.3); return; } } }
  else if (kind === 1) { const k = u % 2.6, i = Math.floor(u / 2.6), r = vv % 2.6, j = Math.floor(vv / 2.6); if (j < 2 && k > 0.3 && k < 2.3 && r > 0.3 && hash(i, j, sd) > 0.25) { o.c = pick(i + j * 5 + sd, KLEID); o.e = E(o.c, 0.4); return; } if (j === 2 && k > 0.6 && k < 2 && r < 1.6 && (i + sd) % 3 === 0) { o.c = lin('#a8743a'); o.e = E(P.warm, 0.3); return; } }
  else if (kind === 2) { const k = u % 4, i = Math.floor(u / 4); if (vv < 3 && k > 0.6 && k < 3.2) { o.c = mulc(pick(i + sd, [P.chrom, lin('#c8342c'), lin('#2c8a86'), P.weiss]), 0.9); o.e = E(P.warm, 0.35); o.sp = 0.6; return; } if (k > 1.6 && k < 2 && vv >= 3 && vv < 5.5) { o.c = P.anthr; return; } if (k > 0.9 && k < 2.7 && vv >= 5.5 && vv < 6.8) { o.c = P.gelb; o.e = E(P.nGelb, 1.2); return; } }
  else { const r = vv % 2.2; if (r < 0.35) { o.c = HOLZD; return; } const c = pick(Math.floor(u / 0.7) + Math.floor(vv / 2.2) * 5 + sd, KLEID); if (r < 1.9) { o.c = mulc(c, 0.85); o.e = E(c, 0.3); return; } }
  o.c = mixc(lin('#f0dcb0'), lin('#c8a070'), clamp01(vv / h)); };
const clamp01 = x => Math.max(0, Math.min(1, x));
// Pyramidendach (Turm): mat(o, q, a) ; Grat-Spitze bei zb + rise
function pyr(m, x0, y0, x1, y1, zb, rise, ov, mat, trim) { const X0 = x0 - ov, X1 = x1 + ov, Y0 = y0 - ov, Y1 = y1 + ov, dm = Math.min(X1 - X0, Y1 - Y0) / 2, s = rise / dm, dS = m.K > 1 ? 0.25 : 0.5;
  for (let Y = Y0; Y <= Y1 + 1e-6; Y += dS) for (let X = X0; X <= X1 + 1e-6; X += dS) { const a = X - X0, b = X1 - X, c = Y - Y0, d = Y1 - Y, q = Math.min(a, b, c, d), o = m.reset(); let nx = 0, ny = 0; if (q === b) nx = s; else if (q === d) ny = s; else if (q === a) nx = -s; else ny = -s; mat(o, q, (q === a || q === b) ? Y - Y0 : X - X0); o.bias = 0.3; if (X < x0 || X > x1 || Y < y0 || Y > y1) o.noH = true; m.put(X, Y, zb + q * s, nx, ny, 1); }
  for (const f of 'yxbl') { const ya = f === 'y' || f === 'b'; F(m, f, f === 'y' ? Y1 : f === 'b' ? Y0 : f === 'x' ? X1 : X0, ya ? X0 : Y0, ya ? X1 : Y1, zb - 1, zb - 0.5, o => { o.c = trim; o.noH = true; }, 0.3); } }
// Uhr (Zifferblatt) auf einer Fläche: Mitte a, z; Radius r; Zeiger auf zehn nach zehn
function clock(m, f, pl, a, z, r, rim) { F(m, f, f === 'y' || f === 'x' ? pl + 0.3 : pl - 0.3, a - r, a + r, z - r, z + r, (o, u, vv) => { const du = u - r, dv = vv - r, d = Math.hypot(du, dv); if (d > r + 0.2) { o.skip = true; return; }
    if (d > r - 0.7) { o.c = rim; o.sp = 0.8; o.sh = 40; return; } o.c = lin('#f6f0dc'); o.e = E(P.warm, 0.6); const an = Math.atan2(dv, du); if (d > r - 1.4 && (Math.abs(((an / (Math.PI / 6)) % 1 + 1) % 1 - 0.5) > 0.38)) o.c = P.anthr;
    const h1 = Math.abs(du * Math.sin(2.6) - dv * Math.cos(2.6)) < 0.35 && du * Math.cos(2.6) + dv * Math.sin(2.6) > -0.2 && d < r * 0.55, h2 = Math.abs(du * Math.sin(0.5) - dv * Math.cos(0.5)) < 0.35 && du * Math.cos(0.5) + dv * Math.sin(0.5) > -0.2 && d < r * 0.8; if (h1 || h2 || d < 0.5) { o.c = P.anthr; o.e = null; } }, 0.5); }
// Feuertreppe an der Rückwand (Seite 'b' bei y): Podeste je Stockwerk, schräge Treppen, Geländer
function fireEscape(m, x0, x1, y, floors) { const c = P.anthr, d = 2.6; for (let i = 0; i < floors.length; i++) { const z = floors[i]; TOP(m, x0, y - d, x1, y, z, (o, u, vv) => { o.c = ((u + vv) % 1) < 0.5 ? mulc(c, 0.8) : c; o.sp = 0.4; });
    TUBE(m, [x0, y - d, z + 2.6], [x1, y - d, z + 2.6], 0.2, c, 0.4); for (let X = x0; X <= x1 + 1e-6; X += 2) TUBE(m, [X, y - d, z], [X, y - d, z + 2.6], 0.15, c); TUBE(m, [x0, y - d, z + 2.6], [x0, y, z + 2.6], 0.2, c); TUBE(m, [x1, y - d, z + 2.6], [x1, y, z + 2.6], 0.2, c);
    const zl = i ? floors[i - 1] : 3.5, xa = i % 2 ? x0 + 1 : x1 - 1, xb = i % 2 ? x1 - 4 : x0 + 4; TUBE(m, [xa, y - d / 2, z], [xb, y - d / 2, zl], 0.45, mulc(c, 1.1), 0.4); TUBE(m, [xa, y - d + 0.2, z + 2.4], [xb, y - d + 0.2, zl + 2.4], 0.15, c); } }
// Lieferwagen (Länge 11 entlang X, Front +X) mit Schrift auf beiden Seiten
function van(m, x, y, col, st, txt) { const PK = window.WART && WART.PARK; if (PK && PK.laster) return PK.laster(m, x, y, st, 1, { box: col, txt: txt ? [txt.replace("'S", '')] : null, txtC: st, l0: 11 });   /* 74-REST */
  const yw = 4.2;
  B(m, x, y, 1.2, x + 8, y + yw, 7.6, (o, u, vv, w, h, f) => { o.c = col; o.sp = 0.45; o.sh = 30; if (vv > 0.6 && vv < 1.4) o.c = st; if (f === 'l' && vv < 1.8 && (u < 0.8 || u > w - 0.8)) { o.c = P.nRot; o.e = E(P.nRot, 0.4); } }, mulc(col, 1.06));
  B(m, x + 8, y + 0.1, 1.2, x + 11, y + yw - 0.1, 5.4, (o, u, vv, w, h, f) => { o.c = col; o.sp = 0.45; if (vv > 0.6 && vv < 1.4) o.c = st; if (vv > 2.2 && vv < 3.8 && (f === 'x' || ((f === 'y' || f === 'b') && u > 0.4 && u < w - 0.8))) { o.c = mixc(GLU, GLO, (vv - 2.2) / 1.6); o.sp = 0.9; } if (f === 'x' && vv < 1.6 && vv > 0.7 && (u < 0.9 || u > w - 0.9)) { o.c = P.nGelb; o.e = E(P.warm, 0.4); } }, mulc(col, 1.05));
  for (const wx of [2, 9]) for (const wy of [y - 0.1, y + yw - 0.5]) B(m, x + wx - 1, wy, 0, x + wx + 1, wy + 0.6, 2, (o, u, vv, w, h, f) => { o.c = (f === 'y' || f === 'b') && Math.abs(u - 1) < 0.45 && Math.abs(vv - 1) < 0.45 ? P.chrom : TYRE; }, TYRE);
  if (txt) for (const f of 'yb') TC(m, f, f === 'y' ? y + yw : y, x, x + 8, 3, txt, st, { bias: 1.2 }); }
reg('kaufhaus', 6, 4, [86, 88, 100, 112], (m, v, lv) => {
  const br1 = pick(v, [lin('#b05a3a'), lin('#c87a5a'), lin('#9a4a3a'), lin('#b8a088')]), br2 = mulc(br1, 0.78), lime = pick(v, [lin('#ece0c4'), lin('#f0e8d8'), lin('#e4d8bc'), lin('#e8e8e0')]);
  const ac = pick(v, [lin('#1e5a4a'), lin('#7a1e2a'), lin('#1e3a6a'), lin('#2a5a2a')]), ac2 = pick(v, [P.gold, P.gold, lin('#f0e0b0'), P.gold]);
  const x0 = 4, x1 = 80, y0 = 12, y1 = 44, nF = lv >= 3 ? 3 : 2, gh = 13, fh = 10, wh = gh + fh * (nF - 1), floors = []; for (let i = 1; i < nF; i++) floors.push(gh + fh * (i - 1));
  const BAYS = [[x0, 23], [23, 42], [42, 61], [61, x1]], ex0 = 37, ex1 = 47;
  // Boden: Gehweg-Platten vorne, Lieferhof hinten (Beton), rechts Parkplatz (bis Stufe 3) bzw. Imbiss-Anbau, Grünstreifen vorn
  G(m, 0.5, 0.5, 95.5, 63.5, (o, u, vv, X, Y) => { if (Y > 60.5) { gLawn(1001)(o, u, vv, X, Y); return; } if (Y < y0 && X < 82) { gBet(1002, 6)(o, u, vv, X, Y); return; }
    if (X > 82 && lv <= 3) { gAsph(1003)(o, u, vv, X, Y); if (((Y - 14) % 9 + 9) % 9 < 0.5 && Y > 14 && Y < 59) o.c = mixc(o.c, P.weiss, 0.8); return; }
    gTile(lin('#d0c4b0'), lin('#c0b4a0'), 2, 1004)(o, u, vv, X, Y); if (Y > y1 && Y < y1 + 2 && X > ex0 && X < ex1) o.c = mulc(ac, 0.9); });
  const wall = (o, u, vv, w, h, f) => { mKlink(br1, br2, 1005)(o, u, vv); if (vv < 1.5) o.c = mulc(lin('#4a4440'), 0.9 + H2(u, vv, 1006) * 0.1); if (vv > gh - 2.5 && vv < gh) o.c = mulc(lime, 0.95 + H2(u, vv, 1007) * 0.08);
    for (const z of floors) if (vv > z + fh - 0.6 && vv < z + fh) o.c = lime; if (vv > h - 2) o.c = mulc(lime, vv > h - 0.6 ? 1.06 : 0.96); };
  B(m, x0, y0, 0, x1, y1, wh, wall, 0); FLAT(m, x0, y0, x1, y1, wh, 2, (o, u, vv, X, Y) => K.F73.PAPPDACH(o, X, Y, P.kies2, 1008), o => { o.c = lime; o.sp = 0.15; });
  // Gesims vorn (springt vor)
  B(m, x0 - 0.5, y1, wh - 1.5, x1 + 0.5, y1 + 1, wh, mulc(lime, 0.92), mulc(lime, 1.08));
  // Pilaster (Kalkstein) zwischen den Feldern
  for (const px of [x0, 23, 42, 61, x1]) if (px !== 42) B(m, px - (px === x0 ? 0 : 0.75), y1, 0, px + (px === x1 ? 0 : 0.75), y1 + 0.6, wh - 1.5, (o, u, vv) => { o.c = mulc(lime, 0.9 + H2(u, vv, 1009) * 0.1); if ((vv % 3) < 0.4) o.c = mulc(lime, 0.8); }, lime);
  // Erdgeschoss: Schaufenster je Feld, Eingang in der Mitte
  BAYS.forEach(([a, b], i) => { let w0 = a + 2, w1 = b - 2; if (i === 1) w1 = ex0 - 1; if (i === 2) w0 = ex1 + 1; WIN(m, 'y', y1, w0, 1.5, w1 - w0, 8.5, { fr: ac2, frsp: 0.7, lit: 0.85, light: 0.4, inner: inShop([0, 1, 2, 3][(i + v) % 4], i + v), glow: P.warm }); });
  DOOR(m, 'y', y1, ex0, ex1 - ex0, 9, { col: ac2, fr: ac2, frsp: 0.8, glass: 2, dbl: 1, glow: P.warm, mat: ac });
  F(m, 'y', y1, ex0, ex1, 9, 10.5, (o, u, vv) => { o.c = mixc(GLU, GLO, 0.6); o.e = E(P.warm, 0.8); if ((u % 2) < 0.5) o.c = ac2; }, 0.3);
  // Obergeschosse: Fensterpaare je Feld
  for (const z of floors) for (const [a, b] of BAYS) { const cx = (a + b) / 2; for (const dx of [-5.2, 1.2]) WIN(m, 'y', y1, cx + dx, z + 2.6, 4, 6, { fr: lime, lit: hash(Math.round(cx + dx), z, 1010 + v) < 0.6 ? 0.85 : 0.2, my: 4, sill: lime }); }
  // Seiten und Rückseite
  for (const z of floors) { for (let wy = y0 + 4; wy + 4 < y1 - 2; wy += 8) { WIN(m, 'x', x1, wy, z + 2.6, 4, 6, { fr: lime, lit: 0.6, sill: lime }); } for (let wx = x0 + 30; wx + 4 < x1 - 2; wx += 8) WIN(m, 'b', y0, wx, z + 2.6, 4, 6, { fr: lime, lit: 0.45, sill: lime }); }
  WIN(m, 'x', x1, y0 + 4, 2, 8, 6.5, { fr: ac2, lit: 0.8, inner: inShop(2, 7) }); DOOR(m, 'x', x1, y1 - 10, 4, 8, { col: ac, fr: lime, glass: 1, mat: ac });
  // linke Seite: alte Wandreklame (verblasst) + ein Fenster je Stock vorn
  { const fade = mixc(lime, br1, 0.35), ya = y0 + 1, yb = lv >= 3 ? y1 - 12 : y1 - 1, rows = lv >= 3 ? ['SINCE', '1921'] : ['HARMON\'S', 'SINCE 1921'].slice(0, 1);
    rows.forEach((s2, i) => TC(m, 'l', x0, ya, yb, wh - 9 - i * 7, s2, fade, { bias: 0.8 }));
    WIN(m, 'l', x0, y1 - 8, 1.5, 6, 8, { fr: ac2, lit: 0.85, inner: inShop(0, 5) }); }
  // Rückseite: Laderampe, Rolltore, Lieferwagen, Feuertreppe, Müllcontainer
  { TOP(m, 46, 5, 78, y0, 1.6, (o, u, vv) => { o.c = mulc(P.beton, 0.92 + H2(u, vv, 1011) * 0.1); if (vv < 0.8) o.c = (Math.floor(u / 1.5) % 2) ? P.gelb : P.anthr; }); F(m, 'b', 5, 46, 78, 0, 1.6, (o, u, vv) => { o.c = mulc(P.betonD, 0.95); }, 0.2);
    F(m, 'x', 78, 5, y0, 0, 1.6, o => { o.c = mulc(P.betonD, 0.9); }, 0.2);
    for (const rx of [50, 63]) { F(m, 'b', y0, rx, rx + 9, 1.6, 9.6, (o, u, vv, w, h) => { if (u < 0.5 || u > w - 0.5 || vv > h - 0.5) { o.c = P.betonD; return; } o.c = mulc(P.blech, (vv % 0.8) < 0.3 ? 0.75 : 1); o.sp = 0.4; }, 0.25); }
    TC(m, 'b', y0, 48, 76, 11, 'DELIVERIES', lime, { bias: 1.2 });
    fireEscape(m, 10, 22, y0, floors); DOOR(m, 'b', y0, 30, 3.6, 7.5, { col: mulc(ac, 0.8), fr: lime });
    B(m, 34, 2.4, 0, 41, 6.4, 4, (o, u, vv) => { o.c = mulc(lin('#2e6a3a'), (u % 1.4) < 0.3 ? 0.75 : 0.95); o.sp = 0.3; }, o => { o.c = mulc(lin('#2e6a3a'), 0.8); });
    van(m, 58, 0.8, pick(v, [P.weiss, lin('#e8e0cc'), P.weiss, lin('#d8e4ec')]), ac, 'HARMON\'S'); }
  // Name: Stufe 1–2 Tafel auf der Attika, ab Stufe 3 große Lettern, Stufe 4 zusätzlich Leuchtschrift auf dem Dach
  const nm = 'HARMON\'S';
  if (lv <= 2) { const zt = boardY(m, 28, 56, y1 - 1, wh + 0.2, [nm], { bg: ac, rim: ac2, fg: ac2, glow: 0 }); m.sign = { X: 42, Y: y1, Z: zt - 4, c: 'gold' }; }
  else { const sz = 2, wd = tw(nm, sz), xa = Math.round((x0 + x1) / 2 - wd / 2); B(m, xa - 2, y1 - 1.2, wh + 0.5, xa + wd + 2, y1 - 0.4, wh + 13, (o, u, vv, w, h, f) => { o.c = (f === 'y' || f === 'b') ? ac : mulc(ac, 0.8); }, mulc(ac, 0.8));
    for (const f of 'yb') T(m, f, f === 'y' ? y1 - 0.4 : y1 - 1.2, xa, wh + 1.5, nm, f === 'y' ? ac2 : lime, { size: sz, glow: lv >= 4 ? 1.8 : 0, bias: 1.5 }); m.sign = { X: 42, Y: y1, Z: wh + 7, c: 'gold' };
    if (lv >= 4) m.light(42, y1 + 4, wh + 7, 60, lin('#ffd890'), 0.7, 'neon'); }
  // Stufe 2+: Markisen, Vordach mit Schrift, Fahnen, Wassertank, Bänke
  if (lv >= 2) { BAYS.forEach(([a, b], i) => { let w0 = a + 1.4, w1 = b - 1.4; if (i === 1) w1 = ex0 - 0.5; if (i === 2) w0 = ex1 + 0.5; AWN(m, 'y', y1, w0, w1, 12.4, 3, 1.6, ac, P.weiss, 2); });
    B(m, ex0 - 3, y1, 10.6, ex1 + 3, y1 + 4.2, 12.6, (o, u, vv, w, h, f) => { o.c = ac; if (f === 'y' && vv > 0.4 && vv < 1.6 && (u % 1.5) < 0.6) { o.c = P.nGelb; o.e = E(P.nGelb, 1.6); } }, mulc(ac, 1.1)); TCt(m, 'y', y1 + 4.2, ex0 - 3, ex1 + 3, 13.2, 'DEPT. STORE', ac2, 0.8, 1.3);
    for (const fx of [x0 + 6, x1 - 6]) FLAG(m, fx, y1 - 2, wh + 2, 9, ac, ac2);
    { const tx = 70, ty = 20, tz = wh + 2; for (const [dx, dy] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) TUBE(m, [tx + dx, ty + dy, wh], [tx + dx, ty + dy, tz + 5], 0.3, P.anthr); CYL(m, tx, ty, 3.6, tz + 5, tz + 12, (o, u, vv) => { o.c = mulc(HOLZ, (u % 1) < 0.25 ? 0.7 : 0.9 + H2(u, vv, 1012) * 0.12); if (Math.abs(vv - 1.5) < 0.3 || Math.abs(vv - 5) < 0.3) o.c = P.anthr; }, HOLZD); m.cone(tx, ty, 4, 0.4, tz + 12, 2.6, o => { o.c = mulc(HOLZD, 0.95); }); }
    BENCH(m, 12, 54.5, 'x', ac, 'b'); BENCH(m, 66, 54.5, 'x', ac, 'b'); TUB(m, 9, 58, 2); TUB(m, 75, 58, 4); }
  else { TUB(m, ex0 - 2, y1 + 2.2, 1); TUB(m, ex1 + 2, y1 + 2.2, 3); }
  // Dach-Technik
  B(m, 14, 18, wh, 22, 24, wh + 3, (o, u, vv) => { o.c = mulc(P.blech, (u % 1) < 0.5 ? 0.85 : 1); o.sp = 0.4; }, P.blech); B(m, 30, 16, wh, 46, 26, wh + 1.6, mulc(lime, 0.9), (o, u, vv) => { o.c = mixc(GLU, GLO, WART.K2.hd.ruhe ? 0.45 : 0.4 + ((u + vv) % 2 < 1 ? 0.2 : 0)); if (WART.K2.hd.ruhe && ((u % 4) < 0.5 || (vv % 5) < 0.5)) o.c = P.blechD; /* 57-KANTE: Scheiben mit Sprossen statt Schachbrett */ o.sp = 0.8; o.e = E(P.warm, 0.2); });
  // Stufe 3+: Uhrturm an der linken vorderen Ecke
  if (lv >= 3) { const tx0 = x0 - 1, tx1 = x0 + 11, ty0 = y1 - 11, ty1 = y1 + 1, th = wh + 14; B(m, tx0, ty0, 0, tx1, ty1, th, (o, u, vv, w, h, f) => { mKlink(br1, br2, 1013)(o, u, vv); if (vv < 1.5) o.c = mulc(lin('#4a4440'), 0.95); if ((u < 1 || u > w - 1) && vv > 1.5) o.c = mulc(lime, 0.92); if (vv > h - 1.5 || Math.abs(vv - wh) < 0.6) o.c = lime; }, 0);
    for (const [f, pl, a] of [['y', ty1, (tx0 + tx1) / 2], ['l', tx0, (ty0 + ty1) / 2], ['b', ty0, (tx0 + tx1) / 2], ['x', tx1, (ty0 + ty1) / 2]]) { clock(m, f, pl, a, wh + 7, 3.6, ac2); if (f === 'y' || f === 'l') ARCHWIN(m, f, pl, a - 2, gh + 2.5, 4, 7, { fr: lime, lit: 0.7 }); }
    pyr(m, tx0, ty0, tx1, ty1, th, 9, 0.8, (o, q, a) => { o.c = mulc(lin('#5a9a82'), (a % 2.5) < 0.5 ? 1.12 : (a % 2.5) < 1 ? 0.7 : 0.88 + q * 0.01); o.sp = 0.5; o.sh = 30; }, lime);
    TUBE(m, [(tx0 + tx1) / 2, (ty0 + ty1) / 2, th + 9], [(tx0 + tx1) / 2, (ty0 + ty1) / 2, th + 13], 0.25, ac2, 0.8); m.ell((tx0 + tx1) / 2, (ty0 + ty1) / 2, th + 13.4, 0.6, 0.6, 0.6, o => { o.c = ac2; o.sp = 0.9; }); }
  // Stufe 4: Imbiss-Anbau „LUNCH“ rechts statt Parkplatz, Lichterketten, Laternen
  if (lv >= 4) { const lx0 = x1, lx1 = 94, ly0 = 22, ly1 = y1, lh = 9; const lw = (o, u, vv, w, h) => { mPutz(lin('#f0e8d8'), 1014)(o, u, vv); if (vv > 1.5 && vv < 2.3) o.c = P.rot; if (vv > h - 1) o.c = P.rot; };
    B(m, lx0, ly0, 0, lx1, ly1, lh, lw, 0); FLAT(m, lx0, ly0, lx1, ly1, lh, 1, (o, u, vv, X, Y) => K.F73.PAPPDACH(o, X, Y, P.kies, 1015), o => { o.c = P.rot; });
    WIN(m, 'y', ly1, lx0 + 1.5, 2.5, 11, 5.5, { fr: P.chrom, frsp: 0.8, lit: 0.9, light: 0.5, inner: (o, u, vv) => { if (vv < 1.2) { o.c = P.chrom; o.sp = 0.8; return; } if (vv < 2.2 && (u % 2.2) < 1.2) { o.c = P.rot; o.e = E(P.rot, 0.3); return; } o.c = mixc(lin('#f8e8c8'), lin('#e0b880'), vv / 5); o.e = E(P.warm, 0.6); } });
    WIN(m, 'x', lx1, ly0 + 3, 2.5, 14, 5.5, { fr: P.chrom, lit: 0.9, mx: 3.5 }); DOOR(m, 'x', lx1, ly1 - 4, 3.2, 7, { col: P.rot, fr: P.chrom, glass: 2 }); WIN(m, 'b', ly0, lx0 + 3, 3, 4, 3.6, { fr: P.chrom, lit: 0.5 });
    AWN(m, 'y', ly1, lx0 + 1, lx1 - 1, 8.4, 2.4, 1.2, P.rot, P.weiss, 1.5);
    { const sx = (lx0 + lx1) / 2, zt = boardX(m, ly0 + 1, ly1 - 1, sx, lh + 0.4, ['LUNCH'], { bg: lin('#1a1a2a'), rim: P.rot, fg: P.nCyan, glow: 1.8 }); for (const py of [ly0 + 3, ly1 - 3]) post(m, sx, py, lh + 0.6, P.anthr, 0.3); m.light(sx + 3, (ly0 + ly1) / 2, zt - 3, 36, P.nCyan, 0.6, 'neon'); }
    CHAIN(m, [x0 + 1, y1 + 1, wh - 1.5], [x1 - 1, y1 + 1, wh - 1.5], 1.2, 0, [P.nGelb, P.warm, P.nPink]); }
  else { CAR(m, 84, 18, pick(v, [lin('#3a6aa8'), P.rot, lin('#d8b040'), lin('#4a7a4a')]), 'y', 1); CAR(m, 88.5, 36, pick(v + 1, [P.weiss, lin('#8a3a5a'), lin('#3a6aa8'), P.rot]), 'y', -1); if (lv >= 2) CAR(m, 84, 45, pick(v + 2, [lin('#d8b040'), lin('#3a6aa8'), P.weiss, lin('#4a7a4a')]), 'y', 1); }
  for (const lx of [x0 + 2, 33, 51, x1 - 2]) LAMP(m, lx, 58.5, 9, P.warm, 0.6);
  BIKE(m, 24, 50, P.rot, 'x'); BIKE(m, 24, 51.6, lin('#2a6ac8'), 'x'); BIN(m, 56, 51, P.zGruen);
  m.light(42, y1 + 5, 7, 60, P.warm, 0.9, 'lamp'); m.door = [42 / 16, (y1 + 1) / 16];
});

// =====================================================================================================
// ---------- Theater „THE GASLIGHT PLAYHOUSE“ (6×4): Backstein-Theater mit Giebel, Bühnenturm, Gaslaternen → Leuchtdach (Marquee) mit Glühbirnen, Kasse
// ---------- → senkrechtes Lichtschild, Pausen-Terrasse → roter Teppich, Fahnen-Banner, Kuppel, Schrift am Bühnenturm ----------
// =====================================================================================================
// Satteldach mit First entlang Y (Giebel vorne/hinten): mat(o, Abstand zum First, Y), gab(o, u, vv) für die Giebeldreiecke
function gableY(m, x0, y0, x1, y1, zb, rise, ov, mat, gab, trim) { const hw = (x1 - x0) / 2, xm = (x0 + x1) / 2, s = rise / hw;
  for (let X = x0 - ov; X <= x1 + ov + 1e-6; X += m.K > 2 ? 0.125 : m.K > 1 ? 0.25 : 0.5) { const Z = zb + rise * (1 - Math.abs(X - xm) / hw); for (let Y = y0 - ov; Y <= y1 + ov + 1e-6; Y += m.h5) { const o = m.reset(); mat(o, Math.abs(X - xm), Y, X); o.bias = 0.3; if (Y < y0 || Y > y1 || X < x0 || X > x1) o.noH = true; m.put(X, Y, Z, X >= xm ? s : -s, 0, 1); } }
  if (gab) for (const [f, pl] of [['y', y1], ['b', y0]]) F(m, f, pl, x0, x1, zb, zb + rise, (o, u, vv) => { if (vv > rise * (1 - Math.abs(u - hw) / hw) + 0.01) { o.skip = true; return; } gab(o, u, vv); }, 0);
  const ze = zb - rise * ov / hw; for (const [f, X] of [['x', x1 + ov], ['l', x0 - ov]]) F(m, f, X, y0 - ov, y1 + ov, ze - 1.2, ze - 0.4, o => { o.c = trim || P.creme; o.noH = true; }, 0.3);
  for (let Y = y0 - ov; Y <= y1 + ov; Y += m.h5) { const o = m.reset(); mat(o, 0, Y, xm); o.c = mulc(o.c, 1.3); o.bias = 0.5; o.noH = true; m.put(xm, Y, zb + rise + 0.4, 0, 0, 1); } }
// Gaslaterne: gusseiserner Mast, Laternenkasten mit warmer Flamme
function gasLamp(m, x, y, h) { CYL(m, x, y, 0.8, 0, 1, P.anthr, P.anthr); TUBE(m, [x, y, 0], [x, y, h], 0.32, P.anthr, 0.5); TUBE(m, [x - 1, y, h - 1.4], [x + 1, y, h - 1.4], 0.15, P.anthr);
  B(m, x - 0.9, y - 0.9, h, x + 0.9, y + 0.9, h + 2.4, (o, u, vv, w, hh) => { const e = u < 0.35 || u > w - 0.35; o.c = e ? P.anthr : mixc(lin('#ffe8a0'), lin('#ffb040'), vv / hh); if (!e) o.e = E(lin('#ffc060'), 1.8); o.noH = true; }, P.anthr);
  m.cone(x, y, 1.3, 0.2, h + 2.4, 1.1, o => { o.c = P.anthr; o.sp = 0.5; }); m.light(x, y, h + 1.2, 40, lin('#ffc070'), 0.75, 'lamp'); }
// Plakatkasten (an der Wand, Seite f): Rahmen, buntes Plakat
const POSTER = [[lin('#c8342c'), lin('#f0c82c')], [lin('#1e3a6a'), lin('#e9a0b0')], [lin('#2a2a3a'), lin('#5ad0e0')], [lin('#3a6a3a'), lin('#f0e8d0')]];
function poster(m, f, pl, a, z, w, h, k, rim) { const [c1, c2] = POSTER[k % POSTER.length]; F(m, f, f === 'y' || f === 'x' ? pl + 0.3 : pl - 0.3, a, a + w, z, z + h, (o, u, vv, ww, hh) => { const e = u < 0.5 || u > ww - 0.5 || vv < 0.5 || vv > hh - 0.5; if (e) { o.c = rim; o.sp = 0.8; o.sh = 40; return; }
    o.c = c1; o.e = E(P.warm, 0.35); const cx = ww / 2, cy = hh * 0.62; if (Math.hypot(u - cx, (vv - cy) * 1.2) < ww * 0.28) o.c = c2; if (vv < hh * 0.3 && vv > 1 && ((u * 2) % 2) < 1.2 && u > 1 && u < ww - 1) o.c = mixc(c2, P.weiss, 0.5); }, 0.5); }
reg('theater', 6, 4, [80, 84, 100, 106], (m, v, lv) => {
  const br1 = pick(v, [lin('#a84a3a'), lin('#8a5a4a'), lin('#b8683a'), lin('#9a4040')]), br2 = mulc(br1, 0.78), lime = pick(v, [lin('#efe2c6'), lin('#f2e6d0'), lin('#e8dcc0'), lin('#f0ead8')]);
  const ac = pick(v, [lin('#7a1a2a'), lin('#1e3a5a'), lin('#5a1a4a'), lin('#1e4a3a')]), gold = P.gold, roofC = [lin('#5a6a6a'), lin('#4a5a5a'), lin('#6a7070')];
  const fx0 = 22, fx1 = 74, fy0 = 36, fy1 = 46, fh = 30, ax0 = 18, ax1 = 78, ay0 = 14, ay1 = 36, ah = 22, tx0 = 28, tx1 = 68, ty0 = 5, ty1 = 15, th = lv >= 3 ? 42 : 38;
  // Boden: Pflaster vorn, Kies hinten, Wiese an den Rändern; Stufe 4 roter Teppich
  G(m, 0.5, 0.5, 95.5, 63.5, (o, u, vv, X, Y) => { if (Y > 61 || X < 2 || X > 94) { gLawn(1101)(o, u, vv, X, Y); return; } if (Y < fy0 && (X < ax0 - 1 || X > ax1 + 1 || Y < ay0)) { gKies(1102)(o, u, vv, X, Y); return; }
    gTile(lin('#b8aa98'), lin('#a89a88'), 1.5, 1103)(o, u, vv, X, Y); if (lv >= 4 && Y > fy1 && Y < 61 && X > 43 && X < 53) { o.c = mulc(lin('#b01a2a'), 0.9 + H2(X, Y, 1104) * 0.12); if (X < 43.6 || X > 52.4) o.c = gold; } });
  const wall = (o, u, vv, w, h) => { mKlink(br1, br2, 1105)(o, u, vv); if (vv < 1.5) o.c = mulc(lin('#5a504a'), 0.95 + H2(u, vv, 1106) * 0.08); };
  // Zuschauerhaus mit Satteldach (First entlang Y), hohe Bogenfenster an beiden Seiten
  B(m, ax0, ay0, 0, ax1, ay1, ah, (o, u, vv, w, h) => { wall(o, u, vv, w, h); if (vv > h - 1.5) o.c = lime; }, 0);
  gableY(m, ax0, ay0, ax1, ay1, ah, 9, 1, (o, d, Y, X) => { const r = Math.floor(d / 1.5) % 2; o.c = mulc(pick(Math.floor(Y / 2.2), roofC), r ? 0.92 : 1.02); o.sp = 0.2; }, (o, u, vv) => wall(o, u, vv + ah, 1, 99), lime);
  for (const [f, pl] of [['x', ax1], ['l', ax0]]) { for (let k = 0; k < 3; k++) ARCHWIN(m, f, pl, ay0 + 2.5 + k * 6.5, 6, 3.4, 11, { fr: lime, lit: 0.75, mx: 0, my: 7 }); }
  for (const [f, pl] of [['x', ax1], ['l', ax0]]) { DOOR(m, f, pl, ay0 + 21.5 - 1.5 - 3.6, 3.6, 7, { col: mulc(ac, 0.85), fr: lime }); F(m, f, f === 'x' ? pl + 0.2 : pl - 0.2, ay0 + 21.5 - 1.5 - 3.4, ay0 + 21.5 - 1.5 - 0.2, 7.6, 9, o => { o.c = P.nGruen; o.e = E(P.nGruen, 1); }, 0.5); }
  // Bühnenturm hinten: hoch, flach; Bühnentür, Kulissen-Tor
  B(m, tx0, ty0, 0, tx1, ty1, th, (o, u, vv, w, h, f) => { wall(o, u, vv, w, h); if (vv > h - 1.5) o.c = lime; if (Math.abs(vv - ah) < 0.6) o.c = mulc(lime, 0.92); }, 0); FLAT(m, tx0, ty0, tx1, ty1, th, 1.2, rKies(P.kies2, 1107), o => { o.c = lime; });
  for (const [f, pl] of [['x', tx1], ['l', tx0]]) WIN(m, f, pl, ty0 + 3.5, th - 9, 3, 4, { fr: lime, lit: 0.3 });
  DOOR(m, 'b', ty0, tx0 + 4, 3.6, 7.4, { col: ac, fr: lime, glass: 1 }); LAMP(m, tx0 + 9.5, ty0 - 1.2, 7, P.warm, 0.6);
  F(m, 'b', ty0, tx0 + 2.5, tx0 + 9.5, 8, 10.5, (o, u, vv, w, h) => { o.c = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5 ? lime : ac; }, 0.4); TCt(m, 'b', ty0, tx0 + 2.5, tx0 + 9.5, 8.5, 'STAGE', lime, 0, 1.4);
  F(m, 'b', ty0, tx1 - 16, tx1 - 4, 0, 14, (o, u, vv, w, h) => { if (u < 0.6 || u > w - 0.6 || vv > h - 0.6) { o.c = lime; return; } o.c = mulc(HOLZD, (u % 1.5) < 0.4 ? 0.75 : 0.95); if (Math.abs(u - w / 2) < 0.3) o.c = mulc(HOLZD, 0.6); }, 0.25);
  if (lv >= 3) for (const f of 'bxl') { const L = lv >= 4 ? ['GASLIGHT', 'PLAYHOUSE'] : ['GASLIGHT']; if (f === 'b') L.forEach((s2, i) => TC(m, 'b', ty0, tx0, tx1, th - 9 - i * 7, s2, lime, { bias: 1 })); }
  // Kulissen hinten (bemalte Flächen, angelehnt), Kisten
  for (let k = 0; k < (lv >= 2 ? 3 : 2); k++) { const kx = tx1 + 2 + k * 2.2, c = pick(k + v, [lin('#5a8ac8'), lin('#6aa85a'), lin('#c8a05a'), lin('#a85a7a')]); B(m, kx, 2, 0, kx + 0.8, 11, 9 - k, (o, u, vv, w, h, f) => { o.c = f === 'x' || f === 'l' ? mixc(c, P.weiss, (vv / h) * 0.4) : HOLZ; if ((f === 'x' || f === 'l') && vv < 3) o.c = mulc(lin('#4a7a3a'), 1); }, HOLZ); }
  for (let k = 0; k < 3; k++) B(m, tx0 - 12 + k * 3.4, 3 + (k % 2), 0, tx0 - 9.4 + k * 3.4, 5.6 + (k % 2), 2.6, (o, u, vv) => { o.c = mulc(HOLZ, (vv % 1.3) < 0.3 ? 0.7 : 0.95); }, HOLZ);
  // Fassade (Foyer) mit Giebel, Bogenfenstern, drei Türen, Plakatkästen
  const fw = (o, u, vv, w, h, f) => { wall(o, u, vv, w, h); if (vv > 12 && vv < 14.5) o.c = mulc(lime, 0.95 + H2(u, vv, 1108) * 0.08); if (vv > h - 2) o.c = lime; if (f === 'y' && (u < 1.5 || u > w - 1.5) && vv > 1.5) o.c = mulc(lime, 0.92 + ((vv % 2.4) < 0.4 ? -0.12 : 0)); };
  B(m, fx0, fy0, 0, fx1, fy1, fh, fw, (o, u, vv) => { o.c = mulc(lime, 0.86); });
  { const pr = 8, hw = (fx1 - fx0) / 2; F(m, 'y', fy1, fx0, fx1, fh, fh + pr, (o, u, vv) => { const top = pr * (1 - Math.abs(u - hw) / hw); if (vv > top + 0.01) { o.skip = true; return; } o.c = vv > top - 1.2 ? lime : mulc(lime, 0.9 + H2(u, vv, 1109) * 0.08); const d = Math.hypot(u - hw, vv - 3.4); if (d < 2.6) { o.c = d < 2 ? mixc(GLU, GLO, 0.5) : gold; if (d < 2) o.e = E(P.warm, 0.7); } }, 0);
    F(m, 'b', fy0, fx0, fx1, fh, fh + pr, (o, u, vv) => { const top = pr * (1 - Math.abs(u - hw) / hw); if (vv > top + 0.01) { o.skip = true; return; } o.c = mulc(lime, 0.88); }, 0);
    for (let X = fx0; X <= fx1 + 1e-6; X += 0.5) { const Z = fh + pr * (1 - Math.abs(X - (fx0 + fx1) / 2) / hw); TOP(m, X, fy0, X + 0.5, fy1, Z, (o, u, vv) => { o.c = mulc(roofC[0], 0.95); }); } }
  // Name: Tafel über den Bogenfenstern, darunter PLAYHOUSE (fein)
  { const zt = 23; F(m, 'y', fy1, fx0 + 8, fx1 - 8, zt - 0.5, zt + 6.5, (o, u, vv, w, h) => { const e = u < 0.6 || u > w - 0.6 || vv < 0.6 || vv > h - 0.6; o.c = e ? gold : ac; if (!e && lv >= 3) o.e = E(ac, 0.3); }, 0.3);
    TC(m, 'y', fy1, fx0, fx1, zt + 0.5, 'GASLIGHT', lv >= 3 ? lin('#ffe8b0') : lime, { glow: lv >= 3 ? 1.4 : 0, bias: 1.4 }); TCt(m, 'y', fy1, fx0, fx1, 12.2, 'THE  PLAYHOUSE', ac, 0, 1.3);
    m.sign = { X: (fx0 + fx1) / 2, Y: fy1, Z: zt + 3, c: 'gold' }; }
  for (const k of [0, 1, 2]) ARCHWIN(m, 'y', fy1, fx0 + 13 + k * 10.5, 15, 4, 7, { fr: lime, lit: 0.85, light: 0.3 });
  for (const k of [0, 1]) WIN(m, 'y', fy1, k ? fx1 - 7 : fx0 + 3.5, 15.5, 3.5, 5.5, { fr: lime, lit: 0.7 });
  for (const k of [0, 1, 2]) DOOR(m, 'y', fy1, 36 + k * 9, 6, 8.6, { col: ac, fr: gold, frsp: 0.7, glass: 1, dbl: 1, glow: P.warm, mat: k === 1 ? ac : null });
  for (const k of [0, 1, 2]) F(m, 'y', fy1, 36 + k * 9, 42 + k * 9, 8.6, 11, (o, u, vv) => { o.c = (u % 1.5) < 0.4 ? gold : mixc(GLU, GLO, 0.5); if ((u % 1.5) >= 0.4) o.e = E(P.warm, 0.8); }, 0.3);
  poster(m, 'y', fy1, 26, 2.2, 5, 7.5, v, gold); poster(m, 'y', fy1, 65, 2.2, 5, 7.5, v + 1, gold);
  for (const [f, pl] of [['x', fx1], ['l', fx0]]) { WIN(m, f, pl, fy0 + 3, 15.5, 4, 5.5, { fr: lime, lit: 0.6 }); poster(m, f, pl, fy0 + 3, 2.2, 4.5, 7, v + 2, gold); }
  // Gaslaternen vor dem Eingang (ab Stufe 4 eine ganze Reihe)
  for (const gx of lv >= 4 ? [24, 34, 62, 72] : [31, 65]) gasLamp(m, gx, 52, 9);
  // Stufe 2+: Leuchtdach (Marquee) mit Glühbirnen-Rand und Programm, Kasse rechts
  if (lv >= 2) { const mx0 = 33, mx1 = 63, my0 = fy1, my1 = fy1 + 6, mz = 11.5, mh = 7;
    B(m, mx0, my0, mz, mx1, my1, mz + mh, (o, u, vv, w, h, f) => { if (f === 'b') { o.c = lime; return; } if (vv < 1 || vv > h - 1) { o.c = ac; if (((u + 0.25) % 1.5) < 0.5 || (m.K === 1 && Math.floor(u) % 2)) { o.c = mixc(P.nGelb, W1, 0.4); o.e = E(P.nGelb, 2.2); } return; } o.c = P.weiss; o.e = E(P.warm, 0.8); }, o => { o.c = mulc(ac, 0.85); });
    for (let X = mx0 + 1; X < mx1; X += 1.5) { const o = m.reset(); o.c = mixc(P.nGelb, W1, 0.4); o.e = E(P.nGelb, 2); o.noH = true; m.put(X, my1 - 0.5, mz - 0.3, 0, 0, -1); }
    { const L = ['TONIGHT 8 PM', lv >= 3 ? 'MOON FOLLIES' : 'FOG ON THE POND']; for (const f of 'yxl') L.forEach((s2, i) => { const lo = f === 'y' ? mx0 : my0, hi = f === 'y' ? mx1 : my1, pl = f === 'y' ? my1 : f === 'x' ? mx1 : mx0, Wt = ttw(m, s2); if (Wt > hi - lo - 1) return; Tt(m, f, pl, VA(f, lo, hi, Math.round((hi - lo - Wt)) / 2, Wt), mz + mh - 1 - (i + 1) * 2.6 + (m.K > 1 ? 0.5 : 1), s2, DARK, 0, 1.2); }); }
    m.light((mx0 + mx1) / 2, my1 + 3, mz, 56, P.nGelb, 0.7, 'neon');
    // Kasse (Box Office) rechts vorne
    { const kx0 = 79, kx1 = 88, ky0 = 48, ky1 = 56, kh = 8; B(m, kx0, ky0, 0, kx1, ky1, kh, (o, u, vv, w, h, f) => { o.c = mulc(ac, vv < 1 ? 0.7 : 1); if (vv > h - 0.8) o.c = gold; if ((f === 'y' || f === 'l') && vv > 3 && vv < 6.5 && u > 1.2 && u < w - 1.2) { o.c = mixc(GLU, GLO, 0.5); o.e = E(P.warm, 0.9); o.sp = 0.8; } }, (o) => { o.c = gold; });
      m.cone((kx0 + kx1) / 2, (ky0 + ky1) / 2, 5.4, 0.5, kh, 3, (o, t, fr) => { o.c = (Math.floor(t / 6.2832 * 12) % 2) ? ac : lime; o.sp = 0.2; });
      TCt(m, 'y', ky1, kx0, kx1, 6.8, 'TICKETS', gold, 0.6, 1.3); TCt(m, 'l', kx0, ky0, ky1, 6.8, 'TICKETS', gold, 0.6, 1.3); m.light((kx0 + kx1) / 2, ky1 + 2, 5, 30, P.warm, 0.6, 'lamp'); } }
  // Stufe 3+: senkrechtes Lichtschild GASLIGHT (Buchstaben untereinander), Pausen-Terrasse links
  if (lv >= 3) { const bx = fx1 - 5, by0 = fy1 + 0.2, by1 = fy1 + 5.2, bz0 = 11, L = 'GASLIGHT'.split(''), bz1 = bz0 + L.length * 5.5 + 3;
    B(m, bx - 0.6, by0, bz0, bx + 0.6, by1, bz1, (o, u, vv, w, h, f) => { const e = u < 0.6 || u > w - 0.6 || vv < 0.6 || vv > h - 0.6; o.c = (f === 'y' || f === 'b') ? ac : e ? ac : lin('#1a1424'); if (e && (f === 'x' || f === 'l') && ((vv + u) % 1.5) < 0.6) { o.c = mixc(P.nGelb, W1, 0.4); o.e = E(P.nGelb, 2); } }, ac);
    L.forEach((ch, i) => { for (const f of 'xl') TC(m, f, f === 'x' ? bx + 0.6 : bx - 0.6, by0, by1, bz1 - 7 - i * 5.5, ch, lin('#ffd890'), { glow: 2, bias: 1.4 }); });
    m.light(bx + 2, by1, (bz0 + bz1) / 2, 60, lin('#ffd070'), 0.7, 'neon');
    for (const [ty, k] of [[47.5, 0], [55, 1]]) { const tx = 9 + k * 2; for (const dx of [0, 8]) { CYL(m, tx + dx, ty + 2, 1.5, 3, 3.5, P.weiss, P.weiss); TUBE(m, [tx + dx, ty + 2, 0], [tx + dx, ty + 2, 3], 0.25, P.anthr); for (const s2 of [-1, 1]) { B(m, tx + dx + s2 * 2.4 - 0.7, ty + 1.3, 1.6, tx + dx + s2 * 2.4 + 0.7, ty + 2.7, 2.1, ac, ac); } } }
    CHAIN(m, [fx0, fy1 + 0.4, 12], [4, 60, 7], 1, 1, [P.nGelb, P.warm]); post(m, 4, 60, 7.4, P.anthr, 0.35); HEDGE(m, 3, 61.2, 20, 62.6, 1.6, 1110); }
  else { BENCH(m, 6, 52, 'x', ac, 'b'); TREE(m, 10, 58, 0.85, 1111); }
  // Stufe 4: Banner an der Fassade, Kuppel mit Laterne auf dem Giebel, Absperrkordeln am Teppich, Blumen
  if (lv >= 4) { for (const bx of [fx0 + 2.6, fx1 - 4.6]) F(m, 'y', fy1 + 0.4, bx, bx + 2, 15, 28, (o, u, vv, w, h) => { o.c = vv > h - 1 || vv < 1 ? gold : (Math.floor(vv / 3) % 2 ? ac : lin('#f0e0b0')); if (vv < 1 && (u % 1) < 0.5) o.skip = true; }, 0.6);
    const cx = (fx0 + fx1) / 2, cy = (fy0 + fy1) / 2, cz = fh + 8; CYL(m, cx, cy, 3.2, fh + 3, cz + 3, (o, u) => { o.c = (u % 2) < 0.6 ? lime : mixc(GLU, GLO, 0.5); if ((u % 2) >= 0.6) o.e = E(P.warm, 0.9); }, 0); m.ell(cx, cy, cz + 3, 3.6, 3.6, 3, o => { o.c = mulc(lin('#5a9a82'), 0.95); o.sp = 0.6; o.sh = 30; }, null, cz + 3);
    TUBE(m, [cx, cy, cz + 6], [cx, cy, cz + 9], 0.25, gold, 0.8); m.ell(cx, cy, cz + 9.3, 0.6, 0.6, 0.6, o => { o.c = gold; o.sp = 0.9; }); m.light(cx, cy + 3, cz, 40, P.warm, 0.6, 'win');
    for (const sx of [42.6, 53.4]) for (let sy = 49; sy <= 59; sy += 5) { CYL(m, sx, sy, 0.5, 0, 3, gold, gold); m.ell(sx, sy, 3.3, 0.5, 0.5, 0.5, o => { o.c = gold; o.sp = 0.9; }); }
    for (const sx of [42.6, 53.4]) for (let sy = 49; sy < 59; sy += 5) TUBE(m, [sx, sy, 2.8], [sx, sy + 5, 2.8], 0.2, lin('#b01a2a'));
    TUB(m, fx0 + 1.5, fy1 + 2, 1); TUB(m, fx1 - 1.5, fy1 + 2, 4); }
  m.light((fx0 + fx1) / 2, fy1 + 5, 6, 60, P.warm, 0.8, 'lamp'); m.door = [48 / 16, (fy1 + 1) / 16];
});

})();
