// Fogwick 1985 – Kapitel 1 „Neuer Anfang“: Texte (22.12.2026, Fable; eingebunden über js/story.js als window.K1NEU).
// Gehört zu „Kapitel 1 Neuer Anfang.md“. Englisch ist das Original, Deutsch die Übersetzung.
// Form wie in js/story.js: L(de, en). Der Opus-Agent übernimmt die Einträge 1:1 nach story.js / i18n-17.js (Ziel je Block steht dabei).
// Regeln: Blase höchstens 2 Zeilen · höchstens 4 Blasen am Stück · {name} höchstens 1× je Dialog · Schilder englisch · keine echten Marken.
// Prüfen: node --check i18n-k1-neu.js  und  node -e "require('./i18n-k1-neu.js')._check()"
(() => {
'use strict';
const L = (de, en) => ({ de, en });

const K1 = {
  // Reihenfolge der Haupt-Aufgaben (alt: 14, neu: 11). Entfallen als Aufgabe: sicherheit, steuern, bilanz, fest.
  order: ['rathaus', 'wohnen', 'zuzug', 'ankunft', 'baeckerei', 'felder', 'park', 'arbeit', 'herz', 'platz', 'markt'],

  // ---------- Haupt-Aufgaben → story.js, Tabelle „quests“ ----------
  quests: {
    rathaus: { need: ['flag', 'reno_rathaus'], gold: 250, ansehen: 8, mood: 'nett',
      title: L('Das Rathaus herrichten', 'Restore the town hall'),
      kurz: { intro: L('Tippe unser altes Rathaus an – ein bisschen Farbe, und hier brennt wieder Licht.', 'Tap our old town hall – a coat of paint, and the lights are on again.'),
        outro: L('Frische Farbe! Alles Amtliche findest du ab jetzt im Rathaus.', 'Fresh paint! From now on, everything official lives in the town hall.') },
      goal: L('Tippe das Rathaus an und lass es herrichten – Rosie zahlt.', 'Tap the town hall and have it restored – Rosie pays.'),
      intro: [
        L('Da bist du ja, {name}! Der Bus ist nie pünktlich, aber der Kuchen ist noch warm.', 'There you are, {name}! The bus is never on time, but the cake is still warm.'),
        L('Das ist unser altes Rathaus. Tippe es an – ein bisschen Farbe, und hier brennt wieder Licht.', 'That’s our old town hall. Tap it – a coat of paint, and the lights are on again.')],
      outro: [
        L('Riechst du das? Frische Farbe! Alles Amtliche wohnt ab jetzt hier drin. Ich zeig es dir, wenn du es brauchst.', 'Smell that? Fresh paint! Everything official lives in here from now on. I’ll show you when you need it.')] },

    wohnen: { need: ['platz', 3], gold: 300, ansehen: 5, mood: 'idee',
      title: L('Ein Zuhause für jemanden', 'A home for someone'),
      kurz: { intro: L('Jemand möchte herziehen. Bau ein Wohnhaus – dort, wo du selbst gern wohnen würdest.', 'Someone wants to move here. Build a home – where you’d like to live yourself.'),
        outro: L('Ein Schornstein, der wieder rauchen wird. Und hörst du? Der Bus kommt!', 'A chimney that will smoke again. And hear that? The bus is coming!') },
      goal: L('Baue ein Wohnhaus (Bauen → Wohnen).', 'Build one home (Build → Housing).'),
      intro: [
        L('Heute früh hat jemand angerufen. Ob es Fogwick noch gibt. Ich hab gesagt: Komm und schau.', 'Someone called this morning. Asked if Fogwick still exists. I said: come and see.'),
        L('Also brauchen wir ein Zuhause. Tippe auf „Bauen“ → „Wohnen“ und stell eines dorthin, wo du selbst gern wohnen würdest.', 'So we need a home. Tap “Build” → “Housing” and put one where you’d like to live yourself.')],
      outro: [
        L('Na sieh mal – ein Schornstein, der wieder rauchen wird. Und da, hörst du? Der Bus!', 'Look at that – a chimney that will smoke again. And there, hear it? The bus!')] },

    zuzug: { need: ['stat', 'accepted', 1], gold: 200, ansehen: 5, mood: 'lachen',
      title: L('Der erste Zuzug', 'The first newcomer'),
      kurz: { intro: L('Jemand mit Koffer wartet an der Haltestelle! Tippe sie an und sag Hallo.', 'Someone with a suitcase is waiting at the bus stop! Tap it and say hello.'),
        outro: L('Willkommen in Fogwick! Unser erster Zuzug seit Jahren.', 'Welcome to Fogwick! Our first newcomer in years.') },
      goal: L('Tippe die leuchtende Bushaltestelle an und nimm auf, wer dort wartet.', 'Tap the glowing bus stop and welcome whoever is waiting.'),
      intro: [
        L('Da! Jemand mit Koffer an der Haltestelle. Na los, tippe die Haltestelle an und sag Hallo.', 'There! Someone with a suitcase at the bus stop. Go on, tap the stop and say hello.')],
      outro: [
        L('Willkommen in Fogwick! Unser erster Zuzug seit Jahren. Das muss ich aufschreiben.', 'Welcome to Fogwick! Our first newcomer in years. I must write that down.')] },

    ankunft: { need: ['stat', 'fileOpen', 1], gold: 100, ansehen: 3, mood: 'lachen',
      title: L('Wer ist da eingezogen?', 'Who has moved in?'),
      kurz: { intro: L('Tippe unseren Neuzugang an – in der Akte steht, wie es jemandem geht, und warum.', 'Tap our newcomer – the file tells you how they’re doing, and why.'),
        outro: L('Du baust die Bühne. Was die Leute darauf tun, entscheiden sie selbst.', 'You build the stage. What people do on it is up to them.') },
      goal: L('Tippe die Person an und sieh dir ihre Akte an.', 'Tap the person and look at their file.'),
      intro: [
        L('Na los, tippe unseren Neuzugang an. Für alle in Fogwick gibt es eine Akte – darin steht, wie es jemandem geht, und warum.', 'Go on, tap our newcomer. Everyone in Fogwick has a file – it tells you how they’re doing, and why.')],
      outro: [
        L('Siehst du? Ein ganzes Leben hinter einer Haustür.', 'See? A whole life behind one front door.'),
        L('Du baust die Bühne, {name}. Was die Leute darauf tun, entscheiden sie selbst. Das ist das Schöne.', 'You build the stage, {name}. What people do on it is up to them. That’s the nice part.')] },

    baeckerei: { need: ['open', 'baeckerei'], gold: 300, ansehen: 10, mood: 'idee',
      title: L('Der Duft von frischen Semmeln', 'The smell of fresh rolls'),
      kurz: { intro: L('Mir fehlt der Duft von frischen Semmeln. Richte die alte Bäckerei her!', 'I miss the smell of fresh rolls. Restore the old bakery!'),
        outro: L('Mmmh! So duftet ein Dorf, das wieder aufwacht.', 'Mmmh! That’s what a village smells like when it wakes up.') },
      goal: L('Richte die alte Bäckerei her (500 G). Danach kommt jemand für den Ofen mit dem Bus – nimm ihn an der Haltestelle auf.', 'Restore the old bakery (500 G). Then someone for the oven arrives by bus – welcome them at the stop.'),
      intro: [
        L('Weißt du, was ich am meisten vermisse? Den Duft von frischen Semmeln am Morgen.', 'Do you know what I miss most? The smell of fresh rolls in the morning.'),
        L('Die alte Bäckerei ist seit drei Jahren dunkel. Richte sie her – ich kenne jemanden, der schon lange auf einen eigenen Ofen wartet.', 'The old bakery has been dark for three years. Restore it – I know someone who has long been waiting for an oven of their own.')],
      outro: [
        L('Mmmh! So duftet ein Dorf, das wieder aufwacht.', 'Mmmh! That’s what a village smells like when it wakes up.')] },

    felder: { need: ['all', ['count', ['hof'], 1], ['count', ['feld'], 10]], gold: 700, ansehen: 5, mood: 'idee',
      title: L('Vom Feld in den Laden', 'From field to shop'),
      kurz: { intro: L('Hugo möchte wieder Bauer sein: ein Hof und zehn Felder. 1.500 G liegen schon bereit.', 'Hugo wants to farm again: a farm and ten fields. 1,500 G is already waiting.'),
        outro: L('Hugo hat genickt. Bei Hugo heißt das: Er ist begeistert.', 'Hugo nodded. With Hugo, that means he’s thrilled.') },
      goal: L('Baue einen Kleinen Hof und lege 10 Felder an (Bauen → Land → Hof, dann Feld ziehen).', 'Build a small farm and lay out 10 fields (Build → Farming → Farm, then drag Field).'),
      intro: [
        L('Mehl von weit her kostet ein Vermögen. Hugo Tannrow würde hier gern wieder Bauer sein – er braucht nur einen Hof und Felder.', 'Flour from far away costs a fortune. Hugo Tannrow would love to farm here again – all he needs is a farmhouse and fields.'),
        L('Das Land gibt uns 1.500 G für den ersten Hof. Liegt schon in der Kasse!', 'The county gives us 1,500 G for the first farm. It’s already in the coffers!')],
      outro: [
        L('Hugo hat genickt. Bei Hugo heißt das: Er ist begeistert.', 'Hugo nodded. With Hugo, that means he’s thrilled.')] },

    park: { need: ['count', ['park'], 1], gold: 200, ansehen: 8, mood: 'lachen',
      title: L('Ein Platz zum Verweilen', 'A place to linger'),
      kurz: { intro: L('Leg einen Park an. Auf Parkbänken beginnen Freundschaften – und manche Ehe.', 'Build a park. Friendships start on park benches – and now and then a marriage.'),
        outro: L('Achte auf die kleinen Blasen über den Köpfen – so siehst du, wie es allen geht.', 'Watch the little bubbles above their heads – they show how people feel.') },
      goal: L('Lege einen Park an.', 'Build a park.'),
      intro: [
        L('Die Leute brauchen einen Ort, an dem man sich über den Weg läuft. Auf Parkbänken beginnen Freundschaften – und manche Ehe.', 'People need a place to bump into each other. Friendships start on park benches – and now and then a marriage.')],
      outro: [
        L('Schau, wie sie dort zusammenstehen! Achte auf die kleinen Blasen über den Köpfen – so siehst du, wie es ihnen geht.', 'Look at them standing together! Watch the little bubbles above their heads – they show how people feel.')] },

    arbeit: { need: ['any', ['built', ['huehner', 'imbiss', 'kiosk', 'hof', 'saegewerk', 'gemischt', 'baeckerei'], 1], ['jobless', 2]], gold: 200, ansehen: 5, mood: 'idee',
      title: L('Jemand braucht Arbeit', 'Someone needs work'),
      kurz: { intro: L('Jemand hier hat noch keine Arbeit. Bau einen Betrieb, der zum Tal passt.', 'Someone here has no work yet. Build a business that suits the valley.'),
        outro: L('Arbeit, ein Dach, etwas Grün und ein bisschen Klatsch – mehr braucht fast keiner.', 'Work, a roof, some green and a bit of gossip – a person needs little more.') },
      goal: L('Baue einen Betrieb, der Arbeit gibt (z. B. Kiosk, Imbissbude, Hühnerhof) – oder sorge dafür, dass höchstens 2 Leute Arbeit suchen.', 'Build a business that creates jobs (e.g. newsstand, snack stand, chicken coop) – or get the number of job seekers down to 2.'),
      intro: [
        L('Mit neuen Leuten kommt eine neue Sorge: Jemand hier hat noch keine Arbeit. Es steht in der Akte.', 'With new people comes a new worry: someone here has no work yet. It’s in their file.'),
        L('Jeder Betrieb hat Stellen. Bau einen, der zum Tal passt – ein Kiosk, eine Imbissbude, ein Hühnerhof …', 'Every business has jobs. Build one that suits the valley – a newsstand, a snack stand, a chicken coop …')],
      outro: [
        L('Wunderbar. Arbeit, ein Dach, etwas Grün und ein bisschen Klatsch – mehr braucht ein Mensch fast nicht.', 'Wonderful. Work, a roof, some green and a bit of gossip – a person needs little more.')] },

    herz: { need: ['all', ['pop', 20], ['herz', 62]], gold: 250, ansehen: 10, mood: 'idee',
      title: L('Das Herz des Tals', 'The heart of the valley'),
      kurz: { intro: L('Geht es den Leuten gut, wird der Nebel dünner. Erfülle Wünsche, gib Arbeit und Grün.', 'When people do well, the fog thins. Grant wishes, give them work and greenery.'),
        outro: L('Man sieht fast bis zum Waldrand! So klar war es seit Arthurs Zeiten nicht.', 'You can almost see the forest’s edge! It hasn’t been this clear since Arthur’s days.') },
      goal: L('Wachse auf 20 Einwohner und halte das Herz des Tals bei mindestens 62 % (Wünsche erfüllen, Arbeit, Park, Läden).', 'Grow to 20 residents and keep the Heart of the Valley at 62 % or more (grant wishes, jobs, park, shops).'),
      intro: [
        L('Spürst du es? Wenn es den Leuten gut geht, wird der Nebel dünner. Das ist das Herz des Tals.', 'Can you feel it? When people are doing well, the fog thins. That is the heart of the valley.'),
        L('Erfülle kleine Wünsche, gib den Leuten Arbeit, Läden und Grün. Und schau nach denen, über denen eine dunkle Wolke hängt.', 'Grant small wishes, give people work, shops and greenery. And look after those with a dark cloud above them.')],
      outro: [
        L('Sieh nur, {name} – man kann fast bis zum Waldrand schauen! So klar war es seit Arthurs Zeiten nicht.', 'Just look, {name} – you can almost see the forest’s edge! It hasn’t been this clear since Arthur’s days.')] },

    platz: { need: ['any', ['count', ['markt'], 1], ['count', ['square'], 1]], gold: 300, ansehen: 5, mood: 'lachen',
      title: L('Ein Hauptplatz für Fogwick', 'A main square for Fogwick'),
      kurz: { intro: L('Fogwick braucht wieder einen Hauptplatz. Leg ihn an, wo alle vorbeikommen.', 'Fogwick needs a main square again. Lay it out where everyone passes by.'),
        outro: L('Kopfsteinpflaster! Jetzt müssen wir nur noch genug sein, um den Platz zu füllen.', 'Cobblestones! Now there just need to be enough of us to fill the square.') },
      goal: L('Lege einen Hauptplatz an (Bauen → Öffentlich, mindestens 6 Felder).', 'Lay out a main square (Build → Public, at least 6 tiles).'),
      intro: [
        L('Früher traf sich jeden Samstag ganz Fogwick am Hauptplatz. Äpfel, Eier, Tratsch – vor allem Tratsch.', 'Every Saturday, all of Fogwick used to meet on the main square. Apples, eggs, gossip – mostly gossip.'),
        L('Den gibt es längst nicht mehr. Leg einen neuen an, wo alle vorbeikommen – Hugo bringt die ersten Kisten.', 'It is long gone. Lay out a new one where everyone passes by – Hugo will bring the first crates.')],
      outro: [
        L('Kopfsteinpflaster! Meine Knie schimpfen, mein Herz nicht. Jetzt müssen wir nur noch genug sein, um ihn zu füllen.', 'Cobblestones! My knees complain, my heart doesn’t. Now there just need to be enough of us to fill it.')] },

    markt: { need: ['stage', 1], gold: 500, ansehen: 0, mood: 'idee',
      title: L('Der erste Markttag', 'The first market day'),
      kurz: { intro: L('Mit dreißig Leuten feiern wir den ersten Markttag seit vielen Jahren.', 'With thirty of us, we hold the first market day in many years.') },
      goal: L('Erreiche 30 Einwohner und 100 Ansehen. Dann eröffne im Rathaus den Markttag (tagsüber).', 'Reach 30 residents and 100 renown. Then open the market day at the town hall (by day).'),
      intro: [
        L('Dreißig Leute, und wir dürfen uns wieder „Markt“ nennen. Dann feiern wir den ersten Markttag seit vielen Jahren.', 'Thirty of us, and we may call ourselves a market town again. Then we hold the first market day in many years.'),
        L('Ich stricke derweil einen Wärmer fürs Ortsschild. Er muss ja zu einem längeren Namen passen.', 'Meanwhile I’ll knit a cozy for the town sign. It has to fit a longer name, after all.')],
      // „outro“ entfällt: Das Ende ist das Finale (Block „finale“ unten).
      outro: [] },
  },

  // ---------- Hinweise unter der Aufgabe → story.js, function hint(q) ----------
  hints: {
    wohnen: L('neue Plätze: {a} / {b}', 'new places: {a} / {b}'),
    herzWunsch: L('{p}/20 Einwohner · Herz {n}/62 % – {w} wünscht sich: {x}', '{p}/20 residents · heart {n}/62 % – {w} wants: {x}'),
    marktWachsen: L('{p}/30 Einwohner · {a}/100 Ansehen – hilft: mehr Häuser, Wünsche, Park', '{p}/30 residents · {a}/100 renown – helps: more homes, wishes, park'),
    marktBereit: L('Alles bereit: Rathaus antippen → „Markttag eröffnen“ (9 bis 18 Uhr).', 'All set: tap the town hall → “Open the market day” (9 am to 6 pm).'),
    marktLaeuft: L('Der Markt läuft – schau zu!', 'The market is on – enjoy the view!'),
    platzKlein: L('Der Hauptplatz braucht mindestens 6 Felder ({a}/6).', 'The main square needs at least 6 tiles ({a}/6).'),
  },

  // ---------- Anlässe (Neben-Kärtchen über STORY.side, blockieren nie) → story.js, neuer Block „ANLASS“ ----------
  anlass: {
    praxis: { need: ['built', ['arzt'], 1], gold: 400, ansehen: 3, mood: 'naja',
      title: L('Ein Arzt für Fogwick', 'A doctor for Fogwick'),
      goal: L('Baue eine Arztpraxis in die Nähe der Wohnhäuser (Bauen → Öffentlich).', 'Build a doctor’s office near the homes (Build → Public).'),
      short: L('Arztpraxis bauen', 'build a doctor’s office'),
      start: [
        L('Ach herrje – {n} ist gestürzt. Nichts gebrochen, glaube ich. Aber der nächste Arzt sitzt zwei Täler weiter.', 'Oh dear – {n} has taken a tumble. Nothing broken, I think. But the nearest doctor is two valleys away.'),
        L('Eine kleine Praxis würde reichen. Dann ist Hilfe da, bevor der Tee kalt wird.', 'A small doctor’s office would do. Then help is there before the coffee goes cold.')],
      done: [
        L('{n} wird schon verbunden – und schimpft dabei, also ist es nichts Ernstes.', '{n} is already being bandaged – and grumbling, so it can’t be serious.')],
      doneOhne: [   // die Person ist inzwischen gesund oder weggezogen
        L('Eine eigene Praxis! Jetzt darf wieder gestolpert werden. Aber bitte nur ein bisschen.', 'A doctor of our own! Now people may stumble again. But only a little, please.')] },

    wache: { need: ['built', ['polizei'], 1], gold: 350, ansehen: 3, mood: 'idee',
      title: L('Jemand, der die Runde dreht', 'Someone to walk the beat'),
      goal: L('Baue einen Polizeiposten (Bauen → Öffentlich).', 'Build a police post (Build → Public).'),
      short: L('Polizeiposten bauen', 'build a police post'),
      start: [
        L('Die Nächte im Nebel sind lang. Die halbe Straße schläft bei Licht.', 'The nights are long in the fog. Half the street sleeps with the light on.'),
        L('Nichts, was ein helles Fenster und eine Nachtrunde nicht richten. Ein kleiner Polizeiposten würde alle beruhigen.', 'Nothing a lit window and a night patrol can’t fix. A small police post would calm everyone down.')],
      done: [
        L('Eine Lampe im Fenster und Stiefel auf der Straße. Ich schlafe auch besser – sag es keinem.', 'A lamp in the window and boots on the street. I’ll sleep better too – don’t tell anyone.')] },
  },

  // ---------- Briefe ins Postfach (keine Aufgabe) → story.js, LETTERS + POSTED ('info') ----------
  briefe: {
    steuerKnapp: { who: 'rosi', mood: 'naja', lines: [
      L('Die Kasse wird leicht, {name}. Die Stadt verdient an jedem bewohnten Haus und jedem offenen Laden – laufend, Sekunde für Sekunde.', 'The coffers are getting light, {name}. The town earns from every lived-in home and every open shop – steadily, second by second.'),
      L('Mehr Leute und Läden heißt mehr Geld. Im Rathaus unter „Steuern“ geht es auch höher – aber dann murren die Leute, und es ziehen weniger her.', 'More people and shops mean more money. Under “Taxes” at the town hall you can go higher – but people grumble, and fewer move here.')] },
    steuerVoll: { who: 'rosi', mood: 'lachen', lines: [
      L('Die Kasse ist gut gefüllt! Im Rathaus unter „Steuern“ könntest du sie ein Stück senken.', 'The coffers are nicely full! At the town hall under “Taxes” you could lower them a little.'),
      L('Niedrige Steuern machen die Leute zufriedener – und neue ziehen schneller her.', 'Low taxes make people happier – and newcomers arrive sooner.')] },
    // Zusatz-Zeile NUR für die allererste Monatsbilanz (hängt an LETTERS.bilanz an)
    bilanzErste: L('PS: Ein Monat hat bei uns vier Tage. Den Rest verschluckt der Nebel, sagt Alma.', 'PS: A month has four days here. The fog swallows the rest, Alma says.'),
    // Almas Brief „licht“ bleibt wie in story.js (kommt neu am Morgen nach dem ersten Flackern).
  },

  // ---------- „Zum Abend“ → i18n-17.js (s_abend_*) ----------
  abend: {
    btn: L('Zum Abend', 'On to evening'),
    btnNacht: L('Zur Nacht', 'On to night'),
    stop: L('Tippen hält die Zeit an', 'Tap to stop the clock'),
    zuSpaet: L('Es ist schon Abend.', 'It’s evening already.'),
  },

  // ---------- Finale: Markttag → Stadtstufe → Marktnacht → Karte → story.js, neuer Block „FINALE“ ----------
  finale: {
    // Rathaus-Menü: ersetzt „Fest ausrichten (300 G)“, bis der erste Markttag vorbei ist
    menue: L('Markttag eröffnen', 'Open the market day'),
    menueZeit: L('Der Markt beginnt tagsüber – zwischen 9 und 18 Uhr.', 'The market starts by day – between 9 am and 6 pm.'),
    // Rosie, sobald 30 Einwohner und 100 Ansehen erreicht sind (wartet auf eine ruhige Lücke)
    bereit: [
      L('Es ist so weit, {name}! Die Stände sind gepackt, die Blaskapelle hat ihre Trompete wiedergefunden.', 'It’s time, {name}! The stalls are packed, the brass band has found its trumpet again.'),
      L('Eröffne den Markttag, wann du magst – im Rathaus, tagsüber. Die Höfe bringen die Ware, ich bringe den Kuchen.', 'Open the market day whenever you like – at the town hall, by day. The farms bring the goods, I bring the cake.')],
    // Regie-Schrift beim Start (wie arrivalScript: ['text', …])
    start: [
      L('Marktmorgen. Hugos Kisten, warme Semmeln – und ganz Fogwick.', 'Market morning. Hugo’s crates, warm rolls – and all of Fogwick.')],
    banner: L('Erster Markttag in Fogwick!', 'First market day in Fogwick!'),
    // Stadtstufen-Moment (Regie, überspringbar)
    schildAlt: 'FOGWICK · VILLAGE',          // Schild bleibt englisch
    schildNeu: 'FOGWICK · MARKET TOWN',
    stufe: [
      L('Rosie hat das neue Schild selbst getragen. Den ganzen Weg.', 'Rosie carried the new sign herself. All the way.'),
      L('„Halt die Leiter, Liebes. … So. Markt Fogwick!“', '“Hold the ladder, dear. … There. Fogwick, market town!”')],
    album: L('Neu im Album: Der erste Markttag', 'New in the album: The first market day'),
    paket: L('Ein Paket vom Land: neue Bauten liegen bereit!', 'A package from the county: new buildings are waiting!'),
    paketListe: L('Im Paket: {l}', 'In the package: {l}'),
    // Rosie am Abend (nach dem Markt)
    abend: [
      L('Markt Fogwick! Ach, wenn Arthur das sehen könnte …', 'Fogwick, market town! Oh, if only Arthur could see this …'),
      L('Arthur war mein Mann. Er hat die Sternwarte oben am Hang gebaut. Seit er fort ist, steht sie leer.', 'Arthur was my husband. He built the observatory up on the slope. It has stood empty since he’s been gone.'),
      L('Bleib noch ein bisschen, {name}. Marktabende sind das Schönste – wenn die Lampions herunterbrennen und alle heimgehen.', 'Stay a little, {name}. Market evenings are the best part – when the lanterns burn down and everyone walks home.')],
    // Neben-Kärtchen der Nacht
    nachtTitel: L('Die Marktnacht', 'Market night'),
    nachtZiel: [
      L('Bleib bis zur Nacht. An der alten Haltestelle rührt sich etwas.', 'Stay until night. Something is stirring at the old bus stop.'),
      L('Tippe die weiße Gestalt an.', 'Tap the white figure.'),
      L('Stelle eine Laterne neben die Bushaltestelle (Bauen → Deko).', 'Place a street lamp next to the bus stop (Build → Decor).'),
      L('Schau bei der Laterne an der Haltestelle vorbei.', 'Drop by the lamp at the bus stop.')],
    nachtKurz: [L('warte auf die Nacht', 'wait for the night'), L('tippe sie an', 'tap her'), L('Laterne an die Haltestelle', 'lamp at the bus stop'), L('zur Haltestelle', 'to the bus stop')],
    // Regie-Schrift 21:40 (kein Dialog)
    nacht: [
      L('Zwanzig vor zehn. Der letzte Lampion am Platz geht aus.', 'Twenty to ten. The last lantern on the square goes out.'),
      L('… und an der alten Haltestelle flackert ein Licht.', '… and at the old bus stop, a light flickers.')],
    // Wilma, beim Antippen in der Marktnacht: EINE Staun-Zeile vor den vorhandenen Zeilen WM.told (story.js)
    wilmaVor: L('… Musik ohne Kapelle? Aus diesem kleinen Kasten?', '… Music without a band? From that little box?'),
    // Rosie, wenn die Laterne noch in derselben Nacht steht (ersetzt WM.lit nur in der Marktnacht)
    laterneSofort: [L('Da brennt sie! Schau – sie kommt.', 'It’s lit! Look – she’s coming.')],
    // Wilma im Licht: WM.thanks bleibt wie in story.js. Danach Rosie (WM.rosieEnd + eine Zeile aus dem alten Markt-Schluss):
    rosieSchluss: [
      L('Sie hat recht. Als ich ein Mädchen war, schien hier die Sonne.', 'She’s right. When I was a girl, the sun shone here.'),
      L('Der Nebel kam vor sechzehn Jahren, in einer einzigen Nacht. Warum er blieb, weiß bis heute keiner.', 'The fog came sixteen years ago, in a single night. Why it stayed, nobody knows to this day.'),
      L('Und das Licht, das oben an der Sternwarte flackert … ja, ich habe es auch gesehen. Mehr sage ich heute Nacht nicht.', 'And the light that flickers up at the observatory … yes, I’ve seen it too. I’ll say no more tonight.')],
    // Wer Wilma schon vor dem Finale geholfen hat (alter Spielstand, wm = 4): nur ein stiller Moment, kein zweiter Dialog
    schonHell: L('Auf der Bank an der Haltestelle sitzt jemand im kleinen Licht. Und wartet.', 'On the bench by the bus stop, someone sits in the small light. And waits.'),
    // Abschluss-Karte (ersetzt den Satz in chapterEnd)
    karteH: L('Gut gemacht, {name}!', 'Well done, {name}!'),
    karteSub: L('Kapitel 1 geschafft', 'Chapter 1 complete'),
    karteP: L('Fogwick ist wieder ein Markt. Und am alten Bahnsteig wartet jemand.', 'Fogwick is a market town again. And someone is waiting at the old platform.'),
    karteFragen: [L('Auf wen wartet Wilma?', 'Who is Wilma waiting for?'), L('Wer zündet das Licht in der Sternwarte an?', 'Who lights the lamp in the observatory?')],
    karteAlbum: L('Album ansehen', 'Open the album'),
  },

  // ---------- Wilma staunt über die 80er (G7): je Blase 1 Zeile, zufällig, nie zweimal dieselbe hintereinander → story.js, tapWilma ----------
  wilma80: [
    L('Das Ladenschild leuchtet rosa. Ganz ohne Flamme. Wie machen sie das nur?', 'The shop sign glows pink. Without any flame. However do they do it?'),
    L('Ein Junge fuhr vorbei, stehend, auf einem kleinen Brett mit Rädern. Er fiel nicht. Ich habe den Atem angehalten.', 'A boy rode past, standing on a little board with wheels. He did not fall. I held my breath.'),
    L('Alle tragen ihre Musik jetzt in der Tasche? … Wie einsam. Wie schön.', 'Everyone carries their music in their pocket now? … How lonely. How lovely.'),
    L('Der Bus hält, wo mein Bahnsteig war. Aber er pfeift nie. Ein Zug pfeift.', 'The bus stops where my platform was. But it never whistles. A train whistles.'),
    L('In dem Fenster dort laufen kleine Bilder. Die Leute sitzen davor und schweigen. Ist das ein Gebet?', 'In that window, little pictures are moving. People sit before it in silence. Is it a prayer?'),
  ],

  // ---------- Album „Fogwick wächst“ → i18n-17.js (s_alb_*) ----------
  album: {
    titel: L('Fogwick wächst', 'Fogwick grows'),
    leer: L('Hier klebt Rosie ein, was wichtig war.', 'This is where Rosie pastes in what mattered.'),
    s1: L('Der erste Tag. Frische Farbe am Rathaus.', 'Day one. Fresh paint on the town hall.'),
    s2: L('{n} zieht ein. Unser erster Zuzug.', '{n} moves in. Our first newcomer.'),
    s3: L('Die ersten Semmeln. Halb Fogwick stand an.', 'The first rolls. Half of Fogwick lined up.'),
    s4: L('Der erste Markttag. {p} Leute, ein Platz.', 'The first market day. {p} people, one square.'),
    s5: L('Ein kleines Licht an der Haltestelle. Für Wilma.', 'A small light at the bus stop. For Wilma.'),
    sAlt: L('Als das Album begann: Fogwick mit {p} Leuten.', 'When the album began: Fogwick with {p} people.'),   // nur alte Spielstände
    vorher: L('Vorher', 'Before'), nachher: L('Heute', 'Today'),
    klick: L('Klick! Ein Bild fürs Album.', 'Click! One for the album.'),
  },

  // ---------- Bau-Moment / Stadt antwortet → i18n-17.js ----------
  bau: {
    ersterKunde: L('{n} ist der erste Gast: {b}', '{n} is the first customer: {b}'),
  },

  // ---------- Brett-Auftrag „Gewitter“ ehrlich (G8) → brett.js ----------
  brett: {
    gewitterT: L('Gewitter: Laternen dunkel', 'Storm: lamps gone dark'),
    gewitterG: L('Das Gewitter hat {n} Laternen erwischt. Tippe die dunklen Laternen an und lass sie richten.', 'The storm caught {n} street lamps. Tap the dark lamps and have them fixed.'),
    laterneDunkel: L('Diese Laterne ist seit dem Gewitter dunkel.', 'This lamp has been dark since the storm.'),
    laterneRichten: L('Richten (20 G)', 'Fix it (20 G)'),
    laterneHell: L('Sie brennt wieder.', 'It’s shining again.'),
    nachbarn: L('Die Nachbarn haben die letzte Laterne selbst gerichtet.', 'The neighbors fixed the last lamp themselves.'),
  },

  // ---------- Umzug alter Spielstände → story.js (einmalig, nur wenn eine Aufgabe weggefallen ist) ----------
  migration: {
    rosie: [L('Ich habe meine Liste neu geschrieben, {name}. Ein paar Punkte sind weg – die erklären sich von selbst. Verloren geht dir nichts.', 'I’ve rewritten my list, {name}. A few items are gone – they explain themselves. You lose nothing.')],
  },

  // Selbst-Prüfung der Text-Regeln (nur für den Entwurf)
  _check() {
    const bad = [], seen = new Set();
    const walk = (o, path) => {
      if (!o || typeof o !== 'object') return;
      if (typeof o.de === 'string' && typeof o.en === 'string') {
        for (const k of ['de', 'en']) { if (o[k].length > 150) bad.push(path + ' ' + k + ' zu lang (' + o[k].length + ')'); if (/'/.test(o[k])) bad.push(path + ' ' + k + ' gerades Apostroph'); }
        const pd = (o.de.match(/\{[a-z]+\}/gi) || []).sort().join(), pe = (o.en.match(/\{[a-z]+\}/gi) || []).sort().join(); if (pd !== pe) bad.push(path + ' Platzhalter ungleich');
        return; }
      if (Array.isArray(o) && o.length && o[0] && typeof o[0].de === 'string') {
        if (o.length > 4 && !/wilma80/.test(path)) bad.push(path + ' mehr als 4 Blasen');
        for (const k of ['de', 'en']) { const n = o.map(x => (x[k].match(/\{name\}/g) || []).length).reduce((a, b) => a + b, 0); if (n > 1 && !/wilma80|nachtZiel|nachtKurz|karteFragen/.test(path)) bad.push(path + ' ' + k + ' {name} ' + n + '×'); }
      }
      if (seen.has(o)) return; seen.add(o);
      for (const k in o) if (typeof o[k] !== 'function') walk(o[k], path + '.' + k);
    };
    walk(K1, 'K1');
    const ids = Object.keys(K1.quests); for (const id of K1.order) if (!ids.includes(id)) bad.push('order ohne Aufgabe: ' + id);
    console.log(bad.length ? bad.join('\n') : 'Text-Regeln eingehalten (' + K1.order.length + ' Aufgaben, 2 Anlässe).'); return bad;
  },
};

if (typeof module !== 'undefined' && module.exports) module.exports = K1; else window.K1NEU = K1;
// i18n-Schlüssel für „Zum Abend“ (Knopf im Aufgaben-Kärtchen)
if (typeof window !== 'undefined' && window.I18N) { const A = K1.abend; Object.assign(window.I18N.de, { s_abend_btn: A.btn.de, s_abend_nacht: A.btnNacht.de, s_abend_stop: A.stop.de, s_abend_spaet: A.zuSpaet.de }); Object.assign(window.I18N.en, { s_abend_btn: A.btn.en, s_abend_nacht: A.btnNacht.en, s_abend_stop: A.stop.en, s_abend_spaet: A.zuSpaet.en }); }

})();
