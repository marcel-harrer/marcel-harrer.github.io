// Fogwick – Fragen und Kennenlernen: 40 Fragen in 7 Töpfen, Hand (3 Chips + 1 Ort-Chip), 1 Gespräch je Person und Tag,   // 30-FRAGEN
// lebende Antworten mit Notizzettel (zettel.js), Nachbarn erzählen, Gazette-Kleinanzeigen, „Gesehen:“-Zeile.
// Konzept: Fragen und Kennenlernen Konzept.md (B, C, E, F, G1). Texte: i18n-fragen.js (window.FRTXT).
// Speicher je Person (additiv, p.lw.v bleibt 1): L.q[n] = { d, c (Anzahl), k, o | de/en, z (Zettel-Stand beim Fragen), s (zuletzt gesehen), m },
// L.fh = { d, h: [n,n,n], o } (Hand des Tages), L.nz = [{ c, src: n|g|s, a, d, f, t }] (fremde Hinweise). Alte Antworten L.ans.w/j/g → Fragen 1/4/18.
(function (root) {
'use strict';
const SIM = () => root.SIM, S = () => root.SIM && root.SIM.S, LW = () => root.LW, Z = () => root.ZETTEL;
const en = () => root.LANG === 'en';
const day = () => (S() ? S().day || 0 : 0), hour = () => (S() ? (S().time || 0) * 24 : 12);
const tx = (k, o, l) => (Z() ? Z().tx(k, o, l) : k);
const tt = (k, o) => { try { return root.t ? root.t(k, o) : k; } catch (e) { return k; } };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const safe = (f, d) => { try { return f(); } catch (e) { console.warn('FRAGEN', e); return d; } };
const hash = (n, s) => { let h = (n * 2654435761 + (s || 0) * 40503) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const pById = id => { try { return SIM().personById(+id); } catch (e) { return null; } };
const bOf = id => { try { return id ? SIM().bOf(id) : null; } catch (e) { return null; } };
const DB = b => { try { return SIM().DB(b) || {}; } catch (e) { return {}; } };
const BD = tp => (SIM() && SIM().BDEF && SIM().BDEF[tp]) || null;
const nmT = tp => { try { return SIM().nm(tp); } catch (e) { return tp; } };
const iName = (i, l) => { const v = tt('s_i_' + i); return (l || (en() ? 'en' : 'de')) === 'en' ? v.toLowerCase() : v; };
const gap = (ax, ay, aw, ah, bx, by, bw, bh) => Math.max(0, bx - (ax + aw - 1), ax - (bx + bw - 1)) + Math.max(0, by - (ay + ah - 1), ay - (by + bh - 1));
const gapB = (a, b) => { const da = DB(a), db = DB(b); return gap(a.x, a.y, da.w || 1, da.h || 1, b.x, b.y, db.w || 1, db.h || 1); };
const offenB = b => !b.closed && b.betrieb !== 'leer' && !b.ohneWeg;
const lvl = p => (LW() ? LW().lvlK(p) : 0);
const pname = s => { try { return root.pName ? root.pName(s) : String(s).split(', {name}').join('').split(' {name}').join('').split('{name}').join(''); } catch (e) { return s; } };

// ------------------------------------------------------------------------------------------------ Katalog (B1): Topf, Zettel, Bedingung
const TOPF = { 0: [1, 2, 3, 4], 1: [5, 6, 7, 8, 9, 10, 11], 2: [12, 13, 14, 15, 16, 17], 3: [18, 19, 20, 21, 22, 23], 4: [24, 25, 26], 5: [27] };
const ORT = [28, 29, 30, 31, 32, 33], EREIGNIS = [34, 35, 36, 37, 38, 39, 40];
const KERN = [1, 3, 4, 5, 7, 11, 12, 13, 14, 16, 18, 24, 25];   // immer im Vorrat (Zettel-Fragen und Wege)
const potOf = n => { for (const k in TOPF) if (TOPF[k].includes(n)) return +k; return n <= 33 ? 'o' : 'e'; };
const istPaechter = p => !!(p.pacht || (Z() && Z().betriebB(p)));
const ZET = n => ({ 1: 'nah', 5: 'wohn', 7: 'ziel', 9: 'arbeit', 11: 'leute', 12: 'geld', 13: 'leute', 14: 'ziel', 16: 'stoer', 17: 'wohn', 18: 'ziel', 21: 'stoer', 34: 'nah', 35: 'nah', 36: 'arbeit', 39: 'wohn', 40: 'betrieb' }[n] || '');
const zetOf = (p, n) => (n === 4 || n === 29) ? (istPaechter(p) ? 'betrieb' : 'arbeit') : ZET(n);
const zMax = (n, lv) => { const t = [2, 3, 4, 5, 5, 5][lv] || 2, kl = typeof innerWidth !== 'undefined' && innerWidth <= 380 && innerHeight <= 700 ? 4 : 5; return Math.min(n === 7 ? 1 : n === 14 ? 4 : 5, t, kl); };
const erw = p => p.role === 'erwachsen' || ((p.age || 0) >= 18 && p.role !== 'rentner' && p.role !== 'schueler');
function passt(p, n) {   // Filter nach Alter/Lage
  if (n === 9 || n === 29 || n === 36) return !!p.job || !!p.pacht;
  if (n === 17) return S().people.some(q => q !== p && !q.gone && q.hh === p.hh);
  if (n === 23) return (p.age || 0) >= 18 && !(p.fam && p.fam.pa);
  if (n === 40) return istPaechter(p);
  if (n === 15) return (p.age || 0) >= 25;
  return true;
}
function vorrat(p) { const o = []; for (let k = 0; k <= 5; k++) for (const n of TOPF[k]) if ((KERN.includes(n) || hash(p.id, n * 7 + 3) < 0.72) && passt(p, n)) o.push(n); return o; }   // 26–30 je Person [S]

// ------------------------------------------------------------------------------------------------ Zustand, Migration (G1)
function init(p) {
  const W = LW(); if (!W) return null; const L = W.init(p); if (!L) return null;
  if (!L.q) { L.q = {}; const A = L.ans || {}; for (const [o, n] of [['w', 1], ['j', 4], ['g', 18]]) if (A[o] && (A[o].de || A[o].en)) L.q[n] = { d: A[o].d || 0, c: 1, de: A[o].de || A[o].en, en: A[o].en || A[o].de, alt: 1 }; }   // alte Antworten bleiben, Zettel kommt dazu; Herzen unverändert
  if (!L.nz) L.nz = [];
  return L;
}

// ------------------------------------------------------------------------------------------------ Ereignis- und Ort-Fragen (B3, B4)
const memD = (p, ks) => { let d = -1; for (const m of p.mem || []) if (ks.includes(m.k) && m.d > d) d = m.d; return d; };
function neubau(p) { const h = bOf(p.home); if (!h) return null; const d = day(); let best = null;
  for (const b of S().b) { if (b.built == null || d - b.built > 3 || b.closed) continue; const D = DB(b); if (D.road || D.land || D.cat === 'living' || D.cat === 'roads' || b === h || b.id === p.job || b.id === p.pacht) continue; const g = gapB(h, b), r = D.decor ? 5 : 10; if (g > 20) continue; if (!best || b.built > best.b.built) best = { b, g, r }; }
  return best; }
function ereignis(p) {   // höchstens 1 wartende Ereignis-Frage, die neueste/wichtigste gewinnt
  const L = p.lw, d = day(), q = n => (L.q[n] ? L.q[n].d : -1), o = [];
  if ((p.mood || 0) < -4 || (p.stress || 0) > 60) o.push([38, d, 9]);
  const k = Math.max(0, ...(p.lwE || []).filter(e => e.k === 'k' && !e.alt).map(e => e.d)); if (k && d - k <= 3 && q(37) < k) o.push([37, k, 8]);   // nur echte Siegel (keine stillen aus alten Ständen)
  const nb = neubau(p); if (nb && q(35) < nb.b.built) o.push([35, nb.b.built, 7, nb.b.t]);
  if (L.jd && L.jd.s > (L.st || 0) && d - L.jd.s <= 5 && q(36) < L.jd.s && passt(p, 36)) o.push([36, L.jd.s, 6]);
  const gb = memD(p, ['famGeburt', 'hochzeit']); if (gb >= 0 && d - gb <= 7 && q(39) < gb) o.push([39, gb, 5]);
  const ez = memD(p, ['einzug', 'umzug']); if (ez >= 0 && d - ez <= 5 && q(34) < ez) o.push([34, ez, 4]);
  if (istPaechter(p)) { const pd = memD(p, ['pacht']); if ((pd < 0 || d - pd >= 14) && d - q(40) >= 14) o.push([40, pd, 3]); }
  o.sort((a, b) => b[2] - a[2] || b[1] - a[1]); return o[0] ? { n: o[0][0], o: o[0][3] ? { b: 't:' + o[0][3] } : null } : null;
}
const tileOf = p => [Math.floor((p.x || 0) / 16), Math.floor((p.y || 0) / 16)];
function ortFrage(p) {   // vierter Chip: nur wenn es gerade passt
  const a = p.act || {}, h = hour(), out = p.st === 'out', [tx0, ty0] = tileOf(p), Sx = S();
  if (Sx.fest && a.type === 'fest') return 32;
  if (a.type === 'arbeit' && (p.job || p.pacht)) return 29;
  if (out && Sx.b.some(b => b.betrieb === 'leer' && !b.closed && gap(tx0, ty0, 1, 1, b.x, b.y, DB(b).w || 1, DB(b).h || 1) <= 1)) return 28;
  const allein = !(p.talkT > 0) && !Sx.people.some(q => q !== p && q.st === 'out' && Math.abs((q.x || 0) - (p.x || 0)) + Math.abs((q.y || 0) - (p.y || 0)) < 28);
  if (out && allein && a.type === 'freizeit' && (a.fl || ['park', 'bank', 'brunnen'].includes((bOf(a.bid) || {}).t))) return 33;
  if (out && (h >= 22 || h < 5)) return 30;
  if ((Sx.rainT || 0) > 0 && out) return 31;
  return 0;
}

// ------------------------------------------------------------------------------------------------ Hand (B2): 3 Chips + Ort-Chip
function sig(p, n) { const k = zetOf(p, n); if (!k) return ''; const L = p.lw; return Z().rows(k === 'ziel' ? 'ziel' : k, p, lvl(p), { max: zMax(n, lvl(p)), alt: L.q[n] && L.q[n].m, nz: L.nz }).map(r => r.ic[0] + r.id).join(','); }
function hand(p) {
  const L = p.lw, d = day(); if (L.fh && L.fh.d === d && L.fh.v === 2) return L.fh;
  const lv = lvl(p), V = vorrat(p), neu = V.filter(n => !L.q[n] && potOf(n) <= lv), h = [], o = {}, add = n => { if (n && !h.includes(n)) h.push(n); };
  if ((p.mood || 0) < -4) add(38);
  neu.sort((a, b) => potOf(b) - potOf(a) || a - b); add(neu.find(n => !h.includes(n)));   // wichtigste nie gestellte der höchsten offenen Stufe
  const leb = Object.keys(L.q).map(Number).filter(n => zetOf(p, n) && passt(p, n) && (potOf(n) === 'e' || potOf(n) === 'o' ? false : potOf(n) <= lv));
  const geaendert = leb.find(n => !h.includes(n) && L.q[n].z != null && safe(() => sig(p, n), L.q[n].z) !== L.q[n].z);
  add(geaendert || neu.find(n => !h.includes(n)));
  const ev = ereignis(p); if (ev && !h.includes(ev.n)) { add(ev.n); if (ev.o) o[ev.n] = ev.o; }
  const rest = V.filter(n => potOf(n) <= lv && !h.includes(n)); let tries = 0;
  while (h.length < 3 && rest.length && tries++ < 20) { const i = Math.floor(hash(p.id * 31 + d, h.length + tries) * rest.length); add(rest.splice(i, 1)[0]); }
  if (h.length < 3) { for (const n of leb) if (h.length < 3) add(n); if (h.length < 3) add(3); }   // nie stumm: lebende Fragen + „Wie war dein Tag?“
  L.fh = { d, v: 2, h: h.slice(0, 3), o };
  return L.fh;
}

// ------------------------------------------------------------------------------------------------ Antworten (F): Schlüssel + Werte (sprachneutral), LW-Sätze als de/en
const ABC = ['a', 'b', 'c'];
const R = v => (typeof v === 'string' && v.indexOf('t:') === 0 ? nmT(v.slice(2)) : typeof v === 'string' && v.indexOf('i:') === 0 ? iName(v.slice(2)) : typeof v === 'string' && v.indexOf('k:') === 0 ? (LW() ? LW().tx(v.slice(2)) : '') : v);
const resolve = o => { const r = {}; for (const k in o || {}) r[k] = R(o[k]); return r; };
const both = f => { const ol = root.LANG; const out = {}; for (const l of ['de', 'en']) { root.LANG = l; try { out[l] = f(l); } catch (e) { out[l] = ''; } } root.LANG = ol; return out; };
const naechsteB = (h, test) => { let best = 1e9, bb = null; for (const b of S().b) { if (b === h || !test(b)) continue; const g = gapB(h, b); if (g < best) { best = g; bb = b; } } return bb ? { b: bb, g: best } : null; };
const fehltInt = p => (p.interests || []).find(k => !S().b.some(b => offenB(b) && (DB(b).tags || []).includes(k))) || '';
const hatInt = p => { const h = bOf(p.home); if (!h) return null; return naechsteB(h, b => offenB(b) && !DB(b).decor && (DB(b).tags || []).some(t => (p.interests || []).includes(t)) && DB(b).cat !== 'living'); };
const zyk = (L, n, mood) => mood < -4 ? 'c' : ABC[((L.q[n] ? L.q[n].c : 0) + Math.floor(hash(L.st || 1, n) * 3)) % 3];
const zyk2 = (L, n, ks) => ks[((L.q[n] ? L.q[n].c : 0) + Math.floor(hash(L.st || 1, n) * ks.length)) % ks.length];
function nachbar(p) {   // Nachbar/in im selben Haus oder bis 3 Felder weiter, fester Würfel je Tag
  const h = bOf(p.home); if (!h) return null; const W = LW(), c = [];
  for (const q of S().people) { if (q === p || q.gone || q.main || q.hh === p.hh || !q.home || !W.hat(q)) continue; const hq = bOf(q.home); if (!hq) continue; if (hq === h || gapB(h, hq) <= 3) c.push(q); }
  if (!c.length) return null; c.sort((a, b) => a.id - b.id); return c[Math.floor(hash(p.id, day()) * c.length)];
}
const NB = { job: 'job', geld: 'geld', kaufgeld: 'kauf', kauf: 'kauf', platzH: 'platz', zuhauseF: 'platz', platzL: 'platzL', fach: 'platzL', traum: 'traum', freunde: 'freunde', paar: 'freunde', ruhig: 'ruhig', stille: 'ruhig', wunsch: 'wunsch', dabei: 'wunsch' };
const FALSCH = ['geld', 'freunde', 'ruhig', 'traum', 'job'];
function antwort(p, n, ev) {   // → { k, o } | { de, en } ; Nebenwirkungen (Nachbar-Hinweis) in ctx
  const L = p.lw, W = LW(), lv = lvl(p), m = p.mood || 0, zf = !!L.zf, j = bOf(p.job), h = bOf(p.home), A = { k: '', o: {} }, K = x => { A.k = 'fr_q' + n + x; return A; };
  switch (n) {
    case 1: { if (m < -4) return K('c'); if (p.wish && BD(p.wish) && !zf && lv >= 1) { A.o.b = 't:' + p.wish; return K('b'); } const i = fehltInt(p) || (p.interests || [])[0]; if (!i) return K('c'); A.o.i = 'i:' + i; return K('a'); }
    case 3: return K(m > 4 ? 'a' : m < -4 ? 'c' : zyk2(L, n, ['b', 'a']));
    case 4: { if (p.role === 'rentner') return both(() => W.tx('lw_a_jrente')); if (p.role === 'schueler' || (p.age || 0) < 18) return both(l => W.tx('lw_a_jschule', { i: iName((p.interests || [])[0] || 'musik', l) }));
      if (p.pacht) { const b = bOf(p.pacht); return K(b && DB(b).cat === 'industry' ? 'p' : 'pd'); }
      if (j) { A.o.b = 't:' + j.t; return K(Z().jobPasst(p) ? 'a' : 'b'); } return K('c'); }
    case 5: { const ws = safe(() => SIM().wohnSit(p), {}) || {}; return K(ws.id === 'eng' && ws.why !== 's_ws_teuer' ? 'b' : ws.id === 'not' || ws.why === 's_ws_teuer' ? 'c' : 'a'); }
    case 6: { if (m < -4) return K('c'); const hb = hatInt(p); if (hb && zyk2(L, n, ['b', 'a']) === 'b') { A.o.b = 't:' + hb.b.t; return K('b'); } const i = fehltInt(p) || (p.interests || [])[0]; if (!i) { if (hb) { A.o.b = 't:' + hb.b.t; return K('b'); } return K('c'); } A.o.i = 'i:' + i; return K('a'); }
    case 7: { if (zf && lv < 4) return K('c'); const v = zyk2(L, n, ['a', 'b']); return both(l => (v === 'b' ? tx('fr_q7b', { z: W.zielSatz(p, l) }, l) : W.zielSatz(p, l))); }
    case 8: { const hb = hatInt(p), v = m < -4 ? 'b' : zyk(L, n, 0); if (v === 'c' && hb) { A.o.b = 't:' + hb.b.t; return K('c'); } return K(v === 'c' ? 'a' : v); }
    case 9: { if (!j || !h) return K('a'); const g = gapB(h, j), bus = S().b.some(b => b.t === 'bushalt' || b.t === 'stadtbus'); return K(g <= 6 ? 'a' : g > 12 && !bus ? 'c' : 'b'); }
    case 10: { if (m < -4) return K('c'); const fb = h && naechsteB(h, b => offenB(b) && DB(b).cat === 'food'); if (fb) { A.o.b = 't:' + fb.b.t; return K('a'); } return K('b'); }
    case 11: { const B = nachbar(p); if (!B) { A.k = 'fr_nb_keiner'; return A; } W.init(B); const sk = safe(() => W._sagtKeys(B, 0), null), o = sk && sk.o; let c = o && !o.zeit ? o.c : '', f = 0;
      if (c && hash(p.id * 13 + B.id, day()) < 0.2) { c = FALSCH.find(x => x !== c && !(W.KAP[W.curSet(B)] || []).includes(x)) || c; f = 1; }   // 1 von 5: falsch geraten (Attrappe)
      const key = c && NB[c] ? 'fr_nb_' + NB[c] + (NB[c] === 'kauf' && B.sex !== 'm' ? '_w' : '') : 'fr_nb_nichts'; A.k = key; A.o.b = B.first; A.nb = c ? { pid: B.id, c, f } : null; return A; }
    case 12: { const bank = safe(() => { const v = SIM().bankB; return (typeof v === 'function' ? v() : v) || null; }, null); const ok = safe(() => W._cond(p, 'geld', 0).ok, false); return K(ok ? 'a' : !bank ? 'c' : 'b'); }
    case 13: { const F = Z().rel2(p); if (F.length >= 2) { const g = x => (x.sex === 'm' ? 'm' : 'f'); if (g(F[0]) === 'm' && g(F[1]) === 'f') F.reverse(); A.o.f1 = F[0].first; A.o.f2 = F[1].first; K('a'); const sx = g(F[0]) + g(F[1]); if (sx !== 'fm') A.k += '_' + sx; return A; } if (F.length === 1) { A.o.f1 = F[0].first; return K('b'); } return K('c'); }
    case 14: { if (zf && lv < 4) return K('c'); const sk = safe(() => W._sagtKeys(p, 2), null); if (!sk || !sk.o) return K('b'); if (sk.o.zeit) return K('b'); return both(() => { const s = W.sagt ? W.sagt(p, 2) : []; return s[s.length - 1] || tx('fr_q14c'); }); }
    case 15: return K(p.role === 'rentner' ? 'c' : zyk2(L, n, ['a', 'b']));
    case 16: { const s = Z().stoerSet(p); A.m = s; return K(s.includes('laerm') ? 'a' : s.includes('miete') || s.includes('steuer') ? 'b' : 'c'); }
    case 17: { const ws = safe(() => SIM().wohnSit(p), {}) || {}, kid = S().people.some(q => q.hh === p.hh && q !== p && (q.age || 0) < 14), arm = !safe(() => W._cond(p, 'geld', 0).ok, true); return K(kid && arm && p.role === 'erwachsen' ? 'c' : ws.id === 'eng' ? 'b' : 'a'); }
    case 18: { if (zf && lv < 4) return K('c'); if (L.done) return K('b'); return both(() => (W.sagt ? W.sagt(p, 3).join(' ') : '') || tx('fr_q18b')); }
    case 19: { if ((p.geld || 0) < 0 || (p.stress || 0) > 55) return K('a'); if (j && zyk2(L, n, ['b', 'c']) === 'b') { A.o.b = 't:' + j.t; return K('b'); } return K('c'); }
    case 21: { const mi = (Z().stoerSet(p) || []).includes('miete'); A.m = Z().stoerSet(p); return K(mi ? 'b' : zyk2(L, n, ['a', 'c'])); }
    case 22: { if ((S().queue || []).length && zyk2(L, n, ['c', 'a']) === 'c') return K('c'); const cnt = {}; for (const w of S().wishes || []) cnt[w.t] = (cnt[w.t] || 0) + 1; const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
      if (top && BD(top)) { A.o.b = 't:' + top; return K('a'); } return K('b'); }
    case 23: { const c = p.crush && pById(p.crush); if (c && c.crush === p.id) { A.o.f1 = c.first; return K('a'); } return K(c ? 'c' : 'b'); }
    case 24: { const set = W.curSet(p), i = (L.kap || []).findIndex(Boolean); if (i >= 0 && zyk2(L, n, ['a', 'b', 'c']) !== 'c') { A.o.k = 'k:lw_k_' + set + i; return K('a'); } return K(zyk2(L, n, ['b', 'c'])); }
    case 25: { const d = day(), st = S().people.filter(q => q !== p && !q.gone && !q.main && q.lw && W.hat(q) && lvl(q) >= 1 && !q.lw.done && d - Math.max(q.lw.st || 0, ...q.lw.kap) > 14);
      if (st.length && zyk2(L, n, ['a', 'a', 'b', 'c']) === 'a') { const q = st[Math.floor(hash(p.id, d) * st.length)]; A.o.f1 = q.first; A.zu = q.id; return K('a'); } return K(zyk2(L, n, ['b', 'c'])); }
    case 28: return K(W.artOf(p) === 'laden' ? 'a' : zyk2(L, n, ['b', 'c']));
    case 29: { const b = bOf(p.pacht || p.job); if (b && (DB(b).jobs || 1) > (b.staff || 0)) return K('b'); if (p.pacht && !(L.pl > 0)) return K('c'); return K('a'); }
    case 30: return K(Z().stoerSet(p).includes('laerm') || (p.stress || 0) > 50 ? 'b' : zyk2(L, n, ['a', 'c']));
    case 31: return K(!S().b.some(b => ['bank', 'park'].includes(b.t)) ? 'c' : zyk2(L, n, ['a', 'b']));
    case 35: { const nb = neubau(p); if (!nb) return K('b'); A.o.b = 't:' + nb.b.t; const D = DB(nb.b); if (nb.g > nb.r) return K('c'); const pa = (D.tags || []).some(t => (p.interests || []).includes(t)) || p.wish === nb.b.t; return K(pa ? (p.sex === 'm' ? 'am' : 'a') : 'b'); }
    case 36: return K(Z().jobPasst(p) ? 'a' : Z().jobTage(p) <= 2 ? 'b' : 'c');
    case 37: { const set = W.curSet(p), i = (L.kap || []).reduce((b, x, k) => (x && (b < 0 || x > L.kap[b]) ? k : b), -1); const why = i >= 0 ? L.why[i] : ''; const bw = why && S().b.find(b => b.t === why && b.built != null && day() - b.built <= 15);
      if (i >= 0 && W.jobWeg && W.KAP[set] && W.jobWeg(p, W.KAP[set][i])) { A.o.k = 'k:lw_k_' + set + i; return K('d'); } if (bw) { A.o.b = 't:' + why; return K('a'); } if (i >= 0) A.o.k = 'k:lw_k_' + set + i;   /* 31-BUG: Stelle weg → ehrliche Antwort statt Strahlen */ return K(i >= 0 ? zyk2(L, n, ['c', 'b']) : 'b'); }
    case 38: { if ((p.geld || 0) < 0 || !safe(() => W._cond(p, 'geld', 0).ok, true) && (p.stress || 0) > 40) return K('a'); const jw = (p.mem || []).filter(x => x.k === 'jobweg').pop(); if (jw && jw.t) { A.o.b = 't:' + jw.t; return K('b'); } return K('c'); }
    case 39: { const gb = memD(p, ['hochzeit']), kb = memD(p, ['famGeburt']); if (gb > kb) return K('c'); const kid = S().people.filter(q => q.hh === p.hh && (q.age || 0) < 2).sort((a, b) => b.id - a.id)[0]; if (!kid) return K('c'); A.o.f1 = kid.first; const ws = safe(() => SIM().wohnSit(p), {}) || {}; return K(ws.id === 'eng' ? 'b' : 'a'); }
    case 40: { const pl = L.pl || 0, set = W.curSet(p); if (set === 'pacht' && pl >= 14) return K('c'); return K(pl >= 7 ? 'a' : 'b'); }
    default: return K(zyk(L, n, m));   // 2, 20, 26, 27, 32, 33, 34
  }
}
const label = (p, n, o, l) => n === 4 && !p.job && !p.pacht && p.role === 'erwachsen' ? tx('fr_q4o', null, l) : n === 39 && memD(p, ['hochzeit']) > memD(p, ['famGeburt']) ? tx('fr_q39h', null, l) : tx('fr_q' + n, resolve(o), l);
const satzOf = e => (e.k ? pname(tx(e.k, resolve(e.o))) : e[en() ? 'en' : 'de'] || e.de || e.en || '');

// ------------------------------------------------------------------------------------------------ Fragen stellen (1 Gespräch je Person und Tag, +2 Herz bis 39)
function fragen(id, n) {
  const p = pById(id), W = LW(); if (!p || !W || !W.hat(p)) return null; const L = init(p), d = day(); if (!L || L.fq === d) return null; n = +n;
  const H = hand(p), ort = ortFrage(p); if (!H.h.includes(n) && n !== ort) return null;
  const a = antwort(p, n), alt = L.q[n] || {}, e = { d, c: (alt.c || 0) + 1 };
  if (a.k) { e.k = a.k; e.o = a.o; } else { e.de = a.de; e.en = a.en; }
  if (a.m) e.m = a.m; if (H.o && H.o[n]) e.lo = H.o[n];
  L.q[n] = e; L.fq = d;
  if (a.nb) { const B = pById(a.nb.pid); if (B && B.lw) { init(B); B.lw.nz = B.lw.nz.filter(x => !(x.c === a.nb.c && x.src === 'n')).concat([{ c: a.nb.c, src: 'n', a: p.first, d, f: a.nb.f || 0 }]).slice(-6); } }   // Nachbarn erzählen: Zeile in Bs Zettel
  if (zetOf(p, n)) e.z = safe(() => sig(p, n), '');
  if (n === 4 && p.role === 'erwachsen' && Z().wunschTyp(p) && lvl(p) >= (L.zf ? 4 : 1)) L.wk = 1;   // 28-STELLE: Wunschberuf jetzt bekannt (wie LW.fragen 'j')
  if (n === 7 && !L.zf && lvl(p) >= 1) L.zk = 1;
  const cap = W.CFG.rede; if ((p.fav || 0) < cap) p.fav = Math.min(cap, (p.fav || 0) + W.CFG.frage); p.favMax = Math.max(p.favMax || 0, p.fav || 0);
  safe(() => root.PEOPLE.mem(p, 'lwFrage', { q: 'n', n, sx: p.sex }));
  safe(() => SIM().bubble(p, lvl(p) >= 1 ? 'nett' : 'idee', false)); safe(() => root.SIM.stat('lwFrage'));
  CACHE.delete(p.id); return satzOf(e);
}
function memText(m) { return tx('fr_m', { q: tx('fr_q' + m.n).replace(/\{b\}/g, '…') }); }

// ------------------------------------------------------------------------------------------------ „Gesehen:“ (E5) – beim Öffnen der Karte, selten (1 von 4 Tagen), nur wenn die Lage stimmt
const strasse = p => { const h = bOf(p.home); const v = h && root.VIERTEL && safe(() => VIERTEL.of(h.id), null); return (v && v.name) || ''; };
function gesehen(p) {
  const L = p.lw, d = day(); if (L.gsd === d) return; L.gsd = d; if (hash(p.id * 3 + 1, d) >= 0.25) return;
  const a = p.act || {}, h = hour(), out = p.st === 'out', [x0, y0] = tileOf(p), j = bOf(p.job), hm = bOf(p.home); let k = '', c = '';
  const pb = p.pacht && bOf(p.pacht);
  if (pb && h >= 17 && gap(x0, y0, 1, 1, pb.x, pb.y, DB(pb).w || 1, DB(pb).h || 1) <= 2) { k = 'schild'; c = 'kauf'; }
  else if (out && S().b.some(b => b.betrieb === 'leer' && !b.closed && gap(x0, y0, 1, 1, b.x, b.y, DB(b).w || 1, DB(b).h || 1) <= 1)) { k = 'leer'; c = 'platzL'; }
  else if (out && a.type === 'freizeit' && h >= 17 && (a.fl || ['park', 'bank', 'brunnen'].includes((bOf(a.bid) || {}).t))) { k = 'bank'; c = 'freunde'; }
  else if (out && (h >= 22 || h < 5)) { k = 'nacht'; c = 'ruhig'; }
  else if (out && a.type === 'weg' && h >= 6 && h < 10 && j && hm && gapB(hm, j) > 10) { k = 'weg'; c = 'wunsch'; }
  if (!k) return; L.gs = { k, s: strasse(p), d }; L.nz = L.nz.filter(x => x.src !== 's').concat([{ c, src: 's', d, t: k }]).slice(-6);
}

// ------------------------------------------------------------------------------------------------ Gazette-Kleinanzeigen (E2/E4): 2–3 Zeilen je Ausgabe, ohne Namen, mit Straße
const KA = { traum: 'traum', platzH: 'platz', zuhauseF: 'platz', fach: 'fach', freunde: 'freunde', kauf: 'kauf', kaufgeld: 'kauf', ruhig: 'ruhig', stille: 'ruhig', platzL: 'platzL', job: 'job' };
function kleinanzeigen() {
  const W = LW(); if (!W || !S()) return []; const d = day(), c = [];
  for (const p of S().people) { if (p.gone || p.main || !W.hat(p) || !p.home) continue; W.init(p); const sk = safe(() => W._sagtKeys(p, 0), null), o = sk && sk.o; if (!o || o.zeit || !KA[o.c]) continue; c.push({ pid: p.id, c: o.c, w: hash(p.id, d * 5 + 1) }); }
  c.sort((a, b) => a.w - b.w); const used = new Set(), ust = new Set(), out = [];
  for (const pass of [0, 1]) for (const x of c) { if (out.length >= 3 || (pass && out.length >= 2)) break; const k = KA[x.c], st = strasse(pById(x.pid)); if (used.has(k) || (!pass && st && ust.has(st))) continue; used.add(k); if (st) ust.add(st); out.push({ pid: x.pid, c: x.c, k: 'fr_ka_' + k }); }   // erst verschiedene Straßen, dann auffüllen
  return out.length >= 2 ? out : out.length && hash(d, 77) < 0.5 ? out : [];
}
function klText(x, l) { const p = pById(x.pid), s = p ? strasse(p) : '', b = p && p.pacht && bOf(p.pacht); let t = tx(x.k, { s: s || '{s}', g: b ? nmT(b.t) : (l === 'en' ? 'Workshop' : 'Werkstatt') }, l); if (!s) t = t.replace(/[ ,]*\{s\}[.:]?/g, x.k === 'fr_ka_kauf' ? ':' : '.').replace(/\.\./g, '.'); return t; }
function klHtml(list) {   // aus momente.js gzOpen; wer gelesen wurde, bekommt die Zeile „stand in der Gazette“
  if (!list || !list.length) return ''; const d = day();
  for (const x of list) { const p = pById(x.pid); if (p && p.lw) { init(p); if (!p.lw.nz.some(y => y.src === 'g' && y.c === x.c)) p.lw.nz = p.lw.nz.concat([{ c: x.c, src: 'g', d }]).slice(-6); } }
  return '<div class="fr-kl"><h4>' + esc(tx('fr_ka_h')) + '</h4>' + list.map(x => '<p>' + esc(klText(x, en() ? 'en' : 'de')) + '</p>').join('') + '</div>';
}

// ------------------------------------------------------------------------------------------------ Akte, Reiter „Auf ein Wort“ (C5)
const CACHE = new Map(); let PEND = null;
const ZZK = c => ({ traum: 'fr_zz_traum0', platzH: 'fr_zz_platzH', schule: 'fr_zz_schule' }[c] || 'fr_zz_' + c);
const q1 = s => (en() ? '“' + s + '”' : '„' + s + '“');
function zeileHtml(r, key, neu) {
  const img = '<img src="' + Z().icon(r.ic, r.blass) + '" alt="" width="16" height="16">', t = '<span><b>' + esc(r.t) + '</b>' + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + '</span>';
  return r.ring ? '<button class="fr-zr tap' + (neu ? ' neu' : '') + '" data-frr="' + key + '" aria-label="' + esc(tx('fr_zt_zeigen')) + '">' + img + t + '<i class="fr-zg">' + esc(tx('fr_zt_zeigen')) + '</i></button>' : '<div class="fr-zr' + (neu ? ' neu' : '') + '">' + img + t + '</div>';
}
function html(pid, F, opts) {
  opts = opts || {}; const p = pById(pid), W = LW(); if (!p || !W || !F) return '';
  const ck = CACHE.get(p.id), now = performance.now(), ks = (opts.gsQ || '') + '|' + (opts.stelle || '') + '|' + root.LANG + '|' + (typeof innerWidth !== 'undefined' ? innerWidth + 'x' + innerHeight : '');
  if (ck && now - ck.t < 1500 && ck.k === ks) return ck.h;
  const L = init(p), d = day(), lv = lvl(p), heute = L.fq === d; safe(() => gesehen(p));
  const H = hand(p), ort = opts.gsQ ? 0 : ortFrage(p), chips = H.h.slice(); RINGS.clear(); const pend = [];
  const chip = n => { const e = L.q[n], neu = !e, stift = e && e.z != null && zetOf(p, n) && safe(() => sig(p, n), e.z) !== e.z, lab = label(p, n, (H.o && H.o[n]) || null);
    return '<button class="fr-c' + (heute ? ' aus' : '') + '" data-frq="' + n + '"' + (heute ? ' disabled' : '') + '>' + (neu || stift ? '<img class="fr-dot" src="' + Z().icon(neu ? 'neu' : 'stift') + '" alt="" width="8" height="8">' : '') + '<span>' + esc(lab) + '</span></button>'; };
  let h = '<div class="fr"><div class="fr-hand">' + chips.map(chip).join('') + (opts.gsQ ? '<div class="fr-gs">' + opts.gsQ + '</div>' : ort ? chip(ort).replace('fr-c', 'fr-c ort') : '') + '</div>';
  h += '<p class="fr-hint">' + esc(heute ? tx('fr_morgen') : tx('fr_hint', { n: p.first })) + '</p>';
  // Was {n} dir erzählt hat
  const E = Object.keys(L.q).map(Number).sort((a, b) => (L.q[b].d - L.q[a].d) || b - a);
  h += '<h3 class="fr-h">' + esc(tx('fr_zt_h', { n: p.first })) + '</h3><div class="fr-list">';
  if (!E.length) h += '<p class="fr-leer">' + esc(tx('fr_zt_leer', { n: p.first })) + '</p>';
  const shown = new Set();
  for (const n of E) { const e = L.q[n], k = zetOf(p, n); let z = '';
    if (k && shown.has(k) && k !== 'ziel') { /* gleicher Zettel schon weiter oben (neuere Frage) */ }
    else if (k) { shown.add(k); const max = zMax(n, lv), all = Z().rows(k, p, lv, { max: k === 'ziel' ? max : 0, alt: e.m, nz: L.nz }), rows = all.slice(0, max), seen = (e.s || '').split(',');
      const tk = { ziel: 'fr_zt_ziel', geld: 'fr_zt_ziel', nah: 'fr_zt_nah', wohn: 'fr_zt_wohn', arbeit: 'fr_zt_arbeit', betrieb: 'fr_zt_betrieb', leute: 'fr_zt_leute', stoer: 'fr_zt_stoer' }[k];
      z = '<div class="fr-z"><b class="fr-zt">' + esc(tx(tk)) + '</b>' + rows.map((r, i) => { const key = n + ':' + i; if (r.ring) RINGS.set(key, r.ring); const neu = r.ic === 'ok' && e.s != null && !seen.includes('o' + r.id); return zeileHtml(r, key, neu); }).join('') +
        (all.length > rows.length || (k === 'ziel' && lv < 3 && (W.KAP[W.curSet(p)] || []).length > rows.length) ? '<div class="fr-zr mehr"><img src="' + Z().icon('frage') + '" alt="" width="16" height="16"><span><small>' + esc(tx('fr_zt_mehr', { n: p.first })) + '</small></span></div>' : '') + '</div>';
      pend.push([n, rows.filter(r => r.ic === 'ok').map(r => 'o' + r.id).join(',')]); }
    h += '<div class="fr-e"><div class="fr-eq"><span>' + esc(label(p, n, e.lo || null)) + '</span><small>' + esc(safe(() => W.datum(e.d), '')) + '</small></div><p class="fr-es">' + esc(q1(satzOf(e))) + '</p>' + z + '</div>'; }
  h += '</div>';
  // Was man über {n} hört (Nachbarn, Gazette, Gesehen) – bestätigt die Person es selbst, verschwindet die Zeile hier
  const zq = [7, 14, 18].some(n => L.q[n]) && !L.zf, nz = (L.nz || []).slice().reverse().filter((x, i, a) => a.findIndex(y => y.c === x.c) === i && !(zq && !x.f && x.src !== 's')).slice(0, 3);
  if (nz.length) h += '<h3 class="fr-h">' + esc(tx('fr_zt_gehoert', { n: p.first })) + '</h3><div class="fr-z fr-nz">' + nz.map(x => x.src === 's' ? zeileHtml({ ic: 'fuss', t: tx('fr_gs_' + x.t, { s: (L.gs && L.gs.s) || '' }).replace(/\s+$/, ''), sub: tx('fr_zt_gesehen').replace(/:$/, ''), blass: 0 }, '', false) : zeileHtml({ ic: 'kreis', blass: 1, t: tx(ZZK(x.c)), sub: x.src === 'g' ? tx('fr_zt_gazette') : tx('fr_zt_sagt', { a: x.a || '' }) }, '', false)).join('') + '</div>';
  h += (opts.stelle || '') + '</div>';
  PEND = { pid: p.id, l: pend }; CACHE.set(p.id, { t: now, k: ks, h }); if (CACHE.size > 12) CACHE.delete(CACHE.keys().next().value);
  return h;
}
const RINGS = new Map();
function bind(box, pid, redraw) {
  if (!box) return; const p = pById(pid);
  box.querySelectorAll('[data-frq]').forEach(b => b.onclick = () => { if (b.disabled) return; fragen(pid, b.dataset.frq); safe(() => root.SND && SND.play('klick')); redraw && redraw(); });
  box.querySelectorAll('[data-frr]').forEach(b => b.onclick = () => { const r = RINGS.get(b.dataset.frr); if (!r) return; safe(() => root.SND && SND.play('klick')); const m = safe(() => root.ui && ui.akteMerk ? ui.akteMerk() : null, null); safe(() => root.ui && ui.close()); Z().zeigen(r, safe(() => root.ui && !ui.open ? m : null, null)); /* 32-NAH2: danach zurück zur Akte */ safe(() => root.SIM.stat('frZeigen')); });
  if (PEND && p && PEND.pid === p.id) { const P0 = PEND; PEND = null; setTimeout(() => { const L = p.lw; if (!L || !L.q) return; for (const [n, s] of P0.l) if (L.q[n]) L.q[n].s = s; }, 1400); }   // Tinten-Strich nur einmal
}

// ------------------------------------------------------------------------------------------------ Stil (eigener <style>, passt zum Papier der Akte)
function css() { if (typeof document === 'undefined' || document.getElementById('fr-css')) return; const st = document.createElement('style'); st.id = 'fr-css'; st.textContent =
  '.fr-hand{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;padding:2px 0 3px}' +
  '.fr-c{position:relative;min-height:44px;padding:3px 8px 3px 10px;text-align:left;font-size:15px;line-height:1.08;display:flex;align-items:center}.fr-c span{display:block;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}' +
  '.fr-c .fr-dot{position:absolute;top:3px;right:3px;width:8px;height:8px;image-rendering:pixelated}.fr-c.aus{opacity:.55}.fr-c.ort{border-style:dashed}' +
  '.fr-gs .lw-qi button{min-height:44px;font-size:15px;line-height:1.08;padding:3px 8px}.fr-gs:has(.lw-ans){grid-column:1/-1}.fr-gs .lw-ans{margin:2px 0 0 4px;font-size:15px}' +
  '.fr-hint{margin:2px 0 2px;font-size:14px;opacity:.78;line-height:1.15}.fr-h{margin:6px 0 2px;font-size:17px}.fr-leer{font-size:15px;opacity:.75;margin:2px 0}' +
  '.fr-e{border-top:1px dashed rgba(120,80,40,.35);padding:4px 0 5px}.fr-e:first-child{border-top:0}.fr-eq{display:flex;justify-content:space-between;gap:8px;font-size:13px;opacity:.72;line-height:1.1}.fr-eq small{flex:none;font-size:13px}' +
  '.fr-es{margin:1px 0 2px;font-size:16px;font-style:italic;line-height:1.15;max-width:34em}' +
  '.fr-z{margin:2px 0 0 8px;padding:3px 6px 3px 6px;background:#fbf4df;border:1px solid #d9c49a;border-left:3px solid #c9a46a;box-shadow:1px 1px 0 rgba(90,60,20,.15);color:#3a2410}' +
  '.fr-zt{display:block;font-size:13px;letter-spacing:.02em;color:#7a5a30;margin-bottom:1px}' +
  '.fr-zr{display:flex;align-items:flex-start;gap:6px;min-height:24px;width:100%;padding:2px 0;margin:0;background:none;border:0;box-shadow:none;text-align:left;color:inherit;font:inherit;border-radius:0}' +
  '.fr-zr img{flex:none;width:16px;height:16px;image-rendering:pixelated;margin-top:1px}.fr-zr span{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.1}.fr-zr b{font-weight:400;font-size:15px}.fr-zr small{font-size:12px;opacity:.72}' +
  '.fr-zr.tap{cursor:pointer;min-height:28px}.fr-zr.tap .fr-zg{flex:none;font-style:normal;font-size:12px;color:#7a5a30;border:1px solid #c9a46a;border-radius:3px;padding:0 4px;line-height:16px;margin-top:1px;background:#fff8e6}' +
  '.fr-zr.mehr small{font-style:italic}.fr-nz{margin-left:0}' +
  '.fr-zr.neu img{animation:frInk .45s steps(6) 1}@keyframes frInk{0%{clip-path:inset(0 100% 0 0)}100%{clip-path:inset(0 0 0 0)}}' +
  '.mo-np .fr-kl{margin-top:6px;border-top:1px solid #3a2a18;padding-top:3px}.mo-np .fr-kl h4{margin:0 0 2px;font-size:14px;letter-spacing:.08em;text-transform:uppercase;color:#1a120a}.mo-np .fr-kl p{margin:0 0 2px;font-size:13px;line-height:1.18;color:#3a2a18;font-style:italic}' +
  '@media (max-width:380px) and (max-height:700px){.fr-c{font-size:13px;min-height:40px}.fr-es{font-size:15px}.fr-zr b{font-size:14px}}' +
  '@media (max-height:480px) and (min-width:640px){.fr{display:grid;grid-template-columns:minmax(124px,31%) minmax(0,1fr);gap:0 8px;align-items:start}.fr-hand{grid-template-columns:1fr;grid-row:1/span 9;position:sticky;top:0;z-index:2}.fr-z{margin-left:2px}.fr-zr.tap .fr-zg{display:none}.fr-hand .fr-c{min-height:40px;font-size:14px}.fr-hint,.fr>.fr-h,.fr-list,.fr-nz,.fr>:not(.fr-hand){grid-column:2}.fr-zr small{display:inline;margin-left:4px}.fr-zr span{flex-direction:row;flex-wrap:wrap;align-items:baseline}}';
  document.head.appendChild(st); }
if (typeof document !== 'undefined') { if (document.head) css(); else document.addEventListener('DOMContentLoaded', css); }

root.FRAGEN = { html, bind, fragen, memText, kleinanzeigen, klHtml, init, hand, vorrat, ereignis, ortFrage, _antwort: antwort, _label: label, _satz: satzOf, _gesehen: gesehen, TOPF, ORT, EREIGNIS, get _cache() { return CACHE; } };
})(typeof window !== 'undefined' ? window : globalThis);
