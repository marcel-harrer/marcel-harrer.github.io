// 30-STIMME: Meinungen über andere (Feinschliff Persoenlichkeit Konzept.md 3.1–3.5, 5).
// rel bleibt die einzige Zahl; neu ist der Grund (Kürzel aus echten Sim-Daten) und dass man ihn in der Akte liest.
// Spielstand: p.mn = [{ w, g, a: 1|-1|0, d }] (höchstens 3, höchstens 1 × „mag nicht“) · p.mnIn = Zuzugs-Tag (Schonzeit)
//             S.mn30 = { st: [{ a, b, g, z, d, e0, v }], kk: [{ a, b, d }], cool: { 'a+b': Tag }, gz, mig }
// Streit: 1 verstimmt (2–4 T) → 2 Streit (Worte + Blasen) → 3 Funkstille (3–10 T) → 4 Versöhnung (Szene 120, Geste nach Ton). Spätestens nach 20 Tagen vorbei.
// Gerechnet wird nur bei starken Gesprächen (Haken in people.js talk), beim Öffnen der Akte und 1× am Tag für die wenigen laufenden Streits.
(function (root) {
'use strict';
const S = () => root.G && root.G.S, day = () => { const s = S(); return s ? s.day || 0 : 0; }, en = () => root.LANG === 'en';
const TX = (k, o, l) => root.STTXT ? root.STTXT.tx(k, o, l) : '';
const pById = id => { try { return root.SIM.personById(+id); } catch (e) { return null; } };
const ST = () => root.STIMME, hash = (a, b, c) => ST() ? ST().hash(a, b, c) : 0.5;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const story = p => !p || (ST() ? ST().story(p) : !!(p.main || p.key));
const kind = p => (p.age || 30) < 14, rel = (a, b) => (a.rel && a.rel[b.id]) || 0;
const MAG = ['hi', 'cl', 'ho', 'ar', 'aj'], NICHT = ['la', 'pk', 'kl', 'zs', 'or', 'st'], BLEIBT = { la: 1, or: 1, pk: 1 };   // Gründe, die bleiben, solange die Ursache steht
const CAP = { funk: 3, tage: 20 };
function M() { const s = S(); if (!s) return null; const o = s.mn30 || (s.mn30 = {}); if (!Array.isArray(o.st)) o.st = []; if (!Array.isArray(o.kk)) o.kk = []; if (!o.cool || typeof o.cool !== 'object') o.cool = {}; return o; }
const pk = (a, b) => Math.min(a.id, b.id) + '+' + Math.max(a.id, b.id);
function liste(p) { if (!Array.isArray(p.mn)) p.mn = []; return p.mn; }
function home(p) { const s = S(); return s && p.home ? s.b.find(b => b.id === p.home) : null; }
function nachbarn(a, b) { const h = home(a), g = home(b); if (!h || !g || h === g) return false; return Math.abs(h.x - g.x) + Math.abs(h.y - g.y) <= 5; }
function schon(p) {   // Schonzeit: Trauer, grauer Tag, Neue in den ersten 10 Tagen
  const d = day(); if ((p.mood || 0) < -3) return true; if (p.mnIn != null && d - p.mnIn < 10) return true;
  return (p.mem || []).some(m => m.k === 'famAbschied' && d - (m.d || 0) <= 10);
}
// ---------- Gründe aus echten Sim-Daten ----------
function grundMag(a, b) {
  if ((a.mem || []).some(m => (m.k === 'hilfe' || m.k === 'geholfen') && m.w === b.id)) return 'hi';
  if (a.group && a.group === b.group) return 'cl';
  if ((a.interests || []).some(i => (b.interests || []).includes(i))) return 'ho';
  if (a.job && a.job === b.job) return 'ar';
  if (Math.abs((a.age || 30) - (b.age || 30)) >= 40 && Math.min(a.age || 30, b.age || 30) >= 8) return 'aj';
  return '';
}
function grundNicht(a, b) {
  if (kind(a) || kind(b)) return '';   // nie gegen Kinder, Kinder nie „mag nicht“
  const s = S();
  if (s && (s.rumors || []).some(r => (r.about || []).includes(a.id) && b.knows && b.knows[r.id] != null)) return 'kl';
  if (nachbarn(a, b) && ((b.traits || []).includes('nachtaktiv') && (a.traits || []).includes('fruehaufsteher') || ((b.interests || []).includes('musik') && (b.age || 30) < 40))) return 'la';
  if (b.mod && b.mod.late > 0 && a.group && a.group === b.group) return 'zs';
  if (nachbarn(a, b) && a.stats && b.stats && Math.abs((a.stats.ordnung || 5) - (b.stats.ordnung || 5)) >= 5) return 'or';
  if ((a.mem || []).some(m => m.k === 'streit' && m.w === b.id)) return 'st';
  return '';
}
// ---------- Einträge ----------
function setz(p, o, g, a) {
  const L = liste(p), d = day(); let e = L.find(x => x.w === o.id);
  if (a < 0) {   // 1 zu 1: niemand hat mehr als eine Person gegen sich, jeder höchstens eine Abneigung
    const m = M(); if (!m) return null; m.neg = m.neg || {}; const von = m.neg[o.id];
    if (von && von !== p.id) return null; if (L.some(x => x.a < 0 && x.w !== o.id)) return null; m.neg[o.id] = p.id;
  } else if (e && e.a < 0) return e;   // eine Abneigung wird nur durch die Versöhnung aufgelöst
  if (e) { e.g = g; e.a = a; e.d = d; return e; }
  e = { w: o.id, g, a, d };
  if (L.length >= 3) { const i = a < 0 ? L.findIndex(x => x.a >= 0) : L.reduce((bi, x, i) => (x.a >= 0 && (bi < 0 || rel(p, pById(x.w) || {}) < rel(p, pById(L[bi].w) || {})) ? i : bi), -1); if (i < 0) return null; weg(p, L[i]); }
  L.push(e); return e;
}
function weg(p, e) { const L = liste(p), i = L.indexOf(e); if (i >= 0) L.splice(i, 1); const m = M(); if (e.a < 0 && m && m.neg && m.neg[e.w] === p.id) delete m.neg[e.w]; }
function aufraeumen(p) {   // beim Anfassen: Weggezogene/Verstorbene raus
  const L = liste(p); for (const e of L.slice()) if (!pById(e.w)) weg(p, e); return L;
}
// ---------- Haken aus people.js talk() ----------
function laeuft(p) { const m = M(); return m ? m.st.find(x => x.a === p.id || x.b === p.id) : null; }
function meidet(a, b) { const m = M(); if (!m || !a || !b) return false; const k = m.st.find(x => (x.a === a.id && x.b === b.id) || (x.a === b.id && x.b === a.id)); if (k && (k.z === 1 || k.z === 3)) return true; return !!(root.NETZ && root.NETZ.meidet(a, b)); }   /* LW3-5: Funkstille/Bruch aus netz.js (Stufe 5) */
function talk(a, b, emo, chem) {
  if (!a || !b || story(a) || story(b)) return; const stark = Math.abs(chem) > 3.6;
  if (!stark) return;
  if (chem > 3.6 && rel(a, b) > 40) { for (const [p, o] of [[a, b], [b, a]]) { if (kind(o) && !kind(p) && (p.age || 30) < 18) continue; const g = kind(p) && kind(o) ? 'ki' : grundMag(p, o); if (g) setz(p, o, g, 1); } return; }
  if (emo !== 'streit' && chem > -3.6) return;
  if (kind(a) && kind(b)) { verkracht(a, b); return; }
  if (kind(a) || kind(b) || rel(a, b) >= -20) return;
  let any = ''; for (const [p, o] of [[a, b], [b, a]]) { const g = grundNicht(p, o); if (g && setz(p, o, g, -1)) any = any || g; }
  if (any) start(a, b, any);
}
function verkracht(a, b) { const m = M(); if (!m || m.kk.some(x => x.a === a.id || x.b === a.id || x.a === b.id || x.b === b.id)) return; m.kk.push({ a: a.id, b: b.id, d: day() }); }
function start(a, b, g) {
  const m = M(); if (!m || laeuft(a) || laeuft(b) || schon(a) || schon(b)) return;
  if (m.st.length >= CAP.funk) return; const k = pk(a, b), d = day(); if (m.cool[k] != null && d - m.cool[k] < 30) return;
  m.st.push({ a: a.id, b: b.id, g, z: 1, d, e0: d });
}
// ---------- 1× am Tag ----------
function versoehner(a, b) { return hash(a.id, b.id, day()) < 0.5 ? [a, b] : [b, a]; }
function geste(p) { return { h: 'kuchen', t: 'muell', g: 'zaun', v: 'mixtape', f: 'klingeln', s: 'zettel' }[ST() ? ST().ton(p) : ''] || 'blumen'; }
function tag() {
  const m = M(), s = S(); if (!m || !s) return; const d = day();
  if (!m.mig) mig();
  for (const p of s.people) if (p.ton == null && !story(p)) { p.mnIn = d; try { ST() && ST().ton(p); } catch (e) { /* egal */ } }   // Zuzügler: Ton + Schonzeit (nur ein Feld-Check je Person)
  for (let i = m.kk.length - 1; i >= 0; i--) if (d - m.kk[i].d >= 2) m.kk.splice(i, 1);   // Kinder: höchstens 2 Tage
  let streitHeute = 0;
  for (let i = m.st.length - 1; i >= 0; i--) {
    const x = m.st[i], a = pById(x.a), b = pById(x.b); if (!a || !b) { m.st.splice(i, 1); continue; } const lang = d - x.d;
    if (x.z === 1 && lang >= 2 + ((hash(x.a, x.b, 1) * 3) | 0) && !streitHeute) {   // 2 · Streit: nur Worte und Blasen, höchstens 1 am Tag
      streitHeute = 1; x.z = 3; x.d = d; x.dur = 3 + ((hash(x.a, x.b, 2) * 8) | 0);
      try { root.SIM.bubble(a, 'streit', true); root.SIM.bubble(b, 'streit', true); } catch (e) { /* egal */ }
      try { root.PEOPLE.mem(a, 'streit', { w: b.id, e: 'streit' }); root.PEOPLE.mem(b, 'streit', { w: a.id, e: 'streit' }); } catch (e) { /* egal */ }
    } else if (x.z === 3 && (lang >= (x.dur || 5) || d - x.e0 >= CAP.tage - 1)) versoehnung(x, a, b);
    else if (d - x.e0 >= CAP.tage) versoehnung(x, a, b);   // jeder Streit endet
  }
}
function versoehnung(x, a, b) {
  const m = M(), d = day(), [v, o] = versoehner(a, b); x.z = 4; m.st.splice(m.st.indexOf(x), 1); m.cool[pk(a, b)] = d;
  for (const [p, q] of [[a, b], [b, a]]) { if (rel(p, q) < 10) { try { root.PEOPLE.relAdd(p, q, 10 - rel(p, q)); } catch (e) { p.rel[q.id] = 10; } }
    const e = liste(p).find(y => y.w === q.id); if (e && e.a < 0) { if (BLEIBT[e.g]) { e.d = d; } else { weg(p, e); liste(p).push({ w: q.id, g: 'wv', a: 0, d, v: v.id, ge: geste(v) }); if (liste(p).length > 3) liste(p).splice(0, 1); } } }
  try { const sl = S().sl; if (sl && Array.isArray(sl.pend)) sl.pend.push({ nr: 120, at: d + (S().time || 0) + 0.2, a: v.id, b: o.id }); } catch (e) { /* egal */ }   // Szene 120 mit den beiden
  const gz = m.gz; if (gz == null || d - gz >= 14) {   // Gazette: nur Versöhnung, ohne Namen, höchstens 1 in 14 Tagen
    m.gz = d; const vi = viertel(a), lang = d - x.e0;
    try { root.NEWS && root.NEWS.add({ k: 'mn30', cat: 'szene', ic: 'brief', col: 'gelb', t: x.g === 'la' && !BLEIBT.la ? { de: TX('mn_20', { o: vi.de }, 'de'), en: TX('mn_20', { o: vi.en }, 'en') } : { de: TX('mn_19', { o: vi.de, d: lang }, 'de'), en: TX('mn_19', { o: vi.en, d: lang }, 'en') } }); } catch (e) { /* egal */ }
  }
}
function viertel(p) { const h = home(p); let n = null; try { const v = h && root.VIERTEL && root.VIERTEL.of ? root.VIERTEL.of(h.id) : null; n = v ? (typeof v === 'string' ? v : v.name || null) : null; } catch (e) { n = null; }
  return n ? { de: n, en: n } : { de: 'Fogwick', en: 'Fogwick' }; }
// ---------- Akte „Über andere“ ----------
function label(p, e, o, l) {
  const g = e.g, winter = (() => { try { return root.SIM.calendar().season === 3; } catch (er) { return false; } })();
  if (g === 'hi' && !winter) return TX('mn_l_hi2', null, l); if (g === 'ho' && !((p.interests || []).includes('angeln') && (o.interests || []).includes('angeln'))) return TX('mn_l_ho2', null, l);
  if (g === 'la' && !(o.interests || []).includes('musik')) return TX('mn_l_la2', null, l); if (g === 'aj' && !kind(o) && !kind(p)) return TX('mn_l_aj2', null, l);
  return TX('mn_l_' + g, null, l);
}
function satzVon(p, e, o, l) {   // ganzer Satz nur, wo er stimmt
  const n = { n: o.first }, g = e.g, m = M(), funk = m && m.st.find(x => (x.a === p.id && x.b === o.id) || (x.a === o.id && x.b === p.id));
  if (funk && funk.z === 3) return TX('mn_15', n, l);
  if (g === 'hi') { try { if (root.SIM.calendar().season === 3) return TX('mn_1', n, l); } catch (er) { /* egal */ } return ''; }
  if (g === 'cl') return TX('mn_2', n, l); if (g === 'ho') return label(p, e, o, 'de') === TX('mn_l_ho', null, 'de') ? TX('mn_3', n, l) : '';
  if (g === 'ar') return TX('mn_5', n, l); if (g === 'aj') return kind(o) ? TX('mn_6', n, l) : ''; if (g === 'ki') return TX('mn_7', n, l);
  if (g === 'la') return (o.interests || []).includes('musik') ? TX('mn_9', n, l) : ''; if (g === 'zs') return TX('mn_12', n, l); if (g === 'or') return TX('mn_13', n, l);
  if (g === 'st') { const t = root.GED ? root.GED.zeitWort({ k: 'st', d: e.d }, l) : ''; return TX('mn_14', { n: o.first, t }, l); }
  if (g === 'wv') { if (e.ge === 'kuchen' && e.v === o.id) return TX('mn_17', n, l); return ''; }
  return '';
}
function eintraege(p) {   // sichtbare Zeilen nach Nähe: „mag“ ab Vertrauter, „mag nicht“ ab Freund
  const lv = ST() ? ST().lvl(p) : 0, out = [], m = M();
  for (const e of aufraeumen(p)) { const o = pById(e.w); if (!o) continue;
    if (e.a > 0 && lv >= 2) out.push({ e, o, cls: e.g === 'ki' ? 'ki' : '', t: e.g === 'ki' ? TX('mn_mag', { n: o.first, l: TX('mn_l_ki') }) : TX('mn_mag', { n: o.first, l: label(p, e, o) }) });
    else if (e.a < 0 && lv >= 3 && !kind(p)) out.push({ e, o, cls: 'no', t: TX('mn_nicht', { n: o.first, l: label(p, e, o) }) });
    else if (e.a === 0 && lv >= 2) out.push({ e, o, cls: 'ok', t: TX('mn_wieder', { n: o.first }) }); }
  if (m && lv >= 2) for (const k of m.kk) { const oid = k.a === p.id ? k.b : k.b === p.id ? k.a : 0, o = oid && pById(oid); if (o) out.push({ e: { g: 'kk' }, o, cls: 'ki', t: TX('mn_kind', { n: o.first }), s: TX('mn_16', { n: o.first }) }); }
  return out;
}
function akteFr(id) {
  const p = pById(id); if (!p || story(p)) return ''; const L = eintraege(p); if (!L.length) return '';
  return '<h3>' + esc(TX('mn_h')) + '</h3><ul class="st-ua">' + L.map(x => { const s = x.s || satzVon(p, x.e, x.o);
    return '<li><button class="ghost ' + x.cls + '"' + (s ? ' data-stua="1"' : '') + '><i></i><span>' + esc(x.t) + '</span></button>' + (s ? '<p hidden>' + esc(en() ? '“' + s + '”' : '„' + s + '“') + '</p>' : '') + '</li>'; }).join('') + '</ul>';
}
// Antwort-Quelle für Frage 11 (Nachbar-Sätze, fragen.js): echte Meinung statt Muster-Satz
function satz(p) {
  if (!p || story(p)) return null; const L = aufraeumen(p).filter(e => e.a !== 0 && !(e.a < 0 && kind(p))); if (!L.length) return null;
  const e = L[(hash(p.id, day(), 77) * L.length) | 0], o = pById(e.w); if (!o) return null; const de = satzVon(p, e, o, 'de'), en_ = satzVon(p, e, o, 'en'); return de && en_ ? { de, en: en_, w: o.id } : null;
}
// ---------- alte Spielstände: aus rel ----------
function mig() {
  const m = M(), s = S(); if (!m || !s || m.mig) return; m.mig = 1;
  for (const p of s.people) { if (story(p) || Array.isArray(p.mn) || !p.rel) continue;
    const R = Object.keys(p.rel).map(id => [pById(id), p.rel[id]]).filter(x => x[0] && !story(x[0]));
    R.filter(x => x[1] > 60).sort((x, y) => y[1] - x[1]).slice(0, 2).forEach(([o]) => { const g = kind(p) && kind(o) ? 'ki' : grundMag(p, o); if (g && g !== 'hi' && g !== 'aj') setz(p, o, g, 1); });
    if (!kind(p)) { const n = R.filter(x => x[1] < -40 && !kind(x[0])).sort((x, y) => x[1] - y[1])[0]; if (n) setz(p, n[0], 'st', -1); }
    if (p.mn && !p.mn.length) delete p.mn; }
}
let hk = false;
(function warte(n) { try { if (!hk && root.G && root.G.on) { hk = true; root.G.on('event', e => { if (e && e.type === 'day') { try { tag(); } catch (er) { console.warn('MEIN tag', er); } } }); } } catch (e) { /* egal */ } if (!hk && n < 200) setTimeout(() => warte(n + 1), 250); })(0);
root.MEIN = { talk, meidet, akteFr, satz, mig, tag, eintraege, grundMag, grundNicht,
  dbg: { streit(a, b, g) { const A = pById(a), B = pById(b); if (!A || !B) return 0; setz(A, B, g || 'la', -1); const m = M(); m.st = m.st.filter(x => x.a !== A.id && x.b !== A.id); m.st.push({ a: A.id, b: B.id, g: g || 'la', z: 1, d: day() - 5, e0: day() - 5 }); delete m.cool[pk(A, B)]; return m.st.length; },
    schritt() { tag(); const m = M(); return m.st.map(x => x.z); }, mag(a, b, g) { const A = pById(a), B = pById(b); return A && B ? !!setz(A, B, g || 'cl', 1) : false; } } };
})(typeof window !== 'undefined' ? window : globalThis);
