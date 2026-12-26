// Fogwick – Großbauten 32 (Konzept „Neue Gebäude 32.md“, Abschnitt 4, Runde 2). Etappe 2a: Getreidespeicher „Fogwick Valley Co-op Elevator“,
// Kaufhaus „Harmon's Department Store“, Theater „The Gaslight Playhouse“ – je 6×4 (so groß wie das Werk), 4 Stufen, höchstens 1 je Stadt, erst ab Kapitel 3.
// Grafik: js/art-gross32.js. Lädt VOR sim.js (wie gebaeude32.js); sim.js holt sich über Haken (// 32-GROSS) Gebäude, Ausstrahlungen, Kombos und Stufen-Grafik.
// Speicher (einfach gehalten): EIN Stadt-Vorrat „Korn“. Liefern Felder/Höfe mehr, als Mühle, Brauerei und Läden brauchen, kauft die Genossenschaft den Rest
// (Bauern verkaufen mehr) und lagert ihn ein. Liefern sie zu wenig, gibt der Speicher aus: Mühle/Brauerei mahlen und brauen voll weiter, Läden bleiben bei
// Bauernware statt „von auswärts“. Herbst: lagert mehr ein (Ernte), Winter: gibt mehr aus. Haken: sim.js ecoDay (eco/ecoEin) und ketteDay (feld).
// Kaufhaus und Theater: Kunden aus der ganzen Stadt (d.weit halbiert den Weg-Abzug, people.js // 32-GROSS), Zusatz-Waren über verknuepfung.js (NEB, ohne Abzug, Deckel +15 %).
// Bestehende Betriebe verlieren nie etwas: ohne gebauten Großbau läuft alles wie vorher (alle Haken geben dann 0 bzw. den alten Wert zurück).
(() => {
'use strict';
const IDS = ['kornspeicher', 'kaufhaus', 'theater'];
// [S] Werte: Preis = Stufe 1 laut Konzept (20.000 / 24.000 / 26.000), Ertrag wie Großmarkt/Werk (Amortisation ~22 Monate), Unterhalt (up) je Monat
const BDEF = {
  kornspeicher: { w: 6, h: 4, cost: 20000, tier: 0, cat: 'farm', gewinn: 620, jobs: 4, shift: [6, 16], days: 'mosa', up: 60, gross: 1, fx: { L: 1, A: 0.5, r: 4 }, need: { pop: 300 }, fans: ['land', 'arbeiter'], gegner: ['fein'],
    lvs: [{ cost: 8000, gewinn: 760, jobs: 5, up: 70 }, { cost: 11000, gewinn: 930, jobs: 6, up: 85 }, { cost: 15000, gewinn: 1150, jobs: 7, up: 100, fx: { L: 1, A: 0.5, P: 1, r: 4 } }] },
  kaufhaus: { w: 6, h: 4, cost: 24000, tier: 0, cat: 'shops', gewinn: 1100, jobs: 10, open: [9, 19], days: 'mosa', tags: ['shopping', 'essen', 'klatsch', 'lesen', 'basteln'], price: 2, exp: 30, up: 80, gross: 1, weit: 0.45, fx: { P: 2, L: 0.5, r: 5 }, need: { pop: 400 }, fans: ['familie', 'fein', 'jung'], gegner: ['alt'],
    lvs: [{ cost: 9000, gewinn: 1350, exp: 36, jobs: 12, up: 95 }, { cost: 12500, gewinn: 1650, exp: 44, jobs: 15, up: 115, fx: { P: 2.5, L: 0.5, r: 5 } }, { cost: 17000, gewinn: 2000, exp: 52, jobs: 18, up: 135, fx: { P: 3, L: 0.5, r: 6 } }] },
  theater: { w: 6, h: 4, cost: 26000, tier: 0, cat: 'fun', gewinn: 950, jobs: 6, open: [17, 24], days: 'all', tags: ['kunst', 'musik', 'film', 'klatsch'], price: 2, exp: 24, up: 90, gross: 1, weit: 0.4, fx: { P: 3, L: 0.5, r: 6 }, need: { pop: 500 }, fans: ['fein', 'alt', 'jung'],
    lvs: [{ cost: 9500, gewinn: 1180, exp: 28, jobs: 7, up: 105 }, { cost: 13000, gewinn: 1450, exp: 34, jobs: 9, up: 125, fx: { P: 3.5, L: 0.5, r: 7 } }, { cost: 18000, gewinn: 1750, exp: 40, jobs: 11, up: 145, fx: { P: 4, L: 0.5, r: 7 } }] },
};
// Ausstrahlungen [Art, Wert, Reichweite, Grund]
const AURA = { kornspeicher: [['leben', 1, 3, 'bauern'], ['laerm', -1, 3, 'geblaese'], ['verkehr', -1, 3, 'traktoren']],
  kaufhaus: [['leben', 3, 5, 'einkauf'], ['verkehr', -2, 4, 'kundschaft']], theater: [['leben', 3, 6, 'kultur'], ['laerm', -1, 3, 'publikum']] };
// Nachbar-Kombos (+8 % je Paar im Umkreis 5)
const KOMBO = [['kornspeicher', 'muehle'], ['kornspeicher', 'brauerei'], ['kornspeicher', 'hof'], ['kornspeicher', 'grossmarkt'], ['kaufhaus', 'cafe'], ['kaufhaus', 'square'], ['kaufhaus', 'eisdiele'],
  ['theater', 'wirtshaus'], ['theater', 'cafe'], ['theater', 'diner'], ['theater', 'pizzeria'], ['theater', 'florist']];
// Zusatz-Abnehmer (verknuepfung.js: ohne Abzug, Deckel +15 %): Kaufhaus = viele Abteilungen, Theater = Plakate/Programmhefte, Pausen-Getränke, Kostüme, Kulissen, Blumen
const NEB = { strick: ['kaufhaus', 'theater'], druck: ['kaufhaus', 'theater'], getraenke: ['kaufhaus', 'theater'], honig: ['kaufhaus'], kaffee: ['kaufhaus', 'theater'], moebel: ['kaufhaus', 'theater'], blumen: ['kaufhaus', 'theater'] };
function reg(BD, CATS) {
  for (const k of IDS) if (!BD[k]) BD[k] = JSON.parse(JSON.stringify(BDEF[k]));
  const add = (c, id, sub) => { const C = CATS.find(x => x.id === c); if (!C || C.items.includes(id)) return; C.items.push(id); if (sub && C.subs) { const S = C.subs.find(x => x.id === sub); if (S && !S.items.includes(id)) S.items.push(id); } };
  add('farm', 'kornspeicher'); add('shops', 'kaufhaus', 'besonders'); add('fun', 'theater'); }
// ---------- Texte DE/EN ----------
const DE = { s_b_kornspeicher: 'Getreidespeicher', s_b_kornspeicher_2: 'Getreidespeicher mit Blechsilos', s_b_kornspeicher_3: 'Getreidespeicher mit Betonsilos', s_b_kornspeicher_4: 'Genossenschafts-Speicher',
  s_d_kornspeicher: '„Fogwick Valley Co-op Elevator“ – der Vorrat der ganzen Stadt. Kauft den Überschuss der Felder und gibt Korn aus, wenn die Bauern zu wenig liefern. So muss keiner warten.',
  s_b_kaufhaus: 'Kaufhaus', s_b_kaufhaus_2: 'Kaufhaus mit Markisen', s_b_kaufhaus_3: 'Kaufhaus mit Uhrturm', s_b_kaufhaus_4: 'Großes Kaufhaus',
  s_d_kaufhaus: '„Harmon\u2019s Department Store“ – Mode, Haushalt, Spielwaren und eine Imbiss-Theke unter einem Dach. Kunden kommen aus der ganzen Stadt.',
  s_b_theater: 'Theater', s_b_theater_2: 'Theater mit Leuchtdach', s_b_theater_3: 'Theater mit Lichtschild', s_b_theater_4: 'Großes Schauspielhaus',
  s_d_theater: '„The Gaslight Playhouse“ – jeden Abend Vorstellung, alle zwei Wochen eine Premiere. Macht die Stadt bekannt und füllt die Lokale ringsum.',
  s_req_k3: 'ab Kapitel 3', s_req_einmal: 'gibt es nur einmal', s_req_pop400: 'ab 400 Einwohnern', s_req_pop500: 'ab 500 Einwohnern',
  s_auy_bauern: 'Bauern-Treff', s_auy_geblaese: 'Gebläse', s_auy_traktoren: 'Traktoren', s_auy_einkauf: 'Einkaufsbummel', s_auy_kundschaft: 'Kundschaft', s_auy_kultur: 'Kultur', s_auy_publikum: 'Publikum am Abend',
  s_g32_vorrat: 'Vorrat: {v} von {k} Zentner Korn ({p}\u00a0%)', s_g32_gestern: 'Gestern: +{e} eingelagert · −{a} ausgegeben', s_g32_gestern0: 'Gestern: nichts bewegt – Bauern und Betriebe waren im Gleichgewicht',
  s_g32_hilft: 'Liefern Felder und Höfe weniger als sonst (Missernte, Hof zu), gibt der Speicher aus: Mühle und Brauerei laufen weiter, Läden bleiben bei Bauernware. Über halb voll hilft er auch so.', s_g32_herbst: 'Erntezeit: lagert mehr ein', s_g32_winter: 'Winter: gibt mehr aus',
  s_g32_ruht: 'Ohne Personal ruht der Speicher.', s_g32_export: 'Fast voll: ein Teil geht mit der Bahn nach auswärts (+Ertrag)',
  s_g32_heute: 'Heute Abend: „{s}“', s_g32_premiere: 'Nächste Premiere in {n} Tagen', s_g32_premiere0: 'Heute Abend ist Premiere!',
  s_g32_premT: 'Premiere im Gaslight Playhouse: „{s}“ – die halbe Stadt ist da.', s_g32_ganzeStadt: 'Kunden kommen aus der ganzen Stadt', s_g32_abt: 'Abteilungen: {a}',
  s_g32_abt1: 'Mode, Haushalt', s_g32_abt2: 'Mode, Haushalt, Spielwaren', s_g32_abt3: 'Mode, Haushalt, Spielwaren, Bücher', s_g32_abt4: 'Mode, Haushalt, Spielwaren, Bücher, Imbiss-Theke' };
const EN = { s_b_kornspeicher: 'Grain elevator', s_b_kornspeicher_2: 'Grain elevator with steel bins', s_b_kornspeicher_3: 'Grain elevator with concrete silos', s_b_kornspeicher_4: 'Co-op elevator',
  s_d_kornspeicher: '“Fogwick Valley Co-op Elevator” – the whole town’s reserve. Buys the fields’ surplus and hands out grain when farmers fall short. Nobody has to wait.',
  s_b_kaufhaus: 'Department store', s_b_kaufhaus_2: 'Department store with awnings', s_b_kaufhaus_3: 'Department store with clock tower', s_b_kaufhaus_4: 'Grand department store',
  s_d_kaufhaus: '“Harmon’s Department Store” – fashion, housewares, toys and a lunch counter under one roof. Shoppers come from all over town.',
  s_b_theater: 'Theater', s_b_theater_2: 'Theater with marquee', s_b_theater_3: 'Theater with blade sign', s_b_theater_4: 'Grand playhouse',
  s_d_theater: '“The Gaslight Playhouse” – a show every evening, a premiere every two weeks. Puts the town on the map and fills the eateries nearby.',
  s_req_k3: 'from chapter 3', s_req_einmal: 'only one per town', s_req_pop400: 'needs 400 residents', s_req_pop500: 'needs 500 residents',
  s_auy_bauern: 'farmers’ meeting place', s_auy_geblaese: 'grain blower', s_auy_traktoren: 'tractors', s_auy_einkauf: 'shopping crowds', s_auy_kundschaft: 'customer traffic', s_auy_kultur: 'culture', s_auy_publikum: 'evening crowds',
  s_g32_vorrat: 'Reserve: {v} of {k} bushels of grain ({p}\u00a0%)', s_g32_gestern: 'Yesterday: +{e} stored · −{a} handed out', s_g32_gestern0: 'Yesterday: no movement – farms and mills were in balance',
  s_g32_hilft: 'When fields and farms deliver less than usual (bad harvest, farm closed), the elevator hands out grain: mill and brewery keep running, shops keep local produce. Over half full, it helps out anyway.', s_g32_herbst: 'Harvest time: stores more', s_g32_winter: 'Winter: hands out more',
  s_g32_ruht: 'Without staff the elevator stands still.', s_g32_export: 'Nearly full: some grain leaves by rail (+income)',
  s_g32_heute: 'Tonight: “{s}”', s_g32_premiere: 'Next premiere in {n} days', s_g32_premiere0: 'Premiere tonight!',
  s_g32_premT: 'Premiere at the Gaslight Playhouse: “{s}” – half the town is there.', s_g32_ganzeStadt: 'Shoppers come from all over town', s_g32_abt: 'Departments: {a}',
  s_g32_abt1: 'fashion, housewares', s_g32_abt2: 'fashion, housewares, toys', s_g32_abt3: 'fashion, housewares, toys, books', s_g32_abt4: 'fashion, housewares, toys, books, lunch counter' };
if (window.I18N) { for (const k in DE) if (I18N.de[k] == null) I18N.de[k] = DE[k]; for (const k in EN) if (I18N.en[k] == null) I18N.en[k] = EN[k]; }
{ const GR = { kornspeicher: 'einen Getreidespeicher', kaufhaus: 'ein Kaufhaus', theater: 'ein Theater' }, o = window.artB;
  if (typeof o === 'function') window.artB = id => (GR[id] && window.LANG !== 'en' ? GR[id] : o(id)); }
const SYN = { kornspeicher: 'getreidespeicher speicher silo silos korn getreide vorrat lager genossenschaft elevator grain elevator co-op coop bins storage reserve',
  kaufhaus: 'kaufhaus warenhaus einkaufen mode kleidung spielwaren haushalt department store shopping fashion harmon harmons',
  theater: 'theater schauspiel bühne buehne vorstellung premiere playhouse stage play show gaslight' };
{ let n = 0; (function syn() { if (window.SUCHWORT && SUCHWORT.SYN) { for (const k in SYN) if (!SUCHWORT.SYN[k]) SUCHWORT.SYN[k] = SYN[k]; try { SUCHWORT.reset(); } catch (e) { /* egal */ } return; } if (++n < 80) setTimeout(syn, 250); })(); }
// ---------- Sperre: Demo nie, sonst erst ab Kapitel 3 (oder freies Spiel), höchstens einer je Stadt ----------
const kap = () => { try { return +(G.S.flags && G.S.flags.kapitel) || 1; } catch (e) { return 1; } };
function sperre(tp) { if (!IDS.includes(tp) || !window.G || !G.S) return ''; const f = G.S.flags || {};
  if (window.FOGWICK_DEMO || (window.DEMO && DEMO.on)) return 's_req_demo';
  if (G.S.b.some(b => b.t === tp)) return 's_req_einmal';
  if (kap() < 3 && !f.free) return 's_req_k3'; return ''; }   // flags.endlos ist ein Datenspeicher (hexe.js), kein Kapitel-Zeichen
{ let n = 0; (function lock() { const D = window.DEMO; if (D && typeof D.lock === 'function') { if (!D.lock.gross32) { const o = D.lock, w = tp => o(tp) || sperre(tp); for (const k in o) w[k] = o[k]; w.gross32 = 1; D.lock = w; } return; } if (++n < 80) setTimeout(lock, 250); })(); }
// ---------- Getreidespeicher: Stadt-Vorrat ----------
const KAP = [300, 500, 750, 1000], EIN = [30, 45, 60, 80], AUS = [25, 40, 55, 70];   // [S] Fassung, Einlagern/Ausgeben je Tag
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rp = (k, d) => { try { const v = window.KRAFT32 && KRAFT32.rp ? KRAFT32.rp(k) : null; return v == null ? d : v; } catch (e) { return d; } };   /* 32-KRAFT: Speicher-Regel (Sparen / Ausgewogen = diese Werte / Verkaufen) */
const DB = b => { try { return SIM.DB(b); } catch (e) { return BDEF[b.t] || {}; } };
const lvOf = b => clamp(b.lv || 1, 1, 4);
const act = b => !b.closed && !b.ohneWeg && b.betrieb !== 'leer' && (!DB(b).jobs || b.staff > 0);
const speicherB = () => { try { return G.S.b.find(b => b.t === 'kornspeicher'); } catch (e) { return null; } };
const saison = () => { try { return SIM.season(); } catch (e) { return 0; } };
function st() { const s = G.S; if (!s.korn32) s.korn32 = { v: 0, d: s.day, ein: 0, aus: 0, exp: 0, h: [] }; return s.korn32; }
const einF = () => saison() === 2 ? 1.5 : 1, ausF = () => saison() === 3 ? 1.5 : 1;
const einFrei = (k, lv) => Math.max(0, EIN[lv - 1] * einF() * rp('einF', 1) /* 32-KRAFT */ - k.ein);
// Ausgeben je Abnehmer-Gruppe mit eigenem Tagesdeckel: Läden (eco) voller Deckel, Mühle/Brauerei (feld_<Ware>) je der halbe – so bekommt die Mühle auch etwas, wenn die Läden zuerst dran sind
const ausFrei = (k, lv, ch) => { const A = k.ac || (k.ac = {}); return Math.max(0, AUS[lv - 1] * ausF() * (ch === 'eco' ? 1 : 0.5) - (A[ch] || 0)); };
// Tageswechsel des Speichers (einmal je Spieltag, aus ecoDay): gestern merken, Ertrag (Absatz) aus Umschlag und Füllstand, bei fast voll ein wenig Export
function tag(b, k) { if (k.d === G.S.day) return; const lv = lvOf(b), cap = KAP[lv - 1];
  k.h.push([Math.round(k.ein), Math.round(k.aus), Math.round(k.v)]); if (k.h.length > 14) k.h.shift();
  const um = clamp((k.ein + k.aus) / (EIN[lv - 1] + AUS[lv - 1]) * 1.6, 0, 1), fill = clamp(k.v / cap, 0, 1);
  k.exp = 0; if (fill > rp('expAb', 0.85)) { k.exp = Math.round(k.v * rp('expAnt', 0.03)); k.v -= k.exp; }   /* 32-KRAFT: Regel */
  b.absatz = clamp(0.55 + 0.3 * fill + 0.45 * um + (k.exp ? 0.1 : 0), 0.55, 1.2);
  k.d = G.S.day; k.ein = 0; k.aus = 0; k.ac = {}; }
// Ausgeben (einfach): fällt die Lieferung unter den gewohnten Schnitt der letzten Tage (Missernte, Hof zu, Personal fehlt), deckt der Speicher die Lücke.
// Ist er mehr als halb voll, hilft er auch bei Dauer-Mangel mit (so bleibt immer eine Reserve für schlechte Tage).
const schnitt = (k, ch, x) => { const A = k.avg || (k.avg = {}), o = A[ch]; if (!o || o.d !== G.S.day) A[ch] = { d: G.S.day, v: o ? o.v * 0.75 + x * 0.25 : x, alt: o ? o.v : x }; return A[ch].alt; };
function ausgeben(k, lv, ch, hat, braucht) { const alt = schnitt(k, ch, hat), fill = k.v / KAP[lv - 1]; if (braucht <= hat) return 0;
  const luecke = Math.max(0, Math.min(braucht, alt) - hat), th = rp('dauer', 0.5), dauer = fill > th ? (braucht - hat) * (fill - th) / (1 - th) : 0;   /* 32-KRAFT: Regel (0,5 = wie bisher) */
  const x = Math.floor(Math.min(Math.max(luecke, dauer), k.v, ausFrei(k, lv, ch))); if (x <= 0) return 0; k.v -= x; k.aus += x; k.ac[ch] = (k.ac[ch] || 0) + x; return x; }
// Haken ecoDay (vor der Verteilung an die Läden): Rückgabe = zusätzliche Bauernware aus dem Vorrat
function eco(need, prod) { try { theaterTag(); } catch (e) { console.warn('gross32 theater', e); }
  const b = speicherB(); if (!b) return 0; const k = st(); tag(b, k); if (!act(b)) return 0; return ausgeben(k, lvOf(b), 'eco', prod, need); }
// Haken ecoDay (nach der Verteilung): übrig gebliebene Bauernware kauft die Genossenschaft (Bauern verkaufen mehr). Rückgabe = eingelagerte Menge.
function ecoEin(avail) { const b = speicherB(); if (!b || !act(b) || !(avail > 0)) return 0; const k = st(), lv = lvOf(b);
  const x = Math.floor(Math.min(avail * rp('ein', 0.6) /* 32-KRAFT */, KAP[lv - 1] - k.v, einFrei(k, lv))); if (x <= 0) return 0; k.v += x; k.ein += x; return x; }
// Haken ketteDay (Rohware „Korn vom Feld“ für Mühle und Brauerei): fehlt Korn → aus dem Vorrat; Überschuss → zur Hälfte einlagern
function feld(g, roh, prod, capF) { const b = speicherB(); if (!b || !act(b)) return roh; const k = st(), lv = lvOf(b); let dem = 0; for (const p of prod) dem += capF(p);
  if (roh < dem) return roh + ausgeben(k, lv, 'feld_' + g, roh, dem);
  schnitt(k, 'feld_' + g, roh); const x = Math.floor(Math.min((roh - dem) * rp('feldEin', 0.5) /* 32-KRAFT */, KAP[lv - 1] - k.v, einFrei(k, lv))); if (x > 0) { k.v += x; k.ein += x; } return roh; }
// ---------- Theater: Ansehen jeden Abend, alle 14 Tage Premiere ----------
const STUECKE = ['The Fog Over Miller\u2019s Pond', 'A Ghost in Row Thirteen', 'Harvest Moon Follies', 'The Mayor\u2019s Lost Hat', 'Love at the Lantern Fair', 'Thunder Over Hollow Works', 'Our Little Valley', 'The Brass Band Mystery'];
const stueck = () => { try { const x = window.KRAFT32 && KRAFT32.titel && KRAFT32.titel(); if (x) return x; } catch (e) { /* egal */ } return STUECKE[Math.floor(((G.S && G.S.day) || 0) / 14) % STUECKE.length]; };   /* 32-KRAFT: gewählte Sparte bestimmt das Stück */
const bisPremiere = () => { const d = (G.S && G.S.day) || 0; return (6 - d % 14 + 14) % 14; };
function theaterTag() { const s = G.S, b = s && s.b.find(x => x.t === 'theater'); if (!b || !act(b)) return; const t32 = s.thea32 || (s.thea32 = { d: -1 }); if (t32.d === s.day) return; t32.d = s.day;
  try { G.debug.fame(0.7 + 0.15 * lvOf(b), 'kultur'); } catch (e) { /* egal */ }
  if (bisPremiere() === 0) { let kr = false; try { kr = !!(window.KRAFT32 && KRAFT32.premiere && KRAFT32.premiere(b)); } catch (e) { console.warn('kraft32 premiere', e); }   /* 32-KRAFT: Besetzung, Sparte, Album (eigene Meldung) */
    try { G.debug.fame(2 + lvOf(b) * 0.5, 'kultur'); G.addHerz && G.addHerz(1); } catch (e) { /* egal */ }
    if (!kr) try { window.ui && ui.toast && ui.toast(window.t('s_g32_premT', { s: stueck() })); } catch (e) { /* egal */ } } }
// ---------- Gebäudekarte: Füllstand (Zeilen + Balken), Theater-Programm, Kaufhaus-Abteilungen ----------
const tt = (k, o) => { try { return window.t(k, o); } catch (e) { return k; } };
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, window.LANG === 'en' ? ',' : '.');
function karte(b, o) { o.lines = o.lines || [];
  if (b.t === 'kornspeicher') { const k = st(), lv = lvOf(b), cap = KAP[lv - 1], p = Math.round(clamp(k.v / cap, 0, 1) * 100), g = k.h[k.h.length - 1];
    const L = [tt('s_g32_vorrat', { v: fmt(k.v), k: fmt(cap), p })]; if (!act(b)) L.push(tt('s_g32_ruht'));
    else { L.push(g && (g[0] || g[1]) ? tt('s_g32_gestern', { e: g[0], a: g[1] }) : tt('s_g32_gestern0')); if (saison() === 2) L.push(tt('s_g32_herbst')); if (saison() === 3) L.push(tt('s_g32_winter')); if (k.exp) L.push(tt('s_g32_export')); }
    L.push(tt('s_g32_hilft')); o.lines.unshift(...L); }
  if (b.t === 'theater') { const n = bisPremiere(); o.lines.unshift(tt('s_g32_heute', { s: stueck() }), n ? tt('s_g32_premiere', { n }) : tt('s_g32_premiere0')); }
  if (b.t === 'kaufhaus') { const k = window.KRAFT34 ? KRAFT34.kaufKarte(b, o) : null; o.lines.unshift(tt('s_g32_ganzeStadt'), ...(k || [tt('s_g32_abt', { a: tt('s_g32_abt' + lvOf(b)) })])); } }   /* 34-KRAFT: gewählte Abteilungen */
function balken(b) { if (!b || b.t !== 'kornspeicher') return ''; const k = st(), cap = KAP[lvOf(b) - 1], p = clamp(k.v / cap, 0, 1) * 100, g = k.h[k.h.length - 1], d = g ? g[0] - g[1] : 0;
  return '<div class="g32bar" title="' + Math.round(p) + '\u00a0%"><i style="width:' + p.toFixed(1) + '%"></i><b>' + Math.round(p) + '\u00a0%' + (d > 0 ? ' \u25b2' : d < 0 ? ' \u25bc' : '') + '</b></div>'; }
function anschluss() {
  if (!window.G || !G.buildingInfo || !window.ui) return false;
  if (!G.buildingInfo._g32) { const alt = G.buildingInfo; G.buildingInfo = function (b) { const o = alt.apply(this, arguments); try { if (o && b && IDS.includes(b.t)) karte(b, o); } catch (e) { console.warn('gross32 karte', e); } return o; }; G.buildingInfo._g32 = 1; }
  if (ui.statPh && !ui.statPh._g32) { const o = ui.statPh; ui.statPh = function (b, col) { let h = ''; try { if (!col) h = balken(b); } catch (e) { /* egal */ } return h + o.apply(this, arguments); }; ui.statPh._g32 = 1; }
  if (!document.getElementById('g32css')) { const s = document.createElement('style'); s.id = 'g32css';
    s.textContent = '.g32bar{position:relative;height:16px;margin:6px 0 4px;border:2px solid #3a2a1a;background:#2a2418;box-shadow:inset 0 2px 0 rgba(0,0,0,.35)}.g32bar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#f2c45a,#c8902a);box-shadow:inset 0 -2px 0 rgba(0,0,0,.2)}.g32bar b{position:absolute;right:6px;top:0;line-height:12px;font-size:11px;color:#fff3d6;text-shadow:1px 1px 0 #000}';
    document.head.appendChild(s); }
  return true; }
{ let n = 0; (function an() { let ok = false; try { ok = anschluss(); } catch (e) { /* egal */ } if (!ok && ++n < 120) setTimeout(an, 250); })(); }
window.GROSS32 = { IDS, BDEF, AURA, KOMBO, NEB, KAP, EIN, AUS, reg, sperre, eco, ecoEin, feld, st, karte, balken, stueck, bisPremiere, STUECKE, speicherB, act };   /* 32-KRAFT: STUECKE, speicherB, act */
})();
