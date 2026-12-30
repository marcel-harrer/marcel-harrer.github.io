// Fogwick 1985 – Laufbahn (Lebenswege 3, Etappe 3 „Laufbahn und Lohn“, Etappe 4 „Bewegung“). Marker LW3-3, LW3-4. window.LB
// Plan: /home/claude/konzept/Lebenswege 3 Gesamtplan.md (3.1–3.5, 5.2, 5.3, 9 Zeile „3 – Laufbahn und Lohn“).
//  1) Betriebsgröße aus den Stellen (DB(b).jobs): klein 1–2 · mittel 3–6 · groß 7+ [S] – gegen die echten Gebäude geprüft:
//     Baufirma 4/4/5/7 → mittel, mittel, mittel, groß · Hotel 3/4/6/8 → mittel … groß · Kiosk/Imbiss 1 → klein · Werkstatt 2 → klein · Werke/Kaufhaus → groß.
//     (Plan-Grenzen 1–3/4–7/8+ hätten Baufirma nie groß gemacht und Bäckerei, Schule, Hotel Stufe 1 zu „klein“.)
//  2) Stufen p.wohl.rg 0 Lehrling · 1 Hilfskraft · 2 Fachkraft · 3 Vorarbeiter · 4 Meister/rechte Hand · 5 Abteilungsleiter · 6 Geschäftsführer, Punkte p.wohl.lp.
//     Stellen über 2 sind begrenzt (slots), wer mehr Punkte hat, bekommt die freie Stelle. Niemand wird zurückgestuft (Alt-Bestand darf über den Stellen liegen).
//  3) Lohn (wohlstand.js lohnOf): Basis × Gebäude-Stufe × Stadtstufe × Erfahrung × LB.lohnF (Stufe × Fleiß × Pflicht-Beruf × k). p.inc ist nicht mehr im Lohn,
//     sondern folgt der Stufe (höchstens ±1 je Jahr). Lohn-Garantie p.wohl.lg: kein Lohn sinkt am Update-Tag (bis Beförderung oder Stellenwechsel).
//  4) Pflicht-Berufe (Arzt = Doktor, Lehrer/Apotheker/Tierarzt = College, Polizei = Matura + Kurs, Kindergarten = Fachkurs, Feuerwehr = Gesellenbrief, Büro = Matura).
//     Fehlt die Pflicht-Kraft: Vertretung aus Riverbend, Betrieb 80 % (statt BILDUNG.keyF 90 %). Arzt: Lohn ×2,6, längere Schicht + 1 Bereitschaft je Woche.
//  5) Migration Teil 2 (S.lw3l): bef → Stufe, Schlüsselkräfte ≥ 4, Pflicht-Abschlüsse geschenkt, Lohn-Garantie, 30 Tage Schonfrist auf 100 %.
//  6) Empfehlung (NETZ.empfehlung, Vitamin B) bei freien Stellen und Beförderungen, falls netz.js da ist; sonst neutral.
// Nie unterbrechen: nur stille Neuigkeiten, Erinnerungen, Karten-Zeilen. Messschalter: window.LB_AUS = true → alte Lohn-Formel und Schlüsselstellen (Etappe 2).
(function (root) {
'use strict';
const W = root, G = () => W.G, S = () => W.G && W.G.S, SIM = () => W.SIM, PE = () => W.PEOPLE, WO = () => W.WOHL, WG = () => W.WG;
const aus = () => !!W.LB_AUS;
const an = () => !aus() && !!(S() && S().lw3l != null);
const an4 = () => an() && !W.LB4_AUS;   /* LW3-4: Messschalter window.LB4_AUS = true → Etappe 4 aus (Kasse an/aus) */
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const day = () => (S() ? S().day | 0 : 0);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const story = p => !!(p && (p.main || p.key));
const st = (p, k) => { const s = p && p.stats; return s && s[k] != null ? s[k] : 5; };
const hz = (a, s) => { let h = (Math.imul((a >>> 0) ^ 0x85ebca6b, 2654435761) ^ Math.imul((s | 0) + 7, 40503)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const DB = b => safe(() => SIM().DB(b), null);
const bOf = id => (id ? safe(() => SIM().bOf(id), null) : null);
const byId = id => (id ? safe(() => SIM().personById(id), null) : null);
const edu = p => (p && p.edu) || 0;
const fk = (p, k) => !!(p && p.fk && p.fk.indexOf(k) >= 0);
const meister = p => !!(p && p.brief && p.brief.s >= 2);
const fachOf = b => safe(() => WG().fachOf(b), '') || '';
const lehrling = p => safe(() => WG().lehrling(p), false);

// ---------- Stellschrauben [S] ----------
const CFG = { klein: 2, mittel: 6, vertF: 0.8, schon: 30, k: 1.0, lpB: 0.5, lpF: 0.1, fach: 1.15, wechsel: 0.6, anlTage: 48, anlFleiss: 5, anwerb: 12, anwerbTakt: 24,
  neuTage: 24, meisterG: 600, treueTage: 144, incTakt: 48, rhPacht: 1, pflichtStufe: 0.4, arztVor: 1, arztNach: 2, arztKurz: 11, bereitAb: 60 };
const STUFE_F = [1, 0.85, 1.0, 1.2, 1.45, 1.75, 2.3];   /* rg 0: Lehrlings-Lohn macht werdegang.js (×0,45 / ×0,75) */
const PUNKTE = [0, 0, 0, 60, 120, 200, 300];
const fleissF = p => 0.85 + 0.035 * st(p, 'fleiss');   /* Rechenprobe 3.4: Fleiß 2 → 0,92 · 4 → 0,99 · 5 → 1,025 · 8 → 1,13 · 9 → 1,165 */

// ---------- Pflicht-Berufe (Plan 3.5) ----------
const OFFICE = { q: p => edu(p) >= 2, f: 1.0, leit: 3, k: 'buero' };
const PF = {
  arzt: { q: p => edu(p) >= 4, f: 2.45, k: 'arzt', lang: 1 },   /* Plan ×2,6; mit Gebäude-Stufe + Erfahrung sonst > 1.400 G */
  vet: { q: p => edu(p) >= 3, f: 1.9, k: 'vet' },
  pharmacy: { q: p => edu(p) >= 3, f: 1.7, k: 'apo' },
  schule: { q: p => edu(p) >= 3, f: 1.35, k: 'lehrer' }, hauptschule: { q: p => edu(p) >= 3, f: 1.35, k: 'lehrer' },
  kindergarten: { q: p => fk(p, 'kita') || fk(p, 'pflege') || edu(p) >= 3, f: 1.05, k: 'kita', anl: { tage: 48, herz: 6, fk: 'kita' } },
  polizei: { q: p => edu(p) >= 2 && fk(p, 'polizei'), f: 1.35, k: 'polizei', anl: { tage: 24, edu: 2, fk: 'polizei' } },
  feuerwehr: { q: p => !!p.brief, f: 1.2, k: 'feuer' }, fireshed: { q: p => !!p.brief, f: 1.2, k: 'feuer' },
  sparkasse: OFFICE, bank: OFFICE, rathaus: OFFICE, postoffice: OFFICE, library: OFFICE
};
const ING = { werk_t: 1, werk_g: 1, werk_k: 1, computers: 1, spielfabrik: 1, tvsender: 1 };   /* Ingenieur: College ×1,5 (keine Pflicht) */
const BUERO_T = { sparkasse: 1, bank: 1, rathaus: 1, postoffice: 1, library: 1, computers: 1, spedition: 1, autohaendler: 1, tvsender: 1, hotel: 1, motel: 1, pharmacy: 1 };
const HAND = { baecker: 1, fleischer: 1, tischler: 1, maurer: 1, kfz: 1, friseur: 1, florist: 1, koch: 1, landwirt: 1, fabrik: 1 };
const pfOf = b => (b ? PF[b.t] || null : null);
function buero(b) { const d = DB(b); return !!b && (BUERO_T[b.t] || (d && (d.cat === 'public' || d.cat === 'shops'))); }
const handwerk = b => !!HAND[fachOf(b)];

// ---------- Betriebsgröße und Stellen (3.1) ----------
const jobsOf = b => { const d = DB(b); return d && d.jobs && !d.cap ? d.jobs : 0; };
function groesse(b) { const n = jobsOf(b); return !n ? '' : n <= CFG.klein ? 'k' : n <= CFG.mittel ? 'm' : 'g'; }
function slots(b) { const n = jobsOf(b), g = groesse(b), o = { 3: 0, 4: 0, 5: 0, 6: 0 }; if (!n) return o;
  if (g === 'k') { o[4] = n >= 2 || (CFG.rhPacht && (b.paechter || b.eigen)) ? 1 : 0; return o; }   /* klein: nur die rechte Hand */
  o[4] = g === 'g' ? Math.max(1, Math.floor(n / 10)) : 1; if (g === 'm') { o[3] = n >= 4 ? 1 : 0; return o; }   /* Werk mit 30 Stellen: 3 Meister */
  o[6] = 1; o[5] = Math.max(1, Math.floor(n / 10)); o[3] = Math.max(0, Math.floor((n - 3) / 5)); return o; }

// ---------- Mitarbeiter je Gebäude (einmal je Tag) ----------
let wD = -1, wM = new Map(), wS = null;
function wmap() { const s = S(); if (!s) return wM; const d = day(); if (d === wD && s === wS) return wM; wD = d; wS = s; wM = new Map();
  for (const p of s.people) if (p.job && p.role !== 'schueler' && !story(p)) { let L = wM.get(p.job); if (!L) wM.set(p.job, L = []); L.push(p); } return wM; }
const workers = b => (b ? wmap().get(b.id) || [] : []);
const da = p => !p.wgFort && p.st !== 'away';

// ---------- Qualifikation ----------
const pflichtOk = (p, b) => { const f = pfOf(b); return !!(f && f.q(p)); };
function quali(p, b) {   /* Stufe ohne Stellen-Grenze: 0 Lehrling · 1 Hilfskraft · 2 Fachkraft */
  if (!b) return 1; if (lehrling(p) && p.lehre && p.lehre.b === b.id) return 0;
  if (pflichtOk(p, b)) return 2; const f = fachOf(b);
  if (p.brief && f && p.brief.f === f) return 2;
  if (edu(p) >= 2 && buero(b)) return 2;
  if (f && p.anl === f) return 2;
  const w = p.wohl || {}; if (w.an === b.id) return 2; return 1; }
const fachPasst = (p, b) => !!b && (pflichtOk(p, b) || (p.brief && p.brief.f === fachOf(b)) || (edu(p) >= 2 && buero(b)) || (edu(p) >= 3 && ING[b.t]));
function darf(p, r, b) {   /* Plan 3.2: Punkte + Bildung oder Fleiß + Treue */
  const w = p.wohl || {}, lp = w.lp || 0, jt = w.jt || 0, f = st(p, 'fleiss'), e = edu(p), g = groesse(b), pf = pfOf(b);
  if (r >= 5 && g !== 'g') return false; if (r >= 4 && pf && !pf.q(p)) return false; if (r >= 5 && pf && pf.leit && e < pf.leit) return false;
  if (r === 3) return (w.rg || 0) >= 2 && lp >= PUNKTE[3];
  if (r === 4) return lp >= PUNKTE[4] && (meister(p) || e >= 2 || (f >= 8 && jt >= 96));
  if (r === 5) return lp >= PUNKTE[5] && (e >= 3 || (e >= 2 && jt >= 96) || (meister(p) && f >= 8 && jt >= 144));
  if (r === 6) return lp >= PUNKTE[6] && ((e >= 3 && (w.d4 || 0) >= 96) || (meister(p) && f >= 9 && jt >= 240));
  return false; }

// ---------- Lohn (5.2) ----------
function berufF(p, b, t) {   /* Pflicht-Beruf / Pflege / Ingenieur */
  const pf = PF[t]; if (pf && pf.q(p)) return pf.f;
  if ((t === 'arzt' || t === 'seniorenheim') && fk(p, 'pflege')) return 1.15;
  if (ING[t] && edu(p) >= 3) return 1.5; return 1; }
function lohnF(p, c) {   /* wohlstand.js lohnOf: ersetzt incF, befF, eduF2/3, WIRT.lohnF */
  c = c || {}; const w = p.wohl || {}, b = p.job ? bOf(p.job) : null, t = c.jobT || (b && b.t) || '';
  let sf = p.pacht ? 1 : w.rg == null ? 1 : w.tr && w.rg === 3 ? STUFE_F[3] : STUFE_F[clamp(w.rg | 0, 0, 6)];
  const bf = p.pacht ? 1 : berufF(p, b, t); if (bf > 1.3 && sf > 1) sf = 1 + (sf - 1) * CFG.pflichtStufe;   /* Arzt/Lehrer: Leitung zählt weniger, der Beruf trägt den Lohn */
  return sf * fleissF(p) * bf * CFG.k; }
function garantie(p, l, c) {   /* Lohn-Garantie: nie unter dem alten Lohn, bis der neue ihn überholt oder die Stelle wechselt (personTag räumt auf) */
  const w = p.wohl, g = w && w.lg; if (!g || aus() || (p.job || 0) !== g.j || (p.pacht || 0) !== g.pa) return l;
  const m = g.g * (c && c.gearbeitet === false ? WO().P.krankF : 1); return l < m ? m : l; }
let eig = new Set();
const incZiel = (p, w) => (p.pacht || eig.has(p.id) ? Math.max(p.inc || 2, 4) : edu(p) >= 4 && pflichtOk(p, bOf(p.job)) ? 4 : [1, 1, 2, 2, 3, 4, 4][clamp(w.rg | 0, 0, 6)]);

// ---------- Arbeitszeit (Arzt: länger + Bereitschaft) ----------
const azC = new Map(); let azD = -1;
function istArzt(p) { const d = day(); if (d !== azD) { azC.clear(); azD = d; } let v = azC.get(p.id); if (v === undefined) { const b = p.job ? bOf(p.job) : null; v = !!(b && b.t === 'arzt' && PF.arzt.q(p)); azC.set(p.id, v); } return v; }
function arztSchicht(sh) { const a = sh[0], e = sh[1]; if (!(a < e) || e - a >= CFG.arztKurz) return sh; return [Math.max(0, a - CFG.arztVor), Math.min(24, e + CFG.arztNach)]; }   /* kurze Praxis-Tage: früher hin, später heim */
const wTage = d => (!d || !d.days || d.days === 'all' ? 7 : d.days === 'mofr' ? 5 : d.days === 'mosa' ? 6 : 3);
function bereitTag(d) { if (!d) return -1; const s0 = arztSchicht(d.shift || [8, 17]), h = (s0[1] - s0[0]) * wTage(d); if (h >= CFG.bereitAb) return -1; return d.days === 'mofr' ? 5 : d.days === 'mosa' ? 6 : -1; }   /* Bereitschaft nur, wenn die Woche sonst kurz wäre */
function bereit(p) { const d = DB(bOf(p.job)); return bereitTag(d) === day() % 7; }
function shift(p, sh) { if (!sh || !an() || !p || p.role === 'schueler' || !istArzt(p)) return sh; return bereit(p) ? sh : arztSchicht(sh); }
function workDay(p, ok) { if (ok || !an() || !p || p.role === 'schueler' || !istArzt(p)) return ok; return bereit(p); }
function stunden(p) { const b = bOf(p.job), d = DB(b); if (!d || p.role === 'schueler') return 0; const base = d.shift || [8, 17], len = s0 => (s0[0] < s0[1] ? s0[1] - s0[0] : 24 - s0[0] + s0[1]);   /* Stunden je Woche */
  if (!istArzt(p)) return len(base) * wTage(d); return len(arztSchicht(base)) * wTage(d) + (bereitTag(d) >= 0 ? len(base) : 0); }

// ---------- Zähler ----------
const zn = () => { const s = S(); if (!s) return {}; return s.lw3n || (s.lw3n = {}); };
const zaehl = (k, v) => { const o = zn(); o['lb_' + k] = (o['lb_' + k] || 0) + (v == null ? 1 : v); };

// ---------- Migration Teil 2 (5.3) ----------
function lohnJetzt(p) { const W0 = WO(); return safe(() => W0.lohnOf(p, Object.assign(SIM().wctx(p), { gearbeitet: true })), 0); }
function schenk(p, b) { const pf = pfOf(b); if (!pf || pf.q(p)) return 0;
  if (b.t === 'arzt') p.edu = 4; else if (pf.k === 'vet' || pf.k === 'apo' || pf.k === 'lehrer') p.edu = Math.max(edu(p), 3);
  else if (pf.k === 'polizei') { p.edu = Math.max(edu(p), 2); (p.fk = p.fk || []).push('polizei'); }
  else if (pf.k === 'kita') (p.fk = p.fk || []).push('kita');
  else if (pf.k === 'feuer') p.brief = { f: fachOf(b) || 'handel', s: 1, d: -1, n: 0, alt: 1 };
  else if (pf.k === 'buero') p.edu = Math.max(edu(p), 2);
  delete p.eduK; return 1; }
function boot(s) { s = s || S(); if (aus() || !s || !s.people || s.lw3l != null) return 0; if (W.WG && s.lw3e == null) return 0;   /* erst nach werdegang.js (Briefe, Doktor) */
  const alt = (s.day | 0) > 2, alte = new Map(); let n = 0, g = 0;
  if (alt) for (const p of s.people) if (!story(p) && (p.job || p.pacht) && p.role === 'erwachsen') alte.set(p.id, lohnJetzt(p));   /* alter Lohn, solange s.lw3l noch fehlt (an() = false) */
  wD = -1; const M = wmap();
  for (const b of s.b) { const pf = pfOf(b), L = M.get(b.id); if (!pf || !L || !L.length) continue;
    const da0 = L.filter(da); if (b.t === 'arzt' || b.t === 'vet' || b.t === 'pharmacy') { if (!da0.some(pf.q)) { const best = da0.slice().sort((a, c) => edu(c) - edu(a) || a.id - c.id)[0]; if (best) g += schenk(best, b); }
      if (b.t === 'arzt') for (const p of L) if (!pf.q(p) && !fk(p, 'pflege')) (p.fk = p.fk || []).push('pflege'); }
    else for (const p of L) g += schenk(p, b); }   /* „Wer heute Lehrer, Polizist … ist, bekommt den Abschluss“ */
  const key = new Set(); if (W.BILDUNG) for (const b of s.b) { const k = safe(() => W.BILDUNG.keyOf(b), null); if (k && k.ok && k.p && k.req >= 2) key.add(k.p.id); }
  for (const p of s.people) { if (story(p) || p.role === 'schueler' || !(p.age >= 16)) continue; const w = WO() ? WO().wohlOf(p) : (p.wohl = p.wohl || {}), b = p.job ? bOf(p.job) : null;
    if (!b) continue; const q = quali(p, b), bef = w.bef || 0; let r = bef >= 2 ? 4 : bef === 1 ? Math.max(3, q) : q; if (key.has(p.id)) r = Math.max(r, 4); if (pfOf(b) && r >= 4 && !pflichtOk(p, b)) r = 3;
    if (lehrling(p)) r = 0; w.rg = r; w.lp = Math.max(w.lp || 0, PUNKTE[r] + Math.min(40, (w.jt || 0) * 0.3)); w.lb = p.job; w.lbj = w.jt || 0; if (r >= 4) w.d4 = Math.min(96, w.jt || 0); n++; }
  s.lw3l = s.day | 0; if (alt) s.lw3lA = 1; wD = -1;
  for (const p of s.people) { const w = p.wohl; if (!w) continue; if (w.rg != null) syncBef(w); const a = alte.get(p.id); if (a > 0) { w.lg = { g: a, j: p.job || 0, pa: p.pacht || 0, r: w.rg | 0 }; } }
  zaehl('mig', n); zaehl('migPflicht', g); return n; }
function syncBef(w) { const m = w.rg >= 4 ? 2 : w.rg >= 3 ? 1 : 0; if ((w.bef || 0) < m) w.bef = m; }   /* ziel-leiter.js / werdegang.js lesen bef weiter */

// ---------- Beförderung ----------
const L2 = (de, en) => ({ de, en });
function befoerdern(p, r, b, wie) { const w = p.wohl, alt = w.rg | 0; w.rg = r; w.rd = day(); delete w.tr; delete w.ab; syncBef(w); zaehl('bef' + r); if (wie) zaehl('bef_' + wie);
  if (!S().fresh) { safe(() => PE().mem(p, 'wl_befoerderung')); p.mood = clamp((p.mood || 0) + 1, -10, 10); p.glow = Math.max(p.glow || 0, 2);
    if (r >= 3 && r > alt) news(p, b, r, wie); } }
function news(p, b, r, wie) { const N = W.NEWS; if (!N || !N.add) return; const nm = rangName(r, b, p, 'de'), ne = rangName(r, b, p, 'en'), bn = safe(() => SIM().bn(b), b.t);
  const t = { de: fill(T.nBef.de, { n: p.first + ' ' + p.last, r: nm, b: bn }) + (wie === 'empf' ? ' ' + T.nEmpf.de : wie === 'treue' ? ' ' + T.nTreue.de : wie === 'nf' ? ' ' + T4.nNf.de : ''), en: fill(T.nBef.en, { n: p.first + ' ' + p.last, r: ne, b: bn }) + (wie === 'empf' ? ' ' + T.nEmpf.en : wie === 'treue' ? ' ' + T.nTreue.en : wie === 'nf' ? ' ' + T4.nNf.en : '') };
  safe(() => N.add({ k: 'wl_ev_befoerderung', cat: 'meldung', ic: 'urkunde', col: 'gelb', t, bun: { de: T.bunBef.de, en: T.bunBef.en } })); }
function stelleFrei(b, r, L) { const sl = slots(b)[r] || 0; let n = 0; for (const p of L) if ((p.wohl && p.wohl.rg | 0) === r && !(p.wohl.tr && r === 3)) n++; return sl - n; }
function beste(b, r, L) { const c = L.filter(p => p.wohl && p.wohl.rg != null && (p.wohl.rg | 0) >= 2 && (p.wohl.rg | 0) < r && !(p.wohl.rd === day()) && darf(p, r, b));   /* auch über eine fehlende Stufe hinweg (kleine Betriebe: Fachkraft → rechte Hand) */
  if (!c.length) return null; c.sort((x, y) => (y.wohl.lp || 0) - (x.wohl.lp || 0) || x.id - y.id);
  if (c.length > 1 && W.NETZ && W.NETZ.empfehlung && b.lbE !== day()) { b.lbE = day(); const top = c[0].wohl.lp || 0, nah = c.filter(p => (p.wohl.lp || 0) >= top * 0.85);   /* Vitamin B: unter den fast Gleichguten */
    const e = nah.length > 1 ? safe(() => W.NETZ.empfehlung(b, nah, Math.random), null) : null; if (e && e.p && nah.includes(e.p)) return [e.p, 'empf']; }
  return [c[0], '']; }
function befTag(b, L) { for (let r = 6; r >= 3; r--) { let g = 0; while (stelleFrei(b, r, L) > 0 && g++ < 3) { const o = beste(b, r, L); if (!o) break; befoerdern(o[0], r, b, o[1]); } } }

// ---------- Tageslauf ----------
function treueMeister(p, b) { const w = p.wohl; if ((w.rg | 0) < 4 || meister(p) || st(p, 'fleiss') < 8 || (w.jt || 0) < CFG.treueTage || pfOf(b)) return;   /* Betrieb zahlt den Meisterkurs */
  const f = (p.brief && p.brief.f) || p.anl || fachOf(b); if (!f) return; p.brief = Object.assign(p.brief || { d: -1, n: 0 }, { f, s: 2, dm: day(), lb: 1 });
  const s = S(); s.gold -= CFG.meisterG; const Lg = s.ledger; if (Lg && Lg.today) { Lg.today.s_l_lbKurs = (Lg.today.s_l_lbKurs || 0) - CFG.meisterG; if (Lg.month) Lg.month.s_l_lbKurs = (Lg.month.s_l_lbKurs || 0) - CFG.meisterG; }
  if (b.earned != null) b.earned -= CFG.meisterG; zaehl('treueMeister'); if (!s.fresh) safe(() => PE().mem(p, 'lbTreue', { b: safe(() => SIM().bn(b), b.t) })); }
function anlernen(p, b, w) { const pf = pfOf(b); if (!pf || !pf.anl || pf.q(p)) return; const a = pf.anl; if (a.edu && edu(p) < a.edu) return; if (a.herz && st(p, 'herz') < a.herz) return;
  if ((w.jt || 0) >= a.tage) { (p.fk = p.fk || []).push(a.fk); zaehl('anl_' + a.fk); if (!S().fresh) safe(() => PE().mem(p, 'lbKurs_' + a.fk)); } }
function personTag(p, b) { const w = WO() ? WO().wohlOf(p) : p.wohl; const q = quali(p, b), d = day();
  if (w.rg == null) { w.rg = q; w.lp = w.lp || 0; w.lb = p.job; w.lbj = w.jt || 0; if (q >= 2 && edu(p) >= 3 && groesse(b) !== 'k' && !handwerk(b) && !pfOf(b)) { w.rg = 3; w.tr = 1; w.lp = Math.max(w.lp, PUNKTE[3]); zaehl('trainee'); } }   /* College = Trainee */
  if (w.lb !== p.job) { if (w.lb && w.lbT != null && d - w.lbT <= 1 && w.sw !== d) { if (w.sw != null && d - w.sw < C4.jahr) zaehl('swDoppeltAndere'); w.sw = d; zaehl('swAndere'); }   /* LW3-4: direkter Wechsel (auch Weg-Wechsel) zählt fürs Jahres-Limit */ umsteigen(p, w, b, q, 0); }
  w.lbT = d; spurBlock(p, w, b, d);   /* LW3-4 */
  if (lehrling(p)) w.rg = 0; else if ((w.rg | 0) < q) w.rg = q; else if ((w.rg | 0) === 0) w.rg = q;
  if (!w.an && !p.brief && (w.jt || 0) >= CFG.anlTage && st(p, 'fleiss') >= CFG.anlFleiss && !pfOf(b)) { w.an = p.job; if ((w.rg | 0) < 2) w.rg = 2; }   /* angelernt */
  const jt = w.jt || 0, neu = Math.max(0, jt - (w.lbj == null ? jt : w.lbj)); w.lbj = jt;
  if (neu > 0) { let v = (CFG.lpB + st(p, 'fleiss') * CFG.lpF) * (fachPasst(p, b) ? CFG.fach : 1) * safe(() => WG().lpF(p), 1);
    const chef = chefVon(b, p); if (chef && W.NETZ && W.NETZ.chefF) v *= safe(() => W.NETZ.chefF(p, chef), 1); w.lp = (w.lp || 0) + v * Math.min(neu, 3); if ((w.rg | 0) >= 4) w.d4 = (w.d4 || 0) + neu; }
  anlernen(p, b, w); treueMeister(p, b); if (w.lg && lohnJetzt(p) > w.lg.g * 1.001) delete w.lg;   /* neuer Lohn hat den alten überholt */
  if (p.role === 'erwachsen' && !p.pacht && (p.age || 0) >= 19) { const z = incZiel(p, w), i0 = p.inc == null ? 2 : p.inc; if (z !== i0 && (w.jt || 0) >= CFG.incTakt && d - (w.ic == null ? -1e9 : w.ic) >= CFG.incTakt && d - (S().lw3l | 0) >= 12)   /* erst nach einem Jahr im Betrieb, dann höchstens ±1 je Jahr */ { p.inc = i0 + (z > i0 ? 1 : -1); w.ic = d; zaehl(z > i0 ? 'incAuf' : 'incAb'); } } }
function umsteigen(p, w, b, q, R) {   /* Betriebswechsel: 60 % der Punkte gehen mit, Führung wird Fachkraft – außer man wird für eine freie Führungsstelle geholt (R, LW3-4) */
  delete w.lg; w.lp = Math.round((w.lp || 0) * CFG.wechsel); const r0 = w.rg | 0; w.rg = r0 >= 3 && !w.tr ? Math.max(q, 2) : q; delete w.tr; delete w.ab; delete w.bk; w.lb = p.job; w.lbj = w.jt || 0; w.lbD = day(); zaehl('wechsel');
  if (q >= 2 && edu(p) >= 3 && groesse(b) !== 'k' && !handwerk(b) && !pfOf(b) && w.rg < 3) { w.rg = 3; w.tr = 1; w.lp = Math.max(w.lp, PUNKTE[3]); }
  if (R >= 3 && R > (w.rg | 0)) { w.rg = R; delete w.tr; w.lp = Math.max(w.lp, PUNKTE[R]); w.rd = day(); syncBef(w); if (R >= 4) w.d4 = w.d4 || 0; } }
function chefVon(b, p) { const pa = b.paechter ? byId(b.paechter) : b.eigen ? byId(b.eigen) : null; if (pa && pa !== p) return pa; let c = null; for (const o of workers(b)) if (o !== p && o.wohl && (!c || (o.wohl.rg | 0) > (c.wohl.rg | 0))) c = o; return c && (c.wohl.rg | 0) >= 3 ? c : null; }

// ---------- Pflicht: Vertretung, Vorrang bei der Einstellung, Anwerbung ----------
const vC = new Map(); let vD = -1;
function vertretung(b) { if (!b || !pfOf(b) || b.closed) return false; const d = day(); if (d !== vD) { vC.clear(); vD = d; } let v = vC.get(b.id);
  if (v === undefined) { const L = workers(b); v = L.length > 0 && !L.some(p => da(p) && pflichtOk(p, b)); vC.set(b.id, v); } return v; }
/* LW3-8: Pflicht-Kraft bleibt – p ist die einzige passende Kraft in ihrem Pflicht-Betrieb, ohne p wäre die Stelle unbesetzt (sim.js leaseDay/bauaPacht/Gründung, bauantrag.js kandidat) */
function pflichtBleibt(p) { if (!an() || !p || !p.job || p.pacht || story(p)) return false; const b = bOf(p.job); if (!b || b.closed || !pfOf(b) || !pflichtOk(p, b)) return false;
  return !workers(b).some(q => q !== p && q.job === b.id && !q.pacht && da(q) && pflichtOk(q, b)); }
const schonfrist = () => { const s = S(); return !!(s && s.lw3lA && (s.day | 0) < (s.lw3l | 0) + CFG.schon); };
function betriebF(b) { if (!an() || !b || b.closed) return 1; if (!pfOf(b)) return 1; return vertretung(b) && !schonfrist() ? CFG.vertF : 1; }
let vgD = -1;
function vorrang() { if (!an()) return; safe(wechselTag); safe(jungVorrang);   /* LW3-4 */ const s = S(), d = day(); if (vgD === d) return; vgD = d; wD = -1;   /* höchstens 1 Wechsel je Tag, nie entlassen */
  for (const b of s.b) { if (!pfOf(b) || b.closed || b.ohneWeg || b.betrieb === 'leer') continue; const n = jobsOf(b); if (!n) continue; const L = workers(b); if (L.some(p => da(p) && pflichtOk(p, b))) continue;
    let c = s.people.find(p => p.role === 'erwachsen' && !p.job && !p.pacht && !story(p) && !p.queue && !p.wgFort && pflichtOk(p, b) && (!p.jobT || p.jobT === b.t));
    if (!c) c = s.people.find(p => p.role === 'erwachsen' && p.job && !p.pacht && !story(p) && !p.wgFort && pflichtOk(p, b) && ((p.wohl && p.wohl.rg) | 0) < 4 && (() => { const o = bOf(p.job); return o && !pfOf(o); })());   /* Trainee mit College darf in die Praxis wechseln */
    if (!c) continue;
    if ((b.staff || L.length) >= n) { const w = L.filter(p => !pflichtOk(p, b) && !p.pacht && ((p.wohl && p.wohl.rg) | 0) < 4).sort((x, y) => ((x.wohl && x.wohl.rg) | 0) - ((y.wohl && y.wohl.rg) | 0))[0];
      const o = w && s.b.find(x => x !== b && !x.closed && !x.ohneWeg && x.betrieb !== 'leer' && !pfOf(x) && jobsOf(x) > (x.staff || 0) && (!w.jobT || w.jobT === x.t));
      if (!o || !safe(() => SIM().jobSetzen(w, o), false)) continue; zaehl('platz'); }
    if (safe(() => SIM().jobSetzen(c, b), false)) { zaehl('pflichtVorrang'); wD = -1; return; } } }
function anwerben(nur) { const s = S(), d = day(); if (!s.queue || !s.queue.length) return;   /* nur: neuer Eintrag (Ereignis 'queue'), sonst alle Wartenden */
  for (const b of s.b) { if (!vertretung(b)) { if (!nur) delete b.lbV; continue; } if (b.lbV == null) { if (!nur) b.lbV = d; continue; } if (d - b.lbV < CFG.anwerb || (b.lbA != null && d - b.lbA < CFG.anwerbTakt)) continue;
    if (s.people.some(p => !p.job && p.role === 'erwachsen' && pflichtOk(p, b))) continue;
    for (const q of nur ? [nur] : s.queue) { if (q.lbPf) continue; const m = (q.members || []).find(x => (x.age || 0) >= 24 && (x.age || 0) <= 52 && !x.main && !x.key && x.role !== 'schueler'); if (!m) continue;
      schenk(m, b); if (!pflichtOk(m, b)) continue; m.jobT = b.t; q.lbPf = b.t; b.lbA = d; zaehl('anwerb'); zaehl('anwerb_' + b.t); break; } } }
const pachtPlus = (p, b) => (an() && pfOf(b) && pfOf(b).k !== 'buero' && pflichtOk(p, b) ? 20 : 0);   /* sim.js leaseDay */
function fest(p) { const w = p && p.wohl; if (!an() || !w) return false; if ((w.rg | 0) >= 3) return true; if (an4() && w.sw != null && day() - w.sw < C4.jahr) return true;   /* LW3-4: höchstens 1 Wechsel je Jahr, auch über den Weg */
  const b = bOf(p.job); return !!(b && pflichtOk(p, b)); }   /* sim.js wegWechsel: Führung und Pflicht-Kräfte wechseln nicht nur wegen des Wegs */
function empfHire(cand, open) {   /* sim.js hireWeg: Vitamin B – je freie Stelle eine Chance (LW3-4: C4.empfQ statt 35 % je Gebäude und Tag) */
  const out = []; if (!an() || !W.NETZ || !W.NETZ.empfehlung || !cand.length) return out; const d = day(), frei = cand.slice();
  const v4 = an4(); for (const o of open) { if (o.free <= 0 || o.b.lbE2 === d) continue; o.b.lbE2 = d; let k = 0;
    while (o.free > 0 && k < (v4 ? C4.empfMax : 1)) { const gate = v4 ? hz(o.b.id * 131 + k, d * 7 + 3) < C4.empfQ : Math.random() < 0.35; k++; if (!gate) continue;
      const c = frei.filter(p => !p.job && (!p.jobT || p.jobT === o.b.t) && !(pfOf(o.b) && vertretung(o.b) && !pflichtOk(p, o.b) && o.free <= 1));
      if (!c.length) break; const e = safe(() => W.NETZ.empfehlung(o.b, c, () => 0), null); if (!e || !e.p || frei.indexOf(e.p) < 0) break;
      out.push([e.p, o.b]); frei.splice(frei.indexOf(e.p), 1); o.free--; zaehl('empfHire'); } } return out; }

// ---------- LW3-4: Bewegung – Stellenwechsel, Konkurrenz um Stufen, Pacht-Übergabe bei Pflicht-Berufen, Anspruch (Job anbieten), Firmen-Bedingung ----------
/* Plan 4.1: je Person höchstens alle 12 Tage geprüft, höchstens 1 Wechsel im Jahr. Gründe: Fach passt nicht · nächste Stufe 48 Tage blockiert · anderswo höhere Stufe frei ·
   Bruch mit dem Chef (netz.js) · ein Freund holt einen nach. Chance = Mut × 2 % + Drang × 1 % − Ortstreue − kleine Kinder [S]. Niemand wird entlassen, nur Zeilen. */
const C4 = { takt: 12, jahr: 48, block: 36, /* LW3-7: 48 → 36 (Stellenwechsel ≥ 30 %) */ proTag: 4, still: 12, minTage: 24, weit: 40, alter: [19, 58], chMax: 0.6,
  gf: { bruch: 3, hoeher: 3, block: 2.5, fach: 2, freund: 2.5 }, /* LW3-7: freund 1,5 → 2,5 (Wechsel zu Freunden: Stellenwechsel ≥ 30 %, Empfehlung 25–40 %) */ treu: { gewohnheitstier: 8, treu: 3, pflichtbewusst: 2 }, alt50: 4, lang: 3, kinder: 5,
  empfQ: 1, empfMax: 4, /* LW3-7: 0,9/3 → 1/4 (Empfehlung 22 % → Ziel 25–40 %) */ pflTakt: 12, pflTage: 24, pflAbl: 0.15, jungTage: 10 }; /* LW3-7: jungTage 15 → 10 (18–22-Jährige nach der High School schneller in Arbeit) */
const freundOk = (a, b) => !!(a && b && a.rel && b.rel && Math.min(a.rel[b.id] || 0, b.rel[a.id] || 0) >= ((W.NETZ && W.NETZ.CFG && W.NETZ.CFG.freund) || 45));
const naechstR = (w, b) => { const r = (w.rg | 0) + 1; return groesse(b) === 'k' && r === 3 ? 4 : r; };   /* kleiner Betrieb: über der Fachkraft nur die rechte Hand */
function spurBlock(p, w, b, d) { const r = naechstR(w, b); if ((w.rg | 0) < 2 || r > 6 || lehrling(p)) { delete w.bk; delete w.om; return; }
  const blockiert = (r >= 5 && groesse(b) !== 'g' && (w.lp || 0) >= PUNKTE[5]) || (darf(p, r, b) && stelleFrei(b, r, workers(b)) <= 0);
  /* LW3-8: Ziel-Stufe passt sich an den Ort an – keine Dauer-Hänger. Stufe gibt es im Ort nicht → „im Ort geht's nur bis X“; Stelle lange besetzt → vorerst angekommen (48 Tage Ruhe, dann neu) */
  if (!blockiert) { delete w.bk; delete w.om; delete w.omD; return; } const oi = ortInfo(d);
  if (r > oi.max) { delete w.bk; w.om = oi.max; return; } if (w.omD > d) { delete w.bk; return; } delete w.om;
  if (w.bk == null) { w.bk = d; return; } if (d - w.bk >= (oi.frei[r] ? CFG8.frei : CFG8.ruhe)) { delete w.bk; w.om = w.rg | 0; w.omD = d + CFG8.pause; zaehl('lbAngekommen'); } }
const CFG8 = { ruhe: 72, frei: 90, pause: 48 };   /* LW3-8 [S]: Tage blockiert bis „vorerst angekommen“ (ohne / mit freier Stelle dieser Stufe im Ort), Ruhe danach */
let oiD = -1, oiV = null;
function ortInfo(d) { if (oiD === d && oiV) return oiV; const s = S(), fr = {}; let max = 4;   /* höchste Stufe im Ort (großer Betrieb → 6) und freie Führungsstellen je Stufe */
  for (const b of s.b) { const n = jobsOf(b); if (!n || b.closed || b.betrieb === 'leer') continue; if (groesse(b) === 'g') max = 6; for (const r of freiListe(b)) fr[r] = 1; }
  oiD = d; oiV = { max, frei: fr }; return oiV; }
function offen() { const s = S(), o = []; for (const b of s.b) { const n = jobsOf(b); if (!n || b.closed || b.ohneWeg || b.betrieb === 'leer' || (b.t === 'hof' && n <= 1)) continue; const f = n - (b.staff || 0);
    if (f > 0) o.push({ b, free: f, lead: freiListe(b) }); } return o; }
function kinderKlein(p) { const ki = (p.fam && p.fam.ki) || []; for (const id of ki) { const k = byId(id); if (k && (k.age || 0) < 6 && k.home === p.home) return true; } return false; }
function chance(p, g) { const dr = safe(() => W.ZL.drang(p), 5); let v = st(p, 'mut') * 2 + dr; for (const t of p.traits || []) v -= C4.treu[t] || 0;
  if ((p.age || 0) >= 50) v -= C4.alt50; const w = p.wohl || {}; if (day() - (w.lbD != null ? w.lbD : (S().lw3l | 0) - 96) >= 144) v -= C4.lang; if (kinderKlein(p)) v -= C4.kinder;
  return clamp(v / 100 * (C4.gf[g] || 1), 0, C4.chMax); }
function kannWechseln(p, d) { const w = p.wohl; if (!w || w.rg == null || story(p) || p.role !== 'erwachsen' || !p.job || p.pacht || p.stu || p.wgFort || p.queue || lehrling(p)) return false;
  const a = p.age || 0; if (a < C4.alter[0] || a > C4.alter[1]) return false; if (w.sw != null && d - w.sw < C4.jahr) return false; if (d - (w.lbD != null ? w.lbD : -999) < C4.minTage) return false;
  if (w.nf) return false; const b = bOf(p.job); if (!b) return false; if (b.eigen && b.eigen !== p.id && (p.fam && (p.fam.el || []).includes(b.eigen))) return false;   /* rechte Hand ab 55 und Familienbetrieb bleiben */
  const pa = b.paechter ? byId(b.paechter) : null; if (pa && p.fam && (p.fam.el || []).includes(pa.id)) return false;
  const A = p.lw && p.lw.aj; if (A && A.b === b.id && A.k < 3) return false;   /* Lehrweg „erst angestellt, später Pächter“ */
  if (pfOf(b) && pflichtOk(p, b) && workers(b).filter(o => da(o) && pflichtOk(o, b)).length <= 1) return false;   /* die einzige Pflicht-Kraft bleibt */
  return true; }
function grund(p, b, d, frd) { const w = p.wohl;
  if (W.NETZ && W.NETZ.wechselWunsch && safe(() => W.NETZ.wechselWunsch(p), false)) return 'bruch';
  if (w.bk != null && d - w.bk >= C4.block) return 'block';
  if ((p.brief && p.brief.f && fachOf(b) !== p.brief.f && !pfOf(b)) || (edu(p) >= 3 && !fachPasst(p, b) && (w.rg | 0) < 3)) return 'fach';
  if (frd && (w.rg | 0) <= 2 && ((p.mood || 0) < 3 || d - (w.lbD != null ? w.lbD : -999) >= 96)) return 'freund';
  return ''; }
function effR(p, w, o, q) { const r0 = w.rg | 0; let r = r0 >= 3 && !w.tr ? Math.max(q, 2) : q; if (q >= 2 && edu(p) >= 3 && groesse(o) !== 'k' && !handwerk(o) && !pfOf(o) && r < 3) r = 3; return r; }
function ziel(p, g, open, frd) { const w = p.wohl, rg = w.rg | 0, h = bOf(p.home), cur = bOf(p.job); let best = null, bs = -1e9;
  for (const x of open) { const o = x.b; if (o === cur || x.free <= 0 || (p.jobT && p.jobT !== o.t) || (pfOf(o) && pfOf(o).k !== 'buero' && !pflichtOk(p, o))) continue;
    const fe = h ? Math.abs(h.x - o.x) + Math.abs(h.y - o.y) : 0; if (fe > C4.weit && !p.auto) continue;
    let R = 0; for (const r of x.lead) if (r > R && r >= Math.max(3, rg) && x.lr[r] > 0 && darf(p, r, o)) R = r;   /* Führungsstelle frei, für die die Person reicht (wird geholt) */
    const q = quali(p, o), nr = R || effR(p, w, o, q), friend = frd.get(o.id) || null;
    if (g === 'hoeher' || g === 'block') { if (!(R > rg || (R === rg && R >= 3 && ({ k: 0, m: 1, g: 2 })[groesse(o)] > ({ k: 0, m: 1, g: 2 })[groesse(cur)]) || (rg <= 2 && nr >= rg && groesse(o) !== 'k' && groesse(cur) === 'k'))) continue; }
    else if (g === 'fach') { if (!fachPasst(p, o) || nr < Math.min(rg, 2)) continue; }
    else if (g === 'freund') { if (!friend || nr < rg) continue; }
    else if (nr < Math.min(rg, 2)) continue;
    const sc = (R ? 6 + R : 0) + (friend ? 5 : 0) + (fachPasst(p, o) ? 3 : 0) + (safe(() => ((PE().ARCH[p.arch] || {}).jobs || []).includes(o.t), false) ? 2 : 0) - fe * 0.05 + hz(p.id * 17 + o.id, day());
    if (sc > bs) { bs = sc; best = { o, x, R, friend }; } }
  return best; }
/* Berufsanfänger (18–22) nach 15 Tagen ohne Arbeit: die nächste freie Stelle zuerst (auch die gerade durch einen Wechsel frei gewordene) */
let jgD = -1, jgL = [];
function jungVorrang() { const s = S(), d = day(); if (!an4() || !s) return; if (jgD !== d) { jgD = d; jgL = s.people.filter(p => p.role === 'erwachsen' && !p.job && !p.pacht && !story(p) && !p.wgFort && !p.stu && !p.queue && (p.age || 0) >= 18 && (p.age || 0) <= 22 && ((p.zl && p.zl.oa) || 0) >= C4.jungTage); }
  if (!jgL.length) return; const open = offen(); if (!open.length) return;
  for (const p of jgL) { if (p.job) continue; const h = bOf(p.home); let best = null, bs = 1e9;
    for (const x of open) { if (x.free <= 0 || (p.jobT && p.jobT !== x.b.t) || (pfOf(x.b) && pfOf(x.b).k !== 'buero' && !pflichtOk(p, x.b))) continue; const fe = h ? Math.abs(h.x - x.b.x) + Math.abs(h.y - x.b.y) : 0; if (fe < bs) { bs = fe; best = x; } }
    if (!best) break; if (safe(() => SIM().jobSetzen(p, best.b), false)) { best.free--; zaehl('jungVorrang'); } }
  jgL = jgL.filter(p => !p.job); }
let wN = 0, wtD = -1, wtN = 0;
function wechselTag() { const s = S(), d = day(); if (!an4() || !s || d - (s.lw3l | 0) < C4.still) return; if (wtD !== d) { wtD = d; wtN = 0; } if (wtN >= C4.proTag) return; const open = offen(); if (!open.length) return;   /* läuft auch in sim.js hire(): neue freie Stellen gehen zuerst an Wechsler, deren alte Stelle an Arbeitssuchende (Kette) */
  for (const x of open) { x.lr = {}; for (const r of x.lead) x.lr[r] = (x.lr[r] || 0) + 1; }
  const fm = new Map(); for (const x of open) fm.set(x.b.id, x); let n = 0;
  for (const p of s.people) { if (wtN + n >= C4.proTag) break; const w0 = p.wohl; if (!w0 || (w0.wc != null && d - w0.wc < C4.takt) || !kannWechseln(p, d)) continue; const b = bOf(p.job), w = p.wohl;   /* je Person höchstens alle 12 Tage geprüft – sobald es ein passendes Angebot gibt */
    const frd = new Map(); for (const k in p.rel || {}) { if ((p.rel[k] || 0) < 45) continue; const o = byId(+k); if (!o || !o.job || o.job === p.job || !fm.has(o.job) || story(o) || !freundOk(p, o)) continue; if (!frd.has(o.job)) frd.set(o.job, o); }
    let g = grund(p, b, d, frd.size > 0); const hoeher = !g || g === 'fach' ? open.some(x => x.b !== b && x.lead.some(r => r > (w.rg | 0) && r >= 3 && darf(p, r, x.b))) : false; if (hoeher) g = 'hoeher';
    if (!g) continue; const z = ziel(p, g, open, frd); if (!z) { zaehl('swKeinZiel'); continue; }
    w.wc = d; zaehl('swPruef'); if (hz(p.id * 7919 + 13, d) >= chance(p, g)) continue;
    if (wechsle(p, b, z, g)) { n++; z.x.free--; if (z.R) z.x.lr[z.R]--; } }
  if (n) { wD = -1; wN += n; wtN += n; } }
const T4 = {   /* LW3-4-TEXT Anfang: Zeilen zum Stellenwechsel (nur Stapel, nie ein Fenster) */
  fach: L2('{n} fängt bei {b} an – endlich wieder im eigenen Fach.', '{n} starts at {b} – back in their own trade at last.'),
  draussen: L2('{n} fängt bei {b} an – endlich wieder an der frischen Luft.', '{n} starts at {b} – out in the fresh air again at last.'),
  block: L2('{n} wechselt zu {b} – dort ist noch Luft nach oben.', '{n} moves to {b} – more room to grow there.'),
  hoeher: L2('{n} geht als {r} zu {b}.', '{n} joins {b} as {r}.'),
  bruch: L2('{n} lässt {a} hinter sich und fängt bei {b} neu an.', '{n} leaves {a} behind for a fresh start at {b}.'),
  freund: L2('{n} fängt bei {b} an – {f} hat ein gutes Wort eingelegt.', '{n} starts at {b} – {f} put in a good word.'),
  bun: L2('{n} Stellenwechsel', '{n} job changes'), nNf: L2('Soll hier einmal übernehmen.', 'Set to take over here one day.'),
  pfl: L2('{n} hat den passenden Abschluss und pachtet jetzt {b}. {a} bekommt ein Jahr lang einen Anteil.', '{n} has the right training and now leases {b}. {a} keeps a share for a year.'),
  bunPfl: L2('{n} Praxen in neuen Händen', '{n} practices in new hands'),
  an: { hilfs: L2('als {r}', 'as {r}'), braucht: L2('braucht {q}', 'needs {q}') },
  firma: L2('Für Firma {l}/3 fehlt noch jemand auf Stufe 4 (Meister) – oder Meisterbrief oder College an der Spitze.', 'Company {l}/3 still needs someone at level 4 (master) – or master papers or college at the top.'),
  firma3: L2('Für Firma 3/3 fehlt noch eine Geschäftsführung – oder Meisterbrief oder College an der Spitze.', 'Company 3/3 still needs a managing director – or master papers or college at the top.'),
  mem: { de: { s_m_lbWechsel: 'hat bei {b} neu angefangen', s_m_lbGeholt: 'wurde für eine leitende Stelle geholt ({b})', s_m_lbPflNeu: 'hat die Pacht übernommen ({b}) – endlich im gelernten Beruf' },
    en: { s_m_lbWechsel: 'started a new job at {b}', s_m_lbGeholt: 'was asked to come and lead ({b})', s_m_lbPflNeu: 'took over the lease ({b}) – doing the work they trained for at last' } } };
/* LW3-4-TEXT Ende */
function wechsle(p, b, z, g) { const o = z.o, w = p.wohl, d = day(), an0 = safe(() => SIM().bn(b), b.t);
  if (!safe(() => SIM().jobSetzen(p, o), false)) return false;
  if (w.sw != null && d - w.sw < C4.jahr) zaehl('swDoppelt'); umsteigen(p, w, o, quali(p, o), z.R); w.sw = d; w.lbT = d; zaehl('sw'); zaehl('sw_' + g); if (z.R) zaehl('swGeholt');
  const f = z.friend; if (f) { zaehl('empfHire'); zaehl('swEmpf'); safe(() => PE().mem(p, 'nzEmpf', { w: f.id })); }
  if (!S().fresh) { safe(() => PE().mem(p, z.R ? 'lbGeholt' : 'lbWechsel', { t: o.t, fix: 1 })); p.mood = clamp((p.mood || 0) + (g === 'bruch' ? 1 : 0.5), -10, 10); p.glow = Math.max(p.glow || 0, 1.5);
    const bn0 = safe(() => SIM().bn(o), o.t), dd = DB(o) || {}, raus = !!(dd.farm || dd.cat === 'farm' || dd.cat === 'nature'), k = f && g !== 'bruch' ? 'freund' : z.R ? 'hoeher' : g === 'fach' && raus ? 'draussen' : T4[g] ? g : 'fach';
    const v = l => ({ n: p.first + ' ' + p.last, b: bn0, a: an0, f: f ? f.first : '', r: rangName(z.R || w.rg | 0, o, p, l) });
    const N = W.NEWS; if (N && N.add) safe(() => N.add({ k: 'lb_wechsel', cat: 'meldung', ic: 'koffer', col: 'blau', t: { de: fill(T4[k].de, v('de')), en: fill(T4[k].en, v('en')) }, bun: { de: T4.bun.de, en: T4.bun.en } })); }
  return true; }
/* Offene Lücke Etappe 3: Tierarzt-Praxis/Apotheke mit Pächter ohne Abschluss (1 Stelle → keine Fachkraft passt hinein) → Pacht an eine qualifizierte Person, alter Pächter bekommt 1 Jahr 15 % */
function pflichtPacht() { const s = S(), d = day(); if (!an4() || schonfrist() || !W.NF || !W.NF.tausch) return;
  for (const b of s.b) { const pf = pfOf(b); if (!pf || pf.k === 'buero' || pf.k === 'polizei' || b.betrieb !== 'pacht' || b.eigen || b.chefK && b.chefK === b.paechter /* 53 */ || b.closed || b.firma) { if (b.lbP != null) delete b.lbP; continue; }
    const pa = byId(b.paechter); if (!pa || story(pa) || pflichtOk(pa, b) || !vertretung(b)) { delete b.lbP; continue; } if (b.lbP == null) { b.lbP = d; continue; }
    if (d - b.lbP < C4.pflTage || (b.id + d) % C4.pflTakt) continue;
    let c = null, cs = -1e9; for (const q of s.people) { if (q === pa || story(q) || q.role !== 'erwachsen' || q.pacht || q.stu || q.wgFort || q.queue || !pflichtOk(q, b) || (q.age || 0) < 21 || (q.age || 0) > 60) continue;
      const o = bOf(q.job); if (o && pfOf(o) && pfOf(o).k !== 'buero' && workers(o).filter(x => da(x) && pflichtOk(x, o)).length <= 1) continue;
      const sc = (q.job ? 0 : 5) + st(q, 'fleiss') + ((((q.wohl && q.wohl.rg) | 0) >= 4) ? -3 : 0) + hz(q.id, d); if (sc > cs) { cs = sc; c = q; } }
    if (!c) continue; const nb = safe(() => SIM().bn(b), b.t);
    if (!safe(() => W.NF.tausch(b, pa, c, 'pfl'), false)) continue;
    b.nfA = { r: pa.id, n: c.id, bis: d + 48, q: C4.pflAbl, s: 0 }; delete b.lbP; vD = -1; wD = -1; zaehl('pflPacht'); zaehl('pflPacht_' + b.t);
    if (!s.fresh) { safe(() => PE().mem(c, 'lbPflNeu', { t: b.t, fix: 1 }));
      const N = W.NEWS, v = { n: c.first + ' ' + c.last, b: nb, a: pa.first }; if (N && N.add) safe(() => N.add({ k: 'lb_pfl', cat: 'meldung', ic: 'urkunde', col: 'gelb', t: { de: fill(T4.pfl.de, v), en: fill(T4.pfl.en, v) }, bun: { de: T4.bunPfl.de, en: T4.bunPfl.en } })); } } }
/* job-anbieten.js: mit welcher Stufe fängt p hier an, und was fehlt („Geselle“ · „braucht Matura“) */
function anspruch(p, b) { if (!an4() || !p || !b || story(p)) return null; const w = p.wohl || {}, pf = pfOf(b), l = lang();
  if (pf && !pf.q(p)) return { r: 1, cur: p.job && !p.pacht && w.rg != null ? w.rg | 0 : -1, ok: false, t: tx(T4.an.braucht, { q: tx(T.q[pf.k]) }) };
  const q = quali(p, b), r = p.job && p.job !== b.id && w.rg != null ? effR(p, w, b, q) : (q >= 2 && edu(p) >= 3 && groesse(b) !== 'k' && !handwerk(b) && !pfOf(b) ? 3 : q);
  return { r, cur: p.job && !p.pacht && w.rg != null ? w.rg | 0 : -1, ok: true, t: pf && pf.k !== 'buero' ? sx(BERUF[l][pf.k], p) : rangName(r, b, p, l) }; }
/* firmen.js stufeOk/npcOk: Firma 2/3 braucht einen Meister (Stufe 4), Firma 3/3 eine Geschäftsführung (großer Betrieb) – oder einen Chef mit Meisterbrief/College */
function firmaOk(b, lv) { if (!an4() || !b) return null; if (lv < 2) return { ok: !vertretung(b) || !pfOf(b) };
  const chef = b.paechter ? byId(b.paechter) : b.eigen ? byId(b.eigen) : null; if (chef && !story(chef) && (meister(chef) || edu(chef) >= 3)) return { ok: true };
  const L = workers(b), need = lv >= 3 && groesse(b) === 'g' ? 6 : 4; if (L.some(p => da(p) && p.wohl && (p.wohl.rg | 0) >= need)) return { ok: true };
  if (lv >= 3 && groesse(b) !== 'g' && L.some(p => da(p) && p.wohl && (p.wohl.rg | 0) >= 4 && (meister(p) || edu(p) >= 3))) return { ok: true };   /* kein großer Betrieb: Meister mit Brief/College genügt */
  return { ok: false, t: lv >= 3 && need === 6 ? tx(T4.firma3) : tx(T4.firma, { l: lv }) }; }

let ld = -1;
function tag() { const s = S(); if (aus() || !s || !s.people) return; if (s.lw3l == null) { boot(s); if (s.lw3l == null) return; } const d = s.day | 0; if (d === ld) return; ld = d; wD = -1; vD = -1;
  eig = new Set(); for (const b of s.b) if (b.eigen) eig.add(b.eigen);
  for (const b of s.b) { const lv = b.lv || 1; if (b.lbLv == null) b.lbLv = lv; else if (b.lbLv !== lv) { if (lv > b.lbLv) b.lbLvD = d; b.lbLv = lv; } }   /* Ausbau merken (Karte) */
  const M = wmap(); for (const [id, L] of M) { const b = bOf(id); if (!b) continue; for (const p of L) safe(() => personTag(p, b)); if (jobsOf(b)) safe(() => befTag(b, L)); }
  safe(anwerben); safe(wechselTag); safe(pflichtPacht); }   /* LW3-4 */

// ---------- Anzeige: Namen der Stufen je Branche ----------
function zweig(b) { if (!b) return 'h'; if (b.t === 'polizei') return 'pol'; if (b.t === 'schule' || b.t === 'hauptschule' || b.t === 'kindergarten') return 'sch'; if (b.t === 'arzt' || b.t === 'vet' || b.t === 'pharmacy') return 'med';
  const d = DB(b); if (ING[b.t] || /^werk/.test(b.t) || b.t === 'saegewerk') return 'h'; if (BUERO_T[b.t] || (d && d.cat === 'public')) return 'off'; if (d && (d.farm || d.cat === 'farm')) return 'farm'; if (d && (d.cat === 'industry' || b.t === 'baufirma' || handwerk(b))) return b.t === 'baufirma' ? 'bau' : 'h'; return 'l'; }
const RN = {   /* LW3-3-TEXT Anfang: Stufen-Namen [m, f] je Zweig; 4 im kleinen Betrieb = rechte Hand */
  de: { h: [['Lehrling', 'Lehrling'], ['Helfer', 'Helferin'], ['Geselle', 'Gesellin'], ['Vorarbeiter', 'Vorarbeiterin'], ['Meister', 'Meisterin'], ['Abteilungsleiter', 'Abteilungsleiterin'], ['Geschäftsführer', 'Geschäftsführerin']],
    bau: [['Lehrling', 'Lehrling'], ['Bauhelfer', 'Bauhelferin'], ['Geselle', 'Gesellin'], ['Polier', 'Polierin'], ['Baumeister', 'Baumeisterin'], ['Bauleiter', 'Bauleiterin'], ['Geschäftsführer', 'Geschäftsführerin']],
    l: [['Lehrling', 'Lehrling'], ['Aushilfe', 'Aushilfe'], ['Fachkraft', 'Fachkraft'], ['Erste Kraft', 'Erste Kraft'], ['Ladenleiter', 'Ladenleiterin'], ['Abteilungsleiter', 'Abteilungsleiterin'], ['Geschäftsführer', 'Geschäftsführerin']],
    off: [['Lehrling', 'Lehrling'], ['Bürohilfe', 'Bürohilfe'], ['Sachbearbeiter', 'Sachbearbeiterin'], ['Teamleiter', 'Teamleiterin'], ['Büroleiter', 'Büroleiterin'], ['Abteilungsleiter', 'Abteilungsleiterin'], ['Direktor', 'Direktorin']],
    farm: [['Lehrling', 'Lehrling'], ['Hofhelfer', 'Hofhelferin'], ['Landwirt', 'Landwirtin'], ['Vorarbeiter', 'Vorarbeiterin'], ['Verwalter', 'Verwalterin'], ['Betriebsleiter', 'Betriebsleiterin'], ['Gutsleiter', 'Gutsleiterin']],
    pol: [['Anwärter', 'Anwärterin'], ['Wachhilfe', 'Wachhilfe'], ['Officer', 'Officer'], ['Sergeant', 'Sergeant'], ['Lieutenant', 'Lieutenant'], ['Captain', 'Captain'], ['Chief', 'Chief']],
    sch: [['Praktikant', 'Praktikantin'], ['Schulhilfe', 'Schulhilfe'], ['Betreuer', 'Betreuerin'], ['Stufenleiter', 'Stufenleiterin'], ['Schulleiter', 'Schulleiterin'], ['Fachbereichsleiter', 'Fachbereichsleiterin'], ['Direktor', 'Direktorin']],
    med: [['Praktikant', 'Praktikantin'], ['Praxishilfe', 'Praxishilfe'], ['Fachkraft', 'Fachkraft'], ['Erste Kraft', 'Erste Kraft'], ['Praxisleiter', 'Praxisleiterin'], ['Oberarzt', 'Oberärztin'], ['Chefarzt', 'Chefärztin']],
    rh: ['rechte Hand', 'rechte Hand'], tr: ['Trainee', 'Trainee'] },
  en: { h: [['Apprentice'], ['Helper'], ['Journeyman'], ['Foreman'], ['Master'], ['Department head'], ['Managing director']],
    bau: [['Apprentice'], ['Laborer'], ['Journeyman'], ['Site foreman'], ['Master builder'], ['Project manager'], ['Managing director']],
    l: [['Apprentice'], ['Helper'], ['Clerk'], ['Shift lead'], ['Shop manager'], ['Department head'], ['Managing director']],
    off: [['Apprentice'], ['Assistant'], ['Clerk'], ['Team lead'], ['Office manager'], ['Department head'], ['Director']],
    farm: [['Apprentice'], ['Farmhand'], ['Farmer'], ['Foreman'], ['Farm manager'], ['Operations lead'], ['Estate manager']],
    pol: [['Cadet'], ['Desk aide'], ['Officer'], ['Sergeant'], ['Lieutenant'], ['Captain'], ['Chief']],
    sch: [['Intern'], ['School aide'], ['Assistant'], ['Head of year'], ['Principal'], ['Head of department'], ['Superintendent']],
    med: [['Intern'], ['Practice aide'], ['Assistant'], ['Lead assistant'], ['Practice manager'], ['Senior physician'], ['Chief physician']],
    rh: ['right hand'], tr: ['Trainee'] } };
const BERUF = { de: { arzt: ['Arzt', 'Ärztin'], vet: ['Tierarzt', 'Tierärztin'], apo: ['Apotheker', 'Apothekerin'], lehrer: ['Lehrer', 'Lehrerin'], kita: ['Erzieher', 'Erzieherin'], polizei: ['Polizist', 'Polizistin'], feuer: ['Feuerwehrmann', 'Feuerwehrfrau'], buero: ['Fachkraft', 'Fachkraft'] },
  en: { arzt: ['Doctor'], vet: ['Vet'], apo: ['Pharmacist'], lehrer: ['Teacher'], kita: ['Childcare worker'], polizei: ['Police officer'], feuer: ['Firefighter'], buero: ['Clerk'] } };
const T = {
  wer: L2('Wer führt hier', 'Who’s in charge'), zu: L2('Weniger', 'Show less'), mehr: L2('Alle zeigen', 'Show all'), frei: L2('Neue Stelle: {r} – noch zu haben', 'New position: {r} – still open'),
  gk: L2('kleiner Betrieb', 'small business'), gm: L2('mittlerer Betrieb', 'mid-size business'), gg: L2('großer Betrieb', 'large business'), stellen: L2('{n} Stellen', '{n} jobs'), stelle1: L2('1 Stelle', '1 job'),
  chef: L2('Chef', 'Boss'), chefin: L2('Chefin', 'Boss'), pacht: L2('Pächter', 'Leaseholder'), pachtf: L2('Pächterin', 'Leaseholder'),
  grp: { de: [['Lehrling', 'Lehrlinge'], ['Hilfskraft', 'Hilfskräfte'], ['Fachkraft', 'Fachkräfte']], en: [['apprentice', 'apprentices'], ['helper', 'helpers'], ['skilled worker', 'skilled workers']] },
  pfOk: L2('{b}: {n}', '{b}: {n}'), vert: L2('Vertretung kommt mit dem Bus aus Riverbend · läuft auf 80\u00a0%', 'A stand-in comes by bus from Riverbend · runs at 80\u00a0%'),
  sucht: L2('Fogwick wünscht sich eine eigene {b} ({q})', 'Fogwick would love a {b} of its own ({q})'), schon: L2('Schonfrist: läuft vorerst weiter auf 100\u00a0%', 'Grace period: still runs at 100\u00a0% for now'),
  q: { arzt: L2('Doktortitel', 'doctorate'), vet: L2('College', 'college'), apo: L2('College', 'college'), lehrer: L2('College', 'college'), kita: L2('Fachkurs Kindergarten', 'childcare course'), polizei: L2('Matura + Polizei-Kurs', 'diploma + police course'), feuer: L2('Gesellenbrief', 'journeyman papers'), buero: L2('Matura', 'high school diploma') },
  bei: L2('{r} bei {b}', '{r} at {b}'), lauf: L2('Laufbahn', 'Career'), naechst: L2('{r} – dazu fehlt: {f}', '{r} – still needs: {f}'), punkte: L2('{n} Punkte', '{n} points'),
  f_stelle: L2('eine freie Stelle', 'an open position'), f_punkte: L2('noch {n} Punkte', '{n} more points'), f_meister: L2('Meisterbrief, Matura oder viel Fleiß', 'master papers, a diploma or plenty of hard work'),
  f_bildung: L2('College oder Meisterbrief mit Erfahrung', 'college, or master papers and experience'), f_gross: L2('ein größerer Betrieb', 'a bigger business'), f_pflicht: L2('der Pflicht-Abschluss', 'the required training'),
  oben: L2('ganz oben angekommen', 'made it to the top'), /* LW3-8 */ om: L2('{r} – mehr geht im Ort nicht', '{r} – as high as it goes in town'), omRuhe: L2('vorerst angekommen – {r} ist im Ort besetzt', 'settled for now – every {r} post in town is taken'), garantie: L2('Lohn bleibt wie vor der Umstellung', 'pay stays as it was before the change'),
  nBef: L2('{n} ist jetzt {r} bei {b}.', '{n} is now {r} at {b}.'), nEmpf: L2('Eine Kollegin hat ein gutes Wort eingelegt.', 'A colleague put in a good word.'), nTreue: L2('Hat hier einmal als Lehrling angefangen.', 'Started out here as an apprentice.'),
  bunBef: L2('{n} Beförderungen', '{n} promotions'), arztZeit: L2('lange Tage, 1× Bereitschaft die Woche', 'long days, on call once a week'),
  mem: { de: { s_m_lbTreue: 'bekam den Meisterkurs vom Betrieb bezahlt ({b})', s_m_lbKurs_polizei: 'hat den Polizei-Kurs im Dienst bestanden', s_m_lbKurs_kita: 'hat den Fachkurs Kindergarten neben der Arbeit geschafft', s_l_lbKurs: 'Meisterkurs (Betrieb)' },
    en: { s_m_lbTreue: 'had the master course paid for by the business ({b})', s_m_lbKurs_polizei: 'passed the police course on the job', s_m_lbKurs_kita: 'finished the childcare course while working', s_l_lbKurs: 'Master course (business)' } } };
/* LW3-3-TEXT Ende */
const lang = () => (W.LANG === 'en' ? 'en' : 'de');
const tx = (o, v) => { let s0 = o ? o[lang()] : ''; if (v) s0 = fill(s0, v); return s0; };
function fill(s0, v) { return String(s0).replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m)); }
const sx = (arr, p) => (arr.length > 1 && p && p.sex === 'f' ? arr[1] : arr[0]);
function rangName(r, b, p, l) { l = l || lang(); const R = RN[l]; if (r === 4 && groesse(b) === 'k') return sx(R.rh, p); if (r === 3 && p && p.wohl && p.wohl.tr) return sx(R.tr, p); return sx(R[zweig(b)][clamp(r, 0, 6)], p); }
function titel(p, b) { if (!p || !b) return ''; const w = p.wohl || {}, pf = pfOf(b), l = lang(); if (p.pacht === b.id) return tx(p.sex === 'f' ? T.pachtf : T.pacht); if (b.eigen === p.id) return tx(p.sex === 'f' ? T.chefin : T.chef);
  const r = w.rg == null ? quali(p, b) : w.rg | 0; if (pf && pf.q(p) && r <= 3 && pf.k !== 'buero') return sx(BERUF[l][pf.k], p); return rangName(r, b, p, l); }
function jobText(p, b, bn) { if (!an() || !p || !b || story(p) || p.pacht || b.eigen === p.id) return null; return tx(T.bei, { r: titel(p, b), b: bn }); }   /* sim.js Akte: „Polier bei …“ */

// ---------- Gebäude-Karte „Wer führt hier“ (bildung.js cardHtml) ----------
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let openId = null, lastT = 0;
function liste(b) { const L = workers(b).slice(), out = [], s = S(); const pa = b.paechter ? byId(b.paechter) : b.eigen ? byId(b.eigen) : null;
  if (pa && !story(pa) && b.chefK !== pa.id /* 53: vom Spieler bestimmt → „Chef“ */) out.push({ p: pa, t: titel(pa, b), r: 9 }); else if (pa) out.push({ p: pa, t: tx(pa.sex === 'f' ? T.chefin : T.chef), r: 9 });
  L.sort((x, y) => ((y.wohl && y.wohl.rg) | 0) - ((x.wohl && x.wohl.rg) | 0) || ((y.wohl && y.wohl.lp) || 0) - ((x.wohl && x.wohl.lp) || 0));
  for (const p of L) if (p !== pa) out.push({ p, t: titel(p, b), r: p.wohl && p.wohl.rg != null ? p.wohl.rg | 0 : quali(p, b) }); return out; }
function gruppiert(Ls) {   /* Übersicht am Handy: ab 3 Gleichen unter der Fachkraft eine Sammelzeile */
  const o = [], G0 = T.grp[lang()]; for (let r = 0; r <= 1; r++) { const g = Ls.filter(x => x.r === r && x.r < 3); if (g.length >= 3) o.push({ r, n: g.length, t: g.length + ' ' + G0[r][1], nm: g.map(x => x.p.first) }); }
  return Ls.filter(x => !(x.r <= 1 && o.some(y => y.r === x.r))).concat(o); }
function freiListe(b) { const L = workers(b), sl = slots(b), o = []; for (let r = 6; r >= 3; r--) { const f = (sl[r] || 0) - L.filter(p => (p.wohl && p.wohl.rg | 0) === r && !(r === 3 && p.wohl.tr)).length; for (let i = 0; i < f; i++) o.push(r); } return o; }
function kurz(b, Ls) { const lead = Ls.filter(x => x.r >= 3), grp = [0, 0, 0]; for (const x of Ls) if (x.r < 3) grp[clamp(x.r, 0, 2)]++; const o = [];
  for (const x of lead.slice(0, 2)) o.push(x.t + ' ' + x.p.first); if (lead.length > 2) o.push('+' + (lead.length - 2));
  const G0 = T.grp[lang()]; for (let r = 2; r >= 0; r--) if (grp[r]) o.push(grp[r] + ' ' + G0[r][grp[r] === 1 ? 0 : 1]); return o.join(' · '); }
function pflichtZeile(b) { const pf = pfOf(b); if (!pf || pf.k === 'buero' && !vertretung(b)) return ''; const L = workers(b).filter(p => pflichtOk(p, b)), l = lang(), bt = sx(BERUF[l][pf.k], L[0] || null);
  if (L.length) return '<p class="edu-key">' + esc(tx(T.pfOk, { b: bt, n: L.slice(0, 2).map(p => p.first + ' ' + p.last).join(', ') + (L.length > 2 ? ' +' + (L.length - 2) : '') }) + ' \u2713' + (pf.k === 'arzt' ? ' · ' + tx(T.arztZeit) : '')) + '</p>';
  if (!workers(b).length) return ''; const sch = schonfrist();
  return '<p class="edu-key no">' + esc(sch ? tx(T.schon) : tx(T.vert)) + '</p><p class="edu-key no">' + esc(tx(T.sucht, { b: sx(BERUF[l][pf.k], { sex: 'f' }), q: tx(T.q[pf.k]) })) + '</p>'; }
function karteHtml(id) { if (!an()) return ''; const s = S(), b = s && s.b.find(x => x.id === id); if (!b) return ''; const n = jobsOf(b); if (!n || b.closed) return '';
  const now = performance.now(); if (now - lastT > 1500) openId = null; lastT = now; if (openId !== id) openId = null;
  const Ls = liste(b), fr = freiListe(b), g = groesse(b); let h = pflichtZeile(b);
  if (!Ls.length && !fr.length) return h;
  const gt = tx(T['g' + g]) + ' · ' + (n === 1 ? tx(T.stelle1) : tx(T.stellen, { n }));
  h += '<button type="button" class="kke-z lb-z" data-lbw="1"><small>' + esc(tx(T.wer)) + '</small><span class="lb-w">' + esc(kurz(b, Ls) || gt) + '</span><span class="kke-mehr">' + esc(openId === id ? tx(T.zu) : tx(T.mehr)) + '</span></button>';
  if (openId === id) { h += '<div class="lb-p"><p class="lb-g">' + esc(gt) + '</p>' + gruppiert(Ls).map(x => x.nm ? '<p class="lb-r g"><b>' + esc(x.t) + '</b><span>' + esc(x.nm.slice(0, 6).join(', ') + (x.nm.length > 6 ? ' …' : '')) + '</span></p>' : '<button type="button" class="lb-r' + (x.r >= 3 ? ' f' : '') + '" data-lbp="' + x.p.id + '"><span>' + esc(x.p.first + ' ' + x.p.last) + '</span><b>' + esc(x.t) + '</b></button>').join('')
    + fr.map(r => '<p class="lb-r no">' + esc(tx(T.frei, { r: rangName(r, b, null) })) + '</p>').join('') + '</div>'; }
  else if (fr.length && b.lbLvD != null && day() - b.lbLvD <= CFG.neuTage) h += '<p class="edu-key lb-neu">' + esc(tx(T.frei, { r: rangName(fr[0], b, null) })) + '</p>';   /* nach dem Ausbau: „Ausbau schafft Karrieren“ */
  return h; }
function click(ev) { const z = ev.target.closest && ev.target.closest('[data-lbw],[data-lbp]'); if (!z) return; const el = z.closest('[data-stk]'); if (!el) return; ev.stopPropagation(); const id = +el.dataset.stk;
  if (z.dataset.lbp != null) { const pid = +z.dataset.lbp; safe(() => W.SND && W.SND.play('klick')); safe(() => W.ui.file({ id: pid })); return; }
  openId = openId === id ? null : id; safe(() => W.SND && W.SND.play('klick')); el._h = ''; safe(() => W.ui.statFill && W.ui.statFill()); }
function css() { if (typeof document === 'undefined' || document.getElementById('lb-css')) return; const s0 = document.createElement('style'); s0.id = 'lb-css';
  s0.textContent = '#sheet .lb-z{gap:4px 7px}#sheet .lb-z .lb-w{font-size:13px;opacity:.85;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1 1 60px}'
    + '#sheet .lb-p{margin:4px 0 2px;display:flex;flex-direction:column;gap:3px}#sheet .lb-g{margin:0 0 1px!important;font-size:12px;opacity:.75}'
    + '#sheet .lb-r{display:flex;align-items:center;gap:6px;min-height:36px;width:100%;margin:0;padding:3px 8px!important;border:2px solid rgba(74,42,18,.3);border-radius:7px;background:rgba(251,239,208,.85);font:inherit;color:inherit;text-align:left;box-shadow:none;box-sizing:border-box}'
    + '#sheet .lb-r span{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px}#sheet .lb-r b{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:400;font-size:13px;color:#6a4a1a}'
    + '#sheet p.lb-r.g{border-style:dotted}#sheet p.lb-r.g b{flex:none;color:#6a4a1a}#sheet p.lb-r.g span{font-size:13px;opacity:.85}#sheet .lb-r.f{border-color:#c9962a;background:rgba(252,236,190,.95)}#sheet .lb-r.f b{color:#7a5410}'
    + '#sheet p.lb-r.no{border:2px dashed rgba(74,42,18,.35);background:rgba(240,236,226,.7);font-size:13px;color:#6a5a4a!important;white-space:normal;line-height:1.25}#sheet .lb-neu{color:#7a5a2a}';
  document.head.appendChild(s0); }

// ---------- Akte: Laufbahn-Zeile (ziel-leiter.js Karte) und „Nächster Schritt“ ----------
function naechst(p) { if (!an() || !p || story(p) || !p.job || p.pacht) return ''; const b = bOf(p.job), w = p.wohl || {}; if (!b || w.rg == null) return ''; const r = (w.rg | 0) + 1;
  if (r > 6) return tx(T.oben); if (w.om != null) return w.omD ? tx(T.omRuhe, { r: rangName(naechstR(w, b), b, p) }) : tx(T.om, { r: rangName(w.rg | 0, b, p) });   /* LW3-8 */ if (r >= 5 && groesse(b) !== 'g') return tx(T.naechst, { r: rangName(5, b, p), f: tx(T.f_gross) });
  if (r <= 2) return ''; const nm = rangName(r, b, p), lp = w.lp || 0;
  if (lp < PUNKTE[r]) return tx(T.naechst, { r: nm, f: tx(T.f_punkte, { n: Math.ceil(PUNKTE[r] - lp) }) });
  if (!darf(p, r, b)) return tx(T.naechst, { r: nm, f: pfOf(b) && r >= 4 && !pflichtOk(p, b) ? tx(T.f_pflicht) : r === 4 ? tx(T.f_meister) : tx(T.f_bildung) });
  return tx(T.naechst, { r: nm, f: tx(T.f_stelle) }); }
function akteHtml(p) { if (!an() || !p || story(p) || !p.job || p.pacht) return ''; const b = bOf(p.job), w = p.wohl || {}; if (!b || w.rg == null) return '';
  const v = titel(p, b) + ' · ' + tx(T.punkte, { n: Math.round(w.lp || 0) }), nx = naechst(p);
  return '<div class="zl-r"><span>' + esc(tx(T.lauf)) + '</span><b>' + esc(v) + '</b></div>' + (nx && (w.rg | 0) >= 4 ? '<div class="zl-r"><span></span><b>' + esc(nx) + '</b></div>' : ''); }   /* darunter zeigt ziel-leiter.js „Beruf“ schon den nächsten Schritt */

// ---------- Messen (Abnahme 9.1, Etappe-3-Prüfliste) ----------
function messen() { const s = S(); if (!s) return null; const er = s.people.filter(p => !story(p) && p.role === 'erwachsen' && (p.age || 0) >= 18);
  const ang = er.filter(p => p.job && !p.pacht), rg = [0, 0, 0, 0, 0, 0, 0]; for (const p of ang) if (p.wohl && p.wohl.rg != null) rg[clamp(p.wohl.rg | 0, 0, 6)]++;
  const L = ang.map(p => lohnJetzt(p)).filter(x => x > 0).sort((a, b) => a - b), q = f => L.length ? L[Math.min(L.length - 1, Math.floor(f * L.length))] : 0;
  const pf = s.b.filter(b => pfOf(b) && !b.closed && jobsOf(b) && workers(b).length), pfOk = pf.filter(b => !vertretung(b));
  const fk = ang.filter(p => p.wohl && (p.wohl.rg | 0) >= 5), arzt = ang.filter(p => istArzt(p)), hAll = ang.map(stunden).filter(x => x > 0), hA = arzt.map(stunden);
  const mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const lohnArzt = arzt.map(lohnJetzt), rangArzt = lohnArzt.length ? +(100 - 100 * L.filter(x => x < Math.max(...lohnArzt)).length / L.length).toFixed(1) : null;
  return { d: s.day, lw3l: s.lw3l, ang: ang.length, rg, p10: Math.round(q(0.1)), p50: Math.round(q(0.5)), p90: Math.round(q(0.9)), min: Math.round(L[0] || 0), max: Math.round(L[L.length - 1] || 0),
    p90p10: q(0.1) ? +(q(0.9) / q(0.1)).toFixed(2) : null, maxmin: L[0] ? +(L[L.length - 1] / L[0]).toFixed(2) : null, mean: Math.round(mean(L)),
    pflicht: pf.length, pflichtOk: pfOk.length, pflichtT: pf.filter(b => vertretung(b)).map(b => b.t), fuehr: fk.length, fuehrGebildet: fk.filter(p => edu(p) >= 2).length, fuehrFleiss: fk.length ? +(mean(fk.map(p => st(p, 'fleiss')))).toFixed(2) : null,
    arzt: arzt.length, arztLohn: lohnArzt.map(Math.round), arztRangTop: rangArzt, stdAll: +mean(hAll).toFixed(1), stdArzt: +mean(hA).toFixed(1), garantie: er.filter(p => p.wohl && p.wohl.lg).length,
    inc: [0, 1, 2, 3, 4, 5].map(i => er.filter(p => (p.inc == null ? 2 : p.inc) === i).length), z: Object.fromEntries(Object.entries(zn()).filter(([k]) => k.startsWith('lb_'))) }; }

// ---------- Anschluss ----------
function i18n() { const I = W.I18N; if (!I || !I.de) return false; if (I.de.s_m_lbTreue && I.de.s_m_lbWechsel) return true; Object.assign(I.de, T.mem.de, T4.mem.de); if (I.en) Object.assign(I.en, T.mem.en, T4.mem.en); return true; }   /* LW3-4: Wechsel-Erinnerungen */
let hk = false;
if (typeof document !== 'undefined') document.addEventListener('click', click, true);
(function warte(n) {
  try { i18n(); css(); if (!hk && W.G && W.G.on) { hk = true;
    W.G.on('event', e => { if (!e) return; try { if (e.type === 'day') tag(); else if (e.type === 'hired' && an()) { zaehl('hire'); const p = e.p, L0 = p && p.lehre; if (L0 && e.b && L0.b === e.b.id && (L0.fam || L0.w === e.b.id || safe(() => (WG().vbInfo(p) || {}).jobId === e.b.id, false))) { zaehl('empfHire'); zaehl('empfLehre'); } }   /* LW3-4: Lehrstelle über Familie/Vorbild = Empfehlung */ else if (e.type === 'queue' && e.q && an()) anwerben(e.q); }   /* neue Bewerber: „Tierärztin aus Riverbend sucht eine Praxis“ */ catch (er) { console.warn('LB', er); } }); } } catch (e) { hk = false; }
  const s0 = S(); if (s0 && s0.people && s0.lw3l == null) safe(() => boot(s0));
  if ((!hk || !i18n() || !(s0 && s0.lw3l != null)) && n < 240) setTimeout(() => warte(n + 1), 250);
})(0);
root.LB = { CFG, PF, STUFE_F, PUNKTE, T, RN, an, aus, groesse, slots, quali, darf, pflichtOk, lohnF, fleissF, berufF, garantie, shift, workDay, stunden, istArzt, betriebF, vertretung, schonfrist, vorrang, anwerben, fest, empfHire, pachtPlus,
  /* LW3-4 */ an4, C4, T4, wechselTag, pflichtPacht, /* LW3-8 */ pflichtBleibt, kannWechseln, chance, anspruch, firmaOk, offen, umsteigen, _wN: () => wN,
  frisch: () => { wD = -1; vD = -1; azD = -1; }, _tagZeit: () => { ld = -1; const t0 = performance.now(); tag(); return performance.now() - t0; },   /* nur Messung */ boot, tag, befoerdern, rangName, titel, jobText, karteHtml, akteHtml, naechst, messen, workers, i18n };
})(typeof window !== 'undefined' ? window : globalThis);
