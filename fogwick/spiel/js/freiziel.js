// freiziel.js – 33-ZIEL: Ziel-Leiter für das freie Spiel nach Kapitel 3. Konzept: „Ziel-Leiter freies Spiel Konzept.md“.
// · Fünf Etappen im Aufgaben-Fenster (ui.js kkFrei). Gebaut: 1 „Ein ganzes Jahr“ und 3 „City“ (3 Punkte, Zeichen in der Stadt, Belohnung). 2, 4, 5 = lesbare Vorschau, Belohnung versiegelt.
// · Abgeholt wird nur per Knopf „Feierlich enthüllen“, nie von allein. Reihenfolge nur in der Anzeige: alles zählt immer mit; ein erreichter Punkt bleibt stehen (S.fz.ok).
// · Feste einzeln: feste-herbst.js führt S.fherbst.done[id+Jahr].wirk (nur beim wirklich gefeierten Höhepunkt gesetzt, alte Jahre bleiben) für 7 Feste, feste.js S.feste.jahr.frostlight für den Weihnachtsmarkt.
//   Katalog = FKAL.KAL (Anzahl nicht fest). S.fkal.trad und S.feste.wahl taugen nicht: trad kennt nur Frostlight ab „mittel“, wahl fehlt, wenn niemand etwas gewählt hat (dann wird trotzdem klein gefeiert).
// · Fest auf der Lantern Fair: S.fest.bid / Festort-Auskunft vom Typ jahrmarkt; andere Dateien dürfen auch FREIZIEL.merkeFair(id) rufen. Kennt FESTORT keinen Jahrmarkt, gilt ersatzweise „Lantern Fair eröffnet“.
// · Zeichen: Wimpelkette am Hauptplatz (FREIZIEL.inst → render.js buildInst, wird mit der Welt gebacken: kostet je Bild nichts), City-Fahne am Rathausturm, Ortstafel „CITY OF FOGWICK“ (art-moment.js).
// · Belohnung 1: Album-Seite + Feste 10 % billiger (Preise und Preis-Texte in den Katalogen). Belohnung 3: 1 Baurecht, Feuerwerk.
// Speicher: S.fz = { v, got: {Etappe: Tag}, ok: {Punkt: Tag}, br: {Etappe: Tag}, seit, alle8, jm } – alte Stände bekommen es still.
// Haken (33-ZIEL): ui.js kkFrei · render.js buildInst · feste.js KOSTEN-Ausgabe · festkalender-ui.js L3/L3F · story-k2.js festSheet · art-moment.js Ortsschild 5/6 · hdworker.js · index.html
(function () {
'use strict';
// ====================== Texte DE | EN ======================
const TX = {
  kopf: ['Fünf Etappen für Fogwick', 'Five stages for Fogwick'],
  kopfS: ['Alles zählt schon mit. Enthüllt wird erst, wenn du es möchtest.', 'Everything already counts. Nothing is unveiled until you say so.'],
  t1: ['Ein ganzes Jahr', 'A Whole Year'], t2: ['Drei Wahrzeichen', 'Three Landmarks'], t3: ['City', 'City'], t4: ['Stadt der guten Leute', 'Town of Good People'], t5: ['Die Stadt, die Wort hält', 'The Town That Keeps Its Word'],
  p1a: ['Jedes Fest des Jahres einmal feiern', 'Celebrate every festival of the year once'], p1aS: ['Es fehlt noch: {f}', 'Still to come: {f}'], p1aR: ['Dafür braucht es ein offenes Rathaus.', 'This needs an open town hall.'],
  p1b: ['Ein Fest auf der Lantern Fair', 'One festival at the Lantern Fair'], p1bS: ['Dafür zuerst die Lantern Fair bauen (Großbau „{b}“), ab {n} Einwohnern.', 'Build the Lantern Fair first (landmark “{b}”), from {n} residents.'], p1bW: ['Beim Planen dorthin legen: Stadtfest, Krämermarkt oder Parkfest.', 'Pick it when planning a town fair, market on the square or park festival.'],
  p1e: ['Die Lantern Fair eröffnen', 'Open the Lantern Fair'],
  p1c: ['Den Abendzug zum zweiten Mal empfangen', 'Welcome the evening train a second time'], p1cS: ['Er kommt in der nächsten Lantern Night, um 21:40.', 'It comes during the next Lantern Night, at 9:40 pm.'],
  p3a: ['{n} Einwohner', '{n} residents'],
  p3b: ['Eine Firma wird zur Kette', 'One company becomes a chain'], p3bS: ['Zwei Betriebe einer Firma, die sich beliefern: Rang 2.', 'Two businesses of one company that supply each other: rank 2.'],
  p3c: ['Drei Buslinien', 'Three bus lines'], p3cS: ['Jede Linie braucht zwei Haltestellen.', 'Every line needs two stops.'],
  z1: ['Wimpel quer über den Town Square, das ganze Jahr', 'Bunting across the Town Square, all year round'], b1: ['Album-Seite „Ein Jahr in Fogwick“, alle Feste {p} % billiger', 'Album page “A Year in Fogwick”, all festivals {p}% cheaper'],
  z3: ['„City of Fogwick“ auf der Ortstafel und eine große Fahne am Rathausturm', '“City of Fogwick” on the town sign and a grand flag on the town hall tower'], b3: ['1 Baurecht und ein Feuerwerk', '1 building right and fireworks'],
  zei: ['Zeichen', 'In town'], bel: ['Belohnung', 'Reward'],
  knopf: ['Feierlich enthüllen', 'Unveil it'], fertig: ['Enthüllt am {d}', 'Unveiled on {d}'], bereit: ['bereit', 'ready'], punkte: ['{a} von {b}', '{a} of {b}'],
  platz: ['Die Wimpel liegen gebügelt im Rathaus. Jetzt fehlt nur ein Town Square: Bauen, Flächen, Hauptplatz.', 'The bunting is ironed and waiting at the town hall. All it needs is a Town Square: Build, Areas, Main Square.'],
  platzW: ['Die Wimpel liegen sicher im Rathaus. Sie hängen wieder, sobald Fogwick einen Town Square hat.', 'The bunting is safe at the town hall. It goes back up as soon as Fogwick has a Town Square.'],
  rhaus: ['Die Fahne ist genäht. Sie wartet nur noch auf ein offenes Rathaus.', 'The flag is sewn. It is only waiting for an open town hall.'],
  v2: ['Drei große Bauten, die noch wachsen und zeigen, was in ihnen steckt. Dazu 400 Leute, die davor staunen.', 'Three great buildings that keep growing and show what they can do. And 400 people to marvel at them.'],
  v4: ['Menschen, die aus ihrem Weg etwas machen. Eine Marke, die das ganze Tal kennt. Und offene Ohren für kleine Wünsche.', 'People who see their path through. A brand the whole valley knows. And an open ear for small wishes.'],
  v5: ['Jedes Fundstück gefunden, jede Karte von Henry gelesen, fünf Großbauten in voller Pracht.', 'Every find found, every card from Henry read, five landmarks in full splendour.'],
  vS: ['Rosie schreibt noch an diesem Blatt. Den Umschlag mit der Belohnung hat sie schon versiegelt.', 'Rosie is still writing this page. She has already sealed the envelope with the reward.'], vK: ['versiegelt', 'sealed'],
  f1a: ['Ein ganzes Jahr, {name}. Jedes Fest hat Fogwick einmal gefeiert.', 'A whole year, {name}. Fogwick has celebrated every festival once.'], f1b: ['Die Wimpel bleiben hängen. Für jedes Fest eine Farbe.', 'The bunting stays up. One colour for every festival.'], f1t: ['Wimpel am Town Square · Feste ab jetzt {p} % billiger', 'Bunting on the Town Square · festivals now {p}% cheaper'],
  f3a: ['Früher zählte Quill die Leute an zwei Händen ab.', 'Quill used to count the townsfolk on two hands.'], f3b: ['Seit heute steht es auf der Ortstafel: City of Fogwick.', 'From today the town sign says it: City of Fogwick.'], f3t: ['Fogwick ist eine City · +1 Baurecht', 'Fogwick is a city · +1 building right'],
  alb: ['Ein Jahr in Fogwick: {n} Feste, viel Konfetti und einmal Schnee im Punsch.', 'A year in Fogwick: {n} festivals, plenty of confetti and once, snow in the punch.'], alb0: ['Frühling und Sommer', 'Spring and summer'], alb1: ['Herbst und Winter', 'Autumn and winter'],
  br1t: ['Ein ganzes Jahr geschafft', 'A whole year done'], br1x: ['Alle Punkte der Etappe „Ein ganzes Jahr“ stehen. Die Wimpel liegen bereit. Sag im Aufgaben-Fenster Bescheid, wann wir sie aufhängen, {name}.', 'Every point of “A Whole Year” is done. The bunting is ready. Tell us in the Tasks window when to hang it, {name}.'],
  br3t: ['Die Tafel ist gemalt', 'The sign is painted'], br3x: ['„City of Fogwick“ steht drauf, in frischer Farbe. Und Hugo hat eine Fahne genäht, größer als sein Sofa. Enthüllt wird im Aufgaben-Fenster, wann du magst, {name}.', 'It says “City of Fogwick”, in fresh paint. And Hugo has sewn a flag bigger than his sofa. Unveil it from the Tasks window whenever you like, {name}.'],
};
// ====================== Grafik (auch im Bau-Thread, js/hdworker.js) ======================
if (window.WART && WART.K2) { const { def, lin, mulc, hash } = WART.K2, E = (c, k) => mulc(c, k);
  // eine Farbe je Fest: Bloom, Founders, Rock, Harvest, Hollow, Bell, Frostlight, Mask
  const FARB = ['#f08ab4', '#3f74c4', '#8a4ab0', '#f0c23a', '#ee7a2a', '#fbf4e0', '#2f8a4e', '#d83a34'].map(lin), SEIL = lin('#4a3a2a'), WEISS = lin('#f6f0e2'), GOLD = lin('#e0b448'), SCHNEE = lin('#eef3f8'), STEIN = lin('#a8a090'), WARM = lin('#ffc878'), NEB = lin('#3f62a0'), NEBD = lin('#2a4478');
  const HOCH = 25, pk = (m, X, Y, Z, nx, ny, nz, c, f) => { const o = m.reset(); o.c = c; if (f) f(o); m.put(X, Y, Z, nx, ny, nz); };
  const mast = (m, x, y, sn) => { m.cyl(x, y, 1.25, 0, 0.9, (o, a) => { o.c = mulc(STEIN, 0.85 + 0.2 * Math.cos(a)); }, o => { o.c = sn ? SCHNEE : STEIN; });
    m.cyl(x, y, 0.5, 0.9, HOCH, (o, a, z) => { o.c = mulc(Math.floor((z + a * 0.9) / 2.2) % 2 ? WEISS : NEB, 0.84 + 0.18 * Math.cos(a)); o.sp = 0.3; o.noH = true; }); m.ell(x, y, HOCH + 0.7, 0.85, 0.85, 0.85, (o, t, p) => { o.c = sn && p < 1 ? SCHNEE : GOLD; o.sp = 0.8; o.sh = 40; o.noH = true; }); };
  // n Felder lang, Seil auf der Feldgrenze (Bild-Mitte y = 8, der Aufruf legt es ein halbes Feld zurück). v = Schnee 1 | Farbversatz 2–14
  const kette = (m, v, n) => { const sn = v & 1, vs = (v >> 1) & 7, y = 8, x0 = 2, x1 = n * 16 - 2, L = x1 - x0, sag = 2.2 + n * 0.5, z = t => HOCH - 1 - sag * 4 * t * (1 - t); mast(m, x0, y, sn); mast(m, x1, y, sn);
    for (let X = x0; X <= x1; X += 0.4) { const t = (X - x0) / L; pk(m, X, y, z(t), 0, 1, 0.4, SEIL, o => { o.noH = true; o.bias = 0.3; }); if (sn && hash(Math.floor(X * 1.3), 7, 3) > 0.45) pk(m, X, y, z(t) + 0.5, 0, 0.3, 1, SCHNEE, o => { o.noH = true; o.bias = 0.35; }); }
    const pw = 3.6, cnt = Math.floor((L - 2) / pw), off = (L - cnt * pw) / 2; 
    for (let i = 0; i < cnt; i++) { const xa = x0 + off + i * pw + 0.3, w = pw - 0.6, c = FARB[(i + vs) % FARB.length], hz = 4.6, neig = ((hash(i, vs, 5) - 0.5) * 0.5);
      for (let u = 0; u <= w + 0.01; u += 0.3) for (let d = 0; d <= hz; d += 0.3) { if (Math.abs(u - w / 2) > (w / 2) * (1 - d / hz) + 0.12) continue; const X = xa + u + neig * d * 0.3, zz = z((xa + u - x0) / L) - 0.3 - d, saum = d < 0.55, f = saum ? 0.72 : 0.94 + 0.1 * Math.sin(u * 1.7 + i) - d * 0.02;
        for (const s of [1, -1]) pk(m, X, y + s * 0.08, zz, 0, s, 0.15, mulc(c, f), o => { o.noH = true; o.fine = true; o.bias = 0.25; o.sp = 0.05; o.e = E(c, 0.1); }); } }
    // kleine warme Birnen zwischen den Wimpeln
    for (let i = 0; i <= cnt; i++) { const X = x0 + off + i * pw, t = (X - x0) / L; m.ell(X, y, z(t) - 0.75, 0.45, 0.45, 0.5, o => { o.c = lin('#fff0c8'); o.e = E(WARM, 2.2); o.noH = true; o.bias = 0.5; }); }
    for (let k = 1; k <= Math.max(1, Math.round(n / 2)); k++) { const t = k / (Math.max(1, Math.round(n / 2)) + 1); m.light(x0 + L * t, y, z(t) - 1, 38, WARM, 0.6, 'lamp'); } };
  for (let n = 2; n <= 9; n++) def('fz_kette' + n, n, 1, 40, (m, v) => kette(m, v, n));
  // City-Fahne über der Turmspitze des Rathauses: v = Höhe der Spitze × 2 (Bits 1–9) | Schnee 1. Nebelblau mit goldener Laterne und weißem Rand
  def('fz_fahne', 1, 1, 130, (m, v) => { const sn = v & 1, zt = (v >> 1) / 2, x = 8, y = 8, top = zt + 13;
    m.cyl(x, y, 0.4, zt - 9, top, (o, a) => { o.c = mulc(WEISS, 0.82 + 0.2 * Math.cos(a)); o.sp = 0.5; o.noH = true; }); m.ell(x, y, top + 0.7, 0.9, 0.9, 0.9, (o, t, p) => { o.c = sn && p < 1 ? SCHNEE : GOLD; o.sp = 0.9; o.sh = 50; o.noH = true; });
    const W = 14, H = 9; for (let u = 0; u <= W; u += 0.3) for (let d = 0; d <= H; d += 0.3) { const wv = Math.sin(u * 0.62) * 0.9 * (u / W), sh = 0.92 + Math.cos(u * 0.62) * 0.16, X = x + 0.5 + u, Z = top - 0.6 - d - (u / W) * 1.4; let c = NEB; const du = Math.abs(u - W * 0.46), dz = d - H * 0.52;
      if (d < 0.9 || d > H - 0.9 || u > W - 0.9) c = WEISS; else if (du < 1.5 && Math.abs(dz) < 1.5) c = du < 0.7 && Math.abs(dz) < 0.9 ? lin('#fff3b0') : GOLD; else if ((du < 2.1 && Math.abs(dz - 2) < 0.4) || (du < 1.2 && Math.abs(dz + 2) < 0.5) || (du < 0.4 && dz < -2 && dz > -3)) c = GOLD; else if (d > H * 0.7) c = NEBD;
      for (const s of [1, -1]) pk(m, X, y + wv + s * 0.08, Z, 0, s, 0.15, mulc(c, sh), o => { o.noH = true; o.fine = true; o.bias = 0.6; }); }
    m.light(x + 7, y + 4, top - 5, 26, WARM, 0.55, 'lamp'); });
}
if (typeof importScripts === 'function' || typeof document === 'undefined' || !document.body && !document.head) return;   // Bau-Thread: nur Grafik
// ====================== Hilfen ======================
const T = 16, JAHR = 48, RABATT = 0.1, S = () => window.G && G.S, safe = (f, d) => { try { return f(); } catch (e) { return d; } }, en = () => window.LANG === 'en' ? 1 : 0;
const pn = s => window.pName ? window.pName(s) : s, roh = (k, l) => (TX[k] || [k, k])[l == null ? en() : l], fill = (s, o) => { for (const k in o || {}) s = s.split('{' + k + '}').join(o[k]); return s; }, tt = (k, o) => pn(fill(roh(k), o));
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const frei = () => { const s = S(); return !!(s && s.flags && s.flags.k3end && !window.FOGWICK_DEMO); };
function st() { const s = S(); if (!s || !s.people || window.FOGWICK_DEMO) return null; let f = s.fz; if (!f || typeof f !== 'object') f = s.fz = { v: 1, seit: s.day, alle8: (s.festN | 0) >= 8 ? 1 : 0 }; for (const k of ['got', 'ok', 'br']) if (!f[k] || typeof f[k] !== 'object') f[k] = {}; return f; }
const typ = id => id ? safe(() => SIM.bOf(id).t, '') : '', datum = d => { const m = window.t('s_mon' + ((Math.floor(d / 4) + 2) % 12)), t = d % 4 + 1, y = 1985 + Math.floor((Math.floor(d / 4) + 2) / 12); return en() ? m + ' ' + t + ', ' + y : t + '. ' + m + ' ' + y; };
// ====================== Zählen ======================
const KAT = () => safe(() => FKAL.KAL.filter(k => k.aktiv).map(k => k.id), []) || [];
function gefeiert(id) { const s = S(), D = (s.fherbst || {}).done || {}, F = s.feste || {}; if (st().alle8) return true;
  if (id === 'frostlight') return !!(F.jahr && F.jahr.frostlight) || Object.keys(F.lauf || {}).some(k => k.indexOf(id) === 0 && F.lauf[k] && F.lauf[k].tag != null);
  return Object.keys(D).some(k => k.indexOf(id) === 0 && /^\d+$/.test(k.slice(id.length)) && D[k] && D[k].wirk); }
const festName = id => { const o = safe(() => FHTXT.name[id], null) || safe(() => FESTTXT.name[id], null); return o ? (typeof o === 'string' ? o : o[window.LANG] || o.en || o.de) : id; };
const fairB = () => S().b.find(b => b.t === 'jahrmarkt' && !b.closed), fairKann = () => !!(st().jm || safe(() => FESTORT.ORTE.jahrmarkt, null) || safe(() => Object.values(FESTORT.ARTEN).some(a => a.ort === 'jahrmarkt'), false) || window.KRAFT33 || window.FESTORT && FESTORT.fair);
function merkeFair(id) { const f = st(); if (f && !f.jm) f.jm = { id: id || 'fest', d: S().day }; }
// Wo findet das Fest gerade statt? Planer-Fest: S.fest; Kalender-Fest: Festort, sobald der Höhepunkt heute gefeiert wird
function fairPruefen(e) { const s = S(), f = st(); if (!f || f.jm) return; const F = s.fest; if (F && (typ(F.bid) === 'jahrmarkt' || F.ort === 'jahrmarkt')) return merkeFair(F.art); if (e && e.type === 'fest' && e.b && e.b.t === 'jahrmarkt') return merkeFair(e.art);
  const dj = s.day % JAHR, k = safe(() => FKAL.KAL.find(q => q.hp === dj), null); if (!k) return; const y = 1985 + Math.floor(s.day / JAHR), d = ((s.fherbst || {}).done || {})[k.id + y] || {}, l = ((s.feste || {}).lauf || {})[k.id + y] || {}; if (!(d.wirk || l.tag === s.day)) return;
  const r = safe(() => FESTORT.ortVon('platz'), null); if ((r && (r.o === 'jahrmarkt' || typ(r.bid) === 'jahrmarkt')) || d.ort === 'jahrmarkt' || typ(d.bid) === 'jahrmarkt' || l.ort === 'jahrmarkt' || typ(l.bid) === 'jahrmarkt') merkeFair(k.id); }
const linien = () => { const n = S().busnetz; if (!n || !n.linien) return 0; const c = {}; for (const h in n.h || {}) c[n.h[h]] = (c[n.h[h]] || 0) + 1; return n.linien.filter(l => (c[l.id] || 0) >= 2).length; };
const cityPop = () => safe(() => RUF.STUFEN.find(x => x[1] === 'Large City')[2], 650) || 650;
const PUNKTE = {
  1: () => { const K = KAT(), da = K.filter(gefeiert), weg = K.filter(id => !da.includes(id)), k3 = (S().story || {}).k3 || {}, zug = (S().flags.k3_finale ? 1 : 0) + (k3.zugN | 0), kann = fairKann(), B = fairB();
    const rh = S().b.some(b => b.t === 'rathaus' && !b.closed);
    return [{ k: 'a', t: tt('p1a'), cur: da.length, max: Math.max(1, K.length), sub: !rh ? tt('p1aR') : tt('p1aS', { f: weg.map(festName).join(', ') }) },
      kann ? { k: 'b', t: tt('p1b'), cur: st().jm ? 1 : 0, max: 1, sub: B ? tt('p1bW') : tt('p1bS', { n: safe(() => G.BDEF.jahrmarkt.need.pop, 250), b: safe(() => G.name('jahrmarkt'), 'Lantern Fair') }) } : { k: 'b', t: tt('p1e'), cur: B ? 1 : 0, max: 1, sub: tt('p1bS', { n: safe(() => G.BDEF.jahrmarkt.need.pop, 250), b: safe(() => G.name('jahrmarkt'), 'Lantern Fair') }) },
      { k: 'c', t: tt('p1c'), cur: Math.min(2, zug), max: 2, sub: tt('p1cS') }]; },
  3: () => { const n = cityPop(), R = Math.max(0, ...(safe(() => FIRMEN.liste(), []) || []).map(f => f.rang | 0)); return [{ k: 'a', t: tt('p3a', { n }), cur: Math.min(n, S().people.length), max: n }, { k: 'b', t: tt('p3b'), cur: R >= 2 ? 1 : 0, max: 1, sub: tt('p3bS') }, { k: 'c', t: tt('p3c'), cur: Math.min(3, linien()), max: 3, sub: tt('p3cS') }]; },
};
function punkte(n) { const f = st(); return PUNKTE[n]().map(p => { const key = n + p.k; if (f.got[n] == null && p.cur >= p.max && f.ok[key] == null) f.ok[key] = S().day; if (f.ok[key] != null || f.got[n] != null) { p.ok = 1; p.cur = p.max; } return p; }); }
const fertig = n => punkte(n).every(p => p.ok), hatPlatz = () => { const I = safe(() => HPLATZ.info(), null); return !!(I && I.stufe); }, rathaus = () => S().b.find(b => b.t === 'rathaus' && !b.closed);
const fehlt = n => n === 1 ? !hatPlatz() : !rathaus();
// ====================== Anzeige (ui.js kkFrei) ======================
const ICO = { 1: ['yy.......yy', 'okk.....kko', 'orrkk.kkyyo', 'orrbbkggyyo', 'o.r.bb.gy.o', 'o...b..g..o', 'o.........o', 'o.........o', 'o.........o', 'ss.......ss'], 2: ['....bb.....', '.gggggggg..', '.gwwwwwwgg.', '.gggggggg..', '....bb.....', '..yyyyyyyy.', '.yywwwwwwy.', '..yyyyyyyy.', '....bb.....', '...ssss....'], 3: ['.yy........', '.obbbbbbb..', '.obbyybbbb.', '.obbyybbbb.', '.obbbbbbbb.', '.o..bbbbb..', '.o.........', '.o.........', '.o.........', 'sssss......'],
  4: ['...ggggg...', '..ggGgggg..', '.ggggggGgg.', '..gGggggg..', '....bb.....', '....bb.....', '.oooooooo..', '.oyooyooo..', '.oooooooo..', '..s....s...'], 5: ['.....k.....', '...kkkkk...', '..kyyyyyk..', '..kywwwyk..', '..kywwwyk..', '..kyyyyyk..', '...kkkkk...', '.....k.....', '.....k.....', '...sssss...'],
  um: ['...........', 'kkkkkkkkkkk', 'kwcwwwwwcwk', 'kwwcwwwcwwk', 'kwwwcwcwwwk', 'kwwwwrwwwwk', 'kwwwrRrwwwk', 'kwwwwrwwwwk', 'kwwwwwwwwwk', 'kkkkkkkkkkk'] };
const PAL = { w: '#fff8e6', k: '#4a3018', r: '#d83a34', R: '#ff8a7a', y: '#f0c23a', b: '#3f62a0', g: '#4a8a4a', G: '#8ac06a', o: '#a86a34', s: '#8a8478', c: '#d8c8a0' }, icC = {};
const ico = k => { if (!icC[k]) { const R = ICO[k], c = document.createElement('canvas'); c.width = 11; c.height = 10; const x = c.getContext('2d'); R.forEach((z, j) => [...z].forEach((ch, i) => { if (PAL[ch]) { x.fillStyle = PAL[ch]; x.fillRect(i, j, 1, 1); } })); icC[k] = c.toDataURL(); } return '<img class="fz-ic" alt="" src="' + icC[k] + '">'; };
const HAK = () => { if (!icC.hak) { const c = document.createElement('canvas'); c.width = c.height = 12; const x = c.getContext('2d'); x.fillStyle = '#2f7a2a'; x.fillRect(0, 0, 12, 12); x.fillStyle = '#6fd08a'; x.fillRect(1, 1, 10, 10); x.fillStyle = '#fff8e6'; for (const [a, b] of [[2, 6], [3, 7], [4, 8], [5, 7], [6, 6], [7, 5], [8, 4], [9, 3]]) x.fillRect(a, b, 2, 2); icC.hak = c.toDataURL(); } return '<img class="khak" alt="" src="' + icC.hak + '">'; };
const REIHE = [1, 2, 3, 4, 5], GEBAUT = [1, 3]; let offen = null;   // aufgeklappte Etappe (null = die aktuelle, 0 = keine)
const aktuell = () => GEBAUT.find(n => st().got[n] == null) || 2;
function html() { const f = st(); if (!f || !frei()) return ''; css(); const akt = aktuell(), auf = offen == null ? akt : offen;
  let h = '<section class="fz"><small class="mut fz-kopf"><b>' + esc(tt('kopf')) + '</b><span>' + esc(tt('kopfS')) + '</span></small><ol class="fz-l">';
  for (const n of REIHE) { const bau = GEBAUT.includes(n), got = f.got[n] != null, P = bau ? punkte(n) : [], z = P.filter(p => p.ok).length, ganz = bau && z === P.length, an = auf === n;
    const stand = got ? HAK() : !bau ? ico('um') + '<em>' + esc(tt('vK')) + '</em>' : '<em' + (ganz ? ' class="fz-ber"' : '') + '>' + esc(ganz ? tt('bereit') : tt('punkte', { a: z, b: P.length })) + '</em>';
    h += '<li class="fz-r' + (got ? ' ok' : !bau ? ' vor' : n === akt || ganz ? ' now' : '') + (an ? ' auf' : '') + '"><button type="button" class="fz-t" data-fz="' + n + '" aria-expanded="' + (an ? 'true' : 'false') + '">' + ico(n) + '<b>' + esc(tt('t' + n)) + '</b><span class="fz-st">' + stand + '</span><i class="fz-v"></i></button>';
    if (an) { h += '<div class="fz-d">';
      if (!bau) h += '<p>' + esc(tt('v' + n)) + '</p><p class="mut">' + esc(tt('vS')) + '</p>';
      else { h += '<ul>' + P.map(p => '<li class="' + (p.ok ? 'dn' : '') + '">' + (p.ok ? HAK() : '<i class="kk-d"></i>') + '<span>' + esc(p.t) + (p.sub && !p.ok ? '<small>' + esc(p.sub) + '</small>' : '') + '</span>' + (p.max > 1 ? '<em>' + p.cur + '/' + p.max + '</em>' : '') + (p.max > 1 && !p.ok ? '<span class="kbar"><i style="width:' + Math.round(p.cur / p.max * 100) + '%;background:#6fd08a"></i></span>' : '') + '</li>').join('') + '</ul>'
          + '<p class="fz-z"><small>' + esc(tt('zei')) + '</small>' + esc(tt('z' + n)) + '</p><p class="fz-z"><small>' + esc(tt('bel')) + '</small>' + esc(tt('b' + n, { p: RABATT * 100 })) + '</p>';
        if (got) h += '<p class="fz-g">' + esc(tt('fertig', { d: datum(f.got[n]) })) + '</p>' + (n === 1 && fehlt(1) ? '<p class="fz-h">' + esc(tt('platzW')) + '</p>' : '');
        else if (ganz) h += (fehlt(n) ? '<p class="fz-h">' + esc(tt(n === 1 ? 'platz' : 'rhaus')) + '</p>' : '') + '<button type="button" class="pri fz-go' + (fehlt(n) ? ' leise' : '') + '" data-fzgo="' + n + '">' + esc(tt('knopf')) + '</button>'; }
      h += '</div>'; }
    h += '</li>'; }
  return h + '</ol></section>'; }
function neuZeichnen(n) { const wahl = () => document.querySelector('#sheet [data-fz="' + n + '"]'), koerper = () => document.querySelector('#sheet .body'), y0 = safe(() => wahl().getBoundingClientRect().top, 0); safe(() => ui.goals());   // die angetippte Zeile bleibt unter dem Finger
  const q = wahl(), b = koerper(); if (!q || !b) return; const soll = Math.max(b.getBoundingClientRect().top + 4, y0); b.scrollTop += q.getBoundingClientRect().top - soll; q.focus({ preventScroll: true }); }
document.addEventListener('click', e => { const q = e.target && e.target.closest && e.target.closest('#sheet [data-fz],#sheet [data-fzgo]'); if (!q || !st()) return; e.stopPropagation(); if (q.dataset.fzgo) return void enthuellen(+q.dataset.fzgo); const n = +q.dataset.fz, auf = offen == null ? aktuell() : offen; offen = auf === n ? 0 : n; neuZeichnen(n); });
function css() { if (document.getElementById('fzcss')) return; const c = document.createElement('style'); c.id = 'fzcss';
  c.textContent = '#sheet .fz{margin:2px 0 10px}#sheet .fz-kopf{display:flex;flex-wrap:wrap;gap:0 8px;line-height:1.25}#sheet .fz-l{list-style:none;margin:4px 0 0;padding:0;display:flex;flex-direction:column;gap:5px}#sheet .fz-r{border:2px solid #b8a888;border-radius:8px;background:#f7f1e2;overflow:hidden;margin:0;padding:0}'
    + '#sheet .fz-r.now{border-color:#b8741a;background:#fff6dd}#sheet .fz-r.ok{border-color:#3f8a3a;background:#e6f5dc}#sheet .fz-r.vor{background:#efe7d5}'
    + '#sheet button.fz-t{display:flex;align-items:center;gap:8px;width:100%;min-height:42px;margin:0;padding:4px 8px;border:0;border-radius:0;background:none;box-shadow:none;color:#4a3018;text-align:left;font-size:16px;line-height:1.15;cursor:pointer;transform:none;text-shadow:none}#sheet button.fz-t:focus-visible{outline:3px solid #b8741a;outline-offset:-3px}'
    + '#sheet .fz-ic{flex:none;width:33px;height:30px;image-rendering:pixelated}#sheet .fz-st .fz-ic{width:22px;height:20px}#sheet .fz-t>b{flex:1 1 auto;min-width:0;font-size:16px}#sheet .fz-st{flex:none;display:inline-flex;align-items:center;gap:5px}#sheet .fz-st em{font-style:normal;font-size:13px;color:#6a4c22}#sheet .fz .fz-st em.fz-ber{padding:1px 7px;border-radius:6px;background:#2f7a2a;color:#fff8e6!important}'
    + '#sheet .fz-v{flex:none;border:5px solid transparent;border-top-color:#6a4c22;transform:translateY(3px)}#sheet .fz-r.auf .fz-v{transform:translateY(-2px) rotate(180deg)}'
    + '#sheet .fz-d{padding:0 10px 9px;border-top:1px dashed #c8b898}#sheet .fz-d p{margin:6px 0 0;font-size:14px;line-height:1.3;color:#4a3018}#sheet .fz-d p.mut{color:#6a5436}#sheet .fz-d ul{list-style:none;margin:2px 0 0;padding:0}#sheet .fz-d ul li{display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px;margin:0;padding:5px 0;border-top:1px dashed #d8c9a8;font-size:15px;line-height:1.2}#sheet .fz-d ul li:first-child{border-top:0}'
    + '#sheet .fz-d ul li>span:not(.kbar){flex:1 1 0;min-width:0}#sheet .fz-d ul small{display:block;margin-top:1px;font-size:13px;line-height:1.25;color:#6a5436}#sheet .fz-d ul em{font-style:normal;font-size:14px;color:#6a4c22}#sheet .fz-d ul .kbar{flex:1 0 100%;height:8px;margin:2px 0 0;box-sizing:border-box}#sheet .fz-d li.dn{color:#2f5a22}'
    + '#sheet .fz-z small{display:inline-block;margin-right:6px;padding:0 6px;border-radius:5px;background:#e4d6b4;color:#5a3a10;font-size:12px}#sheet .fz-d p.fz-g{color:#2f5a22;font-weight:700}#sheet .fz-d p.fz-h{padding:5px 8px;border-radius:7px;background:#fbe7b8;color:#5a3a10}#sheet button.fz-go{display:block;width:100%;min-height:46px;margin:9px 0 0;font-size:17px}#sheet button.fz-go.leise{filter:saturate(.45)}';
  document.head.appendChild(c); }
// ====================== Zeichen in der Stadt ======================
let HID = 0;   // Etappe, die im Enthüllungs-Moment gerade noch verdeckt ist
const zeigt = n => { const f = st(); return !!(f && f.got[n] != null && HID !== n); }, schnee = () => window.FLART && FLART.jz === 3 && FLART.sn !== 0 ? 1 : 0;
// Feldgrenzen quer über den Platz: möglichst lang, nah an der Mitte, nie durch Pavillon, Bühne oder großen Brunnen. Steht gerade etwas im Fest-Kern (Tanne, Erntekrone …), hängt die Kette daneben.
const kernVoll = id => !!(safe(() => FESTE.on, false) || safe(() => { const z = FKAL.schmuck(id); return z && (z.kern != null || z.fest === 'frostlight'); }, false));
function reihen() { const I = safe(() => HPLATZ.info(), null); if (!I || !I.stufe) return []; let set, MW = SIM.MW, R = [], x0, y0, x1, y1;
  if (I.id) { const F = FLAECHE, f = F.get(I.id), P = F.inhalt(I.id); set = new Set(F.zellen(I.id)); [x0, y0, x1, y1] = f.box; const kv = kernVoll(I.id); R = ((P && P.gross) || []).filter(g => g.s >= 2 && (g.k !== 'kern' || kv)); }
  else { const b = SIM.bOf(I.sq), d = b && SIM.DB(b); if (!d) return []; set = new Set(); x0 = b.x; y0 = b.y; x1 = b.x + d.w - 1; y1 = b.y + d.h - 1; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set.add(y * MW + x); }
  const cx = (x0 + x1 + 1) / 2, cy = (y0 + y1 + 1) / 2, suche = streng => { const C = [];
    for (const q of [0, 1]) { const a0 = q ? y0 : x0, a1 = q ? y1 : x1, k0 = q ? x0 : y0, k1 = q ? x1 : y1, in2 = (a, k) => q ? set.has(a * MW + k) : set.has(k * MW + a), zu = (a, k) => streng && R.some(g => q ? k > g.x && k < g.x + g.s && a >= g.y && a < g.y + g.s : k > g.y && k < g.y + g.s && a >= g.x && a < g.x + g.s);
      for (let k = k0 + 1; k <= k1; k++) for (let a = a0; a <= a1; a++) { if (!(in2(a, k) && in2(a, k - 1)) || zu(a, k)) continue; let e = a; while (e + 1 <= a1 && in2(e + 1, k) && in2(e + 1, k - 1) && !zu(e + 1, k)) e++; let n = e - a + 1, s = a; if (n > 9) { s += (n - 9) >> 1; n = 9; }
        if (n >= 2) C.push({ q, k, a: s, n, w: n * 2 - Math.abs(k - (q ? cx : cy)) * 0.9 - Math.abs(s + n / 2 - (q ? cy : cx)) * 0.5 - (k > (q ? cx : cy) ? 0.3 : 0) }); a = e; } }
    return C; };
  let C = suche(true); if (!C.length) C = suche(false); const out = [], soll = [1, 1, 2, 3][I.stufe - 1];
  while (out.length < soll) { let b = null, bw = -1e9; for (const c of C) { if (out.some(o => o.q === c.q && Math.abs(o.k - c.k) < 2)) continue; const w = c.w + (out.length && !out.some(o => o.q === c.q) ? 3 : 0); if (w > bw) { bw = w; b = c; } } if (!b || (out.length && b.n < 3)) break; out.push(b); }
  return out; }
function fahnePlatz() { const b = rathaus(); if (!b) return null; const sp = safe(() => WART.model(b.lv > 1 ? 'townhall' + b.lv : 'townhall', (b.v || 0) & 3, SIM.rotOf(b)), null); if (!sp || !sp.hmap) return null; let z = 0, i = 0; for (let k = 0; k < sp.hmap.length; k++) if (sp.hmap[k] > z) { z = sp.hmap[k]; i = k; } return { x: b.x + ((i % sp.hw) * 2 + 1 - 32) / T - 0.5, y: b.y + (((i / sp.hw) | 0) * 2 + 1 - 32) / T - 0.5, z: Math.round(z) }; }
const REF = {}, ref = k => REF[k] || (REF[k] = { kind: 'fz', fz: k });
function inst() { const out = []; if (!st() || !window.WART) return out;
  if (zeigt(1)) safe(() => reihen().forEach((r, i) => { const spr = WART.model('fz_kette' + r.n, schnee() | (i * 3 & 7) << 1, r.q); if (spr) out.push({ spr, x: r.q ? r.k - 0.5 : r.a, y: r.q ? r.a : r.k - 0.5, ref: ref('k' + i) }); }));
  if (zeigt(3)) safe(() => { const p = fahnePlatz(), spr = p && WART.model('fz_fahne', schnee() | (p.z * 2) << 1, 0); if (spr) out.push({ spr, x: p.x, y: p.y, ref: ref('f') }); });
  return out; }
let ZK = null, ZO = [];   // letzter gezeichneter Stand (Schlüssel, Orte)
function zeichenTakt(sofort) { if (!window.VIEW || !VIEW.viertel || !st()) return; const g1 = zeigt(1), g3 = zeigt(3), R = g1 ? safe(reihen, []) : [], b = g3 ? rathaus() : null, s = S();
  const k = (g1 ? R.map(r => [r.q, r.k, r.a, r.n].join('.')).join('/') : '') + '|' + (b ? [b.id, b.x, b.y, b.lv || 1, SIM.rotOf(b)].join('.') : '') + '|' + (g1 || g3 ? schnee() : 0), neu = ZK == null || ZK.s !== s;
  if (!neu && ZK.k === k) return; const O = []; for (const r of R) for (let i = 0; i <= r.n; i += Math.min(4, r.n)) O.push(r.q ? [r.k, r.a + i] : [r.a + i, r.k]); if (b) O.push([b.x + 1, b.y + 1], [b.x + 1, b.y - 3]);
  const alt = neu ? [] : ZO; ZK = { s, k }; ZO = O; if (neu && !O.length) return; if (neu && !sofort && inst().every(o => o.spr)) { /* Laden: Welt wird ohnehin mit buildInst gebacken */ }
  const seen = new Set(); safe(() => VIEW.viertel(alt.concat(O).filter(o => { const q = Math.round(o[0] / 3) + ',' + Math.round(o[1] / 3); if (seen.has(q)) return false; seen.add(q); return true; }))); }
// Ortstafel: „CITY OF FOGWICK“ (art-moment.js, Bit zeigeRang; kleine Tafeln der Stufen 1–4 zeigen CITY statt der Einwohnerzahl)
function tafel() { const O = window.ORTSSCHILD; if (!O || !O.inst || !O._o31 || O._fz || !window.MOMENTART) return; O._fz = 1; const alt = O.inst; O.inst = function () { const r = alt.apply(this, arguments); if (!r || !r.spr || !zeigt(3)) return r; const o = safe(() => this.spot(), null); if (!o) return r;
  r.spr = safe(() => MOMENTART.schild(this.stufe(), (S().flags.ortPop | 0), o.d & 1 ? 1 : 0, { wappen: this.wappen ? this.wappen() : 0, rang: 3, zeigeRang: 1 }), r.spr) || r.spr; return r; }; if (zeigt(3)) safe(() => VIEW.ortsschild()); }
// ====================== Feste billiger (Kataloge + Preis-Texte) ======================
const BASIS = new Map(); let PF = 1; const rund = g => Math.round(g * PF);
const pz = s => PF === 1 ? s : String(s).replace(/(\d[\d.,]*)([\u00a0 ])G(?![a-zäöü])/g, (m, a, b) => { const v = +a.replace(/[.,]/g, ''); return String(rund(v)).replace(/\B(?=(\d{3})+(?!\d))/g, a.indexOf(',') >= 0 ? ',' : '.') + b + 'G'; });
const setz = (o, k, f) => { if (!o || o[k] == null) return; let B = BASIS.get(o); if (!B) BASIS.set(o, B = {}); if (!(k in B)) B[k] = o[k]; o[k] = f(B[k]); };
function preise() { const f = st(), neu = f && f.got[1] != null ? 1 - RABATT : 1; if (neu === PF && preise.n === zaehl()) return; PF = neu; preise.n = zaehl();
  for (const a of Object.values(safe(() => FESTORT.ARTEN, {}) || {})) setz(a, 'kosten', rund);
  for (const L of [safe(() => FKAL.KOSTEN, null), safe(() => FESTE.KOSTEN, null)]) for (const id in L || {}) for (const i in L[id]) setz(L[id], i, rund);
  for (const D of Object.values(safe(() => FHERBST.DEF, {}) || {})) for (const i in D.kosten || {}) setz(D.kosten, i, rund);
  for (const w of Object.values(safe(() => FHTXT.wahl, {}) || {})) for (const l of ['de', 'en']) for (const i in w[l] || {}) setz(w[l], i, pz);
  for (const B of Object.values(safe(() => FESTTXT.brief, {}) || {})) for (const o of B.w || []) for (const l of ['de', 'en']) setz(o, l, pz); }
const zaehl = () => Object.keys(safe(() => FESTORT.ARTEN, {}) || {}).length + ':' + Object.keys(safe(() => FHERBST.DEF, {}) || {}).length + ':' + Object.keys(safe(() => FHTXT.wahl, {}) || {}).length;
function anzahlungen() { let g = 0; for (const e of safe(() => FKAL.state.eig, []) || []) { if (S().day >= e.tag || !e.g) continue; const n = FKAL.kosten(e.art, e.dauer); if (n < e.g) { g += e.g - n; e.g = n; } } if (g) { S().gold += g; const L = S().ledger; if (L) { L.today.s_l_fest = (L.today.s_l_fest || 0) + g; L.month.s_l_fest = (L.month.s_l_fest || 0) + g; } } }   // schon bezahlte, noch nicht gefeierte Feste: Unterschied zurück
// ====================== Album: acht kleine Bilder aus den echten Fest-Modellen ======================
const BILD = { bloom: [['hp_skern', 0, 0, 0], ['hp_sdeko', 0, -1, 1.1], ['hp_sdeko', 1, 1.1, -1], ['hp_bude', 32 | 4 << 6, 0.4, -1.6]], founders: [['hp_skern', 1, 0, 0], ['hp_fahnenmast', 0, -1.2, 0.8], ['hp_fahnen', 0, 0.8, -1.2]], rock: [['hp_buehne', 6, -0.1, -0.1, 1], ['hp_sdeko', 5, 2.9, 1.1, 1]], harvest: [['hp_hkern', 1, 0, 0], ['hp_bude', 32 | 1 << 6, 0.9, -1.3], ['hp_bude', 5 | 32 | 1 << 6, -1.3, 0.9], ['hp_hdeko', 0, 1.6, 2.6]],
  hollow: [['hp_hkern', 2 | 8, 0.6, 0.6, 1], ['hp_bude', 1 | 32 | 2 << 6, 0.9, -1.1, 1], ['hp_hdeko', 3 | 8, -0.8, 1.2, 1]], bell: [['hp_hkern', 4 | 8, 0, 0, 1], ['hp_uhr', 0, -1.2, 0.8, 1]], frostlight: [['fest_tanne', 1 | 4 | 8, 0.5, 0.5, 1], ['hp_bude', 1 | 16 | 32, 1.4, -1, 1], ['hp_bude', 0 | 16 | 32, -1, 1.4, 1]], mask: [['hp_skern', 3, 0, 0], ['hp_bude', 32 | 4 << 6, 0.9, -1.3], ['hp_fahnen', 1, -1.2, 0.8]] };
const GRUND = { bloom: ['#bfe0ea', '#86a860'], founders: ['#cfe4f0', '#b4a690'], rock: ['#4a3468', '#7c7088'], harvest: ['#f0d8a0', '#b89f6c'], hollow: ['#3a2e58', '#75606a'], bell: ['#4c5678', '#80849a'], frostlight: ['#33447a', '#aebcd8'], mask: ['#dcd4ec', '#ccd2e0'] };
// Himmel oben, Pflaster bis zum Rand, Fest-Modelle in der Mitte; Rand des Bodens weich gepunktet
function fotoBild(id) { const w = 112, h = 72, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), [hi, bo] = GRUND[id] || ['#bfe0ea', '#a89c88'], nacht = /rock|hollow|bell|frost/.test(id); g.imageSmoothingEnabled = false; g.fillStyle = hi; g.fillRect(0, 0, w, h);
  const z = (a, b) => ((a * 73856093 ^ b * 19349663) >>> 0) % 97 / 97, OX = 56, OY = 22, HO = 17;
  if (nacht) { g.fillStyle = '#fff3c8'; for (let i = 0; i < 12; i++) g.fillRect((z(i, 3) * w) | 0, (z(i, 9) * HO) | 0, 1, 1); }
  for (let y = HO - 3; y < h; y++) for (let x = 0; x < w; x++) { if (y < HO && z(x >> 1, 7) * 3 > y - HO + 3) continue; const sx = x - OX, sy = y - OY, X = sy + sx / 2, Y = sy - sx / 2, v = z(Math.floor(X / 4) + 60, Math.floor(Y / 4) + 90); g.fillStyle = bo; g.fillRect(x, y, 1, 1); g.fillStyle = v > 0.5 ? 'rgba(255,255,255,' + ((v - 0.5) * 0.2).toFixed(3) + ')' : 'rgba(0,0,0,' + ((0.5 - v) * 0.22).toFixed(3) + ')'; g.fillRect(x, y, 1, 1); }
  for (const [mid, v, tx, ty, n] of (BILD[id] || []).slice().sort((a, b) => a[2] + a[3] - b[2] - b[3])) safe(() => { const sp = WART.model(mid, v, 0); g.drawImage(ART2.lit(sp, n ? 0.5 : 0), Math.round(OX + (tx - ty) * 16 - sp.ax), Math.round(OY + (tx + ty) * 8 - sp.ay)); });
  if (id === 'frostlight' || id === 'mask') { g.fillStyle = '#ffffff'; for (let i = 0; i < 34; i++) g.fillRect((z(i, 21) * w) | 0, (z(i, 55) * h) | 0, 1, 1); }
  if (id === 'founders' || id === 'bloom' || id === 'mask') { const F = ['#f08ab4', '#f0c23a', '#3f74c4', '#d83a34', '#2f8a4e']; for (let i = 0; i < 18; i++) { g.fillStyle = F[i % 5]; g.fillRect((z(i, 71) * w) | 0, (z(i, 13) * 46) | 0, 1, 1); } }
  return c; }
function albumSeite() { if (!window.ALBUM || !ALBUM.snap || !window.ART2) return; const K = KAT(); for (const p of [0, 1]) { const c = document.createElement('canvas'); c.width = 240; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#6b4a2a'; g.fillRect(0, 0, 240, 160);
    K.slice(p * 4, p * 4 + 4).forEach((id, i) => { const x = 4 + (i % 2) * 118, y = 3 + ((i / 2) | 0) * 78; g.fillStyle = '#2e1c0c'; g.fillRect(x + 1, y + 2, 114, 76); g.fillStyle = '#fffdf2'; g.fillRect(x, y, 114, 76); g.drawImage(fotoBild(id), x + 2, y + 2, 110, 72); });
    safe(() => ALBUM.snap('fz_jahr', null, null, tt('alb', { n: K.length }), { quelle: c, mx: 120, my: 80, platz: p, marke: tt('alb' + p) })); } }
// ====================== Enthüllen ======================
let laeuft = 0;
function enthuellen(n) { const f = st(), s = S(); if (!f || !frei() || laeuft || !GEBAUT.includes(n) || f.got[n] != null || !fertig(n)) return false;
  if (fehlt(n)) { safe(() => ui.toast(tt(n === 1 ? 'platz' : 'rhaus'))); return false; }
  laeuft = 1; HID = n; f.got[n] = s.day; offen = null; if (n === 1) { preise(); anzahlungen(); } else s.rights = (s.rights || 0) + 1;   // Belohnung sofort und genau einmal, der Film ist nur Schmuck
  safe(() => G.save && G.save()); safe(() => ui.close());
  let z = null; if (n === 1) { const R = safe(reihen, []), I = HPLATZ.info(), r = R[0]; z = r ? (r.q ? [r.k * T, (r.a + r.n / 2) * T] : [(r.a + r.n / 2) * T, r.k * T]) : (b => b ? [(b.x + 1.5) * T, (b.y + 1.5) * T] : [21 * T, 15 * T])(I && SIM.bOf(I.sq)); } else { const b = rathaus(); z = [(b.x + 1.5) * T, (b.y + 1.5) * T]; }
  let auf = 0; const zeig = () => { if (auf) return; auf = 1; HID = 0; if (S() !== s) { laeuft = 0; return; } zeichenTakt(true); if (n === 3) safe(() => VIEW.ortsschild());
    safe(() => window.SND && (SND.jingle ? SND.jingle('fest') : SND.play('star'))); const F = ['#f08ab4', '#f0c23a', '#8ac8e8', '#ee7a2a', '#9ad65a']; for (let i = 0; i < 46; i++) safe(() => SIM.addP('spark', z[0] + (Math.random() - 0.5) * 70, z[1] + (Math.random() - 0.5) * 50, { z: 22 + Math.random() * 26, vx: (Math.random() - 0.5) * 36, vz: 8 + Math.random() * 22, life: 1.5, col: F[i % 5] }));
    if (n === 3) safe(() => K2.fireworks(z[0], z[1] - 20, 5200)); if (n === 1) safe(albumSeite); safe(() => ui.banner(tt('f' + n + 't', { p: RABATT * 100 }), '#ffe08a')); safe(() => G.save && G.save()); };
  const ende = () => { zeig(); laeuft = 0; }, ziel = Math.min(5, Math.max(safe(() => G.cine.get().z, 3) || 3, 3.4));
  const film = window.REGIE && REGIE.enabled && !REGIE.busy && window.G && G.cine;
  if (film) safe(() => REGIE.play([['camTo', z[0], z[1] - (n === 1 ? 8 : 26), ziel, 1.5], ['text', tt('f' + n + 'a'), 2.8], ['call', zeig], ['text', tt('f' + n + 'b'), 4], ['back', 1.2]], { live: 1 })); else safe(() => G.focus(z[0], z[1]));
  setTimeout(zeig, film ? 7000 : 60); setTimeout(ende, film ? 9000 : 400); return true; }
// ====================== Takt: 1× je Tageswechsel prüfen, Zeichen nachführen ======================
function tag() { const f = st(), s = S(); if (!f) return; for (const n of GEBAUT) { if (f.got[n] != null) continue; const ok = fertig(n); if (!ok || !frei() || f.br[n] != null) continue; f.br[n] = s.day; if (s.day <= f.seit + 1) continue;   // beim Update schon erfüllt: kein Brief, steht einfach bereit
    safe(() => { const p = s.people.find(q => q.main && q.first === 'Rosie'); G.post.add({ kind: 'info', who: p ? PEOPLE.name(p) : 'Rosie Crane', key: 'rosi', title: tt('br' + n + 't'), lines: [tt('br' + n + 'x')], mood: 'lachen' }); }); } }
let hook = 0; function takt() { if (!st()) return; if (!hook && window.G && G.on) { hook = 1; G.on('event', e => { if (!e) return; if (e.type === 'day') safe(tag); if (e.type === 'fest' || e.type === 'festEnd') safe(() => fairPruefen(e)); }); } tafel(); preise(); fairPruefen(); if (!laeuft) zeichenTakt(); }
setInterval(() => { try { takt(); } catch (e) { console.warn('FREIZIEL', e); } }, 1000);
window.FREIZIEL = { html, inst, enthuellen, merkeFair, pz, faktor: () => PF, punkte, fertig, gefeiert, get state() { return st(); }, test: { takt, tag, reihen, albumSeite, fotoBild, zeichenTakt, preise, get offen() { return offen; }, set offen(v) { offen = v; } } };
})();
