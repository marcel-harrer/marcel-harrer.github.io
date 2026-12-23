// Fogwick – Texte zur Hexenhütte „Das Haus im Wald“ und Hester Magby (DE/EN). // 29-HEXE
// Quelle: Endlos-Erlebnisse Konzept.md, B4/B5/B6/B7/B10 (wörtlich). Eigennamen englisch. {name} = Spielername, {j} = Jahr.
(function (root) {
'use strict';
root.HEXETXT = {
  de: {
    // Film
    f_zeile: 'Was macht ihr da?', f_klein: 'Sie wohnt hier schon immer', f_gross: "Hollow's Eve {j}", f_skip: 'Tippen: überspringen',
    // Gespräch direkt nach dem Film
    d1: 'In all den Jahren klopft keiner. Und dann kommen vier auf einmal – ohne zu klopfen.',
    d2: 'Das im Kessel ist Pflaumenmus. Kein Zaubertrank. Es hilft allerdings bei Husten, also streiten wir nicht.',
    d3: 'Und du bist den Stiefeln nachgegangen, was? Gute Augen. Lästig, aber gut.',
    d4: 'Hester Magby. Für die Kinder: die Hexe. Lass ihnen das, {name}. Sie haben hier sonst so wenig zum Fürchten.',
    d5: 'Die Lampe bringe ich dem Kleinen morgen zurück. Mit einem Glas dazu. Und jetzt runter von meinem Farn.',
    wer0: '???', wer: 'Hester',
    // Karte der Hütte
    k_name: 'Hexenhütte', k_text: 'Hier wohnt Hester Magby. Sie macht Tee, sagt wenig und gehört zu keiner Statistik.',
    k_text4: 'Das Haus der Magbys. Am Fenster stehen zwei Tassen. Eine ist immer warm.',
    k_gebiet: 'Waldrand · ohne Hausnummer', k_zu: 'Schließen', k_akte: 'Hester', k_geruecht: 'Was man sagt',
    // Spuren, Ersatz-Zeile
    spur: 'Stiefel, viel zu groß. Kurze Schritte. Sie führen zum Wald.',
    // Schutz-Hinweise
    s_vor: 'Zu dicht. Hier kommt keine Axt durch.', s_nach: 'Diese Bäume gehören zur Hütte. Sie bleiben stehen.',
    s_bau: 'Hier geht nur Laterne, Bank, Blumen oder ein Feldweg.',
    // Gerüchte
    g_hugo: 'Die Hütte? Die steht da, seit ich denken kann, {name}. Ich mache beim Holzen einen Bogen drum. Fragt man nicht, warum.',
    g_vesper: 'In der Flurkarte von 1911 ist sie eingezeichnet. Mit Bleistift. Jemand hat „stimmt“ danebengeschrieben.',
    g_alma: 'Natürlich wohnt da wer. Hast du nie den Rauch gesehen? Ich dachte, das weiß jeder.',
    g_quill: 'Die Akte Magby lag hinter dem Schrank. Angelegt hat sie mein Vorvorgänger. Bezahlt wurde stets mit Tee.',
    // Hester an späteren Hollow's Eves
    h_spaeter: 'Dieses Jahr haben sie geklopft. Ich war fast enttäuscht. Nimm ein Glas mit, {name}, ich habe zu viel gekocht. Wie jedes Jahr.',
    // Akte (von Quill geführt)
    a_titel: 'Akte Magby', a_name: 'Name', a_namew: 'Magby, Hester', a_wohn: 'Wohnhaft', a_wohnw: 'Wald, ohne Hausnummer',
    a_alter: 'Alter', a_alterw: 'verweigert („alt genug“)', a_beruf: 'Beruf', a_berufw: '„Tee“', a_seit: 'Zugezogen am', a_seitw: '„schon immer“',
    a_bem: 'Bemerkung', a_bemw: 'Akte lag ganz hinten im Schrank, Staub darauf. Ablage unter „H“.',
    a_fam: 'Großtante', a_famw: 'Margaret „Old Mag“ Magby',
    a_rand: 'Am Rand der Stadt', a_zaehlt: 'Zählt nicht als Einwohnerin. Keine Steuer, keine Miete.',
    // Reiter / Laune
    r_akte: 'Akte', r_buch: 'Lebensbuch', r_fragen: 'Fragen',
    st0: 'Fremde', st1: 'Geduldet', st2: 'Teegast', st_nx: 'nächste Stufe ab {n} Herzen',
    lw0: 'verschlossen', lw1: 'brummig', lw2: 'beinahe freundlich', laune: 'Laune',
    // Lebensbuch
    lb_besuch: "Hollow's Eve {j}: Besuch von vier jungen Leuten. Kurz.",
    lb_stiefel: '{name} ist den Stiefeln nachgegangen und nicht weggerannt.',
    lb_stiefel0: 'Jemand ist den Stiefeln nachgegangen und nicht weggerannt.',
    lb_licht: '{name} hat ihr ein Licht vor die Tür gestellt.', lb_licht0: 'Jemand hat ihr ein Licht vor die Tür gestellt.',
    // Fragen
    q_heute: 'Heute hat sie genug geredet. Morgen wieder.', q_nurHuette: 'In der Stadt nickt sie nur. Fragen stellt man an ihrer Tür.',
    q1: 'Wer bist du?', q2: 'Was machst du hier?', q3: 'Warum die großen Stiefel?', q4: 'Kennst du Wilma?',
    q1_0: 'Jemand, der die Tür zugemacht hat.', q1_1: 'Hester. Die Kinder sagen Hexe. Ich habe schon Schlimmeres gehört. Lehrerin, zum Beispiel.', q1_2: 'Eine Magby. Wir machen Tee und halten Wort. Viel mehr können wir nicht, {name}.',
    q2_0: 'Wohnen. Leise.', q2_1: 'Ich war immer hier. Ihr habt nur nie hergeschaut. Das war mir recht.', q2_2: 'Ich bringe jemandem Tee. Die Tante hat es versprochen, und die Dame hat es nicht eilig.',
    q3_0: 'Sie passen dem Weg.', q3_1: 'Es sind die von der Tante. Die waren ihr auch schon zu groß.', q3_2: 'Wer in fremden Stiefeln geht, kommt dort an, wo die Stiefel hinwollen. Meine wollen jeden Abend zum Bahnsteig.',
    q4_a: 'Die Dame von Zimmer 13? Natürlich. Bei uns sieht man die. Familie.',
    herz: '+{n} Herzen',
    // Album
    alb_t: 'The Witch Hut', alb_ende: "An Hollow's Eve {j} schlichen vier Jugendliche in ein Haus im Wald. Im Kessel war Pflaumenmus. Die Hexe wohnt dort schon immer.",
    alb_leise: 'Im Wald wohnt jemand. Gezählt wird sie nicht.',
    // Nachts in der Stadt
    nacht: '…',
  },
  en: {
    f_zeile: 'And what do you think you are doing?', f_klein: 'She has always lived here', f_gross: "Hollow's Eve {j}", f_skip: 'Tap to skip',
    d1: 'All these years nobody knocks. Then four come at once – without knocking.',
    d2: 'That in the kettle is plum butter. No potion. It does help a cough, mind, so let us not argue.',
    d3: 'And you followed the boots, did you? Sharp eyes. A nuisance, but sharp.',
    d4: 'Hester Magby. To the children: the witch. Let them have it, {name}. They have so little to be scared of around here.',
    d5: 'I shall take the little one his torch back tomorrow. With a jar to go with it. Now get off my ferns.',
    wer0: '???', wer: 'Hester',
    k_name: 'The Witch Hut', k_text: 'Hester Magby lives here. She makes tea, says little and belongs to no statistic.',
    k_text4: 'The Magby house. Two cups stand at the window. One is always warm.',
    k_gebiet: 'Edge of the woods · no house number', k_zu: 'Close', k_akte: 'Hester', k_geruecht: 'What people say',
    spur: 'Boots, far too big. Short steps. They lead to the woods.',
    s_vor: 'Too dense. No axe gets through here.', s_nach: 'These trees belong to the hut. They stay.',
    s_bau: 'Only a lantern, a bench, flowers or a dirt path can go here.',
    g_hugo: "The hut? Been there as long as I can remember, {name}. I cut my wood around it. You don't ask why.",
    g_vesper: 'She is on the land register of 1911. In pencil. Somebody wrote “correct” beside it.',
    g_alma: 'Of course someone lives there. Did you never see the smoke? I thought everybody knew.',
    g_quill: "The Magby file was behind the cabinet. Opened by my predecessor's predecessor. Fees were always paid in tea.",
    h_spaeter: 'This year they knocked. I was almost disappointed. Take a jar, {name}, I made too much. As every year.',
    a_titel: 'Magby File', a_name: 'Name', a_namew: 'Magby, Hester', a_wohn: 'Residence', a_wohnw: 'the woods, no house number',
    a_alter: 'Age', a_alterw: 'declined (“old enough”)', a_beruf: 'Occupation', a_berufw: '“Tea”', a_seit: 'Moved in', a_seitw: '“always”',
    a_bem: 'Note', a_bemw: 'file found at the very back of the cabinet, dusty. Filed under “H”.',
    a_fam: 'Great-aunt', a_famw: 'Margaret “Old Mag” Magby',
    a_rand: 'On the edge of town', a_zaehlt: 'Not counted as a resident. No tax, no rent.',
    r_akte: 'File', r_buch: 'Life Book', r_fragen: 'Questions',
    st0: 'Stranger', st1: 'Tolerated', st2: 'Tea Guest', st_nx: 'next level at {n} hearts',
    lw0: 'closed', lw1: 'grumpy', lw2: 'almost friendly', laune: 'Mood',
    lb_besuch: "Hollow's Eve {j}: a visit from four young people. Brief.",
    lb_stiefel: '{name} followed the boots and did not run.', lb_stiefel0: 'Someone followed the boots and did not run.',
    lb_licht: '{name} put a light outside her door.', lb_licht0: 'Someone put a light outside her door.',
    q_heute: 'She has talked enough for today. Tomorrow again.', q_nurHuette: 'In town she only nods. Questions are asked at her door.',
    q1: 'Who are you?', q2: 'What brings you here?', q3: 'Why the big boots?', q4: 'Do you know Wilma?',
    q1_0: 'Someone who closed her door.', q1_1: "Hester. The children say witch. I've been called worse. Teacher, for one.", q1_2: 'A Magby. We make tea and we keep our word. That is about all we can do, {name}.',
    q2_0: 'Living. Quietly.', q2_1: 'I have always been here. You simply never looked. That suited me.', q2_2: 'I bring someone her tea. My aunt promised, and the lady is in no hurry.',
    q3_0: 'They fit the road.', q3_1: 'They were my aunt\u2019s. They were too big for her as well.', q3_2: 'Walk in someone else\u2019s boots and you arrive where the boots want to go. Mine want the platform, every evening.',
    q4_a: 'The lady from Room 13? Of course. In our family we see them.',
    herz: '+{n} hearts',
    alb_t: 'The Witch Hut', alb_ende: 'On Hollow\u2019s Eve {j} four teenagers crept into a house in the woods. The kettle held plum butter. The witch has always lived there.',
    alb_leise: 'Someone lives in the woods. She is not counted.',
    nacht: '…',
  },
};
})(window);
