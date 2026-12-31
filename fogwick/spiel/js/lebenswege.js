// Fogwick – Lebenswege A1 + gültige Teile von Schicksal (0.27b, Paket B1 MENSCHEN)   // 27B-MENSCHEN
// Konzepte: Lebenswege Konzept.md (A1 + Nachtrag „Erfolge sichtbar“), Schicksal Konzept.md (+ Nachtrag „Fragen“), Grundkonzept 51/51b.
// - Jede Person ab 14 (ohne Hauptfiguren) hat ein Lebensbuch: Ziel-Satz + 3 Kapitel (Siegel grau → Bild → Wachs-Stempel mit Grund).
// - Herzen-Stufen schalten Wissen frei (p.favMax, Wissen bleibt). Reden hebt höchstens bis 39, ohne Abschluss höchstens 79 (≥2 Siegel: 99).
// - „Auf ein Wort“ → Fragen: 1 Frage je Person und Tag, Antwort in Ich-Form, je mehr Herzen, desto genauer.
// - Marcels Wunsch: manche Leute sagen offen, was ihnen fehlt (zf = 0); bei anderen bleibt es ungewiss (zf = 1, versteckte Variante).
// - Reiche Bewohner mit Ziel „eigenes Haus“ stellen von selbst den Eigenheim-Antrag über BAUANTRAG.
// - Berechnet wird nur 1× je Spieltag (Teil 'lw' im Tageswechsel) und beim Öffnen einer Karte. Kein Geld entsteht hier.
(function (root) {
'use strict';
const SIM = () => root.SIM, S = () => root.SIM && root.SIM.S;
const en = () => root.LANG === 'en';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : m));
const hash = (n, s) => { let h = (n * 2654435761 + (s || 0) * 40503) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };

// ------------------------------------------------------------------------------------------------ Texte (Entwürfe, Fable feilt: Texte-Bestellung 0.27b.md)
const DE = {   // 27B-TEXT (Fable, 23.12.): alle Texte überarbeitet; Zusatz-Schlüssel (_s/_f/_t, zf3b–e, wzb, wz3b, jzb, jz3b) sind Vorrat für Ton-/Zufall-Varianten, vom Code noch nicht benutzt
  lw_h: 'Lebensweg', lw_erreicht: 'Erreicht', lw_wuensche: 'Wünsche jetzt', lw_sagt: 'Was {n} so sagt', lw_kennen: 'Lerne {n} besser kennen',
  lw_zaehl: 'Wünsche: {w} · Kapitel: {k}', lw_zaehl1: 'Wünsche: {w}', lw_tile: '{n} erreicht', lw_nichts: 'Noch nichts erreicht.',
  lw_zufall: '{n} lässt sich nicht in die Karten schauen. Manches fügt sich von selbst.',
  lw_w_voran: 'kommt voran', lw_w_stockt: 'tritt auf der Stelle', lw_w_nah: 'ganz nah dran', lw_w_ok: 'erfüllt',
  lw_e_w: 'Wunsch erfüllt: {b}', lw_e_k: 'Kapitel „{x}“', lw_e_z: 'Lebensziel erreicht', lw_e_seit: 'seit {b}', lw_e_alt: 'schon länger',
  lw_grau: 'noch verschlossen', lw_bild: 'eine Ahnung',
  lw_fr_h: 'Auf ein Wort', lw_fr_btn: 'Fragen', lw_fr_hint: 'Eine Frage am Tag. Je vertrauter ihr seid, desto ehrlicher die Antwort.', lw_fr_morgen: 'Für heute ist alles gesagt. Morgen gern wieder.',
  lw_fr_w: 'Was wünschst du dir?', lw_fr_j: 'Welche Arbeit hättest du gern?', lw_fr_g: 'Was fehlt dir zum Glück?', lw_fr_lock: 'ab Freund',
  lw_m_frage: 'hat dir erzählt, {x}', lw_m_kap: 'neues Kapitel im Lebensbuch: „{x}“',
  lw_mq_w: 'was sie sich wünscht', lw_mq_w_m: 'was er sich wünscht', lw_mq_j: 'welche Arbeit sie gern hätte', lw_mq_j_m: 'welche Arbeit er gern hätte', lw_mq_g: 'was ihr zum Glück fehlt', lw_mq_g_m: 'was ihm zum Glück fehlt',
  lw_kasse: 'Wünsche erfüllt: {w} · Lebensziele erreicht: {z}',
  // Ziel-Sätze (Ich-Form)
  lw_z_haus: 'Ein Dach, das uns gehört. Mit Platz für alle.', lw_z_laden: 'Ein eigener Laden. Mit meinem Namen über der Tür.', lw_z_traum: 'Richtig gut werden in dem, was ich liebe.',
  lw_z_familie: 'Heimkommen, und es brennt schon Licht.', lw_z_karriere: 'Eine Arbeit, für die ich gern aufstehe.', lw_z_ruhe: 'Meine Ruhe. Und ein paar gute Leute.',
  // Ziel-Sätze in 3 Tönen (Vorrat): _s schüchtern · _f forsch · _t trocken
  lw_z_haus_s: 'Irgendwann ein eigenes kleines Haus. Wenn’s klappt.', lw_z_haus_f: 'Ein eigenes Haus. Große Veranda, meine Regeln.', lw_z_haus_t: 'Vier Wände, bei denen keiner die Miete erhöht.',
  lw_z_laden_s: 'Vielleicht ein kleiner Laden. Nichts Großes. Nur meiner.', lw_z_laden_f: 'Mein Name auf einem Schild. Große Buchstaben. Nachts beleuchtet.', lw_z_laden_t: 'Mein eigener Chef sein. Der soll ja nett sein.',
  lw_z_traum_s: 'Einmal gut darin sein. So gut, dass es jemand merkt.', lw_z_traum_f: 'Eines Tages kennt man meinen Namen auch hinter dem Tal.', lw_z_traum_t: 'So gut werden, dass die Nachbarn nicht mehr an die Wand klopfen.',
  lw_z_familie_s: 'Jemand, dem ich abends vom Tag erzähle. Das würde reichen.', lw_z_familie_f: 'Ein voller Tisch. Lärm, Ellbogen, Nachschlag.', lw_z_familie_t: 'Zwei Zahnbürsten im Becher. Das ist der ganze Plan.',
  lw_z_karriere_s: 'Eine Arbeit, die ich gut kann. Und ab und zu sagt es einer.', lw_z_karriere_f: 'Die Stelle, die ich wirklich will. Nicht die zweitbeste.', lw_z_karriere_t: 'Eine Arbeit, bei der der Montag nicht das Schlimmste ist.',
  lw_z_ruhe_s: 'Ein stilles Plätzchen. Und jemand, der winkt, wenn ich vorbeigehe.', lw_z_ruhe_f: 'Meine Ruhe. Die hab ich mir verdient, und die hol ich mir.', lw_z_ruhe_t: 'Eine Bank, eine Aussicht, und keiner fragt, was ich vorhabe.',
  // Kapitel-Titel
  lw_k_haus0: 'Feste Arbeit', lw_k_haus1: 'Der Notgroschen', lw_k_haus2: 'Ein Dach für uns',
  lw_k_laden0: 'Lehrjahre', lw_k_laden1: 'Das Startgeld', lw_k_laden2: 'Der Schlüssel',
  lw_k_traum0: 'Erste Versuche', lw_k_traum1: 'Dranbleiben', lw_k_traum2: 'Fast eine Legende',
  lw_k_familie0: 'In guter Gesellschaft', lw_k_familie1: 'Zu zweit', lw_k_familie2: 'Platz für mehr',
  lw_k_karriere0: 'Gelernt ist gelernt', lw_k_karriere1: 'Die richtige Stelle', lw_k_karriere2: 'Angekommen',
  lw_k_ruhe0: 'Eine stille Straße', lw_k_ruhe1: 'Gute Nachbarn', lw_k_ruhe2: 'Zur Ruhe gekommen',
  // Was {n} so sagt: je Bedingung 3 Sätze (Gefühl · genauer · nennt eine Sache, nur bei offenen Leuten ab Freund)
  lw_s_job1: 'Erst mal was Festes. Der Rest kann warten.', lw_s_job2: 'Die Stellenanzeigen sind jeden Morgen dieselben. Ich auch.', lw_s_job3: '{x}? Da fang ich morgen an. Oder gleich heute.',
  lw_s_geld1: 'Noch zwei, drei gute Jahre. Dann sehen wir weiter.', lw_s_geld2: 'Am Monatsende ist mein Geldbeutel nur noch Deko.', lw_s_geld3: 'Eine Sparkasse im Ort wäre was. Meine Matratze zahlt keine Zinsen.', lw_s_geld3b: 'Wenn Miete und Einkauf mir nur etwas mehr übrig ließen …',
  lw_s_platzH1: 'Zu Hause stehen wir uns ständig im Weg. Liebevoll, aber trotzdem.', lw_s_platzH2: 'Was Eigenes. Daran denk ich öfter, als ich sollte.', lw_s_platzH3: 'Ein schönes freies Haus – oder ein Stück Land zum Bauen.',
  lw_s_fach1: 'Ich will’s erst richtig können, bevor ich’s allein versuche.', lw_s_fach2: 'Ein paar Wochen in einem richtigen Betrieb, dann trau ich mich.', lw_s_fach3: '{x} – dort könnte ich mir alles abschauen.',
  lw_s_platzL1: 'Ich geh an leeren Schaufenstern vorbei und richte sie im Kopf ein.', lw_s_platzL2: 'Groß muss er nicht sein. Eine Tür, eine Glocke, eine Theke.', lw_s_platzL3: 'Ein leerer Laden zur Pacht – mehr will ich gar nicht.',
  lw_s_traum1: 'Üben? Wo denn? Im Treppenhaus?', lw_s_traum2: 'Allein wird das alles irgendwie dünn.', lw_s_traum3: 'Ein richtiger Ort zum Üben. Der fehlt.',
  lw_s_freunde1: 'Abends wird es hier sehr still.', lw_s_freunde2: 'Ich hätte viel zu erzählen. Nur keinen zum Zuhören.', lw_s_freunde3: 'Ein Ort in der Nähe, wo man sich über den Weg läuft. Ein Café, ein Park.',
  lw_s_paar1: 'Manchmal wär’s schön, ‚wir‘ zu sagen.', lw_s_paar2: 'Neue Gesichter sieht man hier selten.', lw_s_paar3: 'Auf Festen lernt man Leute kennen, heißt es. Ich würde hingehen.',
  lw_s_zuhauseF1: 'Für eine Familie ist es hier zu eng.', lw_s_zuhauseF2: 'Ein Kinderzimmer. Die Farbe weiß ich schon.', lw_s_zuhauseF3: 'Eine größere Wohnung würde völlig reichen.',
  lw_s_schule1: 'Ohne Abschluss bleiben viele Türen zu.', lw_s_schule2: 'Der Schulweg dauert ewig. Ich kenne inzwischen jeden Baum.', lw_s_schule3: 'Eine Schule, zu der ich zu Fuß komme.',
  lw_s_wunsch1: 'Ich will eine Arbeit, die mir passt. Wie eine gute Jacke.', lw_s_wunsch2: 'Nicht irgendeine Stelle. Die richtige.', lw_s_wunsch3: 'Wenn ich’s mir aussuchen dürfte: {x}.',
  lw_s_dabei1: 'Ich muss erst noch zeigen, was ich kann.', lw_s_dabei2: 'Noch ein paar Wochen, dann fühl ich mich dort nicht mehr neu.', lw_s_dabei3: 'Ein kürzerer Weg zur Arbeit würde helfen.',
  lw_s_ruhig1: 'Der Lärm. Den ganzen Tag.', lw_s_ruhig2: 'Nachts zähl ich Lastwagen statt Schafe.', lw_s_ruhig3: 'Weg von Straße und Betrieben. Bäume rundherum.',
  lw_s_stille1: 'Ich komm einfach nicht zur Ruhe.', lw_s_stille2: 'Weniger Hetze. Mehr Herumsitzen.', lw_s_stille3: 'Ein Park. Oder eine Bank am Teich.',
  lw_s_zf3: 'Was mir wirklich fehlt? Wenn ich das wüsste.', lw_s_fertig: 'Ehrlich? Gerade nichts. Es ist gut, wie es ist.',
  // Zufall-Leute: weitere vage Sätze statt lw_s_zf3 (Vorrat)
  lw_s_zf3b: 'Irgendwas fehlt. Ich erkenn’s, wenn ich’s sehe.', lw_s_zf3c: 'Schwer zu sagen. Mal ist es das eine, mal das andere.', lw_s_zf3d: 'Wenn ich’s benenne, stimmt’s wahrscheinlich nicht.', lw_s_zf3e: 'Frag mich nicht. Ich erfahr’s selbst immer zuletzt.',
  // Antworten auf Fragen
  lw_a_w0: 'Ach … {i}, glaub ich. So was in der Art.', lw_a_w0b: 'Nichts Bestimmtes. Ich bin genügsam.', lw_a_w1: 'Ehrlich? {b}. Am besten gleich um die Ecke.', lw_a_wz: 'Es geht um {i}. Was genau, weiß ich selbst nicht.',
  lw_a_wz3: 'Vielleicht {b1}. Oder {b2}? Ich schwanke noch.',
  lw_a_j0: 'Was Anständiges. Hauptsache fest.', lw_a_j1: 'Am liebsten: {b}. Da kenn ich mich aus, {name}.', lw_a_jz: 'Etwas mit Sinn. Der Rest findet sich.', lw_a_jz3: '{b1} vielleicht. Oder {b2}. Frag mich nächste Woche noch mal.',
  lw_a_jok: 'Ich bin gern da, wo ich bin.', lw_a_jschule: 'Erst mal die Schule. Danach vielleicht was mit {i}.', lw_a_jrente: 'Ich hab genug geschuftet. Jetzt bin ich dran.',
  lw_a_g0: 'Das erzähl ich dir, wenn wir uns besser kennen.',
  // Zufall-Leute: Antwort-Varianten (Vorrat)
  lw_a_wzb: 'Es hat mit {i} zu tun, glaub ich. Ich wüsste es, wenn ich’s sähe.', lw_a_wz3b: '{b1}. Nein, warte – {b2}. Eins von beiden.',
  lw_a_jzb: 'Gute Frage. Ich merk’s, wenn ich’s mache.', lw_a_jz3b: 'An manchen Tagen {b1}. An anderen {b2}. Heute weiß ich’s nicht.',
};
const EN = {   // 27B-TEXT (Fable, 23.12.): Original-Ton Englisch; Zusatz-Schlüssel wie in DE
  lw_h: 'Life path', lw_erreicht: 'Achieved', lw_wuensche: 'Wishes now', lw_sagt: 'What {n} says', lw_kennen: 'Get to know {n} better',
  lw_zaehl: 'Wishes: {w} · Chapters: {k}', lw_zaehl1: 'Wishes: {w}', lw_tile: '{n} achieved', lw_nichts: 'Nothing achieved yet.',
  lw_zufall: '{n} doesn’t give much away. Some things just fall into place.',
  lw_w_voran: 'making progress', lw_w_stockt: 'treading water', lw_w_nah: 'almost there', lw_w_ok: 'fulfilled',
  lw_e_w: 'Wish granted: {b}', lw_e_k: 'Chapter “{x}”', lw_e_z: 'Life goal reached', lw_e_seit: 'since {b}', lw_e_alt: 'a while back',
  lw_grau: 'still sealed', lw_bild: 'a hunch',
  lw_fr_h: 'A quick word', lw_fr_btn: 'Ask', lw_fr_hint: 'One question a day. The better you know each other, the more honest the answer.', lw_fr_morgen: 'That’s enough talk for today. Try again tomorrow.',
  lw_fr_w: 'What do you wish for?', lw_fr_j: 'What kind of work would you like?', lw_fr_g: 'What would make you happy?', lw_fr_lock: 'from Friend',
  lw_m_frage: 'told you {x}', lw_m_kap: 'new chapter in the life book: “{x}”',
  lw_mq_w: 'what she wishes for', lw_mq_w_m: 'what he wishes for', lw_mq_j: 'what kind of work she’d like', lw_mq_j_m: 'what kind of work he’d like', lw_mq_g: 'what would make her happy', lw_mq_g_m: 'what would make him happy',
  lw_kasse: 'Wishes granted: {w} · Life goals reached: {z}',
  lw_z_haus: 'A roof that’s ours. With room for everybody.', lw_z_laden: 'A shop of my own. With my name over the door.', lw_z_traum: 'To get really good at the thing I love.',
  lw_z_familie: 'To come home and find the lights already on.', lw_z_karriere: 'A job worth getting up for.', lw_z_ruhe: 'Some peace and quiet. And a few good people.',
  lw_z_haus_s: 'A little house of our own, someday. If it works out.', lw_z_haus_f: 'My own house. Big porch, my rules.', lw_z_haus_t: 'Four walls nobody can raise the rent on.',
  lw_z_laden_s: 'A small shop, maybe. Nothing fancy. Just mine.', lw_z_laden_f: 'My name on a sign. Big letters. Lit up at night.', lw_z_laden_t: 'To be my own boss. I hear the boss is nice.',
  lw_z_traum_s: 'To be good at it, just once. Good enough that someone notices.', lw_z_traum_f: 'One day they’ll know my name on the far side of the valley.', lw_z_traum_t: 'To be good enough that the neighbors stop knocking on the wall.',
  lw_z_familie_s: 'Someone to tell about my day. That would be plenty.', lw_z_familie_f: 'A full table. Noise, elbows, second helpings.', lw_z_familie_t: 'Two toothbrushes in the cup. That’s the whole plan.',
  lw_z_karriere_s: 'Work I’m good at. Where somebody says so now and then.', lw_z_karriere_f: 'The job I actually want. Not the next best thing.', lw_z_karriere_t: 'A job where Monday isn’t the worst part of the week.',
  lw_z_ruhe_s: 'A quiet spot. And someone who waves when I walk by.', lw_z_ruhe_f: 'Peace and quiet. I’ve earned it, and I mean to get it.', lw_z_ruhe_t: 'A bench, a view, and nobody asking what I’m up to.',
  lw_k_haus0: 'Steady Work', lw_k_haus1: 'The Nest Egg', lw_k_haus2: 'A Roof of Our Own',
  lw_k_laden0: 'Learning the Ropes', lw_k_laden1: 'Seed Money', lw_k_laden2: 'Keys in Hand',
  lw_k_traum0: 'First Tries', lw_k_traum1: 'Sticking With It', lw_k_traum2: 'Almost a Legend',
  lw_k_familie0: 'Good Company', lw_k_familie1: 'The Two of Us', lw_k_familie2: 'Room to Grow',
  lw_k_karriere0: 'Homework Done', lw_k_karriere1: 'The Right Job', lw_k_karriere2: 'Part of the Crew',
  lw_k_ruhe0: 'A Quiet Street', lw_k_ruhe1: 'Good Neighbors', lw_k_ruhe2: 'At Peace',
  lw_s_job1: 'First I need steady work. The rest can wait.', lw_s_job2: 'The want ads are the same every morning. So am I.', lw_s_job3: '{x}? I’d start tomorrow. I’d start today.',
  lw_s_geld1: 'Two, three good years. Then we’ll see.', lw_s_geld2: 'By the end of the month my wallet is mostly for show.', lw_s_geld3: 'A savings bank in town would help. My mattress pays no interest.', lw_s_geld3b: 'If rent and groceries left a little more behind …',
  lw_s_platzH1: 'At home we’re always in each other’s way. Lovingly, but still.', lw_s_platzH2: 'A place of our own. I think about it more than I should.', lw_s_platzH3: 'A nice empty house – or a patch of land to build on.',
  lw_s_fach1: 'I want to learn it right before I try it alone.', lw_s_fach2: 'A few weeks in a real business, then I’ll be ready.', lw_s_fach3: '{x} – I could learn the ropes there.',
  lw_s_platzL1: 'I walk past empty shop windows and furnish them in my head.', lw_s_platzL2: 'It doesn’t have to be big. A door, a bell, a counter.', lw_s_platzL3: 'An empty shop to lease – that’s all I’m asking.',
  lw_s_traum1: 'Practice? Where? In the stairwell?', lw_s_traum2: 'On my own it all comes out a little thin.', lw_s_traum3: 'A proper place to practice. That’s what’s missing.',
  lw_s_freunde1: 'Evenings get awfully quiet around here.', lw_s_freunde2: 'I’ve got plenty to say and nobody to say it to.', lw_s_freunde3: 'Somewhere nearby to run into people. A café, a park.',
  lw_s_paar1: 'Sometimes it’d be nice to say “we.”', lw_s_paar2: 'You don’t see many new faces around here.', lw_s_paar3: 'They say people meet at town festivals. I’d go.',
  lw_s_zuhauseF1: 'It’s too tight here for a family.', lw_s_zuhauseF2: 'A kids’ room. I already know what color.', lw_s_zuhauseF3: 'A bigger apartment would do just fine.',
  lw_s_schule1: 'Without a diploma, a lot of doors stay shut.', lw_s_schule2: 'The trip to school takes forever. I know every tree by now.', lw_s_schule3: 'A school I can walk to.',
  lw_s_wunsch1: 'I want work that fits me. Like a good coat.', lw_s_wunsch2: 'Not just any job. The right one.', lw_s_wunsch3: 'If I got to choose: {x}.',
  lw_s_dabei1: 'I still have to show them what I can do.', lw_s_dabei2: 'A few more weeks and I’ll stop feeling new there.', lw_s_dabei3: 'A shorter way to work would help.',
  lw_s_ruhig1: 'The noise. All day long.', lw_s_ruhig2: 'At night I count trucks instead of sheep.', lw_s_ruhig3: 'Away from the road and the workshops. Trees all around.',
  lw_s_stille1: 'I can’t seem to wind down.', lw_s_stille2: 'Less hurry. More sitting around.', lw_s_stille3: 'A park. Or a bench by the pond.',
  lw_s_zf3: 'What I’m really missing? I wish I knew.', lw_s_fertig: 'Honestly? Nothing right now. It’s good the way it is.',
  lw_s_zf3b: 'Something’s missing. I’ll know it when I see it.', lw_s_zf3c: 'Hard to say. Some days it’s one thing, some days another.', lw_s_zf3d: 'If I put a name to it, I’d probably get it wrong.', lw_s_zf3e: 'Don’t ask me. I’m always the last to find out.',
  lw_a_w0: 'Oh … {i}, I guess. Something like that.', lw_a_w0b: 'Nothing in particular. I’m easy to please.', lw_a_w1: 'Honestly? {b}. Somewhere I can walk to.', lw_a_wz: 'It’s about {i}. What exactly, I couldn’t tell you.',
  lw_a_wz3: '{b1}, maybe. Or {b2}? I keep changing my mind.',
  lw_a_j0: 'Something decent. As long as it’s steady.', lw_a_j1: 'If I got to pick: {b}. I know my way around there, {name}.', lw_a_jz: 'Something that matters. The details can sort themselves out.', lw_a_jz3: '{b1}, maybe. Or {b2}. Ask me again next week.',
  lw_a_jok: 'I’m happy right where I am.', lw_a_jschule: 'School first. After that, maybe something with {i}.', lw_a_jrente: 'I’ve done my share. My turn now.',
  lw_a_g0: 'That’s a story for when we know each other better.',
  lw_a_wzb: 'It has to do with {i}, I think. I’d know it if I saw it.', lw_a_wz3b: '{b1}. No, wait – {b2}. One of the two.',
  lw_a_jzb: 'Good question. I’ll know when I’m doing it.', lw_a_jz3b: 'Some days {b1}. Other days {b2}. Today I can’t tell.',
};
try { Object.assign(root.I18N.de, DE); Object.assign(root.I18N.en, EN); } catch (e) { /* ohne I18N: eigene Tabelle */ }
// 28-STELLE: „Stelle vermitteln“ (Wunsch-Arbeit sichern)
Object.assign(DE, { lw_a_jz4: 'Jetzt weiß ich’s: {b}. Ganz sicher.',
  lw_st_h: 'Wunsch-Arbeit', lw_st_will: '{n} wünscht sich Arbeit: {b}.', lw_st_btn: 'Stelle vermitteln: {b}', lw_st_frage: 'Wechsel zu {b}? Kostet nichts.', lw_st_folge: '{a} hat dann 1 freie Stelle.',
  lw_st_ja: 'Ja, vermitteln', lw_st_nein: 'Abbrechen', lw_st_voll: 'Alle Stellen sind besetzt: {b}.', lw_st_vm: 'Vormerken', lw_st_vmH: 'Bekommt die nächste freie Stelle.',
  lw_st_vmIst: 'Vorgemerkt für: {b}', lw_st_vmX: 'Nicht mehr vormerken', lw_st_keins: 'Noch nicht im Ort: {b}.', lw_st_keinsH: 'Bekommt dort die erste Stelle, sobald es steht.', lw_st_brett: 'Steht auf dem Wunschbrett.',
  lw_st_ok: 'Arbeitet jetzt, wo es passt: {b}.', lw_st_toast: '{n} hat die Wunsch-Arbeit: {b}.' });
Object.assign(EN, { lw_a_jz4: 'Now I know: {b}. No doubt about it.',
  lw_st_h: 'Dream job', lw_st_will: '{n} would love a job here: {b}.', lw_st_btn: 'Arrange a job: {b}', lw_st_frage: 'Switch to {b}? It’s free.', lw_st_folge: '{a} will then have 1 open position.',
  lw_st_ja: 'Yes, arrange it', lw_st_nein: 'Cancel', lw_st_voll: 'All positions are taken: {b}.', lw_st_vm: 'Put on the list', lw_st_vmH: 'Gets the next open position.',
  lw_st_vmIst: 'On the list for: {b}', lw_st_vmX: 'Take off the list', lw_st_keins: 'Not in town yet: {b}.', lw_st_keinsH: 'Gets the first job there once it’s built.', lw_st_brett: 'It’s on the wish board.',
  lw_st_ok: 'Now works where it fits: {b}.', lw_st_toast: '{n} got the dream job: {b}.' });
// 29-LAGE: Ziel-Sätze und Kapitel nach Art × Lage, Sanduhr-Sätze, Pächter-Band (Fragen und Kennenlernen Konzept.md, D/G1)
// {G}/{ga}/{gp} = Gebäude-Gattung (Die Werkstatt/die Werkstatt/sie …), EN {g} = workshop/shop/place/farm
Object.assign(DE, {
  lw_zl_ohne: 'Ein eigener Laden. Aber erst mal irgendwo anfangen.', lw_zl_fremd: 'Raus aus dem falschen Kittel. Rein in meinen eigenen Laden.', lw_zl_fach: 'Ich kann’s. Jetzt fehlt nur noch die eigene Tür.',
  lw_z_pacht: '{G} läuft unter meinem Namen. Jetzt soll {gp} mir auch gehören.', lw_zl_eigner: 'Ein Laden ist gut. Ein Betrieb, der bleibt, ist besser.',
  lw_zh_ohne: 'Ein eigenes Dach. Erst die Arbeit, dann die Ziegel.', lw_zh_rentner: 'Einmal im Leben keine Miete mehr zahlen.', lw_zh_student: 'Nach dem Wohnheim: eine Tür, die nur ich aufsperre.',
  lw_zk_schueler: 'Die Schule fertig machen. Dann zeig ich’s allen.', lw_zk_student: 'Den Abschluss. Und danach bitte hier eine Stelle, nicht hinterm Tal.', lw_zk_ohne: 'Eine Arbeit. Dann die richtige. In der Reihenfolge.',
  lw_zk_fremd: 'Ich hab eine Stelle. Ich hätte gern meine.', lw_zk_fach: 'Bleiben dürfen, wo ich hingehöre.',
  lw_zf_paar: 'Zu zweit sind wir. Jetzt fehlt das Zimmer mit den Tapeten-Bärchen.', lw_zf_rentner: 'Dass sonntags wieder jemand klingelt.', lw_zr_arbeit: 'Feierabend, der seinen Namen verdient.',
  lw_zt_schueler: 'Üben, bis mich einer hört. Hausaufgaben zählen nicht.',
  lw_k_pacht0: 'Läuft rund', lw_k_pacht1: 'Der Kaufpreis', lw_k_pacht2: 'Mein Name im Grundbuch',
  lw_s_zeit1: 'Eigentlich ist alles da. Es muss sich nur noch setzen.', lw_s_zeit2: 'Frag mich in ein paar Wochen. Ich glaub, dann hab ich gute Nachrichten.',
  lw_s_zeit_fach: 'Das Handwerk hab ich. Jetzt muss es nur noch jeder merken.', lw_s_zeit_geld: 'Das Polster wächst. Langsam, aber es wächst.',
  lw_s_rund1: 'Pacht zahlen und trotzdem was übrig haben. Das wär’s schon.', lw_s_rund2: 'An guten Tagen ist die Werkbank voll. An den anderen kehr ich zweimal.', lw_s_rund3: 'Mehr Häuser in der Gegend, mehr Kundschaft vor der Tür. So einfach ist das.',
  lw_s_kaufgeld1: 'Jeden Monat überweis ich Pacht. Ich würd lieber abzahlen.', lw_s_kaufgeld2: 'Ich leg was zurück. Für den Tag, an dem ich mich traue zu fragen.', lw_s_kaufgeld3: 'Mit einer Sparkasse im Ort ginge das schneller. Die leiht einem den Rest.',
  lw_s_kauf1: 'Ich hab {ga} schon dreimal im Kopf gekauft.', lw_s_kauf2: 'Das Geld liegt bereit. Der Brief ans Rathaus auch. Fast.', lw_s_kauf3: 'Wenn die Stadt verkauft, unterschreib ich noch am selben Tag.',
  lw_m_lage: '{n} sieht die Dinge jetzt anders.', lw_jobweg: 'Stelle inzwischen verloren' });
Object.assign(EN, {
  lw_zl_ohne: 'A shop of my own. First, a foot in any door.', lw_zl_fremd: 'Out of the wrong apron. Into a shop of my own.', lw_zl_fach: 'I know the trade. All I’m missing is my own door.',
  lw_z_pacht: 'The {g} runs under my name. Now I want it to be mine.', lw_zl_eigner: 'A shop is good. A business that lasts is better.',
  lw_zh_ohne: 'A roof of our own. Job first, shingles after.', lw_zh_rentner: 'Just once in my life, no more rent.', lw_zh_student: 'After the dorm: a door only I unlock.',
  lw_zk_schueler: 'Finish school. Then I’ll show them.', lw_zk_student: 'The degree. And then a job here, please, not past the valley.', lw_zk_ohne: 'A job. Then the right one. In that order.',
  lw_zk_fremd: 'I’ve got a job. I’d like mine.', lw_zk_fach: 'Getting to stay where I belong.',
  lw_zf_paar: 'There’s two of us. Now for the room with the teddy-bear wallpaper.', lw_zf_rentner: 'Someone ringing the bell on Sundays again.', lw_zr_arbeit: 'An evening that’s actually mine.',
  lw_zt_schueler: 'Practise till someone hears me. Homework doesn’t count.',
  lw_k_pacht0: 'Running Smoothly', lw_k_pacht1: 'The Asking Price', lw_k_pacht2: 'My Name on the Deed',
  lw_s_zeit1: 'It’s all there, really. It just has to settle.', lw_s_zeit2: 'Ask me in a few weeks. I think I’ll have good news.',
  lw_s_zeit_fach: 'I’ve got the craft. Now people just have to notice.', lw_s_zeit_geld: 'The cushion’s growing. Slowly, but it’s growing.',
  lw_s_rund1: 'Pay the lease and still have something left. That’d do.', lw_s_rund2: 'On good days the bench is full. On the others I sweep twice.', lw_s_rund3: 'More houses nearby, more customers at the door. Simple as that.',
  lw_s_kaufgeld1: 'Every month I pay the lease. I’d rather be paying it off.', lw_s_kaufgeld2: 'I’m putting money aside. For the day I dare to ask.', lw_s_kaufgeld3: 'A savings bank in town would speed it up. They’d lend me the rest.',
  lw_s_kauf1: 'I’ve bought the {g} three times over in my head.', lw_s_kauf2: 'The money’s ready. So’s the letter to Town Hall. Nearly.', lw_s_kauf3: 'If the town will sell, I’ll sign the very same day.',
  lw_m_lage: '{n} sees things differently now.', lw_jobweg: 'Job lost since then' });
try { Object.assign(root.I18N.de, DE); Object.assign(root.I18N.en, EN); } catch (e) { /* egal */ }
const tx = (k, o, l) => fill(((l || (en() ? 'en' : 'de')) === 'en' ? EN : DE)[k] || DE[k] || k, o);
const tt = (k, o) => { try { return root.t ? root.t(k, o) : k; } catch (e) { return k; } };

// ------------------------------------------------------------------------------------------------ Grundlagen
const ARTEN = ['haus', 'laden', 'traum', 'familie', 'karriere', 'ruhe'];
const KAP = {   // je Art 3 Bedingungen (intern) – der Spieler sieht nur Titel, Bild und Sätze
  haus: ['job', 'geld', 'platzH'], laden: ['fach', 'geld', 'platzL'], traum: ['traum', 'traum', 'traum'],
  familie: ['freunde', 'paar', 'zuhauseF'], karriere: ['schule', 'wunsch', 'dabei'], ruhe: ['ruhig', 'freunde', 'stille'],
  pacht: ['rund', 'kaufgeld', 'kauf'],   // 29-LAGE: Pächter-Band „soll mir gehören“ (Laden/Karriere × Pächter)
};
const BILD = { haus: ['koffer', 'muenze', 'haus'], laden: ['hammer', 'muenze', 'schluessel'], traum: ['note', 'koepfe', 'stern'], familie: ['koepfe', 'herz', 'haus'], karriere: ['buch', 'koffer', 'stern'], ruhe: ['blatt', 'koepfe', 'bank'], pacht: ['hammer', 'muenze', 'buch'] };
const CFG = { geldH: 120, geldL: 90, fachTage: 20, dabeiTage: 30, stilleTage: 20, spieler: 15, kap: 10, kapSp: 15, rede: 39, deckel: 79, deckel2: 99, frage: 2, antragChance: 0.35, ch: 0.04, /* 27B-PRUEF: 21%→Ziel 10–20% */ chSp: 0.25, reichHaus: ['wohlhabend', 'reich'], rundTage: 14, rundKu: 0.5, kaufAnteil: 0.3 /* 29-LAGE [S] */ };
const day = () => (S() ? S().day || 0 : 0);
const pById = id => { try { return SIM().personById(+id); } catch (e) { return null; } };
const bOf = id => { try { return SIM().bOf(id); } catch (e) { return null; } };
const DB = b => { try { return SIM().DB(b) || {}; } catch (e) { return {}; } };
const BD = tp => (SIM() && SIM().BDEF && SIM().BDEF[tp]) || null;
const nmT = tp => { try { return SIM().nm(tp); } catch (e) { return tp; } };
const iName = (k, l) => { const v = tt('s_i_' + k); return (l || (en() ? 'en' : 'de')) === 'en' ? v.toLowerCase() : v; };
const kind = p => !p || p.main || (p.age || 0) < 14 || (root.WOHL && root.WOHL.istKind && root.WOHL.istKind(p) && (p.age || 0) < 14);
const hat = p => !kind(p) && ARTEN.includes(artOf(p));
function artOf(p) { let a = p.ziel; if (a === 'traum' && !p.traum) a = 'karriere'; if (a === 'familie' && (p.age || 0) < 18) a = 'karriere';   // unter 18 keine Romanze
  return ARTEN.includes(a) ? a : 'ruhe'; }
const archJobs = p => { try { return ((root.PEOPLE && root.PEOPLE.ARCH[p.arch]) || {}).jobs || []; } catch (e) { return []; } };
const rel2 = p => { let n = 0; for (const k in p.rel || {}) if (p.rel[k] > 25 && pById(k)) { n++; if (n >= 2) break; } return n; };
const bankBld = () => { try { const v = SIM().bankB; return (typeof v === 'function' ? v() : v) || null; } catch (e) { return null; } };
const laerm = p => { const h = bOf(p.home); if (!h) return 9; try { return (SIM().effectsAt(h.x, h.y) || {}).laerm || 0; } catch (e) { return 0; } };

// ------------------------------------------------------------------------------------------------ 29-LAGE: Lage × Art (Konzept D1–D4, G1)
function lage(p) {   // eigner · paechter · student · ohne · fach · fremd · rentner · schueler
  if (p.role === 'rentner') return 'rentner'; if (p.role === 'schueler' || (p.age || 0) < 18) return 'schueler';
  const pb = p.pacht ? bOf(p.pacht) : null, jb = p.job ? bOf(p.job) : null;
  if ((pb && pb.eigen === p.id) || (jb && jb.eigen === p.id && DB(jb).gewinn)) return 'eigner';
  if (pb) return 'paechter';
  const h = bOf(p.home); if (p.stu || ((p.age || 0) <= 24 && h && h.t === 'studentenheim')) return 'student';
  if (!jb) return 'ohne';
  return archJobs(p).includes(jb.t) || jobPasst(p) ? 'fach' : 'fremd';
}
const curSet = p => (p.lw && p.lw.ks === 'pacht' ? 'pacht' : artOf(p));   // welcher Kapitel-Satz gerade gilt
const GAT = { w: { G: 'Die Werkstatt', ga: 'die Werkstatt', gp: 'sie', g: 'workshop' }, d: { G: 'Der Laden', ga: 'den Laden', gp: 'er', g: 'shop' }, l: { G: 'Das Lokal', ga: 'das Lokal', gp: 'es', g: 'place' }, h: { G: 'Der Hof', ga: 'den Hof', gp: 'er', g: 'farm' } };
function gat(p) { const b = bOf(p.pacht || p.job), c = b ? DB(b).cat : ''; return GAT[c === 'industry' ? 'w' : c === 'food' ? 'l' : c === 'farm' ? 'h' : 'd']; }
const TON = { angsthase: 's', vertraeumt: 's', eigenbroetler: 's', verschwiegen: 's', fenstergucker: 's', abenteuerlustig: 'f', reizbar: 'f', klatschmaul: 'f', gelassen: 't', geizig: 't', morgenmuffel: 't', gewohnheitstier: 't' };
const ton = p => { if (root.STIMME) { try { const s = root.STIMME.ton(p); return 'sft'.includes(s) && s ? s : ''; } catch (e) { /* alt */ } }   // 30-STIMME: fester Ton aus stimme.js (Ziel-Sätze gibt es für s/f/t, sonst neutral)
  for (const t of p.traits || []) if (TON[t]) return TON[t]; return ''; };   // fest je Person aus den Eigenschaften
const istPaar = p => { const f = p.fam; return (p.age || 0) >= 18 && !!(f && f.pa && ['p', 'v', 'e'].includes(f.st)); };
function zielKey(p) {   // Lage-Sätze haben Vorrang vor Ton-Sätzen; fertige Bücher behalten ihren Satz (Ton)
  const L = p.lw, art = artOf(p), lg = (L && L.lage) || lage(p);
  if (L && !L.done) {
    if (curSet(p) === 'pacht') return 'lw_z_pacht';
    const k = ({ laden: { ohne: 'lw_zl_ohne', fremd: 'lw_zl_fremd', fach: 'lw_zl_fach', eigner: 'lw_zl_eigner' }, haus: { ohne: 'lw_zh_ohne', rentner: 'lw_zh_rentner', student: 'lw_zh_student' },
      karriere: { schueler: 'lw_zk_schueler', student: 'lw_zk_student', ohne: 'lw_zk_ohne', fremd: 'lw_zk_fremd', fach: 'lw_zk_fach' }, traum: { schueler: 'lw_zt_schueler' } }[art] || {})[lg];
    if (k) return k;
    if (art === 'familie') { if (lg === 'rentner') return 'lw_zf_rentner'; if (istPaar(p)) return 'lw_zf_paar'; }
    if (art === 'ruhe' && p.job && lg !== 'rentner') return 'lw_zr_arbeit';
  }
  const t = ton(p); return 'lw_z_' + art + (t ? '_' + t : '');
}
const gatO = (p, l) => { const G = gat(p); return (l || (en() ? 'en' : 'de')) === 'en' ? { g: G.g } : { G: G.G, ga: G.ga, gp: G.gp }; };
const zielSatz = (p, l) => tx(zielKey(p), gatO(p, l), l);
const W71 = (b, d) => window.SIM && SIM.preisVon ? SIM.preisVon(b) : d.cost || 0;   /* 71-ERTRAG: alter Preis für alte Gebäude */
const wert = b => { const d = BD(b.t) || {}; let w = W71(b, d); for (let i = 0; i < Math.min((b.lv || 1) - 1, (d.lvs || []).length); i++) w += d.lvs[i].cost || 0; return w; };
const kaufPreis = b => Math.round(wert(b) / 10) * 10;
function kaufBereit(p) {   // vorbereitet für Etappe 6 (Kauf-Brief im Rathaus: Ja / Später / Nein ohne Strafe): wer darf jetzt fragen?
  const L = p && p.lw, b = p && bOf(p.pacht); if (!L || L.done || L.ks !== 'pacht' || !b || b.eigen || !L.kap[0] || !L.kap[1] || L.kap[2]) return null; return { b, preis: kaufPreis(b) }; }
function rundTag(p) {   // 1× je Tag: Läuft der gepachtete Betrieb? (gestern genug Kundschaft bzw. besetzt und versorgt) [S]
  const L = p.lw, b = bOf(p.pacht); if (!b) return; const d = DB(b);
  if (b.closed || b.ohneWeg || b.brach || b.betrieb === 'leer') { L.pl = 0; return; }
  if (d.exp) { const y = b.custY || 0; if (!y) return; L.pl = y >= d.exp * CFG.rundKu ? (L.pl || 0) + 1 : 0; return; }   // 0 Kunden = Ruhetag, zählt nicht
  L.pl = b.leistung == null || b.leistung >= 0.45 ? (L.pl || 0) + 1 : 0;
}
function wechsel(p, ks) {   // Kapitel-Satz wechseln: nichts geht verloren (alter Satz wird aufgehoben, Wahres vorher still gesiegelt)
  const L = p.lw, old = curSet(p), kb = L.kb || (L.kb = {});
  if (old !== 'pacht' && KAP[old]) { const c = KAP[old]; for (let i = 0; i < 3; i++) if (!L.kap[i]) { let r = null; try { r = cond(p, c[i], i); } catch (e) { r = null; } if (r && r.ok) siegeln(p, i, r.b, true); } }
  kb[old] = { kap: L.kap.slice(), why: L.why.slice(), sp: L.sp.slice() };
  const nx = kb[ks] || { kap: [0, 0, 0], why: ['', '', ''], sp: [0, 0, 0] }; delete kb[ks];
  L.kap = nx.kap.slice(); L.why = nx.why.slice(); L.sp = nx.sp.slice(); if (ks === 'pacht') L.ks = 'pacht'; else delete L.ks;
  p.lwF0 = Math.max(p.lwF0 || 0, p.fav || 0); L.st = day();   // kein Herz-Verlust durch weniger Siegel
}
function lageSync(p, still) {   // beim Tageswechsel und beim Öffnen der Akte
  if (!hat(p)) return; const L = init(p), lg = lage(p), art = artOf(p); L.lage = lg;
  let ks = art;
  const pachtNeu = (art === 'laden' || art === 'karriere') && L.ks !== 'pacht' && p.pacht && bOf(p.pacht) && lg === 'paechter';   /* 31-BUG: wer schon pachtet, hat als Ziel „den Laden kaufen“ – auch wenn das alte Buch (eigener Laden) schon fertig ist */
  if (pachtNeu) ks = 'pacht';
  else if (L.done) ks = curSet(p);
  else if ((art === 'laden' || art === 'karriere') && p.pacht && bOf(p.pacht) && (L.ks === 'pacht' ? (lg === 'paechter' || lg === 'eigner') : (lg === 'paechter' && !p.zielOk))) ks = 'pacht';
  let neu = false; if (curSet(p) !== ks) { const d0 = L.done, alt = curSet(p); wechsel(p, ks); neu = true;
    if (pachtNeu && d0) { if (L.kb && L.kb[alt]) L.kb[alt].done = d0; L.done = 0; p.lwE = (p.lwE || []).filter(e => !(e.k === 'z' && e.alt)); } }   /* 31-BUG: fertiges Laden-Buch aufheben, Pacht-Buch neu beginnen (Ziel „Laden kaufen“) */
  const zk = zielKey(p);
  if (!still && !L.done && ((L.zk && L.zk !== zk) || neu)) { try { root.PEOPLE.mem(p, 'lwLage', { nm: p.first }); } catch (e) { /* egal */ } }
  L.zk = zk;
}

function init(p) {   // still: alte Stände bekommen alles nachgetragen, niemand verliert etwas
  if (p.lw && p.lw.v === 1) return p.lw;
  const zf = hash(p.id, 7) < 0.4 ? 1 : 0, d = day();
  const L = p.lw = { v: 1, zf, kap: [0, 0, 0], why: ['', '', ''], sp: [0, 0, 0], done: 0, st: d, jd: p.job ? { id: p.job, s: d - 5 } : null, rt: 0, fq: -1, ans: {} };
  if (zf) { const J = archJobs(p).filter(BD); L.wf = J.length ? J[(hash(p.id, 3) * J.length) | 0] : ''; L.gs = Math.round(80 + hash(p.id, 5) * 120); L.lr = +(0.6 + hash(p.id, 9) * 1.2).toFixed(2); }
  if (p.favMax == null) p.favMax = Math.max(p.fav || 0, (p.mem || []).length > 3 ? 20 : 0);   // alte „known“-Regel: mehr als 3 Erinnerungen = mindestens Bekannter
  if (p.lwF0 == null) p.lwF0 = p.fav || 0;   // Deckel gilt nur fürs Steigen: wer schon mehr hatte, behält es
  if (!p.lwE) { p.lwE = []; for (const m of p.mem || []) if (m.k === 'wunsch' && m.t) p.lwE.push({ k: 'w', t: m.t, d: m.d, alt: 1 }); }
  if (p.zielOk && hat(p)) { for (let i = 0; i < 3; i++) L.kap[i] = d; L.done = d; p.lwE.push({ k: 'z', d, alt: 1 }); }   // wer schon am Ziel war: 3 Siegel, ohne Szene
  else if (hat(p) && p.stats) { const c = KAP[artOf(p)]; for (let i = 0; i < 3; i++) { let r = null; try { r = cond(p, c[i], i); } catch (e) { r = null; } if (r && r.ok) { L.kap[i] = d; L.why[i] = r.b ? r.b.t : ''; p.lwE.push({ k: 'k', i, a: artOf(p), d, c: L.why[i], alt: 1 }); } }   // was schon stimmt, ist still gesiegelt (kein Herzen-Sprung)
    if (L.kap.every(Boolean)) { L.done = d; p.lwE.push({ k: 'z', d, alt: 1 }); if (!p.zielOk) { const st = stadt(); p.zielOk = 1; if (st) st.lwZ = (st.lwZ || 0) + 1; } } }
  return L;
}
function stadt() { const s = S(); if (!s) return null; const st = s.stat || (s.stat = {}); if (st.lwW == null) { st.lwW = st.wishes || 0; st.lwZ = s.people.filter(p => p.zielOk && !p.main).length; st.lwK = 0; } return st; }

// ------------------------------------------------------------------------------------------------ Kapitel prüfen
function wunschTyp(p) { const L = p.lw; if (L && L.zf) return L.wf || ''; if (p.jobT && BD(p.jobT)) return p.jobT; return archJobs(p).find(BD) || ''; }
function jobPasst(p) { const j = bOf(p.job); if (!j) return false; const w = wunschTyp(p); if (w) return j.t === w; const tg = DB(j).tags || []; return tg.some(x => (p.interests || []).includes(x)); }
function jobTage(p) { const L = p.lw; return L && L.jd && L.jd.id === p.job ? day() - L.jd.s : 0; }
function cond(p, c, i) {   // → { ok, b: Gebäude (Ursache) }
  const L = p.lw, art = artOf(p);
  switch (c) {
    case 'job': return { ok: !!p.job || p.role === 'rentner', b: bOf(p.job) };
    case 'geld': { const g = root.WOHL ? root.WOHL.zielGeld(p) : Math.max(0, p.geld || 0), sw = L.zf ? L.gs : art === 'laden' ? CFG.geldL : CFG.geldH; return { ok: g >= sw && (!root.FOERDER || root.FOERDER.eigenOk(p, sw)), b: bankBld() }; }   /* 29-FOERDER: Eigenanteil – höchstens die Hälfte aus Fördergeld */
    case 'platzH': case 'platzL': return { ok: !!p.zielOk, b: bOf(c === 'platzL' ? (p.pacht || p.job) : p.home) };
    case 'fach': { const j = bOf(p.job), fach = j && (archJobs(p).includes(j.t) || p.pacht || ['shops', 'food', 'services'].includes(DB(j).cat)); return { ok: !!p.pacht || (fach && jobTage(p) >= CFG.fachTage), b: j }; }
    case 'traum': { const st = (p.traum && p.traum.st) || 0; return { ok: st >= [2, 3, 4][i] || !!p.zielOk, b: null }; }
    case 'freunde': return { ok: rel2(p) >= 2, b: null };
    case 'paar': { const f = p.fam; return { ok: (p.age || 0) >= 18 && !!(f && f.pa && ['p', 'v', 'e'].includes(f.st)), b: null }; }
    case 'zuhauseF': { const f = p.fam, h = bOf(p.home); let ws = ''; try { ws = SIM().wohnSit(p).id; } catch (e) { ws = ''; } return { ok: !!h && ws !== 'eng' && ws !== 'not' && !!(f && (f.st === 'e' || (f.ki || []).length)), b: h }; }
    case 'schule': { if (p.role === 'schueler') { let sc = null; try { sc = SIM().schoolFor ? SIM().schoolFor(p) : null; } catch (e) { sc = null; } if (!sc) sc = S().b.find(b => DB(b).schule && !b.closed); return { ok: !!sc, b: sc }; } return { ok: !!p.job || (p.age || 0) >= 25, b: bOf(p.job) }; }
    case 'wunsch': return { ok: jobPasst(p), b: bOf(p.job) };
    case 'dabei': { let pf = 0.7; try { pf = SIM().perf(p); } catch (e) { pf = 0.7; } return { ok: jobPasst(p) && jobTage(p) >= CFG.dabeiTage && pf >= 0.55, b: bOf(p.job) }; }
    case 'ruhig': return { ok: laerm(p) < (L.zf ? L.lr : 1), b: bOf(p.home) };
    case 'stille': return { ok: (L.rt || 0) >= CFG.stilleTage, b: null };
    case 'rund': return { ok: (L.pl || 0) >= CFG.rundTage, b: bOf(p.pacht) };   // 29-LAGE: 14 Tage am Stück gut gelaufen [S]
    case 'kaufgeld': { const b = bOf(p.pacht), need = b ? kaufPreis(b) * CFG.kaufAnteil : 1e9, W = root.WOHL;   // 29-LAGE: Erspartes ≥ 30 % des Gebäudewerts [S], Eigenanteil-Regel wie 'geld'
      return { ok: (p.geld || 0) >= need && (!root.FOERDER || !W || !W.alt || root.FOERDER.eigenOk(p, W.alt(need))), b: bankBld() }; }
    case 'kauf': { const b = bOf(p.pacht); return { ok: !!b && b.eigen === p.id, b }; }   // 29-LAGE: Kauf-Brief (Etappe 6) setzt b.eigen
  }
  return { ok: false, b: null };
}
function siegeln(p, i, b, still) {
  const L = p.lw, d = day(), art = curSet(p); if (L.kap[i]) return; L.kap[i] = d; L.why[i] = b ? b.t : '';   // 29-LAGE: curSet
  const sp = !!(b && b.built != null && d - b.built <= CFG.spieler); L.sp[i] = sp ? 1 : 0;   // Ursachen-Merker: hat der Spieler das in den letzten 15 Tagen gebaut?
  p.lwE.push({ k: 'k', i, a: art, d, c: L.why[i], sp: sp ? 1 : 0 }); if (p.lwE.length > 24) p.lwE.splice(0, p.lwE.length - 24);
  const st = stadt(); if (st) st.lwK = (st.lwK || 0) + 1;
  if (still) return;
  p.fav = Math.min(100, (p.fav || 0) + (sp ? CFG.kapSp : CFG.kap)); p.glow = Math.max(p.glow || 0, 2);
  try { root.PEOPLE.mem(p, 'lwKap', { i, a: art, t: L.why[i] || undefined }); } catch (e) { /* egal */ }
  try { SIM().bubble(p, 'herz', true); } catch (e) { /* egal */ }
}
function abschluss(p) {
  const L = p.lw, d = day(); if (L.done) return; L.done = d; p.lwE.push({ k: 'z', d }); const st = stadt(); if (st) st.lwZ = (st.lwZ || 0) + 1;
  const sp = L.sp.some(Boolean);
  if (!p.zielOk) { p.zielOk = 1; try { root.PEOPLE.mem(p, 'ziel'); } catch (e) { /* egal */ } }
  p.fav = 100; p.favMax = 100; p.glow = 3; try { SIM().fame(sp ? 4 : 1, 'lebensweg'); } catch (e) { try { SIM().fame(sp ? 4 : 1); } catch (e2) { /* egal */ } }
  try { SIM().stat('lebensziel'); } catch (e) { /* egal */ }
}
function pruefe(p) {   // 1 Person: Kapitel nachtragen (in beliebiger Reihenfolge), Abschluss
  if (!hat(p)) return; const L = init(p); if (L.done) return;
  if (p.zielOk && L.ks !== 'pacht' && ['haus', 'laden', 'traum'].includes(artOf(p))) { const c = KAP[artOf(p)]; for (let i = 0; i < 3; i++) if (!L.kap[i]) siegeln(p, i, cond(p, c[i], i).b, false); abschluss(p); return; }
  const c = KAP[curSet(p)], d = day(); for (let i = 0; i < 3; i++) { if (L.kap[i]) continue; const r = cond(p, c[i], i); if (!r.ok) continue;   // 29-LAGE: curSet
    // Zufall bleibt (Schicksal 6): ist die Grundlage da, braucht es noch Zeit und Willen. Hat der Spieler es in den letzten 15 Tagen gebaut, geht es deutlich schneller.
    const sp = !!(r.b && r.b.built != null && d - r.b.built <= CFG.spieler), ch = c[i] === 'traum' || c[i] === 'rund' || c[i] === 'kauf' || (c[i] === 'fach' && p.pacht) ? 1 : sp ? CFG.chSp : CFG.ch;   // 29-LAGE: Pächter hat das Fach → sofort; rund/kauf tragen ihre Zeit schon in sich
    if (Math.random() < ch) siegeln(p, i, r.b, false); }
  if (L.kap.every(Boolean)) abschluss(p);
}
function deckel(p) {   // Herzen: Reden nur bis 39 (Fragen), ohne Abschluss höchstens 79, ab 2 Siegeln 99
  if (kind(p)) return 100; const L = p.lw; if (!L) return 100; if (L.done) return 100; const n = L.kap.filter(Boolean).length; return n >= 2 ? CFG.deckel2 : CFG.deckel;
}
function herzTag(p) { const c = deckel(p); if ((p.fav || 0) > c) p.fav = Math.max(c, p.lwF0 || 0); p.favMax = Math.max(p.favMax || 0, p.fav || 0); }

// ------------------------------------------------------------------------------------------------ Tageswechsel (1× je Spieltag, aus sim.js 'lw')
function tag() {
  const s = S(); if (!s || !s.people) return; stadt(); const d = day();
  for (const p of s.people) {
    if (kind(p)) { if (p.favMax == null) p.favMax = Math.max(p.fav || 0, (p.mem || []).length > 3 ? 20 : 0); continue; }
    const L = init(p);
    if (p.job) { if (!L.jd || L.jd.id !== p.job) L.jd = { id: p.job, s: d }; } else L.jd = null;
    L.rt = (p.stress || 0) < 20 ? (L.rt || 0) + 1 : Math.max(0, (L.rt || 0) - 2);
    if (p.pacht) rundTag(p); else if (L.pl) L.pl = 0;   // 29-LAGE
    try { lageSync(p); } catch (e) { console.warn('LW lage', e); }   // 29-LAGE
    if (!L.done && (p.id + d) % 2 === 0) pruefe(p);   // jede Person jeden 2. Tag (Leistung)
    herzTag(p);
  }
  try { eigenheim(); } catch (e) { console.warn('LW eigenheim', e); }
}

// ------------------------------------------------------------------------------------------------ Reiche mit Haus-Ziel → Eigenheim-Antrag (BAUANTRAG, Punkt 49)
const HAUS = ['bungalow', 'huette', 'wohnwagen'];
function eigenheim() {
  const BA = root.BAUANTRAG, s = S(); if (!BA || !s || !s.bauA || BA.belegt() || BA.heute()) return; const B = s.bauA, d = day();
  if (B.offen || B.zu || s.gruend || d < (B.schon || 0) || d - (B.last != null ? B.last : -99) < 6) return;
  if (root.STORY && root.STORY.tutorial) return; if (Math.random() > CFG.antragChance) return;
  const W = root.WOHL; if (!W) return; let bank = false; try { bank = SIM().bankOn(); } catch (e) { bank = false; }
  const c = s.people.filter(p => p.role === 'erwachsen' && !p.main && !p.pacht && !p.invest && p.ziel === 'haus' && !p.zielOk && (p.age || 0) >= 22 && CFG.reichHaus.includes(W.wealthOf(p)) && bOf(p.home) && !bOf(p.home).eigen && !(root.ZL && root.ZL.kaufStatt(p)) /* 32-ZIEL: erst kaufen, dann bauen */
    && !(B.nein && B.nein[p.id] && d < B.nein[p.id].nach));
  if (!c.length) return; if (s.people.length < 40) return;   // unter 40 Einwohnern bleibt es bei der Regel in bauantrag.js (nur, wer eng wohnt)
  c.sort((a, b) => (b.geld || 0) - (a.geld || 0));
  for (const p of c.slice(0, 3)) { const hh = s.people.filter(o => o.home === p.home && (o.unit || 0) === (p.unit || 0) && (o.hh === p.hh || o === p));
    if (hh.some(o => o !== p && o.role === 'erwachsen' && o.age > p.age)) continue;
    for (const t of HAUS) { const dd = BD(t); let lock = false; try { lock = SIM().reqLock(t); } catch (e) { lock = false; } if (!dd || (dd.tier || 0) > (s.stage || 0) || lock || hh.length > (dd.cap || 2)) continue;
      const g = BA._r.geld(p.geld, dd.cost, bank, false); if (!g) continue;
      if (BA.zwinge({ p, t, art: 'haus', g, eng: false })) { s.stat.lwAntrag = (s.stat.lwAntrag || 0) + 1; return; } }
  }
}

// ------------------------------------------------------------------------------------------------ Wünsche: offen oder zufällig
function wishVague(p, tp) { const tg = ((BD(tp) || {}).tags || []).find(x => tt('s_i_' + x) !== 's_i_' + x); return tg ? iName(tg) : ''; }
function wishText(p) {   // Text für die Karte; null = normal (offen)
  if (!p.wish || !hat(p)) return null; const L = init(p); if (!L.zf) return null; const v = wishVague(p, p.wish);
  if (!v) return en() ? 'would like something new nearby' : 'wünscht sich etwas Neues in der Nähe';
  return en() ? 'would like something for ' + v + ' nearby' : 'wünscht sich etwas für: ' + v + ', in der Nähe';
}
function attrappe(p, tp, s) {   // ein zweites, ähnliches Gebäude als falsche Spur (fest je Person)
  const t0 = ((BD(tp) || {}).tags || []).find(x => tt('s_i_' + x) !== 's_i_' + x), tg = t0 ? [t0] : (BD(tp) || {}).tags || [], all = Object.keys(SIM().BDEF || {}).filter(k => k !== tp && (BD(k).tags || []).some(x => tg.includes(x)) && !BD(k).hidden);
  if (!all.length) return ''; return all[(hash(p.id, s || 11) * all.length) | 0];
}
function onWish(p, w, small) {   // aus sim.js wishGrant
  if (!p) return; init(p); p.lwE.push({ k: 'w', t: w.t, d: day(), s: small ? 1 : 0 }); if (p.lwE.length > 24) p.lwE.splice(0, p.lwE.length - 24);
  const st = stadt(); if (st) st.lwW = (st.lwW || 0) + 1;
}

// ------------------------------------------------------------------------------------------------ Herzen-Stufen (Wissen)
const lvlK = p => Math.min(5, Math.floor(Math.max(p.favMax || 0, p.fav || 0) / 20));
function known(p) { if (p.favMax == null) init(p); return lvlK(p) >= 1; }

// ------------------------------------------------------------------------------------------------ „Was {Name} so sagt“
function offen(p) { const L = p.lw; const c = KAP[curSet(p)]; for (let i = 0; i < 3; i++) if (!L.kap[i]) return { i, c: c[i] }; return null; }
function sagtInfo(p) {   // 29-LAGE: erste wirklich offene Bedingung (cond nicht ok); stimmt alles und fehlt nur das Siegel → Sanduhr
  const L = p.lw, c = KAP[curSet(p)]; let f = -1;
  for (let i = 0; i < 3; i++) { if (L.kap[i]) continue; if (f < 0) f = i; let ok = false; try { ok = cond(p, c[i], i).ok; } catch (e) { ok = false; } if (!ok) return { i, c: c[i], zeit: false }; }
  return f < 0 ? null : { i: f, c: c[f], zeit: true };
}
function nennt(p, c) {   // Sache beim Namen (nur offene Leute ab Freund)
  if (c === 'job') { const j = archJobs(p).find(t => S().b.some(b => b.t === t && !b.closed)) || archJobs(p).find(BD); return j ? tx('lw_s_job3', { x: nmT(j) }) : tx('lw_s_job2'); }
  if (c === 'fach') { const j = archJobs(p).find(BD); return j ? tx('lw_s_fach3', { x: nmT(j) }) : tx('lw_s_fach2'); }
  if (c === 'wunsch') { const w = wunschTyp(p); return w ? tx('lw_s_wunsch3', { x: nmT(w) }) : tx('lw_s_wunsch2'); }
  if (c === 'geld') { const bk = !!bankBld(); return tx(bk ? 'lw_s_geld3b' : 'lw_s_geld3'); }
  if (c === 'kaufgeld') return bankBld() ? '' : tx('lw_s_kaufgeld3');   // 29-LAGE: Sparkasse steht schon → Satz stimmt nicht mehr
  return tx('lw_s_' + c + '3', gatO(p));
}
function sagtKeys(p, lv) {   // 29-LAGE: Schlüssel der Sätze (für Prüf-Tabelle Satz ↔ Bedingung)
  const o = sagtInfo(p); if (!o) return { o, k: ['lw_s_fertig'] };
  const n = lv >= 3 ? 3 : lv >= 1 ? 2 : 1;
  if (o.zeit) { const ks = (o.c === 'fach' ? ['lw_s_zeit_fach'] : o.c === 'geld' || o.c === 'kaufgeld' ? ['lw_s_zeit_geld'] : []).concat(['lw_s_zeit1', 'lw_s_zeit2']); return { o, k: ks.slice(0, n) }; }
  const k = ['lw_s_' + o.c + '1']; if (n >= 2) k.push('lw_s_' + o.c + '2'); if (n >= 3) k.push(p.lw.zf ? 'lw_s_zf3' : 'nennt'); return { o, k };
}
function sagt(p, lv) {
  const r = sagtKeys(p, lv), G = gatO(p); return r.k.map(k => (k === 'nennt' ? nennt(p, r.o.c) : tx(k, G))).filter(Boolean);
}

// ------------------------------------------------------------------------------------------------ Fragen (1 je Person und Tag gratis, Antwort ins Tagebuch)
function antwort(p, q, l) {
  const L = p.lw, lv = lvlK(p);
  if (q === 'w') {
    if (p.wish) { const i = wishVague(p, p.wish) || (l === 'en' ? 'something new' : 'etwas Neues'); if (lv < 1) return tx('lw_a_w0', { i }, l); if (!L.zf) return tx('lw_a_w1', { b: nmT(p.wish) }, l);
      if (lv < 3) return tx('lw_a_wz', { i }, l); const a = attrappe(p, p.wish), two = hash(p.id, day()) < 0.5 ? [p.wish, a] : [a, p.wish]; return a ? tx('lw_a_wz3', { b1: nmT(two[0]), b2: nmT(two[1]) }, l) : tx('lw_a_wz', { i }, l); }
    if (lv < 1) { const I = p.interests || [], fehlt = k => !S().b.some(b => !b.closed && b.betrieb !== 'leer' && (DB(b).tags || []).includes(k)), i0 = I.find(fehlt) || I[0];   /* dasselbe Interesse wie in „Aktuelle Wünsche“ */ return i0 ? tx('lw_a_w0', { i: iName(i0) }, l) : tx('lw_a_w0b', null, l); } return zielSatz(p, l);   /* 29-LAGE */
  }
  if (q === 'j') {
    if (p.role === 'rentner') return tx('lw_a_jrente', null, l);
    if (p.role === 'schueler' || (p.age || 0) < 18) return tx('lw_a_jschule', { i: iName((p.interests || [])[0] || 'musik') }, l);
    if (p.job && jobPasst(p)) return tx('lw_a_jok', null, l);
    const w = wunschTyp(p); if (lv < 1 || !w) return tx('lw_a_j0', null, l); if (!L.zf) { const ol = root.LANG; root.LANG = l; try { return root.pName ? root.pName(tx('lw_a_j1', { b: nmT(w) }, l)) : tx('lw_a_j1', { b: nmT(w), name: '' }, l); } finally { root.LANG = ol; } }
    if (lv < 3) return tx('lw_a_jz', null, l); if (lv >= 4) return tx('lw_a_jz4', { b: nmT(w) }, l);   /* 28-STELLE: ab Stufe 4 eindeutig */ const J = archJobs(p).filter(x => x !== w && BD(x)), a = J.length ? J[(hash(p.id, 13) * J.length) | 0] : attrappe(p, w, 13);
    if (!a) return tx('lw_a_jz', null, l); const two = hash(p.id, 17) < 0.5 ? [w, a] : [a, w]; return tx('lw_a_jz3', { b1: nmT(two[0]), b2: nmT(two[1]) }, l);
  }
  if (lv < 3) return tx('lw_a_g0', null, l);
  const o = offen(p); if (!o) return tx('lw_s_fertig', null, l); const ol = root.LANG; root.LANG = l; try { return sagt(p, 3).join(' '); } finally { root.LANG = ol; }
}
function fragen(id, q) {
  const p = pById(id); if (!p || !hat(p) || !['w', 'j', 'g'].includes(q)) return null; const L = init(p), d = day();
  if (L.fq === d) return null; if (q === 'g' && lvlK(p) < 3) return null;
  const run = l => { const ol = root.LANG; root.LANG = l; try { return antwort(p, q, l); } finally { root.LANG = ol; } };   // jede Sprache mit ihren eigenen Namen
  L.fq = d; L.ans[q] = { d, de: run('de'), en: run('en') };
  if (q === 'j' && p.role === 'erwachsen' && wunschTyp(p) && lvlK(p) >= (L.zf ? 4 : 1)) L.wk = 1;   // 28-STELLE: Wunschberuf jetzt bekannt
  if ((p.fav || 0) < CFG.rede) p.fav = Math.min(CFG.rede, (p.fav || 0) + CFG.frage); p.favMax = Math.max(p.favMax || 0, p.fav);
  try { root.PEOPLE.mem(p, 'lwFrage', { q, sx: p.sex }); } catch (e) { /* egal */ }
  try { SIM().bubble(p, lvlK(p) >= 1 ? 'nett' : 'idee', false); } catch (e) { /* egal */ }
  try { root.SIM.stat('lwFrage'); } catch (e) { /* egal */ }
  return L.ans[q][en() ? 'en' : 'de'];
}
function memText(m) {   // aus sim.js memText (nur für lw-Einträge)
  if (m.k === 'lwFrage' && m.n && root.FRAGEN) return root.FRAGEN.memText(m);   // 30-FRAGEN
  if (m.k === 'lwFrage') { return tx('lw_m_frage', { x: tx('lw_mq_' + m.q + (m.sx === 'm' ? '_m' : '')) }); }
  if (m.k === 'lwKap') return tx('lw_m_kap', { x: tx('lw_k_' + (m.a || 'haus') + (m.i || 0)) });
  if (m.k === 'lwLage') return tx('lw_m_lage', { n: m.nm || '' });   // 29-LAGE
  return '';
}

// ------------------------------------------------------------------------------------------------ Daten für die Akte
function datum(d) {   // „3. Mai“ / „May 3“
  let c = null; try { c = SIM().calendar(); } catch (e) { c = null; } if (!c) return ''; const mon0 = ((c.month - c.monthIndex) % 12 + 12) % 12, md = c.monthDays || 30, mi = Math.floor(d / md) + mon0, mo = tt('s_mon' + (mi % 12)), dom = d % md + 1;
  return en() ? mo + ' ' + dom : dom + '. ' + mo;
}
function wort(p) { const L = p.lw; if (L.done) return tx('lw_w_ok'); const n = L.kap.filter(Boolean).length; if (n >= 2) return tx('lw_w_nah'); const last = Math.max(L.st || 0, ...L.kap); return day() - last > 14 ? tx('lw_w_stockt') : tx('lw_w_voran'); }
function erreicht(p) {
  const out = []; for (const e of (p.lwE || []).slice().reverse()) {
    const wann = e.alt ? tx('lw_e_alt') : datum(e.d);
    if (e.k === 'w') out.push({ t: tx('lw_e_w', { b: nmT(e.t) }), wann, ic: 'w' });
    else if (e.k === 'k') out.push({ t: tx('lw_e_k', { x: tx('lw_k_' + e.a + e.i) }) + (e.c ? ' · ' + tx('lw_e_seit', { b: nmT(e.c) }) : ''), wann, ic: 'k', sp: e.sp });
    else if (e.k === 'z') out.push({ t: tx('lw_e_z'), wann, ic: 'z' });
    else if (e.k === 's' && root.WEND) out.push({ t: root.WEND.siegelZeile(e), wann, ic: 'k' });   /* LW3-6: Lebens-Siegel */
  }
  return out;
}
const jobWeg = (p, c) => !!c && ['job', 'dabei', 'wunsch', 'fach'].includes(c) && !p.job && p.role !== 'rentner';   /* 31-BUG: Kapitel mit Arbeit erreicht, Stelle inzwischen weg */
function akte(id) {
  const p = typeof id === 'object' ? id : pById(id); if (!p) return null; const lv = lvlK(p), name = p.first;
  const E = erreicht(p).filter(e => lv >= 1 || e.ic !== 'k'), nw = (p.lwE || []).filter(e => e.k === 'w').length, nk = (p.lwE || []).filter(e => e.k === 'k').length;
  const o = { lvl: lv, name, erreicht: E, nW: nw, nK: nk, zaehl: lv >= 1 ? tx('lw_zaehl', { w: nw, k: nk }) : tx('lw_zaehl1', { w: nw }), tile: tx('lw_tile', { n: E.length }), kind: !hat(p) };
  if (!hat(p)) return o; const L = init(p); try { lageSync(p); } catch (e) { /* egal */ } const art = curSet(p);   // 29-LAGE: Satz und Kapitel nach Lage
  o.locked = lv < 1; o.kennen = tx('lw_kennen', { n: name }); o.satz = lv >= 1 ? zielSatz(p) : ''; o.lage = L.lage; o.wort = lv >= 2 ? wort(p) : ''; o.zf = !!L.zf && lv >= 1; o.zfText = tx('lw_zufall', { n: name });
  let next = -1; for (let i = 0; i < 3; i++) if (!L.kap[i]) { next = i; break; }
  o.seals = [0, 1, 2].map(i => { const z = lv < 1 ? 'grau' : L.kap[i] ? 'siegel' : (lv >= 4 || (lv >= 3 && i === next)) ? 'bild' : 'grau', ic = L.zf && z === 'bild' ? 'frage' : BILD[art][i];
    return { st: z, img: sealImg(z, ic), title: z === 'siegel' ? tx('lw_k_' + art + i) : z === 'bild' ? tx('lw_bild') : tx('lw_grau'), when: L.kap[i] ? (L.done && !L.why[i] && L.kap[i] === L.done && (p.lwE || []).some(e => e.k === 'z' && e.alt) ? tx('lw_e_alt') : datum(L.kap[i])) : '', why: L.kap[i] && L.why[i] ? tx('lw_e_seit', { b: nmT(L.why[i]) }) : '', weg: L.kap[i] && jobWeg(p, KAP[art] && KAP[art][i]) ? tx('lw_jobweg') : '' }; });   /* 31-BUG: Kapitel bleibt erreicht, zeigt aber den heutigen Stand */
  if (root.WEND && root.WEND.akteSiegel) { try { o.seals = o.seals.concat(root.WEND.akteSiegel(p, lv)); } catch (e) { /* egal */ } }   /* LW3-6: goldene Lebens-Siegel + kleines Ziel unter den 3 Kapiteln */
  o.sagtH = tx('lw_sagt', { n: name }); o.sagt = sagt(p, lv);
  { const of = offen(p); if (of && of.c === 'wunsch' && lv >= 3 && !L.zf && wunschTyp(p)) L.wk = 1; }   // 28-STELLE: offen gesagt = bekannt
  const d = day(), heute = L.fq === d, arbeit = p.role === 'erwachsen' && !p.job && !p.pacht;
  o.fragen = { h: tx('lw_fr_h'), hint: heute ? tx('lw_fr_morgen') : tx('lw_fr_hint'), heute,
    q: (arbeit ? ['j', 'w', 'g'] : ['w', 'j', 'g']).map(q => ({ id: q, label: tx('lw_fr_' + q), lock: q === 'g' && lv < 3, lockT: tx('lw_fr_lock'), ans: L.ans[q] ? L.ans[q][en() ? 'en' : 'de'] : '', wann: L.ans[q] ? datum(L.ans[q].d) : '' })) };
  return o;
}
function dots(id) { const p = pById(id); if (!p || !hat(p) || lvlK(p) < 1) return null; const L = init(p); return L.kap.map(Boolean); }
function kasse() { const st = stadt(); return st ? tx('lw_kasse', { w: st.lwW || 0, z: st.lwZ || 0 }) : ''; }

// ------------------------------------------------------------------------------------------------ Siegel zeichnen (24×24, gezeigt in 48 px, pixelig)
const ICON = {
  muenze: ['..xxxxx..', '.x.....x.', 'x..xxx..x', 'x..x....x', 'x..xxx..x', 'x....x..x', 'x..xxx..x', '.x.....x.', '..xxxxx..'],
  haus: ['....x....', '...xxx...', '..xxxxx..', '.xxxxxxx.', 'xxxxxxxxx', '.x.....x.', '.x.x..xx.', '.x.x..xx.', '.xxxxxxx.'],
  schluessel: ['.xxx.....', 'x...x....', 'x.x.xxxxx', 'x...x.x.x', '.xxx..x..'],
  hammer: ['xxxxx....', 'xxxxxx...', 'xxxxx....', '..x......', '...x.....', '....x....', '.....x...', '......x..', '.......x.'],
  koffer: ['...xxx...', '..x...x..', 'xxxxxxxxx', 'xxxxxxxxx', 'xxxx.xxxx', 'xxxxxxxxx', 'xxxxxxxxx'],
  note: ['....xxxx.', '....x..x.', '....x..x.', '....x..x.', '..xxx.xx.', '.xxxx.xxx', '.xxx..xx.'],
  koepfe: ['.xx...xx.', 'x..x.x..x', 'x..x.x..x', '.xx...xx.', '.........', 'xxxx.xxxx', 'x..x.x..x', 'x..x.x..x'],
  stern: ['....x....', '....x....', '...xxx...', 'xxxxxxxxx', '.xxxxxxx.', '..xxxxx..', '..xx.xx..', '.xx...xx.'],
  herz: ['.xx...xx.', 'xxxx.xxxx', 'xxxxxxxxx', 'xxxxxxxxx', '.xxxxxxx.', '..xxxxx..', '...xxx...', '....x....'],
  buch: ['xxxx.xxxx', 'x..x.x..x', 'x.xx.xx.x', 'x..x.x..x', 'x.xx.xx.x', 'x..x.x..x', 'xxxxxxxxx'],
  blatt: ['......xxx', '....xxxxx', '..xxx.xxx', '.xxx.xxx.', '.xx.xxxx.', '.x.xxxx..', '..xxx....', '.x.......', 'x........'],
  bank: ['xxxxxxxxx', '.........', 'xxxxxxxxx', 'xxxxxxxxx', '.x.....x.', '.x.....x.', 'xxx...xxx'],
  frage: ['..xxxxx..', '.xx...xx.', '......xx.', '....xxx..', '...xx....', '...xx....', '.........', '...xx....'],
};
const imgC = {};
function sealImg(st, ic) {
  const k = st + ':' + ic; if (imgC[k]) return imgC[k]; if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas'); c.width = 24; c.height = 24; const g = c.getContext('2d'), px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  const gold = st === 'gold', wax = st === 'siegel' || gold, P = gold ? { rim: '#5a3206', base: '#c8881c', hi: '#f2c24a', gl: '#fff0b0', dk: '#8a560e', imp: '#b07418', ic: '#4a2804', icl: '#ffd870' }   /* LW3-6: goldenes Wachs für Lebens-Siegel */
    : wax ? { rim: '#4e0a12', base: '#b0243a', hi: '#e2585a', gl: '#ffc4b0', dk: '#7a1222', imp: '#9a1a30', ic: '#480610', icl: '#f07a70' }
    : { rim: '#3a322c', base: '#867a70', hi: '#a89c90', gl: '#d4c8bc', dk: '#62584e', imp: '#7a6e64', ic: st === 'bild' ? '#33261a' : '#5a5048', icl: '#b4a89c' };
  const R0f = a => wax ? 9.2 + Math.sin(a * 7 + 0.6) * 0.75 + Math.sin(a * 3 + 1.1) * 0.35 : 9.2;
  // weicher Schatten unter dem Siegel
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const dx = x + 0.5 - 12.6, dy = (y + 0.5 - 13.6) * 1.15, r = Math.sqrt(dx * dx + dy * dy); if (r < 9.6) px(x, y, 'rgba(20,10,4,.38)'); }
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const dx = x + 0.5 - 12, dy = y + 0.5 - 12, a = Math.atan2(dy, dx), r = Math.sqrt(dx * dx + dy * dy), R0 = R0f(a);
    if (r > R0) continue; const lit = dx + dy < 0; let col;
    if (r > R0 - 1) col = P.rim;                                   // Außenkante
    else if (r > R0 - 2.6) col = lit ? P.hi : P.dk;                 // Wulst (oben links Licht)
    else if (r > R0 - 3.4) col = lit ? P.dk : P.hi;                 // Innenkante der Prägung (umgekehrtes Licht)
    else col = P.imp;                                              // eingeprägte Mitte
    px(x, y, col);
  }
  const m = ICON[ic] || ICON.stern, w = Math.max(...m.map(r => r.length)), h = m.length, ox = 12 - Math.floor(w / 2), oy = 12 - Math.floor(h / 2), on = (x, y) => y >= 0 && y < h && m[y][x] === 'x';
  const motiv = (mm, ox2, oy2) => { const on2 = (x, y) => y >= 0 && y < mm.length && mm[y][x] === 'x'; mm.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === 'x') { px(ox2 + x, oy2 + y, P.ic); if (!on2(x + 1, y + 1)) px(ox2 + x + 1, oy2 + y + 1, P.icl); } }); mm.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === 'x') px(ox2 + x, oy2 + y, P.ic); }); };
  void on;
  if (st !== 'grau') motiv(m, ox, oy);
  else motiv(['.xxx.', 'xxxxx', 'xxxxx', '.xxx.', '.xxx.', 'xxxxx', 'xxxxx'], 10, 8);   // grau: Schlüsselloch eingeprägt
  px(6, 7, P.gl); px(7, 6, P.gl); px(8, 5, P.gl); if (wax) { px(5, 9, P.gl); px(16, 18, P.hi); }
  return (imgC[k] = c.toDataURL());
}

// ------------------------------------------------------------------------------------------------ 28-STELLE: Stelle vermitteln (Wunsch-Arbeit sichern)
// Sichtbar nur, wenn der Wunschberuf bekannt ist (Frage „Welche Arbeit …“ beantwortet; Zufall-Leute erst ab Stufe 4, dann eindeutig).
// L.wk = Wunsch bekannt · L.vm = { t, d } vorgemerkt · L.vj = vermittelte Stelle (bleibt beim Tages-Wechsel nach Wegzeit)
let stFrage = 0;   // Person, bei der gerade die Bestätigung offen ist
const bnB = b => { try { return SIM().bn(b); } catch (e) { return nmT(b.t); } };
const jobsOf = b => DB(b).jobs || 0;
const stelleFrei = b => !!b && jobsOf(b) > 0 && !b.closed && !b.ohneWeg && b.betrieb !== 'leer' && (b.staff || 0) < jobsOf(b);
function wkMig(p) {   // alte Stände: wer die Antwort schon offen bekommen hat, gilt als bekannt
  const L = p.lw; if (L.wk != null) return; const a = L.ans && L.ans.j; L.wk = 0; if (!a || !wunschTyp(p)) return;
  if (L.zf) { if (a.de && a.de === tx('lw_a_jz4', { b: '' }, 'de')) L.wk = 1; return; }
  const nein = ['lw_a_j0', 'lw_a_jok', 'lw_a_jrente'].map(k => tx(k, null, 'de')); if (a.de && !nein.includes(a.de) && a.de.indexOf(tx('lw_a_jschule', { i: '' }, 'de').slice(0, 10)) !== 0) L.wk = 1;
}
const stelleOk = p => !!p && !kind(p) && p.role === 'erwachsen' && !p.main && !p.pacht && (p.age || 0) >= 18;
function stelleInfo(p) {
  if (!stelleOk(p) || !hat(p)) return null; const L = init(p); wkMig(p); if (!L.wk) return null;
  const w = wunschTyp(p); if (!w || !BD(w) || !jobsOf({ t: w })) return null;
  if (L.vm && L.vm.t !== w) L.vm = null;
  const cur = bOf(p.job), s = S(); if (cur && cur.t === w) { if (L.vm) L.vm = null; return { w, ok: 1, b: cur, L }; }
  const all = s.b.filter(b => b.t === w && !b.closed), h = bOf(p.home), dist = b => h ? Math.abs(b.x - h.x) + Math.abs(b.y - h.y) : 0;
  const frei = all.filter(stelleFrei).sort((a, b) => dist(a) - dist(b))[0] || null;
  return { w, L, cur, frei, voll: !frei && all.length > 0, keins: !all.length };
}
function stelleHtml(id) {
  const p = pById(id), I = stelleInfo(p); if (!I) return ''; const e = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const W = nmT(I.w), btn = (k, cls, txt) => '<button class="' + cls + '" data-lwst="' + k + '">' + e(txt) + '</button>', row = x => '<div class="lw-st-row" style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">' + x + '</div>';
  let h = '<h3>' + e(tx('lw_st_h')) + '</h3>';
  if (I.ok) return I.L.vj === p.job ? h + '<p class="sm">' + e(tx('lw_st_ok', { b: bnB(I.b) })) + '</p>' : '';
  h += '<p class="sm">' + e(tx('lw_st_will', { n: p.first, b: W })) + '</p>';
  if (I.frei) {
    if (stFrage === p.id) return h + '<p class="sm"><b>' + e(tx('lw_st_frage', { b: bnB(I.frei) })) + '</b>' + (I.cur ? '<br>' + e(tx('lw_st_folge', { a: bnB(I.cur) })) : '') + '</p>' + row(btn('ja', 'pri', tx('lw_st_ja')) + btn('nein', 'ghost', tx('lw_st_nein')));
    return h + row(btn('frage', 'pri', tx('lw_st_btn', { b: bnB(I.frei) })));
  }
  if (I.keins) { h += '<p class="sm mut">' + e(tx('lw_st_keins', { b: W })) + (I.L.vm ? ' ' + e(tx('lw_st_brett')) : '') + '</p>'; }
  else h += '<p class="sm mut">' + e(tx('lw_st_voll', { b: W })) + '</p>';
  if (I.L.vm) return h + '<p class="sm"><b>' + e(tx('lw_st_vmIst', { b: W })) + '</b></p>' + row(btn('vmx', 'ghost', tx('lw_st_vmX')));
  return h + row(btn('vm', 'pri', tx('lw_st_vm'))) + '<p class="sm mut">' + e(tx(I.keins ? 'lw_st_keinsH' : 'lw_st_vmH')) + '</p>';
}
function stelleGeschafft(p, b) {   // Laune +, kleiner Herz-Schritt, Lebensweg wie bei passender Arbeit
  const L = p.lw, d = day(); L.vm = null; L.vj = b.id; L.jd = { id: b.id, s: d };
  p.mood = clamp((p.mood || 0) + 2, -10, 10); p.fav = Math.max(p.fav || 0, Math.min(deckel(p), (p.fav || 0) + 4)); p.favMax = Math.max(p.favMax || 0, p.fav); p.glow = Math.max(p.glow || 0, 2);
  try { SIM().bubble(p, 'herz', true); } catch (e) { /* egal */ }
  if (hat(p) && !L.done) { const c = KAP[curSet(p)]; for (let i = 0; i < 3; i++) if (!L.kap[i] && (c[i] === 'job' || c[i] === 'wunsch') && cond(p, c[i], i).ok) siegeln(p, i, b, false); if (L.kap.every(Boolean)) abschluss(p); }
  try { SIM().stat('stelleVermittelt'); } catch (e) { /* egal */ }
}
function stelle(id, act) {   // aus ui.js (Knöpfe data-lwst)
  const p = pById(id), I = stelleInfo(p); if (!I) { stFrage = 0; return false; }
  if (act === 'frage') { if (I.frei) stFrage = p.id; return true; }
  if (act === 'nein') { stFrage = 0; return true; }
  if (act === 'ja') { stFrage = 0; if (!I.frei) return false; let ok = false; try { ok = SIM().jobSetzen(p, I.frei); } catch (e) { ok = false; } if (!ok) return false; stelleGeschafft(p, I.frei); return true; }
  if (act === 'vm') { if (I.frei) return false; I.L.vm = { t: I.w, d: day() }; try { SIM().bubble(p, 'nett', false); } catch (e) { /* egal */ } return true; }
  if (act === 'vmx') { I.L.vm = null; return true; }
  return false;
}
function vorrang() {   // aus sim.js hire(): vorgemerkte Leute bekommen eine frei gewordene Stelle ihrer Wunsch-Art zuerst
  const s = S(); if (!s || !s.people) return;
  for (const p of s.people) { const L = p.lw; if (!L || !L.vm) continue;
    if (!stelleOk(p) || wunschTyp(p) !== L.vm.t) { L.vm = null; continue; }
    const cur = bOf(p.job); if (cur && cur.t === L.vm.t) { L.vm = null; continue; }
    const h = bOf(p.home), dist = b => h ? Math.abs(b.x - h.x) + Math.abs(b.y - h.y) : 0, b = s.b.filter(x => x.t === L.vm.t && stelleFrei(x)).sort((a, c) => dist(a) - dist(c))[0]; if (!b) continue;
    let ok = false; try { ok = SIM().jobSetzen(p, b); } catch (e) { ok = false; } if (!ok) continue; stelleGeschafft(p, b);
    try { if (root.ui && root.ui.toast && !s.fresh) root.ui.toast(tx('lw_st_toast', { n: p.first, b: bnB(b) })); } catch (e) { /* egal */ } }
}
const fest = p => !!(p && p.lw && p.lw.vj && p.lw.vj === p.job);
function brett(add, built) {   // aus sim.js wishBoard(): Vorgemerkte ohne Gebäude stehen auf dem Wunschbrett
  const s = S(); if (!s) return; for (const p of s.people) { const L = p.lw; if (L && L.vm && !built[L.vm.t] && BD(L.vm.t) && stelleOk(p)) add(L.vm.t, p, null, 1); }
}

// 31-BUG: neu Erreichtes (Wunsch erfüllt, Kapitel, Lebensziel) seit dem letzten Blick auf „Wünsche & Ziele“ – je Person gespeichert (p.lwSeen); alte Stände: alles gesehen
const neuErreicht = id => { const p = typeof id === 'object' ? id : pById(id); if (!p) return false; const n = (p.lwE || []).length; if (p.lwSeen == null) { if (!p.lw || p.lw.v !== 1) return false; /* LW3-7: alter Stand vor dem ersten Lebensweg-Tag – sonst zählen die still nachgetragenen Siegel als neu */ p.lwSeen = n; return false; } if (p.lwSeen > n) p.lwSeen = n; return n > p.lwSeen; };
const gesehen = id => { const p = typeof id === 'object' ? id : pById(id); if (p) p.lwSeen = (p.lwE || []).length; };
let STERN = '';
function sternImg() { if (STERN) return STERN; try { const R = ['....k....', '...kyk...', '...kyk...', 'kkkkywkkk', 'kyyyyyyyk', '.kyyyyyk.', '..kyoyk..', '.kyokoyk.', 'kook.kook'], c = document.createElement('canvas'); c.width = 9; c.height = 9; const g = c.getContext('2d'), P2 = { k: '#7a4a0a', y: '#ffd23a', w: '#fff6c8', o: '#e8a018' };
  R.forEach((r, y) => [...r].forEach((ch, x) => { if (!P2[ch]) return; g.fillStyle = P2[ch]; g.fillRect(x, y, 1, 1); })); STERN = c.toDataURL(); } catch (e) { STERN = ''; } return STERN; }
root.LW = { neuErreicht, gesehen, sternImg, CFG, tx, tag, pruefe, init, akte, dots, fragen, known, lvlK, wishText, onWish, memText, kasse, deckel, sealImg, artOf, hat, eigenheim, _antwort: antwort, stelleHtml, stelle, stelleInfo, vorrang, fest, brett, datum, stelleGeschafft /* 32-JOB */, _ziel: p => { if (!hat(p)) return false; const L = init(p); if (L.done) { if (!p.zielOk) p.zielOk = 1; return true; } abschluss(p); return true; } /* LW3-6: Ruhestand im eigenen Haus zählt als Lebensziel */, _siegel: (p, i, b) => { const L = init(p); if (!hat(p) || L.done || L.kap[i]) return false; siegeln(p, i, b, false); if (L.kap.every(Boolean)) abschluss(p); return true; } /* 32-JOB2: Lehrweg-Siegel zählen fürs Lebensziel */,
  lage, lageSync, curSet, zielKey, zielSatz, kaufPreis, kaufBereit, _sagtKeys: sagtKeys, _cond: (p, c, i) => cond(p, c, i), KAP, jobWeg, sagt /* 30-FRAGEN */ };   // 29-LAGE   // 28-STELLE · 29-FOERDER: datum
})(typeof window !== 'undefined' ? window : globalThis);
