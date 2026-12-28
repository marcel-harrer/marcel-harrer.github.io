// freunde.js – 40-FREUNDE: Freunde im Hauptmenü (hinzufügen, Liste, Schau-Stadt wählen, besuchen, blockieren, melden)
// Baut auf window.FWFR (spiel/js/freunde-spiel.js), window.FWO und MH.menue. Server: online/freunde.sql. Ohne Online-Schalter passiert hier nichts.
(function () {
'use strict';
const F = window.FWO, FR = window.FWFR, M = window.MH && MH.menue, $ = id => document.getElementById(id);
if (!F || !FR || !M || !$('pFr')) return;

// ---------- Texte ----------
const TX = {
  de: {
    t: 'Freunde', s0: 'Lade jemanden in dein Tal ein', s1: 'Ein Freund im Tal', sn: '{n} Freunde im Tal', sa1: '{n} möchte mit dir befreundet sein', sa: '{n} neue Anfragen', knopf: 'Freunde ansehen', fc: 'Damit können dich Freunde hinzufügen. Er öffnet keine deiner Städte.',
    ohne: 'Mit einem Online-Profil kannst du Freunde hinzufügen und ihre Städte besuchen. Kostenlos, ohne E-Mail.', ohneC: 'Leg zuerst ein Profil an. Der Code deines Freundes ist gemerkt.', ohneB: 'Zum Online-Profil', alt: 'Dieser Browser ist dafür leider zu alt.',
    laedt: 'Einen Moment …', leer: 'Hier wohnen bald deine Freunde. Gib ihren Code ein oder zeig ihnen deinen.', add: 'Freund hinzufügen', zeig: 'Mein Code', rein: 'Möchten dich kennenlernen', raus: 'Warten auf Antwort', da: 'Deine Freunde', ge: 'Blockiert',
    ja: 'Annehmen', nein: 'Ablehnen', zurueckz: 'Zurückziehen', frei: 'Freigeben', besuch: 'Besuchen', mehr: 'Mehr zu {n}', z0: 'Heute da', z1: 'Diese Woche da', z2: 'Diesen Monat da', z3: 'Länger nicht da', tag: 'Tag {d}', leute: '{p} Leute', keine: 'zeigt keine Stadt',
    addT: 'Freund hinzufügen', addP: 'Gib den Freundescode ein. Dein Freund findet ihn unter Städte → Freunde → „Mein Code“.', weiter: 'Weiter', zurueck: 'Zurück', abbr: 'Abbrechen', istT: 'Ist das dein Freund?', istP: 'Erst wenn {n} annimmt, seht ihr eure Städte.', schon: 'Ihr seid schon befreundet.', frag: 'Anfrage schicken', gefragt: 'Anfrage an {n} ist unterwegs!', freund: '{n} und du seid jetzt Freunde!',
    zeigT: 'Mein Freundescode', zeigP: 'Dein Freund scannt das Bild mit der Kamera oder tippt den Code ein.', zeigH: 'Du entscheidest bei jeder Anfrage selbst. Der Code öffnet keine deiner Städte.', kop: 'Link kopieren', kopOk: 'Kopiert', teil: 'Teilen', teilT: 'Komm mich in Fogwick besuchen! Mein Freundescode: {c}',
    schau: 'Deine Schau-Stadt', schauA: 'Freunde sehen: {n}', schauN: 'Freunde sehen keine Stadt', schauF: 'Welche Stadt dürfen deine Freunde besuchen?', wahl: 'Auswählen', aend: 'Ändern', schT: 'Deine Schau-Stadt', schP: 'Freunde dürfen sie ansehen, aber nichts verändern. Sie sehen Straßen, Häuser und Bewohner. Deine Post, deine Geschichte und selbst eingetippte Namen bleiben bei dir.', schK: 'Keine Stadt zeigen', schW: 'Eine Stadt taucht hier auf, sobald sie online gesichert ist.', schOk: 'Deine Freunde sehen jetzt „{n}“.', schAus: 'Deine Freunde sehen jetzt keine Stadt.', schSp: '„{n}“ ist gewählt. Das Bild für deine Freunde kommt, sobald du dort weiterspielst.', schGr: '„{n}“ ist leider zu groß zum Zeigen.',
    weg: 'Entfernen', wegJ: 'Wirklich? Nochmal tippen', wegOk: '{n} ist nicht mehr in deiner Liste.', sperr: 'Blockieren', sperrP: '{n} erfährt nichts davon.', sperrOk: '{n} ist blockiert.', freiOk: '{n} ist wieder freigegeben.', meld: 'Melden', meldT: '{n} melden', meldP: 'Was stimmt nicht? Wir sehen uns das an.', g_name: 'Der Name ist gemein', g_stadt: 'Die Stadt ist gemein', g_nervt: 'Schickt mir ständig Anfragen', auch: 'Gleich auch blockieren', meldOk: 'Danke! Wir sehen uns das an.',
    eigene: 'Du brauchst zuerst eine eigene Stadt auf diesem Gerät.', fahrt: 'Der Bus wartet …', netz: 'Gerade keine Verbindung. Versuch es bitte später noch einmal.', f_fcode: 'Diesen Freundescode gibt es nicht. Schau bitte nochmal genau.', f_selbst: 'Das ist dein eigener Code.', f_bald: 'Das ging etwas zu schnell. Warte bitte ein bisschen.', f_gesperrt: 'Du hast diese Person blockiert. Gib sie zuerst frei.', f_fvoll: 'Du hast schon 50 Freunde. Mehr passen nicht in die Liste.', f_fvoll2: 'Dort ist die Freundesliste schon voll.', f_anfragen: 'Es warten schon 20 Anfragen von dir. Zieh zuerst eine zurück.', f_anfragen2: 'Dort warten schon sehr viele Anfragen. Versuch es später noch einmal.', f_fehlt: 'Das hat sich gerade geändert.', f_keine: 'Diese Stadt wird gerade nicht gezeigt.', f_neuer: 'Diese Stadt braucht eine neuere Fassung. Lade Fogwick bitte neu.', f_kaputt: 'Diese Stadt ließ sich nicht öffnen.', f_stadt: 'Diese Stadt ist noch nicht online gesichert.', f_wort: 'Dieser Name passt nicht ins Tal. Nimm bitte einen anderen.', f_geraet: 'Das ist der Code zum Verbinden von Geräten. Dein Freund findet seinen unter „Mein Code“.',
  },
  en: {
    t: 'Friends', s0: 'Invite someone to your valley', s1: 'One friend in the valley', sn: '{n} friends in the valley', sa1: '{n} would like to be friends', sa: '{n} new requests', knopf: 'See friends', fc: 'Friends can add you with it. It doesn\'t open any of your towns.',
    ohne: 'With an online profile you can add friends and visit their towns. Free, no email.', ohneC: 'Create a profile first. Your friend\'s code is remembered.', ohneB: 'To the online profile', alt: 'Sadly this browser is too old for this.',
    laedt: 'One moment …', leer: 'Your friends will live here soon. Enter their code or show them yours.', add: 'Add a friend', zeig: 'My code', rein: 'Would like to meet you', raus: 'Waiting for an answer', da: 'Your friends', ge: 'Blocked',
    ja: 'Accept', nein: 'Decline', zurueckz: 'Withdraw', frei: 'Unblock', besuch: 'Visit', mehr: 'More about {n}', z0: 'Here today', z1: 'Here this week', z2: 'Here this month', z3: 'Not here for a while', tag: 'Day {d}', leute: '{p} residents', keine: 'shows no town',
    addT: 'Add a friend', addP: 'Enter the friend code. Your friend finds it under Towns → Friends → “My code”.', weiter: 'Next', zurueck: 'Back', abbr: 'Cancel', istT: 'Is this your friend?', istP: 'You see each other\'s towns once {n} accepts.', schon: 'You are already friends.', frag: 'Send request', gefragt: 'Your request to {n} is on its way!', freund: 'You and {n} are friends now!',
    zeigT: 'My friend code', zeigP: 'Your friend scans the picture with the camera or types the code.', zeigH: 'You decide about every request yourself. The code doesn\'t open any of your towns.', kop: 'Copy link', kopOk: 'Copied', teil: 'Share', teilT: 'Come and visit me in Fogwick! My friend code: {c}',
    schau: 'Your town on show', schauA: 'Friends see: {n}', schauN: 'Friends see no town', schauF: 'Which town may your friends visit?', wahl: 'Choose', aend: 'Change', schT: 'Your town on show', schP: 'Friends may look around but can\'t change anything. They see streets, houses and residents. Your mail, your story and names you typed yourself stay with you.', schK: 'Show no town', schW: 'A town appears here once it is saved online.', schOk: 'Your friends now see “{n}”.', schAus: 'Your friends now see no town.', schSp: '“{n}” is chosen. Your friends can visit as soon as you play there again.', schGr: 'Sadly “{n}” is too big to show.',
    weg: 'Remove', wegJ: 'Really? Tap again', wegOk: '{n} is no longer in your list.', sperr: 'Block', sperrP: '{n} won\'t be told.', sperrOk: '{n} is blocked.', freiOk: '{n} is unblocked.', meld: 'Report', meldT: 'Report {n}', meldP: 'What is wrong? We will take a look.', g_name: 'The name is nasty', g_stadt: 'The town is nasty', g_nervt: 'Keeps sending me requests', auch: 'Block as well', meldOk: 'Thank you! We will take a look.',
    eigene: 'You need a town of your own on this device first.', fahrt: 'The bus is waiting …', netz: 'No connection right now. Please try again later.', f_fcode: 'This friend code doesn\'t exist. Please check it again.', f_selbst: 'That is your own code.', f_bald: 'That was a little too fast. Please wait a bit.', f_gesperrt: 'You have blocked this person. Unblock them first.', f_fvoll: 'You already have 50 friends. The list is full.', f_fvoll2: 'Their friend list is already full.', f_anfragen: '20 of your requests are still waiting. Withdraw one first.', f_anfragen2: 'They already have a lot of requests waiting. Please try later.', f_fehlt: 'This has just changed.', f_keine: 'This town isn\'t on show right now.', f_neuer: 'This town needs a newer version. Please reload Fogwick.', f_kaputt: 'This town couldn\'t be opened.', f_stadt: 'This town isn\'t saved online yet.', f_wort: 'That name doesn\'t suit the valley. Please pick another.', f_geraet: 'That is the code for connecting devices. Your friend finds theirs under “My code”.',
  },
};
const esc = M.esc, T = (k, o) => { const s = (TX[M.lang()] || TX.en)[k]; return o ? M.fill(s == null ? k : s, o) : s == null ? k : s; }, fehler = r => T(TX.de['f_' + r.err] ? 'f_' + r.err : 'netz');

// ---------- Bilder ----------
Object.assign(M.ICO, {
  leute: ['.....bbbb..', '.rrr.bbbbb.', 'rrrrrbwwwb.', 'rwwwrbwwwb.', 'rwwwr.www..', '.www.pppppp', 'gggggpppppp', 'ggggggppppp', 'gggggg.pp.p', '.dd.d..dd.d', '...........'],
  bus: ['...........', '.rrrrrrrrr.', 'rrrrrrrrrrr', 'rbbrbbrbbrr', 'rbbrbbrbbrr', 'rrrrrrrrrrr', 'wwwwwwwwwww', 'rrrrrrrrrrr', 'rdddrrrdddr', '.ddd...ddd.', '...........'],
  mehr: ['...........', '...........', '...........', '...........', '.cc.ccc.cc.', '.cc.ccc.cc.', '.cc.ccc.cc.', '...........', '...........', '...........', '...........'],
});
const css = document.createElement('style'); css.textContent = `
#pFr{width:min(94vw,560px)}#pFr:not([hidden]){display:flex;flex-direction:column;overflow:hidden}#pFr h2{flex:none;padding-right:4px;min-height:38px;overflow-wrap:anywhere}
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
.onstreif.frs{background:linear-gradient(#5a3f2c,#38241a);border-color:#c9973f;box-shadow:0 3px 0 #0a0603,inset 0 1px 0 #9a7448;margin-top:7px}.onstreif.frs small{color:#f0dcb0}.onstreif.frs>i:first-child{width:38px;height:38px}.onstreif.frs em{font-style:normal;flex:none;min-width:28px;padding:3px 6px;text-align:center;line-height:1;background:#c23a26;border:2px solid #ffd9c8;border-radius:3px}
#bCities.frruf{position:relative}#bCities.frruf:not(.onruf)::after{content:attr(data-fr);position:absolute;right:-6px;top:-8px;min-width:26px;padding:2px 5px;text-align:center;background:#c23a26;border:2px solid #ffd9c8;color:#fff;border-radius:3px;line-height:1}
body.kbd #pFr{top:max(10px,env(safe-area-inset-top));transform:translate(-50%,0)}
.frqr{display:flex;align-items:center;gap:14px}.frqr canvas{flex:none;width:min(190px,42vw);image-rendering:pixelated;border:3px solid #8a6a3a}.frqr>div{flex:1;display:flex;flex-direction:column;gap:6px}.frqr .ongross{font-size:1.7em;letter-spacing:.03em;white-space:nowrap}
@media (max-width:400px){.fr1>.mbtn{padding:4px 7px}.fr1{gap:6px}}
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

// ---------- Zustand ----------
let gezeigt = '', L = null, zeit = 0, sicht = 'liste', ARG = null, uhr = 0, taetig = false, fokusT = 0; const inh = $('frInhalt');
const ico = n => '<i data-ico="' + n + '"></i>', knopf = (a, t, i, k, x) => '<button class="mbtn' + (k ? ' ' + k : '') + '" type="button" data-f="' + a + '"' + (x || '') + '>' + (i ? ico(i) : '') + '<span>' + esc(t) + '</span></button>';
const chip = (a, t, i, x) => '<button class="chip" type="button" data-f="' + a + '" title="' + esc(t) + '" aria-label="' + esc(t) + '"' + (x || '') + '>' + ico(i) + '</button>';
const por = (n, gr) => '<img class="frp' + (gr ? ' gr' : '') + '" alt="" src="' + FR.portrait(n) + '">', hinw = t => '<p class="note">' + esc(t) + '</p>', MELD = '<p class="onmeld" role="status" hidden></p>', titel = t => { $('hFr').textContent = t; };
const setze = h => { inh.innerHTML = h; M.paintIcons(inh); }, sag = (t, gut) => { const e = inh.querySelector('.onmeld'); if (e) { e.textContent = t; e.hidden = !t; e.classList.toggle('gut', !!gut); } };
const zu = (s, a) => { sicht = s; if (a !== undefined) ARG = a; if (!M.ist('pFr')) M.open('pFr'); $('pFr').dataset.back = 'pCities'; sichten[s](); };
const fcSchoen = c => 'FOG-' + c.slice(0, 4) + '-' + c.slice(4), meinCode = () => (F.P() || {}).fc || '', linkVon = c => location.origin + location.pathname.replace(/index\.html$/, '') + '#f=' + c;
const merkCode = v => { try { if (v === undefined) return sessionStorage.getItem(FR.K_CODE) || ''; if (v) sessionStorage.setItem(FR.K_CODE, v); else sessionStorage.removeItem(FR.K_CODE); } catch (e) { /* egal */ } return ''; };
const info = f => T('z' + (f.zuletzt & 3)) + ' · ' + (f.stadt ? T('tag', { d: (f.stadt.day | 0) + 1 }) + ' · ' + T('leute', { p: f.stadt.pop | 0 }) : T('keine'));
const finde = id => { for (const k of ['freunde', 'rein', 'raus', 'sperren']) { const x = L && L[k].find(y => y.id === id); if (x) return x; } return null; };

// Meine Städte, die online gesichert sind (hier oder auf einem anderen Gerät)
function staedte() {
  const A = [], S = window.ONLINE && ONLINE.stand, a = F.stAlle(); if (S) for (const s of S.staedte) if (s.sorte === 'stadt' && !s.archiv) A.push({ id: s.id, name: s.name, farbe: s.farbe, day: s.kopf.day, pop: s.kopf.pop });
  for (const k in a) if (k !== F.KREA && a[k].id && a[k].v && F.lies(k) && !A.some(x => x.id === a[k].id)) { const m = F.meta(k); A.push({ id: a[k].id, name: m.name, farbe: m.c, day: a[k].tag | 0, pop: null }); } return A;
}
const schauName = () => { const s = L && L.schau && staedte().find(x => x.id === L.schau.stadt); return s ? s.name : 'Fogwick'; };

async function laden() { if (!F.P()) { L = null; punkt(); return null; } const r = await FR.liste(); if (r.ok) { L = r; zeit = Date.now(); punkt(); } else if (r.err === 'schluessel') { L = null; F.abgemeldet(); M.refreshSave(); punkt(); } return r; }
function punkt() { const n = L ? L.rein.length : 0, b = $('bCities'); if (b) { b.classList.toggle('frruf', n > 0); b.dataset.fr = n; } const s = document.querySelector('.onstreif.frs'); if (s) { const h = API.streif(); if (h !== gezeigt) { const d = document.createElement('div'); d.innerHTML = h; M.paintIcons(d); s.replaceChildren(...d.firstChild.childNodes); /* Knopf bleibt derselbe, damit kein Tipp verloren geht */ } gezeigt = h; } }

// ---------- Ansichten ----------
const sichten = {
  ohne() { titel(T('t')); setze('<img class="frbild" alt="" src="' + talbild() + '">' + hinw(T(F.kann ? merkCode() ? 'ohneC' : 'ohne' : 'alt')) + '<div class="onk">' + (F.kann ? knopf('zprofil', T('ohneB'), 'house', 'pri') : '') + '</div>'); },
  liste() {
    titel(T('t')); $('pFr').dataset.back = 'pCities'; if (!F.P()) return zu('ohne'); if (!L) { setze('<img class="frbild" alt="" src="' + talbild() + '">' + MELD + hinw(T('laedt'))); return; }
    const id = x => ' data-id="' + esc(x.id) + '"', roll = inh.querySelector('.frroll'), sc = roll ? roll.scrollTop : 0; let h = '';
    if (L.rein.length) h += '<h3 class="onh">' + esc(T('rein')) + '</h3>' + L.rein.map(x => '<div class="fr1 neu"' + id(x) + '>' + por(x.bild) + '<span><b>' + esc(x.name) + '</b></span>' + chip('person', T('mehr', { n: x.name }), 'mehr') + '<div class="frz">' + knopf('ja', T('ja'), 'heart', 'pri') + knopf('nein', T('nein')) + '</div></div>').join('');
    if (L.freunde.length) h += (L.rein.length ? '<h3 class="onh">' + esc(T('da')) + '</h3>' : '') + L.freunde.map(x => '<div class="fr1"' + id(x) + '>' + por(x.bild) + '<span><b>' + esc(x.name) + '</b><small>' + esc(info(x)) + '</small></span>' + (x.stadt ? knopf('besuch', T('besuch'), '', 'pri') : '') + chip('person', T('mehr', { n: x.name }), 'mehr') + '</div>').join('');
    if (L.raus.length) h += '<h3 class="onh">' + esc(T('raus')) + '</h3>' + L.raus.map(x => '<div class="fr1"' + id(x) + '>' + por(x.bild) + '<span><b>' + esc(x.name) + '</b></span>' + knopf('raus', T('zurueckz')) + '</div>').join('');
    if (L.sperren.length) h += '<h3 class="onh">' + esc(T('ge')) + '</h3>' + L.sperren.map(x => '<div class="fr1"' + id(x) + '>' + por(x.bild) + '<span><b>' + esc(x.name) + '</b></span>' + knopf('frei', T('frei')) + '</div>').join('');
    const S = L.schau, unklar = !S && !FR.zettel().aus, leer = !h;
    setze(MELD + (leer ? '<img class="frbild" alt="" src="' + talbild() + '">' + hinw(T('leer')) : '<div class="frroll">' + h + '</div>')
      + '<div class="frfuss"><div class="fr1' + (unklar ? ' neu' : '') + '"><span><b>' + esc(unklar ? T('schauF') : S ? T('schauA', { n: schauName() }) : T('schauN')) + '</b></span>' + knopf('schau', T(unklar ? 'wahl' : 'aend'), '', unklar && !leer ? 'pri' : '') + '</div>'
      + '<div class="frzwei">' + knopf('add', T('add'), 'plus', 'pri') + knopf('zeig', T('zeig'), 'heart') + '</div></div>');
    const r = inh.querySelector('.frroll'); if (r) r.scrollTop = sc;
  },
  add() { titel(T('addT')); setze(hinw(T('addP')) + '<input id="frCode" maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="FOG-7K2M-9Q" aria-label="' + esc(T('addT')) + '">' + MELD + '<div class="onk">' + knopf('such', T('weiter'), 'cont', 'pri') + knopf('liste', T('zurueck')) + '</div>'); const c = merkCode(); if (c) $('frCode').value = fcSchoen(c); },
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
async function tat(fn, a, gut) { const r = await FR.rpc(fn, a); if (!r.ok) { if (r.err === 'fehlt') { await laden(); zu('liste'); } sag(fehler(r)); return false; } await laden(); zu('liste'); if (gut) sag(gut, true); return true; }
const TAT = {
  auf() { M.blip(); auf(); }, liste() { M.blip('back'); merkCode(''); zu('liste'); }, zprofil() { M.blip(); window.ONLINE && ONLINE.profil(); },
  add() { M.blip(); zu('add'); }, zeig() { M.blip(); zu('zeig'); }, schau() { M.blip(); zu('schau'); if (window.ONLINE && !ONLINE.stand) ONLINE.bald(50); }, person(b) { M.blip(); const x = finde(idVon(b).id) || ARG; zu('person', x); }, meld() { M.blip(); zu('meld'); },
  async such() {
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
  async nimm(b) {
    const id = b.dataset.id || null, s = staedte().find(x => x.id === id), r = await FR.rpc('fw_schau_wahl', { p_stadt: id }); if (!r.ok) return sag(fehler(r)); M.blip('go'); FR.setzWahl(id); FR.merke({ aus: id ? 0 : 1 });
    const h = id ? await FR.schauHoch(true) : null; await laden(); zu('liste'); const fertig = h && h.ok || (L && L.schau && L.schau.vor != null); sag(!id ? T('schAus') : h && h.err === 'gross' ? T('schGr', { n: s.name }) : T(fertig ? 'schOk' : 'schSp', { n: s.name }), !(h && h.err === 'gross'));
  },
  async besuch(b) {
    const x = finde(idVon(b).id) || ARG; if (![1, 2, 3, 4].some(n => M.slotHas(n))) return sag(T('eigene')); sag(T('fahrt'), true); const r = await FR.hole(x.id); if (!r.ok) { if (r.err === 'keine' || r.err === 'fehlt') { await laden(); zu('liste'); } return sag(fehler(r)); }
    if (!M.ist('pFr')) return; FR.paket = { name: r.name, s: r.s }; M.close(true); M.spiel();
  },
};
async function auf() { if (!F.P()) return zu('ohne'); zu(merkCode() ? 'add' : 'liste'); if (Date.now() - zeit > 4000) { const r = await laden(); if (M.ist('pFr') && (sicht === 'liste' || sicht === 'ohne')) { zu('liste'); if (r && !r.ok) sag(fehler(r)); } } }
async function tipp(e) {
  const b = e.target.closest('[data-f]'); if (!b || b.disabled || taetig || M.spaet()) return; e.stopPropagation(); const f = TAT[b.dataset.f]; if (!f) return;
  taetig = true; b.classList.add('tut'); try { await f(b); } catch (err) { console.warn('Freunde', err); sag(T('netz')); } finally { taetig = false; b.classList.remove('tut'); }
}
for (const id of ['pFr', 'pCities', 'pOn']) $(id).addEventListener('click', tipp);
$('pFr').addEventListener('input', e => { if (e.target.id !== 'frCode' || e.target.selectionStart !== e.target.value.length) return; const v = nurCode(e.target.value), t = /^FOG/.test(v) ? 'FOG' + (v.length > 3 ? '-' + v.slice(3, 7) : '') + (v.length > 7 ? '-' + v.slice(7, 10) : '') : v; if (e.inputType !== 'deleteContentBackward') e.target.value = t; });
$('pFr').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'frCode') { e.preventDefault(); e.target.blur(); inh.querySelector('[data-f="such"]').click(); } });
$('pFr').addEventListener('focusin', e => { if (e.target.id === 'frCode') { clearTimeout(fokusT); document.body.classList.add('kbd'); } }); $('pFr').addEventListener('focusout', () => { fokusT = setTimeout(() => document.body.classList.remove('kbd'), 150); });
addEventListener('message', e => { if (e.source !== $('game').contentWindow || !e.data || e.data.fogwick !== 'mainmenu' || !e.data.freunde) return; let n = 0; const t = setInterval(() => { if ($('game').hidden) { clearInterval(t); setTimeout(auf, 250); } else if (++n > 80) clearInterval(t); }, 60); });   // zurück vom Besuch

const API = window.FREUNDE = {
  streif() {   // Haken in online.js: Zeile unter dem Profil
    if (!F.P()) return ''; const n = L ? L.rein.length : 0, m = L ? L.freunde.length : 0;
    return '<button class="onstreif frs" type="button" data-f="auf">' + ico('leute') + '<span><b>' + esc(T('t')) + '</b><small>' + esc(n === 1 ? T('sa1', { n: L.rein[0].name }) : n ? T('sa', { n }) : m > 1 ? T('sn', { n: m }) : m ? T('s1') : T('s0')) + '</small></span>' + (n ? '<em>' + n + '</em>' : '') + ico('cont') + '</button>';
  },
  profil: () => '<p class="note onfcp">' + esc(T('fc')) + '</p><div class="onk">' + knopf('auf', T('knopf'), 'leute') + '</div>',   // Haken in online.js: unter dem Freundescode
  nameOk: n => FR.wortOk(n), nameT: () => T('f_wort'),   // Haken in online.js beim Anlegen (der Server zeigt anderen sonst einen Ersatznamen)
  sprache() { if (M.ist('pFr')) sichten[sicht](); }, auf, laden, talbild, get liste() { return L; }, get sicht() { return sicht; },
};
// Beim Start: Anfragen nachsehen; kam jemand über einen Freundes-Link, gleich dorthin
const los = async () => { if (!MH.booted) return setTimeout(los, 100); if (merkCode()) { M.refreshSave(); await auf(); } else if (F.P()) { await laden(); FR.schauHoch(); } };
setTimeout(los, 0);
clearInterval(uhr); uhr = setInterval(async () => { if (document.hidden || !F.P() || !$('game').hidden || taetig || Date.now() - zeit < 60000) return; const v = JSON.stringify(L), offen = M.ist('pFr') && sicht === 'liste'; if (!offen && Date.now() - zeit < 300000) return; await laden(); if (offen && M.ist('pFr') && sicht === 'liste' && !taetig && JSON.stringify(L) !== v) sichten.liste(); }, 15000);
})();
