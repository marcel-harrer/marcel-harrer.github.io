// lobby.js – 64-LOBBY, vereinfacht mit 68-POST: die Sitzung im Reiter „Online“. Zwei Plätze, Freunde mit einem Tipp einladen, „Los geht's“.
// Die Lobby am Server geht beim Öffnen des Reiters still auf (nur so weiß man, wer gerade da ist) und beim Schließen wieder zu. Der Gastgeber sieht sie als Teil des einen Bildschirms (onlinetab.js, haupt), der Gast als eigene Seite (lobby).
// Läuft nur im Hauptmenü. Das Spiel liegt dort in einem Rahmen, darum kann das kleine Einladungs-Banner auch über einer laufenden Stadt stehen.
// Baut auf FWO (online-sync.js), FWFR/FREUNDE (Freunde), ONLINETAB.hak (Ansichten), POST (post.js, Nachrichten) und spiel/js/zusammen.js (das eigentliche gemeinsame Bauen). Server: online/lobby.sql, für Welt ändern und „Bescheid geben“ online/post.sql.
// Abfragen: im Reiter alle 3 s, sonst alle 12 s, bei verborgenem Fenster gar nicht, bei Fehlern immer seltener. Ohne Online-Schalter oder Profil: kein Aufruf.
(function () {
'use strict';
const F = window.FWO, FR = window.FWFR, NT = window.ONLINETAB, M = window.MH && MH.menue, $ = id => document.getElementById(id); if (!F || !FR || !NT || !M || window.FOGWICK_DEMO) return;
const H = NT.hak, esc = M.esc, inh = $('ntInhalt'), spielF = $('game'), jetzt = () => Date.now(), K_AUS = 'fogwick_lobby_aus', S_UEB = 'fogwick_lobby', S_DRIN = 'fogwick_lobby_drin';   // S_UEB: Übergabe an zusammen.js
const TX = {
  de: {
    host: 'Gastgeber', du: 'Du', platz: 'Freier Platz', platzP: 'für einen Freund', da: 'Ist da', weg: 'Kurz weg', holen: 'Wen lädst du ein?', da0: 'Gerade da', da1: 'Baut gerade mit jemandem', nicht: 'Nicht da', wartet: 'Wartet · {z}', neinS: 'Kann gerade nicht', stumm: 'Keine Antwort', einl: 'Einladen', zurueckz: 'Zurückziehen', raus: 'Platz frei machen', besch: 'Bescheid geben', beschS: 'Bescheid geschickt',
    link: 'Link schicken', los: 'Los geht\'s', allein: 'Schon allein anfangen', geh: 'Aufstehen', gastT: 'Du bist dabei', gastP: '{n} startet gleich. Dann öffnet sich die Welt bei euch beiden von selbst.', hostWeg: '{n} ist kurz weg. Der Platz bleibt noch ein wenig frei.', laedt: 'Einen Moment …',
    keine: 'Noch keine Freunde in deiner Liste.', finden: 'Freunde finden', ohne: 'Mit einem Profil lädst du Freunde mit einem Tipp ein.', nurLink: 'Schick einem Freund den Link.', profil: 'Zum Profil', netz: 'Deine Freunde sind gerade nicht erreichbar. Der Link geht trotzdem.', anders: 'Du hast „Online“ gerade auf einem anderen Gerät offen.', hier: 'Hier weitermachen',
    m_da: '{n} sitzt jetzt bei dir. Es kann losgehen!', m_gegangen: '{n} ist wieder gegangen.', m_nein: '{n} kann gerade nicht.', m_stumm: '{n} hat nicht geantwortet.', m_zu: '{n} hat die Sitzung geschlossen.', m_ab: 'Die Verbindung zu {n} ist abgerissen.', m_selbst: 'Deine Einladung ist zurückgezogen.', m_eing: '{n} ist eingeladen.', m_besch: '{n} sieht es bei den Nachrichten.', m_mit: 'Du baust gerade schon mit jemandem.', m_such: 'Gerade keine Verbindung. Ich versuche es weiter …', m_gehst: 'Du bist aufgestanden.', m_vorbei: 'Diese Einladung gilt nicht mehr.', m_voll: 'Da war jemand schneller. Der Platz ist schon besetzt.', m_link: 'Link kopiert. Schick ihn deinem Freund und tippe dann auf „Los geht\'s“.', m_linkT: 'Link geteilt. Tippe auf „Los geht\'s“, dann kann dein Freund dazukommen.', m_linkX: 'Kopieren ging nicht. Der Code lautet: {c}', m_speicher: 'Deine Stadt ließ sich gerade nicht speichern. Du bleibst hier, es ist nichts verloren.', m_welt: 'Diese Welt gibt es nicht mehr. Such bitte eine andere aus.',
    f_nichtda: '{n} ist gerade nicht mehr da.', f_besetzt: '{n} baut gerade mit jemandem.', f_bald: 'Das war oft hintereinander. Warte bitte ein bisschen.', f_viele: 'Fünf Einladungen sind schon unterwegs.', f_voll: 'Der zweite Platz ist schon besetzt.', f_leer: 'Gerade ist niemand mehr auf dem zweiten Platz.', f_fehlt: 'Ihr seid nicht mehr befreundet.', f_netz: 'Gerade keine Verbindung. Versuch es bitte gleich noch einmal.',
    ruft: 'lädt dich ein:', ohneName: 'eine gemeinsame Welt', ja: 'Mitmachen', nein: 'Nein danke', sicht: 'Freunde sehen, dass ich da bin, und dürfen mich einladen', teilT: 'Bau mit mir in Fogwick!',
  },
  en: {
    host: 'Host', du: 'You', platz: 'Free seat', platzP: 'for a friend', da: 'Is here', weg: 'Away for a moment', holen: 'Who do you invite?', da0: 'Here right now', da1: 'Building with someone', nicht: 'Not here', wartet: 'Waiting · {z}', neinS: 'Can\'t right now', stumm: 'No answer', einl: 'Invite', zurueckz: 'Withdraw', raus: 'Free the seat', besch: 'Let them know', beschS: 'Message left',
    link: 'Send link', los: 'Let\'s go', allein: 'Start alone already', geh: 'Get up', gastT: 'You\'re in', gastP: '{n} is about to start. The world then opens for both of you by itself.', hostWeg: '{n} is away for a moment. The seat stays yours a little longer.', laedt: 'One moment …',
    keine: 'No friends in your list yet.', finden: 'Find friends', ohne: 'With a profile you invite friends with one tap.', nurLink: 'Send the link to a friend.', profil: 'Go to profile', netz: 'Your friends can\'t be reached right now. The link still works.', anders: 'You have “Online” open on another device right now.', hier: 'Continue here',
    m_da: '{n} is sitting with you now. Ready to go!', m_gegangen: '{n} has left again.', m_nein: '{n} can\'t right now.', m_stumm: '{n} didn\'t answer.', m_zu: '{n} has closed the session.', m_ab: 'The connection to {n} was lost.', m_selbst: 'Your invitation is withdrawn.', m_eing: '{n} is invited.', m_besch: '{n} will see it in the messages.', m_mit: 'You are already building with someone.', m_such: 'No connection right now. Still trying …', m_gehst: 'You got up.', m_vorbei: 'This invitation is no longer valid.', m_voll: 'Someone was faster. The seat is taken.', m_link: 'Link copied. Send it to your friend, then tap “Let\'s go”.', m_linkT: 'Link shared. Tap “Let\'s go” so your friend can join.', m_linkX: 'Copying failed. The code is: {c}', m_speicher: 'Your town couldn\'t be saved just now. You stay here, nothing is lost.', m_welt: 'That world no longer exists. Please pick another one.',
    f_nichtda: '{n} is no longer here.', f_besetzt: '{n} is building with someone.', f_bald: 'That was a lot in a row. Please wait a bit.', f_viele: 'Five invitations are already on their way.', f_voll: 'The second seat is already taken.', f_leer: 'Nobody is on the second seat any more.', f_fehlt: 'You are no longer friends.', f_netz: 'No connection right now. Please try again in a moment.',
    ruft: 'invites you:', ohneName: 'a shared world', ja: 'Join in', nein: 'No thanks', sicht: 'Friends can see I\'m here and invite me', teilT: 'Build with me in Fogwick!',
  },
};
const sprach = () => { try { const l = !spielF.hidden && spielF.contentWindow.document.documentElement.lang; if (l === 'de' || l === 'en') return l; } catch (e) { /* egal */ } return M.lang(); },   // im Spiel gilt dessen Sprache
  T = (k, o) => M.fill((TX[sprach()] || TX.en)[k] || k, o || {}), fehler = (r, n) => T(TX.de['f_' + r.err] ? 'f_' + r.err : 'f_netz', { n: n || '' });
const ss = { lies(k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } }, setz(k, v) { try { if (v) sessionStorage.setItem(k, JSON.stringify(v)); else sessionStorage.removeItem(k); return true; } catch (e) { return false; } } };
const ich = () => F.P() || {}, imSpiel = () => !spielF.hidden, W = () => { try { return imSpiel() ? spielF.contentWindow : null; } catch (e) { return null; } };

// ---------- Bilder ----------
const STUHL = ['....dddddddd....', '....dhhhhhhd....', '....dhddddhd....', '....dhhhhhhd....', '....dhddddhd....', '....dhhhhhhd....', '....dhddddhd....', '....dhhhhhhd....', '...drrrrrrrrd...', '..drpppppppprd..', '..drrrrrrrrrrd..', '..dhhhhhhhhhhd..', '..dhd......dhd..', '..dhd......dhd..', '..dhd......dhd..', '..ddd......ddd..'];
const PAL = { d: '#5a3420', h: '#a8703c', r: '#b8453a', p: '#e0796a' }; let stuhl = '';
const stuhlBild = () => { if (stuhl) return stuhl; const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); STUHL.forEach((r, j) => [...r].forEach((z, i) => { if (PAL[z]) { x.fillStyle = PAL[z]; x.fillRect(i, j, 1, 1); } })); return stuhl = c.toDataURL(); };
const por = n => '<img class="frp" alt="" src="' + FR.portrait(n | 0) + '">', punkt = a => '<i class="lbp' + (a ? ' ' + a : '') + '"></i>', nam = x => esc(x.name) + (x.zeichen ? '<i>#' + esc(x.zeichen) + '</i>' : '');

const css = document.createElement('style'); css.textContent = `
#ntInhalt>.lb{display:flex;flex-direction:column;gap:9px;min-height:0;flex:0 1 auto}.lb>*{flex:none}.lb p{margin:0}
.lbw{display:flex;align-items:center;gap:10px;min-height:44px}.lbw img,.lbw>i[data-ico]{flex:none;width:64px;height:40px;object-fit:cover;border:2px solid #8a6a3a;border-radius:3px;background-color:#34486a}.lbw>i[data-ico]{background-size:28px}.lbw b{font-weight:400;font-size:1.2em;line-height:1.02;color:var(--gold);overflow-wrap:anywhere}
.lbs{display:grid;grid-template-columns:1fr 1fr;gap:9px}.lbs>div{position:relative;display:flex;align-items:center;gap:9px;min-height:66px;padding:6px 8px;color:var(--paper-ink);background:linear-gradient(var(--paper),var(--paper2));border:2px solid #f8e09a;box-shadow:inset 0 0 0 2px #fff8e2,0 2px 0 #0a0603;border-radius:3px;min-width:0}
.lbs>div.leer{color:#d8c49a;background:#0003;border:2px dashed var(--brass);box-shadow:none}.lbs img{flex:none;width:48px;height:48px;image-rendering:pixelated}.lbs .leer img{opacity:.85}.lbs span{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.lbs b{font-weight:400;font-size:1.08em;line-height:1;color:#7a2e1c;overflow-wrap:anywhere}.lbs .leer b{color:var(--gold)}.lbs small{font:calc(var(--fs)*.84)/1.05 Vt,ui-monospace,monospace}.lbs b i{display:none}
.lbs .chip{position:absolute;right:-5px;top:-7px;width:44px;height:44px;min-width:44px;min-height:44px;padding:0;background:none;border:0;box-shadow:none}.lbs .chip i{width:26px;height:26px;padding:4px;box-sizing:border-box;background-color:#3e2917;border:2px solid var(--brass);border-radius:3px;background-origin:content-box;background-size:contain}
.lbs>div.neu{animation:lbda .5s cubic-bezier(.2,1.4,.4,1)}@keyframes lbda{from{transform:scale(.9)}}
.lbp{display:inline-block;width:10px;height:10px;border-radius:50%;background:#6fc24e;box-shadow:0 0 0 2px #1c2f12,0 0 6px #8fe06a;margin:0 7px 0 2px;vertical-align:-1px}.lbp.w{background:#e0a02a;box-shadow:0 0 0 2px #3b2010}.lbp.a{background:#8a7c6a;box-shadow:0 0 0 2px #2a1c10}
.lb .lbre{display:flex;flex-direction:column;gap:6px;min-height:0;flex:0 1 auto}#ntInhalt .lbre>.onh{margin:4px 52px 0 0;flex:none}.lbr .fr1{padding:5px 6px 5px 7px}.lbr .fr1.fern>.frp,.lbr .fr1.fern>span{opacity:.62}.lbr .fr1 .frp{width:42px;height:42px}#pNetz .lbr .mbtn{font-size:1em;min-height:44px;flex:none}.lbre .ntvoll{align-self:stretch}
.lbk{display:flex;flex-direction:column;gap:8px}.lbmeld{min-height:0}
#ntEinl{flex:none;display:flex;flex-direction:column;gap:6px;margin-bottom:8px}#ntEinl[hidden]{display:none}
.lbe{display:flex;flex-wrap:wrap;align-items:center;gap:7px 10px;padding:8px 10px;color:var(--paper-ink);background:linear-gradient(var(--paper),var(--paper2));border:3px solid #f0b04a;box-shadow:inset 0 0 0 2px #fff8e2,0 0 0 2px #3a2010,0 5px 12px #0008;border-radius:4px}.lbe .frp{width:44px;height:44px}
.lbe>p{flex:1 1 170px;margin:0;line-height:1.08}.lbe b{font-weight:400;color:#7a2e1c;overflow-wrap:anywhere}.lbe .z{flex:1 1 190px;display:flex;gap:8px}.lbe .z .mbtn{flex:1 1 auto;min-height:44px;font-size:1em;padding:4px 8px;white-space:nowrap}
#lbBanner{position:fixed;z-index:55;max-width:calc(100vw - 16px);animation:lbauf .28s ease-out;touch-action:manipulation}#lbBanner[hidden]{display:none}@keyframes lbauf{from{opacity:0;transform:translateY(-10px)}}#lbBanner.wort .lbe>p{text-align:center}
.lbsi{display:flex;align-items:center;gap:8px;min-height:44px}.lbsi span{flex:1;font-size:.95em;line-height:1.08;color:#e8d8b0}.lbsi .tog{min-width:72px;flex:none}
@media (max-width:400px){.lbs>div{padding:5px 6px;gap:7px}.lbs img{width:42px;height:42px}.lbr .fr1>.mbtn{padding:4px 8px}.lbr .fr1>span{flex-basis:90px}}
@media (max-width:430px) and (max-height:700px){#ntInhalt>.lb{gap:7px}.lbs>div{min-height:58px}.lbw{min-height:36px}.lbw img,.lbw>i[data-ico]{height:34px;width:54px}.lbk{gap:6px}}
.lbwo{display:flex;flex-direction:column;gap:5px}.lbre>.lbli{flex:none;align-self:stretch}
@media (max-height:480px) and (min-width:600px){#ntInhalt>.lb:not(.gast):not(.voll){display:grid;grid-template-columns:1fr 1.05fr;grid-template-rows:auto auto minmax(0,1fr);gap:8px 18px;height:300px;max-height:calc(100dvh - 84px)}.lb .ntklein{position:absolute;top:8px;right:68px;gap:26px}.lbs .leer small,.lbwo>.onh{display:none}#pNetz h2{margin-bottom:9px}.lb:not(.gast):not(.voll)>*{grid-column:1}.lb:not(.gast):not(.voll)>.lbk{align-self:end}.lb:not(.gast):not(.voll)>.lbre{grid-column:2;grid-row:1/4}#ntInhalt .lbre>.onh{margin:0}#ntEinl .lbe{padding:4px 8px}#ntEinl:not([hidden])~#ntInhalt>.lb:not(.gast):not(.voll){height:226px}}
html.big .lbe .z{flex-basis:270px}@media (max-height:700px) and (max-width:599px){.lbs .leer small,.lb .lbwo>.onh{display:none}#ntEinl:not([hidden])~#ntInhalt .lbwo,#ntEinl:not([hidden])~#ntInhalt .ntklein{display:none}}
@media (prefers-reduced-motion:reduce){#lbBanner,.lbs>div.neu{animation:none}}`; document.head.appendChild(css);
{ const d = document.createElement('div'); d.id = 'ntEinl'; d.hidden = true; $('pNetz').insertBefore(d, inh); const b = document.createElement('div'); b.id = 'lbBanner'; b.hidden = true; b.setAttribute('role', 'status'); document.body.appendChild(b); }
const kBox = $('ntEinl'), ban = $('lbBanner');

// ---------- Zustand ----------
let drin = '', rolle = '', B = null, WE = null, lm = '', lgut = false, weiter = false, seq = 0, linkS = false, erreich = '', hostOk = 0, gastNeu = 0, startP = null, danach = '';   // drin = Kennung der Lobby am Server · B = was der Server zuletzt sagte · WE = meine offene Sitzung als Gastgeber · erreich = '' lädt, 'ja', 'nein', 'anders'
let einl = [], weggetippt = new Set(), t = 0, fehl = 0, laeuft = false, nochmal = false, unsicht = F.lies(K_AUS) === '1', taetig = false;
const rpc = (fn, a) => FR.rpc(fn, a), aktiv = () => F.an() && !!F.P() && NT.sichtbar(), freunde = () => (window.FREUNDE && FREUNDE.liste && FREUNDE.liste.freunde) || [], frName = id => (freunde().find(x => x.id === id) || {}).name || '';
const inLobby = () => M.ist('pNetz') && (H.sicht() === 'haupt' || H.sicht() === 'lobby'), zufall = n => { let s = ''; for (const x of crypto.getRandomValues(new Uint8Array(n))) s += '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[x & 31]; return s; };
const setDrin = (id, r) => { drin = id || ''; rolle = r || ''; ss.setz(S_DRIN, drin ? { r: rolle, id: drin } : null); }, wo = () => { const w = W(); try { return w && w.ZUSAMMEN && (w.ZUSAMMEN.gast || w.ZUSAMMEN.lt) ? 1 : 0; } catch (e) { return 0; } };

// ---------- Abfrage ----------
function plan(ms) { clearTimeout(t); if (!document.hidden) t = setTimeout(frag, ms == null ? (drin ? 3000 * Math.min(4, 1 + fehl) : Math.min(600000, 12000 * Math.pow(2, fehl))) : ms); }
async function frag(sichtbar) {
  if (laeuft) { if (sichtbar == null) { nochmal = true; return; } while (laeuft) await new Promise(ok => setTimeout(ok, 60)); } clearTimeout(t); if (document.hidden) return; if (!aktiv() || (unsicht && !drin && sichtbar == null && !M.ist('pNetz'))) { fehl = 0; einlNeu([]); return plan(12000); }
  laeuft = true; const s0 = seq, d0 = drin, r = await rpc('fw_lobby', { p_wo: wo(), p_drin: d0 || null, p_sichtbar: sichtbar == null ? null : sichtbar }); laeuft = false;
  if (!r.ok) { fehl = /find the function|not found|does not exist/i.test(r.was || '') ? 6 : Math.min(6, fehl + 1); if (drin && fehl === 2) sag(T('m_such')); }   // Server kennt die Lobby noch nicht: ganz selten nachsehen
  else { if (lm && lm === T('m_such')) lm = ''; fehl = 0; unsicht = !r.sichtbar; F.schreib(K_AUS, unsicht ? '1' : '0'); if (seq === s0) { einlNeu(r.einl || [], true); if (d0 && d0 === drin) lobbyNeu(r.lobby); } }
  if (nochmal) { nochmal = false; plan(50); } else plan(); return r;
}
async function tat(was, id, text) { seq++; const r = await rpc('fw_lobby_tat', { p_was: was, p_id: id || null, p_text: text || null }); seq++; return r; }
document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(t); else { fehl = Math.min(fehl, 1); frag(); } });

// ---------- Was der Server über die Lobby sagt ----------
function lobbyNeu(l) {
  const a = B; B = l;
  if (!l) {
    const r = rolle, n = a && (r === 'gast' ? a.host : a.gast), lang = jetzt() - hostOk > 150000; setDrin('');
    if (r === 'host') { if (!WE) return; if (lang) { if (n) sag(T('m_gegangen', { n: n.name })); return void oeffne(); } erreich = 'anders'; return mal(); }   // lange im Hintergrund: einfach wieder aufmachen; sonst hat ein anderes eigenes Gerät übernommen
    return raus(T(a && a.host.weg ? 'm_ab' : 'm_zu', { n: n ? n.name : '' }));
  }
  hostOk = jetzt();
  if (l.ich === 'gast') { if (l.stand === 'los' && l.code) return gastLos(l); return mal(); }
  if (l.gast && !(a && a.gast)) { gastNeu = jetzt(); M.blip('go'); sag(T('m_da', { n: l.gast.name }), true); } else if (!l.gast && a && a.gast) { M.blip('back'); sag(T('m_gegangen', { n: a.gast.name })); }
  else if (a) for (const id in l.einl) { const v = a.einl[id], e = l.einl[id]; if (!v || v.stand !== 'offen' || !v.sek) continue; if (e.stand === 'nein') sag(T('m_nein', { n: frName(id) })); else if (e.stand === 'offen' && !e.sek) sag(T('m_stumm', { n: frName(id) })); }
  mal();
}
function sag(x, gut) { lm = x || ''; lgut = !!gut; if (inLobby()) mal(); else if (x && !M.ist('pNetz')) zeigWort(x); }   // auf einer Unterseite: steht beim Zurückgehen da
function raus(x) { B = null; WE = null; H.setz('haupt'); if (M.ist('pNetz')) { beginn(x); mal(); } else if (x) zeigWort(x); }   // der Gast fällt auf den einen Bildschirm zurück

// ---------- Ansicht ----------
const uhr = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); let gemaltT = 0;
const ruf = { alle: () => ss.lies('fogwick_post_ruf') || {}, war: id => jetzt() - (ruf.alle()[id] || 0) < 3600000, merk(id) { const o = ruf.alle(); o[id] = jetzt(); ss.setz('fogwick_post_ruf', o); } }, postOk = () => !!window.POST && POST.da();   // 68-POST
function zeile(x) {
  const w = B && B.da ? B.da[x.id] : undefined, e = B && B.einl ? B.einl[x.id] : null, off = e && e.stand === 'offen' && e.sek > 0, sek = off ? Math.max(1, e.sek - Math.round((jetzt() - gemaltT) / 1000)) : 0, gerufen = w !== 0 && !off && ruf.war(x.id);
  const txt = off ? T('wartet', { z: uhr(sek) }) : gerufen ? T('beschS') : e && e.stand === 'nein' && w === 0 ? T('neinS') : e && e.stand === 'offen' && w === 0 ? T('stumm') : T(w === 0 ? 'da0' : w === 1 ? 'da1' : 'nicht');
  return '<div class="fr1' + (w == null && !off ? ' fern' : '') + '" data-id="' + esc(x.id) + '">' + por(x.bild) + '<span><b>' + nam(x) + '</b><small>' + punkt(off ? 'w' : w === 0 ? '' : w === 1 ? 'w' : 'a') + esc(txt) + '</small></span>' + (off ? H.kn('lbZur', T('zurueckz')) : w === 0 ? H.kn('lbEinl', T('einl'), '', 'pri') : postOk() && !gerufen ? H.kn('lbRuf', T('besch')) : '') + '</div>';
}
function platz(x, u, leer, chip) { return leer ? '<div class="leer"><img alt="" src="' + stuhlBild() + '"><span><b>' + esc(T('platz')) + '</b><small>' + esc(T('platzP')) + '</small></span></div>' : '<div' + (chip && jetzt() - gastNeu < 900 ? ' class="neu"' : '') + '><img alt="" src="' + FR.portrait(x.bild | 0) + '"><span><b>' + nam(x) + '</b><small>' + u + '</small></span>' + (chip || '') + '</div>'; }
const meldH = () => lm ? '<p class="onmeld' + (lgut ? ' gut' : '') + '" role="status">' + esc(lm) + '</p>' : '', spieler = () => { try { return String(JSON.parse(F.lies('fogwick_player') || '{}').name || '').slice(0, 16); } catch (e) { return ''; } };
// Bausteine für den einen Bildschirm (onlinetab.js, haupt)
function teile() {
  const p = ich(), g = B && rolle === 'host' && B.gast, prof = !!F.P(), da = x => { const w = B && B.da ? B.da[x.id] : undefined; return w === 0 ? 0 : w === 1 ? 1 : 2; }, l = freunde().slice().sort((a, b) => da(a) - da(b)), li = H.kn('lbLink', T('link'), 'copy', 'lbli'), note = k => '<p class="note">' + esc(T(k)) + '</p>'; let r;
  const wart = B && B.einl && Object.values(B.einl).some(e => e.stand === 'offen' && e.sek > 0);
  if (g) r = ''; else if (!F.an()) r = note('nurLink') + li; else if (!prof) r = note('ohne') + '<div class="ntzwei">' + H.kn('profil', T('profil'), 'prof') + H.kn('lbLink', T('link'), 'copy') + '</div>'; else if (erreich === 'anders') r = note('anders') + H.kn('lbHier', T('hier'), 'cont', 'ntvoll') + li; else if (erreich === 'nein') r = note('netz') + li; else if (!(window.FREUNDE && FREUNDE.liste) || !B) r = note('laedt') + li;
  else if (!l.length) r = note('keine') + '<div class="ntzwei">' + H.kn('lbFind', T('finden'), 'lupe', 'pri') + H.kn('lbLink', T('link'), 'copy') + '</div>'; else r = '<div class="ntroll lbr">' + l.map(zeile).join('') + '</div>' + li;
  return { gast: !!g, profil: prof && !!window.FREUNDE, meld: meldH(), wen: r && '<h3 class="onh">' + esc(T('holen')) + '</h3>' + r, los: H.kn('lbLos', T(wart ? 'allein' : 'los'), 'cont', wart ? '' : 'pri'),
    sitze: '<div class="lbs">' + platz({ name: p.name || spieler() || T('du'), bild: p.bild }, punkt('') + esc(T('du')), false) + (g ? platz(g, punkt(g.weg ? 'w' : '') + esc(T(g.weg ? 'weg' : 'da')), false, '<button class="chip" type="button" data-nt="lbPlatz" title="' + esc(T('raus')) + '" aria-label="' + esc(T('raus')) + '"><i data-ico="x"></i></button>') : platz(null, '', true)) + '</div>' };
}
H.sichten.lobby = () => {   // der Gast
  const p = ich(), h = B ? B.host : { name: '' }; return [T('gastT'), '<div class="lb gast"><div class="lbw"><i data-ico="netz"></i><b>' + esc(B && B.welt || T('ohneName')) + '</b></div><div class="lbs">' + platz(h, punkt(h.weg ? 'w' : '') + esc(T(h.weg ? 'weg' : 'host')), false) + platz(p, punkt('') + esc(T('du')), false) + '</div><div class="lbre"><p>' + esc(T(h.weg ? 'hostWeg' : 'gastP', { n: h.name })) + '</p></div><div class="lbk">' + meldH() + H.kn('lbZu', T('geh')) + '</div></div>'];
};
function mal() { if (!inLobby()) return; if (B && !B._t) B._t = jetzt(); gemaltT = B ? B._t : 0; /* Zeitpunkt der letzten Antwort: davon zählen die Restzeiten herunter */ H.mal(); }
setInterval(() => { if (inLobby() && B && B.einl && !document.hidden && Object.values(B.einl).some(e => e.stand === 'offen' && e.sek > 0)) mal(); }, 1000);

// ---------- Gastgeber ----------
async function oeffne() {   // Lobby am Server anmelden und Freundesliste holen; klappt das nicht, bleibt der Link
  if (!aktiv() || !WE) return; const w = WE; erreich = ''; const [r] = await Promise.all([tat('auf', null, H.servername()), window.FREUNDE ? FREUNDE.laden() : null, window.POST ? POST.frag() : null]); if (WE !== w || weiter) { if (r.ok && !WE && !drin) tat('zu'); return; }
  erreich = r.ok ? 'ja' : 'nein'; if (r.ok) { hostOk = jetzt(); setDrin(r.lobby.id, 'host'); B = r.lobby; } mal(); plan(r.ok ? 1500 : null);
}
function beginn(x) { if (drin) tat(rolle === 'host' ? 'zu' : 'gehen', drin); setDrin(''); B = null; WE = { code: zufall(24) }; rolle = 'host'; lm = x || ''; lgut = false; linkS = false; erreich = ''; weiter = false; return startP = oeffne(); }   // der Reiter „Online“ geht auf
// Andere Welt ausgesucht: der Name wandert mit, ein Gast sieht ihn sofort. Kennt der Server das noch nicht und wartet niemand, geht die Lobby einfach mit dem neuen Namen neu auf
let weltT = 0; async function weltNeu() {
  if (!drin || rolle !== 'host') return; const nr = ++weltT, r = await rpc('fw_lobby_welt', { p_text: H.servername() || null }); if (nr !== weltT || r.ok || rolle !== 'host' || !drin) return;
  if (!B || (!B.gast && !Object.keys(B.einl || {}).length)) oeffne();
}
const linkVon = c => (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? location.origin + location.pathname.replace(/[^/]*$/, '') + 'spiel/index.html' : 'https://marcel-harrer.github.io/fogwick/spiel/index.html') + '?zusammen=1#zb=' + c;   // gleicher Link wie in zusammen.js
function verlassen() {   // Antwort: 'gast', 'host' (jemand saß da oder war eingeladen) oder ''
  const r = rolle, id = drin, wer = r === 'gast' ? r : r === 'host' && B && (B.gast || Object.values(B.einl || {}).some(e => e.stand === 'offen' && e.sek > 0)) ? r : ''; setDrin(''); B = null; WE = null; lm = ''; if (id) tat(r === 'host' ? 'zu' : 'gehen', id); return wer;
}
async function einladen(id) {
  const n = frName(id); if (startP) await startP; if (!drin && WE) await oeffne(); let r = await tat('einladen', id); if (r.err === 'zu' && WE) { await oeffne(); r = await tat('einladen', id); }
  if (r.ok) { M.blip('go'); if (drin) { B = r.lobby; sag(T('m_eing', { n }), true); } } else sag(fehler(r, n)); plan(1500); return r;
}
async function bescheid(id) {   // 68-POST: landet bei den Nachrichten, auch wenn der Freund nicht da ist
  const n = frName(id), r = await POST.bescheid(id, H.servername()); if (r.ok) { M.blip('go'); ruf.merk(id); sag(T('m_besch', { n }), true); } else sag(fehler(r, n)); return r;
}
async function rufe(id) {   // „Zurück-einladen“ aus den Nachrichten: ist der Freund da, geht die Einladung live hinaus, sonst bekommt er Bescheid
  if (wo()) return zeigWort(T('m_mit')); if (imSpiel()) { if (!gesichert(W())) return zeigWort(T('m_speicher')); danach = id; M.close(true); window.postMessage({ fogwick: 'mainmenu', lobby: 1 }, '*'); return; }
  await NT.auf(); if (!M.ist('pNetz') || !WE) return; if (!frName(id)) return sag(T('f_fehlt')); if (B && B.da && B.da[id] === 0) return einladen(id); if (postOk()) return bescheid(id); sag(T('f_nichtda', { n: frName(id) }));
}
Object.assign(H.TAT, {
  lbZu() { M.blip('back'); verlassen(); H.setz('haupt'); beginn(T('m_gehst')); mal(); }, lbFind() { M.blip(); H.von(); FREUNDE.auf('such'); }, lbHier() { M.blip(); beginn(); mal(); },
  lbEinl: b => einladen(b.closest('[data-id]').dataset.id), lbRuf: b => bescheid(b.closest('[data-id]').dataset.id),
  async lbZur(b) { M.blip('back'); const r = await tat('zurueck', b.closest('[data-id]').dataset.id); if (r.ok && drin) { B = r.lobby; lm = ''; mal(); } else if (!r.ok) sag(fehler(r)); },
  async lbPlatz() { const g = B && B.gast; if (!g || !g.id) return; M.blip('back'); const r = await tat('zurueck', g.id); if (r.ok && drin) { B = r.lobby; lm = ''; mal(); } else if (!r.ok) sag(fehler(r)); },
  async lbLink() {
    if (!WE) return; const u = linkVon(WE.code), w = WE; let wie = ''; if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: 'Fogwick', text: T('teilT'), url: u }); wie = 'm_linkT'; } catch (e) { if (e && e.name === 'AbortError') return; } }
    if (!wie) { try { await navigator.clipboard.writeText(u); wie = 'm_link'; } catch (e) { wie = 'm_linkX'; } } if (WE !== w) return; linkS = true; M.blip(); sag(T(wie, { c: w.code.replace(/(.{4})(?=.)/g, '$1-') }), wie !== 'm_linkX');
  },
  async lbLos() {   // erst die Welt sicher bereitlegen, dann dem Freund Bescheid geben, dann öffnen
    const s = WE; if (!s || s.los) return; s.los = 1; let g = null; const halt = x => { s.los = 0; sag(x); };
    const w = H.weltFuerStart(), x = await w.vor(); if (x) return halt(x === 'welt' ? T('m_welt') : x); if (WE !== s) return; g = B && B.gast;
    if (g) { const r = await tat('start', null, s.code); if (WE !== s) return; if (!r.ok) { if (r.err === 'leer' && B) B.gast = null; return halt(fehler(r)); } } else if (drin) tat('zu');
    weiter = true; setDrin(''); B = null; WE = null; ss.setz(S_UEB, { welt: w.n, code: s.code, name: ich().name || '', mit: g ? g.name : '', link: linkS || !!g, art: w.art || undefined /* 68-POST: 'geld' | 'frei', nur bei neuen Welten und Kopien */, t: jetzt() }); H.setz('haupt'); H.los(w.n, w.neu); setTimeout(() => { weiter = false; plan(4000); }, 1500);
  },
  async lbSicht(b) { const an = b.getAttribute('aria-checked') !== 'true'; M.blip(); const r = await frag(an); if (window.POST) POST.sag(r && r.ok ? '' : T('f_netz')); },
});
new MutationObserver(() => { if ($('pNetz').hidden && !weiter && (drin || WE)) { const r = verlassen(); H.setz('haupt'); if (r && !imSpiel()) M.toast(T(r === 'gast' ? 'm_gehst' : 'm_selbst'), 2600); } einlMal(); }).observe($('pNetz'), { attributes: true, attributeFilter: ['hidden'] });

// ---------- Gast ----------
function gastLos(l) {
  weiter = true; const id = l.id; setDrin(''); B = null; ss.setz(S_UEB, { gast: 1, code: l.code, name: ich().name || '', host: l.host.name, t: jetzt() }); tat('gehen', id); H.setz('haupt'); M.close(true); M.spiel('?zusammen=1#zb=' + l.code); setTimeout(() => { weiter = false; plan(4000); }, 1500);
}
function zeig() { if (danach) { const id = danach; danach = ''; return void rufe(id); } if (rolle !== 'gast' || !drin) return; lm = ''; H.setz('lobby'); inh.dataset.s = ''; M.open('pNetz'); mal(); plan(500); }
// Offene Stadt sichern: erst wenn der Stand nachweislich geschrieben ist, geht es weiter
function gesichert(w) {
  try { if (!w || !w.G || !w.G.S || w.GAST40 || (w.DEV && w.DEV.test)) return true; const S = w.FWSPEICHER, v = S && S.stat.last; w.G.save(true); if (!S) return true; const l = S.stat.last; return !!l && l !== v && !!l.ok && !S.busy; } catch (e) { console.warn('64-LOBBY', e); return false; }
}
async function annehmen(id) {
  const e = einl.find(x => x.id === id); if (!e || taetig) return; taetig = true;
  try {
    const w = W(); if (w && !gesichert(w)) return zeigWort(T('m_speicher')); const r = await tat('ja', id); weggetippt.add(id); einl = einl.filter(x => x.id !== id); einlMal();
    if (!r.ok) return zeigWort(T(r.err === 'voll' ? 'm_voll' : r.err === 'vorbei' ? 'm_vorbei' : 'f_netz'));
    M.blip('go'); weiter = true; WE = null; B = r.lobby; hostOk = jetzt(); setDrin(r.lobby.id, 'gast'); if (imSpiel()) { gesichert(W()); M.close(true); window.postMessage({ fogwick: 'mainmenu', lobby: 1 }, '*'); setTimeout(() => { weiter = false; }, 900); } else { zeig(); setTimeout(() => { weiter = false; }, 50); }
  } finally { taetig = false; }
}
function ablehnen(id) { M.blip('back'); weggetippt.add(id); einl = einl.filter(x => x.id !== id); einlMal(); tat('nein', id).then(() => window.POST && POST.frag()); }

// ---------- Einladung zeigen: im Reiter „Online“ als Karte, sonst als Banner an einer freien Stelle ----------
const karte = (e, tag) => '<div class="lbe" data-e="' + esc(e.id) + '">' + por(e.bild) + '<p><b>' + esc(e.name) + '</b> ' + esc(T('ruft')) + ' <b>' + esc(e.welt || T('ohneName')) + '</b></p><div class="z"><button class="mbtn pri" type="button" data-l="ja"><span>' + esc(T('ja')) + '</span></button><button class="mbtn" type="button" data-l="nein"><span>' + esc(T('nein')) + '</span></button></div></div>';
let banE = '', banT = 0, wort = '', wortBis = 0, pos = null, ruheSeit = 0, gezeigt = '';
function einlNeu(l, echt) {
  l = l.filter(e => e && !weggetippt.has(e.id)); const j = jetzt(); for (const e of l) e.bis = j + e.sek * 1000; const alt = gezeigt && einl.find(e => e.id === gezeigt), fort = echt && !taetig ? einl.filter(e => !l.some(x => x.id === e.id) && !weggetippt.has(e.id)) : []; einl = l; if (window.POST) for (const e of fort) POST.verpasst(e);   // 68-POST: abgelaufen oder zurückgezogen
 
  if (alt && !l.some(e => e.id === alt.id) && !taetig) { gezeigt = ''; if (!drin && !weiter && aktiv() && !unsicht) zeigWort(T('m_vorbei')); } einlMal();
}
function einlMal() {
  const e = einl[0], tab = M.ist('pNetz') && !weiter; const h = tab && e ? karte(e) : ''; if (kBox._h !== h) { kBox._h = h; kBox.innerHTML = h; if (h) { if (gezeigt !== e.id) M.blip(); gezeigt = e.id; } } kBox.hidden = !h;
  if (window.POST) POST.einl(); if ((e || wort) && !banT) banT = setInterval(banner, 600); if (tab || M.ist('pPost') || (!e && !wort)) versteck(); if (e || wort) banner();
}
const versteck = () => { ban.hidden = true; banE = ''; pos = null; if (!einl.length && !wort) { clearInterval(banT); banT = 0; } };
function zeigWort(x) { if (M.ist('pPost') && window.POST) return POST.sag(x); if (M.ist('pNetz')) { if (inLobby()) { lm = x; lgut = false; return mal(); } return M.toast(x, 4200); } if (!imSpiel()) return M.toast(x, 4200); wort = x; wortBis = 0; einlMal(); }
// Darf jetzt etwas erscheinen? Nie beim Bauen, Verschieben, in Gesprächen, Filmen, offenen Fenstern, beim Tippen oder mitten in einer Berührung
function ruhig() {
  if (!imSpiel()) { const a = document.activeElement; return MH.booted && !M.beschaeftigt() && $('veil').classList.contains('off') && !(a && a.tagName === 'INPUT' && a.type !== 'range') && !document.querySelector('#frReise,#mdf'); }
  const w = W(); if (!w) return false;
  try {
    const d = w.document, a = d.activeElement; if (!w.__lb) { w.__lb = { u: 0, z: performance.now() }; w.addEventListener('pointerdown', () => { w.__lb.u = 1; }, true); for (const n of ['pointerup', 'pointercancel', 'blur']) w.addEventListener(n, () => { w.__lb.u = 0; w.__lb.z = performance.now(); }, true); }
    const G = w.G; if (!G || !G.S || d.readyState !== 'complete' || d.getElementById('ldr') || document.querySelector('#frReise') || w.__lb.u || performance.now() - w.__lb.z < 1200) return false;
    return !((w.ui && w.ui.open) || G.ghost || G.tool || G.dialogOpen || (w.SIM && (w.SIM.movingB || w.SIM.relocating)) || (w.STORY && w.STORY.showing) || (w.REGIE && w.REGIE.busy) || (w.ALBUM && w.ALBUM.offen) || (w.EROEFFNUNG && w.EROEFFNUNG.playing) || (G.cine && G.cine.on) || (w.KREATIV && w.KREATIV.laeuft) || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || d.body.classList.contains('ksheet') || d.body.classList.contains('dlg-open') || d.querySelector('#kdlg,#bs-card,#hx-karte,#hx-akte,.fd-card,#eof,#hxf,#zb-decke,#mdf'));
  } catch (e) { return false; }
}
// Karte der belegten Stellen: frei ist nur, wo die Stadt (oder das Titelbild) selbst zu sehen ist
const Z = 12; function belegt() {
  const w = W(), d = w ? w.document : document, X = Math.ceil(innerWidth / Z), Y = Math.ceil(innerHeight / Z), a = new Uint8Array(X * Y); const frei = e => !e || e === d.body || e === d.documentElement || (w ? e.id === 'game' : /^stage/.test(e.id) || e.id === 'menu' || e.id === 'hud');
  for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const px = Math.min(innerWidth - 1, x * Z + Z / 2), py = Math.min(innerHeight - 1, y * Z + Z / 2); let e = d.elementFromPoint(px, py); if (e && !w && ban.contains(e)) e = d.elementsFromPoint(px, py).find(q => !ban.contains(q)); if (!frei(e)) a[y * X + x] = 1; }
  return (l, o, b, h) => { if (l < 4 || o < 4 || l + b > innerWidth - 4 || o + h > innerHeight - 4) return false; for (let y = Math.floor((o - 5) / Z); y <= Math.floor((o + h + 5) / Z); y++) for (let x = Math.floor((l - 5) / Z); x <= Math.floor((l + b + 5) / Z); x++) if (x >= 0 && y >= 0 && x < X && y < Y && a[y * X + x]) return false; return true; };
}
function banner() {
  const j = jetzt(); if (einl.some(e => e.bis < j)) { const f = einl.filter(e => e.bis < j); einl = einl.filter(e => e.bis >= j); gezeigt = ''; if (window.POST) { f.forEach(POST.verpasst); POST.einl(); } } if (wort && wortBis && j > wortBis) wort = ''; const e = einl[0]; if (M.ist('pNetz') || M.ist('pPost') || (!e && !wort) || document.hidden || (e && taetig && !wort)) return versteck();
  if (!ruhig()) { ban.hidden = true; ruheSeit = 0; return; } if (!ruheSeit) ruheSeit = j; if (ban.hidden && j - ruheSeit < 500) return;
  const h = wort ? '<div class="lbe"><p>' + esc(wort) + '</p></div>' : karte(e); if (banE !== h) { banE = h; ban.innerHTML = h; ban.classList.toggle('wort', !!wort); pos = null; }
  const war = ban.hidden, ok = belegt(), sp = imSpiel(); ban.style.visibility = 'hidden'; ban.hidden = false;
  if (pos && !ok(pos[0], pos[1], ban.offsetWidth, ban.offsetHeight)) pos = null;
  for (const br of pos ? [] : wort ? [380, 300, 262] : [540, 366, 310, 276]) {   // so breit wie möglich, notfalls schmaler; im Spiel von oben gesucht, im Menü von unten (sonst läge es auf dem Schriftzug)
    if (br > innerWidth - 16) continue; ban.style.width = br + 'px'; const k = ban.offsetHeight, xs = [Math.round((innerWidth - br) / 2), innerWidth - br - 8, 8, 56];
    for (let i = 0; !pos && 8 + i * Z < innerHeight - k; i++) { const y = sp ? 8 + i * Z : innerHeight - k - 8 - i * Z; for (const x of xs) if (ok(x, y, br, k)) { pos = [x, y]; break; } } if (pos) break;
  }
  if (!pos) { ban.hidden = true; ban.style.visibility = ''; return; } ban.style.left = pos[0] + 'px'; ban.style.top = pos[1] + 'px'; ban.style.visibility = '';
  if (wort) { if (!wortBis) wortBis = j + 4200; } else if (war && gezeigt !== e.id) { gezeigt = e.id; try { const w = W(); if (w && w.SND) w.SND.play('klick'); else M.blip(); } catch (x) { /* ohne Ton */ } }
}
for (const el of [kBox, ban]) el.addEventListener('click', ev => { const b = ev.target.closest('[data-l]'); if (!b) return; ev.stopPropagation(); const id = b.closest('[data-e]').dataset.e; if (b.dataset.l === 'ja') annehmen(id); else ablehnen(id); });
addEventListener('resize', () => { pos = null; });

window.LOBBY = { teile, beginn, weltNeu, zeig, rufe, annehmen, ablehnen, wort: zeigWort, schalter: () => '<div class="lbsi"><span>' + esc(T('sicht')) + '</span><button class="tog' + (unsicht ? '' : ' on') + '" type="button" role="switch" aria-checked="' + !unsicht + '" aria-label="' + esc(T('sicht')) + '" data-nt="lbSicht" data-po="sicht">' + esc(sprach() === 'de' ? unsicht ? 'Aus' : 'An' : unsicht ? 'Off' : 'On') + '</button></div>', sprache() { kBox._h = null; banE = ''; einlMal(); }, frag, get stand() { return { drin, rolle, B, einl, fehl, unsicht }; } };
M.refreshSave();   // jetzt darf der Knopf „Online“ dastehen
{ const d = ss.lies(S_DRIN); ss.setz(S_DRIN, null); setTimeout(() => { if (d && d.id && aktiv()) tat(d.r === 'host' ? 'zu' : 'gehen', d.id); plan(1500); }, 0); }   // Seite neu geladen: alten Platz freigeben
})();
