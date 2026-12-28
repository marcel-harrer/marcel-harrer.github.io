// online.js – 38-ONLINE: Online-Profil im Hauptmenü (gleiche Städte auf Handy und PC)
// Baut auf spiel/js/online-sync.js (window.FWO: Kern, Worker, Hochladen) und MH.menue (menu.js). Server: online/schema.sql.
// Grundregeln:
//  · Es geht nie eine Stadt verloren: geschrieben wird nur in freie Plätze oder, wenn der Stand hier unverändert ist, mit Sicherung auf dem Gerät davor.
//  · Haben zwei Geräte weitergespielt, entscheidet der Spieler; der andere Stand bleibt als Kopie online.
//  · Heruntergeladen wird nur im Hauptmenü, nie während des Spiels. Das Menü wartet nie auf den Server.
(function () {
'use strict';
const F = window.FWO, M = window.MH && MH.menue, $ = id => document.getElementById(id);
if (!F || !M) return;
let LINK = (/[#&]k=([A-Za-z0-9-]{8,9})\b/.exec(location.hash) || [])[1] || ''; if (LINK && !window.FOGWICK_DEMO) F.schreib('fogwick_online_an', '1');   // gescannter Code schaltet das Online-Profil hier ein
if (!F.an()) return;   // Schalter aus: kein window.ONLINE, kein Zeitgeber, kein Eintrag im Speicher
const NS = 4, wait = ms => new Promise(r => setTimeout(r, ms)), esc = M.esc, fill = M.fill;

// ---------- Texte ----------
const TX = {
  de: {
    gerS: 'Geräte und Sicherung', meineS: 'Meine Städte',
    titel: 'Online-Profil', streif: 'Online-Profil', streifK: 'Gleiche Städte auf Handy und PC', allesOk: 'Alle Städte sind gesichert', wartetN: 'Wird gesichert, sobald es geht', laedt: 'Sieht nach deinen Städten …', wahlN: 'Eine Stadt braucht deine Wahl', ohneNetz: 'Gerade keine Verbindung – alles bleibt hier gespeichert', abgem: 'Dieses Gerät ist abgemeldet. Deine Städte sind alle noch da.',
    intro: 'Mit einem Profil hast du überall dieselben Städte: am Handy bauen, am PC weiterspielen. Und du kannst Freunde finden und ihre Hauptstadt besuchen. Kostenlos, ohne E-Mail und ohne Passwort.', introB: 'Deine Städte auf diesem Gerät bleiben, wie sie sind.', anlegen: 'Profil anlegen', verbinden: 'Ich habe schon ein Profil', ds: 'Datenschutz', alt: 'Dieser Browser ist dafür leider zu alt. Nach einem Update klappt es. Deine Städte bleiben hier gespeichert.',
    nameL: 'Name im Tal', wuerfel: 'Vorschlag', alterL: 'Wie alt bist du?', a14: '14 oder älter', a13: 'Jünger', jung: 'Bitte frag zuerst deine Eltern. Du bekommst einen Namen aus Rosies Liste. In der Suche tauchst du nicht auf; Freunde fügst du mit einem Code hinzu.', zust: 'Ja, Fogwick darf meine Städte online aufheben.', zustE: 'Ja, meine Eltern sind einverstanden.', los: 'Profil anlegen', zurueck: 'Zurück', abbr: 'Abbrechen',
    codeT: 'Gerät verbinden', codeP: 'Gib den Code ein, den dein anderes Gerät zeigt.', codeWo: 'Den Code bekommst du am anderen Gerät: Profil → „Anderes Gerät verbinden“.', iph: 'iPhone: Spielst du über das Symbol am Home-Bildschirm? Dann öffne Fogwick dort und tippe den Code dort ein.', schlAuch: 'Ein Sicherungsschlüssel geht hier auch.', weiter: 'Weiter',
    ja1: 'Profil „{n}“ mit {s} online gesicherten Städten.', ja11: 'Profil „{n}“ mit einer online gesicherten Stadt.', ja10: 'Profil „{n}“, noch ohne Städte.', ja2: 'Alle Städte bleiben erhalten: die von hier und die von dort.', ja3: 'Dieses Gerät hat schon das Profil „{a}“. Beide werden zu einem, alle Städte ziehen mit.', jaF: 'Verbinde nur, wenn der Code von dir selbst kommt.', jaB: 'Verbinden', verbunden: 'Verbunden! Deine Städte kommen gleich.', angelegt: 'Willkommen, {n}! Deine Städte werden jetzt gesichert.',
    anderes: 'Anderes Gerät verbinden', geraete: 'Deine Geräte', handy: 'Handy', tablet: 'Tablet', pc: 'PC', amhandy: 'am Handy', amtablet: 'am Tablet', ampc: 'am PC', vomhandy: 'vom Handy', vomtablet: 'vom Tablet', vompc: 'vom PC', dies: 'dieses Gerät', abmelden: 'Abmelden', abmF: 'Wirklich? Nochmal tippen', abmL: 'Du bist nur auf diesem Gerät angemeldet. Ohne Sicherungsschlüssel kommst du danach nicht mehr an dein Profil.', abmOk: 'Gerät abgemeldet.', schl: 'Sicherungsschlüssel', profWeg: 'Profil löschen',
    qr1: 'Am anderen Gerät mit der Kamera scannen', qr2: 'oder dort eintippen: Profil → „Ich habe schon ein Profil“', gilt: 'Gilt noch {m} Minuten, für ein Gerät.', giltS: 'Gilt noch {m} Sekunden, für ein Gerät.', aus: 'Der Code ist abgelaufen.', neuC: 'Neuer Code', gibNie: 'Zeig den Code nur dir selbst: Wer ihn hat, sieht deine Städte.',
    sT: 'Sicherungsschlüssel', sP: 'Schreib ihn auf und heb ihn gut auf. Sind einmal alle deine Geräte weg, holst du damit deine Städte zurück. Niemand sonst kann ihn dir geben, auch wir nicht.', sNeu: 'Neuen Schlüssel machen', sNeuP: 'Der Sicherungsschlüssel wurde auf einem anderen Gerät gemacht und steht nur dort. Du kannst hier einen neuen machen, der alte gilt dann nicht mehr.', kop: 'Kopieren', kopOk: 'Kopiert', 
    wT: 'Profil löschen?', wP: 'Alle online gesicherten Städte, Kopien und verbundenen Geräte werden dort gelöscht. Die Städte auf diesem Gerät bleiben, wie sie sind.', wN: 'Achtung: {n} liegen nur online und wären dann weg: {l}', wN1: 'Achtung: Diese Stadt liegt nur online und wäre dann weg: {l}', wJa: 'Profil löschen', wJa2: 'Endgültig löschen? Nochmal tippen', wOk: 'Dein Online-Profil ist gelöscht. Deine Städte auf diesem Gerät sind noch da.',
    c_ok: 'Online gesichert', c_wartet: 'Wartet aufs Sichern', c_wahl: 'Bitte einen Stand wählen', c_aus: 'Nur auf diesem Gerät',
    wahlB: 'Zwei Stände – bitte wählen', neuB: 'Neuere Fassung – Fogwick neu laden', neuP: 'Auf deinem anderen Gerät läuft schon eine neuere Fassung von Fogwick. Lade das Spiel hier neu, dann kommt deine Stadt.', neuL: 'Neu laden', live: 'Eben noch {g} gespielt.',
    kT: 'Welcher Stand soll es sein?', kP: 'Du hast „{n}“ auf zwei Geräten weitergespielt. Such dir einen Stand aus. Der andere bleibt als Kopie online liegen.', nimm: 'Diesen nehmen', tag: 'Tag {d}', leute: '{p} Leute', kOk: 'Alles klar! Der andere Stand liegt als Kopie bereit.', kWeg: 'Der andere Stand hat sich gerade geändert. Schau bitte nochmal.', kNetz: 'Dafür braucht es kurz eine Verbindung. Es wurde nichts geändert.',
    jetzt: 'gerade eben', vMin: 'vor {n} Min.', vStd: 'vor {n} Std.', vTag: 'vor {n} Tagen', vTag1: 'gestern',
    i_ok: 'Diese Stadt ist online gesichert. Du kannst auf jedem deiner Geräte weiterspielen.', i_wartet: 'Diese Stadt ist auf diesem Gerät gespeichert und wird online gesichert, sobald es geht.', i_aus: 'Diese Stadt wurde online gelöscht und liegt nur noch auf diesem Gerät.', i_voll: 'Online ist gerade kein Platz mehr. Auf diesem Gerät ist alles sicher, wir versuchen es wieder.', i_viele: 'Dein Profil ist voll. Lösche online eine Stadt oder Kopie, die du nicht mehr brauchst.', i_gross: 'Diese Stadt ist zu groß zum Online-Sichern. Auf diesem Gerät bleibt sie gespeichert.', i_kaputt: 'Dieser Stand lässt sich nicht lesen und wird darum nicht hochgeladen. Er bleibt unverändert hier liegen.', wieder: 'Wieder online sichern', jetztS: 'Jetzt sichern',
    fr: 'Frühere Stände', frK: 'Als Kopie holen', frG: 'Sicherung auf diesem Gerät', frO: 'online', frN: 'Noch keine früheren Stände.', kopie: '{n} (Tag {d})', frOk: 'Als „{n}“ auf Platz {p} gelegt.', keinPlatz: 'Kein freier Platz. Lösche zuerst eine Stadt auf diesem Gerät – online bleibt sie erhalten.', krPlatz: 'Hier liegt schon eine Kreativstadt. Lösche sie zuerst auf diesem Gerät – online bleibt sie erhalten.', krDev: 'Die Kreativstadt lässt sich nur im Entwicklermodus öffnen.', voll: 'Der Speicher dieses Geräts ist voll. „{n}“ bleibt sicher online.', kaputt: '„{n}“ kam nicht heil an. Hier wurde nichts geändert, wir versuchen es wieder.', netz: 'Gerade keine Verbindung. Versuch es bitte später noch einmal.',
    nurOn: 'Nur online', hol: 'Holen', kr: 'Kreativ', kp: 'Kopie', holOk: '„{n}“ ist da!', standOk: '„{n}“ ist jetzt auf dem Stand {g} (Tag {d}).', lT: '„{n}“ online löschen?', lP: 'Diese Stadt liegt nur online ({i}). Danach ist sie mit allen früheren Ständen für immer weg.', lJa: 'Online löschen', lJa2: 'Für immer? Nochmal tippen', lOk: '„{n}“ wurde online gelöscht.',
    delOn: 'Online bleibt der Stand von Tag {d}. Du kannst die Stadt jederzeit zurückholen.', delOnW: 'Online liegt nur der ältere Stand von Tag {d}. Was danach kam, ist dann weg.', fcL: 'Dein Freundescode', fcP: 'Damit können dich Freunde bald hinzufügen. Er öffnet keine deiner Städte.', bildT: 'Such dir ein Bild aus', bildW: 'Bild wechseln', f_freund: 'Das ist ein Freundescode. Zum Verbinden brauchst du den Code aus „Anderes Gerät verbinden“.', krK: 'Kreativstadt', hierL: 'Löschen', linkP: 'Dieses Gerät hat schon ein Profil. Willst du beide zusammenlegen? Dann tippe den Code selbst ein.', jaZ: 'Zusammenlegen', jaZ2: 'Wirklich? Nochmal tippen', stattC: 'Code von dort eingeben',
    f_code: 'Dieser Code passt nicht oder ist abgelaufen.', f_bald: 'Das ging etwas zu schnell. Warte bitte ein paar Minuten.', f_name: 'Diesen Namen gibt es in Rosies Liste nicht.', f_geraete: 'An diesem Profil hängen schon zu viele Geräte. Melde zuerst eines ab.', f_alt: 'Dieser Browser ist dafür leider zu alt.', f_speicher: 'Der Speicher dieses Geräts ist voll.',
  },
  en: {
    gerS: 'Devices and backup', meineS: 'My towns',
    titel: 'Online profile', streif: 'Online profile', streifK: 'The same towns on phone and PC', allesOk: 'All towns are safe online', wartetN: 'Will be saved online as soon as possible', laedt: 'Looking after your towns …', wahlN: 'One town needs your choice', ohneNetz: 'No connection right now – everything stays saved here', abgem: 'This device has been signed out. All your towns are still here.',
    intro: 'With a profile you have the same towns everywhere: build on your phone, carry on at your PC. And you can find friends and visit their home towns. Free, no email, no password.', introB: 'The towns on this device stay just as they are.', anlegen: 'Create a profile', verbinden: 'I already have a profile', ds: 'Privacy', alt: 'Sadly this browser is too old for this. It will work after an update. Your towns stay saved here.',
    nameL: 'Your name in the valley', wuerfel: 'Suggest', alterL: 'How old are you?', a14: '14 or older', a13: 'Younger', jung: 'Please ask your parents first. You get a name from Rosie\'s list. You won\'t appear in the search; you add friends with a code.', zust: 'Yes, Fogwick may keep my towns online.', zustE: 'Yes, my parents agree.', los: 'Create profile', zurueck: 'Back', abbr: 'Cancel',
    codeT: 'Connect device', codeP: 'Enter the code your other device is showing.', codeWo: 'You find the code on your other device: Profile → “Connect another device”.', iph: 'iPhone: do you play from the Home Screen icon? Then open Fogwick there and type the code there.', schlAuch: 'A recovery key works here too.', weiter: 'Next',
    ja1: 'Profile “{n}” with {s} towns saved online.', ja11: 'Profile “{n}” with one town saved online.', ja10: 'Profile “{n}”, no towns yet.', ja2: 'Every town is kept: the ones here and the ones there.', ja3: 'This device already has the profile “{a}”. The two become one, and all towns come along.', jaF: 'Only connect if the code comes from you.', jaB: 'Connect', verbunden: 'Connected! Your towns are on their way.', angelegt: 'Welcome, {n}! Your towns are being saved now.',
    anderes: 'Connect another device', geraete: 'Your devices', handy: 'Phone', tablet: 'Tablet', pc: 'PC', amhandy: 'on the phone', amtablet: 'on the tablet', ampc: 'on the PC', vomhandy: 'from the phone', vomtablet: 'from the tablet', vompc: 'from the PC', dies: 'this device', abmelden: 'Sign out', abmF: 'Really? Tap again', abmL: 'This is your only signed-in device. Without the recovery key you won\'t get back to your profile.', abmOk: 'Device signed out.', schl: 'Recovery key', profWeg: 'Delete profile',
    qr1: 'Scan with the camera of your other device', qr2: 'or type it there: Profile → “I already have a profile”', gilt: 'Valid for {m} more minutes, for one device.', giltS: 'Valid for {m} more seconds, for one device.', aus: 'This code has expired.', neuC: 'New code', gibNie: 'Keep this code to yourself: whoever has it can see your towns.',
    sT: 'Recovery key', sP: 'Write it down and keep it safe. If you ever lose all your devices, it brings your towns back. Nobody else can give it to you, not even us.', sNeu: 'Make a new key', sNeuP: 'The recovery key was made on another device and is shown only there. You can make a new one here; the old one then stops working.', kop: 'Copy', kopOk: 'Copied',
    wT: 'Delete profile?', wP: 'All towns saved online, copies and connected devices are deleted there. The towns on this device stay just as they are.', wN: 'Careful: {n} are only online and would be gone: {l}', wN1: 'Careful: this town is only online and would be gone: {l}', wJa: 'Delete profile', wJa2: 'Delete for good? Tap again', wOk: 'Your online profile is deleted. Your towns on this device are still here.',
    c_ok: 'Saved online', c_wartet: 'Waiting to be saved', c_wahl: 'Please choose a save', c_aus: 'Only on this device',
    wahlB: 'Two saves – please choose', neuB: 'Newer version – reload Fogwick', neuP: 'Your other device already runs a newer version of Fogwick. Reload the game here and your town will arrive.', neuL: 'Reload', live: 'Played {g} just now.',
    kT: 'Which save would you like?', kP: 'You kept playing “{n}” on two devices. Pick one. The other stays online as a copy.', nimm: 'Take this one', tag: 'Day {d}', leute: '{p} residents', kOk: 'All set! The other save is kept as a copy.', kWeg: 'The other save has just changed. Please have another look.', kNetz: 'This needs a connection for a moment. Nothing was changed.',
    jetzt: 'just now', vMin: '{n} min ago', vStd: '{n} h ago', vTag: '{n} days ago', vTag1: 'yesterday',
    i_ok: 'This town is saved online. You can carry on from any of your devices.', i_wartet: 'This town is saved on this device and will be saved online as soon as possible.', i_aus: 'This town was deleted online and is only on this device now.', i_voll: 'There is no room online right now. Everything is safe on this device, and we\'ll try again.', i_viele: 'Your profile is full. Delete a town or copy online that you no longer need.', i_gross: 'This town is too big to be saved online. It stays saved on this device.', i_kaputt: 'This save can\'t be read, so it isn\'t uploaded. It stays here untouched.', wieder: 'Save online again', jetztS: 'Save now',
    fr: 'Earlier saves', frK: 'Get as a copy', frG: 'Backup on this device', frO: 'online', frN: 'No earlier saves yet.', kopie: '{n} (day {d})', frOk: 'Placed on plot {p} as “{n}”.', keinPlatz: 'No empty plot. Delete a town on this device first – it stays online.', krPlatz: 'There already is a creative town here. Delete it on this device first – it stays online.', krDev: 'The creative town only opens in developer mode.', voll: 'This device\'s storage is full. “{n}” stays safe online.', kaputt: '“{n}” didn\'t arrive in one piece. Nothing was changed here, and we\'ll try again.', netz: 'No connection right now. Please try again later.',
    nurOn: 'Online only', hol: 'Get', kr: 'Creative', kp: 'Copy', holOk: '“{n}” is here!', standOk: '“{n}” now matches the save {g} (day {d}).', lT: 'Delete “{n}” online?', lP: 'This town is only online ({i}). After that it is gone for good, with all earlier saves.', lJa: 'Delete online', lJa2: 'For good? Tap again', lOk: '“{n}” was deleted online.',
    delOn: 'The save from day {d} stays online. You can bring the town back any time.', delOnW: 'Online there is only the older save from day {d}. Anything after that would be gone.', fcL: 'Your friend code', fcP: 'Friends will soon be able to add you with it. It doesn\'t open any of your towns.', bildT: 'Pick a picture', bildW: 'Change picture', f_freund: 'That is a friend code. To connect, use the code from “Connect another device”.', krK: 'Creative town', hierL: 'Delete', linkP: 'This device already has a profile. Want to merge the two? Then type the code yourself.', jaZ: 'Merge', jaZ2: 'Really? Tap again', stattC: 'Enter a code instead',
    f_code: 'This code doesn\'t fit or has expired.', f_bald: 'That was a little too fast. Please wait a few minutes.', f_name: 'That name isn\'t on Rosie\'s list.', f_geraete: 'This profile already has too many devices. Sign one out first.', f_alt: 'Sadly this browser is too old for this.', f_speicher: 'This device\'s storage is full.',
  },
};
const T = (k, o) => { const s = (TX[M.lang()] || TX.en)[k]; return o ? fill(s == null ? k : s, o) : s == null ? k : s; };
const fehler = r => T(TX.de['f_' + r.err] ? 'f_' + r.err : 'netz');
const vor = s => s < 90 ? T('jetzt') : s < 3600 ? T('vMin', { n: Math.round(s / 60) }) : s < 86400 ? T('vStd', { n: Math.round(s / 3600) }) : s < 172800 ? T('vTag1') : T('vTag', { n: Math.floor(s / 86400) });
const infoVon = (k, trenn) => [T('tag', { d: (k.day | 0) + 1 }), T('leute', { p: k.pop | 0 })].join(trenn || ', ');
const NAMEN = { de: ['Nebelfuchs', 'Mondeule', 'Waldkauz', 'Laternenkater', 'Moosigel', 'Sternhase', 'Bachotter', 'Tannenmaus', 'Herbstdachs', 'Wolkenschaf'], en: ['Fog Fox', 'Moon Owl', 'Wood Owl', 'Lantern Cat', 'Moss Hedgehog', 'Star Hare', 'Brook Otter', 'Pine Mouse', 'Autumn Badger', 'Cloud Sheep'] };   // wie in schema.sql
const vorschlag = () => { const a = NAMEN[M.lang()] || NAMEN.en, z = crypto.getRandomValues(new Uint32Array(2)); return a[z[0] % a.length] + ' ' + (z[1] % 99 + 1); };

// ---------- Gezeichnete Wolken ----------
const WOLKE = ['.....dddd.......', '....dwwwwd.dd...', '...dwwwwwwdwwd..', '.dddwwwwwwwwwwd.', 'dwwwwwwwwwwwwwwd', 'dwwwwwwwwwwwwwwd', 'dwwwwwwwwwwwwwwd', 'dwwwwwwwwwwwwwwd', 'dssssssssssssssd', '.dssssssssssssd.', '..dddddddddddd..', '................'];
const ZEICHEN = {
  ok: ['..........gg....', '.........ggg....', '....gg..ggg.....', '....ggggg.......', '.....ggg........', '......g.........'],
  wartet: ['................', '................', '...bb..bb..bb...', '...bb..bb..bb...', '................', '................'],
  wahl: ['.......rr.......', '.......rr.......', '.......rr.......', '.......rr.......', '................', '.......rr.......', '.......rr.......'],
  aus: ['....rr....rr....', '.....rr..rr.....', '......rrrr......', '......rrrr......', '.....rr..rr.....', '....rr....rr....'],
  leer: ['................'],
};
const bild = {};
function wolke(z) { if (!bild[z]) { const c = MH.u.bitmap(WOLKE, { d: '#4a5f86', w: '#fdfaf0', s: '#c3d3ea' }), g = c.getContext('2d'); g.drawImage(MH.u.bitmap(ZEICHEN[z], { g: '#2f8a35', b: '#c07a1c', r: '#c23a26' }), 0, z === 'wahl' ? 2 : 3); bild[z] = c.toDataURL(); } return '<img class="wk" alt="" src="' + bild[z] + '">'; }

// ---------- Profilbild: gezeichnete Porträts des Spiels. Gespeichert wird nur die Nummer: Reihenfolge nie ändern, Neues nur hinten anhängen ----------
const BILDER = ['baeuerin', 'popper', 'kellnerin', 'jogger', 'punk', 'gothic', 'bauer', 'aerobic', 'rocker', 'oma', 'polizistin', 'gothic2'], porU = {};
const portrait = n => { n = BILDER[n] ? n : 0; if (!porU[n]) try { porU[n] = PEOPLEART.portrait(PEOPLEART.preset(BILDER[n]), 'happy', 48).toDataURL(); } catch (e) { return ''; } return '<img class="onpor" alt="" src="' + porU[n] + '">'; };
const fcSchoen = c => c ? 'FOG-' + c.slice(0, 4) + '-' + c.slice(4) : '';

// ---------- QR-Code (eigener Code: Byte-Modus, Fehlerstufe M, Version 1–6) ----------
function qr(text) {
  const by = Array.from(new TextEncoder().encode(text)), EC = [0, 10, 16, 26, 18, 24, 16], BL = [0, [16], [28], [44], [32, 32], [43, 43], [27, 27, 27, 27]];
  let v = 1; while (v < 7 && BL[v].reduce((a, b) => a + b) - 2 < by.length) v++; if (v > 6) return null;
  const cap = BL[v].reduce((a, b) => a + b), bits = []; const put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >> i & 1); };
  put(4, 4); put(by.length, 8); by.forEach(b => put(b, 8)); for (let i = 0; i < 4 && bits.length < cap * 8; i++) bits.push(0); while (bits.length % 8) bits.push(0);
  const da = []; for (let i = 0; i < bits.length; i += 8) da.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let p = 0; da.length < cap; p ^= 1) da.push(p ? 17 : 236);
  const ex = [], lo = []; for (let i = 0, x = 1; i < 255; i++) { ex[i] = x; lo[x] = i; x <<= 1; if (x > 255) x ^= 285; } const mul = (a, b) => a && b ? ex[(lo[a] + lo[b]) % 255] : 0;
  let gen = [1]; for (let i = 0; i < EC[v]; i++) { const n = new Array(gen.length + 1).fill(0); gen.forEach((c, j) => { n[j] ^= c; n[j + 1] ^= mul(c, ex[i]); }); gen = n; }
  const D = [], E = []; let o = 0; for (const l of BL[v]) { const d = da.slice(o, o + l), r = d.concat(new Array(EC[v]).fill(0)); o += l; for (let i = 0; i < l; i++) { const f = r[i]; if (f) gen.forEach((c, j) => { r[i + j] ^= mul(c, f); }); } D.push(d); E.push(r.slice(l)); }
  const alle = []; for (const Q of [D, E]) for (let i = 0; i < Q[0].length; i++) for (const b of Q) alle.push(b[i]);
  const N = 17 + 4 * v, m = Array.from({ length: N }, () => new Array(N).fill(0)), fest = m.map(r => r.slice()); const set = (x, y, w) => { if (x >= 0 && y >= 0 && x < N && y < N) { m[y][x] = w ? 1 : 0; fest[y][x] = 1; } };
  for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4); }
  for (let i = 8; i < N - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
  if (v > 1) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(N - 7 + x, N - 7 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  const format = (M_, k) => { let d = k << 10; for (let i = 14; i >= 10; i--) if (d >> i & 1) d ^= 0x537 << (i - 10); const f = (k << 10 | d) ^ 0x5412, b = i => f >> i & 1;   // Fehlerstufe M = 00
    for (let i = 0; i < 6; i++) M_(8, i, b(i)); M_(8, 7, b(6)); M_(8, 8, b(7)); M_(7, 8, b(8)); for (let i = 9; i < 15; i++) M_(14 - i, 8, b(i)); for (let i = 0; i < 8; i++) M_(N - 1 - i, 8, b(i)); for (let i = 8; i < 15; i++) M_(8, N - 15 + i, b(i)); M_(8, N - 8, 1); };
  format(set, 0);
  let i = 0; for (let x = N - 1, up = 1; x > 0; x -= 2, up ^= 1) { if (x === 6) x--; for (let s = 0; s < N; s++) for (const c of [x, x - 1]) { const y = up ? N - 1 - s : s; if (!fest[y][c]) { m[y][c] = i < alle.length * 8 ? alle[i >> 3] >> (7 - (i & 7)) & 1 : 0; i++; } } }
  const MK = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => ((y >> 1) + Math.floor(x / 3)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  let best = null, bw = 1e9; MK.forEach((f, k) => { const c = m.map((r, y) => r.map((w, x) => fest[y][x] ? w : w ^ (f(x, y) ? 0 : 1))); format((x, y, w) => { c[y][x] = w; }, k);
    let w = 0, dunkel = 0; for (let y = 0; y < N; y++) for (const q of [0, 1]) { let l = 0, a = -1; for (let x = 0; x < N; x++) { const p = q ? c[x][y] : c[y][x]; if (!q) dunkel += p; if (p === a) { l++; if (l === 5) w += 3; else if (l > 5) w++; } else { a = p; l = 1; } } }
    for (let y = 1; y < N; y++) for (let x = 1; x < N; x++) if (c[y][x] === c[y - 1][x] && c[y][x] === c[y][x - 1] && c[y][x] === c[y - 1][x - 1]) w += 3; w += Math.floor(Math.abs(dunkel / N / N - 0.5) * 20) * 10; if (w < bw) { bw = w; best = c; } });
  return best;
}
function qrMal(c, text) { const m = qr(text); if (!m) { c.hidden = true; return; } const N = m.length + 8, k = Math.max(3, Math.floor(200 / N)); c.width = c.height = N * k; const g = c.getContext('2d'); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, N * k, N * k); g.fillStyle = '#24160c'; m.forEach((r, y) => r.forEach((w, x) => { if (w) g.fillRect((x + 4) * k, (y + 4) * k, k, k); })); }

// ---------- Sicherung auf dem Gerät (IndexedDB): Pflicht, bevor ein belegter Platz einen neuen Stand bekommt ----------
const DB = () => new Promise((ok, no) => { const r = indexedDB.open('fogwick_sicher', 1); r.onupgradeneeded = () => { r.result.createObjectStore('staende', { keyPath: 'nr', autoIncrement: true }); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blockiert')); });
const auf = (db, art, fn) => new Promise((ok, no) => { const t = db.transaction('staende', art), q = fn(t.objectStore('staende')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); });
const sicher = {
  async alle() { try { const db = await DB(); try { return (await auf(db, 'readonly', s => s.getAll())) || []; } finally { db.close(); } } catch (e) { return []; } },
  async lege(id, name, raw, kopf) {   // true erst nach Gegenlesen
    try { const db = await DB(); try { const n = await auf(db, 'readwrite', s => s.add({ id, name, raw, kopf, t: Date.now() })), z = await auf(db, 'readonly', s => s.get(n)); if (!z || z.raw !== raw) return false;
      const a = (await auf(db, 'readonly', s => s.getAll())).sort((x, y) => y.nr - x.nr), w = a.filter((x, i) => a.filter(y => y.id === x.id).indexOf(x) >= 3 || i >= 16); if (w.length) await auf(db, 'readwrite', s => { w.forEach(x => s.delete(x.nr)); }); return true; } finally { db.close(); } } catch (e) { return false; }
  },
};

// ---------- Zustand ----------
let STAND = null, standT = 0, laeuft = false, nochmal = false, halt = false, netz = true, tm = 0, meldung = '', vollT = 0;
const keys = () => { const a = []; for (let n = 1; n <= NS; n++) a.push(M.sKey(n)); a.push(F.KREA); return a.filter(k => F.lies(k)); };
const online = id => (STAND && STAND.staedte.find(s => s.id === id)) || null;
const hierIds = () => { const a = F.stAlle(); return Object.keys(a).filter(k => F.lies(k)).map(k => a[k].id); };
const nurOnline = () => { if (!STAND || !F.P()) return []; const h = hierIds(); return STAND.staedte.filter(s => !h.includes(s.id)); };
function zustand(key) {
  const e = F.st(key), raw = F.lies(key); if (!raw) return ''; if (!e) return 'wartet'; if (e.konf) return 'wahl'; if (e.aus) return 'aus';
  return e.v && e.q === F.kurz(raw) ? 'ok' : 'wartet';
}
function bald(ms) { clearTimeout(tm); tm = setTimeout(() => abgleich(), ms); }

// Stand in einen Platz schreiben. alt = was jetzt dort liegen muss (null = Platz muss frei sein). Antwort '' = geschrieben, sonst der Grund
async function schreibe(key, raw, alt, was) {
  const passt = () => halt || M.beschaeftigt() ? 'spaeter' : (F.lies(key) || null) !== alt || (!alt && key === M.sKey(1) && F.lies('misthollow85_v1')) ? 'anders' : '';
  if (passt()) return passt(); if ((await F.offen()).includes(key)) return 'spaeter';
  if (alt && !(await sicher.lege(was.id, was.name, alt, was.kopf))) return 'speicher';
  if (passt()) return passt();   // ab hier läuft nichts mehr dazwischen
  if (!F.schreib(key, raw)) { if (alt) { if (F.lies(key) !== alt) F.schreib(key, alt); } else F.weg(key); return 'voll'; }
  return '';
}
async function hole(id, version) { const p = F.P(); return p ? F.arbeit('holen', { args: { p_key: p.k, p_id: id, p_version: version || null } }) : { err: 'schluessel' }; }
const eintrag = (id, r) => ({ id, v: r.version, sha: r.sha, tag: r.kopf.day, q: F.kurz(r.raw), nm: r.name, fb: r.farbe, vs: [], h: Date.now(), t: Date.now() });   // h = geholt: ein Tab, der die Stadt noch offen hat, erkennt daran den Wechsel
function metaSetz(key, name, farbe) { const n = key === F.KREA ? 0 : [1, 2, 3, 4].find(i => M.sKey(i) === key); if (n) { M.setMeta(n, { name: String(name).slice(0, 20), c: farbe % M.COLS.length }); M.neu(n); } return n; }
function albumFrei(key, id) { try { const a = F.jl('fogwick_online_alb', {}); if (a[key] !== id) F.weg('fogwick_album_meta:' + key); } catch (e) { /* egal */ } }   // Fotos der vorher hier gelöschten Stadt nicht mitzeigen

// Eine Stadt von online in einen freien Platz. leise = beim Abgleich von selbst
async function inPlatz(s, version, leise, kopieName) {
  let key; if (s.sorte === 'kreativ') { if (!M.kreaOk()) return { err: 'krDev' }; if (F.lies(F.KREA)) return { err: 'krPlatz' }; key = F.KREA; } else { const n = M.firstEmpty(); if (!n) return { err: 'keinPlatz' }; key = M.sKey(n); }
  if (F.neuer(version ? null : s.kopf)) return { err: 'neuP' };
  const r = await hole(s.id, version); if (!r.ok) return { err: r.err === 'kaputt' ? 'kaputt' : 'netz' }; if (F.neuer(r.kopf)) return { err: 'neuP' };
  const w = await schreibe(key, r.raw, null); if (w) return { err: w };
  if (kopieName) F.stSetz(key, { id: F.kennung(), v: 0, tag: r.kopf.day }); else { F.wegSetz(s.id, false); F.stSetz(key, eintrag(s.id, r)); }
  albumFrei(key, s.id); return { ok: 1, n: metaSetz(key, kopieName || r.name, r.farbe) };
}

// ---------- Abgleich ----------
async function abgleich() {
  clearTimeout(tm); if (!F.P() || !F.kann || halt) return; if (document.hidden && Date.now() - standT < 600000) { bald(60000); return; }   /* Tab im Hintergrund: Ruhe */ if (laeuft) { nochmal = true; return; }
  laeuft = true; malen(); let warte = 0;
  try { warte = await F.allein(runde) || 0; } catch (e) { console.warn('Online', e); warte = 60000; }
  laeuft = false; malen();
  if (nochmal) { nochmal = false; bald(400); } else if (F.P() && !halt) bald(warte || 60000);   // im Menü jede Minute kurz nachsehen
}
async function frisch() { const p = F.P(); if (!p) return false; const r = await F.rpc('fw_stand', { p_key: p.k }); if (!r.ok) { if (r.err === 'schluessel') { F.abgemeldet(); STAND = null; M.refreshSave(); } else netz = r.err !== 'netz' && netz; if (r.err === 'netz') netz = false; return false; } netz = true; STAND = r; standT = Date.now(); if (r.name !== p.name || r.bild !== p.bild || r.freundcode !== p.fc) { p.name = r.name; p.bild = r.bild; p.fc = r.freundcode; F.schreib(F.K_P, JSON.stringify(p)); } return true; }
async function runde() {
  const a = F.stAlle(); for (const k in a) if (!F.lies(k)) F.stSetz(k, null);   // Platz leer: Merkzettel weg
  if (!await frisch()) return 20000;
  malen(); let neu = false, spaeter = 0; const offen = await F.offen();
  for (const key of keys()) {
    if (halt || !F.P()) return; if (offen.includes(key)) continue;   // läuft gerade in einem anderen Fenster, das sichert selbst
    const raw = F.lies(key); let e = F.st(key); if (e && e.id && STAND.weg.includes(e.id)) { if (!e.aus) { e.aus = 1; delete e.konf; F.stSetz(key, e); } continue; }
    let s = e && e.id && online(e.id);
    if (s) {
      if (s.version !== e.v && (e.vs || []).includes(s.sha)) { e.v = s.version; e.sha = s.sha; e.tag = s.kopf.day; e.nm = s.name; e.fb = s.farbe; delete e.konf; F.stSetz(key, e); }   // eigener Versuch, dessen Antwort verloren ging
      const h = (await F.arbeit('sha', { raw })).sha; if (!h) return 60000; e = F.st(key); if (!e) continue;
      if (h === s.sha || (s.version === e.v && h === e.sha)) { delete e.fremd; delete e.kid; Object.assign(e, { v: s.version, sha: h, q: F.kurz(raw), vs: [], tag: s.kopf.day }); delete e.konf; delete e.neu; delete e.grund; F.stSetz(key, e); name(key, e, s); continue; }
      if (s.version !== e.v) {
        if (h === e.sha) { if (await nachziehen(key, raw, e, s)) neu = true; continue; }   // hier unverändert, dort weitergespielt
        e.konf = s.version; F.stSetz(key, e); continue;   // beide weitergespielt: Spieler fragen
      }
      if (e.fremd) { e.konf = s.version; F.stSetz(key, e); continue; }   // ein offener Tab hat über einen geholten Stand gespeichert: beide Stände gibt es, der Spieler wählt
      if (e.konf) { delete e.konf; F.stSetz(key, e); }
    } else if (e && e.v) { e.v = 0; e.sha = ''; e.vs = []; delete e.konf; delete e.aus; F.stSetz(key, e); }   // online (noch) unbekannt, z. B. neues Profil
    const r = await F.hoch(key); if (r.ok) neu = true; else if (r.err === 'netz') { netz = false; spaeter = 20000; } else if (r.err === 'schluessel') { STAND = null; return; } else if (r.err === 'id' || r.err === 'andere') { neu = true; spaeter = 2000; } else if (r.err === 'bald') spaeter = Math.min(600000, (r.warte || 60) * 1000);
    malen();
  }
  if (neu && !await frisch()) return 20000;
  if (halt || !netz) return spaeter;
  // Städte, die es hier noch nicht gibt, in freie Plätze holen (Kopien und hier gelöschte nur auf Wunsch)
  for (const s of nurOnline()) {
    if (halt) return; if (s.archiv || F.wegListe().includes(s.id) || Date.now() < vollT) continue; if (s.sorte === 'kreativ' ? !M.kreaOk() || F.lies(F.KREA) : !M.firstEmpty()) continue;
    const r = await inPlatz(s, null, true); if (r.ok) { meldung = T('holOk', { n: s.name }); zeig(); M.refreshSave(); malen(true); } else if (r.err === 'voll') { vollT = Date.now() + 600000; meldung = T('voll', { n: s.name }); zeig(); } else if (r.err === 'spaeter') spaeter = 4000; else if (r.err === 'kaputt') { meldung = T('kaputt', { n: s.name }); zeig(); spaeter = 60000; }
  }
  return spaeter;
}
async function nachziehen(key, raw, e, s) {
  if (F.neuer(s.kopf)) { if (!e.neu) { e.neu = 1; F.stSetz(key, e); } return false; }
  const r = await hole(s.id); if (!r.ok) { if (r.err === 'kaputt') { meldung = T('kaputt', { n: s.name }); zeig(); } return false; } if (F.neuer(r.kopf)) return false;
  const w = await schreibe(key, r.raw, raw, { id: s.id, name: s.name, kopf: { day: e.tag | 0, pop: popVon(raw) } });
  if (w === 'voll' || w === 'speicher') { meldung = T('voll', { n: s.name }); zeig(); } if (w === 'spaeter') bald(4000); if (w) return false;
  F.stSetz(key, eintrag(s.id, r)); metaSetz(key, r.name, r.farbe); meldung = T('standOk', { n: r.name, g: T('vom' + s.art), d: r.kopf.day + 1 }); zeig(); M.refreshSave(); malen(true); return true;
}
const popVon = raw => { try { const k = window.FWSPEICHER && FWSPEICHER.kopf(raw); return k ? k.pop | 0 : JSON.parse(raw).people.length; } catch (e) { return 0; } };
function name(key, e, s) {   // Name und Farbe: wer zuletzt geändert hat, gewinnt
  if (key === F.KREA) return; const m = F.meta(key);
  if (e.nm != null && (m.name !== e.nm || m.c !== e.fb)) { F.rpc('fw_name', { p_key: F.P().k, p_id: e.id, p_name: m.name, p_farbe: m.c }).then(r => { if (r.ok) { const x = F.st(key); if (x && x.id === e.id) { x.nm = m.name; x.fb = m.c; F.stSetz(key, x); } s.name = m.name; s.farbe = m.c; } }); return; }
  if (s.name !== m.name || s.farbe !== m.c) { metaSetz(key, s.name, s.farbe); M.neu(0); } e.nm = s.name; e.fb = s.farbe; F.stSetz(key, e);
}

// ---------- Wahl bei zwei Ständen ----------
async function waehle(key, dort, version) {
  const p = F.P(), e = F.st(key), raw = F.lies(key); if (!p || !e || !raw) return 'netz'; const m = F.meta(key), s = online(e.id), titel = art => (m.name.slice(0, 11) + ' (' + T(art) + ')').slice(0, 20);
  if (!s || s.version !== version) return 'kWeg';
  if (!dort) { const r = await F.hoch(key, { trotz: version, kopie: titel(s.art) }); return r.ok || r.gleich ? '' : r.err === 'andere' ? 'kWeg' : r.err === 'viele' ? 'i_viele' : r.err === 'voll' ? 'i_voll' : 'kNetz'; }
  if (F.neuer(s.kopf)) return 'neuP';
  // Zuerst den hiesigen Stand online als Kopie ablegen, dann erst den anderen holen. Klappt etwas nicht, bleibt alles, wie es war.
  const pk = await F.arbeit('packen', { raw }); if (!pk.sha) return 'i_kaputt';
  if (!STAND.staedte.some(x => x.archiv && x.sha === pk.sha)) {
    if (!e.kid || e.kid.sha !== pk.sha) { e.kid = { sha: pk.sha, id: F.kennung() }; if (!F.stSetz(key, e)) return 'f_speicher'; }   // Kennung der Kopie vorher merken: nach einem Abbruch entsteht keine zweite
    const r = await F.arbeit('senden', { raw, sha: pk.sha, args: { p_key: p.k, p_id: e.kid.id, p_name: titel(F.art), p_farbe: m.c, p_sorte: key === F.KREA ? 'kreativ' : 'stadt', p_archiv: true, p_basis: 0, p_bekannt: [], p_trotz: null, p_kopie: null } });
    if (!r.ok) return r.err === 'viele' ? 'i_viele' : r.err === 'voll' ? 'i_voll' : 'kNetz';
  }
  const r = await hole(s.id); if (!r.ok) return 'kNetz'; if (F.neuer(r.kopf)) return 'neuP';
  const w = await schreibe(key, r.raw, raw, { id: s.id, name: m.name, kopf: pk.kopf }); if (w) return w === 'voll' || w === 'speicher' ? 'f_speicher' : 'kNetz';
  F.stSetz(key, eintrag(s.id, r)); metaSetz(key, r.name, r.farbe); return '';
}

// ==================== Anzeige ====================
const ico = n => '<i data-ico="' + n + '"></i>', knopf = (a, t, i, k, x) => '<button class="mbtn' + (k ? ' ' + k : '') + '" type="button" data-o="' + a + '"' + (x || '') + '>' + (i ? ico(i) : '') + '<span>' + esc(t) + '</span></button>';
const keyVon = n => n ? M.sKey(n) : F.KREA, nVon = key => key === F.KREA ? 0 : [1, 2, 3, 4].find(n => M.sKey(n) === key);
function zeig() { if (!meldung) return; const m = meldung; meldung = ''; M.say(m); }
let bildV = '', hin = { t: '', at: 0 };
function malen(mitListe) {   // Städte-Fenster nur neu zeichnen, wenn sich wirklich etwas geändert hat (kein Flackern, Fokus bleibt)
  if (M.ist('pCities')) { const v = zeichen(); if (mitListe || v !== bildV) { const h = $('citiesHint'), t = h.classList.contains('say') ? h.textContent : ''; if (t !== hin.t) hin = { t, at: Date.now() }; M.renderCities(); if (t && Date.now() - hin.at < 8000) { h.textContent = t; h.classList.add('say'); } } }
  if (M.ist('pOn') && sicht === 'profil') profil(true);
  punkt();
}
const zeichen = () => JSON.stringify([F.stAlle(), !!F.P(), netz, laeuft, STAND && STAND.staedte.map(s => [s.id, s.version, s.name, s.archiv, !s.ich && s.vor < 600]), keys(), F.lies('fogwick_online_ab')]);
function punkt() { const b = $('bCities'); if (b) b.classList.toggle('onruf', !!F.P() && Object.values(F.stAlle()).some(e => e.konf)); }
function lage() { if (!F.P()) return ['wartet', '']; const z = keys().map(zustand); return z.includes('wahl') ? ['wahl', T('wahlN')] : !netz ? ['wartet', T('ohneNetz')] : laeuft && !STAND ? ['wartet', T('laedt')] : z.includes('wartet') ? ['wartet', T(laeuft ? 'laedt' : 'wartetN')] : ['ok', T('allesOk')]; }

const API = window.ONLINE = {
  an: () => F.an(), profil: () => TAT.profil(), findW(w) { if (NEU) { NEU.find = w; sichten.neu(); } }, frisch() { profV = ''; malen(true); }, /* 40-FREUNDE: nach neuen Freunde-Daten Städte-Liste und Profil nachziehen */
  // Haken aus renderCities: [Wolke, Zusatz-Zeile]
  karte(n) {
    if (!F.an() || !F.P()) return ['', '']; const key = keyVon(n), z = zustand(key), e = F.st(key) || {}, s = e.id && online(e.id); let u = '';
    if (z === 'wahl') u = knopf('wahl', T('wahlB'), '', 'warn onz'); else if (e.neu) u = knopf('neuere', T('neuB'), '', 'onz');
    else if (s && !s.ich && s.version > 1 && s.vor + (Date.now() - standT) / 1000 < 600) u = '<small class="onlive">' + esc(T('live', { g: T('am' + s.art) })) + '</small>';
    if (!u && window.FREUNDE) u = FREUNDE.haupt(key); /* 41-PROFIL: Hauptstadt */
    return ['<button class="tcloud" type="button" data-o="stadt" title="' + esc(T('c_' + z)) + '" aria-label="' + esc(T('c_' + z)) + '">' + wolke(z) + '</button>', u];
  },
  unten() {
    bildV = zeichen(); const o = $('onOben'), u = $('onUnten'); if (!F.an()) { o.innerHTML = u.innerHTML = ''; return; } const p = F.P(), L = lage(), ab = !p && F.lies('fogwick_online_ab');
    M.flick(o, '<button class="onstreif" type="button" data-o="profil">' + (p ? portrait(p.bild) : wolke('leer')) + '<span><b>' + esc(p ? p.name : T('streif')) + '</b><small>' + esc(p ? L[1] : ab ? T('abgem') : T('streifK')) + '</small></span>' + (p ? wolke(L[0]) : '') + ico('cont') + '</button>');
    let h = ''; const kz = p && F.lies(F.KREA) && zustand(F.KREA); if (kz === 'wahl' && M.kreaOk()) h += '<div class="tcard onl" data-n="0">' + knopf('wahl', T('krK') + ': ' + T('wahlB'), '', 'warn onz') + '</div>';
    const l = nurOnline(); if (l.length) h += '<h3 class="onh">' + wolke('ok') + esc(T('nurOn')) + '</h3>';
    for (const s of l) h += '<div class="tcard onl" data-id="' + esc(s.id) + '" style="--tc:' + M.COLS[s.farbe % M.COLS.length] + '"><img class="thouse" alt="" src="' + M.houseURL(M.COLS[s.farbe % M.COLS.length]) + '"><div class="tinfo"><b>' + esc(s.name) + '</b><small>' + (s.sorte === 'kreativ' ? '<em>' + esc(T('kr')) + '</em> ' : '') + (s.archiv ? '<em>' + esc(T('kp')) + '</em> ' : '') + '<span>' + esc(infoVon(s.kopf, ' · ')) + '</span></small><small>' + esc(T(s.art) + ', ' + vor(s.vor + (Date.now() - standT) / 1000)) + '</small></div><div class="tact">' + knopf('hol', T('hol'), 'cont', 'pri') + '<button class="chip" type="button" data-o="loesch" title="' + esc(T('lJa')) + '" aria-label="' + esc(T('lJa')) + '">' + ico('bin') + '</button></div></div>';
    M.flick(u, h ? '<div class="tlist">' + h + '</div>' : ''); /* 40-FREUNDE: Knöpfe bleiben stehen */
  },
  auf() { if (F.P() && Date.now() - standT > 20000) bald(50); },
  geloescht(key) { const e = F.st(key); if (e && e.id) { F.wegSetz(e.id, true); const a = F.jl('fogwick_online_alb', {}); a[key] = e.id; F.schreib('fogwick_online_alb', JSON.stringify(a)); } F.stSetz(key, null); bald(1500); },
  loeschText(n, el) { const key = keyVon(n), e = F.st(key), z = F.P() && zustand(key); if (!e || !e.v || (z !== 'ok' && z !== 'wartet' && z !== 'wahl')) return; const s = online(e.id), t = (s ? s.kopf.day : e.tag) + 1; el.textContent = T(z === 'ok' ? 'delOn' : 'delOnW', { d: t }); return T('hierL'); },
  kreaText() { if (!F.an() || !F.P() || !F.lies(F.KREA)) return ''; return ' ' + T('c_' + zustand(F.KREA)) + '.'; },
  los() { halt = true; clearTimeout(tm); },
  heim() { halt = false; punkt(); bald(300); },
  bald, sprache() { if (M.ist('pOn')) sichten[sicht] && sichten[sicht](); },
  start() { const c = LINK; LINK = ''; M.refreshSave(); punkt(); if (c) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* egal */ } M.open('pOn'); CODE = F.P() ? '' : c.replace(/^(.{4})-?(.{4})$/, '$1-$2'); zu('verb'); if (F.P()) sag(T('linkP')); }   /* hat das Gerät schon ein Profil, wird nie per Link zusammengelegt: Code selbst tippen */ if (F.P()) bald(c ? 4000 : 500); else if (F.lies('fogwick_online_ab')) punkt(); },
  get stand() { return STAND; }, get laeuft() { return laeuft; }, abgleich, zustand, qr, sicher,   // für Prüfskripte
};

// ---------- Profil-Fenster (eine Tafel, mehrere Ansichten) ----------
let HER = false, sicht = 'start', CODE = '', ARG = null, uhr = 0, jung = null, fokusT = 0, NEU = null;
const inh = $('onInhalt'), titel = t => { $('hOn').textContent = t; }, hinw = t => '<p class="note">' + esc(t) + '</p>';
function zu(s, arg) { sicht = s; ARG = arg === undefined ? ARG : arg; clearInterval(uhr); if (!M.ist('pOn')) { HER = M.ist('pCities'); M.open('pOn'); } $('pOn').dataset.back = HER || /^(stadt|wahl|onweg|neuere)$/.test(s) ? 'pCities' : ''; /* 41-PROFIL: Schließen führt dorthin, woher man kam */ sichten[s](); $('pOn').scrollTop = 0; }
function setze(h) { inh.innerHTML = h; M.paintIcons(inh); }
const sag = (t, gut) => { const e = inh.querySelector('.onmeld'); if (e) { e.textContent = t; e.hidden = !t; e.classList.toggle('gut', !!gut); e.scrollIntoView({ block: 'nearest' }); } };
const MELD = '<p class="onmeld" role="status" hidden></p>', DS = () => '<a class="onds" href="datenschutz.html?lang=' + M.lang() + '" target="_blank" rel="noopener">' + esc(T('ds')) + '</a>';
const kann = () => { if (F.kann) return true; titel(T('titel')); setze(hinw(T('alt'))); return false; };
const sichten = {
  start() { titel(T('titel')); if (!kann()) return; setze((F.lies('fogwick_online_ab') ? '<p class="onmeld gut">' + esc(T('abgem')) + '</p>' : '') + hinw(T('intro')) + hinw(T('introB')) + '<div class="onk">' + knopf('zneu', T('anlegen'), 'plus', 'pri') + knopf('zverb', T('verbinden'), 'house') + '</div>' + DS()); },
  neu() {
    titel(T('anlegen')); if (!NEU) NEU = { name: vorschlag(), zu: false, find: null, bild: crypto.getRandomValues(new Uint8Array(1))[0] % BILDER.length };
    setze('<label class="onl1" for="onName">' + esc(T('nameL')) + '</label><div class="onzeile"><button class="onbild" type="button" data-o="bildneu" title="' + esc(T('bildW')) + '" aria-label="' + esc(T('bildW')) + '">' + portrait(NEU.bild) + '</button><input id="onName" maxlength="16" autocomplete="off" spellcheck="false" enterkeyhint="done"' + (jung ? ' readonly' : '') + '>' + knopf('wuerfel', T('wuerfel'), '') + '</div><label class="onl1">' + esc(T('alterL')) + '</label><div class="seg onseg"><button type="button" data-o="a14"' + (jung === false ? ' class="on"' : '') + '>' + esc(T('a14')) + '</button><button type="button" data-o="a13"' + (jung ? ' class="on"' : '') + '>' + esc(T('a13')) + '</button></div>'
      + (jung ? hinw(T('jung')) : jung === false && window.FREUNDE ? FREUNDE.frage(NEU.find) : '') /* 41-PROFIL: gefunden werden? */ + '<label class="onhak"><input id="onZu" type="checkbox"' + (NEU.zu ? ' checked' : '') + '><span>' + esc(T(jung ? 'zustE' : 'zust')) + '</span></label>' + MELD + '<div class="onk">' + knopf('anlegen', T('los'), 'cont', 'pri') + knopf('zstart', T('zurueck')) + DS() + '</div>');
    $('onName').value = NEU.name; pruefNeu();
  },
  verb() { titel(T('codeT')); if (!kann()) return; setze(hinw(T('codeP')) + '<input id="onCode" class="oncode" maxlength="44" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="ABCD-2345">' + MELD + '<div class="onk">' + knopf('schau', T('weiter'), 'cont', 'pri') + knopf('zstart', T('zurueck')) + '</div>' + hinw(T('codeWo')) + hinw(T('schlAuch')) + (/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone ? hinw(T('iph')) : '')); $('onCode').value = CODE; },
  ja() { const p = F.P(), n = ARG.staedte; titel(T('codeT')); setze('<p class="onfrage">' + esc(T(n > 1 ? 'ja1' : n ? 'ja11' : 'ja10', { n: ARG.name, s: n })) + '</p>' + hinw(T('ja2')) + (p ? hinw(T('ja3', { a: p.name })) : '') + hinw(T('jaF')) + MELD + '<div class="onk">' + knopf('verbinde', T(p ? 'jaZ' : 'jaB'), 'cont', p ? '' : 'pri') + knopf('zstart', T('abbr')) + '</div>' + DS()); },
  profil() { profil(); },
  ger() {   // 41-PROFIL: Geräte und Sicherung
    const G = STAND ? STAND.geraete : []; titel(T('gerS')); setze('<div class="onspalten"><div><h3 class="onh">' + esc(T('geraete')) + '</h3><div id="onGerL" class="onliste">' + G.map(g => '<div class="onr"><span><b>' + esc(T(g.art)) + '</b><small>' + esc(g.ich ? T('dies') : vor(Math.max(g.vor, 0))) + '</small></span>' + knopf('abm', T('abmelden'), '', '', ' data-g="' + esc(g.id) + '"') + '</div>').join('') + '</div>' + MELD + '</div><div><div class="onk">' + knopf('zcode', T('anderes'), 'plus', 'pri') + knopf('zschl', T('schl'), 'lock') + knopf('zweg', T('profWeg'), 'bin') + knopf('zprofil', T('zurueck')) + '</div></div></div>');
  },
  code() {
    titel(T('anderes')); setze('<div class="oncodeb"><canvas id="onQr"></canvas><div><p class="note">' + esc(T('qr1')) + '</p><b class="ongross" id="onCodeT">…</b><p class="note">' + esc(T('qr2')) + '</p><p class="note" id="onUhr"></p></div></div>' + MELD + hinw(T('gibNie')) + '<div class="onk ondrei">' + knopf('zcode', T('neuC')) + knopf('zverb', T('stattC')) + knopf('zprofil', T('zurueck')) + '</div>');
    if (!ARG) return; $('onCodeT').textContent = ARG.code.slice(0, 4) + '-' + ARG.code.slice(4); qrMal($('onQr'), location.origin + location.pathname.replace(/index\.html$/, '') + '#k=' + ARG.code);
    const t = () => { const s = Math.max(0, Math.round((ARG.bis - Date.now()) / 1000)), el = $('onUhr'); if (!el) return clearInterval(uhr); el.textContent = !s ? T('aus') : s > 90 ? T('gilt', { m: Math.ceil(s / 60) }) : T('giltS', { m: s }); if (!s) { $('onQr').style.opacity = '.15'; $('onCodeT').style.opacity = '.3'; clearInterval(uhr); }
      if (s % 5 === 0 && s) frisch().then(ok => { if (ok && sicht === 'code' && ARG && STAND.geraete.length > ARG.n) { bald(200); zu('profil'); } }); }; t(); uhr = setInterval(t, 1000);
  },
  schl() { titel(T('sT')); const p = F.P(); setze(ARG ? hinw(T('sP')) + '<b class="ongross schl">' + p.s.match(/.{4}/g).map(x => '<span>' + x + '</span>').join('-<wbr>') + '</b>' + MELD + '<div class="onk">' + knopf('kopieren', T('kop'), 'copy', 'pri') + knopf('zprofil', T('zurueck')) + '</div>' : hinw(T('sNeuP')) + MELD + '<div class="onk">' + knopf('schlneu', T('sNeu'), 'plus') + knopf('zprofil', T('zurueck')) + '</div>'); },
  bild() { titel(T('bildT')); const w = ARG === 'neu' ? NEU.bild : F.P().bild | 0; setze('<div class="ongitter">' + BILDER.map((x, i) => '<button class="onbild' + (i === w ? ' on' : '') + '" type="button" data-o="nimmbild" data-b="' + i + '" aria-label="' + (i + 1) + '" aria-pressed="' + (i === w) + '">' + portrait(i) + '</button>').join('') + '</div>' + MELD + '<div class="onk">' + knopf(ARG === 'neu' ? 'zneu' : 'zprofil', T('zurueck')) + '</div>'); },
  weg() { titel(T('wT')); const l = nurOnline(); setze(hinw(T('wP')) + (l.length ? '<p class="onmeld">' + esc(T(l.length > 1 ? 'wN' : 'wN1', { n: l.length, l: l.map(s => s.name + ' (' + infoVon(s.kopf) + ')').join(' · ') })) + '</p>' : '') + MELD.replace('onmeld', 'onmeld m2') + '<div class="onk">' + knopf('zprofil', T('abbr')) + knopf('profweg', T('wJa'), 'bin', 'warn') + '</div>'); },
  async stadt() {
    const key = ARG, e = F.st(key) || {}, z = zustand(key), s = e.id && online(e.id), m = F.meta(key); titel(m.name);
    const txt = z === 'wahl' ? T('c_wahl') + '.' : z === 'aus' ? T('i_aus') : z === 'ok' ? T('i_ok') : e.grund && TX.de['i_' + e.grund] ? T('i_' + e.grund) : T('i_wartet');
    setze('<div class="onlage">' + wolke(z) + '<p>' + esc(txt) + '</p></div>' + MELD + '<div class="onk">' + (z === 'aus' ? knopf('wieder', T('wieder'), 'plus', 'pri') : z === 'wahl' ? knopf('wahl2', T('wahlB'), '', 'pri') : z === 'wartet' ? knopf('jetzt', T('jetztS'), 'cont', 'pri') : '') + '</div><h3 class="onh">' + esc(T('fr')) + '</h3><div id="onAlt" class="onliste"></div><div class="onk">' + knopf('zcities', T('zurueck')) + '</div>');
    const l = (s ? s.alt : []).map(a => ({ t: T(a.art) + ', ' + T('frO') + ', ' + vor(a.vor + (Date.now() - standT) / 1000), k: a.kopf, d: ' data-v="' + a.version + '"' })); const b = (await sicher.alle()).filter(x => x.id === e.id).reverse(); for (const x of b) if (!l.some(y => y.k.day === x.kopf.day && y.k.pop === x.kopf.pop)) l.push({ t: T('frG') + ', ' + vor((Date.now() - x.t) / 1000), k: x.kopf, d: ' data-b="' + x.nr + '"' });
    if (sicht !== 'stadt' || ARG !== key || !$('onAlt')) return; $('onAlt').innerHTML = l.length ? l.map(x => '<div class="onr"><span><b>' + esc(infoVon(x.k)) + '</b><small>' + esc(x.t) + '</small></span>' + knopf('alt', T('frK'), '', '', x.d) + '</div>').join('') : hinw(T('frN'));
  },
  wahl() {
    const key = ARG.key, e = F.st(key), s = e && online(e.id), m = F.meta(key); if (!e || !e.konf || !s) { M.openCities(); return; } ARG.v = s.version;
    let k = {}; const raw = F.lies(key); try { k = (window.FWSPEICHER && FWSPEICHER.kopf(raw)) || (o => ({ day: o.day, pop: o.people.length }))(JSON.parse(raw)); } catch (err) { /* egal */ }
    const feld = (d, wo, kopf, wann) => '<div class="paper onwahl"><b>' + esc(wo) + '</b><p>' + esc(infoVon(kopf, '\n')) + '</p><small>' + esc(wann) + '</small>' + knopf(d, T('nimm'), 'cont', 'pri') + '</div>';
    titel(T('kT')); setze(hinw(T('kP', { n: m.name })) + '<div class="onzwei">' + feld('hier', T(F.art) + ' (' + T('dies') + ')', k, '\u00a0') + feld('dort', T(s.art) === T(F.art) ? T(s.art) + ' 2' : T(s.art), s.kopf, vor(s.vor + (Date.now() - standT) / 1000)) + '</div>' + MELD + '<div class="onk">' + knopf('zcities', T('zurueck')) + '</div>');
  },
  onweg() { const s = ARG; titel(T('lT', { n: s.name })); setze(hinw(T('lP', { i: infoVon(s.kopf) })) + MELD + '<div class="onk">' + knopf('zcities', T('abbr')) + knopf('onloesch', T('lJa'), 'bin', 'warn') + '</div>'); },
  neuere() { titel(T('titel')); setze(hinw(T('neuP')) + '<div class="onk">' + knopf('reload', T('neuL'), 'cont', 'pri') + knopf('zcities', T('zurueck')) + '</div>'); },
};
let profV = '';
function profil(leise) {
  const p = F.P(); if (!p) { zu('start'); return; } const L = lage(), G = STAND ? STAND.geraete : [];
  const v = JSON.stringify([p.name, p.bild, p.fc, L, G.map(g => [g.id, vor(g.vor)]), M.lang()]); if (leise && v === profV && $('onGer')) return; if (leise && inh.querySelector('[data-t]')) return; profV = v;
  titel(p.name); const alt = leise && inh.querySelector('.onmeld'), sagt = alt && !alt.hidden ? [alt.textContent, alt.className] : null;
  const h = '<div class="onspalten onprof"><div><div class="onlage"><button class="onbild" type="button" data-o="bildprof" title="' + esc(T('bildW')) + '" aria-label="' + esc(T('bildW')) + '">' + portrait(p.bild) + '</button><p>' + esc(L[1]) + '</p>' + wolke(L[0]) + '</div>' + MELD + (window.FREUNDE ? FREUNDE.profil() : '')
    + '</div><div><div class="onk">' + knopf('zcode', T('anderes'), 'plus') + '<button class="mbtn" type="button" id="onGer" data-o="zger">' + ico('gear') + '<span>' + esc(T('gerS')) + (G.length ? ' (' + G.length + ')' : '') + '</span></button>' + knopf('zstaedte', T('meineS'), 'house') + '</div>' + DS() + '</div></div>';
  if (leise && $('onGer')) M.flick(inh, h); else setze(h); if (sagt) { const m = inh.querySelector('.onmeld'); if (m) { m.hidden = false; m.textContent = sagt[0]; m.className = sagt[1]; } }
}
function pruefNeu() { NEU.name = $('onName').value; NEU.zu = $('onZu').checked; const b = inh.querySelector('[data-o="anlegen"]'); if (b) b.disabled = !($('onName').value.trim() && jung !== null && $('onZu').checked); }
// „Nochmal tippen“ für alles, was sich nicht zurücknehmen lässt
function doppelt(b, t2) { const j = performance.now(); if (b.dataset.t) { if (j - b.dataset.t < 400) return false; return true; } b.dataset.t = j; const s = b.querySelector('span'), alt = s.textContent; s.textContent = t2; b.classList.add('warn'); setTimeout(() => { if (b.isConnected && b.dataset.t) { delete b.dataset.t; s.textContent = alt; } }, 6000); return false; }
const nurCode = s => s.toUpperCase().replace(/[^0-9A-Z]/g, '');

const TAT = {
  profil() { M.blip(); jung = null; NEU = null; zu(F.P() ? 'profil' : 'start'); if (F.P() && Date.now() - standT > 5000) bald(50); },
  zstart() { M.blip('back'); CODE = ''; zu(F.P() ? 'profil' : 'start'); }, zneu() { M.blip(); zu('neu'); }, zverb() { M.blip(); zu('verb'); }, zprofil() { M.blip('back'); zu('profil'); }, zweg() { M.blip(); zu('weg'); }, zcities() { M.blip('back'); M.openCities(); },
  zger() { M.blip(); zu('ger'); }, zstaedte() { M.blip(); M.openCities(); },
  reload() { location.reload(); }, neuere() { M.blip(); zu('neuere'); },
  wuerfel() { M.blip('tick'); $('onName').value = vorschlag(); pruefNeu(); },
  bildneu() { M.blip(); zu('bild', 'neu'); }, bildprof() { M.blip(); zu('bild', 'profil'); },
  async nimmbild(b) { const n = +b.dataset.b; M.blip(); if (ARG === 'neu') { NEU.bild = n; return zu('neu'); } const p = F.P(), r = await F.rpc('fw_bild', { p_key: p.k, p_bild: n }); if (!r.ok) return sag(fehler(r)); p.bild = n; F.schreib(F.K_P, JSON.stringify(p)); zu('profil'); },
  async fckop() { try { await navigator.clipboard.writeText(fcSchoen(F.P().fc)); sag(T('kopOk'), true); } catch (e) { const w = getSelection(), x = document.createRange(); x.selectNodeContents($('onFc')); w.removeAllRanges(); w.addRange(x); } },
  a14() { M.blip(); jung = false; sichten.neu(); }, a13() { M.blip(); jung = true; NEU.name = vorschlag(); sichten.neu(); },
  async anlegen() {
    let p = F.jl(F.K_P, null); if (!p || p.offen !== 'neu') p = { k: F.zufall(32), offen: 'neu', seit: Date.now() }; p.name = $('onName').value.trim(); if (window.FREUNDE && !FREUNDE.nameOk(p.name)) return sag(FREUNDE.nameT()); /* 40-FREUNDE */ if (!F.schreib(F.K_P, JSON.stringify(p))) return sag(T('f_speicher'));   // Schlüssel zuerst merken: so geht kein Profil verloren, wenn die Antwort ausbleibt
    const r = await F.rpc('fw_profil_neu', { p_key: p.k, p_name: p.name, p_bild: NEU.bild, p_ab14: !jung, p_art: F.art }); if (!r.ok) return sag(fehler(r));
    delete p.offen; p.name = r.name; p.bild = NEU.bild; F.schreib(F.K_P, JSON.stringify(p)); F.weg('fogwick_online_ab'); try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { /* egal */ }
    if (window.FREUNDE) FREUNDE.neuesProfil(jung ? null : NEU.find); /* 41-PROFIL */ M.blip('go'); STAND = null; zu('profil'); sag(T('angelegt', { n: r.name }), true); abgleich();
  },
  async schau() { CODE = $('onCode').value; const c = nurCode(CODE); if (/^FOG[2-9A-HJ-NP-Z]{6}$/.test(c)) return sag(T('f_freund')); if (c.length !== 8 && c.length !== 32) return sag(T('f_code')); const r = await F.rpc('fw_schau', { p_code: c }); if (!r.ok) return sag(fehler(r)); M.blip(); zu('ja', { name: r.name, staedte: r.staedte, c }); },
  async verbinde(b) {
    const alt = F.P(); if (alt && !doppelt(b, T('jaZ2'))) return;
    let p = alt || F.jl(F.K_P, null); if (!p || !p.k || (!alt && p.offen !== 'verb')) p = { k: F.zufall(32), offen: 'verb', seit: Date.now() };   // Rest eines halb angelegten Profils nicht weiterverwenden: der Server könnte es schon kennen
    if (!alt && !F.schreib(F.K_P, JSON.stringify(p))) return sag(T('f_speicher'));
    const r = await F.rpc('fw_verbinden', { p_code: ARG.c, p_key: p.k, p_art: F.art, p_zusammen: !!alt }); if (!r.ok) { if (r.err === 'code' || r.err === 'netz') { const s = await F.rpc('fw_stand', { p_key: p.k }); if (!(s.ok && s.name === ARG.name && !alt)) return sag(fehler(r)); r.name = s.name; } else return sag(fehler(r)); }   // Antwort verloren, aber schon verbunden
    delete p.offen; p.name = r.name; if (ARG.c.length === 32) p.s = ARG.c; F.schreib(F.K_P, JSON.stringify(p)); F.weg('fogwick_online_ab'); CODE = ''; STAND = null; M.blip('go'); zu('profil'); sag(T('verbunden'), true); abgleich();
  },
  async zcode() { M.blip(); if (sicht !== 'code') zu('code', null); const r = await F.rpc('fw_code_neu', { p_key: F.P().k }); if (sicht !== 'code') return; if (!r.ok) return sag(fehler(r)); zu('code', { code: r.code, bis: Date.now() + r.sek * 1000, n: STAND ? STAND.geraete.length : 99 }); },
  async abm(b) {
    const G = STAND.geraete, g = G.find(x => x.id === b.dataset.g); if (!g) return; if (g.ich && G.length === 1 && !b.dataset.t) sag(T('abmL')); if (!doppelt(b, T('abmF'))) return;
    const r = await F.rpc('fw_geraet_weg', { p_key: F.P().k, p_geraet: g.id }); if (!r.ok) return sag(fehler(r)); if (g.ich) { F.weg(F.K_P); STAND = null; zu('start'); return; } delete b.dataset.t; await frisch(); zu('ger'); sag(T('abmOk'), true);
  },
  async zschl() { M.blip(); const p = F.P(), r = await F.rpc('fw_sicherung', { p_key: p.k, p_sicher: p.s || '', p_neu: false }); if (!r.ok) return sag(fehler(r)); if (r.gilt) return zu('schl', 1); if (r.gibt) return zu('schl', 0); return TAT.schlneu(); },
  async schlneu() { const p = F.P(), s = F.zufall(32); const alt = p.s; p.s = s; if (!F.schreib(F.K_P, JSON.stringify(p))) return sag(T('f_speicher')); const r = await F.rpc('fw_sicherung', { p_key: p.k, p_sicher: s, p_neu: true }); if (!r.ok) { if (r.err !== 'netz') { p.s = alt; F.schreib(F.K_P, JSON.stringify(p)); } return sag(fehler(r)); } zu('schl', 1); },
  async kopieren() { try { await navigator.clipboard.writeText(F.P().s.match(/.{4}/g).join('-')); sag(T('kopOk'), true); } catch (e) { const w = getSelection(), x = document.createRange(); x.selectNodeContents(inh.querySelector('.schl')); w.removeAllRanges(); w.addRange(x); } },
  async profweg(b) { if (!doppelt(b, T('wJa2'))) return; const r = await F.rpc('fw_profil_weg', { p_key: F.P().k, p_sicher: 'PROFIL LOESCHEN' }); if (!r.ok) return sagUnten(fehler(r)); F.weg(F.K_P); const a = F.stAlle(); for (const k in a) F.stSetz(k, null); F.weg('fogwick_online_weg'); STAND = null; M.openCities(); M.say(T('wOk')); },
  stadt(b) { M.blip(); zu('stadt', keyVon(+b.closest('[data-n]').dataset.n)); },
  wahl(b) { M.blip(); zu('wahl', { key: keyVon(+b.closest('[data-n]').dataset.n) }); }, wahl2() { M.blip(); zu('wahl', { key: ARG }); },
  hier() { return entscheide(false); }, dort() { return entscheide(true); },
  async wieder() { const e = F.st(ARG); if (!e) return; F.stSetz(ARG, { id: F.kennung(), v: 0, tag: e.tag }); await abgleich(); zu('stadt'); }, async jetzt() { vollT = 0; await abgleich(); if (sicht === 'stadt' && M.ist('pOn')) { sichten.stadt(); if (!netz) sag(T('netz')); } },
  async alt(b) {
    const key = ARG, e = F.st(key), m = F.meta(key); let r;
    if (b.dataset.v) { const s = online(e.id), a = s && s.alt.find(x => x.version === +b.dataset.v); if (!a) return sag(T('netz')); r = await inPlatz(s, a.version, false, neuName(m.name, a.kopf.day)); if (r.ok) r.nm = neuName(m.name, a.kopf.day); }
    else { const x = (await sicher.alle()).find(y => y.nr === +b.dataset.b), kr = key === F.KREA, n = kr ? 0 : M.firstEmpty(); if (!x) return; if (kr) return sag(T('krPlatz')); if (!n) return sag(T('keinPlatz')); const k = M.sKey(n), w = await schreibe(k, x.raw, null); if (w) return sag(T('voll', { n: m.name })); r = { ok: 1, n, nm: neuName(m.name, x.kopf.day) }; F.stSetz(k, { id: F.kennung(), v: 0, tag: x.kopf.day }); albumFrei(k, ''); metaSetz(k, r.nm, m.c); }
    if (!r.ok) return sag(T(TX.de[r.err] ? r.err : 'netz', { n: m.name })); M.refreshSave(); M.openCities(); M.say(T('frOk', { n: r.nm, p: r.n || 1 })); bald(1000);
  },
  async hol(b) { const s = online(b.closest('[data-id]').dataset.id); if (!s) return; M.blip(); const r = await inPlatz(s); if (r.ok) { M.refreshSave(); M.renderCities(); M.say(T('holOk', { n: s.name })); } else if (r.err === 'neuP') zu('neuere'); else { M.say(T(TX.de[r.err] ? r.err : 'netz', { n: s.name })); $('pCities').scrollTop = 0; } },
  loesch(b) { const s = online(b.closest('[data-id]').dataset.id); if (s) { M.blip(); zu('onweg', s); } },
  async onloesch(b) { const s = ARG; if (!doppelt(b, T('lJa2'))) return; const r = await F.rpc('fw_loeschen', { p_key: F.P().k, p_id: s.id, p_sicher: 'LOESCHEN ' + s.id }); if (!r.ok) return sag(fehler(r)); F.wegSetz(s.id, false); await frisch(); M.openCities(); M.say(T('lOk', { n: s.name })); },
};
const neuName = (n, d) => { const x = ' (' + T('tag', { d: (d | 0) + 1 }) + ')'; return n.slice(0, 20 - x.length) + x; };
const sagUnten = t => { const e = inh.querySelector('.m2'); if (e) { e.hidden = false; e.textContent = t; } };
async function entscheide(dort) { const a = ARG, r = await F.allein(() => waehle(a.key, dort, a.v)); if (r === 'kWeg') { await frisch(); if (F.st(a.key)) { const e = F.st(a.key), s = online(e.id); if (s && (e.vs || []).includes(s.sha)) { M.openCities(); return abgleich(); }   /* war unsere eigene Wahl, nur die Antwort fehlte */ if (s) { e.konf = s.version; F.stSetz(a.key, e); } } sichten.wahl(); } if (r) return sag(T(r)); await frisch(); M.refreshSave(); M.openCities(); M.say(T('kOk')); punkt(); bald(1500); }

let taetig = false;
async function tipp(e) {
  const b = e.target.closest('[data-o]'); if (!b || b.disabled || taetig || M.spaet()) return; e.stopPropagation(); const f = TAT[b.dataset.o]; if (!f) return;
  taetig = true; b.classList.add('tut'); try { await f(b); } catch (err) { console.warn('Online', err); sag(T('netz')); } finally { taetig = false; b.classList.remove('tut'); }
}
$('pOn').addEventListener('click', tipp); $('pCities').addEventListener('click', tipp);
$('pOn').addEventListener('input', e => { if (e.target.id === 'onName' || e.target.id === 'onZu') pruefNeu(); if (e.target.id === 'onCode') { const v = nurCode(e.target.value); if (v.length <= 8 && e.target.selectionStart === e.target.value.length) e.target.value = v.length > 4 ? v.slice(0, 4) + '-' + v.slice(4) : v; } });
$('pOn').addEventListener('keydown', e => { if (e.key !== 'Enter') return; const b = e.target.id === 'onCode' ? 'schau' : e.target.id === 'onName' ? '' : null; if (b === null) return; e.preventDefault(); e.target.blur(); if (b) inh.querySelector('[data-o="' + b + '"]').click(); });
$('pOn').addEventListener('focusin', e => { if (/^on(Name|Code)$/.test(e.target.id)) { clearTimeout(fokusT); document.body.classList.add('kbd'); } }); $('pOn').addEventListener('focusout', () => { fokusT = setTimeout(() => document.body.classList.remove('kbd'), 150); });
addEventListener('online', () => { netz = true; if (!halt) bald(500); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !halt && Date.now() - standT > 30000) bald(300); });
if (MH.booted) API.start();
})();
