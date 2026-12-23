// i18n-feste.js – 29-FEST: Texte der Kalender-Feste (Etappe 1: Frostlight + Last Night), wörtlich aus „Feste Konzept.md“ (Abschnitt D).
// {name} = Spielername (window.pName) · {j} = Jahr · {j1} = neues Jahr · {fest} = Fest-Name · {n} = Zahl · {wahl} = gewählte Stufe
window.FESTTXT = (() => {
  const L = (de, en) => ({ de, en });
  return {
    name: { frostlight: L('Frostlight', 'Frostlight'), lastnight: L('Last Night', 'Last Night'), hollow: L("Hollow's Eve", "Hollow's Eve"), mask: L('Mask Week', 'Mask Week') },
    // D1 · einmaliger Brief von Rosie (neu + alte Spielstände)
    start: { t: L('Fogwick feiert wieder', 'Fogwick is celebrating again'),
      x: L('{name}, ich habe den alten Festkalender vom Dachboden geholt. Spuk-Nacht im Oktober, Frostlight im Dezember, die letzte Nacht des Jahres, Masken im Februar. Die Leute feiern von selbst. Wenn du etwas dazugibst, wird es größer – wenn nicht, wird es trotzdem schön. Die Termine hängen im Rathaus.',
        '{name}, I fetched the old festival calendar from the attic. A spook night in October, Frostlight in December, the last night of the year, masks in February. Folks will celebrate on their own. Chip in and it gets bigger – don\u2019t, and it will still be lovely. The dates are up at the town hall.') },
    // D2 · Briefe vor den Festen
    brief: {
      frostlight: { t: L('Die Tanne kommt', 'The fir is coming'),
        x: L('Hugo hat im Wald eine Tanne für uns ausgesucht, {name}. Eine kleine schenkt er uns. Für die große braucht er vier Mann und einen Nachmittag. In zwei Tagen knipsen wir die Lichter an – komm um fünf zum Platz.',
          'Hugo has picked out a fir for us in the woods, {name}. A small one he\u2019ll give us for free. The big one takes four men and an afternoon. In two days we switch on the lights – come to the square at five.'),
        w: [L('Hugos kleine Tanne (gratis)', 'Hugo\u2019s little fir (free)'), L('Die große Tanne (200 G)', 'The big fir (200 G)'), L('Große Tanne und Lichterketten über den Platz (400 G)', 'Big fir and strings of lights across the square (400 G)')] },
      lastnight: { t: L('Die letzte Nacht des Jahres', 'The last night of the year'),
        x: L('Morgen um Mitternacht ist {j} vorbei, {name}. Quill hat ausgerechnet, was ein Feuerwerk kostet, und zweimal nachgezählt. Ich finde: Ein Jahr wie dieses darf man hören.',
          'Tomorrow at midnight {j} is over, {name}. Quill has worked out what fireworks cost, and counted twice. I say a year like this one deserves to be heard.'),
        w: [L('Nur Wunderkerzen (gratis)', 'Sparklers only (free)'), L('Kleines Feuerwerk (150 G)', 'Small fireworks (150 G)'), L('Großes Feuerwerk (400 G)', 'Grand fireworks (400 G)')] },
    },
    // D3 · Chip + Banner
    chip: { beginnt: L('{fest} beginnt – ansehen', '{fest} is starting – watch'), licht: L('Lichter anknipsen', 'Switch on the lights') },
    banner: { frostlight: L('Frostlight! Die Tanne leuchtet.', 'Frostlight! The fir is shining.'), lastnight: L('Frohes neues Jahr, Fogwick! Willkommen, {j1}.', 'Happy New Year, Fogwick! Welcome, {j1}.') },
    planerHeute: L('Heute feiert die Stadt schon {fest}.', 'The town is already celebrating {fest} today.'),
    skip: L('Tippen: überspringen', 'Tap to skip'),
    // D4 · Schlussbild-Zeilen
    cap: { frostlight: { klein: L('Rathausplatz, 3. Dezember', 'Town hall square, December 3'), gross: L('Frostlight {j}', 'Frostlight {j}') },
      lastnight: { klein: L('Mitternacht', 'Midnight'), gross: L('Willkommen, {j1}', 'Welcome, {j1}') } },
    // D5 · Zeitungszeilen (Fogwick Gazette, am Morgen danach)
    gz: {
      frostlight: [L('Kleine Tanne, große Augen: Frostlight am Rathausplatz', 'Small fir, wide eyes: Frostlight on the square'), L('Die Tanne ist höher als das Rathaus – fast', 'The fir is taller than the town hall – nearly'), L('Fogwick leuchtet bis zum Waldrand', 'Fogwick glows all the way to the forest\u2019s edge')],
      frostZusatz: L('Am Abend brannte in jedem Fenster eine Kerze. Wir haben nachgezählt.', 'By evening a candle burned in every window. We counted.'),
      frostEinsam: L('Niemand saß an Frostlight allein. {n} Stühle wurden dazugestellt.', 'Nobody sat alone on Frostlight. {n} extra chairs were pulled up.'),
      lastnight: [L('Wunderkerzen und heißer Punsch: Fogwick begrüßt {j1} leise', 'Sparklers and hot punch: Fogwick greets {j1} quietly'), L('Zwölf Schläge, zwölf Raketen: {j1} ist da', 'Twelve chimes, twelve rockets: {j1} is here'), L('Der Nebel war rosa! Großes Feuerwerk über dem Tal', 'The fog turned pink! Grand fireworks over the valley')],
      rueckKopf: L('Das war {j} in Fogwick', 'That was {j} in Fogwick'),
      rueckZeile: L('{n} neue Nachbarn · {b} neue Häuser · {f} Feste · Schönster Tag: {moment}', '{n} new neighbours · {b} new buildings · {f} festivals · Best day: {moment}'),
    },
    gzKopf: L('Fogwick Gazette', 'Fogwick Gazette'),
    // D6 · Sprechzeilen (höchstens 1 gleichzeitig)
    say: {
      frostVortag: [['kind', L('Kommt die Tanne heute?', 'Is the fir coming today?')], ['hugo', L('Vorsicht, die nadelt!', 'Careful, she sheds!')], ['helfer', L('Noch ein Stück … halt!', 'A bit more … stop!')]],
      frostAbend: [['rosie', L('Auf drei. Eins, zwei –', 'On three. One, two –')], ['alma', L('Ich schaue ja nie hin, aber die ist schief.', 'I never look, of course, but it\u2019s crooked.')], ['kind', L('Mein Stern ist ganz oben!', 'My star is at the very top!')],
        ['quill', L('Zweihundertvierzig Lichter. Ich zähle gleich noch einmal.', 'Two hundred and forty lights. I\u2019ll count again in a moment.')], ['einsam', L('Für mich ist auch ein Platz frei?', 'There\u2019s a seat for me, too?')], ['nachbar', L('Komm rüber, wir haben zu viel gekocht.', 'Come over, we cooked too much.')]],
      lastnight: [['menge', L('Zehn! Neun! Acht!', 'Ten! Nine! Eight!')], ['otto', L('Die Rathaus-Uhr geht vor. Um vier Sekunden.', 'The town hall clock is fast. By four seconds.')], ['kind', L('Ich bin noch gar nicht müde.', 'I\u2019m not even tired.')],
        ['rosie', L('Auf ein gutes Neues, ihr Lieben.', 'Here\u2019s to a good new year, my dears.')], ['milo', L('Ida, ich … frohes Neues!', 'Ida, I … happy New Year!')], ['ida', L('Was wolltest du sagen?', 'What were you going to say?')]],
    },
    // D7 · Fest-Planer
    planer: { kopf: L('Feste im Jahr', 'Festivals of the year'), naechstes: L('Nächstes Fest: {fest} in {n} Tagen', 'Next festival: {fest} in {n} days'), heute: L('Heute!', 'Today!'),
      beitrag: L('Dein Beitrag: {wahl}', 'Your part: {wahl}'), nichts: L('Noch nichts gewählt – die Leute feiern klein.', 'Nothing chosen yet – folks will keep it small.'), aenderbar: L('Bis zum Morgen des Fest-Tags änderbar.', 'Can be changed until the morning of the festival.'),
      film: L('Film noch einmal ansehen', 'Watch the film again') },
    // Planer: Kalender-Zeilen (Datum je Fest) – gleiche Wörter wie im Kalender
    datum: { frostlight: L('1.–3. Dezember', 'December 1–3'), lastnight: L('4. Dezember, Mitternacht', 'December 4, midnight'), hollow: L('4. Oktober', 'October 4'), mask: L('3.–4. Februar', 'February 3–4') },
  };
})();
