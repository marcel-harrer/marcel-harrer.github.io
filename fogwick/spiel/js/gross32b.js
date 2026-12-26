// Fogwick – Großbauten 32, Etappe 2b (Konzept „Neue Gebäude 32.md“, Abschnitt 4 + 5). Hängt sich an js/gross32.js (GROSS32: gleiche Sperre Kapitel 3 / freies Spiel,
// nie Demo, je Stadt einmal; gleiche Haken in sim.js für Gebäude, Stufen-Grafik, Ausstrahlungen, Kombos, Zusatz-Waren). Lädt NACH gross32.js und VOR sim.js.
// Spielzeugfabrik „Tumbledown Toy Works“ (7×5): Holz, Drucksachen, Strickwaren rein (Zusatz-Ware, ohne Abzug) → neue Ware „Spielwaren“ an Kaufhaus, Läden, Jahrmarkt.
// Viehmarkthalle „Valley Stockyard & Auction“ (6×5): Tiere kaufen/verkaufen (Kühe, Schafe, Hühner) – mehr Tiere in Ställen und auf Weiden = mehr Ertrag;
//   samstags Markttag: Nachwuchs wird versteigert, Lokale ringsum voller, Leute kommen zur Halle.
// Fernsehsender „Valley Vision Channel 6“ (6×4): Ruf jeden Tag, Abendprogramm, Werbeblock für Läden / Lokale / Freizeit (mehr Kunden), Drucksachen (Programmzeitung).
// Jahrmarkt „Lantern Fair“ (8×6): Stufe 1–4 (3 = Geisterbahn ab 500 Einwohnern, 4 = Freizeitpark „Mistland“ mit Achterbahn ab 800, 32-JAHR34). Buden = echte Ketten (Honig, Fleisch, Getränke,
//   Spielwaren, Drucksachen); der Zirkus (Aufgabenbrett) schlägt sein Zelt auf dem Gelände auf und bleibt eine Woche.
// Haken (alle 32-GROSS): sim.js dayOk ('frso'/'frsoS'), ecoDay-Ende (nachEco), bookDay (kundF); people.js bestPlace (kundS). Ohne gebauten Großbau geben alle 1 bzw. 0 zurück.
(() => {
'use strict';
const GR = window.GROSS32; if (!GR) { console.warn('gross32b: GROSS32 fehlt'); return; }
const IDS = ['spielfabrik', 'viehmarkt', 'tvsender', 'jahrmarkt'];
// [S] Preise laut Konzept (Stufe 1); Ausbau ~35/50/70 %, Jahrmarkt +9.000/+16.000/+28.000. Ertrag ~ Amortisation 22 Monate wie Kaufhaus/Speicher.
const BDEF = {
  spielfabrik: { w: 7, h: 5, cost: 34000, tier: 0, cat: 'industry', gewinn: 1500, jobs: 14, shift: [6, 15], days: 'mofr', macht: 'spielwaren', prodCap: 40, kfAbs: 1, up: 110, gross: 1, fx: { L: 1, r: 3 }, need: { pop: 700 }, fans: ['familie', 'arbeiter', 'jung'],
    lvs: [{ cost: 12000, gewinn: 1820, jobs: 17, prodCap: 60, up: 125 }, { cost: 16500, gewinn: 2200, jobs: 20, prodCap: 85, up: 145 }, { cost: 22000, gewinn: 2650, jobs: 24, prodCap: 110, up: 170, fx: { L: 1, P: 1, r: 4 } }] },
  viehmarkt: { w: 6, h: 5, cost: 22000, tier: 0, cat: 'farm', gewinn: 700, jobs: 5, open: [7, 15], days: 'mosa', tags: ['tiere', 'klatsch'], up: 60, gross: 1, weit: 0.6, fx: { A: 0.5, L: 0.5, r: 4 }, need: { pop: 450 }, fans: ['land', 'arbeiter'], gegner: ['fein'],
    lvs: [{ cost: 8000, gewinn: 860, jobs: 6, up: 70 }, { cost: 11000, gewinn: 1050, jobs: 8, up: 85 }, { cost: 15000, gewinn: 1280, jobs: 9, up: 100, fx: { A: 0.5, L: 0.5, P: 1, r: 4 } }] },
  tvsender: { w: 6, h: 4, cost: 40000, tier: 0, cat: 'services', gewinn: 1450, jobs: 8, shift: [8, 22], days: 'all', up: 150, gross: 1, fx: { P: 1, r: 4 }, need: { pop: 800 }, fans: ['jung', 'fein', 'familie'], gegner: ['alt'],
    lvs: [{ cost: 14000, gewinn: 1750, jobs: 10, up: 170 }, { cost: 19500, gewinn: 2100, jobs: 12, up: 195 }, { cost: 27000, gewinn: 2550, jobs: 14, up: 220, fx: { P: 2, r: 5 } }] },
  jahrmarkt: { w: 8, h: 6, cost: 12000, tier: 0, cat: 'fun', gewinn: 620, jobs: 6, open: [15, 23], days: 'frso', tags: ['musik', 'essen', 'klatsch', 'arcade'], price: 2, exp: 26, up: 50, gross: 1, weit: 0.5, fx: { P: 2, L: 2, r: 5 }, need: { pop: 250 }, fans: ['jung', 'familie'], gegner: ['alt', 'fein'],
    lvs: [{ cost: 9000, gewinn: 980, exp: 34, jobs: 9, up: 75, days: 'frsoS', open: [14, 23], fx: { P: 3, L: 2, r: 5 } }, { cost: 16000, gewinn: 1500, exp: 44, jobs: 18, up: 110, days: 'frsoS', open: [11, 23], fx: { P: 3.5, L: 2, r: 6 } },
      { cost: 28000, gewinn: 2300, exp: 56, jobs: 25, up: 160, days: 'all', open: [11, 23], fx: { P: 4, L: 2.5, r: 6 } }] },
};
const AURA = { spielfabrik: [['leben', 2, 4, 'spielzeug'], ['laerm', -1, 3, 'maschinen'], ['verkehr', -1, 3, 'lkw']], viehmarkt: [['leben', 2, 4, 'markttag'], ['geruch', -2, 3, 'stall'], ['verkehr', -1, 3, 'viehtransport']],
  tvsender: [['leben', 2, 5, 'fernsehen'], ['laerm', -1, 2, 'technik']], jahrmarkt: [['leben', 4, 6, 'rummel'], ['laerm', -2, 4, 'rummel'], ['verkehr', -1, 4, 'besucher']] };
const KOMBO = [['spielfabrik', 'saegewerk'], ['spielfabrik', 'schreinerei'], ['spielfabrik', 'druckerei'], ['spielfabrik', 'strickerei'], ['viehmarkt', 'metzgerei'], ['viehmarkt', 'vet'], ['viehmarkt', 'landmaschinen'],
  ['viehmarkt', 'dairyfarm'], ['viehmarkt', 'hof'], ['viehmarkt', 'wirtshaus'], ['tvsender', 'druckerei'], ['tvsender', 'videothek'], ['tvsender', 'diner'], ['jahrmarkt', 'imbiss'], ['jahrmarkt', 'eisdiele'], ['jahrmarkt', 'getraenkemarkt'], ['jahrmarkt', 'motel']];
// Zusatz-Waren (verknuepfung.js: ohne Abzug, Deckel +15 %). Jahrmarkt-Buden: Zuckerwatte (Honig), Würstel (Fleisch), Getränke, Losbude (Spielwaren), Plakate & Lose (Drucksachen)
const NEB = { holz: ['spielfabrik'], druck: ['spielfabrik', 'tvsender', 'jahrmarkt'], strick: ['spielfabrik'], honig: ['jahrmarkt'], fleisch: ['jahrmarkt'], getraenke: ['jahrmarkt'],
  spielwaren: ['kaufhaus', 'gemischt', 'comics', 'supermarkt', 'kiosk', 'grossmarkt', 'jahrmarkt', 'videothek'] };
const GUT = { spielwaren: { von: 'spielfabrik', roh: 'frei', an: [], min: 0.75 } };   // haltbar, Rest geht per Bahn nach auswärts → Absatz mind. 75 %
for (const k of IDS) { if (!GR.BDEF[k]) GR.BDEF[k] = BDEF[k]; if (!GR.IDS.includes(k)) GR.IDS.push(k); if (!GR.AURA[k]) GR.AURA[k] = AURA[k]; }
for (const p of KOMBO) GR.KOMBO.push(p);
for (const g in NEB) { const L = GR.NEB[g] || (GR.NEB[g] = []); for (const t of NEB[g]) if (!L.includes(t)) L.push(t); }
{ const o = GR.reg; GR.reg = (BD, CATS) => { o(BD, CATS);
  const add = (c, id, sub) => { const C = CATS.find(x => x.id === c); if (!C || C.items.includes(id)) return; C.items.push(id); if (sub && C.subs) { const S = C.subs.find(x => x.id === sub); if (S && !S.items.includes(id)) S.items.push(id); } };
  add('industry', 'spielfabrik'); add('farm', 'viehmarkt'); add('services', 'tvsender'); add('fun', 'jahrmarkt'); }; }
{ const E = window.GEB32; if (E && E.kette) { const o = E.kette; E.kette = K => { o(K); for (const g in GUT) if (!K[g]) K[g] = JSON.parse(JSON.stringify(GUT[g])); }; } }
// ---------- Texte DE/EN ----------
const DE = { s_b_spielfabrik: 'Spielzeugfabrik', s_b_spielfabrik_2: 'Spielzeugfabrik mit Laderampe', s_b_spielfabrik_3: 'Spielzeugfabrik mit Wasserturm', s_b_spielfabrik_4: 'Spielzeugfabrik mit Werksladen',
  s_d_spielfabrik: '„Tumbledown Toy Works“ – Holz, Drucksachen und Strickwaren werden zu Spielwaren für Kaufhaus, Läden und Jahrmarkt. Im Winter Sonderschichten.',
  s_b_viehmarkt: 'Viehmarkthalle', s_b_viehmarkt_2: 'Viehmarkthalle mit Schafpferch', s_b_viehmarkt_3: 'Viehmarkthalle mit Café', s_b_viehmarkt_4: 'Große Viehmarkthalle',
  s_d_viehmarkt: '„Valley Stockyard & Auction“ – Kühe und Schafe für die Weiden billiger und sofort, Zuchttiere bringen bis +35 % Ertrag, Hühner für den Hühnerhof. Samstags ist Markttag.',
  s_b_tvsender: 'Fernsehsender', s_b_tvsender_2: 'Fernsehsender mit Satelliten', s_b_tvsender_3: 'Fernsehsender mit Nachrichtenstudio', s_b_tvsender_4: 'Fernsehsender mit Großmast',
  s_d_tvsender: '„Valley Vision Channel 6“ – Lokalfernsehen fürs ganze Tal. Macht Fogwick bekannt und bringt Läden, Lokalen oder Freizeit mehr Kunden.',
  s_b_jahrmarkt: 'Festwiese', s_b_jahrmarkt_2: 'Jahrmarkt', s_b_jahrmarkt_3: 'Vergnügungspark', s_b_jahrmarkt_4: 'Freizeitpark „Mistland“',
  s_d_jahrmarkt: '„Lantern Fair“ – Buden, Karussell und Lichterketten. Die Buden brauchen Süßwaren oder Honig, Fleisch, Getränke und Spielwaren aus dem Ort. Hier schlägt auch der Zirkus sein Zelt auf.',
  s_req_pop250: 'ab 250 Einwohnern', s_req_pop450: 'ab 450 Einwohnern', s_req_pop700: 'ab 700 Einwohnern', s_req_pop800: 'ab 800 Einwohnern', s_gut_spielwaren: 'Spielwaren',
  s_auy_spielzeug: 'Spielzeug aus dem Ort', s_auy_maschinen: 'Maschinen', s_auy_lkw: 'Lastwagen', s_auy_markttag: 'Markttag', s_auy_stall: 'Stallgeruch', s_auy_viehtransport: 'Viehtransporter', s_auy_fernsehen: 'Lokalfernsehen', s_auy_technik: 'Sendetechnik', s_auy_rummel: 'Rummel', s_auy_besucher: 'Besucher',
  s_g32b_winter: 'Weihnachtszeit: Sonderschichten (+20\u00a0% Ertrag)', s_g32b_export: 'Was die Läden nicht brauchen, geht per Bahn nach auswärts.', s_g32b_ein: 'Rohstoffe aus dem Ort: {a}', s_g32b_ein0: 'Holz, Drucksachen und Strickwaren aus dem Ort machen die Fabrik besser.',
  s_g32b_herde: '{k}: {n} von {p} Plätzen', s_g32b_kuh: 'Kühe', s_g32b_schaf: 'Schafe', s_g32b_huhn: 'Hühner', s_g32b_platz0: '{k}: noch kein Platz – {w}', s_g32b_w_kuh: 'Kuhweide anlegen', s_g32b_w_schaf: 'Schafweide anlegen', s_g32b_w_huhn: 'Hühnerhof bauen',
  s_g32b_bonus: 'Zuchttiere aus der Halle: volle Weiden bis +{p}\u00a0% Ertrag', s_g32b_jetzt: 'Jetzt: Kühe +{k}\u00a0% · Schafe +{s}\u00a0% · Hühner +{h}\u00a0%',
  s_g32b_markt: 'Markttag ist samstags (in {n} Tagen): Nachwuchs wird versteigert.', s_g32b_markt0: 'Heute ist Markttag! Bester Preis, die Halle ist voll.', s_g32b_mletzt: 'Letzter Markttag: {j} Jungtiere, +{g}\u00a0G',
  s_g32b_kauf: '{n} {k} kaufen', s_g32b_kaufS: '{g}\u00a0G · frei: {f}', s_g32b_kaufV: 'kein Platz frei', s_g32b_verk: 'Ein Viertel verkaufen', s_g32b_verkS: '+{g}\u00a0G (Markttag: bester Preis)', s_g32b_verkS2: '+{g}\u00a0G · samstags mehr',
  s_g32b_gekauft: '{n} {k} gekauft und auf Ställe und Weiden verteilt.', s_g32b_verkauft: 'Tiere verkauft: +{g}\u00a0G', s_g32b_geld: 'Dafür fehlen noch {g}\u00a0G.', s_g32b_voll: 'Kein Platz mehr – {w}.',
  s_g32b_mT: 'Markttag in der Viehhalle: {j} Jungtiere, +{g}\u00a0G aus der Versteigerung. Die Lokale sind voll.', s_g32b_mT0: 'Markttag in der Viehhalle – die halbe Stadt schaut beim Versteigern zu.', s_g32b_mTj: 'Markttag in der Viehhalle: {j} Jungtiere kamen dazu und haben Platz in Ställen und Weiden. Die Lokale sind voll.',
  s_g32b_ruht: 'Ohne Personal ruht der Betrieb.', s_g32b_tvRuf: 'Jeden Abend auf Sendung: Fogwick wird im ganzen Tal bekannt.', s_g32b_tvHeute: 'Heute Abend: „{s}“',
  s_g32b_tvGast: 'Freitag in „Valley Tonight“: {n} ist zu Gast.', s_g32b_tvGastT: 'Heute Abend in „Valley Tonight“: {n} erzählt aus Fogwick – die ganze Stadt schaut zu.',
  s_g32b_wb: 'Werbeblock', s_g32b_wb_shops: 'Läden', s_g32b_wb_food: 'Lokale', s_g32b_wb_fun: 'Freizeit', s_g32b_wbH: 'Alle {k} der Stadt bekommen mehr Kunden (+{p}\u00a0% Ertrag). Wechseln kostet nichts.',
  s_g32b_fair: 'Offen: Freitag bis Sonntag abends', s_g32b_fair2: 'Offen: im Sommer täglich, sonst Freitag bis Sonntag', s_g32b_buden: 'Buden: {n} von 4 beliefert (+{p}\u00a0% Ertrag)',
  s_g32b_bude_honig: 'Zuckerwatte (Honig)', s_g32b_bude_fleisch: 'Würstelstand (Fleisch)', s_g32b_bude_getraenke: 'Getränke', s_g32b_bude_spielwaren: 'Losbude (Spielwaren)', s_g32b_budeOk: '{b}: beliefert', s_g32b_budeNo: '{b}: fehlt noch',
  s_g32b_spaeter: 'Stufe 3 (Geisterbahn) und 4 (Achterbahn) kommen mit einem späteren Update.', s_g32b_zirkus: 'Der Zirkus ist zu Gast! Noch {n} Tage (+40\u00a0% Besucher).', s_g32b_zirkusT: 'Der Zirkus hat sein Zelt auf der Lantern Fair aufgeschlagen und bleibt eine Woche!',
  s_g32b_zirkusH: 'Kommt der Zirkus (Aufgabenbrett), schlägt er hier sein Zelt auf und bleibt eine Woche.' };
const EN = { s_b_spielfabrik: 'Toy factory', s_b_spielfabrik_2: 'Toy factory with loading dock', s_b_spielfabrik_3: 'Toy factory with water tower', s_b_spielfabrik_4: 'Toy factory with factory store',
  s_d_spielfabrik: '“Tumbledown Toy Works” – turns wood, printed goods and knitwear into toys for the department store, shops and the fair. Extra shifts in winter.',
  s_b_viehmarkt: 'Livestock hall', s_b_viehmarkt_2: 'Livestock hall with sheep pen', s_b_viehmarkt_3: 'Livestock hall with café', s_b_viehmarkt_4: 'Grand livestock hall',
  s_d_viehmarkt: '“Valley Stockyard & Auction” – cows and sheep for the pastures, cheaper and right away; breeding stock brings up to +35 % yield; hens for the henhouse. Saturday is market day.',
  s_b_tvsender: 'TV station', s_b_tvsender_2: 'TV station with dishes', s_b_tvsender_3: 'TV station with newsroom', s_b_tvsender_4: 'TV station with tall mast',
  s_d_tvsender: '“Valley Vision Channel 6” – local TV for the whole valley. Makes Fogwick known and brings shops, eateries or leisure more customers.',
  s_b_jahrmarkt: 'Fairground', s_b_jahrmarkt_2: 'Funfair', s_b_jahrmarkt_3: 'Amusement park', s_b_jahrmarkt_4: 'Theme park “Mistland”',
  s_d_jahrmarkt: '“Lantern Fair” – stalls, a carousel and strings of lights. The stalls need sweets or honey, meat, drinks and toys from town. The circus pitches its tent here too.',
  s_req_pop250: 'needs 250 residents', s_req_pop450: 'needs 450 residents', s_req_pop700: 'needs 700 residents', s_req_pop800: 'needs 800 residents', s_gut_spielwaren: 'toys',
  s_auy_spielzeug: 'toys made in town', s_auy_maschinen: 'machines', s_auy_lkw: 'trucks', s_auy_markttag: 'market day', s_auy_stall: 'barn smell', s_auy_viehtransport: 'cattle trucks', s_auy_fernsehen: 'local TV', s_auy_technik: 'broadcast gear', s_auy_rummel: 'fairground fun', s_auy_besucher: 'visitors',
  s_g32b_winter: 'Christmas season: extra shifts (+20\u00a0% income)', s_g32b_export: 'Whatever the shops don’t need leaves by rail.', s_g32b_ein: 'Local materials: {a}', s_g32b_ein0: 'Wood, printed goods and knitwear from town make the factory better.',
  s_g32b_herde: '{k}: {n} of {p} places', s_g32b_kuh: 'Cows', s_g32b_schaf: 'Sheep', s_g32b_huhn: 'Hens', s_g32b_platz0: '{k}: no room yet – {w}', s_g32b_w_kuh: 'lay out a cow pasture', s_g32b_w_schaf: 'lay out a sheep pasture', s_g32b_w_huhn: 'build a henhouse',
  s_g32b_bonus: 'Breeding stock from the stockyard: full pastures up to +{p}\u00a0% yield', s_g32b_jetzt: 'Now: cows +{k}\u00a0% · sheep +{s}\u00a0% · hens +{h}\u00a0%',
  s_g32b_markt: 'Market day is Saturday (in {n} days): young animals go to auction.', s_g32b_markt0: 'Market day today! Best prices, the hall is packed.', s_g32b_mletzt: 'Last market day: {j} young animals, +{g}\u00a0G',
  s_g32b_kauf: 'Buy {n} {k}', s_g32b_kaufS: '{g}\u00a0G · room: {f}', s_g32b_kaufV: 'no room left', s_g32b_verk: 'Sell a quarter', s_g32b_verkS: '+{g}\u00a0G (market day: best price)', s_g32b_verkS2: '+{g}\u00a0G · more on Saturday',
  s_g32b_gekauft: 'Bought {n} {k} and spread them over barns and pastures.', s_g32b_verkauft: 'Animals sold: +{g}\u00a0G', s_g32b_geld: 'You still need {g}\u00a0G.', s_g32b_voll: 'No room left – {w}.',
  s_g32b_mT: 'Market day at the stockyard: {j} young animals, +{g}\u00a0G from the auction. The eateries are packed.', s_g32b_mT0: 'Market day at the stockyard – half the town watches the auction.', s_g32b_mTj: 'Market day at the stockyard: {j} young animals were born and found room in barns and pastures. The eateries are packed.',
  s_g32b_ruht: 'Without staff it stands still.', s_g32b_tvRuf: 'On air every night: Fogwick becomes known across the valley.', s_g32b_tvHeute: 'Tonight: “{s}”',
  s_g32b_tvGast: 'Friday on “Valley Tonight”: {n} is the guest.', s_g32b_tvGastT: 'Tonight on “Valley Tonight”: {n} tells stories from Fogwick – the whole town is watching.',
  s_g32b_wb: 'Ad break', s_g32b_wb_shops: 'shops', s_g32b_wb_food: 'eateries', s_g32b_wb_fun: 'leisure', s_g32b_wbH: 'All of the town’s {k} get more customers (+{p}\u00a0% income). Switching is free.',
  s_g32b_fair: 'Open: Friday to Sunday evenings', s_g32b_fair2: 'Open: daily in summer, otherwise Friday to Sunday', s_g32b_buden: 'Stalls: {n} of 4 supplied (+{p}\u00a0% income)',
  s_g32b_bude_honig: 'Cotton candy (honey)', s_g32b_bude_fleisch: 'Sausage stand (meat)', s_g32b_bude_getraenke: 'Drinks', s_g32b_bude_spielwaren: 'Prize booth (toys)', s_g32b_budeOk: '{b}: supplied', s_g32b_budeNo: '{b}: still missing',
  s_g32b_spaeter: 'Level 3 (ghost train) and 4 (roller coaster) arrive in a later update.', s_g32b_zirkus: 'The circus is in town! {n} more days (+40\u00a0% visitors).', s_g32b_zirkusT: 'The circus has pitched its big top at the Lantern Fair and stays for a week!',
  s_g32b_zirkusH: 'When the circus comes (task board), it pitches its tent here and stays a week.' };
// 32-JAHR34: Texte Stufe 3–4
Object.assign(DE, { s_jm34_fair4: 'Offen: täglich', s_jm34_lock3: 'Die Geisterbahn kommt ab 500 Einwohnern.', s_jm34_lock4: 'Mistland öffnet ab 800 Einwohnern.', s_jm34_st3: 'Geisterbahn', s_jm34_st4: 'Mistland mit Achterbahn „Mist Runner“',
  s_jm34_naechst: 'Nächste Stufe: {s} – jetzt möglich.', s_jm34_naechstP: 'Nächste Stufe: {s} ab {n} Einwohnern (jetzt {j}).', s_jm34_gb: 'Geisterbahn: {n} Mutproben bestanden',
  s_jm34_foto: 'Am Ausgang hängt ein neues Foto. Darauf ist jemand zu viel.', s_jm34_fotoB: 'Foto ansehen', s_jm34_fotoS: 'Am Ausgang der Geisterbahn', s_jm34_fotoT: 'Geisterbahn: Am Ausgang hängt ein Foto mit einem Fahrgast zu viel.',
  s_jm34_fj: 'Ferienjobs diesen Sommer: {n}', s_jm34_fj0: 'Im Sommer: Ferienjobs für {n} Jugendliche', s_jm34_fjT: '{n} und {m} haben einen Ferienjob auf der Lantern Fair – das erste eigene Geld!', s_jm34_fjT1: '{m} hat einen Ferienjob auf der Lantern Fair – das erste eigene Geld!',
  s_jm34_gast: 'Gäste von außerhalb: Motel und Hotels heute +{p}\u00a0% voller', s_jm34_gast0: 'Gäste von außerhalb: an offenen Tagen Motel und Hotels +{p}\u00a0% voller',
  s_jm34_fw: 'Samstags um 22 Uhr Feuerwerk – Gäste bleiben über Nacht. Noch {n}× schlafen.', s_jm34_fw0: 'Heute um 22 Uhr Feuerwerk über Mistland!', s_jm34_lp: 'Winter: Lichterpark – jeden Abend leuchtet ganz Mistland (+10\u00a0% Ertrag).',
  s_jm34_fwT: 'Feuerwerk über Mistland! Ganz Fogwick legt den Kopf in den Nacken.', s_jm34_lpT: 'Der Lichterpark glitzert – die Kinder drücken die Nasen an den Zaun.',
  s_jm34_mk: 'Maskottchen', s_jm34_mk_eule: 'Ozzie', s_jm34_mk_fuchs: 'Rusty', s_jm34_mk_nebel: 'Misty',
  s_jm34_mkH_eule: 'Ozzie die Eule leuchtet mit ihrer Laterne allen heim. Am Tor, auf dem Schild, in der Andenkenbude. Wechseln kostet nichts.',
  s_jm34_mkH_fuchs: 'Rusty der Fuchs, blaues Halstuch, immer als Erster in der Schlange. Am Tor, auf dem Schild, in der Andenkenbude. Wechseln kostet nichts.',
  s_jm34_mkH_nebel: 'Misty, das Nebelwölkchen mit Hut – so freundlich ist Nebel nur in Fogwick. Am Tor, auf dem Schild, in der Andenkenbude. Wechseln kostet nichts.',
  s_m_jm34mut: 'die Mutprobe in der Geisterbahn bestanden – fast ohne Augenzukneifen', s_m_jm34job: 'auf der Lantern Fair das erste eigene Geld verdient' });
Object.assign(EN, { s_jm34_fair4: 'Open: daily', s_jm34_lock3: 'The ghost train arrives at 500 residents.', s_jm34_lock4: 'Mistland opens at 800 residents.', s_jm34_st3: 'ghost train', s_jm34_st4: 'Mistland with the “Mist Runner” coaster',
  s_jm34_naechst: 'Next level: {s} – possible now.', s_jm34_naechstP: 'Next level: {s} from {n} residents (now {j}).', s_jm34_gb: 'Ghost train: {n} dares braved',
  s_jm34_foto: 'A new photo hangs at the exit. There is one rider too many in it.', s_jm34_fotoB: 'Look at the photo', s_jm34_fotoS: 'At the ghost train exit', s_jm34_fotoT: 'Ghost train: a photo at the exit shows one rider too many.',
  s_jm34_fj: 'Summer jobs this year: {n}', s_jm34_fj0: 'In summer: jobs for {n} teenagers', s_jm34_fjT: '{n} and {m} have summer jobs at the Lantern Fair – a very first wage!', s_jm34_fjT1: '{m} has a summer job at the Lantern Fair – a very first wage!',
  s_jm34_gast: 'Visitors from out of town: motel and hotels +{p}\u00a0% fuller today', s_jm34_gast0: 'Visitors from out of town: on open days motel and hotels +{p}\u00a0% fuller',
  s_jm34_fw: 'Fireworks every Saturday at 10 pm – visitors stay the night. Nights to go: {n}.', s_jm34_fw0: 'Fireworks over Mistland tonight at 10 pm!', s_jm34_lp: 'Winter: park of lights – all of Mistland glows every evening (+10\u00a0% income).',
  s_jm34_fwT: 'Fireworks over Mistland! All of Fogwick tips its head back.', s_jm34_lpT: 'The park of lights is sparkling – the kids press their noses to the fence.',
  s_jm34_mk: 'Mascot', s_jm34_mk_eule: 'Ozzie', s_jm34_mk_fuchs: 'Rusty', s_jm34_mk_nebel: 'Misty',
  s_jm34_mkH_eule: 'Ozzie the Owl holds up a lantern to light everyone home. At the gate, on the sign, in the gift stall. Switching is free.',
  s_jm34_mkH_fuchs: 'Rusty the Fox, blue neckerchief, always first in the queue. At the gate, on the sign, in the gift stall. Switching is free.',
  s_jm34_mkH_nebel: 'Misty, a little fog cloud in a hat – fog is only this friendly in Fogwick. At the gate, on the sign, in the gift stall. Switching is free.',
  s_m_jm34mut: 'braved the ghost train – eyes open nearly all the way', s_m_jm34job: 'earned a very first wage at the Lantern Fair' });
if (window.I18N) { for (const k in DE) if (I18N.de[k] == null) I18N.de[k] = DE[k]; for (const k in EN) if (I18N.en[k] == null) I18N.en[k] = EN[k]; }
{ const AR = { spielfabrik: 'eine Spielzeugfabrik', viehmarkt: 'eine Viehmarkthalle', tvsender: 'einen Fernsehsender', jahrmarkt: 'eine Festwiese' }, o = window.artB;
  if (typeof o === 'function') window.artB = id => (AR[id] && window.LANG !== 'en' ? AR[id] : o(id)); }
const SYN = { spielfabrik: 'spielzeugfabrik spielzeug spielwaren fabrik teddy toys toy factory works tumbledown',
  viehmarkt: 'viehmarkt viehmarkthalle vieh tiere kühe kuehe schafe hühner huehner auktion markt stockyard auction livestock cattle cows sheep hens',
  tvsender: 'fernsehen fernsehsender sender tv kanal channel 6 vision studio mast werbung television station',
  jahrmarkt: 'jahrmarkt festwiese rummel kirmes karussell riesenrad zirkus fair funfair fairground carousel ferris wheel lantern circus' };
{ let n = 0; (function syn() { if (window.SUCHWORT && SUCHWORT.SYN) { for (const k in SYN) if (!SUCHWORT.SYN[k]) SUCHWORT.SYN[k] = SYN[k]; try { SUCHWORT.reset(); } catch (e) { /* egal */ } return; } if (++n < 80) setTimeout(syn, 250); })(); }
// Jahrmarkt Stufe 3–4: Einwohner-Grenze (Ausbau-Knopf meldet den Hinweis); Haken über SCHULEN.upLock (sim.js upgrade)
{ let n = 0; (function ul() { const S0 = window.SCHULEN; if (S0 && typeof S0.upLock === 'function') { if (!S0.upLock.g32b) { const o = S0.upLock, w = b => { if (b && b.t === 'jahrmarkt') { const need = JM_POP[(b.lv || 1) + 1]; if (need && S() && S().people.length < need) return 's_jm34_lock' + ((b.lv || 1) + 1); } return o(b); }; w.g32b = 1;   /* 32-JAHR34: Stufe 3 ab 500, Stufe 4 ab 800 Einwohnern */ S0.upLock = w; } return; } if (++n < 80) setTimeout(ul, 250); })(); }

// ---------- gemeinsame Hilfen ----------
const tt = (k, o) => { try { return window.t(k, o); } catch (e) { return k; } };
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, window.LANG === 'en' ? ',' : '.');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const S = () => (window.G && G.S) || null;
const DB = b => { try { return SIM.DB(b); } catch (e) { return BDEF[b.t] || {}; } };
const lvOf = b => clamp(b.lv || 1, 1, 4);
const act = b => !b.closed && !b.ohneWeg && b.betrieb !== 'leer' && (!DB(b).jobs || b.staff > 0);
const one = tp => { const s = S(); return s ? s.b.find(b => b.t === tp) : null; };
const saison = () => { try { return SIM.season(); } catch (e) { return 1; } };
const wd = () => ((S() && S().day) || 0) % 7;   // 0 = Montag … 5 = Samstag
const toast = s => { try { window.ui && ui.toast && ui.toast(s); } catch (e) { /* egal */ } };
const fame = (n, k) => { try { G.debug.fame(n, k); } catch (e) { /* egal */ } };
const led = g => { const s = S(); if (!s || !g) return; s.gold += g; const L = s.ledger; if (L) { L.today.s_l_betrieb = (L.today.s_l_betrieb || 0) + g; L.month.s_l_betrieb = (L.month.s_l_betrieb || 0) + g; } };

// ---------- Viehmarkthalle: Herden der Stadt ----------
const ARTEN = ['kuh', 'schaf', 'huhn'], PREIS = { kuh: 120, schaf: 35, huhn: 5 }, PACK = { kuh: 5, schaf: 10, huhn: 25 }, WAS = { kuh: [], schaf: [], huhn: ['huehner'] };
// 32-HOF: Kühe und Schafe zählen nur noch je Weide (fl.tier / fl.h, js/hof-tiere.js) – die Halle macht sie billiger, sofort und ertragreicher. Hühner bleiben Stadt-Herde (Hühnerhof).
const TI = () => window.TIERE || null, HERDE_W = k => k === 'kuh' || k === 'schaf';
function vieh() { const s = S(); if (!s.vieh32) s.vieh32 = { kuh: 0, schaf: 0, huhn: 0, md: -1, mj: 0, mg: 0 }; const V = s.vieh32, T0 = TI(); if (T0) { V.kuh = T0.summe('kuh').n; V.schaf = T0.summe('schaf').n; } return V; }
function weiden(kuh) { const FL = window.FLAECHE, out = []; if (!FL || !FL.liste) return out; for (const id of FL.liste('weide')) { const f = FL.get(id); if (f && f.tier === (kuh ? 'kuh' : 'schaf')) out.push([id, f]); } return out; }   /* 32-HOF: Tierart statt Bild-Bit */
function plaetze() { const s = S(), P = { kuh: 0, schaf: 0, huhn: 0 }, FL = window.FLAECHE;
  for (const b of s.b) { if (b.closed) continue; const l = lvOf(b); if (b.t === 'huehner') P.huhn += 30 * l; }
  for (const [, f] of weiden(true)) P.kuh += FL.plaetze(f); for (const [, f] of weiden(false)) P.schaf += FL.plaetze(f); return P; }
const vmB = () => one('viehmarkt'), vmLv = () => { const b = vmB(); return b ? lvOf(b) : 1; };
const voll = () => 0.2 + 0.05 * (vmLv() - 1);   // [S] Bonus bei voller Herde: Stufe 1 +20 % … Stufe 4 +35 %
function fuell(k, P) { const V = vieh(), p = (P || plaetze())[k]; return p > 0 ? clamp(V[k] / p, 0, 1) : 0; }
const bonus = (k, P) => fuell(k, P) * voll();
const preisK = k => PREIS[k];   // Einkauf: fester Preis
const preisV = k => Math.round(PREIS[k] * ((wd() === 5 ? 0.85 : 0.65) + 0.03 * (vmLv() - 1)));   // Verkauf: werktags 65 %, Markttag 85 % (+3 % je Stufe, höchstens 94 %) – nie über dem Einkauf, Gewinn nur aus Nachwuchs und Ertrag
function kaufen(k) { const s = S(), b = vmB(); if (!b || !act(b)) { toast(tt('s_g32b_ruht')); return false; } if (HERDE_W(k) && TI()) return TI().fuelleAlle().n > 0;   /* 32-HOF */ const V = vieh(), P = plaetze(), frei = Math.max(0, P[k] - V[k]), n = Math.min(PACK[k], frei);
  if (n <= 0) { toast(tt('s_g32b_voll', { w: tt('s_g32b_w_' + k) })); return false; } const g = n * preisK(k); if (s.gold < g) { toast(tt('s_g32b_geld', { g: fmt(g - s.gold) })); return false; }
  s.gold -= g; const L = s.ledger; if (L) { L.today.s_l_bau = (L.today.s_l_bau || 0) - g; L.month.s_l_bau = (L.month.s_l_bau || 0) - g; } V[k] += n; neuF(); try { window.SND && SND.play('geld'); } catch (e) { /* egal */ }
  toast(tt('s_g32b_gekauft', { n, k: tt('s_g32b_' + k) })); return true; }
function verkaufen() { const V = vieh(); let g = 0; for (const k of ARTEN) { if (HERDE_W(k) && TI()) continue;   /* 32-HOF: Herden auf den Weiden verkauft man dort (Tierart wechseln) */ const n = Math.ceil(V[k] / 4); if (!n) continue; V[k] -= n; g += n * preisV(k); } if (!g) return false; led(g); neuF(); toast(tt('s_g32b_verkauft', { g: fmt(g) })); return true; }
const verkWert = () => { const V = vieh(); let g = 0; for (const k of ARTEN) if (!(HERDE_W(k) && TI())) g += Math.ceil(V[k] / 4) * preisV(k); return g; };
// Markttag (Samstag): Nachwuchs +10 % je Herde (mind. 1 ab 2 Tieren), passt in die Ställe → bleibt, Rest wird versteigert (Markttagspreis)
function markttag(b) { const s = S(), V = vieh(); if (V.md === s.day) return; V.md = s.day; const P = plaetze(); let j = 0, g = 0;
  for (const k of ARTEN) { if (HERDE_W(k) && TI()) continue; /* 32-HOF: Weiden-Nachwuchs rechnet hof-tiere.js (schon gebucht) */ const n = V[k] >= 2 ? Math.max(1, Math.round(V[k] * 0.1)) : 0; if (!n) continue; j += n; const rein = Math.min(n, Math.max(0, P[k] - V[k])); V[k] += rein; g += (n - rein) * preisV(k); }
  if (g) led(g); { const nw = TI() && TI().st && TI().st.nw; if (nw && nw.d === s.day) { j += nw.j; g += nw.g; } } V.mj = j; V.mg = g; fame(1 + lvOf(b) * 0.3, 'markttag'); toast(!j ? tt('s_g32b_mT0') : g ? tt('s_g32b_mT', { j, g: fmt(g) }) : tt('s_g32b_mTj', { j })); }
// zu viele Tiere (Weide/Stall abgerissen): Überzählige gehen zum Werktagspreis weg – nie ins Minus
function kappen() { const V = vieh(), P = plaetze(); let g = 0; for (const k of ARTEN) if (!(HERDE_W(k) && TI()) && V[k] > P[k]) { g += (V[k] - P[k]) * Math.round(PREIS[k] * 0.65); V[k] = P[k]; } if (g) led(g); }
// Wirkung nach ecoDay: Absatz der Ställe und Weiden × (1 + Bonus); Hof bekommt den halben Kuh-Bonus
function herdenWirkung() { const s = S(); if (TI()) { if (!vmB()) return; if (s.vieh32) kappen(); const v = voll(), T0 = TI(), FL = window.FLAECHE, bh = s.vieh32 ? bonus('huhn') : 0;   /* 32-HOF: Bonus je Weide nach ihrer Füllung, Hof nach seinen Kuhweiden (Stallkühe voll, umgebauter Kuhstall ganzer Bonus) */
    for (const b of s.b) { if (b.absatz == null || b.closed) continue; if (b.t === 'hof') b.absatz *= 1 + v * (b.skin === 'stall' ? 1 : 0.5) * T0.hofF(b); else if (b.t === 'huehner') b.absatz *= 1 + bh; }
    const E = s.flEco || {}; for (const [id, f] of weiden(true).concat(weiden(false))) if (E[id] && E[id].absatz != null) E[id].absatz *= 1 + v * FL.fuell(f); return; }
  if (!s.vieh32) return; kappen(); const P = plaetze(), bk = bonus('kuh', P), bs = bonus('schaf', P), bh = bonus('huhn', P);
  for (const b of s.b) { if (b.absatz == null || b.closed) continue; if (b.t === 'dairyfarm') b.absatz *= 1 + bk; else if (b.t === 'hof') b.absatz *= 1 + bk * 0.5; else if (b.t === 'huehner') b.absatz *= 1 + bh; }
  const E = s.flEco || {}; for (const [id] of weiden(true)) if (E[id] && E[id].absatz != null) E[id].absatz *= 1 + bk; for (const [id] of weiden(false)) if (E[id] && E[id].absatz != null) E[id].absatz *= 1 + bs; }
// Strickerei: gekaufte Schafe = mehr Wolle (zur Weide-Wolle dazu, höchstens volle Leistung)
{ const E = window.GEB32; if (E && E.rohF) { const o = E.rohF; E.rohF = (p, g) => { const r = o(p, g); if (g !== 'strick' || !S() || (TI() ? !vmB() : !S().vieh32)) return r; try { return Math.min(1, r + 0.25 * (TI() ? TI().fuellArt('schaf') : fuell('schaf'))); } catch (e) { return r; } };   /* 32-HOF: Füllung der Schafweiden */ } }

// ---------- Fernsehsender: Ruf, Abendprogramm, Werbeblock ----------
const SHOWS = ['Valley Tonight', 'Fogwick Morning Show', 'Harvest Hour', 'The Mayor Answers', 'Kitchen Corner with Peg', 'Friday Fright Flick', 'Rovers Sports Desk', 'Weather with Wanda', 'Fog Patrol', 'Saturday Cartoon Club'];
const show = () => { const s = S(), d = (s && s.day) || 0; return d % 7 === 4 ? SHOWS[0] : SHOWS[1 + (d * 3 + 1) % (SHOWS.length - 1)]; };
const WB = ['shops', 'food', 'fun'];
function tv() { const s = S(); if (!s.tv32) s.tv32 = { wb: 'shops', d: -1, gast: 0 }; return s.tv32; }
const wbF = () => { const b = one('tvsender'); return b && act(b) ? 0.06 + 0.03 * lvOf(b) : 0; };   // [S] Stufe 1 +9 % … Stufe 4 +18 %
function tvTag(b) { const s = S(), T = tv(); if (T.d === s.day) return; T.d = s.day; fame(0.8 + 0.2 * lvOf(b), 'fernsehen');
  if (s.day % 7 === 4) { const L = s.people.filter(p => p.role === 'erwachsen' || p.role === 'rentner'); if (L.length) { const p = L[(s.day * 7 + 3) % L.length]; T.gast = p.id; p.mood = clamp((p.mood || 0) + 2, -10, 10); p.glow = 3; fame(1, 'fernsehen');
      const n = (() => { try { return PEOPLE.name(p); } catch (e) { return p.first || ''; } })(); if (!(window.KRAFT33 && KRAFT33.warnt())) /* 33-KRAFT: höchstens 1 Zeile am Tag */ toast(tt('s_g32b_tvGastT', { n })); } } }

// ---------- Jahrmarkt: Buden, Zirkus ----------
const BUDEN = ['honig', 'fleisch', 'getraenke', 'spielwaren'];
const budeOk = (b, g) => !!b.kette && (b.kette[g] === 1 || (g === 'honig' && b.kette.suess === 1) || (g === 'getraenke' && b.kette.bier === 1) /* 32-LUECKE: Bierzelt mit Fassbier */ || (g === 'getraenke' && b.kette.limo === 1) /* 32-GROSS3: Stadt-Limo vom Abfüllwerk */);   /* 32-NEU: Zuckerwatte-Bude auch mit Süßwaren vom Süßwarenladen */
const budenOk = b => BUDEN.filter(g => budeOk(b, g)).length;
function fair() { const s = S(); if (!s.fair32) s.fair32 = { zb: -1, zd: -1 }; return s.fair32; }
const zirkusDa = () => { const s = S(), F = s && s.fair32; return !!F && F.zb >= s.day; };
function zirkusPruefen(b) { const s = S(), F = fair(), H = (s.brett && s.brett.hist) || []; const z = H.find(h => h.type === 'zirkus' && h.day > F.zd);
  if (z) { F.zd = z.day; F.zb = s.day + 7; fame(3, 'zirkus'); toast(tt('s_g32b_zirkusT')); } artZirkus(b); }
// Zirkus-Zelt auf dem Gelände: Grafik jmzirkus1/2 statt jahrmarkt1/2 (gleicher Eingang); nur ein Jahrmarkt je Stadt → Stufen-Grafik einfach umschalten
let zArt = 'jahrmarkt';   // 32-JAHR34: Bild-Schlüssel aus Zirkus + Maskottchen (artKey)
function artZirkus(b) { if (!window.SIM || !SIM.LVA) return; const k = artKey(b); if (k === zArt && SIM.LVA.jahrmarkt === k) return; const A = window.ART2; if (k !== 'jahrmarkt' && A && A.has && !A.has(k + '1')) return;
  zArt = k; SIM.LVA.jahrmarkt = k; try { b && window.VIEW && VIEW.changed('b', b); } catch (e) { /* egal */ } }

// ---------- 32-JAHR34: Jahrmarkt Stufe 3 „Vergnügungspark“ (Geisterbahn) und 4 „Mistland“ (Achterbahn) ----------
// Stufe 3 (ab 500 Einwohnern): Geisterbahn – an offenen Tagen machen 2 Kinder ihre Mutprobe (Laune, Erinnerung); am Ausgang hängt manchmal ein Foto mit einer Figur zu viel
//   (Fundstück-Reihe „Geisterbahn-Fotos“, 5 Teile, Knopf auf der Karte – Wilma fährt mit, erschreckt niemanden). Ferienjobs im Sommer: 2 Jugendliche (Stufe 4: 4) – erster Job als Erinnerung.
//   Gäste von außerhalb: an offenen Tagen Motel/Hotels +4 % Belegung (Stufe 4: +8 %).
// Stufe 4 (ab 800 Einwohnern): Samstags-Feuerwerk (Frühling bis Herbst, ~22 Uhr, kurz): Laune stadtweit +0,5, Gäste bleiben über Nacht (+8 % Belegung zusätzlich); Winter: Lichterpark
//   (Jahrmarkt +10 %, samstags glitzert es, Kinder freuen sich). Maskottchen wählen (Eule / Fuchs / Wolke, Standard Eule) – am Tor, auf dem Schild, in der Andenkenbude.
// Rechnen nur beim Tageswechsel. Speicher: S.fair32 += { gbN, gbD, foto, fj, fw, fwS, mk } – alte Stände bekommen die Felder still, bis zum Ausbau ändert sich nichts.
const JM_POP = { 3: 500, 4: 800 }, MASKO = ['eule', 'fuchs', 'nebel'];
const cal = () => { try { return SIM.calendar(); } catch (e) { return { season: saison(), year: 1985, wd: wd(), hour: 12 }; } };
const pn = p => { try { return PEOPLE.name(p); } catch (e) { return (p && p.first) || ''; } };
const memP = (p, k, o) => { try { PEOPLE.mem(p, k, o); } catch (e) { /* egal */ } };
function f34() { const F = fair(); if (F.gbN == null) { F.gbN = 0; F.gbD = -1; F.foto = ''; F.fj = { y: -1, ids: [] }; F.fw = -1; F.fwS = -1; } if (!F.fj || !Array.isArray(F.fj.ids)) F.fj = { y: -1, ids: [] }; if (!MASKO.includes(F.mk)) F.mk = 'eule'; return F; }
const jmOffen = lv => lv >= 4 || wd() >= 4 || saison() === 1;   // Stufe 3: Fr–So, im Sommer täglich · Stufe 4: täglich
const fwTag = lv => lv >= 4 && wd() === 5 && saison() !== 3;   // Samstag, nicht im Winter
const lichterTag = lv => lv >= 4 && wd() === 5 && saison() === 3;
const kinder = () => S().people.filter(p => p.role === 'schueler' && p.age >= 7 && p.age < 16);
const jugend = () => S().people.filter(p => p.role === 'schueler' && p.age >= 15 && p.age < 18 && !p.job);
const waehle = (L, n, sd) => { const out = []; for (let i = 0; i < L.length && out.length < n; i++) { const p = L[(sd + i * 7) % L.length]; if (!out.includes(p)) out.push(p); } return out; };
// Gäste von außerhalb: Belegung der Häuser mit Zimmern (Haken K3GAST.occF in gastCalc, sim.js) – nur mit Jahrmarkt ab Stufe 3, sonst 1
function gastF() { const jm = one('jahrmarkt'); if (!jm || !act(jm)) return 1; const l = lvOf(jm); if (l < 3 || !jmOffen(l)) return 1; return 1 + (l >= 4 ? 0.08 : 0.04) + (fwTag(l) ? 0.08 : 0); }
{ let n = 0; (function og() { const GA = window.K3GAST; if (GA && typeof GA.occF === 'function') { if (!GA.occF.jm34) { const o0 = GA.occF, w = function (b) { const v = o0.apply(this, arguments); try { return v * gastF(); } catch (e) { return v; } }; w.jm34 = 1; GA.occF = w; } return; } if (++n < 120) setTimeout(og, 250); })(); }
// ---------- Fundstück-Reihe „Geisterbahn-Fotos“ (Muster wie Reihe 13 im Theater, js/kraft32.js) ----------
const GF = ['gf_wagen3', 'gf_winken', 'gf_hut', 'gf_laterne', 'gf_vorne'];
const GFT = {
  gf_wagen3: [['Foto: Wagen 3', 'Zwei Kinder kreischen vor Vergnügen in Wagen 3. Hinter ihnen sitzt eine junge Frau mit Glockenhut, hält sich sehr ordentlich am Bügel fest und macht große Augen. Wagen 3 hat nur zwei Plätze.'],
    ['Photo: Car 3', 'Two kids shriek with delight in car 3. Behind them sits a young woman in a cloche hat, holding the bar very properly, eyes wide. Car 3 only has two seats.']],
  gf_winken: [['Verwackeltes Foto', 'Alles verwackelt – der Wagen, die Kurve, die Papierfledermäuse. Nur eine blasse Hand ist scharf. Sie winkt in die Kamera, ein wenig schüchtern, so wie man aus einem Zugfenster winkt.'],
    ['Blurry photo', 'All a blur – the car, the bend, the paper bats. Only one pale hand is sharp. It waves at the camera, a little shyly, the way you wave from a train window.']],
  gf_hut: [['Foto mit Glockenhut', 'Der kleine Junge kneift die Augen fest zu. Neben ihm hält eine junge Frau mit Glockenhut ein kleines Licht für ihn hoch. Er sagt, er saß allein. Und dunkel war es drinnen gar nicht.'],
    ['Photo with a cloche hat', 'The little boy has his eyes squeezed shut. Beside him a young woman in a cloche hat holds up a small light for him. He says he rode alone. And that it was not dark in there at all.']],
  gf_laterne: [['Foto vom leeren Wagen', 'Ein leerer Wagen rollt aus dem Ausgang. Auf dem Sitz steht eine kleine Laterne und brennt. Als der Schausteller nachsieht, ist sie fort. Der Sitz ist warm. Seitdem hat im Dunkeln kein Kind mehr geweint.'],
    ['Photo of an empty car', 'An empty car rolls out at the exit. On the seat stands a little lantern, still lit. When the showman looks, it is gone. The seat is warm. Since then, not one child has cried in the dark.']],
  gf_vorne: [['Ganz vorne', 'Diesmal sitzt sie allein im ersten Wagen, beide Arme hoch, der Hut schief, und lacht. Hinten drauf, mit blassem Bleistift: „Lange genug gewartet. Jetzt fahre ich mit. – W.“'],
    ['Right at the front', 'This time she rides alone in the front car, both arms up, hat askew, laughing. On the back, in faded pencil: “I have waited long enough. Now I ride. – W.”']] };
// Bildchen 16×16 (Farben aus fund.js IPAL): Sofortbild mit weißem Rand, dunkles Inneres, Wagen rot, Kinder hautfarben, Wilma blass
const GFICO = (() => { const mk = paint => { const g = []; for (let r = 0; r < 16; r++) g.push('.'.repeat(16).split(''));
    const set = (r, c, ch) => { if (r >= 0 && r < 16 && c >= 0 && c < 16) g[r][c] = ch; };
    for (let r = 1; r <= 14; r++) for (let c = 2; c <= 13; c++) set(r, c, r <= 9 && r >= 2 && c >= 3 && c <= 12 ? 'e' : 'w'); for (let c = 5; c <= 10; c++) set(12, c, 'a');
    paint(set); return g.map(r => r.join('')); };
  const wagen = set => { for (let c = 3; c <= 11; c++) { set(8, c, 'r'); set(9, c, 'R'); } set(6, 12, 'R'); set(7, 12, 'R'); set(8, 12, 'R'); set(9, 12, 'R'); };
  const kind = (set, c, hair, hoch) => { set(5, c, hair); set(5, c + 1, hair); for (const r of [6, 7]) { set(r, c, 's'); set(r, c + 1, 's'); } if (hoch) { set(4, c - 1, 's'); set(3, c - 1, 's'); set(4, c + 2, 's'); set(3, c + 2, 's'); } };
  const frau = (set, c, hoch) => { set(5, c - 1, 'b'); set(5, c, 'b'); set(5, c + 1, 'b'); set(5, c + 2, 'b'); set(4, c, 'B'); set(4, c + 1, 'B'); for (const r of [6, 7]) { set(r, c, 'c'); set(r, c + 1, 'c'); }
    if (hoch) { set(3, c - 1, 'c'); set(4, c - 1, 'c'); set(3, c + 2, 'c'); set(2, c + 2, 'c'); } };
  return {
    gf_wagen3: mk(set => { wagen(set); kind(set, 10, 'N', 1); kind(set, 7, 'Y', 0); frau(set, 4, 0); }),
    gf_winken: mk(set => { for (let r = 4; r <= 9; r++) for (let c = 3; c <= 9; c++) if ((r + c) % 2) set(r, c, r > 7 ? 'R' : 'A'); set(3, 10, 'c'); set(4, 10, 'c'); set(4, 11, 'c'); set(5, 10, 'c'); set(5, 11, 'c'); set(2, 10, 'c'); set(2, 12, 'c'); set(3, 12, 'c'); set(2, 11, 'c'); }),
    gf_hut: mk(set => { wagen(set); kind(set, 5, 'N', 0); set(6, 5, 'S'); set(6, 6, 'S'); frau(set, 9, 0); set(7, 8, 'l'); }),
    gf_laterne: mk(set => { wagen(set); set(4, 7, 'a'); set(5, 6, 'a'); set(5, 8, 'a'); set(6, 7, 'y'); set(7, 7, 'Y'); set(6, 6, 'l'); set(6, 8, 'l'); set(7, 6, 'l'); set(7, 8, 'l'); set(5, 7, 'l'); }),
    gf_vorne: mk(set => { wagen(set); frau(set, 8, 1); }) }; })();
let gfOk = 0;
const gfItem = (id, i) => ({ id, gebiet: '*', how: 'jm34foto', n: i + 1, ico: id, kette: 'jm34_fotos', reward: i === GF.length - 1 ? { fame: 2, herz: 1 } : { fame: 2 }, de: GFT[id][0], en: GFT[id][1], ab: 3, k3: 1, nach: i ? GF[i - 1] : undefined });
function gfReg() { const FU = window.FUND; if (!FU || !FU.add) return false;
  if (!gfOk) { gfOk = 1; FU.add([], { jm34_fotos: { de: 'Geisterbahn-Fotos', en: 'Ghost Train Photos', ids: GF.slice(), bonus: { herz: 3 }, k3: 1, who: 'wilma',
    say: ['Zu meiner Zeit hieß ein Gleis: warten. Dieses hier fährt im Kreis und bringt einen immer zurück. Ich sitze jetzt ganz vorne, {name}. Danke.', 'In my day, a track meant waiting. This one runs in a circle and always brings you back. I sit right at the front now, {name}. Thank you.'] } }, GFICO); }
  const FF = (S() && S().flags && S().flags.fund) || {}; FU.add(GF.map(gfItem).filter(f => FF[f.id])); return true; }   // nur Gefundene eintragen (sonst zählt fund.js offene Teile mit)
const gfNext = () => { const s = S(), FF = (s && s.flags && s.flags.fund) || {}; return window.FUND ? GF.find(id => !FF[id]) || '' : ''; };
function gfAnsehen(b) { const F = f34(); if (!F.foto || !window.FUND || !gfReg()) return false; const id = F.foto, i = GF.indexOf(id), d = DB(b); F.foto = ''; if (i < 0) return false;
  FUND.add([gfItem(id, i)]); setTimeout(() => { try { ui.close(); } catch (e) { /* egal */ } }, 40);   // Karte zu, damit die Fund-Karte gleich kommt (der Spieler hat selbst getippt)
  return FUND.reveal(id, (b.x + (d.w || 8) / 2) * 16, (b.y + (d.h || 6) / 2) * 16); }
// ---------- Tag (aus nachEco): Mutprobe, Foto, Ferienjobs, Feuerwerk / Lichterpark ----------
function jmTag(b) { const s = S(), F = f34(), lv = lvOf(b); if (lv < 3 || !act(b) || F.gbD === s.day) return; F.gbD = s.day; const C = cal(); let msg = '';
  if (jmOffen(lv)) { const M = waehle(kinder(), lv >= 4 ? 3 : 2, s.day * 5 + 3); for (const p of M) { p.mood = clamp((p.mood || 0) + 1.5, -10, 10); p.glow = Math.max(p.glow || 0, 2); memP(p, 'jm34mut'); } F.gbN += M.length;
    if (!F.foto && M.length && F.gbN >= 3 && (s.day * 5 + 2) % (lv >= 4 ? 4 : 6) === 0) { const id = gfNext(); if (id) { F.foto = id; msg = tt('s_jm34_fotoT'); } } }
  if (C.season === 1 && F.fj.y !== C.year) { const J = waehle(jugend(), lv >= 4 ? 4 : 2, s.day * 3 + 1); if (J.length) { F.fj = { y: C.year, ids: J.map(p => p.id) };
      for (const p of J) { p.mood = clamp((p.mood || 0) + 2, -10, 10); p.glow = 3; p.fj32 = C.year; p.heimat32 = 1; memP(p, 'jm34job', { fix: 1 }); }
      if (!msg) msg = tt(J.length > 1 ? 's_jm34_fjT' : 's_jm34_fjT1', { n: J.slice(0, -1).map(pn).join(', '), m: pn(J[J.length - 1]) }); } }
  if (fwTag(lv)) { F.fw = s.day; for (const p of s.people) p.mood = clamp((p.mood || 0) + 0.5, -10, 10); fame(1.5, 'feuerwerk'); }
  else if (lichterTag(lv)) { F.fw = s.day; for (const p of s.people) p.mood = clamp((p.mood || 0) + (p.role === 'schueler' ? 0.8 : 0.3), -10, 10); fame(1, 'lichterpark'); }
  if (msg) toast(msg); }
// Feuerwerk am Abend (Samstag ~22 Uhr): kurz und leicht (7 Raketen, je ~70 Funken) – über dem Gelände, von der ganzen Stadt aus zu sehen. Winter: Glitzern über dem Lichterpark.
const FWC = [['#ffd27a', '#fff3c0'], ['#ff9ab0', '#ffe0ea'], ['#9fe8ff', '#ffffff'], ['#b6f59a', '#fffbd0'], ['#c8a0ff', '#f0e0ff']];
function feuerwerk(b, winter) { const d = DB(b), cx = (b.x + (d.w || 8) / 2) * 16, cy = (b.y + (d.h || 6) / 2) * 16, P0 = (k, x, y, o) => { try { SIM.addP(k, x, y, o); } catch (e) { /* egal */ } };
  if (winter) { for (let k = 0; k < 6; k++) setTimeout(() => { for (let i = 0; i < 8; i++) P0('spark', cx + (Math.random() - 0.5) * 110, cy + (Math.random() - 0.5) * 80, { z: 8 + Math.random() * 30, vx: 0, vy: 0, vz: -3, g: 0, life: 1.4, col: i % 2 ? '#fff3c0' : '#9fe8ff' }); }, k * 400); return; }
  for (let k = 0; k < 7; k++) setTimeout(() => { const x = cx + (Math.random() - 0.5) * 140, y = cy + (Math.random() - 0.5) * 70, z = 80 + Math.random() * 40, cc = FWC[k % FWC.length];
    for (let i = 0; i < 5; i++) P0('spark', x, y, { z: z * i / 5, vx: 0, vz: 4, g: 0, life: 0.35, col: '#fff3c0' });
    setTimeout(() => { try { window.SND && SND.play('klick'); } catch (e) { /* egal */ } for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, sp = 24 + Math.random() * 26, vx = Math.cos(a) * sp, vy = Math.sin(a) * sp * 0.5, vz = Math.sin(a * 3) * 10 + 4, life = 1.2 + Math.random() * 0.6, col = i % 2 ? cc[0] : cc[1];
      P0('spark', x, y, { z, vx, vy, vz, life, col }); P0('spark', x + 0.8, y, { z: z + 0.8, vx, vy, vz, life, col }); } }, 300); }, k * 450); }
setInterval(() => { try { const s = S(); if (!s || !s.fair32) return; const F = s.fair32; if (F.fw !== s.day || F.fwS === s.day || window.G.paused || document.hidden) return;
  const h = (s.time || 0) * 24; if (h < 21.5 || h >= 23.9) return; const b = one('jahrmarkt'); if (!b || lvOf(b) < 4) return; F.fwS = s.day; const w = saison() === 3; feuerwerk(b, w); toast(tt(w ? 's_jm34_lpT' : 's_jm34_fwT')); } catch (e) { /* egal */ } }, 1000);
// Grafik: Maskottchen (nur Stufe 4) und Zirkus zusammen – Bild-Schlüssel jahrmarkt / jmzirkus / jm<m> / jmz<m> (js/art-gross32b.js)
function artKey(b) { const z = zirkusDa(), mk = b && lvOf(b) >= 4 ? f34().mk : 'eule'; return mk === 'eule' ? (z ? 'jmzirkus' : 'jahrmarkt') : (z ? 'jmz' : 'jm') + mk; }

// ---------- Kunden-Faktoren (je Tag einmal gerechnet, Abfrage aus bookDay / people.js) ----------
const KF = new Map(), KS = new Map(); let kDay = -1;
function neuF() { kDay = -1; }
function rechne() { const s = S(); KF.clear(); KS.clear(); kDay = s.day; if (!s.b.some(b => IDS.includes(b.t))) return;
  const add = (M, id, v, mul) => M.set(id, mul ? (M.get(id) || 1) * v : (M.get(id) || 0) + v);
  // Fernsehen: Werbeblock für eine Gruppe
  const f = wbF(); if (f) { const cat = tv().wb; for (const b of s.b) { const d = DB(b); if (d.cat === cat && d.gewinn && !IDS.includes(b.t)) { add(KF, b.id, 1 + f, 1); if (d.tags && d.tags.length) add(KS, b.id, 1.5 + f * 10, 0); } } }
  // Markttag: Halle voll, die Stadt ist voller Bauern – alle Lokale +10 %, die nahen (16 Felder) +15 %
  const vm = vmB(); if (vm && act(vm) && wd() === 5) { add(KS, vm.id, 4, 0); for (const b of s.b) { const d = DB(b); if (d.cat === 'food' && d.gewinn) add(KF, b.id, Math.abs(b.x - vm.x) + Math.abs(b.y - vm.y) <= 16 ? 1.15 : 1.1, 1); } }
  // Spielzeugfabrik: Weihnachts-Sonderschichten
  const sf = one('spielfabrik'); if (sf && saison() === 3) add(KF, sf.id, 1.2, 1);
  // Jahrmarkt: je belieferte Bude +6 %, Zirkus +40 % und mehr Besucher; Sommer (Stufe 2) +10 %
  const jm = one('jahrmarkt'); if (jm) { let x = 1 + 0.06 * budenOk(jm); if (zirkusDa()) { x *= 1.4; add(KS, jm.id, 3, 0); } if (lvOf(jm) >= 2 && saison() === 1) x *= 1.1; add(KF, jm.id, x, 1);
    if (act(jm) && lvOf(jm) >= 3) { const l = lvOf(jm); if (jmOffen(l)) add(KS, jm.id, l >= 4 ? 2 : 1, 0); if (l >= 4 && saison() === 3) add(KF, jm.id, 1.1, 1); } } }   /* 32-JAHR34: mehr Besucher (Geisterbahn, Mistland), Winter: Lichterpark */
function kundF(b) { const s = S(); if (!s || !b) return 1; if (kDay !== s.day) rechne(); return KF.size ? (KF.get(b.id) || 1) : 1; }
function kundS(b) { const s = S(); if (!s || !b) return 0; if (kDay !== s.day) rechne(); return KS.size ? (KS.get(b.id) || 0) : 0; }

// ---------- Tageshaken (sim.js ecoDay-Ende) ----------
function nachEco() { const s = S(); if (!s) return;
  try { herdenWirkung(); } catch (e) { console.warn('gross32b vieh', e); }
  const vm = vmB(); if (vm && act(vm) && wd() === 5) try { markttag(vm); } catch (e) { console.warn('gross32b markt', e); }
  if (vm) vm.absatz = clamp(0.7 + 0.1 * ARTEN.filter(k => (s.vieh32 || {})[k] > 0).length + (wd() === 5 ? 0.2 : 0), 0.7, 1.2);
  const tvb = one('tvsender'); if (tvb && act(tvb)) try { tvTag(tvb); } catch (e) { console.warn('gross32b tv', e); }
  const jm = one('jahrmarkt'); if (jm) { try { zirkusPruefen(jm); } catch (e) { console.warn('gross32b zirkus', e); } try { jmTag(jm); } catch (e) { console.warn('gross32b jm34', e); } } else if (zArt !== 'jahrmarkt') { zArt = 'jahrmarkt'; try { SIM.LVA.jahrmarkt = 'jahrmarkt'; } catch (e) { /* egal */ } }   /* 32-JAHR34: jmTag */
  neuF(); }

// ---------- Gebäudekarte ----------
function karte(b, o) { o.lines = o.lines || []; const L = []; const lv = lvOf(b);
  if (b.t === 'spielfabrik') { const ein = ['holz', 'druck', 'strick'].filter(g => b.kette && b.kette[g] === 1).map(g => tt('s_gut_' + g)); L.push(ein.length ? tt('s_g32b_ein', { a: ein.join(', ') }) : tt('s_g32b_ein0')); if (saison() === 3) L.push(tt('s_g32b_winter')); L.push(tt('s_g32b_export')); }
  if (b.t === 'viehmarkt') { const V = vieh(), P = plaetze(); if (!act(b)) L.push(tt('s_g32b_ruht'));
    for (const k of ARTEN) { if (HERDE_W(k) && TI()) { const q = TI().summe(k); L.push(q.w ? tt('s_32h_vmW', { k: tt('s_g32b_' + k), n: fmt(q.n), p: fmt(q.p), w: q.w }) : tt('s_32h_vmW0', { k: tt('s_g32b_' + k), ww: tt('s_32h_' + k + 'W') })); continue; }   /* 32-HOF */
      L.push(P[k] > 0 ? tt('s_g32b_herde', { k: tt('s_g32b_' + k), n: fmt(V[k]), p: fmt(P[k]) }) : tt('s_g32b_platz0', { k: tt('s_g32b_' + k), w: tt('s_g32b_w_' + k) })); }
    L.push(tt('s_g32b_bonus', { p: Math.round(voll() * 100) })); if (V.kuh || V.schaf || V.huhn) L.push(tt('s_g32b_jetzt', { k: Math.round(bonus('kuh', P) * 100), s: Math.round(bonus('schaf', P) * 100), h: Math.round(bonus('huhn', P) * 100) }));
    L.push(wd() === 5 ? tt('s_g32b_markt0') : tt('s_g32b_markt', { n: (5 - wd() + 7) % 7 })); if (V.md >= 0 && V.mj) L.push(tt('s_g32b_mletzt', { j: V.mj, g: fmt(V.mg) }));
    o.actions = o.actions || []; if (TI()) { const w = TI().fuelleAlleWert(); o.actions.push({ id: 'v32fill', label: tt('s_32h_vmFill'), sub: w.n ? tt('s_32h_vmFillS', { n: fmt(w.n), g: fmt(w.g) }) : tt('s_32h_vmFillV'), fn: () => { if (!act(b)) { toast(tt('s_g32b_ruht')); return false; } return TI().fuelleAlle().n > 0; } }); }   /* 32-HOF: Sammel-Knopf */
    for (const k of ARTEN) { if (HERDE_W(k) && TI()) continue; const fr = Math.max(0, P[k] - V[k]), n = Math.min(PACK[k], fr) || PACK[k];
      o.actions.push({ id: 'v32' + k, label: tt('s_g32b_kauf', { n, k: tt('s_g32b_' + k) }), sub: fr ? tt('s_g32b_kaufS', { g: fmt(n * preisK(k)), f: fmt(fr) }) : tt('s_g32b_kaufV'), fn: () => kaufen(k) }); }
    const vw = verkWert(); if (vw) o.actions.push({ id: 'v32verk', label: tt(TI() ? 's_32h_vmVerk' : 's_g32b_verk'), sub: tt(wd() === 5 ? 's_g32b_verkS' : 's_g32b_verkS2', { g: fmt(vw) }), fn: () => verkaufen() }); }
  if (b.t === 'tvsender') { const T = tv(); L.push(tt('s_g32b_tvRuf'), tt('s_g32b_tvHeute', { s: show() })); if (!act(b)) L.push(tt('s_g32b_ruht'));
    const g = S().people.find(p => p.id === T.gast); if (g) L.push(tt('s_g32b_tvGast', { n: (() => { try { return PEOPLE.name(g); } catch (e) { return g.first || ''; } })() }));
    const p = Math.round((0.06 + 0.03 * lv) * 100);
    o.sort = { cur: T.wb, label: tt('s_g32b_wb'), opts: WB.map(k => ({ id: k, label: tt('s_g32b_wb_' + k) })), hint: tt('s_g32b_wbH', { k: tt('s_g32b_wb_' + T.wb), p }), set: k => { if (WB.includes(k)) { tv().wb = k; neuF(); } } }; }
  if (b.t === 'jahrmarkt') { L.push(tt(lv >= 4 ? 's_jm34_fair4' : lv >= 2 ? 's_g32b_fair2' : 's_g32b_fair'));   /* 32-JAHR34 */ if (zirkusDa()) L.push(tt('s_g32b_zirkus', { n: Math.max(1, fair().zb - S().day + 1) }));
    const n = budenOk(b); L.push(tt('s_g32b_buden', { n, p: n * 6 })); for (const g of BUDEN) L.push(tt(budeOk(b, g) ? 's_g32b_budeOk' : 's_g32b_budeNo', { b: tt('s_g32b_bude_' + g) }));   /* 32-NEU: budeOk */
    if (!zirkusDa()) L.push(tt('s_g32b_zirkusH')); karte34(b, o, L); }   /* 32-JAHR34: Stufe 3–4 freigeschaltet (Einwohner-Grenze über upLock) */
  o.lines.unshift(...L); }
// 32-JAHR34: Karten-Zeilen Stufe 3–4 (Geisterbahn, Ferienjobs, Gäste, Feuerwerk / Lichterpark, nächste Stufe), Foto-Knopf, Maskottchen-Wahl (3 Bild-Knöpfe)
function karte34(b, o, L) { const lv = lvOf(b), F = f34(), pop = S().people.length;
  if (lv >= 3) { L.push(tt('s_jm34_gb', { n: fmt(F.gbN) })); if (F.foto) L.push(tt('s_jm34_foto'));
    const C = cal(), J = F.fj.y === C.year ? F.fj.ids.map(id => S().people.find(p => p.id === id)).filter(Boolean) : [];
    L.push(C.season === 1 && J.length ? tt('s_jm34_fj', { n: J.map(pn).join(', ') }) : tt('s_jm34_fj0', { n: lv >= 4 ? 4 : 2 }));
    const g = Math.round((gastF() - 1) * 100); L.push(g ? tt('s_jm34_gast', { p: g }) : tt('s_jm34_gast0', { p: lv >= 4 ? 8 : 4 })); }
  if (lv >= 4) L.push(saison() === 3 ? tt('s_jm34_lp') : wd() === 5 ? tt('s_jm34_fw0') : tt('s_jm34_fw', { n: (5 - wd() + 7) % 7 }));
  if (lv >= 2 && lv < 4) { const nx = lv + 1, need = JM_POP[nx]; L.push(tt(pop >= need ? 's_jm34_naechst' : 's_jm34_naechstP', { s: tt('s_jm34_st' + nx), n: fmt(need), j: fmt(pop) })); }
  if (F.foto && lv >= 3) { o.actions = o.actions || []; o.actions.unshift({ id: 'jm34foto', label: tt('s_jm34_fotoB'), sub: tt('s_jm34_fotoS'), fn: () => gfAnsehen(b) }); }
  if (lv >= 4) o.sort = { cur: F.mk, label: tt('s_jm34_mk'), opts: MASKO.map(k => ({ id: k, label: tt('s_jm34_mk_' + k) })), hint: tt('s_jm34_mkH_' + F.mk), set: k => { if (MASKO.includes(k)) { f34().mk = k; artZirkus(b); } } }; }
function anschluss() {
  if (!window.G || !G.buildingInfo || !window.SIM) return false;
  if (!G.buildingInfo._g32b) { const alt = G.buildingInfo; G.buildingInfo = function (b) { const o = alt.apply(this, arguments); try { if (o && b && IDS.includes(b.t)) karte(b, o); } catch (e) { console.warn('gross32b karte', e); } return o; }; G.buildingInfo._g32b = 1; }
  { const jm = one('jahrmarkt'); if (jm) artZirkus(jm); }
  return true; }
{ let n = 0; (function an() { let ok = false; try { ok = anschluss(); } catch (e) { /* egal */ } if (!ok && ++n < 120) setTimeout(an, 250); })(); }
window.GROSS32B = { IDS, BDEF, NEB, GUT, nachEco, kundF, kundS, karte, plaetze, vieh, kaufen, verkaufen, markttag, bonus, fuell, tv, show, budenOk, zirkusDa, fair, artZirkus, rechne,
  jm34: { f34, jmTag, gastF, artKey, feuerwerk, gfNext, gfAnsehen, JM_POP, MASKO } };   /* 32-JAHR34 */
})();
