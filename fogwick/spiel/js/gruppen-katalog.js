/* Fogwick 1985 – GRUPPEN & VEREINE: Katalog als Daten (eingebunden, Logik in js/gruppen.js). Konzept: work60/Gruppen und Vereine.md
   DEMO: Zeilen mit „// K23“ am Ende (Kapitel 2/3/Endlos) entfernt werkzeug/demo_bauen.sh – darum jede solche Zeile vollständig markieren.
   Baut auf dem Bestand auf: people.js GROUPS (5 Cliquen), p.group, URGES mit group:true, i18n s_grp_*, Akte-Chip (ui.js).
   Die 5 alten IDs bleiben gleich (alte Spielstände laufen weiter). Neu wären nur: S.grp (Register) und p.group2 (Neben-Gruppe).
   Namen: EN = Schild/Original (bleibt auch im deutschen Text englisch), DE = Anzeige im Fließtext. Keine echten Marken.
   Werte sind Probewerte. Interessen/Eigenschaften/Stats/Gebäude-IDs = die aus people.js und sim.js (Stand fogwick_14a). */
(function (root) {
  'use strict';
  const L = (de, en) => ({ de, en });

  // Grenzen (Schutz gegen „zu viel“; maxAktiv zählt nur Vereine mit Schild, lose Cliquen nicht): alles still im Hintergrund, nie ein eigener Knopf oder HUD-Wert
  const CFG = {
    proKopf: 12,          // höchstens 1 aktive Gruppe je 12 Einwohner …
    maxAktiv: [[30, 3], [130, 6], [300, 10], [99999, 14]], // … und Deckel je Stadtgröße
    minClique: 3, minVerein: 6, maxAnteil: 0.2,            // Verein ab 6 Leuten + Treffpunkt; nie mehr als 20 % der Stadt
    maxProPerson: 2,      // 1 Haupt-Gruppe (p.group) + 1 Neben-Gruppe (p.group2)
    gruendungProWoche: 1, // auch beim Laden alter Spielstände: nie alle auf einmal
    einladenRel: 30,      // Mitglieder laden Freunde ein (rel > 30, wie friendsOf)
    treffRel: 6,          // Freundschaft je Treffen (wie nach dem Ritual, Charakter-System 2.4)
    ruhtNachTagen: 48,    // 1 Spieljahr ohne Treffen/unter 3 Leuten → „ruht“ (still, kein Toast)
    briefeProWoche: 1,    // höchstens 1 Vereins-Brief je Spielwoche, zählt in die Postfach-Deckel
    fitMin: 2,            // Mindest-Passung zum Beitreten
  };

  // Treff-Formen = 5 Szenen-Vorlagen für den Stadtleben-Regisseur (Besetzung = echte Mitglieder)
  const FORMEN = {
    runde: { g: 'T', dur: 40, bild: L('Stuhlkreis, Thermoskanne, einer redet', 'Circle of chairs, a thermos, one person talking') },
    probe: { g: 'S', dur: 60, bild: L('Notenständer, Musik im Raum-Ton', 'Music stands, music drifting from the room') },
    ausflug: { g: 'S', dur: 60, bild: L('Gruppe zieht mit Wimpel los und kommt zurück', 'Group sets off with a pennant and returns') },
    einsatz: { g: 'S', dur: 60, bild: L('Arbeitseinsatz: harken, flicken, pflanzen', 'Work crew: raking, fixing, planting') },
    nachtwache: { g: 'T', dur: 40, bild: L('Klappstühle, Fernglas, Taschenlampe mit rotem Tuch', 'Folding chairs, binoculars, a flashlight under a red cloth') },
  };

  // fit: interests/traits zählen je 1 · stats = [von, bis] je 1 · age = Pflicht · jobs/arch je 1
  // ab: pop = Einwohner, b = eines dieser Gebäude steht, flag = Story-Schalter (nie in der Demo sichtbar, wenn Kapitel 2/3)
  const LISTE = [
    // ── Bestand: 5 Cliquen (IDs aus people.js) – wachsen ab 6 Leuten + Treffpunkt von selbst zum Verein mit Schild ──
    { id: 'kegelrunde', alt: 1, art: 'clique', strom: 'arbeiter', ic: 'kegel', name: L('Kegelrunde', 'Thursday Pin Club'), namen: ['Thursday Pin Club', 'The Nine Pins', 'Strike & Spare'],
      kurz: L('Donnerstag ist heilig. Wer fehlt, zahlt die Runde.', 'Thursday is sacred. Whoever misses it buys the round.'),
      treff: ['bowling', 'wirtshaus'], tag: 3, uhr: [18, 22], urge: 'kegelabend', form: 'runde',
      fit: { interests: ['kegeln', 'trinken'], traits: ['gewohnheitstier'], age: [18, 85], arch: ['arbeiter', 'beamter'] }, ab: { pop: 0 },
      wirk: { ruf: { gemuetlich: 0.4 }, umsatzTreff: 1 }, hilft: L('packt beim Fest-Aufbau an', 'lends a hand setting up festivals'), antrag: ['bowling', 'sperrstunde'] },
    { id: 'angelfreunde', alt: 1, art: 'clique', strom: 'landleute', ic: 'angel', name: L('Angelfreunde', 'Mistwater Anglers'), namen: ['Mistwater Anglers', 'The Early Lines', 'Fogwick Rod & Reel'],
      kurz: L('Reden wenig. Der Fisch war immer größer.', 'They say little. The fish was always bigger.'),
      treff: ['see', 'pond', 'lido'], tag: 5, uhr: [14, 20], urge: 'angeln', form: 'ausflug',
      fit: { interests: ['angeln', 'natur', 'ruhe'], traits: ['gelassen', 'fruehaufsteher'], age: [12, 85], arch: ['landwirt', 'rentner'] }, ab: { pop: 0, b: ['see', 'pond'] },
      wirk: { ruf: { gemuetlich: 0.5 } }, hilft: L('hält das Ufer sauber', 'keeps the shore tidy'), antrag: ['steg', 'sauberes_wasser'] },
    { id: 'pixelbande', alt: 1, art: 'clique', strom: 'jugend', ic: 'pixel', name: L('Pixelbande', 'Pixel Gang'), namen: ['Pixel Gang', 'High Score Club', 'The Coin Kids'],
      kurz: L('Drei Buchstaben in der Bestenliste. Mehr braucht man nicht.', 'Three letters on the high-score board. Nothing else matters.'),
      treff: ['spielhalle', 'computers', 'comics', 'kiosk'], tag: 2, uhr: [14, 19], urge: 'highscore', form: 'runde',
      fit: { interests: ['arcade', 'film'], traits: ['abenteuerlustig'], age: [8, 17], arch: ['arcadekid'] }, ab: { pop: 0, b: ['spielhalle', 'kiosk'] },
      wirk: { ruf: { lebendig: 0.5 }, umsatzTreff: 1 }, hilft: L('trägt die Gazette aus', 'delivers the Gazette'), antrag: ['spielhalle', 'jugendtreff'] },
    { id: 'neonclique', alt: 1, art: 'clique', strom: 'jugend', ic: 'neon', name: L('Neon-Clique', 'Neon Clique'), namen: ['Neon Clique', 'The Late Shift', 'Saturday Lights'],
      kurz: L('Samstag ist erst vorbei, wenn Tilda sie heimfährt.', 'Saturday isn’t over until Tilda drives them home.'),
      treff: ['disco', 'rollschuh', 'cafe', 'records'], tag: 5, uhr: [19, 24], urge: 'bummeln', form: 'ausflug',
      fit: { interests: ['tanz', 'musik', 'shopping'], traits: ['nachtaktiv', 'geniesser'], age: [16, 32], arch: ['nachtschwaermer'] }, ab: { pop: 0 },
      wirk: { ruf: { lebendig: 0.8 }, umsatzTreff: 1 }, hilft: L('macht die Musik beim Stadtfest', 'runs the music at the town festival'), antrag: ['disco', 'nachtbus'] },
    { id: 'nachtkreis', alt: 1, art: 'clique', strom: 'nachtvolk', ic: 'mond', name: L('Nachtkreis', 'Night Circle'), namen: ['Night Circle', 'The Quiet Hour', 'Moth Club'],
      kurz: L('Schwarz angezogen, höflich, lesen sich Gedichte vor.', 'Dressed in black, polite, reading poems to each other.'),
      treff: ['friedhof', 'records', 'library'], tag: 6, uhr: [21, 24], urge: 'ritual', form: 'runde',
      fit: { interests: ['duester', 'lesen', 'kunst', 'musik'], traits: ['nachtaktiv', 'vertraeumt'], age: [14, 30], arch: ['gothic', 'kuenstler'] }, ab: { pop: 0, b: ['friedhof'] },
      wirk: { ruf: { geheimnisvoll: 0.8 } }, hilft: L('stellt nachts Kerzen auf vergessene Gräber', 'puts candles on forgotten graves at night'), antrag: ['friedhof_bank', 'keine_sperrnacht'] },

    // ── Neu: Vereine (entstehen aus Interessen + Freundschaften + Treffpunkt) ──
    { id: 'nebelgucker', art: 'verein', strom: 'nachtvolk', ic: 'fernglas', name: L('Die Nebelgucker', 'The Fog Watchers'), namen: ['The Fog Watchers', 'Fogwick Lights Society', 'The Lantern Spotters'],
      kurz: L('Klappstühle, Thermoskanne, ein Heft. Sie schreiben alles auf, was flackert.', 'Folding chairs, a thermos, a notebook. They write down everything that flickers.'),
      treff: ['friedhof', 'bushalt', 'park'], heim: 'grange', tag: 4, uhr: [21, 24], form: 'nachtwache',
      fit: { interests: ['duester', 'lesen', 'klatsch'], traits: ['scharfe_augen', 'fenstergucker', 'nachtaktiv'], stats: { aberglaube: [6, 10], neugier: [6, 10] }, age: [16, 85] },
      ab: { pop: 12, flag: 'flick' }, // Story-Schalter G.S.flags.flick (erstes Laternen-Flackern, story.js flickSlow) – schon in der Demo
      wirk: { ruf: { geheimnisvoll: 1 }, angstDaempfer: 1 }, hilft: L('führt das Sichtungsbuch (Hinweise auf Wilmas Weg)', 'keeps the sightings log (hints at Wilma’s path)'), antrag: ['bank_friedhof', 'laternen_dunkler'], story: 'sichtungsbuch' },
    { id: 'sterngucker', art: 'verein', strom: 'naturfreunde', ic: 'stern', name: L('Sternfreunde vom Hügel', 'Hilltop Stargazers'), namen: ['Hilltop Stargazers', 'The Clear Night Club'], // K23
      kurz: L('Warten auf eine klare Nacht. Im Nebeltal ein Hobby für Geduldige.', 'Waiting for a clear night. In a fog valley, a hobby for the patient.'), // K23
      treff: ['sternwarte'], heim: 'library', tag: 2, uhr: [20, 23], form: 'nachtwache', // K23
      fit: { interests: ['lesen', 'ruhe', 'natur'], traits: ['vertraeumt', 'gelassen'], stats: { neugier: [7, 10] }, age: [10, 85] }, // K23
      ab: { pop: 60, flag: 'sternwarteOffen' }, // erst Kapitel 2 – in der Demo unsichtbar, kein Hinweis darauf // K23
      wirk: { ruf: { geheimnisvoll: 0.4, gemuetlich: 0.3 } }, hilft: L('zeigt Schulklassen den Himmel', 'shows school classes the sky'), antrag: ['laternen_dunkler'] }, // K23
    { id: 'strickrunde', art: 'verein', strom: 'alteingesessene', ic: 'wolle', name: L('Strickrunde', 'Stitch & Chatter'), namen: ['Stitch & Chatter', 'The Purl Girls', 'Stitch & Story'],
      kurz: L('Rosies Runde. Es wird gestrickt, vor allem aber berichtet.', 'Rosie’s circle. There is knitting, but mostly there is news.'),
      treff: ['grange', 'cafe', 'seniorenheim', 'rathaus'], tag: 1, uhr: [14, 17], form: 'runde',
      fit: { interests: ['klatsch', 'basteln', 'ruhe'], traits: ['klatschmaul', 'gewohnheitstier', 'hilfsbereit'], age: [45, 99], arch: ['rentner'] }, ab: { pop: 20 }, fix: ['rosie', 'alma'],
      wirk: { ruf: { gemuetlich: 0.8 }, klatsch: 1 }, hilft: L('strickt Mützen für den Winter (Kälte drückt weniger)', 'knits hats for winter (the cold bites less)'), antrag: ['bank_markt', 'ruhe_mittag'] },
    { id: 'gartenclub', art: 'verein', strom: 'naturfreunde', ic: 'blume', name: L('Gartenclub', 'Fogwick Garden Club'), namen: ['Fogwick Garden Club', 'The Green Thumbs', 'Dahlia Society'],
      kurz: L('Tauschen Ableger und urteilen streng über fremde Hecken.', 'They swap cuttings and judge other people’s hedges severely.'),
      treff: ['florist', 'park', 'orchard', 'baumarkt'], heim: 'grange', tag: 5, uhr: [9, 12], form: 'einsatz',
      fit: { interests: ['natur', 'ruhe', 'basteln'], traits: ['fruehaufsteher', 'gewohnheitstier'], stats: { ordnung: [6, 10] }, age: [25, 99] }, ab: { pop: 30, b: ['park', 'florist', 'orchard'] },
      wirk: { ruf: { gemuetlich: 0.6 }, parkUnterhalt: -0.1 }, hilft: L('pflegt Beete im Park (Unterhalt etwas billiger)', 'tends the park beds (upkeep a little cheaper)'), antrag: ['park', 'schrebergarten', 'kuerbis'] },
    { id: 'feuerwehr', art: 'verein', strom: 'alteingesessene', ic: 'helm', name: L('Freiwillige Feuerwehr', 'Fogwick Volunteer Fire Co.'), namen: ['Fogwick Volunteer Fire Co.'],
      kurz: L('Üben jeden Monat. Danach gibt es Würstel.', 'They drill every month. Sausages afterwards.'),
      treff: ['fireshed', 'feuerwehr'], tag: 0, uhr: [18, 21], form: 'einsatz',
      fit: { interests: ['sport', 'autos', 'basteln'], traits: ['hilfsbereit', 'pflichtbewusst', 'draufgaenger'], stats: { mut: [6, 10] }, age: [16, 60] }, ab: { pop: 30, b: ['fireshed', 'feuerwehr'] },
      wirk: { ruf: { fleissig: 0.6 }, dienst: 'feuerwehr' }, hilft: L('räumt nach Sturm auf, Löschhütte wirkt weiter', 'cleans up after storms, the fire shed reaches farther'), antrag: ['feuerwehr_ausbau', 'fest_umzug'] },
    { id: 'chor', art: 'verein', strom: 'alteingesessene', ic: 'note', name: L('Talchor', 'The Valley Voices'), namen: ['The Valley Voices', 'Chapel Lane Choir'],
      kurz: L('Vierstimmig geplant. Meistens zweieinhalb.', 'Four parts on paper. Usually two and a half.'),
      treff: ['chapel', 'grange', 'schule'], tag: 2, uhr: [18, 20], form: 'probe',
      fit: { interests: ['musik', 'klatsch'], traits: ['treu', 'gewohnheitstier', 'romantisch'], stats: { gesellig: [6, 10] }, age: [14, 99] }, ab: { pop: 40, b: ['chapel', 'grange'] },
      wirk: { ruf: { gemuetlich: 0.5 }, fest: 'lied' }, hilft: L('singt bei Hochzeiten und Festen', 'sings at weddings and festivals'), antrag: ['kapelle_ausbau'] },
    { id: 'lesekreis', art: 'verein', strom: 'alteingesessene', ic: 'buch', name: L('Lesekreis', 'The Page Turners'), namen: ['The Page Turners', 'Chapter & Cake'],
      kurz: L('Ein Buch im Monat. Der Kuchen wird gründlicher besprochen.', 'One book a month. The cake gets the more thorough review.'),
      treff: ['library', 'cafe'], heim: 'grange', tag: 3, uhr: [16, 18], form: 'runde',
      fit: { interests: ['lesen', 'kunst', 'essen'], traits: ['vertraeumt', 'geniesser', 'eigenbroetler'], age: [16, 99] }, ab: { pop: 40, b: ['library', 'cafe'] },
      wirk: { ruf: { gemuetlich: 0.4 }, umsatzTreff: 1 }, hilft: L('liest im Kindergarten vor', 'reads aloud at the kindergarten'), antrag: ['library', 'buecherspende'] },
    { id: 'eltern', art: 'verein', strom: 'alteingesessene', ic: 'ranzen', name: L('Eltern-Initiative', 'Schoolyard Parents'), namen: ['Schoolyard Parents', 'Fogwick PTA'],
      kurz: L('Backen für alles. Kämpfen für den Zebrastreifen.', 'They bake for everything. They fight for the crosswalk.'),
      treff: ['schule', 'kindergarten', 'spielplatz'], heim: 'grange', tag: 1, uhr: [18, 20], form: 'runde',
      fit: { traits: ['hilfsbereit', 'pflichtbewusst'], stats: { herz: [6, 10] }, age: [22, 55], braucht: 'kind' }, ab: { pop: 60, b: ['schule', 'kindergarten'] },
      wirk: { ruf: { gemuetlich: 0.4 } }, hilft: L('Schulweg-Lotsen am Morgen', 'crossing guard duty in the morning'), antrag: ['spielplatz', 'zebrastreifen', 'kindergarten'] },
    { id: 'waldfreunde', art: 'verein', strom: 'naturfreunde', ic: 'tanne', name: L('Waldfreunde', 'Friends of the Woods'), namen: ['Friends of the Woods', 'Hangwood Ramblers'],
      kurz: L('Wandern sonntags. Zählen dabei die Bäume nach.', 'They hike on Sundays and count the trees while they’re at it.'),
      treff: ['pine', 'park'], heim: 'grange', tag: 6, uhr: [9, 13], form: 'ausflug',
      fit: { interests: ['natur', 'tiere', 'sport', 'kunst'], traits: ['tierlieb', 'abenteuerlustig'], age: [10, 85] }, ab: { pop: 60, braucht: 'forst' },
      wirk: { ruf: { gemuetlich: 0.4 } }, hilft: L('pflanzt Setzlinge am Waldrand', 'plants saplings at the forest edge'), antrag: ['save_the_woods', 'schutzgebiet', 'waldlehrpfad'] },
    { id: 'tueftler', art: 'verein', strom: 'arbeiter', ic: 'zange', name: L('Tüftler-Schuppen', 'The Fix-It Shed'), namen: ['The Fix-It Shed', 'Spare Parts Club'],
      kurz: L('Nichts wird weggeworfen. Irgendwer hat das passende Teil.', 'Nothing gets thrown away. Somebody has the right part.'),
      treff: ['baumarkt', 'werkstatt', 'schreinerei', 'landmaschinen'], heim: 'grange', tag: 5, uhr: [14, 18], form: 'einsatz',
      fit: { interests: ['basteln', 'autos'], traits: ['geizig', 'hilfsbereit', 'gewohnheitstier'], stats: { fleiss: [6, 10] }, age: [14, 85] }, ab: { pop: 60, b: ['baumarkt', 'werkstatt', 'schreinerei'] },
      wirk: { ruf: { fleissig: 0.6 }, reparatur: 'langsam_gratis' }, hilft: L('flickt Laternen und Bänke: gratis, aber gemächlich', 'fixes lamps and benches: free, but in no hurry'), antrag: ['werkstatt', 'baumarkt'] },
    { id: 'rollcrew', art: 'verein', strom: 'jugend', ic: 'brett', name: L('Bordstein-Crew', 'The Curb Kids'), namen: ['The Curb Kids', 'Ramp Rats', 'Fogwick Freewheelers'],
      kurz: L('Aufgeschlagene Knie als Mitgliedsausweis.', 'Skinned knees are the membership card.'),
      treff: ['skatepark', 'bmx', 'rollschuh', 'hangout'], tag: 4, uhr: [15, 19], form: 'ausflug',
      fit: { interests: ['sport', 'musik', 'arcade'], traits: ['draufgaenger', 'abenteuerlustig', 'rebell'], age: [9, 22] }, ab: { pop: 60, b: ['skatepark', 'bmx', 'rollschuh'] },
      wirk: { ruf: { lebendig: 0.7 } }, hilft: L('zeigt beim Fest Kunststücke', 'does a trick show at festivals'), antrag: ['skatepark', 'jugendtreff'] },
    { id: 'sport', art: 'verein', strom: 'arbeiter', ic: 'ball', name: L('Sportverein „Fogwick Foxes“', 'Fogwick Foxes'), namen: ['Fogwick Foxes', 'Valley Rovers'],
      kurz: L('Gewinnen selten. Feiern trotzdem.', 'They rarely win. They celebrate anyway.'),
      treff: ['sportsground', 'lido'], tag: 5, uhr: [15, 18], form: 'ausflug',
      fit: { interests: ['sport', 'trinken', 'essen'], traits: ['pflichtbewusst', 'abenteuerlustig'], stats: { gesellig: [6, 10] }, age: [8, 50], arch: ['sportler', 'arbeiter'] }, ab: { pop: 80, b: ['sportsground'] },
      wirk: { ruf: { lebendig: 0.6 }, umsatzTreff: 1 }, hilft: L('Spieltag füllt Imbiss und Wirtshaus', 'game day fills the snack stand and the tavern'), antrag: ['sportsground_ausbau', 'flutlicht'] },
    { id: 'hofrunde', art: 'verein', strom: 'landleute', ic: 'aehre', name: L('Hofrunde', 'Valley Growers'), namen: ['Valley Growers', 'The Furrow Club'],
      kurz: L('Hugos Runde. Es geht ums Wetter. Immer.', 'Hugo’s crowd. It’s about the weather. Always.'),
      treff: ['farmstand', 'landmaschinen', 'wirtshaus'], heim: 'grange', tag: 0, uhr: [19, 22], form: 'runde',
      fit: { interests: ['tiere', 'natur', 'trinken'], traits: ['fruehaufsteher', 'gewohnheitstier'], age: [18, 85], arch: ['landwirt'], jobs: ['hof', 'huehner', 'dairyfarm', 'orchard'] }, ab: { pop: 60, b: ['hof', 'dairyfarm'] }, fix: ['hugo'],
      wirk: { ruf: { fleissig: 0.5 }, fest: 'stand' }, hilft: L('beliefert den Wochenmarkt, richtet den Kürbis-Wettbewerb aus', 'supplies the weekly market, runs the pumpkin contest'), antrag: ['wochenmarkt', 'feldweg'] },
    { id: 'kaufleute', art: 'verein', strom: 'geschaeftsleute', ic: 'kasse', name: L('Kaufleute der Main Street', 'Main Street Merchants'), namen: ['Main Street Merchants', 'Fogwick Shopkeepers’ Table'],
      kurz: L('Frühstücken einmal im Monat und reden über Schaufenster.', 'Breakfast once a month, shop windows on the agenda.'),
      treff: ['cafe', 'diner', 'sparkasse', 'bank'], heim: 'grange', tag: 0, uhr: [7, 9], form: 'runde',
      fit: { interests: ['shopping', 'essen', 'klatsch'], traits: ['pflichtbewusst', 'geizig'], stats: { fleiss: [7, 10] }, age: [25, 75], arch: ['ladenbesitzer', 'wohlhabend'], braucht: 'paechter' }, ab: { pop: 100 },
      wirk: { ruf: { fleissig: 0.5 }, fest: 'zuschuss' }, hilft: L('zahlt die Lichterketten zum Winterfest', 'pays for the string lights at the winter fair'), antrag: ['parken', 'ladenzeiten', 'fest_zuschuss'] },
    { id: 'werkskapelle', art: 'verein', strom: 'arbeiter', ic: 'horn', name: L('Werkskapelle', 'Hollow Works Brass Band'), namen: ['Hollow Works Brass Band'], // K23
      kurz: L('1958 Dritter von dreien. Der Ehrgeiz ist geblieben.', 'Third of three in 1958. The ambition remains.'), // K23
      treff: ['grange', 'wirtshaus'], tag: 3, uhr: [19, 21], form: 'probe', // K23
      fit: { interests: ['musik', 'trinken', 'kegeln'], traits: ['treu', 'gewohnheitstier'], age: [14, 85], arch: ['arbeiter'] }, ab: { pop: 200, flag: 'k3Kapelle' }, fix: ['victor'], // nur Vollversion, Kapitel 3 Akt 2 // K23
      wirk: { ruf: { lebendig: 0.5, fleissig: 0.3 }, fest: 'umzug' }, hilft: L('spielt Ständchen und führt den Festumzug an', 'plays serenades and leads the festival parade'), antrag: ['proberaum'] }, // K23
  ];

  // Sichtungsbuch der Nebelgucker: Einträge je Story-Stand (ab). Die Demo kennt nur k1*. Jeder Eintrag sagt nur, was man
  // zu diesem Zeitpunkt ohnehin sehen kann – ein Hinweisgeber, nie eine Auflösung. {m} = ein echtes Mitglied.
  const SICHTUNGEN = [
    { ab: 'k1a', t: L('22:10. Die Laterne an der Haltestelle flackert. Kein Wind. {m} hat mitgezählt: elfmal.', '10:10 pm. The lamp at the bus stop flickers. No wind. {m} counted: eleven times.') },
    { ab: 'k1b', t: L('22:40, am Friedhof. Jemand geht am Zaun entlang, sehr leise. {m} sagt: eine Katze. Es war keine Katze.', '10:40 pm, by the graveyard. Someone walks along the fence, very quietly. {m} says: a cat. It was not a cat.') },
    { ab: 'k1b', t: L('Drei Nächte, derselbe Weg: altes Hotel, Friedhof, Haltestelle. Wir haben einen Klappstuhl dazugestellt.', 'Three nights, the same path: old hotel, graveyard, bus stop. We have put out one more folding chair.') },
    { ab: 'k1c', t: L('Ein kleines Licht an der Haltestelle. Die Gestalt bleibt darin stehen. Wir sind auch geblieben. Niemand hat geredet.', 'A small light at the bus stop. The figure stays inside it. So did we. Nobody spoke.') },
    { ab: 'k2a', t: L('21:40. Licht oben am Hügel. Der Strahl reicht nur bis zum Waldrand. Im Tal sagt man, früher ging er weiter.', '9:40 pm. A light up on the hill. The beam only reaches the edge of the woods. In the valley they say it used to go farther.') }, // K23
    { ab: 'k2z', t: L('Lantern Night. Der Strahl reicht bis zum Bahnsteig. Im Heft steht heute nur ein Wort: „Endlich.“', 'Lantern Night. The beam reaches the platform. Tonight the log holds one word: “Finally.”') }, // K23
    { ab: 'k2z', t: L('Nachtrag: Im Osten hat etwas zurückgeblinkt. Dreimal. {m} will es nicht gewesen sein.', 'Addendum: something blinked back in the east. Three times. {m} insists it wasn’t them.') }, // K23
    { ab: 'k3fall4', t: L('5:58, Werkstor. Jeden Morgen derselbe Mann. Kein Spuk. Nur pünktlicher als wir.', '5:58 am, the works gate. The same man every morning. No haunting. Just more punctual than us.') }, // K23
    { ab: 'k3z', t: L('21:40. Der Abendzug. Wir haben jetzt nichts mehr zu beobachten. Wir treffen uns trotzdem.', '9:40 pm. The evening train. We now have nothing left to watch for. We are meeting anyway.') }, // K23
    { ab: 'k3z', t: L('Neues Ehrenmitglied: Miss Wilma, Zimmer 13. Sie findet, wir schauen in die falsche Richtung.', 'New honorary member: Miss Wilma, Room 13. She feels we have been looking the wrong way.') }, // K23
    { ab: 'endlos', t: L('Ruhige Nacht. Tee war gut. {m} hat einen Igel gesehen. Zählt nicht, kommt aber ins Heft.', 'Quiet night. Coffee was good. {m} saw a raccoon. Doesn’t count, goes in the log anyway.') }, // K23
    { ab: 'endlos', t: L('Eine Schaukel hat sich bewegt. {m} hat „Guten Abend“ gesagt. Sicher ist sicher.', 'A swing moved. {m} said “good evening”. Better safe than sorry.') }, // K23
  ];

  // Texte für Postfach, Stapel, Akte, Finder (Platzhalter: {g} Gruppe, {n} Zahl, {f} Person, {o} Ort, {name} Spieler höchstens 1×)
  const TEXTE = {
    rosieErste: L('Die Leute tun sich zusammen, {name}. Ein gutes Zeichen: Niemand gründet einen Verein in einem Ort, den er verlassen will.', 'People are teaming up, {name}. A good sign: nobody starts a club in a town they mean to leave.'),
    gruendung: L('Neu im Tal: {g}. {n} Leute, Treffpunkt {o}.', 'New in the valley: {g}. {n} people, meeting at {o}.'),
    schild: L('{g} · Est. {n}', '{g} · Est. {n}'),
    wirdVerein: L('{g} hat jetzt ein Schild an der Tür.', '{g} now has a sign on the door.'),
    akteZeile: L('Mitglied: {g}', 'Member of {g}'),
    akteSeit: L('dabei seit {n}', 'member since {n}'),
    naechstes: L('Nächstes Treffen: {o}', 'Next meeting: {o}'),
    hausZeile: L('Treffpunkt von: {g}', 'Meeting place of: {g}'),
    heimatlos: L('{g} sucht einen Treffpunkt und trifft sich solange im Park.', '{g} is looking for a place to meet. The park will do for now.'),
    ruht: L('{g} ruht. Das Schild bleibt hängen.', '{g} is dormant. The sign stays up.'),
    warumDabei: L('passt, weil: {o}', 'fits because: {o}'),
    antragKopf: L('{g} bittet ({n} Mitglieder)', '{g} asks ({n} members)'),
    wunschBuendel: L('{n} Mitglieder von {g} wünschen sich: {o}', '{n} members of {g} would like: {o}'),
    hilfe: L('{g} hilft: {o}', '{g} is helping: {o}'),
    wimpel: L('Wimpelwand: {n} Vereine', 'Pennant wall: {n} clubs'),
    register: L('Idas Vereinsregister', 'Ida’s club register'),
    k3Platz: L('{n} Schilder auf dem Platz. Als du kamst, gab es hier eine Kegelrunde.', '{n} banners on the square. When you arrived, there was one bowling night.'), // K23
    kapelle: L('Die Werkskapelle zählt jetzt {n}. Dritter Platz ist ihnen weiterhin sicher.', 'The works band now numbers {n}. Third place remains safely theirs.'), // K23
  };

  // Passung einer Person zu einer Gruppe (reine Funktion, braucht nur p.interests/traits/stats/age/arch/job)
  function fitOf(p, g) {
    const f = g.fit || {}, a = f.age;
    if (a && (p.age < a[0] || p.age > a[1])) return 0;
    let n = 0;
    for (const i of f.interests || []) if ((p.interests || []).includes(i)) n++;
    for (const t of f.traits || []) if ((p.traits || []).includes(t)) n++;
    for (const k in f.stats || {}) { const v = (p.stats || {})[k]; if (v >= f.stats[k][0] && v <= f.stats[k][1]) n++; }
    if ((f.arch || []).includes(p.arch)) n++;
    if ((f.jobs || []).includes(p.job)) n++;
    return n;
  }
  const maxAktiv = pop => { let m = 0; for (const [bis, n] of CFG.maxAktiv) { m = n; if (pop <= bis) break; } return Math.min(m, Math.floor(pop / CFG.proKopf)); };
  const byId = id => LISTE.find(g => g.id === id) || null;

  const K = { v: 1, CFG, FORMEN, LISTE, SICHTUNGEN, TEXTE, fitOf, maxAktiv, byId };
  if (typeof module !== 'undefined' && module.exports) module.exports = K; else root.GRUPPEN_KATALOG = K;

  // Selbstprüfung: node gruppen-katalog.js
  if (typeof require !== 'undefined' && typeof module !== 'undefined' && require.main === module) {
    const err = [], ids = new Set(), two = (o, w) => { if (!o || !o.de || !o.en) err.push('DE/EN fehlt: ' + w); else if (/'/.test(o.de + o.en)) err.push('gerader Apostroph: ' + w); };
    for (const g of LISTE) { if (ids.has(g.id)) err.push('doppelt: ' + g.id); ids.add(g.id); two(g.name, g.id + '.name'); two(g.kurz, g.id + '.kurz'); two(g.hilft, g.id + '.hilft');
      if (!FORMEN[g.form]) err.push('Form fehlt: ' + g.id); if (!g.treff || !g.treff.length) err.push('Treff fehlt: ' + g.id); if (g.namen[0] !== g.name.en) err.push('Schildname ≠ namen[0]: ' + g.id); }
    SICHTUNGEN.forEach((s, i) => two(s.t, 'sichtung ' + i)); for (const k in TEXTE) two(TEXTE[k], 'text ' + k); for (const k in FORMEN) two(FORMEN[k].bild, 'form ' + k);
    const p = { age: 68, interests: ['klatsch', 'ruhe'], traits: ['klatschmaul'], stats: { aberglaube: 7, neugier: 7 }, arch: 'rentner' };
    if (fitOf(p, byId('strickrunde')) < 3 || fitOf(p, byId('pixelbande')) !== 0) err.push('fitOf');
    if (maxAktiv(30) !== 2 || maxAktiv(130) !== 6 || maxAktiv(5000) !== 14) err.push('maxAktiv ' + [maxAktiv(30), maxAktiv(130), maxAktiv(5000)]);
    console.log(err.length ? 'FEHLER\n' + err.join('\n') : 'ok: ' + LISTE.length + ' Gruppen, ' + SICHTUNGEN.length + ' Sichtungen, ' + Object.keys(TEXTE).length + ' Texte');
    if (err.length) process.exit(1);
  }
})(typeof window !== 'undefined' ? window : globalThis);
