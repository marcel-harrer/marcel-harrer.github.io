// Fogwick – Neue Gebäude 32, Etappe 1a (Konzept „Neue Gebäude 32.md“, Runde 1 Rang 1–4): Getränkemarkt „Fizz & Barrel“, Brauerei „Old Fogger Brewing Co.“,
// Gärtnerei „Dewleaf Market Garden“, Imkerei „Humblebee Apiary“. Grafik: js/art-neu32.js. Lädt VOR sim.js (wie reparatur-katalog.js).
// sim.js holt sich über Haken (// 32-NEU) die Gebäude (reg), Ausstrahlungen (AURA), Nachbar-Kombos (KOMBO), Waren (kette) und die Stufen-Grafik (IDS → LVA).
// Waren (Kette): Feld → Brauerei (Bier & Limo) → Getränkemarkt (Stamm, ohne Abzug) → Getränke an Lokale (Zusatz) · Gärtnerei → Gemüse (Lokale, Läden) + Blumen
// (Blumenladen = Stamm ohne Abzug) · Imkerei → Honig (Bäckerei, Café, Hofladen …, auch die Brauerei). Zusatz-Abnehmer + Deckel +15 % stehen in verknuepfung.js (32-NEU).
// Bestehende Betriebe verlieren nie etwas: neue Waren sind bei ihnen immer Zusatz-Ware (fehlt sie, kein Abzug), alte Lieferpartner behalten ihren Platz.
(() => {
'use strict';
const IDS = ['getraenkemarkt', 'brauerei', 'gaertnerei', 'imkerei'];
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
};
// Ausstrahlungen (je mind. 1 gute + 1 schlechte): [Art, Wert, Reichweite, Grund]
const AURA = { getraenkemarkt: [['leben', 1, 3, 'laden'], ['laerm', -1, 2, 'leergut']], brauerei: [['leben', 1, 3, 'arbeit'], ['geruch', -2, 3, 'malz'], ['verkehr', -1, 2, 'lkw']],
  gaertnerei: [['gruen', 2, 3, 'garten'], ['geruch', -1, 1, 'duenger']], imkerei: [['gruen', 2, 3, 'bienen'], ['sicher', -1, 1, 'stich']] };
// Nachbar-Kombos (+8 % je Paar im Umkreis 5): Bienen bestäuben Obst und Beete, Blumen zum Blumenladen, Bier zum Wirtshaus, Getränke zu Bowling und Freibad
const KOMBO = [['imkerei', 'orchard'], ['imkerei', 'gaertnerei'], ['gaertnerei', 'florist'], ['gaertnerei', 'farmstand'], ['brauerei', 'wirtshaus'], ['getraenkemarkt', 'bowling'], ['getraenkemarkt', 'lido']];
// Waren: von = Hersteller, roh = Rohware ('feld' = Korn von Feldern, 'frei' = immer da), an = Stamm-Abnehmer, min = Absatz-Untergrenze (haltbar → höher)
const GUETER = { bier: { von: 'brauerei', roh: 'feld', an: ['getraenkemarkt'], min: 0.6 }, getraenke: { von: 'getraenkemarkt', roh: 'frei', an: [], min: 0.6 },
  gemuese: { von: 'gaertnerei', roh: 'frei', an: [], min: 0.45 }, blumen: { von: 'gaertnerei', roh: 'frei', an: ['florist'], min: 0.35 }, honig: { von: 'imkerei', roh: 'frei', an: [], min: 0.6 } };
// Stamm-Abnehmer ohne Abzug: kommen bei der Verteilung zuerst dran, fehlt die Ware, kostet es nichts (verknuepfung.js)
const ABZ0 = ['bier:getraenkemarkt', 'blumen:florist'];
function reg(BD, CATS) {
  for (const k of IDS) if (!BD[k]) BD[k] = JSON.parse(JSON.stringify(BDEF[k]));
  const add = (c, id, sub) => { const C = CATS.find(x => x.id === c); if (!C || C.items.includes(id)) return; C.items.push(id); if (sub && C.subs) { const S = C.subs.find(x => x.id === sub); if (S && !S.items.includes(id)) S.items.push(id); } };
  add('shops', 'getraenkemarkt', 'alltag'); add('industry', 'brauerei'); add('farm', 'gaertnerei'); add('farm', 'imkerei'); }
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
  s_auy_leergut: 'klirrendes Leergut', s_auy_malz: 'Malzgeruch', s_auy_bienen: 'Bienen', s_auy_stich: 'Bienenstiche' };
const EN = { s_b_getraenkemarkt: 'Drinks market', s_b_getraenkemarkt_2: 'Drinks market with bottle return', s_b_getraenkemarkt_3: 'Drinks market with loading dock', s_b_getraenkemarkt_4: 'Drinks warehouse',
  s_d_getraenkemarkt: '“Fizz & Barrel” – crates full of soda, juice and beer. Supplies eateries nearby.',
  s_b_brauerei: 'Brewery', s_b_brauerei_2: 'Brewery with tanks', s_b_brauerei_3: 'Brewery with malt tower', s_b_brauerei_4: 'Brewery with beer garden',
  s_d_brauerei: '“Old Fogger Brewing Co.” – brews beer and soda from field grain. Fruit and honey make it better.',
  s_b_gaertnerei: 'Market garden', s_b_gaertnerei_2: 'Market garden with cold frames', s_b_gaertnerei_3: 'Market garden with polytunnel', s_b_gaertnerei_4: 'Market garden with farm shop',
  s_d_gaertnerei: '“Dewleaf Market Garden” – fresh vegetables for kitchens and shops, flowers for the florist.',
  s_b_imkerei: 'Apiary', s_b_imkerei_2: 'Apiary with honey table', s_b_imkerei_3: 'Apiary with honey shop', s_b_imkerei_4: 'Apiary with bee house',
  s_d_imkerei: '“Humblebee Apiary” – honey for the bakery, café and farm stand. The bees help the orchard too.',
  s_gut_bier: 'beer & soda', s_gut_getraenke: 'drinks', s_gut_gemuese: 'vegetables', s_gut_blumen: 'flowers', s_gut_honig: 'honey',
  s_auy_leergut: 'clinking empties', s_auy_malz: 'smell of malt', s_auy_bienen: 'bees', s_auy_stich: 'bee stings' };
if (window.I18N) { for (const k in DE) if (I18N.de[k] == null) I18N.de[k] = DE[k]; for (const k in EN) if (I18N.en[k] == null) I18N.en[k] = EN[k]; }
// Brief-Grammatik („einen Getränkemarkt“, „eine Brauerei“) – artB (i18n-n.js) kennt die neuen Gebäude noch nicht
{ const GR = { getraenkemarkt: 'einen Getränkemarkt', brauerei: 'eine Brauerei', gaertnerei: 'eine Gärtnerei', imkerei: 'eine Imkerei' }, o = window.artB;
  if (typeof o === 'function') window.artB = id => (GR[id] && window.LANG !== 'en' ? GR[id] : o(id)); }
// Such-Stichwörter (Baumenü + Finder), sobald such-stichworte.js geladen ist
const SYN = { getraenkemarkt: 'getränke getränkemarkt getraenke limo limonade saft bier kiste kisten leergut pfand flaschen drinks soda beverage beer crate bottle market fizz barrel',
  brauerei: 'brauerei bier brauen braumeister malz hopfen sudhaus biergarten brewery beer brew hops malt taproom fogger',
  gaertnerei: 'gärtnerei gaertnerei gärtner gemüse salat tomaten blumen glashaus gewächshaus beet market garden greenhouse vegetables flowers nursery dewleaf',
  imkerei: 'imker imkerei bienen biene honig bienenstock bienenkasten wachs apiary bees bee honey hive beekeeper humblebee' };
{ let n = 0; (function syn() { if (window.SUCHWORT && SUCHWORT.SYN) { for (const k in SYN) if (!SUCHWORT.SYN[k]) SUCHWORT.SYN[k] = SYN[k]; try { SUCHWORT.reset(); } catch (e) { /* egal */ } return; } if (++n < 80) setTimeout(syn, 250); })(); }
// Demo (Kapitel 1): Brauerei bleibt Anreiz für die Vollversion (Konzept Runde 1); Getränkemarkt, Gärtnerei, Imkerei sind in der Demo dabei
const DEMO_AUS = ['brauerei'];
{ let n = 0; (function demo() { const D = window.DEMO; if (D && typeof D.lock === 'function') { if (!D.lock.g32) { const o = D.lock, w = tp => o(tp) || (D.on && DEMO_AUS.includes(tp) ? 's_req_demo' : ''); w.g32 = 1; D.lock = w; } return; } if (++n < 80) setTimeout(demo, 250); })(); }
window.GEB32 = { IDS, BDEF, AURA, KOMBO, GUETER, ABZ0, DEMO_AUS, reg, kette };
})();
