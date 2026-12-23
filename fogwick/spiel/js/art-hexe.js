// Fogwick – Grafik zur Hexenhütte „Das Haus im Wald“ und Hester Magby. // 29-HEXE
// Welt-Modelle über window.WART.K2 (Stil wie besonder-art.js, 4 Drehungen über def): hx_huette1 (Dickicht, Hütte kaum zu ahnen),
// hx_huette1e (dasselbe an Hollow's Eve: schwaches Fenster, Rauchfaden), hx_huette2 (entdeckt: Äste zur Seite gebunden, Hütte ganz zu sehen),
// hx_jung (junge Fichte, Äste mit Schnur zurückgebunden), hx_setz1..3 (Hain-Setzlinge, wachsen bis Hollow's Eve).
// Hester als Pixel-Figur (eigene Zeichnung, 4 Richtungen, 4 Laufbilder, Bücken), grob + fein (Nah-Ebene), Porträt 48×48, Fußspuren.
// API: window.HEXEART = { fig(pose), port(), spuren(ctx, liste, ox, oy, a) }
(() => {
'use strict';
const K = window.WART && WART.K2; if (!K) { console.warn('art-hexe: WART.K2 fehlt'); return; }
const { def, P, C, E, lin, mulc, mixc, hash, fbm, mFlat, gnd, Q } = K;
const H2 = (x, y, s) => hash(Math.floor(x * 2), Math.floor(y * 2), s);
const MOSS = lin('#4d602a'), MOSS2 = lin('#36461e'), PLANK = lin('#5c4530'), PLANKD = lin('#33261a'), NEEDLE = lin('#3a3022'), GLOWG = lin('#7dff6a');
const litter = s => (o, u, v, X, Y) => { const n = fbm(X * 0.22, Y * 0.22, s, 3); o.c = mulc(mixc(mixc(NEEDLE, MOSS2, n), C.soil || lin('#5a4028'), H2(X, Y, s + 3) > 0.8 ? 0.4 : 0), 0.72 + H2(X, Y, s + 1) * 0.35); if (H2(X, Y, s + 9) > 0.975) o.c = mulc(MOSS, 1.2); };
const planks = s => (o, u, v, X, Y, Z) => { const g = (v % 2.5) < 0.45; o.c = mulc(PLANK, g ? 0.55 : 0.78 + hash(Math.floor(v / 2.5), Math.floor(u / 7), s) * 0.32); if (fbm(X * 0.25 + Y * 0.25, Z * 0.35, s + 1, 2) > 0.64) o.c = mixc(o.c, MOSS, 0.55); o.sp = 0.04; };
function fichte(m, x, y, s, seed, gebunden) {   // junge Fichte (Kegel-Etagen wie BUILD.pine), optional Äste mit Schnur zurückgebunden
  const H = 30 * s, R0 = 7.5 * s; m.cyl(x, y, 0.9 * s, 0, 5 * s, (o, u, vv) => { o.c = mulc(C.bark, 0.8 + hash(Math.floor(u * 2), Math.floor(vv), seed) * 0.4); });
  const tiers = 4; for (let t = 0; t < tiers; t++) { const z0 = 3.5 * s + t * (H - 5 * s) / tiers * 0.95, r = R0 * (1 - t / (tiers + 0.6)) * (gebunden ? 0.72 : 1), h = r * 1.4;
    m.cone(x, y, r, 0.3, z0, h, (o, a, k, X, Y, Z) => { const nd = hash(Math.floor(X * 2), Math.floor(Z * 2), seed + t); if (k < 0.12 && nd < 0.45) { o.skip = true; return; } o.c = mulc(nd > 0.66 ? C.needle2 : nd > 0.93 ? C.needle3 : C.needle, 0.66 + nd * 0.52 + (1 - k) * 0.1); o.sp = 0.04; o.dn = [(nd - 0.5) * 0.6, (hash(Math.floor(Y * 2), Math.floor(Z * 2), seed + 7) - 0.5) * 0.6, 0]; }); }
  if (gebunden) for (const z of [9 * s]) for (let a = -0.4; a < 2.0; a += 0.45) { const rr = R0 * 0.6 * (1 - (z - 3.5 * s) / H) + 0.2; m.ell(x + Math.cos(a) * rr, y + Math.sin(a) * rr, z, 0.3, 0.3, 0.3, o => { o.c = lin('#6a5634'); o.sp = 0.05; }); }   // Schnur: nur ein Band, dunkel
}
function pilz(m, x, y, s) { m.cyl(x, y, 0.35 * s, 0, 1.4 * s, o => { o.c = lin('#efe6d0'); }); m.ell(x, y, 1.5 * s, 1.1 * s, 1.1 * s, 0.7 * s, (o, t, p, X, Y) => { o.c = H2(X * 3, Y * 3, 17) > 0.82 ? lin('#f6f0e4') : lin('#c8281e'); o.sp = 0.35; o.sh = 30; }, null, 1.4 * s); }
// Dach aus Stroh unter dickem Moos (ohne Dachrinne/Windbrett): First entlang X, Fläche vorn nach +Y, Giebel an der +X-Seite; Ränder wulstig
function dach(m, x0, y0, x1, y1, zb, rise, ov) { const ym = (y0 + y1) / 2, hw = (y1 - y0) / 2 + ov, s = rise / hw, dS = m.K > 1 ? 0.25 : 0.5, TH = lin('#5e4a2a'), TH2 = lin('#7a6234');
  const farbe = (o, X, Y, Z, rand) => { const n = fbm(X * 0.22, Y * 0.3 + Z * 0.1, 916, 3), rille = ((Math.abs(Y - ym) * 1.4 + fbm(X * 0.5, 1, 917, 1) * 0.8) % 1.5) < 0.35, mo = n > 0.46;
    o.c = mulc(mo ? mixc(MOSS2, MOSS, fbm(X * 0.6, Y * 0.6, 918, 2)) : mixc(TH, TH2, H2(X, Y, 919)), (rille ? 0.62 : 0.85) + H2(X * 1.5, Y * 1.5, 920) * 0.25 - (rand ? 0.18 : 0)); o.sp = 0.02; o.dn = [(H2(X, Y, 921) - 0.5) * 0.5, 0, (H2(Y, X, 922) - 0.5) * 0.4]; o.bias = 0.3; };
  for (let Y = y0 - ov; Y <= y1 + ov + 1e-6; Y += dS) { const k = Math.abs(Y - ym) / hw, front = Y >= ym; for (let X = x0 - ov; X <= x1 + ov + 1e-6; X += 0.5) { const wulst = (Math.abs(Y - ym) > hw - 1.2 ? 0.6 : 0) + (N(X, Y) * 0.6), Z = zb + rise * (1 - k) + wulst, o = m.reset(); farbe(o, X, Y, Z, 0); if (Y < y0 || Y > y1 || X < x0 || X > x1) o.noH = true; m.put(X, Y, Z, 0, front ? s : -s, 1); } }
  for (let X = x0 - ov; X <= x1 + ov; X += 0.5) for (let t = 0; t <= 1.5; t += 0.5) { const o = m.reset(); farbe(o, X, y1 + ov, zb - t, 1); o.noH = true; m.put(X, y1 + ov, zb - rise * 0 - t + 0.4, 0, 1, 0.3); }   // dicker Moosrand vorn
  for (let Y = y0 - ov; Y <= y1 + ov; Y += 0.5) { const k = Math.abs(Y - ym) / hw, zt = zb + rise * (1 - k); for (let t = 0; t <= 1.5; t += 0.5) { const o = m.reset(); farbe(o, x1 + ov, Y, zt - t, 1); o.noH = true; m.put(x1 + ov, Y, zt - t + 0.4, 1, 0, 0.3); } }   // Rand an der Giebelseite
  for (let Y = y0; Y <= y1; Y += 0.5) { const zt = zb + rise * (1 - Math.abs(Y - ym) / hw) - 0.4; for (let Z = zb; Z <= zt; Z += 0.5) { const o = m.reset(); planks(923)(o, y1 - Y, Z - zb, x1, Y, Z); m.put(x1, Y, Z, 1, 0, 0); } } }   // Giebel aus Brettern
const N = (X, Y) => fbm(X * 0.35, Y * 0.35, 924, 2) - 0.5;
// Hütte: schief, dunkles Holz, Moosdach mit Pilzen, krummer Schornstein; Tür in der +X-Wand (Weg zur Tür), Butzenfenster in der +Y-Wand
// licht: 0 dunkel · 1 schwaches Flackern (Hollow's Eve im Dickicht) · 2 bewohnt (warm orange, grüner Schimmer vom Kupferkessel)
function huette(m, licht, voll) {
  const x0 = 6, x1 = 25, y0 = 5, y1 = 23;
  m.box(x0, y0, 0, x1, y1, 2.2, (o, u, v, X, Y, Z) => { o.c = mulc(mixc(C.rock, C.rock2, fbm(X * 0.4, Z * 0.6 + Y * 0.3, 911, 2)), 0.75 + H2(X + Y, Z, 912) * 0.3); if (fbm(X * 0.3, Y * 0.3, 913, 2) > 0.58) o.c = mixc(o.c, MOSS, 0.6); }, mFlat(C.rock2));
  m.box(x0, y0, 2.2, x1, y1, 10.5, planks(914), mFlat(PLANKD));
  for (const [x, y] of [[x1, y1], [x0, y1], [x1, y0]]) m.box(x - 0.6, y - 0.6, 0, x + 0.4, y + 0.4, 10.8, (o, u, v) => { o.c = mulc(PLANKD, 0.85 + hash(1, Math.floor(v), 915) * 0.3); });   // Eckbalken
  // Dach: dick, tief, schief (First leicht verdreht), Moos und Pilze
  dach(m, x0, y0, x1, y1, 10.5, 8, 1.8);
  for (const [x, y, z] of [[10, 21.5, 12.6], [12, 22.6, 11.8], [20, 21, 13], [17.5, 9, 14.5]]) pilz(m, x, y, 1);
  // krummer Schornstein
  const st = (o, t, k, X, Y, Z) => { o.c = mulc(mixc(C.rock, C.rock2, H2(X, Z * 1.5, 921)), 0.7 + H2(X + 3, Z, 922) * 0.35); if ((Z % 2.2) < 0.4) o.c = mulc(o.c, 0.7); };
  m.tube([10, 10, 12], [10.8, 10.4, 21], 1.9, st); m.tube([10.8, 10.4, 21], [12.2, 11, 25.5], 1.7, st); m.ell(12.3, 11, 25.8, 1.9, 1.9, 0.6, o => { o.c = lin('#2a2420'); });
  if (licht >= 1) m.smoke.push([12.3, 11, 26.5]);
  // Tür (+X-Wand, Y 14,5–21): Bretter, Eisenring; bewohnt: warmer Spalt
  Q(m, 'x', x1 + 0.25, 14.5, 21, 0, 9, (o, u, v) => { o.bias = 0.3; const e = u < 0.5 || u > 6 || v > 8.5; o.c = e ? PLANKD : mulc(lin('#3a2416'), (Math.floor(u / 1.6) % 2 ? 0.8 : 1) * (0.85 + hash(Math.floor(u / 1.6), Math.floor(v), 923) * 0.3)); if (Math.abs(u - 1.6) < 0.5 && Math.abs(v - 4.4) < 0.5) { o.c = lin('#5a5a62'); o.sp = 0.7; o.sh = 40; } if (licht === 2 && u > 6.0 && u < 6.5 && v < 8.4) { o.c = lin('#ffb058'); o.e = E(lin('#ffb058'), 1.6); } });
  m.box(x1 + 0.2, 14, 9, x1 + 1.2, 21.5, 9.6, mFlat(PLANKD));   // Sturz
  // Butzenfenster (+Y-Wand)
  Q(m, 'y', y1 + 0.25, 11, 17.5, 3.8, 8.6, (o, u, v) => { o.bias = 0.3; const fr = u < 0.5 || u > 6 || v < 0.5 || v > 4.3; if (fr) { o.c = PLANKD; return; } const cu = (u - 0.5) % 1.8, cv = (v - 0.5) % 1.9, rim = Math.hypot(cu - 0.9, cv - 0.95) > 0.75; o.sp = 0.8; o.sh = 50;
    if (licht === 2) { o.c = rim ? lin('#6a4a20') : (v < 2.2 ? lin('#ffb85a') : lin('#ff9a3a')); o.e = E(rim ? lin('#8aff7a') : lin('#ffb050'), rim ? 0.55 : 1.5); }
    else if (licht === 1) { o.c = rim ? lin('#2a3a24') : lin('#5a3418'); o.e = E(rim ? GLOWG : lin('#ff8a30'), rim ? 0.25 : 0.55); }
    else { o.c = rim ? lin('#2a2a24') : mixc(lin('#1c2430'), lin('#3a4a50'), (u + v) % 2 < 1 ? 0.7 : 0.2); } });
  m.box(10.4, y1 + 0.2, 3, 18.1, y1 + 1.2, 3.6, mFlat(PLANKD));
  if (licht === 2) { m.light(14, y1 + 5, 6, 46, lin('#ffa850'), 1.0, 'win'); m.light(26, 18, 4, 26, lin('#ffb058'), 0.5, 'win'); }
  else if (licht === 1) m.light(14, y1 + 4, 6, 22, lin('#ff9a40'), 0.45, 'win');
  if (!voll) return;
  // Kräuterbündel unterm Vordach (+Y), Reisigbesen, Windspiel aus Löffeln und Schlüsseln, Regentonne, Holzstoß, Eule auf dem First
  for (let k = 0; k < 6; k++) { const x = 8 + k * 2.9, y = y1 + 1.9, h = 2.4 + (k % 3) * 0.5; m.tube([x, y, 10.2], [x, y, 9.2], 0.15, o => { o.c = lin('#8a6a3a'); }); m.ell(x, y, 9.2 - h / 2, 0.7, 0.6, h / 2, (o, t, p, X, Y, Z) => { o.c = mulc(k % 2 ? lin('#6a7a3a') : lin('#8a6a4a'), 0.75 + H2(X, Z, 930 + k) * 0.4); }); }
  m.tube([x1 + 1.6, 11.5, 0.4], [x1 + 0.8, 12.5, 8.5], 0.28, o => { o.c = lin('#5a3e22'); }); m.cone(x1 + 1.6, 11.4, 1.3, 0.35, 0, 3.2, o => { o.c = lin('#b8964a'); o.sp = 0.05; });
  const wx = x1 + 1.3, wy = y1 + 1.3; m.tube([wx - 1.4, wy, 10.6], [wx + 1.4, wy, 10.6], 0.15, o => { o.c = PLANKD; });
  for (let k = 0; k < 5; k++) { const x = wx - 1.3 + k * 0.65, L = 2 + (k % 3) * 0.7; m.tube([x, wy, 10.5], [x, wy, 10.5 - L], 0.06, o => { o.c = lin('#8a8a8a'); }); m.ell(x, wy, 10.3 - L, k % 2 ? 0.28 : 0.4, 0.2, k % 2 ? 0.5 : 0.35, o => { o.c = lin('#c8ccd4'); o.sp = 0.9; o.sh = 60; }); }
  m.cyl(28.4, 7.5, 2.3, 0, 5, (o, u, v) => { o.c = mulc(lin('#4a3424'), (v % 2.2) < 0.4 ? 0.55 : 0.85 + hash(Math.floor(u), 1, 931) * 0.2); }, o => { o.c = lin('#1e2a34'); o.sp = 0.9; o.sh = 60; });
  for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) { const y = 26.5 + k * 1.6 + r * 0.8, z = 0.8 + r * 1.4; m.tube([3.5, y, z], [10.5, y, z], 0.72, (o, t, kk, X) => { o.c = X > 10.2 ? lin('#c0965c') : mulc(C.bark, 0.75 + hash(Math.floor(X), Math.floor(t * 2), 932) * 0.35); }); }
  m.ell(17, 14, 20, 0.9, 0.8, 1.2, o => { o.c = lin('#3a3026'); }); m.ell(17, 14.6, 20.6, 0.38, 0.3, 0.3, o => { o.c = lin('#e8c040'); o.e = E(lin('#e8c040'), 0.8); });
  m.ell(16.6, 13.6, 21.4, 0.18, 0.18, 0.3, o => { o.c = lin('#3a3026'); }); m.ell(17.4, 13.6, 21.4, 0.18, 0.18, 0.3, o => { o.c = lin('#3a3026'); });
}
const boden = (m, pfad) => gnd(m, 0.5, 0.5, 31.5, 31.5, (o, u, v, X, Y) => { litter(941)(o, u, v, X, Y); if (pfad && X > 24 && Y > 15 && Y < 23) { o.c = mulc(lin('#5a4630'), 0.75 + H2(X, Y, 942) * 0.3); } });
// 1 Dickicht: dichte junge Fichten vor der Hütte, Moosdach dazwischen, Spitze des Schornsteins
const dickicht = (m, e) => { boden(m, 0); huette(m, e ? 1 : 0, 0); for (const [x, y, s, sd] of [[27, 6, 0.95, 951], [27.5, 17, 1.05, 952], [21, 28, 1, 953], [11, 28.5, 0.92, 954], [29, 28.5, 0.85, 955], [4, 27, 0.8, 956]]) fichte(m, x, y, s, sd); for (const [x, y] of [[24, 26], [16, 29], [30, 12], [5, 30]]) m.ell(x, y, 1, 2.2, 2.2, 1.4, (o, t, p, X, Y, Z) => { const n = H2(X, Y + Z, 957); o.c = mulc(n > 0.5 ? lin('#2e4a26') : lin('#3e5e2e'), 0.7 + n * 0.4); o.sp = 0.05; }); pilz(m, 23.5, 30, 0.8); };
def('hx_huette1', 2, 2, 70, m => dickicht(m, 0));
def('hx_huette1e', 2, 2, 70, m => dickicht(m, 1));
// 2 Entdeckt: Äste zur Seite gebunden, Hütte ganz zu sehen, Pfad zur Tür
def('hx_huette2', 2, 2, 70, m => { boden(m, 1); huette(m, 2, 1); pilz(m, 3, 3, 0.9); pilz(m, 29.5, 3.5, 0.7); });
def('hx_jung', 1, 1, 50, m => { fichte(m, 8, 8, 0.78, 961, 1); });
for (const [id, s] of [['hx_setz1', 0.28], ['hx_setz2', 0.48], ['hx_setz3', 0.68]]) def(id, 1, 1, 46, m => { gnd(m, 4, 4, 12, 12, (o, u, v, X, Y) => { if ((X - 8) ** 2 + (Y - 8) ** 2 > 14) { o.skip = true; return; } o.c = mulc(lin('#4a3622'), 0.8 + H2(X, Y, 971) * 0.3); }); fichte(m, 8, 8, s, 972); });

// ---------- Hester Magby: Pixel-Figur (fein 28×36, grob 14×18; Füße in Zeile 28 bzw. 14 wie die Leute) ----------
const PAL = { H: '#6e4a2c', h: '#47301c', J: '#93693f', R: '#d63a2a', r: '#4f7a2a', S: '#e8b48e', s: '#c08462', W: '#e4dfd4', w: '#a9a396', G: '#2a2420', L: '#c8f0d0', M: '#a8584a',
  Y: '#d8a838', y: '#a07420', C: '#58723a', c: '#3d5228', K: '#728e4a', P: '#c9a23a', Q: '#a8502c', X: '#c9a23a', Z: '#5a3a22', B: '#5a3820', b: '#2e1c10', N: '#7e5636', E: '#c0392b', F: '#cdb88c',
  O: '#b48c54', o: '#7a5a30', V: '#5f8f3a', v: '#8ab85a', U: '#3a2a20', T: '#8a2a2a', t: '#e8d8b0' };
const FRONT = ['..................Jh........', '..............hHHHJh........', '.............hHRrHHh........', '.............hhhhhhh........', '..........hhHHHHHHHHJJh.....', '...........hhhhhhhhhhh......', '.............wsSSSsWw.......', '.............GLGSGLWw.......', '.............sSSSMsWw.......', '...........cyYYYYYYyWw......', '..........cCCYYyYYCKWw......', '.........cCCCKCCyYCCKw......', '........oOcCQQCCyCCKCc......', '.......oVvVOQQCCCCCKCc......', '.......oOOOoCCCCPPCKCc......', '........oooCcXZXZPCCKc......', '..........cCcZXZXCcCc.......', '..........NBBEBb.NBBFBb.....', '.........bbbbbbb.bbbbbbbb...'];
const BACK = ['..........hJ................', '..........hJHHHh............', '..........hHHHHHh...........', '.........hhhhhhhh...........', '.....hhJHHHHHHHHHhh.........', '......hhhhhhhhhhhh..........', '..........wWWWWw............', '..........wWWWWw............', '.........yYYWwYYy...........', '........cYYyWwYyCc..........', '........cCCCWwCCCc..........', '.......cCKCCWwCQQCc.........', '.......cCKCCCwCQQCc.........', '.......cCKCCCCCCCCcoOo......', '.......cCKPPCCCCCCcoVvVo....', '.......cCKPPCCCXZCcOOOo.....', '........cCcCcCCZXcC.oo......', '........bNBBb.bNBBb.........', '........bbbbb.bbbbb.........'];
const PORT = ['........................', '...............JJh......', '..........hhHHHJh.......', '.........hHHHHHHHh......', '........hHRrHHHHHHh.....', '........hRRrhhhhhhh.....', '....hhhHHHHHHHHHHHHJJh..', '...hhhhhhhhhhhhhhhhhhhh.', '......wwssSSSSSSsWWw....', '.....wWsSSSSSSSSSsWWw...', '.....wWsGGGSSSGGGsSWw...', '.....wWGLULGGGLULGSWw...', '.....wWsGGGSsSGGGsWWw...', '......wsSSSSssSSSSsWWw..', '......wsSSSSsSSSSSsWWw..', '.......sSSSsMMsSSssWw...', '........sSSSSSSSsYWw....', '.....yyYYYYYYYYYYYYWw...', '...cCyYYYYyyYYYYYyCWwC..', '..cCCCCYYyYYCCCCCCKWwCc.', '.cCCCCCCYYYCCQQCCCCKCCc.', '.cCCPPCCCyYCCQQCCCCKCCCc', 'cCCCPPCCCCCCCCCCCCCKCCCc', 'cCCCCCCCCCCCCCCCCCCKCCCc'];
const Y0 = 10, FW = 28, FH = 36, AY = 28;
const mirror = rows => rows.map(r => r.split('').reverse().join(''));
function shiftSeg(s, a, b, d) { const out = s.split(''); for (let i = a; i < b; i++) out[i] = '.'; for (let i = a; i < b; i++) { const j = i + d; if (s[i] !== '.' && j >= 0 && j < FW) out[j] = s[i]; } return out.join(''); }
function beine(rows, k) {   // Laufbilder: 0 linker Stiefel vor, 1 Mitte (Wippen), 2 rechter Stiefel vor, 3 Mitte
  let r = rows.slice(); const n = r.length; if (k === 1 || k === 3) r = r.slice(1).concat(['.'.repeat(FW)]);
  if (k === 0) { r[n - 2] = shiftSeg(rows[n - 2], 0, 15, -1); r[n - 1] = shiftSeg(rows[n - 1], 0, 15, -1); }
  if (k === 2) { r[n - 2] = shiftSeg(rows[n - 2], 15, FW, 1); r[n - 1] = shiftSeg(rows[n - 1], 15, FW, 1); }
  return r; }
function buecken(rows) {   // Oberkörper 3 Zeilen tiefer und 2 nach vorn, Stiefel bleiben
  const n = rows.length, out = rows.map(() => '.'.repeat(FW)); for (let i = 0; i < n - 3; i++) { const src = rows[i], j = i + 3; if (j >= n - 2) continue; out[j] = shiftSeg(src, 0, FW, 2); }
  out[n - 2] = rows[n - 2]; out[n - 1] = rows[n - 1]; const m = out[n - 3].split(''); const prev = shiftSeg(rows[n - 6], 0, FW, 2); for (let i = 0; i < FW; i++) if (m[i] === '.' && prev[i] !== '.') m[i] = prev[i]; out[n - 3] = m.join(''); return out; }
const LIN = {}; for (const k in PAL) LIN[k] = lin(PAL[k]);
// Sprite aus Zeichen: fein (k = 1) oder grob (k = 2, je 2×2 Block gemittelt)
function sprite(rows, grob) { const w = grob ? FW / 2 : FW, h = grob ? FH / 2 : FH, n = w * h, s = { w, h, ax: w / 2, ay: grob ? AY / 2 : AY, alb: new Float32Array(n * 3), nrm: new Float32Array(n * 3), emi: new Float32Array(n * 3), a: new Float32Array(n), spec: new Float32Array(n) };
  const at = (x, y) => { const r = rows[y - Y0]; return r ? r[x] || '.' : '.'; }, cx = 14;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const cs = grob ? [at(2 * x, 2 * y), at(2 * x + 1, 2 * y), at(2 * x, 2 * y + 1), at(2 * x + 1, 2 * y + 1)].filter(c => c !== '.') : [at(x, y)].filter(c => c !== '.'); if (!cs.length || (grob && cs.length < 2)) continue;
    const i = y * w + x, c = [0, 0, 0]; for (const ch of cs) { const l = LIN[ch]; c[0] += l[0]; c[1] += l[1]; c[2] += l[2]; } s.alb[i * 3] = c[0] / cs.length; s.alb[i * 3 + 1] = c[1] / cs.length; s.alb[i * 3 + 2] = c[2] / cs.length;
    const fx = grob ? 2 * x + 1 : x + 0.5, dx = (fx - cx) / 7, top = cs.some(ch => ch === 'H' || ch === 'J') && cs.every(ch => 'HhJRr'.includes(ch)); s.nrm[i * 3] = Math.max(-0.9, Math.min(0.9, dx)); s.nrm[i * 3 + 1] = top ? 0.4 : 0.7; s.nrm[i * 3 + 2] = top ? 0.85 : 0.42;
    s.a[i] = 1; s.spec[i] = cs.includes('L') ? 0.7 : cs.includes('B') || cs.includes('N') ? 0.25 : 0.08; if (cs.includes('L')) { const e = lin('#a8ffb8'); s.emi[i * 3] = e[0] * 0.6; s.emi[i * 3 + 1] = e[1] * 0.6; s.emi[i * 3 + 2] = e[2] * 0.6; } }
  return s; }
// feine Fassung im Format der Nah-Ebene (nahdetail.js compactFig): rgb (sqrt-kodiert + Deckkraft), sh (Sonne, Himmel), emi
const enc = v => v <= 0 ? 0 : v >= 1 ? 255 : Math.round(Math.sqrt(v) * 255), SQ = Math.SQRT1_2;
function kompakt(S) { const SUN = WART.SUN || [-0.45, 0.55, 0.7], n = S.w * S.h, rgb = new Uint32Array(n), sh = new Uint16Array(n); let emi = null;
  for (let k = 0; k < n; k++) { const a = S.a[k]; if (a <= 0.02) continue; const k3 = k * 3, nx = S.nrm[k3], ny = S.nrm[k3 + 1], nz = S.nrm[k3 + 2], wx = (nx + ny) * SQ, wy = (ny - nx) * SQ, nl = wx * SUN[0] + wy * SUN[1] + nz * SUN[2];
    rgb[k] = ((Math.min(255, Math.round(a * 255)) << 24) | (enc(S.alb[k3 + 2]) << 16) | (enc(S.alb[k3 + 1]) << 8) | enc(S.alb[k3])) >>> 0;
    sh[k] = Math.min(255, Math.round(Math.max(0, (nl + 0.3) / 1.3) * 255)) | (Math.min(255, Math.round((0.62 + 0.38 * Math.max(0, nz)) * 255)) << 8);
    const e0 = S.emi[k3], e1 = S.emi[k3 + 1], e2 = S.emi[k3 + 2]; if (e0 > 0.004 || e1 > 0.004 || e2 > 0.004) { if (!emi) emi = new Uint32Array(n); emi[k] = (Math.min(255, e2 * 48) << 16) | (Math.min(255, e1 * 48) << 8) | Math.min(255, e0 * 48); } }
  return { w: S.w, h: S.h, ax: S.ax, ay: S.ay, rgb, sh, emi, last: 0, key: 'hester' }; }
function paar(rows) { const g = sprite(rows, true), f = sprite(rows, false); g._nh = kompakt(f); g._nh.sp = g; return g; }
const FIG = {};
function baue(pose) {   // Richtungen: 0 +X (vorn rechts), 1 +Y (vorn links, gespiegelt), 2 −Y (hinten rechts), 3 −X (hinten links, gespiegelt)
  const base = [FRONT, mirror(FRONT), BACK, mirror(BACK)].map(r => pose === 'pick' ? buecken(r) : r), walk = base.map(r => [0, 1, 2, 3].map(k => paar(beine(r, k)))), idle = base.map(r => paar(r));
  return { key: 'hester_' + pose, get(a, dir, fr) { dir = (dir | 0) & 3; if (typeof a === 'number') return walk[dir][a & 3]; return idle[dir]; } }; }
function fig(pose) { pose = pose === 'pick' ? 'pick' : 'std'; return FIG[pose] || (FIG[pose] = baue(pose)); }
let PORTC = null;
function port() { if (PORTC) return PORTC; const c = document.createElement('canvas'); c.width = 48; c.height = 48; const g = c.getContext('2d'); PORT.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const ch = r[x]; if (ch === '.') continue; g.fillStyle = PAL[ch]; g.fillRect(x * 2, y * 2, 2, 2); } }); return PORTC = c; }
// Fußspuren im feuchten Waldboden (Welt-Punkte; ctx = Spielbild in Welt-Auflösung): L = [[sx, sy, art, seite]] art 0 Stiefel, 1 Turnschuh
function spuren(ctx, L, a, nacht) { const n = Math.max(0, Math.min(1, nacht || 0)), rand = n > 0.4 ? '#7c8aa0' : '#b8a888';   // nasser Rand fängt etwas Licht (kein Leuchten)
  for (const [x, y, art, s] of L) { const X = Math.round(x), Y = Math.round(y);
    if (art === 0) { ctx.globalAlpha = a * (0.5 + n * 0.25); ctx.fillStyle = '#140d08'; ctx.fillRect(X, Y, 2, 1); ctx.globalAlpha = a * (0.32 + n * 0.15); ctx.fillRect(X - 1 + s * 2, Y - 1 + s, 1, 1); ctx.globalAlpha = a * (0.14 + n * 0.08); ctx.fillStyle = rand; ctx.fillRect(X + (s ? -1 : 2), Y, 1, 1); }   // Stiefel: Sohle + Absatz, nasser Rand
    else { ctx.globalAlpha = a * (0.36 + n * 0.2); ctx.fillStyle = '#1e1812'; ctx.fillRect(X, Y, 1, 1); } }   // Turnschuh: halb so groß
  ctx.globalAlpha = 1; }
window.HEXEART = { fig, port, spuren, _maps: { FRONT, BACK, PORT } };
})();
