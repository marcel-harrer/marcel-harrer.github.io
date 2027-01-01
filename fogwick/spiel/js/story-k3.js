// Fogwick – Kapitel 3 „Das Signal aus den Hollow Works“ (Ablauf; Texte in js/i18n-k3.js → window.K3TXT, Schlüssel: VERTRAG-K3.md). // K3-P1
// Gerüst wie js/story-k2.js. Helfer kommen über window.STORY_IN (story.js) und window.K2X (story-k2.js); story.js ruft Kapitel 3 nur über window.STORY_K3.
// In der Demo fehlt diese Datei ganz (zusätzlich: FOGWICK_DEMO schaltet sie ab).
// Speicher: S.story.k3 = { i, done, intro, seen, force, … } · Fälle und Spuren bleiben in S.story.k2 (fall, spur) – die Tafel zeigt alle 6 · S.flags.kapitel = 3
//
// Schnittstelle für die anderen Pakete (window.K3):
//   Orte (P2):     window.K3WELT.spurPos(id) → [px, py] in Welt-Pixeln oder null (ids: werktor, stempeluhr, kreuzung, hotel) und K3WELT.sichtbar(id).
//                  Solange es K3WELT nicht gibt, sind diese Orte „noch nicht erreichbar“ (kein Fehler, keine Marke, keine Lupe).
//                  Antippen: k3-welt.js sendet G.emit('event', { type: 'k3ort', id }) → K3.tapOrt(id) (werktor = Weiche, pfoertner = Victors Schlüssel).
//   Figuren (P5):  K3.nell() und K3.thorne() spielen die Szene (setzen k3_nell / k3_thorne). K3.weiche() öffnet die Wahl.
//                  Ereignisse: G.emit('event', { type: 'k3werk', wahl: 'thorne'|'genoss'|'kultur' }) · { type: 'k3nell', wahl: 0|1 } · { type: 'k3hebel', wahl: 'dicht'|'morgen' }
//   Finale (P7):   K3.finale, K3.keller, K3.hebel, K3.versammlung dürfen ersetzt werden (Funktion zuweisen). Die Fassung hier ist die leise Dialog-Form.
//   Tests/Dev:     K3.dev(n) springt zu Aufgabe n (1–19) · K3.devNext() erfüllt die laufende Aufgabe · K3.GAP.ms = Länge der ruhigen Lücke
{
if (!window.FOGWICK_DEMO && window.STORY_IN && window.K2X && window.K3TXT) {
const I = window.STORY_IN, X = window.K2X, T3 = window.K3TXT, K2T = X.K2T;
const { L, tx, R, st, main, NEED, say, progress, uiBusy, queue } = I;
const { k2say, gold2, bCenter, bOfT, camTo, tapB, pickBuild } = X;
const F_ = () => G.S.flags;
const toast = s => { try { window.ui && ui.toast && s && ui.toast(s); } catch (e) { /* egal */ } };
const k3 = () => { const s = st(); if (!s.k3) s.k3 = { i: 0, done: {}, intro: {}, seen: {}, force: {} }; const K = s.k3; K.seen = K.seen || {}; K.force = K.force || {}; return K; };
const QT = id => (T3.Q || {})[id] || {};
const HL = () => T3.hilfe || {};
const M3 = () => T3.misc || {};
// ---------- Aufgaben (Reihenfolge = K3TXT.ORDER; Bedingungen und Belohnungen gehören hierher) ----------
const STUFE3 = { 5: { pop: 200, ans: 280 }, 6: { pop: 300, ans: 360 } };   // Einwohner + Ansehen (Balance: hier anpassen)
const Q3 = [
  { id: 'brief3', akt: 1, need: ['flagmin', 'kapitel', 3], gold: 400 },
  { id: 'werktor', akt: 1, need: ['gebiet', 'werk'], gold: 1000, ansehen: 5 },
  { id: 'fall4', akt: 1, need: ['fall', 'reifen'], gold: 700, herz: 4 },
  { id: 'motel', akt: 1, need: ['all', ['lvl', 'motel', 2], ['stat', 'gaeste', 10]], gold: 900, ansehen: 6 },
  { id: 'hotel', akt: 1, need: ['flag', 'reno_hotel'], gold: 1200, ansehen: 10 },
  { id: 'nell', akt: 1, need: ['all', ['stufe', 5], ['flag', 'k3_nell']], gold: 1500, ansehen: 8 },
  { id: 'thorne', akt: 2, need: ['flag', 'k3_thorne'], gold: 500 },
  { id: 'versammlung', akt: 2, need: ['all', ['platz3'], ['stat', 'versammlung', 1]], gold: 800, herz: 4 },
  { id: 'fall5', akt: 2, need: ['fall', 'wegweiser'], gold: 800, ansehen: 6 },
  { id: 'weiche', akt: 2, need: ['flag', 'k3_werk'], gold: 0 },
  { id: 'stadtbus', akt: 2, need: ['all', ['halte', 3], ['pop', 260]], gold: 1500, ansehen: 6 },
  { id: 'haltepunkt', akt: 3, need: ['bahnhof', 2], gold: 1200, ansehen: 8 },
  { id: 'trasse', akt: 3, need: ['all', ['gebiet', 'trasse1'], ['gebiet', 'trasse2'], ['gebiet', 'trasse3']], gold: 2000, herz: 5 },
  { id: 'fall6', akt: 3, need: ['fall', 'zimmer13'], gold: 900, herz: 5 },
  { id: 'mittelstadt', akt: 3, need: ['all', ['stufe', 6], ['lvl', 'hotel', 2], ['bahnhof', 2]], gold: 3000 },
  { id: 'schluessel', akt: 3, need: ['all', ['flag', 'key_rosie'], ['flag', 'key_victor'], ['flag', 'key_alma']], gold: 600, herz: 4 },
  { id: 'keller', akt: 3, need: ['flag', 'k3_keller'], gold: 1000, herz: 6 },
  { id: 'abendzug', akt: 3, need: ['all', ['stat', 'stadtfest', 2], ['flag', 'k3_finale']], gold: 2500, herz: 15 },
  { id: 'epilog3', akt: 3, need: ['flag', 'k3_hebel'], gold: 1000 },
];
Q3.forEach(q => { q.k3 = 1; });
const CASE = { fall4: 'reifen', fall5: 'wegweiser', fall6: 'zimmer13' };
const platzDa = () => G.S.b.some(b => b.t === 'square' && !b.closed) || NEED.marktplatz(4)[0] >= 4;   // Gebäude „Town Square“ oder gemalte Marktfläche (ab 4 Feldern)
{ const stufeAlt = NEED.stufe;
  Object.assign(NEED, {
    stufe: n => STUFE3[n] ? NEED.all(['pop', STUFE3[n].pop], ['ans', STUFE3[n].ans]) : stufeAlt(n),
    halte: n => { let c = 0; try { c = SIM.busStops ? SIM.busStops().length : G.S.b.filter(b => b.t === 'bushalt' || b.t === 'stadtbus').length; } catch (e) { /* egal */ } return [Math.min(n, c), n]; },   // Ankunft + Stadtbus-Halte
    bahnhof: n => NEED.lvl('bushalt', n),   // „Bahnhof“ = Stufe der Bushaltestelle (Haltepunkt = 2)
    platz3: () => [platzDa() ? 1 : 0, 1],
  }); NEED.stufe.teile = n => STUFE3[n] ? [['pop', STUFE3[n].pop], ['ans', STUFE3[n].ans]] : stufeAlt.teile(n); /* 35-KAP */ }
const k3on = () => (+F_().kapitel || 1) >= 3 && !!Q3[k3().i];
const k3cur = () => G.S && k3on() ? Q3[k3().i] : null;
const aktiv = () => { const q = k3cur(); return q && k3().intro[q.id] ? q.id : null; };   // laufende Aufgabe, deren Einleitung schon gezeigt wurde
const curCase = () => { const id = aktiv(); return id ? CASE[id] || null : null; };
const prog = q => k3().force[q.id] ? [1, 1] : progress(q);
const stufeOk = n => { const r = NEED.stufe(n); return r[0] >= r[1]; };
// ---------- Sprecher: neue Gesichter aus js/chars-k3.js (CHARSK3), Briefe ohne Porträt ----------
let inK3 = 0;
const NM = k => { const n = (T3.names || {})[k]; return n == null ? '' : typeof n === 'string' ? n : tx(n); };
function whoX(key) {
  if (key === 'wilma' && K3.wilmaWho) { const r = K3.wilmaWho(); if (r) return r; }   // K3-P7: nach dem Finale Wilma in Farbe
  if (['victor', 'tilda', 'nell', 'thorne', 'pell'].includes(key)) { let look = null; try { look = window.CHARSK3 ? CHARSK3.look(key, key === 'victor' && G.S && F_().k3_fall4 === 2 ? { muetze: 1 } : undefined) : null; } catch (e) { /* egal */ } return { who: NM(key), portraitLook: look, stranger: look ? 0 : 1 }; }
  if (key === 'edgar' || (key === 'rico' && !I.mains.some(m => m.key === 'rico'))) return { who: NM(key), portraitLook: null, stranger: 1 };
  if (key === 'arthur') return { who: NM('arthur'), portraitLook: null };
  if (inK3 && (key === 'henry' || key === 'info')) return { who: NM(key), portraitLook: null };
  return null;
}
function k3say(seq, o) { inK3++; try { k2say(seq, o); } finally { inK3--; } }
const erz = (...ls) => ({ who: 'info', mood: 'idee', lines: ls.filter(Boolean) });   // Einblendung als Erzähler-Blase
// ---------- Orte: feste Stellen kommen von P2 (K3WELT); Gebäude finden wir selbst ----------
const FEST = ['werktor', 'stempeluhr', 'kreuzung'];
const WID = { stempeluhr: 'pfoertner' };   // Name des Ortes in k3-welt.js
function ort(id) {
  const W = window.K3WELT;
  if (FEST.includes(id)) { try { if (!W || !W.spurPos) return null; if (W.sichtbar && !W.sichtbar(WID[id] || id)) { if (id === 'kreuzung' && (+F_().kapitel || 1) >= 3) return W.spurPos(id) || null; /* HOTFIX-FALL5b: Feld reserviert/verbaut → Lupe trotzdem */ return null; } return W.spurPos(id) || null; } catch (e) { return null; } }   // HOTFIX-FALL5: Altstadt ganz verbaut (kein Feld für den Wegweiser) → Lupe an der Kreuzung trotzdem   // erst, wenn der Ort mit Bild auf der Karte steht
  const b = bOfT(id === 'post' ? 'postoffice' : id); if (b) return bCenter(b);
  let p = null; try { p = (W && W.spurPos && W.spurPos(id)) || null; } catch (e) { p = null; }
  if (!p && (id === 'motel' || id === 'hotel')) { const e = bOfT('hotel') || bOfT('bushalt') || bOfT('rathaus'); if (e) { const c = bCenter(e); p = [c[0] + 14, c[1] + 6]; } }   // HOTFIX-FALL5: Motel abgerissen/übersprungen → Spur „Zimmer 4“ trotzdem erreichbar (Grand, sonst Bushalt/Rathaus), sonst hängt Fall 5 bei 2/3
  return p;
}
const kennt = id => !!ort(id);
const areaDa = id => !!(window.GEBIET && GEBIET.AREAS && GEBIET.AREAS.some(a => a.id === id));
const bdef = t => !!(G.BDEF && G.BDEF[t]);
// Ist die Aufgabe mit dem heutigen Spiel schon lösbar? (false → Hinweis „noch nicht erreichbar“, keine Marke, kein Fehler)
function reach(q) {
  switch (q.id) {
    case 'werktor': return areaDa('werk');
    case 'fall4': return kennt('werktor') && kennt('stempeluhr');
    case 'hotel': case 'nell': case 'fall6': case 'mittelstadt': return bdef('hotel');
    case 'fall5': return kennt('kreuzung');
    case 'weiche': return kennt('werktor');
    case 'stadtbus': return bdef('stadtbus');
    case 'trasse': return areaDa('trasse1') && areaDa('trasse2') && areaDa('trasse3');
    case 'schluessel': return !!F_().key_victor || kennt('stempeluhr');
    default: return true;
  }
}
const nochNicht = () => tx(M3().nochNicht || '');
function spurPos3(sp) {
  if (!sp || !(T3.FALL && Object.keys(T3.FALL).some(c => T3.FALL[c].spuren.includes(sp)))) return undefined;   // nur Spuren aus Kapitel 3
  if (sp.wo === 'ort') return ort(sp.at);
  if (sp.wo === 'person' && sp.who === 'tilda' && !main('tilda')) { const b = bOfT('taxi'); return b ? bCenter(b) : undefined; }
  return undefined;   // Personen wie in Kapitel 2
}
// ---------- Hilfe-Zeile und Fortschritt ----------
function k3wo(q) {
  const H = HL(), F = F_(), id = q.id, x = k => tx(H[k] || '');
  if (!reach(q)) return nochNicht();
  if (CASE[id]) return x('fall');
  if (id === 'motel') return bOfT('motel') ? x('motel') : x('motelBau');
  if (id === 'hotel') { if (window.K3BAU && K3BAU.sternOffen && K3BAU.sternOffen() && H.hotelPlatz) return x('hotelPlatz');   // TEST27: Seeufer verbaut → Hinweis auf Rosies Bau-Stern statt „Ruine antippen“
    const see = areaDa('see') && !GEBIET.has('see'); return see && H.hotelSee ? X.landDavor('see') /* 37-LAND */ + x('hotelSee') : x('hotel'); }
  if (id === 'nell') return stufeOk(5) ? x('nell') : x('wachsen');
  if (id === 'stadtbus') return NEED.halte(3)[0] >= 3 ? x('wachsen') : x('stadtbus');
  if (id === 'mittelstadt') { if (!bOfT('hotel') && H.hotelPlatz && window.K3BAU && K3BAU.sternOffen && K3BAU.sternOffen()) return x('hotelPlatz'); if (stufeOk(6) && NEED.lvl('hotel', 2)[0] < 1) return x('hotelStufe'); /* 35-KAP: sonst stand hier weiter „Wohnhäuser bauen“ */ return x('wachsen'); }   // HOTFIX-FALL5: Grand fehlt (abgerissen) → Hinweis auf Rosies Bau-Stern
  if (id === 'schluessel') return [['key_rosie', 'keyR'], ['key_victor', 'keyV'], ['key_alma', 'keyA']].map(([f, k]) => (F[f] ? '✓ ' : '○ ') + x(k)).join(' · ');
  if (id === 'werktor') return X.landDavor('werk') + x('werktor');   // 37-LAND
  if (id === 'abendzug') return !festOffen() /* K3-P7 */ ? x('festNacht') : x('fest');
  return x(id);
}
function k3hint(q) {
  const S0 = G.S, id = q.id, n = q.need; let pre = '';
  const sto = k => tx(K2T.misc.stufe).replace('{p}', S0.people.length).replace('{P}', STUFE3[k].pop).replace('{a}', Math.round(S0.ansehen)).replace('{A}', STUFE3[k].ans);
  if (id === 'nell') pre = sto(5); else if (id === 'mittelstadt') pre = sto(6);
  else if (CASE[id]) pre = tx(K2T.tafel.spuren).replace('{n}', Object.keys(X.k2().spur[CASE[id]] || {}).length);
  else if (id === 'trasse') pre = tx(M3().strecke || '').replace('{n}', [1, 2, 3].filter(i => window.GEBIET && GEBIET.has('trasse' + i)).length);
  else if (id === 'schluessel') pre = tx(M3().keys || '').replace('{n}', ['key_rosie', 'key_victor', 'key_alma'].filter(f => S0.flags[f]).length);
  else if (id === 'motel') pre = tx(M3().gaeste || '') + ' ' + Math.min(10, S0.stat.gaeste || 0) + ' / 10';
  else if (id === 'stadtbus') pre = S0.people.length + ' / 260';
  else if (n[0] === 'stat' || n[0] === 'pop') pre = prog(q).join(' / ');
  return [pre, k3wo(q)].filter(Boolean).join(' – ');
}
// ---------- Start: Ottos Brief wird zum Start-Brief (auch für alte Spielstände mit fertigem Kapitel 2) ----------
function k3letter() {
  const F = F_(); if (F.k3brief || !F.k2end || (window.ui && ui.open === 'kend')) return;
  F.k3brief = 1; if ((+F.kapitel || 1) >= 3) return; const B = T3.brief, lines = B.lines.map(l => tx(l)), alt = (G.S.post || []).find(x => x.k3);
  if (alt) Object.assign(alt, { k3start: 1, title: tx(B.subj), lines, read: 0, done: 0 });   // der Brief aus dem Kapitel-2-Ende bekommt die Knöpfe
  else { window.SND && SND.play('brief'); G.post.add({ kind: 'story', k3: 1, k3start: 1, who: K2T.names.otto, key: 'otto', title: tx(B.subj), lines, mood: 'idee' }); }
  toast(tx(B.subj));
}
function k3begin(it) { const F = F_(); if (it) { it.done = 1; it.read = 1; } if ((+F.kapitel || 1) >= 3) return; F.kapitel = 3; F.k3brief = 1; try { window.K3WELT && K3WELT.start && K3WELT.start(); } catch (e) { /* egal */ }   /* TEST27: Orte erst jetzt zeigen */ k3(); window.SND && SND.jingle && SND.jingle('kapitel', 'aufgabe'); }
function k3read(it) {
  if (!it || !(it.k3 || it.k3start)) return false; const B = T3.brief, w = X.k2who('otto'), lines = B.lines.map(l => tx(l));
  if (it.done || (+F_().kapitel || 1) >= 3) { say({ who: w.who, portraitLook: w.portraitLook, lines, mood: 'idee' }); return true; }
  say({ who: w.who, portraitLook: w.portraitLook, lines: lines.concat([tx(B.note)]), mood: 'idee', choices: [{ id: 'k3go', label: tx(B.begin), run: () => k3begin(it) }, { id: 'later', label: tx(B.later), run: () => { it.read = 0; } }] }); return true;
}
// ---------- Ablauf: höchstens ein Story-Block je ruhiger Lücke, nie mitten in einer Aktion ----------
const GAP = { ms: 8000 };
let quiet0 = 0, finBusy = 0;
const ruhig = () => !I.showing && !queue.length && !uiBusy() && !(window.ui && ui.open) && !F_().arrival && !(window.REGIE && (REGIE.busy || REGIE.pending)) && !G.dialogOpen && !finBusy;
const brief = (key, text, kind) => { if (!text) return; const w = X.k2who(key); G.post.add({ kind: kind || 'info', who: w.who, key, title: tx(text).slice(0, 60) + ' …', lines: [tx(text)] }); };
const qz3 = (q, o) => { const T = QT(q.id); return Object.assign({ quest: { id: q.id, title: tx(T.t), goal: tx(T.g) }, tbk: 'K3.' + q.id + '.intro', szene: q.id === 'werktor' ? 1 : 0 /* 31-KARTE: Kapitel-Start */ }, o); };   // 31-KARTE: Ziel-Zeile + Tagebuch
function k3intro(q) {
  const K = k3(), T = QT(q.id); K.intro[q.id] = 1; K.qDay = G.S.day;
  if (q.id === 'fall6' && !K.almaPost) { K.almaPost = 1; const sp = T3.FALL.zimmer13.spuren.find(x => x.wo === 'post'); if (sp) G.post.add({ kind: 'story', k2spur: 'zimmer13.' + sp.id, who: X.k2who(sp.who || 'alma').who, key: sp.who || 'alma', title: tx(sp.t).slice(0, 60) + ' …', lines: [tx(sp.t)].concat(sp.t2 ? [tx(sp.t2)] : []), mood: 'idee' }); }
  if (T.intro && reach(q)) k3say(T.intro, qz3(q, { auto: 1 })); else if (T.intro) K.introSpaeter = q.id;   // Einleitung erst, wenn der Ort im Spiel ist
}
function nach(q) {   // Briefe und Tipps nach dem Abschluss (Briefe unterbrechen nie: sie liegen im Postfach)
  const T = QT(q.id), Lt = T3.letters || {}, id = q.id;
  if (T.tip) toast(tx(T.tip)); if (id === 'hotel' && T.z13) toast(tx(T.z13));
  if (id === 'werktor') brief('alma', Lt.alma1); if (id === 'thorne') brief('alma', Lt.alma2); if (id === 'fall5') brief('pell', Lt.pell); if (id === 'weiche') brief('thorne', Lt.thorne);
  if (id === 'trasse') brief('vesper', Lt.vesper); if (id === 'abendzug') k3().rosieTag = G.S.day + 2;
  if (CASE[id] && T3.FALL[CASE[id]].notiz) brief('otto', T3.FALL[CASE[id]].notiz);
  if (id === 'epilog3') setTimeout(k3End, 400);
}
function k3done(q) {
  const K = k3(), T = QT(q.id), vorab = K.vorab === q.id; K.done[q.id] = 1; K.i++; K.vorab = null; G.S.goals['k3_' + q.id] = 1;
  gold2(q.gold); if (q.ansehen) G.debug.fame(q.ansehen, 'quest'); if (q.herz) try { G.addHerz(q.herz); } catch (e) { /* egal */ }
  window.SND && SND.jingle && SND.jingle(K.i >= Q3.length ? 'kapitel' : 'aufgabe', 'aufgabe');
  toast(t('s_q_done', { q: tx(T.t) }) + (q.gold ? ' · ' + t('s_q_reward', { g: q.gold }) : '')); SIM.sfx('star');
  if (T.nacht) (K.nacht = K.nacht || []).push(q.id);   // Wilma spricht nur nachts
  let seq = T.outro || [];
  if (vorab) { const e0 = (T.intro || [])[0], anlass = e0 && e0.lines && e0.lines[0] ? [{ who: e0.who, mood: e0.mood, lines: [e0.lines[0]] }] : [];   // war beim Start schon erfüllt: nur die kurze Fassung (Anlass in einer Blase + einmal „Das hast du ja schon“), die lange Einleitung entfällt
    if (!K.altSatz && T3.alt) { K.altSatz = 1; seq = anlass.concat(T3.alt); } else { seq = anlass; if (T3.altKurz) toast(tx(T3.altKurz)); } }
  const after = () => nach(q);
  if (seq.length) k3say(seq, { auto: 1, after, tbk: vorab ? undefined : 'K3.' + q.id + '.outro', szene: q.id === 'brief3' ? 1 : 0 }); else after();   // 31-KARTE
  G.emit('event', { type: 'questDone', q: { id: 'k3_' + q.id } });
}
function k3update() {
  const q = k3cur(); if (!q) return; const K = k3(), now = performance.now();
  if (!ruhig()) { quiet0 = 0; return; } if (!quiet0) quiet0 = now;
  const [a, b] = prog(q), full = a >= b, lang = now - quiet0 >= GAP.ms;
  if (!K.intro[q.id]) { if (!lang) return; quiet0 = 0;
    if (full && q.id !== 'brief3') { K.intro[q.id] = 1; K.qDay = G.S.day; K.vorab = q.id; k3done(q); return; }   // schon erfüllt: ein kurzer Block statt Einleitung + Abschluss; die nächste Aufgabe wartet wieder auf eine ruhige Lücke
    K.vorab = null; k3intro(q); return; }
  if (K.introSpaeter === q.id && reach(q)) { if (!lang) return; quiet0 = 0; K.introSpaeter = null; const T = QT(q.id); if (T.intro) k3say(T.intro, qz3(q, { auto: 1 })); return; }
  if (!full) return;
  if (K.vorab === q.id && !lang) return;   // schon vorher erfüllt: eigene ruhige Lücke abwarten, keine Kette
  quiet0 = 0; k3done(q);
}
let stimmeT = 0;
function k3slow() {
  if (!G.S) return; const F = F_(), S0 = G.S;
  if ((+F.kapitel || 1) === 2 && !F.k2end && window.K2 && !K2.on && X.k2().done.epilog && ruhig()) { try { X.k2End(); } catch (e) { /* egal */ } }   // Kapitel 2 fertig, Karte noch nicht gesehen
  if (!fundOk) try { fundReg(); } catch (e) { fundOk = 1; console.warn('k3 fund', e); }
  k3letter(); if ((+F.kapitel || 1) < 3) return; const K = k3(), q = k3cur(), id = aktiv(), h = S0.time * 24, nacht = h >= 21.5 || h < 3;
  if (K.nacht && K.nacht.length && nacht && ruhig() && quiet0 && performance.now() - quiet0 >= GAP.ms) { const nid = K.nacht.shift(); quiet0 = 0; const sq = QT(nid).nacht; if (sq) k3say(sq, { auto: 1, szene: 1, tbk: 'K3.' + nid + '.nacht' }); return; }
  if (K.vers && K.vers.n < 6 && performance.now() - stimmeT > 6000 && ruhig()) { stimmeT = performance.now(); const v = QT('versammlung').stimmen[K.vers.n++]; if (v) toast((X.k2who(v[0]).who || '') + ': ' + tx(v[1])); if (K.vers.n >= 6) { S0.stat.versammlung = (S0.stat.versammlung || 0) + 1; K.vers = null; } }
  if (id === 'abendzug') festTick();
  if (K.rosieTag && S0.day >= K.rosieTag && F.k3end && !K.rosieBrief) { K.rosieBrief = 1; brief(R, (T3.letters || {}).rosie); }
  if (q && id) k3stall(q);
}
// 2 Spieltage ohne Fortschritt → Rosie gibt einen Tipp (je Aufgabe einmal; nicht, solange der Ort fehlt)
function k3stall(q) { const K = k3(); if (!reach(q)) return; const fp = JSON.stringify([q.id, prog(q), k3wo(q)]); if (K.fp !== fp) { K.fp = fp; K.fpDay = G.S.day + G.S.time; return; }
  K.tipp = K.tipp || {}; if (K.tipp[q.id] || G.S.day + G.S.time - (K.fpDay || 0) < 2 || !ruhig()) return; K.tipp[q.id] = 1; const wo = k3wo(q); if (wo) k3say([{ who: R, mood: 'idee', lines: [{ de: tx(X.HL().tipp) + wo, en: tx(X.HL().tipp) + wo }] }], { auto: 1 }); }
// ---------- Fälle 4–6: Lösung (Tafel, Lupen und Spuren laufen über story-k2.js) ----------
function solve(c) {
  const Kf = X.k2().fall, F = F_();
  if (c === 'reifen') { const T = QT('fall4');
    const wahl = () => T.wahl.map((w, i) => ({ id: 'v' + i, label: tx(w), run: () => {
      if (i === 0 && G.S.gold < 1200) { toast(t('s_no_geldX', { g: Math.ceil(1200 - G.S.gold) })); setTimeout(() => say({ who: NM('victor'), portraitLook: whoX('victor').portraitLook, lines: [tx(T.wahl[1])], mood: 'nett', choices: wahl() }), 200); return; }
      if (i === 0) { gold2(-1200, 's_l_bau'); try { G.addHerz(5); } catch (e) { /* egal */ } } else try { G.addHerz(3); } catch (e) { /* egal */ }
      F.k3_fall4 = i + 1; toast(tx(i ? T.wahlB : T.wahlA)); Kf[c] = 1; if (T.loesung2) k3say(T.loesung2, { auto: 1 }); } }));
    return k3say(T.loesung, { szene: 1, tbk: 'K3.fall4.loesung', choices: wahl() }); }
  if (c === 'wegweiser') return k3say(QT('fall5').loesung, { szene: 1, tbk: 'K3.fall5.loesung', after: () => { Kf[c] = 1; } });
  if (c === 'zimmer13') return k3say(QT('fall6').loesung, { szene: 1, tbk: 'K3.fall6.loesung', after: () => { Kf[c] = 1; } });
}
// ---------- Szenen (leise Dialog-Form; P5/P7 dürfen sie über K3.<name> ersetzen) ----------
const thorneDa = () => aktiv() === 'thorne' && !F_().k3_thorne;   // wartet ohne Frist an der Haltestelle
function thorne() { const T = QT('thorne'); k3say(T.scene, { szene: 1, tbk: 'K3.thorne.scene', after: () => { F_().k3_thorne = 1; } }); }
function nell() { const T = QT('nell'); k3say(T.scene, { szene: 1, tbk: 'K3.nell.scene', choices: T.choices.map((c, i) => ({ id: 'n' + i, label: tx(c), run: () => k3say([T.answers[i]], { after: () => { F_().k3_nell = 1; k3().nellWahl = i; G.emit('event', { type: 'k3nell', wahl: i }); } }) })) }); }
const WERK = ['thorne', 'genoss', 'kultur'];
function weiche() {
  const T = QT('weiche'), spaeter = { id: 'later', label: t('s_ui_later'), run() { } };
  const karte = i => say({ who: tx(T.choices[i]), portraitLook: null, lines: [tx(T.info[i])], mood: 'idee', choices: [{ id: 'ja' + i, label: tx(T.choices[i]), run: () => { F_().k3_werk = WERK[i]; G.emit('event', { type: 'k3werk', wahl: WERK[i] }); k3say([T.answers[i], T.answers2[i]].filter(Boolean), { auto: 1 }); } }, { id: 'zurueck', label: t('s_ui_later'), run: () => setTimeout(wahl, 200) }] });
  const wahl = () => say({ who: tx(T.t), portraitLook: null, lines: [tx(T.g)], mood: 'idee', choices: T.choices.map((c, i) => ({ id: 'w' + i, label: tx(c), run: () => setTimeout(() => karte(i), 200) })).concat([spaeter]) });
  wahl();
}
function versammlung() { const K = k3(); if (K.vers || G.S.stat.versammlung) return; K.vers = { n: 0 }; stimmeT = performance.now(); window.SND && SND.jingle && SND.jingle('aufgabe', 'aufgabe'); }
function versFrage() { const T = QT('versammlung'), w = I.whoOf(R); say({ who: w.who, portraitLook: w.portraitLook, lines: [tx(T.g)], mood: 'idee', choices: [{ id: 'vers', label: tx(T.sheet), run: () => (K3.versammlung || versammlung)() }, { id: 'later', label: t('s_ui_later'), run() { } }] }); }
const KEYS = ['rosie', 'victor', 'alma'];
function key(k) { const T = QT('schluessel'); k3say(T[k], { szene: 1, tbk: 'K3.schluessel.' + k, after: () => { F_()['key_' + k] = 1; toast(tx(T.teile[KEYS.indexOf(k)])); window.SND && SND.play('aufgabe'); } }); }
function keller() {
  const T = QT('keller'), K = k3(), seen = K.seen;
  const look = () => { const left = T.look.map((d, i) => i).filter(i => !seen['k' + i]);
    if (!left.length) return k3say(T.seite, { szene: 1, tbk: 'K3.keller.seite', after: () => { F_().k3_keller = 1; } });
    say({ who: tx(HL().zur.keller), portraitLook: null, lines: [tx(T.keller)], mood: 'idee', choices: left.map(i => ({ id: 'k' + i, label: tx(T.look[i][0]), run: () => { seen['k' + i] = 1; say({ who: tx(T.look[i][0]), portraitLook: null, lines: [tx(T.look[i][1])], mood: 'idee', after: () => setTimeout(look, 200) }); } })) }); };
  if (!seen.kIn) { seen.kIn = 1; k3say(T.scene, { szene: 1, tbk: 'K3.keller.scene', after: () => setTimeout(look, 200) }); } else look();
}
const HEBEL = ['dicht', 'morgen'];
function hebel() {
  const T = QT('epilog3'), F = F_(), M = M3(), erst = !F.k3_hebel;
  const setz = i => { F.k3_hebel = HEBEL[i]; G.emit('event', { type: 'k3hebel', wahl: HEBEL[i] }); toast(tx((M.hebelSatz || T.info)[i])); if (erst) k3say([T.answers[i]], { auto: 1 }); };
  const ch = T.choices.map((c, i) => ({ id: 'h' + i, label: tx(c), run: () => setz(i) }));
  if (erst) return k3say(T.scene, { szene: 1, tbk: 'K3.epilog3.scene', choices: ch });
  say({ who: tx(M.hebel), portraitLook: null, lines: [tx(M.hebelJetzt).replace('{h}', tx(T.choices[HEBEL.indexOf(F.k3_hebel)] || T.choices[0])), tx(M.hebelWo)], mood: 'idee', choices: ch.concat([{ id: 'later', label: t('s_ui_later'), run() { } }]) });
}
// Zweite Lantern Night: Fest wie in Kapitel 2 (drei Stände), in der Nacht kommt der Zug. Leise Fassung ohne Kamerafahrt – P7 ersetzt K3.finale.
const festOffen = () => K3.festOffen ? K3.festOffen() : (G.S.stat.stadtfest || 0) < 2;   // K3-P7: js/k3-finale.js weiß, ob noch eine Fest-Nacht aussteht
function festTick() {
  if (K3.festTick) return;   // K3-P7: Fest-Nacht, Zug und Finale laufen in js/k3-finale.js
  const F = F_(), K = k3(), fest = X.k2().fest, T = QT('abendzug'); if (F.k3_finale || (G.S.stat.stadtfest || 0) < 2 || !fest) return; const h = G.S.time * 24;
  if (!K.festAn) { K.festAn = fest.day; toast(tx(T.lauft)); }
  const spaet = G.S.day > fest.day || h >= 21.63;
  if (!spaet) { if (performance.now() - stimmeT > 14000 && ruhig()) { stimmeT = performance.now(); const v = T.stimmen[(K.voice = (K.voice || 0) + 1) % T.stimmen.length]; toast((X.k2who(v[0]).who || '') + ': ' + tx(v[1])); } return; }
  if (finBusy || !ruhig()) return; (K3.finale || finale)();
}
function finale() {
  const T = QT('abendzug'), F = F_(); finBusy = 1; X.scene(1);
  const ende = () => { F.k3_finale = 1; finBusy = 0; X.scene(-1); const P = window.player && player(), an = (P && P.greet) || 'hallo', ti = ((T3.amt || {}).nach || {})[an] || ((T3.amt || {}).nach || {}).hallo; if (T3.amt && T3.amt.ein && ti) toast(tx(T3.amt.ein).replace('{titel}', tx(ti)));
    try { const rh = bOfT('rathaus'); if (rh) { const [x, y] = bCenter(rh); X.fireworks(x, y - 10, 3000); } } catch (e) { /* egal */ } };
  const teil3 = () => k3say([].concat(T.f8, T.f9, [erz(T.f10, T.f11)]), { szene: 1, sofort: 1, after: ende });
  const teil2 = () => k3say([].concat(T.f6, [erz(T.f7)]), { szene: 1, sofort: 1, after: () => setTimeout(teil3, 300) });
  try { window.SND && SND.jingle && SND.jingle('kapitel', 'aufgabe'); } catch (e) { /* egal */ }
  k3say([].concat([erz(T.f1, T.f2)], T.f3, [erz(T.f4)], T.f4n, [erz(T.f5)], T.karte), { szene: 1, sofort: 1, choices: [{ id: 'karte', label: tx(T.uebergeben), run: () => setTimeout(teil2, 300) }] });
}
function k3End() {
  const S0 = G.S, F = S0.flags; if (F.k3end) return; if (!ruhig()) return void setTimeout(k3End, 600); F.k3end = 1; const M = K2T.misc, T = QT('epilog3');
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])), row = (k, v) => '<div><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>';
  ui._sheet('kend', '<div class="body kend"><h2>' + esc(tx(T.titel)) + '<small style="display:block;font-size:calc(17px * var(--fzg, 1))">' + esc(tx(T3.titel)) + '</small></h2><p class="mut">' + esc(tx(T.karte)) + '</p><div class="kstats">' + row(tx(M.einw), window.RUF && RUF.popText ? RUF.popText(S0.people.length) : S0.people.length) + row(tx(M.ans), Math.round(S0.ansehen)) + row(tx(M.herz), Math.round(S0.herz) + ' %') + row(tx(M.faelle), Object.keys(X.k2().fall).length + '/6') + row(tx(M.funde), (window.FUND ? FUND.found().length : 0) + '/' + (window.FUND ? FUND.TOTAL : 42)) + '</div><p class="mut">' + esc(tx(T.endlos)) + '</p><div class="row"><button id="kendok" class="pri">' + esc(tx(M.weiter)) + '</button></div></div>', null, 'kfit kendc');   /* 32-SCHRIFT2 */
  window.SND && SND.jingle && SND.jingle('kapitel', 'aufgabe'); { const ok = document.getElementById('kendok'); if (ok) ok.onclick = () => ui.close(); }
  if (window.BRETT && !BRETT.on) try { BRETT.start(['pop', 'laeden', 'wunsch']); } catch (e) { /* egal */ }
}
// ---------- Antippen ----------
var abfang = 0, abfangB = null;   // nach einem abgefangenen Tipp geht der nächste (20 s lang) ans normale Fenster: Rathaus und Sternwarte bleiben immer erreichbar
const fang = b => { const n = performance.now(); if (n - abfang < 20000 && abfangB === b.id) { abfang = 0; return false; } abfang = n; abfangB = b.id; return true; };   /* 35-KAP: je Gebäude – sonst verschluckte das Rathaus gleich danach den Tipp auf die Bank */
function k3tap(b) {
  if (!G.S || (+F_().kapitel || 1) < 3 || !b) return false; const id = aktiv(), F = F_();
  if (b.t === 'bushalt' && id === 'haltepunkt' && (b.lv || 1) < 2 && ui.ausbauRH && !G.arrivalsOpen) { if (!fang(b)) return false; ui.ausbauRH(); return true; }   /* 35-KAP: die Ankunfts-Tafel hat keinen Ausbau-Knopf → Ausbau-Fenster zeigen */
  if (b.t === 'bushalt' && thorneDa()) { if (!fang(b)) return false; (K3.thorne || thorne)(); return true; }
  if (b.t === 'hotel' && !b.closed && id === 'nell' && stufeOk(5) && !F.k3_nell) { (K3.nell || nell)(); return true; }
  if (b.t === 'rathaus' && !b.closed) {
    if (id === 'versammlung' && platzDa() && !G.S.stat.versammlung && !k3().vers) { if (!fang(b)) return false; versFrage(); return true; }
    if (id === 'abendzug' && festOffen() /* K3-P7 */ && !G.S.fest) { if (!fang(b)) return false; X.festSheet(); return true; }
    if (id === 'schluessel' && !F.key_rosie) { if (!fang(b)) return false; key('rosie'); return true; }
    if (id === 'schluessel' && !F.key_alma && !X.bankB()) { if (!fang(b)) return false; key('alma'); return true; }
  }
  if (id === 'schluessel' && !F.key_alma && X.bankB() && X.bankB().id === b.id) { if (!fang(b)) return false; key('alma'); return true; }
  if (b.t === 'sternwarte' && !b.closed && F.reno_sternwarte) {
    if (id === 'keller' && !F.k3_keller) { if (!fang(b)) return false; (K3.keller || keller)(); return true; }
    if (id === 'epilog3' || F.k3_hebel) { if (!fang(b)) return false; (K3.hebel || hebel)(); return true; }
  }
  return false;
}
function tapOrt(o) {   // feste Orte von P2 (Werkstor, Pförtnerhaus mit Stempeluhr)
  if (!G.S || (+F_().kapitel || 1) < 3) return false; const id = aktiv(), F = F_();
  if (o === 'werktor' && id === 'weiche' && !F.k3_werk) { (K3.weiche || weiche)(); return true; }
  if ((o === 'stempeluhr' || o === 'pfoertner') && id === 'schluessel' && !F.key_victor) { key('victor'); return true; }
  return false;
}
// ---------- Ziel-Marken und Hinfahren-Knöpfe (Anzeige macht story-k2.js) ----------
const schild = g => { const a = window.GEBIET && GEBIET.list && GEBIET.list().find(x => x.id === g); return a && a.sign ? [a.sign[0] * 16 + 8, a.sign[1] * 16 + 8] : null; };
function orte(q) {
  if (!reach(q)) return []; const F = F_(), id = q.id, Z = HL().zur || {}, o = [], zt = k => tx(Z[k] || (X.HL().zur || {})[k] || '');
  const add = (k, p, run) => { if (p) o.push({ k, p, run, title: zt(k) }); }, addB = (k, b) => { if (b) add(k, bCenter(b), () => tapB(b)); };
  if (id === 'werktor') { const p = schild('werk'); add('werk', p, () => { camTo(p); try { GEBIET.offer && GEBIET.offer('werk'); } catch (e) { /* egal */ } }); }
  if (id === 'motel') addB('motel', bOfT('motel'));
  if (id === 'hotel') { const b = bOfT('hotel') || bOfT('hotelruine'); if (b) addB('hotel', b); else if (window.K3BAU && K3BAU.sternOffen && K3BAU.sternOffen()) { const r = bOfT('rathaus'); add('hotel', r ? bCenter(r) : [21 * 16, 15 * 16], () => K3BAU.platzWaehlen()); }   // TEST27: Bau-Stern → Knopf öffnet die Platzwahl
    else if (window.GEBIET && GEBIET.offer && areaDa('see') && !GEBIET.has('see')) { const p = ort('hotel') || schild('see'); add('hotel', p, () => { camTo(p); setTimeout(() => { try { GEBIET.offer('see'); } catch (e) { /* egal */ } }, 80); }); }   /* 72-KLEIN: Seeufer fehlt noch → gleich die Kaufkarte */
    else { const p = ort('hotel'); add('hotel', p, () => { camTo(p); setTimeout(() => { try { window.K3WELT && K3WELT.tap('hotel'); } catch (e) { /* egal */ } }, 80); }); } }   // HOTFIX-HOTEL: Ziel-Zeichen liegt auf der Ruine → öffnet jetzt das Ruinen-Fenster (vorher nur Kamera, Tipp „verschluckt“)
  if (id === 'nell' && stufeOk(5)) addB('hotel', bOfT('hotel'));
  if (id === 'mittelstadt' && NEED.lvl('hotel', 2)[0] < 1) addB('hotel', bOfT('hotel'));   /* 35-KAP */
  if (id === 'thorne') addB('bus', bOfT('bushalt'));
  if (id === 'versammlung' && platzDa() && !G.S.stat.versammlung) addB('rathaus', bOfT('rathaus'));
  if (id === 'weiche') { const p = ort('werktor'); add('werk', p, () => { camTo(p); tapOrt('werktor'); }); }
  if (id === 'haltepunkt') { const b = bOfT('bushalt'); if (b) add('bahnhof', bCenter(b), () => { camTo(bCenter(b)); setTimeout(() => ui.ausbauRH && ui.ausbauRH(), 80); }); }   /* 35-KAP */
  if (id === 'trasse') { const n = [1, 2, 3].find(i => !GEBIET.has('trasse' + i)), p = n && schild('trasse' + n); add('trasse', p, () => { camTo(p); try { GEBIET.offer && GEBIET.offer('trasse' + n); } catch (e) { /* egal */ } }); }
  if (id === 'schluessel') { if (!F.key_rosie) addB('rathaus', bOfT('rathaus')); if (!F.key_victor) { const p = ort('stempeluhr'); add('werk', p, () => { camTo(p); tapOrt('stempeluhr'); }); } if (!F.key_alma && X.bankB()) addB('bank', X.bankB()); }
  if (id === 'keller' || id === 'epilog3') addB('keller', X.sternB());
  if (id === 'abendzug') { if (festOffen() /* K3-P7 */) addB('rathaus', bOfT('rathaus')); else { const bb = X.bahnB(); if (bb) add('bahnhof', bCenter(bb), () => { camTo(bCenter(bb)); if (K3.zumZug) K3.zumZug(); /* K3-P7: Vorspul-Knopf */ }); } }
  return o;
}
function goList(q) {
  const H2 = X.HL(), lab = (k, x) => tx(H2[k]).replace('{x}', x || ''), id = q.id, o = orte(q).map(z => ({ label: lab('hin', z.title), run: () => { ui.close(); z.run(); } }));
  const bau = tp => { if (bdef(tp) && !G.S.b.some(b => b.t === tp)) o.push({ label: lab('bau', G.name ? G.name(tp) : t('s_b_' + tp)), run: () => pickBuild(tp) }); };
  if (id === 'brief3') o.push({ label: tx(H2.post), run: () => ui.post && ui.post('post') });
  if (CASE[id] && reach(q)) { const c = CASE[id]; o.push({ label: tx(H2.tafel), run: () => X.tafel(c) }); }
  if (id === 'motel') bau('motel'); if (id === 'versammlung' && !platzDa()) bau('square'); if (id === 'stadtbus') bau('stadtbus');
  if (id === 'nell' || id === 'mittelstadt' || id === 'stadtbus') o.push({ label: tx(H2.wohnen), run: () => { ui.close(); setTimeout(() => ui.build && ui.build('living'), 40); } });
  if (id === 'abendzug' && festOffen() /* K3-P7 */) o.push({ label: tx(H2.festP), run: () => X.festSheet() });
  if ((id === 'mittelstadt' || id === 'fall6') && !bOfT('hotel') && window.K3BAU && K3BAU.sternOffen && K3BAU.sternOffen() && T3.hotelUI && T3.hotelUI.setzen) o.push({ label: tx(T3.hotelUI.setzen), run: () => K3BAU.platzWaehlen() });   // HOTFIX-FALL5
  return o;
}
// ---------- Fundstücke Runde 2: 12 Stücke in eigenen Ketten (alte Ketten bleiben abgeschlossen) ----------
let fundOk = 0;
function fundReg() {
  if (fundOk || !window.FUND || !FUND.add) return; fundOk = 1; const KE = T3.KETTEN || {}, ketten = {};
  for (const k in KE) ketten['k3_' + k] = Object.assign({}, KE[k], { k3: 1 });
  const list = (T3.FUND || []).map(f => { const kk = Object.keys(KE).find(k => (KE[k].ids || []).includes(f.id)); const o = Object.assign({}, f, f.x || {}, { ab: 3, k3: 1, kette: kk ? 'k3_' + kk : null }); delete o.x; return o; });
  FUND.add(list, ketten, (window.K3ART && K3ART.fundIco) || null);   // Symbole von P3; ohne Symbol bleibt ein Stück unauffindbar (fund.js)
}
try { fundReg(); } catch (e) { console.warn('k3 fund', e); }   // fund.js lädt nach dieser Datei: k3slow meldet die Stücke beim ersten Takt an
G.on('event', e => { if (!G.S || (+F_().kapitel || 1) < 3) return;
  if (e.type === 'k3ort') { try { tapOrt(e.id); } catch (x) { console.warn('k3 ort', x); } return; }   // k3-welt.js meldet angetippte feste Orte
  if ((e.type === 'upgraded' || e.type === 'renovated') && e.b && e.b.t === 'hotel' && window.FUND && FUND.story) { const [x, y] = bCenter(e.b); FUND.story('hotel', e.b.lv || 1, x, y); }
  if (e.type === 'gebiet' && /^trasse[123]$/.test(e.id || '')) { const l = (QT('trasse').stueck || [])[+e.id.slice(6) - 1]; if (l) setTimeout(() => toast(tx(l)), 4500); } });
// ---------- Dev/Test: Sprung „Kapitel 3, Aufgabe n“ ----------
function erfuelle(q) {   // setzt, was sich setzen lässt (Flags, Zähler, Fälle); alles andere gilt über force als erfüllt
  const S0 = G.S, F = S0.flags, K = k3(); let rest = 0;
  const geh = ([k, ...a]) => { if (k === 'all') return a.forEach(geh); if (k === 'flag') { if (!F[a[0]]) F[a[0]] = a[0] === 'k3_werk' ? 'genoss' : a[0] === 'k3_hebel' ? 'dicht' : 1; } else if (k === 'flagmin') F[a[0]] = Math.max(+F[a[0]] || 0, a[1]); else if (k === 'stat') S0.stat[a[0]] = Math.max(S0.stat[a[0]] || 0, a[1]); else if (k === 'fall') X.k2().fall[a[0]] = 1; else rest = 1; };
  geh(q.need); if (rest) K.force[q.id] = 1;
}
function dev(n) {
  const S0 = G.S, F = S0.flags, K2s = X.k2(); if (!S0) return false;
  if ((+F.kapitel || 1) < 3) { for (const q of (window.K2 ? K2.Q2 : [])) { K2s.done[q.id] = 1; K2s.intro[q.id] = 1; S0.goals['k2_' + q.id] = 1; } K2s.i = window.K2 ? K2.Q2.length : 99; ['zwerge', 'licht', 'festkasse'].forEach(c => { K2s.fall[c] = 1; });
    Object.assign(F, { k2brief: 1, k2end: 1, k3brief: 1, k2_finale: 1, k2_epilog: 1, reno_sternwarte: 1, stern_key: 1, kapitel: 3 }); S0.stat.stadtfest = Math.max(1, S0.stat.stadtfest || 0); K2s.baum = 2; const it = (S0.post || []).find(x => x.k3); if (it) { it.done = 1; it.read = 1; } }
  const K = k3(); n = Math.max(1, Math.min(Q3.length, n | 0 || 1));
  for (let i = K.i; i < n - 1; i++) { const q = Q3[i]; erfuelle(q); K.done[q.id] = 1; K.intro[q.id] = 1; S0.goals['k3_' + q.id] = 1; } K.i = Math.max(K.i, n - 1); K.vorab = null; K.nacht = []; quiet0 = 0; return true;
}
function devNext() { const q = k3cur(); if (!q) return false; k3().intro[q.id] = 1; erfuelle(q); return true; }

const K3 = window.K3 = {
  Q3, STUFE3, GAP, get on() { return k3on(); }, get state() { return G.S ? k3() : null; }, reach, ort, tapOrt, begin: k3begin, dev, devNext, _t: { thorne, nell, weiche, keller, hebel, finale, solve, key, versammlung, versFrage, k3End },
  _p7: { k3say: (sq, o) => k3say(sq, Object.assign({ szene: 1, sofort: 1 }, o)) /* 31-KARTE: Finale bleibt Szene und wartet nicht */, ruhig, erz, k3, QT, HL, M3, aktiv, busy(v) { if (v != null) finBusy = v ? 1 : 0; return finBusy; } },   // K3-P7: Helfer für js/k3-finale.js
  get current() { const q = k3cur(); if (!q) return null; const [a, b] = prog(q), h = k3hint(q), T = QT(q.id); return { id: 'k3_' + q.id, title: tx(T.t), goal: tx(T.g) + (h ? ' — ' + h : ''), hint: h, cur: a, max: b, z: k3().force[q.id] ? null : I.zahlen(q) /* 35-KAP */, gold: q.gold, index: k3().i, total: Q3.length, chapter: 3, akt: q.akt }; },
  get list() { const K = k3(); return Q3.map((q, i) => { const T = QT(q.id), h = i === K.i ? k3hint(q) : ''; return { id: 'k3_' + q.id, title: tx(T.t), goal: tx(T.g) + (h ? ' — ' + h : ''), done: !!K.done[q.id], active: i === K.i, gold: q.gold }; }); },
};
window.STORY_K3 = {   // Haken für story.js und story-k2.js
  on: () => k3on(), cur: () => k3cur(), introDone: q => !!k3().intro[q.id], get current() { return K3.current; }, get list() { return K3.list; },
  update: () => k3update(), slow: () => k3slow(), tap: b => k3tap(b), read: it => k3read(it), whoX, spurPos: spurPos3, solve, curCase, orte, goList, scene: () => !!finBusy,
};
}
}
