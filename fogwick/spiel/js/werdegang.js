// Fogwick 1985 – Werdegang (Lebenswege 3, Etappe 1 „Fundament Mensch“). Marker LW3-1. window.WG
// Plan: /home/claude/konzept/Lebenswege 3 Gesamtplan.md (1.2, 1.3, 5.3, 8, 9).
//  1) Herkunft p.hk = { g: Geld 0 arm … 4 reich, e: höchste Bildung der Eltern 0–3, b: Familienbetrieb (Gebäudeart) oder 0 }.
//     Eingefroren am 16. Geburtstag aus dem Elternhaus. Erwachsene/Zuzügler: einmal aus Eltern im Ort, sonst aus inc + Seed.
//  2) Vorbild p.vb (Id oder 0): mit 14–17 alle 12 Tage neu gewählt (Erwachsener mit der höchsten Beziehung, der „etwas geworden ist“), ab 18 fest.
//  3) Antrieb (abgeleitet, Regeln 1.3): Armut × Fleiß → Drang (ziel-leiter.js drang), Sparquote (wohlstand.js sparquote), Laufbahn-Faktor lpF (Etappe 3).
//  4) Umgang 0–10 (abgeleitet, Formel 1.2; netz.js fragt WG.umgang).
//  5) Kinder ohne eigenes Konto: Ladenkäufe zahlt der Haushalt sofort (sim.js kindKosten, Boden = eingefrorenes Taschengeld p.lw3k).
//     Kostgeld: Lehrlinge (p.lehre, ab Etappe 2) aus armem/knappem Haus geben bis 18 30 % ihres Nettolohns an den Haushalt.
//     Starthilfe mit 18: 0/100/300/800/2.000 G je nach hk.g aus dem Konto der Eltern (nie neues Geld; nie weniger als die alte 32-LEBFIX-Regel).
//     Auszug als Moment: Erinnerung für Kind und Eltern, kleine Freude, Starthilfe nachgeholt, falls noch nicht gegeben.
//  6) Migration Teil 1 (S.lw3 = 1, S.lw3d = Tag): Kinder im Minus auf 0, Kinder-Konten eingefroren, Herkunft/Vorbild still abgeleitet. Keine Briefe.
// Härte-Regler (Plan 8): WG.HAERTE[stufe] – Normal 0 (warm), Hardcore 1 (später, über WP.haerte oder S.lw3h).
// Nie unterbrechen: nur stille Erinnerungen und Akte-Zeilen. Messschalter: window.WG_AUS = true → altes Verhalten (32-LEBFIX).
(function (root) {
'use strict';
const W = root, G = () => W.G, S = () => W.G && W.G.S, SIM = () => W.SIM, PE = () => W.PEOPLE, WO = () => W.WOHL;
const aus = () => !!W.WG_AUS;
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const day = () => (S() ? S().day | 0 : 0);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const byId = id => (id ? safe(() => SIM().personById(id), null) : null);
const story = p => !!(p && (p.main || p.key));
const hz = (a, s) => { let h = (Math.imul((a >>> 0) ^ 0x9e3779b9, 2654435761) ^ Math.imul((s | 0) + 1, 40503)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const seedOf = p => (p.seed || (p.id || 1) * 2654435761) >>> 0;
const st = (p, k) => { const s = p && p.stats; return s && s[k] != null ? s[k] : 5; };
const kind = p => !!p && ((p.age || 0) < 18 || p.role === 'schueler' || p.role === 'klein' || p.role === 'kind');

// ---------- Stellschrauben [S] und Härte-Regler ----------
const CFG = { vbAb: 14, vbBis: 18, vbTakt: 12, vbRel: 25, vbEltern: 15, hkAb: 16, auszugLaune: 1.5, startLaune: 1, schon: 12 };
/* LW3-6: EINE Härte-Tabelle – die Werte stehen in wendepunkte.js (WP.HAERTE, Zeilen wg_…), hier nur gelesen */
const HAERTE = W.WP && W.WP.HAERTE;
const haerte = () => { const h = k => W.WP.h('wg_' + k); return { kostgeld: h('kostgeld'), starthilfe: h('starthilfe'), startReserve: h('startReserve'), startAnteil: h('startAnteil') }; };

// ---------- Zähler (Messwerte für den Test) ----------
const zn = () => { const s = S(); if (!s) return {}; return s.lw3n || (s.lw3n = {}); };
const zaehl = (k, v) => { const o = zn(); o[k] = (o[k] || 0) + (v == null ? 1 : v); };

// ---------- Familie / Haushalt ----------
const eltern = p => ((p.fam && p.fam.el) || []).map(byId).filter(o => o && o !== p && (o.age || 0) >= 18);
function haushaltErw(p) { const s = S(); if (!s || !p.home) return []; const o = []; for (const q of s.people) if (q !== p && q.home === p.home && (q.unit || 0) === (p.unit || 0) && q.hh === p.hh && (q.age || 0) >= 18) o.push(q); return o; }
const elternhaus = p => { const e = eltern(p); return e.length ? e : haushaltErw(p).filter(o => (o.age || 0) >= (p.age || 0) + 16); };
function gStufe(v) { const K = WO() && WO().KLASSEN; if (!K) return v < 500 ? 0 : v < 2000 ? 1 : v < 7000 ? 2 : v < 20000 ? 3 : 4; let r = 0; for (const k of K) if (v >= k.ab) r = k.rang; return clamp(r, 0, 4); }
const verm = p => safe(() => WO().vermoegen(p), p.geld || 0);
function betriebVon(o) { const s = S(); if (!o || !s) return 0; const b = o.pacht ? safe(() => SIM().bOf(o.pacht), null) : null; if (b && (b.paechter === o.id || b.eigen === o.id)) return b.t; for (const x of s.b) if (x.eigen === o.id) return x.t; return 0; }

// ---------- 1) Herkunft ----------
function hkAusEltern(el) {
  if (!el.length) return null; const v = el.reduce((a, o) => a + verm(o), 0) / el.length;
  let b = 0; for (const o of el) { b = betriebVon(o); if (b) break; }
  return { g: gStufe(v), e: clamp(Math.max(...el.map(o => o.edu || 0)), 0, 3), b }; }
function hkAusSeed(p) {
  const s = seedOf(p), inc = p.inc == null ? 2 : p.inc; let g = inc >= 5 ? 4 : inc === 4 ? (hz(s, 30) < 0.5 ? 3 : 4) : clamp(inc, 0, 3);
  const h = hz(s, 31); if (h < 0.15) g--; else if (h > 0.85) g++; g = clamp(g, 0, 4);
  const e = clamp(Math.round((p.edu || 0) * 0.6 + g * 0.35 + (hz(s, 32) - 0.5) * 1.2), 0, 3);
  const b = (p.arch === 'landwirt' || p.arch === 'ladenbesitzer') && hz(s, 33) < 0.4 ? (p.arch === 'landwirt' ? 'hof' : 'laden') : 0;
  return { g, e, b }; }
function herkunft(p) { if (!p) return null; if (p.hk) return p.hk; if ((p.age || 0) < CFG.hkAb) return null;
  p.hk = hkAusEltern(elternhaus(p)) || hkAusSeed(p); zaehl('hk'); return p.hk; }

// ---------- 2) Vorbild ----------
function geworden(o) { if (!o || o.role === 'schueler' || (o.age || 0) < 23) return false; if (o.key || o.pacht || betriebVon(o)) return true;
  if ((o.edu || 0) >= 2 || ((o.wohl && o.wohl.bef) || 0) >= 1) return true; return safe(() => WO().rang(WO().wealthOf(o)), 0) >= 3; }
function vbWahl(p) { const el = new Set(eltern(p).map(o => o.id)); let best = 0, bs = -1e9;
  for (const o of eltern(p)) if (geworden(o)) { const sc = ((p.rel && p.rel[o.id]) || 0) + CFG.vbEltern; if (sc > bs) { bs = sc; best = o.id; } }
  for (const k in p.rel || {}) { const r = p.rel[k]; if (r < CFG.vbRel || r <= bs) continue; const id = +k; if (el.has(id)) continue; const o = byId(id); if (!o || (o.age || 0) < (p.age || 0) + 8 || !geworden(o)) continue; bs = r; best = id; }
  return best; }
function vorbild(p) { if (!p) return null; const id = p.vb; return id ? byId(id) : null; }
function vbInfo(p) { const o = vorbild(p); if (!o) return null; const jb = o.job ? safe(() => SIM().bOf(o.job), null) : null, bt = betriebVon(o);
  return { id: o.id, eigner: !!bt, fuehrung: !!(o.key || ((o.wohl && o.wohl.bef) || 0) >= 2), akad: (o.edu || 0) >= 3, hand: !!bt || !!(jb && /baufirma|schreiner|werkstatt|hof|baeckerei|metzger|landmaschinen/.test(jb.t)), branche: bt || (jb ? jb.t : ''), jobId: o.job || 0 }; }

// ---------- 3) Antrieb (Plan 1.3) ----------
function antrieb(p) { const h = p && p.hk; if (!h) return { drang: 0, spar: 0, lp: 1, k: '' }; const f = st(p, 'fleiss');
  if (h.g <= 1) { if (f >= 6) return { drang: 1.5, spar: 0.05, lp: 1.1, k: 'auf' }; if (f <= 3) return { drang: -1, spar: 0, lp: 1, k: 'ein' }; return { drang: 0, spar: 0, lp: 1, k: '' }; }
  if (h.g >= 3 && f <= 4) return { drang: -0.5, spar: -0.05, lp: 1, k: 'satt' };
  return { drang: 0, spar: 0, lp: 1, k: '' }; }
const dC = new Map(); let dCd = -1;
function drangPlus(p) { if (aus() || !p || story(p)) return 0; const d = day(); if (d !== dCd) { dC.clear(); dCd = d; } const c = dC.get(p.id); if (c != null) return c;
  let v = antrieb(p).drang; const vi = vbInfo(p); if (vi && (vi.eigner || vi.fuehrung)) v += 0.5; dC.set(p.id, v); return v; }
const sparPlus = p => (aus() || !p || story(p) ? 0 : antrieb(p).spar);
function lpF(p) { if (aus() || !p) return 1; let f = antrieb(p).lp; const vi = vbInfo(p); if (vi && vi.jobId && p.job === vi.jobId) f *= 1.1; return f; }   // für laufbahn.js (Etappe 3)

// ---------- 4) Umgang (Plan 1.2, gleiche Formel wie netz.js) ----------
function umgang(p) { const t = (p && p.traits) || []; let v = st(p, 'herz') * 0.5 + st(p, 'gesellig') * 0.2 + 0.75;   /* LW3-6: Aufschlag 1,5 → 0,75 – „raue Schale“ (Umgang ≤ 3) ~7 % ohne Sonderschwelle */
  if (t.includes('hilfsbereit')) v += 1.5; if (t.includes('gelassen')) v += 1; if (t.includes('reizbar')) v -= 2; if (t.includes('eigenbroetler')) v -= 1; if (t.includes('rebell')) v -= 0.5;
  return clamp(v, 0, 10); }

// ---------- 5) Geld in der Familie ----------
const lehrling = p => !aus() && !!(p && p.lehre && p.lehre.b && p.job);   /* LW3-2: nur wer eine Lehrstelle hat (wohlstand.js istKind: Lehrlinge verdienen) */
const kBoden = p => (aus() || !p ? 0 : Math.max(0, p.lw3k || 0));   // eingefrorenes Taschengeld: darunter zahlt der Haushalt
function zahler(k, mates) { let z = k.internat ? byId(k.internat) : null;
  if (!z) for (const o of mates || haushaltErw(k)) if (o !== k && (o.age || 0) >= 18 && o.hh === k.hh && (!z || (o.geld || 0) > (z.geld || 0))) z = o;
  if (!z) for (const o of eltern(k)) if (!z || (o.geld || 0) > (z.geld || 0)) z = o;
  return z; }
function kindKosten(k, mates) {   // sim.js kindKosten → hier (32-LEBFIX, mit Boden)
  const b0 = kBoden(k), g = b0 - (k.geld || 0); k.geld = b0; if (!(g > 0)) return 0; const z = zahler(k, mates);
  if (z) { z.geld = (z.geld || 0) - g; if (WO()) WO().ausgabe(z, 0); zaehl('kindG', g); } else zaehl('kindOhne', g); return g; }
function kostgeld(p, netto) {   // wohlstand.js tag: Lehrling aus armem/knappem Haus, unter 18 → Anteil an den Haushalt
  if (aus() || !p || !(netto > 0) || (p.age || 0) >= 18) return 0; const h = herkunft(p); if (!h || h.g > 1) return 0;
  const z = zahler(p); if (!z) return 0; const g = Math.round(netto * haerte().kostgeld * 100) / 100; z.geld = (z.geld || 0) + g; zaehl('kostN'); zaehl('kostG', g); return g; }
function starthilfe(p, mates) {   // sim.js roleChanged (18. Geburtstag) und Auszug → hier; nie neues Geld
  if (!p || p.lw3s) return 0; delete p.lw3k; if ((p.geld || 0) < 0) p.geld = 0;
  const el = (mates || haushaltErw(p)).filter(o => o !== p && (o.age || 0) >= 18 && o.hh === p.hh && ((o.age || 0) >= (p.age || 0) + 16 || ((p.fam && p.fam.el) || []).includes(o.id)));
  for (const o of eltern(p)) if (!el.includes(o)) el.push(o);
  const sum = el.reduce((a, o) => a + Math.max(0, o.geld || 0), 0), H = haerte(), h = herkunft(p) || hkAusSeed(p);
  const alt = Math.min(800, Math.floor(Math.max(0, sum - 2000) * 0.1 / 10) * 10);   // 32-LEBFIX-Regel (Besitzstand)
  const wunsch = Math.max(alt, H.starthilfe[clamp(h.g, 0, 4)] || 0), kann = Math.floor(Math.max(0, sum - H.startReserve) * H.startAnteil / 10) * 10;
  const g = Math.min(wunsch, Math.max(alt, kann)); p.lw3s = { g: 0, d: day() }; if (!(g > 0) || !(sum > 0)) { zaehl('startNull'); return 0; }
  let rest = g; const geber = el.filter(o => (o.geld || 0) > 0).sort((a, b) => (b.geld || 0) - (a.geld || 0));
  for (let i = 0; i < geber.length && rest > 0.001; i++) { const o = geber[i], teil = i === geber.length - 1 ? rest : Math.min(rest, Math.round(g * (o.geld || 0) / sum)); const t2 = Math.min(teil, Math.max(0, o.geld || 0)); o.geld -= t2; rest -= t2; }
  const bez = g - rest; p.geld = (p.geld || 0) + bez; p.lw3s.g = bez; p.leb32h = bez; zaehl('startN'); zaehl('startG', bez); zaehl('startG' + h.g, bez); zaehl('startN' + h.g);
  if (bez > 0 && !S().fresh) { const pe = PE(); if (pe) { safe(() => pe.mem(p, 'lw3Start', { n: fmt(bez) + ' G' })); for (const o of geber) safe(() => pe.mem(o, 'lw3StartEl', { n: p.first })); } p.mood = clamp((p.mood || 0) + CFG.startLaune, -10, 10); }
  return bez; }
function auszug(e) { const p = byId(e && e.p); if (!p) return; zaehl('auszug'); const pe = PE(); if (!pe) return;
  if (!p.lw3s && (p.age || 0) >= 18) safe(() => starthilfe(p, eltern(p)));
  safe(() => pe.mem(p, 'lw3Auszug')); p.mood = clamp((p.mood || 0) + CFG.auszugLaune, -10, 10); p.glow = Math.max(p.glow || 0, 2); safe(() => pe.bubble(p, 'herz', false));
  for (const o of eltern(p)) { safe(() => pe.mem(o, 'lw3AuszugEl', { n: p.first })); o.mood = clamp((o.mood || 0) + 0.5, -10, 10); } }
const fmt = g => String(Math.round(g)).replace(/\B(?=(\d{3})+(?!\d))/g, W.LANG === 'en' ? ',' : '.');

// ---------- 6) Migration Teil 1 und Tageslauf ----------
function frieren(p) { if (kind(p) && p.lw3k === undefined && !p.lw3s) { if ((p.geld || 0) < 0) p.geld = 0; p.lw3k = Math.max(0, Math.round(p.geld || 0)); } }
function boot(s) { s = s || S(); if (aus() || !s || !s.people) return 0; if (s.lw3) return 0; s.lw3 = 1; s.lw3d = s.day | 0; let n = 0;
  for (const p of s.people) { frieren(p); if ((p.age || 0) >= CFG.hkAb && !p.hk) { herkunft(p); n++; } if ((p.age || 0) >= CFG.vbAb && p.vb === undefined) p.vb = vbWahl(p); if (kind(p) || (p.age || 0) < 18) continue; if (p.lw3s === undefined) p.lw3s = { g: 0, d: -1, alt: 1 }; }   /* Erwachsene im alten Stand: Starthilfe gilt als gegeben (32-LEBFIX) */
  zaehl('mig', n); return n; }
let ld = -1;
function tag() { const s = S(); if (aus() || !s || !s.people) return; if (!s.lw3) boot(s); const d = s.day | 0; if (d === ld) return; ld = d;
  for (const p of s.people) { const a = p.age || 0; if (a < 18) frieren(p);
    if (a >= CFG.hkAb && !p.hk) herkunft(p);
    if (a >= CFG.vbAb && a < CFG.vbBis) { if (p.vb === undefined || (p.id + d) % CFG.vbTakt === 0) p.vb = vbWahl(p); }
    else if (a >= CFG.vbBis && p.vb === undefined) p.vb = vbWahl(p);
    if (a >= 18 && p.role !== 'schueler' && p.lw3k !== undefined && !p.lw3s) safe(() => starthilfe(p)); } }

// ---------- Akte (ziel-leiter.js Karte „Wie es weitergeht“, ab Vertrauter) ----------
const L = (de, en) => ({ de, en });
const T = {   /* LW3-1-TEXT: Entwurf, Fable überarbeitet (26.12.) */
  hk: L('Herkunft', 'Roots'), vb: L('Vorbild', 'Hero'), an: L('Antrieb', 'Drive'), hkH: L('Woher ich komme', 'Where I’m from'),   /* LW3-6-TEXT */
  g0: L('mit wenig groß geworden', 'grew up with little'), g1: L('aus einfachem Haus', 'grew up modestly'), g2: L('aus bodenständigem Haus', 'grew up in a steady home'), g3: L('aus gut gestelltem Haus', 'grew up well-off'), g4: L('aus wohlhabendem Haus', 'grew up wealthy'),
  e2: L('Eltern mit Matura', 'parents finished high school'), e3: L('Eltern haben studiert', 'parents went to college'), b: L('Familienbetrieb', 'family business'),
  a_auf: L('will sich etwas aufbauen', 'wants to build something of their own'), a_ein: L('ist zufrieden, wie es ist', 'content with how things are'), a_satt: L('es war immer genug da', 'there was always enough'),
  mem: {
    de: { s_m_lw3Auszug: 'die ersten eigenen vier Wände bezogen', s_m_lw3AuszugEl: '{n} ist ausgezogen – im Haus ist es stiller geworden', s_m_lw3Start: 'ein Umschlag von zu Hause für den Anfang: {n}', s_m_lw3StartEl: '{n} für den Anfang etwas zugesteckt' },
    en: { s_m_lw3Auszug: 'moved into a first place of their own', s_m_lw3AuszugEl: '{n} moved out – the house has grown quieter', s_m_lw3Start: 'an envelope from home to start out with: {n}', s_m_lw3StartEl: 'slipped {n} a little something for the start' } } };
const tx = o => (o ? (W.LANG === 'en' ? o.en : o.de) : '');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function hkZeilen(p) { const h = p.hk, z = [];   /* LW3-6: vorher akteHtml */
  let w = tx(T['g' + clamp(h.g, 0, 4)]); if (h.e >= 2) w += ', ' + tx(T['e' + Math.min(3, h.e)]); if (h.b) w += ', ' + tx(T.b); z.push([tx(T.hk), w]);
  const o = vorbild(p); if (o) z.push([tx(T.vb), o.first + ' ' + o.last]);
  const a = antrieb(p).k; if (a) z.push([tx(T.an), tx(T['a_' + a])]);
  return z;   /* LW3-6: Zeilen kommen in hkHtml unter eigener Überschrift „Woher ich komme“ */ }
const akteHtml = p => (aus() || !p || story(p) ? '' : safe(() => akteHtml2(p), ''));   /* LW3-6: an der alten Stelle nur noch der Weg (Grund-Satz) */
function hkHtml(p) { if (aus() || !p || story(p) || !p.hk) return ''; const z = safe(() => hkZeilen(p), []); if (!z.length) return '';   /* LW3-6: Herkunft · Vorbild · Antrieb mit kleinem Titel, am Ende der Karte */
  return '<div class="zl-h wg-hkh" style="margin-top:4px;padding-top:5px;border-top:1px dashed #c9a46a">' + esc(tx(T.hkH)) + '</div>' + z.map(r => '<div class="zl-r"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>').join(''); }
function i18n() { const I = W.I18N; if (!I || !I.de) return false; if (I.de.s_m_lw3Auszug && I.de.s_m_lw3Lehre) return true; Object.assign(I.de, T.mem.de, T2.mem.de); if (I.en) Object.assign(I.en, T.mem.en, T2.mem.en); return true; }   /* LW3-2: T2 kommt weiter unten, i18n läuft erst später */

// ---------- Messen (Test, Plan 9.1) ----------
function messen() { const s = S(); if (!s) return null; const P0 = s.people.filter(p => !story(p)), kids = P0.filter(kind), er = P0.filter(p => (p.age || 0) >= 18 && p.role !== 'schueler');
  const hkG = [0, 0, 0, 0, 0]; for (const p of P0) if (p.hk) hkG[clamp(p.hk.g, 0, 4)]++;
  const gruppe = (g, f) => { const L0 = er.filter(p => p.hk && g(p.hk.g) && f(st(p, 'fleiss'))); const n = L0.length || 1; return { n: L0.length, drang: +(L0.reduce((a, p) => a + safe(() => W.ZL.drang(p), 0), 0) / n).toFixed(2), plus: +(L0.reduce((a, p) => a + drangPlus(p), 0) / n).toFixed(2),
    spar: +(L0.reduce((a, p) => a + safe(() => WO().sparquote(p, SIM().wctx(p)), 0), 0) / n).toFixed(3), geld: Math.round(L0.reduce((a, p) => a + (p.geld || 0), 0) / n), job: +(L0.filter(p => p.job || p.pacht).length / n).toFixed(2), pacht: L0.filter(p => p.pacht).length }; };
  const neu18 = er.filter(p => p.lw3s && !p.lw3s.alt && p.lw3s.d >= 0);
  const ug = {}; for (const p of er) { const u = Math.floor(umgang(p)); ug[u] = (ug[u] || 0) + 1; }
  return { d: s.day, lw3: s.lw3 || 0, lw3d: s.lw3d, kids: kids.length, kidsNeg: kids.filter(p => (p.geld || 0) < 0).length, kidsUnterBoden: kids.filter(p => (p.geld || 0) < kBoden(p) - 0.01).length, kidsGeldMax: Math.round(Math.max(0, ...kids.map(p => p.geld || 0))), kidsGeldSum: Math.round(kids.reduce((a, p) => a + (p.geld || 0), 0)),
    er18Neg: er.filter(p => (p.age || 0) <= 19 && (p.geld || 0) < 0).length, neu18: neu18.length, neu18Geld: neu18.map(p => [p.age, Math.round(p.geld || 0), p.lw3s.g, p.hk ? p.hk.g : -1]),
    hkN: P0.filter(p => p.hk).length, hkG, vbN: P0.filter(p => p.vb).length, vb14: P0.filter(p => (p.age || 0) >= 14 && (p.age || 0) < 18 && p.vb).length + '/' + P0.filter(p => (p.age || 0) >= 14 && (p.age || 0) < 18).length,
    armFleiss: gruppe(g => g <= 1, f => f >= 7), armMittel: gruppe(g => g <= 1, f => f >= 4 && f <= 6), armFaul: gruppe(g => g <= 1, f => f <= 3), reichFaul: gruppe(g => g >= 3, f => f <= 4), reichFleiss: gruppe(g => g >= 3, f => f >= 7),
    ug, n: Object.assign({}, zn()), bw: safe(() => messen2(), null) /* LW3-2 */ }; }

/* ==================== LW3-2: Bildungswege (Plan 2.1–2.4, 5.2, 5.3, 9 Zeile „2 – Bildungswege“) ==================== */
/* Entscheidung mit 16 (p.wg16) und 18 (p.wg18) als Punkte-Rechnung 2.3 · Lehre p.lehre {b,f,t,d,n,fam} → Gesellenbrief p.brief {f,s,d,n} · Meisterkurs, Fachkurse,
   Abendschule (p.kurs) · College/Doktor auswärts p.wgFort {z,von,bis,o} mit Heimkehr am Bus · Stipendien-Regler S.stip (0–3, kein Brief) · Migration S.lw3e. */
const tx2 = (o, v) => { let s0 = o ? (W.LANG === 'en' ? o.en : o.de) : ''; if (v) s0 = s0.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m)); return s0; };
const C2 = { hs: 5.8, col: 8, /* LW3-7: 7/9 → 5,8/8 (High School 25 % → Ziel 35–45 %, College aus gebildetem Haus) */ famLehre: 0.6, lehrTage: 96, lehrLohn: 0.45, lehrLohn18: 0.75, anlTage: 48, anlFleiss: 5, meisterAb: 22, meisterTage: 96, meisterG: 600, kursTage: 48, polTage: 24, fachG: 150,
  semAus: 800, heim: 0.85, matHs: 0.75, matBus: 0.4, stipG: 150, stipMax: 3, stipStart: 1, abendAb: 25, abendBis: 50, abendCh: 0.12, meisterCh: 0.3, drCh: 0.3, drChFehlt: 0.6, schon: 12 };   /* [S] */
const FACH_T = { baeckerei: 'baecker', metzgerei: 'fleischer', schreinerei: 'tischler', moebelhaus: 'tischler', saegewerk: 'tischler', baufirma: 'maurer', steinbruch: 'maurer', werkstatt: 'kfz', tankstelle: 'kfz',
  autohaendler: 'kfz', carwash: 'kfz', landmaschinen: 'kfz', taxi: 'kfz', spedition: 'kfz', salon: 'friseur', florist: 'florist', cafe: 'koch', wirtshaus: 'koch', imbiss: 'koch', pizzeria: 'koch', diner: 'koch', eisdiele: 'koch',
  motel: 'hotel', hotel: 'hotel' };
const FACH_C = { farm: 'landwirt', land: 'landwirt', food: 'koch', shops: 'handel', fun: 'freizeit', services: 'dienst', industry: 'fabrik' };
const HAND = { baecker: 1, fleischer: 1, tischler: 1, maurer: 1, kfz: 1, friseur: 1, florist: 1, koch: 1, landwirt: 1, handel: 1, fabrik: 1 };   /* Handwerk und Laden (Migration 5.3) */
const DB2 = b => safe(() => SIM().DB(b), null);
function fachOf(b) { if (!b) return ''; if (FACH_T[b.t]) return FACH_T[b.t]; const d = DB2(b); if (d && d.farm) return 'landwirt'; return (d && FACH_C[d.cat]) || ''; }
const lernlust = p => clamp(st(p, 'neugier') * 0.4 + st(p, 'ordnung') * 0.3 + st(p, 'fleiss') * 0.3, 0, 10);
const kap = () => safe(() => +S().flags.kapitel || 1, 1);
const cal = () => safe(() => SIM().calendar(), null);
const campLv = () => safe(() => (W.CAMPUS ? W.CAMPUS.lvl() : 0), 0);
const hsOrt = () => safe(() => !!(W.SCHULEN && W.SCHULEN.hs4()), false);
const zlDrang = p => safe(() => (W.ZL ? W.ZL.drang(p) : 5), 5);
const ortName = () => (W.LANG === 'en' ? 'State University' : 'State University');

/* ---------- Stipendien-Regler (Rathaus, Steuern-Reiter; still, kein Brief) ---------- */
function stip() { const s = S(); if (!s) return { n: 0, u: 0, y: 0 }; if (!s.stip) s.stip = { n: C2.stipStart, u: 0, y: 0 }; const c = cal(); if (c && s.stip.y !== c.year) { s.stip.y = c.year; s.stip.u = 0; } return s.stip; }
const stipFrei = () => { const o = stip(); return (o.n | 0) - (o.u | 0) > 0; };
function stipNimm(p) { const s = S(), o = stip(); if (!stipFrei()) return false; o.u = (o.u | 0) + 1; s.gold -= C2.stipG; const L = s.ledger; if (L && L.today) { L.today.s_l_stip = (L.today.s_l_stip || 0) - C2.stipG; if (L.month) L.month.s_l_stip = (L.month.s_l_stip || 0) - C2.stipG; }
  zaehl('stip'); if (!s.fresh) safe(() => PE().mem(p, 'lw3Stip')); return true; }
function stipSet(v) { const o = stip(); o.n = clamp(v | 0, 0, C2.stipMax); return o.n; }
const stipZeigen = () => safe(() => kap() >= 2 || !!S().flags.free, false);

/* ---------- Punkte-Rechnung 2.3 ---------- */
function clique(p) { let hs = 0, le = 0; for (const k in p.rel || {}) { if (p.rel[k] < 40) continue; const o = byId(+k); if (!o || (o.age || 0) < 15 || (o.age || 0) > 19 || !o.wg16) continue; if (o.wg16.w === 'hs') hs++; else if (o.wg16.w === 'lehre') le++; }
  return hs + le < 2 ? 0 : hs > le ? 1 : le > hs ? -1 : 0; }
function punkte(p, col, ohneGeld) { const h = herkunft(p) || hkAusSeed(p), GT = [-2.5, -1, 0, 1, 2]; let g = ohneGeld ? Math.max(0, GT[clamp(h.g, 0, 4)]) : GT[clamp(h.g, 0, 4)];
  if (col) { if (p.wg16 && p.wg16.st && g < 0) g = 0; g *= 2; }
  const el = [0, 0, 1.5, 3][clamp(h.e, 0, 3)], sch = col ? (campLv() ? 1 : -1) : (hsOrt() ? 1 : -1), vi = vbInfo(p), vb = vi ? (vi.akad ? 1 : (vi.hand || vi.eigner) ? -1 : 0) : 0;
  const cl = clique(p), z = (hz(seedOf(p), col ? 41 : 40) - 0.5) * 3, ll = lernlust(p);
  return { v: ll + el + g + sch + vb + cl + z, ll, el, g, sch, vb, cl }; }

/* ---------- Entscheidung mit 16 ---------- */
function famBetrieb(p) { for (const o of eltern(p)) { const s = S(); for (const b of s.b) if ((b.eigen === o.id || b.paechter === o.id) && lehrOk(b)) return b; } return null; }
function lehrOk(b) { const d = DB2(b); if (!d || !d.jobs || d.cap || b.closed || b.ohneWeg || b.betrieb === 'leer') return false; if (d.cat === 'public' || d.cat === 'living' || d.cat === 'deco' || d.cat === 'roads') return false;
  if (W.BILDUNG && safe(() => W.BILDUNG.keyReq(b), 0) >= 2) return false; return !!fachOf(b); }
function entscheide16(p) {
  if (aus() || !p || story(p) || p.wg16 || p.role !== 'schueler' || (p.age || 0) < 16 || (p.age || 0) >= 18 || p.internat) return null;
  const h = herkunft(p); if (!h) return null; const fb = h.b ? famBetrieb(p) : null; let w, k, st0 = 0;
  const pk = punkte(p, false);
  if (fb && hz(seedOf(p), 42) < C2.famLehre) { w = 'lehre'; k = 'lFam'; }
  else if (pk.v >= C2.hs) { w = 'hs'; k = !hsOrt() ? 'hBus' : h.e < 2 ? 'hErst' : pk.ll >= 7 ? 'hLern' : 'hEl'; }
  else if (h.g <= 1 && pk.ll >= 8 && punkte(p, false, true).v >= C2.hs && stipNimm(p)) { w = 'hs'; k = 'hStip'; st0 = 1; }
  else { w = 'lehre'; const vi = vbInfo(p); k = pk.g < 0 ? 'lGeld' : vi && (vi.hand || vi.eigner) ? 'lVb' : pk.ll < 4.5 ? 'lBank' : 'lArb'; }
  p.wg16 = { w, k, d: day(), pk: Math.round(pk.v * 10) / 10 }; if (st0) p.wg16.st = 1; if (fb && w === 'lehre') p.wg16.fb = fb.id;
  zaehl('e16'); zaehl('e16' + w); zaehl('e16' + w + clamp(h.g, 0, 4));
  if (w === 'lehre') { p.lehre = { b: 0, f: '', t: '', d: day(), n: 0, fam: k === 'lFam' ? 1 : 0, w: fb ? fb.id : 0 }; warteN = -1; lehreSuche(p); }
  return p.wg16; }

/* ---------- Lehre ---------- */
let warteL = [], warteN = -1;
function lehrScore(p, b) { const h = safe(() => SIM().bOf(p.home), null), arch = safe(() => PE().ARCH[p.arch], null), vi = vbInfo(p);
  return (p.lehre.w === b.id ? 60 : 0) + (vi && vi.jobId === b.id ? 25 : 0) + (vi && vi.branche === b.t ? 8 : 0) + (arch && arch.jobs && arch.jobs.includes(b.t) ? 4 : 0)
    - (h ? (Math.abs(h.x - b.x) + Math.abs(h.y - b.y)) * 0.06 : 0) + hz(seedOf(p) ^ b.id, 43); }
function lehreSuche(p) { const s = S(); if (!s || !p.lehre || p.lehre.b || p.wgFort) return false; let best = null, bs = -1e9;
  for (const b of s.b) { if (!lehrOk(b)) continue; const d = DB2(b); if ((b.staff || 0) >= (d.jobs || 0)) continue; const v = lehrScore(p, b); if (v > bs) { bs = v; best = b; } }
  if (!best) return false; return lehreAn(p, best); }
function lehreAn(p, b) { const L = p.lehre; L.b = b.id; L.f = fachOf(b); L.t = b.t; if (!L.d0) L.d0 = day(); if (p.role === 'schueler') p.role = 'erwachsen';   /* erst Rolle, dann Stelle: people.js repair fragt WG.rolle */
  const ok = safe(() => SIM().jobSetzen(p, b), false); if (!ok) { L.b = 0; if ((p.age || 0) < 18) p.role = 'schueler'; return false; }
  zaehl('lehreAn'); if (L.fam) zaehl('lehreFam'); if (!S().fresh) { safe(() => PE().mem(p, 'lw3Lehre', { b: bName(b) })); p.glow = Math.max(p.glow || 0, 1.5); } warteN = -1; return true; }
const bName = b => safe(() => (b.schild || SIM().nm(b.t)), b ? b.t : '');
function vorrang() { if (aus()) return; const s = S(); if (!s) return; if (warteN !== day()) { warteN = day(); warteL = s.people.filter(p => p.lehre && !p.lehre.b && !p.wgFort && !p.job); } if (!warteL.length) return;
  for (const p of warteL) if (p.lehre && !p.lehre.b && !p.job) lehreSuche(p); warteL = warteL.filter(p => p.lehre && !p.lehre.b && !p.job); }
function rolle(p, r) { if (!aus() && r === 'schueler' && p && p.lehre && p.lehre.b && p.job && (p.age || 0) >= 16) return 'erwachsen'; return r; }   /* people.js repair, sim.js roleChanged */
const lehrKind = p => !aus() && !!(p && p.lehre && p.lehre.b && (p.age || 0) < 18);   /* sim.js rentOf: zahlt bis 18 keine Miete (Kostgeld statt Miete) */
const lohnF = p => (lehrling(p) ? ((p.age || 0) < 18 ? C2.lehrLohn : C2.lehrLohn18) : 1);   /* wohlstand.js lohnOf: Lehrlings-Lohn ×0,45, wer nach 18 noch lernt ×0,75 (zahlt dann Miete) */
function lehreTag(p) { const L = p.lehre; if (!L) return;
  if (L.b && p.job !== L.b) { if (p.job) { const b = safe(() => SIM().bOf(p.job), null); L.b = p.job; L.f = fachOf(b) || L.f; L.t = b ? b.t : L.t; } else { L.b = 0; if ((p.age || 0) < 18 && p.role === 'erwachsen') { p.role = 'schueler'; safe(() => PE().init(p)); } } }
  if (!L.b && p.job && (p.age || 0) >= 18) { const b = safe(() => SIM().bOf(p.job), null); if (b && fachOf(b)) { L.b = b.id; L.f = fachOf(b); L.t = b.t; } }
  if (!L.b) return; if (p.job === L.b) L.n = (L.n || 0) + 1;
  if (L.n >= C2.lehrTage && (p.age || 0) >= 18) gesellenbrief(p); }   /* mit 18: Rolle bleibt erwachsen */
function gesellenbrief(p) { const L = p.lehre; p.brief = { f: L.f, s: 1, d: day(), n: 0, t: L.t }; delete p.lehre; if ((p.age || 0) >= 18 && (p.edu || 0) < 1) p.edu = 1;
  zaehl('gesell'); if (!S().fresh) { safe(() => PE().mem(p, 'lw3Gesell', { f: fachName(p.brief.f) })); p.glow = Math.max(p.glow || 0, 3); safe(() => PE().bubble(p, 'herz', false)); p.mood = clamp((p.mood || 0) + 1.5, -10, 10);
    for (const o of eltern(p)) safe(() => PE().mem(o, 'lw3GesellEl', { n: p.first })); } }

/* ---------- Briefe für Erwachsene ohne Fogwick-Weg (Zuzügler, Startbewohner, alte Stände 5.3) ---------- */
function briefAbleiten(p) { const s0 = seedOf(p), e = p.edu || 0, jb = p.job ? safe(() => SIM().bOf(p.job), null) : null, pb = p.pacht ? safe(() => SIM().bOf(p.pacht), null) : null, w = p.wohl || {}, jt = w.jt || 0;
  const fJob = fachOf(pb || jb), arch = safe(() => PE().ARCH[p.arch], null), fArch = arch && arch.jobs ? arch.jobs.map(t => FACH_T[t] || (SIM().BDEF[t] ? FACH_C[SIM().BDEF[t].cat] : '')).find(Boolean) : '';
  const f = fJob || fArch || 'handel', h = hz(s0, 50);
  if ((pb || (jb && jb.eigen === p.id)) && jt >= 96 && HAND[fJob]) return { f: fJob, s: 2, d: -1, n: jt, alt: 1 };
  if (jb && jt >= 48 && HAND[fJob]) return { f: fJob, s: (p.age || 0) >= 28 && hz(s0, 51) < 0.15 ? 2 : 1, d: -1, n: jt, alt: 1 };
  const ch = e === 0 ? 0.55 : e === 1 ? 0.65 : e === 2 ? 0.2 : 0.03; if (h >= ch) return 0;
  const s = (p.age || 0) >= 28 && hz(s0, 51) < 0.15 ? 2 : 1; return { f, s, d: -1, n: Math.min(240, Math.max(0, ((p.age || 19) - 19) * 48)), alt: 1 }; }
function briefTag(p) { const a = p.age || 0;
  if (p.brief === undefined && a >= 18 && !p.lehre) { p.brief = p.wg16 && p.wg16.w !== 'alt' ? 0 : briefAbleiten(p); if (p.brief) zaehl('briefAlt'); }
  if (p.brief && p.job) { const b = safe(() => SIM().bOf(p.job), null); if (b && fachOf(b) === p.brief.f) p.brief.n = (p.brief.n || 0) + 1; }
  else if (!p.brief && !p.lehre && p.job && a >= 18 && !p.anl && st(p, 'fleiss') >= C2.anlFleiss && ((p.wohl && p.wohl.jt) || 0) >= C2.anlTage) { const b = safe(() => SIM().bOf(p.job), null), f = fachOf(b); if (f) { p.anl = f; zaehl('anl'); } } }

/* ---------- Entscheidung mit 18: College, Trade School oder Arbeit ---------- */
function kursWunsch(p) { const t = p.traits || []; if ((p.edu || 0) >= 2 && (t.includes('pflichtbewusst') || st(p, 'herz') >= 5) && st(p, 'mut') >= 5 && hz(seedOf(p), 60) < 0.35) return 'polizei';
  if (st(p, 'herz') >= 6) return hz(seedOf(p), 61) < 0.5 ? 'pflege' : 'kita'; if (st(p, 'ordnung') >= 6) return 'buero'; if (st(p, 'neugier') >= 6) return 'technik'; return ''; }
function entscheide18(p) {
  if (aus() || !p || story(p) || p.wg18 || !p.wg16 || p.wg16.w === 'alt' || (p.age || 0) < 18 || p.eduK || p.role === 'schueler' || p.wgFort || p.stu) return null;
  const e = p.edu || 0; let w = 'arbeit', k = 'cArb';
  if (p.wg16.w === 'lehre') { w = 'beruf'; k = ''; }
  else if (e >= 2) { const pk = punkte(p, true); if (pk.v >= C2.col) { if (campLv()) { w = 'col'; k = 'cCol'; } else if (p.wg16.st || zahlbar(p, C2.semAus)) { w = 'col'; k = 'cAus'; } else { w = 'arbeit'; k = 'cGeld'; } } }
  if (w === 'arbeit' && e >= 1) { const kw = kursWunsch(p); if (kw && punkte(p, false).v >= 5) { w = 'ts'; k = 'cTs'; p.wg18 = { w, k, kw, d: day() }; zaehl('e18ts'); return p.wg18; } }
  p.wg18 = { w, k, d: day() }; zaehl('e18' + w);
  if (w === 'col' && k === 'cAus') fortGehen(p, 'col');
  return p.wg18; }
function zahlbar(p, g) { const el = elternhaus(p); return (Math.max(0, p.geld || 0) + el.reduce((a, o) => a + Math.max(0, (o.geld || 0) - 400), 0)) >= g; }
function zahle(p, g) { let rest = g; const z = [p].concat(elternhaus(p)); for (const o of z) { if (rest <= 0) break; const kann = Math.max(0, (o.geld || 0) - (o === p ? 0 : 400)), t = Math.min(kann, rest); o.geld -= t; rest -= t; } return g - rest; }

/* ---------- Auswärts studieren + Heimkehr (2.2) ---------- */
function fortGehen(p, z) { const s = S(); if (!s || p.wgFort) return false; if (z === 'col' && !p.wg16.st) zahle(p, C2.semAus);
  p.wgFort = { z, von: day(), bis: day() + 48, o: ortName(), k: 0 }; zaehl('fort' + z); fortHalten(p);
  if (p.job) { const b = safe(() => SIM().bOf(p.job), null); if (b) b.wgVert = { pid: p.id, bis: p.wgFort.bis }; }   /* Stelle bleibt frei gehalten: Vertretung aus Riverbend kommt mit dem Bus */
  if (!s.fresh) { safe(() => PE().mem(p, 'lw3Fort', { o: p.wgFort.o })); for (const o of eltern(p)) safe(() => PE().mem(o, 'lw3FortEl', { n: p.first })); } return true; }
function fortHalten(p) { const pe = PE(); if (p.st !== 'away') { safe(() => pe.leave(p)); } p.st = 'away'; p.loc = 0; p.path = []; p.act = { type: 'weg', until: 1e12 }; const bs = safe(() => SIM().busStop(), null); if (bs) { const d = SIM().doorOf(bs); p.x = d[0] * 16 + 8; p.y = d[1] * 16 + 11; } }
function heimkehr(p) { const F0 = p.wgFort, s = S(); if (!F0) return;
  if (F0.z === 'col') { p.edu = Math.max(p.edu || 0, 3); p.eduJ = safe(() => cal().year, 1985); p.eduN = 'state'; zaehl('grad'); if (doktorWahl(p)) { F0.z = 'dr'; F0.bis = day() + 48; F0.k = 0; zaehl('fortdr'); return; } }
  else if (F0.z === 'dr') { p.edu = 4; p.eduJ = safe(() => cal().year, 1985); p.eduN = 'state'; zaehl('doktor'); }
  const jb = p.job ? safe(() => SIM().bOf(p.job), null) : null; if (jb && jb.wgVert && jb.wgVert.pid === p.id) delete jb.wgVert;
  if (hz(seedOf(p), 70 + (F0.von | 0)) >= C2.heim) { zaehl('bleibt'); delete p.wgFort; for (const o of eltern(p)) safe(() => PE().mem(o, 'lw3BleibtEl', { n: p.first }));
    news('bleibt', { n: p.first, o: F0.o }, 'koffer'); const host = W.SCHULEN_DEF && W.SCHULEN_DEF.host; if (host && host.leaveTown) safe(() => host.leaveTown([p], 'fort', true)); return; }
  delete p.wgFort; zaehl('heim'); p.st = 'out'; p.act = { type: 'warten', until: 0 }; p.glow = 3; p.heimD = day(); p.mood = clamp((p.mood || 0) + 2, -10, 10);
  safe(() => PE().mem(p, 'lw3Heim')); safe(() => PE().bubble(p, 'herz', false)); for (const o of eltern(p)) { safe(() => PE().mem(o, 'lw3HeimEl', { n: p.first })); o.mood = clamp((o.mood || 0) + 1, -10, 10); }
  news(p.edu >= 4 ? 'heimDr' : 'heim', { n: p.first + ' ' + p.last }, 'urkunde'); safe(() => SIM().pDirty && SIM().pDirty()); }
function fortTag(p) { const F0 = p.wgFort; if (!F0) return; fortHalten(p); if (!F0.k && day() >= F0.von + 24) { F0.k = 1; news('karte' + (seedOf(p) % 3), { n: p.first, o: F0.o }, 'brief'); } if (day() >= F0.bis) heimkehr(p); }
function doktorWahl(p) { if (st(p, 'herz') < 5 || lernlust(p) < 6.5) return false; const s = S(), fehlt = !s.b.some(b => (b.t === 'arzt' || b.t === 'krankenhaus') && !b.closed && s.people.some(o => o.job === b.id && (o.edu || 0) >= 4));
  return hz(seedOf(p), 71) < (fehlt ? C2.drChFehlt : C2.drCh); }
function nachCollege(p, c) {   /* campus.js abschluss: Doktor-Jahr am Ort (ab Stufe 3) oder auswärts */
  if (aus() || !p || story(p) || p.stu || !doktorWahl(p)) return false; zaehl('drWahl');
  if (campLv() >= 3 && safe(() => W.CAMPUS.studs().length < W.CAMPUS.cap().n, false)) { p.stu = { y: c.year, dr: 1 }; return true; }   /* Campus-Deckel hält */ if (!p.stu && (p.age || 0) <= 30) return fortGehen(p, 'dr'); return false; }
function news(k, v, ic) { const N = W.NEWS; if (!N || !N.add || S().fresh) return; const tt = T2.news[k]; if (!tt) return; const f = s0 => s0.replace(/\{(\w+)\}/g, (m, x) => (v[x] != null ? v[x] : m)); safe(() => N.add({ k: 'lw3' + k, cat: 'familie', ic, t: { de: f(tt.de), en: f(tt.en) } })); }

/* ---------- Zweite Chance und Kurse (Welcome Week, 1× je Jahr) ---------- */
function kursPlaetze() { const lv = campLv(); return lv ? [8, 16, 24, 32][lv - 1] : 0; }
function kurseJahr(c) { const s = S(); if (!s || s.lw3ky === c.year) return; s.lw3ky = c.year; if ((s.day | 0) < (s.lw3e | 0) + C2.schon) return;
  const lv = campLv(); let frei = kursPlaetze() - s.people.filter(p => p.kurs && p.kurs.k !== 'abend').length;
  const abendOrt = s.b.some(b => !b.closed && ((b.t === 'hauptschule' && (b.lv || 1) >= 3) || b.t === 'library'));
  for (const p of s.people) { if (story(p) || p.kurs || p.wgFort || p.stu || p.lehre || p.role !== 'erwachsen') continue; const a = p.age || 0, s0 = seedOf(p) ^ c.year;
    if (lv && frei > 0 && p.wg18 && p.wg18.w === 'ts' && p.wg18.kw && !(p.fk || []).includes(p.wg18.kw)) { const g = Math.max(0, Math.min(C2.fachG, (p.geld || 0) - 200)); p.geld -= g; p.kurs = { k: p.wg18.kw, d: day(), bis: day() + (p.wg18.kw === 'polizei' ? C2.polTage : C2.kursTage), g }; frei--; zaehl('kurs'); continue; }
    if (lv && frei > 0 && p.brief && p.brief.s === 1 && a >= C2.meisterAb && (p.brief.n || 0) >= C2.meisterTage && (zlDrang(p) >= 5 || st(p, 'fleiss') >= 7) && hz(s0, 80) < C2.meisterCh) {
      const jb = p.job ? safe(() => SIM().bOf(p.job), null) : null, betrieb = st(p, 'fleiss') >= 8 && ((p.wohl && p.wohl.jt) || 0) >= 96 && jb;
      if (betrieb) { s.gold -= C2.meisterG; if (jb.earned != null) jb.earned -= C2.meisterG; } else if ((p.geld || 0) >= C2.meisterG + 200) p.geld -= C2.meisterG; else continue;
      p.kurs = { k: 'meister', d: day(), bis: day() + C2.kursTage, bz: betrieb ? 1 : 0 }; frei--; zaehl('meisterkurs'); if (betrieb) zaehl('meisterBetrieb'); continue; }
    if (abendOrt && a >= C2.abendAb && a <= C2.abendBis && (p.edu || 0) <= 1 && (lernlust(p) >= 6 || zlDrang(p) >= 6) && hz(s0, 81) < C2.abendCh) { p.kurs = { k: 'abend', d: day(), bis: day() + C2.kursTage }; zaehl('abend'); } } }
function kursTag(p) { const K = p.kurs; if (!K || day() < K.bis) return; delete p.kurs; const c = cal();
  if (K.k === 'meister') { if (p.brief) { p.brief.s = 2; p.brief.dm = day(); } zaehl('meister'); }
  else if (K.k === 'abend') { p.edu = Math.max(p.edu || 0, 2); p.eduJ = c ? c.year : 1985; p.eduN = 'abend'; zaehl('abendFertig'); }
  else { (p.fk = p.fk || []).push(K.k); zaehl('kursFertig'); }
  if (!S().fresh) { safe(() => PE().mem(p, 'lw3Kurs_' + K.k)); p.glow = Math.max(p.glow || 0, 2); p.mood = clamp((p.mood || 0) + 1, -10, 10); } }

/* ---------- Tageslauf Etappe 2 ---------- */
function boot2(s) { s = s || S(); if (aus() || !s || !s.people || s.lw3e != null) return 0; s.lw3e = s.day | 0; const alt = (s.day | 0) > 2; let n = 0; stip();
  for (const p of s.people) { if (story(p)) continue; const a = p.age || 0;
    if (alt && a >= 16 && a < 18 && !p.wg16) { p.wg16 = { w: 'alt', k: '', d: -1 }; n++; }   /* alte Stände: wer schon 16–17 ist, macht nach der alten Regel fertig */
    if (a >= 18 && p.brief === undefined) { p.brief = briefAbleiten(p); if (p.brief) n++; }
    if (a >= 18 && (p.edu || 0) === 3) { const j = p.job ? safe(() => SIM().bOf(p.job), null) : null; if (j && (j.t === 'arzt' || j.t === 'krankenhaus')) { p.edu = 4; zaehl('drMig'); } } }   /* Pflicht-Berufe 5.3: wer heute Arzt ist, hat den Doktor */
  zaehl('mig2', n); return n; }
let ld2 = -1, lastS = null;
function tag2() { const s = S(); if (aus() || !s || !s.people) return; if (s.lw3e == null) boot2(s); const d = s.day | 0; if (d === ld2) return; ld2 = d; warteN = -1;
  const c = cal(); if (c && c.month === 8 && c.dom === 1) safe(() => kurseJahr(c));
  for (const p of s.people.slice()) { if (story(p)) continue;
    if (p.wgFort) { safe(() => fortTag(p)); continue; }
    if (p.lehre) safe(() => lehreTag(p)); safe(() => briefTag(p)); if (p.kurs) safe(() => kursTag(p));
    if (!p.wg18 && p.wg16 && (p.age || 0) >= 18) safe(() => entscheide18(p)); }
  for (const b of s.b) if (b.wgVert && (d > b.wgVert.bis + 2 || !safe(() => SIM().personById(b.wgVert.pid), null))) delete b.wgVert; }
function schulTag() { const s = S(); if (aus() || !s || !s.people) return; if (s.lw3e == null) boot2(s);   /* schulen.js tag: mit 16 entscheiden */
  for (const p of s.people) if (!p.wg16 && p.role === 'schueler' && (p.age || 0) >= 16 && (p.age || 0) < 18) safe(() => entscheide16(p)); }
function zeugnis(p, lv4, h, alt) {   /* bildung.js: Zeugnis mit 18 */
  if (aus() || !p || !p.wg16 || p.wg16.w === 'alt') return alt; if (p.wg16.w === 'lehre' || p.lehre || p.brief) return 1; return h < (lv4 ? C2.matHs : C2.matBus) ? 2 : 1; }
function ladenFix() { const s = S(); if (!s || s === lastS) return; lastS = s; if (!s.people) return; for (const p of s.people) { if (p.wgFort) safe(() => fortHalten(p)); else if (p.lehre && p.lehre.b && p.job === p.lehre.b && p.role === 'schueler' && (p.age || 0) >= 16) p.role = 'erwachsen'; } }

/* ---------- Akte ---------- */
const fachName = f => tx2(T2.fach[f]) || f || '';
const KURS = k => tx2(T2.kurs[k]) || k;
function weg(p) {   /* eine Zeile für bildung.js akteRow (Wert ohne Bildungsstand) */
  if (aus() || !p) return ''; const d = day();
  if (p.wgFort) { const r = Math.max(0, p.wgFort.bis - d); return tx2(T2.a.fort, { z: tx2(T2.a['z_' + p.wgFort.z]), o: p.wgFort.o, d: r }); }
  if (p.lehre) { if (!p.lehre.b) return tx2(T2.a.sucht); const j = Math.min(2, 1 + Math.floor((p.lehre.n || 0) / 48)); return tx2(T2.a.lehre, { f: fachName(p.lehre.f), j }); }
  const o = []; if (p.brief) o.push(tx2(p.brief.s >= 2 ? T2.a.meister : T2.a.gesell, { f: fachName(p.brief.f) })); else if (p.anl) o.push(tx2(T2.a.anl, { f: fachName(p.anl) }));
  for (const k of p.fk || []) o.push(KURS(k));
  if (p.kurs) o.push(tx2(T2.a.kurs, { k: KURS(p.kurs.k), d: Math.max(0, p.kurs.bis - d) }));
  if (p.wg16 && p.wg16.w === 'hs' && p.role === 'schueler') o.push(tx2(p.wg16.st ? T2.a.hsStip : T2.a.hs));
  if (p.heimD && d - p.heimD < 24) o.push(tx2(T2.a.heim));
  return o.join(' · '); }
function grund(p) { if (!p) return ''; const g = p.wg18 && p.wg18.k ? p.wg18 : p.wg16 && p.wg16.k ? p.wg16 : null; if (!g) return ''; const t0 = T2.g[g.k]; if (!t0) return '';
  const o = vorbild(p); return tx2(t0, { v: o ? o.first : '', e: W.LANG === 'en' ? '' : (p.sex === 'm' ? 'r' : ''), k: g.kw ? KURS(g.kw) : '', c: safe(() => W.CAMPUS.collegeName(), 'Valley Trade School') }); }
function akteHtml2(p) { if (aus() || !p || story(p)) return ''; const z = [], g = grund(p); if (g) z.push([tx2(T2.a.weg), g]);
  return z.map(r => '<div class="zl-r"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>').join(''); }
/* Gebäude-Karte (bildung.js cardHtml): Vertretung, Lehrlinge */
function karte(b) { const s = S(); if (aus() || !b || !s) return []; const o = [];
  if (b.wgVert) { const q = byId(b.wgVert.pid); if (q) o.push(tx2(T2.a.vert, { n: q.first, d: Math.max(0, b.wgVert.bis - day()) })); }
  const L = s.people.filter(p => p.lehre && p.lehre.b === b.id); if (L.length) o.push(tx2(T2.a.lehrl, { n: L.map(p => p.first).join(', ') }));
  return o; }
/* Rathaus, Steuern-Reiter (ui.js finance): stiller Regler */
function stipHtml() { if (aus() || !stipZeigen()) return ''; const o = stip();
  return '<div class="ktax wg-stip"><label for="kt_wgstip">' + esc(tx2(T2.r.t)) + '</label><b id="ktv_wgstip"></b><input id="kt_wgstip" type="range" min="0" max="' + C2.stipMax + '" step="1" value="' + (o.n | 0) + '"><small id="kth_wgstip"></small></div>'; }
function stipBind() { const i = document.getElementById('kt_wgstip'); if (!i) return; const v = document.getElementById('ktv_wgstip'), h = document.getElementById('kth_wgstip');
  const show = n => { const o = stip(); v.textContent = String(n); h.textContent = n ? tx2(n === 1 ? T2.r.an1 : T2.r.an, { n, g: C2.stipG, u: Math.min(o.u | 0, n) }) : tx2(T2.r.aus); };
  show(stip().n | 0); i.oninput = () => show(stipSet(+i.value)); }

/* LW3-2-TEXT Anfang (Entwurf, Fable überarbeitet 26.12.: Eigennamen englisch) */
const T2 = {
  fach: { baecker: L('Bäcker', 'baker'), fleischer: L('Fleischer', 'butcher'), tischler: L('Tischler', 'carpenter'), maurer: L('Maurer', 'bricklayer'), kfz: L('Mechaniker', 'mechanic'), friseur: L('Friseur', 'hairdresser'),
    florist: L('Florist', 'florist'), koch: L('Koch', 'cook'), hotel: L('Hotelfachkraft', 'hotel clerk'), landwirt: L('Landwirt', 'farmer'), handel: L('Verkäufer', 'sales clerk'), freizeit: L('Servicekraft', 'service hand'),
    dienst: L('Servicekraft', 'service hand'), fabrik: L('Facharbeiter', 'skilled worker') },
  kurs: { pflege: L('Fachkurs Pflege', 'nursing course'), kita: L('Fachkurs Kindergarten', 'childcare course'), buero: L('Fachkurs Büro', 'office course'), technik: L('Fachkurs Technik', 'technical course'),
    polizei: L('Polizei-Kurs', 'police course'), meister: L('Meisterkurs', 'master course'), abend: L('Abendschule (Matura)', 'night school (diploma)') },
  a: { weg: L('Weg', 'Path'), lehre: L('Lehre als {f} · Jahr {j} von 2', 'apprentice {f} · year {j} of 2'), sucht: L('sucht noch eine Lehrstelle', 'still looking for an apprenticeship'),
    gesell: L('Gesellenbrief ({f})', 'journeyman papers ({f})'), meister: L('Meisterbrief ({f})', 'master craftsman ({f})'), anl: L('im Betrieb gelernt: {f}', 'learned on the job: {f}'),
    kurs: L('{k} – noch {d} Tage', '{k} – {d} days to go'), hs: L('an der High School', 'at high school'), hsStip: L('High School mit Stipendium', 'high school on a scholarship'), heim: L('frisch wieder daheim', 'just back home'),
    fort: L('{z} an der {o} · zurück in {d} Tagen', '{z} at {o} · back in {d} days'), z_col: L('studiert auswärts', 'away at college'), z_dr: L('Doktor-Studium', 'medical school'),
    vert: L('Solange {n} auswärts studiert, hilft eine Vertretung aus Riverbend aus (noch {d} Tage)', 'While {n} is away studying, a stand-in from Riverbend helps out ({d} days to go)'), lehrl: L('Lehrling: {n}', 'Apprentice: {n}') },
  g: { lFam: L('Lernt im Familienbetrieb – eines Tages soll er in guten Händen sein.', 'Learning the trade in the family business – one day it should be in good hands.'),
    lGeld: L('Geht in die Lehre – zu Hause wird jede Hand gebraucht.', 'Starting an apprenticeship – every hand counts at home.'),
    lVb: L('Geht in die Lehre – {v} hat es vorgemacht.', 'Starting an apprenticeship – {v} showed the way.'),
    lBank: L('Genug Schulbank gedrückt – jetzt sollen die Hände etwas zu tun bekommen.', 'Enough of school desks – time to give these hands something to do.'),
    lArb: L('Lernt lieber etwas, das man am Abend vor sich stehen sieht.', 'Would rather learn something you can see standing there by evening.'),
    hErst: L('Bleibt an der High School – will als Erste{e} der Familie die Matura schaffen.', 'Staying in high school – set to be the first in the family to graduate.'),
    hEl: L('Bleibt an der High School – zu Hause ist das Ehrensache.', 'Staying in high school – at home that’s a point of pride.'),
    hLern: L('Bleibt an der High School – ein Buch ist nie genug.', 'Staying in high school – one book is never enough.'),
    hBus: L('Nimmt jeden Morgen den Bus zur Riverbend High – auch bei Nebel.', 'Rides the bus to Riverbend High every morning – fog or no fog.'),
    hStip: L('Das Fogwick-Stipendium macht die High School möglich.', 'The Fogwick Scholarship makes high school possible.'),
    cCol: L('Will aufs College – und bleibt dafür im Tal.', 'Headed for college – and staying in the valley for it.'),
    cAus: L('Geht zum Studieren fort an die State University.', 'Off to State University to study.'),
    cGeld: L('Fürs College fehlt gerade das Geld – aufgeschoben, nicht aufgehoben.', 'College money is short for now – later is not never.'),
    cArb: L('Will erst einmal eigenes Geld verdienen.', 'Wants to earn a wage of their own first.'),
    cTs: L('Möchte an die {c}: {k}.', 'Wants to go to {c}: {k}.') },
  r: { t: L('Fogwick-Stipendium', 'Fogwick Scholarship'), an1: L('1 Platz je Jahr für einen hellen Kopf, bei dem zu Hause das Geld knapp ist · {g} G · dieses Jahr vergeben: {u}', '1 place a year for a bright kid whose family is short on money · {g} G · given this year: {u}'), an: L('{n} Plätze je Jahr für helle Köpfe, bei denen zu Hause das Geld knapp ist · {g} G je Platz · dieses Jahr vergeben: {u}', '{n} places a year for bright kids whose families are short on money · {g} G each · given this year: {u}'),
    aus: L('Kein Platz vergeben – diese Kinder lernen ein Handwerk. Die Tür zur Schule bleibt ihnen später offen.', 'No places given – those kids learn a trade. The door to school stays open for later.') },
  news: { heim: L('{n} ist wieder daheim in Fogwick – mit dem College-Abschluss in der Tasche.', '{n} is home in Fogwick again – college degree in hand.'), heimDr: L('{n} ist zurück – und darf sich jetzt Doktor nennen.', '{n} is back – and it’s “Doctor” now.'),
    bleibt: L('{n} bleibt nach der {o} in der Stadt – eine gute Stelle wartet. Daheim ist man stolz.', '{n} is staying in the city after {o} – a good job is waiting. Everyone at home is proud.'),
    karte0: L('Eine Karte von {n} von der {o}: „Das Essen ist schlimm, die Bücher sind schwer, und mir fehlt der Nebel.“', 'A postcard from {n} at {o}: “The food is awful, the books are heavy, and I miss the fog.”'),
    karte1: L('Eine Karte von {n} von der {o}: „Alles ist so groß hier. Grüßt mir den See!“', 'A postcard from {n} at {o}: “Everything is so big here. Say hi to the lake for me!”'),
    karte2: L('Eine Karte von {n} von der {o}: „Prüfung bestanden! Hebt mir ein Stück Kuchen auf.“', 'A postcard from {n} at {o}: “Passed my exam! Save me a slice of pie.”') },
  mem: {
    de: { s_m_lw3Lehre: 'die Lehre bei {b} angefangen', s_m_lw3Gesell: 'den Gesellenbrief als {f} in der Hand gehalten', s_m_lw3GesellEl: '{n} hat den Gesellenbrief – so stolz', s_m_lw3Stip: 'das Fogwick-Stipendium bekommen',
      s_m_lw3Fort: 'zum Studieren an die {o} gegangen', s_m_lw3FortEl: '{n} zum Bus gebracht – fort zum Studieren', s_m_lw3Heim: 'nach dem Studium heimgekommen', s_m_lw3HeimEl: '{n} am Bus abgeholt – endlich wieder da',
      s_m_lw3BleibtEl: '{n} hat anderswo das Glück gefunden', s_m_lw3Kurs_meister: 'den Meisterbrief geschafft – nach vielen Abenden', s_m_lw3Kurs_abend: 'an der Abendschule die Matura nachgeholt', s_m_lw3Kurs_pflege: 'den Fachkurs Pflege geschafft',
      s_m_lw3Kurs_kita: 'den Fachkurs Kindergarten geschafft', s_m_lw3Kurs_buero: 'den Fachkurs Büro geschafft', s_m_lw3Kurs_technik: 'den Fachkurs Technik geschafft', s_m_lw3Kurs_polizei: 'den Polizei-Kurs bestanden', s_l_stip: 'Fogwick-Stipendium' },
    en: { s_m_lw3Lehre: 'started an apprenticeship at {b}', s_m_lw3Gesell: 'held the journeyman papers as {f} at last', s_m_lw3GesellEl: '{n} got the journeyman papers – so proud', s_m_lw3Stip: 'won the Fogwick Scholarship',
      s_m_lw3Fort: 'left for {o} to study', s_m_lw3FortEl: 'saw {n} off at the bus – away to study', s_m_lw3Heim: 'came home after studying', s_m_lw3HeimEl: 'picked {n} up at the bus – home at last',
      s_m_lw3BleibtEl: '{n} found happiness somewhere else', s_m_lw3Kurs_meister: 'earned the master craftsman papers – many late nights', s_m_lw3Kurs_abend: 'finished the diploma at night school', s_m_lw3Kurs_pflege: 'passed the nursing course',
      s_m_lw3Kurs_kita: 'passed the childcare course', s_m_lw3Kurs_buero: 'passed the office course', s_m_lw3Kurs_technik: 'passed the technical course', s_m_lw3Kurs_polizei: 'passed the police course', s_l_stip: 'Fogwick Scholarship' } } };
/* LW3-2-TEXT Ende */

/* ---------- Messen Etappe 2 ---------- */
function messen2() { const s = S(); if (!s) return null; const P0 = s.people.filter(p => !story(p)), er = P0.filter(p => (p.age || 0) >= 19 && p.role !== 'schueler');
  const nachHk = [0, 1, 2, 3, 4].map(g => { const L0 = P0.filter(p => p.wg16 && p.wg16.w !== 'alt' && p.hk && p.hk.g === g); return { n: L0.length, hs: L0.filter(p => p.wg16.w === 'hs').length, lehre: L0.filter(p => p.wg16.w === 'lehre').length, col: L0.filter(p => p.wg18 && p.wg18.w === 'col').length, ts: L0.filter(p => p.wg18 && p.wg18.w === 'ts').length, stip: L0.filter(p => p.wg16.st).length }; });
  const edu = [0, 0, 0, 0, 0]; for (const p of er) edu[clamp(p.edu || 0, 0, 4)]++;
  const j = P0.filter(p => (p.age || 0) >= 19 && (p.age || 0) <= 22 && p.role !== 'schueler');
  return { nachHk, edu, er: er.length, gesell: er.filter(p => p.brief && p.brief.s === 1).length, meister: er.filter(p => p.brief && p.brief.s >= 2).length, anl: er.filter(p => p.anl && !p.brief).length,
    lehrl: P0.filter(p => p.lehre && p.lehre.b).length, lehrW: P0.filter(p => p.lehre && !p.lehre.b).length, lehrl1617: P0.filter(p => p.lehre && p.lehre.b && (p.age || 0) < 18).length,
    fort: P0.filter(p => p.wgFort).length, kurs: P0.filter(p => p.kurs).length, j1922: j.length, j1922neg: j.filter(p => (p.geld || 0) < 0).length, j1922job: j.filter(p => p.job || p.pacht).length,
    j1922lehre: j.filter(p => p.brief && p.brief.d >= 0).length, j1922negLehre: j.filter(p => (p.geld || 0) < 0 && (p.brief && p.brief.d >= 0 || p.wg16 && p.wg16.w === 'lehre')).length,
    stip: Object.assign({}, stip()), z: Object.assign({}, zn()) }; }

// ---------- Anschluss ----------
let hk = false;
(function warte(n) {
  try { i18n(); if (!hk && W.G && W.G.on) { hk = true;
    W.G.on('event', e => { if (!e) return; try { if (e.type === 'day') { tag(); tag2(); } /* LW3-2 */ }   /* Auszug: sim.js famEmit ruft WG.auszug sofort */ catch (er) { console.warn('WG', er); } }); } } catch (e) { hk = false; }
  const s0 = S(); if (s0 && s0.people && !s0.lw3) safe(() => boot(s0)); if (s0 && s0.people && s0.lw3e == null) safe(() => boot2(s0));   /* LW3-2 */   /* Spielstand schon geladen, bevor werdegang.js da war: gleich übernehmen */
  if ((!hk || !i18n() || !(s0 && s0.lw3)) && n < 240) setTimeout(() => warte(n + 1), 250);
})(0);
setInterval(() => { try { ladenFix(); } catch (e) { /* egal */ } }, 1500);   /* LW3-2: nach dem Laden Auswärtige verstecken, Lehrlinge behalten ihre Rolle */
root.WG = { CFG, HAERTE, haerte, hkHtml /* LW3-6 */, T, herkunft, hkAusSeed, hkAusEltern, vorbild, vbWahl, vbInfo, geworden, antrieb, drangPlus, sparPlus, lpF, umgang, lehrling, kBoden, zahler, kindKosten, kostgeld, starthilfe, auszug, boot, tag, akteHtml, messen, i18n,
  /* LW3-2 */ C2, lernlust, punkte, entscheide16, entscheide18, lehreSuche, lehreAn, vorrang, rolle, lehrKind, lohnF, fachOf, fachName, gesellenbrief, briefAbleiten, fortGehen, heimkehr, nachCollege, doktorWahl, kurseJahr, kursPlaetze, boot2, tag2, schulTag, zeugnis, weg, grund, akteHtml2, karte, stip, stipFrei, stipSet, stipNimm, stipHtml, stipBind, stipZeigen, messen2, T2 };
})(typeof window !== 'undefined' ? window : globalThis);
