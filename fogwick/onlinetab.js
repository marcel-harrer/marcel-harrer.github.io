// onlinetab.js – 63-ONLINETAB: Reiter „Online“ im Hauptmenü: zusammen bauen (Welt aussuchen, neue Welt, Kopie einer Stadt), Einladung annehmen, Freunde.
// Gemeinsame Welten: bis zu 3, eigener Speicherplatz fogwick_zwelt_1…3 (dazu fogwick_zw1_… für ihre Einstellungen), Merkzettel fogwick_zwelten (Name, mit wem, Bild).
// Sie laufen im Kreativmodus (spiel/js/kreativ.js, ?kreativ=1&welt=N), ohne dass der Entwicklermodus offen ist. Eingeladen wird mit spiel/js/zusammen.js.
// Regel: Diese Datei schreibt und löscht nur Schlüssel gemeinsamer Welten. Normale Städte und die Kreativstadt werden höchstens gelesen.
(function () {
'use strict';
const F = window.FWO, M = window.MH && MH.menue, $ = id => document.getElementById(id); if (!M || window.FOGWICK_DEMO) return;
const NW = 3, K_AN = 'fogwick_zusammen', K_W = 'fogwick_zwelten', K_KREA = 'fogwick_kreativ_v1', SAVE = n => 'fogwick_zwelt_' + n, VOR = n => 'fogwick_zw' + n + '_', FUELL = 'fogwick_kr_platz';
const lies = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, weg = k => { try { localStorage.removeItem(k); } catch (e) { /* egal */ } };
const setz = (k, v) => { try { localStorage.setItem(k, v); return localStorage.getItem(k) === v; } catch (e) { return false; } };
{ let z = null; try { z = new URLSearchParams(location.search).get('zusammen'); } catch (e) { /* egal */ } if (z === '1') setz(K_AN, '1'); else if (z === '0') weg(K_AN); }   // der Schalter-Link gilt auch auf der Startseite
const sichtbar = () => !!(F && F.an()) || lies(K_AN) === '1' || M.kreaOk();
const esc = M.esc;

const TX = {
  de: {
    bau: 'Zusammen bauen', bauP: 'Such dir eine Welt aus. Danach bekommst du gleich einen Link für deine Freunde.', bauL: 'Such dir eine Welt aus. In der Lobby lädst du dann deine Freunde ein.', leer: 'Noch keine gemeinsame Welt. Fang neu an oder nimm eine Kopie deiner Stadt mit.', neu: 'Neue Welt', kopie: 'Kopie einer Stadt', voll3: 'Alle 3 Plätze sind belegt. Lösche zuerst eine Welt.',
    einl: 'Einladung annehmen', einlPh: 'Link oder Code', rein: 'Mitbauen', codeX: 'Dieser Code passt nicht. Er hat 24 Zeichen. Am besten fügst du den ganzen Link ein.', codeF: 'Das ist ein Freundescode. Den gibst du unten bei „Freunde“ ein.',
    fr: 'Freunde', frP: 'Besuch die Städte deiner Freunde.', frO: 'Mit einem Profil findest du Freunde und besuchst ihre Städte.', frN: 'Freundesliste und Besuche kommen später. Zum Bauen einladen geht jetzt schon mit dem Link.', frB: 'Freunde öffnen', prB: 'Zum Profil',
    neuT: 'Neue Welt', nameL: 'Wie soll sie heißen?', welt: 'Welt {n}', los: 'Los geht\'s', zur: 'Zurück', regel: 'In gemeinsamen Welten ist alles gratis und es gibt keine Aufgaben. Wer deinen Link hat, kann bauen und abreißen.',
    kopT: 'Kopie einer Stadt', kopP: 'Deine Stadt bleibt genau, wie sie ist. Ihr baut an einer Kopie.', kopX: 'Du hast noch keine Stadt, die man kopieren kann.', krea: 'Kreativstadt', nimm: 'Kopie nehmen',
    tag: 'Tag {d}', leute: '{p} Leute', leute1: '1 Person', mit: 'mit {n}', kaputt: 'Stand nicht lesbar, bleibt aufgehoben', del: 'Welt löschen', del2: 'Sicher?', delOk: '„{n}“ ist gelöscht.',
    platz: 'Der Speicher dieses Geräts ist fast voll. Lösche zuerst eine Stadt oder Welt, die du nicht mehr brauchst. Es wurde nichts geändert.', auf: 'Diese Welt ist noch in einem anderen Fenster offen.',
  },
  en: {
    bau: 'Build together', bauP: 'Pick a world. Right after that you get a link for your friends.', bauL: 'Pick a world. In the lobby you then invite your friends.', leer: 'No shared world yet. Start fresh or bring a copy of your town.', neu: 'New world', kopie: 'Copy of a town', voll3: 'All 3 spots are taken. Delete a world first.',
    einl: 'Accept an invitation', einlPh: 'Link or code', rein: 'Join in', codeX: 'This code doesn\'t fit. It has 24 characters. It\'s easiest to paste the whole link.', codeF: 'That\'s a friend code. Enter it below under “Friends”.',
    fr: 'Friends', frP: 'Visit your friends\' towns.', frO: 'With a profile you can find friends and visit their towns.', frN: 'The friends list and visits will come later. Inviting someone to build already works with the link.', frB: 'Open friends', prB: 'Go to profile',
    neuT: 'New world', nameL: 'What should it be called?', welt: 'World {n}', los: 'Let\'s go', zur: 'Back', regel: 'In shared worlds everything is free and there are no tasks. Anyone with your link can build and demolish.',
    kopT: 'Copy of a town', kopP: 'Your town stays exactly as it is. You build on a copy.', kopX: 'You don\'t have a town to copy yet.', krea: 'Creative town', nimm: 'Use a copy',
    tag: 'Day {d}', leute: '{p} people', leute1: '1 person', mit: 'with {n}', kaputt: 'Save can\'t be read, kept safe', del: 'Delete world', del2: 'Sure?', delOk: '“{n}” is deleted.',
    platz: 'This device\'s storage is almost full. Delete a town or world you no longer need first. Nothing was changed.', auf: 'This world is still open in another window.',
  },
};
const T = (k, o) => M.fill((TX[M.lang()] || TX.en)[k] || k, o || {});

// ---------- Welten ----------
const zettel = () => { try { const o = JSON.parse(lies(K_W) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
const zettelSetz = (n, o) => { const A = zettel(); if (o) A[n] = o; else delete A[n]; return setz(K_W, JSON.stringify(A)); };
const kopf = raw => { try { const s = (window.FWSPEICHER && FWSPEICHER.kopf(raw)) || JSON.parse(raw), p = s.pop != null ? s.pop : s.people.length; return { d: (s.day | 0) + 1, p: p | 0 }; } catch (e) { return null; } };
const infoT = k => k ? T('tag', { d: k.d }) + ' · ' + (k.p === 1 ? T('leute1') : T('leute', { p: k.p })) : T('kaputt');
const nameVon = (n, m) => String(m && m.name || '').trim().slice(0, 20) || T('welt', { n });
const welten = () => { const A = zettel(), l = []; for (let n = 1; n <= NW; n++) { const raw = lies(SAVE(n)); if (!raw) continue; const m = A[n] || {}; l.push({ n, t: +m.t || 0, name: nameVon(n, m), k: kopf(raw), bild: /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(m.bild || '') ? m.bild : '', mit: Array.isArray(m.mit) ? m.mit.map(x => String(x).slice(0, 16)) : [] }); } return l.sort((a, b) => b.t - a.t); };
const frei = () => { for (let n = 1; n <= NW; n++) if (lies(SAVE(n)) === null) return n; return 0; };
const luft = () => { weg(FUELL); const k = 'fogwick_zw_probe', ok = setz(k, 'x'.repeat(400000)); weg(k); return ok; };
function putz(n) {   // Reste einer Welt: nur Schlüssel dieser einen Welt, dazu ihre Sicherungskopien und Fotos
  const a = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k === SAVE(n) || k.indexOf(VOR(n)) === 0) a.push(k); } } catch (e) { /* egal */ } a.forEach(weg); zettelSetz(n, null);
  try { indexedDB.deleteDatabase('fogwick_zusammen_w' + n); const r = indexedDB.open('fogwick_album'); r.onupgradeneeded = () => r.transaction.abort(); r.onerror = e => e.preventDefault(); r.onsuccess = () => { const d = r.result; try { d.transaction('fotos', 'readwrite').objectStore('fotos').delete(IDBKeyRange.bound(SAVE(n) + '|', SAVE(n) + '|\uffff')); } catch (e) { /* kein Album */ } d.close(); }; } catch (e) { /* egal */ }
}
function los(n, neu) { weg(FUELL); M.close(true); M.spiel('?kreativ=' + (neu ? 'neu' : '1') + '&welt=' + n + '&zusammen=1&einladen=1'); }
const LB = () => !!window.LOBBY && LOBBY.geht();   // 64-LOBBY: mit Online-Schalter geht es erst in die Lobby (lobby.js), sonst gleich in die Welt
const offen = async n => { try { return navigator.locks ? (await navigator.locks.query()).held.some(l => l.name === 'fogwick-auf:' + SAVE(n)) : false; } catch (e) { return false; } };

// ---------- Fenster ----------
let sicht = 'haupt', meld = '', gut = false, von = false, delN = 0, delT = 0, eingabe = '';
const inh = $('ntInhalt'), kn = (a, t, ic, art, x) => '<button class="mbtn' + (art ? ' ' + art : '') + '" type="button" data-nt="' + a + '"' + (x || '') + '>' + (ic ? '<i data-ico="' + ic + '"></i>' : '') + '<span>' + esc(t) + '</span></button>', meldH = () => meld ? '<p class="onmeld' + (gut ? ' gut' : '') + '" role="status">' + esc(meld) + '</p>' : '';
const bildH = w => w.bild ? '<img alt="" src="' + w.bild + '">' : '<i data-ico="netz"></i>';
const sichten = {
  haupt() {
    const l = welten(), voll = !frei(), P = F && F.an() && window.FREUNDE && window.ONLINE ? (F.P() ? 'fr' : 'pr') : '';
    return ['Online', '<div class="ntsp"><section class="ntbau"><h3 class="onh">' + esc(T('bau')) + '</h3>' + '<p class="note">' + esc(T(l.length ? LB() ? 'bauL' : 'bauP' : 'leer')) + '</p>'
      + (l.length ? '<div class="ntroll">' + l.map(w => '<div class="ntw"><button class="ntgo" type="button" data-nt="welt" data-n="' + w.n + '"' + (w.k ? '' : ' disabled') + '>' + bildH(w) + '<span><b>' + esc(w.name) + '</b><small>' + esc(infoT(w.k)) + (w.mit.length ? ' · ' + esc(T('mit', { n: w.mit.join(', ') })) : '') + '</small></span></button><button class="chip' + (delN === w.n ? ' ntja' : '') + '" type="button" data-nt="del" data-n="' + w.n + '" title="' + esc(T('del')) + '" aria-label="' + esc(T('del')) + '">' + (delN === w.n ? esc(T('del2')) : '<i data-ico="bin"></i>') + '</button></div>').join('') + '</div>' : '')
      + '<div class="ntzwei">' + kn('neu', T('neu'), 'plus', l.length ? '' : 'pri', voll ? ' disabled' : '') + kn('kopie', T('kopie'), 'copy', '', voll ? ' disabled' : '') + '</div>' + (voll ? '<p class="note">' + esc(T('voll3')) + '</p>' : '') + '</section>'
      + '<div class="ntre">' + meldH() + '<section><h3 class="onh">' + esc(T('einl')) + '</h3><div class="ntzeile"><input id="ntCode" class="ntin" maxlength="300" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="' + esc(T('einlPh')) + '" aria-label="' + esc(T('einlPh')) + '" value="' + esc(eingabe) + '">' + kn('rein', T('rein'), '', 'pri') + '</div></section>'
      + '<section><h3 class="onh">' + esc(T('fr')) + '</h3>' + (P === 'fr' && LB() ? LOBBY.schalter() /* 64-LOBBY */ : '<p class="note">' + esc(T(P === 'fr' ? 'frP' : P === 'pr' ? 'frO' : 'frN')) + '</p>') + (P ? kn(P === 'fr' ? 'freunde' : 'profil', T(P === 'fr' ? 'frB' : 'prB'), 'prof', 'ntvoll') : '') + '</section></div></div>'];
  },
  neu() { const n = frei() || 1; return [T('neuT'), '<p>' + esc(T('nameL')) + '</p><input id="ntName" class="ntin" maxlength="20" autocomplete="off" autocapitalize="words" enterkeyhint="go" aria-label="' + esc(T('nameL')) + '" placeholder="' + esc(T('welt', { n })) + '"><p class="note">' + esc(T('regel')) + '</p>' + meldH() + '<div class="ntzwei">' + kn('haupt', T('zur')) + kn('anlegen', T('los'), 'cont', 'pri') + '</div>']; },
  kopie() {
    const l = []; for (let n = 1; n <= 4; n++) { const I = lies(M.sKey(n)) && M.slotInfo(n); if (I && I.ok) l.push({ q: M.sKey(n), name: I.name, k: { d: I.day, p: I.pop }, bild: M.houseURL(M.COLS[I.c]) }); }
    if (M.kreaOk() && lies(K_KREA)) { const k = kopf(lies(K_KREA)); if (k) l.push({ q: K_KREA, name: T('krea'), k, bild: M.houseURL('#7d97c4') }); }
    return [T('kopT'), '<p class="ntgut">' + esc(T('kopP')) + '</p>' + (l.length ? '<div class="ntroll">' + l.map(s => '<button class="ntgo" type="button" data-nt="nimm" data-q="' + s.q + '" data-name="' + esc(s.name) + '"><img class="haus" alt="" src="' + s.bild + '"><span><b>' + esc(s.name) + '</b><small>' + esc(infoT(s.k)) + '</small></span><em>' + esc(T('nimm')) + '</em></button>').join('') + '</div>' : '<p>' + esc(T('kopX')) + '</p>') + '<p class="note">' + esc(T('regel')) + '</p>' + meldH() + '<div class="ntzwei">' + kn('haupt', T('zur')) + '</div>'];
  },
};
function mal() { const [t, h] = sichten[sicht](); $('hNetz').textContent = t; inh.dataset.s = sicht; inh.innerHTML = h; M.paintIcons(inh); }
function zu(s, m, g) { sicht = s; meld = m || ''; gut = !!g; delN = 0; mal(); inh.scrollTop = 0; }
function auf() { if (!sichtbar()) return; setz(K_AN, '1'); von = false; eingabe = ''; zu('haupt'); M.open('pNetz'); }
const TAT = {
  haupt() { M.blip('back'); zu('haupt'); }, kopie() { M.blip(); zu('kopie'); },
  neu() { M.blip(); zu('neu'); if (matchMedia('(pointer: fine)').matches) $('ntName').focus(); },
  async welt(b) { const n = +b.dataset.n; if (!lies(SAVE(n))) return zu('haupt'); if (await offen(n)) return zu('haupt', T('auf')); if (LB()) { const w = welten().find(x => x.n === n); return LOBBY.auf({ n, neu: false, name: w.name, bild: w.bild, vor: async () => !lies(SAVE(n)) ? 'welt' : await offen(n) ? T('auf') : '' }); } /* 64-LOBBY */ los(n, false); },
  del(b) {   // zweimal tippen
    const n = +b.dataset.n; if (delN !== n) { M.blip(); delN = n; delT = performance.now(); mal(); setTimeout(() => { if (delN === n && performance.now() - delT > 4900 && M.ist('pNetz') && sicht === 'haupt') { delN = 0; const c = $('ntCode'); eingabe = c ? c.value : ''; mal(); } }, 5000); return; }
    if (performance.now() - delT < 350) return; offen(n).then(o => { if (o) return zu('haupt', T('auf')); const w = welten().find(x => x.n === n); putz(n); M.blip('back'); zu('haupt', T('delOk', { n: w ? w.name : '' }), true); });
  },
  anlegen() { const n = frei(), v = $('ntName').value.trim().slice(0, 20); if (!n) return zu('haupt', T('voll3')); if (!luft()) return zu('neu', T('platz'));
    if (LB()) { const w = { n, neu: true, name: v || T('welt', { n }), bild: '', vor: () => { if (lies(SAVE(n)) !== null) return 'welt'; if (!luft()) return T('platz'); putz(n); return zettelSetz(n, { name: w.name, t: Date.now() }) ? '' : T('platz'); } }; return LOBBY.auf(w); }   // 64-LOBBY: angelegt wird erst beim Start
    putz(n); if (!zettelSetz(n, { name: v || T('welt', { n }), t: Date.now() })) return zu('neu', T('platz')); los(n, true); },
  nimm(b) {   // Kopie: nur lesen und in den freien Platz schreiben; geht das nicht ganz, verschwindet der angefangene Rest wieder
    const n = frei(), raw = lies(b.dataset.q); if (!n) return zu('haupt', T('voll3')); if (!raw) return zu('kopie', T('kopX'));
    const mach = () => { weg(FUELL); putz(n); if (setz(SAVE(n), raw) && luft() && zettelSetz(n, { name: b.dataset.name.slice(0, 20), t: Date.now() })) return ''; putz(n); return T('platz'); };
    if (LB()) return LOBBY.auf({ n, neu: false, name: b.dataset.name.slice(0, 20), bild: '', vor: () => lies(SAVE(n)) !== null ? 'welt' : mach() });   // 64-LOBBY: kopiert wird erst beim Start
    const x = mach(); if (x) return zu('kopie', x); los(n, false);
  },
  rein() {
    const v = eingabe = $('ntCode').value.trim(), c = ((/zb=([0-9A-Za-z-]+)/.exec(v) || [0, v])[1]).toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (!/^[2-9A-HJ-NP-Z]{24}$/.test(c)) return zu('haupt', T(/^FOG|[#&]f=/i.test(v) && F && F.an() ? 'codeF' : 'codeX')); eingabe = ''; M.close(true); M.spiel('?zusammen=1#zb=' + c);
  },
  freunde() { M.blip(); von = true; FREUNDE.auf(); }, profil() { von = true; ONLINE.profil(); },
};
inh.addEventListener('click', e => { const b = e.target.closest('[data-nt]'); if (!b || b.disabled || M.spaet()) return; TAT[b.dataset.nt](b); });
inh.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return; e.preventDefault(); e.target.blur(); if (e.target.id === 'ntCode') TAT.rein(); else TAT.anlegen(); });
inh.addEventListener('focusin', e => { if (e.target.tagName === 'INPUT') document.body.classList.add('kbd'); }); inh.addEventListener('focusout', () => setTimeout(() => document.body.classList.remove('kbd'), 150));
$('menu').addEventListener('click', () => { von = false; }, true);
window.ONLINETAB = { sichtbar, auf, hak: { sichten, TAT, zu, mal, kn, los, sicht: () => sicht, setz: x => { sicht = x; meld = ''; }, von: () => { von = true; } }, /* 64-LOBBY */ sprache() { if (window.LOBBY) LOBBY.sprache(); if (M.ist('pNetz')) { const c = $('ntCode'); if (c) eingabe = c.value; mal(); } }, zurueck(id) { if (!von || (id !== 'pFr' && id !== 'pOn')) return false; auf(); return true; }, welten, frei };
M.refreshSave();
})();
