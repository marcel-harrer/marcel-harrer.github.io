// Fogwick – Großbauten 32, Etappe 3 (32-GROSS3). Konzept „Neue Gebäude 32.md“ (Abschnitt 4, 6, 8) + „Großbauten Kräfte.md“ (Abschnitt 3). Hängt sich an js/gross32.js / gross32b.js
// (GROSS32 / GROSS32B: gleiche Sperre Kapitel 3 / freies Spiel, nie Demo, je Stadt einmal; gleiche Haken in sim.js). Lädt NACH gross32b.js und VOR sim.js. Grafik: js/art-gross32c.js.
// Gewählt (die drei, die am besten an Ketten und Kräfte passen):
// 1. Limo-Abfüllwerk „Fizzwick Bottling Works“ (7×4, ab 500): Obst, Honig, Bier/Sirup rein (Zusatz-Ware, ohne Abzug) → neue Ware „Limo“ an Getränkemarkt (Stamm), Lokale, Kino, Freibad, Jahrmarkt.
//    Kraft „Stadt-Limo“: Geschmack wählen (Apfel / Honig / Kräuter – nur aus Zutaten, die die Stadt hat, sonst halbe Wirkung). Die Gruppe, die den Geschmack mag
//    (Familien / Junge / Ältere), ist täglich besser gelaunt. Jeden Sommer eine Sonder-Sorte fürs Album. Jahrmarkt: Limo beliefert die Getränke-Bude.
// 2. Wildpark „Fir Hollow Wildlife Park“ (8×6, ab 350): Futter, Fleisch, Gemüse rein (Zusatz). Kraft „Tierkinder im Frühling“: jedes Jahr ein Jungtier, Name aus 3 wählen (Karte),
//    Album-Seite, Stadt-Liebling. Mittwochs Schulausflug (Kinder-Laune, Erinnerung). Ab Stufe 2 die Eule: zeigt auf der Karte, in welchem Gebiet noch ein Fundstück liegt.
//    Ab Stufe 3 bleiben Gäste länger (Motel/Hotels +3 %). Rummel daneben (Jahrmarkt näher als 14 Felder) stresst die Tiere: Wildpark −6 % (nur der Park selbst).
// 3. Wasserkraftwerk „Millrace Hydro Station“ (4×3, ab 400): Kraft „Licht bleibt an“ – Stromausfall nach Gewitter wird kürzer (Stufe 1: 3 h, Stufe 2: 1 h) bzw. sofort
//    abgefangen (ab Stufe 3). Strom-Punkte 3/4/5/6 × Wasser am Grundstück (eigener Mühlgraben = mind. 50 %): versorgte Großbauten +5 % (Werk braucht 2 Punkte).
//    Fischtreppe (ab Stufe 2): Fischteiche bis 14 Felder entfernt +8 % Absatz.
// Regeln: kein direktes Geld aus Kräften (nur der Bau selbst verdient), Rechnen nur beim Tageswechsel, ohne gebauten Großbau ändert sich nichts.
// Speicher: S.gross3 = { v, li: { w, sj, so }, wp: { y, jung, tiere, aus, an }, hy: { n, ids } } – alte Stände bekommen es still beim ersten Bau.
// Haken (alle 32-GROSS3): GROSS32B.nachEco / kundF / kundS (umhüllt), G.buildingInfo (umhüllt), K3GAST.occF (umhüllt), gross32b.js budeOk (Limo = Getränke-Bude).
(() => {
'use strict';
const GR = window.GROSS32, GB = window.GROSS32B; if (!GR || !GB) { console.warn('gross32c: GROSS32/GROSS32B fehlt'); return; }
const IDS = ['abfuellwerk', 'wildpark', 'wasserkraft'];
// [S] Preise laut Konzept (Stufe 1), Ausbau ~35/50/70 %; Ertrag ~ Amortisation 22–30 Monate wie die übrigen Großbauten. Stellen ab Stufe 1 ≥ 7 → Betriebsgröße „groß“ (laufbahn.js: Führungsstufen).
const BDEF = {
  abfuellwerk: { w: 7, h: 4, cost: 30000, tier: 0, cat: 'industry', gewinn: 1300, jobs: 12, shift: [6, 15], days: 'mofr', macht: 'limo', prodCap: 40, kfAbs: 1, up: 100, gross: 1, fx: { L: 1, r: 3 }, need: { pop: 500 }, fans: ['jung', 'familie', 'arbeiter'],
    lvs: [{ cost: 11000, gewinn: 1580, jobs: 15, prodCap: 60, up: 115 }, { cost: 15000, gewinn: 1900, jobs: 18, prodCap: 80, up: 135 }, { cost: 20000, gewinn: 2300, jobs: 22, prodCap: 105, up: 160, fx: { L: 1, P: 1, r: 4 } }] },
  wildpark: { w: 8, h: 6, cost: 14000, tier: 0, cat: 'fun', gewinn: 560, jobs: 7, open: [9, 18], days: 'all', tags: ['tiere', 'natur', 'ruhe'], price: 1, exp: 22, up: 45, gross: 1, weit: 0.5, fx: { P: 2.5, r: 5 }, need: { pop: 350 }, fans: ['familie', 'alt', 'land'],
    lvs: [{ cost: 9000, gewinn: 860, exp: 28, jobs: 8, up: 55, fx: { P: 3, r: 5 } }, { cost: 13000, gewinn: 1200, exp: 34, jobs: 10, up: 70, fx: { P: 3.5, r: 6 } }, { cost: 18000, gewinn: 1600, exp: 40, jobs: 12, up: 90, open: [9, 21], fx: { P: 4, r: 6 } }] },
  wasserkraft: { w: 4, h: 3, cost: 16000, tier: 0, cat: 'industry', gewinn: 520, jobs: 7, shift: [6, 15], days: 'all', up: 60, gross: 1, fx: { L: 0.5, r: 2 }, need: { pop: 400 }, fans: ['arbeiter', 'land'],
    lvs: [{ cost: 6000, gewinn: 600, jobs: 7, up: 65 }, { cost: 8500, gewinn: 700, jobs: 8, up: 75 }, { cost: 11500, gewinn: 820, jobs: 9, up: 85, fx: { L: 0.5, P: 1, r: 3 } }] },
};
const AURA = { abfuellwerk: [['leben', 2, 4, 'limo'], ['laerm', -1, 3, 'flaschen'], ['verkehr', -1, 3, 'lkw']], wildpark: [['leben', 3, 5, 'wildpark'], ['verkehr', -1, 3, 'ausfluegler']],
  wasserkraft: [['leben', 1, 3, 'wehr'], ['laerm', -1, 2, 'turbine']] };
const KOMBO = [['abfuellwerk', 'orchard'], ['abfuellwerk', 'imkerei'], ['abfuellwerk', 'brauerei'], ['abfuellwerk', 'getraenkemarkt'], ['abfuellwerk', 'diner'],
  ['wildpark', 'landhandel'], ['wildpark', 'vet'], ['wildpark', 'kiosk'], ['wildpark', 'eisdiele'], ['wildpark', 'cafe'], ['wildpark', 'motel'],
  ['wasserkraft', 'fischteich'], ['wasserkraft', 'muehle'], ['wasserkraft', 'saegewerk']];
// Zusatz-Waren (verknuepfung.js: ohne Abzug, Deckel +15 %)
const NEB = { obst: ['abfuellwerk'], honig: ['abfuellwerk'], bier: ['abfuellwerk'], futter: ['wildpark'], fleisch: ['wildpark'], gemuese: ['wildpark', 'abfuellwerk'], suess: ['wildpark'],
  limo: ['wirtshaus', 'diner', 'pizzeria', 'imbiss', 'cafe', 'kiosk', 'kino', 'eisdiele', 'lido', 'supermarkt', 'gemischt', 'spielhalle', 'rollschuh', 'bowling', 'disco', 'minigolf', 'sportsground', 'tankstelle', 'grossmarkt', 'jahrmarkt', 'kaufhaus', 'theater', 'wildpark', 'motel', 'hotel'] };
const GUT = { limo: { von: 'abfuellwerk', roh: 'frei', an: ['getraenkemarkt'], min: 0.7 } };   // haltbar; Rest geht per Bahn nach auswärts
for (const k of IDS) { if (!GR.BDEF[k]) GR.BDEF[k] = BDEF[k]; if (!GR.IDS.includes(k)) GR.IDS.push(k); if (!GR.AURA[k]) GR.AURA[k] = AURA[k]; }
for (const p of KOMBO) GR.KOMBO.push(p);
for (const g in NEB) { const L = GR.NEB[g] || (GR.NEB[g] = []); for (const t of NEB[g]) if (!L.includes(t)) L.push(t); }
{ const o = GR.reg; GR.reg = (BD, CATS) => { o(BD, CATS);
  const add = (c, id) => { const C = CATS.find(x => x.id === c); if (C && !C.items.includes(id)) C.items.push(id); };
  add('industry', 'abfuellwerk'); add('fun', 'wildpark'); add('industry', 'wasserkraft'); }; }
{ const E = window.GEB32; if (E && E.kette) { const o = E.kette; E.kette = K => { o(K); for (const g in GUT) if (!K[g]) K[g] = JSON.parse(JSON.stringify(GUT[g])); }; }
  if (E && Array.isArray(E.ABZ0) && !E.ABZ0.includes('limo:getraenkemarkt')) E.ABZ0.push('limo:getraenkemarkt'); }   /* Getränkemarkt: Limo ohne Abzug, wenn sie fehlt */

// ---------- Texte DE/EN (Namen und Schilder englisch) ----------
const DE = { s_b_abfuellwerk: 'Limo-Abfüllwerk', s_b_abfuellwerk_2: 'Abfüllwerk mit Laderampe', s_b_abfuellwerk_3: 'Abfüllwerk mit Sirupkessel', s_b_abfuellwerk_4: 'Abfüllwerk mit Probierstube',
  s_d_abfuellwerk: '„Fizzwick Bottling Works“ – Obst, Honig und Sirup aus dem Ort werden zur eigenen Stadt-Limo. Beliefert Getränkemarkt, Lokale, Kino, Freibad und Jahrmarkt.',
  s_b_wildpark: 'Wildpark', s_b_wildpark_2: 'Wildpark mit Eulen-Voliere', s_b_wildpark_3: 'Wildpark mit Fuchs und Luchs', s_b_wildpark_4: 'Wildpark mit Aussichtsturm',
  s_d_wildpark: '„Fir Hollow Wildlife Park“ – Damwild, Streichelzoo, später Eulen, Fuchs und Luchs. Familien kommen am Sonntag, Schulklassen am Mittwoch. Jeden Frühling ein Jungtier.',
  s_b_wasserkraft: 'Wasserkraftwerk', s_b_wasserkraft_2: 'Wasserkraftwerk mit Fischtreppe', s_b_wasserkraft_3: 'Wasserkraftwerk mit Schalthaus', s_b_wasserkraft_4: 'Großes Wasserkraftwerk',
  s_d_wasserkraft: '„Millrace Hydro Station“ – Strom aus dem Mühlgraben. Bei Gewitter bleibt das Licht an, Großbauten bekommen Strom aus dem Ort. Am besten am Wasser bauen.',
  s_req_pop350: 'ab 350 Einwohnern', s_gut_limo: 'Limo',
  s_auy_limo: 'Limo aus dem Ort', s_auy_flaschen: 'Flaschengeklirr', s_auy_wildpark: 'Wildpark', s_auy_ausfluegler: 'Ausflügler', s_auy_wehr: 'Rauschen am Wehr', s_auy_turbine: 'Turbinensummen',
  s_g3_ein: 'Zutaten aus dem Ort: {a}', s_g3_ein0: 'Obst, Honig, Bier oder Gemüse aus dem Ort machen die Limo besser.', s_g3_export: 'Was die Stadt nicht trinkt, geht per Bahn nach auswärts.', s_g3_sommer: 'Sommer: Limo geht besser (+15\u00a0% Ertrag)',
  s_g3_ruht: 'Ohne Personal ruht der Betrieb.',
  s_g3_geschmack: 'Geschmack', s_g3_g_apfel: 'Apfel', s_g3_g_honig: 'Honig', s_g3_g_kraeuter: 'Kräuter',
  s_g3_limo: 'Stadt-Limo: „{n}“', s_g3_fan: 'Lieblingslimo der {g}: heute {n} besser gelaunt', s_g3_fan0: 'Lieblingslimo der {g}',
  s_g3_grp_familie: 'Familien', s_g3_grp_jung: 'Jungen', s_g3_grp_alt: 'Älteren',
  s_g3_zutatOk: '{z} aus dem Ort – volle Freude', s_g3_zutatNo: '{z} kommt von auswärts – halbe Freude ({w})', s_g3_z_obst: 'Obst', s_g3_z_honig: 'Honig', s_g3_z_gemuese: 'Kräuter', s_g3_w_obst: 'Obstgarten liefern lassen', s_g3_w_honig: 'Imkerei liefern lassen', s_g3_w_gemuese: 'Gärtnerei liefern lassen',
  s_g3_limoH_apfel: 'Apfel mögen die Familien. Wechseln kostet nichts, das Etikett ändert sich am nächsten Tag.', s_g3_limoH_honig: 'Honig mögen die Jungen – süß und golden. Wechseln kostet nichts.', s_g3_limoH_kraeuter: 'Kräuter mögen die Älteren – herb wie früher. Wechseln kostet nichts.',
  s_g3_sonder: 'Sommer-Sorte {y}: „{s}“', s_g3_sonderT: 'Fizzwick bringt die Sommer-Sorte „{s}“ heraus – die erste Kiste ist in einer Stunde leer.', s_g3_sonderA: 'Sommer-Sorte {y}: „{s}“ von Fizzwick', s_g3_sonder0: 'Jeden Sommer eine neue Sonder-Sorte',
  s_g3_wpTiere: 'Tiere: {a}', s_g3_t_dam: 'Damwild', s_g3_t_ziege: 'Streichelzoo', s_g3_t_eule: 'Eulen', s_g3_t_fuchs: 'Fuchs', s_g3_t_luchs: 'Luchs', s_g3_t_nacht: 'Nachthaus',
  s_g3_a_kitz: 'Kitz', s_g3_a_eule: 'Eulenküken', s_g3_a_fuchs: 'Fuchswelpe', s_g3_a_luchs: 'Luchsjunges',
  s_g3_jung: 'Neu im Park: {a} – such einen Namen aus.', s_g3_jungN: 'Name', s_g3_jungH: 'Bis zum Sommer kannst du wechseln, dann bleibt der Name. Die ganze Stadt kennt ihn.',
  s_g3_jungT: 'Im Fir Hollow Wildlife Park ist ein {a} geboren! Tippe auf den Park und such einen Namen aus.', s_g3_jungA: 'Fir Hollow: {a} „{n}“ ist da', s_g3_jungFix: 'Stadt-Liebling: {a} „{n}“ ({y})',
  s_g3_jung0: 'Jeden Frühling kommt ein Jungtier – du suchst den Namen aus.', s_g3_lieb: 'Stadt-Lieblinge: {n}',
  s_g3_aus: 'Mittwochs Schulausflug: zuletzt {n} Kinder', s_g3_aus0: 'Mittwochs kommen Schulklassen zum Ausflug.', s_g3_ausT: 'Schulausflug in den Wildpark: {n} Kinder füttern das Damwild – und kommen mit Matsch an den Knien heim.',
  s_g3_sonntag: 'Sonntags kommen die Familien zum Ausflug.',
  s_g3_eule: 'Abends ruft die Eule Richtung {g} – dort liegt noch etwas im Nebel.', s_g3_eule0: 'Die Eule schweigt. Im Moment liegt nichts mehr im Nebel.', s_g3_euleL: 'Ab Stufe 2 zieht eine Eule ein. Sie weiß, wo noch etwas verborgen liegt.', s_g3_tal: 'altes Tal',
  s_g3_laerm: 'Der Rummel nebenan stresst die Tiere (−6\u00a0%). Etwas weiter weg wäre besser.', s_g3_gaeste: 'Gäste bleiben einen Tag länger: Motel und Hotels +3\u00a0% voller',
  s_g3_hyStrom: 'Strom: {s} Punkte · gebraucht: {b}', s_g3_hyW: 'Wasser am Grundstück: {n} Felder → Turbine {p}\u00a0%', s_g3_hyW0: 'Nur der eigene Mühlgraben (50\u00a0%) – am See oder Bach läuft die Turbine voll.',
  s_g3_hyVers: 'Versorgt: {a} (je +5\u00a0%)', s_g3_hyVers0: 'Noch kein Großbau, der Strom braucht.', s_g3_hyZu: 'Zu wenig Strom für: {a}',
  s_g3_hyAus1: 'Gewitter: Stromausfälle dauern nur noch 3 Stunden.', s_g3_hyAus2: 'Gewitter: Stromausfälle dauern nur noch 1 Stunde.', s_g3_hyAus3: 'Gewitter: Millrace übernimmt sofort – das Licht bleibt an.', s_g3_hyN: 'Stromausfälle abgefangen: {n}',
  s_g3_hyT: 'Blitz über Fogwick – Millrace Hydro hat übernommen. Das Licht bleibt an.', s_g3_hyT1: 'Blitz über Fogwick – Millrace Hydro springt ein, gleich ist der Strom zurück.',
  s_g3_fisch: 'Fischtreppe: Fischteiche bis 14 Felder entfernt +8\u00a0% Absatz', s_g3_fischN: 'Fischtreppe: {n} Fischteich(e) +8\u00a0% Absatz', s_g3_fisch0: 'Ab Stufe 2: Fischtreppe für die Fischteiche ringsum.',
  s_g3_summt: 'Nachts summt die Turbine ein Lied. Der Wärter schwört, es ist dasselbe wie in der Telefonzelle.', s_g3_hyKarte: 'Strom aus der Millrace Hydro Station (+5\u00a0%)',
  s_m_wp3aus: 'beim Schulausflug im Wildpark das Damwild gefüttert', s_m_wp3jung: 'im Wildpark das neue Jungtier gesehen' };
const EN = { s_b_abfuellwerk: 'Soda bottling plant', s_b_abfuellwerk_2: 'Bottling plant with loading dock', s_b_abfuellwerk_3: 'Bottling plant with syrup kettle', s_b_abfuellwerk_4: 'Bottling plant with tasting room',
  s_d_abfuellwerk: '“Fizzwick Bottling Works” – fruit, honey and syrup from town become the town’s very own soda. Supplies the drinks market, eateries, cinema, pool and fair.',
  s_b_wildpark: 'Wildlife park', s_b_wildpark_2: 'Wildlife park with owl aviary', s_b_wildpark_3: 'Wildlife park with fox and lynx', s_b_wildpark_4: 'Wildlife park with lookout tower',
  s_d_wildpark: '“Fir Hollow Wildlife Park” – fallow deer, a petting zoo, later owls, a fox and a lynx. Families come on Sundays, school classes on Wednesdays. A new baby animal every spring.',
  s_b_wasserkraft: 'Hydro station', s_b_wasserkraft_2: 'Hydro station with fish ladder', s_b_wasserkraft_3: 'Hydro station with switch house', s_b_wasserkraft_4: 'Grand hydro station',
  s_d_wasserkraft: '“Millrace Hydro Station” – power from the mill race. In a thunderstorm the lights stay on, and big buildings get local power. Best built by the water.',
  s_req_pop350: 'needs 350 residents', s_gut_limo: 'soda',
  s_auy_limo: 'soda made in town', s_auy_flaschen: 'clinking bottles', s_auy_wildpark: 'wildlife park', s_auy_ausfluegler: 'day-trippers', s_auy_wehr: 'rushing weir', s_auy_turbine: 'humming turbine',
  s_g3_ein: 'Local ingredients: {a}', s_g3_ein0: 'Fruit, honey, beer or vegetables from town make the soda better.', s_g3_export: 'Whatever the town doesn’t drink leaves by rail.', s_g3_sommer: 'Summer: soda sells better (+15\u00a0% income)',
  s_g3_ruht: 'Without staff it stands still.',
  s_g3_geschmack: 'Flavor', s_g3_g_apfel: 'Apple', s_g3_g_honig: 'Honey', s_g3_g_kraeuter: 'Herbs',
  s_g3_limo: 'Town soda: “{n}”', s_g3_fan: 'Favorite of the {g}: {n} in a better mood today', s_g3_fan0: 'Favorite of the {g}',
  s_g3_grp_familie: 'families', s_g3_grp_jung: 'young', s_g3_grp_alt: 'older folks',
  s_g3_zutatOk: '{z} from town – full delight', s_g3_zutatNo: '{z} comes from out of town – half the delight ({w})', s_g3_z_obst: 'Fruit', s_g3_z_honig: 'Honey', s_g3_z_gemuese: 'Herbs', s_g3_w_obst: 'get the orchard to deliver', s_g3_w_honig: 'get the apiary to deliver', s_g3_w_gemuese: 'get the market garden to deliver',
  s_g3_limoH_apfel: 'Families love apple. Switching is free, the label changes the next day.', s_g3_limoH_honig: 'The young love honey – sweet and golden. Switching is free.', s_g3_limoH_kraeuter: 'Older folks love herbs – tart, like in the old days. Switching is free.',
  s_g3_sonder: 'Summer flavor {y}: “{s}”', s_g3_sonderT: 'Fizzwick launches the summer flavor “{s}” – the first crate is gone within the hour.', s_g3_sonderA: 'Summer flavor {y}: “{s}” by Fizzwick', s_g3_sonder0: 'A new special flavor every summer',
  s_g3_wpTiere: 'Animals: {a}', s_g3_t_dam: 'fallow deer', s_g3_t_ziege: 'petting zoo', s_g3_t_eule: 'owls', s_g3_t_fuchs: 'fox', s_g3_t_luchs: 'lynx', s_g3_t_nacht: 'night house',
  s_g3_a_kitz: 'fawn', s_g3_a_eule: 'owlet', s_g3_a_fuchs: 'fox cub', s_g3_a_luchs: 'lynx kitten',
  s_g3_jung: 'New in the park: a {a} – pick a name.', s_g3_jungN: 'Name', s_g3_jungH: 'You can switch until summer, then the name stays. The whole town knows it.',
  s_g3_jungT: 'A {a} was born at Fir Hollow Wildlife Park! Tap the park and pick a name.', s_g3_jungA: 'Fir Hollow: {a} “{n}” has arrived', s_g3_jungFix: 'Town favorite: {a} “{n}” ({y})',
  s_g3_jung0: 'Every spring a baby animal arrives – you pick the name.', s_g3_lieb: 'Town favorites: {n}',
  s_g3_aus: 'School trips on Wednesdays: last time {n} kids', s_g3_aus0: 'School classes come for a trip on Wednesdays.', s_g3_ausT: 'School trip to the wildlife park: {n} kids feed the deer – and come home with mud on their knees.',
  s_g3_sonntag: 'On Sundays the families come for a day out.',
  s_g3_eule: 'At dusk the owl calls toward {g} – something there still lies in the fog.', s_g3_eule0: 'The owl is quiet. Right now nothing more lies hidden in the fog.', s_g3_euleL: 'From level 2 an owl moves in. It knows where something is still hidden.', s_g3_tal: 'the old valley',
  s_g3_laerm: 'The fair next door stresses the animals (−6\u00a0%). A bit farther away would be better.', s_g3_gaeste: 'Visitors stay a day longer: motel and hotels +3\u00a0% fuller',
  s_g3_hyStrom: 'Power: {s} points · needed: {b}', s_g3_hyW: 'Water by the lot: {n} tiles → turbine {p}\u00a0%', s_g3_hyW0: 'Only its own mill race (50\u00a0%) – by the lake or a stream the turbine runs at full power.',
  s_g3_hyVers: 'Powered: {a} (+5\u00a0% each)', s_g3_hyVers0: 'No big building needs power yet.', s_g3_hyZu: 'Not enough power for: {a}',
  s_g3_hyAus1: 'Thunderstorms: power cuts now last only 3 hours.', s_g3_hyAus2: 'Thunderstorms: power cuts now last only 1 hour.', s_g3_hyAus3: 'Thunderstorms: Millrace takes over at once – the lights stay on.', s_g3_hyN: 'Power cuts caught: {n}',
  s_g3_hyT: 'Lightning over Fogwick – Millrace Hydro has taken over. The lights stay on.', s_g3_hyT1: 'Lightning over Fogwick – Millrace Hydro steps in, power is back soon.',
  s_g3_fisch: 'Fish ladder: trout ponds within 14 tiles +8\u00a0% sales', s_g3_fischN: 'Fish ladder: {n} trout pond(s) +8\u00a0% sales', s_g3_fisch0: 'From level 2: a fish ladder for the trout ponds nearby.',
  s_g3_summt: 'At night the turbine hums a tune. The keeper swears it is the same one as in the phone box.', s_g3_hyKarte: 'Power from the Millrace Hydro Station (+5\u00a0%)',
  s_m_wp3aus: 'fed the deer on the school trip to the wildlife park', s_m_wp3jung: 'saw the new baby animal at the wildlife park' };
if (window.I18N) { for (const k in DE) if (I18N.de[k] == null) I18N.de[k] = DE[k]; for (const k in EN) if (I18N.en[k] == null) I18N.en[k] = EN[k]; }
{ const AR = { abfuellwerk: 'ein Abfüllwerk', wildpark: 'einen Wildpark', wasserkraft: 'ein Wasserkraftwerk' }, o = window.artB;
  if (typeof o === 'function') window.artB = id => (AR[id] && window.LANG !== 'en' ? AR[id] : o(id)); }
const SYN = { abfuellwerk: 'abfüllwerk abfuellwerk limo limonade brause flaschen abfüllung fabrik getränke soda pop bottling plant works fizzwick',
  wildpark: 'wildpark zoo tierpark tiere hirsch reh damwild eule fuchs luchs streichelzoo wildlife park animals deer owl fox lynx petting fir hollow',
  wasserkraft: 'wasserkraft wasserkraftwerk kraftwerk strom turbine wehr mühlgraben energie hydro power station electricity millrace dam' };
{ let n = 0; (function syn() { if (window.SUCHWORT && SUCHWORT.SYN) { for (const k in SYN) if (!SUCHWORT.SYN[k]) SUCHWORT.SYN[k] = SYN[k]; try { SUCHWORT.reset(); } catch (e) { /* egal */ } return; } if (++n < 80) setTimeout(syn, 250); })(); }

// ---------- gemeinsame Hilfen ----------
const tt = (k, o) => { try { return window.t(k, o); } catch (e) { return k; } };
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, window.LANG === 'en' ? ',' : '.');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const S = () => (window.G && G.S) || null;
const DB = b => { try { return SIM.DB(b); } catch (e) { return BDEF[b.t] || {}; } };
const lvOf = b => clamp((b && b.lv) || 1, 1, 4);
const act = b => !!b && !b.closed && !b.ohneWeg && b.betrieb !== 'leer' && (!DB(b).jobs || b.staff > 0);
const one = tp => { const s = S(); return s ? s.b.find(b => b.t === tp) : null; };
const saison = () => { try { return SIM.season(); } catch (e) { return 1; } };
const cal = () => { try { return SIM.calendar(); } catch (e) { return { season: saison(), year: 1985, wd: wd(), hour: 12 }; } };
const wd = () => ((S() && S().day) || 0) % 7;   // 0 = Montag … 2 = Mittwoch … 6 = Sonntag
const toast = s => { try { window.ui && ui.toast && ui.toast(s); } catch (e) { /* egal */ } };
const pn = p => { try { return PEOPLE.name(p); } catch (e) { return (p && p.first) || ''; } };
const memP = (p, k, o) => { try { PEOPLE.mem(p, k, o); } catch (e) { /* egal */ } };
const grp = p => { try { return SIM.groupsOf(p) || []; } catch (e) { return []; } };
const mitte = b => { const d = DB(b); return [(b.x + (d.w || 4) / 2) * 16, (b.y + (d.h || 4) / 2) * 16]; };
const abst = (a, b) => { const da = DB(a), db = DB(b); return Math.abs(a.x + (da.w || 1) / 2 - b.x - (db.w || 1) / 2) + Math.abs(a.y + (da.h || 1) / 2 - b.y - (db.h || 1) / 2); };
const album = (id, b, text) => { try { if (window.ALBUM && ALBUM.wunsch) { const [x, y] = mitte(b); ALBUM.wunsch(id, x, y, text); } } catch (e) { /* egal */ } };
function ST() { const s = S(); if (!s) return null; let g = s.gross3; if (!g || typeof g !== 'object') g = s.gross3 = {}; if (!g.v) g.v = 1;
  if (!g.li || typeof g.li !== 'object') g.li = { w: '', sj: -1, so: '', d: -1, n: 0 };
  if (!g.wp || typeof g.wp !== 'object') g.wp = { y: -1, jung: null, tiere: [], aus: -1, an: 0, d: -1 }; if (!Array.isArray(g.wp.tiere)) g.wp.tiere = [];
  if (!g.hy || typeof g.hy !== 'object') g.hy = { n: 0, ids: [] }; if (!Array.isArray(g.hy.ids)) g.hy.ids = []; return g; }

// =====================================================================================================
// 1. Abfüllwerk: Stadt-Limo
// =====================================================================================================
const GESCHM = ['apfel', 'honig', 'kraeuter'], ZUTAT = { apfel: 'obst', honig: 'honig', kraeuter: 'gemuese' }, FAN = { apfel: 'familie', honig: 'jung', kraeuter: 'alt' };
const LIMO = { apfel: 'Fogwick Apple Fizz', honig: 'Golden Hum Soda', kraeuter: 'Misty Meadow Tonic' };
const SONDER = ['Strawberry Moon', 'Peach Fog', 'Cherry Comet', 'Lemon Lantern', 'Rhubarb Rocket', 'Blueberry Breeze', 'Pear Parade', 'Melon Meteor'];
const zutatDa = (b, gs) => !!b && !!b.kette && b.kette[ZUTAT[gs]] === 1;
// Standard (nie gewählt): der Geschmack, dessen Zutat aus dem Ort kommt (Apfel zuerst), sonst Apfel
function geschmack(b) { const L = ST().li; if (GESCHM.includes(L.w)) return L.w; for (const gs of GESCHM) if (zutatDa(b, gs)) return gs; return 'apfel'; }
const sonderName = y => SONDER[((y - 1985) % SONDER.length + SONDER.length) % SONDER.length];
function limoTag(b) { const s = S(), L = ST().li; if (L.d === s.day) return; L.d = s.day; L.n = 0; if (!act(b)) return;
  const gs = geschmack(b), f = (zutatDa(b, gs) ? 0.6 : 0.3) * [0.5, 0.67, 0.83, 1][lvOf(b) - 1], g0 = FAN[gs];   // [S] Laune je Tag (klingt von selbst ab)
  for (const p of s.people) { if (!grp(p).includes(g0)) continue; p.mood = clamp((p.mood || 0) + f, -10, 10); L.n++; }
  const C = cal(); if (C.season === 1 && L.sj !== C.year) { L.sj = C.year; L.so = sonderName(C.year); toast(tt('s_g3_sonderT', { s: L.so })); album('g3_limo_' + C.year, b, tt('s_g3_sonderA', { y: C.year, s: L.so })); } }

// =====================================================================================================
// 2. Wildpark: Tierkinder, Schulausflug, Eule
// =====================================================================================================
const ARTJ = ['kitz', 'eule', 'fuchs', 'luchs'];   // Stufe 1 … 4 schaltet frei
const NAMEN = { kitz: ['Clover', 'Hazel', 'Pip', 'Bramble', 'Fern', 'Acorn', 'Willow', 'Button', 'Maple'], eule: ['Hoot', 'Pippa', 'Moonbeam', 'Socks', 'Professor', 'Twig', 'Nutmeg', 'Whisper', 'Oliver'],
  fuchs: ['Rusty', 'Ember', 'Scout', 'Ginger', 'Biscuit', 'Pepper', 'Copper', 'Juniper', 'Tumble'], luchs: ['Tufts', 'Shadow', 'Misty', 'Bobbin', 'Sable', 'Wisp', 'Cinder', 'Pebble', 'Ziggy'] };
function jungtier(b) { const s = S(), W = ST().wp, C = cal(); if (C.season !== 0 || W.y === C.year || !act(b)) return;
  W.y = C.year; const n = Math.max(1, lvOf(b)), art = ARTJ[(C.year - 1985 + 1000 * n) % n], L = NAMEN[art], k = ((C.year - 1985) * 3) % L.length;
  W.jung = { art, y: C.year, n: [L[k], L[(k + 1) % L.length], L[(k + 2) % L.length]], w: 0 };
  for (const p of s.people) if (p.role === 'schueler' && (p.age || 0) < 14) { p.mood = clamp((p.mood || 0) + 0.8, -10, 10); }
  toast(tt('s_g3_jungT', { a: tt('s_g3_a_' + art) })); }
function jungFix() { const W = ST().wp, j = W.jung, C = cal(); if (!j || j.fix || (C.season === 0 && C.year === j.y)) return;
  j.fix = 1; W.tiere.push({ art: j.art, y: j.y, n: j.n[j.w] || j.n[0] }); if (W.tiere.length > 12) W.tiere.shift(); const b = one('wildpark'); if (b) album('g3_wp_' + j.y, b, tt('s_g3_jungA', { a: tt('s_g3_a_' + j.art), n: j.n[j.w] || j.n[0] })); }
const kinder = () => S().people.filter(p => p.role === 'schueler' && (p.age || 0) >= 6 && (p.age || 0) < 16);
function ausflug(b) { const s = S(), W = ST().wp; if (wd() !== 2 || W.aus === s.day || !act(b)) return; W.aus = s.day; const K0 = kinder(); if (!K0.length) { W.an = 0; return; }
  const n = Math.min(K0.length, 6 + 3 * lvOf(b)), M = []; for (let i = 0; i < K0.length && M.length < n; i++) { const p = K0[(s.day * 7 + i * 5) % K0.length]; if (!M.includes(p)) M.push(p); }
  for (const p of M) { p.mood = clamp((p.mood || 0) + 1, -10, 10); p.glow = Math.max(p.glow || 0, 2); memP(p, 'wp3aus'); } W.an = M.length; if (M.length >= 3 && (s.day % 21) < 7) toast(tt('s_g3_ausT', { n: M.length })); }
// Eule: nächstes noch nicht gefundenes Fundstück in einem eigenen Gebiet (oder im alten Tal)
function euleGebiet() { const FU = window.FUND, s = S(); if (!FU || !Array.isArray(FU.LIST)) return null; const FF = (s.flags && s.flags.fund) || {}, GE = window.GEBIET;
  const besitz = id => { try { return GE && GE.has(id); } catch (e) { return false; } };
  for (const f of FU.LIST) { if (!f || FF[f.id] || !f.gebiet || f.gebiet === '*' || (f.nach && !FF[f.nach])) continue; if (f.gebiet !== 'tal' && !besitz(f.gebiet)) continue;
    if (f.gebiet === 'tal') return tt('s_g3_tal'); try { const a = GE.list().find(x => x.id === f.gebiet); if (a && a.name) return a.name; } catch (e) { /* egal */ } }
  return ''; }
const rummel = b => { const jm = one('jahrmarkt'); return !!jm && abst(jm, b) < 14; };
function gastF() { const b = one('wildpark'); return b && act(b) && lvOf(b) >= 3 ? 1.03 : 1; }   // [S]
{ let n = 0; (function og() { const GA = window.K3GAST; if (GA && typeof GA.occF === 'function') { if (!GA.occF.g3) { const o0 = GA.occF, w = function () { const v = o0.apply(this, arguments); try { return v * gastF(); } catch (e) { return v; } }; for (const k in o0) w[k] = o0[k]; w.g3 = 1; GA.occF = w; } return; } if (++n < 120) setTimeout(og, 250); })(); }

// =====================================================================================================
// 3. Wasserkraftwerk: Strom, Licht bleibt an, Fischtreppe
// =====================================================================================================
const STROM = [3, 4, 5, 6], NEEDW = 12, F_STROM = 1.05, F_FISCH = 1.08;   // [S] Wasser-Felder für volle Turbine (gleich für alle Stufen: Ausbau macht nie schwächer)
const wasserN = b => { try { return window.GEB32 && GEB32.wasser ? GEB32.wasser(b) : 0; } catch (e) { return 0; } };
const wasserF = b => clamp(0.5 + 0.5 * wasserN(b) / NEEDW, 0.5, 1);   // eigener Mühlgraben = 50 %
const hyB = () => { const b = one('wasserkraft'); return b && act(b) ? b : null; };
const punkte = b => Math.round(STROM[lvOf(b) - 1] * wasserF(b));
// Bedarf: andere Großbauten 1 Punkt, Werk 2; versorgt in der Reihenfolge, in der sie gebaut wurden
function versorgung() { const s = S(), b = hyB(), out = { s: b ? punkte(b) : 0, b: 0, ja: [], nein: [] }; if (!s) return out; let rest = out.s;
  for (const q of s.b) { if (q.closed || q.t === 'wasserkraft') continue; const k = GR.IDS.includes(q.t) ? 1 : /^werk_/.test(q.t) ? 2 : 0; if (!k) continue; out.b += k; if (b && rest >= k) { rest -= k; out.ja.push(q); } else out.nein.push(q); } return out; }
const fischteiche = b => S().b.filter(q => q.t === 'fischteich' && !q.closed && abst(q, b) <= 14);
// Gewitter-Stromausfall (reparatur.js, Liste offener Schäden): kürzen oder sofort beenden
const AUS_H = [3, 1, 0, 0];
function stromWacht() { const R = window.REPARATUR, s = S(); if (!R || !s || !s.gross3 && !one('wasserkraft')) return; const b = hyB(); if (!b) return; let L; try { L = R.list; } catch (e) { return; } if (!L || !L.length) return;
  const H = ST().hy, gt = (() => { try { return R._gt(s); } catch (e) { return null; } })(); if (gt == null) return;
  for (const d of L) { if (!d || d.k !== 'strom' || d.st !== 'offen' || H.ids.includes(d.id)) continue; H.ids.push(d.id); if (H.ids.length > 16) H.ids.shift(); H.n++;
    const h = AUS_H[lvOf(b) - 1]; d.bis = h ? Math.min(d.bis, d.t0 + h / 24) : gt; toast(tt(h ? 's_g3_hyT1' : 's_g3_hyT')); }
  }
setInterval(() => { try { if (window.G && !G.paused && !document.hidden) stromWacht(); } catch (e) { /* egal */ } }, 1000);

// =====================================================================================================
// Kunden-Faktoren (je Tag einmal gerechnet) und Tageshaken
// =====================================================================================================
const KF = new Map(), KS = new Map(); let kDay = -1;
function rechne() { const s = S(); KF.clear(); KS.clear(); kDay = s.day; if (!s.b.some(b => IDS.includes(b.t))) return;
  const mul = (id, v) => KF.set(id, (KF.get(id) || 1) * v), add = (id, v) => KS.set(id, (KS.get(id) || 0) + v);
  const aw = one('abfuellwerk'); if (aw && saison() === 1) mul(aw.id, 1.15);
  const wp = one('wildpark'); if (wp) { if (rummel(wp)) mul(wp.id, 0.94); if (act(wp)) { if (wd() === 6) add(wp.id, 1.5); if (wd() === 2) add(wp.id, 2); } }
  if (hyB()) for (const q of versorgung().ja) mul(q.id, F_STROM); }
function kundF(b) { const s = S(); if (!s || !b) return 1; if (kDay !== s.day) rechne(); return KF.size ? (KF.get(b.id) || 1) : 1; }
function kundS(b) { const s = S(); if (!s || !b) return 0; if (kDay !== s.day) rechne(); return KS.size ? (KS.get(b.id) || 0) : 0; }
{ const o = GB.kundF; GB.kundF = function (b) { const f = o.apply(this, arguments); try { return f * kundF(b); } catch (e) { return f; } }; }
{ const o = GB.kundS; GB.kundS = function (b) { const f = o.apply(this, arguments); try { return f + kundS(b); } catch (e) { return f; } }; }
function nachEco() { const s = S(); if (!s || !s.b.some(b => IDS.includes(b.t))) return; ST();
  const aw = one('abfuellwerk'); if (aw) try { limoTag(aw); } catch (e) { console.warn('gross32c limo', e); }
  const wp = one('wildpark'); if (wp) try { jungtier(wp); jungFix(); ausflug(wp); } catch (e) { console.warn('gross32c wildpark', e); }
  const hy = one('wasserkraft'); if (hy) try { hy.absatz = act(hy) ? 0.55 + 0.45 * (wasserF(hy) - 0.5) / 0.5 : 1;
    if (act(hy) && lvOf(hy) >= 2) for (const f of fischteiche(hy)) if (f.absatz != null) f.absatz = Math.min(1.3, f.absatz * F_FISCH); } catch (e) { console.warn('gross32c hydro', e); }
  kDay = -1; }
{ const o = GB.nachEco; GB.nachEco = function () { const r = o.apply(this, arguments); try { nachEco(); } catch (e) { console.warn('gross32c nachEco', e); } return r; }; }

// =====================================================================================================
// Gebäudekarte
// =====================================================================================================
function karte(b, o) { o.lines = o.lines || []; const L = [], lv = lvOf(b), s = S(); ST();
  if (b.t === 'abfuellwerk') { if (!act(b)) L.push(tt('s_g3_ruht'));
    const ein = ['obst', 'honig', 'bier', 'gemuese'].filter(g => b.kette && b.kette[g] === 1).map(g => tt('s_gut_' + g)); L.push(ein.length ? tt('s_g3_ein', { a: ein.join(', ') }) : tt('s_g3_ein0'));
    const gs = geschmack(b), z = ZUTAT[gs], Li = ST().li; L.push(tt('s_g3_limo', { n: LIMO[gs] })); L.push(Li.d === s.day && Li.n ? tt('s_g3_fan', { g: tt('s_g3_grp_' + FAN[gs]), n: fmt(Li.n) }) : tt('s_g3_fan0', { g: tt('s_g3_grp_' + FAN[gs]) }));
    L.push(zutatDa(b, gs) ? tt('s_g3_zutatOk', { z: tt('s_g3_z_' + z) }) : tt('s_g3_zutatNo', { z: tt('s_g3_z_' + z), w: tt('s_g3_w_' + z) }));
    const C = cal(); L.push(Li.sj === C.year && Li.so ? tt('s_g3_sonder', { y: C.year, s: Li.so }) : tt('s_g3_sonder0')); if (saison() === 1) L.push(tt('s_g3_sommer')); L.push(tt('s_g3_export'));
    o.sort = { cur: gs, label: tt('s_g3_geschmack'), opts: GESCHM.map(k => ({ id: k, label: tt('s_g3_g_' + k) })), hint: tt('s_g3_limoH_' + gs), set: k => { if (GESCHM.includes(k)) { ST().li.w = k; kDay = -1; } } }; }
  if (b.t === 'wildpark') { const W = ST().wp; if (!act(b)) L.push(tt('s_g3_ruht'));
    const T = ['dam', 'ziege']; if (lv >= 2) T.push('eule'); if (lv >= 3) T.push('fuchs', 'luchs'); if (lv >= 4) T.push('nacht'); L.push(tt('s_g3_wpTiere', { a: T.map(k => tt('s_g3_t_' + k)).join(', ') }));
    const j = W.jung; if (j && !j.fix) L.push(tt('s_g3_jung', { a: tt('s_g3_a_' + j.art) })); else if (j) L.push(tt('s_g3_jungFix', { a: tt('s_g3_a_' + j.art), n: j.n[j.w] || j.n[0], y: j.y })); else L.push(tt('s_g3_jung0'));
    if (W.tiere.length > 1) L.push(tt('s_g3_lieb', { n: W.tiere.slice(-3).map(x => x.n + ' (' + x.y + ')').join(', ') }));
    L.push(W.aus >= 0 && W.an ? tt('s_g3_aus', { n: W.an }) : tt('s_g3_aus0')); L.push(tt('s_g3_sonntag'));
    if (lv >= 2) { const g = euleGebiet(); L.push(g ? tt('s_g3_eule', { g }) : tt('s_g3_eule0')); } else L.push(tt('s_g3_euleL'));
    if (lv >= 3) L.push(tt('s_g3_gaeste')); if (rummel(b)) L.push(tt('s_g3_laerm'));
    if (j && !j.fix) o.sort = { cur: String(j.w), label: tt('s_g3_jungN'), opts: j.n.map((n, i) => ({ id: String(i), label: n })), hint: tt('s_g3_jungH'), set: k => { const i = +k; if (i >= 0 && i < 3 && ST().wp.jung === j && !j.fix) { j.w = i; j.ok = 1; /* 34-ZIEL: bewusst gewählt */ } } }; }
  if (b.t === 'wasserkraft') { const H = ST().hy, V = versorgung(), n = wasserN(b); if (!act(b)) L.push(tt('s_g3_ruht'));
    L.push(tt('s_g3_hyStrom', { s: V.s, b: V.b })); L.push(n ? tt('s_g3_hyW', { n, p: Math.round(wasserF(b) * 100) }) : tt('s_g3_hyW0'));
    const nm = q => { try { return G.name ? G.name(q.t) : tt('s_b_' + q.t); } catch (e) { return q.t; } };
    L.push(V.ja.length ? tt('s_g3_hyVers', { a: V.ja.map(nm).join(', ') }) : tt('s_g3_hyVers0')); if (V.nein.length && act(b)) L.push(tt('s_g3_hyZu', { a: V.nein.map(nm).join(', ') }));
    L.push(tt('s_g3_hyAus' + Math.min(3, lv))); if (H.n) L.push(tt('s_g3_hyN', { n: H.n }));
    if (lv >= 2) { const F = fischteiche(b); L.push(F.length ? tt('s_g3_fischN', { n: F.length }) : tt('s_g3_fisch')); } else L.push(tt('s_g3_fisch0'));
    const h = ((s.time || 0) * 24); if (h >= 20 || h < 5) L.push(tt('s_g3_summt')); }
  o.lines.unshift(...L); }
function anschluss() {
  if (!window.G || !G.buildingInfo || !window.SIM) return false;
  if (!G.buildingInfo._g3) { const alt = G.buildingInfo; G.buildingInfo = function (b) { const o = alt.apply(this, arguments); try { if (o && b) { if (IDS.includes(b.t)) karte(b, o);
        else if (b.t && (GR.IDS.includes(b.t) || /^werk_/.test(b.t)) && hyB() && versorgung().ja.includes(b)) { o.lines = o.lines || []; o.lines.push(tt('s_g3_hyKarte')); } } } catch (e) { console.warn('gross32c karte', e); } return o; }; G.buildingInfo._g3 = 1; }
  return true; }
{ let n = 0; (function an() { let ok = false; try { ok = anschluss(); } catch (e) { /* egal */ } if (!ok && ++n < 120) setTimeout(an, 250); })(); }
window.GROSS32C = { IDS, BDEF, NEB, GUT, nachEco, kundF, kundS, karte, rechne, ST, geschmack, LIMO, sonderName, versorgung, punkte, wasserF, stromWacht, euleGebiet, rummel, gastF, jungtier, jungFix, ausflug, limoTag };
})();
