// Fogwick – Endlos-Erlebnis 1: „Das Haus im Wald“ – Hexenhütte und Hester Magby. // 29-HEXE
// Konzept: Endlos-Erlebnisse Konzept.md (A2 Easter-Egg-Regel, A4 Schutz-Zonen, A5 Platzwahl, B1–B7, B10) + „Entscheidungen Haupt-Chat“ (Dickicht ab Kapitel 1, auch Demo).
// - Neue Spielstände: Dickicht 6×6 mit Moosdach an fester Stelle im Gebiet „wald“ (44,16), ab Spielbeginn geschützt, nicht antippbar.
// - Alte Spielstände: Platz nach A5 (beim ersten Laden still); genug Bäume → sofort Dickicht, sonst wächst ab 1. Okt. im Endlos-Modus ein Hain nach.
// - Endlos-Modus (Kapitel 3 fertig oder freies Spiel), 4. Okt. ab 18 Uhr bis zum Morgen: kleine Stiefel-Spuren auf 3–4 Feldern am Waldrand,
//   nur bei nahem Zoom, ohne Leuchten; jedes Jahr bis zum Fund. Antippen → Film (hexenfilm.js) → Gespräch mit Hester → Album „Geschichten der Stadt“.
// - Hester Magby: eigene Figur außerhalb von S.people (zählt nirgends mit), Tagesablauf, seltene Nachtgänge bei Nebel, Karte/Akte/Lebensbuch, Herzen 0–40, 4 Fragen.
// Speicher (Konzept D2): S.flags.endlos = { v: 1, a: { hexe: { st, x, y, fest, hain, d, j, he } }, z: [{ id, x, y, w, h, an }], hx: { h, s, fr, n, ns, lb, ... } }
// Einhängen ohne fremde Dateien umzuschreiben: BESONDER.gen/at/found/tap (umhüllt), BESONDER.draw (Spuren), FUND.tapAt (Spuren + Schutz-Hinweis),
// K3GAST.figuren/tapAt (Hester als Figur). Kleine Haken in sim.js (// 29-HEXE): canPlace, objOk, flFrei, canPaint, roadPlan, whyNot → HEXE.zone/erlaubt/malOk.
(function (root) {
'use strict';
const SIM = () => root.SIM, S = () => root.SIM && root.SIM.S, G = () => root.G;
const en = () => root.LANG === 'en';
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const pname = () => { const P = root.player && root.player(); return P && P.name ? P.name : ''; };
function tx(k, o) { const L = root.HEXETXT || {}, l = en() ? 'en' : 'de'; let s = (L[l] && L[l][k]) || (L.de && L.de[k]) || k; if (o) for (const q in o) s = s.split('{' + q + '}').join(o[q]);
  if (s.indexOf('{name}') >= 0) { const n = pname(); s = n ? s.split('{name}').join(n) : s.replace(/,? ?\{name\}/g, ''); } return s; }
const MD = 4, OKT = 9, HE_DOM = 4, FEST = [44, 16], SPUR_FEST = [[50, 19], [50, 18], [50, 17], [50, 16]];
const day = () => (S() ? S().day || 0 : 0), hour = () => (S() ? S().time * 24 : 12);
const monat = d => (Math.floor(d / MD) + 2) % 12, dom = d => d % MD + 1, jahr = d => 1985 + Math.floor((Math.floor(d / MD) + 2) / 12);
const istHE = d => monat(d) === OKT && dom(d) === HE_DOM;
const endlos = () => { const f = S() && S().flags; return !!(f && (f.k3end || f.free)) && !root.FOGWICK_DEMO; };

// ------------------------------------------------------------------------------------------------ Speicher
function st() { const s = S(); if (!s) return null; const f = s.flags || (s.flags = {}); let E = f.endlos;
  if (!E || E.v !== 1) E = f.endlos = { v: 1, d0: s.day || 0, a: {}, z: [], hx: { h: 0, s: 0, fr: -1, n: 0, ns: -1, lb: [] } };
  E.a = E.a || {}; E.z = E.z || []; E.hx = E.hx || { h: 0, s: 0, fr: -1, n: 0, ns: -1, lb: [] }; return E; }
const rec = () => { const E = st(); return E ? E.a.hexe || null : null; };
const zoneRec = () => { const E = st(); return E ? E.z.find(z => z.id === 'hexe') || null : null; };
const entdeckt = () => { const r = rec(); return !!(r && r.st >= 2); };

// ------------------------------------------------------------------------------------------------ Schutz-Zone (für sim.js)
let ZC = null;   // schneller Blick: [x0, y0, x1, y1] der aktiven Zone
function zc() { const z = zoneRec(); ZC = z && z.an ? [z.x, z.y, z.x + z.w - 1, z.y + z.h - 1] : null; return ZC; }
const inZ = (x, y) => !!ZC && x >= ZC[0] && y >= ZC[1] && x <= ZC[2] && y <= ZC[3];
function zone(x, y) { if (!ZC) return false; return inZ(x, y); }
function zoneRect(x, y, w, h) { if (!ZC) return false; return !(x + w - 1 < ZC[0] || y + h - 1 < ZC[1] || x > ZC[2] || y > ZC[3]); }
const DEKO = { lamp: 1, bank: 1, flowers: 1 };
function erlaubt(tp, x, y, w, h) { if (!zoneRect(x, y, w || 1, h || 1)) return true; if (!DEKO[tp] || (w || 1) !== 1 || (h || 1) !== 1) return false; const s = SIM(); return !(s.occ && s.occ[y * s.MW + x]); }   // nur auf baumfreien Feldern
function malOk(tp, x, y) { if (!zone(x, y)) return true; const s = SIM(), T = s.TER, t = s.ter(x, y), o = s.occ ? s.occ[y * s.MW + x] : 0; if (tp === 'road_dirt') return !o && (t === T.GRASS); if (tp === 'road_remove') return t === T.DIRT; return false; }

// ------------------------------------------------------------------------------------------------ Lage der Hütte
const hutTiles = r => [[r.x + 2, r.y + 2], [r.x + 3, r.y + 2], [r.x + 2, r.y + 3], [r.x + 3, r.y + 3]];
const pfadTiles = r => [[r.x + 4, r.y + 3], [r.x + 5, r.y + 3]];
const istHut = (r, x, y) => x >= r.x + 2 && x <= r.x + 3 && y >= r.y + 2 && y <= r.y + 3;
const istPfad = (r, x, y) => y === r.y + 3 && (x === r.x + 4 || x === r.x + 5);
const istVorn = (r, x, y) => (x >= r.x + 4 && y >= r.y + 1) || (y >= r.y + 4 && x >= r.x + 1);   // verdeckt die Hütte (Iso-Blick)
const ringN = (r, x, y) => 97000 + (y - r.y) * 6 + (x - r.x);
const NAT = { pine: 1, dead: 1, bush: 1, rock: 1 };
// Zustand des Hains (alte Spielstände mit zu wenig Bäumen): 0 nichts, 1..3 Setzling, 4 groß
function hainStufe(r) { if (!r.hain) return 4; if (r.hain === 1) return 0; const d = day(); if (monat(d) === OKT && dom(d) < HE_DOM) return dom(d); return 4; }
function hutKind(r) { if (r.st >= 2) return 'hx_huette2'; return spurenAn() ? 'hx_huette1e' : 'hx_huette1'; }
// Soll-Zustand der Objekte in der Zone herstellen (beim Erzeugen der Karte und zur Laufzeit). live: SIM.objs ändern + neu zeichnen.
function zoneObjs(objs, r, live) {
  if (!r || !(r.an || (zoneRec() || {}).an)) return { neu: 0, weg: 0, kind: 0 };
  const cut = (S() && S().cut) || {}, stufe = hainStufe(r), weg = [], neu = [], geaendert = []; let nkind = 0;
  const frei = new Set(); for (const [x, y] of hutTiles(r).concat(pfadTiles(r))) frei.add(x + ',' + y);
  if (r.fest) for (const [x, y] of SPUR_FEST) { frei.add(x + ',' + y); frei.add((x + 1) + ',' + y); }
  if (r.st >= 2) for (const [x, y] of [[r.x + 2, r.y + 4], [r.x + 3, r.y + 4], [r.x + 4, r.y + 4], [r.x + 4, r.y + 2]]) frei.add(x + ',' + y);   // entdeckt: Äste vor der Hütte zur Seite gebunden – Blick frei
  const at = {}; for (let i = objs.length - 1; i >= 0; i--) { const o = objs[i]; if (o.hx) { if (o.hx === 'hut' || o.hx === 'fill') { weg.push(i); continue; } } if (o.bs) continue; const k = o.x + ',' + o.y;
    if (frei.has(k) && o.x >= r.x - 1 && o.y >= r.y - 1 && o.x <= r.x + 7 && o.y <= r.y + 6 && (NAT[o.kind] || /^hx_/.test(o.kind))) { weg.push(i); continue; }
    if (o.x >= r.x && o.y >= r.y && o.x < r.x + 6 && o.y < r.y + 6) at[k] = o; }
  for (const i of weg.sort((a, b) => b - a)) { const o = objs[i]; objs.splice(i, 1); if (live) geaendert.push(o); }
  for (let y = r.y; y < r.y + 6; y++) for (let x = r.x; x < r.x + 6; x++) { if (frei.has(x + ',' + y)) continue; const o = at[x + ',' + y], vorn = istVorn(r, x, y);
    const soll = stufe < 4 && (!o || o.hx === 'ring') ? 'hx_setz' + Math.max(1, stufe) : r.st >= 2 && vorn ? 'hx_jung' : 'pine';
    if (o) { if (o.kind === 'rock') continue; const want = o.hx === 'ring' && stufe === 0 ? null : (o.kind === 'dead' && !(r.st >= 2 && vorn) ? 'dead' : soll); if (want && o.kind !== want) { o.kind = want; nkind++; if (live) geaendert.push(o); } continue; }
    if (stufe === 0) continue; const n = ringN(r, x, y); if (cut[n]) continue; const o2 = { kind: soll, x, y, v: (n * 7) & 3, block: true, n, hx: 'ring' }; objs.push(o2); neu.push(o2); }
  const [hx, hy] = [r.x + 2, r.y + 2], hut = { kind: hutKind(r), x: hx, y: hy, v: 0, block: true, n: 96999, bs: 'hx_huette', hx: 'hut' }; objs.push(hut); neu.push(hut);
  for (const [x, y] of hutTiles(r)) if (x !== hx || y !== hy) objs.push({ kind: 'bs_x', x, y, v: 0, block: true, n: 96990 + (x - hx) + (y - hy) * 2, bs: 'hx_huette', fill: 1, hx: 'fill' });
  if (live) { for (const o of geaendert.concat(neu)) safe(() => root.VIEW && VIEW.changed('o', o)); if (neu.length || weg.length) occNeu(); }
  return { neu: neu.length, weg: weg.length, kind: nkind }; }
// Belegung (occ) neu rechnen, ohne sim.js zu ändern: Verschieben eines Gebäudes kurz starten und abbrechen (beides baut occ neu)
let occOffen = 0;
function occNeu() { const s = S(), g = G(); if (!s || !g || g.ghost || g.tool || SIM().relocating) { occOffen = 1; return; } const b = s.b.find(q => !g.BDEF[q.t].paint && !q.moving); if (!b) return; const r0 = SIM().rot; safe(() => { SIM().moveStart(b); SIM().moveCancel(); SIM().setRot(r0); }); occOffen = 0; }
function hutObj() { const o = safe(() => SIM().objs.find(q => q.hx === 'hut'), null); return o || null; }

// Platzwahl (A5) für alte Spielstände: freies 6×6 in einem Gebiet, Reihenfolge wald → suedwald → andere; Bäume im Ring zählen
function platzSuche(nurFrei) { const s = SIM(), Sx = S(), MW = s.MW, MH = s.MH, T = s.TER, GB = root.GEBIET; if (!GB) return null;
  const occ = s.occ, bes = (x, y) => !!(root.BESONDER && BESONDER.blocks(x, y)) || !!(root.K3WELT && K3WELT.blocks && K3WELT.blocks(x, y)) || !!(root.FLAECHE && FLAECHE.at && FLAECHE.at(x, y)) || !!(root.ORTSSCHILD && ORTSSCHILD.belegt && ORTSSCHILD.belegt(x, y, 1, 1));
  const baeume = new Uint8Array(MW * MH); for (const o of s.objs) if (o.block && NAT[o.kind] && o.kind !== 'rock') baeume[o.y * MW + o.x] = 1;
  const rang = id => id === 'wald' ? 0 : id === 'suedwald' ? 1 : 2; let best = null;
  for (let y = 1; y < MH - 7; y++) for (let x = 1; x < MW - 7; x++) { const a = GB.areaAt(x, y); if (!a || a.ring) continue; let ok = true, n = 0;
    for (let j = 0; j < 6 && ok; j++) for (let i = 0; i < 6; i++) { const X = x + i, Y = y + j, aa = GB.areaAt(X, Y); if (!aa || aa.id !== a.id || s.ter(X, Y) !== T.GRASS || occ[Y * MW + X] > 0 || bes(X, Y)) { ok = false; break; } if (!(i >= 2 && i <= 3 && j >= 2 && j <= 3) && baeume[Y * MW + X]) n++; }
    if (!ok) continue; for (let j = -4; j < 10 && ok; j++) for (let i = -4; i < 10; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= MW || Y >= MH) continue; if (occ[Y * MW + X] > 0) { ok = false; break; } }
    if (!ok) continue; const sx = x + 6, sy = y + 3; if (s.ter(sx, sy) === T.WATER || occ[sy * MW + sx] > 0) continue;
    const gekauft = GB.has(a.id) ? 0 : 1, wert = gekauft * 1000 + rang(a.id) * 100 - n;   /* A5: erst gekauftes Land (wald → suedwald → andere), notfalls ungekauftes */ if (nurFrei === 'baeume' && n < 14) continue; if (!best || wert < best.w) best = { x, y, w: wert, n, area: a.id }; }
  return best; }

// ------------------------------------------------------------------------------------------------ Karte erzeugen (über BESONDER.gen, läuft in SIM.genMap)
function gen(objs) { const s = S(); if (!s) return; const E = st(); let r = E.a.hexe; const neuStand = !s.b || !s.b.length;
  if (!r && neuStand) {   // neuer Spielstand: feste Ecke im Gebiet „wald“
    const [x, y] = FEST; r = E.a.hexe = { st: 0, x, y, fest: 1, hain: 0, he: -1 }; E.z = E.z.filter(z => z.id !== 'hexe'); E.z.push({ id: 'hexe', x, y, w: 6, h: 6, an: 1 }); }
  zc(); if (r) zoneObjs(objs, r, false); }

// ------------------------------------------------------------------------------------------------ Hollow's Eve: Spuren
function spurenAn() { const r = rec(); if (!r || r.st >= 2 || !endlos()) return false; if (r.hain && hainStufe(r) < 4) return false; const d = day(), h = hour(); return (istHE(d) && h >= 18) || (istHE(d - 1) && h < 6); }
let SPUR = null;   // { key, tiles, prints }
function spurTiles(r) { const s = SIM(), MW = s.MW, T = s.TER, frei = (x, y) => x >= 0 && y >= 0 && x < MW && y < s.MH && !(s.occ[y * MW + x] > 0) && s.ter(x, y) !== T.WATER;
  let tr = [];
  if (r.fest) { for (const [x, y] of SPUR_FEST) { if (!frei(x, y)) break; tr.push([x, y]); } }
  else { const sx = r.x + 6, sy = r.y + 3; if (frei(sx, sy)) { const prev = new Map(), q = [[sx, sy]], k0 = sx + ',' + sy; prev.set(k0, null); let ziel = null;
      while (q.length && !ziel) { const [x, y] = q.shift(); let d = 0; for (let p = prev.get(x + ',' + y); p; p = prev.get(p)) d++; if (s.isRoad(x, y)) { ziel = [x, y]; break; } if (d >= 5) continue; for (const [dx, dy] of [[1, 0], [0, -1], [0, 1], [-1, 0]]) { const X = x + dx, Y = y + dy, k = X + ',' + Y; if (prev.has(k) || zone(X, Y) || !frei(X, Y)) continue; prev.set(k, x + ',' + y); q.push([X, Y]); } }
      if (ziel) { for (let k = prev.get(ziel[0] + ',' + ziel[1]); k; k = prev.get(k)) tr.push(k.split(',').map(Number)); tr.reverse(); }
      if (!tr.length) for (let i = 0; i < 3; i++) { if (!frei(sx + i, sy)) break; tr.push([sx + i, sy]); } } }
  return tr.slice(0, 4).reverse(); }   // nah → fern gesammelt, zurück: weit weg → zur Hütte hin
function spurenBerechnen() { const r = rec(); if (!r) return null; const key = r.x + ',' + r.y + ',' + day() + ',' + (hour() >= 21.5 ? 1 : 0) + (hour() >= 21.75 ? 1 : 0); if (SPUR && SPUR.key === key) return SPUR;
  const aussen = spurTiles(r), wegP = aussen.concat(pfadTiles(r).slice().reverse()), pts = wegP.map(([x, y]) => [x * 16 + 8, y * 16 + 8]); pts.push([(r.x + 4) * 16 + 2, (r.y + 3) * 16 + 8]);
  const prints = [], schritt = (L, step, quer, art, rev) => { let acc = 0, side = 1; for (let i = 0; i < L.length - 1; i++) { const [ax, ay] = L[i], [bx, by] = L[i + 1], d = Math.hypot(bx - ax, by - ay) || 1, nx = (by - ay) / d, ny = -(bx - ax) / d; for (; acc < d; acc += step) { const t = acc / d; side = -side; prints.push([ax + (bx - ax) * t + nx * quer * side, ay + (by - ay) * t + ny * quer * side, art, side < 0 ? 0 : 1]); } acc -= d; } };
  schritt(pts, 4.2, 1.5, 0);   // Stiefel: kurze Schritte, für so kurze Schritte zu groß
  if (hour() >= 21.5 || hour() < 6) { const off = [[2.6, 0], [-2.8, 1.2], [3.4, 2.2], [-3.6, -1]]; for (const [o, d] of off) schritt(pts.map(([x, y]) => [x + o * 0.5, y + o * 0.5 + d]), 6, 1, 1); }   // vier Paar Turnschuhe hin
  if (hour() >= 21.75 || hour() < 6) for (const o of [-1.5, 1.8]) schritt(pts.slice().reverse().map(([x, y]) => [x - o, y + o]), 11, 1.2, 1);   // zurück: viel größerer Abstand (Rennen)
  const s = SIM(), MW = s.MW, hoch = new Set(); for (const o of s.objs) if (o.block && o.kind !== 'bush' && o.kind !== 'rock' && o.kind !== 'bs_x') hoch.add(o.x + ',' + o.y);
  const sicht = (x, y) => s.unlocked(x, y) && ![[1, 0], [0, 1], [1, 1]].some(([dx, dy]) => hoch.has((x + dx) + ',' + (y + dy)) || s.occ[(y + dy) * MW + x + dx] > 0);   // nichts Hohes davor (sonst lägen die Spuren über den Baumkronen)
  const vis = prints.filter(([x, y]) => sicht(Math.floor(x / 16), Math.floor(y / 16)));
  SPUR = { key, tiles: aussen.concat(pfadTiles(r)), prints, vis }; return SPUR; }
const NAH = 3.5;   // nur bei nahem Zoom sichtbar und antippbar (Spielbild-Maßstab)
const nahGenug = () => { const V = G() && G().view; return !!(V && V.SCALE >= NAH); };
function zeichne(ctx, toScreen, cx, cy, VW, VH, night) { if (!spurenAn() || !nahGenug() || root.ALBUM_SAUBER) return; const sp = spurenBerechnen(); if (!sp || !root.HEXEART) return;
  const L = []; for (const [x, y, art, s] of sp.vis) { const [sx, sy] = toScreen(x, y, 0), X = sx - cx, Y = sy - cy; if (X < -4 || Y < -4 || X > VW + 4 || Y > VH + 4) continue; L.push([X, Y, art, s]); }
  if (L.length) HEXEART.spuren(ctx, L, 1, night); }

// ------------------------------------------------------------------------------------------------ Antippen
const busy = () => { const g = G(); return !!(root.ui && ui.open) || !!(root.STORY && STORY.showing) || !!(root.ALBUM && ALBUM.offen) || !!document.querySelector('#kdlg,#bs-card,#hx-karte,#hx-akte,.fd-card,#eof,#hxf') || !!(g && g.dialogOpen) || !!(root.EROEFFNUNG && EROEFFNUNG.playing) || !!(root.REGIE && REGIE.busy); };
let ersatzT = 0, hinweisT = 0;
function tapAt(X, Y) {   // Boden-Punkt in Welt-Punkten (render.js tap → FUND.tapAt); true = Tipp verbraucht
  const g = G(); if (!g || g.ghost || g.tool) return false; const r = rec(); if (!r) return false; const fx = Math.floor(X / 16), fy = Math.floor(Y / 16); if (root.GEBIET && GEBIET.owned && safe(() => !GEBIET.owned(fx, fy), false)) return false;   /* 38-LAND: Land im Nebel zeigt immer die Kaufkarte */
  if (spurenAn() && nahGenug()) { const sp = spurenBerechnen(); const auf = sp && (sp.tiles.some(([x, y]) => x === fx && y === fy) || sp.prints.some(([x, y]) => Math.abs(x - X) < 5 && Math.abs(y - Y) < 5) || istHut(r, fx, fy));
    if (auf) { if (busy()) { if (performance.now() - ersatzT > 2500) { ersatzT = performance.now(); safe(() => ui.toast(tx('spur'), false, true)); } return true; } entdecken(); return true; } }
  if (ZC && SIM()) { const s = SIM(), o0 = s.occ[fy * s.MW + fx]; if (o0 > 0) return false;   // Laterne/Bank/Blumen in der Zone: deren eigenes Fenster
    for (let k = 0; k <= 2; k++) { const x = fx + k, y = fy + k; if (!inZ(x, y) || istHut(r, x, y)) continue; if (s.objs.some(o => o.x === x && o.y === y && o.block && !o.bs)) { if (performance.now() - hinweisT > 1800) { hinweisT = performance.now(); safe(() => ui.toast(tx(entdeckt() ? 's_nach' : 's_vor'), false, true)); } return true; } } }
  return false; }

// ------------------------------------------------------------------------------------------------ Entdecken: Film → Gespräch → Album
let LAUF = false;
function entdecken() { const r = rec(); if (!r || r.st >= 2 || LAUF || !root.HEXENFILM) return false; LAUF = true; const j = jahr(day() - (hour() < 6 ? 1 : 0));
  const ok = HEXENFILM.play(foto => { safe(() => nachFilm(foto, j)); }, { klein: tx('f_klein'), gross: tx('f_gross', { j }), zeile: tx('f_zeile'), skip: tx('f_skip') });
  if (!ok) LAUF = false; return ok; }
function nachFilm(foto, j) { const r = rec(), E = st(); r.st = 2; r.d = day(); r.j = j; r.he = j; const hx = E.hx; hx.s = Math.max(hx.s || 0, 1); hx.h = hx.h || 0; hx.lb = hx.lb || [];
  if (!hx.lb.some(e => e.k === 'besuch')) hx.lb.push({ k: 'besuch', j, d: day() }); if (!hx.lb.some(e => e.k === 'stiefel')) hx.lb.push({ k: 'stiefel', n: pname() || '', d: day() });
  TUER = { bis: day() + (hour() >= 6 ? 1 : 0), h: 6 }; zc(); const o = hutObj(); if (o) zoneObjs(SIM().objs, r, true); else zoneObjs(SIM().objs, r, true);
  safe(() => { const s = S(); s.stat = s.stat || {}; s.stat.wilmaSeen = s.stat.wilmaSeen || 0; SIM().stat && SIM().stat('endlos'); });
  safe(() => SIM().save && SIM().save());
  const lines = ['d1', 'd2', 'd3'].map(k => tx(k)), lines2 = ['d4', 'd5'].map(k => tx(k)), IN = root.STORY_IN;
  const fertig = () => { LAUF = false; album(foto, j); };
  if (IN && IN.say) { IN.say({ who: tx('wer0'), portraitLook: null, lines, mood: 'naja', hester: 1 }); IN.say({ who: tx('wer'), portraitLook: null, lines: lines2, mood: 'nett', hester: 1, after: fertig }); portraitHaken(); }
  else fertig(); }
// Porträt im Dialogfenster: Hester statt Ersatz-Gesicht (wie story.js wilmaBild)
let portT = 0;
function portraitHaken() { clearInterval(portT); let n = 0; portT = setInterval(() => { n++; if (n > 400) { clearInterval(portT); return; } const d = document.querySelector('#kdlg'); if (!d) return; const nm = d.querySelector('.kd-name'), w = nm ? nm.textContent.trim() : ''; if (w !== tx('wer') && w !== tx('wer0')) return; const c = d.querySelector('.kd-port canvas.kpc'); if (!c || c._hx === w) return; c._hx = w; const p = root.HEXEART && HEXEART.port(); if (!p) return; const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.drawImage(p, 0, 0, c.width, c.height); }, 120); }
function sag(lines, o) { const IN = root.STORY_IN; if (!IN || !IN.say) { safe(() => ui.toast(lines.join(' '), false, true)); return; } IN.say(Object.assign({ who: tx('wer'), portraitLook: null, lines, mood: 'nett', hester: 1 }, o || {})); portraitHaken(); }
function albumTexte(j) { const L = root.GESCHTXT; if (!L) return; for (const l of ['de', 'en']) { const H = (root.HEXETXT || {})[l] || {}; L[l] = L[l] || {}; L[l].g_hexe_t = H.alb_t; L[l].g_hexe_ende = String(H.alb_ende || '').split('{j}').join(j); } }
function album(foto, j) { const AL = root.ALBUM; if (!AL) return; albumTexte(j); const gs = { id: 'hexe', n: 'Hester Magby', d: day() }, txt = (root.GESCH && GESCH.albumText) ? GESCH.albumText({ gs }) : tx('alb_t') + ' · Hester Magby. ' + tx('alb_ende', { j });
  safe(() => { /* 31-BUG: kein gemaltes Film-Bild mehr – echtes Foto vom Ort (geschichten.js fotoNachholen fährt bei Bedarf hin) */ void foto; AL.wunsch('gs:hexe', (rec().x + 3) * 16, (rec().y + 3) * 16, txt, { gs, bild: 'laterne' }); AL.klick({ seite: 'gs:hexe' }); }); }
function film() { if (!entdeckt() || LAUF || !root.HEXENFILM) return false; const r = rec(); return HEXENFILM.play(null, { klein: tx('f_klein'), gross: tx('f_gross', { j: r.j || jahr(r.d || 0) }), zeile: tx('f_zeile'), skip: tx('f_skip') }); }   // Wiedergabe aus dem Album

// ------------------------------------------------------------------------------------------------ Hester: Herzen, Fragen, Karte, Akte
const STUFEN = [0, 12, 28], hz = () => { const E = st(); return E ? Math.min(40, E.hx.h || 0) : 0; }, stufe = () => hz() >= 28 ? 2 : hz() >= 12 ? 1 : 0;
function herz(n, grund) { const E = st(); if (!E) return; E.hx.h = Math.min(40, (E.hx.h || 0) + n); if (grund) safe(() => ui.toast(tx('herz', { n }), true, true)); }
function lbText(e) { const n = e.n || pname(); if (e.k === 'besuch') return tx('lb_besuch', { j: e.j }); if (e.k === 'stiefel') return n ? tx('lb_stiefel').split('{name}').join(n) : tx('lb_stiefel0'); if (e.k === 'licht') return n ? tx('lb_licht').split('{name}').join(n) : tx('lb_licht0'); return ''; }
function frage(i, ort) { const E = st(), d = day(); if (ort !== 'huette') { sag([tx('q_nurHuette')]); return; } if (E.hx.fr === d) { sag([tx('q_heute')]); return; }
  if (i === 4 && !(E.hx.s >= 2)) return; E.hx.fr = d; const stf = stufe(), a = i === 4 ? tx('q4_a') : tx('q' + i + '_' + stf); herz(2, 1); sag([a]); schliessen(); }
const CSS = '#hx-karte,#hx-akte{position:fixed;left:50%;transform:translateX(-50%);z-index:61;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px var(--woodD,#5a3010),inset 0 3px 0 var(--papL,#fff6dc),0 6px 0 2px rgba(45,22,8,.45);color:var(--ink,#3a2410);font-family:inherit;box-sizing:border-box}'
  + '#hx-karte{bottom:calc(env(safe-area-inset-bottom) + 84px);width:min(92vw,400px);max-height:70vh;overflow:auto;padding:10px 14px 12px}#hx-karte h3{margin:0;font-size:24px;font-weight:400;line-height:1.08;color:var(--brass-hi,#7a4a10)}#hx-karte .hx-sub{font-size:16px;opacity:.75;margin:1px 0 4px}#hx-karte p{margin:4px 0 6px;font-size:18px;line-height:1.12}#hx-karte .hx-ger{font-size:16px;font-style:italic;opacity:.85;margin:2px 0 8px}'
  + '#hx-karte .hx-row,#hx-akte .hx-row{display:flex;gap:8px;justify-content:flex-end;align-items:center;flex-wrap:wrap}#hx-karte button,#hx-akte button{min-height:42px;min-width:96px;font-family:inherit}'
  + '#hx-akte{top:50%;transform:translate(-50%,-50%);width:min(94vw,460px);max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);display:flex;flex-direction:column;padding:10px 12px 10px}'
  + '#hx-akte .hx-kopf{display:flex;gap:10px;align-items:center;flex:0 0 auto}#hx-akte .hx-kopf canvas{width:64px;height:64px;image-rendering:pixelated;border:3px solid var(--brass,#b07a2a);border-radius:4px;background:radial-gradient(circle at 50% 40%,#5a4028,#22150b);flex:0 0 auto}'
  + '#hx-akte h3{margin:0;font-size:24px;font-weight:400;line-height:1.05;color:var(--brass-hi,#7a4a10)}#hx-akte .hx-st{font-size:16px}#hx-akte .hx-bar{height:8px;border:2px solid #6a4a20;border-radius:4px;background:#e8d4a8;margin-top:3px;position:relative;overflow:hidden}#hx-akte .hx-bar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#e86a6a,#b8383a)}'
  + '#hx-akte .hx-tabs{display:flex;gap:6px;margin:8px 0 6px;flex:0 0 auto}#hx-akte .hx-tabs button{flex:1;min-width:0;min-height:38px;padding:2px 6px}#hx-akte .hx-tabs button.an{background:var(--wood,#8a5228);color:#fff6dc}'
  + '#hx-akte .hx-body{flex:1 1 auto;min-height:60px;overflow:auto;font-size:17px;line-height:1.15;padding-right:2px}#hx-akte .hx-body dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:3px 10px}#hx-akte dt{opacity:.7}#hx-akte dd{margin:0}#hx-akte .hx-rand{margin-top:8px;font-size:15px;opacity:.8;font-style:italic}'
  + '#hx-akte .hx-body ul{margin:0;padding-left:18px}#hx-akte .hx-body li{margin:0 0 4px}#hx-akte .hx-q{display:flex;flex-direction:column;gap:6px}#hx-akte .hx-q button{text-align:left;min-height:40px}#hx-akte .hx-note{font-size:15px;opacity:.75;margin-top:6px}#hx-akte .hx-row{flex:0 0 auto;margin-top:8px}'
  + 'body.hx-offen #klern,body.hx-offen #toasts,body.hx-offen #banner{visibility:hidden!important}'
  + '@media (max-height:480px){#hx-akte .hx-kopf canvas{width:46px;height:46px}#hx-akte h3{font-size:20px}#hx-akte .hx-tabs{margin:4px 0}#hx-akte .hx-tabs button{min-height:32px}#hx-akte .hx-row{margin-top:4px}#hx-akte .hx-row button{min-height:34px}#hx-karte{max-height:calc(100vh - 110px)}}';
function css() { if (document.getElementById('hx-css')) return; const s = document.createElement('style'); s.id = 'hx-css'; s.textContent = CSS; document.head.appendChild(s); }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function schliessen() { for (const id of ['hx-karte', 'hx-akte']) { const e = document.getElementById(id); if (e) e.remove(); } document.body.classList.remove('hx-offen'); }
function platz(c) { const r = c.getBoundingClientRect(); let top = innerHeight; for (const id of ['dock', 'bBuild', 'bMenu', 'bMoney', 'bGoals', 'ktone']) { const e = document.getElementById(id); if (!e) continue; const d = e.getBoundingClientRect(); if (!d.width || !d.height) continue; if (d.right > r.left && d.left < r.right) top = Math.min(top, d.top); }
  const hud = document.getElementById('hud') || document.getElementById('top'), hb = hud ? hud.getBoundingClientRect().bottom : 60; let bottom = Math.max(10, innerHeight - top + 8); if (innerHeight - bottom - r.height < hb + 4) { bottom = Math.max(10, innerHeight - r.height - hb - 4); c.style.maxHeight = Math.max(160, innerHeight - hb - 16) + 'px'; } c.style.bottom = bottom + 'px'; }
const GER = ['g_hugo', 'g_vesper', 'g_alma', 'g_quill']; let gerI = 0;
function karte() { const r = rec(); if (!r || r.st < 2 || busy()) return false; css(); schliessen(); safe(() => root.BESONDER && BESONDER.close && BESONDER.close());
  // an späteren Hollow's Eves: Hester in der Tür, ein Glas zum Mitnehmen (+4 Herzen, einmal je Jahr)
  const d = day(), j = jahr(d - (hour() < 6 ? 1 : 0)); if ((istHE(d) && hour() >= 18 || istHE(d - 1) && hour() < 6) && r.he !== j) { r.he = j; herz(4, 1); sag([tx('h_spaeter')]); return true; }
  const c = document.createElement('div'); c.id = 'hx-karte'; const ger = tx(GER[gerI++ % GER.length]);
  c.innerHTML = '<h3>' + esc(tx('k_name')) + '</h3><div class="hx-sub">' + esc(tx('k_gebiet')) + '</div><p>' + esc(tx(r.lv >= 4 ? 'k_text4' : 'k_text')) + '</p><div class="hx-ger">' + esc(tx('k_geruecht')) + ': ' + esc(ger) + '</div><div class="hx-row"><button class="hx-n">' + esc(tx('k_zu')) + '</button><button class="hx-y pri">' + esc(tx('k_akte')) + '</button></div>';
  document.body.appendChild(c); document.body.classList.add('hx-offen'); platz(c); c.addEventListener('pointerdown', e => e.stopPropagation()); c.querySelector('.hx-n').onclick = schliessen; c.querySelector('.hx-y').onclick = () => akte('huette');
  safe(() => root.SND && SND.play('tick')); return true; }
let TAB = 'akte';
function akte(ort, tab) { if (!entdeckt()) return false; css(); schliessen(); const E = st(), h = hz(), s = stufe(); if (tab) TAB = tab; if (ort !== 'huette' && TAB === 'fragen') TAB = 'akte';
  const c = document.createElement('div'); c.id = 'hx-akte'; const nx = s < 2 ? STUFEN[s + 1] : 0;
  c.innerHTML = '<div class="hx-kopf"><canvas width="48" height="48"></canvas><div style="flex:1;min-width:0"><h3>Hester Magby</h3><div class="hx-st">' + esc(tx('st' + s)) + ' · ' + esc(tx('laune')) + ': ' + esc(tx('lw' + s)) + '</div><div class="hx-bar"><i style="width:' + Math.round(h / 40 * 100) + '%"></i></div>' + (nx ? '<div class="hx-st" style="font-size:calc(14px * var(--fzg, 1));opacity:.7">' + esc(tx('st_nx', { n: nx })) + '</div>' : '') + '</div></div>'
    + '<div class="hx-tabs"><button data-t="akte">' + esc(tx('r_akte')) + '</button><button data-t="buch">' + esc(tx('r_buch')) + '</button>' + (ort === 'huette' ? '<button data-t="fragen">' + esc(tx('r_fragen')) + '</button>' : '') + '</div><div class="hx-body"></div><div class="hx-row"><button class="hx-n">' + esc(tx('k_zu')) + '</button></div>';
  document.body.appendChild(c); document.body.classList.add('hx-offen'); c.addEventListener('pointerdown', e => e.stopPropagation()); const cv = c.querySelector('canvas'), g = cv.getContext('2d'); g.imageSmoothingEnabled = false; if (root.HEXEART) g.drawImage(HEXEART.port(), 0, 0);
  const body = c.querySelector('.hx-body'), zeig = t => { TAB = t; c.querySelectorAll('.hx-tabs button').forEach(b => b.classList.toggle('an', b.dataset.t === t));
    if (t === 'akte') body.innerHTML = '<b>' + esc(tx('a_titel')) + '</b><dl>' + [['a_name', 'a_namew'], ['a_wohn', 'a_wohnw'], ['a_alter', 'a_alterw'], ['a_beruf', 'a_berufw'], ['a_seit', 'a_seitw'], ['a_fam', 'a_famw'], ['a_bem', 'a_bemw']].map(([a, b]) => '<dt>' + esc(tx(a)) + '</dt><dd>' + esc(tx(b)) + '</dd>').join('') + '</dl><div class="hx-rand">' + esc(tx('a_rand')) + ': ' + esc(tx('a_zaehlt')) + ' ' + esc(tx('alb_leise')) + '</div>';
    else if (t === 'buch') body.innerHTML = '<ul>' + (E.hx.lb || []).map(e => '<li>' + esc(lbText(e)) + '</li>').join('') + '</ul>';
    else { const heute = E.hx.fr === day(); body.innerHTML = '<div class="hx-q">' + [1, 2, 3].concat(E.hx.s >= 2 ? [4] : []).map(i => '<button data-q="' + i + '"' + (heute ? ' disabled' : '') + '>' + esc(tx('q' + i)) + '</button>').join('') + '</div>' + (heute ? '<div class="hx-note">' + esc(tx('q_heute')) + '</div>' : '');
      body.querySelectorAll('button[data-q]').forEach(b => { b.onclick = () => frage(+b.dataset.q, 'huette'); }); } };
  c.querySelectorAll('.hx-tabs button').forEach(b => { b.onclick = () => zeig(b.dataset.t); }); c.querySelector('.hx-n').onclick = schliessen; zeig(TAB); safe(() => root.SND && SND.play('tick')); return true; }
// kleine Zahl: Deko in der Zone (Laterne, Bank, Blumen je einmal +4), beim Tageswechsel geprüft
function dekoHerzen() { const z = zoneRec(), E = st(); if (!z || !entdeckt()) return; const hx = E.hx; hx.dk = hx.dk || {};
  for (const b of S().b) { if (!DEKO[b.t] || b.x < z.x || b.y < z.y || b.x >= z.x + 6 || b.y >= z.y + 6 || hx.dk[b.t]) continue; hx.dk[b.t] = day(); herz(4, 0); if (b.t === 'lamp' && !(hx.lb || []).some(e => e.k === 'licht')) hx.lb.push({ k: 'licht', n: pname() || '', d: day() }); } }

// ------------------------------------------------------------------------------------------------ Hester als Figur (außerhalb von S.people)
let TUER = null;   // direkt nach dem Film: steht in der Tür bis zum Morgen
const HE = { kind: 'hexe', id: 'hester', first: 'Hester', st: 'out', x: 0, y: 0, anim: 0, moving: false, talkT: 0, age: 70, seed: 4242, look: { body: 'slim', skin: 's1', hair: { style: 'zopf', color: 'grau' }, face: { shape: 'oval' }, top: 'mantel:dunkelgruen', shoes: 'stiefel:braun', color: 'gruen' } };
const nebelNacht = d => { const s = Math.floor(d / 12), h = (Math.imul(d * 2654435761 ^ 0x5bd1e995, 1) >>> 0) / 4294967296; return h < ((s % 4) >= 2 ? 0.28 : 0.14); };   // Herbst/Winter öfter
let GANG = null;   // { d, pts: [[x, y, halt]], len }
function gangPlanen() { const r = rec(), s = SIM(), Sx = S(); if (!r || !Sx) return null; const tuer = [r.x + 4, r.y + 3], zielB = [];
  const b1 = Sx.b.find(b => b.t === 'bahnsteig') || Sx.b.find(b => b.t === 'bushalt'), b2 = Sx.b.find(b => b.t === 'kapelle') || Sx.b.find(b => b.t === 'friedhof'), b3 = ['gemischt', 'kiosk', 'supermarkt'].map(t => Sx.b.find(b => b.t === t && !b.closed)).find(Boolean);
  for (const b of [b1, b2, b3]) if (b) zielB.push(safe(() => s.doorOf(b), null)); const stops = [tuer].concat(zielB.filter(Boolean)).concat([tuer]), pts = [];
  for (let i = 0; i < stops.length - 1; i++) { const p = safe(() => s.pathFor(stops[i][0], stops[i][1], stops[i + 1][0], stops[i + 1][1]), null); if (!p) { if (i === 0) return null; continue; } for (const q of p) pts.push([q[0], q[1], 0]); if (pts.length) pts[pts.length - 1][2] = i < stops.length - 2 ? 1 : 0; }
  if (pts.length < 4) return null; let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return { d: day(), pts, len }; }
function anGang(g, f) { const halt = g.pts.filter(p => p[2]).length, haltL = 0.06, laufL = Math.max(0.1, 1 - halt * haltL); let rest = f, i = 1, acc = 0;
  const zuL = laufL / g.len; for (; i < g.pts.length; i++) { const a = g.pts[i - 1], b = g.pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (rest <= d * zuL) { const t = d ? rest / (d * zuL) : 0; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, true]; } rest -= d * zuL; if (b[2]) { if (rest <= haltL) return [b[0], b[1], false]; rest -= haltL; } }
  const e = g.pts[g.pts.length - 1]; return [e[0], e[1], false]; }
function wo() { const r = rec(); if (!r || r.st < 2) return null; const d = day(), h = hour(), E = st(), tuer = [(r.x + 4) * 16 + 4, (r.y + 3) * 16 + 11], pfad = [(r.x + 5) * 16 + 8, (r.y + 3) * 16 + 11];
  if (TUER && (d < TUER.bis || (d === TUER.bis && h < TUER.h))) return { x: tuer[0], y: tuer[1], pose: 'std', dir: 0, moving: false };
  if (E.hx.walk === d && h >= 22 && h < 23.5) { if (!GANG || GANG.d !== d) GANG = gangPlanen(); if (GANG) { const [x, y, m] = anGang(GANG, (h - 22) / 1.5); return { x, y, pose: 'std', moving: m }; } }
  if (h >= 6 && h < 8) { const k = (h - 6) / 2, ph = Math.floor(k * 8) % 4; return { x: pfad[0] + (ph === 1 ? 4 : ph === 3 ? -4 : 0), y: pfad[1], pose: ph % 2 ? 'std' : 'pick', moving: false }; }   // Kräuterbeet am Pfad
  if (h >= 16 && h < 18) { const sp = r.fest ? SPUR_FEST : [], L = [pfad].concat(sp.slice(0, 2).map(([x, y]) => [x * 16 + 8, y * 16 + 11])), k = (h - 16) / 2, seg = Math.floor(k * 10), stop = seg % 2 === 0, idx = Math.min(L.length - 1, Math.floor(seg / 2) % L.length), q = L[idx], nx = L[(idx + 1) % L.length], t = (k * 10) % 1;
    return stop ? { x: q[0], y: q[1], pose: 'pick', moving: false } : { x: q[0] + (nx[0] - q[0]) * t, y: q[1] + (nx[1] - q[1]) * t, pose: 'std', moving: true }; }   // sammelt am Hain
  return null; }
function figuren(list) { try { const p = wo(); if (!p || !root.HEXEART || !root.PEOPLE) { HE.da = 0; return; } const e = HE, dx = p.x - e.x, dy = p.y - e.y;
    if (!e.da) { e.x = p.x; e.y = p.y; e._px = p.x; e._py = p.y; } else { e.anim += Math.hypot(dx, dy) * 0.18; e.x = p.x; e.y = p.y; } e.da = 1; e.moving = !!p.moving && Math.hypot(dx, dy) > 0.01; if (p.dir != null && !e.moving) e._dir = p.dir;
    e._fig = HEXEART.fig(p.pose); e._figL = PEOPLE.lookNow(e); list.push(e); } catch (x) { /* Bild nie wegen Hester stören */ } }
let nachtT = -1;
function tapFigur(X, Y) { const e = HE; if (!e.da) return false; if (Math.abs(X - e.x) > 10 || Math.abs(Y - (e.y - 3)) > 14) return false; const g = G(); if (g && (g.ghost || g.tool)) return false; if (busy()) return true;
  const h = hour(), r = rec(), nahHuette = Math.abs(e.x - (r.x + 4) * 16) < 40 && Math.abs(e.y - (r.y + 3) * 16) < 40;
  if (!nahHuette && (h >= 22 || h < 6)) { const E = st(); if (E.hx.nt !== day()) { E.hx.nt = day(); herz(2, 1); } akte('stadt'); return true; }   // nachts in der Stadt: nur Nicken, Akte ohne Fragen
  akte('huette'); return true; }

// ------------------------------------------------------------------------------------------------ Tageslauf, alte Spielstände, Hain
let lastS = null, lastD = -1, lastKind = '';
function migration() { const s = S(), r0 = rec(); if (!s || r0 || !SIM().objs) return; const E = st(); const p = platzSuche(); if (!p) return; const hain = p.n >= 14 ? 0 : 1;
  E.a.hexe = { st: 0, x: p.x, y: p.y, fest: 0, hain, he: -1 }; E.z = E.z.filter(z => z.id !== 'hexe'); E.z.push({ id: 'hexe', x: p.x, y: p.y, w: 6, h: 6, an: hain ? 0 : 1 }); zc(); if (!hain) zoneObjs(SIM().objs, rec(), true); }
function hainPruefen() { const r = rec(), z = zoneRec(); if (!r || !r.hain || !z) return; const d = day();
  if (r.hain === 1 && endlos() && monat(d) === OKT && dom(d) <= HE_DOM) {   // im Oktober: Platz erneut prüfen (Zone entsteht nie auf Bebautem), dann wächst der Hain
    const s = SIM(); let ok = true; for (let j = 0; j < 6 && ok; j++) for (let i = 0; i < 6; i++) if (s.occ[(r.y + j) * s.MW + r.x + i] > 0 || s.ter(r.x + i, r.y + j) !== s.TER.GRASS) { ok = false; break; }
    if (!ok) { const p = platzSuche(); if (!p) return; r.x = z.x = p.x; r.y = z.y = p.y; } r.hain = 2; z.an = 1; zc(); zoneObjs(SIM().objs, r, true); return; }
  if (r.hain === 2) zoneObjs(SIM().objs, r, true); }
function tageswechsel() { const E = st(), d = day(); if (!E) return; hainPruefen(); dekoHerzen();
  const sz = Math.floor(d / 12); if (E.hx.ns !== sz) { E.hx.ns = sz; E.hx.n = 0; } if (entdeckt() && E.hx.walk !== d && E.hx.n < 2 && nebelNacht(d)) { E.hx.walk = d; E.hx.n++; } }
function poll() { const s = S(), g = G(); if (!s || !g || !g.started) return; st();
  if (s !== lastS) { lastS = s; lastD = s.day; lastKind = ''; SPUR = null; GANG = null; TUER = null; HE.da = 0; zc(); if (!rec()) setTimeout(() => safe(migration), 1500); const r = rec(); if (r && r.j) albumTexte(r.j); }
  if (s.day !== lastD) { lastD = s.day; safe(tageswechsel); }
  if (occOffen) occNeu();
  const r = rec(); if (!r || !(zoneRec() || {}).an) return; const k = hutKind(r); if (k !== lastKind) { const o = hutObj(); if (o && o.kind !== k) { o.kind = k; safe(() => root.VIEW && VIEW.changed('o', o)); } lastKind = k; if (k === 'hx_huette1e') safe(() => root.HEXENFILM && HEXENFILM.prewarm()); } }
setInterval(() => safe(poll), 1000);

// ------------------------------------------------------------------------------------------------ Einhängen (fremde Module nur umhüllen)
function haken() { let ok = true;
  const B = root.BESONDER; if (B && !B._hx) { B._hx = 1;
    const g0 = B.gen; B.gen = function (objs) { const r = g0.apply(this, arguments); safe(() => gen(objs)); return r; };
    const at0 = B.at; B.at = function (x, y) { const r = rec(); if (r && istHut(r, x, y) && (r.st >= 2)) return 'hx_huette'; return at0.apply(this, arguments); };
    const f0 = B.found; B.found = function () { const a = f0.apply(this, arguments); return entdeckt() || spurenAn() && nahGenug() ? a.concat(['hx_huette']) : a; };
    const t0 = B.tap; B.tap = function (id) { if (id === 'hx_huette') { if (!entdeckt()) { if (spurenAn() && nahGenug()) { if (busy()) { safe(() => ui.toast(tx('spur'), false, true)); return true; } return entdecken(); } return false; } return karte(); } return t0.apply(this, arguments); };
    const d0 = B.draw; B.draw = function () { const r = d0.apply(this, arguments); try { zeichne.apply(null, arguments); } catch (e) { if (!B.draw._e) { B.draw._e = 1; console.warn('HEXE draw', e); } } return r; }; B.draw._gs = d0._gs; } else if (!B) ok = false;
  const F = root.FUND; if (F && !F._hx) { F._hx = 1; const t1 = F.tapAt; F.tapAt = function (X, Y) { if (safe(() => tapAt(X, Y), false)) return true; return t1.apply(this, arguments); }; } else if (!F) ok = false;
  const K = root.K3GAST; if (K && !K._hx) { K._hx = 1; const f1 = K.figuren, t2 = K.tapAt; K.figuren = function (list) { const r = f1.apply(this, arguments); figuren(list); return r; }; K.tapAt = function (X, Y) { if (safe(() => tapFigur(X, Y), false)) return true; return t2.apply(this, arguments); }; } else if (!K) ok = false;
  return ok; }
if (!haken()) { let n = 0; const w = setInterval(() => { if (haken() || ++n > 60) clearInterval(w); }, 250); }
// Bau-Hinweis (sim.js whyNot → 's_hx_bau')
safe(() => { Object.assign(I18N.de, { s_hx_bau: root.HEXETXT.de.s_bau }); Object.assign(I18N.en, { s_hx_bau: root.HEXETXT.en.s_bau }); });

// ------------------------------------------------------------------------------------------------ Prüfhilfen (nur für Tests)
const test = {
  hollowsEve(h, jahrIdx) { const s = S(); const y = jahrIdx != null ? jahrIdx : Math.floor(s.day / 48) + (monat(s.day) > OKT || (monat(s.day) === OKT && dom(s.day) > HE_DOM) ? 1 : 0); s.day = y * 48 + 31; s.time = (h == null ? 19 : h) / 24; lastD = s.day; SPUR = null; return { day: s.day, he: istHE(s.day), j: jahr(s.day) }; },
  endlos() { const s = S(); s.flags.free = 1; return endlos(); },
  spuren: () => { const sp = spurenBerechnen(); return sp ? { tiles: sp.tiles, n: sp.prints.length, first: sp.prints[0], vis: sp.vis.length, mitte: sp.vis[sp.vis.length >> 1] || sp.prints[0] } : null; },
  entdecken, nachFilm: () => nachFilm(null, jahr(day())), tuerWeg: () => { TUER = null; }, zone: () => ZC && ZC.slice(), rec, st, karte, akte, figur: () => (HE.da ? { x: HE.x, y: HE.y, moving: HE.moving } : null), wo, migration, platzSuche, zoneObjs: () => zoneObjs(SIM().objs, rec(), true), gangPlanen, nebelNacht, herz,
};
root.HEXE = { zone, zoneRect, erlaubt, malOk, tapAt, film, karte, akte, entdeckt, spurenAn, tx, test, get figur() { return HE; } };
})(window);
