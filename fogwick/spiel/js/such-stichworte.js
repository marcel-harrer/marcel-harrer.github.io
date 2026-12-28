// such-stichworte.js – Such-Stichwörter DE + EN für alle Gebäude und Flächen (Bau-Menü + Finder) // SUCHE
// Zusätzlich zu den echten Namen aus i18n (alle Stufen-Namen kommen automatisch dazu).
// Suche: ohne Groß/Klein, ä = ae = a, ß = ss, Teilwörter, 1 Tippfehler erlaubt (ab 4 Buchstaben).
// Funktionen ohne eigenes Gebäude (Kredit, Steuern, Kasse) → Treffer „Kredit → Bank öffnen“.
(() => {
  const SYN = {
    // Wohnen
    wohnwagen: 'wohnwagen camper caravan trailer trailerpark wohnmobil mobilheim wohnen haus',
    huette: 'hütte holzhütte blockhaus blockhütte cabin hut log wohnen haus',
    siedlung: 'siedlung siedlungshaus mietshaus mietwohnung wohnblock tenement apartment flat wohnung wohnen haus',
    studentenheim: 'student studenten studentenbude studentenheim wg wohngemeinschaft dorm digs uni wohnen',
    seniorenheim: 'senioren seniorenheim seniorenhaus altersheim altenheim pflegeheim rentner oma opa senior retirement elderly nursing home wohnen',
    bungalow: 'bungalow flachdach einfamilienhaus eigenheim house home wohnen haus',
    reihenhaus: 'reihenhaus row rowhouse townhouse terrace terraced wohnen haus',
    apartments: 'mehrfamilienhaus wohnhaus wohnblock mietshaus wohnung wohnungen hochhaus apartment apartments flats block wohnen haus',
    villa: 'villa pool swimmingpool schwimmbecken luxus reich luxury mansion rich wohnen haus',
    // Bauernhof
    hof: 'hof bauernhof bauer bäuerin landwirt landwirtschaft farm farmer barn scheune kuhstall stall milchhof kühe kuh rinder dairy cows cattle',   /* 32-HOF: Kuhstall → Hof + Weide */
    feld: 'feld acker getreide weizen korn mais ernte field fields crop crops wheat corn harvest fläche',
    huehner: 'hühner huhn hühnerhof hühnerstall eier hen hens chicken chickens eggs coop',
    muehle: 'mühle windmühle mehl müller mill windmill flour',
    molkerei: 'molkerei hofmolkerei milch käse butter dairy milk cheese creamery',
    landmaschinen: 'landmaschinen traktor trecker mähdrescher tractor machinery dealer farm equipment',
    orchard: 'obstgarten obst apfel äpfel birnen obstbäume streuobst orchard fruit apples',
    weide: 'weide wiese koppel schafe schaf kühe kuh kuhweide schafweide kuhstall herde tiere vieh rinder wolle milch pasture meadow paddock grazing sheep cows cow herd cattle livestock fläche',   /* 32-HOF */
    // Läden
    kiosk: 'kiosk zeitung zeitungen zeitschrift zeitschriften trafik tabak zigaretten newsstand news newspaper magazine magazines',
    gemischt: 'gemischtwaren gemischtwarenladen krämer greißler greissler tante emma dorfladen general store corner shop laden',
    baeckerei: 'bäcker bäckerei brot semmel semmeln brötchen kuchen gebäck bakery bread baker bun buns cake pastry',
    metzgerei: 'metzger metzgerei fleischer fleischerei fleischhauer fleisch wurst butcher meat sausage',
    supermarkt: 'supermarkt kaufladen lebensmittel einkaufen markt laden mart grocery groceries supermarket food store',
    baumarkt: 'baumarkt garten gartencenter werkzeug heimwerker diy hardware garden tools',
    moebelhaus: 'möbel möbelhaus möbelladen sofa schrank einrichtung furniture',
    videothek: 'video videothek videoverleih film filme kassette kassetten vhs verleih ausleihen rental tape tapes movie movies',
    grossmarkt: 'großmarkt grossmarkt grosshandel großhandel lager wholesale wholesaler warehouse',
    farmstand: 'hofladen bauernladen direktvermarkter gemüse obst farm stand farmstand produce',
    florist: 'blumen blumenladen floristin florist blumenstrauß strauß flowers flower shop bouquet',
    pharmacy: 'apotheke apotheker medikamente tabletten medizin pharmacy chemist drugstore medicine pills',
    records: 'platten plattenladen schallplatten schallplatte musik vinyl lp record records music shop',
    comics: 'comic comics comicladen heft hefte comic shop comic book',
    computers: 'computer heimcomputer pc rechner elektronik spiele home computer electronics',
    photo: 'foto fotos photo photos fotoladen fotolabor kamera film entwickeln one hour photo camera',
    // Essen
    imbiss: 'imbiss imbissbude würstel würstchen bratwurst pommes burger fastfood snack stand fries essen',
    eisdiele: 'eis eisdiele eiswagen eiscafe ice cream icecream gelato essen',
    cafe: 'café cafe kaffee kaffeehaus konditorei kuchen coffee coffeehouse essen',
    wirtshaus: 'wirtshaus gasthaus gasthof gaststätte kneipe beisl bar pub lokal restaurant bier inn tavern beer essen',
    pizzeria: 'pizza pizzeria italiener italienisch pasta nudeln italian essen restaurant',
    diner: 'diner restaurant burger milkshake schnellrestaurant american essen',
    // Freizeit
    rollschuh: 'rollschuh rollschuhe rollschuhplatz rollschuhbahn rollerskates roller rink skates skating',
    minigolf: 'minigolf golf mini putt crazy golf',
    spielhalle: 'spielhalle automaten spielautomat spielautomaten arcade games videospiele video games flipper pinball',
    kino: 'kino autokino film filme lichtspiele drive-in drivein cinema movie movies theater theatre',
    disco: 'disco diskothek tanzschuppen tanzen tanz club nachtclub party dance dancing nightclub',
    bowling: 'kegelbahn kegeln kegel bowling bowlingbahn skittle skittles alley',
    sportsground: 'sportplatz fußball fussball fußballplatz stadion sport sports ground football soccer pitch field',
    bmx: 'bmx fahrrad fahrräder rad radbahn dirt bike bikes bicycle track',
    skatepark: 'skatepark skaten skateboard rampe halfpipe skate park',
    lido: 'freibad schwimmbad bad schwimmen baden pool becken lido swimming swim outdoor pool',
    // Dienste / Betriebe
    spedition: 'spedition fuhrhof lkw laster lastwagen transport haulage truck trucks lorry freight',
    autohaendler: 'autohändler autohaus gebrauchtwagen gebrauchtwagenplatz auto autos car cars dealer used car lot',
    werkstatt: 'werkstatt autowerkstatt garage mechaniker reparatur reparieren schrauber auto mechanic repair garage tinkerer',
    taxi: 'taxi taxistand taxler cab taxi rank',
    tankstelle: 'tanke tankstelle benzin sprit diesel tanken gas station petrol fuel',
    waschsalon: 'waschsalon wäscherei waschen wäsche waschmaschine laundromat laundry wash',
    salon: 'friseur frisör friseurin frisur haare haarschnitt salon hair hairdresser barber haircut',
    vet: 'tierarzt tierärztin tierklinik tiere haustier vet veterinarian animal doctor pets',
    carwash: 'waschstraße waschanlage autowäsche auto waschen car wash carwash',
    motel: 'motel hotel pension gasthof übernachten zimmer touristen gäste inn lodging rooms tourists',
    handwerk: 'handwerk handwerker elektriker installateur klempner elektro strom wasser rohre reparatur plumber plumbing electrician electric repair',
    // Öffentlich
    polizei: 'polizei polizist polizistin polizeiposten polizeistation sheriff wache gendarm gendarmerie police cop cops station',
    arzt: 'arzt ärztin doktor doc praxis arztpraxis krankenhaus spital klinik kranke krank gesundheit hospital doctor clinic medic health nurse',
    feuerwehr: 'feuerwehr feuer löschhütte löschen brand brandschutz fire firefighters firehouse fire station brigade',
    fireshed: 'spritzenhaus feuerwehr feuer feuerwehrhaus löschen brand fire shed firehouse fire station firefighters engine',
    sparkasse: 'bank sparkasse sparen ersparnis erspartes geld kredit kredite darlehen konto zinsen zins schulden finanzen savings saving money loan loans credit finance interest account',
    park: 'park grünanlage grünfläche wiese rasen garten stadtpark garden green fläche',
    spielplatz: 'spielplatz schaukel rutsche sandkasten kinder playground swing slide kids children',
    kindergarten: 'kindergarten kita kinder krippe kinderkrippe nursery preschool kids',
    schule: 'schule volksschule grundschule lehrer lehrerin schüler unterricht school primary teacher pupils',
    friedhof: 'friedhof grab gräber grabstein beerdigung graveyard cemetery grave',
    postoffice: 'post postamt postler briefe brief pakete paket briefkasten post office mail letters parcel',
    square: 'kleiner stadtplatz platz treffpunkt zentrum little town square plaza centre center',
    library: 'bücherei bibliothek bücher buch lesen library books book reading',
    chapel: 'kapelle kirche gottesdienst pfarrer chapel church',
    grange: 'gemeindesaal saal versammlung festsaal veranstaltung grange hall community hall',
    hangout: 'jugendzentrum jugendtreff jugend jugendliche treffpunkt teenager youth club hangout teens',
    marktfl: 'hauptplatz marktplatz dorfplatz stadtplatz platz zentrum main square market square town square plaza wochenmarkt markt marktstände marktstand bauernmarkt flohmarkt stände market stalls stall fläche',
    bauhof: 'bauhof gemeindebauhof straßenmeisterei schneeräumung streudienst gemeinde reparatur works yard municipal',
    rathaus: 'rathaus bürgermeister bürgermeisterin rosie gemeinde gemeindeamt amt town hall mayor city council',
    bushalt: 'bus bushaltestelle haltestelle busstop bus stop',
    // Industrie
    saegewerk: 'sägewerk säge holz bretter balken sawmill lumber wood timber',
    schreinerei: 'schreinerei tischlerei schreiner tischler holzwerkstatt carpenter joinery woodshop workshop',
    steinbruch: 'steinbruch steine stein kies quarry stone rock gravel',
    baufirma: 'baufirma bauhof bau baustelle bauarbeiter baumeister builder builders construction yard',
    // Wege
    road_street: 'straße strasse weg asphalt fahrbahn road street',
    road_dirt: 'feldweg weg schotter pfad trampelpfad dirt path track road',
    road_cross: 'zebrastreifen fußgänger übergang zebra crossing pedestrian crosswalk',
    road_remove: 'weg entfernen straße abreißen löschen abriss remove path delete road demolish',
    // Land / Natur
    pine: 'tanne nadelbaum fichte baum bäume fir tree pine conifer',
    bush: 'busch strauch hecke gebüsch bush shrub hedge',
    rock: 'felsen fels stein brocken findling boulder rock stone',
    pond: 'teich weiher see wasser tümpel pond lake water',
    deko_ab: 'deko dekoration entfernen löschen abreißen weg bank laterne beet remove delete decoration',
    fl_ab: 'fläche platz pflaster park feld weide entfernen löschen abreißen remove delete area paving',   // 42-FLAECHE
    water_fill: 'teich see entfernen zuschütten wasser weg bach füllen erde fill water remove',   // 29-WASSER
    forst: 'forst wald bäume holz forest woodland woods trees fläche',
    // Deko
    bank: 'parkbank sitzbank bank sitzen bench seat',
    flowers: 'blumenbeet beet blumen flower bed flowers',
    lamp: 'laterne straßenlaterne lampe licht beleuchtung street lamp lamp light lamppost',
    brunnen: 'brunnen springbrunnen wasser fountain well',
    baum: 'laubbaum baum bäume eiche linde tree trees leafy oak',
    phonebox: 'telefonzelle telefon anrufen telefonhäuschen phone box telephone booth call',
  };
  // Funktionen ohne eigenes Gebäude → Fenster öffnen
  const FN = [
    { w: 'läden laden geschäfte betriebe firmen statistik übersicht überblick gewinn umsatz auslastung kunden lieferkette ware shops businesses stats statistics overview profit customers supply', de: 'Läden-Übersicht öffnen', en: 'Open shop overview', go: () => window.ui && ui.laeden && ui.laeden() },   // LADEN
    { w: 'kredit kredite darlehen stadtkredit zinsen zins zinssatz schulden ausleihen leihen sparzinsen loan loans credit borrow debt interest', de: 'Kredit & Zinsen → Bank öffnen', en: 'Loan & interest → open bank', go: () => window.ui && ui.bank && ui.bank() },
    { w: 'steuer steuern abgaben grundsteuer gewerbesteuer tax taxes', de: 'Steuern → Kasse öffnen', en: 'Taxes → open cash book', go: () => window.ui && ui.finance && ui.finance('tax') },
    { w: 'kasse finanzen bilanz einnahmen ausgaben haushalt budget finance finances balance income expenses', de: 'Einnahmen & Ausgaben → Kasse öffnen', en: 'Income & costs → open cash book', go: () => window.ui && ui.finance && ui.finance('bal') },
  ];
  // ä = ae = a, ß = ss, ohne Akzente, nur a-z0-9
  const norm = s => String(s || '').toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’'`´]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
  const words = s => norm(s).split(/\s+/).filter(Boolean);
  // höchstens 1 Fehler (ersetzt, fehlt, zu viel, zwei vertauscht)?
  function near1(a, b) {
    if (a === b) return true; const la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false;
    if (la === lb) { let i = 0; while (i < la && a[i] === b[i]) i++; if (a.slice(i + 1) === b.slice(i + 1)) return true; return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2); }
    const [s, l] = la < lb ? [a, b] : [b, a]; let i = 0; while (i < s.length && s[i] === l[i]) i++; return s.slice(i) === l.slice(i + 1);
  }
  // Güte eines Suchworts gegen eine Wortliste: 4 genau, 3 Wortanfang, 2 enthalten, 1 Tippfehler, 0 nichts
  function wordScore(w, toks) {
    let best = 0;
    for (const s of toks) {
      if (s === w) return 4;
      if (s.startsWith(w)) { best = 3; continue; }
      if (best < 2 && w.length >= 3 && s.includes(w)) best = 2;
      if (best < 1 && w.length >= 4 && (near1(w, s) || (w.length >= 5 && s.length > w.length && near1(w, s.slice(0, w.length))))) best = 1;
    }
    return best;
  }
  // Gesamtgüte (alle Suchwörter müssen treffen), 0 = kein Treffer
  function score(q, toks) { const ws = words(q); if (!ws.length) return 0; let t = 0; for (const w of ws) { const b = wordScore(w, toks); if (!b) return 0; t += b; } return t; }
  const I = () => window.I18N || {};
  const cache = {};
  // alle Such-Wörter eines Gebäudes (Namen DE+EN aller Stufen, id, Stichwörter)
  function tokens(id) {
    if (cache[id]) return cache[id]; let w = id.replace(/_/g, ' ') + ' ' + (SYN[id] || '');
    for (const l of ['de', 'en']) for (const p of ['s_b_', 'b_', 'w_b_', 'u_b_']) { const v = (I()[l] || {})[p + id]; if (v) w += ' ' + v; }
    const d = window.G && G.BDEF && G.BDEF[id]; if (d && d.lvs) for (let i = 1; i <= d.lvs.length; i++) for (const l of ['de', 'en']) { const v = (I()[l] || {})['s_b_' + id + '_' + i]; if (v) w += ' ' + v; }
    return (cache[id] = [...new Set(words(w))]);
  }
  // Gebäude-ids nach Güte sortiert
  // Namen (DE+EN) als ganzer Text: Bonus, wenn die Suche damit anfängt (Park vor Skatepark, Postamt vor Polizeiposten)
  const nameC = {};
  function names(id) { if (nameC[id]) return nameC[id]; const n = []; for (const l of ['de', 'en']) for (const p of ['s_b_', 'b_', 'w_b_', 'u_b_']) { const v = (I()[l] || {})[p + id]; if (v) { n.push(norm(v).trim()); break; } } return (nameC[id] = n); }
  function match(q, ids) {
    const nq = norm(q).trim(), nw = words(q).length, out = []; let top = 0;
    for (const id of ids) { let s = score(q, tokens(id)); if (!s) continue; for (const n of names(id)) { if (n === nq) { s += 3; break; } if (n.startsWith(nq)) { s += 2; break; } } out.push([id, s]); top = Math.max(top, s); }
    const keep = top >= 2 * nw ? out.filter(x => x[1] >= 2 * nw) : out;   // nur Tippfehler-Treffer fallen weg, wenn es echte gibt
    keep.sort((a, b) => b[1] - a[1]); return keep.map(x => x[0]);
  }
  // Funktions-Treffer (Kredit → Bank öffnen)
  function fns(q) { const ws = words(q); if (!ws.length) return []; return FN.filter(f => score(q, words(f.w)) > 0 && ws.some(w => w.length >= 3)); }
  const label = f => (window.LANG === 'en' ? f.en : f.de);
  const api = { SYN, FN, norm, words, near1, wordScore, score, tokens, match, fns, label, reset() { for (const k in cache) delete cache[k]; for (const k in nameC) delete nameC[k]; } };
  if (typeof window !== 'undefined') window.SUCHWORT = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
