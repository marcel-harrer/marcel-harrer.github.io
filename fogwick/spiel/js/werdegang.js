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
const HAERTE = {
  0: { kostgeld: 0.3, starthilfe: [0, 100, 300, 800, 2000], startReserve: 300, startAnteil: 0.5 },   // normal: fängt auf
  1: { kostgeld: 0.4, starthilfe: [0, 50, 150, 500, 1500], startReserve: 600, startAnteil: 0.35 }    // Hardcore (später): knapp
};
const haerte = () => { const v = safe(() => (W.WP && W.WP.haerte != null ? W.WP.haerte : S().lw3h), 0); return HAERTE[v] || HAERTE[0]; };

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
function umgang(p) { const t = (p && p.traits) || []; let v = st(p, 'herz') * 0.5 + st(p, 'gesellig') * 0.2 + 1.5;
  if (t.includes('hilfsbereit')) v += 1.5; if (t.includes('gelassen')) v += 1; if (t.includes('reizbar')) v -= 2; if (t.includes('eigenbroetler')) v -= 1; if (t.includes('rebell')) v -= 0.5;
  return clamp(v, 0, 10); }

// ---------- 5) Geld in der Familie ----------
const lehrling = p => !aus() && !!(p && p.lehre);   // Etappe 2 setzt p.lehre (wohlstand.js istKind: Lehrlinge verdienen)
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
const T = {   /* LW3-1-TEXT: Entwurf, Fable überarbeitet später */
  hk: L('Herkunft', 'Roots'), vb: L('Vorbild', 'Hero'), an: L('Antrieb', 'Drive'),
  g0: L('aus armem Haus', 'grew up poor'), g1: L('aus einfachem Haus', 'grew up on little'), g2: L('aus normalem Haus', 'grew up comfortable'), g3: L('aus gutem Haus', 'grew up well-off'), g4: L('aus reichem Haus', 'grew up wealthy'),
  e2: L('Eltern mit Matura', 'parents finished school'), e3: L('Eltern studiert', 'parents went to college'), b: L('Familienbetrieb', 'family business'),
  a_auf: L('will es einmal besser haben', 'wants more than they had'), a_ein: L('hat sich eingerichtet', 'has settled in'), a_satt: L('es war immer genug da', 'there was always enough'),
  mem: {
    de: { s_m_lw3Auszug: 'in die erste eigene Wohnung gezogen', s_m_lw3AuszugEl: '{n} ist ausgezogen – das Haus ist stiller', s_m_lw3Start: 'Starthilfe von zu Hause: {n}', s_m_lw3StartEl: '{n} etwas mitgegeben für den Start' },
    en: { s_m_lw3Auszug: 'moved into a first place of their own', s_m_lw3AuszugEl: '{n} moved out – the house is quieter', s_m_lw3Start: 'a little start-up money from home: {n}', s_m_lw3StartEl: 'gave {n} a little something to start out' } } };
const tx = o => (o ? (W.LANG === 'en' ? o.en : o.de) : '');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function akteHtml(p) { if (aus() || !p || story(p) || !p.hk) return ''; const h = p.hk, z = [];
  let w = tx(T['g' + clamp(h.g, 0, 4)]); if (h.e >= 2) w += ', ' + tx(T['e' + Math.min(3, h.e)]); if (h.b) w += ', ' + tx(T.b); z.push([tx(T.hk), w]);
  const o = vorbild(p); if (o) z.push([tx(T.vb), o.first + ' ' + o.last]);
  const a = antrieb(p).k; if (a) z.push([tx(T.an), tx(T['a_' + a])]);
  return z.map(r => '<div class="zl-r"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>').join(''); }
function i18n() { const I = W.I18N; if (!I || !I.de) return false; if (I.de.s_m_lw3Auszug) return true; Object.assign(I.de, T.mem.de); if (I.en) Object.assign(I.en, T.mem.en); return true; }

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
    ug, n: Object.assign({}, zn()) }; }

// ---------- Anschluss ----------
let hk = false;
(function warte(n) {
  try { i18n(); if (!hk && W.G && W.G.on) { hk = true;
    W.G.on('event', e => { if (!e) return; try { if (e.type === 'day') tag(); }   /* Auszug: sim.js famEmit ruft WG.auszug sofort */ catch (er) { console.warn('WG', er); } }); } } catch (e) { hk = false; }
  const s0 = S(); if (s0 && s0.people && !s0.lw3) safe(() => boot(s0));   /* Spielstand schon geladen, bevor werdegang.js da war: gleich übernehmen */
  if ((!hk || !i18n() || !(s0 && s0.lw3)) && n < 240) setTimeout(() => warte(n + 1), 250);
})(0);
root.WG = { CFG, HAERTE, haerte, T, herkunft, hkAusSeed, hkAusEltern, vorbild, vbWahl, vbInfo, geworden, antrieb, drangPlus, sparPlus, lpF, umgang, lehrling, kBoden, zahler, kindKosten, kostgeld, starthilfe, auszug, boot, tag, akteHtml, messen, i18n };
})(typeof window !== 'undefined' ? window : globalThis);
