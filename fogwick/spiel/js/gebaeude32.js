// Fogwick – Neue Gebäude 32 (Konzept „Neue Gebäude 32.md“, Runde 1). Etappe 1a: Getränkemarkt „Fizz & Barrel“, Brauerei „Old Fogger Brewing Co.“,
// Gärtnerei „Dewleaf Market Garden“, Imkerei „Humblebee Apiary“. Etappe 1b: Fischteich + Räucherei „Mistwater Trout“, Strickerei „Loom & Lamb“,
// Kaffeerösterei „Fogbean Roasters“, Druckerei „Inkwell & Sons Press“. Rohware aus der Umgebung (rohF): Wasser für den Fischteich, Schafweide für die Strickerei. Grafik: js/art-neu32.js. Lädt VOR sim.js (wie reparatur-katalog.js).
// sim.js holt sich über Haken (// 32-NEU) die Gebäude (reg), Ausstrahlungen (AURA), Nachbar-Kombos (KOMBO), Waren (kette) und die Stufen-Grafik (IDS → LVA).
// Waren (Kette): Feld → Brauerei (Bier & Limo) → Getränkemarkt (Stamm, ohne Abzug) → Getränke an Lokale (Zusatz) · Gärtnerei → Gemüse (Lokale, Läden) + Blumen
// (Blumenladen = Stamm ohne Abzug) · Imkerei → Honig (Bäckerei, Café, Hofladen …, auch die Brauerei). Zusatz-Abnehmer + Deckel +15 % stehen in verknuepfung.js (32-NEU).
// Bestehende Betriebe verlieren nie etwas: neue Waren sind bei ihnen immer Zusatz-Ware (fehlt sie, kein Abzug), alte Lieferpartner behalten ihren Platz.
(() => {
'use strict';
const IDS = ['getraenkemarkt', 'brauerei', 'gaertnerei', 'imkerei', 'fischteich', 'strickerei', 'roesterei', 'druckerei'];
// Werte wie vergleichbare Betriebe (Metzgerei, Molkerei, Hofladen, Obstgarten); Preis = Stufe 1 laut Konzept, Freischaltung über Einwohner (need.pop)
const BDEF = {
  getraenkemarkt: { w: 3, h: 2, cost: 1500, tier: 0, cat: 'shops', gewinn: 75, jobs: 2, open: [8, 19], days: 'mosa', tags: ['shopping', 'trinken'], price: 1, exp: 9, lease: 1, macht: 'getraenke', prodCap: 20, fx: { P: 0.5, r: 2 }, need: { pop: 50 }, fans: ['arbeiter', 'jung'],
    lvs: [{ cost: 850, gewinn: 95, exp: 11, prodCap: 35 }, { cost: 1400, gewinn: 120, exp: 13, prodCap: 55, jobs: 3 }, { cost: 2200, gewinn: 150, exp: 16, prodCap: 80, jobs: 4 }] },
  brauerei: { w: 3, h: 3, cost: 3200, tier: 0, cat: 'industry', gewinn: 165, jobs: 4, shift: [6, 15], days: 'mofr', lease: 1, macht: 'bier', prodCap: 20, kfAbs: 1, fx: { A: 0.4, r: 3 }, need: { pop: 130, quest: 'felder' }, fans: ['arbeiter', 'land'], gegner: ['fein'],
    lvs: [{ cost: 1800, gewinn: 210, prodCap: 35 }, { cost: 3000, gewinn: 265, prodCap: 55, jobs: 5 }, { cost: 4600, gewinn: 335, prodCap: 80, jobs: 6 }] },
  gaertnerei: { w: 3, h: 2, cost: 1100, tier: 0, cat: 'farm', gewinn: 55, jobs: 2, shift: [6, 14], days: 'mosa', lease: 1, macht: 'gemuese', prodCap: 20, fx: { P: 1, r: 3 }, need: { pop: 30 }, fans: ['land', 'familie', 'alt'],
    lvs: [{ cost: 650, gewinn: 70, prodCap: 30 }, { cost: 1050, gewinn: 86, prodCap: 42, jobs: 3 }, { cost: 1650, gewinn: 105, prodCap: 56, jobs: 3 }] },
  imkerei: { w: 2, h: 2, cost: 800, tier: 0, cat: 'farm', gewinn: 40, jobs: 1, shift: [7, 15], days: 'all', lease: 1, macht: 'honig', prodCap: 20, fx: { P: 0.5, r: 2 }, need: { pop: 20 }, fans: ['land', 'alt'],
    lvs: [{ cost: 500, gewinn: 50, prodCap: 30 }, { cost: 850, gewinn: 62, prodCap: 42, jobs: 2 }, { cost: 1300, gewinn: 78, prodCap: 56, jobs: 2 }] },
  // Etappe 1b
  fischteich: { w: 3, h: 2, cost: 1400, tier: 0, cat: 'farm', gewinn: 70, jobs: 2, shift: [5, 13], days: 'all', lease: 1, macht: 'fisch', prodCap: 20, fx: { P: 1, r: 3 }, need: { pop: 80 }, fans: ['land', 'alt'], gegner: ['fein'],
    lvs: [{ cost: 800, gewinn: 90, prodCap: 35 }, { cost: 1300, gewinn: 112, prodCap: 55, jobs: 3 }, { cost: 2100, gewinn: 140, prodCap: 80, jobs: 3 }] },
  strickerei: { w: 2, h: 2, cost: 1300, tier: 0, cat: 'industry', gewinn: 65, jobs: 2, shift: [7, 16], days: 'mofr', lease: 1, macht: 'strick', prodCap: 20, fx: { P: 0.5, r: 2 }, need: { pop: 40 }, fans: ['alt', 'familie'],
    lvs: [{ cost: 750, gewinn: 84, prodCap: 35 }, { cost: 1250, gewinn: 106, prodCap: 55, jobs: 3 }, { cost: 2000, gewinn: 132, prodCap: 80, jobs: 4 }] },
  roesterei: { w: 2, h: 2, cost: 1500, tier: 0, cat: 'industry', gewinn: 75, jobs: 2, shift: [6, 15], days: 'mosa', lease: 1, macht: 'kaffee', prodCap: 20, fx: { P: 1, r: 3 }, need: { pop: 80 }, fans: ['fein', 'alt', 'arbeiter'],
    lvs: [{ cost: 850, gewinn: 96, prodCap: 35 }, { cost: 1400, gewinn: 122, prodCap: 55, jobs: 3 }, { cost: 2200, gewinn: 152, prodCap: 80, jobs: 4 }] },
  druckerei: { w: 2, h: 2, cost: 1800, tier: 0, cat: 'industry', gewinn: 90, jobs: 3, shift: [6, 15], days: 'mofr', lease: 1, macht: 'druck', prodCap: 20, fx: { L: 0.5, r: 2 }, need: { pop: 130 }, fans: ['jung', 'arbeiter'],
    lvs: [{ cost: 1000, gewinn: 115, prodCap: 35 }, { cost: 1650, gewinn: 145, prodCap: 55, jobs: 4 }, { cost: 2600, gewinn: 182, prodCap: 80, jobs: 5 }] },
};
// Ausstrahlungen (je mind. 1 gute + 1 schlechte): [Art, Wert, Reichweite, Grund]
const AURA = { getraenkemarkt: [['leben', 1, 3, 'laden'], ['laerm', -1, 2, 'leergut']], brauerei: [['leben', 1, 3, 'arbeit'], ['geruch', -2, 3, 'malz'], ['verkehr', -1, 2, 'lkw']],
  gaertnerei: [['gruen', 2, 3, 'garten'], ['geruch', -1, 1, 'duenger']], imkerei: [['gruen', 2, 3, 'bienen'], ['sicher', -1, 1, 'stich']],
  fischteich: [['gruen', 1, 3, 'teich'], ['geruch', -2, 3, 'raeucher']], strickerei: [['leben', 1, 2, 'arbeit'], ['laerm', -1, 2, 'maschinen']],
  roesterei: [['leben', 2, 3, 'kaffee'], ['geruch', -1, 2, 'roest']], druckerei: [['leben', 1, 2, 'arbeit'], ['laerm', -1, 2, 'presse'], ['geruch', -1, 1, 'tinte']] };
// Nachbar-Kombos (+8 % je Paar im Umkreis 5): Bienen bestäuben Obst und Beete, Blumen zum Blumenladen, Bier zum Wirtshaus, Getränke zu Bowling und Freibad
const KOMBO = [['imkerei', 'orchard'], ['imkerei', 'gaertnerei'], ['gaertnerei', 'florist'], ['gaertnerei', 'farmstand'], ['brauerei', 'wirtshaus'], ['getraenkemarkt', 'bowling'], ['getraenkemarkt', 'lido'],
  ['fischteich', 'wirtshaus'], ['fischteich', 'imbiss'], ['strickerei', 'gemischt'], ['roesterei', 'cafe'], ['roesterei', 'diner'], ['druckerei', 'kiosk'], ['druckerei', 'comics']];
// Waren: von = Hersteller, roh = Rohware ('feld' = Korn von Feldern, 'frei' = immer da), an = Stamm-Abnehmer, min = Absatz-Untergrenze (haltbar → höher)
const GUETER = { bier: { von: 'brauerei', roh: 'feld', an: ['getraenkemarkt'], min: 0.6 }, getraenke: { von: 'getraenkemarkt', roh: 'frei', an: [], min: 0.6 },
  gemuese: { von: 'gaertnerei', roh: 'frei', an: [], min: 0.45 }, blumen: { von: 'gaertnerei', roh: 'frei', an: ['florist'], min: 0.35 }, honig: { von: 'imkerei', roh: 'frei', an: [], min: 0.6 },
  // Etappe 1b: rohF = Menge hängt an der Umgebung (Wasser bzw. Schafweide, siehe rohF unten), rohT = Text, wenn die Rohware fehlt
  fisch: { von: 'fischteich', roh: 'frei', rohF: 1, rohT: 'teich', an: [], min: 0.5 }, strick: { von: 'strickerei', roh: 'frei', rohF: 1, rohT: 'schafweide', an: ['gemischt'], min: 0.6 },
  kaffee: { von: 'roesterei', roh: 'frei', an: ['cafe'], min: 0.6 }, druck: { von: 'druckerei', roh: 'frei', an: ['kiosk'], min: 0.5 } };
// Stamm-Abnehmer ohne Abzug: kommen bei der Verteilung zuerst dran, fehlt die Ware, kostet es nichts (verknuepfung.js)
const ABZ0 = ['bier:getraenkemarkt', 'blumen:florist', 'strick:gemischt', 'kaffee:cafe', 'druck:kiosk'];
function reg(BD, CATS) {
  for (const k of IDS) if (!BD[k]) BD[k] = JSON.parse(JSON.stringify(BDEF[k]));
  const add = (c, id, sub) => { const C = CATS.find(x => x.id === c); if (!C || C.items.includes(id)) return; C.items.push(id); if (sub && C.subs) { const S = C.subs.find(x => x.id === sub); if (S && !S.items.includes(id)) S.items.push(id); } };
  add('shops', 'getraenkemarkt', 'alltag'); add('industry', 'brauerei'); add('farm', 'gaertnerei'); add('farm', 'imkerei');
  add('farm', 'fischteich'); add('industry', 'strickerei'); add('industry', 'roesterei'); add('industry', 'druckerei'); }
function kette(K) { for (const g in GUETER) if (!K[g]) K[g] = JSON.parse(JSON.stringify(GUETER[g])); }
// ---------- Texte DE/EN ----------
const DE = { s_b_getraenkemarkt: 'Getränkemarkt', s_b_getraenkemarkt_2: 'Getränkemarkt mit Leergut', s_b_getraenkemarkt_3: 'Getränkemarkt mit Laderampe', s_b_getraenkemarkt_4: 'Getränke-Großmarkt',
  s_d_getraenkemarkt: '„Fizz & Barrel“ – Kisten voller Limo, Saft und Bier. Beliefert Lokale in der Nähe.',
  s_b_brauerei: 'Brauerei', s_b_brauerei_2: 'Brauerei mit Gärtanks', s_b_brauerei_3: 'Brauerei mit Malzturm', s_b_brauerei_4: 'Brauerei mit Biergarten',
  s_d_brauerei: '„Old Fogger Brewing Co.“ – braut aus Korn vom Feld Bier und Limo. Obst und Honig machen es besser.',
  s_b_gaertnerei: 'Gärtnerei', s_b_gaertnerei_2: 'Gärtnerei mit Frühbeeten', s_b_gaertnerei_3: 'Gärtnerei mit Folientunnel', s_b_gaertnerei_4: 'Gärtnerei mit Hofladen',
  s_d_gaertnerei: '„Dewleaf Market Garden“ – frisches Gemüse für Küchen und Läden, Blumen für den Blumenladen.',
  s_b_imkerei: 'Imkerei', s_b_imkerei_2: 'Imkerei mit Honigtisch', s_b_imkerei_3: 'Imkerei mit Honigladen', s_b_imkerei_4: 'Imkerei mit Bienenhaus',
  s_d_imkerei: '„Humblebee Apiary“ – Honig für Bäckerei, Café und Hofladen. Die Bienen helfen auch dem Obstgarten.',
  s_gut_bier: 'Bier & Limo', s_gut_getraenke: 'Getränke', s_gut_gemuese: 'Gemüse', s_gut_blumen: 'Blumen', s_gut_honig: 'Honig',
  s_auy_leergut: 'klirrendes Leergut', s_auy_malz: 'Malzgeruch', s_auy_bienen: 'Bienen', s_auy_stich: 'Bienenstiche',
  s_b_fischteich: 'Fischteich', s_b_fischteich_2: 'Fischteich mit Ruderboot', s_b_fischteich_3: 'Fischteich mit Räucherladen', s_b_fischteich_4: 'Forellenhof',
  s_d_fischteich: '„Mistwater Trout“ – Forellen aus dem Teich, frisch geräuchert. Je mehr Wasser drumherum (Teich-Werkzeug, See), desto mehr Fisch.',
  s_b_strickerei: 'Strickerei', s_b_strickerei_2: 'Strickerei mit Wolllager', s_b_strickerei_3: 'Strickerei mit Sheddach-Halle', s_b_strickerei_4: 'Strickwaren-Fabrik',
  s_d_strickerei: '„Loom & Lamb“ – Pullover, Schals und Mützen. Wolle von einer Schafweide in der Nähe macht sie besser.',
  s_b_roesterei: 'Kaffeerösterei', s_b_roesterei_2: 'Kaffeerösterei mit Ausschank', s_b_roesterei_3: 'Kaffeerösterei mit Lieferrad', s_b_roesterei_4: 'Kaffeehaus-Rösterei',
  s_d_roesterei: '„Fogbean Roasters“ – röstet Kaffee für Café, Diner, Bäckerei und Läden. Riecht herrlich.',
  s_b_druckerei: 'Druckerei', s_b_druckerei_2: 'Druckerei mit Papierlager', s_b_druckerei_3: 'Druckerei mit Litfaßsäule', s_b_druckerei_4: 'Zeitungsdruckerei',
  s_d_druckerei: '„Inkwell & Sons Press“ – Zeitungen, Hefte, Plakate. Für Kiosk, Schule, Rathaus, Bücherei, Kino und mehr.',
  s_gut_fisch: 'Fisch', s_gut_strick: 'Strickwaren', s_gut_kaffee: 'Kaffee', s_gut_druck: 'Drucksachen',
  s_ke_roh_teich: 'Es fehlt Wasser – lege mit dem Teich-Werkzeug einen Teich daneben an.', s_ke_roh_schafweide: 'Es fehlt Wolle – lege eine Schafweide in der Nähe an.',
  s_g32_teich: 'Teich: {n} Wasserfelder (Stufe {lv} schafft {m}) – Fang {p}\u00a0%', s_g32_wolle: 'Wolle von {n} Schafen auf Weiden in der Nähe – Strickerei {p}\u00a0%', s_g32_wolle0: 'Wolle kommt von auswärts ({p}\u00a0%) – eine Schafweide in der Nähe bringt mehr',
  s_auy_teich: 'Teich', s_auy_raeucher: 'Räucherrauch', s_auy_kaffee: 'Kaffeeduft', s_auy_roest: 'Röstgeruch', s_auy_presse: 'Druckpresse', s_auy_tinte: 'Druckfarbe' };
const EN = { s_b_getraenkemarkt: 'Drinks market', s_b_getraenkemarkt_2: 'Drinks market with bottle return', s_b_getraenkemarkt_3: 'Drinks market with loading dock', s_b_getraenkemarkt_4: 'Drinks warehouse',
  s_d_getraenkemarkt: '“Fizz & Barrel” – crates full of soda, juice and beer. Supplies eateries nearby.',
  s_b_brauerei: 'Brewery', s_b_brauerei_2: 'Brewery with tanks', s_b_brauerei_3: 'Brewery with malt tower', s_b_brauerei_4: 'Brewery with beer garden',
  s_d_brauerei: '“Old Fogger Brewing Co.” – brews beer and soda from field grain. Fruit and honey make it better.',
  s_b_gaertnerei: 'Market garden', s_b_gaertnerei_2: 'Market garden with cold frames', s_b_gaertnerei_3: 'Market garden with polytunnel', s_b_gaertnerei_4: 'Market garden with farm shop',
  s_d_gaertnerei: '“Dewleaf Market Garden” – fresh vegetables for kitchens and shops, flowers for the florist.',
  s_b_imkerei: 'Apiary', s_b_imkerei_2: 'Apiary with honey table', s_b_imkerei_3: 'Apiary with honey shop', s_b_imkerei_4: 'Apiary with bee house',
  s_d_imkerei: '“Humblebee Apiary” – honey for the bakery, café and farm stand. The bees help the orchard too.',
  s_gut_bier: 'beer & soda', s_gut_getraenke: 'drinks', s_gut_gemuese: 'vegetables', s_gut_blumen: 'flowers', s_gut_honig: 'honey',
  s_auy_leergut: 'clinking empties', s_auy_malz: 'smell of malt', s_auy_bienen: 'bees', s_auy_stich: 'bee stings',
  s_b_fischteich: 'Fish pond', s_b_fischteich_2: 'Fish pond with rowboat', s_b_fischteich_3: 'Fish pond with smoke shop', s_b_fischteich_4: 'Trout farm',
  s_d_fischteich: '“Mistwater Trout” – trout from the pond, freshly smoked. The more water around it (pond tool, lake), the more fish.',
  s_b_strickerei: 'Knitting mill', s_b_strickerei_2: 'Knitting mill with wool store', s_b_strickerei_3: 'Knitting mill with sawtooth hall', s_b_strickerei_4: 'Knitwear factory',
  s_d_strickerei: '“Loom & Lamb” – sweaters, scarves and hats. Wool from a sheep pasture nearby makes them better.',
  s_b_roesterei: 'Coffee roaster', s_b_roesterei_2: 'Coffee roaster with counter', s_b_roesterei_3: 'Coffee roaster with delivery bike', s_b_roesterei_4: 'Coffee house roastery',
  s_d_roesterei: '“Fogbean Roasters” – roasts coffee for the café, diner, bakery and shops. Smells wonderful.',
  s_b_druckerei: 'Print shop', s_b_druckerei_2: 'Print shop with paper store', s_b_druckerei_3: 'Print shop with poster pillar', s_b_druckerei_4: 'Newspaper press',
  s_d_druckerei: '“Inkwell & Sons Press” – newspapers, comics, posters. For the kiosk, school, town hall, library, cinema and more.',
  s_gut_fisch: 'fish', s_gut_strick: 'knitwear', s_gut_kaffee: 'coffee', s_gut_druck: 'printed goods',
  s_ke_roh_teich: 'No water – use the pond tool to dig a pond next to it.', s_ke_roh_schafweide: 'No wool – lay out a sheep pasture nearby.',
  s_g32_teich: 'Pond: {n} water tiles (level {lv} uses {m}) – catch {p}\u00a0%', s_g32_wolle: 'Wool from {n} sheep on pastures nearby – mill at {p}\u00a0%', s_g32_wolle0: 'Wool comes from out of town ({p}\u00a0%) – a sheep pasture nearby brings more',
  s_auy_teich: 'pond', s_auy_raeucher: 'smokehouse smoke', s_auy_kaffee: 'smell of coffee', s_auy_roest: 'roasting smell', s_auy_presse: 'printing press', s_auy_tinte: 'printing ink' };
if (window.I18N) { for (const k in DE) if (I18N.de[k] == null) I18N.de[k] = DE[k]; for (const k in EN) if (I18N.en[k] == null) I18N.en[k] = EN[k]; }
// Brief-Grammatik („einen Getränkemarkt“, „eine Brauerei“) – artB (i18n-n.js) kennt die neuen Gebäude noch nicht
{ const GR = { getraenkemarkt: 'einen Getränkemarkt', brauerei: 'eine Brauerei', gaertnerei: 'eine Gärtnerei', imkerei: 'eine Imkerei', fischteich: 'einen Fischteich', strickerei: 'eine Strickerei', roesterei: 'eine Kaffeerösterei', druckerei: 'eine Druckerei' }, o = window.artB;
  if (typeof o === 'function') window.artB = id => (GR[id] && window.LANG !== 'en' ? GR[id] : o(id)); }
// Such-Stichwörter (Baumenü + Finder), sobald such-stichworte.js geladen ist
const SYN = { getraenkemarkt: 'getränke getränkemarkt getraenke limo limonade saft bier kiste kisten leergut pfand flaschen drinks soda beverage beer crate bottle market fizz barrel',
  brauerei: 'brauerei bier brauen braumeister malz hopfen sudhaus biergarten brewery beer brew hops malt taproom fogger',
  gaertnerei: 'gärtnerei gaertnerei gärtner gemüse salat tomaten blumen glashaus gewächshaus beet market garden greenhouse vegetables flowers nursery dewleaf',
  imkerei: 'imker imkerei bienen biene honig bienenstock bienenkasten wachs apiary bees bee honey hive beekeeper humblebee',
  fischteich: 'fisch fischteich teich forelle räucherei räuchern angeln fischer fish pond trout smokehouse fishing mistwater',
  strickerei: 'strickerei stricken wolle pullover schal mütze schaf textil knitting knit wool sweater scarf mill loom lamb',
  roesterei: 'kaffee rösterei kaffeerösterei bohnen espresso coffee roaster roastery beans fogbean',
  druckerei: 'druckerei drucken zeitung plakat heft buch presse print printer press newspaper poster inkwell' };
{ let n = 0; (function syn() { if (window.SUCHWORT && SUCHWORT.SYN) { for (const k in SYN) if (!SUCHWORT.SYN[k]) SUCHWORT.SYN[k] = SYN[k]; try { SUCHWORT.reset(); } catch (e) { /* egal */ } return; } if (++n < 80) setTimeout(syn, 250); })(); }
// Demo (Kapitel 1): Brauerei bleibt Anreiz für die Vollversion (Konzept Runde 1); Getränkemarkt, Gärtnerei, Imkerei sind in der Demo dabei
const DEMO_AUS = ['brauerei', 'fischteich', 'strickerei', 'roesterei', 'druckerei'];
{ let n = 0; (function demo() { const D = window.DEMO; if (D && typeof D.lock === 'function') { if (!D.lock.g32) { const o = D.lock, w = tp => o(tp) || (D.on && DEMO_AUS.includes(tp) ? 's_req_demo' : ''); w.g32 = 1; D.lock = w; } return; } if (++n < 80) setTimeout(demo, 250); })(); }
// ---------- Rohware aus der Umgebung (sim.js ketteDay, // 32-NEU rohF) ----------
// Fischteich: Wasser-Felder im Umkreis 3 um das Grundstück (Teich-Werkzeug oder See) + 4 aus dem eigenen kleinen Teich; Stufe 1–4 schafft 9/16/25/36 Felder.
// Strickerei: Schafweiden (Weide-Fläche mit Schafen) bis 12 Felder entfernt; ohne Weide Wolle von auswärts (55 %), volle Weide bis 100 %. Genutzte Schafweiden verkaufen ihre Wolle im Ort (+15 % Absatz).
const TW = 2, NEEDW = [9, 16, 25, 36], NEEDS = [16, 36, 64, 100];
const dbOf = b => { try { return SIM.DB(b); } catch (e) { return BDEF[b.t]; } };
const lvOf = b => Math.max(1, Math.min(4, b.lv || 1));
function wasser(b) { const SI = window.SIM || {}, T = SI.terrain || (window.G && G.terrain), W = SI.MW || (window.G && G.MW) || 96; if (!T) return 0; const d = dbOf(b), H = Math.floor(T.length / W); let n = 0;
  for (let y = b.y - 3; y < b.y + d.h + 3; y++) for (let x = b.x - 3; x < b.x + d.w + 3; x++) { if (x < 0 || y < 0 || x >= W || y >= H) continue; if (T[y * W + x] === TW) n++; } return n; }
function schafe(b, mark) { const FL = window.FLAECHE; if (!FL || !FL.liste) return 0; const d = dbOf(b); let n = 0;
  for (const id of FL.liste('weide')) { const f = FL.get(id); if (!f || f.tier !== 'schaf') continue; let a = 99; try { a = FL.abstand(id, b.x, b.y, d.w, d.h); } catch (e) { /* egal */ } if (a > 12) continue; n += (f.n || 0) * (FL.fuell ? FL.fuell(f) : 1);   /* 32-HOF: nur Schafweiden (fl.tier), Wolle × Füllung */
    if (mark) { const E = G.S.flEco && G.S.flEco[id]; if (E && E.str !== G.S.day) { E.str = G.S.day; E.absatz = Math.min(1.1, (E.absatz != null ? E.absatz : 1) * 1.15); } } } return n; }
function rohF(p, g) { if (g === 'fisch') return Math.max(0, Math.min(1, (4 + wasser(p)) / NEEDW[lvOf(p) - 1]));
  if (g === 'strick') return 0.55 + 0.45 * Math.min(1, schafe(p, true) / NEEDS[lvOf(p) - 1]); return 1; }
function rohLine(b) { const tt = (k, o) => { try { return window.t(k, o); } catch (e) { return ''; } };
  if (b.t === 'fischteich') { const n = 4 + wasser(b), m = NEEDW[lvOf(b) - 1]; return tt('s_g32_teich', { n, lv: lvOf(b), m, p: Math.round(Math.min(1, n / m) * 100) }); }
  if (b.t === 'strickerei') { const n = Math.round(schafe(b, false)), /* 32-HOF */ p = Math.round((0.55 + 0.45 * Math.min(1, n / NEEDS[lvOf(b) - 1])) * 100); return tt(n ? 's_g32_wolle' : 's_g32_wolle0', { n, p }); } return ''; }
window.GEB32 = { IDS, BDEF, AURA, KOMBO, GUETER, ABZ0, DEMO_AUS, reg, kette, rohF, rohLine, wasser, schafe };
})();
