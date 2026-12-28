/* Fogwick 1985 – Sport & Talente (Katalog, NUR DATEN + kleine reine Helfer). Stand 22.12.2026. NICHT eingebunden.
   Konzept: work61/Sport und Talente.md. Bausteine: Sportgelände = Flächenart (Baustein 1 Bauen, FLDEF-Form wie work52/flaechen.js),
   Traum = besonderes Lebensziel p.ziel = 'traum' (Baustein 5 Leute), Großer Tag = Fest-Art der Stadtleben-Regie (Baustein 8),
   Liga/Auswärts = Nachbarorte (Baustein 11). Kein neuer Knopf, kein HUD-Wert, keine neue Meldungs-Art.
   Alle Namen erfunden (keine echten Vereine, Ligen, Marken). Zahlen sind Probewerte. */
(function (root) {
  'use strict';
  const L = (de, en) => ({ de, en });

  // ---------- 1. Sportgelände als Fläche (Eintrag für FLDEF, Welle 3) ----------
  // Stufe = Ausstattung, Größe = große Teile (wie Park, Punkt 41). Altes Gebäude 'sportsground' 3×3 → Fläche mit 9 Feldern, gleiche Stufe.
  const SPORT_FLAECHE = {
    id: 'sport', welle: 3, max: [12, 24, 40, 60], minBreite: 3, start: [3, 3], kostenFeld: 120, upFeld: [2, 3, 4.5, 6], lvKosten: [600, 1400, 3200], begehbar: 1,
    name: [L('Bolzplatz', 'Kickabout Field'), L('Sportplatz', 'Sports Ground'), L('Sportanlage', 'Sports Park'), L('Tal-Stadion', 'Valley Stadium')],
    eigen: L('Fogwick Rovers Ground', 'Fogwick Rovers Ground'),
    plaetze: [30, 120, 400, 1200],            // Zuschauer je Stufe (Stufe 1: stehen am Rand)
    need: [{ pop: 50 }, { pop: 50 }, { kapitel: 2 }, { kapitel: 3 }],   // Demo (Kapitel 1, Deckel 130): Stufe 1–2
    wirk: { nRef: 9, rRef: 5, k: 0.8, au: [['leben', 2, 4, 'sport'], ['laerm', -2, 3, 'jubel']], spieltag: { leben: 2, laerm: -2 }, stufe: [1, 1.15, 1.3, 1.5] },
    // Reihenfolge = Vorrang. s = Kantenlängen in Feldern. Das Spielfeld bleibt beim Anbauen an seinem Platz (Anker), wächst nur an einer Seite.
    gross: [
      // Schwellen lassen immer Rand für Vereinsheim/Tribüne frei; box = Mindest-Rechteck, sonst bleibt das kleinere Feld
      { k: 'feld_klein', s: [2, 3], ok: (n, lv) => n < 20 || lv < 2 },
      { k: 'feld_mittel', s: [3, 5], box: [4, 5], ok: (n, lv) => n >= 20 && lv >= 2 && (n < 40 || lv < 3) },
      { k: 'feld_gross', s: [4, 7], box: [5, 8], ok: (n, lv) => n >= 40 && lv >= 3 },
      { k: 'vereinsheim', s: [1, 2], ok: (n, lv) => lv >= 2 && n >= 9 },   // alter 3×3-Sportplatz Stufe 2+ behält sein Vereinsheim
      { k: 'tribuene', s: [1, 1], ok: (n, lv) => lv >= 3, reihe: 'langseite', maxSeg: 7 },
      { k: 'raenge', s: [1, 1], ok: (n, lv) => lv >= 4, reihe: 'rundum', maxSeg: 18 },
      { k: 'flutlicht', s: [0, 0], ok: (n, lv) => lv >= 3, ecken: 4 },
      { k: 'anzeigetafel', s: [1, 1], ok: (n, lv) => lv >= 3 },
      { k: 'kiosk', s: [1, 1], ok: (n, lv) => lv >= 3 && n >= 30 },
      { k: 'kasse_tor', s: [1, 1], ok: (n, lv) => lv >= 4 },
      { k: 'bank', s: [0, 0], ok: () => true, rand: 1 }, { k: 'baum', s: [0, 0], ok: (n, lv) => lv <= 2, rand: 1 }
    ],
    // Rasen-Gelände: Hauptsport je Gelände wählbar (fussball | football), kostenlos umstellbar. Winter = Pause (Schnee, Kinder).
    belag: 'rasen', hauptsport: ['fussball', 'football', 'baseball'], stil: { fussball: 'stehraenge_holz', football: 'stahlrohr_pressebox', baseball: 'holztribuene_fangzaun' }, saison: { 0: 'haupt', 1: 'haupt', 2: 'haupt', 3: 'pause' }   // 0 Frühling · 1 Sommer · 2 Herbst · 3 Winter
  };
  // Eis-Gelände: EIGENE Flächenart derselben Familie (Entscheidung 22.12., Rückfrage Marcel). Gleiche Technik, gleiche Tribünen-/Rang-Segmente,
  // eigener Teilesatz (eigener Tribünen-Stil). Stufe 1–3 offen, Stufe 4 = Halle mit Aufschnitt-Dach (Neubewertung ohne Grafik-Grenze).
  const EIS_FLAECHE = {
    id: 'eis', welle: 3, familie: 'sport', belag: 'eis', max: [12, 24, 40, 60], minBreite: 3, start: [3, 3], kostenFeld: 140, upFeld: [1.5, 3, 6, 8], lvKosten: [700, 1800, 3800], begehbar: 1,
    name: [L('Natureisplatz', 'Frost Meadow Rink'), L('Eisplatz', 'Ice Rink'), L('Kunsteisbahn', 'Refrigerated Rink'), L('Eishalle', 'Ice Arena')],
    eigen: L('Frostlight Arena', 'Frostlight Arena'),
    plaetze: [30, 120, 400, 1200],
    need: [{ pop: 50 }, { pop: 50 }, { kapitel: 2 }, { kapitel: 3 }],
    eisZeit: [[3], [3], [2, 3, 0], [0, 1, 2, 3]],    // Stufe 1–2 nur Winter bei Frost (Natureis); Stufe 3 Kältemaschine: Herbst bis Frühling; Stufe 4 Halle: ganzes Jahr
    ohneEis: [L('Festwiese (Bühne für Flohmarkt, Zirkus, Wanderkino)', 'Fair meadow (stage for flea market, circus, traveling cinema)'), L('Festwiese mit Bande', 'Fair meadow with boards'),
      L('Rollhockey und Sommer-Konzerte', 'Roller hockey and summer concerts'), L('Rollhockey und Sommer-Konzerte', 'Roller hockey and summer concerts')],
    wirk: { nRef: 9, rRef: 5, k: 0.8, au: [['leben', 2, 4, 'sport'], ['laerm', -2, 3, 'jubel']], spieltag: { leben: 2, laerm: -2 }, stufe: [1, 1.15, 1.3, 1.5] },
    gross: [
      { k: 'eis_klein', s: [2, 3], ok: (n, lv) => n < 20 || lv < 2 },
      { k: 'eis_mittel', s: [3, 5], box: [4, 5], ok: (n, lv) => n >= 20 && lv >= 2 && (n < 40 || lv < 3) },
      { k: 'eis_gross', s: [4, 7], box: [5, 8], ok: (n, lv) => n >= 40 && lv >= 3 },
      { k: 'bande', s: [0, 0], ok: (n, lv) => lv >= 2, umFeld: 1 },
      { k: 'waermehuette', s: [1, 2], ok: (n, lv) => lv >= 2 && n >= 9 },        // Schlittschuh-Verleih, Kakao
      { k: 'kaeltehaus', s: [1, 1], ok: (n, lv) => lv >= 3 },                     // Kältemaschine + Garage der Eismaschine „Frosty“
      { k: 'tribuene', s: [1, 1], ok: (n, lv) => lv >= 3, reihe: 'langseite', maxSeg: 7 },
      { k: 'raenge', s: [1, 1], ok: (n, lv) => lv >= 4, reihe: 'rundum', maxSeg: 18 },
      { k: 'hallendach', s: [0, 0], ok: (n, lv) => lv >= 4, ueber: 'alles', aufschnitt: { nahZoom: 1, spieltag: 1, zuschauen: 1, blendeMs: 400 } },   // Dach wird durchsichtig, man sieht immer hinein
      { k: 'flutlicht', s: [0, 0], ok: (n, lv) => lv >= 3, ecken: 4 },
      { k: 'anzeigetafel', s: [1, 1], ok: (n, lv) => lv >= 3 },
      { k: 'kiosk', s: [1, 1], ok: (n, lv) => lv >= 3 && n >= 30 },
      { k: 'kasse_tor', s: [1, 1], ok: (n, lv) => lv >= 4 },
      { k: 'feuertonne', s: [0, 0], ok: (n, lv) => lv <= 2, rand: 1 }, { k: 'bank', s: [0, 0], ok: () => true, rand: 1 }
    ],
    alltag: L('Ohne Spiel: öffentliches Eislaufen (Freizeit „sport“, „tanz“), abends Lichterkette.', 'No game on: public skating (leisure \u201csport\u201d, \u201cdance\u201d), fairy lights in the evening.')
  };
  // WM-Gefühl ohne Weltmeister-Stadt: alle 4 Spieljahre Globus-Turnier (Fußball) bzw. Globus-Winterspiele (Eishockey)
  const GLOBUS = {
    alleJahre: 4, dauerTage: 6, berufungAbStufe: 4,
    stadt: ['fahnen_an_haeusern', 'schaufenster_deko', 'wirtshaus_tv', 'tippzettel_gazette'],
    publicViewing: { abLv: 3, ort: ['sport', 'eis'], fuellt: 'plaetze', leinwand: 'anzeigetafel' },      // Stadion voll, obwohl auswärts gespielt wird
    testspiel: { abLv: 4, prio: 'C', text: L('Die Landes-Auswahl kommt zum Trainingslager ins Nebeltal.', 'The national side comes to train in the Fog Valley.') },
    rueckkehr: 'empfang_rathaus'
  };

  // ---------- 2. Sportarten (bewusst wenige) ----------
  const SPORTARTEN = [
    { id: 'fussball', prio: 'A', name: L('Fußball', 'Soccer'), team: L('Fogwick Rovers', 'Fogwick Rovers'), saison: [0, 1], ort: ['sport'], abLv: 1, spieler: 7, spielerGross: 11, farbe: 'weinrot' },
    { id: 'eishockey', prio: 'B', name: L('Eishockey', 'Ice Hockey'), team: L('Fogwick Frostlights', 'Fogwick Frostlights'), saison: [3, 2, 0], ort: ['park_teich', 'eis'], abLv: 2, spieler: 4, spielerGross: 6, farbe: 'eisblau',
      hinweis: L('Stufe 0 = Teich-Hockey im Park (Tupfer, nur Frost). Liga ab Eisplatz (Stufe 2).', 'Tier 0 = pond hockey in the park (flavor, frost only). League play from Ice Rink (tier 2) up.') },
    { id: 'football', prio: 'C', name: L('Football', 'Football'), team: L('Fogwick High Foghorns', 'Fogwick High Foghorns'), saison: [2, 0], ort: ['sport'], abLv: 2, spieler: 7, spielerGross: 11, farbe: 'senfgelb',
      hinweis: L('Eigenes Rasen-Gelände mit Hauptsport Football (Freitagabend unter Flutlicht). Gleiche Teile, andere Tore und Linien.', 'Its own grass ground set to football (Friday nights under the lights). Same parts, different posts and lines.') },
    { id: 'baseball', prio: 'C', name: L('Baseball', 'Baseball'), team: L('Fogwick Lamplighters', 'Fogwick Lamplighters'), saison: [0, 1], ort: ['sport'], abLv: 2, spieler: 9, farbe: 'creme_rot', box: [5, 5],
      hinweis: L('Raute braucht ein fast quadratisches Gelände (mind. 5×5). Kinder-Liga am Samstag.', 'The diamond needs a near-square ground (5×5 or more). Little league on Saturdays.') },
    { id: 'kegeln', prio: 'B', name: L('Kegel-Liga', 'Bowling League'), team: L('Pin Pals', 'Pin Pals'), saison: [0, 1, 2, 3], ort: ['bowling', 'wirtshaus'], abLv: 1, spieler: 4, farbe: 'tuerkis' },
    { id: 'bmx', prio: 'B', name: L('BMX-Rennen', 'BMX Racing'), team: L('Dirt Comets', 'Dirt Comets'), saison: [0, 1, 2], ort: ['bmx'], abLv: 1, spieler: 1, farbe: 'neongelb', alter: [8, 17] }
  ];
  const VERWORFEN = ['tennis-liga', 'rodel-liga', 'spritzeis auf dem rasenplatz', 'eigenes football-stadion', 'manager-taktik', 'transfermarkt', 'wetten', 'welt-rangliste'];

  // ---------- 3. Nachbarorte und Liga (offline erfunden, echte Freunde ersetzen je einen Ort) ----------
  const ORTE = [
    { id: 'riverbend', name: 'Riverbend', team: { fussball: 'Riverbend Otters', eishockey: 'Riverbend Icebreakers', football: 'Riverbend Rams' }, staerke: 0.9, farbe: 'flussgruen', fahrtTage: 1 },
    { id: 'marrow', name: 'Marrow Junction', team: { fussball: 'Junction Railmen', eishockey: 'Junction Steam', football: 'Junction Engines' }, staerke: 1.0, farbe: 'rostrot', fahrtTage: 1 },
    { id: 'alderfalls', name: 'Alder Falls', team: { fussball: 'Alder Falls Millers', eishockey: 'Alder Falls Pines', football: 'Alder Falls Axemen' }, staerke: 1.1, farbe: 'tannengruen', fahrtTage: 2, vorschlag: 1 }
  ];
  const LIGA = {
    name: L('Nebeltal-Liga', 'Fog Valley League'), pokal: L('Tal-Pokal', 'Valley Cup'), gross: L('Landesschild', 'State Shield'), welt: L('Globus-Turnier \u201986', 'Globe Tournament \u201986'),
    spieltag: { wochentag: 'so', stunde: 15, dauerStd: 2, footballWochentag: 'fr', footballStunde: 19 },
    saisonSpiele: 6, heimspiele: 3,              // 4 Orte, Hin- und Rückspiel
    // Stärke = Grund + Talent-Stufen der Mannschaft + Geländestufe + Zuschauer. Kein Würfel-Drama: Spanne ±25 %.
    staerke: { grund: 0.6, jeTalentStufe: 0.12, jeGelaendeStufe: 0.06, heim: 0.1, volleRaenge: 0.08, zufall: 0.25 },
    aufstieg: ['liga', 'pokal', 'gross'],        // Stadtmannschaft endet beim Landesschild. Globus-Turnier nur für EINE Person (Berufung).
    online: { ersetztOrt: true, ergebnisServer: true, deckelAnteilTag: 0.1, beidePlus: true, geschenk: 'wimpel', rangliste: false }
  };

  // ---------- 4. Talente & Lebensträume ----------
  // 5 Schritte, überall gleich. Jeder Schritt = eine sichtbare Szene + eine Zeile in der Akte-Kachel „Traum“.
  const STUFEN = [
    { st: 0, id: 'funke', xp: 0, name: L('Der Funke', 'The Spark'), akte: L('träumt davon', 'dreams of it') },
    { st: 1, id: 'uebt', xp: 20, name: L('Übt jeden Tag', 'Practicing Daily'), akte: L('übt fleißig', 'practicing hard') },
    { st: 2, id: 'ort', xp: 60, name: L('Stadtbekannt', 'Talk of the Town'), akte: L('kennt in Fogwick jeder', 'known all over Fogwick') },
    { st: 3, id: 'tal', xp: 140, name: L('Größe im Tal', 'Pride of the Valley'), akte: L('im ganzen Tal bekannt', 'known across the valley') },
    { st: 4, id: 'tag', xp: 260, name: L('Der große Tag', 'The Big Day'), akte: L('hat es geschafft', 'made it') },
    { st: 5, id: 'legende', xp: 400, name: L('Legende von Fogwick', 'Fogwick Legend'), akte: L('gibt weiter, was er kann', 'passing it on'), einmalig: 1 }
  ];
  const REGELN = {
    anteil: 1 / 25,                  // etwa jeder 25. Bewohner hat einen Traum
    aktivMax: pop => Math.min(12, 1 + Math.floor(pop / 60)),
    jeTraumMax: 2,                   // höchstens 2 Leute mit demselben Traum (Rivale/Freund)
    xp: { besuch: 1, jeOrtStufe: 0.25, mentor: 0.5, familieSchautZu: 0.3, freundUebtMit: 0.3, foerderung: 0.5, stressAb: 40, stressFaktor: 0.5 },
    zweifel: { abStress: 60, dauerTage: 3, hilft: ['freund', 'familie', 'mentor'], nieVerlust: true },   // Pause, nie Rückschritt
    foerderung: { antrag: 'postfach', frist: null, kosten: [200, 500, 1200], bringt: L('übt schneller, Plakette nennt die Stadt', 'faster progress, plaque credits the town') },
    grosserTag: { maxJeWoche: 1, nieMitFest: true, nieInLage: true, ankuendigungTage: 2, meldung: 'stapel+gazette', zuschauenChip: true, kino: false },
    auswaerts: { tage: [1, 3], mitfahrer: [2, 12], rueckkehr: { sieg: 'korso', knapp: 'empfang_klein', verloren: 'thermoskanne' }, launeNieUnter: 0 },
    erbe: { kindChance: 3, schuelerAbStufe: 3, wegzug: 'brief_aus_der_ferne', alter: 'mentor' },
    geld: { gageJeStufe: [0, 0, 40, 120, 400], praemieGrosserTag: 1500, stadtAnteil: 0.1 }   // in neuen G (work53), hebt die Person über Jahre eine Klasse
  };
  // wer: Interessen (people.js), herz/achse: Eigenschaften (Grundkonzept 1). ort: Gebäude-/Flächen-Typen aus sim.js bzw. FLDEF.
  const TRAEUME = [
    { id: 'kicker', prio: 'A', welle: 1, name: L('Fußballer', 'Soccer Player'), sport: 'fussball', gesichter: ['fussball', 'football', 'baseball'],   // ein Traum, folgt dem Hauptsport des Geländes
      wer: ['sport'], herz: ['ehrgeizig', 'stur'], alter: [10, 30], ort: ['sport'],
      hoehe: 'heimspiel', auswaerts: 'liga', gipfel: L('Berufung zum Globus-Turnier', 'Call-up to the Globe Tournament'), gruppe: 'verein', danach: L('Trainer der Jugend, Sportgeschäft', 'youth coach, sports shop') },
    { id: 'musiker', prio: 'A', welle: 1, name: L('Musiker mit Band', 'Musician with a Band'), wer: ['musik'], herz: ['kreativ', 'nachtaktiv'], alter: [13, 40], ort: ['hangout', 'grange', 'park_musikpavillon', 'disco'],
      braucht: { freunde: 2, interesse: 'musik' }, hoehe: 'konzert', auswaerts: 'tournee', gipfel: L('Lied läuft auf Radio Fogwick 98.5', 'Song plays on Radio Fogwick 98.5'), gruppe: 'band', danach: L('Plattenladen, Musikstunden', 'record shop, music lessons') },
    { id: 'koch', prio: 'A', welle: 1, name: L('Meisterkoch', 'Master Cook'), wer: ['essen'], herz: ['kreativ', 'ehrgeizig'], alter: [16, 60], ort: ['diner', 'wirtshaus', 'pizzeria', 'cafe', 'baeckerei'],
      hoehe: 'wettbewerb', auswaerts: 'wettkochen', gipfel: L('Goldene Kelle des Tals', 'Golden Ladle of the Valley'), gruppe: null, danach: L('eigenes Lokal (Gründungs-Antrag)', 'own restaurant (founding request)') },
    { id: 'puck', prio: 'B', welle: 2, name: L('Eishockey-Spieler', 'Hockey Player'), sport: 'eishockey', wer: ['sport'], herz: ['stur', 'ehrgeizig'], alter: [10, 30], ort: ['park_teich', 'eis'],
      hoehe: 'heimspiel', auswaerts: 'liga', gipfel: L('Berufung zu den Globus-Winterspielen', 'Call-up to the Globe Winter Games'), gruppe: 'verein', danach: L('Eismeister', 'rink keeper') },
    { id: 'maler', prio: 'B', welle: 2, name: L('Malerin', 'Painter'), wer: ['kunst'], herz: ['kreativ'], alter: [14, 80], ort: ['park', 'library', 'square'],
      hoehe: 'ausstellung', auswaerts: 'galerie', gipfel: L('Wandbild an einer Hauswand (du wählst die Wand)', 'Mural on a wall (you pick the wall)'), gruppe: 'zirkel', danach: L('Malkurs, Motiv auf der Postkarte', 'art class, postcard motif') },
    { id: 'autor', prio: 'B', welle: 2, name: L('Schriftsteller', 'Writer'), wer: ['lesen'], herz: ['kreativ', 'pessimistisch'], alter: [16, 80], ort: ['library', 'cafe'],
      hoehe: 'lesung', auswaerts: 'buchmesse', gipfel: L('Roman über Fogwick im Schaufenster', 'A novel about Fogwick in the shop window'), gruppe: 'zirkel', danach: L('Chronist der Gazette', 'chronicler for the Gazette') },
    { id: 'sterne', prio: 'B', welle: 2, name: L('Sternguckerin', 'Stargazer'), wer: ['natur', 'lesen'], herz: ['nachtaktiv', 'optimistisch'], alter: [9, 80], ort: ['sternwarte', 'park'], braucht: { kapitel: 2 },
      hoehe: 'sternennacht', auswaerts: 'tagung', gipfel: L('Komet trägt einen Fogwick-Namen', 'A comet bears a Fogwick name'), gruppe: 'zirkel', danach: L('Führungen für Gäste', 'tours for visitors') },
    { id: 'tueftler', prio: 'B', welle: 2, name: L('Tüftler', 'Tinkerer'), wer: ['basteln', 'autos'], herz: ['stur', 'kreativ'], alter: [12, 70], ort: ['schreinerei', 'werkstatt', 'landmaschinen'],
      hoehe: 'seifenkisten', auswaerts: 'erfindermesse', gipfel: L('Erfindung hilft der Stadt (1 kleine Dauer-Hilfe)', 'Invention helps the town (1 small lasting perk)'), gruppe: null, danach: L('eigene Werkstatt', 'own workshop') },
    { id: 'kegler', prio: 'B', welle: 2, name: L('Kegel-König', 'Bowling Champ'), sport: 'kegeln', wer: ['kegeln'], herz: ['stur', 'optimistisch'], alter: [18, 75], ort: ['bowling', 'wirtshaus'],
      hoehe: 'ligaabend', auswaerts: 'liga', gipfel: L('Perfektes Spiel, Foto an der Wand', 'Perfect game, photo on the wall'), gruppe: 'verein', danach: L('Stammtisch-Legende', 'regulars\u2019 legend') },
    { id: 'bmx', prio: 'C', welle: 3, name: L('BMX-Kid', 'BMX Kid'), sport: 'bmx', wer: ['sport', 'arcade'], herz: ['ehrgeizig'], achse: ['risikofreudig'], alter: [8, 17], ort: ['bmx', 'skatepark'],
      hoehe: 'rennen', auswaerts: 'rennserie', gipfel: L('Tal-Meister auf zwei Rädern', 'Valley champ on two wheels'), gruppe: 'clique', danach: L('Fahrradladen', 'bike shop') },
    { id: 'gaertner', prio: 'C', welle: 3, name: L('Kürbis-Züchter', 'Pumpkin Grower'), wer: ['natur'], herz: ['stur', 'abergläubisch'], alter: [30, 85], ort: ['feld', 'hofladen', 'schrebergarten'],
      hoehe: 'kuerbiswaage', auswaerts: 'landschau', gipfel: L('Riesenkürbis zu Hollow\u2019s Eve am Hauptplatz', 'Giant pumpkin at the market on Hollow\u2019s Eve'), gruppe: 'verein', danach: L('Saatgut für alle', 'seeds for everyone') },
    { id: 'taenzer', prio: 'C', welle: 3, name: L('Rollschuh-Tänzerin', 'Roller Dancer'), wer: ['tanz'], herz: ['kreativ', 'ehrgeizig'], alter: [8, 30], ort: ['rollschuh', 'disco'],
      hoehe: 'kuer', auswaerts: 'turnier', gipfel: L('Kür zur Spuk-Melodie', 'Routine set to the haunting tune'), gruppe: 'clique', danach: L('Tanzkurs', 'dance class') }
  ];

  // ---------- 5. Höhepunkte (Stadtleben, Größe L „Großer Tag“ – nutzt Fest-Technik: Ziel = Mittelpunkt, act 'fest') ----------
  const HOEHEPUNKTE = {
    heimspiel: { name: L('Heimspiel', 'Home Game'), ort: 'sport', dauerStd: 2, zuschauer: 'plaetze', vorher: 'plakat', danachSieg: 'korso', gaeste: 0.25, ruf: { lebendig: 1, gemuetlich: 0.3 } },
    konzert: { name: L('Konzert', 'Concert'), ort: ['park_musikpavillon', 'square', 'sport'], dauerStd: 2, zuschauer: [40, 150, 400, 1200], abends: 1, gaeste: 0.2, ruf: { lebendig: 1 } },
    wettbewerb: { name: L('Kochwettbewerb', 'Cook-off'), ort: ['square', 'grange'], dauerStd: 3, zuschauer: [40, 120], gaeste: 0.15, ruf: { gemuetlich: 1 } },
    ausstellung: { name: L('Ausstellung', 'Exhibition'), ort: ['library', 'square'], dauerStd: 4, zuschauer: [30, 80], ruf: { schick: 1 } },
    lesung: { name: L('Lesung', 'Reading'), ort: ['library', 'cafe'], dauerStd: 1, zuschauer: [20, 50], abends: 1, ruf: { gemuetlich: 0.6 } },
    sternennacht: { name: L('Sternennacht', 'Night of Stars'), ort: ['sternwarte', 'park'], dauerStd: 2, zuschauer: [30, 120], nachts: 1, laternenAus: 1, ruf: { geheimnisvoll: 1 } },
    seifenkisten: { name: L('Seifenkisten-Rennen', 'Soapbox Derby'), ort: 'strasse_gefaelle', dauerStd: 2, zuschauer: [40, 200], ruf: { fleissig: 0.6, lebendig: 0.4 } },
    ligaabend: { name: L('Liga-Abend', 'League Night'), ort: ['bowling'], dauerStd: 2, zuschauer: [12, 40], abends: 1, drinnen: 1, ruf: { gemuetlich: 0.6 } },
    rennen: { name: L('BMX-Rennen', 'BMX Race'), ort: ['bmx'], dauerStd: 1, zuschauer: [20, 80], ruf: { lebendig: 0.6 } },
    kuerbiswaage: { name: L('Kürbis-Waage', 'Pumpkin Weigh-in'), ort: ['square'], dauerStd: 1, zuschauer: [30, 100], saison: 2, ruf: { gemuetlich: 1 } },
    kuer: { name: L('Rollschuh-Kür', 'Roller Showcase'), ort: ['rollschuh'], dauerStd: 1, zuschauer: [20, 60], abends: 1, ruf: { lebendig: 0.6 } }
  };

  // ---------- 6. Zuschauer-Darstellung (Handy): Ränge sind ein Grafik-Zustand, keine Figuren ----------
  const ZUSCHAUER = {
    fuellStufen: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1],      // 9 gebackene Bilder je Tribünen-Segment und Stil
    frames: 4, frameMs: 250, welleMsJeSegment: 120, animSegmenteMax: 10,
    ersteReihe: 20, farbtupfer: 'lieblingsfarbe', choreo: ['fahnen', 'schals', 'konfetti'],   // vorderste Reihe = echte Figuren; Farben der Menge aus echten Besuchern
    echteLaeuferGleichzeitig: 30,                // Zustrom gestaffelt; wer drin ist, wird nicht mehr gezeichnet
    statistenDraussen: 16, partikelMax: 30, tonNurImBild: true,
    antippen: { liste: 8, text: L('Wer sitzt hier?', 'Who\u2019s sitting here?') },
    grafikNiedrig: { frames: 1, welle: false, flutlichtKegel: false }
  };

  // ---------- 7. Texte (Stapel/Gazette/Akte – nie Toast; {n} Vorname, {t} Team, {o} Ort, {s} Stand) ----------
  const TEXTE = {
    kachel: L('Traum', 'Dream'),
    funke: L('{n} hat einen Traum: {x}.', '{n} has a dream: {x}.'),
    fehltOrt: L('{n} würde gern üben, aber in Fogwick fehlt dafür ein Ort ({b}).', '{n} would love to practice, but Fogwick has no place for it ({b}).'),
    zweifel: L('{n} zweifelt gerade. Ein Freund an der Seite hilft.', '{n} is having doubts. A friend close by helps.'),
    plakat: L('SONNTAG 15 UHR: {t} gegen {o}', 'SUNDAY 3 PM: {t} vs {o}'),
    abfahrt: L('{t} fährt nach {o}. Am Bus wird gewunken.', '{t} is off to {o}. People wave at the bus.'),
    sieg: L('{t} gewinnt {s}! Hup-Korso auf der Main Street.', '{t} win {s}! Honking parade on Main Street.'),
    knapp: L('{s} gegen {o}. Am Bus wartet trotzdem die halbe Straße.', '{s} against {o}. Half the street is waiting at the bus anyway.'),
    verloren: L('{s} in {o}. Am Bus warten Freunde mit einer Thermoskanne.', '{s} in {o}. Friends are waiting at the bus with a thermos.'),
    grosserTag: L('Heute ist {n}s großer Tag.', 'Today is {n}\u2019s big day.'),
    berufung: L('{n} fährt zum Globus-Turnier. Im Wirtshaus läuft der Fernseher.', '{n} is off to the Globe Tournament. The inn has the TV on.'),
    plakette: L('Hier übte {n}. Fogwick, {j}.', '{n} practiced here. Fogwick, {j}.'),
    erbe: L('{n} zeigt {k}, wie es geht.', '{n} is showing {k} how it\u2019s done.'),
    warumKein: L('Niemand zieht es gerade durch. Ein Verein ohne Zugpferd spielt nur zum Spaß.', 'Nobody is seeing it through right now. A club without a driving force just plays for fun.')
  };

  // ---------- Reine Helfer (ohne Spielzugriff, für Tests) ----------
  // Wie gut passt Person p zu Traum t? 0 = gar nicht. p: { age, interests[], herz, achsen[] }
  function passt(p, t) {
    if (!p || p.age < t.alter[0] || p.age > t.alter[1]) return 0;
    let s = 0; for (const i of t.wer) if ((p.interests || []).includes(i)) s += 2;
    if (!s) return 0;
    if ((t.herz || []).includes(p.herz)) s += 2;
    for (const a of t.achse || []) if ((p.achsen || []).includes(a)) s += 1;
    if ((p.achsen || []).includes('zielstrebig')) s += 1;
    return s;
  }
  const stufeVon = xp => { let st = 0; for (const s of STUFEN) if (xp >= s.xp) st = s.st; return st; };
  const plaetze = lv => SPORT_FLAECHE.plaetze[Math.max(1, Math.min(4, lv | 0)) - 1];
  const FL = { sport: SPORT_FLAECHE, eis: EIS_FLAECHE };
  // Liegt auf dem Eis-Gelände gerade Eis? se = Jahreszeit 0–3, frost nur für Natureis (Stufe 1–2) nötig
  const hatEis = (lv, se, frost) => { const z = EIS_FLAECHE.eisZeit[Math.max(1, Math.min(4, lv | 0)) - 1]; return z.includes(se) && (lv >= 3 || !!frost); };
  // Füllbild 0..4 aus Besucherzahl und Stufe
  const fuellBild = (besucher, lv) => { const f = Math.max(0, Math.min(1, besucher / plaetze(lv))); return Math.round(f * (ZUSCHAUER.fuellStufen.length - 1)); };
  // Was steht bei n Feldern und Stufe lv auf dem Gelände?
  const teile = (n, lv, art) => (FL[art] || SPORT_FLAECHE).gross.filter(g => g.ok(n, lv)).map(g => g.k);
  const sportDerSaison = (se, haupt) => SPORT_FLAECHE.saison[se] === 'haupt' ? (haupt || 'fussball') : 'pause';

  const API = { v: 3, SPORT_FLAECHE, EIS_FLAECHE, GLOBUS, hatEis, SPORTARTEN, VERWORFEN, ORTE, LIGA, STUFEN, REGELN, TRAEUME, HOEHEPUNKTE, ZUSCHAUER, TEXTE, passt, stufeVon, plaetze, fuellBild, teile, sportDerSaison };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TALENTE = API;
})(typeof window !== 'undefined' ? window : globalThis);
