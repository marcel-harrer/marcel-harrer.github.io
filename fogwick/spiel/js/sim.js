// Nebeltal '85 – Spiel-Logik Etappe 2 (Agent STADT): Karte, Gebäude, Wirtschaft, Steuern, Fortschritt, Ereignisse, Speichern.
// Personen-Engine: js/people.js · Story-Daten: js/story.js · Darstellung: js/render.js (meldet sich über window.VIEW an).
// FIRMA26 – Lese-Schnittstelle für die Übersicht (ui.js) und die Gebäudekarte:
//   G.firmaInfo(b | id) → null (keine Firma) oder
//     { name, owner: {id, name} | null (null = Stadt-Firma), art: 'stadt' | 'bew', lv (1–3), lvMax, gewinnHeute, gewinnGestern (G, ganze Firma; null am 1. Tag), stadtHeute, stadtGestern (Anteil der Stadt),
//       proTag, stadtProTag (G je Tag bei jetziger Lage, kann negativ sein), anteil (1 oder 0.25), auslastung (0–100), fixTag, gruende: [{ k, t, p }] (t = fertiger Text DE/EN, p = Prozent, z. B. −25),
//       warnung: null | { stufe 1–4 (Engpass, Minus, Not, Ende), t, minusTage, endeIn }, ruecklage, ruecklageTage (nur Bewohner-Firma), schonfrist (Tage), flaute: null | { ab, bis, ort }, werbung (Rest-Tage),
//       kauf: null | { ok, preis, t }, naechster (eine Zeile „Nächster Schritt …“ / „Zuerst: …“), bestand (alte Firma auf nicht voll ausgebautem Betrieb) }
//   G.firmaKann(b) → { ok, t } (darf hier eine Firma entstehen? t = Grund, wenn nicht) · G.firmaSchritt(b) → Text für Betriebe ohne Firma · G.betriebe() wie bisher, zusätzlich warn (0–4), eigen, gruendeT
//   Ereignisse: emit('event', { type: 'firmaWarn', b, stufe }) und { type: 'firmaEnde', b, name }
{
'use strict';
const T = 16, MW = 96 /* K3KARTE K3-P2: Ostband, vorher 80 */, MH = 56,   // GEBIET: Karte größer (altes Tal 44×30 links oben, Rest = Nebel-Gebiete, js/gebiet.js)
  SAVE = 'fogwick_v1', SAVE_OLD = 'misthollow85_v1', TPD = 144;
const SAVE_V = 3;   // FLAECHE: 3 = Parks/Felder als Flächen (js/flaechen.js, Migration in boot)                              // Versionsnummer des Speicherstands (migrate() hebt ältere Stände an)
const ECO = 2.0;                               // Einnahmen-Faktor: etwa alle 1–2 Spieltage soll etwas Neues drin sein
const DAY_SEC = 300;                           // 1 Spieltag = 5 Minuten bei 1×
const MONTH_DAYS = 4;                          // 1 Monat = 4 Spieltage (20 Minuten), 3 Monate = 1 Jahreszeit
const RINGS = [{ x: 9, y: 6, w: 26, h: 18 }, { x: 5, y: 3, w: 34, h: 23 }, { x: 1, y: 1, w: 42, h: 28 }];
const RING_COST = [900, 2600];
const SPAWN = [22, MH - 1];
const TER = { GRASS: 0, COBBLE: 1, WATER: 2, DIRT: 3, STREET: 4, CROSS: 5, BRUECKE: 6, STEG: 7 };   // WEG: Brücke (Straße über Wasser), Steg (Feldweg über Wasser)
const istStr = k => k === TER.STREET || k === TER.CROSS || k === TER.BRUECKE, istFw = k => k === TER.DIRT || k === TER.STEG;   // WEG  // Kennzahlen wie in world-art.js (ground2)
const STAGE = [{ pop: 0, ans: 0 }, { pop: 30, ans: 120 }];    // Dorf → Markt
const STARS = [120, 400, 1000];

// ---------- Gebäude-Katalog (Werte aus „Gebaeude und Ereignisse.md“) ----------
// fx: Wirkung auf Nachbarn L = Lärm, A = Abgas, P = Anziehung, r = Radius in Feldern · exp = erwartete Kunden pro Tag
// lease: kann verpachtet werden (Unternehmer) oder als Stadtbetrieb laufen · fans/gegner: Gruppen, die es in der Nähe mögen/stört
const BDEF = {
  // Wohnen
  // Grundstück = Endgröße von Anfang an; lvs = Ausbau-Stufen 2… (Kosten des Schritts + was sich ändert); own = Eigenheim: die Bewohner bauen selbst aus
  wohnwagen: { w: 2, h: 1, cost: 150, tier: 0, cat: 'living', cap: 2, miete: 8, own: 1, slots: 2, lvs: [{ cost: 120, miete: 10 }, { cost: 200, cap: 3, miete: 13 }, { cost: 350, cap: 4, miete: 17 }] },
  huette: { w: 2, h: 2, cost: 300, tier: 0, cat: 'living', cap: 3, miete: 15, natur: 1, own: 1, slots: 3, lvs: [{ cost: 250, miete: 20 }, { cost: 500, cap: 4, miete: 28 }, { cost: 800, miete: 34 }, { cost: 1200, cap: 5, miete: 44, fein: 1 }] },
  siedlung: { w: 3, h: 2, lvs: [{ cost: 900, units: 6, cap: 18, miete: 72 }, { cost: 1800, units: 10, cap: 30, miete: 130 }, { cost: 3500, units: 16, cap: 48, miete: 224 }], cost: 700, tier: 0, cat: 'living', cap: 12, units: 4, miete: 44, req: 'baeckerei', fans: ['familie', 'jung'] },   // 4 Wohnungen, je höchstens 3 Personen, günstige Miete
  bungalow: { w: 2, h: 2, cost: 900, tier: 1, cat: 'living', cap: 4, miete: 40, fx: { P: 1, r: 3 }, fein: 1 , lvs: [{ cost: 600, miete: 46 }, { cost: 1000, cap: 5, miete: 54 }, { cost: 1600, miete: 62, fx: { P: 1.5, r: 3 } }] },
  reihenhaus: { w: 2, h: 1, cost: 1200, tier: 1, cat: 'living', cap: 6, miete: 55 , lvs: [{ cost: 800, miete: 62 }, { cost: 1300, cap: 7, miete: 72 }, { cost: 2000, cap: 8, miete: 84 }] },
  // Zielgruppen-Häuser (Abschnitt 17): zg = wer hier einzieht; Lärm stört Studenten nicht, Senioren mögen Grün und Ruhe
  studentenheim: { w: 3, h: 2, cost: 900, tier: 0, cat: 'living', cap: 6, units: 6, miete: 36, zg: 'jugend', need: { quest: 'zuzug' }, lvs: [{ cost: 700, cap: 9, units: 9, miete: 54 }, { cost: 1300, cap: 12, units: 12, miete: 72 }, { cost: 2200, cap: 16, units: 16, miete: 96 }] },
  seniorenheim: { w: 3, h: 2, cost: 1100, tier: 0, cat: 'living', cap: 6, units: 3, miete: 42, zg: 'rentner', need: { quest: 'zuzug' }, lvs: [{ cost: 800, cap: 8, units: 4, miete: 56 }, { cost: 1400, cap: 12, units: 6, miete: 84 }, { cost: 2400, cap: 16, units: 8, miete: 112 }] },
  // Land
  hof: { w: 3, h: 3, cost: 1500, tier: 0, cat: 'farm', cap: 4, miete: 0, gewinn: 60, jobs: 4, shift: [5, 12], days: 'all', farm: 30, fx: { A: 0.5, r: 3 }, natur: 1, fans: ['land'] , lvs: [{ cost: 900, gewinn: 75, farm: 34 }, { cost: 1500, gewinn: 92, farm: 38, jobs: 5 }, { cost: 2400, gewinn: 115, farm: 44, jobs: 5 }] },
  feld: { w: 1, h: 1, cost: 20, tier: 0, cat: 'farm', gewinn: 3, paintObj: 1, flat: 1, farm: 3 },
  huehner: { w: 2, h: 2, cost: 900, tier: 0, cat: 'farm', gewinn: 45, jobs: 2, shift: [6, 13], days: 'all', farm: 14, prodCap: 20 /* 31-KETTE2: Eier */, lvs: [{ cost: 500, gewinn: 56, farm: 16, prodCap: 30 }, { cost: 850, gewinn: 70, farm: 19, jobs: 3, prodCap: 42 }, { cost: 1300, gewinn: 86, farm: 22, jobs: 3, prodCap: 56 }] },
  landmaschinen: { w: 3, h: 2, cost: 5000, tier: 1, cat: 'farm', gewinn: 240, jobs: 4, shift: [8, 17], open: [8, 17], days: 'mosa', tags: ['basteln', 'autos'], lease: 1, fx: { L: 1, r: 3 }, fans: ['land'] , lvs: [{ cost: 2500, gewinn: 285 }, { cost: 4000, gewinn: 340, jobs: 5 }, { cost: 6000, gewinn: 405, jobs: 6 }] },
  // Läden
  kiosk: { w: 1, h: 1, cost: 400, tier: 0, cat: 'shops', gewinn: 20, jobs: 1, open: [6, 19], days: 'all', tags: ['klatsch', 'lesen'], price: 1, exp: 9, ware: 1, lease: 1, fx: { P: 1, r: 3 }, fans: ['alt', 'jung'] , lvs: [{ cost: 250, gewinn: 26, exp: 11 }, { cost: 450, gewinn: 33, exp: 13 }, { cost: 750, gewinn: 42, exp: 16, jobs: 2 }] },
  gemischt: { w: 2, h: 1, cost: 900, tier: 0, cat: 'shops', gewinn: 45, jobs: 2, open: [8, 18], days: 'mosa', tags: ['shopping', 'klatsch'], price: 1, exp: 9, ware: 1, lease: 1, fx: { P: 1, r: 4 }, fans: ['familie', 'alt'] , lvs: [{ cost: 500, gewinn: 56, exp: 11 }, { cost: 850, gewinn: 70, exp: 13, jobs: 3 }, { cost: 1400, gewinn: 88, exp: 16, jobs: 3 }] },
  // Lebensmittel-Kette (Paket B): Erzeuger machen aus Rohware (Felder, Hof) ein Gut; Abnehmer brauchen es. prodCap = Menge je Tag.
  muehle: { w: 2, h: 2, cost: 1200, tier: 0, cat: 'farm', gewinn: 70, jobs: 2, shift: [6, 15], days: 'mosa', lease: 1, macht: 'mehl', prodCap: 20, need: { quest: 'felder' }, fans: ['land'], lvs: [{ cost: 700, gewinn: 95, prodCap: 35 }, { cost: 1200, gewinn: 125, prodCap: 55, jobs: 3 }, { cost: 2000, gewinn: 160, prodCap: 80, jobs: 4 }] },
  molkerei: { w: 3, h: 2, cost: 1600, tier: 0, cat: 'farm', gewinn: 85, jobs: 3, shift: [5, 14], days: 'all', lease: 1, macht: 'milch', prodCap: 20, need: { quest: 'felder', b: 'hof' }, fans: ['land'], lvs: [{ cost: 900, gewinn: 110, prodCap: 35 }, { cost: 1500, gewinn: 145, prodCap: 55, jobs: 4 }, { cost: 2400, gewinn: 185, prodCap: 80, jobs: 5 }] },
  metzgerei: { w: 2, h: 2, cost: 1400, tier: 0, cat: 'shops', gewinn: 75, jobs: 2, open: [7, 18], days: 'mosa', tags: ['essen'], food: 1, price: 2, exp: 8, lease: 1, macht: 'fleisch', prodCap: 20, need: { quest: 'felder', b: 'hof' }, fans: ['arbeiter', 'land'], lvs: [{ cost: 800, gewinn: 100, prodCap: 35, exp: 10 }, { cost: 1400, gewinn: 130, prodCap: 55, jobs: 3, exp: 12 }, { cost: 2200, gewinn: 170, prodCap: 80, jobs: 4, exp: 15 }] },
  spedition: { w: 3, h: 2, cost: 1800, tier: 0, cat: 'services', gewinn: 80, jobs: 2, shift: [6, 18], days: 'mosa', lease: 1, liefert: 1, cover: 18, vans: 1, need: { pop: 18 }, fans: ['arbeiter'], lvs: [{ cost: 1000, gewinn: 105, cover: 28, jobs: 3 }, { cost: 1700, gewinn: 140, cover: 40, jobs: 4, vans: 2 }, { cost: 2800, gewinn: 180, cover: 56, jobs: 6, vans: 3 }] },
  supermarkt: { w: 3, h: 2, cost: 2800, tier: 0, cat: 'shops', gewinn: 150, jobs: 4, open: [8, 19], days: 'mosa', tags: ['shopping', 'essen', 'klatsch'], food: 1, price: 1, exp: 18, ware: 1, lease: 1, need: { pop: 22 }, fans: ['familie', 'alt'], lvs: [{ cost: 1500, gewinn: 190, exp: 23, jobs: 5 }, { cost: 2400, gewinn: 240, exp: 28, jobs: 6 }, { cost: 3800, gewinn: 300, exp: 34, jobs: 8 }] },
  baumarkt: { w: 3, h: 2, cost: 2600, tier: 0, cat: 'shops', gewinn: 110, jobs: 3, open: [8, 18], days: 'mosa', tags: ['basteln', 'natur'], price: 2, exp: 9, lease: 1, garten: 1, fans: ['arbeiter', 'land'] , lvs: [{ cost: 1400, gewinn: 138, exp: 11 }, { cost: 2300, gewinn: 172, exp: 13, jobs: 4 }, { cost: 3600, gewinn: 215, exp: 16, jobs: 5 }] },
  baeckerei: { w: 2, h: 2, lvs: [{ cost: 600, gewinn: 70, exp: 16 }, { cost: 1000, gewinn: 90, exp: 20, jobs: 4 }, { cost: 1600, gewinn: 115, exp: 24, jobs: 5 }], cost: 1100, tier: 0, cat: 'shops', gewinn: 55, jobs: 3, open: [6, 17], shift: [5, 14], days: 'mosa', tags: ['essen', 'klatsch'], food: 1, price: 1, exp: 13, ware: 1, lease: 1, fx: { P: 2, r: 4 }, fans: ['familie', 'alt'] },
  videothek: { w: 2, h: 2, lvs: [{ cost: 1300, gewinn: 150, exp: 12 }, { cost: 2100, gewinn: 185, exp: 14, jobs: 4 }, { cost: 3200, gewinn: 230, exp: 17, jobs: 5 }], cost: 2400, tier: 1, cat: 'shops', gewinn: 120, jobs: 3, open: [10, 21], days: 'mosa', tags: ['film'], price: 1, exp: 10, lease: 1, fx: { P: 1, r: 4 }, fans: ['jung', 'gothic'] },
  grossmarkt: { w: 4, h: 3, cost: 9000, tier: 1, cat: 'shops', gewinn: 400, jobs: 10, shift: [5, 13], days: 'mosa', rights: 1, fx: { L: 1, r: 3 }, gegner: ['alt'] , lvs: [{ cost: 4500, gewinn: 480 }, { cost: 7000, gewinn: 570, jobs: 12 }, { cost: 10500, gewinn: 680, jobs: 14 }] },
  // Essen
  imbiss: { w: 1, h: 1, cost: 500, tier: 0, cat: 'food', gewinn: 25, jobs: 1, open: [11, 21], days: 'all', tags: ['essen'], food: 1, price: 1, exp: 9, ware: 1, lease: 1, fans: ['arbeiter', 'jung'] , lvs: [{ cost: 300, gewinn: 32, exp: 11 }, { cost: 550, gewinn: 40, exp: 13 }, { cost: 900, gewinn: 50, exp: 16, jobs: 2 }] },
  cafe: { w: 2, h: 1, cost: 1400, tier: 1, cat: 'food', gewinn: 70, jobs: 3, open: [8, 19], days: 'all', tags: ['essen', 'klatsch', 'lesen'], food: 1, price: 2, exp: 12, ware: 1, lease: 1, fx: { P: 1, r: 3 }, fans: ['alt', 'fein'] , lvs: [{ cost: 800, gewinn: 88, exp: 14 }, { cost: 1300, gewinn: 110, exp: 17, jobs: 4 }, { cost: 2100, gewinn: 138, exp: 20, jobs: 4 }] },
  wirtshaus: { w: 2, h: 2, cost: 2200, tier: 1, cat: 'food', gewinn: 110, jobs: 4, open: [11, 24], shift: [11, 23], days: 'mosa', tags: ['trinken', 'essen', 'klatsch', 'kegeln'], food: 1, price: 2, minAge: 16, exp: 14, ware: 1, lease: 1, fx: { L: 1, r: 3 }, fans: ['arbeiter', 'land'], gegner: ['familie'] , lvs: [{ cost: 1200, gewinn: 138, exp: 16 }, { cost: 2000, gewinn: 170, exp: 19, jobs: 5 }, { cost: 3200, gewinn: 210, exp: 23, jobs: 6 }] },
  // Freizeit
  // Bau-Kette und Autos (Paket D)
  schreinerei: { w: 2, h: 2, cost: 1300, tier: 0, cat: 'industry', gewinn: 80, jobs: 2, shift: [7, 16], days: 'mofr', lease: 1, macht: 'moebel', prodCap: 20, need: { b: 'saegewerk' }, fans: ['arbeiter'], lvs: [{ cost: 800, gewinn: 105, prodCap: 35 }, { cost: 1400, gewinn: 140, prodCap: 55, jobs: 3 }, { cost: 2200, gewinn: 180, prodCap: 80, jobs: 4 }] },
  moebelhaus: { w: 3, h: 2, cost: 2600, tier: 1, cat: 'shops', gewinn: 140, jobs: 3, open: [9, 18], days: 'mosa', tags: ['shopping'], price: 2, exp: 9, lease: 1, fans: ['familie', 'fein'], lvs: [{ cost: 1500, gewinn: 180, exp: 11 }, { cost: 2400, gewinn: 230, exp: 14, jobs: 4 }, { cost: 3800, gewinn: 290, exp: 17, jobs: 6 }] },
  steinbruch: { w: 3, h: 2, cost: 1800, tier: 0, cat: 'industry', gewinn: 95, jobs: 4, shift: [7, 16], days: 'mofr', macht: 'ziegel', prodCap: 20, need: { quest: 'park' }, gegner: ['alt', 'fein'], lvs: [{ cost: 1000, gewinn: 125, prodCap: 35 }, { cost: 1700, gewinn: 160, prodCap: 55, jobs: 5 }, { cost: 2800, gewinn: 205, prodCap: 80, jobs: 6 }] },
  baufirma: { w: 3, h: 2, cost: 2400, tier: 0, cat: 'industry', gewinn: 110, jobs: 4, shift: [7, 16], days: 'mofr', lease: 1, bau: 1, need: { pop: 22 }, fans: ['arbeiter'], lvs: [{ cost: 1300, gewinn: 145 }, { cost: 2200, gewinn: 185, jobs: 5 }, { cost: 3600, gewinn: 235, jobs: 7 }] },
  autohaendler: { w: 3, h: 2, cost: 2200, tier: 0, cat: 'services', gewinn: 60, jobs: 2, open: [9, 18], days: 'mosa', tags: ['autos'], lease: 1, haendler: 1, cover: 14, need: { pop: 18 }, fans: ['arbeiter'], lvs: [{ cost: 1300, gewinn: 80, cover: 20 }, { cost: 2200, gewinn: 105, cover: 28, jobs: 3 }, { cost: 3800, gewinn: 140, cover: 38, jobs: 4 }] },
  werkstatt: { w: 2, h: 2, cost: 1400, tier: 0, cat: 'services', gewinn: 80, jobs: 2, open: [7, 17], days: 'mosa', tags: ['autos', 'basteln'], lease: 1, macht: 'wartung', prodCap: 20, need: { b: 'autohaendler' }, fans: ['arbeiter'], lvs: [{ cost: 800, gewinn: 105, prodCap: 35 }, { cost: 1400, gewinn: 140, prodCap: 55, jobs: 3 }, { cost: 2200, gewinn: 180, prodCap: 80, jobs: 4 }] },
  taxi: { w: 2, h: 2, cost: 1500, tier: 0, cat: 'services', gewinn: 75, jobs: 2, shift: [6, 24], days: 'all', lease: 1, taxi: 1, cover: 16, wagen: 1, need: { pop: 22 }, fans: ['alt'], lvs: [{ cost: 900, gewinn: 100, cover: 24, wagen: 2 }, { cost: 1500, gewinn: 130, cover: 34, wagen: 3, jobs: 3 }, { cost: 2400, gewinn: 170, cover: 46, wagen: 4, jobs: 4 }] },
  // 80er-Freizeit (Paket C): Abendbetrieb, Neon, Lärm für Nachbarn; Jugend liebt es
  eisdiele: { w: 2, h: 2, cost: 900, tier: 0, cat: 'food', gewinn: 55, jobs: 2, open: [10, 21], days: 'all', tags: ['essen', 'klatsch'], price: 1, exp: 10, lease: 1, need: { quest: 'park' }, fans: ['jung', 'familie'], lvs: [{ cost: 600, gewinn: 75, exp: 12 }, { cost: 1000, gewinn: 100, exp: 15, jobs: 3 }, { cost: 1700, gewinn: 135, exp: 19, jobs: 4 }] },
  kino: { w: 3, h: 2, cost: 2600, tier: 1, cat: 'fun', gewinn: 130, jobs: 3, open: [15, 24], days: 'all', tags: ['film', 'kunst'], price: 2, exp: 12, lease: 1, fans: ['jung', 'fein'], lvs: [{ cost: 1600, gewinn: 170, exp: 15 }, { cost: 2600, gewinn: 220, exp: 19, jobs: 4 }, { cost: 4200, gewinn: 290, exp: 25, jobs: 6 }] },
  disco: { w: 2, h: 2, cost: 2800, tier: 1, cat: 'fun', gewinn: 150, jobs: 3, open: [20, 3], shift: [19, 3], days: 'all', tags: ['tanz', 'musik', 'trinken'], price: 2, minAge: 16, exp: 13, lease: 1, fans: ['jung'], gegner: ['alt', 'familie'], lvs: [{ cost: 1500, gewinn: 190, exp: 16 }, { cost: 2500, gewinn: 240, exp: 20, jobs: 4 }, { cost: 4000, gewinn: 310, exp: 25, jobs: 6 }] },
  bowling: { w: 3, h: 2, cost: 2200, tier: 1, cat: 'fun', gewinn: 110, jobs: 2, open: [14, 23], days: 'all', tags: ['kegeln', 'sport', 'trinken'], price: 1, exp: 11, lease: 1, fans: ['arbeiter', 'familie'], lvs: [{ cost: 1300, gewinn: 145, exp: 14, jobs: 3 }, { cost: 2200, gewinn: 185, exp: 17, jobs: 4 }, { cost: 3500, gewinn: 240, exp: 21, jobs: 5 }] },
  rollschuh: { w: 3, h: 2, cost: 1300, tier: 0, cat: 'fun', gewinn: 60, jobs: 1, open: [13, 21], days: 'all', tags: ['sport', 'musik', 'tanz'], price: 1, exp: 9, lease: 1, need: { pop: 18 }, fans: ['jung', 'familie'], lvs: [{ cost: 800, gewinn: 85, exp: 11, jobs: 2 }, { cost: 2000, gewinn: 130, exp: 15, jobs: 3, open: [13, 23] }, { cost: 3200, gewinn: 180, exp: 19, jobs: 4, open: [13, 24] }] },
  spielhalle: { w: 2, h: 2, lvs: [{ cost: 1500, gewinn: 185, exp: 16 }, { cost: 2400, gewinn: 225, exp: 19, jobs: 4 }, { cost: 3600, gewinn: 280, exp: 23, jobs: 5 }], cost: 3000, tier: 1, cat: 'fun', gewinn: 150, jobs: 3, open: [12, 23], days: 'all', tags: ['arcade', 'musik'], price: 1, exp: 14, lease: 1, fx: { L: 2, r: 4 }, fans: ['jung'], gegner: ['alt', 'familie'] },
  minigolf: { w: 3, h: 2, cost: 1800, tier: 1, cat: 'fun', gewinn: 90, jobs: 2, open: [10, 20], days: 'all', tags: ['sport', 'natur'], price: 1, exp: 8, lease: 1, fx: { P: 1, r: 4 }, fans: ['familie', 'fein'] , lvs: [{ cost: 1000, gewinn: 112, exp: 10 }, { cost: 1600, gewinn: 138, exp: 12, jobs: 3, fx: { P: 1.3, r: 4 } }, { cost: 2600, gewinn: 170, exp: 15, jobs: 3, fx: { P: 1.6, r: 5 } }] },
  // Dienste
  tankstelle: { w: 2, h: 2, cost: 2800, tier: 1, cat: 'services', gewinn: 140, jobs: 3, open: [6, 22], days: 'all', tags: ['autos'], price: 1, exp: 6, werbe: 1, lease: 1, fx: { A: 1, r: 3 }, fans: ['arbeiter'], gegner: ['fein'] , lvs: [{ cost: 1500, gewinn: 172, exp: 7 }, { cost: 2500, gewinn: 210, exp: 9, jobs: 4 }, { cost: 3900, gewinn: 255, exp: 11, jobs: 5 }] },
  waschsalon: { w: 1, h: 1, cost: 900, tier: 1, cat: 'services', gewinn: 45, jobs: 1, open: [7, 21], days: 'all', tags: ['klatsch'], price: 1, exp: 7, lease: 1 , lvs: [{ cost: 500, gewinn: 56, exp: 8 }, { cost: 850, gewinn: 70, exp: 10 }, { cost: 1400, gewinn: 88, exp: 12, jobs: 2 }] },
  // Öffentlich
  rathaus: { w: 3, h: 3, cost: 0, tier: 0, cat: 'public', fixed: 1, jobs: 3, open: [8, 17], days: 'mofr', up: 40, fx: { P: 1, r: 4 } , lvs: [{ cost: 1500, jobs: 4, up: 48, fx: { P: 1.3, r: 5 } }, { cost: 3000, jobs: 5, up: 56, fx: { P: 1.6, r: 6 } }, { cost: 5000, jobs: 6, up: 64, fx: { P: 2, r: 7 } }] },
  park: { w: 2, h: 2, cost: 400, tier: 0, cat: 'public', up: 10, outdoor: 1, open: [0, 24], tags: ['natur', 'ruhe', 'sport', 'tiere'], fx: { P: 3, r: 5 }, fans: ['familie', 'alt', 'fein'] , lvs: [{ cost: 300, up: 12, fx: { P: 3.4, r: 5 } }, { cost: 550, up: 14, fx: { P: 3.8, r: 6 } }, { cost: 900, up: 17, fx: { P: 4.3, r: 6 } }] },
  friedhof: { w: 3, h: 3, cost: 1500, tier: 0, cat: 'public', up: 20, outdoor: 1, open: [0, 24], tags: ['duester', 'ruhe'], fx: { P: 0.5, r: 3 }, fans: ['gothic'], gegner: ['familie'] , lvs: [{ cost: 700, fx: { P: 0.7, r: 3 } }, { cost: 1200, up: 24, fx: { P: 0.9, r: 4 } }, { cost: 1900, up: 28, fx: { P: 1.2, r: 4 } }] },
  polizei: { w: 3, h: 2, cost: 600, tier: 0, cat: 'public', up: 60, jobs: 2, shift: [7, 19], days: 'all', sicher: 1, cover: 16, fans: ['alt', 'familie'], lvs: [{ cost: 800, cover: 26, jobs: 3, up: 90, shift: [6, 22] }, { cost: 1400, cover: 38, jobs: 4, up: 120, shift: [0, 24] }, { cost: 2400, cover: 52, jobs: 6, up: 170, shift: [0, 24] }] },
  arzt: { w: 2, h: 2, lvs: [{ cost: 650, cover: 26, jobs: 2, up: 70, shift: [7, 19], days: 'mosa' }, { cost: 1200, cover: 38, jobs: 3, up: 100, shift: [7, 20], days: 'mosa' }, { cost: 2000, cover: 52, jobs: 4, up: 140, shift: [0, 24], days: 'all' }], cost: 450, tier: 0, cat: 'public', up: 40, jobs: 1, shift: [8, 17], days: 'mofr', arzt: 1, cover: 16, fx: { P: 0.5, r: 3 }, fans: ['alt', 'familie'] },
  // Familie & Bildung (Paket A): festes Grundstück, 4 Stufen, Reichweite wie bei der Polizei. need = Freischaltung im Spielverlauf (nicht im Tutorial)
  spielplatz: { w: 2, h: 2, cost: 350, tier: 0, cat: 'public', up: 8, outdoor: 1, open: [7, 20], tags: ['sport', 'natur'], spiel: 1, cover: 10, need: { quest: 'park' }, fans: ['familie'], lvs: [{ cost: 300, cover: 14, up: 12 }, { cost: 600, cover: 18, up: 18 }, { cost: 1000, cover: 24, up: 26 }] },
  kindergarten: { w: 2, h: 2, cost: 800, tier: 0, cat: 'public', up: 45, jobs: 2, shift: [7, 16], days: 'mofr', kita: 1, cover: 14, need: { kids: 2 }, fans: ['familie'], lvs: [{ cost: 700, cover: 20, jobs: 3, up: 65 }, { cost: 1300, cover: 28, jobs: 4, up: 90 }, { cost: 2100, cover: 38, jobs: 5, up: 120 }] },
  schule: { w: 3, h: 2, cost: 1500, tier: 0, cat: 'public', up: 70, jobs: 3, shift: [7, 14], days: 'mofr', schule: 1, cover: 18, need: { pop: 15 }, fans: ['familie'], lvs: [{ cost: 1200, cover: 26, jobs: 4, up: 100 }, { cost: 2200, cover: 36, jobs: 6, up: 140 }, { cost: 3600, cover: 50, jobs: 8, up: 190 }] },
  feuerwehr: { w: 3, h: 2, cost: 900, tier: 0, cat: 'public', up: 55, jobs: 2, shift: [0, 24], days: 'all', feuer: 1, cover: 16, need: { quest: 'park' }, fans: ['alt', 'familie'], lvs: [{ cost: 900, cover: 26, jobs: 3, up: 85 }, { cost: 1600, cover: 38, jobs: 4, up: 120 }, { cost: 2600, cover: 52, jobs: 6, up: 170 }] },
  bushalt: { w: 1, h: 1, cost: 0, tier: 0, cat: 'public', fixed: 1, hidden: 1, outdoor: 1 , lvs: [{ cost: 300, zuzug: 1 }, { cost: 600, zuzug: 2 }, { cost: 1000, zuzug: 3 }] },
  // Bank „Fogwick Savings“ (Paket E): erst mit ihr gibt es Sparzinsen, Stadtkredit und Gründer-Kredite; jede Stufe etwas mehr Kreditrahmen und Zinsertrag
  sparkasse: { w: 2, h: 2, cost: 1800, tier: 0, cat: 'public', isBank: 1, bankK: 1, jobs: 2, open: [9, 17], days: 'mofr', up: 20, fx: { P: 0.5, r: 3 }, fans: ['alt', 'fein'], lvs: [{ cost: 1200, bankK: 1.15, jobs: 3 }, { cost: 2000, bankK: 1.3, jobs: 3 }, { cost: 3200, bankK: 1.5, jobs: 4 }] },
  // Industrie
  saegewerk: { w: 3, h: 2, macht: 'holz', prodCap: 30, lvs: [{ cost: 1300, gewinn: 150, prodCap: 50 }, { cost: 2100, gewinn: 185, prodCap: 75, jobs: 8 }, { cost: 3300, gewinn: 230, prodCap: 110, jobs: 10 }], cost: 2400, tier: 0, cat: 'industry', gewinn: 120, jobs: 6, shift: [7, 16], days: 'mofr', fx: { L: 3, r: 5 }, gegner: ['alt', 'fein', 'land'] },
  // Deko
  bank: { w: 1, h: 1, cost: 15, tier: 0, cat: 'deco', decor: 1, land: 1, fx: { P: 0.5, r: 2 } },
  flowers: { w: 1, h: 1, cost: 20, tier: 0, cat: 'deco', decor: 1, land: 1, fx: { P: 1, r: 2 } },
  lamp: { w: 1, h: 1, cost: 20, tier: 0, cat: 'deco', decor: 1, fx: { P: 0.5, r: 2 } },
  brunnen: { w: 1, h: 1, cost: 60, tier: 0, cat: 'deco', decor: 1, fx: { P: 1.5, r: 3 } },
  baum: { w: 1, h: 1, cost: 15, tier: 0, cat: 'deco', decor: 1, land: 1, fx: { P: 0.5, r: 2 } },
  // Landschaft
  pine: { w: 1, h: 1, cost: 15, tier: 0, cat: 'land', decor: 1, land: 1, fx: { P: 0.5, r: 2 } },
  bush: { w: 1, h: 1, cost: 10, tier: 0, cat: 'land', decor: 1, land: 1, fx: { P: 0.3, r: 2 } },
  rock: { w: 1, h: 1, cost: 12, tier: 0, cat: 'land', decor: 1, land: 1 },
  pond: { w: 1, h: 1, cost: 8, tier: 0, cat: 'land', paint: 1, terr: TER.WATER },
  water_fill: { w: 1, h: 1, cost: 12, tier: 0, cat: 'land', paint: 1, terr: TER.GRASS, fill: 1 },   // 29-WASSER: Wasser zuschütten (je Feld)
  // Straßen (Kosten pro Kachel)
  road_street: { w: 1, h: 1, cost: 8, tier: 0, cat: 'roads', paint: 1, terr: TER.STREET },
  road_dirt: { w: 1, h: 1, cost: 2, tier: 0, cat: 'roads', paint: 1, terr: TER.DIRT },
  road_cross: { w: 1, h: 1, cost: 10, tier: 0, cat: 'roads', paint: 1, terr: TER.CROSS },
  road_remove: { w: 1, h: 1, cost: 0, tier: 0, cat: 'roads', paint: 1, terr: TER.GRASS },
};
// ---------- WELLE 1 (22.12.2026): 29 neue Gebäude der Demo, Grafik js/art-neu.js (<id>, <id>2…4). Werte wie vergleichbare Gebäude; need.pop = Freischaltung laut „Gebaeude Plan.md“ ----------
// Neue Felder: maxAge (Kunden höchstens so alt), traits (passende Eigenschaft zählt wie ein Interesse), saison (nur in diesen Jahreszeiten offen),
// post/apo/buch/kirche/gem/jugend/pizza + cover = kleine Laune-Wirkung für Wohnhäuser in Reichweite (famBonus), rooms/rate = Motel-Gäste (keine Bewohner).
const W1 = {
  phonebox: { w: 1, h: 1, cost: 120, tier: 0, cat: 'deco', decor: 1, fx: { P: 0.6, r: 2 }, need: { pop: 12 }, lvs: [{ cost: 90, fx: { P: 0.8, r: 2 } }, { cost: 160, fx: { P: 1, r: 3 } }, { cost: 260, fx: { P: 1.2, r: 3 } }] },
  farmstand: { w: 2, h: 2, cost: 700, tier: 0, cat: 'shops', gewinn: 40, jobs: 1, open: [8, 18], days: 'mosa', tags: ['essen', 'natur'], food: 1, price: 1, exp: 9, lease: 1, fx: { P: 1, r: 3 }, need: { pop: 12 }, fans: ['land', 'familie'], lvs: [{ cost: 450, gewinn: 50, exp: 11 }, { cost: 750, gewinn: 62, exp: 13, jobs: 2 }, { cost: 1200, gewinn: 76, exp: 16, jobs: 2 }] },
  orchard: { w: 3, h: 2, cost: 1000, tier: 0, cat: 'farm', gewinn: 40, jobs: 2, shift: [6, 14], days: 'all', farm: 8, macht: 'obst', prodCap: 20, fx: { P: 1, r: 3 }, need: { pop: 12 }, fans: ['land', 'alt'], lvs: [{ cost: 600, gewinn: 50, farm: 10, prodCap: 30 }, { cost: 950, gewinn: 62, farm: 12, prodCap: 42, jobs: 3 }, { cost: 1500, gewinn: 76, farm: 14, prodCap: 56, jobs: 3 }] },
  fireshed: { w: 2, h: 2, cost: 600, tier: 0, cat: 'public', up: 30, jobs: 1, shift: [0, 24], days: 'all', feuer: 1, cover: 10, need: { pop: 20 }, fans: ['alt', 'familie', 'land'], lvs: [{ cost: 500, cover: 13, up: 36 }, { cost: 850, cover: 16, up: 42, jobs: 2 }, { cost: 1300, cover: 20, up: 50, jobs: 2 }] },
  salon: { w: 2, h: 2, cost: 800, tier: 0, cat: 'services', gewinn: 45, jobs: 1, open: [8, 18], days: 'mosa', tags: ['klatsch', 'kunst', 'shopping'], price: 1, exp: 8, lease: 1, fx: { P: 0.5, r: 2 }, need: { pop: 20 }, fans: ['jung', 'fein'], lvs: [{ cost: 500, gewinn: 56, exp: 10 }, { cost: 850, gewinn: 70, exp: 12, jobs: 2 }, { cost: 1350, gewinn: 86, exp: 15, jobs: 2 }] },
  square: { w: 3, h: 3, cost: 700, tier: 0, cat: 'public', up: 12, outdoor: 1, open: [0, 24], tags: ['klatsch', 'ruhe'], fx: { P: 2, r: 5 }, need: { pop: 20 }, fans: ['alt', 'familie', 'fein'], lvs: [{ cost: 500, up: 14, fx: { P: 2.4, r: 5 } }, { cost: 900, up: 17, fx: { P: 2.8, r: 6 } }, { cost: 1400, up: 20, fx: { P: 3.3, r: 6 } }] },
  dairyfarm: { w: 3, h: 3, cost: 1600, tier: 0, cat: 'farm', gewinn: 60, jobs: 3, shift: [5, 13], days: 'all', farm: 24, fx: { A: 0.3, r: 3 }, need: { pop: 20 }, fans: ['land'], lvs: [{ cost: 900, gewinn: 74, farm: 28 }, { cost: 1500, gewinn: 90, farm: 32, jobs: 4 }, { cost: 2400, gewinn: 110, farm: 38, jobs: 4 }] },
  postoffice: { w: 3, h: 2, cost: 1200, tier: 0, cat: 'public', up: 35, jobs: 2, open: [8, 17], days: 'mosa', tags: ['klatsch'], post: 1, cover: 14, need: { pop: 30 }, fans: ['alt', 'familie'], lvs: [{ cost: 800, cover: 18, up: 40 }, { cost: 1300, cover: 24, up: 48, jobs: 3 }, { cost: 2000, cover: 30, up: 56, jobs: 4 }] },
  florist: { w: 2, h: 2, cost: 700, tier: 0, cat: 'shops', gewinn: 40, jobs: 1, open: [8, 18], days: 'mosa', tags: ['natur', 'kunst'], price: 1, exp: 7, lease: 1, fx: { P: 1, r: 3 }, need: { pop: 30 }, fans: ['alt', 'fein'], lvs: [{ cost: 450, gewinn: 50, exp: 9 }, { cost: 750, gewinn: 62, exp: 11, jobs: 2 }, { cost: 1200, gewinn: 76, exp: 13, jobs: 2 }] },
  pharmacy: { w: 2, h: 2, cost: 1200, tier: 0, cat: 'shops', gewinn: 60, jobs: 2, open: [8, 18], days: 'mosa', tags: ['klatsch', 'ruhe'], price: 1, exp: 8, lease: 1, apo: 1, cover: 14, need: { pop: 50 }, fans: ['alt', 'familie'], lvs: [{ cost: 700, gewinn: 74, exp: 10, cover: 18 }, { cost: 1200, gewinn: 90, exp: 12, cover: 22, jobs: 3 }, { cost: 1900, gewinn: 110, exp: 14, cover: 28, jobs: 3 }] },
  pizzeria: { w: 3, h: 2, cost: 1600, tier: 0, cat: 'food', gewinn: 80, jobs: 3, open: [11, 23], days: 'all', tags: ['essen', 'klatsch'], food: 1, price: 1, exp: 12, ware: 1, lease: 1, need: { pop: 50 }, fans: ['jung', 'familie'], lvs: [{ cost: 900, gewinn: 100, exp: 14 }, { cost: 1500, gewinn: 124, exp: 17, jobs: 4, pizza: 1, cover: 14 }, { cost: 2400, gewinn: 152, exp: 21, jobs: 5, pizza: 1, cover: 22 }] },
  records: { w: 2, h: 2, cost: 1400, tier: 0, cat: 'shops', gewinn: 70, jobs: 1, open: [10, 19], days: 'mosa', tags: ['musik', 'tanz'], price: 1, exp: 9, lease: 1, fx: { P: 1, r: 3 }, need: { pop: 50 }, fans: ['jung', 'gothic'], lvs: [{ cost: 800, gewinn: 86, exp: 11 }, { cost: 1300, gewinn: 106, exp: 13, jobs: 2 }, { cost: 2100, gewinn: 130, exp: 16, jobs: 2 }] },
  grange: { w: 3, h: 2, cost: 1400, tier: 0, cat: 'public', up: 25, jobs: 1, open: [9, 22], days: 'all', tags: ['klatsch', 'tanz', 'kegeln'], gem: 1, cover: 14, fx: { P: 1, r: 4 }, need: { pop: 50 }, fans: ['alt', 'land', 'familie'], lvs: [{ cost: 900, cover: 18, up: 30 }, { cost: 1400, cover: 22, up: 36, jobs: 2 }, { cost: 2200, cover: 28, up: 42, jobs: 2 }] },
  motel: { w: 3, h: 3, cost: 2600, tier: 0, cat: 'services', jobs: 2, open: [0, 24], shift: [7, 19], days: 'all', up: 20, rooms: 4, rate: 5, fx: { P: 0.5, r: 3 }, need: { pop: 50 }, fans: ['jung'], gegner: ['alt'], lvs: [{ cost: 1400, rooms: 6 }, { cost: 2300, rooms: 8, jobs: 3, up: 26 }, { cost: 3600, rooms: 10, jobs: 4, up: 32 }] },
  sportsground: { w: 3, h: 3, cost: 1500, tier: 0, cat: 'fun', gewinn: 50, jobs: 1, open: [9, 21], days: 'all', tags: ['sport'], outdoor: 1, price: 1, exp: 10, fx: { P: 1, r: 4 }, need: { pop: 50 }, fans: ['familie', 'jung', 'arbeiter'], lvs: [{ cost: 900, gewinn: 62, exp: 12 }, { cost: 1500, gewinn: 76, exp: 15, jobs: 2 }, { cost: 2400, gewinn: 94, exp: 18, jobs: 2 }] },
  carwash: { w: 3, h: 2, cost: 1500, tier: 0, cat: 'services', gewinn: 70, jobs: 1, open: [8, 19], days: 'mosa', tags: ['autos'], price: 1, exp: 7, lease: 1, fx: { A: 0.3, r: 2 }, need: { pop: 80 }, fans: ['arbeiter'], lvs: [{ cost: 800, gewinn: 86, exp: 8 }, { cost: 1300, gewinn: 106, exp: 10, jobs: 2 }, { cost: 2100, gewinn: 130, exp: 12, jobs: 2 }] },
  apartments: { w: 2, h: 2, cost: 1400, tier: 0, cat: 'living', cap: 9, units: 3, miete: 48, need: { pop: 80 }, fans: ['familie', 'jung'], lvs: [{ cost: 900, cap: 12, units: 4, miete: 64 }, { cost: 1500, cap: 15, units: 5, miete: 80 }, { cost: 2400, cap: 18, units: 6, miete: 96 }] },
  library: { w: 2, h: 2, cost: 1300, tier: 0, cat: 'public', up: 30, jobs: 1, open: [10, 18], days: 'mosa', tags: ['lesen', 'ruhe'], buch: 1, cover: 14, need: { pop: 80 }, fans: ['alt', 'familie', 'gothic'], lvs: [{ cost: 800, cover: 18, up: 36 }, { cost: 1300, cover: 24, up: 42, jobs: 2 }, { cost: 2000, cover: 30, up: 50, jobs: 2 }] },
  chapel: { w: 2, h: 2, cost: 1100, tier: 0, cat: 'public', up: 15, open: [7, 20], days: 'all', tags: ['ruhe', 'klatsch'], kirche: 1, cover: 16, need: { pop: 80 }, fans: ['alt', 'familie'], lvs: [{ cost: 700, cover: 20, up: 18 }, { cost: 1200, cover: 24, up: 22 }, { cost: 1900, cover: 30, up: 26 }] },
  vet: { w: 2, h: 2, cost: 1300, tier: 0, cat: 'services', gewinn: 60, jobs: 1, open: [8, 18], days: 'mosa', tags: ['tiere'], traits: ['tierlieb'], price: 1, exp: 6, lease: 1, fx: { P: 0.5, r: 2 }, need: { pop: 80 }, fans: ['land', 'alt'], lvs: [{ cost: 750, gewinn: 74, exp: 7 }, { cost: 1250, gewinn: 90, exp: 9, jobs: 2 }, { cost: 2000, gewinn: 110, exp: 11, jobs: 2 }] },
  diner: { w: 3, h: 2, cost: 1800, tier: 0, cat: 'food', gewinn: 90, jobs: 3, open: [6, 24], shift: [6, 15], days: 'all', tags: ['essen', 'klatsch', 'musik'], food: 1, price: 1, exp: 13, ware: 1, lease: 1, fx: { P: 1, r: 3 }, need: { pop: 80 }, fans: ['jung', 'arbeiter'], lvs: [{ cost: 1000, gewinn: 112, exp: 15 }, { cost: 1700, gewinn: 138, exp: 18, jobs: 4 }, { cost: 2700, gewinn: 170, exp: 22, jobs: 5 }] },
  comics: { w: 2, h: 2, cost: 1200, tier: 0, cat: 'shops', gewinn: 60, jobs: 1, open: [12, 19], days: 'mosa', tags: ['lesen', 'kunst', 'arcade'], price: 1, exp: 8, maxAge: 40, lease: 1, need: { pop: 80 }, fans: ['jung'], lvs: [{ cost: 700, gewinn: 74, exp: 10 }, { cost: 1150, gewinn: 92, exp: 12, jobs: 2 }, { cost: 1850, gewinn: 112, exp: 15, jobs: 2 }] },
  computers: { w: 2, h: 2, cost: 2200, tier: 0, cat: 'shops', gewinn: 110, jobs: 2, open: [10, 19], days: 'mosa', tags: ['basteln', 'arcade'], price: 2, exp: 8, lease: 1, need: { pop: 130 }, fans: ['jung'], lvs: [{ cost: 1200, gewinn: 136, exp: 10 }, { cost: 2000, gewinn: 168, exp: 12, jobs: 3 }, { cost: 3200, gewinn: 206, exp: 15, jobs: 3 }] },
  photo: { w: 2, h: 2, cost: 1100, tier: 0, cat: 'shops', gewinn: 55, jobs: 1, open: [9, 18], days: 'mosa', tags: ['kunst', 'klatsch'], price: 1, exp: 8, lease: 1, need: { pop: 130 }, fans: ['familie', 'fein'], lvs: [{ cost: 650, gewinn: 68, exp: 10 }, { cost: 1050, gewinn: 84, exp: 12, jobs: 2 }, { cost: 1700, gewinn: 104, exp: 14, jobs: 2 }] },
  bmx: { w: 3, h: 3, cost: 1200, tier: 0, cat: 'fun', gewinn: 45, jobs: 1, open: [13, 20], days: 'all', tags: ['sport', 'arcade'], outdoor: 1, price: 1, exp: 9, maxAge: 25, need: { pop: 130 }, fans: ['jung'], gegner: ['alt'], lvs: [{ cost: 700, gewinn: 56, exp: 11 }, { cost: 1150, gewinn: 70, exp: 13 }, { cost: 1850, gewinn: 88, exp: 16, jobs: 2 }] },
  skatepark: { w: 3, h: 3, cost: 1500, tier: 0, cat: 'fun', gewinn: 40, jobs: 1, open: [12, 21], days: 'all', tags: ['sport', 'musik'], outdoor: 1, price: 1, exp: 9, maxAge: 28, need: { pop: 200 }, fans: ['jung'], gegner: ['alt'], lvs: [{ cost: 850, gewinn: 50, exp: 11 }, { cost: 1400, gewinn: 62, exp: 13 }, { cost: 2200, gewinn: 78, exp: 16, jobs: 2 }] },
  hangout: { w: 2, h: 2, cost: 900, tier: 0, cat: 'public', up: 20, jobs: 1, open: [14, 22], days: 'all', tags: ['musik', 'arcade', 'tanz'], maxAge: 21, jugend: 1, cover: 14, need: { pop: 200 }, fans: ['jung'], gegner: ['alt'], lvs: [{ cost: 600, cover: 18, up: 24 }, { cost: 1000, cover: 22, up: 28, jobs: 2 }, { cost: 1600, cover: 28, up: 34, jobs: 2 }] },
  villa: { w: 3, h: 3, cost: 2800, tier: 0, cat: 'living', cap: 4, miete: 80, fein: 1, fx: { P: 1.5, r: 3 }, need: { pop: 200 }, fans: ['fein'], lvs: [{ cost: 1500, miete: 92 }, { cost: 2400, cap: 5, miete: 106 }, { cost: 3600, miete: 122, fx: { P: 2, r: 3 } }] },
  lido: { w: 3, h: 3, cost: 2400, tier: 0, cat: 'fun', gewinn: 110, jobs: 2, open: [9, 20], days: 'all', tags: ['sport', 'natur', 'klatsch'], outdoor: 1, saison: [0, 1], price: 1, exp: 14, fx: { P: 2, r: 4 }, need: { pop: 300 }, fans: ['familie', 'jung'], lvs: [{ cost: 1300, gewinn: 136, exp: 17 }, { cost: 2100, gewinn: 168, exp: 20, jobs: 3 }, { cost: 3300, gewinn: 206, exp: 24, jobs: 4 }] },
};
Object.assign(BDEF, W1);
const W1IDS = Object.keys(W1);
// FLAECHE: Flächen-Werkzeuge (js/flaechen.js). park = Start-Stück 2×2 wie ein Gebäude (Bau-Schatten), danach wachsen durch Anbauen/Malen.
// feld/weide/forst/marktfl/park_mal werden mit zwei Tipps + Griffen gemalt (ui.js PLAN), fl_ab = Teil einer Fläche abreißen. Kosten = je Feld.
Object.assign(BDEF.park, { fl: 'park', cost: 400 }); Object.assign(BDEF.feld, { fl: 'feld' });
Object.assign(BDEF, { weide: { w: 1, h: 1, cost: 25, tier: 0, cat: 'farm', paintObj: 1, flat: 1, fl: 'weide' }, forst: { w: 1, h: 1, cost: 15, tier: 0, cat: 'land', paintObj: 1, flat: 1, fl: 'forst' },
  marktfl: { w: 1, h: 1, cost: 60, tier: 0, cat: 'public', paintObj: 1, flat: 1, fl: 'markt' },
  sportfl: { w: 1, h: 1, cost: 120, tier: 0, cat: 'fun', paintObj: 1, flat: 1, fl: 'sport', need: { pop: 50 } }, eisfl: { w: 1, h: 1, cost: 140, tier: 0, cat: 'fun', paintObj: 1, flat: 1, fl: 'eis', need: { pop: 50 } },   /* SPORT: Sportgelände/Eis-Gelände (Flächen) */ park_mal: { w: 1, h: 1, cost: 100, tier: 0, cat: 'public', paintObj: 1, flat: 1, fl: 'park', hidden: 1 },
  fl_ab: { w: 1, h: 1, cost: 0, tier: 0, cat: 'land', paintObj: 1, flat: 1, flAb: 1, hidden: 1 } });
const CATS = [
  { id: 'living', items: ['wohnwagen', 'huette', 'siedlung', 'studentenheim', 'seniorenheim', 'bungalow', 'reihenhaus'] },
  { id: 'farm', items: ['hof', 'feld', 'huehner', 'muehle', 'molkerei', 'landmaschinen'] },
  { id: 'shops', items: ['kiosk', 'gemischt', 'baeckerei', 'metzgerei', 'supermarkt', 'baumarkt', 'moebelhaus', 'videothek', 'grossmarkt'], subs: [{ id: 'alltag', items: ['kiosk', 'gemischt', 'baeckerei', 'metzgerei', 'supermarkt'] }, { id: 'besonders', items: ['baumarkt', 'moebelhaus', 'videothek', 'grossmarkt'] }] },
  { id: 'food', items: ['imbiss', 'eisdiele', 'cafe', 'wirtshaus'] },
  { id: 'fun', items: ['rollschuh', 'minigolf', 'spielhalle', 'kino', 'disco', 'bowling'] },
  { id: 'services', items: ['spedition', 'autohaendler', 'werkstatt', 'taxi', 'tankstelle', 'waschsalon'] },
  { id: 'public', items: ['polizei', 'arzt', 'feuerwehr', 'sparkasse', 'park', 'spielplatz', 'kindergarten', 'schule', 'friedhof'], subs: [{ id: 'dienste', items: ['polizei', 'arzt', 'feuerwehr', 'sparkasse'] }, { id: 'familie', items: ['park', 'spielplatz', 'kindergarten', 'schule', 'friedhof'] }] },
  { id: 'industry', items: ['saegewerk', 'schreinerei', 'steinbruch', 'baufirma'] },
  { id: 'roads', items: ['road_street', 'road_dirt', 'road_remove'] },   // WEG: Zebra von Hand entfällt (kommt über die Kreuzungs-Stufe)
  { id: 'land', items: ['pine', 'bush', 'rock', 'pond', 'water_fill'] },   // 29-WASSER
  { id: 'deco', items: ['bank', 'flowers', 'lamp', 'brunnen', 'baum'] },
];
{ // WELLE 1: neue Gebäude in die Baumenü-Kategorien (nach den alten, damit vertraute Karten an ihrem Platz bleiben)
  const pub = CATS.find(c => c.id === 'public'); pub.subs.push({ id: 'gemeinschaft', items: [] });
  const add = (c, ids, sub) => { const C = CATS.find(x => x.id === c); C.items.push(...ids); if (sub && C.subs) C.subs.find(x => x.id === sub).items.push(...ids); };
  add('living', ['apartments', 'villa']); add('farm', ['orchard']); /* 32-HOF: Kuhstall raus – Kleiner Hof + Weide */ add('shops', ['farmstand', 'florist', 'pharmacy'], 'alltag'); add('shops', ['records', 'comics', 'computers', 'photo'], 'besonders');
  add('food', ['pizzeria', 'diner']); add('fun', ['sportsground', 'bmx', 'skatepark', 'lido']); add('services', ['salon', 'vet', 'carwash', 'motel']);
  add('public', ['fireshed', 'postoffice'], 'dienste'); add('public', ['square', 'library', 'chapel', 'grange', 'hangout'], 'gemeinschaft'); add('deco', ['phonebox']);
  add('farm', ['weide']); add('land', ['forst']); add('public', ['marktfl'], 'gemeinschaft'); add('fun', ['sportfl', 'eisfl']);
  { const F = CATS.find(c => c.id === 'fun'); for (const L of [F.items].concat((F.subs || []).map(x => x.items))) { const i = L.indexOf('sportsground'); if (i >= 0) L.splice(i, 1); } BDEF.sportsground.altBau = 1; }
  // NA26: Nachbarorte – geschenkter Talbaum (gratis, nur solange Setzlinge warten; wächst von selbst) und Laternen-Girlande (nach geschaffter Laternen-Kette)
  BDEF.talbaum = { w: 1, h: 1, cost: 0, tier: 0, cat: 'deco', decor: 1, land: 1, fx: { P: 0.6, r: 2 }, nb: 'trees' }; BDEF.girlande = { w: 1, h: 1, cost: 40, tier: 0, cat: 'deco', decor: 1, fx: { P: 1, r: 3 }, nb: 'laterne' }; add('deco', ['talbaum', 'girlande']);
  if (window.I18N) { Object.assign(I18N.de, { s_b_talbaum: 'Talbaum-Setzling', s_d_talbaum: 'Geschenk aus einem Nachbarort. Wächst von selbst zum großen Baum.', s_b_girlande: 'Laternen-Girlande', s_d_girlande: 'Papierlaternen für laue Abende. Mit jeder geschafften Laternen-Kette wird sie schöner.', s_req_nbbaum: 'wenn dir ein Nachbarort einen Setzling schickt', s_req_nblat: 'nach der ersten Laternen-Kette mit den Nachbarorten' });
    Object.assign(I18N.en, { s_b_talbaum: 'Valley tree sapling', s_d_talbaum: 'A gift from a neighbor town. Grows into a big tree all by itself.', s_b_girlande: 'Lantern garland', s_d_girlande: 'Paper lanterns for warm evenings. Gets prettier with every lantern chain you finish.', s_req_nbbaum: 'once a neighbor town sends you a sapling', s_req_nblat: 'after the first lantern chain with the neighbor towns' }); } }   /* SPORT */   // NA26: altes 3×3-Sportplatz-Gebäude nicht mehr im Baumenü (neu: Sportgelände-Fläche); bestehende bleiben, Ausbau geht weiter   // FLAECHE: neue Flächen im Baumenü
{ const RK = window.REPARATUR_KATALOG; if (RK) { const A = window.ART2, pub = CATS.find(c => c.id === 'public'), srv = CATS.find(c => c.id === 'services');   // REPARATUR R1: Bauhof + Plumbing & Electric
  for (const id in RK.BDEF_NEU) if (!BDEF[id]) { BDEF[id] = JSON.parse(JSON.stringify(RK.BDEF_NEU[id])); if (!(A && A.has(id + '1'))) { BDEF[id].hidden = 1; delete BDEF[id].tags; } }   // ohne fertige Grafik: nicht baubar, nicht wünschbar (alte Stände laufen trotzdem)
  if (A && A.has('bauhof1')) { pub.items.push('bauhof'); pub.subs.find(s => s.id === 'dienste').items.push('bauhof'); } if (A && A.has('handwerk1')) srv.items.push('handwerk'); } }
if (window.GEB32) GEB32.reg(BDEF, CATS);   /* 32-NEU: Getränkemarkt, Brauerei, Gärtnerei, Imkerei (js/gebaeude32.js) */
if (window.GROSS32) GROSS32.reg(BDEF, CATS);   /* 32-GROSS: Getreidespeicher, Kaufhaus, Theater (js/gross32.js) */
if (window.SCHULEN_DEF) SCHULEN_DEF.reg(BDEF, CATS, { addPerson, leaveTown, unitFor });   // 29-SCHULE: Hauptschule + College-Gelände (js/schulen.js), Helfer für Studenten (Einzug/Heimfahrt)
for (const k in BDEF) {
  const d = BDEF[k]; d.id = k; d.stufe = d.tier; d.house = d.cap || 0; d.home = d.cap ? 1 : 0; d.appeal = d.fx && d.fx.P || 0;
  if (!d.shift && d.open) d.shift = [d.open[0], Math.min(d.open[1], d.open[0] + 9)];
  const c = CATS.find(c => c.items.includes(k)); if (c && c.subs) d.sub = (c.subs.find(s => s.items.includes(k)) || {}).id;
  Object.defineProperties(d, { name: { get: () => nm(k) }, desc: { get: () => t('s_d_' + k) }, unlock: { get: () => S && S.stage >= d.tier ? 0 : STARS[0] }, locked: { get: () => !!S && S.stage < d.tier } });
}
// Ausbau-Stufen: je Stufe ein eigenes Datenblatt, das vom Grundgebäude erbt
for (const k in BDEF) { const d = BDEF[k]; if (!d.lvs) continue; let prev = d; d.lvs = [d].concat(d.lvs.map((o, i) => { const e = Object.create(prev); Object.assign(e, o, { lv: i + 2, upCost: o.cost }); delete e.cost; e.cost = d.cost; e.house = e.cap || 0; prev = e; return e; })); d.lv = 1; }
// Drehen: ein gedrehtes Gebäude (b.r = 1) ist gespiegelt – Breite und Tiefe tauschen, der Eingang wandert von der unteren an die rechte Seite (oder umgekehrt)
const MIRC = new Map(), mirD = d => { let m = MIRC.get(d); if (!m) { m = Object.create(d); m.w = d.h; m.h = d.w; MIRC.set(d, m); } return m; };
let rotG = 0;   // Richtung des Bau-Schattens (Q/E bzw. Dreh-Knopf)   // DREH: jetzt Modell-Richtung 0–3 (Eingang wandert über alle 4 Seiten); Grundriss getauscht bei ungerader Richtung
const PD = tp => { const d = BDEF[tp]; return d && (rotG & 1) && !d.paint ? mirD(d) : d; };   // DREH
const DB = b => { let d = BDEF[b.t]; if (d && d.lvs && b.lv > 1) d = d.lvs[Math.min(b.lv, d.lvs.length) - 1]; if (d && b.skin === 'stall' && b.t === 'hof') d = skinD(d, b); return d && b.r ? mirD(d) : d; };
// 32-HOF: umgebauter Kuhstall (b.skin = 'stall') – Ausstrahlung des Stalls bleibt, Stellen des Stalls bis zum nächsten Ausbau (b.skinLv)
const SKIN = new Map(), skinD = (d, b) => { const lv = Math.min(4, b.lv || 1), j = b.skinLv === (b.lv || 1), k = lv + (j ? 'j' : ''); let e = SKIN.get(k); if (e && e.__p === d) return e;
  const sd = BDEF.dairyfarm && (BDEF.dairyfarm.lvs ? BDEF.dairyfarm.lvs[lv - 1] : BDEF.dairyfarm); e = Object.create(d); e.__p = d; if (sd) { e.au = sd.au; e.lg = sd.lg; e.fx = sd.fx; if (j) e.jobs = sd.jobs; } SKIN.set(k, e); return e; };
const artT = b => b.skin === 'stall' && b.t === 'hof' ? 'dairyfarm' : b.t;   // 32-HOF: Bild und Tür des alten Kuhstalls
const bn = b => b && b.eigName ? String(b.eigName) /* 32-NAME: eigener Name des Spielers */ : (b && b.skin === 'stall' && b.t === 'hof' ? t('s_32h_mh' + Math.min(4, b.lv || 1)) /* 32-HOF: umgebauter Kuhstall heißt Milchhof */ : b && b.lv > 1 && BDEF[b.t] && BDEF[b.t].lvs ? t('s_b_' + b.t + '_' + Math.min(b.lv, BDEF[b.t].lvs.length)) : nm(b.t)) + (b && b.schild ? ' · ' + b.schild : '');   // FAM: Familienbetrieb „Hale & Daughter“
const bnm = bn;
const nextLv = b => { const d = BDEF[b.t]; return d.lvs && (b.lv || 1) < d.lvs.length ? d.lvs[b.lv || 1] : null; };
const LVART = { studentenheim: 'dorm', seniorenheim: 'senior', wohnwagen: 'wagen', huette: 'haus', siedlung: 'apt', polizei: 'pol', arzt: 'med', baeckerei: 'bak', spielplatz: 'play', kindergarten: 'kiga', schule: 'school', feuerwehr: 'fire', saegewerk: 'saw', schreinerei: 'join', moebelhaus: 'furn', steinbruch: 'quarry', baufirma: 'build', autohaendler: 'dealer', werkstatt: 'garage', taxi: 'taxi', eisdiele: 'ice', kino: 'cine', disco: 'disco', bowling: 'bowl', rollschuh: 'rink', spielhalle: 'arc', videothek: 'vid', muehle: 'mill', molkerei: 'dairy', metzgerei: 'butch', spedition: 'cargo', supermarkt: 'mart' };
// Neue Stufen-Grafiken (world-art: <id>2…4, Grundbild = Stufe 1; Bank: savings1…4)
const LVA = { bungalow: 'bungalow', reihenhaus: 'rowhouse', hof: 'farm', huehner: 'henhouse', landmaschinen: 'farmshop', kiosk: 'kiosk', gemischt: 'general', grossmarkt: 'wholesale', imbiss: 'snack', cafe: 'cafe', wirtshaus: 'inn', baumarkt: 'diy', waschsalon: 'laundry', tankstelle: 'gas', minigolf: 'minigolf', rathaus: 'townhall', park: 'park', friedhof: 'cemetery', bushalt: 'busstop', sparkasse: 'savings' };
for (const k of W1IDS) LVA[k] = k;
LVA.bauhof = 'bauhof'; LVA.handwerk = 'handwerk'; LVA.talbaum = 'talbaum'; LVA.girlande = 'girlande';   // NA26: js/art-nachbar.js   // REPARATUR R2: Grafik bauhof1…4 / handwerk1…4 (Welt/Grafik-Agent)   // WELLE 1: Stufe 1 = <id>, dann <id>2…4 (js/art-neu.js)
if (window.GEB32) for (const k of GEB32.IDS) LVA[k] = k;   /* 32-NEU: Stufe 1 = <id>, dann <id>2…4 (js/art-neu32.js) */
if (window.GROSS32) for (const k of GROSS32.IDS) LVA[k] = k;   /* 32-GROSS: Stufe 1 = <id>, dann <id>2…4 (js/art-gross32.js) */
const artOf = (tp, lv) => { lv = lv || 1; if (LVART[tp]) return LVART[tp] + lv; const A = window.ART2, k = LVA[tp]; if (k && A && A.has(k + lv)) return k + lv; return window.ARTID ? ARTID(tp) : tp; };
for (const c of CATS) { Object.defineProperty(c, 'name', { get: () => t('s_cat_' + c.id) }); if (c.subs) for (const s of c.subs) Object.defineProperty(s, 'name', { get: () => t('s_sub_' + s.id) }); }
const BORDER = [].concat(...CATS.map(c => c.items));
// ---------- Ausstrahlungen (Abschnitt 17): 6 Arten statt Zahlen-Kreise. Jedes Gebäude hat mind. 1 gute + 1 schlechte. ----------
// Eintrag: [Art, Wert für Durchschnittsbewohner (+ gut / − schlecht), Reichweite in Feldern ab Gebäudekante, Grund-Schlüssel (optional)]
const AUS = {
  laerm: { hex: '#e0662e', rgb: [2.2, 0.85, 0.3], px: ['..#....', '..##...', '..#.#..', '..#....', '###....', '###....', '.#.....'] },
  gruen: { hex: '#3f9a35', rgb: [0.45, 1.9, 0.45], px: ['..###..', '.#####.', '#######', '.#####.', '...#...', '...#...', '..###..'] },
  geruch: { hex: '#9a7a1c', rgb: [1.7, 1.35, 0.3], px: ['.#..#..', '#..#...', '.#..#..', '..#..#.', '.#..#..', '#..#...', '.#..#..'] },
  verkehr: { hex: '#5a6f86', rgb: [0.9, 1.15, 1.7], px: ['.......', '..###..', '.#...#.', '#######', '#######', '.#...#.', '.......'] },
  sicher: { hex: '#2f63c9', rgb: [0.4, 0.8, 2.3], px: ['#######', '#.###.#', '#.###.#', '#######', '.#####.', '..###..', '...#...'] },
  leben: { hex: '#d0408a', rgb: [2.2, 0.55, 1.5], px: ['...#...', '..###..', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'] },
  licht: { hex: '#c9a21a', rgb: [2.2, 1.9, 0.6], px: ['#..#..#', '.#.#.#.', '..###..', '###.###', '..###..', '.#.#.#.', '#..#..#'] },   // helles Licht nachts (stört beim Schlafen)
};
const AUK = Object.keys(AUS);
const AURA = {
  wohnwagen: [['leben', 1, 1], ['laerm', -1, 1, 'aggregat']], huette: [['gruen', 1, 1, 'garten'], ['verkehr', -1, 1, 'auto']], siedlung: [['leben', 1, 2], ['laerm', -1, 2, 'viele']],
  bungalow: [['gruen', 1, 3, 'garten'], ['verkehr', -1, 1, 'auto']], reihenhaus: [['leben', 1, 2], ['verkehr', -1, 1, 'auto']],
  studentenheim: [['leben', 2, 3, 'jung'], ['laerm', -2, 3, 'party']], seniorenheim: [['sicher', 1, 3, 'nachbarn'], ['verkehr', -1, 2, 'besuch']],
  hof: [['geruch', -4, 3, 'stall'], ['gruen', 1, 3, 'land'], ['leben', 1, 4, 'hofladen']], feld: [['gruen', 1, 1, 'land'], ['geruch', -1, 1, 'duenger']], huehner: [['geruch', -2, 3, 'stall'], ['leben', 1, 2, 'eier']],
  landmaschinen: [['laerm', -2, 3, 'motor'], ['verkehr', -1, 3], ['leben', 1, 2, 'arbeit']],
  kiosk: [['leben', 1, 3, 'laden'], ['laerm', -1, 1, 'treff']], gemischt: [['leben', 2, 4, 'laden'], ['verkehr', -1, 2, 'liefer']],
  muehle: [['gruen', 1, 3, 'muehle'], ['laerm', -1, 2, 'motor']], molkerei: [['leben', 1, 3, 'frisch'], ['geruch', -1, 2]], metzgerei: [['leben', 1, 3, 'frisch'], ['geruch', -1, 2]],
  spedition: [['leben', 1, 4, 'liefer2'], ['verkehr', -3, 3, 'lkw']], supermarkt: [['leben', 3, 5, 'laden'], ['verkehr', -1, 3, 'parkplatz']], baumarkt: [['leben', 1, 3, 'laden'], ['verkehr', -1, 2, 'parkplatz']],
  baeckerei: [['leben', 3, 4, 'semmeln'], ['laerm', -1, 1, 'frueh']], videothek: [['leben', 1, 3, 'abend'], ['laerm', -1, 1, 'treff']], grossmarkt: [['leben', 1, 4, 'laden'], ['verkehr', -3, 4, 'lkw']],
  imbiss: [['leben', 1, 3, 'essen'], ['geruch', -1, 2, 'fett']], cafe: [['leben', 2, 3, 'essen'], ['laerm', -1, 1, 'treff']], wirtshaus: [['leben', 1, 3, 'abend'], ['laerm', -2, 3, 'nacht']],
  schreinerei: [['leben', 1, 2, 'arbeit'], ['laerm', -1, 3, 'saege']], moebelhaus: [['leben', 1, 3, 'laden'], ['verkehr', -1, 2, 'liefer']], steinbruch: [['leben', 1, 2, 'arbeit'], ['laerm', -3, 4, 'spreng']],
  baufirma: [['leben', 1, 2, 'arbeit'], ['laerm', -2, 3, 'motor']], autohaendler: [['leben', 1, 3, 'autos'], ['verkehr', -1, 3]], werkstatt: [['leben', 1, 2, 'autos'], ['laerm', -1, 2, 'motor']],
  taxi: [['sicher', 1, 3, 'heim'], ['verkehr', -1, 2]], eisdiele: [['leben', 2, 3, 'essen'], ['laerm', -1, 1, 'treff']], kino: [['leben', 2, 3, 'abend'], ['verkehr', -1, 2, 'parkplatz']],
  disco: [['leben', 3, 4, 'nacht'], ['laerm', -4, 4, 'nacht']], bowling: [['leben', 1, 3, 'abend'], ['laerm', -1, 3]], rollschuh: [['leben', 1, 3, 'abend'], ['laerm', -1, 3, 'musik']],
  spielhalle: [['leben', 1, 3, 'abend'], ['laerm', -2, 3, 'musik']], minigolf: [['gruen', 2, 4], ['laerm', -1, 1, 'treff']],
  tankstelle: [['sicher', 1, 3, 'licht'], ['verkehr', -2, 3], ['geruch', -1, 2, 'benzin']], waschsalon: [['leben', 1, 2, 'treff2'], ['laerm', -1, 1, 'maschinen']],
  rathaus: [['leben', 2, 5, 'mitte'], ['sicher', 1, 5], ['verkehr', -1, 1]], park: [['gruen', 4, 5], ['sicher', -1, 2, 'nachts']], friedhof: [['gruen', 1, 3], ['leben', -1, 3, 'trist']],
  sparkasse: [['leben', 1, 3, 'laden'], ['sicher', 1, 2]],
  polizei: [['sicher', 3, 4], ['verkehr', -1, 2, 'sirene']], arzt: [['sicher', 2, 4, 'hilfe'], ['verkehr', -1, 1]], spielplatz: [['gruen', 2, 4, 'spiel'], ['laerm', -1, 2, 'kinder']],
  kindergarten: [['leben', 2, 3, 'kinder2'], ['verkehr', -1, 2, 'morgens']], schule: [['leben', 2, 3, 'kinder2'], ['verkehr', -1, 3, 'morgens']], feuerwehr: [['sicher', 2, 4], ['laerm', -1, 2, 'sirene']],
  bushalt: [['verkehr', -1, 1, 'bus'], ['leben', 1, 2, 'bus2']], saegewerk: [['leben', 1, 2, 'arbeit'], ['laerm', -5, 5, 'saege']],
  bank: [['leben', 1, 2, 'bank'], ['laerm', -1, 1, 'treff']], flowers: [['gruen', 1, 2], ['geruch', -1, 1, 'pollen']], lamp: [['sicher', 1, 2, 'licht'], ['licht', -1, 1, 'licht2']],
  brunnen: [['gruen', 2, 3], ['laerm', -1, 1, 'plaetschern']], baum: [['gruen', 1, 2]], pine: [['gruen', 1, 2]],   // POLISH: Natur wirkt nur als Grün
  bush: [['gruen', 1, 2]], rock: [['gruen', 1, 2, 'natur']],
};
Object.assign(AURA, {   // WELLE 1
  phonebox: [['sicher', 1, 2, 'notruf'], ['licht', -1, 1, 'licht2']], farmstand: [['leben', 1, 3, 'hofladen'], ['verkehr', -1, 1, 'parkplatz']], orchard: [['gruen', 2, 3, 'obst'], ['geruch', -1, 1, 'duenger']],
  fireshed: [['sicher', 2, 3], ['laerm', -1, 2, 'sirene']], salon: [['leben', 1, 3, 'treff2'], ['geruch', -1, 1, 'haarspray']], square: [['leben', 3, 5, 'mitte'], ['laerm', -1, 2, 'treff']],
  dairyfarm: [['geruch', -3, 3, 'stall'], ['gruen', 1, 3, 'land']], postoffice: [['leben', 2, 4, 'post'], ['verkehr', -1, 2, 'liefer']], florist: [['gruen', 1, 2, 'blumen'], ['geruch', -1, 1, 'pollen']],
  pharmacy: [['sicher', 1, 3, 'hilfe'], ['verkehr', -1, 1]], pizzeria: [['leben', 2, 3, 'essen'], ['geruch', -1, 2, 'fett']], records: [['leben', 1, 3, 'abend'], ['laerm', -1, 2, 'musik']],
  grange: [['leben', 2, 4, 'treff2'], ['laerm', -1, 2, 'musik']], motel: [['leben', 1, 3, 'gaeste'], ['licht', -1, 2, 'neon']], sportsground: [['leben', 2, 4, 'sport'], ['laerm', -2, 3, 'jubel']],
  carwash: [['leben', 1, 2, 'autos'], ['laerm', -1, 2, 'maschinen'], ['verkehr', -1, 2]], apartments: [['leben', 1, 2], ['laerm', -1, 2, 'viele']], library: [['leben', 1, 3, 'lesen'], ['verkehr', -1, 1]],
  chapel: [['gruen', 1, 2, 'stille'], ['laerm', -1, 3, 'glocken']], vet: [['sicher', 1, 2, 'hilfe'], ['laerm', -1, 1, 'bellen']], diner: [['leben', 2, 4, 'abend'], ['licht', -1, 2, 'neon']],
  comics: [['leben', 1, 3, 'treff2'], ['laerm', -1, 1, 'treff']], computers: [['leben', 1, 3, 'laden'], ['licht', -1, 1, 'bildschirm']], photo: [['leben', 1, 3, 'laden'], ['geruch', -1, 1, 'chemie']],
  bmx: [['leben', 1, 3, 'jung'], ['laerm', -1, 2, 'kinder']], skatepark: [['leben', 2, 3, 'jung'], ['laerm', -2, 3, 'rollen']], hangout: [['leben', 2, 3, 'jung'], ['laerm', -2, 3, 'musik']],
  villa: [['gruen', 2, 3, 'garten'], ['verkehr', -1, 1, 'auto']], lido: [['leben', 3, 4, 'sommer'], ['laerm', -2, 3, 'kinder']],
});
// Bewohner-Gruppen: wie stark sie jede Art spüren (0 = egal, negativ = dreht sich um, z. B. Pendler mögen gute Anbindung)
const GRP = ['familie', 'paar', 'single', 'jugend', 'rentner', 'pendler'];
const GW = { alle: { laerm: 1, gruen: 1, geruch: 1, verkehr: 1, sicher: 1, leben: 1, licht: 1 },
  familie: { laerm: 1.5, gruen: 1.2, geruch: 1, verkehr: 1.3, sicher: 1.5, leben: 0.8, licht: 0.8 }, paar: { laerm: 1, gruen: 1, geruch: 1, verkehr: 1, sicher: 1, leben: 1.1, licht: 1 },
  single: { laerm: 0.7, gruen: 0.8, geruch: 1, verkehr: 0.7, sicher: 0.8, leben: 1.4, licht: 0.6 }, jugend: { laerm: 0, gruen: 0.5, geruch: 0.8, verkehr: 0.4, sicher: 0.5, leben: 1.8, licht: 0 },
  rentner: { laerm: 1.8, gruen: 1.6, geruch: 1, verkehr: 1.2, sicher: 1.5, leben: 0.4, licht: 1.6 }, pendler: { laerm: 1, gruen: 0.9, geruch: 1, verkehr: -0.6, sicher: 1, leben: 1, licht: 1 } };
AURA.talbaum = [['gruen', 1, 2]]; AURA.girlande = [['leben', 1, 2], ['licht', -1, 1, 'licht2']];   // NA26
if (window.REPARATUR_KATALOG) for (const k in REPARATUR_KATALOG.AURA_NEU) if (!AURA[k]) AURA[k] = REPARATUR_KATALOG.AURA_NEU[k];   // REPARATUR R3
if (window.GEB32) for (const k in GEB32.AURA) if (!AURA[k]) AURA[k] = GEB32.AURA[k];   /* 32-NEU */
if (window.GROSS32) for (const k in GROSS32.AURA) if (!AURA[k]) AURA[k] = GROSS32.AURA[k];   /* 32-GROSS */
for (const k in AURA) if (BDEF[k]) { const a = AURA[k]; BDEF[k].au = a; BDEF[k].lg = [Math.round(a.reduce((s, e) => s + e[1], 0)), Math.max(...a.map(e => e[2]))]; }
{ const FD = window.FLAECHE && FLAECHE.FLDEF; for (const k in BDEF) { const d = BDEF[k]; if (!d.fl && !d.flAb || d.au) continue; const a = d.flAb ? [] : FD && FD[d.fl] ? FD[d.fl].wirk.au.map(x => x.slice()) : [];   // FLAECHE: Ausstrahlung der Flächen-Werkzeuge = Eichgröße aus FLDEF
  d.au = a; d.lg = a.length ? [Math.round(a.reduce((s2, e) => s2 + e[1], 0)), Math.max(...a.map(e => e[2]))] : [0, 0]; } }
for (const k in BDEF) { const d = BDEF[k]; if (!d.paint && !d.au) console.warn('Ausstrahlung fehlt: ' + k); }

// ---------- Zustand ----------
let S, terrain, objs, occ, occVer = 0;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const R = Math.random, pick = a => a[(R() * a.length) | 0];
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const KRA = () => !!(window.KREATIV && KREATIV.an);   /* 34-KREATIV: läuft gerade der Kreativmodus (js/kreativ.js)? sonst überall wirkungslos */
const GRA = () => KRA() && !KREATIV.geld;   /* 66-GELD: alles gratis? (Kreativmodus und Welten „frei bauen“; in Welten „mit Geld“ gelten die normalen Preise) */
const ZWEIT = () => !!(window.ZUSAMMEN && ZUSAMMEN.zuzweit);   /* 67-TEMPO: baut gerade jemand mit? Dann hält kein Fenster das Spiel an */
const V = () => window.VIEW || null;
const nm = id => t('s_b_' + id);
const P = () => window.PEOPLE;

const DIFF_G = { leicht: 25000, normal: 15000, schwer: 8000 };   /* 31-WUNSCH2: Startkapital je Schwierigkeit */
const diffWahl = d => DIFF_G[d] ? d : (() => { try { const v = localStorage.getItem('fogwick_diff'); return DIFF_G[v] ? v : 'normal'; } catch (e) { return 'normal'; } })();
function newState(diff) { diff = diffWahl(diff);
  return { v: SAVE_V, diff, gold: DIFF_G[diff], /* 29-START: Marcel (vorher 10000) */ start5k: 1, ansehen: 10, herz: 40, stage: 0, rights: 0, day: 0, time: 0.27, tick: 0, speed: 1, ring: 0, b: [], people: [], queue: [], rumors: [], wishes: [], letters: [],
    tax: { grund: 10, gewerbe: 15 }, ledger: { today: {}, yesterday: {}, month: {}, hist: [] }, story: { i: 0, done: {}, intro: {} }, stat: {}, tiere: { v: 1, gift: 0 } /* 32-HOF */, flags: { firma26: 1 /* FIRMA26 */, foerderKiste: 2, bankMig: 1, earnFix: 1, wohl2: 1, wegeFrei: 1, wegStrikt: 1, wegAb: 0 }   /* WEG2 */, cut: {}, goals: {}, nextId: 1,
    fame: 10, stars: 0, m: [], cam: null, ter: null, rainT: 0, wet: 0, nextRain: 500, snowT: 0, snow: 0, thaw: 0 /* 28-WINTER */, krise: -9, fest: null, festN: 0, wilmaDay: -1, fresh: 1 };
}

// ---------- Kalender ----------
const MON0 = 2; // Start im März 1985, Montag
function calendar() {
  const d = S.day, mi = Math.floor(d / MONTH_DAYS) + MON0, month = mi % 12, hh = S.time * 24, h = Math.floor(hh), m = Math.floor((hh - h) * 6) * 10;
  const season = month >= 2 && month <= 4 ? 0 : month >= 5 && month <= 7 ? 1 : month >= 8 && month <= 10 ? 2 : 3;
  const c = { day: d, wd: d % 7, dom: d % MONTH_DAYS + 1, month, year: 1985 + Math.floor(mi / 12), season, hour: h, minute: m, monthDays: MONTH_DAYS, monthIndex: Math.floor(d / MONTH_DAYS) };
  c.wdName = t('s_wd' + c.wd); c.monthName = t('s_mon' + month); c.seasonName = t('s_sea' + season); c.clock = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  const fv = { w: c.wdName, d: c.dom, m: c.monthName, m3: String(c.monthName).slice(0, 3), y: c.year, y2: String(c.year).slice(2) };
  c.date = t('s_dLong', fv); c.text = c.date + ' · ' + c.clock; c.short = t('s_dShort', fv); c.narrow = t('s_dNarrow', fv);
  return c;
}
const season = d => { /* 34-KREATIV */ if (d == null && KRA() && KREATIV.jz() != null) return KREATIV.jz(); const month = (Math.floor((d == null ? S.day : d) /* 33-KRAFT */ / MONTH_DAYS) + MON0) % 12; return month >= 2 && month <= 4 ? 0 : month >= 5 && month <= 7 ? 1 : month >= 8 && month <= 10 ? 2 : 3; };   // TEMPO: = calendar().season ohne Texte (läuft je Figur und Bild)

// ---------- Karte ----------
function inRing(x, y, r) { const q = RINGS[r]; return x >= q.x && y >= q.y && x < q.x + q.w && y < q.y + q.h; }
const unlocked = (x, y) => inRing(x, y, S.ring) || (window.GEBIET ? GEBIET.owned(x, y) : false);   // GEBIET: gekaufte Gebiete
const ter = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH ? 0 : terrain[y * MW + x];
const isRoad = (x, y) => { const k = ter(x, y); return istStr(k) || istFw(k); };   // WEG
// Start-Dorf: Hauptstraße, Feldwege, alte Häuser
// Neuer Start (20.12.): fast leer – verfallenes Rathaus, Bushaltestelle, Rosies Hütte, die Ruine der alten Bäckerei. Alles andere baut der Spieler.
const START_B = [['rathaus', 20, 12], ['bushalt', 23, 20], ['huette', 14, 13], ['baeckerei', 17, 13]];   // Rathaus, Rosies Hütte und Bäckerei stehen direkt an der Asphaltstraße (y 15)
// Lichtungen des alten Dorfes bleiben frei von Bäumen (gute Bauplätze; alte Spielstände bleiben gültig)
const CLEAR_B = [['rathaus', 20, 12], ['baeckerei', 17, 13], ['gemischt', 24, 13], ['saegewerk', 12, 8], ['hof', 27, 8], ['bushalt', 23, 20],
  ['huette', 14, 13], ['huette', 15, 13], ['huette', 27, 13], ['huette', 29, 13], ['huette', 14, 17], ['huette', 16, 17], ['huette', 18, 17], ['wohnwagen', 20, 17], ['wohnwagen', 24, 17], ['wohnwagen', 26, 17],
  ['feld', 30, 8], ['feld', 31, 8], ['feld', 30, 9], ['feld', 31, 9]];
function startTer(x, y) {
  if ((x >= 44 || y >= 30) && window.GEBIET) { const g = GEBIET.ter(x, y); if (g != null) return g; }   // GEBIET: Straßen/See/Bach der neuen Gebiete
  if ((y === 15 && x >= 13) || (x === 22 && y >= 15)) return (x === 22 && y === 15) || (y === 15 && (x === 21 || x === 25)) ? TER.CROSS : TER.STREET;
  if (y === 18 && x >= 14 && x <= 32 && x !== 22) return TER.DIRT;
  if (x === 32 && y === 19) return TER.DIRT;   // Schotter nur noch unten als Hauszufahrten
  if ((y >= 18 && y < 21 && x >= 34 && x < 37) || (x === 33 && y === 19) || (x === 35 && y === 17)) return TER.WATER;
  return 0;
}
let terVer = 0;   // WEG: zählt jede Gelände-Änderung (Kreuzungen, Auto-Wege)
function genMap() {
  const r = rng(1234); terVer++;
  terrain = new Uint8Array(MW * MH); objs = [];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) terrain[y * MW + x] = startTer(x, y);
  const res = new Uint8Array(MW * MH);
  for (const [k, bx, by] of CLEAR_B) { const d = BDEF[k]; for (let j = -1; j <= d.h + 1; j++) for (let i = -1; i <= d.w; i++) { const X = bx + i, Y = by + j; if (X >= 0 && Y >= 0 && X < MW && Y < MH) res[Y * MW + X] = 1; } }
  let n = 0;
  for (let y = 0; y < 30; y++) for (let x = 0; x < 44; x++) {   // GEBIET: altes Tal wie bisher (gleicher Zufall → gleiche Bäume, gefällte Bäume bleiben gefällt)
    const rr = r(), k = r(); n++;
    if (terrain[y * MW + x] || res[y * MW + x]) continue;
    let near = false; for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (startTer(x + dx, y + dy)) near = true;
    if (near) continue;
    const p = !inRing(x, y, 2) ? 0.85 : !inRing(x, y, 1) ? 0.3 : !inRing(x, y, 0) ? 0.12 : (x <= 12 || x >= 31 || y <= 8 || y >= 20) ? 0.16 : 0.035;
    if (rr < p && !S.cut[n]) { const kind = k < 0.6 ? 'pine' : k < 0.7 ? 'dead' : k < 0.82 ? 'rock' : 'bush'; objs.push({ kind, x, y, v: (k * 97 | 0) & 3, block: true, n }); }
  }
  if (window.GEBIET) GEBIET.gen(objs, startTer, S.cut);   // GEBIET: Natur der neuen Gebiete
  if (S.ter && S.ter.length === MW * MH) for (let i = 0; i < MW * MH; i++) terrain[i] = S.ter.charCodeAt(i) - 48;
  else if (S.ter && S.ter.length === 80 * 56) { for (let y = 0; y < MH; y++) for (let x = 0; x < 80; x++) { const v = S.ter.charCodeAt(y * 80 + x) - 48; if (x < 79 || v) terrain[y * MW + x] = v; } }   // K3KARTE K3-P2: Stand der Karte 80×56 – alles bleibt, Ostband (ab Spalte 79/80) kommt aus startTer dazu
  else if (S.ter && (S.ter.length === 44 * 30 || S.ter.length === 64 * 44)) { const ow = S.ter.length === 1320 ? 44 : 64, oh = ow === 44 ? 30 : 44; for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) { const v = S.ter.charCodeAt(y * ow + x) - 48; if (x < 44 && y < 30 || v) terrain[y * MW + x] = v; } }   // GEBIET: alter Spielstand (44×30 oder 64×44); neue Straßen der größeren Karte bleiben. (44×30)
}
function saveTer() { let s = ''; for (let i = 0; i < MW * MH; i++) s += String.fromCharCode(48 + terrain[i]); S.ter = s; }
function buildOcc() {
  occ = new Int32Array(MW * MH); occVer++; fxVer = -1; pathCache.clear(); seeC = null;
  for (const o of objs) if (o.block) occ[o.y * MW + o.x] = -1;
  for (const b of S.b) { if (b.moving) continue; const d = DB(b); for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) occ[(b.y + j) * MW + b.x + i] = b.id; }   // b.moving: wird gerade verschoben
}
const walkT = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && terrain[y * MW + x] !== TER.WATER && occ[y * MW + x] === 0;
const canWalk = (x, y) => walkT(x, y) && (unlocked(x, y) || isRoad(x, y));

// A*-Wegsuche: Leute bevorzugen Straßen und Wege deutlich (Straßenbau ändert die Abläufe)
// TEMPO: gleiche Suche (gleicher Heap, gleiche Reihenfolge bei Gleichstand), aber ohne neue Felder je Aufruf (Stempel statt fill, Heap in Typ-Feldern)
const FP = { N: 0, gen: 0 };
function findPath(sx, sy, tx, ty) {
  if (sx === tx && sy === ty) return [[sx, sy]];
  const N = MW * MH; if (FP.N !== N) { FP.N = N; FP.g = new Float32Array(N); FP.from = new Int32Array(N); FP.st = new Int32Array(N); FP.cl = new Int32Array(N); FP.hf = new Float64Array(N * 4 + 8); FP.hn = new Int32Array(N * 4 + 8); FP.gen = 0; }
  if (++FP.gen > 2e9) { FP.gen = 1; FP.st.fill(0); FP.cl.fill(0); }
  const gen = FP.gen, g = FP.g, from = FP.from, st = FP.st, cl = FP.cl; let hf = FP.hf, hn = FP.hn, hl = 0;
  const G = k => st[k] === gen ? g[k] : 1e9, setG = (k, v, f0) => { if (st[k] !== gen) { st[k] = gen; from[k] = -1; } g[k] = v; from[k] = f0; };
  const push = (n, f) => { if (hl >= hf.length) { const a = new Float64Array(hf.length * 2), b = new Int32Array(hf.length * 2); a.set(hf); b.set(hn); FP.hf = hf = a; FP.hn = hn = b; } let i = hl++; hf[i] = f; hn[i] = n; while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= hf[i]) break; const tf = hf[p], tn = hn[p]; hf[p] = hf[i]; hn[p] = hn[i]; hf[i] = tf; hn[i] = tn; i = p; } };
  const pop = () => { const top = hn[0]; hl--; if (hl) { hf[0] = hf[hl]; hn[0] = hn[hl]; let i = 0; for (; ;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < hl && hf[l] < hf[m]) m = l; if (r < hl && hf[r] < hf[m]) m = r; if (m === i) break; const tf = hf[m], tn = hn[m]; hf[m] = hf[i]; hn[m] = hn[i]; hf[i] = tf; hn[i] = tn; i = m; } } return top; };
  const s = sy * MW + sx, goal = ty * MW + tx; setG(s, 0, -1); push(s, 0); const RW = window.REPARATUR ? REPARATUR.weg : null, WK = window.WEGE32 ? WEGE32.fussK() : null; /* 32-WEG */   // REPARATUR R9
  while (hl) {
    const n = pop(); if (cl[n] === gen) continue; cl[n] = gen; if (n === goal) break;
    const x = n % MW, y = (n / MW) | 0, gn = G(n);
    for (let q = 0; q < 4; q++) {
      const nx = x + (q === 0 ? 1 : q === 1 ? -1 : 0), ny = y + (q === 2 ? 1 : q === 3 ? -1 : 0), k = ny * MW + nx;
      if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue; if (k !== goal && !canWalk(nx, ny)) continue;
      const tt = terrain[k], c = (istStr(tt) ? 0.5 : istFw(tt) ? 0.8 : 1.7)   /* WEG: Feldweg 0,8 */ * (RW ? RW[k] : 1) * (WK ? WK[k] : 1);   // REPARATUR R10: Ast/Rohr/Loch = Umweg
      const ng = gn + c;
      if (ng < G(k)) { setG(k, ng, n); push(k, ng + (Math.abs(nx - tx) + Math.abs(ny - ty)) * 0.5); }
    }
  }
  if (st[goal] !== gen || from[goal] < 0) return null;
  const out = []; let n = goal; while (n !== s) { out.push([n % MW, (n / MW) | 0]); n = from[n]; }
  out.push([sx, sy]); return out.reverse();
}
// Kachel-Weg → Weltpunkte; auf Straßen rechts am Gehsteig (Gegenverkehr geht auf der anderen Seite)
const pathCache = new Map();
function pathFor(sx, sy, tx, ty) {
  const key = sx + ',' + sy + ',' + tx + ',' + ty; let tl = pathCache.get(key);
  if (tl === undefined) { tl = findPath(sx, sy, tx, ty); if (pathCache.size > 600) pathCache.clear(); pathCache.set(key, tl); }
  if (!tl) return null;
  const out = [];
  for (let i = 1; i < tl.length; i++) {
    const [x, y] = tl[i], a = tl[i - 1], b = tl[i + 1] || null, k = terrain[y * MW + x];
    const d1 = [x - a[0], y - a[1]], d2 = b ? [b[0] - x, b[1] - y] : d1;
    const nx = clamp(-d1[1] - d2[1], -1, 1), ny = clamp(d1[0] + d2[0], -1, 1);
    const off = istStr(k) ? SIDE : istFw(k) ? 2.5 : 0;   // WEG
    out.push([x * T + 8 + nx * off, y * T + 11 + ny * off]);
  }
  if (!out.length) out.push([tx * T + 8, ty * T + 11]);
  return out;
}
let SIDE = 6.5;   // Gehsteig-Mitte (Gehsteig ist 3 Einheiten breit)

// ---------- Gebäude ----------
// TEMPO: Indizes statt Suche über alle Gebäude/Personen. bIdx (id → Gebäude) baut sich neu, sobald S.b ausgetauscht wird oder die Länge sich ändert;
// resM/jobM (Bewohner je Haus, Personal je Betrieb, in S.people-Reihenfolge) zusätzlich bei pDirty() (jede Änderung von p.home/p.job/p.unit). Ergebnisse nur lesen!
const bIdx = new Map(); let bIdxA = null, bIdxN = -1;
const bOf = id => { const a = S.b; if (bIdxA !== a || bIdxN !== a.length) { bIdx.clear(); for (const b of a) if (!bIdx.has(b.id)) bIdx.set(b.id, b); bIdxA = a; bIdxN = a.length; } return bIdx.get(id); };
const resM = new Map(), jobM = new Map(), hhM = new Map(), NOP = Object.freeze([]); let pxA = null, pxN = -1, pxV = -1, pVer = 0;
const pDirty = () => { pVer++; };
function pIx() { const a = S.people; if (pxA === a && pxN === a.length && pxV === pVer) return; resM.clear(); jobM.clear(); hhM.clear(); for (const p of a) { if (p.hh) { const r = hhM.get(p.hh); if (r) r.push(p); else hhM.set(p.hh, [p]); } if (p.home) { const r = resM.get(p.home); if (r) r.push(p); else resM.set(p.home, [p]); } if (p.job) { const r = jobM.get(p.job); if (r) r.push(p); else jobM.set(p.job, [p]); } } pxA = a; pxN = a.length; pxV = pVer; }
const resOf = id => { if (!id) return S.people.filter(p => p.home === id); pIx(); return resM.get(id) || NOP; };   // TEMPO: = S.people.filter(p => p.home === id), nur lesen
const jobOf = id => { if (!id) return S.people.filter(p => p.job === id); pIx(); return jobM.get(id) || NOP; };
const hhOf = id => { if (!id) return NOP; pIx(); return hhM.get(id) || NOP; };   // TEMPO: = S.people.filter(o => o.hh && o.hh === id)
// TEMPO: Stapel-Rechnung – während fn nur gelesen wird (z. B. Stimmung aller neu), Quellen für Abdeckung/Fans/Freizeit einmal sammeln
let BAT = null;
function batch(fn) { if (BAT) return fn(); BAT = { cov: {}, fan: null, fun: null, food: undefined, un: new Map() }; try { return fn(); } finally { BAT = null; } }   // TEMPO: = S.people.filter(p => p.job === id), nur lesen
const unitOf = (id, u) => { const r = resOf(id), o = []; for (const p of r) if ((p.unit || 0) === u) o.push(p); return o; };
const doorRel = {};
function doorOf(b) { // Türfeld: aus der Grafik (ART2 … door), sonst unten in der Mitte
  const tA = artT(b), dk = tA + ':' + (LVART[tA] || LVA[tA] ? b.lv || 1 : 1); let r = doorRel[dk]; const d = DB({ t: b.t, lv: b.lv });   /* DREH */ /* 32-HOF: tA */
  if (!r) { r = [d.w >> 1, d.h]; try { const k = artOf(tA, b.lv), sp = k && window.ART2 && ART2.has(k) ? ART2.building(k, 0) : null; if (sp && sp.door && !d.decor && !d.flat) { const dx = sp.door[0], dy = sp.door[1]; r = dx >= d.w ? [d.w, clamp(Math.floor(dy), 0, d.h - 1)] : [clamp(Math.floor(dx), 0, d.w - 1), d.h]; } } catch (e) { } doorRel[dk] = r; }
  const q = rotOf(b);   // DREH: Modell-Richtung 0–3 (b.q, alte Stände über b.r)
  if (!q) return [b.x + r[0], b.y + r[1]];
  return q === 1 ? [b.x + d.h - 1 - r[1], b.y + r[0]] : q === 2 ? [b.x + d.w - 1 - r[0], b.y + d.h - 1 - r[1]] : [b.x + r[1], b.y + d.w - 1 - r[0]];   /* DREH: echte Vierteldrehung wie WART (Tür-Feld liegt außen am Grundriss) */
}
const dayOk = days => { const wd = S.day % 7; return !days || days === 'all' ? true : days === 'mofr' ? wd < 5 : days === 'mosa' ? wd < 6 : days === 'frso' ? wd >= 4 : days === 'frsoS' ? wd >= 4 || season() === 1 : true; };   /* 32-GROSS: Jahrmarkt Fr–So (Stufe 2: im Sommer täglich) */
const isOpenH = (o, days) => { if (!o) return false; const h = S.time * 24; if (!(o[0] === 0 && o[1] === 24) && !P().inWin(h, o[0], o[1])) return false; return dayOk(days); };
const staffOf = b => jobOf(b.id).slice();   // TEMPO
function isOpen(b) { const d = DB(b); if (b.closed || b.ohneWeg || b.betrieb === 'leer') return false;   /* WEG */ if (S.fest && S.fest.ort === 'jahrmarkt' && S.fest.bid === b.id) return true;   /* 33-KRAFT: beim Fest laufen Karussell und Buden mit */ if (d.saison && !saisonOk(d)) return false; if (d.outdoor) return true; if (!d.open) return false; if (d.jobs && !b.staff) return false; return isOpenH(d.open, d.days); }
function footFree(d, x, y) {
  for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= MW || Y >= MH || !unlocked(X, Y) || terrain[Y * MW + X]) return false; if (occ[Y * MW + X] > 0 || flAt(X, Y)) return false; }   // FLAECHE: Flächen nicht überbauen
  return true;
}
const pcache = { k: '', v: false };
const atRoad = (x, y) => isRoad(x, y) || isRoad(x + 1, y) || isRoad(x - 1, y) || isRoad(x, y + 1) || isRoad(x, y - 1);
/* 49-FIRMA: Anschluss gilt an JEDER Seite des Grundstücks. wegFelder = Tür-Feld + 4 Nachbarn (wie immer) + alle Felder direkt am Rand; randWeg = nächstes Straßen-Feld am Rand zur Tür (oder null) */
const randFelder = (x, y, w, h) => { const L = []; for (let i = 0; i < w; i++) L.push([x + i, y - 1], [x + i, y + h]); for (let j = 0; j < h; j++) L.push([x - 1, y + j], [x + w, y + j]); return L; };
function randWeg(x, y, w, h, tuer) { let best = null, bd = 1e9; for (const q of randFelder(x, y, w, h)) { if (!isRoad(q[0], q[1])) continue; const dd = Math.abs(q[0] - tuer[0]) + Math.abs(q[1] - tuer[1]); if (dd < bd) { bd = dd; best = q; } } return best; }
const wegFelder = b => { const d = DB(b), [a, c] = doorOf(b); return [[a, c], [a + 1, c], [a - 1, c], [a, c + 1], [a, c - 1]].concat(randFelder(b.x, b.y, d.w, d.h)); };
const seitWeg = b => { const d = DB(b), t0 = doorOf(b); return atRoad(t0[0], t0[1]) ? null : randWeg(b.x, b.y, d.w, d.h, t0); };   // Straße nur an einer anderen Seite → dieses Feld
const wegAn = b => atRoad(...doorOf(b)) || !!seitWeg(b);
let zuK = '', zuM = null; const zugangAb = (x, y) => { const k = occVer + ':' + terVer + ':' + S.b.length; if (zuK !== k) { zuK = k; zuM = new Map(); for (const b of S.b) { const d = DB(b); if (!needRoad(d)) continue; const q = seitWeg(b); if (q) { const t0 = doorOf(b); zuM.set(t0[1] * MW + t0[0], q); } } } return zuM.get(y * MW + x) || null; };   // verkehr.js: Autos halten an der Straße neben dem Haus
const needRoad = d => !d.decor && !d.flat && !d.land && !d.paintObj;   // der Eingang muss an einer Straße (oder einem Feldweg) liegen
// Modell-Richtung (0–3) zu einem Gebäude oder zum Bau-Schatten
function rotOf(b) { if (!b.id) return BDEF[b.t] && BDEF[b.t].paint ? 0 : rotG & 3; if (b.q != null) return b.q & 3; if (!b.r) return 0; const d = DB({ t: b.t, lv: b.lv }), tA = artT(b); /* 32-HOF */ let r = doorRel[tA + ':' + (LVART[tA] || LVA[tA] ? b.lv || 1 : 1)]; if (!r) { b.q = 0; doorOf(b); delete b.q; r = doorRel[tA + ':' + (LVART[tA] || LVA[tA] ? b.lv || 1 : 1)]; } return r && r[0] >= d.w ? 1 : 3; }   // DREH: b.q = Richtung 0–3; alte Stände (nur b.r = 0/1) wie bisher
let ohneWegOk = 0;   // WEG: 1 = Anschluss darf fehlen („wartet auf Weg“) – nur innerhalb von canPlaceWeg/placeMitWeg gesetzt
function canPlace(tp, x, y) {
  const d = PD(tp); if (!d || d.paint) return false;
  if (window.ORTSSCHILD && ORTSSCHILD.belegt && ORTSSCHILD.belegt(x, y, d.w || 1, d.h || 1)) return false;   // ORTSSCHILD: Tafel am Ortseingang ist nicht bebaubar
  if (d.fl || d.flAb) return d.flAb ? !!flAt(x, y) : d.paintObj ? flFrei(x, y) && !flAt(x, y) : flCanStart(d.fl, x, y);   // FLAECHE: Malen je Feld bzw. Start-Stück 2×2
  const key = tp + ',' + x + ',' + y + ',' + occVer + ',' + S.ring + ',' + rotG + ',' + ohneWegOk; if (pcache.k === key) return pcache.v;
  let ok = footFree(d, x, y);
  if (ok && !d.decor && !d.flat) { const [dx, dy] = doorOf({ t: tp, x, y }); if (dy >= MH || dx >= MW || !unlocked(dx, dy) || ter(dx, dy) === TER.WATER || occ[dy * MW + dx] > 0) ok = false; else if (needRoad(d) && !atRoad(dx, dy) && !ohneWegOk) ok = false; }
  if (ok) for (const b of S.b) { const e = DB(b); if (e.decor || e.flat || b.moving) continue; const [a, c] = doorOf(b); if (a >= x && a < x + d.w && c >= y && c < y + d.h) { ok = false; break; } }
  if (ok && window.BESONDER && BESONDER.blocksRect(x, y, d.w, d.h, d.decor || d.flat ? null : doorOf({ t: tp, x, y }))) ok = false;   // BESONDER: Besonderheiten nicht überbauen
  if (ok && window.HEXE && !HEXE.erlaubt(tp, x, y, d.w, d.h)) ok = false;   // 29-HEXE: Schutz-Zone der Hütte – nur Laterne/Bank/Blumen auf baumfreien Feldern
  pcache.k = key; pcache.v = ok; return ok;
}
// ---------- Verschieben (r29): Gebäude mit allem (Stufe, Bewohner, Pächter, Personal, Lager) an einen neuen Platz ----------
const movingB = () => S.b.find(b => b.moving);
function moveCost(b) { return 0; /* 31-GRATIS: Marcel – Verschieben immer gratis */ b = b || movingB(); if (!b) return 0; if (b.eigen) return 0;   /* 28-EIGEN: von Bewohnern selbst gebaut → Verschieben/Drehen gratis */ const ch1 = window.STORY && !S.flags.free && !(S.story && S.story.done && S.story.done.markt); return ch1 ? 0 : Math.round((BDEF[b.t].cost || 0) * 0.1); }
function moveStart(b) { if (!b || BDEF[b.t].paint) return false; for (const o of S.b) delete o.moving; b.moving = 1; buildOcc(); rotG = rotOf(b); return true; }   // DREH
function moveCancel() { let n = 0; for (const o of S.b) if (o.moving) { delete o.moving; n++; } if (n) buildOcc(); }
function moveTo(x, y) { const b = movingB(); if (!b) return false; const c = moveCost(b);
  if (S.gold < c) { toast(t('s_no_geldX', { g: Math.ceil(c - S.gold) })); return false; }
  if (!canPlace(b.t, x, y)) { toast(t(whyNot(b.t, x, y) || 'cantPlace')); return false; }
  b.x = x; b.y = y; b.r = (rotG & 1) && !BDEF[b.t].paint ? 1 : 0; b.q = BDEF[b.t].paint ? 0 : rotG & 3; delete b.moving;   /* DREH */ const dm = PD(b.t); clearNature(x, y, dm.w, dm.h); buildOcc();
  if (c) { S.gold -= c; led('s_l_bau', -c); }
  for (const p of S.people) if (p.loc === b.id) { const [dx, dy] = doorOf(b); p.x = dx * T + 8; p.y = dy * T + 8; }
  sfx('build'); V() && V().changed('b', b); wegSoon(); /* 49-FIRMA: Fehler „Dreieck bleibt“ – nach Verschieben/Drehen wurde der Anschluss nie neu geprüft */ emit('event', { type: 'moved', b }); saveSoon(); return true; }
// Straße automatisch anbauen: günstigster Feldweg vom Eingang bis zur nächsten Straße/zum nächsten Weg (WEG: höchstens 24 Felder; meidet Besonderheiten,
// Bäume kosten in der Suche +2 (lieber außen herum), Wasser wird zum Steg (teurer). Gesucht wird nur, wenn der Schatten das Feld wechselt (gedeckelt auf 600 Felder).
const RP_MAX = 24;
function roadPlan(tp, x, y) { const d = PD(tp); if (!d || !needRoad(d) || !footFree(d, x, y)) return null; const [dx, dy] = doorOf({ t: tp, x, y }); if (atRoad(dx, dy) || randWeg(x, y, d.w, d.h, [dx, dy]) /* 49-FIRMA */) return null;
  const inFoot = (X, Y) => X >= x && X < x + d.w && Y >= y && Y < y + d.h, wtp = window.WEGE32 ? WEGE32.autoTp() : 'road_dirt' /* 32-WEG */, ok = (X, Y) => X >= 0 && Y >= 0 && X < MW && Y < MH && !inFoot(X, Y) && canPaint(wtp, X, Y) && !(window.HEXE && HEXE.zone(X, Y));   /* 29-HEXE: Auto-Weg umgeht die Zone */
  if (!ok(dx, dy)) return null; const key = (X, Y) => Y * MW + X, prev = new Map(), g = new Map(), len = new Map(), q = [];
  const kost = (X, Y) => 1 + (terrain[key(X, Y)] === TER.WATER ? 4 : 0) + (occ[key(X, Y)] === -1 ? 2 : 0);
  const push = (k, v) => { q.push([v, k]); let i = q.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (q[p][0] <= q[i][0]) break; [q[p], q[i]] = [q[i], q[p]]; i = p; } };
  const pop = () => { const top = q[0], e = q.pop(); if (q.length) { q[0] = e; let i = 0; for (; ;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < q.length && q[l][0] < q[m][0]) m = l; if (r < q.length && q[r][0] < q[m][0]) m = r; if (m === i) break; [q[m], q[i]] = [q[i], q[m]]; i = m; } } return top; };
  const k0 = key(dx, dy); prev.set(k0, -1); g.set(k0, kost(dx, dy)); len.set(k0, 1); push(k0, g.get(k0)); let seen = 0;
  while (q.length) { const [v, k] = pop(); if (v > g.get(k)) continue; const X = k % MW, Y = (k / MW) | 0;
    if (isRoad(X + 1, Y) || isRoad(X - 1, Y) || isRoad(X, Y + 1) || isRoad(X, Y - 1)) { const tiles = []; let c = 0, kk = k; while (kk !== -1) { const tx = kk % MW, ty = (kk / MW) | 0; tiles.push([tx, ty]); c += paintCost(wtp, tx, ty); kk = prev.get(kk); } return { tiles, cost: c, baeume: tiles.reduce((a, q2) => a + treesAt(q2[0], q2[1]), 0) }; }
    if (++seen > 600) break; if (len.get(k) >= RP_MAX) continue;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X2 = X + a, Y2 = Y + b; if (!ok(X2, Y2)) continue; const k2 = key(X2, Y2), ng = v + kost(X2, Y2); if (g.has(k2) && g.get(k2) <= ng) continue; g.set(k2, ng); prev.set(k2, k); len.set(k2, len.get(k) + 1); push(k2, ng); } }
  return null; }
function buildRoad(plan) { if (!plan || S.gold < plan.cost) return false; let n = 0; const wtp = window.WEGE32 ? WEGE32.autoTp() : 'road_dirt'; /* 32-WEG */ for (const [X, Y] of plan.tiles) if (paint(wtp, X, Y, true)) n++; if (n) emit('event', { type: 'weg', n }); return n === plan.tiles.length; }   // WEG: Ereignis für Lern-Karte „Straße“
// WEG: Bauen + Weg in einem Tipp. canPlaceWeg → { ok, plan, warten, grund }: gültig, wenn canPlace gilt oder nur der Anschluss fehlt
// (plan = Zufahrt bis 24 Felder; ohne Plan wartet das Haus auf einen Weg). canPlace selbst bleibt streng (Bots, Verschieben, Anträge).
const rpMemo = { k: '', v: null };
/* 31-WUNSCH2: Spieler-Vorliebe „Weg: automatisch / selbst“ (Gerät, nicht Spielstand); gilt nur für Bauen aus der Bau-Leiste (mitSelbst), Story-Bauten legen den Weg weiter selbst */
let selbstAn = 0; const wegSelbst = () => { if (window.WEGE32) return WEGE32.modus === 'selbst'; /* 32-WEG: Knöpfe „Bauen“ / „Bauen + Weg“ statt Umschalter */ try { return localStorage.getItem('fogwick_wegSelbst') === '1'; } catch (e) { return false; } };
function mitSelbst(fn) { selbstAn = 1; try { return fn(); } finally { selbstAn = 0; } }
function canPlaceWeg(tp, x, y) { const d = PD(tp); if (!d || d.paint) return { ok: false, grund: '' };
  if (canPlace(tp, x, y)) return { ok: true, plan: null };
  if (d.fl || d.flAb || d.paintObj || !needRoad(d)) return { ok: false, grund: whyNot(tp, x, y) };
  ohneWegOk = 1; let ok = false; try { ok = canPlace(tp, x, y); } finally { ohneWegOk = 0; pcache.k = ''; }
  if (!ok) return { ok: false, grund: whyNot(tp, x, y) };
  if (randWeg(x, y, d.w, d.h, doorOf({ t: tp, x, y }))) return { ok: true, plan: null, rand: 1 };   /* 49-FIRMA: Straße an einer anderen Seite genügt (canPlace selbst bleibt streng: Bots und Bewohner bauen weiter mit dem Eingang zur Straße) */
  if (selbstAn && wegSelbst()) return { ok: true, plan: null, warten: 1, selbst: 1 };   /* 31-WUNSCH2: Weg selbst bauen – frei setzen, Schild „wartet auf Weg“ */
  const pk = tp + ',' + x + ',' + y + ',' + occVer + ',' + terVer + ',' + rotG + ',' + S.ring + ',' + ((S.gebiete || []).length) + (window.WEGE32 ? ',' + WEGE32.wahlKey() : '') /* 32-WEG */; if (rpMemo.k !== pk) { rpMemo.k = pk; rpMemo.v = roadPlan(tp, x, y); }   // nur suchen, wenn der Schatten das Feld wechselt
  const mb0 = movingB(), c0 = mb0 && mb0.t === tp ? moveCost(mb0) : (d.cost || 0);   // 29-H1: beim Verschieben zählt der Verschiebe-Preis
  const plan = rpMemo.v; if (plan && S.gold >= c0 + plan.cost) return { ok: true, plan };
  return { ok: true, plan: null, warten: 1, planZuTeuer: plan || null }; }
// 29-H1: Verschieben mit Auto-Weg (Konzept „Hof und Tiere“ D): gleiche Spur wie beim Neubau, ohne möglichen Weg „wartet auf Weg“ (läuft weiter, Schild),
// danach räumt hof-felder.js den alten Feldweg-Stich ab, der nur diesem Gebäude diente (gratis, nie Asphalt).
function moveMitWeg(x, y) { const b = movingB(); if (!b) return false; const r = canPlaceWeg(b.t, x, y), c = moveCost(b); if (!r.ok) { toast(t(r.grund || 'cantPlace')); return false; }
  const d0 = DB(b), alt = needRoad(d0) && !d0.decor && !d0.flat ? doorOf(b) : null, H = window.HOFFELD; let ok = false;
  if (!r.plan && !r.warten && !r.rand) ok = moveTo(x, y);
  else if (r.plan) { if (S.gold < c + r.plan.cost) { toast(t('s_no_geldX', { g: Math.ceil(c + r.plan.cost - S.gold) })); return false; } if (!buildRoad(r.plan)) return false; ok = moveTo(x, y); }
  else { ohneWegOk = 1; try { pcache.k = ''; ok = moveTo(x, y); } finally { ohneWegOk = 0; pcache.k = ''; } if (ok) wegSoon(); }
  if (ok && alt && H && H.altWeg) H.altWeg(alt, b);
  return ok; }
function placeMitWeg(tp, x, y) { { const mb = movingB(); if (mb && mb.t === tp) return moveMitWeg(x, y); }   // 29-H1
  const r = canPlaceWeg(tp, x, y), d = BDEF[tp]; if (!r.ok) { toast(t(r.grund || 'cantPlace')); return false; }
  if (!r.plan && !r.warten && !r.rand) return place(tp, x, y);
  if (r.plan) { if (S.gold < (d.cost || 0) + r.plan.cost) { toast(t('s_no_geldX', { g: Math.ceil((d.cost || 0) + r.plan.cost - S.gold) })); return false; }
    if (!buildRoad(r.plan)) return false; return place(tp, x, y); }
  ohneWegOk = 1; let ok = false; try { pcache.k = ''; ok = place(tp, x, y); } finally { ohneWegOk = 0; pcache.k = ''; }
  if (ok) { const b = S.b[S.b.length - 1]; if (b && b.t === tp && !wegAn(b) /* 49-FIRMA */) { b.ohneWeg = 1; if (DB(b).rooms) gastCalc(b);   /* 28-GAST */ V() && V().changed('b', b); emit('event', { type: 'wartetWeg', b }); } }
  return ok; }
// WEG: „wartet auf Weg“ (Rohbau mit Schild „NO ROAD YET“, kein Betrieb, kein Einzug, kein Unterhalt) und verlorener Anschluss (läuft weiter, Schild + Laune-Grund).
// Geprüft nur nach Gelände-Änderungen (gesammelt, ein Durchlauf), nie je Bild.
let wegDirty = 0; const wegSoon = () => { wegDirty = 1; if (!wegTi) wegTi = setTimeout(() => { wegTi = 0; if (wegDirty && S && S.b && !dayPipe) try { wegPruefen(); } catch (e) { console.warn('49-FIRMA weg', e); } }, 120); };   /* 49-FIRMA: auch in der Pause – sonst blieb das Dreieck stehen */ let wegTi = 0, wegStill = 0;
function wegPruefen() { wegDirty = 0; let n = 0;
  for (const b of S.b) { const d = DB(b); if (!needRoad(d) || d.decor || d.flat) { if (b.ohneWeg || b.keinWeg) { delete b.ohneWeg; delete b.keinWeg; } continue; }
    const at = wegAn(b);   /* 49-FIRMA */
    if (b.ohneWeg && at) { delete b.ohneWeg; delete b.keinWeg; n++; if (d.rooms) gastCalc(b);   /* 28-GAST */ const dm = PD(b.t); for (let i = 0; i < 14; i++) { const a = R() * Math.PI * 2; addP('dust', (b.x + dm.w / 2) * T + Math.cos(a) * dm.w * 8, (b.y + dm.h / 2) * T + Math.sin(a) * dm.h * 8, { vx: Math.cos(a) * 22, vy: Math.sin(a) * 22, vz: 10 + R() * 14, g: 60, life: 0.7 }); }
      if (!wegStill) { sparkle((b.x + 1) * T, (b.y + 1) * T); sfx('build'); toast(t('w_offen', { b: bn(b) })); } V() && V().changed('b', b); emit('event', { type: 'wegDa', b }); }
    else if (!b.ohneWeg && !at && !b.keinWeg && !(b.closed && b.t === 'rathaus')) { b.keinWeg = 1; V() && V().changed('b', b); }
    else if (b.keinWeg && at) { delete b.keinWeg; V() && V().changed('b', b); } }
  wegStill = 0; if (n) { hire(); if (S.b.some(b => DB(b).cap)) placeWaiting(true); } }
const wartetWeg = () => S.b.filter(b => b.ohneWeg);

function whyNot(tp, x, y) { const d = PD(tp); if (!d) return ''; if (S.stage < d.tier) return 's_needStage'; if ((d.rights || 0) > S.rights) return 's_needRights'; if (canPlace(tp, x, y)) return S.gold < d.cost ? 's_no_geld' : '';
  let wasser = 0, belegt = 0, strasse = 0;
  for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= MW || Y >= MH) return 's_no_rand'; if (!unlocked(X, Y)) return 's_no_land'; if (window.HEXE && HEXE.zone(X, Y) && !HEXE.erlaubt(tp, x, y, d.w, d.h)) return 's_hx_bau';   /* 29-HEXE */ const tr = terrain[Y * MW + X]; if (tr === TER.WATER) wasser = 1; else if (tr) strasse = 1; else if (occ[Y * MW + X] > 0 || flAt(X, Y)) belegt = 1; }
  if (wasser || strasse || belegt) return wasser ? 's_no_wasser' : strasse ? 's_no_strasse' : 's_no_belegt';
  if (needRoad(d) && footFree(d, x, y)) { const [dx, dy] = doorOf({ t: tp, x, y }); if (dx < MW && dy < MH && unlocked(dx, dy) && ter(dx, dy) !== TER.WATER && !(occ[dy * MW + dx] > 0) && !atRoad(dx, dy)) return 's_no_weg'; }
  return 's_no_tuer'; }
// Start-Richtung für den Bau-Schatten: die, bei der der Eingang an einer Straße liegt (sonst die mit dem kürzeren Weg zur Straße)
function bestRot(tp, x, y) { const d = BDEF[tp]; if (!d || d.paint || !needRoad(d)) return rotG; const r0 = rotG, sc = [0, 0, 0, 0];
  for (const r of [0, 1, 2, 3]) { /* DREH: alle 4 Richtungen */ rotG = r; const ok = canPlace(tp, x, y), [dx, dy] = doorOf({ t: tp, x, y }); let n = 9; for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) if (Math.abs(i) + Math.abs(j) < n && isRoad(dx + i, dy + j)) n = Math.abs(i) + Math.abs(j); sc[r] = (ok ? 0 : 100) + n; }
  rotG = r0; pcache.k = ''; let best = r0 & 3; for (const r of [0, 1, 2, 3]) if (sc[r] < sc[best]) best = r; return best; }   // DREH
function clampGhost(tp, x, y) { const d = PD(tp) || { w: 1, h: 1 }; return [clamp(x, 0, MW - d.w), clamp(y, 0, MH - d.h)]; }
// TIPP: Natur antippen/halten – Baum, Busch, Fels der Stadt verschieben (wird dabei zur Deko der Stadt) oder fällen
const OBJB = { pine: 'pine', bush: 'bush', rock: 'rock' };
const objOk = o => !!o && objs.includes(o) && unlocked(o.x, o.y) && !(window.HEXE && HEXE.zone(o.x, o.y));   // 29-HEXE: Bäume der Hütte nicht fällen/verschieben
function objToB(o) { if (!objOk(o) || !OBJB[o.kind]) return null; const tp = OBJB[o.kind]; S.cut[o.n] = 1; objs = objs.filter(x => x !== o); o.mv = 1; V() && V().changed('o', o); delete o.mv; /* POLISH: Verschieben zählt nicht als Fällen (Fundstücke) */ const b = mkB(tp, o.x, o.y); b.v = o.v & 3; b.betrieb = 'stadt'; b.nat = 1; S.b.push(b); buildOcc(); pcache.k = ''; V() && V().changed('b', b); return b; }
function fell(o) { if (!objOk(o)) return false; clearNature(o.x, o.y, 1, 1); sfx('build'); stat('gefaellt'); const w = WOOD[o.kind] || 0; if (w) { S.gold += w; led('s_l_bau', w); } saveSoon(); return w || true; }
// POLISH: Holzgeld beim Fällen; bToObj = Verschieben ohne Ziehen zurücknehmen (Baum bleibt Natur); fellB = gepflanzten/verschobenen Baum fällen
const WOOD = { pine: 5, dead: 3, bush: 0, rock: 0, baum: 4 }, NATB = { pine: 1, bush: 1, rock: 1, baum: 1 };
function bToObj(b, o) { if (!b || !o || !S.b.includes(b) || b.x !== o.x || b.y !== o.y || objs.includes(o)) return false; S.b = S.b.filter(x => x !== b); delete S.cut[o.n]; objs.push(o); buildOcc(); pcache.k = ''; V() && V().changed('b', b); V() && V().unsel && V().unsel(b); o.mv = 1; V() && V().changed('o', o); delete o.mv; return true; }
function fellB(b) { if (!b || !NATB[b.t] || !S.b.includes(b)) return false; const g0 = S.gold; S.b = S.b.filter(x => x !== b); if (b.nat) { const w = WOOD[b.t] || 0; if (w) { S.gold += w; led('s_l_bau', w); } } else { const back = Math.round((BDEF[b.t].cost || 0) * 0.3); if (back) { S.gold += back; led('s_l_bau', back); } }
  buildOcc(); pcache.k = ''; V() && V().changed('b', b); V() && V().unsel && V().unsel(b); sfx('build'); stat('gefaellt'); if (b.nat) try { window.FUND && FUND.cut({ kind: b.t, x: b.x, y: b.y }); } catch (e) { /* egal */ } saveSoon(); return Math.round(S.gold - g0) || true; }
// Bäume/Felsen auf dem Bauplatz werden gerodet
function clearNature(x, y, w, h) { const gone = objs.filter(o => o.x >= x && o.x < x + w && o.y >= y && o.y < y + h); if (!gone.length) return 0; for (const o of gone) S.cut[o.n] = 1; objs = objs.filter(o => !gone.includes(o)); buildOcc(); for (const o of gone) V() && V().changed('o', o); return gone.length; }
// ---------- FLAECHE: Flächen (Park, Feld, Weide, Forst, Wochenmarkt) – Kern js/flaechen.js, Grafik js/flaechen-art.js ----------
// Flächen liegen NICHT in occ (begehbar), sind aber nicht bebaubar. Jede Änderung: flChanged(Feld-Rechteck) → Lage/Wirkung neu, Bild neu backen.
const flOn = () => !!(window.FLAECHE && FLAECHE.MW === MW);
const flAt = (x, y) => flOn() ? FLAECHE.at(x, y) : 0;
const flFrei = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && unlocked(x, y) && !terrain[y * MW + x] && !(occ[y * MW + x] > 0) && !(window.BESONDER && BESONDER.blocks(x, y)) && !(window.HEXE && HEXE.zone(x, y));   // 29-HEXE
const flName = typ => t('s_fl_' + typ);
function flChanged(cells) {
  occVer++; fxVer = -1; pathCache.clear(); seeC = null; pcache.k = ''; lmVer = ''; flQ = null;
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (const [x, y] of cells || []) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  if (x1 >= 0 && V()) V().changed('fl', { x0, y0, x1, y1 });
}
function flCut(cells) { const set = new Set(cells.map(([x, y]) => y * MW + x)), gone = objs.filter(o => set.has(o.y * MW + o.x)); if (!gone.length) return; for (const o of gone) S.cut[o.n] = 1; objs = objs.filter(o => !gone.includes(o)); buildOcc(); for (const o of gone) V() && V().changed('o', o); }
function flDone(r, typ) {   // nach malen/setzen: Geld, Natur roden, Staub, Zählung
  S.gold -= r.kosten; led('s_l_bau', -r.kosten); flCut(r.felder);
  for (const [x, y] of r.felder.slice(0, 24)) addP('dust', x * T + 8, y * T + 8, { vx: (R() - 0.5) * 20, vy: (R() - 0.5) * 20, vz: 6 + R() * 12, g: 60, life: 0.6 });
  sfx(typ === 'park' || typ === 'markt' ? 'build' : 'tick'); stat('built'); if (r.neu.length) stat('built_' + typ, r.neu.length); if (typ === 'feld') stat('built_feld', r.felder.length); stat('fl_felder', r.felder.length);
  const box = r.felder.slice(); for (const id of r.ids) { const f = FLAECHE.get(id); if (f) box.push([f.box[0], f.box[1]], [f.box[2], f.box[3]]); }
  flChanged(box); baseAll(box.reduce((a, q) => [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[0]), Math.max(a[3], q[1])], [1e9, 1e9, -1e9, -1e9]));   /* TEMPO */ emit('event', { type: 'flaeche', typ, ids: r.ids }); try { wishSweep(1); } catch (e) { console.warn('WUNSCH', e); } saveSoon(); return r; }   // WUNSCH: Park gebaut/angebaut → Wünsche in Reichweite erfüllt
// Malen (zwei Tipps + Griffe): Rechteck von (ax, ay) bis (bx, by); nurPruefen → nur die Vorschau (pruefen)
function flMalen(typ, ax, ay, bx, by, nurPruefen, nur) { if (!flOn()) return null; const o = { frei: nur ? (x, y) => nur.has(y * MW + x) && flFrei(x, y) : flFrei /* 42-FLAECHE: Pinsel = nur diese Felder */, budget: Math.max(0, S.gold) };
  if (nurPruefen) return FLAECHE.pruefen(typ, ax, ay, bx, by, o);
  const r = FLAECHE.malen(typ, ax, ay, bx, by, o); if (!r.ids.length) { if (r.hinweis === 'geld') toast(t('notEnough')); return r; } return flDone(r, typ); }
// Start-Stück per Tipp (Park 2×2, links oben = x, y) – daneben gesetzt = Anbauen
function flSetzen(typ, x, y) { if (!flOn()) return null; const r = FLAECHE.setzen(typ, x, y, { frei: flFrei, budget: Math.max(0, S.gold) }); if (!r.ok) return r; return flDone(r, typ); }
function flCanStart(typ, x, y) { if (!flOn()) return false; const s = FLAECHE.FLDEF[typ].start || 2, p = FLAECHE.pruefen(typ, x, y, x + s - 1, y + s - 1, { frei: flFrei }); return p.erlaubt === s * s; }
// Abreißen (Rechteck, optional nur eine Fläche): halbe Baukosten zurück; schmale Reste (Mindestbreite) gehen mit, abgetrennte Stücke werden eigene Flächen
function flAbriss(ax, ay, bx, by, o) { if (!flOn()) return null; o = o || {}; const before = FLAECHE.liste().map(id => FLAECHE.get(id).box);
  const r = FLAECHE.entfernen(ax, ay, bx, by, { nurId: o.id || 0, nurPruefen: o.nurPruefen }); if (o.nurPruefen || !r.felder) return r;
  S.gold += r.erstattung; if (r.erstattung) led('s_l_bau', r.erstattung); window.SND && SND.play('abriss'); stat('fl_abriss');
  const box = [[ax, ay], [bx, by]].concat(r.mit || []); for (const b of before) box.push([b[0], b[1]], [b[2], b[3]]);
  for (const p of S.people) if (p.act && p.act.fl && !FLAECHE.get(p.act.fl)) p.act.fl = 0; if (S.fest && S.fest.fl && !FLAECHE.get(S.fest.fl)) S.fest.fl = FLAECHE.ersteVon('park') || 0;
  flChanged(box); saveSoon(); return r; }
function flAusbau(id) { if (!flOn()) return false; const f = FLAECHE.get(id), c = FLAECHE.ausbauKosten(id); if (!f || c == null) return false;
  if (!KRA() /* 48-FEHLER: im Kreativmodus jede Stufe frei */ && (f.typ === 'sport' || f.typ === 'eis') && f.lv >= 2 && (+S.flags.kapitel || 1) < f.lv) { toast(t(f.lv >= 3 ? 's_sp_kap3' : 's_sp_kap2')); return false; }   /* SPORT: Stufe 3 ab Kapitel 2, Stufe 4 ab Kapitel 3 */
  if (S.gold < c) { toast(t('s_no_geldX', { g: Math.ceil(c - S.gold) })); return false; }
  S.gold -= c; led('s_l_bau', -c); FLAECHE.ausbauen(id); const mp = FLAECHE.mittelpunkt(id) || [f.cx, f.cy]; sparkle(mp[0] * T, mp[1] * T); sfx('combo'); fame(2, 'ausbau'); stat('upgrade'); stat('lv_fl_' + f.typ + f.lv);
  flChanged([[f.box[0], f.box[1]], [f.box[2], f.box[3]]]); baseAll(f.box); /* TEMPO */ saveSoon(); return true; }
// Felder einer Fläche, auf denen man stehen kann (nicht unter Teich/Pavillon …), fest gewählt über k
let flQ = null;
function flStand(id) { if (!flQ) flQ = new Map(); let L = flQ.get(id); if (L) return L; const pl = FLAECHE.inhalt(id), big = new Set(); if (pl) for (const g of pl.gross) for (let j = 0; j < g.s; j++) for (let i = 0; i < g.s; i++) big.add((g.y + j) * MW + g.x + i);
  L = FLAECHE.zellen(id).filter(i => !big.has(i)); if (!L.length) L = FLAECHE.zellen(id); flQ.set(id, L); return L; }
function flSpot(id, k) { const f = flOn() && FLAECHE.get(id); if (!f) return null; const L = flStand(id); if (!L.length) return null; const i = L[((k == null ? (R() * 1e6) | 0 : k) % L.length + L.length) % L.length];
  return { see: 1, fl: id, t: 'fl_' + f.typ, x: i % MW, y: (i / MW) | 0 }; }
function flSpotNear(typ, x, y, max) { if (!flOn()) return null; let best = 0, bd = max || 30; for (const id of FLAECHE.liste(typ)) { const f = FLAECHE.get(id); if (typ === 'park' && f.n < 4) continue; const m = FLAECHE.mittelpunkt(id) || [f.cx, f.cy], d = Math.abs(m[0] - x) + Math.abs(m[1] - y); if (d < bd) { bd = d; best = id; } } return best ? flSpot(best) : null; }
// Zählung für Aufgaben: park = Park-Flächen mit mind. 4 Feldern, feld = Felder (Summe), sonst Anzahl Flächen
function flCount(ts) { if (!flOn()) return 0; let n = 0; for (const tp of ts) { const typ = BDEF[tp] && BDEF[tp].fl; if (!typ) continue; for (const id of FLAECHE.liste(typ)) { const f = FLAECHE.get(id); n += typ === 'feld' ? f.n : typ === 'park' ? (f.n >= 4 ? 1 : 0) : 1; } } return n; }
function flInfo(id) { if (!flOn()) return null; const f = FLAECHE.get(id); if (!f) return null; const w = FLAECHE.wirkung(id), fe = (S.flEco || {})[id] || {};
  return { id, typ: f.typ, name: f.name || flName(f.typ), lv: f.lv, n: f.n, max: FLAECHE.maxOf(id), alt: !!f.alt, au: w ? w.au : [], r: w ? w.r : 0, up: FLAECHE.unterhalt(id), ertrag: FLAECHE.ertrag(id), brach: !!fe.brach, absatz: fe.absatz,
    ausbau: FLAECHE.ausbauKosten(id), mp: FLAECHE.mittelpunkt(id) || [f.cx, f.cy], box: f.box.slice() }; }
// Wirtschaft: Feld/Weide liefern wie früher die Feld-Gebäude (3 je Feld und Monat), Feld braucht einen Hof in ≤ 8 Feldern, sonst brach
function flEcoDay(hofs, lm) { const E = S.flEco = {}; let prod = 0, farmU = 0, roh = 0; if (!flOn()) return { prod, farmU, roh };
  for (const id of FLAECHE.liste()) { const f = FLAECHE.get(id), d = FLAECHE.FLDEF[f.typ]; if (!d.farm) continue; const e = E[id] = { brach: 0, absatz: 1 };
    const an = f.typ === 'feld' && window.HOFFELD ? HOFFELD.anteil(id) : null;   // 29-H2: Feld → Hof mit Kapazität je Stufe, Rest brach (hof-felder.js)
    if (f.typ === 'feld' && (an != null ? an <= 0 : !hofs.some(h => FLAECHE.abstand(id, h.x, h.y, 3, 3) <= 8))) { e.brach = 1; continue; }
    const a1 = an != null ? an : 1; if (an != null) e.anteil = an;   // 29-H2
    let q = FLAECHE.ertrag(id) * a1; q *= window.VERK ? VERK.flF(id, lm) : lm ? 1.25 : 1; /* 29-VERK: nur Felder gedeckter Höfe */ prod += q; farmU += 0.12 * f.n * a1; if (f.typ === 'feld') roh += 5 * f.n * a1; e.prod = q; }
  return { prod, farmU, roh }; }
function flUp() { if (!flOn()) return 0; return Math.max(0, FLAECHE.unterhaltGesamt().summe - ((S.flags && S.flags.flUpRabatt) || 0)); }   // je Monat; Bestandsschutz aus der Migration
function flGewinn(f) { let g = 0; if (!flOn()) return 0;
  if (!S.flEco) { const hofs = S.b.filter(b => b.t === 'hof' && !b.closed), sold = S.eco && S.eco.sold != null ? S.eco.sold : 1; flEcoDay(hofs, S.b.some(b => b.t === 'landmaschinen' && !b.closed)); for (const k in S.flEco) S.flEco[k].absatz = 0.6 + 0.4 * sold; }   // gleich nach dem Laden (vor dem ersten Tageswechsel)
  const E = S.flEco || {}; for (const id of FLAECHE.liste()) { const fl = FLAECHE.get(id), e = E[id]; if (!e || e.brach || !FLAECHE.FLDEF[fl.typ].farm) continue; g += FLAECHE.ertrag(id) * (e.anteil != null ? e.anteil : 1) /* 29-H2 */ / MONTH_DAYS * (e.absatz != null ? e.absatz : 1) * taxW(); } return g; }
const zf = b => window.ERTRAG ? ERTRAG.f(b) : 1;   // 71-ERTRAG: Zugpferd-Bonus – die eine Stelle, von der Buchung, Anteile und Anzeigen den Faktor holen
const preisVon = b => { const d = DB(b); return d.preisAlt && !b.pn ? Math.min(d.cost, d.preisAlt) : d.cost || 0; };   // 71-ERTRAG: Gebäude von vor der Preisänderung zählen mit dem alten Preis
function mkB(tp, x, y) { const d = BDEF[tp], b = mkB0(tp, x, y); if (d.preisAlt) b.pn = 1; return b; }   /* 71-ERTRAG */
function mkB0(tp, x, y) { const d = BDEF[tp]; return { id: S.nextId++, t: tp, x, y, v: (x * 7 + y * 13 + S.nextId) & 3, lv: 1, r: (rotG & 1) && !d.paint ? 1 : 0, q: d.paint ? 0 : rotG & 3, uses: 0, earned: 0, inside: [], stock: d.ware ? d.exp : 0, staff: 0, cust: 0, custY: 0, built: S.day, betrieb: d.lease ? 'leer' : 'stadt', mf: 1 }; }
const kidsN = () => S.people.filter(p => p.age < 14).length;
const reqLock = tp => { if (tp === 'dairyfarm') return 's_req_kuhstall';   /* 32-HOF */ /* 34-KREATIV */ if (KRA()) return window.LEITER ? LEITER.lock(tp) : ''; /* 69-LEITER: Kreativ ohne Geld bleibt frei */ { const dl = window.DEMO && DEMO.lock(tp); if (dl) return dl; }   /* DEMO: Gebäude über 130 Einwohnern */ { const ll = window.LEITER && LEITER.lock(tp); if (ll) return ll; }   /* 69-LEITER: Einwohner, „braucht vorher“, Aufgabe, Kinder */ { const sl = window.SCHULEN && SCHULEN.lock(tp); if (sl) return sl; }   /* 29-SCHULE */ const d = BDEF[tp]; if (d && d.nb === 'trees' && !(S.nb && S.nb.trees && S.nb.trees.length)) return 's_req_nbbaum'; if (d && d.nb === 'laterne' && !(S.flags && S.flags.nb_laterne > 0)) return 's_req_nblat';   /* NA26 */ if (d && d.req === 'baeckerei' && !S.b.some(b => b.t === 'baeckerei' && !b.closed && b.betrieb !== 'leer')) return 's_req_baeckerei'; const n = d && d.need; if (n && !n.fs /* 69-LEITER */) { if (n.quest && window.STORY && !S.flags.free && !S.story.done[n.quest]) return 's_req_spaeter'; if (n.kids && kidsN() < n.kids && !S.b.some(b => b.t === tp)) return 's_req_kids'; if (n.b && !S.b.some(b => b.t === n.b)) return 's_req_' + n.b; if (n.pop && S.people.length < n.pop && !S.b.some(b => b.t === tp)) return n.pop === 15 ? 's_req_pop' : 's_req_pop' + n.pop; } return ''; };
// ---------- Ausbau: das Gebäude wächst auf seinem festen Grundstück (kein Umplatzieren mehr nötig) ----------
// Eigenheime (own) mit Bewohnern und verpachtete Läden bauen ihre Besitzer selbst aus (Bauantrag im Postfach); alles andere baut die Stadt.
// Baufirma im Ort: Ausbauten 15 % billiger, mit Holz UND Ziegeln aus dem Ort 25 %
const bauF = () => { const f = S.b.find(b => b.t === 'baufirma' && !b.closed && b.betrieb !== 'leer' && b.staff > 0); return !f ? 1 : f.kette && Object.values(f.kette).every(x => x === 1) ? 0.75 : 0.85; };
const upC = n => Math.round(n.upCost * bauF() / 10) * 10;
const upOwner = b => { /* 34-KREATIV */ if (KRA()) return 'stadt'; const d = BDEF[b.t]; if ((d.own || b.eigen) && S.people.some(p => p.home === b.id)) return 'bewohner';   /* BAUANTRAG: Eigenheim gehört dem Antragsteller */ if (d.lease && b.betrieb === 'pacht') return 'paechter'; return 'stadt'; };
function levelUp(b, cityPays) {
  const n = nextLv(b); if (!n) return false; if (cityPays > 0) { if (S.gold < cityPays) { toast(t('s_no_geldX', { g: Math.ceil(cityPays - S.gold) })); return false; } S.gold -= cityPays; led('s_l_bau', -cityPays); }
  const from = b.lv || 1; V() && V().changed('b', b); b.lv = from + 1; delete b.antrag; b.antragD = S.day; buildOcc(); pathCache.clear(); pcache.k = ''; V() && V().changed('b', b);
  const d = DB(b); for (const p of S.people) if (p.loc === b.id && p.st === 'in') { const dr = doorOf(b); p.x = dr[0] * T + 8; p.y = dr[1] * T + 11; }
  for (let i = 0; i < 16; i++) { const a = R() * Math.PI * 2; addP('dust', (b.x + d.w / 2) * T + Math.cos(a) * d.w * 8, (b.y + d.h / 2) * T + Math.sin(a) * d.h * 8, { vx: Math.cos(a) * 24, vy: Math.sin(a) * 24, vz: 10 + R() * 18, g: 60, life: 0.7 + R() * 0.3 }); }
  sparkle((b.x + d.w / 2) * T, (b.y + d.h / 2) * T); sfx('combo'); hire(); fame(2, 'ausbau'); stat('upgrade'); stat('lv_' + b.t + b.lv); if (d.cap) placeWaiting(true); if (d.rooms) gastCalc(b);   /* 28-GAST: Ausbau = sofort mehr Gäste */
  baseAll(boxOf(b)); emit('event', { type: 'upgraded', b, from }); return true;   // TEMPO
}
function upgrade(b) { const n = nextLv(b); if (!n || b.closed || upOwner(b) !== 'stadt') return false; { const ul = !KRA() /* 34-KREATIV */ && window.SCHULEN && SCHULEN.upLock(b); if (ul) { toast(t(ul)); return false; } }   /* 29-SCHULE: Gymnasium ab 130 Einwohnern */ if (!levelUp(b, upC(n))) return false; toast(t('s_up_done', { b: bn(b) })); return true; }
const upgradePlan = b => nextLv(b) ? { t: b.t, x: b.x, y: b.y, shift: 0, lv: (b.lv || 1) + 1 } : null;
// Bauantrag der Besitzer: wer genug gespart hat (oder mit Förderung auskommt) und es will, fragt im Rathaus an
const antragMoney = b => { const o = upOwner(b), ppl = o === 'paechter' ? [personById(b.paechter)].filter(Boolean) : resOf(b.id).filter(p => p.role !== 'schueler'); return { ppl, geld: ppl.reduce((s, p) => s + Math.max(0, p.geld), 0) }; };
// 50: Kreativmodus „Leute bauen selbst“: Bewohner und Pächter bauen aus, volle Betriebe werden Firmen – ohne Briefe
function selbstPacht(alle) { let n = alle ? 1e9 : 3 + Math.floor(S.b.length / 40), k = 0, rest = 0; const ok = p => p && p.role === 'erwachsen' && !p.pacht && !p.main, zeit = S.people.filter(p => ok(p) && !p.job);   // Läden der Stadt und leere Läden übernimmt jemand: aus der eigenen Belegschaft, sonst wer keine Arbeit hat, beim Knopf „Alle verpachten“ auch andere
  const andere = alle ? S.people.filter(p => ok(p) && p.job && !DB(bOf(p.job) || S.b[0]).rights) : [];
  for (const b of S.b.slice().sort((x, y) => (x.betrieb === 'leer' ? 0 : 1) - (y.betrieb === 'leer' ? 0 : 1) || R() - 0.5)) { if (b.betrieb !== 'stadt' && b.betrieb !== 'leer' || !DB(b).lease || b.firma || b.closed || b.ohneWeg || !alle && S.day - (b.built || 0) < 1) continue; if (n <= 0) break;
    let p = staffOf(b).find(ok); while (!p && zeit.length) { const q = zeit.pop(); if (ok(q)) p = q; } while (!p && andere.length) { const q = andere.pop(); if (ok(q)) p = q; } if (!p) { rest++; continue; }
    if (p.job && p.job !== b.id) { const o = bOf(p.job); if (o) o.staff--; } p.job = b.id; pDirty(); p.pacht = b.id; p.pachtNot = 0; b.betrieb = 'pacht'; b.paechter = p.id; delete b.schild; b.pq = clamp(0.8 + (p.stats.fleiss + p.stats.herz + p.stats.ordnung - 15) * 0.03, 0.75, 1.25); P().init(p); P().mem(p, 'pacht', { t: b.t }); p.glow = 3; p.zielOk = 1; stat('pacht'); emit('event', { type: 'lease', p, b }); n--; k++; }
  if (k) { buildOcc(); hire(); } return { n: k, rest }; }
// Wohnwagen: Haushalte ziehen in eine richtige Wohnung, der leere Wagen kommt weg (nur Schalter „Leute bauen selbst“)
function selbstUmzug() { let n = 2 + Math.floor(S.people.length / 80); let ab = 2; const ws = S.b.filter(b => b.t === 'wohnwagen' && (b.eigen || b.wegW)); if (!ws.length) return;   // 52: nur Wagen, die Bewohner selbst aufgestellt haben – was der Spieler baut, bleibt immer stehen und bewohnt
  for (const h of ws) { const res = resOf(h.id); if (!res.length) { if (S.b.length > 12 && ab-- > 0) demolish(h, true); continue; } if (n <= 0) continue; const p = res[0], hh = res.filter(o => (o.unit || 0) === (p.unit || 0)); if (hh.some(o => o.main || o.pachtHome)) continue;
    const c = freeUnits().filter(f => f.b.t !== 'wohnwagen' && f.cap >= hh.length && (!DB(f.b).zg || wantsHome(hh, f.b))).sort((a, b) => a.cap - b.cap)[0]; if (!c) continue;
    for (const o of hh) { o.unit = c.u; o.home = c.b.id; o.umzT = S.day; P().mem(o, 'umzug', { t: c.b.t }); o.glow = 2; if (o.act.type === 'schlaf' || o.act.type === 'zuhause') { P().leave(o); o.act = { type: 'warten', until: 0 }; o.st = 'out'; } } pDirty(); for (const o of hh) o.base = moodBase(o); delete h.eigen; h.wegW = 1; if (DB(c.b).units) V() && V().changed('b', c.b); stat('umzug'); emit('event', { type: 'moved', people: hh, from: h, to: c.b }); n--; } }
// Keine Bauplätze mehr: eine neue Seitenstraße (5–9 Felder) oder Verlängerung, nahe am Ort, mit freiem Land daneben und Abstand zur nächsten Straße
const selbstFr = (x, y) => x > 1 && y > 1 && x < MW - 2 && y < MH - 2 && unlocked(x, y) && !(occ[y * MW + x] > 0) && terrain[y * MW + x] === TER.GRASS && !flAt(x, y);
// Jemand sucht sich einen Platz abseits der Straßen aus: die Straße (gerade oder mit einem Knick) wird bis dorthin gebaut → [x, y] oder null
function selbstOrt() { const cx = S.b[0].x, cy = S.b[0].y, weit = 14 + Math.sqrt(S.people.length) * 1.6, DD = [[1, 0], [-1, 0], [0, 1], [0, -1]], st = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && istStr(ter(x, y)), ok = (x, y) => selbstFr(x, y) && canPaint('road_street', x, y); let best = null;
  for (let n = 0; n < 90; n++) { const x = Math.round(cx + (R() * 2 - 1) * weit), y = Math.round(cy + (R() * 2 - 1) * weit); if (!ok(x, y)) continue; let nah = 0, land = 0; for (let j = -4; j <= 4 && !nah; j++) for (let i = -4; i <= 4; i++) { if (x + i >= 0 && y + j >= 0 && x + i < MW && y + j < MH && isRoad(x + i, y + j)) { nah = 1; break; } if (Math.abs(i) < 4 && Math.abs(j) < 4 && selbstFr(x + i, y + j)) land++; } if (nah || land < 34) continue;
    for (const [dx, dy] of DD) { const A = []; for (let i = 0; i < 14; i++) { const X = x + dx * i, Y = y + dy * i; if (st(X, Y)) { if (!best || A.length < best.L.length) best = { x, y, L: A.slice() }; break; } if (!ok(X, Y)) break; A.push([X, Y]); if (i < 3) continue;
        for (const s of [1, -1]) { const B = A.slice(); for (let k = 1; k < 14; k++) { const U = X + dy * s * k, V = Y + dx * s * k; if (st(U, V)) { if (!best || B.length < best.L.length) best = { x, y, L: B }; break; } if (!ok(U, V)) break; B.push([U, V]); } } } }
    if (best && n > 30) break; }
  if (!best) return null; malListe('road_street', best.L.reverse()); return [best.x, best.y]; }
function selbstStrasse() { const cx = S.b[0].x, cy = S.b[0].y, L = [], roadAt = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && isRoad(x, y), fr = selbstFr;
  for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) if (istStr(ter(x, y))) L.push([x, y, Math.abs(x - cx) + Math.abs(y - cy) + R() * 14]); L.sort((a, b) => a[2] - b[2]); let best = null, bs = 0;
  for (const [x, y, w] of L) { if (best && w > best.w + 25) break; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const f = [], px = dy, py = dx; let land = 0;
      for (let k = 1; k <= 9; k++) { const X = x + dx * k, Y = y + dy * k; if (!fr(X, Y) || !canPaint('road_street', X, Y)) break; let nah = 0; for (let s = 1; s <= 4; s++) if (roadAt(X + px * s, Y + py * s) || roadAt(X - px * s, Y - py * s)) nah = 1; if (nah) break; f.push([X, Y]); for (const s of [1, 2, 3, -1, -2, -3]) if (fr(X + px * s, Y + py * s)) land++; }
      if (f.length < 5 || land < f.length * 3) continue; const sc = land - w * 0.5 + 60; if (sc > bs) { bs = sc; best = { f, w }; } } }
  if (!best) return 0; malListe('road_street', best.f); return best.f.length; }
function selbstAusbau() { selbstUmzug(); try { konzernTag(); } catch (e) { console.warn('55 konzern', e); } selbstPacht(); let n = 2 + Math.floor(S.b.length / 40); for (const b of S.b.slice().sort(() => R() - 0.5)) { if (n <= 0) break; if (b.closed || b.betrieb !== 'pacht' && !b.eigen && !DB(b).cap || S.day - (b.built || 0) < 2 || !nextLv(b) || S.day - (b.antragD || -9) < 3) continue; if (levelUp(b, 0)) n--; } }
function selbstFirma() {
  for (const b of S.b) { const F = b.firma; if (!F || !F.owner || F.lv >= 3 || F.ws || S.day - (F.gd || 0) < 10 * F.lv || !fiLvOk(b, F.lv + 1) || !firmaL(b, F.lv) || S.people.length < FIRMA_NEED[F.lv] || R() > 0.3) continue; F.lv++; F.rl = Math.max(F.rl || 0, firmaFix(b) * 10); }   // gesunde Firmen wachsen
  const bs = S.b.filter(b => b.betrieb === 'pacht' && !b.firma && firmaKann(b).ok && personById(b.paechter)); for (let n = Math.min(bs.length, 2); n > 0; n--) { const b = pick(bs); if (firmaKann(b).ok) firmaGratis(b); } }
// 53: Kreativmodus „Chef aussuchen“ (chef53.js)
// 55: Mehrere Betriebe je Person. p.pacht = Haupt-Betrieb (dort arbeitet sie), alle weiteren nur über b.paechter. Höchstens 2 ohne Firma, dann 3/5/8 je nach Firmen-Stufe.
const betriebeVon = p => p ? S.b.filter(b => b.betrieb === 'pacht' && b.paechter === p.id) : [];
const betriebMax = p => window.FIRMEN && FIRMEN.maxVon ? FIRMEN.maxVon(p.id) : 2;
const fuehrtSchon = (p, b) => { const v = p.pacht && p.pacht !== b.id && bOf(p.pacht); return !!(v && v.betrieb === 'pacht' && v.paechter === p.id); };
function dazuBetrieb(b, p) { b.betrieb = 'pacht'; b.paechter = p.id; delete b.schild; delete b.nfA; b.pq = clamp(0.8 + (p.stats.fleiss + p.stats.herz + p.stats.ordnung - 15) * 0.03, 0.75, 1.25); if (b.firma && b.firma.owner) b.firma.owner = p.id; P().mem(p, 'pacht', { t: b.t }); p.glow = 3; stat('pachtDazu'); }
const konzernFrei = b => { const o = personById(b.paechter); if (o && o.pacht === b.id) o.pacht = 0; if (b.firma) b.firma.owner = 0; delete b.eigen; delete b.chefK; delete b.schild; b.paechter = 0; b.betrieb = DB(b).lease ? 'leer' : 'stadt'; };
function konzernErbe(p, weg) { const L = betriebeVon(p); if (!L.length) return; const id = L[0].id, e = window.FIRMEN && FIRMEN.erbeJung ? FIRMEN.erbeJung(p, p, id) : null, ok = e && !(weg || []).includes(e) && e.role === 'erwachsen';   // eine Hand: alle weiteren Betriebe an ein jüngeres Familienmitglied, sonst frei
  for (const b of L) { if (!ok) { konzernFrei(b); continue; } const ei = b.eigen === p.id; if (fuehrtSchon(e, b)) dazuBetrieb(b, e); else { if (e.job && e.job !== b.id) { const o = bOf(e.job); if (o && o.staff > 0) o.staff--; } e.job = b.id; e.pacht = b.id; dazuBetrieb(b, e); } if (ei) b.eigen = e.id; if (b.firma) b.firma.owner = e.id; if (b.chefK) b.chefK = e.id; }
  if (p.pacht) p.pacht = 0; pDirty(); }
// je Tag: Betriebe ohne lebenden/arbeitenden Besitzer weitergeben; wer seinen Haupt-Betrieb verloren hat, zieht in den nächsten eigenen um
function besitzPflege() { const seen = new Set(); for (const b of S.b) { if (b.betrieb !== 'pacht' || !b.paechter) continue; const o = personById(b.paechter); if (!o) { konzernFrei(b); continue; } if (seen.has(o.id) || o.pacht === b.id && betriebeVon(o).length === 1) continue; seen.add(o.id);
    if (o.role !== 'erwachsen' && !(o.fam && o.fam.wk) && !o.main && !o.key) { if (o.pacht !== b.id || betriebeVon(o).length > 1) konzernErbe(o); continue; }
    if (o.role === 'erwachsen' && !fuehrtSchon(o, { id: -1 })) { const x = bOf(o.job); if (x && x !== b && x.staff > 0) x.staff--; o.pacht = b.id; o.job = b.id; pDirty(); P().init(o); } }
  if (seen.size) { pDirty(); for (const b of S.b) if (DB(b).jobs) b.staff = jobOf(b.id).length; } }
// Was dem Besitzer noch fehlt: Kombo-Nachbarn, Lieferanten und Abnehmer seiner Betriebe → { p, b, t } oder null
function konzernWunsch(filter) { const own = new Map(); for (const b of S.b) if (b.betrieb === 'pacht' && b.paechter && !b.closed) { const L = own.get(b.paechter) || []; L.push(b); own.set(b.paechter, L); }
  const ids = [...own.keys()].sort(() => R() - 0.5); for (const id of ids) { const p = personById(id); if (!p || p.main || p.key || p.role !== 'erwachsen' || (p.age || 0) > 60) continue; const L = own.get(id), F = L.some(b => b.firma || b.chefK); if (L.length >= betriebMax(p) || !F && (p.stats.fleiss < 6 || !KRA() && L.length > 1) || L.some(b => b.firma && b.firma.ws >= 2)) continue;
    const da = new Set(L.map(b => b.t)); for (const b of L.slice().sort(() => R() - 0.5)) { const W = []; for (const t of KOMBO_P[b.t] || []) if (!komboOf(b).includes(t)) W.push(t); for (const g in KETTE) { const K = KETTE[g]; if (K.an.includes(b.t) && !(b.kette && b.kette[g] === 1)) W.push(K.von); if (K.von === b.t) W.push(...K.an.slice(0, 6)); }
      const w = [...new Set(W)].filter(t => BDEF[t] && !da.has(t) && !reqLock(t) && (!filter || filter(t))); if (w.length) return { p, b, t: pick(w) }; } } return null; }
// je Tag: ein Besitzer übernimmt einen leeren (Kreativmodus: auch städtischen) Betrieb dazu
function konzernTag() { if (!firmaAb2()) return; const frei = S.b.filter(b => !b.closed && !b.ohneWeg && !b.firma && (b.betrieb === 'leer' && DB(b).lease || KRA() && b.betrieb === 'stadt' && FIRMA[b.t] && !DB(b).rights)); if (!frei.length || !KRA() && R() > 0.35) return;
  for (let n = KRA() ? 1 + Math.floor(S.people.length / 300) : 1; n > 0 && frei.length; n--) { const ts = new Set(frei.map(b => b.t)), w = konzernWunsch(t => ts.has(t)); if (!w) return; const b = frei.filter(x => x.t === w.t).sort((x, y) => Math.abs(x.x - w.b.x) + Math.abs(x.y - w.b.y) - Math.abs(y.x - w.b.x) - Math.abs(y.y - w.b.y))[0]; frei.splice(frei.indexOf(b), 1);
    if (!KRA()) { const need = window.WOHL ? window.WOHL.betrag(leaseNeed(b)) : leaseNeed(b); if (w.p.geld < need * 2) return; w.p.geld -= need; } dazuBetrieb(b, w.p); buildOcc(); hire(); konzernNews(w.p, b, 0); } }
function konzernNews(p, b, neu) { try { const o = { n: P().name(p), b: bn(b) }, T = neu ? ['{n} baut dazu: {b}.', '{n} expands: {b}.'] : ['{n} führt jetzt auch: {b}.', '{n} now also runs: {b}.'], f = s => s.replace('{n}', o.n).replace('{b}', o.b); if (window.NEWS) NEWS.add({ k: 'konzern' + p.id, cat: 'meldung', ic: 'haus', col: 'gelb', t: { de: f(T[0]), en: f(T[1]) } }); } catch (e) { /* egal */ } }
function chefWeg(b, still) { const o = personById(b.paechter); if (o && o.pacht === b.id) { if (!still) delete o.chefV; o.pacht = 0; o.pachtNot = 0; P().init(o); } if (b.firma) b.firma.owner = 0; delete b.eigen; delete b.chefK; delete b.schild; delete b.nfA; b.betrieb = 'stadt'; b.paechter = 0; if (!still) { pDirty(); besitzPflege(); buildOcc(); hire(); saveSoon(); } return true; }
// 54: Gewinn-Anteil je Spieltag zusätzlich zum Lohn: 60 % dessen, was die Stadt aus dem Betrieb bekommt × Leistung × Nachbar-Kombos; zusammen mit dem Lohn mindestens 20 % mehr als auf der alten Stelle
function chefAnteil(p) { if (!KRA() || !p || !p.pacht) return 0; let sum = 0; for (const b of betriebeVon(p)) { if (b.chefK !== p.id || b.closed || b.ohneWeg) continue; const d = DB(b), a = (d.gewinn || 0) * zf(b) /* 71-ERTRAG */ * 0.55 * PACHT[pachtLv(b)] / MONTH_DAYS * taxW() * ECO * 0.6 * leistung(b); sum += Math.max(a, b.id === p.pacht ? (p.chefV || 0) * 1.2 - wageOf(p) : 0, 0) * komboF(b); } return Math.round(sum); }
const CHEF_MAX = 8;
function chefSetzen(b, p) { if (!KRA() || !b || !p || b.closed) return false; if (b.paechter === p.id && b.betrieb === 'pacht') return true; const d = DB(b), eig = !!b.eigen, dazu = fuehrtSchon(p, b); if (dazu && betriebeVon(p).length >= CHEF_MAX) { toast(ftx('{n} führt schon {m} Betriebe – mehr geht nicht.', '{n} already runs {m} businesses – that is the limit.', { n: p.first, m: CHEF_MAX })); return false; }
  if (!dazu) p.chefV = Math.round(wageOf(p));   // nur der Lohn vor dem ersten Chef-Posten zählt
  chefWeg(b, true); if (dazu) dazuBetrieb(b, p);
  else { if (p.job !== b.id) { const o = bOf(p.job); p.job = b.id; pDirty(); if (o) o.staff = jobOf(o.id).length; } let st = jobOf(b.id); if (st.length > d.jobs) { const w = st.filter(q => q !== p).pop(); if (w) { w.job = 0; pDirty(); P().init(w); st = jobOf(b.id); } } b.staff = st.length; p.pacht = b.id; p.pachtNot = 0; dazuBetrieb(b, p); }
  p.geld = Math.max(p.geld || 0, 1000); b.chefK = p.id; if (eig) b.eigen = p.id; if (b.firma) b.firma.owner = p.id;
  P().init(p); p.zielOk = 1; pDirty(); besitzPflege(); buildOcc(); hire(); saveSoon(); emit('event', { type: 'lease', p, b }); return true; }
// Firma sofort und gratis gründen (Kreativmodus: Knopf in der Karte und Schalter „Leute bauen selbst“)
// 55: kein Name doppelt – gibt es ihn schon bei jemand anderem, kommt der Nachname davor
const firmaName = (b, a) => { const n = t('s_fi_name_' + FIRMA[b.t].kind); return a && S.b.some(x => x.firma && x.firma.name === n && (firmaOwner(x) || {}).id !== a.id) ? ((a.last || a.first) + '’s ' + n).slice(0, 28) : n; };
function firmaGratis(b) { const a = b && b.betrieb === 'pacht' && personById(b.paechter); if (!GRA() /* 66-GELD */ || !a || b.firma || !FIRMA[b.t]) return false; b.firma = { name: firmaName(b, a), lv: 1, owner: a.id, werbung: 0, gd: S.day, ws: 0, ein: 0, rl: 0 }; b.firma.rl = firmaFix(b) * 10; a.glow = 3; P().bubble(a, 'herz', true); stat('firma'); emit('event', { type: 'firma', b }); saveSoon(); return true; }
function antragDay() { /* 34-KREATIV */ if (KRA()) { for (const b of S.b) if (b.chefK && b.betrieb === 'leer' && !DB(b).lease) { b.betrieb = 'stadt'; delete b.chefK; }   // 53: große Betriebe fallen an die Stadt zurück
  if (KREATIV.selbst) selbstAusbau(); return; }
  for (const it of (S.post || []).filter(x => x.bau && !x.done && !x.firma)) { const b = bOf(it.bau); if (!b || !b.antrag || S.day - it.day > 6) { it.done = 1; it.read = 1; if (b) { delete b.antrag; b.antragD = S.day; } } }
  if ((S.post || []).filter(x => x.bau && !x.done && !x.firma).length >= 2) return;
  if (window.BAUANTRAG && !BAUANTRAG.ausbauOk()) return;   // BAUANTRAG: gemeinsamer Takt – nie am Tag eines Bauantrags
  for (const b of S.b) { const n = nextLv(b); if (!n || b.closed || b.antrag || upOwner(b) === 'stadt' || S.day - (b.antragD != null ? b.antragD : b.built || 0) < 3) continue;
    const m = antragMoney(b), a = m.ppl[0]; if (!a || (window.WOHL ? !window.WOHL.antragOk(m.geld, upC(n)) : m.geld < upC(n) * 0.5)) continue;   // WOHL: erst ab 150 % Erspartem
    const eager = 0.22 * (a.ziel === 'haus' || a.ziel === 'laden' ? 1.8 : 1) * ((window.ZL ? ZL.drang(a) >= 6 : a.stats.fleiss >= 7) /* 32-ZIEL: „zielstrebig“ gab es nie – Drang statt Eigenschaft */ ? 1.4 : 1) * (a.traits.includes('geizig') || a.traits.includes('gewohnheitstier') ? 0.5 : 1); if (R() > eager) continue;
    const need = Math.max(0, Math.ceil((upC(n) - (window.WOHL ? window.WOHL.antragAnteil(m.geld, upC(n)) : m.geld * 0.9)) / 10) * 10), nx = t('s_b_' + b.t + '_' + ((b.lv || 1) + 1));
    b.antrag = S.day; const fam = m.ppl.length > 1 && upOwner(b) === 'bewohner' ? t('s_fam', { n: a.last }) : P().name(a);
    const it32 = postAdd({ kind: 'antrag', bau: b.id, who: fam, pid: a.id, need, cost: upC(n), title: t('s_ba_title', { b: nx }), lines: [t(upOwner(b) === 'paechter' ? 's_ba_l1p' : 's_ba_l1', { a: bn(b), b: nx }), t(need ? 's_ba_l2need' : 's_ba_l2', { g: upC(n), n: need })] });
    P().bubble(a, 'idee', true); stat('antrag'); window.BAUANTRAG && BAUANTRAG.ausbauGepostet(); window.WIRT && WIRT.ausbauGepostet(); /* 32-WIRT */ if (window.BAUANTRAG && BAUANTRAG.autoAusbau) BAUANTRAG.autoAusbau(it32, b); /* 32-AUTO: still genehmigen, wenn eingestellt */ return; }   // BAUANTRAG
}
function antragChoices(it) {
  if (it.firma) return firmaChoices(it);   // r32s: Firmen-Antrag eines Bewohners
  const b = bOf(it.bau), n = b && nextLv(b); if (!b || !n || it.done || !b.antrag) return null; const foerder = it.need || Math.round(upC(n) * 0.3 / 10) * 10;
  const fin = (mode) => { it.done = 1; const m = antragMoney(b); if (mode === 'nein') { delete b.antrag; b.antragD = S.day + 3; for (const p of m.ppl) P().bubble(p, 'naja', true); stat('antragNein');   /* BAUANTRAG: Nein ohne Strafe (keine Laune, keine Erinnerung) */ toast(t('s_ba_no', { n: it.who })); return; }
    const city = mode === 'foerder' ? foerder : 0; if (city && S.gold < city) { it.done = 0; toast(t('s_no_geldX', { g: Math.ceil(city - S.gold) })); return; }
    let rest = window.WOHL ? Math.min(upC(n) - city, window.WOHL.antragAnteil(m.geld, upC(n))) : upC(n) - city; for (const p of m.ppl) { const pay = Math.min(Math.max(0, p.geld), rest / Math.max(1, m.ppl.length - m.ppl.indexOf(p))); p.geld -= pay; rest -= pay; }
    if (!levelUp(b, city)) { it.done = 0; return; }
    for (const p of m.ppl) { p.mood = clamp(p.mood + (city ? 3 : 2), -10, 10); p.glow = 3; p.fav = Math.min(100, p.fav + (city ? 20 : 8)); P().relief(p, 12); P().mem(p, 'ausbau', { t: b.t }); if (p.ziel === 'haus' && b.lv >= 3) p.zielOk = 1; P().bubble(p, city ? 'herz' : 'lachen', true); p.base = moodBase(p); }
    if (city) { fame(2, 'foerder'); stat('antragFoerder'); } else stat('antragOk'); toast(t(city ? 's_ba_doneF' : 's_ba_done', { n: it.who, b: bn(b) })); };
  const c = []; if (!it.need) c.push({ id: 'ok', label: t('s_ba_ok'), run: () => fin('ok') }); c.push({ id: 'foerder', label: t('s_ba_foerder', { g: foerder }), run: () => fin('foerder') }); c.push({ id: 'nein', label: t('s_ba_nein'), run: () => fin('nein') }); return c;
}
// ---------- Garten: die Bewohner richten ihn selbst ein (nach Geld, Vorlieben, etwas Zufall). Ohne Baumarkt nur Einfaches. ----------
// 1 Wäscheleine · 2 Holzstapel · 3 Blumentöpfe · 4 Gemüsebeet · 5 Pool · 6 Teich · 7 Carport · 8 Werkstatt · 9 Schaukel · 10 Blumenbeet
const GARTEN = { 1: { g: 6 }, 2: { g: 8, i: ['basteln', 'natur'] }, 3: { g: 8, i: ['natur', 'ruhe', 'kunst'] }, 4: { g: 35, shop: 1, i: ['natur', 'essen'] }, 5: { g: 160, shop: 1, i: ['sport', 'tanz'], big: 1, kids: 1 }, 6: { g: 90, shop: 1, i: ['tiere', 'ruhe', 'angeln'], big: 1 }, 7: { g: 220, shop: 1, i: ['autos'], big: 1 }, 8: { g: 190, shop: 1, i: ['basteln', 'autos'], big: 1 }, 9: { g: 60, shop: 1, kids: 2 }, 10: { g: 25, shop: 1, i: ['natur', 'kunst', 'klatsch'] } };
const baumarktOffen = () => S.b.find(b => b.t === 'baumarkt' && !b.closed && b.betrieb !== 'leer' && b.staff > 0);   // nur mit Personal
function gardenDay() {
  const bm = baumarktOffen();
  for (const b of S.b) { const d = BDEF[b.t]; if (!d.slots) continue; const g = b.garden || (b.garden = []); if (g.length >= d.slots) continue; const res = resOf(b.id).slice(); if (!res.length || R() > 0.3) continue;
    const a = res.filter(p => p.role !== 'schueler').sort((x, y) => y.geld - x.geld)[0]; if (!a) continue; const kids = res.some(p => p.age < 14), ints = [].concat(...res.map(p => p.interests));
    let best = 0, bs = 0; for (const k in GARTEN) { const it = GARTEN[k], c = +k; if (g.includes(c) || (it.shop && !bm) || (window.WOHL ? a.geld < window.WOHL.ladenPreis(it.g) + 150 : a.geld < it.g + 15) || (it.big && b.t === 'wohnwagen')) continue; if (b.t === 'huette' && it.big && g.length === 2 && (b.lv || 1) < 5 && c !== 6) continue;   /* das schmale Feld neben dem Haus fasst nichts Großes */
      const sc = 1 + (it.i || []).filter(x => ints.includes(x)).length * 1.5 + (it.kids && kids ? it.kids * 1.5 : 0) + (it.shop ? 0.8 : 0) + R() * 2; if (sc > bs) { bs = sc; best = c; } }
    if (!best) continue; const it = GARTEN[best]; a.geld -= window.WOHL ? window.WOHL.ladenPreis(it.g) : it.g; g.push(best);   /* WOHL */ if (it.shop && bm) { bm.cust++; bm.uses++; if (bm.betrieb === 'pacht') { const o = personById(bm.paechter); if (o) o.geld += it.g * 0.3; } else { const gain = it.g * 0.25; S.gold += gain; bm.earned += gain; led('s_l_betrieb', gain); } }
    for (const p of res) { p.mood = clamp(p.mood + 0.8, -10, 10); P().mem(p, 'garten', { g: best }); } P().bubble(a, 'lachen', true); stat('garten'); V() && V().changed('b', b); emit('event', { type: 'garden', b, item: best, p: a }); }
}
// Trailerpark: 4 oder mehr Wohnwagen nebeneinander → der hinterste trägt das Schild (entsteht von selbst)
let tpVer = '', tpSet = new Set();
function tpSign(b) { const k = occVer + ':' + S.b.length; if (tpVer !== k) { tpVer = k; tpSet = new Set(); const W = S.b.filter(o => o.t === 'wohnwagen'), seen = new Set();
    for (const w of W) { if (seen.has(w.id)) continue; const cl = [w], st = [w]; seen.add(w.id); while (st.length) { const c = st.pop(); for (const o of W) if (!seen.has(o.id) && gapTo(o, c.x, c.y, 2, 1) <= 1) { seen.add(o.id); cl.push(o); st.push(o); } } if (cl.length >= 4) { cl.sort((p, q) => (p.x + p.y) - (q.x + q.y) || p.y - q.y); tpSet.add(cl[0].id); if (!S.flags.trailerpark) { S.flags.trailerpark = 1; setTimeout(() => { toast(t('s_tp_neu'), true); fame(3, 'trailerpark'); }, 50); } } } }
  return tpSet.has(b.id); }
const litLevel = b => { const u = unitsOf(b); let n = 0; for (let i = 0; i < u; i++) if (inUnit(b, i).length) n++; return n ? Math.max(1, Math.round(n / u * 4)) : 0; };
function place(tp, x, y) {
  const d = BDEF[tp]; if (!d || d.paint) return false;
  if (d.fl) { if (d.paintObj) return paint(tp, x, y); if (S.gold < d.cost) { toast(t('s_no_geldX', { g: Math.ceil(d.cost - S.gold) })); return false; }   // FLAECHE: Park-Start 2×2 (Anbauen, wenn daneben ein Park liegt)
    if (!flCanStart(d.fl, x, y)) { toast(t(whyNot(tp, x, y) || 'cantPlace')); return false; } const r = flSetzen(d.fl, x, y); if (!r || !r.ok) return false;
    toast(t(r.neu.length ? 's_fl_neu' : 's_fl_an', { b: flName(d.fl), n: FLAECHE.get(r.ids[0]).n, m: FLAECHE.maxOf(r.ids[0]) })); hire(); return true; }
  if (S.stage < d.tier && !(window.BAUANTRAG && BAUANTRAG.erlaubt(tp))) { toast(t('s_needStage', { s: t('s_stage' + d.tier) })); return false; }   // MILO: Kapitel-Laden
  if ((d.rights || 0) > S.rights) { toast(t('s_needRights', { n: d.rights })); return false; }
  if (reqLock(tp)) { toast(t(reqLock(tp))); return false; }
  const baA = window.BAUANTRAG ? BAUANTRAG.anteil(tp) : 0;   // BAUANTRAG: Antragsteller (+ Kredit) zahlt seinen Anteil
  { const g0 = (S.gruend && S.gruend.t === tp && personById(S.gruend.pid) ? Math.min(Math.max(0, personById(S.gruend.pid).geld), S.gruend.share) : 0) + baA; if (S.gold + g0 < d.cost) { toast(t('s_no_geldX', { g: Math.ceil(d.cost - g0 - S.gold) })); return false; } }
  if (!canPlace(tp, x, y)) { toast(t(whyNot(tp, x, y) || 'cantPlace')); return false; }
  const gr = S.gruend && S.gruend.t === tp ? S.gruend : null, grP = gr && personById(gr.pid); if (grP) { const share = Math.min(Math.max(0, grP.geld), gr.share); grP.geld -= share; S.gold += share; led('s_l_bau', share); }
  const baZ = baA ? BAUANTRAG.zahle(tp) : 0; if (baZ) { S.gold += baZ; led('s_l_bau', baZ); }   // BAUANTRAG
  S.gold -= d.cost; led('s_l_bau', -d.cost); if (d.rights) S.rights -= d.rights;
  const dm = PD(tp); clearNature(x, y, dm.w, dm.h);
  const b = mkB(tp, x, y);
  S.b.push(b); buildOcc(); if (d.rooms) b.gOpen = S.day;   /* 28-GAST: Eröffnungstag */
  if (!d.paintObj) toast(t(d.lease ? 's_builtLease' : d.cap ? 's_builtHome' : 'built', { b: nm(tp) }));
  const bm = !d.flat && window.BAUMOMENT && !window.__BM_AUS;   // BAUMOMENT: Staub und Ton macht der Bau-Moment (sonst doppelt)
  for (let i = 0; i < (bm ? 0 : d.flat ? 5 : 18); i++) { const a = R() * Math.PI * 2; addP('dust', (x + dm.w / 2) * T + Math.cos(a) * dm.w * 8, (y + dm.h / 2) * T + Math.sin(a) * dm.h * 8, { vx: Math.cos(a) * 24, vy: Math.sin(a) * 24, vz: 10 + R() * 18, g: 60, life: 0.7 + R() * 0.3 }); }
  if (!bm) sfx(d.flat ? 'tick' : 'build'); stat('built_' + tp); stat('built'); if (window.ERTRAG) ERTRAG.gebaut(b);   /* 71-ERTRAG: erstes Liebhaberstück */
  V() && V().changed('b', b);
  if (grP) gruendDone(b, gr, grP);
  if (baZ) BAUANTRAG.gebaut(b);   // BAUANTRAG: Gebäude gehört dem Antragsteller (vor placeWaiting, damit niemand anderes einzieht)
  hire(); if (d.rooms) gastCalc(b);   /* 28-GAST: nach dem Einstellen gleich Gäste */
  boardReward(b); checkWishes(b); if (d.cap) placeWaiting(true); baseAll(boxOf(b)); emit('event', { type: 'built', b });   // TEMPO
  return true;
}
function canPaint(tp, x, y) {
  const d = BDEF[tp]; if (!d) return false; if (d.paintObj) return canPlace(tp, x, y); if (!d.paint) return false;
  if (x < 0 || y < 0 || x >= MW || y >= MH || !unlocked(x, y) || occ[y * MW + x] > 0 || flAt(x, y)) return false;   // FLAECHE: keine Straße/Wasser auf Flächen
  if (window.BESONDER && BESONDER.blocks(x, y)) return false;   // BESONDER
  if (window.HEXE && !HEXE.malOk(tp, x, y)) return false;   // 29-HEXE: in der Zone nur Feldweg (baumfrei)
  const cur = terrain[y * MW + x], nt = terrZiel(d, cur); if (nt < 0 || (cur === nt && !(window.WEGE32 && WEGE32.anders(tp, x, y)))) return false;   /* 32-WEG: gleiche Gelände-Art, andere Weg-Art = umwandeln */   // WEG: Straße/Feldweg über Wasser = Brücke/Steg
  if (d.fill && wasserSchutz(x, y)) return false;   // 29-WASSER: Brücke/Steg/Orte am Wasser bleiben
  if (d.terr === TER.WATER) { for (const b of S.b) { if (DB(b).decor) continue; const [a, c] = doorOf(b); if (a === x && c === y) return false; } if (cur) return false; }
  return true;
}
// WEG: Ziel-Gelände beim Malen: Straße auf Wasser/Steg → Brücke, Feldweg auf Wasser → Steg, Entfernen auf Brücke/Steg → Wasser; −1 = geht nicht
// 29-WASSER: Schutz beim Zuschütten → Text-Schlüssel (Grund) oder null. Brücke/Steg und Wasser direkt an Besonderheiten (Brook Mill, Hafen …).
// Die Bau-Mühle (Windmühle) braucht kein Wasser; künftige Gebäude am Wasser (z. B. Angelplatz) hier eintragen.
const WNEED = [];
function wasserSchutz(x, y) { if (x < 0 || y < 0 || x >= MW || y >= MH) return null; const k = terrain[y * MW + x]; if (k === TER.BRUECKE || k === TER.STEG) return 's_wf_bruecke'; if (k !== TER.WATER) return null;
  const BS = window.BESONDER; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= MW || Y >= MH) continue;
    if (BS && BS.blocks && BS.blocks(X, Y)) return BS.at && BS.at(X, Y) === 'muehle' ? 's_wf_muehle' : 's_wf_ort'; const id = occ[Y * MW + X]; if (id > 0) { const b = bOf(id); if (b && WNEED.includes(b.t)) return 's_wf_ort'; } }
  return null; }
function terrZiel(d, cur) { if (d.terr === TER.STREET) return cur === TER.WATER || cur === TER.STEG || cur === TER.BRUECKE /* 44-WEGE: Brücke bleibt Brücke, wenn man noch einmal darüber zieht (vorher wurde daraus Land im Wasser) */ ? TER.BRUECKE : d.terr;
  if (d.terr === TER.DIRT) return cur === TER.WATER || cur === TER.STEG /* 44-WEGE */ ? TER.STEG : cur === TER.BRUECKE ? -1 : d.terr;
  if (d.terr === TER.CROSS) return cur === TER.WATER || cur === TER.STEG || cur === TER.BRUECKE ? -1 : d.terr;
  if (d.fill) return cur === TER.WATER ? TER.GRASS : -1;   // 29-WASSER: Zuschütten nur auf offenem Wasser
  if (d === BDEF.road_remove) return cur === TER.BRUECKE || cur === TER.STEG ? TER.WATER : cur === TER.WATER ? -1 : d.terr;   // 29-WASSER: Wasser nicht mehr gratis weg (dafür „Zuschütten“)
  return d.terr; }
const PREIS = { 6: 40, 7: 12 };   // WEG: Brücke/Steg je Feld
function paintCost(tp, x, y) { /* 34-KREATIV */ if (GRA() /* 66-GELD */) return 0; const d = BDEF[tp]; if (!d || !d.paint || x < 0 || y < 0 || x >= MW || y >= MH) return d ? d.cost : 0; const cur = terrain[y * MW + x], nt = terrZiel(d, cur);   // WEG
  if (PREIS[nt]) return PREIS[nt]; if (d.wa && window.WEGE32) return WEGE32.kosten(tp, x, y, cur, nt); /* 32-WEG */ if (nt === TER.STREET && cur === TER.DIRT) return 6; return d.cost; }
function treesAt(x, y) { let n = 0; for (const o of objs) if (o.x === x && o.y === y && o.block && (o.kind === 'pine' || o.kind === 'dead' || o.kind === 'bush' || o.kind === 'rock')) n++; return n; }
function paint(tp, x, y, quiet) {
  const d = BDEF[tp]; if (d && d.flAb) { const r = flAbriss(x, y, x, y); return !!(r && r.felder); }   // FLAECHE
  if (d && d.fl) { const r = flMalen(d.fl, x, y, x, y); return !!(r && r.ids && r.ids.length); }
  if (d && d.paintObj) return S.gold >= d.cost && canPlace(tp, x, y) ? place(tp, x, y) : false;
  if (!canPaint(tp, x, y)) return false;
  const cost = paintCost(tp, x, y), nt = terrZiel(d, terrain[y * MW + x]);   // WEG
  if (S.gold < cost) { if (!quiet) toast(t('notEnough')); return false; }
  S.gold -= cost; if (cost) led('s_l_bau', -cost);
  { let wood = 0; for (const o of objs) if (o.x === x && o.y === y) wood += WOOD[o.kind] || 0; if (clearNature(x, y, 1, 1)) { stat('gefaellt'); if (wood) { S.gold += wood; led('s_l_bau', wood); } } }   // WEG: Bäume auf der Strecke = Fällen (Holzgeld, Fundstück-Zähler über VIEW.changed)
  terrain[y * MW + x] = nt; if (window.WEGE32) WEGE32.gesetzt(tp, x, y, nt); /* 32-WEG */ if (!malN) saveTer(); occVer++; terVer++; pathCache.clear(); seeC = null; fxVer = -1; wegSoon();   // WEG
  for (let i = 0; i < (malN ? (malN < 30 ? 2 : 0) : 5) /* 42-FLAECHE */; i++) addP('dust', x * T + 8 + (R() - 0.5) * 10, y * T + 8 + (R() - 0.5) * 10, { vx: (R() - 0.5) * 20, vy: (R() - 0.5) * 20, vz: 6 + R() * 10, g: 60, life: 0.5, col: d.terr === TER.WATER ? 'w' : '' });
  if (!malN) sfx(d.terr === TER.WATER || d.fill ? 'splash' : 'tick'); if (istStr(nt) || istFw(nt)) stat('roads');   // WEG
  V() && V().changed('t', { x, y });
  return true;
}
// ---------- 42-FLAECHE: ganze Rechtecke auf einmal (js/flaeche-weg.js) – Gelände einmal speichern, ein Ton; Rückgängig stellt genau das Entfernte wieder her ----------
let malN = 0;
function malListe(tp, L) { let n = 0; malN = L.length || 1; try { for (const [x, y] of L) { if (S.gold < paintCost(tp, x, y)) break; if (paint(tp, x, y, true)) n++; } } finally { malN = 0; } if (n) { saveTer(); const d = BDEF[tp]; sfx(d.terr === TER.WATER || d.fill ? 'splash' : 'tick'); saveSoon(); } return n; }
function terZurueck(L) { for (const [x, y, k, art] of L) { const i = y * MW + x; terrain[i] = k; if (art) (S.wegA || (S.wegA = {}))[i] = art; else if (S.wegA) delete S.wegA[i]; }   // L: [x, y, Gelände, Wege-Art]
  saveTer(); if (window.WEGE32) WEGE32.rebuild(); occVer++; terVer++; pathCache.clear(); seeC = null; fxVer = -1; pcache.k = ''; wegSoon(); for (const [x, y] of L) V() && V().changed('t', { x, y }); saveSoon(); }
const dekoGeld = b => GRA() /* 66-GELD */ ? 0 : Math.round((DB(b).cost || 0) * 0.3);   // wie demolish
function dekoWeg(L) { const ids = new Set(L.map(b => b.id)); if (!ids.size) return 0; let g = 0; S.b = S.b.filter(b => !ids.has(b.id));
  for (const p of S.people) { if (ids.has(p.loc)) { P().leave(p); p.st = 'out'; p.act = { type: 'warten', until: 0 }; } if (p.act && (ids.has(p.act.bid) || (p.act.then && ids.has(p.act.then.bid)))) { p.act = { type: 'warten', until: 0 }; if (p.st === 'walk') { p.path = []; p.st = 'out'; } } }
  for (const b of L) g += dekoGeld(b); S.gold += g; if (g) led('s_l_bau', g); window.SND && SND.play('abriss'); buildOcc(); pcache.k = ''; for (const b of L) if (V()) { V().changed('b', b); V().unsel(b); } saveSoon(); return g; }
function dekoZurueck(L) { for (const b of L) if (!bOf(b.id)) S.b.push(b); buildOcc(); pcache.k = ''; const a = window.__BM_AUS; window.__BM_AUS = 1; try { for (const b of L) V() && V().changed('b', b); } finally { window.__BM_AUS = a; } saveSoon(); }   // ohne Bau-Moment
function flZurueck(q) { const FL = FLAECHE.FL, D = FLAECHE.D; for (const id of q.neu) delete D.list[id]; for (const id in q.f) { D.list[id] = JSON.parse(JSON.stringify(q.f[id])); for (const i of q.z[id]) FL[i] = +id; }
  for (const id of q.neu.concat(Object.keys(q.f).map(Number))) FLAECHE.beruehren(id); const box = []; for (const id in q.f) { const b = q.f[id].box; box.push([b[0], b[1]], [b[2], b[3]]); } flChanged(box); saveSoon(); }
function geldBuchen(v) { S.gold += v; led('s_l_bau', v); }
function demolish(b, still) {
  const d = DB(b); if (d.fixed) return toast(t('s_fixed'));
  const ai = abrissInfo(b); if (ai.n && !ai.geht) return toast(t('s_ab_kein'));   // 32-ABRISS: bewohnt geht immer – nur nicht das allerletzte Zuhause
  if (still !== true) window.SND && SND.play('abriss'); let um = null; if (ai.n) um = abrissUmzug(b);   // 32-ABRISS: Bewohner ziehen vorher um
  S.b = S.b.filter(x => x !== b);
  for (const p of S.people) { if (p.loc === b.id) { P().leave(p); p.st = 'out'; p.act = { type: 'warten', until: 0 }; } if (p.job === b.id) { p.job = 0; pDirty(); p.pacht = 0; P().hit(p, 14, 'jobweg'); P().mem(p, 'jobweg', { t: b.t }); P().init(p); } else if (p.pacht === b.id) p.pacht = 0; /* 32-ABRISS */ if (p.act && (p.act.bid === b.id || (p.act.then && p.act.then.bid === b.id))) { p.act = { type: 'warten', until: 0 }; if (p.st === 'walk') { p.path = []; p.st = 'out'; } } /* 32-ABRISS */ }
  if (um) { setTimeout(() => toast(um.gast ? t(um.gast >= um.n ? 's_ab_gastA' : 's_ab_gast', { n: um.n, g: um.gast }) : t('s_ab_ok', { n: um.n }), true), 60); emit('event', { type: 'abriss', b, um }); }   // 32-ABRISS
  const back = GRA() /* 34-KREATIV · 66-GELD */ ? 0 : Math.round(preisVon(b) /* 71-ERTRAG */ * 0.3); S.gold += back; if (back) led('s_l_bau', back);
  buildOcc(); V() && V().changed('b', b); V() && V().unsel(b); hire();
}
// 32-ABRISS: Bewohntes Haus abreißen – Rückfrage zeigt die Zahl (abrissInfo), danach zieht jeder Haushalt sofort um: freie passende Wohnung (Familie zusammen, nahe Arbeit/Schule),
// sonst übergangsweise bei Familie/Freunden im Ort (p.gast) und ganz vorne auf der Warteliste (gastUmzug, bei jedem placeWaiting zuerst). Nie obdachlos, keine Strafe, nur eine kleine Laune-Delle.
const abWohn = (c, b) => c !== b && DB(c).cap && !c.closed && !c.ohneWeg;
function abrissInfo(b) { const d = b && DB(b); if (!d || !d.cap) return { n: 0, hh: 0, geht: true }; const res = resOf(b.id); if (!res.length) return { n: 0, hh: 0, geht: true };
  return { n: res.length, hh: new Set(res.map(p => p.hh || -p.id)).size, geht: S.b.some(c => abWohn(c, b)) }; }
function abZiel(hh, aus) {   // beste freie Wohnung für den Haushalt → { c, u, aff } oder null
  const anker = []; for (const o of hh) { const j = bOf(o.job) || bOf(o.pacht); if (j && j !== aus) anker.push(j); if (o.role === 'schueler') for (const s of S.b) if (DB(s).schule && !s.closed && s !== aus) anker.push(s); }
  let best = null, bs = 1e9; for (const c of S.b) { const d = DB(c); if (!abWohn(c, aus) || c.t === 'hof' || !wantsHome(hh, c)) continue; const u = unitFor(c, hh); if (u < 0) continue;
    let dist = 0; if (anker.length) { dist = 1e9; for (const a of anker) dist = Math.min(dist, gapTo(a, c.x, c.y, d.w || 1, d.h || 1)); }
    const aff = canAfford(hh, c), sc = dist + (aff ? 0 : 30) + (inUnit(c, u).length ? 8 : 0) - wohnwert(c) * 2; if (sc < bs) { bs = sc; best = { c, u, aff }; } }
  return best; }
function abEinzug(hh, z, von) { for (const o of hh) { o.home = z.c.id; o.unit = z.u; o.umzT = S.day; delete o.gast; if (!z.aff) o.sozial = 1; P().mem(o, 'umzug', { t: z.c.t }); o.base = moodBase(o);
    if (o.act && (o.act.type === 'schlaf' || o.act.type === 'zuhause')) { P().leave(o); o.act = { type: 'warten', until: 0 }; o.st = 'out'; } } pDirty(); for (const hb of [von, z.c]) if (hb && DB(hb).units) V() && V().changed('b', hb); }
function abGastbei(hh, aus) {   // Gastgeber: Familie > Freunde > Nachbarn mit der kleinsten Wohnung-Belegung → { c, u, w }
  let best = null, bs = -1e9; for (const q of S.people) { if (!q.home || q.home === aus.id || q.gast || hh.includes(q)) continue; const c = bOf(q.home); if (!c || !abWohn(c, aus)) continue;
    let k = 0; for (const m of hh) k = Math.max(k, window.FAM && FAM.related && FAM.related(m, q) ? 100 : m.last && m.last === q.last ? 60 : (m.rel && m.rel[q.id]) || 0);
    const sc = k - unitOf(c.id, q.unit || 0).length * 15 - (c.t === 'seniorenheim' || c.t === 'studentenheim' ? 40 : 0); if (sc > bs) { bs = sc; best = { c, u: q.unit || 0, w: q.id }; } }
  if (!best) { const c = S.b.find(x => abWohn(x, aus)); if (c) best = { c, u: 0, w: 0 }; } return best; }
function abrissUmzug(b) {
  const res = resOf(b.id).slice(), grp = new Map(); for (const p of res) { const k = p.hh || -p.id; if (!grp.has(k)) grp.set(k, []); grp.get(k).push(p); }
  let n = 0, gast = 0; const L = [...grp.values()].sort((a, c) => c.length - a.length);
  for (const hh of L) { n += hh.length;
    for (const o of hh) { o.mood = clamp((o.mood || 0) - 0.8, -10, 10); P().hit(o, 4, 'abriss'); P().mem(o, 'abriss', { t: b.t }); delete o.heimF;
      if (o.loc === b.id) { P().leave(o); o.st = 'out'; o.act = { type: 'warten', until: 0 }; } }
    const ik = hh.filter(o => o.internat && bOf((personById(o.internat) || {}).home));   // Internatskind: zurück zu den Eltern
    for (const o of ik) { const el = personById(o.internat), eh = bOf(el.home); o.home = eh.id; o.unit = el.unit || 0; delete o.internat; o.umzT = S.day; P().mem(o, 'umzug', { t: eh.t }); o.base = moodBase(o); hh.splice(hh.indexOf(o), 1); }
    if (!hh.length) continue;
    const z = abZiel(hh, b); if (z) { abEinzug(hh, z, b); stat('umzug'); continue; }
    const g = abGastbei(hh, b); if (!g) continue; gast += hh.length;
    for (const o of hh) { o.home = g.c.id; o.unit = g.u; o.gast = { h: g.c.id, d: S.day, v: b.t, w: g.w }; P().mem(o, 'abrissG', { t: g.c.t }); o.base = moodBase(o); }
    pDirty(); if (DB(g.c).units) V() && V().changed('b', g.c); stat('abrissGast'); }
  pDirty(); stat('abrissBewohnt'); return { n, gast }; }
function gastUmzug() {   // 32-ABRISS: Gäste suchen zuerst (vor allen Zuzüglern); erledigt sich auch, wenn sie anders umgezogen sind
  if (!S.people.some(p => p.gast)) return 0; let n = 0; const seen = new Set();
  for (const p of S.people) { const g = p.gast; if (!g || seen.has(p)) continue; const h = bOf(p.home);
    if (!h || p.home !== g.h || p.gone) { delete p.gast; continue; }
    const un = unitOf(h.id, p.unit || 0); if (!un.some(o => !o.gast)) { for (const o of un) delete o.gast; pDirty(); continue; }   // Gastgeber ausgezogen → Wohnung gehört jetzt ihnen
    const hh = un.filter(o => o.gast && (o.hh || -o.id) === (p.hh || -p.id)); hh.forEach(o => seen.add(o)); if (n >= 4) continue;
    const z = abZiel(hh, null); if (!z || z.c === h) continue; abEinzug(hh, z, h); for (const o of hh) { P().relief(o, 10); o.glow = 2; } n++; stat('umzug');
    toast(t('s_umzug', { n: hh.length > 1 ? t('s_fam', { n: p.last }) : P().name(p), b: bn(z.c) })); emit('event', { type: 'moved', people: hh, from: h, to: z.c, why: 'abriss' }); }
  return n; }
if (window.I18N) { Object.assign(I18N.de, { s_ab_ask: 'Hier wohnen {n} Leute – sie suchen sich eine neue Wohnung.', s_ab_ask1: 'Hier wohnt 1 Person – sie sucht sich eine neue Wohnung.', s_ab_ja: 'Ja, abreißen', s_ab_nein: 'Nein', s_ab_kein: 'Das ist das letzte Zuhause im Ort – erst eine andere Wohnung bauen.', s_ab_ok: 'Abgerissen – alle {n} haben eine neue Wohnung.', s_ab_gast: 'Abgerissen – {g} von {n} wohnen vorerst bei Freunden.', s_ab_gastA: 'Abgerissen – sie wohnen vorerst bei Freunden.', s_ab_hint: 'Gibt es keine freie Wohnung, kommen sie bei Familie oder Freunden unter und stehen ganz vorne auf der Warteliste.',
    s_ws_gast: 'wohnt übergangsweise bei Bekannten', s_ab_w: 'sucht Wohnung – Haus abgerissen, wohnt bei {n} ({b}), ganz vorne auf der Warteliste', s_ab_w0: 'sucht Wohnung – Haus abgerissen, wohnt übergangsweise im {b}, ganz vorne auf der Warteliste', s_m_abriss: 'Zuhause abgerissen ({b})', s_m_abrissG: 'wohnt übergangsweise: {b}', s_why_abriss: 'Zuhause abgerissen' });
  Object.assign(I18N.en, { s_ab_ask: '{n} people live here – they will look for a new home.', s_ab_ask1: '1 person lives here – they will look for a new home.', s_ab_ja: 'Yes, demolish', s_ab_nein: 'No', s_ab_kein: 'This is the last home in town – build another one first.', s_ab_ok: 'Demolished – all {n} have a new home.', s_ab_gast: 'Demolished – {g} of {n} stay with friends for now.', s_ab_gastA: 'Demolished – they stay with friends for now.', s_ab_hint: 'If no home is free, they stay with family or friends and are first on the waiting list.',
    s_ws_gast: 'staying with friends for now', s_ab_w: 'looking for a home – house demolished, staying with {n} ({b}), first on the waiting list', s_ab_w0: 'looking for a home – house demolished, staying at the {b} for now, first on the waiting list', s_m_abriss: 'home demolished ({b})', s_m_abrissG: 'staying for now: {b}', s_why_abriss: 'home demolished' }); }
// Alte Gebäude herrichten (Rathaus, geschlossene Bäckerei)
const RENO = { rathaus: 0, baeckerei: 500 };   // Rathaus: Rosie zahlt aus der Keksdose
function renovate(b) {
  if (!b || !b.closed) return false; const c = b.t in RENO ? RENO[b.t] : Math.round(preisVon(b) /* 71-ERTRAG */ * 0.4);
  if (S.gold < c) { toast(t('notEnough')); return false; }
  S.gold -= c; led('s_l_bau', -c); b.closed = 0; S.flags['reno_' + b.t] = 1; if (window.WEG) WEG.rebuild();   /* WEG2 */
  sparkle((b.x + 1) * T, (b.y + 1) * T); sfx('combo'); toast(t('s_renovated', { b: bn(b) })); V() && V().changed('b', b); hire(); emit('event', { type: 'renovated', b }); return true;
}

// ---------- Nachbar-Wirkung (Lärm / Abgas / Anziehung) und Grundstückswert ----------
let fxVer = -1; const FXL = new Float32Array(MW * MH), FXA = new Float32Array(MW * MH), FXP = new Float32Array(MW * MH);
function calcFx() {
  const fv = occVer * 64 + (((window.ENTSCH && ENTSCH.fxVer) || 0) & 63); if (fxVer === fv) return; fxVer = fv;   /* ENTSCH: Filter ändert Abgas-Ring */ FXL.fill(0); FXA.fill(0); FXP.fill(0);
  const add = (cx, cy, r, L, A, Pv) => { for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(MH - 1, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(MW - 1, cx + r); x++) { const dd = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (dd > r + 0.5) continue; const k = 1 - dd / (r + 1), i = y * MW + x; FXL[i] += L * k; FXA[i] += A * k; FXP[i] += Pv * k; } };
  for (const b of S.b) { const d = DB(b), f = d.fx; if (!f || b.closed || b.betrieb === 'leer' || (d.decor && window.REPARATUR && REPARATUR.dunkel(b))) continue; add(b.x + d.w / 2, b.y + d.h / 2, f.r + Math.max(d.w, d.h) / 2, f.L || 0, (f.A || 0) * (b.filter ? 0.35 : 1), f.P || 0); }   /* ENTSCH: Filter */
  if (flOn()) for (const q of FLAECHE.quellen()) if (q.fx) add(q.x + q.w / 2, q.y + q.h / 2, q.fx.r + (q.typ === 'park' && q.lv >= 3 ? 1 : 0) + Math.max(q.w, q.h) / 2, q.fx.L || 0, q.fx.A || 0, q.fx.P || 0);   // FLAECHE
  if (window.REPARATUR) for (const q of REPARATUR.fxQuellen) add(q.x + 0.5, q.y + 0.5, q.r, q.L || 0, 0, q.P);   // REPARATUR R6: Müll/Schmiererei stören die Nachbarn
  for (const o of objs) if (o.kind === 'pine' || o.kind === 'bush') add(o.x + 0.5, o.y + 0.5, 2, 0, 0, 0.25);
  if (window.WEGE32) for (const q of WEGE32.fxQuellen()) add(q.x + 0.5, q.y + 0.5, q.r, q.L, 0, q.P);   /* 32-WEG: kleine Wirkung je Weg-Art */
  for (let i = 0; i < MW * MH; i++) if (terrain[i] === TER.WATER) add(i % MW + 0.5, ((i / MW) | 0) + 0.5, 3, 0, 0, 0.3);
}
function effectsAt(x, y) { calcFx(); const i = clamp(y, 0, MH - 1) * MW + clamp(x, 0, MW - 1); return { laerm: +FXL[i].toFixed(2), abgas: +FXA[i].toFixed(2), anziehung: +Math.min(6, FXP[i]).toFixed(2) }; }
function landValue(x, y) { const e = effectsAt(x, y); let road = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 2]]) if (isRoad(x + dx, y + dy)) road = 8; return Math.round(clamp(62 + e.anziehung * 12 - e.laerm * 14 - e.abgas * 18 + road, 20, 160)); }
// Lage eines Bauplatzes (x, y, w, h): alle Ausstrahlungen ringsum, gewichtet nach der Bewohner-Gruppe. Nah = voller Wert, am Rand = halber Wert.
// TEMPO: Math.hypot für 2 Werte, Bit-genau wie V8 (Kahan-Summe, Skalierung mit dem Maximum), aber ohne Aufruf-Overhead
const hyp2 = (a, b) => { a = Math.abs(a); b = Math.abs(b); if (a !== a || b !== b) return a === Infinity || b === Infinity ? Infinity : NaN; const m = a > b ? a : b; if (m === Infinity) return Infinity; if (m === 0) return 0; let n = a / m, sum = n * n, c = (sum - 0) - n * n; n = b / m; const s = n * n - c; return Math.sqrt(sum + s) * m; };
const gapTo = (b, x, y, w, h) => { const d = DB(b), dx = Math.max(0, b.x - (x + w), x - (b.x + d.w)), dy = Math.max(0, b.y - (y + h), y - (b.y + d.h)); return hyp2(dx, dy); };
const AUR = new WeakMap(), auMaxR = au => { let m = AUR.get(au); if (m === undefined) { m = -1; for (const a of au) { if (typeof a[2] !== 'number' || !(a[2] >= 0)) { m = Infinity; break; } if (a[2] > m) m = a[2]; } if (!(m >= 0)) m = Infinity; AUR.set(au, m); } return m; };   // TEMPO: größte Reichweite einer Ausstrahlungs-Liste
const auVal = (v, r, gap) => gap > r ? 0 : gap <= r / 2 ? v : v / 2;
const lgOn = b => !b.closed && (b.betrieb !== 'leer' || !DB(b).lease) && !(window.REPARATUR && DB(b).decor && REPARATUR.dunkel(b));   // REPARATUR R7: dunkle Laterne zählt nicht zur Lage
// Gruppe eines Haushalts: Familie (Kinder) > Rentner > Junge/Studenten > Pendler (Auto + Arbeit) > Paar > Single
const grpOf = ms => !ms.length ? 'alle' : ms.some(m => m.role === 'schueler' || m.age < 14) ? 'familie' : ms.every(m => m.role === 'rentner' || m.age > 62) ? 'rentner' : ms.every(m => m.age < 26) ? 'jugend' : ms.some(m => m.auto && m.job) ? 'pendler' : ms.length > 1 ? 'paar' : 'single';
function homeGroup(b) { const d = DB(b); if (!d || !d.cap) return 'alle'; if (d.zg) return d.zg; if ((d.units || 1) > 1) return 'alle'; return grpOf(resOf(b.id).slice()); }
// TEMPO: Raster der Gebäude (Index in S.b) für lageAt im Stapel – nur wer nah genug für eine Ausstrahlung (oder „gleiches Haus daneben“) ist
function lgNear(x, y, w, h) {
  let G0 = BAT.lgG; if (G0 === undefined) { const L = BAT.lg; let R = 1, Wm = 1, Hm = 1; for (const [, e] of L) { if (e.au) R = Math.max(R, auMaxR(e.au)); Wm = Math.max(Wm, e.w || 1); Hm = Math.max(Hm, e.h || 1); }
    if (!isFinite(R) || !isFinite(Wm) || !isFinite(Hm)) G0 = null; else { const c = new Map(); L.forEach(([b], i) => { const k = Math.floor(b.x / 8) * 4096 + Math.floor(b.y / 8), l = c.get(k); if (l) l.push(i); else c.set(k, [i]); }); G0 = { c, R, Wm, Hm }; }
    BAT.lgG = G0; }
  if (!G0) return null; const { c, R, Wm, Hm } = G0, out = [];
  for (let cx = Math.floor((x - R - Wm - 1) / 8), cx1 = Math.floor((x + w + R + 1) / 8); cx <= cx1; cx++) for (let cy = Math.floor((y - R - Hm - 1) / 8), cy1 = Math.floor((y + h + R + 1) / 8); cy <= cy1; cy++) { const l = c.get(cx * 4096 + cy); if (l) for (const i of l) out.push(i); }
  return out.sort((a, b) => a - b);
}
function lageAt(tp, x, y, ign, grp) {
  const d = (ign ? DB({ t: tp, r: ign.r }) : PD(tp)) || { w: 1, h: 1 }, g = grp || (ign ? homeGroup(ign) : (BDEF[tp] && BDEF[tp].zg) || 'alle'), W = GW[g] || GW.alle, rows = {}, kinds = {};
  const add = (k, name, v, kk) => { if (!v) return; const r = rows[k] || (rows[k] = { id: k, name, v: 0, n: 0, k: kk }); r.v += v; r.n++; };
  let small = 0, same = 0;
  const LG = BAT ? BAT.lg || (BAT.lg = S.b.map(b => [b, DB(b), lgOn(b)])) : null;   // TEMPO
  const IX = LG ? lgNear(x, y, d.w, d.h) : null;   // TEMPO: im Stapel nur Gebäude in Reichweite (gleiche Reihenfolge)
  for (let ii = 0, ln = IX ? IX.length : LG ? LG.length : S.b.length; ii < ln; ii++) { const li = IX ? IX[ii] : ii; const b = LG ? LG[li][0] : S.b[li]; if (b === ign) continue; const e = LG ? LG[li][1] : DB(b), au = e.au;
    if (d.cap && e.cap && b.t === tp && gapTo(b, x, y, d.w, d.h) <= 1) same++;
    if (!au || !(LG ? LG[li][2] : lgOn(b))) continue; { const mr = auMaxR(au), dx = Math.max(0, b.x - (x + d.w), x - (b.x + e.w)), dy = Math.max(0, b.y - (y + d.h), y - (b.y + e.h)); if (dx > mr || dy > mr) continue; }   // TEMPO: zu weit weg für jede Ausstrahlung (Abstand ≥ dx, dy) → trägt nichts bei
    const gap = gapTo(b, x, y, d.w, d.h); let v = 0, best = null, bv = 0; const kv = {};
    for (const a of au) { const w = auVal(a[1], a[2], gap) * W[a[0]]; if (!w) continue; v += w; kv[a[0]] = (kv[a[0]] || 0) + w; if (Math.abs(w) > bv) { bv = Math.abs(w); best = a[0]; } }
    if (!best) continue;
    if (e.decor || e.paintObj) { if (Math.abs(small + v) > 4) continue; small += v; }
    for (const k in kv) kinds[k] = (kinds[k] || 0) + kv[k];
    add(b.t, bn(b), v, best); }
  if (flOn()) for (const q of flQuellen()) { const dx = Math.max(0, q.x - (x + d.w), x - (q.x + q.w)), dy = Math.max(0, q.y - (y + d.h), y - (q.y + q.h)); if (dx > q.mr || dy > q.mr) continue;   // FLAECHE: Flächen strahlen aus wie Gebäude (Box)
    const gap = hyp2(dx, dy); let v = 0, best = null, bv = 0; const kv = {}; for (const a of q.au) { const w = auVal(a[1], a[2], gap) * W[a[0]]; if (!w) continue; v += w; kv[a[0]] = (kv[a[0]] || 0) + w; if (Math.abs(w) > bv) { bv = Math.abs(w); best = a[0]; } }
    if (!best) continue; for (const k in kv) kinds[k] = (kinds[k] || 0) + kv[k]; add('fl_' + q.typ, flName(q.typ), v, best); }
  let nat = 0, wat = 0; for (const o of objs) if ((o.kind === 'pine' || o.kind === 'bush') && Math.max(Math.abs(o.x - x - (d.w - 1) / 2), Math.abs(o.y - y - (d.h - 1) / 2)) <= 2 + d.w / 2) nat++;
  for (let j = -2; j < d.h + 2; j++) for (let i = -2; i < d.w + 2; i++) { const k = ter(x + i, y + j); if (k === TER.WATER) wat++; }
  const gn = (Math.min(2, Math.floor(nat / 2)) + (wat ? Math.min(2, 1 + (wat > 3 ? 1 : 0)) : 0)) * W.gruen; if (gn) { kinds.gruen = (kinds.gruen || 0) + gn; }
  add('natur', t('s_lg_natur'), Math.min(2, Math.floor(nat / 2)) * W.gruen, 'gruen'); add('wasser', t('s_lg_wasser'), (wat ? Math.min(2, 1 + (wat > 3 ? 1 : 0)) : 0) * W.gruen, 'gruen');
  let st = 0; for (let j = -1; j <= d.h; j++) for (let i = -1; i <= d.w; i++) { const k = ter(x + i, y + j); if (istStr(k)) st = 1; }   /* WEG */ if (st && d.cap) { const nA = BAT ? (BAT.nA !== undefined ? BAT.nA : (BAT.nA = S.people.filter(p => p.auto).length)) : S.people.filter(p => p.auto).length, v = (nA >= 12 ? -2 : -1) * W.verkehr; kinds.verkehr = (kinds.verkehr || 0) + v; add('strasse', t(nA >= 12 ? 's_lg_verkehr' : 's_lg_strasse'), v, 'verkehr'); }
  if (same && d.cap) add('gleich', t('s_lg_gleich', { b: nm(tp) }), Math.min(3, same), 'leben');
  let total = 0; for (const k in rows) total += rows[k].v;
  const items = Object.values(rows).map(r => Object.assign(r, { raw: r.v, v: Math.round(r.v) })).filter(r => r.v).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)); total = Math.round(total);
  const key = total >= 8 ? 'top' : total >= 4 ? 'gut' : total >= -1 ? 'normal' : total >= -5 ? 'maessig' : 'schlecht';
  return { total, key, label: t('s_lg_' + key), items, kinds, grp: g };
}
const lgCache = new Map(); let lgVer = -1;
const lageOf = b => { const k = occVer + ':' + S.b.length + ':' + S.people.length; if (lgVer !== k) { lgVer = k; lgCache.clear(); } let v = lgCache.get(b.id); if (v === undefined) { v = lageAt(b.t, b.x, b.y, b); lgCache.set(b.id, v); } return v; };
// Wie eine Gruppe die Ausstrahlungen eines Gebäudes spürt (volle Stärke): Summe + stärkste Art mit Vorzeichen
function grpFeel(au, g) { const W = GW[g] || GW.alle; let v = 0, k = null, kv = 0, why = ''; for (const a of au) { const w = a[1] * W[a[0]]; v += w; if (Math.abs(w) > Math.abs(kv) || !k) { kv = w; k = a[0]; why = a[3] || ''; } } return { g, v, k, kv, why }; }
const auPhrase = o => { const sg = o.kv > 0.05 ? '_p' : o.kv < -0.05 ? '_m' : '_0', k1 = 's_au_' + o.k + sg + '_' + o.why; return t(window.I18N && (I18N[window.LANG] || I18N.de)[k1] ? k1 : 's_au_' + o.k + sg); };
// Wirkung eines (geplanten) Gebäudes auf die Häuser ringsum: Gesicht je Haus + Gruppen-Sätze für die Tafel
function lageEffect(tp, x, y) {
  const d = PD(tp), au = d && d.au; if (!au) return null; const homes = [], seen = {};
  for (const h of S.b) { const hd = DB(h); if (!hd.cap || h.closed) continue; const gap = gapTo(h, x, y, d.w, d.h), g = homeGroup(h), W = GW[g]; let dv = 0; const ks = [];
    for (const a of au) { const w = auVal(a[1], a[2], gap) * W[a[0]]; if (!auVal(a[1], a[2], gap)) continue; dv += w; ks.push([a[0], w]); }
    if (!ks.length) continue; ks.sort((p, q) => Math.abs(q[1]) - Math.abs(p[1])); homes.push({ id: h.id, x: h.x, y: h.y, w: hd.w, h: hd.h, g, dv, face: dv > 0.4 ? 'g' : dv < -0.4 ? 'r' : 'n', ks: ks.map(k => k[0]) }); if (g !== 'alle') seen[g] = 1; }
  let gs = Object.keys(seen).map(g => grpFeel(au, g));
  if (gs.length < 2) { const all = GRP.map(g => grpFeel(au, g)).sort((a, b) => a.v - b.v), lo = all[0], hi = all[all.length - 1]; for (const c of [lo, hi]) if (gs.length < 2 && !gs.some(o => o.g === c.g)) gs.push(c); }
  gs = gs.sort((a, b) => a.v - b.v).slice(0, 3);
  return { v: d.lg[0], r: d.lg[1], au, homes, n: homes.length, good: homes.filter(h => h.face === 'g').length, bad: homes.filter(h => h.face === 'r').length,
    lines: gs.map(o => ({ g: o.g, v: o.v, k: o.k, txt: t('s_grp_' + o.g) + ': ' + auPhrase(o) })) };
}
function lageInfo(tp, x, y) { const d = BDEF[tp]; if (!d || d.paint) return null; const o = { home: !!d.cap, eff: lageEffect(tp, x, y), kombo: komboAt(tp, x, y) }; if (d.cap) { Object.assign(o, lageAt(tp, x, y)); if (!d.zg) { const sc = GRP.map(g => ({ g, v: lageAt(tp, x, y, null, g).total })).sort((a, b) => b.v - a.v); o.best = sc[0]; o.worst = sc[sc.length - 1]; } } return o; }
// Wärmekarte: Lage je Feld (für ein 1×1-Haus, Durchschnittsbewohner), nur neu gerechnet, wenn sich die Stadt ändert
let lmVer = '', LM = null;
function lageMap() { const k = occVer + ':' + S.b.length; if (lmVer === k && LM) return LM; lmVer = k; LM = new Float32Array(MW * MH);
  for (const b of S.b) { const e = DB(b), au = e.au; if (!au || !lgOn(b)) continue; const r = e.lg[1]; for (let y = Math.max(0, b.y - r); y < Math.min(MH, b.y + e.h + r); y++) for (let x = Math.max(0, b.x - r); x < Math.min(MW, b.x + e.w + r); x++) { const gap = gapTo(b, x, y, 1, 1); for (const a of au) LM[y * MW + x] += auVal(a[1], a[2], gap); } }
  if (flOn()) for (const q of flQuellen()) { const r = q.mr; for (let y = Math.max(0, q.y - r); y < Math.min(MH, q.y + q.h + r); y++) for (let x = Math.max(0, q.x - r); x < Math.min(MW, q.x + q.w + r); x++) { const gap = hyp2(Math.max(0, q.x - (x + 1), x - (q.x + q.w)), Math.max(0, q.y - (y + 1), y - (q.y + q.h))); for (const a of q.au) LM[y * MW + x] += auVal(a[1], a[2], gap); } }   // FLAECHE
  return LM; }
const flQuellen = () => { if (!flOn()) return []; const k = occVer; if (flQuellen.k === k) return flQuellen.v; flQuellen.k = k; return flQuellen.v = FLAECHE.quellen().filter(q => q.au && q.au.length).map(q => Object.assign(q, { mr: Math.max(...q.au.map(a => a[2])) })); };   // FLAECHE
const lageSources = () => S.b.filter(b => DB(b).au && lgOn(b)).map(b => { const e = DB(b), m = e.au.slice().sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]))[0]; return { t: b.t, dec: e.decor || e.paintObj ? 1 : 0, x: b.x, y: b.y, w: e.w, h: e.h, v: e.lg[0], r: e.lg[1], k: m[0], kv: m[1], au: e.au }; });
const wohnwert = b => clamp(lageOf(b).total / 3, -3, 3);
// Miete je Haus: 3 Stufen. Gute Lage verträgt mehr Miete. unmut > 0 drückt die Stimmung, ab 0.3 gibt es Beschwerden und später Auszug.
const RENT = [1, 1.3, 1.6];
const rentLv = b => { const m = b.mf || 1; return m >= 1.45 ? 2 : m >= 1.15 ? 1 : 0; };
const rentUnmut = b => Math.max(0, (b.mf || 1) - 1 - clamp(lageOf(b).total, 0, 9) * 0.03);
const RENT_PKT = [1, 0, -2];   // 31-MIETLAGE: Miete in Lage-Punkten (normal +1, höher 0, sehr hoch −2)
// Fans und Gegner: wer gehört zu welcher Gruppe?
function groupsOf(p) { const g = []; if (p.age < 26) g.push('jung'); if (p.age > 60) g.push('alt'); if (resOf(p.home).some(o => o.role === 'schueler' && o !== p)) g.push('familie'); if (p.arch === 'arbeiter') g.push('arbeiter'); if (P().ARCH[p.arch].land) g.push('land'); if (p.arch === 'gothic') g.push('gothic'); if (p.inc >= 4) g.push('fein'); return g; }
function fanSrc() { const o = []; for (const b of S.b) { const d = DB(b); if ((!d.fans && !d.gegner) || b.closed || b.betrieb === 'leer') continue; o.push(b, d); } return o; }   // TEMPO: Fan-/Gegner-Quellen in S.b-Reihenfolge
function fanScore(p, h, src) { let v = 0; const g = groupsOf(p); src = src || (BAT ? BAT.fan || (BAT.fan = fanSrc()) : fanSrc()); for (let i = 0; i < src.length; i += 2) { const b = src[i], d = src[i + 1]; const dd = Math.abs(b.x - h.x) + Math.abs(b.y - h.y); if (dd > 7) continue; if (d.fans && d.fans.some(x => g.includes(x))) v += 0.5; if (d.gegner && dd <= 5 && d.gegner.some(x => g.includes(x))) v -= 0.7; } return clamp(v, -2, 2); }

// ---------- Wirtschaft ----------
function led(k, v) { const L = S.ledger; L.today[k] = (L.today[k] || 0) + v; L.month[k] = (L.month[k] || 0) + v; }
const taxG = () => S.tax.grund / 10, taxW = () => S.tax.gewerbe / 15;
// Zufriedenheit → Arbeitsleistung (ca. 60–110 %)
const perf = p => clamp(0.86 + p.mood * 0.035 + p.form * 0.03 - (p.stress > 60 ? 0.12 : 0), 0.6, 1.1);
const leistung = b => { const d = DB(b); if (!d.jobs) return 1; let s = 0; for (const p of jobOf(b.id)) s += perf(p); return s / d.jobs; };   // TEMPO
// Jobs besetzen: freie Stellen → passende Erwachsene ohne Arbeit (Hofbewohner zuerst am Hof)
function hire() { hireN++;   // TEMPO: Stapel für newDay neu
  for (const b of S.b) b.staff = jobOf(b.id).length;   // TEMPO: Index statt Filter je Gebäude
  if (window.LW && LW.vorrang) try { LW.vorrang(); } catch (e) { /* egal */ }   // 28-STELLE: vorgemerkte Wunsch-Arbeit zuerst
  if (window.WG && WG.vorrang) try { WG.vorrang(); } catch (e) { /* egal */ }
  if (window.LB && LB.vorrang) try { LB.vorrang(); for (const b of S.b) b.staff = jobOf(b.id).length; } catch (e) { /* egal */ }   /* LW3-3: Pflicht-Stellen (Arzt, Lehrer …) zuerst mit passendem Abschluss */   /* LW3-2: Lehrlinge (16–17) bekommen freie Lehrstellen zuerst */
  if (window.WEG) { hireWeg(); return; }   // WEG2: Jobwahl nach Wegzeit (beste Paare zuerst)
  // TEMPO: Kandidaten (arbeitslose Erwachsene, S.people-Reihenfolge) und vorhandene Gebäudearten einmal sammeln; Bedingungen werden weiter live geprüft → gleiche Wahl, gleiche Zufallszahlen
  let cand = null, tps = null;
  for (const b of S.b) {
    const d = DB(b); if (!d.jobs || b.closed || b.ohneWeg || b.betrieb === 'leer') continue;   /* WEG */
    while (b.staff < d.jobs) {
      let best = null, bs = -1e9;
      if (!cand) { cand = S.people.filter(p => p.role === 'erwachsen' && !p.job && !p.wgFort /* LW3-2: auswärts */); tps = new Set(); for (const x of S.b) tps.add(x.t); }
      for (const p of cand) { if (p.role !== 'erwachsen' || p.job) continue; if (p.jobT && p.jobT !== b.t && tps.has(p.jobT)) continue; const h = bOf(p.home); const sc = (P().ARCH[p.arch].jobs.includes(b.t) ? 4 : 0) + (p.home === b.id ? 9 : 0) + p.stats.fleiss * 0.2 - (h ? (Math.abs(h.x - b.x) + Math.abs(h.y - b.y)) * 0.06 : 0) + (p.main && p.jobT === b.t ? 20 : 0) + (p.jobPrio != null && S.day - p.jobPrio < 10 ? 15 - (h ? (Math.abs(h.x - b.x) + Math.abs(h.y - b.y)) * 0.3 : 0) : 0) /* WOHL: Hilfe-Antrag Arbeit, nahe Stelle zuerst */ + jobVorteil(p, b) /* 32-LEBFIX */ + R(); if (sc > bs) { bs = sc; best = p; } }
      if (!best) break;
      best.job = b.id; pDirty(); b.staff++; P().init(best); P().relief(best, 15); best.why = best.why.filter(w => w.k !== 'arbeitslos' && w.k !== 'jobweg'); P().mem(best, 'job', { t: b.t }); if (!S.fresh) emit('event', { type: 'hired', p: best, b });
    }
  }
}
/* 32-LEBFIX: Berufsanfänger (18–22) leicht vorn bei einfachen Stellen · Matura/College zieht es zu besser bezahlten Stellen (Lohn-Gewicht 0–3) */
const jvC = new Map();
function jobVorteil(p, b) { if (!p || p.main || p.role !== 'erwachsen') return 0; const d = DB(b); if (!d) return 0; const k = b.t + ':' + (b.lv || 1); let w = jvC.get(k); if (w == null) { w = window.WOHL && WOHL.wegLohn ? WOHL.wegLohn(b, d) : 1.5; jvC.set(k, w); } const a = p.age || 0; let v = 0;
  if (a >= 18 && a <= 22 && !p.stu) v += w < 1.8 ? 4 : 1.5; const e = p.edu || 0; if (e >= 2) v += (e - 1) * Math.max(0, w - 1.5) * 2; return v; }
// WEG2: freie Stellen (free live) und Einstellung wie im alten hire()
function wegOpen() { const o = []; for (const b of S.b) { const d = DB(b); if (!d.jobs || b.closed || b.ohneWeg || b.betrieb === 'leer' || b.staff >= d.jobs) continue; o.push({ b, free: d.jobs - b.staff }); } return o; }
function hired(p, b) { p.job = b.id; pDirty(); b.staff++; P().init(p); P().relief(p, 15); p.why = p.why.filter(w => w.k !== 'arbeitslos' && w.k !== 'jobweg'); P().mem(p, 'job', { t: b.t }); if (!S.fresh) emit('event', { type: 'hired', p, b }); }
function hireWeg() { const cand = S.people.filter(p => p.role === 'erwachsen' && !p.job && !p.wgFort /* LW3-2: auswärts */); if (!cand.length) return; const open = wegOpen(); if (!open.length) return;
  if (window.LB && LB.empfHire) try { for (const [p, b] of LB.empfHire(cand, open)) { hired(p, b); cand.splice(cand.indexOf(p), 1); } } catch (e) { /* egal */ }   /* LW3-3: Empfehlung (Vitamin B, netz.js) */
  for (const [p, b] of WEG.assignJobs(cand, open, R)) hired(p, b); }
function wegWechsel() { if (!window.WEG) return; const open = wegOpen(); if (!open.length) return;   // WEG2: höchstens 3 Wechsel am Tag, nur bei ≥ 10 Min. Ersparnis
  for (const [p, b] of WEG.switchCands(window.LW && LW.fest || window.LB ? S.people.filter(p => !(window.LW && LW.fest && LW.fest(p)) && !(window.LB && LB.fest(p))) : S.people, open, 3))   /* LW3-3: Führung und Pflicht-Kräfte bleiben */   /* 28-STELLE: vermittelte Wunsch-Arbeit bleibt */ { const o = bOf(p.job); if (o) o.staff = Math.max(0, (o.staff || 1) - 1); hired(p, b); } }
let wegV = '', wegT = 0;   // WEG2: Wegfelder nach einer Bauänderung (0,5 s Ruhe) in Häppchen vorrechnen
setInterval(() => { try { if (!window.WEG || !S || !V() || !V().idle) return; const v = occVer + ':' + S.b.length + ':' + S.ring; if (v !== wegV) { wegV = v; wegT = performance.now(); return; } if (wegT && performance.now() - wegT > 500) { wegT = 0; V().idle(ms => !WEG.warmStep(Math.min(3, ms), true), 'wegWarm'); } } catch (e) { /* egal */ } }, 250);
const shiftOf = p => { if (p.role === 'schueler') return [7.5, 13]; if (!p.job) return null; const b = bOf(p.job); const sh = b && !b.closed ? DB(b).shift || [8, 17] : null; return window.LB && sh ? LB.shift(p, sh) : sh; };   /* LW3-3: Arzt länger */
const workDay = p => { if (p.role === 'schueler') return S.day % 7 < 5; const b = bOf(p.job); const ok = !!b && dayOk(DB(b).days); return window.LB && b ? LB.workDay(p, ok) : ok; };   /* LW3-3: Arzt-Bereitschaft 1× je Woche */
// Läden: Pacht durch einen Unternehmer ODER Stadtbetrieb ODER leer („Pächter gesucht“)
const leaseNeed = b => Math.round(preisVon(b) /* 71-ERTRAG */ * 0.04);
const PACHT = [0.75, 1, 1.3], PANT = [0.42, 0.35, 0.27];   // 31-PACHT: Pachthöhe niedrig/normal/hoch (Stadt-Anteil, Pächter-Anteil am Umsatz)
const pachtLv = b => (b && b.pl != null ? b.pl : 1);
function setPacht(b, i) { if (typeof b !== 'object') b = bOf(b); if (!b) return; b.pl = clamp(Math.round(+i) || 0, 0, 2); if (b.pl === 1) delete b.pl; const o = personById(b.paechter); if (o) { o.base = moodBase(o); if (pachtLv(b) < 2) o.pachtNot = 0; } stat('pachtSet'); return pachtLv(b); }
function setBetrieb(b, mode) {
  if (typeof b !== 'object') b = bOf(b); if (!b || !DB(b).lease) return false;
  const old = S.people.find(p => p.pacht === b.id) || (b.betrieb === 'pacht' ? personById(b.paechter) : null);   /* 55 */
  if (mode === 'stadt') { if (old) { if (old.pacht === b.id) old.pacht = 0; P().hit(old, 12, 'jobweg'); } b.betrieb = 'stadt'; b.paechter = 0; delete b.schild; }   // FAM
  else { b.betrieb = old ? 'pacht' : 'leer'; if (!old) for (const p of S.people) if (p.job === b.id) { p.job = 0; pDirty(); P().init(p); } }
  buildOcc(); hire(); if (mode !== 'stadt') leaseDay(true); stat('betrieb'); emit('event', { type: 'betrieb', b, mode: b.betrieb }); return b.betrieb;
}
function leaseDay(quiet) {
  S.sucht = [];
  for (const b of S.b) {
    if (!DB(b).lease || b.closed || b.ohneWeg || b.betrieb !== 'leer') continue;   /* WEG */
    let best = null, bs = 0;
    for (const p of S.people) { if (p.role !== 'erwachsen' || p.pacht || (p.ziel !== 'laden' && !(window.ZL && ZL.willPacht(p, b))) /* 32-ZIEL: Pacht für alle mit Schritt „Pacht“ */ || (window.JOBA && JOBA.wartet(p, b)) /* 32-JOB: wartet auf den eigenen Betrieb (Lehrweg) */ || (window.NF && NF.sperre && NF.sperre(p)) /* LW3-4: zweiter Anlauf frühestens nach 40 Tagen */ || (window.LB && LB.pflichtBleibt && LB.pflichtBleibt(p)) /* LW3-8: einzige Pflicht-Kraft verlässt ihre Stelle nicht für eine Pacht */ || p.geld < (window.WOHL ? window.WOHL.betrag(leaseNeed(b)) : leaseNeed(b)) * (pachtLv(b) === 2 ? 1.6 : 1) || p.main && p.jobT && p.jobT !== b.t) continue; const sc = p.stats.fleiss + p.stats.ordnung * 0.6 + p.stats.gesellig * 0.4 + (P().ARCH[p.arch].jobs.includes(b.t) ? 4 : 0) + (p.wantLease === b.t ? 8 : 0) + (window.LB && LB.pachtPlus ? LB.pachtPlus(p, b) : 0) /* LW3-3: Tierarzt-Praxis/Apotheke lieber an jemanden mit Abschluss */; if (sc > bs) { bs = sc; best = p; } }
    if (!best) { S.sucht.push(b.t); continue; }
    const p = best; p.geld -= window.WOHL ? window.WOHL.betrag(leaseNeed(b)) : leaseNeed(b);   /* WOHL */ if (p.job && p.job !== b.id) { const o = bOf(p.job); if (o) o.staff--; }
    p.job = b.id; pDirty(); p.pacht = b.id; b.betrieb = 'pacht'; b.paechter = p.id; delete b.schild;   /* FAM */ b.pq = clamp(0.8 + (p.stats.fleiss + p.stats.herz + p.stats.ordnung - 15) * 0.03, 0.75, 1.25); /* PQ: Pächter-Qualität eigenes Feld, b.q bleibt Drehung */
    P().init(p); P().mem(p, 'pacht', { t: b.t }); P().relief(p, 25); p.glow = 3; p.zielOk = 1; stat('pacht'); buildOcc(); hire();
    if (!quiet || !S.fresh) { toast(t('s_pachtNeu', { n: P().name(p), b: bn(b) })); emit('event', { type: 'lease', p, b }); }
  }
}
// Verkauf: Kunde zahlt von seinem Konto, Ware geht aus dem Lager; Stadtbetrieb: Ertrag an die Stadt, Pacht: an den Pächter
// Hof-Ausstrahlung „billiges Essen“: Wer bis 4 Felder neben einem Hof wohnt, zahlt für Essen 20 % weniger (der Laden bekommt trotzdem den vollen Preis)
const nearHof = p => { const h = bOf(p.home); return !!h && S.b.some(b => b.t === 'hof' && !b.closed && gapTo(b, h.x, h.y, DB(h).w, DB(h).h) <= 4); };
function sell(b, p, mult) {
  const d = DB(b);
  if (d.ware) { if (b.stock < mult) { b.leer = S.day; if (p) (p.soldOut = p.soldOut || {})[b.id] = S.day; return false; } b.stock -= mult; }
  b.uses++; b.cust++; if (p && p.st !== 'away' && d.cat === 'shops' && window.SND && SND.shopBell) SND.shopBell(b);
  const zb = window.ERTRAG && b.cust <= ERTRAG.soll(b) ? zf(b) : 1;   /* 71-ERTRAG: Bonus für Verkäufe bis zum Kunden-Soll des Tages, darüber wie immer */
  const pay = (d.price || 1) * 2.2 * mult; if (p) { const zp = (window.WOHL ? window.WOHL.ladenPreis(pay) : pay) * (d.food && nearHof(p) ? 0.8 : 1); p.geld -= zp; if (window.WOHL) window.WOHL.ausgabe(p, zp); if (p.geld < (window.WG ? WG.kBoden(p) : 0) /* LW3-1 */ && window.WOHL && (window.WOHL.istKind(p) || (p.age || 0) < 18)) kindKosten(p);   /* 32-LEBFIX */   /* WOHL: Kunde zahlt echte G */ if ((b.pq || 1) > 1.05) /* PQ */ p.mood = clamp(p.mood + 0.2, -10, 10); }
  if (b.betrieb === 'pacht') { const o = personById(b.paechter); if (o) { let pg = (window.WOHL ? window.WOHL.ladenPreis(pay) : pay) * (b.eigen ? 0.35 : PANT[pachtLv(b)]) * zb /* 71-ERTRAG */; if (b.nfA && window.NF) pg = NF.abl(b, pg); /* 32-NACHF: Ablöse an den Rentner */ o.geld += pg; } }   // WOHL · 31-PACHT
  else if (d.gewinn && d.exp) { const g = d.gewinn * zb /* 71-ERTRAG */ * 0.6 / (MONTH_DAYS * d.exp) * mult * taxW() * (b.supF || 1) * komboF(b) * ECO; S.gold += g; b.earned += g; led('s_l_betrieb', g); S.saleAcc = (S.saleAcc || 0) + g; stSale.set(b.id, (stSale.get(b.id) || 0) + g);   /* STAT */ if (S.dayBk) S.dayBk.biz += g; }
  if (p && p.st !== 'away' && d.exp) coinP(doorOf(b)[0] * T + 8, doorOf(b)[1] * T + 6);
  return true;
}
// Kunden-Ketten: Höfe/Felder/Hühnerhof erzeugen Ware → Großmarkt → Lokale und Läden; Bauern sind Kunden beim Landmaschinen-Händler
function ecoDay() {
  const act = b => !b.closed && b.betrieb !== 'leer' && (!DB(b).jobs || b.staff > 0);
  const lm = S.b.some(b => b.t === 'landmaschinen' && act(b)), hofs = S.b.filter(b => b.t === 'hof' && act(b));
  let prod = 0, farmU = 0; const farms = [];
  for (const b of S.b) { const d = DB(b); if (!d.farm || !act(b)) continue; let q = d.farm * leistung(b); if (b.t === 'feld') { if (!hofs.some(h => Math.abs(h.x + 1 - b.x) + Math.abs(h.y + 1 - b.y) <= 8)) { b.brach = 1; continue; } b.brach = 0; farmU += 0.12; } else farmU += b.t === 'hof' ? 1 : 0.5; q *= window.VERK ? VERK.hofF(b, lm) : lm ? 1.25 : 1; /* 29-VERK: Landmaschinen/Tierarzt mit Plätzen */ prod += q; b.prod = q; farms.push(b); }
  { const fe = flEcoDay(hofs, lm); prod += fe.prod; farmU += fe.farmU; S.flRoh = fe.roh; }   // FLAECHE: Feld-/Weide-Flächen
  const gm = S.b.find(b => b.t === 'grossmarkt' && act(b)); let need = 0, avail = prod; const buyers = [];
  for (const b of S.b) { const d = DB(b); if (!d.ware || !act(b)) continue; const soll = Math.round(d.exp * 1.5 + 4), q = Math.max(0, soll - b.stock); need += q; buyers.push([b, q]); }
  if (window.GROSS32) avail += GROSS32.eco(need, prod);   /* 32-GROSS: Getreidespeicher gibt Vorrat aus, wenn die Bauern zu wenig liefern (ohne Speicher 0) */
  const gx = window.VERK && VERK.grund ? VERK.grund() : 0; avail += gx;   /* 32-LUECKE Punkt 6: Gemüse, Fisch, Honig aus dem Ort zählen zur Grundware (wird zuletzt verbraucht) */
  for (const [b, q] of buyers) { const got = Math.min(q, avail); avail -= got; b.stock += q; b.supply = got >= q * 0.6 ? (gm ? 'gm' : 'hof') : 'import'; b.supF = b.supply === 'gm' ? 1.15 : b.supply === 'hof' ? 1 : 0.75; }
  avail -= Math.min(gx, avail);   /* 32-LUECKE: unverbrauchter Rest davon zählt nicht als Bauern-Überschuss (Höfe verkaufen nie weniger) */
  if (window.GROSS32) avail -= GROSS32.ecoEin(avail);   /* 32-GROSS: Rest kauft die Genossenschaft (ohne Speicher 0) */
  const sold = prod > 0 ? clamp((prod - avail) / prod, 0, 1) : 0;
  S.eco = { prod: Math.round(prod), need: Math.round(need), sold: +sold.toFixed(2), gm: !!gm, lm, farmU: +farmU.toFixed(2), kunden: buyers.length, imp: buyers.filter(x => x[0].supply === 'import').length };
  for (const b of farms) b.absatz = 0.6 + 0.4 * sold;
  for (const k in S.flEco || {}) S.flEco[k].absatz = 0.6 + 0.4 * sold;   // FLAECHE
  if (gm) gm.absatz = clamp(0.4 + buyers.length * 0.12, 0.4, 1.3) * (need ? clamp(0.5 + 0.5 * prod / need, 0.5, 1) : 0.5);
  for (const b of S.b) if (b.t === 'landmaschinen') b.absatz = clamp(farmU / 3, 0.25, 1.4);
  ketteDay();
  if (window.TIERE) try { TIERE.nachEco(); } catch (e) { console.warn('32-HOF tag', e); }   /* 32-HOF: Lieferung am Morgen, Nachwuchs samstags, Überzählige */
  if (window.GROSS32B) GROSS32B.nachEco();   /* 32-GROSS: Herden (Viehmarkt), Markttag, Fernsehen, Zirkus auf dem Jahrmarkt (ohne Großbau: nichts) */
  if (window.GEB32C) GEB32C.nachEco();   /* 32-NEU: Landhandel – Futter & Saat hebt den Absatz belieferter Höfe, Ställe, Weiden (ohne Landhandel: nichts) */
  try { hofCmp(); } catch (e) { console.warn('32-HOF cmp', e); }   /* 32-HOF: Vergleich vorher/nachher nach dem Umbau */
}
// 32-HOF: Tagesgewinn der Bauern-Kette (Höfe, Ställe, Weiden/Felder, Molkerei, Metzgerei, Strickerei, Hofladen, Landhandel, Halle) – gleiche Formel wie bookDay, je Spieltag
const HOF_T = new Set(['hof', 'dairyfarm', 'huehner', 'molkerei', 'metzgerei', 'strickerei', 'farmstand', 'landhandel', 'viehmarkt', 'muehle']);
function hofScore() { let g = 0; for (const b of S.b) { const d = DB(b); if (!HOF_T.has(b.t) || !d.gewinn || b.closed || b.ohneWeg || b.betrieb === 'leer' || b.betrieb === 'pacht') continue;
    g += d.gewinn / MONTH_DAYS * (d.exp ? (d.werbe ? 0.5 : 0.4) : 1) * leistung(b) * (b.brach ? 0 : 1) * (b.absatz != null ? b.absatz : 1) * taxW() * komboF(b); }
  return +((g + flGewinn()) * ECO).toFixed(3); }
function hofMig() { if (!window.TIERE || S.tiere) return null; const vor = hofScore(), r = TIERE.migrieren(S); if (!r) return null; if (r.conv) { for (const k in doorRel) delete doorRel[k]; buildOcc(); } S.tiere.cmp = { vor, day: S.day }; return r; }
function hofCmp() { const C = S.tiere && S.tiere.cmp; if (!C || C.done || S.day <= C.day) return; const nach = hofScore(); C.nach = nach; C.done = 1;
  if (C.vor > 0 && nach < C.vor * 0.98) { const g = Math.round(20 * (C.vor - nach)); C.g = g; S.gold += g; led('s_l_foerder', g); postAdd({ who: 'Rosie Crane', key: 'rosi', title: t('s_32h_kisteT'), lines: [t('s_32h_kiste1', { g: fmtG(g) })] }); } }
// ---------- Lebensmittel-Kette: Mehl (Mühle ← Felder), Milch (Molkerei ← Hof), Fleisch (Metzgerei ← Hof) ----------
// Abnehmer bekommen das Gut, wenn ein Erzeuger genug hat UND er nah ist (≤ 12 Felder) oder eine Spedition den Abnehmer in Reichweite hat.
const KETTE = { mehl: { von: 'muehle', roh: 'feld', an: ['baeckerei', 'supermarkt'] }, milch: { von: 'molkerei', roh: 'hof', an: ['eisdiele', 'cafe', 'supermarkt'] }, fleisch: { von: 'metzgerei', roh: 'hof', an: ['imbiss', 'wirtshaus', 'supermarkt'] },
  holz: { von: 'saegewerk', roh: 'frei', an: ['schreinerei', 'baufirma'] }, moebel: { von: 'schreinerei', roh: 'frei', an: ['moebelhaus'] }, ziegel: { von: 'steinbruch', roh: 'frei', an: ['baufirma'] }, wartung: { von: 'werkstatt', roh: 'frei', an: ['autohaendler', 'taxi'] },
  obst: { von: 'orchard', roh: 'frei', an: ['farmstand'], min: 0.6 } };   // WELLE 1: Obstgarten → Hofladen (Obst verdirbt nicht ganz: Absatz mind. 60 %)
KETTE.milch.roh2 = 'dairyfarm';   // WELLE 1: Kuhstall liefert Rohmilch an die Molkerei wie ein Hof
if (window.GEB32) GEB32.kette(KETTE);   /* 32-NEU: Bier & Limo, Getränke, Gemüse, Blumen, Honig */
const braucht = tp => Object.keys(KETTE).filter(g => KETTE[g].an.includes(tp));
const ketteOffen = g => !window.STORY || !!S.story.done.felder;
function ketteDay() {
  const act = b => !b.closed && b.betrieb !== 'leer' && (!DB(b).jobs || b.staff > 0), near = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) <= 12;
  const sped = S.b.filter(b => b.t === 'spedition' && act(b)), spedHat = c => sped.find(s => Math.abs(s.x - c.x) + Math.abs(s.y - c.y) <= DB(s).cover);
  for (const b of S.b) { if (braucht(b.t).length) { b.kette = {}; b.ketteF = 1; } if (b.t === 'spedition') b.tour = 0; }
  lieferQ = []; if (window.VERK) VERK.start();   // 29-VERK: 4er-Regel, Plan je Tag
  const abs2 = new Map(), mac2 = new Map(), rf2 = new Map();   /* 32-NEU */
  for (const g in KETTE) { const K = KETTE[g], prod = S.b.filter(b => b.t === K.von && act(b)); let roh = K.roh === 'frei' ? 999 : 0; for (const b of S.b) { if ((b.t !== K.roh && b.t !== K.roh2 && b.t !== K.roh3 /* 32-LUECKE */) || b.closed) continue; if (K.roh === 'feld') { if (!b.brach) roh += 5; } else if (act(b)) roh += 40; } if (K.roh === 'feld') roh += S.flRoh || 0;   /* FLAECHE: Feld-Flächen */
    if (K.roh === 'feld' && window.GROSS32) roh = GROSS32.feld(g, roh, prod, p => DB(p).prodCap * clamp(leistung(p), 0.4, 1.1));   /* 32-GROSS: Korn aus dem Speicher / Überschuss einlagern */
    for (const p of prod) { p.lager = Math.round(Math.min(DB(p).prodCap * clamp(leistung(p), 0.4, 1.1), roh / prod.length)); p.rohFehlt = roh < 1 ? 1 : 0; p.verkauft = 0; if (K.rohF && window.GEB32) { const rf = GEB32.rohF(p, g); rf2.set(p, rf); p.lager = Math.round(p.lager * rf); if (rf <= 0) p.rohFehlt = 1; } }   /* 32-NEU: Rohware aus der Umgebung (Teich-Wasser, Schafweide) */
    for (const c of S.b) { if (!K.an.includes(c.t) || !act(c)) continue; let need = Math.max(3, Math.round((DB(c).exp || 8) * 0.5)); let why = prod.length ? 'knapp' : 'kein', got = null, via = null; const vk = window.VERK ? VERK.pick(g, c) : null;   // 29-VERK
      if (vk) { got = vk.got || null; via = vk.via || null; if (vk.why) why = vk.why; if (vk.need) need = vk.need; } else for (const p of prod) { if (p.lager - p.verkauft < need) continue; const sp = spedHat(c); if (near(p, c)) { got = p; via = sp || null; break; } if (sp) { got = p; via = sp; break; } why = sped.length ? 'weit2' : 'weit'; }
      if (got) { got.verkauft += need; c.kette[g] = 1; c.ketteF *= vk && vk.f ? vk.f : 1.15; /* 29-VERK */ if (via) { via.tour++; lieferQ.push({ s: via.id, a: got.id, b: c.id, g }); } } else { c.kette[g] = why; if (ketteOffen(g) && (why !== 'kein' || S.stage >= 1)) c.ketteF *= vk && vk.fm != null ? vk.fm : 0.92; } }   /* im Dorf nur ein Hinweis, solange es den Erzeuger noch gar nicht gibt */
    if (!K.keep) /* 31-KETTE2: Eier – Hühnerhof-Absatz bleibt */ { const mn = K.min || 0.35; for (const p of prod) { const a = (p.lager > 0 ? clamp(mn + 0.75 * p.verkauft / p.lager, mn, 1.1) : Math.min(0.2, mn)) * (rf2.has(p) ? 0.4 + 0.6 * rf2.get(p) : 1);   /* 32-NEU: wenig Wasser/Wolle = weniger Fang/Ware */ p.absatz = abs2.has(p) ? Math.max(abs2.get(p), a) : a; abs2.set(p, p.absatz); if (DB(p).macht === g) mac2.set(p, [p.lager, p.verkauft, p.rohFehlt]); } } }   /* 32-NEU: Betrieb mit 2 Waren (Gärtnerei) – der bessere Absatz zählt, Lager/Verkauf zeigt die Hauptware */
  for (const [p, x] of mac2) { p.lager = x[0]; p.verkauft = x[1]; p.rohFehlt = x[2]; }   /* 32-NEU */
  for (const b of S.b) { if (b.ketteF && window.VERK) b.ketteF = VERK.deckel(b, b.ketteF);   /* 29-VERK: Deckel 0,80–1,45 */ if (b.ketteF && b.absatz != null && DB(b).kfAbs) b.absatz = clamp(b.absatz * b.ketteF, 0, 1.25);   /* 32-NEU: Brauerei – Obst/Honig aus dem Ort heben den Absatz */ if (b.ketteF) b.supF = (DB(b).ware ? (b.supF || 1) : 1) * b.ketteF;   /* WELLE 1: ohne Ware-Lieferung nicht mehr Tag für Tag aufmultiplizieren */ if (b.t === 'spedition') b.absatz = clamp(0.3 + b.tour * 0.18, 0.3, 1.3); }
}
function ketteLines(b) { const o = [], d = DB(b); if (b.closed || b.betrieb === 'leer') return o;
  if (d.macht) { const K = KETTE[d.macht]; o.push(b.rohFehlt ? t('s_ke_roh_' + (K.rohT || K.roh)) : t('s_ke_lager', { g: t('s_gut_' + d.macht), n: b.lager || 0, v: b.verkauft || 0 })); const x = K.rohF && window.GEB32 && GEB32.rohLine ? GEB32.rohLine(b) : ''; if (x) o.push(x); }   /* 32-NEU: rohT/rohLine */
  if (b.kette) { const grp = {}; for (const g in b.kette) { const v = b.kette[g]; if (v !== 1 && !ketteOffen(g)) continue; (grp[v] = grp[v] || []).push(g); } for (const v in grp) { const gs = grp[v].map(g => t('s_gut_' + g)).join(', '); if (v === '1' && window.VERK && VERK.istNeu) { const st = grp[v].filter(g => !VERK.istNeu(g, b.t)), ne = grp[v].filter(g => VERK.istNeu(g, b.t)); if (st.length) o.push(t('s_ke_ok', { g: st.map(g => t('s_gut_' + g)).join(', ') })); if (ne.length) o.push(t('s_ke_ok2', { g: ne.map(g => t(g === 'bier' ? 's_gut_fassbier' : 's_gut_' + g)).join(', ') })); continue; }   /* 32-LUECKE Punkt 4: Stamm je +15 %, Zusatz zusammen +15 % */
    o.push(v === '1' ? t('s_ke_ok', { g: gs }) : t('s_ke_' + v, { g: gs, b: grp[v].map(g => nm(KETTE[g].von)).join(', ') })); } }
  if (d.liefert) o.push(t('s_ke_tour', { n: b.tour || 0 }));
  return o; }
// KETTE: Daten für Zeile „Ware“ + Ansicht „Lieferkette“ im Gebäude-Fenster (ui.js // KETTE). Nur lesen – Faktoren wie in ecoDay/ketteDay (Großmarkt 1,15 · Hof 1 · Import 0,75 · je Gut aus dem Ort 1,15)
function erzInfo(b, d) { if (!(d.farm || d.macht) || b.closed) return null;   // KETTE: Erzeuger-Sicht (Hof, Feld, Hühnerhof, Mühle, Molkerei, Metzgerei, Sägewerk …)
  const act = x => !x.closed && x.betrieb !== 'leer' && (!DB(x).jobs || x.staff > 0), warn = [], fehlt = [], add = tp => { if (tp && !fehlt.includes(tp)) fehlt.push(tp); };
  let g = null, roh = null, rohOk = true, prod, verk = null, abn = [];
  const grp = (list, ok) => { const m = {}; for (const x of list) { const e = m[x.t] = m[x.t] || { t: x.t, n: 0, ok: 0 }; e.n++; if (ok(x)) e.ok++; } return Object.values(m); };
  if (d.macht && KETTE[d.macht]) { g = d.macht; const K = KETTE[g]; roh = K.roh === 'frei' ? null : K.roh; rohOk = !b.rohFehlt; prod = b.lager || 0; verk = b.verkauft || 0;
    const gs2 = Object.keys(KETTE).filter(k => KETTE[k].von === b.t);   /* 32-LUECKE Punkt 9: Abnehmer aller Waren des Betriebs (Gärtnerei: Gemüse UND Blumen) */
    abn = grp(S.b.filter(x => gs2.some(k => KETTE[k].an.includes(x.t)) && act(x)), x => !!x.kette && gs2.some(k => x.kette[k] === 1));
    if (!rohOk) { warn.push('roh'); add(roh); } if (!abn.length) { warn.push('keinAbn'); add(K.an[0]); } }
  else { prod = b.t === 'feld' && b.brach ? 0 : (b.prod || 0); if (b.t === 'feld' && b.brach) { warn.push('brach'); add('hof'); }
    const vonT = Object.keys(KETTE).filter(k => KETTE[k].roh === b.t || KETTE[k].roh2 === b.t || (b.t === 'feld' && KETTE[k].roh === 'feld')).map(k => KETTE[k].von);
    abn = grp(S.b.filter(x => (DB(x).ware || vonT.includes(x.t)) && act(x)), () => 1);
    if (!abn.length) { warn.push('keinAbn'); add(vonT[0] || 'gemischt'); }
    if (!S.b.some(x => x.t === 'landmaschinen' && act(x))) add('landmaschinen'); }
  const absatz = b.absatz != null ? b.absatz : null, col = warn.length ? 'r' : absatz != null && absatz >= 0.8 ? 'g' : 'y';
  return { erz: 1, t: b.t, g, roh, rohOk, prod: Math.round(prod), verk, absatz, abn, warn, fehlt: fehlt.slice(0, 3), col }; }
function ketteInfo(b) { const d = b && DB(b); if (d && !d.ware && b.betrieb !== 'leer') return erzInfo(b, d); if (!d || !d.ware || b.closed || b.betrieb === 'leer') return null;
  const act = x => !x.closed && x.betrieb !== 'leer' && (!DB(x).jobs || x.staff > 0), has = tp => S.b.some(x => x.t === tp && act(x));
  const sup = b.supply || null, base = sup === 'gm' ? 1.15 : sup === 'import' ? 0.75 : 1, farm = S.b.some(x => DB(x).farm && act(x) && !x.brach) || (S.flRoh || 0) > 0, gm = has('grossmarkt');
  const goods = braucht(b.t).filter(g => ketteOffen(g)).map(g => { const K = KETTE[g], v = b.kette ? b.kette[g] : undefined, roh = K.roh === 'frei' ? null : K.roh;
    const rohOk = !roh || (roh === 'feld' ? S.b.some(x => x.t === 'feld' && !x.brach) || (S.flRoh || 0) > 0 : S.b.some(x => (x.t === K.roh || x.t === K.roh2) && act(x)));
    return { g, ok: v === 1, why: v === 1 ? null : (v || 'kein'), roh, rohOk, von: K.von, vonOk: has(K.von), f: v === 1 ? 1.15 : ((v || 'kein') !== 'kein' || S.stage >= 1) ? 0.92 : 1 }; });
  const now = b.supF || base, best = 1.15 * Math.pow(1.15, goods.length), allOk = goods.every(x => x.ok), anyOk = goods.some(x => x.ok);
  const col = sup !== 'import' && allOk ? 'g' : sup === 'import' && !anyOk ? 'r' : 'y';
  const fehlt = []; const add = tp => { if (tp && !fehlt.includes(tp)) fehlt.push(tp); };
  for (const x of goods) if (!x.ok) add(!x.vonOk ? x.von : !x.rohOk ? x.roh : x.why === 'weit' ? 'spedition' : null);
  const E = S.eco || {}, prod = E.prod || 0, need = E.need || 0, lm = has('landmaschinen'), brach = S.b.filter(x => x.t === 'feld' && x.brach).length, knapp = prod < need || prod <= 0, morgen = sup === 'import' && !knapp;   // KETTE: Ort-Erzeugung gegen Bedarf aller Läden (ecoDay)
  if (knapp) { add('hof'); add('feld'); } if (!gm) add('grossmarkt'); if (!lm && knapp) add('landmaschinen');
  return { t: b.t, stock: Math.round(b.stock || 0), sup, base, now, best, col, farm, gm, lm, prod, need, brach, knapp, morgen, goods, fehlt: fehlt.slice(0, 3) }; }
// Lieferwagen der Spedition: fährt sichtbar Spedition → Erzeuger → Abnehmer → zurück (die Ware selbst ist schon gebucht)
let vans = [], lieferQ = [], vanT = 0;
function vanRoute(ids) { const pts = []; let prev = null; for (const id of ids) { const b = bOf(id); if (!b) return null; const d = doorOf(b); if (prev) { const tl = findPath(prev[0], prev[1], d[0], d[1]); if (!tl) return null; for (const q of tl.slice(1)) pts.push([q[0] * T + 8, q[1] * T + 8, 0]); pts.push([d[0] * T + 8, d[1] * T + 8, id]); } else pts.push([d[0] * T + 8, d[1] * T + 8, 0]); prev = d; } return pts; }
function vanTick(dt) {
  const h = S.time * 24; vanT -= dt;
  if (lieferQ.length && vanT <= 0 && h > 6.5 && h < 18) { vanT = 5; const q = lieferQ[0], sp = bOf(q.s); if (!sp || vans.filter(v => v.s === q.s).length >= (DB(sp).vans || 1)) { if (!sp) lieferQ.shift(); } else { lieferQ.shift(); const VK = window.VERKEHR, ba = bOf(q.a), bb = bOf(q.b);
      if (VK && ba && bb) { const d0 = doorOf(sp), da = doorOf(ba), db = doorOf(bb), v = { s: q.s, x: d0[0] * T + 8, y: d0[1] * T + 8, pts: 1, i: 0, wait: 0, col: sp.id & 3, dir: 0, g: q.g, zb: q.b, halt: q.a, legs: [[da, db, q.b], [db, d0, 0]] };   // WEG/VERKEHR: Lieferwagen fährt Etappen auf der rechten Spur
        if (VK.los(v, d0, da, null, null)) { vans.push(v); } } else { const pts = vanRoute([q.s, q.a, q.b, q.s]); if (pts && pts.length > 1) vans.push({ s: q.s, x: pts[0][0], y: pts[0][1], pts, i: 1, wait: 0, col: sp.id & 3, dir: 0, g: q.g, zb: q.b }); } } }
  for (const v of vans) { if (v.wait > 0) { v.wait -= dt; continue; }
    if (v.vk !== undefined && v.legs) { const VK = window.VERKEHR; if (!VK || !v.vk) { v.done = 1; continue; }   // WEG/VERKEHR: Etappen (Halt 1,4 s an jedem Ziel)
      if (VK.schritt(v, dt)) { if (v.halt) { v.wait = 1.4; if (v.halt === v.zb) { sparkle(v.x, v.y); addP('dust', v.x, v.y, { vz: 14, life: 0.6 }); } } const L = v.legs.shift(); if (!L) { VK.weg(v); v.done = 1; continue; } v.halt = L[2]; if (!VK.los(v, L[0], L[1], [v.x, v.y], null)) { VK.weg(v); v.done = 1; } } continue; }
    const p = v.pts[v.i]; if (!p) { v.done = 1; continue; } const dx = p[0] - v.x, dy = p[1] - v.y, dd = Math.hypot(dx, dy), stp = 44 * dt; if (Math.abs(dx) > Math.abs(dy)) v.dir = 0; else if (dd > 0.5) v.dir = 1;
    if (dd <= stp) { v.x = p[0]; v.y = p[1]; v.i++; if (p[2]) { v.wait = 1.4; if (p[2] === v.zb) { sparkle(v.x, v.y); addP('dust', v.x, v.y, { vz: 14, life: 0.6 }); } } } else { v.x += dx / dd * stp; v.y += dy / dd * stp; } }
  if (vans.some(v => v.done)) vans = vans.filter(v => !v.done);
}
// ---------- Autos: Bewohner kaufen beim Autohändler in ihrem Viertel (3 Preisklassen), Autos parken sichtbar und fahren zur Arbeit ----------
const AUTO_P = [120, 320, 750], AUTO_COL = { rot: 0, weinrot: 0, blau: 1, navy: 1, gelb: 2, senf: 2, orange: 2, mint: 3, tuerkis: 3, weiss: 4, creme: 4, schwarz: 5, grau: 5, gruen: 6, oliv: 6, violett: 7, rosa: 7, pink: 7, flieder: 7 };
// 48: Verpachtet? Dann bestimmt der Pächter sein Sortiment selbst – einmal im Monat (4 Tage), nach dem Geldbeutel der Leute im Einzugsgebiet. Du bestimmst nur die Pacht.
function sortWahl(b) { if (b.betrieb !== 'pacht' || (b.sortP === b.paechter && S.day - (b.sortD || 0) < 4)) return; b.sortP = b.paechter; b.sortD = S.day; let a = 0, m = 0, h2 = 0;
  for (const p of S.people) { if (p.auto || p.role === 'schueler' || p.age < 18) continue; const h = bOf(p.home); if (!h || Math.abs(b.x - h.x) + Math.abs(b.y - h.y) > DB(b).cover) continue; if (p.inc >= 4) h2++; else if (p.inc >= 2) m++; else a++; }
  const n = a + m + h2, k = !n ? (b.sort || 'm') : h2 / n >= 0.6 ? 't' : a / n >= 0.6 ? 'g' : 'm'; if (k !== b.sort) { b.sort = k; b.sold = 0; b.miss = 0; } }
function carDay() {
  for (const b of S.b) if (b.t === 'autohaendler' && !b.closed) sortWahl(b);
  const deal = S.b.filter(b => b.t === 'autohaendler' && !b.closed && b.betrieb !== 'leer' && b.staff > 0); if (!deal.length) return;
  for (const p of S.people) { if (p.auto || p.role === 'schueler' || p.age < 18) continue; const h = bOf(p.home); if (!h) continue;
    const dl = deal.filter(b => Math.abs(b.x - h.x) + Math.abs(b.y - h.y) <= DB(b).cover).sort((a, b) => (Math.abs(a.x - h.x) + Math.abs(a.y - h.y)) - (Math.abs(b.x - h.x) + Math.abs(b.y - h.y)))[0]; if (!dl) continue;
    const jb = bOf(p.job), weit = jb ? (window.WEG ? ((WEG.commute(p) || { min: 0 }).min > WEG.CFG.ok ? 99 : 0) : Math.abs(jb.x - h.x) + Math.abs(jb.y - h.y)) : 0, need = (weit > 8 ? 2 : 0)   /* WEG2 */ + (hhKids(p, h).length ? 1 : 0) + (p.interests.includes('autos') ? 2 : 0) + (p.inc >= 4 ? 1 : 0) + (S.people.some(o => o.home === p.home && (o.unit || 0) === (p.unit || 0) && o.auto) ? -3 : 0);
    if (R() > 0.04 + 0.07 * Math.max(0, need)) continue;
    const so = dl.sort || 'm', want = p.inc >= 4 ? 2 : p.inc >= 2 ? 1 : 0, ks = so === 'g' ? [0] : so === 't' ? [2] : [want, 1, 0].filter((x, i, a) => a.indexOf(x) === i && x <= want), k = ks.find(x => p.geld >= (window.WOHL ? window.WOHL.AUTO_PREIS[x] : AUTO_P[x]) * 1.15);   /* WOHL */
    if (k == null || (so === 'g' && want === 2 && R() < 0.7)) { dl.miss = (dl.miss || 0) + 1; continue; }   /* Sortiment passt nicht zum Geldbeutel bzw. Anspruch */
    const fav = String(p.look.fav || String(p.look.top || '').split(':')[1] || ''), c = AUTO_COL[fav] != null && R() < 0.75 ? AUTO_COL[fav] : (R() * 8) | 0;
    if (window.WOHL) { p.geld -= window.WOHL.AUTO_PREIS[k]; const w = window.WOHL.wohlOf(p); w.autoK = k; w.wv = (w.wv || 0) + window.WOHL.AUTO_PREIS[k] * 0.8; window.WOHL.ausgabe(p, 0); } else p.geld -= AUTO_P[k]; p.auto = { k, c };   /* WOHL */ dl.sold = (dl.sold || 0) + 1; dl.cust++; dl.uses++; if (dl.betrieb === 'pacht') { const o = personById(dl.paechter); if (o) o.geld += window.WOHL ? window.WOHL.AUTO_PREIS[k] * 0.1 : AUTO_P[k] * 0.25; } else { const g = AUTO_P[k] * 0.3 * (dl.supF || 1); S.gold += g; dl.earned += g; led('s_l_betrieb', g); }
    p.mood = clamp(p.mood + 2, -10, 10); p.glow = 2; P().mem(p, 'auto', { t: 'autohaendler' }); P().bubble(p, 'lachen', true); stat('autos'); emit('event', { type: 'car', p, k }); }
}
// sichtbare Autos: eins je Besitzer (höchstens 48). Steht vor dem Haus; ist der Besitzer weiter weg in einem Gebäude (Arbeit, Laden), fährt es dorthin.
let cars = {}, carList = [], carT = 0, taxiT = 0;
const parkAt = (b, id) => { const d = doorOf(b); return [d[0] * T + 8 + ((id % 3) - 1) * 5, d[1] * T + 8 + ((id >> 2) % 2) * 3 - 1]; };
function carDrive(c, dt, sp) { const p = c.pts[c.i]; if (!p) return true; const dx = p[0] - c.x, dy = p[1] - c.y, dd = Math.hypot(dx, dy), stp = sp * dt; if (Math.abs(dx) > Math.abs(dy)) c.dir = 0; else if (dd > 0.5) c.dir = 1; if (dd <= stp) { c.x = p[0]; c.y = p[1]; c.i++; } else { c.x += dx / dd * stp; c.y += dy / dd * stp; } return c.i >= c.pts.length; }
// ---------- Bus der Zuzügler (sichtbar): fährt die Straße herein, hält (Bremse, Tür), Leute steigen aus, fährt wieder weg ----------
// Startet erst, wenn der Spieler gerade nichts platziert und kein Fenster offen ist (Lerneffekt-Regel); spätestens nach 60 Spiel-Sekunden ohne Kamera.
let bus = null, busWait = 0; const busQ = [];
const busQuiet = () => { const g = window.G, u = window.ui; return !(g && (g.ghost || g.tool)) && !(u && u.open) && !(window.STORY && STORY.showing) && !(window.REGIE && REGIE.busy) && !document.getElementById('sfb-panel'); };
function busRoute() { const bs = busStop(); if (!bs) return null; let best = null, bd = 1e9;
  const road = (X, Y) => istStr(ter(X, Y)), asph = (X, Y) => { const k = ter(X, Y); return k === TER.STREET || k === TER.CROSS; }, fw = (X, Y) => istFw(ter(X, Y));   // WEG · BUSHALT: Asphalt am Bordstein zuerst (bis 4 Felder), Feldweg nur Ersatz
  for (const [ok, R] of [[asph, 4], [road, 2], [fw, 2]]) { if (best) break;
    for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (ok(bs.x + i, bs.y + j)) { best = [bs.x + i, bs.y + j]; break; }   // Halt direkt neben dem Häuschen, auf der Fahrbahn
    if (!best) { bd = 1e9; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const X = bs.x + i, Y = bs.y + j; if (ok(X, Y) && Math.abs(i) + Math.abs(j) < bd) { bd = Math.abs(i) + Math.abs(j); best = [X, Y]; } } } }
  if (!best) best = [bs.x, bs.y + 1]; const p = findPath(SPAWN[0], SPAWN[1], best[0], best[1]); if (!p || p.length < 2) return null;
  const toPx = q => [q[0] * T + 8, q[1] * T + 8], ext = (pts, k) => { const a = pts[pts.length - 2], z = pts[pts.length - 1], L = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1; pts.push([z[0] + (z[0] - a[0]) / L * k, z[1] + (z[1] - a[1]) / L * k]); return pts; };
  const inn = p.map(toPx); inn.unshift([inn[0][0], inn[0][1] + 40]);
  // Weiterfahrt in Fahrtrichtung: zum Straßen-Ende am Kartenrand, das am weitesten vom Ortseingang weg liegt (kein Rückwärtsfahren)
  let far = null, fd = -1; for (let Y = 0; Y < MH; Y++) for (let X = 0; X < MW; X++) { if (!(X === 0 || Y === 0 || X === MW - 1 || Y === MH - 1) || !road(X, Y)) continue; const d = Math.abs(X - SPAWN[0]) + Math.abs(Y - SPAWN[1]); if (d > fd) { fd = d; far = [X, Y]; } }
  let out = null; if (far && fd > 6) { const q = findPath(best[0], best[1], far[0], far[1]); if (q && q.length > 1) out = ext(q.map(toPx), 48); }
  if (!out) { const z = inn[inn.length - 1], a = inn[inn.length - 2], L = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1; out = [z, [z[0] + (z[0] - a[0]) / L * 400, z[1] + (z[1] - a[1]) / L * 400]]; }
  // Halten kurz vor dem Häuschen: der Bus steht neben der Haltestelle (davor im Bild), nichts steckt ineinander
  { const z = inn[inn.length - 1], a = inn[inn.length - 2], L = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1, dx = (z[0] - a[0]) / L, dy = (z[1] - a[1]) / L, st = [z[0] - dx * 26, z[1] - dy * 26];
    const ahead = q => (q[0] - st[0]) * dx + (q[1] - st[1]) * dy > 4 || Math.abs((q[0] - st[0]) * dy - (q[1] - st[1]) * dx) > 4, behind = q => (q[0] - st[0]) * dx + (q[1] - st[1]) * dy < -4 || Math.abs((q[0] - st[0]) * dy - (q[1] - st[1]) * dx) > 4;
    if (L >= 12) { const n = inn.filter(behind); if (n.length >= 1) { inn.length = 0; inn.push(...n, st); out = [st, z].concat(out.slice(1)).filter((q, i) => i === 0 || ahead(q)); } } }
  return { inn, out, halt: best, far: far && fd > 6 ? far : null }; }
function busUnload(b) {
  const bs = busStop(); let n = 0;
  for (const qid of b.q) { const q = S.queue.find(x => x.id === qid); if (!q) continue; const qi = S.queue.indexOf(q);
    q.members.forEach((m, i) => { if (!m.bus) return; delete m.bus; m.hid = qi >= QVIS ? 1 : 0; const s = standSpot(bs, qi * 3 + i + (q.id % 3)); if (m.hid) { m.x = s[0]; m.y = s[1]; m.path = []; return; }
      const sx = Math.sign(bs.x * T + 8 - b.x), sy = Math.sign(bs.y * T + 8 - b.y); m.x = b.x + sx * 7 + (sx ? 0 : (n % 3 - 1) * 5); m.y = b.y + sy * 7 + (sy ? 0 : (n % 3 - 1) * 5); n++; const tp = [(s[0] / T) | 0, ((s[1] - 3) / T) | 0]; m.path = pathFor((m.x / T) | 0, (m.y / T) | 0, tp[0], tp[1]) || []; m.path.push(s); }); }
  if (n && window.SND) SND.play('schritte'); }
function busTick(dt) {
  for (const qid of busQ.slice()) if (!S.queue.some(q => q.id === qid)) busQ.splice(busQ.indexOf(qid), 1);
  if (!bus && busQ.length) { busWait += dt; const quiet = busQuiet(); if (!quiet && busWait < 60) return; const R0 = busRoute(), pts = R0 && R0.inn; busWait = 0;
    if (!pts) { const b0 = { x: SPAWN[0] * T + 8, y: SPAWN[1] * T, q: busQ.splice(0) }; busUnload(b0); return; }
    let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    bus = { x: pts[0][0], y: pts[0][1], dir: 1, pts, i: 1, ph: 'in', t: 0, sp: clamp(L / 2.3, 45, 140), q: busQ.splice(0), back: R0.out };
    { const VK = window.VERKEHR; if (VK && R0.halt) { bus.vf = 1.7; bus.halt = R0.halt; bus.far = R0.far; if (VK.los(bus, SPAWN, R0.halt, [SPAWN[0] * T + 8 + 2.5, SPAWN[1] * T + 48], null, { vor: 1 })) bus.pts = 1; else { bus.vk = null; bus.x = pts[0][0]; bus.y = pts[0][1]; } } }   // WEG/VERKEHR: Bus auf der rechten Spur, Vorrang
    window.SND && SND.play('bus'); emit('event', { type: 'busIn', cam: quiet && S.flags && (S.flags.busCam || 0) < 3 }); return; }
  if (!bus) return; const b = bus, px = b.x, py = b.y; b.t += dt;
  const VK = window.VERKEHR;   // WEG/VERKEHR: mit Spur-Logik (b.vk) oder wie bisher über Punkte
  if (b.ph === 'in') { if (b.vk ? VK.schritt(b, dt) : carDrive(b, dt, b.sp * (b.i >= b.pts.length - 1 ? 0.55 : 1))) { b.ph = 'halt'; b.t = 0; } }
  else if (b.ph === 'halt') { if (b.t >= 1.3 && !b.done) { b.done = 1; busUnload(b); } if (b.t >= 3.4) { b.ph = 'out'; b.t = 0;
    if (b.vk !== undefined && VK && b.halt && b.far) { const ex = [b.far[0] * T + 8 + (b.far[0] === MW - 1 ? 48 : b.far[0] === 0 ? -48 : 0), b.far[1] * T + 8 + (b.far[1] === MH - 1 ? 48 : b.far[1] === 0 ? -48 : 0)]; if (VK.los(b, b.halt, b.far, [b.x, b.y], ex, { vor: 1 })) b.pts = 1; else { b.vk = null; b.pts = b.back; b.i = 1; } } else { if (VK && b.vk) VK.weg(b); b.vk = null; b.pts = b.back; b.i = 1; } } }
  else if (b.ph === 'out') { if (b.vk ? VK.schritt(b, dt) : carDrive(b, dt, Math.min(b.t * 60, b.sp))) { if (VK) VK.weg(b); bus = null; } }
  if (!b.vk && (b.x !== px || b.y !== py)) b.neg = b.dir === 0 ? b.x < px : b.y < py;   // Front zeigt in Fahrtrichtung (mit Spur-Logik setzt VERKEHR dir/neg)
}
function carTick(dt) {
  const VK = window.VERKEHR; if (VK) { VK.anSpiel(SIMAPI); VK.tick(dt); }   /* VERKEHR */
  carT -= dt; if (carT <= 0) { carT = 1.2; let n = 0; const seen = {};
    for (const p of S.people) { if (!p.auto || n >= 48) continue; const h = bOf(p.home); if (!h) continue; n++; seen[p.id] = 1; let c = cars[p.id]; if (!c) { const s = parkAt(h, p.id); c = cars[p.id] = { pid: p.id /* AUTOKARTE */, x: s[0], y: s[1], dir: p.id & 1, at: h.id, v: (p.auto.c << 1) | (p.auto.k << 4), pts: null, i: 0 }; }
      if (c.pts) continue; const lb = p.st === 'in' && p.loc && p.loc !== h.id ? bOf(p.loc) : null, tb = lb && !DB(lb).decor && Math.abs(lb.x - h.x) + Math.abs(lb.y - h.y) > 6 ? lb : (p.st === 'in' && p.loc === h.id) || !lb ? (p.st === 'in' || c.at === h.id ? h : null) : null;
      if (tb && tb.id !== c.at) { const from = bOf(c.at) || h, a = doorOf(from), z = doorOf(tb); if (VK) { if (VK.los(c, a, z, [c.x, c.y], parkAt(tb, p.id))) { c.pts = 1; c.to = tb.id; } /* VERKEHR: kein Straßen-Weg → Auto bleibt, Besitzer geht zu Fuß */ } else { const tl = findPath(a[0], a[1], z[0], z[1]); if (tl && tl.length > 1) { c.pts = tl.slice(1).map(q => [q[0] * T + 8, q[1] * T + 8]); c.pts.push(parkAt(tb, p.id)); c.i = 0; c.to = tb.id; } else c.at = tb.id; } } }
    for (const id in cars) if (!seen[id] && !cars[id].taxi) { if (VK) VK.weg(cars[id]); delete cars[id]; }   /* VERKEHR: Spur freigeben */
    carList = Object.values(cars); }
  for (const id in cars) { const c = cars[id]; if (c.pts && (c.vk ? VK.schritt(c, dt) : carDrive(c, dt, 58))) { if (VK && c.legs && c.legs.length) { const L = c.legs.shift(); if (VK.los(c, L[0], L[1], [c.x, c.y], null)) continue; } c.pts = null; if (c.taxi) { if (VK) VK.weg(c); delete cars[id]; } else c.at = c.to; } }   /* VERKEHR */
  // Taxis: fahren sichtbar zwischen Gebäuden hin und her (je Stufe mehr Wagen)
  taxiT -= dt; const h = S.time * 24; if (taxiT <= 0 && h > 6 && h < 24) { taxiT = 4; for (const tb of S.b) { if (tb.t !== 'taxi' || tb.closed || tb.betrieb === 'leer' || !tb.staff) continue; let k = 0; for (const id in cars) if (cars[id].taxi === tb.id) k++; if (k >= (DB(tb).wagen || 1)) continue;
      const zs = S.b.filter(b => !DB(b).decor && !DB(b).flat && b !== tb && Math.abs(b.x - tb.x) + Math.abs(b.y - tb.y) <= DB(tb).cover); if (zs.length < 2) continue; const z1 = pick(zs), z2 = pick(zs); if (VK) { const d0 = doorOf(tb), d1 = doorOf(z1), d2 = doorOf(z2), c = { x: d0[0] * T + 8, y: d0[1] * T + 8, dir: 0, v: 64 | 16, pts: 1, taxi: tb.id, legs: [[d1, d2], [d2, d0]] }; if (VK.los(c, d0, d1, null, null)) { cars['t' + S.nextId++] = c; tb.cust++; } } else { const pts = vanRoute([tb.id, z1.id, z2.id, tb.id]); if (pts && pts.length > 2) { cars['t' + S.nextId++] = { x: pts[0][0], y: pts[0][1], dir: 0, v: 64 | 16, pts: pts.map(q => [q[0], q[1]]), i: 1, taxi: tb.id }; tb.cust++; } }   /* VERKEHR: Taxi fährt Etappen */ } carList = Object.values(cars); }
}
// ---------- Gründungs-Antrag: ein Bewohner möchte einen Betrieb der Kette gründen und nennt seinen Wunschplatz ----------
/* GRAMM: Brief-Texte mit {ba} = Gebäude mit Artikel (artB in i18n-n.js) */ const GRUEND = ['muehle', 'molkerei', 'metzgerei', 'spedition', 'supermarkt', 'schreinerei', 'werkstatt'];
function gruendDay() { /* 34-KREATIV */ if (KRA()) return;
  if (S.gruend && (!personById(S.gruend.pid) || S.day - S.gruend.day > 8)) { const it = (S.post || []).find(x => x.gruend && !x.done); if (it) { it.done = 1; it.read = 1; } S.gruend = null; }
  if (S.gruend || (S.post || []).some(x => x.gruend && !x.done)) return;
  if (window.BAUANTRAG) return;   // BAUANTRAG: Gründer und Investoren stellen jetzt Bauanträge mit Platz-Vorschlag (js/bauantrag.js)
  { const iv = S.people.find(p => p.invest && !p.pacht && bOf(p.home) && BDEF[p.invest] && !S.b.some(b => b.t === p.invest)); if (iv) { const tp = iv.invest, d = BDEF[tp], h = bOf(iv.home); iv.invest = null;   // Investor: zahlt alles selbst
    postAdd({ kind: 'antrag', gruend: tp, pid: iv.id, who: P().name(iv), wx: h.x, wy: h.y, share: d.cost, invest: 1, title: t('s_inv_title', { n: iv.first, b: nm(tp), ba: window.artB ? artB(tp) : nm(tp) }), lines: [t('s_inv_l1', { n: iv.first, b: nm(tp), g: d.cost }), t('s_inv_l2')] }); P().bubble(iv, 'idee', true); stat('investor'); return; } }
  const fb = bankOn() ? bankR().found : 1;
  if (S.day - (S.gruendD || -9) < 4 || R() > 0.4 * fb) return;
  const frei = GRUEND.filter(k => !reqLock(k) && !S.b.some(b => b.t === k) && BDEF[k].tier <= S.stage); if (!frei.length) return;
  const c = S.people.filter(p => p.role === 'erwachsen' && !p.pacht && !p.main && p.age >= 22 && !(window.LB && LB.pflichtBleibt && LB.pflichtBleibt(p)) /* LW3-8 */ &&(window.WOHL ? window.WOHL.kannGruenden(p, window.WOHL.betrag(bankOn() ? 35 : 60)) : p.geld >= (bankOn() ? 35 : 60)) && bOf(p.home)).sort((a, b) => (b.ziel === 'laden' ? 50 : 0) + b.geld + b.stats.fleiss * 8 - ((a.ziel === 'laden' ? 50 : 0) + a.geld + a.stats.fleiss * 8))[0]; if (!c) return;
  const tp = frei.find(k => P().ARCH[c.arch].jobs.includes(k)) || pick(frei), d = BDEF[tp], h = bOf(c.home), share = window.WOHL ? window.WOHL.gruenderAnteil(c.geld, d.cost, bankOn() ? bankR().found : 0) : Math.round(Math.min(c.geld * 0.8 + (bankOn() ? d.cost * 0.2 * bankR().found : 0), d.cost * 0.6) / 10) * 10;   /* WOHL: Deckel 30 % */   // mit Bank: Kredit für Gründer
  S.gruendD = S.day; postAdd({ kind: 'antrag', gruend: tp, pid: c.id, who: P().name(c), wx: h.x, wy: h.y, share, title: t('s_gr_title', { b: nm(tp) }), lines: [t('s_gr_l1', { b: nm(tp), ba: window.artB ? artB(tp) : nm(tp) }), t('s_gr_l2', { g: share, r: d.cost - share })] }); P().bubble(c, 'idee', true); stat('gruendAntrag');
}
function gruendChoices(it) {
  const p = personById(it.pid); if (it.done || !p || !BDEF[it.gruend]) return null; const d = BDEF[it.gruend];
  return [{ id: 'platz', label: it.share >= d.cost ? t('s_inv_platz') : t('s_gr_platz', { g: d.cost - it.share }), run: () => { if (S.gold < d.cost - it.share) { toast(t('s_no_geldX', { g: Math.ceil(d.cost - it.share - S.gold) })); return; } S.gruend = { t: it.gruend, pid: it.pid, wx: it.wx, wy: it.wy, share: it.share, day: S.day, post: it.id }; setTimeout(() => { try { window.ui && ui.tool(it.gruend); } catch (e) { /* egal */ } }, 80); } },
    { id: 'nein', label: t('s_ba_nein'), run: () => { it.done = 1; S.gruend = null; P().bubble(p, 'naja', true); toast(t('s_ba_no', { n: it.who })); } }];   // BAUANTRAG: Nein ohne Strafe
}
function gruendDone(b, gr, p) {
  const dist = Math.abs(b.x - gr.wx) + Math.abs(b.y - gr.wy), zf = dist <= 5 ? 2 : dist <= 12 ? 1 : 0; const it = (S.post || []).find(x => x.id === gr.post); if (it) { it.done = 1; it.read = 1; } S.gruend = null;
  if (fuehrtSchon(p, b)) { dazuBetrieb(b, p); b.gruender = p.id; p.mood = clamp(p.mood + 1.5, -10, 10); stat('gruendung'); fame(3, 'gruendung'); emit('event', { type: 'founded', b, p, zf }); return; }   /* 55: zweiter, dritter … Betrieb */
  if (p.job && p.job !== b.id) { const o = bOf(p.job); if (o) o.staff--; } p.job = b.id; pDirty(); p.pacht = b.id; b.betrieb = 'pacht'; b.paechter = p.id; b.gruender = p.id; b.pq = clamp(0.85 + zf * 0.12 + (p.stats.fleiss - 5) * 0.03, 0.75, 1.3); /* PQ */
  P().init(p); P().mem(p, 'pacht', { t: b.t }); p.zielOk = 1; p.glow = 3; p.mood = clamp(p.mood + [0.5, 1.5, 3.5][zf], -10, 10); p.fav = Math.min(100, p.fav + [3, 10, 25][zf]); P().relief(p, 20); P().bubble(p, zf === 2 ? 'herz' : 'lachen', true);   /* BAUANTRAG: weiter Platz ohne Abzug */ p.base = moodBase(p);
  stat('gruendung'); fame(3, 'gruendung'); setTimeout(() => toast(t('s_gr_done' + zf, { n: p.first, b: nm(b.t), ba: window.artB ? artB(b.t) : nm(b.t) }), true), 60); emit('event', { type: 'founded', b, p, zf });
}
// BAUANTRAG: fertiger Bau aus einem Bauantrag gehört dem Antragsteller. Laden/Betrieb/Investor: wie eine Gründung (Pächter + Eigentümer).
// Eigenheim: der Haushalt zieht ein (wie ein Umzug), das Haus bleibt in seiner Hand (b.eigen), die Stadt bekommt Grundsteuer.
function bauaFertig(b, p, art, wx, wy, post) {
  b.eigen = p.id;
  if (art !== 'haus') { gruendDone(b, { wx: wx != null ? wx : b.x, wy: wy != null ? wy : b.y, post }, p); return true; }
  if (p.queue) { const q = S.queue.find(x => x.id === p.queue); if (q) { doMoveIn(q, b, true, true); p.zielOk = 1; P().mem(p, 'ziel'); P().bubble(p, 'herz', true); stat('eigenheim'); stat('zuzugBau'); fame(2, 'eigenheim'); return true; } }   // ZUZUGBAU: wartender Zuzügler-Haushalt zieht direkt ins eigene Haus
  const h = bOf(p.home), hh = h ? resOf(h.id).filter(o => (o.unit || 0) === (p.unit || 0) && (o.hh === p.hh || o === p)) : [p], un = Math.max(0, unitFor(b, hh));
  for (const o of hh) { o.unit = un; o.home = b.id; P().mem(o, 'umzug', { t: b.t }); o.glow = 3; P().relief(o, 15); o.mood = clamp(o.mood + 2, -10, 10); if (o.act && (o.act.type === 'schlaf' || o.act.type === 'zuhause')) { P().leave(o); o.act = { type: 'warten', until: 0 }; o.st = 'out'; } }
  { const dW = wx != null ? Math.abs(b.x - wx) + Math.abs(b.y - wy) : 99; if (dW <= 6 /* 31-WUNSCH2: Wunschbereich doppelt so groß */) { b.traum = 1; for (const o of hh) { o.mood = clamp(o.mood + 3, -10, 10); o.fav = Math.min(100, (o.fav || 0) + 10); } setTimeout(() => toast(t('s_traumPlatz', { n: p.first })), 60); } }   // 31-WUNSCH: am Wunschplatz gebaut = Bonus, woanders = kein Abzug
  pDirty(); p.zielOk = 1; P().mem(p, 'ziel'); P().bubble(p, 'herz', true); for (const o of hh) o.base = moodBase(o);
  for (const hb of [h, b]) if (hb && DB(hb).units) V() && V().changed('b', hb);
  stat('eigenheim'); fame(2, 'eigenheim'); emit('event', { type: 'moved', people: hh, from: h, to: b }); return true;
}
// BAUANTRAG: Leerstand zuerst – Pacht-Antrag angenommen (wie leaseDay für genau diese Person)
function bauaPacht(b, p) {
  if (!b || !p || b.betrieb !== 'leer' || b.closed || p.pacht) return false; if (window.LB && LB.pflichtBleibt && LB.pflichtBleibt(p)) return false; /* LW3-8 */ const need = window.WOHL ? window.WOHL.betrag(leaseNeed(b)) : leaseNeed(b); if (p.geld < need) return false;
  p.geld -= need; if (p.job && p.job !== b.id) { const o = bOf(p.job); if (o) o.staff--; } p.job = b.id; pDirty(); p.pacht = b.id; b.betrieb = 'pacht'; b.paechter = p.id; delete b.schild;
  b.pq = clamp(0.8 + (p.stats.fleiss + p.stats.herz + p.stats.ordnung - 15) * 0.03, 0.75, 1.25); /* PQ: Pächter-Qualität eigenes Feld, b.q bleibt Drehung */ P().init(p); P().mem(p, 'pacht', { t: b.t }); P().relief(p, 25); p.glow = 3; p.zielOk = 1; P().bubble(p, 'herz', true);
  stat('pacht'); buildOcc(); hire(); toast(t('s_pachtNeu', { n: P().name(p), b: bn(b) })); emit('event', { type: 'lease', p, b }); return true;
}
// Wohnen ist ein Markt: Miete je Haushalt und Tag; einziehen nur, wer es sich leisten kann und will
// Miete je Haushalt (Wohnung): eine Wohnung kostet ihren Anteil am Haus, Alleinstehende zahlen 80 %
const rentDay = (b, n) => { const d = DB(b); return n > 0 ? (d.miete || 0) / (d.units || 1) / MONTH_DAYS * (n >= 2 ? 1 : 0.8) * (b.mf || 1) : 0; };
const rentHouse = b => { let s = 0; for (let u = 0; u < (DB(b).units || 1); u++) s += rentDay(b, unitN(b.id, u)); return s; };
function unitN(id, u) { let n = 0; for (const p of resOf(id)) if ((p.unit || 0) === u) n++; return n; }   // TEMPO
const rentOf = p => { const b = bOf(p.home); if (!b || p.role === 'schueler' || p.gast || (window.WG && WG.lehrKind(p)) /* LW3-2: Lehrling bis 18 – Kostgeld statt Miete */) return 0; const hh = unitOf(b.id, p.unit || 0).filter(o => !o.gast) /* 32-ABRISS: Gäste zahlen keine Miete */, ad = hh.filter(o => o.role !== 'schueler' && !(window.WG && WG.lehrKind(o)) /* LW3-2 */).length || 1; return rentDay(b, hh.length) / ad * 0.5 * (b.eigen ? 0.5 : 1); };   // BAUANTRAG: Eigentümer zahlt nur Grundsteuer
const budgetOf = list => list.reduce((s, p) => s + (p.role === 'schueler' ? 0 : p.role === 'rentner' ? 5 : 3 + p.inc * 2.2) + (window.WOHL ? window.WOHL.alt(Math.max(0, p.geld)) : Math.max(0, p.geld)) / 12, 0);   // WOHL
function canAfford(list, b) { return budgetOf(list) * 0.45 >= rentDay(b, list.length) * 0.5; }
function wantsHome(list, b) { const a = list[0], zg = DB(b).zg; if (b.t === 'studentenheim' && b.hall && !list.every(m => m.stu || m.internat)) return false;   /* 32-NAH3: Campus-Wohnheim nur, wer gerade studiert (oder Internat) */ if (zg === 'jugend' && !list.every(m => (m.age < 30 || m.stu) && (m.role !== 'schueler' || m.internat))) return false; if (zg === 'rentner' && !list.every(m => m.role === 'rentner' || m.age >= 58)) return false; const fein = window.WOHL ? hhK(list) >= 3 && !list.some(einfach) : a.inc >= 4; /* 29-MARKT: echte Klasse statt Geburts-Einkommen, „lebt gern einfach“ ausgenommen */ if (fein && wohnwert(b) < -1.5) return false; if (fein && b.t === 'wohnwagen') return false; return true; }
// 29-MARKT: Wohnungsmarkt nach Geld – Mietlast-Quote je Haushalt (Miete in G / Einkommen in G), Klasse des Haushalts, „lebt gern einfach“
const WM_EINF = ['wohnwagen', 'siedlung', 'studentenheim'], WM_PREIS = [1.2, 0.8, 0.35, 0.1, 0], WM_KOMF = [0.3, 0.6, 1, 1.3, 1.6];
const wmHash = id => { let x = Math.imul((id | 0) ^ 0x5bd1e995, 2654435761) >>> 0; x ^= x >>> 13; x = Math.imul(x, 1274126177) >>> 0; return ((x ^ (x >>> 16)) >>> 0) % 1000 / 1000; };
const einfach = p => { const tr = p.traits || []; return tr.includes('geizig') || (tr.includes('eigenbroetler') && (p.interests || []).includes('natur')) || wmHash(p.id || 0) < 0.05; };
const wmAd = hh => hh.filter(o => !(window.WOHL ? window.WOHL.istKind(o) : o.role === 'schueler'));
function hhK(hh) { const W = window.WOHL; if (!W) return 2; let k = 0; for (const o of wmAd(hh)) k = Math.max(k, W.rang(W.wealthOf(o))); return k; }
let wmLd = -1; const wmLc = new Map();   // Lohn je Person, 1× am Tag gemerkt (nicht gespeichert)
function wmLohn(o) { if (wmLd !== S.day) { wmLd = S.day; wmLc.clear(); } let v = wmLc.get(o.id); if (v != null) return v; const W = window.WOHL;
  if (!W) v = o.role === 'rentner' ? 5 : 3 + (o.inc || 0) * 2.2; else if (o.queue && !o.job && o.role === 'erwachsen') v = W.lohnOf(Object.assign({}, o, { job: 1 }), { stufe: S.stage || 0 });   // Zuzügler: zu erwartender Lohn
  else v = W.lohnOf(o, Object.assign(wctx(o), { gearbeitet: true })); wmLc.set(o.id, v); return v; }
const wmInc = hh => { let s = 0; for (const o of wmAd(hh)) s += wmLohn(o); return s; };
function mietQ(hh, b, inc, n) { if (inc == null) inc = wmInc(hh); if (!(inc > 0)) return 9; const f = window.WOHL ? 10 : 1, soz = hh.some(o => o.sozial) ? 0.5 : 1; return rentDay(b, n || hh.length) * 0.5 * f * soz * (b.eigen ? 0.5 : 1) / inc; }
const wmP = (k, ef) => ef ? Math.max(0.8, WM_PREIS[k]) : WM_PREIS[k];
const wmOn = () => !!window.WOHL && !(window.STORY && S.story && !(S.story.done || {}).zuzug && S.day < 12);   // Start ab Zuzugs-Quest oder Tag 12
const wmCap = ab => { const u = S.umz && S.umz.d === S.day ? S.umz : (S.umz = { d: S.day, n: 0, ab: 0 }); return u.n < 2 && (!ab || u.ab < 1); };
const wmCount = ab => { wmCap(); S.umz.n++; if (ab) S.umz.ab++; };
const wmEng = (b, n) => b.t === 'wohnwagen' && n > ((b.lv || 1) >= 3 ? 2 : 1);
let wmIx = -1; const wmIm = new Map();   // 29-MARKT C: Internats-Zimmer, die Eltern zahlen (G-alt je Tag, wie rentOf)
function wmIntern(p) { if (wmIx !== S.day) { wmIx = S.day; wmIm.clear(); for (const k of S.people) if (k.internat) { const b = bOf(k.home); if (b) wmIm.set(k.internat, (wmIm.get(k.internat) || 0) + rentDay(b, 1) * 0.5 * (k.sozial ? 0.5 : 1)); } } return wmIm.get(p.id) || 0; }
function setRent(b, f) { if (typeof b !== 'object') b = bOf(b); if (!b) return; b.mf = RENT[rentLv({ mf: clamp(+f, 0.6, 1.6) })]; if (rentUnmut(b) < 0.3) b.unmutD = 0; for (const p of S.people) if (p.home === b.id) p.base = moodBase(p); stat('rentSet'); return b.mf; }
const market = () => S.b.filter(b => DB(b).cap && !b.closed && freeIn(b) > 0).map(b => ({ id: b.id, t: b.t, name: bn(b), free: freeIn(b), miete: Math.round(DB(b).miete * (b.mf || 1)), wohnwert: +wohnwert(b).toFixed(1), wert: landValue(b.x, b.y) }));
// Umzüge aus eigenem Antrieb: Ziel „eigenes Haus“, Lärm, zu eng – wer gespart hat, zieht in ein besseres freies Haus
function moveDay() { const f = moveDayIt(); while (f(1e9)) { /* weiter */ } }
function moveDayIt() { let i = 0, fs = null, abC = null;   // TEMPO: f(budget ms) → true = noch nicht fertig (Suche geht beim nächsten Aufruf bei Person i weiter)
  return budget => {
  if (S.day < 2) return false;
  // TEMPO: Suche (nur lesen) als Stapel-Rechnung; der Umzug selbst danach außerhalb
  const t0 = performance.now();
  const mv = batch(() => { if (!fs) fs = fanSrc(); const L = S.people; for (; i < L.length; i++) { if (performance.now() - t0 > budget) return 'weiter'; const p = L[i];
    if (p.role === 'schueler' || p.pachtHome) continue; const h = bOf(p.home); if (!h || h.t === 'hof') continue;
    const hh = resOf(h.id).filter(o => (o.unit || 0) === (p.unit || 0) && (o.hh === p.hh || o === p)); if (hh[0] !== p) continue;
    const ww = wohnwert(h) + fanScore(p, h, fs), wish = p.ziel === 'haus' && (window.WOHL ? window.WOHL.altG(p) : p.geld) > 120 ? 1.2 : 0;
    // 29-MARKT: zweiter Auslöser Geld (Abstieg > 0,40 · Aufstieg) + Preis-Teil je Klasse; Sperre 12 Tage, Deckel 2/Tag (davon 1 Abstieg)
    const wm = wmOn(); let mk = 0, k = 2, ef = false, inc = 0, q0 = 0;
    if (wm) { if (p.umzT != null && S.day - p.umzT < 12) continue;
      k = hhK(hh); ef = hh.some(einfach); inc = wmInc(hh); q0 = mietQ(hh, h, inc);
      const frei = !hh.some(o => o.main || o.key || o.pachtHome) && !h.eigen && !(S.gruend && hh.some(o => o.id === S.gruend.pid));
      if (frei && q0 > 0.40 && (k <= 1 || q0 > 0.8) && wmCap(true)) mk = 1;   // Abstieg für Arme/Knappe; wer Erspartes hat, erst bei sehr hoher Last
      else if (frei && !ef && k >= 2 && !(p.umzT != null && S.day - p.umzT < 24) && wmCap() && (   /* Aufstieg höchstens alle 24 Tage */(WM_EINF.includes(h.t) && !(h.t === 'studentenheim' && hh.every(o => o.age < 30))) || (q0 < 0.10 && k >= 3))) mk = 2; }
    if (ww > -1 && !wish && !mk) continue;
    if (wm && !mk && !wmCap()) continue;
    const scOf = (b, d, q) => wohnwert(b) + fanScore(p, b, fs) + (d.fein ? 1.2 * WM_KOMF[k] : 0) - wmP(k, ef) * Math.min(q, 3) * 4 - (wmEng(b, hh.length) ? 0.6 : 0) - (WM_EINF.includes(b.t) && b.t !== 'studentenheim' && k >= 3 && !ef ? 1 : 0) - (S.flags.makler ? 0 : 0.3);
    let best = null, bs = ww + 1 - wish, bq = 0;
    if (wm) { const cur = scOf(h, DB(h), q0) + (S.flags.makler ? 0 : 0.3); bs = mk === 1 ? -1e9 : mk === 2 ? cur + 0.6 - wish : cur + 1 - wish; }
    const bud = budgetOf(hh) * 0.45;   // TEMPO: = canAfford(hh, b), billige Prüfungen zuerst (alle Prüfungen ohne Nebenwirkung)
    for (const b of S.b) { const d = DB(b); if (!d.cap || b === h || b.closed || b.t === 'hof' || !(bud >= rentDay(b, hh.length) * 0.5)) continue; if (d.zg && !wantsHome(hh, b)) continue; if (d.zg === 'rentner' && window.ZL && ZL.bleibt(p)) continue; /* 32-ZIEL: wer ein eigenes Haus hat oder kurz davor ist, zieht nicht ins Heim */ /* 28-FILTER: Zielgruppen-Heime (Studenten/Senioren) auch beim freiwilligen Umzug nur für die passende Gruppe */ if (wm && !d.zg && !wantsHome(hh, b)) continue; const uf = unitFor(b, hh); if (uf < 0) continue; const iu = inUnit(b, uf); if (!iu.every(o => hh.includes(o)) && iu.length) continue;
      let sc; if (wm) { const q = mietQ(hh, b, inc); if (mk === 1 && q > 0.30) continue; if (mk === 2 && (q > 0.25 || WM_EINF.includes(b.t))) continue; if ((k <= 1 && q > 0.40) || (k >= 2 && !ef && WM_EINF.includes(b.t) && b.t !== 'studentenheim')) continue; /* kein Ziel, das gleich den nächsten Umzug auslöst */ if (wohnwert(b) + fanScore(p, b, fs) <= -0.8) continue; sc = scOf(b, d, q); if (sc > bs) { bs = sc; best = b; bq = q; } continue; }
      sc = wohnwert(b) + fanScore(p, b, fs) + (d.fein ? 1.2 : 0) + (d.miete > DB(h).miete ? 0.4 : 0) - (S.flags.makler ? 0 : 0.3); if (sc > bs) { bs = sc; best = b; } }
    if (wm && mk) { if (!best) wmWant.set(p.id, { d: S.day, k: mk === 1 ? 'billiger' : 'besser' }); else wmWant.delete(p.id); }
    if (!best) continue;
    const why = !wm ? '' : mk === 1 ? 'billiger' : mk === 2 ? (ef ? 'einfach' : 'besser') : 'lage';
    if (mk === 1) { if (!abC || q0 > abC.q) abC = { p, h, hh, best, q: q0, why }; continue; }   // Abstieg: wer die höchste Mietlast hat, bekommt den freien Platz (am Ende der Runde)
    if (R() > 0.5) continue;
    return { p, h, hh, best, why }; } const r = abC; abC = null; return r; });
  if (mv === 'weiter') return true;
  if (!mv) return false; const { p, h, hh, best, why } = mv; {
    { const un = Math.max(0, unitFor(best, hh)); for (const o of hh) o.unit = un; pDirty(); }
    for (const o of hh) { o.home = best.id; pDirty(); if (why) { o.umzT = S.day; P().mem(o, 'umzugW', { t: best.t, von: h.t, why }); } else P().mem(o, 'umzug', { t: best.t }); o.glow = 2; P().relief(o, 10); if (o.ziel === 'haus' && DB(best).fein) { o.zielOk = 1; P().mem(o, 'ziel'); } if (o.act.type === 'schlaf' || o.act.type === 'zuhause') { P().leave(o); o.act = { type: 'warten', until: 0 }; o.st = 'out'; } o.base = moodBase(o); }
    if (why) { wmCount(why === 'billiger'); wmWant.delete(p.id); if (why === 'besser' && WM_EINF.includes(h.t)) wmNews(p, hh, h, best); }
    for (const hb of [h, best]) if (DB(hb).units) V() && V().changed('b', hb);
    stat('umzug'); if (why) stat('wm_' + why); toast(t('s_umzug', { n: hh.length > 1 ? t('s_fam', { n: p.last }) : P().name(p), b: bn(best) })); emit('event', { type: 'moved', people: hh, from: h, to: best, why }); return false;
  } };
}
const wmWant = new Map();   // 29-MARKT: wer gern umziehen würde, aber nichts Passendes findet (für die Warum?-Zeile, nicht gespeichert)
function wmNews(p, hh, h, b) {   // 29-MARKT D: Aufstieg mit Geschichte – höchstens 1 Meldung je 12 Tage, Abstiege nie
  if (S.flags.wmNews != null && S.day - S.flags.wmNews < 12) return; S.flags.wmNews = S.day;
  try { const n = hh.length > 1 ? t('s_fam', { n: p.last }) : P().name(p), L = window.I18N || {}, f = l => ((L[l] && L[l].s_wm_news) || '').split('{n}').join(n).split('{a}').join((L[l] && L[l]['s_b_' + h.t]) || h.t).split('{b}').join((L[l] && L[l]['s_b_' + b.t]) || b.t);
    if (window.NEWS) NEWS.add({ k: 'wm_auf' + p.id, cat: 'meldung', ic: 'haus', col: 'gelb', t: { de: f('de'), en: f('en') } }); } catch (e) { /* egal */ } }
// Zu hohe Miete: nach 2 Tagen ein Brief ins Postfach, nach 5 Tagen zieht ein Haushalt aus (Hauptfiguren bleiben und murren nur)
function leaveTown(list, why, quiet) {   // FAM: quiet = Abschied/Auszug aus der Familie (kein Ansehen-Abzug, keine Wegzug-Zählung, keine Wegzug-Meldung)
  if (window.FAM) try { FAM.left(list); } catch (e) { /* egal */ }   // FAM: Archiv + Index aktuell
  if (window.TALENT) try { TALENT.weg(list); } catch (e) { /* egal */ }   /* TALENT */

  for (const p of list) { if (p.loc) { const lb = bOf(p.loc); if (lb) lb.inside = lb.inside.filter(i => i !== p.id); } const jb = bOf(p.job); if (jb) { if (p.pacht === jb.id) { jb.betrieb = 'leer'; jb.paechter = 0; delete jb.schild; } } if (followId === p.id) followId = 0; }
  for (const p of list) konzernErbe(p, list);   /* 55 */
  const ids = new Set(list.map(p => p.id)); S.people = S.people.filter(p => !ids.has(p.id)); S.wishes = S.wishes.filter(w => !ids.has(w.pid)); bubbles = bubbles.filter(q => !ids.has(q.pid));
  if (quiet) { for (const p of list) for (const k in p.rel || {}) { const o = personById(+k); if (o) { if (o.rel) delete o.rel[p.id]; if (o.crush === p.id) o.crush = 0; } } pIdx = {}; pDirty(); if (list.some(p => p.job)) hire(); return; }   // FAM: nur Bekannte anfassen (Tempo)
  for (const p of S.people) { for (const id of ids) { if (p.rel && p.rel[id] != null) delete p.rel[id]; if (p.crush === id) p.crush = 0; } }
  pIdx = {}; hire(); stat('wegzug', list.length); fame(-2, 'wegzug'); emit('event', { type: 'left', people: list, why });
}
// FAM: Familie & Freunde (js/familie.js, window.FAM) – Host: so kennt das Modul das Spiel. Tagesarbeit in Häppchen (FAM.queue am Tageswechsel, FAM.step je Bild).
if (window.I18N) { Object.assign(I18N.de, { s_l_erbe: 'Vermächtnis an die Stadt', s_m_famHochzeit: 'Hochzeit mit {n}!', s_m_famGeburt: 'ein Kind bekommen: {n}', s_m_famAbschied: 'Abschied von {n}', s_m_famVerlobt: 'verlobt mit {n}', s_m_famPaar: 'mit {n} zusammengekommen' });
  Object.assign(I18N.en, { s_l_erbe: 'Bequest to the town', s_m_famHochzeit: 'married {n}!', s_m_famGeburt: 'had a baby: {n}', s_m_famAbschied: 'said goodbye to {n}', s_m_famVerlobt: 'engaged to {n}', s_m_famPaar: 'got together with {n}' }); }
const FAM_CAP = [24, 48, 80, 120];   // Gräber je Friedhof-Stufe
const famFh = () => { const f = S.b.find(b => b.t === 'friedhof' && !b.closed); return f ? { id: f.id, cap: FAM_CAP[Math.min(FAM_CAP.length, f.lv || 1) - 1] } : null; };
const famDoor = id => { const b = bOf(id); if (!b) return null; const d = doorOf(b); return [d[0] * T + 8, d[1] * T + 8]; };
const FAM_WL = { arm: 0.6, knapp: 0.8, normal: 1, wohlhabend: 1.2, reich: 1.35 };
function famHome(mem, o) {   // freie Wohnung für eine Gruppe (Auszug, Hochzeit, Geburt, Seniorenheim): bezahlbar, passende Zielgruppe, nahe der Familie
  o = o || {}; const n = mem.length, real = mem.filter(m => m && m.id), nb = o.near ? bOf(o.near.home) : null, bud = budgetOf(real) * 0.45; let best = null, bs = -1e9, pref = null, ps = -1e9;
  for (const f of freeUnits()) { const b = f.b; if (f.cap < n || b.t === 'hof' || b.moving || !real.length) continue;
    if (!(bud >= rentDay(b, n) * 0.5)) continue; if (DB(b).zg && !wantsHome(real, b)) continue;
    const sc = wohnwert(b) - (nb ? (Math.abs(nb.x - b.x) + Math.abs(nb.y - b.y)) * 0.08 : 0) - (o.small ? f.cap * 0.6 : 0) + R() * 0.3 - (wmOn() ? 0.5 * wmP(hhK(real), real.some(einfach)) * Math.max(0, Math.min(3, mietQ(real, b, null, n)) - 0.2) * 4 : 0);   // 29-MARKT: Preis-Teil mit Gewicht ½
    if (o.prefer && b.t === o.prefer) { if (sc > ps) { ps = sc; pref = f; } } else if (sc > bs) { bs = sc; best = f; } }
  const f = pref || best; return f ? { home: f.b, unit: f.u, pref: f === pref ? 1 : 0 } : null;
}
function famMove(mem, tp, spot) {
  let hb, un, hh; if (tp) { hb = bOf(tp.home); un = tp.unit || 0; if (!tp.hh) tp.hh = S.nextId++; hh = tp.hh; } else { hb = spot && spot.home; un = spot ? spot.unit || 0 : 0; hh = S.nextId++; }
  if (!hb) return; const old = new Set();
  for (const o of mem) { if (o.home !== hb.id) old.add(o.home); o.home = hb.id; o.unit = un; o.hh = hh; P().mem(o, 'umzug', { t: hb.t }); o.glow = 2; if (o.act && (o.act.type === 'schlaf' || o.act.type === 'zuhause')) { P().leave(o); o.act = { type: 'warten', until: 0 }; o.st = 'out'; } }
  pDirty(); for (const o of mem) o.base = moodBase(o);
  for (const id of old) { const b = bOf(id); if (b && DB(b).units) V() && V().changed('b', b); } if (DB(hb).units) V() && V().changed('b', hb);
}
function famAdd(p, near) {   // Baby, Partner aus dem Nachbarort, Enkel: zieht direkt mit ein (gleiche Wohnung, gleicher Haushalt)
  const hb = bOf(near.home); if (!hb) return; if (!near.hh) near.hh = S.nextId++; p.hh = near.hh; p.unit = near.unit || 0;
  addPerson(p, hb); pDirty();
  for (const o of unitOf(hb.id, p.unit)) if (o !== p) { o.rel = o.rel || {}; p.rel = p.rel || {}; const v = Math.max(50, o.rel[p.id] || 0); o.rel[p.id] = v; p.rel[o.id] = Math.max(v, p.rel[o.id] || 0); }
  p.base = moodBase(p); if (DB(hb).units) V() && V().changed('b', hb);
}
function famTree(mo) {   // Geburtsbaum: Setzling auf einem freien Feld am Haus (nie auf Straße oder vor einer Tür)
  const h = bOf(mo.home); if (!h || !BDEF.baum) return null; const d = DB(h), dr = doorOf(h), c = [];
  for (let j = -1; j <= d.h; j++) for (let i = -1; i <= d.w; i++) { if (i >= 0 && i < d.w && j >= 0 && j < d.h) continue; const X = h.x + i, Y = h.y + j; if (Math.abs(X - dr[0]) + Math.abs(Y - dr[1]) <= 1) continue; c.push([X, Y]); }
  const r0 = rotG; rotG = 0; try { for (let k = c.length - 1; k > 0; k--) { const m = (R() * (k + 1)) | 0; [c[k], c[m]] = [c[m], c[k]]; }
    for (const [X, Y] of c) { if (X < 0 || Y < 0 || X >= MW || Y >= MH || !unlocked(X, Y) || isRoad(X, Y) || ter(X, Y) === TER.WATER || !canPlace('baum', X, Y)) continue;
      const b = mkB('baum', X, Y); b.geb = 1; S.b.push(b); buildOcc(); V() && V().changed('b', b); for (let i = 0; i < 10; i++) addP('spark', X * T + 8, Y * T + 4, { col: '#9ae07a', vx: (R() - 0.5) * 30, vy: (R() - 0.5) * 20, vz: 14 + R() * 14, g: 50, life: 0.8 + R() * 0.4 }); return b.id; }
  } catch (e) { /* egal: dann ohne Setzling */ } finally { rotG = r0; } return null;
}
const FAM_IC = { paar: 'herz', verlobt: 'ring', hochzeit: 'ring', geburt: 'herz', abschied: 'blume', hundert: 'torte', silberhochzeit: 'torte', goldhochzeit: 'torte', auszug: 'haus', sucheWohnung: 'haus', zuKindern: 'haus', seniorenheim: 'haus', erbeHaus: 'haus', enkelZiehtHer: 'koffer', wegzugFamilie: 'koffer', partnerAusNachbarort: 'koffer', erbeFirma: 'urkunde', uebergabe: 'urkunde', nfRente: 'urkunde', nfLehre: 'urkunde', nfTod: 'urkunde', /* 32-NACHF */ nachfolgerGesucht: 'urkunde', vermaechtnis: 'urkunde', friedhofVoll: 'brief' };
const FAM_BUN = { paar: ['{n} neue Paare', '{n} new couples'], auszug: ['{n} Auszüge in die erste eigene Wohnung', '{n} first homes of their own'], sucheWohnung: ['{n} junge Leute suchen eine Wohnung', '{n} young people looking for a flat'], geburt: ['{n} Babys sind zur Welt gekommen', '{n} babies were born'] };
const FAM_BIG = { hochzeit: 1, geburt: 1, abschied: 1, hundert: 1, goldhochzeit: 1, verlobt: 1 };
const famQ = [];   // Meldungen (Glocke/Karte/Gazette) kommen gesammelt danach, je Bild eine – DOM-Arbeit nie mitten in der Tagesarbeit
function famOut() {
  const e = famQ.shift(); if (!e) return;
  try { const de = FAM.evText(e, 'de'), en = FAM.evText(e, 'en'), at = e._at;
    if (window.NEWS) { const bn2 = FAM_BUN[e.k]; NEWS.add({ k: 'fam_' + e.k, cat: 'familie', ic: FAM_IC[e.k] || 'herz', col: e.k === 'abschied' ? 'blau' : 'gelb', t: { de, en }, bun: bn2 ? { de: bn2[0], en: bn2[1] } : null, x: at ? at[0] : undefined, y: at ? at[1] : undefined });
      if (FAM_BIG[e.k] && NEWS.level !== 'ruhig' && (!NEWS.pinHit || NEWS.pinHit({ t: { de, en } }))) NEWS.card(window.LANG === 'en' ? en : de); }   // MELD: Familien-Karte nur bei angehefteter Person   // Karte geht durch die Meldungs-Bremse (nie während Bauen/Fenster/Lektion)
    emit('event', e);   // u. a. Gazette (momente.js)
  } catch (er) { /* egal */ }
}
function famEmit(e) {   // in der Stadt sofort (Herzchen, Erinnerung, Funkeln), Glocke/Karte/Gazette danach über famQ
  try {
    const a = personById(e.a || e.p), b = personById(e.b), at = a && famDoor(a.home); e._at = at; famQ.push(e); if (famQ.length > 40) famQ.shift();
    if (e.k === 'auszug' && window.WG && !window.WG_AUS) try { WG.auszug(e); } catch (er) { /* egal */ }   /* LW3-1: Auszug als Moment (sofort, nicht erst über famQ) */
    const nmn = x => x ? x.first + ' ' + x.last : '';
    if ((e.k === 'hochzeit' || e.k === 'verlobt' || e.k === 'paar') && a && b) { const mk = e.k === 'hochzeit' ? 'famHochzeit' : e.k === 'verlobt' ? 'famVerlobt' : 'famPaar'; P().mem(a, mk, { n: nmn(b) }); P().mem(b, mk, { n: nmn(a) }); for (const o of [a, b]) { P().bubble(o, 'herz', true); o.glow = 3; o.mood = clamp(o.mood + (e.k === 'paar' ? 1 : 2.5), -10, 10); }
      if (e.k === 'hochzeit' && at) for (let i = 0; i < 24; i++) { const w = R() * Math.PI * 2; addP('spark', at[0] + Math.cos(w) * 10, at[1] - 6 + Math.sin(w) * 6, { col: i % 3 ? '#ffd27a' : '#ff9ac0', vx: Math.cos(w) * 26, vy: Math.sin(w) * 16, vz: 20 + R() * 22, g: 50, life: 0.9 + R() * 0.5 }); } }
    if (e.k === 'geburt') { const k = personById(e.p); for (const id of e.eltern || []) { const o = personById(id); if (o && k) { P().mem(o, 'famGeburt', { n: k.first }); P().bubble(o, 'lachen', true); o.glow = 3; o.mood = clamp(o.mood + 2.5, -10, 10); } } }
    if (e.k === 'abschied') stat('famAbschied'); if (e.k === 'geburt') stat('famGeburt'); if (e.k === 'hochzeit') stat('famHochzeit');
  } catch (er) { /* egal */ }
}
const famOthers = () => { const P0 = S.people, n = P0.length; if (n <= 160) return P0; const o = []; for (let i = 0; i < 160; i++) o.push(P0[(R() * n) | 0]); return o; };   // Aussehen eindeutig: Stichprobe statt alle (Tempo)
function famHostObj() {
  return {
    S: () => S, day: () => S.day, rng: R, people: () => S.people, byId: personById,
    year: d => 1985 + Math.floor((Math.floor(d / MONTH_DAYS) + MON0) / 12), wd: d => d % 7,
    roleFor: a => P().roleFor(a), isMain: p => !!(p.main || p.key),
    roleChanged(p, was) { if (was === 'erwachsen' && p.role === 'schueler' && window.WG && WG.rolle && WG.rolle(p, 'schueler') === 'erwachsen') { p.role = 'erwachsen'; return; }   /* LW3-2: Lehrling (16–17) bleibt beim Geburtstag im Betrieb */ if (p.role === 'rentner' && p.job) { const b = bOf(p.job); if (b && b.staff > 0) b.staff--; if (p.pacht) { if (b && b.paechter === p.id) { b.betrieb = 'leer'; b.paechter = 0; delete b.schild; } p.pacht = 0; } p.job = 0; pDirty(); P().init(p); hire(); } else if (was === 'schueler' && p.role === 'erwachsen') { try { starthilfe(p); } catch (e) { /* 32-LEBFIX */ } P().init(p); hire(); } },
    create: rec => P().create(rec, famOthers()), add: famAdd, move: famMove, findHome: famHome,
    fits: (p, n) => { const b = bOf(p.home); return !!b && unitOf(b.id, p.unit || 0).length + n <= unitCap(b); },
    remove: (p, w) => leaveTown([p], w === 'fort' ? 'fort' : 'familie', true),
    business: p => { const b = p.pacht && bOf(p.pacht); return b && b.paechter === p.id ? { id: b.id, name: bn(b) } : null; },
    handBusiness(from, to, bid, sign) { const b = bOf(bid); if (!b) return; if (to && P().roleFor(to.age || 0) === 'rentner' && !(to.fam && to.fam.wk)) { const y = window.FIRMEN && FIRMEN.erbeJung ? FIRMEN.erbeJung(from, to, bid) : null; if (!y) { this.freeBusiness(bid); return; } to = y; }   /* 29-FIRMA: Rentner bekommt keinen Betrieb – jüngeres Familienmitglied oder frei */ if (to.job && to.job !== bid) { const o = bOf(to.job); if (o && o.staff > 0) o.staff--; } from.pacht = 0; if (from.job === bid) { from.job = 0; if (b.staff > 0) b.staff--; }
      to.job = bid; to.pacht = bid; b.paechter = to.id; b.betrieb = 'pacht'; if (sign) b.schild = sign; else delete b.schild; pDirty(); P().init(to); P().init(from); P().mem(to, 'pacht', { t: b.t }); to.glow = 3; for (const x of betriebeVon(from)) if (x !== b) { x.paechter = to.id; if (x.eigen === from.id) x.eigen = to.id; if (x.firma && x.firma.owner === from.id) x.firma.owner = to.id; if (x.chefK) x.chefK = to.id; } /* 55: alle Betriebe gehen an denselben Erben */ hire(); },
    freeBusiness(bid) { const b = bOf(bid); if (!b) return; const o = personById(b.paechter); if (o && o.pacht === bid) { o.pacht = 0; if (o.job === bid) o.job = 0; P().init(o); } b.betrieb = 'leer'; b.paechter = 0; delete b.schild; pDirty(); hire(); },
    friedhof: famFh, gift: (g, p) => { S.gold += g; led('s_l_erbe', g); },
    erbe: (p, heirs) => window.WOHL && window.WOHL.erbe ? window.WOHL.erbe(p, heirs) : null,
    wohlstand: p => window.WOHL ? (FAM_WL[window.WOHL.wealthOf(p)] || 1) : 1,   // (sim.js hat ein eigenes const WOHL – immer window.WOHL)
    relAdd: (a, b, v) => { P().relAdd(a, b, v); P().relAdd(b, a, v); },
    grief: (o, p) => { P().mem(o, 'famAbschied', { n: p.first + ' ' + p.last }); o.mood = clamp(o.mood - 1.2, -10, 10); },
    plantTree: famTree,
    room: n => !(window.DEMO && DEMO.on) || S.people.length + (n || 1) <= DEMO.CAP,   // Demo-Deckel, ohne Hinweis
    farewells: () => !(window.DEMO && DEMO.on) && (+S.flags.kapitel || 1) >= 2,   // erst ab Kapitel 2 (erster Eindruck bleibt warm)
    emit: famEmit,
  };
}
/* TALENT */ const talNews = e => { try { if (window.NEWS && !e.still) NEWS.add({ k: 'tal_' + e.k, cat: 'meldung', ic: e.pid ? 'herz' : 'urkunde', col: 'gelb', t: { de: e.de, en: e.en } }); emit('event', e); } catch (er) { /* egal */ } };
// TALENT: Förder-Brief lesen → Auswahl (Kette wie ENTSCH/STADTLEBEN: STORY.readPost umwickeln)
function talRead(id) { const it = (S.post || []).find(x => x.id === id); if (!it || !it.tal || !window.TALENT || !window.STORY || !STORY.say) return false; const en = window.LANG === 'en', a = (S.tal && S.tal.antr || []).find(x => x.id === it.tal);
  try { G.post.read(id); } catch (e) { /* egal */ } if (!a) { STORY.say({ who: it.who, lines: it.lines.concat([en ? 'That has been settled already.' : 'Das hat sich schon erledigt.']), mood: 'nett' }); return true; }
  const p = personById(a.pid); STORY.say({ who: it.who, portraitLook: p && window.PEOPLE && PEOPLE.lookNow ? PEOPLE.lookNow(p) : null, lines: it.lines, mood: 'nett', choices: [
    { id: 'ja', label: (en ? 'Support it ({g} G)' : 'Fördern ({g} G)').replace('{g}', fmtG(a.g)), run: () => { if (!TALENT.foerdern(a.id, true)) toast(t('notEnough')); saveSoon(); } },
    { id: 'nein', label: en ? 'Not this time' : 'Diesmal nicht', run: () => { TALENT.foerdern(a.id, false); saveSoon(); } },
    { id: 'later', label: en ? 'Later' : 'Später', run: () => { it.read = 0; } }] }); return true; }
setInterval(() => { try { const St = window.STORY; if (!St || !St.readPost || St._tal) return; const o = St.readPost; St._tal = 1; St.readPost = function (id) { if (talRead(id)) return; return o.apply(this, arguments); }; } catch (e) { /* egal */ } }, 500);
/* TALENT */ function talHostObj() { return {
  S: () => S, day: () => S.day, rng: R, people: () => S.people, byId: personById, isMain: p => !!(p.main || p.key),
  year: d => 1985 + Math.floor((Math.floor(d / MONTH_DAYS) + MON0) / 12), wd: d => d % 7, kapitel: () => +S.flags.kapitel || 1,
  festAm: d => !!(S.fest && S.day === d), emit: talNews,
  antrag: (a, e) => { const p = personById(a.pid); postAdd({ kind: 'antrag', tal: a.id, pid: a.pid, g: a.g, who: p ? p.first + ' ' + (p.last || '') : 'Rosie Crane', title: e ? (window.LANG === 'en' ? e.en : e.de) : '', lines: e ? [window.LANG === 'en' ? e.en : e.de] : [] }); },   // TALENT: Postfach-Brief „Fördern?“ → talRead (Ja/Nein) → TALENT.foerdern
  gold: (g, k) => { S.gold += g; led('s_l_talent', g); }, kasse: () => S.gold,
  geld: (p, g) => { p.geld += g; if (window.WOHL && WOHL.ausgabe) WOHL.ausgabe(p, 0); },
  laune: (p, v) => { p.mood = clamp(p.mood + v, -10, 10); }, mem: (p, k) => P().mem(p, k),
  away: (p, t) => { /* Auswärtsfahrt: Besitzer people.js entscheidet, ob p.st='away' gesetzt wird; ohne Haken bleibt die Person sichtbar */ },
}; }
// 28-FAMILIE: einmalige sanfte Familien-Reparatur für alte/erzeugte Stände (kein Reset: Herzen, Geld, Jobs, Paare bleiben)
// 1) fehlende Eltern-Verbindungen aus dem Haushalt ableiten (gleicher hh/Wohnung, ≥ 16 Jahre älter, gleicher Nachname bevorzugt)
// 2) Minderjährige ohne Erwachsenen in der Wohnung: zu Verwandten (gleicher Nachname) mit Platz, sonst Pflegefamilie mit Platz, sonst zu Rosie (wenn Platz);
//    sonst warten sie (p.fam.pflege) – famKids() läuft täglich weiter, z. B. sobald Zuzügler Platz haben. Alter wird nie geändert. Ein leiser Brief erklärt es.
if (window.I18N) { Object.assign(I18N.de, { s_fam28T: 'Ein Zuhause für die Jüngsten', s_fam28L: '{k} lebt jetzt bei {w}.', s_fam28W: '{k} wartet noch auf eine Pflegefamilie – sobald jemand Platz hat, kümmern wir uns.', s_fam28A: 'Liebe Grüße, Rosie' });
  Object.assign(I18N.en, { s_fam28T: 'A home for the youngest', s_fam28L: '{k} now lives with {w}.', s_fam28W: '{k} is still waiting for a foster family – as soon as someone has room, we will see to it.', s_fam28A: 'Warm regards, Rosie' }); }
function famLinks() { let n = 0; const byU = new Map(); for (const p of S.people) if (p.home && p.fam) { const k = p.home + ':' + (p.unit || 0) + ':' + p.hh; let l = byU.get(k); if (!l) byU.set(k, l = []); l.push(p); }
  for (const l of byU.values()) for (const k of l) { if (k.fam.el.length || k.fam.fix || k.age >= 30) continue;
    const ps = l.filter(o => o !== k && o.fam && !o.fam.fix && o.age >= k.age + 16 && o.age <= k.age + 50 && !k.fam.ki.includes(o.id) && o.fam.pa !== k.id).sort((a, b) => (b.last === k.last) - (a.last === k.last) || (b.fam.gb === k.fam.gb) - (a.fam.gb === k.fam.gb) || a.age - b.age);
    const e = ps[0]; if (!e) continue; const pa = e.fam.pa && ps.find(o => o.id === e.fam.pa); for (const par of pa ? [e, pa] : [e]) { if (!par.fam.ki.includes(k.id)) par.fam.ki.push(k.id); if (!k.fam.el.includes(par.id)) k.fam.el.push(par.id); } n++; }
  return n; }
const famAlone = p => p.age < 18 && !p.main && !p.internat /* 29-MARKT C */ && !(p.home && unitOf(p.home, p.unit || 0).some(o => o.age >= 18));
function famKids(brief) {
  const lost = S.people.filter(famAlone); if (!lost.length) return 0; const groups = new Map(), lines = [];
  for (const k of lost) { const g = k.home ? k.home + ':' + (k.unit || 0) : 'x' + k.id; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(k); }
  for (const g of groups.values()) { const n = g.length, last = new Set(g.map(k => k.last)), rosie = S.people.find(o => o.main && o.first === 'Rosie');
    let best = null, bs = -1e9;
    for (const a of S.people) { if (a.age < 21 || a.age >= 75 || !a.home || g.includes(a)) continue; const b = bOf(a.home); if (!b || b.closed || b.t === 'hof' || b.t === 'studentenheim' || b.t === 'seniorenheim') continue;
      const un = unitOf(b.id, a.unit || 0); if (un.length + n > unitCap(b)) continue; if (un.some(o => o.hh !== a.hh)) continue;   // nie bei Fremden ohne Platz, keine WG
      const rel = last.has(a.last) || g.some(k => k.fam && a.fam && k.fam.gb === a.fam.gb) ? 100 : 0, sc = rel + (a === rosie ? 20 : 0) + (un.some(o => o.age < 18) ? 8 : 0) + (a.age >= 25 && a.age < 60 ? 5 : 0) - Math.abs(a.x - (g[0].x || a.x)) / 400;
      if (sc > bs) { bs = sc; best = a; } }
    if (!best) { for (const k of g) { if (k.fam && !k.fam.pflege) { k.fam.pflege = 1; lines.push(t('s_fam28W', { k: P().name(k) })); } } continue; }
    const hb = bOf(best.home), old = new Set(g.map(k => k.home).filter(Boolean)); if (!best.hh) best.hh = S.nextId++;
    for (const k of g) { k.home = hb.id; k.unit = best.unit || 0; k.hh = best.hh; if (k.fam) { delete k.fam.pflege; if (best.fam && best.age >= k.age + 16 && !k.fam.el.length && best.last === k.last) { best.fam.ki.push(k.id); k.fam.el.push(best.id); } } P().mem(k, 'umzug', { t: hb.t }); k.base = moodBase(k);
      if (k.act && (k.act.type === 'schlaf' || k.act.type === 'zuhause')) { P().leave(k); k.act = { type: 'warten', until: 0 }; k.st = 'out'; } }
    pDirty(); for (const id of old) { const ob = bOf(id); if (ob && DB(ob).units) V() && V().changed('b', ob); } if (DB(hb).units) V() && V().changed('b', hb);
    lines.push(t('s_fam28L', { k: g.map(k => P().name(k)).join(' & '), w: P().name(best) })); }
  if (lines.length && brief !== false) { S.post = S.post || []; S.post.push({ id: S.nextId++, day: S.day, read: 0, kind: 'info', who: 'Rosie Crane', key: 'rosi', title: t('s_fam28T'), lines: lines.concat([t('s_fam28A')]) }); }
  return lines.length; }
function famBoot() {   // beim Laden/Neustart (Ladebildschirm): Host anmelden, alte Stände einmalig übernehmen
  if (!S.flags.leb32) { S.flags.leb32 = 1; for (const p of S.people) if ((p.geld || 0) < 0 && (p.age || 0) < 18) p.geld = 0; }   /* 32-LEBFIX: alte Stände – Kinder/Jugendliche im Minus einmalig auf 0 */
  if (window.WG) try { WG.boot(S); } catch (e) { console.warn('LW3-1', e); }
  if (window.LB) try { if (window.WG && WG.boot2) WG.boot2(S); LB.boot(S); } catch (e) { console.warn('LW3-3', e); }   /* LW3-3: Migration Teil 2 (S.lw3l) – Stufen, Pflicht-Abschlüsse, Lohn-Garantie */   /* LW3-1: Migration Teil 1 (S.lw3) – Herkunft, Vorbild, Kinder-Konten */
  if (!S.flags.wm30) { S.flags.wm30 = 1; for (const p of S.people) p.umzT = (S.day || 0) - 6; }   // 29-MARKT E2: alte Stände 6 Tage Schonzeit (Sperre 12 Tage ab „vor 6 Tagen“)
  if (window.ALTER) try { ALTER.clean(S); } catch (e) { console.warn('ALTER', e); }   // ALTER // MIG: alte Romanzen mit unter 18 / zu großem Abstand still zu Freundschaft
  if (!window.FAM) return; const t0 = performance.now();
  { const hk = new Map(); for (const p of S.people) if (!p.hh && p.home) { const k = p.home + '_' + (p.unit || 0); if (!hk.has(k)) hk.set(k, S.nextId++); p.hh = hk.get(k); } pDirty(); }   // jeder gehört zu einem Haushalt
  FAM.attach(famHostObj()); FAM.migrate(); S.flags.famMig = 1; if (!S.flags.fam28) { S.flags.fam28 = 1; try { famLinks(); famKids(); } catch (e) { console.warn('28-FAMILIE', e); } }   // 28-FAMILIE: einmalig if (window.ALTER) try { ALTER.clean(S); } catch (e) { /* ALTER */ }
  if (window.WOHL && window.WOHL.mitFamilie) window.WOHL.mitFamilie(true);   // Familie aktiv: Zufalls-Erbschaften seltener (WOHL)
  famT = 0; famQ.length = 0; if (performance.now() - t0 > 200) console.warn('FAM migrate', Math.round(performance.now() - t0), 'ms');
}
let famT = 0;
const famStep = () => { if (!window.FAM || (!famQ.length && !FAM.busy())) return; const n = performance.now(); if (n - famT < 10) return; famT = n; if (!FAM.busy()) return famOut(); try { FAM.step(2); } catch (e) { try { FAM.reset(); } catch (e2) { /* egal */ } if (!famStep.w) { famStep.w = 1; console.warn('FAM', e); } } };   // Fehler: Tag verwerfen, Spiel läuft weiter   // höchstens ~2 ms je Bild (step läuft bei Tempo mehrmals je Bild)
function rentUnmutDay() {
  for (const b of S.b) { const d = DB(b); if (!d.cap || !d.miete) continue; const res = resOf(b.id).slice(); if (!res.length || rentUnmut(b) < 0.3) { b.unmutD = 0; continue; }
    b.unmutD = (b.unmutD || 0) + 1; const a = res.find(p => p.role !== 'schueler') || res[0];
    if (b.unmutD === 2) { postAdd({ kind: 'info', who: P().name(a), pid: a.id, title: t('s_po_mieteT', { b: bn(b) }), lines: [t('s_po_miete1', { b: bn(b) }), t('s_po_miete2')] }); P().bubble(a, 'naja', true); }
    if (b.unmutD >= 5) { b.unmutD = 2; const hh = res.filter(p => (p.unit || 0) === (a.unit || 0)); if (hh.some(p => p.main)) continue; if (wmOn() && !wmCap()) continue;   // 29-MARKT: gemeinsamer Tages-Deckel
      const alt = S.b.find(o => o !== b && DB(o).cap && !o.closed && rentUnmut(o) < 0.3 && unitFor(o, hh) >= 0 && !inUnit(o, unitFor(o, hh)).length && canAfford(hh, o));
      if (alt) { const un = unitFor(alt, hh); if (wmOn()) wmCount(); for (const o of hh) { o.home = alt.id; o.unit = un; pDirty(); if (wmOn()) { o.umzT = S.day; P().mem(o, 'umzugW', { t: alt.t, von: b.t, why: 'billiger' }); } else P().mem(o, 'umzug', { t: alt.t }); if (o.act.type === 'schlaf' || o.act.type === 'zuhause') { P().leave(o); o.act = { type: 'warten', until: 0 }; o.st = 'out'; } o.base = moodBase(o); } toast(t('s_mieteUmzug', { n: hh.length > 1 ? t('s_fam', { n: a.last }) : P().name(a), b: bn(alt) })); for (const hb of [b, alt]) V() && V().changed('b', hb); }
      else if (wmOn() && hhK(hh) <= 1) { P().bubble(a, 'naja', true); continue; }   // 29-MARKT: Arme ziehen nicht weg, sie bleiben (Hilfe-Antrag kommt über WOHL)
      else { const n = hh.length > 1 ? t('s_fam', { n: a.last }) : P().name(a); leaveTown(hh, 'miete'); toast(t('s_mieteWeg', { n })); postAdd({ kind: 'info', who: n, title: t('s_po_wegT'), lines: [t('s_po_weg1', { b: bn(b) })] }); V() && V().changed('b', b); }
      stat('mieteAuszug'); } }
}
// Tagesabschluss: Mieten (Grundsteuer), Betriebe (Stadtbetrieb-Ertrag oder Pacht), Unterhalt
// ---------- Geldkreislauf Stufe 1 + Bank + Vorzeige-Firma (r31) ----------
// Bewohner haben eigene Konten (p.geld): Lohn rein, Miete/Essen/Läden raus (people.js). Hier: Gemeindesteuer auf Löhne, Fleiß → Sparquote,
// Wohlstandsklassen, Bank (Sparen, Kredite an Gründer, Stadtkredit, Zinssatz), Firma (Stadtbetrieb wächst zur Marke), Investoren.
const LOHN_TAX = 0.08;
const netRate = () => { const R = S.rateT; if (!R) return 0; return R.rent + R.biz + R.pacht + R.foer + R.sale + (R.firma || 0) + (R.lohn || 0) + (R.zins || 0) - R.up - (R.kredit || 0); };
const wageOf = p => window.WOHL ? window.WOHL.lohnOf(p, Object.assign(wctx(p), { gearbeitet: true })) : p.role === 'erwachsen' && p.job ? 7 + (p.inc || 0) * 3 : 0;   // WOHL: Lohn in echten G (Anzeige)
const wealthOf = p => { if (window.WOHL) return window.WOHL.wealthOf(p); const g = p.geld || 0; return g < 25 ? 'arm' : g < 160 ? 'normal' : g < 420 ? 'wohlhabend' : 'reich'; };
const BANK_R = { niedrig: { loan: 0.05, dep: 0.0015, found: 1.35 }, mittel: { loan: 0.10, dep: 0.003, found: 1 }, hoch: { loan: 0.16, dep: 0.0045, found: 0.7 } };
const bankB = () => { let m = null; for (const b of S.b) if (b.t === 'sparkasse' && !b.closed && (!m || (b.lv || 1) > (m.lv || 1))) m = b; return m; };
const bankLv = () => { const b = bankB(); return b ? b.lv || 1 : S.flags && S.flags.bankAlt ? 1 : 0; };   // alte Spielstände: stilles Bank-Recht = Stufe 1
const bankK = () => { const b = bankB(); return b ? DB(b).bankK || 1 : 1; };
const bankOn = () => !!bankB() || !!(S.flags && S.flags.bankAlt) || !!S.loan;
const bankR = () => BANK_R[S.bankRate || 'mittel'];
// WOHL: Wohlstand neu (js/wohlstand.js) – Tagesrechnung je Bewohner, Ereignisse leise in den Neuigkeiten-Stapel, Hilfe-Anträge im Rathaus-Postfach
let wcD = -1, wcOwn = null, wcSee = false, wcDeal = false;
const wcDay = () => { if (wcD === S.day && wcOwn) return; wcD = S.day; wcOwn = new Set(); for (const b of S.b) { if (b.firma && b.firma.owner) wcOwn.add(b.firma.owner); } for (const p of S.people) if (p.pacht) wcOwn.add(p.id); wcSee = !!(S.flags && S.flags.see) || S.b.some(b => b.t === 'steg' || b.t === 'see'); wcDeal = S.b.some(b => b.t === 'autohaendler' && !b.closed); };
function wctx(p) { wcDay(); const W = window.WOHL, j = bOf(p.job), h = bOf(p.home), hh = h ? unitOf(h.id, p.unit || 0) : []; let k = 0; for (const o of hh) if (W.istKind(o)) k++;
  return { stufe: S.stage || 0, jobCat: j && DB(j).cat, jobT: j && j.t, jobLv: j ? j.lv || 1 : 1, gearbeitet: p._works !== false, miete: rentOf(p) + wmIntern(p), /* 29-MARKT C: Internats-Zimmer der Kinder */ grundsteuer: S.tax.grund, kinder: k, erwachsene: Math.max(1, hh.length - k), bank: bankOn() ? bankR().dep : 0, see: wcSee, unternehmer: wcOwn.has(p.id), sozial: !!p.sozial, ohne: wcDeal ? { auto: 1 } : null, rng: R, S }; }
const fmtG = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, window.LANG === 'en' ? ',' : '.');
const WL_PIC = { erbschaft: 'urkunde', lotto: 'tupfer', boot: 'koffer', befoerderung: 'urkunde', urlaub: 'koffer', auto: 'info' };
function wohlNews(k, ic, txt, bun) { try { if (window.NEWS) NEWS.add({ k, cat: 'meldung', ic, col: 'gelb', t: { de: txt.de, en: txt.en }, bun }); } catch (e) { /* egal */ } }
const tBoth = (k, o) => { const L = window.I18N || {}; const f = l => { let s = (L[l] && L[l][k]) || (window.WOHL.TXT[l] && window.WOHL.TXT[l][k]) || k; for (const q in o || {}) s = s.split('{' + q + '}').join(o[q]); return s; }; return { de: f('de'), en: f('en') }; };
function wohlEv(p, e) {
  if (e.laune) p.mood = clamp(p.mood + e.laune, -10, 10);
  if (e.id === 'auto' && !p.auto) { p.auto = { k: e.autoK || 0, c: (R() * 8) | 0 }; stat('autos'); }
  P().mem(p, 'wl_' + e.id);
  if (['erbschaft', 'lotto', 'boot', 'befoerderung'].includes(e.id)) { const g = fmtG(Math.abs(e.g || 0)), de = window.WOHL.TXT.de, en = window.WOHL.TXT.en;
    wohlNews('wl_ev_' + e.id, WL_PIC[e.id] || 'info', tBoth('wl_ev_' + e.id, { n: p.first, g }), { de: de['wl_bun_' + e.id] || '', en: en['wl_bun_' + e.id] || '' }); if (e.id !== 'befoerderung') P().bubble(p, 'lachen', true); }
}
function hilfeCheck(p, c) { /* 34-KREATIV */ if (KRA()) return;   // WOHL: höchstens 1 offener Antrag je Haushalt, höchstens 2 in der ganzen Stadt, je Person frühestens wieder nach 14 Tagen
  if (p.main || p.role !== 'erwachsen' || (p.hilfeD != null && S.day - p.hilfeD < 14) || S.day < 6) return;
  if (S.flags && S.day - (S.flags.druckDay || -9) < 7) return;   /* LW3-7: Lebens-Brief-Drossel – höchstens 1 Brief je 7 Tage aus Druck- und Hilfe-Briefen zusammen */
  const open = (S.post || []).filter(x => x.hilfe && !x.done); if (open.length >= 2 || open.some(x => x.home === p.home && (x.unit || 0) === (p.unit || 0))) return;
  const h = window.WOHL.hilfe(p, c); if (!h) return; p.hilfeD = S.day; if (S.flags) S.flags.druckDay = S.day;   /* LW3-7 */
  const b = bOf(p.home), nmP = P().name(p);
  postAdd({ kind: 'antrag', hilfe: h.art, betrag: h.betrag, pid: p.id, home: p.home, unit: p.unit || 0, who: nmP, wx: b ? b.x : 0, wy: b ? b.y : 0, title: t('wl_h_titel', { n: nmP }), lines: [t('wl_h_' + h.art, { n: p.first, g: fmtG(h.betrag) }), t('wl_h_l2')] });
  P().bubble(p, 'naja', true); stat('hilfeAntrag'); try { window.SND && SND.play('brief'); } catch (e) { /* egal */ }
  try { if (window.NEWS) NEWS.add({ k: 'wlh' + p.id, cat: 'antrag', ic: 'brief', col: 'orange', t: tBoth('wl_h_news', { n: nmP }) }); } catch (e) { /* egal */ }
}
const SOZ = ['siedlung', 'studentenheim', 'seniorenheim', 'wohnwagen'];
function hilfeChoices(it) {   // WOHL: Postfach-Knöpfe eines Hilfe-Antrags (story.readPost)
  if (!it || !it.hilfe || it.done) return null; const p = personById(it.pid); if (!p) { it.done = 1; it.read = 1; return null; }
  const fin = ok => { it.done = 1; it.read = 1; it.ans = ok ? 'ja' : 'nein'; const mark = () => { it.title = t('wl_h_titel', { n: P().name(p) }) + ' – ' + t('wl_h_erl_' + it.ans); };
    if (!ok) { if (it.hilfe === 'zuschuss') P().bubble(p, 'naja', true);   /* 27B-MENSCHEN: Nein ohne Laune-Abzug (GK 49/51b) */ P().mem(p, 'antragNein'); stat('hilfeNein'); mark(); toast(t('wl_h_no', { n: p.first })); return; }
    if (it.hilfe === 'job') { if (!p.job) { const hm = bOf(p.home); let bj = null, bd = 1e9; for (const b of S.b) { const d = DB(b); if (!d.jobs || b.closed || b.betrieb === 'leer' || jobOf(b.id).length >= d.jobs) continue; const dd = hm ? Math.abs(hm.x - b.x) + Math.abs(hm.y - b.y) : 0; if (dd < bd) { bd = dd; bj = b; } }   // nächste freie Stelle
      if (bj) { p.job = bj.id; pDirty(); bj.staff = jobOf(bj.id).length; P().init(p); P().relief(p, 15); p.why = p.why.filter(w => w.k !== 'arbeitslos' && w.k !== 'jobweg'); P().mem(p, 'job', { t: bj.t }); emit('event', { type: 'hired', p, b: bj }); } else { p.jobPrio = S.day; hire(); } } if (p.job) { toast(t('wl_h_jobOk', { n: p.first, b: bn(bOf(p.job)) })); } else toast(t('wl_h_jobWait', { n: p.first })); }
    else if (it.hilfe === 'sozialwohnung') { const r = sozialUmzug(p); if (!r) { it.done = 0; it.read = 0; toast(t('wl_h_keine')); return; } }
    else if (it.hilfe === 'zuschuss') { const g = it.betrag || 0; if (S.gold < g) { it.done = 0; it.read = 0; toast(t('s_no_geldX', { g: Math.ceil(g - S.gold) })); return; } S.gold -= g; p.geld += g; led('s_l_hilfe', -g); fame(1); }
    p.mood = clamp(p.mood + 2, -10, 10); p.fav = Math.min(100, p.fav + 12); p.glow = 2; P().relief(p, 20); P().mem(p, 'spende'); P().bubble(p, 'herz', true); p.why = p.why.filter(w => w.k !== 'geldnot'); stat('hilfeJa'); mark(); };
  return [{ id: 'ja', label: t('wl_h_ja'), run: () => fin(true) }, { id: 'nein', label: t('wl_h_nein'), run: () => fin(false) }];
}
function sozialUmzug(p) {   // WOHL: Haushalt zieht in eine freie, günstige Einheit (Siedlung, Heime, Wohnwagen) – Miete dort halb
  const h = bOf(p.home), hh = h ? resOf(h.id).filter(o => (o.unit || 0) === (p.unit || 0)) : [p];
  let best = null, bs = -1e9; for (const b of S.b) { const d = DB(b); if (!SOZ.includes(b.t) || !d.cap || b.closed || b === h || !wantsHome(hh, b)) continue; const uf = unitFor(b, hh); if (uf < 0) continue; const iu = inUnit(b, uf); if (iu.length && !iu.every(o => hh.includes(o))) continue; const sc = -rentDay(b, hh.length) + wohnwert(b) * 0.5; if (sc > bs) { bs = sc; best = b; } }
  if (!best) return false;
  const un = Math.max(0, unitFor(best, hh)); for (const o of hh) { o.unit = un; o.home = best.id; o.sozial = 1; o.umzT = S.day; /* 29-MARKT */ P().mem(o, 'umzug', { t: best.t }); o.glow = 2; if (o.act && (o.act.type === 'schlaf' || o.act.type === 'zuhause')) { P().leave(o); o.act = { type: 'warten', until: 0 }; o.st = 'out'; } } pDirty();
  for (const hb of [h, best]) if (hb && DB(hb).units) V() && V().changed('b', hb);
  stat('umzug'); toast(t('s_umzug', { n: hh.length > 1 ? t('s_fam', { n: p.last }) : P().name(p), b: bn(best) })); emit('event', { type: 'moved', people: hh, from: h, to: best }); return true;
}
// 28-AUSZUG: junge Erwachsene (18–29) ziehen einzeln aus dem Eltern-Haushalt ins Studentenheim – höchstens 2 je Tag, Eltern behalten die Wohnung.
// Bedingungen: Heim mit freiem Platz (wantsHome/unitFor), Miete tragbar (wenig Geld: Sozial-Abschlag wie sozialUmzug, Miete halb), Chance höher, je näher das Heim an einer Schule liegt.
function studLive(p) {   // → { h, art: 'eltern' | 'knapp' } oder null. Erkennt den Eltern-Haushalt auch ohne Eltern-Verbindung (erzeugte Familien): Mitglied ≥ 16 Jahre älter
  const h = bOf(p.home); if (!h) return null; const f = p.fam || {}, a = p.age || 0, un = resOf(h.id).filter(o => o !== p && (o.unit || 0) === (p.unit || 0)), hh = un.filter(o => o.hh === p.hh);
  if (hh.some(o => o.id === f.pa || (f.ki || []).includes(o.id))) return null;   // Partner oder eigene Kinder → bleibt
  const eltern = hh.some(o => (f.el || []).includes(o.id) || (o.age || 0) >= a + 16);
  if (!eltern && hh.some(o => (o.age || 0) < 18)) return null;   // Kinder ohne Eltern-Generation im Haushalt: wohl eigene Kinder
  if (eltern) return { h, art: 'eltern' };
  if (hh.some(o => !o.single && p.single === false && Math.abs((o.age || 0) - a) < 16)) return null;   // Paar (erzeugte Paare: single=false) → bleibt zusammen, Heimzimmer ist für 1
  let sit = 'passt'; try { sit = wohnSit(p).id; } catch (e) { /* egal */ }
  return (p.geld || 0) < 30 || sit === 'eng' || sit === 'not' ? { h, art: 'knapp' } : null;   // allein, WG oder Geschwister: nur wenn Geld knapp oder Wohnung eng/Notlösung → günstiges Heim
}
function studNah(b) { let bd = 1e9; for (const s of S.b) if (DB(s).schule && !s.closed) bd = Math.min(bd, Math.abs(s.x - b.x) + Math.abs(s.y - b.y)); return clamp(1 - bd / 24, 0, 1); }
function studMiete(p, b) { const bud = budgetOf([p]) * 0.45, r = rentDay(b, 1) * 0.5; return bud >= r ? 1 : bud >= r * 0.5 ? 2 : 0; }   // 1 normal · 2 mit Sozial-Abschlag · 0 zu teuer
function studAuszugDay() {
  if (S.day < 3) return 0; const heime = S.b.filter(b => b.t === 'studentenheim' && !b.closed); try { wmInternat(heime); } catch (e) { console.warn('29-MARKT', e); } if (!heime.length) return 0;
  let n = 0; for (const p of S.people.slice()) { if (n >= 2) break; const a = p.age || 0;
    if (p.role !== 'erwachsen' || a < 18 || (a >= 30 && !p.stu) /* 32-NAH3: Studierende jeden Alters */ || p.main || p.key || p.pacht || p.pachtHome || p.invest || p.queue) continue;
    const sl = studLive(p), h = sl && sl.h; if (!h || h.t === 'studentenheim' || h.t === 'seniorenheim') continue;
    let best = null, bs = -1, bm = 0, bu = -1; for (const b of heime) { if (!wantsHome([p], b)) continue; const uf = unitFor(b, [p]); if (uf < 0 || inUnit(b, uf).length) continue; const m = studMiete(p, b); if (!m) continue; const sc = (window.BILDUNG ? BILDUNG.studChance(b) : studNah(b)) + R() * 0.01; /* 29-EDU: Lage-Zeilen = echter Faktor */ if (sc > bs) { bs = sc; best = b; bm = m; bu = uf; } }
    if (!best || R() > (window.BILDUNG ? BILDUNG.studChance(best) : 0.08 + 0.22 * bs)) continue;   // 29-EDU
    p.home = best.id; p.unit = bu; p.hh = S.nextId++; if (bm === 2) p.sozial = 1; pDirty(); P().mem(p, 'umzug', { t: best.t }); p.glow = 2; P().relief(p, 10); p.base = moodBase(p);
    if (p.act && (p.act.type === 'schlaf' || p.act.type === 'zuhause')) { P().leave(p); p.act = { type: 'warten', until: 0 }; p.st = 'out'; }
    for (const o of resOf(h.id)) o.base = moodBase(o); for (const hb of [h, best]) if (DB(hb).units) V() && V().changed('b', hb);
    stat('umzug'); stat('studAuszug'); toast(t('s_umzug', { n: P().name(p), b: bn(best) })); emit('event', { type: 'moved', people: [p], from: h, to: best }); n++; }
  return n;
}
// 32-NAH3: Campus-Wohnheim (Hall) nur, wer gerade studiert; Studentenbude ohne Campus = Zimmer für junge Leute (bis 29, wie wantsHome). Wer raus muss: 14 Tage Frist („sucht Wohnung“),
// dann freie Wohnung, bevorzugt nahe der Arbeit; gibt es keine, bleibt er wohnen und sucht jeden Tag als Erster weiter (nie obdachlos). Alte Stände: Frist beginnt beim ersten Tag nach dem Update.
const HEIM_F = 14;
function heimMuss(p, b) { if (!b || b.t !== 'studentenheim' || b.closed || p.gone) return false; if (p.role !== 'erwachsen' || p.stu || p.internat || p.main || p.key || p.queue) return false; return b.hall ? true : (p.age || 0) >= 30; }
function heimFristDay() { let n = 0; const moved = [];
  for (const p of S.people) { const b = p.home && bOf(p.home); if (!heimMuss(p, b)) { if (p.heimF != null) delete p.heimF; continue; }
    if (p.heimF == null) { p.heimF = S.day + HEIM_F; continue; } if (S.day < p.heimF || n >= 3) continue;
    const hh = unitOf(b.id, p.unit || 0).filter(o => o === p || (o.hh === p.hh && heimMuss(o, b))), j = bOf(p.job) || bOf(p.pacht);
    let best = null, bs = 1e9, bu = -1, ba = true;
    for (const c of S.b) { const d = DB(c); if (!d.cap || c.closed || d.cat !== 'living' || c.t === 'studentenheim' || c.t === 'seniorenheim' || c.t === 'hof' || !wantsHome(hh, c)) continue; const u = unitFor(c, hh); if (u < 0) continue;
      const aff = canAfford(hh, c), sc = (j ? gapTo(j, c.x, c.y, d.w || 1, d.h || 1) : 0) + (aff ? 0 : 60) + (inUnit(c, u).length ? 8 : 0); if (sc < bs) { bs = sc; best = c; bu = u; ba = aff; } }
    if (!best) continue;   // keine Wohnung frei → bleibt, morgen wieder zuerst
    for (const o of hh) { o.home = best.id; o.unit = bu; o.umzT = S.day; delete o.heimF; if (!ba) o.sozial = 1; P().mem(o, 'umzug', { t: best.t }); o.base = moodBase(o);
      if (o.act && (o.act.type === 'schlaf' || o.act.type === 'zuhause')) { P().leave(o); o.act = { type: 'warten', until: 0 }; o.st = 'out'; } }
    pDirty(); for (const o of resOf(b.id)) o.base = moodBase(o); for (const hb of [b, best]) if (DB(hb).units) V() && V().changed('b', hb);
    stat('umzug'); emit('event', { type: 'moved', people: hh, from: b, to: best, why: 'heim' }); moved.push(p); n++; }
  if (moved.length) toast(t('s_umzug', { n: P().name(moved[0]), b: bn(bOf(moved[0].home)) }), true); return n; }
if (window.I18N) { Object.assign(I18N.de, { s_heimF: 'sucht eine eigene Wohnung – zieht in {n} Tagen aus dem Wohnheim', s_heimW: 'sucht eine eigene Wohnung – bleibt, bis eine frei wird (ganz vorne auf der Liste)' });
  Object.assign(I18N.en, { s_heimF: 'looking for a flat – leaves the hall in {n} days', s_heimW: 'looking for a flat – stays until one is free (first in line)' }); }
// 29-MARKT C: 16–17 ins Wohnheim, die Eltern zahlen das Zimmer („Internatszimmer“). Das Kind bleibt im Eltern-Haushalt (p.hh), p.internat = zahlender Elternteil.
const wmEltern = p => { const h = bOf(p.home); if (!h) return []; const el = (p.fam && p.fam.el) || []; return unitOf(h.id, p.unit || 0).filter(o => o !== p && o.hh === p.hh && o.age >= 18 && (el.includes(o.id) || o.age >= p.age + 16)); };
function wmIntWhy(p, heime) {   // → { ok, why, b, uf, payer }
  if (p.role !== 'schueler' || p.main || p.key || p.queue) return { ok: false, why: '' }; if (p.age < 16) return { ok: false, why: p.age >= 13 ? 'jung' : '' };
  const el = wmEltern(p); if (!el.length) return { ok: false, why: '' };
  let b = null, uf = -1, bs = -1e9; for (const h of heime) { const nu = unitsOf(h), n18 = S.people.filter(o => o.home === h.id && o.age < 18).length; if (n18 + 1 > Math.floor(nu * 0.25) || nu - n18 < 2) continue;
    let u = -1; for (let k = 0; k < nu; k++) if (!inUnit(h, k).length) { u = k; break; } if (u < 0) continue; const sc = studNah(h); if (sc > bs) { bs = sc; b = h; uf = u; } }
  if (!b) return { ok: false, why: 'zimmer' };
  const payer = el.slice().sort((x, y) => (y.geld || 0) - (x.geld || 0))[0], room = rentDay(b, 1) * 0.5 * (window.WOHL ? 10 : 1), tage = Math.max(1, (18 - p.age)) * MONTH_DAYS * 12;
  const h0 = bOf(p.home), hh0 = unitOf(h0.id, p.unit || 0).filter(o => o.hh === p.hh), inc = wmInc(hh0);
  if (hhK(el) < 2 || (payer.geld || 0) < room * tage * 1.2 + 500 || !(inc > 0) || mietQ(hh0, h0, inc) + (room + wmIntern(payer) * 10) / inc > 0.35) return { ok: false, why: 'geld', b };
  let anl = false; try { anl = ['eng', 'not'].includes(wohnSit(payer).id); } catch (e) { /* egal */ }
  const tr = p.traits || []; if (tr.includes('abenteuerlustig') || tr.includes('rebell') || studNah(b) > studNah(h0) + 0.1) anl = true;
  if (!anl) return { ok: false, why: 'wohl', b };
  return { ok: true, why: 'ok', b, uf, payer, room };
}
function wmInternat(heime) {
  if (!wmOn()) return; const wech = S.day % (MONTH_DAYS * 3) === 0;   // Jahreszeit-Wechsel
  for (const k of S.people) { if (!k.internat) continue; const el = personById(k.internat), b = bOf(k.home);
    if (!b || b.t !== 'studentenheim') { delete k.internat; continue; }
    if (k.age >= 18 || !el) { delete k.internat; k.hh = S.nextId++; k.umzT = S.day; P().mem(k, 'intEigen'); k.base = moodBase(k); continue; }   // ab 18: eigener Haushalt, zahlt selbst (Sozial-Abschlag über studMiete wie 28-AUSZUG)
    if (wech && (hhK([el]) < 1 || (el.geld || 0) < 0)) { const eh = bOf(el.home); if (eh && unitOf(eh.id, el.unit || 0).length < unitCap(eh)) { k.home = eh.id; k.unit = el.unit || 0; delete k.internat; pDirty(); P().mem(k, 'umzugW', { t: eh.t, von: b.t, why: 'heim' }); k.base = moodBase(k); for (const hb of [b, eh]) if (DB(hb).units) V() && V().changed('b', hb); } else k.sozial = 1; } }
  if (!heime.length || (S.flags.intD != null && S.day - S.flags.intD < 4)) return;
  for (const p of S.people) { if (p.internat || p.role !== 'schueler' || p.age < 16 || p.age >= 18) continue; const r = wmIntWhy(p, heime); if (!r.ok || R() > 0.04) continue;
    const h = bOf(p.home); p.internat = r.payer.id; p.home = r.b.id; p.unit = r.uf; p.umzT = S.day; pDirty(); P().mem(p, 'umzugW', { t: r.b.t, von: h.t, why: 'internat' }); P().mem(r.payer, 'intZahlt', { w: p.id }); p.glow = 2; P().relief(p, 10); p.base = moodBase(p);
    if (p.act && (p.act.type === 'schlaf' || p.act.type === 'zuhause')) { P().leave(p); p.act = { type: 'warten', until: 0 }; p.st = 'out'; }
    for (const o of resOf(h.id)) o.base = moodBase(o); for (const hb of [h, r.b]) if (DB(hb).units) V() && V().changed('b', hb);
    S.flags.intD = S.day; stat('internat'); if (!S.flags.int1) { S.flags.int1 = 1; try { const L = window.I18N || {}, f = l => ((L[l] && L[l].s_wm_int1) || '').split('{n}').join(p.first); if (window.NEWS) NEWS.add({ k: 'wm_int1', cat: 'meldung', ic: 'haus', col: 'gelb', t: { de: f('de'), en: f('en') } }); } catch (e) { /* egal */ } }
    toast(t('s_umzug', { n: P().name(p), b: bn(r.b) })); emit('event', { type: 'moved', people: [p], from: h, to: r.b, why: 'internat' }); break; }
}
// 29-MARKT C: Sonntags besucht das Internatskind die Eltern (ein Besuch am Nachmittag)
setInterval(() => { try { if (!S || !S.people || S.day % 7 !== 6) return; const hr = S.time * 24; if (hr < 11 || hr > 16) return;
  for (const k of S.people) { if (!k.internat || k._bs === S.day || !k.act || ['weg', 'schlaf', 'schule'].includes(k.act.type) || k.st === 'walk') continue; const el = personById(k.internat), eh = el && bOf(el.home); if (!eh) continue; k._bs = S.day; P().go(k, eh, { type: 'freizeit', sub: null, dur: 18 }); } } catch (e) { /* egal */ } }, 1500);
function wmWhyLine(p) {   // 29-MARKT D: Warum?-Zeile (Personen-Karte → Wohnen)
  try { if (p.gast) { const w = personById(p.gast.w), h = bOf(p.home); return ' · ' + (w ? t('s_ab_w', { n: w.first, b: h ? bn(h) : '' }) : t('s_ab_w0', { b: h ? bn(h) : '' })); }   /* 32-ABRISS */ if (p.heimF != null) { const r = p.heimF - S.day; return ' · ' + t(r > 0 ? 's_heimF' : 's_heimW', { n: r }); }   /* 32-NAH3 */ if (!wmOn()) return ''; const L = s => ' · ' + s;
    if (p.internat) { const el = personById(p.internat), b = bOf(p.home); return el && b ? L(t('s_wm_w_int', { b: bn(b), n: el.first, g: fmtG(rentDay(b, 1) * 0.5 * 10) })) : ''; }
    const ks = S.people.filter(o => o.internat === p.id); if (ks.length) return L(t('s_wm_w_zahlt', { k: ks.map(o => o.first).join(' & '), b: bn(bOf(ks[0].home)) }));
    const h = bOf(p.home), hh = h ? unitOf(h.id, p.unit || 0).filter(o => o.hh === p.hh) : [p], w = wmWant.get(hh[0] && hh[0].id) || wmWant.get(p.id);
    if (w && S.day - w.d <= 2) return L(t('s_wm_w_' + w.k));
    if (p.role === 'schueler') { const heime = S.b.filter(b => b.t === 'studentenheim' && !b.closed); if (!heime.length) return ''; const r = wmIntWhy(p, heime); return r.why && r.why !== 'ok' ? L(t('s_wm_w_' + r.why)) : ''; }
    if (h && WM_EINF.includes(h.t) && einfach(p) && hhK(hh) >= 2) return L(t('s_wm_w_einfach'));
  } catch (e) { /* egal */ } return ''; }
if (window.I18N) { Object.assign(I18N.en, { s_m_umzugW_billiger: 'moved into the {b} – the rent at the {a} had grown too steep', s_m_umzugW_besser: 'moved from the {a} into the {b} – things are going well', s_m_umzugW_einfach: 'moved into the {b} – likes to live simply', s_m_umzugW_lage: 'moved into the {b} – a nicer spot', s_m_umzugW_internat: 'took a room at the {b} for the school weeks', s_m_umzugW_heim: 'moved back home to the family', s_m_intEigen: 'turned 18 – pays for the room alone now', s_m_intZahlt: 'pays for {n}’s room at the dorm',
    s_wm_w_billiger: 'Would like cheaper rent – nothing affordable is free', s_wm_w_besser: 'Could afford more – nothing suitable is free', s_wm_w_einfach: 'Likes to live simply', s_wm_w_int: 'Lives at the {b} on school days – {n} pays for the room ({g} G a day)', s_wm_w_zahlt: 'Pays for {k}’s room at the {b}', s_wm_w_geld: 'Would like a dorm room – the parents can’t afford it', s_wm_w_zimmer: 'Would like a dorm room – no room free for pupils', s_wm_w_wohl: 'Feels at home with the family', s_wm_w_jung: 'Dorm rooms only from 16',
    s_wm_news: 'From the {a} to the {b}: {n} is doing well', s_wm_int1: 'First pupil at the dorm: {n} moves in for the school weeks' });
  Object.assign(I18N.de, { s_m_umzugW_billiger: 'umgezogen: {b} – die Miete ({a}) war zu hoch geworden', s_m_umzugW_besser: 'umgezogen: {a} → {b} – es läuft gut', s_m_umzugW_einfach: 'umgezogen: {b} – lebt gern einfach', s_m_umzugW_lage: 'umgezogen: {b} – schöner gelegen', s_m_umzugW_internat: 'wohnt unter der Woche im Wohnheim ({b})', s_m_umzugW_heim: 'wieder bei den Eltern eingezogen', s_m_intEigen: 'ist 18 – zahlt das Zimmer jetzt selbst', s_m_intZahlt: 'zahlt {n} das Zimmer im Wohnheim',
    s_wm_w_billiger: 'Würde gern billiger wohnen – nichts Günstiges frei', s_wm_w_besser: 'Könnte sich mehr leisten – nichts Passendes frei', s_wm_w_einfach: 'Lebt gern einfach', s_wm_w_int: 'Wohnt unter der Woche im Wohnheim ({b}) – {n} zahlt das Zimmer ({g} G/Tag)', s_wm_w_zahlt: 'Zahlt {k} das Zimmer im Wohnheim ({b})', s_wm_w_geld: 'Möchte ins Wohnheim – die Eltern können es sich nicht leisten', s_wm_w_zimmer: 'Möchte ins Wohnheim – kein Zimmer für Schüler frei', s_wm_w_wohl: 'Fühlt sich zu Hause wohl', s_wm_w_jung: 'Wohnheim erst ab 16',
    s_wm_news: '{n}: früher {a}, jetzt {b} – es läuft gut', s_wm_int1: 'Erstes Schulkind im Wohnheim: {n} zieht für die Schulwochen ein' }); }
function hilfeDay() {   // WOHL: Fristen wie Bau-Anträge (6 Tage); ohne Antwort bleibt alles beim Alten
  for (const it of S.post || []) if (it.hilfe && !it.done && (S.day - it.day > 6 || !personById(it.pid))) { it.done = 1; it.read = 1; it.ans = 'still'; const p = personById(it.pid); if (p) it.title = t('wl_h_titel', { n: P().name(p) }) + ' – ' + t('wl_h_erl_still'); }
}
/* 32-LEBFIX: Kosten eines Kindes (Einkäufe im Laden) zahlt der Erwachsene im Haushalt mit dem meisten Geld (Wohnheim: wer das Zimmer zahlt) */
function kindKosten(k) { if (window.WG && !window.WG_AUS) { const h0 = bOf(k.home); return WG.kindKosten(k, h0 ? unitOf(h0.id, k.unit || 0) : null); }   /* LW3-1: Boden = eingefrorenes Taschengeld (werdegang.js) */ const g = -(k.geld || 0); k.geld = 0; if (!(g > 0)) return; let z = k.internat ? personById(k.internat) : null;
  if (!z) { const h = bOf(k.home); if (h) for (const o of unitOf(h.id, k.unit || 0)) if (o !== k && (o.age || 0) >= 18 && o.hh === k.hh && (!z || (o.geld || 0) > (z.geld || 0))) z = o; }
  if (!z) { const el = (k.fam && k.fam.el) || []; for (const id of el) { const o = personById(id); if (o && (!z || (o.geld || 0) > (z.geld || 0))) z = o; } }
  if (z) { z.geld = (z.geld || 0) - g; if (window.WOHL) window.WOHL.ausgabe(z, 0); } }
/* 32-LEBFIX: Starthilfe mit 18 – Kind startet bei ≥ 0, die Eltern geben etwas mit, wenn sie Erspartes haben */
function starthilfe(p) { if (window.WG && !window.WG_AUS) { const h0 = bOf(p.home); return WG.starthilfe(p, h0 ? unitOf(h0.id, p.unit || 0) : null); }   /* LW3-1: Starthilfe nach Herkunft (werdegang.js) */ if (window.WOHL && (p.geld || 0) < 0) p.geld = 0; const h = bOf(p.home); if (!h) return; let z = null, sum = 0;
  for (const o of unitOf(h.id, p.unit || 0)) { if (o === p || (o.age || 0) < 18 || o.hh !== p.hh || !(o.age >= p.age + 16 || ((p.fam && p.fam.el) || []).includes(o.id))) continue; sum += Math.max(0, o.geld || 0); if (!z || (o.geld || 0) > (z.geld || 0)) z = o; }
  if (!z) return; const g = Math.min(window.WOHL ? 800 : 20, Math.floor(Math.max(0, sum - (window.WOHL ? 2000 : 60)) * 0.1 / 10) * 10); if (!(g > 0) || (z.geld || 0) < g) return;
  z.geld -= g; p.geld = (p.geld || 0) + g; p.leb32h = g; }
function personDay(p) {   // nach people.newDay: Steuer auf den Lohn, Fleiß spart dazu, Faule geben mehr aus
  if (p.wgFort && window.WG) return;   /* LW3-2: auswärts zum Studieren – Konto ruht */
  { const ca = chefAnteil(p); if (ca) p.geld += ca; }   // 54
  if (window.WOHL) { const c = wctx(p), o = window.WOHL.tag(p, c); for (const e of o.ev) wohlEv(p, e);   // WOHL: Lohn, Steuer, Fixkosten, Konsum, Sparen, Zinsen, Ereignisse
    if ((p.geld || 0) < (window.WG ? WG.kBoden(p) : 0) /* LW3-1 */ && (window.WOHL.istKind(p) || (p.age || 0) < 18)) kindKosten(p);   /* 32-LEBFIX: Kinder haben kein eigenes Minus – der Haushalt trägt die Kosten */
    if (o.aufstieg && !p.main) { P().mem(p, 'wl_auf_' + o.aufstieg); wohlNews('wl_auf_' + o.aufstieg, 'urkunde', tBoth('wl_auf_' + o.aufstieg, { n: p.first }), tBoth('wl_bun_auf')); }
    if ((p.id + S.day) % 7 === 0) hilfeCheck(p, c);
    if (p.sozial) { if (hhK(p.hh ? hhOf(p.hh) : [p]) >= 2) { if ((p.sozT = (p.sozT || 0) + 1) >= 12) { delete p.sozial; delete p.sozT; } } else if (p.sozT) delete p.sozT; }   // 29-MARKT B7: Sozial-Miete endet nach 12 Tagen Mittelstand
    p.wealth = o.klasse; return; }
  const w = wageOf(p); if (w) { p.geld -= w * LOHN_TAX; p.geld += ((p.stats && p.stats.fleiss || 5) - 5) * 0.45; }
  if (bankOn() && p.geld > 0) p.geld += p.geld * bankR().dep * 0.5;   // Sparzinsen (klein)
  p.wealth = wealthOf(p); }
const bankLimitOf = d => Math.round(Math.max(1000, S.ansehen * 18 + S.people.length * 40) * (d.bankK || 1) / 100) * 100;
const loanLimit = () => Math.round(Math.max(1000, S.ansehen * 18 + S.people.length * 40) * bankK() / 100) * 100;
function takeLoan(g) { if (!bankOn()) return false; g = Math.round(+g || 0); const L = S.loan || { debt: 0 }; if (g <= 0 || L.debt + g * (1 + bankR().loan) > loanLimit() * 1.2) { toast(t('s_bk_limit')); return false; }
  L.debt = (L.debt || 0) + g * (1 + bankR().loan); L.taken = (L.taken || 0) + g; S.loan = L; S.gold += g; led('s_l_kredit', g); sfx('geld'); stat('kredit'); emit('event', { type: 'loan', g }); return true; }
function repayLoan(g) { const L = S.loan; if (!L || !(L.debt > 0)) return 0; g = Math.min(Math.round(+g || 0), Math.ceil(L.debt), Math.floor(S.gold)); if (!(g > 0)) return 0;   // TILG: Sondertilgung
  S.gold -= g; L.debt -= g; if (L.debt < 0.5) S.loan = null; led('s_l_tilg', -g); sfx(S.loan ? 'coin' : 'star'); stat('tilg'); emit('event', { type: 'repay', g }); return g; }
function setBankRate(r) { if (BANK_R[r]) S.bankRate = r; return S.bankRate; }
// Firma: ein Stadtbetrieb (Bäckerei, Molkerei, Hof) wächst über 3 Stufen zur Marke mit eigenem Namen
const FIRMA = { baeckerei: { sup: ['muehle', 'hof'], kind: 'bake' }, molkerei: { sup: ['hof'], kind: 'milk' }, hof: { sup: ['landmaschinen'], kind: 'farm' } };
const FIRMA_LV = [{ cost: 2500, inc: 120 }, { cost: 6000, inc: 300 }, { cost: 12000, inc: 620 }];   // Firmengewinn pro Tag (vor Umständen)
// r32s: alle Geschäfte können (voll ausgebaut) zur Firma werden; Kosten und Gewinn nach Größe des Betriebs (Gewinn im Vergleich zur Bäckerei) – gleiche Amortisation, kein Geld-Trick
const FKIND = { kiosk: 'kiosk', gemischt: 'store', supermarkt: 'store', grossmarkt: 'store', metzgerei: 'butch', baumarkt: 'diy', moebelhaus: 'furn', videothek: 'video', imbiss: 'snack', cafe: 'cafe', wirtshaus: 'inn', eisdiele: 'ice', kino: 'cine', disco: 'disco', bowling: 'bowl', rollschuh: 'rink', spielhalle: 'arcade', minigolf: 'golf', tankstelle: 'gas', waschsalon: 'laundry', autohaendler: 'cars', werkstatt: 'garage', taxi: 'taxi', spedition: 'cargo', muehle: 'mill', huehner: 'farm', landmaschinen: 'tractor', schreinerei: 'wood', steinbruch: 'stone', baufirma: 'build', saegewerk: 'saw',
  /* 55: auch alle übrigen Betriebe und die großen Häuser können Firma werden */ farmstand: 'stand', orchard: 'orch', salon: 'hair', dairyfarm: 'cow', florist: 'flor', pharmacy: 'pharm', pizzeria: 'pizza', records: 'rec', carwash: 'wash', vet: 'vet', diner: 'diner', comics: 'comic', computers: 'comp', photo: 'photo', handwerk: 'plumb', getraenkemarkt: 'drink', brauerei: 'brew', gaertnerei: 'gard', imkerei: 'bee', fischteich: 'fish', strickerei: 'knit', roesterei: 'roast', druckerei: 'print', landhandel: 'feed', suesswaren: 'candy', modeladen: 'mode', spielladen: 'toys', kornspeicher: 'grain', kaufhaus: 'dept', theater: 'stage', spielfabrik: 'toyf', viehmarkt: 'stock', tvsender: 'tv', jahrmarkt: 'fair', abfuellwerk: 'soda', wildpark: 'wild', wasserkraft: 'hydro' };
for (const k in FKIND) { const d = BDEF[k]; if (!d || FIRMA[k] || !d.gewinn) continue; FIRMA[k] = { sup: [...new Set(Object.values(KETTE).filter(g => g.an.includes(k)).map(g => g.von))], kind: FKIND[k], k: d.gewinn >= 400 ? clamp(d.gewinn / 260, 2, 5) /* 55: große Häuser */ : clamp(d.gewinn / 55, 0.4, 2), kAlt: clamp(d.gewinn / 55, 0.4, 4) }; }   // FIRMA26: keine Firma bringt mehr als das 2-Fache der Bäckerei-Firma (kAlt nur für die Migration)
const FIRMA_CITY = 0.25;   // Bewohner-Firma: Gewerbesteuer + kleiner Anteil für die Stadt
// ---------- FIRMA26: ein Ablauf für alle Betriebe (Stadtbetrieb → verpachtet → Firma), echte Folgen, Firma kann scheitern ----------
// Wer führt, baut aus, gründet, vergrößert und trägt das Risiko. Firma ändert nie den Besitz. Geld: Ertrag × (Auslastung × 0,9 − 30 % Fixkosten) – voll ausgelastet 60 % des alten Bonus, unter ~33 % Auslastung Minus. Jede Firmen-Stufe braucht genug Einwohner (40 / 120 / 240), sonst ist sie zu groß für den Ort.
const FIRMA_FIX = 0.3, FIRMA_VAR = 0.9, FIRMA_NEED = [40, 120, 240], FT = { eng: 3, minus: 5, not: 12, ende: 20, frist: 3, schon: 10, ruhe: 2, reife: 10, wb: 10 };
const firmaAb2 = () => KRA() /* 50 */ || !(window.DEMO && DEMO.on) && ((+S.flags.kapitel || 1) >= 2 || !!S.flags.free || !window.STORY);   // Firma gründen erst ab Kapitel 2 (alte Firmen bleiben)
const firmaMax = () => clamp(Math.ceil(S.people.length / 40), 1, KRA() ? 30 : 12);
// 29-FIRMA: Firmen-Stufe an Gebäude-Stufe gekoppelt (Firma 1 ab Gebäude 2, Firma 2 ab 3, Firma 3 ab 4) – Details/Deckel in firmen.js
const fiNeed = (b, lvNew) => BDEF[b.t].lvs ? Math.min(lvNew + 1, BDEF[b.t].lvs.length + 1) : 1, fiLvOk = (b, lvNew) => (b.lv || 1) >= fiNeed(b, lvNew);
const firmaL = (b, lv) => { const L = FIRMA_LV[lv], F = FIRMA[b.t]; if (!L || !F) return null; const k = F.k || 1; return { cost: Math.round(L.cost * k / 50) * 50, inc: L.inc * k }; };
const firmaOwner = b => { const F = b.firma; if (!F) return null; return (F.owner && personById(F.owner)) || (b.betrieb === 'pacht' ? personById(b.paechter) : null); };   // Firma auf Pacht-Laden gehört dem, der führt
const firmaInc = b => { const F = b.firma, L = F && (firmaL(b, F.lv - 1) || FIRMA_LV[F.lv - 1]); return L ? L.inc : 0; };
const firmaVor = (b, lv) => { const L = firmaL(b, lv - 1); const v = L ? L.inc * (firmaLage(b, lv).a * FIRMA_VAR - FIRMA_FIX) * ECO : 0; return v > 0 ? v * zf(b) /* 71-ERTRAG */ : v; };   /* 49-FIRMA: ehrliche Vorschau G/Tag */
const firmaFix = b => firmaInc(b) * FIRMA_FIX * ECO;   // Fixkosten in G je Tag
const firmaEin = b => { let c = 0; for (let i = 0; i < (b.firma ? b.firma.lv : 0); i++) c += (firmaL(b, i) || { cost: 0 }).cost; return c; };
const ydayOk = days => { const wd = (S.day + 6) % 7; return !days || days === 'all' ? true : days === 'mofr' ? wd < 5 : days === 'mosa' ? wd < 6 : days === 'frso' ? wd >= 4 : days === 'frsoS' ? wd >= 4 || season() === 1 : true; };   /* 32-GROSS: Jahrmarkt Fr–So (Stufe 2: im Sommer täglich) */
// Voraussetzungen – eine Regel für alle (Knopf des Spielers und Antrag eines Pächters): volle Ausbaustufe, Stellen ≥ 75 %, 10 Tage in Betrieb, Deckel
function firmaKann(b) { const d = DB(b), no = t => ({ ok: false, t });
  if (!FIRMA[b.t] || b.firma || b.closed || b.betrieb === 'leer') return no('');
  if (!firmaAb2()) return no(ftx('Firma ab Kapitel 2', 'Company from chapter 2'));
  if (b.t === 'grossmarkt' && (+S.flags.kapitel || 1) < 3 && !S.flags.free) return no(ftx('Großmarkt: Firma erst ab Kapitel 3', 'Wholesale market: company from chapter 3'));
  if (!fiLvOk(b, 1)) return no(ftx('Firma ab Gebäude-Stufe {m}', 'company from building level {m}', { m: fiNeed(b, 1) }));   // 29-FIRMA
  { const X = window.FIRMEN && FIRMEN.kann ? FIRMEN.kann(b) : null; if (X && !X.ok) return no(X.t); }   // 29-FIRMA: Platz in einer Firma (3 Stadt-Firmen, Mitglieder-Deckel)
  if (d.jobs && staffOf(b).length < d.jobs * (KRA() && KREATIV.selbst ? 0.5 : 0.75)) return no(ftx('erst Stellen besetzen ({n}/{m})', 'fill the jobs first ({n}/{m})', { n: staffOf(b).length, m: d.jobs }));
  const alt = S.day - (b.built != null ? b.built : -99); if (alt < FT.reife) return no(ftx('noch {n} Tage in Betrieb', '{n} more days in business', { n: FT.reife - alt }));
  if (b.firmaAus != null && S.day - b.firmaAus < 20) return no(ftx('zweiter Anlauf in {n} Tagen', 'second try in {n} days', { n: 20 - (S.day - b.firmaAus) }));
  const eigF = b.betrieb === 'pacht' && S.b.some(x => x.firma && (firmaOwner(x) || {}).id === b.paechter), n = new Set(S.b.filter(x => x.firma).map(x => x.firma.fid || 'b' + x.id)).size; if (!eigF /* 55: weiterer Betrieb derselben Firma */ && n >= firmaMax()) return no(ftx('für eine weitere Firma braucht Fogwick {n} Einwohner', 'Fogwick needs {n} residents for another company', { n: n * 40 + 1 }));
  return { ok: true, t: '' }; }
// Lage: jede Ursache einzeln (Faktor f) – daraus Auslastung a (0–1). Laden-Planung (Preisstufen) hängt sich über b.preisF ein.
function firmaLage(b, lvX) { const F = b.firma || {}, lv = lvX || F.lv || 1, d = DB(b), X = FIRMA[b.t] || { sup: [] }, r = [], add = (k, f, x) => { if (f < 0.996 || f > 1.004) r.push(Object.assign({ k, f }, x)); };
  if (b.closed || b.ohneWeg || b.betrieb === 'leer') return { a: 0, r: [{ k: 'zu', f: 0 }], ruht: 1 };
  if (d.jobs) { const n = staffOf(b).length, q = clamp(n / d.jobs, 0, 1); add('personal', q >= 1 ? 1 : 0.15 + 0.75 * q, { n, m: d.jobs }); }   // dieselbe Zahl wie „Stellen n/m“ in der Karte
  if (X.sup.length) { const ks = b.kette ? Object.keys(b.kette).filter(g => ketteOffen(g)) : []; let f = 1, fehlt = null;
    if (ks.length) { const ok = ks.filter(g => b.kette[g] === 1).length; f = ok === ks.length ? 1 : ok ? 0.88 : 0.75; if (f < 1) fehlt = KETTE[ks.find(g => b.kette[g] !== 1)].von; }
    else if (!b.kette && !S.b.some(x => X.sup.includes(x.t) && !x.closed && x.betrieb !== 'leer')) { f = 0.75; fehlt = X.sup[0]; }
    add('zuliefer', f, { b: fehlt }); }
  if (d.exp) { if (F.ku != null) add('kunden', clamp(0.45 + 0.55 * F.ku / 0.6, 0.45, 1), { p: Math.round(F.ku * 100) }); }   // gleitender Tageswert Kunden/Plätze (nie „heute“, das ist morgens 0)
  else if (b.absatz != null) add('absatz', clamp(0.45 + 0.55 * (b.absatz - 0.35) / 0.5, 0.45, 1));
  if (b.preisF != null) add('preis', clamp(b.preisF, 0.3, 1));
  { const need = FIRMA_NEED[lv - 1] || 40, k = !lvX && F.sf && S.day < F.sf ? clamp((F.sf - S.day) / FT.schon, 0, 1) : 0, f = clamp(S.people.length / need, 0.3, 1); add('markt', f + (1 - f) * k, { l: lv, n: need }); }   // Ort zu klein für diese Firmen-Stufe (Schonfrist gleitet)
  if (firmaOwner(b) && taxW() > 1) add('steuer', clamp(1 - (taxW() - 1) * 0.6, 0.7, 1));
  { const k = S.b.find(x => x !== b && x.t === b.t && x.firma && !(F.fid && x.firma.fid === F.fid) /* 55 */ && !x.closed && x.betrieb !== 'leer'); if (k) add('konkurrenz', 0.85, { n: k.firma.name }); }
  const fl = F.flaute && typeof F.flaute === 'object' && S.day >= F.flaute.ab && S.day < F.flaute.bis; if (fl) add('flaute', 0.75, { o: F.flaute.ort });
  if (F.werbung > S.day && r.some(x => x.k === 'kunden' || x.k === 'absatz' || x.k === 'konkurrenz' || x.k === 'flaute')) add('werbung', 1.2);
  let a = 1; for (const x of r) a *= x.f; return { a: clamp(a, 0, 1), r, flaute: !!fl }; }
const firmaMult = b => b.firma ? firmaLage(b).a : 0;   // (alt) bleibt für andere Dateien
// 55: eigene Herstellung – jede Ware, die ein Betrieb derselben Bewohner-Firma liefert: Abnehmer +10 %, Lieferant +5 % Firmen-Ertrag (zusammen höchstens +30 %)
let eigK = '', eigM = new Map();
function eigenWare(b) { const k = S.day + ':' + S.b.length; if (k !== eigK) { eigK = k; eigM = new Map(); const a = (S.verk && S.verk.a) || {}, by = new Map(S.b.map(x => [x.id, x])); for (const key in a) { const i = key.indexOf(':'), c = by.get(+key.slice(0, i)), g = key.slice(i + 1), p = by.get(a[key]); if (!c || !p || c === p || !c.kette || c.kette[g] !== 1) continue;
      const oc = c.betrieb === 'pacht' ? c.paechter : 0, op = p.betrieb === 'pacht' ? p.paechter : 0; if (!oc || oc !== op) continue; eigM.set(c.id, (eigM.get(c.id) || 0) + 0.10); eigM.set(p.id, (eigM.get(p.id) || 0) + 0.05); } }
  return Math.min(0.3, eigM.get(b.id) || 0); }
function firmaErg(b) { const F = b.firma, g = firmaLage(b), o = firmaOwner(b), eig = o ? eigenWare(b) : 0, inc = firmaInc(b) * (1 + eig); if (eig) g.r = g.r.concat([{ k: 'eigen', f: 1 + eig }]); const k = F.sf && S.day < F.sf ? clamp((F.sf - S.day) / FT.schon, 0, 1) : 0;   // Schonfrist: Fixkosten gleiten in 10 Tagen herein
  let erg = g.ruht ? 0 : inc * (g.a * (FIRMA_VAR + (1 - FIRMA_VAR) * k) - FIRMA_FIX * (1 - k)); { const z = zf(b); if (z > 1 && erg > 0) { erg *= z; g.r = g.r.concat([{ k: 'zug', f: z }]); } }   /* 71-ERTRAG: nur auf den Gewinn, nie auf ein Minus */
  return { a: g.a, r: g.r, flaute: g.flaute, ruht: !!g.ruht, inc, erg, o, stadt: o ? (erg > 0 ? erg * FIRMA_CITY : 0) : erg }; }
// läuft in bookDay (f = Tagesanteil): Stadt-Firma = Gewinn UND Verlust in die Stadtkasse. Firma von …: 25 % Gewerbesteuer, 35 % Rücklage (bis 30 Tage Fixkosten), Rest an den Besitzer; Minus zahlt die Rücklage, dann der Besitzer.
function firmaBook(b, f) { const F = b.firma, E = firmaErg(b), v = E.erg * ECO * f; if (E.ruht) return 0;
  F.gh = (F.gh || 0) + v; F.sh = (F.sh || 0) + E.stadt * ECO * f; if (v > 0) b.earned += v;
  if (E.o) { if (v > 0) { const rl = Math.min(v * 0.35, Math.max(0, firmaFix(b) * 30 - (F.rl || 0))); F.rl = (F.rl || 0) + rl; E.o.geld += v * (1 - FIRMA_CITY) - rl; }
    else { const rest = (F.rl || 0) + v; F.rl = Math.max(0, rest); if (rest < 0) E.o.geld = Math.max(0, E.o.geld + rest); } }
  return E.stadt; }
const FG_T = { zu: ['Geschlossen', 'Closed'], personal: ['Stellen unbesetzt', 'Jobs unfilled'], zuliefer: ['Ware kommt von auswärts', 'Goods come from out of town'], kunden: ['Zu wenige Kunden (Schnitt {p}\u00a0% der Plätze)', 'Too few customers (avg. {p}\u00a0% of seats)'], absatz: ['Zu wenige Abnehmer im Ort', 'Too few buyers in town'],
  preis: ['Preise zu hoch', 'Prices too high'], markt: ['Ort zu klein für Firma {l}/3', 'Town too small for company {l}/3'], steuer: ['Gewerbesteuer hoch', 'High business tax'], konkurrenz: ['Konkurrenz: {n}', 'Competition: {n}'], flaute: ['Flaute in {o}', 'Slump in {o}'], werbung: ['Werbung', 'Advertising'], eigen: ['Eigene Ware', 'Own goods'], zug: ['Zugpferd', 'Crowd-puller'] /* 71-ERTRAG */ };
const FG_W = { zu: ['erst wieder öffnen.', 'reopen first.'], personal: ['Stellen besetzen ({n}/{m}) – Wohnraum in der Nähe hilft.', 'fill the jobs ({n}/{m}) – homes nearby help.'], zuliefer: ['{b} im Ort bauen – Ware kommt teuer von auswärts.', 'build {b} in town – goods are costly from outside.'],
  kunden: ['mehr Kundschaft – Wohnhäuser in der Nähe oder Werbung.', 'more customers – homes nearby or advertising.'], absatz: ['Abnehmer im Ort ansiedeln.', 'bring buyers to town.'], markt: ['Fogwick muss wachsen – Firma {l}/3 ist ab {n} Einwohnern voll ausgelastet.', 'Fogwick has to grow – company {l}/3 is fully busy from {n} residents.'], preis: ['Preise senken.', 'lower the prices.'], steuer: ['Gewerbesteuer senken.', 'lower the business tax.'],
  konkurrenz: ['Konkurrenz im Ort – Werbung hilft.', 'competition in town – advertising helps.'], flaute: ['Flaute in {o} abwarten – Werbung hilft.', 'wait out the slump in {o} – advertising helps.'] };
const fgT = (T, x) => ftx(T[x.k][0], T[x.k][1], { n: x.n, m: x.m, l: x.l, p: x.p, o: x.o || '', b: x.b ? nm(x.b) : ftx('Zulieferer', 'a supplier') });
const firmaBremse = r => { let w = null; for (const x of r) if (x.k !== 'werbung' && x.f < 0.9 && (!w || x.f < w.f)) w = x; return w; };
const firmaWbCost = b => Math.round(120 * (b.firma ? b.firma.lv : 1) * ((FIRMA[b.t] || {}).k || 1) / 10) * 10;
const firmaWbHilft = r => r.some(x => x.k === 'kunden' || x.k === 'absatz' || x.k === 'konkurrenz' || x.k === 'flaute');
function firmaWerbung(b) { const F = b.firma; if (!F || firmaOwner(b)) return false; if (F.werbung > S.day) return false; const c = firmaWbCost(b), g = firmaLage(b);
  if (!firmaWbHilft(g.r)) { toast(ftx('Werbung bringt gerade nichts – die Bremse liegt woanders.', 'Advertising would not help right now – the brake is elsewhere.')); return false; }
  if (S.gold < c) { toast(t('s_no_geldX', { g: Math.ceil(c - S.gold) })); return false; } S.gold -= c; led('s_l_firma', -c); F.werbung = S.day + FT.wb; sfx('geld'); stat('firmaWerbung'); return true; }
function firmaUp(b, name) { const F = b.firma, lv = F ? F.lv : 0, L = firmaL(b, lv); if (!L || !FIRMA[b.t] || b.betrieb !== 'stadt' || firmaOwner(b)) return false;
  if (!F) { const K = firmaKann(b); if (!K.ok) { if (K.t) toast(K.t); return false; } } else if (!fiLvOk(b, lv + 1)) { toast(ftx('Firma {l}/3 braucht Gebäude-Stufe {m}.', 'Company {l}/3 needs building level {m}.', { l: lv + 1, m: fiNeed(b, lv + 1) })); return false; }   // 29-FIRMA: gekoppelt (Bestandsschutz bleibt)
  { const X = F && window.FIRMEN && FIRMEN.stufeOk ? FIRMEN.stufeOk(b, lv + 1) : null; if (X && !X.ok) { toast(X.t); return false; } }   // 29-FIRMA: Bildung (Schlüsselstelle)
  if (S.gold < L.cost) { toast(t('s_no_geldX', { g: Math.ceil(L.cost - S.gold) })); return false; }
  S.gold -= L.cost; led('s_l_bau', -L.cost); b.firma = Object.assign(F || { werbung: 0, gd: S.day, ws: 0 }, { name: (name || (F && F.name) || t('s_fi_name_' + FIRMA[b.t].kind)).slice(0, 28), lv: lv + 1 });
  sfx('aufwerten'); if (!b.fi32aus) fame(4, 'firma'); /* 32-FIRMA: nach Herausnehmen kein zweites Ansehen */ stat('firma'); emit('event', { type: 'firma', b }); toast(t('s_fi_done', { n: b.firma.name, l: b.firma.lv })); return true; }
// Abkaufen: Preis nach Zustand, nie unter dem Gründungspreis, nie ohne Zustimmung
function firmaKauf(b) { const F = b.firma, o = firmaOwner(b); if (!F || !o) return null; const n = o.first;
  if (b.eigen) return { ok: false, preis: 0, t: ftx('Gebäude und Firma gehören {n} – kein Abkaufen.', 'Building and company belong to {n} – not for sale.', { n }) };
  const ws = F.ws || 0, alt = S.day - (F.gd != null ? F.gd : -99), traum = ws < 2 && o.ziel === 'laden', f = ws >= 3 ? 0.8 : ws === 2 ? 1.5 : traum ? 3 : 2.5, grund = firmaEin(b), preis = Math.round(Math.max(grund, (F.ein || grund) * f) / 50) * 50;
  if (ws < 2 && alt < 10) return { ok: false, preis, t: ftx('{n} möchte noch nicht verkaufen – die Firma gibt es erst seit {d} Tagen.', '{n} does not want to sell yet – the company is only {d} days old.', { n, d: alt }) };
  return { ok: true, preis, traum, t: ws >= 3 ? ftx('{n} ist in Not und stimmt dankbar zu.', '{n} is in trouble and gratefully agrees.', { n }) : ws === 2 ? ftx('{n} macht Verlust und stimmt zu.', '{n} is losing money and agrees.', { n }) : traum ? ftx('Das ist der Lebenstraum von {n} – verkauft nur für das Dreifache.', 'This is the dream of {n} – sells only for three times the stake.', { n }) : ftx('{n} stimmt zu – die Firma läuft gut, das kostet.', '{n} agrees – the company is doing well, so it costs.', { n }) }; }
const firmaBuyCost = b => { const K = firmaKauf(b); return K ? K.preis : 0; };
function firmaBuy(b) { const o = firmaOwner(b), K = firmaKauf(b), F = b.firma; if (!K) return false; if (!K.ok) { toast(K.t); return false; } const c = K.preis; if (S.gold < c) { toast(t('s_no_geldX', { g: Math.ceil(c - S.gold) })); return false; }
  S.gold -= c; led('s_l_bau', -c); o.geld += c + (F.rl || 0); F.rl = 0; o.mood = clamp(o.mood + (K.traum ? -2 : (F.ws || 0) >= 3 ? 3 : 1), -10, 10); P().bubble(o, K.traum ? 'naja' : 'lachen', true); delete F.owner;
  if (b.betrieb === 'pacht') { if (o.pacht === b.id) o.pacht = 0; b.betrieb = 'stadt'; b.paechter = 0; delete b.schild; buildOcc(); hire(); }
  sfx('geld'); stat('firmaBuy'); toast(t('s_fa_bought', { f: F.name })); return true; }
// Wer führt, gründet: nur der Pächter/Besitzer eines voll ausgebauten Betriebs fragt per Brief (höchstens 1 je Spielwoche). Nein ist straffrei.
function firmaAntragDay() { /* 34-KREATIV */ if (KRA()) { if (KREATIV.selbst) selbstFirma(); return; }
  for (const it of (S.post || []).filter(x => x.firma && !x.done)) if (S.day - it.day > 10) { it.done = 1; it.read = 1; }
  if (S.day - (S.firmaAD != null ? S.firmaAD : -99) < 7 || (S.post || []).some(x => x.firma && !x.done) || (window.BAUANTRAG && !BAUANTRAG.ausbauOk()) || R() > 0.45) return;
  const bs = S.b.filter(b => b.betrieb === 'pacht' && firmaKann(b).ok && !(BDEF[b.t].lvs && nextLv(b)) && (!window.FIRMEN || !FIRMEN.npcOk || FIRMEN.npcOk(b)) /* 29-FIRMA: Bewohner gründen ab Stufe 4/4 */ && S.day - (b.firmaNein != null ? b.firmaNein : -99) >= 20 && (() => { const a = personById(b.paechter), L = firmaL(b, 0); return a && L && a.geld >= L.cost * 0.6; })()); if (!bs.length) return;
  const b = pick(bs), L = firmaL(b, 0), a = personById(b.paechter);
  S.firmaAD = S.day; const name = firmaName(b, a), cost = Math.min(L.cost, Math.round(a.geld * 0.9 / 10) * 10), o = { n: a.first, b: bn(b), f: name, g: fmtG(cost), p: Math.round(FIRMA_CITY * 100) };
  postAdd({ kind: 'antrag', bau: b.id, firma: 1, pid: a.id, who: P().name(a), fname: name, fcost: cost, title: ftx('{n} möchte aus „{b}“ die Firma „{f}“ machen', '{n} wants to turn “{b}” into the company “{f}”', o),
    lines: [ftx('{n} führt „{b}“ und würde daraus die Firma „{f}“ machen. {n} zahlt die {g}\u00a0G selbst und trägt das Risiko.', '{n} runs “{b}” and would turn it into the company “{f}”. {n} pays the {g}\u00a0G personally and carries the risk.', o),
      ftx('Am Besitz ändert sich nichts. Die Stadt bekommt wie bisher ihren Anteil am Laden, dazu {p}\u00a0% Gewerbesteuer vom Firmengewinn. Ein Nein kostet nichts.', 'Ownership stays the same. The town keeps its share of the shop and adds {p}\u00a0% business tax on the company profit. Saying no costs nothing.', o)] });
  P().bubble(a, 'idee', true); stat('firmaAntrag'); }
function firmaChoices(it) { if (it.fi29) return window.FIRMEN && FIRMEN.choices ? FIRMEN.choices(it) : null;   // 29-FIRMA: Briefe aus firmen.js (Zusammenschluss, Partnerschaft)
  const b = bOf(it.bau), a = personById(it.pid); if (!b || it.done) return null;
  if (it.fx === 'ende') { const F = b.firma, fin = m => { it.done = 1; it.read = 1; if (!F || b.firma !== F) return;
      if (m === 'zu' || (m === 'klein' && F.lv <= 1)) { delete b.firma; b.firmaAus = S.day; stat('firmaEnde'); emit('event', { type: 'firmaEnde', b, name: F.name }); toast(ftx('„{f}“ ist geschlossen – der Betrieb läuft weiter.', '“{f}” has closed – the business itself carries on.', { f: F.name })); }
      else if (m === 'klein') { F.lv--; F.mi = 0; F.lo = 0; F.ws = 2; F.wd = S.day; delete F.end; stat('firmaKlein'); toast(ftx('„{f}“ ist jetzt Firma {l}/3 – halbe Fixkosten.', '“{f}” is now company {l}/3 – lower fixed costs.', { f: F.name, l: F.lv })); }
      else { F.mi = FT.not; F.ws = 3; F.wd = S.day; delete F.end; } };
    const ch = [{ id: 'weiter', label: ftx('Weitermachen (Verlust läuft weiter)', 'Carry on (the loss continues)'), run: () => fin('weiter') }];
    if (F && F.lv > 1) ch.push({ id: 'klein', label: ftx('Verkleinern (Firma {l}/3)', 'Downsize (company {l}/3)', { l: F.lv - 1 }), run: () => fin('klein') });
    ch.push({ id: 'zu', label: ftx('Firma schließen (Betrieb bleibt)', 'Close the company (business stays)'), run: () => fin('zu') }); return ch; }
  const fin = ok => { it.done = 1; it.read = 1; if (!ok) { b.firmaNein = S.day; toast(t('s_fa_no', { n: it.who })); return; }   // Nein ist straffrei
    if (!a || b.firma || b.closed) { toast(t('s_fa_weg')); return; } const c = Math.min(it.fcost, Math.max(0, a.geld)); a.geld -= c; b.firma = { name: it.fname, lv: 1, owner: a.id, werbung: 0, gd: S.day, ws: 0, ein: c, rl: 0 }; b.firma.rl = firmaFix(b) * 10; a.mood = clamp(a.mood + 3, -10, 10); a.glow = 3; P().bubble(a, 'herz', true); fame(2, 'firma'); stat('firma'); emit('event', { type: 'firma', b }); toast(t('s_fa_ok', { n: a.first, f: it.fname })); };
  return [{ id: 'ok', label: t('s_fa_ja'), run: () => fin(1) }, { id: 'nein', label: t('s_ba_nein'), run: () => fin(0) }]; }
const firmaBrief = o => { S.firmaBD = S.day; postAdd(o); };
function firmaEnde(b, o) { const F = b.firma, n = F.name; delete b.firma; b.firmaAus = S.day; if (o) { o.mood = clamp(o.mood - 3, -10, 10); P().bubble(o, 'wolke', true); } stat('firmaEnde'); emit('event', { type: 'firmaEnde', b, name: n });
  postAdd({ kind: 'info', who: o ? P().name(o) : 'Rosie Crane', pid: o ? o.id : 0, title: ftx('„{f}“ gibt auf', '“{f}” closes down', { f: n }), lines: [ftx('Die Firma „{f}“ ist Geschichte. {b} bleibt als einfacher Betrieb offen, das Gebäude steht.', 'The company “{f}” is history. {b} stays open as a simple business, the building stands.', { f: n, b: bn(b) }), ftx('{n} hat die Einlage verloren. In 20 Tagen ist ein zweiter Anlauf möglich.', '{n} has lost the stake. A second try is possible in 20 days.', { n: o ? o.first : 'Rosie' })] }); }
// 1× je Spieltag (nach ketteDay): Zähler, 4 Warnstufen in fester Reihenfolge (Engpass → Minus → Not → Ende), immer mit Zeichen vorher und offenem Rückweg
function firmaDay() {
  for (const b of S.b) { const F = b.firma; if (!F) continue; const d = DB(b);
    F.gg = Math.round(F.gh || 0); F.gh = 0; F.sg = Math.round(F.sh || 0); F.sh = 0; if (F.owner && !personById(F.owner)) delete F.owner;
    if (d.exp && !b.closed && b.betrieb !== 'leer' && ydayOk(d.days) && !(d.saison && !saisonOk(d))) { const q = clamp((b.custY || 0) / d.exp, 0, 1.2); F.ku = F.ku == null ? q : F.ku * 0.6 + q * 0.4; }
    const E = firmaErg(b), o = E.o; if (E.ruht || E.flaute || (F.sf && S.day < F.sf)) continue;   // geschlossen, angekündigte Flaute, Schonfrist: Zähler ruhen
    F.lo = E.a < 0.5 ? (F.lo || 0) + 1 : 0; F.mi = E.erg < 0 ? (F.mi || 0) + 1 : 0; F.ok = E.a >= 0.5 && E.erg > 0 ? (F.ok || 0) + 1 : 0;
    const ws = F.ws || 0, w = firmaBremse(E.r), wT = w ? fgT(FG_T, w) : '', wW = w ? fgT(FG_W, w) : '', tage = E.erg < 0 ? Math.floor((F.rl || 0) / (-E.erg * ECO)) : 99, nm0 = { f: F.name, n: o ? o.first : '', u: wT, w: wW, d: tage, m: F.mi };
    if (ws >= 3) for (const p of jobOf(b.id)) p.mood = clamp(p.mood - 0.2, -10, 10);   // Not: die Belegschaft sorgt sich
    if (o && ws >= 1 && !(F.werbung > S.day) && firmaWbHilft(E.r) && (F.rl || 0) >= firmaWbCost(b) * 3) { F.rl -= firmaWbCost(b); F.werbung = S.day + FT.wb; }   // der Chef wirbt selbst, wenn es hilft und die Rücklage reicht
    if (ws === 4) { if (F.mi === 0) { F.ws = 3; F.wd = S.day; delete F.end; } else if (o && S.day >= (F.end || 0)) firmaEnde(b, o); continue; }
    if (F.ok >= 3 && ws > 0) { F.ws = ws - 1; F.wd = S.day; F.ok = 0; continue; }
    if (S.day - (F.wd != null ? F.wd : -9) < FT.ruhe) continue;
    const ziel = F.mi >= FT.ende && (!o || (F.rl || 0) <= 0) ? 4 : F.mi >= FT.not || (o && F.mi >= FT.minus && tage < 5) ? 3 : F.mi >= FT.minus ? 2 : F.lo >= FT.eng ? 1 : 0; if (ziel <= ws) continue;
    const z = ws + 1, brief = z >= 3 || (z === 2 && o); if (brief && S.firmaBD === S.day) continue;   // höchstens 1 Firmen-Brief je Tag – die Stufe wartet auf ihr Zeichen
    F.ws = z; F.wd = S.day; stat('firmaWarn' + z); emit('event', { type: 'firmaWarn', b, stufe: z });
    if (z === 1) { if (o) P().bubble(o, 'naja', true); }
    else if (z === 2 && o) firmaBrief({ kind: 'info', who: P().name(o), pid: o.id, bid: b.id, title: ftx('„{f}“ macht Verlust', '“{f}” is losing money', nm0), lines: [ftx('Seit {m} Tagen zahlen wir drauf. Der Grund: {u}.', 'We have been paying out for {m} days. The reason: {u}.', nm0), ftx('Die Rücklage reicht noch etwa {d} Tage. Was hilft: {w}', 'Our reserve lasts about {d} more days. What helps: {w}', nm0)] });
    else if (z === 3) firmaBrief({ kind: 'info', who: 'Rosie Crane', key: 'rosi', bid: b.id, title: ftx('„{f}“ ist in Not', '“{f}” is in trouble', nm0), lines: [ftx('Bei „{f}“ gibt es Kurzarbeit, die Leute sorgen sich. Die Ursache: {u}.', 'There is short-time work at “{f}” and people are worried. The cause: {u}.', nm0),
      o ? ftx('Drei Wege: 1. {w} 2. Der Firma Zeit geben – läuft sie drei Tage gut, erholt sie sich. 3. Die Firma abkaufen, {n} wäre jetzt dankbar.', 'Three ways: 1. {w} 2. Give the company time – three good days and it recovers. 3. Buy the company, {n} would be grateful now.', nm0)
        : ftx('Drei Wege: 1. {w} 2. Werbung, wenn Kunden fehlen. 3. Abwarten kostet echtes Geld aus der Stadtkasse – in einigen Tagen frage ich dich, ob wir schließen.', 'Three ways: 1. {w} 2. Advertising if customers are missing. 3. Waiting costs real money from the town coffers – in a few days I will ask you whether we close.', nm0)] });
    else if (z === 4 && o) { F.end = S.day + FT.frist; firmaBrief({ kind: 'info', who: P().name(o), pid: o.id, bid: b.id, title: ftx('„{f}“: Wir müssen schließen', '“{f}”: we have to close', nm0), lines: [ftx('Die Rücklage ist aufgebraucht. In {t} Tagen ist Schluss mit „{f}“ – außer es läuft bis dahin wieder mit Gewinn.', 'The reserve is gone. In {t} days “{f}” is over – unless we are back in profit by then.', Object.assign({ t: FT.frist }, nm0)), ftx('Der Grund bleibt: {u}. Was hilft: {w}', 'The reason remains: {u}. What helps: {w}', nm0)] }); }
    else if (z === 4) { F.end = S.day + FT.frist; firmaBrief({ kind: 'antrag', bau: b.id, firma: 1, fx: 'ende', who: 'Rosie Crane', key: 'rosi', title: ftx('„{f}“: schließen, verkleinern oder weitermachen?', '“{f}”: close, downsize or carry on?', nm0), lines: [ftx('Unsere Stadt-Firma „{f}“ macht seit {m} Tagen Verlust. Die Ursache: {u}.', 'Our town company “{f}” has been losing money for {m} days. The cause: {u}.', nm0), ftx('Von selbst schließt sie nicht – ohne Antwort läuft der Verlust weiter. Was hilft: {w}', 'It will not close by itself – without an answer the loss continues. What helps: {w}', nm0)] }); } } }
// 1× je Monat: der Besitzer vergrößert selbst (nur voll ausgebaut, Aufträge am Anschlag). Flaute nur noch mit Ursache und 3 Tage vorher angekündigt (nur Firmen, die ins Tal liefern).
const FL_ORT = ['Riverbend', 'Thistledown'], FL_WHY = [['Die Brücke wird gerichtet', 'The bridge is being repaired'], ['Der Wochenmarkt fällt aus', 'The weekly market is cancelled'], ['Das Sägewerk dort macht Betriebsferien', 'The mill there is on works holiday']];
function firmaMonth() {
  for (const b of S.b) { const F = b.firma, o = F && firmaOwner(b), L = o && firmaL(b, F.lv); if (o && L && fiLvOk(b, F.lv + 1) && !(window.FIRMEN && FIRMEN.stufeOk && !FIRMEN.stufeOk(b, F.lv + 1).ok) /* 29-FIRMA */ && !(F.ws > 0) && firmaLage(b).a >= 0.9 && S.people.length >= FIRMA_NEED[F.lv] * 0.8 && o.geld >= L.cost * 1.2 && R() < 0.3) { o.geld -= L.cost; F.lv++; F.ein = (F.ein || 0) + L.cost; stat('firmaOwnerUp'); postAdd({ kind: 'info', who: P().name(o), pid: o.id, title: t('s_fa_up_t', { f: F.name, l: F.lv }), lines: [t('s_fa_up', { n: o.first, f: F.name })] }); } }
  const tal = S.b.filter(b => b.firma && b.firma.lv >= 2 && !b.closed && !(b.firma.flaute && typeof b.firma.flaute === 'object' && b.firma.flaute.bis > S.day) && S.day - (b.firma.flD != null ? b.firma.flD : -99) >= 24); if (!tal.length || R() > 0.15) return;
  const b = pick(tal), F = b.firma, ort = pick(FL_ORT), why = pick(FL_WHY); F.flaute = { ab: S.day + 3, bis: S.day + 6, ort }; F.flD = S.day;
  postAdd({ kind: 'info', title: ftx('„{f}“: Flaute in {o} ab in 3 Tagen', '“{f}”: slump in {o} in 3 days', { f: F.name, o: ort }), lines: [ftx('{y} – drei Tage lang kommen aus {o} weniger Aufträge. Danach läuft es wieder normal.', '{y} – for three days fewer orders come in from {o}. After that things are back to normal.', { y: ftx(why[0], why[1]), o: ort }), ftx('Dafür kann hier niemand etwas: Die Warnstufen ruhen solange. Werbung fängt einen Teil auf.', 'Nobody here is to blame: the warning levels pause meanwhile. Advertising makes up for part of it.')] }); }
// Lese-Schnittstelle (siehe Kopf der Datei): G.firmaInfo(b)
const FW_T = [['', ''], ['Engpass', 'Bottleneck'], ['Minus', 'In the red'], ['Not', 'In trouble'], ['Vor dem Ende', 'About to close']];
function firmaSchritt(b) { const F = b.firma, d = DB(b), m = BDEF[b.t].lvs ? BDEF[b.t].lvs.length : 1, pa = b.betrieb === 'pacht' ? personById(b.paechter) : null, auf = BDEF[b.t].lvs && nextLv(b);
  if (!FIRMA[b.t] || b.closed || b.betrieb === 'leer') return '';
  if (F) { const g = firmaLage(b), w = firmaBremse(g.r), o = firmaOwner(b), L = firmaL(b, F.lv); if (w && g.a < 0.9) return ftx('Zuerst: ', 'First: ') + fgT(FG_W, w);
    if (!L) return ftx('Läuft rund – Marke im Nebeltal.', 'Running smoothly – a name across the valley.');
    if (o) return g.a >= 0.9 ? ftx('Läuft rund. {n} vergrößert, sobald das Geld reicht.', 'Running smoothly. {n} will enlarge once the money is there.', { n: o.first }) : ftx('Läuft rund.', 'Running smoothly.');
    if (!fiLvOk(b, F.lv + 1)) return ftx('Firma {l}/3 erst ab Gebäude-Stufe {m}.', 'Company {l}/3 from building level {m}.', { l: F.lv + 1, m: fiNeed(b, F.lv + 1) });   // 29-FIRMA
    if (S.people.length < FIRMA_NEED[F.lv] * 0.8) return ftx('Läuft rund. Für Firma {l}/3 ist Fogwick noch zu klein (ab {n} Einwohnern).', 'Running smoothly. Fogwick is still too small for company {l}/3 (from {n} residents).', { l: F.lv + 1, n: FIRMA_NEED[F.lv] });
    return g.a >= 0.9 ? ftx('Nächster Schritt: Firma vergrößern ({g}\u00a0G).', 'Next step: enlarge the company ({g}\u00a0G).', { g: fmtG(L.cost) }) : ftx('Ihr schafft die Aufträge noch. Vergrößern bringt gerade wenig.', 'You can still handle the orders. Enlarging would add little right now.'); }
  const ab2 = firmaAb2(), K = firmaKann(b), L = firmaL(b, 0);
  if (!ab2 && !auf) return '';   // Kapitel 1 bleibt unberührt
  if (pa) return auf ? ftx('Nächster Schritt: {n} baut selbst aus und fragt dich dann.', 'Next step: {n} upgrades on their own and asks you then.', { n: pa.first }) + (ab2 ? ftx(' Firma ab Stufe {m}.', ' Company from level {m}.', { m }) : '') : K.ok ? ftx('Nächster Schritt: {n} kann eine Firma gründen und fragt dich dann.', 'Next step: {n} can start a company and will ask you then.', { n: pa.first }) : K.t ? ftx('Noch keine Firma: ', 'No company yet: ') + K.t : '';
  if (auf && !fiLvOk(b, 1)) return ftx('Nächster Schritt: Ausbauen.', 'Next step: upgrade.') + (ab2 ? ftx(' Ab Stufe {m} kann hier eine Firma entstehen.', ' From level {m} a company can grow here.', { m: fiNeed(b, 1) }) : '');   // 29-FIRMA
  if (K.ok && L) { const g = firmaLage(b, 1), w = firmaBremse(g.r); if (w && g.a < 0.6) return ftx('Zuerst: ', 'First: ') + fgT(FG_W, w) + ftx(' Dann lohnt die Firma.', ' Then a company pays off.'); }
  return K.ok && L ? ftx('Bereit für eine Firma – gründen im Firmen-Menü (Firmenschild oben links).', 'Ready to become a company – found it in the company menu (company sign, top left).') /* 32-FIRMA */ : K.t ? ftx('Noch keine Firma: ', 'No company yet: ') + K.t : ''; }
function firmaInfo(b) { if (typeof b !== 'object') b = bOf(b); const F = b && b.firma; if (!F) return null; const E = firmaErg(b), o = E.o, ws = F.ws || 0, K = firmaKauf(b);
  const gruende = E.r.map(x => ({ k: x.k, t: fgT(FG_T, x), p: Math.round((x.f - 1) * 100) })), tage = o && E.erg < 0 ? Math.floor((F.rl || 0) / (-E.erg * ECO)) : null;
  return { name: F.name, owner: o ? { id: o.id, name: P().name(o) } : null, art: o ? 'bew' : 'stadt', lv: F.lv, lvMax: 3, gewinnHeute: Math.round(F.gh || 0), gewinnGestern: F.gg != null ? F.gg : null, stadtHeute: Math.round(F.sh || 0), stadtGestern: F.sg != null ? F.sg : null,
    proTag: Math.round(E.erg * ECO), stadtProTag: Math.round(E.stadt * ECO), anteil: o ? FIRMA_CITY : 1, auslastung: Math.round(E.a * 100), fixTag: Math.round(firmaFix(b)), gruende,
    warnung: ws ? { stufe: ws, t: ftx(FW_T[ws][0], FW_T[ws][1]), minusTage: F.mi || 0, endeIn: ws === 4 && F.end != null ? Math.max(0, F.end - S.day) : null } : null,
    ruecklage: o ? Math.round(F.rl || 0) : null, ruecklageTage: tage, schonfrist: F.sf && S.day < F.sf ? F.sf - S.day : 0, flaute: F.flaute && typeof F.flaute === 'object' && F.flaute.bis > S.day ? { ab: F.flaute.ab, bis: F.flaute.bis, ort: F.flaute.ort } : null,
    werbung: F.werbung > S.day ? F.werbung - S.day : 0, kauf: K, naechster: firmaSchritt(b), bestand: !!(BDEF[b.t].lvs && nextLv(b)) }; }
// alte Stände: Firmen bleiben mit Name und Stufe, still. Fällt das Firmen-Einkommen der Stadt um mehr als 10 %: einmal Ausgleich (20 Tage Unterschied) + 10 Tage Schonfrist.
function firmaMig() { if (S.flags.firma26) return; S.flags.firma26 = 1; let alt = 0, neu = 0, n = 0; pDirty();   // Personen-Index frisch (Stellen zählen wie in der Karte)
  for (const b of S.b) { const F = b.firma; if (!F || !FIRMA[b.t]) { if (F && !FIRMA[b.t]) delete b.firma; continue; } n++; const d = DB(b), kA = FIRMA[b.t].kAlt || FIRMA[b.t].k || 1, incA = (FIRMA_LV[F.lv - 1] || { inc: 0 }).inc * kA; let m = 1;
    if (FIRMA[b.t].sup.length && !S.b.some(x => FIRMA[b.t].sup.includes(x.t) && !x.closed)) m *= 0.8; if ((b.staff || 0) < (d.jobs || 1)) m *= 0.6; if (F.werbung) m *= 1.15; if (S.b.some(x => x !== b && x.t === b.t && x.betrieb === 'pacht')) m *= 0.85;
    if (!b.closed && !b.ohneWeg && b.betrieb === 'stadt') alt += incA * m * (F.owner ? FIRMA_CITY : 1);   // alt: Firma auf Pacht-Laden brachte nichts
    F.werbung = F.werbung ? S.day + FT.wb : 0; if (typeof F.flaute !== 'object') delete F.flaute; F.ws = 0; F.sf = S.day + FT.schon; if (F.rl == null) F.rl = firmaFix(b) * 10;
    if (F.ein == null) { let c = 0; for (let i = 0; i < F.lv; i++) c += Math.round(FIRMA_LV[i].cost * kA / 50) * 50; F.ein = c; }   // Einlage zum alten Preis
    if (d.exp && F.ku == null && b.custY) F.ku = clamp(b.custY / d.exp, 0, 1.2);
    const sf = F.sf; F.sf = 0; neu += firmaErg(b).stadt; F.sf = sf; }
  if (n && neu < alt * 0.9) { const g = Math.min(15000, Math.round((alt - neu) * ECO * FT.schon / 10) * 10); S.gold += g; led('s_l_foerder', g); S.flags.firma26 = g;   // Ausgleich: Unterschied der 10 Tage Schonfrist, höchstens 15.000 G
    postAdd({ kind: 'info', who: 'Rosie Crane', key: 'rosi', title: ftx('Die Firmen rechnen jetzt mit echten Kosten', 'Companies now count real costs'), lines: [ftx('Bisher brachten unsere Firmen der Stadt etwa {a}\u00a0G je Tag, künftig sind es etwa {b}\u00a0G – sie haben jetzt feste Kosten und leben von ihrer Auslastung.', 'Until now our companies brought the town about {a}\u00a0G a day, from now on about {b}\u00a0G – they have fixed costs now and live on how busy they are.', { a: fmtG(alt * ECO), b: fmtG(neu * ECO) }),
      ftx('Als Ausgleich liegen {g}\u00a0G in der Stadtkasse: der Unterschied von 10 Tagen (höchstens 15.000\u00a0G). So lange gleiten die neuen Kosten auch langsam herein. In jeder Gebäudekarte steht, was die Firma bremst.', 'To make up for it, {g}\u00a0G is in the town coffers: the difference of 10 days (15,000\u00a0G at most). The new costs also ease in over that time. Each building card shows what is holding the company back.', { g: fmtG(g) })] }); } }
// Straße entfernen: welche Gebäude verlieren dadurch ihren Anschluss?
function roadLoss(tiles) { const old = tiles.map(([x, y]) => terrain[y * MW + x]); const G0 = BDEF.road_remove.terr != null ? BDEF.road_remove.terr : TER.GRASS;
  for (const [x, y] of tiles) { const k = terrain[y * MW + x]; if (k === TER.BRUECKE || k === TER.STEG) terrain[y * MW + x] = TER.WATER; else if (istStr(k) || istFw(k)) terrain[y * MW + x] = G0; }   // WEG
  const lost = S.b.filter(b => { const d = DB(b); if (!needRoad(d) || b.closed && b.t !== 'rathaus') return false; return !wegAn(b); });   /* 49-FIRMA */
  tiles.forEach(([x, y], i) => { terrain[y * MW + x] = old[i]; });
  const before = new Set(S.b.filter(b => { const d = DB(b); if (!needRoad(d)) return false; return wegAn(b); }).map(b => b.id));
  return lost.filter(b => before.has(b.id)); }
function wegPlan(b) { b.moving = 1; buildOcc(); const rq0 = rotG; rotG = rotOf(b); /* DREH */ const pl = roadPlan(b.t, b.x, b.y); delete b.moving; buildOcc(); rotG = rq0; pcache.k = ''; return pl; }   /* 49-FIRMA */
function fixRoad(b) { const pl = wegPlan(b); return pl ? buildRoad(pl) : false; }
function investDay() { /* 34-KREATIV */ if (KRA()) return;   // Investor kommt mit eigenem Kapital: er zahlt den ganzen Bau, der Spieler wählt nur den Platz
  if (S.gruend || (S.post || []).some(x => x.gruend && !x.done) || (window.BAUANTRAG && BAUANTRAG.belegt()) || S.people.length < 12 || S.day - (S.investD || -9) < 5) return;   // BAUANTRAG
  if (R() > 0.08 + Math.min(0.25, S.ansehen / 1200)) return;
  const frei = ['cafe', 'wirtshaus', 'imbiss', 'eisdiele', 'kino', 'bowling', 'metzgerei', 'videothek'].filter(k => BDEF[k] && !reqLock(k) && BDEF[k].tier <= S.stage && !S.b.some(b => b.t === k)); if (!frei.length) return;
  S.investD = S.day; const tp = pick(frei); newApplicant('invest:' + tp); }
let lstD = -1, lstV = 0;   // WOHL: Lohnsteuer-Schätzung vor dem ersten Tagesende (nach Laden/Migration)
const lstEst = () => { if (lstD !== S.day) { lstD = S.day; lstV = window.WOHL.lohnSteuerSchaetzung(S.people, p => Object.assign(wctx(p), { gearbeitet: true })) * 0.85; } return lstV; };
// STAT: Gebäude-Statistik – Raten (G je Spieltag, geglättet wie S.rateT) nur im Speicher; heute/gestern + 7-Tage-Ring je Gebäude in S.bst (optional, alte Stände legen es neu an)
const stR = new Map(), stSale = new Map();
function stRoll() { let B = S.bst; if (!B || typeof B !== 'object' || !B.h) B = S.bst = { d: S.day, h: {}, y: {}, w: {} }; if (B.d === S.day) return B;
  const live = new Set(S.b.map(b => String(b.id))), w = B.w || (B.w = {}), skip = S.day - B.d;
  for (const k of live) { const h = B.h[k]; if (!h && !w[k]) continue; const r = w[k] || (w[k] = []); r.push(h ? Math.round((h[0] - h[1]) * 10) / 10 : 0); for (let i = 1; i < Math.min(skip, 7); i++) r.push(0); while (r.length > 7) r.shift(); }
  for (const k in w) if (!live.has(k)) delete w[k];
  B.y = skip === 1 ? B.h : {}; for (const k in B.y) if (!live.has(k)) delete B.y[k]; B.h = {}; B.d = S.day; return B; }
function stAdd(b, bi, bu, f) { const s = stSale.get(b.id) || 0; if (s) stSale.set(b.id, 0); const iv = bi + s / f; let r = stR.get(b.id);   // Verkäufe kommen stoßweise: eigener, ruhigerer Mittelwert (r[2]), Grund-Ertrag wie S.rateT
  if (!r) { if (!iv && !bu) return; stR.set(b.id, r = [bi, bu, s / f]); } else { const q = Math.min(1, f * 40), q2 = Math.min(1, f * 6); r[0] += (bi - r[0]) * q; r[1] += (bu - r[1]) * q; r[2] += (s / f - r[2]) * q2; }
  if (!iv && !bu) return; const B = stRoll(), h = B.h[b.id] || (B.h[b.id] = [0, 0]); h[0] += bi * f + s; h[1] += bu * f; }
const stNear = (x, y, w, h, r, gap) => { let n = 0, p = 0; for (const o of S.b) { const d = DB(o); if (!d.cap || o.closed) continue; if (gap(o) <= r) { n++; p += resOf(o.id).length; } } return { n, p }; };
function bStat(b) {   // STAT: Daten für den Statistik-Block im Gebäude-Fenster (Werte pro echter Sekunde bei aktuellem Tempo)
  if (typeof b !== 'object') b = bOf(b); if (!b) return null; const d = DB(b), B = stRoll(), id = b.id, r0 = stR.get(id), r = r0 ? [r0[0] + r0[2], r0[1]] : window.ZGAST && Array.isArray(b.zi) ? [+b.zi[0] || 0, +b.zi[1] || 0] /* 72-KLEIN: Zahl vom Gastgeber */ : window.ZGAST && b.betrieb === 'pacht' && d.gewinn && !b.closed && !b.ohneWeg ? [pachtG(b, d) * ECO, 0] /* 71-ERTRAG: beim Gast bucht niemand – gleiche Zahl wie beim Gastgeber */ : [0, d.up && !b.closed && !b.ohneWeg ? d.up / MONTH_DAYS : 0], k = Math.max(1, S.speed || 1) / DAY_SEC, h = B.h[id] || [0, 0], y = B.y[id];
  const kind = d.gewinn || d.rooms ? 'biz' : d.cap || d.miete ? 'home' : d.up || d.decor || d.fx ? 'deko' : 'none';
  const o = { kind, inS: r[0] * k, upS: r[1] * k, netS: (r[0] - r[1]) * k, inD: r[0], upD: r[1], heute: h[0] - h[1], hIn: h[0], hUp: h[1], gestern: y ? y[0] - y[1] : null, verlauf: (B.w[id] || []).slice(),
    pacht: b.betrieb === 'pacht', leer: b.betrieb === 'leer', zu: !!(b.closed || b.ohneWeg), firma: !!b.firma };
  if (o.gestern == null && B.y && Object.keys(B.y).length) o.gestern = 0;
  if (d.exp && b.betrieb !== 'leer') { o.kunden = b.cust || 0; o.kundenY = b.custY || 0; const n = o.kundenY || o.kunden; o.ausl = Math.round(100 * n / (window.ERTRAG ? ERTRAG.soll(b) /* 71-ERTRAG: wie „Kunden am Tag: bis …“ */ : d.exp)); o.auslY = !!o.kundenY; }
  if (d.rooms) o.ausl = Math.round(100 * (b.gaeste || 0) / d.rooms);
  if (d.cap) { o.bew = resOf(id).length; o.cap = d.cap; }
  if (kind === 'deko' && d.fx && !d.jobs) { const fx = d.fx || {}, rr = fx.r || 3; Object.assign(o, stNear(b.x, b.y, d.w, d.h, rr, q => gapTo(q, b.x, b.y, d.w, d.h)), { anz: fx.P || 0, rad: rr }); }
  return o; }
// FIRMEN: Übersicht „Betriebe & Firmen“ (Kasse) – alle Läden mit Ertrag: Stadtbetrieb, verpachtet, Firma (Stadt oder Bewohner). Plus aus STAT (je Spieltag, Anteil der Stadt).
function betriebGruende(b) { const d = DB(b), F = b.firma, r = [];
  if (!F) { const L = b.leistung != null ? b.leistung : leistung(b); if (b.betrieb === 'stadt' && d.jobs && (b.staff || 0) < d.jobs) r.push('personal'); return { m: b.betrieb === 'stadt' && d.jobs ? L : 1, r }; }
  { const g = firmaLage(b); return { m: g.a, r: g.r.map(x => x.k), rt: g.r.map(x => fgT(FG_T, x) + ' ' + (x.f > 1 ? '+' : '−') + Math.abs(Math.round((x.f - 1) * 100)) + '\u00a0%') }; } }   // FIRMA26
function betriebe() { const L = [];
  for (const b of S.b) { const d = DB(b); if (!d.gewinn || b.betrieb === 'leer' || d.fixed) continue; const st = bStat(b) || {}, o = firmaOwner(b), pa = b.betrieb === 'pacht' ? personById(b.paechter) : null, F = b.firma, g = betriebGruende(b);
    const fx = F ? firmaErg(b).stadt * ECO : 0;   // FIRMA26: Anteil der Stadt je Tag (kann negativ sein)
    L.push({ id: b.id, t: b.t, name: F ? F.name : bn(b), geb: bn(b), firma: !!F, flv: F ? F.lv : 0, lv: b.lv || 1, lvMax: BDEF[b.t].lvs ? BDEF[b.t].lvs.length : 1, art: o ? 'firma_bew' : F ? 'firma_stadt' : pa ? 'pacht' : 'stadt',
      owner: o || pa ? { id: (o || pa).id, name: P().name(o || pa) } : null, plusTag: (st.inD || 0) - (st.upD || 0), heute: st.heute || 0, firmaTag: fx, anteil: o ? FIRMA_CITY : pa ? null : 1, mult: g.m, gruende: g.r, zu: !!(b.closed || b.ohneWeg), buy: o ? firmaBuyCost(b) : 0, warn: F ? F.ws || 0 : 0, eigen: !!b.eigen, gruendeT: g.rt || [] /* FIRMA26 */ }); }
  return L; }
function flStat(id) {   // STAT: Flächen (Park, Forst …): Unterhalt und Wirkung, kein Plus
  const I = flInfo(id); if (!I) return null; const k = Math.max(1, S.speed || 1) / DAY_SEC, upD = (I.up || 0) / MONTH_DAYS, rr = I.r || 4;
  return Object.assign({ kind: 'deko', fl: 1, inS: 0, upS: upD * k, netS: -upD * k, upD, rad: rr }, stNear(0, 0, 0, 0, rr, q => { const dq = DB(q); return FLAECHE.abstand(id, q.x, q.y, dq.w, dq.h); })); }
const pachtG = (b, d) => d.gewinn * zf(b) * (b.eigen ? (d.exp ? 0.4 : 1) * 0.4 : 0.55 * PACHT[pachtLv(b)]) / MONTH_DAYS * taxW();   // 71-ERTRAG: Pacht je Spieltag (vor ECO) – auch für die Anzeige beim Gast
function bookDay(f) {   // f = Anteil des Tages: gebucht wird laufend (etwa jede Sekunde bei 1×), Geld fließt sekündlich
  f = f || 1; let rent = 0, biz = 0, pacht = 0, up = 0, roads = 0, firma = 0, lohn = 0, zins = 0, kredit = 0; const WS = window.WOHL ? window.WOHL.stadt(S) : null, kF = WS ? WS.konsumF : 1;   // WOHL: Konsum-Faktor einmal je Aufruf
  if (window.ERTRAG) ERTRAG.frisch();   // 71-ERTRAG
  for (const b of S.b) {
    const d = DB(b); let bi = 0, bu = 0;   // STAT: Anteil dieses Gebäudes (je Spieltag, vor ECO)
    if (d.miete) { const g = rentHouse(b) * clamp(landValue(b.x, b.y) / 70, 0.6, 1.5) * taxG() * komboF(b) * (b.eigen ? 0.5 : 1);   /* BAUANTRAG: Eigenheim = Grundsteuer (50 % der Miete) */ rent += g; bi += g; }
    if (d.gewinn && !b.closed && !b.ohneWeg && b.betrieb !== 'leer') {   /* WEG */
      const L = leistung(b); b.leistung = L;
      if (b.betrieb === 'pacht') { const g = pachtG(b, d);   /* BAUANTRAG: eigener Laden = Gewerbesteuer (40 % des Stadtbetrieb-Ertrags) */ pacht += g; bi += g; b.earned += g * ECO * f; }   // earned nur mit Tagesanteil f (vorher ~600× zu groß)
      else { const base = d.exp ? (d.werbe ? 0.5 : 0.4) : 1; const g = d.gewinn * zf(b) /* 71-ERTRAG */ / MONTH_DAYS * base * L * (kF !== 1 && (d.cat === 'shops' || d.cat === 'food' || d.cat === 'fun') ? kF : 1) * (b.brach ? 0 : 1) * (b.absatz != null ? b.absatz : 1) * taxW() * komboF(b) * (d.saison && !saisonOk(d) ? 0.15 : 1) * (window.GROSS32B ? GROSS32B.kundF(b) : 1) /* 32-GROSS: Werbeblock, Markttag, Buden, Zirkus */; biz += g; bi += g; b.earned += g * ECO * f; if (d.lease) { up += d.gewinn * 0.12 / MONTH_DAYS; bu += d.gewinn * 0.12 / MONTH_DAYS; }   // STAT
        }
      if (b.firma) { const g = firmaBook(b, f); firma += g; if (g >= 0) bi += g; else bu -= g * ECO; }   // FIRMA26: Firma zählt für jede Besitz-Art (auch Pacht), Minus ist möglich
    }
    if (d.up && !b.closed && !b.ohneWeg && (!(d.days === 'frso' || d.days === 'frsoS') || dayOk(d.days))) { up += d.up / MONTH_DAYS; bu += d.up / MONTH_DAYS; }   /* WEG: Rohbau ohne Weg kostet keinen Unterhalt */ /* 32-NEU: Jahrmarkt (Fr–So) zahlt Unterhalt nur an offenen Tagen */   // STAT
    if (d.rooms && !b.closed && !b.ohneWeg /* 28-GAST */) { const g = (b.gaeste || 0) * d.rate * taxW() * komboF(b) * (b.staff ? 1 : 0.3); biz += g; bi += g; b.earned += g * ECO * f; }   // WELLE 1: Motel – Übernachtungen der Gäste (Durchreisende, keine Bewohner)
    if (d.k3werk && window.K3BAU) { const g = K3BAU.tag(b); biz += g; bi += g; b.earned += g * ECO * f; }   // K3WERK K3-P5: fremde Firma zahlt nur Gewerbesteuer
    stAdd(b, bi * ECO, bu, f);   // STAT
  }
  for (let i = 0; i < MW * MH; i++) if (istStr(terrain[i])) roads++;   // WEG
  up += roads * 0.12 + (window.VERKEHR ? VERKEHR.ampelZahl() * 0.5 : 0);   /* VERKEHR: Ampel-Unterhalt */ up += flUp() / MONTH_DAYS; biz += flGewinn();   // FLAECHE: Unterhalt je Feld (gleiche Einheit wie d.up), Feld-Erträge
  if (window.K3GAST) biz += K3GAST.kauf();   // K3GAST K3-P5: Gäste kaufen in den Läden in Gehweite ein
  rent *= ECO * f; biz *= ECO * f; pacht *= ECO * f; up *= f; firma *= ECO * f;
  if (WS) lohn = (S.wohl && S.wohl.g ? WS.lohnSteuer : lstEst()) * f; else { for (const p of S.people) lohn += wageOf(p) * LOHN_TAX; lohn *= f; }   // Gemeindesteuer auf Löhne · WOHL: Gemeindeanteil der echten Lohnsteuer
  if (bankOn()) { let dep = 0; for (const p of S.people) if (p.geld > 0) dep += p.geld; zins = WS ? window.WOHL.stadt(S, dep, bankR().dep, bankK()).bankGewinn * f : dep * bankR().dep * bankK() * f; }   // WOHL: Bank verdient nur ihre Marge   // Bank: Gewinn aus Spareinlagen
  if (S.loan && S.loan.debt > 0) { kredit = Math.min(S.loan.debt, Math.max(30, S.loan.debt * 0.1) * f); S.loan.debt -= kredit; if (S.loan.debt < 0.5) S.loan = null; }   // Kreditrate läuft sekündlich ab
  const foer = (S.ansehen * (S.stage === 0 ? 2.4 : 1.5) + (KRA() && KREATIV.geld ? 4800 : 0) /* 66-GELD: gemeinsame Welt ohne Aufträge und Prämien, dafür 1.200 G Förderung am Tag */) / MONTH_DAYS * f;   // Landesförderung fließt laufend statt als Monats-Schub
  const sale = S.saleAcc || 0; S.saleAcc = 0;
  S.gold += rent + biz + pacht + foer + firma + lohn + zins - up - kredit; led('s_l_foerder', foer); if (lohn) led('s_l_lohnst', lohn); if (zins) led('s_l_zins', zins); if (firma) led('s_l_firma', firma); if (kredit) led('s_l_rate', -kredit);
  { const R = S.rateT || (S.rateT = { rent: 0, biz: 0, pacht: 0, foer: 0, sale: 0, up: 0 }), k = Math.min(1, f * 40), v = { rent, biz, pacht, foer, sale, up, firma, lohn, zins, kredit }; for (const x in v) if (R[x] == null) R[x] = 0;   // geglättete Raten pro Spieltag
    for (const x in v) R[x] = R[x] + (v[x] / f - R[x]) * k; } const DB2 = S.dayBk || (S.dayBk = { rent: 0, biz: 0, up: 0 }); DB2.rent += rent; DB2.biz += biz + pacht + foer + firma + lohn + zins; DB2.up += up + kredit; led('s_l_grund', rent); led('s_l_betrieb', biz); if (pacht) led('s_l_pacht', pacht); led('s_l_unterhalt', -up);
  return { rent, biz: biz + pacht, up };
}
function endMonth(early) {   // early = Zwischenbilanz in Kapitel 1 (ohne Landesförderung)
  /* Landesförderung fließt jetzt laufend in bookDay – die Bilanz ist nur noch Zusammenfassung, kein Geld-Schub */   // Landesförderung: gutes Ansehen bringt Fördergeld
  const L = S.ledger, c = calendar(), m = L.month; let sum = 0; for (const k in m) sum += m[k];
  const rec = { i: c.monthIndex - 1, month: (c.month + 11) % 12, year: c.month === 0 ? c.year - 1 : c.year, items: Object.assign({}, m), sum: Math.round(sum), gold: Math.round(S.gold), pop: S.people.length, ansehen: Math.round(S.ansehen), herz: Math.round(S.herz) };
  rec.name = early ? t('s_zwbil', { m: t('s_mon' + c.month) + ' ' + c.year }) : t('s_mon' + rec.month) + ' ' + rec.year;
  L.hist.push(rec); if (L.hist.length > 24) L.hist.shift(); L.month = {}; stat('months');
  emit('event', { type: 'month', rec }); window.STORY && STORY.onMonth(rec);
}
function setTax(kind, v) { if (!(kind in S.tax)) kind = /gew|bus/i.test(kind) ? 'gewerbe' : 'grund'; v = clamp(Math.round(+v), 0, 30); if (S.tax[kind] === v) return v; S.tax[kind] = v; stat('taxSet'); baseAll(); /* TEMPO */ emit('event', { type: 'tax', kind, v }); return v; }

// ---------- Stimmung, Herz des Tals, Ansehen, Stadtstufe ----------
// TEMPO: Stimmungs-Grundwert aller Bewohner neu – wer nahe an der Änderung (Feld-Rechteck A) wohnt sofort, alle übrigen danach in Häppchen (VIEW.idle, je Bild ≤ ~6 ms).
// Ohne Ansicht (Node/Prüfskripte) wie früher am Stück. Speichern rechnet den Rest vorher (baseFlush).
let baseQ = null;
// TEMPO: Stapel für people.newDay – gültig, solange Gebäude (Art, Stufe, Lage, zu/leer, Personal) und Wohnungen/Autos/Stellen der Leute gleich sind (Prüfsumme je Person, billig)
let DQB = null, hireN = 0;
function daySig() { return S.tick + ':' + occVer + ':' + S.b.length + ':' + S.people.length + ':' + hireN; }   // TEMPO: billig – gilt höchstens einen Spiel-Tick (≈ 2 s), bei Bau/Abriss/Zu-/Wegzug/Stellenvergabe sofort neu
function dayBat(fn) { if (BAT) return fn(); const sg = daySig(); if (!DQB || DQB.sg !== sg || DQB.day !== S.day) DQB = { sg, day: S.day, bat: { cov: {}, fan: null, fun: null, food: undefined, un: new Map() } }; BAT = DQB.bat; try { return fn(); } finally { BAT = null; } }
function baseAll(A) {
  const V0 = V(); if (!V0 || !V0.idle || !S.people.length) { batch(() => { for (const p of S.people) p.base = moodBase(p); }); baseQ = null; return; }
  if (A) { const cx = (A[0] + A[2]) / 2, cy = (A[1] + A[3]) / 2, rr = 8 + (A[2] - A[0] + A[3] - A[1]) / 2; batch(() => { for (const p of S.people) { const h = bOf(p.home); if (h && Math.abs(h.x - cx) + Math.abs(h.y - cy) <= rr) p.base = moodBase(p); } }); }
  const ids = S.people.map(p => p.id); if (baseQ) { baseQ.ids = ids; baseQ.i = 0; return; }
  baseQ = { ids, i: 0 };
  V0.idle(ms => { if (!baseQ) return false; const t0 = performance.now(); batch(() => { while (baseQ.i < baseQ.ids.length && performance.now() - t0 < ms) { const p = personById(baseQ.ids[baseQ.i++]); if (p) p.base = moodBase(p); } }); if (baseQ.i < baseQ.ids.length) return true; baseQ = null; return false; }, 'baseAll');
}
function baseFlush() { if (!baseQ) return; batch(() => { while (baseQ.i < baseQ.ids.length) { const p = personById(baseQ.ids[baseQ.i++]); if (p) p.base = moodBase(p); } }); baseQ = null; }
const boxOf = b => { const d = DB(b); return [b.x, b.y, b.x + (d.w || 1) - 1, b.y + (d.h || 1) - 1]; };
function moodBase(p) {
  const h = bOf(p.home); let v = -2.1 + Math.min(1.5, S.ansehen / 120) + (h ? wohnwert(h) + fanScore(p, h) - rentUnmut(h) * 4 + (DB(h).miete && !h.eigen && rentLv(h) === 0 ? 0.4 : 0) : -2);
  if (h) { v += SIT_MOOD[wohnSit(p).id] || 0; v += famBonus(p, h); }
  if (h && h.traum) v += 0.6;   // 31-WUNSCH: Haus steht am Wunschplatz
  if (h && h.keinWeg) v -= 1;   // WEG: Haus hat den Anschluss verloren (mild, nie schließen)
  v += p.wegM || 0;   // WEG2: Arbeitsweg (0 … −2), in people.js je Tag gemerkt
  if (p.role === 'erwachsen') v += p.job ? 0.5 : -1.5;
  if (p.pacht) { const pb = bOf(p.pacht); if (pb && !pb.eigen) v += [0.5, 0, -1][pachtLv(pb)]; }   // 31-PACHT
  v -= (S.tax.grund - 10) * 0.09; if (p.job) { const jb = bOf(p.job); if (jb && DB(jb).gewinn) v -= (S.tax.gewerbe - 15) * 0.05; }
  let fun = 0; const seen = {};
  if (BAT) { const L = BAT.fun || (BAT.fun = S.b.filter(b => !b.closed && b.betrieb !== 'leer' && DB(b).tags).map(b => [b.t, DB(b).tags])); for (const [bt, tags] of L) { if (seen[bt]) continue; if (tags.some(tg => p.interests.includes(tg))) { seen[bt] = 1; fun += 0.45; } } }   // TEMPO
  else for (const b of S.b) { const d = DB(b); if (b.closed || b.betrieb === 'leer' || seen[b.t] || !d.tags) continue; if (d.tags.some(tg => p.interests.includes(tg))) { seen[b.t] = 1; fun += 0.45; } }
  v += Math.min(1.3, fun);
  if (BAT ? (BAT.food === undefined ? (BAT.food = S.b.some(b => DB(b).food && !b.closed && b.betrieb !== 'leer')) : BAT.food) === false : !S.b.some(b => DB(b).food && !b.closed && b.betrieb !== 'leer')) v -= 0.6;
  v += p.form * 0.5 + (p.glow > 0 ? 1.5 : 0) + p.fav / 50 + (p.zielOk ? 0.8 : 0) - Math.max(0, p.stress - 30) * 0.05 - (p.geld < 0 ? 1 : 0) - (S.rainT > 0 ? 0.3 : 0) + (S.festGlow > 0 ? 2 : 0);
  return clamp(v, -8, 8);
}
// Familie & Bildung: Spielplatz, Kindergarten, Schule freuen Haushalte mit Kindern (und die Kinder selbst); Feuerwehr gibt allen etwas Sicherheit
const hhKids = (p, h) => resOf(h.id).filter(o => (o.unit || 0) === (p.unit || 0) && o.age < 14);
function famBonus(p, h) { let v = coverOf('feuer', h.x, h.y) * 0.25 + coverOf('taxi', h.x, h.y) * (p.auto ? 0.05 : 0.25) + wohlBonus(p, h); const kids = hhKids(p, h); if (!kids.length) return v; v += coverOf('spiel', h.x, h.y) * 0.4; if (kids.some(k => k.age < 7)) v += coverOf('kita', h.x, h.y) * 0.4; if (kids.some(k => k.age >= 6)) v += coverOf('schule', h.x, h.y) * 0.4; return v; }
// Schule im Ort: Kinder gehen zu Fuß in die nächste Schule, in deren Reichweite sie wohnen (sonst weiter mit dem Bus)
function schoolFor(p) { if (window.SCHULEN) { const r = SCHULEN.schoolFor(p); if (r !== undefined) return r; }   /* 29-SCHULE: Altersgruppen + Plätze (js/schulen.js) */ const h = bOf(p.home); if (!h) return null; let best = null, bd = 1e9; if (BAT) { const L = BAT.sch || (BAT.sch = S.b.filter(b => DB(b).schule && !b.closed && b.staff)); for (const b of L) { const d = DB(b), dist = Math.abs(b.x - h.x) + Math.abs(b.y - h.y); if (dist <= d.cover && dist < bd) { bd = dist; best = b; } } return best; }   // TEMPO
  for (const b of S.b) { const d = DB(b); if (!d.schule || b.closed || !b.staff) continue; const dist = Math.abs(b.x - h.x) + Math.abs(b.y - h.y); if (dist <= d.cover && dist < bd) { bd = dist; best = b; } } return best; }
function bildungDay() { const ks = S.people.filter(p => p.role === 'schueler'); let n = 0, q = 0; batch(() => { for (const k of ks) { const sc = schoolFor(k); if (sc) { n++; q += (0.7 + 0.1 * (sc.lv || 1)) * (window.BILDUNG ? BILDUNG.schulF(sc) : 1); /* 29-EDU */ } } });   /* TEMPO */ S.bildung = ks.length ? Math.min(100, Math.round(q / ks.length * 100)) : 0; S.schuelerOrt = n; if (n) fame(Math.min(2, n * 0.15 * (q / n)), 'bildung'); }
function calcHerz() { if (!S.people.length) return; let s = 0; for (const p of S.people) s += clamp((p.mood + 6) / 12, 0, 1); S.herz += (clamp(s / S.people.length * 100 + (S.herzPlus || 0), 0, 100) - S.herz) * 0.2; }
function fame(v, why) { S.ansehen = Math.max(0, S.ansehen + v); if (Math.abs(v) >= 3) emit('event', { type: 'ansehen', v, why }); }
function checkStage() {
  const n = STAGE[S.stage + 1]; if (!n) return;
  const story1 = S.stage === 0 && window.STORY && !S.flags.free;   // K1 NEU (C3): in der Story macht der erste Markttag den Markt, den Moment zeigt story.js
  if (S.people.length >= n.pop && S.ansehen >= n.ans && S.flags.reno_rathaus && (story1 ? !!S.flags.mtDone : S.festN > 0)) { S.stage++; S.rights++; if (story1) { emit('event', { type: 'stage', stage: S.stage }); return; } banner(t('s_stageUp', { s: t('s_stage' + S.stage) }), '#ffd27a'); sfx('star'); const c = V() ? V().center() : [22 * T, 15 * T]; for (let i = 0; i < 30; i++) addP('spark', c[0] + (R() - 0.5) * 120, c[1] + (R() - 0.5) * 120, { z: 20, vx: (R() - 0.5) * 40, vz: R() * 40, life: 1.2, col: '#ffd27a' }); emit('event', { type: 'stage', stage: S.stage }); }
}
function expand() {
  if (S.ring >= 2) return; const c = RING_COST[S.ring];
  if (S.gold < c) return toast(t('notEnough'));
  S.gold -= c; led('s_l_land', -c); S.ring++; occVer++; pathCache.clear(); banner(t('expanded'), '#cfe8ff'); sfx('combo'); stat('expand'); fame(5);
  V() && V().changed('ring'); save(); window.ui && ui.update();
}

// ---------- Einwohner, Zuzügler-Warteschlange ----------
let pIdx = {};
const personById = id => pIdx[id] || (pIdx[id] = S.people.find(p => p.id === id)) || null;
function addPerson(p, home) { p.id = p.id || S.nextId++; p.home = home.id; pDirty(); p.loc = home.id; p.st = 'in'; if (!home.inside.includes(p.id)) home.inside.push(p.id); const d = doorOf(home); p.x = d[0] * T + 8; p.y = d[1] * T + 11; p.act = { type: 'zuhause', bid: home.id, until: S.tick + 2 + (R() * 6 | 0) }; S.people.push(p); pIdx = {}; return p; }
const freeIn = b => b.ohneWeg ? 0 : (DB(b).cap || 0) - resOf(b.id).length;   // WEG: Rohbau ohne Weg: niemand zieht ein   // TEMPO
const freeHomes = n => S.b.filter(b => DB(b).cap && !b.closed && freeIn(b) >= (n || 1));
// ---------- Haushalte und Wohnungen ----------
// Jede Wohnung (Mehrparteienhaus: d.units Stück, sonst das ganze Haus) gehört EINEM Haushalt; höchstens 3 Personen je Wohnung.
// Fremde ziehen nur als WG zusammen: lauter junge Erwachsene (18–32) mit höchstens 8 Jahren Abstand.
const UNIT_MAX = 3;
const unitsOf = b => DB(b).units || 1;
const unitCap = b => { const d = DB(b); return d.units ? Math.min(UNIT_MAX, Math.floor(d.cap / d.units)) : d.cap; };
const inUnit = (b, u) => { if (!BAT) return unitOf(b.id, u); let m = BAT.un.get(b.id); if (!m) { m = new Map(); for (const p of resOf(b.id)) { const k = p.unit || 0, l = m.get(k); if (l) l.push(p); else m.set(k, [p]); } BAT.un.set(b.id, m); } return m.get(u) || NOP; };   // TEMPO: im Stapel je Haus einmal nach Wohnung sortiert (nur lesen)
const wgOk = list => list.length <= UNIT_MAX && list.every(p => p.role === 'erwachsen' && p.age >= 18 && p.age <= 32) && Math.max(...list.map(p => p.age)) - Math.min(...list.map(p => p.age)) <= 8;
// passende Wohnung in b für die Gruppe → Wohnungs-Nummer oder -1
function unitFor(b, members) {
  const d = DB(b); if (!d.cap || b.closed) return -1; const cap = unitCap(b); if (members.length > cap) return -1;
  let wg = -1; for (let u = 0; u < unitsOf(b); u++) { const occ = inUnit(b, u); if (!occ.length) return u; if (wg < 0 && occ.length + members.length <= cap && (occ.every(o => members.some(x => x.hh && x.hh === o.hh)) || (members.length === 1 && wgOk(occ.concat(members))))) wg = u; }
  return wg;
}
const roomFor = (b, members) => unitFor(b, members) >= 0;
const freeUnits = () => { const o = []; for (const b of S.b) { if (!DB(b).cap || b.closed) continue; for (let u = 0; u < unitsOf(b); u++) if (!inUnit(b, u).length) o.push({ b, u, cap: unitCap(b) }); } return o; };
// Wohnsituation eines Menschen: super / passt / eng / not (Notlösung) – mit Grund
function wohnSit(p) {
  const b = bOf(p.home); if (!b) return { id: 'not', why: 's_ws_ohne' }; if (p.gast) return { id: 'eng', why: 's_ws_gast' }; /* 32-ABRISS */ const d = DB(b), occ = inUnit(b, p.unit || 0).filter(o => !o.gast) /* 32-ABRISS: Gäste stören die Gastgeber nicht */, cap = unitCap(b);
  const fam = hhOf(p.hh), split = !p.internat && fam.some(o => !o.internat && (o.home !== p.home || (o.unit || 0) !== (p.unit || 0))),   /* 29-MARKT C: Internatskind trennt die Familie nicht */ fremd = occ.some(o => o.hh !== p.hh) && !wgOk(occ);
  const ad = occ.filter(o => o.role !== 'schueler'), teuer = ad.length && !canAfford(occ, b);
  if (split) return { id: 'not', why: 's_ws_split' }; if (fremd) return { id: 'not', why: 's_ws_fremd' };
  if (b.t === 'wohnwagen' && occ.length > ((b.lv || 1) >= 3 ? 2 : 1)) return { id: teuer ? 'not' : 'eng', why: 's_ws_wagen' };
  if (occ.length >= cap && occ.filter(o => o.age >= 14).length >= 3 && !d.fein) return { id: 'eng', why: 's_ws_voll' };
  if (teuer) return { id: 'eng', why: 's_ws_teuer' };
  if (d.fein || wohnwert(b) > 1.2) return { id: 'super', why: d.fein ? 's_ws_fein' : 's_ws_lage' };
  return { id: 'passt', why: occ.some(o => o.hh !== p.hh) ? 's_ws_wg' : 's_ws_ok' };
}
const unitMask = b => { let k = 0; for (let u = 0; u < unitsOf(b); u++) if (inUnit(b, u).length) k |= 1 << u; return k; };
const SIT_MOOD = { super: 0.6, passt: 0, eng: -0.5, not: -1.2 };
// 31-RANG: weiche Einwohner-Bremse je Rang (keine Sperre, Story-Zuzüge nie gebremst, im Endlos-Modus aus)
//   Dorf (vor der Marktplakette, stage 0): ab 30 = K1-Ziel · Markt (bis Aufgabe „kleinstadt“ in K2): ab 140 = Ziel 130 + Puffer für Schule/Bank
//   Kleinstadt (bis Aufgabe „mittelstadt“ in K3): ab 320 = Ziel 300 + Puffer für Hotel/Bahnhof · danach (Stadt/Endlos) keine Bremse
const ZB_LIM = { dorf: 30, markt: 140, klein: 320 };
function zuzugBremse() {
  const F = S.flags || {}, St = S.story || {}, k2 = St.k2 && St.k2.done || {}, k3 = St.k3 && St.k3.done || {};
  if (F.k3end || k3.mittelstadt) return null;
  const key = S.stage < 1 ? 'dorf' : (!k2.kleinstadt && !F.k2end && (+F.kapitel || 1) < 3) ? 'markt' : 'klein';
  return S.people.length >= ZB_LIM[key] ? { key, lim: ZB_LIM[key] } : null;
}
const ZUZUG_ALLEIN = 0.85;   /* LW3-9: Anteil der Paare ohne Kinder mit einem „gern allein“-Mitglied, das stattdessen allein kommt */
function newApplicant(force) {
  const Pm = P(); let members;
  const mg = !force && S.mainsLeft && S.mainsLeft.length ? S.mainsLeft.shift() : null;   // zuerst steigen die Hauptfiguren aus dem Bus
  if (!force && !mg && zuzugBremse() && R() >= 0.25) return null;   // 31-RANG: weiche Bremse – über dem Rang-Ziel kommt nur noch jeder 4. Bus voll (Story-/Hauptfiguren nie)
  if (mg) { const MS = (window.STORY && STORY.mains) || [], all = S.people.concat(...S.queue.map(q => q.members)); members = mg.map(k => { const p = Pm.create(Object.assign({}, MS.find(x => x.key === k)), all); all.push(p); p.main = 1; return p; }); for (const x of members) x.geld = Math.max(x.geld || 0, 120); }
  else { members = Pm.family(); const kg = S.b.filter(b => b.t === 'kindergarten' && !b.closed && b.staff).length, fq = window.BILDUNG ? BILDUNG.famChance(kg) : kg ? 0.3 + 0.1 * Math.min(3, kg) : 0; /* 29-EDU: Lage Familien-Häuser/Kindergarten = Faktor */ if (fq && !force) for (let k = 0; k < 3 && !members.some(m => m.age < 14) && R() < fq; k++) members = Pm.family(); }   /* Kindergarten im Ort: mehr Familien mit Kindern steigen aus dem Bus */
  if (!mg && !force && window.NETZ && NETZ.allein && members.length === 2 && members.every(m => m.age >= 18 && m.age < 65)) { const al = members.find(m => NETZ.allein(m)); if (al && R() < ZUZUG_ALLEIN) { members = [al]; al.single = true; } }   /* LW3-9: wer gern allein ist, zieht meist allein her (statt als Paar) – mehr Singles ab 25 */
  for (const m of members) m.id = S.nextId++; Pm.bond(members, 60);
  const a = members[0], arch = Pm.ARCH[a.arch]; let wish;
  // Steht ein Laden leer, kommen eher passende Unternehmer (mit Erspartem und dem Ziel „eigener Laden“)
  const leer = (S.sucht || []).filter(x => !S.queue.some(q => q.lease === x) && (!window.ZL || ZL.fremdOk(x)));   /* 32-ZIEL: Einheimische 6 Tage Vorrang */
  const inv = typeof force === 'string' && force.indexOf('invest:') === 0 ? force.slice(7) : null;
  if (inv && BDEF[inv]) { a.role = a.role === 'rentner' ? a.role : 'erwachsen'; a.invest = inv; a.ziel = 'laden'; a.geld = Math.max(a.geld, BDEF[inv].cost + 250); a.stats.fleiss = Math.max(a.stats.fleiss, 6); wish = 'laeden'; }
  else if (force === 'laden' || (leer.length && a.role === 'erwachsen' && R() < (window.WIRT ? WIRT.quote() : 0.65) /* 32-WIRT: Unternehmer-Zuzug 35 % */)) { const tp = leer[0] || 'kiosk'; a.ziel = 'laden'; a.wantLease = tp; a.geld = Math.max(a.geld, (window.WOHL ? 10 : 1) * (BDEF[tp].cost * 0.04 + 60 + R() * 80));   /* WOHL: alte Skala ×10 */ a.stats.fleiss = Math.max(a.stats.fleiss, 6); wish = 'laden'; }
  else wish = arch.land ? 'land' : a.role === 'rentner' ? pick(['ruhe', 'laeden', 'park']) : members.length > 2 ? pick(['park', 'ruhe', 'laeden']) : a.inc >= 4 ? pick(['ruhe', 'park']) : pick(['job', 'guenstig', 'laeden']);
  if (!force && !mg && window.WIRT && WIRT.zuzugNein(members, wish)) return null;   /* 32-WIRT: Arbeitssuchende zögern, wenn viele ohne Arbeit sind */
  const q = { id: S.nextId++, members, wish, lease: a.wantLease || null, since: S.day, wait: 3 + (R() * 2 | 0) };
  const vis = S.queue.length < QVIS;
  const bs = busStop(); members.forEach((m, i) => { m.hid = 1; m.x = SPAWN[0] * T + 8; m.y = SPAWN[1] * T + 8; m.st = 'out'; m.queue = q.id; m.bus = 1; m.path = []; m.act = { type: 'warten', until: 1e9 }; }); busQ.push(q.id);
  S.queue.push(q); queueVis(); emit('event', { type: 'queue', q }); if (!force && pol().mode !== 'selbst') polApply(); return q;   // keine Meldung: die Bushaltestelle leuchtet
}
function wishOk(wish, home) {
  const e = effectsAt(home.x, home.y), near = ts => S.b.some(b => ts.includes(b.t) && !b.closed && Math.abs(b.x - home.x) + Math.abs(b.y - home.y) <= 7) || !!(window.ZETTEL && ZETTEL.nahOk && (() => { try { return ZETTEL.nahOk(home, b => ts.includes(b.t) && !b.closed, 5); } catch (e) { return false; } })());   /* 32-NAH2: Stadtbus zählt auch beim Einzug */
  switch (wish) {
    case 'land': return !!DB(home).natur && e.laerm < 0.8;
    case 'laeden': return near(['kiosk', 'gemischt', 'baeckerei', 'cafe', 'videothek', 'farmstand', 'florist', 'pharmacy', 'diner']);
    case 'ruhe': return e.laerm < 0.4 && e.abgas < 0.3;
    case 'park': return near(['park', 'minigolf', 'square', 'lido']) || !!flSpotNear('park', home.x, home.y, 8);   // FLAECHE
    case 'guenstig': return (DB(home).miete || 0) * (home.mf || 1) <= 15;
    case 'job': return S.b.some(b => DB(b).jobs && !b.closed && b.betrieb !== 'leer' && b.staff < DB(b).jobs);
    case 'laden': return S.b.some(b => b.betrieb === 'leer' && !b.closed);
  }
  return false;
}
// Prüfung für die Auswahl: passt das Haus? { ok, why } – why: 'room' | 'money' | 'want'
function homeCheck(qid, homeId) { const q = S.queue.find(x => x.id === qid), b = bOf(homeId); if (!q || !b || !DB(b).cap || b.closed) return { ok: false, why: 'room' }; if (!roomFor(b, q.members)) return { ok: false, why: 'room' }; if (!canAfford(q.members, b)) return { ok: false, why: 'money' }; if (!wantsHome(q.members, b)) return { ok: false, why: 'want' }; return { ok: true, wish: wishOk(q.wish, b) }; }
function acceptImmigrant(qid, homeId, quiet) {
  const q = S.queue.find(x => x.id === qid), home = bOf(homeId); if (!q || !home) return false;
  if (window.DEMO && !DEMO.room(q.members.length)) return false;   // DEMO: Einwohner-Deckel 130 (Hinweis kommt von DEMO)
  const ck = homeCheck(qid, homeId); if (!ck.ok) { if (!quiet) { toast(t('s_no_' + ck.why, { n: q.members[0].first })); for (const m of q.members) P().bubble(m, 'naja', true); } return false; }
  return doMoveIn(q, home, ck.wish, quiet);
}
function doMoveIn(q, home, ok, quiet) {
  { const hhId = q.hh || q.id, un = Math.max(0, unitFor(home, q.members)); for (const m of q.members) { m.hh = hhId; m.unit = un; } pDirty(); }
  S.queue = S.queue.filter(x => x !== q);
  const d = doorOf(home);
  for (const m of q.members) { const from = [(m.x / T) | 0, ((m.y - 3) / T) | 0]; delete m.queue; delete m.hid; m.home = home.id; S.people.push(m); pDirty(); m.loc = 0; m.st = 'walk'; m.path = pathFor(from[0], from[1], d[0], d[1]) || []; m.act = { type: 'weg', bid: home.id, then: { type: 'zuhause', bid: home.id, dur: 4 }, until: S.tick + 30 }; m.mood = ok ? 3 : 0; m.glow = ok ? 3 : 0; m.fav = ok ? 20 : 5; P().mem(m, 'einzug', { t: home.t, ok: ok ? 1 : 0 }); P().init(m); P().bubble(m, ok ? 'lachen' : 'nett', true); }
  if (DB(home).units) V() && V().changed('b', home);   // Fensterlicht der neu bewohnten Wohnung
  pIdx = {}; P().seedRelations(resOf(home.id).slice()); for (const m of q.members) m.base = moodBase(m);
  fame(ok ? 4 : 1); stat('accepted'); if (ok) stat('wishOk'); hire(); leaseDay(); queueVis(); if (!quiet) { toast(t('s_movedIn', { n: q.members.length > 1 ? t('s_fam', { n: q.members[0].last }) : P().name(q.members[0]) }), true); sfx('star'); }
  emit('event', { type: 'movein', members: q.members, home, ok }); return true;
}
function rejectImmigrant(qid, quiet) { const q = S.queue.find(x => x.id === qid); if (!q) return; S.queue = S.queue.filter(x => x !== q); queueVis(); if (!quiet) fame(-1); emit('event', { type: 'queueLeft', q }); }
const QVIS = 4, QMAX = 40;   // sichtbar wartende Gruppen / höchstens wartende Gruppen (der Rest wartet „im Wartehäuschen“ als Zahl)
function queueVis() { S.queue.forEach((q, i) => { for (const m of q.members) { if (m.bus) continue; const h = i >= QVIS ? 1 : 0; if (m.hid && !h) { const sp = standSpot(busStop(), i * 3 + q.members.indexOf(m)); m.x = sp[0]; m.y = sp[1]; m.path = []; } m.hid = h; } }); }
// Zuzügler warten, bis der Spieler entscheidet (niemand verschwindet nach einer Frist)
// ---------- Zuzugs-Politik (Rathaus): selbst auswählen · mit Regeln · offene Tür ----------
const polDef = () => ({ mode: 'selbst', life: { familie: 1, paar: 1, single: 1, rentner: 1, jugend: 1 }, noRisk: 0 });
const pol = () => S.zuzug || (S.zuzug = polDef());
const polMatch = q => { const z = pol(); return z.mode === 'offen' || (z.mode === 'regeln' && z.life[lifeOf(q)] && !(z.noRisk && q.members.some(risky))); };
function polApply() {   // automatisch aufnehmen, was die Politik erlaubt (nur wenn Wohnraum da ist; sonst bleiben sie auf der kleinen Warteliste)
  const z = pol(); if (z.mode === 'selbst' || (window.STORY && !S.story.done.zuzug)) return 0; let n = 0;
  for (const q of S.queue.filter(x => !x.ok)) { if (!polMatch(q)) continue; const k = q.members.length; if (settle(q, true)) { n += k; stat('autoIn'); } }
  if (n) { toast(t(n === 1 ? 's_ar_moved1' : 's_ar_moved', { n }), true); sfx('star'); } return n;
}
function polHint() { const z = pol(); if (z.mode === 'selbst') return ''; const caps = freeUnits().map(f => f.cap), big = Math.max(0, ...caps); const stuck = S.queue.filter(q => !q.ok && polMatch(q) && !S.b.some(b => roomFor(b, q.members))); if (stuck.length) { const need = Math.min(UNIT_MAX, Math.max(...stuck.map(q => q.members.length))); return t('s_zp_stuck', { n: stuck.length, k: need }); } if (z.mode === 'regeln' && z.life.familie && !z.life.paar && !z.life.single && !z.life.rentner && !z.life.jugend && big < 3) return t('s_zp_needFam'); if (!caps.length) return t('s_zp_noRoom'); return ''; }
function setPolicy(o) { const z = pol(); if (o.mode) z.mode = o.mode; if (o.life) Object.assign(z.life, o.life); if (o.noRisk != null) z.noRisk = o.noRisk ? 1 : 0; stat('policySet'); if (z.mode === 'offen' && o.mode) polApply(); emit('event', { type: 'policy', z }); return z; }   // Regeln greifen erst beim nächsten Bus – so kann man sie in Ruhe einstellen
function queueDay() { /* 34-KREATIV */ if (KRA()) return;   /* Einzug macht kreativ.js */
  placeWaiting(true); polApply();
  // Wer nicht zur Politik passt oder sehr lange wartet, zieht still weiter (nie Hauptfiguren, nie im Tutorial)
  if (!(window.STORY && !S.story.done.zuzug)) for (const q of S.queue.filter(x => !x.ok && !x.members.some(p => p.main))) { const old = S.day - q.since, z = pol(); if ((z.mode === 'regeln' && !polMatch(q) && old >= 2) || old >= 8) { rejectImmigrant(q.id, true); stat('movedOn'); } }
  // Neue kommen nur, wenn Wohnraum frei ist – plus eine kleine Warteliste (ca. 10 % der Einwohner, mindestens 3 Gruppen)
  if (S.story && (S.story.done.zuzug || S.flags.free) && !freeUnits().length && S.queue.length >= Math.max(3, Math.ceil(S.people.length * 0.1))) return;
  if (window.DEMO && DEMO.capped()) return;   // DEMO: ab 130 Einwohnern kommen keine neuen Zuzügler
  if (S.queue.length >= QMAX || S.day < 1 || (window.STORY && !S.flags.free && !S.story.done.wohnen)) return;   // K1 NEU (A12): Zuzug nach dem ersten Wohnhaus   // Freies Spiel: Zuzug ohne Story-Freischaltung   // erst Bauen üben, dann kommen die ersten Leute
  const pr = clamp(0.5 + S.ansehen / 220 + (S.herz - 50) / 110 - (S.tax.grund - 10) * 0.03 + (S.stage === 0 ? 0.15 : 0) + 0.04 * (DB(busStop() || { t: 'bushalt' }).zuzug || 0), 0.12, 0.95);   // im Dorf kommen etwas eher Leute
  if (S.queue.filter(q => !q.ok).length < 6) newApplicant();
  if (S.stage === 0 && S.people.length < 30 && !S.flags.free && (+(S.flags.kapitel || 1)) <= 1 && freeUnits().length >= 1) { newApplicant(); if (freeUnits().length >= 3 && S.people.length < 24) newApplicant(); }   // K1-BAL2: sanft schneller (Ziel 30 Einw. ≤ Spielminute 22, Kapitel-Ende 20–30)   // K1-BAL: Dorf in Kapitel 1 füllt sich etwas schneller, ohne Zufall (1 Tag = 5 Spielminuten) (Ziel 30 Einwohner ≤ Spielminute 22)
  if (S.ansehen > 60 || R() < pr * 0.6) newApplicant();
  if (S.ansehen > 60 && R() < pr * 0.4) newApplicant();
  if (S.ansehen > 150 && R() < pr * 0.3) newApplicant();
}
// ---------- Ankunfts-Übersicht: Gruppen mit Prozent, Filter, ganze Gruppen annehmen/ablehnen ----------
const risky = p => p.traits.some(x => x === 'rebell' || x === 'reizbar' || x === 'draufgaenger') || p.stats.ordnung <= 2;
const lifeOf = q => { const a = q.members[0]; return q.members.some(m => m.role === 'schueler') ? 'familie' : a.role === 'rentner' ? 'rentner' : a.age < 26 ? 'jugend' : q.members.length > 1 ? 'paar' : 'single'; };
const SCENE = { gothic: 1, nachtschwaermer: 1, arcadekid: 1, wohlhabend: 1 };
const archOf = m => m.age < 12 ? 'kind' : m.arch;                                   // Kinder sind „Kind“, nicht Gothic/Arcade-Kid
const jobArch = m => m.age >= 18 && m.role !== 'rentner' && m.arch !== 'rentner' && !SCENE[m.arch] ? m.arch : null;
const sceneArch = m => m.age >= 12 && SCENE[m.arch] ? m.arch : null;
function qMatch(q, f) {
  if (!f) return true;
  if (f.arch && !q.members.some(m => jobArch(m) === f.arch)) return false;
  if (f.scene && !q.members.some(m => sceneArch(m) === f.scene)) return false;
  if (f.life && lifeOf(q) !== f.life) return false;
  if (f.interest && !q.members.some(m => m.interests.includes(f.interest))) return false;
  if (f.wish && q.wish !== f.wish) return false;
  if (f.risk === 'ruhig' && q.members.some(risky)) return false;
  if (f.risk === 'unruhig' && !q.members.some(risky)) return false;
  return true;
}
function bestHome(q) { let best = null, bs = -1e9; for (const b of freeHomes(1)) { const ck = homeCheck(q.id, b.id); if (!ck.ok) continue; const sc = (ck.wish ? 10 : 0) + wohnwert(b) - (window.WOHL ? wmP(hhK(q.members), q.members.some(einfach)) * Math.max(0, Math.min(3, mietQ(q.members, b)) - 0.2) * 4 : (DB(b).miete || 0) * 0.02) - (freeIn(b) - q.members.length) * 0.5;   /* 29-MARKT: Zuzügler nach Geld */ if (sc > bs) { bs = sc; best = b; } } return best; }
function arrivalStats(f) {
  const open = S.queue.filter(q => !q.ok), wait = S.queue.filter(q => q.ok), cnt = l => l.reduce((n, q) => n + q.members.length, 0), tot = cnt(open) || 1;
  const tally = (key, names) => { const o = {}; for (const q of open) { const ks = key(q); for (const k of new Set(ks)) o[k] = (o[k] || 0) + q.members.filter(m => names.per ? names.per(m, k) : true).length; } return Object.keys(o).map(k => ({ id: k, name: names.t(k), n: o[k], pct: Math.round(o[k] / tot * 100) })).sort((a, b) => b.n - a.n); };
  const sel = open.filter(q => qMatch(q, f)), sav = open.map(q => q.members.reduce((s, m) => s + Math.max(0, m.geld), 0)), rk = open.reduce((n, q) => n + q.members.filter(risky).length, 0);
  // „passt in freie Wohnungen“: Probe-Belegung, jede Wohnung nur einmal vergeben
  const caps = freeUnits().map(f => f.cap).sort((a, b) => a - b); let fit = 0, fitG = 0; const takeU = n => { const i = caps.findIndex(c => c >= n); if (i < 0) return false; caps.splice(i, 1); return true; }; for (const q of wait) takeU(Math.min(UNIT_MAX, q.members.length)); for (const q of sel) { const n = q.members.length; if (n <= UNIT_MAX ? takeU(n) : (caps.length >= Math.ceil(n / UNIT_MAX) && (caps.splice(0, Math.ceil(n / UNIT_MAX)), true))) { fit += n; fitG++; } }
  return { people: cnt(open), groups: open.length, waiting: cnt(wait), waitingGroups: wait.length, beds: freeUnits().length,
    sel: { people: cnt(sel), groups: sel.length, fit, fitGroups: fitG, ids: sel.map(q => q.id) },
    cats: { arch: tally(q => q.members.map(jobArch).filter(Boolean), { t: k => t('s_arch_' + k), per: (m, k) => jobArch(m) === k }), life: tally(q => [lifeOf(q)], { t: k => t('s_life_' + k) }), scene: tally(q => q.members.map(sceneArch).filter(Boolean), { t: k => t('s_arch_' + k), per: (m, k) => sceneArch(m) === k }),
      interest: tally(q => [].concat(...q.members.map(m => m.interests)), { t: k => t('s_i_' + k), per: (m, k) => m.interests.includes(k) }).slice(0, 8), wish: tally(q => [q.wish], { t: k => t('s_qwk_' + k) }),
      risk: !open.length ? [] : [{ id: 'ruhig', name: t('s_risk_ruhig'), n: cnt(open) - rk, pct: Math.round((cnt(open) - rk) / tot * 100) }, { id: 'unruhig', name: t('s_risk_unruhig'), n: rk, pct: Math.round(rk / tot * 100) }] },
    savings: sav.length ? { min: Math.round(Math.min(...sav)), max: Math.round(Math.max(...sav)), avg: Math.round(sav.reduce((a, b) => a + b, 0) / sav.length) } : null,
    list: sel.map(q => ({ id: q.id, n: q.members.length, name: q.members.length > 1 ? t('s_fam', { n: q.members[0].last }) : P().name(q.members[0]), who: q.members.map(m => m.first + ' (' + m.age + ', ' + t('s_arch_' + archOf(m)) + ')').join(' · '), life: t('s_life_' + lifeOf(q)), wish: t('s_qw_' + q.wish, { b: q.lease ? nm(q.lease) : '' }), savings: Math.round(q.members.reduce((s, m) => s + Math.max(0, m.geld), 0)), risk: q.members.some(risky), fits: !!bestHome(q) || freeUnits().length >= Math.ceil(q.members.length / UNIT_MAX), look: P().lookNow(q.members[0]), pid: q.members[0].id })),
    waitList: wait.map(q => ({ id: q.id, n: q.members.length, name: q.members.length > 1 ? t('s_fam', { n: q.members[0].last }) : P().name(q.members[0]) })) };
}
// Einzelne Gruppe annehmen: passendes Zuhause automatisch; ohne freie Wohnung → Warteliste („brauchen Wohnraum“)
function settle(q, quiet) {
  if (window.DEMO && !DEMO.room(q.members.length)) return false;   // DEMO: Einwohner-Deckel 130
  const n = q.members.length, b = bestHome(q); if (b) return acceptImmigrant(q.id, b.id, quiet);
  // 2) irgendeine freie Wohnung, in die der ganze Haushalt passt (der Spieler hat zugesagt – Wunsch/Miete drücken dann nur die Stimmung)
  const one = S.b.filter(x => roomFor(x, q.members) && (!DB(x).zg || wantsHome(q.members, x))).sort((x, y) => (unitCap(x) - n) - (unitCap(y) - n) || wohnwert(y) - wohnwert(x))[0]; if (one) return doMoveIn(q, one, false, quiet);
  // 3) Notlösung: auf mehrere freie Wohnungen nahe beieinander aufteilen; in jeder wohnt mindestens ein Erwachsener
  const free = freeUnits().filter(f => !DB(f.b).zg || wantsHome(q.members, f.b)); if (!free.length) return false;   // Zielgruppen-Häuser (Studenten/Senioren) nur für die passende Gruppe
  const first = free[0].b, order = free.slice().sort((x, y) => (Math.abs(x.b.x - first.x) + Math.abs(x.b.y - first.y)) - (Math.abs(y.b.x - first.x) + Math.abs(y.b.y - first.y)));
  const adults = q.members.filter(p => p.role !== 'schueler'), kids = q.members.filter(p => p.role === 'schueler'), parts = [];
  for (const f of order) { if (!adults.length) break; let room = f.cap; const part = [adults.shift()]; room--; while (room > 0 && kids.length) { part.push(kids.shift()); room--; } while (room > 0 && adults.length > (kids.length ? 1 : 0)) { part.push(adults.shift()); room--; } parts.push([f.b, part]); if (!kids.length && !adults.length) break; }
  if (kids.length || adults.length) return false;
  S.queue = S.queue.filter(x => x !== q);
  for (const [h, part] of parts) { const q2 = { id: S.nextId++, hh: q.id, members: part, wish: q.wish, lease: part.includes(q.members[0]) ? q.lease : null, since: q.since, ok: 1 }; for (const p of part) p.queue = q2.id; S.queue.push(q2); doMoveIn(q2, h, false, true); }
  stat('split'); if (!quiet) toast(t('s_ar_split', { n: q.members.length > 1 ? t('s_fam', { n: q.members[0].last }) : P().name(q.members[0]), k: parts.length }), true);
  return true;
}
/* 34-KREATIV: Haushalt ohne Antrag direkt in eine freie Wohnung setzen (kein Bus, keine Prüfung der ganzen Stadt je Haushalt) → Anzahl Personen; frei = Liste aus freeUnits(), wird verkleinert */
function setzeLeute(frei) {
  if (!KRA() || !frei.length) return 0; const maxc = Math.max(...frei.map(f => f.cap));
  for (let k = 0; k < 8; k++) { const q = newApplicant(true); if (!q) return 0; S.queue = S.queue.filter(x => x !== q); { const i = busQ.indexOf(q.id); if (i >= 0) busQ.splice(i, 1); }
    const n = q.members.length; if (n > maxc) continue; const c = frei.filter(f => f.cap >= n && !(KREATIV.selbst && f.b.wegW) && (!DB(f.b).zg && !['studentenheim', 'seniorenheim'].includes(f.b.t) || wantsHome(q.members, f.b))).sort((a, b) => a.cap - b.cap); if (!c.length) continue;
    const f = c[Math.floor(R() * c.filter(x => x.cap === c[0].cap).length)], h = f.b, d = doorOf(h); frei.splice(frei.indexOf(f), 1);
    for (const m of q.members) { delete m.queue; delete m.hid; delete m.bus; m.hh = q.id; m.unit = f.u; m.home = h.id; m.loc = h.id; m.st = 'in'; m.path = []; m.x = d[0] * T + 8; m.y = d[1] * T + 11; m.act = { type: 'zuhause', bid: h.id, until: S.tick + 2 + ((R() * 8) | 0) }; if (!h.inside.includes(m.id)) h.inside.push(m.id); S.people.push(m); m.mood = 2; m.fav = 10; P().mem(m, 'einzug', { t: h.t, ok: 1 }); P().init(m); }
    pDirty(); pIdx = {}; P().seedRelations(q.members.slice()); for (const m of q.members) m.base = moodBase(m); if (DB(h).units) V() && V().changed('b', h); emit('event', { type: 'movein', members: q.members, home: h, ok: 1 }); return n; }
  return 0;
}
function acceptQueue(qid, quiet) { const q = S.queue.find(x => x.id === qid); if (!q) return 0; if (settle(q, quiet)) return 1; q.ok = 1; stat('waitlisted'); return 2; }
function acceptGroup(f, onlyFit) { let moved = 0, waiting = 0; for (const q of S.queue.filter(q => !q.ok && qMatch(q, f))) { if (onlyFit && freeUnits().length < Math.ceil(q.members.length / UNIT_MAX)) continue; const r = acceptQueue(q.id, true); if (r === 1) moved += q.members.length; else if (r === 2) waiting += q.members.length; } if (moved) { sfx('star'); toast(t(moved === 1 ? 's_ar_moved1' : 's_ar_moved', { n: moved }), true); } emit('event', { type: 'arrivals', moved, waiting }); return { moved, waiting }; }
function rejectGroup(f) { let n = 0; for (const q of S.queue.filter(q => !q.ok && qMatch(q, f))) { n += q.members.length; rejectImmigrant(q.id, true); } queueVis(); return n; }
function placeWaiting(quiet) { let n = 0; try { gastUmzug(); } catch (e) { console.warn('32-ABRISS', e); } /* 32-ABRISS: abgerissene Haushalte zuerst */ for (const q of S.queue.filter(q => q.ok).sort((a, b) => (b.lease ? 1 : 0) - (a.lease ? 1 : 0))) {   /* wer einen Laden übernehmen will (z. B. der Bäcker), bekommt zuerst eine Wohnung */ const k = q.members.length; if (settle(q, true)) n += k; } if (n && !quiet) toast(t(n === 1 ? 's_ar_moved1' : 's_ar_moved', { n }), true); return n; }
// kleine Wünsche der Bewohner (höchstens 3 offen)
function wishDay() {
  S.wishes = S.wishes.filter(w => S.day - w.day <= 12 && personById(w.pid));
  if (S.wishes.length >= 3 || S.day < 2 || R() > 0.45) return;
  const c = S.people.filter(p => !S.wishes.some(w => w.pid === p.id) && bOf(p.home)); if (!c.length) return;
  const p = pick(c), h = bOf(p.home), list = (P().ARCH[p.arch].wish || []).filter(k => BDEF[k] && BDEF[k].tier <= S.stage && !(window.LEITER && LEITER.zu(k)) /* 69-LEITER: nichts Gesperrtes wünschen */ && !wishHave(k, h));   // WUNSCH: was in Reichweite schon steht (auch Park-Flächen), wird nicht gewünscht
  if (!list.length) return;
  const w = { id: S.nextId++, pid: p.id, t: pick(list), day: S.day }; S.wishes.push(w); p.wish = w.t; P().bubble(p, 'idee', true);
  emit('event', { type: 'wish', w, p });   // POSTZURUECK: Wünsche kommen nie als Brief, nur aufs Wunschbrett (S.wishes)
}
// ---------- Rathaus-Postfach: Briefe, Anträge, Wünsche, Infos gesammelt statt Unterbrechungen ----------
const POST_ORDER = { story: 0, antrag: 1, wunsch: 2, info: 3 };
function postAdd(it) { /* 34-KREATIV */ if (KRA()) return Object.assign({ id: S.nextId++, day: S.day, read: 1, kind: 'info' }, it);   /* keine Briefe */ S.post = S.post || []; const o = Object.assign({ id: S.nextId++, day: S.day, read: 0, kind: 'info' }, it); S.post.push(o); if (S.post.length > 40) { const i = S.post.findIndex(x => x.read); S.post.splice(i >= 0 ? i : 0, 1); } emit('event', { type: 'post', item: o }); return o; }
// POSTZURUECK: Postfach-Reihenfolge 0 = wichtig (Frist/Entscheidung), 1 = Frage mit Antwort, 2 = Info/erledigt; je Gruppe das Neueste oben
function postErl(it) { if (!it) return 1; if (it.done || it.helped || it.gone || it.erl) return 1;
  if (it.ent) { const E = window.ENTSCH && ENTSCH.state; if (!E) return 0; const r = (E.offen || []).find(x => x.id === it.id); return !r || r.done ? 1 : 0; }
  if (it.sl) { const A = S.sl && S.sl.ant; if (!A) return 0; const r = A.find(x => x.id === it.id); return !r || r.done ? 1 : 0; }
  if (it.tal) { const A = S.tal && S.tal.antr; if (!A) return 0; return A.some(x => x.id === it.tal) ? 0 : 1; }
  return 0; }
function postGrp(it) { if (postErl(it)) return 2; if (it.kind === 'story') return it.read && !it.k2start ? 2 : 0;
  if (it.kind === 'antrag') return it.bau || it.gruend || it.firma || it.ent || it.sl || it.kredit || it.b33 /* 33-BALL: Anfrage mit Frist */ ? 0 : 1; return 2; }
function postMig() { if (S.post && S.post.some(x => x.kind === 'wunsch')) S.post = S.post.filter(x => x.kind !== 'wunsch'); }   // alte Stände: Wunsch-Briefe weg (der Wunsch selbst steht in S.wishes → Wunschbrett)
function postList() { postMig(); return (S.post || []).filter(x => !(x.done && (x.bau || x.gruend || x.bauA)))   /* BAUANTRAG */.map(x => [postGrp(x), x]).sort((a, b) => (a[0] - b[0]) || (b[1].day - a[1].day) || (b[1].id - a[1].id)).map(x => x[1]); }
function postInfosRead() { let n = 0; for (const x of S.post || []) if (!x.read && postGrp(x) === 2) { x.read = 1; n++; } return n; }   // POSTZURUECK: „Alle Infos gelesen“ – Entscheidungen bleiben offen
function postRead(id) { const it = (S.post || []).find(x => x.id === id); if (it) it.read = 1; return it; }
// Wunschbrett: Wünsche nach Gebäude gebündelt – ausdrückliche Wünsche (S.wishes) + Interessen, für die es noch keinen Ort gibt
function wishBoard() {
  const openTag = {}, built = {}; for (const b of S.b) { const d = DB(b); built[b.t] = 1; if (!b.closed && b.betrieb !== 'leer' && d.tags) for (const tg of d.tags) openTag[tg] = 1; }
  if (flOn()) for (const k in BDEF) { const d = BDEF[k]; if (d.fl && !d.hidden && FLAECHE.liste(d.fl).length) { built[k] = 1; for (const tg of d.tags || []) openTag[tg] = 1; } }   // WUNSCH: Flächen (Park) zählen wie Gebäude
  const abt = {}; if (window.KRAFT34) for (const k of KRAFT34.typen()) abt[k] = 1;   /* 34-KRAFT: Kaufhaus-Abteilungen – nach dieser Laden-Art fragt niemand mehr (Wunsch-Arbeit bleibt) */
  const cand = Object.keys(BDEF).filter(k => { const d = BDEF[k]; return d.tags && d.cost && !d.fixed && !d.altBau && !built[k] && !abt[k] && !(window.LEITER ? LEITER.zu(k) : d.need && d.need.pop && S.people.length < d.need.pop) /* 69-LEITER */; });   /* WELLE 1: noch gesperrte (Einwohnerzahl) nicht wünschen */
  const rows = {}; const add = (k, p, why, strong) => { const r = rows[k] || (rows[k] = { t: k, people: [], why: {}, strong: 0, far: [] }); if (!r.people.includes(p)) r.people.push(p); if (why) r.why[why] = (r.why[why] || 0) + 1; if (strong) r.strong++; return r; };
  for (const w of S.wishes) { const p = personById(w.pid), h = p && bOf(p.home); if (p && DB(w)) { const r = add(w.t, p, null, 1), d = h ? wishNearest(w.t, h, 1) : 1e9; if (d < 1e9 && d > wishRange(w.t)) r.far.push({ n: p.first, d: Math.round(d) }); } }   // WUNSCH: gibt es das schon, nur zu weit weg?
  for (const p of S.people) { if (p.age < 6) continue; for (const tg of p.interests) { if (openTag[tg]) continue; const k = cand.filter(c => BDEF[c].tags.includes(tg)).sort((a, b) => (BDEF[a].tier - BDEF[b].tier) || (BDEF[a].cost - BDEF[b].cost))[0]; if (k) { add(k, p, tg, 0); break; } } }
  if (window.EINKAUF) try { EINKAUF.brett(add, Object.assign(abt, built)); } catch (e) { /* egal */ }   // 27B-DINGE: Dinge-Wünsche ohne passenden Laden
  if (window.LW && LW.brett) try { LW.brett(add, built); } catch (e) { /* egal */ }   // 28-STELLE: vorgemerkte Wunsch-Arbeit ohne Gebäude
  return Object.values(rows).map(r => { const d = DB(r), why = Object.keys(r.why).sort((a, b) => r.why[b] - r.why[a]).slice(0, 2), g = {}; for (const p of r.people) for (const x of groupsOf(p)) g[x] = 1; const contra = d.gegner ? S.people.filter(p => !r.people.includes(p) && groupsOf(p).some(x => d.gegner.includes(x))).length : 0;
    return { t: r.t, name: bn(r), n: r.people.length, strong: r.strong, cost: d.cost, tier: d.tier || 0, locked: (d.tier || 0) > S.stage || !!(window.LEITER && LEITER.zu(r.t)) /* 69-LEITER */, poor: S.gold < d.cost, contra,
      why: (r.strong ? t('s_wb_whyWish', { n: r.strong }) + ' ' : '') + (why.length ? t('s_wb_why', { i: why.map(x => t('s_i_' + x)).join(', ') }) : '') + (r.dg && window.EINKAUF ? (r.strong || why.length ? ' ' : '') + EINKAUF.brettZeile(r.dg) : ''),   /* 27B-DINGE */ warn: [r.far && r.far.length ? t('s_wb_far', { n: r.far[0].n, b: bn(r), d: r.far[0].d, r: wishRange(r.t) }) + ' ' + t(d.fl ? 's_wb_farFl' : 's_wb_farB', { b: bn(r) }) : '', contra ? t('s_wb_contra', { n: contra }) : ''].filter(Boolean).join(' '),
      faces: r.people.slice(0, 4).map(p => ({ id: p.id, first: p.first, look: P().lookNow(p) })) }; }).sort((a, b) => (b.strong - a.strong) || (b.n - a.n) || (a.cost - b.cost));
}
function boardReward(b) {   // gebaut, was sich Leute gewünscht haben → Freude, Ansehen
  const d = DB(b); if (!d.tags) return; let n = 0; for (const p of S.people) { if (p.wish === b.t) continue; if (p.interests.some(tg => d.tags.includes(tg)) && !S.b.some(o => o !== b && !o.closed && DB(o).tags && DB(o).tags.some(tg => p.interests.includes(tg) && d.tags.includes(tg)))) { p.mood = clamp(p.mood + 1.5, -10, 10); P().relief(p, 8); p.fav = Math.min(100, p.fav + 6); P().mem(p, 'wunsch', { t: b.t }); if (n < 4) P().bubble(p, 'lachen', true); n++; } }
  if (n) { fame(Math.min(6, 1 + n * 0.5), 'wunsch'); stat('boardWishes', n); toast(t('s_wb_done', { n, b: bn(b) }), true); }
}
let wbT = 0;
function wishBubbles(dt) { wbT += dt; if (wbT < 9) return; wbT = 0; for (const w of S.wishes) { const p = personById(w.pid); if (p && p.st !== 'in' && p.st !== 'away' && !bubbles.some(q => q.pid === p.id)) bubble(p, 'idee', false); } }
// WUNSCH: Reichweite je Art (Felder Abstand Haus-Rand → Gebäude-/Flächen-Rand); Gebäude und Flächen gleich behandelt
const wishRange = tp => { const d = BDEF[tp]; return !d ? 10 : d.fl === 'park' ? 10 : d.decor ? 5 : 10; };
const wishGap = (ax, ay, aw, ah, bx, by, bw, bh) => Math.max(0, bx - (ax + aw - 1), ax - (bx + bw - 1)) + Math.max(0, by - (ay + ah - 1), ay - (by + bh - 1));
function wishNearest(tp, h, ohneAbt) { const hd = DB(h), hw = hd.w || 1, hh = hd.h || 1; let best = 1e9;   // nächstes vorhandenes Exemplar (offen) – 1e9 = gibt es nicht
  for (const b of S.b) { if ((b.t !== tp && (ohneAbt || !abtGilt(b, tp))) || b.closed) continue; const d = DB(b), g = wishGap(h.x, h.y, hw, hh, b.x, b.y, d.w || 1, d.h || 1); if (g < best) best = g; }
  const fl = BDEF[tp] && BDEF[tp].fl; if (fl && flOn()) for (const id of FLAECHE.liste(fl)) { const g = FLAECHE.abstand(id, h.x, h.y, hw, hh); if (g < best) best = g; }
  return best; }
const abtGilt = (b, tp) => b.t === 'kaufhaus' && !!window.KRAFT34 && KRAFT34.gilt(b, tp);   /* 34-KRAFT: Kaufhaus-Abteilung zählt wie ein kleiner Laden */
const wishHave = (tp, h, ohneAbt) => wishNearest(tp, h, ohneAbt) <= wishRange(tp) || !!(window.ZETTEL && ZETTEL.nahOk && (() => { try { return ZETTEL.nahOk(h, b => (b.t === tp || (!ohneAbt && abtGilt(b, tp))) && !b.closed, wishRange(tp)); } catch (e) { return false; } })());   /* 32-NAH2: wie die Akte – Nähe-Zone r × 1,6, Stadtbus verbindet (nur großzügiger) */
// erfüllen: voll (gerade gebaut) oder klein (war schon da / beim Laden) – kein Geld, kleine Belohnung, kein doppelter Zähler
function wishGrant(w, p, small) { S.wishes = S.wishes.filter(x => x !== w); p.wish = null; if (window.LW) try { LW.onWish(p, w, small); } catch (e) { /* egal */ }   /* 27B-MENSCHEN: Erreicht-Liste */ p.glow = 3; P().mem(p, 'wunsch', { t: w.t }); P().bubble(p, 'herz', true);
  if (small) { p.fav = Math.min(100, p.fav + 8); p.mood = clamp(p.mood + 1, -10, 10); P().relief(p, 8); }
  else { p.fav = Math.min(100, p.fav + 25); p.mood = clamp(p.mood + 3, -10, 10); P().relief(p, 20); fame(4); stat('wishes'); toast(t('s_wishDone', { n: p.first, b: bn(w) })); }
  for (const it of S.post || []) if (it.kind === 'wunsch' && it.pid === p.id && !it.done) { it.done = 1; it.read = 1; }
  emit('event', { type: 'wishDone', w, p, small: !!small }); }
function wishSweep(full, later) { let n = 0, first = null; for (const w of [...S.wishes]) { const p = personById(w.pid), h = p && bOf(p.home); if (!h || !BDEF[w.t] || !wishHave(w.t, h)) continue; const abt = !!window.KRAFT34 && !wishHave(w.t, h, 1); wishGrant(w, p, !full || abt); if (abt) KRAFT34.zaehl(); /* 34-KRAFT */ n++; if (!first) first = { n: p.first, b: abt ? KRAFT34.abtName(w.t) || bn(w) : bn(w) }; }
  if (n && !full) { const m = n === 1 ? t('s_wishAuto', first) : t('s_wishAutoN', { n }); if (later) setTimeout(() => toast(m, true), 6000); else toast(m, true); } return n; }
function ghostWish(tp, x, y) { const o = []; { const bw = window.BAUANTRAG && BAUANTRAG.wunsch(tp, x, y); if (bw) o.push(bw); }   /* BAUANTRAG: Traumplatz beim Verschieben */ if (S.gruend && S.gruend.t === tp) { const g = S.gruend, p = personById(g.pid), dist = Math.abs(x - g.wx) + Math.abs(y - g.wy); if (p) o.push({ name: p.first, hx: g.wx, hy: g.wy, r: 5, ok: dist <= 5, dist }); } for (const w of S.wishes) { if (w.t !== tp) continue; const p = personById(w.pid), h = p && bOf(p.home); if (!h) continue; const hd = DB(h), dist = wishGap(h.x, h.y, hd.w || 1, hd.h || 1, x, y, BDEF[tp].w || 1, BDEF[tp].h || 1); o.push({ name: p.first, hx: h.x, hy: h.y, r: wishRange(tp), ok: dist <= wishRange(tp), dist }); } return o; }   // WUNSCH: gleicher Abstand wie bei der Erfüllung
function checkWishes(b) { const d = DB(b);   // WUNSCH: gleicher Abstand wie wishNearest
  for (const w of [...S.wishes]) { if (w.t !== b.t) continue; const p = personById(w.pid), h = p && bOf(p.home); if (!h) continue; const hd = DB(h); if (wishGap(h.x, h.y, hd.w || 1, hd.h || 1, b.x, b.y, d.w || 1, d.h || 1) > wishRange(b.t) && !wishHave(b.t, h)) continue; wishGrant(w, p, false); }   /* 32-NAH2 */
  if (b.t === 'stadtbus') setTimeout(() => { try { wishSweep(0); } catch (e) { /* egal */ } }, 1500);   /* 32-NAH2: neuer Halt → Wünsche, die jetzt per Bus nah sind */
}
// Eingreifen: Hilfe vom Rathaus für jemanden, der unter Druck steht
function helpPerson(id) { const p = personById(id); if (!p) return false; if (S.gold < 40) { toast(t('notEnough')); return false; } S.gold -= 40; led('s_l_hilfe', -40); p.geld = Math.max(p.geld, 0) + (window.WOHL ? window.WOHL.hilfeBetrag(60) : 60); P().relief(p, 30);   /* WOHL */ p.mood = clamp(p.mood + 2, -10, 10); p.fav = Math.min(100, p.fav + 15); p.why = p.why.filter(w => w.k !== 'geldnot'); P().mem(p, 'spende'); P().bubble(p, 'herz', true); stat('helped'); fame(2); toast(t('s_helped', { n: p.first })); return true; }

// ---------- Orte für die Personen-Engine ----------
const busStop = () => S.b.find(b => b.t === 'bushalt');
function standSpot(b, k) { const d = DB(b), c = []; for (let j = -1; j <= d.h; j++) for (let i = -1; i <= d.w; i++) { if (i >= 0 && i < d.w && j >= 0 && j < d.h) continue; const X = b.x + i, Y = b.y + j; if (canWalk(X, Y) && !istStr(ter(X, Y)) && ter(X, Y) !== TER.STEG) c.push([X, Y]);   /* WEG */ } const dd = doorOf(b); if (!c.length) c.push(dd); c.sort((p, q) => Math.abs(p[0] - dd[0]) + Math.abs(p[1] - dd[1]) - Math.abs(q[0] - dd[0]) - Math.abs(q[1] - dd[1])); k = Math.abs(k | 0); const s = c[(k * 7 + 3) % Math.min(c.length, 6)], h = (k * 2654435761) >>> 0; return [s[0] * T + 3 + h % 11, s[1] * T + 6 + (h >> 8) % 10]; }
let seeC = null;
function seeSpot() { if (seeC !== null) return seeC || null; seeC = 0; out: for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (terrain[y * MW + x] === TER.WATER) for (const [dx, dy] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) if (canWalk(x + dx, y + dy) && findPath(22, 16, x + dx, y + dy)) { seeC = { see: 1, x: x + dx, y: y + dy, t: 'see' }; break out; } return seeC || null; }

// ---------- Blasen, Hooks ----------
let bubbles = []; const hooks = {};
function on(ev, fn) { /* 34-KREATIV */ if (KRA() && KREATIV.stumm()) return () => { }; (hooks[ev] = hooks[ev] || []).push(fn); return () => off(ev, fn); }
function off(ev, fn) { if (hooks[ev]) hooks[ev] = hooks[ev].filter(f => f !== fn); }
function emit(ev, data) { for (const f of hooks[ev] || []) { try { f(data); } catch (e) { console.error(e); } } }
function bubble(p, kind, strong) { if (strong && window.SND) SND.play('blase');
  let x = p.x, y = p.y, z = (window.PEOPLEART && PEOPLEART.headZ) || 21 /* GRAFIK (HD-B): Kopfhöhe der kleineren Figuren */; if (p.st === 'away') return;
  if (p.st === 'in') { const b = bOf(p.loc); if (!b || R() > (strong ? 0.8 : 0.35)) return; const d = DB(b); x = (b.x + d.w / 2) * T; y = (b.y + d.h / 2) * T; z = 34 + d.h * 4; }
  const old = bubbles.findIndex(q => q.pid === p.id); if (old >= 0) bubbles.splice(old, 1);
  if (bubbles.length >= 12) { const i = bubbles.findIndex(q => !q.strong); if (i < 0 || !strong) return; bubbles.splice(i, 1); }
  const o = { pid: p.id, kind, x, y, z, t: 0, life: strong ? 3.2 : 2.4, strong: !!strong, follow: p.st !== 'in' ? p : null }; bubbles.push(o); emit('bubble', o);
}
function note(k, a, b) { if (k === 'verknallt') toast(t('s_n_verknallt', { a: a.first, b: b.first }), true); }

// ---------- Ereignisse: Gothic-Ritual, Geist Wilma, Fest, Regisseur (Unfall-Kette) ----------
let wilma = null;
function joinEvent(p, type, b) { let ev = S.ev; if (!ev || ev.type !== type || ev.end < S.tick) { ev = S.ev = { type, bid: b ? b.id : 0, end: S.tick + 9, actors: [], seen: {} }; emit('event', { type: 'ritual', b }); } if (!ev.actors.includes(p.id)) ev.actors.push(p.id); ev.end = Math.max(ev.end, S.tick + 6); P().bubble(p, 'idee'); }
function witness(x, y, kind, radius) {
  for (const p of S.people) {
    if (p.act.type === 'schlaf' || p.st === 'away') continue; const out = p.st !== 'in';
    const hb = out ? null : bOf(p.loc), px = out ? p.x : hb ? (hb.x + 0.5) * T : 1e9, py = out ? p.y : hb ? (hb.y + 0.5) * T : 1e9, dd = Math.hypot(px - x, py - y) / T;
    if (dd > radius || (!out && !(p.mod.window && dd < radius * 0.8))) continue;
    const seen = kind === 'spuk' ? (S.wseen = S.wseen || {}) : S.ev.seen; if (seen[p.id]) continue; if (kind !== 'spuk' && S.ev.actors.includes(p.id)) continue;
    if (R() > (0.25 + p.stats.neugier * 0.05) * (1 + p.mod.see)) continue; seen[p.id] = 1;
    const fear = (kind === 'spuk' ? 3.5 : 2) * (10 - p.stats.mut) / 10 + p.stats.aberglaube * 0.45 + p.mod.fear, fasc = p.stats.neugier * 0.6 + (p.interests.includes('duester') ? 4 : 0);
    if (fear > fasc + 1.5 && out) { P().bubble(p, 'angst', true); P().hit(p, kind === 'spuk' ? 9 : 5, 'spuk'); const h = bOf(p.home); if (h) P().go(p, h, { type: 'zuhause', sub: 'flucht', dur: 6 }); P().mem(p, kind === 'spuk' ? 'spukAngst' : 'ritualAngst'); }
    else { P().bubble(p, fasc > fear ? 'idee' : 'naja', true); P().mem(p, kind === 'spuk' ? 'spukSah' : 'ritualSah'); }
    let r = S.rumors.find(r => r.k === kind && S.tick - r.born < TPD); if (!r) P().rumor(kind, [], p, kind === 'spuk' ? 9 : 7); else p.knows[r.id] = 0;
    if (kind === 'spuk') { stat('wilmaSeen'); if (!S.flags.wilma) { S.flags.wilma = S.day + 1; S.flags.wilmaWho = p.id; } }
  }
}
function wilmaMove(dt) { if (wilma) { wilma.anim += dt * 3; wilma.ph += dt; { const k = wilma.calm ? 0.25 : 1; wilma.x = wilma.ox + Math.sin(wilma.ph * 0.35) * 22 * k; wilma.y = wilma.oy + Math.sin(wilma.ph * 0.23 + 1) * 14 * k; } wilma.a = wilma.gone ? wilma.a - dt : Math.min(1, wilma.a + dt * 0.5); if (wilma.gone && wilma.a <= 0) wilma = null; } }
function cineTick(dt) { wilmaMove(dt); updParts(dt); }   // Regie-Moment: Spielzeit steht, Geist und Funken bewegen sich weiter
function spawnWilma(at, ticks) { window.SND && SND.play('geist');
  const f = S.b.find(b => b.t === 'friedhof'), sp = at && at.length ? at : f ? standSpot(f, (R() * 6) | 0) : [RINGS[0].x * T + 24, (RINGS[0].y + RINGS[0].h - 2) * T];
  wilma = { id: -1, kind: 'ghost', type: 'ghost', name: 'Wilma', x: sp[0], y: sp[1], ox: sp[0], oy: sp[1], anim: 0, st: 'idle', end: S.tick + (ticks || 12), ph: R() * 6, a: 0, calm: at && at.length ? 1 : 0 }; S.wilmaDay = S.day; S.wilmaLast = S.day; S.wseen = {}; stat('wilma'); for (let i = 0; i < 26; i++) addP('spark', sp[0] + (R() - 0.5) * 30, sp[1] + (R() - 0.5) * 20, { z: 4 + R() * 22, vx: (R() - 0.5) * 16, vz: 10 + R() * 26, life: 1.4 + R(), col: i % 3 ? '#bfe6ff' : '#ffffff' });   // Erscheinen: kaltes Glühen
  emit('event', { type: 'wilma', x: sp[0], y: sp[1] }); return wilma;
}
function events() {
  const h = S.time * 24, ev = S.ev;
  if (ev && ev.type === 'ritual') { const b = bOf(ev.bid); if (b) witness((b.x + 1.5) * T, (b.y + 1.5) * T, 'ritual', 5); if (S.tick >= ev.end) { const a = ev.actors.map(personById).filter(Boolean); for (const x of a) { for (const y of a) if (x !== y) P().relAdd(x, y, 6); P().mem(x, 'ritual'); P().relief(x, 10); } stat('rituals'); S.ev = null; } }
  // Geist Wilma: selten, nachts, beim Friedhof oder beim alten Hotel am Nebelrand
  if (!wilma && S.day >= 1 && S.wilmaDay !== S.day && (h >= 22.5 || h < 2) && R() < 0.07 && S.day - (S.wilmaLast || -9) >= 2 && !(window.K3FIN && K3FIN.wohnt()) /* K3-P7: nach dem Finale wohnt Wilma im Grand (Nacht-Weg in js/k3-finale.js) */) spawnWilma();
  if (wilma) { witness(wilma.x, wilma.y, 'spuk', 6); if (S.tick >= wilma.end || (h > 4 && h < 20)) wilma.gone = 1; }
  // Fest
  if (S.fest && S.tick >= S.fest.end) { for (const p of S.people) { if (p.act.type === 'fest') { p.mood = clamp(p.mood + 2.5 * (S.fest.ort === 'jahrmarkt' ? 1.25 : 1) /* 33-KRAFT: Lantern Fair */, -10, 10); P().relief(p, 22); P().mem(p, 'fest'); } } S.festGlow = 2; if (S.fest.markt) S.flags.mtDone = 1; /* K1 NEU (C5) */ S.fest = null; S.festN++; S.rights += S.festN === 1 ? 1 : 0; fame(25, 'fest'); banner(t('s_festEnd'), '#ffd27a'); stat('fest'); for (const p of S.people) p.base = moodBase(p); emit('event', { type: 'festEnd' }); }
  if (S.fest && R() < 0.5) { const b = bOf(S.fest.bid), m = !b && S.fest.fl && flOn() ? FLAECHE.mittelpunkt(S.fest.fl) : null; if (b) sparkle((b.x + R() * 3) * T, (b.y + 2 + R() * 2) * T); else if (m) sparkle((m[0] + (R() - 0.5) * 3) * T, (m[1] + (R() - 0.5) * 3) * T); }   // FLAECHE
  // Regisseur: höchstens eine Krise gleichzeitig, mit Abstand; kleiner Unfall trifft eher jemanden mit schlechtem Tag
  if (S.day >= 2 && S.day - S.krise >= 3 && h > 9 && h < 18 && R() < 0.03 && (S.flags.free || !window.STORY || S.flags.kapEnd || ((S.story.anl || {}).praxis || 0) >= 2)) {   // K1 NEU (A13): in Kapitel 1 erst nach dem Arzt-Anlass
    const c = S.people.filter(p => p.st === 'walk' && p.role !== 'schueler' && !p.verletzt && !p.main).sort((a, b) => a.form - b.form)[0];
    if (c && (c.form < 0.3 || R() < 0.25)) accident(c);
  }
}
// Beispielkette: kleiner Unfall → Fehltage → kein Lohn → Geldnot → Stress (Puffer dämpft; Helfer und Freunde fangen auf)
// ---------- Dienste mit Reichweite (Wegstrecke in Feldern; Wirkung nimmt mit der Entfernung ab) ----------
function coverOf(kind, x, y) { let best = 0; if (BAT) { let L = BAT.cov[kind]; if (!L) { L = BAT.cov[kind] = []; for (const b of S.b) { const d = DB(b); if (!d[kind] || !d.cover || b.closed) continue; L.push(b.x, b.y, d.cover + komboN(b) * 2); } } for (let i = 0; i < L.length; i += 3) { const cv = L[i + 2], dist = Math.abs(L[i] - x) + Math.abs(L[i + 1] - y); if (dist > cv) continue; best = Math.max(best, 1 - dist / cv * 0.6); } return best; }   // TEMPO
  for (const b of S.b) { const d = DB(b); if (!d[kind] || !d.cover || b.closed) continue; const cv = d.cover + komboN(b) * 2, dist = Math.abs(b.x - x) + Math.abs(b.y - y); if (dist > cv) continue; best = Math.max(best, 1 - dist / cv * 0.6); } return best; }   // WELLE 1: jeder passende Nachbar (Kombo) +2 Felder Reichweite   // 0 = nicht abgedeckt, 1 = direkt daneben
function coverCount(b) { const d = DB(b); if (!d.cover) return null; const cv = d.cover + komboN(b) * 2; let n = 0, tot = 0; for (const h of S.b) { if (!DB(h).cap) continue; tot++; if (Math.abs(b.x - h.x) + Math.abs(b.y - h.y) <= cv) n++; } return { n, tot }; }
// ---------- WELLE 1: Kombo-Boni (wie Kairosoft) – passende Nachbarn bis 5 Felder Abstand: je Partner-Art +8 % Einnahmen/Miete/Anziehung bzw. +2 Felder Reichweite (höchstens 3) ----------
const KOMBO = [['orchard', 'farmstand'], ['dairyfarm', 'molkerei'], ['dairyfarm', 'farmstand'], ['hof', 'molkerei'], ['hof', 'farmstand'], /* 32-HOF: Kuhstall-Kombos gehen auf den Hof über */ ['records', 'disco'], ['records', 'hangout'], ['library', 'schule'], ['diner', 'motel'], ['diner', 'tankstelle'], ['motel', 'tankstelle'],
  ['spielhalle', 'comics'], ['comics', 'pizzeria'], ['spielhalle', 'pizzeria'], ['computers', 'comics'], ['computers', 'spielhalle'], ['florist', 'chapel'], ['florist', 'friedhof'], ['pharmacy', 'arzt'], ['vet', 'dairyfarm'], ['vet', 'hof'],
  ['bmx', 'skatepark'], ['skatepark', 'hangout'], ['carwash', 'tankstelle'], ['carwash', 'autohaendler'], ['photo', 'square'], ['salon', 'photo'], ['square', 'cafe'], ['square', 'grange'], ['postoffice', 'rathaus'],
  ['sportsground', 'lido'], ['villa', 'lido'], ['phonebox', 'square'], ['phonebox', 'motel'], ['grange', 'chapel'], ['apartments', 'supermarkt'], ['salon', 'florist']];
if (window.GEB32) KOMBO.push(...GEB32.KOMBO);   /* 32-NEU */
if (window.GROSS32) KOMBO.push(...GROSS32.KOMBO);   /* 32-GROSS */
const KOMBO_P = {}; for (const [a, b] of KOMBO) { (KOMBO_P[a] = KOMBO_P[a] || []).push(b); (KOMBO_P[b] = KOMBO_P[b] || []).push(a); }
const KOMBO_R = 5, KOMBO_V = 0.08;
let komboK = '', komboC = new Map(), wohlSet = new Set();
function komboCache() { const k = occVer + ':' + S.b.length + ':' + S.day; if (k === komboK) return; komboK = k; komboC = new Map(); wohlSet = new Set();
  for (const b of S.b) { const d = DB(b); if (b.closed) continue; for (const w of WOHL) if (d[w[0]] && d.cover) wohlSet.add(w[0]); } }
function komboOf(b) { const ps = KOMBO_P[b.t]; if (!ps || b.closed) return []; komboCache(); let r = komboC.get(b.id); if (r) return r; const d = DB(b); r = [];
  for (const o of S.b) { if (o === b || o.closed || !ps.includes(o.t) || r.includes(o.t)) continue; if (gapTo(o, b.x, b.y, d.w, d.h) <= KOMBO_R) r.push(o.t); }
  r = r.slice(0, 3); komboC.set(b.id, r); return r; }
const komboN = b => KOMBO_P[b.t] ? komboOf(b).length : 0;
const komboF = b => (1 + komboN(b) * KOMBO_V) * (window.BILDUNG ? BILDUNG.keyF(b) : 1);   // 29-EDU: Schlüsselstelle ohne passenden Abschluss → Betrieb 90 %
function komboAt(tp, x, y) { const ps = KOMBO_P[tp]; if (!ps) return null; const d = PD(tp), have = []; for (const o of S.b) { if (o.closed || !ps.includes(o.t) || have.includes(o.t)) continue; if (gapTo(o, x, y, d.w, d.h) <= KOMBO_R) have.push(o.t); }
  const h3 = have.slice(0, 3); return { have: h3.map(nm), want: ps.filter(k => !have.includes(k)).map(nm), pct: Math.round(h3.length * KOMBO_V * 100), ids: h3 }; }
const komboLine = b => { const k = komboOf(b); return k.length ? t('s_kb_line', { b: k.map(nm).join(', '), p: Math.round(k.length * KOMBO_V * 100) }) : KOMBO_P[b.t] ? t('s_kb_none', { b: KOMBO_P[b.t].slice(0, 3).map(nm).join(', ') }) : ''; };
// WELLE 1: kleine Laune-Wirkung der neuen Dienste für Wohnhäuser in Reichweite (je nach Alter/Interessen), zusammen höchstens +0,8
const WOHL = [['post', p => 0.12], ['apo', p => p.age > 60 ? 0.3 : 0.1], ['buch', p => p.interests.includes('lesen') ? 0.3 : 0.1], ['kirche', p => p.age > 50 ? 0.25 : 0.08], ['gem', p => p.age > 55 ? 0.25 : 0.1], ['jugend', p => p.age >= 12 && p.age <= 21 ? 0.4 : 0], ['pizza', p => 0.08]];
function wohlBonus(p, h) { komboCache(); if (!wohlSet.size) return 0; let v = 0; for (const w of WOHL) if (wohlSet.has(w[0])) { const c = coverOf(w[0], h.x, h.y); if (c) v += c * w[1](p); } return Math.min(0.8, v); }
// Jahreszeit ohne Text-Aufbau (isOpen läuft oft): 0 Frühling … 3 Winter
function saisonOk(d) { const m = (Math.floor(S.day / MONTH_DAYS) + MON0) % 12, se = m >= 2 && m <= 4 ? 0 : m >= 5 && m <= 7 ? 1 : m >= 8 && m <= 10 ? 2 : 3; return d.saison.includes(se); }
// WELLE 1: Motel-Gäste je Tag (Durchreisende, Vertreter, geheimnisvolle Fremde) – zählen nicht als Bewohner. Mehr Gäste mit Ansehen, Sommer, Festen und Kombo-Nachbarn.
// 28-GAST: Gäste-Rechnung je Haus (Gastbetriebe Etappe 1) – gleiche Formel wie bisher, aber auch sofort nach Bau/Ausbau/Weg/Laden. Ergebnis b.gaeste + b.gq (Quellen + Bremse), Karte liest nur.
// mode 'day' = Tageswechsel (neuer Zufall b.gN), sonst letzter Zufall. Eröffnungstag (b.gOpen === S.day) = halbe Belegung. Personal anteilig (mind. 0,4), ohne Weg keine Gäste.
function gastCalc(b, mode) { const d = DB(b); if (!d.rooms) return null;
  if (b.closed || b.ohneWeg) { b.gaeste = 0; b.gq = { a: [0, 0, 0, 0], br: b.ohneWeg ? 'weg' : 'zu', k: 0 }; return b.gq; }
  if (mode === 'day') b.gN = 0.85 + R() * 0.3;
  const se = season(), an0 = (S.ansehen || 0) / 800, an = Math.max(0, an0), so = se === 1 ? 0.12 : se === 3 ? -0.08 : 0, ko = komboN(b) * 0.06, fe = S.festGlow > 0 ? 0.1 : 0;
  const pf = d.jobs ? Math.max(0.4, Math.min(1, (b.staff || 0) / d.jobs)) : 1, half = b.gOpen === S.day ? 0.5 : 1;
  const want = d.rooms * clamp(0.2 + an0 + so + ko + fe, 0.1, 0.92) * (window.K3GAST ? K3GAST.occF(b) : 1) /* K3GAST K3-P5: Gäste-Sterne */ * (b.gN || 1) * half;
  const n = Math.min(d.rooms, Math.round(want * pf)); b.gaeste = n;
  let fa = 0; for (const o of S.b) { if (o.closed || o.ohneWeg || o.betrieb === 'leer') continue; if (o.firma) fa += 0.12; else if (DB(o).k3werk) fa += 0.3; else if (DB(o).cat === 'industry') fa += 0.05; } fa = Math.min(0.6, fa);
  const w = [0.2 + ko + an * 0.4, an * 0.6 * fa, Math.max(0, an * 0.6 * (1 - fa) + so), fe], ws = w[0] + w[1] + w[2] + w[3], a = [0, 0, 0, 0];   // Durchreisende · Arbeitsgäste · Ausflügler · Festgäste
  { const r = w.map(x => n * x / ws); let rest = n; for (let i = 0; i < 4; i++) { a[i] = Math.floor(r[i]); rest -= a[i]; } const ord = [0, 1, 2, 3].sort((x, y) => (r[y] - a[y]) - (r[x] - a[x])); for (let i = 0; rest > 0; i = (i + 1) & 3, rest--) a[ord[i]]++; }
  const ohne = Math.round(want), voll = Math.max(0, Math.round(want * pf) - d.rooms);
  const br = pf < 1 ? 'staff' : voll > 0 ? 'voll' : !ko && n < d.rooms * 0.6 ? 'strasse' : 'rund';
  b.gq = { a, br, k: br === 'staff' ? Math.max(0, Math.min(d.rooms, ohne) - n) : br === 'voll' ? voll : 0 }; return b.gq; }
const GQ_N = [['Durchreisender', 'Durchreisende', 'traveller', 'travellers'], ['Monteur', 'Monteure', 'contractor', 'contractors'], ['Ausflügler', 'Ausflügler', 'day-tripper', 'day-trippers'], ['Festgast', 'Festgäste', 'festival guest', 'festival guests']];   // 28-GAST
function gastLines(b, d) { const q = b.gq || gastCalc(b) || { a: [0, 0, 0, 0], br: 'rund', k: 0 }, n = b.gaeste || 0, m = d.rooms, en = window.LANG === 'en', L = [];   // 28-GAST: Karte – eine Quellen-Zeile + genau eine Bremse-Zeile
  if (b.ohneWeg) return [ftx('Heute 0 von {m} Zimmern – ohne Weg kommen keine Gäste', 'Today 0 of {m} rooms – no guests without a road', { m })];
  const teile = q.a.map((x, i) => x ? x + ' ' + GQ_N[i][(en ? 2 : 0) + (x === 1 ? 0 : 1)] : '').filter(Boolean).join(' · ');
  L.push(b.gOpen === S.day ? ftx('Eröffnet heute – {n} von {m} Zimmern für die erste Nacht gebucht', 'Opened today – {n} of {m} rooms booked for the first night', { n, m }) : n ? ftx('Heute {n} von {m}: ', 'Today {n} of {m}: ', { n, m }) + teile : ftx('Heute 0 von {m} Zimmern belegt', 'Today 0 of {m} rooms taken', { m }));
  const k = q.k || 0, js = d.jobs || 0;
  L.push(q.br === 'staff' ? (k ? ftx('Stellen unbesetzt ({s}/{j}) – {k} Gäste weniger', 'Jobs unfilled ({s}/{j}) – {k} fewer guests', { s: b.staff || 0, j: js, k }) : ftx('Stellen unbesetzt ({s}/{j}) – das Haus läuft nur halb', 'Jobs unfilled ({s}/{j}) – running at half strength', { s: b.staff || 0, j: js }))
    : q.br === 'voll' ? (nextLv(b) ? ftx('Voll – {k} Gäste abgewiesen → ausbauen', 'Full – {k} guests turned away → upgrade', { k }) : ftx('Voll – {k} Gäste abgewiesen. Mehr Zimmer hat das Haus nicht.', 'Full – {k} guests turned away. The house has no more rooms.', { k }))
    : q.br === 'strasse' ? ftx('Wenig los an der Straße → Tankstelle oder Diner daneben', 'Quiet road → gas station or diner next door') : ftx('Läuft rund.', 'Running smoothly.'));
  return L; }
function gastDay() { for (const b of S.b) { const d = DB(b); if (!d.rooms || b.closed) continue;
  gastCalc(b, 'day'); b.gaesteSum = (b.gaesteSum || 0) + b.gaeste; stat('gaeste', b.gaeste); }   // 28-GAST: Rechnung in gastCalc
  if (window.K3GAST) try { K3GAST.tag(); } catch (e) { console.warn('K3GAST', e); } }   // K3GAST K3-P5: Sterne, Wochen-Zähler, Nells Bericht, Werk-Takt
function accident(p) {
  S.krise = S.day; const e = P().hit(p, 32, 'unfall'); p.verletzt = e > 9 ? 3 : 2; { const hb = bOf(p.home), cv = coverOf('arzt', Math.round(p.x / T), Math.round(p.y / T)) || (hb ? coverOf('arzt', hb.x, hb.y) : 0); if (cv > 0) { p.verletzt = Math.max(1, p.verletzt - 1); P().relief(p, 8 * cv); p.arztHilfe = S.day; stat('arztHilfe'); } } p.talkT = 2.5; P().bubble(p, 'angst', true); P().mem(p, 'unfall');
  for (const o of S.people) { if (o === p || o.st === 'in' || o.st === 'away' || Math.hypot(o.x - p.x, o.y - p.y) > 5 * T) continue; if (o.stats.herz >= 6 || o.mod.help) { P().relAdd(p, o, 10); P().relAdd(o, p, 5); P().relief(p, 6); P().mem(p, 'hilfe', { w: o.id }); P().mem(o, 'geholfen', { w: p.id }); P().bubble(o, 'nett', true); break; } }
  const h = bOf(p.home); if (h) P().go(p, h, { type: 'zuhause', sub: 'krank', dur: 20 });
  toast(t(p.arztHilfe === S.day ? 's_unfallArzt' : 's_unfall', { n: p.first }), true); stat('unfall'); emit('event', { type: 'accident', p }); return e;
}
function startFest(o) {
  if (S.fest) return false; const h = S.time * 24; if (h < 9 || h > 18) { toast(t('s_festTime')); return false; }
  { const FO = window.FESTORT && FESTORT.plan ? (() => { try { return FESTORT.plan(o); } catch (e) { console.warn('festort', e); return null; } })() : null;   // FESTORT: Art + eigener Ort (Markt → Markt-Fläche/Platz, Parkfest → Park, Stadtfest → Platz, Fußball → Sportgelände)
    if (FO) { const mt = !!(o && o.markt), k = mt ? 0 : FO.kosten; if (S.gold < k) { toast(t('notEnough')); return false; } if (k) { S.gold -= k; led('s_l_fest', -k); }
      S.fest = { end: S.tick + FO.dauer, bid: FO.bid, fl: FO.fl, art: FO.art, ort: FO.ort }; if (mt) S.fest.markt = 1;
      const L0 = S.people.filter(p => !(p.act.type === 'schule' || p.verletzt || p.st === 'away' || (p.act.type === 'arbeit' && R() < 0.35) || (window.BALLSAAL33 && BALLSAAL33.feiert(p)) /* 33-BALL: wer im Grand feiert, bleibt dort */)), Z = FO.ziele(L0);
      for (const p of L0) { const z = Z.get(p.id); if (z) P().go(p, z, { type: 'fest', until: S.fest.end + 1, aussen: 1, fx: z.fx, fy: z.fy }); }
      const rb = FO.bid ? bOf(FO.bid) : S.b.find(b => b.t === 'rathaus'); banner(FO.banner || t('s_festStart'), '#ffd27a'); (window.SND && SND.jingle('fest')) || sfx('star'); emit('event', { type: 'fest', b: rb, art: FO.art }); return true; } }
  const mt = !!(o && o.markt);   // K1 NEU (C4): erster Markttag – gratis, auf dem Wochenmarkt (Fläche) oder am Marktplatz
  if (!mt && S.gold < 300) { toast(t('notEnough')); return false; }
  if (!mt) { S.gold -= 300; led('s_l_fest', -300); } const mf = mt && flOn() ? FLAECHE.liste('markt').sort((a, b) => FLAECHE.get(b).n - FLAECHE.get(a).n)[0] || 0 : 0, sq = S.b.find(b => b.t === 'square' && !b.closed) || (mf ? null : S.b.find(b => b.t === 'park')), pf = mf || (!sq && flOn() ? FLAECHE.liste('park').filter(id => FLAECHE.get(id).n >= 4).sort((a, b) => FLAECHE.get(b).n - FLAECHE.get(a).n)[0] || 0 : 0), rh = sq || S.b.find(b => b.t === 'rathaus'); S.fest = { end: S.tick + 30, bid: pf ? 0 : rh.id, fl: pf }; if (mt) S.fest.markt = 1;   /* WELLE 1: Feste am Marktplatz, wenn es einen gibt · FLAECHE: sonst im größten Park (Mittelpunkt) */
  for (const p of S.people) { if (p.act.type === 'schule' || p.verletzt || p.st === 'away' || (window.BALLSAAL33 && BALLSAAL33.feiert(p)) /* 33-BALL */) continue; if (p.act.type === 'arbeit' && R() < 0.35) continue; const tg = pf ? flSpot(pf, p.id * 7 + 3) : rh; P().go(p, tg || rh, { type: 'fest', until: S.fest.end + 1, aussen: 1 }); }
  banner(t('s_festStart'), '#ffd27a'); (window.SND && SND.jingle('fest')) || sfx('star'); emit('event', { type: 'fest', b: rh }); return true;
}

// ---------- Tag & Wetter ----------
// TEMPO: Tageswechsel in Häppchen. Die Teile laufen in derselben Reihenfolge wie früher am Stück; solange der Tag nicht fertig ist,
// steht die übrige Simulation still (step kehrt sofort zurück) – deshalb ist das Ergebnis gleich. Je Bild höchstens ~6 ms (mindestens ein Teil).
// Speichern wartet bzw. erledigt den Rest vorher (save). newDay() selbst (Prüfskripte, SIM.debug) rechnet weiter alles sofort.
let dayPipe = null, dayPipeF = 0, dayRest = 0, dqMs = 0;   // dayPipeF/dqMs: in diesem Bild schon gearbeitet (Rücksetzen in _tick)
const live = () => SIMAPI.inFrame === true;   // TEMPO: Häppchen nur, wenn render.js die Schritte aus dem Bild-Takt ruft (SIM.inFrame) – Prüfskripte mit eigener SIM.step-Schleife rechnen wie früher am Stück
function dayParts() { const o = {}, P0 = [];
  const add = (n, f) => P0.push([n, () => { f(); return false; }]), addR = (n, f) => P0.push([n, f]);   // addR: f(budget) → true = später weiter
  add('start', () => { window.WOHL && window.WOHL.stadtTagEnde(S);   // WOHL
    S.day++; SIMAPI.pairDay = {}; S.ledger.yesterday = S.ledger.today; S.ledger.today = {}; });
  add('hire', () => hire()); add('wegWechsel', () => wegWechsel());   /* WEG2 */ add('lease', () => leaseDay()); add('eco', () => ecoDay()); add('gast', () => gastDay());
  add('bk', () => { const bk = o.bk = S.dayBk || { rent: 0, biz: 0, up: 0 }; S.lastBk = bk; S.dayBk = { rent: 0, biz: 0, up: 0 }; for (const b of S.b) { b.custY = b.cust; b.cust = 0; }
    dayQ = S.people.slice(); dayN = S.day;   // Personen-Tageswechsel in Scheiben (Leistung): je Schritt höchstens 8 Personen
    let ap = 0; for (const b of S.b) ap += (DB(b).appeal || 0) * (KOMBO_P[b.t] ? komboF(b) : 1);
    fame(Math.min(3, ap * 0.04) + (S.herz > 60 ? 2 : S.herz > 50 ? 1 : S.herz < 30 ? -1 : 0) + (S.tax.gewerbe < 12 ? 0.5 : 0) - (S.tax.grund > 18 ? 1 : 0));
    if (S.festGlow > 0) S.festGlow--; });
  addR('move', moveDayIt()); add('auszug', () => { try { heimFristDay(); } catch (e) { console.warn('32-NAH3', e); } /* 32-NAH3 */ studAuszugDay(); if (S.people.some(famAlone)) famKids(); }); /* 28-AUSZUG · 28-FAMILIE: wartende Kinder täglich neu versuchen */ add('unmut', () => rentUnmutDay()); add('queue', () => queueDay()); add('wish', () => { wishSweep(0); wishDay(); });   /* WUNSCH: erst schon Erfülltes schließen */ add('antrag', () => { if (KRA() /* 50 */ || window.WIRT && WIRT.ausbauOk()) antragDay(); });   /* 32-WIRT: Ausbau-Anträge wieder an (nicht Kapitel 1, gemeinsame Brief-Drossel) */
  add('seniorZug', () => {   // 31-SENIOR: allein lebende Rentner ab 72 (oder Rentner-Paare) ziehen von sich aus ins Seniorenheim – höchstens 1 Haushalt je Tag, nie unter Zwang
    const heime = S.b.filter(b => b.t === 'seniorenheim' && !b.closed && !b.ohneWeg && freeIn(b) > 0); if (!heime.length || R() > 0.35) return;
    const seen = new Set();
    for (const p of S.people) { if (p.role !== 'rentner' || p.age < 72 || p.main || !p.home || seen.has(p.id)) continue; const h = bOf(p.home); if (!h || h.t === 'seniorenheim' || h.t === 'hof' || (window.ZL ? ZL.bleibt(p) : h.eigen === p.id && R() < 0.5)) continue;   /* 32-ZIEL: Besitzer bleiben zu Hause (außer 80+, allein, gesellig) */
      const hh = resOf(h.id).filter(o => (o.unit || 0) === (p.unit || 0) && o.hh === p.hh); for (const o of hh) seen.add(o.id); if (!hh.length || hh.length > 2 || !hh.every(o => o.role === 'rentner')) continue;
      if (S.day - (p.umzT || -99) < 30 || R() > 0.25) continue;
      const best = heime.filter(b => freeIn(b) >= hh.length && wantsHome(hh, b)).sort((a, b) => wohnwert(b) - wohnwert(a))[0]; if (!best) continue;
      const un = Math.max(0, unitFor(best, hh)); for (const o of hh) { o.unit = un; o.home = best.id; o.umzT = S.day; P().mem(o, 'umzug', { t: best.t }); o.glow = 2; P().relief(o, 10); o.base = moodBase(o); } pDirty();
      for (const hb of [h, best]) if (DB(hb).units) V() && V().changed('b', hb);
      toast(t('s_seniorZug', { n: P().name(p), b: bn(best) })); emit('event', { type: 'moved', people: hh, from: h, to: best }); return; } });
  add('pachtNot', () => { for (const b of S.b) { if (b.betrieb !== 'pacht' || b.eigen || b.chefK && b.chefK === b.paechter /* 53 */ || pachtLv(b) < 2) continue; const o = personById(b.paechter); if (!o) continue; if (o.geld < 0 || o.mood < -4 || (window.WIRT && WIRT.pachtSchwach(b)) /* 32-WIRT: hohe Pacht + schwache Kundschaft */) o.pachtNot = (o.pachtNot || 0) + 1; else o.pachtNot = Math.max(0, (o.pachtNot || 0) - 1);   // 31-PACHT: sanft, mit Warnungen
    if (o.pachtNot === 3 || o.pachtNot === 10) toast(t('s_pachtW', { n: P().name(o), b: bn(b) })); if (o.pachtNot >= 18) { o.pachtNot = 0; toast(t('s_pachtWeg', { n: P().name(o), b: bn(b) })); try { if (!(window.NF && NF.aufgabe && NF.aufgabe(b, o))) /* LW3-4: zuerst die rechte Hand, dann der fleißigste Mitarbeiter */ famHostObj().freeBusiness(b.id); } catch (e) { b.betrieb = 'leer'; b.paechter = 0; o.pacht = 0; if (o.job === b.id) o.job = 0; pDirty(); } } } });
  add('notf', () => { if (S.start5k && !S.notF && S.gold < 1000) { const sw = S.diff === 'schwer', g = sw ? 1500 : 3000; S.notF = 1; S.gold += g; led('s_l_hilfe', g); toast(t(sw ? 'w2_notF' : 's_notF')); } });   /* 31-WUNSCH2: schwer = einmal 1.500 G */   // 29-START: einmalige Landesförderung unter 1.000 G (nur neue Spiele)
  add('hilfe', () => { if (window.WOHL) hilfeDay(); }); add('gruend', () => gruendDay()); add('konzern', () => { besitzPflege(); if (!KRA()) konzernTag(); });   /* 55 */ add('invest', () => investDay()); add('car', () => carDay()); add('verkehr', () => { if (window.VERKEHR) { const r = VERKEHR.tag(); for (const a of r.auf) emit('event', { type: 'kreuzung', x: a.x, y: a.y, lv: a.lv, erste: a.erste, back: r.neuBacken }); } });   /* VERKEHR: Kreuzungs-Stufen, WEG */ add('garden', () => gardenDay()); add('bildung', () => bildungDay());
  add('firmaAntrag', () => { try { firmaDay(); } catch (e) { console.warn('FIRMA26', e); } try { firmaAntragDay(); } catch (e) { /* egal */ } { const rh = S.b.find(b => b.t === 'rathaus' && !b.closed); if (rh && (rh.lv || 1) > 1) fame(0.4 * (rh.lv - 1), 'rathaus'); } });   // ausgebautes Rathaus: etwas mehr Ansehen
  add('alter', () => { if (window.ALTER) try { ALTER.clean(S); } catch (e) { console.warn('ALTER', e); } });   // ALTER: jeden Tag mit neuem Alter prüfen
  add('fam', () => { if (window.FAM) FAM.queue(); });   // FAM: Familien-Tag läuft in Häppchen (famStep je Bild)
  add('talent', () => { if (window.TALENT) try { TALENT.tag(); } catch (e) { console.warn('TALENT', e); } });   /* TALENT */
  add('dinge', () => { if (window.EINKAUF) try { EINKAUF.tag(); } catch (e) { console.warn('EINKAUF', e); } });   // 27B-DINGE: Kauf-Gedanken des Tages (js/einkauf.js, in Häppchen)
  add('lw', () => { if (window.LW) try { LW.tag(); } catch (e) { console.warn('LW', e); } });   // 27B-MENSCHEN: Lebenswege 1× je Tag

  add('rep', () => { if (window.REPARATUR && REPARATUR.tagPipe) REPARATUR.tagPipe(); });   // REP: Reparatur-Tag als eigenes Häppchen (nicht im 'ende'-Teil)
  add('month', () => { if (S.day % MONTH_DAYS === 0) endMonth(); }); add('firmaMonth', () => { if (S.day % MONTH_DAYS === 0) firmaMonth(); });
  add('ende', () => { const bk = o.bk;
    S.rumors = S.rumors.filter(r => S.tick - r.born < 7 * TPD);
    const pr = S.people.filter(p => p.stress > 60 && !p.warned); if (pr.length && window.STORY) { const p = pr[0]; p.warned = S.day; STORY.onPressure(p); }
    for (const p of S.people) if (p.warned && p.stress < 40) p.warned = 0;
    { const r0 = Math.round(bk.rent + bk.biz), u0 = Math.round(bk.up); if (r0 || u0) { window.SND && SND.play('geld'); toast(t('s_dawn', { d: calendar().short, r: r0, u: u0 })); } }   /* NA26: 0 und 0 nicht melden */ emit('event', { type: 'day', day: S.day }); saveSoon(); });
  return P0; }
function dayRun(budget) {   // Häppchen abarbeiten; true = Tag fertig
  const t0 = performance.now(); let n = 0;
  while (dayPipe && dayPipe.length && (!n || performance.now() - t0 < budget)) { const f = dayPipe[0][1]; const more = f(Math.max(1, budget - (performance.now() - t0))) === true; n++; if (!more) dayPipe.shift(); }
  if (dayPipe && !dayPipe.length) dayPipe = null; return !dayPipe; }
function newDay() { dayPipe = dayParts(); dayRun(1e9); }   // am Stück (Prüfskripte, SIM.debug.newDay)
function dayFlush() { if (dayPipe) { dayRun(1e9); if (dayRest) { const d = dayRest; dayRest = 0; stepRest(d); } } }   // vor dem Speichern: Rest des Tages sofort
/* 33-KRAFT: Das Wetter würfelt aus einem eigenen, gespeicherten Strom (S.wx = { s: Startzahl, n: Würfe, rn: Regen-Nummer, su: Sturm-Wurf dieses Regens, th: { Tag: Tauwetter } }).
   Dieselbe Funktion läuft echt (weather) und auf einer Kopie im Voraus (js/kraft33.js) – so stimmt die Vorhersage. Regeln, Dauer und Häufigkeit sind unverändert. */
const wxWurf = (x, a, k) => { let h = Math.imul((x.s ^ Math.imul(a + 1, 0x9e3779b1)) | 0, 0x85ebca6b) ^ Math.imul(k + 11, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
function wxStart(W, day) { const x = W.wx = { s: (Math.random() * 4294967296) >>> 0, n: 0, rn: 0, su: null, th: {} }; if (W.thawD === day) x.th[day] = W.thaw ? 1 : 0; return x; }
function weather(dt) { wetterLauf(S, dt, S.day, true); if (S.wx.pd !== S.day && window.KRAFT33) { S.wx.pd = S.day; KRAFT33.planen(); } }
function wetterLauf(W, dt, day, echt) {
  // 28-WINTER: im Winter (Dez–Feb) fällt Schnee statt Regen (S.snowT), Schneedecke S.snow 0–1 wächst beim Schneefall und taut bei Tauwetter (S.thaw, je Tag ausgewürfelt) bzw. ab Frühling
  if (W.snowT == null || !(W.snow >= 0)) { W.snowT = +W.snowT || 0; W.snow = 0; W.thaw = 0; }   // 28-WINTER: alte Spielstände
  const x = W.wx || wxStart(W, day), Z = () => wxWurf(x, ++x.n, 1), win = season(day) === 3;
  if (win) { if (!W.winA) { W.winA = 1; W.nextRain = Math.min(W.nextRain, 80 + Z() * 200); }   // 28-WINTER: erster Schnee bald nach Winterbeginn
    if (W.thawD !== day) { W.thawD = day; if (x.th[day] == null) x.th[day] = W.snow > 0.25 && wxWurf(x, day, 2) < 0.2 ? 1 : 0; W.thaw = x.th[day]; }
    if (W.rainT > 0 && !W.thaw) { W.snowT = Math.max(W.snowT, W.rainT); W.rainT = 0; } }   // Regen aus dem Herbst/alten Stand wird zu Schnee
  else if (W.winA) { W.winA = 0; W.thaw = 0; }
  if (W.snowT > 0) { W.snowT -= dt; W.snow = Math.min(1, W.snow + dt / 110); if (W.snowT <= 0 || !win) { const r = Math.min(0, W.snowT); W.snowT = 0; W.nextRain = 350 + Z() * 550 + r; } }   /* r: Rest des Schritts mitnehmen, damit die Bildrate nichts verschiebt */
  else if (W.rainT > 0) { W.rainT -= dt; W.wet = Math.min(1, W.wet + dt / 12); if (W.rainT <= 0) { W.nextRain = 500 + Z() * 700 + W.rainT; W.rainT = 0; } }
  else { W.wet = Math.max(0, W.wet - dt / 90); W.nextRain -= dt; if (W.nextRain <= 0) { const r = Math.max(-5, W.nextRain); if (win && !W.thaw) { W.snowT = 70 + Z() * 90 + r; if (W.snow < 0.05 && W.snow1 !== day - (day % 48)) { W.snow1 = day - (day % 48); if (echt) toast(t('s_snow1'), true); } } else { W.rainT = 60 + Z() * 80 + r; x.su = wxWurf(x, ++x.rn, 3); if (echt) toast(t('s_rain')); } } }
  if (W.snow > 0 && W.snowT <= 0) W.snow = Math.max(0, W.snow - dt * (!win ? 1 / 140 : W.thaw ? 1 / 380 : 0) * (W.rainT > 0 ? 1.6 : 1));   // 28-WINTER: Tauwetter / Frühling
}

// ---------- Partikel (Welt-Koordinaten x, y am Boden, z Höhe) ----------
let parts = [];
function addP(kind, x, y, o) { if (parts.length > 500) return; parts.push(Object.assign({ kind, x, y, z: 0, vx: 0, vy: 0, vz: 0, life: 1, t: 0 }, o)); }
function coinP(x, y) { addP('coin', x, y, { z: 14, vx: (R() - 0.5) * 30, vy: (R() - 0.5) * 20, vz: 40 + R() * 20, life: 0.9, g: 120 }); }
function sparkle(x, y) { for (let i = 0; i < 10; i++) addP('spark', x, y, { z: 10, vx: (R() - 0.5) * 50, vy: (R() - 0.5) * 30, vz: R() * 50, life: 0.8, col: pick(['#ffd27a', '#ffefc2', '#a6f0a0']) }); }
function updParts(dt) {
  for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.g) { p.vz -= p.g * dt; if (p.z < 0) { p.z = 0; p.vz = -p.vz * 0.3; p.vx *= 0.6; p.vy *= 0.6; } } }
  parts = parts.filter(p => p.t < p.life);
}

// ---------- Ton (WebAudio, kurze Töne) ----------
let AC = null, muted = false;
function sfx(k) {
  if (muted) return; const SN = window.SND, mp = { build: 'bauen', combo: 'aufwerten', star: 'aufwerten', coin: 'geld' }[k]; if (SN && mp) { SN.play(mp); return; } if (SN && SN.vol.sfx <= 0) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  if (!AC || AC.state === 'suspended') return;
  const f = { build: [220, 110, 0.18], combo: [440, 660, 0.25], star: [520, 880, 0.35], coin: [880, 1100, 0.05], snap: [660, 520, 0.04], tick: [300, 240, 0.04], splash: [500, 180, 0.08] }[k]; if (!f) return;
  const o = AC.createOscillator(), g = AC.createGain(); o.type = k === 'build' ? 'sine' : 'triangle';
  o.frequency.setValueAtTime(f[0], AC.currentTime); o.frequency.exponentialRampToValueAtTime(f[1], AC.currentTime + f[2]);
  g.gain.setValueAtTime(k === 'build' ? 0.12 : 0.05, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + f[2]);
  o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + f[2]);
}

// ---------- Hauptschritt ----------
let clockT = 0, saveT = 0, slowT = 0, followId = 0, dlgOpen = 0;
const dayLight = () => {
  const tt = S.time;
  let dark; if (tt < 0.2) dark = 1; else if (tt < 0.3) dark = 1 - (tt - 0.2) / 0.1; else if (tt < 0.74) dark = 0; else if (tt < 0.86) dark = (tt - 0.74) / 0.12; else dark = 1;
  const dusk = tt > 0.66 && tt < 0.88 ? 1 - Math.abs(tt - 0.78) / 0.1 : 0;
  const dawn = tt > 0.17 && tt < 0.36 ? 1 - Math.abs(tt - 0.26) / 0.1 : 0;
  return { dark, dusk: Math.max(0, dusk), dawn: Math.max(0, dawn) };
};
function step(dt) {
  if (dayPipe) { if (!live()) { dayRun(1e9); const d = dayRest; dayRest = 0; stepRest(d); return; } if (dayPipeF) { clockT += dt; updParts(dt); return; } dayPipeF = 1; if (!dayRun(6)) { clockT += dt; updParts(dt); return; } const d = dayRest; dayRest = 0; stepRest(d); return; }   // TEMPO: Tageswechsel läuft noch – Zeit steht so lange still
  clockT += dt;
  if (dlgOpen && !ZWEIT() /* 67-TEMPO */) { updParts(dt); return; }
  const prev = S.time; S.time += dt / DAY_SEC; S.fresh = 0;
  { const dd = S.time - prev; if (dd > 0 && dd < 0.5) { S.bkAcc = (S.bkAcc || 0) + dd; if (S.bkAcc >= (KRA() && KREATIV.laeuft ? 1 / 72 : 1 / 600)) { /* 34-KREATIV: beim Sprung alle 20 Spielminuten buchen */ bookDay(S.bkAcc); S.bkAcc = 0; } } }   // Einkommen sekündlich (alle 0,5 s bei 1×)
  if (dayQ.length && (dqMs < 4 || !live())) { const n0 = performance.now(), lv = live();   // TEMPO: Bild-Budget (dqMs wird je Bild in _tick zurückgesetzt; Reihenfolge bleibt, nur ggf. ein paar Schritte später)
    for (let k = 0; k < 8 && dayQ.length; k++) { if (lv && k && dqMs + performance.now() - n0 > 4) break; const p = dayQ.shift(); if (S.people.includes(p)) { dayBat(() => P().newDay(p, dayN)); personDay(p); } } dqMs += performance.now() - n0; }
  if (prev < 0.25 && S.time >= 0.25) { dayPipe = dayParts(); dayPipeF = 1; if (!dayRun(live() ? 6 : 1e9)) { dayRest = dt; return; } }   // TEMPO: Rest des Tages in den nächsten Bildern
  stepRest(dt);
}
function stepRest(dt) {   // TEMPO: zweite Hälfte von step (nach dem Tageswechsel)
  if (S.time >= 1) S.time -= 1;
  if (wegDirty) wegPruefen();   // WEG: nach Gelände-Änderung (ein Durchlauf)
  const tk = Math.floor(S.time * TPD); let guard = 0;
  while (S.tickOfDay !== tk && guard++ < 6) { S.tickOfDay = ((S.tickOfDay == null ? tk - 1 : S.tickOfDay) + 1) % TPD; S.tick++; if (window.EINKAUF) EINKAUF.tick(); P().tick(); events(); if (window.BALLSAAL33) BALLSAAL33.takt(); /* 33-BALL: Feier im Grand (nur am Tag der Feier) */ }   // 27B-DINGE: vor P().tick, damit Angekommene erst einkaufen
  P().move(dt); vanTick(dt); carTick(dt); busTick(dt); if (window.REPARATUR) REPARATUR.step(dt);   // REPARATUR R4: Schäden, Trupps (Spielzeit)
  if (window.WINTERD) try { WINTERD.step(dt); } catch (e) { /* 32-WINTER: Winterdienst (js/winter-dienst.js) */ }
  wilmaMove(dt); famStep();   // FAM
  if (window.TALENT) try { TALENT.uhr(S.time * 24); } catch (e) { /* egal */ }   /* TALENT: vergleicht nur die Stunde */
  for (const b of bubbles) { b.t += dt; if (b.follow) { b.x = b.follow.x; b.y = b.follow.y; } } bubbles = bubbles.filter(b => b.t < b.life);
  weather(dt); updParts(dt); wishBubbles(dt);
  slowT += dt; if (slowT > 1) { slowT = 0; calcHerz(); S.fame = S.ansehen; S.stars = S.stage; checkStage(); window.STORY && STORY.update(); }
}

// ---------- Akte: alle Daten einer Person für ui.file ----------
function actText(p) {
  const a = p.act, b = a.bid ? bOf(a.bid) : null, bn = b ? bnm(b) : '', th = a.then || {};
  if (p.queue) return t('s_a_queue');
  if (p.talkT > 0 && p.talkW) { const o = personById(p.talkW); if (o) return t('s_a_talk', { n: o.first }); }
  switch (a.type) {
    case 'schlaf': return t('s_a_schlaf');
    case 'arbeit': return t(p.pacht ? 's_a_pacht' : 's_a_arbeit', { b: bn });
    case 'schule': return t('s_a_schule');
    case 'bus': return t('s_a_bus');
    case 'fest': return t('s_a_fest');
    case 'weg': { const tb = th.bid ? bOf(th.bid) : null; return th.type === 'arbeit' ? t('s_a_wegArbeit', { b: tb ? bnm(tb) : '' }) : th.type === 'schule' || th.type === 'bus' ? t('s_a_wegBus') : th.see ? t('s_a_wegSee') : th.type === 'fest' ? t('s_a_wegFest') : tb && tb.id === p.home ? t('s_a_wegHeim') : t('s_a_weg', { b: tb ? bnm(tb) : '' }); }
    case 'drang': return t('s_u_' + (a.urge || p.urge), { b: a.see ? t('s_see') : bn });
    case 'zuhause': return t(a.sub === 'essen' ? 's_a_kocht' : a.sub === 'krank' ? 's_a_krank' : a.sub === 'hobby' ? 's_a_hobby_' + (['lesen', 'film', 'basteln', 'musik', 'kunst'].find(i => p.interests.includes(i)) || 'tv') : a.sub === 'flucht' ? 's_a_flucht' : 's_a_ruht');
    case 'freizeit': return a.sub === 'essen' ? t('s_a_isst', { b: bn }) : a.sub === 'einkauf' || a.sub === 'dinge' /* 27B-DINGE */ ? t('s_a_kauft', { b: bn }) : a.sub === 'trinken' ? t('s_a_trinkt', { b: bn }) : a.sub === 'helfen' ? t('s_a_hilft', { n: (personById(a.wem) || {}).first || '' }) : a.sub === 'kunde' ? t('s_a_kunde', { b: bn }) : a.see ? t('s_a_see') : t('s_a_frei', { b: bn });
  }
  return t('s_a_wartet');
}
function memText(m) {
  const o = m.w ? personById(m.w) : null, n = o ? o.first : m.n || t('s_jemand'),   /* FAM: m.n */ b = m.t ? (m.t === 'see' ? t('s_see') : bn(m)) : '', d = S.day - m.d;
  const when = d <= 0 ? t('s_heute') : d === 1 ? t('s_gestern') : t('s_vorTagen', { n: d });
  if (window.LW && (m.k === 'lwFrage' || m.k === 'lwKap' || m.k === 'lwLage')) return when + ': ' + LW.memText(m);   // 27B-MENSCHEN · 29-LAGE: lwLage
  let k = 's_m_' + m.k; if (m.k === 'geruecht') k = 's_m_geruecht_' + m.r; if (m.k === 'einzug') k = m.ok ? 's_m_einzugOk' : 's_m_einzug'; if (m.k === 'gespraech') k = m.e === 'herz' ? 's_m_gespraechHerz' : 's_m_gespraech'; if (m.k === 'umzugW') k = 's_m_umzugW_' + m.why;   // 29-MARKT
  const ab = (m.ab || []).map(personById).filter(Boolean).map(x => x.first).join(' & ');
  return when + ': ' + t(k, { n, b, a: m.von ? t('s_b_' + m.von) : '', th: m.th ? t('s_th_' + m.th) : '', ab: ab || t('s_jemand') });
}
// Mag nicht: vorerst aus Interessen/Eigenschaften abgeleitet
const DISLIKE = { ruhe: 'laerm', natur: 'abgas', lesen: 'laerm', tiere: 'abgas', duester: 'kitsch', sport: 'sitzen', tanz: 'langeweile', klatsch: 'einsam', kunst: 'grau', essen: 'hunger', arcade: 'frueh', film: 'langeweile', angeln: 'trubel', kegeln: 'einsam', trinken: 'sperrstunde', shopping: 'leer', autos: 'stau', basteln: 'wegwerfen', musik: 'stille' };
const DISLIKE_T = { fruehaufsteher: 'nachtlaerm', nachtaktiv: 'frueh', morgenmuffel: 'frueh', geizig: 'miete', eigenbroetler: 'trubel', angsthase: 'spuk', reizbar: 'warten', gewohnheitstier: 'wandel', pflichtbewusst: 'chaos', rebell: 'regeln', tierlieb: 'abgas', geniesser: 'hunger' };
function dislikesOf(p) { const o = []; for (const k of p.traits) if (DISLIKE_T[k]) o.push(DISLIKE_T[k]); for (const k of p.interests) if (DISLIKE[k]) o.push(DISLIKE[k]); return [...new Set(o)].slice(0, 5); }
// Zufriedenheit aufgeschlüsselt (dieselben Bausteine wie moodBase) – Wert −2 … +2 je Zeile, mit Grund
function satisOf(p) {
  const h = bOf(p.home), o = [], add = (k, v, why) => o.push({ id: k, name: t('s_sat_' + k), v: +clamp(v, -2, 2).toFixed(1), pct: Math.round(clamp((v + 2) / 4, 0, 1) * 100), why: why || '' });
  if (h) { const lg = lageOf(h), w = wohnwert(h), top = lg.items[0]; add('wohnen', w, t('s_lg_line', { l: lg.label, v: (lg.total > 0 ? '+' : '') + lg.total }) + (top ? ' · ' + top.name : '')); const fs = fanScore(p, h); if (fs) add('nachbarn', fs * 1.2, t(fs > 0 ? 's_satw_fan' : 's_satw_gegner')); if ((h.mf || 1) !== 1) add('miete', -rentUnmut(h) * 5, t(rentUnmut(h) >= 0.3 ? 's_satw_mieteHoch' : (h.mf || 1) > 1 ? 's_satw_mieteLage' : 's_satw_mieteTief')); }
  else add('wohnen', -2, t('s_satw_ohne'));
  if (p.role === 'erwachsen') add('arbeit', p.job ? 1 : -2, p.job ? t('s_satw_job') : t('s_satw_nojob'));
  let fun = 0; const seen = {}; for (const b of S.b) { const d = DB(b); if (b.closed || b.betrieb === 'leer' || seen[b.t] || !d.tags) continue; if (d.tags.some(tg => p.interests.includes(tg))) { seen[b.t] = 1; fun++; } }
  add('freizeit', fun >= 3 ? 2 : fun === 2 ? 1 : fun === 1 ? 0 : -1.5, fun ? t('s_satw_fun', { n: fun }) : t('s_satw_nofun'));
  add('steuern', -(S.tax.grund - 10) * 0.25, t(S.tax.grund > 12 ? 's_satw_taxHoch' : S.tax.grund < 9 ? 's_satw_taxTief' : 's_satw_taxOk'));
  add('stress', 1.5 - p.stress / 25, p.stress > 60 ? t('s_satw_stressHoch') : p.stress > 30 ? t('s_satw_stressMittel') : t('s_satw_stressTief'));
  return o.slice(0, 6);
}
function ownWishes(p, q) {
  const o = []; if (q) o.push(t('s_qw_' + q.wish, { b: q.lease ? nm(q.lease) : '' })); if (p.wish) o.push((window.LW && LW.wishText(p)) || t('s_wishText', { b: nm(p.wish) }));   // 27B-MENSCHEN
  if (window.EINKAUF) { const x = EINKAUF.text(p); if (x) o.push(x); }   // 27B-DINGE: spart auf / hätte gern
  if (p.role === 'erwachsen' && !p.job && !p.queue && !(p.main && p.first === 'Rosie')) o.push(t('s_w_job'));
  const open = tg => S.b.some(b => !b.closed && b.betrieb !== 'leer' && DB(b).tags && DB(b).tags.includes(tg));
  for (const k of p.interests) { if (o.length >= 2) break; if (!open(k)) o.push(t('s_w_int', { i: t('s_i_' + k) })); }
  const h = bOf(p.home); if (o.length < 2 && h && wohnwert(h) < 0) o.push(t('s_w_wohn'));
  if (o.length < 2 && !S.festN) o.push(t('s_w_fest'));
  if (!o.length) o.push(t(p.ziel === 'familie' ? 's_w_liebe' : 's_w_freunde'));
  return o.slice(0, 3);
}
function zielPct(p) { if (p.ziel === 'traum' && window.TALENT) return TALENT.zielPct(p); /* TALENT */ if (p.zielOk) return 100; const g = window.WOHL ? window.WOHL.zielGeld(p) : Math.max(0, p.geld);   /* WOHL: alte Skala */ switch (p.ziel) { case 'haus': return Math.round(clamp(g / 150, 0, 0.95) * 100); case 'laden': return Math.round(clamp(g / 90, 0, 0.95) * 100); case 'familie': return p.crush ? 60 : p.single ? 15 : 80; case 'karriere': return p.job ? Math.round(clamp(0.4 + perf(p) * 0.4, 0, 0.95) * 100) : 10; default: return Math.round(clamp(1 - p.stress / 80, 0.05, 1) * 100); } }
const safe2 = f => { try { return f(); } catch (e) { return ''; } };
function shiftText(p) { const s = shiftOf(p); return s && s.length >= 2 ? String(Math.floor(s[0])).padStart(2, '0') + ':00–' + String(Math.floor(s[1])).padStart(2, '0') + ':00' : ''; }
// FAM: Akte-Reiter „Familie“ – Generationen als Zeilen (alt → jung), lebende antippbar mit Bild, Fortgezogene/Fortgegangene als stille Chips
function famInfo(p) {
  if (!window.FAM || !p.fam) return null; const tr = FAM.tree(p); if (!tr) return null; let n = 0;
  const ch = e => { if (!e) return null; const o = e.st === 'da' ? personById(e.id) : null; if (o) n++; return { id: e.id, first: e.first || e.f || e.name, name: e.name, age: o ? o.age : e.age, st: o ? 'da' : e.seit ? 'seit' : e.st, lab: FAM.status(e), look: o ? P().lookNow(o) : null, tap: !!o, s: e.s }; };
  const row = (k, l) => ({ k, h: FAM.tx('rel_' + k), l: l.map(ch).filter(Boolean) });
  const pa = tr.pa ? ch(tr.pa) : null, st = tr.st, rk = st === 'f' ? 'rel_pa_f' : st === 'w' ? 'rel_pa_w' : st === 'e' ? 'rel_pa_e' : 'rel_pa_p';
  const paLine = pa ? FAM.tx(rk) + ' ' + pa.name + (pa.st === 'seit' ? ' · ' + pa.lab : '') : '';
  const rows = [row('gp', tr.gp), row('el', tr.el)], after = [row('ge', tr.ge), row('ki', tr.ki), row('ek', tr.ek)];
  const tb = p.fam.tb && bOf(p.fam.tb), baum = tb ? { x: tb.x * T + 8, y: tb.y * T + 8, txt: FAM.tx('baum') } : null;
  return { rows, after, pa, paLine, gb: p.fam.gb && p.fam.gb !== p.last ? FAM.tx('geb', { n: p.fam.gb }) : '', baum, n, ich: FAM.tx('tab') };
}
function famFriends(p) {   // FAM: 5–8 Freunde mit Stärke, darunter Bekannte (ohne Verwandte)
  const f = FAM.friends(p), mk = x => { const o = personById(x.id); return o ? { id: o.id, name: P().name(o), first: o.first, rel: x.s, look: P().lookNow(o), crush: p.crush === o.id, band: x.k ? FAM.tx('fr_' + x.k) : '' } : null; };
  return { fr: f.fr.map(mk).filter(Boolean), be: f.be.map(mk).filter(Boolean), beH: FAM.tx('bekannte') };
}
function person(id) {
  const p = id && typeof id === 'object' ? (id.ref || id) : personById(id) || [].concat(...S.queue.map(q => q.members)).find(m => m.id === id); if (!p || !p.stats) return null;
  const h = bOf(p.home), j = bOf(p.job), rel = Object.keys(p.rel).map(k => [personById(+k), p.rel[k]]).filter(x => x[0]).sort((a, b) => b[1] - a[1]);
  const mk = x => ({ id: x[0].id, name: P().name(x[0]), first: x[0].first, rel: x[1], look: P().lookNow(x[0]), crush: p.crush === x[0].id });
  const moodKey = p.mood > 3.5 ? 'super' : p.mood > 0.3 ? 'gut' : p.mood > -3.2 ? 'ok' : p.mood > -5 ? 'mies' : 'schlimm', formKey = p.form > 1.2 ? 'top' : p.form > 0.3 ? 'gut' : p.form > -0.8 ? 'ok' : 'mies';
  const lvl = Math.min(5, Math.floor(p.fav / 20)), why = [...new Set(p.why.map(w => w.k))], lwK = window.LW ? LW.known(p) : lvl >= 1 || p.mem.length > 3;   // 27B-MENSCHEN: Wissen bleibt (favMax), Erinnerungs-Hintertür raus
  const q = p.queue ? S.queue.find(x => x.id === p.queue) : null, fv = Object.keys(p.visits).sort((a, b) => p.visits[b] - p.visits[a])[0];
  return {
    id: p.id, ref: p, name: P().name(p), first: p.first, last: p.last, age: p.age, sex: p.sex, arch: p.arch, archName: t('s_arch_' + archOf(p)), role: p.role, main: !!p.main,
    job: p.main && p.first === 'Rosie' ? ((window.K3FIN && K3FIN.rosieJob()) /* K3-P7: nach der Amtsübergabe Bewohnerin */ || t('s_job_mayor')) : p.role === 'schueler' ? t('s_job_schueler') : p.role === 'rentner' ? (j && window.FIRMEN && FIRMEN.rentAufT ? FIRMEN.rentAufT(p, bn(j)) : t('s_job_rentner')) /* 29-FIRMA: arbeitet noch trotz Rente */ : p.pacht && j ? t('s_job_pacht', { b: bn(j) + (() => { const n = betriebeVon(p).length - 1; return n > 0 ? ftx(' + {n} weitere', ' + {n} more', { n }) : ''; })() /* 55 */ }) : j ? ((window.LB && LB.jobText ? (() => { try { return LB.jobText(p, j, bn(j)); } catch (e) { return null; } })() : null) /* LW3-3: „Polier bei …“ */ || t('s_job', { b: bn(j) })) : t('s_job_ohne'), jobId: p.job, home: h ? bn(h) : '–', homeId: p.home,
    doing: actText(p), gerade: actText(p), mood: Math.round(clamp((p.mood + 7.5) / 12, 0, 1) * 100), moodKey, moodText: t('s_mood_' + moodKey), form: p.form, formKey, formText: t('s_form_' + formKey),
    stress: Math.round(p.stress), puffer: Math.round(P().buffer(p) * 100), pressure: p.stress > 60, stufe: P().stufe(p), pressureText: p.stress > 60 ? t('s_druck', { w: why.map(k => t('s_why_' + k)).join(', ') || t('s_why_viel') }) : '',
    favColor: (c => c ? { id: c, name: t('s_c_' + c) } : null)(p.look.fav || String(p.look.top || '').split(':')[1] || p.look.color || ''), favWorn: String(p.look.top || '').split(':')[1] === (p.look.fav || String(p.look.top || '').split(':')[1]),
    zielProgress: zielPct(p), wishes: ownWishes(p, q), typ: t('s_arch_' + archOf(p)), dislikes: dislikesOf(p).map(k => ({ id: k, name: t('s_dl_' + k) })), satis: satisOf(p),
    housing: h ? { sit: wohnSit(p).id, sitText: t('s_ws_' + wohnSit(p).id), sitWhy: t(wohnSit(p).why) + wmWhyLine(p) /* 29-MARKT D */ + ((!p.gast /* 32-ABRISS */ && window.BAUANTRAG && BAUANTRAG.wohnHinweis(p)) ? ' · ' + BAUANTRAG.wohnHinweis(p) : ''),   /* BAUANTRAG: Grund für eng ohne Umzug */ unit: DB(h).units ? (p.unit || 0) + 1 : 0, units: DB(h).units || 0, name: bn(h), wert: +wohnwert(h).toFixed(1), fx: effectsAt(h.x, h.y), miete: Math.round(rentOf(p)), mieteM: p.gast ? 0 /* 32-ABRISS */ : Math.round(rentDay(h, unitN(h.id, p.unit || 0)) * MONTH_DAYS), mit: unitOf(h.id, p.unit || 0).filter(o => o.id !== p.id).map(o => ({ id: o.id, first: o.first })), land: landValue(h.x, h.y) } : null,
    family: S.people.filter(o => o.id !== p.id && o.last === p.last && o.home === p.home).map(o => ({ id: o.id, name: P().name(o), first: o.first, look: P().lookNow(o), age: o.age })), known: lwK, lvK: window.LW ? LW.lvlK(p) : lvl, schichtText: p.job ? (safe2(() => shiftText(p)) || '') : '',
    konto: Math.round(p.geld), wealth: t('s_wl_' + wealthOf(p)), wohl: window.WOHL && p.role !== 'schueler' && !window.WOHL.istKind(p) ? (() => { const c = Object.assign(wctx(p), { gearbeitet: true }), w = window.WOHL.wohlOf(p), hl = window.WOHL.hilfe(p, c); return { k: window.WOHL.wealthOf(p), lohn: Math.round(window.WOHL.lohnOf(p, c)) + chefAnteil(p) /* 54 */, spar: Math.round(window.WOHL.sparquote(p, c) * 100), sach: Math.round(w.wv || 0), autoK: w.autoK != null ? w.autoK : p.auto ? p.auto.k : null, boot: !!w.boot, wunsch: window.WOHL.wunsch(p), hilfe: hl ? hl.art : null, sozial: !!p.sozial, miete: Math.round(window.WOHL.fixkosten(p, c).miete) }; })() : null,   /* WOHL */ ziel: p.ziel, zielText: (p.ziel === 'traum' && window.TALENT ? TALENT.zielText(p) : t('s_ziel_' + p.ziel)) + (p.zielOk ? ' ✓' : ''), leistung: p.job ? Math.round(perf(p) * 100) : null, lieblingsort: fv ? (fv === 'see' ? t('s_see') : nm(fv)) : '',
    traits: p.traits.map(k => ({ id: k, name: t('s_tr_' + k), known: lwK })), interests: p.interests.map(k => ({ id: k, name: t('s_i_' + k) })), group: p.group ? t('s_grp_' + p.group) : '',
    friends: window.FAM && p.fam ? famFriends(p).fr : rel.filter(x => x[1] > 25).slice(0, 4).map(mk), known2: window.FAM && p.fam ? famFriends(p) : null, fam: famInfo(p),   /* FAM */ foes: rel.filter(x => x[1] < -15).slice(-3).reverse().map(mk), crush: p.crush ? (personById(p.crush) || {}).first || null : null,
    memories: p.mem.slice(-12).reverse().map(m => { m.fix = 1; return memText(m); }),   /* gezeigte Einträge sind ab jetzt unveränderlich */
    wish: q ? t('s_qw_' + q.wish, { b: q.lease ? nm(q.lease) : '' }) : p.wish ? ((window.LW && LW.wishText(p)) || t('s_wishText', { b: nm(p.wish) })) : '', hearts: lvl,   /* 27B-MENSCHEN: manche verraten den Wunsch nur ungefähr */ fav: p.fav, heartsName: t('s_fav' + lvl),
    needs: Object.assign({}, p.needs), look: P().lookNow(p), baseLook: p.look, x: p.x, y: p.y, inside: p.st === 'in' || p.st === 'away', following: followId === p.id, queue: p.queue || 0,
    marks: [t('s_p_' + p.look.hair.style) + ' (' + t('s_c_' + p.look.hair.color) + ')'].concat([p.look.head, p.look.glasses && 'brille_' + p.look.glasses, p.look.accessory && p.look.accessory[0]].filter(Boolean).map(x => t('s_p_' + String(x).split(':')[0]))),
    actions: (p.queue ? [] : [{ id: 'follow', label: t(followId === p.id ? 's_unfollow' : 's_follow'), fn: () => follow(followId === p.id ? 0 : p.id) }]).concat(p.stress > 60 && !p.queue ? [{ id: 'help', label: t('s_helpBtn'), fn: () => helpPerson(p.id) }] : []),
  };
}
function follow(id) { followId = id && id.id ? id.id : +id || 0; if (followId) stat('follow'); emit('event', { type: 'follow', id: followId }); return followId; }
function followPos() { if (!followId) return null; const p = personById(followId); if (!p) { followId = 0; return null; } if (p.st === 'in') { const b = bOf(p.loc); if (b) { const d = DB(b); return [(b.x + d.w / 2) * T, (b.y + d.h / 2) * T]; } } return [p.x, p.y]; }
function stat(k, n) { S.stat[k] = (S.stat[k] || 0) + (n || 1); }
// FIRMTEXT: klare Firmen-Texte im Gebäude-Fenster (DE/EN direkt hier, damit 0.25a und 0.26 gleich sind)
const fzeile = (o, x) => { const i = o.lines.indexOf(o._bz); o.lines.splice(i < 0 ? 0 : i + 1, 0, x); };   // FIRMTEXT2: Firmen-Zeile direkt unter die Besitz-Zeile
const ftx = (de, en, o) => { let s = window.LANG === 'en' ? en : de; for (const k in o || {}) s = s.split('{' + k + '}').join(o[k]); return s; };
function firmaSub(b, L) { const F = b.firma, lv = F ? F.lv : 0, a0 = F ? firmaLage(b).a : 1, a1 = firmaLage(b, lv + 1).a, alt = F ? firmaInc(b) : 0, erg = (inc, a) => inc * (a * FIRMA_VAR - FIRMA_FIX) * ECO, e = v => (v < 0 ? '−' : '') + fmtG(Math.abs(v));   // FIRMA26: ehrliche Vorschau mit der Auslastung der neuen Stufe
  return F ? ftx('Firma {a} → {b}: ca. {y} → {x}\u00a0G je Tag (läuft dann auf {p}\u00a0%). Die Fixkosten steigen mit.', 'Company {a} → {b}: about {y} → {x}\u00a0G a day (then running at {p}\u00a0%). Fixed costs rise too.', { a: lv, b: lv + 1, p: Math.round(a1 * 100), y: e(erg(alt, a0)), x: e(erg(L.inc, a1)) })
    : ftx('Bleibt Stadtbetrieb. Jetzt ca. {x}\u00a0G je Tag (liefe auf {p}\u00a0%), feste Kosten {y}\u00a0G je Tag. Fehlen Personal, Ware oder Kunden, macht sie Verlust.', 'Stays town-run. Right now about {x}\u00a0G a day (would run at {p}\u00a0%), fixed costs {y}\u00a0G a day. Without staff, goods or customers it loses money.', { x: (erg(L.inc, a1) < 0 ? '' : '+') + e(erg(L.inc, a1)), p: Math.round(a1 * 100), y: e(L.inc * FIRMA_FIX * ECO) }); }
function buildingInfo(b) {
  if (typeof b !== 'object') b = bOf(b); if (!b) return null;
  const d = DB(b), e = effectsAt(b.x, b.y), res = resOf(b.id).slice(), st = staffOf(b), pa = b.paechter ? personById(b.paechter) : null;
  const o = { id: b.id, t: b.t, name: bn(b), desc: d.desc, closed: !!b.closed, open: isOpen(b), landValue: landValue(b.x, b.y), fx: e, wohnwert: d.cap ? +wohnwert(b).toFixed(1) : null,
    units: d.units ? Array.from({ length: d.units }, (_, u) => { const oc = inUnit(b, u); return { n: u + 1, people: oc.map(p => ({ id: p.id, name: P().name(p), first: p.first })), label: !oc.length ? t('s_u_frei') : oc.length > 1 && oc.every(p => p.last === oc[0].last) ? t('s_fam', { n: oc[0].last }) + ' (' + oc.length + ')' : oc.map(p => p.first).join(', ') + (oc.length > 1 && oc.some(p => p.hh !== oc[0].hh) ? ' · ' + t('s_u_wg') : '') }; }) : null,
    residents: res.map(p => ({ id: p.id, name: P().name(p) })), cap: d.cap || 0, jobs: d.jobs || 0, staff: st.map(p => ({ id: p.id, name: P().name(p), da: p.loc === b.id && p.st === 'in' })), eingeschraenkt: !!d.jobs && !b.closed && b.betrieb !== 'leer' && st.length < d.jobs,
    lease: !!d.lease, betrieb: b.betrieb, paechter: pa ? { id: pa.id, name: P().name(pa) } : null, leistung: d.jobs ? Math.round(leistung(b) * 100) : null, mf: b.mf || 1,
    kunden: b.cust, kundenGestern: b.custY, earned: Math.round(b.earned), stock: d.ware ? Math.round(b.stock) : null, supply: b.supply || null, supplyText: b.supply ? t('s_sup_' + b.supply) : '', miete: Math.round((d.miete || 0) * (b.mf || 1)), gewinn: Math.round((d.gewinn || 0) * zf(b)) /* 71-ERTRAG */, up: d.up || 0, reno: b.closed ? RENO[b.t] || 0 : 0, inside: b.inside.length,
    drinnen: (b.inside || []).map(personById).filter(p => p && p.job !== b.id && p.home !== b.id).map(p => ({ id: p.id, name: P().name(p) })),   // 28-WERHIER: Kunden/Gäste/Besuch (Reihenfolge = Eintritt)
    chef: (() => { const F = b.firma, ow = F && F.owner ? personById(F.owner) : null; if (ow) return { id: ow.id, name: P().name(ow), r: 'inhaber' }; if (pa && b.betrieb === 'pacht') return { id: pa.id, name: P().name(pa), r: b.gruender === pa.id ? 'inhaber' : 'pacht' }; return null; })(),   // 28-WERHIER
    fans: (d.fans || []).map(k => t('s_g_' + k)), gegner: (d.gegner || []).map(k => t('s_g_' + k)) };
  o.lines = [];
  { const cc = coverCount(b); if (cc) o.lines.push(t('s_bi_cover', { n: cc.n, m: cc.tot }) + ' · ' + t(d.sicher ? 's_bi_coverPol' : d.arzt ? 's_bi_coverArzt' : d.feuer ? 's_bi_coverFeuer' : d.spiel ? 's_bi_coverSpiel' : d.kita ? 's_bi_coverKita' : d.post ? 's_bi_coverPost' : d.apo ? 's_bi_coverApo' : d.buch ? 's_bi_coverBuch' : d.kirche ? 's_bi_coverKirche' : d.gem ? 's_bi_coverGem' : d.jugend ? 's_bi_coverJugend' : d.pizza ? 's_bi_coverPizza' : 's_bi_coverSchule')); if (d.schule) o.lines.push(t('s_bi_schueler', { n: S.people.filter(p => p.role === 'schueler' && schoolFor(p) === b).length })); }
  if (b.closed) o.lines.push(o.reno ? t('s_bi_closed', { g: o.reno }) : t('s_bi_closedFree'));
  if (b.ohneWeg) o.lines.unshift(t('w_bi_warten')); else if (b.keinWeg) o.lines.unshift(t('w_bi_kein'));   // WEG
  o.ohneWeg = !!b.ohneWeg; o.keinWeg = !!b.keinWeg;
  if (d.lease && !b.closed && b.betrieb === 'leer') o.lines.push(t('s_bi_leer'));
  else if (d.gewinn && !b.closed && !d.fixed) { const st = bStat(b) || {}, gt = Math.round((st.inD || 0) - (st.upD || 0)); o.besitz = b.betrieb === 'pacht' ? 'pacht' : 'stadt'; o.eigen = !!b.eigen; o.lines.push(o._bz = b.betrieb === 'pacht' && b.eigen ? ftx('Gehört {n} – du bekommst {g} G Gewerbesteuer je Tag', 'Owned by {n} – you get {g} G business tax a day', { n: pa ? P().name(pa) : '?', g: fmtG(Math.max(0, gt)) }) /* FIRMA26 */ : b.betrieb === 'pacht' ? ftx('Verpachtet an {n} – du bekommst {g} G je Tag', 'Leased to {n} – you get {g} G a day', { n: pa ? P().name(pa) : '?', g: fmtG(Math.max(0, gt)) }) : ftx('Stadtbetrieb – Gewinn geht an die Stadt ({g} G je Tag)', 'Town-run – profit goes to the town ({g} G a day)', { g: (gt < 0 ? '−' : '') + fmtG(Math.abs(gt)) })); }   // FIRMTEXT2: Besitz-Zeile immer
  if (d.jobs && !b.closed && b.betrieb !== 'leer' && b.betrieb !== 'pacht' && (b.staff || 0) < d.jobs) o.lines.unshift(t('s_bi_staffSucht', { n: b.staff || 0, m: d.jobs }));
  if (d.cap) { let hl = t('s_bi_home', { n: res.length, c: d.cap, m: o.miete, w: t('s_ww' + (o.wohnwert > 1 ? 2 : o.wohnwert > -0.5 ? 1 : 0)) }); if (!d.miete && b.t === 'hof') hl = ftx('Hof-Familie {n}/{c} · wohnt mietfrei (gehört zum Hof)', 'Farm family {n}/{c} · lives rent-free (part of the farm)', { n: res.length, c: d.cap }); else if (!d.miete) hl = hl.replace(/(Miete|rent) 0\u00a0G\/(Monat|month)/, ftx('mietfrei', 'rent-free')); o.lines.push(hl); }   // FIRMTEXT: Hof mietfrei ist gewollt (miete: 0)
  if (d.jobs && b.betrieb !== 'leer' && !b.closed) o.lines.push(t(o.eingeschraenkt ? (st.length ? 's_bi_jobsLow' : 's_bi_jobsNone') : 's_bi_jobs', { n: st.length, c: d.jobs, l: o.leistung }));
  if (d.exp && b.betrieb !== 'leer') o.lines.push(t('s_bi_kunden', { n: b.cust, y: b.custY, e: Math.round(b.earned) }));
  for (const l of ketteLines(b)) o.lines.push(l);
  if (d.rooms && !b.closed) o.lines.unshift(...gastLines(b, d));   // WELLE 1: Motel   // 28-GAST: Quellen- + Bremse-Zeile
  if (KOMBO_P[b.t] && !b.closed) { const kl = komboLine(b); if (kl) o.lines.splice(Math.min(2, o.lines.length), 0, kl); o.kombo = komboOf(b).map(nm); }   // WELLE 1: Kombo-Bonus im Gebäudefenster
  if (d.saison && !saisonOk(d)) o.lines.unshift(t('s_bi_saison'));
  if (d.haendler && !b.closed && b.betrieb !== 'leer') { o.lines.push(t('s_au_line', { n: b.sold || 0, m: b.miss || 0 })); if (b.betrieb === 'pacht') { if (b.sortP !== b.paechter) sortWahl(b); const pp = personById(b.paechter); o.lines.push(t('s_au_pacht', { s: t('s_au_' + (b.sort || 'm')), n: pp ? pp.first : '?' })); } else o.sort = { cur: b.sort || 'm', label: t('s_au_sort'), opts: ['g', 'm', 't'].map(k => ({ id: k, label: t('s_au_' + k) })), hint: t('s_au_h' + (b.sort || 'm')), set: k => { b.sort = k; b.sold = 0; b.miss = 0; stat('sortiment'); } }; }
  if (d.bau && !b.closed && b.betrieb !== 'leer') o.lines.push(t('s_bau_line', { n: Math.round((1 - bauF()) * 100) }));
  if (d.taxi) o.lines.push(t('s_bi_cover', { n: coverCount(b).n, m: coverCount(b).tot }) + ' · ' + t('s_taxi_line'));
  if (d.ware && b.betrieb !== 'leer') o.lines.push(t('s_bi_ware', { n: o.stock, s: b.kette && Object.keys(b.kette).length ? t(Object.values(b.kette).every(x => x === 1) ? 's_sup_ort' : Object.values(b.kette).some(x => x === 1) ? 's_sup_teil' : 's_sup_fern') : o.supplyText || '–' }));
  if (b.t === 'feld' && b.brach) o.lines.push(t('s_bi_brach'));
  if (o.fans.length || o.gegner.length) o.lines.push((o.fans.length ? t('s_bi_fans', { f: o.fans.join(', ') }) : '') + (o.fans.length && o.gegner.length ? ' · ' : '') + (o.gegner.length ? t('s_bi_gegner', { f: o.gegner.join(', ') }) : ''));
  // POLISH: Lärm/Abgas-Zahlen nicht mehr als Textzeile – die Ausstrahlung zeigt das schon
  if (d.cap) { const lg = lageOf(b); o.lage = lg; if (res.length && rentUnmut(b) >= 0.3) o.lines.push(t('s_bi_mieteUnmut'));
    if (d.miete && !b.eigen) { const rv = RENT_PKT[rentLv(b)], tot = lg.total + rv, key = tot >= 8 ? 'top' : tot >= 4 ? 'gut' : tot >= -1 ? 'normal' : tot >= -5 ? 'maessig' : 'schlecht'; o.lage = Object.assign({}, lg, { total: tot, label: t('s_lg_' + key), items: (rv ? [{ name: t('s_rentT') + ' ' + t('s_rent' + rentLv(b)), v: rv, n: 1 }] : []).concat(lg.items) }); } }   // 31-MIETLAGE: Miete zählt sichtbar zur Lage
  else if (d.au) o.au = d.au;
  if (d.haendler) o.lines = o.lines.filter(l => l.indexOf(t('s_bi_kunden', { n: 0, y: 0, e: 0 }).slice(0, 6)) !== 0);
  if (o.lines.length > 5) o.lines = o.lines.filter(l => !(o.fans.length || o.gegner.length) || l.indexOf(t('s_bi_fans', { f: o.fans.join(', ') }).slice(0, 6)) !== 0 && l.indexOf(t('s_bi_gegner', { f: '' }).slice(0, 6)) !== 0);
  o.actions = [];
  if (BDEF[b.t].lvs) { const n = nextLv(b), max = BDEF[b.t].lvs.length; o.lv = b.lv || 1; o.lvMax = max; o.name = bn(b) + ' · ' + t('s_up_stufe2', { n: o.lv, m: max });
    if (n && !b.closed) { const who = upOwner(b), nx = t('s_b_' + b.t + '_' + (o.lv + 1)); if (who === 'stadt') { o.actions.push({ id: 'up', cost: upC(n), label: t('s_up_btn', { b: nx, g: upC(n) }), fn: () => upgrade(b) }); if (n.jobs > (d.jobs || 0)) { const frei = S.people.filter(p => p.role === 'erwachsen' && !p.job).length, fehlt = n.jobs - st.length; if (fehlt > frei) o.lines.push(t('s_up_personal', { n: n.jobs, f: frei })); } } else o.lines.push(t(b.antrag ? 's_up_antragDa' : who === 'paechter' ? 's_up_selbstP' : 's_up_selbst', { b: nx })); } }
  if (d.isBank && !b.closed) { const main = b === bankB(); o.lines.unshift(t('s_bkg_typ2'), t('s_bkg_line2', { k: fmtG(bankLimitOf(d)), z: Math.round(bankR().loan * 100), r: t('s_bk_' + (S.bankRate || 'mittel')) }) + (main ? ' · ' + t('s_bkg_gew', { g: fmtG((S.rateT && S.rateT.zins) || 0) }) : '')); if (main) o.actions.push({ id: 'bank', label: t('s_bkg_open'), fn: () => setTimeout(() => window.ui && ui.bank && ui.bank(), 0) }); }   // BANKKNOPF: klare Bank-Zeile (echter Kreditzins statt Ertrags-Faktor) + Knopf „Bank öffnen“
  if (b.t === 'bushalt' && (b.lv || 1) > 1) o.lines.push(t('s_bus_line', { n: (b.lv - 1) * 4 }));
  if (b.garden && b.garden.length) o.lines.push(t('s_ga_line', { l: b.garden.map(k => t('s_ga_' + k)).join(', ') }));
  if (FIRMA[b.t] && b.firma && !b.closed && b.betrieb !== 'leer') { const F = b.firma, I = firmaInfo(b), ow = I.owner, sg = v => (v < 0 ? '−' : '+') + fmtG(Math.abs(v)), L = firmaL(b, F.lv), W = I.warnung, ws = W ? W.stufe : 0; o.firma = I;   // FIRMA26: Firmen-Abschnitt der Karte (3 Zeilen: Firma + Gewinn · Auslastung mit Gründen · Warnung/nächster Schritt)
    let c = ws === 2 ? ftx('Minus seit {m} Tagen', 'In the red for {m} days', { m: W.minusTage }) + (ow ? ftx(' – Rücklage reicht {d} Tage. ', ' – reserve lasts {d} days. ', { d: I.ruecklageTage != null ? I.ruecklageTage : '–' }) : ftx(' – das zahlt die Stadtkasse. ', ' – the town coffers pay for it. '))
      : ws === 3 ? ftx('Not – Kurzarbeit. ', 'In trouble – short-time work. ') : ws === 4 ? (ow ? ftx('Schließt in {d} Tagen, wenn es nicht besser wird. ', 'Closes in {d} days unless things improve. ', { d: W.endeIn != null ? W.endeIn : 0 }) : ftx('Brief im Postfach: schließen, verkleinern oder weitermachen? ', 'Letter in the mailbox: close, downsize or carry on? ')) : ws === 1 && I.auslastung < 60 ? ftx('Engpass. ', 'Bottleneck. ') : '';
    if (I.flaute && I.flaute.ab > S.day) c += ftx('Flaute in {o} in {n} Tagen angekündigt. ', 'Slump in {o} announced in {n} days. ', { o: I.flaute.ort, n: I.flaute.ab - S.day });
    fzeile(o, c + I.naechster);
    fzeile(o, ftx('Firma läuft auf {p}\u00a0%', 'Company runs at {p}\u00a0%', { p: I.auslastung }) + (I.gruende.length ? ': ' + I.gruende.map(x => x.t + ' ' + (x.p > 0 ? '+' : '−') + Math.abs(x.p) + '\u00a0%').join(' · ') : ftx(' · rund', ' · smoothly')) + (I.schonfrist ? ftx(' · Schonfrist {n} Tage', ' · grace period {n} days', { n: I.schonfrist }) : ''));
    fzeile(o, (ow ? ftx('Firma von {n}: „{f}“', 'Company of {n}: “{f}”', { n: ow.name.split(' ')[0], f: F.name }) : ftx('Stadt-Firma „{f}“', 'Town company “{f}”', { f: F.name })) + ' · ' + F.lv + '/3 · ' + ftx('heute {h}\u00a0G', 'today {h}\u00a0G', { h: sg(I.gewinnHeute) }) + (I.gewinnGestern != null ? ftx(' · gestern {g}\u00a0G', ' · yesterday {g}\u00a0G', { g: sg(I.gewinnGestern) }) : ''));
    if (o.lines.length > 6) { const pf = [t('s_bi_fans', { f: '' }).slice(0, 6), t('s_bi_gegner', { f: '' }).slice(0, 6)]; o.lines = o.lines.filter(l => !pf.some(q => l.indexOf(q) === 0)); }   // Handy: Karte kurz halten
    if (ow) { const K = I.kauf; if (K && K.ok) o.actions.push({ id: 'firmaBuy', cost: K.preis, label: ftx('Firma abkaufen ({g}\u00a0G an {n})', 'Buy the company ({g}\u00a0G to {n})', { g: fmtG(K.preis), n: ow.name.split(' ')[0] }), sub: ftx('Danach Stadt-Firma: Gewinn und Risiko bei dir.', 'Then a town company: profit and risk are yours.') + (b.betrieb === 'pacht' ? ftx(' Die Pacht endet. ', ' The lease ends. ') : ' ') + K.t, fn: () => firmaBuy(b) }); }
    else { { const fz = window.FIRMEN && FIRMEN.ofB ? FIRMEN.ofB(b) : null; if (fz && FIRMEN.menu) o.actions.push({ id: 'fimenu', label: ftx('Zur Firma „{f}“', 'To the company “{f}”', { f: fz.name }), fn: () => setTimeout(() => FIRMEN.menu({ fid: fz.id }), 0) }); }   /* 32-FIRMA */
      if (L && !I.bestand) o.actions.push({ id: 'firma', cost: L.cost, label: ftx('Firma vergrößern ({g}\u00a0G)', 'Enlarge the company ({g}\u00a0G)', { g: fmtG(L.cost) }), sub: firmaSub(b, L), fn: () => window.ui && ui.firmaDlg ? ui.firmaDlg(b) : firmaUp(b) });
      if (!I.werbung && firmaWbHilft(firmaLage(b).r)) { const wc = firmaWbCost(b), hilft = true; o.actions.push({ id: 'werbung', cost: hilft ? wc : 0, label: ftx('Werbung {d} Tage ({g}\u00a0G)', 'Advertise for {d} days ({g}\u00a0G)', { d: FT.wb, g: fmtG(wc) }), sub: hilft ? ftx('Hilft gerade: +20\u00a0% Aufträge, solange Kunden oder Abnehmer fehlen.', 'Helps right now: +20\u00a0% orders while customers or buyers are missing.') : ftx('Bringt gerade nichts – die Bremse liegt woanders.', 'Would not help right now – the brake is elsewhere.'), fn: () => firmaWerbung(b) }); } } }
  else if (FIRMA[b.t] && !b.firma && !b.closed && b.betrieb !== 'leer') { const z = firmaSchritt(b), L = firmaL(b, 0); if (z) { if (b.betrieb === 'pacht') { const q = t('s_up_selbstP', { b: '\u0001' }).split('\u0001')[0].slice(0, 14); if (q) o.lines = o.lines.filter(l => l.indexOf(q) !== 0); } fzeile(o, z); }   // FIRMA26: genau ein nächster Schritt (alte Pächter-Zeile entfällt dann)
    /* 32-FIRMA: kein „Firma gründen“ mehr auf der Karte – gegründet wird nur im Firmen-Menü (Firmenschild oben links) */ }
  if (!d.paint) { const mc = moveCost(b); o.actions.push({ id: 'move', cost: mc, label: t('s_mv_btn') + (mc ? ' (' + mc + '\u00a0G)' : ''), fn: () => window.ui && ui.moveB && ui.moveB(b) }); }
  if (b.closed) o.actions.push({ id: 'reno', cost: o.reno || 0, label: o.reno ? t('s_btnReno', { g: o.reno }) : t('s_btnRenoFree'), fn: () => renovate(b) });
  if (d.lease && !b.closed) { if (b.betrieb !== 'stadt' && !(b.eigen && b.betrieb === 'pacht')) o.actions.push({ id: 'stadt', label: b.betrieb === 'pacht' ? ftx('Pacht kündigen', 'End the lease') : t('s_btnStadt'), fn: () => setBetrieb(b, 'stadt') });   /* FIRMA26: klarer Name; eigener Laden (BAUANTRAG) kann nicht gekündigt werden */ if (b.betrieb === 'stadt') o.actions.push({ id: 'pacht', label: t('s_btnPacht'), fn: () => setBetrieb(b, 'pacht') }); }
  if (d.cap && d.miete && (S.flags.mieteOk || S.flags.free || (S.story && S.story.done.zuzug) || !window.STORY)) { o.rent = { lv: rentLv(b), unmut: +rentUnmut(b).toFixed(2), opts: RENT.map((f, i) => ({ lv: i, label: t('s_rent' + i), g: Math.round(d.miete * f), hint: t('s_rentH' + i) })), set: i => setRent(b, RENT[i]) }; }
  if (d.lease && d.gewinn && !b.eigen && (b.betrieb === 'pacht' || b.betrieb === 'leer')) { o.pachtSel = { lv: pachtLv(b), warn: (() => { const pp = personById(b.paechter); return pp ? (pp.pachtNot || 0) >= 3 : false; })(), opts: (() => { const st = bStat(b) || {}, cur = PACHT[pachtLv(b)], live = b.betrieb === 'pacht' && (st.inD || 0) > 0; return PACHT.map((f, i) => ({ lv: i, label: t('s_pacht' + i), g: Math.max(0, Math.round(live ? (st.inD || 0) * f / cur - (st.upD || 0) : d.gewinn * zf(b) /* 71-ERTRAG */ * 0.55 * f / MONTH_DAYS * taxW() * ECO)), hint: t('s_pachtH' + i) })); })(), set: i => setPacht(b, i) }; }   // 31-PACHT
  if (window.WARN49) try { WARN49.zeilen(b, o); } catch (e) { console.warn('49-FIRMA', e); }   /* 49-FIRMA: ein Hinweis-Kasten statt drei Sätzen */
  return o;
}

// ---------- Speichern ----------
// Leistung: Auto-Speichern im Leerlauf (requestIdleCallback), alle 60 s und beim Tageswechsel
let saveP = 0; const saveSoon = () => { if (saveP) return; saveP = 1; let w = 0; const go = () => { if (((window.FAM && FAM.busy()) || dayPipe) && w++ < 30) { setTimeout(go, 120); return; }   /* TEMPO: auch der Tageswechsel */ saveP = 0; if (KRA() && KREATIV.sparen()) return; /* 34-KREATIV: nur das automatische Speichern wird beim Vorspulen gedrosselt */ save(); };   /* FAM: erst speichern, wenn der Familien-Tag fertig ist (sonst flush = Ruckler) */ if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 2000 }); else setTimeout(go, 0); };
let dayQ = [], dayN = 0;
function save(sofort) {   // 32-SPEICHER: gepackt über js/speicher.js (gestaffelt, sofort=true packt sofort); ohne speicher.js wie früher
  const mach0 = () => {   /* 34-KREATIV: Hülle unten */
    dayFlush(); baseFlush();   // TEMPO: angefangener Tageswechsel / Stimmungs-Häppchen zuerst fertig
    if (window.FAM && FAM.busy()) try { FAM.flush(); } catch (e) { try { FAM.reset(); } catch (e2) { /* egal */ } }   // FAM: Rest des Familien-Tags vor dem Speichern
    saveTer(); if (flOn()) FLAECHE.speichern(S); const c = V() ? V().camSave() : null;   // FLAECHE: Flächen-Karte als Lauflängen-Text (S.flR) + S.fl
    const cp = p => { const o = Object.assign({}, p); delete o.mod; delete o._lk; delete o._lkK; delete o._px; delete o._py; delete o._dir; delete o._spr; delete o._fig; delete o._figL; delete o._sd; /* 32-SPEICHER: _sd = Zeichen-Reihenfolge (render) */ o.path = null; return o; };
    return Object.assign({}, S, { people: S.people.map(cp), queue: S.queue.map(q => Object.assign({}, q, { members: q.members.map(cp) })), cam: c }); };
  const mach = () => KRA() ? KREATIV.echt(mach0) : mach0();   /* 34-KREATIV: Foto-Licht und Foto-Wetter kommen nie in den Spielstand */
  if (window.FWSPEICHER) { try { FWSPEICHER.schreiben(SAVE, mach, sofort === true); } catch (e) { console.warn(e); } return; }   // 32-SPEICHER: Fehler beim Schreiben → Hinweis kommt aus speicher.js
  try { localStorage.setItem(SAVE, JSON.stringify(mach())); } catch (e) { /* kein Speicher */ }
}
function migrateEarned(s) {   // alte Stände: b.earned war ~600× zu groß → einmalig auf eine ehrliche Schätzung deckeln (Geld selbst bleibt unverändert)
  s.flags = s.flags || {}; if (s.flags.earnFix) return; s.flags.earnFix = 1;
  for (const b of s.b || []) { const d = BDEF[b.t]; if (!d || !b.earned) continue; const days = Math.max(1, (s.day || 0) - (b.built || 0) + 1), est = ((d.gewinn || 0) / MONTH_DAYS * days + (b.firma ? FIRMA_LV[Math.max(0, b.firma.lv - 1)].inc * days : 0)) * ECO * 2 + 50; if (b.earned > est) b.earned = Math.round(est); } }
function migrateBank(s) {   // Bank braucht jetzt das Gebäude „Fogwick Savings“: wer die Bank schon nutzte, behält sie still (nichts geht verloren) + Hinweisbrief
  s.flags = s.flags || {}; if (s.flags.bankMig) return; s.flags.bankMig = 1;
  if (!(s.stage >= 1 || s.loan || s.bankRate || (s.stat && s.stat.kredit)) || (s.b || []).some(b => b.t === 'sparkasse')) return;
  s.flags.bankAlt = 1; s.post = s.post || []; s.post.push({ id: s.nextId++, day: s.day || 0, read: 0, kind: 'info', who: 'Rosie Crane', title: t('s_bkg_mig_t'), lines: [t('s_bkg_mig1'), t('s_bkg_mig2')] }); }
function pqDreh() { for (const b of S.b) { if (!b._pqd) continue; delete b._pqd; const c0 = rotOf(b), cs = b.r ? [1, 3] : [0, 2], sc = r => { b.q = r; const [dx, dy] = doorOf(b); let n = 99; for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) if (Math.abs(i) + Math.abs(j) < n && isRoad(dx + i, dy + j)) n = Math.abs(i) + Math.abs(j); return n; }; let best = c0, bs = sc(c0); for (const r of cs) { const n = sc(r); if (n < bs) { bs = n; best = r; } } b.q = best; } }   // PQ: verlorene Drehung wiederherstellen – gleiche Achse wie b.r, Tür zur nächsten Straße
function migrate(s) { for (const b of s.b || []) { delete b.moving; if (b.q != null && !(Number.isInteger(b.q) && b.q >= 0 && b.q <= 3)) { if (b.pq == null && typeof b.q === 'number') b.pq = b.q; delete b.q; b._pqd = 1; } }   /* PQ: alte Stände – Qualität stand in b.q (Drehung) → b.pq, Drehung fällt auf b.r/Türlogik zurück */ if (s.flags && s.flags.wegAb == null) s.flags.wegAb = s.day || 0;   /* WEG2: Schonfrist Arbeitsweg-Laune */ try { migrateBank(s); } catch (e) { /* egal */ } try { migrateEarned(s); } catch (e) { /* egal */ } try { if (window.WOHL && !(s.flags && s.flags.wohl2)) { const r = window.WOHL.migrieren(s); if (r.n) { s.post = s.post || []; s.post.push({ id: s.nextId++, day: s.day, read: 0, kind: 'info', who: 'Rosie Crane', key: 'rosi', title: t('wl_migrT'), lines: [t('wl_migr')] }); } } } catch (e) { console.warn('WOHL migr', e); }   /* WOHL */ if (s.v < 2) { s.old1 = 1; for (const b of s.b) { if (b.t === 'polizei2') { b.t = 'polizei'; b.lv = 2; } else if (b.t === 'arzt2') { b.t = 'arzt'; b.lv = 2; } else b.lv = 1; } s.flags = s.flags || {}; s.flags.mieteOk = 1; } for (const p of s.people.concat(...s.queue.map(q => q.members))) { if (!p.seed) p.seed = (R() * 4294967296) >>> 0; if (!p.schicht) p.schicht = p.main ? 'A' : p.role === 'schueler' ? 'C' : 'M'; } s.v = SAVE_V; return s; }
function load() { try { if (localStorage.getItem(SAVE) === null && localStorage.getItem(SAVE_OLD) !== null) { localStorage.setItem(SAVE, localStorage.getItem(SAVE_OLD)); localStorage.removeItem(SAVE_OLD); } } catch (e) { } try { const raw = localStorage.getItem(SAVE), s = window.FWSPEICHER ? FWSPEICHER.lesen(raw) : JSON.parse(raw); /* 32-SPEICHER: alt (JSON) und neu (FWZ1) */ if (s && s.v >= 1 && s.v <= SAVE_V && s.people) { s.speed = 1; return migrate(s); } } catch (e) { } return null; }
function reset(free) { try { window.FWSPEICHER && FWSPEICHER.abbrechen(); /* 32-SPEICHER */ localStorage.removeItem(SAVE); localStorage.removeItem(SAVE_OLD); } catch (e) { } const ns = newState(S && S.diff); if (free) ns.flags.free = 1; try { ns.player = (S && S.player) || JSON.parse(localStorage.getItem('fogwick_player') || 'null'); } catch (e) { } boot(ns, true); }
function populate() {
  // Start-Dorf bauen und die ersten Bewohner erzeugen (Rosi + Hauptfiguren + Leute aus dem Charakter-System)
  for (const [k, x, y] of START_B) { const b = mkB(k, x, y); if (k === 'rathaus' || k === 'baeckerei') b.closed = 1; if (k === 'saegewerk') b.betrieb = 'stadt'; S.b.push(b); }
  buildOcc();
  const homes = S.b.filter(b => DB(b).cap), all = [], Pm = P();
  const mk = (rec, home) => { const p = Pm.create(Object.assign({}, rec), all); all.push(p); addPerson(p, home); return p; };
  // Am Anfang wohnen nur Rosie und Ida hier. Die anderen Hauptfiguren kommen als erste Zuzügler mit dem Bus (S.mainsLeft).
  const MS = (window.STORY && STORY.mains) || [], here = MS.filter(x => x.key === 'rosi' || x.key === 'ida');
  for (const mm of here) { const p = mk(mm, homes.find(h => freeIn(h) > 0)); p.main = 1; if (p.first === 'Rosie') p.mood = 1.5; }
  for (const p of S.people) { p.hh = 1; p.unit = 0; } pDirty();   // Ida wohnt zur Untermiete bei Rosie
  // 29-START: eine Familie im Bungalow etwas abseits (Marcel: am Anfang mehr Leute, passend zum Rathaus-Film)
  try { const rh = S.b.find(b => b.t === 'rathaus'), cand = []; for (let x = 4; x <= 34; x++) for (const y of [13, 16]) { const dx = Math.abs(x - (rh ? rh.x : 20)); if (dx >= 6 && dx <= 12 && canPlace('bungalow', x, y)) cand.push([x, y, dx]); }
    cand.sort((a, b) => Math.abs(a[2] - 9) - Math.abs(b[2] - 9)); const c = cand[0];
    if (c && Pm.family) { const bb = mkB('bungalow', c[0], c[1]); S.b.push(bb); buildOcc(); const cap = DB(bb).cap || 4; let fam = Pm.family(); for (let i = 0; i < 40 && fam.length < Math.min(4, cap); i++) fam = Pm.family(); const hhN = 2; for (const q of fam.slice(0, cap)) { all.push(q); addPerson(q, bb); q.hh = hhN; q.unit = 0; } pDirty(); } } catch (e) { console.warn('START-BUNGALOW', e); }
  S.mainsLeft = [['milo'], ['viktor', 'rico', 'vesper'], ['hugo'], ['alma']].filter(g => g.every(k => MS.some(x => x.key === k)));
  Pm.seedRelations(S.people); hire(); leaseDay(true); hire();
  for (const p of S.people) { Pm.init(p); p.base = moodBase(p); p.mood = p.base + (R() - 0.5) * 2; p.act = { type: 'schlaf', bid: p.home, until: 1e9 }; }
  // Rosie wartet zur Begrüßung vor dem Rathaus, bis man sie kennengelernt hat (Story gibt sie danach frei)
  { const ro = S.people.find(p => p.main && p.first === 'Rosie'), rh = S.b.find(b => b.t === 'bushalt') || S.b.find(b => b.t === 'rathaus'), hm = ro && bOf(ro.home); if (ro && rh) { const sp = standSpot(rh, 0); if (hm) hm.inside = hm.inside.filter(i => i !== ro.id); ro.st = 'out'; ro.loc = 0; ro.x = sp[0]; ro.y = sp[1]; ro.path = []; ro.act = { type: 'warten', until: 1e9 }; S.flags.rosiWait = 1; } }
  ecoDay();
}

// Alte Spielstände (vor den festen Grundstücken): Gebäude mit größerem Grundstück bekommen Platz – am alten Ort, sonst so nah wie möglich
// FLAECHE: alte Parks (2×2) und Felder (1×1) → Flächen (einmalig, Flag S.flags.flMig). Unterhalt darf dabei nicht steigen: Differenz bleibt als Bestandsschutz-Rabatt.
function flMigrate() { if (!window.FLAECHE || S.flags.flMig) return null; let r = null;
  try { r = FLAECHE.migrieren(S); } catch (e) { console.error('Flächen-Migration', e); S.flags.flMig = 1; return null; }
  if (r.unterhalt && r.unterhalt.diff > 0) S.flags.flUpRabatt = +((S.flags.flUpRabatt || 0) + r.unterhalt.diff).toFixed(2);
  for (const b of S.b) if (b.inside) b.inside = b.inside.filter(id => !r.idMap[id]);
  S.flMigInfo = { n: r.flaechen, up: r.unterhalt, ertrag: r.ertrag, verd: r.verdaechtig.length, day: S.day }; return r; }
function migrateLots() {
  delete S.old1; const grown = { wohnwagen: 1, huette: 1, siedlung: 1, polizei: 1, arzt: 1, baeckerei: 1 }, keep = S.b.filter(b => !grown[b.t]), move = S.b.filter(b => grown[b.t]);
  const used = new Uint8Array(MW * MH); const mark = (b, v) => { const d = BDEF[b.t]; for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) { const X = b.x + i, Y = b.y + j; if (X >= 0 && Y >= 0 && X < MW && Y < MH) used[Y * MW + X] = v; } };
  for (const b of keep) mark(b, 1); for (const b of keep) { const d = BDEF[b.t]; if (!d.decor && !d.flat) { const dr = [b.x + (d.w >> 1), b.y + d.h]; if (dr[1] < MH) used[dr[1] * MW + dr[0]] = Math.max(used[dr[1] * MW + dr[0]], 2); } }
  const free = (d, x, y) => { for (let j = 0; j <= d.h; j++) for (let i = 0; i < d.w; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= MW || Y >= MH || !inRing(X, Y, S.ring)) return false; if (j < d.h ? (terrain[Y * MW + X] || used[Y * MW + X]) : (terrain[Y * MW + X] === TER.WATER || used[Y * MW + X] === 1)) return false; } return true; };
  for (const b of move) { const d = BDEF[b.t]; let best = null, bd = 1e9; for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) { const x = b.x + dx, y = b.y + dy - (d.h - 1), dd = Math.abs(dx) + Math.abs(dy); if (dd < bd && free(d, x, y)) { bd = dd; best = [x, y]; } }
    if (best) { b.x = best[0]; b.y = best[1]; } mark(b, 1); }
  for (const b of S.b) { const d = BDEF[b.t], gone = objs.filter(o => o.x >= b.x && o.x < b.x + d.w && o.y >= b.y && o.y < b.y + d.h); for (const o of gone) S.cut[o.n] = 1; if (gone.length) objs = objs.filter(o => !gone.includes(o)); }
  S.v = SAVE_V;
}
// ---------- UI-Brücke ----------
function toast(s, minor) { window.ui && ui.toast && ui.toast(s, minor); }
function banner(s, col) { window.ui && ui.banner && ui.banner(s, col); }
function boot(state, fresh) {
  S = state; /* 34-KREATIV */ if (KRA()) KREATIV.boot(S, fresh); dayQ = []; bus = null; busQ.length = 0; busWait = 0; rotG = 0; vans = []; lieferQ = []; cars = {}; carList = []; parts = []; bubbles = []; wilma = null; pIdx = {}; followId = 0; dlgOpen = 0;
  genMap(); saveTer();
  if (window.FLAECHE) { FLAECHE.init(MW, MH, S); if (fresh || !S.b.length) S.flags.flMig = 1; }   // FLAECHE: Flächen laden (neues Spiel: leer)
  if (fresh || !S.b.length) populate(); else { if (S.old1) migrateLots(); flMigrate(); buildOcc(); try { hofMig(); } catch (e) { console.warn('32-HOF mig', e); }   /* 32-HOF: Kuhstall → Kleiner Hof, Herden */ try { firmaMig(); } catch (e) { console.warn('FIRMA26 mig', e); }   /* FIRMA26 */ try { for (const b of S.b) if (DB(b).rooms) gastCalc(b); } catch (e) { console.warn('28-GAST mig', e); }   /* 28-GAST: alte Stände sofort ehrlich */ pqDreh(); for (const p of S.people) { P().init(p); if (p.st === 'walk') { p.st = 'out'; p.act = { type: 'warten', until: 0 }; } } for (const q of S.queue) for (const m of q.members) P().init(m); for (const q of S.queue) if (q.members.some(m => m.bus)) busQ.push(q.id); for (const b of S.b) b.inside = b.inside.filter(id => { const p = personById(id); return p && p.loc === b.id; }); }
  S.tickOfDay = Math.floor(S.time * TPD); terVer++; wegDirty = 1; wegStill = 1; /* 49-FIRMA: alte Städte still in Ordnung bringen */ hire();   // WEG
  try { famBoot(); } catch (e) { console.warn('FAM', e); }   // FAM
  if (!fresh) try { const n = wishSweep(0, 1); if (n) S.flags.wishFix = (S.flags.wishFix || 0) + n; } catch (e) { console.warn('WUNSCH', e); }   // WUNSCH: alter Spielstand – offene Wünsche, die schon erfüllt sind, schließen
  try { if (window.TALENT) TALENT.attach(talHostObj()).migrate(); } catch (e) { console.warn('TALENT', e); }   /* TALENT */

  V() && V().boot(fresh);
  window.ui && ui.update && ui.update(); window.ui && ui.close && ui.close();
  window.STORY && STORY.boot(fresh); /* 34-KREATIV */ if (KRA()) KREATIV.nachBoot(S, fresh); /* 69-LEITER */ if (window.LEITER) try { LEITER.boot(S, fresh); } catch (e) { console.warn('69-LEITER', e); } /* 71-ERTRAG */ if (window.ERTRAG) try { ERTRAG.boot(S, fresh); } catch (e) { console.warn('71-ERTRAG', e); }
}
const SIMAPI = window.SIM = { zf, preisVon, fame, /* 71-ERTRAG */ _heimFrist: () => heimFristDay(), /* 32-NAH3 */ abrissInfo, _gastUmzug: () => gastUmzug(), /* 32-ABRISS */
  hofScore, hofMig, /* 32-HOF: Tests */ k3Neu() { buildOcc(); }, k3Weg: (sx, sy, tx, ty) => pathFor(sx, sy, tx, ty),   /* K3-P7: Wilmas Nacht-Weg */   /* K3KARTE K3-P2: nach K3WELT.gib */
  flHs(id, hs) { const f = flOn() && FLAECHE.get(id); if (!f || f.typ !== 'sport' || !['fussball', 'football', 'baseball'].includes(hs)) return false; f.hs = hs; flChanged([[f.box[0], f.box[1]], [f.box[2], f.box[3]]]); saveSoon(); return true; },   /* SPORT: Hauptsport umstellen (kostenlos) */
  flMalen, flSetzen, flAbriss, flAusbau, flInfo, flSpot, flSpotNear, flCount, flCanStart, flFrei, flAt, flName, flUp, get flMigInfo() { return S.flMigInfo || null; },   // FLAECHE
  repChanged() { fxVer = -1; lgVer = -1; lmVer = ''; pathCache.clear(); },   // REPARATUR R8: Schaden neu/gerichtet → Wirkung + Wege neu rechnen
  buyLand(c) { S.gold -= c; led('s_l_land', -c); stat('expand'); fame(5); occVer++; pathCache.clear(); pcache.k = ''; seeC = null; fxVer = -1; save(); },   // GEBIET: Gebiet gekauft
  T, MW, MH, RINGS, TER, BDEF, TPD, DAY_SEC, pairDay: {}, talkN: 0, MTYPE: {}, HTYPE: {}, CAVE: null,
  get S() { return S; }, get terrain() { return terrain; }, get objs() { return objs; }, get occ() { return occ; }, get occVer() { return occVer; },
  get heroes() { return []; }, get shots() { return []; }, get parts() { return parts; }, get clockT() { return clockT; }, get bubbles() { return bubbles; }, get wilma() { return wilma; }, get followId() { return followId; },
  get freiWohn() { return freeUnits().length; },   /* 69-LEITER: Rat „Leute warten auf eine Wohnung“ */
  get fogK() { /* 34-KREATIV */ if (KRA() && KREATIV.nebel() != null) return KREATIV.nebel(); const k = clamp(1.45 - S.herz / 100 * 1.25, 0.2, 1.4); return window.K3FIN ? K3FIN.fogK(k) : k; /* K3-P7: Nebel-Hebel */ }, set side(v) { SIDE = v; pathCache.clear(); }, setzeLeute, freieWohnungen: () => batch(freeUnits), /* 34-KREATIV */
  pDirty, resOf, jobOf, batch,   // TEMPO
  _weg: p => leaveTown([p], 'fort', true), betriebeVon, betriebMax, konzernWunsch, konzernNews, konzernTag, besitzPflege, eigenWare, firmaGratis, firmaKann: b => firmaKann(b), /* 55 */ chefSetzen, chefWeg, chefAnteil, chefLohn: p => Math.round(wageOf(p)), chefVoll: b => !!BDEF[b.t].lvs && !nextLv(b), chefPartner: b => (KOMBO_P[b.t] || []).filter(t => !komboOf(b).includes(t)), /* 53 */ selbstPacht, selbstStrasse, selbstOrt, selbstUmzug, /* 51 */ bauaFertig, bauaPacht,   // BAUANTRAG
  hilfeChoices, jobSetzen(p, b) { const o = bOf(p.job); if (!b || (o && o.paechter === p.id)) return false; p.job = b.id; pDirty(); if (o) o.staff = jobOf(o.id).length; b.staff = jobOf(b.id).length; P().init(p); P().relief(p, 15); p.why = p.why.filter(w => w.k !== 'arbeitslos' && w.k !== 'jobweg'); P().mem(p, 'job', { t: b.t }); if (!S.fresh) emit('event', { type: 'hired', p, b }); return true; },   /* 28-STELLE */ wctx: p => wctx(p), hilfeCheck: p => hilfeCheck(p, wctx(p)), unlocked, ter, isRoad, canPlace, canPaint, paint, malListe, terZurueck, dekoGeld, dekoWeg, dekoZurueck, flZurueck, geldBuchen, /* 42-FLAECHE */ wasserSchutz /* 29-WASSER */, lageInfo, lageMap, lageSources, lageOf, AUS, AUK, AURA, GW, GRP, homeGroup, grpFeel, auPhrase, doorOf, DB, PD, get rot() { return rotG; }, setRot(r) { rotG = r === true ? 1 : (r | 0) & 3; return rotG; }   /* DREH: 0–3 */, bestRot, rotOf, bOf, addP, sfx, dayLight, step, save, whyNot, clampGhost, cineTick, ghostWish, unitMask, upgrade, upgradePlan, relocEnd() { moveCancel(); }, get relocating() { return movingB() ? 1 : 0; }, moveStart, moveCancel, moveTo, moveCost, get movingB() { return movingB(); }, DB, bn, nextLv, schoolFor, gruendChoices, get vans() { return vans; }, get bus() { return bus; }, dayRate() { return Math.round(netRate()); }, rateT() { return Object.assign({ rent: 0, biz: 0, pacht: 0, foer: 0, sale: 0, up: 0, firma: 0, lohn: 0, zins: 0, kredit: 0 }, S.rateT || {}); }, secRate() { return netRate() * Math.max(1, S.speed || 1) / DAY_SEC; }, bStat, bRate: id => { const r = stR.get(id); return r ? [r[0] + r[2], r[1]] : null; } /* 72-KLEIN: je Spieltag [Einnahmen, Unterhalt] */, flStat,   /* STAT */ betriebe,   /* FIRMEN */ wealthOf, takeLoan, repayLoan /* TILG */, setBankRate, LVA, artOf, KOMBO, KOMBO_P, komboOf, komboAt, W1IDS, gastDay, gastCalc /* 28-GAST */, bankLv, objToB, fell, objOk, OBJB, bToObj, fellB, WOOD, NATB, get bankB() { return bankB(); }, get bankRate() { return S.bankRate || 'mittel'; }, get loan() { return S.loan || null; }, loanLimit, bankOn, BANK_R, firmaUp, firmaMult, FIRMA, FIRMA_LV, firmaL, firmaVor, firmaBuy, firmaBuyCost, firmaAntragDay, firmaInfo, firmaKann, firmaSchritt, firmaLage, firmaWerbung, /* FIRMA26 */ roadLoss, fixRoad, LOHN_TAX, roadPlan, buildRoad, canPlaceWeg, placeMitWeg, moveMitWeg /* 29-H1 */, mitSelbst, get wegSelbst() { return wegSelbst(); }, setWegSelbst(v) { try { localStorage.setItem('fogwick_wegSelbst', v ? '1' : '0'); } catch (e) { /* egal */ } rpMemo.k = ''; return wegSelbst(); } /* 31-WUNSCH2 */, get diff() { return S.diff || 'normal'; }, paintCost, treesAt, wegPruefen, wartetWeg, wegFelder, seitWeg, wegAn, zugangAb, needRoad, wegPlan, /* 49-FIRMA */ istStr, get terVer() { return terVer; }, RP_MAX,   /* WEG */ endMonth, get cars() { return carList; }, tpSign, litLevel, antragChoices, levelUp, coverOf, coverCount, reqLock, wohnSit, nm, isOpen, shiftOf, workDay, personById, bubble, seeSpot, standSpot, pathFor, findPath, sell, joinEvent, busStop, moodBase, note, season, calendar, snowLies: () => (S.snow || 0) >= 0.3, get snow() { return S.snow || 0; }, get snowing() { return (S.snowT || 0) > 0; },   /* 28-WINTER */ followPos, emit, rentOf, perf, groupsOf,
  audio() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { } },
};
SIMAPI.wetterLauf = wetterLauf; SIMAPI.wxWurf = wxWurf;   /* 33-KRAFT: Vorschau */
SIMAPI.canWalk = canWalk;   // FESTORT: begehbar-Prüfung für Fest-Stehplätze

if (window.WEG) WEG.attach({   // WEG2: Wegzeit-Adapter (cover bleibt aus)
  MW, MH, terrain: () => terrain, occ: () => occ, unlocked,
  version: () => occVer + ':' + S.b.length + ':' + S.ring,
  buildings: () => S.b, def: DB, door: doorOf, bOf, people: () => S.people,
  busStops: () => { const a = S.b.find(b => b.t === 'bushalt'); const L = a ? [doorOf(a)] : []; for (const b of S.b) if (b.t === 'stadtbus') L.push(doorOf(b)); return L; },
  arch: p => P().ARCH[p.arch], family: p => p.last, lang: () => window.LANG === 'en' ? 'en' : 'de',
  wage: window.WOHL && WOHL.wegLohn ? (b, d) => WOHL.wegLohn(b, d) : undefined,
  ersatz: () => !(S.flags && S.flags.wegStrikt),
  bonus: (p, b, min) => (p.jobPrio != null && S.day - p.jobPrio < 10 ? Math.max(0, 15 - min * 0.75) : 0) + jobVorteil(p, b),   // WOHL: Hilfe-Antrag Arbeit, nahe Stelle zuerst · 32-LEBFIX: Berufsanfänger + Bildung
});
window.G = {
  get S() { return S; }, BDEF, BORDER, CATS, STARS, STAGE, RING_COST, RENO, MONTH_DAYS, get GOALS() { return window.STORY ? STORY.quests.map(q => [q.id, q.gold || 0]) : []; }, get heroes() { return []; },
  get people() { return S.people; }, person, follow, get following() { return followId; }, setTax, get tax() { return S.tax; },
  get ledgerMonth() { return S.ledger.month; }, get ledgerHistory() { return S.ledger.hist; }, get ansehen() { return Math.round(S.ansehen); }, get herz() { return Math.round(S.herz); }, get stage() { return S.stage; }, get stageName() { return t('s_stage' + S.stage); }, get rights() { return S.rights; },
  get nextStage() { const n = STAGE[S.stage + 1]; return n ? { pop: n.pop, ansehen: n.ans, popNow: S.people.length, ansehenNow: Math.round(S.ansehen), fest: S.festN > 0, rathaus: !!S.flags.reno_rathaus } : null; },
  get queue() { return S.queue; }, acceptImmigrant, rejectImmigrant, homeCheck, arrivalStats, acceptGroup, rejectGroup, acceptQueue, placeWaiting, get arrivalsOpen() { return S.queue.filter(q => !q.ok).reduce((n, q) => n + q.members.length, 0); }, get arrivalsWaiting() { return S.queue.filter(q => q.ok).reduce((n, q) => n + q.members.length, 0); }, freeHomes, freeIn, wishOk, on, off, emit, calendar, renovate, startFest, helpPerson, get wishes() { return S.wishes; }, get letters() { return S.letters; },
  setBetrieb, setRent, market, get sucht() { return S.sucht || []; }, verordnungen: [], makler: null,   // Schnittstellen für Etappe 3 (Makler/Bank/Kanzlei, Verordnungen)
  firmaInfo, firmaKann, firmaSchritt, /* FIRMA26 */ landValue, effectsAt, buildingInfo, ketteInfo, /* KETTE */ KETTE, /* LADEN */ get pop() { return S.people.length; }, get eco() { return S.eco; }, get fest() { return S.fest; }, get wilma() { return wilma; },
  priceOf: () => 0, appealOf: b => DB(b).appeal || 0, place, expand, paint, canPaint, canPlace, whyNot, name: nm, desc: id => t('s_d_' + id), bedsFree: () => freeUnits().length, freeUnits: () => freeUnits().length, wohnSit, unitFor, roomFor, wantsHome, canAfford, rentDay, unitCap, studLive, studNah, studMiete, /* 28-AUSZUG */ famAlone, famKids, famLinks, /* 28-FAMILIE */ /* 28-FILTER: für die „Warum?“-Auswertung im Finder */
  upgrade() { toast(t('s_later')); }, upCost: () => 0, demolish, startRaid() { }, bounty() { },
  mute(v) { muted = v; window.SND && SND.mute(v); }, get policy() { return JSON.parse(JSON.stringify(pol())); }, get policyHint() { return polHint(); }, get zuzugBremse() { const z = zuzugBremse(); return z ? Object.assign({ text: t('s_zb_' + z.key) }, z) : null; },   /* 31-RANG */ setPolicy, post: { add: postAdd, get list() { return postList(); }, read: postRead, get unread() { return (S.post || []).filter(x => !x.read && x.kind !== 'wunsch').length; }, grp: postGrp, erl: postErl, infosRead: postInfosRead, get infosOffen() { return (S.post || []).filter(x => !x.read && x.kind !== 'wunsch' && postGrp(x) === 2).length; } }   /* POSTZURUECK */, get wishBoard() { return wishBoard(); }, releaseRosie() { const ro = S.people.find(p => p.main && p.first === 'Rosie'); if (ro && S.flags.rosiWait) { S.flags.rosiWait = 0; ro.act = { type: 'frei', until: 0 }; } }, wilmaAt(x, y, ticks) { if (wilma && !wilma.gone) { if (Math.abs(wilma.ox - x) + Math.abs(wilma.oy - y) > 2) { wilma.ox = wilma.x = x; wilma.oy = wilma.y = y; wilma.a = 0; wilma.ph = 0; } wilma.calm = 1; wilma.end = Math.max(wilma.end, S.tick + (ticks || 40)); return wilma; } wilma = null; return spawnWilma([x, y], ticks || 40); }, addHerz(v) { S.herzPlus = (S.herzPlus || 0) + v; S.herz = clamp(S.herz + v, 0, 100); },   /* bleibender Bonus (z. B. Wilma im Licht) */ dayLight, reset, save, boot, step,
  setRain(on) { if (S.wx) S.wx.su = null; /* 33-KRAFT */ if (on) { S.rainT = 40; S.wet = Math.max(S.wet, 0.6); } else { S.rainT = 0; S.wet = 0; } },
  setSnow(fall, cover) { S.snowT = fall ? 60 : 0; if (cover != null) S.snow = Math.max(0, Math.min(1, +cover || 0)); if (fall) S.rainT = 0; S.thaw = 0; S.thawD = S.day; },   // 28-WINTER: Prüfskripte
  setTime(x) { S.time = x; S.tickOfDay = Math.floor(x * TPD); },
  set dialogOpen(v) { dlgOpen = v ? 1 : 0; }, get dialogOpen() { return !!dlgOpen; },
  debug: { investDay, firmaMonth, firmaDay, firmaMig, /* FIRMA26 */ carDay, gruendDay, ketteDay, antragDay, gardenDay, newDay, newApplicant, accident, hire, ecoDay, endMonth, stat, fame, spawnWilma, leaseDay, moveDay, perf },
  _tick(real) { dayPipeF = 0; dqMs = 0;   // TEMPO: neues Bild
    saveT += real; if (saveT > 60) { saveT = 0; saveSoon(); } },
};
/* 58-ZUSAMMEN: Zugang für js/zusammen.js. Beim Mitbauen laufen beim Gast nur Leute, Autos, Lieferwagen; Tag, Geld und Wetter kommen vom Gastgeber */
if (window.ZUSAMMEN) { const fort = new Map(); ZUSAMMEN.sim(SIMAPI, G, { flNeu: flChanged,
  schritt(dt) { clockT += dt; S.fresh = 0; if (dlgOpen && !ZWEIT() /* 67-TEMPO */) return updParts(dt); S.time += dt / DAY_SEC; if (S.time >= 1) S.time -= 1; const tk = Math.floor(S.time * TPD); if (S.tickOfDay !== tk) { S.tickOfDay = tk; S.tick++; P().tick(); }
    P().move(dt); vanTick(dt); carTick(dt); for (const b of bubbles) { b.t += dt; if (b.follow) { b.x = b.follow.x; b.y = b.follow.y; } } bubbles = bubbles.filter(b => b.t < b.life); updParts(dt); },
  natur(weg, her) { const w = new Set(weg), g = objs.filter(o => w.has(o.n)), z = her.map(n => fort.get(n)).filter(o => o && !objs.includes(o)); for (const n of weg) S.cut[n] = 1; for (const n of her) delete S.cut[n]; for (const o of g) fort.set(o.n, o); if (g.length) objs = objs.filter(o => !w.has(o.n)); objs.push(...z); buildOcc(); for (const o of g.concat(z)) { o.mv = 1; V() && V().changed('o', o); delete o.mv; } } }); }
G.start = () => {
  if (window.ZGAST && ZGAST.warte(G.start)) return;   /* 58-ZUSAMMEN: erst starten, wenn die Stadt des Gastgebers da ist */
  if (G.started) return; G.started = 1;
  let fresh = false, free = false, diff = ''; try { const q = new URLSearchParams(location.search); if (q.get('new') === '1' && q.get('kreativ') && !KRA()) { q.delete('new'); q.delete('kreativ'); }   /* 34-KREATIV: ohne aktiven Kreativmodus nie eine normale Stadt ersetzen */ if (q.get('new') === '1') { fresh = true; free = q.get('mode') === 'free'; diff = q.get('diff') || ''; q.delete('new'); q.delete('mode'); q.delete('diff'); const r = q.toString(); history.replaceState(null, '', location.pathname + (r ? '?' + r : '') + location.hash); } } catch (e) { }
  if (fresh && !window.GAST40) { try { window.FWSPEICHER && FWSPEICHER.abbrechen(); /* 32-SPEICHER */ localStorage.removeItem(SAVE); localStorage.removeItem(SAVE_OLD); } catch (e) { } }
  const s = window.ZGAST ? ZGAST.stand(BDEF, newState('')) /* 58-ZUSAMMEN */ : window.GAST40 ? GAST40.stand(BDEF, newState('')) /* 40-FREUNDE */ : fresh ? null : load(), ns = s || newState(diff); if (!s && free) ns.flags.free = 1; if (!s) { try { ns.player = JSON.parse(localStorage.getItem('fogwick_player') || 'null'); } catch (e) { } } boot(ns, !s); V() && V().run(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && S) save(true); /* 32-SPEICHER: sofort */ });
}
