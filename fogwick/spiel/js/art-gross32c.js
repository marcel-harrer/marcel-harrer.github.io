// Fogwick – Grafik „Großbauten 32“, Etappe 3 (32-GROSS3, Stil wie js/art-gross32b.js). Grundstück von Anfang an in Endgröße, alle vier Seiten von Hand gezeichnet, Tag und Nacht.
// abfuellwerk1–4 (7×4) „FIZZWICK BOTTLING WORKS“ · wildpark1–4 (8×6) „FIR HOLLOW WILDLIFE PARK“ · wasserkraft1–4 (4×3) „MILLRACE HYDRO STATION“. Eine Geometrie für normal (1) und HD (2).
// Werkzeug: WART.K2.HDA (js/art-hd-a.js). Lädt nach art-gross32b.js; auch im Bau-Thread (js/hdworker.js).
(() => {
'use strict';
const K = window.WART && WART.K2, H = K && K.HDA; if (!K || !H) { console.warn('art-gross32c: WART.K2.HDA fehlt'); return; }
const { def, P, E, lin, mulc, mixc, hash, pick } = K;
const { F: F0, TOP, G, B, CYL, T, Tt, WIN: WIN0, DOOR: DOOR0, AWN, TUBE, LAMP, CHAIN, TUB, HEDGE, BUSH, TREE, BENCH, BIN, FLAG, CAR, BIKE, ARCHWIN: ARCHWIN0, FLAT, SHED, FENCE, DISCY, PARASOL, TABLE,
  BARREL, gAsph, gBet, gLawn, gKies, gTile, mPutz, mVSid, mKlink, rKies, ttw, tw, H2, GLO, GLU, DARK, TYRE, W1 } = H;
const SN = x => Math.round(x * 2) / 2;
const F = (m, f, pl, a0, a1, z0, z1, fn, bias) => { const a = SN(a0), z = SN(z0); return F0(m, f, pl, a, a1 + (a - a0), z, z1 + (z - z0), fn, bias); };
const WIN = (m, f, pl, a, z, w, h, op) => WIN0(m, f, pl, SN(a), SN(z), SN(w), SN(h), op), DOOR = (m, f, pl, a, w, h, op) => DOOR0(m, f, pl, SN(a), SN(w), SN(h), op), ARCHWIN = (m, f, pl, a, z, w, h, op) => ARCHWIN0(m, f, pl, SN(a), SN(z), SN(w), SN(h), op);
const reg = (id, fw, fh, tops, fn) => tops.forEach((t, i) => def(i ? id + (i + 1) : id, fw, fh, t, (m, v) => { if (m.rec) return; fn(m, v, i + 1); }));
const HOLZ = lin('#b88a52'), HOLZD = lin('#7a5632'), STAHL = lin('#c8d0d6'), CONC = lin('#cfc8b8'), CONCD = lin('#a8a090'), STROH = lin('#d8bc6a'), ERDE = lin('#8a6a48');
const clamp01 = x => Math.max(0, Math.min(1, x));
function TC(m, f, pl, a0, a1, z, s, col, op) { const w = tw(s, (op && op.size) || 1); if (WART.K2.hd.ruhe && w > a1 - a0 + 0.3) return TCt(m, f, pl, a0, a1, z + ((op && op.size) || 1) * 1.2, s, col, (op && op.glow) || 0, op && op.bias);   /* 57-SCHILD: passt nicht -> kleine Schrift -> Zeichen */  T(m, f, pl, Math.round(((a0 + a1) / 2 - w / 2) * 2) / 2, z, s, col, op); }
function TCt(m, f, pl, a0, a1, z, s, col, glow, bias) { const w = ttw(m, s); if (WART.K2.hd.ruhe && w > a1 - a0 + 0.3) return WART.K2.HDA.ZEICHEN(m, f, pl, a0, a1, z, s, col, glow, bias);  Tt(m, f, pl, Math.round(((a0 + a1) / 2 - w / 2) * 2) / 2, z, s, col, glow, bias); }
// Schildtafel quer zur Y-Achse (vorne/hinten lesbar) bzw. quer zur X-Achse (links/rechts lesbar); op: bg, fg, rim, glow, size, tiny
function boardY(m, x0, x1, y, z0, lines, op) { op = op || {}; if (WART.K2.hd.ruhe) { const b = Math.max(...lines.map(s => op.tiny ? ttw(m, s) : tw(s, op.size || 1))) + 2.4 - (x1 - x0); if (b > 0) { x0 -= b / 2; x1 += b / 2; } }   /* 57-SCHILD: Tafel so breit wie die Schrift */ const sz = op.size || 1, lh = op.tiny ? 4 : 6 * sz, h = lines.length * lh + 2, bg = op.bg || P.anthr, rim = op.rim || HOLZD;
  B(m, x0, y - 0.5, z0, x1, y + 0.5, z0 + h, (o, u, vv, w, hh, f) => { const e = u < 0.6 || u > w - 0.6 || vv < 0.6 || vv > hh - 0.6; o.c = e || f === 'x' || f === 'l' ? rim : bg; o.sp = 0.15; if (!e && op.glow && (f === 'y' || f === 'b')) o.e = E(bg, op.glow * 0.25); }, o => { o.c = rim; });
  lines.forEach((s, i) => { const fg = Array.isArray(WART.K2.hd.ruhe ? op.fg && op.fg[0] : op.fg) /* 57-SCHILD: eine einzelne Farbe ist selbst eine Liste – vorher schwarze Schrift */ ? op.fg[i % op.fg.length] : op.fg || P.creme; for (const f of 'yb') { const pl = f === 'y' ? y + 0.5 : y - 0.5, z = z0 + 1.5 + (lines.length - 1 - i) * lh; if (op.tiny) TCt(m, f, pl, x0, x1, z, s, fg, op.glow || 0, 1.4); else TC(m, f, pl, x0, x1, z, s, fg, { size: sz, glow: op.glow, bias: 1.4 }); } });
  return z0 + h; }
function boardX(m, y0, y1, x, z0, lines, op) { op = op || {}; if (WART.K2.hd.ruhe) { const b = Math.max(...lines.map(s => op.tiny ? ttw(m, s) : tw(s, op.size || 1))) + 2.4 - (y1 - y0); if (b > 0) { y0 -= b / 2; y1 += b / 2; } } const sz = op.size || 1, lh = op.tiny ? 4 : 6 * sz, h = lines.length * lh + 2, bg = op.bg || P.anthr, rim = op.rim || HOLZD;
  B(m, x - 0.5, y0, z0, x + 0.5, y1, z0 + h, (o, u, vv, w, hh, f) => { const e = u < 0.6 || u > w - 0.6 || vv < 0.6 || vv > hh - 0.6; o.c = e || f === 'y' || f === 'b' ? rim : bg; o.sp = 0.15; if (!e && op.glow && (f === 'x' || f === 'l')) o.e = E(bg, op.glow * 0.25); }, o => { o.c = rim; });
  lines.forEach((s, i) => { const fg = Array.isArray(WART.K2.hd.ruhe ? op.fg && op.fg[0] : op.fg) /* 57-SCHILD: eine einzelne Farbe ist selbst eine Liste – vorher schwarze Schrift */ ? op.fg[i % op.fg.length] : op.fg || P.creme; for (const f of 'xl') { const pl = f === 'x' ? x + 0.5 : x - 0.5, z = z0 + 1.5 + (lines.length - 1 - i) * lh; if (op.tiny) TCt(m, f, pl, y0, y1, z, s, fg, op.glow || 0, 1.4); else TC(m, f, pl, y0, y1, z, s, fg, { size: sz, glow: op.glow, bias: 1.4 }); } });
  return z0 + h; }
const post = (m, x, y, h, col, r) => { r = r || 0.5; B(m, x - r, y - r, 0, x + r, y + r, h, (o, u, vv) => { o.c = mulc(col, 0.9 + (vv % 2 < 0.5 ? 0.1 : 0)); }, mulc(col, 1.1)); };
// Satteldach mit First entlang Y (Giebel vorne/hinten) – wie js/art-gross32b.js
function gableY(m, x0, y0, x1, y1, zb, rise, ov, mat, gab, trim) { const hw = (x1 - x0) / 2, xm = (x0 + x1) / 2, s = rise / hw;
  for (let X = x0 - ov; X <= x1 + ov + 1e-6; X += m.K > 2 ? 0.125 : m.K > 1 ? 0.25 : 0.5) { const Z = zb + rise * (1 - Math.abs(X - xm) / hw); for (let Y = y0 - ov; Y <= y1 + ov + 1e-6; Y += m.h5) { const o = m.reset(); mat(o, Math.abs(X - xm), Y, X); o.bias = 0.3; if (Y < y0 || Y > y1 || X < x0 || X > x1) o.noH = true; m.put(X, Y, Z, X >= xm ? s : -s, 0, 1); } }
  if (gab) for (const [f, pl] of [['y', y1], ['b', y0]]) F(m, f, pl, x0, x1, zb, zb + rise, (o, u, vv) => { if (vv > rise * (1 - Math.abs(u - hw) / hw) + 0.01) { o.skip = true; return; } gab(o, u, vv); }, 0);
  const ze = zb - rise * ov / hw; for (const [f, X] of [['x', x1 + ov], ['l', x0 - ov]]) F(m, f, X, y0 - ov, y1 + ov, ze - 1.2, ze - 0.4, o => { o.c = trim || P.creme; o.noH = true; }, 0.3);
  for (const [f, Y] of [['y', y1 + ov], ['b', y0 - ov]]) for (let X = x0 - ov; X <= x1 + ov + 1e-6; X += m.h5) { const Z = zb + rise * (1 - Math.abs(X - xm) / hw); for (const t of [0.5, 1]) { const o = m.reset(); o.c = mulc(trim || P.creme, t > 0.6 ? 0.85 : 1); o.bias = 0.4; o.noH = true; m.put(X, Y, Z - t, 0, f === 'y' ? 0.6 : -0.6, 0.4); } }
  for (let Y = y0 - ov; Y <= y1 + ov; Y += m.h5) { const o = m.reset(); mat(o, 0, Y, xm); o.c = mulc(o.c, 1.3); o.bias = 0.5; o.noH = true; m.put(xm, Y, zb + rise + 0.4, 0, 0, 1); } }
const slateM = (c1, c2, sd) => (o, u, Y, X) => { const r = Math.floor(u / 1.2), b = Math.floor((Y + (r % 2) * 0.8) / 1.6); o.c = mulc(mixc(c1, c2, hash(b, r, sd)), (u % 1.2) < 0.3 ? 0.78 : 0.95 + hash(b, r, sd + 1) * 0.1); o.sp = 0.25; o.sh = 20; };
// Lastwagen mit Kasten (Länge 13 entlang X, Front +X oder −X) – wie js/art-gross32b.js
function truck(m, x, y, col, box, txt, txtC, dir) { const PK = window.WART && WART.PARK; if (PK && PK.laster) return PK.laster(m, x, y, col, dir, { box, txt: txt ? txt.length > 6 ? [txt.slice(0, 4), txt.slice(4)] : [txt] : null, txtC: txtC === box ? P.weiss : txtC });   /* 74-REST */
  const yw = 4.6, fx = dir < 0 ? x : x + 9.6, bx = dir < 0 ? x + 3.4 : x;
  B(m, fx, y + 0.1, 1.2, fx + 3.4, y + yw - 0.1, 6.6, (o, u, vv, w, h, f) => { o.c = col; o.sp = 0.45; o.sh = 30; const front = dir < 0 ? 'l' : 'x'; if (vv > 3 && vv < 5 && (f === front || ((f === 'y' || f === 'b') && u > 0.4 && u < w - 0.6))) { o.c = mixc(GLU, GLO, (vv - 3) / 2); o.sp = 0.9; } if (f === front && vv < 1.6 && vv > 0.7 && (u < 0.9 || u > w - 0.9)) { o.c = P.nGelb; o.e = E(P.warm, 0.4); } }, mulc(col, 1.06));
  B(m, bx, y, 1.4, bx + 9.4, y + yw, 9, (o, u, vv, w, h, f) => { o.c = mulc(box, (vv % 2.2) < 0.25 ? 0.85 : 1); o.sp = 0.3; if (vv < 0.5) o.c = P.anthr; const back = dir < 0 ? 'x' : 'l'; if (f === back && Math.abs(u - w / 2) < 0.25) o.c = mulc(box, 0.6); if (f === back && vv > 0.6 && vv < 1.2 && (u < 0.8 || u > w - 0.8)) { o.c = P.nRot; o.e = E(P.nRot, 0.5); } }, mulc(box, 1.05));
  if (txt) for (const f of 'yb') TCt(m, f, f === 'y' ? y + yw : y, bx, bx + 9.4, 4.6, txt, txtC || col, 0, 1.3);
  for (const wx of dir < 0 ? [1.8, 9.2, 11.4] : [1.6, 3.8, 11.2]) for (const wy of [y - 0.1, y + yw - 0.5]) B(m, x + wx - 1, wy, 0, x + wx + 1, wy + 0.6, 2, (o, u, vv, w, h, f) => { o.c = (f === 'y' || f === 'b') && Math.abs(u - 1) < 0.45 && Math.abs(vv - 1) < 0.45 ? P.chrom : TYRE; }, TYRE); }
// Nadelbaum (drei Kegel übereinander), s = Größe
function pine(m, x, y, s, sd) { TUBE(m, [x, y, 0], [x, y, 4 * s], 0.6 * s, mulc(lin('#6a4a32'), 0.9));
  for (const [z0, r, h] of [[2.5, 4.6, 6], [6, 3.6, 5.5], [9.4, 2.6, 5]]) m.cone(x, y, r * s, 0.3 * s, z0 * s, h * s, (o, t, k, X, Y, Z) => { const n = KORN(X * 2, Y * 2 + Z * 2, sd); o.c = mulc(n > 0.84 ? lin('#4a7a3a') : n > 0.45 ? lin('#2e5a34') : lin('#24482c'), 0.78 + n * 0.4 - k * 0.1 + (1 - k) * 0.06); o.dn = [(n - 0.5) * 0.8, (KORN(Z * 2, X * 2, sd + 1) - 0.5) * 0.8, 0]; o.sp = 0.05; }); }
const stein = (m, x, y, r, sd, col) => m.ell(x, y, r * 0.45, r, r * 0.85, r * 0.7, (o, t, p, X, Y, Z) => { const n = H2(X, Y + Z, sd); o.c = mulc(col || lin('#9a968a'), 0.78 + n * 0.32); if (Z > r * 0.75 && n > 0.6) o.c = mixc(o.c, lin('#5a7a3a'), 0.5); o.dn = [(n - 0.5) * 0.6, (H2(Z, X, sd + 1) - 0.5) * 0.6, 0]; }, null, 0);
// Holzzaun mit Querlatten (wie FENCE, aber rustikal: Pfosten + 2 Latten), entlang X oder Y
function zaun(m, x0, y0, x1, y1, h, col) { if (WART.K2.hd.ruhe && WART.K2.hd.zFence(m, [[x0, y0], [x1, y1]], h, col, 2)) return; const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / 4)), ax = (x1 - x0) / L, ay = (y1 - y0) / L;
  for (let i = 0; i <= n; i++) { const t = i / n * L; post(m, x0 + ax * t, y0 + ay * t, h + 0.4, col, 0.35); }
  for (const z of [h * 0.45, h * 0.9]) TUBE(m, [x0, y0, z], [x1, y1, z], 0.22, mulc(col, 1.1)); }

// =====================================================================================================
// ---------- Limo-Abfüllwerk „FIZZWICK BOTTLING WORKS“ (7×4): Backstein-Halle mit Glasfront (Abfüll-Linie), Bürokopf, Riesenflasche auf dem Dach, Sirup-Tanks
// ---------- → Laderampe mit Vordach, Kisten, 2. Lastwagen → Sirupkessel-Haus mit Rohrbrücke, Neon-Flasche → Probierstube mit Markise, Limo-Automaten, Fahnen, Lichterkette ----------
// =====================================================================================================
const LIMOC = [lin('#f08a2a'), lin('#f0c82c'), lin('#7ac84a'), lin('#e8506a'), lin('#5ab8e0')];
// Riesenflasche (Kronkorken oben), s = Maßstab (Höhe ~ 16 s)
function flasche(m, x, y, z, s, glas, etikett, glow) { const r = 2.4 * s;
  CYL(m, x, y, r, z, z + 7 * s, (o, u, vv) => { o.c = glas; o.sp = 0.85; o.sh = 60; if (vv > 2 * s && vv < 5 * s) { o.c = etikett; o.sp = 0.3; if (Math.abs(vv - 3.5 * s) < 0.4 * s) o.c = P.weiss; } if (glow) o.e = E(vv > 2 * s && vv < 5 * s ? etikett : glas, glow); if (((u * 1.3) % 6) < 0.6 && !(vv > 2 * s && vv < 5 * s)) o.c = mixc(o.c, W1, 0.45); }, o => { o.c = glas; });
  m.cone(x, y, r, 0.95 * s, z + 7 * s, 3.4 * s, (o, t) => { o.c = mulc(glas, 0.95 + 0.15 * Math.cos(t)); o.sp = 0.85; o.sh = 60; if (glow) o.e = E(glas, glow * 0.8); });
  CYL(m, x, y, 0.95 * s, z + 10.4 * s, z + 13.4 * s, (o, u) => { o.c = glas; o.sp = 0.85; if (((u * 3) % 4) < 0.6) o.c = mixc(glas, W1, 0.4); if (glow) o.e = E(glas, glow * 0.7); }, glas);
  CYL(m, x, y, 1.2 * s, z + 13.4 * s, z + 14.4 * s, (o, u) => { o.c = (Math.floor(u * 2.2) % 2) ? P.rot : mulc(P.rot, 0.8); o.sp = 0.6; o.sh = 40; }, o => { o.c = P.rot; o.sp = 0.6; }); }
// Getränkekiste mit Flaschenhälsen (Größe 3 × 2,2), Stapel
function kiste(m, x, y, z, col, fl) { B(m, x, y, z, x + 3, y + 2.2, z + 1.6, (o, u, vv) => { o.c = mulc(col, (vv < 0.4 || vv > 1.2) ? 0.8 : 1); o.sp = 0.3; if (vv > 0.5 && vv < 1.1 && (u % 1.5) < 0.6) o.c = mulc(col, 0.6); }, (o, u, vv) => { const k = (u % 1) < 0.5 && (vv % 1.1) < 0.55; o.c = k ? fl : mulc(col, 0.7); o.sp = k ? 0.8 : 0.2; }); }
function kisten(m, x, y, n, sd) { for (let k = 0; k < n; k++) { const dx = (k % 3) * 3.2, dz = Math.floor(k / 3) * 1.6, col = pick(k + sd, [lin('#d8342c'), lin('#f0c02c'), lin('#2c6cc0'), lin('#3a9a4a')]); kiste(m, x + dx, y, dz, col, pick(k * 3 + sd, [lin('#7aa04a'), lin('#c8783a'), lin('#4a7a9a')])); } }
// stehender Tank mit Kuppel, Leiter, Ring
function tank(m, x, y, r, h, col, sd) { CYL(m, x, y, r, 0, h, (o, u, vv) => { o.c = mulc(col, 0.9 + (Math.floor(vv / 3) % 2) * 0.06 + 0.06 * Math.cos(u / r)); o.sp = 0.55; o.sh = 40; if ((vv % 3) < 0.3) o.c = mulc(col, 0.75); }, 0);
  m.ell(x, y, h, r, r, r * 0.45, (o, t, p) => { o.c = mulc(col, 1.05 - p * 0.05); o.sp = 0.6; o.sh = 40; }, null, h);
  const lx = x + r * 0.71, ly = y + r * 0.71; for (const d of [-0.5, 0.5]) TUBE(m, [lx + d * 0.7, ly - d * 0.7, 0], [lx + d * 0.7, ly - d * 0.7, h + 1], 0.12, P.anthr); for (let z = 1; z < h; z += 1.2) TUBE(m, [lx - 0.35, ly + 0.35, z], [lx + 0.35, ly - 0.35, z], 0.1, P.anthr); void sd; }
// Limo-Automat (Front zur Seite f), Breite 3,4 entlang der Seite
function automat(m, x, y, f, col, txt) { const ya = f === 'y' || f === 'b', w = 3.4, d = 2.4, x1 = ya ? x + w : x + d, y1 = ya ? y + d : y + w;
  B(m, x, y, 0, x1, y1, 7, (o, u, vv, ww, hh, ff) => { o.c = mulc(col, 0.92); o.sp = 0.45; o.sh = 30; if (ff !== f) return; if (vv > 3 && vv < 6.4 && u > 0.5 && u < ww - 0.5) { const k = Math.floor((u - 0.5) / 0.8), r = Math.floor((vv - 3) / 1.1); o.c = (vv - 3) % 1.1 < 0.35 ? P.weiss : LIMOC[(k + r * 2) % LIMOC.length]; o.e = E(o.c, 1.1); o.sp = 0.7; }
    else if (vv > 1 && vv < 2.4 && u > 0.6 && u < ww - 0.6) { o.c = DARK; } else if (vv > 6.4) { o.c = P.weiss; o.e = E(P.weiss, 0.8); } }, mulc(col, 1.08));
  if (txt) TCt(m, f, f === 'y' ? y1 : f === 'b' ? y : f === 'x' ? x1 : x, ya ? x : y, ya ? x1 : y1, 6.6, txt, col, 1.2, 1.4); }
// Glasfront der Abfüll-Linie: Flaschen auf dem Band, Kessel dahinter
const LINIE = lv => (o, u, vv, w, h) => { o.e = E(lin('#d8f0ff'), 0.45); if (vv < 1.2) { o.c = mulc(STAHL, 0.75); o.e = null; return; } const band = vv > 1.8 && vv < 2.4;
  if (band) { o.c = P.anthr; o.e = null; return; } if (vv >= 2.4 && vv < 4.6 && (u % 1.6) < 0.8) { const c = LIMOC[(Math.floor(u / 1.6) + lv) % LIMOC.length]; o.c = vv > 4 ? mulc(c, 0.7) : mixc(c, W1, 0.15); o.e = E(c, 0.6); o.sp = 0.8; return; }
  if (vv > h - 2.4 && (u % 5) < 3.2) { o.c = mulc(STAHL, 0.85 + 0.1 * Math.sin(u)); o.e = E(lin('#c8e0ff'), 0.25); return; } o.c = mixc(lin('#e8f2f4'), lin('#a8c8d0'), clamp01(vv / h)); };
reg('abfuellwerk', 7, 4, [66, 70, 78, 84], (m, v, lv) => {
  const br1 = pick(v, [lin('#b85a3c'), lin('#a8503a'), lin('#c26c48'), lin('#9c4c3c')]), br2 = mulc(br1, 0.75), lime = pick(v, [lin('#f2e6c8'), lin('#efe4cc'), lin('#f4ead6'), lin('#ece0c4')]);
  const ac = pick(v, [lin('#f08a2a'), lin('#2a8aa8'), lin('#e8506a'), lin('#3a9a5a')]), ac2 = pick(v, [lin('#ffe08a'), lin('#ffe08a'), lin('#fff0c0'), lin('#ffe08a')]), roof = lin('#5e666c');
  const x0 = 6, x1 = 70, y0 = 10, y1 = 44, wh = 12, rise = 8, ox1 = 20, oy0 = 26, oy1 = 46, oh = 19;
  // Boden: Pflaster vorn, Werkhof rechts (Asphalt), Beton hinten, Wiese an den Rändern
  G(m, 0.5, 0.5, 111.5, 63.5, (o, u, vv, X, Y) => { if (Y > 60 || X < 3 || X > 109) { gLawn(4801)(o, u, vv, X, Y); return; } if (X > 72 && Y < 46) { gAsph(4802)(o, u, vv, X, Y); if (((Y - 6) % 9 + 9) % 9 < 0.5 && X > 86) o.c = mixc(o.c, P.weiss, 0.7); return; }
    if (Y < 9) { gBet(4803, 6)(o, u, vv, X, Y); return; } gTile(lin('#cdbfa6'), lin('#bdaf96'), 2, 4804)(o, u, vv, X, Y); if (Y > 46 && Y < 47.5 && X < 72) o.c = mulc(lin('#8a7a68'), 0.95); });
  const wall = (o, u, vv, w, h) => { mKlink(br1, br2, 4805)(o, u, vv); if (vv < 1.5) o.c = mulc(lin('#4a4440'), 0.9 + H2(u, vv, 4806) * 0.1); if (Math.abs(vv - wh + 1.2) < 0.6) o.c = lime; };
  // Abfüllhalle mit Tonnendach (Stehfalz-Blech, Oberlicht-Band im Scheitel), Giebel-Bögen links/rechts mit Rundfenster
  B(m, x0, y0, 0, x1, y1, wh, wall, 0);
  BARREL(m, x0 - 0.5, x1 + 0.5, y0 - 0.5, y1 + 0.5, wh, rise, (o, X, a) => { const sky = a > 0.42 && a < 0.58 && (X % 8) > 1.2; o.c = sky ? mixc(GLU, GLO, 0.55) : roof; o.sp = 0.9; if (sky) { if ((X % 8) < 1.7 || (X % 8) > 7.5 || a < 0.435 || a > 0.565) { o.c = P.weiss; o.sp = 0.2; return; } } else K.F73.BLECHDACH(o, X, a * (y1 - y0) * 1.2, roof, 4820); o.sh = 30; if (sky) o.e = E(P.warm, 0.4); },
    (o, u, vv, w) => { mKlink(br1, br2, 4807)(o, u, vv + wh); const d = Math.hypot(u - w / 2, vv - rise * 0.45); if (d < 2.6) { o.c = d > 2 ? lime : mixc(GLU, GLO, 0.6); o.sp = d > 2 ? 0.1 : 0.9; if (d <= 2) o.e = E(P.warm, 0.5); } });
  for (const lx of [40, 56]) { CYL(m, lx, (y0 + y1) / 2, 1.6, wh + rise - 0.4, wh + rise + 2.2, (o, u) => { o.c = mulc(P.blech, (Math.floor(u * 2) % 2) ? 0.8 : 1); o.sp = 0.5; }, P.blechD); m.cone(lx, (y0 + y1) / 2, 2.2, 0.3, wh + rise + 2.2, 1.4, o => { o.c = P.blechD; o.sp = 0.5; }); }
  // Bürokopf links vorn (2 Geschosse, Putz, Flachdach) – trägt die Riesenflasche
  { const ow = (o, u, vv, w, h) => { mPutz(lime, 4808)(o, u, vv); if (vv < 1.5) o.c = mulc(br2, 0.9); if (Math.abs(vv - 9.5) < 0.5 || vv > h - 1) o.c = mulc(br1, 0.9); };
    B(m, x0, oy0, 0, ox1, oy1, oh, ow, 0); FLAT(m, x0, oy0, ox1, oy1, oh, 1.3, (o, u, vv, X, Y) => K.F73.PAPPDACH(o, X, Y, P.kies2, 4809), o => { o.c = ac; o.sp = 0.3; });
    for (const z of [2.5, 11.5]) { if (z > 5) WIN(m, 'y', oy1, x0 + 2, z, 4.5, 5, { fr: ac, lit: 0.5, my: 2.5, sill: lime }); WIN(m, 'y', oy1, x0 + 8.5, z, 4.5, 5, { fr: ac, lit: 0.5, my: 2.5, sill: lime }); WIN(m, 'l', x0, oy0 + 4, z, 5, 5, { fr: ac, lit: 0.45, my: 2.5 }); WIN(m, 'l', x0, oy0 + 12, z, 5, 5, { fr: ac, lit: 0.45, my: 2.5 }); WIN(m, 'x', ox1, y1 + 0.5, z, 1, 5, { fr: ac, lit: 0.4 }); }
    DOOR(m, 'y', oy1, x0 + 2.5, 4, 7.4, { col: ac, fr: lime, glass: 1, mat: ac }); B(m, x0 + 1.5, oy1, 7.8, x0 + 7.5, oy1 + 2.4, 8.4, ac, mulc(ac, 1.1)); TCt(m, 'y', oy1 + 2.4, x0 + 0.5, x0 + 8.5, 7.9, 'OFFICE', P.weiss, 0, 1.3);
    TCt(m, 'y', oy1, x0, ox1, oh - 2.4, 'EST. 1921', lime, 0, 1.3); }
  // Front der Halle: Glasfront der Abfüll-Linie, Werkstor rechts mit Warnstreifen, Schild-Brüstung über der Traufe
  WIN(m, 'y', y1, ox1 + 2, 1.5, 30, 8.5, { fr: lime, lit: 0.8, light: 0.5, lr: 50, mx: 6, inner: LINIE(lv) });
  DOOR(m, 'y', y1, 56, 11, 9, { col: mulc(P.blech, 0.9), fr: lime, dbl: 1 }); F(m, 'y', y1, 56, 67, 9.5, 10.5, (o, u) => { o.c = (Math.floor(u / 1.5) % 2) ? P.gelb : P.anthr; }, 0.3);
  { const bz0 = wh - 1, bz1 = wh + 6; B(m, ox1, y1 - 0.4, bz0, x1, y1 + 0.6, bz1, (o, u, vv, w, h, f) => { const e = vv < 0.6 || vv > h - 0.6 || u < 0.6 || u > w - 0.6; o.c = e ? lime : f === 'y' ? ac : mulc(br2, 0.9); o.sp = 0.3; if (!e && f === 'y' && lv >= 3) o.e = E(ac, 0.25); }, lime);
    TC(m, 'y', y1 + 0.6, ox1, x1, bz0 + 1.6, 'FIZZWICK', ac2, { bias: 1.3, glow: lv >= 3 ? 1.3 : 0 }); TCt(m, 'b', y1 - 0.4, ox1, x1, bz0 + 2.4, 'FIZZWICK', lime, 0, 1.3); if (lv >= 3) m.light(46, y1 + 4, bz1, 50, mixc(ac2, W1, 0.3), 0.5, 'neon');
    m.sign = { X: (ox1 + x1) / 2, Y: y1, Z: bz0 + 3, c: 'gold' }; }
  // Seiten: Bogenfenster, hinten Fenster + Tor, Schriftzug hinten
  for (let k = 0; k < 3; k++) ARCHWIN(m, 'x', x1, y0 + 4 + k * 10, 2.5, 5, 7, { fr: lime, lit: 0.7, mx: 2.5 }); ARCHWIN(m, 'l', x0, y0 + 4, 2.5, 5, 7, { fr: lime, lit: 0.7, mx: 2.5 });
  for (let k = 0; k < 5; k++) if (k !== 2) WIN(m, 'b', y0, x0 + 4 + k * 12.5, 3, 6, 5.5, { fr: lime, lit: 0.45, mx: 3 });
  DOOR(m, 'b', y0, x0 + 27, 9, 9, { col: mulc(ac, 0.85), fr: lime, dbl: 1 }); TC(m, 'b', y0, x0, x1, wh - 3.6, 'BOTTLING WORKS', lime, { bias: 1.3 });
  // Riesenflasche auf dem Bürokopf, ab Stufe 3 leuchtend, Stufe 4 größer; ab Stufe 3 große Lettern auf dem Tonnendach
  { const s = lv >= 4 ? 1.3 : 1.05, fx = (x0 + ox1) / 2, fy = (oy0 + oy1) / 2; B(m, fx - 3.2, fy - 3.2, oh, fx + 3.2, fy + 3.2, oh + 1.4, P.anthr, P.anthr); flasche(m, fx, fy, oh + 1.4, s, mixc(lin('#5aa05a'), lin('#9ad08a'), 0.3), ac, lv >= 3 ? 0.9 : 0);
    if (lv >= 3) m.light(fx, fy + 6, oh + 10, 50, mixc(ac, W1, 0.3), 0.7, 'neon'); }
  if (lv >= 3) { const sz = 2, s = 'FIZZ', wd = tw(s, sz), xa = Math.round(48 - wd / 2), yb = (y0 + y1) / 2; for (const px of [xa + 2, xa + wd - 2]) TUBE(m, [px, yb, wh + rise - 0.5], [px, yb, wh + rise + 4], 0.3, P.anthr); B(m, xa - 1, yb - 0.4, wh + rise + 3, xa + wd + 1, yb + 0.4, wh + rise + 4, P.anthr, P.anthr);
    for (const f of 'yb') T(m, f, f === 'y' ? yb + 0.4 : yb - 0.4, xa, wh + rise + 4.5, s, f === 'y' ? ac2 : lime, { size: sz, glow: lv >= 4 ? 1.8 : 0.6, bias: 1.5 }); if (lv >= 4) m.light(48, yb + 4, wh + rise + 8, 60, mixc(ac2, W1, 0.3), 0.6, 'neon'); }
  // Sirup-Tanks hinten rechts im Werkhof
  tank(m, 79, 8, 3.6, 16, STAHL, 4808); tank(m, 88, 8, 3.6, lv >= 3 ? 20 : 16, STAHL, 4809);
  TUBE(m, [79, 4.4, 13], [x1, 4.4, 13], 0.45, P.chrom, 0.7); TUBE(m, [x1, 4.4, 13], [x1, 4.4, 10], 0.45, P.chrom, 0.7);
  for (const [tx, s] of [[79, 'A'], [88, 'B']]) TCt(m, 'y', 8 + 3.6, tx - 1, tx + 1, 9, s, P.anthr, 0, 1.4);
  // Kisten vorne rechts am Tor, Laternen, Mülltonne, Fahrräder
  kisten(m, 74, 48, lv >= 2 ? 6 : 3, 1); LAMP(m, 4, 58, 9, P.warm, 0.6); LAMP(m, 52, 58, 9, P.warm, 0.6); BIN(m, 106, 8, P.zGruen); BIKE(m, 26, 50, ac, 'x'); BIKE(m, 31, 50, P.blau, 'x');
  // Lastwagen im Werkhof
  truck(m, 92, 22, P.weiss, ac, 'FIZZWICK', ac, 1);
  // Stufe 2+: Laderampe an der rechten Hallenseite mit Vordach, zweiter Lastwagen, Gabelstapler-Paletten
  if (lv >= 2) { TOP(m, x1, 18, 80, 40, 2, (o, u, vv) => { o.c = mulc(P.beton, 0.92 + H2(u, vv, 4810) * 0.1); if (u > 9.2) o.c = (Math.floor(vv / 1.5) % 2) ? P.gelb : P.anthr; });
    F(m, 'x', 80, 18, 40, 0, 2, o => { o.c = mulc(P.betonD, 0.95); }, 0.2); F(m, 'y', 40, x1, 80, 0, 2, o => { o.c = mulc(P.betonD, 0.9); }, 0.2); F(m, 'b', 18, x1, 80, 0, 2, o => { o.c = mulc(P.betonD, 0.9); }, 0.2);
    for (const py of [19, 29.5, 39]) TUBE(m, [79.4, py, 2], [79.4, py, 11], 0.3, P.anthr, 0.4);
    { const zf = 11, zb = 12.6; for (let Y = 18; Y <= 40 + 1e-6; Y += m.h5) for (let X = x1; X <= 81 + 1e-6; X += m.h5) { const t = (X - x1) / 11, o = m.reset(); K.F73.BLECHDACH(o, Y, X - x1, ac, 4821); o.bias = 0.3; m.put(X, Y, zb - (zb - zf) * t, 0.14, 0, 1); }
      F(m, 'x', 81, 18, 40, zf - 1, zf, o => { o.c = lime; }, 0.3); }
    for (const ry of [21, 31]) F(m, 'x', x1, ry, ry + 7, 2, 10, (o, u, vv, w, h) => { if (u < 0.5 || u > w - 0.5 || vv > h - 0.5) { o.c = lime; return; } o.c = mulc(P.blech, (vv % 0.8) < 0.3 ? 0.75 : 1); o.sp = 0.4; }, 0.3);
    kisten(m, x1 + 1, 24, 6, 3); kisten(m, x1 + 1, 34, 3, 5); truck(m, 92, 32, lin('#e8e0cc'), ac2, 'FIZZ', ac, 1); }
  // Stufe 3+: Sirupkessel-Haus (Kupferkessel hinter Glas, Dampf), Rohrbrücke zur Halle
  if (lv >= 3) { const kx0 = 96, kx1 = 110, ky0 = 2, ky1 = 18, kh = 13;
    B(m, kx0, ky0, 0, kx1, ky1, kh, (o, u, vv, w, h, f) => { mPutz(lime, 4811)(o, u, vv); if (vv < 1.5) o.c = mulc(br2, 0.9); if (vv > h - 1) o.c = mulc(br1, 0.9);
      if ((f === 'l' || f === 'y') && vv > 3 && vv < h - 2 && u > 1.5 && u < w - 1.5) { const fr = (u % 3.5) < 0.4 || vv < 3.4; o.c = fr ? lime : mixc(lin('#c87a3a'), lin('#e8a060'), clamp01((vv - 3) / 8)); o.e = fr ? null : E(lin('#ffb060'), 0.6); o.sp = fr ? 0.1 : 0.8; } }, 0);
    gableY(m, kx0, ky0, kx1, ky1, kh, 4, 0.6, slateM(P.zGrau, P.zGrau2, 4812), (o, u, vv) => { mPutz(lime, 4813)(o, u, vv); }, lime);
    TCt(m, 'y', ky1, kx0, kx1, kh - 2.6, 'SYRUP', ac, 0, 1.4); TCt(m, 'b', ky0, kx0, kx1, kh - 2.6, 'SYRUP', ac, 0, 1.4);
    CYL(m, kx1 - 3, ky0 + 4, 1, kh + 2, kh + 8, (o, u, vv) => { o.c = mulc(P.blech, vv > 5.4 ? 0.6 : 0.95); o.sp = 0.5; }, DARK); m.steam.push([kx1 - 3, ky0 + 4, kh + 9]);
    TUBE(m, [kx0, 10, 11], [92, 10, 11], 0.5, lin('#c87a3a'), 0.8); TUBE(m, [88, 8, 20], [88, 8, 22], 0.4, lin('#c87a3a'), 0.8);
    for (const px of [76, 84]) TUBE(m, [px, 2.8, 0], [px, 2.8, 13], 0.3, P.anthr, 0.3); }
  // Stufe 4: Probierstube vorn rechts (Glas, Markise, Tische), Limo-Automaten, Fahnen, Lichterkette an der Front
  if (lv >= 4) { const px0 = 76, px1 = 98, py0 = 46, py1 = 58, ph = 8.5;
    B(m, px0, py0, 0, px1, py1, ph, (o, u, vv, w, h, f) => { mPutz(lime, 4814)(o, u, vv); if (vv < 1.2) o.c = mulc(br1, 0.85); if (vv > h - 1.2) o.c = ac; }, 0); FLAT(m, px0, py0, px1, py1, ph, 1, (o, u, vv, X, Y) => K.F73.PAPPDACH(o, X, Y, P.kies2, 4815), o => { o.c = ac; });
    WIN(m, 'y', py1, px0 + 1.5, 1.5, 9, 5.5, { fr: ac, lit: 0.9, light: 0.5, mx: 3 }); WIN(m, 'y', py1, px0 + 15, 1.5, 5.5, 5.5, { fr: ac, lit: 0.9, mx: 2.75 }); DOOR(m, 'y', py1, px0 + 11, 3.6, 7, { col: ac, fr: lime, glass: 2, glow: P.warm, mat: ac });
    for (const [f, pl] of [['x', px1], ['l', px0]]) WIN(m, f, pl, py0 + 3, 2, 6, 5, { fr: ac, lit: 0.8, mx: 3 }); WIN(m, 'b', py0, px0 + 4, 2, 6, 4.5, { fr: ac, lit: 0.5 });
    AWN(m, 'y', py1, px0 + 0.5, px1 - 0.5, 7.2, 2.6, 1.2, ac, P.weiss, 2);
    boardY(m, px0 + 2, px1 - 2, py1 - 2, ph + 0.2, ['TASTING', 'ROOM'], { bg: ac, rim: lime, fg: [P.weiss, ac2], glow: 1.3, tiny: 1 }); for (const qx of [px0 + 3.5, px1 - 3.5]) post(m, qx, py1 - 2, ph + 0.4, P.anthr, 0.25);
    automat(m, 100, 47, 'y', P.rot, 'FIZZ'); automat(m, 104.2, 47, 'y', lin('#2a8aa8'), 'POP');
    PARASOL(m, 58, 55, ac, P.weiss); TABLE(m, 58, 55, P.weiss, 'x'); TUB(m, 75, 61, 2); TUB(m, 99, 61, 4);
    for (const fx of [x0 + 2, 50]) FLAG(m, fx, y1 + 3, 0, 18, ac, ac2); CHAIN(m, [x0 + 2, y1 + 3, 14], [50, y1 + 3, 14], 1.4, 2, [P.nGelb, P.warm, P.nPink, P.nCyan]); }
  else if (lv >= 2) { BENCH(m, 50, 54, 'x', ac, 'b'); TUB(m, 46, 52, 3); }
  if (lv <= 2) { TREE(m, 104, 58, 0.85, 4816); BUSH(m, 70, 61, 2, 4817); } else TREE(m, 106, 60, 0.9, 4818);
  m.light(x0 + 11, y1 + 5, 7, 50, P.warm, 0.8, 'lamp'); m.light(36, y1 + 5, 6, 60, lin('#d8f0ff'), 0.5, 'win'); m.door = [(x0 + 11) / 16, (y1 + 1) / 16];
});

// =====================================================================================================
// ---------- Wildpark „FIR HOLLOW WILDLIFE PARK“ (8×6): Waldgelände mit Blockhaus-Tor, Kassenhütte, Damwild-Gehege, Streichelzoo mit roter Scheune
// ---------- → Eulen-Voliere, Futterautomat → Fuchs- und Luchs-Gehege mit Felsen, Lehrpfad-Tafeln → Nachthaus, Aussichtsturm über dem Nebel, Laternen ----------
// =====================================================================================================
const FELL = lin('#b4783c'), FELLD = lin('#8a5428'), BAUCH = lin('#f0e2c8');
// Damhirsch / Damtier (Länge entlang Y, Kopf +Y; dreh = Kopf +X), buck = Schaufelgeweih
function hirsch(m, x, y, s, dreh, buck, sd) { const R = (a, b) => dreh ? [x + b, y - a] : [x + a, y + b];
  const fell = (o, t, p, X, Y, Z) => { const n = H2(X * 1.4, Y * 1.4 + Z, sd); o.c = Z < 3.6 * s ? mixc(FELL, BAUCH, 0.55) : n > 0.86 ? BAUCH : mulc(FELL, 0.9 + n * 0.2); o.sp = 0.08; };
  for (const [lx, ly] of [[-0.8, -1.9], [0.8, -1.9], [-0.8, 1.8], [0.8, 1.8]]) { const q = R(lx * s, ly * s); m.tube([q[0], q[1], 0.2], [q[0], q[1], 3.6 * s], 0.32 * s, o => { o.c = mulc(FELLD, 0.9); }); }
  const c = R(0, 0); m.ell(c[0], c[1], 4.4 * s, (dreh ? 3 : 1.4) * s, (dreh ? 1.4 : 3) * s, 1.5 * s, fell);
  const t0 = R(0, -2.9 * s); m.ell(t0[0], t0[1], 4.6 * s, 0.45 * s, 0.45 * s, 0.7 * s, o => { o.c = P.weiss; });
  const n0 = R(0, 2.2 * s), hd = R(0, 3.3 * s), hz = 7 * s; m.rod([n0[0], n0[1], 4.8 * s], [hd[0], hd[1], hz - 0.5 * s], 0.55 * s, fell);
  m.ell(hd[0], hd[1], hz, 0.75 * s, 0.75 * s, 0.7 * s, fell); const mu = R(0, 4.3 * s); m.ell(mu[0], mu[1], hz - 0.35 * s, 0.45 * s, 0.45 * s, 0.4 * s, o => { o.c = mulc(FELLD, 0.7); });
  for (const sd2 of [-1, 1]) { const e = R(sd2 * 0.8 * s, 3.2 * s); m.ell(e[0], e[1], hz + 0.6 * s, 0.25 * s, 0.25 * s, 0.5 * s, o => { o.c = FELLD; });
    if (buck) { const a = R(sd2 * 0.35 * s, 3.1 * s), b = R(sd2 * 1.5 * s, 2.6 * s), c2 = R(sd2 * 2.1 * s, 2.9 * s); m.rod([a[0], a[1], hz + 0.4 * s], [b[0], b[1], hz + 2.2 * s], 0.16 * s, o => { o.c = lin('#e0cca0'); });
      m.rod([b[0], b[1], hz + 2.2 * s], [c2[0], c2[1], hz + 3.2 * s], 0.32 * s, o => { o.c = lin('#e8d6ac'); }); } } }
// Ziege (klein, Länge entlang X)
function ziege(m, x, y, s, col) { const dk = mulc(col, 0.6); for (const [lx, ly] of [[-1.2, -0.6], [-1.2, 0.6], [1.1, -0.6], [1.1, 0.6]]) m.tube([x + lx * s, y + ly * s, 0], [x + lx * s, y + ly * s, 2.2 * s], 0.25 * s, o => { o.c = dk; });
  m.ell(x, y, 2.9 * s, 2 * s, 1.1 * s, 1.1 * s, (o, t, p, X, Y, Z) => { o.c = mulc(col, 0.9 + H2(X * 2, Y * 2 + Z, 4901) * 0.15); });
  m.ell(x + 2.1 * s, y, 4 * s, 0.75 * s, 0.6 * s, 0.75 * s, o => { o.c = col; }); m.rod([x + 2.3 * s, y, 4.6 * s], [x + 1.6 * s, y, 5.6 * s], 0.15 * s, o => { o.c = lin('#8a7a60'); });
  m.ell(x + 2.5 * s, y, 3.1 * s, 0.2 * s, 0.2 * s, 0.45 * s, o => { o.c = mulc(col, 0.85); }); m.ell(x - 2 * s, y, 3.6 * s, 0.3 * s, 0.25 * s, 0.4 * s, o => { o.c = col; }); }
// Eule (sitzend, Blick +Y), Augen leuchten nachts ganz leicht
function eule(m, x, y, z, s, col) { col = col || lin('#8a6a4a'); const hell = lin('#e8d8b8');
  m.ell(x, y, z + 1.5 * s, 1.1 * s, 1 * s, 1.5 * s, (o, t, p, X, Y, Z) => { const n = H2(X * 3, Z * 3, 4902); o.c = Y > y + 0.4 * s ? mixc(hell, col, n * 0.5) : mulc(col, 0.85 + n * 0.25); });
  m.ell(x, y + 0.1 * s, z + 3.3 * s, 0.95 * s, 0.85 * s, 0.8 * s, o => { o.c = col; });
  for (const sd of [-1, 1]) { m.ell(x + sd * 0.42 * s, y + 0.78 * s, z + 3.4 * s, 0.36 * s, 0.15 * s, 0.36 * s, o => { o.c = P.gelb; o.e = E(P.gelb, 0.5); o.sp = 0.8; }); const oo = m.reset(); oo.c = DARK; oo.bias = 0.7; m.put(x + sd * 0.42 * s, y + 0.98 * s, z + 3.4 * s, 0, 1, 0);
    m.rod([x + sd * 0.55 * s, y, z + 3.9 * s], [x + sd * 0.8 * s, y, z + 4.7 * s], 0.15 * s, o => { o.c = mulc(col, 0.7); }); }
  m.ell(x, y + 0.88 * s, z + 3.05 * s, 0.14 * s, 0.14 * s, 0.22 * s, o => { o.c = lin('#c8a040'); }); }
// Fuchs (Länge entlang X, Kopf +X) / Luchs
function fuchs(m, x, y, s) { const fc = lin('#d8742a'); for (const [lx, ly] of [[-1, -0.4], [-1, 0.4], [1, -0.4], [1, 0.4]]) m.tube([x + lx * s, y + ly * s, 0], [x + lx * s, y + ly * s, 1.7 * s], 0.2 * s, o => { o.c = DARK; });
  m.ell(x, y, 2.2 * s, 1.8 * s, 0.75 * s, 0.75 * s, (o, t, p, X, Y, Z) => { o.c = Z < 1.9 * s ? BAUCH : fc; }); m.ell(x + 2 * s, y, 2.7 * s, 0.7 * s, 0.6 * s, 0.6 * s, (o, t, p, X, Y, Z) => { o.c = Z < 2.5 * s ? P.weiss : fc; });
  m.ell(x + 2.75 * s, y, 2.5 * s, 0.45 * s, 0.3 * s, 0.25 * s, o => { o.c = fc; }); m.ell(x + 3.15 * s, y, 2.5 * s, 0.12 * s, 0.12 * s, 0.12 * s, o => { o.c = DARK; });
  for (const sd of [-1, 1]) m.cone(x + 1.85 * s, y + sd * 0.35 * s, 0.25 * s, 0.03, 3.1 * s, 0.7 * s, o => { o.c = mulc(fc, 0.8); });
  m.rod([x - 1.6 * s, y, 2.2 * s], [x - 3.2 * s, y + 0.5 * s, 1.2 * s], 0.55 * s, (o, t, k) => { o.c = k > 0.8 ? P.weiss : fc; }); }
function luchs(m, x, y, s) { const lc = lin('#c8a478'); for (const [lx, ly] of [[-1.1, -0.5], [-1.1, 0.5], [1.1, -0.5], [1.1, 0.5]]) m.tube([x + lx * s, y + ly * s, 0], [x + lx * s, y + ly * s, 2.2 * s], 0.32 * s, o => { o.c = mulc(lc, 0.85); });
  m.ell(x, y, 2.8 * s, 1.9 * s, 0.9 * s, 0.95 * s, (o, t, p, X, Y, Z) => { const n = H2(X * 2.5, Y * 2.5 + Z * 2, 4903); o.c = n > 0.8 ? lin('#6a4a2a') : Z < 2.3 * s ? BAUCH : lc; });
  m.ell(x + 2.1 * s, y, 3.5 * s, 0.85 * s, 0.75 * s, 0.75 * s, (o, t, p, X, Y, Z) => { o.c = Z < 3.2 * s ? P.weiss : lc; });
  for (const sd of [-1, 1]) { m.cone(x + 2 * s, y + sd * 0.45 * s, 0.25 * s, 0.03, 4.1 * s, 0.7 * s, o => { o.c = mulc(lc, 0.8); }); m.rod([x + 2 * s, y + sd * 0.45 * s, 4.8 * s], [x + 2 * s, y + sd * 0.45 * s, 5.4 * s], 0.08 * s, o => { o.c = DARK; }); }
  m.rod([x - 1.8 * s, y, 3 * s], [x - 2.5 * s, y, 2.6 * s], 0.3 * s, (o, t, k) => { o.c = k > 0.6 ? DARK : lc; }); }
// Futterraufe mit Heu
function raufe(m, x, y) { B(m, x, y, 0, x + 6, y + 2.6, 1.2, mulc(HOLZD, 0.95), mulc(HOLZ, 0.9)); for (const px of [x + 0.3, x + 5.7]) TUBE(m, [px, y + 1.3, 0], [px, y + 1.3, 6.2], 0.3, HOLZD); gableY(m, x - 0.6, y - 0.4, x + 6.6, y + 3, 6, 1.6, 0.4, slateM(lin('#6a4a32'), lin('#5a3e2a'), 4904), null, HOLZ);
  for (let k = 0; k < 9; k++) TUBE(m, [x + 0.6 + k * 0.6, y + 0.5, 1.2], [x + 0.6 + k * 0.6, y + 2.1, 4.2], 0.12, HOLZD);
  B(m, x + 0.6, y + 0.6, 1.2, x + 5.4, y + 2, 3.6, (o, u, vv) => { o.c = mulc(STROH, 0.82 + H2(u * 2, vv * 2, 4905) * 0.3); }, (o, u, vv) => { o.c = mulc(STROH, 0.9 + H2(u * 2, vv * 2, 4906) * 0.2); }); }
// Lehrpfad-Tafel (schräg, Holzrahmen) – Bild-Tafel mit Tier, f = Seite, zu der sie zeigt
function tafel(m, x, y, f, col) { post(m, x - 1.4, y, 3.6, HOLZD, 0.25); post(m, x + 1.4, y, 3.6, HOLZD, 0.25);
  B(m, x - 2, y - 0.3, 3, x + 2, y + 0.3, 5.6, (o, u, vv, w, h, ff) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e || ff === 'x' || ff === 'l' ? HOLZ : ff === f ? (vv > 1.6 && u > 0.8 && u < 2.2 ? col : lin('#e8dcc0')) : mulc(HOLZ, 0.8); o.sp = 0.1; }, HOLZ); }
// Blockhaus-Tor: zwei Stämme, Querbalken, Schild FIR HOLLOW (vorne und hinten), Tannenzapfen
function tor(m, x0, x1, y, lv, ac) { for (const px of [x0, x1]) { CYL(m, px, y, 1.3, 0, 22, (o, u, vv) => { o.c = mulc(lin('#8a5e3a'), 0.85 + 0.15 * Math.sin(u * 2) + (vv % 3 < 0.3 ? -0.1 : 0)); }, o => { o.c = lin('#c8a070'); }); stein(m, px, y, 1.8, 4907); }
  TUBE(m, [x0 - 1.2, y, 22.4], [x1 + 1.2, y, 22.4], 1, lin('#8a5e3a')); boardY(m, x0 + 1.6, x1 - 1.6, y, 14, ['FIR HOLLOW'], { bg: lin('#2e4a32'), rim: HOLZ, fg: lin('#f0e0b0'), glow: lv >= 3 ? 1.1 : 0 });
  { const c = (x0 + x1) / 2; boardY(m, c - 12, c + 12, y, 9, ['WILDLIFE PARK'], { bg: lin('#e8d8a8'), rim: HOLZ, fg: lin('#2e4a32'), tiny: 1 }); for (const px of [c - 10, c + 10]) TUBE(m, [px, y, 13], [px, y, 14], 0.12, P.anthr); }
  for (const px of [x0 + 4, x1 - 4]) TUBE(m, [px, y, 21.4], [px, y, 22], 0.15, P.anthr); void ac;
  if (lv >= 2) for (const px of [x0, x1]) { m.ell(px, y, 23.8, 0.8, 0.8, 1.1, (o, t, p, X, Y, Z) => { o.c = mulc(lin('#7a5232'), 0.8 + 0.3 * (Math.floor(Z * 3) % 2)); }); }
  if (lv >= 3) for (const px of [x0, x1]) { TUBE(m, [px, y + 1.4, 11], [px, y + 2.6, 11], 0.15, P.anthr); m.ell(px, y + 2.6, 10.4, 0.6, 0.6, 0.8, o => { o.c = P.weiss; o.e = E(P.warm, 2); }); m.light(px, y + 3, 10.4, 34, P.warm, 0.7, 'lamp'); } }
// kleines Holzhaus (Kasse / Scheune / Nachthaus), Satteldach (First entlang Y)
function huette(m, x0, y0, x1, y1, h, wc, rc, rc2, sd) { B(m, x0, y0, 0, x1, y1, h, (o, u, vv) => { mVSid(wc, sd, 1.5)(o, u, vv); if (vv < 0.8) o.c = mulc(lin('#6a645a'), 0.9); }, 0);
  gableY(m, x0, y0, x1, y1, h, Math.min(5, (x1 - x0) * 0.32), 0.7, slateM(rc, rc2, sd + 1), (o, u, vv) => { mVSid(wc, sd + 2, 1.5)(o, u, vv); }, P.creme); }
// Gehege-Boden (Wiese mit Trampelpfaden) – über G abgedeckt; Voliere: Pfosten + Netz (Maschen) auf allen Seiten und oben
function voliere(m, x0, y0, x1, y1, h) { for (const [px, py] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1], [(x0 + x1) / 2, y0], [(x0 + x1) / 2, y1]]) post(m, px, py, h, HOLZD, 0.4);
  for (const [a, b] of [[[x0, y0], [x1, y0]], [[x0, y1], [x1, y1]], [[x0, y0], [x0, y1]], [[x1, y0], [x1, y1]]]) TUBE(m, [a[0], a[1], h], [b[0], b[1], h], 0.3, HOLZD);
  const mesh = (o, u, vv) => { if (!((u % 3.5) < 0.4 || (vv % 3.5) < 0.4)) { o.skip = true; return; } o.c = lin('#9aa2a2'); o.txt = 2; o.noH = true; o.fine = true; };
  F(m, 'y', y1, x0, x1, 0.5, h, mesh, 0.2); F(m, 'b', y0, x0, x1, 0.5, h, mesh, 0.2); F(m, 'x', x1, y0, y1, 0.5, h, mesh, 0.2); F(m, 'l', x0, y0, y1, 0.5, h, mesh, 0.2);
  TOP(m, x0, y0, x1, y1, h, (o, u, vv) => { if (!((u % 3.5) < 0.4 || (vv % 3.5) < 0.4)) { o.skip = true; return; } o.c = lin('#8a9292'); o.txt = 2; o.fine = true; }, 1); }
function ast(m, x0, x1, y, z) { TUBE(m, [x0, y, z], [x1, y, z + 0.6], 0.4, lin('#6a4a32')); }
// Aussichtsturm: vier Stämme, Treppe (Zickzack), Plattform mit Geländer, Spitzdach
function turm(m, cx, cy, hz, ac) { const r = 3.6; for (const [dx, dy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) TUBE(m, [cx + dx * 1.15, cy + dy * 1.15, 0], [cx + dx, cy + dy, hz + 6], 0.55, lin('#8a5e3a'));
  for (let z = 6; z < hz; z += 8) for (const [a, b] of [[[-r, -r], [r, r]], [[r, -r], [-r, r]]]) TUBE(m, [cx + a[0], cy + a[1], z], [cx + b[0], cy + b[1], z + 7], 0.22, HOLZD);
  for (let z = 0; z < hz; z += 4) { const k = Math.floor(z / 4) % 2, ya = cy + r + 1.4, xa = k ? cx - r : cx + r, xb = k ? cx + r : cx - r; TUBE(m, [xa, ya, z], [xb, ya, z + 4], 0.35, HOLZ); }
  B(m, cx - r - 1, cy - r - 1, hz, cx + r + 1, cy + r + 1, hz + 0.8, mulc(HOLZ, 0.85), (o, u, vv) => { o.c = mulc(HOLZ, (u % 1.2) < 0.3 ? 0.75 : 1); });
  for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) { TUBE(m, [cx + a[0] * (r + 1), cy + a[1] * (r + 1), hz + 3.4], [cx + b[0] * (r + 1), cy + b[1] * (r + 1), hz + 3.4], 0.25, HOLZD); }
  m.cone(cx, cy, r + 2.4, 0.3, hz + 6, 5, (o, t) => { o.c = mulc(lin('#5a3e2a'), (Math.floor(t / 6.2832 * 16) % 2) ? 0.9 : 1.05); o.sp = 0.2; }); m.ell(cx, cy, hz + 11.4, 0.5, 0.5, 0.5, o => { o.c = ac; o.sp = 0.6; });
  FLAG(m, cx, cy, hz + 11, 6, ac, P.weiss); }
reg('wildpark', 8, 6, [56, 60, 62, 88], (m, v, lv) => {
  const ac = pick(v, [lin('#3a7a4a'), lin('#c8742a'), lin('#2a6aa0'), lin('#a8443a')]), wc = pick(v, [lin('#8a5e3a'), lin('#7a5636'), lin('#946a42'), lin('#80583a')]), rc = pick(v, [P.zGruen, P.zBraun, P.zGrau, P.zGruen]), rc2 = pick(v, [P.zGruen2, P.zBraun2, P.zGrau2, P.zGruen2]);
  // Boden: Waldwiese, Kieswege (Tor → hinten, Abzweige), Gehege-Böden zertrampelt
  const weg = (X, Y) => (Math.abs(X - 64 - 6 * Math.sin(Y / 14)) < 3.2 && Y > 22) || (Y > 54 && Y < 60 && X > 26 && X < 100) || (lv >= 2 && Y > 36 && Y < 41 && X > 60 && X < 92) || (lv >= 4 && Math.abs(X - 64) < 3 && Y > 18 && Y <= 24);
  G(m, 0.5, 0.5, 127.5, 95.5, (o, u, vv, X, Y) => { if (weg(X, Y)) { gKies(4910)(o, u, vv, X, Y); if (H2(X, Y, 4911) > 0.9) o.c = mulc(o.c, 0.85); return; }
    const inDam = X > 6 && X < 54 && Y > 6 && Y < 48, inZoo = X > 88 && X < 124 && Y > 50 && Y < 90, inFL = lv >= 3 && X > 4 && X < 28 && Y > 60 && Y < 92;
    gLawn(4912)(o, u, vv, X, Y); const n = H2(X, Y, 4913); if (inDam || inZoo || inFL) { if (n > 0.55) o.c = mixc(o.c, ERDE, 0.35 + (n - 0.55)); } else if (n > 0.93) o.c = mixc(o.c, lin('#e8e0a0'), 0.4); });
  // ---- Damwild-Gehege hinten links: Zaun, Raufe, Unterstand, Hirsche, Tannen ----
  zaun(m, 6, 6, 54, 6, 4, HOLZD); zaun(m, 6, 48, 54, 48, 4, HOLZD); zaun(m, 6, 6, 6, 48, 4, HOLZD); zaun(m, 54, 6, 54, 48, 4, HOLZD);
  raufe(m, 30, 10); hirsch(m, 18, 30, 1, false, true, 4914); hirsch(m, 30, 22, 0.9, true, false, 4915); hirsch(m, 42, 34, 0.85, false, false, 4916); if (lv >= 2) hirsch(m, 24, 40, 0.6, true, false, 4917);
  pine(m, 12, 12, 1.2, 4918); pine(m, 47, 14, 1, 4919); pine(m, 12, 42, 0.9, 4920); stein(m, 38, 42, 2.2, 4921); BUSH(m, 48, 40, 2.4, 4922);
  // Unterstand im Gehege
  { B(m, 8, 20, 0, 14, 32, 5, (o, u, vv) => { mVSid(wc, 4923, 1.5)(o, u, vv); }, 0); SHED(m, 7.5, 19.5, 14.5, 32.5, 5, 6.5, (o, u) => { o.c = mulc(rc, (u % 1.5) < 0.4 ? 0.8 : 1); o.sp = 0.2; }, P.creme); }
  // ---- Streichelzoo vorne rechts: rote Scheune, Ziegen, Heu ----
  zaun(m, 88, 50, 124, 50, 3.6, P.weiss); zaun(m, 88, 90, 124, 90, 3.6, P.weiss); zaun(m, 88, 50, 88, 90, 3.6, P.weiss); zaun(m, 124, 50, 124, 90, 3.6, P.weiss);
  { const sx0 = 106, sx1 = 122, sy0 = 52, sy1 = 64, sh = 7; B(m, sx0, sy0, 0, sx1, sy1, sh, (o, u, vv) => { mVSid(P.scheune, 4924, 1.5)(o, u, vv); if (vv < 0.8) o.c = mulc(P.steinD, 0.9); }, 0);
    gableY(m, sx0, sy0, sx1, sy1, sh, 4.4, 0.8, slateM(P.zGrau, P.zGrau3, 4925), (o, u, vv) => { mVSid(P.scheune, 4926, 1.5)(o, u, vv); if (Math.abs(vv - 2) < 0.4) o.c = P.weiss; }, P.weiss);
    DOOR(m, 'y', sy1, sx0 + 5, 6, 6, { col: P.scheuneD, fr: P.weiss, dbl: 1 }); DOOR(m, 'l', sx0, sy0 + 4, 4, 5.4, { col: P.scheuneD, fr: P.weiss }); WIN(m, 'x', sx1, sy0 + 4, 3, 4, 2.6, { fr: P.weiss, lit: 0.3 }); WIN(m, 'b', sy0, sx0 + 6, 3, 4, 2.6, { fr: P.weiss, lit: 0.3 });
    boardY(m, 100, 116, 90.8, 3.2, ['PETTING ZOO'], { bg: P.scheune, rim: P.weiss, fg: P.weiss, tiny: 1 }); for (const px of [101.5, 114.5]) post(m, px, 90.8, 3.4, P.weiss, 0.25); }
  ziege(m, 97, 70, 1, P.weiss); ziege(m, 106, 78, 0.9, lin('#8a6a4a')); ziege(m, 114, 70, 0.7, lin('#e8e0d0')); if (lv >= 2) ziege(m, 99, 82, 0.6, lin('#3a342e'));
  { B(m, 91, 56, 0, 95, 60, 2.6, (o, u, vv) => { o.c = mulc(STROH, 0.82 + H2(u * 2, vv * 2, 4927) * 0.3); }, (o, u, vv) => { o.c = mulc(STROH, 0.9 + H2(u * 2, vv * 2, 4928) * 0.2); }); }
  // ---- Tor vorne in der Mitte, Kassenhütte rechts davon, Bänke, Laternen ----
  tor(m, 43, 85, 88, lv, ac);
  { const kx0 = 29, kx1 = 39, ky0 = 77, ky1 = 90, kh = 6.5; huette(m, kx0, ky0, kx1, ky1, kh, wc, rc, rc2, 4929);
    F(m, 'x', kx1, ky0 + 3, ky1 - 3, 2.4, 5.4, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e ? P.creme : mixc(GLU, GLO, vv / h); o.e = e ? null : E(P.warm, 0.8); o.sp = e ? 0.1 : 0.9; }, 0.3);
    B(m, kx1, ky0 + 2.5, 2.2, kx1 + 1.2, ky1 - 2.5, 2.6, P.creme, HOLZ); TCt(m, 'x', kx1, ky0, ky1, kh - 0.4, 'TICKETS', P.creme, 0, 1.4); TCt(m, 'y', ky1, kx0, kx1, kh - 0.4, 'TICKETS', P.creme, 0, 1.4);
    DOOR(m, 'y', ky1, kx0 + 2, 3.4, 5.6, { col: mulc(wc, 0.75), fr: P.creme }); WIN(m, 'l', kx0, ky0 + 4, 2.4, 4, 2.8, { fr: P.creme, lit: 0.5 }); WIN(m, 'b', ky0, kx0 + 3, 2.4, 4, 2.8, { fr: P.creme, lit: 0.4 });
    WIN(m, 'y', ky1, kx0 + 6.5, 2.4, 2.6, 2.8, { fr: P.creme, lit: 0.5 }); m.light(kx1 + 3, (ky0 + ky1) / 2, 4, 36, P.warm, 0.6, 'win'); }
  BENCH(m, 40, 60, 'x', HOLZ, 'y'); BENCH(m, 80, 60, 'x', HOLZ, 'y'); BIN(m, 50, 62, P.zGruen); LAMP(m, 41, 93, 7, P.warm, 0.5); LAMP(m, 87, 93, 7, P.warm, 0.5);
  // Waldrand: Tannen und Laubbäume an den Rändern, nach Stufe dichter gepflegt
  for (const [tx, ty, s, sd] of [[60, 8, 1.1, 4930], [76, 12, 1, 4931], [90, 6, 1.2, 4932], [120, 8, 1, 4933], [124, 30, 0.9, 4934], [4, 58, 0.9, 4935], [3, 92, 0.8, 4936], [124, 92, 0.85, 4937]]) { if (lv >= 4 && tx > 56 && tx < 90 && ty < 26) continue; pine(m, tx, ty, s, sd); }
  if (lv < 3) { TREE(m, 12, 76, 1, 4938); TREE(m, 22, 88, 0.85, 4939); TABLE(m, 20, 68, HOLZ, 'x'); PARASOL(m, 20, 68, ac, P.weiss); BUSH(m, 6, 64, 2.4, 4940); }
  if (lv < 2) { TREE(m, 104, 24, 1, 4941); BUSH(m, 96, 36, 2.6, 4942); pine(m, 112, 20, 1, 4943); }
  // ---- Stufe 2+: Eulen-Voliere hinten rechts, Futterautomat am Weg ----
  if (lv >= 2) { const vx0 = 94, vx1 = 122, vy0 = 10, vy1 = 34, vh = 16; TOP(m, vx0, vy0, vx1, vy1, 0.4, (o, u, vv, X, Y) => { o.c = mulc(lin('#6a5a3a'), 0.85 + H2(X, Y, 4944) * 0.3); }, 1);
    pine(m, 108, 22, 0.95, 4945); ast(m, 98, 106, 16, 8); ast(m, 110, 118, 28, 10); ast(m, 100, 104, 30, 5); stein(m, 116, 14, 2.4, 4946);
    eule(m, 101, 16, 8.4, 1, lin('#8a6a4a')); eule(m, 114, 28, 10.4, 0.9, lin('#9a8a7a')); eule(m, 102, 30, 5.4, 0.7, lin('#7a5a3a'));
    B(m, 118, 30, 0, 122, 34, 4, (o, u, vv) => { mVSid(wc, 4947, 1)(o, u, vv); }, mulc(rc, 0.95));
    voliere(m, vx0, vy0, vx1, vy1, vh); boardY(m, 100, 116, vy1 + 2, 4, ['OWL WOOD'], { bg: lin('#2e4a32'), rim: HOLZ, fg: lin('#f0e0b0'), tiny: 1 }); for (const px of [101.5, 114.5]) post(m, px, vy1 + 2, 4.2, HOLZD, 0.25);
    B(m, 70, 40, 0, 73, 42.4, 5.6, (o, u, vv, w, h, f) => { o.c = P.rot; o.sp = 0.5; if (vv > 2.6 && vv < 4.4 && u > 0.5 && u < w - 0.5 && (f === 'y' || f === 'l')) { o.c = mixc(GLU, GLO, 0.6); o.sp = 0.9; } if (vv < 0.8) o.c = P.anthr; }, mulc(P.rot, 1.1));
    TCt(m, 'y', 42.4, 70, 73, 5, 'FEED', P.weiss, 0, 1.4); }
  // ---- Stufe 3+: Fuchs- und Luchs-Gehege vorne links (Felsen, Bau), Lehrpfad-Tafeln ----
  if (lv >= 3) { zaun(m, 4, 60, 28, 60, 4.6, HOLZD); zaun(m, 4, 92, 28, 92, 4.6, HOLZD); zaun(m, 4, 60, 4, 92, 4.6, HOLZD); zaun(m, 28, 60, 28, 92, 4.6, HOLZD); zaun(m, 4, 76, 28, 76, 4.6, HOLZD);
    stein(m, 10, 66, 3, 4948); stein(m, 15, 69, 2, 4949, lin('#8a867a')); stein(m, 22, 82, 3.4, 4950); stein(m, 24, 88, 2.2, 4951); stein(m, 9, 86, 1.6, 4952);
    m.ell(20, 66, 0.5, 2.4, 1.6, 1.4, o => { o.c = DARK; }, null, 0.4); stein(m, 20, 64, 2, 4953);
    fuchs(m, 12, 71, 1); fuchs(m, 18, 72, 0.7); luchs(m, 13, 84, 1); TREE(m, 25, 79, 0.6, 4954); pine(m, 7, 80, 0.7, 4955);
    tafel(m, 32, 57, 'y', lin('#d8742a')); tafel(m, 58, 50, 'x', lin('#b4783c')); tafel(m, 88, 44, 'y', lin('#8a6a4a'));
    for (const [px, py] of [[60, 66], [66, 40], [60, 28]]) LAMP(m, px, py, 6, P.warm, 0.45); }
  // ---- Stufe 4: Nachthaus hinten in der Mitte (dunkles Holz, Mond), Aussichtsturm, Lichterkette am Tor ----
  if (lv >= 4) { const nx0 = 58, nx1 = 86, ny0 = 4, ny1 = 18, nh = 8; B(m, nx0, ny0, 0, nx1, ny1, nh, (o, u, vv) => { mVSid(lin('#3a3a4a'), 4956, 1.5)(o, u, vv); if (vv < 0.8) o.c = mulc(P.steinD, 0.85); }, 0);
    gableY(m, nx0, ny0, nx1, ny1, nh, 4, 0.8, slateM(lin('#2a2a3a'), lin('#3a3a4e'), 4957), (o, u, vv) => { mVSid(lin('#3a3a4a'), 4958, 1.5)(o, u, vv); }, lin('#c8c8e0'));
    DOOR(m, 'y', ny1, nx0 + 12, 4.4, 6.4, { col: lin('#2a2a3a'), fr: lin('#c8c8e0'), glass: 1, glow: lin('#8ab0ff'), mat: ac });
    for (const wx of [nx0 + 3, nx1 - 7]) WIN(m, 'y', ny1, wx, 2.6, 4, 3, { fr: lin('#c8c8e0'), lit: 0.6, glow: lin('#8ab0ff') });
    for (const [f, pl] of [['x', nx1], ['l', nx0]]) WIN(m, f, pl, ny0 + 5, 2.6, 4, 3, { fr: lin('#c8c8e0'), lit: 0.5, glow: lin('#8ab0ff') }); WIN(m, 'b', ny0, nx0 + 12, 2.6, 4, 3, { fr: lin('#c8c8e0'), lit: 0.4, glow: lin('#8ab0ff') });
    const MOND = { n: ['..###..', '.##....', '##.....', '##.....', '##.....', '.##....', '..###..'] }; void MOND;
    boardY(m, nx0 + 6, nx1 - 6, ny1 + 0.6, nh + 2.6, ['NIGHT HOUSE'], { bg: lin('#1e2a4a'), rim: lin('#c8c8e0'), fg: lin('#f0e090'), glow: 1.4, tiny: 1 });
    m.ell(nx0 + 7.5, ny1 + 1.2, nh + 4.8, 1.2, 0.4, 1.2, o => { o.c = lin('#f0e090'); o.e = E(lin('#f0e090'), 1.6); }); m.light((nx0 + nx1) / 2, ny1 + 4, nh, 40, lin('#8ab0ff'), 0.6, 'win');
    turm(m, 46, 40, 34, ac); CHAIN(m, [44, 89.4, 23], [84, 89.4, 23], 1.6, 1, [P.warm, P.nGelb, P.warm]); TUB(m, 47, 92, 2); TUB(m, 81, 92, 4); }
  m.light(64, 92, 6, 50, P.warm, 0.7, 'lamp'); m.door = [64 / 16, 93 / 16];
});

// =====================================================================================================
// ---------- Wasserkraftwerk „MILLRACE HYDRO STATION“ (4×3): Mühlgraben quer über das Grundstück, Wehr mit Gischt, Backstein-Turbinenhaus mit Bogenfenstern, Trafo-Hof
// ---------- → Druckrohr, Fischtreppe → Schalthaus, Strommast mit Isolatoren, leuchtende Turbine → Neon-Schild, Dachlaterne, Lampen, Bank mit Gedenktafel ----------
// =====================================================================================================
const WASSER = lin('#3c6f80'), WASSERD = lin('#24485a'), WASSERH = lin('#9ad0dc'), GISCHT = lin('#eef6f8');
function wasserF(m, x0, y0, x1, y1, z, sd, wild) { TOP(m, x0, y0, x1, y1, z, (o, u, vv, X, Y) => { const w = Math.sin(X * 0.8 + sd) * 0.6 + Math.sin(Y * 1.4 + X * 0.3); let c = mixc(WASSERD, WASSER, 0.5 + 0.25 * w); if (H2(X, Y, sd) > 0.9) c = mixc(c, WASSERH, 0.6);
  if (wild && wild(X, Y) > 0) c = mixc(c, GISCHT, clamp01(wild(X, Y)) * (0.5 + H2(X * 2, Y * 2, sd + 1) * 0.5)); o.c = c; o.sp = 0.95; o.sh = 70; }, 1); }
function isolator(m, x, y, z) { for (let k = 0; k < 3; k++) m.ell(x, y, z + k * 0.6, 0.5, 0.5, 0.22, o => { o.c = lin('#8a5a3a'); o.sp = 0.8; o.sh = 50; }); }
reg('wasserkraft', 4, 3, [52, 54, 60, 64], (m, v, lv) => {
  const br1 = pick(v, [lin('#a85038'), lin('#b45e40'), lin('#984836'), lin('#ac5a44')]), br2 = mulc(br1, 0.75), lime = pick(v, [lin('#efe4c8'), lin('#f2e8d2'), lin('#ebe0c4'), lin('#f0e6cc')]);
  const ac = pick(v, [lin('#2a7aa0'), lin('#c8a030'), lin('#3a8a6a'), lin('#c8503a')]), rc = P.zGrau, rc2 = P.zGrau3;
  const cy0 = 2, cy1 = 13, zW = 0.35;   // Mühlgraben hinten quer
  G(m, 0.5, 0.5, 63.5, 47.5, (o, u, vv, X, Y) => { if (Y >= cy0 - 1 && Y <= cy1 + 1) { o.c = mulc(CONCD, 0.9 + H2(X, Y, 5001) * 0.12); return; } if (X > 44 && Y > 18 && Y < 40) { gKies(5002)(o, u, vv, X, Y); return; }
    if (Math.abs(X - 18.6) < 2.6 && Y > 32) { gTile(lin('#c8bca4'), lin('#b8ac94'), 2, 5003)(o, u, vv, X, Y); return; } gLawn(5004)(o, u, vv, X, Y); });
  // Wasser im Graben, Gischt hinter dem Wehr (x 8–14) und am Auslauf hinter dem Haus
  wasserF(m, 0.5, cy0, 63.5, cy1, zW, 5005, (X, Y) => (X > 8 && X < 15 ? 1 - (X - 8) / 7 : 0) + (X > 16 && X < 44 && Y > cy1 - 5 ? 0.5 - Math.abs(Y - cy1 + 2) * 0.12 : 0));
  // Grabenmauern (Beton, niedrig), vorne mit Geländer
  for (const [ya, yb] of [[cy0 - 1.2, cy0], [cy1, cy1 + 1.2]]) B(m, 0.5, ya, 0, 63.5, yb, 2.2, (o, u, vv) => { o.c = mulc(CONC, 0.88 + H2(u, vv, 5006) * 0.14); if (vv > 1.8) o.c = mulc(CONC, 1.08); }, mulc(CONC, 1.05));
  for (let x = 2; x < 63; x += 4) TUBE(m, [x, cy1 + 0.6, 2.2], [x, cy1 + 0.6, 4.6], 0.15, P.anthr); TUBE(m, [1, cy1 + 0.6, 4.6], [63, cy1 + 0.6, 4.6], 0.18, ac);
  // Wehr: Betonschwelle quer, Wasser fällt (Gischt-Fläche), Schütz mit Kurbel
  { B(m, 6, cy0, 0, 8, cy1, 3, (o, u, vv) => { o.c = mulc(CONCD, 0.9 + H2(u, vv, 5007) * 0.15); }, mulc(CONC, 1.02)); F(m, 'x', 8, cy0, cy1, zW, 3, (o, u, vv) => { o.c = mixc(WASSERH, GISCHT, 0.4 + H2(u * 2, vv * 2, 5008) * 0.6); o.sp = 0.9; o.sh = 60; }, 0.4);
    for (const py of [cy0 + 0.5, cy1 - 0.5]) TUBE(m, [7, py, 3], [7, py, 9], 0.4, P.anthr, 0.4); B(m, 6.4, cy0, 8, 7.6, cy1, 9, P.anthr, ac); DISCY(m, 7, cy1 + 0.8, 10, 1.4, 0.3, (o, du, dv, d) => { o.c = d > 1 || Math.abs(du) < 0.3 ? ac : DARK; o.sp = 0.6; }, ac); }
  // Turbinenhaus (über dem Graben, Auslauf durch Bögen), Giebel vorne/hinten, Bogenfenster
  const hx0 = 12, hx1 = 46, hy0 = 8, hy1 = 32, hh = 18;
  const wall = (o, u, vv) => { mKlink(br1, br2, 5009)(o, u, vv); if (vv < 1.5) o.c = mulc(lin('#5a544e'), 0.9 + H2(u, vv, 5010) * 0.1); if (Math.abs(vv - 11.2) < 0.5 || Math.abs(vv - hh + 0.6) < 0.6) o.c = lime; };
  B(m, hx0, hy0, 0, hx1, hy1, hh, wall, 0); gableY(m, hx0, hy0, hx1, hy1, hh, 7, 1, slateM(rc, rc2, 5011), (o, u, vv) => { mKlink(br1, br2, 5012)(o, u, vv + hh); if (Math.abs(vv - 1) < 0.4) o.c = lime; }, lime);
  // Auslauf-Bögen hinten am Wasser (dunkel, Gischt)
  for (const ax of [18, 31]) F(m, 'b', hy0, ax, ax + 6, 0, 4.5, (o, u, vv, w) => { const d = Math.hypot(u - w / 2, Math.max(0, vv - 1.5)); if (d > 3) { o.skip = true; return; } o.c = d > 2.4 ? lime : vv < 1.6 ? mixc(WASSERH, GISCHT, H2(u * 2, vv * 2, 5013)) : DARK; o.sp = vv < 1.6 ? 0.9 : 0.1; }, 0.4);
  // Turbine hinter Glas (leuchtet ab Stufe 3 grünlich)
  const TURB = (o, u, vv, w, h) => { o.e = E(lv >= 3 ? lin('#a8ffd8') : P.warm, lv >= 3 ? 0.7 : 0.45); if (vv < h * 0.45) { const d = Math.hypot(u - w / 2, vv - h * 0.22); if (d < h * 0.2) { o.c = mulc(lin('#2a6a8a'), 0.8 + 0.2 * Math.cos(Math.atan2(vv - h * 0.22, u - w / 2) * 6)); o.sp = 0.8; return; } } o.c = mixc(lin('#d8e8e0'), lin('#a8c0b8'), clamp01(vv / h)); };
  ARCHWIN(m, 'y', hy1, 25, 2, 10, 8.6, { fr: lime, lit: 0.8, light: 0.5, mx: 2.5, my: 6, inner: TURB });
  for (const [f, pl] of [['x', hx1], ['l', hx0]]) for (let k = 0; k < 3; k++) { ARCHWIN(m, f, pl, hy0 + 5 + k * 7, 2.5, 4, 7.6, { fr: lime, lit: 0.6, mx: 2 }); WIN(m, f, pl, hy0 + 5.5 + k * 7, 12.6, 3, 3, { fr: lime, lit: 0.4 }); }
  DOOR(m, 'y', hy1, 16.5, 4.2, 7, { col: ac, fr: lime, glass: 1, mat: ac }); DOOR(m, 'b', hy0, 38, 3.6, 6.4, { col: mulc(ac, 0.85), fr: lime });
  // Giebel-Schild vorne und hinten, Jahreszahl
  for (const f of 'yb') { const pl = f === 'y' ? hy1 : hy0; TC(m, f, pl, hx0, hx1, 12, 'MILLRACE', lv >= 4 ? lin('#9ae0ff') : lime, { bias: 1.4, glow: lv >= 4 ? 1.6 : 0 }); TCt(m, f, pl, hx0, hx1, hh + 1.6, f === 'y' ? 'HYDRO' : 'EST. 1912', lime, 0, 1.4); }
  for (const [f, pl] of [['x', hx1], ['l', hx0]]) TCt(m, f, pl, hy0, hy1, hh - 2.8, 'HYDRO', lime, 0, 1.4);
  m.sign = { X: (hx0 + hx1) / 2, Y: hy1, Z: 14, c: 'white' };
  // Trafo-Hof rechts vorne: Zaun, Transformatoren mit Isolatoren, Warnschild
  { const tx0 = 48, tx1 = 62, ty0 = 20, ty1 = 38; FENCE(m, tx0, ty0, tx1, ty0, 4.4, P.blech); FENCE(m, tx0, ty1, tx1, ty1, 4.4, P.blech); FENCE(m, tx1 - 0.5, ty0, tx1 - 0.5, ty1, 4.4, P.blech); FENCE(m, tx0, ty0, tx0, ty1 - 5, 4.4, P.blech);
    for (const [bx, by] of [[51, 23], [51, 31]]) { B(m, bx, by, 0, bx + 6, by + 4.4, 5, (o, u, vv) => { o.c = mulc(lin('#7a8a7a'), (u % 0.8) < 0.3 && vv > 1 && vv < 4.4 ? 0.75 : 0.95); o.sp = 0.4; }, mulc(lin('#7a8a7a'), 1.08)); for (const ix of [bx + 1.2, bx + 3, bx + 4.8]) isolator(m, ix, by + 2.2, 5.2); }
    F(m, 'y', ty1, 56, 59, 1.6, 4, (o, u, vv, w, h) => { o.c = u < 0.4 || u > w - 0.4 || vv < 0.4 || vv > h - 0.4 ? P.anthr : P.gelb; }, 0.5); }
  // Strommast (Holz, Stufe 1–2) bzw. Gittermast (ab Stufe 3) mit Leitungen zum Rand
  if (lv < 3) { const px = 58, py = 17; TUBE(m, [px, py, 0], [px, py, 20], 0.5, HOLZD); TUBE(m, [px, py - 3, 18.5], [px, py + 3, 18.5], 0.3, HOLZD); for (const iy of [py - 2.4, py, py + 2.4]) { isolator(m, px, iy, 18.8); TUBE(m, [px, iy, 19.6], [63.5, iy + 1, 17.4], 0.08, P.anthr); TUBE(m, [px, iy, 19.6], [54, 24 + (iy - py), 5.4], 0.08, P.anthr); } }
  else { const mx = 57, my = 17, MH = lv >= 4 ? 30 : 26; for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) TUBE(m, [mx + dx, my + dy, 0], [mx + dx * 0.3, my + dy * 0.3, MH], 0.25, P.blech, 0.4);
    for (let z = 4; z < MH; z += 5) { const r = 2 - 1.4 * z / MH; TUBE(m, [mx - r, my - r, z], [mx + r, my + r, z + 4], 0.12, P.blech); TUBE(m, [mx + r, my - r, z], [mx - r, my + r, z + 4], 0.12, P.blech); }
    for (const zz of [MH - 4, MH - 0.5]) TUBE(m, [mx, my - 4, zz], [mx, my + 4, zz], 0.22, P.blech, 0.4);
    for (const [iy, zz] of [[my - 3.6, MH - 4], [my + 3.6, MH - 4], [my - 3.6, MH - 0.5], [my + 3.6, MH - 0.5]]) { isolator(m, mx, iy, zz - 1.8); TUBE(m, [mx, iy, zz - 1.8], [63.5, iy + 1.2, zz - 3], 0.08, P.anthr); if (zz < MH - 1) TUBE(m, [mx, iy, zz - 1.8], [54, 26 + (iy - my) * 0.5, 5.4], 0.08, P.anthr); }
    m.ell(mx, my, MH + 0.8, 0.5, 0.5, 0.5, o => { o.c = P.nRot; o.e = E(P.nRot, 2.4); }); m.light(mx, my, MH + 1, 24, P.nRot, 0.5, 'neon'); }
  // Stufe 2+: Druckrohr vom Wehr ins Haus, Fischtreppe (Treppe kleiner Becken rechts am Graben)
  if (lv >= 2) { TUBE(m, [9, cy1 + 2.6, 2.6], [hx0, cy1 + 2.6, 2.6], 1.2, mulc(lin('#3a6a5a'), 0.9), 0.5); for (const px of [9.6, 11.4]) B(m, px - 0.5, cy1 + 1.4, 0, px + 0.5, cy1 + 3.8, 1.4, CONCD, CONC);
    for (let k = 0; k < 5; k++) { const bx = 46 + k * 3.4, bz = 0.6 + k * 0.7; B(m, bx, cy0 + 1, 0, bx + 3.4, cy0 + 6, bz + 0.8, (o, u, vv) => { o.c = mulc(CONC, 0.9 + H2(u, vv + k, 5014) * 0.1); }, 0);
      wasserF(m, bx + 0.4, cy0 + 1.4, bx + 3, cy0 + 5.6, bz + 0.85, 5015 + k, (X, Y) => X < bx + 1 ? 0.6 : 0); }
    TCt(m, 'y', cy0 + 6, 46, 63, 3.6, 'FISH LADDER', P.anthr, 0, 1.4); m.ell(54, cy0 + 3.5, 2.4, 0.9, 0.4, 0.3, o => { o.c = lin('#a8b8c0'); o.sp = 0.8; }); }
  // Stufe 3+: Schalthaus links vorne (Putz, Flachdach, Lüftungsgitter, Blitz-Schild)
  if (lv >= 3) { const sx0 = 1, sx1 = 10, sy0 = 22, sy1 = 34, sh = 7.5; B(m, sx0, sy0, 0, sx1, sy1, sh, (o, u, vv, w, h, f) => { mPutz(lime, 5016)(o, u, vv); if (vv < 1.2) o.c = mulc(br2, 0.9); if (f === 'x' && vv > 2 && vv < 5 && u > 2 && u < w - 2) o.c = (vv % 0.8) < 0.4 ? P.anthr : mulc(P.blech, 0.9); }, 0);
    FLAT(m, sx0, sy0, sx1, sy1, sh, 1, rKies(P.kies2, 5017), o => { o.c = ac; }); DOOR(m, 'y', sy1, sx0 + 3.5, 3.6, 6.2, { col: P.blechD, fr: lime });
    BMPB(m, 'y', sy1, sx0 + 6.6, 3.2); WIN(m, 'l', sx0, sy0 + 4, 2.6, 4, 2.6, { fr: lime, lit: 0.4 }); WIN(m, 'b', sy0, sx0 + 4, 2.6, 4, 2.6, { fr: lime, lit: 0.3 });
    TUBE(m, [sx1, 28, 6], [hx0, 28, 6], 0.3, P.anthr); }
  // Stufe 4: Dachlaterne mit Lüfter, Neon-Schrift (oben), Lampen am Weg, Bank mit Gedenktafel, Fahne
  if (lv >= 4) { const lx = 30, ly = 20; B(m, lx - 2.6, ly - 3, hh + 6, lx + 2.6, ly + 3, hh + 10, (o, u, vv) => { o.c = (u % 1.2) < 0.4 ? lime : mixc(GLU, GLO, 0.5); o.e = (u % 1.2) < 0.4 ? null : E(lin('#a8ffd8'), 0.5); }, 0);
    gableY(m, lx - 2.6, ly - 3, lx + 2.6, ly + 3, hh + 10, 2, 0.4, slateM(rc, rc2, 5018), null, lime);
    for (const py of [36, 44]) LAMP(m, 21.5, py, 7, P.warm, 0.5); BENCH(m, 4, 40, 'x', ac, 'b'); F(m, 'y', 44.2, 13, 16, 1.4, 3.6, (o, u, vv, w, h) => { o.c = u < 0.3 || u > w - 0.3 || vv < 0.3 || vv > h - 0.3 ? P.gold : mulc(P.gold, 0.7); o.sp = 0.8; }, 0.5);
    B(m, 12.6, 44, 0, 16.4, 44.2, 3.8, CONCD, CONC); FLAG(m, 40, 38, 0, 16, ac, lime); TUB(m, 30, 34, 3); m.light(30, hy1 + 4, hh + 2, 50, lin('#9ae0ff'), 0.6, 'neon'); }
  else { TREE(m, 6, 42, 0.8, 5019); BUSH(m, 38, 42, 2.2, 5020); }
  if (lv < 3) { BUSH(m, 6, 26, 2.4, 5021); BIN(m, 13, 34, P.zGruen); }
  m.light(18.6, hy1 + 4, 7, 40, P.warm, 0.7, 'lamp'); m.door = [18.6 / 16, (hy1 + 1) / 16];
});
// Blitz-Warnschild (gelbes Dreieck mit Blitz), punktgenau an der Wand
function BMPB(m, f, pl, a, z) { H.BMP(m, f, pl, a, z, ['...#...', '..#y#..', '..#Y#..', '.#yYy#.', '.#Yyy#.', '#yyYyy#', '#######'], { '#': P.anthr, y: P.gelb, Y: P.anthr }, 0.5); }
})();
