// i18n-platz.js – HPLATZ (H1/H2, 25.12.2026): Texte Hauptplatz + Festkalender DE/EN. Original Englisch, Eigennamen/Schilder englisch, {name} höchstens 1× je Brief.
// window.HPTXT (Brief „Der Platz kann wachsen“) · window.FKTXT (Kalender, Karten, Briefe) · I18N-Zeilen für Baumenü, Fläche, Kasse.
(() => {
'use strict';
const L = (de, en) => ({ de, en });
if (window.I18N) {
  Object.assign(I18N.de, { s_b_marktfl: 'Hauptplatz', s_fl_markt: 'Hauptplatz', s_l_bude: 'Weihnachtsmarkt & Buden',
    s_d_marktfl: 'Gepflasterter Platz in der Stadtmitte: Wochenmarkt an drei Tagen, an Festtagen Buden der eigenen Läden. Je größer, desto größer das Fest.' });
  Object.assign(I18N.en, { s_b_marktfl: 'Main Square', s_fl_markt: 'Main Square', s_l_bude: 'Christmas market & stalls',
    s_d_marktfl: 'A paved square in the heart of town: weekly market three days a week, festival stalls from your own shops on feast days. The bigger it is, the bigger the party.' });
}
// K1-Aufgabe „platz“: nur der Wegweiser im Ziel-Text ändert sich (Mindestgröße 6 bleibt)
{ const q = window.K1NEU && K1NEU.quests && K1NEU.quests.platz; if (q && q.goal) { q.goal.de = 'Lege einen Platz an (Bauen → Öffentlich → Hauptplatz, mindestens 6 Felder).'; q.goal.en = 'Lay out a square (Build → Public → Main Square, at least 6 tiles).'; } }
window.HPTXT = {
  brief: { t: L('Der Platz kann wachsen', 'The square can grow'), x: [
    L('{name}, ich habe heute früh mit Hugo den Platz ausgemessen. Eher abgeschritten. Er kann wachsen – viel größer, als wir dachten.', '{name}, Hugo and I measured the square this morning. Paced it out, mostly. It can grow – much bigger than we thought.'),
    L('Ab zwölf Feldern ist Platz für die große Tanne im Dezember, ab zwanzig ist es ein richtiger Hauptplatz. Je größer, desto mehr Buden passen an Festtagen hin.', 'From twelve tiles there’s room for the big fir in December, from twenty it’s a proper Main Square. The bigger it gets, the more stalls fit on feast days.'),
    L('Im Fest-Planer hängt jetzt ein Kalender. Du kannst vorausplanen – oder nicht. Die kleinen Feste finden so oder so statt.', 'There’s a calendar in the festival planner now. Plan ahead if you like – or don’t. The little festivals happen either way.'),
    L('Der Gemeinderat legt etwas dazu: Die nächsten vier Felder Platz zahlen wir.', 'The council chipped in: the next four tiles of square are on us.')] },
};
window.FKTXT = {
  name: { bloom: L('Bloom Day', 'Bloom Day'), founders: L('Founders’ Day', 'Founders’ Day'), rock: L('Midsummer Rock', 'Midsummer Rock'), harvest: L('Harvest Fair', 'Harvest Fair'), hollow: L('Hollow’s Eve', 'Hollow’s Eve'),
    bell: L('Remembrance Bell', 'Remembrance Bell'), frostlight: L('Frostlight Market', 'Frostlight Market'), lastnight: L('Last Night', 'Last Night'), mask: L('Mask Week', 'Mask Week') },
  zusatz: { frostlight: L('Weihnachtsmarkt', 'Christmas market'), lastnight: L('Silvester', 'New Year’s Eve') },
  datum: { frostlight: L('1.–4. Dezember – der ganze Dezember', 'December 1–4 – all of December') },
  monat: L(['Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez', 'Jan', 'Feb'], ['Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb']),
  monatLang: L(['März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember', 'Januar', 'Februar'], ['March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February']),
  ui: {
    jahr: L('Jahr', 'Year'), jetzt: L('Heute', 'Today'), kopf: L('Festkalender {j}', 'Festival calendar {j}'),
    naechstes: L('Nächstes Fest: {fest} in {n} Tagen – {w}', 'Next festival: {fest} in {n} days – {w}'), heute: L('Heute: {fest}', 'Today: {fest}'),
    klein: L('klein (gratis)', 'small (free)'), gewaehlt: L('{w}', '{w}'), geplant: L('vorgemerkt: {w}', 'booked: {w}'),
    zurueck: L('Zurück', 'Back'), zeitraum: L('Zeitraum', 'When'), tanne: L('Tanne', 'Fir tree'), feuerwerk: L('Feuerwerk (4. Dez., Mitternacht)', 'Fireworks (Dec 4, midnight)'),
    buden: L('Buden ({n})', 'Stalls ({n})'), gast: L('Gasthändler aus {o}', 'Trader from {o}'), gastTip: L('Mit eigenem Laden bliebe das Geld im Ort.', 'With a shop of our own the money would stay in town.'),
    mehr: L('Geschätzter Mehrumsatz: {a}–{b}\u00a0G', 'Estimated extra takings: {a}–{b}\u00a0G'), jedes: L('Jedes Jahr so', 'Every year like this'),
    planHin: L('Wird am Morgen des 1. Dezember bezahlt. Bis dahin jederzeit änderbar.', 'Paid on the morning of December 1st. Change it any time until then.'),
    offenHin: L('Bezahlt. Bis zum Morgen des Festtags änderbar (Geld zurück).', 'Paid. Change it until the morning of the day (money back).'),
    ortKlein: L('Der Platz ist noch klein – das Fest steht vor dem Rathaus (2 Buden).', 'The square is still small – the festival is outside the town hall (2 stalls).'),
    ortPlatz: L('Auf dem Platz ({p}): {n} Buden', 'On the square ({p}): {n} stalls'), aufbau: L('Aufbau am 4. November', 'Stalls go up on November 4'),
    tradition: L('Tradition seit {n} Jahren: Buden +10 %, Zuschuss 25 % billiger', 'A tradition for {n} years: stalls +10%, contribution 25% cheaper'),
    tag: L('{d}. {m}', '{m} {d}'), freiTag: L('Eigenes Fest am {t}', 'Your own festival on {t}'), dauer: L('Dauer', 'Days'), tage: L('{n} Tage', '{n} days'), einTag: L('1 Tag', '1 day'),
    eintragen: L('Eintragen · {g}\u00a0G', 'Book · {g}\u00a0G'), absagen: L('Absagen (+{g}\u00a0G zurück)', 'Cancel (+{g}\u00a0G back)'), eingetragen: L('Eingetragen: {fest}', 'Booked: {fest}'),
    satt: L('Die Leute sind noch satt vom letzten Fest – halb so viel Freude, voller Umsatz.', 'Folks are still full from the last party – half the joy, full takings.'),
    vorbei: L('Dieser Tag ist schon vorbei.', 'That day is already over.'), kalender: L('Der Platz ist an Kalender-Festtagen belegt.', 'The square is taken on calendar feast days.'),
    belegt: L('An diesem Tag ist schon etwas eingetragen.', 'Something is already booked that day.'), belegtBall: L('An diesem Abend feiert ein Paar im Ballsaal des Grand.', 'A couple is celebrating in the ballroom at the Grand that evening.'), voll: L('Höchstens 6 eigene Feste im Voraus.', 'At most 6 of your own festivals booked ahead.'),
    geld: L('Zu wenig Geld für die Anzahlung.', 'Not enough money for the deposit.'), braucht: L('braucht: {x}', 'needs: {x}'), keins: L('Hier passt gerade kein Fest.', 'No festival fits here right now.'),
    markttag: L('Wochenmarkt', 'Weekly market'), eigen: L('Eigene Feste', 'Your festivals'), anzahlung: L('Anzahlung jetzt, volle Rückzahlung beim Absagen bis zum Morgen des Festtags.', 'Deposit now, full refund if you cancel before the morning of the day.'),
    legende: L('Tipp auf ein Fest oder einen freien Tag.', 'Tap a festival or a free day.'), zu: L('zu', 'closed'),
  },
  markt: { t: L('Der Frostlight Market kommt', 'The Frostlight Market is coming'), x: [
    L('Morgen stellen wir die Buden auf. Am 1. Dezember geht der Markt auf und bleibt den ganzen Dezember.', 'The stalls go up tomorrow. The market opens on December 1st and stays all December.'),
    L('{n} Buden dieses Jahr: {e} von unseren eigenen Läden, {g} von Händlern aus der Gegend. Jede eigene Bude lässt das Geld im Ort.', '{n} stalls this year: {e} run by our own shops, {g} by traders from round about. Every stall of our own keeps the money in town.')] },
  arm: { t: L('Kleiner diesmal', 'Small this time'), x: [L('Für die Pläne zu {fest} reicht die Kasse gerade nicht – wir machen es klein. Glaub mir, keiner nimmt uns das übel.', 'The till won’t quite stretch to the {fest} plans – we’ll keep it small. Honestly, nobody minds.')] },
  trad: { t: L('Eine Tradition', 'A tradition'), x: [L('Drei Jahre in Folge – der Frostlight Market ist jetzt Tradition. Hugo hat eine Messing-Plakette fürs Rathaus machen lassen.', 'Three years running – the Frostlight Market is a tradition now. Hugo had a brass plaque made for the town hall.'),
    L('Die Buden unserer Läden laufen noch ein bisschen besser, und die Leute bauen selbst mit auf. Das spart uns ein Viertel.', 'Our shops’ stalls do a little better still, and folks help put things up. That saves us a quarter.')] },
  erinnerung1: { t: L('Morgen: {fest}', '{fest} tomorrow'), x: [L('Alles ist eingetragen. Falls sich etwas ändert: Im Fest-Planer kannst du bis morgen früh absagen und bekommst alles zurück.', 'Everything’s booked. If plans change, you can cancel in the festival planner until tomorrow morning and get it all back.')] },
  erinnerung: { t: L('In {n} Tagen: {fest}', '{fest} in {n} days'), x: [L('Alles ist eingetragen. Falls sich etwas ändert: Im Fest-Planer kannst du bis zum Morgen absagen und bekommst alles zurück.', 'Everything’s booked. If plans change, you can cancel in the festival planner until that morning and get it all back.')] },
};

// H3: Herbst-Feste (Harvest Fair, Hollow's Eve, Remembrance Bell)
window.FHTXT = {
  name: { harvest: L('Harvest Fair', 'Harvest Fair'), hollow: L('Hollow’s Eve', 'Hollow’s Eve'), bell: L('Remembrance Bell', 'Remembrance Bell') },
  zusatz: { harvest: L('Erntefest', 'Harvest fair'), hollow: L('Spuk-Nacht mit Kürbismarkt', 'Spooky night & pumpkin market'), bell: L('Glockentag', 'Bell evening') },
  datum: { harvest: L('1.–2. September, Höhepunkt am 2. ab 13 Uhr', 'September 1–2, high point on the 2nd from 1 pm'), hollow: L('2.–4. Oktober, Spuk-Nacht am 4. ab 18 Uhr', 'October 2–4, spooky night on the 4th from 6 pm'), bell: L('2. November, 18–20 Uhr', 'November 2, 6–8 pm') },
  wahl: { harvest: L(['Erntekrone (gratis)', 'Erntemarkt · 150 G', 'Tanzboden & Preise · 350 G'], ['Harvest crown (free)', 'Harvest market · 150 G', 'Dance floor & prizes · 350 G']),
    hollow: L(['keine Laternen (gratis)', 'Laternen am Platz · 120 G', 'ganze Hauptstraße · 300 G'], ['no lanterns (free)', 'lanterns on the square · 120 G', 'all down Main Street · 300 G']) },
  wahlKopf: { harvest: L('Ausstattung', 'Set-up'), hollow: L('Kürbis-Laternen', 'Pumpkin lanterns') },
  still: L('Ein stilles Fest am Abend: Kerzen am Brunnen, die Glocke schlägt einmal. Keine Buden, kostet nichts.', 'A quiet evening: candles at the fountain, the bell tolls once. No stalls, costs nothing.'),
  ohneBuden: { harvest: L('Ohne Platz feiern alle vor dem Rathaus – Buden gibt es ab einem Dorfplatz.', 'Without a square everyone gathers at the town hall – stalls need a village green.'),
    hollow: L('Der Kürbismarkt braucht einen Marktplatz (ab 12 Feldern). Die Spuk-Nacht findet trotzdem statt.', 'The pumpkin market needs a market square (12+ tiles). The spooky night happens anyway.') },
  gruselHin: L('Ab Hauptplatz (20 Felder): Grusel-Gasse aus Bettlaken in der Platzmitte.', 'From Main Square (20 tiles): a bedsheet spook alley in the middle.'),
  banner: { harvest: L('Harvest Fair – die Erntekrone hängt!', 'Harvest Fair – the harvest crown is up!'), hollow: L('Hollow’s Eve – die Kürbisse leuchten.', 'Hollow’s Eve – the pumpkins are glowing.'), bell: L('Die Glocke läutet.', 'The bell tolls.') },
  gzKopf: L('Fogwick Gazette', 'Fogwick Gazette'),
  gz: { harvest: { w: [L('Erntekrone am Fahnenmast – schlicht und schön.', 'A harvest crown on the flagpole – simple and lovely.'), L('Volle Kisten am Erntemarkt, leere Kisten am Abend.', 'Full crates at the harvest market, empty ones by evening.'), L('Getanzt wurde bis nach Sonnenuntergang.', 'They danced until after sundown.')],
      sieger: L('Größter Kürbis des Jahres: {n}. Die Waage hat geächzt.', 'Biggest pumpkin of the year: {n}. The scales groaned.'), wilma: L('An einem Stand fehlte abends ein Apfel. Auf der Waage lag dafür eine Münze von 1926.', 'One apple went missing from a stall that evening. On the scales lay a coin from 1926.') },
    hollow: { w: [L('Kürbisse auf den Stufen, Kinder an den Türen.', 'Pumpkins on the steps, children at the doors.'), L('Der Platz glühte orange bis Mitternacht.', 'The square glowed orange until midnight.'), L('Die ganze Hauptstraße hat geleuchtet.', 'All of Main Street was glowing.')],
      wilma: L('Auf dem Gruppenbild der Kinder steht eine sechste Gestalt. Sie wirft keinen Schatten.', 'In the children’s group photo there is a sixth figure. It casts no shadow.') },
    bell: { w: [L('Die Glocke hat geläutet. Für einen Abend war Fogwick ganz leise.', 'The bell tolled. For one evening Fogwick was very quiet.')], wilma: L('Am Bahnsteig brannte eine Kerze, die niemand hingestellt hat.', 'A candle burned on the platform that nobody had put there.') } },
  vor: { harvest: { t: L('Bald: {fest}', '{fest} soon'), x: [L('In zwei Tagen ist Erntefest. Im Fest-Planer kannst du die Ausstattung wählen – oder es klein lassen, das ist auch schön.', 'The harvest fair is in two days. You can choose the set-up in the festival planner – or keep it small, that’s lovely too.')] },
    hollow: { t: L('Bald: {fest}', '{fest} soon'), x: [L('Übermorgen stellen wir Kürbisse auf. Laternen am Platz? Steht im Fest-Planer.', 'The day after tomorrow the pumpkins come out. Lanterns on the square? It’s in the festival planner.')] },
    bell: { t: L('Der Glockentag', 'Bell evening'), x: [L('Am 2. November läutet abends die Glocke. Nichts zu planen – komm einfach vorbei.', 'On November 2nd the bell tolls in the evening. Nothing to plan – just come by.')] } },
  trad: { t: L('Eine Tradition', 'A tradition'), x: [L('Drei Jahre in Folge – {fest} gehört jetzt einfach zu Fogwick. Die Buden laufen ein bisschen besser, und die Leute bauen selbst mit auf. Das spart uns ein Viertel.', 'Three years running – {fest} simply belongs to Fogwick now. The stalls do a little better, and folks help put things up. That saves us a quarter.')] },
  arm: { t: L('Kleiner diesmal', 'Small this time'), x: [L('Für {fest} reicht die Kasse gerade nicht – wir machen es klein. Keiner nimmt uns das übel.', 'The till won’t quite stretch for {fest} – we’ll keep it small. Nobody minds.')] },
};
})();
