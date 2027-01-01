// Fogwick 1985 – ART-SPORT (22.12.2026): Grafik für die Flächen-Familie „Sportgelände“ (Rasen: Fußball, Football, Baseball · Eis: Natureisplatz bis Eishalle
// „Frostlight Arena“), dazu Ränge-Füllbilder, Mannschaftsbus, Spieler-Figuren, Plakate, Wandbilder und das Kegel-Liga-Detail.
// Stil und Technik wie flaechen-art.js / art-neu.js: 3D-Punktwolke → Iso-Pixel über das Bau-Werkzeug window.WART.K2. Jedes Modell wird in allen 4 Drehungen
// wirklich gedreht gebaut (nichts gespiegelt), normal (1 Bildpunkt je Einheit) und HD (WART.modelK(id, v, rot, 2)) aus demselben Code.
// Maßstab: Kachel 16 Einheiten, Figur ≈ 12 Einheiten hoch. Alle Schilder englisch und auf beiden Seiten lesbar. Keine echten Marken, keine System-Emojis.
//
// Modelle (WART.model(id, v, rot)); v baut man mit SPART.v.<name>({...}):
//   sp_trib  Tribünen-Segment 1×1, schaut nach +Y   · sp_ecke Eck-Segment 1×1 (Außenecke bei −X/−Y)   · sp_volk = Segment + Zuschauer (nur für die Füllbilder)
//   sp_tor Tore (Stangen, Netz klein/groß, Football-Gabel, Hockey, Stiefel-Tor) · sp_fahne Eckfahne · sp_bank Trainerbank/Unterstand
//   sp_heim Vereinsheim 2×1 · sp_kiosk · sp_kasse Kassenhaus mit Tor · sp_tafel Anzeigetafel (Ziffern aus Daten) · sp_flut Flutlichtmast · sp_fang Fangzaun (Baseball)
//   sp_bande Bande (Gerade/Ecke, Holz/Kunststoff, Plexiglas) · sp_tonne Feuertonne · sp_huette Wärmehütte 2×1 · sp_kaelte Kältehaus · sp_frosty Eismaschine
//   sp_dach Hallendach-Kachel der Frostlight Arena (Haut oder nur Binder, Wände, Giebel) · sp_bus Mannschaftsbus · sp_plakat · sp_wand Wandbild (8 Motive) · sp_kegel
// Schnittstelle window.SPART: siehe Ende der Datei und EINBAU.md.
(function (root) {
'use strict';
const WA = root.WART, K2 = WA && WA.K2; if (!K2) { if (root.console) console.warn('art-sport: WART.K2 fehlt'); return; }
const { def: def0, P, C, E, lin, mulc, mixc, hash, fbm, planks } = K2;
const TAU = Math.PI * 2, ROT = [0, 3, 2, 1], cl = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------- Farben ----------
const SNOW = lin('#eef2f6'), SNOWD = lin('#cfdbe6'), IRON = lin('#2e3238'), IRON2 = lin('#565c66'), ALU = lin('#b9c2c8'), ALUD = lin('#8a949c'), WHITE = lin('#f4f1e8'), CREAM = lin('#efe3c4'), BLACK = lin('#17181c'),
  HOLZ = lin('#a47a4c'), HOLZD = lin('#6e5234'), HOLZH = lin('#c79d66'), BETON = lin('#b4b0a4'), BETOND = lin('#8a867c'), KIES = lin('#b3a88e'), ERDE = lin('#7a5a3c'), LEHM = lin('#b9784a'), LEHM2 = lin('#a5673c'),
  RASEN1 = lin('#4c9a36'), RASEN2 = lin('#5cae40'), WIESE = lin('#5a9a3a'), EIS1 = lin('#dcedf6'), EIS2 = lin('#b6d6ea'), EISL = lin('#f6fbff'), ROTF = lin('#c8342c'), BLAU = lin('#2c5cb0'),
  GLAS = lin('#27475c'), GLASL = lin('#7fb0c8'), WARM = lin('#ffb866'), KALT = lin('#cfeaff'), AMBER = lin('#ffb020'), GOLD = lin('#e0b448'), TYRE = lin('#202227'), CHROME = lin('#d2d9df');
// 16 Vereins-/Trikotfarben (Index 0–15) – Namen wie im Talente-Katalog; [Hauptfarbe, Zweitfarbe]
const VF = [['weinrot', '#8e2430', '#f2efe6'], ['eisblau', '#5fb4d8', '#f4f8fb'], ['senfgelb', '#d8a430', '#22305a'], ['creme_rot', '#efe3c4', '#b8322a'], ['tuerkis', '#2f9a9a', '#f2efe6'], ['neongelb', '#e8e83a', '#1e1c22'],
  ['flussgruen', '#3f8a5a', '#f2efe6'], ['rostrot', '#a8502c', '#1e1c22'], ['tannengruen', '#234e34', '#e0b448'], ['navy', '#22305a', '#d8a430'], ['weiss', '#f2efe6', '#1e1c22'], ['schwarz', '#22222a', '#f2efe6'],
  ['orange', '#e07a2c', '#1e1c22'], ['lila', '#6a3a9a', '#f2efe6'], ['himmel', '#7ab4dc', '#22305a'], ['rot', '#c8302c', '#f2efe6']].map(q => ({ n: q[0], h: q[1], h2: q[2], c: lin(q[1]), c2: lin(q[2]) }));
// 16 Lieblingsfarben für die Ränge (Namen = people-art-Farben)
const LF = [['rot', '#c8302c'], ['blau', '#2c58b0'], ['gruen', '#2e8a44'], ['gelb', '#f0c82c'], ['orange', '#e07a2c'], ['pink', '#e0509a'], ['lila', '#7a4ab0'], ['tuerkis', '#32a8a0'], ['weiss', '#f2efe6'], ['schwarz', '#2a2830'],
  ['braun', '#7a4e2c'], ['himmel', '#7ab4dc'], ['senf', '#d8a430'], ['rosa', '#e9a8b6'], ['mint', '#8fd0b0'], ['grau', '#8a8c92']].map(q => ({ n: q[0], h: q[1], c: lin(q[1]) }));
const hexRGB = h => { const n = parseInt(String(h).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
function nah(list, f) { if (typeof f === 'number') return ((f | 0) % list.length + list.length) % list.length; if (!f) return 0; const s = String(f); let i = list.findIndex(q => q.n === s); if (i >= 0) return i; if (s[0] !== '#') return 0;
  const a = hexRGB(s); let best = 0, bd = 1e9; list.forEach((q, k) => { const b = hexRGB(q.h), d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; if (d < bd) { bd = d; best = k; } }); return best; }
// Stile: 0 Fußball (Holz-Stehränge) · 1 Football (Stahlrohr + Pressebox) · 2 Baseball (Holztribüne + Fangzaun) · 3 Eis
const STIL = { fussball: 0, football: 1, baseball: 2, eishockey: 3, eis: 3, stehraenge_holz: 0, stahlrohr_pressebox: 1, holztribuene_fangzaun: 2 };
const VEREIN = [{ name: 'ROVERS', zeilen: ['ROVERS'], f: 0, kurz: 'FR' }, { name: 'FOGHORNS', zeilen: ['FOGHORNS'], f: 9, kurz: 'FH' }, { name: 'LAMPLIGHTERS', zeilen: ['LAMP', 'LIGHTERS'], f: 8, kurz: 'FL' }, { name: 'FROSTLIGHTS', zeilen: ['FROST', 'LIGHTS'], f: 1, kurz: 'FF' }];
const stilOf = s => typeof s === 'number' ? s & 3 : (STIL[s] == null ? 0 : STIL[s]);

// ---------- Modell-Rahmen: kein Rückwand-Füller (alle Seiten werden selbst gebaut), Schnee als Überlagerung beim Bauen ----------
// Schnee: jede nach oben zeigende, nicht leuchtende Fläche wird weiß (m.ns = 1 schaltet das für überdachte Stellen und Leute ab).
function schneeAn(m) { const put0 = m.put; m.put = function (X, Y, Z, nx, ny, nz) { const o = this.o;
    if (!this.ns && !o.e && !o.skip && nz > 0 && Z > 0.45 && nz >= 0.72 * Math.hypot(nx, ny, nz)) { const n = KORN(X * 2, Y * 2, 771); if (n > 0.05) { o.c = mulc(n > 0.8 ? SNOWD : SNOW, 0.95 + n * 0.07); o.sp = 0.28; o.sh = 14; o.dn = null; o.wet = 0; } }
    return put0.call(this, X, Y, Z, nx, ny, nz); }; }
const IDS = [];
function def(id, top, fn, o) { o = o || {}; IDS.push(id); def0(id, o.fw || 1, o.fh || 1, top, (m, v) => { if (m.rec) return; m.ns = 0; m.sn = 0; m.TX = []; m.pass = 0;
    // 1. Durchgang: nur Schrift und Punktbilder einsammeln (nichts zeichnen). 2. Durchgang: zeichnen – jede Wandfläche trägt ihre Schrift selbst (kein Flimmern zwischen Schild und Schrift).
    const p0 = m.put; m.put = function () {}; m.light = function () {}; fn(m, v); m.put = p0; delete m.light; m.smoke.length = 0; m.steam.length = 0; m.lights.length = 0; m.door = null; m.ex = 0; m.pass = 1;
    if (o.sb && (v & o.sb)) { m.sn = 1; schneeAn(m); } if (m.TX.length) schriftAn(m); fn(m, v); }); }
function schriftAn(m) { const put0 = m.put, TX = m.TX; m.put = function (X, Y, Z, nx, ny, nz) { const o = this.o; if (!o.skip && nz > -0.3 && nz < 0.3) { const f = ny > 0.7 ? 'y' : ny < -0.7 ? 'Y' : nx > 0.7 ? 'x' : nx < -0.7 ? 'X' : '';
      if (f) { const yF = f === 'y' || f === 'Y', fw = f === 'y' || f === 'X', c = yF ? Y : X, a = yF ? X : Y; for (let k = TX.length - 1; k >= 0; k--) { const t = TX[k]; if (t.f !== f || Math.abs(c - t.pl) > 0.5) continue; const u = fw ? a - (t.ac - t.tot / 2) : (t.ac + t.tot / 2) - a; if (u < 0 || u >= t.tot) continue;
          if (t.rows) { const zc = Z - t.z0; if (zc < 0 || zc >= t.H * t.px) continue; const col = t.pal[t.rows[t.H - 1 - Math.floor(zc / t.px)][Math.floor(u / t.px)]]; if (!col) continue; o.c = col; o.e = t.glow ? E(col, t.glow) : null; o.dn = null; break; }
          const ci = Math.floor(u / t.sc), l0 = t.T.ls[ci]; if (l0 < 0) continue; const zc = Z - t.z0 - aufr(this, f, u - l0 * t.sc - t.sc); if (zc < 0 || zc >= 5 * t.sc) continue; const ri = 4 - Math.floor(zc / t.sc);
          if (this.K < 2 && t.sc < 0.9) { if (ri === 0 || ri === 4 || ((ci - l0) & 1)) continue; } else if (t.T.r[ri][ci] !== '#') continue; o.c = t.col; o.txt = 1; o.sp = 0.3; o.e = t.glow ? E(t.col, t.glow) : null; o.dn = null; break; } } }
    return put0.call(this, X, Y, Z, nx, ny, nz); }; }

// ---------- kleine Bau-Helfer ----------
// Kasten mit allen vier Seiten (gedrehte Ansichten zeigen die Rückseiten)
function B(m, x0, y0, z0, x1, y1, z1, side, top) { m.box(x0, y0, z0, x1, y1, z1, side, top || side);
  if (m.K > 2) { m.wand('b', y0, x0, x1, z0, z1, (o, u, v, X, Y, Z) => side(o, u, v, X, Y, Z, 'Y')); m.wand('l', x0, y0, y1, z0, z1, (o, u, v, X, Y, Z) => side(o, u, v, X, Y, Z, 'X')); return; }   // FEIN
  m.ex = (m.ex || 0) + 1;
  for (let X = x0; X <= x1 + 1e-6; X += m.h5) for (let Z = z0; Z <= z1 + 1e-6; Z += m.h5) { const o = m.reset(); side(o, x1 - X, Z - z0, X, y0, Z, 'Y'); m.put(X, y0, Z, 0, -1, 0); }
  for (let Y = y0; Y <= y1 + 1e-6; Y += m.h5) for (let Z = z0; Z <= z1 + 1e-6; Z += m.h5) { const o = m.reset(); side(o, Y - y0, Z - z0, x0, Y, Z, 'X'); m.put(x0, Y, Z, -1, 0, 0); } m.ex--; }
const flat = (c, sp) => o => { o.c = c; if (sp != null) { o.sp = sp; o.sh = 26; } };
const holz = (c, s, hor) => (o, u, v) => { planks(o, u, v, s, hor); o.c = mulc(mixc(o.c, c, 0.78), 1.06); };
const bretter = (c, w, s) => (o, u, v) => { const k = Math.floor(u / w), e = (u - k * w) < 0.34; o.c = mulc(c, e ? 0.72 : 0.92 + hash(k, Math.floor(v / 5), s) * 0.14); o.sp = 0.08; };   // senkrechte Bretter
const latten = (c, w, s) => (o, u, v) => { const k = Math.floor(v / w), e = (v - k * w) < 0.34; o.c = mulc(c, e ? 0.72 : 0.92 + hash(k, Math.floor(u / 5), s) * 0.14); o.sp = 0.08; };    // waagrechte Bretter
const blech = (c, s) => (o, u, v) => { const k = u % 1.5; o.c = mulc(c, k < 0.5 ? 0.76 : 0.96 + hash(Math.floor(u / 1.5), Math.floor(v / 6), s) * 0.08); o.sp = 0.4; o.sh = 24; };
const beton = s => (o, u, v, X, Y, Z) => { o.c = mulc(BETON, 0.88 + KORN((X + Y) * 2, (Z == null ? 0 : Z) * 2 + X, s) * 0.14); o.sp = 0.06; };
const ziegel = (c1, c2, s) => (o, u, v) => { const row = Math.floor(v / 1), st = (row % 2) * 1.1, k = Math.floor((u + st) / 2.2), fu = (u + st) - k * 2.2, fv = v - row; if (fu < 0.3 || fv < 0.22) { o.c = lin('#8a7c6c'); return; } o.c = mulc(hash(k, row, s) > 0.6 ? c2 : c1, 0.9 + hash(k, row, s + 1) * 0.2); };
// Rechteck-Fläche auf einer der vier Seiten: f = 'y' (+Y), 'Y' (−Y), 'x' (+X), 'X' (−X); u läuft in Leserichtung (von links nach rechts für den Betrachter)
function quad(m, f, pl, a0, a1, z0, z1, mat, st) { const yF = f === 'y' || f === 'Y', nx = f === 'x' ? 1 : f === 'X' ? -1 : 0, ny = f === 'y' ? 1 : f === 'Y' ? -1 : 0, fw = f === 'y' || f === 'X'; st = st || 0.5; m.ex = (m.ex || 0) + 1;
  for (let a = a0; a <= a1 + 1e-6; a += st) for (let Z = z0; Z <= z1 + 1e-6; Z += st) { const o = m.reset(); mat(o, fw ? a - a0 : a1 - a, Z - z0, a, Z); if (yF) m.put(a, pl, Z, nx, ny, 0); else m.put(pl, a, Z, nx, ny, 0); } m.ex--; }
// Fenster (leuchtet, wenn lit > 0) mit Rahmen und Sprosse
function fenster(m, f, pl, a0, z0, w, h, lit, fr) { quad(m, f, pl, a0, a0 + w, z0, z0 + h, (o, u, v) => { o.bias = 0.3; const e = u < 0.5 || u > w - 0.5 || v < 0.5 || v > h - 0.5 || Math.abs(u - w / 2) < 0.26; if (e) { o.c = fr || WHITE; return; } o.c = v > h / 2 ? GLASL : GLAS; o.sp = 0.8; o.sh = 40; if (lit) o.e = E(WARM, lit * (0.75 + 0.25 * (v / h))); }); }
function tuer(m, f, pl, a0, w, h, col, lit) { quad(m, f, pl, a0, a0 + w, 0, h, (o, u, v) => { o.bias = 0.3; const e = u < 0.5 || u > w - 0.5 || v > h - 0.5; if (e) { o.c = WHITE; return; } if (v > h * 0.55 && u > 1 && u < w - 1) { o.c = GLAS; o.sp = 0.8; if (lit) o.e = E(WARM, lit); return; } o.c = mulc(col, 0.85 + (Math.floor(u * 1.2) % 2) * 0.12); if (Math.abs(u - (w - 1.1)) < 0.3 && Math.abs(v - h * 0.45) < 0.3) { o.c = GOLD; o.sp = 0.9; } }); }
// Pultdach / schräge Fläche: Höhe läuft von zA bei y0 nach zB bei y1; mit Unterseite (für Ansichten von hinten)
function schraeg(m, x0, y0, x1, y1, zA, zB, mat, unten) { const sl = (zB - zA) / (y1 - y0), st = 0.4 / Math.hypot(1, sl);
  for (let t = 0; t <= 1 + 1e-6; t += st / (y1 - y0)) for (let X = x0; X <= x1 + 1e-6; X += (m.K > 2 ? 0.2 : 0.4)) { const Y = y0 + (y1 - y0) * t, Z = zA + (zB - zA) * t, o = m.reset(); mat(o, X - x0, t * (y1 - y0), X, Y, Z); m.put(X, Y, Z, 0, -sl, 1); }
  if (unten) { const ns = m.ns; m.ns = 1; for (const Y of [y0, y1]) for (let X = x0; X <= x1 + 1e-6; X += m.h5) for (let d = 0; d <= 0.5; d += m.h5) { const o = m.reset(); o.c = unten; o.noH = true; m.put(X, Y, (Y === y0 ? zA : zB) - d, 0, Y === y0 ? -1 : 1, 0); }
    for (const X of [x0, x1]) for (let t = 0; t <= 1 + 1e-6; t += 0.03) for (let d = 0; d <= 0.5; d += m.h5) { const o = m.reset(); o.c = unten; o.noH = true; m.put(X, y0 + (y1 - y0) * t, zA + (zB - zA) * t - d, X === x0 ? -1 : 1, 0, 0); } m.ns = ns; } }
// Maschendraht/Netz: lockeres Punktgitter (durchsichtig), f wie bei quad
function netz(m, f, pl, a0, a1, z0, z1, col, w) { w = w || 1; quad(m, f, pl, a0, a1, z0, z1, (o, u, v) => { const du = (u / w) % 1, dv = (v / w) % 1; if (du >= 0.5 && dv >= 0.5) { o.skip = true; return; } if (m.K < 2) { const a2 = Math.round(u * 2), b2 = Math.round(v * 2); if ((a2 & 1) || (b2 & 1) || (((a2 + b2) >> 1) & 1)) { o.skip = true; return; } } o.c = col; o.txt = 2; /* 57-KANTE: Netz bleibt durchsichtig */ o.sp = 0.3; o.noH = true; o.fine = true; }); }
function rohr(m, a, b, r, c, sp) { m.tube(a, b, r, o => { o.c = c; o.sp = sp == null ? 0.35 : sp; o.sh = 26; }); }
function kugel(m, x, y, z, r, mat) { m.ell(x, y, z, r, r, r, mat); }
function lampe(m, x, y, z, r, col, an, k) { m.ell(x, y, z, r, r, r, o => { o.c = WHITE; o.sp = 0.6; o.e = E(col, an ? (k || 2.4) : 0.25); o.noH = true; }); }

// ---------- 3×5-Schrift, aufrecht je Buchstabe, auf allen vier Seiten richtig herum ----------
const GLY = { A: '####.#####.##.#', B: '##.#.###.#.###.', C: '####..#..#..###', D: '##.#.##.##.###.', E: '####..##.#..###', F: '####..##.#..#..', G: '####..#.##.####', H: '#.##.#####.##.#', J: '..#..#..##.####', K: '#.##.###.#.##.#',
  L: '#..#..#..#..###', M: '#.########.##.#', N: '##.#.##.##.##.#', O: '####.##.##.####', P: '####.#####..#..', Q: '####.##.####..#', R: '##.#.###.#.##.#', S: '####..###..####', T: '###.#..#..#..#.', U: '#.##.##.##.####',
  V: '#.##.##.##.#.#.', W: '#.##.########.#', X: '#.##.#.#.#.##.#', Y: '#.##.#.#..#..#.', Z: '###..#.#.#..###', 0: '####.##.##.####', 1: '.#.##..#..#.###', 2: '###..#####..###', 3: '###..####..####', 4: '#.##.####..#..#',
  5: '####..###..####', 6: '####..####.####', 7: '###..#..#..#..#', 8: '####.#####.####', 9: '####.####..####', '-': '......###......', '+': '....#.###.#....' };
const SCHMAL = { I: '#####', ':': '.#.#.', '.': '....#', "'": '##...', '!': '###.#' };
const TXC = {};
function zeilen(str) { if (TXC[str]) return TXC[str]; const r = ['', '', '', '', ''], ls = []; for (const ch of String(str)) { let g; if (SCHMAL[ch]) g = [...SCHMAL[ch]]; else if (ch === ' ') g = ['..', '..', '..', '..', '..']; else { const s = GLY[ch] || GLY['-']; g = [0, 1, 2, 3, 4].map(i => s.substr(i * 3, 3)); }
    if (r[0]) { for (let i = 0; i < 5; i++) r[i] += '.'; ls.push(-1); } const st = r[0].length; for (let i = 0; i < 5; i++) r[i] += g[i]; for (let k = 0; k < g[0].length; k++) ls.push(st); } return TXC[str] = { r, ls, W: r[0].length }; }
const breite = (str, sc) => zeilen(str).W * (sc || 1);
// txt: Schrift auf Seite f in Ebene pl, Mitte ac, Unterkante z0. sc = Punktgröße in Einheiten (1 = 1 Bildpunkt normal; 0,5 = feine Schrift, nur in HD lesbar –
// im normalen Bild wird daraus eine angedeutete Punktzeile). glow = Leuchtstärke.
function txt(m, f, pl, ac, z0, str, sc, col, glow) { if (m.pass) return; const T = zeilen(str); sc = sc || 1; m.TX.push({ f, pl, ac, z0, T, sc, col, glow: glow || 0, tot: T.W * sc }); }
// Buchstaben stehen aufrecht: Der Bildschirm-Versatz der Wand (½ Punkt je Einheit) wird je Buchstabe ausgeglichen
function aufr(m, f, du) { const s = ('yxYX'.indexOf(f) + ROT[(m.rot | 0) & 3]) & 3; return s === 0 ? du / 2 : s === 1 ? -du / 2 : 0; }
// Schild-Brett mit Rand auf Seite f; lines von oben nach unten; liefert Höhe
function brett(m, f, pl, ac, z0, lines, o2) { o2 = o2 || {}; const sc = o2.sc || 1, bg = o2.bg || WHITE, fg = o2.fg || BLACK, rim = o2.rim || bg, ws = lines.map(l => breite(l, sc)), w = (o2.w || Math.max(...ws) + 2.5), lh = 5 * sc + 1.2, h = lines.length * lh + 1.6 + (o2.hoch || 0), sk = (f === 'y' || f === 'Y') ? 0.25 : -0.25;
  quad(m, f, pl, ac - w / 2, ac + w / 2, z0, z0 + h, (o, u, v) => { const e = u < 0.5 || u > w - 0.5 || v < 0.5 || v > h - 0.5; o.c = e ? rim : bg; o.bias = 0.35; if (o2.glow && !e) o.e = E(bg, o2.glow * 0.35); });
  lines.forEach((l, i) => { const c = Array.isArray(fg[0]) ? fg[i % fg.length] : fg; txt(m, f, pl, ac, z0 + 1.3 + (lines.length - 1 - i) * lh + (o2.hoch || 0) / 2, l, sc, c, o2.glow || 0); }); return h; }
// frei stehendes Schild, beide Seiten beschriftet; ax 'y': Brett quer zur Y-Achse (Seiten +Y/−Y), 'x': Seiten +X/−X
function schild2(m, ax, pl, ac, z0, lines, o2) { o2 = o2 || {}; const fs = ax === 'y' ? ['y', 'Y'] : ['x', 'X']; let h = 0; h = brett(m, fs[0], pl + 0.3, ac, z0, lines, o2); brett(m, fs[1], pl - 0.3, ac, z0, lines, o2);
  const w = (o2.w || Math.max(...lines.map(l => breite(l, o2.sc || 1))) + 2.5), rim = o2.rim || o2.bg || WHITE; if (ax === 'y') m.top(ac - w / 2, pl - 0.3, ac + w / 2, pl + 0.3, z0 + h, flat(rim)); else m.top(pl - 0.3, ac - w / 2, pl + 0.3, ac + w / 2, z0 + h, flat(rim)); return { w, h }; }
// Punktbild (Zeilen aus Zeichen, Palette pal) auf Seite f, Mitte ac; px = Punktgröße
function bild(m, f, pl, ac, z0, rows, pal, px, glow) { if (m.pass || !rows.length) return; px = px || 1; m.TX.push({ f, pl, ac, z0, rows, pal, px, H: rows.length, glow: glow || 0, tot: rows[0].length * px }); }
// ---------- Zuschauer (für Füllbilder) und Statisten ----------
const HAUT = [lin('#f0c8a0'), lin('#e2b088'), lin('#c89468'), lin('#9a6644')], HAAR = [lin('#4a3020'), lin('#d8b060'), lin('#28201c'), lin('#a84a20'), lin('#9a9aa2'), lin('#6a4424')], HOSE = [lin('#3e5a84'), lin('#4a4c54'), lin('#6a5a44'), lin('#2a3048')];
// Mensch bei (x, y), Füße auf Höhe z, Blick in Richtung (fx, fy). q: { sitz, hemd, haut, haar, hut, arme (1 = oben), bob, schal, fahne, hose }
function mensch(m0, x, y, z, fx, fy, q) { const ns = m0.ns; m0.ns = 1; const m = window.WART && WART.PARK && WART.figPx < 9.5 ? WART.PARK.gross(m0, x, y, 0.72, z) : m0;   /* 74-MASS: Zuschauer im Figuren-Maß */ const px = -fy, py = fx, bob = q.bob || 0, zt = z + (q.sitz ? 3.2 : 6.6) + bob, hemd = q.hemd, haut = q.haut, hose = q.hose || HOSE[0];
  if (q.sitz) { for (const s of [-0.6, 0.6]) m.ell(x + px * s + fx * 1.0, y + py * s + fy * 1.0, z + 1.5, 0.62, 0.62, 1.5, o => { o.c = hose; o.noH = true; }); }
  else for (const s of [-0.62, 0.62]) m.tube([x + px * s, y + py * s, z], [x + px * s, y + py * s, z + 4.6 + bob], 0.6, o => { o.c = hose; o.noH = true; });
  m.ell(x, y, zt, 1.3 + Math.abs(px) * 0.1, 1.3 + Math.abs(py) * 0.1, 2.1, (o, t, p, X, Y, Z) => { o.c = q.streif && (Math.floor(Z * 1.1) & 1) ? q.streif : hemd; o.sp = 0.08; o.noH = true; });
  const hz = zt + 3.0, hx = x + fx * 0.2, hy = y + fy * 0.2; m.ell(hx, hy, hz, 1.08, 1.08, 1.18, (o, t, p, X, Y, Z) => { const vorn = (X - hx) * fx + (Y - hy) * fy; o.noH = true; if (q.hut && Z > hz + 0.25) { o.c = q.hut; return; } if (Z > hz + 0.62 || vorn < -0.2) { o.c = q.haar; return; } o.c = haut; o.sp = 0.14; });
  if (q.hut) m.ell(hx + fx * 0.9, hy + fy * 0.9, hz + 0.3, 0.55, 0.55, 0.2, o => { o.c = mulc(q.hut, 0.8); o.noH = true; });
  const sh = zt + 1.3; for (const s of [-1, 1]) { const ax = x + px * 1.35 * s, ay = y + py * 1.35 * s; if (q.arme) { const bx = x + px * 2.1 * s, by = y + py * 2.1 * s; m.tube([ax, ay, sh], [bx, by, sh + 2.0], 0.42, o => { o.c = hemd; o.noH = true; }); m.tube([bx, by, sh + 2.0], [bx, by, sh + 3.9], 0.38, o => { o.c = haut; o.noH = true; }); }
    else { m.tube([ax, ay, sh], [ax + fx * 0.5, ay + fy * 0.5, sh - 2.4], 0.42, o => { o.c = hemd; o.noH = true; }); m.ell(ax + fx * 0.6, ay + fy * 0.6, sh - 2.7, 0.4, 0.4, 0.4, o => { o.c = haut; o.noH = true; }); } }
  if (q.schal && q.arme) { const a = [x - px * 2.3, y - py * 2.3, sh + 4.1], b = [x + px * 2.3, y + py * 2.3, sh + 4.1]; for (const dz of [0, 0.5, 1]) m.tube([a[0], a[1], a[2] + dz], [b[0], b[1], b[2] + dz], 0.3, (o, t, k) => { o.c = (Math.floor(k * 6) & 1) ? q.schal[1] : q.schal[0]; o.noH = true; }); }
  if (q.fahne) { const bx = x + px * 2.1, by = y + py * 2.1; m.tube([bx, by, sh + 2], [bx, by, sh + 10.5], 0.22, o => { o.c = HOLZH; o.noH = true; });
    for (let u = 0; u <= 4.4; u += (m.K > 2 ? 0.2 : 0.4)) for (let v = 0; v <= 2.8; v += (m.K > 2 ? 0.2 : 0.4)) { const o = m.reset(); o.c = (v > 1.3) ? q.fahne[0] : q.fahne[1]; o.noH = true; const w = Math.sin(u * 1.4 + (q.ph || 0)) * 0.5; m.put(bx + px * u + fx * w, by + py * u + fy * w, sh + 7.6 + v, fx, fy, 0.2); m.put(bx + px * u + fx * w, by + py * u + fy * w, sh + 7.6 + v, -fx, -fy, 0.2); } }
  m0.ns = ns; }
// Zufalls-Aussehen eines Zuschauers aus (Platz-Nr., Segment-Saat): Hemd zu 45 % Vereinsfarbe, sonst eine der drei Lieblingsfarben oder neutral
function fan(i, s, tf, favs) { const h = hash(i, s, 901), h2 = hash(i, s, 902), h3 = hash(i, s, 903), T = VF[tf]; let hemd, streif = null; if (h < 0.4) { hemd = T.c; if (h < 0.12) streif = T.c2; } else if (h < 0.85) hemd = LF[favs[Math.floor(h2 * 3) % 3]].c; else hemd = [WHITE, lin('#8a8c92'), lin('#3e5a84')][Math.floor(h2 * 3) % 3];
  return { hemd: mulc(hemd, 0.9 + h3 * 0.2), streif, haut: HAUT[Math.floor(h2 * 3.99)], haar: HAAR[Math.floor(h3 * 5.99)], hose: HOSE[Math.floor(h * 97) % 4], hut: h3 > 0.78 ? (h2 > 0.5 ? T.c : LF[Math.floor(h * 16) % 16].c) : null }; }

// =====================================================================================================================
// Tribünen: ein Segment 1×1 je Stil, schaut nach +Y (Spielfeld vorne). 4 Reihen, hinten Rückwand; kurzes Dach nur über den hinteren Reihen,
// damit man die Leute von schräg oben sieht. Die Ecke ist dasselbe Segment, an der Diagonale geschnitten und gespiegelt (Gehrung).
// =====================================================================================================================
const TR = { R: 4, D: 3.1, YF: 14.6, RISE: 2.3, Z0: 1.5 }, trA = k => TR.YF - TR.D * (k + 1), trZ = k => TR.Z0 + TR.RISE * k, SITZT = [0, 1, 1, 1];
const GRUEN = lin('#2f5a3c'), GRUENH = lin('#4a7a52'), NAVY = lin('#22305a'), TEAL = lin('#2f9a9a'), EISB = lin('#5fb4d8');
function standBau(m, q, pass) { const st = q.st, T = VF[q.tf], tc = T.c, t2 = T.c2, A3 = trA(3), Z3 = trZ(3), typ = q.ecke ? 0 : q.typ, dach = q.ecke ? 0 : q.dach, an = q.an, V = VEREIN[st];
  // ---- Stufen und Sitze ----
  for (let k = 0; k < TR.R; k++) { const a = trA(k), z = trZ(k);
    if (st === 0) { B(m, 0, a, 0, 16, a + TR.D, z, latten(HOLZD, 1.15, 5101 + k), (o, u, v) => { planks(o, v, u, 5105, false); o.c = mulc(mixc(o.c, HOLZ, 0.7), 1.05); if (v > TR.D - 0.5) o.c = mulc(o.c, 1.18); });
      if (k === 1 || k === 3) { const yb = a + TR.D - 0.5; for (const x of [3, 13]) rohr(m, [x, yb, z], [x, yb, z + 3.7], 0.32, WHITE); rohr(m, [2, yb, z + 3.7], [14, yb, z + 3.7], 0.34, tc, 0.4); } }
    else if (st === 1) { B(m, 0.2, a + 1.7, z - 0.5, 15.8, a + 3.0, z, flat(ALUD, 0.4), (o, u, v) => { o.c = mulc(ALU, (v % 0.65) < 0.2 ? 0.8 : 1); o.sp = 0.45; o.sh = 30; });
      B(m, 0.2, a + 0.3, z + 1.3, 15.8, a + 1.4, z + 1.8, flat(ALUD, 0.4), (o, u, v) => { o.c = mulc(ALU, (u % 4) < 0.3 ? 0.78 : 1.08); o.sp = 0.5; o.sh = 30; });
      for (const x of [1.2, 8, 14.8]) rohr(m, [x, a + 0.9, 0], [x, a + 0.9, z + 1.3], 0.3, IRON2); }
    else if (st === 2) { B(m, 0, a, 0, 16, a + TR.D, z, bretter(GRUEN, 1.3, 5121 + k), (o, u, v) => { o.c = mulc(lin('#8f9a86'), 0.9 + (Math.floor(v / 1.03) % 2) * 0.1 + hash(Math.floor(u), k, 5122) * 0.06); });
      B(m, 0.6, a + 0.5, z + 1.3, 15.4, a + 1.6, z + 1.8, flat(mulc(GRUENH, 0.85)), (o, u, v) => { o.c = mulc(GRUENH, (v % 0.55) < 0.2 ? 0.8 : 1.05); });
      B(m, 0.6, a + 0.25, z + 2.3, 15.4, a + 0.5, z + 3.7, (o, u, v) => { o.c = (v % 0.75) < 0.22 ? mulc(GRUEN, 0.8) : GRUENH; }, flat(CREAM));
      for (const x of [1, 8, 15]) rohr(m, [x, a + 0.4, z], [x, a + 0.4, z + 3.6], 0.26, GRUEN); }
    else { B(m, 0, a, 0, 16, a + TR.D, z, beton(5131 + k), (o, u, v, X, Y) => { o.c = mulc(BETON, 0.92 + KORN(X * 2, Y * 2, 5132) * 0.12); if (v > TR.D - 0.45) o.c = lin('#e8d44a'); });
      for (let i = 0; i < 6; i++) { const x = 1.75 + i * 2.5, c = ((i + k) % 3 === 0) ? WHITE : (k % 2 ? TEAL : EISB); B(m, x - 0.95, a + 0.55, z + 1.2, x + 0.95, a + 1.7, z + 1.75, flat(mulc(c, 0.8), 0.3), flat(c, 0.4)); B(m, x - 0.95, a + 0.3, z + 1.75, x + 0.95, a + 0.6, z + 3.4, flat(c, 0.4), flat(mulc(c, 1.1), 0.4)); } } }
  // ---- Unterbau Stahlrohr (Football): Schrägen und Kreuze ----
  if (st === 1) { for (const x of [1.2, 8, 14.8]) { rohr(m, [x, trA(0) + 3, trZ(0) - 0.6], [x, A3 + 0.3, Z3 + 1.2], 0.28, IRON2); rohr(m, [x, A3 + 0.9, 0], [x, trA(1) + 0.9, trZ(1) + 1], 0.22, ALUD); }
    for (const [xa, xb] of [[1.2, 8], [8, 14.8]]) { rohr(m, [xa, A3 + 0.9, 0.4], [xb, A3 + 0.9, Z3 + 1], 0.2, ALUD); rohr(m, [xb, A3 + 0.9, 0.4], [xa, A3 + 0.9, Z3 + 1], 0.2, ALUD); }
    for (const x of [1.2, 8, 14.8]) rohr(m, [x, A3 + 0.2, Z3 + 1.3], [x, A3 + 0.2, Z3 + 6.4], 0.28, IRON2); for (const dz of [3.9, 6.4]) rohr(m, [0.2, A3 + 0.2, Z3 + dz], [15.8, A3 + 0.2, Z3 + dz], 0.24, ALU);
    netz(m, 'y', A3 + 0.2, 0.2, 15.8, Z3 + 1.8, Z3 + 6.2, ALUD, 1); netz(m, 'Y', A3 + 0.2, 0.2, 15.8, Z3 + 1.8, Z3 + 6.2, ALUD, 1); }
  // ---- Rückwand ----
  if (st === 0) { const zt = Z3 + 7; B(m, 0, A3 - 1, 0, 16, A3, zt, (o, u, v, X, Y, Z, f) => { bretter(mulc(tc, 0.92), 1.25, 5141)(o, u, v); if (v > zt - 1.1) o.c = WHITE; if (v < 1) o.c = mulc(HOLZD, 0.8); }, flat(WHITE));
    if (typ === 1) { brett(m, 'Y', A3 - 1.05, 8, Z3 + 0.2, V.zeilen, { sc: 0.5, bg: WHITE, fg: tc, rim: tc }); brett(m, 'y', A3 + 0.05, 8, Z3 + 3.4, V.zeilen, { sc: 0.5, bg: WHITE, fg: tc, rim: tc }); } }
  else if (st === 2) { const zt = Z3 + (dach || q.ecke ? 11.6 : 5.4); B(m, 0, A3 - 1, 0, 16, A3, zt, (o, u, v) => { latten(CREAM, 1.1, 5151)(o, u, v); if (v > zt - 1 || v < 1 || u < 0.5 || u > 15.5) o.c = GRUEN; }, flat(GRUEN));
    if (typ === 1) { brett(m, 'Y', A3 - 1.05, 8, 4.5, V.zeilen, { sc: 0.5, bg: GRUEN, fg: CREAM, rim: CREAM }); const LAT = ['..kk..', '.kyyk.', 'kyyyyk', 'kyyyyk', '.kyyk.', '..kk..', '..kk..']; bild(m, 'y', A3 + 0.05, 8, Z3 + 6, LAT, { k: IRON, y: lin('#ffe9a0') }, 0.5, an ? 2.4 : 0.6); } else if (!q.ecke) { fenster(m, 'Y', A3 - 1.05, 5.5, 5, 5, 3.6, an ? 0.5 : 0, GRUEN); } }
  else if (st === 3) { const zt = Z3 + 7.5; B(m, 0, A3 - 1, 0, 16, A3, zt, (o, u, v) => { o.c = mulc(v > zt - 2.4 ? EISB : v > zt - 3.1 ? WHITE : lin('#dfe6ea'), (u % 4) < 0.3 ? 0.82 : 0.98); o.sp = 0.3; o.sh = 22; if (v < 1.2) o.c = BETOND; }, flat(ALU, 0.4));
    if (typ === 1) { brett(m, 'Y', A3 - 1.05, 8, 1.6, V.zeilen, { sc: 0.5, bg: WHITE, fg: lin('#1f6a8a'), rim: EISB }); brett(m, 'y', A3 + 0.05, 8, Z3 + 3.6, ['GO FROST'], { sc: 0.5, bg: NAVY, fg: EISL, rim: EISB, glow: an ? 0.8 : 0 }); } }
  // ---- vorne: Bande / Geländer ----
  if (st === 0) { B(m, 0, 15.2, 0, 16, 15.6, 2.7, (o, u, v, X, Y, Z, f) => { const k = Math.floor(u / 5.34), e = (u - k * 5.34) < 0.4 || v > 2.2 || v < 0.4; o.c = e ? WHITE : (k % 2 ? t2 : tc); if (!e && k % 2 && Math.abs(v - 1.3) < 0.3) o.c = tc; }, flat(WHITE));
    if (typ === 1) txt(m, 'y', 15.62, 8, 0.7, V.kurz, 0.5, WHITE, 0); }
  else if (st === 1) { for (const x of [0.6, 8, 15.4]) rohr(m, [x, 15.3, 0], [x, 15.3, 3.6], 0.28, IRON2); rohr(m, [0.2, 15.3, 3.6], [15.8, 15.3, 3.6], 0.26, ALU);
    for (const f of ['y', 'Y']) quad(m, f, 15.3, 0.4, 15.6, 0.5, 2.9, (o, u, v) => { o.c = v > 2 || v < 0.4 ? t2 : tc; o.bias = 0.2; if (Math.abs(u - 7.6) < 1.6 && Math.abs(v - 1.2) < 0.9 && typ === 1) o.c = t2; }); if (typ === 1) txt(m, 'y', 15.34, 8, 0.6, V.kurz, 0.5, tc, 0); }
  else if (st === 2) { B(m, 0, 15.1, 0, 16, 15.6, 2.9, (o, u, v) => { bretter(GRUEN, 1.2, 5161)(o, u, v); if (v > 2.4) o.c = CREAM; }, flat(CREAM));
    for (const cx of [2.7, 8, 13.3]) quad(m, 'y', 15.62, cx - 2.2, cx + 2.2, 0.3, 2.5, (o, u, v) => { const d = Math.hypot(u - 2.2, 2.2 - v); if (d > 2.2) { o.skip = true; return; } const a = Math.floor(Math.atan2(2.2 - v, u - 2.2) / Math.PI * 5); o.c = d < 0.6 ? NAVY : (a % 2 ? WHITE : lin('#b8322a')); o.bias = 0.4; }); }
  else { B(m, 0, 15.1, 0, 16, 15.5, 1.3, flat(lin('#e8d44a')), flat(WHITE)); for (const x of [0.4, 5.4, 10.6, 15.6]) rohr(m, [x, 15.3, 1.3], [x, 15.3, 5.2], 0.24, TEAL); rohr(m, [0.2, 15.3, 5.2], [15.8, 15.3, 5.2], 0.24, TEAL);
    for (const f of ['y', 'Y']) quad(m, f, 15.3, 0.4, 15.6, 1.4, 5, (o, u, v) => { if (((Math.round(u * 2) + Math.round(v * 2) * 2) % 5) !== 0) { o.skip = true; return; } o.c = KALT; o.sp = 0.9; o.sh = 60; o.noH = true; o.fine = true; }); }
  // ---- Dach (kurz, hoch) und Pressebox ----
  if (dach) { const ns = m.ns; if (st === 0) { const zb = Z3 + 10.8; schraeg(m, -0.3, A3 - 1.6, 16.3, A3 + 6.4, zb, zb + 2, blech(mulc(tc, 0.8), 5171), mulc(tc, 0.45)); m.ns = 1; for (const x of [1, 8, 15]) { rohr(m, [x, A3 - 0.5, Z3 + 7], [x, A3 - 0.5, zb + 0.2], 0.3, WHITE); rohr(m, [x, A3 - 0.5, Z3 + 7.4], [x, A3 + 5.2, zb + 1.5], 0.24, WHITE); }
      for (const x of [4, 12]) lampe(m, x, A3 + 5.6, zb + 1, 0.55, WARM, an, 2.6); if (an) m.light(8, A3 + 6, zb, 34, WARM, 0.8, 'lamp'); m.ns = ns; }
    else if (st === 2) { const zb = Z3 + 12; schraeg(m, -0.5, A3 - 1.8, 16.5, A3 + 7.4, zb, zb + 1.8, (o, u, v) => { const row = Math.floor(v / 1.1), k = Math.floor((u + (row % 2) * 0.8) / 1.6); o.c = mulc(GRUEN, 0.82 + hash(k, row, 5181) * 0.3 + ((v % 1.1) < 0.3 ? -0.18 : 0)); }, mulc(GRUEN, 0.5)); m.ns = 1;
      quad(m, 'y', A3 + 7.45, -0.5, 16.5, zb + 0.5, zb + 1.9, (o, u, v) => { o.c = CREAM; o.bias = 0.3; if (v < 0.4) o.c = (Math.floor(u / 1.4) % 2) ? CREAM : GRUEN; }); for (let x = 1; x <= 15; x += 2) lampe(m, x, A3 + 7.6, zb + 0.2, 0.42, lin('#ffe9a0'), an, 2.8);
      for (const x of [1.2, 14.8]) rohr(m, [x, A3 + 6.6, trZ(1)], [x, A3 + 6.6, zb + 1.5], 0.3, CREAM); if (an) m.light(8, A3 + 8, zb - 1, 40, WARM, 0.9, 'lamp'); m.ns = ns; }
    else if (st === 3) { const zb = Z3 + 11.4; schraeg(m, -0.2, A3 - 1.4, 16.2, A3 + 6.2, zb, zb + 1.2, (o, u, v) => { o.c = mulc(ALU, (u % 4) < 0.3 ? 0.8 : 1); o.sp = 0.5; o.sh = 30; }, mulc(ALUD, 0.6)); m.ns = 1;
      for (const x of [2, 8, 14]) rohr(m, [x, A3 - 0.5, Z3 + 7.5], [x, A3 + 5.4, zb + 0.8], 0.26, TEAL); for (const x of [4.5, 11.5]) for (let d = -1.4; d <= 1.4; d += m.h5) { const o = m.reset(); o.c = lin('#ff7a3a'); o.e = E(lin('#ff7a3a'), an ? 2.6 : 0.5); o.noH = true; m.put(x + d, A3 + 5.2, zb + 0.3, 0, 0.6, -1); m.put(x + d, A3 + 5.2, zb + 0.3, 0, 1, 0.2); }
      if (an) m.light(8, A3 + 6, zb - 1, 32, lin('#ff9a5a'), 0.8, 'lamp'); m.ns = ns; } }
  if (st === 1 && typ === 1) { const y0 = A3 - 1.6, y1 = A3 + 4.4, zb = Z3 + 8.4, zt = zb + 6.6; for (const x of [2.4, 13.6]) for (const y of [y0 + 0.5, y1 - 0.5]) rohr(m, [x, y, 0], [x, y, zb], 0.3, IRON2); rohr(m, [2.4, y0 + 0.5, 1], [13.6, y0 + 0.5, zb - 0.5], 0.2, ALUD); rohr(m, [13.6, y0 + 0.5, 1], [2.4, y0 + 0.5, zb - 0.5], 0.2, ALUD);
    B(m, 1.6, y0, zb, 14.4, y1, zt, (o, u, v, X, Y, Z, f) => { o.c = mulc(WHITE, (v % 1.1) < 0.25 ? 0.82 : 1); if (v < 1) o.c = tc; if (v > 5.6) o.c = tc; }, (o, u, v) => { o.c = mulc(lin('#6a6e76'), 0.9 + hash(Math.floor(u), Math.floor(v), 5191) * 0.15); });
    quad(m, 'y', y1 + 0.05, 2.4, 13.6, zb + 1.8, zb + 4.6, (o, u, v) => { o.bias = 0.3; const e = v < 0.4 || v > 2.4 || (u % 3.73) < 0.4; if (e) { o.c = IRON; return; } o.c = v > 1.4 ? GLASL : GLAS; o.sp = 0.8; if (an) o.e = E(WARM, 1.1); });
    for (const f of ['x', 'X']) fenster(m, f, f === 'x' ? 14.45 : 1.55, y0 + 1.6, zb + 1.8, 2.8, 2.8, an ? 0.9 : 0, IRON); fenster(m, 'Y', y0 - 0.05, 10.4, zb + 1.8, 3, 2.8, an ? 0.6 : 0, IRON);
    txt(m, 'y', y1 + 0.08, 8, zb + 5.1, 'PRESS', 0.5, T.c2, an ? 0.9 : 0); brett(m, 'Y', y0 - 0.05, 5.4, zb + 1.6, ['FOG', 'HORNS'], { sc: 0.5, bg: tc, fg: t2, rim: t2 });
    rohr(m, [12.6, y0 + 1.4, zt], [12.6, y0 + 1.4, zt + 5.6], 0.16, IRON2); for (const x of [4, 7.2]) { m.cone(x, y1 - 1.2, 0.35, 1.25, zt + 0.9, 1.5, o => { o.c = ALU; o.sp = 0.5; }); rohr(m, [x, y1 - 1.2, zt], [x, y1 - 1.2, zt + 1], 0.2, IRON2); }
    for (let x = 2.6; x < 14; x += m.h5) for (const y of [y1 + 0.3]) { const o = m.reset(); o.c = IRON2; o.noH = true; m.put(x, y, zb - 0.1, 0, 1, 0); } if (an) m.light(8, y1 + 2, zb + 3, 30, WARM, 0.7, 'lamp'); }
  // ---- Zuschauer (nur im Füllbild-Modell) ----
  const cr = q.crowd; if (cr && cr.fill > 0) { const sitz = SITZT[st], jub = cr.frame >= 4, s = cr.seed * 31 + pass * 7 + (q.ecke ? 3 : 0); let idx = 0;
    for (let k = TR.R - 1; k >= 0; k--) for (let i = 0; i < 6; i++) { idx = k * 6 + i; if (k === 0 && cr.frei) continue; const x = 1.75 + i * 2.5; if (q.ecke && x < trA(k) + 2.9) continue; if (cr.fill < 8 && hash(idx, s, 911) >= cr.fill / 8 - 0.02) continue;
      const F = fan(idx, s, q.tf, cr.favs), ph = Math.floor(hash(idx, s, 912) * 4), h3 = hash(idx, s, 913); let sz = sitz, bob = 0, arme = 0, dx = 0;
      if (jub) { arme = h3 < 0.88 ? 1 : 0; sz = sitz && h3 > 0.62 ? 1 : 0; bob = ((idx + cr.frame) & 1) ? 1.1 : 0.2; if (h3 < 0.2) F.schal = [VF[q.tf].c, VF[q.tf].c2]; else if (h3 > 0.9 && k >= 2) { F.fahne = [VF[q.tf].c, VF[q.tf].c2]; F.ph = cr.frame * 2; arme = 0; } }
      else { const sx = (ph + cr.frame) & 3; bob = sx === 1 ? 0.5 : 0; arme = sx === 2 && h3 < 0.4 ? 1 : 0; dx = sx === 3 ? 0.35 : 0; if (st === 0 && h3 > 0.93 && k === 3) { F.fahne = [VF[q.tf].c, VF[q.tf].c2]; F.ph = cr.frame * 1.6; } }
      F.sitz = sz; F.bob = bob; F.arme = arme; mensch(m, x + dx, trA(k) + (sitz ? 1.1 : 1.5), trZ(k), 0, 1, F); }
    if (jub) { const ns = m.ns; m.ns = 1; for (let i = 0; i < 46 * cr.fill / 8; i++) { const o = m.reset(), h = hash(i, s + cr.frame, 921); o.c = h < 0.4 ? VF[q.tf].c : h < 0.7 ? VF[q.tf].c2 : GOLD; o.noH = true; o.fine = true; const x = 0.5 + hash(i, s, 922) * 15, y = 2 + hash(i, s, 923) * 12; if (q.ecke && x < y) continue; m.put(x, y, trZ(Math.max(0, Math.floor((TR.YF - y) / TR.D))) + 9 + hash(i, s + cr.frame * 3, 924) * 7, 0.3, 0.3, 1); } m.ns = ns; } } }
function eckBau(m, fn) { const put0 = m.put;
  m.put = function (X, Y, Z, nx, ny, nz) { if (X < Y - 0.26) return; return put0.call(this, X, Y, Z, nx, ny, nz); }; fn(0);
  m.put = function (X, Y, Z, nx, ny, nz) { if (X <= Y + 0.26) return; return put0.call(this, Y, X, Z, ny, nx, nz); }; m.gesp = 1; fn(1); m.gesp = 0; m.put = put0; }
// v sp_trib / sp_ecke: Stil (Bit 0–1) | Art << 2 (0 normal, 1 Mitte mit Schrift / Pressebox) | Dach 16 | Licht 32 | Schnee 64 | Vereinsfarbe << 7 (0–15)
const trQ = v => ({ st: v & 3, typ: (v >> 2) & 3, dach: (v >> 4) & 1, an: (v >> 5) & 1, tf: (v >> 7) & 15 });
def('sp_trib', 56, (m, v) => standBau(m, trQ(v), 0), { sb: 64 });
def('sp_ecke', 56, (m, v) => { const q = trQ(v); q.ecke = 1; eckBau(m, p => standBau(m, q, p)); }, { sb: 64 });
// v sp_volk: Stil | Art << 2 | Dach 16 | Füllbild << 5 (0–8; 15 = leer) | Bewegungsbild << 9 (0–3, 4–5 Jubel) | erste Reihe frei 4096 | Saat << 13 (0–3) | Vereinsfarbe << 15 | 3 Lieblingsfarben << 19, 23, 27 | Ecke: eigenes Modell sp_volke
const voQ = v => ({ st: v & 3, typ: (v >> 2) & 3, dach: (v >> 4) & 1, an: 0, tf: (v >> 15) & 15, crowd: { fill: ((v >> 5) & 15) > 8 ? 0 : (v >> 5) & 15, frame: Math.min(5, (v >> 9) & 7), frei: (v >> 12) & 1, seed: (v >> 13) & 3, favs: [(v >> 19) & 15, (v >> 23) & 15, (v >> 27) & 15] } });
def('sp_volk', 56, (m, v) => standBau(m, voQ(v), 0));
def('sp_volke', 56, (m, v) => { const q = voQ(v); q.ecke = 1; eckBau(m, p => standBau(m, q, p)); });

// =====================================================================================================================
// Rasen-Teile
// =====================================================================================================================
function ballM(o, t, p) { o.c = (Math.floor(t * 1.6) + Math.floor(p * 1.9)) % 2 ? WHITE : BLACK; o.sp = 0.3; }
// ---- Tore: v = Art (0 Stangen, 1 Netz klein, 2 Netz groß, 3 Football-Gabel, 4 Hockey, 5 Stiefel-Tor) | halb versetzt 8 | Schnee 16. Torlinie bei y = 4, Öffnung nach +Y ----
function netzTor(m, cx, w, h, t, col, pf, yL) { const y = yL || 4, x0 = cx - w / 2, x1 = cx + w / 2, yb = y - t, zb = h * 0.55, r = pf;
  for (const x of [x0, x1]) { rohr(m, [x, y, 0], [x, y, h], r, col, 0.4); rohr(m, [x, y, h], [x, yb, zb], r * 0.6, col); rohr(m, [x, yb, zb], [x, yb, 0], r * 0.6, col); rohr(m, [x, yb, 0], [x, y, 0], r * 0.5, col); } rohr(m, [x0, y, h], [x1, y, h], r, col, 0.4); rohr(m, [x0, yb, zb], [x1, yb, zb], r * 0.6, col); rohr(m, [x0, yb, 0.2], [x1, yb, 0.2], r * 0.5, col);
  for (const f of ['y', 'Y']) netz(m, f, yb, x0, x1, 0.3, zb, WHITE, 1); for (const [x, fs] of [[x0, ['x', 'X']], [x1, ['x', 'X']]]) for (const f of fs) netz(m, f, x, yb, y, 0.3, zb, WHITE, 1);
  for (let k = 0; k <= 1 + 1e-6; k += 0.5 / Math.hypot(t, h - zb)) for (let x = x0; x <= x1; x += 0.5) { if (((Math.round(x * 2) + Math.round(k * 12)) % 2) || (m.K < 2 && ((Math.round(x * 2) & 3) || (Math.round(k * 12) & 1)))) continue; const o = m.reset(); o.c = WHITE; o.noH = true; o.fine = true; m.put(x, y - t * k, h + (zb - h) * k, 0, -(h - zb) / t * 0.4, 1); } }
def('sp_tor', 64, (m, v) => { const typ = v & 7, cx = v & 8 ? 16 : 8;
  if (typ === 0) { for (const s of [-1, 1]) { const x = cx + s * 8.5; rohr(m, [x, 4, 0], [x + s * 0.3, 4, 12.4], 0.5, HOLZ, 0.1); m.ell(x, 4, 0.3, 1.1, 1.1, 0.5, flat(ERDE)); } rohr(m, [cx - 9.2, 4, 12.1], [cx + 9.2, 4, 12.5], 0.42, HOLZH, 0.1);
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const o = m.reset(); o.c = CREAM; o.noH = true; m.put(cx + s * 8.6, 4.4, 11.6 + k * 0.3, 0, 1, 0); m.put(cx + s * 8.6 + 0.4, 4, 11.6 + k * 0.3, 1, 0, 0); }
    m.ell(cx + 8.8, 4.3, 7.4, 1.1, 0.8, 1.9, (o, t, p, X, Y, Z) => { o.c = (Math.floor(Z * 1.2) & 1) ? lin('#c8342c') : lin('#e8e0d0'); }); kugel(m, cx - 6.4, 6.4, 1, 1, ballM); }
  else if (typ === 1) netzTor(m, cx, 18, 12.5, 5, WHITE, 0.5);
  else if (typ === 2) netzTor(m, cx, 22, 14, 5.6, WHITE, 0.55);
  else if (typ === 3) { const Y = lin('#f0c82c'); m.cyl(cx, 1.6, 1.5, 0, 6, (o, u, z) => { o.c = (Math.floor(z / 1.5) & 1) ? NAVY : lin('#d8a430'); o.sp = 0.2; }, flat(NAVY)); rohr(m, [cx, 1.6, 6], [cx, 1.6, 9.5], 0.6, Y, 0.5); rohr(m, [cx, 1.6, 9.5], [cx, 4, 12], 0.6, Y, 0.5);
    rohr(m, [cx - 9, 4, 12], [cx + 9, 4, 12], 0.55, Y, 0.5); for (const s of [-1, 1]) { rohr(m, [cx + s * 9, 4, 12], [cx + s * 9, 4, 34], 0.5, Y, 0.5); for (let k = 0; k < 5; k++) { const o = m.reset(); o.c = lin('#e0503a'); o.noH = true; m.put(cx + s * 9 + 0.5 + k * 0.4, 4, 33.5 - k * 0.25, 0, 1, 0.3); m.put(cx + s * 9 + 0.5 + k * 0.4, 4, 33.5 - k * 0.25, 0, -1, 0.3); } } }
  else if (typ === 4) { netzTor(m, cx, 11, 7.5, 4.2, lin('#d8322a'), 0.42, 7); }
  else { for (const s of [-1, 1]) { const x = cx + s * 6, c = s < 0 ? lin('#d8322a') : lin('#f0c82c'); for (const d of [0, 1.9]) { m.cyl(x + d * 0.5, 7 - d * 0.3, 0.85, 0, 3.6, (o, u, z) => { o.c = mulc(c, z > 3 ? 0.7 : 1); o.sp = 0.5; }, flat(BLACK)); m.ell(x + d * 0.5, 7.9 - d * 0.3, 0.75, 0.85, 1.4, 0.75, flat(mulc(c, 0.9), 0.5)); } }
    rohr(m, [cx - 3, 4.6, 0.4], [cx + 5.5, 5.4, 0.4], 0.26, HOLZH); rohr(m, [cx + 5.5, 5.4, 0.4], [cx + 6.6, 6.6, 0.4], 0.4, BLACK); m.cyl(cx - 1, 10.5, 0.65, 0, 0.5, flat(BLACK), flat(lin('#2a2c33'))); } }, { sb: 16 });
// ---- Eckfahne: v = Vereinsfarbe (0–15) | Bewegungsbild 16 ----
def('sp_fahne', 40, (m, v) => { const T = VF[v & 15], f = (v >> 4) & 1; rohr(m, [8, 8, 0], [8, 8, 9.4], 0.24, lin('#f0e040')); for (let u = 0; u <= 3.4; u += (m.K > 2 ? 0.2 : 0.4)) for (let w = 0; w <= 2.4 * (1 - u / 3.6); w += (m.K > 2 ? 0.2 : 0.4)) { const o = m.reset(); o.c = (Math.floor(u * 0.8) & 1) ? T.c2 : T.c; o.noH = true; const y = 8 + Math.sin(u * 1.5 + f * 2.4) * 0.45; m.put(8.3 + u, y, 9.2 - w - u * 0.15 * (f ? 1 : 0.4), 0, 1, 0.2); m.put(8.3 + u, y, 9.2 - w - u * 0.15 * (f ? 1 : 0.4), 0, -1, 0.2); } });
// ---- Trainerbank: v = Stil | Art << 2 (0 Bank, 1 überdacht, 2 Dugout) | Schnee 16 | Vereinsfarbe << 5 | besetzt 512. Steht am Feldrand (y < 4), schaut nach +Y ----
def('sp_bank', 44, (m, v) => { const st = v & 3, typ = (v >> 2) & 3, T = VF[(v >> 5) & 15], tc = T.c, leute = (v >> 9) & 1, y = 1.5;
  const bank = c => { B(m, 2.4, y, 1.6, 13.6, y + 1.4, 2.1, flat(mulc(c, 0.75)), (o, u, vv) => { o.c = mulc(c, (vv % 0.7) < 0.2 ? 0.75 : 1.05); }); for (const x of [3.2, 12.8]) B(m, x - 0.3, y + 0.2, 0, x + 0.3, y + 1.2, 1.6, flat(IRON2)); };
  if (typ === 0) { bank(HOLZH); B(m, 2.4, y - 0.4, 2.9, 13.6, y - 0.1, 4.4, (o, u, vv) => { o.c = (vv % 0.75) < 0.2 ? HOLZD : HOLZH; }, flat(HOLZH)); for (const x of [3.2, 12.8]) rohr(m, [x, y - 0.25, 0], [x, y - 0.25, 4.4], 0.25, IRON2);
    if (st !== 3) { B(m, 0.2, 1.2, 0, 1.9, 2.9, 1.4, (o, u, vv) => { o.c = (vv % 0.7) < 0.22 ? mulc(tc, 0.6) : tc; }, flat(mulc(tc, 0.5))); for (const [bx, by] of [[0.7, 1.7], [1.4, 1.8], [0.8, 2.5], [1.5, 2.4]]) m.cyl(bx, by, 0.3, 1.4, 2.4, flat(WHITE, 0.5), flat(lin('#3a8ad0'))); kugel(m, 15, 2.6, 1, 1, st === 1 ? flat(lin('#8a4a22')) : ballM); }
    else { for (let k = 0; k < 2; k++) { B(m, 14.2, 1.4 + k * 1.1, 0, 15.1, 2.2 + k * 1.1, 1.5, flat(k ? WHITE : lin('#2a2a30'), 0.3)); B(m, 14.2, 2 + k * 1.1, 0, 15.1, 2.9 + k * 1.1, 0.7, flat(k ? WHITE : lin('#2a2a30'), 0.3)); } rohr(m, [0.8, 1, 0], [1.5, 0.6, 6.4], 0.2, HOLZH); rohr(m, [0.8, 1, 0], [2.2, 1.8, 0.2], 0.3, BLACK); } }
  else if (typ === 1) { const x0 = 1.4, x1 = 14.6, y0 = 0.3, zt = 9; B(m, x0, y0, 0, x1, y0 + 0.35, zt - 1.2, (o, u, vv) => { o.c = vv < 3 ? tc : mulc(KALT, 0.9); o.sp = vv < 3 ? 0.1 : 0.8; if ((u % 4.4) < 0.35 || Math.abs(vv - 3) < 0.25) o.c = WHITE; }, flat(WHITE));
    for (const x of [x0, x1 - 0.35]) B(m, x, y0, 0, x + 0.35, y0 + 3, zt - 1.5, (o, u, vv) => { o.c = vv < 3 ? tc : mulc(KALT, 0.9); if (vv > 3) o.sp = 0.8; }, flat(WHITE));
    schraeg(m, x0 - 0.4, y0 - 0.4, x1 + 0.4, y0 + 3.6, zt - 0.6, zt + 0.3, (o, u, vv) => { o.c = mulc((Math.floor(u / 2.2) & 1) ? T.c2 : tc, 0.95); o.sp = 0.3; }, mulc(tc, 0.5)); const ns = m.ns; m.ns = 1; bank(lin('#d8d2c2')); m.ns = ns; }
  else { const x0 = 1, x1 = 15, y0 = 0.2, y1 = 3.5, zt = 8.6; B(m, x0, y0, 0, x1, y0 + 0.7, zt - 1.4, ziegel(lin('#b9b4a6'), lin('#a8a294'), 5211), flat(BETOND)); for (const x of [x0, x1 - 0.7]) B(m, x, y0, 0, x + 0.7, y1, zt - 1.4, ziegel(lin('#b9b4a6'), lin('#a8a294'), 5212), flat(BETOND));
    B(m, x0 - 0.5, y0 - 0.4, zt - 1.4, x1 + 0.5, y1 + 0.5, zt - 0.4, (o, u, vv) => { o.c = vv > 0.5 ? CREAM : GRUEN; }, (o, u, vv) => { o.c = mulc(GRUEN, 0.86 + (Math.floor(vv / 1.2) & 1) * 0.14); }); const ns = m.ns; m.ns = 1; for (const x of [5.6, 10.4]) rohr(m, [x, y1 + 0.2, 0], [x, y1 + 0.2, zt - 1.4], 0.24, CREAM); bank(GRUENH);
    for (let k = 0; k < 3; k++) rohr(m, [x1 - 1.9 + k * 0.4, y0 + 0.9, 0], [x1 - 2 + k * 0.4, y0 + 0.8, 5.2], 0.18, k % 2 ? HOLZH : lin('#3a3a40'), 0.2); m.ns = ns;
    txt(m, 'y', y1 + 0.55, 8, zt - 1.35, st === 2 ? 'HOME' : 'TEAM', 0.5, GRUEN, 0); }
  if (leute) for (let i = 0; i < 3; i++) mensch(m, 4.8 + i * 3.2, y + 0.8, 0, 0, 1, { sitz: 1, hemd: i === 1 && typ !== 2 ? lin('#2a2a30') : tc, streif: i === 2 ? T.c2 : null, haut: HAUT[i], haar: HAAR[i + 1], hose: i === 1 ? lin('#2a2a30') : WHITE, hut: i === 0 ? tc : null });
}, { sb: 16 });
// ---- Vereinsheim 2×1: v = Stil | (Stufe − 2) << 2 | Licht 16 | Schnee 32 | Fahnen-Bild 64. Vorderseite (+Y) mit Veranda zum Spielfeld ----
const HEIM = [{ wand: lin('#f1ece0'), band: 0, dach: [lin('#8e3a32'), lin('#7a2e28'), lin('#a04a3c')], z: ['ROVERS'] }, { wand: lin('#b4604a'), band: 9, dach: [lin('#4a4f5c'), lin('#3e434e'), lin('#585e6c')], z: ['FOG', 'HORNS'] }, { wand: CREAM, band: 8, dach: [lin('#2f5a3c'), lin('#274c32'), lin('#3a6a48')], z: ['LAMP', 'LIGHTERS'] }, { wand: lin('#e4ecf0'), band: 1, dach: [lin('#3e7a96'), lin('#34687f'), lin('#4a8aa6')], z: ['FROST', 'LIGHTS'] }];
def('sp_heim', 66, (m, v) => { const st = v & 3, lv = ((v >> 2) & 3) + 2, an = (v >> 4) & 1, fl = (v >> 6) & 1, H = HEIM[st], T = VF[H.band], tc = T.c, t2 = T.c2, x0 = 2, x1 = 30, y0 = 1.5, y1 = 9.6, wh = lv === 2 ? 9 : 10, rise = 4.6, ym = (y0 + y1) / 2;
  const wand = (o, u, vv, X, Y, Z) => { if (st === 1) ziegel(H.wand, lin('#a2523e'), 5301)(o, u, vv); else latten(H.wand, 1.25, 5302)(o, u, vv); if (vv < 1.3) o.c = BETOND; if (vv > wh - 1.2) o.c = tc; };
  B(m, x0, y0, 0, x1, y1, wh, wand, flat(BETOND));
  const dm = (o, u, vv) => { const row = Math.floor(u / 1.15), k = Math.floor((vv + (row % 2) * 0.9) / 1.8); o.c = mulc(H.dach[Math.floor(hash(k, row, 5303) * 2.99)], (u % 1.15) < 0.3 ? 0.78 : 1); o.sp = 0.1; };
  m.roofX(x0, y0, x1, y1, wh, rise, 1.2, dm); for (const [x, f, nx] of [[x1, 'x', 1], [x0, 'X', -1]]) for (let Y = y0; Y <= y1; Y += m.h5) { const zt = wh + rise * (1 - Math.abs(Y - ym) / ((y1 - y0) / 2)); for (let Z = wh; Z <= zt; Z += m.h5) { const o = m.reset(); wand(o, Y, 5, x, Y, Z); if (Z > zt - 0.8) o.c = WHITE; m.put(x, Y, Z, nx, 0, 0); } }
  // Veranda
  B(m, x0, y1, 0, x1, 14.4, 0.7, flat(HOLZD), (o, u, vv) => { o.c = mulc(HOLZ, (u % 1.4) < 0.3 ? 0.75 : 1); }); const ns = m.ns; schraeg(m, x0 - 0.6, y1, x1 + 0.6, 15, wh - 0.3, wh - 2.4, (o, u, vv) => { o.c = (Math.floor(u / 2.4) & 1) ? t2 : tc; o.sp = 0.15; }, mulc(tc, 0.5)); m.ns = 1;
  for (const x of [x0 + 0.4, 11.4, 20.6, x1 - 0.4]) rohr(m, [x, 14.2, 0.7], [x, 14.2, wh - 2.2], 0.3, WHITE); for (const [xa, xb] of [[x0 + 0.4, 11.4], [20.6, x1 - 0.4]]) { rohr(m, [xa, 14.2, 3.4], [xb, 14.2, 3.4], 0.24, WHITE); for (let x = xa + 1.2; x < xb; x += 1.3) rohr(m, [x, 14.2, 0.7], [x, 14.2, 3.4], 0.16, WHITE); }
  // Vorderseite: Tür, Fenster, Pokal-Fenster
  tuer(m, 'y', y1 + 0.05, 14.2, 3.6, 7.4, tc, an ? 0.8 : 0); fenster(m, 'y', y1 + 0.05, 5, 3, 5, 4, an ? 1 : 0); if (lv >= 3) { quad(m, 'y', y1 + 0.05, 21, 28, 2.6, 7.2, (o, u, vv) => { o.bias = 0.3; const e = u < 0.5 || u > 6.5 || vv < 0.5 || vv > 4.1 || Math.abs(vv - 2.2) < 0.2; if (e) { o.c = WHITE; return; } o.c = lin('#3a2c20'); if (an) o.e = E(WARM, 0.5); const k = Math.floor(u / 1.2), du = u - k * 1.2 - 0.6, base = vv > 2.2 ? 2.4 : 0.5, dv = vv - base; if (Math.abs(du) < (dv < 0.5 ? 0.35 : dv < 1.2 ? 0.2 + (dv - 0.5) * 0.3 : 0) && dv < 1.3) { o.c = (k % 3) ? GOLD : lin('#c8ccd2'); o.sp = 0.9; if (an) o.e = E(GOLD, 0.9); } }); }
  else fenster(m, 'y', y1 + 0.05, 22, 3, 5, 4, an ? 0.8 : 0);
  B(m, 5.4, 11.2, 0.7, 10, 12.3, 2.3, flat(HOLZD), (o, u, vv) => { o.c = mulc(HOLZH, (vv % 0.5) < 0.2 ? 0.8 : 1); }); if (lv >= 3) { m.ell(24.5, 12.2, 1.8, 1.6, 1.2, 1.2, (o, t, p) => { o.c = (Math.floor(t * 3) + Math.floor(p * 4)) % 2 ? WHITE : lin('#d8d2c2'); }); for (const [bx, by] of [[23.8, 12.4], [25.2, 12]]) kugel(m, bx, by, 1.6, 0.75, st === 0 ? ballM : flat(st === 1 ? lin('#8a4a22') : WHITE)); }
  m.ns = ns;
  // Rückseite und Seiten
  tuer(m, 'Y', y0 - 0.05, 20, 3.2, 7, mulc(tc, 0.8), 0); fenster(m, 'Y', y0 - 0.05, 6, 3.4, 4, 3.4, an ? 0.7 : 0); fenster(m, 'Y', y0 - 0.05, 12, 3.4, 4, 3.4, an ? 0.4 : 0); fenster(m, 'x', x1 + 0.05, 3.6, 3.2, 4, 3.8, an ? 0.9 : 0); fenster(m, 'X', x0 - 0.05, 3.6, 3.2, 4, 3.8, an ? 0.6 : 0);
  rohr(m, [x0 + 0.6, y0 - 0.3, 0], [x0 + 0.6, y0 - 0.3, wh], 0.26, ALUD); B(m, 25, y0 - 2.2, 0, 28, y0 - 0.2, 2.6, (o, u, vv) => { o.c = mulc(lin('#3f6a4a'), (u % 1) < 0.25 ? 0.75 : 1); }, flat(lin('#2f5038')));
  // Schild auf dem First, beide Seiten
  const sh = schild2(m, 'y', ym, 16, wh + rise + 1.4, H.z, { bg: tc, fg: st === 2 ? lin('#ffe9a0') : t2, rim: t2, glow: an ? 0.7 : 0 }); for (const x of [16 - sh.w / 2 + 1.5, 16 + sh.w / 2 - 1.5]) rohr(m, [x, ym, wh + rise - 0.5], [x, ym, wh + rise + 0.8], 0.3, IRON);
  if (lv >= 3) { B(m, 24.6, 3, wh + 1, 26.8, 5, wh + rise + 2.6, ziegel(lin('#a8523e'), lin('#93463a'), 5304), flat(lin('#4a4038'))); m.smoke.push([25.7, 4, wh + rise + 3.4]); for (const f of ['x', 'X']) quad(m, f, f === 'x' ? x1 + 0.06 : x0 - 0.06, ym - 1.5, ym + 1.5, wh + 0.6, wh + 3.6, (o, u, vv) => { const d = Math.hypot(u - 1.5, vv - 1.5); if (d > 1.5) { o.skip = true; return; } o.bias = 0.4; o.c = d > 1.1 ? tc : WHITE; if ((Math.abs(u - 1.5) < 0.2 && vv > 1.4 && vv < 2.5) || (Math.abs(vv - 1.5) < 0.2 && u > 1.4 && u < 2.3)) o.c = BLACK; }); }
  if (lv >= 4) { rohr(m, [x0 - 0.9, 13, 0], [x0 - 0.9, 13, 21], 0.3, WHITE); kugel(m, x0 - 0.9, 13, 21.3, 0.5, flat(GOLD, 0.9)); for (let u = 0; u <= 6; u += (m.K > 2 ? 0.2 : 0.4)) for (let w = 0; w <= 3.6; w += (m.K > 2 ? 0.2 : 0.4)) { const o = m.reset(); o.c = w > 2.4 || w < 1.2 ? tc : t2; o.noH = true; const y = 13 + Math.sin(u * 1.2 + fl * 2.2) * 0.5; m.put(x0 - 0.6 + u, y, 16.8 + w - u * 0.08, 0, 1, 0.2); m.put(x0 - 0.6 + u, y, 16.8 + w - u * 0.08, 0, -1, 0.2); }
    const nn = m.ns; m.ns = 1; for (let x = x0 + 1; x < x1; x += 2.3) lampe(m, x, 15.1, wh - 2.9, 0.38, [WARM, lin('#ff7a6a'), lin('#8fd0ff'), lin('#ffe34f')][Math.round(x) % 4], an, 2.6); m.ns = nn;
    for (const x of [4.2, 21]) { B(m, x, y1 + 0.1, 2, x + 6.4, y1 + 1.1, 2.9, flat(HOLZD), flat(P.erde)); for (let k = 0; k < 6; k++) kugel(m, x + 0.7 + k, y1 + 0.6, 3.4, 0.55, flat([lin('#e0503a'), lin('#f0c82c'), WHITE][k % 3])); } }
  if (an) { m.light(16, 13, 6, 46, WARM, 0.9, 'lamp'); m.light(16, 0, 6, 26, WARM, 0.4, 'lamp'); } m.door = [1, 1.05];
}, { fw: 2, sb: 32 });
// ---- Kiosk: v = Stil | Licht 4 | Schnee 8 | zu 16 ----
def('sp_kiosk', 52, (m, v) => { const st = v & 3, an = (v >> 2) & 1, zu = (v >> 4) & 1, T = VF[VEREIN[st].f], tc = T.c, t2 = T.c2, x0 = 3, x1 = 13, y0 = 3, y1 = 10.6, wh = 8.6, eis = st === 3;
  B(m, x0, y0, 0, x1, y1, wh, (o, u, vv, X, Y, Z, f) => { latten(eis ? lin('#e4ecf0') : CREAM, 1.2, 5401)(o, u, vv); if (vv < 3.4) o.c = mulc(tc, (u % 1.25) < 0.3 ? 0.8 : 1); if (vv > wh - 0.8) o.c = WHITE; }, flat(lin('#6a6e76')));
  quad(m, 'y', y1 + 0.05, x0 + 1, x1 - 1, 3.6, 7.2, (o, u, vv) => { o.bias = 0.3; const e = u < 0.4 || u > 7.6 || vv < 0.4 || vv > 3.2; if (e) { o.c = WHITE; return; } if (zu) { o.c = mulc(ALUD, (vv % 0.7) < 0.2 ? 0.8 : 1); return; } o.c = lin('#3a2c20'); if (an) o.e = E(WARM, 0.9); const k = Math.floor(u / 1.1); if (vv < 1.6 && (u % 1.1) > 0.3) { o.c = [lin('#e0503a'), WHITE, lin('#f0c82c'), lin('#8a5a34')][k % 4]; if (an) o.e = E(o.c, 0.5); } });
  B(m, x0 + 0.4, y1, 3, x1 - 0.4, y1 + 1.3, 3.5, flat(HOLZD), flat(HOLZH)); if (!zu) { for (const x of [5.2, 6.4]) m.cyl(x, y1 + 0.7, 0.34, 3.5, 4.5, (o, u, z) => { o.c = (Math.floor(u * 2) & 1) ? lin('#e0503a') : WHITE; }, flat(WHITE)); m.ell(10, y1 + 0.7, 3.9, 0.9, 0.5, 0.4, flat(lin('#c88a3a'))); }
  const ns = m.ns; if (!zu) schraeg(m, x0 - 0.4, y1, x1 + 0.4, y1 + 3.4, wh - 0.4, wh - 2, (o, u, vv) => { o.c = (Math.floor(u / 1.35) & 1) ? WHITE : tc; o.sp = 0.2; }, mulc(tc, 0.55)); m.ns = ns;
  tuer(m, 'Y', y0 - 0.05, 9, 2.8, 6.6, mulc(tc, 0.8), 0); quad(m, 'x', x1 + 0.05, y0 + 1.6, y1 - 1.6, 3.4, 7.4, (o, u, vv) => { o.bias = 0.3; o.c = u < 0.4 || u > 4 || vv < 0.4 || vv > 3.6 ? WHITE : lin('#2a3a30'); if (o.c !== WHITE && (vv % 0.9) > 0.4 && u > 0.9 && u < 3.6 && hash(Math.floor(u * 2), Math.floor(vv / 0.9), 5402) > 0.35) o.c = CREAM; });
  schild2(m, 'y', (y0 + y1) / 2, 8, wh + 0.4, [eis ? 'HOT COCOA' : 'SNACKS'], { sc: 0.5, bg: tc, fg: t2, rim: t2, glow: an ? 0.8 : 0 });
  // großer Becher auf dem Dach
  const bx = eis ? 5.2 : 11, by = 5; if (eis) { m.cyl(bx, by, 1.5, wh, wh + 3, (o, u, z) => { o.c = z > 2.4 ? WHITE : lin('#c8342c'); o.sp = 0.4; }, flat(lin('#5a3a22'))); rohr(m, [bx + 1.5, by, wh + 0.8], [bx + 2.5, by, wh + 1.6], 0.3, lin('#c8342c')); rohr(m, [bx + 2.5, by, wh + 1.6], [bx + 1.5, by, wh + 2.4], 0.3, lin('#c8342c')); m.steam.push([bx, by, wh + 4]); }
  else { m.cone(bx, by, 1.1, 1.6, wh, 3.6, (o, t, k) => { o.c = (Math.floor(t / TAU * 10) & 1) ? WHITE : lin('#e0503a'); o.sp = 0.3; }); m.cyl(bx, by, 1.7, wh + 3.6, wh + 4, flat(WHITE, 0.4), flat(WHITE)); rohr(m, [bx + 0.4, by, wh + 4], [bx + 1.3, by, wh + 6.4], 0.2, lin('#3a8ad0')); }
  B(m, 13.6, 4, 0, 15.4, 5.8, 2.6, (o, u, vv) => { o.c = mulc(lin('#3f6a4a'), (u % 0.9) < 0.25 ? 0.75 : 1); }, flat(lin('#2f5038'))); B(m, 0.8, 5, 0, 2.6, 7, 1.4, (o, u, vv) => { o.c = (vv % 0.7) < 0.22 ? mulc(lin('#3a8ad0'), 0.6) : lin('#3a8ad0'); }, flat(lin('#22507a')));
  if (an && !zu) m.light(8, y1 + 3, 5, 34, WARM, 0.9, 'lamp'); m.door = [0.5, 1.05];
}, { sb: 8 });
// ---- Kassenhaus mit Tor: v = Stil | Licht 4 | Schnee 8. Durchgang in Y-Richtung (Tor quer zur Y-Achse) ----
def('sp_kasse', 58, (m, v) => { const st = v & 3, an = (v >> 2) & 1, T = VF[VEREIN[st].f], tc = T.c, t2 = T.c2, wh = 8.4;
  B(m, 0.8, 5, 0, 6.4, 11, wh, (o, u, vv) => { if (st === 1) ziegel(lin('#b4604a'), lin('#a2523e'), 5501)(o, u, vv); else latten(st === 3 ? lin('#e4ecf0') : CREAM, 1.2, 5502)(o, u, vv); if (vv < 1.2) o.c = BETOND; if (vv > wh - 1) o.c = tc; }, flat(BETOND));
  for (const [f, pl] of [['y', 11.05], ['Y', 4.95]]) { quad(m, f, pl, 1.8, 5.4, 3.4, 6.6, (o, u, vv) => { o.bias = 0.3; const e = u < 0.4 || u > 3.2 || vv < 0.4 || vv > 2.8; if (e) { o.c = WHITE; return; } o.c = lin('#2a3038'); if (an) o.e = E(WARM, 0.9); if ((u % 0.9) < 0.25 && vv > 1) o.c = IRON2; if (vv < 0.9) { o.c = HOLZH; o.e = null; } }); txt(m, f, pl + (f === 'y' ? 0.02 : -0.02), 3.6, 6.9, 'TICKETS', 0.5, st === 1 ? WHITE : tc, 0); }
  for (let Y = 4.4; Y <= 11.6; Y += (m.K > 2 ? 0.2 : 0.4)) for (let X = 0.2; X <= 7; X += (m.K > 2 ? 0.2 : 0.4)) { const k = Y < 8 ? (Y - 4.4) / 3.6 : (11.6 - Y) / 3.6, o = m.reset(); o.c = mulc(tc, 0.84 + (Math.floor(X / 1.1) & 1) * 0.12); m.put(X, Y, wh + 0.4 + k * 2.8, 0, Y < 8 ? -0.8 : 0.8, 1); }
  for (const [f, x, nx] of [['x', 7, 1], ['X', 0.2, -1]]) for (let Y = 4.4; Y <= 11.6; Y += m.h5) { const k = Y < 8 ? (Y - 4.4) / 3.6 : (11.6 - Y) / 3.6; for (let Z = wh; Z <= wh + 0.4 + k * 2.8; Z += m.h5) { const o = m.reset(); o.c = WHITE; m.put(x, Y, Z, nx, 0, 0); } }
  // Torpfeiler + Bogen + Drehkreuz
  for (const x of [7.6, 14.2]) { B(m, x, 7, 0, x + 1.6, 8.8, 11, ziegel(lin('#b4604a'), lin('#a2523e'), 5503), flat(BETON)); B(m, x - 0.3, 6.7, 11, x + 1.9, 9.1, 11.7, flat(BETON), flat(BETON)); lampe(m, x + 0.8, 7.9, 12.7, 1, WARM, an, 2.4); }
  for (let t = 0; t <= 1; t += 0.02) { const x = 8.4 + t * 6.6, z = 12 + Math.sin(t * Math.PI) * 3.4; for (const dz of [0, 1.9]) for (const ny of [1, -1]) { const o = m.reset(); o.c = IRON; o.noH = true; m.put(x, 7.9 + ny * 0.2, z + dz, 0, ny, 0.3); } if (Math.round(t * 50) % 6 === 0) rohr(m, [x, 7.9, z], [x, 7.9, z + 1.9], 0.14, IRON); }
  for (const f of ['y', 'Y']) brett(m, f, 7.9 + (f === 'y' ? 0.34 : -0.34), 11.7, 13.2, [VEREIN[st].kurz], { bg: tc, fg: t2, rim: t2, glow: an ? 0.7 : 0 });
  rohr(m, [11.7, 7.9, 0], [11.7, 7.9, 4.4], 0.35, ALUD, 0.5); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5; rohr(m, [11.7, 7.9, 4], [11.7 + Math.cos(a) * 2.4, 7.9 + Math.sin(a) * 2.4, 3.2], 0.2, ALU, 0.6); } for (const x of [9.4, 14]) { rohr(m, [x, 6.4, 0], [x, 6.4, 3.6], 0.22, IRON2); rohr(m, [x, 9.6, 0], [x, 9.6, 3.6], 0.22, IRON2); rohr(m, [x, 6.4, 3.6], [x, 9.6, 3.6], 0.2, IRON2); }
  if (an) { m.light(11.7, 9, 9, 40, WARM, 0.9, 'lamp'); m.light(3.6, 12, 5, 22, WARM, 0.5, 'lamp'); } m.door = [0.7, 1.05];
}, { sb: 8 });
// ---- Anzeigetafel: v = Heim (0–99) | Gast << 7 | Stil << 14 | Licht 65536 | Schnee 131072 | groß 262144 | Tor-Blinken 524288. Beide Seiten zeigen den Stand ----
def('sp_tafel', 64, (m, v) => { const h = Math.min(99, v & 127), g = Math.min(99, (v >> 7) & 127), st = (v >> 14) & 3, an = (v >> 16) & 1, gr = (v >> 18) & 1, bl = (v >> 19) & 1, T = VF[VEREIN[st].f], tc = T.c, t2 = T.c2, y = 8, z0 = gr ? 12 : 10, zh = gr ? 13.5 : 10, DG = lin('#ffb020'), bg = lin('#1c2028');
  for (const x of [2.6, 13.4]) { if (st === 0 || st === 2) B(m, x - 0.5, y - 0.5, 0, x + 0.5, y + 0.5, z0, (o, u, vv) => { o.c = mulc(st === 2 ? GRUEN : HOLZD, 0.9 + hash(1, Math.floor(vv), 5601) * 0.2); }); else { rohr(m, [x, y, 0], [x, y, z0], 0.45, st === 3 ? ALU : IRON2, 0.4); } } rohr(m, [2.6, y, 1], [13.4, y, z0 - 0.6], 0.2, IRON2); rohr(m, [13.4, y, 1], [2.6, y, z0 - 0.6], 0.2, IRON2);
  B(m, 0.6, y - 0.6, z0, 15.4, y + 0.6, z0 + zh, (o, u, vv, X, Y, Z, f) => { const e = u < 0.6 || u > 14.2 || vv < 0.6 || vv > zh - 0.6; o.c = e ? tc : bg; if (!e && f !== 'y' && f !== 'Y') o.c = tc; if (!e && vv > zh - 3.6) o.c = mulc(tc, 0.7); }, flat(mulc(tc, 0.8)));
  for (const f of ['y', 'Y']) { const pl = y + (f === 'y' ? 0.64 : -0.64), L = f === 'y' ? 4.3 : 11.7, Rr = 16 - L, glow = an ? 2.4 : 0.55;
    txt(m, f, pl, L, z0 + zh - 3.1, 'HOME', 0.5, WHITE, an ? 0.5 : 0); txt(m, f, pl, Rr, z0 + zh - 3.1, 'AWAY', 0.5, WHITE, an ? 0.5 : 0);
    txt(m, f, pl, L, z0 + 1.4, String(h), 1, bl ? WHITE : DG, bl ? 3 : glow); txt(m, f, pl, Rr, z0 + 1.4, String(g), 1, DG, glow); txt(m, f, pl, 8, z0 + 1.4, ':', 1, lin('#c8342c'), glow * 0.7);
    if (gr) { txt(m, f, pl, 8, z0 + 7.4, 'GAZETTE', 0.5, lin('#ffe9a0'), an ? 0.7 : 0); } }
  const ns = m.ns; schraeg(m, 0.2, y - 1.6, 15.8, y + 1.6, z0 + zh + 0.9, z0 + zh + 0.3, o => { o.c = mulc(tc, 0.75); }, mulc(tc, 0.45)); m.ns = ns; for (const x of [4, 12]) { lampe(m, x, y + 1.7, z0 + zh, 0.5, WARM, an, 2.4); lampe(m, x, y - 1.7, z0 + zh, 0.5, WARM, an, 2.4); }
  if (gr) { rohr(m, [8, y, z0 + zh + 0.6], [8, y, z0 + zh + 5], 0.2, WHITE); for (let u = 0; u <= 3.6; u += (m.K > 2 ? 0.2 : 0.4)) for (let w = 0; w <= 2; w += (m.K > 2 ? 0.2 : 0.4)) { const o = m.reset(); o.c = w > 1 ? tc : t2; o.noH = true; m.put(8.3 + u, y, z0 + zh + 2.8 + w, 0, 1, 0.2); m.put(8.3 + u, y, z0 + zh + 2.8 + w, 0, -1, 0.2); } }
  if (an) { m.light(8, y + 4, z0 + 5, 30, DG, 0.5, 'neon'); m.light(8, y - 4, z0 + 5, 30, DG, 0.5, 'neon'); }
}, { sb: 131072 });
// ---- Flutlichtmast: v = Stil | an 4 | Schnee 8 | groß 16. Mast in der Ecke (3, 3), strahlt nach (+X, +Y) ----
def('sp_flut', 88, (m, v) => { const st = v & 3, an = (v >> 2) & 1, gr = (v >> 4) & 1, x = 3, y = 3, h = [30, 36, 34, 30][st] + gr * 6, px = 0.7071, py = -0.7071, ax = 0.7071, ay = 0.7071;
  const strahler = (cx, cy, cz, r) => { m.ell(cx, cy, cz, r, r, r, (o, t, p, X, Y, Z) => { const vorn = (X - cx) * ax + (Y - cy) * ay - (Z - cz) * 0.5; o.noH = true; if (vorn > r * 0.25) { o.c = WHITE; o.sp = 0.8; o.e = E(st === 3 ? KALT : lin('#fff4d8'), an ? 3.2 : 0.3); } else { o.c = st === 0 ? lin('#4a4e58') : IRON2; o.sp = 0.4; } }); };
  const reihe = (z, n, r, w) => { rohr(m, [x - px * w, y - py * w, z], [x + px * w, y + py * w, z], 0.3, IRON2); for (let i = 0; i < n; i++) { const d = n === 1 ? 0 : (i / (n - 1) - 0.5) * 2 * (w - r * 0.6); strahler(x + px * d + ax * 0.8, y + py * d + ay * 0.8, z + 0.3, r); } };
  if (st === 0) { rohr(m, [x, y, 0], [x, y, h], 0.62, HOLZD, 0.05); m.tube([x, y, 0], [x, y, 2.4], 0.9, flat(lin('#3a3a40'))); for (let k = 0; k < 6; k++) rohr(m, [x - 0.9, y, 8 + k * 3], [x + 0.9, y, 8 + k * 3], 0.14, IRON2); B(m, x - 0.9, y + 0.5, 3.6, x + 0.9, y + 1.1, 6, flat(lin('#6a6e76'), 0.4), flat(lin('#6a6e76'))); reihe(h - 1.2, gr ? 5 : 4, 1.15, gr ? 5 : 4); rohr(m, [x, y, h - 5], [x + px * 3.6, y + py * 3.6, h - 1.4], 0.18, IRON2); rohr(m, [x, y, h - 5], [x - px * 3.6, y - py * 3.6, h - 1.4], 0.18, IRON2); }
  else if (st === 1) { const w = 1; for (const [dx, dy] of [[-w, -w], [w, -w], [-w, w], [w, w]]) rohr(m, [x + dx, y + dy, 0], [x + dx * 0.5, y + dy * 0.5, h - 4], 0.24, ALUD, 0.5); for (let z = 1; z < h - 6; z += 3.4) { const k = 1 - z / (h - 4) * 0.5, k2 = 1 - (z + 3.4) / (h - 4) * 0.5; rohr(m, [x - w * k, y + w * k, z], [x + w * k2, y + w * k2, z + 3.4], 0.14, ALUD); rohr(m, [x + w * k, y + w * k, z], [x + w * k2, y - w * k2, z + 3.4], 0.14, ALUD); rohr(m, [x - w * k, y - w * k, z], [x - w * k2, y + w * k2, z + 3.4], 0.14, ALUD); rohr(m, [x + w * k, y - w * k, z], [x - w * k2, y - w * k2, z + 3.4], 0.14, ALUD); }
    rohr(m, [x, y, h - 4.4], [x, y, h + 2.6], 0.4, IRON2); reihe(h - 2.6, 3, 1.15, 3.6); reihe(h, 3, 1.15, 3.6); if (gr) reihe(h + 2.6, 3, 1.15, 3.6); }
  else if (st === 2) { m.tube([x, y, 0], [x, y, h + 1], 0.55, (o, t, k) => { o.c = mulc(lin('#6d7a70'), 0.9 + (Math.floor(k * 9) & 1) * 0.08); o.sp = 0.35; }); m.cyl(x, y, 1.1, 0, 1.4, flat(BETON), flat(BETON)); reihe(h - 3, gr ? 5 : 4, 1.1, gr ? 5.2 : 4.2); reihe(h, gr ? 4 : 3, 1.1, gr ? 4.2 : 3.2); }
  else { m.tube([x, y, 0], [x, y, h], 0.5, (o, t, k) => { o.c = k < 0.1 ? TEAL : WHITE; o.sp = 0.4; }); const cx = x + ax * 1, cy = y + ay * 1, w = 2.6, hh = gr ? 5.4 : 4; for (let u = -w; u <= w; u += (m.K > 2 ? 0.2 : 0.4)) for (let q = 0; q <= hh; q += (m.K > 2 ? 0.2 : 0.4)) { const o = m.reset(), e = Math.abs(u) > w - 0.4 || q < 0.4 || q > hh - 0.4 || Math.abs((u + w) % 1.75) < 0.3 || Math.abs(q % 1.8) < 0.3; o.noH = true; if (e) o.c = IRON2; else { o.c = WHITE; o.e = E(KALT, an ? 3.4 : 0.3); o.sp = 0.8; } m.put(cx + px * u, cy + py * u, h - hh + q + 1, ax, ay, -0.4); m.put(cx + px * u - ax * 0.4, cy + py * u - ay * 0.4, h - hh + q + 1, -ax, -ay, 0.4); }
    m.cone(x - ax * 0.4, y - ay * 0.4, 0.3, 1, h - 9, 1.4, flat(ALU, 0.5)); }
  if (an) m.light(x + 10, y + 10, h - 6, 120, st === 3 ? KALT : lin('#fff0d0'), 1.5, 'lamp');
}, { sb: 8 });
// ---- Fangzaun (Baseball): v = hoch 1 | Schnee 2. Außenecke bei (2, 2), Zaun entlang x = 2 und y = 2 ----
def('sp_fang', 70, (m, v) => { const hoch = v & 1, h = hoch ? 26 : 19, pf = [[2, 2], [9, 2], [16, 2], [2, 9], [2, 16]]; for (const [x, y] of pf) rohr(m, [x, y, 0], [x, y, h + (x === 2 && y === 2 ? 2 : 0)], 0.34, lin('#6d7a70'), 0.4);
  rohr(m, [2, 2, h], [16, 2, h], 0.26, lin('#6d7a70')); rohr(m, [2, 2, h], [2, 16, h], 0.26, lin('#6d7a70')); rohr(m, [2, 2, h * 0.5], [16, 2, h * 0.5], 0.2, lin('#6d7a70')); rohr(m, [2, 2, h * 0.5], [2, 16, h * 0.5], 0.2, lin('#6d7a70'));
  B(m, 2, 1.8, 0, 16, 2.2, 3.2, (o, u, vv) => { bretter(GRUEN, 1.2, 5701)(o, u, vv); if (vv > 2.7) o.c = CREAM; }, flat(CREAM)); B(m, 1.8, 2, 0, 2.2, 16, 3.2, (o, u, vv) => { bretter(GRUEN, 1.2, 5702)(o, u, vv); if (vv > 2.7) o.c = CREAM; }, flat(CREAM));
  for (const f of ['y', 'Y']) netz(m, f, 2, 2, 16, 3.4, h, lin('#aab4ac'), 1.2); for (const f of ['x', 'X']) netz(m, f, 2, 2, 16, 3.4, h, lin('#aab4ac'), 1.2);
  if (hoch) { for (let k = 0; k <= 1; k += 0.08) for (let a = 2; a <= 16; a += 0.6) { if (((Math.round(a / 0.6) + Math.round(k * 12)) & 1) || (m.K < 2 && (Math.round(a / 0.6) & 2))) continue; const o = m.reset(); o.c = lin('#aab4ac'); o.noH = true; o.fine = true; m.put(a, 2 + k * 4.6, h + k * 2.4, 0, -0.5, 1); m.put(2 + k * 4.6, a, h + k * 2.4, -0.5, 0, 1); } for (const a of [2, 9, 16]) { rohr(m, [a, 2, h], [a, 6.6, h + 2.4], 0.22, lin('#6d7a70')); if (a > 2) rohr(m, [2, a, h], [6.6, a, h + 2.4], 0.22, lin('#6d7a70')); } }
  for (let u = 0; u <= 4; u += (m.K > 2 ? 0.2 : 0.4)) for (let w = 0; w <= 2.4 * (1 - u / 4.2); w += (m.K > 2 ? 0.2 : 0.4)) { const o = m.reset(); o.c = u < 1.2 ? lin('#b8322a') : CREAM; o.noH = true; m.put(2.4 + u * 0.7, 2.4 + u * 0.7, h + 1.8 - w, 0.7, -0.7, 0.2); m.put(2.4 + u * 0.7, 2.4 + u * 0.7, h + 1.8 - w, -0.7, 0.7, 0.2); }
}, { sb: 2 });

// =====================================================================================================================
// Eis-Teile
// =====================================================================================================================
// ---- Bande: v = Art (0 Gerade, 1 Ecke) | Plexiglas 4 | Kunststoff 8 (sonst Holz) | Tür 16 | Schnee 32 | Werbe-Muster << 6 (0–3).
//      Gerade: an der +Y-Kante (y ≈ 14,8). Ecke: Viertelkreis in der (+X, +Y)-Ecke, Mittelpunkt (8, 8), Radius 6,8 ----
const WERB = [lin('#c8342c'), lin('#2c5cb0'), lin('#f0c82c'), lin('#2e8a44'), lin('#e07a2c'), lin('#f4f1e8')];
function bandeM(ku, s, innen) { return (o, u, v) => { if (!ku) { o.c = mulc(HOLZH, (v % 1.05) < 0.25 ? 0.72 : 0.92 + hash(Math.floor(u / 4), Math.floor(v / 1.05), 6101 + s) * 0.14); if (v > 3.7) o.c = lin('#b8322a'); return; }
  o.c = WHITE; o.sp = 0.35; o.sh = 26; if (v < 0.8) o.c = lin('#f0d040'); else if (v > 3.7) o.c = innen ? lin('#c8342c') : lin('#2c5cb0'); else if (innen) { const k = Math.floor((u + s * 1.7) / 5.3), fu = (u + s * 1.7) - k * 5.3; if (fu > 0.7 && fu < 4.6 && v > 1.3 && v < 3.2) { const c = WERB[(k + s) % 6]; o.c = (v > 1.9 && v < 2.6 && fu > 1.3 && fu < 4) ? (c === WERB[5] ? lin('#2c5cb0') : WHITE) : c; } } else if ((u % 4) < 0.3) o.c = lin('#cfd4d8'); }; }
function plexi(m, pts, nrm) { for (const p of pts) for (let z = 4.4; z <= 9.4; z += 0.5) { if (((Math.round(p[3] * 2) + Math.round(z * 2) * 2) % 5) !== 0) continue; for (const s of [1, -1]) { const o = m.reset(); o.c = KALT; o.sp = 0.9; o.sh = 60; o.noH = true; o.fine = true; m.put(p[0], p[1], z, p[4] * s, p[5] * s, 0); } } }
def('sp_bande', 40, (m, v) => { const typ = v & 3, px = (v >> 2) & 1, ku = (v >> 3) & 1, tr = (v >> 4) & 1, s = (v >> 6) & 3, h = 4.2, yo = 15.1, yi = 14.5;
  const gerade = (x0, x1) => { for (let X = x0; X <= x1 + 1e-6; X += m.h5) { if (tr && X > 5.8 && X < 10.2) continue; for (let Z = 0; Z <= h + 1e-6; Z += m.h5) { let o = m.reset(); bandeM(ku, s, 0)(o, X, Z); m.put(X, yo, Z, 0, 1, 0); o = m.reset(); bandeM(ku, s, 1)(o, 16 - X, Z); m.put(X, yi, Z, 0, -1, 0); } for (let Y = yi; Y <= yo; Y += 0.3) { const o = m.reset(); o.c = ku ? lin('#2c5cb0') : lin('#b8322a'); m.put(X, Y, h, 0, 0, 1); } }
    for (let x = x0 + 1; x <= x1; x += 5) { rohr(m, [x, yo + 0.2, h - 0.6], [x, yo + 1.5, 0], 0.2, ku ? ALUD : HOLZD); } };
  if (typ === 0) { gerade(0, 16); if (tr) { for (const X of [5.8, 10.2]) rohr(m, [X, 14.8, 0], [X, 14.8, h + 0.3], 0.3, ku ? lin('#2c5cb0') : HOLZD); B(m, 10.2, 15.1, 0.2, 10.7, 19, h, bandeM(ku, s, 0), flat(ku ? lin('#2c5cb0') : lin('#b8322a'))); }
    if (px) { const pts = []; for (let X = 0; X <= 16; X += 0.5) { if (tr && X > 5.8 && X < 10.2) continue; pts.push([X, 14.8, 0, X, 0, 1]); } plexi(m, pts); for (const X of [0.3, 5.5, 10.5, 15.7]) rohr(m, [X, 14.8, h], [X, 14.8, 9.6], 0.2, ALU, 0.6); rohr(m, [0, 14.8, 9.6], [tr ? 5.6 : 16, 14.8, 9.6], 0.16, ALU, 0.6); if (tr) rohr(m, [10.4, 14.8, 9.6], [16, 14.8, 9.6], 0.16, ALU, 0.6); } }
  else { const R = 6.8, cx = 8, cy = 8; gerade(0, 8); for (let Y = 0; Y <= 8 + 1e-6; Y += m.h5) { for (let Z = 0; Z <= h + 1e-6; Z += m.h5) { let o = m.reset(); bandeM(ku, s, 0)(o, 16 - Y, Z); m.put(yo, Y, Z, 1, 0, 0); o = m.reset(); bandeM(ku, s, 1)(o, Y, Z); m.put(yi, Y, Z, -1, 0, 0); } for (let X = yi; X <= yo; X += 0.3) { const o = m.reset(); o.c = ku ? lin('#2c5cb0') : lin('#b8322a'); m.put(X, Y, h, 0, 0, 1); } }
    const pts = []; for (let a = 0; a <= Math.PI / 2 + 1e-6; a += 0.045) { const c = Math.cos(a), sn = Math.sin(a), u = a * R; for (let Z = 0; Z <= h + 1e-6; Z += m.h5) { let o = m.reset(); bandeM(ku, s, 0)(o, 8 + u, Z); m.put(cx + c * (R + 0.3), cy + sn * (R + 0.3), Z, c, sn, 0); o = m.reset(); bandeM(ku, s, 1)(o, 8 - u + 12, Z); m.put(cx + c * (R - 0.3), cy + sn * (R - 0.3), Z, -c, -sn, 0); }
      for (let d = -0.3; d <= 0.3; d += 0.3) { const o = m.reset(); o.c = ku ? lin('#2c5cb0') : lin('#b8322a'); m.put(cx + c * (R + d), cy + sn * (R + d), h, 0, 0, 1); } pts.push([cx + c * R, cy + sn * R, 0, u, c, sn]); }
    if (px) { for (let X = 0; X <= 8; X += 0.5) pts.push([X, 14.8, 0, X, 0, 1]); for (let Y = 0; Y <= 8; Y += 0.5) pts.push([14.8, Y, 0, Y, 1, 0]); plexi(m, pts); for (const [X, Y] of [[0.3, 14.8], [8, 14.8], [14.8, 8], [14.8, 0.3], [cx + R * 0.7071, cy + R * 0.7071]]) rohr(m, [X, Y, h], [X, Y, 9.6], 0.2, ALU, 0.6); } }
}, { sb: 32 });
// ---- Feuertonne: v = brennt 1 | Flacker-Bild << 1 (0–3) | Schnee 8 ----
def('sp_tonne', 44, (m, v) => { const an = v & 1, f = (v >> 1) & 3, x = 8, y = 8;
  m.cyl(x, y, 2.1, 0, 5.6, (o, u, z) => { const rib = Math.abs(z - 1.9) < 0.25 || Math.abs(z - 3.8) < 0.25; o.c = mulc(lin('#6a3e2a'), rib ? 1.25 : 0.85 + hash(Math.floor(u * 1.5), Math.floor(z * 1.5), 6201) * 0.3); if (z > 4.6) o.c = mulc(o.c, 0.6); o.sp = 0.2; if (an && !rib && hash(Math.floor(u * 0.9), Math.floor(z * 0.8), 6202) > 0.78 && z > 1 && z < 4.6) { o.c = lin('#ff8a38'); o.e = E(lin('#ff8a38'), 2.2); } }, o => { o.c = lin('#1c1410'); if (an) o.e = E(lin('#ff6a20'), 1.6); });
  if (an) { const ns = m.ns; m.ns = 1; for (let k = 0; k < 5; k++) { const a = k * 1.3 + f * 0.9, r = 0.5 + (k % 2) * 0.5, hh = 2 + ((k + f) % 3) * 0.9; m.ell(x + Math.cos(a) * r, y + Math.sin(a) * r, 5.6 + hh * 0.5, 0.75, 0.75, hh * 0.62, (o, t, p) => { const c = p < 1 ? lin('#ffe070') : lin('#ff8a38'); o.c = c; o.e = E(c, 2.8); o.noH = true; }); } for (let k = 0; k < 4; k++) { const o = m.reset(); o.c = lin('#ffd060'); o.e = E(o.c, 3); o.noH = true; o.fine = true; m.put(x + Math.sin(k * 2.1 + f) * 1.6, y + Math.cos(k * 1.7 + f) * 1.2, 9.4 + ((k * 3 + f * 2) % 5), 0.4, 0.4, 1); } m.ns = ns; m.light(x, y, 8, 44, lin('#ff9a48'), 1.2 + (f & 1) * 0.15, 'fire'); m.smoke.push([x, y, 11]); }
  for (let k = 0; k < 5; k++) { const yy = 3.2 + (k % 3) * 1.25, zz = 0.6 + Math.floor(k / 3) * 1.15; m.rod([11.6, yy + (k > 2 ? 0.6 : 0), zz], [15, yy + (k > 2 ? 0.6 : 0), zz], 0.6, (o, t, kk) => { o.c = kk < 0.06 || kk > 0.9 ? HOLZH : mulc(C.bark, 1.4); }); }
  for (const [sx, sy] of [[3.6, 10.6], [8.4, 13]]) m.cyl(sx, sy, 1.3, 0, 2.2, (o, u, z) => { o.c = mulc(C.bark, 1.2 + hash(Math.floor(u * 2), 1, 6203) * 0.5); }, (o, X, Y) => { o.c = mulc(HOLZH, 0.85 + (Math.floor(Math.hypot(X, Y) * 2.4) % 2) * 0.15); });
}, { sb: 8 });
// ---- Wärmehütte 2×1 mit Kakao-Luke und Schlittschuh-Verleih: v = (Stufe − 2) | Licht 4 | Schnee 8 ----
def('sp_huette', 62, (m, v) => { const lv = (v & 3) + 2, an = (v >> 2) & 1, x0 = 2.5, x1 = 21.5, y0 = 1.5, y1 = 9.5, wh = 8.6, rise = 4.4, ym = (y0 + y1) / 2, RT = lin('#b8322a');
  const wand = (o, u, vv) => { o.c = mulc(lin('#a8724a'), (vv % 1.35) < 0.3 ? 0.7 : 0.92 + hash(Math.floor(u / 5), Math.floor(vv / 1.35), 6301) * 0.14); if (vv < 1) o.c = lin('#6e6a62'); };
  B(m, x0, y0, 0, x1, y1, wh, wand, flat(HOLZD)); const dm = (o, u, vv) => { const row = Math.floor(u / 1.15), k = Math.floor((vv + (row % 2) * 0.9) / 1.8); o.c = mulc([lin('#5a4a3e'), lin('#4e4036'), lin('#665448')][Math.floor(hash(k, row, 6302) * 2.99)], (u % 1.15) < 0.3 ? 0.78 : 1); };
  m.roofX(x0, y0, x1, y1, wh, rise, 1.3, dm); for (const [x, nx] of [[x1, 1], [x0, -1]]) for (let Y = y0; Y <= y1; Y += m.h5) { const zt = wh + rise * (1 - Math.abs(Y - ym) / ((y1 - y0) / 2)); for (let Z = wh; Z <= zt; Z += m.h5) { const o = m.reset(); wand(o, Y, Z); if (Z > zt - 0.8) o.c = RT; m.put(x, Y, Z, nx, 0, 0); } }
  // Kakao-Luke mit Klappladen, Theke, Tassen
  quad(m, 'y', y1 + 0.05, 4, 12, 3.4, 7.2, (o, u, vv) => { o.bias = 0.3; const e = u < 0.45 || u > 7.55 || vv < 0.45 || vv > 3.35; if (e) { o.c = RT; return; } o.c = lin('#3a2a1e'); if (an) o.e = E(WARM, 1.1); if (vv < 1.4 && (u % 1.3) > 0.5) { o.c = [WHITE, RT, lin('#f0c82c')][Math.floor(u / 1.3) % 3]; if (an) o.e = E(o.c, 0.4); } });
  const ns = m.ns; schraeg(m, 3.6, y1, 12.4, y1 + 2.6, 8, 7, (o, u, vv) => { o.c = (Math.floor(u / 1.1) & 1) ? WHITE : RT; }, mulc(RT, 0.5)); m.ns = ns; B(m, 3.8, y1, 2.9, 12.2, y1 + 1.3, 3.4, flat(HOLZD), flat(HOLZH)); for (const x of [5.4, 6.6, 10.4]) { m.cyl(x, y1 + 0.7, 0.4, 3.4, 4.3, flat(WHITE, 0.4), flat(lin('#5a3a22'))); } m.steam.push([6, y1 + 0.8, 5.4]);
   tuer(m, 'y', y1 + 0.05, 15, 3.4, 7, RT, an ? 0.7 : 0); fenster(m, 'Y', y0 - 0.05, 6, 3.4, 4, 3.4, an ? 0.8 : 0, RT); fenster(m, 'Y', y0 - 0.05, 14, 3.4, 4, 3.4, an ? 0.5 : 0, RT); fenster(m, 'X', x0 - 0.05, 3.6, 3.4, 3.8, 3.4, an ? 0.8 : 0, RT);
  // Ofenrohr, Holzstapel, Bank
  rohr(m, [5, 3.6, wh + 2], [5, 3.6, wh + rise + 3], 0.5, IRON, 0.3); m.cone(5, 3.6, 0.9, 0.2, wh + rise + 3, 0.9, flat(IRON)); m.smoke.push([5, 3.6, wh + rise + 4.6]);
  for (let k = 0; k < 9; k++) { const col = k % 3, row = Math.floor(k / 3); m.rod([x0 - 2.2, y0 + 1.5 + col * 1.25 + (row % 2) * 0.5, 0.6 + row * 1.15], [x0 - 0.1, y0 + 1.5 + col * 1.25 + (row % 2) * 0.5, 0.6 + row * 1.15], 0.58, (o, t, kk) => { o.c = kk < 0.08 ? HOLZH : mulc(C.bark, 1.4); }); }
  B(m, 13.4, 11.6, 1.5, 20.6, 12.9, 2, flat(HOLZD), (o, u, vv) => { o.c = mulc(HOLZH, (vv % 0.6) < 0.2 ? 0.8 : 1); }); for (const x of [14, 20]) B(m, x - 0.3, 11.8, 0, x + 0.3, 12.7, 1.5, flat(HOLZD));
  // Schlittschuh-Verleih: offenes Regal rechts
  const rx0 = 22.4, rx1 = 30, ry0 = 2.4, ry1 = 8.2, rh = 7.8; B(m, rx0, ry0, 0, rx1, ry0 + 0.5, rh, bretter(lin('#8a5e3c'), 1.2, 6303), flat(HOLZD)); for (const x of [rx0, rx1 - 0.5]) B(m, x, ry0, 0, x + 0.5, ry1, rh - 0.6, bretter(lin('#8a5e3c'), 1.2, 6304), flat(HOLZD));
  const n2 = m.ns; schraeg(m, rx0 - 0.6, ry0 - 0.6, rx1 + 0.6, ry1 + 1.6, rh + 0.6, rh - 0.9, (o, u, vv) => { o.c = mulc(lin('#5a4a3e'), (vv % 1.1) < 0.3 ? 0.78 : 1); }, lin('#3a3028')); m.ns = 1;
  for (const z of [1.4, 4]) { B(m, rx0 + 0.5, ry0 + 0.5, z - 0.4, rx1 - 0.5, ry1 - 0.6, z, flat(HOLZD), flat(HOLZH)); for (let k = 0; k < 4; k++) { const x = rx0 + 1.6 + k * 1.6, c = (k + (z > 2 ? 1 : 0)) % 2 ? WHITE : lin('#2a2a30'); B(m, x - 0.45, ry1 - 2.6, z, x + 0.45, ry1 - 1, z + 1.5, flat(c, 0.3), flat(mulc(c, 0.8))); B(m, x - 0.45, ry1 - 1.6, z, x + 0.45, ry1 - 0.5, z + 0.7, flat(c, 0.3)); for (let d = 0; d <= 1.6; d += (m.K > 2 ? 0.2 : 0.4)) { const o = m.reset(); o.c = CHROME; o.sp = 0.9; o.noH = true; m.put(x, ry1 - 2.4 + d * 1.2, z - 0.1 + 0.05, 0, 1, 0.5); } } } m.ns = n2;
  schild2(m, 'y', ym, 12, wh + rise + 0.6, ['SKATE', 'RENTAL'], { bg: lin('#1f5a7a'), fg: EISL, rim: CREAM, glow: an ? 0.7 : 0 }); for (const x of [4, 20]) rohr(m, [x, ym, wh + rise - 0.6], [x, ym, wh + rise + 0.8], 0.3, IRON);
  if (lv >= 3) { const nn = m.ns; m.ns = 1; for (let x = x0; x <= x1; x += 2.1) lampe(m, x, y1 + 1.4, wh - 0.6 - Math.sin((x - x0) / (x1 - x0) * Math.PI) * 0.8, 0.38, [WARM, lin('#ff7a6a'), lin('#8fd0ff')][Math.round(x) % 3], an, 2.6); m.ns = nn; rohr(m, [26.4, 10.4, 0], [25.2, 9.8, 6.2], 0.2, HOLZH); B(m, 24.6, 9.6, 5.2, 25.8, 9.9, 7, flat(ALU, 0.5)); }
  if (lv >= 4) { for (const x of [3, 21]) { m.cyl(x, 11.4, 0.9, 0, 1.8, (o, u, z) => { o.c = mulc(lin('#b5623c'), z > 1.3 ? 1.15 : 0.9); }, flat(P.erde)); m.cone(x, 11.4, 1.1, 0.1, 1.8, 3.6, (o, t, k) => { o.c = mulc(C.needle2, 0.9 + hash(Math.floor(t * 4), Math.floor(k * 5), 6305) * 0.6); }); } }
  if (an) { m.light(8, 12, 5, 40, WARM, 0.9, 'lamp'); m.light(26, 9, 5, 26, WARM, 0.5, 'lamp'); } m.door = [1.05, 1.05];
}, { fw: 2, sb: 8 });
// ---- Kältehaus: v = Licht 1 | Schnee 2 | Lüfter-Bild 4 ----
def('sp_kaelte', 56, (m, v) => { const an = v & 1, fr = (v >> 2) & 1, x0 = 2, x1 = 12, y0 = 2, y1 = 10, wh = 9;
  B(m, x0, y0, 0, x1, y1, wh, (o, u, vv) => { o.c = mulc(vv > wh - 2.2 ? EISB : lin('#d9e0e4'), (u % 2) < 0.3 ? 0.8 : 1); o.sp = 0.35; o.sh = 22; if (vv < 1.4) o.c = BETOND; }, (o, u, vv) => { o.c = mulc(lin('#6a6e76'), 0.9 + hash(Math.floor(u), Math.floor(vv), 6401) * 0.15); });
  tuer(m, 'y', y1 + 0.05, 3.2, 3, 6.6, lin('#3e7a96'), 0); quad(m, 'y', y1 + 0.06, 7.4, 10.6, 3, 6.4, (o, u, vv) => { o.bias = 0.3; const d = Math.abs(u - 1.6) - (2.9 - vv) * 0.52; if (vv < 0.3 || vv > 3 || d > 0) { o.skip = true; return; } o.c = d > -0.35 || vv < 0.6 ? BLACK : lin('#f0c82c'); if (Math.abs(u - 1.6) < 0.2 && vv > 1 && vv < 2.2) o.c = BLACK; });
  txt(m, 'y', y1 + 0.08, 7, wh - 2.9, 'ICE PLANT', 0.5, lin('#1f5a7a'), 0); txt(m, 'Y', y0 - 0.08, 7, wh - 2.1, 'ICE PLANT', 0.5, WHITE, 0); fenster(m, 'Y', y0 - 0.05, 4.4, 3.2, 5, 3, an ? 0.8 : 0, lin('#3e7a96'));
  for (const cx of [4.6, 9.4]) { m.cyl(cx, 6, 1.9, wh, wh + 1.5, flat(ALUD, 0.5), (o, X, Y) => { const d = Math.hypot(X, Y), a = Math.atan2(Y, X) + fr * 0.6; o.c = d > 1.5 ? ALU : (Math.floor(a / TAU * 8 + 8) & 1) ? lin('#2a2c33') : lin('#4a4e58'); if (d < 0.4) o.c = ALU; }); }
  // Rohre zum Eis (vereist), Ventilrad, Ausgleichsbehälter
  for (let k = 0; k < 3; k++) { const y = 3.4 + k * 1.9; m.poly([[x1, y, 6.4 - k * 1.6], [x1 + 1.8, y, 6.4 - k * 1.6], [x1 + 1.8, y, 1], [x1 + 1.8, 15.5, 1]], 0.5, (o, t, kk) => { o.c = k === 1 ? lin('#c8342c') : mixc(lin('#8fb8d0'), EISL, 0.3 + hash(Math.floor(kk * 9), k, 6402) * 0.6); o.sp = 0.5; }); }
  m.cyl(x1 + 1.8, 9, 0.9, 1.4, 1.7, flat(lin('#c8342c')), (o, X, Y) => { const d = Math.hypot(X, Y); o.c = d > 0.6 || Math.abs(X) < 0.15 || Math.abs(Y) < 0.15 ? lin('#c8342c') : IRON; }); m.cyl(14, 4, 1.4, 0, 6.4, (o, u, z) => { o.c = mulc(WHITE, (Math.abs(z - 2) < 0.3 || Math.abs(z - 5) < 0.3) ? 0.7 : 1); o.sp = 0.5; }, flat(WHITE)); kugel(m, 14, 4, 6.4, 1.38, flat(WHITE, 0.5));
  m.steam.push([4.6, 6, wh + 2.4]); if (an) m.light(4.6, 12.5, 6, 30, KALT, 0.7, 'lamp'); lampe(m, 4.7, y1 + 0.5, 7.4, 0.5, KALT, an, 2.4); m.door = [0.3, 1.05];
}, { sb: 2 });
// ---- Eismaschine „Frosty“: v = Fahrer 1 | Licht 2 | Blinklicht-Bild 4. Fährt nach +X, Mitte (8, 8) ----
def('sp_frosty', 44, (m, v) => { const fa = v & 1, an = (v >> 1) & 1, bl = (v >> 2) & 1, y0 = 4.4, y1 = 11.6, TE = lin('#2f9a9a');
  for (const x of [3.6, 11.6]) for (const y of [y0 + 0.2, y1 - 0.2]) m.ell(x, y, 1.6, 1.6, 0.75, 1.6, (o, t, p, X, Y, Z) => { const d = Math.hypot(X - x, Z - 1.6); o.c = d < 0.7 ? CHROME : TYRE; o.sp = d < 0.7 ? 0.8 : 0.1; });
  B(m, 1.6, y0 + 0.5, 1.2, 14.4, y1 - 0.5, 3.2, (o, u, vv) => { o.c = vv > 1.4 ? TE : lin('#3a3e46'); o.sp = 0.3; }, flat(lin('#4a4e58')));
  // Schneetank vorne
  B(m, 7.6, y0, 3.2, 14.4, y1, 8.2, (o, u, vv, X, Y, Z, f) => { o.c = vv > 3.6 ? WHITE : vv > 3 ? TE : WHITE; o.sp = 0.4; o.sh = 26; if (vv < 0.5) o.c = TE; }, (o, u, vv) => { o.c = mulc(WHITE, (u < 0.5 || u > 6.3 || vv < 0.5 || vv > 6.7) ? 0.8 : 1); if (Math.abs(u - 3.4) < 0.2) o.c = lin('#cfd4d8'); });
  for (const f of ['y', 'Y']) txt(m, f, f === 'y' ? y1 + 0.04 : y0 - 0.04, 11, 4.3, 'FROSTY', 0.5, TE, 0);
  bild(m, 'x', 14.45, 8, 4.4, ['k...k', '.....', 'k...k', '.kkk.'], { k: lin('#1f5a7a') }, 0.6); for (const y of [5.4, 10.6]) lampe(m, 14.5, y, 3.9, 0.5, lin('#fff3c4'), an, 2.6);
  // Fahrerstand hinten, Lenkrad, Sitz
  B(m, 2, y0 + 0.4, 3.2, 7.6, y1 - 0.4, 5.2, (o, u, vv) => { o.c = TE; if (vv > 1.5) o.c = WHITE; o.sp = 0.3; }, flat(lin('#4a4e58'))); B(m, 2.2, 6.6, 5.2, 3.4, 9.4, 8, flat(lin('#2a2a30')), flat(lin('#3a3a42'))); B(m, 3.4, 6.6, 5.2, 5.6, 9.4, 5.9, flat(lin('#2a2a30')), flat(lin('#3a3a42'))); rohr(m, [7.4, 8, 5.2], [6.6, 8, 7.4], 0.2, IRON); m.cyl(6.5, 8, 0.9, 7.4, 7.6, flat(IRON), flat(lin('#3a3a42')));
  if (fa) mensch(m, 4.4, 8, 4.4, 1, 0, { sitz: 1, hemd: lin('#d8322a'), haut: HAUT[1], haar: HAAR[0], hut: TE, hose: lin('#3e5a84') });
  // Hobel-Schlitten hinten, Wasserrohr, Blinklicht
  B(m, 0.2, y0 - 0.2, 0.3, 2, y1 + 0.2, 1.8, flat(lin('#3a3e46'), 0.4), flat(lin('#565c66'))); for (let y = y0; y <= y1; y += m.h5) { const o = m.reset(); o.c = lin('#8fd0ff'); o.sp = 0.9; o.noH = true; m.put(0.1, y, 0.4, -1, 0, 0.3); } rohr(m, [1, y0, 1.8], [1, y1, 1.8], 0.24, ALU, 0.6);
  rohr(m, [2.4, y1 - 0.8, 5.2], [2.4, y1 - 0.8, 9.6], 0.16, IRON); m.ell(2.4, y1 - 0.8, 10, 0.6, 0.6, 0.6, o => { o.c = AMBER; o.e = E(AMBER, bl ? 3.2 : 0.6); o.noH = true; }); if (bl) m.light(2.4, y1 - 0.8, 10, 26, AMBER, 0.8, 'lamp'); if (an) m.light(18, 8, 4, 30, lin('#fff3c4'), 0.8, 'lamp');
});

// =====================================================================================================================
// Eishalle „Frostlight Arena“: Dach-Kachel. Das Gewölbe läuft entlang X, die Spannweite liegt quer (Y): Kachel i von n.
// v = i | (n − 3) << 3 | Wand −X << 6 | Wand +X << 8 | Wand −Y << 10 | Wand +Y << 12 (je 0 keine, 1 voll, 2 Sockel) | nur Binder 16384 | Schnee 32768 | Licht 65536 | Schrift 131072 | Binder ohne Bogen (nur Wände) 262144
// Haut = geschlossene Dachhaut + Wände; Binder = Leimholz-Bögen, Pfetten, Hängelampen + Wände (hinten voll, vorne Sockel) – das sieht man, wenn die Haut ausgeblendet ist.
// =====================================================================================================================
const HALLE = { H0: 24, rise: n => 5 + 2.6 * n };
function hallZ(t, n) { return HALLE.H0 + HALLE.rise(n) * Math.sin(Math.PI * cl(t / (n * 16), 0, 1)); }
function hallWand(m, f, pl0, pl1, a0, a1, zf, voll, an, schrift, innenF) { const sock = voll === 2, DK = lin('#3e7a96');
  const mat = aussen => (o, u, vv, a, Z) => { o.sp = 0.3; o.sh = 22; if (sock) { o.c = vv < 0.8 ? lin('#f0d040') : vv > 1.7 ? TEAL : WHITE; return; } if (vv < 7) { o.c = mulc(BETON, 0.9 + hash(Math.floor(u / 4), Math.floor(vv / 2.3), 6501) * 0.12); if ((u % 4) < 0.3 || (vv % 2.3) < 0.25) o.c = mulc(o.c, 0.84); if (vv > 6.3) o.c = DK; return; }
    if (vv > 12 && vv < 18 && (u % 4) > 0.7 && aussen !== 2) { o.c = vv > 15 ? GLASL : GLAS; o.sp = 0.8; if (an) o.e = E(aussen ? KALT : WARM, aussen ? 0.9 : 0.5); return; } o.c = mulc(aussen ? lin('#e4ecf0') : lin('#c9d6de'), (u % 4) < 0.3 ? 0.8 : 1); if (vv > HALLE.H0 - 1.6 && vv <= HALLE.H0) o.c = EISB; if (vv > HALLE.H0) o.c = ((u % 4) < 0.7 || ((vv - HALLE.H0) % 5) < 0.6) ? lin('#a8845a') : (an ? GLASL : lin('#a9cfe0')); if (vv > HALLE.H0 && an && (u % 4) >= 0.7 && ((vv - HALLE.H0) % 5) >= 0.6) o.e = E(WARM, 0.7); };
  const yF = f === 'y' || f === 'Y', aus = f, inn = innenF;
  for (let a = a0; a <= a1 + 1e-6; a += m.h5) { const zt = sock ? 2.2 : zf(a); for (let Z = 0; Z <= zt + 1e-6; Z += m.h5) { let o = m.reset(); mat(1)(o, a - a0 + (yF ? 0 : a0), Z, a, Z); const nA = aus === 'y' || aus === 'x' ? 1 : -1; if (yF) m.put(a, nA > 0 ? pl1 : pl0, Z, 0, nA, 0); else m.put(nA > 0 ? pl1 : pl0, a, Z, nA, 0, 0);
      o = m.reset(); mat(0)(o, a - a0 + (yF ? 0 : a0), Z, a, Z); if (yF) m.put(a, nA > 0 ? pl0 : pl1, Z, 0, -nA, 0); else m.put(nA > 0 ? pl0 : pl1, a, Z, -nA, 0, 0); }
    for (let d = pl0; d <= pl1 + 1e-6; d += (m.K > 2 ? 0.2 : 0.4)) { const o = m.reset(); o.c = sock ? TEAL : EISB; if (yF) m.put(a, d, zt, 0, 0, 1); else m.put(d, a, zt, 0, 0, 1); } }
  if (schrift && !sock) { const ac = (a0 + a1) / 2; brett(m, aus, (aus === 'y' || aus === 'x') ? pl1 + 0.06 : pl0 - 0.06, ac, 7.6, ['FROST', 'LIGHT', 'ARENA'], { sc: 0.5, bg: NAVY, fg: [EISL, lin('#ffe9a0'), EISL], rim: EISB, glow: an ? 0.9 : 0 });
    brett(m, inn, (inn === 'y' || inn === 'x') ? pl1 + 0.06 : pl0 - 0.06, ac, 9, ['GO', 'FROST', 'LIGHTS'], { sc: 0.5, bg: WHITE, fg: [lin('#c8342c'), lin('#1f6a8a'), lin('#1f6a8a')], rim: EISB }); } }
def('sp_dach', 70, (m, v) => { const i = v & 7, n = ((v >> 3) & 7) + 3, wA = (v >> 6) & 3, wB = (v >> 8) & 3, w0 = (v >> 10) & 3, w1 = (v >> 12) & 3, bind = (v >> 14) & 1, an = (v >> 16) & 1, sch = (v >> 17) & 1, S = n * 16, t0 = i * 16, zf = Y => hallZ(t0 + Y, n), sl = Y => HALLE.rise(n) * Math.PI / S * Math.cos(Math.PI * (t0 + Y) / S);
  if (!bind) { const DH = lin('#5f8fa8'), DH2 = lin('#6fa0b8'); for (let Y = 0; Y <= 16 + 1e-6; Y += 0.34) { const z = zf(Y), s = sl(Y), t = t0 + Y, mid = Math.abs(t - S / 2); for (let X = 0; X <= 16 + 1e-6; X += 0.4) { const o = m.reset(), seam = (X % 4) < 0.35; if (mid < 3.2 && (X % 8) > 1.2) { o.c = mixc(lin('#bfe0ee'), WHITE, 0.3); o.sp = 0.8; o.sh = 50; if (an) o.e = E(WARM, 0.8); } else { o.c = mulc(seam ? DH : DH2, 0.92 + hash(Math.floor(X / 4), Math.floor(t / 3), 6511) * 0.12); o.sp = 0.45; o.sh = 26; if (mid < 4) o.c = mulc(DH, 0.8); }
        m.put(X, Y, z, 0, -s, 1); } }
    if (w0 && i === 0) for (let X = 0; X <= 16; X += m.h5) for (let d = 0; d <= 1; d += m.h5) { const o = m.reset(); o.c = WHITE; m.put(X, -0.6, HALLE.H0 - d, 0, -1, 0); const o2 = m.reset(); o2.c = lin('#5f8fa8'); m.put(X, -0.3 - d * 0.3, HALLE.H0 + 0.2, 0, -0.6, 1); }
    if (w1 && i === n - 1) for (let X = 0; X <= 16; X += m.h5) for (let d = 0; d <= 1; d += m.h5) { const o = m.reset(); o.c = WHITE; m.put(X, 16.6, HALLE.H0 - d, 0, 1, 0); const o2 = m.reset(); o2.c = lin('#5f8fa8'); m.put(X, 16.3 + d * 0.3, HALLE.H0 + 0.2, 0, 0.6, 1); } }
  else if (!(v & 262144)) { const ns = m.ns; m.ns = 1; for (let Y = 0; Y <= 16 + 1e-6; Y += 0.3) { const z = zf(Y), s = sl(Y); for (let d = 0; d <= 1.5; d += m.h5) for (const sx of [1, -1]) { const o = m.reset(); o.c = mulc(HOLZH, 0.9 + (Math.floor((t0 + Y) / 3) & 1) * 0.1); o.noH = true; m.put(8 + sx * 0.5, Y, z - 0.3 - d, sx, 0, 0); } for (let X = 7.5; X <= 8.5; X += m.h5) { const o = m.reset(); o.c = mulc(HOLZH, 1.1); o.noH = true; m.put(X, Y, z - 0.3, 0, -s, 1); const o2 = m.reset(); o2.c = mulc(HOLZD, 0.9); o2.noH = true; m.put(X, Y, z - 1.8, 0, s, -1); } }
    for (const Y of [0.2, 8]) { const z = zf(Y) - 0.5; rohr(m, [0, Y, z], [16, Y, z], 0.26, ALUD, 0.5); } const zl = zf(8) - 5.5; rohr(m, [8, 8, zf(8) - 1.8], [8, 8, zl + 0.8], 0.12, IRON); m.cone(8, 8, 0.3, 1.5, zl - 0.4, 1.2, flat(lin('#2f5a6a'), 0.4)); m.ell(8, 8, zl - 0.5, 1, 1, 0.5, o => { o.c = WHITE; o.e = E(KALT, an ? 3 : 0.3); o.noH = true; }); if (an) m.light(8, 8, zl - 2, 70, KALT, 0.9, 'lamp'); m.ns = ns; }
  const vA = bind ? wA : wA ? 1 : 0; if (wA) hallWand(m, 'X', 0, 0.8, 0, 16, zf, wA, an, sch && wA === 1, 'x'); if (wB) hallWand(m, 'x', 15.2, 16, 0, 16, zf, wB, an, sch && wB === 1, 'X');
  if (w0 && i === 0) hallWand(m, 'Y', 0, 0.8, 0, 16, () => HALLE.H0, w0, an, sch && w0 === 1, 'y'); if (w1 && i === n - 1) hallWand(m, 'y', 15.2, 16, 0, 16, () => HALLE.H0, w1, an, sch && w1 === 1, 'Y');
}, { sb: 32768 });

// =====================================================================================================================
// Mannschaftsbus: v = Verein/Stil (0–3) | Licht 4 | Tür offen 8 | Schnee 16 | Wimpel-Bild 32. Fährt nach +X, Mitte (8, 8), 32 lang
// =====================================================================================================================
def('sp_bus', 52, (m, v) => { const st = v & 3, an = (v >> 2) & 1, auf = (v >> 3) & 1, wf = (v >> 5) & 1, V = VEREIN[st], T = VF[V.f], tc = T.c, t2 = T.c2, x0 = -8, x1 = 24, y0 = 3.8, y1 = 12.2, zf = 1.8, zt = 11.2, L = x1 - x0;
  for (const x of [-2.4, 17.6]) for (const y of [y0 + 0.3, y1 - 0.3]) m.ell(x, y, 1.75, 1.75, 0.8, 1.75, (o, t, p, X, Y, Z) => { const d = Math.hypot(X - x, Z - 1.75); o.c = d < 0.85 ? CHROME : TYRE; o.sp = d < 0.85 ? 0.8 : 0.1; });
  const seite = (o, u, vv, f) => { const z = vv + zf; o.sp = 0.4; o.sh = 28; o.c = CREAM; const welle = 5.2 + Math.sin(u / L * Math.PI) * 0.5; if (z < 2.6) o.c = lin('#3a3e46'); else if (z < welle - 0.9) o.c = CREAM; else if (z < welle) o.c = tc; else if (z < welle + 0.45) o.c = t2 === CREAM ? WHITE : t2; else o.c = WHITE;
    if (z > 6.3 && z < 9.6 && u > 1.6 && u < L - 4.6) { const k = Math.floor((u - 1.6) / 3.2), fu = (u - 1.6) - k * 3.2; if (fu > 0.45) { o.c = z > 8.2 ? GLASL : GLAS; o.sp = 0.85; o.sh = 50; if (an) o.e = E(WARM, 0.55); const kopf = hash(k, f === 'y' ? 1 : 2, 6601 + st); if (kopf > 0.3 && Math.hypot(fu - 1.8, z - 7.2) < 0.85) { o.c = z > 7.5 ? HAAR[Math.floor(kopf * 5.9)] : HAUT[Math.floor(kopf * 3.9)]; o.e = an ? E(o.c, 0.3) : null; } else if (kopf > 0.3 && z < 6.9 && Math.abs(fu - 1.8) < 1.1) { o.c = tc; o.e = an ? E(tc, 0.3) : null; } } } };
  B(m, x0, y0, zf, x1, y1, zt, (o, u, vv, X, Y, Z, f) => { if (f === 'y') seite(o, X - x0, vv, 'y'); else if (f === 'Y') seite(o, X - x0, vv, 'Y'); else { const z = vv + zf, a = Y - y0; o.c = z < 2.6 ? lin('#3a3e46') : z < 4.6 ? CREAM : z < 5.2 ? tc : WHITE; o.sp = 0.4;
      if (f === 'x') { if (z > 5.6 && z < 9.6 && a > 0.6 && a < 7.8) { o.c = z > 8 ? GLASL : GLAS; o.sp = 0.9; if (an) o.e = E(WARM, 0.4); if (Math.abs(a - 4.2) < 0.15) o.c = IRON; } if (z < 4.2 && z > 2.9 && (a < 1.9 || a > 6.5)) { o.c = lin('#fff3c4'); o.e = E(lin('#fff3c4'), an ? 3 : 0.4); } if (z < 4 && z > 3 && a > 2.6 && a < 5.8) o.c = (Math.floor(a * 2.4) & 1) ? CHROME : IRON2; if (z < 2.5) { o.c = CHROME; o.sp = 0.9; } }
      else { if (z > 6.6 && z < 9.4 && a > 1.2 && a < 7.2) { o.c = GLAS; o.sp = 0.9; if (an) o.e = E(WARM, 0.3); } if (z < 4.4 && z > 3.2 && (a < 1.5 || a > 6.9)) { o.c = lin('#d8281e'); o.e = E(lin('#d8281e'), an ? 2.2 : 0.4); } if (z < 2.5) { o.c = CHROME; o.sp = 0.9; } } } },
    (o, u, vv) => { o.c = mulc(WHITE, (u < 0.6 || u > L - 0.6 || vv < 0.6 || vv > 7.8) ? 0.82 : 0.98); o.sp = 0.4; if (Math.abs(u - L / 2) < 5 && Math.abs(vv - 4.2) < 1.6) o.c = lin('#cfd4d8'); });
  // Tür vorne rechts (+Y-Seite)
  quad(m, 'y', y1 + 0.03, 18.6, 22, zf + 0.6, 9.8, (o, u, vv) => { o.bias = 0.3; const e = u < 0.35 || u > 3.05 || vv < 0.35 || vv > 7.05 || Math.abs(u - 1.7) < 0.18; if (auf) { o.c = e ? IRON : lin('#2a2420'); if (!e && an) o.e = E(WARM, 0.8); if (!e && vv < 1.2) o.c = lin('#5a5e66'); return; } o.c = e ? IRON : vv > 3.2 ? GLAS : CREAM; if (!e && vv > 3.2 && an) o.e = E(WARM, 0.5); });
  if (auf) B(m, 18.8, y1, 0.6, 21.8, y1 + 1.2, 1.2, flat(IRON2), flat(lin('#6a6e76')));
  // Vereinsname auf beiden Seiten, Ziel-Kasten vorne
  const name = V.name, sc = breite(name, 1) <= L - 8 ? 1 : 0.5; for (const f of ['y', 'Y']) txt(m, f, f === 'y' ? y1 + 0.05 : y0 - 0.05, f === 'y' ? 6.5 : 9.5, sc === 1 ? 2.6 : 2.9, name, sc, tc === CREAM ? lin('#b8322a') : (st === 2 ? lin('#f4e9c8') : tc), 0);
  if (st === 2) for (const f of ['y', 'Y']) quad(m, f, f === 'y' ? y1 + 0.04 : y0 - 0.04, -1, 15, 2.7, 5.9, (o, u, vv) => { o.c = tc; o.bias = 0.3; });
  if (st === 2) for (const f of ['y', 'Y']) txt(m, f, f === 'y' ? y1 + 0.06 : y0 - 0.06, 7, 3.1, name, 0.5, lin('#ffe9a0'), 0);
  B(m, x1 - 0.4, y0 + 1.6, zt - 1.5, x1 + 0.3, y1 - 1.6, zt - 0.1, flat(BLACK), flat(BLACK)); quad(m, 'x', x1 + 0.34, y0 + 2.4, y1 - 2.4, zt - 1.1, zt - 0.6, (o, u, vv) => { if ((u % 1.2) < 0.4) { o.skip = true; return; } o.c = AMBER; o.e = E(AMBER, an ? 2 : 0.6); o.bias = 0.4; });
  // Dachgepäck: Taschen, Ballnetz · Wimpel vorne
  const ns = m.ns; for (const X of [-4, 12]) rohr(m, [X, y0 + 1, zt], [X, y0 + 1, zt + 0.9], 0.14, CHROME); rohr(m, [-4, y0 + 1, zt + 0.9], [12, y0 + 1, zt + 0.9], 0.14, CHROME); rohr(m, [-4, y1 - 1, zt + 0.9], [12, y1 - 1, zt + 0.9], 0.14, CHROME); for (const X of [-4, 12]) rohr(m, [X, y1 - 1, zt], [X, y1 - 1, zt + 0.9], 0.14, CHROME);
  for (let k = 0; k < 5; k++) m.ell(-2.4 + k * 2.6, 8 + (k % 2 ? 1.1 : -1), zt + 1, 1.25, 1.5, 0.95, (o, t, p) => { o.c = k % 3 === 0 ? tc : k % 3 === 1 ? lin('#3a3e46') : t2; if (p < 0.5) o.c = mulc(o.c, 1.15); o.sp = 0.15; });
  m.ell(10, 8, zt + 1.2, 1.5, 1.9, 1.2, (o, t, p) => { o.c = st === 1 ? ((Math.floor(t * 3) & 1) ? lin('#8a4a22') : lin('#a05a2c')) : (Math.floor(t * 3) + Math.floor(p * 4)) % 2 ? WHITE : (st === 3 ? BLACK : lin('#cfd4d8')); });
  m.ns = 1; rohr(m, [x1 - 1, y1 - 0.6, zt], [x1 - 1, y1 - 0.6, zt + 5], 0.16, CHROME); for (let u = 0; u <= 4.4; u += (m.K > 2 ? 0.2 : 0.4)) for (let w = 0; w <= 2.6 * (1 - u / 4.6); w += (m.K > 2 ? 0.2 : 0.4)) { const o = m.reset(); o.c = u < 1.3 ? t2 : tc; o.noH = true; const y = y1 - 0.6 + Math.sin(u * 1.5 + wf * 2.4) * 0.4; m.put(x1 - 1.3 - u, y, zt + 4.9 - w * 0.5 - (2.6 * (1 - u / 4.6) - w) * 0.5, 0, 1, 0.2); m.put(x1 - 1.3 - u, y, zt + 4.9 - w * 0.5 - (2.6 * (1 - u / 4.6) - w) * 0.5, 0, -1, 0.2); } m.ns = ns;
  for (const [y, f] of [[y1 + 0.1, 1], [y0 - 0.1, -1]]) { rohr(m, [x1 - 2.4, y, 8.6], [x1 - 2.4, y + f * 1.2, 8.6], 0.12, IRON); B(m, x1 - 2.7, y + f * 1.2 - 0.2, 8, x1 - 2.1, y + f * 1.2 + 0.2, 9.4, flat(CHROME, 0.9)); }
  if (an) { m.light(x1 + 8, 8, 3.5, 40, lin('#fff3c4'), 1, 'lamp'); m.light(8, 8, 8, 30, WARM, 0.35, 'lamp'); }
}, { sb: 16 });

// =====================================================================================================================
// Plakat: v = Träger (0 Aufsteller, 1 Plakatwand auf Pfosten) | Motiv << 2 (0 Fußball, 1 Football, 2 Baseball, 3 Eishockey, 4 Kegeln, 5 Konzert, 6 Wettbewerb, 7 Globus) | Schnee 32
// =====================================================================================================================
const PLK = [{ a: 'SUN', b: '3PM', f: 0, p: ['.kwk.', 'kwwwk', 'wwkww', 'kwwwk', '.kwk.'] }, { a: 'FRI', b: '7PM', f: 9, p: ['.bbb.', 'bbwbb', 'bwwwb', 'bbwbb', '.bbb.'] }, { a: 'SAT', b: '2PM', f: 8, p: ['...ww', '..hww', '.h...', 'h....', 'h....'] }, { a: 'SAT', b: '6PM', f: 1, p: ['....h', '...h.', '..h..', 'hhh..', '.kkk.'] },
  { a: 'THU', b: '8PM', f: 4, p: ['..w..', '.wrw.', '..w..', '.www.', '.www.'] }, { a: 'LIVE', b: '8PM', f: 13, p: ['..kkk', '..k.k', '..k.k', 'kkk.k', 'kk.kk'] }, { a: 'COOK', b: 'OFF', f: 12, p: ['.w.w.', '.....', 'kkkkk', 'kkkkk', '.kkk.'] }, { a: 'CUP', b: 'LIVE', f: 14, p: ['.bgb.', 'bggbb', 'bbbgb', 'bgbbb', '.bbb.'] }];
def('sp_plakat', 56, (m, v) => { const tr = v & 1, D = PLK[(v >> 2) & 7], T = VF[D.f], tc = T.c, t2 = T.c2, y = 8, z0 = tr ? 5.5 : 1.2, w = 13.4, h = 21.4, x0 = 8 - w / 2, PAP = lin('#f2ead2'), H = h - 1;
  if (tr) { for (const x of [x0 + 1, x0 + w - 1]) B(m, x - 0.45, y - 0.45, 0, x + 0.45, y + 0.45, z0 + h + 0.6, (o, u, vv) => { o.c = mulc(HOLZD, 0.9 + hash(1, Math.floor(vv), 6701) * 0.2); }); const ns = m.ns; schraeg(m, x0 - 0.8, y - 1.5, x0 + w + 0.8, y + 1.5, z0 + h + 1.6, z0 + h + 0.8, (o, u, vv) => { o.c = mulc(lin('#5a4a3e'), (vv % 1) < 0.3 ? 0.78 : 1); }, lin('#3a3028')); m.ns = ns; }
  else { for (const x of [x0 + 1.2, x0 + w - 1.2]) { rohr(m, [x, y, z0 + 3], [x, y - 2.8, 0], 0.26, HOLZD, 0.1); rohr(m, [x, y, z0 + 3], [x, y + 2.8, 0], 0.26, HOLZD, 0.1); } }
  B(m, x0, y - 0.35, z0, x0 + w, y + 0.35, z0 + h, flat(HOLZ), flat(HOLZD));
  for (const f of ['y', 'Y']) { const pl = y + (f === 'y' ? 0.38 : -0.38), p2 = pl + (f === 'y' ? 0.03 : -0.03); quad(m, f, pl, x0 + 0.5, x0 + w - 0.5, z0 + 0.5, z0 + h - 0.5, (o, u, vv) => { o.bias = 0.3; o.c = vv > H - 6.6 ? tc : PAP; if (vv > H - 6.9 && vv <= H - 6.6) o.c = t2; if (u < 0.3 || u > w - 1.3 || vv < 0.3 || vv > H - 0.3) o.c = mulc(PAP, 0.86); });
    txt(m, f, p2, 8, z0 + h - 6.3, D.a, 1, tc === CREAM || T.n === 'senfgelb' || T.n === 'himmel' ? lin('#2a2420') : WHITE, 0); bild(m, f, p2, 8, z0 + 9.9, D.p, { k: lin('#2a2420'), w: tr || D.p ? lin('#fdfbf2') : WHITE, b: lin('#8a4a22'), h: lin('#b07a3c'), r: lin('#c8342c'), g: lin('#3fa05a') }, 0.8);
    txt(m, f, p2, 8, z0 + 4.2, D.b, 1, lin('#2a2420'), 0); txt(m, f, p2, 8, z0 + 1, 'FOGWICK', 0.5, tc === CREAM ? lin('#b8322a') : mulc(tc, 0.8), 0); }
}, { sb: 32 });

// =====================================================================================================================
// Wandbild (Traum der Malerin): v = Motiv (0–7) | Seite 8 (0 = Wand +Y bei y = 16,2 · 1 = Wand +X bei x = 16,2). 15 breit, 11 hoch ab z = 1,5
// 0 Nebeltal · 1 Laternen-Nacht · 2 Rovers · 3 Kassette · 4 Kürbisfeld · 5 Dampfzug · 6 Komet · 7 Wappen FOGWICK 1985
// =====================================================================================================================
const WB = { W: 30, H: 22 }, wc = h => lin(h), dsc = (u, v, cx, cy, r) => Math.hypot(u - cx, v - cy) < r;
function gly(u, v, x0, y0, str) { const T = zeilen(str), ci = Math.floor(u - x0), ri = 4 - Math.floor(v - y0); return ci >= 0 && ci < T.W && ri >= 0 && ri < 5 && T.r[ri][ci] === '#'; }
const MOTIV = [
  (u, v) => { if (v > 13) { const k = (v - 13) / 9; if (dsc(u, v, 21, 16.5, 3.2)) return wc('#fff0b0'); return mixc(wc('#f6c078'), wc('#f08a6a'), k); } const h1 = 9 + Math.sin(u * 0.32) * 2.2 + Math.sin(u * 0.9) * 0.6, h2 = 5.5 + Math.sin(u * 0.25 + 2) * 1.8; if (v > h1) return wc('#f6d8a0'); if (Math.floor(v) === 7 || Math.floor(v) === 3) return (Math.sin(u * 0.7 + v) > -0.3) ? wc('#f4f0e6') : (v > h2 ? wc('#5a8a5a') : wc('#3f6e44'));
    if (v > h2) return wc('#5a8a5a'); const hx = (Math.floor(u / 5) * 5 + 2), hy = 1.5; if (u >= hx && u < hx + 2.6 && v >= hy && v < hy + 2.6 - Math.abs(u - hx - 1.3) * 0.9 + 1) return (Math.floor(u) === hx + 1 && Math.floor(v) === 2) ? wc('#ffd870') : wc('#b8503c'); return wc('#3f6e44'); },
  (u, v) => { if (v < 3) return (Math.floor(u / 2) + Math.floor(v)) % 2 ? wc('#4a4658') : wc('#5a566a'); if (Math.abs(u - 9) < 0.6 && v < 14) return wc('#1c1a24'); if (dsc(u, v, 9, 15.5, 1.9)) return wc('#fff0a0'); if (dsc(u, v, 9, 15.5, 4.4)) return wc('#6a6890'); if (u > 8 && u < 10 && v >= 17.4 && v < 18.4) return wc('#1c1a24');
    if (hash(Math.floor(u), Math.floor(v), 6801) > 0.94 && v > 8) return wc('#fff6d0'); if (u > 17 && u < 27 && v < 9 - Math.abs(u - 22) * 0.5 + 2) return (Math.floor(u) % 3 === 0 && Math.floor(v) % 3 === 1) ? wc('#ffd870') : wc('#2a2840'); return wc('#34325a'); },
  (u, v) => { const T = VF[0]; if (dsc(u, v, 15, 11, 5.2)) { const a = Math.floor(Math.atan2(v - 11, u - 15) / Math.PI * 3 + 3), d = Math.hypot(u - 15, v - 11); return d > 4.4 ? wc('#22222a') : (d < 1.6 || ((a + Math.floor(d / 1.6)) & 1)) ? wc('#f4f1e8') : wc('#22222a'); } if (v < 6.5 && u > 2 && u < 28) return gly(u, v, 3.5, 0.8, 'ROVERS') ? wc('#f4f1e8') : wc('#6a1a24'); return (Math.floor((u + v) / 3.2) & 1) ? wc('#8e2430') : wc('#f2efe6'); },
  (u, v) => { if (u < 3 || u > 27 || v < 3 || v > 19) return (Math.floor((u - v) / 2.5) & 1) ? wc('#ff4fa6') : wc('#3fd8f0'); if (v > 12 && v < 17.5 && u > 5 && u < 25) return Math.floor(v) === 14 ? wc('#e0509a') : Math.floor(v) === 15 ? wc('#f0c82c') : wc('#f4f1e8'); for (const cx of [10, 20]) { if (dsc(u, v, cx, 8, 1.1)) return wc('#f4f1e8'); if (dsc(u, v, cx, 8, 2.6)) return wc('#2a2430'); } if (v > 6.4 && v < 9.6 && u > 12 && u < 18) return wc('#6a5a4a'); return wc('#efe3c4'); },
  (u, v) => { if (v > 12) { if (dsc(u, v, 6, 18, 2)) return wc('#fff6d0'); return wc('#7ab4dc'); } if (v > 10.5) return wc('#4a7a3c'); for (const [cx, cy, r] of [[7, 5, 3.6], [16, 6, 4.4], [24.5, 4.6, 3.2]]) { if (Math.abs(u - cx) < 0.6 && v > cy + r - 0.6 && v < cy + r + 1.2) return wc('#3f6e2c'); const d = Math.hypot((u - cx) * 0.85, v - cy); if (d < r) return (Math.abs(Math.abs(u - cx) - r * 0.5) < 0.45) ? wc('#b85a14') : wc('#e07a1e'); } return (Math.floor(u * 0.5 + v) & 1) ? wc('#5a8a3c') : wc('#4e7c34'); },
  (u, v) => { if (v < 4) return wc('#4a7a8a'); if (v < 9) { const k = (u % 6) - 3; return (Math.abs(k) < 2 && v < 8.2 - k * k * 0.5) ? wc('#bfd8e4') : wc('#8a6a56'); } if (v < 10) return wc('#5a4636'); if (u > 6 && u < 13 && v < 13.4) return (dsc(u, v, 8, 10.4, 0.9) || dsc(u, v, 11, 10.4, 0.9)) ? wc('#1c1a24') : wc('#2a2a30'); if (u >= 11 && u < 13 && v < 15.6) return wc('#2a2a30'); if (u > 13.4 && u < 26 && v > 10.4 && v < 13.4) return (Math.floor((u - 13.4) / 4.2) & 1) ? wc('#8e2430') : wc('#2f6a4a');
    for (const [cx, cy, r] of [[11, 17, 1.6], [8.4, 18.6, 2], [5, 19.4, 2.2]]) if (dsc(u, v, cx, cy, r)) return wc('#f4f1e8'); return mixc(wc('#f6d8a0'), wc('#8fc0dc'), v / 22); },
  (u, v) => { const d = (u - 22) * 0.45 + (v - 17) * 0.89, e = Math.abs(-(u - 22) * 0.89 + (v - 17) * 0.45); if (dsc(u, v, 22, 17, 1.5)) return wc('#fffbe0'); if (d < 0 && d > -15 && e < 0.6 - d * 0.14) return mixc(wc('#ffe9a0'), wc('#2a2a5a'), cl(-d / 15, 0, 1)); if (v < 6 - Math.abs((u % 6) - 3) * 1.4 + (Math.floor(u / 6) % 2) * 1.5) return wc('#14241c'); if (dsc(u, v, 8, 5.5, 3) && v > 5.5) return wc('#c8ccd2'); if (u > 5 && u < 11 && v < 5.6 && v > 1.5) return wc('#8a8e96');
    if (hash(Math.floor(u), Math.floor(v), 6802) > 0.93) return wc('#fff6d0'); return mixc(wc('#1c1c44'), wc('#3a2a6a'), v / 22); },
  (u, v) => { const du = Math.abs(u - 15), top = 20.5, eng = v < 13 ? (13 - v) * (13 - v) * 0.16 : 0; if (v <= top && v > 6.6 && du < 7.5 - eng) { if (du > 6.5 - eng || v > top - 1 || (eng > 0 && du > 5.6 - eng * 1.1 && v < 9)) return wc('#e0b448'); if (gly(u, v, 13.5, 13.6, 'F')) return wc('#f4f1e8'); if (v < 12.6 && v > 11.6) return wc('#e0b448'); return v > 12 ? wc('#2f7a8a') : wc('#8e2430'); }
    if (gly(u, v, 7.5, 0.6, '1985')) return wc('#3a2a1e'); return (hash(Math.floor(u), Math.floor(v), 6803) > 0.9) ? wc('#e6d8b4') : wc('#efe3c4'); }];
def('sp_wand', 40, (m, v) => { const fn = MOTIV[v & 7], f = 'yxYX'[(((v & 8) ? 1 : 0) - ROT[(m.rot | 0) & 3]) & 3]; quad(m, f, f === 'y' || f === 'x' ? 16.2 : -0.2, 0.5, 15.5, 1.5, 12.5, (o, u, vv) => { o.bias = 0.4; o.noH = true; const cu = Math.floor(u * 2), cv = Math.floor(vv * 2); if (cu < 0 || cu >= WB.W || cv < 0 || cv >= WB.H) { o.skip = true; return; } const c = fn(cu + 0.5, cv + 0.5) || wc('#efe3c4'); o.c = mulc(c, 0.92 + hash(cu, cv, 6810) * 0.1); o.sp = 0.04; }); });

// ---- Kegel-Liga (Detail vor der Bowlingbahn): v = Licht 1 | Schnee 2 ----
def('sp_kegel', 52, (m, v) => { const an = v & 1, T = VF[4], RT = lin('#c8342c'); m.cyl(5, 9.5, 2.6, 0, 1.2, (o, u, z) => { o.c = (Math.floor(u / 1.4) & 1) ? T.c : WHITE; }, flat(lin('#d8d2c2')));
  m.ell(5, 9.5, 4.6, 2.3, 2.3, 3.6, (o, t, p) => { o.c = WHITE; o.sp = 0.6; o.sh = 40; }); m.ell(5, 9.5, 9.6, 1.25, 1.25, 2.6, (o, t, p, X, Y, Z) => { o.c = Math.abs(Z - 9.2) < 0.35 || Math.abs(Z - 10.2) < 0.35 ? RT : WHITE; o.sp = 0.6; o.sh = 40; }); m.ell(5, 9.5, 12.2, 1.5, 1.5, 1.5, flat(WHITE, 0.6));
  kugel(m, 9.6, 12.2, 1.7, 1.7, (o, t, p, X, Y, Z) => { o.c = mixc(T.c, lin('#1f5a5a'), 0.5 + 0.5 * Math.sin(t * 3 + p * 5)); o.sp = 0.9; o.sh = 60; if (Math.hypot(X - 10.3, Z - 2.7) < 0.3 || Math.hypot(X - 9.6, Z - 3.1) < 0.3) o.c = BLACK; });
  for (const x of [9.4, 14.6]) rohr(m, [x, 5, 0], [x, 5, 15.4], 0.32, IRON); B(m, 8.8, 4.7, 5.2, 15.2, 5.3, 15.4, flat(lin('#1c2028')), flat(T.c));
  for (const f of ['y', 'Y']) { const pl = 5 + (f === 'y' ? 0.34 : -0.34); quad(m, f, pl, 8.8, 15.2, 5.2, 15.4, (o, u, vv) => { o.bias = 0.3; o.c = (u < 0.4 || u > 6 || vv < 0.4 || vv > 9.8) ? T.c : lin('#1c2028'); }); txt(m, f, pl + (f === 'y' ? 0.02 : -0.02), 12, 12.4, 'LEAGUE', 0.5, WHITE, an ? 0.8 : 0); txt(m, f, pl + (f === 'y' ? 0.02 : -0.02), 12, 9.6, 'NIGHT', 0.5, lin('#ffe34f'), an ? 1.6 : 0.2); txt(m, f, pl + (f === 'y' ? 0.02 : -0.02), 12, 5.9, 'THU 8PM', 0.5, WHITE, an ? 0.8 : 0); }
  const ns = m.ns; m.ns = 1; for (let x = 9; x <= 15; x += 1.5) lampe(m, x, 5, 16.3, 0.3, [lin('#ffe34f'), lin('#ff4fa6'), lin('#3fe6ff')][Math.round(x * 2) % 3], an, 2.8); m.ns = ns; if (an) m.light(12, 8, 10, 34, lin('#ffe34f'), 0.6, 'neon');
}, { sb: 2 });

// =====================================================================================================================
// Boden: Rasen mit Linien je Hauptsport, Baseball-Raute, Eis mit Linien, Festwiese, Rollhockey-Platte, Schnee. Weltfest und nahtlos wie FLART.boden.
// Zelle z = { x, y, k: 'sport', g } – g ist die Geometrie aus SPART.plan(…).g
// =====================================================================================================================
const G = { c: null, h: 0, sp: 0.05, sh: 8, wet: 0, kind: 1 }, IN = 4, LW = 0.42;
const rrD = (X, Y, x0, y0, x1, y1, r) => { const qx = Math.max(x0 + r - X, 0, X - (x1 - r)), qy = Math.max(y0 + r - Y, 0, Y - (y1 - r)); return Math.hypot(qx, qy) - r + Math.min(0, Math.max(Math.max(x0 + r - X, X - (x1 - r)), Math.max(y0 + r - Y, Y - (y1 - r)))); };
function gSchnee(X, Y, n, k) { const d = fbm(X * 0.12, Y * 0.12, 7101, 2); let c = mulc(d > 0.6 ? SNOWD : SNOW, 0.96 + n * 0.05); const f = hash(Math.floor(X / 2.2), Math.floor(Y / 2.2), 7102); if (k && f > 0.86 && hash(Math.floor(X * 1.2), Math.floor(Y * 1.2), 7103) > 0.5) c = mulc(SNOWD, 0.9); G.c = c; G.sp = 0.25; G.sh = 14; G.h = 0.5; return G; }
function gKies(X, Y, n) { const p = hash(Math.floor(X * 1.5), Math.floor(Y * 1.5), 7111); G.c = mulc(p > 0.86 ? lin('#978d76') : KIES, 0.9 + n * 0.18); G.sp = 0.04; return G; }
function gWiese(X, Y, n, roh) { let c = mulc(mixc(WIESE, RASEN2, fbm(X * 0.09, Y * 0.09, 7121, 2)), 0.9 + n * 0.16); if (roh && n > 0.93) c = mixc(c, lin('#8fd04a'), 0.5); if (roh && hash(Math.floor(X / 1.6), Math.floor(Y / 1.6), 7122) > 0.965 && n > 0.4) { c = n > 0.7 ? lin('#f6f4ee') : lin('#f2d848'); G.h = 0.8; } G.c = c; return G; }
function gRasenFeld(g, X, Y, a, b, PL, PW, n) { const st = g.st, lv = g.lv; let c;
  if (lv === 1) { gWiese(X, Y, n, 0); c = G.c; G.h = 0; const w1 = Math.hypot((a - 5) / 6, (b - PW / 2) / 8), w2 = Math.hypot((a - PL + 5) / 6, (b - PW / 2) / 8), w3 = Math.hypot((a - PL / 2) / 9, (b - PW / 2) / 6), w = Math.min(w1, w2, w3 * 1.5) + (fbm(X * 0.3, Y * 0.3, 7131, 2) - 0.5) * 0.9; if (w < 0.75) c = mixc(c, mulc(ERDE, 0.9 + n * 0.3), cl((0.75 - w) * 2.4, 0, 0.85)); G.c = c; return G; }
  if (st === 2) return gBaseball(g, X, Y, n);
  c = mulc((Math.floor(a / 6) & 1) ? RASEN1 : RASEN2, 0.95 + n * 0.1); const x0 = IN, x1 = PL - IN, y0 = IN, y1 = PW - IN, inF = a >= x0 - LW && a <= x1 + LW && b >= y0 - LW && b <= y1 + LW, wl = (v, t) => Math.abs(v - t) < LW; let li = false;
  if (st === 0) { const cy = PW / 2, cr = Math.min(7, (PW - 2 * IN) * 0.22), pd = Math.min(10, (PL - 2 * IN) * 0.17), pw = Math.min((PW - 2 * IN) / 2 - 2, 12.5), gd = pd * 0.4, gw = pw * 0.5;
    if (inF) { li = wl(a, x0) || wl(a, x1) || wl(b, y0) || wl(b, y1) || wl(a, PL / 2) || Math.abs(Math.hypot(a - PL / 2, b - cy) - cr) < LW || Math.hypot(a - PL / 2, b - cy) < 0.7;
      for (const e of [x0, x1]) { const d = Math.abs(a - e); if (Math.abs(b - cy) <= pw + LW && ((wl(d, pd) ) || (d < pd && wl(Math.abs(b - cy), pw)))) li = true; if (Math.abs(b - cy) <= gw + LW && (wl(d, gd) || (d < gd && wl(Math.abs(b - cy), gw)))) li = true; if (Math.hypot(d - pd * 0.68, b - cy) < 0.6) li = true; }
      for (const [ex, ey] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) if (Math.abs(Math.hypot(a - ex, b - ey) - 2) < LW * 0.8) li = true; }
    const tw = Math.min(Math.hypot((a - x0 - 1.5) / 4, (b - cy) / 7), Math.hypot((a - x1 + 1.5) / 4, (b - cy) / 7)) + (fbm(X * 0.4, Y * 0.4, 7132, 2) - 0.5) * 0.8; if (tw < 0.8 && !li) c = mixc(c, mulc(ERDE, 1 + n * 0.2), cl((0.8 - tw) * (lv >= 4 ? 0.5 : lv === 3 ? 0.9 : 1.5), 0, 0.75)); }
  else { const T = VF[g.tf], ez = Math.max(7, (PL - 2 * IN) * 0.1), f0 = x0 + ez, f1 = x1 - ez, step = (f1 - f0) / 10;
    if (inF) { if (a < f0 || a > f1) { c = mulc(T.c, 0.9 + n * 0.12); const q = ((a + b) % 5 + 5) % 5; if (q < 0.9) c = mulc(T.c2, 0.95); } li = wl(a, x0) || wl(a, x1) || wl(b, y0) || wl(b, y1) || wl(a, f0) || wl(a, f1);
      if (a > f0 && a < f1) { const k = Math.round((a - f0) / step); if (Math.abs(a - (f0 + k * step)) < LW * 0.8) li = true; const h2 = (a - f0) / (step / 2), kh = Math.round(h2); if (Math.abs(h2 - kh) * step / 2 < 0.3 && (Math.abs(Math.abs(b - PW / 2) - (PW - 2 * IN) * 0.14) < 0.8 || b < y0 + 1.4 || b > y1 - 1.4)) li = true;
        const dm = Math.hypot(a - PL / 2, b - PW / 2); if (dm < 3.4) { c = dm > 2.6 ? T.c : T.c2; li = false; } } } }
  if (li) { c = mulc(WHITE, 0.96 + n * 0.05); } G.c = c; return G; }
function gBaseball(g, X, Y, n) { const lv = g.lv, hx = g.fx0 + 6, hy = g.fy0 + 6, dx = X - hx, dy = Y - hy, Bd = g.base, roh = lv === 1, wob = roh ? (fbm(X * 0.25, Y * 0.25, 7141, 2) - 0.5) * 3 : 0;
  let c = mulc(((Math.floor((dx + 400) / 7) + Math.floor((dy + 400) / 7)) & 1) && !roh ? RASEN1 : RASEN2, 0.95 + n * 0.1); if (roh) { gWiese(X, Y, n, 0); c = G.c; G.h = 0; }
  const lehm = () => mulc((hash(Math.floor(X * 1.3), Math.floor(Y * 1.3), 7142) > 0.8) ? LEHM2 : LEHM, 0.93 + n * 0.12), dM = Math.hypot(dx - Bd / 2, dy - Bd / 2), innen = dx > 2.6 && dy > 2.6 && dx < Bd - 2.6 && dy < Bd - 2.6;
  if (!roh && (X > g.fx1 - 3.4 || Y > g.fy1 - 3.4)) c = lehm();
  if (dM + wob < Bd * 0.98 && dx > -3.5 && dy > -3.5 && !(innen && dM > 2.8)) c = lehm(); if (Math.hypot(dx, dy) + wob < 5.2) c = lehm();
  if (innen && dM > 2.8 && !roh) c = mulc((Math.floor((dx - dy + 400) / 3) & 1) ? RASEN1 : RASEN2, 0.97 + n * 0.08);
  let w = false; if (!roh || n > 0.45) { if ((Math.abs(dy) < LW && dx > 1.2) || (Math.abs(dx) < LW && dy > 1.2)) w = true; }
  for (const [bx, by] of [[Bd, 0], [Bd, Bd], [0, Bd]]) if (Math.abs(dx - bx) < 1 && Math.abs(dy - by) < 1) { w = true; G.h = 0.5; } if (Math.abs(dx) + Math.abs(dy) < 1.3 && dx + dy > -0.6) w = true; if (Math.abs(dx - Bd / 2) < 1 && Math.abs(dy - Bd / 2) < 0.4) w = true;
  if (!roh) { for (const s of [[-2.6, 1.2], [1.2, -2.6]]) { const u = dx - s[0], vv = dy - s[1]; if (u > -1.3 && u < 1.3 && vv > -1.9 && vv < 1.9 && (Math.abs(Math.abs(u) - 1.3) < 0.3 || Math.abs(Math.abs(vv) - 1.9) < 0.3)) w = true; } }
  if (w) c = mulc(WHITE, 0.96 + n * 0.05); G.c = c; return G; }
function gEis(g, X, Y, a, b, PL, PW, n) { const lv = g.lv, natur = lv === 1, r = natur ? Math.min(PL, PW) * 0.3 : 6.8, ins = natur ? 4.2 : 1.2; let sd = rrD(a, b, ins, ins, PL - ins, PW - ins, r); if (natur) sd += (fbm(X * 0.14, Y * 0.14, 7151, 2) - 0.5) * 6;
  const eis = g.modus === 'eis', roll = g.modus === 'rollhockey';
  if (sd > 0) { if (g.schnee || (eis && natur)) { gSchnee(X, Y, n, 1); if (sd < 2.6 && eis) { G.h = 1.4 - sd * 0.3; G.c = mulc(SNOW, 1 + n * 0.03); } return G; } if (lv >= 3) { G.c = mulc(BETON, 0.9 + n * 0.12); if ((X % 8) < 0.45 || (Y % 8) < 0.45) G.c = mulc(G.c, 0.84); return G; } return lv === 2 ? gKies(X, Y, n) : gWiese(X, Y, n, 1); }
  if (!eis && !roll) { gWiese(X, Y, n, 0); G.h = 0; const k = cl(-sd / 6, 0, 1); G.c = mixc(G.c, mulc(lin('#8aa05a'), 0.95 + n * 0.1), 0.25 + k * 0.3); if (g.schnee) return gSchnee(X, Y, n, 1); return G; }
  let c; if (roll) { c = mulc(lin('#c6c9cc'), 0.94 + n * 0.08); if ((a % 12) < 0.3 || (b % 12) < 0.3) c = mulc(c, 0.9); G.sp = 0.2; }
  else { const cloud = fbm(X * 0.07, Y * 0.07, 7152, 3); c = mixc(EIS1, EIS2, cl(cloud * 1.5 - 0.3, 0, 1)); const s1 = ((X * 0.85 + Math.sin(Y * 0.31) * 4.2) % 6.1 + 6.1) % 6.1, s2 = ((Y * 0.8 + Math.sin(X * 0.27 + 1.7) * 5) % 7.3 + 7.3) % 7.3; if ((s1 < 0.28 && hash(Math.floor(Y / 9), Math.floor(X / 6.1), 7153) > 0.35) || (s2 < 0.28 && hash(Math.floor(X / 11), Math.floor(Y / 7.3), 7154) > 0.4)) c = mixc(c, EISL, 0.75);
    if (natur) { c = mixc(c, lin('#8fbcd8'), 0.42); const cr = fbm(X * 0.2 + 9, Y * 0.2, 7155, 2); if (Math.abs(cr - 0.5) < 0.012) c = mulc(c, 0.72); if (cloud > 0.62) c = mixc(c, lin('#8fb4cc'), 0.35); if (sd > -2.2) c = mixc(c, SNOW, cl((sd + 2.2) / 2.2, 0, 1) * 0.8); } else if (sd > -0.9) c = mixc(c, SNOW, 0.6);
    G.sp = 0.85; G.sh = 60; G.wet = natur ? 0.5 : 0.8; }
  if (lv >= 2) { const RT = roll ? lin('#c4685a') : lin('#d8322a'), BL = roll ? lin('#6a86b8') : lin('#2c5cb0'), cy = PW / 2, gl = 7, dC = Math.hypot(a - PL / 2, b - cy);
    for (const e of [gl, PL - gl]) { const d = Math.hypot(a - e, b - cy), inn = e < PL / 2 ? a > e : a < e; if (inn && d < 3.6) c = mixc(c, lin('#7ab8e0'), 0.55); if (inn && Math.abs(d - 3.6) < 0.3) c = RT; if (Math.abs(a - e) < 0.3) c = RT; }
    if (Math.abs(a - PL * 0.36) < 0.5 || Math.abs(a - PL * 0.64) < 0.5) c = BL; if (Math.abs(dC - Math.min(5, PW * 0.2)) < 0.35) c = BL; if (Math.abs(a - PL / 2) < 0.5) c = (Math.floor(b / 1.6) & 1) && !roll ? WHITE : RT; if (dC < 0.8) c = BL;
    for (const fa of [gl + (PL * 0.36 - gl) * 0.5, PL - gl - (PL * 0.36 - gl) * 0.5]) for (const fb of [cy - PW * 0.24, cy + PW * 0.24]) { const d = Math.hypot(a - fa, b - fb); if (d < 0.8) c = RT; else if (PW > 40 && Math.abs(d - 3.4) < 0.28) c = RT; } }
  G.c = mulc(c, 0.98 + n * 0.03); return G; }
function boden(X, Y, sx, sy, z) { const g = z.g; if (!g) return null; G.h = 0; G.sp = 0.05; G.sh = 8; G.wet = 0; G.kind = 1; const n = KORN(X * 4, Y * 4, 7001);
  const dR = Math.min(X - g.X0, Y - g.Y0, g.X1 - X, g.Y1 - Y); if (dR < 0.1) return null;
  const inP = X >= g.fx0 && X < g.fx1 && Y >= g.fy0 && Y < g.fy1, a = g.ax ? Y - g.fy0 : X - g.fx0, b = g.ax ? X - g.fx0 : Y - g.fy0, PL = g.ax ? g.fy1 - g.fy0 : g.fx1 - g.fx0, PW = g.ax ? g.fx1 - g.fx0 : g.fy1 - g.fy0;
  if (g.art === 'eis') { if (inP) return gEis(g, X, Y, a, b, PL, PW, n); if (g.lv >= 4) { G.c = mulc(BETON, 0.9 + n * 0.12); if ((X % 8) < 0.45 || (Y % 8) < 0.45) G.c = mulc(G.c, 0.84); return G; } if (g.schnee) return gSchnee(X, Y, n, 1); return g.lv >= 2 ? gKies(X, Y, n) : gWiese(X, Y, n, 1); }
  if (!inP) { if (g.schnee) return gSchnee(X, Y, n, 1); if (dR < 0.8) { G.c = mulc(lin('#3f7a2c'), 0.9 + n * 0.14); return G; } return g.lv >= 2 ? gKies(X, Y, n) : gWiese(X, Y, n, 1); }
  if (g.schnee) { gSchnee(X, Y, n, 1); if (g.lv >= 2 && g.st !== 2 && (Math.floor(a / 6) & 1)) G.c = mulc(G.c, 0.975); return G; }
  if (dR < 0.8 && g.lv === 1) { G.c = mulc(lin('#3f7a2c'), 0.9 + n * 0.14); return G; }
  return gRasenFeld(g, X, Y, a, b, PL, PW, n); }
// Boden-Kachel als Modell (Symbole / Baumenü): v = 0 Rasen · 1 Rasen mit Linie · 2 Eis · 3 Lehm
def('sp_b', 20, (m, v) => { m.top(0, 0, 16, 16, 0.3, (o, u, vv, X, Y) => { const n = KORN(X * 4, Y * 4, 7001); o.noH = true; if (v === 2) { o.c = mixc(EIS1, EIS2, fbm(X * 0.2, Y * 0.2, 7152, 2)); o.sp = 0.8; if (Math.abs(X - 8) < 0.5) o.c = lin('#d8322a'); return; } if (v === 3) { o.c = mulc(LEHM, 0.93 + n * 0.12); return; } o.c = mulc((Math.floor(X / 6) & 1) ? RASEN1 : RASEN2, 0.95 + n * 0.1); if (v === 1 && (Math.abs(Y - 8) < LW || Math.abs(Math.hypot(X - 8, Y - 8) - 4.5) < LW)) o.c = WHITE; }); });

// =====================================================================================================================
// Plan: aus einem Gelände (Rechteck) werden Boden-Zellen, Teile, Ränge-Angaben und Plätze der ersten Reihe.
// o = { id, art: 'sport'|'eis', lv 1–4, hs: 'fussball'|'football'|'baseball' (bei Eis egal), box: [x0, y0, x1, y1] (Felder, einschließlich),
//       modus, schnee 0/1, licht 0/1 (Lampen/Flutlicht an), team: Farbe (Name, Hex oder Index), stand: [heim, gast], tor: 0/1 (Tafel blinkt), bild: 0/1 (Fahnen-/Blink-Bild) }
// =====================================================================================================================
const SEITE_ROT = s => ROT[s & 3], ECK_ROT = { nw: 0, no: 1, so: 2, sw: 3 };
const vTrib = q => (q.st & 3) | ((q.typ & 3) << 2) | (q.dach ? 16 : 0) | (q.an ? 32 : 0) | (q.schnee ? 64 : 0) | ((q.tf & 15) << 7);
function plan(o) { const art = o.art === 'eis' ? 'eis' : 'sport', lv = cl(o.lv | 0 || 1, 1, 4), st = art === 'eis' ? 3 : stilOf(o.hs || 'fussball'), bx = o.box, x0 = bx[0], y0 = bx[1], x1 = bx[2], y1 = bx[3], w = x1 - x0 + 1, h = y1 - y0 + 1, ax = h > w ? 1 : 0, L = ax ? h : w, Wd = ax ? w : h;
  const tf = o.team == null ? VEREIN[st].f : nah(VF, typeof o.team === 'object' ? o.team.farbe : o.team), sn = o.schnee ? 1 : 0, an = o.licht ? 1 : 0, bildF = o.bild ? 1 : 0, modus = o.modus || (art === 'eis' ? 'eis' : 'haupt');
  const P2 = { id: o.id, art, lv, st, ax, teile: [], boden: [], sitze: [], raenge: [] }, T = (l, c) => ax ? [x0 + c, y0 + l] : [x0 + l, y0 + c];
  // Blickrichtungen (Weltseiten: 0 Süd +Y, 1 Ost +X, 2 Nord −Y, 3 West −X)
  const D = ax ? { back: 1, front: 3, lo: 0, hi: 2 } : { back: 0, front: 2, lo: 1, hi: 3 };
  const strip = lv >= 2 ? 1 : 0, ringF = lv >= 4 && Wd >= 5 ? 1 : 0, ringE = lv >= 4 && L >= 7 ? 1 : 0, halle = art === 'eis' && lv >= 4;
  const l0 = ringE, l1 = L - 1 - ringE, c0 = strip, c1 = Wd - 1 - ringF, pa = T(l0, c0), pb = T(l1, c1);
  const g = P2.g = { art, st, lv, modus, schnee: sn, tf, ax, X0: x0 * 16, Y0: y0 * 16, X1: (x1 + 1) * 16, Y1: (y1 + 1) * 16, fx0: Math.min(pa[0], pb[0]) * 16, fy0: Math.min(pa[1], pb[1]) * 16, fx1: (Math.max(pa[0], pb[0]) + 1) * 16, fy1: (Math.max(pa[1], pb[1]) + 1) * 16 };
  g.base = Math.min(30, (Math.min(g.fx1 - g.fx0, g.fy1 - g.fy0) - 12) * 0.62); const PL = (l1 - l0 + 1) * 16, PW = (c1 - c0 + 1) * 16; g.PL = PL; g.PW = PW;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) P2.boden.push({ x, y, k: 'sport', g });
  const used = new Set(), add = (k, id, v, rot, tx, ty, ex) => { const t = Object.assign({ k, id, v, rot, tx, ty }, ex || {}); P2.teile.push(t); return t; }, mark = (l, c) => used.add(l + ',' + c), frei = (l, c) => !used.has(l + ',' + c);
  const stand = (l, c, dir, typ, dach, mitFrei) => { const [tx, ty] = T(l, c), rot = SEITE_ROT(dir), vr = Math.floor(hash(tx, ty, 7201) * 4), q = { st, typ, dach, an, schnee: sn && !halle, tf }; mark(l, c);
    const t = add('tribuene', 'sp_trib', vTrib(q), rot, tx, ty, { dir, volk: { ecke: 0, st, typ, dach, saat: vr & 1, frei: mitFrei ? 1 : 0, tf } }); P2.raenge.push(t);
    if (mitFrei) for (let i = 0; i < 6; i++) { const p = dreh(1.75 + i * 2.5, trA(0) + 1.5, rot); P2.sitze.push({ x: tx * 16 + p[0], y: ty * 16 + p[1], z: trZ(0), dir, tx: tx + p[0] / 16, ty: ty + p[1] / 16 }); } return t; };
  const ecke = (l, c, name) => { const [tx, ty] = T(l, c); mark(l, c); const t = add('ecke', 'sp_ecke', vTrib({ st, typ: 0, dach: 0, an, schnee: sn && !halle, tf }), ECK_ROT[name], tx, ty, { volk: { ecke: 1, st, typ: 0, dach: 0, saat: Math.floor(hash(tx, ty, 7202) * 2), frei: 0, tf } }); P2.raenge.push(t); return t; };
  const eckName = (l, c) => { const [tx, ty] = T(l, c); return (ty === y0 ? 'n' : 's') + (tx === x0 ? 'w' : 'o'); };
  // 2×1-Gebäude im hinteren Streifen bei l, l+1 (Vorderseite zum Feld)
  const haus = (k, id, v, l) => { const [tx, ty] = T(l, 0); mark(l, 0); mark(l + 1, 0); return add(k, id, v, SEITE_ROT(D.back), tx, ty, { gross: 2 }); };
  const eins = (k, id, v, l, c, dir, ex) => { const [tx, ty] = T(l, c); mark(l, c); return add(k, id, v, SEITE_ROT(dir), tx, ty, ex); };
  const lM = Math.floor((L - 1) / 2), sA = (o.stand && o.stand[0]) | 0, sB = (o.stand && o.stand[1]) | 0, vTafel = gross => Math.min(99, sA) | (Math.min(99, sB) << 7) | (st << 14) | (an ? 65536 : 0) | (sn && !halle ? 131072 : 0) | (gross ? 262144 : 0) | (o.tor ? 524288 : 0);
  // ---------- hinterer Streifen ----------
  if (art === 'sport') {
    if (lv === 2) { const lh = Math.max(0, Math.min(L - 2, lM)); haus('heim', 'sp_heim', st | 0 | (an ? 16 : 0) | (sn ? 32 : 0), lh); }
    if (lv >= 3) { let a = l0, b = l1; if (ringE) { ecke(0, 0, eckName(0, 0)); ecke(L - 1, 0, eckName(L - 1, 0)); } const n = b - a + 1;
      haus('heim', 'sp_heim', st | ((lv - 2) << 2) | (an ? 16 : 0) | (sn ? 32 : 0) | (bildF ? 64 : 0), a); a += 2;
      if (n >= 6) { eins('kiosk', 'sp_kiosk', st | (an ? 4 : 0) | (sn ? 8 : 0), b, 0, D.back); b--; } if (n >= 4 && !(lv >= 4 && ringE)) { eins('tafel', 'sp_tafel', vTafel(0), b, 0, D.back); b--; }
      const nS = b - a + 1, mid = a + Math.floor((nS - 1) / 2); let fr = 0; for (let l = a; l <= b; l++) { const mf = Math.abs(l - mid) <= 1 && fr < 4 ? (fr++, 1) : 0; stand(l, 0, D.back, l === mid ? 1 : 0, 1, mf); } } }
  else {
    if (lv === 2) { const lh = Math.max(0, Math.min(L - 2, lM)); haus('huette', 'sp_huette', 0 | (an ? 4 : 0) | (sn ? 8 : 0), lh); if (lh - 1 >= 0) eins('tonne', 'sp_tonne', (an ? 1 : 0) | (bildF << 1) | (sn ? 8 : 0), lh - 1, 0, D.back); }
    if (lv === 3) { let a = 0, b = L - 1; const n = L; if (n >= 4) { eins('kaeltehaus', 'sp_kaelte', (an ? 1 : 0) | (sn ? 2 : 0), a, 0, D.back); a++; } if (n >= 7) { eins('frosty', 'sp_frosty', (an ? 2 : 0), a, 0, D.back === 0 ? 1 : 0, { fahrzeug: 1 }); a++; }
      haus('huette', 'sp_huette', 1 | (an ? 4 : 0) | (sn ? 8 : 0), a); a += 2; if (n >= 5) { eins('tafel', 'sp_tafel', vTafel(0), b, 0, D.back); b--; }
      const nS = b - a + 1, mid = a + Math.floor((nS - 1) / 2); let fr = 0; for (let l = a; l <= b; l++) { const mf = Math.abs(l - mid) <= 1 && fr < 4 ? (fr++, 1) : 0; stand(l, 0, D.back, l === mid ? 1 : 0, 1, mf); } }
    if (lv >= 4) { let a = l0, b = l1; if (ringE) { ecke(0, 0, eckName(0, 0)); ecke(L - 1, 0, eckName(L - 1, 0)); } eins('kaeltehaus', 'sp_kaelte', (an ? 1 : 0), a, 0, D.back); a++; if (b - a >= 3) { eins('kiosk', 'sp_kiosk', 3 | (an ? 4 : 0), b, 0, D.back); b--; }
      const nS = b - a + 1, mid = a + Math.floor((nS - 1) / 2); let fr = 0; for (let l = a; l <= b; l++) { const mf = Math.abs(l - mid) <= 1 && fr < 4 ? (fr++, 1) : 0; stand(l, 0, D.back, l === mid ? 1 : 0, 0, mf); } } }
  // ---------- Stufe 4: Ränge vorne und an den Enden, Kassenhaus, große Tafel ----------
  if (lv >= 4) { if (ringF) { const c = Wd - 1; if (ringE) { ecke(0, c, eckName(0, c)); ecke(L - 1, c, eckName(L - 1, c)); } for (let l = l0; l <= l1; l++) { if (l === lM) eins('kasse', 'sp_kasse', st | (an ? 4 : 0) | (sn && !halle ? 8 : 0), l, c, D.front); else stand(l, c, D.front, l === lM + 1 ? 1 : 0, 0, 0); } }
    else { /* schmal: Kassenhaus an der Vorderkante neben dem Feld gibt es nicht – es steht im hinteren Streifen statt des Kiosks */ }
    if (ringE) { const cm = c0 + Math.floor((c1 - c0) / 2); for (let c = c0; c <= c1; c++) { if (c === cm) eins('tafel', 'sp_tafel', vTafel(1), 0, c, D.lo); else stand(0, c, D.lo, 0, 0, 0); stand(L - 1, c, D.hi, c === cm ? 1 : 0, 0, 0); } }
    else if (art === 'sport' && frei(l1, 0) === false) { /* Tafel steht schon im Streifen */ } }
  // ---------- Spielfeld: Tore, Fahnen, Bänke, Flutlicht, Fangzaun, Bande ----------
  const feldEck = { nw: [g.fx0 / 16, g.fy0 / 16], no: [g.fx1 / 16 - 1, g.fy0 / 16], so: [g.fx1 / 16 - 1, g.fy1 / 16 - 1], sw: [g.fx0 / 16, g.fy1 / 16 - 1] };
  // Tor an einem Feld-Ende: Mitte quer zum Feld kann auf einer Feldgrenze liegen → halb versetzt (v | 8)
  const tor = (ende, typ) => { const dir = ende ? D.hi : D.lo, lt = ende ? l1 : l0, cc = (c0 + c1 + 1) * 8, ganz = cc % 16 === 8, d = dir; let cT; if (ganz) cT = (cc - 8) / 16; else { const ws = (1 + d) & 3, k = cc / 16; cT = (ws === 1 || ws === 0) ? k - 1 : k; }
    const [tx, ty] = T(lt, cT); return add('tor', 'sp_tor', typ | (ganz ? 0 : 8) | (sn && !halle ? 16 : 0), SEITE_ROT(dir), tx, ty, { dir, ende }); };
  if (art === 'sport') { const grossF = (l1 - l0 + 1) >= 7 && (c1 - c0 + 1) >= 4;
    if (st === 0) { const typ = lv === 1 ? 0 : grossF || lv >= 4 ? 2 : 1; tor(0, typ); tor(1, typ); if (lv >= 2) for (const [fx, fy] of [[g.fx0 + IN, g.fy0 + IN], [g.fx1 - IN, g.fy0 + IN], [g.fx0 + IN, g.fy1 - IN], [g.fx1 - IN, g.fy1 - IN]]) add('fahne', 'sp_fahne', tf | (bildF << 4), 0, (fx - 8) / 16, (fy - 8) / 16); }
    else if (st === 1) { tor(0, 3); tor(1, 3); for (const [fx, fy] of [[g.fx0 + IN, g.fy0 + IN], [g.fx1 - IN, g.fy0 + IN], [g.fx0 + IN, g.fy1 - IN], [g.fx1 - IN, g.fy1 - IN]]) add('fahne', 'sp_fahne', 12 | (bildF << 4), 0, (fx - 8) / 16, (fy - 8) / 16); }
    else { add('fangzaun', 'sp_fang', (lv >= 3 ? 1 : 0) | (sn ? 2 : 0), 0, feldEck.nw[0], feldEck.nw[1]); }
    // Bänke am Feldrand (hinten), bei Baseball zwei Unterstände an den Grundlinien
    const bk = (l, c, dir, typ, leute) => { const [tx, ty] = T(l, c); add('bank', 'sp_bank', st | (typ << 2) | (sn ? 16 : 0) | (tf << 5) | (leute ? 512 : 0), SEITE_ROT(dir), tx, ty, { dir }); };
    if (st === 2) { if (lv >= 2) { if (l0 + 2 <= l1) bk(l0 + 2, c0, D.back, 2, o.spiel); if (c0 + 2 <= c1) bk(l0, c0 + 2, D.lo, 2, o.spiel); } else bk(Math.min(l1, l0 + 2), c0, D.back, 0, 0); }
    else if (lv === 1) bk(lM, c0, D.back, 0, 0); else { const m2 = l0 + Math.floor((l1 - l0) / 2); if (m2 - 1 >= l0) bk(m2 - 1, c0, D.back, 1, o.spiel); if (m2 + 1 <= l1 && m2 + 1 !== m2 - 1) bk(m2 + 1, c0, D.back, 1, o.spiel); if (m2 - 1 < l0) bk(m2, c0, D.back, 1, o.spiel); }
    if (lv === 1 && root.FLART) { const [ta, tb] = T(0, 0), [tc, td] = T(L - 1, 0); add('baum', 'fl_baum', 64 | ((o.jz == null ? 1 : o.jz & 3) << 4), 0, ta - 0.3, tb - 0.3); add('baum', 'fl_baum', 64 | 2 | ((o.jz == null ? 1 : o.jz & 3) << 4), 0, tc + (ax ? -0.3 : 0.3), td + (ax ? 0.3 : -0.3)); } }
  else { if (modus === 'eis' || modus === 'rollhockey') { tor(0, lv === 1 ? 5 : 4); tor(1, lv === 1 ? 5 : 4); }
    if (lv === 1) { const [tx, ty] = T(0, 0); add('tonne', 'sp_tonne', (an ? 1 : 0) | (bildF << 1) | (sn ? 8 : 0), 0, tx - 0.22, ty - 0.22); const [bxx, byy] = T(lM, 0); add('bank', 'sp_bank', 3 | (sn ? 16 : 0) | (tf << 5), SEITE_ROT(D.back), bxx, byy, { dir: D.back }); }
    if (lv >= 2) { const ku = lv >= 3 ? 8 : 0, fxa = g.fx0 / 16, fya = g.fy0 / 16, fxb = g.fx1 / 16 - 1, fyb = g.fy1 / 16 - 1, sb = sn && !halle ? 32 : 0, tuerL = T(Math.min(l1, Math.max(l0, lM)), c0);
      for (let ty = fya; ty <= fyb; ty++) for (let tx = fxa; tx <= fxb; tx++) { const N = ty === fya, S = ty === fyb, W = tx === fxa, O = tx === fxb; if (!(N || S || W || O)) continue; const wv = (Math.floor(hash(tx, ty, 7203) * 4) & 3) << 6;
        // Ecken: (+X, +Y)-Viertel des Modells = Südost; gedreht für die anderen
        if (S && O) add('bande', 'sp_bande', 1 | ku | (lv >= 3 ? 4 : 0) | sb | wv, 0, tx, ty); else if (N && O) add('bande', 'sp_bande', 1 | ku | (lv >= 3 ? 4 : 0) | sb | wv, 3, tx, ty); else if (N && W) add('bande', 'sp_bande', 1 | ku | (lv >= 3 ? 4 : 0) | sb | wv, 2, tx, ty); else if (S && W) add('bande', 'sp_bande', 1 | ku | (lv >= 3 ? 4 : 0) | sb | wv, 1, tx, ty);
        else { const seite = S ? 0 : O ? 1 : N ? 2 : 3, ende = ax ? (N || S) : (W || O), tuer = tx === tuerL[0] && ty === tuerL[1] && seite === ((D.back + 2) & 3); add('bande', 'sp_bande', 0 | ku | (lv >= 3 && ende ? 4 : 0) | (tuer ? 16 : 0) | sb | wv, SEITE_ROT(seite), tx, ty, { seite }); } } }
    if (lv >= 4) { const [tx, ty] = T(l1, c0); add('frosty', 'sp_frosty', (an ? 2 : 0), 0, tx - 0.15, ty + 0.3, { fahrzeug: 1, beweglich: 1 }); } }
  if (lv >= 3 && !halle) { const gr = lv >= 4 ? 16 : 0, vv = st | (an ? 4 : 0) | (sn ? 8 : 0) | gr; const ks = lv >= 4 || st === 2 ? ['nw', 'no', 'sw'] : ['sw', 'no']; for (const k of ks) add('flutlicht', 'sp_flut', vv, ECK_ROT[k], feldEck[k][0], feldEck[k][1], { eck: k }); }   // NA26: Masten nur an den Ecken links, rechts und hinten – die vordere Ecke (Süd-Ost) stünde im Bild mitten über dem Spielfeld
  // ---------- Hallendach (Eis Stufe 4): je Feld Binder (immer) + Haut (ausblendbar) ----------
  if (halle) { const n = cl(Wd, 3, 10), rot = ax ? 1 : 0, d = ROT[rot], nB = Math.min(7, n - 3);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { const i = Math.min(7, ax ? x1 - tx : ty - y0), rand = [ty === y1, tx === x1, ty === y0, tx === x0], wv = [0, 0, 0, 0], wb = [0, 0, 0, 0];   // Weltseiten S, O, N, W
      for (let s = 0; s < 4; s++) if (rand[s]) { const q = (s - d) & 3; wv[q] = 1; wb[q] = (s === 2 || s === 3) ? 1 : 2; }
      const lT = ax ? ty - y0 : tx - x0, cT = ax ? tx - x0 : ty - y0, sch = (lT === lM && (cT === 0 || cT === Wd - 1)) || (cT === Math.floor((Wd - 1) / 2) && (lT === 0 || lT === L - 1)) ? 131072 : 0, base = i | (nB << 3) | (an ? 65536 : 0) | sch, wbit = a => (a[3] << 6) | (a[1] << 8) | (a[2] << 10) | (a[0] << 12);
      const ohne = (lT & 1) && lT !== L - 1; if (!ohne || wb.some(q => q)) add('dach', 'sp_dach', base | wbit(wb) | 16384 | (ohne ? 262144 : 0), rot, tx, ty, { dach: 'binder' }); add('dach', 'sp_dach', base | wbit(wv) | (sn ? 32768 : 0), rot, tx, ty, { dach: 'haut' }); } }
  P2.feld = { x0: g.fx0, y0: g.fy0, x1: g.fx1, y1: g.fy1, ax, lang: PL, breit: PW, mitte: [(g.fx0 + g.fx1) / 2, (g.fy0 + g.fy1) / 2], torlinie: art === 'eis' ? 7 : IN, heim: st === 2 ? [g.fx0 + 6, g.fy0 + 6] : null, base: g.base };
  P2.halle = halle ? 1 : 0; P2.tf = tf; P2.licht = an; return P2; }
// Punkt (x, y) im Modell (1×1) → nach Drehung rot im Feld
function dreh(x, y, rot) { rot &= 3; return rot === 1 ? [16 - y, x] : rot === 2 ? [16 - x, 16 - y] : rot === 3 ? [y, 16 - x] : [x, y]; }
const bodenPlan = P2 => { const M = new Map(); for (const z of P2.boden) M.set(z.x + ',' + z.y, z); return M; };
// Dach-Deckkraft der Halle: fern und kein Spiel = 1 (zu), nah / Spieltag / „Zuschauen“ = 0 (man sieht hinein). zoom = Bildpunkte je Einheit (1 = normal, 2 = HD)
function dachAlpha(zoom, spieltag, zuschauen) { if (spieltag || zuschauen) return 0; return cl((1.7 - (zoom || 1)) / 0.5, 0, 1); }

// =====================================================================================================================
// Ränge-Füllbilder: je Segment-Sorte und Füllstufe (1–8, leer = nichts) ein Atlas mit 6 Bildern (4 Bewegung + 2 Jubel), nur die Leute (durchsichtig), vom Tribünen-Modell verdeckt, wo nötig.
// Zellen entstehen erst bei Bedarf und häppchenweise (SPART.takt(ms) je Bild aufrufen).
// =====================================================================================================================
const ATL = new Map(), WARTE = [], S0C = new Map();
// NA26: Modell-Quelle – render.js setzt SPART.setQuelle(f): f(id, v, rot, K) → Modell | null (noch im Bau-Thread unterwegs) | undefined (selbst bauen)
let QUELLE = null; const mdl = (id, v, rot, K) => { if (QUELLE) { const q = QUELLE(id, v, rot, K); if (q !== undefined) return q; } return WA.modelK(id, v, rot, K); };
// Ein Atlas = eine Segment-Sorte in EINER Füllstufe: 6 Zellen nebeneinander (4 Bewegung + 2 Jubel). Höchstens 96 Atlanten, die ältesten fallen weg.
function atlas(sp, fuell) { const mk = sp._ak && sp._ak[fuell]; if (mk) { const A0 = ATL.get(mk); if (A0) { A0.t = ++atlas.t; return A0; } }   // NA26: Schlüssel je sp merken (sp bleibt in render.js stehen)
  const K = sp.K >= 2 ? 2 : 1, favs = (sp.favs || [0, 1, 3]).slice(0, 3).map(f => nah(LF, f)); while (favs.length < 3) favs.push(favs.length); const tf = nah(VF, sp.tf), k0 = [sp.ecke | 0, sp.st & 3, sp.typ & 3, sp.dach | 0, sp.saat & 1, sp.frei | 0, sp.rot & 3, K, tf, favs.join('.')].join('|'), key = k0 + '|' + (sp.nacht ? 1 : 0) + '|' + fuell; (sp._ak || (sp._ak = {}))[fuell] = key; let A = ATL.get(key); if (A) { A.t = ++atlas.t; return A; }
  const id = sp.ecke ? 'sp_volke' : 'sp_volk', vb = (sp.st & 3) | ((sp.typ & 3) << 2) | (sp.dach ? 16 : 0) | (sp.frei ? 4096 : 0) | ((sp.saat & 1) << 13) | (tf << 15) | (favs[0] << 19) | (favs[1] << 23) | (favs[2] << 27);
  let S0 = S0C.get(k0); if (!S0) { const q = mdl(id, vb | (15 << 5), sp.rot & 3, K); if (!q) return null; /* NA26 */ S0 = { w: q.w, h: q.h, ax: q.ax, ay: q.ay, dep: q.dep, alb: q.alb }; S0C.set(k0, S0); if (S0C.size > 80) S0C.delete(S0C.keys().next().value); }
  const pad = 14 * K, cw = S0.w + pad, ch = S0.h + pad, cv = WA.cv ? WA.cv(cw * 6, ch) : Object.assign(document.createElement('canvas'), { width: cw * 6, height: ch });
  A = { key, id, vb, fuell, rot: sp.rot & 3, K, nacht: sp.nacht ? 1 : 0, S0, cv, g: cv.getContext('2d', { willReadFrequently: true }), cw, ch, ax: S0.ax + pad / 2, ay: S0.ay + pad, fertig: new Uint8Array(6), wart: new Uint8Array(6), t: ++atlas.t }; ATL.set(key, A);
  if (ATL.size > 96) { let alt = null; for (const q of ATL.values()) if (!alt || q.t < alt.t) alt = q; if (alt && alt !== A) ATL.delete(alt.key); } return A; }
atlas.t = 0;
// NA26: nur nachsehen (nichts bauen, nichts anstellen): fertige Zelle eines Atlas oder null · bereit = alle 6 Zellen fertig
function akey(sp, fuell) { if (sp._ak && sp._ak[fuell]) return sp._ak[fuell]; const K = sp.K >= 2 ? 2 : 1, favs = (sp.favs || [0, 1, 3]).slice(0, 3).map(f => nah(LF, f)); while (favs.length < 3) favs.push(favs.length); return ((sp._ak || (sp._ak = {}))[fuell] = [sp.ecke | 0, sp.st & 3, sp.typ & 3, sp.dach | 0, sp.saat & 1, sp.frei | 0, sp.rot & 3, K, nah(VF, sp.tf), favs.join('.')].join('|') + '|' + (sp.nacht ? 1 : 0) + '|' + fuell); }   // (atlas() merkt den Schlüssel in sp._ak)
function volkDa(sp, fuell, bildNr, jubel) { fuell = cl(fuell | 0, 0, 8); if (!fuell) return null; const A = ATL.get(akey(sp, fuell)); if (!A) return null; let fr = jubel ? 4 + (bildNr & 1) : bildNr & 3; if (!A.fertig[fr]) fr = A.fertig.indexOf(1); if (fr < 0) return null; A.t = ++atlas.t;
  return { cv: A.cv, sx: fr * A.cw, sy: 0, w: A.cw, h: A.ch, ax: A.ax, ay: A.ay, K: A.K }; }
const bereit = (sp, fuell) => { const A = ATL.get(akey(sp, cl(fuell | 0, 0, 8))); return !!A && A.fertig.indexOf(0) < 0; };
// NA26: eine Atlas-Zelle rechnen – im Bau-Thread (hdworker.js) oder im Hauptprogramm: beleuchtete Leute, die Tribüne selbst wird durchsichtig → { w, h, ax, ay, px (RGBA) }
const ZS0 = new Map();
function zelleRechnen(id, vb0, vb1, rot, K, nacht, S1q, S0q) { let S0 = S0q; if (!S0) { const k0 = id + ':' + vb0 + ':' + rot + ':' + K; S0 = ZS0.get(k0); if (!S0) { S0 = WA.modelK(id, vb0, rot, K); ZS0.set(k0, S0); if (ZS0.size > 24) ZS0.delete(ZS0.keys().next().value); } }
  const S1 = S1q ? Object.assign({}, S1q, { lights: (S1q.lights || []).slice() }) : WA.modelK(id, vb1, rot, K); if (nacht) S1.lights.push({ X: 8, Y: 8, Z: 40, r: 110, c: mulc(lin('#fff0d8'), 1.5), kind: 'lamp' });
  const c = root.ART2.lit(S1, nacht), g = c.getContext('2d'), im = g.getImageData(0, 0, S1.w, S1.h), d = im.data, ox = S0.ax - S1.ax, oy = S0.ay - S1.ay;
  for (let y = 0; y < S1.h; y++) for (let x = 0; x < S1.w; x++) { const k = y * S1.w + x; if (S1.dep[k] < -1e8) { d[k * 4 + 3] = 0; continue; } const x0 = x + ox, y0 = y + oy; if (x0 >= 0 && y0 >= 0 && x0 < S0.w && y0 < S0.h) { const k0 = y0 * S0.w + x0; if (Math.abs(S0.dep[k0] - S1.dep[k]) < 0.02 && Math.abs(S0.alb[k0 * 3] - S1.alb[k * 3]) + Math.abs(S0.alb[k0 * 3 + 2] - S1.alb[k * 3 + 2]) < 0.02) d[k * 4 + 3] = 0; } }
  return { w: S1.w, h: S1.h, ax: S1.ax, ay: S1.ay, px: d }; }
// fertige Zelle in den Atlas (nur in ihr Fach, nichts läuft ins Nachbarfach)
function putZelle(A, fr, z) { const cx = fr * A.cw, dx = cx + A.ax - z.ax, dy = A.ay - z.ay; A.g.clearRect(cx, 0, A.cw, A.ch); const x0 = Math.max(0, cx - dx), y0 = Math.max(0, -dy), x1 = Math.min(z.w, cx + A.cw - dx), y1 = Math.min(z.h, A.ch - dy);
  if (x1 > x0 && y1 > y0) A.g.putImageData(new ImageData(z.px, z.w, z.h), dx, dy, x0, y0, x1 - x0, y1 - y0); A.fertig[fr] = 1; }
let ZQUELLE = null;   // render.js: (A, fr, vb1) → Zelle | null (unterwegs) | undefined (selbst rechnen)
function zelleBau(A, fr) { const vb1 = A.vb | (A.fuell << 5) | (fr << 9); if (ZQUELLE) { const z = ZQUELLE(A, fr, vb1); if (z === null) return false; if (z) { putZelle(A, fr, z); return true; } }
  const S1q = mdl(A.id, vb1, A.rot, A.K); if (!S1q) return false; putZelle(A, fr, zelleRechnen(A.id, 0, vb1, A.rot, A.K, A.nacht, S1q, A.S0)); return true; }
// volk(sp, fuell 0–8, bild 0–3, jubel 0/1, sofort) → { cv, sx, sy, w, h, ax, ay } zum Zeichnen: drawImage(cv, sx, sy, w, h, kachelX·K − ax, kachelY·K − ay, w, h); null = (noch) nichts
function volk(sp, fuell, bildNr, jubel, sofort) { fuell = cl(fuell | 0, 0, 8); if (!fuell) return null; const A = atlas(sp, fuell), fr = jubel ? 4 + (bildNr & 1) : bildNr & 3; if (!A) return null;   /* NA26: Grundmodell noch unterwegs */
  if (!A.fertig[fr]) { if (sofort && zelleBau(A, fr) !== false) { /* fertig */ } else if (sofort) return null; else { if (!A.wart[fr]) { A.wart[fr] = 1; WARTE.push([A, fr]); } for (let f2 = 0; f2 < 6; f2++) if (A.fertig[f2]) return { cv: A.cv, sx: f2 * A.cw, sy: 0, w: A.cw, h: A.ch, ax: A.ax, ay: A.ay, K: A.K }; return null; } }
  return { cv: A.cv, sx: fr * A.cw, sy: 0, w: A.cw, h: A.ch, ax: A.ax, ay: A.ay, K: A.K }; }
function takt(ms) { const t0 = performance.now(); let n = 0, aus = 0; while (WARTE.length && aus < Math.min(6, WARTE.length) && (n === 0 || performance.now() - t0 < (ms || 4))) { const [A, fr] = WARTE.shift(); if (ATL.get(A.key) === A && !A.fertig[fr]) { if (zelleBau(A, fr) === false) { WARTE.push([A, fr]); aus++; } else n++; } else A.wart[fr] = 0; } return WARTE.length; }   // NA26: Modell noch unterwegs → hinten anstellen
// Angaben für das Füllbild eines Plan-Teils: teilVolk(teil, { K, nacht, favs }) → sp für volk()
const teilVolk = (t, o) => Object.assign({ rot: t.rot }, t.volk, o || {});

// =====================================================================================================================
// Flutlicht als EINE Überlagerung je Gelände: weiche Lichtflecken auf dem Feld + Lichtkegel von den Masten ('lighter' zeichnen, Deckkraft = Nachtanteil)
// lichtkegel(plan, K) → { cv, x, y }: an Bildpunkt (Ursprung Feld (0,0) + x, + y) zeichnen; x, y schon × K
// =====================================================================================================================
const LK = new Map();
function lichtkegel(P2, K) { K = K === 2 ? 2 : 1; const g = P2.g, masten = P2.teile.filter(t => t.k === 'flutlicht'), key = [g.fx0, g.fy0, g.fx1, g.fy1, K, P2.st, masten.length, P2.halle].join('|'); let R = LK.get(key); if (R) return R;
  const iso = (X, Y, Z) => [(X - Y) * K, ((X + Y) / 2 - (Z || 0)) * K], hM = 44, xs = [iso(g.fx0, g.fy1)[0], iso(g.fx1, g.fy0)[0]], ys = [iso(g.fx0, g.fy0, hM)[1], iso(g.fx1, g.fy1)[1]], pad = 12 * K, x = Math.floor(xs[0] - pad), y = Math.floor(ys[0] - pad), w = Math.ceil(xs[1] - xs[0] + 2 * pad), h = Math.ceil(ys[1] - ys[0] + 2 * pad);
  const cv = WA.cv ? WA.cv(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }), c = cv.getContext('2d'), kalt = P2.st === 3, col = kalt ? '215,238,255' : '255,244,214';
  const eckP = { nw: [g.fx0 + 3, g.fy0 + 3], no: [g.fx1 - 3, g.fy0 + 3], so: [g.fx1 - 3, g.fy1 - 3], sw: [g.fx0 + 3, g.fy1 - 3] }, mx = (g.fx0 + g.fx1) / 2, my = (g.fy0 + g.fy1) / 2;
  const quellen = P2.halle ? [[mx, my, 30]] : masten.map(t => { const p = eckP[t.eck]; return [p[0], p[1], 34 + ((t.v >> 4) & 1) * 6 + ([0, 6, 4, 0][t.v & 3])]; });
  // Boden-Licht in der Iso-Ebene
  c.save(); c.setTransform(K, K / 2, -K, K / 2, -x, -y); c.beginPath(); c.rect(g.fx0, g.fy0, g.fx1 - g.fx0, g.fy1 - g.fy0); c.clip(); c.fillStyle = 'rgba(' + col + ',0.16)'; c.fillRect(g.fx0, g.fy0, g.fx1 - g.fx0, g.fy1 - g.fy0);
  for (const q of quellen) { const tx = q[0] + (mx - q[0]) * 0.45, ty = q[1] + (my - q[1]) * 0.45, r = Math.max(g.fx1 - g.fx0, g.fy1 - g.fy0) * 0.55, gr = c.createRadialGradient(tx, ty, 2, tx, ty, r); gr.addColorStop(0, 'rgba(' + col + ',0.34)'); gr.addColorStop(0.5, 'rgba(' + col + ',0.13)'); gr.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = gr; c.fillRect(g.fx0, g.fy0, g.fx1 - g.fx0, g.fy1 - g.fy0); }
  c.restore();
  // Kegel im Nebel
  for (const q of quellen) { if (P2.halle) break; const a = iso(q[0], q[1], q[2]), tx = q[0] + (mx - q[0]) * 0.5, ty = q[1] + (my - q[1]) * 0.5, b = iso(tx, ty, 0), r = 15 * K, gr = c.createLinearGradient(a[0] - x, a[1] - y, b[0] - x, b[1] - y); gr.addColorStop(0, 'rgba(' + col + ',0.30)'); gr.addColorStop(1, 'rgba(' + col + ',0)');
    c.fillStyle = gr; c.beginPath(); c.moveTo(a[0] - x, a[1] - y); c.lineTo(b[0] - x - r, b[1] - y); c.lineTo(b[0] - x + r, b[1] - y); c.closePath(); c.fill(); const g2 = c.createRadialGradient(a[0] - x, a[1] - y, 0, a[0] - x, a[1] - y, 9 * K); g2.addColorStop(0, 'rgba(' + col + ',0.6)'); g2.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = g2; c.fillRect(a[0] - x - 9 * K, a[1] - y - 9 * K, 18 * K, 18 * K); }
  R = { cv, x, y, K }; LK.set(key, R); if (LK.size > 12) LK.delete(LK.keys().next().value); return R; }

// =====================================================================================================================
// Spieler-Figuren über den people-art-Baukasten: echte Figur (PEOPLEART.make / hires) im Trikot, Requisiten und Haltungen werden Punkt für Punkt
// ins Figuren-Bild gemalt (gleiches Bildformat { w, h, ax, ay, alb, nrm, emi, a, spec } → Licht, Nacht und Nahansicht wie bei jedem Bewohner).
// figur({ sport, rolle: 'feld'|'torwart'|'schiri', team: Farbe, look?: Aussehen eines Bewohners, nr }) → { look, get(anim, dir, bild, K) }
// anim: 'lauf' (4 Bilder) · 'steh' · 'gleit' (Schlittschuh-Schritt, 2 Bilder) · 'schuss' · 'schlag' (Schläger/Stock, 4 Bilder) · 'wurf' (Kegeln/Werfer, 4 Bilder) · 'jubel' (2 Bilder) · 'pfiff'
// =====================================================================================================================
const HEX = { schwarz: '#1e1c22', weiss: '#f2efe6', navy: '#22305a', grau: '#4a4c54', gelb: '#e8e83a', gruen: '#2e8a44' };
function kit(sport, rolle, tf) { const T = VF[tf], h = T.h, h2 = T.h2, hell = c => { const q = hexRGB(c); return q[0] + q[1] + q[2] > 560; };
  if (rolle === 'schiri') { if (sport === 'fussball') return { top: 'tshirt:' + HEX.schwarz, bottom: 'shorts:' + HEX.schwarz, shoes: 'turnschuhe:schwarz', sock: HEX.schwarz }; if (sport === 'baseball') return { top: 'polo:' + HEX.navy, bottom: 'stoffhose:' + HEX.grau, shoes: 'halbschuhe:schwarz', head: 'kappe:' + HEX.navy }; return { top: 'ringel:weiss:schwarz', bottom: (sport === 'football' ? 'stoffhose:weiss' : 'trainingshose:schwarz'), shoes: sport === 'eishockey' ? 'stiefel:schwarz' : 'turnschuhe:schwarz', head: sport === 'football' ? 'kappe:weiss' : null }; }
  if (sport === 'football') return { top: 'tshirt:' + h, bottom: 'leggings:' + h2, shoes: 'turnschuhe:schwarz', head: 'haube:' + h2, pads: 1 };
  if (sport === 'baseball') return { top: 'tshirt:' + (rolle === 'torwart' ? HEX.navy : h), bottom: 'stoffhose:' + HEX.weiss, shoes: 'turnschuhe:schwarz', head: 'kappe:' + (hell(h) ? h2 : h), sock: hell(h) ? h2 : h, handschuh: 1 };
  if (sport === 'eishockey') return { top: 'strickpulli:' + h, bottom: 'trainingshose:' + HEX.navy, shoes: 'stiefel:schwarz', head: rolle === 'torwart' ? 'skimaske:weiss' : 'haube:' + (hell(h2) ? h2 : HEX.weiss), body: rolle === 'torwart' ? 'stout' : null, kufen: 1, stock: 1, schoner: rolle === 'torwart' ? 1 : 0 };
  if (sport === 'kegeln') return { top: 'polo:' + h, bottom: 'stoffhose:' + HEX.grau, shoes: 'halbschuhe:weiss', kugel: 1 };
  if (rolle === 'torwart') return { top: 'strickpulli:' + (T.n === 'neongelb' || T.n === 'senfgelb' ? HEX.gruen : HEX.gelb), bottom: 'trainingshose:' + HEX.schwarz, shoes: 'turnschuhe:schwarz', hand: HEX.weiss };
  return { top: 'tshirt:' + h, bottom: 'shorts:' + (hell(h) ? h2 : (hell(h2) ? h2 : HEX.weiss)), shoes: 'turnschuhe:schwarz', sock: h }; }
const FIGC = new Map(), SK_S = ['s1', 's2', 's3', 's4', 's2', 's1'], HA_C = ['braun', 'blond', 'schwarz', 'dunkelbraun', 'rot', 'hellbraun'];
const kopie = im => ({ w: im.w, h: im.h, ax: im.ax, ay: im.ay, alb: Float32Array.from(im.alb), nrm: Float32Array.from(im.nrm), emi: Float32Array.from(im.emi), a: Float32Array.from(im.a), spec: Float32Array.from(im.spec) });
function fpx(im, s, x, y, c, sp, e) { const bs = Math.max(1, Math.round(s)), i0 = Math.round(im.ax + x * s), j0 = Math.round(im.ay - y * s) - bs + 1; for (let j = j0; j < j0 + bs; j++) for (let i = i0; i < i0 + bs; i++) { if (i < 0 || j < 0 || i >= im.w || j >= im.h) continue; const o = j * im.w + i; im.alb[o * 3] = c[0]; im.alb[o * 3 + 1] = c[1]; im.alb[o * 3 + 2] = c[2]; im.nrm[o * 3] = -0.2; im.nrm[o * 3 + 1] = 0.5; im.nrm[o * 3 + 2] = 0.84; im.a[o] = 1; im.spec[o] = sp || 0.1; im.emi[o * 3] = e ? e[0] : 0; im.emi[o * 3 + 1] = e ? e[1] : 0; im.emi[o * 3 + 2] = e ? e[2] : 0; } }
function flinie(im, s, x0, y0, x1, y1, c, sp) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2) || 1; for (let k = 0; k <= n; k++) fpx(im, s, x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, c, sp); }
const yUp = (im, s, j) => (im.ay - j) / s;
function umfaerben(im, s, yLo, yHi, test, c) { for (let j = 0; j < im.h; j++) { const y = yUp(im, s, j); if (y < yLo || y >= yHi) continue; for (let i = 0; i < im.w; i++) { const o = j * im.w + i; if (im.a[o] < 0.4) continue; if (test(im.alb[o * 3], im.alb[o * 3 + 1], im.alb[o * 3 + 2], i, j)) { const k = 0.9 + hash(i, j, 8101) * 0.15; im.alb[o * 3] = c[0] * k; im.alb[o * 3 + 1] = c[1] * k; im.alb[o * 3 + 2] = c[2] * k; } } } }
function zeile(im, s, y) { const j = Math.round(im.ay - y * s); let a = 99, b = -99; if (j < 0 || j >= im.h) return null; for (let i = 0; i < im.w; i++) if (im.a[j * im.w + i] > 0.4) { if (i < a) a = i; if (i > b) b = i; } return b < a ? null : [(a - im.ax) / s, (b - im.ax) / s]; }
function hoch(im, n) { const q = kopie(im); q.a.fill(0); for (let j = n; j < im.h; j++) for (let i = 0; i < im.w; i++) { const o = j * im.w + i, d = (j - n) * im.w + i; q.a[d] = im.a[o]; q.spec[d] = im.spec[o]; for (let k = 0; k < 3; k++) { q.alb[d * 3 + k] = im.alb[o * 3 + k]; q.nrm[d * 3 + k] = im.nrm[o * 3 + k]; q.emi[d * 3 + k] = im.emi[o * 3 + k]; } } return q; }
function figur(sp) { const PA = root.PEOPLEART; if (!PA) return null; sp = sp || {}; const sport = sp.sport || 'fussball', rolle = sp.rolle || 'feld', tf = nah(VF, sp.team == null ? VEREIN[stilOf(sport)].f : sp.team), nr = (sp.nr | 0), Kt = kit(sport, rolle, tf);
  const basis = sp.look ? JSON.parse(JSON.stringify(sp.look)) : { body: nr % 5 === 3 ? 'slim' : 'normal', skin: SK_S[nr % 6], hair: { style: 'kurz', color: HA_C[(nr * 5 + 1) % 6] }, age: sport === 'baseball' ? 12 : sport === 'football' ? 17 : 26 };
  const look = Object.assign(basis, { top: Kt.top, bottom: Kt.bottom, shoes: Kt.shoes, head: Kt.head || undefined, jacket: undefined, accessory: [] }); if (!Kt.head) delete look.head; delete look.jacket; if (Kt.body && !sp.look) look.body = Kt.body;
  const key = JSON.stringify(look) + '|' + sport + '|' + rolle + '|' + tf; let F = FIGC.get(key); if (F) return F; const fig = PA.make(look), haut = fig.norm.skin.c, T = VF[tf], BIL = new Map();
  const istHaut = (r, g, b) => Math.abs(r / haut[0] - 1) < 0.3 && Math.abs(g / haut[1] - 1) < 0.3 && Math.abs(b / haut[2] - 1) < 0.36;
  const get = (anim, dir, fr, K) => { dir = (dir | 0) & 3; fr = fr | 0; K = K > 2 ? 4 : K === 2 ? 2 : 1; anim = anim || 'steh'; const k2 = anim + '|' + dir + '|' + (fr & 3) + '|' + K; let im = BIL.get(k2); if (im) return im;
    const wf = anim === 'lauf' ? fr & 3 : anim === 'gleit' ? ((fr & 1) ? 3 : 1) : anim === 'schuss' ? 1 : -1, an = wf >= 0 ? 'walk' : 'idle';
    im = kopie(K > 1 ? PA.hires(look, an, dir, Math.max(0, wf), K * PA.FIG) : fig.get(an, dir, Math.max(0, wf))); const s = im.ay / fig.ay, sg = (dir === 0 || dir === 2) ? 1 : -1, vorn = dir < 2;
    if (Kt.sock) umfaerben(im, s, 0.6, 2.4, (r, g, b) => istHaut(r, g, b) || (r > 0.55 && g > 0.5 && b > 0.4), lin(Kt.sock));
    if (Kt.hand) umfaerben(im, s, 2.4, 4.6, istHaut, lin(Kt.hand));
    if (Kt.handschuh && rolle !== 'schiri' && anim !== 'schlag') { let done = 0; umfaerben(im, s, 2.4, 4.6, (r, g, b, i) => { if (done > Math.round(s) * 2 || !istHaut(r, g, b)) return false; if ((i - im.ax) * sg > 0) return false; done++; return true; }, lin('#7a4a26')); }
    if (Kt.pads) { const z = zeile(im, s, 6.2); if (z) { fpx(im, s, z[0] - 1, 6.2, T.c); fpx(im, s, z[1] + 1, 6.2, T.c); fpx(im, s, z[0] - 1, 5.4, mulc(T.c, 0.8)); fpx(im, s, z[1] + 1, 5.4, mulc(T.c, 0.8)); } const zk = zeile(im, s, 8.4); if (zk && vorn) fpx(im, s, sg > 0 ? zk[1] : zk[0], 8.2, lin('#c8ccd2'), 0.6); }
    if (Kt.schoner) { umfaerben(im, s, -0.5, 3.2, () => true, lin('#f2efe6')); const z = zeile(im, s, 1.4); if (z) for (const y of [0.4, 1.4, 2.4]) { fpx(im, s, z[0] - 1, y, lin('#f2efe6')); fpx(im, s, z[1] + 1, y, lin('#f2efe6')); fpx(im, s, (z[0] + z[1]) / 2, y, T.c); } umfaerben(im, s, 3.2, 4.8, istHaut, T.c); }
    if (Kt.kufen) { const z = zeile(im, s, 0.2) || zeile(im, s, 1); if (z) for (let x = z[0] - 0.5; x <= z[1] + 0.5; x += 0.5) fpx(im, s, x, -0.9, lin('#d2d9df'), 0.9); }
    if (Kt.stock && rolle !== 'schiri') { const hx = sg * 2.4, ph = anim === 'schlag' ? fr & 3 : -1, HZ = lin('#c79d66'); if (ph === 0) flinie(im, s, hx, 4.4, hx - sg * 2.6, 8.6, HZ); else if (ph === 2) { flinie(im, s, hx, 4.4, hx + sg * 3.6, 1.6, HZ); flinie(im, s, hx + sg * 3.6, 1.6, hx + sg * 4.8, 2.2, BLACK); } else { const yb = vorn ? -0.4 : 1.2; flinie(im, s, hx, 4.4, hx + sg * 2.8, yb, HZ); flinie(im, s, hx + sg * 2.8, yb, hx + sg * 4.4, yb, BLACK); if (Kt.schoner) flinie(im, s, hx + sg * 1.2, 2.6, hx + sg * 2.8, yb, lin('#f2efe6')); } }
    if (sport === 'baseball' && anim === 'schlag') { const hx = sg * 1.6, HZ = lin('#d8b070'), P4 = [[-sg * 1.8, 9.6], [sg * 4.6, 6.4], [sg * 4.2, 2.6], [-sg * 3.2, 7.4]][fr & 3]; flinie(im, s, hx, 5.2, hx + P4[0], P4[1], HZ, 0.3); fpx(im, s, hx, 5.2, lin('#3a2a1e')); }
    if (Kt.kugel && anim === 'wurf') { const B4 = [[sg * 1.2, 5.2], [-sg * 3, 4], [sg * 3.4, 1.2], null][fr & 3], KG = VF[4].c; if (B4) { for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) fpx(im, s, B4[0] + dx * 0.9, B4[1] + dy * 0.9, dx + dy === 2 ? mulc(KG, 1.4) : KG, 0.9); } else { const z = zeile(im, s, 6.4); if (z) flinie(im, s, sg > 0 ? z[1] + 1 : z[0] - 1, 6.6, (sg > 0 ? z[1] + 1 : z[0] - 1) + sg * 0.6, 9.4, haut); } }
    if (anim === 'jubel' || anim === 'pfiff') { const z = zeile(im, s, 6.4); if (z) { const arm = x => { fpx(im, s, x, 7, lin(Kt.top.split(':')[1] && Kt.top.split(':')[1][0] === '#' ? Kt.top.split(':')[1] : '#f2efe6')); fpx(im, s, x + Math.sign(x) * 0.4, 8, haut); fpx(im, s, x + Math.sign(x) * 0.7, 9, haut); }; if (anim === 'jubel') { arm(z[0] - 1); arm(z[1] + 1); if (fr & 1) im = hoch(im, Math.max(1, Math.round(s))); } else { arm(sg > 0 ? z[1] + 1 : z[0] - 1); if (vorn) fpx(im, s, sg * 0.9, 8.1, lin('#d2d9df'), 0.9); } } }
    BIL.set(k2, im); return im; };
  F = { look, key, sport, rolle, tf, w: fig.w, h: fig.h, ax: fig.ax, ay: fig.ay, get, anims: ['lauf', 'steh', 'gleit', 'schuss', 'schlag', 'wurf', 'jubel', 'pfiff'] }; FIGC.set(key, F); if (FIGC.size > 90) FIGC.delete(FIGC.keys().next().value); return F; }
// ---------- Ball, Football, Baseball, Puck, Kegelkugel als Figuren-Bild: ball(art, bild 0–3, K) ----------
const BALLC = new Map();
function ball(art, fr, K) { K = K > 2 ? 4 : K === 2 ? 2 : 1; fr = (fr | 0) & 3; const key = art + fr + K; let im = BALLC.get(key); if (im) return im; const D = { fussball: [1.6, 1.6], football: [2.1, 1.35], baseball: [1.05, 1.05], puck: [1.6, 0.8], kegeln: [1.7, 1.7] }[art] || [1.6, 1.6], rx = D[0] * K, ry = D[1] * K, w = Math.ceil(rx * 2) + 2, h = Math.ceil(ry * 2) + 2, n = w * h;
  im = { w, h, ax: w >> 1, ay: h - 1, alb: new Float32Array(n * 3), nrm: new Float32Array(n * 3), emi: new Float32Array(n * 3), a: new Float32Array(n), spec: new Float32Array(n) }; const cx = w / 2, cy = h / 2, rot = art === 'football' ? [0, 0.6, 0, -0.6][fr] : 0, cr = Math.cos(rot), sr = Math.sin(rot);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const dx = i + 0.5 - cx, dy = j + 0.5 - cy, u = (dx * cr + dy * sr) / rx, v = (-dx * sr + dy * cr) / ry, d = u * u + v * v; if (d > 1) continue; const o = j * w + i, nz = Math.sqrt(Math.max(0.05, 1 - d)); let c, spc = 0.3;
    if (art === 'fussball') { const a = Math.floor((u * 1.4 + fr * 0.55 + 4) * 1.2) + Math.floor((v * 1.4 + 4 + fr * 0.3) * 1.2); c = (a & 1) && d < 0.9 ? lin('#22222a') : lin('#f4f1e8'); }
    else if (art === 'football') { c = lin('#8a4a22'); if (Math.abs(v) < 0.22 && Math.abs(u) < 0.5) c = lin('#f4f1e8'); if (Math.abs(Math.abs(u) - 0.72) < 0.1) c = lin('#f4f1e8'); }
    else if (art === 'baseball') { c = lin('#f4f1e8'); if (K > 1 && Math.abs(Math.abs(u + (fr & 1 ? 0.2 : -0.2)) - 0.55) < 0.22) c = lin('#c8342c'); }
    else if (art === 'puck') { c = v < -0.2 ? lin('#3a3c44') : lin('#17181c'); spc = 0.5; }
    else { c = mixc(VF[4].c, lin('#1f5a5a'), 0.5 + 0.5 * Math.sin(u * 3 + v * 4 + fr)); spc = 0.9; if (Math.hypot(u - 0.2 + fr * 0.1, v + 0.3) < 0.2 || Math.hypot(u + 0.25 + fr * 0.1, v + 0.2) < 0.18) c = lin('#17181c'); }
    im.alb[o * 3] = c[0]; im.alb[o * 3 + 1] = c[1]; im.alb[o * 3 + 2] = c[2]; im.nrm[o * 3] = u * 0.6 - 0.2; im.nrm[o * 3 + 1] = 0.45 - v * 0.3; im.nrm[o * 3 + 2] = nz * 0.85 + 0.1; im.a[o] = 1; im.spec[o] = spc; }
  BALLC.set(key, im); return im; }

// =====================================================================================================================
// Schnittstelle
// =====================================================================================================================
const SPORT_MOTIV = { fussball: 0, football: 1, baseball: 2, eishockey: 3, kegeln: 4, konzert: 5, wettbewerb: 6, globus: 7 }, DIR_ROT = [0, 1, 3, 2];   // Fahrtrichtung 0 rechts +X, 1 unten +Y, 2 oben −Y, 3 links −X → Modell-Drehung
const WAND_MOTIV = ['nebeltal', 'laterne', 'rovers', 'kassette', 'kuerbis', 'dampfzug', 'komet', 'wappen'];
const model = (id, v, rot, K) => K > 1 ? WA.modelK(id, v || 0, rot || 0, K > 2 ? 4 : 2) : WA.model(id, v || 0, rot || 0);
// Prüf-Katalog: jede Kennung mit Beispiel-Varianten [id, v, Text]
function katalog() { const L = [], a = (id, v, t) => L.push([id, v, t]);
  for (let st = 0; st < 4; st++) { a('sp_trib', vTrib({ st, typ: 0, dach: 0, tf: VEREIN[st].f }), 'Tribüne ' + st); a('sp_trib', vTrib({ st, typ: 1, dach: 1, an: 1, tf: VEREIN[st].f }), 'Tribüne ' + st + ' Mitte Dach Licht'); a('sp_trib', vTrib({ st, typ: 1, dach: 1, schnee: 1, tf: VEREIN[st].f }), 'Tribüne ' + st + ' Schnee'); a('sp_ecke', vTrib({ st, tf: VEREIN[st].f }), 'Ecke ' + st);
    a('sp_volk', st | 4 | 16 | (8 << 5) | (VEREIN[st].f << 15) | (1 << 19) | (3 << 23) | (5 << 27), 'Volk ' + st + ' voll'); a('sp_volk', st | (4 << 5) | (2 << 9) | (VEREIN[st].f << 15) | (2 << 19) | (4 << 23) | (8 << 27), 'Volk ' + st + ' halb'); a('sp_volk', st | (8 << 5) | (4 << 9) | (VEREIN[st].f << 15) | (1 << 19) | (3 << 23) | (5 << 27), 'Volk ' + st + ' Jubel'); a('sp_volke', st | (8 << 5) | (VEREIN[st].f << 15) | (1 << 19) | (3 << 23) | (5 << 27), 'Volk Ecke ' + st);
    for (let typ = 0; typ < 3; typ++) a('sp_bank', st | (typ << 2) | (VEREIN[st].f << 5) | (typ ? 512 : 0), 'Bank ' + st + '/' + typ); a('sp_bank', st | 4 | 16 | (VEREIN[st].f << 5), 'Bank Schnee ' + st);
    for (let lv = 2; lv <= 4; lv++) if (st < 3) a('sp_heim', st | ((lv - 2) << 2) | (lv === 4 ? 16 : 0), 'Vereinsheim ' + st + ' Stufe ' + lv); if (st < 3) a('sp_heim', st | 8 | 32, 'Vereinsheim Schnee ' + st);
    a('sp_kiosk', st, 'Kiosk ' + st); a('sp_kiosk', st | 4 | 8, 'Kiosk Licht Schnee ' + st); a('sp_kiosk', st | 16, 'Kiosk zu ' + st); a('sp_kasse', st, 'Kasse ' + st); a('sp_kasse', st | 4 | 8, 'Kasse Licht Schnee ' + st);
    a('sp_tafel', 2 | (1 << 7) | (st << 14), 'Tafel ' + st); a('sp_tafel', 12 | (10 << 7) | (st << 14) | 65536 | 262144, 'Tafel groß an ' + st); a('sp_tafel', 3 | (st << 14) | 131072 | 524288 | 65536, 'Tafel Schnee Tor ' + st);
    a('sp_flut', st, 'Flutlicht ' + st); a('sp_flut', st | 4 | 16, 'Flutlicht groß an ' + st); a('sp_flut', st | 8, 'Flutlicht Schnee ' + st); a('sp_bus', st, 'Bus ' + st); a('sp_bus', st | 4 | 8 | 32, 'Bus Licht Tür ' + st); a('sp_bus', st | 16, 'Bus Schnee ' + st); }
  for (let t = 0; t < 6; t++) { a('sp_tor', t, 'Tor ' + t); a('sp_tor', t | 8 | 16, 'Tor ' + t + ' halb Schnee'); } a('sp_fahne', 0, 'Fahne'); a('sp_fahne', 9 | 16, 'Fahne 2'); a('sp_fang', 0, 'Fangzaun'); a('sp_fang', 1, 'Fangzaun hoch'); a('sp_fang', 3, 'Fangzaun Schnee');
  for (const v of [0, 1, 8, 9, 8 | 4, 9 | 4, 8 | 16, 32, 8 | 4 | 32 | 64, 1 | 8 | 4 | 32]) a('sp_bande', v, 'Bande ' + v); for (const v of [0, 1, 3, 5, 8, 9]) a('sp_tonne', v, 'Tonne ' + v); for (const v of [0, 1 | 4, 2 | 4, 1 | 8, 2 | 4 | 8]) a('sp_huette', v, 'Wärmehütte ' + v); for (const v of [0, 1, 2, 5]) a('sp_kaelte', v, 'Kältehaus ' + v); for (const v of [0, 1, 3, 7]) a('sp_frosty', v, 'Frosty ' + v);
  for (const n of [3, 5, 8]) for (let i = 0; i < n; i += Math.max(1, n - 1)) { const b = i | ((n - 3) << 3); a('sp_dach', b | (1 << 6) | ((i === 0 ? 1 : 0) << 10) | ((i === n - 1 ? 1 : 0) << 12) | 131072, 'Dach Haut n' + n + ' i' + i); a('sp_dach', b | (1 << 6) | (2 << 8) | ((i === 0 ? 1 : 0) << 10) | ((i === n - 1 ? 2 : 0) << 12) | 16384 | 65536, 'Dach Binder n' + n + ' i' + i); a('sp_dach', b | (1 << 8) | 32768, 'Dach Schnee n' + n + ' i' + i); }
  a('sp_dach', 2 | (2 << 3), 'Dach Mitte'); a('sp_dach', 2 | (2 << 3) | 16384 | 65536, 'Binder Mitte Licht');
  for (let mo = 0; mo < 8; mo++) { a('sp_plakat', (mo << 2), 'Plakat ' + mo); a('sp_plakat', 1 | (mo << 2) | (mo === 3 ? 32 : 0), 'Plakatwand ' + mo); a('sp_wand', mo, 'Wandbild ' + mo); a('sp_wand', mo | 8, 'Wandbild ' + mo + ' Ost'); }
  a('sp_kegel', 0, 'Kegel'); a('sp_kegel', 1, 'Kegel Licht'); a('sp_kegel', 2, 'Kegel Schnee'); for (let v = 0; v < 4; v++) a('sp_b', v, 'Boden ' + v); return L; }
root.SPART = {
  ids: () => IDS.slice(), katalog, model, VF, LF, VEREIN, STIL, TR, stil: stilOf, farbe: f => nah(VF, f), lieblingsfarbe: f => nah(LF, f),
  boden, bodenPlan, plan, dreh, dachAlpha, volk, teilVolk, takt, atlanten: () => ATL.size, wartend: () => WARTE.length, lichtkegel, figur, ball, setQuelle: f => { QUELLE = typeof f === 'function' ? f : null; }, setZellQuelle: f => { ZQUELLE = typeof f === 'function' ? f : null; }, zelleRechnen, volkDa, bereit,   // NA26
  // einzelne Teile außerhalb des Plans: liefern { id, v, rot }
  bus: o => ({ id: 'sp_bus', v: stilOf(o.sport || 0) | (o.licht ? 4 : 0) | (o.tuer ? 8 : 0) | (o.schnee ? 16 : 0) | (o.bild ? 32 : 0), rot: DIR_ROT[(o.dir | 0) & 3] }),
  frosty: o => ({ id: 'sp_frosty', v: (o.fahrer ? 1 : 0) | (o.licht ? 2 : 0) | (o.bild ? 4 : 0), rot: DIR_ROT[(o.dir | 0) & 3] }),
  plakat: o => ({ id: 'sp_plakat', v: (o.wand ? 1 : 0) | ((typeof o.motiv === 'number' ? o.motiv & 7 : SPORT_MOTIV[o.motiv] || 0) << 2) | (o.schnee ? 32 : 0), rot: (o.rot | 0) & 3 }),
  wandbild: o => ({ id: 'sp_wand', v: (typeof o.motiv === 'number' ? o.motiv & 7 : Math.max(0, WAND_MOTIV.indexOf(o.motiv))) | (o.seite === 'x' || o.seite === 1 ? 8 : 0), rot: 0 }), WAND_MOTIV,
  kegel: o => ({ id: 'sp_kegel', v: ((o && o.licht) ? 1 : 0) | ((o && o.schnee) ? 2 : 0), rot: ((o && o.rot) | 0) & 3 }),
  tafel: o => ({ id: 'sp_tafel', v: Math.min(99, o.heim | 0) | (Math.min(99, o.gast | 0) << 7) | (stilOf(o.sport || 0) << 14) | (o.licht ? 65536 : 0) | (o.schnee ? 131072 : 0) | (o.gross ? 262144 : 0) | (o.tor ? 524288 : 0), rot: (o.rot | 0) & 3 }),
  // Stand auf der Tafel eines Plans neu setzen, ohne den Plan neu zu bauen
  tafelV: (v, heim, gast, tor) => (v & ~(16383 | 524288)) | Math.min(99, heim | 0) | (Math.min(99, gast | 0) << 7) | (tor ? 524288 : 0),
};
})(typeof window !== 'undefined' ? window : globalThis);
