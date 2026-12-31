// onlinetab.js – 63-ONLINETAB, neu geordnet mit 68-POST: Reiter „Online“ im Hauptmenü. Ein einziger Bildschirm: wer sitzt da, wen lädst du ein, wo baut ihr, „Los geht's“.
// Daneben nur drei kleine Unterseiten: Welt aussuchen (welt, kopie) und Einladung mit Link oder Code annehmen (rein). Plätze, Freunde und Start kommen aus lobby.js.
// Gemeinsame Welten: bis zu 3, eigener Speicherplatz fogwick_zwelt_1…3 (dazu fogwick_zw1_… für ihre Einstellungen), Merkzettel fogwick_zwelten (Name, Art, mit wem, Bild).
// Sie laufen im Kreativmodus (spiel/js/kreativ.js, ?kreativ=1&welt=N), ohne dass der Entwicklermodus offen ist. Gebaut wird zusammen mit spiel/js/zusammen.js.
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
    wo: 'Wo baut ihr?', aend: 'Ändern', neu: 'Neue Welt', geld: 'Mit Geld', geldP: 'Bauen kostet, ihr verdient es gemeinsam.', frei: 'Frei bauen', freiP: 'Alles gratis, ohne Aufgaben.', rein0: 'Link eingeben', fr0: 'Freunde verwalten',
    weltT: 'Wo baut ihr?', weiter: 'Weiterbauen', nameL: 'Name, wenn du magst', kopie: 'Kopie einer Stadt', voll3: 'Alle 3 Plätze sind belegt. Lösche zuerst eine Welt.', welt: 'Welt {n}', zur: 'Zurück',
    reinT: 'Einladung annehmen', reinP: 'Hat dir jemand einen Link oder Code geschickt? Füg ihn hier ein.', einlPh: 'Link oder Code', rein: 'Mitbauen', codeX: 'Dieser Code passt nicht. Er hat 24 Zeichen. Am besten fügst du den ganzen Link ein.', codeF: 'Das ist ein Freundescode. Den gibst du bei „Freunde verwalten“ ein.',
    kopT: 'Kopie einer Stadt', kopP: 'Deine Stadt bleibt genau, wie sie ist. Ihr baut an einer Kopie, dort ist alles gratis.', kopX: 'Du hast noch keine Stadt, die man kopieren kann.', kopS: 'Kopie · alles gratis', krea: 'Kreativstadt', nimm: 'Kopie nehmen',
    tag: 'Tag {d}', leute: '{p} Leute', leute1: '1 Person', mit: 'mit {n}', kaputt: 'Stand nicht lesbar, bleibt aufgehoben', del: 'Welt löschen', del2: 'Sicher?', delOk: '„{n}“ ist gelöscht.',
    platz: 'Der Speicher dieses Geräts ist fast voll. Lösche zuerst eine Stadt oder Welt, die du nicht mehr brauchst. Es wurde nichts geändert.', auf: 'Diese Welt ist noch in einem anderen Fenster offen.',
  },
  en: {
    wo: 'Where will you build?', aend: 'Change', neu: 'New world', geld: 'With money', geldP: 'Building costs money, you earn it together.', frei: 'Free building', freiP: 'Everything is free, no tasks.', rein0: 'Enter a link', fr0: 'Manage friends',
    weltT: 'Where will you build?', weiter: 'Keep building', nameL: 'Name, if you like', kopie: 'Copy of a town', voll3: 'All 3 spots are taken. Delete a world first.', welt: 'World {n}', zur: 'Back',
    reinT: 'Accept an invitation', reinP: 'Did someone send you a link or code? Paste it here.', einlPh: 'Link or code', rein: 'Join in', codeX: 'This code doesn\'t fit. It has 24 characters. It\'s easiest to paste the whole link.', codeF: 'That\'s a friend code. Enter it under “Manage friends”.',
    kopT: 'Copy of a town', kopP: 'Your town stays exactly as it is. You build on a copy, where everything is free.', kopX: 'You don\'t have a town to copy yet.', kopS: 'Copy · everything free', krea: 'Creative town', nimm: 'Use a copy',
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
const offen = async n => { try { return navigator.locks ? (await navigator.locks.query()).held.some(l => l.name === 'fogwick-auf:' + SAVE(n)) : false; } catch (e) { return false; } };

// ---------- Welche Welt? Vorausgewählt: die zuletzt gemeinsam gespielte, sonst eine neue mit Geld. Angelegt oder kopiert wird erst bei „Los geht's“ ----------
let wahl = null;   // { typ: 'alt', n } | { typ: 'neu', art, name } | { typ: 'kopie', q, name }, dazu text und bild für die Zeile
const altWahl = w => ({ typ: 'alt', n: w.n, name: w.name, bild: w.bild, text: infoT(w.k) + (w.mit.length ? ' · ' + T('mit', { n: w.mit.join(', ') }) : '') });
const gewaehlt = () => { if (wahl && wahl.typ === 'alt' && !lies(SAVE(wahl.n))) wahl = null; if (!wahl) { const w = welten().find(x => x.k); wahl = w ? altWahl(w) : { typ: 'neu', art: 'geld', name: '' }; } return wahl; };
const wText = w => w.typ === 'neu' ? T(w.art) : w.typ === 'kopie' ? T('kopS') : w.text, wName = w => w.name || T('neu');
function weltFuerStart() {   // für lobby.js: vor() legt die Welt bereit. Antwort '' = geht, 'welt' = gibt es nicht mehr, sonst ein Satz
  const w = gewaehlt(), n = w.typ === 'alt' ? w.n : frei(), name = w.name || T('welt', { n });
  return { n, neu: w.typ === 'neu', art: w.typ === 'alt' ? '' : w.typ === 'neu' ? w.art : 'frei', name,
    async vor() {
      if (w.typ === 'alt') return !lies(SAVE(n)) ? 'welt' : await offen(n) ? T('auf') : ''; if (!n || lies(SAVE(n)) !== null) return T('voll3');
      if (w.typ === 'neu') { if (!luft()) return T('platz'); putz(n); return zettelSetz(n, { name, art: w.art, t: Date.now() }) ? '' : T('platz'); }
      const raw = lies(w.q); if (!raw) return 'welt'; weg(FUELL); putz(n);   // Kopie: nur lesen und in den freien Platz schreiben; geht das nicht ganz, verschwindet der angefangene Rest wieder
      if (setz(SAVE(n), raw) && luft() && zettelSetz(n, { name, art: 'frei', t: Date.now() })) { wahl = altWahl(welten().find(x => x.n === n)); return ''; } putz(n); return T('platz');
    } };
}

// ---------- Fenster ----------
let sicht = 'haupt', meld = '', gut = false, von = false, delN = 0, delT = 0, eingabe = '', nameE = '';
const inh = $('ntInhalt'), kn = (a, t, ic, art, x) => '<button class="mbtn' + (art ? ' ' + art : '') + '" type="button" data-nt="' + a + '"' + (x || '') + '>' + (ic ? '<i data-ico="' + ic + '"></i>' : '') + '<span>' + esc(t) + '</span></button>', meldH = () => meld ? '<p class="onmeld' + (gut ? ' gut' : '') + '" role="status">' + esc(meld) + '</p>' : '';
const bildH = w => w.bild ? '<img' + (w.typ === 'kopie' ? ' class="haus"' : '') + ' alt="" src="' + w.bild + '">' : '<i data-ico="netz"></i>', h3 = k => '<h3 class="onh">' + esc(T(k)) + '</h3>', chip = (a, k) => '<button class="ntkl" type="button" data-nt="' + a + '">' + esc(T(k)) + '</button>';
const sichten = {
  haupt() {
    const w = gewaehlt(), L = LOBBY.teile();
    return ['Online', '<div class="lb' + (L.gast ? ' voll' : '') + '">' + L.sitze + '<div class="lbre">' + L.wen + '</div><div class="lbwo">' + h3('wo') + '<button class="ntgo" type="button" data-nt="wo">' + bildH(w) + '<span><b>' + esc(wName(w)) + '</b><small>' + esc(wText(w)) + '</small></span><em>' + esc(T('aend')) + '</em></button></div>'
      + '<div class="lbk">' + L.meld + L.los + (L.gast ? '' : '<div class="ntklein">' + chip('reinS', 'rein0') + (L.profil ? chip('freunde', 'fr0') : '') + '</div>') + '</div></div>'];
  },
  welt() {
    const l = welten(), voll = !frei(), w = gewaehlt(), art = k => '<button class="ntart' + (w.typ === 'neu' && w.art === k ? ' on' : '') + '" type="button" data-nt="art" data-art="' + k + '"><b>' + esc(T(k)) + '</b><small>' + esc(T(k + 'P')) + '</small></button>';
    return [T('weltT'), '<div class="ntsp"><section class="ntbau">' + h3('neu') + (voll ? '<p class="note">' + esc(T('voll3')) + '</p>' : '<input id="ntName" class="ntin" maxlength="20" autocomplete="off" autocapitalize="words" enterkeyhint="done" aria-label="' + esc(T('nameL')) + '" placeholder="' + esc(T('nameL')) + '" value="' + esc(nameE) + '"><div class="ntzwei">' + art('geld') + art('frei') + '</div>') + '</section>'
      + '<div class="ntre">' + (l.length ? '<section class="ntalt">' + h3('weiter') + '<div class="ntroll">' + l.map(x => '<div class="ntw" data-id="w' + x.n + '"><button class="ntgo' + (w.typ === 'alt' && w.n === x.n ? ' on' : '') + '" type="button" data-nt="alt" data-n="' + x.n + '"' + (x.k ? '' : ' disabled') + '>' + bildH(x) + '<span><b>' + esc(x.name) + '</b><small>' + esc(infoT(x.k)) + (x.mit.length ? ' · ' + esc(T('mit', { n: x.mit.join(', ') })) : '') + '</small></span></button><button class="chip' + (delN === x.n ? ' ntja' : '') + '" type="button" data-nt="del" data-n="' + x.n + '" title="' + esc(T('del')) + '" aria-label="' + esc(T('del')) + '">' + (delN === x.n ? esc(T('del2')) : '<i data-ico="bin"></i>') + '</button></div>').join('') + '</div></section>' : '')
      + meldH() + '<div class="ntzwei">' + kn('haupt', T('zur')) + kn('kopie', T('kopie'), 'copy', '', voll ? ' disabled' : '') + '</div></div></div>'];
  },
  kopie() {
    const l = []; for (let n = 1; n <= 4; n++) { const I = lies(M.sKey(n)) && M.slotInfo(n); if (I && I.ok) l.push({ q: M.sKey(n), name: I.name, k: { d: I.day, p: I.pop }, bild: M.houseURL(M.COLS[I.c]) }); }
    if (M.kreaOk() && lies(K_KREA)) { const k = kopf(lies(K_KREA)); if (k) l.push({ q: K_KREA, name: T('krea'), k, bild: M.houseURL('#7d97c4') }); }
    return [T('kopT'), '<p class="ntgut">' + esc(T('kopP')) + '</p>' + (l.length ? '<div class="ntroll">' + l.map(s => '<button class="ntgo" type="button" data-nt="nimm" data-q="' + s.q + '" data-name="' + esc(s.name) + '"><img class="haus" alt="" src="' + s.bild + '"><span><b>' + esc(s.name) + '</b><small>' + esc(infoT(s.k)) + '</small></span><em>' + esc(T('nimm')) + '</em></button>').join('') + '</div>' : '<p>' + esc(T('kopX')) + '</p>') + meldH() + '<div class="ntzwei">' + kn('wo', T('zur')) + '</div>'];
  },
  rein: () => [T('reinT'), '<p class="note">' + esc(T('reinP')) + '</p><input id="ntCode" class="ntin" maxlength="300" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="' + esc(T('einlPh')) + '" aria-label="' + esc(T('einlPh')) + '" value="' + esc(eingabe) + '">' + meldH() + '<div class="ntzwei">' + kn('haupt', T('zur')) + kn('rein', T('rein'), 'cont', 'pri') + '</div>'],
};
const merkE = () => { const c = $('ntCode'), n = $('ntName'); if (c) eingabe = c.value; if (n) nameE = n.value; };   // Getipptes übersteht jedes neue Zeichnen
function mal() { merkE(); const [t, h] = sichten[sicht](); if ($('hNetz').textContent !== t) $('hNetz').textContent = t; if (inh.dataset.s === sicht && inh.firstElementChild && (sicht === 'haupt' || sicht === 'lobby')) return M.flick(inh, h); inh.dataset.s = sicht; inh.innerHTML = h; M.paintIcons(inh); }
function zu(s, m, g) { sicht = s; meld = m || ''; gut = !!g; delN = 0; mal(); inh.scrollTop = 0; }
function auf() { if (!sichtbar() || !window.LOBBY) return; setz(K_AN, '1'); von = false; inh.innerHTML = ''; eingabe = nameE = ''; wahl = null; sicht = 'haupt'; const p = LOBBY.beginn(); zu('haupt'); M.open('pNetz'); return p; }
const waehle = w => { M.blip(); wahl = w; zu('haupt'); LOBBY.weltNeu(); };
const TAT = {
  haupt() { M.blip('back'); zu('haupt'); }, kopie() { M.blip(); zu('kopie'); }, wo() { M.blip(); zu('welt'); }, reinS() { M.blip(); zu('rein'); if (matchMedia('(pointer: fine)').matches) $('ntCode').focus(); },
  art(b) { waehle({ typ: 'neu', art: b.dataset.art === 'frei' ? 'frei' : 'geld', name: $('ntName').value.trim().slice(0, 20) }); },
  async alt(b) { const n = +b.dataset.n, w = welten().find(x => x.n === n); if (!w || !w.k) return zu('welt'); if (await offen(n)) return zu('welt', T('auf')); waehle(altWahl(w)); },
  del(b) {   // zweimal tippen
    const n = +b.dataset.n; if (delN !== n) { M.blip(); delN = n; delT = performance.now(); mal(); setTimeout(() => { if (delN === n && performance.now() - delT > 4900 && M.ist('pNetz') && sicht === 'welt') { delN = 0; mal(); } }, 5000); return; }
    if (performance.now() - delT < 350) return; offen(n).then(o => { if (o) return zu('welt', T('auf')); const w = welten().find(x => x.n === n); putz(n); if (wahl && wahl.n === n) { wahl = null; LOBBY.weltNeu(); } M.blip('back'); zu('welt', T('delOk', { n: w ? w.name : '' }), true); });
  },
  nimm(b) { if (!frei()) return zu('welt', T('voll3')); if (!lies(b.dataset.q)) return zu('kopie', T('kopX')); waehle({ typ: 'kopie', q: b.dataset.q, name: b.dataset.name.slice(0, 20), bild: b.querySelector('img').src }); },
  rein() {
    const v = eingabe = $('ntCode').value.trim(), c = ((/zb=([0-9A-Za-z-]+)/.exec(v) || [0, v])[1]).toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (!/^[2-9A-HJ-NP-Z]{24}$/.test(c)) return zu('rein', T(/^FOG|[#&]f=/i.test(v) && F && F.an() ? 'codeF' : 'codeX')); eingabe = $('ntCode').value = ''; M.close(true); M.spiel('?zusammen=1#zb=' + c);
  },
  freunde() { M.blip(); von = true; FREUNDE.auf(); }, profil() { von = true; ONLINE.profil(); },
};
inh.addEventListener('click', e => { const b = e.target.closest('[data-nt]'); if (!b || b.disabled || M.spaet()) return; TAT[b.dataset.nt](b); });
inh.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return; e.preventDefault(); e.target.blur(); if (e.target.id === 'ntCode') TAT.rein(); });
inh.addEventListener('focusin', e => { if (e.target.tagName === 'INPUT') document.body.classList.add('kbd'); }); inh.addEventListener('focusout', () => setTimeout(() => document.body.classList.remove('kbd'), 150));
$('menu').addEventListener('click', () => { von = false; }, true);
window.ONLINETAB = { sichtbar: () => sichtbar() && !!window.LOBBY, auf, hak: { sichten, TAT, zu, mal, kn, los, weltFuerStart, servername: () => gewaehlt().name, sicht: () => sicht, setz: x => { sicht = x; meld = ''; }, von: () => { von = true; } }, /* 64-LOBBY */ sprache() { if (window.LOBBY) LOBBY.sprache(); if (M.ist('pNetz')) { if (wahl && wahl.typ === 'alt') wahl = altWahl(welten().find(x => x.n === wahl.n)); mal(); } }, zurueck(id) { if (!von || (id !== 'pFr' && id !== 'pOn')) return false; auf(); return true; }, welten, frei };
})();
