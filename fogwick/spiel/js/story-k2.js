// Fogwick – Kapitel 2 „Das Licht in der Sternwarte“ (Ablauf; Texte in js/i18n-k2.js). // DEMO
// Ausgelagert aus story.js (22.12.2026), damit die Demo-Ausgabe kein Kapitel 2 enthält: dort fehlt diese Datei ganz.
// Helfer aus story.js kommen über window.STORY_IN; story.js ruft Kapitel 2 nur über window.STORY_K2 (fehlt = Demo/kein Kapitel 2).
{
if (!window.FOGWICK_DEMO && window.STORY_IN) {   // DEMO: im Demo-Modus bleibt Kapitel 2 aus
const I = window.STORY_IN;
const { L, tx, mains, R, st, main, whoOf, fill, NEED, say, dialog, progress, uiBusy, quests, queue } = I;
// ======================================================================================================
// ---------- Kapitel 2 „Das Licht in der Sternwarte“ (Texte: js/i18n-k2.js → window.K2TXT) ----------
// Speicher: S.story.k2 = { i, done, intro, spur:{fall:{id:1}}, fall:{fall:1}, … } · S.flags.kapitel = 2 · Gebäude bahnsteig/sternwarte (4 Stufen, Grafik js/art-k2.js)
const K2T = window.K2TXT || { Q: {}, FALL: {}, names: {}, misc: {}, letters: {}, tafel: {}, brief: {} };
const MOODK2 = { verlegen: 'naja', muede: 'wolke', stolz: 'lachen' };
const LOOKK2 = {
  quill: { body: 'slim', skin: 's1', hair: { style: 'seitenscheitel', color: 'grau' }, face: { shape: 'schmal', detail: 'brauen' }, glasses: 'rund:gold', top: 'hemd_krawatte:weiss:weinrot', jacket: 'blazer:navy', jAlways: true, bottom: 'stoffhose:anthrazit', shoes: 'halbschuhe:schwarz', accessory: ['uhr'], sex: 'm' },
  otto: { body: 'stout', skin: 's2', hair: { style: 'kurz', color: 'grau' }, face: { shape: 'kantig', detail: 'schnauzer' }, top: 'hemd_krawatte:himmel:navy', jacket: 'uniform:polizei', jAlways: true, bottom: 'stoffhose:polizei', shoes: 'halbschuhe:schwarz', head: 'polizeimuetze:polizei', sex: 'm' },
  alma: { body: 'round', skin: 's2', hair: { style: 'dauerwelle', color: 'weiss' }, face: { shape: 'rund', detail: 'lachfalten', lashes: true }, glasses: 'gross:dunkelbraun', age: 71, top: 'bluse:flieder:weiss', bottom: 'rock:navy', shoes: 'halbschuhe:schwarz', accessory: ['halstuch'], tights: 'beige', sex: 'f' },
  hugo: { body: 'stout', skin: 's3', hair: { style: 'halbglatze', color: 'grau' }, face: { shape: 'kantig', detail: 'schnauzer' }, top: 'karohemd:rot', bottom: 'latzhose:jeans', shoes: 'gummistiefel:dunkelgruen', head: 'strohhut:gelb:rot', sex: 'm' },
  ida: { body: 'slim', skin: 's2', hair: { style: 'pferdeschwanz', color: 'braun', accent: 'koralle' }, face: { shape: 'oval', detail: 'sommersprossen', lashes: true }, top: 'bluse:weiss:koralle', bottom: 'rock:navy', shoes: 'halbschuhe:braun', sex: 'f' },
  milo: { body: 'slim', skin: 's1', hair: { style: 'seitenscheitel', color: 'hellbraun' }, face: { shape: 'schmal' }, glasses: 'rund:dunkelbraun', top: 'strickpulli:senf', bottom: 'stoffhose:braun', shoes: 'halbschuhe:braun', sex: 'm' },
  vesper: { body: 'slim', skin: 's1', hair: { style: 'toupiert', color: 'schwarz' }, face: { shape: 'schmal', lashes: true }, top: 'samtkleid:violett:schwarz', shoes: 'stiefel:schwarz', accessory: ['kreuzkette'], tights: 'schwarz', makeup: 'violett', sex: 'f' },
  kind: { body: 'slim', skin: 's2', hair: { style: 'zoepfe', color: 'blond', accent: 'rot' }, face: { shape: 'rund', detail: 'sommersprossen', lashes: true }, top: 'ringel:rot:weiss', bottom: 'rock:navy', shoes: 'turnschuhe:weiss:rot', sex: 'f', age: 8 },
};
const LAUF = { fin: 0, wm: 0, t: 0 };   /* 35-KAP: laufende Szenen nur in dieser Sitzung merken – im Spielstand gespeichert blieb die Szene nach dem Neuladen für immer gesperrt */
const k2 = () => { const s = st(); if (!s.k2) s.k2 = { i: 0, done: {}, intro: {}, spur: {}, fall: {}, seen: {} }; return s.k2; };
const k3h = () => window.STORY_K3 || null;   // K3-P1: Haken für Kapitel 3 (js/story-k3.js)
const FALLOF = c => K2T.FALL[c] || ((window.K3TXT || {}).FALL || {})[c];   // K3-P1: Fälle 4–6 liegen in K3TXT
const k2who = key => { { const h3 = k3h(), r3 = h3 && h3.whoX && h3.whoX(key); if (r3) return r3; }   /* K3-P1 */ if (key === 'quill' || key === 'otto') return { who: K2T.names[key], portraitLook: LOOKK2[key] }; if (key === 'kind') return { who: tx(K2T.names.kind), portraitLook: LOOKK2.kind };
  if (key === 'alle') return { who: tx(K2T.names.alle), portraitLook: null, spurBild: 'alle' };   /* SPURBILD */ if (key === 'henry') return { who: tx(K2T.names.henry), portraitLook: null }; if (key === 'info') return { who: tx(K2T.names.info), portraitLook: null, spurBild: 'turm' }; const mm = mains.find(x => x.key === key); if (mm && !main(key) && key !== R) return { who: mm.first + ' ' + mm.last, portraitLook: mm.look || LOOKK2[key] || null }; return whoOf(key); };   // noch nicht zugezogen: eigener Name statt Rosie
// eine Folge von Sprecher-Blöcken {who, mood, lines} ins Dialog-Fenster; o.after nach dem letzten, o.choices am letzten
// 31-KARTE: eine Folge = eine Szene (gleiche seq → „Überspringen“ für alle Fenster) oder eine Rosie-Karte · o.szene/o.sofort/o.tbk (Tagebuch-Schlüssel)/o.quest (Ziel-Zeile)/o.kurz
function k2say(seq, o) { o = o || {}; seq = [].concat(seq || []).filter(Boolean); const sq = I.newSeq ? I.newSeq() : undefined, ws = seq.map(D => k2who(D.who)), sz = !!(o.szene || (o.choices && o.choices.length) || seq.some((D, i) => D.who === 'henry' || D.who === 'arthur' || ws[i].ghost)), kz = o.kurz || (o.tbk && I.kurzK ? I.kurzK([].concat(o.tbk)[0]) : undefined);
  seq.forEach((D, i) => { const w = ws[i], last = i === seq.length - 1;
  say(Object.assign({ who: w.who, portraitLook: w.portraitLook, spurBild: w.spurBild, ghost: !!w.ghost, stranger: w.stranger /* K3-P1 */, lines: D.lines.map(l => fill(tx(l), o.p)), mood: MOODK2[D.mood] || D.mood || 'nett', letter: D.who === 'henry' || D.who === 'arthur' /* K3-P1 */, seq: sq, seqI: i, seqN: seq.length }, sz ? { szene: 1 } : {}, o.sofort ? { sofort: 1 } : {}, i === 0 && o.tbk ? { tbk: o.tbk } : {}, last && o.quest ? { quest: o.quest } : {}, last && kz ? { kurz: kz } : {}, last && o.choices ? { choices: o.choices } : {}, last && o.after ? { after: o.after } : {}, o.auto ? { auto: 1 } : {})); }); }
const k2line = (who, l, mood) => k2say([{ who, mood: mood || 'nett', lines: [l] }]);
const gold2 = (g, key) => { if (!g) return; G.S.gold += g; const Ld = G.S.ledger; const k = key || 's_l_foerder'; Ld.today[k] = (Ld.today[k] || 0) + g; Ld.month[k] = (Ld.month[k] || 0) + g; };
// Bank-Gebäude: kommt vom Agenten „Wirtschaft“ (sim.js). Ohne Bank-Gebäude: Spar-Ziel.
const bankType = () => { const D = G.BDEF; try { if (window.BANK && (BANK.type || BANK.id) && D[BANK.type || BANK.id]) return BANK.type || BANK.id; } catch (e) { /* egal */ }
  for (const k of ['sparkasse', 'bankhaus', 'geldbank', 'bankfiliale', 'kreditbank', 'bank_geb', 'bankgebaeude', 'stadtbank', 'bank2']) if (D[k]) return k;
  return Object.keys(D).find(k => k !== 'bank' && (D[k].bankhaus || D[k].isBank || (/bank/.test(k) && !D[k].decor))) || null; };
const bankB = () => { const t = bankType(); return t ? G.S.b.find(b => b.t === t && !b.closed) : null; };
const STUFE2 = { 2: { pop: 50, ans: 200 }, 3: { pop: 80, ans: 280 }, 4: { pop: 130, ans: 360 } };   // 31-BAL: Marcel 409 bei 80 Leuten, Freundin 318 bei 55 – vorher 150/180/220   // Figuren im Tal + Ansehen (Leistung: Kleinstadt-Zahl hier anpassen)
Object.assign(NEED, {
  flagmin: (k, n) => [(+G.S.flags[k] || 0) >= n ? 1 : 0, 1],
  gebiet: id => [window.GEBIET && GEBIET.has && GEBIET.has(id) ? 1 : 0, 1],
  lvl: (tp, n) => [Math.max(0, ...G.S.b.filter(b => b.t === tp && !b.closed).map(b => b.lv || 1)) >= n ? 1 : 0, 1],
  fall: id => [k2().fall[id] ? 1 : 0, 1],
  fund: id => [window.FUND && FUND.has(id) ? 1 : 0, 1],
  ans: n => [Math.min(n, Math.round(G.S.ansehen)), n],
  gold: n => [Math.min(n, Math.round(G.S.gold)), n],
  stufe: n => NEED.all(['pop', STUFE2[n].pop], ['ans', STUFE2[n].ans]),
  bankb: () => bankType() ? [bankB() ? 1 : 0, 1] : NEED.gold(2000),
  bankset: () => [k2().bankSet || (G.S.stat.bankSet || 0) > (k2().bankSet0 || 0) || (k2().rate0 !== undefined && (G.S.bankRate || null) !== k2().rate0) ? 1 : 0, 1],
  founded: () => [k2().founded ? 1 : 0, 1],
  bahn: () => [k2().bahnNah ? 1 : 0, 1],
});
NEED.stufe.teile = n => [['pop', STUFE2[n].pop], ['ans', STUFE2[n].ans]];   /* 35-KAP: Einwohner und Ansehen getrennt zählen */
const Q2 = [
  { id: 'postfach', need: ['flagmin', 'kapitel', 2], gold: 300 },
  { id: 'bank', need: ['bankb'], gold: 800, ansehen: 8 },
  { id: 'zins', need: ['bankset'], gold: 200 },
  { id: 'gruender', need: ['founded'], gold: 500, ansehen: 5 },
  { id: 'gemeinde', need: ['stufe', 2], gold: 1000 },
  { id: 'wache', need: ['lvl', 'polizei', 2], gold: 400, ansehen: 5 },
  { id: 'fall1', need: ['fall', 'zwerge'], gold: 600, herz: 3 },
  { id: 'schule', need: ['all', ['count', ['schule'], 1], ['stufe', 3]], gold: 1200, ansehen: 8 },
  { id: 'fall2', need: ['fall', 'licht'], gold: 500, ansehen: 6 },
  { id: 'huegel', need: ['gebiet', 'huegel'], gold: 1000 },
  { id: 'sternwarte', need: ['flag', 'reno_sternwarte'], gold: 800, ansehen: 10 },
  { id: 'lampe', need: ['all', ['fund', 'linse'], ['flag', 'lamp_key'], ['flag', 'lamp_brenner']], gold: 600, herz: 4 },
  { id: 'bahnsteig', need: ['all', ['bahn'], ['flag', 'wm_henry']], gold: 500, herz: 5 },
  { id: 'fall3', need: ['fall', 'festkasse'], gold: 612 },
  { id: 'kleinstadt', need: ['all', ['stufe', 4], ['count', ['schule'], 1], ['bankb']], gold: 2000 },
  { id: 'stadtfest', need: ['all', ['stat', 'stadtfest', 1], ['flag', 'k2_finale']], gold: 1500, herz: 10 },
  { id: 'epilog', need: ['flag', 'k2_epilog'], gold: 500 },
];
const QT = id => K2T.Q[id] || {};
const k2on = () => (+G.S.flags.kapitel || 1) >= 2 && !!Q2[k2().i];
const k2cur = () => k2on() ? Q2[k2().i] : null;
const caseOf = qid => ({ fall1: 'zwerge', fall2: 'licht', fall3: 'festkasse' })[qid] || null;
const curCase = () => { const q = k2cur(); if (q) return caseOf(q.id); const h3 = k3h(); return h3 && h3.curCase ? h3.curCase() : null; };   // K3-P1
function k2goal(q) { const T = QT(q.id); return tx(q.id === 'bank' && !bankType() ? T.gAlt : T.g); }
// Wo/was je Aufgabe (eine klare Zeile; bei der Lampe je Teil mit Haken)
const HL = () => K2T.hilfe || {};
const linseN = () => Math.max(0, Math.min(2, ((G.S.flags.fundCut || {}).huegel || 0) - (k2().cut0 || 0)));
// 37-LAND: Land nur noch neben eigenem Land → Aufgaben nennen, welche Gebiete davor fehlen, und rechnen mit dem ganzen Weg
const landM = {}; const landWeg = id => { try { const S = G.S, k = S.ring + '|' + (S.gebiete || []).join() + '|' + S.flags.kapitel + '|' + S.flags.land31, m = landM[id]; if (m && m.S === S && m.k === k) return m.w; const w = window.GEBIET && GEBIET.pfad ? GEBIET.pfad(id) : null; landM[id] = { S, k, w }; return w; } catch (e) { return null; } };
const landDavor = id => { const w = landWeg(id); if (!w || w.ids.length < 2) return ''; const L0 = GEBIET.list(); return tx(K2T.misc.davor).replace('{n}', w.ids.slice(0, -1).map(i => (L0.find(a => a.id === i) || {}).name).join(', ')) + ' '; };
function k2wo(q) {
  const H = HL(), F = G.S.flags, K = k2(), id = q.id, x = k => tx(H[k] || '');
  if (id === 'postfach') return x('postfach'); if (id === 'bank') return bankType() ? x('bank') : x('bankAlt'); if (id === 'zins') return x('zins'); if (id === 'gruender') return x('gruender');
  if (id === 'gemeinde' || id === 'kleinstadt') return x('wachsen'); if (id === 'schule') return G.S.b.some(b => b.t === 'schule') ? x('wachsen') : x('schule');
  if (id === 'wache') return G.S.b.some(b => b.t === 'polizei') ? x('wache') : x('wacheBau'); if (caseOf(id)) return x('fall');
  if (id === 'huegel') return landDavor('huegel') + x('huegel'); if (id === 'sternwarte') return x('sternwarte');
  if (id === 'lampe') return [[window.FUND && FUND.has('linse'), x('linse').replace('{n}', window.FUND && FUND.has('linse') ? 2 : linseN())], [F.lamp_key, x('key')], [F.lamp_brenner, x('brenner')]].map(([ok, t2]) => (ok ? '✓ ' : '○ ') + t2).join(' · ');
  if (id === 'bahnsteig') return K.bahnNah ? x('bahnNacht') : x('bahnBau'); if (id === 'stadtfest') return G.S.stat.stadtfest ? x('festNacht') : x('fest'); if (id === 'epilog') return x('epilog');
  return '';
}
function k2hint(q) {
  const S0 = G.S, n = q.need, sto = k => tx(K2T.misc.stufe).replace('{p}', S0.people.length).replace('{P}', STUFE2[k].pop).replace('{a}', Math.round(S0.ansehen)).replace('{A}', STUFE2[k].ans);
  let pre = '';
  if (q.id === 'gemeinde') pre = sto(2); else if (q.id === 'schule') pre = sto(3); else if (q.id === 'kleinstadt') pre = sto(4);
  else if (q.id === 'huegel') { const a = window.GEBIET && GEBIET.AREAS && GEBIET.AREAS.find(x => x.id === 'huegel'); const w = landWeg('huegel'), c = w ? w.sum : a && a.cost; /* 37-LAND */ pre = a && S0.gold < c ? tx(K2T.misc.gold).replace('{n}', Math.ceil(c - S0.gold).toLocaleString(window.LANG === 'en' ? 'en' : 'de-AT')) : ''; }
  else if (caseOf(q.id)) pre = tx(K2T.tafel.spuren).replace('{n}', Object.keys(k2().spur[caseOf(q.id)] || {}).length);
  else if (n[0] === 'stat' || n[0] === 'pop') pre = progress(q).join(' / ');
  const wo = k2wo(q); return [pre, wo].filter(Boolean).join(' – ');
}
// ---------- Gebäude: Alter Bahnsteig (Deko) und Sternwarte (Hügel) – je 4 Stufen, Grundstück von Anfang an in Endgröße ----------
function k2defs() {
  const D = G.BDEF, mk = (k, d, lvs, au) => { if (D[k]) return; d.id = k; d.stufe = d.tier; d.house = 0; d.home = 0; d.appeal = d.fx.P; d.au = au; d.lg = [Math.round(au.reduce((s, e) => s + e[1], 0)), Math.max(...au.map(e => e[2]))];
    Object.defineProperties(d, { name: { get: () => t('s_b_' + k) }, desc: { get: () => t('s_d_' + k) }, unlock: { get: () => 0 }, locked: { get: () => false } });
    let prev = d; d.lvs = [d].concat(lvs.map((o, i) => { const e = Object.create(prev); Object.assign(e, o, { lv: i + 2, upCost: o.cost }); delete e.cost; e.cost = d.cost; e.house = 0; prev = e; return e; })); d.lv = 1; D[k] = d; };
  mk('bahnsteig', { w: 2, h: 1, cost: 350, tier: 0, cat: 'deco', decor: 1, fx: { P: 1.5, r: 3 } }, [{ cost: 250, fx: { P: 2, r: 4 } }, { cost: 400, fx: { P: 2.5, r: 5 } }, { cost: 650, fx: { P: 3, r: 6 } }], [['leben', 2, 3, 'bank'], ['laerm', -1, 1, 'treff']]);
  mk('sternwarte', { w: 3, h: 3, cost: 0, tier: 0, cat: 'special', decor: 1, fx: { P: 3, r: 5 } }, [{ cost: 900, fx: { P: 4, r: 6 } }, { cost: 1500, fx: { P: 5, r: 7 } }, { cost: 2400, fx: { P: 6, r: 8 } }], [['leben', 3, 5, 'bank'], ['gruen', 1, 3]]);
}
function k2menu() { const c = G.CATS.find(c => c.id === 'deco'); if (c && !c.items.includes('bahnsteig')) { c.items.push('bahnsteig'); if (!G.BORDER.includes('bahnsteig')) G.BORDER.push('bahnsteig'); } }
try { k2defs(); } catch (e) { console.warn('k2defs', e); }
// Zinssatz gewählt (Bank-Fenster von ui.js ruft SIM.setBankRate) → Aufgabe „Der richtige Zins“
if (window.SIM && SIM.setBankRate && !SIM.setBankRate._k2) { const o = SIM.setBankRate; SIM.setBankRate = function (r) { const v = o.apply(this, arguments); try { if (G.S && (+G.S.flags.kapitel || 1) >= 2) k2().bankSet = 1; } catch (e) { /* egal */ } return v; }; SIM.setBankRate._k2 = 1; }
const sternB = () => G.S.b.find(b => b.t === 'sternwarte');
const bCenter = b => { const d = SIM.DB(b); return [(b.x + d.w / 2) * 16, (b.y + d.h / 2) * 16]; };
function placeStern() {
  if (sternB() || !window.GEBIET || !GEBIET.has('huegel')) return sternB(); const a = GEBIET.AREAS.find(x => x.id === 'huegel'); if (!a) return null;
  const cand = []; for (let y = a.y0; y <= a.y1 - 2; y++) for (let x = a.x0; x <= a.x1 - 2; x++) cand.push([x, y]); const mx = (a.x0 + a.x1) / 2 - 1, my = a.y0 + 1; cand.sort((p, q) => Math.hypot(p[0] - mx, p[1] - my) - Math.hypot(q[0] - mx, q[1] - my));
  const g0 = G.S.gold, tst = window.ui && ui.toast, rot = SIM.rot; SIM.setRot(0); if (window.ui) ui.toast = () => { };
  try { for (const [x, y] of cand) if (SIM.canPlace('sternwarte', x, y) && G.place('sternwarte', x, y)) break; } catch (e) { console.warn('stern', e); } finally { if (window.ui) ui.toast = tst; SIM.setRot(rot); G.S.gold = g0; }
  const b = sternB(); if (b) { b.closed = G.S.flags.reno_sternwarte ? 0 : 1; b.v = G.S.flags.k2_finale ? 1 : 0; try { window.VIEW && VIEW.changed('b', b); } catch (e) { /* egal */ } } return b;
}
// ---------- Start: Brief im Rathaus-Postfach (auch alte Spielstände mit fertigem Kapitel 1, Freies Spiel ab Markt) ----------
function k2letter() { const F = G.S.flags; if (F.k2brief) return; const ch1 = !F.free && (st().done.markt || st().i >= quests.length) && F.kapEnd, free = F.free && G.S.stage >= 1; if (!ch1 && !free) return; if (window.ui && ui.open === 'kend') return;
  F.k2brief = 1; window.SND && SND.play('brief'); const B = K2T.brief; G.post.add({ kind: 'story', k2start: 1, who: whoOf(R).who, key: R, title: tx(B.subj), lines: B.lines.map(l => tx(l)), mood: 'nett' }); window.ui && ui.toast && ui.toast(tx(B.subj)); }
function k2begin(it) { const F = G.S.flags; if (it) it.done = 1; if ((+F.kapitel || 1) >= 2) return; F.kapitel = 2; k2(); window.SND && SND.jingle && SND.jingle('kapitel', 'aufgabe'); }
// ---------- Ablauf ----------
function k2intro(q) {
  const K = k2(), T = QT(q.id), F = G.S.flags; K.intro[q.id] = 1; K.qDay = G.S.day;
  if (q.id === 'zins') { K.rate0 = G.S.bankRate || null; K.bankSet0 = G.S.stat.bankSet || 0; }
  const qz = { quest: { id: q.id, title: tx(T.t), goal: k2goal(q) }, tbk: 'K2.' + q.id + '.intro' };   // 31-KARTE: Ziel-Zeile + Tagebuch
  if (q.id === 'gruender') return k2say(T.intro, { auto: 1, tbk: qz.tbk, choices: T.choices.map((c, i) => ({ id: 'm' + i, label: tx(c), run: () => { K.miloDay = G.S.day + (i ? 1 : 0); k2say([T.answers[i]]); } })) });
  if (q.id === 'fall2' && !K.almaPost) { K.almaPost = 1; const sp = K2T.FALL.licht.spuren[1]; G.post.add({ kind: 'story', k2spur: 'licht.alma', who: k2who('alma').who, key: 'alma', title: tx(sp.t).slice(0, 60) + ' …', lines: [tx(sp.t), tx(sp.t2)], mood: 'idee' }); }
  if (q.id === 'lampe') K.cut0 = (G.S.flags.fundCut || {}).huegel || 0;
  if (q.id === 'bahnsteig') k2menu();
  if (q.id === 'huegel') { const a = window.GEBIET && GEBIET.AREAS.find(x => x.id === 'huegel'); k2say(T.intro, Object.assign({ auto: 1, after: () => { const w = landWeg('huegel'); /* 37-LAND */ if (a && G.S.gold < (w ? w.sum : a.cost) && !K.quillHill) { K.quillHill = 1; k2say(T.quill, { auto: 1 }); window.ui && ui.toast && ui.toast(tx(T.tipp)); } } }, qz)); return; }
  if (T.intro) k2say(T.intro, Object.assign({ auto: 1 }, qz));
}
function k2done(q) {
  const K = k2(), T = QT(q.id), F = G.S.flags; K.done[q.id] = 1; K.i++; G.S.goals['k2_' + q.id] = 1;
  gold2(q.gold); if (q.ansehen) G.debug.fame(q.ansehen, 'quest'); if (q.herz) try { G.addHerz(q.herz); } catch (e) { /* egal */ }
  window.SND && SND.jingle && SND.jingle(K.i >= Q2.length ? 'kapitel' : 'aufgabe', 'aufgabe');
  window.ui && ui.toast && ui.toast(t('s_q_done', { q: tx(T.t) }) + (q.gold ? ' · ' + t('s_q_reward', { g: q.gold }) : '')); SIM.sfx('star');
  const after = () => { if (q.id === 'zins') window.ui && ui.toast && ui.toast(tx(T.tip)); if (q.id === 'wache') window.ui && ui.toast && ui.toast(tx(T.tip));
    if (q.id === 'bank') G.post.add({ kind: 'info', who: k2who('alma').who, key: 'alma', title: tx(K2T.letters.alma).slice(0, 60) + ' …', lines: [tx(K2T.letters.alma)] });
    if (q.id === 'gruender') window.ui && ui.toast && ui.toast('Milo: ' + tx(K2T.letters.milo));
    if (q.id === 'fall1') G.post.add({ kind: 'info', who: K2T.names.otto, key: 'otto', title: tx(K2T.FALL.zwerge.notiz).slice(0, 60) + ' …', lines: [tx(K2T.FALL.zwerge.notiz)] });
    if (q.id === 'epilog') setTimeout(k2End, 400); };
  const tbk = 'K2.' + q.id + '.outro';   // 31-KARTE
  if (q.id === 'kleinstadt') return k2say(T.outro, { auto: 1, tbk, choices: K2T.Q.kleinstadt.wappen.map((w, i) => ({ id: 'w' + i, label: tx(w), run: () => { F.wappen = i + 1; after(); } })) });
  if (q.id === 'postfach' || q.id === 'epilog' || !T.outro) { if (T.outro) k2say(T.outro, { auto: 1, tbk, after }); else after(); } else k2say(T.outro, { auto: 1, tbk, after });
  G.emit('event', { type: 'questDone', q: { id: 'k2_' + q.id } });
}
function k2update() {
  const q = k2cur(); if (!q) return; const K = k2();
  if (!K.intro[q.id]) { if (!I.showing && !queue.length && !uiBusy()) k2intro(q); return; }
  if (I.showing || queue.length) return;
  const [a, b] = progress(q); if (a >= b) k2done(q);
}
function k2slow() {
  if (!window.K2TXT) return; const F = G.S.flags, S0 = G.S; k2letter(); if ((+F.kapitel || 1) < 2) return; const K = k2(), q = k2cur();
  if (window.GEBIET && GEBIET.has && GEBIET.has('huegel') && !sternB()) placeStern();
  if (K.done.lampe || (q && Q2.indexOf(q) >= Q2.findIndex(x => x.id === 'bahnsteig'))) k2menu();
  if (q && q.id === 'gruender' && K.miloDay != null && S0.day >= K.miloDay && !K.founded) { K.founded = 1; S0.stat.founderLoans = (S0.stat.founderLoans || 0) + 1; const m = main('milo'); if (m) { m.geld = (m.geld || 0) + (window.WOHL ? WOHL.betrag(120) : 120); m.glow = 3; }   /* WOHL */ }
  if (q && q.id === 'kleinstadt' && S0.people.length >= 100 && !K.hugo && !I.showing && !uiBusy()) { K.hugo = 1; k2say(QT('kleinstadt').hugo, { auto: 1 }); }
  if (q && caseOf(q.id) && K.intro[q.id] && !K.tafelHint && !I.showing && !queue.length && !uiBusy()) { K.tafelHint = 1; k2say([{ who: R, mood: 'idee', lines: [K2T.tafel.hint] }], { auto: 1 }); }
  try { baumTick(); } catch (e) { /* egal */ }
  if (q && K.intro[q.id]) k2stall(q);
  if (q && q.id === 'bahnsteig') k2bahnNight();
  if (q && q.id === 'stadtfest') k2festTick();
  if (K.done.stadtfest) { const b = sternB(); if (b && !(b.v & 1)) { b.v = 1; try { VIEW.changed('b', b); } catch (e) { /* egal */ } } }
}
G.on('event', e => { if (!G.S || (+G.S.flags.kapitel || 1) < 2) return; const K = k2(), q = k2cur();
  if (e.type === 'founded') { K.founded = 1; G.S.stat.founderLoans = (G.S.stat.founderLoans || 0) + 1; }
  if (e.type === 'built' && e.b && e.b.t === 'bahnsteig') { const bs = G.S.b.find(b => b.t === 'bushalt'); if (bs && Math.abs(e.b.x - bs.x) + Math.abs(e.b.y - bs.y) <= 6) K.bahnNah = 1; else if (q && q.id === 'bahnsteig') ui.toast && ui.toast(tx(QT('bahnsteig').nah)); }
  if (e.type === 'gebiet' && e.id === 'huegel') setTimeout(() => { const b = placeStern(); if (b && window.REGIE && REGIE.enabled) { const [x, y] = bCenter(b); REGIE.request('k2huegel', () => [['camTo', x, y, Math.min(6, Math.max(G.cine.get().z + 1, 4)), 2.2], ['text', QT('huegel').kauf, 4], ['back', 1.6]], {}); } }, 4200);
});
// Quills erster Monatsbericht (nach der Bank)
function k2month() { if (!window.K2TXT || (+G.S.flags.kapitel || 1) < 2) return; const K = k2(); if (!K.done.bank || K.quillBrief) return; K.quillBrief = 1;
  const sp = String(Math.round(G.S.people.reduce((a, p) => a + Math.max(0, p.geld || 0), 0))).replace(/\B(?=(\d{3})+(?!\d))/g, window.LANG === 'en' ? ',' : '.'), kr = (G.S.stat.founderLoans || 0) + (G.S.stat.kredit || 0);
  G.post.add({ kind: 'info', who: K2T.names.quill, key: 'quill', title: tx(K2T.letters.quill).replace('{s}', sp).replace('{k}', kr).slice(0, 60) + ' …', lines: [tx(K2T.letters.quill).replace('{s}', sp).replace('{k}', kr)] }); }
// ---------- Ziel-Hilfen: goldene Funkel-Marken über den Orten, Hinfahren-Knöpfe in „Ziele“, Rosies Tipp nach 2 Tagen ohne Fortschritt ----------
const bOfT = t => G.S.b.find(b => b.t === t && !b.closed) || G.S.b.find(b => b.t === t);
const miloShopB = () => { const mi = main('milo'), mj = mi && mi.job && SIM.bOf(mi.job); if (mj) return mj; return G.S.b.find(b => ['shops', 'food'].includes((G.BDEF[b.t] || {}).cat) && !b.closed) || null; };
const hillTree = () => { try { const sb = sternB(), c = sb ? bCenter(sb).map(v => v / 16) : null; let best = null, bd = 1e9; for (const o of SIM.objs || []) { if (!o || !['pine', 'dead', 'rock', 'bush'].includes(o.kind)) continue; const a = GEBIET.areaAt(o.x, o.y); if (!a || a.id !== 'huegel') continue; const d = c ? Math.hypot(o.x - c[0], o.y - c[1]) : 0; if (d < bd) { bd = d; best = o; } } return best ? [best.x * 16 + 8, best.y * 16 + 8] : null; } catch (e) { return null; } };
const hillWood = () => { const a = window.GEBIET && GEBIET.AREAS && GEBIET.AREAS.find(x => x.id === 'huegel'); if (!a) return null; const sb = sternB(), c = sb ? bCenter(sb) : null; let sx = 0, sy = 0, n = 0; for (const o of SIM.objs || []) { if (!['pine', 'dead', 'bush'].includes(o.kind)) continue; const ar = GEBIET.areaAt(o.x, o.y); if (!ar || ar.id !== 'huegel') continue; sx += o.x; sy += o.y; n++; } return n ? [sx / n * 16 + 8, sy / n * 16 + 8] : c || [(a.x0 + a.x1) / 2 * 16, (a.y0 + a.y1) / 2 * 16]; };
const hillSign = () => { const a = window.GEBIET && GEBIET.list && GEBIET.list().find(x => x.id === 'huegel'); return a && a.sign ? [a.sign[0] * 16 + 8, a.sign[1] * 16 + 8] : null; };
const camTo = p => { if (!p) return; try { window.ui && ui.close && ui.close(); } catch (e) { /* egal */ } try { G.focus(p[0], p[1]); } catch (e) { /* egal */ } };
const tapB = b => { if (!b) return; camTo(bCenter(b)); setTimeout(() => { try { if (!STORY.tapBuilding(b)) ui.binfo && ui.binfo(b); } catch (e) { /* egal */ } }, 80); };
const pickBuild = t => { try { ui.close(); setTimeout(() => ui._bm && ui._bm.pickTool ? ui._bm.pickTool(t) : ui.tool && ui.tool(t), 40); } catch (e) { /* egal */ } };
// je Aufgabe: Orte (für Funkeln + Hinfahren): { k: Name-Schlüssel, p: Position, b: Gebäude, run, build }
function zielOrte(q) {
  if (q.k3) return k3h().orte(q);   // K3-P1
  const F = G.S.flags, K = k2(), id = q.id, o = [], add = (k, p, run) => { if (p) o.push({ k, p, run }); }, addB = (k, b) => { if (b) add(k, bCenter(b), () => tapB(b)); };
  if (id === 'zins' && bankB()) addB('bank', bankB());
  if (id === 'gruender' && main('milo')) { const m = main('milo'), b = SIM.bOf(m.job || m.home), drau = m.st !== 'in' && m.st !== 'away'; if (drau || b) add('milo', drau ? [m.x, m.y - 14] : bCenter(b), () => { const d = m.st !== 'in' && m.st !== 'away'; camTo(d ? [m.x, m.y] : bCenter(SIM.bOf(m.loc) || b)); setTimeout(() => { try { STORY.openFile(m); } catch (e) { /* egal */ } }, 80); }); }   /* 48: Stern „Milo“ öffnet Milo – nicht den Laden, in dem er gerade arbeitet */
  if (id === 'wache') addB('polizei', bOfT('polizei'));
  if (id === 'huegel') add('huegel', hillSign(), () => { camTo(hillSign()); try { GEBIET.offer && GEBIET.offer('huegel'); } catch (e) { /* egal */ } });
  if (id === 'sternwarte' || id === 'epilog') addB('stern', sternB());
  if (id === 'lampe') { if (!(window.FUND && FUND.has('linse'))) { const hw = hillWood(); add('huegel', hw, () => { const px = hw[0] / 16, py = hw[1] / 16; let t = null, bd = 1e9; for (const o of SIM.objs || []) { if (!['pine', 'dead', 'bush'].includes(o.kind) || o.bs || !SIM.unlocked(o.x, o.y)) continue; const d = Math.hypot(o.x - px, o.y - py); if (d < bd) { bd = d; t = o; } } if (t && bd < 12 && SIM.fell && (window.TIPP && TIPP.fellO ? TIPP.fellO(t) : SIM.fell(t))) { camTo([t.x * 16 + 8, t.y * 16 + 8]); return; } camTo(hw); window.ui && ui.toast && ui.toast(tx(HL().baum)); }); /* Stern antippen = nächsten Baum im Hügel-Wald fällen */ }   // nur ein dezentes Funkeln über dem Hügel-Wald
    if (!F.lamp_key) addB('rathaus', bOfT('rathaus')); if (!F.lamp_brenner) { const sb = miloShopB(); if (sb) addB('laden', sb); else if (F.lamp_key) addB('rathaus', bOfT('rathaus')); } }
  if (id === 'bahnsteig') { if (!K.bahnNah) add('bus', bOfT('bushalt') && bCenter(bOfT('bushalt')), () => { camTo(bCenter(bOfT('bushalt'))); pickBuild('bahnsteig'); }); else { const bb = bahnB(); if (bb) add('bahnZeit', bCenter(bb), () => { camTo(bCenter(bb)); const h = G.S.time * 24; if (!(h >= 21.66 || h < 2.5)) { try { G.setSpeed(3); } catch (e) { /* egal */ } k2().bahnFast = 1; window.ui && ui.toast && ui.toast(tx(HL().bahnFast)); } }); } }
  if (id === 'stadtfest' && !G.S.stat.stadtfest) add('rathaus', bOfT('rathaus') && bCenter(bOfT('rathaus')), () => { camTo(bCenter(bOfT('rathaus'))); setTimeout(festSheet, 80); });
  if (id === 'stadtfest' && G.S.stat.stadtfest) addB('stern', sternB());
  return o;
}
let ziele = [], zielCss = 0;
function fingerUrl() { const c = document.createElement('canvas'), M = ['...kk.....', '..kwwk....', '..kwwk....', '..kwwkkk..', '..kwwwwwkk', 'kkkwwwwwwk', 'kwkwwwwwwk', 'kwwwwwwwwk', '.kwwwwwwk.', '..kkkkkk..'], pal = { k: '#3a2412', w: '#fff6dc' }; c.width = c.height = 30; const x = c.getContext('2d'); M.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i * 3, j * 3, 3, 3); } })); return c.toDataURL(); }
function zielIco() { const c = document.createElement('canvas'), M = ['.....y.....', '....yly....', '.y..yly..y.', '..yyylyyy..', '..ylllllY..', 'yyllwwwllyy', '..ylllllY..', '..yyylyyy..', '.y..yly..y.', '....yly....', '.....y.....'], pal = { y: '#c9872a', Y: '#a8641a', l: '#ffd23c', w: '#fffbd0' };
  c.width = c.height = 33; const x = c.getContext('2d'); M.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i * 3, j * 3, 3, 3); } })); return c; }
function zielDo() {
  if (!G.S || !window.K2TXT) return; const q = k2cur() || (k3h() && k3h().cur()) /* K3-P1 */, hide = !q || (q.k3 ? curCase() : caseOf(q.id)) || !!(window.REGIE && REGIE.busy) || I.showing || !!(window.ui && ui.open) || !!(G.ghost || G.tool) || !!document.getElementById('sfb-panel') || !!document.querySelector('.fd-card') || !(q.k3 ? k3h().introDone(q) : k2().intro[q.id]);
  const want = hide ? [] : zielOrte(q); { const K = k2(), hideB = !G.S || !!(window.REGIE && REGIE.busy) || I.showing || !!(window.ui && ui.open) || !!(G.ghost || G.tool) || !!document.getElementById('sfb-panel'); if (K.baum === 1 && !hideB && K.baumP) { const p = [K.baumP[0] * 16 + 8, K.baumP[1] * 16 - 30]; /* über der Krone, Baum bleibt antippbar */ want.unshift({ k: 'baum', p, finger: 1, run: () => { const o = (SIM.objs || []).find(o => o.n === K.baumN); if (o && SIM.fell && (window.TIPP && TIPP.fellO ? TIPP.fellO(o) : SIM.fell(o))) return; camTo(p); window.ui && ui.toast && ui.toast(tx(HL().fHilf)); } }); } }
  if (!zielCss) { zielCss = 1; const st5 = document.createElement('style'); st5.textContent = '.k2-ziel{position:fixed;z-index:6;width:40px;height:40px;margin:-46px 0 0 -20px;padding:0;border:0;background:none;cursor:pointer;animation:k2z 1.1s ease-in-out infinite}.k2-ziel canvas{width:33px;height:33px;image-rendering:pixelated;filter:drop-shadow(0 0 4px #ffd23c) drop-shadow(0 2px 0 #3a2412aa)}@keyframes k2z{50%{transform:translateY(-4px) scale(1.12);filter:brightness(1.25)}}.k2-ziel.fing::after{content:"";position:absolute;left:26px;top:30px;width:30px;height:30px;background:url(' + fingerUrl() + ') no-repeat center/contain;image-rendering:pixelated;pointer-events:none;transform:rotate(180deg);animation:k2f 1s ease-in-out infinite}@keyframes k2f{50%{transform:rotate(180deg) translate(4px,-6px)}}'; document.head.appendChild(st5); }
  while (ziele.length > want.length) ziele.pop().remove();
  while (ziele.length < want.length) { const b = document.createElement('button'); b.className = 'k2-ziel'; b.type = 'button'; b.appendChild(zielIco()); b.addEventListener('pointerdown', e => e.stopPropagation()); b.onclick = e => { e.stopPropagation(); b._run && b._run(); }; document.body.appendChild(b); ziele.push(b); }
  const pts = [], occ = [...document.querySelectorAll('.rp-h')].filter(e => e.style.display !== 'none').map(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });   // PCKONTEXT: Schadens-Schilder (reparatur.js) belegen ihren Platz
  want.forEach((z, i) => { const b = ziele[i]; b._run = z.run; b._wp = z.p; /* PFEIL */ b.classList.toggle('fing', !!z.finger); b.title = z.title || tx(HL().zur[z.k] || ''); let xy = null; try { xy = G.clientOf(z.p[0], z.p[1], 0); } catch (e) { /* egal */ } if (!xy) { b.style.display = 'none'; return; }
    let [x, y] = xy; for (let k = 0; k < 4; k++) { const o = pts.find(p => Math.abs(p[0] - x) < 42 && Math.abs(p[1] - y) < 42); if (!o) break; x = o[0] + 44; } for (let k = 0; k < 3; k++) { const o = occ.find(p => Math.abs(p[0] - x) < 40 && Math.abs(p[1] - (y - 26)) < 44); if (!o) break; x = o[0] + 46; } /* PCKONTEXT: Ziel-Zeichen neben das Schild, nicht darüber */ pts.push([x, y]); b.style.display = ''; b.style.left = Math.round(x) + 'px'; b.style.top = Math.round(y) + 'px'; });
}
// Hinfahren-/Abkürzungs-Knöpfe im Fenster „Ziele“ (ui.goals) für die Kapitel-2-Aufgabe
function goList(q) {
  if (q.k3) return k3h().goList(q);   // K3-P1
  const H = HL(), lab = (k, x) => tx(H[k]).replace('{x}', x || ''), o = zielOrte(q).map(z => ({ label: lab('hin', tx(H.zur[z.k] || '')), run: () => { ui.close(); z.run(); } })), id = q.id;
  if (id === 'postfach') o.push({ label: tx(H.post), run: () => ui.post && ui.post('post') });
  if (id === 'bank' && bankType() && !bankB()) o.push({ label: lab('bau', G.name ? G.name(bankType()) : bankType()), run: () => pickBuild(bankType()) });
  if (id === 'bank' && !bankType()) o.push({ label: tx(H.kasse), run: () => ui.geld ? ui.geld() : ui.finance('bal') });
  if (id === 'zins' || id === 'huegel') o.push({ label: tx(H.bankF), run: () => ui.bank && ui.bank() });
  if (id === 'gemeinde' || id === 'schule' || id === 'kleinstadt') { if (id === 'schule' && !G.S.b.some(b => b.t === 'schule')) o.push({ label: lab('bau', t('s_b_schule')), run: () => pickBuild('schule') }); o.push({ label: tx(H.wohnen), run: () => { ui.close(); setTimeout(() => ui.build && ui.build('living'), 40); } }); const bs = bOfT('bushalt'); if (bs) o.push({ label: lab('hin', tx(H.zur.bus)), run: () => { camTo(bCenter(bs)); setTimeout(() => ui.arrivals && ui.arrivals(), 80); } }); }
  if (id === 'wache' && !G.S.b.some(b => b.t === 'polizei')) o.push({ label: lab('bau', t('s_b_polizei')), run: () => pickBuild('polizei') });
  if (caseOf(id)) { const c = caseOf(id); o.push({ label: tx(H.tafel), run: () => tafel(c) }); const sp = FALLOF(c).spuren.find(x => x.wo !== 'post' && !((k2().spur[c] || {})[x.id])); const p = sp && spurPos(sp); if (p) o.push({ label: lab('hin', tx(H.zur.lupe)), run: () => camTo(p) }); }
  if (id === 'bahnsteig' && !k2().bahnNah) o.push({ label: lab('bau', t('s_b_bahnsteig')), run: () => pickBuild('bahnsteig') });
  if (id === 'stadtfest' && !G.S.stat.stadtfest) o.push({ label: tx(H.festP), run: () => festSheet() });
  return o;
}
const goWrap = setInterval(() => { if (!window.ui || typeof ui.goals !== 'function' || ui.goals._k2) return; const og = ui.goals; ui.goals = function () { const r = og.apply(this, arguments); try { const sh0 = document.getElementById('sheet'), bl = window.BRETT && BRETT.on ? BRETT.list : []; if (sh0) sh0.querySelectorAll('.kg-act.brett').forEach((el, i) => { const v = bl[i]; if (!v || v.type !== 'streife' || el.querySelector('.kgo-r')) return; const row = document.createElement('div'); row.className = 'kgo-r'; const b = document.createElement('button'); b.className = 'kgo'; b.type = 'button'; const cost = (G.BDEF.lamp || {}).cost || 20; b.textContent = (window.LANG === 'en' ? 'Build {b}' : '{b} bauen').replace('{b}', ui._bm && ui._bm.bName ? ui._bm.bName('lamp') : t('s_b_lamp')) + ' · ' + cost + '\u00a0G '; const i2 = document.createElement('i'); i2.textContent = '→'; b.appendChild(i2); b.onclick = ev => { ev.stopPropagation(); pickBuild('lamp'); }; row.appendChild(b); const em = [...el.children].find(c => c.tagName === 'EM'); el.insertBefore(row, em || null); if (em) row.appendChild(em); }); } catch (e) { /* egal */ } try { const q = window.K2TXT && (k2cur() || (k3h() && k3h().cur())) /* K3-P1 */; const sh = document.getElementById('sheet'), box = q && sh && sh.querySelector('.kg-act:not(.side):not(.brett)'); if (box) { const list = goList(q); if (list.length) { box.querySelectorAll('.kgo-r').forEach(e => e.remove()); const row = document.createElement('div'); row.className = 'kgo-r'; for (const a of list) { const b = document.createElement('button'); b.className = 'kgo'; b.type = 'button'; b.textContent = a.label + ' '; const i2 = document.createElement('i'); i2.textContent = '→'; b.appendChild(i2); b.onclick = ev => { ev.stopPropagation(); a.run(); }; row.appendChild(b); } const em = [...box.children].find(c => c.tagName === 'EM'); box.insertBefore(row, em || null); if (em) row.appendChild(em); const bd = sh.querySelector('.body'); if (bd && bd.scrollHeight > bd.clientHeight + 2) { const ol = sh.querySelector('ol.goals'); if (ol) { const h = ol.previousElementSibling; if (h && h.tagName === 'SMALL') h.remove(); ol.remove(); } } if (bd && bd.scrollHeight > bd.clientHeight + 2) sh.classList.add('kg-tight'); } } } catch (e) { console.warn('k2 go', e); } return r; }; ui.goals._k2 = 1; clearInterval(goWrap); }, 500);
// ---------- Mini-Mission „Baum fällen“: früh in Kapitel 2 (oder beim Laden, wenn noch nie ein Baum gefällt wurde) ----------
function baumTree() { const rh = bOfT('rathaus'); if (!rh) return null; const c = bCenter(rh).map(v => v / 16); let best = null, bd = 1e9; for (const o of SIM.objs || []) { if (!['pine', 'dead', 'bush'].includes(o.kind) || o.bs || !SIM.unlocked(o.x, o.y)) continue; const d = Math.hypot(o.x - c[0], o.y - c[1]); if (d < bd) { bd = d; best = o; } } return best; }
function baumTick() {
  const K = k2(), H = HL(); if (K.baum === 2) return;
  if (K.baum == null) { if ((G.S.stat.gefaellt || 0) > 0) { K.baum = 2; return; } if (!K.done.postfach || I.showing || queue.length || uiBusy()) return; const o = baumTree(); if (!o) { K.baum = 2; return; } K.baum = 1; K.baumN = o.n; K.baumP = [o.x, o.y]; k2say([{ who: R, mood: 'idee', lines: [H.fStart] }], { auto: 1 }); return; }
  if (K.baum === 1 && !(SIM.objs || []).some(o => o.n === K.baumN) && !((G.S.stat.gefaellt || 0) > 0)) { const o = baumTree(); if (o) { K.baumN = o.n; K.baumP = [o.x, o.y]; } else K.baum = 2; return; }   // POLISH: Ziel-Baum nur verschoben → neuer Ziel-Baum
  if (K.baum === 1 && !(SIM.objs || []).some(o => o.n === K.baumN)) { K.baum = 2; gold2(100); window.SND && SND.play('geld'); k2say([{ who: R, mood: 'lachen', lines: [H.fLob] }], { auto: 1 }); }
}
// 2 Spieltage ohne Fortschritt → Rosie gibt einen freundlichen Tipp (je Aufgabe einmal)
function k2stall(q) { const K = k2(), fp = JSON.stringify([q.id, progress(q), k2wo(q)]); if (K.fp !== fp) { K.fp = fp; K.fpDay = G.S.day + G.S.time; return; }
  K.tipp = K.tipp || {}; if (K.tipp[q.id] || G.S.day + G.S.time - (K.fpDay || 0) < 2 || I.showing || queue.length || uiBusy()) return; K.tipp[q.id] = 1; const wo = k2wo(q); if (wo) k2say([{ who: R, mood: 'idee', lines: [{ de: tx(HL().tipp) + wo, en: tx(HL().tipp) + wo }] }], { auto: 1 }); }
// ---------- Krimi-Fälle: Lupen in der Stadt (DOM über dem Spielbild), Fall-Tafel ----------
// PFEIL: Spur „hang“ (Fall 2) liegt am Anfang des Weges vom Dorf zum Hügel: Straßenfeld am Rand der bebauten Stadt, das dem Hügel am nächsten ist.
// Ohne Straße: freies Feld 2–4 Felder außerhalb, Richtung Hügel. Ohne Gebietskauf erreichbar. Platz bleibt gespeichert (K.hangP), damit die Lupe nicht wandert;
// wird er verbaut, sucht sie neu. Gefundene Spuren (K.spur) bleiben unberührt.
let hangT = 0, hangC = null;
function hangPos() {
  const now = performance.now(); if (hangC && now - hangT < 2000) return hangC; hangT = now; hangC = null;
  try {
    const a = window.GEBIET && GEBIET.AREAS && GEBIET.AREAS.find(x => x.id === 'huegel'); if (!a || !SIM.isRoad || !SIM.DB) return null;
    const K = k2(), T = a.sign || [(a.x0 + a.x1) / 2, a.y1], inH = (x, y) => x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1;
    const bs = G.S.b.filter(b => !inH(b.x, b.y)).map(b => { const d = SIM.DB(b); return [b.x, b.y, b.x + d.w - 1, b.y + d.h - 1]; }); if (!bs.length) return null;
    const inB = (x, y) => bs.some(r => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]), nah = (x, y, n) => bs.some(r => x >= r[0] - n && x <= r[2] + n && y >= r[1] - n && y <= r[3] + n);
    const dT = (x, y) => Math.hypot(x - T[0], y - T[1]), wasser = (x, y) => { try { return SIM.ter(x, y) === 2; } catch (e) { return false; } };
    const ok = (x, y) => !inB(x, y) && !inH(x, y) && (SIM.isRoad(x, y) || !wasser(x, y));
    let p = K.hangP; if (p && !(ok(p[0], p[1]) && (SIM.isRoad(p[0], p[1]) === !!p[2]))) p = null;
    if (!p) {
      let bd = 1e9; const x0 = Math.min(...bs.map(r => r[0])) - 3, x1 = Math.max(...bs.map(r => r[2])) + 3, y0 = Math.min(...bs.map(r => r[1])) - 3, y1 = Math.max(...bs.map(r => r[3])) + 3;
      for (let y = Math.max(0, y0); y <= y1; y++) for (let x = Math.max(0, x0); x <= x1; x++) { if (!SIM.isRoad(x, y) || inB(x, y) || inH(x, y) || !nah(x, y, 3)) continue; const d = dT(x, y); if (d < bd) { bd = d; p = [x, y, 1]; } }
      if (!p) {   // keine Straße: vom hügelnächsten Haus 2–4 Felder Richtung Hügel
        let r = null, rd = 1e9; for (const q of bs) { const d = dT((q[0] + q[2]) / 2, (q[1] + q[3]) / 2); if (d < rd) { rd = d; r = q; } }
        const cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2, L0 = Math.hypot(T[0] - cx, T[1] - cy) || 1, ux = (T[0] - cx) / L0, uy = (T[1] - cy) / L0; let erst = null;
        for (let s = 1; s < 14 && !p; s += 0.5) { const x = Math.round(cx + ux * s), y = Math.round(cy + uy * s); if (nah(x, y, 1) || !ok(x, y)) continue; erst = erst || [x, y, 0]; if (SIM.canWalk(x, y) || !nah(x, y, 4)) p = [x, y, 0]; }
        p = p || erst;
      }
      if (p) K.hangP = p;
    }
    if (p) hangC = [p[0] * 16 + 8, p[1] * 16 + 8];
  } catch (e) { /* egal */ }
  return hangC;
}
function spurPos(sp) {
  { const h3 = k3h(); if (h3 && h3.spurPos) { const r3 = h3.spurPos(sp); if (r3 !== undefined) return r3; } }   // K3-P1: Orte aus Kapitel 3 (null = noch nicht erreichbar)
  const rh = G.S.b.find(b => b.t === 'rathaus'), cen = b => b ? bCenter(b) : null, at = sp.at;
  if (sp.wo === 'person') { const p = main(sp.who); if (p && (p.st === 'out' || p.st === 'walk')) return [p.x, p.y - 4]; const b = p && SIM.bOf(p.loc || p.home); return cen(b) || (rh && [cen(rh)[0] + (sp.who === 'alma' ? 18 : -18), cen(rh)[1]]); }
  if (at === 'bushalt') return cen(G.S.b.find(b => b.t === 'bushalt'));
  if (at === 'milo') { const m = main('milo'), b = (m && SIM.bOf(m.job)) || G.S.b.find(b => b.t === 'gemischt') || G.S.b.find(b => b.t === 'kiosk'); return cen(b) || cen(rh); }
  if (at === 'hang') { const h = hangPos(); if (h) return h; const a = window.GEBIET && GEBIET.list && GEBIET.list().find(x => x.id === 'huegel'); return a && a.sign ? [a.sign[0] * 16 + 8, a.sign[1] * 16 + 8] : cen(rh); }   // PFEIL: Spur am Anfang des Weges zum Hügel (nah am Dorf), Gebietsschild nur noch Notlösung
  if (at === 'bank') return cen(bankB()) || (rh && [cen(rh)[0] + 20, cen(rh)[1] + 6]);
  if (rh) { const c = cen(rh); return at === 'rathaus2' ? [c[0] + 14, c[1] + 10] : [c[0] - 14, c[1] + 4]; } return null;
}
let lupen = [], lupeCss = 0;
function lupeIco() { const c = document.createElement('canvas'), M = ['....kkkk....', '..kkwwwwkk..', '.kwwccccwwk.', '.kwcllcccwk.', 'kwcllcccccwk', 'kwclcccccc wk', 'kwcccccccwk.', '.kwcccccwk..', '.kkwwwwwkk..', '...kkkkkyyk.', '.........kyyk', '..........kyk'], pal = { k: '#3a2412', w: '#c9973f', c: '#bfe6f0', l: '#ffffff', y: '#8a5228' };
  c.width = c.height = 13 * 3; const x = c.getContext('2d'); M.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i * 3, j * 3, 3, 3); } })); return c; }
function lupenTick() { requestAnimationFrame(lupenTick); try { zielDo(); } catch (e) { if (!zielDo.w) { zielDo.w = 1; console.warn('k2 ziel', e); } } try { lupenDo(); } catch (e) { if (!lupenTick.w) { lupenTick.w = 1; console.warn('k2 lupe', e); } } }
function lupenDo() {
  if (!G.S) return; const c = curCase(), K = c ? k2() : null, hide = !c || !!(window.REGIE && REGIE.busy) || I.showing || !!(window.ui && ui.open) || !!(G.ghost || G.tool) || !!document.getElementById('sfb-panel') || !!document.querySelector('.fd-card');
  const want = []; if (c && !hide) for (const sp of FALLOF(c).spuren) { if (sp.wo === 'post' || (K.spur[c] || {})[sp.id]) continue; const p = spurPos(sp); if (p) want.push([sp, p]); }
  if (!lupeCss) { lupeCss = 1; const s = document.createElement('style'); s.textContent = '.k2-lupe{position:fixed;z-index:6;width:44px;height:44px;margin:-44px 0 0 -22px;padding:0;border:0;background:none;cursor:pointer;animation:k2b 1.2s ease-in-out infinite}.k2-lupe canvas{width:39px;height:39px;image-rendering:pixelated;filter:drop-shadow(0 2px 0 #3a2412aa)}@keyframes k2b{50%{transform:translateY(-5px)}}'
    + '.k2-tafel .k2-tat{margin:2px 0 6px;padding:6px 8px;border-left:4px solid var(--wood,#8a5228);background:rgba(138,82,40,.10);border-radius:4px;font-size:.95em;line-height:1.3}'
    + '.k2-tafel .k2-sp{max-height:42vh;overflow:auto;display:flex;flex-direction:column;gap:6px;margin:4px 0 8px}.k2-tafel .k2-c{border:2px solid var(--wood,#8a5228);border-radius:8px;background:#fff6dc;padding:4px 8px;font-size:16px;line-height:1.15}.k2-tafel .k2-c b{display:block;font-weight:400;color:#7a4a10}.k2-tafel .k2-c.no{background:#e9d6aa;color:#8a6a40}'
    + '.k2-tafel .k2-q{margin:4px 0}.k2-tafel .k2-a{display:flex;flex-direction:column;gap:6px}.k2-tafel .k2-a button{min-height:40px;font-family:inherit;text-align:left}.k2-tafel .k2-a button[disabled]{opacity:.5}'
    + '#sheet.k2f{overflow:hidden}#sheet.k2f h2{margin-right:52px;line-height:1.12}#sheet.k2f .k2-ft{display:block;font-size:14px;opacity:.75}#sheet.k2f .body.k2-tafel{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;overflow:hidden!important}.k2-w{position:relative;flex:1 1 auto;min-height:0;display:flex}.k2-w>.k2-sp{flex:1 1 auto;min-width:0;max-height:none;margin:0;touch-action:pan-y;overscroll-behavior:contain;scrollbar-width:thin}.k2-w>.k2-sp>*{flex:none}.k2-w .k2-tat{margin:2px 0 0}.k2-r{flex:none}.k2-mehr{display:none}'
    + '.k2-w.mehr::after{content:"";position:absolute;left:0;right:0;bottom:0;height:34px;pointer-events:none;background:linear-gradient(rgba(246,230,189,0),#f3e0b2 85%)}.k2-w.mehr .k2-mehr{display:block;position:absolute;z-index:1;left:50%;bottom:-4px;width:52px;height:44px;margin-left:-26px;cursor:pointer}.k2-mehr::before{content:"";position:absolute;left:14px;bottom:6px;width:24px;height:18px;border-radius:9px;background:#8a5228;box-shadow:0 2px 0 #5a3010}.k2-mehr::after{content:"";position:absolute;left:20px;bottom:11px;border:6px solid transparent;border-top:8px solid #fff3d6;border-bottom:0}'
    + '@media (orientation:landscape) and (max-height:560px){#sheet.k2f .k2-ft{display:inline;margin-right:8px}#sheet.k2f .body.k2-tafel{display:grid;grid-template-columns:1.25fr 1fr;column-gap:10px;align-items:start}.k2-w{max-height:calc(100vh - 132px)}.k2-tafel .k2-q{margin:0 0 4px}.k2-tafel .k2-c{font-size:14px}.k2-fest .k2-st{grid-template-columns:repeat(3,1fr);max-height:52vh}}'
    + '.k2-fest .k2-st{max-height:46vh;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin:4px 0 8px}.k2-fest .k2-st button{min-height:52px;font-family:inherit;text-align:left;line-height:1.1}.k2-fest .k2-st button.on{outline:3px solid #6fd08a;background:#eaffdf}.k2-fest .k2-st small{display:block;font-size:13px;opacity:.75}';
    document.head.appendChild(s); }
  while (lupen.length > want.length) lupen.pop().remove();
  while (lupen.length < want.length) { const b = document.createElement('button'); b.className = 'k2-lupe'; b.setAttribute('aria-label', tx(K2T.misc.lupe)); b.appendChild(lupeIco()); b.addEventListener('pointerdown', e => e.stopPropagation()); b.onclick = () => spurTap(b._c, b._sp); document.body.appendChild(b); lupen.push(b); }
  const pts = [];   // Lupen nie übereinander: zu nahe rücken auseinander
  want.forEach(([sp, p], i) => { const b = lupen[i]; b._c = c; b._sp = sp; b._wp = p; /* PFEIL */ let xy = null; try { xy = G.clientOf(p[0], p[1], 0); } catch (e) { /* egal */ } if (!xy) { b.style.display = 'none'; return; }
    let [x, y] = xy; for (let k = 0; k < 4; k++) { const q = pts.find(o => Math.abs(o[0] - x) < 46 && Math.abs(o[1] - y) < 46); if (!q) break; x = q[0] + 48; } pts.push([x, y]);
    b.style.display = ''; b.style.left = Math.round(x) + 'px'; b.style.top = Math.round(y) + 'px'; });
}
requestAnimationFrame(lupenTick);
function spurFound(c, sp, quiet) { const K = k2(), m = K.spur[c] = K.spur[c] || {}; if (m[sp.id]) return; m[sp.id] = 1; window.SND && SND.play('aufgabe'); window.ui && ui.toast && ui.toast(tx(K2T.tafel.lupe).replace('{n}', tx(sp.n)));
  if (!quiet && Object.keys(m).length >= 3 && !K.fall[c]) setTimeout(() => k2say([{ who: 'otto', mood: 'idee', lines: [K2T.tafel.drei] }], { auto: 1, choices: [{ id: 'tafel', label: tx(K2T.tafel.zurTafel), run: () => setTimeout(() => tafel(c), 200) }, { id: 'later', label: t('s_ui_later'), run() { } }] }), 300); }
// jede Spur-Karte hat „Zur Fall-Tafel“ (Tafel öffnet nach dem Notieren der Spur)
const spurChoices = (c, sp) => { const o = { go: 0 }; return { o, after: () => { spurFound(c, sp, o.go); if (o.go) setTimeout(() => tafel(c), 250); }, choices: [{ id: 'tafel', label: tx(K2T.tafel.zurTafel), run: () => { o.go = 1; } }, { id: 'ok', label: tx(K2T.misc.weiter), run() { } }] }; };
function spurTap(c, sp) { if (!sp) return; if (!sp._film && sp.wo === 'ort' && window.SPURFILM && SPURFILM.has(sp.id) && SPURFILM.play(sp.id, tx(sp.n), () => { sp._film = 1; try { spurTap(c, sp); } finally { sp._film = 0; } })) return;   /* 27B-FILM: erst das Spuren-Filmchen, dann die Spur-Karte */ const lines = [sp.t].concat(sp.t2 ? [sp.t2] : []), ch = spurChoices(c, sp); if (sp.who) return k2say([{ who: sp.who, mood: 'idee', lines }], { after: ch.after, choices: ch.choices }); say({ who: tx(sp.n), portraitLook: null, spurBild: sp.id, lines: lines.map(l => tx(l)), mood: 'idee', after: ch.after, choices: ch.choices }); }
// ---------- Fall-Tafel immer erreichbar: Knopf links unter dem Postfach (nur bei laufendem Fall), Ziel-Zettel öffnet die Tafel ----------
let fallBtn = null;
function fallIco() { const c = document.createElement('canvas'), M = ['nnnnnnnnnnnnnn..', 'nsSsssSssssSsn..', 'nsrssssswwwssn..', 'nsssSssswNwSsn..', 'nSsssssswwwssn..', 'nsswwwsssssSsn..', 'nswNNwSsAAAAsn..', 'nswwwwsAaccaAn..', 'nsssssAccllcaA..', 'nsSsssAcllccaA..', 'nnnnnnAccccccA..', '......AaccccaAY.', '.......AAAAAAYYY', '.............YYY', '..............YY', '................'], pal = { n: '#8a5228', s: '#c99a5a', S: '#b4824a', w: '#fff6dc', N: '#5e3c22', r: '#e0303a', A: '#3a2412', a: '#c9973f', c: '#bfe6f0', l: '#ffffff', Y: '#6a4220' };
  c.width = c.height = 48; const x = c.getContext('2d'); M.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i * 3, j * 3, 3, 3); } })); return c; }
function fallBtnTick() {
  try {
    if (!window.K2TXT || !G.S) return; const c = curCase();
    if (!fallBtn) { if (!c) return; const st4 = document.createElement('style'); st4.textContent = '#k2fb{position:fixed;left:calc(env(safe-area-inset-left) + 12px);top:120px;z-index:6;width:50px;height:50px;min-height:0;padding:0;border-radius:12px;border:3px solid var(--wood,#8a5228);background:var(--pap,#f7e8c4);box-shadow:0 0 0 2px var(--woodD,#5a3010),inset 0 -4px 0 var(--papD,#e3c98f),0 4px 0 2px rgba(45,22,6,.45);display:flex;align-items:center;justify-content:center}#k2fb canvas{width:36px;height:36px;image-rendering:pixelated;pointer-events:none}#k2fb b{position:absolute;right:-8px;bottom:-8px;min-width:30px;padding:0 3px;font:400 14px/18px Jx,Px,monospace;background:#c8342c;color:#fff6dc;border:2px solid #5a1a10;border-radius:9px;pointer-events:none}#k2fb:active{transform:translateY(3px) scale(.94)}';
      document.head.appendChild(st4); fallBtn = document.createElement('button'); fallBtn.id = 'k2fb'; fallBtn.type = 'button'; fallBtn.appendChild(fallIco()); fallBtn.appendChild(document.createElement('b')); fallBtn.addEventListener('pointerdown', e => e.stopPropagation()); fallBtn.onclick = e => { e.stopPropagation(); const cc = curCase(); if (cc) tafel(cc); }; document.body.appendChild(fallBtn); }
    const busyB = !c || !!I.showing || (!(window.LRKEEP && LRKEEP()) && !!(window.ui && ui.open)) ||   // 28-LINKS
      !!(window.REGIE && REGIE.busy) || !!(G.ghost || G.tool) || !!document.getElementById('sfb-panel') || document.body.classList.contains('kregie');
    fallBtn.hidden = busyB; if (busyB) return; fallBtn.title = fallBtn.ariaLabel = tx(K2T.tafel.title);
    fallBtn.querySelector('b').textContent = Object.keys(k2().spur[c] || {}).length + '/3';
    if (window.LRAIL) { LRAIL.tick(); return; }   // FEST: Fall-Tafel steht auf festem Platz unter Lupe/Glocke (finder.js LRAIL), verschiebt die Lupe nicht mehr
    const now = performance.now(); if (now - (fallBtnTick.t || 0) < 900 && fallBtn.style.top) return; fallBtnTick.t = now;
    // freie Lücke in der linken Spalte, direkt unter dem Postfach-Knopf (weicht Lupe/Zeitung usw. aus)
    const pc = document.getElementById('kpost'), go = document.getElementById('goal'), ref = pc && !pc.hidden && pc.getBoundingClientRect().height ? pc : go && !go.hidden ? go : null;
    let top = ref ? ref.getBoundingClientRect().bottom + 10 : 110; const skip = e => e === fallBtn || fallBtn.contains(e) || (e.closest && e.closest('#fi-btn,#mo-gzb,#nw-bell')) || e.id === 'game' || e.tagName === 'CANVAS' || e === document.body || e === document.documentElement;
    const iv = []; for (let y = top - 6; y < innerHeight - 56; y += 6) for (const xx of [20, 50]) { const hit = document.elementsFromPoint(xx, y).find(e => !skip(e) && e.getBoundingClientRect().height < 140 && getComputedStyle(e).pointerEvents !== 'none' && !(e.closest && e.closest('#toasts,#banner,#rot,.k2-lupe'))); if (hit) { const r = hit.getBoundingClientRect(); iv.push([r.top, r.bottom]); y = Math.max(y, r.bottom - 4); break; } }
    for (let k = 0; k < 30; k++) { const cc2 = iv.find(([a, b2]) => a < top + 58 && b2 > top - 8); if (!cc2) break; top = cc2[1] + 10; }
    fallBtn.style.top = Math.round(Math.min(top, innerHeight - 60)) + 'px';
  } catch (e) { /* egal */ }
}
setInterval(fallBtnTick, 300);
// Ziel-Zettel oben: bei Fall-Aufgaben öffnet er direkt die Tafel
addEventListener('click', e => { try { const g = e.target && e.target.closest && e.target.closest('#goal'); if (!g || !window.K2TXT || !G.S) return; const c = curCase(); if (!c) return; e.stopImmediatePropagation(); e.preventDefault(); tafel(c); } catch (er) { /* egal */ } }, true);
function tafel(c) {
  c = c || curCase() || Object.keys(k2().spur).pop(); const Fa = FALLOF(c); if (!Fa || !window.ui || !ui._sheet) return; const K = k2(), m = K.spur[c] || {}, n = Object.keys(m).length, solved = !!K.fall[c], esc2 = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  let h = '<h2><small class="k2-ft">' + esc2(tx(K2T.tafel.title)) + '</small>' + esc2(tx(Fa.title)) + '</h2><div class="body k2-tafel"><div class="k2-w"><div class="k2-sp">' + (Fa.tat ? '<p class="k2-tat">' + esc2(tx(Fa.tat)) + '</p>' : '') + '<small class="mut">' + esc2(tx(K2T.tafel.spuren).replace('{n}', n)) + '</small>';   /* 35-KAP: Tat und Spuren sind die eine Liste, die scrollt; Frage und Antworten stehen fest darunter */
  for (const sp of Fa.spuren) h += m[sp.id] ? '<div class="k2-c"><b>' + esc2(tx(sp.n)) + '</b>' + esc2(tx(sp.t)) + '</div>' : '<div class="k2-c no"><b>???</b>' + esc2(tx(K2T.tafel.offen)) + '</div>';
  h += '</div><i class="k2-mehr"></i></div><div class="k2-r"><div class="k2-q"><b>' + esc2(tx(Fa.frage)) + '</b>' + (n < 3 && !solved ? ' <small class="mut">' + esc2(tx(K2T.tafel.zu)) + '</small>' : '') + '</div><div class="k2-a">' + (solved ? '<p>' + esc2(tx(K2T.tafel.geloest)) + '</p>' : Fa.antw.map((a, i) => '<button class="ghost" data-k2a="' + i + '"' + (n < 3 ? ' disabled' : '') + '>' + esc2(tx(a.t)) + '</button>').join('')) + '</div>' + (solved ? '<div class="row"><button class="pri" id="k2tz">' + esc2(tx(K2T.tafel.close)) + '</button></div>' : '') /* 35-KAP: sonst reicht das ✕ */ + '</div></div>';
  ui._sheet('k2fall', h, null, 'kfit k2f');
  { const sp = document.querySelector('#sheet .k2-sp'); if (sp) { const zeig = () => sp.parentNode.classList.toggle('mehr', sp.scrollTop + sp.clientHeight < sp.scrollHeight - 4); sp.addEventListener('scroll', zeig, { passive: true }); zeig(); requestAnimationFrame(zeig); setTimeout(zeig, 300); sp.parentNode.querySelector('.k2-mehr').onclick = () => sp.scrollBy({ top: sp.clientHeight * 0.8, behavior: 'smooth' }); } }   /* 35-KAP: Pfeil unten, solange es weitergeht */
  const z = document.getElementById('k2tz'); if (z) z.onclick = () => ui.close();
  document.querySelectorAll('#sheet [data-k2a]').forEach(bt => { bt.onclick = () => { const a = Fa.antw[+bt.dataset.k2a]; ui.close(); if (!a.ok) { K.wrong = K.wrong || {}; K.wrong[c] = (K.wrong[c] || 0) + 1; k2say([a.r]); return; } solveCase(c); }; });
}
function solveCase(c) {
  const K = k2(), Fa = FALLOF(c); window.SND && SND.play('aufgabe');
  if (!K2T.FALL[c] && k3h()) return k3h().solve(c);   // K3-P1
  if (c === 'zwerge') return k2say(Fa.loesung, { szene: 1, tbk: 'K2F.zwerge.loesung', choices: Fa.wahl.map((w, i) => ({ id: 'z' + i, label: tx(w), run: () => { if (i) { try { G.addHerz(3); } catch (e) { /* egal */ } G.S.flags.zwergWache = 1; } else G.debug.fame(3, 'fall'); window.ui && ui.toast && ui.toast(tx(i ? K2T.misc.zwergB : K2T.misc.zwergA)); K.fall[c] = 1; } })) });
  if (c === 'licht') return k2say(Fa.loesung.concat(QT('fall2').scene), { szene: 1, tbk: ['K2F.licht.loesung', 'K2.fall2.scene'], after: () => { G.S.flags.stern_key = 1; K.fall[c] = 1; } });
  if (c === 'festkasse') return k2say(QT('fall3').loesung, { szene: 1, tbk: 'K2.fall3.loesung', after: () => { K.festkasse = 612; K.fall[c] = 1; } });
}
// ---------- Sternwarte, Lampe, Bahnsteig, Fest, Finale ----------
function sternReno(b) {
  const g = 600; if (G.S.gold < g) { window.ui && ui.toast && ui.toast(t('s_no_geldX', { g: Math.ceil(g - G.S.gold) })); return; }
  G.S.gold -= g; const Ld = G.S.ledger; Ld.today.s_l_bau = (Ld.today.s_l_bau || 0) - g; Ld.month.s_l_bau = (Ld.month.s_l_bau || 0) - g;
  b.closed = 0; try { VIEW.changed('b', b); } catch (e) { /* egal */ } const [x, y] = bCenter(b), burst = n => { for (let i = 0; i < n; i++) SIM.addP('spark', x + (Math.random() - 0.5) * 60, y + (Math.random() - 0.5) * 40, { z: 6 + Math.random() * 50, vx: (Math.random() - 0.5) * 70, vz: 20 + Math.random() * 50, life: 1.1, col: ['#ffd27a', '#ffefc2', '#ffffff', '#a6f0a0'][i % 4] }); };
  const turm = () => sternTurm();
  if (window.REGIE && REGIE.enabled && REGIE.play([['camTo', x, y - 8, Math.min(6, Math.max(G.cine.get().z + 1.5, 4)), 1.4], ['sfx', 'bauen'], ['call', () => burst(30)], ['wait', 0.5], ['sfx', 'aufwerten'], ['call', () => burst(40)], ['text', QT('sternwarte').reno, 4], ['back', 1.4]], { done: () => setTimeout(turm, 300) })) return;
  burst(40); window.ui && ui.toast && ui.toast(tx(QT('sternwarte').reno)); turm();
}
function sternTurm() {
  const K = k2(), T = QT('sternwarte'), seen = K.seen; const left = T.dinge.map((d, i) => i).filter(i => !seen['d' + i]);
  if (!left.length) { G.S.flags.reno_sternwarte = 1; return; }
  say({ who: tx(K2T.names.info), portraitLook: null, spurBild: 'turm', lines: [tx(T.turm)], mood: 'idee', choices: left.map(i => ({ id: 'd' + i, label: tx(T.dinge[i][0]), run: () => { seen['d' + i] = 1; say({ who: tx(T.dinge[i][0]), portraitLook: null, spurBild: ['fernrohr', 'lampe', 'kassette'][i], lines: [tx(T.dinge[i][1])], mood: 'idee', after: () => setTimeout(sternTurm, 200) }); } })) });
}
function beam(from, to, n, col) { for (let i = 0; i < (n || 46); i++) { const k = Math.random(); SIM.addP('spark', from[0] + (to[0] - from[0]) * k + (Math.random() - 0.5) * 9, from[1] + (to[1] - from[1]) * k + (Math.random() - 0.5) * 7, { z: 22 * (1 - k) + 6 + (Math.random() - 0.5) * 5, vx: 0, vz: 2, g: 0, life: 1.6 + Math.random() * 1.2, col: col || (i % 3 ? '#ffe9a0' : '#fffbe6') }); } }
const bahnB = () => { const bs = G.S.b.find(b => b.t === 'bushalt'); return G.S.b.filter(b => b.t === 'bahnsteig').sort((a, b) => bs ? (Math.abs(a.x - bs.x) + Math.abs(a.y - bs.y)) - (Math.abs(b.x - bs.x) + Math.abs(b.y - bs.y)) : 0)[0] || bs; };
function k2bahnNight() {
  const K = k2(), F = G.S.flags, h = G.S.time * 24; if (LAUF.wm && !I.showing && !queue.length && !(window.REGIE && (REGIE.busy || REGIE.pending)) && performance.now() - LAUF.t > 70000) LAUF.wm = 0;   /* 35-KAP: Szene kam nicht zustande → neu versuchen */
  if (!K.bahnNah || F.wm_henry || LAUF.wm) return; if (!(h >= 21.66 || h < 2.5)) return; if (K.bahnFast) { K.bahnFast = 0; try { G.setSpeed(1); } catch (e) { /* egal */ } } if (I.showing || queue.length || uiBusy()) return;
  const b = bahnB(); if (!b) return; const [x, y] = bCenter(b), T = QT('bahnsteig'); LAUF.wm = 1; LAUF.t = performance.now();
  const talk = () => k2say(T.wilma, { auto: 1, szene: 1, tbk: 'K2.bahnsteig.wilma', choices: T.choices.map((c, i) => ({ id: 'w' + i, label: tx(c), run: () => k2say([T.answers[i]].concat(T.riss), { auto: 1, after: () => { F.wm_henry = 1; LAUF.wm = 0; } }) })) });
  try { const fw = I.freiNahe ? I.freiNahe(x, y) : [x, y]; G.wilmaAt(fw[0], fw[1] - 4, 90); } catch (e) { /* egal */ }   // nie im Bahnsteig-Gebäude
  if (window.REGIE && REGIE.enabled) { if (!REGIE.request('k2wilma', () => [['music', 'musik_spuk'], ['camTo', x, y - 6, Math.min(6, Math.max(G.cine.get().z + 1.5, 4)), 2.4], ['sfx', 'geist'], ['wait', 1.4], ['back', 1.6]], { done: talk })) talk(); setTimeout(() => { if (!F.wm_henry && !REGIE.busy && !REGIE.pending && !I.showing) LAUF.wm = 0; }, 70000); }
  else talk();
}
function festSheet() {
  const K = k2(), T = QT('stadtfest'), sel = K.festSel = K.festSel || [], kasse = G.S.stat.stadtfest ? 0 : (K.festkasse || 0) /* K3-P1: die gefundene Festkasse gilt nur fürs erste Fest */, cost = Math.max(0, (G.S.stat.stadtfest ? Math.round(2000 * (window.FREIZIEL ? FREIZIEL.faktor() : 1)) /* 33-ZIEL: Fest-Rabatt */ : 1500) /* K3-P7: ab der zweiten Lantern Night 2.000 G (Drehbuch, Zieltext Aufgabe 18) */ - kasse), esc2 = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  let h = '<h2>' + esc2(tx(T.sheet)) + '</h2><div class="body k2-fest"><small class="mut">' + esc2(tx(T.kasse).replace('{k}', kasse).replace('{g}', cost)) + ' · ' + esc2(tx(T.wahl).replace('{n}', sel.length)) + '</small><div class="k2-st">';
  T.staende.forEach((s, i) => { h += '<button class="ghost' + (sel.includes(i) ? ' on' : '') + '" data-k2s="' + i + '">' + esc2(tx(s[0])) + '<small>' + esc2(tx(s[1])) + '</small></button>'; });
  h += '</div><div class="row"><button class="ghost" id="k2fz">' + esc2(t('s_ui_later')) + '</button><button class="pri" id="k2fs"' + (sel.length === 3 && G.S.gold >= cost ? '' : ' disabled') + '>' + esc2(tx(T.start).replace('{g}', cost)) + '</button></div></div>';
  ui._sheet('k2fest', h, null, 'kfit');
  document.querySelectorAll('#sheet [data-k2s]').forEach(b => { b.onclick = () => { const i = +b.dataset.k2s, j = sel.indexOf(i); if (j >= 0) sel.splice(j, 1); else if (sel.length < 3) sel.push(i); festSheet(); }; });
  document.getElementById('k2fz').onclick = () => ui.close();
  document.getElementById('k2fs').onclick = () => { if (sel.length !== 3 || G.S.gold < cost || G.S.fest /* K3-P1: Sperre nur während eines laufenden Fests */) return; ui.close(); G.S.gold -= cost; const Ld = G.S.ledger; Ld.today.s_l_fest = (Ld.today.s_l_fest || 0) - cost; Ld.month.s_l_fest = (Ld.month.s_l_fest || 0) - cost;
    const g0 = G.S.gold; G.S.gold += 300; let ok = false; try { ok = G.startFest(); } catch (e) { /* egal */ } G.S.gold = g0; /* 33-ZIEL: auch bei Fest-Rabatt genau der Preis der Karte */
    G.S.stat.stadtfest = (G.S.stat.stadtfest || 0) + 1;   /* K3-P1: Zähler statt = 1 (zweite Lantern Night) */ K.fest = { day: G.S.day, st: sel.slice() }; try { G.addHerz(sel.includes(3) ? 3 : 1); } catch (e) { /* egal */ } if (sel.includes(2)) gold2(150, 's_l_fest');
    if (sel.includes(5) && G.S.stat.stadtfest === 1) G.post.add({ kind: 'info', who: k2who('vesper').who, key: 'vesper', title: tx(K2T.letters.vesper).slice(0, 40) + ' …', lines: [tx(K2T.letters.vesper)] });
    window.ui && ui.toast && ui.toast(tx(T.lauft)); window.SND && SND.jingle && SND.jingle('aufgabe', 'aufgabe'); };
}
let festVoiceT = 0;
function k2festTick() {
  const K = k2(), F = G.S.flags, T = QT('stadtfest'); if (!K.fest || F.k2_finale) return; const h = G.S.time * 24;
  if (performance.now() - festVoiceT > 14000 && !I.showing && !uiBusy()) { festVoiceT = performance.now(); const v = T.stimmen[(K.voice = ((K.voice || 0) + 1)) % T.stimmen.length]; const w = k2who(v[0]); window.ui && ui.toast && ui.toast((w.who || '') + ': ' + tx(v[1])); }
  const late = G.S.day > K.fest.day || h >= 21.63; if (!late || LAUF.fin || I.showing || queue.length || uiBusy()) return;
  LAUF.fin = 1; k2say(T.f1, { auto: 1, szene: 1, tbk: 'K2.stadtfest.f1', choices: [{ id: 'lampe', label: tx(T.anzuenden), run: () => setTimeout(finale, 200) }] });
}
// Szenen-Sperre: solange eine Story-Szene, Kamerafahrt oder Lantern Night läuft, hält lern.js seine Tipps zurück (STORY.scene)
let sceneFlag = 0;
const sceneOn = () => !!sceneFlag || !!(window.REGIE && REGIE.busy) || !!I.showing || !!document.getElementById('k2brief') || !!(G.S && G.S.story && G.S.story.k2 && G.S.story.k2.fest && !G.S.flags.k2_finale) || !!(k3h() && k3h().scene && k3h().scene());   // K3-P1
{ const st3 = document.createElement('style'); st3.textContent = 'body.k2scene #klern{display:none!important}'
    + '#k2brief{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-1.2deg);width:min(90vw,420px);max-height:90vh;overflow:auto;z-index:70;background:linear-gradient(#fbf3de,#f1e2bc);border:3px solid #8a5228;border-radius:6px;box-shadow:0 0 0 2px #5a3010,0 8px 24px rgba(20,10,4,.55);padding:14px 18px 12px;color:#3a2412;font-family:Jx,Px,ui-monospace,monospace;font-size:19px;line-height:1.25}'
    + '#k2brief .pm{float:right;margin:-4px -6px 6px 10px;width:92px;height:92px;border:3px double #8a3a2a;border-radius:50%;color:#8a3a2a;font-size:12px;line-height:1.1;display:flex;align-items:center;justify-content:center;text-align:center;transform:rotate(12deg);opacity:.85}'
    + '#k2brief h3{margin:0 0 6px;font-weight:400;font-size:17px;color:#7a4a10}#k2brief p{margin:8px 0 12px;font-style:italic}#k2brief .row{display:flex;justify-content:flex-end}#k2brief button{min-height:42px;font-family:inherit}';
  document.head.appendChild(st3); setInterval(() => { try { document.body.classList.toggle('k2scene', !!(G.S && sceneOn())); } catch (e) { /* egal */ } }, 250); }
// Henrys Brief als Karte (Poststempel), 0,5 s Tipp-Sperre
function henryCard(done) {
  const T = QT('stadtfest'), c = document.createElement('div'); c.id = 'k2brief'; const t0 = performance.now(); sceneFlag++;
  const esc2 = x => String(x).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  c.innerHTML = '<div class="pm">MARROW<br>JUNCTION<br>· 1926 ·</div><h3>' + esc2(tx(K2T.names.henry)) + '</h3><p>' + esc2(tx(T.henry[0].lines[0])) + '</p><div class="row"><button class="pri">' + esc2(tx(T.uebergeben)) + '</button></div>';
  c.addEventListener('pointerdown', e => e.stopPropagation()); document.body.appendChild(c); window.SND && SND.play('brief');
  c.querySelector('button').onclick = () => { if (performance.now() - t0 < 500) return; c.remove(); sceneFlag = Math.max(0, sceneFlag - 1); done && done(); };
}
function fireworks(cx, cy, ms) {   // Raketen steigen auf und zerplatzen golden/bunt über der Stadt
  const cols = [['#ffd27a', '#fff3c0'], ['#ff9ab0', '#ffe0ea'], ['#9fe8ff', '#ffffff'], ['#b6f59a', '#fffbd0']], n = Math.round((ms || 3000) / 260);
  for (let k = 0; k < n; k++) setTimeout(() => { const x = cx + (Math.random() - 0.5) * 220, y = cy + (Math.random() - 0.5) * 120, z = 70 + Math.random() * 40, cc = cols[k % cols.length];
    for (let i = 0; i < 6; i++) SIM.addP('spark', x, y, { z: z * i / 6, vx: 0, vz: 4, g: 0, life: 0.35, col: '#fff3c0' });
    setTimeout(() => { try { window.SND && SND.play('klick'); } catch (e) { /* egal */ } for (let i = 0; i < 70; i++) { const a = i / 70 * Math.PI * 2, sp = 26 + Math.random() * 30, vx = Math.cos(a) * sp, vy = Math.sin(a) * sp * 0.5, vz = Math.sin(a * 3) * 10 + 4, life = 1.3 + Math.random() * 0.7, col = i % 2 ? cc[0] : cc[1]; for (const [ox, oz] of [[0, 0], [0.8, 0], [0, 0.8], [0.8, 0.8]]) SIM.addP('spark', x + ox, y, { z: z + oz, vx, vy, vz, life, col }); } }, 300);
  }, k * 260);
}
function finale() {
  const K = k2(), F = G.S.flags, T = QT('stadtfest'), sb = sternB(), bb = bahnB(); const S1 = sb ? bCenter(sb) : [52 * 16, 3 * 16], B1 = bb ? bCenter(bb) : S1, z = Math.min(6, Math.max(G.cine.get().z + 1, 3.5));
  const rh = G.S.b.find(b => b.t === 'rathaus'), C1 = rh ? bCenter(rh) : B1, mid = [(S1[0] + B1[0]) / 2, (S1[1] + B1[1]) / 2];
  sceneFlag++; let beamT = 0; const beamOn = () => { clearInterval(beamT); beamT = setInterval(() => beam(S1, B1, 110), 180); }, beamOff = () => clearInterval(beamT);
  const light = () => { if (sb) { sb.v = 1; try { VIEW.changed('b', sb); } catch (e) { /* egal */ } } beam(S1, B1, 160); beamOn(); try { window.SND && SND.jingle && SND.jingle('kapitel', 'aufgabe'); } catch (e) { /* egal */ } for (let i = 0; i < 40; i++) SIM.addP('spark', S1[0] + (Math.random() - 0.5) * 30, S1[1] + 20, { z: 18 + Math.random() * 10, vx: (Math.random() - 0.5) * 50, vz: 20 + Math.random() * 30, life: 1.2, col: i % 2 ? '#ffd27a' : '#ffffff' }); };
  const east = [Math.min(SIM.MW - 4, (rh || { x: 20 }).x + 34) * 16, 20 * 16];
  const end = () => { beamOff(); try { G.addHerz(10); } catch (e) { /* egal */ } F.k2_finale = 1; LAUF.fin = 0; sceneFlag = Math.max(0, sceneFlag - 1);
    const fin = () => window.ui && ui.toast && ui.toast(tx(T.f8));
    if (window.REGIE && REGIE.enabled && REGIE.play([['camTo', C1[0], C1[1] - 30, Math.max(2.5, z - 1), 2], ['call', () => { fireworks(C1[0], C1[1] - 10, 3200); try { window.SND && SND.jingle && SND.jingle('kapitel', 'aufgabe'); } catch (e) { /* egal */ } }], ['text', T.f8, 3.4], ['back', 1.8]], { done: fin })) return;
    fireworks(C1[0], C1[1] - 10, 3000); fin(); };
  const hook2 = () => { const go = () => k2say(T.f7, { szene: 1, sofort: 1, tbk: 'K2.stadtfest.f7', after: end }); if (window.REGIE && REGIE.enabled && REGIE.play([['camTo', east[0], east[1], z, 2.6], ['call', () => { for (let k = 0; k < 3; k++) setTimeout(() => beam(east, [east[0] + 2, east[1] + 2], 40, '#bfe6ff'), k * 700); }], ['text', T.f7t, 4], ['back', 2]], { done: go })) return; window.ui && ui.toast && ui.toast(tx(T.f7t)); go(); };
  const talk = () => henryCard(() => k2say(T.f5.concat(T.f6), { szene: 1, sofort: 1, tbk: ['K2.stadtfest.f5', 'K2.stadtfest.f6'], after: () => setTimeout(hook2, 300) }));
  try { const fw = I.freiNahe ? I.freiNahe(B1[0], B1[1]) : B1; G.wilmaAt(fw[0], fw[1] - 4, 200); } catch (e) { /* egal */ }
  if (window.REGIE && REGIE.enabled && REGIE.play([['camTo', S1[0], S1[1] - 10, z, 2], ['wait', 0.4], ['call', light], ['sfx', 'aufwerten'], ['text', T.f2, 2.8], ['camTo', mid[0], mid[1] - 8, z, 1.6], ['camTo', B1[0], B1[1] - 6, z, 1.6], ['music', 'musik_spuk'], ['sfx', 'geist'], ['text', T.f3, 3.4], ['text', T.f4a, 3.8], ['back', 1.6]], { done: talk })) return;
  light(); window.ui && ui.toast && ui.toast(tx(T.f2)); talk();
}
function k2End() {
  const S0 = G.S, F = S0.flags; if (F.k2end) return; if (I.showing || queue.length || (window.REGIE && REGIE.busy)) return void setTimeout(k2End, 600); F.k2end = 1; const M = K2T.misc;
  const row = (k, v) => '<div><span>' + k + '</span><b>' + v + '</b></div>';
  ui._sheet('kend', '<div class="body kend"><h2>' + tx(M.gut) + '<small style="display:block;font-size:calc(17px * var(--fzg, 1))">' + tx(M.k2end) + '</small></h2><p class="mut">' + tx(QT('epilog').karte) + '</p><div class="kstats">' + row(tx(M.einw), window.RUF && RUF.popText ? RUF.popText(S0.people.length) : S0.people.length) + row(tx(M.ans), Math.round(S0.ansehen)) + row(tx(M.herz), Math.round(S0.herz) + ' %') + row(tx(M.faelle), Object.keys(k2().fall).length + '/3') + row(tx(M.funde), (window.FUND ? FUND.found().length : 0) + '/' + (window.FUND ? FUND.TOTAL : 30)) + '</div><div class="row"><button id="kendok" class="pri">' + tx(M.weiter) + '</button></div></div>', null, 'kfit kendc');   /* 32-SCHRIFT2 */
  window.SND && SND.jingle && SND.jingle('kapitel', 'aufgabe'); document.getElementById('kendok').onclick = () => ui.close();
  window.SND && SND.play('brief'); G.post.add({ kind: 'story', k3: 1, who: K2T.names.otto, key: 'otto', title: tx(K2T.letters.k3t), lines: K2T.letters.k3.map(l => tx(l)), mood: 'idee' });
  if (window.BRETT && !BRETT.on) BRETT.start(['pop', 'laeden', 'wunsch']);
}
// Antippen von Gebäuden im Kapitel 2 (vor dem normalen Verhalten); true = erledigt
function k2tap(b) {
  if (!window.K2TXT || !G.S || (+G.S.flags.kapitel || 1) < 2) return false; const q = k2cur(), F = G.S.flags, K = k2(), M = K2T.misc, id = q && q.id;
  if (b.t === 'sternwarte') {
    if (b.closed) { if (!F.stern_key) { dialog(R, [M.sternZu], { mood: 'naja' }); return true; } dialog(R, [M.sternwarte], { mood: 'idee', choices: [{ id: 'reno', label: tx(M.herrichten).replace('{g}', 600), run: () => sternReno(b) }, { id: 'later', label: tx(M.spaeter), run() { } }] }); return true; }
    if (!F.reno_sternwarte) { sternTurm(); return true; }
    if (id === 'lampe' && window.FUND && !FUND.has('linse') && G.S.day >= (K.qDay || 0) + 2) { const [x, y] = bCenter(b); FUND.reveal('linse', x, y + 20); return true; }
    if (id === 'epilog') { k2say(QT('epilog').scene, { szene: 1, tbk: 'K2.epilog.scene', after: () => { F.k2_epilog = 1; } }); return true; }
    return false;
  }
  if (b.t === 'rathaus' && id === 'lampe' && !F.lamp_key && !b.closed) { k2say(QT('lampe').key, { szene: 1, tbk: 'K2.lampe.key', after: () => { F.lamp_key = 1; } }); return true; }
  if (b.t === 'rathaus' && id === 'stadtfest' && !G.S.stat.stadtfest && !b.closed) { festSheet(); return true; }
  const mi = main('milo'), mjob = mi && mi.job && SIM.bOf(mi.job), shopCat = x => ['shops', 'food'].includes((G.BDEF[x.t] || {}).cat) && !x.closed, anyShop = G.S.b.some(shopCat), miloShop = mjob ? mjob.id === b.id : anyShop ? shopCat(b) : (b.t === 'rathaus' && F.lamp_key);   // Milos Laden – sonst jeder Laden, ohne Laden kommt Milo ins Rathaus
  if (id === 'lampe' && miloShop && !F.lamp_brenner) { k2say(QT('lampe').brenner, { szene: 1, tbk: 'K2.lampe.brenner', after: () => k2say(QT('lampe').brenner2, { szene: 1, tbk: 'K2.lampe.brenner2', after: () => { F.lamp_brenner = 1; } }) }); return true; }
  if (b.t === 'polizei' && (b.lv || 1) >= 2 && curCase()) { tafel(curCase()); return true; }   /* 32-TAFEL: nur bei offenem Fall – gelöste Fälle blockieren die Gebäudekarte (Ausbau) nicht mehr */
  return false;
}
// Postfach im Kapitel 2: Startbrief, Almas Spur-Brief
function k2read(it) {
  if (!window.K2TXT) return false;
  if (it.k2start) { const B = K2T.brief, w = whoOf(R); if (it.done || (+G.S.flags.kapitel || 1) >= 2) { say({ who: w.who, portraitLook: w.portraitLook, lines: it.lines, mood: 'nett' }); return true; }
    say({ who: w.who, portraitLook: w.portraitLook, lines: it.lines.concat([tx(B.note)]), mood: 'nett', choices: [{ id: 'k2go', label: tx(B.begin), run: () => k2begin(it) }, { id: 'later', label: tx(B.later), run: () => { it.read = 0; } }] }); return true; }
  if (it.k2spur) { const [c, sid] = it.k2spur.split('.'), sp = FALLOF(c) && FALLOF(c).spuren.find(x => x.id === sid); const w = k2who(it.key || 'alma'); const ch = sp && !k2().fall[c] ? spurChoices(c, sp) : null; say(Object.assign({ who: it.who || w.who, portraitLook: w.portraitLook, lines: it.lines, mood: 'idee', letter: true }, ch ? { after: ch.after, choices: ch.choices } : {})); return true; }
  return false;
}

const K2 = window.K2 = {   // Schnittstelle für fund.js, Tests
  Q2, get on() { return k2on(); }, get scene() { return sceneOn(); }, get state() { return G.S ? k2() : null; }, tafel, festSheet, finale, fireworks, placeStern, bankType, STUFE2,
  onCut(g, o) { const q = k2cur(); if (!q || q.id !== 'lampe' || g !== 'huegel' || !window.FUND || FUND.has('linse')) return; const n = ((G.S.flags.fundCut || {}).huegel || 0) - (k2().cut0 || 0); if (n >= 2) FUND.reveal('linse', o.x * 16 + 8, o.y * 16 + 8); },
  get current() { const q = k2cur(); if (!q) return null; const [a, b] = progress(q), h = k2hint(q); return { id: 'k2_' + q.id, title: tx(QT(q.id).t), goal: k2goal(q) + (h ? ' — ' + h : ''), hint: h, cur: a, max: b, z: I.zahlen(q) /* 35-KAP */, gold: q.gold, index: k2().i, total: Q2.length, chapter: 2 }; },
  get list() { const K = k2(); return Q2.map((q, i) => ({ id: 'k2_' + q.id, title: tx(QT(q.id).t), goal: k2goal(q) + (i === K.i && k2hint(q) ? ' — ' + k2hint(q) : ''), done: !!K.done[q.id], active: i === K.i, gold: q.gold })); },
};

window.K2X = { landDavor, /* 37-LAND */   // K3-P1: Helfer für js/story-k3.js
  k2, k2say, k2who, gold2, bCenter, bOfT, camTo, tapB, pickBuild, sternB, bahnB, bankB, bankType, spurChoices, spurFound, tafel, festSheet, fireworks, beam, k2End, STUFE2, K2T, HL,
  scene(d) { sceneFlag = Math.max(0, sceneFlag + d); },
};

window.STORY_K2 = {   // Haken für story.js
  on: () => k2on(), get current() { return K2.current; }, get list() { return K2.list; },
  update: () => k2update(), slow: () => k2slow(), month: () => k2month(), tap: b => k2tap(b), read: it => k2read(it), who: k => k2who(k), scene: () => sceneOn(), tafel: c => tafel(c),
};
}
}
