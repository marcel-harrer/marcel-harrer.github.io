// ENTSCHEIDUNGEN-KATALOG: Bürger-Anträge, Bürgerversammlungen, friedliche Proteste und sanftes Wetter als Daten.
// Spezifikation: work57/Entscheidungen.md · Stand 22.12.2026 · eingebunden über entscheidungen.js (window.ENTSCH, Welle 1). EN auf US-Schreibung gebracht (work66).
// Format der Briefe = Anträge aus stadtleben-katalog.js: antrag: { <key>: { key, who, title, lines, def, still, opts: [{ id, label, res, eff }] } }
// Zusätze (alle freiwillig, der heutige Code ignoriert sie): why (Warum-Zeilen), frist, opts[].art, opts[].fx (Folgen als Daten),
// opts[].hidden (nur stille Antwort), opts[].can (Option nur anbieten, wenn möglich).
// Platzhalter: {f} Sprecher · {o} zweite Person · {name} Spieler · neu: {ort} Viertel/Gebäude · {zahl} {zahl2} Anzahl · {g} Kosten.
// Nummern 201–227 Entscheidungen, 231–233 Wetter (frei im Stadtleben-Katalog, dort höchste Nummer 120).
// Arten: antrag (eine Person oder ein Viertel-Sprecher schreibt) · versammlung (zwei Lager im Rathaus-Saal) · protest (friedlich, sichtbar) · wetter.
// Antwort-Arten je Option: kasse (kostet einmal Geld, wirkt sofort) · wort (Versprechen → Auftrag auf Rosies Brett) · regel (ändert eine
// Rathaus-Regel dauerhaft, hat Gewinner und Verlierer) · lassen (nichts tun) · ja (freundliche Wahl ohne Verlierer).
(function () {
  'use strict';
  const L = (de, en) => ({ de, en });

  // ---------- Folgen als Daten ----------
  // fx = { g: 'k'|'m'|'g' Kosten-Stufe · an: Ansehen · herz · ruf: {cozy|busy|chic|safe|live|myst: Punkte Ruf-Zuschlag} · a/o: Laune Sprecher/Zweiter
  //        laune: {gruppe: Punkte} · konto: 'null'|'halb'|Zahl (Ärger-Konto des Themas) · gegen: {thema: Punkte} (Konto der Gegenseite)
  //        regel: {schlüssel: wert} · wort: {typ, n, tage} · geschenk: Deko-Kennung · nach: Kennung eines Folge-Falls }
  const KOST = { k: 0.6, m: 1.5, g: 3 };
  const basis = () => { try { return Math.round((150 + G.S.people.length * 8) / 10) * 10; } catch (e) { return 150; } };   // wie Lohn eines Brett-Auftrags
  const kosten = st => Math.round(basis() * (KOST[st] || 0) / 10) * 10;
  function apply(B, H, fx, def) {
    if (!fx || !H) return; const S = (typeof G !== 'undefined' && G.S) || null, r = (B && B.roles) || {};
    if (fx.g && S) { const k = kosten(fx.g); S.gold = (S.gold || 0) - k; if (H.buch) H.buch('s_l_entscheid', -k); }
    if (fx.an) { try { G.debug.fame(fx.an, 'entscheid'); } catch (e) { /* egal */ } }
    if (fx.herz && H.herz) H.herz(fx.herz);
    if (fx.a && H.mood) H.mood(r.a, fx.a);
    if (fx.o && H.mood) H.mood(r.b, fx.o);
    if (fx.ruf && H.ruf) for (const k in fx.ruf) H.ruf(k, fx.ruf[k]);                      // neu: abklingender Ruf-Zuschlag (Spez. 6)
    if (fx.laune && H.gruppe && H.mood) for (const g in fx.laune) for (const p of H.gruppe(g, B).slice(0, 40)) H.mood(p, fx.laune[g]);   // neu: Gruppe → Leute
    if (fx.konto != null && H.konto && def) H.konto(def.thema, fx.konto);                  // neu: Ärger-Konto setzen/ändern
    if (fx.gegen && H.konto) for (const t in fx.gegen) H.konto(t, fx.gegen[t]);
    if (fx.regel && H.sl) { const f = H.sl.fol, e = f.ent || (f.ent = {}); for (const k in fx.regel) e[k] = fx.regel[k]; if (H.regel) for (const k in fx.regel) H.regel(k, fx.regel[k], B); }
    if (fx.wort && H.wort) H.wort(fx.wort, B, def);                                        // neu: Versprechen aufs Brett
    if (fx.geschenk && H.geschenk) H.geschenk(fx.geschenk, B);
  }
  let CUR = null;   // Fall, dessen Optionen gerade gebaut werden (damit eff das Thema kennt)
  const mk = art => (id, label, res, fx, more) => { const def = CUR; return Object.assign({ id, art, label, res, fx: fx || {}, eff: (B, H) => apply(B, H, fx, def) }, more || {}); };
  const K = mk('kasse'), W = mk('wort'), R = mk('regel'), N = mk('lassen'), J = mk('ja');
  // stille Antwort, die keine sichtbare Option ist: kleiner Kompromiss, der von selbst läuft (nie Geld, nie Versprechen)
  const ST = (res, fx) => Object.assign(mk('still')('still', L('', ''), res, fx), { hidden: true });
  const s = (H, k) => { try { return H && H.sig ? +H.sig(k) || 0 : 0; } catch (e) { return 0; } };   // Signal aus einem Spiel-System (Spez. 2)
  const fall = (o, bau) => { CUR = o; o.antrag = { brief: Object.assign({ key: 'brief', who: 'a' }, bau()) }; CUR = null; return o; };

  // ---------- Themen (Ärger-Konten 0–100, je Viertel oder stadtweit) ----------
  const THEMEN = {
    wald: { name: L('Wald', 'Woods'), ic: 'baum' }, ruhe: { name: L('Ruhe', 'Peace and quiet'), ic: 'note' },
    wege: { name: L('Wege', 'Roads'), ic: 'weg' }, wohnen: { name: L('Wohnen', 'Housing'), ic: 'haus' },
    gruen: { name: L('Grün', 'Green space'), ic: 'blume' }, arbeit: { name: L('Arbeit', 'Work'), ic: 'hammer' },
    laden: { name: L('Läden', 'Shops'), ic: 'korb' }, wandel: { name: L('Wandel', 'Change'), ic: 'uhr' },
  };
  // Gruppen für Laune-Folgen: wer gehört dazu (H.gruppe löst sie auf echte Leute auf)
  const GRUPPEN = {
    anwohner: L('Anwohner im Ring des Anlasses', 'residents within the ring of the cause'), viertel: L('Haushalte des Viertels', 'households of the district'),
    belegschaft: L('Leute, die im betroffenen Betrieb arbeiten', 'people who work at the business concerned'), haendler: L('Ladenbesitzer und Pächter', 'shopkeepers and tenants'),
    wirte: L('Wirte und ihre Stammgäste', 'tavern owners and their regulars'), familien: L('Haushalte mit Kindern', 'households with children'),
    jugend: L('13 bis 19 Jahre', 'aged 13 to 19'), alte: L('ab 60 Jahren', 'aged 60 and over'), nachtvolk: L('Nachtvolk um Vesper', 'the night folk around Vesper'),
    naturfreunde: L('Interesse Natur, Garten, Wandern', 'interested in nature, gardening, hiking'), alle: L('alle Bewohner (gedeckelt)', 'all residents (capped)'),
  };
  // Versprechen = Auftrag auf Rosies Brett (Art „wort“), Fortschritt nur über Zählwerte
  const WORT = {
    baeume: { t: L('Versprochen: {n} Bäume pflanzen', 'Promised: plant {n} trees'), zaehlt: 'built_baum+built_pine' },
    laternen: { t: L('Versprochen: {n} Laternen aufstellen', 'Promised: put up {n} lamps'), zaehlt: 'built_lamp (nahe {ort})' },
    gruenstreifen: { t: L('Versprochen: {n} Felder Grün als Puffer', 'Promised: {n} tiles of green as a buffer'), zaehlt: 'Park-/Waldfelder zwischen Anlass und Häusern' },
    park: { t: L('Versprochen: ein Park mit Spielecke', 'Promised: a park with a play corner'), zaehlt: 'Park Stufe 2 in 10 Min. Wegzeit' },
  };

  // ---------- Die Fälle ----------
  const FAELLE = [

    // ===== A · Bürger-Anträge (17) =====
    fall({ nr: 201, id: 'eiche', art: 'antrag', thema: 'wald', g: 'B', col: 'gruen', ic: 'baum', cool: 24, w: 0.7, ab: { pop: 30, kap: 2 }, sprecher: 'hugo',
      name: L('Die alte Eiche', 'The old oak'), sig: H => s(H, 'forst.altInZone') >= 1 }, () => ({
      title: L('{f} bittet: Lasst die alte Eiche stehen', '{f} asks: let the old oak stand'),
      lines: [L('In der neuen Forst-Zone steht eine Eiche, die älter ist als das Rathaus. Mein Großvater hat schon darunter Brotzeit gemacht. Lässt du sie stehen, {name}?', 'There is an oak in the new forestry zone that is older than the town hall. My grandfather ate his lunch under it. Will you let it stand, {name}?')],
      why: [L('Ein alter Baum steht in einer Forst-Zone.', 'An old tree stands inside a forestry zone.'), L('Alte Bäume zählen doppelt als Grün.', 'Old trees count double as green.')],
      def: 'schutz', still: L('Keine Antwort aus dem Rathaus – der Förster hat ein Band um die Eiche gebunden und sägt drum herum.', 'No answer from the town hall – the forester tied a ribbon round the oak and cuts around it.'),
      opts: [R('schutz', L('Die Eiche wird geschützt', 'Protect the oak'), L('An der Eiche hängt jetzt ein Schild: „Protected Tree“.', 'A sign now hangs on the oak: “Protected Tree”.'), { a: 2, an: 1, ruf: { cozy: 2 }, konto: -10, regel: { baumSchutz: 1 } }),
        R('alle', L('Alle alten Bäume schützen', 'Protect every old tree'), L('Der Forst lässt ab jetzt jeden alten Baum stehen.', 'From now on the foresters leave every old tree standing.'), { a: 2.5, an: 2, ruf: { cozy: 3, busy: -1 }, laune: { belegschaft: -0.5 }, konto: 'null', regel: { forstAltSchutz: 1 } }, { immer: 1 }),
        N('forst', L('Das entscheidet der Forst', 'Leave it to the foresters'), L('Die Eiche bleibt vorerst im Forstplan.', 'For now the oak stays in the felling plan.'), { a: -1.5, konto: 10 })] })),

    fall({ nr: 202, id: 'waldListe', art: 'antrag', thema: 'wald', g: 'S', szene: 'liste', col: 'gruen', ic: 'klemmbrett', cool: 12, w: 1, ab: { pop: 50, kap: 2 },
      name: L('Liste „Save the Woods“', 'Petition “Save the Woods”'), sig: H => s(H, 'forst.ueber') >= 6 || s(H, 'konto.wald') >= 50 }, () => ({
      title: L('Liste „Save the Woods“: {zahl} Unterschriften', 'Petition “Save the Woods”: {zahl} signatures'),
      lines: [L('Am Hang fallen mehr Bäume, als nachwachsen. Man hört die Sägen bis in die Stadtmitte. Wir bitten das Rathaus: langsamer, {name}. Der Wald war vor uns da.', 'More trees are falling on the slope than are growing back. You can hear the saws all the way into town. We ask the town hall: slow down, {name}. The woods were here before us.')],
      why: [L('Der Forst fällt seit Tagen mehr, als nachwächst.', 'For days the foresters have felled more than grows back.'), L('Kahle Stellen drücken die Laune am Waldrand.', 'Bare patches lower the mood along the forest edge.')],
      def: 'still', still: L('Keine Antwort aus dem Rathaus. Die Liste hängt weiter am Brett.', 'No answer from the town hall. The petition stays on the board.'),
      opts: [R('schonend', L('Forst auf „schonend“ stellen', 'Set forestry to “gentle”'), L('Die Sägen laufen jetzt nur noch halbtags.', 'The saws now run half days only.'), { an: 2, ruf: { cozy: 3, busy: -2 }, laune: { naturfreunde: 2, belegschaft: -1 }, konto: 'null', gegen: { arbeit: 15 }, regel: { forst: 'schonend' } }),
        W('pflanzen', L('Versprechen: 20 Bäume nachpflanzen', 'Promise: plant 20 new trees'), L('Das Rathaus hat versprochen: 20 neue Bäume in 6 Tagen.', 'The town hall has promised: 20 new trees within 6 days.'), { an: 1, laune: { naturfreunde: 1 }, konto: 'halb', wort: { typ: 'baeume', n: 20, tage: 6 } }),
        N('weiter', L('Der Forst arbeitet weiter wie bisher', 'Forestry carries on as before'), L('Die Liste bleibt im Rathaus hängen – unbeantwortet.', 'The petition stays pinned up at the town hall – unanswered.'), { ruf: { cozy: -2 }, laune: { naturfreunde: -1.5 }, konto: 10, nach: 'waldDemo' }),
        ST(L('Der Förster hat von sich aus eine Reihe Setzlinge gesteckt.', 'The forester planted a row of saplings of his own accord.'), { laune: { naturfreunde: 0.5 }, konto: -15 })] })),

    fall({ nr: 203, id: 'laermListe', art: 'antrag', thema: 'ruhe', g: 'S', szene: 'liste', col: 'orange', ic: 'note', cool: 12, w: 1, ab: { pop: 40, kap: 1 },
      name: L('Liste „Zu laut!“', 'Petition “Too Loud!”'), sig: H => s(H, 'laerm.nachtHaeuser') >= 4 }, () => ({
      title: L('Liste „Zu laut!“ aus der Nachbarschaft von {ort}', 'Petition “Too Loud!” from the neighbors of {ort}'),
      lines: [L('Bis halb zwei wummert es durch die Wand. Die Kinder schlafen im Unterricht ein. Wir mögen {ort} ja – nur nicht um Mitternacht.', 'It thumps through the wall until half past one. The children nod off in class. We do like {ort} – just not at midnight.')],
      why: [L('{zahl} Wohnhäuser liegen nachts im Lärm-Ring.', '{zahl} homes lie inside the noise ring at night.'), L('Kein Grün als Puffer dazwischen.', 'No green buffer in between.')],
      def: 'still', still: L('Keine Antwort aus dem Rathaus. Die Nachbarn haben es dem Wirt selbst gesagt.', 'No answer from the town hall. The neighbors told the owner themselves.'),
      opts: [R('ruhe22', L('Nachtruhe ab 22 Uhr', 'Quiet hours from 10 pm'), L('{ort} dreht ab zehn Uhr leiser.', '{ort} turns it down from ten o’clock.'), { an: 1, ruf: { cozy: 1, live: -2 }, laune: { anwohner: 2, wirte: -1.5, jugend: -1 }, konto: 'null', regel: { ruhe22: 1 } }, { immer: 1 }),
        W('gruen', L('Versprechen: Grünstreifen pflanzen', 'Promise: plant a green buffer'), L('Versprochen: zwei Felder Grün zwischen {ort} und den Häusern, in 6 Tagen.', 'Promised: two tiles of green between {ort} and the homes, within 6 days.'), { laune: { anwohner: 1 }, konto: 'halb', wort: { typ: 'gruenstreifen', n: 2, tage: 6 } }),
        N('laut', L('Wer feiert, darf laut sein', 'Let them have their fun'), L('{ort} bleibt laut, die Liste bleibt liegen.', '{ort} stays loud, the petition stays in the tray.'), { ruf: { cozy: -2, live: 1 }, laune: { anwohner: -1.5, jugend: 0.5 }, konto: 10, nach: 'leiseNacht' }),
        ST(L('Der Wirt hat von sich aus Teppiche an die Wand genagelt. Es hilft ein wenig.', 'The owner nailed carpets to the wall of his own accord. It helps a little.'), { laune: { anwohner: 0.5 }, konto: -15 })] })),

    fall({ nr: 204, id: 'rauch', art: 'antrag', thema: 'ruhe', g: 'B', col: 'orange', ic: 'rauch', cool: 16, w: 0.8, ab: { pop: 60, kap: 2 },
      name: L('Graue Wäsche', 'Gray washing'), sig: H => s(H, 'rauch.wohnHaeuser') >= 3 }, () => ({
      title: L('{f} schreibt wegen des Rauchs von {ort}', '{f} writes about the smoke from {ort}'),
      lines: [L('Wenn der Wind dreht, hängt die Wäsche grau auf der Leine. Niemand will, dass {ort} zumacht. Aber ein Filter wäre ein Segen, {name}.', 'When the wind turns, the laundry hangs gray on the line. Nobody wants {ort} to close. But a filter would be a blessing, {name}.')],
      why: [L('{zahl} Wohnhäuser liegen im Rauch-Ring.', '{zahl} homes lie inside the smoke ring.'), L('Gewerbe und Wohnen grenzen direkt aneinander.', 'Industry and housing sit right next to each other.')],
      def: 'still', still: L('Keine Antwort aus dem Rathaus. Im Betrieb hat man die Wäscheleinen trotzdem gesehen.', 'No answer from the town hall. At the works they noticed the laundry lines all the same.'),
      opts: [K('filter', L('Filter bezuschussen ({g} G)', 'Help pay for a filter ({g} G)'), L('{ort} bekommt einen Filter. Die Wäsche bleibt weiß.', '{ort} gets a filter. The laundry stays white.'), { g: 'm', an: 2, laune: { anwohner: 2, belegschaft: 0.5 }, konto: 'null', regel: { filter: 1 } }),
        W('gruen', L('Versprechen: Grünstreifen pflanzen', 'Promise: plant a green buffer'), L('Versprochen: zwei Felder Grün zwischen {ort} und den Gärten, in 6 Tagen.', 'Promised: two tiles of green between {ort} and the gardens, within 6 days.'), { laune: { anwohner: 1 }, konto: 'halb', wort: { typ: 'gruenstreifen', n: 2, tage: 6 } }),
        N('arbeit', L('Rauch gehört zur Arbeit', 'Smoke is part of the job'), L('Der Schornstein raucht weiter. Gewaschen wird jetzt nach Windrichtung.', 'The chimney keeps smoking. Laundry day now depends on the wind.'), { ruf: { cozy: -2, busy: 1 }, laune: { anwohner: -1.5 }, konto: 10 }),
        ST(L('Der Betrieb heizt jetzt erst an, wenn die Wäsche drinnen ist.', 'The works now fire up only once the laundry is in.'), { laune: { anwohner: 0.5 }, konto: -15 })] })),

    fall({ nr: 205, id: 'schulweg', art: 'antrag', thema: 'wege', g: 'B', col: 'gelb', ic: 'ranzen', cool: 24, w: 0.9, ab: { pop: 40, kap: 1 },
      name: L('Der Schulweg', 'The way to school'), sig: H => s(H, 'schulweg.quertHauptstrasse') >= 1 && s(H, 'kinder') >= 6 }, () => ({
      title: L('Eltern bitten um einen sicheren Schulweg', 'Parents ask for a safe way to school'),
      lines: [L('Morgens rennen dreißig Ranzen über die Hauptstraße. Bisher ist es gut gegangen. Wir möchten nicht warten, bis es einmal nicht gut geht.', 'Every morning thirty book bags dash across the main road. So far it has gone well. We would rather not wait for the day it doesn’t.')],
      why: [L('Der Schulweg kreuzt die Hauptstraße.', 'The way to school crosses the main road.'), L('Dort steht keine Laterne.', 'There is no street lamp there.')],
      def: 'still', still: L('Keine Antwort aus dem Rathaus. Die Eltern haben sich selbst eingeteilt.', 'No answer from the town hall. The parents drew up a rota of their own.'),
      opts: [K('zebra', L('Zebrastreifen und Schülerlotse ({g} G)', 'Zebra crossing and a crossing guard ({g} G)'), L('Ein Zebrastreifen, eine Kelle und ein sehr stolzer Schülerlotse.', 'A zebra crossing, a stop paddle and one very proud crossing guard.'), { g: 'k', an: 2, ruf: { safe: 3 }, laune: { familien: 2 }, konto: 'null', regel: { zebra: 1 } }),
        W('licht', L('Versprechen: 3 Laternen am Schulweg', 'Promise: 3 lamps along the way'), L('Versprochen: drei Laternen am Schulweg, in 6 Tagen.', 'Promised: three lamps along the way to school, within 6 days.'), { laune: { familien: 1 }, konto: 'halb', wort: { typ: 'laternen', n: 3, tage: 6 } }),
        N('aufpassen', L('Die Kinder passen schon auf', 'The children will be careful'), L('Die Ranzen rennen weiter. Die Eltern schauen ihnen länger nach.', 'The book bags keep dashing. The parents watch them go a little longer.'), { ruf: { safe: -2 }, laune: { familien: -2 }, konto: 10 }),
        ST(L('Zwei Väter stehen jetzt morgens selbst an der Straße.', 'Two fathers now stand at the road themselves each morning.'), { laune: { familien: 0.5 }, konto: -10 })] })),

    fall({ nr: 206, id: 'miete', art: 'antrag', thema: 'wohnen', g: 'B', col: 'orange', ic: 'haus', cool: 12, w: 1, ab: { pop: 30, kap: 1 }, sprecher: 'viertel', sammel: 1,
      name: L('Sammel-Brief Miete', 'Joint letter on rent'), sig: H => s(H, 'miete.haushalteAerger') >= 3 }, () => ({
      title: L('Sammel-Brief aus {ort}: Die Miete drückt', 'Joint letter from {ort}: the rent is weighing on us'),
      lines: [L('{zahl} Haushalte in {ort} legen jeden Monat etwas zurück, und am Ende reicht es doch nicht. Bevor jemand die Koffer packt, fragen wir lieber: Geht bei der Miete etwas, {name}?', '{zahl} households in {ort} put a little aside every month, and still it never quite stretches. Before anyone packs their bags we would rather ask: is there any give in the rent, {name}?')],
      why: [L('Die Miete liegt über dem, was die Löhne im Viertel tragen.', 'The rent is above what wages in the district can carry.'), L('{zahl} Haushalte denken über einen Umzug nach.', '{zahl} households are thinking about moving.')],
      def: 'staffel', still: L('Keine Antwort – Ida hat den üblichen Staffel-Vorschlag gestempelt.', 'No answer – Ida stamped the usual stepped proposal.'),
      opts: [R('senken', L('Miete im Viertel um 10 % senken', 'Lower the district’s rent by 10 %'), L('Die Miete in {ort} sinkt um ein Zehntel.', 'Rent in {ort} drops by a tenth.'), { an: 1, laune: { viertel: 2.5 }, konto: 'null', regel: { mieteViertel: -10 } }),
        R('staffel', L('Halb jetzt, halb zum Jahreswechsel', 'Half now, half at the new year'), L('5 % weniger sofort, weitere 5 % zum Jahreswechsel.', '5 % less at once, another 5 % at the new year.'), { laune: { viertel: 1.5 }, konto: 'halb', regel: { mieteViertel: -5, mieteStaffel: -5 } }),
        N('bleibt', L('Die Miete bleibt', 'The rent stays'), L('Die Miete bleibt. Einige Haushalte sehen sich nach etwas Kleinerem um.', 'The rent stays. A few households start looking for somewhere smaller.'), { laune: { viertel: -2 }, konto: 10, regel: { mieteAbgelehnt: 1 } })] })),

    fall({ nr: 207, id: 'spielplatz', art: 'antrag', thema: 'gruen', g: 'B', col: 'gelb', ic: 'schaukel', cool: 24, w: 0.9, ab: { pop: 30, kap: 1 },
      name: L('Ein Brief in Buntstift', 'A letter in crayon'), sig: H => s(H, 'kinder.ohnePark') >= 5 }, () => ({
      title: L('Die Kinder aus {ort} wünschen sich einen Spielplatz', 'The children of {ort} would like a playground'),
      lines: [L('Wir sind {zahl} Kinder und haben nur den Wendehammer. Der Wendehammer hat keine Schaukel. Bitte, {name}!', 'There are {zahl} of us and all we have is the cul-de-sac. The cul-de-sac has no swing. Please, {name}!')],
      why: [L('{zahl} Kinder wohnen weiter als 10 Minuten vom nächsten Park.', '{zahl} children live more than 10 minutes from the nearest park.')],
      def: 'still', still: L('Keine Antwort aus dem Rathaus. Die Kinder haben trotzdem etwas zum Schaukeln gefunden.', 'No answer from the town hall. The children found something to swing on anyway.'),
      opts: [W('park', L('Versprechen: ein Park mit Spielecke', 'Promise: a park with a play corner'), L('Versprochen: ein Park mit Spielecke in der Nähe, in 8 Tagen.', 'Promised: a park with a play corner nearby, within 8 days.'), { laune: { familien: 1.5 }, konto: 'halb', wort: { typ: 'park', n: 1, tage: 8 } }),
        K('schaukel', L('Eine Hof-Schaukel spendieren ({g} G)', 'Pay for a backyard swing ({g} G)'), L('Im Hof steht jetzt eine Schaukel. Sie quietscht herrlich.', 'There is a swing in the yard now. It squeaks gloriously.'), { g: 'k', an: 1, ruf: { cozy: 1 }, laune: { familien: 1.5 }, konto: 'halb', geschenk: 'schaukel' }),
        N('spaeter', L('Im Moment nicht', 'Not right now'), L('Der Wendehammer bleibt der Spielplatz.', 'The cul-de-sac remains the playground.'), { laune: { familien: -1 }, konto: 5 }),
        ST(L('Ein Vater hat einen alten Reifen in den Baum gehängt.', 'One of the fathers hung an old tire from a tree.'), { laune: { familien: 0.5 }, konto: -10 })] })),

    fall({ nr: 208, id: 'eckladen', art: 'antrag', thema: 'laden', g: 'B', col: 'blau', ic: 'korb', cool: 16, w: 0.9, ab: { pop: 50, kap: 2 }, sprecher: 'viertel', sammel: 1,
      name: L('Achtzehn Minuten für Milch', 'Eighteen minutes for milk'), sig: H => s(H, 'laden.haushalteOhne') >= 5 }, () => ({
      title: L('In {ort} fehlt ein Laden', '{ort} has no shop'),
      lines: [L('Für eine Tüte Milch laufe ich achtzehn Minuten, {name}. Hin. Bei Regen fühlt es sich an wie vierzig.', 'I walk eighteen minutes for a carton of milk, {name}. One way. In the rain it feels like forty.')],
      why: [L('{zahl} Haushalte haben keinen Laden in 10 Minuten Wegzeit.', '{zahl} households have no shop within a 10-minute walk.')],
      def: 'still', still: L('Keine Antwort aus dem Rathaus. In {ort} hilft man sich vorerst selbst.', 'No answer from the town hall. For now {ort} is helping itself.'),
      opts: [R('ecke', L('Einen Eckladen erlauben', 'Allow a corner shop'), L('Ein Feld in {ort} ist frei für einen Eckladen. Wer mag, darf gründen.', 'One tile in {ort} is cleared for a corner shop. Anyone who fancies it may set up.'), { laune: { viertel: 1.5 }, konto: 'halb', regel: { eckladen: 1 } }),
        K('wagen', L('Verkaufswagen, zweimal die Woche ({g} G)', 'A grocery truck, twice a week ({g} G)'), L('Dienstags und freitags hupt jetzt der Verkaufswagen in {ort}.', 'On Tuesdays and Fridays the grocery truck now honks its horn in {ort}.'), { g: 'k', an: 1, laune: { viertel: 1.5 }, konto: 'null', regel: { verkaufswagen: 1 } }),
        N('zumutbar', L('Der Weg ist zumutbar', 'The walk is manageable'), L('Es bleibt bei achtzehn Minuten. Hin.', 'Eighteen minutes it stays. One way.'), { laune: { viertel: -1.5 }, konto: 10 }),
        ST(L('Die Nachbarn bringen sich jetzt gegenseitig etwas mit.', 'The neighbors now pick things up for one another.'), { laune: { viertel: 0.3 }, konto: -10 })] })),

    fall({ nr: 209, id: 'hundewiese', art: 'antrag', thema: 'gruen', g: 'S', szene: 'zank', col: 'gelb', ic: 'hund', cool: 24, w: 0.6, ab: { pop: 40, kap: 1 },
      name: L('Hund gegen Kartoffelsalat', 'Dog versus potato salad'), sig: H => s(H, 'park.felder') >= 4 && s(H, 'hunde') >= 2 }, () => ({
      title: L('Streit im Park: Hunde oder Picknickdecken?', 'Trouble in the park: dogs or picnic blankets?'),
      lines: [L('{f} sagt: Ein Hund muss rennen. {o} sagt: Aber nicht durch den Kartoffelsalat. Beide haben recht. Was nun, {name}?', '{f} says: a dog has to run. {o} says: but not through the potato salad. Both are right. What now, {name}?')],
      why: [L('Der Park ist beliebt und wird eng.', 'The park is popular and getting crowded.')],
      def: 'selbst', still: L('Keine Antwort aus dem Rathaus – also haben die zwei es unter sich ausgemacht.', 'No answer from the town hall – so the two of them sorted it out between themselves.'),
      opts: [R('ecke', L('Eine Hundewiese am Parkrand', 'A dog meadow at the edge of the park'), L('Eine Ecke des Parks gehört jetzt den Hunden. Der Kartoffelsalat ist sicher.', 'One corner of the park now belongs to the dogs. The potato salad is safe.'), { a: 1.5, o: 1.5, ruf: { cozy: 2 }, konto: 'null', regel: { hundewiese: 1 } }, { can: H => s(H, 'park.felder') >= 9 }),
        R('leine', L('Leinen-Pflicht im Park', 'Dogs on leads in the park'), L('Im Park gilt jetzt die Leine.', 'Dogs are now kept on leads in the park.'), { a: -1, o: 1.5, konto: 'halb', regel: { leine: 1 } }),
        N('selbst', L('Das regeln die zwei unter sich', 'Let the two of them sort it out'), L('{f} und {o} haben sich auf Uhrzeiten geeinigt. Halbwegs.', '{f} and {o} have agreed on times of day. More or less.'), { a: -0.3, o: -0.3, konto: -5 })] })),

    fall({ nr: 210, id: 'sterne', art: 'antrag', thema: 'wandel', g: 'B', col: 'blau', ic: 'stern', cool: 48, w: 0.5, ab: { pop: 50, kap: 2 }, sprecher: 'vesper', ruf: { myst: 0.5 },
      name: L('Ein wenig Dunkel', 'A little darkness'), sig: H => s(H, 'laternen.amFriedhof') >= 4 }, () => ({
      title: L('{f} bittet: Lasst der Nacht ein wenig Dunkel', '{f} asks: leave the night a little darkness'),
      lines: [L('Am Friedhof brennen so viele Laternen, dass man keinen Stern mehr sieht. Die Nacht gehört auch zu Fogwick, {name}. Könnten die Lampen dort ab elf schlafen gehen?', 'So many lamps burn by the graveyard that you cannot see a single star. The night belongs to Fogwick too, {name}. Could the lamps there go to bed at eleven?')],
      why: [L('Viele Laternen stehen rund um den Friedhof.', 'Many lamps stand around the graveyard.'), L('Laternen geben Sicherheit, nehmen aber die Sterne.', 'Lamps give safety but take away the stars.')],
      def: 'still', still: L('Keine Antwort aus dem Rathaus. Wachtmeister Griswick hat eine eigene Lösung vermerkt.', 'No answer from the town hall. Constable Griswick has put a solution of his own on record.'),
      opts: [R('friedhof', L('Am Friedhof ab 23 Uhr dimmen', 'Dim the graveyard lamps from 11 pm'), L('Am Friedhof wird es ab elf dunkel. Man sieht wieder Sterne.', 'By the graveyard it goes dark at eleven. The stars are back.'), { a: 2, ruf: { myst: 2, safe: -1 }, laune: { nachtvolk: 2 }, konto: 'null', regel: { dimmen: 'friedhof' } }),
        R('alle', L('In der ganzen Stadt ab 23 Uhr dimmen', 'Dim the whole town from 11 pm'), L('Ab elf schläft das Licht in ganz Fogwick. Fast überall.', 'From eleven the lights sleep all over Fogwick. Almost all over.'), { a: 2.5, ruf: { myst: 3, safe: -3 }, laune: { nachtvolk: 2.5, alte: -1 }, konto: 'null', regel: { dimmen: 'stadt' } }),
        N('hell', L('Licht bleibt Licht', 'The lamps stay on'), L('Die Laternen brennen weiter die ganze Nacht.', 'The lamps keep burning all night long.'), { a: -1, ruf: { safe: 1 }, laune: { nachtvolk: -1 }, konto: 5 }),
        ST(L('Otto lässt die zwei Lampen am Friedhofstor ab elf aus. Vorschriftsgemäß vermerkt.', 'Otto leaves the two lamps at the graveyard gate off from eleven. Duly recorded.'), { laune: { nachtvolk: 0.5 }, konto: -10 })] })),

    fall({ nr: 211, id: 'firmaAnbau', art: 'antrag', thema: 'ruhe', g: 'B', col: 'blau', ic: 'hammer', cool: 12, w: 0.8, ab: { pop: 80, kap: 2 },
      name: L('Die zweite Halle', 'The second shed'), sig: H => s(H, 'firma.anbauNebenWohnen') >= 1 }, () => ({
      title: L('{f} möchte {ort} erweitern – die Nachbarn zögern', '{f} wants to extend {ort} – the neighbors are wary'),
      lines: [L('Der Betrieb läuft, {name}, ich brauche eine zweite Halle. Die Nachbarn fürchten den Lärm. Ich verstehe das. Die Halle brauche ich trotzdem.', 'Business is good, {name}, and I need a second shed. The neighbors fear the noise. I understand that. I still need the shed.')],
      why: [L('{ort} ist voll ausgelastet.', '{ort} is working at full stretch.'), L('Der Anbau läge neben Wohnhäusern.', 'The extension would sit next to homes.')],
      def: 'hecke', still: L('Keine Antwort – Ida hat genehmigt, mit der üblichen Hecken-Auflage.', 'No answer – Ida approved it, with the usual hedge condition.'),
      opts: [R('hecke', L('Genehmigen – mit Hecke zur Wohnseite', 'Approve – with a hedge on the housing side'), L('{ort} wächst, und zwischen Halle und Häusern wächst eine Hecke.', '{ort} grows, and between shed and homes a hedge grows too.'), { a: 1.5, ruf: { busy: 2 }, laune: { anwohner: 0.5 }, konto: 'halb', regel: { anbau: 'hecke' } }),
        R('frei', L('Genehmigen ohne Auflage', 'Approve without conditions'), L('{ort} bekommt die zweite Halle, gleich am Zaun.', '{ort} gets its second shed, right up against the fence.'), { a: 2.5, ruf: { busy: 2, cozy: -1 }, laune: { anwohner: -1.5 }, konto: 10, regel: { anbau: 'frei' } }),
        N('woanders', L('Hier nicht – anderen Platz suchen', 'Not here – find another spot'), L('{f} sucht jetzt einen Platz in der Gewerbe-Zone.', '{f} is now looking for a spot in the industrial zone.'), { a: -1, laune: { anwohner: 1 }, konto: 'null', regel: { anbau: 'nein' } })] })),

    fall({ nr: 212, id: 'leerstand', art: 'antrag', thema: 'laden', g: 'B', col: 'blau', ic: 'schild', cool: 24, w: 0.7, ab: { pop: 50, kap: 2 },
      name: L('For Lease', 'For Lease'), sig: H => s(H, 'leerstand.tage') >= 10 && s(H, 'jugend') >= 4 }, () => ({
      title: L('Der leere Laden: Proberaum oder Pächter?', 'The empty shop: rehearsal room or tenant?'),
      lines: [L('Der Laden an der Ecke steht seit Wochen leer. Wir sind eine Band ohne Keller, {name}. Mr. Quill sagt, ein Laden muss Miete bringen. Wir sagen: Ein Laden muss leben.', 'The corner shop has stood empty for weeks. We are a band without a basement, {name}. Mr. Quill says a shop must bring in rent. We say a shop must be alive.')],
      why: [L('Ein Laden steht seit über 10 Tagen leer.', 'A shop has stood empty for more than 10 days.'), L('Den Jugendlichen fehlt ein Treffpunkt.', 'The young people have nowhere to meet.')],
      def: 'still', still: L('Keine Antwort aus dem Rathaus. Die Band hat fürs Erste ein Dach gefunden.', 'No answer from the town hall. The band has found a roof for the time being.'),
      opts: [R('probe', L('Proberaum – vorerst mietfrei', 'Rehearsal room – rent-free for now'), L('Aus dem leeren Laden dringt jetzt Schlagzeug. Vormittags ist Ruhe, versprochen.', 'Drums now sound from the empty shop. Mornings are quiet, they promise.'), { a: 2, ruf: { live: 3 }, laune: { jugend: 2.5, anwohner: -0.5 }, konto: 'null', regel: { proberaum: 1 } }),
        K('paechter', L('Pächter anlocken: erste Miete frei ({g} G)', 'Tempt a tenant: first rent free ({g} G)'), L('„For Lease“ ist überklebt. Jetzt steht da: „Opening Soon“.', '“For Lease” has been pasted over. It now reads “Opening Soon”.'), { g: 'k', a: -0.5, ruf: { busy: 1, chic: 1 }, laune: { haendler: 1 }, konto: 'null', regel: { paechterBonus: 1 } }),
        N('warten', L('Abwarten', 'Wait and see'), L('Das Schild „For Lease“ bleibt im Fenster.', 'The “For Lease” sign stays in the window.'), { a: -1, ruf: { chic: -1 }, laune: { jugend: -1 }, konto: 5 }),
        ST(L('Die Band probt vorerst in Hugos Scheune. Die Kühe sind geteilter Meinung.', 'For now the band rehearses in Hugo’s barn. The cows are of two minds.'), { laune: { jugend: 0.5 }, konto: -10 })] })),

    fall({ nr: 213, id: 'lohn', art: 'antrag', thema: 'arbeit', g: 'B', col: 'orange', ic: 'lohntuete', cool: 24, w: 0.8, ab: { pop: 80, kap: 2 },
      name: L('Ein kleines Zeichen', 'A small gesture'), sig: H => s(H, 'lohn.unterSchnitt') >= 1 }, () => ({
      title: L('Die Belegschaft von {ort} bittet um ein Gespräch über den Lohn', 'The staff of {ort} ask for a word about wages'),
      lines: [L('Wir arbeiten gern hier. Aber drüben im Tal zahlen sie mehr, und die Jungen rechnen schon. Ein kleines Zeichen würde viele halten, {name}.', 'We like working here. But across the valley they pay more, and the young ones are already doing the sums. A small gesture would keep a lot of us, {name}.')],
      why: [L('Der Lohn bei {ort} liegt unter dem Schnitt im Tal.', 'Wages at {ort} are below the valley average.'), L('{zahl} Leute denken über einen Wechsel nach.', '{zahl} people are thinking about moving on.')],
      def: 'still', still: L('Keine Antwort aus dem Rathaus. Der Meister hat sich selbst etwas einfallen lassen.', 'No answer from the town hall. The foreman came up with something himself.'),
      opts: [R('lohn', L('Lohn auf den Tal-Schnitt anheben', 'Raise wages to the valley average'), L('Bei {ort} gibt es ab dem nächsten Ersten mehr in der Lohntüte.', 'From the first of next month there is more in the paycheck at {ort}.'), { an: 1, ruf: { busy: 2 }, laune: { belegschaft: 2.5 }, konto: 'null', regel: { lohnSchnitt: 1 } }),
        R('samstag', L('Jeden zweiten Samstag frei', 'Every other Saturday off'), L('Bei {ort} ist jeder zweite Samstag frei. Die Angelteiche freuen sich.', 'At {ort} every other Saturday is free. The fishing ponds are delighted.'), { laune: { belegschaft: 2, familien: 0.5 }, konto: 'halb', regel: { samstagFrei: 1 } }),
        N('kasse', L('Im Moment ist kein Geld da', 'There is no money right now'), L('Der Lohn bleibt. Zwei von den Jungen sehen sich drüben im Tal um.', 'Wages stay as they are. Two of the young ones go looking across the valley.'), { laune: { belegschaft: -2 }, konto: 10, nach: 'unsereArbeit' }),
        ST(L('Der Meister hat aus eigener Tasche eine Runde Krapfen spendiert. Für diesmal hält es.', 'The foreman bought a round of donuts out of his own pocket. That will hold for now.'), { laune: { belegschaft: 0.5 }, konto: -10 })] })),

    fall({ nr: 214, id: 'trailer', art: 'antrag', thema: 'wohnen', g: 'B', col: 'blau', ic: 'laterne', cool: 48, w: 0.7, ab: { pop: 80, kap: 2 }, sprecher: 'viertel',
      name: L('Ein Weg und ein Licht', 'A path and a light'), sig: H => s(H, 'wohlstand.schere') >= 1 && s(H, 'viertel.armOhneLicht') >= 1 }, () => ({
      title: L('Brief vom Trailerpark: Wir gehören auch dazu', 'Letter from the trailer park: we belong here too'),
      lines: [L('Drüben am Hang haben sie Laternen an jeder Einfahrt. Bei uns reicht es, wenn man den Weg im Dunkeln findet. Wir wollen nichts geschenkt, {name}. Nur einen Weg und ein Licht.', 'Up on the hill they have a lamp at every driveway. Down here you count yourself lucky to find the path in the dark. We are not asking for presents, {name}. Just a path and a light.')],
      why: [L('Im Viertel fehlen feste Wege und Laternen.', 'The district has no proper paths or lamps.'), L('Der Abstand zwischen armen und reichen Vierteln wächst.', 'The gap between poorer and richer districts is widening.')],
      def: 'still', still: L('Keine Antwort aus dem Rathaus. Am Trailerpark ist es trotzdem heller geworden.', 'No answer from the town hall. It has grown brighter at the trailer park all the same.'),
      opts: [K('sofort', L('Sofort herrichten ({g} G)', 'Fix it up at once ({g} G)'), L('Der Trailerpark hat einen festen Weg und drei Laternen. Abends sitzt man jetzt draußen.', 'The trailer park has a proper path and three lamps. People sit outside in the evenings now.'), { g: 'm', an: 2, ruf: { safe: 2, cozy: 1 }, laune: { viertel: 2.5 }, konto: 'null', geschenk: 'wegUndLicht' }),
        W('licht', L('Versprechen: Weg und 3 Laternen', 'Promise: a path and 3 lamps'), L('Versprochen: ein Weg und drei Laternen für den Trailerpark, in 6 Tagen.', 'Promised: a path and three lamps for the trailer park, within 6 days.'), { laune: { viertel: 1 }, konto: 'halb', wort: { typ: 'laternen', n: 3, tage: 6 } }),
        N('spaeter', L('Später', 'Later'), L('Am Trailerpark bleibt es dunkel.', 'It stays dark at the trailer park.'), { ruf: { cozy: -1 }, laune: { viertel: -1.5 }, konto: 10 }),
        ST(L('Die Nachbarn haben Lichterketten gespannt. Es sieht sogar hübsch aus.', 'The neighbors have strung up string lights. It actually looks rather pretty.'), { laune: { viertel: 0.5 }, konto: -10 })] })),

    fall({ nr: 215, id: 'stiftung', art: 'antrag', thema: 'wandel', g: 'B', col: 'gelb', ic: 'geschenk', cool: 48, w: 0.5, ab: { pop: 80, kap: 2 }, gut: 1,
      name: L('Etwas zurückgeben', 'Giving something back'), sig: H => s(H, 'wohlstand.reiche') >= 1 }, () => ({
      title: L('{f} möchte Fogwick etwas stiften', '{f} would like to give Fogwick a gift'),
      lines: [L('Das Tal war gut zu mir, {name}. Ich möchte etwas zurückgeben, solange ich mich noch daran freuen kann. Such du aus – aber bitte nichts mit meinem Gesicht darauf.', 'The valley has been good to me, {name}. I would like to give something back while I can still enjoy it. You choose – but nothing with my face on it, please.')],
      why: [L('{f} gehört zu den Wohlhabenden im Tal.', '{f} is one of the well-off people in the valley.')],
      def: 'baenke', still: L('Keine Antwort – {f} hat sich selbst entschieden. Bänke kann man nie genug haben.', 'No answer – {f} decided alone. You can never have too many benches.'),
      opts: [J('brunnen', L('Einen Brunnen für den Platz', 'A fountain for the square'), L('Auf dem Platz plätschert ein neuer Brunnen. Ohne Gesicht.', 'A new fountain is splashing on the square. No face on it.'), { a: 2, an: 2, ruf: { chic: 3 }, geschenk: 'brunnen' }),
        J('stipendium', L('Ein Stipendium für die Schule', 'A scholarship for the school'), L('Jedes Jahr darf ein Kind aus Fogwick auf die höhere Schule nach Riverbend.', 'Each year one child from Fogwick may go on to the high school in Riverbend.'), { a: 2, an: 2, ruf: { live: 2 }, laune: { familien: 1.5 }, regel: { stipendium: 1 } }),
        J('baenke', L('Bänke mit Namen entlang der Wege', 'Named benches along the paths'), L('Zehn Bänke, jede mit einem Schildchen. Man sitzt jetzt öfter.', 'Ten benches, each with a little plaque. People sit down more often now.'), { a: 2, an: 1, ruf: { cozy: 3 }, laune: { alte: 1.5 }, geschenk: 'baenke' })] })),

    fall({ nr: 216, id: 'viertelFest', art: 'antrag', thema: 'wandel', g: 'S', szene: 'tafel', col: 'gelb', ic: 'lampion', cool: 24, w: 0.7, ab: { pop: 40, kap: 1 }, sprecher: 'viertel', gut: 1, ruf: { live: 0.4 },
      name: L('Tische auf der Straße', 'Tables in the street'), sig: H => s(H, 'viertel.zusammenhalt') >= 1 && H.season !== 3 }, () => ({
      title: L('{ort} möchte ein Straßenfest feiern', '{ort} would like to hold a street party'),
      lines: [L('Wir stellen Tische auf die Straße, jeder bringt etwas mit. Dafür müsste die Straße einen Abend lang gesperrt sein. Kommst du auch, {name}?', 'We will put tables out in the street and everyone brings a dish. The road would have to be closed for one evening. Will you come too, {name}?')],
      why: [L('In {ort} kennen sich viele Nachbarn gut.', 'Many neighbors in {ort} know each other well.')],
      def: 'ja', still: L('Keine Antwort – Ida hat die Sperrung für einen Abend eingetragen.', 'No answer – Ida entered the closure for one evening.'),
      opts: [J('ja', L('Straße sperren – viel Spaß!', 'Close the road – have fun!'), L('Einen Abend lang gehört die Straße den Tischen.', 'For one evening the street belongs to the tables.'), { herz: 1, ruf: { live: 2 }, laune: { viertel: 2 }, regel: { strassenfest: 1 } }),
        K('lampions', L('Sperren und Lampions spendieren ({g} G)', 'Close it and pay for lanterns ({g} G)'), L('Lampions von Haus zu Haus. Noch um elf will niemand heim.', 'Paper lanterns from house to house. At eleven nobody wants to go home yet.'), { g: 'k', an: 1, herz: 2, ruf: { live: 2, cozy: 2 }, laune: { viertel: 3 }, regel: { strassenfest: 2 } }),
        N('park', L('Lieber im Park feiern', 'Better hold it in the park'), L('Gefeiert wird im Park. Die Tische bleiben in der Garage.', 'The party goes to the park. The tables stay in the garage.'), { laune: { viertel: 0.5 }, regel: { strassenfest: 0 } })] })),

    fall({ nr: 217, id: 'geburtsbaum', art: 'antrag', thema: 'gruen', g: 'B', col: 'gruen', ic: 'setzling', cool: 24, w: 0.6, ab: { pop: 30, kap: 1 }, gut: 1, ev: ['geburt'], ruf: { cozy: 0.4 },
      name: L('Ein Baum, der mitwächst', 'A tree to grow up with'), sig: H => s(H, 'geburt.neu') >= 1 }, () => ({
      title: L('{f} und {o} möchten einen Baum für ihr Kind pflanzen', '{f} and {o} would like to plant a tree for their child'),
      lines: [L('Unsere Kleine ist drei Tage alt und schreit wie ein Sägewerk. Wir würden ihr gern einen Baum pflanzen, der mit ihr wächst. Wo darf er stehen, {name}?', 'Our little one is three days old and screams like a sawmill. We would love to plant her a tree that grows up with her. Where may it stand, {name}?')],
      why: [L('In Fogwick ist ein Kind zur Welt gekommen.', 'A child has been born in Fogwick.')],
      def: 'haus', still: L('Keine Antwort – der Setzling steht jetzt vor dem Haus der Familie.', 'No answer – the sapling now stands outside the family’s home.'),
      opts: [J('park', L('Im Park', 'In the park'), L('Im Park steht ein Setzling mit einem Namensschild.', 'A sapling with a name tag now stands in the park.'), { a: 1.5, o: 1.5, ruf: { cozy: 1 }, geschenk: 'geburtsbaumPark' }),
        R('wiese', L('Eine Geburtsbaum-Wiese für alle Kinder', 'A birth-tree meadow for every child'), L('Ab jetzt bekommt jedes Kind aus Fogwick seinen Baum auf der Wiese.', 'From now on every Fogwick child gets a tree in the meadow.'), { a: 2, o: 2, an: 1, ruf: { cozy: 3 }, laune: { familien: 1.5 }, regel: { geburtswiese: 1 } }, { immer: 1 }),
        J('haus', L('Vor dem eigenen Haus', 'Outside their own home'), L('Vor dem Haus steht ein Setzling. Er wird jeden Morgen begrüßt.', 'A sapling stands outside the house. It is greeted every morning.'), { a: 1.5, o: 1.5, geschenk: 'geburtsbaumHaus' })] })),

    // ===== B · Bürgerversammlungen (6): zwei Lager, Stimmungsbild {zahl}/{zahl2} =====
    fall({ nr: 218, id: 'parkStellplatz', art: 'versammlung', thema: 'laden', gegenThema: 'gruen', g: 'S', szene: 'saal', col: 'orange', ic: 'saal', cool: 48, w: 1, ab: { pop: 50, kap: 2 }, lager: ['familien', 'haendler'],
      name: L('Stellplätze am Park?', 'Parking by the park?'), sig: H => s(H, 'park.amMarkt') >= 1 && s(H, 'laeden.amMarkt') >= 3 && s(H, 'autos') >= 8 }, () => ({
      frist: 4, title: L('Bürgerversammlung: Stellplätze am Park?', 'Town meeting: parking by the park?'),
      lines: [L('Die Händler am Hauptplatz sagen: Wer nicht parken kann, kauft in Riverbend. Die Familien sagen: Der Park ist kein Parkplatz. Stimmungsbild im Saal: {zahl} für den Park, {zahl2} für Stellplätze.', 'The market traders say: people who cannot park will shop in Riverbend. The families say: a park is not a parking lot. Show of hands in the hall: {zahl} for the park, {zahl2} for parking.'),
        L('Du entscheidest, {name}. Wir halten uns daran.', 'You decide, {name}. We will stand by it.')],
      why: [L('Immer mehr Autos, aber keine Stellplätze am Hauptplatz.', 'More and more cars, yet nowhere to park at the market.'), L('Der Park ist die einzige freie Fläche dort.', 'The park is the only open ground there.')],
      def: 'still', still: L('Keine Antwort aus dem Rathaus. Ida hat einen Fahrradständer an den Park stellen lassen.', 'No answer from the town hall. Ida had a bicycle rack put up by the park.'),
      opts: [K('strasse', L('Park bleibt – Stellplätze an der Straße ({g} G)', 'Keep the park – parking along the road ({g} G)'), L('Schräge Stellplätze an der Marktstraße, und der Park bleibt ganz.', 'Angled parking along Market Street, and the park stays whole.'), { g: 'm', an: 3, ruf: { chic: 1 }, laune: { haendler: 1.5, familien: 1.5 }, konto: 'null', gegen: { gruen: -10 }, regel: { stellplatz: 'strasse' } }),
        R('rand', L('Zwei Randfelder des Parks werden Stellplätze', 'Two edge tiles of the park become parking'), L('Der Park ist zwei Felder schmaler. Die Händler zählen mehr Kundschaft.', 'The park is two tiles narrower. The traders are counting more customers.'), { ruf: { busy: 2, cozy: -2 }, laune: { haendler: 2, familien: -1.5 }, konto: 'null', gegen: { gruen: 15 }, regel: { stellplatz: 'park' } }),
        R('park', L('Der Park bleibt, wie er ist', 'The park stays as it is'), L('Der Park bleibt ganz. Geparkt wird weiter kreuz und quer.', 'The park stays whole. Parking stays higgledy-piggledy.'), { ruf: { cozy: 2 }, laune: { familien: 2, haendler: -1.5 }, konto: 10, regel: { stellplatz: 'nein' } }),
        ST(L('Niemand ist ganz zufrieden, niemand ist böse.', 'Nobody is quite content, nobody is cross.'), { laune: { haendler: 0.3, familien: 0.3 }, konto: -10 })] })),

    fall({ nr: 219, id: 'lkwRoute', art: 'versammlung', thema: 'wege', gegenThema: 'arbeit', g: 'S', szene: 'saal', col: 'orange', ic: 'laster', cool: 48, w: 1, ab: { pop: 80, kap: 2 }, lager: ['anwohner', 'belegschaft'],
      name: L('Die Holz-Laster', 'The timber trucks'), sig: H => s(H, 'lkw.fahrtenDurchWohnen') >= 6 }, () => ({
      frist: 4, title: L('Bürgerversammlung: Die Holz-Laster in {ort}', 'Town meeting: the timber trucks in {ort}'),
      lines: [L('Seit das Sägewerk gewachsen ist, fahren die Laster durch {ort}. In den Schränken klirren die Tassen. Die Fahrer sagen: Es ist der kürzeste Weg, und Holz ist unser Brot. Stimmungsbild: {zahl} für Ruhe, {zahl2} für den kurzen Weg.', 'Ever since the sawmill grew, the trucks have rolled through {ort}. Cups rattle in the cupboards. The drivers say: it is the shortest way, and timber is our bread. Show of hands: {zahl} for quiet, {zahl2} for the short way.')],
      why: [L('Die Holz-Laster nehmen den Weg durch ein Wohnviertel.', 'The timber trucks take a route through a housing district.'), L('Mit jeder Ausbaustufe fahren mehr Laster.', 'Every sawmill upgrade means more trucks.')],
      def: 'zeiten', still: L('Keine Antwort – Ida hat die Fahrzeiten eingetragen, die im Saal die meisten Hände bekamen.', 'No answer – Ida entered the driving hours that got the most hands in the hall.'),
      opts: [R('umweg', L('Laster fahren um das Viertel herum', 'Trucks go round the district'), L('Die Laster nehmen den Bogen um {ort}. Das Holz kommt später, die Tassen stehen still.', 'The trucks take the long way round {ort}. The timber arrives later, the cups stand still.'), { an: 1, ruf: { cozy: 2, busy: -1 }, laune: { anwohner: 2.5, belegschaft: -1 }, konto: 'null', gegen: { arbeit: 10 }, regel: { lkw: 'umweg' } }),
        R('zeiten', L('Laster nur zwischen 8 und 17 Uhr', 'Trucks between 8 am and 5 pm only'), L('Die Laster fahren nur noch tagsüber. Abends hört man wieder die Grillen.', 'The trucks now run in the daytime only. In the evenings you can hear the crickets again.'), { laune: { anwohner: 1.5, belegschaft: -0.5 }, konto: 'halb', regel: { lkw: 'zeiten' } }),
        N('kurz', L('Der kürzeste Weg bleibt', 'The shortest way stays'), L('Die Laster fahren weiter durch {ort}.', 'The trucks keep rolling through {ort}.'), { ruf: { busy: 1, cozy: -2 }, laune: { anwohner: -2 }, konto: 10, regel: { lkw: 'kurz' } })] })),

    fall({ nr: 220, id: 'gewerbeZone', art: 'versammlung', thema: 'ruhe', gegenThema: 'arbeit', g: 'S', szene: 'saal', col: 'orange', ic: 'plan', cool: 48, w: 0.9, ab: { pop: 80, kap: 2 }, lager: ['anwohner', 'belegschaft'],
      name: L('Hinter den Gärten', 'Behind the gardens'), sig: H => s(H, 'zone.gewerbeNeuAnWohnen') >= 1 }, () => ({
      frist: 4, title: L('Bürgerversammlung: Gewerbe neben {ort}', 'Town meeting: industry next to {ort}'),
      lines: [L('Die neue Gewerbe-Zone liegt gleich hinter unseren Gärten. Arbeit ist gut, sagen alle im Saal. Nur der Abstand macht uns Sorgen, {name}.', 'The new industrial zone lies right behind our gardens. Work is a good thing, everyone in the hall agrees. It is only the distance that worries us, {name}.')],
      why: [L('Eine neue Gewerbe-Zone grenzt direkt an Wohnhäuser.', 'A new industrial zone borders directly on homes.'), L('Lärm und Rauch reichen über den Zaun.', 'Noise and smoke carry over the fence.')],
      def: 'still', still: L('Keine Antwort aus dem Rathaus. Die Anwohner haben selbst für Sichtschutz gesorgt.', 'No answer from the town hall. The residents put up a screen of their own.'),
      opts: [W('gruen', L('Versprechen: Grünstreifen dazwischen', 'Promise: a green buffer in between'), L('Versprochen: zwei Felder Grün zwischen Zone und Gärten, in 6 Tagen.', 'Promised: two tiles of green between the zone and the gardens, within 6 days.'), { an: 1, laune: { anwohner: 1.5 }, konto: 'halb', wort: { typ: 'gruenstreifen', n: 2, tage: 6 } }),
        R('abstand', L('Zone um eine Reihe zurücknehmen', 'Pull the zone back by one row'), L('Die Gewerbe-Zone ist eine Reihe schmaler. Die Gärten atmen auf.', 'The industrial zone is one row narrower. The gardens breathe out.'), { ruf: { busy: -1, cozy: 1 }, laune: { anwohner: 2 }, konto: 'null', regel: { zoneAbstand: 1 } }),
        N('bleibt', L('Die Zone bleibt, wie sie ist', 'The zone stays as it is'), L('Die Zone bleibt. Hinter den Gärten wird bald gebaut.', 'The zone stays. Building behind the gardens will start soon.'), { ruf: { busy: 1 }, laune: { anwohner: -1.5 }, konto: 10 }),
        ST(L('Am Zaun stehen jetzt Bohnenstangen. Sichtschutz bis Oktober.', 'Bean poles now line the fence. A screen until October.'), { laune: { anwohner: 0.3 }, konto: -10 })] })),

    fall({ nr: 221, id: 'festZeit', art: 'versammlung', thema: 'ruhe', g: 'S', szene: 'saal', col: 'gelb', ic: 'lampion', cool: 96, w: 0.8, ab: { pop: 50, kap: 1 }, lager: ['jugend', 'alte'], ev: ['festEnde'],
      name: L('Wann ist Schluss?', 'When is closing time?'), sig: H => s(H, 'fest.gestern') >= 1 && s(H, 'fest.zahl') >= 2 }, () => ({
      frist: 4, title: L('Bürgerversammlung: Wie lange darf ein Fest dauern?', 'Town meeting: how late may a festival run?'),
      lines: [L('Das Fest war schön. Bis elf. Danach war es für die einen noch schöner und für die anderen gar nicht mehr. Stimmungsbild: {zahl} für Mitternacht, {zahl2} für zehn Uhr. Dein Wort gilt, {name}.', 'The festival was lovely. Until eleven. After that it was lovelier still for some and not at all for others. Show of hands: {zahl} for midnight, {zahl2} for ten o’clock. Your word settles it, {name}.')],
      why: [L('Nach dem letzten Fest gab es Beschwerden über Lärm.', 'There were noise complaints after the last festival.'), L('Feste machen Fogwick lebendig.', 'Festivals make Fogwick lively.')],
      def: 'mitternacht', still: L('Keine Antwort – im Saal hat man sich auf Mitternacht geeinigt.', 'No answer – the hall settled on midnight.'),
      opts: [R('zehn', L('Um 22 Uhr ist Schluss', 'Everything ends at 10 pm'), L('Feste enden jetzt um zehn. Die Kapelle spielt den letzten Walzer um Viertel vor.', 'Festivals now end at ten. The band plays the last waltz at a quarter to.'), { ruf: { cozy: 2, live: -2 }, laune: { alte: 1.5, familien: 1, jugend: -1.5 }, konto: 'null', regel: { festEnde: 22 } }),
        R('mitternacht', L('Musik bis Mitternacht, danach leise', 'Music till midnight, then quiet'), L('Bis Mitternacht spielt die Musik, dann wird zusammengekehrt.', 'The music plays till midnight, then the sweeping-up begins.'), { ruf: { live: 1 }, laune: { jugend: 1, alte: -0.5 }, konto: 'halb', regel: { festEnde: 24 } }),
        R('offen', L('Ein Fest dauert, so lange es dauert', 'A festival lasts as long as it lasts'), L('Feste haben kein Ende mehr, nur noch ein Ausklingen.', 'Festivals no longer end, they merely fade out.'), { ruf: { live: 3, cozy: -2 }, laune: { jugend: 2, wirte: 1.5, alte: -2 }, konto: 10, regel: { festEnde: 0 } })] })),

    fall({ nr: 222, id: 'altesHaus', art: 'versammlung', thema: 'wandel', g: 'S', szene: 'saal', col: 'blau', ic: 'haus', cool: 48, w: 0.8, ab: { pop: 80, kap: 2 }, lager: ['alte', 'haendler'], zweiter: 'alma',
      name: L('Das alte Haus', 'The old house'), sig: H => s(H, 'bauantrag.ersetztAltbau') >= 1 }, () => ({
      frist: 4, title: L('Bürgerversammlung: Soll das alte Haus weichen?', 'Town meeting: should the old house make way?'),
      lines: [L('{f} möchte an der Stelle des alten Hauses neu bauen. Alma Starholt sagt: „Ich schaue ja nie hin, aber dieses Haus stand schon da, als hier noch die Sonne schien.“', '{f} would like to build anew where the old house stands. Alma Starholt says: “I never look, mind you, but that house was standing there when the sun still shone here.”'),
        L('Stimmungsbild: {zahl} für das alte Haus, {zahl2} für den Neubau. Was meinst du, {name}?', 'Show of hands: {zahl} for the old house, {zahl2} for the new one. What do you think, {name}?')],
      why: [L('Ein Bauantrag will ein altes Gebäude ersetzen.', 'A building request wants to replace an old building.'), L('Alte Häuser zählen für den Ruf „Gemütlich“.', 'Old houses count towards the “Cozy” reputation.')],
      def: 'fassade', still: L('Keine Antwort – Ida hat genehmigt, mit dem Vermerk „Fassade bleibt“.', 'No answer – Ida approved it, marked “façade to remain”.'),
      opts: [R('fassade', L('Neu bauen – die alte Fassade bleibt', 'Build anew – keep the old façade'), L('Hinten neu, vorne alt. Alma nickt, ohne hinzusehen.', 'New at the back, old at the front. Alma nods without looking.'), { a: 1, an: 2, ruf: { chic: 2 }, laune: { alte: 1.5 }, konto: 'null', regel: { altbau: 'fassade' } }),
        R('neu', L('Den Neubau genehmigen', 'Approve the new building'), L('Das alte Haus weicht. An der Ecke steht bald ein Gerüst.', 'The old house makes way. Scaffolding will soon stand on the corner.'), { a: 2.5, ruf: { busy: 1, cozy: -1 }, laune: { alte: -2 }, konto: 10, regel: { altbau: 'neu' } }),
        R('bleibt', L('Das Haus bleibt stehen', 'The house stays'), L('An der Tür hängt jetzt ein „Est.“-Schild. Das Haus bleibt.', 'An “Est.” plaque now hangs by the door. The house stays.'), { a: -1.5, ruf: { cozy: 2, myst: 1 }, laune: { alte: 2 }, konto: 'null', regel: { altbau: 'schutz' } })] })),

    fall({ nr: 223, id: 'zuzug', art: 'versammlung', thema: 'wandel', g: 'S', szene: 'saal', col: 'blau', ic: 'koffer', cool: 96, w: 0.7, ab: { pop: 100, kap: 2 }, lager: ['alte', 'haendler'],
      name: L('Zu schnell gewachsen?', 'Growing too fast?'), sig: H => s(H, 'zuzug.prozent12Tage') >= 30 }, () => ({
      frist: 4, title: L('Bürgerversammlung: Wächst Fogwick zu schnell?', 'Town meeting: is Fogwick growing too fast?'),
      lines: [L('In einer Jahreszeit sind {zahl} Leute zugezogen. Die einen kennen ihre Nachbarn nicht mehr, die anderen haben endlich Kundschaft. Beides stimmt, {name}.', 'In a single season {zahl} people have moved in. Some no longer know their neighbors, others finally have customers. Both are true, {name}.')],
      why: [L('Fogwick ist in 12 Tagen um ein Drittel gewachsen.', 'Fogwick has grown by a third in 12 days.'), L('Neue und alte Nachbarn kennen sich noch kaum.', 'New and old neighbors hardly know each other yet.')],
      def: 'still', still: L('Keine Antwort aus dem Rathaus. Rosie hat auf ihre Art geantwortet.', 'No answer from the town hall. Rosie answered in her own way.'),
      opts: [K('fest', L('Willkommens-Fest für alle Neuen ({g} G)', 'A welcome party for all newcomers ({g} G)'), L('Ein Abend, lange Tische, Namensschilder. Danach grüßt man sich wieder.', 'One evening, long tables, name badges. After that people say hello again.'), { g: 'm', an: 3, herz: 2, ruf: { live: 3, cozy: 1 }, laune: { alle: 1 }, konto: 'null', regel: { willkommen: 1 } }),
        R('langsam', L('Eine Jahreszeit lang gemächlicher wachsen', 'Grow more gently for one season'), L('Eine Jahreszeit lang kommen nur halb so viele Neue. Zeit zum Kennenlernen.', 'For one season only half as many newcomers arrive. Time to get acquainted.'), { ruf: { cozy: 1 }, laune: { alte: 1.5, haendler: -1 }, konto: 'null', regel: { zuzugHalb: 12 } }),
        N('weiter', L('Wachstum ist gut', 'Growth is good'), L('Fogwick wächst weiter. Man wird sich schon aneinander gewöhnen.', 'Fogwick keeps growing. People will get used to one another.'), { ruf: { cozy: -2 }, laune: { haendler: 1, alte: -1.5 }, konto: 10 }),
        ST(L('Rosie strickt jetzt für jeden Neuen einen Topflappen. Sie kommt kaum hinterher.', 'Rosie now knits a pot holder for every newcomer. She can barely keep up.'), { laune: { alte: 0.3 }, konto: -10 })] })),

    // ===== K3-P5 · Versammlung „auf dem Platz“ (Kapitel 3, Aufgabe 8): öffnet nur die Geschichte (js/k3-bau.js → ENTSCH.zwinge), nie der Zufall (sig = nie, nicht in WELLE1).
    // Texte aus K3TXT.Q.versammlung.katalog. Stimmungsbild: {zahl} dafür · {zahl2} dagegen · {ort} wegen der Krapfen ({n} ist im Brief schon der Name) =====
    ...((KT => KT ? [fall({ nr: 228, id: 'werkPlatz', art: 'versammlung', thema: null, gut: 1, g: 'S', szene: 'platz', col: 'blau', ic: 'saal', cool: 24, w: 0, ab: { pop: 0, kap: 3 }, lager: ['belegschaft', 'alte'], k3: 1,
      name: KT.titel, sig: () => false }, () => ({
      frist: 6, title: KT.titel, lines: [{ de: KT.bild.de.replace('{n}', '{ort}'), en: KT.bild.en.replace('{n}', '{ort}') }],
      def: 'ok', still: KT.text, opts: [J('ok', KT.ok, KT.text, { herz: 1 })] }))] : [])(typeof window !== 'undefined' && window.K3TXT && window.K3TXT.Q && window.K3TXT.Q.versammlung && window.K3TXT.Q.versammlung.katalog)),

    // ===== C · Friedliche Proteste (4): sichtbar am Ort, blockieren nie eine Aktion des Spielers =====
    fall({ nr: 224, id: 'hangwald', art: 'protest', thema: 'wald', g: 'S', szene: 'decken', col: 'gruen', ic: 'schild', cool: 48, w: 1, ab: { pop: 80, kap: 2 }, ruf: { cozy: 0.3 },
      name: L('Decken am Waldrand', 'Blankets at the forest edge'), sig: H => s(H, 'wald.felderVerlorenJahr') >= 12 || s(H, 'konto.wald') >= 75 }, () => ({
      frist: 4, title: L('Am Waldrand sitzen Leute auf Decken: „Save the Woods“', 'People are sitting on blankets at the forest edge: “Save the Woods”'),
      lines: [L('Wir sitzen hier ganz friedlich, {name}. Mit Thermoskanne. In einem Jahr ist so viel Wald gewichen, dass die Eulen umziehen. Wir bleiben sitzen, bis wir wissen, wo Schluss ist.', 'We are sitting here quite peacefully, {name}. With a flask of tea. So much woodland has gone in one year that the owls are moving out. We will stay put until we know where it stops.')],
      why: [L('In einem Jahr sind {zahl} Waldfelder für Bauten gewichen.', 'In one year {zahl} woodland tiles have made way for buildings.'), L('Es gibt kein geschütztes Waldstück.', 'There is no protected woodland.')],
      def: 'still', still: L('Keine Antwort aus dem Rathaus. Der Förster hat den Leuten auf den Decken etwas versprochen.', 'No answer from the town hall. The forester made the people on the blankets a promise.'),
      opts: [R('naturpark', L('Ein Stück Wald wird Naturpark', 'Part of the woods becomes a nature park'), L('Am Waldrand steht ein neues Schild: „Fogwick Nature Park“. Die Decken werden ausgeschüttelt.', 'A new sign stands at the forest edge: “Fogwick Nature Park”. The blankets are shaken out.'), { an: 3, ruf: { cozy: 4, busy: -1 }, laune: { naturfreunde: 2.5 }, konto: 'null', regel: { naturpark: 1 } }),
        W('pflanzen', L('Versprechen: 30 Bäume nachpflanzen', 'Promise: plant 30 new trees'), L('Versprochen: 30 neue Bäume in 8 Tagen. Die Decken bleiben bis zum ersten Setzling.', 'Promised: 30 new trees within 8 days. The blankets stay until the first sapling.'), { an: 1, laune: { naturfreunde: 1.5 }, konto: 'halb', wort: { typ: 'baeume', n: 30, tage: 8 } }),
        N('platz', L('Fogwick braucht den Platz', 'Fogwick needs the room'), L('Die Leute sitzen noch zwei Tage. Dann rollen sie die Decken still zusammen.', 'The people sit for two more days. Then they quietly roll up their blankets.'), { an: -1, ruf: { cozy: -3 }, laune: { naturfreunde: -2 }, konto: 'ruhen' }),
        ST(L('Der Förster hat rote Bänder um die dicksten Bäume gebunden: Die bleiben.', 'The forester tied red ribbons round the thickest trees: those stay.'), { laune: { naturfreunde: 0.5 }, konto: -15 })] })),

    fall({ nr: 225, id: 'waldDemo', art: 'protest', thema: 'wald', g: 'S', szene: 'schilder', col: 'gruen', ic: 'schild', cool: 48, w: 1, ab: { pop: 80, kap: 2 }, nurNach: ['waldListe'],
      name: L('Schilder vor dem Rathaus', 'Placards outside the town hall'), sig: H => s(H, 'konto.wald') >= 75 && (s(H, 'abgelehnt.waldListe') >= 1 || s(H, 'wort.gebrochen.wald') >= 1) }, () => ({
      frist: 4, title: L('Vor dem Rathaus stehen Leute mit Schildern', 'People with placards are standing outside the town hall'),
      lines: [L('Auf den Schildern steht: „Trees Don’t Grow Back by Friday“. Wir haben unterschrieben. Wir haben gewartet. Jetzt stehen wir hier – höflich, aber sichtbar. Die Sägen sind nicht leiser geworden, {name}.', 'The placards read: “Trees Don’t Grow Back by Friday”. We signed. We waited. Now we are standing here – polite, but visible. The saws have not grown any quieter, {name}.')],
      why: [L('Die Liste „Save the Woods“ blieb ohne Erfolg.', 'The “Save the Woods” petition got nowhere.'), L('Der Forst fällt weiter mehr, als nachwächst.', 'Forestry still fells more than grows back.')],
      def: 'normal', still: L('Keine Antwort – Ida hat den Vorschlag gestempelt, den beide Seiten im Flur ausgehandelt haben.', 'No answer – Ida stamped the proposal both sides worked out in the corridor.'),
      opts: [R('schonend', L('Forst auf „schonend“ und ein Schutzgebiet', 'Forestry to “gentle” plus a protected area'), L('Die Sägen laufen halbtags, und ein Stück Hang gehört jetzt den Eulen.', 'The saws run half days, and a stretch of the slope now belongs to the owls.'), { an: 2, ruf: { cozy: 4, busy: -3 }, laune: { naturfreunde: 3, belegschaft: -1.5 }, konto: 'null', gegen: { arbeit: 25 }, regel: { forst: 'schonend', naturpark: 1 } }),
        R('normal', L('Forst auf „normal“, für jeden Baum ein neuer', 'Forestry to “normal”, a new tree for every one felled'), L('Für jeden gefällten Baum setzt der Forst einen neuen. Die Schilder wandern in den Schuppen.', 'For every tree felled, the foresters plant a new one. The placards go back in the shed.'), { an: 2, ruf: { cozy: 2 }, laune: { naturfreunde: 1.5, belegschaft: -0.5 }, konto: 'halb', regel: { forst: 'normal', nachpflanzPflicht: 1 } }),
        N('dabei', L('Das Rathaus bleibt dabei', 'The town hall stands firm'), L('Nach drei Tagen gehen die Leute heim. Die Schilder lehnen noch lange am Zaun.', 'After three days the people go home. The placards lean against the fence for a long time.'), { an: -2, ruf: { cozy: -4 }, laune: { naturfreunde: -2.5 }, konto: 'ruhen' })] })),

    fall({ nr: 226, id: 'leiseNacht', art: 'protest', thema: 'ruhe', g: 'S', szene: 'schlafanzug', col: 'orange', ic: 'kissen', cool: 48, w: 1, ab: { pop: 60, kap: 2 }, nurNach: ['laermListe'],
      name: L('Der Schlafanzug-Spaziergang', 'The pyjama walk'), sig: H => s(H, 'konto.ruhe') >= 75 && (s(H, 'abgelehnt.laermListe') >= 1 || s(H, 'wort.gebrochen.ruhe') >= 1) }, () => ({
      frist: 4, title: L('Nachts vor {ort}: ein Spaziergang in Schlafanzügen', 'At night outside {ort}: a walk in pyjamas'),
      lines: [L('Wir können ohnehin nicht schlafen, also gehen wir spazieren. Mit Kissen. Vielleicht versteht man uns so besser als mit einer Liste, {name}.', 'We cannot sleep anyway, so we are going for a walk. With pillows. Perhaps this makes our point better than a petition did, {name}.')],
      why: [L('Die Liste „Zu laut!“ blieb ohne Erfolg.', 'The “Too Loud!” petition got nowhere.'), L('{ort} ist nachts weiter laut.', '{ort} is still loud at night.')],
      def: 'still', still: L('Keine Antwort aus dem Rathaus. Der Wirt hat die Sache selbst in die Hand genommen.', 'No answer from the town hall. The owner took matters into his own hands.'),
      opts: [K('schall', L('Schallschutz bezuschussen ({g} G)', 'Help pay for soundproofing ({g} G)'), L('{ort} bekommt dicke Türen und doppelte Fenster. Drinnen laut, draußen Grillen.', '{ort} gets thick doors and double windows. Loud inside, crickets outside.'), { g: 'm', an: 3, laune: { anwohner: 2.5, wirte: 1, jugend: 0.5 }, konto: 'null', regel: { schallschutz: 1 } }),
        R('ruhe22', L('Nachtruhe ab 22 Uhr', 'Quiet hours from 10 pm'), L('{ort} dreht ab zehn Uhr leiser. Die Kissen dürfen zurück ins Bett.', '{ort} turns it down from ten o’clock. The pillows may go back to bed.'), { an: 1, ruf: { cozy: 1, live: -2 }, laune: { anwohner: 2, wirte: -1.5, jugend: -1 }, konto: 'null', regel: { ruhe22: 1 } }),
        N('dabei', L('Es bleibt, wie es ist', 'Things stay as they are'), L('Drei Nächte lang wird spaziert. Dann kaufen die Nachbarn Ohrstöpsel.', 'They walk for three nights. Then the neighbors buy earplugs.'), { an: -1, ruf: { cozy: -3 }, laune: { anwohner: -2.5 }, konto: 'ruhen' }),
        ST(L('Der Wirt hat den Leuten im Schlafanzug Kakao hinausgebracht und die Boxen umgedreht.', 'The owner brought cocoa out to the people in pyjamas and turned the speakers round.'), { laune: { anwohner: 0.5 }, konto: -20 })] })),

    fall({ nr: 227, id: 'unsereArbeit', art: 'protest', thema: 'arbeit', gegenThema: 'wald', g: 'S', szene: 'fruehstueck', col: 'blau', ic: 'lohntuete', cool: 48, w: 1, ab: { pop: 80, kap: 2 },
      name: L('Frühstück vor dem Rathaus', 'Breakfast outside the town hall'), sig: H => s(H, 'konto.arbeit') >= 75 && s(H, 'forst.schonendTage') >= 12 }, () => ({
      frist: 4, title: L('Vor dem Rathaus frühstücken die Holzarbeiter', 'The woodcutters are having breakfast outside the town hall'),
      lines: [L('Auf ihrem Tischtuch steht: „Our Work Matters Too“. Wir haben nichts gegen Bäume, {name}. Wir leben von ihnen. Aber seit die Sägen halbtags laufen, sind auch unsere Lohntüten nur halb voll.', 'Their tablecloth reads: “Our Work Matters Too”. We have nothing against trees, {name}. We live off them. But ever since the saws went to half days, our paychecks have been half full too.')],
      why: [L('Der Forst steht seit Langem auf „schonend“.', 'Forestry has been set to “gentle” for a long time.'), L('Das Sägewerk hat zu wenig Holz für alle Schichten.', 'The sawmill has too little timber for every shift.')],
      def: 'still', still: L('Keine Antwort aus dem Rathaus. Von den Höfen kam ein Angebot.', 'No answer from the town hall. An offer came from the farms.'),
      opts: [K('schreiner', L('Schreinerei fördern: mehr aus weniger Holz ({g} G)', 'Fund a joinery: more from less timber ({g} G)'), L('Das Sägewerk bekommt eine Schreiner-Ecke. Weniger Bäume, mehr Möbel.', 'The sawmill gets a joiner’s corner. Fewer trees, more furniture.'), { g: 'm', an: 3, ruf: { busy: 2, chic: 1 }, laune: { belegschaft: 2, naturfreunde: 0.5 }, konto: 'null', regel: { schreinerei: 1 } }),
        R('normal', L('Forst zurück auf „normal“', 'Forestry back to “normal”'), L('Die Sägen laufen wieder ganztags. Das Tischtuch wird zusammengelegt.', 'The saws run full days again. The tablecloth is folded away.'), { ruf: { busy: 2, cozy: -1 }, laune: { belegschaft: 2.5, naturfreunde: -1.5 }, konto: 'null', gegen: { wald: 15 }, regel: { forst: 'normal' } }),
        N('schonend', L('Schonend bleibt schonend', 'Gentle stays gentle'), L('Der Forst bleibt schonend. Zwei Holzarbeiter fangen in der Ziegelei an.', 'Forestry stays gentle. Two woodcutters start at the brickworks.'), { ruf: { cozy: 1 }, laune: { belegschaft: -2 }, konto: 'ruhen' }),
        ST(L('Hugo hat den Holzarbeitern Zaunarbeit auf den Höfen angeboten. Es überbrückt.', 'Hugo offered the woodcutters fencing work on the farms. It tides them over.'), { laune: { belegschaft: 0.5 }, konto: -15 })] })),

    // ===== D · Sanftes Wetter (3): Brief von Rosie, die Stadt hilft sich sofort selbst, die Antwort macht es nur schneller oder schöner =====
    fall({ nr: 231, id: 'sturm', art: 'wetter', thema: null, g: 'S', szene: 'aufraeumen', col: 'blau', ic: 'ast', cool: 12, w: 1, ab: { pop: 30, kap: 1 }, sprecher: 'rosie', zeit: [2],
      name: L('Die Sturmnacht', 'The stormy night'), sig: H => s(H, 'wetter.sturmVorbei') >= 1 }, () => ({
      title: L('Nach dem Sturm: {zahl} Bäume liegen quer', 'After the storm: {zahl} trees are down'),
      lines: [L('Was für eine Nacht, {name}. Niemandem ist etwas passiert. Nur {zahl} Bäume haben nachgegeben, und drei Laternen sind beleidigt.', 'What a night, {name}. Nobody came to any harm. Only {zahl} trees gave way, and three street lamps are sulking.'),
        L('Die Nachbarn sind schon mit Handschuhen draußen. Sollen wir nachhelfen?', 'The neighbors are already out with their gloves on. Shall we lend a hand?')],
      why: [L('Ein Herbststurm ist über das Tal gezogen.', 'An autumn gale swept through the valley.'), L('Gebäude und alte Bäume bleiben immer heil.', 'Buildings and old trees always come through unharmed.')],
      def: 'nachbarn', still: L('Keine Antwort – die Nachbarn räumen in ihrem Tempo weiter.', 'No answer – the neighbors carry on clearing at their own pace.'),
      opts: [K('trupp', L('Räumtrupp bestellen ({g} G)', 'Send for a clearing crew ({g} G)'), L('Bis zum Abend sind alle Wege frei und alle Laternen wieder freundlich.', 'By evening every path is clear and every lamp is friendly again.'), { g: 'k', an: 1, regel: { wetterHilfe: 'trupp' } }),
        J('samstag', L('Aufräum-Samstag: Alle packen an', 'Clean-up Saturday: all hands'), L('Ganz Fogwick zieht Äste. Mittags gibt es Suppe aus dem großen Topf, und aus dem dicksten Stamm wird eine Bank: „Storm of ’85“.', 'All of Fogwick is hauling branches. At noon there is soup from the big pot, and the thickest trunk becomes a bench: “Storm of ’85”.'), { an: 2, herz: 2, ruf: { cozy: 1 }, laune: { alle: 1 }, regel: { wetterHilfe: 'alle' }, geschenk: 'sturmbank' }),
        J('nachbarn', L('Die Nachbarn schaffen das schon', 'The neighbors will manage'), L('Die Nachbarn räumen in ihrem Tempo. In vier Tagen ist alles weg, und das Holz wärmt im Winter.', 'The neighbors clear at their own pace. In four days it is all gone, and the wood will warm the winter.'), { regel: { wetterHilfe: 'selbst' } })] })),

    fall({ nr: 232, id: 'hochwasser', art: 'wetter', thema: null, g: 'S', szene: 'sandsack', col: 'blau', ic: 'welle', cool: 12, w: 1, ab: { pop: 40, kap: 1 }, sprecher: 'rosie', zeit: [0],
      name: L('Der Bach hat es eilig', 'The brook is in a hurry'), sig: H => s(H, 'wetter.bachSteigt') >= 1 }, () => ({
      title: L('Der Bach steigt: Sandsäcke an die Ufer?', 'The brook is rising: sandbags along the banks?'),
      lines: [L('Hugo sagt, der Bach hat es eilig, und bei Wasser irrt sich Hugo nie. Morgen früh steht er an der Oberkante.', 'Hugo says the brook is in a hurry, and Hugo is never wrong about water. By tomorrow morning it will be up to the brim.'),
        L('Passieren kann nicht viel – nasse Keller, nasse Füße. Aber trocken wäre mir lieber, {name}.', 'Nothing much can happen – wet cellars, wet feet. But I would rather stay dry, {name}.')],
      why: [L('Schneeschmelze und zwei Regentage füllen den Bach.', 'Meltwater and two days of rain are filling the brook.'), L('{zahl} Gebäude stehen direkt am Ufer.', '{zahl} buildings stand right on the bank.')],
      def: 'still', still: L('Keine Antwort – am Ufer hat man selbst angefangen.', 'No answer – the people on the bank made a start themselves.'),
      opts: [K('bauhof', L('Sandsäcke vom Bauhof ({g} G)', 'Sandbags from the works yard ({g} G)'), L('Die Sandsäcke liegen. Alle Keller bleiben trocken.', 'The sandbags are down. Every cellar stays dry.'), { g: 'k', an: 1, ruf: { safe: 1 }, regel: { wetterHilfe: 'trupp' } }),
        J('kette', L('Helfer-Kette: Wer Zeit hat, kommt zum Bach', 'Helping chain: whoever has time, come to the brook'), L('Eine Kette von der Brücke bis zur Mühle. Ein Keller wird trotzdem feucht – und danach von zwölf Leuten geschrubbt.', 'A chain from the bridge to the mill. One cellar gets damp all the same – and is then scrubbed by twelve people.'), { an: 2, herz: 2, laune: { alle: 1 }, regel: { wetterHilfe: 'alle' } }),
        J('stiefel', L('Abwarten und Gummistiefel anziehen', 'Wait and put on wellingtons'), L('Drei Keller stehen einen Tag unter Wasser. Die Enten sind begeistert.', 'Three cellars are under water for a day. The ducks are thrilled.'), { regel: { wetterHilfe: 'nichts' } }),
        ST(L('Hugo und zwei Nachbarn legen Säcke, so weit die Kraft reicht. Zwei Keller werden feucht.', 'Hugo and two neighbors lay sandbags as far as their strength goes. Two cellars get damp.'), { regel: { wetterHilfe: 'selbst' } })] })),

    fall({ nr: 233, id: 'schnee', art: 'wetter', thema: null, g: 'S', szene: 'schaufeln', col: 'blau', ic: 'flocke', cool: 12, w: 1, ab: { pop: 30, kap: 1 }, sprecher: 'rosie', zeit: [3],
      name: L('Fogwick unter der Decke', 'Fogwick under a blanket'), sig: H => s(H, 'wetter.schneeNacht') >= 1 }, () => ({
      title: L('Über Nacht: ein halber Meter Schnee', 'Overnight: half a metre of snow'),
      lines: [L('Guten Morgen, {name}. Fogwick ist weg – es liegt unter einer Decke. Der Bus steht, die Schule hat zu, und die Kinder finden das gar nicht schlimm.', 'Good morning, {name}. Fogwick has gone – it is lying under a blanket. The bus is stuck, the school is shut, and the children do not mind one bit.'),
        L('Wie halten wir es heute?', 'How shall we play it today?')],
      why: [L('Über Nacht ist viel Schnee gefallen.', 'A lot of snow fell overnight.'), L('Bis geräumt ist, dauern alle Wege länger.', 'Until it is cleared, every journey takes longer.')],
      def: 'schaufel', still: L('Keine Antwort – jeder hat vor seiner eigenen Tür angefangen.', 'No answer – everyone made a start outside their own door.'),
      opts: [K('raeumen', L('Räumdienst rufen ({g} G)', 'Call the snow plough ({g} G)'), L('Bis Mittag sind die Straßen frei. Der Bus fährt wieder.', 'By noon the roads are clear. The bus is running again.'), { g: 'k', an: 1, regel: { wetterHilfe: 'trupp' } }),
        J('schaufel', L('Schaufel-Morgen: jeder vor seiner Tür', 'Shovel morning: everyone at their own door'), L('Bis zum Abend ist alles frei, und jeder kennt die Schaufel seines Nachbarn.', 'By evening everything is clear, and everyone knows their neighbor’s shovel.'), { herz: 1, laune: { alle: 0.5 }, regel: { wetterHilfe: 'selbst' } }),
        J('schneetag', L('Schneetag ausrufen', 'Declare a snow day'), L('Heute ruht alles. Auf dem Platz steht ein Schneemann mit einem von Rosies Schals.', 'Today everything rests. On the square stands a snowman wearing one of Rosie’s scarves.'), { an: 1, herz: 2, ruf: { cozy: 2, busy: -1 }, laune: { alle: 1.5 }, regel: { wetterHilfe: 'schneetag' }, geschenk: 'schneemann' })] })),
  ];

  // ---------- Wetter: Ablauf und Grenzen (Spez. 9) ----------
  const WETTER = {
    sturm: { nr: 231, jahreszeit: 2, vorzeichen: L('Am Abend biegen sich die Pappeln. Alma holt die Wäsche herein.', 'By evening the poplars are bending. Alma takes the laundry in.'),
      wirkung: { baeume: [3, 8], anteilMax: 0.05, laternenAus: 3, wegeLangsam: 2 }, nie: ['Gebäude', 'alte Bäume', 'geschützte Bäume', 'Geburtsbäume', 'Wilmas Linde', 'Park-Mittelpunkt'],
      heilt: { trupp: 0.5, alle: 1, selbst: 4 }, nachklang: L('An den Lücken sprießen von selbst Setzlinge.', 'Saplings sprout by themselves where the gaps are.') },
    hochwasser: { nr: 232, jahreszeit: 0, vorzeichen: L('Die Pegel-Latte an der Brücke zeigt zwei Striche mehr als gestern.', 'The gauge at the bridge shows two marks more than yesterday.'),
      wirkung: { uferBreite: 1, kellerMax: 3, kellerZuTage: 1, felderErnteRunde: 1 }, nie: ['Gebäude-Schaden', 'Strömung in Straßen', 'Friedhof', 'Bahnsteig'],
      heilt: { trupp: 0, alle: 1, selbst: 1, nichts: 1 }, keller: { trupp: 0, alle: 1, selbst: 2, nichts: 3 }, nachklang: L('Die Uferwiese blüht in diesem Frühling doppelt so bunt.', 'The meadow by the brook blooms twice as bright this spring.') },
    schnee: { nr: 233, jahreszeit: 3, vorzeichen: L('Der Himmel ist am Nachmittag ganz weiß und ganz still.', 'By afternoon the sky is all white and all quiet.'),
      wirkung: { wegzeitFaktor: 1.5, busSteht: 1, schuleZu: 1, kundschaft: -0.2 }, nie: ['Dach-Schaden', 'Unfälle', 'Stromausfall'],
      heilt: { trupp: 0.25, selbst: 0.6, schneetag: 1 }, nachklang: L('Schneemänner stehen, bis es taut. Die Kinder zählen sie.', 'Snowmen stand until the thaw. The children count them.') },
  };

  // ---------- Grenzen (Spez. 7) ----------
  const BREMSE = {
    abstandTage: 3,          // zwischen zwei neuen Fällen
    abstandGross: 10,        // zwischen zwei Versammlungen/Protesten
    ruheThema: 12,           // Tage Ruhe im selben Thema nach einer Entscheidung (eine Jahreszeit)
    offenMax: 2,             // von den 3 Frist-Plätzen der Regie
    grossMax: 1,             // Versammlung oder Protest gleichzeitig
    wortMax: 2,              // offene Versprechen
    wetterJeJahreszeit: 1,
    kasseDeckel: 0.08,       // eine Kasse-Option kostet nie mehr als 8 % der Stadtkasse
    herzAbzugMax: 3,         // Summe aller laufenden Laune-Abzüge aus diesem System (Herz-Punkte)
    schwellen: { murren: 25, antrag: 50, gross: 75 }, abbauJeTag: 3,
  };

  const KATALOG = { FAELLE, THEMEN, GRUPPEN, WORT, WETTER, BREMSE, KOST, kosten, apply, byId: id => FAELLE.find(f => f.id === id) || null };
  if (typeof window !== 'undefined') window.ENTSCHEID_KATALOG = KATALOG;
  if (typeof module !== 'undefined' && module.exports) module.exports = KATALOG;
})();
