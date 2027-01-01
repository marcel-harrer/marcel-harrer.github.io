// Fogwick – Grafik „Neue Gebäude 32“, Etappe 3 (Stil wie js/art-neu32.js / HD-Phase 2). Landhandel „SEED & FEED“ (3×2), Süßwaren „HONEYDROP SWEETS & POPCORN“ (2×2),
// Modeladen „SHOULDER PAD PALACE“ (2×2), Spielwaren „WONDER CRATE TOYS“ (2×2).
// Je 4 Ausbaustufen (<id> = Stufe 1, <id>2 … <id>4), Grundstück von Anfang an in Endgröße. Alle vier Seiten von Hand gezeichnet, Schilder vorne und hinten lesbar.
// Eine Geometrie für normal (1) und HD (2). Werkzeug: WART.K2.HDA (js/art-hd-a.js). Lädt nach art-neu32.js; auch im Bau-Thread (js/hdworker.js).
(() => {
'use strict';
const K = window.WART && WART.K2, H = K && K.HDA; if (!K || !H) { console.warn('art-neu32c: WART.K2.HDA fehlt'); return; }
const { def, P, E, lin, mulc, mixc, hash, pick } = K, HD = K.hd;
const { F: F0, TOP, G, B, CYL, T, Tt, BMP, WIN: WIN0, DOOR: DOOR0, AWN, NEON, TUBE, LAMP, CHAIN, TUB, BED, HEDGE, BUSH, BENCH, BIN, PARASOL, TABLE, FLAG, BIKE, SHED, GABLE, FENCE, FLAT, DISCY,
  gAsph, gBet, gLawn, gKies, gTile, mPutz, mSiding, mVSid, mKlink, rKies, ttw, tw, H2, GLO, GLU, TYRE, DARK } = H;
const SN = x => Math.round(x * 2) / 2;
const F = (m, f, pl, a0, a1, z0, z1, fn, bias) => { const a = SN(a0), z = SN(z0); return F0(m, f, pl, a, a1 + (a - a0), z, z1 + (z - z0), fn, bias); };
const WIN = (m, f, pl, a, z, w, h, op) => WIN0(m, f, pl, SN(a), SN(z), SN(w), SN(h), op), DOOR = (m, f, pl, a, w, h, op) => DOOR0(m, f, pl, SN(a), SN(w), SN(h), op);
const reg = (id, fw, fh, tops, fn) => tops.forEach((t, i) => def(i ? id + (i + 1) : id, fw, fh, t, (m, v) => { if (m.rec) return; fn(m, v, i + 1); }));
const HOLZ = lin('#b88a52'), HOLZD = lin('#7a5632'), STAHL = lin('#c8d0d6'), CONC = lin('#cfc8b8'), CONCD = lin('#a8a090'), JUTE = lin('#d6c49a'), JUTED = lin('#b09a6c');
const BUNT = [lin('#d8342c'), lin('#2c6cc0'), lin('#f0c02c'), lin('#3a9a4a'), lin('#e9709a'), lin('#8a5ac0'), lin('#f08a2a'), lin('#2ab0b0')];
function TC(m, f, pl, a0, a1, z, s, col, op) { const w = tw(s, (op && op.size) || 1); if (WART.K2.hd.ruhe && w > a1 - a0 + 0.3) return TCt(m, f, pl, a0, a1, z + ((op && op.size) || 1) * 1.2, s, col, (op && op.glow) || 0, op && op.bias);   /* 57-SCHILD: passt nicht -> kleine Schrift -> Zeichen */  T(m, f, pl, Math.round(((a0 + a1) / 2 - w / 2) * 2) / 2, z, s, col, op); }
function TCt(m, f, pl, a0, a1, z, s, col, glow, bias) { const w = ttw(m, s); if (WART.K2.hd.ruhe && w > a1 - a0 + 0.3) return WART.K2.HDA.ZEICHEN(m, f, pl, a0, a1, z, s, col, glow, bias);  Tt(m, f, pl, Math.round(((a0 + a1) / 2 - w / 2) * 2) / 2, z, s, col, glow, bias); }
// Schildtafel quer zur Y-Achse (vorne/hinten lesbar); lines: Zeilen von oben; op: bg, fg, rim, glow, size, tiny (kleine Schrift)
function boardY(m, x0, x1, y, z0, lines, op) { op = op || {}; if (WART.K2.hd.ruhe) { const b = Math.max(...lines.map(s => op.tiny ? ttw(m, s) : tw(s, op.size || 1))) + 2.4 - (x1 - x0); if (b > 0) { x0 -= b / 2; x1 += b / 2; } }   /* 57-SCHILD: Tafel so breit wie die Schrift */ const sz = op.size || 1, lh = op.tiny ? 4 : 6 * sz, h = lines.length * lh + 2, bg = op.bg || P.anthr, rim = op.rim || HOLZD, one = op.one;
  B(m, x0, y - 0.5, z0, x1, y + 0.5, z0 + h, (o, u, vv, w, hh, f) => { const e = u < 0.6 || u > w - 0.6 || vv < 0.6 || vv > hh - 0.6; o.c = e || f === 'x' || f === 'l' ? rim : bg; o.sp = 0.15; if (!e && op.glow && (f === 'y' || f === 'b')) o.e = E(bg, op.glow * 0.25); }, o => { o.c = rim; });
  lines.forEach((s, i) => { const fg = Array.isArray(op.fg) && Array.isArray(op.fg[0]) ? op.fg[i % op.fg.length] : op.fg || P.creme, zz = z0 + 1.5 + (lines.length - 1 - i) * lh; for (const f of (one || 'yb')) { const pl = f === 'y' ? y + 0.5 : y - 0.5;
    if (op.tiny) TCt(m, f, pl, x0, x1, zz, s, fg, op.glow || 0, 1.4); else TC(m, f, pl, x0, x1, zz, s, fg, { size: sz, glow: op.glow, bias: 1.4 }); } });
  return z0 + h; }
function boardX(m, y0, y1, x, z0, lines, op) { op = op || {}; if (WART.K2.hd.ruhe) { const b = Math.max(...lines.map(s => op.tiny ? ttw(m, s) : tw(s, op.size || 1))) + 2.4 - (y1 - y0); if (b > 0) { y0 -= b / 2; y1 += b / 2; } } const sz = op.size || 1, lh = op.tiny ? 4 : 6 * sz, h = lines.length * lh + 2, bg = op.bg || P.anthr, rim = op.rim || HOLZD;
  B(m, x - 0.5, y0, z0, x + 0.5, y1, z0 + h, (o, u, vv, w, hh, f) => { const e = u < 0.6 || u > w - 0.6 || vv < 0.6 || vv > hh - 0.6; o.c = e || f === 'y' || f === 'b' ? rim : bg; o.sp = 0.15; if (!e && op.glow && (f === 'x' || f === 'l')) o.e = E(bg, op.glow * 0.25); }, o => { o.c = rim; });
  lines.forEach((s, i) => { const fg = Array.isArray(op.fg) && Array.isArray(op.fg[0]) ? op.fg[i % op.fg.length] : op.fg || P.creme, zz = z0 + 1.5 + (lines.length - 1 - i) * lh; for (const f of 'xl') { const pl = f === 'x' ? x + 0.5 : x - 0.5;
    if (op.tiny) TCt(m, f, pl, y0, y1, zz, s, fg, op.glow || 0, 1.4); else TC(m, f, pl, y0, y1, zz, s, fg, { size: sz, glow: op.glow, bias: 1.4 }); } });
  return z0 + h; }
const post = (m, x, y, h, col, r) => { r = r || 0.5; B(m, x - r, y - r, 0, x + r, y + r, h, (o, u, vv) => { o.c = mulc(col, 0.9 + (vv % 2 < 0.5 ? 0.1 : 0)); }, mulc(col, 1.1)); };
function wheelY(m, cx, y, cz, r, col, hub) { DISCY(m, cx, y, cz, r, 0.8, (o, du, dv, d) => { o.c = d > r - 0.7 ? mulc(col, 0.8) : (Math.abs(du) < 0.35 || Math.abs(dv) < 0.35) && d > 0.6 ? mulc(col, 0.7) : col; if (d < 0.7) o.c = hub || P.gelb; o.sp = 0.3; }, mulc(col, 0.75)); }
// kleine Katze (liegt auf einem Sack): Fell-Farbe col
function katze(m, x, y, z, col) { const d = mulc(col, 0.72); m.ell(x, y, z + 0.6, 1.2, 0.7, 0.6, o => { o.c = col; o.sp = 0.05; }); m.ell(x + 1.05, y + 0.15, z + 1.1, 0.55, 0.55, 0.5, o => { o.c = col; });
  for (const dy of [-0.25, 0.3]) m.cone(x + 1.15, y + dy + 0.15, 0.2, 0.02, z + 1.45, 0.45, o => { o.c = d; }); TUBE(m, [x - 1.1, y, z + 0.4], [x - 1.5, y + 1, z + 0.35], 0.16, d); }
// Pickup (Länge entlang X, Front +X oder entlang Y, Front +Y)
function pickup(m, x, y, col, ax, load) { const PK = window.WART && WART.PARK; if (PK) return PK.auto(m, x, y, col, ax, 1, { form: 2 });   /* 74-MASS */
  const L = 8.2, Wd = 3.8; if (ax === 'y') { B(m, x, y, 0.9, x + Wd, y + L, 2.8, (o, u, vv, w, h, f) => { o.c = mulc(col, vv > 1.3 ? 1.06 : 0.9); o.sp = 0.5; o.sh = 30; if ((f === 'y' || f === 'b') && vv > 0.9 && vv < 1.5 && (u < 0.9 || u > w - 0.9)) { o.c = f === 'y' ? P.nGelb : P.nRot; o.e = E(o.c, 0.8); } }, (o, u, vv) => { o.c = vv < 4.4 ? mulc(lin('#3a3430'), 1) : mulc(col, 1.1); });
    B(m, x + 0.3, y + 4.6, 2.8, x + Wd - 0.3, y + 7.4, 4.8, (o, u, vv, w, h, f) => { o.c = (f === 'y' || f === 'b' || u > 0.5 && u < w - 0.5) && vv > 0.4 ? mixc(GLU, GLO, vv / h) : col; o.sp = 0.8; }, mulc(col, 1.12));
    for (const wy of [1.6, 6.6]) for (const wx of [x - 0.1, x + Wd - 0.5]) B(m, wx, y + wy - 1, 0, wx + 0.6, y + wy + 1, 2, TYRE, TYRE); if (load) load(x, y, 'y'); return; }
  B(m, x, y, 0.9, x + L, y + Wd, 2.8, (o, u, vv, w, h, f) => { o.c = mulc(col, vv > 1.3 ? 1.06 : 0.9); o.sp = 0.5; o.sh = 30; if ((f === 'x' || f === 'l') && vv > 0.9 && vv < 1.5 && (u < 0.9 || u > w - 0.9)) { o.c = f === 'x' ? P.nGelb : P.nRot; o.e = E(o.c, 0.8); } }, (o, u) => { o.c = u < 4.4 ? mulc(lin('#3a3430'), 1) : mulc(col, 1.1); });
  B(m, x + 4.6, y + 0.3, 2.8, x + 7.4, y + Wd - 0.3, 4.8, (o, u, vv, w, h, f) => { o.c = (f === 'x' || f === 'l' || u > 0.5 && u < w - 0.5) && vv > 0.4 ? mixc(GLU, GLO, vv / h) : col; o.sp = 0.8; }, mulc(col, 1.12));
  for (const wx of [1.6, 6.6]) for (const wy of [y - 0.1, y + Wd - 0.5]) B(m, x + wx - 1, wy, 0, x + wx + 1, wy + 0.6, 2, TYRE, TYRE); if (load) load(x, y, 'x'); }

// =====================================================================================================
// ---------- Landhandel „SEED & FEED“ (3×2): rotes Lagerhaus mit Laderampe, Futtersäcke, Blechsilo, Waage, Katze; hinten Traktor-Anhänger
// ---------- → Vordach, Saatgut-Ständer, 2. Silo → Ladenanbau „FARM SUPPLY“, Pickup, Förderschnecke → Siloturm mit Leuchtschild, Lichter, Bank ----------
// =====================================================================================================
const SCHEUNE = lin('#a8382a'), SCHEUNED = lin('#7a2a20'), FUTTER = [lin('#2e7a3a'), lin('#c8342c'), lin('#2c5ca8'), lin('#d8a020')], WBLECH = lin('#a9b2b6');
// liegender Futtersack (Länge entlang ax), Aufdruck-Band in Farbe c
function sack(m, x, y, z, ax, c) { const a = ax === 'x'; m.ell(x, y, z + 0.65, a ? 1.45 : 0.95, a ? 0.95 : 1.45, 0.65, (o, t, p, X, Y, Z) => { const k = a ? Math.abs(X - x) : Math.abs(Y - y); o.c = mulc(JUTE, 0.86 + H2(X * 2, Y * 2 + Z, 3101) * 0.16); if (k < 0.45 && Z > z + 0.5) o.c = c; o.sp = 0.05; }); }
// Sackstapel: n Lagen (oben je eine weniger), Reihe entlang ax ab (x, y), len Säcke unten
function sacks(m, x, y, len, n, ax, sd) { for (let k = 0; k < n; k++) for (let i = 0; i < len - k; i++) { const off = i * 2.1 + k * 1.05, c = pick(sd + i * 3 + k, FUTTER); if (ax === 'x') sack(m, x + 1 + off, y + 1, k * 1.1, 'y', c); else sack(m, x + 1, y + 1 + off, k * 1.1, 'x', c); } }
// Blech-Rundsilo mit Kegeldach, Leiter (Seite +X)
function bin(m, cx, cy, r, h) { CYL(m, cx, cy, r, 0.4, h, (o, u, vv) => { const k = vv % 1; o.c = mulc(STAHL, (k < 0.5 ? 0.82 : 1.02) * (0.86 + 0.2 * Math.cos(u / r * 1.2 + 0.5))); if (vv < 1.2) o.c = mulc(CONCD, 0.95); if (Math.abs(vv - h * 0.5) < 0.3) o.c = mulc(STAHL, 0.7); o.sp = 0.7; o.sh = 40; }, 0);
  m.cone(cx, cy, r + 0.5, 1.1, h, r * 0.6, (o, t, fr) => { const rib = Math.floor(t / 6.2832 * 24) % 2; o.c = mulc(STAHL, (rib ? 0.9 : 1.06) * (1 - fr * 0.1)); o.sp = 0.7; o.sh = 40; });
  CYL(m, cx, cy, 1.1, h + r * 0.6, h + r * 0.6 + 1, mulc(STAHL, 0.9), mulc(STAHL, 1.1));
  for (const dy of [-0.7, 0.7]) TUBE(m, [cx + r + 0.3, cy + dy, 0.5], [cx + r + 0.3, cy + dy, h], 0.14, P.anthr); for (let z = 1.5; z < h; z += 1.5) TUBE(m, [cx + r + 0.3, cy - 0.7, z], [cx + r + 0.3, cy + 0.7, z], 0.12, P.anthr); }
// Bauern-Anhänger (Länge entlang X): Bretter-Pritsche mit Seitenwänden, 4 Räder, Deichsel nach +X, Ladung Säcke
function wagon(m, x, y, col, n) { const L = 11, W = 5; B(m, x, y, 2.2, x + L, y + W, 2.9, mulc(HOLZD, 0.9), (o, u, vv) => { o.c = mulc(HOLZ, (u % 1.4) < 0.3 ? 0.7 : 0.95); });
  for (const [a0, a1, b0, b1] of [[x, x + L, y, y + 0.4], [x, x + L, y + W - 0.4, y + W], [x, x + 0.4, y, y + W], [x + L - 0.4, x + L, y, y + W]]) B(m, a0, b0, 2.9, a1, b1, 4.6, (o, u, vv) => { o.c = mulc(col, (vv % 0.85) < 0.2 ? 0.7 : 0.98); o.sp = 0.15; }, mulc(col, 1.1));
  for (const wx of [2.2, L - 2.2]) for (const wy of [y - 0.4, y + W + 0.4]) wheelY(m, x + wx, wy, 1.6, 1.6, P.anthr, P.gelb);
  TUBE(m, [x + L, y + W / 2, 2.4], [x + L + 3.6, y + W / 2, 1.2], 0.3, P.anthr); for (let i = 0; i < n; i++) sack(m, x + 1.8 + (i % 4) * 2.4, y + 1.4 + Math.floor(i / 4) * 2.2, 2.9 + (i >= 8 ? 1.1 : 0), 'y', pick(i, FUTTER)); }
// Brückenwaage (Stahlplatte im Boden) mit Wiegehäuschen-Säule und Zifferblatt (rundum)
function waage(m, x0, y0, x1, y1) { TOP(m, x0, y0, x1, y1, 0.45, (o, u, vv) => { const e = u < 0.5 || vv < 0.5 || u > x1 - x0 - 0.5 || vv > y1 - y0 - 0.5; o.c = e ? P.gelb : mulc(P.blechD, ((Math.floor(u * 2) + Math.floor(vv * 2)) % 2 ? 0.9 : 1.05)); o.sp = 0.5; }, 1);
  const px = x1 + 1, py = (y0 + y1) / 2; TUBE(m, [px, py, 0], [px, py, 4.2], 0.35, P.anthr); CYL(m, px, py, 1.2, 4.2, 5, P.anthr, P.anthr);
  for (const f of 'yb') F(m, f, f === 'y' ? py + 0.5 : py - 0.5, px - 1.4, px + 1.4, 5, 7.8, (o, u, vv) => { const d = Math.hypot(u - 1.4, vv - 1.4); if (d > 1.4) { o.skip = true; return; } o.c = d > 1.1 ? P.rot : P.weiss; if (d < 1.1 && Math.abs(Math.atan2(vv - 1.4, u - 1.4) - 1.1) < 0.18) o.c = P.anthr; }, 0.4);
  B(m, px - 1.4, py - 0.5, 5, px + 1.4, py + 0.5, 7.8, (o, u, vv, w, h, f) => { o.c = P.rot; if (f === 'y' || f === 'b') o.skip = true; }, P.rot); }
// Saatgut-Ständer (Drehständer mit bunten Tüten), rundum
function seedRack(m, x, y) { TUBE(m, [x, y, 0], [x, y, 5.2], 0.2, P.anthr); B(m, x - 1, y - 1, 1.2, x + 1, y + 1, 5, (o, u, vv) => { const r = Math.floor(vv / 0.95), k = Math.floor(u / 0.5); o.c = (vv % 0.95) < 0.2 ? P.blechD : pick(r * 5 + k, [P.gelb, P.rot, lin('#5aa860'), P.orange, P.rosa, P.weiss]); o.sp = 0.3; }, P.blechD);
  B(m, x - 1.1, y - 1.1, 5, x + 1.1, y + 1.1, 6.2, (o, u, vv, w, h, f) => { o.c = lin('#2e7a3a'); }, lin('#2e7a3a')); for (const f of 'yb') TCt(m, f, f === 'y' ? y + 1.1 : y - 1.1, x - 1.1, x + 1.1, 5.2, 'SEED', P.weiss, 0, 1.3); }
function karre(m, x, y) { m.ell(x, y, 2.2, 1.8, 1.2, 0.8, (o, t, p, X, Y, Z) => { o.c = Z > 2.6 ? mulc(JUTE, 0.8) : lin('#2e7a3a'); o.sp = 0.4; }); wheelY(m, x + 2, y, 0.9, 0.9, P.anthr, P.weiss); for (const dy of [-0.8, 0.8]) TUBE(m, [x - 1.2, y + dy, 1.8], [x - 3.6, y + dy * 1.3, 2.6], 0.15, HOLZ); }
reg('landhandel', 3, 2, [62, 64, 70, 98], (m, v, lv) => {
  const wc = pick(v, [SCHEUNE, lin('#8a4a2a'), lin('#4a6a44'), lin('#a8382a')]), trim = pick(v, [P.creme, P.creme, P.weiss, lin('#f0e0b0')]), sg = pick(v, [lin('#24402a'), lin('#2a3040'), lin('#4a2a20'), lin('#24402a')]);
  const x0 = 3, x1 = 41, y0 = 6.5, y1 = 19, wh = 21, rise = 5.5, dkx1 = lv >= 3 ? 27.5 : 31, dkh = 3;
  // Boden: Kiesplatz vorn und hinten, Rasenstreifen links/rechts, ab Stufe 3 Wiese mit Bank
  G(m, 0.5, 0.5, 47.5, 31.5, (o, u, vv, X, Y) => { if (X < 1.6 || (Y > 29.4 && X < 18)) { gLawn(3111)(o, u, vv, X, Y); return; } gKies(3112)(o, u, vv, X, Y); if (Y > y1 + 4.6 && Y < 29 && Math.abs(((X + Y * 0.3) % 5.2) - 2.6) < 0.5 && X > 30) o.c = mulc(o.c, 0.86); });
  // Lagerhaus: senkrechte Bretter, weiße Eckleisten, Steinsockel; Wellblech-Satteldach (First entlang X), Heuboden-Luken in den Giebeln
  const nm = 'SEED & FEED', nw = tw(nm), bu0 = (x1 - x0) / 2 - nw / 2 - 1.5, bu1 = (x1 - x0) / 2 + nw / 2 + 1.5, bz0 = 13.4, bz1 = 18.4;
  const wall = (o, u, vv, w, h, f) => { mVSid(wc, 3113, 2)(o, u, vv); if (u < 0.8 || u > w - 0.8) o.c = mulc(trim, 0.95); if (vv < 1) o.c = mulc(P.steinD, 0.9 + H2(u, vv, 3114) * 0.15); if (vv > h - 0.6) o.c = trim;
    if ((f === 'y' || f === 'b') && h > 12 && vv >= bz0 - 0.5 && vv <= bz1 + 0.5 && u >= bu0 - 0.5 && u <= bu1 + 0.5) { o.c = vv < bz0 || vv > bz1 || u < bu0 || u > bu1 ? trim : mulc(sg, 0.95 + H2(u, vv, 3120) * 0.08); if (lv >= 4 && o.c !== trim) o.e = E(sg, 0.3); } };
  B(m, x0, y0, 0, x1, y1, wh, wall, 0);
  GABLE(m, x0, y0, x1, y1, wh, rise, 0.9, (o, u, vv, X) => { o.c = mulc(WBLECH, ((X % 1.2) + 1.2) % 1.2 < 0.5 ? 0.8 : 1.02); o.sp = 0.55; o.sh = 30; if (hash(Math.floor(X / 1.5), Math.floor(vv / 1.5), 3115) > 0.94) o.c = mixc(o.c, lin('#a86a3a'), 0.45); }, (o, u, vv) => wall(o, u, vv + 99, 999, 999), trim);
  for (const [f, pl] of [['x', x1], ['l', x0]]) { const ym = (y0 + y1) / 2;   // Heuboden-Luke mit Ladebaum
    F(m, f, pl, ym - 2, ym + 2, wh - 3.5, wh + 2, (o, u, vv, w, hh) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > hh - 0.5; o.c = e ? trim : mulc(wc, 0.8); if (!e && (Math.abs(u - vv * w / hh) < 0.4 || Math.abs(u - (hh - vv) * w / hh) < 0.4)) o.c = trim; }, 0.3);
    const dx = f === 'x' ? 1 : -1; TUBE(m, [pl, ym, wh + 3.6], [pl + dx * 3.2, ym, wh + 3.6], 0.3, HOLZD); TUBE(m, [pl + dx * 3, ym, wh + 3.4], [pl + dx * 3, ym, wh - 1], 0.08, P.anthr); }
  // Vorderseite: Schiebetor (Rampenhöhe) mit weißem Andreaskreuz, Bürotür rechts, Fenster; Schild über allem
  const tx0 = 9, tx1 = 19; F(m, 'y', y1, tx0, tx1, dkh, dkh + 6.8, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5 || Math.abs(u - w / 2) < 0.25; o.c = e ? trim : mulc(wc, 0.9 + ((u % 1.2) < 0.3 ? -0.15 : 0)); const hw = w / 2, uu = u % hw;
    if (!e && (Math.abs(uu - vv * hw / h) < 0.35 || Math.abs(uu - (h - vv) * hw / h) < 0.35)) o.c = trim; }, 0.3);
  TUBE(m, [tx0 - 1, y1 + 0.4, dkh + 7.1], [tx1 + 5, y1 + 0.4, dkh + 7.1], 0.22, P.anthr);
  WIN(m, 'y', y1, 22, dkh + 2.5, 3.5, 4, { fr: trim, lit: 0.6, mx: 1.75, my: 2 }); WIN(m, 'y', y1, 4.5, dkh + 2.5, 3, 4, { fr: trim, lit: 0.4, mx: 1.5 });
  if (lv < 3) { DOOR(m, 'y', y1, 34.5, 3.4, 7.2, { col: lin('#2e5a3a'), fr: trim, glass: 1, mat: lin('#8a6a3a') }); WIN(m, 'y', y1, 38, 2.2, 2, 4, { fr: trim, lit: 0.7 }); }
  for (const f of 'yb') TC(m, f, f === 'y' ? y1 : y0, x0, x1, bz0 + 0.5, nm, lv >= 4 && f === 'y' ? lin('#ffe9a8') : trim, { bias: 1.5, glow: lv >= 4 && f === 'y' ? 1.2 : 0 });
  m.sign = { X: (x0 + x1) / 2, Y: y1, Z: bz0 + 2.5, c: lv >= 4 ? 'yellow' : 'white' };
  // Laderampe (Beton, Gummipuffer, Stufen rechts) mit Sackstapeln, Katze
  B(m, x0, y1, 0, dkx1, y1 + 4.4, dkh, (o, u, vv, w, h, f) => { o.c = mulc(CONC, 0.9 + H2(u, vv, 3116) * 0.1); if (f === 'y' && vv > 0.8 && vv < 2.4 && (u % 6) > 2.6 && (u % 6) < 3.6) o.c = TYRE; }, (o, u, vv) => { o.c = mulc(CONC, 1.02 + H2(u, vv, 3117) * 0.06); if (vv > 3.7) o.c = (Math.floor(u / 1.2) % 2) ? P.gelb : P.anthr; });
  for (let k = 0; k < 3; k++) B(m, dkx1 + k * 0.9, y1 + 0.6, 0, dkx1 + 0.9 + k * 0.9, y1 + 4.4, dkh - k * 1, CONCD, CONC);
  sacks(m, x0 + 0.6, y1 + 0.5, 3, 2, 'x', 1 + v); for (let k = 0; k < 2; k++) for (let i = 0; i < 2; i++) sack(m, 21.5 + i * 2.2, y1 + 2.2, dkh + k * 1.1, 'y', pick(i + k + v, FUTTER));
  katze(m, 23.4, y1 + 2.2, dkh + 2.3, pick(v, [lin('#d88a3a'), lin('#8a8a8a'), lin('#3a3a3a'), lin('#e8dcc8')]));
  // Waage vorne rechts
  waage(m, 32.5, 23.5, 40.5, 30.5);
  // rechte Seite: Silo (Stufe 1–2 vorn rechts), Fenster; linke Seite: Fenster, gemaltes Huhn
  bin(m, 44.4, lv >= 3 ? 9.5 : 12.5, 2.9, lv >= 3 ? 15 : 12);
  WIN(m, 'x', x1, 8, 4, 3, 3.6, { fr: trim, lit: 0.4 }); WIN(m, 'l', x0, 15, 4, 3, 3.6, { fr: trim, lit: 0.5 });
  { const HEN = { n: [' rr   ', ' ww   ', 'www  w', 'wwwwww', ' wwww ', '  y y '], h: ['  rr        ', ' rrr        ', '  ww        ', ' wwwk     w ', 'yyww     ww ', 'wwwwwwwwwww ', ' wwwwwwwwww ', '  wwwwwwww  ', '   wwwwww   ', '    y  y    ', '    y  y    '] };
    BMP(m, 'l', x0, 8.5, 5, HEN, { r: P.rot, w: P.weiss, y: P.gelb, k: P.anthr }, 1.6); }
  // Rückseite: Tor, Fenster, Anhänger mit Säcken, Regenrohr, Fass
  F(m, 'b', y0, 24, 32, 0, 8, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv > h - 0.5 || Math.abs(u - w / 2) < 0.25; o.c = e ? trim : mulc(wc, 0.88); }, 0.25);
  WIN(m, 'b', y0, 6, 4, 3, 3.6, { fr: trim, lit: 0.4 }); WIN(m, 'b', y0, 35, 4, 3, 3.6, { fr: trim, lit: 0.5 });
  TUBE(m, [x0 + 0.5, y0 - 0.4, 0], [x0 + 0.5, y0 - 0.4, wh], 0.3, P.blech, 0.5);
  wagon(m, 8, 0.8, lin('#2e6a3a'), lv >= 2 ? 10 : 6);
  if (lv >= 2) {   // Vordach über der Rampe, Saatgut-Ständer, Schubkarre, zweites Silo hinten
    SHED(m, x0 - 0.4, y1, dkx1 + 0.6, y1 + 5.6, 11.4, 12.8, (o, u, vv, X) => { o.c = mulc(WBLECH, ((X % 1.2) + 1.2) % 1.2 < 0.5 ? 0.82 : 1.04); o.sp = 0.55; o.sh = 30; }, trim);
    for (const px of [x0 + 0.4, 14, dkx1 - 0.2]) post(m, px, y1 + 5, 11.4, HOLZD, 0.35);
    seedRack(m, 30.2, 26.6); karre(m, 6, 26.6); bin(m, 44.4, 3.6, 2.9, lv >= 3 ? 15 : 12); }
  if (lv >= 3) {   // Ladenanbau rechts vorn „FARM SUPPLY“ mit Schaufenster, Pickup, Förderschnecke von den Silos aufs Dach
    const ax0 = 28, ax1 = 41, ay1 = 24, ah = 9;
    const aw = (o, u, vv, w, h, f) => { mSiding(lin('#efe6cc'), 3118, 1.5)(o, u, vv); if (vv < 1) o.c = mulc(P.steinD, 0.95); if (u < 0.6 || u > w - 0.6) o.c = mulc(trim, 0.95); };
    B(m, ax0, y1, 0, ax1, ay1, ah, aw, 0); SHED(m, ax0 - 0.5, y1, ax1 + 0.5, ay1 + 0.8, ah, ah + 1.6, (o, u, vv, X) => { o.c = mulc(lin('#2e6a3a'), ((X % 1.2) + 1.2) % 1.2 < 0.5 ? 0.8 : 1); o.sp = 0.4; }, trim);
    WIN(m, 'y', ay1, ax0 + 1, 1.5, 6.5, 4.6, { fr: trim, light: 0.5, inner: (o, u, vv) => { if (vv < 2.2 && (u % 1.4) < 1) { o.c = pick(Math.floor(u / 1.4) + Math.floor(vv), [P.gelb, P.rot, lin('#5aa860'), P.weiss]); o.e = E(o.c, 0.4); } } });
    DOOR(m, 'y', ay1, ax0 + 8.3, 3.4, 6.8, { col: lin('#2e5a3a'), fr: trim, glass: 2, mat: lin('#8a6a3a') });
    TCt(m, 'y', ay1, ax0, ax1, 6.8, 'FARM SUPPLY', lin('#2e6a3a'), 0, 1.5); TCt(m, 'x', ax1, y1, ay1, 6, 'SUPPLY', lin('#2e6a3a'), 0, 1.4); WIN(m, 'x', ax1, y1 + 1, 2, 2.6, 3, { fr: trim, lit: 0.6 });
    pickup(m, 3, 25.4, pick(v, [lin('#3a6aa8'), lin('#c8342c'), lin('#d8c8a0'), lin('#4a7a4a')]), 'x', (x, y) => { for (let i = 0; i < 2; i++) sack(m, x + 1.2 + i * 2, y + 1.9, 2.8, 'y', pick(i + v, FUTTER)); });
    TUBE(m, [44.4, 6.5, 18.6], [x1 - 3, 9.8, wh + 3.6], 0.5, mulc(STAHL, 0.85), 0.6); TUBE(m, [44.4, 6.5, 17.5], [44.4, 6.5, 19.2], 0.6, mulc(STAHL, 0.85), 0.6); }
  if (lv >= 4) {   // Siloturm (Elevator-Kopf) auf dem First mit Leuchtschild, Lampen, Lichterkette, Bank, Fahne
    const sx0 = 17, sx1 = 25, sy0 = 10, sy1 = 15.5, sz0 = wh, sz1 = wh + rise + 13;
    const tw2 = (o, u, vv, w, h, f) => { mVSid(wc, 3119, 2)(o, u, vv); if (u < 0.6 || u > w - 0.6) o.c = trim; };
    B(m, sx0, sy0, sz0, sx1, sy1, sz1, tw2, 0);
    GABLE(m, sx0, sy0, sx1, sy1, sz1, 3, 0.7, (o, u, vv, X) => { o.c = mulc(WBLECH, ((X % 1.2) + 1.2) % 1.2 < 0.5 ? 0.8 : 1.02); o.sp = 0.55; o.sh = 30; }, (o, u, vv) => tw2(o, u, vv + 99, 999, 999), trim);
    for (const [f, pl] of [['y', sy1], ['b', sy0]]) WIN(m, f, pl, sx0 + 2.5, sz1 - 5, 3, 3, { fr: trim, lit: 0.8 });
    for (const [f, pl] of [['x', sx1], ['l', sx0]]) WIN(m, f, pl, sy0 + 1.4, sz1 - 5, 2.6, 3, { fr: trim, lit: 0.6 });
    const zt = boardY(m, sx0 - 4, sx1 + 4, sy1 + 0.8, sz0 + rise + 2, ['FEED'], { bg: sg, rim: P.gelb, fg: lin('#ffe9a8'), glow: 1.8 });
    m.light((sx0 + sx1) / 2, sy1 + 4, zt - 3, 44, lin('#ffd890'), 0.7, 'neon');
    CHAIN(m, [x0, y1 + 5.4, 11], [1, 30.5, 6.5], 1, 0, [P.nGelb, P.warm, P.nGelb]); post(m, 1, 30.5, 6.8, P.anthr, 0.3); CHAIN(m, [dkx1, y1 + 5.4, 11], [28, y1 + 5, 9.2], 0.4, 1, [P.nGelb, P.warm]);
    BENCH(m, 9, 29.6, 'x', HOLZ, 'b'); FLAG(m, 46.8, 30.4, 0, 14, lin('#2e7a3a'), P.gelb); TUB(m, 17, 30.4, 3); }
  if (lv >= 2) LAMP(m, 31.2, 30.8, 8, P.warm, 0.6);
  LIGHTW(m, 'y', y1, 14, 9.9); m.light(14, y1 + 4, 6, 40, P.warm, 0.7, 'lamp'); m.door = [14 / 16, (y1 + 4.6) / 16];
});
// Wandleuchte (Schwanenhals) über dem Tor
function LIGHTW(m, f, pl, a, z) { const ya = f === 'y' || f === 'b', s = f === 'y' || f === 'x' ? 1 : -1, P0 = ya ? [a, pl, z] : [pl, a, z], P1 = ya ? [a, pl + s * 1.6, z + 0.6] : [pl + s * 1.6, a, z + 0.6];
  TUBE(m, P0, P1, 0.18, P.anthr); m.cone(P1[0], P1[1], 0.9, 0.3, P1[2] - 0.6, 0.6, o => { o.c = lin('#2e5a3a'); o.sp = 0.5; }); m.ell(P1[0], P1[1], P1[2] - 0.7, 0.4, 0.4, 0.3, o => { o.c = P.weiss; o.e = E(P.warm, 2); }); }

// =====================================================================================================
// ---------- Süßwaren „HONEYDROP SWEETS & POPCORN“ (2×2): rosa Holzladen mit rosa-weißer Markise, Bonbongläser im Fenster, Zuckersäcke hinten
// ---------- → Popcornwagen, Lutscher-Schild → Zuckerküche mit Schlot und Obergeschoss „& POPCORN“ → Popcorn-Tüte und Neon-Lutscher auf dem Dach, Lichter ----------
// =====================================================================================================
const ROSA = lin('#f2a6bc'), ROSAD = lin('#d67892'), MINZ = lin('#9adcc4'), MINZD = lin('#5aa890'), CANDY = [lin('#e8342c'), lin('#f0c02c'), lin('#3aa85a'), lin('#2c8ad8'), lin('#e870b0'), lin('#f08a2a'), lin('#ffffff'), lin('#8a5ac0')], POPC = lin('#fff2c8');
// Fenster-Inhalt: Regale mit Bonbongläsern (bunte Kugeln, Deckel), unten Lutscher
const inCandy = (o, u, vv) => { const r = vv % 2.6; if (r < 0.45) { o.c = mulc(lin('#e0d0c0'), 0.9); o.e = null; return; } const k = u % 1.7; if (k > 1.3 || r > 2.3) return;
  if (r > 1.9) { o.c = pick(Math.floor(u / 1.7), [ROSAD, MINZD, P.gold, ROSAD]); o.e = E(o.c, 0.3); o.sp = 0.6; return; } o.c = mixc(lin('#e8f0f4'), pick(Math.floor(u * 2.5) + Math.floor(vv * 2.5) * 3, CANDY), 0.75); o.e = E(o.c, 0.55); o.sp = 0.8; };
// Popcorn-Kessel im Fenster (Glaskasten mit Kessel, Popcorn-Haufen)
const inPop = (o, u, vv, w, h) => { const cx = w / 2; if (vv < h * 0.5) { const top = h * 0.5 - Math.abs(u - cx) * 0.35 - 0.4 + Math.sin(u * 5) * 0.25; if (vv < top) { o.c = mixc(POPC, lin('#f0c060'), KORN(u * 3, vv * 3, 3201) * 0.5); o.e = E(lin('#ffd070'), 0.6); return; } }
  if (Math.hypot((u - cx) / 1.3, vv - h * 0.7) < 1.1) { o.c = P.chrom; o.sp = 0.9; o.e = E(P.warm, 0.3); return; } if (Math.abs(u - cx) < 0.2 && vv > h * 0.75) { o.c = P.chrom; return; } };
// Lutscher (Spirale, beidseitig) auf Stiel; z = Mitte der Scheibe
function lolli(m, cx, cy, z, r, c1, c2, stick) { if (stick) TUBE(m, [cx, cy, 0], [cx, cy, z - r], 0.3, P.weiss, 0.3);
  DISCY(m, cx, cy, z, r, 0.7, (o, du, dv, d) => { const a = Math.atan2(dv, du), s = ((d * 1.6 - a / Math.PI) % 2 + 2) % 2; o.c = d > r - 0.4 ? mulc(c1, 0.85) : s < 1 ? c1 : c2; o.sp = 0.8; o.sh = 50; }, mulc(c1, 0.85)); }
// Popcornwagen (Länge entlang X): rote Karre mit Glaskasten, Speichenrädern, gestreiftem Dach
function popcart(m, x, y) { const L = 6, W = 3.4; B(m, x, y, 1.6, x + L, y + W, 4.6, (o, u, vv, w, h, f) => { o.c = (f === 'y' || f === 'b') && vv > 0.8 && vv < 2.2 ? P.gelb : P.rot; o.sp = 0.4; }, mulc(P.rot, 1.08));
  for (const f of 'yb') TCt(m, f, f === 'y' ? y + W : y, x, x + L, 2.1, 'POPCORN', P.rot, 0, 1.4);
  B(m, x + 0.4, y + 0.4, 4.6, x + L - 0.4, y + W - 0.4, 8, (o, u, vv, w, h) => { o.c = vv < 1.6 ? mixc(POPC, lin('#f0c060'), H2(u * 3, vv * 3, 3202) * 0.5) : mixc(GLU, GLO, 0.6); o.sp = 0.9; o.e = vv < 1.6 ? E(lin('#ffd070'), 0.5) : E(P.warm, 0.2); }, mixc(GLU, GLO, 0.5));
  for (const [px, py] of [[x + 0.4, y + 0.4], [x + L - 0.4, y + 0.4], [x + 0.4, y + W - 0.4], [x + L - 0.4, y + W - 0.4]]) TUBE(m, [px, py, 8], [px, py, 9.2], 0.15, P.gold, 0.8);
  B(m, x - 0.3, y - 0.3, 9.2, x + L + 0.3, y + W + 0.3, 9.9, (o, u) => { o.c = Math.floor(u / 1) % 2 ? P.rot : P.weiss; }, (o, u) => { o.c = Math.floor(u / 1) % 2 ? P.rot : P.weiss; });
  for (const wy of [y - 0.3, y + W + 0.3]) wheelY(m, x + 1.6, wy, 1.6, 1.6, P.rot, P.gold); TUBE(m, [x + L, y + 0.6, 1.6], [x + L + 2.4, y + 0.6, 3.6], 0.15, P.gold); TUBE(m, [x + L, y + W - 0.6, 1.6], [x + L + 2.4, y + W - 0.6, 3.6], 0.15, P.gold); }
// Zuckersack (stehend, weiß mit blauem Band)
function zsack(m, x, y, z) { m.ell(x, y, z + 1.2, 1, 0.85, 1.25, (o, t, p, X, Y, Z) => { o.c = mulc(lin('#f4f0e8'), 0.85 + H2(X * 2, Z * 2, 3203) * 0.15); if (Math.abs(Z - z - 1.2) < 0.3) o.c = lin('#2c6cc0'); }); m.ell(x, y, z + 2.5, 0.45, 0.4, 0.3, o => { o.c = lin('#e8e0d0'); }); }
reg('suesswaren', 2, 2, [56, 60, 68, 86], (m, v, lv) => {
  const wc = pick(v, [ROSA, MINZ, lin('#f6d88a'), lin('#c8b0e8')]), ac = pick(v, [MINZD, ROSAD, lin('#d86a8a'), lin('#5aa890')]), trim = P.weiss, aw = pick(v, [lin('#e8508a'), lin('#e8508a'), lin('#d84050'), lin('#e8508a')]);
  const x0 = 3, x1 = 29, y0 = 6, y1 = 18.5, wh = lv >= 3 ? 20 : 14, pz = wh + 6.5, bz0 = 8, bz1 = 13.6;
  const band = (o, u, w, Z) => { if (Z < bz0 || Z > bz1 || u < 1 || u > w - 1) return false; o.c = Z < bz0 + 0.4 || Z > bz1 - 0.4 ? trim : mulc(ac, 0.96 + H2(u, Z, 3209) * 0.05); if (lv >= 4) o.e = E(ac, 0.25); return true; };
  // Boden: Gehweg aus Rauten-Platten vorn, Rasen mit Blumen seitlich, hinten Kies
  G(m, 0.5, 0.5, 31.5, 31.5, (o, u, vv, X, Y) => { if (Y > y1 && Y < 28.5) { gTile(lin('#e8d8d0'), lin('#d0c0c0'), 2, 3204)(o, u, vv, X, Y); return; } if (Y < y0) { gKies(3205)(o, u, vv, X, Y); return; } gLawn(3206)(o, u, vv, X, Y); });
  const wall = (o, u, vv, w, h, f) => { mSiding(wc, 3207, 1.5)(o, u, vv); if (u < 0.6 || u > w - 0.6) o.c = trim; if (vv < 1.2) o.c = mulc(ac, 0.9); if (f === 'y' || f === 'b') band(o, u, w, vv); };
  B(m, x0, y0, 0, x1, y1, wh, wall, 0);
  // Scheinfassade (Western-Front) mit Bogen-Abschluss vorne, dahinter Flachdach
  FLAT(m, x0, y0, x1, y1, wh, 0.8, rKies(P.kies2, 3208), o => { o.c = trim; });
  B(m, x0, y1 - 0.6, wh, x1, y1, pz, (o, u, vv, w, h, f) => { const cx = w / 2, top = h - Math.abs(u - cx) / cx * 2; if (vv > top) { o.skip = true; return; } o.c = (f === 'y') && vv > 0.6 && vv < top - 0.6 && u > 0.6 && u < w - 0.6 ? wc : trim; if (f === 'y') band(o, u, w, vv + wh); }, trim);
  for (const f of 'yb') TC(m, f, f === 'y' ? y1 : y0, x0, x1, bz0 + 0.6, 'SWEETS', lv >= 4 ? lin('#fff4fa') : P.weiss, { bias: 1.5, glow: lv >= 4 ? 1.2 : 0 });
  TCt(m, 'y', y1, x0, x1, wh + 2.4, 'HONEYDROP', aw, lv >= 4 ? 0.8 : 0, 1.5); if (lv >= 3) TCt(m, 'b', y0, x0, x1, bz1 + 0.6, 'HONEYDROP', ac, 0, 1.5);
  m.sign = { X: (x0 + x1) / 2, Y: y1, Z: bz0 + 3, c: 'pink' };
  // Vorderseite: großes Bonbonfenster, Tür mit Glas, kleines Popcornfenster; Markise
  WIN(m, 'y', y1, x0 + 1.4, 1.4, 12, 5, { fr: trim, inner: inCandy, glow: lin('#ffc0d0'), light: 0.6 });
  DOOR(m, 'y', y1, x0 + 14.6, 3.8, 6.8, { col: ac, fr: trim, glass: 2, mat: aw });
  WIN(m, 'y', y1, x0 + 19.6, 1.4, 5.4, 5, { fr: trim, inner: inPop, glow: lin('#ffd070'), light: 0.5 });
  AWN(m, 'y', y1, x0 + 0.6, x1 - 0.6, 7.6, 2.6, 1.4, aw, P.weiss, 1.4);
  // Seiten: Fenster, gemalter Riesen-Lutscher; Rückseite: Lieferluke, Zuckersäcke, Lüftungsrohr
  for (const [f, pl] of [['x', x1], ['l', x0]]) { WIN(m, f, pl, y0 + 1.6, 2.4, 3, 4, { fr: trim, lit: 0.6 }); F(m, f, pl, y1 - 6, y1 - 1, 2, 9.4, (o, u, vv) => { const d = Math.hypot(u - 2.5, vv - 5); if (vv < 2.6 && Math.abs(u - 2.5) < 0.35) { o.c = P.weiss; return; } if (d > 2.4 || vv < 2.6) { o.skip = true; return; } const a = Math.atan2(vv - 5, u - 2.5), s = ((d * 1.4 - a / Math.PI) % 2 + 2) % 2; o.c = s < 1 ? aw : P.weiss; }, 0.3); }
  DOOR(m, 'b', y0, x1 - 8, 3.4, 6.8, { col: ac, fr: trim }); WIN(m, 'b', y0, x0 + 2, 2.6, 4, 3.4, { fr: trim, lit: 0.5 });
  for (let k = 0; k < 3 + (lv >= 2 ? 2 : 0); k++) zsack(m, x0 + 8.4 + (k % 3) * 2.1, 2.2 + (k >= 3 ? 0.4 : 0), k >= 3 ? 2.4 : 0);
  TUBE(m, [x0 + 0.4, y0 - 0.6, 5], [x0 + 0.4, y0 - 0.6, wh + 2.5], 0.45, P.blech, 0.6); CYL(m, x0 + 0.4, y0 - 0.6, 0.8, wh + 2.5, wh + 3, P.blechD, P.blechD); BIN(m, x1 - 2, 2, MINZD);
  if (lv >= 2) {   // Popcornwagen, Lutscher-Schild am Gehweg, Bank, Blumenkübel
    popcart(m, 19, 22.4); lolli(m, 4.4, 26.6, 9, 2.6, aw, P.weiss, true); BENCH(m, 7.6, 27.4, 'x', ac, 'b'); TUB(m, 28.6, 26.6, 5); }
  if (lv >= 3) {   // Obergeschoss mit Erker-Fenstern, „& POPCORN“-Band, Zuckerküche hinten mit Schlot und Dampf
    for (const wx of [x0 + 3, x0 + 11.5, x0 + 20]) WIN(m, 'y', y1, wx, 16.6, 3.4, 3, { fr: trim, lit: 0.7, mx: 1.7 }); for (const wx of [x0 + 3, x0 + 15]) WIN(m, 'b', y0, wx, 16.6, 3.4, 3, { fr: trim, lit: 0.5 });
    for (const [f, pl] of [['x', x1], ['l', x0]]) WIN(m, f, pl, (y0 + y1) / 2 - 1.5, 16.6, 3, 3, { fr: trim, lit: 0.6 });
    TCt(m, 'y', y1, x0, x1, 13.9, '& POPCORN', aw, lv >= 4 ? 0.8 : 0, 1.5);
    CYL(m, x1 - 4, (y0 + y1) / 2, 0.9, wh, wh + 5, P.blech, P.blechD); CYL(m, x1 - 4, (y0 + y1) / 2, 1.3, wh + 5, wh + 5.6, P.blechD, P.blechD); m.steam.push([x1 - 4, (y0 + y1) / 2, wh + 6.4]);
    for (const [px, py] of [[x0 - 0.8, y1 + 0.8], [x1 + 0.8, y1 + 0.8]]) CYL(m, px, py, 0.55, 0, 9, (o, u, vv) => { o.c = ((vv - u * 0.4) % 1.6 + 1.6) % 1.6 < 0.8 ? P.rot : P.weiss; o.sp = 0.6; }, P.weiss); }
  if (lv >= 4) {   // Riesen-Popcorntüte auf dem Dach, Neon-Lutscher, Lichterkette, Sonnenschirm-Tische
    const cx = x0 + 8, cy = (y0 + y1) / 2 - 1, cz = wh + 0.8;
    m.cone(cx, cy, 2.6, 3.4, cz, 7, (o, t) => { o.c = Math.floor(((t % 6.2832) + 6.2832) % 6.2832 / 6.2832 * 10) % 2 ? P.rot : P.weiss; o.sp = 0.4; });
    for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.9 + (k % 3) * 0.9; m.ell(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz + 7.6 + (k % 2) * 0.6, 1.1, 1.1, 0.9, o => { o.c = mixc(POPC, lin('#f0c060'), (k % 4) * 0.12); o.e = E(lin('#ffd070'), 0.4); }); }
    m.light(cx, cy + 4, cz + 6, 34, lin('#ffd070'), 0.5, 'neon');
    const lx = x1 - 7, ly = y1 - 3, lz = wh + 6.5; TUBE(m, [lx, ly, wh], [lx, ly, lz - 3], 0.3, P.weiss, 0.3);
    { const pts = []; for (let k = 0; k <= 26; k++) { const a = k / 26 * Math.PI * 3.4, r = 0.4 + k / 26 * 2.6; pts.push([lx + Math.cos(a) * r, ly, lz + Math.sin(a) * r]); } NEON(m, pts, lin('#ff4f9a'), 0.3, 3); }
    m.light(lx, ly + 3, lz, 36, lin('#ff4f9a'), 0.6, 'neon');
    CHAIN(m, [x0 - 0.8, y1 + 0.8, 8.6], [1.2, 30.5, 6], 1, 0, [P.nPink, P.nGelb, P.nCyan]); CHAIN(m, [x1 + 0.8, y1 + 0.8, 8.6], [30.8, 30.5, 6], 1, 1, [P.nPink, P.nGelb, P.nCyan]); for (const px of [1.2, 30.8]) post(m, px, 30.5, 6.2, P.anthr, 0.3);
    PARASOL(m, 13.6, 25.6, aw, P.weiss, 7.6); TABLE(m, 13.6, 25.6, ac, 'x'); }
  LAMP(m, 30.4, 21, 7.6, P.warm, 0.6); m.light(x0 + 16.5, y1 + 3, 6, 36, P.warm, 0.8, 'lamp'); m.door = [(x0 + 16.5) / 16, (y1 + 1) / 16];
});

// =====================================================================================================
// ---------- Modeladen „SHOULDER PAD PALACE“ (2×2): Pastell-Boutique mit zwei Schaufenstern voller Puppen mit Schulterpolstern; hinten Umkleide-Vorhang
// ---------- → Pastell-Markisen, Kleiderständer am Gehweg → Pilaster, Memphis-Dreiecke, Laufsteg-Podest mit Puppen → Neon „PALACE“, Spots, roter Teppich ----------
// =====================================================================================================
const PASTELL = [lin('#f2a6bc'), lin('#8ad8d0'), lin('#c8a8f0'), lin('#f6d88a'), lin('#9ad0f8'), lin('#ff7a6a')], NEONP = lin('#ff4fb0'), NEONT = lin('#3ae8e0');
// Fenster-Inhalt: Schaufensterpuppen mit breiten Schulterpolstern (Trapez-Silhouette), Kopf, Spotlicht von oben
const inPuppen = sd => (o, u, vv, w, h) => { const n = Math.max(2, Math.round(w / 3.2)), sw = w / n, k = Math.min(n - 1, Math.floor(u / sw)), cx = (k + 0.5) * sw, du = u - cx, c = pick(sd + k * 2, PASTELL);
  if (Math.hypot(du / 0.55, vv - h * 0.83) < 0.6) { o.c = lin('#f0e6dc'); o.e = E(P.warm, 0.5); return; }
  const sh = h * 0.7; if (vv < sh && vv > h * 0.12) { const half = 0.5 + (vv / sh) * 0.95 + (vv > sh - 0.8 ? 0.35 : 0); if (Math.abs(du) < half) { o.c = vv > sh - 0.8 ? mulc(c, 1.15) : c; o.e = E(c, 0.45); if (Math.abs(du) < 0.2 && vv > sh * 0.5) o.c = mulc(c, 0.8); return; } }
  if (vv <= h * 0.12 && Math.abs(du) < 0.25) { o.c = P.chrom; o.e = null; return; } if (vv < 0.6) { o.c = lin('#e8d8e8'); o.e = E(P.warm, 0.25); } };
// Rückfenster: Umkleide mit rotem Vorhang
const inVorhang = (o, u, vv, w, h) => { const cut = h * 0.25 + Math.abs(u - w / 2) * 0.4; if (vv > cut) { o.c = mulc(lin('#c8283c'), 0.8 + 0.25 * Math.sin(u * 3.2)); o.e = E(lin('#ff8a7a'), 0.25); } else if (vv < 0.5) { o.c = lin('#e8c8a0'); } };
// 3D-Puppe auf Ständer mit Schulterpolstern (rundum), Kleid in Farbe c
function puppe(m, x, y, z, c, s) { s = s || 1; TUBE(m, [x, y, z], [x, y, z + 2.6 * s], 0.15, P.chrom, 0.8); CYL(m, x, y, 0.8 * s, z, z + 0.3, P.chrom, P.chrom);
  m.cone(x, y, 1.1 * s, 0.6 * s, z + 2.4 * s, 3 * s, o => { o.c = c; o.sp = 0.3; }); B(m, x - 1.4 * s, y - 0.55 * s, z + 5.2 * s, x + 1.4 * s, y + 0.55 * s, z + 6 * s, o => { o.c = mulc(c, 1.1); o.sp = 0.3; }, mulc(c, 1.15));
  B(m, x - 0.7 * s, y - 0.5 * s, z + 4.6 * s, x + 0.7 * s, y + 0.5 * s, z + 5.4 * s, c, c); m.ell(x, y, z + 6.8 * s, 0.55 * s, 0.55 * s, 0.7 * s, o => { o.c = lin('#f0e6dc'); o.sp = 0.4; }); }
// Kleiderständer (Stange entlang X) mit bunten Teilen
function rack(m, x, y, L, sd) { for (const px of [x, x + L]) { TUBE(m, [px, y, 0], [px, y, 5.6], 0.18, P.chrom, 0.8); TUBE(m, [px, y - 0.8, 0.2], [px, y + 0.8, 0.2], 0.15, P.chrom, 0.8); } TUBE(m, [x, y, 5.6], [x + L, y, 5.6], 0.15, P.chrom, 0.8);
  for (let k = 0; k < Math.floor(L / 0.8); k++) { const cx = x + 0.5 + k * 0.8, c = pick(sd + k, PASTELL); B(m, cx - 0.25, y - 0.9, 2.2 + (k % 2) * 0.5, cx + 0.25, y + 0.9, 5.4, o => { o.c = mulc(c, 0.92); o.sp = 0.2; }, c); } }
reg('modeladen', 2, 2, [60, 62, 68, 82], (m, v, lv) => {
  const wc = pick(v, [lin('#f4dcd0'), lin('#d4ece6'), lin('#e8dcf4'), lin('#f6ead0')]), ac = pick(v, [lin('#3ab8b0'), lin('#e8709a'), lin('#8a6ad8'), lin('#e8709a')]), ac2 = pick(v, [lin('#e8709a'), lin('#3ab8b0'), lin('#f0c040'), lin('#3a8ad8')]), trim = P.weiss;
  const x0 = 2.5, x1 = 29.5, y0 = 6, y1 = 19, wh = 15.5, band = [10.4, 15];
  G(m, 0.5, 0.5, 31.5, 31.5, (o, u, vv, X, Y) => { if (Y > y1 && Y < 27.5) { gTile(lin('#e8e0e8'), lin('#c8c0d0'), 2, 3301)(o, u, vv, X, Y); if (lv >= 4 && Math.abs(X - 16) < 2.2 && Y < 26) { o.c = mulc(lin('#c8283c'), 0.9 + H2(X, Y, 3302) * 0.1); o.sp = 0.05; } return; } if (Y < y0) { gBet(3303, 6)(o, u, vv, X, Y); return; } gLawn(3304)(o, u, vv, X, Y); });
  const wall = (o, u, vv, w, h, f) => { mPutz(wc, 3305, mulc(ac, 0.75))(o, u, vv); if ((f === 'y' || f === 'b') && vv >= band[0] && vv <= band[1] && u > 0.8 && u < w - 0.8) { o.c = mulc(ac, 0.96 + H2(u, vv, 3306) * 0.05); if (vv < band[0] + 0.35 || vv > band[1] - 0.35) o.c = ac2; } if (vv > h - 0.8) o.c = trim; };
  B(m, x0, y0, 0, x1, y1, wh, wall, 0); FLAT(m, x0, y0, x1, y1, wh, 1.2, rKies(P.kies2, 3307), o => { o.c = trim; });
  // Postmoderner Giebel-Aufsatz vorne (Stufen + Dreieck mit Bullauge), hinten schlichter
  B(m, x0, y1 - 0.8, wh, x1, y1, wh + 6.5, (o, u, vv, w, h, f) => { const side = f !== 'y' && f !== 'b', cx = w / 2, du = side ? 99 : Math.abs(u - cx), top = du < 7 ? 6.5 - du * 0.5 : du < 10 ? 2.6 : 1.4; if (vv > top) { o.skip = true; return; }
    if (f !== 'y') { o.c = vv > top - 0.5 || f !== 'b' ? trim : mulc(wc, 0.95); return; } const d = Math.hypot(u - cx, vv - 2.9); o.c = vv > top - 0.5 ? trim : du < 7 && vv > 1 ? (d < 1.4 ? (d < 1 ? mixc(GLU, GLO, 0.6) : trim) : mulc(ac2, 0.95)) : mulc(wc, 0.97); if (d < 1 && du < 7) { o.sp = 0.9; o.e = E(P.warm, 0.5); } }, 0);
  for (const [a0, a1, zt] of [[10, 13.5, 1.4], [7, 10, 2.6]]) for (const sg of [-1, 1]) { const cx = (x0 + x1) / 2, A0 = cx + sg * a0, A1 = cx + sg * a1;   // Abdeckung der Stufen (oben weiß)
    if (zt) TOP(m, Math.min(A0, A1), y1 - 0.8, Math.max(A0, A1), y1, wh + zt, o => { o.c = trim; }); }
  for (const f of 'yb') { const pl = f === 'y' ? y1 : y0; TC(m, f, pl, x0, x1, band[0] + 0.6, 'PALACE', lv >= 4 ? lin('#fff0fa') : trim, { bias: 1.5, glow: lv >= 4 ? 1.2 : 0 }); }
  TCt(m, 'y', y1, x0, x1, band[0] - 2.2, 'SHOULDER PAD', ac, 0, 1.5); TCt(m, 'b', y0, x0, x1, band[0] - 2.2, 'SHOULDER PAD', ac, 0, 1.5);
  m.sign = { X: (x0 + x1) / 2, Y: y1, Z: band[0] + 2.5, c: lv >= 4 ? 'pink' : 'white' };
  // Vorderseite: zwei Schaufenster mit Puppen, Glastür in der Mitte; Obergeschoss-Fenster nur ab Stufe 3 (Laufsteg)
  WIN(m, 'y', y1, x0 + 1.2, 0.8, 10, 7, { fr: trim, inner: inPuppen(v), glow: lin('#ffe0f0'), light: 0.6 });
  WIN(m, 'y', y1, x1 - 11.2, 0.8, 10, 7, { fr: trim, inner: inPuppen(v + 3), glow: lin('#ffe0f0'), light: 0.6 });
  DOOR(m, 'y', y1, x0 + 11.8, 3.4, 7.6, { col: ac, fr: trim, glass: 2, mat: ac2 });
  // Seiten: hohe Fenster mit Puppe, Rückseite: Umkleide-Fenster mit Vorhang, Hintertür, Kartons, Lüfter
  for (const [f, pl] of [['x', x1], ['l', x0]]) { WIN(m, f, pl, y0 + 2, 1.6, 3.6, 6, { fr: trim, inner: inPuppen(v + (f === 'x' ? 5 : 7)), glow: lin('#ffe0f0') }); WIN(m, f, pl, y1 - 5.6, 3, 3, 4, { fr: trim, lit: 0.5 }); }
  WIN(m, 'b', y0, x0 + 3, 2, 6, 5, { fr: trim, inner: inVorhang, glow: lin('#ffb0a0'), lit: 0.6 }); DOOR(m, 'b', y0, x1 - 8.5, 3.4, 7, { col: mulc(ac, 0.8), fr: trim });
  for (let k = 0; k < 3; k++) B(m, x0 + 11 + k * 2.6, 1.6 + (k % 2) * 0.4, (k === 2 ? 2.2 : 0), x0 + 13.4 + k * 2.6 - (k === 2 ? 2.6 : 0), 4 + (k % 2) * 0.4, (k === 2 ? 4.2 : 2.2), (o, u, vv) => { o.c = mulc(lin('#c8a878'), 0.9 + (Math.abs(vv - 1.1) < 0.2 ? -0.2 : 0)); }, (o, u) => { o.c = Math.abs(u - 1.2) < 0.25 ? lin('#a88858') : lin('#d8b888'); });
  B(m, x1 - 4.5, y0 + 2, wh, x1 - 1.5, y0 + 5, wh + 2.2, P.blech, (o, u, vv) => { o.c = Math.hypot(u - 1.5, vv - 1.5) < 1.2 ? DARK : P.blechD; });
  if (lv >= 2) {   // Markisen über den Schaufenstern, Kleiderständer am Gehweg, Aufsteller SALE
    AWN(m, 'y', y1, x0 + 0.8, x0 + 11.6, 8.6, 2.4, 1.3, ac, trim, 1.2); AWN(m, 'y', y1, x1 - 11.6, x1 - 0.8, 8.6, 2.4, 1.3, ac, trim, 1.2);
    rack(m, 3.5, 24.4, 6.4, v); B(m, 25.6, 22.8, 0, 26, 25.4, 4.4, (o, u, vv, w, h, f) => { o.c = ac2; if ((f === 'x' || f === 'l') && vv > 1 && u > 0.3 && u < w - 0.3) o.c = P.weiss; }, ac2); for (const f of 'xl') TCt(m, f, f === 'x' ? 26 : 25.6, 22.8, 25.4, 2.4, 'SALE', ac, 0, 1.3); }
  if (lv >= 3) {   // Pilaster, Memphis-Dreiecke und Kringel auf der Attika, Laufsteg-Podest vorne mit zwei Puppen unter Spots, Fenster oben
    for (const px of [x0 + 0.2, x0 + 11.3, x0 + 15.5, x1 - 0.2]) B(m, px - 0.7, y1, 0, px + 0.7, y1 + 0.8, band[0] - 0.4, (o, u, vv) => { o.c = mulc(ac2, (vv % 2) < 0.3 ? 0.85 : 1); o.sp = 0.3; }, ac2);
    for (let k = 0; k < 5; k++) { const tx = x0 + 2.5 + k * 5.6, c = pick(k + v, PASTELL); F(m, 'y', y1 + 0.2, tx, tx + 3, wh + 1.2, wh + 3.8, (o, u, vv) => { if (Math.abs(u - 1.5) > 1.5 - vv * 0.55) { o.skip = true; return; } o.c = c; }, 0.4);
      F(m, 'b', y0 - 0.2, tx, tx + 3, wh + 1.2, wh + 3.8, (o, u, vv) => { if (Math.abs(u - 1.5) > 1.5 - vv * 0.55) { o.skip = true; return; } o.c = c; }, 0.4); }
    B(m, 9.5, 22.4, 0, 22.5, 25.6, 1, (o, u, vv) => { o.c = mulc(P.weiss, 0.92); }, (o, u) => { o.c = mulc(ac2, (Math.floor(u) % 2) ? 1 : 0.9); o.sp = 0.4; });
    puppe(m, 12, 24, 1, pick(v, PASTELL)); puppe(m, 16, 24, 1, pick(v + 2, PASTELL)); puppe(m, 20, 24, 1, pick(v + 4, PASTELL));
    for (const px of [9.8, 22.2]) { TUBE(m, [px, 22.8, 1], [px, 22.8, 10], 0.18, P.anthr); m.ell(px + (px < 16 ? 0.8 : -0.8), 23.2, 10, 0.6, 0.6, 0.5, o => { o.c = P.anthr; o.e = E(P.warm, 0.4); }); m.light(px, 24, 9, 22, P.warm, 0.5, 'lamp'); } }
  if (lv >= 4) {   // Neon-Schrift PALACE auf dem Dach (Tafel mit Leuchtrand), Neon-Kringel, Spots, Lichterkette, Palme im Kübel
    const sx0 = 5, sx1 = 27, sy = (y0 + y1) / 2 + 1, sz = wh + 4.4; for (const px of [sx0 + 2, sx1 - 2]) TUBE(m, [px, sy - 0.6, wh + 1], [px, sy - 0.6, sz + 0.4], 0.3, P.anthr, 0.3);
    const zt = boardY(m, sx0, sx1, sy, sz, ['PALACE'], { bg: lin('#1a1430'), rim: NEONT, fg: NEONP, glow: 2.4 }); m.light((sx0 + sx1) / 2, sy + 4, zt - 3, 44, NEONP, 0.7, 'neon');
    NEON(m, [[sx0, sy + 0.6, zt + 0.6], [sx1, sy + 0.6, zt + 0.6]], NEONT, 0.25, 2.5);
    { const pts = []; for (let k = 0; k <= 16; k++) pts.push([x1 - 3 + Math.sin(k * 0.8) * 0.9, y1 - 2 + k * 0.05, wh + 1.6 + k * 0.42]); NEON(m, pts, NEONT, 0.3, 3); }
    CHAIN(m, [x0, y1 + 0.5, 9.6], [1.2, 29.6, 6.2], 1, 0, [P.nPink, P.nCyan, P.nGelb]); CHAIN(m, [x1, y1 + 0.5, 9.6], [30.8, 29.6, 6.2], 1, 1, [P.nPink, P.nCyan, P.nGelb]); for (const px of [1.2, 30.8]) post(m, px, 29.6, 6.4, P.anthr, 0.3);
    for (const px of [5.4, 26.6]) { CYL(m, px, 28.4, 1.4, 0, 2, (o, u, vv) => { o.c = mulc(P.weiss, vv > 1.6 ? 1.05 : 0.92); }, o => { o.c = P.erde; }); TUBE(m, [px, 28.4, 2], [px + 0.4, 28.4, 7.4], 0.35, HOLZ);
      for (let k = 0; k < 6; k++) { const a = k * 1.05; TUBE(m, [px + 0.4, 28.4, 7.4], [px + 0.4 + Math.cos(a) * 2.6, 28.4 + Math.sin(a) * 2.6, 6.2], 0.4, lin('#3a8a4a')); } } }
  LAMP(m, x1 + 1, y1 + 3.6, 7.6, P.warm, 0.6); m.light(x0 + 13.5, y1 + 3, 6, 36, P.warm, 0.8, 'lamp'); m.door = [(x0 + 13.5) / 16, (y1 + 1) / 16];
});

// =====================================================================================================
// ---------- Spielwaren „WONDER CRATE TOYS“ (2×2): Holzladen mit bunter Tür, Kreisel und Teddys im Fenster, roter Holzzug auf dem Schild; hinten Kisten mit Holzwolle
// ---------- → Markise, Schaukelpferd und Ballkiste am Gehweg → Burg-Türmchen mit Fahne → Spielzeug-Eisenbahn im Vorgarten, Neon TOYS, Riesen-Kreisel, Lichter ----------
// =====================================================================================================
const HOLZW = lin('#e8cf8a');
// Fenster-Inhalt: Regale mit Kreiseln, Bällen, Bauklötzen; unten ein Teddy
const inToys = (o, u, vv, w, h) => { const r = vv % 3, k = Math.floor(u / 1.6), j = Math.floor(vv / 3); if (r < 0.4) { o.c = HOLZD; o.e = null; return; }
  if (vv < 3 && Math.hypot((u - w * 0.7) / 1.1, vv - 1.6) < 1.2) { o.c = lin('#a8743a'); o.e = E(P.warm, 0.4); if (Math.hypot(u - w * 0.7, vv - 2.4) < 0.25) o.c = P.anthr; return; }
  const cx = k * 1.6 + 0.8, du = u - cx, dv = r - 1.4, typ = (k + j * 2) % 3, c = pick(k * 3 + j * 5, BUNT);
  if (typ === 0 && Math.abs(du) < 0.7 - Math.abs(dv) * 0.6 && Math.abs(dv) < 1) { o.c = Math.abs(dv) < 0.2 ? P.gelb : c; o.e = E(o.c, 0.45); return; }
  if (typ === 1 && Math.hypot(du, dv) < 0.65) { o.c = Math.abs(dv) < 0.15 ? P.weiss : c; o.e = E(o.c, 0.45); return; }
  if (typ === 2 && Math.abs(du) < 0.6 && dv > -0.9 && dv < 0.4) { o.c = (dv > -0.25) ? pick(k + 3, BUNT) : c; o.e = E(o.c, 0.45); } };
// bunter Kreisel (rundum), Größe s
function kreisel(m, x, y, z, s, c1, c2) { m.cone(x, y, 0.15 * s, 1.6 * s, z, 1.4 * s, (o, t, fr) => { o.c = Math.floor(((t % 6.2832) + 6.2832) % 6.2832 / 6.2832 * 8) % 2 ? c1 : c2; o.sp = 0.6; o.sh = 40; });
  m.cone(x, y, 1.6 * s, 0.2 * s, z + 1.4 * s, 1 * s, (o, t) => { o.c = Math.floor(((t % 6.2832) + 6.2832) % 6.2832 / 6.2832 * 8) % 2 ? c2 : P.gelb; o.sp = 0.6; o.sh = 40; }); TUBE(m, [x, y, z + 2.2 * s], [x, y, z + 3.2 * s], 0.18 * s, HOLZD); }
// Schaukelpferd (Kufen entlang X)
function schaukelpferd(m, x, y, c) { for (const dy of [-0.8, 0.8]) { const pts = []; for (let k = 0; k <= 8; k++) { const a = (k / 8 - 0.5) * 1.4; pts.push([x + Math.sin(a) * 3.2, y + dy, 3.4 - Math.cos(a) * 3.2 + 0.4]); } m.poly(pts, 0.22, o => { o.c = P.rot; o.sp = 0.4; }); }
  for (const [dx, dy] of [[-1.2, -0.7], [1.2, -0.7], [-1.2, 0.7], [1.2, 0.7]]) TUBE(m, [x + dx * 0.8, y + dy, 0.7], [x + dx, y + dy * 0.5, 2.6], 0.2, HOLZD);
  m.ell(x, y, 3.1, 1.8, 0.8, 0.8, o => { o.c = c; o.sp = 0.2; }); TUBE(m, [x + 1.4, y, 3.2], [x + 2.1, y, 4.8], 0.5, c); m.ell(x + 2.5, y, 5, 0.9, 0.45, 0.5, o => { o.c = c; }); B(m, x + 1.2, y - 0.15, 3.6, x + 2.2, y + 0.15, 5.4, P.anthr, P.anthr);
  TUBE(m, [x - 1.6, y, 3.4], [x - 2.4, y, 2.2], 0.25, P.anthr); B(m, x - 0.6, y - 0.85, 3.7, x + 0.5, y + 0.85, 4, P.rot, P.rot); }
// Holzkiste mit Holzwolle (offen oben); toys: bunte Bälle obenauf
function crateW(m, x, y, z, w, d, h, balls) { B(m, x, y, z, x + w, y + d, z + h, (o, u, vv, ww, hh) => { o.c = mulc(HOLZ, (vv % 1.2) < 0.3 ? 0.72 : 0.95 + H2(u, vv, 3401) * 0.08); if (u < 0.35 || u > ww - 0.35) o.c = mulc(HOLZ, 0.78); }, (o, u, vv) => { const e = u < 0.4 || vv < 0.4 || u > w - 0.4 || vv > d - 0.4; o.c = e ? mulc(HOLZ, 1.05) : mulc(HOLZW, 0.8 + H2(u * 3, vv * 3, 3402) * 0.35); });
  if (balls) for (let k = 0; k < balls; k++) m.ell(x + 0.9 + (k % 3) * 1.2, y + 0.9 + Math.floor(k / 3) * 1.2, z + h + 0.3, 0.55, 0.55, 0.55, o => { o.c = pick(k + 2, BUNT); o.sp = 0.7; o.sh = 40; }); }
// kleiner Holzzug (Länge entlang X): Lok rot + 2 Wagen, Räder rundum; z = Unterkante
function holzzug(m, x, y, z, s, n) { const W = 1.6 * s, wcol = [lin('#2c6cc0'), lin('#f0c02c'), lin('#3a9a4a')];
  B(m, x, y, z + 0.6 * s, x + 3.2 * s, y + W, z + 2 * s, P.rot, mulc(P.rot, 1.1)); B(m, x + 2.2 * s, y, z + 2 * s, x + 3.4 * s, y + W, z + 3.2 * s, P.rot, P.gelb); CYL(m, x + 0.8 * s, y + W / 2, 0.35 * s, z + 2 * s, z + 3 * s, P.anthr, P.anthr);
  for (const wx of [0.6, 2.6]) for (const wy of [y - 0.15, y + W + 0.15]) wheelY(m, x + wx * s, wy, z + 0.55 * s, 0.55 * s, P.anthr, P.gelb);
  for (let k = 1; k <= (n || 2); k++) { const wx = x - k * 2.6 * s, c = wcol[(k - 1) % 3]; B(m, wx, y + 0.1, z + 0.6 * s, wx + 2.2 * s, y + W - 0.1, z + 1.7 * s, c, mulc(c, 1.1)); B(m, wx + 0.4 * s, y + 0.4, z + 1.7 * s, wx + 1.4 * s, y + W - 0.4, z + 2.5 * s, pick(k + 4, BUNT), pick(k + 5, BUNT));
    for (const wx2 of [0.5, 1.7]) for (const wy of [y - 0.1, y + W + 0.1]) wheelY(m, wx + wx2 * s, wy, z + 0.5 * s, 0.5 * s, P.anthr, P.gelb); TUBE(m, [wx + 2.2 * s, y + W / 2, z + 0.9 * s], [wx + 2.6 * s, y + W / 2, z + 0.9 * s], 0.15, P.anthr); } }
reg('spielladen', 2, 2, [58, 60, 84, 92], (m, v, lv) => {
  const wc = pick(v, [lin('#f2e6c8'), lin('#e8eef6'), lin('#f6e0d0'), lin('#e6f0dc')]), ac = pick(v, [lin('#2c6cc0'), lin('#d8342c'), lin('#3a9a4a'), lin('#8a5ac0')]), roofC = pick(v, [P.zRot, P.zGruen, P.zGrau, P.zBraun]), roof2 = pick(v, [P.zRot2, P.zGruen2, P.zGrau2, P.zBraun2]), roof3 = pick(v, [P.zRot3, P.zGruen3, P.zGrau3, P.zBraun3]), trim = P.weiss;
  const x0 = 3, x1 = 29, y0 = 6, y1 = 18.5, wh = 12;
  G(m, 0.5, 0.5, 31.5, 31.5, (o, u, vv, X, Y) => { if (Y > y1 && Y < 24) { gTile(lin('#d8c8a8'), lin('#c8b898'), 2, 3403)(o, u, vv, X, Y); return; } if (Y < y0) { gKies(3404)(o, u, vv, X, Y); return; } gLawn(3405)(o, u, vv, X, Y);
    if (lv >= 4 && Y > 24.2 && Y < 30.6 && X > 2 && X < 30) { const ex = (X - 16) / 12.6, ey = (Y - 27.4) / 2.6, d = Math.hypot(ex, ey); if (Math.abs(d - 1) < 0.1) { o.c = (Math.floor((X + Y) * 1.2) % 2) ? HOLZD : P.anthr; o.sp = 0.3; } } });
  const wall = (o, u, vv, w, h, f) => { mSiding(wc, 3406, 1.6)(o, u, vv); if (u < 0.6 || u > w - 0.6) o.c = mulc(ac, 0.95); if (vv < 1.2) o.c = mulc(ac, 0.8); };
  B(m, x0, y0, 0, x1, y1, wh, wall, 0);
  GABLE(m, x0, y0, x1, y1, wh, 5.5, 0.9, (o, u, vv, X, Y) => K.slate(o, u, vv, X, Y, 3407 + v, roofC, roof2, roof3, -1), (o, u, vv) => wall(o, u, vv + 99, 999, 999), trim);
  // Vorderseite: Schaufenster (Spielzeug), bunte Tür (jede Füllung anders), Schild mit Holzzug obenauf
  WIN(m, 'y', y1, x0 + 1.4, 1.4, 13, 6.6, { fr: trim, inner: inToys, glow: lin('#ffe0b0'), light: 0.6, sill: ac });
  { const dx0 = x0 + 16.6, dw = 4; F(m, 'y', y1, dx0 - 0.5, dx0 + dw + 0.5, 0, 8.2, (o, u, vv, w, h) => { if (u < 0.5 || u > w - 0.5 || vv > h - 0.5) { o.c = trim; return; } const q = Math.floor((u - 0.5) / (dw / 2)) + Math.floor(vv / 2.6) * 2; o.c = pick(q + v, BUNT); if ((u - 0.5) % (dw / 2) < 0.3 || vv % 2.6 < 0.3) o.c = mulc(trim, 0.9);
      if (vv > 5.4 && vv < 7.4 && u > 1 && u < w - 1) { o.c = mixc(GLU, GLO, 0.6); o.sp = 0.9; o.e = E(P.warm, 0.7); } if (Math.hypot(u - w + 1, vv - 3.8) < 0.35) o.c = P.gold; }, 0.3);
    TOP(m, dx0 - 0.6, y1, dx0 + dw + 0.6, y1 + 1.4, 0.4, o => { o.c = pick(v + 2, BUNT); }, 1); }
  WIN(m, 'y', y1, x1 - 3.6, 3.4, 2.4, 3.6, { fr: trim, lit: 0.6 });
  const sz = wh - 0.2, zt = boardY(m, x0 + 2, x1 - 5, y1 + 0.6, sz, ['TOYS'], { bg: ac, rim: P.gelb, fg: P.weiss, glow: lv >= 4 ? 1.6 : 0, one: 'y' });
  TCt(m, 'y', y1 + 1.1, x0 + 2, x1 - 5, sz - 2.2, 'WONDER CRATE', ac, 0, 1.5); holzzug(m, 17, y1 + 0.1, zt, 1.2, 2);
  boardY(m, x0 + 3, x1 - 3, y0 - 0.6, sz - 4, ['TOYS'], { bg: ac, rim: P.gelb, fg: P.weiss, one: 'b' }); TCt(m, 'b', y0, x0, x1, sz + 3.2, 'WONDER CRATE', ac, 0, 1.5);
  m.sign = { X: (x0 + x1) / 2, Y: y1 + 0.6, Z: sz + 4, c: 'white' };
  // Seiten: Rundfenster im Giebel, gemalte ABC-Klötze; Rückseite: Lieferluke, Kisten mit Holzwolle
  for (const [f, pl] of [['x', x1], ['l', x0]]) { F(m, f, pl, (y0 + y1) / 2 - 1.6, (y0 + y1) / 2 + 1.6, wh + 0.6, wh + 3.8, (o, u, vv) => { const d = Math.hypot(u - 1.6, vv - 1.6); if (d > 1.6) { o.skip = true; return; } o.c = d > 1.2 ? trim : mixc(GLU, GLO, vv / 3.2); o.e = d > 1.2 ? null : E(P.warm, 0.6); o.sp = 0.8; }, 0.3);
    WIN(m, f, pl, y0 + 1.6, 2.6, 3, 4, { fr: trim, lit: 0.6 });
    const ABC = ['A', 'B', 'C']; ABC.forEach((ch, i) => { const a0 = y1 - 8.6 + i * 2.6, z0 = 2 + (i === 1 ? 2.6 : 0), c = pick(i * 2 + 1, BUNT);
      F(m, f, pl, a0, a0 + 2.4, z0, z0 + 2.4, (o) => { o.c = c; }, 0.25); T(m, f, f === 'x' ? pl + 0.25 : pl - 0.25, a0 + 0.7 - (f === 'l' ? 0 : 0), z0 + 0.6, ch, P.weiss, { bias: 1.4 }); }); }
  F(m, 'b', y0, x1 - 10, x1 - 4, 0, 6, (o, u, vv, w, h) => { const e = u < 0.5 || u > w - 0.5 || vv > h - 0.5; o.c = e ? trim : mulc(ac, (u % 1.5) < 0.3 ? 0.8 : 0.95); }, 0.25); WIN(m, 'b', y0, x0 + 3, 2.6, 4, 4, { fr: trim, lit: 0.5 });
  crateW(m, x0 + 1, 1.2, 0, 3.4, 2.8, 2.2, 0); crateW(m, x0 + 5, 1.4, 0, 3.4, 2.8, 2.2, 0); crateW(m, x0 + 2.8, 1.6, 2.2, 3.4, 2.6, 2, 0); if (lv >= 2) crateW(m, x0 + 9, 1.2, 0, 3.4, 2.8, 2.2, 0);
  if (lv >= 2) {   // gestreifte Markise, Schaukelpferd, Ballkiste, Kreisel am Gehweg
    AWN(m, 'y', y1, x0 + 0.8, x0 + 15.2, 8.6, 2.4, 1.3, pick(v, [P.rot, lin('#2c6cc0'), P.rot, lin('#3a9a4a')]), P.gelb, 1.4);
    schaukelpferd(m, 6, 21.6, pick(v, [lin('#f2efe6'), lin('#c8946a'), lin('#f2efe6'), lin('#e8c880')])); crateW(m, 24.4, 20, 0, 3.6, 3.2, 2, 6); kreisel(m, 11.5, 22, 0, 1, P.rot, P.weiss); }
  if (lv >= 3) {   // Burg-Türmchen an der rechten vorderen Ecke mit Kegeldach und Fahne, Teddy auf dem Fensterbrett
    const tx = x1 - 0.6, ty = y1 - 0.6, tr = 3.4, th = wh + 7;
    CYL(m, tx, ty, tr, 0, th, (o, u, vv) => { o.c = mulc(wc, 0.95 + ((Math.floor(vv / 1.6) % 2) ? 0.05 : 0)); if (vv < 1.2) o.c = mulc(ac, 0.8); if (vv > th - 1) o.c = trim; }, trim);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832; B(m, tx + Math.cos(a) * tr - 0.5, ty + Math.sin(a) * tr - 0.5, th, tx + Math.cos(a) * tr + 0.5, ty + Math.sin(a) * tr + 0.5, th + (k % 2 ? 1.2 : 0.4), trim, trim); }
    m.cone(tx, ty, tr + 0.6, 0.2, th + 1.2, 7, (o, t, fr) => { o.c = Math.floor(((t % 6.2832) + 6.2832) % 6.2832 / 6.2832 * 8) % 2 ? roofC : pick(v, [P.gelb, P.weiss, P.gelb, P.weiss]); o.sp = 0.3; });
    TUBE(m, [tx, ty, th + 8], [tx, ty, th + 11.6], 0.15, P.anthr); for (const f of 'yb') BMP(m, f, ty, tx + 0.2, th + 10, { n: ['XXX', 'XX ', 'X  '], h: ['XXXXX ', 'XXXX  ', 'XXX   ', 'XX    ', 'X     '] }, { X: pick(v, BUNT) }, 0.3);
    for (const [f, a] of [['y', tx - 1], ['x', ty - 1]]) { const pl = f === 'y' ? ty + tr - 0.1 : tx + tr - 0.1; WIN(m, f, pl, a, wh + 1.6, 2, 3.4, { fr: trim, lit: 0.8 }); }
    for (const [f, a] of [['b', tx - 1], ['l', ty - 1]]) { const pl = f === 'b' ? ty - tr + 0.1 : tx - tr + 0.1; WIN(m, f, pl, a, wh + 1.6, 2, 3.4, { fr: trim, lit: 0.6 }); }
    kreisel(m, 26.6, 26, 0, 1.4, pick(v + 1, BUNT), P.weiss); }
  if (lv >= 4) {   // Spielzeug-Eisenbahn auf ovaler Bahn im Vorgarten, Riesen-Kreisel auf dem First (Neon), Neon TOYS, Lichterkette
    holzzug(m, 21, 28.3, 0.3, 1.6, 3); kreisel(m, x0 + 7, (y0 + y1) / 2, wh + 5.6, 1.8, P.rot, lin('#2c6cc0'));
    NEON(m, [[x0 + 2, y1 + 1.2, sz + 0.2], [x1 - 5, y1 + 1.2, sz + 0.2]], P.nGelb, 0.25, 2.4); m.light(16, y1 + 4, sz + 3, 40, lin('#ffe8a0'), 0.7, 'neon');
    CHAIN(m, [x0, y1 + 0.5, 9.6], [1.2, 30.6, 6], 1, 0, [P.nGelb, P.nPink, P.nCyan, P.nGruen]); CHAIN(m, [x0 + 14, y1 + 0.5, 11], [x1 - 3, y1 + 0.5, 11], 0.8, 1); post(m, 1.2, 30.6, 6.2, P.anthr, 0.3);
    BENCH(m, 26, 30.4, 'x', ac, 'b'); }
  LAMP(m, 1.6, 21, 7.6, P.warm, 0.6); m.light(x0 + 18.6, y1 + 3, 6, 36, P.warm, 0.8, 'lamp'); m.door = [(x0 + 18.6) / 16, (y1 + 1) / 16];
});

})();
