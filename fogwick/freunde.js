// freunde.js – 40-FREUNDE: Freunde im Hauptmenü (hinzufügen, Liste, Schau-Stadt wählen, besuchen, blockieren, melden)
// Baut auf window.FWFR (spiel/js/freunde-spiel.js), window.FWO und MH.menue. Server: online/freunde.sql. Ohne Online-Schalter passiert hier nichts.
(function () {
'use strict';
const F = window.FWO, FR = window.FWFR, M = window.MH && MH.menue, $ = id => document.getElementById(id);
if (!F || !FR || !M || !$('pFr')) return;

// ---------- Texte ----------
const TX = {
  de: {
    such: 'Suchen', suchT: 'Freunde finden', suchP: 'Wie heißt dein Freund im Tal? Mindestens die ersten 3 Buchstaben.', suchN: 'Niemanden gefunden. Vielleicht heißt dein Freund hier anders oder möchte nicht gefunden werden. Mit seinem Code klappt es immer.', suchM: 'Es gibt noch mehr. Schreib mehr vom Namen oder das Zeichen dazu, zum Beispiel „{b}“.', suchI: 'Dich findet man als {n}.', suchA: 'Dich selbst findet man gerade nicht.', suchJ: 'Die Suche ist erst ab 14. Du kannst trotzdem Freunde haben: Tauscht einfach eure Codes aus.', schick: 'Anfrage schicken', angefr: 'Angefragt', schonF: 'Freund', antw: 'Antworten', mitC: 'Mit Code', f_kurz: 'Bitte mindestens 3 Buchstaben.', f_jung: 'Die Suche ist erst ab 14. Mit einem Code klappt es trotzdem.',
    fragT: 'Dürfen dich Freunde unter deinem Namen finden?', fragP: 'Andere sehen dann nur Name, Bild und ein kurzes Zeichen. Du kannst es jederzeit ändern.', fJa: 'Ja, gern', fNein: 'Nur mit Code', findL: 'Andere können mich finden', findS: 'Als {n}', findN: 'Nur mit deinem Code', findJ: 'Freunde fügst du mit einem Code hinzu.', hJa: 'Deine Hauptstadt', hBtn: 'Als Hauptstadt teilen',
    t: 'Freunde', s0: 'Lade jemanden in dein Tal ein', s1: 'Ein Freund im Tal', sn: '{n} Freunde im Tal', sa1: '{n} möchte mit dir befreundet sein', sa: '{n} neue Anfragen', knopf: 'Freunde ansehen', fc: '',
    ohne: 'Mit einem Online-Profil kannst du Freunde hinzufügen und ihre Städte besuchen. Kostenlos, ohne E-Mail.', ohneC: 'Leg zuerst ein Profil an. Der Code deines Freundes ist gemerkt.', ohneB: 'Zum Online-Profil', alt: 'Dieser Browser ist dafür leider zu alt.',
    laedt: 'Einen Moment …', leer: 'Hier wohnen bald deine Freunde. Gib ihren Code ein oder zeig ihnen deinen.', add: 'Freunde finden', zeig: 'Mein Code', rein: 'Möchten dich kennenlernen', raus: 'Warten auf Antwort', da: 'Deine Freunde', ge: 'Blockiert',
    ja: 'Annehmen', nein: 'Ablehnen', zurueckz: 'Zurückziehen', frei: 'Freigeben', besuch: 'Besuchen', mehr: 'Mehr zu {n}', z0: 'Heute da', z1: 'Diese Woche da', z2: 'Diesen Monat da', z3: 'Länger nicht da', tag: 'Tag {d}', leute: '{p} Leute', keine: 'teilt keine Stadt',
    addT: 'Mit Code hinzufügen', addP: 'Gib den Freundescode ein. Dein Freund findet ihn unter Profil → Freunde → „Mein Code“.', weiter: 'Weiter', zurueck: 'Zurück', abbr: 'Abbrechen', istT: 'Ist das dein Freund?', istP: 'Erst wenn {n} annimmt, seht ihr eure Städte.', schon: 'Ihr seid schon befreundet.', frag: 'Anfrage schicken', gefragt: 'Anfrage an {n} ist unterwegs!', freund: '{n} und du seid jetzt Freunde!',
    zeigT: 'Mein Freundescode', zeigP: 'Dein Freund scannt das Bild mit der Kamera oder tippt den Code ein.', zeigH: 'Du entscheidest bei jeder Anfrage selbst. Der Code öffnet keine deiner Städte.', kop: 'Link kopieren', kopOk: 'Kopiert', teil: 'Teilen', teilT: 'Komm mich in Fogwick besuchen! Mein Freundescode: {c}',
    schau: 'Deine Hauptstadt', schauA: 'Deine Hauptstadt: {n}', schauN: 'Du teilst gerade keine Stadt', schauF: 'Wähl deine Hauptstadt. Nur sie können Freunde besuchen.', wahl: 'Auswählen', aend: 'Ändern', schT: 'Deine Hauptstadt', schP: 'Eine Stadt teilst du mit deinen Freunden: deine Hauptstadt. Sie sehen Straßen, Häuser und Bewohner und können nichts verändern. Deine Post, deine Geschichte und selbst eingetippte Namen bleiben bei dir.', schK: 'Keine Stadt teilen', schW: 'Eine Stadt taucht hier auf, sobald sie online gesichert ist.', schOk: '„{n}“ ist jetzt deine Hauptstadt. Freunde können sie besuchen.', schAus: 'Du teilst jetzt keine Stadt mehr.', schSp: '„{n}“ ist deine Hauptstadt. Besuchen geht, sobald du dort weiterspielst.', schGr: '„{n}“ ist leider zu groß zum Teilen.',
    weg: 'Entfernen', wegJ: 'Wirklich? Nochmal tippen', wegOk: '{n} ist nicht mehr in deiner Liste.', sperr: 'Blockieren', sperrP: '{n} erfährt nichts davon.', sperrOk: '{n} ist blockiert.', freiOk: '{n} ist wieder freigegeben.', meld: 'Melden', meldT: '{n} melden', meldP: 'Was stimmt nicht? Wir sehen uns das an.', g_name: 'Der Name ist gemein', g_stadt: 'Die Stadt ist gemein', g_nervt: 'Schickt mir ständig Anfragen', auch: 'Gleich auch blockieren', meldOk: 'Danke! Wir sehen uns das an.',
    weg0: 'Auf dem Weg nach Fogwick von {n} …', umkehr: 'Umkehren', fahrt: 'Der Bus wartet …', netz: 'Gerade keine Verbindung. Versuch es bitte später noch einmal.', f_fcode: 'Diesen Freundescode gibt es nicht. Schau bitte nochmal genau.', f_selbst: 'Das ist dein eigener Code.', f_bald: 'Das ging etwas zu schnell. Warte bitte ein bisschen.', f_gesperrt: 'Du hast diese Person blockiert. Gib sie zuerst frei.', f_fvoll: 'Du hast schon 50 Freunde. Mehr passen nicht in die Liste.', f_fvoll2: 'Dort ist die Freundesliste schon voll.', f_anfragen: 'Es warten schon 20 Anfragen von dir. Zieh zuerst eine zurück.', f_anfragen2: 'Dort warten schon sehr viele Anfragen. Versuch es später noch einmal.', f_fehlt: 'Das hat sich gerade geändert.', f_keine: 'Diese Stadt wird gerade nicht geteilt.', f_neuer: 'Diese Stadt braucht eine neuere Fassung. Lade Fogwick bitte neu.', f_kaputt: 'Diese Stadt ließ sich nicht öffnen.', f_stadt: 'Diese Stadt ist noch nicht online gesichert.', f_wort: 'Dieser Name passt nicht ins Tal. Nimm bitte einen anderen.', f_geraet: 'Das ist der Code zum Verbinden von Geräten. Dein Freund findet seinen unter „Mein Code“.',
  },
  en: {
    such: 'Search', suchT: 'Find friends', suchP: 'What is your friend called in the valley? At least the first 3 letters.', suchN: 'Nobody found. Maybe your friend has another name here or prefers not to be found. Their code always works.', suchM: 'There are more. Type more of the name or add the sign, for example “{b}”.', suchI: 'You can be found as {n}.', suchA: 'You can\'t be found right now.', suchJ: 'The search is for players aged 14 and up. You can still have friends: just swap your codes.', schick: 'Send request', angefr: 'Requested', schonF: 'Friend', antw: 'Answer', mitC: 'With a code', f_kurz: 'At least 3 letters, please.', f_jung: 'The search is for players aged 14 and up. A code still works.',
    fragT: 'May friends find you by your name?', fragP: 'Others then see only your name, picture and a short sign. You can change it any time.', fJa: 'Yes, please', fNein: 'Only with a code', findL: 'Others can find me', findS: 'As {n}', findN: 'Only with your code', findJ: 'You add friends with a code.', hJa: 'Your home town', hBtn: 'Share as home town',
    t: 'Friends', s0: 'Invite someone to your valley', s1: 'One friend in the valley', sn: '{n} friends in the valley', sa1: '{n} would like to be friends', sa: '{n} new requests', knopf: 'See friends', fc: '',
    ohne: 'With an online profile you can add friends and visit their towns. Free, no email.', ohneC: 'Create a profile first. Your friend\'s code is remembered.', ohneB: 'To the online profile', alt: 'Sadly this browser is too old for this.',
    laedt: 'One moment …', leer: 'Your friends will live here soon. Enter their code or show them yours.', add: 'Find friends', zeig: 'My code', rein: 'Would like to meet you', raus: 'Waiting for an answer', da: 'Your friends', ge: 'Blocked',
    ja: 'Accept', nein: 'Decline', zurueckz: 'Withdraw', frei: 'Unblock', besuch: 'Visit', mehr: 'More about {n}', z0: 'Here today', z1: 'Here this week', z2: 'Here this month', z3: 'Not here for a while', tag: 'Day {d}', leute: '{p} residents', keine: 'shares no town',
    addT: 'Add with a code', addP: 'Enter the friend code. Your friend finds it under Profile → Friends → “My code”.', weiter: 'Next', zurueck: 'Back', abbr: 'Cancel', istT: 'Is this your friend?', istP: 'You see each other\'s towns once {n} accepts.', schon: 'You are already friends.', frag: 'Send request', gefragt: 'Your request to {n} is on its way!', freund: 'You and {n} are friends now!',
    zeigT: 'My friend code', zeigP: 'Your friend scans the picture with the camera or types the code.', zeigH: 'You decide about every request yourself. The code doesn\'t open any of your towns.', kop: 'Copy link', kopOk: 'Copied', teil: 'Share', teilT: 'Come and visit me in Fogwick! My friend code: {c}',
    schau: 'Your home town', schauA: 'Your home town: {n}', schauN: 'You are not sharing a town', schauF: 'Pick your home town. It\'s the only one friends can visit.', wahl: 'Choose', aend: 'Change', schT: 'Your home town', schP: 'You share one town with your friends: your home town. They see streets, houses and residents and can\'t change anything. Your mail, your story and names you typed yourself stay with you.', schK: 'Share no town', schW: 'A town appears here once it is saved online.', schOk: '“{n}” is your home town now. Friends can visit it.', schAus: 'You are no longer sharing a town.', schSp: '“{n}” is your home town. Friends can visit as soon as you play there again.', schGr: 'Sadly “{n}” is too big to share.',
    weg: 'Remove', wegJ: 'Really? Tap again', wegOk: '{n} is no longer in your list.', sperr: 'Block', sperrP: '{n} won\'t be told.', sperrOk: '{n} is blocked.', freiOk: '{n} is unblocked.', meld: 'Report', meldT: 'Report {n}', meldP: 'What is wrong? We will take a look.', g_name: 'The name is nasty', g_stadt: 'The town is nasty', g_nervt: 'Keeps sending me requests', auch: 'Block as well', meldOk: 'Thank you! We will take a look.',
    weg0: 'On the way to {n}\'s Fogwick …', umkehr: 'Turn back', fahrt: 'The bus is waiting …', netz: 'No connection right now. Please try again later.', f_fcode: 'This friend code doesn\'t exist. Please check it again.', f_selbst: 'That is your own code.', f_bald: 'That was a little too fast. Please wait a bit.', f_gesperrt: 'You have blocked this person. Unblock them first.', f_fvoll: 'You already have 50 friends. The list is full.', f_fvoll2: 'Their friend list is already full.', f_anfragen: '20 of your requests are still waiting. Withdraw one first.', f_anfragen2: 'They already have a lot of requests waiting. Please try later.', f_fehlt: 'This has just changed.', f_keine: 'This town isn\'t being shared right now.', f_neuer: 'This town needs a newer version. Please reload Fogwick.', f_kaputt: 'This town couldn\'t be opened.', f_stadt: 'This town isn\'t saved online yet.', f_wort: 'That name doesn\'t suit the valley. Please pick another.', f_geraet: 'That is the code for connecting devices. Your friend finds theirs under “My code”.',
  },
};
const esc = M.esc, T = (k, o) => { const s = (TX[M.lang()] || TX.en)[k]; return o ? M.fill(s == null ? k : s, o) : s == null ? k : s; }, fehler = r => T(TX.de['f_' + r.err] ? 'f_' + r.err : 'netz');

// ---------- Bilder ----------
Object.assign(M.ICO, {
  leute: ['.....bbbb..', '.rrr.bbbbb.', 'rrrrrbwwwb.', 'rwwwrbwwwb.', 'rwwwr.www..', '.www.pppppp', 'gggggpppppp', 'ggggggppppp', 'gggggg.pp.p', '.dd.d..dd.d', '...........'],
  bus: ['...........', '.rrrrrrrrr.', 'rrrrrrrrrrr', 'rbbrbbrbbrr', 'rbbrbbrbbrr', 'rrrrrrrrrrr', 'wwwwwwwwwww', 'rrrrrrrrrrr', 'rdddrrrdddr', '.ddd...ddd.', '...........'],
  fahne: ['.d.........', '.drrr......', '.drrrrrr...', '.drwwrrrrr.', '.drwwrrrrr.', '.drrrrrrrr.', '.d..rrrrrr.', '.d.....rrr.', '.d.........', '.d.........', 'ddd........'],
  lupe: ['..cccc.....', '.c....c....', 'c......c...', 'c......c...', 'c......c...', 'c......c...', '.c....c....', '..cccccc...', '......ccc..', '.......ccc.', '........cc.'],
  mehr: ['...........', '...........', '...........', '...........', '.cc.ccc.cc.', '.cc.ccc.cc.', '.cc.ccc.cc.', '...........', '...........', '...........', '...........'],
});
const css = document.createElement('style'); css.textContent = `
#pFr{width:min(94vw,560px)}#pFr:not([hidden]){display:flex;flex-direction:column;overflow:hidden}#pFr h2{flex:none;padding-right:4px;min-height:44px;overflow-wrap:anywhere}
#frInhalt{display:flex;flex-direction:column;gap:8px;min-height:0;flex:1 1 auto}#frInhalt>*{flex:none}#frInhalt p{margin:0}#frInhalt .note{font-size:.95em;line-height:1.15}#frInhalt>.frroll{flex:0 1 auto;min-height:76px;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:6px;padding:0 0 3px}.frroll>*{flex:none}
.frroll .onh{margin:6px 0 0;font-size:1.02em}.frroll .onh:first-child{margin-top:0}
.frp{width:48px;height:48px;flex:none;image-rendering:pixelated;background:radial-gradient(#fff6dc,#d8bd84);border:2px solid var(--brass)}.frp.gr{width:96px;height:96px}
.fr1{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;padding:6px 6px 7px 8px;background:#0003;border:1px solid var(--brass-dk);border-radius:3px}.fr1.neu{background:#4a3214aa;border-color:var(--brass)}
.fr1>span{flex:1 1 72px;display:flex;flex-direction:column;gap:1px}.fr1 b{font-weight:400;font-size:1.08em;line-height:1.02;overflow-wrap:anywhere}.fr1 small{font:calc(var(--fs)*.84)/1.08 Vt,ui-monospace,monospace;color:#d8c49a}
.fr1 .mbtn{flex:none;font-size:1em;min-height:44px;padding:4px 12px;gap:7px;line-height:1.05}.fr1 .chip{flex:none;min-width:44px;width:44px;min-height:44px;padding:0}.fr1 .frz{flex:1 1 100%;display:flex;gap:6px}.fr1 .frz .mbtn{flex:1}
.frbild{width:100%;height:auto;display:block;image-rendering:pixelated;border:2px solid var(--brass-dk);border-radius:3px}
.frfuss{display:flex;flex-direction:column;gap:8px}.frfuss .fr1>span{flex-basis:118px}
.frzwei{display:flex;gap:9px}.frzwei .mbtn{flex:1 1 auto;font-size:1.05em;padding:4px 7px;white-space:normal;line-height:1.05;gap:8px}
.frkopf{display:flex;align-items:center;gap:14px}.frkopf>div{flex:1;display:flex;flex-direction:column;gap:4px}.frkopf b{font-weight:400;font-size:1.4em;line-height:1.05;color:var(--gold);overflow-wrap:anywhere}
#frCode{font:inherit;font-size:1.25em;width:100%;padding:8px 12px;border:3px solid #8a6a3a;border-radius:6px;background:#fff8e2;color:#3a2410;text-align:center;letter-spacing:.1em;text-transform:uppercase;user-select:text;-webkit-user-select:text}#frCode::placeholder{color:#b9a57c}
.frstadt{display:flex;align-items:center;gap:10px;width:100%;min-height:54px;padding:5px 10px;text-align:left;color:var(--paper-ink);background:linear-gradient(var(--paper),var(--paper2));border:2px solid #b89a62;border-left:6px solid var(--tc,#8a7a5a);border-radius:3px}.frstadt.on{border-color:#f8e09a;border-left-color:var(--tc,#8a7a5a);box-shadow:0 0 0 2px var(--amber)}.frstadt img,.frstadt i{width:36px;height:36px;flex:none;image-rendering:pixelated}.frstadt i{filter:brightness(.45)}.frstadt span{flex:1;display:flex;flex-direction:column}.frstadt b{font-weight:400;font-size:1.1em;color:#7a2e1c;line-height:1.05}.frstadt small{font:calc(var(--fs)*.84)/1.1 Vt,ui-monospace,monospace;color:#5a3a1c}
.fr1 b i{font-style:normal;font:calc(var(--fs)*.84)/1 Vt,ui-monospace,monospace;color:#f1cf7a;margin-left:6px;white-space:nowrap}.fr1 .wch{color:#d8c49a;padding:0 8px;display:flex;align-items:center;min-height:44px}
.frzahl{font-style:normal;min-width:26px;padding:2px 5px;text-align:center;background:#c23a26;border:2px solid #ffd9c8;color:#fff;border-radius:3px;line-height:1;text-shadow:none}
.frzeile{display:flex;gap:8px}.frzeile input{flex:1}.frzeile .mbtn{font-size:1em;padding:4px 12px;min-height:48px}
#frName{font:inherit;font-size:1.2em;width:100%;padding:8px 12px;border:3px solid #8a6a3a;border-radius:6px;background:#fff8e2;color:#3a2410;user-select:text;-webkit-user-select:text}
.fr1 .seg{display:flex;gap:6px;flex:1 1 100%}.fr1 .seg button{flex:1;min-height:44px}
.tcard .frh{grid-column:1/-1;display:flex;align-items:center;justify-content:center;gap:8px;min-height:32px;font-size:.95em;line-height:1.05}.tcard .frh i{width:22px;height:22px}.tcard span.frh{justify-content:flex-start;color:#7a2e1c}.tcard button.frh{min-height:44px;background:#fff6dc;border:1px dashed #a8824a;color:#5a3a1c;cursor:pointer}
body.kbd #pFr{top:max(10px,env(safe-area-inset-top));transform:translate(-50%,0)}
.frqr{display:flex;align-items:center;gap:14px}.frqr canvas{flex:none;width:min(190px,42vw);image-rendering:pixelated;border:3px solid #8a6a3a}.frqr>div{flex:1;display:flex;flex-direction:column;gap:6px}.frqr .ongross{font-size:1.7em;letter-spacing:.03em;white-space:nowrap}
@media (max-width:400px){.fr1>.mbtn{padding:4px 7px}.fr1{gap:6px}.fr1.frb>span{flex-basis:calc(100% - 62px)}.fr1.frb>.mbtn{flex:1}}
@media (max-width:430px){.frqr{flex-direction:column;text-align:center}.frqr canvas{width:min(200px,52vw)}}
@media (max-height:480px) and (min-width:600px){#pFr{width:min(96vw,720px)}#frInhalt{gap:6px}.frfuss{flex-direction:row}.frfuss>*{flex:1 1 0}.frfuss .fr1{padding:3px 4px 3px 8px}.frfuss .frzwei{gap:6px}.frfuss .frzwei .mbtn{font-size:1em;padding:4px 5px;gap:6px}.frbild{width:auto;height:88px;align-self:center}.fr1 .frz{flex:none}.fr1 .frz .mbtn{flex:none}.frzwei .mbtn,#frInhalt .onk .mbtn{min-height:44px}.frp.gr{width:64px;height:64px}.frqr canvas{width:140px}#frInhalt h3{margin-top:2px}.frwahl{display:grid;grid-template-columns:1fr 1fr;gap:6px}}`;
document.head.appendChild(css);

// Kleines Bild: zwei Häuser im Nebeltal, dazwischen Laterne, Bus und Wimpelkette
let gemalt = '';
function talbild() {
  if (gemalt) return gemalt; const W = 176, H = 56, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x | 0, y | 0, w, h); };
  ['#2a2350', '#3a2c62', '#573a72', '#84507c', '#b86c78', '#e0946e'].forEach((f, i) => R(0, i * 6, W, 6, f)); for (let i = 0; i < 26; i++) R((i * 53 + 11) % W, (i * 17) % 17, 1, 1, i % 4 ? '#cdbfe6' : '#fff6d8');
  R(140, 5, 7, 7, '#fff0c0'); R(139, 7, 9, 3, '#fff0c0'); R(144, 5, 3, 3, '#e8d49c');   // Mond
  const berg = (b, a, l, f, z) => { for (let x = 0; x < W; x++) { const y = b - Math.round(a * Math.sin(x / l + z) + a * 0.5 * Math.sin(x / (l * 0.43) + z * 2)); R(x, y, 1, H - y, f); } }; berg(29, 5, 24, '#4c3a68', 0.6); berg(34, 3, 17, '#3a3a5c', 2.2);
  for (let i = 0; i < 24; i++) { const x = i * 7.6 + (i % 3), h = 6 + (i * 7) % 5; for (let k = 0; k < h; k++) R(x - (k >> 1), 38 - h + k, 1 + (k >> 1) * 2, 1, i % 2 ? '#22403e' : '#2b4c46'); }
  for (let x = 0; x < W; x++) { const y = 38 + Math.round(1.4 * Math.sin(x / 15)); R(x, y, 1, H - y, '#4f7d3c'); R(x, y, 1, 1, '#7fae54'); if (x % 5 === 0) R(x, y + 4 + x % 7, 2, 1, '#649648'); }
  R(0, 47, W, 6, '#5d5262'); R(0, 47, W, 1, '#8a7c86'); R(0, 52, W, 1, '#40384a'); for (let x = 4; x < W; x += 12) R(x, 49, 6, 1, '#d8c890');   // Straße
  const haus = (x, y, w, h, wand, dach, tuer) => { R(x, y, w, h, wand); R(x + w - 3, y, 3, h, '#00000026'); R(x, y + h - 2, w, 2, '#6a5248'); for (let k = 0; k < 9; k++) { R(x - 3 + k, y - 1 - k, w + 6 - 2 * k, 1, k % 3 === 2 ? '#00000040' : dach); if (k % 3 === 2) { g.globalCompositeOperation = 'destination-over'; R(x - 3 + k, y - 1 - k, w + 6 - 2 * k, 1, dach); g.globalCompositeOperation = 'source-over'; } R(x - 3 + k, y - 1 - k, 1, 1, '#ffffff40'); }
    R(x + w - 9, y - 13, 4, 8, '#8a4a3c'); R(x + w - 10, y - 14, 6, 2, '#a8604c'); R(x + 3, y + 4, 7, 7, '#5a3420'); R(x + 4, y + 5, 5, 5, '#ffdf82'); R(x + 6, y + 5, 1, 5, '#a87028'); R(x + w - 11, y + 4, 7, 7, '#5a3420'); R(x + w - 10, y + 5, 5, 5, '#ffcf66'); R(x + w - 8, y + 5, 1, 5, '#a87028'); R(x + (w >> 1) - 3, y + 5, 6, h - 5, '#4a2a1a'); R(x + (w >> 1) - 2, y + 6, 4, h - 6, tuer); R(x + (w >> 1) + 1, y + 9, 1, 1, '#ffe9a0');
    R(x + 3, y + 11, 7, 2, '#7a4a2a'); [3, 5, 7, 9].forEach((d, i) => R(x + d, y + 10, 1, 1, i % 2 ? '#ff7aa8' : '#ffd05a')); for (let k = 0; k < 4; k++) R(x + w - 8 + k * 1.6, y - 17 - k * 3, 3 + k, 2, '#e8dcec' + ['aa', '88', '66', '44'][k]); };
  haus(16, 28, 33, 18, '#efd9b0', '#c04f38', '#2f7a72'); haus(126, 27, 34, 19, '#c8dce0', '#4a6a9e', '#b04a3a');
  for (const [a, b] of [[4, 13], [52, 60], [112, 122], [165, 174]]) { for (let x = a; x < b; x += 3) R(x, 41, 2, 5, '#f4ead0'); R(a, 43, b - a, 1, '#d6c8a4'); }   // Zäune
  let px = 52, py = 20; for (let i = 1; i <= 24; i++) { const t = i / 24, x = 52 + 72 * t, y = 20 + 26 * t * (1 - t) - 1 * t; for (let k = 0; k <= 3; k++) R(px + (x - px) * k / 3, py + (y - py) * k / 3, 1, 1, '#f0e4c8'); if (i % 3 === 0 && i < 24) { const f = ['#ff6f91', '#ffd05a', '#6fc3b0', '#f6ecd2'][i / 3 & 3]; R(x - 2, y + 1, 4, 1, f); R(x - 1, y + 2, 3, 1, f); R(x, y + 3, 1, 1, f); } px = x; py = y; }   // Wimpel
  R(69, 28, 1, 19, '#2c2430'); R(67, 46, 5, 1, '#2c2430'); for (const [r, a] of [[7, '14'], [5, '22'], [3, '38']]) R(69 - r, 27 - r, 2 * r + 1, 2 * r, '#ffd880' + a); R(67, 24, 5, 5, '#3a2c34'); R(68, 25, 3, 3, '#fff0b0');   // Laterne
  R(78, 37, 29, 12, '#d8573f'); R(79, 36, 27, 1, '#f08a66'); R(78, 44, 29, 2, '#f6ecd2'); for (let k = 0; k < 4; k++) { R(80 + k * 6, 38, 5, 5, '#3a4a6e'); R(80 + k * 6, 38, 5, 2, '#9ec4e0'); } R(81, 40, 3, 3, '#e8b48a'); R(81, 39, 3, 1, '#6a3a22'); R(93, 40, 3, 3, '#f0c49c'); R(93, 39, 3, 1, '#e8c45a'); R(105, 45, 2, 2, '#fff0a0'); for (const x of [82, 98]) { R(x, 47, 5, 4, '#241c26'); R(x + 2, 48, 1, 2, '#b8b0ba'); }   // Bus mit zwei Gästen
  for (const [x, y, w, a] of [[0, 35, 30, '30'], [38, 33, 34, '28'], [96, 34, 40, '2c'], [150, 36, 26, '34'], [10, 37, 60, '20'], [84, 38, 70, '1c']]) { R(x + 2, y, w - 4, 1, '#efe6fa' + a); R(x, y + 1, w, 2, '#efe6fa' + a); R(x + 3, y + 3, w - 7, 1, '#efe6fa' + a); }
  return gemalt = c.toDataURL();
}

// ---------- Ladeseite: der Bus fährt durchs Nebeltal. Nur verschobene Ebenen (CSS), damit es weiterläuft, während das Spiel im selben Fenster lädt ----------
const reise = (() => {
  let el = null, t1 = 0, t2 = 0; const bild = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), R = (x, y, W, H, c2) => { g.fillStyle = c2; for (const d of [-w, 0, w]) if (x + d < w && x + W + d > 0) g.fillRect((x + d) | 0, y | 0, W, H); }; f(R, g); return 'url(' + c.toDataURL() + ')'; };
  const TAU = Math.PI * 2, wel = (x, w, a) => a.reduce((s, [n, h, p]) => s + h * Math.sin(TAU * n * x / w + p), 0);
  function ebenen() {   // [Klasse, Breite, Höhe, Sekunden je Kachel, Bild]
    const berg = (w, h, a, f, li) => bild(w, h, R => { for (let x = 0; x < w; x++) { const y = Math.round(h * 0.45 + wel(x, w, a)); R(x, y, 1, h - y, f); R(x, y, 1, 1, li); } });
    const wald = bild(192, 34, R => { for (let i = 0; i < 38; i++) { const x = i * 5 + (i * 7) % 4, h = 15 + (i * 11) % 13; for (let k = 0; k < h; k++) { const b = 1 + (k >> 1) - (k % 6 > 3 ? 1 : 0); R(x - b, 30 - h + k, b * 2 + 1, 1, i % 3 ? '#1f3b40' : '#274a47'); if (k % 6 === 3) R(x - b, 30 - h + k, 2, 1, '#3a6158'); } } R(0, 29, 192, 5, '#1f3b40'); });
    const dorf = bild(320, 58, R => {
      for (let x = 0; x < 320; x++) { const y = 40 + Math.round(wel(x, 320, [[3, 1.6, 0], [7, 0.8, 1]])); R(x, y, 1, 58 - y, '#48733a'); R(x, y, 1, 1, '#79a750'); if (x % 6 === 0) R(x, y + 5 + x % 9, 2, 1, '#5b8a44'); if (x % 23 === 0) { R(x, y + 4, 1, 1, '#ffd05a'); R(x + 3, y + 6, 1, 1, '#ff8fb0'); } }
      const haus = (x, w, h, wand, dach) => { const y = 44 - h; R(x, y, w, h, wand); R(x + w - 4, y, 4, h, '#00000024'); R(x, 42, w, 2, '#65504a'); for (let k = 0; k < 9; k++) { R(x - 3 + k, y - 1 - k, w + 6 - 2 * k, 1, k % 3 === 2 ? '#7a3a30' : dach); } R(x + w - 9, y - 12, 4, 7, '#8a4a3c'); for (let k = 0; k < 4; k++) R(x + w - 7 + k * 2, y - 15 - k * 3, 3 + k, 2, '#e8dcec' + ['99', '77', '55', '33'][k]); for (const a of [3, w - 10]) { R(x + a, y + 4, 7, 8, '#5a3420'); R(x + a + 1, y + 5, 5, 6, '#ffd976'); R(x + a + 3, y + 5, 1, 6, '#b87a30'); R(x + a, y + 12, 7, 2, '#8a5a34'); } R(x + (w >> 1) - 3, 44 - 11, 6, 11, '#4a2a1a'); R(x + (w >> 1) - 2, 44 - 10, 4, 10, '#2f7a72'); };
      haus(22, 30, 17, '#efd9b0', '#c04f38'); haus(118, 34, 19, '#c9dde0', '#4a6a9e'); haus(214, 28, 16, '#f0c8bc', '#7a5a3a'); haus(256, 32, 20, '#e6e0c0', '#4f7d52');
      const baum = (x, r) => { R(x - 1, 34, 3, 11, '#5a3a24'); for (let y = -r; y <= r; y++) { const b = Math.round(Math.sqrt(r * r - y * y)); R(x - b, 27 + y, 2 * b + 1, 1, y < -r / 3 ? '#e09a48' : y < r / 3 ? '#c8763a' : '#9a5230'); } R(x - 3, 24, 2, 2, '#f6c070'); R(x + 2, 28, 2, 2, '#f6c070'); }; baum(78, 9); baum(96, 7); baum(178, 10); baum(304, 8);
      for (const [a, b] of [[4, 20], [56, 68], [156, 168], [190, 210]]) { for (let x = a; x < b; x += 3) R(x, 41, 2, 6, '#f4ead0'); R(a, 43, b - a, 1, '#d6c8a4'); }
      for (const x of [108, 246]) { R(x, 22, 1, 25, '#2c2430'); for (const [r, c] of [[8, '14'], [5, '26'], [3, '40']]) R(x - r, 21 - r, 2 * r + 1, 2 * r, '#ffd880' + c); R(x - 2, 18, 5, 5, '#3a2c34'); R(x - 1, 19, 3, 3, '#fff0b0'); } });
    const str = bild(48, 30, R => { R(0, 0, 48, 30, '#564b5c'); R(0, 0, 48, 2, '#8a7c86'); R(0, 2, 48, 1, '#40384a'); R(4, 12, 20, 2, '#e0cf90'); for (let i = 0; i < 14; i++) R((i * 17) % 48, 4 + (i * 11) % 22, 2, 1, i % 2 ? '#625668' : '#4b4152'); R(0, 24, 48, 1, '#40384a'); R(0, 25, 48, 5, '#3f6634'); for (let x = 0; x < 48; x += 4) R(x, 24 - x % 3, 1, 3, '#6d9a4a'); });
    const neb = (w, h, n, a) => bild(w, h, R => { for (let i = 0; i < n; i++) { const x = (i * 61) % w, y = 3 + (i * 7) % (h - 9), b = 34 + (i * 13) % 40; R(x + 4, y, b - 8, 1, '#efe6fa' + a); R(x, y + 1, b, 3, '#efe6fa' + a); R(x + 6, y + 4, b - 14, 1, '#efe6fa' + a); } });
    return [['b1', 256, 46, 90, berg(256, 46, [[1, 9, 0], [3, 5, 1], [7, 2, 2]], '#5a4478', '#7a5c92')], ['b2', 224, 36, 48, berg(224, 36, [[2, 6, 1], [5, 3, 0]], '#3f3a62', '#584e7c')], ['wa', 192, 34, 26, wald], ['n1', 240, 20, 34, neb(240, 20, 9, '26')], ['do', 320, 58, 15, dorf], ['st', 48, 30, 1.1, str], ['n2', 260, 26, 11, neb(260, 26, 10, '2e')]];
  }
  const bus = r => bild(62, 34, (R, g) => {
    R(3, 5, 55, 23, '#c94a34'); R(4, 3, 53, 2, '#e8785a'); R(7, 2, 46, 1, '#f3a07c'); R(3, 17, 57, 4, '#f6ecd2'); R(3, 21, 57, 1, '#c9b48a'); R(3, 26, 57, 2, '#8a2f24'); R(58, 13, 2, 14, '#c94a34');
    R(12, 0, 14, 3, '#8a5a34'); R(14, 0, 1, 3, '#f1cf7a'); R(23, 0, 1, 3, '#f1cf7a'); R(29, 1, 10, 2, '#3a7a8a');   // Koffer auf dem Dach
    for (let k = 0; k < 4; k++) { R(6 + k * 10, 6, 9, 10, '#3a2430'); R(7 + k * 10, 7, 7, 8, '#ffdf94'); R(7 + k * 10, 7, 7, 2, '#fff2c8'); } R(47, 6, 11, 11, '#3a2430'); R(48, 7, 9, 9, '#9ec8e0'); R(49, 8, 2, 6, '#d8eef8');
    const kopf = (x, h, f) => { R(x, 10, 4, 5, f); R(x - 1, 9, 6, 2, h); R(x - 1, 10, 1, 3, h); R(x + 1, 12, 1, 1, '#3a2010'); R(x + 3, 12, 1, 1, '#3a2010'); }; kopf(9, '#6a3a22', '#f0c49c'); kopf(29, '#e8c45a', '#e8b48a'); kopf(51, '#3a4a6e', '#f0c49c'); R(50, 8, 6, 1, '#c9973f');
    R(8, 18, 20, 2, '#7a2e1c'); R(57, 22, 3, 3, '#fff6c0'); R(2, 22, 2, 3, '#ff8a70');
    for (const x of [15, 47]) { for (let y = -5; y <= 5; y++) { const b = Math.round(Math.sqrt(27 - y * y)); R(x - b, 28 + y, 2 * b + 1, 1, '#1e1822'); } R(x - 2, 26, 5, 5, '#b8b0ba'); R(x - 1, 25, 3, 7, '#b8b0ba'); if (r) { R(x - 2, 28, 5, 1, '#5a525e'); } else R(x, 26, 1, 5, '#5a525e'); } });
  function bau() {
    const s = document.createElement('style'), E = ebenen(); let c = '#frReise{--p:3px;position:fixed;inset:0;z-index:60;overflow:hidden;background:linear-gradient(#2a2350,#4a2f68 32%,#8c527c 56%,#d98a72 74%,#e8a878);transition:opacity .45s}#frReise.zu{opacity:0;pointer-events:none}#frReise .eb{position:absolute;left:0;image-rendering:pixelated;background-repeat:repeat-x;animation:linear infinite;will-change:transform}#frReise .st0{position:absolute;inset:0 0 45% 0;background-image:radial-gradient(#fff6d8 1px,#0000 1.6px),radial-gradient(#cdbfe6 1px,#0000 1.4px);background-size:97px 83px,61px 71px;background-position:13px 20px,40px 5px;opacity:.75;-webkit-mask-image:linear-gradient(#000,#0000);mask-image:linear-gradient(#000,#0000)}#frReise .mo{position:absolute;right:14%;top:8%;width:calc(var(--p)*13);height:calc(var(--p)*13);border-radius:50%;background:#fff0c8;box-shadow:inset calc(var(--p)*-3) calc(var(--p)*-1) 0 #e6d2a0,0 0 40px #ffe9b066}'
      + '#frReise .bus{position:absolute;left:50%;margin-left:calc(var(--p)*-31);bottom:calc(var(--p)*13);width:calc(var(--p)*62);height:calc(var(--p)*34);image-rendering:pixelated;animation:frhop .5s steps(2) infinite}#frReise .bus i{position:absolute;inset:0;background-size:100% 100%}#frReise .bus .r2{animation:frrad .22s steps(1) infinite}@keyframes frhop{50%{transform:translate3d(0,calc(var(--p)*-1),0)}}@keyframes frrad{50%{opacity:0}}'
      + '#frReise .ta{position:absolute;left:50%;top:calc(env(safe-area-inset-top) + 12vh);transform:translateX(-50%);width:min(88vw,440px);display:flex;align-items:center;gap:14px;font-size:1.25em;line-height:1.1}#frReise .ta p{margin:0;flex:1;overflow-wrap:anywhere}#frReise .mbtn{position:absolute;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 12vh + 106px);transition:opacity .4s}#frReise .mbtn.weg{opacity:0;pointer-events:none}'
      + '@media (min-width:1000px){#frReise{--p:4px}}@media (max-height:480px){#frReise{--p:2px}#frReise .ta{top:8vh}#frReise .mbtn{top:auto;bottom:8px;left:auto;right:14px;transform:none}}@media (prefers-reduced-motion:reduce){#frReise *{animation:none!important}}';
    const U = { b1: 70, b2: 58, wa: 40, n1: 62, do: 25, st: 0, n2: 20 }; for (const [k, w, h, t, b] of E) c += '#frReise .' + k + '{bottom:calc(var(--p)*' + U[k] + ');width:calc(100% + var(--p)*' + w + ');height:calc(var(--p)*' + h + ');background-image:' + b + ';background-size:calc(var(--p)*' + w + ') calc(var(--p)*' + h + ');animation-name:fr' + k + ';animation-duration:' + t + 's}@keyframes fr' + k + '{to{transform:translate3d(calc(var(--p)*-' + w + '),0,0)}}';
    s.textContent = c + '#frReise .r1{background-image:' + bus(0) + '}#frReise .r2{background-image:' + bus(1) + '}'; document.head.appendChild(s);
  }
  return { an(n, b) { if (!bau.da) { bau.da = 1; bau(); } this.aus(true); el = document.createElement('div'); el.id = 'frReise'; el.setAttribute('role', 'status');
      el.innerHTML = '<div class="st0"></div><div class="mo"></div>' + ['b1', 'b2', 'n1', 'wa', 'do', 'st'].map(k => '<div class="eb ' + k + '"></div>').join('') + '<div class="bus"><i class="r1"></i><i class="r2"></i></div><div class="eb n2"></div><div class="paper ta">' + por(b) + '<p>' + esc(T('weg0', { n })) + '</p></div><button class="mbtn weg" type="button"><span>' + esc(T('umkehr')) + '</span></button>';
      const k = el.querySelector('.mbtn'); k.onclick = () => { if (k.classList.contains('weg')) return; M.blip('back'); FR.paket = null; heim(); window.postMessage({ fogwick: 'mainmenu' }, '*'); }; document.body.appendChild(el); t1 = setTimeout(() => k.classList.remove('weg'), 7000); },
    da() { if (!el) return; clearTimeout(t1); t2 = setTimeout(() => this.aus(true), 500); el.classList.add('zu'); },
    aus(gleich) { clearTimeout(t1); clearTimeout(t2); if (!el) return; const e = el; el = null; if (gleich) return e.remove(); e.classList.add('zu'); setTimeout(() => e.remove(), 500); }, get offen() { return !!el; } };
})();
const heim = () => { let n = 0; const t = setInterval(() => { if ($('game').hidden) { clearInterval(t); reise.aus(); setTimeout(auf, 250); } else if (++n > 200) { clearInterval(t); reise.aus(); } }, 60); };

// ---------- Zustand ----------
let ICH = null, NAME = '', TREFFER = null, L = null, zeit = 0, sicht = 'liste', ARG = null, uhr = 0, taetig = false, fokusT = 0; const inh = $('frInhalt');
const ico = n => '<i data-ico="' + n + '"></i>', knopf = (a, t, i, k, x) => '<button class="mbtn' + (k ? ' ' + k : '') + '" type="button" data-f="' + a + '"' + (x || '') + '>' + (i ? ico(i) : '') + '<span>' + esc(t) + '</span></button>';
const chip = (a, t, i, x) => '<button class="chip" type="button" data-f="' + a + '" title="' + esc(t) + '" aria-label="' + esc(t) + '"' + (x || '') + '>' + ico(i) + '</button>';
const por = (n, gr) => '<img class="frp' + (gr ? ' gr' : '') + '" alt="" src="' + FR.portrait(n) + '">', hinw = t => '<p class="note">' + esc(t) + '</p>', MELD = '<p class="onmeld" role="status" hidden></p>', titel = t => { $('hFr').textContent = t; };
const setze = (h, leise) => { if (leise) { const m = inh.querySelector('.onmeld'), t = m && !m.hidden && [m.textContent, m.classList.contains('gut')]; M.flick(inh, h); if (t) sag(t[0], t[1]); return; } inh.innerHTML = h; M.paintIcons(inh); }, sag = (t, gut) => { const e = inh.querySelector('.onmeld'); if (e) { e.textContent = t; e.hidden = !t; e.classList.toggle('gut', !!gut); } };
const zu = (s, a) => { sicht = s; if (a !== undefined) ARG = a; if (!M.ist('pFr')) M.open('pFr'); $('pFr').dataset.back = 'pOn'; sichten[s](); };
const fcSchoen = c => 'FOG-' + c.slice(0, 4) + '-' + c.slice(4), meinCode = () => (F.P() || {}).fc || '', linkVon = c => location.origin + location.pathname.replace(/index\.html$/, '') + '#f=' + c;
const merkCode = v => { try { if (v === undefined) return sessionStorage.getItem(FR.K_CODE) || ''; if (v) sessionStorage.setItem(FR.K_CODE, v); else sessionStorage.removeItem(FR.K_CODE); } catch (e) { /* egal */ } return ''; };
const nam = x => '<b>' + esc(x.name) + (x.zeichen ? '<i>#' + esc(x.zeichen) + '</i>' : '') + '</b>';
const info = f => T('z' + (f.zuletzt & 3)) + ' · ' + (f.stadt ? T('tag', { d: (f.stadt.day | 0) + 1 }) + ' · ' + T('leute', { p: f.stadt.pop | 0 }) : T('keine'));
const finde = id => { for (const k of ['freunde', 'rein', 'raus', 'sperren']) { const x = L && L[k].find(y => y.id === id); if (x) return x; } return null; };

// Meine Städte, die online gesichert sind (hier oder auf einem anderen Gerät)
function staedte() {
  const A = [], S = window.ONLINE && ONLINE.stand, a = F.stAlle(); if (S) for (const s of S.staedte) if (s.sorte === 'stadt' && !s.archiv) A.push({ id: s.id, name: s.name, farbe: s.farbe, day: s.kopf.day, pop: s.kopf.pop });
  for (const k in a) if (k !== F.KREA && a[k].id && a[k].v && F.lies(k) && !A.some(x => x.id === a[k].id)) { const m = F.meta(k); A.push({ id: a[k].id, name: m.name, farbe: m.c, day: a[k].tag | 0, pop: null }); } return A;
}
const schauName = () => { const s = L && L.schau && staedte().find(x => x.id === L.schau.stadt); return s ? s.name : 'Fogwick'; };

async function laden() {
  if (!F.P()) { L = ICH = null; punkt(); return null; } const alt = JSON.stringify([L && L.rein.length, L && L.schau && L.schau.stadt, ICH]), r = await FR.liste(); if (r.ok) { L = r; zeit = Date.now(); } else if (r.err === 'schluessel') { L = ICH = null; F.abgemeldet(); M.refreshSave(); }
  if (r.ok && !ICH) { const i = await FR.rpc('fw_ich', {}); if (i.ok) ICH = i; }
  punkt(); if (JSON.stringify([L && L.rein.length, L && L.schau && L.schau.stadt, ICH]) !== alt) nach(); return r;
}
const nach = () => { window.ONLINE && ONLINE.frisch(); };   // Städte-Liste (Hauptstadt) und Profil nachziehen
function punkt() { const n = L ? L.rein.length : 0, b = $('bProf'); if (b) { b.classList.toggle('mitzahl', n > 0); b.dataset.fr = n; } }   // Zahl der Anfragen am Knopf „Profil“

// ---------- Ansichten ----------
const sichten = {
  ohne() { titel(T('t')); setze('<img class="frbild" alt="" src="' + talbild() + '">' + hinw(T(F.kann ? merkCode() ? 'ohneC' : 'ohne' : 'alt')) + '<div class="onk">' + (F.kann ? knopf('zprofil', T('ohneB'), 'house', 'pri') : '') + '</div>'); },
  liste(leise) {
    titel(T('t')); if (!F.P()) return zu('ohne'); if (!L) { setze('<img class="frbild" alt="" src="' + talbild() + '">' + MELD + hinw(T('laedt'))); return; }
    const id = x => ' data-id="' + esc(x.id) + '"', roll = inh.querySelector('.frroll'), sc = roll ? roll.scrollTop : 0; let h = '';
    if (L.rein.length) h += '<h3 class="onh">' + esc(T('rein')) + '</h3>' + L.rein.map(x => '<div class="fr1 neu"' + id(x) + '>' + por(x.bild) + '<span>' + nam(x) + '</span>' + chip('person', T('mehr', { n: x.name }), 'mehr') + '<div class="frz">' + knopf('ja', T('ja'), 'heart', 'pri') + knopf('nein', T('nein')) + '</div></div>').join('');
    if (L.freunde.length) h += (L.rein.length ? '<h3 class="onh">' + esc(T('da')) + '</h3>' : '') + L.freunde.map(x => '<div class="fr1' + (x.stadt ? ' frb' : '') + '"' + id(x) + '>' + por(x.bild) + '<span>' + nam(x) + '<small>' + esc(info(x)) + '</small></span>' + (x.stadt ? knopf('besuch', T('besuch'), '', 'pri') : '') + chip('person', T('mehr', { n: x.name }), 'mehr') + '</div>').join('');
    if (L.raus.length) h += '<h3 class="onh">' + esc(T('raus')) + '</h3>' + L.raus.map(x => '<div class="fr1"' + id(x) + '>' + por(x.bild) + '<span>' + nam(x) + '</span>' + knopf('raus', T('zurueckz')) + '</div>').join('');
    if (L.sperren.length) h += '<h3 class="onh">' + esc(T('ge')) + '</h3>' + L.sperren.map(x => '<div class="fr1"' + id(x) + '>' + por(x.bild) + '<span>' + nam(x) + '</span>' + knopf('frei', T('frei')) + '</div>').join('');
    const S = L.schau, unklar = !S && !FR.zettel().aus, leer = !h;
    setze(MELD + (leer ? '<img class="frbild" alt="" src="' + talbild() + '">' + hinw(T('leer')) : '<div class="frroll">' + h + '</div>')
      + '<div class="frfuss"><div class="fr1' + (unklar ? ' neu' : '') + '"><span><b>' + esc(unklar ? T('schauF') : S ? T('schauA', { n: schauName() }) : T('schauN')) + '</b></span>' + knopf('schau', T(unklar ? 'wahl' : 'aend'), '', unklar && !leer ? 'pri' : '') + '</div>'
      + '<div class="frzwei">' + knopf('such', T('add'), 'lupe', 'pri') + knopf('zeig', T('zeig'), 'heart') + '</div></div>', leise);
    const r = inh.querySelector('.frroll'); if (r) r.scrollTop = sc;
  },
  such() {
    titel(T('suchT')); if (!F.P()) return zu('ohne'); const wege = '<div class="frzwei">' + knopf('add', T('mitC'), 'plus', ICH && ICH.jung ? 'pri' : '') + knopf('zeig', T('zeig'), 'heart') + '</div><div class="onk">' + knopf('liste', T('zurueck')) + '</div>';
    if (ICH && ICH.jung) return setze('<img class="frbild" alt="" src="' + talbild() + '">' + hinw(T('suchJ')) + MELD + wege);
    let h = ''; if (TREFFER) h = TREFFER.treffer.length ? '<div class="frroll">' + TREFFER.treffer.map(x => '<div class="fr1" data-id="' + esc(x.id) + '">' + por(x.bild) + '<span>' + nam(x) + '</span>' + (x.stand === 'gefragt' || x.stand === 'freund' ? '<span class="wch" style="flex:none">' + esc(T(x.stand === 'freund' ? 'schonF' : 'angefr')) + '</span>' : knopf(x.stand === 'rein' ? 'liste' : 'schick', T(x.stand === 'rein' ? 'antw' : 'schick'), '', 'pri')) + '</div>').join('') + (TREFFER.mehr ? hinw(T('suchM', { b: TREFFER.treffer[0].name + ' #' + TREFFER.treffer[0].zeichen })) : '') + '</div>' : hinw(T('suchN'));
    setze((TREFFER ? '' : hinw(T('suchP'))) + '<div class="frzeile"><input id="frName" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="search" aria-label="' + esc(T('suchT')) + '">' + knopf('suche', T('such'), 'lupe', 'pri') + '</div>' + MELD + h + (TREFFER || !ICH ? '' : hinw(ICH.findbar ? T('suchI', { n: ichName() }) : T('suchA'))) + wege); $('frName').value = NAME;
  },
  add() { titel(T('addT')); setze(hinw(T('addP')) + '<input id="frCode" maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="FOG-7K2M-9Q" aria-label="' + esc(T('addT')) + '">' + MELD + '<div class="onk">' + knopf('schau1', T('weiter'), 'cont', 'pri') + knopf('such', T('zurueck')) + '</div>'); const c = merkCode(); if (c) $('frCode').value = fcSchoen(c); },
  ist() { titel(T('istT')); setze('<div class="frkopf">' + por(ARG.bild, 1) + '<div><b>' + esc(ARG.name) + '</b><p class="note">' + esc(ARG.schon ? T('schon') : T('istP', { n: ARG.name })) + '</p></div></div>' + MELD + '<div class="onk">' + (ARG.schon ? '' : knopf('frag', T('frag'), 'heart', 'pri')) + knopf(ARG.schon ? 'liste' : 'add', T(ARG.schon ? 'zurueck' : 'abbr')) + '</div>'); },
  zeig() {
    const c = meinCode(); titel(T('zeigT')); setze('<div class="frqr"><canvas id="frQr"></canvas><div><b class="ongross" id="frMein">' + fcSchoen(c) + '</b>' + hinw(T('zeigP')) + '</div></div>' + hinw(T('zeigH')) + MELD + '<div class="onk">' + knopf('kopier', T('kop'), 'copy', 'pri') + (navigator.share ? knopf('teile', T('teil')) : '') + knopf('liste', T('zurueck')) + '</div>');
    const m = window.ONLINE && ONLINE.qr(linkVon(c)), q = $('frQr'); if (!m) { q.hidden = true; return; } const N = m.length + 8, k = 6; q.width = q.height = N * k; const g = q.getContext('2d'); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, N * k, N * k); g.fillStyle = '#24160c'; m.forEach((r, y) => r.forEach((w, x) => { if (w) g.fillRect((x + 4) * k, (y + 4) * k, k, k); }));
  },
  person() {
    const x = ARG, fr = L && L.freunde.some(y => y.id === x.id); titel(x.name); setze('<div class="frkopf">' + por(x.bild, 1) + '<div>' + (fr ? '<p>' + esc(info(x)) + '</p>' : '<p>' + esc(T('rein')) + '</p>') + '<p class="note">' + esc(T('sperr') + ': ' + T('sperrP', { n: x.name })) + '</p></div></div>' + MELD + '<div class="onk">' + (fr && x.stadt ? knopf('besuch', T('besuch'), 'bus', 'pri') : '') + '</div><div class="frzwei">' + (fr ? knopf('weg', T('weg')) : '') + knopf('sperr', T('sperr')) + knopf('meld', T('meld')) + '</div><div class="onk">' + knopf('liste', T('zurueck')) + '</div>');
  },
  meld() { titel(T('meldT', { n: ARG.name })); setze(hinw(T('meldP')) + '<label class="onhak"><input id="frAuch" type="checkbox" checked><span>' + esc(T('auch')) + '</span></label>' + MELD + '<div class="onk">' + ['name', 'stadt', 'nervt'].map(g => knopf('grund', T('g_' + g), '', '', ' data-g="' + g + '"')).join('') + knopf('person', T('zurueck')) + '</div>'); },
  schau() {
    const S = L && L.schau, A = staedte(); titel(T('schT')); setze(hinw(T('schP')) + MELD + '<div class="frroll frwahl">' + A.map(s => { const on = S && S.stadt === s.id; return '<button class="frstadt' + (on ? ' on' : '') + '" type="button" data-f="nimm" data-id="' + esc(s.id) + '" aria-pressed="' + !!on + '" style="--tc:' + M.COLS[s.farbe % M.COLS.length] + '"><img alt="" src="' + M.houseURL(M.COLS[s.farbe % M.COLS.length]) + '"><span><b>' + esc(s.name) + '</b><small>' + esc(T('tag', { d: (s.day | 0) + 1 }) + (s.pop == null ? '' : ' · ' + T('leute', { p: s.pop }))) + '</small></span></button>'; }).join('')
      + '<button class="frstadt' + (!S && FR.zettel().aus ? ' on' : '') + '" type="button" data-f="nimm" data-id="" aria-pressed="' + !!(!S && FR.zettel().aus) + '">' + ico('lock') + '<span><b>' + esc(T('schK')) + '</b></span></button></div>' + (A.length ? '' : hinw(T('schW'))) + '<div class="onk">' + knopf('liste', T('zurueck')) + '</div>');
  },
};

// ---------- Taten ----------
const nurCode = s => s.toUpperCase().replace(/[^0-9A-Z]/g, ''), idVon = b => (b.closest('[data-id]') || {}).dataset || {};
function doppelt(b, t2) { const j = performance.now(); if (b.dataset.t) return j - b.dataset.t > 400; b.dataset.t = j; const s = b.querySelector('span'), alt = s.textContent; s.textContent = t2; b.classList.add('warn'); setTimeout(() => { if (b.isConnected && b.dataset.t) { delete b.dataset.t; b.classList.remove('warn'); s.textContent = alt; } }, 6000); return false; }
async function teile(id) {   // Hauptstadt setzen (null = nichts mehr teilen). Antwort: [Text, gut?]
  const s = staedte().find(x => x.id === id), r = await FR.rpc('fw_schau_wahl', { p_stadt: id }); if (!r.ok) return [fehler(r), false]; M.blip('go'); FR.setzWahl(id); FR.merke({ aus: id ? 0 : 1 });
  const h = id ? await FR.schauHoch(true) : null; await laden(); const da = h && h.ok || (L && L.schau && L.schau.vor != null); return h && h.err === 'gross' ? [T('schGr', { n: s.name }), false] : [T(!id ? 'schAus' : da ? 'schOk' : 'schSp', { n: s ? s.name : '' }), true];
}
const netzSag = t => { const e = [...document.querySelectorAll('.panel:not([hidden]) .onmeld')][0]; if (e) { e.hidden = false; e.textContent = t; } else M.toast(t, 4000); };
const ichName = () => (F.P() || {}).name + (ICH ? ' #' + ICH.zeichen : '');
async function tat(fn, a, gut) { const r = await FR.rpc(fn, a); if (!r.ok) { if (r.err === 'fehlt') { await laden(); zu('liste'); } sag(fehler(r)); return false; } await laden(); zu('liste'); if (gut) sag(gut, true); return true; }
const TAT = {
  auf() { M.blip(); return auf(); }, find() { M.blip(); return auf('such'); }, liste() { M.blip('back'); merkCode(''); zu('liste'); }, zprofil() { M.blip(); window.ONLINE && ONLINE.profil(); },
  add() { M.blip(); zu('add'); }, zeig() { M.blip(); zu('zeig'); }, schau() { M.blip(); zu('schau'); if (window.ONLINE && !ONLINE.stand) ONLINE.bald(50); }, person(b) { M.blip(); const x = finde(idVon(b).id) || ARG; zu('person', x); }, meld() { M.blip(); zu('meld'); },
  such() { M.blip(); merkCode(''); zu('such'); },
  async suche() {
    NAME = $('frName').value.trim(); if ([...NAME].length < 3) return sag(T('f_kurz')); const r = await FR.rpc('fw_suche', { p_text: NAME }); if (!r.ok) return sag(fehler(r)); M.blip(); TREFFER = r; if (sicht === 'such') sichten.such();
  },
  async schick(b) {
    const x = TREFFER && TREFFER.treffer.find(y => y.id === idVon(b).id); if (!x) return; const r = await FR.rpc('fw_suche_frag', { p_id: x.id }); if (!r.ok) return sag(r.err === 'fehlt' ? T('suchN') : fehler(r)); M.blip('go'); x.stand = r.stand; laden(); if (sicht === 'such') { sichten.such(); sag(T(r.stand === 'freund' ? 'freund' : 'gefragt', { n: x.name }), true); }
  },
  async finde(b) { const an = b.dataset.w === '1', r = await FR.rpc('fw_findbar', { p_an: an }); if (!r.ok) return netzSag(fehler(r)); M.blip(); if (ICH) ICH.findbar = an; nach(); },
  fneu(b) { M.blip(); ONLINE.findW(b.dataset.w === '1'); },
  async haupt(b) { const id = b.dataset.stadt, t = await teile(id); M.say(t[0]); },
  async schau1() {
    let c = nurCode($('frCode').value); if (/^FOG/.test(c) && c.length === 9) c = c.slice(3); if (c.length === 8) return sag(T('f_geraet')); if (!/^[2-9A-HJ-NP-Z]{6}$/.test(c)) return sag(T('f_fcode')); if (c === meinCode()) return sag(T('f_selbst'));
    const r = await FR.rpc('fw_freund_schau', { p_code: c }); if (!r.ok) return sag(fehler(r)); M.blip(); merkCode(''); zu('ist', { name: r.name, bild: r.bild, schon: r.schon, c });
  },
  async frag() { const n = ARG.name, r = await FR.rpc('fw_freund_neu', { p_code: ARG.c }); if (!r.ok) return sag(fehler(r)); M.blip('go'); await laden(); zu('liste'); sag(T(r.stand === 'freund' ? 'freund' : 'gefragt', { n }), true); },
  async ja(b) { const x = finde(idVon(b).id); if (x && await tat('fw_freund_antwort', { p_id: x.id, p_ja: true }, T('freund', { n: x.name }))) M.blip('go'); },
  async nein(b) { M.blip('back'); await tat('fw_freund_antwort', { p_id: idVon(b).id, p_ja: false }); }, async raus(b) { M.blip('back'); await tat('fw_freund_weg', { p_id: idVon(b).id }); },
  async frei(b) { const x = finde(idVon(b).id); M.blip(); if (x) await tat('fw_freund_frei', { p_id: x.id }, T('freiOk', { n: x.name })); },
  async weg(b) { if (!doppelt(b, T('wegJ'))) return; await tat('fw_freund_weg', { p_id: ARG.id }, T('wegOk', { n: ARG.name })); }, async sperr(b) { if (!doppelt(b, T('wegJ'))) return; await tat('fw_freund_sperren', { p_id: ARG.id }, T('sperrOk', { n: ARG.name })); },
  async grund(b) { await tat('fw_freund_melden', { p_id: ARG.id, p_grund: b.dataset.g, p_sperren: $('frAuch').checked }, T('meldOk')); },
  async kopier() { try { await navigator.clipboard.writeText(linkVon(meinCode())); sag(T('kopOk'), true); } catch (e) { const w = getSelection(), x = document.createRange(); x.selectNodeContents($('frMein')); w.removeAllRanges(); w.addRange(x); } },
  async teile() { try { await navigator.share({ title: 'Fogwick', text: T('teilT', { c: fcSchoen(meinCode()) }), url: linkVon(meinCode()) }); } catch (e) { /* abgebrochen */ } },
  async nimm(b) { const t = await teile(b.dataset.id || null); zu('liste'); sag(t[0], t[1]); },
  async besuch(b) {
    const x = finde(idVon(b).id) || ARG; sag(T('fahrt'), true); const r = await FR.hole(x.id); if (!r.ok) { if (r.err === 'keine' || r.err === 'fehlt') { await laden(); zu('liste'); } return sag(fehler(r)); }
    if (!M.ist('pFr')) return; FR.paket = { name: r.name, s: r.s }; M.close(true); reise.an(r.name, x.bild); M.gast();
  },
};
async function auf(ziel) { if (!F.P()) return zu('ohne'); if (ziel === 'such') { NAME = ''; TREFFER = null; } zu(ziel || (merkCode() ? 'add' : 'liste')); if (Date.now() - zeit > 4000) { const r = await laden(); if (M.ist('pFr') && (sicht === 'liste' || sicht === 'ohne' || (sicht === 'such' && ICH && ICH.jung))) { zu(sicht === 'such' ? 'such' : 'liste'); if (r && !r.ok) sag(fehler(r)); } } }
async function tipp(e) {
  const b = e.target.closest('[data-f]'); if (!b || b.disabled || taetig || M.spaet()) return; e.stopPropagation(); const f = TAT[b.dataset.f]; if (!f) return;
  taetig = true; b.classList.add('tut'); try { await f(b); } catch (err) { console.warn('Freunde', err); sag(T('netz')); } finally { taetig = false; b.classList.remove('tut'); }
}
for (const id of ['pFr', 'pCities', 'pOn']) $(id).addEventListener('click', tipp);
$('pFr').addEventListener('input', e => { if (e.target.id !== 'frCode' || e.target.selectionStart !== e.target.value.length) return; const v = nurCode(e.target.value), t = /^FOG/.test(v) ? 'FOG' + (v.length > 3 ? '-' + v.slice(3, 7) : '') + (v.length > 7 ? '-' + v.slice(7, 10) : '') : v; if (e.inputType !== 'deleteContentBackward') e.target.value = t; });
$('pFr').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'frName') { e.preventDefault(); e.target.blur(); inh.querySelector('[data-f="suche"]').click(); } if (e.key === 'Enter' && e.target.id === 'frCode') { e.preventDefault(); e.target.blur(); inh.querySelector('[data-f="schau1"]').click(); } });
$('pFr').addEventListener('focusin', e => { if (/^fr(Code|Name)$/.test(e.target.id)) { clearTimeout(fokusT); document.body.classList.add('kbd'); } }); $('pFr').addEventListener('focusout', () => { fokusT = setTimeout(() => document.body.classList.remove('kbd'), 150); });
addEventListener('message', e => { if (e.source !== $('game').contentWindow || !e.data) return; if (e.data.fogwick === 'besuchda') reise.da(); else if (e.data.fogwick === 'mainmenu' && e.data.freunde) heim(); });   // angekommen / zurück vom Besuch

const API = window.FREUNDE = {
  // Haken in online.js
  profil() {   // im Profil: Freunde und Suche
    const n = L ? L.rein.length : 0; const h = '<div class="frzwei"><button class="mbtn pri" type="button" data-f="auf">' + ico('leute') + '<span>' + esc(T('t')) + '</span>' + (n ? '<em class="frzahl">' + n + '</em>' : '') + '</button>' + knopf('find', T('suchT'), 'lupe') + '</div>'; return h;
  },
  findZeile() {   // „Andere können mich finden“ (oder einmal freundlich fragen)
    let h = ''; if (ICH) h += ICH.jung ? hinw(T('findJ')) : ICH.findbar == null ? '<div class="fr1 neu"><span><b>' + esc(T('fragT')) + '</b><small>' + esc(T('fragP')) + '</small></span><div class="seg"><button type="button" data-f="finde" data-w="1">' + esc(T('fJa')) + '</button><button type="button" data-f="finde" data-w="0">' + esc(T('fNein')) + '</button></div></div>'
      : '<div class="fr1"><span><b>' + esc(T('findL')) + '</b><small>' + esc(ICH.findbar ? T('findS', { n: ichName() }) : T('findN')) + '</small></span><button class="tog' + (ICH.findbar ? ' on' : '') + '" type="button" role="switch" aria-checked="' + !!ICH.findbar + '" aria-label="' + esc(T('findL')) + '" data-f="finde" data-w="' + (ICH.findbar ? 0 : 1) + '">' + esc(M.t(ICH.findbar ? 'on' : 'off')) + '</button></div>';
    return h;
  },
  frage: w => '<label class="onl1">' + esc(T('fragT')) + '</label><div class="seg onseg"><button type="button" data-f="fneu" data-w="1"' + (w === true ? ' class="on"' : '') + '>' + esc(T('fJa')) + '</button><button type="button" data-f="fneu" data-w="0"' + (w === false ? ' class="on"' : '') + '>' + esc(T('fNein')) + '</button></div>' + hinw(T('fragP')),   // beim Anlegen, nichts vorausgewählt; ohne Antwort fragt das Profil später noch einmal
  async neuesProfil(w) { L = ICH = null; if (w !== null) await FR.rpc('fw_findbar', { p_an: w }); laden(); },
  haupt(key) {   // in der Städte-Liste: Fahne an der Hauptstadt, sonst der Knopf dafür
    const e = F.st(key), n = key !== F.KREA && e && e.id; if (!n) return ''; const w = L ? L.schau && L.schau.stadt : FR.zettel().wahl;
    return w === n ? '<span class="frh">' + ico('fahne') + esc(T('hJa')) + '</span>' : L && e.v ? '<button class="frh" type="button" data-f="haupt" data-stadt="' + esc(n) + '">' + ico('fahne') + esc(T('hBtn')) + '</button>' : '';
  },
  nameOk: n => FR.wortOk(n), nameT: () => T('f_wort'),   // Haken in online.js beim Anlegen (der Server zeigt anderen sonst einen Ersatznamen)
  sprache() { if (M.ist('pFr')) sichten[sicht](); }, auf, laden, talbild, get liste() { return L; }, get sicht() { return sicht; },
};
// Beim Start: Anfragen nachsehen; kam jemand über einen Freundes-Link, gleich dorthin
const los = async () => { if (!MH.booted) return setTimeout(los, 100); if (merkCode()) { M.refreshSave(); await auf(); } else if (F.P()) { await laden(); FR.schauHoch(); } };
setTimeout(los, 0);
clearInterval(uhr); uhr = setInterval(async () => { if (document.hidden || !F.P() || !$('game').hidden || taetig || Date.now() - zeit < 60000) return; const v = JSON.stringify(L), offen = M.ist('pFr') && sicht === 'liste'; if (!offen && Date.now() - zeit < 300000) return; await laden(); if (offen && M.ist('pFr') && sicht === 'liste' && !taetig && JSON.stringify(L) !== v) sichten.liste(true); }, 15000);
})();
