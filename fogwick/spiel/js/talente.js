/* Fogwick 1985 – Talente & Sport (Grundkonzept 46/46b, Konzept work61/Sport und Talente.md v3). Stand 22.12.2026.
   Eigenständiges Modul window.TALENT. Kennt das Spiel nur über einen Host (TALENT.attach(H)), läuft daher auch in Node.
   Daten: window.TALENTE (talente-katalog.js, vorher laden). Ohne Katalog bleibt das Modul still (kein Fehler).
   Speichert: S.tal (Stadt) + p.traum (Person) + p.ziel = 'traum'. Alte Spielstände ergänzen sich still (migrate).
   Prinzip „Einer zieht es durch“: Ohne Person mit Traum spielt ein Verein nur zum Spaß (Freundschaftsspiele, kein Aufstieg).
   Spieler baut nur die Bühne (Orte, Gelände-Stufen) + ein stiller Förder-Antrag ohne Frist. Kein Knopf, kein HUD-Wert.
   Grafik kommt später: zeichnen() / stadtleben() liefern nur Daten. Leistung: tag() ≈ 0,05–0,2 ms bei 1.300 Einwohnern (Node). */
(function (root) {
  'use strict';
  let KC = null;   // Katalog einmal merken (require kostet in Node je Aufruf µs)
  const KAT = () => KC || (KC = root.TALENTE || (typeof require === 'function' ? (() => { try { return require('./talente-katalog.js'); } catch (e) { return null; } })() : null));

  // ---------- Einstellungen (Probewerte, Balance aus der Node-Simulation 3 Spieljahre) ----------
  const CFG = {
    yearDays: 48, monthDays: 4, mon0: 2,             // wie sim.js: 1 Monat = 4 Tage, Start März 1985, Tag 0 = Montag
    scanJeTag: 35,                                   // Traum-Vergabe: so viele Bewohner werden je Tag angeschaut (rollierend)
    funke: 0.5,                                      // Chance je Tag, dass ein freier Traum-Platz vergeben wird
    xpBasis: 2.4,                                    // XP je Übungstag (Ort Stufe 1, ohne Hilfe)
    ueben: { schueler: 0.75, erwachsen: 0.6, rentner: 0.8 },
    zweifel: { abStress: 60, chance: 0.2, tage: 3, ruhe: 12 },
    globus: { abJahr: 1986, alleJahre: 2, monat: 5, dauer: 6, berufungAbStufe: 3 },   // Juni 1986, 1988 … (Auftrag 22.12.: ab 1986 alle 2 Jahre)
    winter: { abJahr: 1988, alleJahre: 2, monat: 1, dauer: 6, berufungAbStufe: 3, kapitel: 2 },   // Februar 1988, 1990 … (Eishockey ist Welle 2)
    spiele: 6, minSpiele: 2, stufenMax: 2,           // Liga-Stufen 0 Kreisliga, 1 Nebeltal-Liga, 2 Landesschild
    tierStaerke: [0.8, 1.05, 1.3], tierBraucht: [1, 2, 3],   // Gegner-Faktor und nötige Gelände-Stufe je Liga-Stufe
    zuschauerAnteil: 0.16, ersteReihe: 20, laeufer: 30, ankuendigung: 2,
    meldungenJeTagMax: 3,                            // Bremse: mehr landet still im Stapel (gebuendelt = true)
  };
  const L = (de, en) => ({ de, en });
  // ---------- Sportarten mit Mannschaft (Liga) ----------
  // ort: Gelände-Art (sport/eis mit Hauptsport) oder Gebäude-Typ. heim/aus: Wochentag 0 Mo … 6 So, std: Anstoß. gross: Heimspiel kann ein „Großer Tag“ sein.
  const TEAMS = {
    fussball: { ort: 'sport', hs: 'fussball', alter: [14, 38], wer: ['sport'], heim: 6, aus: 2, std: 15, dauer: 2, gross: 1, traum: 'kicker', tore: [1.4, 2.2] },
    football: { ort: 'sport', hs: 'football', alter: [14, 18], wer: ['sport'], heim: 4, aus: 1, std: 19, dauer: 3, gross: 1, traum: 'kicker', schule: 1, tore: [17, 7] },
    baseball: { ort: 'sport', hs: 'baseball', alter: [8, 14], wer: ['sport', 'arcade'], heim: 5, aus: 2, std: 14, dauer: 2, gross: 1, traum: 'kicker', tore: [4, 2.5] },
    eishockey: { ort: 'eis', alter: [14, 38], wer: ['sport'], heim: 5, aus: 3, std: 18, dauer: 2, gross: 1, traum: 'puck', tore: [3, 2] },
    kegeln: { ort: 'b:bowling', alter: [18, 75], wer: ['kegeln'], heim: 3, aus: 1, std: 20, dauer: 2, gross: 0, traum: 'kegler', gruppe: 'kegelrunde', pins: 1 },
  };
  // Landesschild-Gegner (erfunden, weit weg – kommen nie als Gäste)
  const LANDES = [
    { id: 'kingsbridge', name: 'Kingsbridge', team: 'Kingsbridge Lions', staerke: 1.0, farbe: 'koenigsblau', fahrtTage: 2 },
    { id: 'halloway', name: 'Port Halloway', team: 'Port Halloway Gulls', staerke: 1.05, farbe: 'seeblau', fahrtTage: 2 },
    { id: 'elkhorn', name: 'Elkhorn', team: 'Elkhorn Miners', staerke: 1.1, farbe: 'kohlgrau', fahrtTage: 3 },
  ];
  const STUFEN_LIGA = [L('Kreisliga', 'County League'), L('Nebeltal-Liga', 'Fog Valley League'), L('Landesschild', 'State Shield')];
  // Übungsorte je Traum (Spiel-Gebäudetypen aus sim.js BDEF + Flächen). f = Tempo, max = bis zu dieser Stufe reicht der Ort („braucht richtigen Ort“).
  const ORTE = {
    kicker: [{ fl: 'sport', f: 1 }, { b: 'sportsground', f: 1 }, { b: 'park', f: 0.5, max: 2 }, { b: 'spielplatz', f: 0.4, max: 1 }],
    musiker: [{ b: 'disco', f: 1 }, { b: 'jugendtreff', f: 1 }, { b: 'grange', f: 1 }, { b: 'musikpavillon', f: 1 }, { b: 'rollschuh', f: 0.6, max: 3 }, { b: 'park', f: 0.5, max: 2 }, { b: 'spielhalle', f: 0.4, max: 2 }],
    koch: [{ b: 'wirtshaus', f: 1 }, { b: 'diner', f: 1 }, { b: 'imbiss', f: 0.9 }, { b: 'cafe', f: 0.9 }, { b: 'baeckerei', f: 0.9 }, { b: 'pizzeria', f: 1 }, { b: 'eisdiele', f: 0.5, max: 2 }],
    puck: [{ fl: 'eis', f: 1, eis: 1 }, { b: 'park', f: 0.6, max: 2, frost: 1 }, { b: 'pond', f: 0.5, max: 2, frost: 1 }],
    maler: [{ b: 'park', f: 1 }, { b: 'library', f: 1 }, { b: 'cafe', f: 0.6, max: 3 }, { fl: 'markt', f: 0.7 }],
    autor: [{ b: 'library', f: 1 }, { b: 'cafe', f: 0.9 }, { b: 'rathaus', f: 0.4, max: 2 }],
    sterne: [{ b: 'sternwarte', f: 1 }, { b: 'park', f: 0.5, max: 2 }],
    tueftler: [{ b: 'schreinerei', f: 1 }, { b: 'werkstatt', f: 1 }, { b: 'landmaschinen', f: 1 }, { b: 'baumarkt', f: 0.6, max: 3 }],
    kegler: [{ b: 'bowling', f: 1 }, { b: 'wirtshaus', f: 0.5, max: 2 }],
    bmx: [{ b: 'bmx', f: 1 }, { b: 'skatepark', f: 1 }, { b: 'spielplatz', f: 0.5, max: 2 }, { b: 'park', f: 0.4, max: 2 }],
    gaertner: [{ fl: 'feld', f: 1 }, { b: 'feld', f: 1 }, { b: 'hof', f: 0.9 }, { fl: 'beet', f: 0.7 }, { b: 'schrebergarten', f: 1 }],
    taenzer: [{ b: 'rollschuh', f: 1 }, { b: 'disco', f: 0.9 }],
  };
  // Katalog-„Herz“ → Eigenschaften im Spiel (people.js traits/stats). Das Spiel kennt kein „ehrgeizig/stur/kreativ“.
  const HERZ = {
    ehrgeizig: p => (p.stats && p.stats.fleiss >= 7) || has(p, 'pflichtbewusst') || has(p, 'abenteuerlustig'),
    stur: p => has(p, 'eigenbroetler') || has(p, 'gewohnheitstier'),
    kreativ: p => (p.stats && p.stats.neugier >= 7) || has(p, 'vertraeumt') || has(p, 'romantisch'),
    nachtaktiv: p => has(p, 'nachtaktiv'), optimistisch: p => has(p, 'gelassen') || has(p, 'geniesser'),
    pessimistisch: p => has(p, 'reizbar'), 'abergläubisch': p => !!(p.stats && p.stats.aberglaube >= 7),
  };
  const RISIKO = p => has(p, 'abenteuerlustig') || (p.stats && p.stats.mut >= 7);
  function has(p, t) { return !!(p.traits && p.traits.includes(t)); }

  // ---------- Texte (DE / US-Englisch). {n} Vorname, {t} Team, {o} Gegner/Ort, {s} Stand, {x} Traum, {l} Liga, {b} fehlender Ort ----------
  const TX = {
    de: {
      ziel: 'Traum: {x}', funke: '{n} hat einen Traum: {x}.', stufe1: '{n} übt jetzt jeden Tag – {x}.', stufe2: 'Ganz Fogwick redet über {n}.', stufe3: '{n} ist im ganzen Tal bekannt.',
      stufe4: '{n} hat es geschafft: {x}.', legende: '{n} ist eine Legende von Fogwick und gibt weiter, was {e} kann.', fehltOrt: '{n} würde gern üben, aber in Fogwick fehlt dafür ein Ort ({b}).',
      fehltMehr: '{n} kommt nicht weiter: Für den nächsten Schritt braucht es einen richtigen Ort ({b}).', zweifel: '{n} zweifelt gerade. Ein Freund an der Seite hilft.', zurueck: '{n} übt wieder. {f} hat geholfen.', zurueck0: '{n} übt wieder.',
      antrag: '{n} fragt im Rathaus: Würde die Stadt den Traum fördern? ({g} G, keine Frist)', gefoerdert: 'Die Stadt fördert {n}. „Danke, wirklich!“', plakette: 'Hier übte {n}. Fogwick, {j}.',
      plakat: '{w} {u}: {t} gegen {o}', plakatT: '{w} {u}: {x} mit {n}', tag: 'Heute ist {n}s großer Tag: {x}.', tagEnde: '{x} mit {n} – die Stadt war dabei ({z} Zuschauer).',
      heimSieg: '{t} gewinnt {s} gegen {o}! Hup-Korso auf der Main Street.', heimRemis: '{t} und {o} trennen sich {s}. Applaus von {z} Zuschauern.', heimNieder: '{t} verliert {s} gegen {o}. Die Fans klatschen trotzdem.',
      spass: '{t} spielt zum Spaß gegen {o}: {s}. Niemand zieht es gerade durch – ein Verein ohne Zugpferd spielt nur zum Spaß.',
      abfahrt: '{t} fährt nach {o}. Am Bus wird gewunken.', ausSieg: '{t} gewinnt {s} in {o}!', ausRemis: '{s} in {o}.', ausNieder: '{s} in {o}.',
      rueckSieg: 'Die {t} sind zurück – Korso und Empfang am Rathaus.', rueckKnapp: 'Die {t} sind zurück. Die halbe Straße wartet am Bus.', rueckNieder: 'Die {t} sind zurück. Freunde warten mit einer Thermoskanne.',
      saison: 'Die Saison beginnt: {t} in der {l}.', saisonSpass: '{t} trainiert wieder – ohne Zugpferd nur Freundschaftsspiele.',
      meister: '{t} gewinnt die {l}!', aufstieg: '{t} steigt auf: nächste Saison {l}.', braucht: '{t} gewinnt die {l} – für den Aufstieg braucht das Gelände Stufe {v}.',
      landesschild: '{t} holt das Landesschild {j}! Ganz Fogwick feiert.', platz: '{t} beendet die {l} auf Platz {p}.', gegruendet: 'Neuer Verein: {t}. Est. {j}.',
      globus: 'Globus-Turnier {j}: Fahnen an den Häusern, Tippzettel in der Gazette, der Fernseher im Wirtshaus läuft.', winter: 'Globus-Winterspiele {j}: Fahnen, Kakao und der Fernseher im Wirtshaus.',
      berufung: '{n} fährt zum Globus-Turnier! Ganz Fogwick fiebert mit.', berufungW: '{n} fährt zu den Globus-Winterspielen! Ganz Fogwick fiebert mit.',
      pv: 'Public Viewing: {o} – die Ränge sind voll, obwohl woanders gespielt wird.' /* GRAMM: {o} ist ein freier Ortsname, Genus unbekannt → ohne Artikel */, globusEnde: 'Das Globus-Turnier ist vorbei: Die Auswahl kommt {r}.', empfang: 'Empfang am Rathaus: {n} ist zurück vom {x}.',
      r: ['bis in die Gruppenphase', 'bis ins Achtelfinale', 'bis ins Viertelfinale', 'bis ins Halbfinale', 'bis ins Finale', 'ganz nach oben – Globus-Sieger!'],
      wd: ['MONTAG', 'DIENSTAG', 'MITTWOCH', 'DONNERSTAG', 'FREITAG', 'SAMSTAG', 'SONNTAG'], uhr: '{h} UHR',
      warum: 'Niemand zieht es gerade durch. Ein Verein ohne Zugpferd spielt nur zum Spaß.', ersie: ['sie', 'er'],
    },
    en: {
      ziel: 'Dream: {x}', funke: '{n} has a dream: {x}.', stufe1: '{n} is practicing every day – {x}.', stufe2: 'All of Fogwick is talking about {n}.', stufe3: '{n} is known across the whole valley.',
      stufe4: '{n} made it: {x}.', legende: '{n} is a Fogwick legend now and passes on what {e} knows.', fehltOrt: '{n} would love to practice, but Fogwick has no place for it ({b}).',
      fehltMehr: '{n} is stuck: the next step needs a proper place ({b}).', zweifel: '{n} is having doubts. A friend close by helps.', zurueck: '{n} is practicing again. {f} helped.', zurueck0: '{n} is practicing again.',
      antrag: '{n} asks at the town hall: would the town support the dream? ({g} G, no deadline)', gefoerdert: 'The town is backing {n}. “Thank you, really!”', plakette: '{n} practiced here. Fogwick, {j}.',
      plakat: '{w} {u}: {t} vs {o}', plakatT: '{w} {u}: {x} with {n}', tag: 'Today is {n}’s big day: {x}.', tagEnde: '{x} with {n} – the whole town came ({z} people).',
      heimSieg: '{t} win {s} against {o}! Honking parade on Main Street.', heimRemis: '{t} and {o} tie {s}. {z} fans applaud.', heimNieder: '{t} lose {s} to {o}. The fans cheer anyway.',
      spass: '{t} play {o} just for fun: {s}. Nobody is seeing it through right now – a club without a driving force just plays for fun.',
      abfahrt: '{t} head off to {o}. People wave at the bus.', ausSieg: '{t} win {s} in {o}!', ausRemis: '{s} in {o}.', ausNieder: '{s} in {o}.',
      rueckSieg: 'The {t} are back – parade and a welcome at the town hall.', rueckKnapp: 'The {t} are back. Half the street is waiting at the bus.', rueckNieder: 'The {t} are back. Friends are waiting with a thermos.',
      saison: 'The season starts: {t} in the {l}.', saisonSpass: '{t} are training again – without a driving force, only friendlies.',
      meister: '{t} win the {l}!', aufstieg: '{t} move up: next season it’s the {l}.', braucht: '{t} win the {l} – moving up needs a tier {v} ground.',
      landesschild: '{t} win the State Shield {j}! All of Fogwick celebrates.', platz: '{t} finish the {l} in place {p}.', gegruendet: 'New club: {t}. Est. {j}.',
      globus: 'Globe Tournament {j}: flags on the houses, betting slips in the Gazette, the TV is on at the inn.', winter: 'Globe Winter Games {j}: flags, cocoa and the TV at the inn.',
      berufung: '{n} is off to the Globe Tournament! All of Fogwick is rooting for them.', berufungW: '{n} is off to the Globe Winter Games! All of Fogwick is rooting for them.',
      pv: 'Public viewing at {o}: the stands are packed, even though the game is somewhere else.', globusEnde: 'The Globe Tournament is over: the national team made it {r}.', empfang: 'Welcome at the town hall: {n} is back from the {x}.',
      r: ['through the group stage', 'to the round of 16', 'to the quarterfinals', 'to the semifinals', 'to the final', 'all the way – Globe champions!'],
      wd: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'], uhr: '{h}',
      warum: 'Nobody is seeing it through right now. A club without a driving force just plays for fun.', ersie: ['she', 'he'],
    },
  };
  const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => o && o[k] != null ? o[k] : '');
  const both = (k, o) => ({ de: fmt(TX.de[k], loc(o, 'de')), en: fmt(TX.en[k], loc(o, 'en')) });
  const loc = (o, l) => { const r = {}; for (const k in o || {}) r[k] = o[k] && typeof o[k] === 'object' && o[k].de != null ? o[k][l] : o[k]; return r; };
  const uhrTxt = (h, l) => l === 'en' ? ((h % 12) || 12) + ((h < 12) ? ' AM' : ' PM') : fmt(TX.de.uhr, { h });
  /* LW3-6-TEXT Anfang: Traum-Ersatzwege (Plan V5) – {n} Vorname, {x} Traum, {w} Ersatz-Ort, {j} Beruf */
  Object.assign(TX.de, { ersatz: 'Kein Platz für den Traum „{x}“? {n} übt eben {w}.', beruf: '{n} macht aus dem Traum einen Beruf: {j}.', hobby: '{n} behält den Traum als Hobby – für die schönen Stunden nach Feierabend.', wieder: '{n} hat endlich einen richtigen Ort zum Üben – der Traum lebt wieder auf.' });
  Object.assign(TX.en, { ersatz: 'No place for the “{x}” dream yet? {n} practices {w} anyway.', beruf: '{n} is turning the dream into a job: {j}.', hobby: '{n} is keeping the dream as a hobby – for the good hours after work.', wieder: '{n} finally has a proper place to practice – the dream is alive again.' });
  const ERSATZ_W = { kicker: L('auf der Wiese hinterm Haus', 'on the field behind the house'), puck: L('auf dem zugefrorenen Gartenteich', 'on the frozen garden pond'), bmx: L('auf dem Feldweg', 'on the dirt track'),
    taenzer: L('in der Einfahrt', 'in the driveway'), kegler: L('mit Blechdosen im Hof', 'with tin cans in the yard'), musiker: L('in der Garage', 'in the garage'), koch: L('in der eigenen Küche', 'in their own kitchen'),
    maler: L('am Küchentisch', 'at the kitchen table'), autor: L('am Küchentisch', 'at the kitchen table'), sterne: L('nachts auf dem Dach', 'up on the roof at night'), tueftler: L('im Schuppen', 'in the shed'), gaertner: L('im Vorgarten', 'in the front yard') };
  const BERUF = { kicker: [['schule'], L('Sport unterrichten', 'teaching PE')], puck: [['schule'], L('Sport unterrichten', 'teaching PE')], bmx: [['schule'], L('Sport unterrichten', 'teaching PE')], taenzer: [['schule', 'disco'], L('Tanzstunden geben', 'teaching dance')],
    kegler: [['bowling', 'wirtshaus'], L('die Kegelbahn betreuen', 'looking after the lanes')], musiker: [['schule', 'disco'], L('Musik unterrichten', 'teaching music')], koch: [['wirtshaus', 'imbiss', 'cafe'], L('für Gäste kochen', 'cooking for guests')],
    maler: [['schreinerei', 'baumarkt'], L('Schilder malen', 'painting signs')], autor: [['schule'], L('Deutsch unterrichten', 'teaching English')], sterne: [['sternwarte', 'schule'], L('Naturkunde unterrichten', 'teaching science')],
    tueftler: [['werkstatt', 'schreinerei', 'landmaschinen'], L('Maschinen reparieren', 'fixing machines')], gaertner: [['hof', 'muehle'], L('Gärtnern auf dem Hof', 'gardening on the farm')] };
  /* LW3-6-TEXT Ende */

  // ---------- Host ----------
  let H = null, IDX = null, ON = false, MELD = 0, MELD_D = -1, ORTCACHE = null;
  const day = () => H.day();
  const R = () => H.rng();
  const T = () => { const s = H.S(); if (!s.tal || typeof s.tal !== 'object') s.tal = neuT(); return s.tal; };
  const neuT = () => ({ v: 1, tr: [], leg: [], teams: {}, plan: [], woche: {}, antr: [], glob: { hist: [], akt: null }, plak: [], scan: 0, last: -1, uhr: -1, n: {}, idn: 1, fehlt: {} });
  const byId = id => (IDX ? IDX.get(id) : H.byId(id)) || null;
  const absMon = d => Math.floor(d / CFG.monthDays) + CFG.mon0;
  const jahr = d => H.year ? H.year(d) : 1985 + Math.floor(absMon(d) / 12);
  const monat = d => absMon(d) % 12;
  const saisonVon = d => { const m = monat(d); return m >= 2 && m <= 4 ? 0 : m >= 5 && m <= 7 ? 1 : m >= 8 && m <= 10 ? 2 : 3; };
  const wtag = d => H.wd ? H.wd(d) : d % 7;
  const kap = () => (H.kapitel ? H.kapitel() : 1) || 1;
  const frost = d => H.frost ? !!H.frost(d) : saisonVon(d) === 3;
  const cnt = k => { const n = T().n; n[k] = (n[k] || 0) + 1; };
  const nm = p => p.first || p.name || ('#' + p.id);
  const trDef = id => KAT().TRAEUME.find(t => t.id === id);
  const TRN_US = { kicker: { 'fussball': 'Soccer Player', 'football': 'Football Player', 'baseball': 'Baseball Player' } };
  const TRN_DE = { kicker: { 'fussball': 'Fußballer', 'football': 'Footballer', 'baseball': 'Baseballer' } };
  function trName(p) { const t = trDef(p.traum.id); if (!t) return L('', ''); const g = p.traum.g; if (g && TRN_DE[t.id] && TRN_DE[t.id][g]) return L(TRN_DE[t.id][g], TRN_US[t.id][g]); return t.name; }

  function ev(k, o, extra) {   // eine Meldung (type 'talent'); mehr als meldungenJeTagMax je Tag → still (gebuendelt)
    const d = day(); if (MELD_D !== d) { MELD_D = d; MELD = 0; } cnt('ev_' + k);
    const e = Object.assign({ type: 'talent', k, day: d }, both(k, o), extra || {});
    if (!e.still) { MELD++; if (MELD > CFG.meldungenJeTagMax) { e.still = true; cnt('gebremst'); } } e.still = !!e.still;
    if (H.emit) try { H.emit(e); } catch (er) { /* egal */ }
    return e;
  }

  // ---------- Orte (aus dem Spielstand, 1× je Tag) ----------
  function orteBauen() {
    const s = H.S(), out = { b: new Map(), fl: [] };
    const list = H.orte ? H.orte() : null;
    if (list) { for (const o of list) add(o); }
    else {
      for (const b of s.b || []) { if (b.closed || b.c) continue; add({ id: 'b' + b.id, b: b.t, lv: b.lv || 1, x: b.x, y: b.y }); }
      const fl = s.fl && s.fl.list; if (fl) for (const k in fl) { const f = fl[k]; add({ id: 'f' + k, fl: f.typ, lv: f.lv || 1, n: f.n || 0, hs: f.hs || 'fussball', x: f.mp ? f.mp[0] : f.cx, y: f.mp ? f.mp[1] : f.cy }); }
    }
    function add(o) {
      if (o.b === 'sportsground') o = Object.assign({}, o, { fl: 'sport', n: Math.max(9, o.n || 9), hs: o.hs || 'fussball', alt: 1 });   // altes 3×3-Gebäude = Fläche mit 9 Feldern
      if (o.fl) out.fl.push(o); if (o.b) { const a = out.b.get(o.b); if (!a || (o.lv || 1) > a.lv) out.b.set(o.b, o); }
    }
    return out;
  }
  const orte = () => ORTCACHE || (ORTCACHE = orteBauen());
  // Bester Ort für Traum tid heute: { o, f, max } oder null
  function ortFuer(tid, d) {
    const O = orte(); let best = null;
    for (const r of ORTE[tid] || []) {
      if (r.frost && !frost(d)) continue;
      let o = null;
      if (r.b) o = O.b.get(r.b) || null;
      else for (const f of O.fl) if (f.fl === r.fl && (!o || f.lv > o.lv)) { if (r.eis && !hatEis(f.lv, saisonVon(d), frost(d))) continue; o = f; }
      if (!o) continue;
      const f = r.f * (1 + KAT().REGELN.xp.jeOrtStufe * ((o.lv || 1) - 1)), max = r.max == null ? 5 : r.max;
      if (!best || max > best.max || (max === best.max && f > best.f)) best = { o, f, max };
    }
    return best;
  }
  const hatEis = (lv, se, fr) => KAT().hatEis(lv, se, fr);
  function fehltName(tid) { const r = (ORTE[tid] || []).find(x => x.max == null); return r ? (r.fl ? 'fl:' + r.fl : r.b) : ''; }

  // ---------- Traum-Vergabe ----------
  function welleOk(t) { const k = kap(); if (t.welle === 2 && k < 2) return false; if (t.welle === 3 && k < 3) return false; if (t.braucht && t.braucht.kapitel && k < t.braucht.kapitel) return false; return true; }
  function passt(p, t) {
    if (!p || p.traum || p.age < t.alter[0] || p.age > t.alter[1] || p.st === 'away') return 0;
    let s = 0; const ii = p.interests || []; for (const i of t.wer) if (ii.includes(i)) s += 2; if (!s) return 0;
    if (H.isMain && H.isMain(p)) return 0;
    for (const h of t.herz || []) if (HERZ[h] && HERZ[h](p)) { s += 2; break; }
    if ((t.achse || []).includes('risikofreudig') && RISIKO(p)) s += 1;
    if (p.stats && p.stats.fleiss >= 7) s += 1;   // „zielstrebig“
    const el = p.fam && p.fam.el; if (el) for (const e of el) { const L0 = T().leg.find(x => x.pid === e && x.tr === t.id) || (T().tr.includes(e) && (o => o && o.traum && o.traum.id === t.id && o.traum.st >= 3)(byId(e)) ? 1 : 0); if (L0) { s *= KAT().REGELN.erbe.kindChance; break; } }   // Kinder erben den Traum 3× so oft
    return s;
  }
  function bandFreunde(p, n) { let k = 0; const rel = p.rel || {}; for (const id in rel) { if (rel[id] < 25) continue; const o = byId(+id); if (o && (o.interests || []).includes('musik')) { if (++k >= n) return true; } } return false; }
  const aktive = () => T().tr.filter(id => { const p = byId(id); return p && p.traum && p.traum.st < 4; });
  function zielZahl(pop) { const R0 = KAT().REGELN; return Math.min(R0.aktivMax(pop), Math.max(1, Math.round(pop * R0.anteil))); }
  function vergeben(d) {
    const ppl = H.people(), N = ppl.length; if (!N) return;
    const akt = aktive(); if (akt.length >= zielZahl(N)) return;
    if (R() > CFG.funke) return;
    const jeTraum = {}; for (const id of T().tr) { const p = byId(id); if (p && p.traum && p.traum.st < 5) jeTraum[p.traum.id] = (jeTraum[p.traum.id] || 0) + 1; }
    const TR = KAT().TRAEUME.filter(t => welleOk(t) && (jeTraum[t.id] || 0) < KAT().REGELN.jeTraumMax);
    if (!TR.length) return;
    let best = null, bs = 0, bt = null; const n = Math.min(N, CFG.scanJeTag); let i = T().scan % N;
    for (let k = 0; k < n; k++, i = (i + 1) % N) {
      const p = ppl[i]; if (p.traum || p.ziel === 'traum' || p.pacht || (p.lw && p.lw.aj && p.lw.aj.k < 3)) continue;   /* 32-JOB2: Pächter und Leute im Lehrweg bekommen keinen neuen Traum (der warf sie aus dem Pacht-/Kauf-Weg) */
      for (const t of TR) { let s = passt(p, t); if (!s) continue; s += R() * 1.5 - (jeTraum[t.id] ? 1.5 : 0) + (t.welle === 1 ? 0.5 : 0); if (s > bs) { bs = s; best = p; bt = t; } }
    }
    T().scan = i;
    if (best && bs >= 4 && (bt.id !== 'musiker' || bandFreunde(best, 2) || R() < 0.3)) start(best, bt, d);   // Band braucht meist 2 Musik-Freunde
  }
  function start(p, t, d) {
    p.traum = { id: t.id, xp: 0, st: 0, d0: d, f: 0, alt: p.ziel || null };
    if (t.id === 'kicker') p.traum.g = hauptsportFuer(p) || 'fussball';
    p.ziel = 'traum'; p.zielOk = 0; T().tr.push(p.id); cnt('funke');
    ev('funke', { n: nm(p), x: trName(p) }, { pid: p.id, tr: t.id });
  }
  function hauptsportFuer(p) { const fl = orte().fl.filter(f => f.fl === 'sport'); if (!fl.length) return 'fussball'; if (p.age <= 14 && fl.some(f => f.hs === 'baseball')) return 'baseball'; if (p.age >= 14 && p.age <= 18 && fl.some(f => f.hs === 'football')) return 'football'; return fl.some(f => f.hs === 'fussball') ? 'fussball' : fl[0].hs; }

  // ---------- Üben & Aufstieg der Person ----------
  function hilfen(p, d) {
    const X = KAT().REGELN.xp; let h = 0;
    if (T().leg.some(l => l.tr === p.traum.id && l.pid !== p.id && !l.weg)) h += X.mentor;
    if (p.traum.el) h += X.familieSchautZu;   // Eltern in der Stadt (alle 8 Tage geprüft, freundSuchen)
    if (p.traum.fr && byId(p.traum.fr)) h += X.freundUebtMit;
    if (p.traum.f) h += X.foerderung * Math.min(2, p.traum.f);
    return h;
  }
  function freundSuchen(p) {   // alle 8 Tage: ein Freund mit gleichem Interesse übt mit (FAM.friends, sonst p.rel)
    const t = trDef(p.traum.id); let best = 0, bv = 0;
    const F = root.FAM && p.fam && root.FAM.friends ? (() => { try { return root.FAM.friends(p).fr.map(x => [x.id, x.s || 50]); } catch (e) { return null; } })() : null;
    const list = F || Object.keys(p.rel || {}).map(k => [+k, p.rel[k]]).filter(x => x[1] >= 25);
    for (const [id, v] of list) { const o = byId(id); if (o && t.wer.some(w => (o.interests || []).includes(w)) && v > bv) { bv = v; best = id; } }
    p.traum.fr = best || 0; p.traum.frD = day(); const el = p.fam && p.fam.el; p.traum.el = el && el.some(e => byId(e)) ? 1 : 0;
  }
  /* 32-LEBFIX: „es fehlt ein Ort“ als Meldung höchstens 1× je Spieljahr und Person (vorher alle 20 Tage); T().fehltN = { pid: { o|m: Tag } } */
  function fehltNeu(p, k, d) { const N = T().fehltN || (T().fehltN = {}), e = N[p.id] || (N[p.id] = {}), j = ((root.G && root.G.MONTH_DAYS) || 4) * 12; if (e[k] != null && d - e[k] < j) return false; e[k] = d; return true; }
  /* LW3-6: Traum-Ersatzweg (Plan V5, Fehler 5 „Traum-Schleife“) – Ort fehlt → einmal melden → Ersatz üben (höchstens Stufe 1) → nach 2–3 Jahren Beruf über die Bildung oder Hobby; neuer Ort → Traum lebt wieder */
  const HW = k => { try { return root.WP && root.WP.h ? root.WP.h(k) : null; } catch (e) { return null; } };
  function ersatz(p, d, tr, t, cap) {
    if (tr.ers) return; if (tr.e0 == null) tr.e0 = d;
    if (!cap && tr.xp < KAT().STUFEN[2].xp - 0.01) { const role = p.role || (p.age < 18 ? 'schueler' : 'erwachsen');
      if (R() <= (CFG.ueben[role] || 0.6) * 0.5) { tr.xp = Math.min(KAT().STUFEN[2].xp - 0.01, tr.xp + CFG.xpBasis * 0.5); tr.uebt = d; tr.wiese = 1;
        if (!tr.ew) { tr.ew = d; cnt('ersatz'); const w = ERSATZ_W[tr.id] || L('daheim', 'at home'); ev('ersatz', { n: nm(p), w, x: trName(p) }, { pid: p.id }); }
        const ns = KAT().stufeVon(tr.xp); if (ns > tr.st) { tr.st = ns; cnt("stufe" + ns); } } }   /* still: kein Förder-Antrag für den Ersatz */
    const ET = HW('tal_ersatzTage') || [96, 144], wart = ET[0] + Math.floor(((p.id * 2654435761) >>> 0) % 1000 / 1000 * (ET[1] - ET[0]));
    if (d - tr.e0 < wart) return;
    const Bf = BERUF[tr.id], s0 = H.S(), typ = Bf && (Bf[0].find(x => s0.b.some(b => b.t === x && !b.closed)) || Bf[0].find(x => root.SIM && root.SIM.BDEF && root.SIM.BDEF[x]));
    const st = k => (p.stats && p.stats[k] != null ? p.stats[k] : 5), jung = (p.age || 0) <= (HW('tal_berufAlter') || 45) && (p.age || 0) >= 16 && p.role !== 'rentner';
    if (typ && jung && (st('fleiss') >= 6 || (p.edu || 0) >= 2 || (p.brief && p.brief.s)) && !p.pacht) { tr.ers = 'b'; tr.bf = Bf[0]; tr.ed = d; p.jobT = typ; if (p.ziel === 'traum') { p.ziel = 'karriere'; p.zielOk = 0; } cnt('trBeruf'); ev('beruf', { n: nm(p), j: Bf[1] }, { pid: p.id }); }
    else { tr.ers = 'h'; tr.ed = d; if (p.ziel === 'traum') { p.ziel = tr.alt && tr.alt !== 'traum' ? tr.alt : 'ruhe'; p.zielOk = 0; } cnt('trHobby'); ev('hobby', { n: nm(p) }, { pid: p.id, still: true }); }
    delete T().fehlt[p.id]; }
  function wieder(p, d, tr) { if (tr.ers !== 'h') { if (!tr.ers) delete tr.e0; return; } delete tr.ers; delete tr.e0; delete tr.ew; if (!p.pacht && !p.zielOk && p.role !== 'rentner') p.ziel = 'traum'; cnt('trWieder'); ev('wieder', { n: nm(p) }, { pid: p.id }); }
  function personTag(p, d) {
    const tr = p.traum, t = trDef(tr.id); if (!t || tr.st >= 5) return;
    if (tr.z) { if (d < tr.z) return; tr.z = 0; const f = tr.fr && byId(tr.fr); ev(f ? 'zurueck' : 'zurueck0', { n: nm(p), f: f ? nm(f) : '' }, { pid: p.id }); }
    if (p.st === 'away' && !tr.glob) return;
    if ((p.stress || 0) >= CFG.zweifel.abStress && R() < CFG.zweifel.chance && d - (tr.zd || -99) > CFG.zweifel.ruhe) { tr.z = d + CFG.zweifel.tage; tr.zd = d; cnt('zweifel'); ev('zweifel', { n: nm(p) }, { pid: p.id }); return; }   // Pause, nie Rückschritt
    if (!tr.frD || d - tr.frD >= 8) freundSuchen(p);
    const o = ortFuer(tr.id, d);
    if (!o) { if (!tr.ers && d - (T().fehlt[p.id] || -99) >= 20) { T().fehlt[p.id] = d; if (fehltNeu(p, 'o', d)) { cnt('fehltOrtN'); ev('fehltOrt', { n: nm(p), b: fehltName(tr.id) }, { pid: p.id, braucht: fehltName(tr.id) }); } } ersatz(p, d, tr, t, false); return; }   /* LW3-6: Ersatzweg statt Dauerschleife */
    if (tr.e0 != null && !(tr.xp >= (o.max < 5 ? KAT().STUFEN[Math.min(5, o.max + 1)].xp - 0.01 : Infinity))) wieder(p, d, tr);   /* LW3-6: Ort da → Hobby wird wieder Traum */   /* 32-LEBFIX: Wunsch bleibt aktiv, Meldung höchstens 1× je Spieljahr */
    const role = p.role || (p.age < 18 ? 'schueler' : p.age >= 63 ? 'rentner' : 'erwachsen');
    if (R() > (CFG.ueben[role] || 0.6)) return;
    let g = CFG.xpBasis * o.f * (1 + hilfen(p, d));
    if ((p.stress || 0) >= KAT().REGELN.xp.stressAb) g *= KAT().REGELN.xp.stressFaktor;
    const ST = KAT().STUFEN, cap = o.max < 5 ? ST[Math.min(5, o.max + 1)].xp - 0.01 : Infinity;   // Ort reicht nur bis Stufe max
    if (tr.xp >= cap) { if (!tr.ers && d - (T().fehlt[p.id] || -99) >= 20) { T().fehlt[p.id] = d; if (fehltNeu(p, 'm', d)) ev('fehltMehr', { n: nm(p), b: fehltName(tr.id) }, { pid: p.id, braucht: fehltName(tr.id) }); } ersatz(p, d, tr, t, true); return; }   /* LW3-6: Ersatzweg */
    if (tr.st === 3 && !tr.tag && tr.xp + g >= ST[4].xp) g = Math.max(0, ST[4].xp - 0.01 - tr.xp);   // Stufe 4 kommt nur über den großen Tag
    tr.xp = Math.min(cap, tr.xp + g); tr.uebt = d; tr.ort = o.o.id;
    const ns = KAT().stufeVon(tr.xp);
    if (ns > tr.st) stufeHoch(p, ns, d);
  }
  function stufeHoch(p, ns, d) {
    const tr = p.traum; tr.st = ns; cnt('stufe' + ns);
    if (ns === 1) { ev('stufe1', { n: nm(p), x: trName(p) }, { pid: p.id }); antrag(p, 0); }
    else if (ns === 2) { ev('stufe2', { n: nm(p) }, { pid: p.id }); antrag(p, 1); }
    else if (ns === 3) { ev('stufe3', { n: nm(p) }, { pid: p.id }); antrag(p, 2); grosserTagPlanen(p, d); }
    else if (ns === 4) ev('stufe4', { n: nm(p), x: gipfel(p) }, { pid: p.id });
    else if (ns === 5) { p.zielOk = 1; T().leg.push({ pid: p.id, tr: tr.id, j: jahr(d) }); T().plak.push({ pid: p.id, n: nm(p) + ' ' + (p.last || ''), tr: tr.id, j: jahr(d), ort: tr.ort || '' });
      ev('legende', { n: nm(p), e: { de: TX.de.ersie[p.sex === 'm' ? 1 : 0], en: TX.en.ersie[p.sex === 'm' ? 1 : 0] } }, { pid: p.id }); if (H.mem) try { H.mem(p, 'ziel'); } catch (e) { /* egal */ } }
  }
  const gipfel = p => { const t = trDef(p.traum.id); return t ? t.gipfel : L('', ''); };
  // Förder-Antrag: still im Postfach, ohne Frist, höchstens 1 offen
  function antrag(p, i) {
    const A = T().antr; if (A.length || (p.traum.f || 0) > i) return;
    const k = KAT().REGELN.foerderung.kosten[i], a = { id: T().idn++, pid: p.id, tr: p.traum.id, g: k, d: day() };
    A.push(a); cnt('antrag'); const e = ev('antrag', { n: nm(p), g: k }, { pid: p.id, antrag: a.id, still: true });
    if (H.antrag) try { H.antrag(a, e); } catch (er) { /* egal */ }
  }

  // ---------- Plan: Heimspiele, Auswärtsspiele, Große Tage (max. 1 Großer Tag je Woche) ----------
  const woche = d => Math.floor(d / 7);
  function slotFrei(d) { return !T().woche[woche(d)] && !(H.festAm && H.festAm(d)); }
  function planAdd(e) { e.id = T().idn++; T().plan.push(e); if (e.gross) T().woche[woche(e.d)] = e.id; return e; }
  function grosserTagPlanen(p, d) {
    const t = trDef(p.traum.id); if (!t || p.traum.tagPlan) return;
    // Sport-Traum mit Mannschaft: der große Tag ist das nächste Heimspiel (Plakat nennt die Person)
    const sp = Object.keys(TEAMS).find(k => TEAMS[k].traum === t.id && (t.id !== 'kicker' || k === (p.traum.g || 'fussball')));
    if (sp) { const e = T().plan.find(x => x.art === 'spiel' && x.team === sp && x.heim && !x.fertig && !x.lauf && !x.pid && x.d >= d + CFG.ankuendigung && (x.gross || slotFrei(x.d)));
      if (e) { e.pid = p.id; if (!e.gross) { e.gross = 1; T().woche[woche(e.d)] = e.id; } p.traum.tagPlan = e.d; return; } }
    const hp = KAT().HOEHEPUNKTE[t.hoehe] || {}; const std = hp.nachts ? 21 : hp.abends ? 19 : 15;
    for (let k = CFG.ankuendigung + 1; k < 40; k++) { const dd = d + k; if (wtag(dd) !== 6 && wtag(dd) !== 5) continue; if (!slotFrei(dd)) continue;
      if (hp.saison != null && saisonVon(dd) !== hp.saison) continue;
      planAdd({ art: 'tag', d: dd, std, dauer: hp.dauerStd || 2, pid: p.id, tr: t.id, hoehe: t.hoehe, gross: 1, ort: p.traum.ort || null }); p.traum.tagPlan = dd; return; }
  }

  // ---------- Mannschaften ----------
  function teamOrt(sp) {
    const D = TEAMS[sp], O = orte(); let best = null;
    if (D.ort.startsWith('b:')) { const o = O.b.get(D.ort.slice(2)); return o ? Object.assign({ art: 'b' }, o) : null; }
    for (const f of O.fl) { if (f.fl !== D.ort) continue; if (D.ort === 'sport' && (f.hs || 'fussball') !== D.hs) continue; if (!best || f.lv > best.lv || (f.lv === best.lv && (f.n || 0) > (best.n || 0))) best = f; }
    if (best && D.ort === 'eis' && best.lv < 2) return null;   // Liga ab Eisplatz (Stufe 2)
    if (best && sp === 'football' && kap() < 2) return null;   // Football und Baseball sind Priorität C
    if (best && sp === 'baseball' && kap() < 3) return null;
    return best;
  }
  const spielerZahl = (sp, o) => { const S0 = KAT().SPORTARTEN.find(s => s.id === sp) || { spieler: 4 }; return o && S0.spielerGross && o.lv >= 3 && (o.n || 0) >= 40 ? S0.spielerGross : S0.spieler; };
  const teamName = sp => { const S0 = KAT().SPORTARTEN.find(s => s.id === sp); return S0 ? S0.team : L(sp, sp); };
  function imTeam() { const s = new Set(); for (const k in T().teams) for (const id of T().teams[k].sp) s.add(id); return s; }
  function kaderFuellen(sp, tm, o) {   // füllt höchstens 1 Lücke-Runde je Tag; scannt rollierend 220 Bewohner
    const D = TEAMS[sp], need = spielerZahl(sp, o) + 2, ppl = H.people(), N = ppl.length; if (!N) return;
    tm.sp = tm.sp.filter(id => { const p = byId(id); return p && p.age >= D.alter[0] && p.age <= D.alter[1]; });
    const zug = zugpferd(sp); if (zug && !tm.sp.includes(zug.id)) tm.sp.unshift(zug.id);
    if (tm.sp.length >= need) return;
    const busy = imTeam(); let i = tm.scan % N; const n = Math.min(N, 220), cand = [];
    for (let k = 0; k < n; k++, i = (i + 1) % N) { const p = ppl[i]; if (busy.has(p.id) || p.age < D.alter[0] || p.age > D.alter[1] || (H.isMain && H.isMain(p))) continue;
      if (D.schule && p.role && p.role !== 'schueler') continue;
      const w = D.wer.some(x => (p.interests || []).includes(x)) ? 2 : 0, g = D.gruppe && (p.group === D.gruppe || p.group2 === D.gruppe) ? 2 : 0; if (!w && !g) continue;
      cand.push([p, w + g + ((p.stats && p.stats.mut) || 5) / 10 + R()]); }
    tm.scan = i; cand.sort((a, b) => b[1] - a[1]);
    for (const [p] of cand) { if (tm.sp.length >= need) break; tm.sp.push(p.id); }
  }
  function zugpferd(sp) {   // die Person, die es durchzieht: Traum passt zur Sportart, Stufe ≥ 1 (übt schon), höchste XP
    const D = TEAMS[sp]; let best = null;
    for (const id of T().tr) { const p = byId(id); if (!p || !p.traum || p.traum.id !== D.traum || p.traum.st < 1) continue; if (D.traum === 'kicker' && (p.traum.g || 'fussball') !== sp) continue; if (!best || p.traum.xp > best.traum.xp) best = p; }
    return best;
  }
  function teamTag(d) {
    const keys = Object.keys(TEAMS), sp = keys[d % keys.length];   // je Tag kümmert sich das Modul um 1 Kader (Leistung)
    for (const k of keys) {
      const o = teamOrt(k); let tm = T().teams[k];
      if (!o) { if (tm) tm.ort = null; continue; }
      if (!tm) { tm = T().teams[k] = { sp: [], tier: 0, sai: null, tit: [], bil: [0, 0, 0], est: jahr(d), scan: (d * 37) % 1000, zug: 0, ort: o.id, pause: d + 2 }; cnt('verein'); ev('gegruendet', { t: teamName(k), j: tm.est }, { sport: k }); }
      tm.ort = o.id; tm.lv = o.lv;
      if (k === sp) kaderFuellen(k, tm, o);   // je Tag genau 1 Kader (Leistung); Lücken füllen sich in wenigen Tagen
      const z = zugpferd(k); tm.zug = z ? z.id : 0;
      if (H.gruppeZug && TEAMS[k].gruppe) try { H.gruppeZug(TEAMS[k].gruppe, tm.zug); } catch (e) { /* egal */ }
      saisonPflegen(k, tm, o, d);
    }
  }
  function inSaison(sp, o, d) {
    const S0 = KAT().SPORTARTEN.find(s => s.id === sp); if (!S0) return false; const se = saisonVon(d);
    if (sp === 'eishockey') return hatEis(o.lv, se, frost(d)) && (o.lv >= 3 || se === 3);
    return S0.saison.includes(se);
  }
  function gegnerListe(tier) { return tier >= 2 ? LANDES : KAT().ORTE; }
  function saisonPflegen(sp, tm, o, d) {
    const D = TEAMS[sp];
    if (tm.sai) { if (tm.sai.offen <= 0 && !T().plan.some(e => e.team === sp && !e.fertig)) saisonEnde(sp, tm, d); return; }
    if (d < (tm.pause || 0) || !inSaison(sp, o, d) || tm.sp.length < spielerZahl(sp, o)) return;
    // Spiel-Tage im Fenster suchen (heim/aus abwechselnd) – höchstens 6, nur solange die Saison läuft
    const liga = !!tm.zug, gl = gegnerListe(tm.tier), slots = [];
    let heim = true;
    for (let k = 2; k < 40 && slots.length < (liga ? CFG.spiele : 3); k++) { const dd = d + k; if (!inSaison(sp, o, dd)) break;
      const want = liga ? (heim ? D.heim : D.aus) : D.heim; if (wtag(dd) !== want) continue;
      if (T().plan.some(e => e.d === dd && e.team && e.team !== sp && (e.heim || !heim))) continue;   // gleicher Tag: nie zwei Spiele mit Stadt-Bezug
      slots.push([dd, liga ? heim : true]); if (liga) heim = !heim; }
    if (slots.length < CFG.minSpiele) { tm.pause = d + 7; return; }
    const sai = tm.sai = { start: d, tier: tm.tier, liga: liga ? 1 : 0, tab: {}, offen: slots.length, n: 0 };
    sai.tab.wir = [0, 0, 0]; for (const g of gl) sai.tab[g.id] = [0, 0, 0];   // Punkte, Tore, Gegentore
    slots.forEach(([dd, h], i) => {
      const g = gl[i % gl.length];
      const gross = h && D.gross && slotFrei(dd);
      planAdd({ art: 'spiel', team: sp, d: dd, std: D.std, dauer: D.dauer, heim: h ? 1 : 0, geg: g.id, gross: gross ? 1 : 0, liga: sai.liga, tier: tm.tier, ort: h ? tm.ort : null, fahrt: h ? 0 : (g.fahrtTage || 1) });
    });
    cnt('saison'); ev(liga ? 'saison' : 'saisonSpass', { t: teamName(sp), l: STUFEN_LIGA[tm.tier] }, { sport: sp, still: true });
  }
  function saisonEnde(sp, tm, d) {
    const sai = tm.sai; tm.sai = null; tm.pause = d + 4; if (!sai.liga) return;
    // übrige Gegner spielen untereinander (gleich viele Spiele, reine Zahl)
    const gl = gegnerListe(sai.tier);
    for (const g of gl) { const r = sai.tab[g.id]; for (let k = 0; k < Math.round(sai.n * 2 / 3); k++) { const x = R() * (g.staerke || 1) * 1.2; r[0] += x > 0.75 ? 3 : x > 0.45 ? 1 : 0; } }
    const rows = Object.keys(sai.tab).map(k => [k, sai.tab[k]]).sort((a, b) => b[1][0] - a[1][0] || (b[1][1] - b[1][2]) - (a[1][1] - a[1][2]) || (a[0] === 'wir' ? -1 : 1));
    const platz = rows.findIndex(r => r[0] === 'wir') + 1; tm.letzt = { j: jahr(d), tier: sai.tier, platz };
    const t = teamName(sp), l = STUFEN_LIGA[sai.tier];
    if (platz !== 1) { ev('platz', { t, l, p: platz }, { sport: sp, still: true }); return; }
    cnt('meister');
    if (sai.tier >= CFG.stufenMax) { tm.tit.push({ j: jahr(d), k: 'landesschild' }); cnt('landesschild'); ev('landesschild', { t, j: jahr(d) }, { sport: sp, gross: 1 }); return; }
    const need = CFG.tierBraucht[sai.tier + 1], o = teamOrt(sp);
    tm.tit.push({ j: jahr(d), k: sai.tier === 0 ? 'kreis' : 'tal' });
    if (o && (o.lv || 1) >= need) { tm.tier++; cnt('aufstieg'); ev('aufstieg', { t, l: STUFEN_LIGA[tm.tier] }, { sport: sp }); }
    else ev('braucht', { t, l, v: need }, { sport: sp });
  }
  function staerke(sp, tm, heim, fill) {
    const X = KAT().LIGA.staerke; let s = 0.75;
    const z = tm.zug && byId(tm.zug); if (z) s += X.jeTalentStufe * z.traum.st;
    for (const id of tm.sp) { if (id === tm.zug) continue; const p = byId(id); if (p && p.traum && TEAMS[sp].traum === p.traum.id) s += 0.04 * p.traum.st; }
    s += X.jeGelaendeStufe * ((tm.lv || 1) - 1) + (heim ? X.heim : 0) + X.volleRaenge * (fill || 0);
    return s;
  }
  const pois = lam => { lam = Math.max(0.05, lam); const Lm = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= R(); } while (p > Lm && k < 40); return k - 1; };
  function ergebnis(sp, tm, e, fill) {
    const D = TEAMS[sp], g = gegnerListe(e.tier).find(x => x.id === e.geg) || { staerke: 1 };
    const zuf = KAT().LIGA.staerke.zufall, wir = staerke(sp, tm, e.heim, fill) * (1 + (R() - 0.5) * 2 * zuf), sie = (g.staerke || 1) * CFG.tierStaerke[e.tier || 0] * (1 + (R() - 0.5) * 2 * zuf);
    const diff = wir - sie; let a, b;
    if (D.pins) { a = Math.round(1500 + wir * 120 + R() * 60); b = Math.round(1500 + sie * 120 + R() * 60); }
    else if (sp === 'football') { const td = x => 7 * pois(x / 7) + 3 * pois(0.8); a = td(Math.max(3, D.tore[0] + diff * 30)); b = td(Math.max(3, D.tore[0] - diff * 30)); }
    else { a = pois(D.tore[0] + diff * D.tore[1]); b = pois(D.tore[0] - diff * D.tore[1]); if (sp !== 'fussball' && a === b) (diff >= 0 ? a++ : b++); }   // nur Fußball kennt Unentschieden
    const tore = []; if (!D.pins && sp !== 'football') { for (let i = 0; i < a; i++) tore.push({ t: +(0.05 + R() * 0.9).toFixed(3), wir: 1 }); for (let i = 0; i < b; i++) tore.push({ t: +(0.05 + R() * 0.9).toFixed(3), wir: 0 }); tore.sort((x, y) => x.t - y.t); }
    return { a, b, tore };
  }

  // ---------- Zuschauer ----------
  function plaetzeVon(o) { if (!o) return 40; if (o.art === 'b' || o.b) return 40; const F = o.fl === 'eis' ? KAT().EIS_FLAECHE : KAT().SPORT_FLAECHE; return F.plaetze[Math.max(1, Math.min(4, o.lv || 1)) - 1]; }
  function ortById(id) { const O = orte(); for (const f of O.fl) if (f.id === id) return f; for (const o of O.b.values()) if (o.id === id) return o; return null; }
  function zuschauer(e, ppl) {
    const o = ortById(e.ort), pl = plaetzeVon(o), N = ppl.length, tm = e.team && T().teams[e.team];
    const z = tm && tm.zug && byId(tm.zug), zst = z ? z.traum.st : e.pid && byId(e.pid) ? byId(e.pid).traum.st : 0;
    let n = N * CFG.zuschauerAnteil * (0.6 + 0.15 * (e.tier || 0) + 0.08 * zst) * (e.gross ? 1.3 : 0.8) * (e.pv ? 2.5 : 1);
    if (kap() >= 3) n *= 1 + (KAT().HOEHEPUNKTE.heimspiel.gaeste || 0.25);   // Gäste aus den Nachbarorten (Kapitel 3)
    if (H.wetter && /regen|sturm|schnee/.test(H.wetter() || '') && !(o && o.fl === 'eis' && o.lv >= 4)) n *= 0.75;
    n = Math.max(6, Math.min(pl, Math.round(n * (0.9 + R() * 0.2))));
    // echte Gesichter: Spieler-Familien + Interessierte (Stichprobe, nie die ganze Stadt durchgehen)
    const reihe = [], seen = new Set(e.kader || []), push = id => { if (!seen.has(id) && reihe.length < CFG.ersteReihe) { seen.add(id); reihe.push(id); } };
    for (const id of (e.kader || []).concat(e.pid ? [e.pid] : [])) { const p = byId(id); if (p && p.fam) { for (const x of p.fam.el || []) if (byId(x)) push(x); if (p.fam.pa && byId(p.fam.pa)) push(p.fam.pa); } }
    for (let k = 0; k < 120 && reihe.length < CFG.ersteReihe && N; k++) { const p = ppl[(R() * N) | 0]; if (p.st !== 'away' && (p.interests || []).some(i => i === 'sport' || i === 'musik' || i === 'klatsch')) push(p.id); }
    return { n, pl, reihe, fuell: KAT().ZUSCHAUER.fuellStufen.length ? Math.round(Math.min(1, n / pl) * (KAT().ZUSCHAUER.fuellStufen.length - 1)) : 0 };
  }

  // ---------- Ablauf je Stunde (Anpfiff, Ergebnis) ----------
  function anfang(e, d) {
    if (e.lauf || e.fertig) return; e.lauf = 1;
    const ppl = H.people();
    if (e.art === 'spiel') { const tm = T().teams[e.team]; if (!tm) { e.fertig = 1; return; }
      e.kader = tm.sp.filter(id => { const p = byId(id); return p && p.st !== 'away'; }).slice(0, spielerZahl(e.team, ortById(tm.ort)));
      if (e.heim) { const z = zuschauer(e, ppl); e.z = z.n; e.pl = z.pl; e.fb = z.fuell; e.reihe = z.reihe; const N0 = T().n; N0.zMax = Math.max(N0.zMax || 0, z.n); }
      const tp = e.pid && byId(e.pid); if (tp && tp.traum && !tp.traum.tag) ev('tag', { n: nm(tp), x: KAT().HOEHEPUNKTE.heimspiel.name }, { pid: tp.id, gross: 1, sport: e.team });
      e.erg = ergebnis(e.team, tm, e, e.heim ? Math.min(1, (e.z || 0) / (e.pl || 1)) : 0);
      if (!e.heim) { for (const id of e.kader) { const p = byId(id); if (p && H.away) try { H.away(p, e.fahrt); } catch (er) { /* egal */ } } const g = gegnerListe(e.tier).find(x => x.id === e.geg); ev('abfahrt', { t: teamName(e.team), o: g ? g.name : '' }, { sport: e.team, still: true, bus: 1 }); }
    } else if (e.art === 'tag') { const p = byId(e.pid); if (!p) { e.fertig = 1; return; } const z = zuschauer(e, ppl); e.z = z.n; e.pl = z.pl; e.fb = z.fuell; e.reihe = z.reihe;
      ev('tag', { n: nm(p), x: (KAT().HOEHEPUNKTE[e.hoehe] || {}).name || trName(p) }, { pid: p.id, gross: 1 });
    } else if (e.art === 'pv') { const z = zuschauer(e, ppl); e.z = z.n; e.pl = z.pl; e.fb = z.fuell; e.reihe = z.reihe; }
  }
  function ende(e, d) {
    if (e.fertig) return; if (!e.lauf) anfang(e, d); if (e.fertig) return; e.fertig = 1; cnt('plan_' + e.art);
    if (e.art === 'spiel') {
      const tm = T().teams[e.team], sai = tm && tm.sai, g = gegnerListe(e.tier).find(x => x.id === e.geg) || { name: '?', team: '?' }, r = e.erg, t = teamName(e.team);
      const s = e.heim ? r.a + ':' + r.b : r.a + ':' + r.b, sieg = r.a > r.b, remis = r.a === r.b;
      if (tm) { tm.bil[sieg ? 0 : remis ? 1 : 2]++; }
      if (sai) { sai.offen--; sai.n++; const w = sai.tab.wir, o = sai.tab[e.geg]; if (sai.liga && o) { w[0] += sieg ? 3 : remis ? 1 : 0; o[0] += sieg ? 0 : remis ? 1 : 3; w[1] += r.a; w[2] += r.b; o[1] += r.b; o[2] += r.a; } }
      const oT = typeof g.team === 'string' ? g.team : (g.team && (g.team[e.team] || g.team.fussball)) || g.name;
      if (!e.liga) ev('spass', { t, o: oT, s }, { sport: e.team, still: !e.gross });
      else if (e.heim) ev(sieg ? 'heimSieg' : remis ? 'heimRemis' : 'heimNieder', { t, o: oT, s, z: e.z }, { sport: e.team, korso: sieg && e.gross ? 1 : 0, still: !e.gross });
      else { ev(sieg ? 'ausSieg' : remis ? 'ausRemis' : 'ausNieder', { t, o: g.name, s }, { sport: e.team, still: true }); e.rueck = d + (e.fahrt || 1); e.rk = sieg ? 'rueckSieg' : (r.a - r.b >= -1 ? 'rueckKnapp' : 'rueckNieder'); }
      // Gage (Wohlstand) für Spieler mit Traum, kleine Laune für Mannschaft und Fans; Laune fällt nie unter null
      for (const id of e.kader || []) { const p = byId(id); if (!p) continue; if (p.traum && p.traum.st >= 2 && H.geld) try { H.geld(p, KAT().REGELN.geld.gageJeStufe[p.traum.st] || 0, 'gage'); } catch (er) { /* egal */ }
        if (p.traum && TEAMS[e.team].traum === p.traum.id && p.traum.st < 5) { p.traum.xp += sieg ? 4 : 2; const ns = KAT().stufeVon(p.traum.xp); if (ns > p.traum.st && !(ns >= 4 && !p.traum.tag)) stufeHoch(p, ns, d); else if (ns >= 4 && !p.traum.tag) p.traum.xp = Math.min(p.traum.xp, KAT().STUFEN[4].xp - 0.01); }
        if (H.laune) try { H.laune(p, sieg ? 1.5 : remis ? 0.6 : 0.2); } catch (er) { /* egal */ } }
      if (e.heim && H.laune) for (const id of e.reihe || []) { const p = byId(id); if (p) try { H.laune(p, sieg ? 1 : 0.4); } catch (er) { /* egal */ } }
      if (e.pid) grosserTagFertig(byId(e.pid), d, e, null);
    } else if (e.art === 'tag') {
      const p = byId(e.pid); if (!p) return; const hp = KAT().HOEHEPUNKTE[e.hoehe] || {};
      grosserTagFertig(p, d, e, hp.name || trName(p));
      if (H.laune) for (const id of e.reihe || []) { const o = byId(id); if (o) try { H.laune(o, 1); } catch (er) { /* egal */ } }
    }
  }
  function grosserTagFertig(p, d, e, name) {   // Stufe 4 „Der große Tag“ + Prämie (Wohlstand)
    if (!p || !p.traum || p.traum.tag) return; p.traum.tag = d; cnt('grosserTag');
    if (H.geld) try { H.geld(p, KAT().REGELN.geld.praemieGrosserTag, 'praemie'); } catch (er) { /* egal */ }
    if (p.traum.st < 4) { p.traum.xp = Math.max(p.traum.xp, KAT().STUFEN[4].xp); stufeHoch(p, 4, d); }
    if (name) ev('tagEnde', { n: nm(p), x: name, z: e.z }, { pid: p.id, gross: 1 });
  }
  function uhr(h) {   // je Spielstunde (billig: nur Vergleich, wenn sich die Stunde nicht ändert)
    if (!ON) return; const d = day(), hh = Math.floor(h), key = d * 24 + hh; if (T().uhr === key) return; T().uhr = key;
    for (const e of T().plan) { if (e.d !== d || e.fertig) continue; if (hh >= e.std && hh < e.std + e.dauer) anfang(e, d); else if (hh >= e.std + e.dauer) ende(e, d); }
  }

  // ---------- Globus-Turnier (ab 1986 alle 2 Jahre) + Winterspiele ----------
  function globusTag(d) {
    const G = T().glob, j = jahr(d), m = monat(d);
    if (G.akt) { const a = G.akt; if (d >= a.ende) globusEnde(a, d); return; }
    for (const [art, C] of [['sommer', CFG.globus], ['winter', CFG.winter]]) {
      if (j < C.abJahr || (j - C.abJahr) % C.alleJahre || m !== C.monat || (C.kapitel && kap() < C.kapitel)) continue;
      const key = art + j; if (G.hist.some(x => x.key === key)) continue;
      const tid = art === 'sommer' ? 'kicker' : 'puck'; let ber = null;
      for (const id of T().tr) { const p = byId(id); if (p && p.traum && p.traum.id === tid && p.traum.st >= C.berufungAbStufe && (!ber || p.traum.xp > ber.traum.xp)) ber = p; }
      const a = G.akt = { key, art, j, start: d, ende: d + C.dauer, ber: ber ? ber.id : 0, pv: 0 };
      cnt('globus'); ev(art === 'sommer' ? 'globus' : 'winter', { j }, { gross: 1, fahnen: 1 });
      if (ber) { ber.traum.glob = key; if (H.away) try { H.away(ber, C.dauer); } catch (e) { /* egal */ } cnt('berufung'); ev(art === 'sommer' ? 'berufung' : 'berufungW', { n: nm(ber) }, { pid: ber.id, gross: 1 }); }
      // Public Viewing im eigenen Stadion (ab Stufe 3) am vorletzten Tag, wenn die Woche frei ist
      const pvOrt = orte().fl.filter(f => f.fl === (art === 'sommer' ? 'sport' : 'eis') && f.lv >= KAT().GLOBUS.publicViewing.abLv).sort((x, y) => y.lv - x.lv)[0];
      if (pvOrt) { const dd = d + C.dauer - 1; if (slotFrei(dd)) { planAdd({ art: 'pv', d: dd, std: 19, dauer: 2, ort: pvOrt.id, gross: 1, pv: 1 }); a.pv = pvOrt.id; ev('pv', { o: pvOrt.name || (pvOrt.fl === 'eis' ? 'Frostlight Arena' : 'Fogwick Rovers Ground') }, { still: true }); } }
      return;
    }
  }
  function globusEnde(a, d) {
    const G = T().glob; G.akt = null; const ber = a.ber && byId(a.ber);
    let w = [0.25, 0.3, 0.2, 0.13, 0.08, 0.04]; if (ber && ber.traum.st >= 4) w = [0.15, 0.25, 0.25, 0.17, 0.12, 0.06];
    let r = R(), runde = 0; for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) { runde = i; break; } }
    G.hist.push({ key: a.key, j: a.j, art: a.art, ber: a.ber, runde, name: ber ? nm(ber) : '' });
    ev('globusEnde', { r: { de: TX.de.r[runde], en: TX.en.r[runde] } }, { still: !ber });
    if (ber) { ber.traum.glob = 0; ber.traum.ber = (ber.traum.ber || 0) + 1; ber.traum.xp += 40; const ns = KAT().stufeVon(ber.traum.xp); if (ns > ber.traum.st && !(ns >= 4 && !ber.traum.tag)) stufeHoch(ber, ns, d);
      ev('empfang', { n: nm(ber), x: a.art === 'sommer' ? L('Globus-Turnier', 'Globe Tournament') : L('Globus-Winterspielen', 'Globe Winter Games') }, { pid: ber.id, gross: 1, korso: 1 }); }
  }

  // ---------- Tagesarbeit ----------
  function tag() { if (!ON || T().last === day()) return; tag1(); }   // Hinweis: byId-Fehltreffer (Weggezogene) werden vermieden – personById sucht dann linear
  function tag1() {
    const d = day(); const S0 = T(); S0.last = d; ORTCACHE = null;
    // offene Pläne von gestern abschließen (falls uhr() nicht lief), Rückkehr der Auswärtsfahrer
    for (const e of S0.plan) { if (e.d < d && !e.fertig) ende(e, e.d); if (e.rueck && e.rueck === d) { e.rueck = 0; ev(e.rk, { t: teamName(e.team) }, { sport: e.team, korso: e.rk === 'rueckSieg' ? 1 : 0, still: e.rk !== 'rueckSieg' }); } }
    for (const e of S0.plan) if (e.d === d + CFG.ankuendigung && e.gross && !e.ank) { e.ank = 1; plakat(e); }
    S0.plan = S0.plan.filter(e => !e.fertig || e.rueck || d - e.d < 3);
    for (const w in S0.woche) if (+w < woche(d) - 1) delete S0.woche[w];
    // Personen mit Traum (höchstens 12 aktive + Legenden)
    S0.tr = S0.tr.filter(id => { const p = byId(id); if (!p || !p.traum) { delete S0.fehlt[id]; if (S0.fehltN) delete S0.fehltN[id]; /* 32-LEBFIX */ return false; } return true; });
    for (const id of S0.tr) personTag(byId(id), d);
    vergeben(d);
    teamTag(d);
    globusTag(d);
  }
  function plakat(e) {
    const w = { de: TX.de.wd[wtag(e.d)], en: TX.en.wd[wtag(e.d)] }, u = { de: uhrTxt(e.std, 'de'), en: uhrTxt(e.std, 'en') };
    if (e.art === 'spiel') { const g = gegnerListe(e.tier).find(x => x.id === e.geg) || {}; const oT = typeof g.team === 'string' ? g.team : (g.team && (g.team[e.team] || g.team.fussball)) || g.name; e.plakat = both('plakat', { w, u, t: teamName(e.team), o: oT }); }
    else if (e.art === 'tag') { const p = byId(e.pid); if (!p) return; e.plakat = both('plakatT', { w, u, n: nm(p), x: (KAT().HOEHEPUNKTE[e.hoehe] || {}).name || trName(p) }); }
    else return;
    cnt('plakat'); if (H.emit) try { H.emit(Object.assign({ type: 'talent', k: 'plakat', day: day(), still: true, ort: e.ort, plan: e.id }, e.plakat)); } catch (er) { /* egal */ }
  }

  // ---------- Schnittstelle fürs Zeichnen (render.js / flaechen-art.js) – nur Daten ----------
  function zeichnen(h) {
    if (!ON) return null; const d = day(), hh = h == null ? 12 : h, se = saisonVon(d), fr = frost(d), K0 = KAT(), out = { gelaende: [], spiel: null, plakate: [], globus: null, bus: null, plaketten: T().plak.slice() };
    for (const f of orte().fl) { if (f.fl !== 'sport' && f.fl !== 'eis') continue; const F = f.fl === 'eis' ? K0.EIS_FLAECHE : K0.SPORT_FLAECHE, lv = Math.max(1, Math.min(4, f.lv || 1));
      const eis = f.fl === 'eis' ? hatEis(lv, se, fr) : null, hs = f.fl === 'sport' ? (f.hs || 'fussball') : 'eishockey';
      out.gelaende.push({ id: f.id, art: f.fl, lv, n: f.n || 0, hs, name: F.name[lv - 1], stil: f.fl === 'sport' ? F.stil[hs] : 'eis', teile: K0.teile(f.n || 9, lv, f.fl), plaetze: F.plaetze[lv - 1], eis,
        modus: f.fl === 'eis' ? (eis ? 'eis' : lv >= 3 ? 'rollhockey' : 'festwiese') : (F.saison[se] === 'haupt' ? 'haupt' : 'pause'), dach: f.fl === 'eis' && lv >= 4 ? 1 : 0, flutlicht: lv >= 3 ? 1 : 0,
        team: (() => { for (const k in T().teams) if (T().teams[k].ort === f.id) return { sport: k, name: teamName(k), farbe: (K0.SPORTARTEN.find(s => s.id === k) || {}).farbe }; return null; })(), alt: f.alt ? 1 : 0 }); }
    for (const e of T().plan) {
      if (e.ank && !e.fertig && e.plakat && e.d >= d) out.plakate.push({ ort: e.ort, d: e.d, text: e.plakat });
      if (e.d !== d || !(e.lauf || e.fertig) || (e.fertig && hh >= e.std + e.dauer + 1)) continue;
      if (!e.heim && e.art === 'spiel') { out.bus = { sport: e.team, mit: (e.kader || []).slice(), rueck: e.rueck || d + 1, farbe: (K0.SPORTARTEN.find(s => s.id === e.team) || {}).farbe }; continue; }
      const fx = Math.max(0, Math.min(1, (hh - e.std) / e.dauer)), tore = e.erg ? e.erg.tore : [], a = tore.filter(x => x.wir && x.t <= fx).length, b = tore.filter(x => !x.wir && x.t <= fx).length;
      const g = e.art === 'spiel' ? gegnerListe(e.tier).find(x => x.id === e.geg) : null;
      out.spiel = { plan: e.id, art: e.art, sport: e.team || null, ort: e.ort, heim: e.heim ? 1 : 0, gross: e.gross ? 1 : 0, fortschritt: fx, stand: e.erg && !e.erg.tore.length ? (fx >= 1 ? [e.erg.a, e.erg.b] : [0, 0]) : [a, b],
        tore, zuschauer: e.z || 0, plaetze: e.pl || 0, fuellBild: e.fb || 0, ersteReihe: (e.reihe || []).slice(), laeufer: (e.reihe || []).slice(0, CFG.laeufer), spieler: (e.kader || []).slice(), pid: e.pid || 0,
        gegner: g ? { name: typeof g.team === 'string' ? g.team : (g.team[e.team] || g.team.fussball), farbe: g.farbe } : null, korso: e.fertig && e.erg && e.erg.a > e.erg.b && e.gross ? 1 : 0, choreo: K0.ZUSCHAUER.choreo };
    }
    const G = T().glob.akt; if (G) out.globus = { art: G.art, fahnen: 1, tv: 1, publicViewing: G.pv || 0, berufen: G.ber || 0 };
    return out;
  }
  // ---------- Schnittstelle Stadtleben / people.js: wer übt wo, was steht an ----------
  function stadtleben() {
    if (!ON) return null; const d = day();
    return { heute: T().plan.filter(e => e.d === d).map(planInfo), bald: T().plan.filter(e => e.d > d && e.d <= d + 7).map(planInfo),
      uebende: T().tr.map(byId).filter(p => p && p.traum && p.traum.st < 5 && !p.traum.z).map(p => ({ pid: p.id, traum: p.traum.id, ort: p.traum.ort || null, typen: (ORTE[p.traum.id] || []).map(r => r.b ? 'b:' + r.b : 'fl:' + r.fl) })),
      globus: T().glob.akt ? Object.assign({}, T().glob.akt) : null };
  }
  const planInfo = e => ({ id: e.id, art: e.art, d: e.d, std: e.std, dauer: e.dauer, ort: e.ort, heim: e.heim ? 1 : 0, gross: e.gross ? 1 : 0, team: e.team || null, pid: e.pid || 0, hoehe: e.hoehe || null, fertig: e.fertig ? 1 : 0 });
  // Freizeit-Ziel für people.js: mit dieser Chance soll p jetzt zum Üben gehen (Ort aus ortFuer)
  function uebenZiel(p, h) {
    if (!ON || !p || !p.traum || p.traum.st >= 5 || p.traum.z) return null; const o = ortFuer(p.traum.id, day()); if (!o) return null;
    const t = trDef(p.traum.id), hp = KAT().HOEHEPUNKTE[t.hoehe] || {}; if (hp.nachts && h < 19) return null;
    return { ort: o.o.id, b: o.o.b || null, fl: o.o.fl || null, x: o.o.x, y: o.o.y, chance: 0.35 };
  }
  // Akte-Kachel „Traum“
  function akte(p) {
    if (!ON || !p || !p.traum) return null; const tr = p.traum, ST = KAT().STUFEN, s = ST[tr.st], nx = ST[Math.min(5, tr.st + 1)];
    const tm = Object.keys(T().teams).find(k => T().teams[k].sp.includes(p.id));
    return { traum: trName(p), stufe: tr.st, stufeName: s.name, zeile: s.akte, pct: tr.st >= 5 ? 100 : Math.round(Math.min(0.99, (tr.xp - s.xp) / Math.max(1, nx.xp - s.xp)) * 100),
      zweifel: tr.z ? 1 : 0, ortFehlt: T().fehlt[p.id] && day() - T().fehlt[p.id] < 20 ? fehltName(tr.id) : null, gefoerdert: tr.f || 0, gipfel: gipfel(p), berufen: tr.ber || 0,
      team: tm ? { sport: tm, name: teamName(tm), zug: T().teams[tm].zug === p.id ? 1 : 0, liga: STUFEN_LIGA[T().teams[tm].tier] } : null, symbol: 'traum_' + tr.id };
  }
  function zielPct(p) { if (!p || !p.traum) return 0; if (p.traum.st >= 5) return 100; return Math.round(Math.min(0.99, p.traum.xp / KAT().STUFEN[5].xp) * 100); }
  function zielText(p, lang) { const l = lang || (root.LANG === 'en' ? 'en' : 'de'); if (!p || !p.traum) return ''; return fmt(TX[l].ziel, { x: trName(p)[l] }) + (p.traum.st >= 5 ? ' \u2713' : ''); }
  function vereine() { const out = []; for (const k in T().teams) { const tm = T().teams[k], z = tm.zug && byId(tm.zug); out.push({ sport: k, name: teamName(k), est: tm.est, zug: tm.zug || 0, zugName: z ? nm(z) : '', mitglieder: tm.sp.slice(), liga: STUFEN_LIGA[tm.tier], tier: tm.tier, titel: tm.tit.slice(), bilanz: tm.bil.slice(), warum: tm.zug ? null : L(TX.de.warum, TX.en.warum), gruppe: TEAMS[k].gruppe || null }); } return out; }
  function wuensche() { const d = day(), out = []; for (const id in T().fehlt) if (d - T().fehlt[id] < 20) { const p = byId(+id); if (p && p.traum) out.push({ pid: p.id, traum: p.traum.id, braucht: fehltName(p.traum.id) }); } return out; }
  function foerdern(aid, ja) {
    const A = T().antr, i = A.findIndex(a => a.id === aid); if (i < 0) return false; const a = A[i]; A.splice(i, 1);
    const p = byId(a.pid); if (!ja || !p || !p.traum) return true;
    if (H.kasse && H.kasse() < a.g) { A.push(a); return false; }
    if (H.gold) H.gold(-a.g, 'foerderung'); p.traum.f = (p.traum.f || 0) + 1; cnt('gefoerdert');
    if (!T().plak.some(x => x.pid === p.id)) T().plak.push({ pid: p.id, n: nm(p) + ' ' + (p.last || ''), tr: p.traum.id, j: jahr(day()), ort: p.traum.ort || '', stadt: 1 });
    ev('gefoerdert', { n: nm(p) }, { pid: p.id }); return true;
  }
  function weg(list) {   // Wegzug/Abschied (sim.js leaveTown)
    if (!ON) return; const ids = new Set(list.map(p => p.id)); const S0 = T();
    S0.tr = S0.tr.filter(id => !ids.has(id)); for (const l of S0.leg) if (ids.has(l.pid)) l.weg = 1; for (const k in S0.teams) { const tm = S0.teams[k]; tm.sp = tm.sp.filter(id => !ids.has(id)); if (ids.has(tm.zug)) tm.zug = 0; }
    S0.antr = S0.antr.filter(a => !ids.has(a.pid)); for (const id of ids) delete S0.fehlt[id];
    for (const e of S0.plan) if (e.art === 'spiel' && ids.has(e.pid)) e.pid = 0; else if (e.art === 'tag' && ids.has(e.pid) && !e.fertig) { e.fertig = 1; if (S0.woche[woche(e.d)] === e.id) delete S0.woche[woche(e.d)]; }
  }

  // ---------- Anmelden / alte Spielstände ----------
  function attach(host) { H = Object.assign({}, host); IDX = null; IXMAP = null; ORTCACHE = null; MELD_D = -1; ON = !!KAT(); if (ON) T(); return TALENT; }
  function migrate() {   // alte Stände: S.tal anlegen, verwaiste p.ziel='traum' (ohne p.traum) zurücksetzen, unbekannte Traum-Ids entfernen
    if (!ON) return TALENT; const S0 = T(); S0.v = S0.v || 1; for (const k of ['tr', 'leg', 'plan', 'antr', 'plak']) if (!Array.isArray(S0[k])) S0[k] = [];
    for (const k of ['teams', 'woche', 'n', 'fehlt']) if (!S0[k] || typeof S0[k] !== 'object') S0[k] = {}; if (!S0.glob) S0.glob = { hist: [], akt: null }; if (!S0.idn) S0.idn = 1;
    const set = new Set(S0.tr);
    for (const p of H.people()) { if (p.traum && !trDef(p.traum.id)) { p.ziel = p.traum.alt || 'ruhe'; delete p.traum; } if (p.ziel === 'traum' && !p.traum) p.ziel = 'ruhe'; if (p.traum && !set.has(p.id)) { S0.tr.push(p.id); set.add(p.id); } }
    for (const e of S0.plan) { e.lauf = e.fertig ? e.lauf : 0; }   // laufende Spiele beim Laden neu anpfeifen
    return TALENT;
  }
  let IXREF = null, IXLEN = -1, IXMAP = null;   // Index wird nur neu gebaut, wenn sich die Bewohner-Liste ändert (neues Array oder andere Länge)
  function withIndex(fn) { const ppl = H.people(); if (ppl !== IXREF || ppl.length !== IXLEN || !IXMAP) { IXMAP = new Map(); for (const p of ppl) IXMAP.set(p.id, p); IXREF = ppl; IXLEN = ppl.length; }
    const keep = IDX; IDX = IXMAP; try { return fn(); } finally { IDX = keep; } }

  const TALENT = {
    CFG, TX, TEAMS, ORTE, LANDES, STUFEN_LIGA, attach, migrate, tag, uhr, weg, foerdern, zeichnen, stadtleben, uebenZiel, akte, zielPct, zielText, vereine, wuensche,
    zugpferd: sp => { const p = ON && zugpferd(sp); return p ? p.id : 0; }, antraege: () => (ON ? T().antr.slice() : []), stats: () => (ON ? Object.assign({}, T().n) : {}),
    get an() { return ON; }, _withIndex: withIndex, _start: (p, id) => start(p, trDef(id), day()), _ortFuer: ortFuer,
  };
  root.TALENT = TALENT;
  if (root.I18N) { if (root.I18N.de) root.I18N.de.s_l_talent = 'Förderung Talente'; if (root.I18N.en) root.I18N.en.s_l_talent = 'Talent grants'; }   /* TALENT: Kassenbuch-Zeile */
  if (typeof module !== 'undefined' && module.exports) module.exports = TALENT;
})(typeof window !== 'undefined' ? window : globalThis);
