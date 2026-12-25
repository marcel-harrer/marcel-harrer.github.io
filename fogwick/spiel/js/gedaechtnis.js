// 30-STIMME: langes Gedächtnis „Das vergess ich dir nicht“ (Feinschliff Persoenlichkeit Konzept.md 2.1–2.3, 5).
// Merkt nur Taten des Spielers an dieser Person (aus vorhandenen PEOPLE.mem-Aufrufen, LW.onWish, Kauf-Haken in firmen.js).
// Spielstand: p.ged = [{ k, d, t, n, w, s:[0,0,0] }] (höchstens 4) · p.gedS = letzter Erinnerungs-Tag · p.gedA = { d, de, en } (Chip-Antwort heute)
//             S.ged30 = { last } (stadtweit 1 Satz je 3 Tage). Nichts läuft je Bild: nur beim Ereignis, beim Öffnen der Akte, beim Fragen.
(function (root) {
'use strict';
const S = () => root.G && root.G.S, day = () => { const s = S(); return s ? s.day || 0 : 0; }, en = () => root.LANG === 'en';
const TX = (k, o, l) => root.STTXT ? root.STTXT.tx(k, o, l) : '';
const pById = id => { try { return root.SIM.personById(+id); } catch (e) { return null; } };
const ST = () => root.STIMME;
const hash = (a, b, c) => ST() ? ST().hash(a, b, c) : 0.5;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const GROSS = { um: 1, wb: 1, pa: 1, lz: 1, jo: 1 /* 32-JOB */ }, DAUER = { fg: 96, ge: 96, ne: 96, gs: 96, ab: 48, hs: 48 };
const story = p => !p || (ST() ? ST().story(p) : !!(p.main || p.key));
const nm = t => { try { return root.SIM.nm(t); } catch (e) { return t || ''; } };
const bauDa = t => { const s = S(); return !!(s && t && s.b.some(b => b.t === t && !b.closed)); };

// ---------- Merken ----------
function liste(p) { if (!Array.isArray(p.ged)) p.ged = []; return p.ged; }
function frischWeg(p) {   // abgelaufene mittlere/kleine Taten löschen – nur bei der Person, die gerade angefasst wird
  const L = liste(p), d = day(); for (let i = L.length - 1; i >= 0; i--) { const e = L[i], du = DAUER[e.k]; if (du && e.d != null && d - e.d > du) L.splice(i, 1); } return L;
}
function tat(p, k, o) {
  if (!p || story(p) || (p.age || 30) < 6) return null; o = o || {}; const L = frischWeg(p), d = day();
  if (k === 'ne' && (p.age || 30) < 14) return null;   // Kinder sprechen nie über ein Nein
  let e = L.find(x => x.k === k && (x.t || '') === (o.t || '') && (x.w || 0) === (o.w || 0));
  if (e) { e.n = (e.n || 1) + 1; if (GROSS[k]) { e.d = e.d == null ? d : e.d; } else e.d = d; return e; }   // gleiche Tat zählt hoch
  e = { k, d: o.alt ? null : d, n: 1, s: [0, 0, 0] }; if (o.t) e.t = o.t; if (o.w) e.w = o.w; if (o.alt) e.alt = 1;
  if (L.length >= 4) {   // große Taten nie verdrängen; sonst die älteste kleine/mittlere
    let i = L.findIndex(x => !GROSS[x.k]); if (i < 0) { if (!GROSS[k]) return null; i = 0; } L.splice(i, 1);
  }
  L.push(e); if (GROSS[k] && !o.alt && !o.still) hoerensagen(p, k);
  return e;
}
function hoerensagen(p, k) {   // Freunde (rel > 60) hören davon – höchstens 2
  const s = S(); if (!s || !p.rel) return; let n = 0;
  for (const id in p.rel) { if (p.rel[id] <= 60 || n >= 2) continue; const o = pById(id); if (!o || o === p || story(o) || (o.rel && (o.rel[p.id] || 0) <= 60)) continue; tat(o, 'hs', { w: p.id, still: 1 }); n++; }
}
const MAP = { spende: 'um', lwFoerder: 'fg', lwMut: 'ge', pacht: 'pa', antragNein: 'ne' };
function onMem(p, k, o) {
  if (!p || !k) return; let g = MAP[k];
  if (k === 'lwFoerder' && p.lwF && p.lwF.n && p.lwF.n.length && p.lwF.n[p.lwF.n.length - 1].r === 'miete') g = 'um';   // Fördergeld in Geldnot = Umschlag
  if (k === 'ziel' && p.lw && Array.isArray(p.lw.sp) && p.lw.sp.some(Boolean)) g = 'lz';   // Lebensziel mit Spieler-Ursache
  if (/^gesch_/.test(k)) g = 'gs';   // Geschichten: still merken (Satz kommt später, Text fehlt noch)
  if (!g) return; tat(p, g, { t: (k === 'pacht' && o && o.t) || undefined });
}
function wrap() {
  const P = root.PEOPLE; let ok = true;
  if (P && P.mem && !P.mem._ged) { const o = P.mem, w = function (p, k, x) { const r = o.apply(this, arguments); try { onMem(p, k, x); } catch (e) { /* egal */ } return r; }; w._ged = 1; P.mem = w; } else if (!P) ok = false;
  const LW = root.LW; if (LW && LW.onWish && !LW.onWish._ged) { const o = LW.onWish, w = function (p, wi, small) { const r = o.apply(this, arguments); try { if (p && wi && !small) tat(p, 'wb', { t: wi.t }); } catch (e) { /* egal */ } return r; }; w._ged = 1; LW.onWish = w; } else if (!LW) ok = false;
  return ok;
}

// ---------- Zeit-Wörter ----------
function cal() { try { return root.SIM.calendar(); } catch (e) { return null; } }
function seaYear(d) { const c = cal(); if (!c) return null; const md = c.monthDays || 4, mon0 = ((c.month - c.monthIndex) % 12 + 12) % 12, mi = Math.floor(d / md) + mon0, m = mi % 12;
  return { sea: m >= 2 && m <= 4 ? 0 : m >= 5 && m <= 7 ? 1 : m >= 8 && m <= 10 ? 2 : 3, y: 1985 + Math.floor(mi / 12) }; }
function zeitWort(e, l) {
  if (e.d == null) return TX('gd_t_alt', null, l); const a = day() - e.d;
  if (a >= 96) return TX('gd_t_jahre', null, l); if (Math.abs(a - 48) <= 2) return TX('gd_t_jahr', null, l);
  const sy = seaYear(e.d); if (!sy) return TX('gd_t_alt', null, l); if (e.k === 'um' && sy.sea === 3) return TX('gd_t_winter', null, l);
  return TX('gd_t_sea' + sy.sea, null, l);
}
function wann(e, l) { if (e.d == null) return TX('gd_t_alt', null, l); const sy = seaYear(e.d); if (!sy) return ''; return TX('gd_w', { s: TX('gd_sea' + sy.sea, null, l), y: String(sy.y).slice(2) }, l); }

// ---------- Sprechen ----------
// Satz-Wahl: [Nr, Ton ('' = neutral), Bedingung]
const SAETZE = {
  um: [[1, ''], [2, '', (p, e) => e.d != null && (seaYear(e.d) || {}).sea === 3], [3, 't'], [4, 'g']],
  wb: [[5, '', (p, e) => bauDa(e.t)], [6, '', (p, e) => bauDa(e.t)], [7, 's', (p, e) => bauDa(e.t)], [8, 'f', (p, e) => bauDa(e.t)]],
  ge: [[9, '', p => !!p.job], [10, '']],
  fg: [[11, '']],
  pa: [[12, '', (p, e, sl) => sl === 1 && e.d != null && !!p.pacht], [13, '', p => !!p.pacht]],
  ne: [[14, ''], [15, '', p => (p.mood || 0) > 3 && (p.geld || 0) >= 0], [16, 'v'], [17, 'g']],
  ab: [[18, '']],
  hs: [[19, '', (p, e) => !!pById(e.w)]],
  lz: [[20, '', (p, e, sl) => sl === 2]],
  jo: [[21, ''], [22, '', p => !!p.job]],   /* 32-JOB: Job angeboten (Texte gd_21/gd_22/gd_a_jo aus job-anbieten.js) */
};
function slot(e) { if (e.d == null) return 2;   // „schon länger“: nur der „Jahre später“-Platz, kein Jahrestag
  const a = day() - e.d; if (a < 12) return -1; if (a <= 30) return 0; if (Math.abs(a - 48) <= 2) return 1; if (a >= 96) return 2; return -1; }
function wahl(p, nurK) {   // passende Tat + Satz, ohne zu sprechen
  const t = ST() ? ST().ton(p) : '', L = frischWeg(p); let best = null;
  for (const e of L) {
    if (nurK && !nurK(e)) continue; const sl = slot(e); if (sl < 0 || (e.s && e.s[sl])) continue;
    if ((e.k === 'ne' || e.k === 'ab') && (e.s || []).some(Boolean)) continue;   // Nein/Abriss höchstens 1 Mal
    const S0 = (SAETZE[e.k] || []).filter(x => (!x[1] || x[1] === t) && (!x[2] || x[2](p, e, sl))); if (!S0.length) continue;
    const eig = S0.filter(x => x[1]); const pool = eig.length && hash(p.id, e.d || 0, 3) < 0.6 ? eig : S0, s = pool[(hash(p.id, (e.d || 0) + sl, 9) * pool.length) | 0];
    const anker = (e.d != null && (seaYear(e.d) || {}).sea === (seaYear(day()) || {}).sea) || sl === 1;   // gleiche Jahreszeit / Jahrestag bevorzugt
    const sc = (GROSS[e.k] ? 2 : 1) + (anker ? 1 : 0) + hash(p.id, e.d || 0, 11) * 0.5;
    if (!best || sc > best.sc) best = { e, sl, nr: s[0], sc };
  }
  return best;
}
function text(p, b) {
  const w = pById(b.e.w), o = l => ({ b: nm(b.e.t), t: zeitWort(b.e, l), n: w ? w.first : '' }), pn = x => { try { return root.pName ? root.pName(x) : x.split('{name}').join(''); } catch (e) { return x; } };
  return { de: pn(TX('gd_' + b.nr, o('de'), 'de')), en: pn(TX('gd_' + b.nr, o('en'), 'en')) };
}
function darf(p) { const s = S(), d = day(); if (!s || story(p)) return false; if (p.gedS != null && d - p.gedS < 20) return false; const g = s.ged30 || {}; if (g.last != null && d - g.last < 3) return false; return true; }
function sprich(p, b) { const s = S(), d = day(); b.e.s = b.e.s || [0, 0, 0]; b.e.s[b.sl] = 1; p.gedS = d; s.ged30 = s.ged30 || {}; s.ged30.last = d; return text(p, b); }
// 1. Nachsatz im Gespräch (aus STIMME-Hülle um LW.fragen)
function nachsatz(p) { if (!p || !darf(p)) return null; const b = wahl(p); return b ? sprich(p, b) : null; }
// 2. Ort-Chip „Weißt du noch?“ – nur wenn die Person vor dem Wunschgebäude oder dem eigenen Laden steht
function amOrt(p) { const s = S(); if (!s || !p.loc) return null; const b = s.b.find(x => x.id === p.loc); if (!b) return null;
  return e => (e.k === 'wb' && e.t === b.t) || (e.k === 'pa' && p.pacht === b.id); }
function chip(id) {
  const p = pById(id); if (!p || story(p)) return ''; const d = day();
  if (p.gedA && p.gedA.d === d) return '<p class="lw-ans st-gda">' + esc(en() ? '“' + p.gedA.en + '”' : '„' + p.gedA.de + '“') + '</p>';
  const f = amOrt(p); if (!f || !darf(p) || !wahl(p, f)) return '';
  return '<div class="lw-qi"><button class="pri" data-gdchip="' + p.id + '">' + esc(TX('gd_chip')) + '</button></div>';
}
function chipTipp(id) { const p = pById(id); if (!p) return null; const f = amOrt(p); if (!f || !darf(p)) return null; const b = wahl(p, f); if (!b) return null; const t = sprich(p, b); p.gedA = { d: day(), de: t.de, en: t.en }; return t; }
// 3. Post: Dankes-Zettel / Postkarten (zettel.js) – gleicher Speicher, gleiche Deckel
function postSatz(p) { return nachsatz(p); }
// Akte: eine Zeile je großer Tat, bleibt für immer
function akteHtml(id) {
  const p = pById(id); if (!p || story(p)) return ''; const L = frischWeg(p).filter(e => GROSS[e.k]); if (!L.length) return '';
  const zeile = e => TX('gd_a_' + e.k, { w: wann(e), b: nm(e.t) });
  return '<h3>' + esc(TX('gd_h')) + '</h3><ul class="st-gd">' + L.map(e => '<li>' + esc(zeile(e)) + '</li>').join('') + '</ul>';
}
function frisch(p) { const d = day(); return !!(p && Array.isArray(p.ged) && p.ged.some(e => e.d != null && d - e.d <= 2 && e.k !== 'ne' && e.k !== 'ab' && e.k !== 'hs')); }

// ---------- alte Spielstände: einmal nachtragen ----------
function mig() {
  const s = S(); if (!s) return; s.ged30 = s.ged30 || {}; if (s.ged30.mig) return; s.ged30.mig = 1;
  for (const p of s.people) { if (story(p) || Array.isArray(p.ged)) continue; p.ged = [];
    if (p.pacht) { const b = s.b.find(x => x.id === p.pacht); tat(p, 'pa', { t: b && b.t, alt: 1 }); }
    for (const e of p.lwE || []) { if (e.k === 'w' && !e.s && e.t) { const x = tat(p, 'wb', { t: e.t, still: 1 }); if (x && e.d != null && !e.alt) x.d = e.d; else if (x) { x.d = null; x.alt = 1; } } }
    if (p.lw && p.lw.done && Array.isArray(p.lw.sp) && p.lw.sp.some(Boolean)) tat(p, 'lz', { alt: 1 });
    for (const m of p.mem || []) { if (m.k === 'spende') { const x = tat(p, 'um', { still: 1 }); if (x && m.d != null) x.d = m.d; } }
    if (!p.ged.length) delete p.ged; }
}
// Chip antippen → Satz direkt zeigen (ohne neu zeichnen)
if (typeof document !== 'undefined') document.addEventListener('click', ev => {
  const b = ev.target && ev.target.closest && ev.target.closest('[data-gdchip]'); if (!b) return; ev.stopPropagation(); const t = chipTipp(b.dataset.gdchip); if (!t) { b.disabled = true; return; }
  const P = document.createElement('p'); P.className = 'lw-ans st-gda'; P.textContent = en() ? '“' + t.en + '”' : '„' + t.de + '“'; b.parentNode.replaceChild(P, b);
  try { root.SND && root.SND.play('klick'); } catch (e) { /* egal */ } try { root.G.save && root.G.save(); } catch (e) { /* egal */ }
}, true);
(function warte(n) { if (!wrap() && n < 200) setTimeout(() => warte(n + 1), 250); })(0);
root.GED = { tat, nachsatz, chip, chipTipp, postSatz, akteHtml, frisch, mig, wahl, zeitWort, wann,
  dbg: { altern(id, tage) { const p = pById(id); if (!p || !p.ged) return 0; for (const e of p.ged) if (e.d != null) e.d -= tage; delete p.gedS; const s = S(); if (s && s.ged30) delete s.ged30.last; return p.ged.length; } } };
})(typeof window !== 'undefined' ? window : globalThis);
