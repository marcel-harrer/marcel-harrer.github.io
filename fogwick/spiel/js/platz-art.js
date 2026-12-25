// platz-art.js – H1/H2-Grafik (25.12.2026): Hauptplatz-Teile und Frostlight-Market-Buden als 3D-Punktmodelle (WART.K2, gleiches Licht wie Häuser).
// Gebaut von vorn (+Y = Front, Kamera sieht +X und +Y), gedrehte Ansichten füllt K2 selbst (Rückwand). Lichter über m.light (nachts), Leuchtfarben o.e.
//  hp_bude       1×1  Weihnachtsbude. v = Art (0 Punsch, 1 Lebkuchen & Kekse, 2 gebrannte Mandeln, 3 Holzspielzeug & Kugeln, 4 Mützen & Fäustlinge, 5 Bratwurst-Rost, 6 Christbaum-Stand)
//                     | zu 8 (Aufbau: Laden zu, Lichter aus) | Schnee 16 | Verkäufer 32
//  hp_feuerkorb  1×1  Feuerkorb mit Baumstamm-Bänken. v = Schnee | brennt 2
//  hp_krippe     1×1  Krippen-Holzstall mit Laterne, Schaf und Esel. v = Schnee | Laterne an 2
//  hp_chor       1×1  Chor-Podest mit drei Sängern. v = Schnee | singt 2
//  hp_fahnenmast 1×1  Fahnenmast mit Stadtfahne (Nebelblau, goldene Laterne). v = Schnee | Fest-Girlande 2
//  hp_uhr        1×1  Rathaus-Uhr auf gusseiserner Säule. v = Schnee | Kranz 2
//  hp_buehne     3×3  Bühnen-Fläche (Holzpodest, Traverse, Scheinwerfer, Boxen). v = Schnee | Lichterkette an 2
//  hp_fahnen     1×1  Fahnenreihe (drei Banner). v = Schnee | Girlande 2
(function () {
'use strict';
const K = window.WART && WART.K2; if (!K) { console.warn('platz-art: WART.K2 fehlt'); return; }
const { def, lin, mulc, mixc, hash } = K, E = (c, k) => mulc(c, k);
const C = {
  holz: lin('#9a6c40'), holzH: lin('#c08a54'), holzD: lin('#5e3e22'), holzS: lin('#3e2816'), dach: lin('#6a2e22'), dachD: lin('#4a1e16'), schnee: lin('#eef3f8'), schneeB: lin('#c4d2e4'),
  nadel: lin('#1f4a2c'), nadel2: lin('#2e6238'), nadel3: lin('#4a8a4a'), warm: lin('#ffb060'), innen: lin('#3a2418'), innenW: lin('#7a4a28'),
  rot: lin('#c42c28'), rotD: lin('#7e1a18'), gold: lin('#e0b448'), goldH: lin('#ffe08a'), creme: lin('#f4e8cc'), weiss: lin('#fbf6ec'), gruen: lin('#2f7a44'), gruenD: lin('#1e5230'),
  blau: lin('#2c4c9c'), nebel: lin('#5a7cae'), nebelD: lin('#3a5a8a'), pflaume: lin('#6a2a5a'), braun: lin('#7a4a24'), kupfer: lin('#c4743a'), kupferD: lin('#7a4220'),
  eisen: lin('#2c2e34'), eisen2: lin('#4a4e58'), haut: lin('#e8b890'), haut2: lin('#c89070'), stroh: lin('#d8b860'), strohD: lin('#a88a40'), stein: lin('#a8a090'), steinD: lin('#7a7468'),
  glut: lin('#ff6a1a'), flamme: lin('#ffd050'), lebk: lin('#8a4e24'), keks: lin('#d8a860'), mandel: lin('#9a5a2a'), wolle: lin('#f0ece2'), esel: lin('#8a8278'), pink: lin('#ff4fa8'), tuerkis: lin('#3fd8d0'),
  gruen2: lin('#3a6a48'), schw: lin('#1a1614'),
};
const BIRNE = [lin('#ffe6a8'), lin('#ff9a3a'), lin('#e8402e'), lin('#3fae5a'), lin('#4a7ae8')];
const pk = (m, X, Y, Z, nx, ny, nz, c, f) => { const o = m.reset(); o.c = c; if (f) f(o); m.put(X, Y, Z, nx, ny, nz); };
const kugel = (m, cx, cy, cz, r, mat) => m.ell(cx, cy, cz, r, r, r, mat);
// Bretter: senkrecht (Breite bw), dunkle Fugen, Sockel dunkler
function brett(o, u, z, s, bw, base) { const bd = Math.floor(u / (bw || 1.5)); o.c = mulc(base || C.holz, 0.82 + hash(bd, 3, s) * 0.2 + (hash(bd, Math.floor(z / 2.5), s + 7) - 0.5) * 0.06); if ((u % (bw || 1.5)) < 0.45) o.c = mulc(C.holzD, 0.95); if (z < 0.9) o.c = mulc(C.holzD, 0.78); o.sp = 0.05; }
// Figur (Maßstab der Stadt: Erwachsene ~11 hoch). o: { mantel, schal, muetze, haar, buch, z0, dreh }
function figur(m, x, y, o) { const z0 = o.z0 || 0, ma = o.mantel || C.rot;
  for (const dx of [-0.55, 0.55]) m.rod([x + dx, y, z0], [x + dx, y, z0 + 3.4], 0.42, q => { q.c = C.schw; });
  m.ell(x, y, z0 + 5.2, 1.25, 0.9, 2.2, q => { q.c = ma; q.sp = 0.08; });
  if (o.schal) m.ell(x, y + 0.1, z0 + 7.1, 1.05, 0.8, 0.45, q => { q.c = o.schal; });
  kugel(m, x, y, z0 + 8.3, 0.95, q => { q.c = C.haut; q.sp = 0.1; });
  if (o.muetze) { m.ell(x, y, z0 + 8.9, 1.02, 1.02, 0.65, q => { q.c = o.muetze; }); kugel(m, x, y, z0 + 9.7, 0.38, q => { q.c = C.weiss; }); }
  else if (o.haar) m.ell(x, y - 0.1, z0 + 8.8, 1, 1, 0.6, q => { q.c = o.haar; });
  if (o.buch) m.box(x - 0.8, y + 0.8, z0 + 5.4, x + 0.8, y + 1.1, z0 + 6.6, q => { q.c = C.weiss; q.bias = 0.6; }, q => { q.c = C.rotD; });
  else for (const s of [-1, 1]) m.rod([x + s * 1.1, y, z0 + 6.6], [x + s * 1.25, y + 0.3, z0 + 4.4], 0.36, q => { q.c = mulc(ma, 0.85); }); }
// Tannengirlande mit Birnchen entlang der Front (y), von xa bis xb, Höhe z, Durchhang
function girlande(m, xa, xb, y, z, an, s) { for (let u = xa; u <= xb + 1e-6; u += 0.4) { const k = (u - xa) / (xb - xa), sag = Math.sin(k * Math.PI * 3) ** 2 * 0.8; for (const dz of [0, 0.45]) pk(m, u, y, z - sag - dz, 0, 1, 0.3, mulc(hash(Math.floor(u * 3), dz * 2, s) > 0.5 ? C.nadel2 : C.nadel, 0.8 + hash(Math.floor(u * 2.5), 7, s) * 0.4), q => { q.bias = 0.8; }); }
  const n = Math.max(3, Math.round((xb - xa) / 1.9)); for (let i = 0; i <= n; i++) { const u = xa + (xb - xa) * i / n, k = i / n, sag = Math.sin(k * Math.PI * 3) ** 2 * 0.8, col = BIRNE[(i + s) % BIRNE.length];
    kugel(m, u, y + 0.25, z - sag - 0.9, 0.36, q => { q.c = an ? mixc(col, [1, 1, 1], 0.3) : mulc(col, 0.5); q.e = an ? E(col, 2.2) : null; q.bias = 1; q.fine = true; }); } }
// ====================== Weihnachtsbude ======================
const SCHILD = [[C.rotD, C.gold], [C.braun, C.weiss], [C.blau, C.goldH], [C.gruenD, C.gold], [C.pflaume, C.creme], [lin('#4a2a16'), C.goldH]];
// Bildzeichen auf dem Giebelschild (14×10, je Art): Tasse, Herz, Tüte, Schaukelpferd, Fäustling, Wurst, Tanne
const PIKT = [
  ['.w..w...', '..w..w..', 'rrrrrrr.', 'rRRRRRrr', 'rRRRRRr.', '..rrrr..'],
  ['.bb..bb.', 'bLLbbLLb', 'bLwLLwLb', '.bLLLLb.', '..bLLb..', '...bb...'],
  ['..mMmM..', '.cccccc.', '.cRcRcc.', '..cccc..', '..cRc...', '...c....'],
  ['......kK', '.....kKK', 'rrrrrrK.', 'rRRRRRr.', '.k...k..', 'yyyyyyyy'],
  ['..rrr...', '.rRRRrr.', '.rRwRRr.', '.rRRRRr.', '.wwwww..', '.wcwcw..'],
  ['.y......', 'yyy.....', '.ybbbbb.', '..bBBBBb', '..bBBBBb', '...bbbb.'],
  ['...y....', '...g....', '..gGg...', '.gGgGg..', 'gGgGgGg.', '...t....'],
];
const PK = { w: lin('#fbf6ec'), r: lin('#b8282a'), R: lin('#e85040'), b: lin('#4a2a14'), L: lin('#a8622c'), m: lin('#7a4220'), M: lin('#b87838'), c: lin('#f0e2c0'), k: lin('#2a1e16'), K: lin('#8a5a30'), y: lin('#e8b838'), g: lin('#245a30'), G: lin('#44904a'), t: lin('#6a4426'), B: lin('#b06030') };
// Markisen-Farben je Art (Streifen a/b)
const MARK = [[lin('#c42c28'), lin('#fbf3e4')], [lin('#2f7a44'), lin('#fbf3e4')], [lin('#2c4c9c'), lin('#fbf3e4')], [lin('#d8a020'), lin('#c42c28')], [lin('#7a3a8a'), lin('#f4e8cc')], [lin('#d8682a'), lin('#5a3418')]];
const grau = c => mixc(c, lin('#7a7268'), 0.55);
// ====================== H3 Herbst: Themen für Buden (th 1 Harvest Fair, th 2 Hollow's Eve) ======================
const PIKTH = [
  ['...g....', '..rgr...', '.rRRRr..', '.rRwRr..', '.rRRRr..', '..rrr...'],                    // Apfel
  ['........', '..LLLL..', '.LcLLcL.', 'LLLLLLLL', 'LLLLLLLL', '.bbbbbb.'],                    // Erntebrot
  ['.y......', 'yyy.....', '.ybbbbb.', '..bBBBBb', '..bBBBBb', '...bbbb.'],                    // Wurst
  ['..bbbb..', '.yyyyyy.', '.yYyyyy.', '.yyyyyy.', '.yyYyyy.', '..yyyy..'],                    // Honigtopf
  ['..www...', '.wwwww..', '.yyyyyyb', '.yYyyy.b', '.yyyyyyb', '.yyyyy..'],                    // Bierkrug
  ['...g....', '..gb....', '.oOoOo..', 'oOoOoOo.', 'oOoOoOo.', '.ooooo..'],                    // Kürbis
];
const PIKTG = [
  ['...k....', '...k....', '..rRr...', '.rRRRr..', '.rRRRr..', '..rrr...'],                    // Toffee-Apfel am Stiel
  ['...g....', '.oOoOo..', 'oOkOkOo.', 'oOOOOOo.', 'oOkkkOo.', '.ooooo..'],                    // Kürbisgesicht
  ['kkkkkkk.', 'kwkkkwk.', 'kkkkkkk.', 'kRRRRRk.', 'kRRRRRk.', 'kkkkkkk.'],                    // Videokassette
  ['........', '.VV..VV.', 'VkkVVkkV', 'VkkVVkkV', '.VVVVVV.', '..V..V..'],                    // Maske
  ['.k....k.', '..k..k..', '.LLLLLL.', 'LLwLLwLL', 'LLLkkLLL', '.LLLLLL.'],                    // Spinnen-Krapfen
];
Object.assign(PK, { o: lin('#c25a1a'), O: lin('#f08a28'), Y: lin('#ffe07a'), V: lin('#7a3a8a') });
const MARKH = [[lin('#3a7a3a'), lin('#f4e8cc')], [lin('#c89a40'), lin('#7a4a24')], [lin('#8a2a22'), lin('#f4e8cc')], [lin('#e0b030'), lin('#6a4426')], [lin('#2c4c7c'), lin('#e8d8b0')], [lin('#d8682a'), lin('#3a5a2a')]];
const OR = lin('#e8741e'), SW = lin('#1e1a1c');
const MARKG = [[OR, SW], [SW, OR], [lin('#5a2a7a'), SW], [OR, lin('#5a2a7a')], [SW, OR]];
function girlandeH(m, xa, xb, y, z, an, s, th) {   // Herbstlaub (Harvest) bzw. Papierfledermäuse + Lampions (Hollow)
  for (let u = xa; u <= xb + 1e-6; u += 0.4) { const k = (u - xa) / (xb - xa), sag = Math.sin(k * Math.PI * 3) ** 2 * 0.8, n = hash(Math.floor(u * 3), 3, s + 9);
    const c = th === 1 ? [lin('#c8601c'), lin('#e0a020'), lin('#a83020'), lin('#6a8a2a')][(n * 4) | 0] : lin('#3a3034'); pk(m, u, y, z - sag, 0, 1, 0.3, c, o => { o.bias = 0.8; }); if (th === 1) pk(m, u, y, z - sag - 0.45, 0, 1, 0.3, mulc(c, 0.85), o => { o.bias = 0.8; }); }
  const n = Math.max(3, Math.round((xb - xa) / 2.2)); for (let i = 0; i <= n; i++) { const u = xa + (xb - xa) * i / n, k = i / n, sag = Math.sin(k * Math.PI * 3) ** 2 * 0.8;
    if (th === 2 && i % 2) { for (const dx of [-0.7, -0.35, 0, 0.35, 0.7]) pk(m, u + dx, y + 0.2, z - sag - 0.6 - (Math.abs(dx) > 0.5 ? -0.25 : Math.abs(dx) * 0.4), 0, 1, 0.1, SW, o => { o.bias = 1; o.fine = true; }); continue; }
    const col = th === 1 ? lin('#ffd070') : OR; kugel(m, u, y + 0.25, z - sag - 1, th === 2 ? 0.55 : 0.4, o => { o.c = an ? mixc(col, [1, 1, 1], 0.2) : mulc(col, 0.6); o.e = an ? E(col, 1.6) : null; o.bias = 1; }); } }
function wareH(m, art, y1, z) { const yc = y1 + 1.2;
  if (art === 0) { for (const [x, c] of [[4.2, C.rot], [7, lin('#7aa83a')], [9.8, lin('#e0a020')], [12.4, C.rot]]) { m.box(x - 1.2, yc - 0.8, z, x + 1.2, yc + 0.8, z + 1, o => { o.c = C.holzH; }); m.ell(x, yc, z + 1.2, 1.1, 0.7, 0.6, (o, t, p, X, Y, Z) => { o.c = mulc(c, 0.85 + hash(X * 4 | 0, Y * 4 | 0, 211) * 0.25); o.sp = 0.4; }); } }
  else if (art === 1) { for (const [x, r] of [[4.4, 1.4], [8, 1.7], [11.6, 1.4]]) { m.ell(x, yc, z + 0.7, r, r * 0.8, 0.9, (o, t, p, X, Y, Z) => { o.c = Z > z + 1.2 && Math.floor(X * 2) % 3 === 0 ? lin('#e8c890') : lin('#b8783a'); o.sp = 0.2; }); } for (let i = 0; i < 3; i++) m.rod([5.6 + i * 2.4, yc - 0.8, z + 0.4], [6.2 + i * 2.4, yc + 0.6, z + 3], 0.3, o => { o.c = lin('#d8b060'); }); }
  else if (art === 2) { m.box(3, yc - 1, z, 10, yc + 1, z + 1.3, o => { o.c = C.eisen; }, (o, u, w) => { const g = (Math.floor(u / 0.6) % 2) === 0; o.c = g ? C.eisen2 : mixc(C.glut, C.schw, 0.3); o.e = g ? null : E(C.glut, 1.2); }); for (let i = 0; i < 5; i++) m.rod([3.7 + i * 1.35, yc - 0.8, z + 1.7], [4 + i * 1.35, yc + 0.8, z + 1.7], 0.45, o => { o.c = i % 2 ? lin('#9a4a20') : lin('#b8602a'); }); m.smoke.push([6.5, yc, z + 2.6]); for (let i = 0; i < 3; i++) m.rod([11 + i * 1.1, yc - 0.6, z + 3.2], [11 + i * 1.1, yc - 0.6, z + 0.8], 0.35, o => { o.c = lin('#a85030'); }); }
  else if (art === 3) { for (const [x, h] of [[4.4, 2.2], [6.8, 1.7], [9.2, 2.2], [11.6, 1.7]]) { m.cyl(x, yc, 0.95, z, z + h, (o, t) => { o.c = mulc(lin('#e0a020'), 0.85 + 0.25 * Math.cos(t)); o.sp = 0.7; }, o => { o.c = lin('#f4d070'); }); m.cyl(x, yc, 1.05, z + h, z + h + 0.4, o => { o.c = lin('#e8dcc0'); }); } }
  else if (art === 4) { m.cyl(4.6, yc, 1.8, z, z + 3.2, (o, t, dz) => { o.c = mulc(C.holz, 0.8 + (Math.floor(t * 1.2) % 2) * 0.15); if (Math.abs(dz - 0.6) < 0.25 || Math.abs(dz - 2.6) < 0.25) o.c = C.eisen; }, o => { o.c = C.holzD; }); for (const x of [8.4, 10.4, 12.4]) { m.cyl(x, yc, 0.75, z, z + 1.7, o => { o.c = lin('#e0a828'); o.sp = 0.5; }, o => { o.c = C.weiss; }); m.ell(x, yc, z + 1.8, 0.7, 0.7, 0.35, o => { o.c = C.weiss; }); } }
  else { for (const [x, r, c] of [[4.4, 1.6, lin('#e8741e')], [7.8, 1.3, lin('#f0a030')], [10.6, 1.8, lin('#d85a1a')], [13, 1, lin('#e8e0c8')]]) { m.ell(x, yc, z + r * 0.8, r, r * 0.9, r * 0.8, (o, t) => { o.c = mulc(c, Math.floor(t * 3) % 2 ? 0.85 : 1.05); o.sp = 0.3; }); m.rod([x, yc, z + r * 1.5], [x + 0.2, yc, z + r * 1.5 + 0.7], 0.2, o => { o.c = lin('#3a5a2a'); }); } } }
function wareG(m, art, y1, z) { const yc = y1 + 1.2;
  if (art === 0) { for (let i = 0; i < 5; i++) { const x = 3.6 + i * 2.2; kugel(m, x, yc, z + 0.9, 0.85, o => { o.c = C.rot; o.sp = 0.9; o.sh = 50; }); m.rod([x, yc, z + 1.6], [x, yc, z + 3.2], 0.12, o => { o.c = C.holzH; }); } for (const x of [5, 9.4]) m.cyl(x, yc - 0.9, 0.6, z, z + 2.6, (o, t, dz) => { o.c = Math.floor(dz * 2) % 2 ? lin('#f8a8d0') : C.weiss; }); }
  else if (art === 1) { for (const [x, r] of [[4.4, 1.5], [8, 1.8], [11.6, 1.4]]) { m.ell(x, yc, z + r * 0.8, r, r * 0.9, r * 0.8, (o, t, p, X, Y, Z) => { const face = Y > yc + r * 0.5 && ((Z > z + r && Z < z + r * 1.25 && Math.abs(X - x) > r * 0.2 && Math.abs(X - x) < r * 0.55) || (Z > z + r * 0.45 && Z < z + r * 0.7 && Math.abs(X - x) < r * 0.55)); o.c = face ? lin('#ffd050') : mulc(OR, Math.floor(t * 3) % 2 ? 0.85 : 1.05); if (face) o.e = E(lin('#ffb030'), 1.6); }); m.rod([x, yc, z + r * 1.55], [x + 0.2, yc, z + r * 1.55 + 0.6], 0.22, o => { o.c = lin('#3a5a2a'); }); } }
  else if (art === 2) { for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) m.box(3.4 + i * 2.6, yc - 0.6, z + r * 0.7, 5.6 + i * 2.6, yc + 0.6, z + r * 0.7 + 0.6, o => { o.c = (i + r) % 3 ? SW : C.rotD; }, o => { o.c = (i + r) % 2 ? C.weiss : SW; }); m.box(3.4, yc - 0.6, z + 2.1, 8, yc + 0.6, z + 3.8, o => { o.c = lin('#5a2a7a'); }, o => { o.c = lin('#5a2a7a'); }); }
  else if (art === 3) { for (const [x, c] of [[4.4, lin('#7a3a8a')], [8, SW], [11.6, OR]]) { m.ell(x, yc + 0.4, z + 2.2, 1.2, 0.3, 0.9, o => { o.c = c; }); for (const dx of [-0.45, 0.45]) pk(m, x + dx, yc + 0.75, z + 2.3, 0, 1, 0, C.schw); m.rod([x, yc, z], [x, yc, z + 1.5], 0.2, o => { o.c = C.holzD; }); } }
  else { for (const x of [5, 8, 11]) { m.cyl(x, yc, 1.1, z, z + 0.7, o => { o.c = lin('#c08040'); }, o => { o.c = lin('#6a3a1e'); }); for (let a = 0; a < 8; a++) { const t = a / 8 * Math.PI * 2; m.rod([x, yc, z + 0.8], [x + Math.cos(t) * 1.4, yc + Math.sin(t) * 1.1, z + 0.2], 0.08, o => { o.c = SW; }); } kugel(m, x, yc, z + 0.95, 0.4, o => { o.c = SW; }); } } }
// ====================== HPLATZ5 (H4): Frühling/Sommer/Fasching – Themen 4 Bloom Day, 5 Founders' Day, 6 Midsummer Rock, 7 Mask Week ======================
const IC = { blume: ['.p...p..', 'pPp.pPp.', '.p.g.p..', '...g....', '..ggg...', '...g....'].map(r => r.replace(/p/g, 'R').replace(/P/g, 'y')),
  ei: ['...cc...', '..cRRc..', '.cyyyyc.', '.cRRRRc.', '.cccccc.', '..cccc..'], eis: ['..RwR...', '.RwwwR..', '.wRwRw..', '..LLL...', '...L....', '...L....'],
  breze: ['.LL..LL.', 'L..LL..L', 'L.L..L.L', '.L.LL.L.', '..L..L..', '...LL...'], krapfen: ['..cccc..', '.cwcwcc.', 'LLLLLLLL', 'LLLrrLLL', 'LLLLLLLL', '.LLLLLL.'], kassette: PIKTG[2] };
// je Thema: [Ware-Familie, Art in dieser Familie, Bildzeichen]
const TH4 = { 4: [['S', 0, IC.blume], ['S', 1, IC.ei], ['H', 1, PIKTH[1]], ['H', 3, PIKTH[3]]], 5: [['H', 4, PIKTH[4]], ['H', 2, PIKTH[2]], ['S', 2, IC.eis], ['S', 3, IC.breze]],
  6: [['H', 2, PIKTH[2]], ['H', 4, PIKTH[4]], ['G', 2, IC.kassette], ['S', 2, IC.eis]], 7: [['S', 4, IC.krapfen], ['F', 0, PIKT[0]], ['G', 3, PIKTG[3]]] };
const NEB = lin('#5a7cae'), PNK = lin('#ff4fa8'), TRK = lin('#3fd8d0'), GEL = lin('#f0d040');
const MARK4 = { 4: [[lin('#3a8a4a'), lin('#fbf6ec')], [lin('#e870a8'), lin('#fbf6ec')], [lin('#f0c040'), lin('#fbf6ec')], [lin('#8ac8e8'), lin('#fbf6ec')]],
  5: [[NEB, lin('#f0d070')], [lin('#b8282a'), lin('#fbf6ec')], [NEB, lin('#fbf6ec')], [lin('#c8a040'), NEB]], 6: [[PNK, SW], [TRK, SW], [lin('#7a3a8a'), GEL], [GEL, PNK]], 7: [[lin('#c8302c'), lin('#f0d040')], [lin('#2c6ac0'), lin('#f0d040')], [lin('#7a3a8a'), lin('#3fae5a')]] };
const BAND4 = { 4: [lin('#e870a8'), lin('#f0d040'), lin('#8ac8e8'), lin('#9ad65a'), lin('#fbf6ec')], 5: [NEB, lin('#f0d070'), lin('#fbf6ec')], 6: [PNK, TRK, GEL, lin('#7a3a8a')], 7: [lin('#e8402e'), lin('#f0d040'), lin('#3fae5a'), lin('#4a7ae8'), lin('#e870a8')] };
function wimpelKette(m, xa, xb, y, z, an, th) { const cols = BAND4[th] || BAND4[5], n = Math.round((xb - xa) / 1.3);
  for (let u = xa; u <= xb + 1e-6; u += 0.4) { const k = (u - xa) / (xb - xa); pk(m, u, y, z - Math.sin(k * Math.PI) * 0.8, 0, 1, 0.3, lin('#4a3a2a'), o => { o.bias = 0.8; }); }
  for (let i = 0; i < n; i++) { const u0 = xa + (i + 0.15) * (xb - xa) / n, w = (xb - xa) / n * 0.7, c = cols[i % cols.length], zz = z - Math.sin((u0 - xa + w / 2) / (xb - xa) * Math.PI) * 0.8;
    for (let u = 0; u <= w + 1e-6; u += 0.25) for (let d = 0; d <= 1.5 * (1 - Math.abs(u - w / 2) / (w / 2)) + 1e-6; d += 0.25) pk(m, u0 + u, y + 0.05, zz - d, 0, 1, 0.2, c, o => { o.bias = 0.8; o.fine = true; if (an && th === 6) o.e = E(c, 0.9); }); } }
function wareS(m, art, y1, z) { const yc = y1 + 1.2;
  if (art === 0) { for (const [x, c1, c2] of [[4, C.rot, lin('#f0d040')], [6.8, lin('#e870a8'), C.weiss], [9.6, lin('#f0d040'), C.rot], [12.4, lin('#b070d8'), C.weiss]]) { m.cyl(x, yc, 1, z, z + 1.6, (o, t) => { o.c = mulc(lin('#9aa4ac'), 0.85 + 0.2 * Math.cos(t)); o.sp = 0.7; }, o => { o.c = lin('#3a6a2a'); });
      for (let i = 0; i < 7; i++) { const a = i * 0.9; m.rod([x, yc, z + 1.4], [x + Math.cos(a) * 0.6, yc + Math.sin(a) * 0.5, z + 3.2], 0.1, o => { o.c = lin('#3a7a2a'); }); kugel(m, x + Math.cos(a) * 0.6, yc + Math.sin(a) * 0.5, z + 3.4, 0.45, o => { o.c = i % 2 ? c1 : c2; }); } } }
  else if (art === 1) { for (const x of [4.6, 8, 11.4]) { m.cyl(x, yc, 1.5, z, z + 1, (o, t) => { o.c = mulc(lin('#b08a50'), 0.8 + (Math.floor(t * 3) % 2) * 0.15); }); for (let i = 0; i < 6; i++) m.ell(x + Math.cos(i) * 0.8, yc + Math.sin(i) * 0.6, z + 1.2, 0.5, 0.45, 0.65, o => { o.c = [C.rot, lin('#f0d040'), lin('#8ac8e8'), lin('#e870a8'), lin('#9ad65a'), C.weiss][i]; o.sp = 0.3; }); } }
  else if (art === 2) { m.box(3.2, yc - 1, z, 9.4, yc + 1, z + 1.4, o => { o.c = C.weiss; o.sp = 0.5; }, (o, u) => { o.c = [lin('#f8c0d0'), lin('#f4e8b0'), lin('#8a4a24'), lin('#c8e8a8')][Math.floor(u / 1.55) % 4]; }); for (const [x, c] of [[11, lin('#f8c0d0')], [12.6, lin('#f4e8b0')]]) { m.cone(x, yc, 0.55, 0.1, z, 1.8, o => { o.c = lin('#d8a860'); }); kugel(m, x, yc, z + 2.1, 0.6, o => { o.c = c; }); } }
  else if (art === 3) { m.rod([4, yc, z], [4, yc, z + 3.6], 0.16, o => { o.c = C.holzD; }); m.rod([12, yc, z], [12, yc, z + 3.6], 0.16, o => { o.c = C.holzD; }); m.rod([4, yc, z + 3.4], [12, yc, z + 3.4], 0.14, o => { o.c = C.holzD; });
    for (const x of [5.6, 8, 10.4]) for (let a = 0; a < Math.PI * 2; a += 0.25) { const r = 0.9 + 0.25 * Math.cos(a * 2); pk(m, x + Math.cos(a) * r, yc + 0.2, z + 2.2 + Math.sin(a) * r * 0.8, 0, 1, 0, lin('#a8622c'), o => { o.bias = 0.8; }); } }
  else { for (const x of [4.6, 8, 11.4]) { m.ell(x, yc, z + 0.7, 1.4, 1.2, 0.8, (o, t, p, X, Y, Z) => { o.c = Z > z + 1.2 ? lin('#fbf6ec') : lin('#c8843a'); o.sp = 0.2; }); kugel(m, x, yc, z + 1.5, 0.35, o => { o.c = C.rot; }); } } }
function wareTh(m, th, art, y1, z, sn) { const W = (TH4[th] || [])[art]; if (!W) return; if (W[0] === 'S') wareS(m, W[1], y1, z); else if (W[0] === 'H') wareH(m, W[1], y1, z); else if (W[0] === 'G') wareG(m, W[1], y1, z); else ware(m, W[1], 0, 0, y1, z, sn); }
function bude(m, art, zu, sn, fig, th) { th = th | 0; const x0 = 1.4, x1 = 14.6, y0 = 3.4, y1 = 10.2, zt = 8.8, rise = 3.8, ym = (y0 + y1) / 2, hw = (y1 - y0) / 2, oz0 = 4.4, oz1 = 8.2, ou0 = 1.1, ou1 = x1 - x0 - 1.1, yt = y1 + 3;
  const holz = zu ? grau(C.holz) : C.holz, [ma, mb] = (th >= 4 ? MARK4[th] : th === 1 ? MARKH : th === 2 ? MARKG : MARK)[art] || MARK[0];
  // Wände: rechts (+X) und vorn (+Y) mit Öffnung; zu = Läden aus grauen Brettern mit Z-Strebe
  m.wallX(x1, y0, y1, 0, zt, (o, u, z) => brett(o, u, z, 11 + art, 1.5, holz));
  m.wallY(y1, x0, x1, 0, zt, (o, u, z) => { const inO = z >= oz0 && z <= oz1 && u >= ou0 && u <= ou1;
    if (inO && !zu) { o.skip = true; return; }
    if (inO) { const r = Math.floor((z - oz0) / 1.25); o.c = mulc(grau(C.holzD), 0.86 + hash(r, 5, 31) * 0.2); if (((z - oz0) % 1.25) < 0.4) o.c = C.holzS; const dz = (u - ou0) / (ou1 - ou0) * (oz1 - oz0); if (Math.abs((z - oz0) - dz) < 0.45) o.c = grau(C.holzH); return; }
    brett(o, u, z, 21 + art, 1.5, holz); });
  // Giebeldreieck rechts (Bretter, kein dunkler Ortgang)
  for (let Y = y0; Y <= y1 + 1e-6; Y += 0.5) { const zg = zt + rise * (1 - Math.abs(Y - ym) / hw); for (let Z = zt; Z <= zg + 1e-6; Z += 0.5) pk(m, x1, Y, Z, 1, 0, 0, mulc(holz, 0.9 + hash(Math.floor(Y / 1.4), 4, 61) * 0.15)); }
  if (!zu) {   // Innenraum: warme Rückwand mit Regal und Waren
    m.wallY(y0 + 1.2, x0 + 0.6, x1 - 0.6, oz0 - 0.4, zt, (o, u, z) => { o.c = mixc(C.innen, C.innenW, 0.3 + (z - oz0) / 8); o.e = E(C.warm, 0.6 + 0.2 * hash(u * 2 | 0, z * 2 | 0, 4)); o.bias = -0.3; if (Math.abs(z - 6.6) < 0.35) { o.c = C.holzH; o.e = null; } });
    const REG = [[C.rot, C.gold, C.creme], [C.lebk, C.keks, C.weiss], [C.mandel, C.creme, C.rot], [C.rot, C.blau, C.gold], [C.rot, C.weiss, C.gruen], [C.braun, C.keks, C.creme]][art] || [C.rot];
    for (let i = 0; i < 6; i++) { const x = x0 + 2 + i * 1.9; m.box(x - 0.6, y0 + 1.3, 6.95, x + 0.6, y0 + 2.3, 8, o => { o.c = REG[i % REG.length]; o.sp = 0.3; o.bias = -0.1; o.e = E(C.warm, 0.12); }); }
    m.wallX(x0 + 0.7, y0 + 1.2, y1, oz0 - 0.4, oz1 + 0.4, o => { o.c = mulc(C.innen, 0.95); o.e = E(C.warm, 0.25); o.bias = -0.3; });
    if (fig) figur(m, 8.2, y0 + 3.4, { z0: 0.4, mantel: [C.rot, C.gruen, C.blau, C.braun, C.pflaume, C.rotD][art], schal: C.creme, muetze: [C.gruen, C.rot, C.rot, C.gruenD, C.weiss, C.rot][art] }); }
  // tiefe Theke nach vorn (Waren liegen weit vorn, gut sichtbar)
  m.box(x0 - 0.2, y1, oz0 - 0.5, x1 + 0.2, yt, oz0, (o, u, z) => { o.c = mulc(zu ? grau(C.holzH) : C.holzH, z > 0.3 ? 1 : 0.75); o.sp = 0.1; }, (o, u, w) => { o.c = sn && zu ? C.schnee : zu ? grau(C.holzH) : mulc(C.holzH, 1.02 + (Math.floor(u / 1.5) % 2) * 0.06); o.sp = 0.12; });
  m.wallY(yt, x0 - 0.2, x1 + 0.2, 0, oz0 - 0.5, (o, u, z) => brett(o, u, z, 31 + art, 1.2, zu ? grau(C.holzD) : C.holzD));
  // eigenes Satteldach (kein dunkler Ortgang), Schnee oben, helle Traufkante
  for (let Y = y0 - 0.6; Y <= y1 + 0.6 + 1e-6; Y += 0.45) { const k = Math.abs(Y - ym) / hw, Z = zt + rise * (1 - k), fr = Y >= ym, s = rise / hw;
    for (let X = x0 - 0.5; X <= x1 + 0.5 + 1e-6; X += 0.45) { const r = Math.floor((Math.abs(Y - ym)) / 1.05), n = hash(Math.floor(X * 2), Math.floor(Y * 2), 41);
      let c = mulc(r % 2 ? C.dach : C.dachD, 0.92 + hash(Math.floor(X / 1.4) + r * 5, r, 3 + art) * 0.18); if (zu) c = grau(c);
      if (sn && (k < 0.2 || (k < 0.34 && n > 0.6))) c = mulc(C.schnee /* HPLATZ2: schmale Kappe */, (fr ? 0.95 : 0.86) + n * 0.06);   // Schnee nur als Kappe
      if (k > 0.9) c = mulc(zu ? grau(C.holzD) : C.holzD, 0.9);   // Traufkante
      pk(m, X, Y, Z, 0, fr ? s : -s, 1, c, o => { o.bias = 0.3; o.sp = sn ? 0.25 : 0.08; if (Y > y1 || Y < y0 || X < x0 || X > x1) o.noH = true; }); } }
  // Giebelschild auf dem First mit großem Bildzeichen der Ware
  const P0 = (th >= 4 ? ((TH4[th] || [])[art] || [])[2] : (th === 1 ? PIKTH : th === 2 ? PIKTG : PIKT)[art]) || PIKT[0], bx0 = 3.5, bz0 = zt + rise - 0.2, bw = 9, bh = 7, yb = ym + 0.3;
  for (let X = bx0; X <= bx0 + bw + 1e-6; X += 0.5) for (let Z = bz0; Z <= bz0 + bh + 1e-6; Z += 0.5) { const e = X < bx0 + 0.5 || X > bx0 + bw - 0.5 || Z < bz0 + 0.5 || Z > bz0 + bh - 0.5;
    let c = e ? C.holzD : lin('#f4e6c4'), ic = false; if (!e) { const i = Math.floor(X - bx0 - 0.5), j = 5 - Math.floor(Z - bz0 - 0.5); const ch = P0[j] && P0[j][i]; if (ch && ch !== '.' && PK[ch]) { c = PK[ch]; ic = true; } }
    if (zu) c = grau(c); pk(m, X, yb, Z, 0, 1, 0.2, c, o => { o.bias = 1; o.sp = 0.12; if (!zu && !e) o.e = ic ? E(c, 0.35) : E(C.creme, 0.12); }); }
  for (let X = bx0; X <= bx0 + bw + 1e-6; X += 0.5) pk(m, X, yb + 0.3, bz0 + bh + 0.3, 0, 0.3, 1, sn ? C.schnee : C.holzD, o => { o.bias = 1; });
  for (const X of [bx0 + 0.3, bx0 + bw - 0.3]) m.box(X - 0.35, yb - 0.6, zt + rise - 1.4, X + 0.35, yb - 0.1, bz0 + bh, o => { o.c = C.holzD; }, o => { o.c = sn ? C.schnee : C.holzD; });
  if (!zu) m.light(8, yb + 2.5, bz0 + 3, 12, C.warm, 0.35, 'lamp');
  if (zu) { // Aufbau: Kisten, Girlande ohne Licht
    if (th >= 4) wimpelKette(m, x0 - 0.4, x1 + 0.4, y1 + 0.7, zt - 0.2, 0, th); else if (th) girlandeH(m, x0 - 0.4, x1 + 0.4, y1 + 0.7, zt - 0.2, 0, art, th); else girlande(m, x0 - 0.4, x1 + 0.4, y1 + 0.7, zt - 0.2, 0, art);
    m.box(2.4, 13.6, 0, 5.2, 15.4, 1.8, o => { o.c = grau(C.holzH); }, o => { o.c = sn ? C.schnee : grau(C.holzH); }); return; }
  // Markise (gestreift, Bogenkante) – hoch und kurz, damit die Waren davor frei liegen
  for (let X = x0 - 0.2; X <= x1 + 0.2 + 1e-6; X += 0.35) for (let t = 0; t <= 1.8 + 1e-6; t += 0.3) { const Y = y1 + 0.5 + t, Z = zt - 0.7 - t * 0.5, sw = Math.floor((X - x0 + 0.2) / 1.65) % 2 ? mb : ma, bog = t > 1.5 && Math.abs(((X - x0) % 1.65) - 0.82) > 0.62; if (bog) continue;
    pk(m, X, Y, Z, 0, 0.5, 1, sw, o => { o.bias = 0.8; o.sp = 0.1; o.noH = true; o.e = E(sw, 0.12); }); }
  if (th >= 4) wimpelKette(m, x0 - 0.4, x1 + 0.4, y1 + 2.4, zt - 1.9, 1, th); else if (th) girlandeH(m, x0 - 0.4, x1 + 0.4, y1 + 2.4, zt - 1.9, 1, art, th); else girlande(m, x0 - 0.4, x1 + 0.4, y1 + 2.4, zt - 1.9, 1, art);
  if (th >= 4) wareTh(m, th, art, y1 + 0.6, oz0, sn); else if (th === 1) wareH(m, art, y1 + 0.6, oz0); else if (th === 2) wareG(m, art, y1 + 0.6, oz0); else ware(m, art, x0, x1, y1 + 0.6, oz0, sn);
  m.light(8, y1 + 2.4, 6, 30, C.warm, 0.9, 'lamp'); }
function ware(m, art, x0, x1, y1, z, sn) { const yc = y1 + 1.2;
  if (art === 0) { m.cyl(5, yc, 2.1, z, z + 3, (o, a) => { o.c = mulc(C.kupfer, 0.8 + 0.3 * Math.cos(a)); o.sp = 0.85; o.sh = 40; }, o => { o.c = lin('#7a1824'); o.e = E(lin('#ff6040'), 0.5); }); m.cyl(5, yc, 2.25, z + 2.8, z + 3.2, o => { o.c = C.kupferD; o.sp = 0.6; });
    m.rod([5.8, yc, z + 3], [7.6, yc + 0.4, z + 5.2], 0.22, o => { o.c = C.eisen2; }); m.steam.push([5, yc, z + 4]);
    for (const [x, c] of [[8.9, C.rot], [10.6, C.creme], [12.3, C.gruen]]) { m.cyl(x, yc + 0.3, 0.8, z, z + 1.6, o => { o.c = c; o.sp = 0.4; }, o => { o.c = lin('#5a1418'); }); m.rod([x + 0.8, yc + 0.3, z + 1.25], [x + 1.15, yc + 0.3, z + 0.5], 0.2, o => { o.c = c; }); } }
  else if (art === 1) { for (const [x, s] of [[4.2, 1.2], [8, 1.5], [11.8, 1.2]]) for (let u = -1.4 * s; u <= 1.4 * s; u += 0.22) for (let w = -1.4 * s; w <= 1.2 * s; w += 0.22) { const hx = Math.abs(u) / s, ww = w / s, inH = ww > -1.3 + hx * 1.2 && (ww < 0.4 || Math.hypot(hx - 0.62, ww - 0.4) < 0.66); if (!inH) continue; const rim = !(ww > -1.0 + hx * 1.2 && (ww < 0.3 || Math.hypot(hx - 0.62, ww - 0.4) < 0.42)); pk(m, x + u, yc + 0.8, z + 2.4 + s + w, 0, 1, 0.1, rim ? C.weiss : Math.hypot(u, w - 0.2) < 0.32 * s ? C.rot : C.lebk, o => { o.fine = true; o.bias = 0.8; }); }
    for (const x of [5.6, 10.4]) { m.cyl(x, yc, 1.7, z, z + 0.3, o => { o.c = C.weiss; }, o => { o.c = C.weiss; }); for (let i = 0; i < 7; i++) { const a = i * 0.9; m.cyl(x + Math.cos(a) * 0.9, yc + Math.sin(a) * 0.7, 0.55, z + 0.3, z + 0.75, o => { o.c = i % 2 ? C.keks : C.lebk; }, o => { o.c = i % 2 ? C.keks : mixc(C.lebk, C.weiss, 0.3); }); } } }
  else if (art === 2) { m.cyl(5, yc, 2.3, z, z + 1.5, (o, a) => { o.c = mulc(C.kupfer, 0.8 + 0.3 * Math.cos(a)); o.sp = 0.8; o.sh = 40; }); m.ell(5, yc, z + 1.5, 2, 1.6, 1.2, (o, t, p, X, Y, Z) => { o.c = mulc(hash(X * 3 | 0, Z * 3 | 0, 61) > 0.5 ? C.mandel : lin('#c08040'), 0.9 + hash(X * 4 | 0, Y * 4 | 0, 62) * 0.2); o.sp = 0.5; }); m.steam.push([5, yc, z + 3]);
    for (let i = 0; i < 4; i++) { const x = 8.4 + i * 1.6; m.cone(x, yc, 0.75, 0.05, z, 3, (o, t, k) => { o.c = Math.floor(k * 5) % 2 ? C.rot : C.creme; }); m.ell(x, yc, z + 3.1, 0.7, 0.7, 0.4, o => { o.c = C.mandel; }); } }
  else if (art === 3) {
    m.cyl(3.8, yc, 0.95, z, z + 3.2, o => { o.c = C.rot; o.sp = 0.3; }); m.cyl(3.8, yc, 0.8, z + 3.2, z + 4.3, o => { o.c = C.haut; }); m.ell(3.8, yc + 0.7, z + 3.6, 0.7, 0.4, 0.7, o => { o.c = C.weiss; }); m.cyl(3.8, yc, 0.85, z + 4.3, z + 6.2, o => { o.c = C.schw; o.sp = 0.4; }, o => { o.c = C.schw; }); m.cyl(3.8, yc, 1, z + 1.6, z + 2, o => { o.c = C.gold; o.sp = 0.7; });
    m.box(6.2, yc - 0.6, z + 1.3, 9.8, yc + 0.6, z + 2.6, o => { o.c = C.rot; }, o => { o.c = C.rot; }); m.box(9, yc - 0.5, z + 2.6, 10.2, yc + 0.5, z + 4.2, o => { o.c = C.rot; }, o => { o.c = C.rot; }); kugel(m, 10.4, yc + 0.4, z + 3.9, 0.3, o => { o.c = C.schw; });
    for (let u = -2; u <= 2; u += 0.25) { const zz = z + 0.4 + (u * u) * 0.12; pk(m, 8 + u, yc + 0.7, zz, 0, 1, 0.3, C.gold); pk(m, 8 + u, yc - 0.7, zz, 0, -1, 0.3, C.gold); } for (const x of [6.8, 9.2]) m.rod([x, yc, z + 0.6], [x, yc, z + 1.4], 0.25, o => { o.c = C.holzD; });
    m.cyl(12.6, yc, 1.4, z, z + 2, (o, a, dz) => { o.c = Math.floor(a * 1.4) % 2 && dz > 0.3 && dz < 1.7 ? C.weiss : C.blau; o.sp = 0.3; }, o => { o.c = C.creme; });
    for (const [x, c] of [[6, C.gold], [8, C.blau], [10, C.rot], [12.4, C.gruen]]) { m.rod([x, yc - 0.8, 8.6], [x, yc - 0.8, 7.6], 0.06, o => { o.c = C.gold; }); kugel(m, x, yc - 0.8, 7, 0.7, o => { o.c = c; o.sp = 0.9; o.sh = 50; }); } }
  else if (art === 4) { for (const [x, c1, c2] of [[3.9, C.rot, C.weiss], [7, C.gruen, C.weiss], [10.1, C.blau, C.creme], [13, C.pflaume, C.rot]]) { m.ell(x, yc, z + 0.2, 1.35, 1.2, 1.4, (o, t, p, X, Y, Z) => { o.c = Math.floor((Z - z) * 2) % 2 ? c1 : c2; o.sp = 0.05; }, null, z + 0.1); kugel(m, x, yc, z + 1.8, 0.6, o => { o.c = c2; }); }
    for (let i = 0; i < 4; i++) { const x = 4 + i * 3, c = [C.rot, C.gruen, C.weiss, C.blau][i]; m.ell(x, yc - 0.9, 6.6, 0.75, 0.3, 1.2, o => { o.c = c; }); m.ell(x + 0.7, yc - 0.9, 6.9, 0.32, 0.28, 0.55, o => { o.c = c; }); m.ell(x, yc - 0.9, 5.4, 0.8, 0.32, 0.25, o => { o.c = C.weiss; }); } }
  else if (art === 5) { m.box(3, yc - 1, z, 10, yc + 1, z + 1.3, o => { o.c = C.eisen; o.sp = 0.5; }, (o, u, w) => { const g = (Math.floor(u / 0.6) % 2) === 0; o.c = g ? C.eisen2 : mixc(C.glut, C.schw, 0.3); o.e = g ? null : E(C.glut, 1.2 + hash(u * 3 | 0, w * 3 | 0, 71) * 0.8); });
    for (let i = 0; i < 5; i++) m.rod([3.7 + i * 1.35, yc - 0.8, z + 1.7], [4 + i * 1.35, yc + 0.8, z + 1.7], 0.45, o => { o.c = i % 2 ? lin('#9a4a20') : lin('#b8602a'); o.sp = 0.5; });
    m.smoke.push([6.5, yc, z + 2.6]); m.cyl(12.4, yc, 1.5, z, z + 1.2, o => { o.c = C.strohD; }, o => { o.c = C.keks; }); for (const [dx, dy] of [[-0.5, -0.3], [0.5, 0.1], [0, 0.5]]) m.ell(12.4 + dx, yc + dy, z + 1.5, 0.7, 0.45, 0.4, o => { o.c = C.keks; }); } }
// Christbaum-Stand: Zaun, kleine Tannen in Ständern, Preisbrett, Laterne
function tannen(m, zu, sn, fig) { for (const x of [2, 14]) m.rod([x, 4, 0], [x, 4, 7], 0.35, o => { o.c = C.holzD; });
  for (const z of [2.4, 5.2]) m.box(1.8, 3.8, z, 14.2, 4.3, z + 0.7, (o, u) => brett(o, u, z, 81), o => { o.c = sn ? C.schnee : C.holz; });
  const B = [[3.6, 5.6, 8.5, 2], [6.6, 5.2, 10, 2.5], [9.8, 5.4, 9, 2.2], [12.4, 5.8, 7.6, 1.9], [5.2, 9.6, 6.4, 1.8], [10.8, 9.8, 6.8, 1.9]];
  for (const [x, y, h, r] of B) { m.box(x - 0.6, y - 0.6, 0, x + 0.6, y + 0.6, 0.8, o => { o.c = C.holzD; });
    for (let t = 0; t < 3; t++) { const z0 = 0.8 + t * h * 0.28, rr = r * (1 - t * 0.27), hh = h * 0.42; m.cone(x, y, rr, 0.1, z0, hh, (o, a, k, X, Y, Z) => { const n = hash(X * 3 | 0, Z * 3 | 0, 83 + t); o.c = mulc(n > 0.65 ? C.nadel3 : n > 0.3 ? C.nadel2 : C.nadel, 0.8 + n * 0.3); if (sn && n > 0.55 && k > 0.2) o.c = C.schnee; o.sp = 0.04; }); } }
  // Preisbrett
  m.rod([13, 12.6, 0], [13, 12.6, 5], 0.25, o => { o.c = C.holzD; }); for (let X = 11.4; X <= 14.6 + 1e-6; X += 0.4) for (let Z = 4.4; Z <= 6.4 + 1e-6; Z += 0.4) { const e = X < 11.8 || X > 14.2 || Z < 4.8 || Z > 6; pk(m, X, 12.8, Z, 0, 1, 0.1, e ? C.holzD : (Z > 5.2 && Z < 5.6 && Math.floor(X * 2.5) % 3) ? C.weiss : C.gruenD, o => { o.bias = 0.8; o.fine = true; }); }
  // Laterne auf Pfosten
  m.rod([2.4, 12.4, 0], [2.4, 12.4, 8], 0.22, o => { o.c = C.eisen; }); m.box(1.8, 11.8, 8, 3, 13, 9.6, (o, u, z) => { const fr = u < 0.3 || u > 0.9 || z < 0.3 || z > 1.3; o.c = fr ? C.eisen : (zu ? lin('#a8a088') : C.weiss); if (!fr && !zu) o.e = E(C.warm, 1.6); }, o => { o.c = sn ? C.schnee : C.eisen; });
  if (fig && !zu) figur(m, 8.2, 13.2, { mantel: lin('#5a4a3a'), schal: C.rot, muetze: C.gruenD });
  if (!zu) m.light(2.4, 12.4, 8.8, 26, C.warm, 0.6, 'lamp'); }
def('hp_bude', 1, 1, 48, (m, v) => { const art = v & 7, zu = (v >> 3) & 1, sn = (v >> 4) & 1, fig = (v >> 5) & 1, th = (v >> 6) & 7; if (th) return bude(m, Math.min(th === 1 ? 5 : th === 2 ? 4 : 3, art), zu, th === 7 ? sn : 0, fig, th);   /* HPLATZ5: 3 Bit Thema */ if (art === 6) tannen(m, zu, sn, fig); else bude(m, Math.min(5, art), zu, sn, fig); });
// ====================== Feuerkorb ======================
def('hp_feuerkorb', 1, 1, 30, (m, v) => { const sn = v & 1, an = (v >> 1) & 1, cx = 8, cy = 8;
  for (let a = 0; a < 3; a++) { const t = a / 3 * Math.PI * 2 + 0.4; m.rod([cx + Math.cos(t) * 2.6, cy + Math.sin(t) * 2.6, 0], [cx + Math.cos(t) * 1.6, cy + Math.sin(t) * 1.6, 3.6], 0.25, o => { o.c = C.eisen; }); }
  m.cyl(cx, cy, 1.5, 3, 3.5, o => { o.c = C.eisen; o.sp = 0.4; });
  for (let b = 0; b < 14; b++) { const t = b / 14 * Math.PI * 2; for (let z = 3.4; z <= 6.4; z += 0.3) { const r = 1.5 + (z - 3.4) * 0.45; pk(m, cx + Math.cos(t) * r, cy + Math.sin(t) * r, z, Math.cos(t), Math.sin(t), 0.1, C.eisen2, o => { o.sp = 0.5; o.fine = true; }); } }
  for (const z of [4.8, 6.4]) for (let t = 0; t < Math.PI * 2; t += 0.12) { const r = 1.5 + (z - 3.4) * 0.45; pk(m, cx + Math.cos(t) * r, cy + Math.sin(t) * r, z, Math.cos(t), Math.sin(t), 0.2, C.eisen, o => { o.sp = 0.6; }); }
  m.ell(cx, cy, 5.6, 2.1, 2.1, 0.9, (o, t, p, X, Y, Z) => { const n = hash(X * 3 | 0, Y * 3 | 0, 91); o.c = an ? (n > 0.55 ? C.glut : mixc(C.glut, C.schw, 0.45)) : mulc(C.holzS, 0.8 + n * 0.3); if (an) o.e = E(C.glut, 0.8 + n * 1.2); });
  if (an) { for (let i = 0; i < 18; i++) { const a = hash(i, 1, 92) * Math.PI * 2, r = hash(i, 2, 93) * 1.4, z = 6.4 + hash(i, 3, 94) * 2.6 * (1 - r / 1.6); pk(m, cx + Math.cos(a) * r, cy + Math.sin(a) * r, z, 0.4, 0.4, 0.8, mixc(C.flamme, C.glut, hash(i, 4, 95)), o => { o.e = E(C.flamme, 2.2); o.fine = true; o.bias = 1; o.noH = true; }); }
    m.smoke.push([cx, cy, 10]); m.light(cx, cy, 7, 40, lin('#ff8a3a'), 1, 'lamp'); }
  // Baumstamm-Bänke links hinten und rechts vorn
  for (const [x, y, ax] of [[3, 12.8, 1], [13.2, 4, 0]]) { const L = 3.2; if (ax) m.rod([x - L / 2 + 1.5, y, 1], [x + L / 2 + 1.5, y, 1], 1, o => { o.c = C.braun; }); else m.rod([x, y - L / 2 + 1.5, 1], [x, y + L / 2 + 1.5, 1], 1, o => { o.c = C.braun; });
    if (sn) m.ell(ax ? x + 1.5 : x, ax ? y : y + 1.5, 2, ax ? 1.6 : 0.6, ax ? 0.6 : 1.6, 0.3, o => { o.c = C.schnee; }); }
  m.cyl(3.4, 4, 1, 0, 1.8, (o, a) => { o.c = mulc(C.braun, 0.8 + 0.2 * Math.cos(a * 3)); }, (o, X, Y) => { const d = Math.hypot(X, Y); o.c = sn ? C.schnee : Math.floor(d * 3) % 2 ? C.holzH : C.keks; }); });
// ====================== Krippe ======================
def('hp_krippe', 1, 1, 34, (m, v) => { const sn = v & 1, an = (v >> 1) & 1, x0 = 1.6, x1 = 14.4, y0 = 2.6, yd = 8.4;
  // offener Stall: Rückwand, niedrige Bretterwand rechts, vier Pfosten, Pultdach nur über der hinteren Hälfte – vorn frei
  m.wallY(y0 + 0.3, x0, x1, 0, 9.4, (o, u, z) => brett(o, u, z, 101, 1.4));
  m.wallX(x1, y0, 12.6, 0, 3.2, (o, u, z) => brett(o, u, z, 102, 1.4)); m.box(x1 - 0.3, y0, 3.2, x1 + 0.2, 12.6, 3.6, o => { o.c = C.holzD; }, o => { o.c = sn ? C.schnee : C.holz; });
  for (const [x, y, h] of [[x0 + 0.3, yd, 8.6], [x1 - 0.3, yd, 8.6], [x0 + 0.3, 12.4, 3.4], [x1 - 0.3, 12.4, 3.6]]) m.box(x - 0.4, y - 0.4, 0, x + 0.4, y + 0.4, h, o => { o.c = C.holzD; }, o => { o.c = sn ? C.schnee : C.holzD; });
  for (let Y = y0 - 0.6; Y <= yd + 0.9 + 1e-6; Y += 0.4) for (let X = x0 - 0.6; X <= x1 + 0.6 + 1e-6; X += 0.45) { const k = (Y - y0 + 0.6) / (yd - y0 + 1.5), Z = 11 - k * 2.6, n = hash(X * 2 | 0, Y * 3 | 0, 103);
    pk(m, X, Y, Z, 0, 0.5, 1, sn && n > 0.18 ? mulc(C.schnee, 0.9 + n * 0.1) : mulc(n > 0.5 ? C.stroh : C.strohD, 0.85 + n * 0.25), o => { o.bias = 0.4; o.noH = Y > yd; }); }
  for (let X = x0 - 0.6; X <= x1 + 0.6 + 1e-6; X += 0.45) for (const dz of [0, 0.4]) pk(m, X, yd + 0.9, 8.4 - dz, 0, 1, 0.1, mulc(C.strohD, 0.75 + hash(X * 3 | 0, dz * 3 | 0, 104) * 0.3), o => { o.noH = true; });
  for (let a = 0; a < 10; a++) for (let r = 0; r <= 1.7; r += 0.2) { const ang = a / 10 * Math.PI * 2 + Math.PI / 2, rr = a % 2 ? r * 0.45 : r; pk(m, 8, y0 + 0.1, 13.4 + Math.sin(ang) * rr, 0, 1, 0, C.goldH, o => { o.e = E(C.gold, an ? 1.6 : 0.3); o.fine = true; o.bias = 1; }); }
  // Heu am Boden
  m.ell(8, 8, 0.2, 6, 4.4, 0.5, (o, t, p, X, Y) => { o.c = mulc(C.stroh, 0.8 + hash(X * 3 | 0, Y * 3 | 0, 105) * 0.3); }, null, 0);
  // Futterkrippe vorn mittig mit Kind (heller Schein)
  for (const s of [-1, 1]) for (const dx of [-1.6, 1.6]) m.rod([8 + dx, 10 + s * 0.9, 0], [8 + dx, 10 - s * 0.3, 2.2], 0.22, o => { o.c = C.holzD; });
  m.box(6.2, 9.1, 1.6, 9.8, 10.9, 2.4, o => { o.c = C.holz; }, o => { o.c = C.stroh; });
  m.ell(8, 10, 2.7, 1.1, 0.6, 0.5, o => { o.c = C.creme; if (an) o.e = E(C.goldH, 0.6); }); kugel(m, 7.1, 10, 2.9, 0.4, o => { o.c = C.haut; if (an) o.e = E(C.goldH, 0.4); });
  // Maria (kniend, blauer Mantel, weißes Tuch) und Josef (braun, mit Stab)
  m.ell(5, 9.4, 1.6, 1.2, 1, 1.6, o => { o.c = C.nebel; o.sp = 0.1; }); m.ell(5, 9.4, 3.6, 0.9, 0.8, 1.1, o => { o.c = C.nebel; }); kugel(m, 5, 9.5, 5.1, 0.8, o => { o.c = C.haut; }); m.ell(5, 9.3, 5.5, 0.95, 0.95, 0.75, o => { o.c = C.weiss; });
  figur(m, 11.2, 9.2, { mantel: lin('#7a5230'), haar: lin('#5a3a22') }); m.rod([12.4, 9.6, 0], [12.4, 9.6, 10.4], 0.2, o => { o.c = C.holzD; });
  // Schaf vorn links, Esel hinten rechts
  m.ell(3.4, 12.6, 1.4, 1.5, 1, 1, (o, t, p, X, Y, Z) => { o.c = mulc(C.wolle, 0.88 + hash(X * 4 | 0, Z * 4 | 0, 106) * 0.14); }); m.ell(4.8, 13.2, 1.9, 0.5, 0.45, 0.55, o => { o.c = C.schw; }); for (const dx of [-0.7, 0.7]) m.rod([3.4 + dx, 12.7, 0], [3.4 + dx, 12.7, 0.8], 0.2, o => { o.c = C.schw; });
  m.ell(11, 5.2, 3.4, 1.9, 1.1, 1.3, o => { o.c = C.esel; }); m.rod([12.4, 5.6, 3.8], [13, 6.2, 5.4], 0.6, o => { o.c = C.esel; }); m.ell(13.2, 6.5, 5.6, 0.7, 1, 0.6, o => { o.c = mulc(C.esel, 0.9); }); for (const dx of [-1.2, 1.2]) m.rod([11 + dx, 5.4, 0], [11 + dx, 5.4, 2.4], 0.3, o => { o.c = mulc(C.esel, 0.8); });
  // Laterne am vorderen Pfosten
  m.box(x1 - 1.1, yd + 0.4, 5.6, x1 + 0.1, yd + 1.6, 7.2, (o, u, z) => { const fr = u < 0.25 || u > 0.95 || z < 0.25 || z > 1.35; o.c = fr ? C.eisen : (an ? C.weiss : lin('#a8a088')); if (!fr && an) o.e = E(C.warm, 1.8); }, o => { o.c = sn ? C.schnee : C.eisen; });
  if (an) { m.light(x1 - 0.5, yd + 1, 6.4, 30, C.warm, 0.7, 'lamp'); m.light(8, 10, 3, 18, C.goldH, 0.5, 'lamp'); } });
// ====================== Chor-Podest ======================
def('hp_chor', 1, 1, 30, (m, v) => { const sn = v & 1, an = (v >> 1) & 1;
  m.box(1.4, 2, 0, 14.6, 12, 1.2, (o, u, z) => brett(o, u, z, 111, 1.6), (o, u, w) => { o.c = sn ? (hash(u * 2 | 0, w * 2 | 0, 112) > 0.3 ? C.schnee : C.holz) : mulc(C.holz, 0.9 + (Math.floor(u / 1.6) % 2) * 0.1); });
  m.box(2.4, 2, 1.2, 13.6, 7, 2.4, (o, u, z) => brett(o, u, z, 113, 1.6), (o, u, w) => { o.c = sn ? (hash(u * 2 | 0, w * 2 | 0, 114) > 0.3 ? C.schnee : C.holzH) : C.holzH; });
  // Notenständer
  m.rod([12.6, 10.6, 1.2], [12.6, 10.6, 5.6], 0.14, o => { o.c = C.eisen; }); m.box(11.6, 10.4, 5.4, 13.6, 10.7, 6.8, o => { o.c = C.weiss; o.bias = 0.5; }, o => { o.c = C.eisen; });
  if (an) { figur(m, 4.6, 4.6, { z0: 2.4, mantel: C.rotD, schal: C.weiss, haar: lin('#5a3a20'), buch: 1 }); figur(m, 8, 5, { z0: 2.4, mantel: C.gruenD, schal: C.rot, muetze: C.rot, buch: 1 }); figur(m, 11.4, 4.4, { z0: 2.4, mantel: C.nebelD, schal: C.gold, haar: lin('#d8c070'), buch: 1 });
    figur(m, 6.4, 9.6, { z0: 1.2, mantel: lin('#4a3a5a'), schal: C.creme, muetze: C.weiss, buch: 1 }); }
  // Laterne auf Stange links vorn
  m.rod([2, 12.6, 0], [2, 12.6, 10], 0.22, o => { o.c = C.eisen; }); m.box(1.4, 12, 10, 2.6, 13.2, 11.6, (o, u, z) => { const fr = u < 0.25 || u > 0.95 || z < 0.25 || z > 1.35; o.c = fr ? C.eisen : C.weiss; if (!fr) o.e = E(C.warm, an ? 1.8 : 0.4); }, o => { o.c = sn ? C.schnee : C.eisen; });
  girlande(m, 1.4, 14.6, 12.1, 1.15, an, 3); if (an) m.light(2, 12.6, 10.8, 30, C.warm, 0.6, 'lamp'); });
// ====================== Fahnenmast (Stadtfahne) ======================
function fahne(m, xa, za, w, h, c, cD, s, emblem) { for (let u = 0; u <= w + 1e-6; u += 0.35) for (let z = 0; z <= h + 1e-6; z += 0.35) { const wave = Math.sin(u * 0.9 + s) * 0.35 * (u / w), sh = 0.86 + Math.cos(u * 0.9 + s) * 0.12; const X = xa + u, Z = za - z - (u / w) * 0.6;
    let col = mulc(c, sh); if (z > h - 0.4) col = mulc(cD, sh); if (emblem) { const d = Math.hypot(u - w * 0.45, z - h * 0.5); if (d < h * 0.22 && Math.abs(u - w * 0.45) < h * 0.13) col = mulc(C.gold, sh * 1.1); if (d < h * 0.09) col = mulc(C.goldH, 1.1); if (Math.abs(z - h * 0.24) < 0.2 && Math.abs(u - w * 0.45) < h * 0.16) col = mulc(C.gold, sh); }
    for (const ny of [1, -1]) pk(m, X, 8 + wave + ny * 0.05, Z, 0, ny, 0.15, col, o => { o.fine = true; o.bias = 0.4; o.noH = true; }); } }
def('hp_fahnenmast', 1, 1, 40, (m, v) => { const sn = v & 1, fe = (v >> 1) & 1, x = 5, y = 8;
  m.box(x - 1.6, y - 1.6, 0, x + 1.6, y + 1.6, 1.2, (o, u, z) => { o.c = mulc(C.stein, 0.85 + hash(u * 2 | 0, z * 2 | 0, 121) * 0.2); }, o => { o.c = sn ? C.schnee : C.stein; });
  m.cyl(x, y, 0.45, 1.2, 32, (o, a, z) => { o.c = mulc(C.weiss, 0.82 + 0.16 * Math.cos(a)); o.sp = 0.5; }); kugel(m, x, y, 32.5, 0.65, o => { o.c = C.gold; o.sp = 0.9; o.sh = 50; });
  fahne(m, x + 0.5, 31, 8.6, 5.4, C.nebel, C.nebelD, 0.3, 1);
  if (fe) { for (let z = 2; z < 28; z += 0.16) { const a = z * 1.15; if (Math.cos(a) + Math.sin(a) < -0.6) continue; pk(m, x + Math.cos(a) * 0.75, y + Math.sin(a) * 0.75, z, Math.cos(a), Math.sin(a), 0.2, mulc(hash(z * 4 | 0, 0, 122) > 0.5 ? C.nadel2 : C.nadel, 0.85 + hash(z * 5 | 0, 1, 123) * 0.3), o => { if (sn && hash(z * 3 | 0, 2, 124) > 0.75) o.c = C.schnee; }); }
    for (let k = 0; k <= 1.4; k += 0.2) for (const s of [-1, 1]) pk(m, x + 0.7 + k * 0.5, y + 0.6 + s * k * 0.35, 26.6 - k * 0.8, 0.6, 0.7, 0, C.rot, o => { o.bias = 0.8; }); } });
// ====================== Rathaus-Uhr auf Säule ======================
def('hp_uhr', 1, 1, 34, (m, v) => { const sn = v & 1, fe = (v >> 1) & 1, cx = 8, cy = 8, GR = lin('#24443a'), GR2 = lin('#3a6a58');
  m.box(cx - 1.8, cy - 1.8, 0, cx + 1.8, cy + 1.8, 1, o => { o.c = C.stein; }, o => { o.c = sn ? C.schnee : C.stein; });
  m.cyl(cx, cy, 1.3, 1, 2.4, (o, a) => { o.c = mulc(GR, 0.9 + 0.2 * Math.cos(a)); o.sp = 0.5; }, o => { o.c = GR2; });
  m.cyl(cx, cy, 0.7, 2.4, 19, (o, a, z) => { o.c = mulc(Math.floor(a * 3) % 2 ? GR : GR2, 0.85 + 0.25 * Math.cos(a)); if (Math.abs(z - 8) < 0.4 || Math.abs(z - 15.4) < 0.4) o.c = C.gold; o.sp = 0.6; o.sh = 30; });
  m.cyl(cx, cy, 1.1, 19, 19.8, o => { o.c = GR2; o.sp = 0.5; });
  // Uhrgehäuse: Zylinder quer, Zifferblatt nach +Y und +X
  const R = 2.6, zc = 22.6; m.box(cx - 2.2, cy - 2.2, zc - 2.8, cx + 2.2, cy + 2.2, zc + 2.8, o => { o.c = GR; o.sp = 0.5; }, o => { o.c = sn ? C.schnee : GR2; });
  const blatt = (nx, ny) => { for (let a = 0; a < Math.PI * 2; a += 0.06) for (let r = 0; r <= R; r += 0.25) { const u = Math.cos(a) * r, z = Math.sin(a) * r, X = nx ? cx + 2.25 : cx + u, Y = ny ? cy + 2.25 : cy - u;
      let col = r > R - 0.45 ? C.gold : C.weiss; if (r > R - 0.95 && r < R - 0.5 && Math.abs(((a / (Math.PI / 6)) % 1) - 0.5) > 0.42) col = C.schw;
      if (r < R - 0.6) { if (Math.abs(a - Math.PI * 0.5) < 0.09 && r < R * 0.7) col = C.schw; if (Math.abs(a - Math.PI * 0.08) < 0.12 && r < R * 0.5) col = C.schw; } if (r < 0.3) col = C.gold;
      pk(m, X, Y, zc + z, nx, ny, 0, col, o => { o.fine = true; o.bias = 0.6; o.sp = col === C.weiss ? 0.3 : 0.7; o.e = col === C.weiss ? E(C.creme, 0.25) : null; }); } };
  blatt(0, 1); blatt(1, 0);
  m.cone(cx, cy, 2.4, 0.3, zc + 2.8, 2, o => { o.c = GR2; o.sp = 0.6; }); kugel(m, cx, cy, zc + 5.2, 0.55, o => { o.c = C.gold; o.sp = 0.9; o.sh = 50; });
  if (fe) { for (let a = 0; a < Math.PI * 2; a += 0.08) for (const dr of [0, 0.4]) { const r = R + 0.4 + dr, n = hash(a * 9 | 0, dr * 5 | 0, 131); pk(m, cx + Math.cos(a) * r * 0.2, cy + 2.4, zc + Math.sin(a) * r, 0, 1, 0, n > 0.88 ? C.rot : mulc(n > 0.5 ? C.nadel2 : C.nadel, 0.85 + n * 0.3), o => { o.bias = 0.8; if (sn && n < 0.15) o.c = C.schnee; }); }
    for (let k = 0; k <= 1.2; k += 0.2) for (const s of [-1, 1]) pk(m, cx + s * k * 0.7, cy + 2.6, zc - R - 0.6 - k * 0.6, 0, 1, 0, C.rot, o => { o.bias = 0.9; }); }
  m.light(cx, cy + 2.6, zc, 18, C.creme, 0.35, 'lamp'); });
// ====================== Bühne (3×3) ======================
def('hp_buehne', 3, 3, 46, (m, v) => { const sn = v & 1, an = (v >> 1) & 1, x0 = 4, x1 = 44, y0 = 4, y1 = 38, h = 3.2;
  // Podest mit Bretterboden, Front-Schürze rot mit Goldfransen
  m.top(x0, y0, x1, y1, h, (o, u, w) => { const b = Math.floor(w / 2), rand = u < 1.4 || w < 1.4 || u > x1 - x0 - 1.4 || w > y1 - y0 - 1.4; o.c = mulc(C.holz, 0.86 + hash(b, Math.floor(u / 6), 141) * 0.18); if ((w % 2) < 0.4) o.c = mulc(C.holzD, 0.9); if (sn && !rand && hash(u * 2 | 0, w * 2 | 0, 142) > 0.5) o.c = mulc(C.schneeB, 1.02); if (rand) o.c = mulc(C.holzS, 1.1 + (Math.floor(u + w) % 2) * 0.15); o.sp = 0.08; });   // dunkler Holzrand, Schnee nur fleckig → sichtbar im Schnee
  m.wallY(y1, x0, x1, 0, h, (o, u, z) => { o.c = z > h - 0.5 ? C.gold : mulc(C.rotD, 0.85 + (Math.floor(u / 1.2) % 2) * 0.12); if (z > h - 0.9 && z <= h - 0.5 && Math.floor(u * 2) % 2) o.c = C.gold; o.sp = 0.15; });
  m.wallX(x1, y0, y1, 0, h, (o, u, z) => { o.c = z > h - 0.5 ? C.gold : mulc(C.rotD, 0.8 + (Math.floor(u / 1.2) % 2) * 0.12); });
  // Treppe vorn mittig
  for (let s = 0; s < 2; s++) { const zt = h - (s + 1) * (h / 3), y = y1 + s * 2; m.box(20, y, 0, 28, y + 2, zt, (o, u, z) => brett(o, u, z, 143 + s, 2), o => { o.c = sn ? C.schnee : C.holzH; }); }
  // Traverse hinten: zwei Gitter-Türme, Querträger, vier Scheinwerfer (Pink, Türkis, Gelb, Pink)
  const tower = x => { for (const [dx, dy] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) m.rod([x + dx, y0 + 2 + dy, h], [x + dx, y0 + 2 + dy, 30], 0.2, o => { o.c = lin('#b8bcc4'); o.sp = 0.8; o.sh = 40; });
    for (let z = h + 1; z < 30; z += 2.2) m.rod([x - 0.8, y0 + 2.8, z], [x + 0.8, y0 + 2.8, z + 1.8], 0.12, o => { o.c = lin('#9aa0a8'); }); };
  tower(x0 + 3); tower(x1 - 3);
  for (const dz of [0, 1.6]) m.rod([x0 + 3, y0 + 2, 30 + dz], [x1 - 3, y0 + 2, 30 + dz], 0.22, o => { o.c = lin('#b8bcc4'); o.sp = 0.8; });
  const SP = [C.pink, C.tuerkis, C.flamme, C.pink]; for (let i = 0; i < 4; i++) { const x = x0 + 10 + i * 6.6; m.cyl(x, y0 + 3, 1, 27.4, 29.8, o => { o.c = C.schw; o.sp = 0.6; }); kugel(m, x, y0 + 4, 27.6, 0.85, o => { o.c = an ? mixc(SP[i], [1, 1, 1], 0.4) : mulc(SP[i], 0.45); o.e = an ? E(SP[i], 2.4) : null; o.bias = 1; }); if (an) m.light(x, y0 + 12, 6, 34, SP[i], 0.55, 'lamp'); }
  // Wimpel am Querträger
  for (let X = x0 + 4; X <= x1 - 4 + 1e-6; X += 0.3) { const t = (X - x0 - 4) / (x1 - x0 - 8), zz = 29.6 - Math.sin(t * Math.PI * 4) ** 2 * 1.2, k = Math.floor(t * 16), u = t * 16 - k, hg = 2.2 * (1 - Math.abs(u - 0.5) * 2);
    for (let d = 0; d <= hg + 0.01; d += 0.3) pk(m, X, y0 + 2.2, zz - d, 0, 1, 0.2, [C.pink, C.tuerkis, C.flamme, C.nebel][k % 4], o => { o.noH = true; o.fine = true; o.bias = 0.3; }); }
  if (v & 4) { boxTurm(m, x0 + 3.4, y1 - 3.4, 19, an, 1.5, h); boxTurm(m, x1 - 3.4, y1 - 3.4, 19, an, 1.5, h); boxTurm(m, x0 + 3.4, y1 - 8.4, 11, an, 1.2, h); boxTurm(m, x1 - 3.4, y1 - 8.4, 11, an, 1.2, h); }   /* HPLATZ5: Boxen-Türme zu Midsummer Rock */
  // Lichterkette an der Vorderkante
  for (let i = 0; i <= 16; i++) { const X = x0 + i * (x1 - x0) / 16, col = BIRNE[i % BIRNE.length]; kugel(m, X, y1 + 0.3, h - 0.3, 0.36, o => { o.c = an ? mixc(col, [1, 1, 1], 0.3) : mulc(col, 0.5); o.e = an ? E(col, 2) : null; o.fine = true; o.bias = 1; }); } });
// ====================== Fahnenreihe ======================
function banner(m, x, w, h, c, cD, s, sn) { m.cyl(x, 8, 0.3, 0, 24, (o, a) => { o.c = mulc(C.weiss, 0.82 + 0.16 * Math.cos(a)); o.sp = 0.5; }); kugel(m, x, 8, 24.4, 0.5, o => { o.c = C.gold; o.sp = 0.9; });
  m.rod([x, 8, 22.6], [x + w + 0.4, 8, 22.6], 0.14, o => { o.c = C.gold; });
  for (let u = 0; u <= w + 1e-6; u += 0.3) for (let z = 0; z <= h + 1e-6; z += 0.3) { const wave = Math.sin(z * 0.6 + s) * 0.25, cut = z > h - 1.4 && Math.abs(u - w / 2) < (z - (h - 1.4)) * 0.9; if (cut) continue;
    let col = Math.abs(u - w / 2) > w / 2 - 0.4 ? cD : c; if (Math.abs(z - h * 0.36) < 0.9 && Math.abs(u - w / 2) < 0.8) col = C.gold;
    for (const ny of [1, -1]) pk(m, x + 0.4 + u, 8 + wave + ny * 0.05, 22.4 - z, 0, ny, 0.1, col, o => { o.fine = true; o.noH = true; o.bias = 0.4; }); } void sn; }
def('hp_fahnen', 1, 1, 30, (m, v) => { const sn = v & 1, fe = (v >> 1) & 1;
  banner(m, 1.4, 2.6, 9, C.nebel, C.nebelD, 0.2, sn); banner(m, 6.2, 2.6, 9, C.creme, C.gold, 1.4, sn); banner(m, 11, 2.6, 9, C.rot, C.rotD, 2.6, sn);
  for (const x of [1.4, 6.2, 11]) m.box(x - 0.8, 7.2, 0, x + 0.8, 8.8, 0.8, o => { o.c = C.stein; }, o => { o.c = sn ? C.schnee : C.stein; });
  if (fe) girlande(m, 1.4, 11, 8.3, 21.8, 1, 5); });
// ====================== Musikpavillon am Platz (2×2) – dunkle Säulen und Dachkante, Schnee nur als Kappe /* HPLATZ2 */ ======================
def('hp_pavillon', 2, 2, 52, (m, v) => { const sn = v & 1, cx = 16, cy = 16, R = 11, GR = lin('#24443a'), GR2 = lin('#3a6a58'), DA = lin('#6a2e22'), DA2 = lin('#8a3a2a');
  m.cyl(cx, cy, R + 1, 0, 2, (o, a, z) => { o.c = mulc(C.stein, 0.8 + hash(Math.floor(a / 1.5), Math.floor(z), 151) * 0.2); if (z > 1.5) o.c = C.steinD; }, (o, X, Y) => { const d = Math.hypot(X, Y); o.c = d > R ? C.steinD : mulc(C.holz, 0.85 + (Math.floor((X + 20) / 1.4) % 2) * 0.1); if (sn && d < R - 2 && hash(X * 2 | 0, Y * 2 | 0, 152) > 0.75) o.c = C.schnee; });
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + Math.PI / 8, x = cx + Math.cos(a) * (R - 0.8), y = cy + Math.sin(a) * (R - 0.8); m.cyl(x, y, 0.7, 2, 15, (o, t, z) => { o.c = mulc(z < 1 || z > 12 ? C.gold : GR, 0.85 + 0.2 * Math.cos(t)); o.sp = 0.5; }); }
  for (let a = 0; a < Math.PI * 2; a += 0.05) for (const z of [4.6, 5.4]) { const r = R - 0.8; pk(m, cx + Math.cos(a) * r, cy + Math.sin(a) * r, z, Math.cos(a), Math.sin(a), 0, z > 5 ? GR2 : GR, o => { o.sp = 0.4; }); }
  // Dach: Kegel mit dunkler Kante (Traufe), Schnee nur als Kappe oben, Laterne als Spitze
  m.cone(cx, cy, R + 2.2, 0.6, 15, 9, (o, t, k, X, Y, Z) => { const n = hash(X * 2 | 0, Y * 2 | 0, 153), ring = Math.floor(k * 7); o.c = mulc(ring % 2 ? DA : DA2, 0.88 + n * 0.2); if (k < 0.12) o.c = mulc(C.holzS, 1.1); if (sn && k > 0.62 && n > 0.15) o.c = mulc(C.schnee, 0.92 + n * 0.08); o.sp = 0.15; });
  m.cyl(cx, cy, R + 2.3, 14.3, 15.1, (o, t) => { o.c = mulc(C.gold, 0.85 + 0.2 * Math.cos(t)); o.sp = 0.6; });
  m.box(cx - 0.9, cy - 0.9, 24, cx + 0.9, cy + 0.9, 26.2, (o, u, z) => { const fr = u < 0.3 || u > 1.5 || z < 0.3 || z > 1.9; o.c = fr ? C.gold : C.weiss; if (!fr) o.e = E(C.warm, 1.2); }, o => { o.c = sn ? C.schnee : C.gold; });
  kugel(m, cx, cy, 26.8, 0.5, o => { o.c = C.gold; o.sp = 0.9; }); m.light(cx, cy, 25, 30, C.warm, 0.5, 'lamp'); m.light(cx, cy, 12, 40, C.warm, 0.35, 'lamp'); });
// ====================== H3: Herbst-Schmuck am Platz ======================
//  hp_hdeko 1×1 v = Art (0 Strohballen + Kürbisse, 1 Leiterwagen mit Äpfeln, 2 Kürbis-Waage, 3 Strohpuppe mit Hut, 4 Apfeltauch-Bottich, 5 Kürbisturm mit Kerzen, 6 Kerzen in Gläsern) | an 8
//  hp_hkern 3×3 v = Art (0 Ernte-Mitte: Kürbis-Pyramide, Strohbänke, Erntekrone · 1 Tanzboden mit Hopfengirlande · 2 Kürbisberg mit Lampions · 3 Grusel-Gasse aus Bettlaken · 4 Kerzenkreis) | an 8
const STROH = lin('#d8b860'), STROH2 = lin('#b89040'), KUE = [lin('#e8741e'), lin('#f0a030'), lin('#d85a1a')];
function ballen(m, x, y, z, ax) { const w = ax ? 3.2 : 2, d = ax ? 2 : 3.2; m.box(x - w / 2, y - d / 2, z, x + w / 2, y + d / 2, z + 1.8, (o, u, zz) => { o.c = mulc(hash(u * 3 | 0, zz * 3 | 0, 231) > 0.5 ? STROH : STROH2, 0.9 + hash(u * 5 | 0, zz * 2 | 0, 232) * 0.2); if (Math.abs(u - w * 0.3) < 0.2 || Math.abs(u - w * 0.7) < 0.2) o.c = lin('#8a6a3a'); }, (o, u, w2) => { o.c = mulc(STROH, 0.95 + hash(u * 4 | 0, w2 * 4 | 0, 233) * 0.15); }); }
function kuerbis(m, x, y, z, r, i, gesicht, an) { m.ell(x, y, z + r * 0.8, r, r * 0.9, r * 0.8, (o, t, p, X, Y, Z) => { const f = gesicht && Y > y + r * 0.45 && ((Z > z + r && Z < z + r * 1.25 && Math.abs(X - x) > r * 0.2 && Math.abs(X - x) < r * 0.55) || (Z > z + r * 0.45 && Z < z + r * 0.7 && Math.abs(X - x) < r * 0.55));
  o.c = f ? (an ? lin('#ffd050') : lin('#3a2010')) : mulc(KUE[i % 3], Math.floor(t * 3) % 2 ? 0.85 : 1.05); if (f && an) o.e = E(lin('#ffb030'), 1.8); o.sp = 0.3; }); m.rod([x, y, z + r * 1.55], [x + 0.2, y, z + r * 1.55 + 0.6], 0.22, o => { o.c = lin('#3a5a2a'); }); }
def('hp_hdeko', 1, 1, 30, (m, v) => { const k = v & 7, an = (v >> 3) & 1;
  if (k === 0) { ballen(m, 6, 7, 0, 1); ballen(m, 10.4, 9, 0, 0); ballen(m, 7.4, 7.2, 1.8, 1); kuerbis(m, 5.4, 11.6, 0, 1.4, 0); kuerbis(m, 8.2, 12.4, 0, 1, 1); kuerbis(m, 7.6, 7.2, 3.6, 0.9, 2); }
  else if (k === 1) { m.box(3, 4.6, 2.4, 13, 11.4, 3, o => { o.c = C.holz; }, o => { o.c = C.holzH; }); for (const [xa, xb, ya] of [[3, 13, 4.6], [3, 13, 11.1]]) m.box(xa, ya, 3, xb, ya + 0.3, 4.6, (o, u) => { o.c = Math.floor(u / 1.2) % 2 ? C.holzD : C.holz; });
    for (const [x, y] of [[4.4, 4.2], [11.6, 4.2], [4.4, 11.8], [11.6, 11.8]]) m.cyl(x, y, 1.6, 0.4, 2.2, (o, t) => { o.c = C.holzD; }); for (let i = 0; i < 26; i++) kugel(m, 4.2 + hash(i, 1, 234) * 7.6, 5.4 + hash(i, 2, 235) * 5.2, 3.4 + hash(i, 3, 236) * 1.4, 0.6, o => { o.c = i % 4 ? C.rot : lin('#9ab83a'); o.sp = 0.6; }); m.rod([13, 8, 2.8], [16, 8, 0.6], 0.25, o => { o.c = C.holzD; }); }
  else if (k === 2) { m.rod([8, 6, 0], [8, 6, 9], 0.3, o => { o.c = C.eisen; }); m.rod([4.4, 6, 9], [11.6, 6, 9], 0.25, o => { o.c = C.eisen; }); for (const x of [4.6, 11.4]) { m.rod([x, 6, 9], [x, 6, 6.4], 0.06, o => { o.c = C.creme; }); m.cyl(x, 6, 1.6, 6, 6.4, o => { o.c = lin('#c8a040'); o.sp = 0.7; }, o => { o.c = lin('#e0c060'); }); }
    kuerbis(m, 4.6, 6, 6.4, 1.2, 0); m.box(6.6, 10, 0, 9.4, 12.4, 2.6, (o, u, z) => { o.c = C.holz; }, o => { o.c = C.holzH; }); kuerbis(m, 8, 11.2, 2.6, 1.8, 2); kugel(m, 8, 6, 9.3, 0.5, o => { o.c = C.gold; }); }
  else if (k === 3) { m.rod([8, 8, 0], [8, 8, 9], 0.3, o => { o.c = C.holzD; }); m.rod([4.6, 8, 7.4], [11.4, 8, 7.4], 0.28, o => { o.c = C.holzD; }); m.ell(8, 8, 6, 1.6, 1.1, 2.4, (o, t, p, X, Y, Z) => { o.c = hash(X * 4 | 0, Z * 4 | 0, 237) > 0.4 ? lin('#6a4a8a') : lin('#4a3a5a'); });
    for (const s of [-1, 1]) for (let u = 0; u <= 3; u += 0.3) pk(m, 8 + s * (1.6 + u), 8.3, 7.4 - u * 0.15 - (u > 2.6 ? 0.6 : 0), 0, 1, 0.2, STROH, o => { o.bias = 0.6; }); kugel(m, 8, 8, 9.4, 1.1, o => { o.c = STROH; }); for (const [dx, dz] of [[-0.4, 9.6], [0.4, 9.6]]) pk(m, 8 + dx, 9.1, dz, 0, 1, 0, C.schw);
    m.cyl(8, 8, 1.9, 10.2, 10.5, o => { o.c = SW; }); m.cone(8, 8, 1.2, 0.2, 10.5, 2.4, o => { o.c = SW; }); kuerbis(m, 11.6, 12.2, 0, 1.2, 1, 1, an); }
  else if (k === 4) { m.cyl(8, 8, 3.4, 0, 2.8, (o, t, dz) => { o.c = mulc(C.holz, 0.8 + (Math.floor(t * 1.1) % 2) * 0.15); if (Math.abs(dz - 0.5) < 0.25 || Math.abs(dz - 2.2) < 0.25) o.c = C.eisen; }, (o, X, Y) => { o.c = Math.hypot(X, Y) > 3 ? C.holzD : lin('#3f7f9a'); o.sp = 0.8; });
    for (let i = 0; i < 6; i++) kugel(m, 8 + Math.cos(i * 1.1) * 2, 8 + Math.sin(i * 1.1) * 1.6, 2.9, 0.6, o => { o.c = i % 3 ? C.rot : lin('#9ab83a'); o.sp = 0.7; }); kuerbis(m, 3.4, 12.6, 0, 1, 0); }
  else if (k === 5) { kuerbis(m, 8, 8, 0, 2.6, 2, 1, an); kuerbis(m, 8, 8.2, 4.1, 1.8, 0, 1, an); kuerbis(m, 8, 8.3, 7, 1.2, 1, 1, an); if (an) m.light(8, 9, 4, 30, lin('#ffa030'), 0.8, 'lamp'); }
  else { m.box(3.6, 5, 0, 12.4, 11, 2.4, (o, u, z) => brett(o, u, z, 241, 1.4), o => { o.c = C.holzH; }); for (let i = 0; i < 7; i++) { const x = 4.6 + (i % 4) * 2.2 + (i > 3 ? 1.1 : 0), y = i > 3 ? 9.4 : 6.6; m.cyl(x, y, 0.6, 2.4, 3.8, o => { o.c = mixc(lin('#c8dce0'), C.weiss, 0.3); o.sp = 0.8; }); m.cyl(x, y, 0.32, 2.4, 3.2, o => { o.c = C.creme; }); pk(m, x, y, 3.9, 0, 0, 1, lin('#ffd050'), o => { if (an) o.e = E(lin('#ffb040'), 2.4); o.bias = 1; }); } if (an) m.light(8, 8, 4, 24, C.warm, 0.6, 'lamp'); } });
def('hp_hkern', 3, 3, 46, (m, v) => { const k = v & 7, an = (v >> 3) & 1, c = 24;
  if (k === 0 || k === 1) { // Erntekrone am Mast in der Mitte, Strohballen rundum; Tanzboden (1) aus Brettern mit Hopfengirlande
    if (k === 1) { m.box(8, 8, 0, 40, 40, 0.8, o => { o.c = C.holzD; }, (o, u, w) => { o.c = mulc(C.holz, 0.88 + (Math.floor(u / 1.6) % 2) * 0.1 + hash(Math.floor(u / 1.6), Math.floor(w / 6), 251) * 0.08); if (u < 0.8 || w < 0.8 || u > 31.2 || w > 31.2) o.c = C.holzS; });
      for (const [x, y] of [[8, 8], [40, 8], [8, 40], [40, 40]]) m.rod([x, y, 0], [x, y, 14], 0.35, o => { o.c = C.holzD; });
      for (const [a, b] of [[[8, 8], [40, 8]], [[40, 8], [40, 40]], [[8, 40], [40, 40]], [[8, 8], [8, 40]]]) for (let t = 0; t <= 1; t += 0.02) { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = 13.6 - Math.sin(t * Math.PI) * 1.8; pk(m, x, y, z, 0.5, 0.5, 0.4, hash(t * 50 | 0, x | 0, 252) > 0.5 ? lin('#6a8a2a') : lin('#9ab84a'), o => { o.noH = true; o.bias = 0.6; }); if (Math.round(t * 50) % 6 === 0) kugel(m, x, y, z - 0.7, 0.5, o => { o.c = lin('#ffd070'); o.e = an ? E(lin('#ffc060'), 1.6) : null; }); } }
    m.rod([c, c, k ? 0.8 : 0], [c, c, 22], 0.45, o => { o.c = C.holzD; });
    for (let a = 0; a < Math.PI * 2; a += 0.08) for (let z = 0; z <= 2; z += 0.4) { const r = 3.2 - z * 0.6; pk(m, c + Math.cos(a) * r, c + Math.sin(a) * r, 18 + z * 1.2, Math.cos(a), Math.sin(a), 0.4, hash(a * 20 | 0, z * 3 | 0, 253) > 0.4 ? STROH : lin('#e8c870')); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; m.rod([c + Math.cos(a) * 3, c + Math.sin(a) * 3, 18], [c + Math.cos(a) * 3.4, c + Math.sin(a) * 3.4, 13], 0.12, o => { o.c = [C.rot, C.gold, lin('#2c6ac0')][i % 3]; }); }
    if (!k) { for (const [x, y, ax] of [[12, 16, 1], [36, 16, 1], [12, 34, 1], [36, 34, 1]]) ballen(m, x, y, 0, ax); for (let i = 0; i < 4; i++) for (let j = 0; j <= i; j++) kuerbis(m, c - 3 + (3 - i) * 0.4 + j * 2.2 - i * 0.2, c + 6, (3 - i) * 1.6, 1.1, i + j); } }
  else if (k === 2) { for (let r = 0; r < 4; r++) { const n = 8 - r * 2; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + r, rr = 7 - r * 1.8; kuerbis(m, c + Math.cos(a) * rr, c + Math.sin(a) * rr, r * 2.2, 1.6 - r * 0.15, i + r, (i + r) % 2 === 0, an); } }
    kuerbis(m, c, c, 8.8, 2, 2, 1, an); for (const [x, y] of [[8, 8], [40, 8], [8, 40], [40, 40]]) { m.rod([x, y, 0], [x, y, 12], 0.3, o => { o.c = C.eisen; }); kugel(m, x, y, 12.8, 0.9, o => { o.c = OR; o.e = an ? E(OR, 1.6) : null; }); } if (an) m.light(c, c, 6, 50, lin('#ffa030'), 0.9, 'lamp'); }
  else if (k === 3) { // Grusel-Gasse: Stangen mit Bettlaken, dazwischen Lampions, Spinnweben
    for (const x of [10, 18, 26, 34]) for (const y of [14, 34]) m.rod([x, y, 0], [x, y, 11], 0.3, o => { o.c = C.holzD; });
    for (const y of [14, 34]) for (let X = 10; X <= 34 + 1e-6; X += 0.4) for (let Z = 2; Z <= 10.6; Z += 0.4) { const wave = Math.sin(X * 0.9 + Z * 0.3) * 0.25, rip = Z < 3 && hash(X * 3 | 0, Z * 3 | 0, 254) > 0.6; if (rip) continue; pk(m, X, y + wave, Z, 0, y < 24 ? 1 : -1, 0.1, mulc(C.weiss, 0.86 + hash(X * 2 | 0, Z * 2 | 0, 255) * 0.1)); }
    for (const x of [14, 22, 30]) { m.rod([x, 14, 11], [x, 34, 11], 0.08, o => { o.c = C.creme; }); kugel(m, x, 24, 9.6, 1, o => { o.c = x === 22 ? lin('#5a2a7a') : OR; o.e = an ? E(x === 22 ? lin('#a04ac8') : OR, 1.6) : null; }); }
    for (let a = 0; a < 6; a++) for (let r = 0; r < 3; r += 0.35) pk(m, 10 + Math.cos(a) * r * 0.2, 14 + 0.4, 10.4 - r + Math.sin(a), 0, 1, 0, lin('#d8dce0'), o => { o.fine = true; o.noH = true; });
    kuerbis(m, 8, 24, 0, 1.4, 0, 1, an); kuerbis(m, 38, 26, 0, 1.4, 2, 1, an); if (an) m.light(c, c, 6, 46, lin('#c070ff'), 0.5, 'lamp'); }
  else { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, x = c + Math.cos(a) * 9, y = c + Math.sin(a) * 9; m.cyl(x, y, 0.7, 0, 1.8, o => { o.c = mixc(lin('#c8dce0'), C.weiss, 0.3); o.sp = 0.8; }); m.cyl(x, y, 0.4, 0, 1.2, o => { o.c = C.creme; }); pk(m, x, y, 1.9, 0, 0, 1, lin('#ffd050'), o => { if (an) o.e = E(lin('#ffb040'), 2.4); o.bias = 1; }); }
    m.cyl(c, c, 2.2, 0, 1.2, o => { o.c = C.stein; }, o => { o.c = C.steinD; }); for (let a = 0; a < Math.PI * 2; a += 0.06) for (let r = 1.6; r <= 2.6; r += 0.4) pk(m, c + Math.cos(a) * r, c + Math.sin(a) * r, 1.4 + (r - 1.6) * 0.2, 0, 0, 1, hash(a * 30 | 0, r * 3 | 0, 256) > 0.2 ? lin('#2c5a34') : C.rot);
    if (an) m.light(c, c, 2, 50, C.warm, 0.7, 'lamp'); } });
// ====================== HPLATZ4: Hollow's-Eve-Kleinteile ======================
//  hp_kind      1×1  Kinder-Ausrüstung über der Figur: v 0 Kürbis-Laterne am Stab, 1 + Hexenhut, 2 + Pappkrone, 3 Lampion am Stab
//  hp_kuerbislicht 1×1  Kürbis mit Kerze am Straßenrand (Laternen entlang der Hauptstraße)
//  hp_gestalt   1×1  Wilma als Mädchen von damals (blass, altmodisch, Laterne) – leise, nie gruselig; wird halb durchsichtig und ohne Schatten gelegt
def('hp_kind', 1, 1, 16, (m, v) => { const k = v & 3, x = 10, y = 8;
  m.rod([x - 1.4, y, 4.2], [x, y, 6.8], 0.14, o => { o.c = C.holzD; }); m.rod([x, y, 6.8], [x + 0.4, y, 5.6], 0.06, o => { o.c = C.creme; });
  if (k === 3) kugel(m, x + 0.4, y, 5, 1, o => { o.c = mixc(C.rot, C.weiss, 0.2); o.e = E(lin('#ff7040'), 1.8); o.bias = 1; });
  else { m.ell(x + 0.4, y, 4.9, 1.1, 1, 0.9, (o, t, p, X, Y, Z) => { const f = Y > y + 0.35 && Math.abs(X - x - 0.4) < 0.45 && Math.abs(Z - 4.95) < 0.3; o.c = f ? lin('#ffd050') : OR; o.e = f ? E(lin('#ffb030'), 2.2) : E(OR, 0.4); o.bias = 1; }); }
  if (k === 1) { m.cyl(8, 8, 1.3, 8.6, 8.85, o => { o.c = SW; }, o => { o.c = SW; }); m.cone(8, 8, 0.75, 0.05, 8.85, 2.6, o => { o.c = SW; }); pk(m, 8.4, 8.6, 10.6, 0.3, 0.6, 0.6, lin('#7a3a8a')); }
  if (k === 2) for (let a = 0; a < Math.PI * 2; a += 0.3) { const z = 8.8 + (Math.floor(a / 0.6) % 2 ? 0.7 : 0); pk(m, 8 + Math.cos(a) * 0.8, 8 + Math.sin(a) * 0.8, z, Math.cos(a), Math.sin(a), 0.3, C.gold, o => { o.bias = 0.8; }); }
  m.light(x + 0.4, y, 5, 14, lin('#ffa040'), 0.6, 'lamp'); });
def('hp_kuerbislicht', 1, 1, 18, (m, v) => { ballen(m, 8, 8, 0, 1); kuerbis(m, 7.4, 8.2, 1.8, 2.4, v & 3, 1, 1); if (v & 1) kuerbis(m, 11, 10.6, 0, 1.3, (v + 1) % 3, 0, 0); m.light(7.4, 9.5, 3.5, 22, lin('#ffa030'), 0.85, 'lamp'); });   /* HPLATZ4: größer, auf Strohballen */
def('hp_gestalt', 1, 1, 18, (m, v) => { const x = 8, y = 8, PALE = lin('#dfe8f0'), HAAR = lin('#b8c8d8'), HUT = lin('#c8d4e8'), HUT2 = lin('#d8e2f2'), KL = lin('#a8bcdc'), KL2 = lin('#8ea4c8'), GL = lin('#c8e0ff');   /* HPLATZ5: Wilma wie in der Geisterbahn (art-gross32b.js) und im Porträt (chars-k3.js): junge Frau von 1926, Glockenhut, Bubikopf, Perlenkette, blaues Kleid, Laterne */
  for (const dx of [-0.5, 0.5]) m.rod([x + dx, y, 0], [x + dx, y, 3], 0.32, o => { o.c = PALE; o.e = E(GL, 0.3); });
  m.cone(x, y, 1.5, 1.1, 2.6, 2.4, (o, t, k) => { o.c = mixc(KL2, KL, k); o.e = E(GL, 0.35); });   // Rock (20er, knielang, tiefe Taille)
  m.ell(x, y, 6.3, 1.05, 0.8, 1.5, o => { o.c = KL; o.e = E(GL, 0.35); o.sp = 0.1; });
  for (let a = -1.2; a <= 1.2; a += 0.3) pk(m, x + Math.sin(a) * 0.75, y + Math.cos(a) * 0.55, 7.2 - Math.abs(a) * 0.15, Math.sin(a), Math.cos(a), 0.2, lin('#f4f2ec'), o => { o.e = E(lin('#ffffff'), 0.4); o.fine = true; o.bias = 0.9; });   // Perlenkette
  kugel(m, x, y, 8.6, 0.85, o => { o.c = PALE; o.e = E(GL, 0.35); o.sp = 0.1; }); m.ell(x - 0.1, y, 9, 0.9, 0.92, 0.55, o => { o.c = HAAR; o.e = E(GL, 0.25); });   // Bubikopf
  m.ell(x, y, 9.15, 1.2, 1.2, 0.2, o => { o.c = HUT; o.e = E(GL, 0.35); }); m.ell(x - 0.05, y, 9.45, 0.8, 0.8, 0.55, o => { o.c = HUT2; o.e = E(GL, 0.35); });   // Glockenhut
  m.rod([x + 0.9, y + 0.3, 7.2], [x + 1.5, y + 0.9, 5.6], 0.22, o => { o.c = PALE; }); m.rod([x - 0.9, y, 7.2], [x - 1.1, y + 0.2, 5.2], 0.22, o => { o.c = KL; });
  m.rod([x + 1.5, y + 0.9, 5.6], [x + 1.6, y + 1, 5], 0.06, o => { o.c = HUT; }); m.ell(x + 1.65, y + 1.05, 4.5, 0.45, 0.45, 0.55, o => { o.c = lin('#fff0b0'); o.e = E(lin('#ffc870'), 1.6); o.noH = true; });   // kleine Laterne
  m.light(x + 1.6, y + 1, 4.6, 14, lin('#fff0c8'), 0.55, 'lamp'); });
// ====================== HPLATZ5: Schmuck Frühling/Sommer/Fasching + Planer-Feste ======================
//  hp_sdeko 1×1 v = Art (0 Blumeneimer & Setzlingkisten, 1 bemalte Eier im Gras, 2 lange Tafel, 3 Stadtfahnen-Bündel, 4 Boxen-Turm, 5 Absperrgitter + Plakatwand, 6 Konfetti-Kanone, 7 Masken-Ständer) | an 8 | Schnee 16
//  hp_pdeko 1×1 v = Art (0 Tapeziertisch mit Kram, 1 Decke mit Schallplatten + Röhrenfernseher, 2 Klappstuhlreihe, 3 Popcornwagen, 4/5/6 Oldtimer rot/blau/creme, 7 Ghettoblaster-Turm) | an 8
//  hp_skern 3×3 v = Art (0 Bänderbaum, 1 lange Festtafel mit Rednerpult, 2 Rock-Bühne klein, 3 Faschingswagen mit Konfetti, 4 Flohmarkt-Decken, 5 Rollschuh-Disco, 6 Freiluft-Kino, 7 Oldtimer-Runde) | an 8 | Schnee 16
function boxTurm(m, x, y, h, an, k, z0) { k = k || 1; z0 = z0 || 0; const bx = 1.6 * k, by = 1.4 * k, ch = 2.6 * k; m.box(x - bx, y - by, z0, x + bx, y + by, z0 + h, (o, u, z, X, Y, Z, f) => { o.c = lin('#2a2628'); const lv = Math.floor(z / ch), cz = lv * ch + ch / 2, r = Math.hypot(u - bx, z - cz); if (f === 'y' && r < 0.9 * k) o.c = r < 0.35 * k ? lin('#8a8a90') : lin('#4a4a52'); if (f === 'y' && (u < 0.25 || u > 2 * bx - 0.25 || (z % ch) < 0.2)) o.c = lin('#9a9aa0'); o.sp = 0.3; }, o => { o.c = lin('#3a3638'); });
  if (an) m.light(x, y + by + 0.2, z0 + h, 10 * k, PNK, 0.3, 'lamp'); }
function oldtimer(m, x, y, c, auf, k) { k = k || 1; const q = (a, b) => x + a * k, r = b => y + b * k, z = v => v * k;   /* HPLATZ5: Maßstab k */
  m.box(q(-3.4), r(-1.6), z(0.9), q(3.4), r(1.6), z(2.4), (o, u, zz) => { o.c = zz > z(1.2) ? c : mulc(c, 0.7); o.sp = 0.7; o.sh = 40; if (Math.abs(zz - z(1.25)) < 0.15 * k) o.c = lin('#e8e8ec'); }, o => { o.c = c; o.sp = 0.8; o.sh = 50; });
  m.box(q(-1.6), r(-1.4), z(2.4), q(1.4), r(1.4), z(3.6), (o, u, zz, X, Y, Z, f) => { o.c = f === 'y' && zz > 0.25 * k ? lin('#9ac0d8') : c; o.sp = 0.8; }, o => { o.c = lin('#e8e2d8'); });
  for (const [dx, dy] of [[-2.2, -1.6], [2.2, -1.6], [-2.2, 1.6], [2.2, 1.6]]) m.cyl(q(dx), r(dy), z(0.85), 0, z(0.4), o => { o.c = C.schw; }, o => { o.c = lin('#c8c8d0'); });
  for (const dy of [-1, 1]) kugel(m, q(3.45), r(dy), z(1.7), z(0.32), o => { o.c = lin('#fff8d8'); o.e = E(lin('#fff0c0'), 0.5); });
  m.box(q(-3.5), r(-1.7), z(0.9), q(-3.3), r(1.7), z(1.2), o => { o.c = lin('#d8d8e0'); o.sp = 1; }); m.box(q(3.3), r(-1.7), z(0.9), q(3.5), r(1.7), z(1.2), o => { o.c = lin('#d8d8e0'); o.sp = 1; });   // Chromstoßstangen
  if (auf) for (let u = 0; u <= 2.6; u += 0.3 / k) for (let w = -1.4; w <= 1.4; w += 0.3 / k) pk(m, q(1.6 + u * 0.3), r(w), z(2.4 + u), 0.8, 0, 0.6, c, o => { o.sp = 0.7; }); }

def('hp_sdeko', 1, 1, 30, (m, v) => { const k = v & 7, an = (v >> 3) & 1, sn = (v >> 4) & 1;
  if (k === 0) { for (const [x, y, c] of [[5, 6, C.rot], [8.4, 5.4, lin('#f0d040')], [11.4, 7, lin('#e870a8')], [6.6, 10.4, lin('#b070d8')]]) { m.cyl(x, y, 1.2, 0, 2, (o, t) => { o.c = mulc(lin('#9aa4ac'), 0.85 + 0.2 * Math.cos(t)); o.sp = 0.7; }, o => { o.c = lin('#3a6a2a'); }); for (let i = 0; i < 8; i++) { const a = i * 0.8; kugel(m, x + Math.cos(a) * 0.7, y + Math.sin(a) * 0.6, 2.6 + (i % 2) * 0.5, 0.5, o => { o.c = i % 3 ? c : C.weiss; }); } }
    m.box(9.4, 10, 0, 13.6, 13, 1.2, (o, u) => brett(o, u, 0, 261, 1), o => { o.c = lin('#5a4028'); }); for (let i = 0; i < 6; i++) kugel(m, 10 + (i % 3) * 1.4, 10.8 + ((i / 3) | 0) * 1.3, 1.5, 0.5, o => { o.c = lin('#4a9a3a'); }); }
  else if (k === 1) { for (let i = 0; i < 7; i++) { const x = 3.5 + hash(i, 1, 262) * 9, y = 3.5 + hash(i, 2, 263) * 9; m.ell(x, y, 0.6, 0.55, 0.5, 0.7, o => { o.c = [C.rot, lin('#f0d040'), lin('#8ac8e8'), lin('#e870a8'), lin('#9ad65a'), lin('#b070d8'), C.weiss][i]; o.sp = 0.4; }); for (let j = 0; j < 4; j++) m.rod([x + 0.6 + j * 0.2, y + 0.4, 0], [x + 0.7 + j * 0.25, y + 0.5, 0.9], 0.08, o => { o.c = lin('#4a9a3a'); }); } }
  else if (k === 2) { m.box(1, 5, 2.6, 15, 11, 3, o => { o.c = C.holzH; }, (o, u, w) => { o.c = (Math.floor(u / 1.2) + Math.floor(w / 1.2)) % 2 ? lin('#c8302c') : C.weiss; if (sn && hash(u * 2 | 0, w * 2 | 0, 264) > 0.5) o.c = C.schnee; }); for (const x of [2, 14]) for (const y of [5.6, 10.4]) m.rod([x, y, 0], [x, y, 2.6], 0.25, o => { o.c = C.holzD; });
    for (const y of [3.4, 12.6]) m.box(1.5, y - 0.6, 1.4, 14.5, y + 0.6, 1.8, o => { o.c = C.holz; }, o => { o.c = sn ? C.schnee : C.holzH; }); for (let i = 0; i < 4; i++) { m.cyl(3 + i * 3.4, 7 + (i % 2) * 2, 0.45, 3, 4, o => { o.c = lin('#e0a828'); }, o => { o.c = C.weiss; }); } }
  else if (k === 3) { for (const [x, c] of [[4.5, NEB], [8, lin('#f0d070')], [11.5, NEB]]) { m.rod([x, 8, 0], [x, 8, 14], 0.22, o => { o.c = C.weiss; }); kugel(m, x, 8, 14.3, 0.4, o => { o.c = C.gold; }); for (let u = 0; u <= 2.6; u += 0.3) for (let z = 0; z <= 4; z += 0.3) pk(m, x + 0.3 + u, 8 + Math.sin(u + z) * 0.2, 13.6 - z - u * 0.2, 0, 1, 0.1, Math.hypot(u - 1.3, z - 2) < 0.6 ? C.gold : c, o => { o.fine = true; o.noH = true; }); } m.box(2.5, 6.5, 0, 13.5, 9.5, 0.8, o => { o.c = C.stein; }, o => { o.c = sn ? C.schnee : C.stein; }); }
  else if (k === 4) { boxTurm(m, 8, 8, 10.4, an); m.box(5.6, 5.6, 10.4, 10.4, 10.4, 11, o => { o.c = lin('#3a3638'); }); }
  else if (k === 5) { for (let X = 1; X <= 15; X += 0.4) for (const z of [0.6, 3]) pk(m, X, 13, z, 0, 1, 0, lin('#b8bcc4'), o => { o.sp = 0.8; }); for (let X = 1; X <= 15; X += 1.4) for (let z = 0.6; z <= 3; z += 0.4) pk(m, X, 13, z, 0, 1, 0, lin('#b8bcc4'));
    m.box(2, 3, 0, 14, 3.6, 8, o => { o.c = C.holzD; }); for (let X = 2.4; X <= 13.6; X += 0.4) for (let Z = 1; Z <= 7.6; Z += 0.4) { const sec = Math.floor((X - 2.4) / 3.8); const c = [PNK, TRK, GEL][sec % 3]; const st = (Z > 5.6 && Z < 6.8) || (Z > 2 && Z < 2.6 && Math.floor(X * 2) % 3); pk(m, X, 3.7, Z, 0, 1, 0, st ? SW : c, o => { o.bias = 0.8; o.fine = true; }); } }
  else if (k === 6) { m.cyl(8, 8, 1.6, 0, 1.4, o => { o.c = lin('#3a3a40'); }); m.rod([8, 8, 1.4], [10.6, 9.6, 5.2], 1, o => { o.c = lin('#c8302c'); o.sp = 0.6; }); m.cyl(10.8, 9.8, 1.1, 5, 5.4, o => { o.c = C.gold; });
    for (let i = 0; i < 26; i++) pk(m, 8 + hash(i, 1, 265) * 7 - 2, 6 + hash(i, 2, 266) * 8, 0.1 + hash(i, 3, 267) * (an ? 9 : 0.2), 0, 0, 1, [C.rot, lin('#f0d040'), lin('#3fae5a'), lin('#4a7ae8'), lin('#e870a8')][i % 5], o => { o.fine = true; o.noH = true; o.bias = 0.9; }); }
  else { m.rod([8, 8, 0], [8, 8, 10], 0.25, o => { o.c = C.holzD; }); m.rod([4, 8, 8.6], [12, 8, 8.6], 0.2, o => { o.c = C.holzD; }); for (const [x, c] of [[4.4, lin('#c8302c')], [6.8, lin('#f0d040')], [9.2, lin('#2c6ac0')], [11.6, lin('#7a3a8a')]]) { m.ell(x, 8.4, 7, 0.9, 0.3, 0.7, o => { o.c = c; o.sp = 0.5; }); for (const dx of [-0.35, 0.35]) pk(m, x + dx, 8.75, 7.1, 0, 1, 0, C.schw); for (let d = 0; d < 1.4; d += 0.3) pk(m, x + 0.9 + d * 0.2, 8.4, 7 - d, 0, 1, 0, lin('#f0d040'), o => { o.fine = true; }); } } });
def('hp_pdeko', 1, 1, 26, (m, v) => { const k = v & 7, an = (v >> 3) & 1;
  if (k === 0) { m.box(1.5, 5, 2.6, 14.5, 10.5, 3, o => { o.c = lin('#e8dcc0'); }, o => { o.c = lin('#f0e6cc'); }); for (const x of [2.5, 13.5]) for (const y of [5.6, 9.9]) m.rod([x, y, 0], [x, 9 - (y - 8), 2.6], 0.15, o => { o.c = C.holzD; });
    m.box(2.6, 6, 3, 5.8, 8.6, 5.4, (o, u, z, X, Y, Z, f) => { o.c = f === 'y' && u > 0.4 && u < 2.4 && z > 0.4 && z < 2 ? lin('#5a8a9a') : lin('#6a4a2a'); }, o => { o.c = lin('#6a4a2a'); });   // Röhrenfernseher
    for (let i = 0; i < 4; i++) m.box(7 + i * 1.6, 6.4, 3, 8.2 + i * 1.6, 9.4, 3.3 + i * 0.1, o => { o.c = [C.rot, lin('#2c6ac0'), lin('#f0d040'), C.schw][i]; }); m.rod([12.6, 7, 3], [12.6, 7, 6.6], 0.15, o => { o.c = C.gold; }); m.cone(12.6, 7, 1.2, 0.6, 6.6, 1.4, o => { o.c = lin('#e8a0c0'); }); }
  else if (k === 1) { m.box(1.5, 3, 0, 14.5, 13, 0.3, o => { o.c = lin('#7a3a8a'); }, (o, u, w) => { o.c = (Math.floor(u / 2) + Math.floor(w / 2)) % 2 ? lin('#7a3a8a') : lin('#f0d040'); }); for (let i = 0; i < 5; i++) { const x = 3 + i * 2, y = 5; for (let a = 0; a < Math.PI * 2; a += 0.2) for (const r of [1.2, 0.5]) pk(m, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.5 + 0.2, 0.4, 0, 0, 1, r > 1 ? C.schw : [C.rot, lin('#f0d040'), lin('#4a7ae8'), C.weiss, lin('#3fae5a')][i]); }
    m.box(8, 8.6, 0.3, 12.6, 12.2, 3.8, (o, u, z, X, Y, Z, f) => { o.c = f === 'y' && u > 0.5 && u < 3 && z > 0.6 && z < 3 ? lin('#5a7a8a') : lin('#7a5230'); }, o => { o.c = lin('#7a5230'); }); m.rod([10, 10, 3.8], [9, 9.4, 5.6], 0.08, o => { o.c = C.eisen; }); m.rod([10.4, 10, 3.8], [11.6, 9.6, 5.6], 0.08, o => { o.c = C.eisen; });
    for (let i = 0; i < 2; i++) { m.box(3 + i * 2.6, 9.6, 0.3, 4.8 + i * 2.6, 11.2, 1.4, o => { o.c = i ? lin('#f0f0f0') : lin('#3fd8d0'); }); } }
  else if (k === 2) { for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const x = 2.6 + i * 3.4, y = 5 + r * 5, c = [lin('#c8302c'), lin('#2c6ac0'), lin('#3fae5a'), lin('#e8a020')][(i + r) % 4]; m.box(x - 1, y - 0.9, 1.6, x + 1, y + 0.9, 1.9, o => { o.c = c; }); m.box(x - 1, y - 1.1, 1.9, x + 1, y - 0.8, 3.8, o => { o.c = c; }); for (const dx of [-0.9, 0.9]) m.rod([x + dx, y - 0.8, 0], [x + dx, y + 0.8, 1.6], 0.1, o => { o.c = C.eisen2; }); } }
  else if (k === 3) { m.box(3, 5, 1.2, 13, 11, 7.6, (o, u, z, X, Y, Z, f) => { o.c = f === 'y' && z > 3.4 && u > 0.6 && u < 9.4 ? lin('#fff6d8') : (Math.floor(u / 1.2) % 2 ? C.rot : C.weiss); if (f === 'y' && z > 3.4 && u > 0.6 && u < 9.4) o.e = E(C.warm, an ? 0.6 : 0.1); }, o => { o.c = C.rot; });
    for (const x of [5, 11]) m.cyl(x, 11, 1.2, 0, 1.2, o => { o.c = C.schw; }); for (let i = 0; i < 30; i++) kugel(m, 4.5 + hash(i, 1, 268) * 7, 6 + hash(i, 2, 269) * 4, 7.8 + hash(i, 3, 270) * 1.4, 0.5, o => { o.c = C.weiss; }); m.box(7, 7, 7.6, 9, 9, 10, o => { o.c = C.rot; }, o => { o.c = C.gold; }); }
  else if (k <= 6) oldtimer(m, 8, 8, [lin('#b8282a'), lin('#2c5aa8'), lin('#e8dcc0')][k - 4], k !== 5, 1.6);
  else { boxTurm(m, 6, 8, 3.2, an); m.box(9, 6.4, 0, 14, 9.6, 2.6, (o, u, z, X, Y, Z, f) => { o.c = lin('#c8c8d0'); if (f === 'y' && (Math.hypot(u - 1.2, z - 1.3) < 0.9 || Math.hypot(u - 3.8, z - 1.3) < 0.9)) o.c = lin('#2a2a30'); o.sp = 0.8; }, o => { o.c = lin('#a8a8b0'); }); m.rod([9.5, 8, 2.6], [13.5, 8, 2.6], 0.15, o => { o.c = C.eisen2; }); } });
def('hp_skern', 3, 3, 56, (m, v) => { const k = v & 7, an = (v >> 3) & 1, sn = (v >> 4) & 1, c = 24;
  if (k === 0) { m.rod([c, c, 0], [c, c, 26], 0.55, o => { o.c = C.weiss; }); m.ell(c, c, 26.5, 2.2, 2.2, 1.2, (o, t, p, X, Y, Z) => { o.c = hash(X * 3 | 0, Z * 3 | 0, 271) > 0.4 ? lin('#4a9a3a') : lin('#e870a8'); });
    const B = BAND4[4]; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; for (let t = 0; t <= 1; t += 0.02) { const r = t * 9, z = 25 - t * 23, aa = a + t * 0.6; pk(m, c + Math.cos(aa) * r, c + Math.sin(aa) * r, z, Math.cos(aa), Math.sin(aa), 0.3, B[i % B.length], o => { o.noH = true; o.fine = true; o.bias = 0.6; }); } }
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; m.cyl(c + Math.cos(a) * 11, c + Math.sin(a) * 11, 1.2, 0, 1.4, o => { o.c = lin('#9aa4ac'); }, o => { o.c = lin('#3a6a2a'); }); kugel(m, c + Math.cos(a) * 11, c + Math.sin(a) * 11, 2.2, 1, o => { o.c = [C.rot, lin('#f0d040'), lin('#e870a8'), C.weiss][i % 4]; }); } }
  else if (k === 1) { for (const y of [16, 30]) { m.box(6, y - 2.4, 2.6, 42, y + 2.4, 3, o => { o.c = C.holzH; }, (o, u, w) => { o.c = (Math.floor(u / 1.4) + Math.floor(w / 1.4)) % 2 ? lin('#2c4c9c') : C.weiss; if (sn && hash(u | 0, w | 0, 272) > 0.5) o.c = C.schnee; }); for (const x of [7, 24, 41]) for (const dy of [-2, 2]) m.rod([x, y + dy, 0], [x, y + dy, 2.6], 0.28, o => { o.c = C.holzD; }); for (let i = 0; i < 8; i++) m.cyl(9 + i * 4.4, y + (i % 2 ? 1 : -1), 0.5, 3, 4, o => { o.c = lin('#e0a828'); }, o => { o.c = C.weiss; }); }
    m.box(21, 38, 0, 27, 42, 5.6, (o, u, z) => brett(o, u, z, 273, 1.2), o => { o.c = C.holzH; }); for (let X = 21.4; X <= 26.6; X += 0.4) for (let Z = 2; Z <= 4.6; Z += 0.4) pk(m, X, 42.1, Z, 0, 1, 0, Math.hypot(X - 24, Z - 3.3) < 0.9 ? C.gold : NEB, o => { o.bias = 0.8; });
    m.rod([4, 6, 0], [4, 6, 18], 0.3, o => { o.c = C.weiss; }); m.rod([44, 6, 0], [44, 6, 18], 0.3, o => { o.c = C.weiss; }); wimpelKette(m, 4, 44, 6, 17.4, an, 5); }
  else if (k === 2) { m.box(6, 6, 0, 42, 30, 3, (o, u, z) => { o.c = z > 2.4 ? C.holzS : mulc(SW, 1.3); }, (o, u, w) => { o.c = mulc(C.holz, 0.85 + (Math.floor(u / 2) % 2) * 0.1); if (u < 1 || w < 1 || u > 35 || w > 23) o.c = C.holzS; });
    for (const x of [8, 40]) { for (const [dx, dy] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) m.rod([x + dx, 8 + dy, 3], [x + dx, 8 + dy, 30], 0.2, o => { o.c = lin('#b8bcc4'); o.sp = 0.8; }); } m.rod([8, 8, 30], [40, 8, 30], 0.3, o => { o.c = lin('#b8bcc4'); o.sp = 0.8; });
    const SP = [PNK, TRK, GEL, PNK, TRK]; for (let i = 0; i < 5; i++) { const x = 12 + i * 6; m.cyl(x, 9, 1, 27.4, 29.6, o => { o.c = C.schw; }); kugel(m, x, 10, 27.6, 0.85, o => { o.c = an ? mixc(SP[i], [1, 1, 1], 0.4) : mulc(SP[i], 0.5); o.e = an ? E(SP[i], 2.4) : null; o.bias = 1; }); if (an) m.light(x, 18, 4, 30, SP[i], 0.5, 'lamp'); }
    boxTurm(m, 3, 26, 12, an); boxTurm(m, 45, 26, 12, an);
    for (let X = 12; X <= 36; X += 0.4) for (let Z = 18; Z <= 26; Z += 0.4) { const e = X < 12.6 || X > 35.4 || Z < 18.6 || Z > 25.4; pk(m, X, 7.2, Z, 0, 1, 0, e ? SW : (Z > 22 ? PNK : Z > 20 ? GEL : TRK), o => { o.bias = 0.6; if (an && !e) o.e = E(o.c, 0.4); }); }   // Banner MIDSUMMER ROCK (Farbstreifen)
    for (const x of [14, 22, 30]) { m.rod([x, 20, 3], [x, 20, 8], 0.15, o => { o.c = C.eisen; }); kugel(m, x, 20, 8.4, 0.5, o => { o.c = lin('#3a3a40'); }); } }
  else if (k === 3) { m.box(10, 14, 2, 38, 34, 6, (o, u, z) => { o.c = Math.floor(u / 2.4) % 2 ? lin('#c8302c') : lin('#f0d040'); }, o => { o.c = lin('#2c6ac0'); }); for (const x of [13, 35]) for (const y of [14, 34]) m.cyl(x, y, 2, 0, 2, o => { o.c = C.schw; }, o => { o.c = C.holzH; });
    m.ell(24, 24, 12, 6, 5, 6, (o, t, p, X, Y, Z) => { o.c = Z > 15 ? lin('#fbf6ec') : lin('#7a3a8a'); }); for (const dx of [-2, 2]) m.ell(24 + dx, 28.6, 13, 1.4, 0.4, 0.9, o => { o.c = C.schw; }); m.cone(24, 24, 3.4, 0.2, 17.6, 6, o => { o.c = lin('#f0d040'); });
    for (let i = 0; i < 60; i++) pk(m, 6 + hash(i, 1, 274) * 36, 6 + hash(i, 2, 275) * 36, 0.1 + hash(i, 3, 276) * (an ? 14 : 0.2), 0, 0, 1, [C.rot, lin('#f0d040'), lin('#3fae5a'), lin('#4a7ae8'), lin('#e870a8')][i % 5], o => { o.noH = true; o.fine = true; o.bias = 0.9; }); if (sn) m.top(10, 14, 38, 34, 6.1, (o, u, w) => { o.c = hash(u | 0, w | 0, 277) > 0.6 ? C.schnee : lin('#2c6ac0'); }); }
  else if (k === 4) { for (let i = 0; i < 6; i++) { const x = 10 + (i % 3) * 14, y = 12 + ((i / 3) | 0) * 18, c1 = [lin('#7a3a8a'), lin('#2c6ac0'), lin('#c8302c'), lin('#3fae5a'), lin('#e8a020'), lin('#3fd8d0')][i];
      m.box(x - 5, y - 4, 0, x + 5, y + 4, 0.3, o => { o.c = c1; }, (o, u, w) => { o.c = (Math.floor(u / 2) + Math.floor(w / 2)) % 2 ? c1 : C.weiss; }); for (let j = 0; j < 3; j++) m.box(x - 4 + j * 3, y - 2, 0.3, x - 2 + j * 3, y + 1, 1.6 + j * 0.4, o => { o.c = [C.holz, lin('#5a7a8a'), C.rot][j]; }, o => { o.c = [C.holzH, lin('#8aa0aa'), C.weiss][j]; }); } }
  else if (k === 5) { m.box(4, 4, 0, 44, 44, 0.4, o => { o.c = SW; }, (o, u, w) => { o.c = (Math.floor(u / 4) + Math.floor(w / 4)) % 2 ? lin('#2a2230') : lin('#3a2a48'); if (an) o.e = E((Math.floor(u / 4) + Math.floor(w / 4)) % 3 ? PNK : TRK, 0.18); });
    for (const [a, b] of [[[4, 4], [44, 4]], [[44, 4], [44, 44]], [[4, 44], [44, 44]], [[4, 4], [4, 44]]]) for (let t = 0; t <= 1; t += 0.01) pk(m, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.8, 0, 0, 1, Math.floor(t * 10) % 2 ? PNK : TRK, o => { o.e = an ? E(o.c, 1.6) : E(o.c, 0.3); o.noH = true; o.bias = 1; });
    m.rod([24, 24, 0.4], [24, 24, 22], 0.2, o => { o.c = C.eisen; }); kugel(m, 24, 24, 20, 2, (o, nx, ny, nz) => { o.c = lin('#d8dce4'); o.sp = 1; o.sh = 80; if (an) o.e = E(lin('#ffffff'), 0.5); }); if (an) { m.light(24, 24, 18, 50, PNK, 0.5, 'lamp'); m.light(14, 30, 4, 30, TRK, 0.5, 'lamp'); }
    m.box(30, 32, 0.4, 38, 38, 0.7, o => { o.c = lin('#a8784a'); }, o => { o.c = lin('#c89a64'); }); boxTurm(m, 8, 38, 6, an); }
  else if (k === 6) { for (const x of [8, 40]) m.rod([x, 8, 0], [x, 8, 26], 0.4, o => { o.c = lin('#5a5a60'); }); m.rod([8, 8, 26], [40, 8, 26], 0.35, o => { o.c = lin('#5a5a60'); });
    m.wallY(8.4, 9, 39, 8, 25, (o, u, z) => { o.c = an ? lin('#dfe8ee') : lin('#f0f0ec'); if (an) { o.e = E((z > 14 ? lin('#8ab8e8') : lin('#e8a060')), 0.7); } if (u < 0.6 || u > 29.4 || z < 0.6 || z > 16.4) o.c = SW; });
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const x = 10 + i * 6.5, y = 22 + r * 6; m.box(x - 2.4, y - 2, 0, x + 2.4, y + 2, 0.25, o => { o.c = [lin('#c8302c'), lin('#2c6ac0'), lin('#3fae5a'), lin('#e8a020'), lin('#7a3a8a')][(i + r) % 5]; }, (o, u, w) => { o.c = (Math.floor(u) + Math.floor(w)) % 2 ? [lin('#c8302c'), lin('#2c6ac0'), lin('#3fae5a'), lin('#e8a020'), lin('#7a3a8a')][(i + r) % 5] : C.weiss; }); }
    m.box(18, 40, 0, 30, 46, 6, (o, u, z) => { o.c = z > 2.6 ? lin('#e8e2d8') : lin('#3a5a8a'); }, o => { o.c = lin('#e8e2d8'); }); m.box(22, 41, 6, 26, 44, 8.6, o => { o.c = C.schw; }, o => { o.c = C.schw; }); for (const dx of [-0.8, 0.8]) m.cyl(24 + dx * 1.5, 42.5, 1.2, 8.6, 9.2, o => { o.c = C.schw; }); if (an) m.light(24, 40, 8, 26, lin('#fff6d8'), 0.6, 'lamp'); }
  else { const CL = [lin('#b8282a'), lin('#2c5aa8'), lin('#e8dcc0'), lin('#3a7a4a'), lin('#e8a020')]; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3; oldtimer(m, c + Math.cos(a) * 14, c + Math.sin(a) * 14, CL[i], i % 2 === 0, 1.5); }
    m.box(c - 2.4, c - 1.6, 0, c + 2.4, c + 1.6, 2.4, o => { o.c = C.holz; }, o => { o.c = C.weiss; }); m.cyl(c, c, 0.6, 2.4, 3.6, o => { o.c = C.gold; o.sp = 0.9; }); m.cyl(c, c, 1.1, 3.6, 5, o => { o.c = C.gold; o.sp = 0.9; }, o => { o.c = C.gold; });
    for (const [x, y] of [[6, 6], [42, 6]]) { m.rod([x, y, 0], [x, y, 12], 0.25, o => { o.c = C.weiss; }); for (let u = 0; u <= 3; u += 0.3) for (let z = 0; z <= 2; z += 0.3) pk(m, x + u, y, 11.6 - z, 0, 1, 0.1, (Math.floor(u * 1.4) + Math.floor(z * 1.4)) % 2 ? C.schw : C.weiss, o => { o.noH = true; o.fine = true; }); } } });
window.PLATZART = { ids: ['hp_bude', 'hp_feuerkorb', 'hp_krippe', 'hp_chor', 'hp_fahnenmast', 'hp_uhr', 'hp_buehne', 'hp_fahnen', 'hp_pavillon', 'hp_hdeko', 'hp_hkern', 'hp_kind', 'hp_kuerbislicht', 'hp_gestalt', 'hp_sdeko', 'hp_pdeko', 'hp_skern'] };
})();
