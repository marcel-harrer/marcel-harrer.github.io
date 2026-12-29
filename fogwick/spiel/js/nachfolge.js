/* Fogwick 1985 – Nachfolge im Betrieb (Marker 32-NACHF, LW3-4: Aufgabe → rechte Hand, Pacht-Tausch, zweiter Anlauf, rechte Hand ab 55). window.NF
   Wunsch Marcel: Geht der Ladenbesitzer in Rente, bekommt im Prinzip der fleißigste Mitarbeiter den Laden.
   Reihenfolge (familie.js heirFor ruft NF.waehle): Familie im Betrieb · Lehrweg (job-anbieten.js p.lw.aj) für genau diesen Betrieb ·
   bester Mitarbeiter (Fleiß × Treue + Leistung, mind. 24 Tage im Betrieb, unter 61, will es) · übrige Familie · sonst wie bisher frei.
   Bei Lehrweg/bestem Mitarbeiter und Rente: Ablöse – der Rentner bekommt 1 Spieljahr lang 15 % vom Laden-Anteil des Nachfolgers (sim.js sell, Haken 32-NACHF).
   Erzählt wird nur still: Zeitungs-/Stapel-Zeile (FAM-Ereignis nfRente/nfLehre/nfTod), Album-Foto, Erinnerung bei beiden, Lebensbuch-Siegel.
   Pacht geht über; eigener Besitz (b.eigen) geht über. Schild bleibt (b.schild bleibt, b.eigName wird nie angefasst).
   Spielstand (optional): b.nfA = { r: Rentner-Id, n: Nachfolger-Id, bis: Tag, q: Anteil, s: Summe } · b.nfV = { r, n, d } (letzte Übergabe, für die Akte) */
(function (root) {
'use strict';
const W = root, S = () => W.G && W.G.S, SIM = () => W.SIM, PE = () => W.PEOPLE;
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const en = () => W.LANG === 'en';
const day = () => (S() ? S().day || 0 : 0);
const CFG = { minTage: 24, maxAlter: 61, minAlter: 20, ablJahr: 48, ablQ: 0.15, akteAb: 55, lehrK: 1,
  plusMax: 0.2, rhAb: 55, rhTakt: 12, minusTage: 12, minusWarn: 6, anlauf: 40, anlaufPq: 0.08, kennt: 0.03 };   /* LW3-4 [S]: rechte Hand ab 55, Aufgabe nach 12 Tagen im Minus, zweiter Anlauf frühestens nach 40 Tagen mit pq +0,08 */
const pById = id => (id ? safe(() => SIM().personById(+id), null) : null);
const bOf = id => (id ? safe(() => SIM().bOf(id), null) : null);
const bn = b => safe(() => SIM().bn(b), b ? b.t : '');
const nm = p => (p ? p.first + ' ' + p.last : '');
const story = p => !p || !!(p.main || p.key || p.pate || p.story);
const fmt = n => Math.round(n).toLocaleString(en() ? 'en-US' : 'de-DE');
const sexOf = p => (p && (p.sex || (p.look && p.look.sex))) || 'm';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function hash(a, b, c) { let h = (Math.imul((a | 0) + 0x9e37, 2654435761) ^ Math.imul((b | 0) + 77, 40503) ^ Math.imul((c | 0) + 13, 2246822507)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; }

// ---------- Texte DE / EN (Namen englisch) ----------
const L = (de, en) => ({ de, en });
const T = {
  album: L('{a} und {n} vor {b} – Schlüsselübergabe', '{a} and {n} outside {b} – handing over the keys'),
  albumT: L('{n} vor {b} – im Sinne von {a}', '{n} outside {b} – as {a} would have wanted'),
  nf: L('Nachfolger: {n}', 'Successor: {n}'), nfF: L('Nachfolgerin: {n}', 'Successor: {n}'),
  sucht: L('sucht noch einen Nachfolger', 'still looking for a successor'), suchtF: L('sucht noch eine Nachfolgerin', 'still looking for a successor'),
  ablN: L('Ablöse an {n}: noch {t} Tage', 'Buy-out to {n}: {t} days left'),
  ablR: L('Ablöse von {n}: bisher {g} G', 'Buy-out from {n}: {g} G so far'),
  fertig: L('{n} hat die Ablöse an {a} abbezahlt. {b} gehört jetzt ganz {n}.', '{n} has paid off the buy-out to {a}. {b} is now all {n}’s.'),
  fertigP: L('{n} hat die Ablöse an {a} abbezahlt. {b} läuft jetzt ganz auf {n}.', '{n} has paid off the buy-out to {a}. {b} is now fully in {n}’s hands.'),
};
const tx = (o, v) => String(o ? (en() ? o.en : o.de) : '').replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : ''));
const MEM = {   /* Erinnerungen (sim.js memText → I18N s_m_<k>), {n} = Name, {b} = Betrieb */
  de: { s_m_nfNeu: 'hat {b} von {n} übernommen', s_m_nfAlt: 'hat {b} an {n} übergeben – Ruhestand', s_m_nfErbe: 'führt {b} weiter, im Sinne von {n}', s_m_nfAbl: 'Ablöse an {n} abbezahlt' },
  en: { s_m_nfNeu: 'took over {b} from {n}', s_m_nfAlt: 'handed {b} over to {n} – retired', s_m_nfErbe: 'carries on {b}, as {n} would have wanted', s_m_nfAbl: 'paid off the buy-out to {n}' },
};
function i18n() { const I = W.I18N; if (!I || !I.de || I.de.s_m_nfNeu) return !!(I && I.de && I.de.s_m_nfNeu); Object.assign(I.de, MEM.de); if (I.en) Object.assign(I.en, MEM.en); return true; }

// ---------- Wer kommt in Frage ----------
function tageIm(o, bid) {   // Tage im Betrieb: Lebenswege-Stelle (p.lw.jd) oder Lehrweg-Arbeitstage (p.lw.aj.at)
  const L0 = o.lw || {}, a = L0.aj && L0.aj.b === bid ? L0.aj.at || 0 : 0, j = L0.jd && L0.jd.id === bid ? day() - (L0.jd.s || 0) : 0;
  return Math.max(a, j);
}
function frei(o, p, bid) {   // grundsätzlich möglich (ohne Will-Frage)
  return !!o && o !== p && !story(o) && !o.gone && !o.gast && o.job === bid && o.role === 'erwachsen' && !o.pacht && !o.stu && !o.invest
    && (o.age || 0) >= CFG.minAlter && (o.age || 0) < CFG.maxAlter;
}
function willChance(o) {   // wer „Ruhe“ will, sagt eher Nein; wer einen Laden will, fast immer Ja
  const z = o.ziel, st = o.stats || {}; let c = z === 'laden' ? 0.97 : z === 'karriere' ? 0.9 : z === 'ruhe' ? 0.3 : z === 'familie' ? 0.62 : z === 'traum' ? 0.5 : 0.72;
  c += ((st.fleiss != null ? st.fleiss : 5) - 5) * 0.03 + ((st.mut != null ? st.mut : 5) - 5) * 0.02; return Math.max(0.05, Math.min(0.98, c));
}
const will = (o, p) => hash(o.seed || o.id, p.id, Math.floor(day() / CFG.ablJahr)) < willChance(o);   // fest je Jahr – Vorschau in der Akte = echte Entscheidung
function punkte(o, bid, chef) {
  const st = o.stats || {}, F = st.fleiss != null ? st.fleiss : 5, tr = Math.max(0.5, Math.min(3, tageIm(o, bid) / 48)), pf = safe(() => SIM().perf(o), 0.86);
  return (F * tr + pf * 5) * plus(o, chef);
}
/* LW3-4 (Plan 4.3): Stufe und Beziehung zum Chef zählen mit, zusammen höchstens +20 % */
function plus(o, chef) { const rg = (o.wohl && o.wohl.rg) | 0, r = chef && o.rel ? Math.max(0, Math.min(100, (o.rel[chef.id] || 0) + ((chef.rel && chef.rel[o.id]) || 0)) / 2) : 0;
  return 1 + Math.min(CFG.plusMax, rg * 0.025 + r / 100 * 0.1); }
function lehrling(p, bid) {   // (b) steckt im JOBA-Lehrweg für genau diesen Betrieb
  const S0 = S(); if (!S0) return null; let best = null;
  for (const o of S0.people) { const A = o.lw && o.lw.aj; if (!A || A.b !== bid || (A.k || 0) < CFG.lehrK || !frei(o, p, bid)) continue; if (!best || (A.at || 0) > (best.lw.aj.at || 0)) best = o; }
  return best;
}
function besteListe(p, bid) {   // (c) alle Mitarbeiter mit genug Tagen, nach Punkten
  const S0 = S(); if (!S0) return []; const out = [];
  for (const o of S0.people) if (frei(o, p, bid) && tageIm(o, bid) >= CFG.minTage) out.push([punkte(o, bid, p), o]);
  return out.sort((a, c) => c[0] - a[0] || a[1].id - c[1].id).map(x => x[1]);
}
/* Haken aus familie.js: liefert { h, art: 'lehr'|'beste' } oder null. Familie (a/d) regelt familie.js selbst. */
function waehle(p, bid) {
  if (!p || !bid) return null; const l = lehrling(p, bid); if (l) return { h: l, art: 'lehr' };
  for (const o of besteListe(p, bid)) if (will(o, p)) return { h: o, art: 'beste' };
  return null;
}

// ---------- Übergabe ----------
function siegel(p, b) {   /* wie job-anbieten.js siegelLW: das nächste passende Arbeits-Kapitel im Lebensbuch */
  const M = W.LW; if (!M || !M._siegel || !M.KAP || !M.curSet) return; const set = safe(() => M.curSet(p), ''), c = M.KAP[set] || [], L0 = p.lw; if (!L0 || !L0.kap) return;
  for (let i = 0; i < 3; i++) if (!L0.kap[i] && ['fach', 'job', 'wunsch', 'dabei', 'rund', 'kauf'].includes(c[i])) { safe(() => M._siegel(p, i, b)); return; }
}
function besitz(from, to, bid) {   // eigener Besitz geht mit (Pacht regelt handBusiness)
  const b = bOf(bid); if (b && from && to && b.eigen === from.id && b.paechter === to.id) { b.eigen = to.id; return true; } return false;
}
/* Haken aus familie.js handOver: führt die Übergabe aus. why: 'rente' | 'spaet' (68, lebt) | 'erbe' (eingeschlafen). Ergebnis für das FAM-Ereignis. */
function uebergib(from, to, bid, art, why, H) {
  const b = bOf(bid); if (!b || !from || !to) return null; const alt = b.schild || null, nb = bn(b);
  H.handBusiness(from, to, bid, alt);   // Schild bleibt
  if (b.paechter !== to.id) return null;
  if (alt) b.schild = alt;   /* nie b.eigName anfassen */
  besitz(from, to, bid); const d = day(), L0 = to.lw || (to.lw = {}); L0.vj = bid; if (L0.aj && L0.aj.b === bid) { L0.aj.k = 3; L0.aj.pa = d; }
  const lebt = why !== 'erbe', abl = lebt;
  if (abl) b.nfA = { r: from.id, n: to.id, bis: d + CFG.ablJahr, q: CFG.ablQ, s: 0 }; else delete b.nfA;
  b.nfV = { r: from.id, n: to.id, d, rn: nm(from) };
  const P = PE(), tN = { t: b.t, fix: 1 };
  safe(() => P.mem(to, lebt ? 'nfNeu' : 'nfErbe', Object.assign({ n: nm(from) }, tN)));
  if (lebt) safe(() => P.mem(from, 'nfAlt', Object.assign({ n: nm(to) }, tN)));
  safe(() => { if (lebt) { from.mood = Math.min(10, (from.mood || 0) + 1.5); } to.mood = Math.min(10, (to.mood || 0) + 2); to.glow = 3; SIM().bubble(to, 'herz', true); });
  siegel(to, b);
  const D = safe(() => SIM().DB(b), {}) || {}, x = (b.x + (D.w || 1) / 2) * 16, y = (b.y + (D.h || 1) / 2) * 16;
  safe(() => W.ALBUM && (W.ALBUM.wunsch || W.ALBUM.snap)('nf_' + to.id + '_' + b.id, x, y, tx(lebt ? T.album : T.albumT, { a: from.first, n: to.first, b: nb })));
  safe(() => W.G.debug.stat(lebt ? 'nfUebergabe' : 'nfErbe'));
  return { b: nb, abl };
}

// ---------- Ablöse (Haken sim.js sell: Laden-Anteil des Nachfolgers) ----------
function abl(b, g) {
  const A = b && b.nfA; if (!A || !(g > 0)) return g;
  const r = pById(A.r); if (!r || day() > A.bis || b.paechter !== A.n) { if (day() > A.bis || b.paechter !== A.n || !r) ende(b); return g; }
  const t = g * (A.q || CFG.ablQ); r.geld = (r.geld || 0) + t; A.s = (A.s || 0) + t; return g - t;
}
function ende(b) {   // still: eine Stapel-Zeile, wenn die Ablöse wirklich abbezahlt ist
  const A = b.nfA; if (!A) return; delete b.nfA; const n = pById(A.n), r = pById(A.r);
  if (!n || b.paechter !== n.id || day() <= A.bis) return;
  const o = { n: n.first, a: r ? r.first : (b.nfV && b.nfV.rn) || '', b: bn(b) };
  safe(() => PE().mem(n, 'nfAbl', { n: r ? nm(r) : o.a }));
  safe(() => W.NEWS && W.NEWS.add({ k: 'nf_abl', cat: 'familie', ic: 'urkunde', col: 'gelb', t: { de: L0de(b.eigen === n.id ? T.fertig : T.fertigP, o), en: L0en(b.eigen === n.id ? T.fertig : T.fertigP, o) }, bun: { de: '{n} Ablösen abbezahlt', en: '{n} buy-outs paid off' } }));
}
const L0de = (o, v) => String(o.de).replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : ''));
const L0en = (o, v) => String(o.en).replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : ''));
function tag() { const S0 = S(); if (!S0 || !S0.b) return; const d = day(); for (const b of S0.b) if (b.nfA && (d > b.nfA.bis || b.paechter !== b.nfA.n || !pById(b.nfA.r))) ende(b); }

// ---------- LW3-4: Aufgeben → Angebot an die rechte Hand, Pacht-Tausch, zweiter Anlauf, rechte Hand ab 55 (Plan 4.2, 4.3) ----------
/* LW3-4-TEXT Anfang */
const T4 = {
  aufgRh: L('{a} legt {b} in vertraute Hände: {n}, bisher die rechte Hand, führt weiter.', '{a} leaves {b} in trusted hands: {n}, the right hand so far, carries on.'),
  aufg: L('{a} gibt {b} weiter – {n} aus dem Team übernimmt.', '{a} hands over {b} – {n} from the team takes over.'),
  zu: L('{a} schließt {b} – schweren Herzens, aber rechtzeitig.', '{a} closes {b} – with a heavy heart, but in good time.'),
  warn: L('{a} kommt mit {b} gerade nur knapp über die Runden.', '{a} is only just getting by with {b} right now.'),
  pfl: L('{n} hat den passenden Abschluss und pachtet jetzt {b}. {a} bekommt ein Jahr lang einen Anteil.', '{n} has the right training and now leases {b}. {a} keeps a share for a year.'),
  rhNf: L('Soll {b} einmal von {n} übernehmen', 'Set to take over {b} from {n} one day'),
  bunA: L('{n} Läden in neuen Händen', '{n} shops in new hands'), bunZ: L('{n} Läden geschlossen', '{n} shops closed'), bunW: L('{n} Läden mit Sorgen', '{n} shops having a hard time')
};
const MEM4 = {
  de: { s_m_nfAbgabe: 'hat {b} an {n} abgegeben – arbeitet dort weiter', s_m_nfZu: 'hat {b} schweren Herzens geschlossen', s_m_nfAnlauf: 'wagt einen zweiten Anlauf ({b}) – diesmal mit Polster',
    s_m_nfPflAlt: 'hat die Pacht an {n} weitergegeben – dort braucht es den passenden Abschluss', s_m_nfRh: 'ist jetzt die rechte Hand – soll {b} einmal übernehmen' },
  en: { s_m_nfAbgabe: 'handed {b} over to {n} – still works there', s_m_nfZu: 'closed {b} with a heavy heart', s_m_nfAnlauf: 'is giving it a second try ({b}) – with a cushion this time',
    s_m_nfPflAlt: 'passed the lease on to {n} – the place needs the right training', s_m_nfRh: 'is the right hand now – set to take over {b} one day' } };
/* LW3-4-TEXT Ende */
function i18n4() { const I = W.I18N; if (!I || !I.de) return false; if (!I.de.s_m_nfAbgabe) { Object.assign(I.de, MEM4.de); if (I.en) Object.assign(I.en, MEM4.en); } return true; }
const zaehl = k => { const s = S(); if (!s) return; const o = s.lw3n || (s.lw3n = {}); o['nf_' + k] = (o['nf_' + k] || 0) + 1; };
const lbAn = () => !!(W.LB && (W.LB.an4 ? W.LB.an4() : W.LB.an && W.LB.an()));
function news4(k, o, v, bun, ic) { if (S() && S().fresh) return; safe(() => W.NEWS && W.NEWS.add({ k, cat: 'meldung', ic: ic || 'schild', col: 'gelb', t: { de: L0de(o, v), en: L0en(o, v) }, bun: bun ? { de: bun.de, en: bun.en } : null })); }
/* Pacht von alt an neu: wer schon im Laden arbeitet, tauscht nur die Rolle – der alte Pächter bleibt als Mitarbeiter (niemand verliert die Arbeit) */
function tausch(b, alt, neu, wie) {
  const sim = SIM(); if (!b || !alt || !neu || b.paechter !== alt.id || neu.pacht || story(neu) || b.eigen) return false;
  const vorher = neu.job, bleibt = neu.job === b.id;
  alt.pacht = 0; alt.pachtNot = 0; if (!bleibt && alt.job === b.id) alt.job = 0;
  b.paechter = neu.id; b.betrieb = 'pacht'; neu.pacht = b.id; neu.pachtNot = 0; delete b.nfA;
  if (!bleibt && !safe(() => sim.jobSetzen(neu, b), false)) neu.job = b.id;
  safe(() => sim.pDirty()); for (const x of [b, bOf(vorher)]) if (x) safe(() => { x.staff = sim.jobOf(x.id).length; });
  const st = neu.stats || {}, v = k => (st[k] != null ? st[k] : 5); b.pq = Math.max(0.75, Math.min(1.25, 0.8 + (v('fleiss') + v('herz') + v('ordnung') - 15) * 0.03 + (bleibt ? CFG.kennt : 0)));
  const L0 = neu.lw || (neu.lw = {}); L0.vj = b.id; if (L0.aj && L0.aj.b === b.id) { L0.aj.k = 3; L0.aj.pa = day(); } if (neu.wohl) delete neu.wohl.nf;
  safe(() => PE().init(alt)); safe(() => PE().init(neu)); i18n4(); const tN = { t: b.t, fix: 1 };
  if (!S().fresh) { safe(() => PE().mem(neu, 'nfNeu', Object.assign({ n: nm(alt) }, tN))); safe(() => PE().mem(alt, wie === 'pfl' ? 'nfPflAlt' : 'nfAbgabe', Object.assign({ n: nm(neu) }, tN))); neu.mood = Math.min(10, (neu.mood || 0) + 1.5); neu.glow = 3; safe(() => SIM().bubble(neu, 'herz', true)); }
  b.nfV = { r: alt.id, n: neu.id, d: day(), rn: nm(alt) }; zaehl('tausch_' + wie); return true; }
/* Haken sim.js pachtNot (und Aufgabe nach 12 Tagen im Minus): zuerst die rechte Hand, dann der fleißigste Mitarbeiter (besteListe), erst dann wird der Laden frei */
function aufgabe(b, alt) {
  if (!lbAn() || !b || !alt || b.eigen || b.firma || b.paechter !== alt.id) return false; const S0 = S(); if (!S0) return false;
  const rh = S0.people.filter(o => frei(o, alt, b.id) && o.wohl && (o.wohl.rg | 0) >= 4).sort((x, y) => (y.wohl.lp || 0) - (x.wohl.lp || 0) || x.id - y.id);
  const L1 = rh.concat(besteListe(alt, b.id).filter(o => !rh.includes(o)));
  const pf = lbAn() && W.LB.PF[b.t] && W.LB.PF[b.t].k !== 'buero';
  for (const o of L1) { if (!will(o, alt) || (o.geld || 0) < 0) continue; if (pf && !W.LB.pflichtOk(o, b) && W.LB.pflichtOk(alt, b)) continue;
    if (!tausch(b, alt, o, rh.includes(o) ? 'rh' : 'beste')) continue;
    news4('nf4_aufg', rh.includes(o) ? T4.aufgRh : T4.aufg, { a: alt.first, n: nm(o), b: bn(b) }, T4.bunA, 'schluessel'); zaehl(rh.includes(o) ? 'aufgRh' : 'aufgBeste'); return true; }
  zaehl('aufgFrei'); return false; }
function schliessen(b, o) {   /* wie sim.js freeBusiness: Laden wird frei, Person sucht sich wieder Arbeit */
  o.pacht = 0; if (o.job === b.id) o.job = 0; o.pachtNot = 0; b.betrieb = 'leer'; b.paechter = 0; delete b.schild; delete b.nfA; safe(() => SIM().pDirty()); safe(() => { b.staff = SIM().jobOf(b.id).length; }); safe(() => PE().init(o)); }
function gibAuf(b, o) { const z = o.nf4 || (o.nf4 = {}); z.a = day(); z.n = (z.n || 0) + 1; delete z.bo; i18n4();
  if (!S().fresh) { safe(() => PE().mem(o, 'nfZu', { t: b.t, fix: 1 })); o.mood = Math.max(-10, (o.mood || 0) - 1); }
  if (aufgabe(b, o)) return 'ab'; const nb = bn(b); schliessen(b, o); news4('nf4_zu', T4.zu, { a: nm(o), b: nb }, T4.bunZ, 'schild'); zaehl('zu'); return 'zu'; }
/* Lebenswege 2, 3.2: 12 Tage im Minus ohne Polster → gibt selbst auf (jede Pachthöhe). Nein/Spieler: kein Abzug. */
function minusTag() { const S0 = S(); if (!lbAn()) return; for (const b of S0.b) { if (b.betrieb !== 'pacht' || b.eigen || b.chefK && b.chefK === b.paechter /* 53 */ || b.firma || b.closed) continue; const o = pById(b.paechter); if (!o || story(o) || o.pacht !== b.id) continue;
    const z = o.nf4 || (o.nf4 = {}); if ((o.geld || 0) < 0) z.m = (z.m || 0) + 1; else if (z.m) delete z.m;
    if (z.m === CFG.minusWarn) news4('nf4_warn', T4.warn, { a: o.first, b: bn(b) }, T4.bunW, 'tupfer');
    if ((z.m || 0) >= CFG.minusTage) { delete z.m; gibAuf(b, o); } }
  for (const p of S0.people) { const z = p.nf4; if (!z || z.a == null || z.bo || !p.pacht) continue; const b = bOf(p.pacht); if (!b || b.paechter !== p.id || day() === z.a) continue;   /* zweiter Anlauf: hat gelernt */
    z.bo = day(); b.pq = Math.min(1.3, (b.pq || 1) + CFG.anlaufPq); zaehl('anlauf'); if (!S0.fresh) safe(() => PE().mem(p, 'nfAnlauf', { t: b.t, fix: 1 })); } }
const sperre = p => { const z = p && p.nf4; if (!z || z.a == null || !lbAn()) return false; return day() - z.a < (z.n >= 2 ? CFG.ablJahr * 5 : CFG.anlauf); };   /* sim.js leaseDay: frühestens nach 40 Tagen; nach zwei Fehlschlägen Karriere statt Laden */
/* Plan 4.3: ab 55 wird der Wunsch-Nachfolger im Betrieb die rechte Hand (Stufe 4) */
function rhTag() { const S0 = S(), d = day(); if (!lbAn() || !W.FAM || !W.FAM.nachfolger) return; i18n4();
  for (const b of S0.b) { if ((b.id + d) % CFG.rhTakt || b.closed || b.betrieb !== 'pacht') continue; const pa = pById(b.paechter); if (!pa || story(pa) || (pa.age || 0) < CFG.rhAb) continue;
    const h = safe(() => W.FAM.nachfolger(pa), null); if (!h || story(h) || h.job !== b.id || h.pacht || !h.wohl || h.wohl.rg == null || (h.wohl.rg | 0) < 1 || (h.wohl.rg | 0) >= 4) continue;
    if (W.LB.PF[b.t] && !W.LB.pflichtOk(h, b)) continue; if (safe(() => W.WG.lehrling(h), false)) continue;
    h.wohl.nf = pa.id; safe(() => W.LB.befoerdern(h, 4, b, 'nf')); zaehl('rh'); if (!S0.fresh) safe(() => PE().mem(h, 'nfRh', { t: b.t, fix: 1 })); } }

// ---------- Akte (ziel-leiter.js Karte „Nächster Schritt“, ab Vertrauter) ----------
function akteZeilen(p) {
  const out = []; if (!p || story(p)) return out; const S0 = S(); if (!S0) return out;
  if (p.wohl && p.wohl.nf && !p.pacht) { const pa = pById(p.wohl.nf), pb = pa && bOf(pa.pacht); if (pb && pb.paechter === pa.id && p.job === pb.id) out.push(tx(T4.rhNf, { b: bn(pb), n: nm(pa) })); }   /* LW3-4: steht in beiden Akten */
  const b = bOf(p.pacht);
  if (b && b.paechter === p.id && (p.age || 0) >= CFG.akteAb && W.FAM && W.FAM.nachfolger) {
    const h = safe(() => W.FAM.nachfolger(p), null), f = sexOf(p) === 'f';
    out.push(h ? tx(sexOf(h) === 'f' ? T.nfF : T.nf, { n: nm(h) }) : tx(f ? T.suchtF : T.sucht));
  }
  if (b && b.nfA && b.nfA.n === p.id) { const r = pById(b.nfA.r); if (r) out.push(tx(T.ablN, { n: nm(r), t: Math.max(0, b.nfA.bis - day()) })); }
  for (const x of S0.b) if (x.nfA && x.nfA.r === p.id) { const n = pById(x.nfA.n); if (n) out.push(tx(T.ablR, { n: nm(n), g: fmt(x.nfA.s || 0) })); }
  return out;
}
function akteHtml(p) { return akteZeilen(p).map(z => '<div class="zl-r"><b>' + esc(z) + '</b></div>').join(''); }

let hooked = false;
function anbinden() { i18n(); i18n4(); if (!hooked && W.G && W.G.on) { hooked = true; W.G.on('event', e => { if (e && e.type === 'day') { try { tag(); } catch (x) { console.warn('NF tag', x); } try { minusTag(); rhTag(); } catch (x) { console.warn('NF LW3-4', x); } } }); } }   /* LW3-4 */
root.NF = { CFG, T, waehle, uebergib, besitz, abl, tag, akteZeilen, akteHtml, punkte, tageIm, will, willChance, besteListe, lehrling,
  /* LW3-4 */ T4, plus, tausch, aufgabe, gibAuf, minusTag, sperre, rhTag };
if (W.document) { anbinden(); const iv = setInterval(() => { try { anbinden(); if (hooked && i18n() && i18n4()) clearInterval(iv); } catch (e) { /* egal */ } }, 500); }
})(typeof window !== 'undefined' ? window : globalThis);
