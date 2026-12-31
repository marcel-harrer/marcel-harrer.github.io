// Fogwick – Story als Daten (Agent STADT): Kapitel 1 „Ankunft im Nebel“ mit Bürgermeisterin Rosie Crane.
// Quests, Dialoge, Briefe und Hauptfiguren sind reine Datentabellen (DE + EN); der kleine Ablauf-Teil steht unten.
// Anzeige über ui.dialog({ who, portraitLook, lines, mood, choices, onClose }) – fehlt das Fenster, greift js/fallback-ui.js.
{
'use strict';
const L = (de, en) => ({ de, en });
const tx = o => window.pName(o == null ? '' : typeof o === 'string' ? o : (o[window.LANG] || o.de));

// ---------- Hauptfiguren (handgeschrieben; alles Fehlende würfelt der Generator) ----------
const mains = [
  { key: 'rosi', first: 'Rosie', last: 'Crane', sex: 'f', age: 68, arch: 'beamter', role: 'erwachsen', jobT: 'rathaus', at: [14, 13], stats: { gesellig: 8, mut: 6, ordnung: 5, neugier: 7, herz: 10, fleiss: 7, aberglaube: 6 }, traits: ['hilfsbereit', 'gelassen', 'vertraeumt'], interests: ['klatsch', 'natur', 'lesen', 'essen', 'tiere'], ziel: 'ruhe', single: false, geld: 140, look: { body: 'round', skin: 's2', hair: { style: 'dutt', color: 'silber' }, face: { shape: 'rund', detail: 'lachfalten', lashes: true }, top: 'bluse:creme:rosa', bottom: 'rock:weinrot', shoes: 'halbschuhe:braun:braun', jacket: 'strickjacke:flieder', jAlways: true, glasses: 'rund:gold', accessory: ['perlenkette'], color: 'flieder', sex: 'f', tights: 'beige' } },
  { key: 'ida', first: 'Ida', last: 'Lumdal', sex: 'f', age: 29, arch: 'beamter', jobT: 'rathaus', at: [15, 13], traits: ['pflichtbewusst', 'scharfe_augen', 'romantisch'], ziel: 'karriere' },
  { key: 'alma', first: 'Alma', last: 'Starholt', sex: 'f', age: 71, arch: 'rentner', at: [15, 13], traits: ['fenstergucker', 'klatschmaul', 'fruehaufsteher'] },
  { key: 'hugo', first: 'Hugo', last: 'Tannrow', sex: 'm', age: 52, arch: 'landwirt', jobT: 'hof', at: [27, 8], traits: ['fruehaufsteher', 'gewohnheitstier', 'tierlieb'] },
  { key: 'viktor', first: 'Victor', last: 'Kormer', sex: 'm', age: 38, arch: 'arbeiter', jobT: 'saegewerk', at: [14, 17], traits: ['pflichtbewusst', 'gewohnheitstier', 'geizig'], ziel: 'haus', single: false },
  { key: 'rico', first: 'Rico', last: 'Kormer', sex: 'm', age: 15, arch: 'arcadekid', at: [14, 17], traits: ['rebell', 'morgenmuffel', 'abenteuerlustig'] },
  { key: 'vesper', first: 'Vesper', last: 'Mornholt', sex: 'f', age: 17, arch: 'gothic', at: [14, 17], group: 'nachtkreis', traits: ['nachtaktiv', 'vertraeumt', 'tierlieb'], interests: ['duester', 'lesen', 'musik', 'tiere', 'ruhe'] },
  { key: 'milo', first: 'Milo', last: 'Fennmark', sex: 'm', age: 34, arch: 'ladenbesitzer', jobT: 'gemischt', at: [20, 17], traits: ['angsthase', 'hilfsbereit', 'romantisch'], ziel: 'laden', geld: 220, wantLease: 'gemischt' },
];

// ---------- Kapitel 1: Quests (need = Ziel als Daten, siehe NEED unten) ----------
const R = 'rosi';
// Kapitel 1 „Neuer Anfang“ (22.12.2026): 11 Aufgaben, Texte in js/i18n-k1.js (window.K1NEU). Entfallen: sicherheit, steuern, bilanz, fest.
const K1 = window.K1NEU || { order: [], quests: {}, hints: {}, anlass: {}, briefe: {}, abend: {}, finale: {}, wilma80: [], album: {}, migration: {} };
const quests = K1.order.map(id => Object.assign({ id }, K1.quests[id]));
{ const pz = quests.find(q => q.id === 'platz'); if (pz) pz.need = ['marktplatz', 6]; const mk = quests.find(q => q.id === 'markt'); if (mk) mk.need = ['markttag', 1]; }   // Marktplatz: Fläche „Wochenmarkt“ ab 6 Feldern oder Gebäude „square“ · Markttag: erst nach dem Markt UND der Stufe
const OLDQ = ['rathaus', 'wohnen', 'sicherheit', 'zuzug', 'ankunft', 'baeckerei', 'steuern', 'felder', 'park', 'arbeit', 'bilanz', 'herz', 'fest', 'markt'];   // alte Reihenfolge (nur für die Migration alter Spielstände)

// ---------- Briefe und kleine Szenen ----------
const LETTERS = {
  licht: { who: 'alma', mood: 'idee', lines: [L('{greet}! Ich schaue ja nie aus dem Fenster. Aber letzte Nacht habe ich zufällig gesehen: In der alten Sternwarte am Hang hat ein Licht geflackert.', '{greet}! I never look out the window, of course. But last night I happened to see a light flickering in the old observatory on the slope.'), L('Sagen Sie es nicht weiter. (Ich habe es schon dem Kiosk erzählt.) – Ihre Alma Starholt', 'Don’t tell anyone. (I already told the newsstand.) – Yours, Alma Starholt')] },
  rat: { who: R, mood: 'nett', lines: [L('Guten Morgen, {name}! Ich habe beim Land angerufen: Für den Neuanfang gibt es einen Start-Zuschuss von 600 G. Schon in der Kasse!', 'Good morning, {name}! I called the county: there\u2019s a 600 G grant for our fresh start. Already in the coffers!'), L('Mein Rat: erst Häuser und Läden, dann Arbeit. Die kleine Zahl unterm Geld zeigt, was pro Sekunde dazukommt. „Kasse“ zeigt, was sich lohnt.', 'My advice: homes and shops first, then jobs. The small number under your money shows what comes in each second. “Ledger” shows what pays.'), L('Ist die Zahl anfangs rot? Keine Angst: Bauen und Unterhalt kosten. Sind Häuser bewohnt und Läden offen, kommt mehr herein als hinaus.', 'Is the number red at first? Don\u2019t worry: building and upkeep cost money. Once homes are full and shops open, more comes in than goes out.')] },
  wilma: { who: R, mood: 'angst', lines: [L('Hast du es schon gehört? {n} hat letzte Nacht eine weiße Gestalt gesehen – draußen am Nebelrand, beim alten Hotel!', 'Have you heard? {n} saw a white figure last night – out by the fog\u2019s edge, near the old hotel!'), L('Meine Großmutter hat immer von der Wilma erzählt. Eine Dame aus den Zwanzigerjahren, die auf jemanden wartet.', 'My grandmother always spoke of Wilma. A lady from the twenties, waiting for someone.'), L('Ich glaube, sie ist nicht böse. Nur einsam. Wie unser ganzes Tal. Wenn du sie nachts siehst – sei freundlich zu ihr.', 'I don\u2019t think she\u2019s wicked. Just lonely. Like our whole valley. If you see her at night – be kind to her.')] },
  bilanz: { who: 'ida', mood: 'nett', lines: [L('Monatsbilanz {m}: Summe {s}\u00a0G. Kasse: {g}\u00a0G · Einwohner: {p} · Ansehen: {a} · Herz des Tals: {h} %.', 'Monthly balance {m}: total {s}\u00a0G. Coffers: {g}\u00a0G · residents: {p} · renown: {a} · Heart of the Valley: {h} %.'), L('{c} – Ida Lumdal, Sekretariat', '{c} – Ida Lumdal, town office')] },
  druck: { who: R, mood: 'wolke', lines: [L('Ich mache mir Sorgen um {n}. Da hängt eine dunkle Wolke: {w}.', 'I\u2019m worried about {n}. There\u2019s a dark cloud there: {w}.'), L('Wenn zu viel zusammenkommt, macht ein Mensch manchmal Dummheiten. Aber wer aufgefangen wird, kommt wieder auf die Beine. Sollen wir helfen?', 'When too much piles up, a person sometimes does foolish things. But with a helping hand, people get back on their feet. Shall we help?')] },
  pacht: { who: R, mood: 'lachen', lines: [L('Gute Nachrichten, {name}: {n} pachtet {b}! Die Pacht kommt sicher jeden Monat – und {n} hat endlich den eigenen Laden.', 'Good news, {name}: {n} is leasing the {b}! The rent comes in steadily every month – and {n} finally has a shop of their own.')] },
  wilmaTap: { who: 'wilma', mood: 'angst', lines: [L('… Huch! Besuch? Nach so langer Zeit …', '… Oh! A visitor? After all this time …'), L('Ist der Abendzug von Marrow Junction schon da? Ich warte doch auf … ach. Es ist so neblig geworden.', 'Has the evening train from Marrow Junction arrived? I\u2019m waiting for … oh. It has grown so foggy.'), L('Du bist freundlich … {name}. Ja … so heißt du. Das merke ich mir. Vielleicht … komme ich wieder.', 'You are kind … {name}. Yes … that is your name. I shall remember it. Perhaps … I\u2019ll come again.')] },
};
if (K1.briefe && K1.briefe.steuerKnapp) { LETTERS.steuerKnapp = K1.briefe.steuerKnapp; LETTERS.steuerVoll = K1.briefe.steuerVoll; LETTERS.bilanz1 = { who: 'ida', mood: 'nett', lines: LETTERS.bilanz.lines.concat([K1.briefe.bilanzErste]) }; }   // K1 NEU: Steuer-Briefe statt Aufgabe, PS bei der ersten Bilanz
const BILANZ_C = [L('Wir sollten sparsamer bauen – oder mehr einnehmen.', 'We should build more thriftily – or earn more.'), L('Solide. So darf es weitergehen.', 'Solid. Let it carry on like this.'), L('Ein glänzender Monat! Mrs Crane hat vor Freude eine Masche fallen lassen.', 'A splendid month! Mrs. Crane dropped a stitch for joy.')];

// ---------- Ablauf ----------
const S = () => G.S, st = () => G.S.story;
const main = k => G.people.find(p => p.key === k);
const whoOf = k => { if (k === 'wilma') return { who: t('s_who_wilma'), portraitLook: null, ghost: true }; const p = typeof k === 'object' ? k : main(k) || main(R); const mm = mains.find(x => x.key === k); return p ? { who: PEOPLE.name(p), portraitLook: PEOPLE.lookNow(p), person: p } : { who: mm ? mm.first + ' ' + mm.last : '', portraitLook: null }; };   // wer noch nicht zugezogen ist, wird von Rosie vertreten
const fill = (s, p) => { if (p) for (const k in p) s = s.split('{' + k + '}').join(p[k]); return s; };
const NEED = {
  stat: (k, n) => [G.S.stat[k] || 0, n], flag: k => [G.S.flags[k] ? 1 : 0, 1], built: (ts, n) => [ts.reduce((s, k) => s + (G.S.stat['built_' + k] || 0), 0) - ((st().bases || {})[ts.join()] || 0), n],
  all: (...subs) => { let a = 0, b = 0; for (const [k, ...x] of subs) { const r = NEED[k](...x); a += Math.min(r[0], r[1]); b += r[1]; } return [a, b]; },
  count: (ts, n) => [G.S.b.filter(b => ts.includes(b.t)).length + (window.SIM && SIM.flCount ? SIM.flCount(ts) : 0), n], /* FLAECHE: Park-Fläche (≥ 4 Felder) zählt als Park, Feld-Flächen zählen je Feld */ beds: n => [G.bedsFree(), n], platz: n => [bedsNow(), n],
  jobless: n => { const j = G.S.people.filter(p => p.role === 'erwachsen' && !p.job).length; return [j <= n ? 1 : 0, 1]; },
  any: (...alts) => { let best = [0, 1]; for (const [k, ...a] of alts) { const r = NEED[k](...a); if (r[0] / r[1] > best[0] / best[1]) best = r; } return best; },
  marktplatz: n => { if (G.S.b.some(b => b.t === 'square' && !b.closed)) return [n, n]; return [Math.min(n, marktGroesse()), n]; }, markttag: n => [G.S.flags.mtDone && G.S.stage >= 1 ? n : 0, n],
  open: tp => [G.S.b.some(b => b.t === tp && !b.closed && b.betrieb !== 'leer' && b.staff > 0) ? 1 : 0, 1], herz: n => [Math.round(G.S.herz), n], stage: n => [G.S.stage, n], pop: n => [G.S.people.length, n],
};
const marktGroesse = () => { try { const F = window.FLAECHE; if (!F || !F.liste) return 0; let m = 0; for (const id of F.liste('markt')) { const f = F.get(id); if (f && f.n > m) m = f.n; } return m; } catch (e) { return 0; } };   // größte Wochenmarkt-Fläche (Felder)
const bedsNow = () => G.S.b.reduce((s, b) => { const c = b.closed ? 0 : (SIM.DB(b).cap || 0); return c ? s + Math.max(0, c - G.S.people.filter(p => p.home === b.id).length) : s; }, 0);   // freie Betten in allen Wohnhäusern
const capNow = () => G.S.b.reduce((s, b) => s + (b.closed ? 0 : (SIM.DB(b).cap || 0)), 0);
const cur = () => G.S.flags.free ? null : quests[st().i] || null;
const F_ = () => G.S.flags;
const marktReady = () => { const S0 = G.S, F = S0.flags; if (F.free || F.mtDone) return false; const q = cur(); return !!(q && q.id === 'markt' && st().done.platz && S0.people.length >= 30 && S0.ansehen >= 100 && !S0.fest); };   // K1 NEU: Markttag kann eröffnet werden
const H = (k, p) => { let r = tx(K1.hints[k] || ''); if (p) for (const x in p) r = r.split('{' + x + '}').join(p[x]); return r; };
function hint(q) {
  q = q || cur(); if (!q) return ''; const S0 = G.S, k = q.need[0], [a, b] = progress(q);
  if (q.id === 'markt' && window.VORMERK && VORMERK.has('markttag')) return VORMERK.zeilen().join(' · ');
  if (q.id === 'markt') { if (S0.fest && S0.fest.markt || F_().mtLauf && S0.fest) return H('marktLaeuft'); if (marktReady()) return H('marktBereit'); return H('marktWachsen', { p: S0.people.length, a: Math.round(S0.ansehen) }); }
  if (q.id === 'platz') return S0.b.some(x => x.t === 'square') ? '' : H('platzKlein', { a: Math.min(6, marktGroesse()) });
  if (q.id === 'baeckerei') { const bk = S0.b.find(x => x.t === 'baeckerei'); return !bk ? tx(L('Baue eine Bäckerei.', 'Build a bakery.')) : bk.closed ? tx(L('Tippe die Bäckerei an: herrichten (500 G).', 'Tap the bakery: restore it (500 G).')) : bk.betrieb === 'leer' && !G.freeUnits() ? tx(L('Für den Bäcker brauchst du eine freie Wohnung – baue eine Hütte. (Oder Bäckerei antippen → Stadtbetrieb.)', 'The baker needs a vacant home – build a cabin. (Or tap the bakery → town business.)')) : bk.betrieb === 'leer' ? tx(L('Pächter fehlt: Zuzügler mit Laden-Wunsch aufnehmen oder Bäckerei antippen → Stadtbetrieb.', 'No tenant yet: welcome a newcomer who wants a shop, or tap the bakery → town business.')) : !bk.staff ? (G.freeUnits() ? tx(L('Es fehlen Arbeitskräfte: nimm Zuzügler auf.', 'No workers yet: welcome newcomers.')) : tx(L('Es fehlen Arbeitskräfte – und Platz für sie: baue ein Wohnhaus.', 'No workers yet – and no room for them: build a home.'))) : ''; }
  if (q.id === 'wohnen') return H('wohnen', { a: a, b: b });
  if (q.id === 'ankunft') { const p = G.S.flags.showP && SIM.personById(G.S.flags.showP); return p ? tx(L('Tippe {n} an – der gelbe Pfeil zeigt, wo.', 'Tap {n} – the yellow arrow shows where.')).replace('{n}', p.first) : ''; }
  if (q.id === 'arbeit') return tx(L('{n} Leute suchen Arbeit.', '{n} people are looking for work.')).replace('{n}', S0.people.filter(p => p.role === 'erwachsen' && !p.job).length);
  if (q.id === 'zuzug') return S0.queue.length ? (G.arrivalStats({}).sel.fit || !G.arrivalsOpen && !G.arrivalsWaiting ? '' : tx(L('Kein Haus frei: baue ein Wohnhaus.', 'No vacant home: build one.'))) : tx(L('Gerade wartet niemand – morgen früh kommt jemand.', 'Nobody is waiting right now – someone will come tomorrow morning.'));
  if (q.id === 'herz') { let w = null; try { const r = (G.wishBoard || [])[0]; if (r && r.people && r.people[0]) w = { w: r.people[0].first, x: G.name(r.t) }; } catch (e) { /* egal */ } return w ? H('herzWunsch', { p: S0.people.length, n: Math.round(S0.herz), w: w.w, x: w.x }) : tx(L('{p}/20 Einwohner · Herz {n}/62 % – hilft: Wünsche erfüllen, Park, Arbeit', '{p}/20 residents · heart {n}/62 % – helps: grant wishes, park, jobs')).replace('{n}', Math.round(S0.herz)).replace('{p}', S0.people.length); }
  return b > 1 ? a + ' / ' + b : '';
}
function progress(q) { q = q || cur(); if (!q) return [1, 1]; const [k, ...a] = q.need; const r = NEED[k](...a); return [Math.min(r[0], r[1]), r[1]]; }
/* 35-KAP: mehrere Bedingungen nie zusammenzählen – zahlen(q) = die offenen Zähler einzeln [{ k, cur, max }] oder null (dann gilt cur/max wie bisher) */
const blaetter = n => { const g = n[0] === 'all' ? n.slice(1) : NEED[n[0]] && NEED[n[0]].teile ? NEED[n[0]].teile(...n.slice(1)) : null; return g ? [].concat(...g.map(blaetter)) : [n]; };
function zahlen(q) { try { const T = blaetter(q.need).map(([k, ...a]) => { const r = NEED[k](...a); return { k, cur: Math.min(r[0], r[1]), max: r[1] }; }); return T.length < 2 || T.every(z => z.max <= 1) ? null : T.filter(z => z.max > 1 && z.cur < z.max); } catch (e) { return null; } }
// Dialog-Warteschlange: immer nur ein Fenster; solange es offen ist, steht die Spielzeit
const queue = []; let showing = null, pumpT = 0;
const sayKey = d => d ? (d.menu || '') + '|' + (d.who || '') + '|' + (d.lines || []).join('\u00a6') : '';   // 28-HAENGER
// 31-KARTE: drei Stufen – A Szene (Fenster, sperrt), B Rosie-Karte (ui.fluester, sperrt nicht, after sofort), C Tagebuch (G.S.tagebuch, nur Schlüssel)
let tapCtx = 0, ruheSeit = 0, seqN = 0, seqAuto = 0; const seqShown = {};
const TAPEV = /^(click|pointerup|pointerdown|touchend|touchstart|mouseup|keydown)$/;
const vomSpieler = () => tapCtx > 0 || !!(window.event && window.event.isTrusted && TAPEV.test(window.event.type));   // selbst geöffnet: im Tipp-Handler oder in STORY.tapBuilding/readPost/… (tapCtx)
const ruheJetzt = () => !uiBusy() && !(window.ui && ui.open);
setInterval(() => { try { if (G.S && !ruheJetzt()) ruheSeit = performance.now(); } catch (e) { /* noch nicht geladen */ } }, 200);   // 31-KARTE: Zeitpunkt, wann zuletzt etwas offen war (danach 3 s Ruhe)
const imTap = f => { tapCtx++; try { return f(); } finally { tapCtx--; } };
const artOf = d => d.art || ((d.choices && d.choices.length) || d.tap || d.szene || d.menu || d.ghost || d.letter || d.applicant || !(window.ui && ui.fluester) ? 'szene' : 'karte');
function say(d) { /* 34-KREATIV */ if (window.KREATIV && KREATIV.an && !d.tap && !vomSpieler()) return; const k = sayKey(d); if (k !== '||' && (sayKey(showing) === k || queue.some(q => sayKey(q) === k))) return; if (!d.tap && vomSpieler()) d.tap = 1; d.art = artOf(d);
  if (d.seq == null) { if (!seqAuto) { seqAuto = 'a' + (++seqN); Promise.resolve().then(() => { seqAuto = 0; }); } d.seq = seqAuto; }   // 31-KARTE: alles, was in einem Rutsch kommt, ist eine Folge
  queue.push(d); Promise.resolve().then(pump); }   // 31-KARTE: erst nach dem Rutsch zeigen (Punkte + Überspringen kennen die ganze Folge) · 28-HAENGER: gleiches Fenster nie stapeln (mehrfach angetippt → genau eins)
// 31-KARTE: Tagebuch – Eintrag { k: Text-Schlüssel, d: Tag (-1 = früher), c: Kapitel, u: 1 = ungelesen }, höchstens 300
const tbList = () => { const S0 = G.S; if (!Array.isArray(S0.tagebuch)) S0.tagebuch = []; return S0.tagebuch; };
function logTb(d, gelesen) { const ks = d && d.tbk ? [].concat(d.tbk) : []; if (!ks.length || !G.S) return; const L0 = tbList(); for (const k of ks) { if (!k || d['_tb' + k]) continue; d['_tb' + k] = 1; const last = L0[L0.length - 1]; if (last && last.k === k && last.d === G.S.day) { if (gelesen) delete last.u; continue; } const e = { k, d: G.S.day, c: +G.S.flags.kapitel || 1 }; if (!gelesen) e.u = 1; L0.push(e); } while (L0.length > 300) L0.shift(); }
function tbGelesen(ks) { const L0 = tbList(); for (const k of [].concat(ks || [])) for (let j = L0.length - 1; j >= 0; j--) if (L0[j].k === k) { delete L0[j].u; break; } }
const kopie = d => { const o = {}; for (const f of ['who', 'portraitLook', 'ghost', 'spurBild', 'stranger', 'lines', 'mood', 'letter', 'quest', 'questDone', 'person', 'pid', 'kurz']) if (d[f] !== undefined) o[f] = d[f]; return o; };
function karte(grp) {   // 31-KARTE: Stufe B – Karte zeigen, ins Tagebuch schreiben, alle after sofort (Flags und Folge-Schritte wie beim Durchtippen)
  for (const d of grp) logTb(d, 0);
  const last = grp[grp.length - 1], items = grp.map(kopie), ks = [].concat(...grp.map(d => d.tbk ? [].concat(d.tbk) : [])), qd = grp.find(d => d.quest && d.quest.goal);
  try { ui.fluester({ who: last.who, portraitLook: last.portraitLook, ghost: last.ghost, spurBild: last.spurBild, person: last.person, mood: last.mood, kurz: last.kurz || String((last.lines || [])[(last.lines || []).length - 1] || ''), goal: qd ? qd.quest.goal : '', items, keys: ks,
    open: (its, kk) => { tbGelesen(kk || ks); const sq = 'o' + (++seqN); for (const it of (its || items)) say(Object.assign({}, it, { tap: 1, art: 'szene', seq: sq })); } }); } catch (e) { console.error(e); }
  for (const d of grp) { try { d.after && d.after(); } catch (e) { console.error(e); } }
}
function pump() {
  if (showing || !queue.length) return;
  { const now = performance.now(), warte = q => !q.tap && !q.sofort && (!ruheJetzt() || now - ruheSeit < 3000);   // 31-KARTE: alles (auch mit Antworten) wartet, bis nichts offen ist + 3 s – außer der Spieler hat es selbst geöffnet · Notbremse 10 min
    if (warte(queue[0])) { const j = queue.findIndex(q => !warte(q)); if (j > 0) queue.unshift(queue.splice(j, 1)[0]); else if ((queue[0]._w = (queue[0]._w || 0) + 1) < 1200) { clearTimeout(pumpT); pumpT = setTimeout(pump, 500); return; } } }   // selbst Geöffnetes zieht an Wartendem vorbei
  const d0 = queue[0];
  if (d0.art === 'karte') { const grp = [queue.shift()]; for (let j = 0; j < queue.length;) { if (queue[j].seq === d0.seq && queue[j].art === 'karte') grp.push(queue.splice(j, 1)[0]); else j++; } karte(grp); setTimeout(pump, 250); return; }   // 31-KARTE
  const d = showing = queue.shift(); let closed = false;
  const fin = r => { if (closed) return; closed = true; showing = null; G.dialogOpen = false; clearTimeout(tm); const cb = d.after; if (r != null && d.choices && typeof r !== 'object') { const c = d.choices[r] || d.choices.find(x => x.id === r); if (c && !c._ran) c.fn(); } cb && imTap(cb); setTimeout(pump, 250); };
  for (const c of d.choices || []) { const f = c.run; c._ran = 0; c.fn = c.onPick = c.action = c.cb = () => { if (c._ran) return; c._ran = 1; try { f && imTap(f); } finally { fin(); } }; c.text = c.label; }
  d.onClose = d.onDone = d.done = d.close = fin; G.dialogOpen = true;
  { const same = q => q.seq != null && q.seq === d.seq && q.art === 'szene', mine = !(d.choices && d.choices.length); let rest = 0; if (mine) for (const q of queue) { if (!same(q)) continue; rest += (q.lines || []).length; if (q.choices && q.choices.length) break; }   // 31-KARTE: Punkte „● ● ○“ und Überspringen über die ganze Folge
    d.dots = { vor: seqShown[d.seq] || 0, rest }; seqShown[d.seq] = (seqShown[d.seq] || 0) + (d.lines || []).length; if (Object.keys(seqShown).length > 40) for (const k in seqShown) if (k !== String(d.seq)) delete seqShown[k];
    d.seqRest = () => mine && !closed && queue.some(same);
    d.onSkipAll = () => { if (!d.seqRest()) return false; const mid = []; let ziel = null;   // alle wartenden Fenster derselben Folge aus der Warteschlange, jedes after ausführen, letztes Fenster (mit Antworten) zeigen
      for (const q of queue) { if (!same(q)) continue; if (q.choices && q.choices.length) { ziel = q; break; } mid.push(q); }
      if (!ziel) ziel = mid.pop(); for (const q of mid) queue.splice(queue.indexOf(q), 1); queue.splice(queue.indexOf(ziel), 1); queue.unshift(ziel); ziel._skipEnd = 1; ziel.sofort = 1;
      seqShown[d.seq] = (seqShown[d.seq] || 0) + mid.reduce((s, q) => s + (q.lines || []).length, 0);
      fin(null); imTap(() => { for (const q of mid) { logTb(q, 1); try { q.after && q.after(); } catch (e) { console.error(e); } } }); return true; }; }
  logTb(d, 1);
  let tm = 0; const hasL = G.S && false;
  try { let r; if (window.ui && typeof ui.dialog === 'function') r = ui.dialog(d); else { G.emit('dialog', d); } if (d.ghost) wilmaBild(d.mood); if (r && typeof r.then === 'function') r.then(fin, fin); } catch (e) { console.error(e); fin(); }
  // Sicherheitsnetz: meldet das Fenster nie „zu“, geht es nach großzügiger Lesezeit weiter
  tm = setTimeout(() => { if (!closed && !document.querySelector('.dlg-open,[data-dialog-open],#dlg:not([hidden]),#dialog:not([hidden])')) fin(); }, 20000 + (d.lines || []).join('').length * 90);
}
function wilmaBild(mood) { try { const K = window.CHARSK3; if (!K || !K.wilma) return; const c = document.querySelector('#kdlg .kd-port canvas.kpc'); if (!c) return; const m = { angst: 'angst', nett: 'nett', lachen: 'lachen', idee: 'nachdenklich', naja: 'traurig', wolke: 'traurig' }[mood] || 'nachdenklich', w = K.wilma(m); if (!w) return; const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.drawImage(w, 0, 0, w.width, w.height, 0, 0, c.width, c.height); } catch (e) { /* egal */ } }
function dialog(who, lines, o) { const w = whoOf(who); say(Object.assign({ who: w.who, portraitLook: w.portraitLook, ghost: !!w.ghost, lines: lines.map(l => fill(tx(l), o && o.p)), mood: (o && o.mood) || 'nett' }, o || {})); }
// Briefe, die keine Antwort sofort brauchen, landen im Rathaus-Postfach (nie mitten in einer Aufgabe stören)
const POSTED = { licht: 'info', rat: 'info', bilanz: 'info', bilanz1: 'info', steuerKnapp: 'info', steuerVoll: 'info', pacht: 'info', wilma: 'story', druck: 'antrag' };
function letter(id, p, extra) { window.SND && SND.play('brief'); const Lt = LETTERS[id], w = whoOf(Lt.who); const lines = Lt.lines.map(l => fill(tx(l), p));
  if (POSTED[id]) { G.post.add({ kind: POSTED[id], letter: id, who: w.who, title: lines[0], lines, mood: Lt.mood, key: Lt.who, pid: extra && extra.pid, help: id === 'druck' ? 1 : 0, balance: extra && extra.balance ? 1 : 0 }); return; } G.S.letters.push({ id, day: G.S.day, who: w.who, lines }); if (G.S.letters.length > 20) G.S.letters.shift(); say(Object.assign({ who: w.who, portraitLook: w.portraitLook, lines, mood: Lt.mood, letter: Lt.who !== R && Lt.who !== 'wilma', ghost: !!w.ghost }, extra || {})); }
/* LW3-8: Monatsbilanz als stille Stapel-Zeile (kein Ton, kein Postfach); „Ansehen“ öffnet die Bilanz (neuigkeiten.js data-nw="b"). false = NEWS fehlt → Brief wie bisher */
function bilanzZeile(rec) { const N = window.NEWS; if (!N || !N.add) return false;
  const cur = window.LANG === 'en' ? 'en' : 'de', mon = l => { const D = window.I18N && I18N[l], m = D && D['s_mon' + rec.month]; return m ? m + ' ' + rec.year : ''; }, kurz = mon(cur), zw = !!kurz && rec.name !== kurz;
  const nm = l => { const b = mon(l); if (!b) return String(rec.name || ''); const D = I18N[l]; return zw && D.s_zwbil ? D.s_zwbil.replace('{m}', b) : b; }, s = (rec.sum > 0 ? '+' : '') + rec.sum;
  const o = N.add({ k: 'bilanz', cat: 'meldung', ic: 'brief', col: rec.sum < 0 ? 'orange' : 'blau', bil: 1, t: { de: 'Monatsbilanz ' + nm('de') + ': ' + s + '\u00a0G · Kasse ' + rec.gold + '\u00a0G', en: 'Monthly balance ' + nm('en') + ': ' + s + '\u00a0G · coffers ' + rec.gold + '\u00a0G' } });
  if (!o) return false; try { N.patch(o.id, { bil: 1 }); } catch (e) { /* egal */ } return true; }
function intro(q) { if (st().intro[q.id]) return; st().intro[q.id] = 1; if (q.id === 'felder' && !G.S.flags.hofHilfe) { G.S.flags.hofHilfe = 1; G.S.gold += 1500; const Ld = G.S.ledger; Ld.today.s_l_foerder = (Ld.today.s_l_foerder || 0) + 1500; Ld.month.s_l_foerder = (Ld.month.s_l_foerder || 0) + 1500; } if (q.id === 'zuzug' && !G.arrivalStats({}).sel.fit) { for (let k = 0; k < 10; k++) { const a = G.debug.newApplicant(); if (G.arrivalStats({}).sel.fit) break; G.rejectImmigrant(a.id, true); } } /* der erste Zuzügler passt sicher in ein altes Haus */ if (q.id === 'wohnen') st().capBase = capNow(); if (q.id === 'ankunft') showNewcomer(); st().bases = {}; if (q.id !== 'wohnen') (function scan(n) { if (!Array.isArray(n)) return; if (n[0] === 'built') st().bases[n[1].join()] = n[1].reduce((s, k) => s + (G.S.stat['built_' + k] || 0), 0); else for (const x of n) scan(x); })(q.need); dialog(R, q.intro, { mood: q.mood, quest: { id: q.id, title: tx(q.title), goal: tx(q.goal) }, tbk: 'K1.' + q.id + '.intro', kurz: kurzOf(q, 'intro'), szene: quests[0] === q ? 1 : 0 /* 31-KARTE: Kapitel-Start bleibt Szene */ }); G.emit('event', { type: 'quest', q }); }
let busyN = 0;
const uiBusy = () => { const sh = document.getElementById('sheet'); return !!(window.REGIE && REGIE.busy) || !!(G.ghost || G.tool) || !!document.getElementById('sfb-panel') || !!(sh && !sh.hidden) || !!document.querySelector('.k-open,[data-open="1"],.fd-card,#gb-card'); };
function update() {
  const s = st(), q = cur(); if (!q) return;
  if (G.S.flags.arrival) return;
  if (!s.intro[q.id]) { if (!showing) intro(q); return; }
  q.base = s.base || 0;
  const [a, b] = progress(q); if (a < b) return;
  const letzte = q.id === 'markt';   // K1 NEU: das Kapitel-Ende ist das Finale (Stadtstufen-Moment → Marktnacht → Karte), nicht diese Aufgabe
  window.SND && !letzte && SND.jingle('aufgabe', 'aufgabe');
  if (q.id === 'rathaus') G.releaseRosie();
  if (q.id === 'ankunft') { const p = SIM.personById(G.S.flags.showP); if (p && p.act && p.act.type === 'warten') p.act = { type: 'frei', until: 0 }; G.S.flags.showP = 0; }
  s.done[q.id] = 1; G.S.goals[q.id] = 1; s.i++; s.base = 0;
  if (q.id === 'wohnen') s.done.sicherheit = 1;   // K1 NEU: sim.js/lern.js öffnen den Zuzug noch über done.sicherheit (Haken A12/A14 im Patch) – Brücke, bis der Patch drin ist
  if (q.gold) { G.S.gold += q.gold; const Ld = G.S.ledger; Ld.today.s_l_foerder = (Ld.today.s_l_foerder || 0) + q.gold; Ld.month.s_l_foerder = (Ld.month.s_l_foerder || 0) + q.gold; }
  if (q.ansehen) G.debug.fame(q.ansehen, 'quest');
  window.ui && ui.toast && ui.toast(t('s_q_done', { q: tx(q.title) }) + (q.gold ? ' · ' + t('s_q_reward', { g: q.gold }) : '')); SIM.sfx('star');
  if (!letzte && q.outro && q.outro.length) dialog(R, q.outro, { mood: 'lachen', questDone: { id: q.id, title: tx(q.title), gold: q.gold }, tbk: 'K1.' + q.id + '.outro', kurz: kurzOf(q, 'outro') }); G.emit('event', { type: 'questDone', q });
  albumQuest(q.id);
  // Bäckerei hergerichtet → am nächsten Morgen kommt eine Bäckerin mit Erspartem (Unternehmerin in der Schlange)
}
const tutorial = () => !G.S.flags.free && !st().done.zuzug;
// ---------- Wilma-Mission (Ende Kapitel 1): Was sucht Wilma? ----------
const WM = {
  title: L('Was sucht Wilma?', 'What is Wilma looking for?'),
  goals: [L('Tippe Wilma an, wenn sie nachts erscheint (ab 22:30 am Friedhof).', 'Tap Wilma when she appears at night (from 10:30 pm by the graveyard).'), L('Stelle eine Laterne neben die Bushaltestelle (Bauen → Deko).', 'Place a street lamp next to the bus stop (Build → Decor).'), L('Schau nachts bei der Laterne an der Bushaltestelle vorbei.', 'Drop by the lamp at the bus stop at night.')],
  start: [L('Diese Wilma lässt mir keine Ruhe. Jede Nacht derselbe Weg: altes Hotel, Friedhof, Haltestelle. Sie sucht doch etwas!', 'This Wilma won\u2019t leave my mind. The same walk every night: old hotel, graveyard, bus stop. She\u2019s looking for something!'), L('Tippe sie an, wenn du sie siehst – vielleicht verrät sie es dir.', 'Tap her when you see her – perhaps she\u2019ll tell you.')],
  told: [L('… Der Abendzug. Er müsste längst da sein.', '… The evening train. It should have arrived long ago.'), L('Wo heute der Bus hält, war mein Bahnsteig. Dort brannte eine Laterne, die mir den Weg zeigte. Jetzt ist es dunkel … ich finde nicht hin.', 'Where the bus stops today … that was my platform. A lamp burned there and showed me the way. Now it is dark. I cannot find my way there.')],
  rosieLamp: [L('Die alte Bahnsteig-Laterne! Seit Jahrzehnten weg. Stell eine neue Laterne neben die Bushaltestelle – vielleicht findet Wilma dann ihren Weg.', 'The old platform lamp! Gone for decades. Put a new lamp next to the bus stop – perhaps Wilma will find her way then.')],
  waiting: [L('… Es ist noch so dunkel am Bahnsteig.', '… It is still so dark on the platform.')],
  lit: [L('Da brennt sie wieder! Schau heute Nacht an der Haltestelle vorbei. Ich hab so ein Gefühl …', 'It’s lit again! Drop by the stop tonight. I have a feeling …')],
  thanks: [L('Ein kleines Licht … Für heute Nacht reicht es. Danke, {name} … Jetzt finde ich die Bank, ohne mich zu verirren.', 'A small light … It will do for tonight. Thank you, {name} … Now I can find the bench without losing my way.'), L('Zu meiner Zeit gab es hier keinen Nebel …', 'In my day there was no fog here …')],
  done: L('Wilma hat jetzt ein kleines Licht zum Warten. +15 Ansehen, das Herz des Tals wird wärmer.', 'Wilma now has a small light to wait by. +15 renown, the Heart of the Valley grows warmer.'),
  rosieEnd: [L('Sie hat recht. Als ich ein Mädchen war, schien hier die Sonne.', 'She\u2019s right. When I was a girl, the sun shone here.'), L('Der Nebel kam vor sechzehn Jahren, in einer einzigen Nacht. Warum er blieb, weiß bis heute keiner. Das müssen wir herausfinden.', 'The fog came sixteen years ago, in a single night. Why it stayed, nobody knows to this day. We must get to the bottom of this.')],
  kurz: {   // 31-KARTE: Kurz-Sätze fürs Tagebuch (K1.WM.*), gelesen von tbRes()
    start: L('Wilma sucht etwas. Tippe sie nachts an – vielleicht verrät sie es.', 'Wilma is looking for something. Tap her at night – perhaps she\u2019ll tell you.'),
    told: L('Wilma wartet auf den Abendzug. Ohne Laterne findet sie ihren Bahnsteig nicht.', 'Wilma waits for the evening train. Without a lamp she can\u2019t find her platform.'),
    rosieLamp: L('Stell eine Laterne neben die Bushaltestelle, damit Wilma ihren Weg findet.', 'Put a lamp next to the bus stop so Wilma can find her way.'),
    lit: L('Die Laterne brennt. Schau heute Nacht an der Haltestelle vorbei.', 'The lamp is lit. Drop by the bus stop tonight.'),
    thanks: L('Wilma dankt für das Licht. Zu ihrer Zeit gab es hier keinen Nebel.', 'Wilma thanks you for the light. In her day there was no fog here.'),
    rosieEnd: L('Der Nebel kam vor sechzehn Jahren in einer Nacht. Warum er blieb, weiß keiner.', 'The fog came sixteen years ago, in a single night. Nobody knows why it stayed.'),
  },
};
// Wilma nur auf freien, begehbaren Feldern (Weg bevorzugt) nahe dem Szenen-Ort – nie in Gebäuden oder auf Dächern
function freiNahe(x, y, r) { if (!window.SIM || x == null) return [x, y]; const X0 = Math.floor(x / 16), Y0 = Math.floor(y / 16); let best = null, bd = 1e9; r = r || 5;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = X0 + dx, Y = Y0 + dy; let weg = false, frei = false; try { weg = !!(SIM.isRoad && SIM.isRoad(X, Y)) && !G.S.b.some(b => { const d = G.BDEF[b.t] || { w: 1, h: 1 }; return X >= b.x && X < b.x + (d.w || 1) && Y >= b.y && Y < b.y + (d.h || 1); }); frei = weg || !!(SIM.canPlace && SIM.canPlace('lamp', X, Y)); } catch (e) { /* egal */ } if (!frei) continue; const d = Math.abs(dx) + Math.abs(dy) + (weg ? 0 : 0.6); if (d < bd) { bd = d; best = [X * 16 + 8, Y * 16 + 10]; } }
  return best || [x, y]; }
const lampSpot = () => { const bs = G.S.b.find(b => b.t === 'bushalt'); if (!bs) return null; const l = G.S.b.filter(b => b.t === 'lamp' && Math.abs(b.x - bs.x) + Math.abs(b.y - bs.y) <= 4).sort((a, b) => b.id - a.id)[0]; return l ? [l.x * 16 + 8, l.y * 16 + 14] : null; };
const mtN = () => { const F = G.S.flags; return !!(F.mtNacht && !F.kapEnd); };   // K1 NEU: Marktnacht läuft
const night = () => { const h = G.S.time * 24; return mtN() ? (h >= 21.67 || h < 4.5) : (h >= 22 || h < 3); };   // Marktnacht: 21:40 bis 04:30
let wmBusy = 0;
function wmReward() { const F = G.S.flags; if (F.wm === 4) return; const fin = mtN(); F.wm = 4; G.debug.fame(15, 'wilma'); G.addHerz(5); G.debug.stat('wilmaLight'); ui.toast && ui.toast(tx(WM.done)); window.SND && SND.play('aufgabe'); if (!albumHas('k1_5')) { const sp = lampSpot(); albumFoto('k1_5', sp ? sp[0] : null, sp ? sp[1] - 6 : null, tx(K1.album.s5), 'laterne'); }
  dialog(R, fin ? K1.finale.rosieSchluss : WM.rosieEnd, { mood: 'idee', szene: 1, sofort: 1, tbk: 'K1.WM.rosieEnd', after: fin ? () => setTimeout(chapterEnd, 400) : undefined }); wmBusy = 0; }   // K1 NEU: in der Marktnacht folgt die Kapitel-Karte
function wmFinale(direct) {
  const F = G.S.flags, sp = lampSpot(); if (F.wm !== 3 || !sp || wmBusy) return; const fw = freiNahe(sp[0], sp[1]), w = G.wilmaAt(fw[0], fw[1] - 4, 60);
  if (!direct && window.REGIE && REGIE.enabled) {
    wmBusy = 1; const W = () => G.wilma || { x: sp[0], y: sp[1] }, z = Math.min(6, Math.max(G.cine.get().z + 1.5, 4));
    const ok = REGIE.request('wilma2', () => [['music', 'musik_spuk'], ['camTo', sp[0], sp[1] - 6, z, 2.4], ['sfx', 'geist'], ['call', () => { if (!albumHas('k1_5')) albumFoto('k1_5', sp[0], sp[1] - 6, tx(K1.album.s5), 'laterne', true); }], ['text', WM.thanks[0], 4.2], ['follow', W, 2.5], ['text', WM.thanks[1], 3.6], ['wait', 0.6], ['back', 2]], { valid: () => G.S.flags.wm === 3 && night(), done: wmReward });
    if (!ok) wmBusy = 0; setTimeout(() => { if (G.S.flags.wm === 3 && !REGIE.busy && !REGIE.pending) wmBusy = 0; }, 65000); return;
  }
  dialog('wilma', WM.thanks, { mood: 'angst', tbk: 'K1.WM.thanks' }); wmReward();
}
function wmSlow() {
  const F = G.S.flags, S0 = G.S; if (tutorial() || F.wm === 4) return;
  if (!F.wm && (F.wilma === true || F.regie_wilma) && (F.kapEnd || F.mtNacht) && !(window.REGIE && REGIE.busy)) { F.wm = 1; dialog(R, WM.start, { mood: 'idee', szene: 1, tbk: 'K1.WM.start' }); return; }   // K1 NEU: startet erst mit dem Finale (alte Stände mit wm ≥ 1 laufen weiter)
  if (F.wm === 1 && night() && !G.wilma && S0.wilmaDay !== S0.day && S0.time * 24 >= 22.5) G.debug.spawnWilma(mtN() ? freiNahe(busMitte()[0], busMitte()[1]) : null, mtN() ? 38 : undefined);          // sie kommt jetzt jede Nacht (Marktnacht: bleibt bis etwa 04:30)
  if (F.wm === 2 && lampSpot() && F.wmLamp) { F.wm = 3; dialog(R, mtN() ? K1.finale.laterneSofort : WM.lit, { mood: 'lachen', szene: 1, tbk: 'K1.WM.lit' }); return; }
  if (F.wm === 3 && night()) { const sp = lampSpot(); if (!sp) { F.wm = 2; F.wmLamp = 0; return; } if (!G.wilma) { const fw = freiNahe(sp[0], sp[1]); G.wilmaAt(fw[0], fw[1] - 4, 60); } const c = G.cine.get(); if (Math.abs(c.x - sp[0]) + Math.abs(c.y - sp[1]) < 170) wmFinale(false); }
}
G.on('event', e => { if (e.type === 'built' && e.b && e.b.t === 'lamp' && G.S.flags.wm === 2) { const bs = G.S.b.find(b => b.t === 'bushalt'); if (bs && Math.abs(e.b.x - bs.x) + Math.abs(e.b.y - bs.y) <= 4) G.S.flags.wmLamp = 1; else ui.toast && ui.toast(tx(L('Schön – aber Wilma braucht das Licht direkt an der Bushaltestelle.', 'Nice – but Wilma needs the light right at the bus stop.'))); } });
function slow() { // kleine Auslöser, 1× pro Sekunde über update() hinaus
  const F = G.S.flags, S0 = G.S;
  { const q = cur(), bk = S0.b.find(b => b.t === 'baeckerei');   // K1 SCHRITTE: Bäckerei hängt nie – fehlt Betreiber oder Arbeitskraft und wartet niemand, kommt gleich jemand mit dem Bus (auch nachts, danach stündlich)
    if (q && q.id === 'baeckerei' && bk && !bk.closed && !(bk.betrieb !== 'leer' && bk.staff > 0)) { try { G.debug.hire(); } catch (e) { /* egal */ }
      const jetzt = S0.day + (S0.time < 0.25 ? S0.time + 1 : S0.time); if (G.bedsFree() > 0 && !S0.queue.some(x => !x.ok) && !(jetzt - (F.bkHilfe || -9) < 0.04)) { F.bkHilfe = jetzt; try { G.debug.newApplicant(bk.betrieb === 'leer' ? 'laden' : undefined); } catch (e) { /* egal */ } } } }
  if (F.reno_baeckerei && !F.baker) { F.baker = 1; G.debug.leaseDay(true); if (S0.b.some(b => b.t === 'baeckerei' && b.betrieb === 'leer')) G.debug.newApplicant('laden'); }
  flickSlow();
  { const q = cur(); if (q && q.id === 'ankunft') { showNewcomer(); camToNewcomer(); } }
  if (F.migSatz === 1 && ruhig()) { F.migSatz = 2; dialog(R, K1.migration.rosie, { mood: 'nett' }); }   // K1 NEU: alter Spielstand – Rosie hat die Liste neu geschrieben (einmal)
  if (F.kapNach && !F.kapEnd && ruhig()) { F.kapNach = 0; chapterEnd(); }   // alter Stand: Kapitel fertig, Karte fehlte noch
  if (!F.legende) { if (F.herz0 == null) F.herz0 = S0.herz; else if (S0.herz >= F.herz0 + 1.5 && !showing && !F.arrival) { F.legende = 1; dialog(R, LEGENDE, { mood: 'idee' }); window.LERN && LERN.see('herz'); } else if (S0.herz < F.herz0) F.herz0 = S0.herz; }
  if (F.foerderKiste == null && !showing && !F.arrival && !(window.REGIE && REGIE.busy) && !(window.ui && ui.open)) {   // alter Spielstand (vor 10.000-G-Start): einmal Nachzahlung
    F.foerderKiste = 2; S0.gold += 7800; { const Ld = S0.ledger; Ld.today.s_l_foerder = (Ld.today.s_l_foerder || 0) + 7800; Ld.month.s_l_foerder = (Ld.month.s_l_foerder || 0) + 7800; } window.SND && SND.play && SND.play('geld');   // Geld sofort gutschreiben – auch wenn der Dialog weggetippt wird
    dialog(R, [L('Stell dir vor, {name}: Das Land hat uns nachträglich Fördergeld geschickt! 7.800 G liegen jetzt in der Stadtkasse.', 'Imagine, {name}: the county has sent us extra grant money after all! 7,800 G is now in the town coffers.')], { mood: 'lachen', choices: [{ id: 'kiste', label: tx(L('Danke, Rosie!', 'Thanks, Rosie!')), run() { } }] }); }
  if (tutorial()) return;
  wmSlow(); anlassSlow(); finaleSlow(); albumSlow(); try { VM.tick(); } catch (e) { /* egal */ }
  { const h = S0.time * 24; if (!F.free && !F.kapEnd && S0.stage === 0 && h >= 13 && h < 15 && F.k1Mittag !== S0.day) { F.k1Mittag = S0.day; if (S0.queue.filter(q => !q.ok).length < 4 && G.bedsFree() >= 2) G.debug.newApplicant(); } }   // K1 NEU (T4): im Dorf kommt mittags ein Bus mehr – Kapitel 1 wächst ohne Leerlauf
  { const h = S0.time * 24; if (!F.wilma && !F.regie_wilma && !F.wSicher && !F.wm && S0.day >= 3 && h >= 22.5 && h < 23.5 && !G.wilma && S0.wilmaDay !== S0.day) { F.wSicher = 1; G.debug.spawnWilma(); } }   // K1 NEU (B4): spätestens in Nacht 3 kommt Wilma sicher
  if (!F.steuerBrief && !S0.stat.taxSet && !(F.k1alt && F.k1alt.steuern) && !F.free) { if (S0.day >= 2 && S0.gold < 1500) { F.steuerBrief = 1; letter('steuerKnapp'); } else if (S0.gold > 14000) { F.steuerBrief = 1; letter('steuerVoll'); } }   // K1 NEU: Steuern als Brief, nicht als Aufgabe
  if (!F.rat && S0.day >= 1 && S0.time > 0.27 && S0.time < 0.45) { F.rat = 1; S0.gold += 600; const Ld = S0.ledger; Ld.today.s_l_foerder = (Ld.today.s_l_foerder || 0) + 600; Ld.month.s_l_foerder = (Ld.month.s_l_foerder || 0) + 600; letter('rat'); }
  if (!F.licht && ((F.flick && S0.day > (F.flickDay == null ? -1 : F.flickDay)) || S0.day >= 3) && S0.time > 0.27 && S0.time < 0.5) { F.licht = 1; letter('licht'); }   // K1 NEU (B2): Almas Brief am Morgen nach dem ersten Flackern
  if (F.wilma && F.wilma !== true && S0.day >= F.wilma && S0.time > 0.3 && S0.time < 0.6) { const p = SIM.personById(F.wilmaWho); F.wilma = true; letter('wilma', { n: p ? p.first : t('s_jemand') }); }
}
// ---------- Ankunft im Spiel (Abschnitt 17): Bus fährt vor, Rosie wartet an der Haltestelle – keine zweite Begrüßung ----------
function arrivalScript() { const bs = G.S.b.find(b => b.t === 'bushalt'), rh = G.S.b.find(b => b.t === 'rathaus'); if (!bs) return [['wait', 0.1]]; const z = Math.min(5, Math.max(G.cine.get().z + 1, 3.5));
  return [['camTo', bs.x * 16 + 8, bs.y * 16 + 4, z, 0.2], ['sfx', 'bus_regie'], ['text', L('Fogwick, Endstation. Rosie wartet schon – mit Kuchen.', 'Fogwick, last stop. Rosie is already waiting – with cake.'), 3.4], ['camTo', (rh.x + 1.5) * 16, (rh.y + 1.5) * 16, z, 2.2], ['text', L('Das alte Rathaus. Hier fängt alles an.', 'The old town hall. This is where it all begins.'), 2.6], ['back', 1.4]]; }
// Rathaus herrichten: sichtbare Verwandlung – Kamera hin, Funken und Staub, Musik-Schwung
function renoShow(b) { if (!window.REGIE || !REGIE.enabled) return false; const x = (b.x + 1.5) * 16, y = (b.y + 1.5) * 16, z = Math.min(6, Math.max(G.cine.get().z + 1.5, 4)), burst = n => { for (let i = 0; i < n; i++) SIM.addP('spark', x + (Math.random() - 0.5) * 50, y + (Math.random() - 0.5) * 40, { z: 6 + Math.random() * 40, vx: (Math.random() - 0.5) * 70, vy: (Math.random() - 0.5) * 30, vz: 20 + Math.random() * 60, life: 1.1, col: ['#ffd27a', '#ffefc2', '#ffffff', '#a6f0a0'][i % 4] }); };
  return REGIE.play([['camTo', x, y, z, 1.4], ['sfx', 'bauen'], ['call', () => burst(24)], ['wait', 0.5], ['sfx', 'aufwerten'], ['call', () => { burst(40); window.SND && SND.jingle && SND.jingle('aufgabe', 'aufgabe'); }], ['text', L('Hämmern, Pinseln, frische Farbe – das Rathaus erwacht!', 'Hammering, brushing, fresh paint – the town hall wakes up!'), 2.8], ['call', () => burst(30)], ['back', 1.6]], { done: () => { G.S.flags.arrival = 0; } }); }
G.on('event', e => { const h = G.S.time * 24; if (e.type === 'busIn' && e.cam && h >= 6.5 && h < 20.5 && window.REGIE && REGIE.enabled && !REGIE.busy) { busWarten(); } });
// 47: Die Kamera fährt erst hin, wenn der Bus gleich an der Haltestelle ist (früher stand sie dort mehrere Sekunden allein). Baut man gerade, bleibt sie, wo sie ist.
let busTimer = 0;
function busWarten() { clearInterval(busTimer); const t0 = performance.now(), S0 = G.S; busTimer = setInterval(() => {
  const b = window.SIM && SIM.bus, hs = G.S && G.S.b.find(q => q.t === 'bushalt'), aus = () => { clearInterval(busTimer); busTimer = 0; };
  if (G.S !== S0 || !b || !hs || b.ph === 'out' || performance.now() - t0 > 60000) return aus();
  if (b.ph !== 'halt' && Math.hypot(b.x - hs.x * 16 - 8, b.y - hs.y * 16 - 8) > 100) return;
  aus(); if (REGIE.busy || G.tool || G.ghost || document.body.classList.contains('dlg-open')) return;
  const sc = REGIE.MOMENTS.bus(); if (sc && REGIE.play(sc, { live: 1 })) G.S.flags.busCam = (G.S.flags.busCam || 0) + 1; }, 80); }   // Bus-Szene nur tagsüber (Tempo 1× setzt regie.js für jede Szene)
G.on('event', e => { if (e.type === 'renovated' && e.b && e.b.t === 'rathaus' && window.REGIE && REGIE.enabled) { G.S.flags.arrival = 1; setTimeout(() => { if (!renoShow(e.b)) G.S.flags.arrival = 0; }, 450); setTimeout(() => { G.S.flags.arrival = 0; }, 12000); } });
// Legende „Herz des Tals“: erst, wenn die Herz-Anzeige zum ersten Mal spürbar steigt
const LEGENDE = [L('Spürst du das, {name}? Das Herz oben ist gerade gestiegen.', 'Can you feel it, {name}? The heart up there just rose.'), L('Im Tal sagt man: „Der Nebel hebt sich, wenn das Herz des Tals wieder schlägt.“ Ich glaube fest daran.', 'Folks in the valley say: “The fog will lift when the heart of the valley beats again.” I truly believe it.')];
// Erste Nacht: Wilmas Laterne flackert kurz an der Haltestelle (kleines Rätsel, kein Dialog)
function flickSlow() { const F = G.S.flags, S0 = G.S, h = S0.time * 24, bs = S0.b.find(b => b.t === 'bushalt'); if (!bs) return;
  const nk = h < 12 ? S0.day - 1 : S0.day, alt = F.flick && F.flickN == null;   // K1 NEU (B1): Nacht-Schlüssel; alter Stand mit Flackern = schon gesehen
  if (!alt && !F.flickSeen && (F.flickN || 0) < 3 && st().done.zuzug && F.flickLast !== nk && (h >= 21.33 || h < 1) && !(window.REGIE && REGIE.busy) && !G.ghost && !G.tool && !window.FLICK) { F.flick = 1; F.flickN = (F.flickN || 0) + 1; F.flickLast = nk; if (F.flickDay == null) F.flickDay = nk; window.FLICK = { x: bs.x * 16 + 8, y: bs.y * 16 + 6, t0: performance.now(), until: performance.now() + 40000 }; window.ui && ui.toast && ui.toast(t('s_lamp_flick')); window.SND && SND.play('geist'); window.LERN && LERN.see('nacht'); }
  if (window.FLICK && performance.now() > FLICK.until) window.FLICK = null; }
// Zuzügler für „Wer ist da eingezogen?“: bleibt draußen vor seinem Haus stehen, bis man ihn antippt (gelber Pfeil im Bild)
function showNewcomer() { const F = G.S.flags, q = cur(); if (!q || q.id !== 'ankunft') return; let p = F.showP && SIM.personById(F.showP);
  if (!p) { p = G.S.people.filter(x => x.key !== 'rosi' && x.key !== 'ida' && x.home && x.age >= 6).sort((a, b) => b.id - a.id)[0]; if (!p) return; F.showP = p.id; }
  if (!F.showCam) F.showCam = 1;
  if (p.st === 'walk' || (p.st === 'out' && p.act && p.act.type === 'warten')) return; const h = SIM.bOf(p.home); if (!h) return;
  if (p.loc) { const lb = SIM.bOf(p.loc); if (lb) lb.inside = lb.inside.filter(i => i !== p.id); } const sp = SIM.standSpot(h, 1); p.st = 'out'; p.loc = 0; p.x = sp[0]; p.y = sp[1]; p.path = []; p.act = { type: 'warten', until: 1e9 }; }
// Kamera fährt sanft zum Zuzügler – nur wenn der Spieler gerade nichts macht (kein Bau-Schatten, kein Fenster, kein Dialog)
function camToNewcomer() { const F = G.S.flags, p = F.showCam === 1 && SIM.personById(F.showP); if (!p || showing || queue.length || G.ghost || G.tool || (window.ui && ui.open) || (window.REGIE && REGIE.busy) || document.getElementById('sfb-panel')) return; F.showCam = 2;
  const a = G.cine.get(), x0 = a.x, y0 = a.y, t0 = performance.now(), D = 1100; const st2 = () => { const k = Math.min(1, (performance.now() - t0) / D), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; if (G.ghost || G.tool) return; G.focus(x0 + (p.x - x0) * e, y0 + (p.y - 10 - y0) * e); if (k < 1) requestAnimationFrame(st2); }; requestAnimationFrame(st2); }
// Kapitel-Ende: Abschluss-Karte, danach startet die Wilma-Mission (Wilma kommt in der nächsten Nacht)
function chapterEnd() { const S0 = G.S, F = S0.flags; if (F.kapEnd) return; if (showing || queue.length || (window.REGIE && REGIE.busy)) return void setTimeout(chapterEnd, 600); F.kapEnd = 1; F.kapEndDay = S0.day;
  if (st().done.markt || st().i >= quests.length) { F.mtDone = 1; st().v = 2; if (!st().done.platz) { st().done.platz = 1; S0.goals.platz = 1; } }   // DEV.skipCh1 und alte Stände: neue Felder mit setzen (A17)
  const FI = K1.finale, row = (k, v) => '<div><span>' + k + '</span><b>' + v + '</b></div>', esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fragen = (FI.karteFragen || []).map(f => '<li>' + esc(tx(f)) + '</li>').join('');
  ui._sheet('kend', '<div class="body kend"><h2>' + esc(tx(FI.karteH)) + '<small style="display:block;font-size:calc(17px * var(--fzg, 1))">' + esc(tx(FI.karteSub)) + '</small>' + '</h2><p class="mut">' + esc(tx(FI.karteP)) + '</p>' + (fragen ? '<ul class="k1fragen">' + fragen + '</ul>' : '') + '<div class="kstats">' + row(tx(L('Einwohner', 'Residents')), S0.people.length) + row(tx(L('Ansehen', 'Renown')), Math.round(S0.ansehen)) + row(tx(L('Herz des Tals', 'Heart of the Valley')), Math.round(S0.herz) + ' %') + row(tx(L('Spieltage', 'Days played')), S0.day + 1) + '</div><div class="row">' + (window.ALBUM && ALBUM.count() ? '<button id="kendalb" class="ghost">' + esc(tx(FI.karteAlbum)) + '</button>' : '') + '<button id="kendok" class="pri">' + esc(tx(L('Weiter', 'Continue'))) + '</button></div></div>', null, 'kfit kendc');   /* 32-SCHRIFT2 */
  window.SND && SND.jingle && SND.jingle('kapitel', 'aufgabe');
  document.getElementById('kendok').onclick = () => ui.close();
  { const ab = document.getElementById('kendalb'); if (ab) ab.onclick = () => { ui.close(); setTimeout(() => window.ALBUM && ALBUM.open(), 80); }; }
  if (!F.wm) { F.wm = 1; dialog(R, WM.start, { mood: 'idee', szene: 1, tbk: 'K1.WM.start' }); }   // nur Sicherheitsnetz, DEV und alte Stände: Wilma-Mission läuft danach weiter
  // Brücke zu Kapitel 2: Rosie stellt das Aufgabenbrett vor, 3 erste Aufträge (Gebiet erweitern nur, wenn es die Funktion gibt)
  if (window.BRETT) { BRETT.start(['gebiet', 'pop', 'laeden', 'baeume']); dialog(R, [L('Und noch etwas, {name}: Ab jetzt hängen im Rathaus Aufträge an meinem Brett – immer drei. Ist einer erledigt, hänge ich einen neuen auf.', 'One more thing, {name}: from now on there are tasks on my board at the town hall – always three. When one is done, I pin up a new one.'), L('Und schau gleich ins Postfach – ich habe dir etwas geschrieben.', 'And check the mailbox soon – I\u2019ve written you something.')], { mood: 'lachen', szene: 1 }); } }
// ---------- Kapitel 2 steht in js/story-k2.js (fehlt in der Demo-Ausgabe) ---------- // DEMO
const K2H = () => (!window.FOGWICK_DEMO && window.STORY_K2) || null;   // DEMO: null = kein Kapitel 2
const K3H = () => (!window.FOGWICK_DEMO && window.STORY_K3) || null;   // K3-P1: Kapitel 3 steht in js/story-k3.js (fehlt in der Demo)
const KH = () => { const k = K3H(); return k && k.on() ? k : K2H(); };   // K3-P1: Haken des laufenden Kapitels
const k2on = () => { const k = KH(); return !!(k && k.on()); };
window.STORY_IN = { freiNahe, L, tx, mains, R, st, main, whoOf, fill, NEED, say, dialog, progress, zahlen /* 35-KAP */, uiBusy, quests, queue, get showing() { return showing; }, newSeq: () => 'k' + (++seqN), imTap, kurzK: k => { const r = tbRes(k); return r ? r.kurzX : undefined; } };   // 31-KARTE: newSeq/imTap
// ---------- Anträge im Postfach („Ich mache mir Sorgen um …“): immer lösbar, Weggezogene grau, Erledigte mit Haken ----------
const pnameOf = it => it.pname || ((it.lines && it.lines[0] || '').match(/um (.+?)\./) || (it.lines && it.lines[0] || '').match(/about (.+?)\./) || [])[1] || t('s_jemand');
const ANT = { gone: L('erledigt – {n} ist nicht mehr in Fogwick', 'done – {n} no longer lives in Fogwick'), done: L('erledigt – geholfen', 'done – helped') };
{ const st2 = document.createElement('style'); st2.textContent = '.kp-it.k2-erl{opacity:.62;filter:grayscale(.6)}.kp-it .k2-hk{display:inline-block;width:10px;height:5px;border-left:3px solid #2c6a1c;border-bottom:3px solid #2c6a1c;transform:rotate(-45deg);margin:0 6px 3px 2px}'; document.head.appendChild(st2); }
function antragState(it) { if (!it || !it.help || !it.pid) return null; if (it.helped) return 'done'; const p = SIM.personById(it.pid); if (!p) { it.gone = 1; return 'gone'; } return 'open'; }
function k2antrag() { for (const it of G.S.post || []) if (it.help && it.pid && !it.helped && !SIM.personById(it.pid) && !it.gone) { it.gone = 1; it.read = 1; } }
// PORTRAET: Post ohne Absender-Figur (key) zeigt nie Rosies Bild unter fremdem Namen – das Fenster sucht die Person (pid/Name), sonst ein eigenes Fremden-Gesicht
function portFix(it, d) { if (!it || it.key) return; const rw = whoOf(R); if (!it.who || it.who === rw.who) return; d.portraitLook = null; d.pid = it.pid || 0; d.stranger = 1; }
function antragRead(it) {
  const s = antragState(it); if (!s) return false; const w = whoOf(it.key || R), d = { who: it.who || w.who, portraitLook: w.portraitLook, lines: it.lines.slice(), mood: it.mood || 'wolke' }; portFix(it, d);   // PORTRAET
  if (s === 'gone') { const nmP = pnameOf(it); d.lines.push(tx(ANT.gone).replace('{n}', nmP)); d.choices = [{ id: 'ok', label: 'OK', run() { } }]; say(d); return true; }
  if (s === 'done') { d.lines.push(tx(ANT.done)); d.choices = [{ id: 'file', label: t('s_ui_file'), run: () => ui.file({ id: it.pid }) }, { id: 'ok', label: 'OK', run() { } }]; say(d); return true; }
  const p = SIM.personById(it.pid); it.pname = it.pname || PEOPLE.name(p);
  d.choices = [{ id: 'help', label: t('s_helpBtn'), run: () => { if (G.helpPerson(it.pid)) { it.helped = 1; it.read = 1; } } }, { id: 'file', label: t('s_ui_file'), run: () => ui.file({ id: it.pid }) }, { id: 'later', label: t('s_ui_later'), run: () => { } }]; say(d); return true;
}
// Postfach-Liste schmücken (Fenster gehört ui.js): erledigt = Haken, weggezogen = grau mit Hinweis
new MutationObserver(() => { const sh = document.getElementById('sheet'); if (!sh || sh.hidden || !G.S) return; const items = sh.querySelectorAll('.kp-it[data-po]:not([data-k2])'); if (!items.length) return;
  items.forEach(el => { el.dataset.k2 = 1; const it = (G.S.post || []).find(x => x.id === +el.dataset.po); const s = antragState(it); if (!s || s === 'open') return; el.classList.add('k2-erl');
    const b = el.querySelector('span b'); if (b) { const hk = document.createElement('i'); hk.className = 'k2-hk'; b.prepend(hk); } const sm = el.querySelector('small'); if (sm) sm.textContent = tx(s === 'gone' ? ANT.gone : ANT.done).replace('{n}', pnameOf(it)); }); }).observe(document.body, { childList: true, subtree: true });

// ======================================================================================================
// K1 NEU (22.12.2026): Kapitel 1 „Neuer Anfang“ – Anlässe, Finale (Markttag → Stadtstufe → Marktnacht → Karte), Album, „Zum Abend“,
// Ortsschild-Daten, Migration alter Stände. Haken in fremde Dateien (sim.js, render.js) liegen als Patch bei; ohne Patch läuft alles mit Ersatzwegen.
// ======================================================================================================
const ruhig = () => !showing && !queue.length && !uiBusy() && !(window.ui && ui.open) && !G.S.flags.arrival && !(window.REGIE && (REGIE.busy || REGIE.pending));
const hasB = tp => G.S.b.some(b => b.t === tp);
const ledger = (g, k) => { const Ld = G.S.ledger; Ld.today[k] = (Ld.today[k] || 0) + g; Ld.month[k] = (Ld.month[k] || 0) + g; };
// ---------- Album-Helfer (js/album.js) ----------
const albumHas = id => { try { return !!(window.ALBUM && ALBUM.has(id)); } catch (e) { return true; } };
function albumFoto(id, x, y, text, bild, still) {   // Foto nur, wenn der Ort im Bild ist – sonst ehrliche Text-Seite mit gezeichnetem Bild
  if (!window.ALBUM) return; try {
    if (ALBUM.wunsch) ALBUM.wunsch(id, x, y, text, bild ? { bild } : undefined);   // echtes Foto, sobald der Ort gut im Bild ist (sofort, wenn schon da)
    else ALBUM.text(id, text, bild ? { bild } : undefined);
    if (!still) { ALBUM.klick(); window.ui && ui.toast && ui.toast(tx(K1.album.klick)); }
  } catch (e) { console.warn('album', e); } }
function albumQuest(id) {
  const F = G.S.flags;
  if (id === 'zuzug' && !albumHas('k1_2')) { const p = G.S.people.filter(x => !x.main && x.key !== 'rosi' && x.key !== 'ida' && x.home).sort((a, b) => b.id - a.id)[0], h = p && SIM.bOf(p.home), d = h && G.BDEF[h.t];
    albumFoto('k1_2', h ? (h.x + d.w / 2) * 16 : null, h ? (h.y + d.h / 2) * 16 : null, tx(K1.album.s2).replace('{n}', p ? p.first : t('s_jemand')), 'blume'); }
  if (id === 'baeckerei' && F.bkDay == null) F.bkDay = G.S.day;
}
function albumSlow() {   // Seite 3: der erste Morgen mit offener Bäckerei
  const S0 = G.S, F = S0.flags, h = S0.time * 24;
  if (st().done.baeckerei && !albumHas('k1_3') && F.bkDay != null && S0.day > F.bkDay && h >= 6.5 && h < 10 && !(window.REGIE && REGIE.busy) && !G.ghost && !G.tool) { const b = S0.b.find(x => x.t === 'baeckerei'), d = b && G.BDEF[b.t]; albumFoto('k1_3', b ? (b.x + d.w / 2) * 16 : null, b ? (b.y + d.h / 2) * 16 : null, tx(K1.album.s3), 'blume'); }
}
G.on('event', e => { if (e.type !== 'renovated' || !e.b) return; const b = e.b, d = G.BDEF[b.t] || {};
  if (b.t === 'rathaus' && !albumHas('k1_1')) setTimeout(() => { if (!albumHas('k1_1')) albumFoto('k1_1', (b.x + 1.5) * 16, (b.y + 1.5) * 16, tx(K1.album.s1), 'blume'); }, 3200);   // mitten im Herricht-Moment (Kamera steht am Rathaus)
  else if (b.t !== 'rathaus' && window.BAUMOMENT) try { BAUMOMENT.start({ art: 'farbe', id: b.id, tx: b.x, ty: b.y, w: d.w || 2, h: d.h || 2, gebacken: true, hoehe: 24 }); } catch (x) { /* egal */ } });   // Herricht-Moment mit Farb-Funken
// ---------- Anlässe: Arzt und Wache kommen, wenn sie gebraucht werden (Neben-Kärtchen, blockieren nie) ----------
const anl = () => st().anl || (st().anl = { praxis: 0, wache: 0 });
function anlassLohn(A) { const F = G.S.flags; if (F.k1alt && F.k1alt.sicherheit) return; if (A.gold) { G.S.gold += A.gold; ledger(A.gold, 's_l_foerder'); } if (A.ansehen) G.debug.fame(A.ansehen, 'quest'); window.ui && ui.toast && ui.toast(t('s_q_done', { q: tx(A.title) }) + (A.gold ? ' · ' + t('s_q_reward', { g: A.gold }) : '')); SIM.sfx('star'); }
function anlassSlow() {
  const S0 = G.S, F = S0.flags, A = anl(), N = K1.anlass, h = S0.time * 24; if (F.free || F.kapEnd || !N.praxis) return;
  if (!A.praxis) {
    if (hasB('arzt')) A.praxis = 3;   // schon da: Anlass nie zeigen
    else if (st().done.baeckerei && S0.people.length >= 6 && h >= 9 && h < 17 && A.day !== S0.day && ruhig()) {
      const p = S0.people.filter(x => !x.main && !x.verletzt && (x.st === 'walk' || x.st === 'out') && x.age >= 16).sort((a, b) => b.id - a.id)[0];
      if (p) { A.praxis = 1; A.pid = p.id; A.day = S0.day; A.pday = S0.day; try { G.debug.accident(p); } catch (e) { /* egal */ } dialog(R, N.praxis.start, { mood: 'naja', p: { n: p.first } }); }
    }
  } else if (A.praxis === 1 && hasB('arzt')) { A.praxis = 2; anlassLohn(N.praxis); const p = SIM.personById(A.pid); dialog(R, p && p.verletzt ? N.praxis.done : N.praxis.doneOhne, { mood: 'lachen', p: { n: p ? p.first : '' } }); }
  if (!A.wache) {
    if (hasB('polizei')) A.wache = 3;
    else if (A.day !== S0.day && h >= 7 && h < 9 && (A.pday == null || S0.day > A.pday) && (F.wilma || (S0.people.length >= 16 && S0.day >= 4)) && ruhig()) { A.wache = 1; A.day = S0.day; dialog(R, N.wache.start, { mood: 'idee' }); }
  } else if (A.wache === 1 && hasB('polizei')) { A.wache = 2; anlassLohn(N.wache); dialog(R, N.wache.done, { mood: 'lachen' }); }
}
// ---------- Neben-Kärtchen: Marktnacht → Wilma-Mission → offener Anlass (immer nur eines) ----------
function side() {
  const F = G.S.flags, FI = K1.finale;
  if (F.wm >= 1 && F.wm <= 3) {
    const nt = night();
    if (mtN()) { const s = F.wm === 1 ? (G.wilma && nt ? 2 : 1) : F.wm + 1; return { id: 'marktnacht', title: tx(FI.nachtTitel), goal: tx(FI.nachtZiel[s - 1]), step: s, max: 4, short: tx(FI.nachtKurz[s - 1]), abend: s === 1 || s === 4 || (s === 3 && !nt) }; }
    return { id: 'wilma', title: tx(WM.title), goal: tx(WM.goals[F.wm - 1]), step: F.wm, max: 3, short: tx(F.wm === 1 ? (nt ? L('tippe Wilma an', 'tap Wilma') : L('warte auf die Nacht', 'wait for the night')) : F.wm === 2 ? L('Laterne an die Haltestelle', 'lamp at the bus stop') : L('nachts zur Haltestelle', 'bus stop at night')), abend: F.wm !== 2 };
  }
  if (!F.kapEnd && !F.free && K1.anlass.praxis) { const A = st().anl || {}; for (const id of ['praxis', 'wache']) if (A[id] === 1) { const N = K1.anlass[id]; return { id, anlass: 1, title: tx(N.title), goal: tx(N.goal), step: 1, max: 1, short: tx(N.short) }; } }
  return null;
}
// ---------- „Zum Abend“: Zeitraffer bis 21:30 (bzw. „Zur Nacht“ bis 22:35), Bild läuft weiter, ein Tipp hält an ----------
let ZA = null;
const abendZiel = () => { const h = G.S.time * 24, F = G.S.flags; if (h >= 5 && h < 21) return 21.5; if (h >= 21 && h < 22.5 && F.wm === 1 && !G.wilma) return 22.55; return 0; };
function zumAbend(ziel) {
  if (ZA || !G.S) return false; const h0 = G.S.time * 24; ziel = ziel || abendZiel();
  if (!ziel || h0 >= ziel || h0 < 5) { window.ui && ui.toast && ui.toast(t('s_abend_spaet')); return false; }
  const sp0 = G.paused ? 0 : (G.S.speed || 1), t0 = performance.now(), SEK = ((window.SIM && SIM.DAY_SEC) || 300) / 24; let kmax = 48, last = t0, slow = 0, fast = 0, n = 0, base = 0;
  const hn = document.createElement('div'); hn.id = 'k1abend'; hn.textContent = t('s_abend_stop'); document.body.appendChild(hn);
  const stop = () => { if (ZA) ZA.stop = true; };
  const end = () => { if (!ZA) return; ZA = null; if (zumAbend.mess) { zumAbend.mess.dauer = Math.round(performance.now() - t0); zumAbend.mess.h1 = Math.round(G.S.time * 2400) / 100; } try { G.setSpeed(window.REGIE && REGIE.busy ? 1 : sp0); } catch (e) { /* egal */ } hn.remove();   /* Szene unterbricht den Zeitraffer → 1× bleibt */ removeEventListener('pointerdown', stop, true); window.ui && ui.update && ui.update(); G.emit('event', { type: 'abend', on: false }); };
  const DAUER = Math.max(2, Math.min(5.5, 1.5 + 0.27 * (ziel - h0)));   // Zieldauer: 15 Spielstunden ≈ 6 s, kurze Strecken schneller (höchstens 8 s)
  zumAbend.mess = { h0 }; ZA = { stop: false, t0 }; addEventListener('pointerdown', stop, true); G.emit('event', { type: 'abend', on: true });
  const tick = now => { if (!ZA) return; const dt = now - last; last = now; const h = G.S.time * 24;
    if (G.held || (window.ui && ui.open)) ZA.held = (ZA.held || 0) + dt; else ZA.held = 0;   // Fenster/Tafel hält die Zeit an → Zeitraffer beenden statt still zu warten
    if (ZA.stop || h >= ziel || h < 5 || now - t0 > 9000 || G.dialogOpen || (window.REGIE && REGIE.busy) || ZA.held > 400) return end();
    n++; if (n >= 2 && n <= 5) base = n === 2 ? dt : Math.min(base, dt);   // Grundtempo des Geräts aus den ersten Bildern
    const lim = Math.max(40, base * 1.8); if (n > 4 && dt > lim && ++slow >= 2) { kmax = Math.max(3, kmax / 2); slow = 0; fast = 0; } else if (dt <= lim) { slow = 0; if (++fast > 12 && kmax < 48) { kmax = Math.min(48, kmax * 1.4); fast = 0; } }   // Bild über 40 ms (bzw. deutlich langsamer als vorher) → Faktor halbieren, sonst langsam wieder hoch
    const rest = (ziel - h) * SEK, zeit = Math.max(0.35, DAUER - (now - t0) / 1000); G.setSpeed(Math.max(1, Math.min(kmax, rest / zeit))); ZA.k = Math.min(kmax, rest / zeit);
    const M = zumAbend.mess = zumAbend.mess || {}; M.n = n; M.base = Math.round(base); M.kmax = Math.round(kmax); M.dtMax = Math.max(M.dtMax || 0, Math.round(dt)); M.dtSum = (M.dtSum || 0) + dt; M.k = Math.round(ZA.k);   // Messwerte für Prüfskripte (STORY.zaMess)
    requestAnimationFrame(tick); };
  requestAnimationFrame(tick); return true;
}
if (!G.zumAbend) G.zumAbend = zumAbend;
{ const st3 = document.createElement('style'); st3.textContent = '/* 32-SCHRIFT2: Kapitelkarten passen auch mit großer Schrift ohne Rollen */@media (max-height:700px){html.fw-big #sheet .body.kend{gap:2px}html.fw-big #sheet .body.kend p{margin:0;line-height:1.12}html.fw-big #sheet .body.kend h2{margin:0;font-size:22px}html.fw-big #sheet .body.kend .kstats{gap:4px 6px;margin:2px 0}html.fw-big #sheet .body.kend .kstats div{padding:2px 4px}html.fw-big #sheet .body.kend .kstats:has(>:nth-child(5)){grid-template-columns:repeat(3,minmax(0,1fr))}html.fw-big #sheet .body.kend .row button{min-height:44px}}@media (orientation:landscape) and (max-height:480px){html #sheet .body.kend .kstats:has(>:nth-child(5)){grid-template-columns:repeat(5,minmax(0,1fr))}}#k1abend{position:fixed;left:50%;bottom:max(14px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:150;padding:5px 12px;font-size:15px;color:#fff3d6;background:#150d08cc;border:2px solid #c9973f;border-radius:4px;pointer-events:none;white-space:nowrap}' +
  '.k1schritte{list-style:none;margin:4px 0 2px;padding:0;font-size:15px;line-height:1.25}.k1schritte li{display:flex;align-items:flex-start;gap:7px;margin:3px 0;color:inherit}.k1schritte li.ok{color:#3f7a2a;opacity:.85}.k1schritte i{flex:none;width:12px;height:12px;margin-top:3px;border:2px solid currentColor;border-radius:2px;position:relative}.k1schritte li.ok i::after{content:"";position:absolute;left:3px;top:-3px;width:4px;height:9px;border:solid #2c8a3a;border-width:0 3px 3px 0;transform:rotate(40deg)}' +
  '#sheet .k1vm{margin:0 56px 6px 0;padding:4px 8px;font-size:14px;border:2px dashed #b8741a;border-radius:6px;color:#5a3a1c;background:#fff6dc}' +
  '.k1fragen{margin:4px 0 8px;padding-left:20px;text-align:left;font-size:15px;line-height:1.25}.k1fragen li{margin:2px 0;color:#5a3a1c}' +
  '#sheet .k1tabs{display:flex;gap:6px;margin:0 56px 6px 0}#sheet .k1tabs button{flex:1;font:inherit;font-size:15px;padding:4px 8px;min-height:30px;border-radius:6px;border:2px solid #c9a26a;background:#f3e4c2;color:#6a4520;cursor:pointer;box-shadow:none}#sheet .k1tabs button.on{background:linear-gradient(#ffe08a,#f3b640);border-color:#b8741a;color:#3a2210;box-shadow:0 2px 0 #8a5212}' +
  '#bBuild.k1paket{position:relative}#bBuild.k1paket::after{content:"";position:absolute;right:-4px;top:-6px;width:16px;height:12px;background:linear-gradient(90deg,transparent 7px,#c0392b 7px,#c0392b 9px,transparent 9px),linear-gradient(transparent 5px,#c0392b 5px,#c0392b 7px,transparent 7px),#d9a25a;border:2px solid #5a3212;border-radius:2px;box-shadow:0 1px 0 #2a1708;animation:k1pk 1.2s ease-in-out infinite}@keyframes k1pk{50%{transform:translateY(-2px)}}';
  document.head.appendChild(st3); }
// ---------- Aufgaben-Fenster: Reiter „Aufgaben | Album“, Knöpfe für neue Aufgaben, „Zum Abend“ (ui.js bleibt unverändert) ----------
// K1 SCHRITTE: Aufgaben mit mehreren Bedingungen zeigen ihre Teilschritte (Haken-Liste); der Knopf führt zum nächsten offenen Schritt
function schritte(id) { const S0 = G.S, F = S0.flags, P = S0.people.length, A = Math.round(S0.ansehen), H = Math.round(S0.herz), z = (ok, de, en) => ({ ok: !!ok, text: tx(L(de, en)) });
  if (id === 'baeckerei') { const b = S0.b.find(x => x.t === 'baeckerei'); return [z(b && !b.closed, 'Bäckerei hergerichtet', 'Bakery restored'), z(b && !b.closed && b.betrieb !== 'leer', 'Jemand führt den Laden (Pächter oder Stadtbetrieb)', 'Someone runs the shop (tenant or town business)'), z(b && b.staff > 0, 'Mindestens 1 Arbeitskraft (an der Haltestelle aufnehmen)', 'At least 1 worker (welcome them at the bus stop)')]; }
  if (id === 'felder') { const n = NEED.count(['feld'], 10)[0]; return [z(NEED.count(['hof'], 1)[0] >= 1, 'Kleiner Hof gebaut', 'Small farm built'), z(n >= 10, 'Felder angelegt: ' + Math.min(10, n) + '/10', 'Fields laid out: ' + Math.min(10, n) + '/10')]; }
  if (id === 'herz') return [z(P >= 20, 'Einwohner: ' + P + '/20', 'Residents: ' + P + '/20'), z(H >= 62, 'Herz des Tals: ' + H + '/62 %', 'Heart of the Valley: ' + H + '/62 %')];
  if (id === 'markt') return [z(st().done.platz, 'Platz angelegt', 'Square laid out'), z(P >= 30, 'Einwohner: ' + P + '/30', 'Residents: ' + P + '/30'), z(A >= 100 || F.mtDone, 'Ansehen: ' + A + '/100', 'Renown: ' + A + '/100'), z(F.mtDone, 'Markttag im Rathaus eröffnet', 'Market day opened at the town hall')];
  return null; }
function naechster(id, mk, bau, hin) { const S0 = G.S, bs = S0.b.find(b => b.t === 'bushalt'), wartet = S0.queue.some(x => !x.ok);
  if (id === 'baeckerei') { const b = S0.b.find(x => x.t === 'baeckerei'); if (!b) return null; const tapB = hin(b, () => STORY.tapBuilding(b) || (ui.binfo && ui.binfo(b)));
    if (b.closed) return mk(tx(L('Zur Bäckerei', 'To the bakery')), tapB);
    if (!G.bedsFree()) return bau('huette');   // ohne freies Bett kann niemand einziehen
    if (b.betrieb === 'leer' && !wartet) return mk(tx(L('Bäckerei als Stadtbetrieb', 'Bakery as town business')), tapB);
    return mk(tx(L('Zur Bushaltestelle', 'To the bus stop')), hin(bs, () => ui.arrivals && ui.arrivals())); }
  if (id === 'felder') return NEED.count(['hof'], 1)[0] >= 1 ? bau('feld') : bau('hof');
  return null; }
function goalsHook() { if (!window.ui || !ui.goals || ui.goals._k1) return; const og = ui.goals; ui.goals = function () { og.apply(this, arguments); try { goalsDeko(); } catch (e) { console.warn('k1 goals', e); } Promise.resolve().then(() => { try { goalsDeko(); } catch (e) { /* egal */ } }); }; ui.goals._k1 = 1; }   // zweiter Lauf nach allen anderen Hüllen (ui.js setzt seine Knöpfe evtl. später)
function goalsDeko() {
  const sh = document.getElementById('sheet'); if (!sh || sh.hidden) return; const bd = sh.querySelector('.body'); if (!bd) return;
  const mk = (label, run, id) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'kgo'; if (id) b.id = id; b.innerHTML = String(label).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])) + ' <i>→</i>'; b.onclick = ev => { ev.stopPropagation(); run(); }; return b; };
  const row = (box, list, ersetzen) => { if (!box) return; let r = box.querySelector('.kgo-r'); if (r && ersetzen) { for (const q of box.querySelectorAll('.kgo-r')) { const em = q.querySelector('em'); q.remove(); if (em) box.appendChild(em); } r = null; } if (!list.length) return; if (!r) { r = document.createElement('div'); r.className = 'kgo-r'; const em = [...box.children].find(c => c.tagName === 'EM'); box.insertBefore(r, em || null); if (em) r.appendChild(em); } const em2 = r.querySelector('em'); for (const b of list) r.insertBefore(b, em2 || null); };
  const nm = tp => { try { return ui._bm && ui._bm.bName ? ui._bm.bName(tp) : G.name(tp); } catch (e) { return tp; } };
  const bau = tp => mk(tx(L('{b} bauen', 'Build {b}')).replace('{b}', nm(tp)), () => { ui.close(); setTimeout(() => ui._bm && ui._bm.pickTool ? ui._bm.pickTool(tp) : ui.build && ui.build(), 30); });
  const hin = (b, fn) => () => { ui.close(); if (!b) return; const d = G.BDEF[b.t] || { w: 1, h: 1 }; try { G.focus((b.x + d.w / 2) * 16, (b.y + d.h / 2) * 16); } catch (e) { /* egal */ } if (fn) setTimeout(fn, 80); };
  // Reiter
  if (window.ALBUM && !bd.querySelector('.k1tabs')) { const tb = document.createElement('div'); tb.className = 'k1tabs'; const a = document.createElement('button'), b = document.createElement('button'); a.type = b.type = 'button'; a.className = 'on'; a.textContent = tx(L('Aufgaben', 'Tasks')); b.textContent = tx(K1.album.titel); b.id = 'kgAlbum'; b.onclick = () => { ui.close(); setTimeout(() => ALBUM.open(), 60); }; tb.append(a, b); bd.insertBefore(tb, bd.firstChild); }
  { const z = VM.zeilen(); if (z.length && !bd.querySelector('.k1vm')) { const d = document.createElement('div'); d.className = 'k1vm'; d.textContent = z.join(' · '); const tb = bd.querySelector('.k1tabs'); (tb || bd.firstChild) && (tb ? tb.after(d) : bd.insertBefore(d, bd.firstChild)); } }   // VORMERK: Vormerkung sichtbar
  if (mtN()) for (const pp of bd.querySelectorAll('p')) if (pp.textContent.trim() === t('allGoals')) pp.textContent = tx(L('Noch eine Nacht – dann ist Kapitel 1 geschafft.', 'One more night – then Chapter 1 is complete.'));   // Marktnacht läuft noch
  // Haupt-Aufgabe
  const cu = STORY.current, main = sh.querySelector('.kg-act:not(.side):not(.brett)');
  if (main && cu && !k2on()) { const sch = schritte(cu.id);
    if (sch && !main.querySelector('.k1schritte')) { const ul = document.createElement('ul'); ul.className = 'k1schritte'; for (const x of sch) { const li = document.createElement('li'); if (x.ok) li.className = 'ok'; li.innerHTML = '<i></i>'; li.appendChild(document.createTextNode(x.text)); ul.appendChild(li); } const sp = main.querySelector(':scope > span'); if (sp) { sp.textContent = tx(quests[st().i].goal); sp.after(ul); } else main.appendChild(ul); const hs = main.querySelector(':scope > span.mut'); if (hs) hs.remove(); }
    const nb = naechster(cu.id, mk, bau, hin); if (nb) row(main, [nb], true);
    if (cu.id === 'platz' && !main.querySelector('.kgo')) row(main, [bau('marktfl')]);
    if (cu.id === 'markt' && marktReady()) { const rh = G.S.b.find(b => b.t === 'rathaus'); row(main, [mk(tx(L('Zum Rathaus', 'To the town hall')), hin(rh, () => STORY.tapBuilding(rh)))], true); }
  }
  // Neben-Kärtchen
  const sd = side(), box = sh.querySelector('.kg-act.side');
  if (sd && box) {
    const bs = G.S.b.find(b => b.t === 'bushalt'), list = [];
    if (sd.anlass) list.push(bau(sd.id === 'praxis' ? 'arzt' : 'polizei'));
    else { const s = sd.step, wl = sd.id === 'marktnacht' ? s === 3 : s === 2, look = sd.id === 'marktnacht' ? s === 4 : s === 3;
      if (wl) list.push(bau('lamp')); else if (look) list.push(mk(tx(L('Zur Bushaltestelle', 'To the bus stop')), hin(bs))); else if (G.wilma) list.push(mk(tx(L('Wilma finden', 'Find Wilma')), () => { ui.close(); try { G.focus(G.wilma.x, G.wilma.y - 10); } catch (e) { /* egal */ } })); }
    const z = sd.abend ? abendZiel() : 0; if (z && !G.ghost && !G.tool) list.push(mk(t(z > 22 ? 's_abend_nacht' : 's_abend_btn'), () => { ui.close(); setTimeout(() => zumAbend(z), 120); }, 'kgAbend'));
    row(box, list, true);
  }
  const fit = () => bd.scrollHeight <= bd.clientHeight + 2; if (!fit()) { const ol = sh.querySelector('ol.goals'); if (ol) { const h = ol.previousElementSibling; if (h && h.tagName === 'SMALL') h.remove(); ol.remove(); } } if (!fit()) sh.classList.add('kg-tight');
}
// ---------- Finale: Markttag → Stadtstufen-Moment → Marktnacht mit Wilma → Karte ----------
// ---------- VORMERK: Aktionen, die nur tagsüber gehen, außerhalb der Zeit für den nächsten passenden Zeitpunkt vormerken (sofort bezahlt, stornierbar mit voller Rückzahlung) ----------
// Neue Aktion: VM.def(id, { titel: L(..), kosten: () => G, kann: () => bool, los: () => bool }) · im Menü VM.choice(id) · Zustand G.S.vormerk = [{ id, g, tag }]
const VMD = {}, VMT = { knopf: L('{t} für morgen vormerken', 'Book {t} for tomorrow'), bezahlt: L('bezahlt', 'paid'), gratis: L('gratis', 'free'), zeile: L('{t} – vorgemerkt für {h} Uhr ✓ {b}', '{t} – booked for {h} ✓ {b}'), storno: L('Vormerkung „{t}“ stornieren', 'Cancel booking “{t}”'), ok: L('Vorgemerkt: {t} beginnt zur nächsten passenden Zeit.', 'Booked: {t} starts at the next suitable time.'), weg: L('Storniert – {g}\u00a0G zurück.', 'Cancelled – {g}\u00a0G refunded.'), los: L('Es geht los: {t}!', 'Here we go: {t}!'), arm: L('Nicht genug Geld zum Vormerken.', 'Not enough money to book.') };
const VM = window.VORMERK = {
  def(id, d) { VMD[id] = d; },
  list() { return G.S.vormerk || (G.S.vormerk = []); },
  has(id) { return !!(G.S.vormerk || []).some(v => v.id === id); },
  zeitOk() { const h = G.S.time * 24; return h >= 9 && h <= 18; },
  titel(id) { return tx(VMD[id] ? VMD[id].titel : L(id, id)); },
  add(id) { const d = VMD[id]; if (!d || VM.has(id)) return false; const g = Math.max(0, Math.round(d.kosten ? d.kosten() : 0)); if (G.S.gold < g) { window.ui && ui.toast && ui.toast(tx(VMT.arm)); return false; } if (g) { G.S.gold -= g; ledger(-g, 's_l_fest'); } VM.list().push({ id, g, tag: G.S.day }); window.ui && ui.toast && ui.toast(tx(VMT.ok).replace('{t}', VM.titel(id))); window.SND && SND.play && SND.play('brief'); return true; },
  storno(id) { const L0 = VM.list(), i = L0.findIndex(v => v.id === id); if (i < 0) return false; const v = L0.splice(i, 1)[0]; if (v.g) { G.S.gold += v.g; ledger(v.g, 's_l_fest'); } window.ui && ui.toast && ui.toast(tx(VMT.weg).replace('{g}', v.g)); return true; },
  choice(id) { const d = VMD[id], g = d && d.kosten ? Math.round(d.kosten()) : 0; return { id: 'vm_' + id, label: tx(VMT.knopf).replace('{t}', VM.titel(id)) + (g ? ' (' + g + '\u00a0G)' : ''), run: () => VM.add(id) }; },
  choices() { return (G.S.vormerk || []).map(v => ({ id: 'vmx_' + v.id, label: tx(VMT.storno).replace('{t}', VM.titel(v.id)), run: () => VM.storno(v.id) })); },
  zeilen() { return (G.S.vormerk || []).map(v => { const r = tx(VMT.zeile).replace('{t}', VM.titel(v.id)); return r.charAt(0).toUpperCase() + r.slice(1); }).map((r, i) => r).map((r, i, a) => r).map((r, i) => { const v = G.S.vormerk[i]; return r.replace('{h}', window.LANG === 'en' ? '9 am' : '9').replace('{b}', tx(v.g ? VMT.bezahlt : VMT.gratis)); }); },
  tick() { const L0 = G.S.vormerk; if (!L0 || !L0.length) return; for (const v of L0.slice()) { const d = VMD[v.id]; if (!d) { L0.splice(L0.indexOf(v), 1); continue; } if (!d.kann()) continue; L0.splice(L0.indexOf(v), 1); if (v.g) { G.S.gold += v.g; ledger(v.g, 's_l_fest'); } let ok = false; try { ok = d.los(); } catch (e) { console.warn('vormerk', e); } if (!ok) { if (v.g) { G.S.gold -= v.g; ledger(-v.g, 's_l_fest'); } L0.push(v); continue; } window.ui && ui.toast && ui.toast(tx(VMT.los).replace('{t}', VM.titel(v.id))); } },   // Vorab-Zahlung deckt die Kosten beim Start (Geld nur einmal)
};
VM.def('markttag', { titel: L('Markttag', 'the market day'), kosten: () => 0, kann: () => VM.zeitOk() && marktReady() && ruhig(), los: () => startMarkt() });
VM.def('fest', { titel: L('Fest', 'the festival'), kosten: () => 300, kann: () => VM.zeitOk() && !G.S.fest && ruhig(), los: () => G.startFest() });
function startMarkt() {
  if (!marktReady()) return false; const h = G.S.time * 24; if (h < 9 || h > 18) { window.ui && ui.toast && ui.toast(tx(K1.finale.menueZeit)); return false; }
  const g0 = G.S.gold; let ok = false; try { ok = G.startFest({ markt: 1 }); } catch (e) { console.warn(e); } if (!ok) return false;
  const F = G.S.flags; F.mtLauf = 1; if (G.S.fest) G.S.fest.markt = 1;
  { const d = Math.round(g0 - G.S.gold); if (d > 0) { G.S.gold += d; ledger(d, 's_l_fest'); } }   // der Markttag ist gratis (ohne sim.js-Patch zieht startFest noch 300 G ab → zurück)
  window.ui && ui.toast && ui.toast(tx(K1.finale.banner));
  if (window.REGIE && REGIE.enabled) { const S0 = G.S, fl = S0.fest && S0.fest.fl, m = fl && window.FLAECHE && FLAECHE.mittelpunkt ? FLAECHE.mittelpunkt(fl) : null, b = S0.fest && S0.fest.bid ? SIM.bOf(S0.fest.bid) : null, d = b ? G.BDEF[b.t] : null;
    const x = m ? m[0] * 16 : b ? (b.x + d.w / 2) * 16 : null, y = m ? m[1] * 16 : b ? (b.y + d.h / 2) * 16 : null;
    if (x != null) REGIE.play([['camTo', x, y, Math.min(5, Math.max(G.cine.get().z, 3.5)), 1.6], ['text', K1.finale.start[0], 3.4], ['back', 1.4]], { live: 1 }); }
  return true;
}
let stufeLauf = 0;
function stufeMoment() {
  const F = G.S.flags; if (F.mtStufe) return; F.mtStufe = 1; stufeLauf = 1;
  const fertig = () => { stufeLauf = 0; if (F.mtStufe >= 2) return; F.mtStufe = 2; try { window.ORTSSCHILD && ORTSSCHILD.setze(); } catch (e) { /* egal */ }
    if (!albumHas('k1_4')) { const o = ortMitte(); albumFoto('k1_4', o[0], o[1], tx(K1.album.s4).replace('{p}', G.S.people.length), 'marke'); }
    paket(); dialog(R, K1.finale.abend, { mood: 'idee', szene: 1, sofort: 1, after: () => setTimeout(nachtStart, 300) }); };
  if (!window.REGIE || !REGIE.enabled) { window.ui && ui.toast && ui.toast(t('s_stageUp', { s: t('s_stage1') })); fertig(); return; }
  const o = ortMitte(), z = Math.min(6, Math.max(G.cine.get().z + 1.2, 4)), ham = h => { try { window.TONMOMENT && TONMOMENT.spiel('hammer', { hoch: h }); } catch (e) { /* egal */ } }, funken = n => { for (let i = 0; i < n; i++) SIM.addP('spark', o[0] + (Math.random() - 0.5) * 40, o[1] - 8 + (Math.random() - 0.5) * 16, { z: 10 + Math.random() * 20, vx: (Math.random() - 0.5) * 50, vy: (Math.random() - 0.5) * 20, vz: 20 + Math.random() * 40, life: 1, col: ['#ffd27a', '#ffefc2', '#ffffff'][i % 3] }); };
  const ok = REGIE.request('stufe1', () => [['camTo', o[0], o[1] - 6, z, 2], ['call', () => ham(0)], ['wait', 0.35], ['call', () => ham(1)], ['text', K1.finale.stufe[0], 2.8],
    ['call', () => { ham(2); try { window.ORTSSCHILD && ORTSSCHILD.setze(); } catch (e) { /* egal */ } funken(26); try { window.TONMOMENT && TONMOMENT.spiel('fanfare'); } catch (e) { /* egal */ } window.SND && SND.jingle && SND.jingle('kapitel', 'aufgabe'); }],
    ['text', K1.finale.stufe[1], 3], ['text', { de: 'Das hast du geschafft, {name}. Nicht ich, nicht das Land. Du.', en: 'You did this, {name}. Not me, not the county. You.' }, 3] /* 70-FEIER */, ['call', () => { if (!albumHas('k1_4')) albumFoto('k1_4', o[0], o[1], tx(K1.album.s4).replace('{p}', G.S.people.length), 'marke', true); window.ALBUM && ALBUM.klick(); }], ['wait', 0.8], ['back', 2]], { done: fertig });
  if (!ok) fertig(); else setTimeout(() => { if (F.mtStufe === 1) fertig(); }, 70000);   // Regie-Wunsch verfällt nach 60 s → trotzdem weiter
}
function paket() {
  const D = G.BDEF, neu = (window.LEITER ? LEITER.paket(30) : Object.keys(D).filter(k => D[k].tier === 1)) /* 69-LEITER */.filter(k => D[k].cost && !D[k].hidden && !D[k].rights && !(window.DEMO && DEMO.lock && DEMO.lock(k))).slice(0, 4).map(k => G.name(k));
  window.ui && ui.toast && ui.toast(tx(K1.finale.paket) + (neu.length ? ' ' + tx(K1.finale.paketListe).replace('{l}', neu.join(', ')) : ''));
  const bb = document.getElementById('bBuild'); if (bb) { bb.classList.add('k1paket'); const weg = () => { if (window.ui && ui.open === 'build') { bb.classList.remove('k1paket'); return; } setTimeout(weg, 700); }; setTimeout(weg, 700); }
}
function nachtStart() {
  const F = G.S.flags; if (F.mtNacht || F.kapEnd) return; F.mtNacht = 1; F.mtNachtDay = G.S.day; F.mtTxt = 0;
  if (F.wm === 4) { const o = busMitte();   // alter Stand: Wilma hat ihr Licht schon – nur ein stiller Moment, dann die Karte
    if (window.REGIE && REGIE.enabled && REGIE.play([['camTo', o[0], o[1], Math.min(6, Math.max(G.cine.get().z + 1, 4)), 1.8], ['text', K1.finale.schonHell, 3.6], ['back', 1.6]], { done: () => setTimeout(chapterEnd, 300) })) return;
    window.ui && ui.toast && ui.toast(tx(K1.finale.schonHell)); setTimeout(chapterEnd, 600); return; }
  if (!F.wm) F.wm = 1;
  window.ui && ui.toast && ui.toast(tx(K1.finale.nachtTitel) + ' – ' + tx(K1.finale.nachtKurz[0]));
}
function finaleSlow() {
  const S0 = G.S, F = S0.flags, h = S0.time * 24; if (F.free) return;
  if (!F.mtBereit && marktReady() && ruhig()) { F.mtBereit = 1; dialog(R, K1.finale.bereit, { mood: 'lachen', szene: 1 }); }
  if (F.mtDone && S0.stage >= 1 && !F.mtStufe && !F.kapEnd) stufeMoment();   // nach dem Laden oder ohne „stage“-Ereignis
  if (F.mtStufe === 1 && !stufeLauf && !(window.REGIE && (REGIE.busy || REGIE.pending))) F.mtStufe = 0;   // nach dem Laden hängen geblieben → Moment neu anfordern
  if (F.mtStufe === 2 && !F.mtNacht && !F.kapEnd && !showing && !queue.length) nachtStart();
  if (!mtN()) return;
  if (!F.mtTxt && F.wm >= 1 && F.wm < 4 && h >= 21.67 && h < 23 && !G.ghost && !G.tool) { F.mtTxt = 1; const o = busMitte();
    if (window.FLICK == null) window.FLICK = { x: o[0], y: o[1] + 2, t0: performance.now(), until: performance.now() + 30000 };
    if (window.REGIE && REGIE.enabled) REGIE.request('mtnacht', () => [['camTo', o[0], o[1] - 4, Math.min(6, Math.max(G.cine.get().z + 1, 4)), 2], ['sfx', 'geist'], ['text', K1.finale.nacht[0], 3], ['text', K1.finale.nacht[1], 3], ['back', 1.6]]);
    else window.ui && ui.toast && ui.toast(tx(K1.finale.nacht[1])); }
  if (h > 6 && h < 20) F.mtTxt = 0;   // neuer Tag: in der nächsten Nacht wieder
  if (S0.day >= (F.mtNachtDay || 0) + 3 && h >= 6.5 && h < 11 && F.wm !== 4 && ruhig()) { F.mtNetz = 1; chapterEnd(); }   // Sicherheitsnetz: Karte am Morgen nach der 3. Nacht, Wilma-Mission läuft weiter
}
G.on('event', e => { const F = G.S && G.S.flags; if (!F || F.free) return;
  if (e.type === 'festEnd' && F.mtLauf) { F.mtLauf = 0; F.mtDone = 1; if (G.S.stage >= 1) stufeMoment(); }   // stage kommt sonst gleich danach (sim.js checkStage)
  if (e.type === 'stage' && e.stage === 1 && F.mtDone && !F.mtStufe) stufeMoment(); });
// ---------- Ortsschild am Ortseingang (Bild: js/art-moment.js; Zeichnen: render.js-Haken ORTSSCHILD, Bauverbot: sim.js-Haken) ----------
const busMitte = () => { const b = G.S.b.find(x => x.t === 'bushalt'); return b ? [b.x * 16 + 8, b.y * 16 + 8] : G.view ? [G.cine.get().x, G.cine.get().y] : [0, 0]; };
const ortMitte = () => { const o = ORT.spot(); return o ? [(o.x + (o.d & 1 ? 0.5 : 1.5)) * 16, (o.y + (o.d & 1 ? 1.5 : 0.5)) * 16] : busMitte(); };
const ORT = window.ORTSSCHILD = {
  spot() { const F = G.S.flags; if (F.ort && F.ort.x != null) return F.ort; const bs = G.S.b.find(b => b.t === 'bushalt'); if (!bs || !window.SIM || !SIM.canPlace) return null; const D = G.BDEF.bushalt || { w: 1, h: 1 };
    let best = null, bd = 1e9; for (let dy = -6; dy <= 6 + D.h; dy++) for (let dx = -6; dx <= 6 + D.w; dx++) for (const d of [0, 1]) { const x = bs.x + dx, y = bs.y + dy, w = d ? 1 : 3, h = d ? 3 : 1; let ok = true, weg = false; for (let j = 0; j < h && ok; j++) for (let i = 0; i < w && ok; i++) { ok = SIM.canPlace('lamp', x + i, y + j) && !(SIM.isRoad && SIM.isRoad(x + i, y + j)); if (SIM.isRoad) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (SIM.isRoad(x + i + a, y + j + b)) weg = true; }
      if (!ok) continue; const vorn = (x + w - 1) + (y + h - 1) > bs.x + bs.y + D.w + D.h - 2 && x + w > bs.x - 1 && y + h > bs.y - 1, nahBus = x + w > bs.x - 1 && x < bs.x + D.w + 1 && y + h > bs.y - 1 && y < bs.y + D.h + 1;   // nicht vor das Wartehäuschen stellen, nicht direkt daran
      const dist = Math.abs(dx) + Math.abs(dy) + (d ? 0.5 : 0) + (vorn ? 8 : 0) + (nahBus ? 6 : 0) + (weg ? 0 : 4); if (dist < bd) { bd = dist; best = { x, y, d }; } }   // am Straßenrand, etwas abseits der Haltestelle
    if (best) F.ort = best; return best; },
  belegt(x, y, w, h) { const o = G.S && G.S.flags.ort; if (!o || o.x == null) return false; const ow = o.d & 1 ? 1 : 3, oh = o.d & 1 ? 3 : 1; return x < o.x + ow && x + (w || 1) > o.x && y < o.y + oh && y + (h || 1) > o.y; },
  stufe() { const S0 = G.S, F = S0.flags; return Math.max(1, Math.min(4, (F.ortNeu || F.free || F.kapEnd ? S0.stage : 0) + 1)); },   // Tafel wechselt erst im Stadtstufen-Moment
  inst() { if (!window.MOMENTART || !G.S) return null; const o = this.spot(); if (!o) return null; const F = G.S.flags; if (F.ortPop == null || F.ortPopDay !== G.S.day) { F.ortPop = G.S.people.length; F.ortPopDay = G.S.day; }
    try { return { spr: MOMENTART.schild(this.stufe(), F.ortPop, o.d & 1 ? 1 : 0), x: o.x, y: o.y, kind: 'ortsschild' }; } catch (e) { return null; } },
  setze() { const F = G.S.flags; F.ortNeu = 1; F.ortPopDay = -1; try { window.VIEW && VIEW.ortsschild && VIEW.ortsschild(); } catch (e) { /* egal */ } },
};
{ let tag = -1; setInterval(() => { try { if (G.S && G.S.day !== tag) { const neu = tag >= 0; tag = G.S.day; if (neu && window.VIEW && VIEW.ortsschild) { G.S.flags.ortPopDay = -1; VIEW.ortsschild(); } } } catch (e) { /* egal */ } }, 2000); }   // Einwohnerzahl höchstens einmal je Spieltag neu
// ---------- Alte Spielstände: einmal umziehen (Abschnitt 4 im Drehbuch) ----------
function albumOrte() { if (!window.ALBUM || !ALBUM.wunschSetzen) return; const B = t => G.S.b.find(b => b.t === t), M = b => { const d = b && G.BDEF[b.t]; return b ? [(b.x + d.w / 2) * 16, (b.y + d.h / 2) * 16] : null; };   // ALBUM-FOTO: Platzhalter alter Stände bekommen ein echtes Foto, sobald der Ort im Bild ist
  const o = { k1_1: M(B('rathaus')), k1_2: M(B('rathaus')), k1_3: M(B('baeckerei')), k1_4: (() => { try { const fl = window.FLAECHE && FLAECHE.liste('markt')[0], m = fl && FLAECHE.mittelpunkt(fl); return m ? [m[0] * 16, m[1] * 16] : M(B('square')) || M(B('rathaus')); } catch (e) { return M(B('rathaus')); } })(), k1_5: M(B('bushalt')), k1_alt: M(B('rathaus')) };
  for (const k in o) if (o[k]) ALBUM.wunschSetzen(k, o[k][0], o[k][1]); }
function migrateK1() {
  const S0 = G.S, s = st(), F = S0.flags; if (!s || s.v >= 2) return; s.done = s.done || {}; s.intro = s.intro || {};
  const had = id => !!s.done[id], oldI = s.i | 0, oldId = OLDQ[oldI] || null, weg = ['sicherheit', 'steuern', 'bilanz', 'fest'];
  F.k1alt = { sicherheit: had('sicherheit') ? 1 : 0, steuern: had('steuern') ? 1 : 0, fest: had('fest') ? 1 : 0 };
  const fertig = had('markt') || oldI >= OLDQ.length || !!F.kapEnd;
  if (F.free) { s.v = 2; return; }
  if (fertig) { s.done.platz = 1; s.intro.platz = 1; S0.goals.platz = 1; s.i = quests.length; F.mtDone = 1; F.mtStufe = 2; F.mtNacht = 1; F.ortNeu = 1; if (!F.kapEnd) F.kapNach = 1; }
  else { let i = quests.findIndex(q => !s.done[q.id]); if (i < 0) i = quests.length; s.i = i; if (oldId !== quests[i] && quests[i]) { /* neue Position: Einleitung kommt neu */ } if (s.done.wohnen) s.done.sicherheit = 1;
    if (weg.includes(oldId) || weg.some(id => had(id))) F.migSatz = 1; }
  if (window.ALBUM && !ALBUM.count() && (s.done.rathaus || fertig)) try { ALBUM.text('k1_alt', tx(K1.album.sAlt).replace('{p}', S0.people.length), { bild: 'blume' }); } catch (e) { /* egal */ }
  s.v = 2;
}
const STORY = window.STORY = {
  _tafel: c => K2H() && K2H().tafel(c),   // Test/Dev
  mains, quests, LETTERS, WM, LEGENDE, tx, say, dialog, letter, progress, chapterEnd,
  get current() { if (k2on()) return KH().current; const q = cur(); if (!q) return null; const [a, b] = progress(q); const h = hint(q); return { id: q.id, title: tx(q.title), goal: tx(q.goal) + (h ? ' — ' + h : ''), hint: h, cur: a, max: b, z: zahlen(q) /* 35-KAP */, gold: q.gold, index: st().i, total: quests.length }; },
  get list() { if (k2on()) return KH().list; return quests.map((q, i) => ({ id: q.id, title: tx(q.title), goal: tx(q.goal) + (i === st().i && hint(q) ? ' — ' + hint(q) : ''), done: !!st().done[q.id], active: i === st().i, gold: q.gold })); },
  get showing() { return showing; }, get tutorial() { return tutorial(); }, get scene() { try { return !!(K2H() && K2H().scene()); } catch (e) { return false; } },   // Story-Szene läuft (lern.js wartet)
  boot(fresh) { queue.length = 0; showing = null; const F = G.S.flags; goalsHook(); tbList(); if (fresh) F.migTagebuch = 1; else migTagebuch();   /* 31-KARTE */ try { window.BAUMOMENT && BAUMOMENT.clear(); } catch (e) { /* egal */ }
    if (fresh) { st().v = 2; try { if (window.ALBUM && !(window.DEV && (DEV.busy || DEV.test))) ALBUM.leeren(); } catch (e) { /* egal */ } } else { F.arrival = 0; migrateK1(); setTimeout(albumOrte, 3000); }   // R25: else stand vorher im Kommentar (alte Stände wurden nicht umgezogen) · Dev-/Bench-Städte (Großstadt ×N) löschen nie das echte Album · Ankunfts-Sperre nie aus einem Spielstand übernehmen (sonst stünde die Story still) · K1 NEU: neue Stände sind gleich v2, alte wandern einmal um
    if (fresh && F.free) { G.releaseRosie(); setTimeout(() => window.ui && ui.toast && ui.toast(t('s_free_hello')), 1800); }
    else if (fresh) { F.arrival = 1; setTimeout(() => { if (!window.REGIE || !REGIE.enabled || !REGIE.play(arrivalScript(), { done: () => { G.S.flags.arrival = 0; } })) F.arrival = 0; }, 900); setTimeout(() => { G.S.flags.arrival = 0; }, 16000); } for (const q of quests) { I18N.de['g_' + q.id] = q.title.de; I18N.en['g_' + q.id] = q.title.en; } I18N.de.allGoals = 'Kapitel 1 geschafft!'; I18N.en.allGoals = 'Chapter 1 complete!'; },
  update() { /* 34-KREATIV */ if (window.KREATIV && KREATIV.an) return; update(); slow(); try { k2antrag(); const k = K2H(); if (k) { k.update(); k.slow(); } const k3 = K3H(); if (k3) { k3.update(); k3.slow(); }   /* K3-P1 */ } catch (e) { console.warn('k2', e); } },
  onMonth(rec) { /* 34-KREATIV */ if (window.KREATIV && KREATIV.an) return; try { K2H() && K2H().month(); } catch (e) { /* egal */ } if (tutorial()) return; const c = rec.sum < 0 ? 0 : rec.sum < 250 ? 1 : 2, F = G.S.flags, erst = !F.bil1 && !F.free && LETTERS.bilanz1 && !(G.S.post || []).some(x => x.letter === 'bilanz') /* LW3-8: alter Stand mit Bilanz-Briefen bekommt das PS nicht nachträglich */; F.bil1 = 1; if (!erst && bilanzZeile(rec)) return; /* LW3-8: Monatsbilanz still als Zeile im Stapel („Ansehen“), nur die erste mit PS bleibt ein Brief */ letter(erst ? 'bilanz1' : 'bilanz', { m: rec.name, s: (rec.sum > 0 ? '+' : '') + rec.sum, g: rec.gold, p: rec.pop, a: rec.ansehen, h: rec.herz, c: tx(BILANZ_C[c]) }, { balance: rec }); },
  onPressure(p) { /* 34-KREATIV */ if (window.KREATIV && KREATIV.an) return; if (tutorial()) { p.warned = 0; return; } if (G.S.day - (G.S.flags.druckDay || -9) < 7) { p.warned = 0; return; } /* LW3-7: Lebens-Brief-Drossel 2 → 7 Tage, gemeinsam mit den Hilfe-Anträgen (sim.js hilfeCheck) */ G.S.flags.druckDay = G.S.day; const d = G.person(p); letter('druck', { n: PEOPLE.name(p), w: d.pressureText.replace(/^[^:]*: /, '') }, { pid: p.id, choices: [{ id: 'help', label: t('s_helpBtn'), run: () => G.helpPerson(p.id) }, { id: 'file', label: t('s_ui_file'), run: () => STORY.openFile(p) }, { id: 'later', label: t('s_ui_later'), run() { } }] }); },
  openFile(p) { const d = G.person(p); if (!d) return; G.S.stat.fileOpen = (G.S.stat.fileOpen || 0) + 1; if (window.ui && ui.file) ui.file(d); },
  // Antippen: Rathaus-Menü, geschlossene Gebäude, leere Läden; true = erledigt (sonst normales Info-Fenster)
  tapBuilding(b) {
    if (K3H() && K3H().tap(b)) return true;   // K3-P1
    if (K2H() && K2H().tap(b)) return true;
    if (b.t === 'lamp' && b.dark) { const KB = K1.brett || {}; dialog(R, [KB.laterneDunkel], { mood: 'naja', choices: [{ id: 'fix', label: tx(KB.laterneRichten), run: () => { if (G.S.gold < 20) { ui.toast && ui.toast(t('notEnough')); return; } G.S.gold -= 20; ledger(-20, 's_l_bau'); b.dark = 0; try { window.VIEW && VIEW.changed('b', b); } catch (e) { /* egal */ } for (let i = 0; i < 10; i++) SIM.addP('spark', b.x * 16 + 8, b.y * 16 + 6, { z: 18 + Math.random() * 6, vx: (Math.random() - 0.5) * 40, vz: 10 + Math.random() * 20, life: 0.7, col: '#ffe9a0' }); SIM.sfx('star'); ui.toast && ui.toast(tx(KB.laterneHell)); } }, { id: 'later', label: t('s_ui_later'), run() { } }] }); return true; }   // K1 NEU (E2): dunkle Laterne nach dem Gewitter richten
    const d = G.BDEF[b.t], info = G.buildingInfo(b);
    if (b.t === 'bushalt' && window.FLICK) { window.FLICK = null; G.S.flags.flickSeen = 1; G.debug.fame(2, 'wilma'); ui.toast && ui.toast(t('s_lamp_tap')); window.LERN && LERN.done('nacht'); return true; }
    if (b.t === 'bushalt') { if (ui.arrivals) ui.arrivals(); return true; }
    if (b.closed) { dialog(R, [L(b.t === 'rathaus' ? 'Unser altes Rathaus. Mit etwas Farbe und einem dichten Dach wird es wieder das Herz der Verwaltung.' : '„{b}“ – steht schon lange leer. Staubig, aber die Mauern sind gut. Sollen wir das Haus herrichten?', b.t === 'rathaus' ? 'Our old town hall. With some paint and a tight roof it will be the heart of our town administration again.' : '“{b}” has stood empty for a long time. Dusty, but the walls are sound. Shall we restore it?')], { p: { b: G.name(b.t) }, mood: 'idee', choices: [{ id: 'reno', label: info.reno ? t('s_btnReno', { g: info.reno }) : t('s_btnRenoFree'), run: () => G.renovate(b) }, ...(ui.moveB ? [{ id: 'move', label: t('s_mv_btn'), run: () => setTimeout(() => ui.moveB(b), 50) }] : []), { id: 'later', label: t('s_ui_later'), run() { } }] }); return true; }
    if (b.t === 'rathaus') { const F0 = G.S.flags, vorMarkt = !F0.free && !F0.mtDone, festC = [...VM.choices(), ...(VM.has('markttag') || VM.has('fest') ? [] : vorMarkt ? (marktReady() ? [VM.zeitOk() ? { id: 'markttag', label: tx(K1.finale.menue) + (window.FESTORT && FESTORT.ortText ? ' – ' + FESTORT.ortText('wochenmarkt') : ''), run: () => startMarkt() }   /* FESTORT: Ort im Knopf */ : VM.choice('markttag')] : []) : (window.FESTORT ? [{ id: 'festplan', label: tx(L('Fest planen …', 'Plan a festival …')), run: () => setTimeout(() => FESTORT.planer(), 60) }] : [VM.zeitOk() ? { id: 'fest', label: t('s_rh_fest'), run: () => G.startFest() } : VM.choice('fest')])   /* FESTORT: Planer mit Orten und Arten */)];   // VORMERK: außerhalb 9–18 Uhr „für morgen vormerken“   // K1 NEU: vor dem ersten Markttag gibt es kein Fest, nur „Markttag eröffnen“
      const c = [...festC, { id: 'tax', label: t('s_rh_tax'), run: () => (ui.taxes || ui.tax || ui.money).call(ui) }, { id: 'post', label: t('s_rh_post') + (G.post.unread ? ' (' + G.post.unread + ')' : ''), run: () => ui.post && ui.post('post') }, ...(window.ui && ui.tagebuch ? [{ id: 'tagebuch', label: t('k_tb') + (tbNeu() ? ' (' + tbNeu() + ')' : ''), run: () => setTimeout(() => ui.tagebuch(), 60) }] : []),   /* 31-KARTE */ { id: 'wunsch', label: t('s_rh_wunsch'), run: () => ui.post && ui.post('wish') }, ...(window.BRETT && BRETT.on ? [{ id: 'brett', label: t('s_rh_brett'), run: () => ui.goals() }] : []), { id: 'zuzug', label: t('s_rh_zuzug'), run: () => ui.policy && ui.policy() }, ...(ui.moveB ? [{ id: 'move', label: t('s_mv_btn'), run: () => setTimeout(() => ui.moveB(b), 50) }] : []), { id: 'close', label: t('s_ui_close'), run() { } }]; const ns = G.nextStage;
      const zielA = vorMarkt ? 100 : ns ? ns.ansehen : 0, bereit = vorMarkt && marktReady();
      dialog(R, [bereit ? K1.finale.menueZeit : L('Was darf es sein? ' + (ns ? 'Bis zum Markt fehlen uns noch: {p} Einwohner, {a} Ansehen{f}.' : 'Markt Fogwick – klingt das nicht herrlich?'), 'What shall it be? ' + (ns ? 'To become a market town we still need: {p} residents, {a} renown{f}.' : 'Fogwick, market town – doesn\u2019t that sound grand?'))], { p: ns ? { p: Math.max(0, ns.pop - ns.popNow), a: Math.max(0, zielA - ns.ansehenNow), f: vorMarkt || ns.fest ? '' : tx(L(' und ein Fest', ' and a festival')) } : null, mood: 'nett', choices: c, menu: 'rathaus' }); return true; }
    if (d.lease && b.betrieb === 'leer') { dialog(R, [L('{b} steht leer – es fehlt jemand, der den Laden führt. Ein Pächter zahlt sichere Pacht und macht sein eigenes Ding. Als Stadtbetrieb bleibt der ganze Ertrag bei uns, aber auch die Kosten und das Risiko.', 'The {b} stands empty – it needs someone to run it. A tenant pays steady rent and runs it their own way. As a town business, all the earnings stay with us, but so do the costs and the risk.')], { p: { b: G.name(b.t) }, mood: 'idee', choices: [{ id: 'stadt', label: t('s_btnStadt'), run: () => G.setBetrieb(b, 'stadt') }, { id: 'wait', label: tx(L('Auf Pächter warten', 'Wait for a tenant')), run() { } }, ...(ui.moveB ? [{ id: 'move', label: t('s_mv_btn'), run: () => setTimeout(() => ui.moveB(b), 50) }] : [])] }); return true; }
    return false;
  },
  tapApplicant(q) { if (ui.arrivals) return ui.arrivals();
    const a = q.members[0], lines = q.members.map(m => t('s_app_line', { n: PEOPLE.name(m), a: m.age, j: t('s_arch_' + m.arch) }));
    const head = (q.members.length > 1 ? t('s_fam', { n: a.last }) + ' (' + q.members.length + ')' : PEOPLE.name(a)) + ' – ' + G.person(a).wish + ' · ' + t('s_app_konto', { g: Math.round(q.members.reduce((s, m) => s + Math.max(0, m.geld), 0)) });
    const homes = G.freeHomes(q.members.length).map(b => ({ b, ck: G.homeCheck(q.id, b.id) })).filter(x => x.ck.ok).sort((x, y) => (y.ck.wish ? 1 : 0) - (x.ck.wish ? 1 : 0) || G.BDEF[x.b.t].miete - G.BDEF[y.b.t].miete).slice(0, 3);
    const ch = homes.map(x => ({ id: 'home' + x.b.id, homeId: x.b.id, label: t('s_app_free', { b: G.name(x.b.t), n: G.freeIn(x.b), m: Math.round(G.BDEF[x.b.t].miete * (x.b.mf || 1)) }) + (x.ck.wish ? t('s_app_fit') : ''), run: () => G.acceptImmigrant(q.id, x.b.id) }));
    ch.push({ id: 'later', label: t('s_ui_later'), run() { } }, { id: 'reject', label: t('s_app_reject'), run: () => G.rejectImmigrant(q.id) });
    say({ who: PEOPLE.name(a), portraitLook: PEOPLE.lookNow(a), lines: [head, lines.join(' · ') + (homes.length ? '' : ' — ' + t('s_app_none'))], mood: homes.length ? 'nett' : 'naja', choices: ch, applicant: q, person: G.person(a) }); return true;
  },
  tapWilma() {
    const F = G.S.flags;
    if (F.wm === 1) { F.wm = 2; G.debug.stat('wilmaTold'); dialog('wilma', mtN() ? [K1.finale.wilmaVor, ...WM.told.slice(1)] : WM.told, { mood: 'angst', tbk: 'K1.WM.told' }); dialog(R, WM.rosieLamp, { mood: 'idee', tbk: 'K1.WM.rosieLamp' }); if (!F.wilmaTalk) { F.wilmaTalk = 1; G.debug.fame(5, 'wilma'); } return true; }   // K1 NEU: in der Marktnacht staunt sie zuerst über die Musik
    if (F.wm === 2) { dialog('wilma', WM.waiting, { mood: 'angst' }); return true; }
    if (F.wm === 3) { wmFinale(true); return true; }
    if (F.wm === 4 && window.FUND && FUND.wilmaTap()) return true;   // nach der Mission: Wilma führt zu einem Fundstück (js/fund.js)
    if (F.wilmaTalk && K1.wilma80 && K1.wilma80.length) { let i = Math.floor(Math.random() * K1.wilma80.length); if (i === F.w80) i = (i + 1) % K1.wilma80.length; F.w80 = i; dialog('wilma', [K1.wilma80[i]], { mood: 'angst' }); return true; }   // K1 NEU (B5): Wilma staunt über die 80er
    letter('wilmaTap', null); if (!F.wilmaTalk) { F.wilmaTalk = 1; G.debug.fame(5, 'wilma'); } return true;
  },
  readPost(id) { const it = G.post.read(id); if (!it) return; if (it.board) { ui.post && ui.post('wish'); return; } if ((K3H() && K3H().read(it)) /* K3-P1 */ || (K2H() && K2H().read(it)) || (window.DEMO && DEMO.read(it)) || (window.FESTE && FESTE.read(it)) /* 29-FEST: Fest-Brief mit Wahl */ || antragRead(it)) return; const w = K2H() && window.K2TXT ? K2H().who(it.key || R) : whoOf(it.key || R); /* DEMO */ const d = { who: it.who || w.who, portraitLook: w.portraitLook, lines: it.lines, mood: it.mood || 'nett', letter: it.key !== R }; portFix(it, d);   // PORTRAET
    const bc = it.bau ? SIM.antragChoices(it) : it.gruend ? SIM.gruendChoices(it) : it.hilfe && SIM.hilfeChoices ? SIM.hilfeChoices(it) : null; if (it.hilfe) { const hp = SIM.personById(it.pid); if (hp) { d.portraitLook = PEOPLE.lookNow(hp); d.mood = 'naja'; } } /* WOHL: Hilfe-Antrag mit Bild der Person */ if (bc) d.choices = bc.concat([{ id: 'later', label: t('s_ui_later'), run: () => { } }]);
    else if (it.help && it.pid) { const pp = SIM.personById(it.pid); if (pp && pp.stress > 60) d.choices = [{ id: 'help', label: t('s_helpBtn'), run: () => G.helpPerson(it.pid) }, { id: 'file', label: t('s_ui_file'), run: () => ui.file({ id: it.pid }) }, { id: 'later', label: t('s_ui_later'), run: () => { } }]; }
    else if (it.pid && SIM.personById(it.pid)) d.choices = [{ id: 'file', label: t('s_ui_file'), run: () => ui.file({ id: it.pid }) }, { id: 'ok', label: 'OK', run: () => { } }];
    say(d); },
  // Lage-Wert: Rosie erklärt die Kreise beim ersten Hausbau nach dem Bus – vor dem Bau-Schatten, nicht mittendrin
  // Lage-Erklärung übernimmt jetzt der Lern-Helfer (js/lern.js) – kein Dialog mehr vor dem Bau-Schatten
  onTool() { return false; },
  get side() { return side(); },
  get marktReady() { return marktReady(); }, get zaMess() { return zumAbend.mess || null; }, zumAbend: z => zumAbend(z), migrateK1: () => migrateK1(), get anlass() { return Object.assign({}, st().anl || {}); },
};
// ---------- 31-KARTE: Tagebuch (Stufe C) – Texte kommen aus dem Schlüssel, Sprache umschaltbar ----------
// Kurz-Satz (später von Fable): K1 → K1.quests.<id>.kurz = { intro: L(), outro: L() } · K2/K3 → K2TXT.Q.<id>.kurz = { intro, outro, scene, … } (oder Feld <name>Kurz / Array.kurz). Fehlt er: letzte Blase.
function kurzOf(q, f) { const v = q && q.kurz && q.kurz[f]; return v ? clean(tx(v)) : undefined; }
const clean = s0 => fill(String(s0 || '')).replace(/\{\w+\}/g, '').replace(/\s{2,}/g, ' ').trim();
function tbRes(key) { try {
  const p = String(key).split('.'), A = p[0]; if (A === 'FS') return window.LEITER ? LEITER.tagebuch(key) : null;   /* 70-FEIER: Freischaltung */ let src = null, par = null, f = p[p.length - 1], wer = R;
  if (A === 'K1' && p[1] === 'WM') { par = WM; src = WM[f]; if (/^(told|waiting|thanks)$/.test(f)) wer = 'wilma'; }
  else if (A === 'K1') { par = quests.find(q => q.id === p[1]); src = par && par[f]; }
  else if (/^K[23]F?$/.test(A)) { const T = A[1] === '2' ? window.K2TXT : window.K3TXT, box = T && (A.length > 2 ? T.FALL : T.Q); par = box && box[p[1]]; src = par; for (const x of p.slice(2)) src = src && src[x]; }
  if (!src) return null;
  const whoN = k => { try { const h = K2H(), w = h && window.K2TXT ? h.who(k) : whoOf(k); return (w && w.who) || ''; } catch (e) { return ''; } }, blocks = [];
  for (const x of (Array.isArray(src) ? src : [src])) { if (x && x.lines) blocks.push({ who: whoN(x.who || R), lines: x.lines.map(l => clean(tx(l))) }); else if (x) { const t0 = clean(tx(x)), b = blocks[blocks.length - 1]; if (b && b._d) b.lines.push(t0); else blocks.push({ who: whoN(wer), lines: [t0], _d: 1 }); } }
  if (!blocks.length) return null; const kz = src.kurz || (par && par.kurz && par.kurz[f]) || (par && par[f + 'Kurz']), lb = blocks[blocks.length - 1];
  return { blocks, kurz: kz ? clean(tx(kz)) : lb.lines[lb.lines.length - 1], kurzX: kz ? clean(tx(kz)) : undefined, who: lb.who };
} catch (e) { return null; } }
const tbNeu = () => { try { return tbList().filter(e => e.u).length; } catch (e) { return 0; } };
function migTagebuch() {   // einmal für alte Stände: jede schon erledigte Aufgabe bekommt ihren Eintrag (Tag „früher“), damit alte Spieler alles nachlesen können
  const F = G.S.flags; if (F.migTagebuch) return; F.migTagebuch = 1; const L0 = tbList(), s = st() || {}, add = (k, c) => { if (tbRes(k) && !L0.some(e => e.k === k)) L0.push({ k, d: -1, c }); }, have = (T, id) => T && T.Q && T.Q[id];
  for (const q of quests) if (s.done && s.done[q.id]) add('K1.' + q.id + (q.intro ? '.intro' : '.outro'), 1);
  for (const id of Object.keys((s.k2 && s.k2.done) || {})) { const T = have(window.K2TXT, id); if (T) add('K2.' + id + (T.intro ? '.intro' : '.outro'), 2); }
  for (const id of Object.keys((s.k3 && s.k3.done) || {})) { const T = have(window.K3TXT, id); if (T) add('K3.' + id + (T.intro ? '.intro' : '.outro'), 3); }
  while (L0.length > 300) L0.shift(); }
STORY.tagebuch = () => tbList().map((e, i) => { const r = tbRes(e.k); return r ? { i, k: e.k, kap: e.c || 1, day: e.d, neu: !!e.u, kurz: r.kurz, who: r.who, blocks: r.blocks } : null; }).filter(Boolean).reverse();   // neueste oben
STORY.tbRead = i => { const e = tbList()[i]; if (e) delete e.u; };
STORY.tbNeu = () => tbNeu();
STORY.migTagebuch = () => migTagebuch();
STORY._tb = { res: tbRes, log: logTb, karte: () => queue.filter(q => q.art === 'karte').length };   // Test
for (const fn of ['tapBuilding', 'tapApplicant', 'tapWilma', 'readPost']) { const f0 = STORY[fn]; STORY[fn] = function (...a) { return imTap(() => f0.apply(this, a)); }; }   // 31-KARTE: was der Spieler selbst antippt, ist Szene und wartet nicht
G.on('event', e => { const F = G.S.flags; if (e.type === 'built' && e.b && G.BDEF[e.b.t].cap && F.lageTip === 1) { F.lageTip = 2; F.mieteOk = 1; window.SND && SND.play('brief');
  G.post.add({ kind: 'info', who: whoOf(R).who, key: R, title: tx(L('Tipp: die Miete', 'Tip: the rent')), lines: [tx(L('Noch ein Tipp: Tippe ein Wohnhaus an – dort kannst du jetzt die Miete einstellen.', 'One more tip: tap a home – you can now set its rent there.')), tx(L('„Normal“ macht die Leute glücklich. „Höher“ bringt mehr Geld, und in guter Lage bleiben sie trotzdem zufrieden. „Sehr hoch“ vertreibt sie irgendwann.', '“Normal” keeps people happy. “Higher” brings more money, and in a good location they stay content. “Very high” drives them away one day.'))] }); } });
G.on('event', e => { if (e.type === 'lease' && !e.p.main && !G.S.flags.pachtBrief && !tutorial()) { G.S.flags.pachtBrief = 1; letter('pacht', { n: e.p.first, b: G.name(e.b.t) }); } });
}
