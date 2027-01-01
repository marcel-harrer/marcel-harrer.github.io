// Fogwick – Grafik „Großbauten 32“, Etappe 2b (Stil wie js/art-gross32.js). Grundstück von Anfang an in Endgröße, alle vier Seiten von Hand gezeichnet.
// spielfabrik1–4 (7×5) „TUMBLEDOWN TOY WORKS“ · viehmarkt1–4 (6×5) „VALLEY STOCKYARD & AUCTION“ · tvsender1–4 (6×4) „VALLEY VISION CHANNEL 6“
// jahrmarkt1–4 (8×6) „LANTERN FAIR“ (3 = Geisterbahn, 4 = „MISTLAND“ mit Achterbahn, 32-JAHR34) · jmzirkus1–4 = mit Zirkuszelt (Gast) · jmfuchs/jmnebel/jmzfuchs/jmznebel = Mistland mit anderem Maskottchen. Eine Geometrie für normal (1) und HD (2).
// Werkzeug: WART.K2.HDA (js/art-hd-a.js). Lädt nach art-gross32.js; auch im Bau-Thread (js/hdworker.js).
(() => {
'use strict';
const K = window.WART && WART.K2, H = K && K.HDA; if (!K || !H) { console.warn('art-gross32b: WART.K2.HDA fehlt'); return; }
const { def, P, E, lin, mulc, mixc, hash, pick } = K;
const { F: F0, TOP, G, B, CYL, T, Tt, WIN: WIN0, DOOR: DOOR0, AWN, NEON, TUBE, LAMP, CHAIN, TUB, HEDGE, BUSH, TREE, BENCH, BIN, FLAG, CAR, BIKE, GABLE, ARCHWIN: ARCHWIN0, FLAT, SHED, FENCE, DISCY, BARREL, PARASOL, TABLE,
  gAsph, gBet, gLawn, gKies, gTile, mPutz, mSiding, mVSid, mKlink, rKies, ttw, tw, vis, H2, GLO, GLU, DARK, TYRE, W1 } = H;
const SN = x => Math.round(x * 2) / 2;
const F = (m, f, pl, a0, a1, z0, z1, fn, bias) => { const a = SN(a0), z = SN(z0); return F0(m, f, pl, a, a1 + (a - a0), z, z1 + (z - z0), fn, bias); };
const WIN = (m, f, pl, a, z, w, h, op) => WIN0(m, f, pl, SN(a), SN(z), SN(w), SN(h), op), DOOR = (m, f, pl, a, w, h, op) => DOOR0(m, f, pl, SN(a), SN(w), SN(h), op), ARCHWIN = (m, f, pl, a, z, w, h, op) => ARCHWIN0(m, f, pl, SN(a), SN(z), SN(w), SN(h), op);
const reg = (id, fw, fh, tops, fn) => tops.forEach((t, i) => def(i ? id + (i + 1) : id, fw, fh, t, (m, v) => { if (m.rec) return; fn(m, v, i + 1); }));
const reg1 = (id, fw, fh, tops, fn) => tops.forEach((t, i) => def(id + (i + 1), fw, fh, t, (m, v) => { if (m.rec) return; fn(m, v, i + 1); }));
const HOLZ = lin('#b88a52'), HOLZD = lin('#7a5632'), STAHL = lin('#c8d0d6'), CONC = lin('#cfc8b8'), CONCD = lin('#a8a090'), STROH = lin('#d8bc6a'), ERDE = lin('#8a6a48');
const BUNT = [lin('#d8342c'), lin('#2c6cc0'), lin('#f0c02c'), lin('#3a9a4a'), lin('#e9709a'), lin('#8a5ac0'), lin('#f08a2a'), lin('#2ab0b0')];
const clamp01 = x => Math.max(0, Math.min(1, x));
// Text mittig auf einer Fläche (a0…a1 = Weltbereich)
function TC(m, f, pl, a0, a1, z, s, col, op) { const w = tw(s, (op && op.size) || 1); if (WART.K2.hd.ruhe && w > a1 - a0 + 0.3) return TCt(m, f, pl, a0, a1, z + ((op && op.size) || 1) * 1.2, s, col, (op && op.glow) || 0, op && op.bias);   /* 57-SCHILD: passt nicht -> kleine Schrift -> Zeichen */  T(m, f, pl, Math.round(((a0 + a1) / 2 - w / 2) * 2) / 2, z, s, col, op); }
function TCt(m, f, pl, a0, a1, z, s, col, glow, bias) { const w = ttw(m, s); if (WART.K2.hd.ruhe && w > a1 - a0 + 0.3) return WART.K2.HDA.ZEICHEN(m, f, pl, a0, a1, z, s, col, glow, bias);  Tt(m, f, pl, Math.round(((a0 + a1) / 2 - w / 2) * 2) / 2, z, s, col, glow, bias); }
// Schildtafel quer zur Y-Achse (vorne/hinten lesbar), Zeilen von oben; op: bg, fg, rim, glow, size, tiny
function boardY(m, x0, x1, y, z0, lines, op) { op = op || {}; if (WART.K2.hd.ruhe) { const b = Math.max(...lines.map(s => op.tiny ? ttw(m, s) : tw(s, op.size || 1))) + 2.4 - (x1 - x0); if (b > 0) { x0 -= b / 2; x1 += b / 2; } }   /* 57-SCHILD: Tafel so breit wie die Schrift */ const sz = op.size || 1, lh = op.tiny ? 4 : 6 * sz, h = lines.length * lh + 2, bg = op.bg || P.anthr, rim = op.rim || HOLZD;
  B(m, x0, y - 0.5, z0, x1, y + 0.5, z0 + h, (o, u, vv, w, hh, f) => { const e = u < 0.6 || u > w - 0.6 || vv < 0.6 || vv > hh - 0.6; o.c = e || f === 'x' || f === 'l' ? rim : bg; o.sp = 0.15; if (!e && op.glow && (f === 'y' || f === 'b')) o.e = E(bg, op.glow * 0.25); }, o => { o.c = rim; });
  lines.forEach((s, i) => { const fg = Array.isArray(WART.K2.hd.ruhe ? op.fg && op.fg[0] : op.fg) /* 57-SCHILD: eine einzelne Farbe ist selbst eine Liste – vorher schwarze Schrift */ ? op.fg[i % op.fg.length] : op.fg || P.creme; for (const f of 'yb') { const pl = f === 'y' ? y + 0.5 : y - 0.5, z = z0 + 1.5 + (lines.length - 1 - i) * lh; if (op.tiny) TCt(m, f, pl, x0, x1, z, s, fg, op.glow || 0, 1.4); else TC(m, f, pl, x0, x1, z, s, fg, { size: sz, glow: op.glow, bias: 1.4 }); } });
  return z0 + h; }
function boardX(m, y0, y1, x, z0, lines, op) { op = op || {}; if (WART.K2.hd.ruhe) { const b = Math.max(...lines.map(s => op.tiny ? ttw(m, s) : tw(s, op.size || 1))) + 2.4 - (y1 - y0); if (b > 0) { y0 -= b / 2; y1 += b / 2; } } const sz = op.size || 1, lh = op.tiny ? 4 : 6 * sz, h = lines.length * lh + 2, bg = op.bg || P.anthr, rim = op.rim || HOLZD;
  B(m, x - 0.5, y0, z0, x + 0.5, y1, z0 + h, (o, u, vv, w, hh, f) => { const e = u < 0.6 || u > w - 0.6 || vv < 0.6 || vv > hh - 0.6; o.c = e || f === 'y' || f === 'b' ? rim : bg; o.sp = 0.15; if (!e && op.glow && (f === 'x' || f === 'l')) o.e = E(bg, op.glow * 0.25); }, o => { o.c = rim; });
  lines.forEach((s, i) => { const fg = Array.isArray(WART.K2.hd.ruhe ? op.fg && op.fg[0] : op.fg) /* 57-SCHILD: eine einzelne Farbe ist selbst eine Liste – vorher schwarze Schrift */ ? op.fg[i % op.fg.length] : op.fg || P.creme; for (const f of 'xl') { const pl = f === 'x' ? x + 0.5 : x - 0.5, z = z0 + 1.5 + (lines.length - 1 - i) * lh; if (op.tiny) TCt(m, f, pl, y0, y1, z, s, fg, op.glow || 0, 1.4); else TC(m, f, pl, y0, y1, z, s, fg, { size: sz, glow: op.glow, bias: 1.4 }); } });
  return z0 + h; }
const post = (m, x, y, h, col, r) => { r = r || 0.5; B(m, x - r, y - r, 0, x + r, y + r, h, (o, u, vv) => { o.c = mulc(col, 0.9 + (vv % 2 < 0.5 ? 0.1 : 0)); }, mulc(col, 1.1)); };
// Satteldach mit First entlang Y (Giebel vorne/hinten)
function gableY(m, x0, y0, x1, y1, zb, rise, ov, mat, gab, trim) { const hw = (x1 - x0) / 2, xm = (x0 + x1) / 2, s = rise / hw;
  for (let X = x0 - ov; X <= x1 + ov + 1e-6; X += m.K > 2 ? 0.125 : m.K > 1 ? 0.25 : 0.5) { const Z = zb + rise * (1 - Math.abs(X - xm) / hw); for (let Y = y0 - ov; Y <= y1 + ov + 1e-6; Y += m.h5) { const o = m.reset(); mat(o, Math.abs(X - xm), Y, X); o.bias = 0.3; if (Y < y0 || Y > y1 || X < x0 || X > x1) o.noH = true; m.put(X, Y, Z, X >= xm ? s : -s, 0, 1); } }
  if (gab) for (const [f, pl] of [['y', y1], ['b', y0]]) F(m, f, pl, x0, x1, zb, zb + rise, (o, u, vv) => { if (vv > rise * (1 - Math.abs(u - hw) / hw) + 0.01) { o.skip = true; return; } gab(o, u, vv); }, 0);
  const ze = zb - rise * ov / hw; for (const [f, X] of [['x', x1 + ov], ['l', x0 - ov]]) F(m, f, X, y0 - ov, y1 + ov, ze - 1.2, ze - 0.4, o => { o.c = trim || P.creme; o.noH = true; }, 0.3);
  for (const [f, Y] of [['y', y1 + ov], ['b', y0 - ov]]) for (let X = x0 - ov; X <= x1 + ov + 1e-6; X += m.h5) { const Z = zb + rise * (1 - Math.abs(X - xm) / hw); for (const t of [0.5, 1]) { const o = m.reset(); o.c = mulc(trim || P.creme, t > 0.6 ? 0.85 : 1); o.bias = 0.4; o.noH = true; m.put(X, Y, Z - t, 0, f === 'y' ? 0.6 : -0.6, 0.4); } }
  for (let Y = y0 - ov; Y <= y1 + ov; Y += m.h5) { const o = m.reset(); mat(o, 0, Y, xm); o.c = mulc(o.c, 1.3); o.bias = 0.5; o.noH = true; m.put(xm, Y, zb + rise + 0.4, 0, 0, 1); } }
// Seitenwand-Dreieck/Profil (Seite f bei pl, Bereich a0…a1, Höhe über z0 = prof(Weltkoordinate))
function profil(m, f, pl, a0, a1, z0, zmax, prof, mat) { F(m, f, pl, a0, a1, z0, zmax, (o, u, vv, w) => { const A = f === 'y' || f === 'l' ? a0 + u : a1 - u; if (vv > prof(A) - z0 + 0.01) { o.skip = true; return; } mat(o, u, vv + z0); }, 0); }
// Lastwagen mit Kasten (Länge 13 entlang X, Front +X oder −X)
function truck(m, x, y, col, box, txt, txtC, dir) { const PK = window.WART && WART.PARK; if (PK && PK.laster) return PK.laster(m, x, y, col, dir, { box, txt: txt ? txt.length > 6 ? [txt.slice(0, 4), txt.slice(4)] : [txt] : null, txtC: txtC === box ? P.weiss : txtC });   /* 74-REST */
  const yw = 4.6, L = 13, fx = dir < 0 ? x : x + 9.6, bx = dir < 0 ? x + 3.4 : x;
  B(m, fx, y + 0.1, 1.2, fx + 3.4, y + yw - 0.1, 6.6, (o, u, vv, w, h, f) => { o.c = col; o.sp = 0.45; o.sh = 30; const front = dir < 0 ? 'l' : 'x'; if (vv > 3 && vv < 5 && (f === front || ((f === 'y' || f === 'b') && u > 0.4 && u < w - 0.6))) { o.c = mixc(GLU, GLO, (vv - 3) / 2); o.sp = 0.9; } if (f === front && vv < 1.6 && vv > 0.7 && (u < 0.9 || u > w - 0.9)) { o.c = P.nGelb; o.e = E(P.warm, 0.4); } }, mulc(col, 1.06));
  B(m, bx, y, 1.4, bx + 9.4, y + yw, 9, (o, u, vv, w, h, f) => { o.c = mulc(box, (vv % 2.2) < 0.25 ? 0.85 : 1); o.sp = 0.3; if (vv < 0.5) o.c = P.anthr; const back = dir < 0 ? 'x' : 'l'; if (f === back && Math.abs(u - w / 2) < 0.25) o.c = mulc(box, 0.6); if (f === back && vv > 0.6 && vv < 1.2 && (u < 0.8 || u > w - 0.8)) { o.c = P.nRot; o.e = E(P.nRot, 0.5); } }, mulc(box, 1.05));
  if (txt) for (const f of 'yb') TCt(m, f, f === 'y' ? y + yw : y, bx, bx + 9.4, 4.6, txt, txtC || col, 0, 1.3);
  for (const wx of dir < 0 ? [1.8, 9.2, 11.4] : [1.6, 3.8, 11.2]) for (const wy of [y - 0.1, y + yw - 0.5]) B(m, x + wx - 1, wy, 0, x + wx + 1, wy + 0.6, 2, (o, u, vv, w, h, f) => { o.c = (f === 'y' || f === 'b') && Math.abs(u - 1) < 0.45 && Math.abs(vv - 1) < 0.45 ? P.chrom : TYRE; }, TYRE); void L; }
// Holzkisten-Stapel
function crates(m, x, y, n, sd) { for (let k = 0; k < n; k++) { const dx = (k % 3) * 2.8, dz = Math.floor(k / 3) * 2.4, c = mulc(HOLZ, 0.85 + hash(k, sd, 3) * 0.25); B(m, x + dx, y, dz, x + dx + 2.6, y + 2.6, dz + 2.4, (o, u, vv) => { o.c = mulc(c, (vv % 1.2) < 0.25 || u < 0.3 || u > 2.3 ? 0.7 : 1); }, mulc(c, 1.08)); } }
// Rundes Spielzeug-Rad (Scheibe quer zu Y), Speichen
function wheelY(m, cx, y, cz, r, col, hub) { DISCY(m, cx, y, cz, r, 0.8, (o, du, dv, d) => { o.c = d > r - 0.7 ? mulc(col, 0.8) : (Math.abs(du) < 0.35 || Math.abs(dv) < 0.35) && d > 0.6 ? mulc(col, 0.7) : col; if (d < 0.7) o.c = hub || P.gelb; o.sp = 0.3; }, mulc(col, 0.75)); }
// ---------- Tiere (wie js/flaechen-art.js kuh/schaf, js/art-neu.js Huhn) ----------
const vno = (x, y, s) => WART.vnoise ? WART.vnoise(x, y, s) : hash(Math.floor(x), Math.floor(y), s);
function kuh(m, x, y, v, s, dreh) { s = s || 1; if (window.WART && WART.figPx < 9.5) s *= 0.85; /* 47-MASS */ const vv = v & 3, braun = vv === 1 || vv === 2, dk = braun ? lin('#8a4e2a') : lin('#22201e'), R = (a, b) => dreh ? [x + b, y - a] : [x + a, y + b];
  const fell = q => (o, t, p, X, Y, Z) => { const n = vno(X * 0.75 / s + q, (Y + Z) * 0.75 / s, 3501 + vv * 9); o.c = vv === 2 ? mulc(dk, 0.92 + n * 0.2) : n > 0.5 ? dk : lin('#f0ece2'); o.sp = 0.1; };
  for (const [lx, ly] of [[-1.1, -2.6], [1.1, -2.6], [-1.1, 2.4], [1.1, 2.4]]) { const q = R(lx * s, ly * s); m.tube([q[0], q[1], 0.5 * s], [q[0], q[1], 3.6 * s], 0.5 * s, o => { o.c = vv === 2 ? dk : lin('#e8e2d6'); }); }
  const c = R(0, 0); m.ell(c[0], c[1], 4.7 * s, (dreh ? 3.9 : 1.95) * s, (dreh ? 1.95 : 3.9) * s, 2.05 * s, fell(0));
  const t0 = R(0, -3.8 * s), t1 = R(0.3 * s, -4.3 * s); m.rod([t0[0], t0[1], 5.4 * s], [t1[0], t1[1], 2.4 * s], 0.22 * s, o => { o.c = dk; });
  const n0 = R(0, 3 * s), hd = R(0, 4.4 * s), hz = 5.6 * s; m.rod([n0[0], n0[1], 5 * s], [hd[0], hd[1], hz], 1.1 * s, fell(3)); m.ell(hd[0], hd[1], hz, 1.2 * s, 1.2 * s, 1.2 * s, (o, t, p, X, Y) => { o.c = Math.abs((dreh ? Y - hd[1] : X - hd[0])) < 0.5 * s ? lin('#f0ece2') : dk; });
  const mu = R(0, 5.5 * s); m.ell(mu[0], mu[1], hz - 0.5 * s, 0.75 * s, 0.75 * s, 0.65 * s, o => { o.c = lin('#e8b0a8'); });
  for (const sd of [-1, 1]) { const e = R(sd * 1.3 * s, 3.9 * s); m.ell(e[0], e[1], hz + 0.6 * s, 0.5 * s, 0.5 * s, 0.35 * s, o => { o.c = dk; }); } }
function schaf(m, x, y, s, schwarz, dreh) { s = (s || 1) * (window.WART && WART.figPx < 9.5 ? 0.72 : 1); /* 47-MASS */ const wo = schwarz ? lin('#3a342e') : lin('#f0ead8'), dk = schwarz ? lin('#1e1a18') : lin('#3a302a'), R = (a, b) => dreh ? [x + b, y - a] : [x + a, y + b];
  for (const [lx, ly] of [[-0.9, -1.6], [0.9, -1.6], [-0.9, 1.5], [0.9, 1.5]]) { const q = R(lx * s, ly * s); m.tube([q[0], q[1], 0], [q[0], q[1], 2.2 * s], 0.32 * s, o => { o.c = dk; }); }
  m.ell(x, y, 3.3 * s, (dreh ? 2.65 : 1.75) * s, (dreh ? 1.75 : 2.65) * s, 1.75 * s, (o, t, p, X, Y, Z) => { const n = KORN(X * 2, Y * 2 + Z * 2, 3511); o.c = mulc(wo, 0.84 + n * 0.22); o.dn = [(n - 0.5) * 1.1, (KORN(Z * 2, X * 2, 3512) - 0.5) * 1.1, 0]; });
  const h = R(0, 2.9 * s); m.ell(h[0], h[1], 3.7 * s, 0.85 * s, 0.85 * s, 0.85 * s, o => { o.c = dk; }); const k = R(0, 2.3 * s); m.ell(k[0], k[1], 4.5 * s, 0.8 * s, 0.8 * s, 0.6 * s, o => { o.c = mulc(wo, 1.04); }); }
function huhn(m, x, y, col, hahn, z0) { const k = (hahn ? 1.25 : 1) * (window.WART && WART.figPx < 9.5 ? 0.7 : 1) /* 47-MASS */; z0 = z0 || 0; m.ell(x, y, z0 + 1.6 * k, 1.5 * k, 1.3 * k, 1.4 * k, o => { o.c = col; o.sp = 0.1; }); m.ell(x + 1.1 * k, y + 0.9 * k, z0 + 2.9 * k, 0.9 * k, 0.9 * k, 0.9 * k, o => { o.c = col; }); m.ell(x + 1.2 * k, y + 1 * k, z0 + 3.9 * k, 0.5, 0.5, 0.55, o => { o.c = P.rot; }); m.ell(x + 1.9 * k, y + 1.6 * k, z0 + 2.7 * k, 0.45, 0.45, 0.3, o => { o.c = P.gelb; }); m.ell(x - 1.3 * k, y - 0.9 * k, z0 + 2.4 * k, 0.9 * k, 0.8 * k, 1.1 * k, o => { o.c = hahn ? P.gruen : mulc(col, 0.85); }); }
function heu(m, x, y, ax) { const a = ax === 'x'; B(m, x, y, 0, x + (a ? 4.4 : 3), y + (a ? 3 : 4.4), 2.8, (o, u, vv) => { o.c = mulc(STROH, 0.82 + H2(u * 2, vv * 2, 4101) * 0.3); if ((a ? u : vv) % 1.5 < 0.2) o.c = mulc(STROH, 0.7); }, (o, u, vv) => { o.c = mulc(STROH, 0.9 + H2(u * 2, vv * 2, 4102) * 0.2); }); }

// =====================================================================================================
// ---------- Spielzeugfabrik „TUMBLEDOWN TOY WORKS“ (7×5): Backstein-Shedhalle mit Ziergiebel, Kontor, Schornstein → Laderampe hinten, Lieferwagen, Holz-Eisenbahn
// ---------- auf dem Kontor-Dach → Wasserturm als Spielzeugtrommel, Förderbrücke → Werksladen mit Schaufenstern, Teddy-Figur, Fahnen, Lichterketten ----------
// =====================================================================================================
// Holz-Lokomotive (Spielzeug, Länge ~13 entlang X), Räder als Scheiben (vorn/hinten sichtbar)
function toyTrain(m, x, y, z, col, col2, n) { const yw = 4;
  B(m, x, y, z + 2, x + 8, y + yw, z + 6.4, (o, u, vv) => { o.c = mulc(col, (u % 2) < 0.25 ? 0.8 : 1); o.sp = 0.35; }, mulc(col, 1.08));   // Kessel
  B(m, x + 8, y - 0.2, z + 2, x + 12.6, y + yw + 0.2, z + 9.6, (o, u, vv, w, h, f) => { o.c = col2; o.sp = 0.35; if (vv > 4 && vv < 6.4 && u > 0.8 && u < w - 0.8 && (f === 'y' || f === 'b' || f === 'x')) { o.c = mixc(GLU, GLO, 0.5); o.e = E(P.warm, 0.4); } }, P.gelb);   // Führerhaus
  B(m, x + 7.6, y - 0.6, z + 9.6, x + 13, y + yw + 0.6, z + 10.4, P.gelb, P.gelb);
  CYL(m, x + 2.4, y + yw / 2, 1.1, z + 6.4, z + 9.4, P.anthr, P.anthr); CYL(m, x + 2.4, y + yw / 2, 1.6, z + 9.4, z + 10.2, P.gelb, P.gelb);   // Schlot
  m.ell(x + 5.6, y + yw / 2, z + 6.8, 1, 1, 1, o => { o.c = P.gelb; o.sp = 0.5; });
  B(m, x - 1, y + 0.6, z + 1.6, x, y + yw - 0.6, z + 3.4, P.rot, P.rot);
  for (const [wx, r] of [[2, 1.7], [5.6, 1.7], [10.2, 2.2]]) for (const wy of [y - 0.5, y + yw + 0.5]) wheelY(m, x + wx, wy, z + r, r, pick(Math.floor(wx), [lin('#2c6cc0'), lin('#d8342c'), lin('#3a9a4a')]), P.gelb);
  for (let k = 1; k <= (n || 0); k++) { const wx = x - 1 - k * 7.6, c = BUNT[(k * 3) % BUNT.length]; B(m, wx, y + 0.2, z + 2, wx + 6.6, y + yw - 0.2, z + 5.2, (o, u, vv) => { o.c = mulc(c, vv > 2.6 ? 1.1 : 0.95); }, (o, u, vv) => { o.c = hash(Math.floor(u), Math.floor(vv), k) > 0.5 ? BUNT[(k + 2) % BUNT.length] : BUNT[(k + 5) % BUNT.length]; });
    for (const wx2 of [1.4, 5.2]) for (const wy of [y - 0.3, y + yw + 0.3]) wheelY(m, wx + wx2, wy, z + 1.3, 1.3, P.anthr, P.gelb); B(m, wx + 6.6, y + 1.4, z + 2.4, wx + 7.6, y + yw - 1.4, z + 3, P.anthr, P.anthr); } }
// Teddybär (sitzend), Größe s
function teddy(m, x, y, s, col) { col = col || lin('#a8743a'); const d = mulc(col, 0.8), hell = lin('#e8c890');
  m.ell(x, y, 3.2 * s, 2.6 * s, 2.3 * s, 3 * s, o => { o.c = col; o.sp = 0.05; }); m.ell(x, y + 1.2 * s, 2.9 * s, 1.5 * s, 1.1 * s, 1.8 * s, o => { o.c = hell; });
  for (const sd of [-1, 1]) { m.ell(x + sd * 1.8 * s, y + 1.6 * s, 1 * s, 1 * s, 1.6 * s, 0.9 * s, o => { o.c = d; }); m.ell(x + sd * 2.5 * s, y + 0.6 * s, 3.6 * s, 0.8 * s, 0.9 * s, 1.5 * s, o => { o.c = d; }); }
  m.ell(x, y + 0.3 * s, 7.2 * s, 2.1 * s, 1.9 * s, 1.9 * s, o => { o.c = col; }); for (const sd of [-1, 1]) m.ell(x + sd * 1.6 * s, y, 8.8 * s, 0.8 * s, 0.5 * s, 0.8 * s, o => { o.c = d; });
  m.ell(x, y + 1.9 * s, 6.8 * s, 0.9 * s, 0.6 * s, 0.7 * s, o => { o.c = hell; }); m.ell(x, y + 2.4 * s, 7 * s, 0.35 * s, 0.25 * s, 0.3 * s, o => { o.c = P.anthr; });
  for (const sd of [-1, 1]) { const o = m.reset(); o.c = P.anthr; o.bias = 0.6; m.put(x + sd * 0.8 * s, y + 1.8 * s, 7.8 * s, sd * 0.3, 0.9, 0.2); }
  m.tube([x - 1.2 * s, y + 1.6 * s, 5.6 * s], [x + 1.2 * s, y + 1.6 * s, 5.6 * s], 0.45 * s, o => { o.c = P.rot; }); }
const SPIEL = (o, u, vv, w, h) => { o.e = E(P.warm, 0.5); if (vv < 0.8) { o.c = mulc(P.creme, 0.8); return; } const k = u % 3, i = Math.floor(u / 3), r = vv % 3, j = Math.floor(vv / 3);
  if (j < 2 && k > 0.4 && k < 2.6 && r > 0.4 && hash(i, j, 77) > 0.2) { o.c = BUNT[(i * 3 + j * 5) % BUNT.length]; o.e = E(o.c, 0.4); if (r > 2.2) o.c = mulc(o.c, 1.2); return; }
  if (j === 2 && k > 0.8 && k < 2.2 && r < 2 && (i % 3) === 1) { o.c = lin('#a8743a'); return; } o.c = mixc(lin('#f6e4bc'), lin('#d0a870'), clamp01(vv / h)); };
reg('spielfabrik', 7, 5, [62, 70, 96, 100], (m, v, lv) => {
  const br1 = pick(v, [lin('#b0583a'), lin('#a84a36'), lin('#c06a44'), lin('#9a4e3e')]), br2 = mulc(br1, 0.76), lime = pick(v, [lin('#efe2c4'), lin('#f2e8d2'), lin('#e8dcc0'), lin('#f0e6cc')]);
  const ac = pick(v, [lin('#1e6a5a'), lin('#c8342c'), lin('#2c5c9a'), lin('#d89a2a')]), ac2 = pick(v, [P.gelb, P.gelb, lin('#f0e0b0'), P.rot]), roof = lin('#5a6268');
  const x0 = 8, x1 = 74, y0 = 14, y1 = 54, wh = 13, rise = 6, teeth = [[14, 27.5], [27.5, 41], [41, 54]];
  // Boden: Pflaster-Vorplatz, Werkhof hinten (Beton), Asphalt seitlich, Wiese an den Rändern
  G(m, 0.5, 0.5, 111.5, 79.5, (o, u, vv, X, Y) => { if (Y > 76 || X < 3 || X > 109) { gLawn(4201)(o, u, vv, X, Y); return; } if (Y < 12) { gBet(4202, 6)(o, u, vv, X, Y); return; }
    if (Y > 58) { gTile(lin('#c8b8a0'), lin('#b8a890'), 2, 4203)(o, u, vv, X, Y); if (Y > 58 && Y < 60) o.c = mulc(lin('#8a7a68'), 0.95); return; } gAsph(4204)(o, u, vv, X, Y); });
  const wall = (o, u, vv) => { mKlink(br1, br2, 4205)(o, u, vv); if (vv < 1.5) o.c = mulc(lin('#4a4440'), 0.9 + H2(u, vv, 4206) * 0.1); if (Math.abs(vv - wh + 1.2) < 0.6) o.c = lime; };
  B(m, x0, y0, 0, x1, y1, wh, wall, 0);
  // Sheddach: drei Zähne, Glasbänder nach hinten (Nordlicht)
  for (const [ya, yb] of teeth) { SHED(m, x0 - 0.5, ya, x1 + 0.5, yb, wh, wh + rise, (o, u, vv) => K.F73.BLECHDACH(o, u, vv + ya, roof, 4220), lime);
    F(m, 'b', ya, x0, x1, wh, wh + rise, (o, u, vv, w) => { const k = u % 3; o.c = k < 0.5 ? lime : mixc(GLU, GLO, vv / rise); o.sp = k < 0.5 ? 0.1 : 0.9; if (k >= 0.5) o.e = E(P.warm, 0.35); }, 0.2);
    for (const [f, pl] of [['x', x1], ['l', x0]]) profil(m, f, pl, ya, yb, wh, wh + rise, Y => wh + rise * (yb - Y) / (yb - ya), (o, u, z) => wall(o, u, z)); }
  // Ziergiebel vorne (Stufengiebel) mit Schriftfeld
  { const gx0 = 18, gx1 = 64, gz = wh + 10; B(m, x0, y1 - 0.8, wh, x1, y1, wh + 2.5, wall, lime); B(m, gx0, y1 - 0.8, wh, gx1, y1, gz, (o, u, vv, w, h) => { wall(o, u, vv + wh); if (vv > h - 1) o.c = lime; }, lime);
    B(m, gx0 + 8, y1 - 0.8, gz, gx1 - 8, y1, gz + 4, (o, u, vv, w, h) => { wall(o, u, vv + gz); if (vv > h - 1) o.c = lime; }, lime);
    F(m, 'y', y1, gx0 + 2, gx1 - 2, wh + 2.5, wh + 9, (o, u, vv, w, h) => { o.c = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5 ? lime : ac; }, 0.3);
    TC(m, 'y', y1, gx0, gx1, wh + 3.5, 'TUMBLEDOWN', ac2, { bias: 1.3 }); TCt(m, 'y', y1, gx0 + 8, gx1 - 8, gz + 0.6, 'EST. 1931', lime, 0, 1.3);
    F(m, 'b', y1 - 0.8, gx0 + 2, gx1 - 2, wh + 2.5, wh + 9, (o, u, vv, w, h) => { o.c = mulc(br2, 0.95); }, 0.2);
    m.sign = { X: (gx0 + gx1) / 2, Y: y1, Z: wh + 6, c: 'gold' }; }
  // Fassade vorn: Bogenfenster, Werkstor in der Mitte
  for (let k = 0; k < 6; k++) { const a = x0 + 3 + k * 10.5; if (k === 2 || k === 3) continue; ARCHWIN(m, 'y', y1, a, 2, 6, 9, { fr: lime, lit: 0.8, mx: 2, my: 5 }); }
  DOOR(m, 'y', y1, 32, 16, 10, { col: ac, fr: lime, dbl: 1, glass: 1, glow: P.warm, mat: HOLZD }); TCt(m, 'y', y1, 30, 50, 10.6, 'TOY WORKS', lime, 0, 1.3);
  for (const [f, pl] of [['x', x1], ['l', x0]]) for (let k = 0; k < 4; k++) ARCHWIN(m, f, pl, y0 + 3 + k * 10, 2, 5, 8, { fr: lime, lit: 0.7, mx: 2.5 });
  for (let k = 0; k < 5; k++) if (k !== 1) WIN(m, 'b', y0, x0 + 4 + k * 13, 3, 6, 6, { fr: lime, lit: 0.5, mx: 3 });
  DOOR(m, 'b', y0, x0 + 18, 7, 8, { col: mulc(ac, 0.85), fr: lime, dbl: 1 });
  // Schornstein hinten links (Rauch nur im Winter? immer leicht)
  { const cx = 4.5, cy = 6, r = 2.6, h = 42; CYL(m, cx, cy, r, 0, h, (o, u, vv) => { const rw = Math.floor(vv / 0.8), b = Math.floor((u + (rw % 2) * 0.8) / 1.6); o.c = mulc(mixc(br1, br2, hash(b, rw, 4207)), (vv % 0.8) < 0.25 ? 0.78 : 0.96); if (vv > h - 2) o.c = mulc(P.anthr, 1.2); if (Math.abs(vv - 30) < 0.6 || Math.abs(vv - 33) < 0.6) o.c = lime; }, o => { o.c = DARK; });
    CYL(m, cx, cy, r + 0.4, h - 2.6, h - 2, mulc(br2, 0.9), 0); m.smoke.push([cx, cy, h + 1]); }
  // Kontor rechts (2 Geschosse), Putz, Fenster, Tür mit Vordach
  const ox0 = 78, ox1 = 104, oy0 = 26, oy1 = 58, oh = 18;
  { const ow = (o, u, vv, w, h) => { mPutz(lime, 4208)(o, u, vv); if (vv < 1.5) o.c = mulc(br2, 0.9); if (Math.abs(vv - 9) < 0.5 || vv > h - 1) o.c = mulc(br1, 0.9); };
    B(m, ox0, oy0, 0, ox1, oy1, oh, ow, 0); FLAT(m, ox0, oy0, ox1, oy1, oh, 1.4, (o, u, vv, X, Y) => K.F73.PAPPDACH(o, X, Y, P.kies2, 4209), o => { o.c = mulc(br1, 0.9); });
    for (const z of [2.5, 11.5]) { for (let k = 0; k < 3; k++) if (!(z < 5 && k === 1 && lv < 4)) WIN(m, 'y', oy1, ox0 + 2.5 + k * 8, z, 5, 5.5, { fr: ac, lit: 0.5, light: z < 5 ? 0.4 : 0, my: 2.8, sill: lime }); for (let k = 0; k < 3; k++) WIN(m, 'x', ox1, oy0 + 3 + k * 10, z, 5, 5.5, { fr: ac, lit: 0.45, my: 2.8, sill: lime }); WIN(m, 'b', oy0, ox0 + 4, z, 5, 5.5, { fr: ac, lit: 0.35 }); WIN(m, 'b', oy0, ox1 - 9, z, 5, 5.5, { fr: ac, lit: 0.35 }); }
    if (lv < 4) { DOOR(m, 'y', oy1, ox0 + 10.5, 4, 7.5, { col: ac, fr: P.weiss, glass: 1, mat: ac }); B(m, ox0 + 6.5, oy1, 7.8, ox0 + 18.5, oy1 + 3, 8.6, ac, mulc(ac, 1.1)); TCt(m, 'y', oy1 + 3, ox0 + 6.5, ox0 + 18.5, 7.9, 'OFFICE', P.weiss, 0, 1.3); }
    // Kontor-Schild an der Ecke (Ausleger, beidseitig)
    { const z = boardX(m, oy1 - 8, oy1 - 1, ox0 - 0.6, 6, ['T', 'W'], { bg: ac, rim: lime, fg: ac2 }); void z; } }
  // Holzkisten, Paletten am Rand; Laternen
  crates(m, 80, 64, lv >= 2 ? 6 : 4, 1); LAMP(m, 76, 74, 9, P.warm, 0.6); LAMP(m, 6, 74, 9, P.warm, 0.6); BIN(m, 106, 22, P.zGruen);
  // Stufe 2+: Laderampe hinten mit Vordach, Lieferwagen, Holz-Eisenbahn auf dem Kontordach
  if (lv >= 2) { TOP(m, 30, 4, 74, y0, 2, (o, u, vv) => { o.c = mulc(P.beton, 0.92 + H2(u, vv, 4210) * 0.1); if (vv < 0.8) o.c = (Math.floor(u / 1.5) % 2) ? P.gelb : P.anthr; }); F(m, 'b', 4, 30, 74, 0, 2, o => { o.c = mulc(P.betonD, 0.95); }, 0.2); F(m, 'x', 74, 4, y0, 0, 2, o => { o.c = mulc(P.betonD, 0.9); }, 0.2);
    for (const px of [32, 52, 72]) TUBE(m, [px, 5, 2], [px, 5, 11], 0.3, P.anthr, 0.4); SHED(m, 30, 4, 74, y0, 11, 12.5, (o, u, vv) => K.F73.BLECHDACH(o, u, vv, ac, 4221), lime);
    for (const rx of [36, 56]) F(m, 'b', y0, rx, rx + 10, 2, 10, (o, u, vv, w, h) => { if (u < 0.5 || u > w - 0.5 || vv > h - 0.5) { o.c = lime; return; } o.c = mulc(P.blech, (vv % 0.8) < 0.3 ? 0.75 : 1); o.sp = 0.4; }, 0.25);
    truck(m, 84, 2, pick(v, [P.weiss, lin('#e8e0cc'), P.weiss, lin('#d8e4ec')]), ac, 'TOYS', ac2, -1);
    toyTrain(m, ox0 + 9, oy0 + 12, oh + 1.4, P.rot, lin('#2c6cc0'), 0); }
  // Stufe 3+: Wasserturm als Spielzeugtrommel (hinten rechts), Förderbrücke Halle → Kontor, große Lettern auf dem Hallendach
  if (lv >= 3) { const tx = 94, ty = 12, tz = 30; for (const [dx, dy] of [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]]) TUBE(m, [tx + dx, ty + dy, 0], [tx + dx * 0.8, ty + dy * 0.8, tz], 0.4, P.anthr, 0.4);
    for (const z of [10, 20]) { TUBE(m, [tx - 3.2, ty - 3.2, z], [tx + 3.2, ty + 3.2, z + 8], 0.18, P.anthr); TUBE(m, [tx + 3.2, ty - 3.2, z], [tx - 3.2, ty + 3.2, z + 8], 0.18, P.anthr); }
    CYL(m, tx, ty, 6, tz, tz + 11, (o, u, vv) => { const k = Math.floor(u / 2.6) % 2; o.c = vv < 1.2 || vv > 9.8 ? P.gelb : k ? P.rot : P.weiss; if ((vv > 1.2 && vv < 9.8) && Math.abs(((u * 0.7 + vv) % 5.2) - 2.6) < 0.35) o.c = P.gelb; o.sp = 0.4; o.sh = 30; }, P.gelb);
    m.cone(tx, ty, 6.6, 0.6, tz + 11, 3.6, (o, t) => { o.c = Math.floor(t / 6.2832 * 12) % 2 ? lin('#2c6cc0') : mulc(lin('#2c6cc0'), 0.8); o.sp = 0.5; }); m.ell(tx, ty, tz + 15.2, 0.8, 0.8, 0.8, o => { o.c = P.gelb; o.sp = 0.8; });
    // Förderbrücke (Kasten mit Fensterband) von der Halle zum Kontor
    B(m, x1, 30, 9, ox0, 36, 14, (o, u, vv, w, h, f) => { o.c = mulc(P.blech, (u % 1.5) < 0.3 ? 0.8 : 0.98); if ((f === 'y' || f === 'b') && vv > 1.5 && vv < 3.5) { o.c = mixc(GLU, GLO, 0.5); o.e = E(P.warm, 0.5); o.sp = 0.8; } }, mulc(P.blech, 1.1));
    // große Lettern über dem Sheddach (Gerüst)
    { const sz = 2, s = 'TOYS', wd = tw(s, sz), xa = Math.round((x0 + x1) / 2 - wd / 2), yb = 31; for (const px of [xa + 2, xa + wd - 2]) TUBE(m, [px, yb, wh + 3], [px, yb, wh + 24], 0.3, P.anthr); B(m, xa - 1, yb - 0.4, wh + 12, xa + wd + 1, yb + 0.4, wh + 13, P.anthr, P.anthr);
      for (const f of 'yb') T(m, f, f === 'y' ? yb + 0.4 : yb - 0.4, xa, wh + 13.5, s, f === 'y' ? ac2 : lime, { size: sz, glow: lv >= 4 ? 1.8 : 0.6, bias: 1.5 }); if (lv >= 4) m.light((x0 + x1) / 2, yb + 4, wh + 15, 60, lin('#ffd890'), 0.6, 'neon'); } }
  // Stufe 4: Werksladen im Kontor-Erdgeschoss (Schaufenster, Markise), Teddy am Eingang, Fahnen, Lichterkette am Giebel
  if (lv >= 4) { WIN(m, 'y', oy1, ox0 + 2, 1.6, 9, 7, { fr: ac2, frsp: 0.6, lit: 0.9, light: 0.5, inner: SPIEL }); WIN(m, 'y', oy1, ox0 + 15.5, 1.6, 8.5, 7, { fr: ac2, frsp: 0.6, lit: 0.9, light: 0.5, inner: SPIEL });
    DOOR(m, 'y', oy1, ox0 + 11.2, 3.6, 7.5, { col: ac2, fr: ac2, glass: 2, glow: P.warm, mat: ac }); AWN(m, 'y', oy1, ox0 + 1, ox1 - 1, 10.2, 2.8, 1.4, ac, P.weiss, 2);
    { const z = boardY(m, ox0 + 2, ox1 - 2, oy1 + 0.6, oh + 0.4, ['FACTORY', 'STORE'], { bg: ac, rim: ac2, fg: [P.weiss, ac2], glow: 1.4, tiny: 1 }); for (const px of [ox0 + 4, ox1 - 4]) post(m, px, oy1 + 0.6, oh + 0.6, P.anthr, 0.25); void z; }
    teddy(m, ox0 - 3.5, oy1 + 5.5, 1.1, lin('#b07a40')); TUB(m, ox1 - 1, oy1 + 3, 2); TUB(m, ox0 + 1, oy1 + 7, 4);
    for (const fx of [x0 + 3, x1 - 3]) FLAG(m, fx, y1 + 2, 0, 18, ac, ac2); CHAIN(m, [20, y1 + 0.6, wh + 9.5], [62, y1 + 0.6, wh + 9.5], 1.2, 1, [P.nGelb, P.warm, P.nPink, P.nCyan]);
    BENCH(m, 60, 70, 'x', ac, 'b'); BENCH(m, 18, 70, 'x', ac, 'b'); }
  else if (lv >= 2) { CAR(m, 88, 66, pick(v, [lin('#3a6aa8'), P.rot, lin('#d8b040'), lin('#4a7a4a')]), 'x', 1); }
  if (lv <= 2) { TREE(m, 106, 70, 0.9, 4211); BUSH(m, 4, 62, 2.2, 4212); }
  else { TREE(m, 107, 72, 0.95, 4213); TUB(m, 30, 62, 3); TUB(m, 52, 62, 5); }
  m.light(40, y1 + 5, 8, 60, P.warm, 0.8, 'lamp'); m.door = [40 / 16, (y1 + 1) / 16];
});

// =====================================================================================================
// ---------- Viehmarkthalle „VALLEY STOCKYARD & AUCTION“ (6×5): rote Auktionsscheune mit Giebel, Laterne (Dachreiter), Kuhpferch, Torbogen, Viehanhänger
// ---------- → Schafpferch, Wetterfahne → Café-Anbau „SALE BARN CAFE“, Kreidetafel → überdachte Pferche, Hühnergehege, Fahnen, Lichterketten ----------
// =====================================================================================================
function pferch(m, x0, y0, x1, y1, col, tor) { const h = 4.2; FENCE(m, x0, y0, x1, y0, h, col); FENCE(m, x0, y0, x0, y1, h, col); FENCE(m, x1 - 0.5, y0, x1 - 0.5, y1, h, col);
  if (tor) { FENCE(m, x0, y1 - 0.5, tor[0], y1 - 0.5, h, col); FENCE(m, tor[1], y1 - 0.5, x1, y1 - 0.5, h, col); for (const px of tor) post(m, px, y1 - 0.25, h + 1, mulc(col, 0.8), 0.45); } else FENCE(m, x0, y1 - 0.5, x1, y1 - 0.5, h, col); }
const mStreu = s => (o, u, vv, X, Y) => { const n = H2(X, Y, s); o.c = mixc(mulc(ERDE, 0.9 + n * 0.2), STROH, n > 0.62 ? 0.65 : 0.12); };
function traenke(m, x, y, ax) { const a = ax === 'x'; B(m, x, y, 0, x + (a ? 7 : 2.4), y + (a ? 2.4 : 7), 2.2, (o, u, vv) => { o.c = mulc(P.blech, 0.85 + (u % 1 < 0.3 ? -0.1 : 0)); o.sp = 0.5; }, (o, u, vv, X, Y) => { const e = u < 0.4 || vv < 0.4 || u > (a ? 6.6 : 2) || vv > (a ? 2 : 6.6); o.c = e ? P.blech : mixc(lin('#3a6a8a'), lin('#8ac0d8'), 0.4); o.sp = e ? 0.5 : 0.9; o.sh = 50; }); }
reg('viehmarkt', 6, 5, [64, 66, 68, 72], (m, v, lv) => {
  const rot = pick(v, [lin('#a83228'), lin('#8a2a24'), lin('#b8402e'), lin('#7a3a2a')]), trim = pick(v, [P.weiss, lin('#f0e8d8'), P.weiss, lin('#e8dcc0')]), ac = pick(v, [lin('#2c5a3a'), lin('#2a4a7a'), lin('#5a3a1a'), lin('#2c5a3a')]);
  const fz = lin('#e8e0d0'), x0 = 30, x1 = 66, y0 = 10, y1 = 44, wh = 13, rise = 13, xm = (x0 + x1) / 2;
  G(m, 0.5, 0.5, 95.5, 79.5, (o, u, vv, X, Y) => { if (Y > 77 || X < 2 || X > 94) { gLawn(4301)(o, u, vv, X, Y); return; } if (X < 27 && Y > 12 && Y < 57) { mStreu(4302)(o, u, vv, X, Y); return; } if (lv >= 2 && X > 69 && Y > 42 && Y < 66) { mStreu(4303)(o, u, vv, X, Y); return; }
    gKies(4304)(o, u, vv, X, Y); o.c = mixc(o.c, ERDE, 0.25); if (Y > 46 && X > 40 && X < 56) o.c = mixc(o.c, ERDE, 0.2); });
  const wall = (o, u, vv) => { mVSid(rot, 4305, 1.5)(o, u, vv); if (vv < 1.2) o.c = mulc(lin('#5a5048'), 0.95); };
  B(m, x0, y0, 0, x1, y1, wh, (o, u, vv, w, h, f) => { wall(o, u, vv); if (u < 0.6 || u > w - 0.6 || vv > h - 0.6) o.c = trim; }, 0);
  gableY(m, x0, y0, x1, y1, wh, rise, 1.2, (o, d, Y) => { K.F73.BLECHDACH(o, Y, d, lin('#555c61'), 4320); if (d < 0.6) o.c = mulc(lin('#4a5054'), 1.2); }, (o, u, vv) => { wall(o, u, vv + wh); }, trim);
  // Giebel vorn: Schiebetor mit X-Streben, Heuboden-Luke mit Kranbalken, Schrift
  for (const [f, pl] of [['y', y1], ['b', y0]]) { const ta = xm - 7, tw0 = 14; F(m, f, pl, ta, ta + tw0, 0, 11, (o, u, vv, w, h) => { const e = u < 0.6 || u > w - 0.6 || vv > h - 0.6 || Math.abs(u - w / 2) < 0.3; const dx = (u % (w / 2)) / (w / 2), dy = vv / h, xx = Math.abs(dx - dy) < 0.07 || Math.abs(dx - (1 - dy)) < 0.07; o.c = e || xx ? trim : mulc(rot, 0.88 + (u % 1.5 < 0.3 ? -0.1 : 0)); }, 0.3);
    F(m, f, pl, xm - 3, xm + 3, wh + 2, wh + 8, (o, u, vv, w, h) => { o.c = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5 ? trim : mulc(HOLZD, 0.8); }, 0.3);
    const n = f === 'y' ? 1 : -1; B(m, xm - 0.4, pl, wh + 9, xm + 0.4, pl + n * 3, wh + 10, HOLZD, HOLZD); TUBE(m, [xm, pl + n * 2.6, wh + 9], [xm, pl + n * 2.6, wh + 5], 0.12, P.anthr);
    F(m, f, pl, x0 + 4, x1 - 4, 11.6, 13, (o, u, vv) => { o.c = trim; }, 0.3); }
  { const z = boardY(m, xm - 14, xm + 14, y1 + 0.8, 11.4, ['AUCTION'], { bg: trim, rim: rot, fg: rot }); m.sign = { X: xm, Y: y1, Z: z - 3, c: 'white' }; }
  for (const [f, pl] of [['x', x1], ['l', x0]]) for (let k = 0; k < 3; k++) WIN(m, f, pl, y0 + 5 + k * 10, 5, 4, 4, { fr: trim, lit: 0.6, mx: 2, my: 2 });
  DOOR(m, 'x', x1, y1 - 7, 4, 7.4, { col: mulc(rot, 0.8), fr: trim });
  // Dachreiter (Laterne) mit Lamellen; ab Stufe 2 Wetterfahne (Kuh)
  { const cz = wh + rise - 1.2, cy = (y0 + y1) / 2; B(m, xm - 3, cy - 3, cz, xm + 3, cy + 3, cz + 5, (o, u, vv, w, h) => { o.c = u < 0.5 || u > w - 0.5 ? trim : (vv % 1) < 0.5 ? mulc(trim, 0.75) : DARK; }, 0);
    m.cone(xm, cy, 4.6, 0.4, cz + 5, 3, o => { o.c = mulc(lin('#4a5054'), 1.05); o.sp = 0.35; });
    if (lv >= 2) { TUBE(m, [xm, cy, cz + 8], [xm, cy, cz + 12], 0.15, P.anthr); B(m, xm - 2, cy - 0.15, cz + 11, xm + 2, cy + 0.15, cz + 12.4, P.anthr, P.anthr); B(m, xm + 1.4, cy - 0.15, cz + 12.2, xm + 2.4, cy + 0.15, cz + 13, P.anthr, P.anthr);
      for (const [dx, dy] of [[1.4, 0], [0, 1.4]]) TUBE(m, [xm - dx, cy - dy, cz + 9.5], [xm + dx, cy + dy, cz + 9.5], 0.1, P.gold); } }
  // Kuhpferch links (Stufe 4 überdacht)
  pferch(m, 3, 12, 27, 57, HOLZ, [12, 18]); traenke(m, 5, 14, 'x'); B(m, 20, 14, 0, 26, 16, 4, (o, u, vv) => { o.c = (u % 1.2) < 0.3 ? HOLZD : mulc(STROH, 0.9); }, STROH);
  const cows = [[9, 26, 0], [19, 33, 1], [10, 44, 3], [20, 49, 2]]; cows.slice(0, [2, 3, 3, 4][lv - 1]).forEach(([x, y, k]) => kuh(m, x, y, k, 0.95));
  // Torbogen vorn (Holzpfosten, Querbalken mit Schild)
  { const gy = 73; for (const px of [16, 80]) { CYL(m, px, gy, 1.1, 0, 17, (o, u, vv) => { o.c = mulc(HOLZD, 0.85 + H2(u, vv, 4306) * 0.2); }, HOLZD); }
    B(m, 14, gy - 0.6, 15, 82, gy + 0.6, 16.4, (o, u, vv) => { o.c = mulc(HOLZD, 0.9 + (u % 3 < 0.3 ? -0.15 : 0)); }, HOLZD);
    const z = boardY(m, 14, 82, gy + 1.4, 9.6, ['VALLEY STOCKYARD'], { bg: ac, rim: HOLZD, fg: trim, glow: lv >= 3 ? 1 : 0 }); void z;
    boardY(m, 29, 67, gy + 1.4, 1.4, ['& AUCTION'], { bg: trim, rim: HOLZD, fg: ac }); }
  FENCE(m, 3, 73, 15, 73, 4, HOLZ); FENCE(m, 81, 73, 94, 73, 4, HOLZ);
  // hinten: Verladerampe + Viehanhänger, Heuballen
  { B(m, 52, 3, 0, 60, y0, 3, (o, u, vv) => { o.c = mulc(HOLZ, (u % 1.2) < 0.3 ? 0.7 : 0.95); }, (o, u, vv) => { o.c = mulc(HOLZ, (vv % 1.2) < 0.3 ? 0.7 : 1); }); FENCE(m, 52, 3, 52, y0, 5, HOLZD); FENCE(m, 59.5, 3, 59.5, y0, 5, HOLZD);
    const tc = pick(v, [lin('#c8b040'), lin('#3a5a8a'), lin('#6a8a4a'), lin('#c84030')]); truck(m, 62, 1.6, tc, lin('#b8b0a0'), 'VSA', P.anthr, 1);
    heu(m, 8, 2, 'x'); heu(m, 13, 2.4, 'x'); heu(m, 10, 2.2, 'x'); if (lv >= 2) { heu(m, 18, 2, 'x'); B(m, 10.5, 2.6, 2.8, 14.9, 5.6, 5.6, (o, u, vv) => { o.c = mulc(STROH, 0.85 + H2(u * 2, vv * 2, 4307) * 0.25); }, STROH); } }
  // rechts: Stufe 1–2 Büro-Hütte mit Waage, ab Stufe 3 Café-Anbau
  if (lv <= 2) { const ox0 = 72, ox1 = 88, oy0 = 16, oy1 = 30, oh = 8; B(m, ox0, oy0, 0, ox1, oy1, oh, (o, u, vv) => { mSiding(fz, 4308, 1.5)(o, u, vv); if (vv < 1) o.c = mulc(lin('#5a5048'), 0.95); }, 0);
    GABLE(m, ox0, oy0, ox1, oy1, oh, 3, 0.8, (o, u, vv, X, Y) => K.F73.BLECHDACH(o, X, u, rot, 4321), (o, u, vv) => { mSiding(fz, 4308, 1.5)(o, u, vv); }, trim);
    DOOR(m, 'y', oy1, ox0 + 2, 3.4, 6.6, { col: ac, fr: trim, glass: 1 }); WIN(m, 'y', oy1, ox0 + 8, 2.6, 5, 3.4, { fr: trim, lit: 0.7, mx: 2.5 }); WIN(m, 'x', ox1, oy0 + 5, 2.6, 4, 3.4, { fr: trim, lit: 0.6 }); WIN(m, 'b', oy0, ox0 + 5, 2.6, 4, 3.4, { fr: trim, lit: 0.5 });
    boardY(m, ox0 + 1, ox1 - 1, oy1 + 0.6, oh - 0.4 + 1.6, ['SCALE'], { bg: ac, rim: trim, fg: trim, tiny: 1 });
    TOP(m, 70, 33, 92, 40, 0.6, (o, u, vv) => { const e = u < 0.6 || vv < 0.6 || u > 21.4 || vv > 6.4; o.c = e ? mulc(P.gelb, 0.9) : mulc(STAHL, 0.72 + ((u % 1) < 0.5 ? 0.06 : 0)); o.sp = e ? 0.2 : 0.6; }, 1); }
  else { const cx0 = 68, cx1 = 92, cy0 = 14, cy1 = 38, ch = 10, cw = (o, u, vv, w, h) => { mSiding(fz, 4309, 1.5)(o, u, vv); if (vv < 1.2) o.c = mulc(rot, 0.8); if (vv > h - 1) o.c = rot; };
    B(m, cx0, cy0, 0, cx1, cy1, ch, cw, 0); SHED(m, cx0 - 0.5, cy0 - 0.5, cx1 + 0.5, cy1 + 0.5, ch, ch + 3, (o, u, vv) => K.F73.BLECHDACH(o, u, vv, lin('#555c61'), 4322), trim);
    WIN(m, 'x', cx1, cy0 + 2, 2, 20, 5.5, { fr: trim, lit: 0.9, light: 0.5, mx: 5, inner: (o, u, vv) => { if (vv < 1.4) { o.c = mulc(rot, 0.9); o.e = E(P.warm, 0.3); } } }); DOOR(m, 'y', cy1, cx0 + 3, 3.6, 7.4, { col: ac, fr: trim, glass: 2, glow: P.warm });
    WIN(m, 'y', cy1, cx0 + 9, 2, 12, 5.5, { fr: trim, lit: 0.9, light: 0.5, mx: 4 }); AWN(m, 'y', cy1, cx0 + 1, cx1 - 1, 8.6, 2.6, 1.2, rot, trim, 2); WIN(m, 'b', cy0, cx0 + 6, 3, 5, 3.6, { fr: trim, lit: 0.5 });
    { const z = boardX(m, cy0 + 2, cy1 - 2, cx1 + 0.6, ch + 1.2, ['SALE BARN', 'CAFE'], { bg: lin('#1a1a2a'), rim: rot, fg: [P.nGelb, P.nPink], glow: 1.6, tiny: 1 }); for (const py of [cy0 + 4, cy1 - 4]) post(m, cx1 + 0.6, py, ch + 1.6, P.anthr, 0.25); m.light(cx1 + 3, (cy0 + cy1) / 2, z - 3, 36, P.nGelb, 0.5, 'neon'); }
    m.smoke.push([cx0 + 4, cy0 + 4, ch + 6]); CYL(m, cx0 + 4, cy0 + 4, 0.6, ch + 1, ch + 5, P.blechD, P.anthr);
    // Kreidetafel „SALE TODAY“ an der Einfahrt
    { const bx = 60, by = 62; for (const px of [bx - 6, bx + 6]) post(m, px, by, 8, HOLZD, 0.3); B(m, bx - 8, by - 0.4, 3.6, bx + 8, by + 0.4, 9, (o, u, vv, w, h) => { o.c = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5 ? HOLZD : lin('#203028'); }, HOLZD);
      for (const f of 'yb') { const pl = f === 'y' ? by + 0.4 : by - 0.4; TCt(m, f, pl, bx - 8, bx + 8, 6.4, 'SALE SAT', P.weiss, 0, 1.4); TCt(m, f, pl, bx - 8, bx + 8, 4.4, '9 AM', P.gelb, 0, 1.4); } } }
  // Stufe 2+: Schafpferch rechts vorn
  if (lv >= 2) { pferch(m, 70, 42, 94, 66, HOLZ, null); traenke(m, 72, 44, 'x'); const sh = [[76, 52, 0], [84, 48, 0], [89, 58, 1], [78, 61, 0], [86, 56, 0]]; sh.slice(0, [0, 4, 4, 5][lv - 1]).forEach(([x, y, d], i) => schaf(m, x, y, i === 3 ? 0.7 : 0.95, i === 2, d)); }
  // Stufe 4: Pferch-Dach links, Hühnergehege, Fahnen, Lichterketten, Bänke
  if (lv >= 4) { for (const [px, py] of [[3.5, 13], [26, 13], [3.5, 36], [26, 36]]) TUBE(m, [px, py, 0], [px, py, 12], 0.4, HOLZD, 0.2);
    SHED(m, 2.5, 12, 27.5, 37, 11, 13.5, (o, u, vv) => K.F73.BLECHDACH(o, u, vv, rot, 4323), trim);
    { const hx0 = 32, hx1 = 46, hy0 = 52, hy1 = 64; for (const [a, b, c, d] of [[hx0, hy0, hx1, hy0], [hx0, hy0, hx0, hy1], [hx1, hy0, hx1, hy1], [hx0, hy1, hx1, hy1]]) F(m, a === c ? 'x' : 'y', a === c ? a : b, a === c ? b : a, a === c ? d : c, 0, 3.2, (o, u, vv) => { const k = (u + vv) % 1; if (k > 0.3 && k < 0.7 && vv > 0.3 && vv < 2.9) { o.skip = true; return; } o.c = P.blech; o.noH = true; }, 0.3);
      B(m, hx0 + 1, hy0 + 1, 0, hx0 + 5, hy0 + 4, 3.4, (o, u, vv) => { o.c = mulc(HOLZ, (vv % 1) < 0.25 ? 0.7 : 0.95); }, mulc(rot, 0.9)); [[38, 58, 0], [42, 55, 0], [41, 61, 1], [35, 61, 0]].forEach(([x, y, r], i) => huhn(m, x, y, i % 2 ? lin('#c87a3a') : P.weiss, r)); }
    FLAG(m, 28, 66, 0, 16, ac, trim); FLAG(m, 68, 66, 0, 16, rot, trim); CHAIN(m, [16, 73, 16.8], [80, 73, 16.8], 1.4, 0, [P.nGelb, P.warm, P.nGelb, P.nRot]); CHAIN(m, [x0, y1 + 0.6, wh - 0.4], [x1, y1 + 0.6, wh - 0.4], 1, 2, [P.warm, P.nGelb]);
    BENCH(m, 48, 66, 'x', HOLZ, 'b'); }
  else if (lv >= 3) { BENCH(m, 48, 66, 'x', HOLZ, 'b'); }
  LAMP(m, 28, 64, 9, P.warm, 0.6); LAMP(m, 68, 46, 9, P.warm, 0.6); if (lv === 1) { TREE(m, 86, 58, 0.9, 4310); BUSH(m, 74, 66, 2, 4311); }
  pickup0(m, 36, 54, pick(v + 1, [lin('#3a5a8a'), lin('#8a3a2a'), lin('#c8c0a8'), lin('#4a6a3a')]));
  m.light(xm, y1 + 6, 8, 50, P.warm, 0.7, 'lamp'); m.door = [xm / 16, (y1 + 1) / 16];
});
// Pritschenwagen entlang Y (für die Viehhalle)
function pickup0(m, x, y, col) { const PK = window.WART && WART.PARK; if (PK) return PK.auto(m, x, y, col, 'y', 1, { form: 2 });   /* 74-MASS */
  const L = 8.2, Wd = 3.8; B(m, x, y, 0.9, x + Wd, y + L, 2.8, (o, u, vv, w, h, f) => { o.c = mulc(col, vv > 1.3 ? 1.06 : 0.9); o.sp = 0.5; o.sh = 30; if ((f === 'y' || f === 'b') && vv > 0.9 && vv < 1.5 && (u < 0.9 || u > w - 0.9)) { o.c = f === 'y' ? P.nGelb : P.nRot; o.e = E(o.c, 0.8); } }, (o, u, vv) => { o.c = vv < 4.4 ? mulc(lin('#3a3430'), 1) : mulc(col, 1.1); });
  B(m, x + 0.3, y + 4.6, 2.8, x + Wd - 0.3, y + 7.4, 4.8, (o, u, vv, w, h, f) => { o.c = (f === 'y' || f === 'b' || u > 0.5 && u < w - 0.5) && vv > 0.4 ? mixc(GLU, GLO, vv / h) : col; o.sp = 0.8; }, mulc(col, 1.12));
  for (const wy of [1.6, 6.6]) for (const wx of [x - 0.1, x + Wd - 0.5]) B(m, wx, y + wy - 1, 0, wx + 0.6, y + wy + 1, 2, TYRE, TYRE); heu(m, x + 0.4, y + 0.6, 'y'); }

// =====================================================================================================
// ---------- Fernsehsender „VALLEY VISION CHANNEL 6“ (6×4): Flachbau mit Fensterband und Logo-Scheibe, fensterloses Studio, Gittermast mit Sendehütte
// ---------- → Satellitenschüsseln, Übertragungswagen → gläsernes Nachrichtenstudio im 1. Stock, Neon-„6“ → Großmast mit Plattform, Videowand „ON AIR“, Fahnen ----------
// =====================================================================================================
// Satellitenschüssel: Schale (zum Betrachter nach vorn-oben geneigt), Speisearm, Fuß
function schuessel(m, x, y, z, R, col, dir) { const d = dir || [0, 0.62, 0.78], L = Math.hypot(d[0], d[1], d[2]), n = [d[0] / L, d[1] / L, d[2] / L];
  const u = Math.abs(n[2]) < 0.9 ? [n[1], -n[0], 0] : [1, 0, 0], ul = Math.hypot(u[0], u[1], u[2]); u[0] /= ul; u[1] /= ul; const w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  TUBE(m, [x, y, 0], [x, y, z], 0.45, P.blechD, 0.4); const st = m.K > 1 ? 0.25 : 0.4;
  for (let r = 0; r <= R + 1e-6; r += st) { const k = Math.max(1, Math.ceil(2 * Math.PI * r / st)); for (let i = 0; i < k; i++) { const a = i / k * 2 * Math.PI, ca = Math.cos(a) * r, sa = Math.sin(a) * r, dz = r * r / (R * 3.2);
      const X = x + u[0] * ca + w[0] * sa + n[0] * dz, Y = y + u[1] * ca + w[1] * sa + n[1] * dz, Z = z + 1 + u[2] * ca + w[2] * sa + n[2] * dz; const o = m.reset(); o.c = r > R - 0.5 ? mulc(col, 0.8) : mulc(col, 1 - r / R * 0.12); o.sp = 0.4; o.sh = 25; m.put(X, Y, Z, n[0], n[1], n[2]); } }
  const fx = x + n[0] * R * 0.9, fy = y + n[1] * R * 0.9, fz = z + 1 + n[2] * R * 0.9; m.rod([x + u[0] * R * 0.8, y + u[1] * R * 0.8, z + 1 + u[2] * R * 0.8], [fx, fy, fz], 0.12, o => { o.c = P.anthr; }); m.rod([x - u[0] * R * 0.8, y - u[1] * R * 0.8, z + 1 - u[2] * R * 0.8], [fx, fy, fz], 0.12, o => { o.c = P.anthr; });
  m.ell(fx, fy, fz, 0.45, 0.45, 0.45, o => { o.c = P.anthr; }); }
// Gittermast (dreibeinig), unten breit, oben schmal; rote Lampen
function gittermast(m, cx, cy, H, r0, r1, col) { const leg = k => { const a = k / 3 * 2 * Math.PI + 0.5; return [Math.cos(a), Math.sin(a)]; }, at = (k, z) => { const [c, s0] = leg(k), r = r0 + (r1 - r0) * z / H; return [cx + c * r, cy + s0 * r, z]; };
  const band = z => Math.floor(z / (H / 7)) % 2 ? P.weiss : col, st = 5;
  for (let k = 0; k < 3; k++) for (let z = 0; z < H - 1e-6; z += st) TUBE(m, at(k, z), at(k, Math.min(H, z + st)), 0.35, band(z + 0.1), 0.3);
  for (let z = 0; z < H - 0.5; z += st) for (let k = 0; k < 3; k++) { const a = at(k, z), b = at((k + 1) % 3, z), c = at((k + 1) % 3, Math.min(H, z + st)), cc = band(z + 0.1); TUBE(m, a, b, 0.14, cc); TUBE(m, a, c, 0.12, cc); }
  for (const zz of [H * 0.5, H]) { m.ell(cx, cy, zz + 0.8, 0.7, 0.7, 0.7, o => { o.c = P.nRot; o.e = E(P.nRot, 2.6); o.noH = true; }); m.light(cx, cy, zz + 1, 30, P.nRot, 0.6, 'neon'); } }
reg('tvsender', 6, 4, [62, 74, 84, 112], (m, v, lv) => {
  const wc = pick(v, [lin('#ecece6'), lin('#e4e6ea'), lin('#efe8dc'), lin('#e8ecec')]), ac = pick(v, [lin('#1aa0a8'), lin('#d0307a'), lin('#2a6ad0'), lin('#e8702a')]), ac2 = pick(v, [lin('#d0307a'), lin('#f0c02c'), lin('#f0c02c'), lin('#2a6ad0')]);
  const x0 = 6, x1 = 58, y0 = 22, y1 = 48, wh = 11, MH = [44, 56, 64, 90][lv - 1], mx = 82, my = 12;
  G(m, 0.5, 0.5, 95.5, 63.5, (o, u, vv, X, Y) => { if (Y > 58 || X < 2 || X > 94) { gLawn(4401)(o, u, vv, X, Y); if (Y > 58 && X > 26 && X < 34) gTile(lin('#c8c0b0'), lin('#b8b0a0'), 2, 4402)(o, u, vv, X, Y); return; }
    if (X > 62 && Y > 24) { gAsph(4403)(o, u, vv, X, Y); if (((X - 64) % 8 + 8) % 8 < 0.5 && Y > 40) o.c = mixc(o.c, P.weiss, 0.8); return; } if (Y < 20 || X > 62) { gBet(4404, 6)(o, u, vv, X, Y); return; } gTile(lin('#c8c0b0'), lin('#b8b0a0'), 2, 4402)(o, u, vv, X, Y); });
  const wall = (o, u, vv, w, h) => { mPutz(wc, 4405)(o, u, vv); if (vv < 1.2) o.c = mulc(lin('#6a6a70'), 0.95); if (vv > h - 2.4 && vv < h - 1.4) o.c = ac; if (vv > h - 1.4 && vv < h - 0.9) o.c = ac2; };
  // Studio-Halle hinten (fensterlos) + Hauptbau vorn
  { const sx0 = 6, sx1 = 42, sy0 = 4, sy1 = y0, sh = 16; B(m, sx0, sy0, 0, sx1, sy1, sh, (o, u, vv, w, h) => { mPutz(mulc(wc, 0.94), 4406)(o, u, vv); if (vv < 1.2) o.c = mulc(lin('#6a6a70'), 0.95); if ((u % 6) < 0.3) o.c = mulc(wc, 0.85); }, 0); FLAT(m, sx0, sy0, sx1, sy1, sh, 1.2, (o, u, vv, X, Y) => K.F73.PAPPDACH(o, X, Y, P.kies2, 4407), o => { o.c = mulc(wc, 0.9); });
    TC(m, 'b', sy0, sx0, sx1, sh - 5.6, 'STUDIO A', ac, { bias: 1.2 }); DOOR(m, 'b', sy0, sx0 + 4, 7, 9, { col: mulc(P.blech, 0.85), fr: P.anthr, dbl: 1 }); DOOR(m, 'b', sy0, sx1 - 9, 3.6, 7.4, { col: ac, fr: wc });
    F(m, 'b', sy0, sx1 - 12, sx1 - 1, 7.8, 9.8, (o, u, vv, w, h) => { o.c = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5 ? P.anthr : lin('#c8202a'); o.e = E(P.nRot, 1.6); }, 0.5); TCt(m, 'b', sy0, sx1 - 12, sx1 - 1, 8.2, 'ON AIR', P.weiss, 1, 1.5);
    for (const [f, pl] of [['l', sx0]]) TC(m, f, pl, sy0, sy1, sh - 7, 'A', ac, { bias: 1.2 }); B(m, 12, 8, sh, 20, 14, sh + 3, (o, u) => { o.c = mulc(P.blech, (u % 1) < 0.4 ? 0.85 : 1); o.sp = 0.4; }, P.blech); }
  B(m, x0, y0, 0, x1, y1, wh, wall, 0); FLAT(m, x0, y0, x1, y1, wh, 1, (o, u, vv, X, Y) => K.F73.PAPPDACH(o, X, Y, P.kies2, 4408), o => { o.c = ac; });
  // Fensterband vorn und an den Seiten, Eingang mit Vordach
  WIN(m, 'y', y1, x0 + 14, 2.5, x1 - x0 - 16, 5, { fr: P.anthr, lit: 0.8, light: 0.4, mx: 4, glass: lin('#2a3a4a') }); for (const [f, pl] of [['x', x1], ['l', x0]]) WIN(m, f, pl, y0 + 3, 3, y1 - y0 - 6, 4.5, { fr: P.anthr, lit: 0.6, mx: 4, glass: lin('#2a3a4a') });
  WIN(m, 'b', y0, x1 - 14, 3, 10, 4.5, { fr: P.anthr, lit: 0.5, mx: 5, glass: lin('#2a3a4a') });
  DOOR(m, 'y', y1, x0 + 8.5, 5, 8, { col: lin('#3a4048'), fr: P.chrom, frsp: 0.8, glass: 2, dbl: 1, glow: P.warm, mat: ac }); B(m, x0 + 7, y1, 7.8, x0 + 15, y1 + 4, 8.6, P.chrom, ac);
  // Logo-Scheibe „6“ links an der Front, Schriftzug auf der Attika
  { const cz = wh + 8.4, cx = x0 + 5; for (const px of [cx - 2, cx + 2]) TUBE(m, [px, y1 - 1.5, wh + 1], [px, y1 - 1.5, cz - 2], 0.25, P.anthr); DISCY(m, cx, y1 - 1.5, cz, 4.4, 0.8, (o, du, dv, d) => { o.c = d > 2.9 ? ac2 : ac; const S6 = ['.###.', '#....', '####.', '#...#', '.###.']; const gx = Math.floor((du + 3.5) / 1.4), gy = Math.floor((3.5 - dv) / 1.4); if (gx >= 0 && gx < 5 && gy >= 0 && gy < 5 && S6[gy][gx] === '#') o.c = P.weiss; o.e = E(o.c, 0.5); o.sp = 0.5; }, mulc(P.chrom, 0.9)); }
  { const fa0 = x0 + 1, fa1 = x1 - 1; B(m, fa0, y1, wh - 2, fa1, y1 + 1, wh + 4, (o, u, vv, w, h, f) => { const e = vv < 0.6 || vv > h - 0.6; o.c = e ? ac2 : ac; o.sp = 0.3; if (!e && lv >= 3 && f === 'y') o.e = E(ac, 0.3); }, ac2);
    TC(m, 'y', y1 + 1, fa0, fa1, wh - 0.6, 'VALLEY VISION', P.weiss, { bias: 1.3, glow: lv >= 3 ? 1.4 : 0 }); if (lv >= 3) m.light((fa0 + fa1) / 2, y1 + 4, wh + 1, 50, lin('#e0f0ff'), 0.5, 'neon'); }
  m.sign = { X: (x0 + x1) / 2 + 6, Y: y1, Z: wh - 1, c: 'white' };
  // Mast + Sendehütte
  { B(m, 66, 2, 0, 76, 12, 7, (o, u, vv) => { mPutz(mulc(wc, 0.9), 4409)(o, u, vv); if (vv < 1) o.c = mulc(lin('#6a6a70'), 0.95); }, (o, u, vv) => { o.c = mulc(P.blech, 0.9); }); DOOR(m, 'y', 12, 68, 3.2, 6, { col: P.blechD, fr: P.anthr }); TCt(m, 'x', 76, 2, 12, 4, 'TX', ac, 0, 1.4);
    FENCE(m, mx - 7, 2, mx + 7, 2, 4, P.blech); FENCE(m, mx + 7, 2, mx + 7, 22, 4, P.blech); FENCE(m, mx - 7, 22, mx + 7, 22, 4, P.blech);
    gittermast(m, mx, my, MH, 5, lv >= 4 ? 1.4 : 1, lin('#c8402c'));
    for (let z = 6; z < MH; z += 12) { const k = Math.floor(z / 12) % 2; if (k) for (const a of [0, 2.1, 4.2]) { const r = 5 + (1.2 - 5) * z / MH; m.ell(mx + Math.cos(a + 0.5) * r, my + Math.sin(a + 0.5) * r, z, 0.5, 0.5, 0.5, o => { o.c = P.weiss; }); } }
    if (lv >= 2) for (const [dz, a] of [[MH * 0.72, 0], [MH * 0.72, 2.1]]) { const r = 5 + (1.2 - 5) * dz / MH; B(m, mx + Math.cos(a + 0.5) * r - 0.8, my + Math.sin(a + 0.5) * r - 0.8, dz, mx + Math.cos(a + 0.5) * r + 0.8, my + Math.sin(a + 0.5) * r + 0.8, dz + 4, P.weiss, P.weiss); }
    if (lv >= 4) { CYL(m, mx, my, 3.4, MH * 0.62, MH * 0.62 + 1, P.blech, (o, dx, dy) => { o.c = (Math.floor((dx + dy) * 2) % 2) ? P.blech : P.blechD; }); TUBE(m, [mx, my, MH], [mx, my, MH + 10], 0.35, P.weiss, 0.4); m.ell(mx, my, MH + 10.6, 0.6, 0.6, 0.6, o => { o.c = P.nRot; o.e = E(P.nRot, 2.6); }); } }
  // Schüsseln: Stufe 1 eine am Boden, ab Stufe 2 zwei auf dem Dach
  if (lv === 1) schuessel(m, 60, 14, 3, 3.2, P.weiss); else { schuessel(m, 46, 28, wh + 1, 3.4, P.weiss); schuessel(m, 54, 28, wh + 1, 2.6, P.weiss, [0.4, 0.5, 0.75]); }
  // Stufe 2+: Übertragungswagen mit Schüssel
  if (lv >= 2) { truck(m, 66, 30, P.weiss, P.weiss, 'CH 6', ac, 1); schuessel(m, 69.5, 32.3, WART.PARK ? 8.5 : 9.4, 2, lin('#e0e0e0'), [0.3, 0.6, 0.75]); }
  // Stufe 3+: gläsernes Nachrichtenstudio im 1. Stock, Neon „6“ auf dem Dach
  if (lv >= 3) { const nx0 = 10, nx1 = 40, ny0 = 26, ny1 = 46, nz = wh + 1, nh = 8; B(m, nx0, ny0, nz, nx1, ny1, nz + nh, (o, u, vv, w, h, f) => { const fr = (u % 5) < 0.4 || vv < 0.6 || vv > h - 0.8; o.c = fr ? P.chrom : mixc(lin('#2a3a50'), lin('#6a9ab8'), vv / h); o.sp = fr ? 0.6 : 0.9; o.sh = 50; if (!fr) o.e = E(lin('#c8e0ff'), 0.45); }, (o, u, vv, X, Y) => K.F73.PAPPDACH(o, X, Y, mulc(wc, 0.86), 4420)); K.F73.LUEFTER(m, 32, 29, nz + nh);
    TC(m, 'y', ny1, nx0, nx1, nz + 2.4, 'NEWS', P.nCyan, { glow: 2, bias: 1.4 }); m.light((nx0 + nx1) / 2, ny1 + 3, nz + 4, 40, lin('#c8e0ff'), 0.6, 'win');
    { const sx = 30, sy = 36, sz = nz + nh; for (const px of [sx - 3, sx + 3]) TUBE(m, [px, sy, sz], [px, sy, sz + 4], 0.25, P.anthr); const S6 = ['.####.', '##....', '#####.', '##..##', '##..##', '.####.']; S6.forEach((row, j) => { for (let i = 0; i < 6; i++) for (const f of 'yb') if (row[f === 'y' ? i : 5 - i] === '#') F(m, f, f === 'y' ? sy + 0.3 : sy - 0.3, sx - 6 + i * 2, sx - 4 + i * 2, sz + 4 + (5 - j) * 2, sz + 6 + (5 - j) * 2, o => { o.c = mixc(ac2, W1, 0.4); o.e = E(ac2, 2.2); o.noH = true; }, 0.5); }); m.light(sx, sy + 3, sz + 10, 50, ac2, 0.7, 'neon'); } }
  // Stufe 4: Videowand „ON AIR“ vorn rechts, Fahnen, Lichterkette, Pflanzkübel
  if (lv >= 4) { const vx0 = 64, vx1 = 88, vy = 58; for (const px of [vx0 + 3, vx1 - 3]) post(m, px, vy, 18, P.anthr, 0.5);
    B(m, vx0, vy - 0.6, 8, vx1, vy + 0.6, 20, (o, u, vv, w, h, f) => { const e = u < 0.8 || u > w - 0.8 || vv < 0.8 || vv > h - 0.8; if (e || f === 'x' || f === 'l' || f === 'b') { o.c = P.anthr; return; } const BARS = [P.weiss, P.gelb, P.nCyan, P.nGruen, P.nPink, P.nRot, lin('#2a4ad0')]; const c = vv > h * 0.34 ? BARS[Math.floor((u - 0.8) / ((w - 1.6) / 7)) % 7] : ((u * 2) % 2 < 1 ? lin('#1a1a2a') : lin('#2a2a3a')); o.c = mixc(c, W1, 0.15); o.e = E(c, 1.4); }, P.anthr);
    TCt(m, 'y', vy + 0.6, vx0, vx1, 9.4, 'VALLEY VISION', P.weiss, 1.4, 1.6); m.light((vx0 + vx1) / 2, vy + 4, 14, 60, lin('#d0e0ff'), 0.7, 'neon');
    for (const fx of [x0 + 2, 24]) FLAG(m, fx, y1 + 9, 0, 16, ac, ac2); CHAIN(m, [x0 + 2, y1 + 9, 12.5], [24, y1 + 9, 12.5], 1.2, 1, [P.nCyan, P.nPink, P.nGelb]); TUB(m, x0 + 17, y1 + 3, 2); TUB(m, x1 - 2, y1 + 3, 4); }
  else if (lv === 3) { TUB(m, x0 + 17, y1 + 3, 2); }
  CAR(m, 66, 44, pick(v, [lin('#3a6aa8'), P.rot, lin('#d8b040'), lin('#4a7a4a')]), 'y', 1); if (lv >= 2) CAR(m, 74, 44, pick(v + 1, [P.weiss, lin('#8a3a5a'), lin('#3a6aa8'), P.rot]), 'y', -1); if (lv >= 3) CAR(m, 82, 44, pick(v + 2, [lin('#d8b040'), lin('#2a2a3a'), P.weiss, lin('#4a7a4a')]), 'y', 1);
  for (const lx of [4, 40]) LAMP(m, lx, 60, 9, P.warm, 0.6); BIKE(m, 20, 52, P.rot, 'x'); BIN(m, 36, 52, P.zGruen); if (lv <= 2) { TREE(m, 90, 58, 0.85, 4410); BUSH(m, 50, 56, 2, 4411); }
  m.light(x0 + 11, y1 + 5, 7, 50, P.warm, 0.8, 'lamp'); m.door = [(x0 + 11) / 16, (y1 + 1) / 16];
});

// =====================================================================================================
// ---------- Jahrmarkt „LANTERN FAIR“ (8×6): Festwiese mit Torbogen, vier Buden (Zuckerwatte, Würstel, Getränke, Ringwurf), Kettenkarussell, Hau den Lukas,
// ---------- Papierlaternen an Schnüren, Schaustellerwagen → Riesenrad, Autoscooter, Losbude, Lichterbogen. jmzirkus1/2: dazu das Zirkuszelt (Gast) ----------
// =====================================================================================================
const LATERN = [lin('#ff8a3a'), lin('#ffcf4a'), lin('#ff5a4a'), lin('#ffd890')];
// Bude: Grundriss x0…x1 / y0…y1, Theke zur Seite f ('x' oder 'l'), Streifen c1/c2, Schild, Ware (Farben)
function bude(m, x0, y0, x1, y1, f, c1, c2, sign, ware, sd) { const h = 7.5, rf = h + 2.6, pl = f === 'x' ? x1 : x0, back = f === 'x' ? 'l' : 'x', bpl = f === 'x' ? x0 : x1;
  B(m, x0, y0, 0, x1, y1, h, (o, u, vv, w, hh, ff) => { o.c = mulc(ff === f ? c1 : mixc(c1, P.weiss, 0.35), (u % 1.5) < 0.3 ? 0.82 : 1); o.sp = 0.15; if (vv < 0.8) o.c = mulc(HOLZD, 0.9); if (ff === back && vv > 2 && vv < 5 && Math.abs(u - w / 2) < 1.4) o.c = mulc(HOLZD, 0.8); }, 0);
  // Theken-Öffnung mit Ware (leuchtet abends)
  F(m, f, pl, y0 + 1, y1 - 1, 2.6, 6.2, (o, u, vv, w, hh) => { if (vv < 0.8) { o.c = mulc(HOLZ, 1.05); o.sp = 0.3; return; } const k = Math.floor(u / 1.2), r = Math.floor((vv - 0.8) / 1.4); o.c = (k + r + sd) % 3 ? mulc(DARK, 1.4) : pick(k * 3 + r + sd, ware); o.e = E(P.warm, 0.55); if (r === 1 && (k + sd) % 2) o.c = pick(k + sd, ware); }, 0.3);
  // Dach: Satteldach mit First entlang y (Giebel vorn/hinten) in Streifen
  gableY(m, x0 - 0.6, y0 - 0.6, x1 + 0.6, y1 + 0.6, h, 3.2, 0.4, (o, d, Y, X) => { o.c = Math.floor(X / 2) % 2 ? c2 : P.weiss; o.sp = 0.2; }, (o, u, vv) => { o.c = c2; }, P.weiss);
  AWN(m, f, pl, y0 + 0.4, y1 - 0.4, h, 2.6, 1.2, c2, P.weiss, 1.5);
  { const z0 = rf + 0.2, yc = (y0 + y1) / 2; B(m, f === 'x' ? x1 - 0.5 : x0, y0 - 1.5, z0, f === 'x' ? x1 : x0 + 0.5, y1 + 1.5, z0 + 3.4, (o, u, vv, w, hh, ff) => { const e = u < 0.4 || u > w - 0.4 || vv < 0.4 || vv > hh - 0.4; o.c = e ? P.gelb : c1; if (!e && (ff === 'x' || ff === 'l')) o.e = E(c1, 0.35); }, P.gelb);
    for (const ff of 'xl') TCt(m, ff, ff === 'x' ? (f === 'x' ? x1 : x0 + 0.5) : (f === 'x' ? x1 - 0.5 : x0), y0 - 1.5, y1 + 1.5, z0 + 0.9, sign, P.weiss, 0.9, 1.5); void yc; }
  // Rückseite: Kisten, Gasflasche
  crates(m, f === 'x' ? x0 - 2.8 : x1 + 0.2, y0 + 1, 2, sd); CYL(m, f === 'x' ? x0 - 1.4 : x1 + 1.4, y1 - 1.6, 0.8, 0, 3, lin('#c84030'), P.anthr); void bpl; }
// Schaustellerwagen (entlang X): Kasten mit Tonnendach, Fenster, Räder
function wagen(m, x, y, col, txt) { const L = 15, W = 5.4, h = 7;
  B(m, x, y, 1.2, x + L, y + W, h, (o, u, vv, w, hh, f) => { o.c = mulc(col, (vv % 2) < 0.3 ? 0.85 : 1); o.sp = 0.3; if (vv < 1) o.c = mulc(col, 0.7); if (vv > hh - 1.2) o.c = P.creme; }, 0);
  BARREL(m, x - 0.4, x + L + 0.4, y - 0.4, y + W + 0.4, h, 2, (o, X, a) => { o.c = mulc(P.creme, 0.9 + (a > 0.45 && a < 0.55 ? 0.15 : 0)); o.sp = 0.2; }, o => { o.c = P.creme; });
  for (const f of 'yb') for (const a of [x + 2, x + L - 5]) WIN(m, f, f === 'y' ? y + W : y, a, 4, 3, 2.4, { fr: P.creme, lit: 0.8, my: 1.2 });
  DOOR(m, 'x', x + L, y + 1, 2.8, 5.6, { col: mulc(col, 0.8), fr: P.creme }); if (txt) for (const f of 'yb') TCt(m, f, f === 'y' ? y + W : y, x + 1, x + L - 1, 1.6, txt, P.gelb, 0, 1.3);
  for (const wx of [3, L - 3]) for (const wy of [y - 0.3, y + W - 0.3]) wheelY(m, x + wx, wy + 0.3, 1.3, 1.3, lin('#c8a030'), P.anthr);
  B(m, x - 3, y + W / 2 - 0.3, 0.8, x, y + W / 2 + 0.3, 1.3, P.anthr, P.anthr); }
// Laternenschnur zwischen zwei Masten (Papierlaternen)
function laternen(m, a, b, sag, sd) { const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); CHAIN(m, a, b, sag, sd, [P.anthr]);
  for (let k = 1; k < n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t), c = LATERN[(k + sd) % 4];
    m.ell(x, y, z - 1.1, 0.8, 0.8, 0.95, o => { o.c = mixc(c, W1, 0.25); o.e = E(c, 1.6); o.noH = true; o.sp = 0.1; }); } }
function mast(m, x, y, h) { TUBE(m, [x, y, 0], [x, y, h], 0.35, HOLZD, 0.2); m.ell(x, y, h + 0.3, 0.5, 0.5, 0.5, o => { o.c = P.gold; o.sp = 0.8; }); }
// Wimpelkette (Dreiecke)
function wimpel(m, a, b, sag, sd) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / 2.2)), ax = (b[0] - a[0]) / L, ay = (b[1] - a[1]) / L;
  for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t), c = BUNT[(k + sd) % BUNT.length];
    for (let du = -0.75; du <= 0.75 + 1e-6; du += 0.25) for (let dv = 0; dv <= 1.6 * (1 - Math.abs(du) / 0.8); dv += 0.25) { const o = m.reset(); o.c = c; o.noH = true; o.bias = 0.3; m.put(x + ax * du, y + ay * du, z - dv, -ay * 0.6, ax * 0.6, 0.8); } }
  CHAIN(m, a, b, sag, sd, [P.anthr]); }
// Kettenkarussell: Mast, Dachkrone mit Streifen und Lichtern, 10 Sitze an Ketten (leicht ausgeschwungen)
function kettenkarussell(m, cx, cy, c1, c2) { CYL(m, cx, cy, 4.2, 0, 1.2, (o, u) => { o.c = Math.floor(u / 1.6) % 2 ? c1 : P.gold; o.sp = 0.3; }, (o, dx, dy) => { o.c = mulc(HOLZ, 0.95 + ((Math.floor(dx * 2) + Math.floor(dy * 2)) % 2 ? 0.08 : 0)); });
  CYL(m, cx, cy, 1.2, 1.2, 22, (o, u, vv) => { o.c = (Math.floor(vv / 2) % 2) ? P.gold : c1; o.sp = 0.5; o.sh = 30; }, P.gold);
  m.cone(cx, cy, 8.6, 1, 18, 4.6, (o, t) => { o.c = Math.floor(t / 6.2832 * 16) % 2 ? c2 : P.weiss; o.sp = 0.25; }); CYL(m, cx, cy, 8.6, 16.6, 18, (o, u) => { o.c = Math.floor(u / 1.4) % 2 ? P.gold : c1; }, 0);
  for (let k = 0; k < 16; k++) { const a = k / 16 * 2 * Math.PI; m.ell(cx + Math.cos(a) * 8.8, cy + Math.sin(a) * 8.8, 17.3, 0.4, 0.4, 0.4, o => { o.c = P.nGelb; o.e = E(P.warm, 2); o.noH = true; }); }
  m.ell(cx, cy, 23.2, 1.2, 1.2, 1.4, o => { o.c = P.gold; o.sp = 0.8; o.sh = 50; }); FLAGPN(m, cx, cy, 24, c2);
  for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * Math.PI + 0.2, r0 = 7.4, r1 = 10.4, sx = cx + Math.cos(a) * r1, sy = cy + Math.sin(a) * r1, sz = 6.4, col = BUNT[k % BUNT.length];
    for (const da of [-0.06, 0.06]) m.rod([cx + Math.cos(a + da) * r0, cy + Math.sin(a + da) * r0, 16.6], [sx + Math.cos(a + da * 8) * 0.6, sy + Math.sin(a + da * 8) * 0.6, sz + 1.2], 0.1, o => { o.c = lin('#b0b8c0'); o.noH = true; });
    m.ell(sx, sy, sz + 0.6, 0.9, 0.9, 0.5, o => { o.c = col; o.sp = 0.4; }); m.ell(sx - Math.cos(a) * 0.6, sy - Math.sin(a) * 0.6, sz + 1.6, 0.7, 0.7, 0.9, o => { o.c = mulc(col, 0.85); }); }
  m.light(cx, cy, 17, 50, lin('#ffd890'), 0.8, 'neon'); }
function FLAGPN(m, x, y, z, c) { TUBE(m, [x, y, z], [x, y, z + 3.6], 0.15, P.anthr); for (let dz = 0; dz < 1.6; dz += 0.25) for (let dx = 0; dx <= 2.4 * (1 - dz / 1.6); dx += 0.25) { const o = m.reset(); o.c = c; o.noH = true; m.put(x + dx, y, z + 3.6 - dz, 0, 0.6, 0.8); } }
// Hau den Lukas
function lukas(m, x, y) { B(m, x - 1.4, y - 1.4, 0, x + 1.4, y + 1.4, 1, P.rot, (o, u, vv) => { o.c = Math.hypot(u - 1.4, vv - 1.4) < 0.8 ? P.gelb : P.rot; });
  B(m, x - 0.6, y - 0.3, 1, x + 0.6, y + 0.3, 18, (o, u, vv, w, h, f) => { const k = Math.floor(vv / 2.2); o.c = (f === 'y' || f === 'b') && Math.abs(u - w / 2) < 0.3 ? P.anthr : BUNT[k % BUNT.length]; o.sp = 0.3; }, P.weiss);
  m.ell(x, y + 0.8, 18.6, 1.1, 0.7, 1.1, o => { o.c = P.gold; o.sp = 0.9; o.sh = 60; }); m.ell(x, y, 8, 0.5, 0.5, 0.5, o => { o.c = P.rot; o.sp = 0.6; });
  boardY(m, x - 8, x + 8, y + 0.8, 11, ['STRONG?'], { bg: P.rot, rim: P.gelb, fg: P.gelb, tiny: 1 }); m.rod([x + 2.6, y + 1.6, 0.3], [x + 3.4, y + 3.4, 4.6], 0.25, o => { o.c = HOLZ; }); B(m, x + 2.8, y + 3.1, 4.2, x + 4.2, y + 4.1, 5.4, HOLZD, HOLZD); }
// Riesenrad (Rad in der X-Z-Ebene bei Y = cy), Nabe in Höhe hz, Radius R
function riesenrad(m, cx, cy, hz, R, c1, c2) { const gond = 10;
  for (const s of [-1, 1]) { TUBE(m, [cx - 9, cy + s * 4.6, 0], [cx, cy + s * 1.6, hz], 0.55, c1, 0.4); TUBE(m, [cx + 9, cy + s * 4.6, 0], [cx, cy + s * 1.6, hz], 0.55, c1, 0.4); TUBE(m, [cx - 5, cy + s * 3.6, hz * 0.45], [cx + 5, cy + s * 3.6, hz * 0.45], 0.3, c1, 0.3); }
  for (const dy of [-1.6, 1.6]) { const n = 32; for (let k = 0; k < n; k++) { const a0 = k / n * 2 * Math.PI, a1 = (k + 1) / n * 2 * Math.PI; m.rod([cx + Math.cos(a0) * R, cy + dy, hz + Math.sin(a0) * R], [cx + Math.cos(a1) * R, cy + dy, hz + Math.sin(a1) * R], 0.32, o => { o.c = c2; o.sp = 0.5; }); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * 2 * Math.PI; m.rod([cx, cy + dy, hz], [cx + Math.cos(a) * R, cy + dy, hz + Math.sin(a) * R], 0.12, o => { o.c = P.weiss; o.noH = true; }); }
    for (let k = 0; k < 20; k++) { const a = k / 20 * 2 * Math.PI; m.ell(cx + Math.cos(a) * R, cy + dy * 1.15, hz + Math.sin(a) * R, 0.38, 0.38, 0.38, o => { o.c = P.nGelb; o.e = E(k % 2 ? P.warm : P.nPink, 2.2); o.noH = true; }); } }
  CYL(m, cx, cy, 0.2, hz - 0.1, hz + 0.1, P.anthr, P.anthr); m.rod([cx, cy - 2.6, hz], [cx, cy + 2.6, hz], 0.9, o => { o.c = P.gold; o.sp = 0.7; });
  for (let k = 0; k < gond; k++) { const a = k / gond * 2 * Math.PI + 0.3, gx = cx + Math.cos(a) * R, gz = hz + Math.sin(a) * R, c = BUNT[k % BUNT.length]; m.rod([gx, cy, gz], [gx, cy, gz - 1.6], 0.12, o => { o.c = P.anthr; });
    B(m, gx - 1.5, cy - 1.3, gz - 4.4, gx + 1.5, cy + 1.3, gz - 2.2, (o, u, vv) => { o.c = vv > 1.4 ? P.weiss : c; o.sp = 0.3; }, c); m.cone(gx, cy, 1.9, 0.3, gz - 2.2, 0.8, o => { o.c = c; }); }
  B(m, cx - 4, cy + 4.6, 0, cx + 4, cy + 7, 1, P.gold, mulc(HOLZ, 1)); m.light(cx, cy + 3, hz, 60, lin('#ffd890'), 0.8, 'neon'); }
// Autoscooter: Bahn mit Bande, Dach auf Stützen, Schild, Wagen mit Stromstange
function autoscooter(m, x0, y0, x1, y1, c1, c2) { const hz = 10;
  TOP(m, x0, y0, x1, y1, 1, (o, u, vv) => { o.c = mulc(lin('#5a6068'), 0.9 + (((Math.floor(u / 2) + Math.floor(vv / 2)) % 2) ? 0.08 : 0)); o.sp = 0.6; o.sh = 30; });
  for (const [a, b, c, d] of [[x0, y0, x1, y0 + 0.8], [x0, y1 - 0.8, x1, y1], [x0, y0, x0 + 0.8, y1], [x1 - 0.8, y0, x1, y1]]) B(m, a, b, 0, c, d, 2.2, (o, u, vv) => { o.c = Math.floor(u / 1.5) % 2 ? P.gelb : P.anthr; }, P.gelb);
  for (const [px, py] of [[x0 + 0.6, y0 + 0.6], [x1 - 0.6, y0 + 0.6], [x0 + 0.6, y1 - 0.6], [x1 - 0.6, y1 - 0.6], [(x0 + x1) / 2, y0 + 0.6], [(x0 + x1) / 2, y1 - 0.6]]) TUBE(m, [px, py, 2], [px, py, hz], 0.35, P.chrom, 0.6);
  B(m, x0 - 0.5, y0 - 0.5, hz, x1 + 0.5, y1 + 0.5, hz + 1.4, (o, u) => { o.c = Math.floor(u / 2) % 2 ? c1 : c2; o.sp = 0.3; }, (o, u, vv, X, Y) => { K.F73.BLECHDACH(o, u, vv, P.blech, 4510); const e = Math.min(u, vv, x1 - x0 + 1 - u, y1 - y0 + 1 - vv); if (e < 1) o.c = c1; else if (e < 1.5) o.c = P.weiss; }); K.F73.LUEFTER(m, x0 + 7, y0 + 5, hz + 1.4); K.F73.LUEFTER(m, x1 - 12, y0 + 5, hz + 1.4);
  for (let k = 0; k < 8; k++) { const t = (k + 0.5) / 8; m.ell(x0 + (x1 - x0) * t, y1 + 0.6, hz + 0.7, 0.35, 0.35, 0.35, o => { o.c = P.nGelb; o.e = E(k % 2 ? P.nPink : P.nGelb, 2.2); o.noH = true; }); }
  { const z = boardY(m, x0 + 4, x1 - 4, y1 + 0.2, hz + 1.4, ['BUMPER CARS'], { bg: lin('#1a1a2a'), rim: c1, fg: [P.nCyan], glow: 1.8, tiny: 1 }); void z; }
  const cars = [[0.2, 0.3, 0], [0.55, 0.25, 1], [0.8, 0.55, 2], [0.3, 0.7, 3], [0.62, 0.78, 4]]; for (const [tx, ty, k] of cars) { const x = x0 + 2 + (x1 - x0 - 6) * tx, y = y0 + 2 + (y1 - y0 - 6) * ty, c = BUNT[k * 2 % BUNT.length];
    m.ell(x + 1.6, y + 1.3, 2, 2, 1.5, 1, o => { o.c = lin('#2a2a2a'); }); B(m, x, y, 1.6, x + 3.4, y + 2.6, 3, (o, u, vv) => { o.c = mulc(c, vv > 0.8 ? 1.05 : 0.85); o.sp = 0.6; o.sh = 40; }, c); m.ell(x + 1.2, y + 1.3, 3.4, 0.8, 0.8, 0.6, o => { o.c = pick(k, [lin('#e8b890'), lin('#c89070'), lin('#8a5a3a')]); });
    TUBE(m, [x + 2.8, y + 1.3, 3], [x + 2.8, y + 1.3, hz], 0.1, P.anthr); } m.light((x0 + x1) / 2, (y0 + y1) / 2, hz - 1, 50, lin('#e0e8ff'), 0.6, 'neon'); }
// Zirkuszelt (Chapiteau): gestreifte Seitenwand, spitzes Dach um zwei Masten, Wimpel, Eingang vorn
function zelt(m, cx, cy, R, c1, c2) { const wz = 9, pz = 27;
  CYL(m, cx, cy, R, 0, wz, (o, u, vv) => { const a = u / R; o.c = Math.floor(u / 2.4) % 2 ? c1 : P.weiss; if (vv > wz - 1.2) o.c = P.gold; if (vv < 0.6) o.c = mulc(c1, 0.7); o.sp = 0.15; }, 0);
  m.cone(cx, cy, R + 1.2, 1.2, wz, pz - wz, (o, t, k) => { o.c = Math.floor(t / 6.2832 * 20) % 2 ? c1 : P.weiss; if (k > 0.94) o.c = P.gold; o.sp = 0.2; });
  for (let k = 0; k < 20; k++) { const a = k / 20 * 2 * Math.PI; for (let dz = 0; dz < 1.6; dz += 0.25) { const o = m.reset(); o.c = Math.floor(k) % 2 ? c1 : P.weiss; m.put(cx + Math.cos(a) * (R + 1.2), cy + Math.sin(a) * (R + 1.2), wz - dz, Math.cos(a), Math.sin(a), 0.2); } }
  TUBE(m, [cx, cy, pz - 1], [cx, cy, pz + 4], 0.3, P.gold, 0.6); FLAGPN(m, cx, cy, pz + 3, c1);
  F(m, 'y', cy + R + 0.1, cx - 3, cx + 3, 0, 7, (o, u, vv, w, h) => { const e = u < 0.6 || u > w - 0.6 || vv > h - 0.6; o.c = e ? P.gold : mixc(lin('#3a1a1a'), lin('#c88a3a'), vv / h * 0.6); if (!e) o.e = E(P.warm, 0.6); }, 0.6);
  { const z = boardY(m, cx - 12, cx + 12, cy + R + 1.6, 7.4, ['CIRCUS'], { bg: c1, rim: P.gold, fg: P.gelb, glow: 1.6 }); for (const px of [cx - 10, cx + 10]) post(m, px, cy + R + 1.6, z, P.gold, 0.35); }
  for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * Math.PI; TUBE(m, [cx + Math.cos(a) * (R + 1), cy + Math.sin(a) * (R + 1), wz - 0.4], [cx + Math.cos(a) * (R + 4), cy + Math.sin(a) * (R + 4), 0], 0.1, lin('#d8d0b8')); }
  m.light(cx, cy + R + 2, 6, 50, P.warm, 0.8, 'lamp'); }
// Musikpavillon (Stufe 1, Festwiese): achteckige Bühne mit gestreiftem Dach und Wimpeln
function musikpavillon(m, cx, cy, c1, c2) { const r = 8; CYL(m, cx, cy, r, 0, 1.6, (o, u) => { o.c = mulc(P.weiss, (u % 2) < 0.3 ? 0.85 : 1); }, (o, dx, dy) => { o.c = mulc(HOLZ, 0.9 + ((Math.floor(Math.hypot(dx, dy) * 1.4)) % 2 ? 0.1 : 0)); });
  for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * Math.PI + 0.39; TUBE(m, [cx + Math.cos(a) * (r - 0.6), cy + Math.sin(a) * (r - 0.6), 1.6], [cx + Math.cos(a) * (r - 0.6), cy + Math.sin(a) * (r - 0.6), 10], 0.35, P.weiss, 0.3); }
  m.cone(cx, cy, r + 1, 0.6, 10, 5, (o, t) => { o.c = Math.floor(t / 6.2832 * 16) % 2 ? c1 : P.weiss; o.sp = 0.2; }); m.ell(cx, cy, 15.4, 0.7, 0.7, 0.7, o => { o.c = P.gold; o.sp = 0.8; }); FLAGPN(m, cx, cy, 15.6, c2);
  for (let k = 0; k < 8; k++) { const a0 = k / 8 * 2 * Math.PI + 0.39, a1 = (k + 1) / 8 * 2 * Math.PI + 0.39; wimpel(m, [cx + Math.cos(a0) * (r + 0.6), cy + Math.sin(a0) * (r + 0.6), 9.6], [cx + Math.cos(a1) * (r + 0.6), cy + Math.sin(a1) * (r + 0.6), 9.6], 0.4, k); }
  for (const [dx, dy, c] of [[-2, 1, lin('#c8a040')], [2, -1, P.anthr]]) { TUBE(m, [cx + dx, cy + dy, 1.6], [cx + dx, cy + dy, 4], 0.15, P.anthr); m.ell(cx + dx, cy + dy, 4.4, 0.6, 0.6, 0.4, o => { o.c = c; o.sp = 0.7; }); }
  m.light(cx, cy, 8, 40, lin('#ffd890'), 0.6, 'lamp'); }
// Schiffschaukel (Stufe 2): Gerüst entlang X, zwei Boote
function schaukel(m, x, y, c1, c2) { for (const dx of [0, 14]) { TUBE(m, [x + dx, y - 4, 0], [x + dx, y, 13], 0.4, c1, 0.3); TUBE(m, [x + dx, y + 4, 0], [x + dx, y, 13], 0.4, c1, 0.3); } TUBE(m, [x, y, 13], [x + 14, y, 13], 0.45, P.gold, 0.6);
  for (const [bx, k] of [[x + 2.5, 0], [x + 8, 1]]) { const c = k ? c2 : P.rot; for (const dx of [0.4, 3.6]) m.rod([bx + dx, y, 13], [bx + dx, y, 4.6], 0.12, o => { o.c = P.chrom; }); B(m, bx, y - 1.6, 2.6, bx + 4, y + 1.6, 4.6, (o, u, vv) => { o.c = mulc(c, vv > 1.4 ? 1.1 : 0.9); o.sp = 0.4; }, mulc(c, 0.7)); }
  B(m, x - 1, y - 5, 0, x + 15, y + 5, 0.6, mulc(HOLZ, 0.9), mulc(HOLZ, 1)); }
// ---------- 32-JAHR34: Stufe 3 Geisterbahn „GHOST TRAIN“ (Spukschloss-Fassade, Schwingtüren, Wagen auf der Außenschleife, Gespenst auf dem Schild) ----------
// ---------- Stufe 4 „MISTLAND“: Achterbahn „MIST RUNNER“ mit Looping (Bahnhof, Kettenlift, Glühbirnen), großes Tor, Andenkenbude, Maskottchen (Eule / Fuchs / Wolke) ----------
const GBW = lin('#3a2a56'), GBW2 = lin('#58407e'), GBS = lin('#5a5468'), GBL = lin('#7aff6a'), GBV = lin('#b070ff'), GEIST = lin('#f4f6fa'), MOND = lin('#f0e090'), KUERB = lin('#f08a2a');
const HAUT = [lin('#e8b890'), lin('#c89070'), lin('#8a5a3a')], HAAR = [lin('#4a3020'), lin('#c8a050'), lin('#8a3a1a'), lin('#1e1a18')];
// kleines Gesicht (Kopf + Haar) – Fahrgäste; arme: Arme hoch
function kopf(m, x, y, z, k, arme) { const h = HAUT[k % 3]; m.ell(x, y, z, 0.75, 0.75, 0.8, o => { o.c = h; o.sp = 0.1; }); m.ell(x - 0.15, y, z + 0.45, 0.78, 0.8, 0.45, o => { o.c = HAAR[k % 4]; });
  if (arme) for (const s of [-1, 1]) m.rod([x, y + s * 0.7, z - 0.9], [x + 0.3, y + s * 1.2, z + 1.6], 0.22, o => { o.c = h; }); }
// Wilma fährt mit: blasse junge Frau mit Glockenhut und kleiner Laterne – nie gruselig, nur ein bisschen zu blass
function wilma(m, x, y, z) { const pale = lin('#dfe8f0'); m.ell(x, y, z, 0.7, 0.7, 0.75, o => { o.c = pale; o.e = E(lin('#c8e0ff'), 0.25); o.sp = 0.1; }); m.ell(x - 0.1, y, z + 0.4, 0.74, 0.76, 0.42, o => { o.c = lin('#b8c8d8'); o.e = E(lin('#c8e0ff'), 0.2); });
  m.ell(x, y, z + 0.5, 1, 1, 0.16, o => { o.c = lin('#c8d4e8'); o.e = E(lin('#e0f0ff'), 0.3); }); m.ell(x - 0.05, y, z + 0.75, 0.62, 0.62, 0.42, o => { o.c = lin('#d8e2f2'); o.e = E(lin('#e0f0ff'), 0.3); });   // Glockenhut (20er-Jahre)
  m.rod([x + 0.4, y + 0.6, z - 0.6], [x + 0.9, y + 1.1, z + 0.4], 0.16, o => { o.c = pale; }); m.ell(x + 0.95, y + 1.15, z + 0.9, 0.38, 0.38, 0.45, o => { o.c = lin('#fff0b0'); o.e = E(P.warm, 1.4); o.noH = true; }); }
// freundliches Laken-Gespenst (winkt), Höhe ~ 7*s
function gespenst(m, x, y, z, s, dir) { const d = dir || 1;
  m.cone(x, y, 2.4 * s, 1.5 * s, z, 3.4 * s, (o, t) => { o.c = mulc(GEIST, 0.92 + 0.08 * Math.cos(t * 5)); o.e = E(lin('#d8e8ff'), 0.22); o.sp = 0.15; });
  for (let k = 0; k < 7; k++) { const a = k / 7 * 2 * Math.PI; m.ell(x + Math.cos(a) * 2.2 * s, y + Math.sin(a) * 2.2 * s, z + 0.2 * s, 0.55 * s, 0.55 * s, 0.45 * s, o => { o.c = GEIST; o.e = E(lin('#d8e8ff'), 0.22); }); }
  m.ell(x, y, z + 4.4 * s, 1.9 * s, 1.9 * s, 2 * s, o => { o.c = GEIST; o.e = E(lin('#d8e8ff'), 0.22); o.sp = 0.2; });
  for (const sx of [-0.7, 0.7]) m.ell(x + sx * s, y + 1.6 * s * d, z + 4.8 * s, 0.38 * s, 0.25 * s, 0.55 * s, o => { o.c = lin('#1e1a2a'); o.noH = true; });
  for (const sx of [-1.15, 1.15]) m.ell(x + sx * s, y + 1.5 * s * d, z + 4 * s, 0.35 * s, 0.2 * s, 0.22 * s, o => { o.c = lin('#ffb0c0'); o.noH = true; });
  m.ell(x, y + 1.75 * s * d, z + 3.7 * s, 0.32 * s, 0.2 * s, 0.38 * s, o => { o.c = lin('#3a2a3a'); o.noH = true; });
  m.ell(x - 2.3 * s, y + 0.3 * s * d, z + 3.2 * s, 0.7 * s, 0.6 * s, 0.9 * s, o => { o.c = GEIST; o.e = E(lin('#d8e8ff'), 0.2); });
  m.rod([x + 1.8 * s, y, z + 3.4 * s], [x + 2.8 * s, y + 0.4 * s * d, z + 5.6 * s], 0.55 * s, o => { o.c = GEIST; o.e = E(lin('#d8e8ff'), 0.2); }); m.ell(x + 2.9 * s, y + 0.4 * s * d, z + 5.9 * s, 0.6 * s, 0.6 * s, 0.6 * s, o => { o.c = GEIST; }); }
function kuerbis(m, x, y, z, s) { m.ell(x, y, z + 1 * s, 1.3 * s, 1.3 * s, 1 * s, (o, u, vv, X, Y) => { o.c = mulc(KUERB, 0.85 + 0.15 * Math.cos(Math.atan2(Y - y, X - x) * 6)); o.sp = 0.3; });
  for (const f of [[-0.5, 1.4], [0.5, 1.4]]) m.ell(x + f[0] * s, y + 1.2 * s, z + f[1] * s, 0.25 * s, 0.15 * s, 0.25 * s, o => { o.c = lin('#ffe070'); o.e = E(P.warm, 1.8); o.noH = true; });
  m.ell(x, y + 1.22 * s, z + 0.7 * s, 0.6 * s, 0.15 * s, 0.18 * s, o => { o.c = lin('#ffe070'); o.e = E(P.warm, 1.8); o.noH = true; }); TUBE(m, [x, y, z + 1.9 * s], [x + 0.2, y, z + 2.4 * s], 0.18 * s, lin('#3a6a2a')); }
// Wandbild der Fassade: Nachthimmel, Mond, Sterne, freundliche Geister, Fledermäuse; Türen (Schwingtüren mit Lamellen, leuchten lila)
const DOORS = [8, 24];
function murY(o, u, vv, w, h) { const n = H2(u * 2, vv * 2, 4601); o.c = mixc(GBW, GBW2, clamp01(vv / h) * 0.8); o.sp = 0.1; if (vv < 1.2) { o.c = mulc(GBS, 0.85 + n * 0.25); return; }
  if (vv > h - 0.8) { o.c = mulc(GBV, 0.7); return; }
  for (const dc of DOORS) { const du = Math.abs(u - dc); if (du < 2.9 && vv < 7.4 - (du > 2.4 ? 0 : 0)) { if (du > 2.4 || vv > 6.9) { o.c = mulc(GBS, 1.1); return; } o.c = (Math.floor(u * 2) % 2) ? lin('#1a1024') : lin('#26163a'); o.e = E(GBV, 0.35); if (vv < 1.8) o.c = lin('#120a1a'); return; } }
  { const d = Math.hypot(u - 15.8, vv - 10.6); if (d < 2.2) { o.c = mixc(MOND, P.weiss, d < 1.4 ? 0.3 : 0); o.e = E(MOND, 0.45); if (Math.hypot(u - 16.6, vv - 11.2) < 1.5) { o.c = mixc(GBW2, MOND, 0.2); o.e = null; } return; } }
  if (n > 0.965 && vv > 8) { o.c = lin('#fff8d0'); o.e = E(lin('#fff8d0'), 0.6); return; }
  for (const [gu, gv] of [[3.2, 9.4], [28.6, 10.2], [12.4, 11.6], [20.6, 9.2]]) { const dx = (u - gu) / 1.2, dy = (vv - gv) / 1.7; if (dx * dx + dy * dy < 1 || (dy < 0 && dy > -1.3 && Math.abs(dx) < 1 - (Math.floor(u * 2) % 2) * 0.3)) { o.c = mulc(GEIST, 0.95); o.e = E(lin('#d8e8ff'), 0.3);
      if ((Math.abs(dx + 0.4) < 0.22 || Math.abs(dx - 0.4) < 0.22) && Math.abs(dy - 0.2) < 0.25) { o.c = lin('#1e1a2a'); o.e = null; } return; } }
  for (const [bu, bv] of [[6.4, 12.4], [25.4, 12.6]]) { const dx = u - bu, dy = vv - bv; if (Math.abs(dy) < 0.35 + 0.1 * Math.abs(dx) && Math.abs(dx) < 1.6 && !(Math.abs(dx) > 0.4 && dy < -0.15)) { o.c = lin('#120a1a'); return; } }
  if ((Math.floor(u / 2) + Math.floor(vv)) % 7 === 0 && n > 0.6) o.c = mulc(o.c, 1.12); }
function murX(o, u, vv, w, h) { const n = H2(u * 2, vv * 2, 4611); o.c = mixc(GBW, GBW2, clamp01(vv / h) * 0.8); o.sp = 0.1; if (vv < 1.2) { o.c = mulc(GBS, 0.85 + n * 0.25); return; } if (vv > h - 0.8) { o.c = mulc(GBV, 0.7); return; }
  { const d = Math.hypot(u - 4.2, vv - 9.8); if (d < 2.6) { o.c = MOND; o.e = E(MOND, 0.45); return; } }
  // Baum-Silhouette rechts, Spukhaus mit gelben Fenstern in der Mitte
  if (u > 14 && u < 18.5 && vv < 4 + (u - 14) * 1.6 && vv < 11.2 - (u - 14) * 0.9) { o.c = lin('#16101e'); if (((Math.floor(u * 2) + Math.floor(vv * 2)) % 5 === 0) && vv > 4 && vv < 8) { o.c = lin('#ffd860'); o.e = E(P.warm, 0.8); } return; }
  if (Math.abs(u - 10) < 0.5 && vv < 11) { o.c = lin('#16101e'); return; } if (vv > 8 && vv < 9 + (Math.abs(u - 10) < 3 ? 1 : 0) && Math.abs(u - 10 + (vv - 8) * 1.4) < 2.2) { o.c = lin('#16101e'); return; }
  { const dx = (u - 8) / 1.3, dy = (vv - 5) / 1.8; if (dx * dx + dy * dy < 1) { o.c = GEIST; o.e = E(lin('#d8e8ff'), 0.3); if ((Math.abs(dx + 0.4) < 0.22 || Math.abs(dx - 0.4) < 0.22) && Math.abs(dy - 0.2) < 0.25) { o.c = lin('#1e1a2a'); o.e = null; } return; } }
  if (n > 0.965 && vv > 7) { o.c = lin('#fff8d0'); o.e = E(lin('#fff8d0'), 0.6); } }
function murB(o, u, vv, w, h) { o.c = mulc(GBW, 0.9 + ((u % 2.4) < 0.3 ? -0.15 : 0)); o.sp = 0.05; if (vv < 1.2) { o.c = mulc(GBS, 0.9); return; } if (vv > h - 0.8) { o.c = mulc(GBV, 0.6); return; }
  if (u > 12 && u < 14.6 && vv < 6) { o.c = vv > 5.5 || u < 12.4 || u > 14.2 ? mulc(HOLZD, 0.8) : mulc(HOLZ, 0.75); if (u > 13.7 && u < 14 && Math.abs(vv - 3) < 0.3) o.c = P.gold; return; }   // Personaltür
  for (const [bu, bv] of [[5, 10.4], [9.4, 11.6], [22, 10.8], [27.4, 11.8]]) { const dx = u - bu, dy = vv - bv; if (Math.abs(dy) < 0.35 + 0.1 * Math.abs(dx) && Math.abs(dx) < 1.6 && !(Math.abs(dx) > 0.4 && dy < -0.15)) { o.c = lin('#120a1a'); return; } }
  { const dx = (u - 19) / 1.3, dy = (vv - 6.5) / 1.8; if (dx * dx + dy * dy < 1 || (dy < 0 && dy > -1.3 && Math.abs(dx) < 1 - (Math.floor(u * 2) % 2) * 0.3)) { o.c = GEIST; o.e = E(lin('#d8e8ff'), 0.3); if ((Math.abs(dx + 0.4) < 0.22 || Math.abs(dx - 0.4) < 0.22) && Math.abs(dy - 0.2) < 0.25) { o.c = lin('#1e1a2a'); o.e = null; } return; } }
  if (H2(u * 2, vv * 2, 4621) > 0.975 && vv > 6) { o.c = lin('#fff8d0'); o.e = E(lin('#fff8d0'), 0.4); } }
// Gleis (zwei Schienen + Schwellen) entlang einer Punkt-Liste (x, y)
function gleis(m, pts, z, col) { for (let i = 0; i + 1 < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L, ny = (bx - ax) / L;
    for (const s of [-0.9, 0.9]) m.rod([ax + nx * s, ay + ny * s, z + 0.3], [bx + nx * s, by + ny * s, z + 0.3], 0.18, o => { o.c = col; o.sp = 0.6; o.sh = 30; });
    for (let t = 0; t < L; t += 1.1) { const x = ax + (bx - ax) * t / L, y = ay + (by - ay) * t / L; m.rod([x - nx * 1.3, y - ny * 1.3, z], [x + nx * 1.3, y + ny * 1.3, z], 0.2, o => { o.c = mulc(HOLZD, 0.8); }); } } }
// Geisterbahn-Wagen (Fledermaus-Schild vorn), entlang +x oder -y
function gbWagen(m, x, y, ax, col, mit) { const along = ax === 'x', L = 4.2, W = 2.6;
  const [x0, y0, x1, y1] = along ? [x - L / 2, y - W / 2, x + L / 2, y + W / 2] : [x - W / 2, y - L / 2, x + W / 2, y + L / 2];
  B(m, x0, y0, 0.8, x1, y1, 2.8, (o, u, vv) => { o.c = mulc(col, vv > 1.5 ? 1.08 : 0.9); o.sp = 0.6; o.sh = 40; if (vv < 0.4) o.c = lin('#1e1a18'); }, (o, u, vv) => { o.c = mulc(col, 0.6); });
  // Schild vorn: Fledermausflügel mit gelben Augen
  const fx = along ? x1 : x, fy = along ? y : y0;
  if (along) B(m, x1 - 0.4, y - 1.6, 1.4, x1 + 0.3, y + 1.6, 4.8, (o, u, vv, w, h, f) => { o.c = lin('#2a1e3a'); o.sp = 0.3; if ((f === 'x') && vv > 2.1 && vv < 2.8 && (Math.abs(u - 1.0) < 0.35 || Math.abs(u - 2.2) < 0.35)) { o.c = lin('#ffe040'); o.e = E(lin('#ffe040'), 1.6); } if (vv > 3 && (u < 0.5 || u > w - 0.5)) o.c = mulc(GBV, 0.9); }, lin('#3a2a52'));
  else B(m, x - 1.6, y0 - 0.3, 1.4, x + 1.6, y0 + 0.4, 4.8, (o, u, vv, w) => { o.c = lin('#2a1e3a'); o.sp = 0.3; if (vv > 2.1 && vv < 2.8 && (Math.abs(u - 1.0) < 0.35 || Math.abs(u - 2.2) < 0.35)) { o.c = lin('#ffe040'); o.e = E(lin('#ffe040'), 1.6); } if (vv > 3 && (u < 0.5 || u > w - 0.5)) o.c = mulc(GBV, 0.9); }, lin('#3a2a52'));
  void fx; void fy;
  for (const [wx, wy] of along ? [[x0 + 0.8, y0], [x1 - 0.8, y0], [x0 + 0.8, y1], [x1 - 0.8, y1]] : [[x0, y0 + 0.8], [x1, y0 + 0.8], [x0, y1 - 0.8], [x1, y1 - 0.8]]) m.ell(wx, wy, 0.7, 0.5, 0.5, 0.5, o => { o.c = P.anthr; });
  if (mit) mit(x0, y0, x1, y1); }
function geisterbahn(m, x0, y0, x1, y1, lv) { const h = 13;
  B(m, x0, y0, 0, x1, y1, h, (o, u, vv, w, hh, f) => f === 'y' ? murY(o, u, vv, w, hh) : f === 'x' || f === 'l' ? murX(o, f === 'l' ? w - u : u, vv, w, hh) : murB(o, u, vv, w, hh), (o, u, vv) => { o.c = mulc(lin('#3a3440'), 0.9 + H2(u * 2, vv * 2, 4631) * 0.15); o.sp = 0.2; });
  // Zinnen ringsum
  for (let a = x0; a <= x1 - 1.4; a += 3) for (const yy of [y0, y1 - 1.2]) B(m, a, yy, h, a + 1.4, yy + 1.2, h + 1.8, (o, u, vv) => { o.c = mulc(GBW2, 0.95); if (vv > 1.3) o.c = mulc(GBV, 0.75); }, mulc(GBV, 0.8));
  for (let a = y0 + 3; a <= y1 - 2.6; a += 3) for (const xx of [x0, x1 - 1.2]) B(m, xx, a, h, xx + 1.2, a + 1.4, h + 1.8, (o, u, vv) => { o.c = mulc(GBW2, 0.95); if (vv > 1.3) o.c = mulc(GBV, 0.75); }, mulc(GBV, 0.8));
  // Türmchen vorn mit spitzem Dach und schmalen grünen Fenstern
  for (const [tx, ty, k] of [[x0 + 1.6, y1 - 1, 0], [x1 - 1.6, y1 - 1, 1]]) { CYL(m, tx, ty, 2.4, 0, 19, (o, u, vv) => { o.c = mulc(GBS, 0.85 + H2(u * 3, vv * 2, 4641 + k) * 0.2); if (Math.floor(vv / 1.5) % 2 && (u % 1.6) < 0.2) o.c = mulc(GBS, 0.7); if (vv > 12 && vv < 14.5 && Math.abs(((u + 0.4) % 3.8) - 1.9) < 0.35) { o.c = GBL; o.e = E(GBL, 1.2); } o.sp = 0.1; }, mulc(GBS, 0.9));
    m.cone(tx, ty, 3, 0.2, 19, 5.5, (o, t, kk) => { o.c = mulc(lin('#5a2a7a'), 0.85 + (Math.floor(kk * 6) % 2) * 0.15); o.sp = 0.2; }); m.ell(tx, ty, 24.8, 0.4, 0.4, 0.4, o => { o.c = P.gold; o.sp = 0.8; }); if (k) FLAGPN(m, tx, ty, 24.6, GBL); }
  // großes Schild über den Türen, Gespenst schaut über die Kante
  { const z = boardY(m, x0 + 4, x1 - 4, y1 + 0.6, h + 0.8, ['GHOST TRAIN'], { bg: lin('#1a1028'), rim: GBL, fg: GBL, glow: 2, tiny: 1 }); for (const px of [x0 + 5, x1 - 5]) post(m, px, y1 + 0.6, h + 0.8, GBV, 0.3);
    gespenst(m, x1 - 7.5, y1 + 0.2, z, 0.8, 1); m.sign = { X: (x0 + x1) / 2, Y: y1, Z: z - 4, c: 'gold' }; }
  // Spinnennetz an der Ecke, Kürbisse an den Türen, grüne Lampen
  for (let k = 0; k < 5; k++) { const a = k / 4 * Math.PI / 2; m.rod([x1 + 0.1, y1 - 0.1, h - 0.2], [x1 + 0.1 - Math.cos(a) * 0.1, y1 - 0.1 - Math.sin(a) * 3.2 + Math.cos(a) * 0, h - 0.2 - Math.cos(a) * 3.2], 0.06, o => { o.c = lin('#d8d8e0'); o.noH = true; }); }
  for (const dc of DOORS) for (const s of [-1, 1]) kuerbis(m, x0 + dc + s * 3.8, y1 + 1.4, 0, 0.75);
  for (const lx of [x0 + 2.2, x1 - 2.2]) { TUBE(m, [lx, y1 + 3.2, 0], [lx, y1 + 3.2, 7], 0.3, P.anthr, 0.4); m.ell(lx, y1 + 3.2, 7.8, 0.9, 0.9, 0.9, o => { o.c = mixc(GBL, W1, 0.3); o.e = E(GBL, 1.8); o.noH = true; }); }
  m.light((x0 + x1) / 2, y1 + 3, 6, 50, GBL, 0.7, 'neon'); m.light(x0 + DOORS[0], y1 + 1, 3, 30, GBV, 0.5, 'neon'); m.light(x0 + DOORS[1], y1 + 1, 3, 30, GBV, 0.5, 'neon');
  // Gleis-Schleife vor der Fassade (aus Tür A hinaus, durch Tür B hinein)
  { const xa = x0 + DOORS[0], xb = x0 + DOORS[1], yb = y1 + 5.2, r = 2.6, P0 = [[xa, y1 - 0.3], [xa, yb - r]];
    for (let k = 1; k <= 4; k++) { const a = Math.PI - k / 4 * Math.PI / 2; P0.push([xa + r + Math.cos(a) * r, yb - r + Math.sin(a) * r]); }
    P0.push([xb - r, yb]); for (let k = 1; k <= 4; k++) { const a = Math.PI / 2 - k / 4 * Math.PI / 2; P0.push([xb - r + Math.cos(a) * r, yb - r + Math.sin(a) * r]); } P0.push([xb, y1 - 0.3]);
    TOP(m, x0 + 2, y1, x1 - 2, yb + 2.2, 0.5, (o, u, vv) => { o.c = mulc(lin('#5a5048'), 0.9 + H2(u * 2, vv * 2, 4651) * 0.15); o.sp = 0.1; });
    gleis(m, P0, 0.6, lin('#a8a8b0'));
    // Wagen 1 unten: zwei Kinder mit Armen hoch – und ganz hinten eine Dritte, die nicht auf dem Fahrschein steht
    gbWagen(m, (xa + xb) / 2 + 0.6, yb, 'x', lin('#d8342c'), (a0, b0, a1) => { kopf(m, a1 - 1.3, yb, 3.6, 0, 1); kopf(m, a1 - 2.9, yb, 3.6, 2, 1); wilma(m, a0 + 0.6, yb - 0.2, 3.4); void b0; });
    gbWagen(m, xb, y1 + 1.6, 'y', lin('#2a6ad0'), (a0, b0) => { kopf(m, xb, b0 + 2.4, 3.6, 1, 0); void a0; }); }
  // Warteschlange links mit roter Kordel
  { const qx = x0 + 3.4, P1 = [[qx, y1 + 2.8], [qx, y1 + 7.6], [x0 + DOORS[0] - 1.6, y1 + 7.6]]; for (const [px, py] of P1) { TUBE(m, [px, py, 0], [px, py, 3.2], 0.28, P.gold, 0.7); m.ell(px, py, 3.4, 0.4, 0.4, 0.4, o => { o.c = P.gold; o.sp = 0.8; }); }
    CHAIN(m, [P1[0][0], P1[0][1], 2.8], [P1[1][0], P1[1][1], 2.8], 0.5, 0, [lin('#c8283a')]); CHAIN(m, [P1[1][0], P1[1][1], 2.8], [P1[2][0], P1[2][1], 2.8], 0.5, 1, [lin('#c8283a')]); }
  // Rückseite: Technik (Stromkasten, Kisten)
  B(m, x0 + 6, y0 - 3, 0, x0 + 11, y0, 4, (o, u, vv) => { o.c = mulc(P.blech, 0.85 + ((u % 1.2) < 0.2 ? -0.1 : 0)); o.sp = 0.4; if (vv > 1.5 && vv < 2.6 && u > 1 && u < 2) { o.c = P.gelb; } }, P.blechD); crates(m, x1 - 9, y0 - 3, 3, 7);
  void lv; }
// ---------- Achterbahn „MIST RUNNER“: geschlossene Strecke (Punkte x, y, z), mit Looping; Schienen per Parallel-Transport (auch über Kopf richtig) ----------
function bahnPunkte() { const K0 = [[6, 41, 4], [6, 31, 4], [6, 27, 6], [6, 14, 24], [6.6, 8, 31], [9, 4.6, 33], [15, 3.6, 33], [21, 3.8, 31], [27, 4.4, 22], [32, 5, 10], [37, 6.2, 5.6], [40.4, 9.6, 5.2], [42, 13, 5.2]];
  const pts = [], cr = (p0, p1, p2, p3, t) => p1.map((v, i) => 0.5 * (2 * v + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * v + 4 * p2[i] - p3[i]) * t * t + (-p0[i] + 3 * v - 3 * p2[i] + p3[i]) * t * t * t));
  const seg = (L, n) => { for (let i = 0; i + 1 < L.length; i++) { const p0 = L[Math.max(0, i - 1)], p3 = L[Math.min(L.length - 1, i + 2)]; for (let k = 0; k < n; k++) pts.push(cr(p0, L[i], L[i + 1], p3, k / n)); } };
  seg(K0, 6); const ls = pts.length;
  for (let k = 0; k < 36; k++) { const t = k / 36, a = t * 2 * Math.PI; pts.push([42 + 2.6 * t, 13 + 7 * Math.sin(a), 12 - 7 * Math.cos(a)]); }   // Looping (Ebene y-z, seitlich versetzt)
  const le = pts.length; const K1 = [[44.6, 13, 5.2], [44.8, 20, 5.4], [44.4, 27, 6.4], [42, 31.6, 9], [36, 33.4, 13], [28, 33.6, 16.4], [20, 33.4, 11], [13.4, 34, 6.4], [8.6, 36.6, 4.4], [6, 41, 4], [6, 31, 4]];
  seg(K1, 6); pts.length -= 6; return { pts, ls, le }; }   // letztes Stück (= Bahnhof) gibt es schon am Anfang
let BAHN = null;
function achterbahn(m, c1) { if (!BAHN) BAHN = bahnPunkte(); const { pts, ls, le } = BAHN, n = pts.length, RAIL = lin('#d8342c'), SUP = lin('#e8e8e0'), up = [0, 0, 1];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nrm = a => { const L = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / L, a[1] / L, a[2] / L]; }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  let side = null; const SD = [], NN = [];
  for (let i = 0; i < n; i++) { const T = nrm(sub(pts[(i + 1) % n], pts[(i - 1 + n) % n])); if (!side) side = nrm(crs(T, up)); else { const d = dot(side, T); side = nrm([side[0] - T[0] * d, side[1] - T[1] * d, side[2] - T[2] * d]); } SD.push(side); NN.push(nrm(crs(side, T))); }
  const at = (i, s, q) => { const p = pts[i], S0 = SD[i], N0 = NN[i]; return [p[0] + S0[0] * s + N0[0] * q, p[1] + S0[1] * s + N0[1] * q, p[2] + S0[2] * s + N0[2] * q]; };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n;
    for (const s of [-0.9, 0.9]) m.rod(at(i, s, 0), at(j, s, 0), 0.24, o => { o.c = RAIL; o.sp = 0.7; o.sh = 40; });
    m.rod(at(i, 0, -0.9), at(j, 0, -0.9), 0.36, o => { o.c = mulc(RAIL, 0.75); o.sp = 0.5; });
    if (i % 2 === 0) { m.rod(at(i, -0.9, 0), at(i, 0, -0.9), 0.12, o => { o.c = mulc(RAIL, 0.6); }); m.rod(at(i, 0.9, 0), at(i, 0, -0.9), 0.12, o => { o.c = mulc(RAIL, 0.6); }); }
    if (i % 4 === 1) { const b = at(i, 0, 0.5); m.ell(b[0], b[1], b[2] + 0.2, 0.3, 0.3, 0.3, o => { o.c = P.nGelb; o.e = E(i % 8 === 1 ? P.warm : P.nPink, 2); o.noH = true; }); } }
  // Kettenlift (dunkle Kette zwischen den Schienen) auf dem Anstieg
  for (let i = 12; i < 24; i++) m.rod(at(i, 0, 0.15), at(i + 1, 0, 0.15), 0.12, o => { o.c = P.anthr; o.sp = 0.6; });
  // Stützen: alle paar Punkte senkrecht zum Boden (nicht im Looping, dort Stützen nur unten und an den Seiten)
  for (let i = 2; i < n - 1; i += 7) { if (i >= ls - 2 && i < le + 2) continue; const p = at(i, 0, -1.2); if (p[2] < 2.2) continue; { const r = p[2] > 18 ? 0.5 : 0.4; B(m, p[0] - r, p[1] - r, 0, p[0] + r, p[1] + r, p[2], (o, u, vv) => { o.c = mulc(SUP, (vv % 3) < 0.3 ? 0.85 : 1); o.sp = 0.3; }, SUP); } CYL(m, p[0], p[1], 0.8, 0, 0.6, CONCD, CONC); }
  for (const k of [9, 27]) { const p = at(ls + k, 0, 0), q = 1.9 * Math.sign(SD[ls + k][0] || 1); B(m, p[0] + q - 0.4, p[1] - 0.4, 0, p[0] + q + 0.4, p[1] + 0.4, p[2], SUP, SUP); m.rod([p[0] + q, p[1], p[2] - 0.3], [p[0], p[1], p[2] - 0.3], 0.3, o => { o.c = SUP; }); CYL(m, p[0] + q, p[1], 0.9, 0, 0.6, CONCD, CONC); }
  // Zug auf dem Lift: 4 Wagen, Fahrgäste mit Armen hoch
  for (let k = 0; k < 4; k++) { const i = 21 - k * 2, a = at(i, 0, 0.9), b = at(i + 1, 0, 0.9), col = BUNT[(k * 3 + 1) % BUNT.length];
    m.rod(a, b, 1.15, o => { o.c = col; o.sp = 0.6; o.sh = 40; }); const hc = at(i, 0, 2.1); kopf(m, hc[0], hc[1], hc[2], k, k % 2 === 0); }
  m.light(6, 20, 20, 60, lin('#ffd890'), 0.6, 'neon'); m.light(30, 20, 14, 60, lin('#ffd890'), 0.5, 'neon'); void c1; }
// Bahnhof der Achterbahn (Dach, Schild „MIST RUNNER“, Schranken)
function bahnhof(m, x0, y0, x1, y1, c1, c2) { const hz = 9;
  B(m, x0, y0, 0, x1, y1, 2.4, (o, u, vv) => { o.c = mulc(CONC, 0.9 + ((u % 2) < 0.2 ? -0.08 : 0)); }, (o, u, vv) => { o.c = mulc(HOLZ, 0.9 + ((Math.floor(vv * 1.2)) % 2 ? 0.08 : 0)); });
  for (const [px, py] of [[x0 + 0.5, y0 + 0.5], [x1 - 0.5, y0 + 0.5], [x0 + 0.5, y1 - 0.5], [x1 - 0.5, y1 - 0.5]]) TUBE(m, [px, py, 2.4], [px, py, hz], 0.35, P.weiss, 0.3);
  B(m, x0 - 0.8, y0 - 0.8, hz, x1 + 0.8, y1 + 0.8, hz + 1.2, (o, u) => { o.c = Math.floor(u / 1.6) % 2 ? c1 : P.weiss; o.sp = 0.3; }, (o, u, vv) => { o.c = mulc(c2, (Math.floor(u) + Math.floor(vv)) % 2 ? 0.85 : 0.95); o.sp = 0.3; });
  boardX(m, y0 + 1, y1 - 1, x1 + 1.2, hz + 1.2, ['MIST', 'RUNNER'], { bg: lin('#1a2a48'), rim: P.gold, fg: [P.weiss, P.nCyan], glow: 1.6, tiny: 1 });
  for (let k = 0; k < 6; k++) { const t = (k + 0.5) / 6; m.ell(x1 + 0.9, y0 + (y1 - y0) * t, hz + 0.6, 0.3, 0.3, 0.3, o => { o.c = P.nGelb; o.e = E(k % 2 ? P.warm : P.nCyan, 2); o.noH = true; }); }
  // Treppe + Schranke vorn
  for (let k = 0; k < 4; k++) B(m, x1, y1 - 4 + k * 0, k * 0.6, x1 + 2.4 - k * 0.6, y1 - 1, (k + 1) * 0.6, mulc(CONCD, 1.05), CONC);
  m.light((x0 + x1) / 2, (y0 + y1) / 2, hz - 1, 40, lin('#ffd890'), 0.6, 'lamp'); }
// ---------- Maskottchen: eule (Ozzie), fuchs (Rusty), nebel (Misty) – Höhe ~ 7*s, Blick nach +y ----------
function maskottchen(m, x, y, z, s, typ) {
  if (typ === 'fuchs') { const OR = lin('#e0702a'), WS = lin('#f8f0e0');
    m.ell(x, y - 1.8 * s, z + 1.6 * s, 1 * s, 2.2 * s, 1 * s, o => { o.c = OR; }); m.ell(x + 0.4 * s, y - 3.4 * s, z + 2.6 * s, 0.9 * s, 1 * s, 0.9 * s, o => { o.c = WS; });
    m.ell(x, y, z + 2.4 * s, 1.6 * s, 1.4 * s, 2.3 * s, o => { o.c = OR; o.sp = 0.15; }); m.ell(x, y + 0.9 * s, z + 2.2 * s, 1 * s, 0.6 * s, 1.6 * s, o => { o.c = WS; });
    m.ell(x, y + 0.3 * s, z + 5.3 * s, 1.5 * s, 1.3 * s, 1.3 * s, o => { o.c = OR; o.sp = 0.15; }); m.ell(x, y + 1.4 * s, z + 4.9 * s, 0.75 * s, 0.9 * s, 0.6 * s, o => { o.c = WS; }); m.ell(x, y + 2.25 * s, z + 5 * s, 0.3 * s, 0.25 * s, 0.25 * s, o => { o.c = lin('#1e1a18'); o.sp = 0.8; });
    for (const sx of [-0.65, 0.65]) { m.ell(x + sx * s, y + 1.15 * s, z + 5.7 * s, 0.22 * s, 0.15 * s, 0.3 * s, o => { o.c = lin('#1e1a18'); o.noH = true; }); m.cone(x + sx * 1.6 * s, y + 0.2 * s, 0.55 * s, 0.05, z + 6.1 * s, 1.5 * s, (o, t, k) => { o.c = k > 0.6 ? lin('#3a2418') : OR; }); }
    m.ell(x, y + 0.6 * s, z + 4.1 * s, 1.5 * s, 1.2 * s, 0.35 * s, o => { o.c = lin('#2a6ad0'); }); for (const sx of [-0.8, 0.8]) m.ell(x + sx * s, y + 0.4 * s, z + 0.4 * s, 0.6 * s, 0.8 * s, 0.4 * s, o => { o.c = lin('#3a2418'); });
    m.rod([x + 1.4 * s, y + 0.2 * s, z + 3.4 * s], [x + 2.2 * s, y + 0.6 * s, z + 5.6 * s], 0.4 * s, o => { o.c = OR; }); return; }
  if (typ === 'nebel') { const WO = lin('#f4f6fa'), puff = (dx, dy, dz, r) => m.ell(x + dx * s, y + dy * s, z + dz * s, r * s, r * s, r * 0.9 * s, o => { o.c = mulc(WO, 0.94 + 0.06 * dz / 6); o.sp = 0.15; });
    puff(0, 0, 2.2, 2.2); puff(-1.7, -0.3, 2.6, 1.5); puff(1.7, -0.3, 2.6, 1.5); puff(0, 0, 4.4, 1.9); puff(-1, -0.4, 5.4, 1.2); puff(1.1, -0.4, 5.3, 1.1); puff(-2.6, 0, 1.4, 1); puff(2.6, 0, 1.4, 1);
    for (const sx of [-0.7, 0.7]) m.ell(x + sx * s, y + 1.9 * s, z + 3.7 * s, 0.28 * s, 0.2 * s, 0.45 * s, o => { o.c = lin('#1e1a2a'); o.noH = true; });
    for (const sx of [-1.3, 1.3]) m.ell(x + sx * s, y + 1.8 * s, z + 3 * s, 0.38 * s, 0.2 * s, 0.25 * s, o => { o.c = lin('#ffb0c0'); o.noH = true; });
    for (let k = -2; k <= 2; k++) m.ell(x + k * 0.22 * s, y + 2.05 * s, z + (2.55 - (2 - Math.abs(k)) * 0.12) * s, 0.14 * s, 0.12 * s, 0.12 * s, o => { o.c = lin('#3a2a3a'); o.noH = true; });
    m.ell(x, y + 1.9 * s, z + 1.6 * s, 0.6 * s, 0.25 * s, 0.35 * s, o => { o.c = lin('#2a6ad0'); }); m.ell(x, y + 1.95 * s, z + 1.6 * s, 0.2 * s, 0.2 * s, 0.2 * s, o => { o.c = lin('#f0c02c'); });
    m.cone(x + 0.6 * s, y, 0.9 * s, 0.7 * s, z + 6.2 * s, 1.4 * s, o => { o.c = lin('#3a3a5a'); o.sp = 0.3; }); CYL(m, x + 0.6 * s, y, 1.4 * s, z + 6.1 * s, z + 6.3 * s, lin('#3a3a5a'), lin('#3a3a5a')); return; }
  // eule (Standard): braun, große Augen, Ohrbüschel, trägt eine Laterne
  const BR = lin('#8a5a32'), HE = lin('#e8d0a0');
  m.ell(x, y, z + 3 * s, 2.1 * s, 1.8 * s, 3 * s, o => { o.c = BR; o.sp = 0.15; }); m.ell(x, y + 1 * s, z + 2.4 * s, 1.3 * s, 0.9 * s, 1.9 * s, (o, u, vv, X, Y, Z) => { o.c = Math.floor((Z || 0) * 2) % 2 ? HE : mulc(HE, 0.9); });
  m.ell(x, y + 1.1 * s, z + 4.7 * s, 1.7 * s, 0.7 * s, 1.2 * s, o => { o.c = lin('#f0e0c0'); });
  for (const sx of [-0.75, 0.75]) { m.ell(x + sx * s, y + 1.6 * s, z + 4.9 * s, 0.62 * s, 0.3 * s, 0.62 * s, o => { o.c = P.weiss; o.noH = true; }); m.ell(x + sx * s, y + 1.85 * s, z + 4.85 * s, 0.32 * s, 0.15 * s, 0.34 * s, o => { o.c = lin('#1e1a18'); o.noH = true; o.sp = 0.8; });
    m.cone(x + sx * 1.6 * s, y + 0.2 * s, 0.5 * s, 0.05, z + 5.9 * s, 1.3 * s, o => { o.c = mulc(BR, 0.85); }); m.ell(x + sx * 2 * s, y, z + 2.8 * s, 0.6 * s, 1.2 * s, 1.8 * s, o => { o.c = mulc(BR, 0.85); }); m.ell(x + sx * 0.6 * s, y + 0.8 * s, z + 0.25 * s, 0.5 * s, 0.6 * s, 0.25 * s, o => { o.c = lin('#f0a020'); }); }
  m.ell(x, y + 1.85 * s, z + 4.2 * s, 0.3 * s, 0.3 * s, 0.35 * s, o => { o.c = lin('#f0a020'); o.sp = 0.5; });
  m.rod([x + 2.3 * s, y + 0.6 * s, z + 3.4 * s], [x + 2.4 * s, y + 0.8 * s, z + 2.4 * s], 0.08 * s, o => { o.c = P.anthr; }); m.ell(x + 2.4 * s, y + 0.8 * s, z + 1.9 * s, 0.5 * s, 0.5 * s, 0.62 * s, o => { o.c = lin('#fff0b0'); o.e = E(P.warm, 1.8); o.noH = true; }); }
function statue(m, x, y, typ) { B(m, x - 2.6, y - 2.4, 0, x + 2.6, y + 2.4, 2, (o, u, vv, w, h, f) => { o.c = mulc(CONC, 0.88 + H2(u * 2, vv * 2, 4661) * 0.15); if (f === 'y' && vv > 0.5 && vv < 1.5 && u > 1 && u < w - 1) { o.c = P.gold; o.sp = 0.8; } }, mulc(CONC, 1.05)); maskottchen(m, x, y, 2, 1.45, typ); }
function fair(m, v, lv, zirkus, masko) {   /* 32-JAHR34: lv 3 Geisterbahn, lv 4 Mistland (masko = eule | fuchs | nebel) */
  const c1 = pick(v, [lin('#c8283a'), lin('#2a5ac8'), lin('#c8283a'), lin('#1a8a7a')]), c2 = pick(v, [lin('#2a5ac8'), lin('#e8b020'), lin('#1a8a7a'), lin('#c8283a')]);
  const sand = (X, Y) => (Math.abs(X - 64) < 7 && Y > 40) || Math.hypot((X - 64) / 1.4, Y - 50) < 12 || Math.hypot(X - 28, Y - 46) < 14 || (Y > 40 && Y < 60 && X > 36 && X < 92) || (lv >= 2 && X > 80 && X < 122 && Y > 30 && Y < 58) || (zirkus && Math.hypot(X - 66, Y - 20) < 19) || (lv >= 3 && X > 90 && X < 126 && Y > 78 && Y < 90) || (lv >= 4 && ((X < 14 && Y > 26 && Y < 50) || (X > 28 && X < 46 && Y > 76 && Y < 90)));
  G(m, 0.5, 0.5, 127.5, 95.5, (o, u, vv, X, Y) => { if (sand(X, Y)) { o.c = mulc(lin('#c8b48a'), 0.86 + H2(X, Y, 4501) * 0.18); if (H2(X, Y, 4502) > 0.9) o.c = mixc(o.c, P.rasen2, 0.5); return; } gLawn(4503)(o, u, vv, X, Y); if (H2(X * 0.5, Y * 0.5, 4504) > 0.982) o.c = mixc(o.c, pick(Math.floor(X + Y), [lin('#f0e8a0'), P.weiss, lin('#f0b0c0')]), 0.55); });
  // Torbogen
  { const gy = 90, ga = 47, gb = 81, gh = lv >= 4 ? 26 : lv >= 2 ? 22 : 19; for (const px of [ga, gb]) B(m, px - 1.2, gy - 1.2, 0, px + 1.2, gy + 1.2, gh, (o, u, vv) => { o.c = Math.floor(vv / 2) % 2 ? c1 : P.weiss; o.sp = 0.2; }, P.gold);
    for (const px of [ga, gb]) m.ell(px, gy, gh + 1, 1.3, 1.3, 1.3, o => { o.c = P.gold; o.sp = 0.8; o.sh = 50; });
    let z = boardY(m, ga - 3, gb + 3, gy + 1.6, gh - 15, lv >= 4 ? ['MISTLAND'] : ['LANTERN', 'FAIR'], lv >= 4 ? { bg: lin('#1a2a48'), rim: P.gold, fg: [P.gelb, P.weiss], glow: 1.8 } : { bg: c2, rim: P.gold, fg: [P.weiss, P.gelb], glow: lv >= 2 ? 1.6 : 0.6 }); m.sign = { X: 64, Y: gy, Z: z - 4, c: 'gold' };
    if (lv >= 4) { z = boardY(m, 51, 77, gy + 1.6, z, ['LANTERN FAIR'], { bg: c2, rim: P.gold, fg: P.weiss, glow: 1.2, tiny: 1 }); maskottchen(m, 64, gy + 1.2, z, 0.9, masko); for (let k = 0; k < 9; k++) { const a = Math.PI * (0.1 + 0.8 * k / 8); m.ell(64 + Math.cos(a) * 19, gy + 2.3, z - 2 + Math.sin(a) * 4, 0.4, 0.4, 0.4, o => { o.c = P.nGelb; o.e = E(k % 2 ? P.warm : P.nPink, 2.2); o.noH = true; }); } }
    if (lv >= 2) { CHAIN(m, [ga - 3, gy + 2.3, z + 0.4], [gb + 3, gy + 2.3, z + 0.4], 0, 0, [P.nGelb, P.warm]); CHAIN(m, [ga - 3, gy + 2.3, gh - 15.4], [gb + 3, gy + 2.3, gh - 15.4], 0, 1, [P.nGelb, P.warm]);
      B(m, gb + 3, gy + 1.5, 0, gb + 16.5, gy + 5.5, 6, (o, u, vv, w, h, f) => { o.c = mulc(c1, vv > 4.5 ? 1.1 : 0.95); if (f === 'y' && vv > 2 && vv < 4.6 && u > 0.6 && u < w - 0.6) { o.c = mixc(GLU, GLO, 0.5); o.e = E(P.warm, 0.7); } }, P.gold); TCt(m, 'y', gy + 5.5, gb + 3, gb + 16.5, 4.8, 'TICKETS', P.weiss, 0.8, 1.4); }
    wimpel(m, [ga, gy, gh], [ga - 14, gy - 6, 9], 1, 1); wimpel(m, [gb, gy, gh], [gb + 14, gy - 6, 9], 1, 3); mast(m, ga - 14, gy - 6, 9); mast(m, gb + 14, gy - 6, 9);
    for (const px of [ga - 18, gb + 18]) FENCE(m, px, gy, px + (px < 64 ? -16 : 16), gy, 3.4, P.weiss); FENCE(m, ga - 18, gy, ga - 1.4, gy, 3.4, P.weiss); FENCE(m, gb + 1.4, gy, gb + 18, gy, 3.4, P.weiss); }
  // Buden am Hauptweg
  bude(m, 44, 62, 54, 72, 'x', lin('#f2a0c0'), lin('#e04a8a'), 'CANDY', [lin('#ffb0d0'), P.weiss, lin('#a0e0ff')], 1);
  bude(m, 44, 75, 54, 85, 'x', lin('#f0d8a0'), lin('#c8342c'), 'FRANKS', [lin('#c87040'), lin('#e8c070'), P.rot], 2);
  bude(m, 74, 62, 84, 72, 'l', lin('#a8d0f0'), lin('#2a6ad0'), 'SODA', [lin('#f0a020'), lin('#40b050'), lin('#d03030')], 3);
  bude(m, 74, 75, 84, 85, 'l', lin('#f8e8a0'), lin('#e8a020'), 'PRIZES', BUNT, 4);
  // Kettenkarussell links
  kettenkarussell(m, 28, 46, c1, c2);
  // Laternenmasten + Schnüre über dem Platz
  { const mA = lv >= 4 ? [48, 33, 12] : [42, 30, 12], M = [[50, 40, 13], [78, 40, 13], [50, 60, 13], [78, 60, 13], mA, [14, 60, 12]]; for (const [x, y, h] of M) mast(m, x, y, h);
    laternen(m, [50, 40, 13], [78, 40, 13], 1.2, 0); laternen(m, [50, 60, 13], [78, 60, 13], 1.2, 1); laternen(m, [50, 40, 13], [50, 60, 13], 1, 2); laternen(m, [78, 40, 13], [78, 60, 13], 1, 3); laternen(m, mA, [50, 40, 13], 0.8, 1); laternen(m, [14, 60, 12], [50, 60, 13], 1.4, 2);
    if (lv >= 2) { laternen(m, [50, 60, 13], [78, 40, 13], 1.6, 0); laternen(m, [54, 86, 10], [74, 86, 10], 0.8, 2); mast(m, 54, 86, 10); mast(m, 74, 86, 10); }
    m.light(64, 50, 11, 64, lin('#ffb060'), 0.9, 'lamp'); m.light(28, 60, 10, 50, lin('#ffb060'), 0.6, 'lamp'); }
  // hinten: Schaustellerwagen, Stromaggregat
  if (lv >= 4) { achterbahn(m, c1); bahnhof(m, 2, 28, 10.4, 42, c1, c2); wagen(m, 14, 11, lin('#3a6a9a'), 'FAIR'); truck(m, 16, 20, lin('#5a6a4a'), lin('#9aa088'), 'AMPS', P.gelb, 1); }   /* 32-JAHR34: Achterbahn hinten links, die Wagen stehen jetzt innen */
  else { wagen(m, 4, 6, lin('#3a6a9a'), 'FAIR'); wagen(m, 24, 6, lin('#a8402e'), ''); truck(m, 4, 18, lin('#5a6a4a'), lin('#9aa088'), 'AMPS', P.gelb, 1); heu(m, 22, 18, 'x'); heu(m, 26.6, 18.4, 'x'); }
  // Stufe 1: Hau den Lukas, Bänke, Heuballen rechts · Stufe 2: Autoscooter, Riesenrad, Losbude
  if (lv >= 2) { autoscooter(m, 86, 32, 122, 56, c1, c2); riesenrad(m, 104, 16, 23, 17, c1, P.weiss);
    bude(m, 74, 46, 84, 56, 'l', lin('#f0f0f0'), c1, 'LOTTO', BUNT, 5); B(m, 72, 48, 0, 73.4, 54, 5, P.gold, P.gold);
    if (lv >= 3) { geisterbahn(m, 92, 58, 124, 80, lv); lukas(m, 36, 64); }   /* 32-JAHR34: Geisterbahn vorn rechts, Hau den Lukas links */
    else { lukas(m, 118, 74); BENCH(m, 92, 70, 'x', HOLZ, 'b'); BENCH(m, 102, 70, 'x', HOLZ, 'b'); } }
  else { lukas(m, 100, 50); for (const [x, y] of [[90, 64], [104, 64]]) BENCH(m, x, y, 'x', HOLZ, 'b'); heu(m, 112, 40, 'y'); heu(m, 115.6, 40, 'y'); heu(m, 113.6, 40.4, 'y');
    if (!zirkus) { heu(m, 92, 14, 'x'); heu(m, 97, 14, 'x'); TREE(m, 112, 16, 1, 4505); TREE(m, 120, 26, 0.9, 4506); } }
  if (zirkus) { zelt(m, 66, 20, 14, lin('#c8283a'), P.gelb); wagen(m, 86, 4, lin('#c8283a'), 'CIRCUS'); }
  else { for (const [x, y, k] of [[58, 14, 0], [70, 22, 1], [60, 28, 2]]) { TABLE(m, x, y, HOLZ, 'x'); PARASOL(m, x, y, BUNT[k * 2], P.weiss, 7.6); } heu(m, 74, 10, 'x'); heu(m, 78.6, 10.4, 'x'); }
  if (lv === 1) musikpavillon(m, 103, 33, c1, c2);
  for (const [x, y] of [[14, 70], [26, 78]]) { TABLE(m, x, y, HOLZ, 'x'); BENCH(m, x - 3, y - 3.4, 'x', HOLZ, 0); BENCH(m, x - 3, y + 2.2, 'x', HOLZ, 0); }
  if (lv >= 2) schaukel(m, 20, 52 + 0, c1, c2);
  if (lv >= 4) { bude(m, 32, 78, 42, 88, 'x', lin('#c8e8d0'), lin('#2a8a5a'), 'GIFTS', [lin('#8a5a32'), lin('#e0702a'), P.weiss, lin('#2a6ad0')], 6); maskottchen(m, 37, 83, 11.2, 0.55, masko); statue(m, 26, 93, masko); }
  TREE(m, 6, 84, 0.95, 4507); if (lv < 3) TREE(m, 122, 88, 0.9, 4508); if (lv < 4) BUSH(m, 4, 40, 2.4, 4509); BIN(m, 52, 88, P.zGruen); BIN(m, 76, 88, P.zGruen);
  m.door = [64 / 16, 92 / 16]; }
reg('jahrmarkt', 8, 6, [56, 66, 66, 66], (m, v, lv) => fair(m, v, lv, 0, 'eule'));
reg1('jmzirkus', 8, 6, [60, 66, 66, 66], (m, v, lv) => fair(m, v, lv, 1, 'eule'));
// 32-JAHR34: Mistland mit anderem Maskottchen (nur Stufe 4 sieht anders aus; 1–3 = gleiche Bilder, damit ein Umschalten nie ein Loch reißt)
for (const mk of ['fuchs', 'nebel']) { reg1('jm' + mk, 8, 6, [56, 66, 66, 66], (m, v, lv) => fair(m, v, lv, 0, mk)); reg1('jmz' + mk, 8, 6, [60, 66, 66, 66], (m, v, lv) => fair(m, v, lv, 1, mk)); }

window.ART_G32B = { kuh, schaf, huhn, teddy, toyTrain, riesenrad, kettenkarussell, autoscooter, bude, laternen, zelt, musikpavillon, wagen, geisterbahn, achterbahn, maskottchen, gespenst };
})();
