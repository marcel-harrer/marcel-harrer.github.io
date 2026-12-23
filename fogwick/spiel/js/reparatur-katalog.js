// Fogwick – REPARATUR-KATALOG v3 (22.12.2026, work62; Texte geglättet: warm, kurz, {name} höchstens 1× je Text). Grundlage: work59/Reparatur-Prinzip.md, Grundkonzept 43.
// Nur Daten + reine Rechen-Helfer (kein Zugriff auf Spielstand). Logik: reparatur.js · Bilder: reparatur-art.js.
// Texte DE/EN (Original Englisch, Eigennamen englisch), {n} = Anzahl, {g} = Gold, {b} = Dienst-Name, {t} = Schaden, {name} = Spieler.
// Änderungen gegenüber work59 (Spielgefühl vor Strafe):
//  · Stromausfall schließt keine Läden mehr (nur Kerzenlicht-Stimmung) – sonst fühlt sich ein Gewitter wie eine Geldstrafe an.
//  · Rohr ohne Ertrags-Abzug (nur Umweg). Dach (B, Baufirma) + Schnee (Jahreszeiten-Grafik) + Panne (Szene) bleiben aus.
//  · Neuigkeiten als cat 'meldung' (cat 'routine' zeigt neuigkeiten.js nie an).
//  · Wagen fahren so schnell wie die Lieferwagen (34 Felder/Std. = 44 px/s) – „12 Felder/Std.“ hätte wie Zeitlupe gewirkt.
//  · Bauhof verdient Müllgebühren je versorgtem Einwohner (Haupt-Chat: ab ~150 Einwohnern mindestens kostendeckend).
(function (root) {
'use strict';
const L = (de, en) => ({ de, en });

// ---------- Grenzen (gegen Zerstörungs-Spirale und Meldungs-Flut) ----------
const REGELN = {
  maxOffen: pop => Math.min(8, 3 + Math.floor(pop / 60)),   // so viele Schäden dürfen gleichzeitig offen sein; darüber entsteht nichts Neues
  minAbstandTage: 2,          // frühestens alle 2 Spieltage ein neues Schadens-Ereignis
  selbstHeilTage: 6,          // danach richten es die Nachbarn selbst (ohne Kosten, ohne Belohnung) – nichts bleibt ewig liegen
  ausserhalbFaktor: 2,        // Schaden außerhalb der Reichweite: Trupp kommt trotzdem, braucht aber doppelt so lange (kein „toter Winkel“)
  felderJeStd: 34,            // Fahrt: 44 px/s Spielzeit wie die Lieferwagen (sim.js vanTick) = 2,75 Felder/s, 1 Std. = 12,5 s
  nurTagsueber: [6.5, 19],    // Trupps rücken nur in dieser Zeit aus; wer unterwegs ist, macht fertig
  minPop: 8, abTag: 3,        // frühestens ab Spieltag 3 und 8 Einwohnern (nie in der Einführung)
  gebuehr: 0.15,              // Bauhof: Müllgebühr in G je versorgtem Einwohner und Tag (Stufe 1–4 versorgt über die Reichweite mehr Leute)
  demo: ['lampe', 'ast', 'muell'],   // nur diese Schäden gibt es in der Demo (Kapitel 1, Deckel 130)
  voll: ['lampe', 'ast', 'muell', 'strom', 'rohr', 'schlagloch', 'graffiti'],   // Vollversion (B/C-Arten ohne neue Bedienung)
};

// ---------- Dienste: wer repariert ----------
// neu: 1 = neues Gebäude (BDEF unten), 0 = gibt es schon in sim.js · typen = Gebäude-IDs in sim.js
// kost = Anteil der Hand-Kosten je Stufe · tempo = Arbeitszeit-Faktor je Stufe · trupps = gleichzeitige Einsätze · vorsorge = weniger Schäden in Reichweite
// col = Farbe des Wagens (van-Modell: 0 gelb, 1 weiß, 2 türkis, 3 orange)
const DIENSTE = {
  bauhof:    { neu: 1, typen: ['bauhof'], name: L('Bauhof', 'Works Yard'), kost: [0.6, 0.5, 0.4, 0.3], tempo: [1, 0.8, 0.6, 0.45], trupps: [1, 1, 2, 3], vorsorge: [0.25, 0.35, 0.45, 0.55], col: 3,
               wagen: ['pritsche', 'pritsche', 'pritsche+kehr', 'pritsche+kehr+pflug'], zahlt: 'stadt' },
  handwerk:  { neu: 1, typen: ['handwerk'], name: L('Elektro & Installateur', 'Plumbing & Electric'), kost: [0.6, 0.5, 0.4, 0.3], tempo: [0.7, 0.55, 0.45, 0.35], trupps: [1, 1, 2, 2], vorsorge: [0.2, 0.3, 0.4, 0.5], col: 1,
               wagen: ['kastenwagen', 'kastenwagen', 'kastenwagen+hubsteiger', 'kastenwagen+hubsteiger'], zahlt: 'stadt' },
  forst:     { neu: 0, typen: ['saegewerk'], name: L('Sägewerk', 'Sawmill'), kost: [0, 0, 0, 0], tempo: [1.2, 1, 0.9, 0.8], trupps: [1, 1, 1, 1], vorsorge: [0, 0, 0, 0], col: 0, wagen: ['holzlaster'], zahlt: 'niemand', cover: [14, 20, 28, 38] },   // nimmt das Holz als Lohn
  feuerwehr: { neu: 0, typen: ['feuerwehr', 'fireshed'], name: L('Feuerwehr', 'Fire Department'), kost: [0.8, 0.8, 0.8, 0.8], tempo: [1.2, 1.1, 1, 0.9], trupps: [1, 1, 1, 1], vorsorge: [0, 0, 0, 0], col: 3, wagen: ['loeschwagen'], zahlt: 'stadt' },
};

// ---------- Schäden ----------
// ziel: woran der Schaden hängt · hand = Kosten per Tipp (G) · std = Arbeitszeit in Spielstunden (Stufe 1, ohne Anfahrt)
// wer = Dienste in Rang-Reihenfolge (erster vorhandener mit freiem Trupp gewinnt) · wirkung = was der Schaden tut (immer mild, nie „geschlossen“)
// quelle = Auslöser · n = [min, max] Stück je Ereignis · einsatz = Requisit des Arbeiters (reparatur-art.js)
const SCHAEDEN = {
  lampe:      { prio: 'A', ziel: 'lamp', n: [2, 4], hand: 12, std: 1, wer: ['handwerk', 'bauhof'], quelle: ['gewitter', 'herbststurm'],
                wirkung: { dunkel: 1 }, bild: 'funken', einsatz: 'leiter', pict: 'birne',
                t: L('Laterne dunkel', 'Lamp out'), warum: L('Seit dem Unwetter bleibt sie dunkel. Die Ecke wirkt abends ein bisschen verlassen.', 'It has stayed dark since the storm. The corner feels a little lonely at night.'),
                fertig: L('Die Laterne leuchtet wieder warm.', 'The lamp glows warm again.') },
  ast:        { prio: 'A', ziel: 'strasse', n: [1, 3], hand: 20, std: 1.5, wer: ['bauhof', 'forst', 'feuerwehr'], quelle: ['herbststurm', 'gewitter'],
                wirkung: { wegzeit: 1.5 }, bild: 'ast', einsatz: 'saege', pict: 'ast',
                t: L('Ast auf der Straße', 'Branch on the road'), warum: L('Der Wind hat einen Ast über die Straße gelegt. Alle schleichen drum herum.', 'The wind dropped a branch across the road. Everyone creeps around it.'),
                fertig: L('Die Straße ist wieder frei.', 'The road is clear again.') },
  muell:      { prio: 'A', ziel: 'gehsteig', n: [1, 2], hand: 8, std: 0.5, wer: ['bauhof'], quelle: ['alltag', 'fest'], abPop: 40,
                wirkung: { fx: { P: -0.5, r: 2 } }, bild: 'muell', einsatz: 'besen', pict: 'sack',
                t: L('Müll liegt herum', 'Trash piling up'), warum: L('Die Tonnen quellen über. Die Nachbarn rümpfen die Nase.', 'The trash cans are overflowing. The neighbors are wrinkling their noses.'),
                fertig: L('Blitzsauber. Die Nachbarn atmen auf.', 'Spick and span. The neighbors breathe easy.') },
  strom:      { prio: 'B', ziel: 'viertel', n: [1, 1], hand: 0, std: 2, wer: ['handwerk'], quelle: ['gewitter'], vonSelbstStd: 8, r: 4, abPop: 25,
                wirkung: { dunkel: 1 }, bild: 'kerzen', einsatz: 'kabel', pict: 'blitz',
                t: L('Stromausfall im Viertel', 'Power outage in the neighborhood'), warum: L('Der Blitz hat eine Leitung erwischt. In den Fenstern flackern Kerzen. In ein paar Stunden kommt der Strom von selbst zurück.', 'Lightning hit a power line. Candles flicker in the windows. The power comes back on by itself in a few hours.'),
                fertig: L('Die Lichter gehen wieder an.', 'The lights are coming back on.') },
  rohr:       { prio: 'C', ziel: 'strasse', n: [1, 1], hand: 40, std: 3, wer: ['handwerk', 'bauhof'], quelle: ['frost'],
                wirkung: { wegzeit: 1.5 }, bild: 'pfuetze', einsatz: 'schaufel', pict: 'tropfen',
                t: L('Wasserrohr geplatzt', 'Burst water pipe'), warum: L('Der Frost hat ein Rohr gesprengt. Mitten auf der Straße sprudelt ein kleiner Brunnen.', 'Frost has burst a pipe. A little fountain is bubbling up in the middle of the road.'),
                fertig: L('Das Rohr ist wieder dicht.', 'The pipe is watertight again.') },
  schlagloch: { prio: 'B', ziel: 'strasse', n: [1, 2], hand: 25, std: 2, wer: ['bauhof'], quelle: ['frost'], rabatt: { steinbruch: 0.8 },
                wirkung: { wegzeit: 1.3 }, bild: 'loch', einsatz: 'schaufel', pict: 'loch',
                t: L('Schlagloch', 'Pothole'), warum: L('Der Frost hat den Asphalt aufgerissen. Die Autos holpern im Schritttempo drüber.', 'Frost has cracked the asphalt. Cars bump over it at a crawl.'),
                fertig: L('Geflickt – die Straße ist wieder glatt.', 'Patched – the road is smooth again.') },
  graffiti:   { prio: 'B', ziel: 'wand', n: [1, 1], hand: 15, std: 1, wer: ['bauhof'], quelle: ['alltag'], abPop: 80, seltener: { hangout: 0.5 },
                wirkung: { fx: { P: -0.5, r: 2 } }, bild: 'graffiti', einsatz: 'rolle', pict: 'spray',
                t: L('Schmiererei', 'Graffiti'), warum: L('Über Nacht war jemand mit der Sprühdose da. Die Älteren schimpfen, die Jungen grinsen.', 'Someone came by with a spray can overnight. The old folks grumble, the kids grin.'),
                fertig: L('Alles wieder sauber.', 'All clean again.') },
};

// ---------- Auslöser (nur sanftes Wetter + Alltag; KEINE Katastrophen vor Release, Grundkonzept 38) ----------
// regen = kommt mit dem Regen-Beginn (sim.js weather), tag = Würfel beim Tageswechsel, event = Spiel-Ereignis
const QUELLEN = {
  gewitter:    { regen: 1, saison: [1], chance: 0.5, blitz: 1, macht: ['lampe', 'strom', 'ast'] },
  herbststurm: { regen: 1, saison: [2], chance: 0.6, wind: 1, macht: ['ast', 'lampe'] },
  frost:       { tag: 1, saison: [3, 0], chance: 0.35, macht: ['schlagloch', 'rohr'] },
  fest:        { event: 'festEnd', saison: [0, 1, 2, 3], chance: 1, macht: ['muell'] },
  alltag:      { tag: 1, saison: [0, 1, 2, 3], chance: 0.12, macht: ['muell', 'graffiti'] },
};

// ---------- BDEF für die 2 neuen Gebäude (Werte wie polizei/feuerwehr/spedition; up = Unterhalt je Monat) ----------
// rep = welcher Dienst · Freischaltung im Baumenü erst, wenn die Grafik da ist (reparatur.js artOk), sonst Fels-Ersatzbild
const BDEF_NEU = {
  bauhof:   { w: 3, h: 2, cost: 1100, tier: 0, cat: 'public', up: 30, jobs: 2, shift: [6, 18], days: 'mosa', rep: 'bauhof', cover: 18, need: { pop: 40 }, fans: ['arbeiter', 'alt'], fx: { L: 0.5, r: 2 },
              lvs: [{ cost: 900, cover: 28, jobs: 3, up: 42 }, { cost: 1600, cover: 40, jobs: 4, up: 56 }, { cost: 2600, cover: 54, jobs: 6, up: 75 }] },
  handwerk: { w: 2, h: 2, cost: 1300, tier: 0, cat: 'services', gewinn: 60, jobs: 2, open: [7, 17], days: 'mosa', tags: ['basteln'], lease: 1, rep: 'handwerk', cover: 14, need: { pop: 60 }, fans: ['arbeiter'],
              lvs: [{ cost: 800, gewinn: 78, cover: 20 }, { cost: 1400, gewinn: 100, cover: 28, jobs: 3 }, { cost: 2200, gewinn: 128, cover: 38, jobs: 4 }] },
};
// Ausstrahlung (sim.js AURA, Format [Art, Wert, Reichweite, Grund]) – Bauhof: gepflegte Straßen (sicher), etwas Motorenlärm
const AURA_NEU = { bauhof: [['sicher', 1, 3, 'gepflegt'], ['laerm', -1, 2, 'werkhof']], handwerk: [['leben', 1, 2, 'arbeit'], ['laerm', -1, 1, 'werkzeug']] };
const STUFEN_NAMEN = {   // Stufe 1 = Name im Baumenü (verständlich), 2–4 = Ausbau
  bauhof: [L('Bauhof', 'Works Yard'), L('Großer Bauhof', 'Town Works Yard'), L('Stadtbetriebe', 'Valley Works'), L('Tal-Betriebshof', 'Valley Works Depot')],
  handwerk: [L('Elektro & Installateur', 'Plumbing & Electric'), L('Handwerksbetrieb', 'Trades Workshop'), L('Stördienst', 'Service Depot'), L('Stördienst-Zentrale', 'Valley Service Co.')],
};
const BESCHREIBUNG = {
  bauhof: L('Der Trupp rückt von selbst aus und richtet Laternen, Äste und Müll – günstiger als von Hand. In der Nähe geht weniger kaputt. Ab etwa 150 Einwohnern trägt ihn die Müllgebühr.',
            'The crew heads out on its own to fix lamps, branches and trash – cheaper than doing it by hand. Less goes wrong nearby. From about 150 residents on, the trash fee pays for it.'),
  handwerk: L('Elektriker und Installateur unter einem Dach: kümmert sich in der Nähe um Laternen, Stromausfälle und Rohre. Als Pacht-Betrieb verdient er sein eigenes Geld.',
              'Electrician and plumber under one roof: looks after lamps, power outages and pipes nearby. As a leased business it earns its own money.'),
};

// ---------- Brett: Hand-Aufträge (nur wenn KEIN passender Dienst da ist; Typ-Name = brett.js TYPES-Schlüssel) ----------
// gewitter ersetzt den alten Brett-Auftrag (alte Spielstände mit a.base zählen weiter gebaute Laternen)
const BRETT = {
  gewitter:   { schaden: ['lampe'], t: L('Nach dem Unwetter', 'After the storm'), g: L('{n} Laternen sind dunkel geblieben. Tipp sie an und bring sie wieder zum Leuchten.', '{n} lamps have stayed dark. Tap them to light them up again.') },
  aeste:      { schaden: ['ast'], t: L('Äste auf der Straße', 'Branches down'), g: L('Auf {n} Straßen liegen Äste. Tipp sie an und räum sie weg.', 'Branches are down on {n} roads. Tap them to clear the way.') },
  kehrwoche:  { schaden: ['muell', 'graffiti'], t: L('Kehrwoche', 'Clean-up week'), g: L('Rosie: „So lassen wir unser Fogwick nicht aussehen.“ Räum {n} Ecken auf.', 'Rosie: “We can’t leave our Fogwick looking like this.” Tidy up {n} spots.') },
  frostschaden: { schaden: ['schlagloch', 'rohr'], t: L('Frostschäden', 'Frost damage'), g: L('Der Winter hat an {n} Stellen genagt. Flick die Straßen wieder.', 'Winter has nibbled at {n} spots. Patch the roads up again.') },
};
const ROSIE_TIPP = { t: L('Ein Gedanke von Rosie', 'A thought from Rosie'),
  z: [L('Hallo {name},', 'Dear {name},'), L('du flickst unser Fogwick mit eigenen Händen – das rührt mich. Ein Bauhof würde dir das abnehmen, und die Müllgebühr trägt ihn bald von selbst.', 'you’ve been patching up our Fogwick with your own hands – that touches me. A works yard would take it off your shoulders, and the trash fee will soon pay for it.'), L('Deine Rosie', 'Yours, Rosie')] };

// ---------- Neuigkeiten-Stapel: eine Zeile je Dienst und Tag (wird beim nächsten Einsatz fortgeschrieben) ----------
const NEWS = {
  einzel:  L('{b} hat „{t}“ gerichtet (−{g} G).', '{b} fixed “{t}” (−{g} G).'),
  einzel0: L('{b} hat „{t}“ gerichtet.', '{b} fixed “{t}”.'),
  buendel: L('{b} hat heute {n} Schäden gerichtet (−{g} G).', '{b} fixed {n} problems today (−{g} G).'),
  buendel0: L('{b} hat heute {n} Schäden gerichtet.', '{b} fixed {n} problems today.'),
  selbst:  L('Die Nachbarn haben selbst mit angepackt ({n}×).', 'The neighbors rolled up their sleeves ({n}×).'),
  kasse:   L('{b} wartet: Die Stadtkasse ist gerade leer.', '{b} is waiting: the town coffers are empty right now.'),
  neu:     L('{t}: {n}× in der Stadt.', '{t}: {n}× around town.'),
  gebuehr: L('Müllgebühren: +{g} G.', 'Trash fees: +{g} G.'),
  ledger: 's_l_reparatur', ledgerG: 's_l_gebuehr',
};
// ---------- Texte der Info-Leiste ----------
const UI = {
  richten: L('Richten · {g} G', 'Fix · {g} G'), zu: L('Schließen', 'Close'), fehlt: L('Es fehlen {g} G.', 'You need {g} G more.'),
  hand: L('Noch kümmert sich niemand darum. Du kannst es gleich selbst richten.', 'Nobody is looking after it yet. You can fix it yourself right away.'),
  weg: L('{b} ist unterwegs · ca. {h}', '{b} is on the way · about {h}'), arbeit: L('{b} arbeitet gerade · noch ca. {h}', '{b} is at work · about {h} left'),
  wartet: L('{b} kommt, sobald ein Trupp frei ist.', '{b} will come as soon as a crew is free.'), nacht: L('{b} kommt morgen früh.', '{b} will come first thing in the morning.'),
  kasse: L('{b} wartet noch: Die Stadtkasse ist gerade leer.', '{b} is waiting: the town coffers are empty right now.'),
  selbst: L('Sonst packen in {d} Tagen die Nachbarn mit an.', 'Otherwise the neighbors will pitch in within {d} days.'), selbst1: L('Sonst packen morgen die Nachbarn mit an.', 'Otherwise the neighbors will pitch in tomorrow.'),
  strom: L('Kommt von selbst zurück · ca. {h}', 'Comes back by itself · about {h}'),
  std: L('{n} Std.', '{n} h'), min: L('{n} Min.', '{n} min'), erledigt: L('Erledigt!', 'Done!'), danke: L('Danke, {name}!', 'Thanks, {name}!'),
  kostet: L('Kostet die Stadt {g} G.', 'Costs the town {g} G.'), gratis: L('Kostet nichts.', 'Free of charge.'),
};
const I18N = { de: { s_l_reparatur: 'Reparaturen', s_l_gebuehr: 'Müllgebühren', s_auy_gepflegt: 'gepflegte Straßen', s_auy_werkhof: 'Werkhof', s_auy_werkzeug: 'Werkzeug' }, en: { s_l_reparatur: 'Repairs', s_l_gebuehr: 'Refuse fees', s_auy_gepflegt: 'tidy streets', s_auy_werkhof: 'works yard', s_auy_werkzeug: 'tools' } };
for (const id in STUFEN_NAMEN) STUFEN_NAMEN[id].forEach((n, i) => { const k = 's_b_' + id + (i ? '_' + (i + 1) : ''); I18N.de[k] = n.de; I18N.en[k] = n.en; });
for (const id in BESCHREIBUNG) { I18N.de['s_d_' + id] = BESCHREIBUNG[id].de; I18N.en['s_d_' + id] = BESCHREIBUNG[id].en; }

// ---------- Rechen-Helfer (rein, testbar) ----------
const handKosten = k => (SCHAEDEN[k] && SCHAEDEN[k].hand) || 0;
const lvI = lv => Math.max(0, Math.min(3, (lv || 1) - 1));
// Kosten, wenn Dienst d (Stufe lv) es macht; rabatt = vorhandene Rabatt-Gebäude als Liste von BDEF-IDs
function dienstKosten(k, d, lv, rabatt) { const s = SCHAEDEN[k], D = DIENSTE[d]; if (!s || !D) return 0; let c = handKosten(k) * D.kost[lvI(lv)]; for (const r in (s.rabatt || {})) if ((rabatt || []).includes(r)) c *= s.rabatt[r]; return c > 0 ? Math.max(2, Math.round(c)) : 0; }
// Arbeitszeit in Spielstunden (ohne Anfahrt); außerhalb der Reichweite doppelt
function arbeitStd(k, d, lv, aussen) { const s = SCHAEDEN[k], D = DIENSTE[d]; return s.std * D.tempo[lvI(lv)] * (aussen ? REGELN.ausserhalbFaktor : 1); }
// Gesamtdauer in Spielstunden: Anfahrt (Felder / 34 je Std.) + Arbeit
function dauerStd(k, d, lv, felder, aussen) { return Math.round((felder / REGELN.felderJeStd + arbeitStd(k, d, lv, aussen)) * 10) / 10; }
// Wer macht es? vorhanden = { dienstId: Stufe } der offenen Gebäude → erster in Rang-Reihenfolge, sonst null (= Hand / Brett)
function werRepariert(k, vorhanden) { const s = SCHAEDEN[k]; if (!s) return null; for (const d of s.wer) { const lv = vorhanden && vorhanden[d]; if (lv && lv >= (s.abStufe || 1)) return d; } return null; }
// Wie viele Stück entstehen? Vorsorge mindert, Deckel über maxOffen
function anzahl(k, rnd, offen, pop, vorsorgeAnteil) { const s = SCHAEDEN[k], frei = Math.max(0, REGELN.maxOffen(pop) - offen); const roh = s.n[0] + Math.floor(rnd * (s.n[1] - s.n[0] + 1)); return Math.min(frei, Math.max(0, Math.round(roh * (1 - (vorsorgeAnteil || 0))))); }

const API = { REGELN, DIENSTE, SCHAEDEN, QUELLEN, BDEF_NEU, AURA_NEU, STUFEN_NAMEN, BESCHREIBUNG, BRETT, ROSIE_TIPP, NEWS, UI, I18N, handKosten, dienstKosten, arbeitStd, dauerStd, werRepariert, anzahl, lvI };
// Texte sofort eintragen (i18n*.js laden vor dieser Datei, sim.js danach) – vorhandene Schlüssel bleiben unangetastet
if (root.I18N) for (const l of ['de', 'en']) if (root.I18N[l]) for (const k in I18N[l]) if (root.I18N[l][k] == null) root.I18N[l][k] = I18N[l][k];
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.REPARATUR_KATALOG = API;
})(typeof window !== 'undefined' ? window : globalThis);
