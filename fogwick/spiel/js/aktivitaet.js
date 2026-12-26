// aktivitaet.js – Freizeit-Aktivitäten der Bewohner (Agent AKT). Recherche: konzept/Aktivitaeten Bewohner.md
// Arbeitet nur von außen über vorhandene Schnittstellen (keine fremde Datei geändert):
//  - PEOPLE.tick / PEOPLE.move / PEOPLE.lookNow werden umhüllt (sim.js ruft sie über window.PEOPLE auf),
//  - PEOPLEART.make wird umhüllt (Requisiten aus aktivitaet-art.js werden ins Figuren-Bild gemalt),
//  - G.person wird umhüllt (Akte „gerade: …“).
// Nur freie Zeit wird bereichert: „daheim Hobby“, Ausflüge an See/Park/Spielplatz und die Dränge joggen/angeln/spaziergang/skizzen.
// Läden und Lokale werden nie „gestohlen“ (deren Umsatz bleibt). Zustand liegt in einer WeakMap (kommt nicht in den Spielstand);
// im Spielstand steht höchstens act.akt (kurzer Name) – alte Spielstände laden unverändert.
(() => {
'use strict';
if (!window.PEOPLE || !window.SIM || !window.G) return;
const PE = window.PEOPLE;
const W_ = 2, T = 16, ROLL_T = [1, 3, 4, 5];   // TER: GRASS 0, COBBLE 1, WATER 2, DIRT 3, STREET 4, CROSS 5
const R = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, pick = a => a[(R() * a.length) | 0];
const S = () => SIM.S, now = () => S().tick, hour = () => S().time * 24, raining = () => S().rainT > 0, snowLies = () => (S().snow || 0) >= 0.3;   // 28-WINTER
const inWin = (h, a, b) => a < b ? h >= a && h < b : h >= a || h < b;
const en = () => window.LANG === 'en';
const ter = (x, y) => SIM.ter(x, y);
const WV = [[1, 0], [0, 1], [0, -1], [-1, 0]];

// ---------- Aktivitäten (Tabelle aus der Recherche) ----------
// age: [[von, bis, Gewicht] …] · h: Stunden-Fenster (eines oder mehrere) · sea: Jahreszeiten 0 Frühling 1 Sommer 2 Herbst 3 Winter (seaW = Gewicht)
// at: Orte in Vorliebe (heim = vor dem Haus, strasse = rund ums Haus, park, spiel = Spielplatz, see = Ufer, wasser/eis = auf dem See)
// mode: stand | walk (läuft) | roll (gleitet, Standbild) | boat | swim | ice · like: Interessen/Eigenschaften → Gewicht · arch: Archetyp-Faktor
// fun/calm/contact: Wirkung je Takt (Spaß, Stress-Abbau, Kontakt) · pair: braucht Partner (neben | gegen | decke | weit) · solo: Ausweiche ohne Partner
const AKT = {
  skate: { de: 'fährt Skateboard', en: 'skateboarding', wde: 'Skateboard fahren', wen: 'skateboarding', age: [[11, 19, 1]], h: [[13, 20.5]], sea: [0, 1, 2], at: ['strasse', 'park'], mode: 'roll', v: 30, prop: 'skate', like: { sport: 2, musik: 1, arcade: 1.2, draufgaenger: 2, rebell: 2, abenteuerlustig: 1.5 }, arch: { arcadekid: 2.5 }, fun: 4, calm: 1.5 },
  bmx: { de: 'fährt BMX', en: 'riding a BMX', wde: 'BMX fahren', wen: 'BMX riding', age: [[8, 16, 1]], h: [[13, 19.5]], sea: [0, 1, 2], at: ['strasse', 'spiel'], mode: 'roll', v: 32, prop: 'bmx', like: { sport: 2, arcade: 1, abenteuerlustig: 1.5, draufgaenger: 1.5 }, arch: { arcadekid: 2 }, male: 1.4, fun: 4, calm: 1 },
  rad: { de: 'macht eine Radrunde', en: 'out for a bike ride', wde: 'Rad fahren', wen: 'a bike ride', age: [[8, 74, 1]], h: [[9, 19]], sea: [0, 1, 2], at: ['strasse'], mode: 'roll', v: 25, prop: 'rad', like: { natur: 1.5, sport: 1.2, fruehaufsteher: 0.5 }, arch: { sportler: 1.5, beamter: 1.2, landwirt: 1.1 }, fun: 2.5, calm: 2 },
  rollschuh: { de: 'fährt Rollschuh', en: 'roller skating', wde: 'Rollschuh fahren', wen: 'roller skating', age: [[9, 26, 1]], h: [[14, 20.5]], sea: [0, 1, 2], at: ['strasse', 'park'], mode: 'roll', v: 23, prop: 'rollschuh', like: { tanz: 2, musik: 1.5, sport: 1 }, arch: { nachtschwaermer: 2, arcadekid: 1.4 }, female: 1.5, fun: 4, calm: 1 },
  walkman: { de: 'hört Kassette im TapeTrotter', en: 'listening to a tape', wde: 'Musik hören', wen: 'listen to music', age: [[12, 26, 1]], h: [[10, 21.5]], sea: [0, 1, 2], at: ['park', 'see', 'heim'], mode: 'stand', look: { acc: 'walkman:schwarz' }, like: { musik: 3, duester: 1, vertraeumt: 1 }, arch: { gothic: 2, nachtschwaermer: 1.5, arcadekid: 1.3 }, fun: 2, calm: 3 },
  huepfen: { de: 'spielt Himmel und Hölle', en: 'playing hopscotch', wde: 'Himmel und Hölle spielen', wen: 'play hopscotch', age: [[6, 11, 1.4]], h: [[13, 19]], sea: [0, 1, 2], at: ['heim', 'spiel'], mode: 'stand', prop: 'huepfen', like: {}, female: 1.3, fun: 4, contact: 1.5 },
  seil: { de: 'springt Seil', en: 'skipping rope', wde: 'Seil springen', wen: 'skip rope', age: [[6, 12, 1.2]], h: [[13, 19]], sea: [0, 1, 2], at: ['heim', 'spiel'], mode: 'stand', prop: 'seil', like: { sport: 1 }, female: 1.3, fun: 4 },
  ball: { de: 'kickt mit dem Ball', en: 'kicking a ball about', wde: 'Ball spielen', wen: 'play ball', age: [[7, 16, 1]], h: [[13, 19.5]], sea: [0, 1, 2], at: ['spiel', 'park'], mode: 'walk', v: 20, near: 2, prop: 'ball', like: { sport: 2.5 }, male: 1.4, fun: 4, contact: 1.5 },
  drachen: { de: 'lässt einen Drachen steigen', en: 'flying a kite', wde: 'Drachen steigen lassen', wen: 'fly a kite', age: [[6, 13, 1.2], [63, 85, 0.35]], h: [[11, 17]], sea: [2, 0], seaW: { 2: 3, 0: 0.5 }, at: ['park', 'see'], mode: 'stand', prop: 'drachen', like: { natur: 1 }, fun: 4, calm: 1 },
  schneemann: { snow: 1 /* 28-WINTER */, de: 'baut einen Schneemann', en: 'building a snowman', wde: 'Schneemann bauen', wen: 'build a snowman', age: [[5, 12, 2]], h: [[10, 16]], sea: [3], at: ['heim', 'park'], mode: 'stand', prop: 'schneemann', like: {}, fun: 4, contact: 1 },
  schlitten: { snow: 1 /* 28-WINTER */, de: 'fährt Schlitten', en: 'sledging', wde: 'Schlitten fahren', wen: 'sledging', age: [[5, 13, 2]], h: [[10, 17]], sea: [3], at: ['park', 'spiel'], mode: 'roll', v: 15, near: 3, prop: 'schlitten', like: { abenteuerlustig: 1 }, fun: 4 },
  eislauf: { snow: 1 /* 28-WINTER */, de: 'läuft Schlittschuh auf dem See', en: 'ice skating on the lake', wde: 'Eislaufen', wen: 'ice skating', age: [[8, 40, 1.4]], h: [[10, 20]], sea: [3], at: ['eis'], mode: 'ice', v: 20, prop: 'eislauf', like: { sport: 1.5, tanz: 1.5 }, fun: 4, contact: 1 },
  joggen: { de: 'geht joggen', en: 'out jogging', wde: 'joggen', wen: 'a jog', age: [[18, 62, 1]], h: [[6, 9.5], [17, 20]], sea: [0, 1, 2, 3], at: ['park', 'see', 'strasse'], mode: 'walk', v: 27, anim: 1.5, look: { head: 'stirnband' }, rain: 'ok', like: { sport: 3 }, arch: { sportler: 3 }, fun: 2, calm: 4 },
  angeln: { de: 'angelt am See', en: 'fishing at the lake', wde: 'angeln', wen: 'fishing', age: [[14, 82, 1]], h: [[5, 9.5], [15, 21]], sea: [0, 1, 2], at: ['see'], mode: 'stand', face: 1, prop: 'angeln', like: { angeln: 4, natur: 1, gelassen: 1, eigenbroetler: 1 }, arch: { landwirt: 1.5, arbeiter: 1.2 }, male: 1.3, fun: 1.5, calm: 4 },
  ruder: { de: 'rudert über den See', en: 'rowing on the lake', wde: 'Ruderboot fahren', wen: 'rowing', age: [[16, 70, 1]], h: [[10, 19]], sea: [1, 0], seaW: { 1: 1, 0: 0.4 }, at: ['wasser'], mode: 'boat', v: 8, prop: 'ruder', like: { natur: 1.2, sport: 1, romantisch: 1.5, abenteuerlustig: 1 }, fun: 3, calm: 3 },
  tret: { de: 'fährt Tretboot', en: 'on a pedal boat', wde: 'Tretboot fahren', wen: 'a pedal boat', age: [[8, 50, 1]], h: [[10, 18]], sea: [1], at: ['wasser'], mode: 'boat', v: 7, prop: 'tret', like: {}, fun: 4, calm: 1 },
  segeln: { hafen: 1 /* 29-BOOTE */, de: 'segelt über den See', en: 'sailing on the lake', wde: 'segeln', wen: 'sailing', age: [[12, 72, 1]], h: [[10, 19]], sea: [0, 1, 2], at: ['wasser'], mode: 'boat', v: 11, prop: 'segeln', like: { natur: 1.5, sport: 1.5, abenteuerlustig: 1.5 }, fun: 4, calm: 3 },
  bootangeln: { hafen: 1 /* 29-BOOTE */, anchor: 1, de: 'angelt draußen im Boot', en: 'fishing out on the lake', wde: 'im Boot angeln', wen: 'fishing from a boat', age: [[14, 80, 1]], h: [[6, 10], [15, 20.5]], sea: [0, 1, 2], at: ['wasser'], mode: 'boat', v: 7, prop: 'bootangeln', like: { angeln: 4, natur: 1, gelassen: 1 }, fun: 2, calm: 4 },
  schwimmen: { de: 'schwimmt im See', en: 'swimming in the lake', wde: 'schwimmen', wen: 'a swim', age: [[8, 60, 1.2]], h: [[11, 18]], sea: [1], at: ['wasser'], mode: 'swim', v: 6, prop: 'schwimmen', like: { sport: 2, draufgaenger: 1 }, fun: 4, calm: 2 },
  enten: { de: 'füttert die Enten', en: 'feeding the ducks', wde: 'Enten füttern', wen: 'feed the ducks', age: [[4, 10, 0.8], [60, 95, 1.2]], h: [[9, 17]], sea: [0, 1, 2, 3], at: ['see'], mode: 'stand', face: 1, prop: 'enten', like: { tiere: 3, tierlieb: 2 }, arch: { rentner: 2 }, fun: 2, calm: 2.5 },
  zeitung: { de: 'liest Zeitung im Grünen', en: 'reading the paper outdoors', wde: 'Zeitung lesen', wen: 'read the paper', age: [[40, 95, 1]], h: [[8, 18]], sea: [0, 1, 2], at: ['park', 'see'], mode: 'stand', prop: 'zeitung', like: { lesen: 2.5, klatsch: 1, gewohnheitstier: 1 }, arch: { rentner: 1.5, beamter: 1.5, wohlhabend: 1.3 }, fun: 1.5, calm: 2 },
  schach: { de: 'spielt Schach', en: 'playing chess', wde: 'Schach spielen', wen: 'a game of chess', age: [[50, 95, 1]], h: [[10, 18]], sea: [0, 1, 2], at: ['park'], mode: 'stand', prop: 'schach', pair: 'gegen', solo: 'zeitung', like: { lesen: 1, ruhe: 1.5, gelassen: 1, scharfe_augen: 1.5 }, arch: { rentner: 2 }, fun: 2, calm: 2, contact: 2 },
  spazieren: { de: 'geht spazieren', en: 'out for a stroll', wde: 'spazieren gehen', wen: 'a stroll', age: [[25, 99, 1]], h: [[8, 20]], sea: [0, 1, 2, 3], at: ['park', 'see', 'strasse'], mode: 'walk', v: 12, like: { natur: 1.5, ruhe: 1 }, arch: { rentner: 1.5, beamter: 1.2 }, fun: 1.5, calm: 2.5 },
  laterne: { de: 'macht einen Abendspaziergang', en: 'on an evening stroll', wde: 'einen Abendspaziergang machen', wen: 'an evening stroll', age: [[18, 80, 1]], h: [[19, 23]], sea: [0, 1, 2], at: ['park', 'see', 'strasse'], mode: 'walk', v: 11, pair: 'neben', solo: 'spazieren', like: { romantisch: 4 }, fun: 2, calm: 2, contact: 3 },
  schirm: { de: 'spaziert mit Schirm im Regen', en: 'strolling in the rain', wde: 'im Regen spazieren', wen: 'a rainy walk', age: [[16, 90, 1]], h: [[8, 21]], sea: [0, 1, 2, 3], rain: 'only', at: ['strasse', 'park'], mode: 'walk', v: 12, prop: 'schirm', like: { romantisch: 1.5, gelassen: 1.5, vertraeumt: 1.5 }, fun: 1.5, calm: 2 },
  picknick: { de: 'macht Picknick', en: 'having a picnic', wde: 'Picknick machen', wen: 'a picnic', age: [[16, 75, 1]], h: [[11, 17]], sea: [0, 1], at: ['park', 'see'], mode: 'stand', prop: 'picknick', pair: 'decke', like: { essen: 2, natur: 1.5, geniesser: 2 }, fun: 3, calm: 1.5, contact: 2.5 },
  grill: { de: 'grillt vor dem Haus', en: 'having a barbecue', wde: 'grillen', wen: 'a barbecue', age: [[22, 65, 1]], h: [[17, 21]], sea: [0, 1, 2], at: ['heim'], mode: 'stand', prop: 'grill', like: { essen: 2, trinken: 1.5, geniesser: 1.5 }, arch: { arbeiter: 1.5 }, male: 1.3, fun: 3, calm: 1 },
  garten: { de: 'arbeitet im Garten', en: 'gardening', wde: 'Gartenarbeit', wen: 'gardening', age: [[35, 90, 1]], h: [[8, 18]], sea: [0, 1, 2], at: ['heim'], mode: 'stand', prop: 'garten', like: { natur: 2.5, fruehaufsteher: 1, gewohnheitstier: 1 }, arch: { landwirt: 2, rentner: 1.8 }, fun: 1.5, calm: 3 },
  schrauben: { de: 'repariert das Fahrrad', en: 'fixing a bike', wde: 'am Fahrrad schrauben', wen: 'fix a bike', age: [[13, 65, 1]], h: [[10, 18]], sea: [0, 1, 2], at: ['heim'], mode: 'stand', prop: 'schrauben', like: { basteln: 3, autos: 1.5 }, arch: { arbeiter: 1.3 }, male: 1.3, fun: 2, calm: 2 },
  gitarre: { de: 'spielt Gitarre', en: 'playing guitar', wde: 'Gitarre spielen', wen: 'play guitar', age: [[14, 35, 1]], h: [[17, 22.5]], sea: [0, 1, 2], at: ['park', 'see'], mode: 'stand', prop: 'gitarre', like: { musik: 3, kunst: 1, romantisch: 1, nachtaktiv: 1 }, arch: { gothic: 1.3, kuenstler: 1.5, nachtschwaermer: 1.2 }, fun: 3, calm: 2 },
  malen: { de: 'malt an der Staffelei', en: 'painting at an easel', wde: 'malen', wen: 'painting', age: [[16, 85, 1]], h: [[10, 19]], sea: [0, 1, 2], at: ['park', 'see'], mode: 'stand', prop: 'malen', like: { kunst: 4 }, arch: { kuenstler: 3 }, fun: 2, calm: 4 },
  sterne: { de: 'schaut durchs Fernrohr in die Sterne', en: 'stargazing through a telescope', wde: 'Sterne gucken', wen: 'stargazing', age: [[13, 85, 1]], h: [[21, 1]], sea: [0, 1, 2, 3], at: ['park', 'see'], mode: 'stand', prop: 'sterne', like: { vertraeumt: 2, duester: 1, natur: 0.5 }, base: 0.5, fun: 2, calm: 3 },
  // 29-LEBEN: Runden-Aktivitäten – nur als Verabredung (js/eigenes-leben.js), nie zufällig gewürfelt
  lampe: { runde: 1, de: 'streift mit der Taschenlampe durch den Wald', en: 'roaming the woods with a torch', wde: 'Taschenlampen-Wald', wen: 'torches in the woods', age: [[12, 20, 1]], h: [[18.5, 23]], sea: [0, 1, 2, 3], at: ['wald'], mode: 'walk', v: 10, prop: 'lampe', like: {}, fun: 4, contact: 2 },
  band: { runde: 1, de: 'probt mit der Band in der Garage', en: 'band practice in the garage', wde: 'Bandprobe', wen: 'band practice', age: [[13, 40, 1]], h: [[15, 21.5]], sea: [0, 1, 2, 3], at: ['heim'], mode: 'stand', prop: 'egit', like: {}, fun: 4, calm: 2, contact: 2 },
  kassette: { runde: 1, de: 'tauscht Kassetten', en: 'swapping tapes', wde: 'Kassetten tauschen', wen: 'swapping tapes', age: [[11, 32, 1]], h: [[10, 20]], sea: [0, 1, 2, 3], at: ['laden'], mode: 'stand', prop: 'kassette', like: {}, fun: 3, contact: 3 },
  brett: { runde: 1, de: 'spielt Brettspiele', en: 'playing board games', wde: 'Brettspielabend', wen: 'board-game night', age: [[9, 95, 1]], h: [[16, 22.5]], sea: [0, 1, 2], at: ['heim'], mode: 'stand', prop: 'brett', like: {}, fun: 3, calm: 2, contact: 3 },
  radtour: { runde: 1, de: 'ist auf Radtour', en: 'on a bike tour', wde: 'Radtour', wen: 'a bike tour', age: [[9, 72, 1]], h: [[8, 20]], sea: [0, 1, 2], at: ['see', 'strasse'], mode: 'roll', v: 24, prop: 'rad', like: {}, fun: 3, calm: 2, contact: 2 },
  frisbee: { de: 'wirft Frisbee', en: 'throwing a frisbee', wde: 'Frisbee werfen', wen: 'frisbee', age: [[13, 30, 1]], h: [[13, 19]], sea: [0, 1], at: ['park'], mode: 'stand', prop: 'frisbee', pair: 'weit', solo: 'walkman', like: { sport: 2 }, fun: 3, contact: 2 },
};
const URGE = { joggen: ['joggen', 'schirm'], angeln: ['angeln', 'enten', 'spazieren'], spaziergang: ['spazieren', 'laterne', 'schirm', 'enten', 'zeitung'], skizzen: ['malen', 'zeitung'] };
const PAIR_OFF = { gegen: 10, weit: 15 };

// ---------- Zustand (nicht im Spielstand) ----------
const AK = new WeakMap(), ACTIVE = new Set(), SEEN = new WeakMap();   // SEEN: zuletzt gesehene Tätigkeit (nicht im Spielstand)
const ageW = (a, age) => { for (const r of a.age) if (age >= r[0] && age <= r[1]) return r[2]; return 0; };
const hourOk = (a, h) => a.h.some(w => inWin(h, w[0], w[1]));
const homeOf = p => p.home ? SIM.bOf(p.home) : null;
const tileOf = p => [(p.x / T) | 0, ((p.y - 3) / T) | 0];
const pxOf = (x, y) => [x * T + 8, y * T + 11];

// ---------- See (Wasser-Kacheln und Ufer) ----------
let lake = null, lakeK = null, lakeV = -1;
// größter See der Karte (Teiche zählen mit); Ziel = erreichbare Ufer-Kachel (SIM.seeSpot als Vorzug)
function lakeData() {
  const sp0 = SIM.seeSpot(); if (!sp0) return null; const tv = SIM.terVer || 0; if (lakeK === sp0 && lakeV === tv && lake !== undefined) return lake;   // 29-BOOTE: auch nach Geländeänderung (29-WASSER)
  lakeK = sp0; lakeV = tv; lake = null; const MW = SIM.MW || 60, MH = SIM.MH || 40, seen = new Uint8Array(MW * MH); let best = null;
  for (let y0 = 0; y0 < MH; y0++) for (let x0 = 0; x0 < MW; x0++) {
    if (seen[y0 * MW + x0] || !wOk(x0, y0)) continue; const water = [], q = [[x0, y0]]; seen[y0 * MW + x0] = 1;
    while (q.length) { const c = q.pop(); water.push(c); for (const [dx, dy] of WV) { const x = c[0] + dx, y = c[1] + dy; if (x < 0 || y < 0 || x >= MW || y >= MH || seen[y * MW + x] || !wOk(x, y)) continue; seen[y * MW + x] = 1; q.push([x, y]); } }
    const home = water.some(w => Math.abs(w[0] - sp0.x) + Math.abs(w[1] - sp0.y) === 1);   // der See, den people.js schon nutzt, hat Vorrang (ab 8 Kacheln)
    if (!best || (home && water.length >= 8) || (!best.home && water.length > best.length)) { best = water; best.home = home && water.length >= 8; }
  }
  if (!best) return null; const wset = new Set(best.map(w => w[0] + ',' + w[1]));
  const shore = [], sk = new Set(); for (const [x, y] of best) for (const [dx, dy] of WV) { const X = x + dx, Y = y + dy, k = X + ',' + Y; if (ter(X, Y) === W_ || sk.has(k) || (SIM.unlocked && !SIM.unlocked(X, Y))) continue; sk.add(k); shore.push([X, Y, -dx, -dy]); }
  let sp = shore.some(s => s[0] === sp0.x && s[1] === sp0.y) ? sp0 : null;
  if (!sp) { const bs = SIM.busStop && SIM.busStop(), o = bs ? SIM.doorOf(bs) : [22, 16]; for (const s of shore) if (SIM.findPath(o[0], o[1], s[0], s[1])) { sp = { see: 1, x: s[0], y: s[1], t: 'see' }; break; } }
  if (!sp) return null;
  return lake = { sp, water: best, shore, wset };
}
const wOk = (x, y) => ter(x, y) === W_ && (!SIM.unlocked || SIM.unlocked(x, y));   // nur freigeschaltetes Tal (kein Nebel-Gebiet)
const isWater = wOk;
// 29-BOOTE: Punkt (Welt, ohne Figuren-Versatz) liegt mit Rand m im offenen Wasser – nicht am Ufer, nicht im Hafen/Steg
const harb = (x, y) => !!(window.BESONDER && BESONDER.blocks && BESONDER.blocks(x, y));
function deep(x, y, m) { for (const [dx, dy] of [[-m, -m], [m, -m], [-m, m], [m, m], [0, 0]]) { const X = Math.floor((x + dx) / T), Y = Math.floor((y + dy) / T); if (!wOk(X, Y) || harb(X, Y)) return false; } return true; }

// ---------- Orte ----------
function nearest(p, t) { const q = PE.posTile(p); let best = null, bd = 30; for (const b of S().b) { if (b.t !== t || b.closed || !SIM.isOpen(b)) continue; const d = SIM.doorOf(b), dd = Math.abs(d[0] - q[0]) + Math.abs(d[1] - q[1]); if (dd < bd) { bd = dd; best = b; } } return best; }
function placeFor(p, kind) {
  if (kind === 'heim' || kind === 'strasse') { const h = homeOf(p); return h ? { target: h, aussen: 1 } : null; }
  if ((kind === 'park' || kind === 'spiel') && window.ELEBEN) { const st = ELEBEN.stamm(p, kind); if (st) return { target: st }; }   // 29-LEBEN: eigener Stamm-Ort
  if (kind === 'park') { const b = nearest(p, 'park'); if (b) return { target: b }; const q = PE.posTile(p), s = SIM.flSpotNear && SIM.flSpotNear('park', q[0], q[1]); return s ? { target: s } : null; }   // FLAECHE: Park-Fläche
  if (kind === 'spiel') { const b = nearest(p, 'spielplatz'); return b ? { target: b } : null; }
  const L = lakeData(); if (!L) return null;
  if (kind === 'see') return { target: L.sp };
  if ((kind === 'wasser' || kind === 'eis') && L.water.length >= 8) return { target: L.sp };
  return null;
}
function kindOfAct(L) { if (L.fl) return 'park'; if (L.see) return 'see';   /* FLAECHE */ const b = L.bid ? SIM.bOf(L.bid) : null; if (!b) return null; return b.t === 'park' || b.t === 'friedhof' ? 'park' : b.t === 'spielplatz' ? 'spiel' : null; }

// ---------- Wahl ----------
function weight(p, id, kinds) {
  const a = AKT[id]; if (!a) return 0; let w = ageW(a, p.age); if (!w) return 0;
  const h = hour(), sea = SIM.season(), rn = raining();
  if (a.runde) return 0;   // 29-LEBEN
  if (a.hafen) return 0;   // 29-BOOTE: Segeln/Bootsangeln nur mit einem Boot vom Hafen (js/boote.js)
  if (a.mode === 'boat' && (nBoat >= 2 || (window.BOOTE && BOOTE.da))) return 0;   // 29-BOOTE: mit Hafen kommen alle Boote vom Bootsverleih; ohne Hafen höchstens 2 eigene Boote
  if (!hourOk(a, h) || !a.sea.includes(sea)) return 0;
  if (id === 'enten' && window.BOOTE && BOOTE.eisQ > 0.35) return 0;   /* 31-BUG: See zugefroren – keine Enten zum Füttern */
  if (a.snow && !snowLies()) return 0;   // 28-WINTER: Schneemann, Schlitten, Eislaufen nur bei liegendem Schnee
  if (rn ? !(a.rain === 'ok' || a.rain === 'only') : a.rain === 'only') return 0;
  if (p.age < 13 && (h >= 20 || h < 7)) return 0;
  if (kinds && !a.at.some(k => kinds.includes(k))) return 0;
  w *= a.base || 1; if (a.seaW) w *= a.seaW[sea] || 1;
  for (const k in a.like) if (p.interests.includes(k) || p.traits.includes(k)) w += a.like[k];
  if (a.arch && a.arch[p.arch]) w *= a.arch[p.arch];
  if (a.male && p.sex === 'm') w *= a.male; if (a.female && p.sex === 'f') w *= a.female;
  if (p.stress > 50 && (a.calm || 0) >= 3) w *= 1.5;
  if (p.form < -1 && a.mode !== 'stand') w *= 0.6;
  if (window.ELEBEN) w *= ELEBEN.hobbyF(p, id);   // 29-LEBEN: festes Haupt-/Neben-Hobby, Rest nur selten
  return w;
}
function choosePlace(p, id, kinds) { for (const k of AKT[id].at) { if (kinds && !kinds.includes(k)) continue; const pl = placeFor(p, k); if (pl) return Object.assign({ kind: k }, pl); } return null; }
function pickAkt(p, ids, kinds) {
  const c = []; let tot = 0;
  for (const id of ids) { const w = weight(p, id, kinds); if (w <= 0) continue; const pl = choosePlace(p, id, kinds); if (!pl) continue; const x = w * (0.6 + R() * 0.8); c.push([id, x, pl]); tot += x; }
  if (!c.length) return null; let r = R() * tot; for (const e of c) { r -= e[1]; if (r <= 0) return e; } return c[c.length - 1];
}
const free = o => o && !AK.has(o) && !o.queue && o.st !== 'away' && !(o.verletzt > 0) && ((o.act.type === 'zuhause' && o.act.sub !== 'krank' && o.act.sub !== 'essen') || o.act.type === 'warten') && !inWin(hour(), o.bed, o.wake) && !PE.shouldWork(o);
function partnerFor(p, id) {
  const a = AKT[id]; let best = null, bs = 0;
  for (const k in p.rel) { const v = p.rel[k]; if (v < 30) continue; const o = SIM.personById(+k); if (!free(o) || !ageW(a, o.age) || (o.rel[p.id] || 0) < 20) continue;
    if (id === 'laterne' && !(o.home === p.home || ((p.crush === o.id || o.crush === p.id) && window.ALTER && ALTER.ok(p, o)) || v > 60)) continue;   // ALTER
    const sc = v + (o.home === p.home ? 20 : 0) + R() * 15; if (sc > bs) { bs = sc; best = o; } }
  return best;
}
function dur(a) { return a.mode === 'stand' ? 7 + ((R() * 6) | 0) : 6 + ((R() * 5) | 0); }
// Tätigkeit starten (neuer Weg) oder an ein vorhandenes Ziel hängen
function begin(p, id, pl, L) {
  let a = AKT[id], partner = null;
  if (a.pair) { partner = partnerFor(p, id); if (!partner) { if (!a.solo) return false; const id2 = a.solo; if (weight(p, id2) <= 0) return false; const pl2 = choosePlace(p, id2); if (!pl2) return false; return begin(p, id2, pl2, L && L.akt == null && kindOfAct(L) === pl2.kind ? L : null); } }
  let act = L;
  if (act) act.akt = id;
  else { act = { type: 'freizeit', sub: null, dur: dur(a), akt: id }; if (pl.aussen) act.aussen = 1; PE.go(p, pl.target, act); }
  AK.set(p, { id, act, kind: pl.kind, role: 'a', init: false }); ACTIVE.add(p);
  if (partner) {
    const act2 = { type: 'freizeit', sub: null, dur: act.dur || 8, akt: id }; if (pl.aussen) act2.aussen = 1;
    PE.go(partner, pl.target, act2); AK.set(partner, { id, act: act2, kind: pl.kind, role: 'b', lead: p.id, init: false }); ACTIVE.add(partner);
    AK.get(p).partner = partner.id; SEEN.set(partner, partner.act);
  }
  return true;
}
function consider(p) {
  const A0 = p.act; if (!A0 || p.queue || p.st === 'away') return;
  const L = A0.type === 'weg' ? A0.then : A0; if (!L || L.akt || L.b33 /* 33-BALL: Gäste im Grand angeln und joggen nicht */) return;
  const h = hour();
  if (L.type === 'drang') { const ids = URGE[L.urge]; if (!ids) return; const kind = kindOfAct(L); if (!kind) return; const c = pickAkt(p, ids, [kind, kind === 'see' ? 'wasser' : kind]); if (c && (c[2].kind === kind)) begin(p, c[0], c[2], L); return; }
  if (L.type === 'freizeit' && !L.sub) { const kind = kindOfAct(L); if (!kind || R() > 0.85) return; const c = pickAkt(p, Object.keys(AKT), kind === 'see' ? ['see', 'wasser', 'eis'] : [kind]); if (c) begin(p, c[0], c[2], L); return; }
  if (L.type === 'zuhause' && L.sub === 'hobby') {
    if (inWin(h, p.bed, p.wake)) return; const day = h >= 8 && h < 20, kid = p.age < 18, old = p.age >= 63;
    let q = day ? (kid ? 0.72 : old ? 0.42 : 0.55) : 0.3; if (raining()) q *= 0.35; if (R() > q) return;
    const c = pickAkt(p, Object.keys(AKT)); if (c) begin(p, c[0], c[2], null);
  }
}

// ---------- Ankommen, Bewegung ----------
function end(p, k) {
  ACTIVE.delete(p); AK.delete(p);
  if (k && k.wet) { const Lk = lakeData(), s = k.shore || (Lk ? pxOf(Lk.sp.x, Lk.sp.y) : [p.x, p.y]); p.x = s[0]; p.y = s[1]; k.wet = 0;
    const A0 = p.act; if (A0 && A0.type === 'weg' && A0.then) { const th = A0.then, tg = th.see ? SIM.seeSpot() : th.bid ? SIM.bOf(th.bid) : null; if (tg || !th.bid) { delete th.see; PE.go(p, tg, th); SEEN.set(p, p.act); } } }
}
function setDir(p, d) { p._dir = d; p._px = p.x; p._py = p.y; }
const dirOfVec = (dx, dy) => Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 3) : (dy > 0 ? 1 : 2);
function init(p, k) {
  const a = AKT[k.id]; k.init = true; k.t0 = now(); k.prop = a.prop || null;
  if (k.id === 'spazieren' && p.age >= 72) k.prop = 'stock';
  if (k.role === 'b') k.prop = null;
  if (k.role === 'c') k.prop = k.cprop !== undefined ? k.cprop : a.prop;   // 29-LEBEN: Runde (eigenes Requisit je Platz)
  const L = (k.kind === 'see' || k.kind === 'wasser' || k.kind === 'eis') ? lakeData() : null;
  if (L && k.kind === 'see') {   // eigener Platz am Ufer (nicht alle auf einer Kachel)
    const q = tileOf(p), c = L.shore.filter(s => Math.abs(s[0] - L.sp.x) + Math.abs(s[1] - L.sp.y) < 10).sort(() => R() - 0.5);
    c.sort((a, b) => Math.abs(a[0] - q[0]) + Math.abs(a[1] - q[1]) - Math.abs(b[0] - q[0]) - Math.abs(b[1] - q[1]) + (R() - 0.5) * 6);
    for (let i = 0; i < Math.min(6, c.length); i++) { const s = c[i], path = SIM.pathFor(q[0], q[1], s[0], s[1]); if (path && path.length < 14) { const e = pxOf(s[0], s[1]); path.push([e[0] + s[2] * 4, e[1] + s[3] * 4]); k.walkTo = path; k.face = dirOfVec(s[2], s[3]); break; } }
  } else if (L && k.boot) {   // 29-BOOTE: Boot vom Hafen – zu Fuß zum Steg, dort einsteigen (js/boote.js)
    const q = tileOf(p), B = k.boot, path = SIM.pathFor(q[0], q[1], B.tile[0], B.tile[1]);
    if (path && path.length < 40) { for (const w of B.walk) path.push(w.slice()); k.walkTo = path; k.wetGo = 1; k.shore = B.pier.slice(); } else { k.fail = 1; k.boot = null; }
  } else if (L) {
    const q = tileOf(p); let best = null, bd = 1e9; for (const w of L.water) { const d = Math.abs(w[0] - q[0]) + Math.abs(w[1] - q[1]); if (d < bd) { bd = d; best = w; } }
    k.shore = [p.x, p.y]; if (best && bd < 4) { const e = pxOf(best[0], best[1]); k.walkTo = [e]; k.wetGo = 1; } else { k.init = true; k.fail = 1; }
  }
  if (a.mode === 'stand' && !k.walkTo && k.role === 'a') {   // Blick: zum Park hin, wenn das zur Kamera zeigt, sonst zur Kamera
    p.x += (R() - 0.5) * 4; p.y += (R() - 0.5) * 3; let d = R() < 0.5 ? 0 : 1; const b = !L && k.kind !== 'heim' && k.act.bid ? SIM.bOf(k.act.bid) : null;
    if (b) { const D = SIM.DB(b), v = dirOfVec((b.x + D.w / 2) * T - p.x, (b.y + D.h / 2) * T - p.y); if (v < 2) d = v; } setDir(p, d); }
  if (k.role === 'a' && R() < 0.4) SIM.bubble(p, k.id === 'laterne' || k.id === 'picknick' && k.partner ? 'herz' : pick(['lachen', 'nett']));
}
function step(p, pts, v, dt) {
  let left = v * dt;
  while (left > 0 && pts.length) { const [tx, ty] = pts[0], dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy); if (d <= left) { p.x = tx; p.y = ty; left -= d; pts.shift(); } else { p.x += dx / d * left; p.y += dy / d * left; left = 0; } }
  return !pts.length;
}
function roamLand(p, k, a) {
  const q = tileOf(p), b = k.act.bid ? SIM.bOf(k.act.bid) : null; let anc = k.anc;
  if (!anc) { if (b) { const d = SIM.DB(b); anc = k.anc = [b.x + (d.w >> 1), b.y + (d.h >> 1)]; } else anc = k.anc = q; }
  const r = a.near || (k.kind === 'strasse' || k.kind === 'heim' ? 7 : k.kind === 'see' ? 6 : 4) + (b ? 2 : 0);
  for (let i = 0; i < 4; i++) {
    const x = anc[0] + Math.round((R() * 2 - 1) * r), y = anc[1] + Math.round((R() * 2 - 1) * r);
    if (x === q[0] && y === q[1]) continue; const t = ter(x, y); if (t === W_ || (a.mode === 'roll' && a.prop !== 'schlitten' && !ROLL_T.includes(t))) continue;
    const path = SIM.pathFor(q[0], q[1], x, y); if (path && path.length >= 2 && path.length <= 18) return path;
  }
  return null;
}
function roamWater(p, k) {
  const L = lakeData(); if (!L) return null; const q = tileOf(p);
  const boat = AKT[k.id] && AKT[k.id].mode === 'boat', mg = boat ? 4.5 : 1.5;   // 29-BOOTE: Abstand der Mitte zum Ufer (Rumpf)
  for (let i = 0; i < 10; i++) { const w = L.water[(R() * L.water.length) | 0]; if (Math.abs(w[0] - q[0]) + Math.abs(w[1] - q[1]) > 6) continue;
    const e = pxOf(w[0], w[1]), tx = e[0] + (R() - 0.5) * 8, ty = e[1] + (R() - 0.5) * 6, n = Math.max(2, Math.ceil(Math.hypot(tx - p.x, ty - p.y) / 3)); let ok = true;
    for (let s = 1; s <= n; s++) { const t = s / n; if (!deep(p.x + (tx - p.x) * t, p.y - 3 + (ty - p.y) * t, mg)) { ok = false; break; } }   // dichte Prüfung: nie über Land, nie durch den Steg
    if (ok) return [[tx, ty]]; }
  return null;
}
// 29-LEBEN: Mitglieder einer Runde (role 'c'): im Stand rund um den Anführer, beim Gehen/Fahren im Gänsemarsch auf seiner Spur
const RING = [[0, 10, 3], [-7, 5, 0], [7, 5, 0]];   // [seitlich, vorwärts, Blick] relativ zum Anführer
function moveC(p, k, a, dt) {
  const ld = SIM.personById(k.lead), lk = ld && AK.get(ld);
  if (!ld || !lk || lk.id !== k.id) { fuehrerWeg(p, k); return; }   // 30-LEBEN: Anführer ist weg → nächstes Mitglied übernimmt, sonst löst sich die Runde auf
  if (!lk.init || ld.st !== 'out' || ld.act !== lk.act) { p.moving = 0; return; }
  if (!k.init) init(p, k);
  if (k.act.until !== ld.act.until) k.act.until = ld.act.until;
  if (a.mode === 'stand') { if (lk.walkTo) { p.moving = 0; return; }
    if (!k.placed) { const d = ld._dir || 0, wv = WV[d], sv = [-wv[1], wv[0]], r = RING[(k.idx - 1) % 3] || RING[0], side = k.line ? [0, 10, -10, 20][k.idx] || 0 : r[0], fw = k.line ? -2 : r[1];
      p.x = ld.x + sv[0] * side + wv[0] * fw; p.y = ld.y + sv[1] * side + wv[1] * fw; setDir(p, k.line ? d : dirOfVec(ld.x - p.x, ld.y - p.y)); k.placed = 1; }
    p.moving = 0; return; }
  const tr = lk.trail; if (!tr || tr.length < 2) { p.moving = 0; return; }
  let need = k.idx * 10, i = tr.length - 1; for (; i > 0 && need > 0; i--) need -= Math.hypot(tr[i][0] - tr[i - 1][0], tr[i][1] - tr[i - 1][1]);
  const tx = tr[i][0], ty = tr[i][1], dd = Math.hypot(tx - p.x, ty - p.y);
  if (dd > 60) { p.x = tx; p.y = ty; } else if (dd > 0.6) { const v = Math.min(dd, a.v * 1.5 * dt); p._dir = dirOfVec(tx - p.x, ty - p.y); p.x += (tx - p.x) / dd * v; p.y += (ty - p.y) / dd * v; }
  p.moving = dd > 0.6 ? 1 : 0; p.anim += dt * 7 * (a.mode === 'walk' ? (a.anim || a.v / 17) : 0);
}
// 30-LEBEN: Anführer weg – übrige Mitglieder (gleiche Runde) sortiert; das erste wird Anführer, bei nur einem Rest geht er normal weiter (nie stillstehen)
function fuehrerWeg(p, k) {
  const rest = []; for (const q of ACTIVE) { const kq = AK.get(q); if (kq && kq.role === 'c' && kq.lead === k.lead && q.act === kq.act) rest.push(q); }
  rest.sort((a, b) => AK.get(a).idx - AK.get(b).idx);
  if (rest.length < 2) { for (const q of rest) { const kq = AK.get(q); end(q, kq); if (q.act) q.act.until = now(); q.moving = 0; } return; }
  const nl = rest[0], kn = AK.get(nl); kn.role = 'a'; kn.grp = 1; kn.trail = []; kn.path = null; delete kn.lead; delete kn.placed;
  rest.slice(1).forEach((q, i) => { const kq = AK.get(q); kq.lead = nl.id; kq.idx = i + 1; kq.placed = 0; });
  p.moving = 0;
}
// 29-LEBEN: eine Runde starten – ps[0] führt, die anderen gehen selbst hin und schließen sich an (ring/spur) oder machen dasselbe daneben (solo)
function gruppe(ps, id, pl, o) {
  o = o || {}; const a = AKT[id]; if (!a || !ps.length || !pl || !pl.target) return false; const L = ps[0];
  for (const q of ps) { const k0 = AK.get(q); if (k0) end(q, k0); }
  const act = { type: 'freizeit', sub: null, dur: o.dur || 10, akt: id, runde: o.rid || 1 }; if (pl.aussen) act.aussen = 1; if (o.wald) act.wald = 1;
  PE.go(L, pl.target, act); AK.set(L, { id, act, kind: pl.kind, role: 'a', init: false, grp: 1 }); ACTIVE.add(L);
  const solo = o.solo || pl.kind === 'see' || a.mode === 'boat' || a.mode === 'swim' || a.mode === 'ice';
  ps.slice(1).forEach((q, n) => {
    const act2 = { type: 'freizeit', sub: null, dur: act.dur, akt: id, runde: act.runde }; if (pl.aussen) act2.aussen = 1; if (o.wald) act2.wald = 1;
    PE.go(q, pl.target, act2); const k = solo ? { id, act: act2, kind: pl.kind, role: 'a', init: false } : { id, act: act2, kind: pl.kind, role: 'c', lead: L.id, idx: n + 1, init: false, line: !!o.line };
    if (!solo && o.props) k.cprop = o.props[n] === undefined ? null : o.props[n]; else if (!solo && a.mode === 'stand' && !o.props) k.cprop = a.pair ? null : a.prop;
    AK.set(q, k); ACTIVE.add(q); SEEN.set(q, q.act);
  });
  SEEN.set(L, L.act); return true;
}
let nBoat = 0;   // 29-BOOTE: Boote gerade auf dem Wasser (für die Wahl)
function moveAll(dt) {
  { let n = 0; for (const p of ACTIVE) { const k = AK.get(p); if (k && AKT[k.id].mode === 'boat' && (k.wet || k.wetGo)) n++; } nBoat = n; }
  for (const p of ACTIVE) {
    const k = AK.get(p); if (!k) { ACTIVE.delete(p); continue; }
    if (p.act !== k.act) { if (!(p.act && p.act.type === 'weg' && p.act.then === k.act)) end(p, k); continue; }
    if (p.st !== 'out' || p.talkT > 0 || p.queue) continue;
    if (!k.init) init(p, k);
    const a = AKT[k.id];
    if (k.role === 'c') { moveC(p, k, a, dt); continue; }   // 29-LEBEN
    if (k.role === 'b') { const ld = SIM.personById(k.lead), lk = ld && AK.get(ld); if (!lk || !lk.init || lk.walkTo || ld.st !== 'out') continue;
      const d = ld._dir || 0, wv = WV[d];
      if (a.pair === 'neben') { const sv = [-wv[1], wv[0]], tx = ld.x + sv[0] * 7 - wv[0] * 2, ty = ld.y + sv[1] * 7 - wv[1] * 2, dd = Math.hypot(tx - p.x, ty - p.y); if (dd > 40) { p.x = tx; p.y = ty; } else if (dd > 0.5) { const v = Math.min(dd, a.v * 1.6 * dt); p.x += (tx - p.x) / dd * v; p.y += (ty - p.y) / dd * v; } p.moving = ld.moving; p.anim = ld.anim + 2; continue; }
      if (!k.placed) { const off = PAIR_OFF[a.pair]; if (off) { p.x = ld.x + wv[0] * off; p.y = ld.y + wv[1] * off; setDir(p, 3 - d); } else { const sv = [-wv[1], wv[0]]; p.x = ld.x - sv[0] * 4 + wv[0] * 2; p.y = ld.y - sv[1] * 4 + wv[1] * 2; setDir(p, d); } k.placed = 1; k.act.until = ld.act.until; }
      p.moving = 0; continue; }
    if (k.walkTo) { const done = step(p, k.walkTo, k.wetGo ? 12 : 17, dt); p.moving = 1; p.anim += dt * 7; if (done) { k.walkTo = null; p.moving = 0; if (k.wetGo) { k.wet = 1; k.wetGo = 0; if (k.boot) { const B = k.boot; p.x = B.board[0]; p.y = B.board[1]; k.path = B.out.map(w => w.slice()); if (k.act.until < now() + B.dur) k.act.until = now() + B.dur; } } else if (k.face != null) setDir(p, k.face); if (k.act.until < now() + 5) k.act.until = now() + 5 + ((R() * 4) | 0); } continue; }
    if (k.fail) { p.moving = 0; continue; }
    if (a.mode === 'stand') { p.moving = 0; continue; }
    const wetM = a.mode === 'boat' || a.mode === 'swim' || a.mode === 'ice';
    if (k.wet && !isWater((p.x / T) | 0, ((p.y - 3) / T) | 0) && !(k.boot && k.boot.ok(p.x, p.y))) { end(p, k); continue; }   // 29-BOOTE/29-WASSER: Wasser zugeschüttet → still an Land
    if (wetM && now() >= k.act.until - (k.boot ? 2 : 1) && !k.back) { k.back = 1; const s = k.shore; k.path = k.boot ? k.boot.out.slice().reverse().map(w => w.slice()).concat([k.boot.board.slice()]) : s ? [s.slice()] : null; if (k.boot) k.boot.back(p, k.path); }
    if (!k.path || !k.path.length) {
      if (k.back) { if (k.boot && k.wet) { p.x = k.boot.pier[0]; p.y = k.boot.pier[1]; k.act.until = Math.min(k.act.until, now() + 1); } k.wet = 0; k.fail = 1; p.moving = 0; continue; }   // 29-BOOTE: angelegt, ausgestiegen
      if (k.anchor) { p.moving = 0; continue; }   // 29-BOOTE: Angler liegt vor Anker
      if (k.wait > 0) { k.wait -= dt; p.moving = 0; continue; }
      k.path = wetM ? roamWater(p, k) : roamLand(p, k, a); if (!k.path) { k.wait = 1.5; p.moving = 0; continue; }
      if (a.anchor && k.wet) k.anchor = 1;   // 29-BOOTE: eine Fahrt hinaus, dann Anker werfen
      if (wetM && a.mode !== 'ice' && R() < 0.4) k.wait = 2 + R() * 3;
      else if (a.mode === 'walk' && a.v < 15 && R() < 0.6) k.wait = 0.8 + R() * 2.2;   // beim Spazieren kurz stehen bleiben und schauen
    }
    step(p, k.path, a.v * (k.back ? 1.2 : 1), dt);
    if (k.grp) { const tr = k.trail || (k.trail = []), l = tr[tr.length - 1]; if (!l || Math.hypot(l[0] - p.x, l[1] - p.y) > 1.5) { tr.push([p.x, p.y, p._dir | 0]); if (tr.length > 60) tr.shift(); } }   // 29-LEBEN: Spur für die Runde
    if (a.mode === 'walk') { p.moving = 1; p.anim += dt * 7 * (a.anim || a.v / 17); } else p.moving = 0;
  }
}

// ---------- Kopf-Takt: Wirkung auf Laune, Wetter ----------
function post() {
  const P = S().people, t = now(), rn = raining();
  for (const p of P) {
    if (SEEN.get(p) !== p.act) { SEEN.set(p, p.act); const k = AK.get(p); if (k && k.act !== p.act && !(p.act.type === 'weg' && p.act.then === k.act)) end(p, k);
      if (!AK.has(p)) { if (p.act && p.act.akt && AKT[p.act.akt] && p.st === 'out') { AK.set(p, { id: p.act.akt, act: p.act, kind: p.act.fl ? 'park' : p.act.see ? 'see' : p.act.aussen ? 'heim' : 'park', role: 'a', init: false }); ACTIVE.add(p); }   // nach dem Laden
        else try { consider(p); } catch (e) { /* nie das Spiel stören */ } } }
    const k = AK.get(p); if (!k || !k.init || p.act !== k.act || p.st !== 'out') continue;
    if (k.wet && p.talkT > 0) { const o = SIM.personById(p.talkW); p.talkT = 0; p.talkW = 0; if (o && o.talkW === p.id) { o.talkT = 0; o.talkW = 0; } }   // im Boot/Wasser wird nicht geplaudert
    if (k.walkTo) continue;
    const a = AKT[k.id], n = p.needs;
    n.spass = clamp(n.spass - (a.fun || 2), 0, 100); if (a.contact) n.kontakt = clamp(n.kontakt - a.contact, 0, 100);
    PE.relief(p, (a.calm || 1) * 0.35 * Math.min(1, (p.stress || 0) / 60));   /* 32-LEBFIX: Freizeit baut Stress anteilig ab (vorher je Takt fest → Stress stand immer bei 0) */ p.mood = clamp(p.mood + 0.012 * (a.fun || 2), -10, 10);
    if ((rn ? !(a.rain === 'ok' || a.rain === 'only') : a.rain === 'only') || (a.snow && (S().snow || 0) < 0.15)) { if (k.act.until > t + 1) k.act.until = t + 1; }   // 28-WINTER: Schnee weg → aufhören
    if (p.age < 13 && (hour() >= 20.5 || hour() < 7) && k.act.until > t) k.act.until = t;
  }
}
function pre() { for (const p of ACTIVE) { const k = AK.get(p); if (k && k.wet && now() >= k.act.until && k.shore) { p.x = k.shore[0]; p.y = k.shore[1]; k.wet = 0; } } }

// ---------- Hüllen ----------
const oTick = PE.tick, oMove = PE.move, oLook = PE.lookNow;
const PERF = { tick: 0, move: 0 }, pnow = () => performance.now();   // eigene Rechenzeit (ms, aufsummiert) – für Leistungs-Tests
PE.tick = function () { let t0 = pnow(); try { pre(); } catch (e) { /* egal */ } PERF.tick += pnow() - t0; const r = oTick.apply(this, arguments); t0 = pnow(); try { post(); } catch (e) { /* egal */ } PERF.tick += pnow() - t0; return r; };
PE.move = function (dt) { const r = oMove.apply(this, arguments), t0 = pnow(); try { moveAll(dt); } catch (e) { /* egal */ } PERF.move += pnow() - t0; return r; };
// Aussehen: Walkman/Stirnband echt am Körper (PEOPLEART), Requisiten als unsichtbares Merkmal (nicht im JSON-Schlüssel der Figur)
const ZFAR = 1.15;
PE.lookNow = function (p) {
  const L = oLook.apply(this, arguments); const k = AK.get(p);
  if (!k || !k.init || k.walkTo || p.act !== k.act || p.st !== 'out' || !L) return L;
  try {
    const a = AKT[k.id], zs = G.zoomScale, far = typeof zs === 'number' && zs < ZFAR, AA = window.AKTART;
    const inBoat = k.wet && a.mode === 'boat';   // 29-BOOTE: im Boot immer sitzend (Rumpf zeichnet js/boote.js), auch weit weg gezoomt
    const prop = (far && !inBoat) || !AA || (k.fail && !k.wet) ? null : (k.wet || !(a.mode === 'boat' || a.mode === 'swim' || a.mode === 'ice') ? k.prop : null);
    const nph = prop ? AA.phases(prop) : 1, ph = nph > 1 ? Math.floor(SIM.clockT * (prop === 'drachen' ? 1.6 : prop === 'frisbee' ? 3.2 : 3)) % nph : 0;
    if (!prop && !a.look) return L;
    if (k.lb !== L) { k.lb = L; k.lc = {}; }
    const key = (prop || '-') + ph; let o = k.lc[key]; if (o) return o;
    o = Object.assign({}, L);
    if (a.look && a.look.acc) { const acc = Array.isArray(o.accessory) ? o.accessory.filter(x => !/^walkman/.test(x)) : o.accessory ? [o.accessory] : []; acc.push(a.look.acc); o.accessory = acc; }
    if (a.look && a.look.head && !o.head) o.head = 'stirnband:' + (['pink', 'tuerkis', 'weiss', 'gelb'][p.id % 4]);
    if (prop) Object.defineProperty(o, '__akt', { value: { prop, ph, n: p.id, old: p.age >= 50, season: SIM.season(), h3: inBoat && window.BOOTE ? 1 : 0 /* 29-BOOTE */ }, enumerable: false });
    return k.lc[key] = o;
  } catch (e) { return L; }
};
// Figur mit Requisit: eigene Bilder, zwischengespeichert (begrenzt, damit 300 Bewohner den Speicher nicht füllen)
const FIGS = new Map(), SPR = new Map(), MAXF = 500, MAXS = 360;
function wrapMake() {
  const PA = window.PEOPLEART; if (!PA || !PA.make || PA.make._akt) return; const oMake = PA.make;
  const mk = function (look) {
    const base = oMake.apply(this, arguments), ak = look && look.__akt; if (!ak || !window.AKTART || !base || typeof base.get !== 'function') return base;
    const key = base.key + '|A' + ak.prop + ak.ph + '|' + ak.n + (ak.old ? 'o' : '') + ak.season + (ak.h3 ? 'h' : ''); let f = FIGS.get(key); if (f) return f;
    f = { look, key, w: base.w,   /* 31-HDFIG: look MIT __akt – die Nahansicht (PEOPLEART.hires) braucht die Requisite */ h: base.h, ax: base.ax, ay: base.ay, frames: 4, norm: base.norm,
      get(anim, dir, frame) { if (typeof anim === 'number') { frame = anim; anim = 'walk'; } anim = anim === 'idle' || anim === 'talk' ? anim : 'walk'; dir = (dir | 0) & 3; frame = anim === 'walk' ? ((frame | 0) % 4 + 4) % 4 : 0;
        const sk = key + anim + frame + dir; let s = SPR.get(sk); if (s) return s; const b = base.get(anim, dir, frame); if (!b || !b.alb) return b;
        try { s = AKTART.compose(b, ak.prop, dir, ak.ph, { n: ak.n, old: ak.old, season: ak.season, h3: ak.h3 }); } catch (e) { s = b; }
        SPR.set(sk, s); if (SPR.size > MAXS) SPR.delete(SPR.keys().next().value); return s; } };
    FIGS.set(key, f); if (FIGS.size > MAXF) FIGS.delete(FIGS.keys().next().value); return f;
  };
  mk._akt = 1; PA.make = mk;
}
wrapMake();
// Akte: „gerade: …“
{ const gp = G.person; if (gp && !gp._akt) { const w = function (id) { const d = gp.apply(this, arguments); if (!d) return d; try {
    const p = id && typeof id === 'object' ? (id.ref || id) : SIM.personById(id); if (!p || p.talkT > 0 || p.queue) return d; const E = en();
    const k = AK.get(p);
    if (k && p.act === k.act && p.st === 'out') { const a = AKT[k.id], o = k.role === 'b' || k.role === 'c' ? SIM.personById(k.lead) : k.partner ? SIM.personById(k.partner) : null;   // 29-LEBEN: auch Runde
      let s = k.walkTo && !k.wetGo ? (E ? 'heading off – ' + a.wen : 'sucht sich einen Platz – ' + a.wde) : (E ? a.en : a.de); if (o && !k.walkTo) s += (E ? ' with ' : ' mit ') + o.first; d.doing = d.gerade = s; }
    else if (p.act && p.act.type === 'weg' && p.act.then && p.act.then.akt && AKT[p.act.then.akt]) { const a = AKT[p.act.then.akt]; d.doing = d.gerade = E ? 'on the way – ' + a.wen : 'unterwegs – ' + a.wde; }
  } catch (e) { /* egal */ } return d; }; w._akt = 1; G.person = w; } }

// ---------- Test-/Entwickler-Schnittstelle ----------
window.AKT = {
  LIST: AKT, ids: Object.keys(AKT),
  state: p => { const k = AK.get(typeof p === 'object' ? p : SIM.personById(p)); return k ? { id: k.id, role: k.role, init: k.init, kind: k.kind, wet: !!k.wet, prop: k.prop, walk: !!k.walkTo } : null; },
  count() { const o = {}; for (const p of ACTIVE) { const k = AK.get(p); if (k) o[k.id] = (o[k.id] || 0) + 1; } return o; },
  active: () => [...ACTIVE].map(p => p.id),
  // erzwingt eine Aktivität (nur Test): Person geht sofort hin, Prüfungen zu Alter/Uhrzeit werden übersprungen
  force(pid, id, kind) { const p = SIM.personById(pid); if (!p || !AKT[id]) return false; const k0 = AK.get(p); if (k0) end(p, k0); const pl = kind ? Object.assign({ kind }, placeFor(p, kind)) : choosePlace(p, id); if (!pl || !pl.target) return false; return begin(p, id, pl, null); },
  weight, lakeData, perf: PERF,
  gruppe, placeFor, free: o => !!free(o), ageW: (p, id) => AKT[id] ? ageW(AKT[id], p.age) : 0, hourOk: (id, h) => !!AKT[id] && hourOk(AKT[id], h),   // 29-LEBEN
  // 29-BOOTE: Bootsverleih am Hafen (js/boote.js). frei(p) = hat gerade Freizeit; boot(pid, id, B) = mit Boot B hinausfahren; boote() = wer gerade im Boot sitzt
  frei: p => !!free(p) || !!(p && !AK.has(p) && !p.queue && p.st !== 'away' && !(p.verletzt > 0) && !PE.shouldWork(p) && !inWin(hour(), p.bed, p.wake) && (A => A && A.type === 'freizeit' && !A.akt)(p.act && p.act.type === 'weg' ? p.act.then : p.act)), /* auch wer gerade zu einem Ausflug unterwegs ist */ ageOk: (p, id) => !!AKT[id] && ageW(AKT[id], p.age) > 0, deep,
  boot(pid, id, B) { const p = SIM.personById(pid), a = AKT[id], L = lakeData(); if (!p || !a || !L || AK.has(p)) return false; if (!begin(p, id, { kind: 'wasser', target: { see: 1, x: B.tile[0], y: B.tile[1], t: 'see' } }, null)) return false; const k = AK.get(p); if (!k) return false; k.boot = B; return true; },
  boote() { const out = []; for (const p of ACTIVE) { const k = AK.get(p); if (!k || p.act !== k.act || p.st !== 'out') continue; const a = AKT[k.id]; if (a.mode === 'boat' && k.wet) out.push({ p, id: k.id, slot: k.boot ? k.boot.slot : null, moving: !!(k.path && k.path.length) && !(k.wait > 0) }); else if (k.boot) out.push({ p, id: k.id, slot: k.boot.slot, land: 1 }); } return out; },
};
})();
