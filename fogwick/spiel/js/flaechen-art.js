// Fogwick 1985 – Flächen-Grafik (Etappe E2): alle Auto-Inhalt-Teile für Park, Feld, Weide, Forst, Marktplatz (+ Beet).
// Stil wie world-art.js (3D-Punktwolke → Iso-Pixel), Bau-Werkzeug window.WART.K2 wie art-k2.js / art-neu.js. world-art.js bleibt unverändert.
// Maßstab: Figuren 54 % (Erwachsene ~11 Punkte hoch, Tür ~9) → Bank-Sitz 2, Lehne 4,4 · Zaun 4,6 · Park-Laterne 18 · Marktstand 10–12 · Pavillon 17.
//
// Kennungen (alle über WART.model / WART.modelK(id, v, rot, 1|2), 4 Drehungen, Tag/Nacht über Leuchtfarben + m.light):
//   Viertel fl_q_bank, fl_q_beet, fl_q_laterne (mittig, für das Unterraster kleiner Parks; Bäume: fl_baum ohne Versatz)
//   Park    fl_baum (v 0–3: Linde, Zierkirsche, Ahorn, Birke) · fl_busch (v 0–3) · fl_beet (v 0–3 Farben) · fl_bank (v 0–3, Namensschild)
//           fl_baum v: Bit 0–1 Art, 2–3 Versatz, 4–5 Jahreszeit, Bit 6 (64) = kleine Form (Parkrand, kleine Parks; teil(…, { klein: 1 }) oder t.klein)
//           fl_laterne (v Bit0 Blumenring, Bit1 Strauch, Bit2 Markt-Ampel) · fl_pavillon · fl_brunnen (v 0 Park, 1 Markt) · fl_teich (1×1) · fl_teich2 (2×2)
//           fl_spielecke (2×2) · fl_musikpavillon (2×2) · fl_tor (Kante) · fl_zaun (Kante, v 0–3)
//   Feld    fl_acker (v = Furche | Kultur << 1 | Wuchs << 4 | kahl 128 | Schnee 256 | Muster 512; Kultur 0 Weizen, 1 Kartoffel, 2 Kohl, 3 Sonnenblume, 4 Karotte, 5 Kürbis; Wuchs 0–5)
//           fl_vogelscheuche · fl_wasserfass · fl_heuballen (Hof-Ecke je Jahreszeit: v = Variante | Jahreszeit << 2) · fl_leiterwagen (Stufe 4)
//   Weide   fl_kuh, fl_schaf (v = Art | Versatz << 2 | Jungtier 16 | Glocke 32 | mittig am Zaun 64) · fl_traenke · fl_heuraufe · fl_milchkannen · fl_unterstand (2×2) · fl_zaun v + 4 = Gatter
//   Forst   fl_laubbaum, fl_kiefer (v 0–3 Größen) · fl_pilze · fl_farn · fl_stumpf · fl_totholz · fl_reh (v 0–3) · fl_futterkrippe · fl_rastplatz · fl_holzstapel · fl_hochsitz · fl_foersterhuette (2×2)
//   Markt   fl_marktstand (v = Art 0–5 Obst, Blumen, Brot, Käse, Stoffe, Honig | (Stufe − 1) << 3 | zugeklappt 32 | Marktleute 64) · fl_marktdeko (v 0–4) · fl_musikecke (v 1 = es wird gespielt)
//           fl_brunnen2 (2×2) · fl_bank, fl_laterne wie Park
//   Beet    fl_blumen (v 0–3)
//   Boden als Kachel (Symbole/Vorschau): fl_b_rasen, fl_b_weide, fl_b_waldboden, fl_b_pflaster, fl_b_beet (v 0–3) · fl_b_weg, fl_b_waldweg (v = Maske 0–15)
//
// Schnittstelle window.FLART:
//   teil(t, typ, wx, wy, o)   Teil aus FLAECHE.inhalt()/ansicht() (gross oder teile) → { id, v, rot, tx, ty }; Sprite an Kachel (tx, ty) zeichnen (bei Viertel-Feld-Teilen t.q gebrochen: ux/2 − 0,25).
//                      wx, wy = Weltfeld vor dem Drehen (bei t.q: ux, uy) für feste Varianten; o.klein = kleine Baumform
//   kante(k)           Kante (zaun, tor) → { id, v, rot }
//   bodenPlan(plan)    Map 'x,y' → Boden-Zelle { x, y, k, mask, dir, v, rand, platz } – auch für die Felder unter großen Teilen
//   boden(X, Y, sx, sy, zelle)   Boden-Farbe in Weltpunkten (wie WART.ground: { c, h, sp, sh, wet, kind }); null = dort normales Gelände lassen (weicher Rand)
//   ackerTeil(zelle)   Acker-Feld als Sprite (Pflanzen mit Höhe) → { id, v, rot }
//   jz                 Jahreszeit 0 Frühling, 1 Sommer, 2 Herbst, 3 Winter (setzt render.js) · ph = fester Monat 0–11 ab März (nur Vorschau, sonst null = Spielkalender) · phase() liefert ihn
//   Markttage          MARKTTAGE [1, 3, 5] = Di, Do, Sa von MARKT_VON 7 bis MARKT_BIS 16 Uhr · marktOffen(id) · markt = 1/0 erzwingt offen/zu (Vorschau), null = Spielkalender
//   Uhr                Monatswechsel (Feld wächst) und Markt auf/zu zeichnen die Fläche über VIEW.flNeu(box) neu (verteilt, Haken in render.js), sonst VIEW.changed('fl', box)
(() => {
'use strict';
const K = window.WART && WART.K2; if (!K) { console.warn('flaechen-art: WART.K2 fehlt'); return; }
const { def: def0, P, C, E, lin, mulc, mixc, hash, fbm, pick, mFlat, gnd, stoneBlocks, planks, slate, Q, windowY, doorY } = K;
const REC = { fl_foersterhuette: 1, fl_unterstand: 1, fl_hochsitz: 1 }, def = (id, fw, fh, top, fn) => def0(id, fw, fh, top, (m, v) => { if (m.rec && !REC[id]) return; fn(m, v); });   // organische Teile ohne Rückwand-Füller (sonst Balken unter Baumkronen)
const clamp = WART.clamp, vnoise = WART.vnoise, ROT = [0, 3, 2, 1], TAU = Math.PI * 2;
const IRON = lin('#2e3238'), IRON2 = lin('#464b54'), BRASS = lin('#c8a046'), CREAM = lin('#efe3c4'), WASSER = lin('#3f8fa6'), WASSER2 = lin('#2a6a8c'), GISCHT = lin('#c8ecf4');
const SOIL = lin('#5a4028'), SOIL2 = lin('#70533a'), SNOW = lin('#eef2f6'), WHEAT = lin('#e0b848'), WHEAT2 = lin('#c89a34'), HOLZ = lin('#9a7448'), HOLZD = lin('#6e5234'), HOLZG = lin('#8c8478');
const RASEN_D = lin('#55a034'), RASEN_H = lin('#66b83e');
const BLUETE = [P.rot, P.gelb, P.weiss, P.rosa, P.flieder, P.koralle, P.orange, lin('#5a78d0')];

// ---------- kleine Bau-Helfer ----------
// Kasten mit allen vier Seiten (in gedrehten Ansichten sieht man die Rückseiten)
function B(m, x0, y0, z0, x1, y1, z1, side, top) { m.box(x0, y0, z0, x1, y1, z1, side, top || side);
  if (m.rot && !m.rec && m.K > 2) { m.wand('b', y0, x0, x1, z0, z1, (o, u, v, X, Y, Z) => side(o, u, v, X, Y, Z, 'y')); m.wand('l', x0, y0, y1, z0, z1, (o, u, v, X, Y, Z) => side(o, u, v, X, Y, Z, 'x')); return; }   // FEIN
  if (m.rot && !m.rec) { m.ex = (m.ex || 0) + 1;
    for (let X = x0; X <= x1 + 1e-6; X += m.h5) for (let Z = z0; Z <= z1 + 1e-6; Z += m.h5) { const o = m.reset(); side(o, x1 - X, Z - z0, X, y0, Z, 'y'); m.put(X, y0, Z, 0, -1, 0); }
    for (let Y = y0; Y <= y1 + 1e-6; Y += m.h5) for (let Z = z0; Z <= z1 + 1e-6; Z += m.h5) { const o = m.reset(); side(o, Y - y0, Z - z0, x0, Y, Z, 'x'); m.put(x0, Y, Z, -1, 0, 0); } m.ex--; } }
const holz = (c, s, hor) => (o, u, v) => { planks(o, u, v, s, hor); o.c = mulc(mixc(o.c, c, 0.75), 1.05); };
const lack = (c, k) => o => { o.c = c; o.sp = k == null ? 0.35 : k; o.sh = 26; };
const laubM = (c1, c2, c3, s) => (o, t, p, X, Y, Z) => { if (K.hd.fein()) { K.hd.laub(o, X, Y, Z, s, c1, c2, c3, 0.45, 0.84); if (p < 1.2) o.c = mulc(o.c, 1.08); return; } const n = hash(Math.floor(X * 2), Math.floor(Y * 2 + Z * 2), s), n2 = hash(Math.floor(Z * 2), Math.floor(X * 2 + Y), s + 1);
  o.c = mulc(n > 0.84 ? c3 : n > 0.45 ? c2 : c1, 0.72 + n2 * 0.34 + clamp(p < 1.2 ? 0.14 : 0, 0, 1)); o.sp = 0.06; o.dn = [(n - 0.5) * 0.9, (n2 - 0.5) * 0.9, 0]; };
function blume(m, x, y, z, c, r) { r = r || 0.6; m.ell(x, y, z, r, r, r * 0.9, (o, t, p) => { o.c = p < 1.25 ? c : P.laub; o.sp = 0.12; }); }
function tuff(m, x, y, s, n) { for (let k = 0; k < (n || 4); k++) { const a = k * 2.4 + s, r = 0.5 + (k % 3) * 0.45; blume(m, x + Math.cos(a) * r, y + Math.sin(a) * r, 1 + (k % 2) * 0.4, pick(s + k, BLUETE), 0.55); } }
function stamm(m, x, y, h, r, birke) { kegel(m, x, y, r * 1.9, r, 0, 2.2, o => { o.c = mulc(birke ? lin('#cfcabb') : C.bark, 0.85); });
  m.tube([x, y, 1.5], [x, y, h], r, (o, t, k) => { const n = hash(Math.floor(t * 3), Math.floor(k * h * 1.3), 131); o.c = birke ? (n < 0.2 ? lin('#3a342c') : mulc(lin('#e8e4d6'), 0.85 + n * 0.2)) : mulc(lin('#5a4230'), 0.8 + n * 0.45); }); }
function krone(m, x, y, z, s, bl, mat) { for (const [dx, dy, dz, r] of bl) m.ell(x + dx * s, y + dy * s, z + dz * s, r * s, r * s, r * s * 0.88, mat); }
function strauch(m, x, y, r, c, s) { for (const [dx, dy, dz, k] of [[0, 0, 0.85, 1], [-0.75, 0.4, 0.6, 0.72], [0.75, -0.3, 0.65, 0.78], [0.15, 0.75, 0.5, 0.66]]) m.ell(x + dx * r, y + dy * r, dz * r + 0.1, r * k, r * k, r * k * 0.86, laubM(c[0], c[1], c[2], s)); }
// Kegel/Kegelstumpf, dicht entlang der Mantellinie abgetastet (auch flache Dächer bleiben in HD geschlossen)
function kegel(m, cx, cy, r0, r1, z0, h, mat) { const L = Math.hypot(r0 - r1, h), sf = m.K > 2 ? 0.2 : 0.4, n = Math.ceil(L / sf), sl = (r0 - r1) / h; if (m.K > 2) m.hsOn();
  for (let i = 0; i <= n; i++) { const k = i / n, r = r0 + (r1 - r0) * k, nt = Math.ceil(TAU * Math.max(r, 0.3) / sf) + 4; for (let b = 0; b < nt; b++) { const t = b / nt * TAU, c = Math.cos(t), s = Math.sin(t), o = m.reset(); mat(o, t, k, cx + c * r, cy + s * r, z0 + h * k); m.put(cx + c * r, cy + s * r, z0 + h * k, c, s, sl); } } if (m.K > 2) m.hsOff(); }
// liegende Walze entlang X (Stämme, Heuballen): Mantel + beide Stirnflächen
function walze(m, x0, x1, cy, cz, r, side, end) { const na = Math.ceil(TAU * r / (m.K > 2 ? 0.2 : 0.4)) + 4;
  for (let X = x0; X <= x1 + 1e-6; X += m.h5) for (let j = 0; j < na; j++) { const a = j / na * TAU, c = Math.cos(a), s = Math.sin(a); const o = m.reset(); side(o, a, X - x0, X, cy + c * r, cz + s * r); m.put(X, cy + c * r, cz + s * r, 0, c, s); }
  for (const [X, nx] of [[x1, 1], [x0, -1]]) for (let dy = -r; dy <= r; dy += m.h5) for (let dz = -r; dz <= r; dz += m.h5) { const d = Math.hypot(dy, dz); if (d > r) continue; const o = m.reset(); end(o, d, Math.atan2(dz, dy)); o.bias = 0.1; m.put(X, cy + dy, cz + dz, nx, 0, 0); } }
// geneigte Fläche (Pultdach, Markise): Höhe läuft von zA bei y0 nach zB bei y1
function schraeg(m, x0, y0, x1, y1, zA, zB, mat) { const sl = (zB - zA) / (y1 - y0), sf = m.K > 2 ? 0.2 : 0.4, st = sf / Math.hypot(1, sl);
  for (let t = 0; t <= 1 + 1e-6; t += st / (y1 - y0)) for (let X = x0; X <= x1 + 1e-6; X += sf) { const Y = y0 + (y1 - y0) * t, o = m.reset(); mat(o, X - x0, t, X, Y); m.put(X, Y, zA + (zB - zA) * t, 0, -sl, 1); } }
// Punktbild auf einer ±Y-Fläche (Schild-Schrift), Rückseite gespiegelt lesbar
const F35 = { P: ['##.', '#.#', '##.', '#..', '#..'], A: ['.#.', '#.#', '###', '#.#', '#.#'], R: ['##.', '#.#', '##.', '#.#', '#.#'], K: ['#.#', '#.#', '##.', '#.#', '#.#'] };
function schrift(m, y, x0, z0, txt, sc, col, back) { const rows = ['', '', '', '', '']; for (const ch of txt) for (let i = 0; i < 5; i++) rows[i] += F35[ch][i] + '.'; const W = rows[0].length - 1;
  for (let u = 0; u < W * sc - 1e-6; u += 0.25) for (let v = 0; v < 5 * sc - 1e-6; v += 0.25) { const ci = Math.floor(u / sc), ri = 4 - Math.floor(v / sc); if (rows[ri][back ? W - 1 - ci : ci] !== '#') continue; const o = m.reset(); o.c = col; o.sp = 0.7; o.sh = 40; o.bias = 0.5; o.fine = true; o.e = E(col, 0.12); m.put(x0 + u, y, z0 + v, 0, back ? -1 : 1, 0); } }

// ====================== Boden (weltfest, nahtlos; gleiche Funktion für normal und HD) ======================
const G = { c: null, h: 0, sp: 0.05, sh: 8, wet: 0, kind: 1 };
function randD(z, u, v) { const r = z.rand | 0; if (!r) return 99; const a = [16 - v, 16 - u, v, u]; let d = 99;
  for (let k = 0; k < 4; k++) if (r & (1 << k)) d = Math.min(d, a[k]);
  const R = 2.6; for (let k = 0; k < 4; k++) { const k2 = (k + 1) & 3; if ((r & (1 << k)) && (r & (1 << k2)) && a[k] < R && a[k2] < R) d = Math.min(d, R - Math.hypot(R - a[k], R - a[k2])); }
  return d; }
function fleck(X, Y, cell, dens, s) { const fx = Math.floor(X / cell), fy = Math.floor(Y / cell), h = hash(fx, fy, s); if (h >= dens) return -1;
  const cx = (fx + 0.3 + hash(fx, fy, s + 1) * 0.4) * cell, cy = (fy + 0.3 + hash(fx, fy, s + 2) * 0.4) * cell; fleck.h = h / dens; return Math.hypot(X - cx, Y - cy); }
function gRasen(X, Y, u, v, z, d) {
  if (d < 0.12) return null;
  const n = hash(Math.floor(X * 4), Math.floor(Y * 4), 3102), st = Math.floor((X + Y) / 4) & 1, vv = z.v | 0;
  let c = mulc(st ? RASEN_H : RASEN_D, 0.93 + n * 0.14); G.h = 0;   // gemähte Streifen wie beim alten Park, flach (kein Wiesen-Relief)
  if (n > 0.95) c = mixc(c, lin('#8fd04a'), 0.45);
  if (d < 0.75) { G.c = mulc(lin('#3f7a2c'), 0.9 + n * 0.14); return G; }   // gestochene Rasenkante
  if ((z.lv | 0) >= 2 && d > 1.1 && d < 2.5) { const f = fleck(X, Y, 1.5, z.lv >= 4 ? 0.62 : z.lv === 3 ? 0.42 : 0.26, 3108); if (f >= 0 && f < 0.62) { G.c = f < 0.2 ? lin('#f6d030') : BLUETE[(fleck.h * 6) | 0]; G.h = 1.1; G.sp = 0.1; return G; } }
  if (vv === 2 && fbm(X * 0.16 + 5, Y * 0.16, 3105, 2) > 0.56) { c = mulc(mixc(c, P.hecke2, 0.45), 0.95 + n * 0.1); const k = fleck(X, Y, 1.6, 0.16, 3106); if (k >= 0 && k < 0.42) { c = lin('#f4f0f2'); G.h = 0.8; } }
  else { const f = fleck(X, Y, 1.5, vv === 1 ? 0.14 : vv === 3 ? 0.1 : 0.025, 3107); if (f >= 0 && f < 0.6) { const gelb = vv === 3 || (vv !== 1 && fleck.h > 0.5); c = f < 0.24 ? (gelb ? lin('#f6d030') : lin('#f0c030')) : gelb ? lin('#f2d848') : lin('#f6f4ee'); G.h = 0.9; G.sp = 0.1; } }
  G.c = c; return G; }
function wegD(u, v, mask, platz) { const du = u - 8, dv = v - 8; let d = platz ? Math.hypot(du, dv) - (platz - 3) : Math.hypot(du, dv) - (mask ? 0 : 1.6);
  if (mask & 1) d = Math.min(d, Math.hypot(du, dv - clamp(dv, 0, 9))); if (mask & 2) d = Math.min(d, Math.hypot(du - clamp(du, 0, 9), dv));
  if (mask & 4) d = Math.min(d, Math.hypot(du, dv - clamp(dv, -9, 0))); if (mask & 8) d = Math.min(d, Math.hypot(du - clamp(du, -9, 0), dv)); return d; }
function gWeg(X, Y, u, v, z, d) {
  if (z.platz === 99) { if (d < 0.6 + fbm(X * 0.4, Y * 0.4, 3101, 2) * 1.2) return null; if (d < 1.9) { const e = hash(Math.floor(X / 1.3), Math.floor(Y / 1.3), 3113); G.c = mulc(e > 0.5 ? P.stein : P.steinD, 0.9 + e * 0.16); G.h = 0.6; G.sp = 0.1; return G; } }
  const w = (z.platz === 99 ? -9 : wegD(u, v, z.mask | 0, z.platz)) + (fbm(X * 0.5, Y * 0.5, 3111, 2) - 0.5) * 0.9, hw = 3;
  if (w > hw + 0.85) return gRasen(X, Y, u, v, z, d);
  if (w > hw) { const e = hash(Math.floor(X / 1.3), Math.floor(Y / 1.3), 3113); G.c = mulc(e > 0.5 ? P.stein : P.steinD, 0.88 + e * 0.18); G.h = 0.6; G.sp = 0.1; return G; }
  const n = hash(Math.floor(X * 4), Math.floor(Y * 4), 3112); let c = mulc(mixc(P.kies, P.kies2, n), 0.93 + hash(Math.floor(X * 2), Math.floor(Y * 2), 3114) * 0.14 + 0.05 * (1 - clamp(w / hw, 0, 1)));
  const p = fleck(X, Y, 1.2, 0.13, 3115); if (p >= 0 && p < 0.4) c = mulc(fleck.h > 0.5 ? lin('#d2cab4') : lin('#857c68'), 1); G.h = n * 0.3; G.sp = 0.07; G.c = c; return G; }
function gWaldboden(X, Y, u, v, z, d) {
  if (d < 0.5 + fbm(X * 0.3, Y * 0.3, 3121, 2) * 2.8) return null;
  const n = hash(Math.floor(X * 4), Math.floor(Y * 4), 3122), g = fbm(X * 0.11, Y * 0.11, 3123, 3), vv = z.v | 0;
  let c = mulc(mixc(lin('#705a3a'), lin('#5a4a30'), g), 0.86 + n * 0.28); G.h = n * 0.5;
  if (n > (API.jz === 2 ? 0.7 : 0.86)) c = mulc(pick(Math.floor(n * 97), API.jz === 2 ? [lin('#c8622a'), lin('#e0a030'), lin('#b8482a'), lin('#d8c040')] : [lin('#9a6a2c'), lin('#b0803a'), lin('#7a4a24'), lin('#6a5a30')]), 0.9);
  const mo = fbm(X * 0.13 + 9, Y * 0.13, 3124, 2) + (vv === 3 ? 0.1 : 0); if (mo > 0.48) c = mixc(c, n > 0.5 ? lin('#6a9a3e') : lin('#4f7f34'), clamp((mo - 0.48) * 6, 0, 0.85));
  if (vv === 1) { const f = fleck(X, Y, 2.4, 0.3, 3125); if (f >= 0 && f < 1) { const a = Math.atan2(Y - Math.floor(Y / 2.4) * 2.4 - 1.2, X - Math.floor(X / 2.4) * 2.4 - 1.2); if (Math.abs(Math.sin(a * 3)) > 0.45 || f < 0.3) { c = mulc(n > 0.5 ? C.leaf2 : lin('#5c8438'), 0.85 + n * 0.3); G.h = 1.1; } } }
  else if (vv === 2) { const f = fleck(X, Y, 2.2, 0.16, 3126); if (f >= 0 && f < 0.75) { c = mulc(C.peb[(fleck.h * 3) | 0], 0.8 + n * 0.25 + (0.75 - f) * 0.2); G.h = 1 - f; G.sp = 0.12; } }
  else if (vv === 3) { const f = fleck(X, Y, 1.7, 0.1, 3127); if (f >= 0 && f < 0.4) { c = lin('#f2f0ea'); G.h = 0.8; } }
  if (d < 3.6) c = mixc(c, C.g2, 0.4 * (1 - d / 3.6)); G.c = c; return G; }
function gWaldweg(X, Y, u, v, z, d) { const w = wegD(u, v, z.mask | 0, 0) + (fbm(X * 0.35, Y * 0.35, 3131, 2) - 0.5) * 1.6, hw = 2.3;
  if (w > hw + 0.9) return gWaldboden(X, Y, u, v, z, d);
  const n = hash(Math.floor(X * 4), Math.floor(Y * 4), 3132), n2 = fbm(X * 0.2, Y * 0.2, 3133, 2); let c = mulc(mixc(C.dirt, lin('#86705a'), n2), 0.86 + n * 0.22);
  if (w > hw) { const q = gWaldboden(X, Y, u, v, z, d); if (!q) return null; c = mixc(c, q.c, 0.5 + n * 0.3); }
  else if (n > 0.92) c = mulc(lin('#9a6a2c'), 0.9); else if (Math.abs(w - 0.9) < 0.35 && n2 > 0.4) c = mulc(c, 0.86);
  G.h = n * 0.3; G.c = c; return G; }
function gWeide(X, Y, u, v, z, d) {
  if (d < 0.3 + fbm(X * 0.4, Y * 0.4, 3141, 2) * 1.3) return null;
  const n = hash(Math.floor(X * 4), Math.floor(Y * 4), 3142), g = fbm(X * 0.08, Y * 0.08, 3143, 3), vv = z.v | 0;
  let c = mulc(mixc(lin('#5f8a34'), lin('#86a444'), clamp(g * 1.3 - 0.15, 0, 1)), 0.86 + n * 0.26); G.h = n * 0.5;
  const t = fleck(X, Y, 2.1, 0.3, 3144); if (t >= 0 && t < 0.8) { c = mulc(lin('#4c7a2c'), 0.85 + n * 0.3); G.h = 1.1 - t; if (n > 0.8) c = C.gTip; }
  if (vv === 2) { const b = Math.hypot(u - 8, v - 8) + (fbm(X * 0.3, Y * 0.3, 3145, 2) - 0.5) * 5; if (b < 4.2) { c = mixc(c, mulc(mixc(C.dirt, C.dirt2, n), 0.95), clamp((4.2 - b) / 1.6, 0, 0.92)); G.h = n * 0.25; } }
  else { const f = fleck(X, Y, 1.5, (vv === 1 ? 0.16 : vv === 3 ? 0.05 : 0.03) + ((z.lv | 0) - 1) * 0.035, 3146); if (f >= 0 && f < 0.55) { c = vv === 3 ? (f < 0.3 ? lin('#b07ad0') : lin('#4a7030')) : fleck.h > 0.6 ? lin('#f6f4ee') : lin('#f2d23a'); G.h = 1; } }
  G.c = c; return G; }
function gPflaster(X, Y, u, v, z, d) {
  if (d < 1.4) { const al = (z.rand & 5) && Math.min(16 - v, v) < 1.4 ? X : Y, e = (al % 4) < 0.3 || d < 0.25; G.c = mulc(lin('#bdb8ac'), e ? 0.7 : 0.96 + hash(Math.floor(al / 4), 7, 3151) * 0.1); G.h = e ? 0.2 : 0.9; G.sp = 0.14; return G; }
  const row = Math.floor(Y / 1.9), off = (row & 1) * 1.45, col = Math.floor((X + off) / 2.9), ju = (X + off) - col * 2.9, jv = Y - row * 1.9, k = hash(col, row, 3152), n = hash(Math.floor(X * 4), Math.floor(Y * 4), 3153), vv = z.v | 0;
  const fuge = ju < 0.36 || jv < 0.36;
  let c = fuge ? (vv === 1 && fbm(X * 0.3, Y * 0.3, 3154, 2) > 0.45 ? mulc(C.moss2, 0.9) : lin('#5c564c')) : mulc(pick(Math.floor(k * 23), [P.stein, lin('#b8a88c'), P.cremeD, P.steinD, lin('#a89078'), lin('#b4ac9c'), P.stein]), 0.9 + n * 0.1 + (ju > 2.3 || jv > 1.4 ? -0.07 : 0.04));
  if (!fuge && (col + row * 3) % 7 === 0) c = mulc(mixc(c, P.klinker, 0.42), 1);
  if (vv === 2 && fbm(X * 0.22, Y * 0.22, 3155, 2) > 0.6) c = mulc(c, 0.86);
  if (vv === 3 && Math.abs(u - 8) < 1.6 && Math.abs(v - 8) < 1.6) { const rim = Math.abs(u - 8) > 1.2 || Math.abs(v - 8) > 1.2; c = rim ? IRON2 : (Math.floor((u + v) * 1.4) & 1 ? IRON : lin('#15171a')); G.sp = 0.3; G.h = 0.3; G.c = c; return G; }
  G.h = fuge ? 0 : 0.7; G.sp = 0.12; G.sh = 12; G.c = c; return G; }
function gBeet(X, Y, u, v, z, d) { if (d < 0.3) return null; const n = hash(Math.floor(X * 4), Math.floor(Y * 4), 3161);
  if (d < 1.3) { const e = hash(Math.floor(X / 1.4), Math.floor(Y / 1.4), 3162); G.c = mulc(e > 0.5 ? P.stein : lin('#b8a88c'), 0.88 + e * 0.16); G.h = 0.8; return G; }
  G.c = mulc(mixc(C.soil, P.erde, fbm(X * 0.3, Y * 0.3, 3163, 2)), 0.85 + n * 0.3); if (n > 0.9) G.c = lin('#7a5a3a'); G.h = n * 0.6; return G; }
function gAcker(X, Y, u, v, z, d) { if (d < 0.3 + fbm(X * 0.5, Y * 0.5, 3171, 2) * 1.1) return null;
  const a = z.dir & 1 ? X : Y, k = ((a % 4) + 4) % 4 / 4, ridge = Math.sin(k * Math.PI), n = hash(Math.floor(X * 4), Math.floor(Y * 4), 3172), jz = z.jz == null ? API.jz : z.jz;
  let c = mulc(mixc(SOIL, SOIL2, ridge), 0.84 + n * 0.28); G.h = 0.2 + ridge * 1.1;
  if (jz === 3 && API.sn !== 0) { if ((1 - ridge) * 0.8 + fbm(X * 0.22, Y * 0.22, 3173, 3) * 0.75 > 0.5) { c = mulc(SNOW, 0.88 + n * 0.1 + ridge * 0.04); G.sp = 0.3; } } else if (jz === 2 && n > 0.9) c = mulc(P.stroh, 0.85);
  if (d < 2) c = mixc(c, C.g2, 0.35 * (1 - d / 2)); G.c = c; return G; }
const BOD = { rasen: gRasen, weg: gWeg, waldboden: gWaldboden, waldweg: gWaldweg, weide: gWeide, pflaster: gPflaster, beet: gBeet, acker: gAcker };
function boden(X, Y, sx, sy, z) { const f = BOD[z.k]; if (!f) return null; const u = X - z.x * 16, v = Y - z.y * 16; G.h = 0; G.sp = 0.05; G.sh = 8; G.wet = 0; G.kind = 1; return f(X, Y, u, v, z, randD(z, u, v)); }
// Boden-Kachel als eigenes Modell (Symbole, Baumenü, Vorschau)
function bKachel(k) { return (m, v) => { const z = { x: 0, y: 0, k, v: v & 3, mask: v & 15, dir: v & 1, rand: 0, jz: 1 }; gnd(m, 0, 0, 16, 16, (o, u, vv, X, Y) => { const q = BOD[k](X + 0.01, Y + 0.01, X, Y, z, 99); G.sp = 0.05; if (!q) { o.skip = true; return; } o.c = q.c; o.sp = q.sp; }); }; }
for (const k of ['rasen', 'weide', 'waldboden', 'pflaster', 'beet', 'weg', 'waldweg']) def('fl_b_' + k, 1, 1, 20, bKachel(k));

// Boden-Zellen einer Fläche: auch unter großen Teilen; Wege laufen nur zu Plätzen und Bänken, nicht in Teich/Spielecke/Beet
const PLATZ = { pavillon: 7, brunnen: 6.6, musikpavillon: 99, brunnen2: 99 }, GRUND = { park: 'rasen', feld: 'acker', weide: 'weide', forst: 'waldboden', markt: 'pflaster', beet: 'beet' };
function bodenPlan(plan) { const M = new Map(), key = (x, y) => x + ',' + y, D4 = [[0, 1], [1, 0], [0, -1], [-1, 0]], gk = new Map();
  for (const b of plan.boden) M.set(key(b.x, b.y), Object.assign({ rand: 0, lv: plan.lv }, b));
  for (const g of plan.gross) for (let j = 0; j < (g.s || 1); j++) for (let i = 0; i < (g.s || 1); i++) gk.set(key(g.x + i, g.y + j), g);
  const istWeg = (x, y) => { const c = M.get(key(x, y)); return !!c && (c.k === 'weg' || c.k === 'waldweg'); };
  for (const [kk, g] of gk) { const [x, y] = kk.split(',').map(Number), z = { x, y, k: GRUND[plan.typ] || 'rasen', v: (x * 7 + y * 13) & 3, rand: 0, gross: g.k, dir: 0, lv: plan.lv };
    if (plan.typ === 'park') { const pl = PLATZ[g.k]; let mk = 0; for (let d = 0; d < 4; d++) { const X = x + D4[d][0], Y = y + D4[d][1], o = gk.get(key(X, Y)); if (istWeg(X, Y) || (o && o !== g && PLATZ[o.k])) mk |= 1 << d; }
      if (pl) { z.k = 'weg'; z.mask = mk; z.platz = pl; } else if (g.k === 'bank' && mk) { z.k = 'weg'; z.mask = mk & (1 << (g.dir | 0)) ? 1 << (g.dir | 0) : mk & -mk; z.kurz = 1; } }
    if (plan.typ === 'feld') { const b0 = plan.boden.find(b => b.k === 'acker' && Math.abs(b.x - x) + Math.abs(b.y - y) === 1) || plan.boden.find(b => b.k === 'acker') || { dir: 0, v: 0 }; z.dir = b0.dir; z.v = b0.v; z.ku = b0.ku; z.fr = b0.fr; z.kahl = g.k !== 'vogelscheuche'; }
    if (plan.typ === 'weide') z.v = 2;
    M.set(kk, z); }
  for (const z of M.values()) { if (z.k === 'weg' && !z.gross && z.mask != null) for (let d = 0; d < 4; d++) { const o = gk.get(key(z.x + D4[d][0], z.y + D4[d][1])); if (o && !PLATZ[o.k] && o.k !== 'bank') z.mask &= ~(1 << d); }
    for (let d = 0; d < 4; d++) if (!M.has(key(z.x + D4[d][0], z.y + D4[d][1]))) z.rand |= 1 << d; }
  for (const z of M.values()) if ((z.k === 'weg' || z.k === 'waldweg') && !z.gross && !z.platz && !z.mask) { z.k = GRUND[plan.typ] || 'rasen'; z.v = (z.x * 7 + z.y * 13) & 3; delete z.mask; }   // FLAECHE: einzelner Kiesfleck ohne Weganschluss → Rasen
  if (plan.typ === 'feld') for (const t of plan.teile) { const z = M.get(key(t.x, t.y)); if (z && z.k === 'acker') z.kahl = 1; }   // Hof-Ecke (Ballen, Kisten) steht nicht im Getreide
  let gt = null, gs = -1; if (plan.typ === 'weide') for (const k of plan.kanten) { if (k.k !== 'zaun') continue; const sc = (k.seite === 0 || k.seite === 1 ? 4096 : 0) + hq(k.x, k.y, 93 + k.seite); if (sc > gs) { gs = sc; gt = k; } }
  LETZT.bp = M; LETZT.lv = plan.lv || 1; LETZT.id = plan.id; LETZT.typ = plan.typ; LETZT.gatter = gt;
  return M; }

// ====================== Park ======================
const BAUM = [
  { n: 'linde', h: 10, s: 1, c: [P.laub, P.laub2, P.laubH], bl: [[0, 0, 10, 6.6], [-3.6, 1.6, 6.5, 4.6], [3.4, -1, 7, 4.8], [0.6, 3.4, 6, 4.2], [-1, -3.2, 8, 4.4], [2.6, 2.6, 9.5, 3.8]] },
  { n: 'kirsche', h: 8, s: 0.86, c: [P.rosaD, P.rosa, lin('#fbe6ea')], bl: [[0, 0, 9, 6], [-3.8, 1.2, 6, 4.4], [3.6, -0.6, 6.4, 4.6], [0.4, 3.4, 5.6, 4], [-0.6, -3, 7.4, 4.2]] },
  { n: 'ahorn', h: 10, s: 0.96, c: [lin('#c8622a'), P.senf, lin('#e89a3c')], bl: [[0, 0, 11, 6.2], [-3.4, 1.8, 6.6, 4.8], [3.6, -0.8, 7.4, 4.6], [0.8, 3.2, 6.2, 4.2], [-1.2, -3, 8.6, 4.2], [0, 0, 16, 3.4]] },
  { n: 'birke', h: 12, s: 0.92, birke: 1, c: [lin('#6aa040'), lin('#8cc054'), lin('#b4d86a')], bl: [[0, 0, 8, 4.6], [-2.2, 1.2, 4, 3.6], [2.2, -0.6, 5, 3.6], [0.4, 1.4, 12.6, 3.4], [-0.8, -1.6, 15.6, 2.6], [1.6, 1.8, 2.6, 3]] }];
const VERS = [[0, 0], [-2, 1.4], [2, -1], [1, 2]];
// Laubfarben je Jahreszeit (0 Frühling, 1 Sommer, 2 Herbst, 3 Winter = kahl mit Schnee)
const LAUBJ = { linde: [[P.laub2, P.laubH, lin('#a4d060')], [P.laub, P.laub2, P.laubH], [lin('#b4842a'), P.senf, lin('#e8c040')]],
  kirsche: [[P.rosaD, P.rosa, lin('#fbe6ea')], [P.hecke2, P.laub, P.laub2], [lin('#b8482a'), lin('#d86a30'), P.senf]],
  ahorn: [[lin('#8a3a34'), lin('#a85040'), lin('#c8724a')], [lin('#7a2a30'), lin('#9a3a38'), lin('#b85040')], [lin('#c8622a'), P.senf, lin('#e89a3c')]],
  birke: [[lin('#7ab048'), lin('#9cd05c'), lin('#c0e074')], [lin('#6aa040'), lin('#8cc054'), lin('#b4d86a')], [lin('#c8a830'), lin('#e0c040'), lin('#f0d860')]] };
const kahlM = (s, ns) => (o, t, p, X, Y, Z) => { const n = hash(Math.floor(X * 2), Math.floor(Y * 2 + Z * 2), s); if (n < 0.5) { o.skip = true; return; } o.c = !ns && p < 0.95 && n > 0.62 ? mulc(SNOW, 0.94) : mulc(lin('#6a5848'), 0.8 + n * 0.3); o.dn = [(n - 0.5) * 0.9, 0, 0]; };
const laubJ = (T, jz, seed, c, ns) => jz === 3 ? kahlM(seed, ns) :   /* 28-WINTER: ns = kahl ohne Schnee */ (c = (jz === 1 && T.c2) || LAUBJ[T.n][jz], laubM(c[0], c[1], c[2], seed));
function baum(m, x, y, T, s, seed, jz, ns) { jz = jz == null ? 1 : jz; stamm(m, x, y, T.h * s, (T.birke ? 0.7 : 0.92) * s * T.s, T.birke); if (!T.birke) { m.rod([x, y, T.h * s * 0.7], [x - 2.6 * s, y + 1.2 * s, T.h * s + 3 * s], 0.5 * s, o => { o.c = C.bark; }); m.rod([x, y, T.h * s * 0.75], [x + 2.4 * s, y - 0.6 * s, T.h * s + 3.4 * s], 0.5 * s, o => { o.c = C.bark; }); }
  krone(m, x, y, T.h * s, s * T.s, T.bl, laubJ(T, jz, seed, undefined, ns));
  if (jz === 1 && T.n === 'kirsche' && !T.c2) for (let k = 0; k < 16; k++) { const b = T.bl[k % T.bl.length], a = k * 2.4, r = b[3] * s * T.s; m.ell(x + b[0] * s * T.s + Math.cos(a) * r * 0.8, y + b[1] * s * T.s + Math.sin(a) * r * 0.8, T.h * s + b[2] * s * T.s + r * 0.45, 0.42, 0.42, 0.42, o => { o.c = P.rot; o.sp = 0.5; o.bias = 0.3; }); } }
def('fl_baum', 1, 1, 64, (m, v) => { const T = BAUM[v & 3], [ox, oy] = VERS[(v >> 2) & 3], x = 8 + ox, y = 8 + oy, jz = (v >> 4) & 3, kl = (v >> 6) & 1; baum(m, x, y, T, kl ? 0.7 : 1.1, 3200 + (v & 15), jz, (v >> 12) & 1);   /* 28-WINTER */
  if ((T.n === 'kirsche' && jz === 0) || jz === 2) { const c = LAUBJ[T.n][jz]; gnd(m, x - 7, y - 7, x + 7, y + 7, (o, u, vv, X, Y) => { const h = hash(Math.floor(X * 2), Math.floor(Y * 2), 3210); if (h > 0.04 || Math.hypot(X - x, Y - y) > (kl ? 4.5 : 7)) { o.skip = true; return; } o.c = c[h > 0.02 ? 1 : 2]; }); }
  if (T.n === 'linde' && jz < 2 && !kl) { tuff(m, x + 2.4, y + 2.2, 5 + (v & 15), 3); } });
def('fl_busch', 1, 1, 36, (m, v) => { const [ox, oy] = VERS[v & 3], x = 8 + ox, y = 8 + oy, vv = v & 3;
  strauch(m, x, y, vv === 3 ? 2.6 : 3.4, vv === 1 ? [P.hecke, P.hecke2, P.laub] : vv === 2 ? [P.laub, P.laub2, lin('#f4f0f2')] : [P.hecke2, P.laub, P.laub2], 3220 + v);
  if (vv === 1) for (let k = 0; k < 9; k++) { const a = k * 2.3, r = 2 + (k % 3) * 0.6; m.ell(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.6 + (k % 4) * 0.8, 0.4, 0.4, 0.4, o => { o.c = P.rot; o.sp = 0.5; }); }
  if (vv === 3) { strauch(m, x + 3.6, y + 1.8, 1.9, [P.laub, P.laub2, P.laubH], 3229); tuff(m, x - 2.6, y + 2.6, 2, 3); } });
// Blumenbeet: ovales Beet mit Steinrand, Reihen in zwei Farben, in der Mitte ein Buchs
const BEETC = [[P.rot, P.gelb], [P.rosa, P.weiss], [P.flieder, lin('#5a78d0')], [P.orange, P.weiss]];
function beet(m, cx, cy, rx, ry, cols, s, mitte) {
  m.top(cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1, 0.7, (o, u, v, X, Y) => { const d = Math.hypot((X - cx) / rx, (Y - cy) / ry); if (d > 1.14) { o.skip = true; return; } o.noH = true; if (d > 0.9) { const e = hash(Math.floor(Math.atan2(Y - cy, X - cx) * 5), 3, s); o.c = mulc(e > 0.5 ? P.stein : lin('#b8a88c'), 0.9 + e * 0.15); } else o.c = mulc(C.soil, 0.9 + hash(Math.floor(X * 2), Math.floor(Y * 2), s) * 0.3); });
  for (let ring = 1; ring <= 2; ring++) { const n = ring === 1 ? 7 : 13, f = ring === 1 ? 0.42 : 0.74; for (let k = 0; k < n; k++) { const a = k / n * TAU + ring; blume(m, cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f, 1.7 + (k % 2) * 0.35 + (2 - ring) * 0.4, cols[(ring + (k % 5 === 0 ? 1 : 0)) % 2], 0.62); } }
  if (mitte) m.ell(cx, cy, 2.4, 1.5, 1.5, 1.6, laubM(P.hecke, P.hecke2, P.laub, s + 1)); else blume(m, cx, cy, 2.4, cols[0], 0.7); }
def('fl_beet', 1, 1, 30, (m, v) => { beet(m, 8, 8.4, 6, 3.6, BEETC[v & 3], 3230 + v, 1); });
// Parkbank mit Messing-Namensschild (schaut nach +Y); x, y = linke hintere Ecke
function parkbank(m, x, y, col) { const L = 6.4, lat = (o, u, v, X, Y, Z) => { o.c = mulc(col, 0.82 + (Math.floor(Z * 2) % 2) * 0.16); o.sp = 0.1; };
  for (const xx of [x + 0.5, x + L - 0.5]) { B(m, xx - 0.3, y + 0.2, 0, xx + 0.3, y + 2.4, 1.7, lack(IRON, 0.4)); m.tube([xx, y + 0.3, 1.7], [xx, y + 0.1, 4.5], 0.28, lack(IRON, 0.4)); m.tube([xx, y + 0.3, 3], [xx, y + 2.3, 3], 0.24, lack(IRON2, 0.5)); m.tube([xx, y + 2.3, 1.7], [xx, y + 2.3, 3], 0.24, lack(IRON, 0.4)); }
  B(m, x, y + 0.5, 1.7, x + L, y + 2.5, 2.1, o => { o.c = mulc(col, 0.66); }, (o, u, v) => { o.c = mulc(col, Math.floor(v / 0.7) % 2 ? 1.04 : 0.86); o.sp = 0.1; });
  B(m, x, y, 2.9, x + L, y + 0.35, 3.5, lat); B(m, x, y - 0.1, 3.8, x + L, y + 0.25, 4.5, lat);
  const pl = (yy, ny) => { for (let X = x + L / 2 - 0.9; X <= x + L / 2 + 0.9; X += 0.25) for (let Z = 3.9; Z <= 4.4; Z += 0.25) { const o = m.reset(); o.c = BRASS; o.sp = 0.85; o.sh = 50; o.bias = 0.4; o.fine = true; o.e = E(BRASS, 0.1); m.put(X, yy, Z, 0, ny, 0); } }; pl(y + 0.3, 1); if (m.rot) pl(y - 0.15, -1); }
function eimer(m, x, y, col) { m.cyl(x, y, 1.05, 0, 3, (o, u, v) => { o.c = mulc(col, (Math.floor(u * 1.6) % 2 ? 0.86 : 1) * (v > 2.4 ? 1.15 : 1)); o.sp = 0.3; }, o => { o.c = lin('#1c1e22'); }); m.cyl(x, y, 1.2, 3, 3.4, lack(mulc(col, 0.8)), o => { o.c = lin('#1c1e22'); }); }
const BANKC = [lin('#b88a52'), lin('#a8763e'), lin('#5e8a68'), lin('#b4553e')];
def('fl_bank', 1, 1, 56, (m, v) => { const vv = v & 3; parkbank(m, 4.8, 4.2, BANKC[vv]);
  if (vv === 1) { baum(m, 12.6, 2.6, BAUM[0], 0.62, 3241, 1); tuff(m, 3.2, 3.2, 3, 4); }
  else if (vv === 0) { strauch(m, 2.8, 2.8, 2.4, [P.hecke2, P.laub, P.laub2], 3242); eimer(m, 13.2, 5.6, P.zGruen); }
  else if (vv === 2) { for (const [tx, s] of [[2.6, 1], [13.4, 4]]) { m.cyl(tx, 5.4, 1.3, 0, 1.8, (o, u, z) => { o.c = mulc(lin('#b5623c'), z > 1.2 ? 1.15 : 0.9); }, o => { o.c = P.erde; }); for (let k = 0; k < 4; k++) blume(m, tx + Math.cos(k * 1.6) * 0.6, 5.4 + Math.sin(k * 1.6) * 0.6, 2.7, pick(s + k, BLUETE), 0.7); } }
  else { strauch(m, 13, 3, 2.6, [P.laub, P.laub2, lin('#f4f0f2')], 3243); for (const [px, py] of [[3, 9.4], [4.6, 10.6]]) { m.ell(px, py, 0.8, 0.9, 0.7, 0.7, o => { o.c = lin('#8a90a0'); }); m.ell(px + 0.6, py + 0.5, 1.4, 0.45, 0.45, 0.45, o => { o.c = lin('#6a7080'); }); } } });
// Viertel-Feld-Teile (Unterraster kleiner Parks): Teil mittig auf (8, 8), passt in ein halbes Feld (8×8 Punkte)
def('fl_q_bank', 1, 1, 30, (m, v) => { parkbank(m, 4.8, 6.6, BANKC[v & 3]); if (v & 4) tuff(m, 3.6, 10.4, v, 2); });
def('fl_q_beet', 1, 1, 26, (m, v) => { beet(m, 8, 8, 3.3, 2.5, BEETC[v & 3], 3236 + (v & 3), 0); });
// Park-Laterne: Gusseisen-Mast mit vierseitigem Glas-Kopf, leuchtet nachts warm
function laterne(m, x, y, h, col) { col = col || P.warm; h = h || 13;
  m.cyl(x, y, 1, 0, 1.2, lack(IRON, 0.4), lack(IRON2, 0.4)); m.cyl(x, y, 0.7, 1.2, 2.2, lack(IRON, 0.4)); m.tube([x, y, 2], [x, y, h], 0.34, lack(IRON, 0.5)); m.cyl(x, y, 0.6, h * 0.55, h * 0.55 + 0.5, lack(IRON2, 0.5));
  m.tube([x - 1.5, y, h - 1.2], [x + 1.5, y, h - 1.2], 0.2, lack(IRON, 0.5)); m.cyl(x, y, 1.1, h, h + 0.5, lack(IRON, 0.4), lack(IRON, 0.4));
  B(m, x - 1.2, y - 1.2, h + 0.5, x + 1.2, y + 1.2, h + 3.1, (o, u, v) => { const fr = u < 0.2 || u > 2.2 || v < 0.2 || v > 2.4 || Math.abs(u - 1.2) < 0.13; o.c = fr ? IRON : lin('#fff0c8'); if (!fr) { o.e = E(col, 3.2); o.sp = 0.7; o.sh = 50; } }, o => { o.c = lin('#fff0c8'); o.e = E(col, 2.4); });
  kegel(m, x, y, 1.55, 0.2, h + 3.1, 1.3, lack(IRON2, 0.45)); m.ell(x, y, h + 4.7, 0.36, 0.36, 0.45, lack(BRASS, 0.8));
  m.light(x, y, h + 1.6, 60, col, 1.15, 'lamp'); }
def('fl_q_laterne', 1, 1, 56, (m, v) => { laterne(m, 8, 8, 13); if (v & 1) for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; blume(m, 8 + Math.cos(a) * 2, 8 + Math.sin(a) * 2, 1.1, BLUETE[(k + v) % 5], 0.55); } });
def('fl_laterne', 1, 1, 56, (m, v) => { const x = 8, y = 11.6; laterne(m, x, y, 13);
  if (v & 1) for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; blume(m, x + Math.cos(a) * 2.3, y + Math.sin(a) * 2.3, 1.1, BLUETE[(k + v) % 5], 0.6); }
  if (v & 2) strauch(m, 4.2, 5.4, 2.6, [P.hecke2, P.laub, P.laub2], 3251);
  if (v & 4) { m.tube([x, y, 10.6], [x + 2.2, y, 10.6], 0.2, lack(IRON)); m.ell(x + 2.2, y, 9.3, 1.15, 1.15, 0.9, o => { o.c = lin('#6a4a30'); }); for (let k = 0; k < 6; k++) blume(m, x + 2.2 + Math.cos(k * 1.05) * 0.8, y + Math.sin(k * 1.05) * 0.8, 10.1, BLUETE[(k + 3) % 6], 0.55); } });
// Pavillon: sechseckige Holzlaube mit Schindeldach, Kletterrosen und Hängelampe
function runddach(m, cx, cy, r0, z0, h, n, c1, c2, c3) { kegel(m, cx, cy, r0, 0.3, z0, h, (o, t, k, X, Y, Z) => { const row = Math.floor(k * h / 0.9), rib = Math.abs(((t / TAU * n) % 1) - 0.5) > 0.44; o.c = mulc(rib ? c3 : row % 2 ? c1 : c2, 0.9 + hash(Math.floor(t * 9), row, 3261) * 0.16); o.sp = 0.12; }); }
def('fl_pavillon', 1, 1, 60, (m, v) => { const cx = 8, cy = 8, R = 5.6, zb = 0.9, zt = 10.2, W = lin('#f2ead8');
  m.cyl(cx, cy, 6.2, 0, zb, (o, u, z) => { o.c = mulc(HOLZD, 0.9 + (Math.floor(u * 1.2) % 2) * 0.12); }, (o, X, Y) => { const a = Math.atan2(Y, X), d = Math.hypot(X, Y); o.c = mulc(HOLZ, (Math.floor(a * 6) % 2 ? 0.9 : 1.03) * (d > 5.7 ? 0.8 : 1)); o.sp = 0.1; });
  B(m, 6, 13.6, 0, 10, 15, 0.5, holz(HOLZ, 3262, true));
  const ps = []; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + Math.PI / 6; ps.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R, a]); }
  ps.forEach((p, k) => { const q = ps[(k + 1) % 6], mid = Math.atan2((p[1] + q[1]) / 2 - cy, (p[0] + q[0]) / 2 - cx), vorn = Math.abs(mid - Math.PI / 2) < 0.3;
    m.tube([p[0], p[1], zb], [p[0], p[1], zt], 0.36, o => { o.c = W; o.sp = 0.2; });
    if (!vorn) { m.tube([p[0], p[1], zb + 3], [q[0], q[1], zb + 3], 0.26, o => { o.c = W; }); m.tube([p[0], p[1], zb + 0.9], [q[0], q[1], zb + 0.9], 0.2, o => { o.c = W; }); for (let t = 0.2; t < 0.9; t += 0.2) m.tube([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, zb + 0.9], [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, zb + 3], 0.14, o => { o.c = mulc(W, 0.9); }); }
    m.tube([p[0], p[1], zt - 0.4], [q[0], q[1], zt - 0.4], 0.3, o => { o.c = W; });
    for (const e of [p, q]) m.tube([e[0], e[1], zt - 2.2], [e[0] + ((e === p ? q : p)[0] - e[0]) * 0.22, e[1] + ((e === p ? q : p)[1] - e[1]) * 0.22, zt - 0.5], 0.16, o => { o.c = W; }); });
  for (const k of [0, 3, 4]) { const p = ps[k]; for (let z = 1.4; z < zt - 0.6; z += 0.8) { const a = z * 2.1 + k; m.ell(p[0] + Math.cos(a) * 0.5, p[1] + Math.sin(a) * 0.5, z, 0.5, 0.5, 0.45, o => { o.c = (Math.floor(z * 1.25) + k) % 3 === 0 ? P.rosa : (Math.floor(z * 1.25) % 3 === 1 ? P.laub2 : P.hecke2); }); } }
  m.cyl(cx, cy, 7.3, zt - 0.9, zt, (o, u, z) => { if (z < 0.5 && (u % 1.6) < 0.7) { o.skip = true; return; } o.c = mulc(CREAM, 0.95); });
  const D = pick(v, [[P.zGruen, P.zGruen2, P.zGruen3], [P.zRot, P.zRot2, P.zRot3], [P.zGruen, P.zGruen2, P.zGruen3], [P.kupfer, P.kupferD, lin('#7cc0a8')]]);
  runddach(m, cx, cy, 7.5, zt, 6.2, 6, D[0], D[1], D[2]); m.tube([cx, cy, zt + 6], [cx, cy, zt + 7.6], 0.25, lack(BRASS, 0.8)); m.ell(cx, cy, zt + 8, 0.6, 0.6, 0.6, lack(P.gold, 0.9));
  m.tube([cx, cy, zt - 2.6], [cx, cy, zt], 0.12, lack(IRON)); m.ell(cx, cy, zt - 3.2, 0.75, 0.75, 0.8, o => { o.c = lin('#fff0c8'); o.e = E(P.warm, 2.4); o.sp = 0.6; }); m.light(cx, cy + 1, zt - 3.4, 46, P.warm, 0.95, 'lamp');
  B(m, 5.4, 4.6, zb, 10.6, 6, zb + 1.7, holz(P.zGruen, 3263, true)); m.cyl(cx, cy + 0.6, 1.1, zb + 2, zb + 2.3, o => { o.c = W; }, o => { o.c = W; }); m.tube([cx, cy + 0.6, zb], [cx, cy + 0.6, zb + 2], 0.25, o => { o.c = W; }); });
// Brunnen: Steinbecken, Säule mit Schale, Wasserbögen; v 1 = Markt (achteckig wirkendes Sandstein-Becken mit Messinghahn)
function wasserM(r) { return (o, X, Y) => { const d = Math.hypot(X, Y); o.c = mixc(WASSER, lin('#8fd0dc'), 0.22 + 0.26 * Math.sin(d * 2.6) * (d < r ? 1 : 0)); o.sp = 0.95; o.sh = 90; o.wet = 1; o.e = E(lin('#6fc0d0'), 0.07); }; }
function becken(m, cx, cy, r, z0, z1, st, s, wr) { m.cyl(cx, cy, r, z0, z1, (o, u, v, X, Y, Z) => { stoneBlocks(o, u, v, X, Y, Z + 50, s, 3, 1.3, st, mulc(st, 0.84)); if (v > z1 - z0 - 0.6) o.c = mulc(st, 1.1); }, (o, X, Y) => { if (Math.hypot(X, Y) > (wr || r - 1.1)) { o.c = mulc(st, 1.08 - hash(Math.floor(Math.atan2(Y, X) * 6), 1, s) * 0.08); return; } wasserM(r)(o, X, Y); }); }
function bogen(m, cx, cy, z0, r0, r1, z1, n, off) { for (let k = 0; k < n; k++) { const a = k / n * TAU + (off || 0.4), pts = []; for (let t = 0; t <= 1.001; t += 0.25) { const r = r0 + (r1 - r0) * t; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z0 + (z1 - z0) * t * t + Math.sin(t * Math.PI) * 0.9]); } m.poly(pts, 0.2, o => { o.c = GISCHT; o.sp = 0.8; o.e = E(P.kalt, 0.14); }); } }
def('fl_brunnen', 1, 1, 48, (m, v) => { const cx = 8, cy = 8, mk = v & 1, st = mk ? lin('#c4b494') : P.stein;
  becken(m, cx, cy, 5.6, 0, 2.5, st, 3271); m.cyl(cx, cy, 1, 2.2, 6.6, o => { o.c = mulc(st, 0.92); o.sp = 0.15; });
  m.cyl(cx, cy, 2.9, 6.6, 7.4, o => { o.c = st; }, (o, X, Y) => { const d = Math.hypot(X, Y); if (d > 2.2) o.c = mulc(st, 1.1); else wasserM(2.2)(o, X, Y); });
  m.cyl(cx, cy, 0.6, 7.4, 9.6, o => { o.c = mulc(st, 0.95); });
  if (mk) { m.ell(cx, cy, 10.3, 0.9, 0.9, 0.9, lack(BRASS, 0.85)); m.tube([cx, cy, 10.9], [cx, cy, 12], 0.2, lack(BRASS, 0.8)); } else { m.cyl(cx, cy, 1.5, 9.6, 10.1, o => { o.c = st; }, (o, X, Y) => { wasserM(1)(o, X, Y); }); m.ell(cx, cy, 11, 0.5, 0.5, 0.9, o => { o.c = GISCHT; o.e = E(P.kalt, 0.16); o.sp = 0.9; }); }
  bogen(m, cx, cy, 7.5, 2.4, 4.2, 2.8, 5); if (!mk) bogen(m, cx, cy, 10.2, 0.6, 2, 7.6, 4, 1.1);
  if (!mk) for (const [fx, fy, s] of [[2.2, 13.2, 1], [13.8, 12.6, 3], [13.4, 2.6, 5]]) tuff(m, fx, fy, s, 4);
  m.light(cx, cy, 8.5, 34, lin('#bfe6f0'), 0.4, 'lamp'); });
// Teich: unregelmäßiges Ufer, Seerosen, Schilf, Steine, Enten
function ente(m, x, y, erpel, a) { const c = Math.cos(a || 0), s = Math.sin(a || 0), b = erpel ? lin('#9a8a78') : P.weiss; m.ell(x, y, 0.9, 1.25, 0.95, 0.8, o => { o.c = b; o.sp = 0.2; }); m.ell(x + c * 1.05, y + s * 1.05, 1.8, 0.6, 0.6, 0.62, o => { o.c = erpel ? lin('#1f6a4a') : P.weiss; o.sp = 0.4; }); m.ell(x + c * 1.75, y + s * 1.75, 1.65, 0.38, 0.3, 0.22, o => { o.c = P.orange; }); m.ell(x - c * 1.2, y - s * 1.2, 1.3, 0.4, 0.4, 0.4, o => { o.c = erpel ? lin('#3a3a3a') : mulc(P.weiss, 0.92); }); }
function schilf(m, x, y, n, s) { for (let k = 0; k < n; k++) { const dx = (hash(k, s, 3281) - 0.5) * 2.4, dy = (hash(k, s, 3282) - 0.5) * 2.4, h = 3 + hash(k, s, 3283) * 2.6; m.rod([x + dx, y + dy, 0.2], [x + dx + (hash(k, s, 3284) - 0.5) * 0.9, y + dy, h], 0.2, o => { o.c = mulc(C.reed, 0.9 + hash(k, s, 3285) * 0.5); }); if (k % 2 === 0) m.ell(x + dx, y + dy, h + 0.3, 0.3, 0.3, 0.85, o => { o.c = lin('#5a3a22'); }); } }
function teich(m, cx, cy, R, s, rosen) { const Rf = t => R * (1 + 0.13 * Math.sin(3 * t + s) + 0.07 * Math.sin(5 * t + 2 * s) + 0.04 * Math.sin(8 * t));
  m.top(cx - R * 1.3, cy - R * 1.3, cx + R * 1.3, cy + R * 1.3, 0.35, (o, u, v, X, Y) => { const a = Math.atan2(Y - cy, X - cx), q = Math.hypot(X - cx, Y - cy), r = Rf(a), d = q / r; if (q > r + 1.25) { o.skip = true; return; } o.noH = true;
    if (d > 1) { const e = hash(Math.floor(X / 1.2), Math.floor(Y / 1.2), s * 7 + 3); o.c = e > 0.62 ? mulc(e > 0.82 ? P.stein : P.steinD, 0.95) : mulc(mixc(C.bank, C.sand2, e), 1.05); return; }
    const depth = clamp((1 - d) * 3, 0, 1), wv = Math.sin(q * 1.7 + a * 2) * 0.5 + 0.5; o.c = mixc(mixc(lin('#5aa6b4'), WASSER, depth), WASSER2, depth * 0.55 * wv); o.sp = 1; o.sh = 120; o.wet = 1; o.e = E(lin('#6fc0d0'), 0.05);
    for (const [lx, ly, lr, fl] of rosen) { const dd = Math.hypot(X - cx - lx, Y - cy - ly); if (dd < lr) { const an = Math.atan2(Y - cy - ly, X - cx - lx); if (Math.abs(an - 0.8) < 0.3 && dd > lr * 0.3) continue; o.c = mulc(dd < lr * 0.32 && fl ? (fl === 2 ? lin('#f8f4ec') : P.rosa) : lin('#4c8a3c'), 0.95 + (dd < lr * 0.6 ? 0.1 : 0)); o.sp = 0.2; o.e = null; } } }); }
def('fl_teich', 1, 1, 30, (m, v) => { teich(m, 8, 8, 5.4, 1 + (v & 3), [[-1.6, 1.4, 1.1, 1], [1.8, -0.8, 0.95, 0], [0.6, 2.6, 0.8, 2], [-2.4, -1.2, 0.8, 0]]);
  schilf(m, 3.4, 4.4, 6, 1); schilf(m, 12.8, 5.2, 4, 2); m.ell(12.6, 11.8, 0.6, 1.3, 1, 0.9, o => { o.c = P.steinD; }); m.ell(3.2, 11.2, 0.5, 0.9, 0.8, 0.7, o => { o.c = P.stein; }); ente(m, 8.6, 7.4, v & 1, 0.5); });
def('fl_teich2', 2, 2, 36, (m, v) => { teich(m, 16, 15.4, 11.4, 2, [[-4.6, 2.6, 1.3, 1], [-6.2, 0.4, 1, 0], [-3.4, 4.6, 0.95, 2], [5.2, -3.4, 1.2, 0], [6.8, -1.6, 0.9, 1], [3.2, -5.6, 0.85, 0], [-1.6, -6.4, 1, 2]]);
  schilf(m, 5.6, 7.6, 9, 3); schilf(m, 25.4, 8.2, 7, 4); schilf(m, 27, 21, 6, 5); schilf(m, 5.4, 23, 5, 6);
  for (const [x, y, r, c] of [[23.6, 26.4, 1.5, P.steinD], [25.6, 25.2, 1, P.stein], [4.2, 17.6, 1.2, P.stein], [9.2, 4.6, 0.9, P.steinD]]) m.ell(x, y, r * 0.5, r, r * 0.85, r * 0.75, o => { o.c = mulc(c, 0.95); });
  // Steg nach vorne mit kleiner Laterne
  for (const [px, py] of [[13.6, 22], [18.4, 22], [13.6, 27.4], [18.4, 27.4]]) m.tube([px, py, 0], [px, py, 2.2], 0.4, o => { o.c = HOLZD; });
  B(m, 13.4, 20.6, 1.3, 18.6, 31.4, 1.8, holz(HOLZ, 3291), (o, u, vv) => { o.c = mulc(HOLZ, (Math.floor(vv / 1.1) % 2 ? 0.86 : 1.02) * (0.94 + hash(Math.floor(u), Math.floor(vv / 1.1), 3292) * 0.1)); o.sp = 0.1; });
  m.tube([18.4, 22, 1.8], [18.4, 22, 6.4], 0.25, lack(IRON)); m.ell(18.4, 22, 7.1, 0.65, 0.65, 0.7, o => { o.c = lin('#fff0c8'); o.e = E(P.warm, 2.2); o.sp = 0.6; }); m.light(18.4, 22, 7, 40, P.warm, 0.8, 'lamp');
  ente(m, 12.4, 13.6, 1, 0.3); ente(m, 15.6, 11.6, 0, 0.9); ente(m, 21.4, 17.4, 0, 2.6); });
// Spielecke: Sandkasten, Schaukel, Rutsche, Federwippe
def('fl_spielecke', 2, 2, 50, (m, v) => { const ROT_ = P.rot, GELB = P.gelb, BLAU = lin('#2f6ac0');
  gnd(m, 1, 1, 31, 31, (o, u, vv, X, Y) => { const dS = Math.hypot((X - 22.8) / 5.4, (Y - 23) / 4.4), dM = Math.hypot((X - 10.5) / 9.5, (Y - 7.5) / 5.2); if (dS < 1) { o.c = mulc(P.stroh, 0.95 + hash(Math.floor(X * 2), Math.floor(Y * 2), 3301) * 0.12); return; } if (dM < 1) { o.c = mulc(mixc(lin('#8a6a48'), lin('#6e5236'), hash(Math.floor(X * 2), Math.floor(Y * 2), 3302)), 1); return; } o.skip = true; });
  // Sandkasten
  const sx0 = 2.6, sy0 = 17.4, sx1 = 13, sy1 = 28;
  m.top(sx0, sy0, sx1, sy1, 0.7, (o, u, vv, X, Y) => { o.c = mulc(P.stroh, 0.96 + hash(Math.floor(X * 2), Math.floor(Y * 2), 3303) * 0.12 - (fbm(X * 0.5, Y * 0.5, 3304, 2) > 0.6 ? 0.08 : 0)); o.noH = true; });
  for (const [a, b, c, d] of [[sx0 - 0.5, sy0 - 0.5, sx1 + 0.5, sy0 + 0.4], [sx0 - 0.5, sy1 - 0.4, sx1 + 0.5, sy1 + 0.5], [sx0 - 0.5, sy0, sx0 + 0.4, sy1], [sx1 - 0.4, sy0, sx1 + 0.5, sy1]]) B(m, a, b, 0, c, d, 1.2, holz(HOLZ, 3305, true));
  m.ell(6.4, 21.6, 0.9, 1.5, 1.5, 1.2, o => { o.c = mulc(P.stroh, 0.9); }); m.cyl(6.4, 21.6, 0.5, 1.7, 2.3, o => { o.c = mulc(P.stroh, 0.86); });
  m.cyl(10.2, 25, 0.8, 0.7, 1.9, lack(ROT_), o => { o.c = mulc(P.stroh, 0.9); }); m.rod([8.2, 25.8, 0.9], [9.4, 26.8, 1], 0.2, lack(GELB)); m.ell(8, 25.6, 0.9, 0.5, 0.4, 0.2, lack(GELB));
  // Schaukel
  const fy = 7.4, z1 = 10.4; for (const fx of [3.6, 17.4]) for (const dy of [-2.6, 2.6]) m.tube([fx, fy + dy, 0], [fx, fy, z1], 0.34, lack(BLAU)); m.tube([3.6, fy, z1], [17.4, fy, z1], 0.36, lack(BLAU));
  for (const [sx, c, sw] of [[7.4, ROT_, 0.9], [13.4, GELB, -0.5]]) { for (const dx of [-1, 1]) m.tube([sx + dx, fy, z1], [sx + dx, fy + sw, 2.8], 0.1, lack(IRON2, 0.6)); B(m, sx - 1.2, fy + sw - 0.5, 2.5, sx + 1.2, fy + sw + 0.5, 2.9, lack(c)); }
  // Rutsche (rutscht nach vorne)
  const rx = 24.4, py = 6.8, pz = 6.6; for (const [a, b] of [[rx - 1.6, py - 1.6], [rx + 1.6, py - 1.6], [rx - 1.6, py + 1.6], [rx + 1.6, py + 1.6]]) m.tube([a, b, 0], [a, b, pz + 3.4], 0.3, lack(BLAU));
  B(m, rx - 1.8, py - 1.8, pz - 0.4, rx + 1.8, py + 1.8, pz, holz(HOLZ, 3306)); m.hip(rx - 2.4, py - 2.4, rx + 2.4, py + 2.4, pz + 3.4, 2, 0.2, lack(ROT_, 0.3));
  for (let k = 0; k < 5; k++) m.tube([rx - 1.3, py - 1.9 - (4 - k) * 0.5, 0.8 + k * 1.3], [rx + 1.3, py - 1.9 - (4 - k) * 0.5, 0.8 + k * 1.3], 0.16, lack(IRON2, 0.6));
  for (const dx of [-1.3, 1.3]) m.tube([rx + dx, py - 4.2, 0], [rx + dx, py - 1.8, pz], 0.2, lack(BLAU));
  schraeg(m, rx - 1.2, py + 1.8, rx + 1.2, py + 12.4, pz, 1, (o, u, t) => { o.c = mulc(GELB, 0.95 + t * 0.1); o.sp = 0.6; o.sh = 40; });
  for (const dx of [-1.4, 1.4]) m.tube([rx + dx, py + 1.8, pz + 0.7], [rx + dx, py + 12.4, 1.7], 0.3, lack(ROT_)); B(m, rx - 1.4, py + 12.2, 0, rx + 1.4, py + 13.6, 1, lack(GELB, 0.5));
  // Federwippe (Ente) + Bank für die Eltern
  m.tube([19.6, 26.2, 0], [19.6, 26.2, 1.8], 0.4, lack(IRON2, 0.6)); m.ell(19.6, 26.2, 2.9, 1.1, 1.9, 1.1, lack(GELB, 0.4)); m.ell(19.6, 28, 3.9, 0.75, 0.75, 0.8, lack(GELB, 0.4)); m.ell(19.6, 28.9, 3.7, 0.4, 0.5, 0.25, lack(P.orange)); m.tube([18.6, 27, 3.6], [20.6, 27, 3.6], 0.14, lack(ROT_));
  strauch(m, 29, 3, 2.6, [P.hecke2, P.laub, P.laub2], 3307); tuff(m, 29.4, 29, 3, 5); tuff(m, 1.6, 1.8, 6, 4); });
// Musikpavillon: achteckiger Stand mit Kupferhaube, Lichterkette, Notenständern
def('fl_musikpavillon', 2, 2, 70, (m, v) => { const cx = 16, cy = 15.4, R = 10, zb = 2.2, zt = 14.6, W = lin('#f4eede');
  m.cyl(cx, cy, 11.4, 0, zb, (o, u, z, X, Y, Z) => { stoneBlocks(o, u, z, X, Y, Z + 40, 3311, 3.4, 1.1, lin('#c4b494'), lin('#a89878')); }, (o, X, Y) => { const a = Math.atan2(Y, X), d = Math.hypot(X, Y); o.c = d > 10.7 ? lin('#cfc0a0') : mulc(HOLZ, (Math.floor(a * 9) % 2 ? 0.9 : 1.03) * (0.95 + hash(Math.floor(a * 9), Math.floor(d / 3), 3312) * 0.1)); o.sp = 0.1; });
  B(m, 12.4, 26, 0, 19.6, 28.4, 1.5, mFlat(lin('#c4b494')), mFlat(lin('#d4c6a6'))); B(m, 12.4, 28.4, 0, 19.6, 30, 0.75, mFlat(lin('#c4b494')), mFlat(lin('#d4c6a6')));
  const ps = []; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + Math.PI / 8; ps.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); }
  ps.forEach((p, k) => { const q = ps[(k + 1) % 8], mid = Math.atan2((p[1] + q[1]) / 2 - cy, (p[0] + q[0]) / 2 - cx), vorn = Math.abs(mid - Math.PI / 2) < 0.3, L = (t, z) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z];
    m.tube([p[0], p[1], zb], [p[0], p[1], zt], 0.42, o => { o.c = W; o.sp = 0.2; }); m.cyl(p[0], p[1], 0.7, zb, zb + 0.8, o => { o.c = W; }); m.cyl(p[0], p[1], 0.7, zt - 0.8, zt, o => { o.c = BRASS; o.sp = 0.6; });
    if (!vorn) { m.tube(L(0, zb + 3.2), L(1, zb + 3.2), 0.3, o => { o.c = W; }); m.tube(L(0, zb + 0.8), L(1, zb + 0.8), 0.22, o => { o.c = W; }); for (let t = 0.125; t < 0.95; t += 0.125) m.tube(L(t, zb + 0.8), L(t, zb + 3.2), 0.14, o => { o.c = mulc(W, 0.9); }); }
    m.tube(L(0, zt - 0.3), L(1, zt - 0.3), 0.34, o => { o.c = W; }); m.tube(L(0, zt - 2.8), L(0.24, zt - 0.5), 0.18, o => { o.c = W; }); m.tube(L(1, zt - 2.8), L(0.76, zt - 0.5), 0.18, o => { o.c = W; });
    for (let j = 1; j <= 4; j++) { const t = j / 5, c = [P.nGelb, P.koralle, lin('#8fe0c8'), P.warm][(j + k) % 4]; m.ell(...L(t, zt - 1.1 - Math.sin(t * Math.PI) * 0.9), 0.36, 0.36, 0.4, o => { o.c = mixc(c, [1, 1, 1], 0.4); o.e = E(c, 2.2); }); } });
  m.cyl(cx, cy, 11.5, zt - 0.2, zt + 0.7, (o, u, z) => { if (z < 0.5 && (u % 2) < 0.9) { o.skip = true; return; } o.c = mulc(CREAM, 0.96); });
  kegel(m, cx, cy, 11.8, 5.2, zt + 0.7, 3.6, (o, t, k) => { const rib = Math.abs(((t / TAU * 8 + 0.5) % 1) - 0.5) > 0.45; o.c = mulc(rib ? lin('#8ccab2') : mixc(P.kupfer, P.kupferD, hash(Math.floor(t * 14), Math.floor(k * 5), 3313)), 0.92 + k * 0.12); o.sp = 0.4; o.sh = 24; });
  m.cyl(cx, cy, 5.2, zt + 4.3, zt + 5.1, o => { o.c = CREAM; }); kegel(m, cx, cy, 5.6, 0.3, zt + 5.1, 5, (o, t, k) => { const rib = Math.abs(((t / TAU * 8 + 0.5) % 1) - 0.5) > 0.43; o.c = mulc(rib ? lin('#8ccab2') : P.kupfer, 0.92 + k * 0.2); o.sp = 0.45; o.sh = 26; });
  m.tube([cx, cy, zt + 10], [cx, cy, zt + 12.4], 0.26, lack(BRASS, 0.8)); m.ell(cx, cy, zt + 12.8, 0.8, 0.8, 0.8, lack(P.gold, 0.95)); m.ell(cx, cy, zt + 10.3, 1.1, 1.1, 0.5, lack(BRASS, 0.8));
  // Notenständer, Stühle, ein Horn
  for (const [x, y] of [[12.4, 14.6], [16, 12.4], [19.6, 14.6]]) { m.tube([x, y, zb], [x, y, zb + 3.2], 0.12, lack(IRON)); B(m, x - 0.8, y - 0.1, zb + 3, x + 0.8, y + 0.1, zb + 4.2, o => { o.c = lin('#f4f0e2'); }); }
  for (const [x, y, c] of [[12.4, 12], [19.6, 12]]) { B(m, x - 0.8, y - 0.8, zb, x + 0.8, y + 0.8, zb + 1.6, lack(P.zRot, 0.2)); B(m, x - 0.8, y - 0.9, zb + 1.6, x + 0.8, y - 0.6, zb + 3.2, lack(P.zRot, 0.2)); }
  m.ell(19.6, 12, zb + 2.3, 0.85, 0.85, 0.7, lack(P.gold, 0.95)); m.rod([19.6, 12, zb + 2.4], [20.6, 12.6, zb + 3.6], 0.3, lack(BRASS, 0.9));
  for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; if (Math.abs(a - Math.PI / 2) < 0.55) continue; blume(m, cx + Math.cos(a) * 12.5, cy + Math.sin(a) * 12.5, 1.1, BLUETE[k % 6], 0.7); }
  m.light(cx, cy, zt - 2, 80, P.warm, 1.05, 'lamp'); m.light(cx, cy + 12, 6, 40, P.warm, 0.5, 'lamp'); });
// Tor (Kante +Y): Steinpfeiler mit Kugellampen, Eisenbogen, Schild PARK, kleine Buchshecken
def('fl_tor', 1, 1, 50, (m, v) => { const y = 15.6, st = (o, u, z, X, Y, Z) => stoneBlocks(o, u, z, X, Y, Z, 3321, 2.2, 1.4, lin('#c4b494'), lin('#a89878'));
  for (const x of [3, 13]) { B(m, x - 1.1, y - 1.1, 0, x + 1.1, y + 1.1, 9, st, mFlat(lin('#d4c6a6'))); B(m, x - 1.4, y - 1.4, 9, x + 1.4, y + 1.4, 9.7, mFlat(lin('#d4c6a6'))); m.tube([x, y, 9.7], [x, y, 10.6], 0.22, lack(IRON)); m.ell(x, y, 11.4, 0.95, 0.95, 0.95, o => { o.c = lin('#fff0c8'); o.e = E(P.warm, 2.4); o.sp = 0.6; }); m.light(x, y + 1, 11, 44, P.warm, 0.85, 'lamp'); }
  const arc = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; arc.push([8 - Math.cos(a) * 4.2, y, 9.4 + Math.sin(a) * 4.6]); } m.poly(arc, 0.32, lack(IRON, 0.5));
  const arc2 = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; arc2.push([8 - Math.cos(a) * 3.9, y, 8.2 + Math.sin(a) * 2.2]); } m.poly(arc2, 0.24, lack(IRON, 0.5));
  for (let k = -2; k <= 2; k++) { const a = Math.PI / 2 + k * 0.42; m.tube([8 - Math.cos(a) * 3.9, y, 8.2 + Math.sin(a) * 2.2], [8 - Math.cos(a) * 4.2, y, 9.4 + Math.sin(a) * 4.6], 0.16, lack(IRON, 0.5)); }
  m.ell(8, y, 14.6, 0.45, 0.45, 0.6, lack(P.gold, 0.9));
  B(m, 3.9, y - 0.2, 5.9, 12.1, y + 0.2, 9.4, (o, u, z) => { const e = u < 0.25 || u > 7.95 || z < 0.25 || z > 3.25; o.c = e ? BRASS : lin('#1f3a2a'); o.sp = e ? 0.7 : 0.2; });
  schrift(m, y + 0.25, 4.5, 6.4, 'PARK', 0.5, lin('#f4d470'), false); if (m.rot) schrift(m, y - 0.25, 4.5, 6.4, 'PARK', 0.5, lin('#f4d470'), true);
  for (const [a, b] of [[0.2, 1.8], [14.2, 15.8]]) B(m, a, y - 0.9, 0, b, y + 0.9, 3, (o, u, z, X, Y, Z) => { const n = hash(Math.floor(X * 2 + Y * 2), Math.floor(Z * 2), 3322); o.c = mulc(n > 0.55 ? P.hecke2 : P.hecke, 0.78 + n * 0.5); }, (o, u, z, X, Y) => { const n = hash(Math.floor(X * 2), Math.floor(Y * 2), 3323); o.c = mulc(n > 0.5 ? P.hecke2 : P.laub, 0.85 + n * 0.4); }); });
// Weidezaun (Kante +Y): Pfosten an den Kachel-Ecken und Dritteln, zwei Riegel
def('fl_zaun', 1, 1, 24, (m, v) => { const y = 16, h = 4.6, vv = v & 3, gt = v & 4, c = vv === 2 ? lin('#f2ead8') : lin('#a08a6c'), pm = (o, t, k) => { o.c = mulc(c, 0.8 + hash(Math.floor(t * 2), Math.floor(k * 9), 3331 + vv) * 0.3); };
  const riegel = (xa, xb) => { for (const z of [1.9, 3.7]) m.tube([xa, y, z], [xb, y, z + (vv === 1 && z > 3 ? -0.3 : 0)], 0.26, (o, t, k) => { o.c = mulc(c, (z > 3 ? 0.96 : 0.84) + hash(Math.floor(k * 20), 2, 3332 + vv) * 0.2); }); };
  if (gt) {   // Gatter: zwei hohe Pfosten mit Kappe, Torflügel mit Schrägstrebe, Riegel aus Eisen
    const g = lin('#c8a878'), gm = o => { o.c = g; };
    for (const x of [0, 16]) { m.tube([x, y, 0], [x, y, h], 0.42, pm); m.ell(x, y, h + 0.1, 0.5, 0.5, 0.35, o => { o.c = mulc(c, 1.08); }); } riegel(0, 3); riegel(13, 16);
    for (const x of [3, 13]) { m.tube([x, y, 0], [x, y, 6.4], 0.55, pm); m.ell(x, y, 6.7, 0.75, 0.75, 0.5, o => { o.c = mulc(c, 1.12); }); }
    for (const z of [1.2, 3, 4.8]) m.tube([3.6, y, z], [12.4, y, z], 0.26, gm); for (const x of [3.7, 12.3]) m.tube([x, y, 1], [x, y, 5], 0.26, gm); m.tube([3.7, y, 1.2], [12.3, y, 4.8], 0.24, gm);
    m.ell(12.6, y + 0.3, 3, 0.4, 0.3, 0.4, lack(IRON, 0.6)); tuff(m, 1.6, 15, 5, 3); return; }
  for (const x of [0, 5.33, 10.67, 16]) { m.tube([x, y, 0], [x, y, h], 0.42, pm); m.ell(x, y, h + 0.1, 0.5, 0.5, 0.35, o => { o.c = mulc(c, 1.08); }); }
  riegel(0, 16);
  if (vv === 3) { strauch(m, 13.6, 15.2, 1.5, [P.laub, P.laub2, P.laubH], 3333); blume(m, 2.4, 15.2, 1, P.weiss, 0.5); blume(m, 3.6, 15.4, 1.2, P.gelb, 0.5); } });

// ====================== Feld ======================
// Kulturen je Teilstück (aus FLAECHE: z.ku, z.fr) und Wuchs je Monat. Acker als Sprite: Furchen mit Pflanzen (Höhe).
// v = Furche | Kultur << 1 | Wuchs << 4 | kahl << 7 | Schnee << 8 | Muster << 9
// Kultur 0 Weizen, 1 Kartoffel, 2 Kohl, 3 Sonnenblume, 4 Karotte, 5 Kürbis · Wuchs 0 Saat, 1 Keim, 2 Wuchs, 3 voll/Blüte, 4 reif, 5 Stoppel
const KULTUR = ['weizen', 'kartoffel', 'kohl', 'sonnenblume', 'karotte', 'kuerbis'];
// je Kultur 12 Monate ab März (Frühling, Sommer, Herbst, Winter je 3)
const WUCHS = [[2, 2, 3, 3, 4, 4, 5, 5, 1, 1, 1, 1], [0, 1, 2, 3, 3, 4, 5, 5, 1, 1, 0, 0], [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 0, 0], [0, 1, 2, 2, 3, 3, 4, 4, 5, 0, 0, 0], [0, 1, 2, 3, 3, 4, 4, 5, 0, 0, 0, 0], [0, 1, 1, 2, 2, 3, 4, 4, 5, 0, 0, 0]];
// Monat im Bauernjahr 0–11 (0 = März): aus dem Spielkalender, sonst Mitte der Jahreszeit API.jz
const PHC = { S: null, day: -1, ph: 0 };
function phase() { if (API.ph != null) return API.ph; const S = window.SIM && SIM.S; if (S && S.day != null && SIM.calendar) { if (PHC.S !== S || PHC.day !== S.day) { PHC.S = S; PHC.day = S.day; PHC.ph = ((SIM.calendar().monthIndex % 12) + 12) % 12; } return PHC.ph; } return (API.jz & 3) * 3 + 1; }
def('fl_acker', 1, 1, 34, (m, v) => { const dir = v & 1, ku = (v >> 1) & 7, st = (v >> 4) & 7, kahl = (v >> 7) & 1, sn = (v >> 8) & 1, S0 = 3400 + ((v >> 9) & 1) * 40;
  const gL = lin('#92c85a'), gW = lin('#6cac40'), gY = lin('#6aa83a'), gD = lin('#3e7a2c'), gK = lin('#78b64c'), kohlC = lin('#5aa684'), kohlR = lin('#8a4a86'), ORG = lin('#e8842a');
  const saeule = (X, Y, h, c, sp, n, n2) => { for (let z = 0.6; z <= h + 1e-6; z += m.h5) { const o = m.reset(), tp = z > h - 0.6; o.c = tp ? (sn && n2 > 0.3 ? mulc(SNOW, 0.9 + n * 0.1) : c) : mulc(c, 0.64 + 0.22 * z / h); o.sp = sp; o.noH = true; m.put(X, Y, z, (n - 0.5) * 0.6, (n2 - 0.5) * 0.6, tp ? 1 : 0.35); } };
  for (let b = 0.25; b < 16; b += 0.5) for (let a = 0.25; a < 16; a += 0.5) { const X = dir ? b : a, Y = dir ? a : b, kc = (b % 4) - 2, ar = Math.abs(kc), ridge = Math.cos(kc * Math.PI / 4), row = Math.floor(b / 4), n = hash(Math.floor(a * 2), Math.floor(b * 2), S0 + 1), n2 = hash(Math.floor(a), row, S0 + 2);
    let c = null, h = 0, sp = 0.05;
    if (kahl) { if (!(ar < 0.5 && n > 0.9)) continue; c = mulc(gY, 0.8); h = 0.8; }
    else if (ku === 0) {   // Weizen: Wintersaat, im Sommer goldgelb
      if (st === 1) { if (ar > 0.7 || n < 0.3) continue; c = mulc(gL, 0.9 + n * 0.2); h = 0.9 + n2 * 0.4; }
      else if (st === 2) { if (ar > 1.6) continue; c = mulc(n > 0.5 ? gW : gL, 0.85 + n * 0.25); h = 1.5 + (1.6 - ar) * 0.3 + n * 0.5; }
      else if (st === 3) { c = mulc(mixc(gW, lin('#a8b84c'), n2 * 0.5), 0.8 + n * 0.3); h = 2.7 + ridge * 0.5 + n * 0.6; if (n > 0.9) c = lin('#cfc868'); }
      else if (st === 4) { c = mulc(n > 0.6 ? WHEAT : WHEAT2, 0.72 + n * 0.24 + ridge * 0.18); if (n2 > 0.8) c = mixc(c, lin('#c8a058'), 0.4); h = 2.8 + ridge * 0.7 + n * 0.7; if (n > 0.95) c = mulc(WHEAT, 1.25); }
      else if (st === 5) { if (ar > 0.6 || n < 0.5) continue; c = mulc(P.stroh, 0.75 + n * 0.3); h = 0.7 + n * 0.4; } else continue; }
    else if (ku === 1) { const d = Math.hypot((a % 2.667) - 1.333, kc * 0.9);   // Kartoffel: Stauden auf dem Damm, weiße Blüte
      if (st === 1) { if (d > 0.55) continue; c = mulc(gL, 0.95); h = 0.9; }
      else if (st === 2) { if (d > 1) continue; c = mulc(n > 0.7 ? gY : gD, 0.8 + n * 0.4); h = 1 + (1 - d) * 0.9; }
      else if (st === 3) { if (d > 1.25) continue; c = mulc(n > 0.7 ? gY : gD, 0.8 + n * 0.4); h = 1.2 + (1.25 - d); if (n > 0.7 && d < 1.05) c = row & 1 ? lin('#e6d8f4') : lin('#f8f6f2'); }
      else if (st === 4) { if (d > 1.15) continue; c = mulc(n > 0.5 ? lin('#a89a48') : lin('#74803a'), 0.8 + n * 0.3); h = 0.9 + (1.15 - d) * 0.6; }
      else if (st === 5) { if (!(n > 0.94 && ar < 1.1)) continue; c = lin('#d0aa6a'); h = 0.8; sp = 0.2; } else continue; }
    else if (ku === 2) { const pi = Math.floor(a / 3.2), d = Math.hypot((a % 3.2) - 1.6, kc), rot = hash(pi, row, S0 + 4) > 0.72, base = rot ? kohlR : kohlC, r = [0, 0.5, 0.8, 1.15, 1.42, 0][st];   // Kohl: Köpfe, dazwischen Rotkohl
      if (st === 5) { const rest = hash(pi, row, S0 + 5); if (rest > 0.8 && d < 1.2) { c = mulc(d < 0.5 ? mixc(base, lin('#e0f0d0'), 0.4) : base, 0.82 + n * 0.3); h = 0.6 + (1.2 - d) * 1.3; } else if (d < 0.45 && rest > 0.3) { c = lin('#9aa66a'); h = 0.8; } else continue; }
      else { if (!r || d > r) continue; c = mulc(d < r * 0.45 && st >= 3 ? mixc(base, lin('#e0f0d0'), rot ? 0.25 : 0.5) : n > 0.7 ? mulc(base, 0.8) : base, 0.84 + n * 0.28); h = 0.6 + (r - d) * 1.3; sp = 0.12; } }
    else if (ku === 3) { const pi = Math.floor(a / 4), d = Math.hypot((a % 4) - 2, kc), hp = hash(pi, row, S0 + 6);   // Sonnenblume
      if (st === 1) { if (d > 0.45) continue; c = mulc(gL, 0.95); h = 1.2; }
      else if (st === 2) { if (d > 0.8) continue; c = mulc(n > 0.5 ? gY : gD, 0.85 + n * 0.3); h = d < 0.4 ? 2.8 + hp : 1.6; }
      else if (st === 3) { if (d > 1) continue; c = mulc(n > 0.5 ? gY : gD, 0.85 + n * 0.3); h = d < 0.45 ? 4.2 + hp * 1.2 : 2.2 + n; }
      else if (st === 4) { if (d > 0.85) continue; c = mulc(n > 0.5 ? lin('#8a8a40') : lin('#6a7034'), 0.85 + n * 0.3); h = d < 0.45 ? 4 + hp : 1.8 + n * 0.6; }
      else if (st === 5) { if (d > 0.4 || hp < 0.25) continue; c = lin('#8a7440'); h = 1; } else continue; }
    else if (ku === 4) { if (Math.abs(ar - 0.7) > 0.36) continue;   // Karotte: zwei feine Reihen je Damm
      if (st === 1) { if (n < 0.55) continue; c = mulc(gL, 0.95); h = 0.8; }
      else if (st === 2) { if (n < 0.3) continue; c = mulc(gK, 0.8 + n * 0.35); h = 1.1 + n2 * 0.5; }
      else if (st === 3 || st === 4) { if (n < 0.12) continue; c = mulc(gK, (st === 4 ? 0.74 : 0.82) + n * 0.34); h = 1.5 + n * 0.7; if (st === 4 && n < 0.24) { c = ORG; h = 0.9; sp = 0.2; } }
      else if (st === 5) { if (n > 0.93) { c = mulc(gK, 0.8); h = 0.9; } else if (n < 0.03) { c = ORG; h = 0.8; } else continue; } else continue; }
    else { const pi = Math.floor((a + (row & 1) * 2) / 4), d = Math.hypot(((a + (row & 1) * 2) % 4) - 2, kc * 0.8);   // Kürbis: Ranken, gelbe Blüten, im Herbst die Früchte (unten)
      if (st === 1) { if (d > 0.5) continue; c = mulc(gL, 0.95); h = 0.9; }
      else if (st === 2) { if (d > 1.5) continue; c = mulc(n > 0.6 ? lin('#4f8f38') : gD, 0.8 + n * 0.35); h = 0.8 + n * 0.5; }
      else if (st === 3) { if (d > 1.95) continue; c = mulc(n > 0.6 ? lin('#4f8f38') : gD, 0.8 + n * 0.35); h = 0.8 + n * 0.6; if (n > 0.94) { c = lin('#f6c820'); h = 1.4; } }
      else if (st === 4) { if (d > 1.8 || n < 0.3) continue; c = mulc(n > 0.7 ? lin('#9a9440') : lin('#4f7f38'), 0.8 + n * 0.3); h = 0.7 + n * 0.4; }
      else if (st === 5) { if (d > 1.6 || n < 0.82) continue; c = mulc(lin('#8a7440'), 0.8 + n * 0.3); h = 0.7; } else continue; }
    saeule(X, Y, h, c, sp, n, n2); }
  if (kahl) return;
  // Blütenköpfe und Früchte als runde Körper
  if (ku === 3 && (st === 3 || st === 4)) for (let row = 0; row < 4; row++) for (let pi = 0; pi < 4; pi++) { const a = pi * 4 + 2, b = row * 4 + 2, X = dir ? b : a, Y = dir ? a : b, hp = hash(pi, row, S0 + 6), z = (st === 3 ? 4.2 + hp * 1.2 : 4 + hp) + 0.7;
    if (st === 3) m.ell(X + 0.2, Y + 0.3, z, 1.2, 1.2, 0.85, (o, t, p) => { o.c = p < 0.62 ? lin('#5a3a1a') : mulc(lin('#f6c820'), 0.92 + hash(Math.floor(t * 5), pi, 7) * 0.16); o.sp = 0.15; o.noH = true; });
    else m.ell(X + 0.3, Y + 0.5, z - 0.9, 0.85, 0.85, 0.7, (o, t, p) => { o.c = p < 0.9 ? lin('#4a3018') : lin('#a08a48'); o.noH = true; }); }
  if (ku === 5 && (st === 4 || st === 5)) for (let row = 0; row < 4; row++) for (let pi = 0; pi < 4; pi++) { const hp = hash(pi, row, S0 + 8); if (st === 5 && hp < 0.6) continue; const a = ((pi * 4 + 2.6 - (row & 1) * 2) % 16 + 16) % 16, b = row * 4 + 2.3, X = dir ? b : a, Y = dir ? a : b, r = 1.05 + hp * 0.4, col = hp > 0.85 ? lin('#e8c040') : ORG;
    m.ell(X, Y, r * 0.85, r, r, r * 0.82, (o, t, p) => { o.c = mulc(col, (Math.floor(t * 8 / TAU + 8) % 2 ? 0.84 : 1.04) * (sn && p < 0.7 ? 0 : 1)); if (sn && p < 0.7) o.c = mulc(SNOW, 0.95); o.sp = 0.3; o.noH = true; });
    m.ell(X, Y, r * 1.7, 0.3, 0.3, 0.35, o => { o.c = lin('#5a6a2a'); o.noH = true; }); } });
// Vogelscheuche: Strohhut, kariertes Hemd, eine Krähe auf dem Arm
def('fl_vogelscheuche', 1, 1, 44, (m, v) => { const x = 8, y = 8, hemd = pick(v, [P.rot, lin('#2f6ac0'), P.senf, P.zGruen]);
  m.tube([x, y, 0], [x, y, 12.6], 0.32, o => { o.c = HOLZD; }); m.tube([x - 4.4, y, 9.4], [x + 4.4, y, 9.4], 0.3, o => { o.c = HOLZD; });
  B(m, x - 1.9, y - 0.8, 5.6, x + 1.9, y + 0.8, 10, (o, u, z) => { o.c = mulc(hemd, (Math.floor(u * 1.4) + Math.floor(z * 1.4)) % 2 ? 0.8 : 1.05); });
  for (const s of [-1, 1]) { m.tube([x + s * 1.9, y, 9.5], [x + s * 4, y, 9.2], 0.7, (o, t, k) => { o.c = mulc(hemd, Math.floor(k * 5) % 2 ? 0.8 : 1.05); }); for (let k = 0; k < 4; k++) m.rod([x + s * 4, y, 9.2], [x + s * (5 + (k % 2) * 0.4), y + (k - 1.5) * 0.4, 8.4 - (k % 2) * 0.5], 0.14, o => { o.c = P.stroh; }); }
  for (let k = 0; k < 7; k++) m.rod([x + (k - 3) * 0.55, y, 5.7], [x + (k - 3) * 0.75, y + (k % 2 ? 0.3 : -0.3), 4.2 - (k % 3) * 0.3], 0.16, o => { o.c = mulc(P.stroh, 0.9 + (k % 2) * 0.15); });
  m.ell(x, y, 11.5, 1.35, 1.3, 1.4, (o, t, p) => { o.c = mulc(lin('#e2c890'), 0.95); }); for (const s of [-0.55, 0.55]) { const o = m.reset(); o.c = P.schwarz; o.bias = 0.6; m.put(x + s, y + 1.3, 11.8, 0, 1, 0); }
  m.cyl(x, y, 2.5, 12.5, 12.8, o => { o.c = mulc(P.stroh, 0.8); }, o => { o.c = mulc(P.stroh, 0.95); }); kegel(m, x, y, 1.4, 0.5, 12.8, 1.7, (o, t, k) => { o.c = k < 0.25 ? P.rot : mulc(P.stroh, 0.9 + k * 0.1); });
  m.ell(x - 3.4, y, 10.5, 0.75, 0.6, 0.6, o => { o.c = P.schwarz; o.sp = 0.3; }); m.ell(x - 3.9, y + 0.3, 11.1, 0.42, 0.42, 0.42, o => { o.c = P.schwarz; }); m.ell(x - 4.3, y + 0.6, 11, 0.28, 0.2, 0.15, o => { o.c = P.senf; }); });
function fass(m, x, y, r, h, deckel) { m.cyl(x, y, r, 0, h, (o, u, z) => { const band = Math.abs(z - h * 0.22) < 0.3 || Math.abs(z - h * 0.78) < 0.3; o.c = band ? IRON2 : mulc(P.holzM, 0.82 + (Math.floor(u * 1.3) % 2) * 0.2); o.sp = band ? 0.4 : 0.08; }, (o, X, Y) => { if (deckel) { o.c = mulc(P.holzM, Math.hypot(X, Y) > r - 0.5 ? 0.7 : 0.9 + (Math.floor(X * 1.2) % 2) * 0.12); return; } if (Math.hypot(X, Y) > r - 0.5) { o.c = mulc(P.holzM, 0.7); return; } wasserM(r)(o, X, Y); }); }
function giesskanne(m, x, y, c) { m.cyl(x, y, 1, 0, 2, lack(c, 0.6), o => { o.c = lin('#1c2024'); }); m.rod([x + 0.8, y, 0.8], [x + 2.3, y, 2.4], 0.22, lack(c, 0.6)); m.ell(x + 2.4, y, 2.5, 0.4, 0.4, 0.3, lack(mulc(c, 0.8), 0.6)); m.poly([[x - 0.9, y, 0.6], [x - 1.7, y, 1.6], [x - 0.9, y, 2.3]], 0.16, lack(mulc(c, 0.8), 0.6)); }
def('fl_wasserfass', 1, 1, 34, (m, v) => { fass(m, 7, 8, 2.5, 5.2);
  m.tube([11, 7, 0], [11, 7, 7.4], 0.36, lack(lin('#3e6e58'), 0.4)); m.ell(11, 7, 7.9, 0.6, 0.6, 0.6, lack(lin('#3e6e58'), 0.4)); m.rod([11, 7, 6.4], [9.2, 7.6, 5.9], 0.28, lack(lin('#3e6e58'), 0.4)); m.rod([11, 7, 7.4], [13.4, 6.4, 8.6], 0.2, lack(IRON, 0.5));
  giesskanne(m, 11.4, 11.4, lin('#4a8a6a')); m.tube([4.2, 11.6, 0], [4.6, 10.2, 6.6], 0.18, o => { o.c = HOLZ; }); B(m, 3.8, 11.4, 0, 4.8, 11.9, 1.2, lack(P.blechD, 0.5)); tuff(m, 3.2, 4.2, 4, 3); });
const strohM = s => (o, a, k) => { const n = hash(Math.floor(a * 5), Math.floor(k * 2), s); o.c = mulc(n > 0.6 ? P.stroh : lin('#c8a850'), 0.8 + n * 0.3); o.dn = [0, (n - 0.5) * 0.5, (n - 0.5) * 0.5]; };
function sack(m, x, y, c, s) { m.ell(x, y, 1.3 * s, 1.15 * s, 1 * s, 1.35 * s, (o, t, p, X, Y, Z) => { o.c = mulc(c, 0.86 + hash(Math.floor(X * 2), Math.floor(Z * 2), 3414) * 0.2); }); m.ell(x, y, 2.75 * s, 0.5 * s, 0.5 * s, 0.35 * s, o => { o.c = mulc(c, 0.7); }); }
function schubkarre(m, x, y, c) { const w = holz(HOLZ, 3415, true);
  walze(m, x - 0.3, x + 0.3, y + 3.6, 1.1, 1.1, o => { o.c = lin('#2a2c30'); }, (o, d) => { o.c = d < 0.45 ? IRON2 : lin('#2a2c30'); });
  B(m, x - 1.7, y - 2.4, 1.6, x + 1.7, y + 2.2, 3.2, lack(c, 0.3), (o, u, vv) => { const e = u < 0.4 || vv < 0.4 || u > 3 || vv > 4.2; o.c = e ? mulc(c, 0.8) : mulc(C.soil, 0.9 + hash(Math.floor(u * 2), Math.floor(vv * 2), 3416) * 0.3); });
  for (const s of [-1, 1]) { m.tube([x + s * 1.5, y - 2.2, 2.2], [x + s * 1.9, y - 5, 3], 0.2, w); m.tube([x + s * 1.3, y - 2, 0], [x + s * 1.3, y - 2, 1.6], 0.2, lack(IRON, 0.4)); m.tube([x + s * 0.5, y + 3.6, 1.1], [x + s * 1.2, y + 2, 1.8], 0.16, lack(IRON, 0.4)); } }
// Hof-Ecke am Feld, je Jahreszeit: v = Variante | Jahreszeit << 2 (Frühling Saatsäcke + Schubkarre, Sommer Kisten + Gießkanne, Herbst Heuballen, Winter Ballen im Schnee)
def('fl_heuballen', 1, 1, 30, (m, v) => { const jz = (v >> 2) & 3, vv = v & 3, end = (o, d, an) => { const sp = (d * 2.2 + an / TAU * 1) % 1; o.c = mulc(sp < 0.3 ? lin('#b8963c') : P.stroh, 0.9 + hash(Math.floor(d * 3), Math.floor(an * 3), 3411) * 0.14); };
  if (jz === 0) { schubkarre(m, 6, 8.6, lin('#3e8a5a')); sack(m, 11.4, 6.4, lin('#d8c8a0'), 1); sack(m, 12.6, 9, lin('#c8b488'), 0.85); if (vv & 1) sack(m, 10.2, 10.6, lin('#d8c8a0'), 0.7); }
  else if (jz === 1) { kiste(m, 3.4, 5.2, 0, 4, 3.2, 1.7, [P.rot, lin('#d8402c'), P.orange], 3417); kiste(m, 8, 6, 0, 4, 3.2, 1.7, [lin('#6aa83a'), lin('#8ab850')], 3418); if (vv & 1) kiste(m, 5.4, 5.6, 1.7, 4, 3, 1.5, [P.gelb, P.orange], 3419); giesskanne(m, 11, 11.6, lin('#4a8a6a')); eimer(m, 4.6, 11.4, P.blech); }
  else { const sn = jz === 3 && !(v & 4096), sm = s => (o, a, k) => { strohM(s)(o, a, k);   /* 28-WINTER */ if (sn && Math.sin(a) > 0.55) { o.c = mulc(SNOW, 0.94); o.dn = null; } };
    walze(m, 5.6, 10.4, 8, 3, 3, sm(3412), end); if (vv & 2) walze(m, 6, 10.8, 13, 1.9, 1.9, sm(3413), end); if (vv & 1 && !sn) { m.tube([12.6, 5, 0], [12.2, 6.6, 7.4], 0.2, o => { o.c = HOLZ; }); for (let k = -1; k <= 1; k++) m.rod([12.2, 6.6, 7.4], [12.2 + k * 0.5, 7.4, 6.4], 0.12, lack(IRON2, 0.5)); } } });
// Leiterwagen (Stufe 4): Heuwagen mit Leitern, hohen Rädern und Deichsel
def('fl_leiterwagen', 1, 1, 40, (m, v) => { const w = holz(lin('#8a6a48'), 3421, true), x0 = 3, x1 = 13, y0 = 5.6, y1 = 10.4, zb = 3;
  for (const x of [x0 + 1.6, x1 - 1.6]) m.tube([x, y0 - 0.6, 2.1], [x, y1 + 0.6, 2.1], 0.3, o => { o.c = HOLZD; });
  const rad = (cx, y, ny) => { for (let a = 0; a < TAU; a += 0.06) for (const r of [2.1, 1.85]) { const o = m.reset(); o.c = lin('#3a2c22'); o.bias = 0.2; m.put(cx + Math.cos(a) * r, y, 2.1 + Math.sin(a) * r, 0, ny, 0); } for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; for (let r = 0; r < 1.9; r += 0.3) { const o = m.reset(); o.c = lin('#b08a5a'); o.bias = 0.2; m.put(cx + Math.cos(a) * r, y, 2.1 + Math.sin(a) * r, 0, ny, 0); } } };
  for (const x of [x0 + 1.6, x1 - 1.6]) { rad(x, y1 + 0.6, 1); rad(x, y0 - 0.6, -1); }
  B(m, x0, y0, zb, x1, y1, zb + 0.6, w);
  for (const [y, ny] of [[y1, 1], [y0, -1]]) { for (let x = x0; x <= x1 + 0.01; x += 2) m.tube([x, y, zb + 0.6], [x, y + ny * 0.9, zb + 4.4], 0.2, o => { o.c = HOLZ; }); m.tube([x0, y + ny * 0.9, zb + 4.4], [x1, y + ny * 0.9, zb + 4.4], 0.24, o => { o.c = HOLZ; }); m.tube([x0, y + ny * 0.45, zb + 2.5], [x1, y + ny * 0.45, zb + 2.5], 0.18, o => { o.c = HOLZ; }); }
  for (const [dx, dz, r] of [[0, 2.4, 3], [-2.4, 1.9, 2.4], [2.4, 2, 2.5]]) m.ell(8 + dx, 8, zb + dz, r, 2.3, r * 0.7, (o, t, p, X, Y, Z) => { const n = hash(Math.floor(X * 2), Math.floor(Y * 2 + Z * 2), 3422); o.c = mulc(n > 0.6 ? P.stroh : lin('#c8a850'), 0.8 + n * 0.32); o.dn = [(n - 0.5) * 0.8, 0, 0]; });
  m.tube([x1, 8, zb], [15.6, 8, 0.6], 0.24, o => { o.c = HOLZD; }); m.rod([8.6, 9.6, zb + 4], [10.4, 12.6, zb + 6.6], 0.16, o => { o.c = HOLZ; }); });
// kleine Figur im Punkt-Stil (Marktleute, Musikant): ~11 Punkte hoch, schaut nach +Y
function figur(m, x, y, f) { const haut = f.haut || lin('#e8b890'), hose = f.hose || lin('#4a5a78'), hemd = f.hemd || P.weiss, haar = f.haar || lin('#5a3a22'), z0 = f.z0 || 0, zb = z0 + 4.2;
  for (const s of [-0.65, 0.65]) { m.tube([x + s, y, z0 + 0.4], [x + s, y, zb], 0.52, o => { o.c = hose; }); m.ell(x + s, y + 0.3, z0 + 0.4, 0.5, 0.75, 0.4, o => { o.c = lin('#3a2a20'); }); }
  B(m, x - 1.25, y - 0.75, zb, x + 1.25, y + 0.75, zb + 4, (o, u, z, X, Y, Z, fc) => { o.c = f.schuerze && fc === 'y' && u > 0.3 && u < 2.2 && z < 3.2 ? f.schuerze : mulc(hemd, fc === 'x' ? 0.88 : 1); }, o => { o.c = hemd; });
  for (const s of [-1, 1]) { const a = f.arme ? f.arme[s < 0 ? 0 : 1] : [0.3, 1.3]; m.tube([x + s * 1.5, y, zb + 3.6], [x + s * 1.75, y + a[0], zb + a[1]], 0.42, o => { o.c = mulc(hemd, 0.92); }); m.ell(x + s * 1.75, y + a[0], zb + a[1], 0.45, 0.45, 0.45, o => { o.c = haut; }); }
  m.ell(x, y, zb + 5.3, 1.2, 1.2, 1.3, (o, t, p, X, Y, Z) => { o.c = Z > zb + 5.85 || Y < y - 0.35 ? haar : haut; });
  for (const s of [-0.5, 0.5]) { const o = m.reset(); o.c = lin('#2a2018'); o.bias = 0.6; o.fine = true; m.put(x + s, y + 1.2, zb + 5.4, 0, 1, 0); }
  if (f.hut) { m.cyl(x, y - 0.3, 1.5, zb + 6.2, zb + 6.4, o => { o.c = mulc(f.hut, 0.8); }, o => { o.c = f.hut; }); m.cyl(x, y - 0.3, 1.05, zb + 6.4, zb + 7.2, (o, u, z) => { o.c = z < 0.35 ? (f.band || P.rot) : mulc(f.hut, 0.9); }, o => { o.c = f.hut; }); } }

// ====================== Weide ======================
// Kuh: s = Größe (Kalb 0,6). Steht längs der Y-Achse, Kopf bei +Y.
function kuh(m, x, y, v, s) { s = s || 1; if (window.WART && WART.figPx < 9.5) s *= 0.85; /* 47-MASS */ const vv = v & 3, braun = vv === 1 || vv === 2, dk = braun ? lin('#8a4e2a') : lin('#22201e'), gras = vv === 3;
  const fell = q => (o, t, p, X, Y, Z) => { const n = vnoise(X * 0.75 / s + q, (Y + Z) * 0.75 / s, 3501 + vv * 9); o.c = vv === 2 ? mulc(dk, 0.92 + n * 0.2) : n > 0.5 ? dk : lin('#f0ece2'); o.sp = 0.1; };
  for (const [lx, ly] of [[-1.1, -2.6], [1.1, -2.6], [-1.1, 2.4], [1.1, 2.4]]) { m.tube([x + lx * s, y + ly * s, 0.5 * s], [x + lx * s, y + ly * s, 3.6 * s], 0.5 * s, o => { o.c = vv === 2 ? dk : lin('#e8e2d6'); }); m.cyl(x + lx * s, y + ly * s, 0.55 * s, 0, 0.6 * s, o => { o.c = lin('#2a2420'); }); }
  m.ell(x, y, 4.7 * s, 1.95 * s, 3.9 * s, 2.05 * s, fell(0)); if (s > 0.8) m.ell(x, y - 2.4 * s, 2.9 * s, 0.85 * s, 0.8 * s, 0.6 * s, o => { o.c = P.rosa; });
  m.rod([x, y - 3.8 * s, 5.4 * s], [x + 0.3 * s, y - 4.3 * s, 2.4 * s], 0.22 * s, o => { o.c = dk; }); m.ell(x + 0.3 * s, y - 4.3 * s, 2.2 * s, 0.35 * s, 0.35 * s, 0.45 * s, o => { o.c = dk; });
  const hz = (gras ? 2.6 : 5.6) * s, hy = y + (gras ? 4.6 : 4.4) * s;
  m.rod([x, y + 3 * s, 5 * s], [x, hy - 0.4 * s, hz], 1.1 * s, fell(3)); m.ell(x, hy, hz, 1.15 * s, 1.45 * s, 1.2 * s, (o, t, p, X, Y, Z) => { o.c = Math.abs(X - x) < (vv === 0 || vv === 3 ? 0.45 : 0.6) * s ? lin('#f0ece2') : dk; });
  m.ell(x, hy + 1.2 * s, hz - 0.5 * s, 0.8 * s, 0.7 * s, 0.65 * s, o => { o.c = lin('#e8b0a8'); });
  for (const sd of [-1, 1]) { m.ell(x + sd * 1.3 * s, hy - 0.5 * s, hz + 0.6 * s, 0.6 * s, 0.3 * s, 0.35 * s, o => { o.c = dk; }); if (s > 0.8) m.rod([x + sd * 0.7, hy - 0.4, hz + 1], [x + sd * 1.1, hy - 0.2, hz + 1.9], 0.18, o => { o.c = CREAM; }); const o = m.reset(); o.c = P.schwarz; o.bias = 0.6; m.put(x + sd * 0.75 * s, hy + 1 * s, hz + 0.3 * s, sd * 0.6, 0.8, 0.2); }
  if (s > 0.8 && (v & 32)) { m.tube([x - 0.9, hy - 1.2, hz - 1], [x + 0.9, hy - 1.2, hz - 1], 0.22, o => { o.c = P.rot; }); m.ell(x, hy - 0.6, hz - 1.7, 0.42, 0.42, 0.5, lack(BRASS, 0.9)); } }
// v = Fell (0–3) | Versatz << 2 | mit Kalb (16) | Glocke (32) | mittig am Zaun (64)
def('fl_kuh', 1, 1, 30, (m, v) => { const mi = v & 64, [ox, oy] = mi ? [0, 0] : VERS[(v >> 2) & 3], kalb = v & 16;
  kuh(m, 8 + ox * 0.8 - (kalb ? 1.6 : 0), (mi ? 7.2 : 7.4) + oy * 0.8, v, 1); if (kalb) kuh(m, 11.6 + (mi ? 0 : ox * 0.3), 8.6, (v & 3) === 2 ? 1 : v & 3, 0.58); });
function schaf(m, x, y, s, schwarz) { s = (s || 1) * (window.WART && WART.figPx < 9.5 ? 0.72 : 1); /* 47-MASS */ const wo = schwarz ? lin('#3a342e') : lin('#f0ead8'), dk = schwarz ? lin('#1e1a18') : lin('#3a302a');
  for (const [lx, ly] of [[-0.9, -1.6], [0.9, -1.6], [-0.9, 1.5], [0.9, 1.5]]) m.tube([x + lx * s, y + ly * s, 0], [x + lx * s, y + ly * s, 2.2 * s], 0.32 * s, o => { o.c = dk; });
  m.ell(x, y, 3.3 * s, 1.75 * s, 2.65 * s, 1.75 * s, (o, t, p, X, Y, Z) => { const n = hash(Math.floor(X * 2), Math.floor(Y * 2 + Z * 2), 3511); o.c = mulc(wo, 0.84 + n * 0.22); o.dn = [(n - 0.5) * 1.1, (hash(Math.floor(Z * 2), Math.floor(X * 2), 3512) - 0.5) * 1.1, 0]; });
  m.ell(x, y + 2.9 * s, 3.7 * s, 0.8 * s, 1.05 * s, 0.85 * s, o => { o.c = dk; }); m.ell(x, y + 2.3 * s, 4.5 * s, 0.9 * s, 0.7 * s, 0.6 * s, o => { o.c = mulc(wo, 1.04); });
  for (const sd of [-1, 1]) m.ell(x + sd * 0.95 * s, y + 2.6 * s, 4 * s, 0.45 * s, 0.25 * s, 0.25 * s, o => { o.c = dk; }); m.ell(x, y - 2.6 * s, 3.6 * s, 0.4 * s, 0.4 * s, 0.4 * s, o => { o.c = wo; }); }
// v = Art (0–3) | Versatz << 2 | mit Lamm (16) | mittig am Zaun (64)
def('fl_schaf', 1, 1, 26, (m, v) => { const vv = v & 3, mi = v & 64, [ox, oy] = mi ? [0, 0] : VERS[(v >> 2) & 3]; schaf(m, 8 + ox * 0.8, 7.6 + oy * 0.8, vv === 2 ? 0.92 : 1, vv === 3); if (vv === 2 || (v & 16)) schaf(m, 11.6 + (mi ? 0 : ox * 0.5), 10.4, 0.62, false); });
def('fl_traenke', 1, 1, 26, (m, v) => { const x0 = 3.4, x1 = 12.6, y0 = 6.4, y1 = 9.6;
  for (const x of [x0 + 0.8, x1 - 0.8]) B(m, x - 0.4, y0 - 0.3, 0, x + 0.4, y1 + 0.3, 1.2, holz(HOLZD, 3521));
  B(m, x0, y0, 1.2, x1, y1, 3.1, holz(HOLZ, 3522, true), (o, u, vv) => { const e = u < 0.5 || vv < 0.5 || u > x1 - x0 - 0.5 || vv > y1 - y0 - 0.5; if (e) { o.c = mulc(HOLZ, 0.9); return; } wasserM(3)(o, u, vv); });
  m.ell(13.6, 11.6, 0.5, 1, 0.9, 0.7, o => { o.c = lin('#f2f0ea'); o.sp = 0.3; }); tuff(m, 2.4, 11, 2, 3); });
// Heuraufe: Gestell mit Heu, daneben ein Leckstein auf dem Pfahl
def('fl_heuraufe', 1, 1, 30, (m, v) => { const x0 = 3.6, x1 = 12.4, y = 7.6, pf = o => { o.c = HOLZD; };
  for (const x of [x0, x1]) { m.tube([x, y - 2, 0], [x, y + 0.2, 5.6], 0.34, pf); m.tube([x, y + 2, 0], [x, y - 0.2, 5.6], 0.34, pf); }
  m.tube([x0, y - 1.9, 5.2], [x1, y - 1.9, 5.2], 0.26, pf); m.tube([x0, y + 1.9, 5.2], [x1, y + 1.9, 5.2], 0.26, pf); m.tube([x0, y, 2.6], [x1, y, 2.6], 0.26, pf);
  for (let x = x0 + 1.1; x < x1; x += 1.1) for (const s of [-1, 1]) m.rod([x, y, 2.6], [x, y + s * 1.9, 5.2], 0.13, o => { o.c = HOLZ; });
  for (const [dx, r] of [[-2.4, 1.9], [0, 2.2], [2.4, 1.9]]) m.ell(8 + dx, y, 5, r, 1.5, 1.5, (o, t, p, X, Y, Z) => { const n = hash(Math.floor(X * 2), Math.floor(Y * 2 + Z * 2), 3541); o.c = mulc(n > 0.6 ? P.stroh : lin('#b8a04a'), 0.8 + n * 0.34); o.dn = [(n - 0.5) * 0.9, (n - 0.5) * 0.5, 0]; });
  m.tube([13.8, 11.6, 0], [13.8, 11.6, 3], 0.32, pf); B(m, 13.1, 10.9, 3, 14.5, 12.3, 4.2, o => { o.c = lin('#f0d8d0'); o.sp = 0.3; }); if (v & 1) tuff(m, 3, 12, 6, 3); });
// Milchkannen am Melkschemel, Eimer
function kanne(m, x, y, s) { m.cyl(x, y, 1 * s, 0, 2.6 * s, (o, u, z) => { o.c = mulc(P.blech, z < 0.4 || Math.abs(z - 1.9 * s) < 0.3 ? 0.78 : 1); o.sp = 0.6; o.sh = 30; }); kegel(m, x, y, 1 * s, 0.55 * s, 2.6 * s, 0.7 * s, lack(P.blech, 0.6)); m.cyl(x, y, 0.62 * s, 3.3 * s, 3.8 * s, lack(P.blechD, 0.6), lack(P.blech, 0.7)); }
def('fl_milchkannen', 1, 1, 26, (m, v) => { kanne(m, 6, 7, 1); kanne(m, 8.6, 6.2, 1); kanne(m, 7.6, 9.4, 0.8);
  m.cyl(11.6, 9.6, 1.3, 1.6, 2, o => { o.c = HOLZD; }, o => { o.c = HOLZ; }); for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.4; m.tube([11.6 + Math.cos(a) * 0.5, 9.6 + Math.sin(a) * 0.5, 1.6], [11.6 + Math.cos(a) * 1.1, 9.6 + Math.sin(a) * 1.1, 0], 0.2, o => { o.c = HOLZD; }); }
  if (v & 1) eimer(m, 4.2, 10.6, P.blech); else tuff(m, 4, 11, 3, 3); });
// Unterstand: offener Holzschuppen (offen nach +Y) mit Pultdach, Heuraufe und Trog
def('fl_unterstand', 2, 2, 56, (m, v) => { const x0 = 4, x1 = 28, y0 = 5, y1 = 20, zh = 8.4, zv = 12.2, wd = holz(lin('#8a6a48'), 3531, false);
  gnd(m, 3, 4, 29, 30, (o, u, vv, X, Y) => { const n = hash(Math.floor(X * 2), Math.floor(Y * 2), 3532), d = Math.hypot((X - 16) / 12.5, (Y - 17) / 12); if (d > 1 + (n - 0.5) * 0.3) { o.skip = true; return; } o.c = Y < 20.4 && n > 0.45 ? mulc(P.stroh, 0.82 + n * 0.25) : mulc(mixc(C.dirt, C.dirt2, n), 0.95); });
  B(m, x0, y0, 0, x1, y0 + 0.6, zh, wd); B(m, x0, y0, 0, x0 + 0.6, y1 - 3, zh + 2, wd); B(m, x1 - 0.6, y0, 0, x1, y1 - 3, zh + 2, wd);
  for (const x of [x0 + 0.4, 16, x1 - 0.4]) m.tube([x, y1, 0], [x, y1, zv - 0.2], 0.55, o => { o.c = HOLZD; });
  m.tube([x0, y1, zv - 0.5], [x1, y1, zv - 0.5], 0.5, o => { o.c = HOLZD; });
  schraeg(m, x0 - 1.2, y0 - 1.4, x1 + 1.2, y1 + 1.6, zh - 0.4, zv + 0.5, (o, u, t, X, Y) => slate(o, t * 17, u, X, Y, 3533, P.zBraun, P.zBraun2, P.zBraun3, 0.08));
  Q(m, 'y', y1 + 1.6, x0 - 1.2, x1 + 1.2, zv - 0.2, zv + 0.5, o => { o.c = mulc(P.zBraun2, 0.8); }); m.wallX(x1 + 1.2, y0 - 1.4, y1 + 1.6, zh - 1.1, zh - 0.4, (o, u, z, X, Y) => { o.c = mulc(P.zBraun2, 0.8); });
  // Heuraufe an der Rückwand, Trog, Strohballen
  B(m, 7, y0 + 0.8, 3, 14, y0 + 2.4, 5.6, (o, u, z) => { o.c = (u % 1) < 0.35 ? HOLZD : mulc(P.stroh, 0.85 + hash(Math.floor(u * 2), Math.floor(z * 2), 3534) * 0.25); }, o => { o.c = P.stroh; });
  B(m, 19, 9, 0.8, 26, 11.4, 2.6, holz(HOLZ, 3535, true), (o, u, vv) => { const e = u < 0.5 || vv < 0.5 || u > 6.5 || vv > 1.9; if (e) { o.c = mulc(HOLZ, 0.9); return; } wasserM(2)(o, u, vv); });
  walze(m, 7, 11, 14, 2.2, 2.2, strohM(3536), (o, d, an) => { o.c = mulc(((d * 2.2 + an / TAU) % 1) < 0.3 ? lin('#b8963c') : P.stroh, 0.95); });
  m.ell(24.6, 26, 0.5, 1, 0.9, 0.7, o => { o.c = lin('#f2f0ea'); o.sp = 0.3; }); m.light(16, 14, zh - 1, 36, P.warm, 0.35, 'lamp');
  m.tube([16, y1, zv - 1.6], [16, y1 + 0.2, zv - 2.6], 0.12, lack(IRON)); m.ell(16, y1 + 0.2, zv - 3, 0.5, 0.5, 0.55, o => { o.c = lin('#fff0c8'); o.e = E(P.warm, 1.8); }); });

// ====================== Forst ======================
const LAUBF = [[P.hecke, P.laub, P.laub2], [lin('#2a5226'), P.hecke2, P.laub], [P.hecke2, P.laub, P.laubH], [lin('#3a6a2a'), P.laub2, lin('#8ab850')]], LS = [1.08, 0.9, 1.25, 0.68], KS = [1, 1.18, 0.84, 0.58];
def('fl_laubbaum', 1, 1, 76, (m, v) => { const vv = v & 3, [ox, oy] = VERS[(v >> 2) & 3], jz = (v >> 4) & 3, T = Object.assign({}, BAUM[vv === 1 ? 2 : 0], { n: 'linde', c2: LAUBF[vv] }); baum(m, 8 + ox, 8 + oy, T, LS[vv], 3601 + (v & 15), jz, (v >> 12) & 1); });   /* 28-WINTER */
function kiefer(m, x, y, s, seed, schnee) { const H = 34 * s, R0 = 8.6 * s, tiers = s < 0.7 ? 3 : 5;
  kegel(m, x, y, 2 * s, 1.1 * s, 0, 2.4, o => { o.c = mulc(C.bark, 0.85); }); m.cyl(x, y, 1.15 * s, 0, 8 * s, (o, u, vv) => { o.c = mulc(lin('#5a3c28'), 0.8 + hash(Math.floor(u * 2), Math.floor(vv), 131) * 0.4); });
  for (let t = 0; t < tiers; t++) { const z0 = 6 * s + t * (H - 8 * s) / tiers * 0.96, r = R0 * (1 - t / (tiers + 0.55)), h = r * 1.4;
    kegel(m, x, y, r, 0.3, z0, h, (o, a, k, X, Y, Z) => { const nd = hash(Math.floor(X * 2), Math.floor(Z * 2), seed + t); if (k < 0.14 && nd < 0.45) { o.skip = true; return; } o.c = mulc(nd > 0.93 ? C.needle3 : nd > 0.62 ? C.needle2 : C.needle, 0.72 + nd * 0.5 + (1 - k) * 0.1); if (k < 0.16 && nd > 0.7) o.c = C.needle3; if (schnee && nd > 0.5 && k < 0.7) o.c = mulc(SNOW, 0.9 + nd * 0.08); o.sp = 0.04; o.dn = [(nd - 0.5) * 0.6, (hash(Math.floor(Y * 2), Math.floor(Z * 2), seed + 9) - 0.5) * 0.6, 0.2]; }); } }
def('fl_kiefer', 1, 1, 84, (m, v) => { const vv = v & 3, [ox, oy] = VERS[(v >> 2) & 3]; const sn = ((v >> 4) & 3) === 3 && !(v & 4096); kiefer(m, 8 + ox, 8 + oy, KS[vv], 3611 + (v & 15), sn); if (vv === 3) kiefer(m, 11.6 + ox, 11 + oy, 0.4, 3619, sn); });
def('fl_pilze', 1, 1, 20, (m, v) => { for (const [x, y, s, c] of [[7, 8, 1, P.rot], [9.4, 9.4, 0.7, P.rot], [5.6, 10.2, 0.55, lin('#b07a48')], [10.4, 6.6, 0.5, lin('#b07a48')]]) { m.tube([x, y, 0], [x, y, 1.7 * s], 0.42 * s, o => { o.c = CREAM; });
    m.ell(x, y, 1.7 * s, 1.5 * s, 1.5 * s, 1.15 * s, (o, t, p, X, Y, Z) => { o.c = c === P.rot && hash(Math.floor(X * 2.5), Math.floor(Y * 2.5 + Z * 2), 3621) > 0.78 ? P.weiss : c; o.sp = 0.35; }, null, 1.7 * s); } });
const stammEnde = (o, d, an) => { o.c = d < 0.25 ? lin('#8a6a40') : mulc(lin('#d8b47c'), 0.9 + ((d * 3) % 1 < 0.3 ? -0.14 : 0.04)); };
def('fl_holzstapel', 1, 1, 30, (m, v) => { const rinde = s => (o, a, k) => { o.c = mulc(lin('#5a4030'), 0.8 + hash(Math.floor(a * 4), Math.floor(k), s) * 0.4); };
  const r = 0.95, x0 = 3, x1 = 13; let s = 0; for (let lay = 0; lay < 3; lay++) for (let i = 0; i < 4 - lay; i++) walze(m, x0 + (lay % 2) * 0.4, x1 - ((lay + i) % 2) * 0.5, 5.6 + r + i * 2 * r + lay * r, r + lay * r * 1.74, r, rinde(3631 + s++), (o, d, an) => { stammEnde(o, d, an); if (d > r - 0.28) o.c = lin('#4a3426'); });
  for (const [x, y] of [[4.4, 5.3], [11.6, 5.3], [4.4, 13.5], [11.6, 13.5]]) m.tube([x, y, 0], [x, y, 5.2], 0.34, o => { o.c = HOLZD; });
  // Hackklotz mit Axt
  m.cyl(13.6, 13, 1.2, 0, 1.8, (o, u, z) => { o.c = mulc(lin('#5a4030'), 0.85 + (Math.floor(u * 1.5) % 2) * 0.15); }, (o, X, Y) => { stammEnde(o, Math.hypot(X, Y)); }); m.rod([13.6, 13, 1.8], [14.6, 12, 4.6], 0.18, o => { o.c = HOLZ; }); m.ell(13.8, 12.8, 2.1, 0.5, 0.3, 0.45, lack(P.blech, 0.8)); });
def('fl_hochsitz', 1, 1, 60, (m, v) => { const cx = 8, cy = 7.4, zp = 16, w = holz(lin('#8a6a48'), 3641, false), pf = o => { o.c = HOLZD; };
  const E4 = [[-1, -1], [1, -1], [-1, 1], [1, 1]]; for (const [a, b] of E4) m.tube([cx + a * 4.4, cy + b * 4.4, 0], [cx + a * 2.6, cy + b * 2.6, zp], 0.42, pf);
  for (const z of [5.4, 11]) { const k = 4.4 - (4.4 - 2.6) * z / zp; for (const [a, b, c, d] of [[-1, 1, 1, 1], [1, -1, 1, 1], [-1, -1, 1, -1], [-1, -1, -1, 1]]) m.tube([cx + a * k, cy + b * k, z], [cx + c * k, cy + d * k, z], 0.24, pf); }
  m.tube([cx - 4.2, cy + 4.2, 1], [cx + 2.9, cy + 2.9, 11], 0.22, pf); m.tube([cx + 4.2, cy - 4.2, 1], [cx + 2.9, cy + 2.9, 11], 0.22, pf);
  B(m, cx - 3.2, cy - 3.2, zp, cx + 3.2, cy + 3.2, zp + 0.5, w);
  B(m, cx - 3, cy - 3, zp + 0.5, cx + 3, cy + 3, zp + 6.4, (o, u, z, X, Y, Z, f) => { w(o, u, z); if (z > 3.1 && z < 4.6 && u > 0.8 && u < 5.2) { o.c = lin('#1a1c1e'); o.sp = 0.3; } });
  m.hip(cx - 3.8, cy - 3.8, cx + 3.8, cy + 3.8, zp + 6.4, 2.6, 0.2, (o, u, vv, X, Y) => slate(o, u, vv, X, Y, 3642, P.zGruen, P.zGruen2, P.zGruen3, 0.2));
  // Leiter vorne
  for (const dx of [-1.1, 1.1]) m.tube([cx + dx, cy + 7.6, 0], [cx + dx, cy + 3.3, zp + 0.4], 0.22, pf); for (let k = 1; k <= 8; k++) { const t = k / 9; m.tube([cx - 1.1, cy + 7.6 - 4.3 * t, (zp + 0.4) * t], [cx + 1.1, cy + 7.6 - 4.3 * t, (zp + 0.4) * t], 0.16, pf); } });
// Försterhütte: Blockhaus mit Schindeldach, Kamin, Geweih über der Tür, Holzvorrat, Bank, Laterne
def('fl_foersterhuette', 2, 2, 76, (m, v) => { const x0 = 4, x1 = 27, y0 = 4, y1 = 19, wh = 11;
  const logs = s => (o, u, z, X, Y, Z) => { const row = Math.floor(z / 2), k = z % 2; o.c = mulc(mixc(lin('#8a5c36'), lin('#6e4a2c'), hash(row, Math.floor((u + row * 5) / 9), s)), 0.74 + Math.sin(k / 2 * Math.PI) * 0.4); o.dn = [0, 0, (k - 1) * 0.4]; o.sp = 0.06; if (u < 1.2 || u > (Math.abs(X - x1) < 0.1 ? y1 - y0 : x1 - x0) - 1.2) o.c = mulc(lin('#4a3222'), 0.85 + Math.sin(k / 2 * Math.PI) * 0.4); };
  gnd(m, 6, 19, 26, 31, (o, u, vv, X, Y) => { const d = Math.abs(X - 12.5) + (Y - 19) * 0.12; if (d > 3.2 + (hash(Math.floor(X * 2), Math.floor(Y * 2), 3651) - 0.5)) { o.skip = true; return; } o.c = mulc(mixc(C.dirt, lin('#86705a'), hash(Math.floor(X * 2), Math.floor(Y * 2), 3652)), 0.95); });
  m.wallX(x1, y0, y1, 0, wh, logs(3653)); m.wallY(y1, x0, x1, 0, wh, logs(3654));
  m.roofX(x0, y0, x1, y1, wh, 7.4, 1.8, (o, u, vv, X, Y) => slate(o, u, vv, X, Y, 3655, C.shin, C.shin2, C.shin3, 0.22), logs(3656));
  doorY(m, 10.2, 4.6, 8.8, y1, P.zGruen); windowY(m, 18.4, 4.2, 4.6, 4, y1 + 0.1); K.windowX(m, 9, 4.2, 4.2, 4, x1 + 0.1);
  B(m, 17.9, y1 + 0.1, 3, 23.5, y1 + 1.3, 4, o => { o.c = P.zGruen; }, o => { o.c = P.erde; }); for (let k = 0; k < 5; k++) blume(m, 18.6 + k * 1.1, y1 + 0.8, 4.6, pick(k, [P.rot, P.weiss, P.rot, P.gelb]), 0.6);
  for (const s of [-1, 1]) { m.rod([12.5, y1 + 0.3, 10.4], [12.5 + s * 1.6, y1 + 0.6, 12], 0.2, o => { o.c = CREAM; }); m.rod([12.5 + s * 1, y1 + 0.5, 11.4], [12.5 + s * 1.2, y1 + 0.6, 12.6], 0.16, o => { o.c = CREAM; }); } B(m, 12, y1 + 0.1, 9.8, 13, y1 + 0.4, 10.8, o => { o.c = HOLZD; });
  B(m, 21, 8, wh + 1, 24, 11, wh + 10.5, (o, u, z, X, Y, Z) => stoneBlocks(o, u, z, X, Y, Z, 3657, 2.2, 1.3, C.rock, C.rock2), mFlat(C.rock2)); m.smoke.push([22.5, 9.5, wh + 11]);
  // Holzvorrat an der rechten Wand, Bank und Laterne vor dem Haus, Hauklotz
  for (let lay = 0; lay < 3; lay++) for (let i = 0; i < 5 - lay; i++) walze(m, x1 + 0.6, x1 + 3.4, 11.4 + i * 1.5 + lay * 0.75, 0.75 + lay * 1.3, 0.75, o => { o.c = lin('#5a4030'); }, (o, d, an) => { stammEnde(o, d, an); if (d > 0.5) o.c = lin('#4a3426'); });
  parkbank(m, 17.6, 20.6, lin('#7a5a3c')); laterne(m, 7, 21.6, 9.4);
  m.light(12.5, y1 + 3, 6, 40, P.warm, 0.6, 'lamp'); m.door = null; });

// ---------- Forst: Unterholz, Wild, Rast ----------
const FARN = [lin('#3e7a34'), lin('#5a9a3e'), lin('#86bc52')];
function farn(m, x, y, s, n, seed) { for (let k = 0; k < n; k++) { const a = k / n * TAU + seed, L = (2.3 + hash(k, seed | 0, 3661) * 1.1) * s, ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L, mz = 1.9 * s;
    m.rod([x, y, 0.3], [x + Math.cos(a) * L * 0.55, y + Math.sin(a) * L * 0.55, mz], 0.5 * s, (o, t, q) => { o.c = mulc(FARN[1], 0.8 + q * 0.3); o.noH = true; });
    m.rod([x + Math.cos(a) * L * 0.55, y + Math.sin(a) * L * 0.55, mz], [ex, ey, 0.7 * s], 0.42 * s, (o, t, q) => { o.c = q > 0.6 ? FARN[2] : FARN[1]; o.noH = true; }); }
  m.ell(x, y, 0.8 * s, 0.9 * s, 0.9 * s, 0.8 * s, o => { o.c = FARN[0]; }); }
def('fl_farn', 1, 1, 22, (m, v) => { const vv = v & 3, [ox, oy] = VERS[(v >> 2) & 3]; farn(m, 7 + ox, 8 + oy, 1.1, 8, vv); if (vv !== 1) farn(m, 11.6 + ox * 0.4, 10.6, 0.75, 7, vv + 3); if (vv === 2) farn(m, 4, 4.6, 0.7, 6, 9);
  if (vv === 3) for (let k = 0; k < 5; k++) blume(m, 3.6 + k * 0.9 + (k % 2) * 0.5, 12 - (k % 3) * 0.8, 1 + (k % 2) * 0.3, k % 2 ? lin('#b07ad0') : P.weiss, 0.5); });
function pilz(m, x, y, s, c) { m.tube([x, y, 0], [x, y, 1.7 * s], 0.42 * s, o => { o.c = CREAM; }); m.ell(x, y, 1.7 * s, 1.5 * s, 1.5 * s, 1.15 * s, (o, t, p, X, Y, Z) => { o.c = c === P.rot && hash(Math.floor(X * 2.5), Math.floor(Y * 2.5 + Z * 2), 3621) > 0.78 ? P.weiss : c; o.sp = 0.35; }, null, 1.7 * s); }
const moosM = s => (o, t, p, X, Y, Z) => { const n = hash(Math.floor(X * 2), Math.floor(Y * 2 + Z), s); o.c = mulc(n > 0.5 ? C.moss2 : C.moss, 0.85 + n * 0.35); };
// Baumstumpf mit Jahresringen, Moos und Pilzen
def('fl_stumpf', 1, 1, 24, (m, v) => { const vv = v & 3, [ox, oy] = VERS[(v >> 2) & 3], x = 8 + ox * 0.7, y = 8 + oy * 0.7, r = vv === 2 ? 2.3 : 1.8, h = vv === 1 ? 3 : 2.1;
  kegel(m, x, y, r * 1.3, r, 0, 0.9, o => { o.c = mulc(C.bark, 0.8); }); m.cyl(x, y, r, 0.6, h + 0.6, (o, u, z) => { o.c = mulc(lin('#5a4230'), 0.78 + hash(Math.floor(u * 2), Math.floor(z), 3671) * 0.4); }, (o, X, Y) => { stammEnde(o, Math.hypot(X, Y) / r * 0.95); if (Math.hypot(X, Y) > r - 0.45) o.c = lin('#4a3426'); });
  m.ell(x - r * 0.9, y + r * 0.7, 0.5, r * 0.6, r * 0.6, 0.6, moosM(3672)); pilz(m, x + r + 0.9, y + 0.6, 0.55, lin('#b07a48')); pilz(m, x + r + 0.2, y + 1.7, 0.4, lin('#b07a48'));
  if (vv === 0) farn(m, x - 3.2, y - 1, 0.7, 6, 2); if (vv === 3) { m.rod([x, y, h + 0.6], [x + 1.6, y - 1.2, h + 2.8], 0.16, o => { o.c = HOLZ; }); m.ell(x + 0.2, y - 0.2, h + 0.9, 0.5, 0.3, 0.45, lack(P.blech, 0.8)); } });
// liegender, bemooster Stamm
def('fl_totholz', 1, 1, 24, (m, v) => { const vv = v & 3; walze(m, 2.6, 13.2, 8.4, 1.5, 1.5, (o, a, k) => { const n = hash(Math.floor(a * 4), Math.floor(k), 3681); if (Math.sin(a) > 0.35 && hash(Math.floor(k / 1.5), 3, 3682 + vv) > 0.35) { o.c = mulc(n > 0.5 ? C.moss2 : C.moss, 0.85 + n * 0.3); return; } o.c = mulc(lin('#5a4634'), 0.78 + n * 0.4); }, (o, d, an) => { stammEnde(o, d / 1.5 * 0.95, an); if (d < 0.45) o.c = lin('#3a2a20'); });
  m.rod([6, 8.4, 2.4], [5, 7.2, 4.6], 0.3, o => { o.c = lin('#5a4634'); }); farn(m, 11.6, 11.2, 0.8, 7, vv); pilz(m, 4.4, 10.6, 0.6, P.rot); pilz(m, 5.8, 11.2, 0.4, P.rot); if (vv & 1) farn(m, 4, 5, 0.65, 6, 5); });
// Reh: v 0 äsend, 1 steht und sichert, 2 liegt, 3 Kitz dabei
function reh(m, x, y, s, lage) { s = (s || 1) * (window.WART && WART.figPx < 9.5 ? 0.72 : 1); /* 47-MASS */ const fell = lin('#a8703e'), dk = lin('#6a4426'), hell = lin('#e8d8b8'), zb = lage === 2 ? 1.5 * s : 4.1 * s;
  if (lage !== 2) for (const [lx, ly] of [[-0.6, -1.9], [0.6, -1.9], [-0.6, 1.7], [0.6, 1.7]]) m.tube([x + lx * s, y + ly * s, 0], [x + lx * s, y + ly * s, 3.2 * s], 0.27 * s, o => { o.c = dk; });
  m.ell(x, y, zb, 1.15 * s, 2.7 * s, 1.25 * s, (o, t, p, X, Y, Z) => { o.c = Y < y - 1.9 * s && Z > zb - 0.4 * s ? hell : Z < zb - 0.7 * s ? mulc(hell, 0.9) : mulc(fell, 0.9 + hash(Math.floor(X * 2), Math.floor(Y * 2), 3691) * 0.16); });
  const hz = lage === 0 ? 1.6 * s : zb + 3.2 * s, hy = y + (lage === 0 ? 4.2 : 3.2) * s;
  m.rod([x, y + 2.2 * s, zb + 0.3 * s], [x, hy - 0.2 * s, hz - 0.2 * s], 0.7 * s, o => { o.c = fell; }); m.ell(x, hy, hz, 0.7 * s, 1.05 * s, 0.75 * s, o => { o.c = fell; }); m.ell(x, hy + 0.9 * s, hz - 0.25 * s, 0.4 * s, 0.45 * s, 0.38 * s, o => { o.c = lin('#3a2a20'); });
  for (const sd of [-1, 1]) m.ell(x + sd * 0.75 * s, hy - 0.5 * s, hz + 0.85 * s, 0.3 * s, 0.25 * s, 0.6 * s, o => { o.c = dk; }); }
def('fl_reh', 1, 1, 28, (m, v) => { const vv = v & 3, [ox, oy] = VERS[(v >> 2) & 3]; reh(m, 7.4 + ox * 0.6, 7.4 + oy * 0.6, 1, vv === 3 ? 1 : vv); if (vv === 3) reh(m, 11, 9.6, 0.6, 0); if (vv === 2) farn(m, 12, 5, 0.7, 6, 4); });
// Futterkrippe: überdachte Raufe mit Heu
def('fl_futterkrippe', 1, 1, 40, (m, v) => { const x0 = 3.4, x1 = 12.6, y0 = 5.6, y1 = 10.4, pf = o => { o.c = HOLZD; };
  for (const x of [x0, x1]) for (const y of [y0, y1]) m.tube([x, y, 0], [x, y, 7.6], 0.4, pf);
  B(m, x0 + 0.4, y0 + 0.6, 2.6, x1 - 0.4, y1 - 0.6, 4.4, (o, u, z) => { o.c = (u % 1.4) < 0.4 ? HOLZD : mulc(P.stroh, 0.8 + hash(Math.floor(u * 2), Math.floor(z * 2), 3701) * 0.3); }, (o, u, vv) => { o.c = mulc(hash(Math.floor(u * 2), Math.floor(vv * 2), 3702) > 0.5 ? P.stroh : lin('#b8a04a'), 0.9); });
  m.roofX(x0 - 1, y0 - 1, x1 + 1, y1 + 1, 7.6, 2.6, 0.8, (o, u, vv, X, Y) => slate(o, u, vv, X, Y, 3703, P.zBraun, P.zBraun2, P.zBraun3, 0.18), o => { o.c = mulc(HOLZ, 0.85); });
  m.tube([14, 12.6, 0], [14, 12.6, 2.6], 0.3, pf); B(m, 13.3, 11.9, 2.6, 14.7, 13.3, 3.7, o => { o.c = lin('#f0d8d0'); o.sp = 0.3; }); });
// Rastplatz: Tisch mit zwei Bänken, Feuerstelle im Steinring (glimmt nachts)
def('fl_rastplatz', 1, 1, 30, (m, v) => { const w = holz(lin('#9a7448'), 3711, true);
  for (const x of [3.6, 9.4]) { m.tube([x, 4.6, 0], [x, 8.4, 3.2], 0.26, o => { o.c = HOLZD; }); m.tube([x, 8.4, 0], [x, 4.6, 3.2], 0.26, o => { o.c = HOLZD; }); }
  B(m, 2.4, 4.8, 3.2, 10.6, 8.2, 3.7, w); B(m, 2.8, 2.6, 1.6, 10.2, 3.8, 2, w); B(m, 2.8, 9.2, 1.6, 10.2, 10.4, 2, w); for (const x of [3.6, 9.4]) for (const y of [3.2, 9.8]) m.tube([x, y, 0], [x, y, 1.6], 0.26, o => { o.c = HOLZD; });
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, e = hash(k, 2, 3712); m.ell(12.6 + Math.cos(a) * 1.9, 12 + Math.sin(a) * 1.9, 0.5, 0.75, 0.75, 0.6, o => { o.c = mulc(e > 0.5 ? C.rock : C.rock2, 0.9 + e * 0.2); }); }
  m.rod([11.6, 11.4, 0.4], [13.4, 12.6, 1.5], 0.34, o => { o.c = lin('#3a2a20'); }); m.rod([13.6, 11.4, 0.4], [11.8, 12.6, 1.5], 0.34, o => { o.c = lin('#3a2a20'); });
  m.ell(12.6, 12, 1, 0.8, 0.8, 0.55, (o, t, p) => { o.c = lin('#5a2a18'); o.e = E(C.fire, p < 1 ? 1.6 : 0.7); }); m.light(12.6, 12, 2.4, 34, C.fire, 0.55, 'lamp');
  m.cyl(5, 6.4, 0.5, 3.7, 4.6, lack(lin('#b4553e'), 0.5), o => { o.c = lin('#3a2a20'); }); B(m, 7, 5.8, 3.7, 8.8, 7.2, 4.1, o => { o.c = P.rot; }, (o, u, vv) => { o.c = (Math.floor(u * 2) + Math.floor(vv * 2)) % 2 ? P.weiss : P.rot; }); });

// ====================== Markt ======================
// Marktstand: gestreifte Markise, schräge Auslage, Wimpelkette, Laternen. Schaut nach +Y.
// v = Art (0 Obst & Gemüse, 1 Blumen, 2 Brot, 3 Käse, 4 Stoffe & Wolle, 5 Honig & Eingemachtes) | (Stufe − 1) << 3 | zugeklappt << 5 | Marktfrau/-mann << 6
const STAND = [{ c: [P.rot, P.weiss] }, { c: [lin('#3e8a5a'), P.weiss] }, { c: [P.senf, CREAM] }, { c: [lin('#2f6ac0'), P.weiss] }, { c: [lin('#8a5aa8'), CREAM] }, { c: [lin('#d8782a'), CREAM] }];
const STANDPOOL = [[0, 2], [0, 2, 1, 3], [0, 2, 1, 3, 4], [0, 2, 1, 3, 4, 5]];
const WIMPEL = [P.rot, P.gelb, lin('#2f6ac0'), P.weiss, lin('#3e8a5a'), P.orange];
const LEUTE = [{ hemd: P.weiss, schuerze: lin('#3e8a5a'), hose: lin('#4a5a78'), hut: P.stroh, band: P.rot }, { hemd: lin('#d8e4f0'), schuerze: lin('#b4553e'), hose: lin('#5a4634'), haar: lin('#c8a060') }, { hemd: lin('#f0d8a0'), schuerze: P.weiss, hose: lin('#3a4a40'), haar: lin('#3a2a20'), hut: lin('#f4f0e8'), band: lin('#f4f0e8') }, { hemd: P.rosa, schuerze: lin('#2f6ac0'), hose: lin('#4a4a52'), haar: lin('#8a8a90') }];
function kiste(m, x, y, z, w, d, h, cols, s) { B(m, x, y, z, x + w, y + d, z + h, (o, u, vv) => { o.c = mulc(P.holzH, (vv % 1) < 0.4 ? 0.7 : 1); }, (o, u, vv) => { const e = u < 0.4 || vv < 0.4 || u > w - 0.4 || vv > d - 0.4; if (e) { o.c = mulc(P.holzH, 0.85); return; } if (!cols) { o.c = mulc(P.holzH, 0.55 + (Math.floor(u * 1.2) % 2) * 0.1); return; } const c = pick(Math.floor(hash(Math.floor(u / 0.9), Math.floor(vv / 0.9), s) * 97), cols), dd = Math.hypot((u % 0.9) - 0.45, (vv % 0.9) - 0.45); o.c = mulc(c, dd < 0.3 ? 1.12 : 0.8); o.sp = 0.3; }); }
// Warenhaufen: gesprenkelter runder Berg in den Farben cols
function haufen(m, x, y, z, rx, ry, rz, cols, s) { m.ell(x, y, z, rx, ry, rz, (o, t, p, X, Y, Z) => { const n = hash(Math.floor(X * 1.5), Math.floor(Y * 1.5 + Z * 1.5), s); o.c = mulc(cols[Math.floor(n * cols.length * 0.999)], 0.88 + hash(Math.floor(X * 2), Math.floor(Z * 2 + Y), s + 1) * 0.26); o.sp = 0.25; o.noH = true; }); }
// Wimpelkette zwischen zwei Pfosten (hängt leicht durch), von beiden Seiten farbig
function wimpel(m, x0, x1, y, z, n, s) { const L = x1 - x0, w = L / n;
  for (let X = x0; X <= x1 + 1e-6; X += 0.25) { const t = (X - x0) / L, zz = z - Math.sin(t * Math.PI) * 1.1, k = Math.min(n - 1, Math.floor((X - x0) / w)), u = (X - x0) / w - k, hg = 2.3 * (1 - Math.abs(u - 0.5) * 2);
    for (let d = 0; d <= hg + 0.01; d += 0.25) for (const ny of [1, -1]) { const o = m.reset(); o.c = d < 0.2 ? lin('#4a3a2a') : WIMPEL[(k + s) % WIMPEL.length]; o.noH = true; o.fine = true; o.bias = 0.3; o.sp = 0.1; m.put(X, y + ny * 0.06, zz - d, 0, ny, 0.3); } } }
function topf(m, x, y, r, h, cols, s) { m.cyl(x, y, r, 0, h, (o, u, z) => { o.c = mulc(lin('#b5623c'), z > h - 0.6 ? 1.15 : 0.9); }, o => { o.c = P.erde; }); const n = Math.max(4, Math.round(r * 4)); for (let k = 0; k < n; k++) { const a = k / n * TAU + s; blume(m, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, h + 0.9 + (k % 2) * 0.5, cols[k % cols.length], 0.7); } blume(m, x, y, h + 1.6, cols[0], 0.75); }
function lampion(m, x, y, z, c, an) { m.tube([x, y, z + 0.7], [x, y, z + 1.5], 0.1, lack(IRON)); m.ell(x, y, z, 0.62, 0.62, 0.75, o => { o.c = mixc(c, lin('#fff0c8'), 0.45); o.e = E(c, an ? 2.6 : 0.5); o.sp = 0.4; o.noH = true; }); }
def('fl_marktstand', 1, 1, 56, (m, v) => { const typ = Math.min(5, v & 7), lv = ((v >> 3) & 3) + 1, zu = (v >> 5) & 1, fig = (v >> 6) & 1, [c1, c2] = STAND[typ].c;
  const x0 = 0.8, x1 = 15.2, yb = 2.6, yv = 10.6, zh = 13.4, zv = 10.6, SW = (x1 - x0 + 0.8) / 4, ty0 = 5.4, ty1 = 12.8, zt0 = 5.2, zt1 = 2.8;
  const streif = (u, k) => mulc(Math.floor(u / SW) % 2 ? c2 : c1, k), zM = Y => zh + (zv - zh) * (Y - (yb - 0.8)) / (yv - (yb - 0.8)), zT = Y => Y <= 7 ? zt0 : zt0 + (zt1 - zt0) * (Y - 7) / (ty1 - 7);
  const pf = o => { o.c = lv >= 3 ? lin('#f2ead8') : HOLZ; };
  for (const x of [x0 + 0.4, x1 - 0.4]) { m.tube([x, yb, 0], [x, yb, lv >= 2 ? 19.2 : zh], 0.34, pf); m.tube([x, yv - 0.6, 0], [x, yv - 0.6, zv - 0.2], 0.34, pf); if (lv >= 2) m.ell(x, yb, 19.5, 0.5, 0.5, 0.5, lack(lv >= 4 ? BRASS : P.rot, 0.7)); }
  // Rückwand aus Stoff
  B(m, x0, yb - 0.4, 0, x1, yb - 0.1, 9.6, (o, u, z) => { o.c = streif(u + 0.4, 0.74 + z / 9.6 * 0.12); });
  // Markise + Volant (ab Stufe 3 mit Bogenkante), Seitenkante
  schraeg(m, x0 - 0.4, yb - 0.8, x1 + 0.4, yv, zh, zv, (o, u, t) => { o.c = streif(u, 0.94 + t * 0.12); o.sp = 0.08; });
  Q(m, 'y', yv, x0 - 0.4, x1 + 0.4, zv - 1.6, zv, (o, u, z) => { const w = SW / 2, du = (u % w) - w / 2; if (lv >= 3 && z < 0.95 * (du / (w / 2)) ** 2) { o.skip = true; return; } o.c = z < 0.45 ? mulc(c1, 0.72) : streif(u, 0.8); o.bias = 0.3; });
  for (const [x, nx] of [[x1 + 0.4, 1], [x0 - 0.4, -1]]) for (let Y = yb - 0.8; Y <= yv + 1e-6; Y += m.h5) for (let d = 0; d <= 1.2; d += (m.K > 2 ? 0.2 : 0.4)) { const o = m.reset(); o.c = mulc(nx > 0 ? c2 : c1, d > 0.9 ? 0.6 : 0.78); o.noH = true; m.put(x, Y, zM(Y) - d, nx, 0, 0); }
  if (zu) {   // kein Markttag: Plane von der Markise bis über die Auslage gezogen, Seiten zu, leere Kisten davor
    schraeg(m, x0 - 0.2, yv, x1 + 0.2, ty1 + 0.4, zv - 0.2, 2.2, (o, u, t) => { o.c = streif(u + 0.2, 0.78 + t * 0.1); if (Math.abs(t - 0.5) < 0.05 && Math.abs((u % SW) - SW / 2) < 0.3) o.c = lin('#4a3a2a'); });
    m.wallY(ty1 + 0.4, x0 - 0.2, x1 + 0.2, 0, 2.2, (o, u, z) => { o.c = streif(u + 0.2, z > 1.7 ? 0.62 : 0.7); });
    for (const [x, nx] of [[x1 + 0.2, 1], [x0 - 0.2, -1]]) for (let Y = yb - 0.4; Y <= ty1 + 0.4 + 1e-6; Y += m.h5) { const zt = Y <= yv ? zM(Y) - 1.2 : zv - 0.2 + (2.2 - zv + 0.2) * (Y - yv) / (ty1 + 0.4 - yv); for (let Z = 0; Z <= zt; Z += m.h5) { const o = m.reset(); o.c = mulc(Z < 1 ? c1 : Math.floor((Y - yb + 0.4) / (SW * 0.75)) % 2 ? c1 : c2, 0.62 + Z / 13 * 0.12); m.put(x, Y, Z, nx, 0, 0); } }
    kiste(m, 2, 13.9, 0, 3.6, 2, 1.4, null, 0); kiste(m, 2.3, 14, 1.4, 3.2, 1.8, 1.3, null, 0); if (lv >= 2) fass(m, 12.8, 14.6, 1.25, 2.9, 1);
  } else {
    // Auslage: Tisch mit Stofffront, oben zum Kunden geneigt, sechs Kisten
    B(m, x0 + 0.4, ty0, 0, x1 - 0.4, ty1, zt1, (o, u, z) => { o.c = z > zt1 - 0.8 ? mulc(c1, 0.9) : mulc(c2, 0.86 + (Math.floor(u / 1.2) % 2) * 0.07); });
    for (const [x, nx] of [[x1 - 0.4, 1], [x0 + 0.4, -1]]) for (let Y = ty0; Y <= ty1 + 1e-6; Y += m.h5) for (let Z = zt1; Z <= zT(Y) + 1e-6; Z += m.h5) { const o = m.reset(); o.c = mulc(P.holzH, 0.8); m.put(x, Y, Z, nx, 0, 0); }
    const cw = (x1 - x0 - 0.8) / 3, kasten = (o, u, t) => { const fu = u % cw, e = fu < 0.4 || fu > cw - 0.3 || Math.abs(t - 0.5) < 0.05 || t < 0.06 || t > 0.95; o.c = typ === 2 && !e ? ((Math.floor(u / 1.1) + Math.floor(t * 5)) % 2 ? mulc(c1, 1.02) : P.weiss) : mulc(P.holzH, e ? 0.72 : 0.5); };
    m.top(x0 + 0.4, ty0, x1 - 0.4, 7, zt0, o => { o.c = mulc(P.holzH, 0.8); }); schraeg(m, x0 + 0.4, 7, x1 - 0.4, ty1, zt0, zt1, kasten);
    const pos = (c, r) => { const X = x0 + 0.4 + cw * (c + 0.5), Y = 7 + (ty1 - 7) * (r * 0.5 + 0.27); return [X, Y, zT(Y)]; };
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const [X, Y, Z] = pos(c, r), k = r * 3 + c, s = 3720 + typ * 10 + k;
      if (typ === 0) haufen(m, X, Y, Z + 0.25, 1.8, 1.15, 0.95, [[P.rot, lin('#d8402c')], [P.orange, lin('#f0a848')], [lin('#6aa83a'), lin('#9ad65a')], [P.gelb, lin('#f0d848')], [lin('#7a3a86'), lin('#5a2a66')], [lin('#b8d868'), lin('#e0eca0')]][k], s);
      else if (typ === 1) { m.cyl(X, Y, 1.15, Z - 0.3, Z + 1.3, lack(k % 2 ? P.blech : P.blechD, 0.6)); const bc = [[P.rot, P.rosa], [P.gelb, P.weiss], [P.flieder, lin('#5a78d0')], [P.orange, P.gelb], [P.weiss, P.rosa], [P.koralle, P.rot]][k]; for (let j = 0; j < 6; j++) blume(m, X + Math.cos(j * 1.05) * 0.75, Y + Math.sin(j * 1.05) * 0.75, Z + 2.1 + (j % 2) * 0.5, bc[j % 2], 0.68); blume(m, X, Y, Z + 2.9, bc[0], 0.7); }
      else if (typ === 2) { if (k === 4) { for (const dx of [-0.9, 0, 0.9]) m.rod([X + dx, Y - 0.3, Z + 0.2], [X + dx * 1.3, Y + 0.2, Z + 3.4], 0.42, o => { o.c = P.brot; }); m.cyl(X, Y, 1.4, Z - 0.2, Z + 1, (o, u, z) => { o.c = mulc(lin('#b08a50'), 0.85 + (Math.floor(u * 2) + Math.floor(z * 2)) % 2 * 0.15); }); }
        else haufen(m, X, Y, Z + 0.3, 1.8, 1.1, 0.95, [[P.brot, P.brotD], [lin('#e8c890'), lin('#d8b070')], [lin('#8a5a30'), lin('#6e4424')], [lin('#f0dcae'), lin('#e0c488')], [P.brot], [lin('#c88a48'), lin('#e0b068')]][k], s); }
      else if (typ === 3) { if (k === 0 || k === 5) { m.cyl(X, Y, 1.6, Z - 0.2, Z + 0.9, o => { o.c = lin('#e0b040'); }, o => { o.c = lin('#f0cc5c'); o.sp = 0.3; }); m.cyl(X + 0.2, Y - 0.1, 1.15, Z + 0.9, Z + 1.7, o => { o.c = k ? lin('#e89a3c') : lin('#e0b040'); }, o => { o.c = k ? lin('#f0b050') : lin('#f4d66a'); o.sp = 0.3; }); }
        else if (k === 1 || k === 3) haufen(m, X, Y, Z + 0.3, 1.7, 1.1, 0.9, k === 1 ? [P.rot, lin('#c83228')] : [lin('#f8f4e6'), lin('#ece4cc')], s);
        else B(m, X - 1.5, Y - 0.9, Z - 0.2, X + 1.5, Y + 0.9, Z + 1.2, (o, u, z) => { o.c = hash(Math.floor(u * 1.6), Math.floor(z * 1.6), s) > 0.8 ? lin('#c89a30') : lin('#f0d060'); }, (o, u, vv) => { o.c = hash(Math.floor(u * 1.6), Math.floor(vv * 1.6), s + 1) > 0.82 ? lin('#c89a30') : lin('#f4d870'); o.sp = 0.3; }); }
      else if (typ === 4) { if (r === 0) { const fc = [P.rot, lin('#2f6ac0'), P.senf][c], fc2 = [P.weiss, P.tuerkis, lin('#8a5aa8')][c]; B(m, X - 1.7, Y - 0.9, Z - 0.2, X + 1.7, Y + 0.9, Z + 1.1 + c * 0.3, (o, u, z) => { o.c = mulc(Math.floor(z * 1.6) % 2 ? fc : fc2, 0.9); }, (o, u, vv) => { o.c = Math.floor(u * 1.2) % 2 ? fc : fc2; }); }
        else haufen(m, X, Y, Z + 0.3, 1.8, 1.1, 0.95, [[P.rot, P.rosa, P.koralle], [P.gelb, P.tuerkis, P.weiss], [lin('#2f6ac0'), P.flieder, P.mintD]][c], s); }
      else { if (k === 2) { m.ell(X, Y, Z + 1.2, 1.5, 1.5, 1.7, (o, t, p, Xq, Yq, Zq) => { o.c = mulc(P.stroh, Math.floor(Zq * 2.2) % 2 ? 0.82 : 1.04); }); const o = m.reset(); o.c = lin('#2a2018'); o.bias = 0.5; m.put(X, Y + 1.5, Z + 0.7, 0, 1, 0); }
        else haufen(m, X, Y, Z + 0.25, 1.75, 1.1, 0.9, [[lin('#e8a020'), lin('#f0c040'), CREAM], [lin('#b82a2a'), lin('#d8404a'), CREAM], [], [lin('#c87818'), lin('#e8a020')], [lin('#7a2a6a'), lin('#9a3a7a'), CREAM], [lin('#f0c040'), lin('#f8e080')]][k], s); } }
    // vor dem Stand (ab Stufe 2): Kisten, Kübel, Körbe
    if (lv >= 2) { if (typ === 0) { kiste(m, 11, 13.7, 0, 3.6, 2.2, 1.5, [lin('#6aa83a'), lin('#8ab850')], 3781); haufen(m, 8.6, 14.8, 0.9, 1.2, 1.2, 1, [ORANGE_K, lin('#e8c040')], 3782); }
      else if (typ === 1) { topf(m, 12.6, 14.6, 1.3, 2, [P.rosa, P.weiss], 1); topf(m, 9.4, 14.9, 1, 1.5, [P.gelb, P.orange], 2); }
      else if (typ === 2) { m.cyl(12.4, 14.6, 1.35, 0, 2.6, (o, u, z) => { o.c = mulc(lin('#b08a50'), 0.85 + (Math.floor(u * 2) + Math.floor(z * 2)) % 2 * 0.15); }, o => { o.c = P.brotD; }); for (const dx of [-0.5, 0.2, 0.7]) m.rod([12.4 + dx, 14.6, 2.6], [12.4 + dx * 2.2, 14.9, 5.2], 0.4, o => { o.c = P.brot; }); }
      else if (typ === 3) { kanne(m, 12.6, 14.6, 1); kanne(m, 10.2, 15, 0.8); }
      else if (typ === 4) { m.cyl(12.6, 14.6, 1, 0, 2.5, lack(lin('#3e8a5a'), 0.3), o => { o.c = P.erde; }); for (const [dx, c] of [[-0.45, P.rot], [0.45, lin('#2f6ac0')], [0, P.senf]]) m.rod([12.6 + dx, 14.6, 2.5], [12.6 + dx * 2.2, 14.8, 5.6], 0.34, o => { o.c = c; }); }
      else { fass(m, 12.6, 14.6, 1.3, 2.8, 1); haufen(m, 12.6, 14.6, 3.2, 0.9, 0.9, 0.7, [lin('#e8a020'), lin('#f0c040')], 3783); } }
    if (lv >= 3 && !fig) topf(m, x0 + 1.6, 14.2, 0.9, 1.4, [c1 === P.rot ? P.weiss : P.rot, P.gelb], 3);
    if (fig) figur(m, 3.6, 14.5, Object.assign({}, LEUTE[(typ + lv) % LEUTE.length], { arme: [[0.9, 2.4], [0.3, 1.3]] }));
  }
  // Stufe 2: Wimpelkette und Laternen · Stufe 4: Messing-Schild über der Markise
  if (lv >= 2) { wimpel(m, x0 + 0.4, x1 - 0.4, yb, 18.8, 6, typ); for (const x of [x0 + 0.4, x1 - 0.4]) lampion(m, x, yv - 0.1, zv - 2.6, P.warm, !zu); }
  if (lv >= 4) { for (const x of [6.2, 9.8]) m.tube([x, yv + 0.3, zv - 1.4], [x, yv + 0.3, zv - 0.4], 0.1, lack(IRON)); B(m, 5.6, yv, zv - 4, 10.4, yv + 0.5, zv - 1.4, (o, u, z, X, Y, Z, fc) => { const e = u < 0.35 || u > 4.45 || z < 0.35 || z > 2.25, d = Math.hypot(u - 2.4, z - 1.3); o.c = e ? BRASS : d < 0.8 ? c1 : CREAM; o.sp = e ? 0.7 : 0.2; }, lack(BRASS, 0.7)); }
  m.light(8, yv + 1, 8.4, 44, P.warm, zu ? (lv >= 2 ? 0.3 : 0) : 0.9, 'lamp'); });
const ORANGE_K = lin('#e8842a');
// Markt-Beiwerk zwischen den Ständen: v 0 Kistenstapel + Sack, 1 Fässer + Milchkanne, 2 Handkarren, 3 Blumenkübel, 4 Aufsteller + Kürbisse
def('fl_marktdeko', 1, 1, 30, (m, v) => { const vv = v % 5;
  if (vv === 0) { kiste(m, 3.4, 5, 0, 4.2, 3, 1.7, [P.rot, lin('#d8402c'), P.gelb], 3791); kiste(m, 7.9, 5.6, 0, 4.2, 3, 1.7, [lin('#6aa83a'), lin('#8ab850')], 3792); kiste(m, 5.4, 5.3, 1.7, 4, 2.8, 1.5, [P.orange, lin('#f0a848')], 3793); sack(m, 11.6, 10.6, lin('#d8c8a0'), 1); sack(m, 9, 11.6, lin('#c8b488'), 0.75); }
  else if (vv === 1) { fass(m, 5.6, 6.6, 2.1, 4.6, 1); fass(m, 10, 7.6, 1.8, 3.9, 1); kanne(m, 6.4, 11.4, 1); eimer(m, 11.4, 11.8, P.zGruen); }
  else if (vv === 2) { const w = holz(lin('#9a7448'), 3794, true);
    const rad = (x, nx) => { for (let a = 0; a < TAU; a += 0.07) for (const r of [2, 1.7]) { const o = m.reset(); o.c = lin('#3a2c22'); o.bias = 0.2; m.put(x, 7.6 + Math.cos(a) * r, 2 + Math.sin(a) * r, nx, 0, 0); } for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; for (let r = 0; r < 1.7; r += 0.3) { const o = m.reset(); o.c = lin('#b08a5a'); o.bias = 0.2; m.put(x, 7.6 + Math.cos(a) * r, 2 + Math.sin(a) * r, nx, 0, 0); } } };
    rad(11.6, 1); rad(4.4, -1); m.tube([4.4, 7.6, 2], [11.6, 7.6, 2], 0.26, o => { o.c = HOLZD; });
    B(m, 4.8, 4, 2.6, 11.2, 11.4, 3.2, w); B(m, 4.8, 4, 3.2, 5.2, 11.4, 4.6, w); B(m, 10.8, 4, 3.2, 11.2, 11.4, 4.6, w); B(m, 4.8, 4, 3.2, 11.2, 4.4, 4.6, w);
    for (const x of [5.2, 10.8]) m.tube([x, 11.4, 3], [x, 15, 2.2], 0.22, o => { o.c = HOLZD; }); m.tube([8, 11.2, 2.6], [8, 11.6, 0], 0.22, o => { o.c = HOLZD; });
    haufen(m, 6.6, 6, 4, 1.5, 1.5, 1.2, [ORANGE_K, lin('#e8c040')], 3795); haufen(m, 9.4, 6.6, 3.9, 1.3, 1.3, 1.1, [lin('#6aa83a'), lin('#9ad65a')], 3796); haufen(m, 7.6, 9.2, 3.9, 1.9, 1.5, 1.1, [P.rot, lin('#d8402c'), P.gelb], 3797); }
  else if (vv === 3) { topf(m, 6, 7, 1.9, 2.6, [P.rot, P.weiss, P.rosa], 1); topf(m, 10.4, 8.6, 1.4, 2, [P.gelb, P.orange], 2); topf(m, 7.4, 11.4, 1.1, 1.5, [P.flieder, lin('#5a78d0')], 3); m.ell(11.6, 5, 1.4, 1.5, 1.5, 1.5, laubM(P.hecke, P.hecke2, P.laub, 3798)); m.cyl(11.6, 5, 1.1, 0, 1, o => { o.c = lin('#b5623c'); }); }
  else { for (const ny of [1, -1]) for (let X = 4.4; X <= 9.6 + 1e-6; X += (m.K > 2 ? 0.2 : 0.4)) for (let Z = 0; Z <= 6 + 1e-6; Z += (m.K > 2 ? 0.2 : 0.4)) { const u = X - 4.4, rand = u < 0.5 || u > 4.7, e = rand || Z < 1.5 || Z > 5.5; if (Z < 1.2 && !rand) continue; const d = Math.hypot(u - 2.6, Z - 3.5), o = m.reset(); o.c = e ? lin('#9a7448') : d < 1.1 ? (d < 0.5 ? P.gelb : P.weiss) : lin('#26342c'); m.put(X, 6.7 + ny * (1.5 - 0.25 * Z), Z, 0, ny, 0.25); }
    haufen(m, 11.6, 9.6, 1.1, 1.5, 1.5, 1.25, [ORANGE_K, lin('#f0a040')], 3799); haufen(m, 9.6, 11.8, 0.8, 1.1, 1.1, 0.9, [lin('#e8c040'), ORANGE_K], 3800); haufen(m, 12.6, 12.2, 0.7, 0.9, 0.9, 0.8, [lin('#5a8a3a'), lin('#8ab850')], 3801); } });
// Musikanten-Ecke (Stufe 4): rundes Podest, Lichterkette, Notenständer; an Markttagen spielt einer Ziehharmonika. v Bit 0 = es wird gespielt
def('fl_musikecke', 1, 1, 50, (m, v) => { const an = v & 1, cx = 8, cy = 8;
  m.cyl(cx, cy, 5.6, 0, 1, (o, u, z) => { o.c = mulc(lin('#8a6a48'), 0.8 + (Math.floor(u / 1.2) % 2) * 0.12); }, (o, X, Y) => { o.c = mulc(lin('#b08a5a'), (Math.floor((X + 20) / 1.3) % 2 ? 0.9 : 1.02) * (Math.hypot(X, Y) > 5 ? 0.8 : 1)); });
  const pp = [[cx - 5, cy - 3.6], [cx + 5, cy - 3.6]]; for (const [x, y] of pp) { m.tube([x, y, 0], [x, y, 13], 0.3, o => { o.c = lin('#f2ead8'); }); m.ell(x, y, 13.3, 0.5, 0.5, 0.5, lack(BRASS, 0.8)); }
  for (let k = 0; k <= 6; k++) { const t = k / 6, X = pp[0][0] + (pp[1][0] - pp[0][0]) * t, Z = 12.6 - Math.sin(t * Math.PI) * 1.8; if (k < 6) m.tube([X, pp[0][1], Z], [X + 10 / 6, pp[0][1], 12.6 - Math.sin((k + 1) / 6 * Math.PI) * 1.8], 0.1, lack(IRON)); if (k > 0 && k < 6) lampion(m, X, pp[0][1], Z - 0.9, [P.rot, P.gelb, lin('#5ab0e0'), P.orange, lin('#7ad070')][k - 1], 1); }
  m.light(cx, cy - 3, 10, 46, P.warm, 0.8, 'lamp');
  m.cyl(cx - 2.6, cy - 1.4, 1.2, 1, 3.2, (o, u, z) => { o.c = mulc(lin('#b08a5a'), z > 1.8 ? 1.05 : 0.85); }, o => { o.c = lin('#c89a64'); });
  m.tube([cx + 3.9, cy + 3.2, 1], [cx + 3.9, cy + 3.2, 3.9], 0.16, lack(BRASS, 0.8)); B(m, cx + 3.1, cy + 3.1, 3.7, cx + 4.7, cy + 3.4, 4.9, o => { o.c = lin('#f4f0e2'); }); for (let k = 0; k < 3; k++) m.rod([cx + 3.9, cy + 3.2, 1.5], [cx + 3.9 + Math.cos(k * 2.1) * 0.9, cy + 3.2 + Math.sin(k * 2.1) * 0.9, 1], 0.12, lack(BRASS, 0.8));
  // offener Koffer mit Münzen
  B(m, cx - 4.2, cy + 2.4, 1, cx - 1.4, cy + 4, 1.5, o => { o.c = lin('#3a2a20'); }, (o, u, vv) => { const e = u < 0.3 || vv < 0.3 || u > 2.5 || vv > 1.3; o.c = e ? lin('#3a2a20') : hash(Math.floor(u * 2.2), Math.floor(vv * 2.2), 3811) > 0.72 ? P.gold : lin('#8a2e3a'); if (!e) o.sp = 0.5; });
  B(m, cx - 4.2, cy + 2.1, 1.5, cx - 1.4, cy + 2.4, 3, o => { o.c = lin('#4a342a'); });
  // Ziehharmonika: an Markttagen spielt der Musikant, sonst liegt sie auf dem Hocker
  if (an) { figur(m, cx + 0.6, cy - 0.6, { z0: 1, hemd: P.weiss, schuerze: lin('#4a6a3a'), hose: lin('#3a342e'), haar: lin('#d8d4cc'), arme: [[1.3, 2.2], [1.3, 2.2]] });
    B(m, cx - 0.7, cy + 0.2, 6.2, cx + 1.9, cy + 1.2, 8, (o, u, z, X, Y, Z, fc) => { o.c = fc === 'y' ? (u < 0.6 || u > 2 ? P.rot : (Math.floor(u * 3) % 2 ? lin('#f4f0e2') : lin('#3a3430'))) : P.rot; o.sp = 0.3; }, o => { o.c = mulc(P.rot, 0.9); }); }
  else B(m, cx - 3.8, cy - 1.9, 3.2, cx - 1.4, cy - 0.9, 4.8, (o, u, z, X, Y, Z, fc) => { o.c = fc === 'y' ? (u < 0.6 || u > 2 ? P.rot : (Math.floor(u * 3) % 2 ? lin('#f4f0e2') : lin('#3a3430'))) : P.rot; o.sp = 0.3; }, o => { o.c = mulc(P.rot, 0.9); }); });
// großer Marktbrunnen (2×2): Stufenring, Sandstein-Becken, zwei Schalen, Messing-Laterne als Spitze
def('fl_brunnen2', 2, 2, 60, (m, v) => { const cx = 16, cy = 16, st = lin('#c4b494');
  m.cyl(cx, cy, 12.4, 0, 0.8, (o, u, z) => { o.c = mulc(st, 0.86); }, (o, X, Y) => { const a = Math.atan2(Y, X), d = Math.hypot(X, Y); o.c = mulc(st, (Math.floor(a * 7) % 2 ? 0.94 : 1.04) * (d > 11.9 ? 0.85 : 1)); });
  becken(m, cx, cy, 10.2, 0.8, 3.8, st, 3711, 8.9); m.cyl(cx, cy, 1.7, 3.2, 8.2, (o, u, z) => { o.c = mulc(st, (Math.floor(u * 1.3) % 2 ? 0.88 : 1)); });
  m.cyl(cx, cy, 4.3, 8.2, 9.1, o => { o.c = st; }, (o, X, Y) => { if (Math.hypot(X, Y) > 3.5) o.c = mulc(st, 1.1); else wasserM(3.5)(o, X, Y); });
  m.cyl(cx, cy, 1, 9.1, 12.6, o => { o.c = mulc(st, 0.94); }); m.cyl(cx, cy, 2.4, 12.6, 13.3, o => { o.c = st; }, (o, X, Y) => { if (Math.hypot(X, Y) > 1.8) o.c = mulc(st, 1.1); else wasserM(1.8)(o, X, Y); });
  m.tube([cx, cy, 13.3], [cx, cy, 14.6], 0.3, lack(BRASS, 0.8)); B(m, cx - 0.75, cy - 0.75, 14.6, cx + 0.75, cy + 0.75, 16.6, (o, u, z) => { const fr = u < 0.3 || u > 1.2 || z < 0.25 || z > 1.75; o.c = fr ? BRASS : lin('#fff0c8'); o.sp = 0.7; if (!fr) o.e = E(P.warm, 2.4); }, lack(BRASS, 0.8));
  kegel(m, cx, cy, 1.3, 0.15, 16.6, 1.3, lack(BRASS, 0.8)); m.ell(cx, cy, 18.2, 0.32, 0.32, 0.4, lack(P.gold, 0.9));
  bogen(m, cx, cy, 13.3, 1.9, 3.4, 9.3, 6, 0.2); bogen(m, cx, cy, 9.2, 3.8, 6.8, 3.6, 8, 0.5);
  m.light(cx, cy, 15.6, 60, P.warm, 0.8, 'lamp'); m.light(cx, cy, 6, 40, lin('#bfe6f0'), 0.4, 'lamp'); });
// ====================== Beet (nur Migration) ======================
def('fl_blumen', 1, 1, 26, (m, v) => { const cols = BEETC[v & 3]; for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const x = 2.4 + i * 2.8 + (j % 2) * 1.2, y = 2.6 + j * 3.4, h = hash(i, j, 3801 + v); if (x > 14.4) continue; blume(m, x + (h - 0.5), y + (hash(j, i, 3802) - 0.5), 1.5 + h * 0.9, cols[(i + j + (h > 0.8 ? 1 : 0)) % 2], 0.68); } });

// ====================== Zuordnung Plan → Modell ======================
const TEIL = { baum: 'fl_baum', busch: 'fl_busch', beet: 'fl_beet', bank: 'fl_bank', laterne: 'fl_laterne', pavillon: 'fl_pavillon', brunnen: 'fl_brunnen', teich: 'fl_teich', spielecke: 'fl_spielecke', musikpavillon: 'fl_musikpavillon',
  vogelscheuche: 'fl_vogelscheuche', wasserfass: 'fl_wasserfass', heuballen: 'fl_heuballen', leiterwagen: 'fl_leiterwagen', kuh: 'fl_kuh', schaf: 'fl_schaf', traenke: 'fl_traenke', unterstand: 'fl_unterstand', heuraufe: 'fl_heuraufe', milchkannen: 'fl_milchkannen',
  laubbaum: 'fl_laubbaum', kiefer: 'fl_kiefer', pilze: 'fl_pilze', holzstapel: 'fl_holzstapel', hochsitz: 'fl_hochsitz', foersterhuette: 'fl_foersterhuette', farn: 'fl_farn', stumpf: 'fl_stumpf', totholz: 'fl_totholz', reh: 'fl_reh', futterkrippe: 'fl_futterkrippe', rastplatz: 'fl_rastplatz',
  marktstand: 'fl_marktstand', marktdeko: 'fl_marktdeko', musikecke: 'fl_musikecke', blumen: 'fl_blumen' };
const hq = (x, y, s) => Math.floor(hash(Math.round(x * 4), Math.round(y * 4), s) * 4096);   // auch Viertel-Felder bekommen eigene Varianten
// ---------- Markttage (Wochenmarkt): Dienstag, Donnerstag, Samstag von 7 bis 16 Uhr; ein neu gebauter Markt hat am ersten Tag Eröffnung ----------
const MARKTTAGE = [1, 3, 5], MARKT_VON = 7, MARKT_BIS = 16, EROEFF = new Map();
function marktOffen(id) { if (API.markt != null) return !!API.markt; const S = window.SIM && SIM.S; if (!S || S.day == null) return true; if (S.fest && S.fest.fl === id) return true;   /* FESTORT: beim Markttag sind alle Stände offen */ const h = S.time * 24, e = EROEFF.get(id);
  if (e && S.day >= e[0] && S.day <= e[1]) return h >= 6 && h < 19; return MARKTTAGE.includes(((S.day % 7) + 7) % 7) && h >= MARKT_VON && h < MARKT_BIS; }
// t = Eintrag aus plan.gross / plan.teile (nach FLAECHE.ansicht: dir schon gedreht). typ = plan.typ. wx, wy = Weltfeld vor dem Drehen (für feste Varianten), sonst t.x, t.y
const QTEIL = { bank: 'fl_q_bank', beet: 'fl_q_beet', laterne: 'fl_q_laterne', baum: 'fl_baum' };
// Viertel-Feld-Teil (t.q, ux/uy im Unterraster): tx, ty = Kachel-Ursprung des Sprites, so dass die Modell-Mitte (8, 8) auf der Viertel-Mitte ((ux + 0.5) / 2, (uy + 0.5) / 2) liegt
function teilQ(t, wx, wy) { const id = QTEIL[t.k]; if (!id) return null; const X = wx == null ? t.ux : wx, Y = wy == null ? t.uy : wy, h = Math.floor(hash(X | 0, Y | 0, 79) * 4096); let v = (t.v == null ? h : t.v) & 3;
  if (t.k === 'baum') v |= ((API.jz & 3) << 4) | (t.klein ? 64 : 0) | (API.jz === 3 && API.sn === 0 ? 4096 : 0);   /* 28-WINTER */ else if (t.k === 'bank') v |= (h & 4); else if (t.k === 'laterne') v = 1;
  return { id, v, rot: ROT[(t.dir | 0) & 3], tx: t.ux / 2 - 0.25, ty: t.uy / 2 - 0.25, q: 1 }; }
// Tier am Flächenrand: mittig aufs Feld und längs zum Zaun drehen (sonst ragt der Kopf durch die Latten). rand = Bitmaske der Außenkanten in den Richtungen 0 +y, 1 +x, 2 −y, 3 −x
function amZaun(q, rand, h) { if (!rand) return q; q.v |= 64; const ns = rand & 5, ow = rand & 10, dir = ns && !ow ? (h & 16 ? 1 : 3) : ow && !ns ? (h & 16 ? 0 : 2) : ns === 5 ? (rand & 2 ? 3 : 1) : rand & 1 ? 2 : 0; q.rot = ROT[dir]; return q; }
function teil(t, typ, wx, wy, o) { if (t.q && QTEIL[t.k]) return teilQ(t, wx, wy); if (typ === 'markt' && window.HPLATZ && !t.q) { const hq = HPLATZ.teil(t, LETZT.id, ROT[(t.dir | 0) & 3]); if (hq) return hq; } /* HPLATZ: Fest-Buden, Platz-Teile */ let id = TEIL[t.k]; if (!id) return null; const s = t.s || 1, gross = t.s != null, X = wx == null ? t.x : wx, Y = wy == null ? t.y : wy, h = hq(X, Y, 77); let v = t.v == null ? h & 3 : t.v & 3;
  const zc = LETZT.bp && LETZT.bp.get(t.x + ',' + t.y), lv = LETZT.lv || 1; let rot = ROT[(t.dir | 0) & 3];
  if (s === 2 && t.k === 'teich') id = 'fl_teich2'; if (s === 2 && t.k === 'brunnen') id = 'fl_brunnen2';
  switch (t.k) {
    case 'baum': v |= (((h >> 4) & 3) << 2) | ((API.jz & 3) << 4) | ((t.klein || (o && o.klein)) ? 64 : 0) | (API.jz === 3 && API.sn === 0 ? 4096 : 0); break;   /* 28-WINTER: 4096 = Winter ohne Schnee */
    case 'laubbaum': case 'kiefer': v |= (((h >> 4) & 3) << 2) | ((API.jz & 3) << 4) | (API.jz === 3 && API.sn === 0 ? 4096 : 0); break;
    case 'busch': case 'farn': case 'stumpf': case 'reh': v |= ((h >> 4) & 3) << 2; break;
    case 'kuh': case 'schaf': { v |= (((h >> 4) & 3) << 2) | (lv >= 4 && (h & 192) === 0 ? 16 : 0) | (lv >= 3 && t.k === 'kuh' && (h & 256) ? 32 : 0); const q = amZaun({ id, v, rot, tx: t.x, ty: t.y }, typ === 'weide' && zc ? zc.rand | 0 : 0, h); return q; }
    case 'bank': if (gross) v = 1; else if (typ === 'markt') v = v & 1 ? 2 : 3; break;
    case 'laterne': v = typ === 'markt' ? 4 : gross ? 3 : v; break;
    case 'brunnen': v = typ === 'markt' ? 1 : 0; break;
    case 'marktstand': { const pool = STANDPOOL[lv - 1], zu = !marktOffen(LETZT.id); v = pool[(h >> 2) % pool.length] | ((lv - 1) << 3) | (zu ? 32 : 0) | (!zu && (h >> 6) % 3 !== 0 ? 64 : 0); break; }
    case 'marktdeko': v = (h >> 3) % 5; break;
    case 'musikecke': v = marktOffen(LETZT.id) ? 1 : 0; break;
    case 'heuballen': v = (h & 3) | ((Math.floor(phase() / 3) & 3) << 2) | (API.sn === 0 ? 4096 : 0); break;   /* 28-WINTER */
    case 'heuraufe': case 'milchkannen': v = h & 1; break; }
  return { id, v, rot, tx: t.x, ty: t.y }; }
// Kante: Zaun (v 0–3, +4 = Gatter der Weide) oder Tor
function kante(k, wx, wy) { const X = wx == null ? k.x : wx, Y = wy == null ? k.y : wy; if (k.k === 'tor') return { id: 'fl_tor', v: 0, rot: ROT[k.seite & 3] };
  const g = LETZT.gatter, gt = g && g.x === k.x && g.y === k.y && g.seite === k.seite;
  return { id: 'fl_zaun', v: gt ? 4 : (hq(X, Y, 91 + k.seite) % 11 === 0 ? 3 : hq(X, Y, 92) % 5 === 0 ? 1 : 0), rot: ROT[k.seite & 3] }; }
// Acker-Feld: Kultur des Teilstücks (z.ku aus FLAECHE, sonst z.v) × Wuchs des Monats; frühe Teilstücke (z.fr) sind einen Monat voraus
function ackerTeil(z) { const ph0 = z.ph == null ? (z.jz == null ? phase() : (z.jz & 3) * 3 + 1) : z.ph, ph = Math.min(11, ph0 + (z.fr && ph0 < 8 ? 1 : 0)), ku = z.ku == null ? [0, 1, 2, 3][z.v & 3] : z.ku % 6;
  return { id: 'fl_acker', v: (z.dir & 1) | (ku << 1) | (WUCHS[ku][ph] << 4) | (z.kahl ? 128 : 0) | (ph0 >= 9 && API.sn !== 0 ? 256 : 0) /* 28-WINTER */ | (((z.x * 7 + z.y * 3) & 1) << 9), rot: 0 }; }
// ---------- Uhr: Monat (Wuchs auf den Feldern) und Markttag wechseln → betroffene Flächen neu zeichnen lassen ----------
// Ohne Ruckeln: erst die neuen Bilder einzeln vorbereiten (wenige ms je Takt), dann eine Fläche je Takt über VIEW.flNeu verteilt nachbacken (Haken in render.js;
// fehlt er, über VIEW.changed('fl') wie beim Bauen). Nie während der Spieler gerade eine Fläche zieht.
const UHR = { S: null, ph: -1, markt: new Map(), q: [], warm: [], bekannt: null };
const mkKey = id => marktOffen(id) + (window.HPLATZ ? HPLATZ.key(id) : '');   /* HPLATZ: Fest-Schmuck wechselt → Fläche neu backen (wie Markttag) */
function vorwaermen(F, fid) { const plan = F.inhalt(fid); if (!plan) return; const bp = bodenPlan(plan), seen = new Set(), add = q => { if (!q) return; const k = q.id + ':' + q.v + ':' + q.rot; if (!seen.has(k)) { seen.add(k); UHR.warm.push([q.id, q.v, q.rot]); } };
  for (const z of bp.values()) if (z.k === 'acker') add(ackerTeil(z)); for (const t of plan.teile.concat(plan.gross)) add(teil(t, plan.typ)); }
function uhrTakt() { const SIMx = window.SIM, F = window.FLAECHE, V = window.VIEW; if (!SIMx || !F || !V || !V.changed || !SIMx.S || SIMx.S.day == null || !F.liste) return;
  const S = SIMx.S, ph = phase(), an = id => { if (!UHR.q.includes(id)) { UHR.q.push(id); vorwaermen(F, id); } };
  if (UHR.S !== S) { UHR.S = S; UHR.ph = ph; UHR.markt.clear(); UHR.q.length = 0; UHR.warm.length = 0; UHR.bekannt = new Set(F.liste('markt')); EROEFF.clear(); for (const id of UHR.bekannt) UHR.markt.set(id, mkKey(id)); return; }
  for (const id of F.liste('markt')) { if (!UHR.bekannt.has(id)) { UHR.bekannt.add(id); EROEFF.set(id, [S.day, S.day + (S.time * 24 >= 15 ? 1 : 0)]); UHR.markt.set(id, mkKey(id)); continue; } const a = mkKey(id); if (UHR.markt.get(id) !== a) { UHR.markt.set(id, a); an(id); } }
  if (ph !== UHR.ph) { const jzW = Math.floor(ph / 3) !== Math.floor(UHR.ph / 3); UHR.ph = ph; if (!jzW) for (const id of F.liste('feld')) an(id); }   // den Jahreszeitenwechsel zeichnet render.js selbst neu
  if (typeof document !== 'undefined' && document.hidden) return;
  if (UHR.warm.length) { const t0 = performance.now(); while (UHR.warm.length && performance.now() - t0 < 5) { const w = UHR.warm.pop(); try { WART.model(w[0], w[1], w[2]); } catch (e) { /* egal */ } } return; }
  if (!UHR.q.length || (window.PLAN && PLAN.res)) return;
  const id = UHR.q.shift(), f = F.get(id); if (!f) return; const o = { x0: f.box[0], y0: f.box[1], x1: f.box[2], y1: f.box[3] };
  try { if (V.flNeu) V.flNeu(o); else V.changed('fl', o); } catch (e) { /* Ansicht noch nicht bereit */ } }
if (typeof setInterval === 'function' && typeof document !== 'undefined') setInterval(uhrTakt, 300);
// zuletzt geplante Fläche (bodenPlan läuft immer direkt vor teil()/kante() derselben Fläche): Stufe, Rand-Masken, Gatter
const LETZT = { bp: null, lv: 1, id: 0, typ: '', gatter: null };
const API = window.FLART = { jz: 1, sn: 1 /* 28-WINTER: 0 = Winter ohne liegenden Schnee */, ph: null, markt: null, boden, bodenPlan, teil, kante, ackerTeil, phase, marktOffen, MARKTTAGE, MARKT_VON, MARKT_BIS, KULTUR, ROT, GRUND, TEIL, ids: () => K.ids().filter(i => i.startsWith('fl_')) };
})();
