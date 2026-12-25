/* Fogwick 1985 – Nachfolge im Betrieb (Marker 32-NACHF). window.NF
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
const CFG = { minTage: 24, maxAlter: 61, minAlter: 20, ablJahr: 48, ablQ: 0.15, akteAb: 55, lehrK: 1 };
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
function punkte(o, bid) {
  const st = o.stats || {}, F = st.fleiss != null ? st.fleiss : 5, tr = Math.max(0.5, Math.min(3, tageIm(o, bid) / 48)), pf = safe(() => SIM().perf(o), 0.86);
  return F * tr + pf * 5;
}
function lehrling(p, bid) {   // (b) steckt im JOBA-Lehrweg für genau diesen Betrieb
  const S0 = S(); if (!S0) return null; let best = null;
  for (const o of S0.people) { const A = o.lw && o.lw.aj; if (!A || A.b !== bid || (A.k || 0) < CFG.lehrK || !frei(o, p, bid)) continue; if (!best || (A.at || 0) > (best.lw.aj.at || 0)) best = o; }
  return best;
}
function besteListe(p, bid) {   // (c) alle Mitarbeiter mit genug Tagen, nach Punkten
  const S0 = S(); if (!S0) return []; const out = [];
  for (const o of S0.people) if (frei(o, p, bid) && tageIm(o, bid) >= CFG.minTage) out.push([punkte(o, bid), o]);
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

// ---------- Akte (ziel-leiter.js Karte „Nächster Schritt“, ab Vertrauter) ----------
function akteZeilen(p) {
  const out = []; if (!p || story(p)) return out; const S0 = S(); if (!S0) return out;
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
function anbinden() { i18n(); if (!hooked && W.G && W.G.on) { hooked = true; W.G.on('event', e => { if (e && e.type === 'day') { try { tag(); } catch (x) { console.warn('NF tag', x); } } }); } }
root.NF = { CFG, T, waehle, uebergib, besitz, abl, tag, akteZeilen, akteHtml, punkte, tageIm, will, willChance, besteListe, lehrling };
if (W.document) { anbinden(); const iv = setInterval(() => { try { anbinden(); if (hooked && i18n()) clearInterval(iv); } catch (e) { /* egal */ } }, 500); }
})(typeof window !== 'undefined' ? window : globalThis);
