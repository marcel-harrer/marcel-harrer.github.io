// Fogwick – Story als Daten (Agent STADT): Kapitel 1 „Ankunft im Nebel“ mit Bürgermeisterin Rosie Crane.
// Quests, Dialoge, Briefe und Hauptfiguren sind reine Datentabellen (DE + EN); der kleine Ablauf-Teil steht unten.
// Anzeige über ui.dialog({ who, portraitLook, lines, mood, choices, onClose }) – fehlt das Fenster, greift js/fallback-ui.js.
{
'use strict';
const L = (de, en) => ({ de, en });
const tx = o => window.pName(o == null ? '' : typeof o === 'string' ? o : (o[window.LANG] || o.de));

// ---------- Hauptfiguren (handgeschrieben; alles Fehlende würfelt der Generator) ----------
const mains = [
  { key: 'rosi', first: 'Rosie', last: 'Crane', sex: 'f', age: 68, arch: 'beamter', role: 'erwachsen', jobT: 'rathaus', at: [14, 13], stats: { gesellig: 8, mut: 6, ordnung: 5, neugier: 7, herz: 10, fleiss: 7, aberglaube: 6 }, traits: ['hilfsbereit', 'gelassen', 'vertraeumt'], interests: ['klatsch', 'natur', 'lesen', 'essen', 'tiere'], ziel: 'ruhe', single: false, geld: 140, look: { body: 'round', skin: 's2', hair: { style: 'dutt', color: 'silber' }, face: { shape: 'rund', detail: 'lachfalten', lashes: true }, top: 'bluse:creme:rosa', bottom: 'rock:weinrot', shoes: 'halbschuhe:braun:braun', jacket: 'strickjacke:flieder', jAlways: true, glasses: 'rund:gold', accessory: ['perlenkette'], color: 'flieder', sex: 'f', tights: 'beige' } },
  { key: 'ida', first: 'Ida', last: 'Lumdal', sex: 'f', age: 29, arch: 'beamter', jobT: 'rathaus', at: [15, 13], traits: ['pflichtbewusst', 'scharfe_augen', 'romantisch'], ziel: 'karriere' },
  { key: 'alma', first: 'Alma', last: 'Starholt', sex: 'f', age: 71, arch: 'rentner', at: [15, 13], traits: ['fenstergucker', 'klatschmaul', 'fruehaufsteher'] },
  { key: 'hugo', first: 'Hugo', last: 'Tannrow', sex: 'm', age: 52, arch: 'landwirt', jobT: 'hof', at: [27, 8], traits: ['fruehaufsteher', 'gewohnheitstier', 'tierlieb'] },
  { key: 'viktor', first: 'Victor', last: 'Kormer', sex: 'm', age: 38, arch: 'arbeiter', jobT: 'saegewerk', at: [14, 17], traits: ['pflichtbewusst', 'gewohnheitstier', 'geizig'], ziel: 'haus', single: false },
  { key: 'rico', first: 'Rico', last: 'Kormer', sex: 'm', age: 15, arch: 'arcadekid', at: [14, 17], traits: ['rebell', 'morgenmuffel', 'abenteuerlustig'] },
  { key: 'vesper', first: 'Vesper', last: 'Mornholt', sex: 'f', age: 17, arch: 'gothic', at: [14, 17], group: 'nachtkreis', traits: ['nachtaktiv', 'vertraeumt', 'tierlieb'], interests: ['duester', 'lesen', 'musik', 'tiere', 'ruhe'] },
  { key: 'milo', first: 'Milo', last: 'Fennmark', sex: 'm', age: 34, arch: 'ladenbesitzer', jobT: 'gemischt', at: [20, 17], traits: ['angsthase', 'hilfsbereit', 'romantisch'], ziel: 'laden', geld: 220, wantLease: 'gemischt' },
];

// ---------- Kapitel 1: Quests (need = Ziel als Daten, siehe NEED unten) ----------
const R = 'rosi';
const quests = [
  { id: 'rathaus', title: L('Das Rathaus herrichten', 'Restore the town hall'), goal: L('Tippe das Rathaus an und lass es herrichten – Rosie zahlt.', 'Tap the town hall and have it restored – Rosie pays.'), need: ['flag', 'reno_rathaus'], gold: 250, ansehen: 8,
    intro: [L('Schön, dass du da bist, {name}. Jeder hier lebt sein eigenes Leben – Arbeit, Wohnung, Wünsche, irgendwann sogar das eigene Auto.', 'So glad you\u2019re here, {name}. Everyone here lives their own life – work, home, wishes, one day even their own car.'), L('Jedes Gebäude strahlt etwas aus, immer Gutes und Schlechtes; wie die Nachbarn es finden, siehst du beim Bauen.', 'Every building gives off something, always good and bad; you\u2019ll see how the neighbours feel about it while building.'), L('Und das Wichtigste: Du baust die Bühne, die Leute entscheiden selbst. Fangen wir mit unserem Rathaus an – tippe es an!', 'And most important: you build the stage, people decide for themselves. Let\u2019s start with our town hall – tap it!')], mood: 'nett',
    outro: [L('Es riecht nach frischer Farbe! Im Rathaus findest du ab jetzt Steuern, Bilanz, Postfach und Feste.', 'It smells of fresh paint! From now on you\u2019ll find taxes, the balance, the mailbox and festivals in the town hall.')] },
  { id: 'wohnen', title: L('Platz für neue Leute', 'Room for new people'), goal: L('Schaffe 6 freie Betten (Bauen → Wohnen).', 'Create 6 free beds (Build → Housing).'), need: ['platz', 6], gold: 400, ansehen: 5,
    intro: [L('Es spricht sich herum, dass sich hier etwas tut. Tippe unten auf „Bauen“ → „Wohnen“ und setze Häuser auf freie Wiese, am besten an einen Weg.', 'Word is getting round that things are happening here. Tap “Build” → “Housing” below and place homes on free meadow, ideally by a path.'), L('Welche und wie viele, entscheidest du – wir brauchen Platz für sechs Leute. Einziehen wird nur, wem die Lage gefällt.', 'Which and how many is up to you – we need room for six people. Only those who like the location will move in.')], mood: 'nett',
    outro: [L('Na bitte, {name}, das sieht doch schon nach Zuhause aus! Du hast den Dreh raus.', 'There, {name}, that already looks like home! You\u2019ve got the hang of it.')] },
  { id: 'sicherheit', title: L('Sicherheit zuerst', 'Safety first'), goal: L('Setze einen Polizeiposten und eine Arztpraxis (Bauen → Öffentlich).', 'Place a police post and a doctor\u2019s office (Build → Public).'), need: ['all', ['built', ['polizei'], 1], ['built', ['arzt'], 1]], gold: 700, ansehen: 6,
    intro: [L('Bevor die ersten Leute kommen, brauchen wir das Nötigste: jemanden, der aufpasst – und jemanden, der hilft, wenn etwas passiert.', 'Before the first people arrive, we need the basics: someone to keep watch – and someone to help when something happens.'), L('Setze einen Polizeiposten und eine Arztpraxis. Beide wirken in einem Umkreis: Tippe sie nach dem Bauen an, dann siehst du, wie viele Häuser abgedeckt sind.', 'Place a police post and a doctor\u2019s office. Both work within a radius: tap them after building to see how many homes are covered.')], mood: 'idee',
    outro: [L('So fühlt man sich doch gleich sicherer! Jetzt kann der Bus kommen.', 'Now that feels a good deal safer! Let the bus come.')] },
  { id: 'zuzug', title: L('Der erste Zuzügler', 'The first newcomer'), goal: L('Tippe die leuchtende Bushaltestelle an und nimm jemanden auf.', 'Tap the glowing bus stop and welcome someone.'), need: ['stat', 'accepted', 1], gold: 200, ansehen: 5,
    intro: [L('Schau, die Bushaltestelle am Ortseingang leuchtet: Dort wartet jemand mit Koffer! In deinen neuen Häusern ist Platz.', 'Look, the bus stop by the village entrance is glowing: someone is waiting there with a suitcase! Your new homes have room.'), L('Tippe die Haltestelle an, wann immer du magst. Du siehst auf einen Blick, wer wartet – und nimmst Einzelne oder ganze Gruppen auf. Niemand läuft dir davon, und ich störe dich dabei nie beim Bauen.', 'Tap the stop whenever you like. You see at a glance who is waiting – and welcome single people or whole groups. Nobody runs off, and I\u2019ll never interrupt your building for it.')], mood: 'lachen',
    outro: [L('Willkommen in Fogwick! Je besser unser Ansehen, desto mehr Leute stehen bald Schlange.', 'Welcome to Fogwick! The better our renown, the more people will soon be queueing.')] },
  { id: 'ankunft', title: L('Wer ist da eingezogen?', 'Who has moved in?'), goal: L('Tippe eine Person an und sieh dir ihre Akte an.', 'Tap a person and look at their file.'), need: ['stat', 'fileOpen', 1], gold: 100, ansehen: 2,
    intro: [L('Da sind sie! Tippe jemanden an – für jede und jeden in Fogwick gibt es eine Akte.', 'There they are! Tap someone – everyone in Fogwick has a file.'), L('Darin steht immer, warum es jemandem gut oder schlecht geht. Und alle haben ihren eigenen Kopf!', 'It always says why someone is doing well or badly. And everyone has a mind of their own!')], mood: 'lachen',
    outro: [L('Siehst du? Hinter jedem Fenster steckt eine Geschichte. Mit „Verfolgen“ kannst du jemandem durch den Tag folgen.', 'See? There\u2019s a story behind every window. With “Follow” you can accompany someone through their day.')] },
  { id: 'baeckerei', title: L('Die Bäckerei wieder öffnen', 'Reopen the bakery'), goal: L('Richte die alte Bäckerei her (500 G). Danach kommt ein Bäcker mit dem Bus – nimm ihn an der Bushaltestelle auf.', 'Restore the old bakery (500 G). Then a baker arrives by bus – welcome him at the bus stop.'), need: ['open', 'baeckerei'], gold: 300, ansehen: 10,
    intro: [L('Weißt du, was ich am meisten vermisse? Den Duft von frischen Semmeln am Morgen.', 'Do you know what I miss most? The smell of fresh rolls in the morning.'), L('Die alte Bäckerei steht seit drei Jahren leer. Wenn wir sie herrichten, findet sich bestimmt jemand, der sie pachtet.', 'The old bakery has stood empty for three years. If we restore it, someone will surely want to lease it.'), L('Ein Laden braucht jemanden, der ihn führt: einen Pächter mit Erspartem und Fleiß – oder du führst ihn als Stadtbetrieb. Beides hat Vor- und Nachteile.', 'A shop needs someone to run it: a tenant with savings and drive – or you run it as a town business. Both have their ups and downs.')], mood: 'idee',
    outro: [L('Mmmh! Riechst du das? So duftet ein Dorf, das wieder aufwacht. Zum Frühstück stehen sie dort bald Schlange.', 'Mmmh! Can you smell that? That\u2019s the scent of a village waking up again. Soon they\u2019ll be queuing there at breakfast time.')] },
  { id: 'steuern', title: L('Die Stadtkasse', 'The town coffers'), goal: L('Öffne im Rathaus die Steuern und stelle einen Regler ein.', 'Open the taxes at the town hall and move a slider.'), need: ['stat', 'taxSet', 1], gold: 100, ansehen: 2,
    intro: [L('Jetzt wird es ernst: das liebe Geld. Die Stadt lebt von der Grundsteuer auf Mieten und von den Betrieben.', 'Now for the serious part: money. The town lives on property tax from rents and on its businesses.'), L('Hohe Steuern füllen die Kasse – aber die Leute murren und es ziehen weniger zu. Niedrige machen beliebt, aber arm. Finde deinen eigenen Weg.', 'High taxes fill the coffers – but people grumble and fewer move here. Low ones make you popular, but poor. Find your own way.')], mood: 'naja',
    outro: [L('Gut. Am Monatsende gibt es die Monatsbilanz – Ida schreibt sie fein säuberlich auf.', 'Good. At the end of each month there\u2019s the monthly balance – Ida writes it all down neatly.')] },
  { id: 'felder', title: L('Vom Feld in den Laden', 'From field to shop'), goal: L('Baue einen Kleinen Hof und lege 10 Felder an (Bauen → Land → Hof, dann Feld ziehen).', 'Build a small farm and lay out 10 fields (Build → Farming → Farm, then drag Field).'), need: ['all', ['count', ['hof'], 1], ['count', ['feld'], 10]], gold: 700, ansehen: 5,
    intro: [L('Bäckerei und Läden brauchen Ware. Ohne eigenen Hof muss alles teuer von auswärts geliefert werden. Hugo Tannrow, ein Landwirt, würde hier gern einen Hof führen.', 'Bakery and shops need goods. Without a farm of our own everything has to be brought in from outside at a high price. Hugo Tannrow, a farmer, would love to run a farm here.'), L('Gute Nachricht: Das Land gibt uns 1.500 G Aufbauhilfe für den ersten Hof. Sie liegt schon in der Kasse!', 'Good news: the county grants us 1,500 G to set up the first farm. It\u2019s already in the treasury!'), L('Mehr Felder beim Hof = mehr Ware aus dem eigenen Tal. So greift bei uns ein Zahnrad ins andere.', 'More fields by the farm = more goods from our own valley. That\u2019s how one cog turns the next here.')], mood: 'idee',
    outro: [L('Hugo hat genickt. Bei Hugo heißt das: Er ist begeistert.', 'Hugo nodded. With Hugo, that means he\u2019s thrilled.')] },
  { id: 'park', title: L('Ein Platz zum Verweilen', 'A place to linger'), goal: L('Baue einen Park.', 'Build a park.'), need: ['count', ['park'], 1], gold: 200, ansehen: 8,
    intro: [L('Die Leute brauchen einen Ort, an dem sie sich treffen. Wo man plaudert, entstehen Freundschaften.', 'People need a place to meet. Where folk chat, friendships grow.'), L('Ein Park macht alle ringsum zufriedener. Und zufriedene Leute arbeiten besser und stecken mehr weg.', 'A park makes everyone nearby happier. And happy people work better and take more in their stride.')], mood: 'lachen',
    outro: [L('Schau, wie sie dort zusammenstehen! Achte auf die kleinen Blasen über den Köpfen – so siehst du, wie es ihnen geht.', 'Look how they gather there! Watch the little bubbles above their heads – they show how people feel.')] },
  { id: 'arbeit', title: L('Arbeit für die Leute', 'Work for the people'), goal: L('Baue einen Betrieb, der Arbeit gibt (z. B. Hühnerhof, Imbissbude, Kiosk, Hof oder Sägewerk) – oder sorge dafür, dass höchstens 2 Leute Arbeit suchen.', 'Build a business that gives work (e.g. hen house, snack stand, kiosk, farm or sawmill) – or get the job seekers down to 2 at most.'), need: ['any', ['built', ['huehner', 'imbiss', 'kiosk', 'hof', 'saegewerk', 'gemischt', 'baeckerei'], 1], ['jobless', 2]], gold: 200, ansehen: 5,
    intro: [L('Mit den neuen Leuten kommt eine neue Sorge: Wer keine Arbeit findet, wird unglücklich – und irgendwann knapp bei Kasse.', 'With new people comes a new worry: those who find no work grow unhappy – and short of money before long.'), L('Jeder Betrieb hat Stellen. Sind sie nicht besetzt, läuft er nur eingeschränkt. Und zufriedene Leute arbeiten besser – das merkst du in der Kasse.', 'Every business has jobs. If they aren\u2019t filled it runs at half steam. And happy people work better – you\u2019ll notice it in the coffers.'), L('Tippe ein Gebäude an, dann siehst du, wer dort arbeitet. In der Akte steht, wer noch Arbeit sucht.', 'Tap a building to see who works there. A person\u2019s file tells you who is still looking for work.')], mood: 'idee',
    outro: [L('Wunderbar. Arbeit, ein Dach, etwas Grün und ein bisschen Klatsch – mehr braucht ein Mensch fast nicht.', 'Wonderful. Work, a roof, some green and a bit of gossip – a person needs little more.')] },
  { id: 'bilanz', title: L('Die erste Monatsbilanz', 'The first monthly balance'), goal: L('Warte auf die erste Zwischenbilanz.', 'Wait for the first interim balance.'), need: ['stat', 'months', 1], gold: 150, ansehen: 3,
    intro: [L('Ein Monat hat bei uns vier Tage – der Nebel verschluckt den Rest, sagt Alma. Ida macht uns gleich eine erste Zwischenbilanz.', 'A month has four days here – the fog swallows the rest, Alma says. Ida will do us a first interim balance shortly.')], mood: 'nett',
    outro: [L('Na, das kann sich sehen lassen. Die Bilanzen aller Monate findest du im Rathaus.', 'Well, that\u2019s nothing to be ashamed of. You\u2019ll find every month\u2019s balance at the town hall.')] },
  { id: 'herz', title: L('Das Herz des Tals', 'The heart of the valley'), goal: L('Wachse auf 20 Einwohner und halte dabei das Herz des Tals bei mindestens 62 % (Wünsche erfüllen, Arbeit, Park, Läden, faire Steuern).', 'Grow to 20 residents while keeping the Heart of the Valley at 62 % or more (grant wishes, jobs, park, shops, fair taxes).'), need: ['all', ['pop', 20], ['herz', 62]], gold: 250, ansehen: 10,
    intro: [L('Spürst du es? Wenn es den Leuten gut geht, wird der Nebel dünner. Das ist das Herz des Tals.', 'Can you feel it? When people are well, the fog thins. That is the heart of the valley.'), L('Erfülle kleine Wünsche, gib den Leuten Arbeit, Läden und Grün. Und hilf denen, über denen eine dunkle Wolke hängt.', 'Grant small wishes, give people work, shops and greenery. And help those with a dark cloud above them.')], mood: 'idee',
    outro: [L('Sieh nur, {name} – man kann fast bis zum Waldrand schauen! So klar war es seit Arthurs Zeiten nicht.', 'Just look, {name} – you can almost see the forest\u2019s edge! It hasn\u2019t been this clear since Arthur\u2019s days.')] },
  { id: 'fest', title: L('Das erste Fest', 'The first festival'), goal: L('Richte im Rathaus ein Fest aus (300 G, tagsüber).', 'Hold a festival from the town hall (300 G, by day).'), need: ['stat', 'fest', 1], gold: 200, ansehen: 0,
    intro: [L('Weißt du, was dieses Tal seit Jahren nicht mehr hatte? Ein Fest! Mit Lampions und Blasmusik und Kuchen.', 'Do you know what this valley hasn\u2019t had in years? A festival! With lanterns and brass music and cake.'), L('Tippe tagsüber das Rathaus an und richte eines aus. Wer zusammen feiert, hält auch zusammen.', 'Tap the town hall by day and hold one. Those who celebrate together stick together.')], mood: 'lachen',
    outro: [L('Ich habe getanzt, {name}! Mit achtundsechzig! Dafür bekommst du von mir ein Baurecht. Mit einem Baurecht darfst du ein besonderes Gebäude errichten, zum Beispiel den Großmarkt.', 'I danced, {name}! At sixty-eight! For that you get a building right from me. A building right lets you put up one special building, such as the wholesale market.')] },
  { id: 'markt', title: L('Vom Dorf zum Markt', 'From village to market town'), goal: L('Erreiche 30 Einwohner und 120 Ansehen.', 'Reach 30 residents and 120 renown.'), need: ['stage', 1], gold: 500, ansehen: 0,
    intro: [L('Jetzt fehlt nicht mehr viel, und wir dürfen uns wieder „Markt“ nennen. Dann bekommen wir neue Bauten: Café, Videothek, Spielhalle …', 'Not much further and we may call ourselves a “market town” again. Then we get new buildings: café, video store, arcade …'), L('Dafür brauchen wir 30 Einwohner und ein gutes Ansehen. Du schaffst das. Ich stricke derweil einen Ortsschild-Wärmer.', 'For that we need 30 residents and a good name. You can do it. Meanwhile I\u2019ll knit a cosy for the town sign.')], mood: 'idee',
    outro: [L('Markt Fogwick! Ach, wenn Arthur das sehen könnte …', 'Fogwick, market town! Oh, if only Arthur could see this …'), L('Arthur war mein Mann. Er hat die Sternwarte oben am Hang gebaut. Seit er fort ist, steht sie leer.', 'Arthur was my husband. He built the observatory up on the slope. It has stood empty since he\u2019s been gone.'), L('Und das Licht, das dort nachts flackert … ja, ich habe es auch gesehen. Mehr sage ich heute nicht.', 'And the light that flickers there at night … yes, I\u2019ve seen it too. I\u2019ll say no more today.'), L('Das ist eine Geschichte für ein andermal. Heute bin ich einfach nur so stolz auf dich, {name}! Kapitel 1 ist geschafft!', 'That\u2019s a story for another day. Today I\u2019m simply so proud of you, {name}! Chapter 1 is complete!')] },
];

// ---------- Briefe und kleine Szenen ----------
const LETTERS = {
  licht: { who: 'alma', mood: 'idee', lines: [L('{greet}! Ich schaue ja nie aus dem Fenster. Aber letzte Nacht habe ich zufällig gesehen: In der alten Sternwarte am Hang hat ein Licht geflackert.', '{greet}! I never look out of the window, of course. But last night I happened to see: a light flickered in the old observatory on the slope.'), L('Sagen Sie es nicht weiter. (Ich habe es schon dem Kiosk erzählt.) – Ihre Alma Starholt', 'Don\u2019t tell anyone. (I already told the kiosk.) – Yours, Alma Starholt')] },
  rat: { who: R, mood: 'nett', lines: [L('Guten Morgen, {name}! Ich habe beim Land angerufen: Für den Neuanfang gibt es einen Start-Zuschuss von 600 G. Schon in der Kasse!', 'Good morning, {name}! I rang the county: there\u2019s a start-up grant of 600 G for our fresh start. Already in the coffers!'), L('Mein Rat für die ersten Tage: erst Wohnraum und Läden, dann Arbeit. Mieten und Pacht kommen jeden Morgen herein – tippe im Rathaus auf „Bilanz“, dann siehst du, was sich lohnt.', 'My advice for the first days: homes and shops first, then jobs. Rents and leases come in every morning – tap “Balance” at the town hall to see what pays.'), L('Und keine Angst vor roten Zahlen im ersten Monat: Bauen kostet, aber jedes bewohnte Haus zahlt es zurück.', 'And don\u2019t fear red figures in the first month: building costs money, but every lived-in house pays it back.')] },
  wilma: { who: R, mood: 'angst', lines: [L('Hast du es schon gehört? {n} hat letzte Nacht eine weiße Gestalt gesehen – draußen am Nebelrand, beim alten Hotel!', 'Have you heard? {n} saw a white figure last night – out by the fog\u2019s edge, near the old hotel!'), L('Meine Großmutter hat immer von der Wilma erzählt. Eine Dame aus den Zwanzigerjahren, die auf jemanden wartet.', 'My grandmother always spoke of Wilma. A lady from the twenties, waiting for someone.'), L('Ich glaube, sie ist nicht böse. Nur einsam. Wie unser ganzes Tal. Wenn du sie nachts siehst – sei freundlich zu ihr.', 'I don\u2019t think she\u2019s wicked. Just lonely. Like our whole valley. If you see her at night – be kind to her.')] },
  bilanz: { who: 'ida', mood: 'nett', lines: [L('Monatsbilanz {m}: Summe {s}\u00a0G. Kasse: {g}\u00a0G · Einwohner: {p} · Ansehen: {a} · Herz des Tals: {h} %.', 'Monthly balance {m}: total {s}\u00a0G. Coffers: {g}\u00a0G · residents: {p} · renown: {a} · Heart of the Valley: {h} %.'), L('{c} – Ida Lumdal, Sekretariat', '{c} – Ida Lumdal, town office')] },
  druck: { who: R, mood: 'wolke', lines: [L('Ich mache mir Sorgen um {n}. Da hängt eine dunkle Wolke: {w}.', 'I\u2019m worried about {n}. There\u2019s a dark cloud there: {w}.'), L('Wenn zu viel zusammenkommt, macht ein Mensch manchmal Dummheiten. Aber wer aufgefangen wird, kommt wieder auf die Beine. Sollen wir helfen?', 'When too much piles up, a person sometimes does foolish things. But those who are caught get back on their feet. Shall we help?')] },
  pacht: { who: R, mood: 'lachen', lines: [L('Gute Nachrichten, {name}: {n} pachtet {b}! Die Pacht kommt sicher jeden Monat – und {n} hat endlich den eigenen Laden.', 'Good news, {name}: {n} is leasing the {b}! The rent comes in safely every month – and {n} finally has a shop of their own.')] },
  wilmaTap: { who: 'wilma', mood: 'angst', lines: [L('… Huch! Besuch? Nach so langer Zeit …', '… Oh! A visitor? After all this time …'), L('Ist der Abendzug von Marrow Junction schon da? Ich warte doch auf … ach. Es ist so neblig geworden.', 'Has the evening train from Marrow Junction arrived? I\u2019m waiting for … oh. It has grown so foggy.'), L('Du bist freundlich … {name}. Ja … so heißt du. Das merke ich mir. Vielleicht … komme ich wieder.', 'You are kind … {name}. Yes … that is your name. I shall remember it. Perhaps … I\u2019ll come again.')] },
};
const BILANZ_C = [L('Wir sollten sparsamer bauen – oder mehr einnehmen.', 'We should build more thriftily – or earn more.'), L('Solide. So darf es weitergehen.', 'Solid. Let it carry on like this.'), L('Ein glänzender Monat! Mrs Crane hat vor Freude eine Masche fallen lassen.', 'A splendid month! Mrs Crane dropped a stitch for joy.')];

// ---------- Ablauf ----------
const S = () => G.S, st = () => G.S.story;
const main = k => G.people.find(p => p.key === k);
const whoOf = k => { if (k === 'wilma') return { who: t('s_who_wilma'), portraitLook: null, ghost: true }; const p = typeof k === 'object' ? k : main(k) || main(R); const mm = mains.find(x => x.key === k); return p ? { who: PEOPLE.name(p), portraitLook: PEOPLE.lookNow(p), person: p } : { who: mm ? mm.first + ' ' + mm.last : '', portraitLook: null }; };   // wer noch nicht zugezogen ist, wird von Rosie vertreten
const fill = (s, p) => { if (p) for (const k in p) s = s.split('{' + k + '}').join(p[k]); return s; };
const NEED = {
  stat: (k, n) => [G.S.stat[k] || 0, n], flag: k => [G.S.flags[k] ? 1 : 0, 1], built: (ts, n) => [ts.reduce((s, k) => s + (G.S.stat['built_' + k] || 0), 0) - ((st().bases || {})[ts.join()] || 0), n],
  all: (...subs) => { let a = 0, b = 0; for (const [k, ...x] of subs) { const r = NEED[k](...x); a += Math.min(r[0], r[1]); b += r[1]; } return [a, b]; },
  count: (ts, n) => [G.S.b.filter(b => ts.includes(b.t)).length, n], beds: n => [G.bedsFree(), n], platz: n => [bedsNow(), n],
  jobless: n => { const j = G.S.people.filter(p => p.role === 'erwachsen' && !p.job).length; return [j <= n ? 1 : 0, 1]; },
  any: (...alts) => { let best = [0, 1]; for (const [k, ...a] of alts) { const r = NEED[k](...a); if (r[0] / r[1] > best[0] / best[1]) best = r; } return best; },
  open: tp => [G.S.b.some(b => b.t === tp && !b.closed && b.betrieb !== 'leer' && b.staff > 0) ? 1 : 0, 1], herz: n => [Math.round(G.S.herz), n], stage: n => [G.S.stage, n], pop: n => [G.S.people.length, n],
};
const bedsNow = () => G.S.b.reduce((s, b) => { const c = b.closed ? 0 : (SIM.DB(b).cap || 0); return c ? s + Math.max(0, c - G.S.people.filter(p => p.home === b.id).length) : s; }, 0);   // freie Betten in allen Wohnhäusern
const capNow = () => G.S.b.reduce((s, b) => s + (b.closed ? 0 : (SIM.DB(b).cap || 0)), 0);
const cur = () => G.S.flags.free ? null : quests[st().i] || null;
function hint(q) {
  q = q || cur(); if (!q) return ''; const S0 = G.S, k = q.need[0], [a, b] = progress(q);
  if (q.id === 'markt') { const n = G.nextStage; if (!n) return ''; return tx(L('{p}/{P} Einwohner · {a}/{A} Ansehen{f} – hilft: mehr Häuser, Park, Fest', '{p}/{P} residents · {a}/{A} renown{f} – helps: more homes, park, festival')).replace('{p}', n.popNow).replace('{P}', n.pop).replace('{a}', n.ansehenNow).replace('{A}', n.ansehen).replace('{f}', n.fest ? '' : tx(L(' · Fest fehlt', ' · festival missing'))); }
  if (q.id === 'baeckerei') { const bk = S0.b.find(x => x.t === 'baeckerei'); return !bk ? tx(L('Baue eine Bäckerei.', 'Build a bakery.')) : bk.closed ? tx(L('Tippe die Bäckerei an: herrichten (500 G).', 'Tap the bakery: restore it (500 G).')) : bk.betrieb === 'leer' && !G.freeUnits() ? tx(L('Für den Bäcker brauchst du eine freie Wohnung – baue eine Hütte. (Oder Bäckerei antippen → Stadtbetrieb.)', 'The baker needs a free home – build a cabin. (Or tap the bakery → town business.)')) : bk.betrieb === 'leer' ? tx(L('Pächter fehlt: Zuzügler mit Laden-Wunsch aufnehmen oder Bäckerei antippen → Stadtbetrieb.', 'No tenant yet: welcome a newcomer who wants a shop, or tap the bakery → town business.')) : !bk.staff ? (G.freeUnits() ? tx(L('Es fehlen Arbeitskräfte: nimm Zuzügler auf.', 'No workers yet: welcome newcomers.')) : tx(L('Es fehlen Arbeitskräfte – und Platz für sie: baue ein Wohnhaus.', 'No workers yet – and no room for them: build a home.'))) : ''; }
  if (q.id === 'wohnen') return t('s_q_platz', { a: a, b: b });
  if (q.id === 'ankunft') { const p = G.S.flags.showP && SIM.personById(G.S.flags.showP); return p ? tx(L('Tippe {n} an – der gelbe Pfeil zeigt, wo.', 'Tap {n} – the yellow arrow shows where.')).replace('{n}', p.first) : ''; }
  if (q.id === 'bilanz') { const r = st().bilAt ? Math.max(1, Math.ceil((st().bilAt - G.S.day - G.S.time) * 5)) : 0; return r ? tx(L('noch etwa {n} Spielminuten', 'about {n} game minutes left')).replace('{n}', r) : ''; }
  if (q.id === 'arbeit') return tx(L('{n} Leute suchen Arbeit.', '{n} people are looking for work.')).replace('{n}', S0.people.filter(p => p.role === 'erwachsen' && !p.job).length);
  if (q.id === 'zuzug') return S0.queue.length ? (G.arrivalStats({}).sel.fit || !G.arrivalsOpen && !G.arrivalsWaiting ? '' : tx(L('Kein Haus frei: baue ein Wohnhaus.', 'No free home: build one.'))) : tx(L('Gerade wartet niemand – morgen früh kommt jemand.', 'Nobody is waiting right now – someone will come tomorrow morning.'));
  if (q.id === 'fest') return S0.gold < 300 ? tx(L('Es fehlen noch {n}\u00a0G.', '{n}\u00a0G short.')).replace('{n}', Math.ceil(300 - S0.gold)) : tx(L('Rathaus antippen, zwischen 9 und 18 Uhr.', 'Tap the town hall between 9 am and 6 pm.'));
  if (q.id === 'herz') return tx(L('{p}/20 Einwohner · Herz {n}/62 % – hilft: Wünsche erfüllen, Park, Arbeit', '{p}/20 residents · heart {n}/62 % – helps: grant wishes, park, jobs')).replace('{n}', Math.round(G.S.herz)).replace('{p}', G.S.people.length);
  return b > 1 ? a + ' / ' + b : '';
}
function progress(q) { q = q || cur(); if (!q) return [1, 1]; const [k, ...a] = q.need; const r = NEED[k](...a); return [Math.min(r[0], r[1]), r[1]]; }
// Dialog-Warteschlange: immer nur ein Fenster; solange es offen ist, steht die Spielzeit
const queue = []; let showing = null, pumpT = 0;
function say(d) { queue.push(d); pump(); }
function pump() {
  if (showing || !queue.length) return;
  if ((!queue[0].choices || queue[0].auto) && uiBusy() && (queue[0]._w = (queue[0]._w || 0) + 1) < 1200) { clearTimeout(pumpT); pumpT = setTimeout(pump, 500); return; }   // erst zeigen, wenn Baumodus/Tafel zu ist
  const d = showing = queue.shift(); let closed = false;
  const fin = r => { if (closed) return; closed = true; showing = null; G.dialogOpen = false; clearTimeout(tm); const cb = d.after; if (r != null && d.choices && typeof r !== 'object') { const c = d.choices[r] || d.choices.find(x => x.id === r); if (c && !c._ran) c.fn(); } cb && cb(); setTimeout(pump, 250); };
  for (const c of d.choices || []) { const f = c.run; c._ran = 0; c.fn = c.onPick = c.action = c.cb = () => { if (c._ran) return; c._ran = 1; try { f && f(); } finally { fin(); } }; c.text = c.label; }
  d.onClose = d.onDone = d.done = d.close = fin; G.dialogOpen = true;
  let tm = 0; const hasL = G.S && false;
  try { let r; if (window.ui && typeof ui.dialog === 'function') r = ui.dialog(d); else { G.emit('dialog', d); } if (r && typeof r.then === 'function') r.then(fin, fin); } catch (e) { console.error(e); fin(); }
  // Sicherheitsnetz: meldet das Fenster nie „zu“, geht es nach großzügiger Lesezeit weiter
  tm = setTimeout(() => { if (!closed && !document.querySelector('.dlg-open,[data-dialog-open],#dlg:not([hidden]),#dialog:not([hidden])')) fin(); }, 20000 + (d.lines || []).join('').length * 90);
}
function dialog(who, lines, o) { const w = whoOf(who); say(Object.assign({ who: w.who, portraitLook: w.portraitLook, ghost: !!w.ghost, lines: lines.map(l => fill(tx(l), o && o.p)), mood: (o && o.mood) || 'nett' }, o || {})); }
// Briefe, die keine Antwort sofort brauchen, landen im Rathaus-Postfach (nie mitten in einer Aufgabe stören)
const POSTED = { licht: 'info', rat: 'info', bilanz: 'info', pacht: 'info', wilma: 'story', druck: 'antrag' };
function letter(id, p, extra) { window.SND && SND.play('brief'); const Lt = LETTERS[id], w = whoOf(Lt.who); const lines = Lt.lines.map(l => fill(tx(l), p));
  if (POSTED[id]) { G.post.add({ kind: POSTED[id], letter: id, who: w.who, title: lines[0], lines, mood: Lt.mood, key: Lt.who, pid: extra && extra.pid, help: id === 'druck' ? 1 : 0, balance: extra && extra.balance ? 1 : 0 }); return; } G.S.letters.push({ id, day: G.S.day, who: w.who, lines }); if (G.S.letters.length > 20) G.S.letters.shift(); say(Object.assign({ who: w.who, portraitLook: w.portraitLook, lines, mood: Lt.mood, letter: Lt.who !== R && Lt.who !== 'wilma', ghost: !!w.ghost }, extra || {})); }
function intro(q) { if (st().intro[q.id]) return; st().intro[q.id] = 1; if (q.id === 'felder' && !G.S.flags.hofHilfe) { G.S.flags.hofHilfe = 1; G.S.gold += 1500; const Ld = G.S.ledger; Ld.today.s_l_foerder = (Ld.today.s_l_foerder || 0) + 1500; Ld.month.s_l_foerder = (Ld.month.s_l_foerder || 0) + 1500; } if (q.id === 'zuzug' && !G.arrivalStats({}).sel.fit) { for (let k = 0; k < 10; k++) { const a = G.debug.newApplicant(); if (G.arrivalStats({}).sel.fit) break; G.rejectImmigrant(a.id, true); } } /* der erste Zuzügler passt sicher in ein altes Haus */ if (q.id === 'wohnen') st().capBase = capNow(); if (q.id === 'bilanz') st().bilAt = G.S.day + G.S.time + 0.9; if (q.id === 'ankunft') showNewcomer(); st().bases = {}; if (q.id !== 'wohnen' && q.id !== 'sicherheit') (function scan(n) { if (!Array.isArray(n)) return; if (n[0] === 'built') st().bases[n[1].join()] = n[1].reduce((s, k) => s + (G.S.stat['built_' + k] || 0), 0); else for (const x of n) scan(x); })(q.need); dialog(R, q.intro, { mood: q.mood, quest: { id: q.id, title: tx(q.title), goal: tx(q.goal) } }); G.emit('event', { type: 'quest', q }); }
let busyN = 0;
const uiBusy = () => { const sh = document.getElementById('sheet'); return !!(window.REGIE && REGIE.busy) || !!(G.ghost || G.tool) || !!document.getElementById('sfb-panel') || !!(sh && !sh.hidden) || !!document.querySelector('.k-open,[data-open="1"],.fd-card,#gb-card'); };
function update() {
  const s = st(), q = cur(); if (!q) return;
  if (G.S.flags.arrival) return;
  if (!s.intro[q.id]) { if (!showing) intro(q); return; }
  q.base = s.base || 0;
  const [a, b] = progress(q); if (a < b) return;
  window.SND && (s.i + 1 >= quests.length ? SND.jingle('kapitel', 'aufgabe') : SND.jingle('aufgabe', 'aufgabe'));   /* letzte Aufgabe = Kapitel-Ende */
  if (q.id === 'rathaus') G.releaseRosie();
  if (q.id === 'ankunft') { const p = SIM.personById(G.S.flags.showP); if (p && p.act && p.act.type === 'warten') p.act = { type: 'frei', until: 0 }; G.S.flags.showP = 0; }
  s.done[q.id] = 1; G.S.goals[q.id] = 1; s.i++; s.base = 0;
  if (q.gold) { G.S.gold += q.gold; const Ld = G.S.ledger; Ld.today.s_l_foerder = (Ld.today.s_l_foerder || 0) + q.gold; Ld.month.s_l_foerder = (Ld.month.s_l_foerder || 0) + q.gold; }
  if (q.ansehen) G.debug.fame(q.ansehen, 'quest');
  window.ui && ui.toast && ui.toast(t('s_q_done', { q: tx(q.title) }) + (q.gold ? ' · ' + t('s_q_reward', { g: q.gold }) : '')); SIM.sfx('star');
  dialog(R, q.outro, { mood: 'lachen', questDone: { id: q.id, title: tx(q.title), gold: q.gold }, after: s.i >= quests.length ? () => setTimeout(chapterEnd, 400) : undefined }); G.emit('event', { type: 'questDone', q });
  // Bäckerei hergerichtet → am nächsten Morgen kommt eine Bäckerin mit Erspartem (Unternehmerin in der Schlange)
}
const tutorial = () => !G.S.flags.free && !st().done.zuzug;
// ---------- Wilma-Mission (Ende Kapitel 1): Was sucht Wilma? ----------
const WM = {
  title: L('Was sucht Wilma?', 'What is Wilma looking for?'),
  goals: [L('Tippe Wilma an, wenn sie nachts erscheint (ab 22:30 am Friedhof).', 'Tap Wilma when she appears at night (from 10:30 pm by the graveyard).'), L('Stelle eine Laterne neben die Bushaltestelle (Bauen → Deko).', 'Place a street lamp next to the bus stop (Build → Decor).'), L('Schau nachts bei der Laterne an der Bushaltestelle vorbei.', 'Drop by the lamp at the bus stop at night.')],
  start: [L('Diese Wilma lässt mir keine Ruhe. Jede Nacht derselbe Weg: altes Hotel, Friedhof, Haltestelle. Sie sucht doch etwas! Tippe sie an, wenn du sie siehst – vielleicht verrät sie es dir.', 'This Wilma won\u2019t leave my mind. The same walk every night: old hotel, graveyard, bus stop. She\u2019s looking for something! Tap her when you see her – perhaps she\u2019ll tell you.')],
  told: [L('… Der Abendzug. Er müsste längst da sein.', '… The evening train. It should have arrived long ago.'), L('Früher brannte am Bahnsteig eine Laterne. Daran habe ich den Weg erkannt. Wo heute der Bus hält … dort war mein Bahnsteig.', 'There used to be a lamp burning on the platform. That is how I knew the way. Where the bus stops today … that was my platform.'), L('Jetzt reicht kein Licht mehr bis dorthin. Ich finde nicht mehr hin.', 'Now no light reaches that far. I cannot find my way there any more.')],
  rosieLamp: [L('Die alte Bahnsteig-Laterne! Die steht seit Jahrzehnten nicht mehr. Stell doch eine neue Laterne neben die Bushaltestelle – vielleicht findet Wilma dann ihren Weg.', 'The old platform lamp! It\u2019s been gone for decades. Why not put a new lamp next to the bus stop – perhaps Wilma will find her way then.')],
  waiting: [L('… Es ist noch so dunkel am Bahnsteig.', '… It is still so dark on the platform.')],
  lit: [L('Da brennt sie wieder! Schau heute Nacht an der Haltestelle vorbei. Ich hab so ein Gefühl …', 'There it burns again! Drop by the stop tonight. I have a feeling …')],
  thanks: [L('Ein kleines Licht … Für heute Nacht reicht es. Danke, {name} … Jetzt finde ich die Bank, ohne mich zu verirren.', 'A small light … It will do for tonight. Thank you, {name} … Now I can find the bench without losing my way.'), L('Zu meiner Zeit gab es hier keinen Nebel …', 'In my day there was no fog here …')],
  done: L('Wilma hat jetzt ein kleines Licht zum Warten. +15 Ansehen, das Herz des Tals wird wärmer.', 'Wilma now has a small light to wait by. +15 renown, the Heart of the Valley grows warmer.'),
  rosieEnd: [L('Sie hat recht. Als ich ein Mädchen war, schien hier die Sonne.', 'She\u2019s right. When I was a girl, the sun shone here.'), L('Der Nebel kam vor sechzehn Jahren, in einer einzigen Nacht. Warum er blieb, weiß bis heute keiner. Das müssen wir herausfinden.', 'The fog came sixteen years ago, in a single night. Why it stayed, nobody knows to this day. We must get to the bottom of this.')],
};
const lampSpot = () => { const bs = G.S.b.find(b => b.t === 'bushalt'); if (!bs) return null; const l = G.S.b.filter(b => b.t === 'lamp' && Math.abs(b.x - bs.x) + Math.abs(b.y - bs.y) <= 4).sort((a, b) => b.id - a.id)[0]; return l ? [l.x * 16 + 8, l.y * 16 + 14] : null; };
const night = () => { const h = G.S.time * 24; return h >= 22 || h < 3; };
let wmBusy = 0;
function wmReward() { const F = G.S.flags; if (F.wm === 4) return; F.wm = 4; G.debug.fame(15, 'wilma'); G.addHerz(5); G.debug.stat('wilmaLight'); ui.toast && ui.toast(tx(WM.done)); window.SND && SND.play('aufgabe'); dialog(R, WM.rosieEnd, { mood: 'idee' }); wmBusy = 0; }
function wmFinale(direct) {
  const F = G.S.flags, sp = lampSpot(); if (F.wm !== 3 || !sp || wmBusy) return; const w = G.wilmaAt(sp[0], sp[1] - 4, 60);
  if (!direct && window.REGIE && REGIE.enabled) {
    wmBusy = 1; const W = () => G.wilma || { x: sp[0], y: sp[1] }, z = Math.min(6, Math.max(G.cine.get().z + 1.5, 4));
    const ok = REGIE.request('wilma2', () => [['music', 'musik_spuk'], ['camTo', sp[0], sp[1] - 6, z, 2.4], ['sfx', 'geist'], ['text', WM.thanks[0], 4.2], ['follow', W, 2.5], ['text', WM.thanks[1], 3.6], ['wait', 0.6], ['back', 2]], { valid: () => G.S.flags.wm === 3 && night(), done: wmReward });
    if (!ok) wmBusy = 0; setTimeout(() => { if (G.S.flags.wm === 3 && !REGIE.busy && !REGIE.pending) wmBusy = 0; }, 65000); return;
  }
  dialog('wilma', WM.thanks, { mood: 'angst' }); wmReward();
}
function wmSlow() {
  const F = G.S.flags, S0 = G.S; if (tutorial() || F.wm === 4) return;
  if (!F.wm && (F.wilma === true || F.regie_wilma) && !(window.REGIE && REGIE.busy)) { F.wm = 1; dialog(R, WM.start, { mood: 'idee' }); return; }
  if (F.wm === 1 && night() && !G.wilma && S0.wilmaDay !== S0.day && S0.time * 24 >= 22.5) G.debug.spawnWilma();          // sie kommt jetzt jede Nacht
  if (F.wm === 2 && lampSpot() && F.wmLamp) { F.wm = 3; dialog(R, WM.lit, { mood: 'lachen' }); return; }
  if (F.wm === 3 && night()) { const sp = lampSpot(); if (!sp) { F.wm = 2; F.wmLamp = 0; return; } if (!G.wilma) G.wilmaAt(sp[0], sp[1] - 4, 60); const c = G.cine.get(); if (Math.abs(c.x - sp[0]) + Math.abs(c.y - sp[1]) < 170) wmFinale(false); }
}
G.on('event', e => { if (e.type === 'built' && e.b && e.b.t === 'lamp' && G.S.flags.wm === 2) { const bs = G.S.b.find(b => b.t === 'bushalt'); if (bs && Math.abs(e.b.x - bs.x) + Math.abs(e.b.y - bs.y) <= 4) G.S.flags.wmLamp = 1; else ui.toast && ui.toast(tx(L('Schön – aber Wilma braucht das Licht direkt an der Bushaltestelle.', 'Nice – but Wilma needs the light right at the bus stop.'))); } });
function slow() { // kleine Auslöser, 1× pro Sekunde über update() hinaus
  const F = G.S.flags, S0 = G.S;
  if (F.reno_baeckerei && !F.baker) { F.baker = 1; G.debug.leaseDay(true); if (S0.b.some(b => b.t === 'baeckerei' && b.betrieb === 'leer')) G.debug.newApplicant('laden'); }
  flickSlow();
  { const q = cur(); if (q && q.id === 'ankunft') { showNewcomer(); camToNewcomer(); } if (q && q.id === 'bilanz' && !S0.stat.months && st().bilAt && S0.day + S0.time >= st().bilAt && SIM.endMonth) SIM.endMonth(true); }
  if (!F.legende) { if (F.herz0 == null) F.herz0 = S0.herz; else if (S0.herz >= F.herz0 + 1.5 && !showing && !F.arrival) { F.legende = 1; dialog(R, LEGENDE, { mood: 'idee' }); window.LERN && LERN.see('herz'); } else if (S0.herz < F.herz0) F.herz0 = S0.herz; }
  if (F.foerderKiste == null && !showing && !F.arrival && !(window.REGIE && REGIE.busy) && !(window.ui && ui.open)) {   // alter Spielstand (vor 10.000-G-Start): einmal Nachzahlung
    F.foerderKiste = 2; S0.gold += 7800; { const Ld = S0.ledger; Ld.today.s_l_foerder = (Ld.today.s_l_foerder || 0) + 7800; Ld.month.s_l_foerder = (Ld.month.s_l_foerder || 0) + 7800; } window.SND && SND.play && SND.play('geld');   // Geld sofort gutschreiben – auch wenn der Dialog weggetippt wird
    dialog(R, [L('Stell dir vor, {name}: Das Land hat uns nachträglich Fördergeld geschickt! 7.800 G liegen jetzt in der Stadtkasse.', 'Imagine, {name}: the state has sent us extra grant money after all! 7,800 G are now in the town coffers.')], { mood: 'lachen', choices: [{ id: 'kiste', label: tx(L('Danke, Rosie!', 'Thanks, Rosie!')), run() { } }] }); }
  if (tutorial()) return;
  wmSlow();
  if (!F.rat && S0.day >= 1 && S0.time > 0.27 && S0.time < 0.45) { F.rat = 1; S0.gold += 600; const Ld = S0.ledger; Ld.today.s_l_foerder = (Ld.today.s_l_foerder || 0) + 600; Ld.month.s_l_foerder = (Ld.month.s_l_foerder || 0) + 600; letter('rat'); }
  if (!F.licht && S0.day >= 2 && S0.time > 0.3 && S0.time < 0.5) { F.licht = 1; letter('licht'); }
  if (F.wilma && F.wilma !== true && S0.day >= F.wilma && S0.time > 0.3 && S0.time < 0.6) { const p = SIM.personById(F.wilmaWho); F.wilma = true; letter('wilma', { n: p ? p.first : t('s_jemand') }); }
}
// ---------- Ankunft im Spiel (Abschnitt 17): Bus fährt vor, Rosie wartet an der Haltestelle – keine zweite Begrüßung ----------
function arrivalScript() { const bs = G.S.b.find(b => b.t === 'bushalt'), rh = G.S.b.find(b => b.t === 'rathaus'); if (!bs) return [['wait', 0.1]]; const z = Math.min(5, Math.max(G.cine.get().z + 1, 3.5));
  return [['camTo', bs.x * 16 + 8, bs.y * 16 + 4, z, 0.2], ['sfx', 'bus_regie'], ['text', L('Fogwick, Endstation. Rosie wartet schon – mit Kuchen.', 'Fogwick, last stop. Rosie is already waiting – with cake.'), 3.4], ['camTo', (rh.x + 1.5) * 16, (rh.y + 1.5) * 16, z, 2.2], ['text', L('Das alte Rathaus. Hier fängt alles an.', 'The old town hall. This is where it all begins.'), 2.6], ['back', 1.4]]; }
// Rathaus herrichten: sichtbare Verwandlung – Kamera hin, Funken und Staub, Musik-Schwung
function renoShow(b) { if (!window.REGIE || !REGIE.enabled) return false; const x = (b.x + 1.5) * 16, y = (b.y + 1.5) * 16, z = Math.min(6, Math.max(G.cine.get().z + 1.5, 4)), burst = n => { for (let i = 0; i < n; i++) SIM.addP('spark', x + (Math.random() - 0.5) * 50, y + (Math.random() - 0.5) * 40, { z: 6 + Math.random() * 40, vx: (Math.random() - 0.5) * 70, vy: (Math.random() - 0.5) * 30, vz: 20 + Math.random() * 60, life: 1.1, col: ['#ffd27a', '#ffefc2', '#ffffff', '#a6f0a0'][i % 4] }); };
  return REGIE.play([['camTo', x, y, z, 1.4], ['sfx', 'bauen'], ['call', () => burst(24)], ['wait', 0.5], ['sfx', 'aufwerten'], ['call', () => { burst(40); window.SND && SND.jingle && SND.jingle('aufgabe', 'aufgabe'); }], ['text', L('Hämmern, Pinseln, frische Farbe – das Rathaus erwacht!', 'Hammering, painting, fresh colour – the town hall wakes up!'), 2.8], ['call', () => burst(30)], ['back', 1.6]], { done: () => { G.S.flags.arrival = 0; } }); }
G.on('event', e => { if (e.type === 'busIn' && e.cam && window.REGIE && REGIE.enabled && !REGIE.busy) { const sc = REGIE.MOMENTS.bus(); if (sc && REGIE.play(sc, { live: 1 })) G.S.flags.busCam = (G.S.flags.busCam || 0) + 1; } });
G.on('event', e => { if (e.type === 'renovated' && e.b && e.b.t === 'rathaus' && window.REGIE && REGIE.enabled) { G.S.flags.arrival = 1; setTimeout(() => { if (!renoShow(e.b)) G.S.flags.arrival = 0; }, 450); setTimeout(() => { G.S.flags.arrival = 0; }, 12000); } });
// Legende „Herz des Tals“: erst, wenn die Herz-Anzeige zum ersten Mal spürbar steigt
const LEGENDE = [L('Spürst du das, {name}? Das Herz oben ist gerade gestiegen.', 'Can you feel it, {name}? The heart up there just rose.'), L('Im Tal sagt man: „Der Nebel hebt sich, wenn das Herz des Tals wieder schlägt.“ Ich glaube fest daran.', 'Folk in the valley say: “The fog will lift when the heart of the valley beats again.” I truly believe it.')];
// Erste Nacht: Wilmas Laterne flackert kurz an der Haltestelle (kleines Rätsel, kein Dialog)
function flickSlow() { const F = G.S.flags, S0 = G.S, h = S0.time * 24, bs = S0.b.find(b => b.t === 'bushalt'); if (!bs) return;
  if (!F.flick && S0.day <= 3 && h >= 21.3 && h < 23.5 && !(window.REGIE && REGIE.busy)) { F.flick = 1; window.FLICK = { x: bs.x * 16 + 8, y: bs.y * 16 + 6, t0: performance.now(), until: performance.now() + 25000 }; window.ui && ui.toast && ui.toast(t('s_lamp_flick')); window.SND && SND.play('geist'); window.LERN && LERN.see('nacht'); }
  if (window.FLICK && performance.now() > FLICK.until) window.FLICK = null; }
// Zuzügler für „Wer ist da eingezogen?“: bleibt draußen vor seinem Haus stehen, bis man ihn antippt (gelber Pfeil im Bild)
function showNewcomer() { const F = G.S.flags, q = cur(); if (!q || q.id !== 'ankunft') return; let p = F.showP && SIM.personById(F.showP);
  if (!p) { p = G.S.people.filter(x => x.key !== 'rosi' && x.key !== 'ida' && x.home && x.age >= 6).sort((a, b) => b.id - a.id)[0]; if (!p) return; F.showP = p.id; }
  if (!F.showCam) F.showCam = 1;
  if (p.st === 'walk' || (p.st === 'out' && p.act && p.act.type === 'warten')) return; const h = SIM.bOf(p.home); if (!h) return;
  if (p.loc) { const lb = SIM.bOf(p.loc); if (lb) lb.inside = lb.inside.filter(i => i !== p.id); } const sp = SIM.standSpot(h, 1); p.st = 'out'; p.loc = 0; p.x = sp[0]; p.y = sp[1]; p.path = []; p.act = { type: 'warten', until: 1e9 }; }
// Kamera fährt sanft zum Zuzügler – nur wenn der Spieler gerade nichts macht (kein Bau-Schatten, kein Fenster, kein Dialog)
function camToNewcomer() { const F = G.S.flags, p = F.showCam === 1 && SIM.personById(F.showP); if (!p || showing || queue.length || G.ghost || G.tool || (window.ui && ui.open) || (window.REGIE && REGIE.busy) || document.getElementById('sfb-panel')) return; F.showCam = 2;
  const a = G.cine.get(), x0 = a.x, y0 = a.y, t0 = performance.now(), D = 1100; const st2 = () => { const k = Math.min(1, (performance.now() - t0) / D), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; if (G.ghost || G.tool) return; G.focus(x0 + (p.x - x0) * e, y0 + (p.y - 10 - y0) * e); if (k < 1) requestAnimationFrame(st2); }; requestAnimationFrame(st2); }
// Kapitel-Ende: Abschluss-Karte, danach startet die Wilma-Mission (Wilma kommt in der nächsten Nacht)
function chapterEnd() { const S0 = G.S, F = S0.flags; if (F.kapEnd) return; if (showing || queue.length || (window.REGIE && REGIE.busy)) return void setTimeout(chapterEnd, 600); F.kapEnd = 1;
  const row = (k, v) => '<div><span>' + k + '</span><b>' + v + '</b></div>';
  ui._sheet('kend', '<div class="body kend"><h2>' + tx(L('Gut gemacht, {name}!', 'Well done, {name}!')) + '<small style="display:block;font-size:17px">' + tx(L('Kapitel 1 geschafft', 'Chapter 1 complete')) + '</small>' + '</h2><p class="mut">' + tx(L('Fogwick ist wieder ein Markt. Der Nebel ist dünner geworden.', 'Fogwick is a market town again. The fog has grown thinner.')) + '</p><div class="kstats">' + row(tx(L('Einwohner', 'Residents')), S0.people.length) + row(tx(L('Ansehen', 'Renown')), Math.round(S0.ansehen)) + row(tx(L('Herz des Tals', 'Heart of the Valley')), Math.round(S0.herz) + ' %') + row(tx(L('Spieltage', 'Days played')), S0.day + 1) + '</div><div class="row"><button id="kendok" class="pri">' + tx(L('Weiter', 'Continue')) + '</button></div></div>', null, 'kfit kendc');
  window.SND && SND.jingle && SND.jingle('kapitel', 'aufgabe');
  document.getElementById('kendok').onclick = () => ui.close();
  if (!F.wm) { F.wm = 1; dialog(R, WM.start, { mood: 'idee' }); }
  // Brücke zu Kapitel 2: Rosie stellt das Aufgabenbrett vor, 3 erste Aufträge (Gebiet erweitern nur, wenn es die Funktion gibt)
  if (window.BRETT) { BRETT.start(['gebiet', 'pop', 'laeden', 'baeume']); dialog(R, [L('Und noch etwas, {name}: Ab jetzt hängen im Rathaus Aufträge an meinem Brett – immer drei. Ist einer erledigt, hänge ich einen neuen auf.', 'One more thing, {name}: from now on there are tasks on my board at the town hall – always three. When one is done, I pin up a new one.'), L('Und schau gleich ins Postfach – ich habe dir etwas geschrieben.', 'And check the mailbox soon – I\u2019ve written you something.')], { mood: 'lachen' }); } }   // Rosies Wilma-Auftrag erscheint, sobald die Karte zu ist (egal ob „Weiter“ oder ×)
// ======================================================================================================
// ---------- Kapitel 2 „Das Licht in der Sternwarte“ (Texte: js/i18n-k2.js → window.K2TXT) ----------
// Speicher: S.story.k2 = { i, done, intro, spur:{fall:{id:1}}, fall:{fall:1}, … } · S.flags.kapitel = 2 · Gebäude bahnsteig/sternwarte (4 Stufen, Grafik js/art-k2.js)
const K2T = window.K2TXT || { Q: {}, FALL: {}, names: {}, misc: {}, letters: {}, tafel: {}, brief: {} };
const MOODK2 = { verlegen: 'naja', muede: 'wolke', stolz: 'lachen' };
const LOOKK2 = {
  quill: { body: 'slim', skin: 's1', hair: { style: 'seitenscheitel', color: 'grau' }, face: { shape: 'schmal', detail: 'brauen' }, glasses: 'rund:gold', top: 'hemd_krawatte:weiss:weinrot', jacket: 'blazer:navy', jAlways: true, bottom: 'stoffhose:anthrazit', shoes: 'halbschuhe:schwarz', accessory: ['uhr'], sex: 'm' },
  otto: { body: 'stout', skin: 's2', hair: { style: 'kurz', color: 'grau' }, face: { shape: 'kantig', detail: 'schnauzer' }, top: 'hemd_krawatte:himmel:navy', jacket: 'uniform:polizei', jAlways: true, bottom: 'stoffhose:polizei', shoes: 'halbschuhe:schwarz', head: 'polizeimuetze:polizei', sex: 'm' },
  alma: { body: 'round', skin: 's2', hair: { style: 'dauerwelle', color: 'weiss' }, face: { shape: 'rund', detail: 'lachfalten', lashes: true }, glasses: 'gross:dunkelbraun', age: 71, top: 'bluse:flieder:weiss', bottom: 'rock:navy', shoes: 'halbschuhe:schwarz', accessory: ['halstuch'], tights: 'beige', sex: 'f' },
  hugo: { body: 'stout', skin: 's3', hair: { style: 'halbglatze', color: 'grau' }, face: { shape: 'kantig', detail: 'schnauzer' }, top: 'karohemd:rot', bottom: 'latzhose:jeans', shoes: 'gummistiefel:dunkelgruen', head: 'strohhut:gelb:rot', sex: 'm' },
  ida: { body: 'slim', skin: 's2', hair: { style: 'pferdeschwanz', color: 'braun', accent: 'koralle' }, face: { shape: 'oval', detail: 'sommersprossen', lashes: true }, top: 'bluse:weiss:koralle', bottom: 'rock:navy', shoes: 'halbschuhe:braun', sex: 'f' },
  milo: { body: 'slim', skin: 's1', hair: { style: 'seitenscheitel', color: 'hellbraun' }, face: { shape: 'schmal' }, glasses: 'rund:dunkelbraun', top: 'strickpulli:senf', bottom: 'stoffhose:braun', shoes: 'halbschuhe:braun', sex: 'm' },
  vesper: { body: 'slim', skin: 's1', hair: { style: 'toupiert', color: 'schwarz' }, face: { shape: 'schmal', lashes: true }, top: 'samtkleid:violett:schwarz', shoes: 'stiefel:schwarz', accessory: ['kreuzkette'], tights: 'schwarz', makeup: 'violett', sex: 'f' },
  kind: { body: 'slim', skin: 's2', hair: { style: 'zoepfe', color: 'blond', accent: 'rot' }, face: { shape: 'rund', detail: 'sommersprossen', lashes: true }, top: 'ringel:rot:weiss', bottom: 'rock:navy', shoes: 'turnschuhe:weiss:rot', sex: 'f', age: 8 },
};
const k2 = () => { const s = st(); if (!s.k2) s.k2 = { i: 0, done: {}, intro: {}, spur: {}, fall: {}, seen: {} }; return s.k2; };
const k2who = key => { if (key === 'quill' || key === 'otto') return { who: K2T.names[key], portraitLook: LOOKK2[key] }; if (key === 'kind') return { who: tx(K2T.names.kind), portraitLook: LOOKK2.kind };
  if (key === 'alle') return { who: tx(K2T.names.alle), portraitLook: null }; if (key === 'henry') return { who: tx(K2T.names.henry), portraitLook: null }; if (key === 'info') return { who: tx(K2T.names.info), portraitLook: null }; const mm = mains.find(x => x.key === key); if (mm && !main(key) && key !== R) return { who: mm.first + ' ' + mm.last, portraitLook: mm.look || LOOKK2[key] || null }; return whoOf(key); };   // noch nicht zugezogen: eigener Name statt Rosie
// eine Folge von Sprecher-Blöcken {who, mood, lines} ins Dialog-Fenster; o.after nach dem letzten, o.choices am letzten
function k2say(seq, o) { o = o || {}; seq = [].concat(seq || []).filter(Boolean); seq.forEach((D, i) => { const w = k2who(D.who), last = i === seq.length - 1;
  say(Object.assign({ who: w.who, portraitLook: w.portraitLook, ghost: !!w.ghost, lines: D.lines.map(l => fill(tx(l), o.p)), mood: MOODK2[D.mood] || D.mood || 'nett', letter: D.who === 'henry' }, last && o.choices ? { choices: o.choices } : {}, last && o.after ? { after: o.after } : {}, o.auto ? { auto: 1 } : {})); }); }
const k2line = (who, l, mood) => k2say([{ who, mood: mood || 'nett', lines: [l] }]);
const gold2 = (g, key) => { if (!g) return; G.S.gold += g; const Ld = G.S.ledger; const k = key || 's_l_foerder'; Ld.today[k] = (Ld.today[k] || 0) + g; Ld.month[k] = (Ld.month[k] || 0) + g; };
// Bank-Gebäude: kommt vom Agenten „Wirtschaft“ (sim.js). Ohne Bank-Gebäude: Spar-Ziel.
const bankType = () => { const D = G.BDEF; try { if (window.BANK && (BANK.type || BANK.id) && D[BANK.type || BANK.id]) return BANK.type || BANK.id; } catch (e) { /* egal */ }
  for (const k of ['sparkasse', 'bankhaus', 'geldbank', 'bankfiliale', 'kreditbank', 'bank_geb', 'bankgebaeude', 'stadtbank', 'bank2']) if (D[k]) return k;
  return Object.keys(D).find(k => k !== 'bank' && (D[k].bankhaus || D[k].isBank || (/bank/.test(k) && !D[k].decor))) || null; };
const bankB = () => { const t = bankType(); return t ? G.S.b.find(b => b.t === t && !b.closed) : null; };
const STUFE2 = { 2: { pop: 50, ans: 150 }, 3: { pop: 80, ans: 180 }, 4: { pop: 130, ans: 220 } };   // Figuren im Tal + Ansehen (Leistung: Kleinstadt-Zahl hier anpassen)
Object.assign(NEED, {
  flagmin: (k, n) => [(+G.S.flags[k] || 0) >= n ? 1 : 0, 1],
  gebiet: id => [window.GEBIET && GEBIET.has && GEBIET.has(id) ? 1 : 0, 1],
  lvl: (tp, n) => [Math.max(0, ...G.S.b.filter(b => b.t === tp && !b.closed).map(b => b.lv || 1)) >= n ? 1 : 0, 1],
  fall: id => [k2().fall[id] ? 1 : 0, 1],
  fund: id => [window.FUND && FUND.has(id) ? 1 : 0, 1],
  ans: n => [Math.min(n, Math.round(G.S.ansehen)), n],
  gold: n => [Math.min(n, Math.round(G.S.gold)), n],
  stufe: n => NEED.all(['pop', STUFE2[n].pop], ['ans', STUFE2[n].ans]),
  bankb: () => bankType() ? [bankB() ? 1 : 0, 1] : NEED.gold(2000),
  bankset: () => [k2().bankSet || (G.S.stat.bankSet || 0) > (k2().bankSet0 || 0) || (k2().rate0 !== undefined && (G.S.bankRate || null) !== k2().rate0) ? 1 : 0, 1],
  founded: () => [k2().founded ? 1 : 0, 1],
  bahn: () => [k2().bahnNah ? 1 : 0, 1],
});
const Q2 = [
  { id: 'postfach', need: ['flagmin', 'kapitel', 2], gold: 300 },
  { id: 'bank', need: ['bankb'], gold: 800, ansehen: 8 },
  { id: 'zins', need: ['bankset'], gold: 200 },
  { id: 'gruender', need: ['founded'], gold: 500, ansehen: 5 },
  { id: 'gemeinde', need: ['stufe', 2], gold: 1000 },
  { id: 'wache', need: ['lvl', 'polizei', 2], gold: 400, ansehen: 5 },
  { id: 'fall1', need: ['fall', 'zwerge'], gold: 600, herz: 3 },
  { id: 'schule', need: ['all', ['count', ['schule'], 1], ['stufe', 3]], gold: 1200, ansehen: 8 },
  { id: 'fall2', need: ['fall', 'licht'], gold: 500, ansehen: 6 },
  { id: 'huegel', need: ['gebiet', 'huegel'], gold: 1000 },
  { id: 'sternwarte', need: ['flag', 'reno_sternwarte'], gold: 800, ansehen: 10 },
  { id: 'lampe', need: ['all', ['fund', 'linse'], ['flag', 'lamp_key'], ['flag', 'lamp_brenner']], gold: 600, herz: 4 },
  { id: 'bahnsteig', need: ['all', ['bahn'], ['flag', 'wm_henry']], gold: 500, herz: 5 },
  { id: 'fall3', need: ['fall', 'festkasse'], gold: 612 },
  { id: 'kleinstadt', need: ['all', ['stufe', 4], ['count', ['schule'], 1], ['bankb']], gold: 2000 },
  { id: 'stadtfest', need: ['all', ['stat', 'stadtfest', 1], ['flag', 'k2_finale']], gold: 1500, herz: 10 },
  { id: 'epilog', need: ['flag', 'k2_epilog'], gold: 500 },
];
const QT = id => K2T.Q[id] || {};
const k2on = () => (+G.S.flags.kapitel || 1) >= 2 && !!Q2[k2().i];
const k2cur = () => k2on() ? Q2[k2().i] : null;
const caseOf = qid => ({ fall1: 'zwerge', fall2: 'licht', fall3: 'festkasse' })[qid] || null;
const curCase = () => { const q = k2cur(); return q ? caseOf(q.id) : null; };
function k2goal(q) { const T = QT(q.id); return tx(q.id === 'bank' && !bankType() ? T.gAlt : T.g); }
// Wo/was je Aufgabe (eine klare Zeile; bei der Lampe je Teil mit Haken)
const HL = () => K2T.hilfe || {};
const linseN = () => Math.max(0, Math.min(2, ((G.S.flags.fundCut || {}).huegel || 0) - (k2().cut0 || 0)));
function k2wo(q) {
  const H = HL(), F = G.S.flags, K = k2(), id = q.id, x = k => tx(H[k] || '');
  if (id === 'postfach') return x('postfach'); if (id === 'bank') return bankType() ? x('bank') : x('bankAlt'); if (id === 'zins') return x('zins'); if (id === 'gruender') return x('gruender');
  if (id === 'gemeinde' || id === 'kleinstadt') return x('wachsen'); if (id === 'schule') return G.S.b.some(b => b.t === 'schule') ? x('wachsen') : x('schule');
  if (id === 'wache') return G.S.b.some(b => b.t === 'polizei') ? x('wache') : x('wacheBau'); if (caseOf(id)) return x('fall');
  if (id === 'huegel') return x('huegel'); if (id === 'sternwarte') return x('sternwarte');
  if (id === 'lampe') return [[window.FUND && FUND.has('linse'), x('linse').replace('{n}', window.FUND && FUND.has('linse') ? 2 : linseN())], [F.lamp_key, x('key')], [F.lamp_brenner, x('brenner')]].map(([ok, t2]) => (ok ? '✓ ' : '○ ') + t2).join(' · ');
  if (id === 'bahnsteig') return K.bahnNah ? x('bahnNacht') : x('bahnBau'); if (id === 'stadtfest') return G.S.stat.stadtfest ? x('festNacht') : x('fest'); if (id === 'epilog') return x('epilog');
  return '';
}
function k2hint(q) {
  const S0 = G.S, n = q.need, sto = k => tx(K2T.misc.stufe).replace('{p}', S0.people.length).replace('{P}', STUFE2[k].pop).replace('{a}', Math.round(S0.ansehen)).replace('{A}', STUFE2[k].ans);
  let pre = '';
  if (q.id === 'gemeinde') pre = sto(2); else if (q.id === 'schule') pre = sto(3); else if (q.id === 'kleinstadt') pre = sto(4);
  else if (q.id === 'huegel') { const a = window.GEBIET && GEBIET.AREAS && GEBIET.AREAS.find(x => x.id === 'huegel'); pre = a && S0.gold < a.cost ? tx(K2T.misc.gold).replace('{n}', Math.ceil(a.cost - S0.gold).toLocaleString(window.LANG === 'en' ? 'en' : 'de-AT')) : ''; }
  else if (caseOf(q.id)) pre = tx(K2T.tafel.spuren).replace('{n}', Object.keys(k2().spur[caseOf(q.id)] || {}).length);
  else if (n[0] === 'stat' || n[0] === 'pop') pre = progress(q).join(' / ');
  const wo = k2wo(q); return [pre, wo].filter(Boolean).join(' – ');
}
// ---------- Gebäude: Alter Bahnsteig (Deko) und Sternwarte (Hügel) – je 4 Stufen, Grundstück von Anfang an in Endgröße ----------
function k2defs() {
  const D = G.BDEF, mk = (k, d, lvs, au) => { if (D[k]) return; d.id = k; d.stufe = d.tier; d.house = 0; d.home = 0; d.appeal = d.fx.P; d.au = au; d.lg = [Math.round(au.reduce((s, e) => s + e[1], 0)), Math.max(...au.map(e => e[2]))];
    Object.defineProperties(d, { name: { get: () => t('s_b_' + k) }, desc: { get: () => t('s_d_' + k) }, unlock: { get: () => 0 }, locked: { get: () => false } });
    let prev = d; d.lvs = [d].concat(lvs.map((o, i) => { const e = Object.create(prev); Object.assign(e, o, { lv: i + 2, upCost: o.cost }); delete e.cost; e.cost = d.cost; e.house = 0; prev = e; return e; })); d.lv = 1; D[k] = d; };
  mk('bahnsteig', { w: 2, h: 1, cost: 350, tier: 0, cat: 'deco', decor: 1, fx: { P: 1.5, r: 3 } }, [{ cost: 250, fx: { P: 2, r: 4 } }, { cost: 400, fx: { P: 2.5, r: 5 } }, { cost: 650, fx: { P: 3, r: 6 } }], [['leben', 2, 3, 'bank'], ['laerm', -1, 1, 'treff']]);
  mk('sternwarte', { w: 3, h: 3, cost: 0, tier: 0, cat: 'special', decor: 1, fx: { P: 3, r: 5 } }, [{ cost: 900, fx: { P: 4, r: 6 } }, { cost: 1500, fx: { P: 5, r: 7 } }, { cost: 2400, fx: { P: 6, r: 8 } }], [['leben', 3, 5, 'bank'], ['gruen', 1, 3]]);
}
function k2menu() { const c = G.CATS.find(c => c.id === 'deco'); if (c && !c.items.includes('bahnsteig')) { c.items.push('bahnsteig'); if (!G.BORDER.includes('bahnsteig')) G.BORDER.push('bahnsteig'); } }
try { k2defs(); } catch (e) { console.warn('k2defs', e); }
// Zinssatz gewählt (Bank-Fenster von ui.js ruft SIM.setBankRate) → Aufgabe „Der richtige Zins“
if (window.SIM && SIM.setBankRate && !SIM.setBankRate._k2) { const o = SIM.setBankRate; SIM.setBankRate = function (r) { const v = o.apply(this, arguments); try { if (G.S && (+G.S.flags.kapitel || 1) >= 2) k2().bankSet = 1; } catch (e) { /* egal */ } return v; }; SIM.setBankRate._k2 = 1; }
const sternB = () => G.S.b.find(b => b.t === 'sternwarte');
const bCenter = b => { const d = SIM.DB(b); return [(b.x + d.w / 2) * 16, (b.y + d.h / 2) * 16]; };
function placeStern() {
  if (sternB() || !window.GEBIET || !GEBIET.has('huegel')) return sternB(); const a = GEBIET.AREAS.find(x => x.id === 'huegel'); if (!a) return null;
  const cand = []; for (let y = a.y0; y <= a.y1 - 2; y++) for (let x = a.x0; x <= a.x1 - 2; x++) cand.push([x, y]); const mx = (a.x0 + a.x1) / 2 - 1, my = a.y0 + 1; cand.sort((p, q) => Math.hypot(p[0] - mx, p[1] - my) - Math.hypot(q[0] - mx, q[1] - my));
  const g0 = G.S.gold, tst = window.ui && ui.toast, rot = SIM.rot; SIM.setRot(0); if (window.ui) ui.toast = () => { };
  try { for (const [x, y] of cand) if (SIM.canPlace('sternwarte', x, y) && G.place('sternwarte', x, y)) break; } catch (e) { console.warn('stern', e); } finally { if (window.ui) ui.toast = tst; SIM.setRot(rot); G.S.gold = g0; }
  const b = sternB(); if (b) { b.closed = G.S.flags.reno_sternwarte ? 0 : 1; b.v = G.S.flags.k2_finale ? 1 : 0; try { window.VIEW && VIEW.changed('b', b); } catch (e) { /* egal */ } } return b;
}
// ---------- Start: Brief im Rathaus-Postfach (auch alte Spielstände mit fertigem Kapitel 1, Freies Spiel ab Markt) ----------
function k2letter() { const F = G.S.flags; if (F.k2brief) return; const ch1 = !F.free && (st().done.markt || st().i >= quests.length), free = F.free && G.S.stage >= 1; if (!ch1 && !free) return; if (window.ui && ui.open === 'kend') return;
  F.k2brief = 1; window.SND && SND.play('brief'); const B = K2T.brief; G.post.add({ kind: 'story', k2start: 1, who: whoOf(R).who, key: R, title: tx(B.subj), lines: B.lines.map(l => tx(l)), mood: 'nett' }); window.ui && ui.toast && ui.toast(tx(B.subj)); }
function k2begin(it) { const F = G.S.flags; if (it) it.done = 1; if ((+F.kapitel || 1) >= 2) return; F.kapitel = 2; k2(); window.SND && SND.jingle && SND.jingle('kapitel', 'aufgabe'); }
// ---------- Ablauf ----------
function k2intro(q) {
  const K = k2(), T = QT(q.id), F = G.S.flags; K.intro[q.id] = 1; K.qDay = G.S.day;
  if (q.id === 'zins') { K.rate0 = G.S.bankRate || null; K.bankSet0 = G.S.stat.bankSet || 0; }
  if (q.id === 'gruender') return k2say(T.intro, { auto: 1, choices: T.choices.map((c, i) => ({ id: 'm' + i, label: tx(c), run: () => { K.miloDay = G.S.day + (i ? 1 : 0); k2say([T.answers[i]]); } })) });
  if (q.id === 'fall2' && !K.almaPost) { K.almaPost = 1; const sp = K2T.FALL.licht.spuren[1]; G.post.add({ kind: 'story', k2spur: 'licht.alma', who: k2who('alma').who, key: 'alma', title: tx(sp.t).slice(0, 60) + ' …', lines: [tx(sp.t), tx(sp.t2)], mood: 'idee' }); }
  if (q.id === 'lampe') K.cut0 = (G.S.flags.fundCut || {}).huegel || 0;
  if (q.id === 'bahnsteig') k2menu();
  if (q.id === 'huegel') { const a = window.GEBIET && GEBIET.AREAS.find(x => x.id === 'huegel'); k2say(T.intro, { auto: 1, after: () => { if (a && G.S.gold < a.cost && !K.quillHill) { K.quillHill = 1; k2say(T.quill, { auto: 1 }); window.ui && ui.toast && ui.toast(tx(T.tipp)); } } }); return; }
  if (T.intro) k2say(T.intro, { auto: 1 });
}
function k2done(q) {
  const K = k2(), T = QT(q.id), F = G.S.flags; K.done[q.id] = 1; K.i++; G.S.goals['k2_' + q.id] = 1;
  gold2(q.gold); if (q.ansehen) G.debug.fame(q.ansehen, 'quest'); if (q.herz) try { G.addHerz(q.herz); } catch (e) { /* egal */ }
  window.SND && SND.jingle && SND.jingle(K.i >= Q2.length ? 'kapitel' : 'aufgabe', 'aufgabe');
  window.ui && ui.toast && ui.toast(t('s_q_done', { q: tx(T.t) }) + (q.gold ? ' · ' + t('s_q_reward', { g: q.gold }) : '')); SIM.sfx('star');
  const after = () => { if (q.id === 'zins') window.ui && ui.toast && ui.toast(tx(T.tip)); if (q.id === 'wache') window.ui && ui.toast && ui.toast(tx(T.tip));
    if (q.id === 'bank') G.post.add({ kind: 'info', who: k2who('alma').who, key: 'alma', title: tx(K2T.letters.alma).slice(0, 60) + ' …', lines: [tx(K2T.letters.alma)] });
    if (q.id === 'gruender') window.ui && ui.toast && ui.toast('Milo: ' + tx(K2T.letters.milo));
    if (q.id === 'fall1') G.post.add({ kind: 'info', who: K2T.names.otto, key: 'otto', title: tx(K2T.FALL.zwerge.notiz).slice(0, 60) + ' …', lines: [tx(K2T.FALL.zwerge.notiz)] });
    if (q.id === 'epilog') setTimeout(k2End, 400); };
  if (q.id === 'kleinstadt') return k2say(T.outro, { auto: 1, choices: K2T.Q.kleinstadt.wappen.map((w, i) => ({ id: 'w' + i, label: tx(w), run: () => { F.wappen = i + 1; after(); } })) });
  if (q.id === 'postfach' || q.id === 'epilog' || !T.outro) { if (T.outro) k2say(T.outro, { auto: 1, after }); else after(); } else k2say(T.outro, { auto: 1, after });
  G.emit('event', { type: 'questDone', q: { id: 'k2_' + q.id } });
}
function k2update() {
  const q = k2cur(); if (!q) return; const K = k2();
  if (!K.intro[q.id]) { if (!showing && !queue.length && !uiBusy()) k2intro(q); return; }
  if (showing || queue.length) return;
  const [a, b] = progress(q); if (a >= b) k2done(q);
}
function k2slow() {
  k2antrag(); if (!window.K2TXT) return; const F = G.S.flags, S0 = G.S; k2letter(); if ((+F.kapitel || 1) < 2) return; const K = k2(), q = k2cur();
  if (window.GEBIET && GEBIET.has && GEBIET.has('huegel') && !sternB()) placeStern();
  if (K.done.lampe || (q && Q2.indexOf(q) >= Q2.findIndex(x => x.id === 'bahnsteig'))) k2menu();
  if (q && q.id === 'gruender' && K.miloDay != null && S0.day >= K.miloDay && !K.founded) { K.founded = 1; S0.stat.founderLoans = (S0.stat.founderLoans || 0) + 1; const m = main('milo'); if (m) { m.geld = (m.geld || 0) + 120; m.glow = 3; } }
  if (q && q.id === 'kleinstadt' && S0.people.length >= 100 && !K.hugo && !showing && !uiBusy()) { K.hugo = 1; k2say(QT('kleinstadt').hugo, { auto: 1 }); }
  if (q && caseOf(q.id) && K.intro[q.id] && !K.tafelHint && !showing && !queue.length && !uiBusy()) { K.tafelHint = 1; k2say([{ who: R, mood: 'idee', lines: [K2T.tafel.hint] }], { auto: 1 }); }
  try { baumTick(); } catch (e) { /* egal */ }
  if (q && K.intro[q.id]) k2stall(q);
  if (q && q.id === 'bahnsteig') k2bahnNight();
  if (q && q.id === 'stadtfest') k2festTick();
  if (K.done.stadtfest) { const b = sternB(); if (b && !(b.v & 1)) { b.v = 1; try { VIEW.changed('b', b); } catch (e) { /* egal */ } } }
}
G.on('event', e => { if (!G.S || (+G.S.flags.kapitel || 1) < 2) return; const K = k2(), q = k2cur();
  if (e.type === 'founded') { K.founded = 1; G.S.stat.founderLoans = (G.S.stat.founderLoans || 0) + 1; }
  if (e.type === 'built' && e.b && e.b.t === 'bahnsteig') { const bs = G.S.b.find(b => b.t === 'bushalt'); if (bs && Math.abs(e.b.x - bs.x) + Math.abs(e.b.y - bs.y) <= 6) K.bahnNah = 1; else if (q && q.id === 'bahnsteig') ui.toast && ui.toast(tx(QT('bahnsteig').nah)); }
  if (e.type === 'gebiet' && e.id === 'huegel') setTimeout(() => { const b = placeStern(); if (b && window.REGIE && REGIE.enabled) { const [x, y] = bCenter(b); REGIE.request('k2huegel', () => [['camTo', x, y, Math.min(6, Math.max(G.cine.get().z + 1, 4)), 2.2], ['text', QT('huegel').kauf, 4], ['back', 1.6]], {}); } }, 4200);
});
// Quills erster Monatsbericht (nach der Bank)
function k2month() { if (!window.K2TXT || (+G.S.flags.kapitel || 1) < 2) return; const K = k2(); if (!K.done.bank || K.quillBrief) return; K.quillBrief = 1;
  const sp = Math.round(G.S.people.reduce((a, p) => a + Math.max(0, p.geld || 0), 0)), kr = (G.S.stat.founderLoans || 0) + (G.S.stat.kredit || 0);
  G.post.add({ kind: 'info', who: K2T.names.quill, key: 'quill', title: tx(K2T.letters.quill).replace('{s}', sp).replace('{k}', kr).slice(0, 60) + ' …', lines: [tx(K2T.letters.quill).replace('{s}', sp).replace('{k}', kr)] }); }
// ---------- Ziel-Hilfen: goldene Funkel-Marken über den Orten, Hinfahren-Knöpfe in „Ziele“, Rosies Tipp nach 2 Tagen ohne Fortschritt ----------
const bOfT = t => G.S.b.find(b => b.t === t && !b.closed) || G.S.b.find(b => b.t === t);
const miloShopB = () => { const mi = main('milo'), mj = mi && mi.job && SIM.bOf(mi.job); if (mj) return mj; return G.S.b.find(b => ['shops', 'food'].includes((G.BDEF[b.t] || {}).cat) && !b.closed) || null; };
const hillTree = () => { try { const sb = sternB(), c = sb ? bCenter(sb).map(v => v / 16) : null; let best = null, bd = 1e9; for (const o of SIM.objs || []) { if (!o || !['pine', 'dead', 'rock', 'bush'].includes(o.kind)) continue; const a = GEBIET.areaAt(o.x, o.y); if (!a || a.id !== 'huegel') continue; const d = c ? Math.hypot(o.x - c[0], o.y - c[1]) : 0; if (d < bd) { bd = d; best = o; } } return best ? [best.x * 16 + 8, best.y * 16 + 8] : null; } catch (e) { return null; } };
const hillWood = () => { const a = window.GEBIET && GEBIET.AREAS && GEBIET.AREAS.find(x => x.id === 'huegel'); if (!a) return null; const sb = sternB(), c = sb ? bCenter(sb) : null; let sx = 0, sy = 0, n = 0; for (const o of SIM.objs || []) { if (!['pine', 'dead', 'bush'].includes(o.kind)) continue; const ar = GEBIET.areaAt(o.x, o.y); if (!ar || ar.id !== 'huegel') continue; sx += o.x; sy += o.y; n++; } return n ? [sx / n * 16 + 8, sy / n * 16 + 8] : c || [(a.x0 + a.x1) / 2 * 16, (a.y0 + a.y1) / 2 * 16]; };
const hillSign = () => { const a = window.GEBIET && GEBIET.list && GEBIET.list().find(x => x.id === 'huegel'); return a && a.sign ? [a.sign[0] * 16 + 8, a.sign[1] * 16 + 8] : null; };
const camTo = p => { if (!p) return; try { window.ui && ui.close && ui.close(); } catch (e) { /* egal */ } try { G.focus(p[0], p[1]); } catch (e) { /* egal */ } };
const tapB = b => { if (!b) return; camTo(bCenter(b)); setTimeout(() => { try { if (!STORY.tapBuilding(b)) ui.binfo && ui.binfo(b); } catch (e) { /* egal */ } }, 80); };
const pickBuild = t => { try { ui.close(); setTimeout(() => ui._bm && ui._bm.pickTool ? ui._bm.pickTool(t) : ui.tool && ui.tool(t), 40); } catch (e) { /* egal */ } };
// je Aufgabe: Orte (für Funkeln + Hinfahren): { k: Name-Schlüssel, p: Position, b: Gebäude, run, build }
function zielOrte(q) {
  const F = G.S.flags, K = k2(), id = q.id, o = [], add = (k, p, run) => { if (p) o.push({ k, p, run }); }, addB = (k, b) => { if (b) add(k, bCenter(b), () => tapB(b)); };
  if (id === 'zins' && bankB()) addB('bank', bankB());
  if (id === 'gruender' && main('milo')) { const m = main('milo'), b = SIM.bOf(m.job || m.home); if (b) addB('milo', b); }
  if (id === 'wache') addB('polizei', bOfT('polizei'));
  if (id === 'huegel') add('huegel', hillSign(), () => { camTo(hillSign()); try { GEBIET.offer && GEBIET.offer('huegel'); } catch (e) { /* egal */ } });
  if (id === 'sternwarte' || id === 'epilog') addB('stern', sternB());
  if (id === 'lampe') { if (!(window.FUND && FUND.has('linse'))) { const hw = hillWood(); add('huegel', hw, () => { const px = hw[0] / 16, py = hw[1] / 16; let t = null, bd = 1e9; for (const o of SIM.objs || []) { if (!['pine', 'dead', 'bush'].includes(o.kind) || o.bs || !SIM.unlocked(o.x, o.y)) continue; const d = Math.hypot(o.x - px, o.y - py); if (d < bd) { bd = d; t = o; } } if (t && bd < 12 && SIM.fell && (window.TIPP && TIPP.fellO ? TIPP.fellO(t) : SIM.fell(t))) { camTo([t.x * 16 + 8, t.y * 16 + 8]); return; } camTo(hw); window.ui && ui.toast && ui.toast(tx(HL().baum)); }); /* Stern antippen = nächsten Baum im Hügel-Wald fällen */ }   // nur ein dezentes Funkeln über dem Hügel-Wald
    if (!F.lamp_key) addB('rathaus', bOfT('rathaus')); if (!F.lamp_brenner) { const sb = miloShopB(); if (sb) addB('laden', sb); else if (F.lamp_key) addB('rathaus', bOfT('rathaus')); } }
  if (id === 'bahnsteig') { if (!K.bahnNah) add('bus', bOfT('bushalt') && bCenter(bOfT('bushalt')), () => { camTo(bCenter(bOfT('bushalt'))); pickBuild('bahnsteig'); }); else { const bb = bahnB(); if (bb) add('bahnZeit', bCenter(bb), () => { camTo(bCenter(bb)); const h = G.S.time * 24; if (!(h >= 21.66 || h < 2.5)) { try { G.setSpeed(3); } catch (e) { /* egal */ } k2().bahnFast = 1; window.ui && ui.toast && ui.toast(tx(HL().bahnFast)); } }); } }
  if (id === 'stadtfest' && !G.S.stat.stadtfest) add('rathaus', bOfT('rathaus') && bCenter(bOfT('rathaus')), () => { camTo(bCenter(bOfT('rathaus'))); setTimeout(festSheet, 80); });
  if (id === 'stadtfest' && G.S.stat.stadtfest) addB('stern', sternB());
  return o;
}
let ziele = [], zielCss = 0;
function fingerUrl() { const c = document.createElement('canvas'), M = ['...kk.....', '..kwwk....', '..kwwk....', '..kwwkkk..', '..kwwwwwkk', 'kkkwwwwwwk', 'kwkwwwwwwk', 'kwwwwwwwwk', '.kwwwwwwk.', '..kkkkkk..'], pal = { k: '#3a2412', w: '#fff6dc' }; c.width = c.height = 30; const x = c.getContext('2d'); M.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i * 3, j * 3, 3, 3); } })); return c.toDataURL(); }
function zielIco() { const c = document.createElement('canvas'), M = ['.....y.....', '....yly....', '.y..yly..y.', '..yyylyyy..', '..ylllllY..', 'yyllwwwllyy', '..ylllllY..', '..yyylyyy..', '.y..yly..y.', '....yly....', '.....y.....'], pal = { y: '#c9872a', Y: '#a8641a', l: '#ffd23c', w: '#fffbd0' };
  c.width = c.height = 33; const x = c.getContext('2d'); M.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i * 3, j * 3, 3, 3); } })); return c; }
function zielDo() {
  if (!G.S || !window.K2TXT) return; const q = k2cur(), hide = !q || caseOf(q.id) || !!(window.REGIE && REGIE.busy) || showing || !!(window.ui && ui.open) || !!(G.ghost || G.tool) || !!document.getElementById('sfb-panel') || !!document.querySelector('.fd-card') || !k2().intro[q.id];
  const want = hide ? [] : zielOrte(q); { const K = k2(), hideB = !G.S || !!(window.REGIE && REGIE.busy) || showing || !!(window.ui && ui.open) || !!(G.ghost || G.tool) || !!document.getElementById('sfb-panel'); if (K.baum === 1 && !hideB && K.baumP) { const p = [K.baumP[0] * 16 + 8, K.baumP[1] * 16 - 30]; /* über der Krone, Baum bleibt antippbar */ want.unshift({ k: 'baum', p, finger: 1, run: () => { const o = (SIM.objs || []).find(o => o.n === K.baumN); if (o && SIM.fell && (window.TIPP && TIPP.fellO ? TIPP.fellO(o) : SIM.fell(o))) return; camTo(p); window.ui && ui.toast && ui.toast(tx(HL().fHilf)); } }); } }
  if (!zielCss) { zielCss = 1; const st5 = document.createElement('style'); st5.textContent = '.k2-ziel{position:fixed;z-index:6;width:40px;height:40px;margin:-46px 0 0 -20px;padding:0;border:0;background:none;cursor:pointer;animation:k2z 1.1s ease-in-out infinite}.k2-ziel canvas{width:33px;height:33px;image-rendering:pixelated;filter:drop-shadow(0 0 4px #ffd23c) drop-shadow(0 2px 0 #3a2412aa)}@keyframes k2z{50%{transform:translateY(-4px) scale(1.12);filter:brightness(1.25)}}.k2-ziel.fing::after{content:"";position:absolute;left:26px;top:30px;width:30px;height:30px;background:url(' + fingerUrl() + ') no-repeat center/contain;image-rendering:pixelated;pointer-events:none;transform:rotate(180deg);animation:k2f 1s ease-in-out infinite}@keyframes k2f{50%{transform:rotate(180deg) translate(4px,-6px)}}'; document.head.appendChild(st5); }
  while (ziele.length > want.length) ziele.pop().remove();
  while (ziele.length < want.length) { const b = document.createElement('button'); b.className = 'k2-ziel'; b.type = 'button'; b.appendChild(zielIco()); b.addEventListener('pointerdown', e => e.stopPropagation()); b.onclick = e => { e.stopPropagation(); b._run && b._run(); }; document.body.appendChild(b); ziele.push(b); }
  const pts = []; want.forEach((z, i) => { const b = ziele[i]; b._run = z.run; b.classList.toggle('fing', !!z.finger); b.title = tx(HL().zur[z.k] || ''); let xy = null; try { xy = G.clientOf(z.p[0], z.p[1], 0); } catch (e) { /* egal */ } if (!xy) { b.style.display = 'none'; return; }
    let [x, y] = xy; for (let k = 0; k < 4; k++) { const o = pts.find(p => Math.abs(p[0] - x) < 42 && Math.abs(p[1] - y) < 42); if (!o) break; x = o[0] + 44; } pts.push([x, y]); b.style.display = ''; b.style.left = Math.round(x) + 'px'; b.style.top = Math.round(y) + 'px'; });
}
// Hinfahren-/Abkürzungs-Knöpfe im Fenster „Ziele“ (ui.goals) für die Kapitel-2-Aufgabe
function goList(q) {
  const H = HL(), lab = (k, x) => tx(H[k]).replace('{x}', x || ''), o = zielOrte(q).map(z => ({ label: lab('hin', tx(H.zur[z.k] || '')), run: () => { ui.close(); z.run(); } })), id = q.id;
  if (id === 'postfach') o.push({ label: tx(H.post), run: () => ui.post && ui.post('post') });
  if (id === 'bank' && bankType() && !bankB()) o.push({ label: lab('bau', G.name ? G.name(bankType()) : bankType()), run: () => pickBuild(bankType()) });
  if (id === 'bank' && !bankType()) o.push({ label: tx(H.kasse), run: () => ui.geld ? ui.geld() : ui.finance('bal') });
  if (id === 'zins' || id === 'huegel') o.push({ label: tx(H.bankF), run: () => ui.bank && ui.bank() });
  if (id === 'gemeinde' || id === 'schule' || id === 'kleinstadt') { if (id === 'schule' && !G.S.b.some(b => b.t === 'schule')) o.push({ label: lab('bau', t('s_b_schule')), run: () => pickBuild('schule') }); o.push({ label: tx(H.wohnen), run: () => { ui.close(); setTimeout(() => ui.build && ui.build('living'), 40); } }); const bs = bOfT('bushalt'); if (bs) o.push({ label: lab('hin', tx(H.zur.bus)), run: () => { camTo(bCenter(bs)); setTimeout(() => ui.arrivals && ui.arrivals(), 80); } }); }
  if (id === 'wache' && !G.S.b.some(b => b.t === 'polizei')) o.push({ label: lab('bau', t('s_b_polizei')), run: () => pickBuild('polizei') });
  if (caseOf(id)) { const c = caseOf(id); o.push({ label: tx(H.tafel), run: () => tafel(c) }); const sp = K2T.FALL[c].spuren.find(x => x.wo !== 'post' && !((k2().spur[c] || {})[x.id])); const p = sp && spurPos(sp); if (p) o.push({ label: lab('hin', tx(H.zur.lupe)), run: () => camTo(p) }); }
  if (id === 'bahnsteig' && !k2().bahnNah) o.push({ label: lab('bau', t('s_b_bahnsteig')), run: () => pickBuild('bahnsteig') });
  if (id === 'stadtfest' && !G.S.stat.stadtfest) o.push({ label: tx(H.festP), run: () => festSheet() });
  return o;
}
const goWrap = setInterval(() => { if (!window.ui || typeof ui.goals !== 'function' || ui.goals._k2) return; const og = ui.goals; ui.goals = function () { const r = og.apply(this, arguments); try { const sh0 = document.getElementById('sheet'), bl = window.BRETT && BRETT.on ? BRETT.list : []; if (sh0) sh0.querySelectorAll('.kg-act.brett').forEach((el, i) => { const v = bl[i]; if (!v || v.type !== 'streife' || el.querySelector('.kgo-r')) return; const row = document.createElement('div'); row.className = 'kgo-r'; const b = document.createElement('button'); b.className = 'kgo'; b.type = 'button'; const cost = (G.BDEF.lamp || {}).cost || 20; b.textContent = (window.LANG === 'en' ? 'Build {b}' : '{b} bauen').replace('{b}', ui._bm && ui._bm.bName ? ui._bm.bName('lamp') : t('s_b_lamp')) + ' · ' + cost + '\u00a0G '; const i2 = document.createElement('i'); i2.textContent = '→'; b.appendChild(i2); b.onclick = ev => { ev.stopPropagation(); pickBuild('lamp'); }; row.appendChild(b); const em = [...el.children].find(c => c.tagName === 'EM'); el.insertBefore(row, em || null); if (em) row.appendChild(em); }); } catch (e) { /* egal */ } try { const q = window.K2TXT && k2cur(); const sh = document.getElementById('sheet'), box = q && sh && sh.querySelector('.kg-act:not(.side):not(.brett)'); if (box) { const list = goList(q); if (list.length) { box.querySelectorAll('.kgo-r').forEach(e => e.remove()); const row = document.createElement('div'); row.className = 'kgo-r'; for (const a of list) { const b = document.createElement('button'); b.className = 'kgo'; b.type = 'button'; b.textContent = a.label + ' '; const i2 = document.createElement('i'); i2.textContent = '→'; b.appendChild(i2); b.onclick = ev => { ev.stopPropagation(); a.run(); }; row.appendChild(b); } const em = [...box.children].find(c => c.tagName === 'EM'); box.insertBefore(row, em || null); if (em) row.appendChild(em); const bd = sh.querySelector('.body'); if (bd && bd.scrollHeight > bd.clientHeight + 2) { const ol = sh.querySelector('ol.goals'); if (ol) { const h = ol.previousElementSibling; if (h && h.tagName === 'SMALL') h.remove(); ol.remove(); } } if (bd && bd.scrollHeight > bd.clientHeight + 2) sh.classList.add('kg-tight'); } } } catch (e) { console.warn('k2 go', e); } return r; }; ui.goals._k2 = 1; clearInterval(goWrap); }, 500);
// ---------- Mini-Mission „Baum fällen“: früh in Kapitel 2 (oder beim Laden, wenn noch nie ein Baum gefällt wurde) ----------
function baumTree() { const rh = bOfT('rathaus'); if (!rh) return null; const c = bCenter(rh).map(v => v / 16); let best = null, bd = 1e9; for (const o of SIM.objs || []) { if (!['pine', 'dead', 'bush'].includes(o.kind) || o.bs || !SIM.unlocked(o.x, o.y)) continue; const d = Math.hypot(o.x - c[0], o.y - c[1]); if (d < bd) { bd = d; best = o; } } return best; }
function baumTick() {
  const K = k2(), H = HL(); if (K.baum === 2) return;
  if (K.baum == null) { if ((G.S.stat.gefaellt || 0) > 0) { K.baum = 2; return; } if (!K.done.postfach || showing || queue.length || uiBusy()) return; const o = baumTree(); if (!o) { K.baum = 2; return; } K.baum = 1; K.baumN = o.n; K.baumP = [o.x, o.y]; k2say([{ who: R, mood: 'idee', lines: [H.fStart] }], { auto: 1 }); return; }
  if (K.baum === 1 && !(SIM.objs || []).some(o => o.n === K.baumN) && !((G.S.stat.gefaellt || 0) > 0)) { const o = baumTree(); if (o) { K.baumN = o.n; K.baumP = [o.x, o.y]; } else K.baum = 2; return; }   // POLISH: Ziel-Baum nur verschoben → neuer Ziel-Baum
  if (K.baum === 1 && !(SIM.objs || []).some(o => o.n === K.baumN)) { K.baum = 2; gold2(100); window.SND && SND.play('geld'); k2say([{ who: R, mood: 'lachen', lines: [H.fLob] }], { auto: 1 }); }
}
// 2 Spieltage ohne Fortschritt → Rosie gibt einen freundlichen Tipp (je Aufgabe einmal)
function k2stall(q) { const K = k2(), fp = JSON.stringify([q.id, progress(q), k2wo(q)]); if (K.fp !== fp) { K.fp = fp; K.fpDay = G.S.day + G.S.time; return; }
  K.tipp = K.tipp || {}; if (K.tipp[q.id] || G.S.day + G.S.time - (K.fpDay || 0) < 2 || showing || queue.length || uiBusy()) return; K.tipp[q.id] = 1; const wo = k2wo(q); if (wo) k2say([{ who: R, mood: 'idee', lines: [{ de: tx(HL().tipp) + wo, en: tx(HL().tipp) + wo }] }], { auto: 1 }); }
// ---------- Krimi-Fälle: Lupen in der Stadt (DOM über dem Spielbild), Fall-Tafel ----------
function spurPos(sp) {
  const rh = G.S.b.find(b => b.t === 'rathaus'), cen = b => b ? bCenter(b) : null, at = sp.at;
  if (sp.wo === 'person') { const p = main(sp.who); if (p && (p.st === 'out' || p.st === 'walk')) return [p.x, p.y - 4]; const b = p && SIM.bOf(p.loc || p.home); return cen(b) || (rh && [cen(rh)[0] + (sp.who === 'alma' ? 18 : -18), cen(rh)[1]]); }
  if (at === 'bushalt') return cen(G.S.b.find(b => b.t === 'bushalt'));
  if (at === 'milo') { const m = main('milo'), b = (m && SIM.bOf(m.job)) || G.S.b.find(b => b.t === 'gemischt') || G.S.b.find(b => b.t === 'kiosk'); return cen(b) || cen(rh); }
  if (at === 'hang') { const a = window.GEBIET && GEBIET.list && GEBIET.list().find(x => x.id === 'huegel'); return a && a.sign ? [a.sign[0] * 16 + 8, a.sign[1] * 16 + 8] : cen(rh); }
  if (at === 'bank') return cen(bankB()) || (rh && [cen(rh)[0] + 20, cen(rh)[1] + 6]);
  if (rh) { const c = cen(rh); return at === 'rathaus2' ? [c[0] + 14, c[1] + 10] : [c[0] - 14, c[1] + 4]; } return null;
}
let lupen = [], lupeCss = 0;
function lupeIco() { const c = document.createElement('canvas'), M = ['....kkkk....', '..kkwwwwkk..', '.kwwccccwwk.', '.kwcllcccwk.', 'kwcllcccccwk', 'kwclcccccc wk', 'kwcccccccwk.', '.kwcccccwk..', '.kkwwwwwkk..', '...kkkkkyyk.', '.........kyyk', '..........kyk'], pal = { k: '#3a2412', w: '#c9973f', c: '#bfe6f0', l: '#ffffff', y: '#8a5228' };
  c.width = c.height = 13 * 3; const x = c.getContext('2d'); M.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i * 3, j * 3, 3, 3); } })); return c; }
function lupenTick() { requestAnimationFrame(lupenTick); try { zielDo(); } catch (e) { if (!zielDo.w) { zielDo.w = 1; console.warn('k2 ziel', e); } } try { lupenDo(); } catch (e) { if (!lupenTick.w) { lupenTick.w = 1; console.warn('k2 lupe', e); } } }
function lupenDo() {
  if (!G.S) return; const c = curCase(), K = c ? k2() : null, hide = !c || !!(window.REGIE && REGIE.busy) || showing || !!(window.ui && ui.open) || !!(G.ghost || G.tool) || !!document.getElementById('sfb-panel') || !!document.querySelector('.fd-card');
  const want = []; if (c && !hide) for (const sp of K2T.FALL[c].spuren) { if (sp.wo === 'post' || (K.spur[c] || {})[sp.id]) continue; const p = spurPos(sp); if (p) want.push([sp, p]); }
  if (!lupeCss) { lupeCss = 1; const s = document.createElement('style'); s.textContent = '.k2-lupe{position:fixed;z-index:6;width:44px;height:44px;margin:-44px 0 0 -22px;padding:0;border:0;background:none;cursor:pointer;animation:k2b 1.2s ease-in-out infinite}.k2-lupe canvas{width:39px;height:39px;image-rendering:pixelated;filter:drop-shadow(0 2px 0 #3a2412aa)}@keyframes k2b{50%{transform:translateY(-5px)}}'
    + '.k2-tafel .k2-tat{margin:2px 0 6px;padding:6px 8px;border-left:4px solid var(--wood,#8a5228);background:rgba(138,82,40,.10);border-radius:4px;font-size:.95em;line-height:1.3}'
    + '.k2-tafel .k2-sp{max-height:42vh;overflow:auto;display:flex;flex-direction:column;gap:6px;margin:4px 0 8px}.k2-tafel .k2-c{border:2px solid var(--wood,#8a5228);border-radius:8px;background:#fff6dc;padding:4px 8px;font-size:16px;line-height:1.15}.k2-tafel .k2-c b{display:block;font-weight:400;color:#7a4a10}.k2-tafel .k2-c.no{background:#e9d6aa;color:#8a6a40}'
    + '.k2-tafel .k2-q{margin:4px 0}.k2-tafel .k2-a{display:flex;flex-direction:column;gap:6px}.k2-tafel .k2-a button{min-height:40px;font-family:inherit;text-align:left}.k2-tafel .k2-a button[disabled]{opacity:.5}'
    + '@media (orientation:landscape) and (max-height:560px){.k2-tafel{display:grid;grid-template-columns:1.25fr 1fr;column-gap:10px;align-content:start}.k2-tafel>small{grid-column:1/3}.k2-tafel .k2-tat{grid-column:1/3;margin:0 0 4px}.k2-tafel .k2-tat~.k2-sp{grid-row:3/6}.k2-tafel .k2-sp{grid-row:2/5;max-height:58vh;margin:0}.k2-tafel .k2-q{grid-column:2;margin:0}.k2-tafel .k2-a{grid-column:2}.k2-tafel .k2-a button{min-height:34px}.k2-tafel .row{grid-column:2}.k2-tafel .k2-c{font-size:14px}.k2-fest .k2-st{grid-template-columns:repeat(3,1fr);max-height:52vh}}'
    + '.k2-fest .k2-st{max-height:46vh;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin:4px 0 8px}.k2-fest .k2-st button{min-height:52px;font-family:inherit;text-align:left;line-height:1.1}.k2-fest .k2-st button.on{outline:3px solid #6fd08a;background:#eaffdf}.k2-fest .k2-st small{display:block;font-size:13px;opacity:.75}';
    document.head.appendChild(s); }
  while (lupen.length > want.length) lupen.pop().remove();
  while (lupen.length < want.length) { const b = document.createElement('button'); b.className = 'k2-lupe'; b.setAttribute('aria-label', tx(K2T.misc.lupe)); b.appendChild(lupeIco()); b.addEventListener('pointerdown', e => e.stopPropagation()); b.onclick = () => spurTap(b._c, b._sp); document.body.appendChild(b); lupen.push(b); }
  const pts = [];   // Lupen nie übereinander: zu nahe rücken auseinander
  want.forEach(([sp, p], i) => { const b = lupen[i]; b._c = c; b._sp = sp; let xy = null; try { xy = G.clientOf(p[0], p[1], 0); } catch (e) { /* egal */ } if (!xy) { b.style.display = 'none'; return; }
    let [x, y] = xy; for (let k = 0; k < 4; k++) { const q = pts.find(o => Math.abs(o[0] - x) < 46 && Math.abs(o[1] - y) < 46); if (!q) break; x = q[0] + 48; } pts.push([x, y]);
    b.style.display = ''; b.style.left = Math.round(x) + 'px'; b.style.top = Math.round(y) + 'px'; });
}
requestAnimationFrame(lupenTick);
function spurFound(c, sp, quiet) { const K = k2(), m = K.spur[c] = K.spur[c] || {}; if (m[sp.id]) return; m[sp.id] = 1; window.SND && SND.play('aufgabe'); window.ui && ui.toast && ui.toast(tx(K2T.tafel.lupe).replace('{n}', tx(sp.n)));
  if (!quiet && Object.keys(m).length >= 3 && !K.fall[c]) setTimeout(() => k2say([{ who: 'otto', mood: 'idee', lines: [K2T.tafel.drei] }], { auto: 1, choices: [{ id: 'tafel', label: tx(K2T.tafel.zurTafel), run: () => setTimeout(() => tafel(c), 200) }, { id: 'later', label: t('s_ui_later'), run() { } }] }), 300); }
// jede Spur-Karte hat „Zur Fall-Tafel“ (Tafel öffnet nach dem Notieren der Spur)
const spurChoices = (c, sp) => { const o = { go: 0 }; return { o, after: () => { spurFound(c, sp, o.go); if (o.go) setTimeout(() => tafel(c), 250); }, choices: [{ id: 'tafel', label: tx(K2T.tafel.zurTafel), run: () => { o.go = 1; } }, { id: 'ok', label: tx(K2T.misc.weiter), run() { } }] }; };
function spurTap(c, sp) { if (!sp) return; const lines = [sp.t].concat(sp.t2 ? [sp.t2] : []), ch = spurChoices(c, sp); if (sp.who) return k2say([{ who: sp.who, mood: 'idee', lines }], { after: ch.after, choices: ch.choices }); say({ who: tx(sp.n), portraitLook: null, lines: lines.map(l => tx(l)), mood: 'idee', after: ch.after, choices: ch.choices }); }
// ---------- Fall-Tafel immer erreichbar: Knopf links unter dem Postfach (nur bei laufendem Fall), Ziel-Zettel öffnet die Tafel ----------
let fallBtn = null;
function fallIco() { const c = document.createElement('canvas'), M = ['nnnnnnnnnnnnnn..', 'nsSsssSssssSsn..', 'nsrssssswwwssn..', 'nsssSssswNwSsn..', 'nSsssssswwwssn..', 'nsswwwsssssSsn..', 'nswNNwSsAAAAsn..', 'nswwwwsAaccaAn..', 'nsssssAccllcaA..', 'nsSsssAcllccaA..', 'nnnnnnAccccccA..', '......AaccccaAY.', '.......AAAAAAYYY', '.............YYY', '..............YY', '................'], pal = { n: '#8a5228', s: '#c99a5a', S: '#b4824a', w: '#fff6dc', N: '#5e3c22', r: '#e0303a', A: '#3a2412', a: '#c9973f', c: '#bfe6f0', l: '#ffffff', Y: '#6a4220' };
  c.width = c.height = 48; const x = c.getContext('2d'); M.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i * 3, j * 3, 3, 3); } })); return c; }
function fallBtnTick() {
  try {
    if (!window.K2TXT || !G.S) return; const c = curCase();
    if (!fallBtn) { if (!c) return; const st4 = document.createElement('style'); st4.textContent = '#k2fb{position:fixed;left:calc(env(safe-area-inset-left) + 12px);top:120px;z-index:6;width:50px;height:50px;min-height:0;padding:0;border-radius:12px;border:3px solid var(--wood,#8a5228);background:var(--pap,#f7e8c4);box-shadow:0 0 0 2px var(--woodD,#5a3010),inset 0 -4px 0 var(--papD,#e3c98f),0 4px 0 2px rgba(45,22,6,.45);display:flex;align-items:center;justify-content:center}#k2fb canvas{width:36px;height:36px;image-rendering:pixelated;pointer-events:none}#k2fb b{position:absolute;right:-8px;bottom:-8px;min-width:30px;padding:0 3px;font:400 14px/18px Jx,Px,monospace;background:#c8342c;color:#fff6dc;border:2px solid #5a1a10;border-radius:9px;pointer-events:none}#k2fb:active{transform:translateY(3px) scale(.94)}';
      document.head.appendChild(st4); fallBtn = document.createElement('button'); fallBtn.id = 'k2fb'; fallBtn.type = 'button'; fallBtn.appendChild(fallIco()); fallBtn.appendChild(document.createElement('b')); fallBtn.addEventListener('pointerdown', e => e.stopPropagation()); fallBtn.onclick = e => { e.stopPropagation(); const cc = curCase(); if (cc) tafel(cc); }; document.body.appendChild(fallBtn); }
    const busyB = !c || !!(window.ui && ui.open) || !!showing || !!(window.REGIE && REGIE.busy) || !!(G.ghost || G.tool) || !!document.getElementById('sfb-panel') || document.body.classList.contains('kregie');
    fallBtn.hidden = busyB; if (busyB) return; fallBtn.title = fallBtn.ariaLabel = tx(K2T.tafel.title);
    fallBtn.querySelector('b').textContent = Object.keys(k2().spur[c] || {}).length + '/3';
    const now = performance.now(); if (now - (fallBtnTick.t || 0) < 900 && fallBtn.style.top) return; fallBtnTick.t = now;
    // freie Lücke in der linken Spalte, direkt unter dem Postfach-Knopf (weicht Lupe/Zeitung usw. aus)
    const pc = document.getElementById('kpost'), go = document.getElementById('goal'), ref = pc && !pc.hidden && pc.getBoundingClientRect().height ? pc : go && !go.hidden ? go : null;
    let top = ref ? ref.getBoundingClientRect().bottom + 10 : 110; const skip = e => e === fallBtn || fallBtn.contains(e) || e.id === 'game' || e.tagName === 'CANVAS' || e === document.body || e === document.documentElement;
    const iv = []; for (let y = top - 6; y < innerHeight - 56; y += 6) for (const xx of [20, 50]) { const hit = document.elementsFromPoint(xx, y).find(e => !skip(e) && e.getBoundingClientRect().height < 140 && getComputedStyle(e).pointerEvents !== 'none' && !(e.closest && e.closest('#toasts,#banner,#rot,.k2-lupe'))); if (hit) { const r = hit.getBoundingClientRect(); iv.push([r.top, r.bottom]); y = Math.max(y, r.bottom - 4); break; } }
    for (let k = 0; k < 30; k++) { const cc2 = iv.find(([a, b2]) => a < top + 58 && b2 > top - 8); if (!cc2) break; top = cc2[1] + 10; }
    fallBtn.style.top = Math.round(Math.min(top, innerHeight - 60)) + 'px';
  } catch (e) { /* egal */ }
}
setInterval(fallBtnTick, 300);
// Ziel-Zettel oben: bei Fall-Aufgaben öffnet er direkt die Tafel
addEventListener('click', e => { try { const g = e.target && e.target.closest && e.target.closest('#goal'); if (!g || !window.K2TXT || !G.S) return; const c = curCase(); if (!c) return; e.stopImmediatePropagation(); e.preventDefault(); tafel(c); } catch (er) { /* egal */ } }, true);
function tafel(c) {
  c = c || curCase() || Object.keys(k2().spur).pop(); const Fa = K2T.FALL[c]; if (!Fa || !window.ui || !ui._sheet) return; const K = k2(), m = K.spur[c] || {}, n = Object.keys(m).length, solved = !!K.fall[c], esc2 = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  let h = '<h2>' + esc2(tx(K2T.tafel.title)) + ' – ' + esc2(tx(Fa.title)) + '</h2><div class="body k2-tafel">' + (Fa.tat ? '<p class="k2-tat">' + esc2(tx(Fa.tat)) + '</p>' : '') + '<small class="mut">' + esc2(tx(K2T.tafel.spuren).replace('{n}', n)) + '</small><div class="k2-sp">';
  for (const sp of Fa.spuren) h += m[sp.id] ? '<div class="k2-c"><b>' + esc2(tx(sp.n)) + '</b>' + esc2(tx(sp.t)) + '</div>' : '<div class="k2-c no"><b>???</b>' + esc2(tx(K2T.tafel.offen)) + '</div>';
  h += '</div><div class="k2-q"><b>' + esc2(tx(Fa.frage)) + '</b>' + (n < 3 && !solved ? ' <small class="mut">' + esc2(tx(K2T.tafel.zu)) + '</small>' : '') + '</div><div class="k2-a">' + (solved ? '<p>' + esc2(tx(K2T.tafel.geloest)) + '</p>' : Fa.antw.map((a, i) => '<button class="ghost" data-k2a="' + i + '"' + (n < 3 ? ' disabled' : '') + '>' + esc2(tx(a.t)) + '</button>').join('')) + '</div><div class="row"><button class="pri" id="k2tz">' + esc2(tx(K2T.tafel.close)) + '</button></div></div>';
  ui._sheet('k2fall', h, null, 'kfit');
  const z = document.getElementById('k2tz'); if (z) z.onclick = () => ui.close();
  document.querySelectorAll('#sheet [data-k2a]').forEach(bt => { bt.onclick = () => { const a = Fa.antw[+bt.dataset.k2a]; ui.close(); if (!a.ok) { K.wrong = K.wrong || {}; K.wrong[c] = (K.wrong[c] || 0) + 1; k2say([a.r]); return; } solveCase(c); }; });
}
function solveCase(c) {
  const K = k2(), Fa = K2T.FALL[c]; window.SND && SND.play('aufgabe');
  if (c === 'zwerge') return k2say(Fa.loesung, { choices: Fa.wahl.map((w, i) => ({ id: 'z' + i, label: tx(w), run: () => { if (i) { try { G.addHerz(3); } catch (e) { /* egal */ } G.S.flags.zwergWache = 1; } else G.debug.fame(3, 'fall'); window.ui && ui.toast && ui.toast(tx(i ? K2T.misc.zwergB : K2T.misc.zwergA)); K.fall[c] = 1; } })) });
  if (c === 'licht') return k2say(Fa.loesung.concat(QT('fall2').scene), { after: () => { G.S.flags.stern_key = 1; K.fall[c] = 1; } });
  if (c === 'festkasse') return k2say(QT('fall3').loesung, { after: () => { K.festkasse = 612; K.fall[c] = 1; } });
}
// ---------- Sternwarte, Lampe, Bahnsteig, Fest, Finale ----------
function sternReno(b) {
  const g = 600; if (G.S.gold < g) { window.ui && ui.toast && ui.toast(t('s_no_geldX', { g: Math.ceil(g - G.S.gold) })); return; }
  G.S.gold -= g; const Ld = G.S.ledger; Ld.today.s_l_bau = (Ld.today.s_l_bau || 0) - g; Ld.month.s_l_bau = (Ld.month.s_l_bau || 0) - g;
  b.closed = 0; try { VIEW.changed('b', b); } catch (e) { /* egal */ } const [x, y] = bCenter(b), burst = n => { for (let i = 0; i < n; i++) SIM.addP('spark', x + (Math.random() - 0.5) * 60, y + (Math.random() - 0.5) * 40, { z: 6 + Math.random() * 50, vx: (Math.random() - 0.5) * 70, vz: 20 + Math.random() * 50, life: 1.1, col: ['#ffd27a', '#ffefc2', '#ffffff', '#a6f0a0'][i % 4] }); };
  const turm = () => sternTurm();
  if (window.REGIE && REGIE.enabled && REGIE.play([['camTo', x, y - 8, Math.min(6, Math.max(G.cine.get().z + 1.5, 4)), 1.4], ['sfx', 'bauen'], ['call', () => burst(30)], ['wait', 0.5], ['sfx', 'aufwerten'], ['call', () => burst(40)], ['text', QT('sternwarte').reno, 4], ['back', 1.4]], { done: () => setTimeout(turm, 300) })) return;
  burst(40); window.ui && ui.toast && ui.toast(tx(QT('sternwarte').reno)); turm();
}
function sternTurm() {
  const K = k2(), T = QT('sternwarte'), seen = K.seen; const left = T.dinge.map((d, i) => i).filter(i => !seen['d' + i]);
  if (!left.length) { G.S.flags.reno_sternwarte = 1; return; }
  say({ who: tx(K2T.names.info), portraitLook: null, lines: [tx(T.turm)], mood: 'idee', choices: left.map(i => ({ id: 'd' + i, label: tx(T.dinge[i][0]), run: () => { seen['d' + i] = 1; say({ who: tx(T.dinge[i][0]), portraitLook: null, lines: [tx(T.dinge[i][1])], mood: 'idee', after: () => setTimeout(sternTurm, 200) }); } })) });
}
function beam(from, to, n, col) { for (let i = 0; i < (n || 46); i++) { const k = Math.random(); SIM.addP('spark', from[0] + (to[0] - from[0]) * k + (Math.random() - 0.5) * 9, from[1] + (to[1] - from[1]) * k + (Math.random() - 0.5) * 7, { z: 22 * (1 - k) + 6 + (Math.random() - 0.5) * 5, vx: 0, vz: 2, g: 0, life: 1.6 + Math.random() * 1.2, col: col || (i % 3 ? '#ffe9a0' : '#fffbe6') }); } }
const bahnB = () => { const bs = G.S.b.find(b => b.t === 'bushalt'); return G.S.b.filter(b => b.t === 'bahnsteig').sort((a, b) => bs ? (Math.abs(a.x - bs.x) + Math.abs(a.y - bs.y)) - (Math.abs(b.x - bs.x) + Math.abs(b.y - bs.y)) : 0)[0] || bs; };
function k2bahnNight() {
  const K = k2(), F = G.S.flags, h = G.S.time * 24; if (!K.bahnNah || F.wm_henry || K.wmBusy) return; if (!(h >= 21.66 || h < 2.5)) return; if (K.bahnFast) { K.bahnFast = 0; try { G.setSpeed(1); } catch (e) { /* egal */ } } if (showing || queue.length || uiBusy()) return;
  const b = bahnB(); if (!b) return; const [x, y] = bCenter(b), T = QT('bahnsteig'); K.wmBusy = 1;
  const talk = () => k2say(T.wilma, { auto: 1, choices: T.choices.map((c, i) => ({ id: 'w' + i, label: tx(c), run: () => k2say([T.answers[i]].concat(T.riss), { auto: 1, after: () => { F.wm_henry = 1; K.wmBusy = 0; } }) })) });
  try { G.wilmaAt(x, y - 4, 90); } catch (e) { /* egal */ }
  if (window.REGIE && REGIE.enabled) { if (!REGIE.request('k2wilma', () => [['music', 'musik_spuk'], ['camTo', x, y - 6, Math.min(6, Math.max(G.cine.get().z + 1.5, 4)), 2.4], ['sfx', 'geist'], ['wait', 1.4], ['back', 1.6]], { done: talk })) talk(); setTimeout(() => { if (!F.wm_henry && !REGIE.busy && !REGIE.pending && !showing) K.wmBusy = 0; }, 70000); }
  else talk();
}
function festSheet() {
  const K = k2(), T = QT('stadtfest'), sel = K.festSel = K.festSel || [], kasse = K.festkasse || 0, cost = Math.max(0, 1500 - kasse), esc2 = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  let h = '<h2>' + esc2(tx(T.sheet)) + '</h2><div class="body k2-fest"><small class="mut">' + esc2(tx(T.kasse).replace('{k}', kasse).replace('{g}', cost)) + ' · ' + esc2(tx(T.wahl).replace('{n}', sel.length)) + '</small><div class="k2-st">';
  T.staende.forEach((s, i) => { h += '<button class="ghost' + (sel.includes(i) ? ' on' : '') + '" data-k2s="' + i + '">' + esc2(tx(s[0])) + '<small>' + esc2(tx(s[1])) + '</small></button>'; });
  h += '</div><div class="row"><button class="ghost" id="k2fz">' + esc2(t('s_ui_later')) + '</button><button class="pri" id="k2fs"' + (sel.length === 3 && G.S.gold >= cost ? '' : ' disabled') + '>' + esc2(tx(T.start).replace('{g}', cost)) + '</button></div></div>';
  ui._sheet('k2fest', h, null, 'kfit');
  document.querySelectorAll('#sheet [data-k2s]').forEach(b => { b.onclick = () => { const i = +b.dataset.k2s, j = sel.indexOf(i); if (j >= 0) sel.splice(j, 1); else if (sel.length < 3) sel.push(i); festSheet(); }; });
  document.getElementById('k2fz').onclick = () => ui.close();
  document.getElementById('k2fs').onclick = () => { if (sel.length !== 3 || G.S.gold < cost) return; ui.close(); G.S.gold -= cost; const Ld = G.S.ledger; Ld.today.s_l_fest = (Ld.today.s_l_fest || 0) - cost; Ld.month.s_l_fest = (Ld.month.s_l_fest || 0) - cost;
    const g0 = G.S.gold; G.S.gold += 300; let ok = false; try { ok = G.startFest(); } catch (e) { /* egal */ } if (!ok) G.S.gold = g0;
    G.S.stat.stadtfest = 1; K.fest = { day: G.S.day, st: sel.slice() }; try { G.addHerz(sel.includes(3) ? 3 : 1); } catch (e) { /* egal */ } if (sel.includes(2)) gold2(150, 's_l_fest');
    if (sel.includes(5)) G.post.add({ kind: 'info', who: k2who('vesper').who, key: 'vesper', title: tx(K2T.letters.vesper).slice(0, 40) + ' …', lines: [tx(K2T.letters.vesper)] });
    window.ui && ui.toast && ui.toast(tx(T.lauft)); window.SND && SND.jingle && SND.jingle('aufgabe', 'aufgabe'); };
}
let festVoiceT = 0;
function k2festTick() {
  const K = k2(), F = G.S.flags, T = QT('stadtfest'); if (!K.fest || F.k2_finale) return; const h = G.S.time * 24;
  if (performance.now() - festVoiceT > 14000 && !showing && !uiBusy()) { festVoiceT = performance.now(); const v = T.stimmen[(K.voice = ((K.voice || 0) + 1)) % T.stimmen.length]; const w = k2who(v[0]); window.ui && ui.toast && ui.toast((w.who || '') + ': ' + tx(v[1])); }
  const late = G.S.day > K.fest.day || h >= 21.63; if (!late || K.finBusy || showing || queue.length || uiBusy()) return;
  K.finBusy = 1; k2say(T.f1, { auto: 1, choices: [{ id: 'lampe', label: tx(T.anzuenden), run: () => setTimeout(finale, 200) }] });
}
// Szenen-Sperre: solange eine Story-Szene, Kamerafahrt oder Lantern Night läuft, hält lern.js seine Tipps zurück (STORY.scene)
let sceneFlag = 0;
const sceneOn = () => !!sceneFlag || !!(window.REGIE && REGIE.busy) || !!showing || !!document.getElementById('k2brief') || !!(G.S && G.S.story && G.S.story.k2 && G.S.story.k2.fest && !G.S.flags.k2_finale);
{ const st3 = document.createElement('style'); st3.textContent = 'body.k2scene #klern{display:none!important}'
    + '#k2brief{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-1.2deg);width:min(90vw,420px);max-height:90vh;overflow:auto;z-index:70;background:linear-gradient(#fbf3de,#f1e2bc);border:3px solid #8a5228;border-radius:6px;box-shadow:0 0 0 2px #5a3010,0 8px 24px rgba(20,10,4,.55);padding:14px 18px 12px;color:#3a2412;font-family:Jx,Px,ui-monospace,monospace;font-size:19px;line-height:1.25}'
    + '#k2brief .pm{float:right;margin:-4px -6px 6px 10px;width:92px;height:92px;border:3px double #8a3a2a;border-radius:50%;color:#8a3a2a;font-size:12px;line-height:1.1;display:flex;align-items:center;justify-content:center;text-align:center;transform:rotate(12deg);opacity:.85}'
    + '#k2brief h3{margin:0 0 6px;font-weight:400;font-size:17px;color:#7a4a10}#k2brief p{margin:8px 0 12px;font-style:italic}#k2brief .row{display:flex;justify-content:flex-end}#k2brief button{min-height:42px;font-family:inherit}';
  document.head.appendChild(st3); setInterval(() => { try { document.body.classList.toggle('k2scene', !!(G.S && sceneOn())); } catch (e) { /* egal */ } }, 250); }
// Henrys Brief als Karte (Poststempel), 0,5 s Tipp-Sperre
function henryCard(done) {
  const T = QT('stadtfest'), c = document.createElement('div'); c.id = 'k2brief'; const t0 = performance.now(); sceneFlag++;
  const esc2 = x => String(x).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  c.innerHTML = '<div class="pm">MARROW<br>JUNCTION<br>· 1926 ·</div><h3>' + esc2(tx(K2T.names.henry)) + '</h3><p>' + esc2(tx(T.henry[0].lines[0])) + '</p><div class="row"><button class="pri">' + esc2(tx(T.uebergeben)) + '</button></div>';
  c.addEventListener('pointerdown', e => e.stopPropagation()); document.body.appendChild(c); window.SND && SND.play('brief');
  c.querySelector('button').onclick = () => { if (performance.now() - t0 < 500) return; c.remove(); sceneFlag = Math.max(0, sceneFlag - 1); done && done(); };
}
function fireworks(cx, cy, ms) {   // Raketen steigen auf und zerplatzen golden/bunt über der Stadt
  const cols = [['#ffd27a', '#fff3c0'], ['#ff9ab0', '#ffe0ea'], ['#9fe8ff', '#ffffff'], ['#b6f59a', '#fffbd0']], n = Math.round((ms || 3000) / 260);
  for (let k = 0; k < n; k++) setTimeout(() => { const x = cx + (Math.random() - 0.5) * 220, y = cy + (Math.random() - 0.5) * 120, z = 70 + Math.random() * 40, cc = cols[k % cols.length];
    for (let i = 0; i < 6; i++) SIM.addP('spark', x, y, { z: z * i / 6, vx: 0, vz: 4, g: 0, life: 0.35, col: '#fff3c0' });
    setTimeout(() => { try { window.SND && SND.play('klick'); } catch (e) { /* egal */ } for (let i = 0; i < 70; i++) { const a = i / 70 * Math.PI * 2, sp = 26 + Math.random() * 30, vx = Math.cos(a) * sp, vy = Math.sin(a) * sp * 0.5, vz = Math.sin(a * 3) * 10 + 4, life = 1.3 + Math.random() * 0.7, col = i % 2 ? cc[0] : cc[1]; for (const [ox, oz] of [[0, 0], [0.8, 0], [0, 0.8], [0.8, 0.8]]) SIM.addP('spark', x + ox, y, { z: z + oz, vx, vy, vz, life, col }); } }, 300);
  }, k * 260);
}
function finale() {
  const K = k2(), F = G.S.flags, T = QT('stadtfest'), sb = sternB(), bb = bahnB(); const S1 = sb ? bCenter(sb) : [52 * 16, 3 * 16], B1 = bb ? bCenter(bb) : S1, z = Math.min(6, Math.max(G.cine.get().z + 1, 3.5));
  const rh = G.S.b.find(b => b.t === 'rathaus'), C1 = rh ? bCenter(rh) : B1, mid = [(S1[0] + B1[0]) / 2, (S1[1] + B1[1]) / 2];
  sceneFlag++; let beamT = 0; const beamOn = () => { clearInterval(beamT); beamT = setInterval(() => beam(S1, B1, 110), 180); }, beamOff = () => clearInterval(beamT);
  const light = () => { if (sb) { sb.v = 1; try { VIEW.changed('b', sb); } catch (e) { /* egal */ } } beam(S1, B1, 160); beamOn(); try { window.SND && SND.jingle && SND.jingle('kapitel', 'aufgabe'); } catch (e) { /* egal */ } for (let i = 0; i < 40; i++) SIM.addP('spark', S1[0] + (Math.random() - 0.5) * 30, S1[1] + 20, { z: 18 + Math.random() * 10, vx: (Math.random() - 0.5) * 50, vz: 20 + Math.random() * 30, life: 1.2, col: i % 2 ? '#ffd27a' : '#ffffff' }); };
  const east = [Math.min(SIM.MW - 4, (rh || { x: 20 }).x + 34) * 16, 20 * 16];
  const end = () => { beamOff(); try { G.addHerz(10); } catch (e) { /* egal */ } F.k2_finale = 1; K.finBusy = 0; sceneFlag = Math.max(0, sceneFlag - 1);
    const fin = () => window.ui && ui.toast && ui.toast(tx(T.f8));
    if (window.REGIE && REGIE.enabled && REGIE.play([['camTo', C1[0], C1[1] - 30, Math.max(2.5, z - 1), 2], ['call', () => { fireworks(C1[0], C1[1] - 10, 3200); try { window.SND && SND.jingle && SND.jingle('kapitel', 'aufgabe'); } catch (e) { /* egal */ } }], ['text', T.f8, 3.4], ['back', 1.8]], { done: fin })) return;
    fireworks(C1[0], C1[1] - 10, 3000); fin(); };
  const hook2 = () => { const go = () => k2say(T.f7, { after: end }); if (window.REGIE && REGIE.enabled && REGIE.play([['camTo', east[0], east[1], z, 2.6], ['call', () => { for (let k = 0; k < 3; k++) setTimeout(() => beam(east, [east[0] + 2, east[1] + 2], 40, '#bfe6ff'), k * 700); }], ['text', T.f7t, 4], ['back', 2]], { done: go })) return; window.ui && ui.toast && ui.toast(tx(T.f7t)); go(); };
  const talk = () => henryCard(() => k2say(T.f5.concat(T.f6), { after: () => setTimeout(hook2, 300) }));
  try { G.wilmaAt(B1[0], B1[1] - 4, 200); } catch (e) { /* egal */ }
  if (window.REGIE && REGIE.enabled && REGIE.play([['camTo', S1[0], S1[1] - 10, z, 2], ['wait', 0.4], ['call', light], ['sfx', 'aufwerten'], ['text', T.f2, 2.8], ['camTo', mid[0], mid[1] - 8, z, 1.6], ['camTo', B1[0], B1[1] - 6, z, 1.6], ['music', 'musik_spuk'], ['sfx', 'geist'], ['text', T.f3, 3.4], ['text', T.f4a, 3.8], ['back', 1.6]], { done: talk })) return;
  light(); window.ui && ui.toast && ui.toast(tx(T.f2)); talk();
}
function k2End() {
  const S0 = G.S, F = S0.flags; if (F.k2end) return; if (showing || queue.length || (window.REGIE && REGIE.busy)) return void setTimeout(k2End, 600); F.k2end = 1; const M = K2T.misc;
  const row = (k, v) => '<div><span>' + k + '</span><b>' + v + '</b></div>';
  ui._sheet('kend', '<div class="body kend"><h2>' + tx(M.gut) + '<small style="display:block;font-size:17px">' + tx(M.k2end) + '</small></h2><p class="mut">' + tx(QT('epilog').karte) + '</p><div class="kstats">' + row(tx(M.einw), window.RUF && RUF.popText ? RUF.popText(S0.people.length) : S0.people.length) + row(tx(M.ans), Math.round(S0.ansehen)) + row(tx(M.herz), Math.round(S0.herz) + ' %') + row(tx(M.faelle), Object.keys(k2().fall).length + '/3') + row(tx(M.funde), (window.FUND ? FUND.found().length : 0) + '/' + (window.FUND ? FUND.TOTAL : 30)) + '</div><div class="row"><button id="kendok" class="pri">' + tx(M.weiter) + '</button></div></div>', null, 'kfit kendc');
  window.SND && SND.jingle && SND.jingle('kapitel', 'aufgabe'); document.getElementById('kendok').onclick = () => ui.close();
  window.SND && SND.play('brief'); G.post.add({ kind: 'story', k3: 1, who: K2T.names.otto, key: 'otto', title: tx(K2T.letters.k3t), lines: K2T.letters.k3.map(l => tx(l)), mood: 'idee' });
  if (window.BRETT && !BRETT.on) BRETT.start(['pop', 'laeden', 'wunsch']);
}
// Antippen von Gebäuden im Kapitel 2 (vor dem normalen Verhalten); true = erledigt
function k2tap(b) {
  if (!window.K2TXT || !G.S || (+G.S.flags.kapitel || 1) < 2) return false; const q = k2cur(), F = G.S.flags, K = k2(), M = K2T.misc, id = q && q.id;
  if (b.t === 'sternwarte') {
    if (b.closed) { if (!F.stern_key) { dialog(R, [M.sternZu], { mood: 'naja' }); return true; } dialog(R, [M.sternwarte], { mood: 'idee', choices: [{ id: 'reno', label: tx(M.herrichten).replace('{g}', 600), run: () => sternReno(b) }, { id: 'later', label: tx(M.spaeter), run() { } }] }); return true; }
    if (!F.reno_sternwarte) { sternTurm(); return true; }
    if (id === 'lampe' && window.FUND && !FUND.has('linse') && G.S.day >= (K.qDay || 0) + 2) { const [x, y] = bCenter(b); FUND.reveal('linse', x, y + 20); return true; }
    if (id === 'epilog') { k2say(QT('epilog').scene, { after: () => { F.k2_epilog = 1; } }); return true; }
    return false;
  }
  if (b.t === 'rathaus' && id === 'lampe' && !F.lamp_key && !b.closed) { k2say(QT('lampe').key, { after: () => { F.lamp_key = 1; } }); return true; }
  if (b.t === 'rathaus' && id === 'stadtfest' && !G.S.stat.stadtfest && !b.closed) { festSheet(); return true; }
  const mi = main('milo'), mjob = mi && mi.job && SIM.bOf(mi.job), shopCat = x => ['shops', 'food'].includes((G.BDEF[x.t] || {}).cat) && !x.closed, anyShop = G.S.b.some(shopCat), miloShop = mjob ? mjob.id === b.id : anyShop ? shopCat(b) : (b.t === 'rathaus' && F.lamp_key);   // Milos Laden – sonst jeder Laden, ohne Laden kommt Milo ins Rathaus
  if (id === 'lampe' && miloShop && !F.lamp_brenner) { k2say(QT('lampe').brenner, { after: () => k2say(QT('lampe').brenner2, { after: () => { F.lamp_brenner = 1; } }) }); return true; }
  if (b.t === 'polizei' && (b.lv || 1) >= 2 && (curCase() || Object.keys(K.fall).length)) { tafel(curCase() || Object.keys(K.fall).pop()); return true; }
  return false;
}
// Postfach im Kapitel 2: Startbrief, Almas Spur-Brief
function k2read(it) {
  if (!window.K2TXT) return false;
  if (it.k2start) { const B = K2T.brief, w = whoOf(R); if (it.done || (+G.S.flags.kapitel || 1) >= 2) { say({ who: w.who, portraitLook: w.portraitLook, lines: it.lines, mood: 'nett' }); return true; }
    say({ who: w.who, portraitLook: w.portraitLook, lines: it.lines.concat([tx(B.note)]), mood: 'nett', choices: [{ id: 'k2go', label: tx(B.begin), run: () => k2begin(it) }, { id: 'later', label: tx(B.later), run: () => { it.read = 0; } }] }); return true; }
  if (it.k2spur) { const [c, sid] = it.k2spur.split('.'), sp = K2T.FALL[c] && K2T.FALL[c].spuren.find(x => x.id === sid); const w = k2who(it.key || 'alma'); const ch = sp && !k2().fall[c] ? spurChoices(c, sp) : null; say(Object.assign({ who: it.who || w.who, portraitLook: w.portraitLook, lines: it.lines, mood: 'idee', letter: true }, ch ? { after: ch.after, choices: ch.choices } : {})); return true; }
  return false;
}
// ---------- Anträge im Postfach („Ich mache mir Sorgen um …“): immer lösbar, Weggezogene grau, Erledigte mit Haken ----------
const pnameOf = it => it.pname || ((it.lines && it.lines[0] || '').match(/um (.+?)\./) || (it.lines && it.lines[0] || '').match(/about (.+?)\./) || [])[1] || t('s_jemand');
const ANT = { gone: L('erledigt – {n} ist nicht mehr in Fogwick', 'done – {n} no longer lives in Fogwick'), done: L('erledigt – geholfen', 'done – helped') };
{ const st2 = document.createElement('style'); st2.textContent = '.kp-it.k2-erl{opacity:.62;filter:grayscale(.6)}.kp-it .k2-hk{display:inline-block;width:10px;height:5px;border-left:3px solid #2c6a1c;border-bottom:3px solid #2c6a1c;transform:rotate(-45deg);margin:0 6px 3px 2px}'; document.head.appendChild(st2); }
function antragState(it) { if (!it || !it.help || !it.pid) return null; if (it.helped) return 'done'; const p = SIM.personById(it.pid); if (!p) { it.gone = 1; return 'gone'; } return 'open'; }
function k2antrag() { for (const it of G.S.post || []) if (it.help && it.pid && !it.helped && !SIM.personById(it.pid) && !it.gone) { it.gone = 1; it.read = 1; } }
function antragRead(it) {
  const s = antragState(it); if (!s) return false; const w = whoOf(it.key || R), d = { who: it.who || w.who, portraitLook: w.portraitLook, lines: it.lines.slice(), mood: it.mood || 'wolke' };
  if (s === 'gone') { const nmP = pnameOf(it); d.lines.push(tx(ANT.gone).replace('{n}', nmP)); d.choices = [{ id: 'ok', label: 'OK', run() { } }]; say(d); return true; }
  if (s === 'done') { d.lines.push(tx(ANT.done)); d.choices = [{ id: 'file', label: t('s_ui_file'), run: () => ui.file({ id: it.pid }) }, { id: 'ok', label: 'OK', run() { } }]; say(d); return true; }
  const p = SIM.personById(it.pid); it.pname = it.pname || PEOPLE.name(p);
  d.choices = [{ id: 'help', label: t('s_helpBtn'), run: () => { if (G.helpPerson(it.pid)) { it.helped = 1; it.read = 1; } } }, { id: 'file', label: t('s_ui_file'), run: () => ui.file({ id: it.pid }) }, { id: 'later', label: t('s_ui_later'), run: () => { } }]; say(d); return true;
}
// Postfach-Liste schmücken (Fenster gehört ui.js): erledigt = Haken, weggezogen = grau mit Hinweis
new MutationObserver(() => { const sh = document.getElementById('sheet'); if (!sh || sh.hidden || !G.S) return; const items = sh.querySelectorAll('.kp-it[data-po]:not([data-k2])'); if (!items.length) return;
  items.forEach(el => { el.dataset.k2 = 1; const it = (G.S.post || []).find(x => x.id === +el.dataset.po); const s = antragState(it); if (!s || s === 'open') return; el.classList.add('k2-erl');
    const b = el.querySelector('span b'); if (b) { const hk = document.createElement('i'); hk.className = 'k2-hk'; b.prepend(hk); } const sm = el.querySelector('small'); if (sm) sm.textContent = tx(s === 'gone' ? ANT.gone : ANT.done).replace('{n}', pnameOf(it)); }); }).observe(document.body, { childList: true, subtree: true });
const K2 = window.K2 = {
  Q2, get on() { return k2on(); }, get scene() { return sceneOn(); }, get state() { return G.S ? k2() : null; }, tafel, festSheet, finale, fireworks, placeStern, bankType, STUFE2,
  onCut(g, o) { const q = k2cur(); if (!q || q.id !== 'lampe' || g !== 'huegel' || !window.FUND || FUND.has('linse')) return; const n = ((G.S.flags.fundCut || {}).huegel || 0) - (k2().cut0 || 0); if (n >= 2) FUND.reveal('linse', o.x * 16 + 8, o.y * 16 + 8); },
  get current() { const q = k2cur(); if (!q) return null; const [a, b] = progress(q), h = k2hint(q); return { id: 'k2_' + q.id, title: tx(QT(q.id).t), goal: k2goal(q) + (h ? ' — ' + h : ''), hint: h, cur: a, max: b, gold: q.gold, index: k2().i, total: Q2.length, chapter: 2 }; },
  get list() { const K = k2(); return Q2.map((q, i) => ({ id: 'k2_' + q.id, title: tx(QT(q.id).t), goal: k2goal(q) + (i === K.i && k2hint(q) ? ' — ' + k2hint(q) : ''), done: !!K.done[q.id], active: i === K.i, gold: q.gold })); },
};

const STORY = window.STORY = {
  _tafel: c => tafel(c),   // Test/Dev
  mains, quests, LETTERS, WM, LEGENDE, tx, say, dialog, letter, progress, chapterEnd,
  get current() { if (k2on()) return K2.current; const q = cur(); if (!q) return null; const [a, b] = progress(q); const h = hint(q); return { id: q.id, title: tx(q.title), goal: tx(q.goal) + (h ? ' — ' + h : ''), hint: h, cur: a, max: b, gold: q.gold, index: st().i, total: quests.length }; },
  get list() { if (k2on()) return K2.list; return quests.map((q, i) => ({ id: q.id, title: tx(q.title), goal: tx(q.goal) + (i === st().i && hint(q) ? ' — ' + hint(q) : ''), done: !!st().done[q.id], active: i === st().i, gold: q.gold })); },
  get showing() { return showing; }, get tutorial() { return tutorial(); }, get scene() { try { return sceneOn(); } catch (e) { return false; } },   // Story-Szene läuft (lern.js wartet)
  boot(fresh) { queue.length = 0; showing = null; const F = G.S.flags;
    if (fresh && F.free) { G.releaseRosie(); setTimeout(() => window.ui && ui.toast && ui.toast(t('s_free_hello')), 1800); }
    else if (fresh) { F.arrival = 1; setTimeout(() => { if (!window.REGIE || !REGIE.enabled || !REGIE.play(arrivalScript(), { done: () => { G.S.flags.arrival = 0; } })) F.arrival = 0; }, 900); setTimeout(() => { G.S.flags.arrival = 0; }, 16000); } for (const q of quests) { I18N.de['g_' + q.id] = q.title.de; I18N.en['g_' + q.id] = q.title.en; } I18N.de.allGoals = 'Kapitel 1 geschafft!'; I18N.en.allGoals = 'Chapter 1 complete!'; },
  update() { update(); slow(); try { k2update(); k2slow(); } catch (e) { console.warn('k2', e); } },
  onMonth(rec) { try { k2month(); } catch (e) { /* egal */ } if (tutorial()) return; const c = rec.sum < 0 ? 0 : rec.sum < 250 ? 1 : 2; letter('bilanz', { m: rec.name, s: (rec.sum > 0 ? '+' : '') + rec.sum, g: rec.gold, p: rec.pop, a: rec.ansehen, h: rec.herz, c: tx(BILANZ_C[c]) }, { balance: rec }); },
  onPressure(p) { if (tutorial()) { p.warned = 0; return; } if (G.S.day - (G.S.flags.druckDay || -9) < 2) { p.warned = 0; return; } G.S.flags.druckDay = G.S.day; const d = G.person(p); letter('druck', { n: PEOPLE.name(p), w: d.pressureText.replace(/^[^:]*: /, '') }, { pid: p.id, choices: [{ id: 'help', label: t('s_helpBtn'), run: () => G.helpPerson(p.id) }, { id: 'file', label: t('s_ui_file'), run: () => STORY.openFile(p) }, { id: 'later', label: t('s_ui_later'), run() { } }] }); },
  openFile(p) { const d = G.person(p); if (!d) return; G.S.stat.fileOpen = (G.S.stat.fileOpen || 0) + 1; if (window.ui && ui.file) ui.file(d); },
  // Antippen: Rathaus-Menü, geschlossene Gebäude, leere Läden; true = erledigt (sonst normales Info-Fenster)
  tapBuilding(b) {
    if (k2tap(b)) return true;
    const d = G.BDEF[b.t], info = G.buildingInfo(b);
    if (b.t === 'bushalt' && window.FLICK) { window.FLICK = null; G.S.flags.flickSeen = 1; G.debug.fame(2, 'wilma'); ui.toast && ui.toast(t('s_lamp_tap')); window.LERN && LERN.done('nacht'); return true; }
    if (b.t === 'bushalt') { if (ui.arrivals) ui.arrivals(); return true; }
    if (b.closed) { dialog(R, [L(b.t === 'rathaus' ? 'Unser altes Rathaus. Mit etwas Farbe und einem dichten Dach wird es wieder das Herz der Verwaltung.' : '„{b}“ – steht schon lange leer. Staubig, aber die Mauern sind gut. Sollen wir das Haus herrichten?', b.t === 'rathaus' ? 'Our old town hall. With some paint and a tight roof it will be the heart of our town administration again.' : '“{b}” has stood empty for a long time. Dusty, but the walls are sound. Shall we restore it?')], { p: { b: G.name(b.t) }, mood: 'idee', choices: [{ id: 'reno', label: info.reno ? t('s_btnReno', { g: info.reno }) : t('s_btnRenoFree'), run: () => G.renovate(b) }, ...(ui.moveB ? [{ id: 'move', label: t('s_mv_btn'), run: () => setTimeout(() => ui.moveB(b), 50) }] : []), { id: 'later', label: t('s_ui_later'), run() { } }] }); return true; }
    if (b.t === 'rathaus') { const c = [{ id: 'fest', label: t('s_rh_fest'), run: () => G.startFest() }, { id: 'tax', label: t('s_rh_tax'), run: () => (ui.taxes || ui.tax || ui.money).call(ui) }, { id: 'bilanz', label: t('s_rh_bilanz'), run: () => (ui.balance || ui.money).call(ui) }, { id: 'post', label: t('s_rh_post') + (G.post.unread ? ' (' + G.post.unread + ')' : ''), run: () => ui.post && ui.post('post') }, { id: 'wunsch', label: t('s_rh_wunsch'), run: () => ui.post && ui.post('wish') }, ...(window.BRETT && BRETT.on ? [{ id: 'brett', label: t('s_rh_brett'), run: () => ui.goals() }] : []), { id: 'zuzug', label: t('s_rh_zuzug'), run: () => ui.policy && ui.policy() }, ...(ui.moveB ? [{ id: 'move', label: t('s_mv_btn'), run: () => setTimeout(() => ui.moveB(b), 50) }] : []), { id: 'close', label: t('s_ui_close'), run() { } }]; const ns = G.nextStage;
      dialog(R, [L('Was darf es sein? ' + (ns ? 'Bis zum Markt fehlen uns noch: {p} Einwohner, {a} Ansehen{f}.' : 'Markt Fogwick – klingt das nicht herrlich?'), 'What shall it be? ' + (ns ? 'To become a market town we still need: {p} residents, {a} renown{f}.' : 'Fogwick, market town – doesn\u2019t that sound grand?'))], { p: ns ? { p: Math.max(0, ns.pop - ns.popNow), a: Math.max(0, ns.ansehen - ns.ansehenNow), f: ns.fest ? '' : tx(L(' und ein Fest', ' and a festival')) } : null, mood: 'nett', choices: c, menu: 'rathaus' }); return true; }
    if (d.lease && b.betrieb === 'leer') { dialog(R, [L('{b} steht leer – es fehlt jemand, der den Laden führt. Ein Pächter zahlt sichere Pacht und macht sein eigenes Ding. Als Stadtbetrieb bleibt der ganze Ertrag bei uns, aber auch die Kosten und das Risiko.', 'The {b} stands empty – it needs someone to run it. A tenant pays safe rent and does their own thing. As a town business the full takings stay with us, but so do the costs and the risk.')], { p: { b: G.name(b.t) }, mood: 'idee', choices: [{ id: 'stadt', label: t('s_btnStadt'), run: () => G.setBetrieb(b, 'stadt') }, { id: 'wait', label: tx(L('Auf Pächter warten', 'Wait for a tenant')), run() { } }, ...(ui.moveB ? [{ id: 'move', label: t('s_mv_btn'), run: () => setTimeout(() => ui.moveB(b), 50) }] : [])] }); return true; }
    return false;
  },
  tapApplicant(q) { if (ui.arrivals) return ui.arrivals();
    const a = q.members[0], lines = q.members.map(m => t('s_app_line', { n: PEOPLE.name(m), a: m.age, j: t('s_arch_' + m.arch) }));
    const head = (q.members.length > 1 ? t('s_fam', { n: a.last }) + ' (' + q.members.length + ')' : PEOPLE.name(a)) + ' – ' + G.person(a).wish + ' · ' + t('s_app_konto', { g: Math.round(q.members.reduce((s, m) => s + Math.max(0, m.geld), 0)) });
    const homes = G.freeHomes(q.members.length).map(b => ({ b, ck: G.homeCheck(q.id, b.id) })).filter(x => x.ck.ok).sort((x, y) => (y.ck.wish ? 1 : 0) - (x.ck.wish ? 1 : 0) || G.BDEF[x.b.t].miete - G.BDEF[y.b.t].miete).slice(0, 3);
    const ch = homes.map(x => ({ id: 'home' + x.b.id, homeId: x.b.id, label: t('s_app_free', { b: G.name(x.b.t), n: G.freeIn(x.b), m: Math.round(G.BDEF[x.b.t].miete * (x.b.mf || 1)) }) + (x.ck.wish ? t('s_app_fit') : ''), run: () => G.acceptImmigrant(q.id, x.b.id) }));
    ch.push({ id: 'later', label: t('s_ui_later'), run() { } }, { id: 'reject', label: t('s_app_reject'), run: () => G.rejectImmigrant(q.id) });
    say({ who: PEOPLE.name(a), portraitLook: PEOPLE.lookNow(a), lines: [head, lines.join(' · ') + (homes.length ? '' : ' — ' + t('s_app_none'))], mood: homes.length ? 'nett' : 'naja', choices: ch, applicant: q, person: G.person(a) }); return true;
  },
  tapWilma() {
    const F = G.S.flags;
    if (F.wm === 1) { F.wm = 2; G.debug.stat('wilmaTold'); dialog('wilma', WM.told, { mood: 'angst' }); dialog(R, WM.rosieLamp, { mood: 'idee' }); if (!F.wilmaTalk) { F.wilmaTalk = 1; G.debug.fame(5, 'wilma'); } return true; }
    if (F.wm === 2) { dialog('wilma', WM.waiting, { mood: 'angst' }); return true; }
    if (F.wm === 3) { wmFinale(true); return true; }
    if (F.wm === 4 && window.FUND && FUND.wilmaTap()) return true;   // nach der Mission: Wilma führt zu einem Fundstück (js/fund.js)
    letter('wilmaTap', null); if (!F.wilmaTalk) { F.wilmaTalk = 1; G.debug.fame(5, 'wilma'); } return true;
  },
  readPost(id) { const it = G.post.read(id); if (!it) return; if (it.board) { ui.post && ui.post('wish'); return; } if (k2read(it) || antragRead(it)) return; const w = window.K2TXT ? k2who(it.key || R) : whoOf(it.key || R); const d = { who: it.who || w.who, portraitLook: w.portraitLook, lines: it.lines, mood: it.mood || 'nett', letter: it.key !== R };
    const bc = it.bau ? SIM.antragChoices(it) : it.gruend ? SIM.gruendChoices(it) : null; if (bc) d.choices = bc.concat([{ id: 'later', label: t('s_ui_later'), run: () => { } }]);
    else if (it.help && it.pid) { const pp = SIM.personById(it.pid); if (pp && pp.stress > 60) d.choices = [{ id: 'help', label: t('s_helpBtn'), run: () => G.helpPerson(it.pid) }, { id: 'file', label: t('s_ui_file'), run: () => ui.file({ id: it.pid }) }, { id: 'later', label: t('s_ui_later'), run: () => { } }]; }
    else if (it.pid && SIM.personById(it.pid)) d.choices = [{ id: 'file', label: t('s_ui_file'), run: () => ui.file({ id: it.pid }) }, { id: 'ok', label: 'OK', run: () => { } }];
    say(d); },
  // Lage-Wert: Rosie erklärt die Kreise beim ersten Hausbau nach dem Bus – vor dem Bau-Schatten, nicht mittendrin
  // Lage-Erklärung übernimmt jetzt der Lern-Helfer (js/lern.js) – kein Dialog mehr vor dem Bau-Schatten
  onTool() { return false; },
  get side() { const F = G.S.flags; if (!(F.wm >= 1 && F.wm <= 3)) return null; const h = G.S.time * 24, nt = h >= 22 || h < 3; return { id: 'wilma', title: tx(WM.title), goal: tx(WM.goals[F.wm - 1]), step: F.wm, max: 3, short: tx(F.wm === 1 ? (nt ? L('tippe Wilma an', 'tap Wilma') : L('warte auf die Nacht', 'wait for the night')) : F.wm === 2 ? L('Laterne an die Haltestelle', 'lamp at the bus stop') : L('nachts zur Haltestelle', 'bus stop at night')) }; },
};
G.on('event', e => { const F = G.S.flags; if (e.type === 'built' && e.b && G.BDEF[e.b.t].cap && F.lageTip === 1) { F.lageTip = 2; F.mieteOk = 1; window.SND && SND.play('brief');
  G.post.add({ kind: 'info', who: whoOf(R).who, key: R, title: tx(L('Tipp: die Miete', 'Tip: the rent')), lines: [tx(L('Noch ein Tipp: Tippe ein Wohnhaus an – dort kannst du jetzt die Miete einstellen.', 'One more tip: tap a home – you can now set its rent there.')), tx(L('„Normal“ macht die Leute glücklich. „Höher“ bringt mehr Geld, und in guter Lage bleiben sie trotzdem zufrieden. „Sehr hoch“ vertreibt sie irgendwann.', '“Normal” keeps people happy. “Higher” brings more money, and in a good location they stay content. “Very high” drives them away one day.'))] }); } });
G.on('event', e => { if (e.type === 'lease' && !e.p.main && !G.S.flags.pachtBrief && !tutorial()) { G.S.flags.pachtBrief = 1; letter('pacht', { n: e.p.first, b: G.name(e.b.t) }); } });
}
