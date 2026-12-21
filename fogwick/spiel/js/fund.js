// fund.js – Fundstücke: kleine versteckte Geschichten in der Stadt
// Nichts liegt sichtbar herum (Startbild hat keine Fundstücke). Funde entstehen durch Handlungen:
//   baum   – beim Fällen/Roden des n-ten Baums in einem Gebiet
//   ausbau – beim n-ten Ausbau eines Gebäudes im Gebiet
//   kauf   – beim Kauf des Gebiets (der Nebel gibt etwas frei)
//   wilma  – Wilma (Geist) führt in einer ihrer seltenen Nächte dorthin
//   gluehwurm – nachts schwirrt ein heller Glühwürmchen-Schwarm; antippen
// Speicher: S.flags.fund = { id: Tag }. API: window.FUND = { LIST, TOTAL, found(), open(), reveal(id, x, y), tapAt(X, Y), cut(o), … }
(() => {
  const L = () => (window.LANG === 'en' ? 'en' : 'de');
  const nm = s => String(s).split('{name}').join(((window.player && player()) || {}).name || (L() === 'en' ? 'Mayor' : 'Bürgermeister'));
  // gebiet: 'tal' = altes Tal (Start, nur durch Ausbau/Bäume am Rand), sonst GEBIET-id
  // 30 Stücke (Texte: konzept/Fundstuecke Texte.md). kette = kleine Geschichte (KETTEN unten), nach = erst nach diesem Stück findbar.
  const FD = (id, gebiet, how, n, ico, kette, reward, de, en, x) => Object.assign({ id, gebiet, how, n, ico, kette, reward, de, en }, x || {});
  const LIST = [
    FD('zeitkapsel', 'tal', 'ausbau', 1, 'dose', 'frueher', { gold: 300, fame: 4 }, ['Zeitkapsel von 1955', 'Die Arbeiter stoßen auf eine Blechdose. Darin: Zeitungsausschnitte vom Grand Hotel, ein Knopf und ein Zettel. „Wer das findet, soll gut auf Fogwick aufpassen. – A. C.“'], ['Time capsule from 1955', 'The builders hit a tin box. Inside: clippings about the Grand Hotel, a button and a note. “Whoever finds this, take good care of Fogwick. – A. C.”']),
    FD('liebesbrief', 'tal', 'ausbau', 3, 'brief', 'rosie', { fame: 8, herz: 3 }, ['Liebesbrief im Keller', 'Hinter einem losen Ziegel steckt ein Brief. „Liebe Rosie, ich habe dich beim Tanzfest gesehen. Ich habe mich nicht getraut. Darum schreibe ich.“ Den solltest du Rosie bringen, {name}.'], ['Love letter in the cellar', 'Behind a loose brick sits a letter. “Dear Rosie, I saw you at the dance. I didn’t dare. So I’m writing.” You should take this to Rosie, {name}.'],
      { rosie: 1, say: ['rosi', ['Den hat er nie abgeschickt! Vierzig Jahre verheiratet, und der Feigling versteckt seinen ersten Brief im Keller.', 'He never sent it! Forty years married, and the coward hides his first letter in the cellar.']] }),
    FD('tanzkarte', 'tal', 'ausbau', 5, 'karte', 'rosie', { gold: 150, herz: 3 }, ['Tanzkarte vom Grand Hotel', 'Eine Tanzkarte, Sommer 1938. Zwölf Zeilen für zwölf Tänze. In jeder Zeile steht derselbe Name, immer schüchterner geschrieben: „A. Crane“.'], ['Dance card from the Grand Hotel', 'A dance card, summer 1938. Twelve lines for twelve dances. Every line holds the same name, written more shyly each time: “A. Crane”.'],
      { nach: 'liebesbrief', say: ['rosi', ['Zwölf Tänze. Er ist mir elfmal auf den Fuß getreten. Beim zwölften habe ich Ja gesagt.', 'Twelve dances. He stepped on my foot eleven times. At the twelfth I said yes.']] }),
    FD('spielmuenze', 'tal', 'ausbau', 7, 'token', 'sommer', { gold: 100 }, ['Spielmünze „Fun Palace“', 'Eine Messingmünze: „Fun Palace – 1 Spiel“. Jemand hat sie für den großen Tag aufgehoben. Der Tag kam nie – der Automat war immer besetzt.'], ['“Fun Palace” token', 'A brass token: “Fun Palace – 1 Play”. Someone saved it for the big day. The day never came – the machine was always taken.']),
    FD('laterne', 'wald', 'baum', 3, 'laterne', 'zug', { gold: 200, fame: 3 }, ['Alte Bahnsteig-Laterne', 'Unter Moos und Nadeln liegt eine verbeulte Laterne. Auf dem Blech steht „Fogwick Hbf.“ Der Griff ist klein – wie für eine Kinderhand.'], ['Old platform lamp', 'Under moss and needles lies a dented lantern. The tin reads “Fogwick Stn.” The handle is small – as if made for a child’s hand.']),
    FD('muetze', 'wald', 'baum', 6, 'muetze', 'junge', { fame: 5, herz: 2 }, ['Mütze des Lampenjungen', 'Eine kleine Dienstmütze mit Messingknopf. Innen ist ein Name eingenäht, fast verblichen: „Arthur C.“ Daneben, mit Tinte: „Licht an bis zum letzten Zug.“'], ['The lamp boy’s cap', 'A small uniform cap with a brass button. A name is sewn inside, nearly faded: “Arthur C.” Next to it, in ink: “Light on until the last train.”'], { nach: 'laterne' }),
    FD('baumhaus', 'wald', 'baum', 9, 'brett', 'junge', { gold: 150, herz: 2 }, ['Brett vom Baumhaus', 'Ein altes Brett mit eingeritzten Punkten und Linien. Es sind Sternbilder. Darunter steht krakelig: „Großer Wagen. Kleiner Wagen. Mein Wagen.“'], ['Treehouse plank', 'An old plank with carved dots and lines. They are constellations. Below, in a child’s scrawl: “Big Dipper. Little Dipper. My Dipper.”']),
    FD('tapetrotter', 'wald', 'baum', 12, 'player', 'sommer', { gold: 150 }, ['TapeTrotter mit leeren Batterien', 'Ein tragbarer Kassettenspieler, orange Kopfhörer, Batterien leer. Jemand ist hier joggen gegangen und ohne Musik heimgekommen. Im Fach steckt noch eine Kassette: „Lauf-Mix 3“.'], ['TapeTrotter with flat batteries', 'A portable tape player, orange headphones, batteries dead. Someone went jogging here and came home without music. A tape is still inside: “Running Mix 3”.']),
    FD('fahrrad', 'wiese', 'baum', 2, 'rad', 'junge', { gold: 150, fame: 3 }, ['Kinderfahrrad mit Namensschild', 'Zwischen den Wurzeln steckt ein rostiges Kinderrad. Auf dem Blechschild steht: „Arthur, 7 Jahre“. An der Lenkstange hängt noch eine Klingel. Sie geht, {name}.'], ['Child’s bike with a name tag', 'A rusty child’s bike is stuck between the roots. The tin tag reads: “Arthur, age 7”. A bell still hangs on the handlebar. It works, {name}.'],
      { say: ['rosi', ['Mit dem ist er in den Bach gefahren. Er hat es mir fünfzig Jahre später noch übel genommen. Dem Bach.', 'He rode that into the brook. Fifty years on he still held a grudge. Against the brook.']] }),
    FD('gluehglas', 'wiese', 'gluehwurm', 0, 'glas', 'frueher', { gold: 100, herz: 2 }, ['Glühwürmchen-Glas', 'Mitten im Schwarm liegt ein Einmachglas mit Löchern im Deckel. Jemand hat hier früher Sommernächte eingefangen. Und am Morgen wieder freigelassen – der Deckel ist nie zugeschraubt worden.'], ['Firefly jar', 'In the middle of the swarm lies a jar with holes in the lid. Someone used to catch summer nights here. And set them free by morning – the lid was never screwed shut.']),
    FD('postkarte', 'wiese', 'baum', 5, 'postkarte', 'frueher', { fame: 4 }, ['Postkarte von 1924', 'Eine Ansichtskarte, nie abgeschickt. Vorne: das Tal unter blauem Himmel. „Grüße aus dem sonnigen Fogwick!“ Sonnig? Hier?'], ['Postcard from 1924', 'A picture postcard, never sent. On the front: the valley under a blue sky. “Greetings from sunny Fogwick!” Sunny? Here?']),
    FD('mixtape', 'wiese', 'ausbau', 2, 'kassette', 'sommer', { gold: 100, herz: 2 }, ['Kassette „Sommer ’84 – Seite A“', 'Eine Mixkassette, mit Kugelschreiber beschriftet. Die Herzen auf der Hülle sind dreimal nachgezogen. Seite B ist leer. Da hat jemand der Mut verlassen.'], ['Tape “Summer ’84 – Side A”', 'A mixtape, labelled in ballpoint. The hearts on the sleeve are traced over three times. Side B is blank. Someone’s courage ran out there.']),
    FD('flaschenpost', 'see', 'kauf', 0, 'flasche', 'zug', { gold: 200, herz: 3 }, ['Flaschenpost am See', 'Der Nebel hebt sich, und eine Flasche treibt ans Ufer. Das Papier darin ist trocken geblieben. „Ich warte am Bahnsteig. Komm bald. – W.“'], ['Message in a bottle', 'The fog lifts, and a bottle drifts ashore. The paper inside has stayed dry. “I’m waiting on the platform. Come soon. – W.”']),
    FD('handschuh', 'see', 'wilma', 0, 'handschuh', 'zug', { herz: 4, fame: 3 }, ['Ein Spitzenhandschuh', 'Wilma bleibt am Ufer stehen und zeigt auf das Schilf. Dort hängt ein weißer Handschuh aus Spitze. Nur der linke. Den rechten, sagt sie, hat sie jemandem zum Abschied mitgegeben.'], ['A lace glove', 'Wilma stops at the shore and points at the reeds. A white lace glove hangs there. Only the left one. The right, she says, she gave to someone as a keepsake.']),
    FD('hotelschluessel', 'see', 'baum', 4, 'schluessel', 'frueher', { gold: 200, fame: 3 }, ['Schlüssel „Zimmer 13“', 'Ein schwerer Schlüssel mit Messingschild: „Grand Hotel Fogwick – 13“. Zimmer mit Blick auf den Bahnsteig, steht klein darunter. Das Hotel steht leer. Aber irgendwer hat den Schlüssel poliert.'], ['Key “Room 13”', 'A heavy key with a brass fob: “Grand Hotel Fogwick – 13”. Room with platform view, it says in small print. The hotel stands empty. Yet someone has polished the key.']),
    FD('rollschuh', 'see', 'ausbau', 2, 'rollschuh', 'sommer', { gold: 100 }, ['Ein einzelner Rollschuh', 'Ein Rollschuh mit neonpinken Schnürsenkeln. Der Uferweg ist abschüssig. Der See ist nah. Mehr muss man nicht wissen.'], ['A single roller skate', 'One roller skate with neon-pink laces. The shore path slopes. The lake is close. That’s all you need to know.']),
    FD('schillinge', 'ost', 'baum', 1, 'muenzen', 'frueher', { gold: 500 }, ['Dose mit alten Schillingen', 'Beim Roden klappert es. Eine Keksdose voller alter Münzen, obenauf ein Zettel: „Für schlechte Zeiten.“ Die Zeiten werden gerade besser – ein kleines Startgeld für neue Pläne, {name}!'], ['Tin of old coins', 'Something rattles while clearing. A biscuit tin full of old coins, with a note on top: “For hard times.” Times are getting better – a little seed money for new plans, {name}!']),
    FD('fahrplan', 'ost', 'baum', 4, 'schild', 'zug', { gold: 150, fame: 3 }, ['Fahrplan-Tafel aus Email', 'Eine Tafel, weiß mit blauer Schrift. Die meisten Zeilen sind abgeplatzt. Eine ist gut zu lesen: „Abendzug von Marrow Junction – an 21:40“.'], ['Enamel timetable', 'A board, white with blue letters. Most lines have chipped away. One is clear to read: “Evening train from Marrow Junction – arr. 9:40 pm”.']),
    FD('ortsschild', 'ost', 'ausbau', 1, 'schild', 'frueher', { fame: 5 }, ['Das alte Ortsschild', 'Ein Holzschild, halb im Boden. „Fogwick – Luftkurort. 300 Sonnentage im Jahr.“ Jemand hat später mit Kreide ein Fragezeichen dazugemalt.'], ['The old town sign', 'A wooden sign, half in the ground. “Fogwick – Health Resort. 300 days of sunshine a year.” Someone later added a question mark in chalk.'],
      { say: ['rosi', ['Ach, alte Schilder übertreiben.', 'Oh, old signs exaggerate.']] }),
    FD('wuerfel', 'ost', 'baum', 7, 'wuerfel', 'sommer', { gold: 100 }, ['Der gelöste Drehwürfel', 'Ein bunter Drehwürfel, alle Seiten einfarbig. Sieht gelöst aus. Bei genauem Hinsehen: Die Aufkleber wurden abgezogen und neu geklebt. Einer klebt schief.'], ['The solved twist cube', 'A colourful twist cube, every side one colour. Looks solved. On closer inspection: the stickers were peeled off and stuck back on. One is crooked.']),
    FD('werksmarke', 'bach', 'kauf', 0, 'marke', 'werk', { gold: 200, fame: 3 }, ['Stempelmarke Nr. 117', 'Der Nebel gibt den Bach frei. Im Kies glänzt eine Blechmarke: „Hollow Works – 117“. Mit so einer hat man früher zur Schicht gestempelt. Sie ist nicht rostig.'], ['Clock-in tag no. 117', 'The fog lets go of the brook. In the gravel shines a tin tag: “Hollow Works – 117”. Workers once clocked in with these. It isn’t rusty.']),
    FD('fahrkarte', 'bach', 'baum', 3, 'ticket', 'zug', { gold: 150, herz: 3 }, ['Eine ungelochte Fahrkarte', 'Zwischen zwei Steinen klemmt ein Kartonkärtchen. „Marrow Junction – Fogwick, 2. Klasse, Dezember 1926.“ Kein Loch vom Schaffner. Diese Reise hat nie stattgefunden.'], ['An unpunched ticket', 'A little card is wedged between two stones. “Marrow Junction – Fogwick, 2nd class, December 1926.” No conductor’s punch. This journey never happened.']),
    FD('koffer', 'bach', 'ausbau', 2, 'anhaenger', 'zug', { herz: 4 }, ['Kofferanhänger „H. Ashby“', 'Ein Anhänger aus Leder, die Schnur ist gerissen. „H. Ashby. Zielbahnhof: Fogwick. Bitte nicht stürzen – Inhalt: ein Versprechen.“'], ['Luggage tag “H. Ashby”', 'A leather tag, its string snapped. “H. Ashby. Destination: Fogwick. Do not drop – contents: one promise.”'], { nach: 'fahrkarte' }),
    FD('murmeln', 'bach', 'gluehwurm', 0, 'murmel', 'junge', { gold: 100, herz: 2 }, ['Glasmurmeln im Bachbett', 'Die Glühwürmchen tanzen über einer Stelle im Wasser. Dort liegen sieben Glasmurmeln. In jeder ist ein kleiner Wirbel – wie eine Galaxie für die Hosentasche.'], ['Glass marbles in the brook', 'The fireflies dance above one spot in the water. Seven glass marbles lie there. Each holds a tiny swirl – like a galaxy for your pocket.']),
    FD('thermos', 'huegel', 'kauf', 0, 'kanne', 'rosie', { herz: 3, gold: 150 }, ['Thermoskanne mit zwei Bechern', 'Auf der Bank am Hang steht eine karierte Thermoskanne. Zwei Becher. In einen ist „A“ geritzt, in den anderen „R“. Der „R“-Becher ist noch warm.'], ['Thermos with two cups', 'On the bench on the slope stands a tartan thermos. Two cups. One is scratched with an “A”, the other with an “R”. The “R” cup is still warm.'], { ab: 2 }),
    FD('linse', 'huegel', 'story', 2, 'linse', 'werk', { gold: 200, fame: 4 }, ['Ersatzlinse in Ölpapier', 'Unter einem flachen Stein liegt ein Päckchen in Ölpapier. Eine geschliffene Linse, groß wie ein Teller, ohne einen Kratzer. Auf dem Papier steht: „Falls die erste bricht. Sie wird brechen. – A.“'], ['Spare lens in oilpaper', 'Under a flat stone lies a parcel in oilpaper. A ground lens, big as a plate, without a scratch. The paper reads: “In case the first one breaks. It will break. – A.”'], { ab: 2 }),
    FD('sternkarte', 'huegel', 'ausbau', 1, 'karte', 'rosie', { herz: 5, fame: 3 }, ['Arthurs Sternkarte', 'Eine handgezeichnete Karte des Himmels. Alle Sterne tragen ihre richtigen Namen. Bis auf einen kleinen im Nordosten. Neben dem steht: „Rosie“.'], ['Arthur’s star chart', 'A hand-drawn map of the sky. Every star bears its proper name. Except one small one in the north-east. Next to it: “Rosie”.'],
      { ab: 2, say: ['rosi', ['Er hat einen Stern nach mir benannt und es mir nie gesagt. Typisch. Ganz typisch.', 'He named a star after me and never told me. Typical. So typical.']] }),
    FD('logbuch', 'huegel', 'baum', 4, 'heft', 'werk', { fame: 4, herz: 2 }, ['Beobachtungsbuch', 'Ein Heft voller Einträge. Fast alle lauten gleich: „Kein Stern. Nebel. Lampe brennt.“ Auf der letzten Seite: „Ich sehe den Himmel nicht mehr. Aber sie sieht das Licht. Das genügt.“'], ['Observation log', 'A notebook full of entries. Nearly all read the same: “No stars. Fog. Lamp burning.” On the last page: “I can’t see the sky any more. But she can see the light. That is enough.”'], { ab: 2 }),
    FD('rohrstueck', 'huegel', 'baum', 6, 'rohr', 'werk', { fame: 5 }, ['Ein warmes Kupferrohr', 'Beim Roden kommt ein Rohr aus dem Hang. Es führt bergab, Richtung Osten. Leg die Hand drauf, {name}: Es ist warm. Und es summt ganz leise.'], ['A warm copper pipe', 'Clearing uncovers a pipe in the slope. It runs downhill, towards the east. Put your hand on it, {name}: it’s warm. And it hums, very softly.'], { ab: 2 }),
    FD('tagebuch', '*', 'wilma', 0, 'buch', 'zug', { fame: 6, herz: 4 }, ['Tagebuchseite von Arthur', 'Wilma schwebt davon und lässt eine vergilbte Seite zurück. „April 1959. Morgen nehme ich den letzten Zug. Wilma soll nicht umsonst warten. Ich bringe ihr eine Antwort – und wenn es dreißig Jahre zu spät ist.“'], ['A page from Arthur’s diary', 'Wilma drifts away, leaving a yellowed page. “April 1959. Tomorrow I’ll take the last train. Wilma shall not wait in vain. I’ll bring her an answer – even if it is thirty years late.”']),
  ];
  // Ketten: volle Kette → Bonus + kurzer Dialog
  const KETTEN = {
    zug: { de: 'Der Abendzug', en: 'The Evening Train', ids: ['flaschenpost', 'laterne', 'fahrplan', 'fahrkarte', 'koffer', 'handschuh', 'tagebuch'], bonus: { herz: 5 }, who: 'wilma', say: ['Du hast alles gefunden, was ich verloren habe. Sogar das, was ich nicht gesucht habe. Danke, {name}.', 'You found everything I lost. Even what I wasn’t looking for. Thank you, {name}.'] },
    rosie: { de: 'Rosie & Arthur', en: 'Rosie & Arthur', ids: ['liebesbrief', 'tanzkarte', 'thermos', 'sternkarte'], bonus: { herz: 5 }, who: 'rosi', say: ['Ein Brief, eine Tanzkarte, eine Kanne, ein Stern. So wenig braucht ein ganzes Leben, {name}.', 'A letter, a dance card, a flask, a star. That’s how little a whole life needs, {name}.'] },
    junge: { de: 'Arthur, der Junge', en: 'Arthur, the Boy', ids: ['fahrrad', 'murmeln', 'muetze', 'baumhaus'], bonus: { fame: 4 }, who: 'rosi', say: ['Ich habe ihn erst kennengelernt, als er sechsundzwanzig war. Jetzt kenne ich ihn auch mit sieben. Das ist ein Geschenk.', 'I only met him when he was twenty-six. Now I know him at seven, too. That’s a gift.'] },
    frueher: { de: 'Fogwick früher', en: 'Fogwick Long Ago', ids: ['postkarte', 'ortsschild', 'hotelschluessel', 'gluehglas', 'schillinge', 'zeitkapsel'], bonus: { fame: 6 }, who: 'alma', say: ['Dreihundert Sonnentage. Ich erinnere mich. Ich habe natürlich nicht hingeschaut.', 'Three hundred days of sunshine. I remember. I wasn’t looking, of course.'] },
    werk: { de: 'Die Sternwarte / Das Werk', en: 'The Observatory / The Works', ids: ['linse', 'logbuch', 'rohrstueck', 'werksmarke'], bonus: { fame: 3 }, who: 'otto', say: ['Warmes Rohr, blanke Marke, Licht im Osten. Ich lege eine neue Akte an. Eine dicke.', 'Warm pipe, shiny tag, light in the east. I’m opening a new file. A thick one.'] },
    sommer: { de: 'Sommer ’85', en: 'Summer ’85', ids: ['mixtape', 'tapetrotter', 'rollschuh', 'wuerfel', 'spielmuenze'], bonus: { fame: 3, herz: 2 }, who: 'milo', say: ['Kassette, Rollschuh, Würfel … Das ist kein Müll. Das ist ein Schaufenster! Darf ich?', 'Tape, skate, cube … That’s not rubbish. That’s a shop window! May I?'] },
  };
  const TOTAL = LIST.length;
  const BY = {}; for (const f of LIST) BY[f.id] = f;
  const S = () => window.G && G.S, F = () => { const s = S(); if (!s) return {}; s.flags.fund = s.flags.fund || {}; return s.flags.fund; };
  const has = id => !!F()[id];
  const areaOf = (x, y) => { if (x < 44 && y < 30) return 'tal'; const a = window.GEBIET && GEBIET.areaAt(x, y); return a ? a.id : null; };
  const owns = g => g === 'tal' || g === '*' || (window.GEBIET && GEBIET.has(g));
  const W = { trail: [], spark: null, glow: null };   // für render.js

  const ok = f => (!f.nach || has(f.nach)) && (!f.ab || ((S() && +S().flags.kapitel) || 1) >= f.ab);
  const chainN = k => KETTEN[k].ids.filter(has).length;
  const chainTxt = k => KETTEN[k][L()] + ' ' + chainN(k) + '/' + KETTEN[k].ids.length;
  // nach dem Fund: kurzer Satz einer Figur (z. B. Rosie), volle Kette → Bonus + Dialog (über STORY, wartet auf eine ruhige Lücke)
  function after(f) {
    const s = S(); if (!s || !window.STORY) return; const say = (who, de_en) => { try { STORY.dialog(who, [{ de: de_en[0], en: de_en[1] }], { mood: 'nett' }); } catch (e) { /* egal */ } };
    if (f.say) say(f.say[0], f.say[1]);
    const done = s.flags.fundK = s.flags.fundK || {};
    for (const k in KETTEN) { const K = KETTEN[k]; if (done[k] || !K.ids.includes(f.id) || chainN(k) < K.ids.length) continue; done[k] = s.day + 1; const b = K.bonus || {};
      if (b.gold) s.gold += b.gold; if (b.fame) try { G.debug.fame(b.fame, 'fund'); } catch (e) { /* egal */ } if (b.herz) try { G.addHerz(b.herz); } catch (e) { /* egal */ }
      try { window.ui && ui.toast && ui.toast((L() === 'en' ? 'Story complete: ' : 'Geschichte vollständig: ') + K[L()] + ' · ' + rewardText(b)); } catch (e) { /* egal */ }
      if (K.who && K.say) say(K.who, K.say); }
  }
  // Ausbau-Zähler von außen (z. B. Sternwarte hergerichtet = 1. Ausbau am Hügel)
  function ausbau(g, x, y) { const s = S(); if (!s) return; const cnt = s.flags.fundUp = s.flags.fundUp || {}; cnt[g] = (cnt[g] || 0) + 1; const f = LIST.find(f => f.how === 'ausbau' && f.gebiet === g && !has(f.id) && cnt[g] >= (f.n || 1) && ok(f)); if (f) reveal(f.id, x, y); }
  // ---------- Fund-Moment: Glitzer + Ton + Karte ----------
  function reveal(id, x, y) {
    const f = BY[id]; if (!f || has(id)) return false; const s = S(); if (!s) return false;
    F()[id] = s.day + 1;
    const r = f.reward || {};
    if (r.gold) s.gold += r.gold; if (r.fame) try { G.debug.fame(r.fame, 'fund'); } catch (e) { /* egal */ } if (r.herz) try { G.addHerz(r.herz); } catch (e) { /* egal */ }
    if (x != null) { W.spark = { x, y, t: 0 }; try { for (let i = 0; i < 24; i++) SIM.addP('spark', x + (Math.random() - 0.5) * 18, y + (Math.random() - 0.5) * 12, { z: 2 + Math.random() * 14, vx: (Math.random() - 0.5) * 14, vz: 14 + Math.random() * 22, life: 1.2 + Math.random(), col: i % 3 ? '#ffe9a0' : '#ffffff' }); } catch (e) { /* egal */ } }
    try { window.SND && SND.play('aufgabe'); } catch (e) { /* egal */ }
    setTimeout(() => card(f), x != null ? 700 : 100); setTimeout(() => after(f), x != null ? 900 : 300);
    try { G.emit && G.emit('event', { type: 'fund', id }); } catch (e) { /* egal */ }
    return true;
  }
  const TX = {
    de: { found: 'Fundstück!', ok: 'Schön!', all: 'Alle Fundstücke', title: 'Fundstücke', unknown: '???', hint: 'Noch nicht gefunden', close: 'Schließen', gold: '{g} G', fame: '+{f} Ansehen', herz: '+{h} Herz' },
    en: { found: 'Found something!', ok: 'Nice!', all: 'All finds', title: 'Finds', unknown: '???', hint: 'Not found yet', close: 'Close', gold: '{g} G', fame: '+{f} renown', herz: '+{h} heart' },
  };
  const tx = (k, o) => { let s = TX[L()][k]; for (const q in (o || {})) s = s.split('{' + q + '}').join(o[q]); return s; };
  // Pixel-Symbole (16×16 + automatische dunkle Umrandung, Palette wie die übrigen Spiel-Symbole)
  const IPAL = {"w": "#fff6dc", "y": "#ffd23c", "Y": "#c9872a", "g": "#6fd08a", "G": "#2e8a44", "d": "#1d5a2e", "n": "#a8703f", "N": "#5e3c22", "s": "#f3e0ae", "S": "#d4b072", "r": "#e0303a", "R": "#8a1420", "b": "#7ab4dc", "B": "#2c58b0", "a": "#b8c0c8", "A": "#6a7480", "l": "#fffbd0", "c": "#cfeef4", "C": "#8cc4d2", "o": "#ff9a30", "e": "#4a3a2a", "p": "#ff9ab0"}, IMAP = {"flasche": ["......nn........", "......NN........", "......gG........", ".....GgdG.......", ".....GgdG.......", "....GggddG......", "...GgwgggdG.....", "...GgwssssdG....", "...GgwsSSsdG....", "...GgwssssdG....", "...GggsSSsdG....", "...GggssssdG....", "...GggggggdG....", "...GdgggggdG....", "....GGGGGGG.....", "................"], "buch": ["................", "...ssssssssss...", "...sNNNNNsNNs...", "...ssssssssss...", "...sNNsNNNNNs...", "...ssssssssss...", "...sNNNNsNNNs...", "...ssssssssss...", "...sNNNNNNsss...", "...ssssssssss...", "...sNNNsNNNNs...", "...ssssssssSs...", "...sNNNNNsSSs...", "...ssssssSSs....", "...sssssSSs.....", "................"], "glas": ["................", "....AAAAAAAA....", "....aaAaaAaa....", "....AAAAAAAA....", "...cccccccccc...", "...cCCCCCCCCc...", "...cCClCCCCCc...", "...cClylCCyCc...", "...cCClCClylc...", "...cCCCCCClCc...", "...cCyCCCCCCc...", "...clylCClCCc...", "...cClCClylCc...", "...cwCCCCClCc...", "...cccccccccc...", "................"], "muenzen": ["................", "....yYy..yYy....", "...yYYYyyYYYy...", "..yYyYyyyyYyYy..", "..BBBBBBBBBBBB..", "..BbbbbbbbbbbB..", "..BbrrrrrrrrbB..", "..BbrwwrrwwrbB..", "..BbrrrrrrrrbB..", "..BbbbbbbbbbbB..", "..BBBBBBBBBBBB..", "..BbbbbbbbbbbB..", "..BbbbbbbbbbbB..", "..BBBBBBBBBBBB..", "................", "................"], "rad": ["................", "..NNN......AA...", "....r.....A.....", "....rrrrrrrr....", "....r.r...rr....", "...r...r.r.r....", "..AAAA..r..AAAA.", ".A..r.A.rYA.r..A", ".A...rAYYYAr...A", ".A....AYAYA....A", ".A....A...A....A", "..AAAA.....AAAA.", "................", "................", "................", "................"], "dose": ["................", "....aaaaaaaa....", "...aAAAAAAAAa...", "...aaaaaaaaaa...", "...AaaaaaaaaA...", "...AaasssssaA...", "...AaasNNNsaA...", "...AaasssssaA...", "...AaasNNNsaA...", "...AaasssssaA...", "...AaaaaaaaaA...", "...AaYaaaaYaA...", "...AaaaaaaaaA...", "....AAAAAAAA....", "................", "................"], "brief": ["................", "................", "..wwwwwwwwwwww..", "..wSwwwwwwwwSw..", "..wwSwwwwwwSww..", "..wwwSwwwwSwww..", "..wwwwrrwrrwww..", "..wwwwrrrrrwww..", "..wwwwwrrrwwww..", "..wwwSwwrwwSww..", "..wwSwwwwwwSww..", "..wSwwwwwwwwSw..", "..wwwwwwwwwwww..", "................", "................", "................"], "laterne": ["......AAAA......", "......A..A......", ".....eeeeee.....", "....eeeeeeee....", ".....eyyyye.....", ".....elyyle.....", ".....eylllye....", ".....eylllye....", ".....eyllye.....", ".....eyyyye.....", "....eeeeeeee....", ".....eeeeee.....", "......e..e......", "................", "................", "................"], "frage": ["................", "..SSSSSSSSSSSS..", "..SssssssssssS..", "..SssssNNNsssS..", "..SsssNsssNssS..", "..SsssssssNssS..", "..SssssssNsssS..", "..SsssssNssssS..", "..SsssssNssssS..", "..SssssssssssS..", "..SsssssNssssS..", "..SssssssssssS..", "..SSSSSSSSSSSS..", "................", "................", "................"]}, icoC = {}; Object.assign(IMAP, {"karte":["................",".sssssssssssss..",".sSSssssssssSs..",".ssssssssssssS..",".sNNNNNsssyssS..",".ssssssssyyysS..",".sNNNNNNssyssS..",".ssssssssssssS..",".sNNNNsNNNNssS..",".ssssssssssssS..",".sNNNNNNNsNNsS..",".ssssssssssssS..",".sNNNsNNNNNssS..",".sssssssssssSS..","..SSSSSSSSSSS...","................"],"ticket":["................","................","................",".oooooooooooooo.",".owwwwwwwwwwwwo.",".owNNNwNNNNwwwo.",".owwwwwwwwwwwwo.",".owNNNNNNwwbbwo.","..wwwwwwwwwbbwo.",".owNNNwNNNwwwwo.",".owwwwwwwwwwwwo.",".owNNNNwNNNNwwo.",".owwwwwwwwwwwwo.",".oooooooooooooo.","................","................"],"schild":["................",".BBBBBBBBBBBBBB.",".BwwwwwwwwwwwwB.",".BwBBBwBBwBBwwB.",".BwwwwwwwwwwwwB.",".BwBBwBBBBwBBwB.",".BwwwwwwwwwwwwB.",".BwBBBBwwBBBwwB.",".BwwwwwwwwwwwwB.",".BBBBBBBBBBBBBB.","...NN......NN...","...NN......NN...","...NN......NN...","...NN......NN...","..gGGg....gGGg..","................"],"anhaenger":["................",".........e......","........e.e.....",".......e...e....","....nnnnnnnnn...","...nnnnnnnnnnn..","...nnnNNNnnnnn..","...nnNsssNnnnn..","...nnnNNNnnnnn..","...nnnnnnnnnnn..","...nsssssssssn..","...nsNNNsNNNsn..","...nsssssssssn..","...nnnnnnnnnnn..","....NNNNNNNNN...","................"],"handschuh":["................","......w.w.......","....w.w.w.w.....","....w.w.w.w.....","....wcwcwcw.....","....wcwcwcw..w..","....wwwwwwww.w..","....wcwcwcwwww..","....wwwwwwwwww..","....wcwcwcwcww..",".....wwwwwwww...",".....wcwcwcww...",".....wwwwwwww...",".....ppppppp....",".....p.p.p.p....","................"],"murmel":["................","................","...bbb..........","..bBwbb...ooo...","..bbBbb..oYwoo..","..bbbBb..ooYoo..","...bbb...oooYo..","..........ooo...",".....ggg........","....gdwgg.......","....ggdgg..rrr..","....gggdg.rRwrr.",".....ggg..rrRrr.","...........rrr..","................","................"],"muetze":["................","................",".....BBBBBB.....","...BBBBBBBBBB...","..BBBBBBBBBBBB..","..BBBbbbbbbBBB..","..BBBBByyBBBBB..","..BBBBByYBBBBB..","..BBBBBBBBBBBB..","..AAAAAAAAAAAA..",".eeeeeeeeeeeeee.","..eeeeeeeeeeee..","................","................","................","................"],"brett":["................","................","nnnnnnnnnnnnnnnn","nNnnnnnnnnnnnnNn","nnnlnnnnlnnnnnnn","nnnnNlnnnnlnnnnn","nnnnnnlNnnnnlnnn","nnlnnnnnlnnnnnnn","nnnNnnnnnnNlnnnn","nnnnlnnnnnnnnlnn","nNnnnnnnnnnnnnNn","nnnnnnnnnnnnnnnn","NNNNNNNNNNNNNNNN","................","................","................"],"linse":["................",".....aaaaaa.....","...aaccccccaa...","..acclwcccccca..","..aclwwcccccCa..",".acclwccccccCCa.",".accccccccccCCa.",".accccccccccCCa.",".acccccccccCCCa.",".acccccccccCCCa.","..acccccccCCCa..","..accccccCCCCa..","...aaCCCCCCaa...",".....aaaaaa.....","................","................"],"heft":["................","...rrrrrrrrrr...","...rRwwwwwwwwr..","...rRwssssswwr..","...rRwwwwwwwwr..","...rRwNNNNNNwr..","...rRwwwwwwwwr..","...rRwNNNNwwwr..","...rRwwwwwwwwr..","...rRwNNNNNwwr..","...rRwwwwwwwwr..","...rRwNNNwwwwr..","...rRwwwwwwwwr..","...rrrrrrrrrrr..","................","................"],"kanne":["................","......AAAA......",".....AaaaaA.....","......AAAA......",".....rrrrrr.....",".....rRrrRr.....",".....rrrrrr.....",".....GGGGGG.....",".....rRrrRr.....",".....rrrrrr.....",".....GGGGGG.....",".....rRrrRr.....",".....rrrrrr.....",".....AAAAAA..ss.","............sSSs",".............ss."],"rohr":["................","................","................","oooooo..........","YoooooY.........","oYYYYYoo........","oooooooYo.......","......oooo......",".......oYoo.....","........oYoo....",".........oYooooo","..........oYYYYY","...........ooooo","................","...y......y.....","................"],"schluessel":["................","...yyyy.........","..yY..Yy........","..y....y........","..y....y........","..yY..Yy........","...yyyyy........","......yyyyyyyy..","......yYYYYYYy..","...........y.y..","...........yy...","................",".....SSSSS......",".....SNNNS......",".....SSSSS......","................"],"postkarte":["................","................",".wwwwwwwwwwwwww.",".wbbbbbbbbbwrrw.",".wbbllbbbbbwrrw.",".wbbllbbbbbwwww.",".wbbbbbbbbbwwww.",".wGGbbbbbGGwNNw.",".wgGGGbbGGgwwww.",".wgggGGGgggwNNw.",".wggggggggggwww.",".wwwwwwwwwwwNNw.",".wwwwwwwwwwwwww.","................","................","................"],"marke":["................",".......a........","......a.a.......",".....aaaaa......","....aAAAAAa.....","....aAaaaAa.....","....aaaaaaa.....","....aNaNNNa.....","....aNaaaNa.....","....aNaaNaa.....","....aNaaNaa.....","....aNaNaaa.....","....aaaaaaa.....",".....aAAAa......","................","................"],"kassette":["................","................",".eeeeeeeeeeeeee.",".ewwwwwwwwwwwwe.",".ewppppppppppwe.",".ewwwwwwwwwwwwe.",".ewwaaaaaaaawwe.",".ewwaeewwweawwe.",".ewwaeewwweawwe.",".ewwaaaaaaaawwe.",".eeeeeeeeeeeeee.","..eeAAAAAAAAee..","..eeeeeeeeeeee..","................","................","................"],"wuerfel":["................","......yyyy......","....yyyyyyyy....","..yyyyyyyyyyyy..","..rryyyyyyyybb..","..rrrryyyybbbb..","..rrrrrrbbbbbb..","..rrRrrrbbBbbb..","..rrrrrrbbbbbb..","..rrrRrrbbbbBb..","..rrrrrrbbbbbb..","..rrRrrrbbBbbb..","...rrrrrbbbbb...",".....rrrbbb.....","................","................"],"rollschuh":["................","....wwwww.......","....wpwpw.......","....wwwww.......","....wpwpw.......","....wwwwww......","....wwwwwwwww...","....wwwwwwwwww..","....pwwwwwwwww..","....wwwwwwwwww..","....AAAAAAAAAA..",".....AA....AA...","....ooo....ooo..","....oYo....oYo..","....ooo....ooo..","................"],"player":["................","...oooooooooo...","..o..........o..","..o..........o..",".ooo........ooo.",".ooo........ooo.",".ooo........ooo.","................","....AAAAAAAA....","....AaaaaaaA....","....AaeewaaA....","....AaeewaaA....","....AaaaaaaA....","....AbbAAAAA....","....AAAAAAAA....","................"],"token":["................",".....YYYYYY.....","...YYyyyyyyYY...","..YyyyyyyyyyyY..","..YyyYYyyYYyyY..",".YyyyYyyyYyyyyY.",".YyyyYyyyYyyyyY.",".YyyyYYyyYYyyyY.",".YyyyYyyyYyyyyY.",".YyyyYyyyYyyyyY.","..YyyYyyyYyyyY..","..YyyyyyyyyylY..","...YYyyyyyyYY...",".....YYYYYY.....","................","................"]});
  function icoURL(k) {
    if (icoC[k]) return icoC[k]; const rows = IMAP[k] || IMAP.frage, W = 18, sc = 3, g = [];
    for (let y = 0; y < W; y++) { g.push([]); for (let x = 0; x < W; x++) g[y].push(rows[y - 1] && rows[y - 1][x - 1] && rows[y - 1][x - 1] !== '.' ? rows[y - 1][x - 1] : '.'); }
    const c = document.createElement('canvas'); c.width = c.height = W * sc; const x2 = c.getContext('2d');
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const ch = g[y][x]; let col = ch !== '.' ? IPAL[ch] : null; if (!col && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g[y + b] && g[y + b][x + a] && g[y + b][x + a] !== '.')) col = '#3a2412'; if (col) { x2.fillStyle = col; x2.fillRect(x * sc, y * sc, sc, sc); } }
    try { icoC[k] = c.toDataURL(); } catch (e) { icoC[k] = ''; } return icoC[k];
  }
  const ICO = k => '<img class="fd-px" alt="" src="' + icoURL(k) + '">';
  function css() {
    if (document.getElementById('fd-css')) return; const st = document.createElement('style'); st.id = 'fd-css';
    st.textContent = '.fd-card{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(92vw,400px);max-height:92vh;overflow:auto;z-index:65;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px #5a3010,0 6px 0 2px rgba(45,22,6,.4),0 10px 22px rgba(30,15,5,.35);padding:10px 14px 12px;color:var(--ink,#4a2a12);font-family:Jx,Px,ui-monospace,monospace;font-size:19px;line-height:1.1}'
      + '.fd-card h3{margin:0 0 2px;font-size:24px;font-weight:400;color:var(--brass-hi,#7a4a10)}.fd-card .fd-k{font-size:16px;opacity:.75}.fd-card p{margin:6px 0 8px}.fd-card .fd-ico{float:right;margin:0 0 4px 8px}.fd-card .fd-ico .fd-px{width:72px;height:72px}.fd-px{image-rendering:pixelated;display:block}.fd-it .fd-px{width:40px;height:40px}'
      + '.fd-card .fd-rw{color:#2c6a1c;margin-bottom:8px}.fd-card .fd-row{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}.fd-card button{min-height:42px;min-width:96px;font-family:inherit}'
      + '.fd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px;margin:6px 0 8px}.fd-it{border:2px solid var(--wood,#8a5228);border-radius:8px;background:#fff6dc;min-height:64px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:12px;text-align:center;padding:2px;cursor:pointer}'
      + '.fd-it.no{background:#e9d6aa;color:#8a6a40;cursor:default}.fd-it b{font-weight:400}.fd-det{min-height:3.3em;font-size:17px}'
      + '@media (max-height:480px){.fd-grid{grid-template-columns:repeat(10,1fr)}.fd-it{min-height:48px}.fd-it .fd-px{width:30px;height:30px}}';
    document.head.appendChild(st);
  }
  function close() { document.querySelectorAll('.fd-card').forEach(e => e.remove()); }
  function rewardText(r) { const o = []; if (r.gold) o.push(tx('gold', { g: '+' + r.gold })); if (r.fame) o.push(tx('fame', { f: r.fame })); if (r.herz) o.push(tx('herz', { h: r.herz })); return o.join(' · '); }
  // Fund-Karte erst zeigen, wenn nichts anderes offen ist (Kaufkarte, Fenster, Dialog, Kamerafahrt); danach 0,5 s Tipp-Sperre
  const busyUI = () => !!document.getElementById('gb-card') || !!(window.ui && ui.open) || !!(window.STORY && STORY.showing) || !!(window.REGIE && REGIE.busy) || !!document.getElementById('sfb-panel') || !!(window.G && (G.ghost || G.tool));
  function card(f, n) {
    if (busyUI() && (n || 0) < 240) { setTimeout(() => card(f, (n || 0) + 1), 500); return; }
    css(); close(); const [t, d] = f[L()], c = document.createElement('div'); c.className = 'fd-card'; c.id = 'fd-found';
    c.innerHTML = '<div class="fd-k">' + tx('found') + ' (' + found().length + '/' + TOTAL + ')</div><span class="fd-ico">' + ICO(f.ico) + '</span><h3>' + t + '</h3><p>' + nm(d) + '</p><div class="fd-rw">' + rewardText(f.reward || {}) + '</div>'
      + '<div class="fd-row"><button class="fd-all">' + tx('all') + '</button><button class="pri fd-ok">' + tx('ok') + '</button></div>';
    document.body.appendChild(c); const t0 = performance.now(), lock = fn => ev => { if (performance.now() - t0 < 500) return; fn(ev); }; c.querySelector('.fd-ok').onclick = lock(close); c.querySelector('.fd-all').onclick = lock(open);
    c.addEventListener('pointerdown', e => e.stopPropagation());
  }
  // Sammelseite „Fundstücke“ (x/30) – für das Notizbuch: FUND.open()
  function open() {
    css(); close(); const c = document.createElement('div'); c.className = 'fd-card'; c.id = 'fd-book';
    let html = '<h3>' + tx('title') + ' · ' + found().length + '/' + TOTAL + '</h3><div class="fd-grid">';
    for (let i = 0; i < TOTAL; i++) { const f = LIST[i]; if (f && has(f.id)) html += '<div class="fd-it" data-id="' + f.id + '"><b>' + ICO(f.ico) + '</b>' + f[L()][0] + '</div>'; else html += '<div class="fd-it no"><b>' + ICO('frage') + '</b>' + tx('unknown') + '</div>'; }
    html += '</div><div class="fd-det">' + Object.keys(KETTEN).map(chainTxt).join(' · ') + '</div><div class="fd-row"><button class="pri fd-ok">' + tx('close') + '</button></div>';
    c.innerHTML = html; document.body.appendChild(c);
    c.querySelector('.fd-ok').onclick = close; c.addEventListener('pointerdown', e => e.stopPropagation());
    c.querySelectorAll('.fd-it[data-id]').forEach(el => { el.onclick = () => { const f = BY[el.dataset.id], k = KETTEN[f.kette]; c.querySelector('.fd-det').textContent = nm(f[L()][1]) + (k ? ' — ' + chainTxt(f.kette) : ''); }; });
  }
  const found = () => LIST.filter(f => has(f.id));

  // ---------- Auslöser ----------
  function next(how, g) { return LIST.find(f => f.how === how && !has(f.id) && (f.gebiet === g || f.gebiet === '*') && owns(f.gebiet === '*' ? 'tal' : f.gebiet)); }
  function cut(o) {   // render.js meldet gefällte Bäume
    if (!o || !['pine', 'dead', 'bush', 'rock'].includes(o.kind)) return; const s = S(); if (!s) return; const g = areaOf(o.x, o.y); if (!g) return;
    if (g === 'tal' && SIM.RINGS && (o.x >= SIM.RINGS[0].x && o.y >= SIM.RINGS[0].y && o.x < SIM.RINGS[0].x + SIM.RINGS[0].w && o.y < SIM.RINGS[0].y + SIM.RINGS[0].h)) return;   // Startbild: nichts
    const cnt = s.flags.fundCut = s.flags.fundCut || {}; cnt[g] = (cnt[g] || 0) + 1;
    const f = LIST.find(f => f.how === 'baum' && f.gebiet === g && !has(f.id) && cnt[g] >= (f.n || 1) && ok(f)); if (f) reveal(f.id, o.x * 16 + 8, o.y * 16 + 8);
    try { window.K2 && K2.onCut && K2.onCut(g, o); } catch (e) { /* egal */ }
  }
  function onEvent(e) {
    const s = S(); if (!s || !e) return;
    if (e.type === 'upgraded' && e.b) { const g = areaOf(e.b.x, e.b.y); if (!g) return; const cnt = s.flags.fundUp = s.flags.fundUp || {}; cnt[g] = (cnt[g] || 0) + 1; const f = LIST.find(f => f.how === 'ausbau' && f.gebiet === g && !has(f.id) && cnt[g] >= (f.n || 1) && ok(f)); if (f) { const d = SIM.DB(e.b); reveal(f.id, (e.b.x + d.w / 2) * 16, (e.b.y + d.h / 2) * 16); } }
    if (e.type === 'gebiet' && e.id) { const f = LIST.find(f => f.how === 'kauf' && f.gebiet === e.id && !has(f.id) && ok(f)); if (f) { const a = GEBIET.AREAS.find(a => a.id === e.id); setTimeout(() => reveal(f.id, a ? (a.x0 + a.x1) / 2 * 16 : null, a ? (a.y0 + a.y1) / 2 * 16 : null), 3800); } }
  }
  // Glühwürmchen: nachts (21–3 Uhr) in einem gekauften Gebiet mit offenem Glühwürmchen-Fund, nicht jede Nacht
  function glowTick() {
    const s = S(); if (!s) { W.glow = null; return; } const h = s.time * 24, night = h >= 21 || h < 3;
    if (!night) { W.glow = null; return; }
    const f = LIST.find(f => f.how === 'gluehwurm' && !has(f.id) && owns(f.gebiet) && ok(f)); if (!f) { W.glow = null; return; }
    const key = s.day; if (W.glowDay !== key) { W.glowDay = key; W.glowOn = ((s.day * 7919 + 13) % 3) === 0 || !s.flags.fundGlowSeen; }
    if (!W.glowOn) { W.glow = null; return; }
    if (!W.glow || W.glow.id !== f.id) { const a = GEBIET.AREAS.find(a => a.id === f.gebiet); let spot = null; for (let k = 0; k < 60 && !spot; k++) { const x = a.x0 + 1 + ((k * 7) % Math.max(1, a.x1 - a.x0 - 1)), y = a.y0 + 1 + ((k * 5) % Math.max(1, a.y1 - a.y0 - 1)); if (SIM.unlocked(x, y) && !(SIM.occ[y * SIM.MW + x] > 0) && !SIM.isRoad(x, y)) spot = [x * 16 + 8, y * 16 + 8]; } if (spot) W.glow = { id: f.id, x: spot[0], y: spot[1] }; }
  }
  function tapAt(X, Y) {   // Weltkoordinaten (Boden) – true, wenn ein Glühwürmchen-Schwarm getroffen wurde
    const g = W.glow; if (!g) return false; if (Math.hypot(X - g.x, Y - g.y) > 22) return false;
    const s = S(); s.flags.fundGlowSeen = 1; W.glow = null; reveal(g.id, g.x, g.y); return true;
  }

  // ---------- Wilma: selten, meist nur ihre Melodie; antippen → sie führt zu einem Fund ----------
  let AC = null, src = null, gain = null, pan = null, el = null;
  function melody(on, x, y) {
    try {
      if (!on) { if (gain && AC) gain.gain.setTargetAtTime(0, AC.currentTime, 0.6); return; }
      if (!window.SND || !SND.started || SND.muted) { if (gain && AC) gain.gain.setTargetAtTime(0, AC.currentTime, 0.3); return; }
      if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); el = new Audio(); el.src = (SND.base || 'audio/') + 'musik_spuk.mp3'; el.loop = true; el.crossOrigin = 'anonymous'; src = AC.createMediaElementSource(el); gain = AC.createGain(); gain.gain.value = 0; pan = AC.createStereoPanner ? AC.createStereoPanner() : null; src.connect(gain); if (pan) { gain.connect(pan); pan.connect(AC.destination); } else gain.connect(AC.destination); }
      if (AC.state === 'suspended') AC.resume(); if (el.paused) el.play().catch(() => { });
      // Lautstärke: lauter, je näher die Bildmitte an ihr ist und je weiter hineingezoomt; Richtung über Stereo
      const v = G.view, cx = v.cam.x + v.VW / 2, cy = v.cam.y + v.VH / 2, [sx, sy] = v.toScreen(x, y, 0), dx = sx - cx, dy = sy - cy, d = Math.hypot(dx, dy * 1.6);
      const zoom = Math.min(1, (G.zoomScale || 3) / 5), vol = (SND.vol.music || 0.5) * Math.max(0.04, Math.min(0.8, 1 - d / 380)) * (0.55 + 0.45 * zoom);
      gain.gain.setTargetAtTime(vol, AC.currentTime, 0.4); if (pan) pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, dx / 220)), AC.currentTime, 0.3);
    } catch (e) { /* egal */ }
  }
  addEventListener('pointerdown', () => { try { if (AC && AC.state === 'suspended') AC.resume(); } catch (e) { /* egal */ } }, true);   // iOS: Ton erst nach einer Berührung
  let guide = null;
  function wilmaNight() {   // nach der Wilma-Mission: ca. jede 6. Nacht; davon ~1/3 sichtbar, sonst nur Melodie
    const s = S(); if (!s || !s.flags || s.flags.wm !== 4) return null; const h = s.time * 24, night = h >= 22.5 || h < 2;
    const k = s.flags.wNight; if (!k || k.day !== s.day) { const r = ((s.day * 2654435761) >>> 0) % 1000 / 1000; s.flags.wNight = { day: s.day, mode: r < 1 / 6 ? (r < 1 / 18 ? 'sicht' : 'ton') : 'none' }; }
    return night ? s.flags.wNight.mode : null;
  }
  function wilmaSpot() { const s = S(); const f = s.b.find(b => b.t === 'friedhof') || s.b.find(b => b.t === 'bushalt') || s.b[0]; return f ? [(f.x + 1) * 16, (f.y + 2) * 16] : [22 * 16, 15 * 16]; }
  function wilmaTick() {
    const s = S(); if (!s) return; const mode = wilmaNight();
    if (!mode) { melody(false); return; }
    if (mode === 'none') { s.wilmaLast = s.day; melody(false); return; }   // in dieser Nacht kommt sie nicht (verhindert auch den Zufalls-Auftritt in sim.js)
    const sp = wilmaSpot();
    if (mode === 'ton') { s.wilmaLast = s.day; if (G.wilma && !guide) G.wilma.gone = 1; melody(true, sp[0], sp[1]); return; }
    if (mode === 'sicht') { if (!G.wilma && s.wilmaDay !== s.day && !guide) G.debug.spawnWilma(sp, 18); const w = G.wilma; melody(true, w ? w.x : sp[0], w ? w.y : sp[1]); }
  }
  // Wilma wurde angetippt (nach der Mission) → schwebt voraus zu einem Fund
  function wilmaTap() {
    const s = S(), w = G.wilma; if (!s || !w || guide) return false;
    const f = LIST.find(f => f.how === 'wilma' && !has(f.id) && owns(f.gebiet) && ok(f)); if (!f) return false;
    // Ziel: ruhiger Platz im freigeschalteten Land, ca. 5–8 Felder entfernt
    let best = null, bd = 1e9; const wx = w.x / 16, wy = w.y / 16;
    for (let y = 1; y < SIM.MH - 1; y++) for (let x = 1; x < SIM.MW - 1; x++) { if (!SIM.unlocked(x, y) || SIM.occ[y * SIM.MW + x] > 0) continue; const d = Math.abs(Math.hypot(x - wx, y - wy) - 6.5); if (d < bd) { bd = d; best = [x * 16 + 8, y * 16 + 8]; } }
    if (!best) return false; guide = { f, to: best, t: 0 }; w.calm = 1; w.end = s.tick + 30; try { window.SND && SND.play('geist'); } catch (e) { /* egal */ }
    return true;
  }
  function guideTick(dt) {
    if (!guide) return; const w = G.wilma; if (!w) { guide = null; return; }
    guide.t += dt; const dx = guide.to[0] - w.ox, dy = guide.to[1] - w.oy, d = Math.hypot(dx, dy), sp = 17 * dt;
    if (d > 2) { w.ox += dx / d * Math.min(sp, d); w.oy += dy / d * Math.min(sp, d); }
    W.trail.push({ x: w.x, y: w.y, t: 0 }); if (W.trail.length > 90) W.trail.shift();
    if (d <= 2 || guide.t > 40) { const g = guide; guide = null; reveal(g.f.id, g.to[0], g.to[1]); w.gone = 1; }
  }
  // Takt: eigener rAF (leicht), Spielzeit-unabhängig
  let last = 0, acc = 0;
  function loop(t) { const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t; try { guideTick(dt); for (const p of W.trail) p.t += dt; while (W.trail.length && W.trail[0].t > 2.2) W.trail.shift(); if (W.spark) { W.spark.t += dt; if (W.spark.t > 2) W.spark = null; } acc += dt; if (acc > 0.5) { acc = 0; if (S()) { wilmaTick(); glowTick(); } } } catch (e) { /* egal */ } requestAnimationFrame(loop); }
  requestAnimationFrame(loop);
  const hook = () => { if (window.G && G.on && !hook.done) { hook.done = 1; G.on('event', onEvent); } else if (!hook.done) setTimeout(hook, 300); }; hook();
  window.FUND = { LIST, TOTAL, KETTEN, chainN, ausbau, W, found, has, reveal, open, close, card, cut, tapAt, wilmaTap, wilmaNight, get guiding() { return !!guide; } };
})();
