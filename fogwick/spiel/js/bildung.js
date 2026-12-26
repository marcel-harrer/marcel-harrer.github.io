// Fogwick – 29-EDU Etappe 1 (Konzept „Schulen und Campus“, C + F): Bildungsstand je Person (p.edu 0–3) und Lage-Zeilen.
// p.edu: 0 in der Schule / ohne Abschluss · 1 Schulabschluss · 2 Matura · 3 College. Vergabe nur am 18. Geburtstag (Tages-Durchlauf
// erkennt ihn) – vorhandene Erwachsene und Zuzügler bekommen ihn einmal fest aus Typ, p.inc und id abgeleitet.
// Schlüsselstelle: je Gebäudeart EINE Stelle mit Anspruch (Tabelle KEY, nichts im Spielstand). Passt → 100 %, fehlt → Betrieb 90 %
// (Haken in sim.js komboF), Lohn +0/+1/+2 (×10 mit WOHL) zahlt der Betrieb. Wer den Anspruch erfüllt und Arbeit sucht, bekommt sie zuerst.
// Lage-Zeilen (F): dritte Art im Verknüpfungs-System. Die Prozentzahl ist genau der Faktor der Rechnung (Haken: sim.js studAuszugDay,
// newApplicant, bildungDay · familie.js Rentner-Umzug). Anzeige: Baukarte (baumenu.js), Bau-Leiste + Schildchen (ui.js ui.lage/lagePos),
// Gebäude-Karte (ui.js statFill). Rechnen nur bei neuem Tag / Bauen / Feldwechsel (Cache-Schlüssel), nie je Bild.
// Alte Spielstände: p.edu wird beim ersten Lauf abgeleitet; wer eine Schlüsselstelle hat, bekommt mindestens deren Anspruch;
// vorhandene Studentenbuden behalten die alte Einzugs-Rechnung, wenn sie schneller war (bis Ausbau oder Versetzen).
(() => {
'use strict';
if (!window.G || !window.SIM) return;
const S = () => G.S;
const en = () => window.LANG === 'en' || document.documentElement.lang === 'en', L = (d, e) => en() ? e : d;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const DB = b => SIM.DB(b), PD = tp => SIM.PD(tp);
const hash = (n, s) => { let x = (Math.imul((n | 0) + 0x9e37 * (s || 1), 2654435761) ^ 0x5bd1e995) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; };
const bName = tp => safe(() => ui._bm.bName(tp), safe(() => SIM.nm(tp), tp));
const thumb = tp => safe(() => ui._bm.thumb(tp), '');

// ---------- Bildungsstand ----------
const EDU_DE = ['noch in der Schule', 'Schulabschluss', 'Matura', 'College-Abschluss', 'Doktortitel'], EDU_EN = ['in school', 'School Diploma', 'High School Diploma', 'College Degree', 'Doctorate'];   /* LW3-2: 4 = Doktor */
const eduName = (n, kind) => n === 0 && !kind ? L('ohne Abschluss', 'no diploma') : (en() ? EDU_EN : EDU_DE)[n] || '';
const kind = p => (p.age || 0) < 18 || p.role === 'schueler';
function derive(p) {   // fest aus der Person: meist 1, wohlhabend/fein 2, wenige 3 (Konzept E.1)
  if (kind(p)) return 0; if (p.key === 'rosi') return 2;
  const h = hash(p.id, 3), inc = p.inc || 1, a = p.arch;
  if (a === 'wohlhabend' || inc >= 4) return h < 0.3 ? 3 : 2;
  if (a === 'beamter') return h < 0.15 ? 3 : h < 0.65 ? 2 : 1;
  if (a === 'kuenstler') return h < 0.08 ? 3 : h < 0.4 ? 2 : 1;
  if (inc >= 2) return h < 0.04 ? 3 : h < 0.2 ? 2 : 1;
  return h > 0.97 ? 0 : h < 0.08 ? 2 : 1;
}
function eduOf(p) { if (!p) return 0; if (p.edu == null) { p.edu = derive(p); if (p.edu === 0 && kind(p)) p.eduK = 1; } return p.edu; }

// Schlüsselstelle: Anspruch je Gebäudeart (sonst 1 für alles mit Stellen). Hotel ab Stufe 3 = Stand 3.
const KEY2 = { sparkasse: 1, bank: 1, rathaus: 1, schule: 1, kindergarten: 1, pharmacy: 1, computers: 1, postoffice: 1, library: 1, vet: 1, autohaendler: 1, spedition: 1 };
const KEY3 = { arzt: 1, krankenhaus: 1, college: 1 };
function keyReq(b) { const d = DB(b); if (!d || !d.jobs || d.cap) return 0; if (KEY3[b.t]) return 3; if (b.t === 'hotel' && (b.lv || 1) >= 3) return 3; if (KEY2[b.t]) return 2; return 1; }
function workers(b) { const o = []; for (const p of S().people) if (p.job === b.id && p.role !== 'schueler') o.push(p); return o; }
let kSv = null; const kC = new Map();
function keyOf(b) {   // → { req, p (Schlüsselkraft oder bester), ok }
  const s = S(); if (kSv !== s) { kSv = s; kC.clear(); migrate(); }
  const req = keyReq(b); if (!req) return null; const k = s.day + ':' + (b.staff || 0) + ':' + (b.lv || 1); let c = kC.get(b.id);
  if (c && c.k === k) return c.v; let best = null, be = -1; for (const p of workers(b)) { const e = eduOf(p); if (e > be || (e === be && p.id < best.id)) { be = e; best = p; } }
  const v = { req, p: best, ok: !best || be >= req }; kC.set(b.id, { k, v }); return v; }
const keyF = b => { if (!b || b.closed) return 1; if (window.LB && LB.an()) return LB.betriebF(b);   /* LW3-3: Pflicht-Berufe statt Schlüsselstelle (Vertretung 80 %) */ const o = keyOf(b); return !o || o.ok ? 1 : 0.9; };   // [S] fehlt: 90 %

// ---------- Lage-Zeilen (Konzept F.3) ----------
const BUS = ['bushalt', 'stadtbus'], FAM = { huette: 1, siedlung: 1, bungalow: 1, reihenhaus: 1, apartments: 1, villa: 1 };
const FAMROWS = { eff: 'familien', rows: [{ k: 'schule', cov: 'schule', tps: ['schule'], v: 0.30 }, { k: 'kita', cov: 'kita', tps: ['kindergarten'], v: 0.20 }, { k: 'spiel', cov: 'spiel', tps: ['spielplatz'], v: 0.15 }, { k: 'bus', tps: BUS, r: 6, v: 0.10 }] };
const SPEC = {
  studentenheim: { eff: 'einzug', rows: [{ k: 'campus', fl: 'campus', r: 6, v: 0.80 }, { k: 'schule', tps: ['schule', 'hauptschule'], r: 12, v: 0.40, ohne: 'campus' }, { k: 'bus', tps: BUS, r: 6, v: 0.30 },   /* 29-SCHULE: Campus +80 % (statt Schule +40 %, sobald ein College steht) */ { k: 'lokal', tps: ['diner', 'imbiss', 'disco', 'spielhalle'], r: 10, v: 0.20 }, { k: 'arbeit', job: 5, r: 16, v: 0.20 }] },
  seniorenheim: { eff: 'einzug', rows: [{ k: 'arzt', cov: 'arzt', tps: ['arzt'], v: 0.40 }, { k: 'park', tps: ['park'], r: 8, v: 0.20 }, { k: 'bus', tps: BUS, r: 6, v: 0.15 }, { k: 'ruhe', tps: ['library', 'chapel'], r: 10, v: 0.10 }] },
  kindergarten: { eff: 'familien', rows: [{ k: 'spiel', tps: ['spielplatz'], r: 8, v: 0.15 }, { k: 'park', tps: ['park'], r: 8, v: 0.10 }, { k: 'schule', tps: ['schule'], r: 10, v: 0.10 }] },
  schule: { eff: 'bildung', rows: [{ k: 'buch', tps: ['library'], r: 5, v: 0.05 }, { k: 'spiel', tps: ['spielplatz'], r: 8, v: 0.03 }] },
  hauptschule: { eff: 'bildung', rows: [{ k: 'buch', tps: ['library'], r: 6, v: 0.05 }, { k: 'sport', fl: 'sport', r: 8, v: 0.05 }, { k: 'treff', tps: ['hangout'], r: 8, v: 0.03 }] },   // 29-SCHULE (Konzept F.3)
};
const specOf = tp => SPEC[tp] || (FAM[tp] ? FAMROWS : null);
const CAP = 1.5;   // [S] Summe aller Lage-Zeilen höchstens +150 %
const EFF = { einzug: ['Einzug', 'Move-ins'], familien: ['Familien', 'Families'], bildung: ['Bildung', 'Education'] };
const RNAME = { schule: ['Schule', 'School'], bus: ['Bus-Halt', 'Bus stop'], lokal: ['Günstiges Lokal', 'Cheap eats'], arbeit: ['Arbeit für Junge', 'Jobs for the young'], arzt: ['Arzt', 'Doctor'],
  park: ['Park', 'Park'], ruhe: ['Bücherei/Kapelle', 'Library/Chapel'], kita: ['Kindergarten', 'Kindergarten'], spiel: ['Spielplatz', 'Playground'], buch: ['Bücherei', 'Library'],
  campus: ['College', 'College'], sport: ['Sportgelände', 'Sports ground'], treff: ['Jugendtreff', 'Hangout'] };   // 29-SCHULE
const rName = k => L(RNAME[k][0], RNAME[k][1]);
const on = b => !b.closed && !(b.betrieb === 'leer' && DB(b).lease);
const gap = (b, x, y, w, h) => { const e = DB(b), dx = Math.max(0, b.x - (x + w), x - (b.x + e.w)), dy = Math.max(0, b.y - (y + h), y - (b.y + e.h)); return dx + dy; };
function calc(tp, x, y, ign) {
  const sp = specOf(tp); if (!sp) return null; const d = PD(tp) || { w: 1, h: 1 }, rows = [];
  for (const r of sp.rows) { let best = null, bd = 1e9, info = '';
    if (r.ohne && safe(() => FLAECHE.liste(r.ohne).length, 0)) continue;   // 29-SCHULE: „statt“-Zeile (Schule zählt nur, solange kein College steht)
    if (r.fl) { let d0 = 1e9, fid = 0; for (const id of safe(() => FLAECHE.liste(r.fl), [])) { const q = safe(() => FLAECHE.abstand(id, x, y, d.w, d.h), 1e9); if (q < d0) { d0 = q; fid = id; } }   // 29-SCHULE: Fläche (College, Sportgelände)
      const tp = r.fl === 'campus' ? 'campusfl' : r.fl + 'fl'; rows.push({ k: r.k, v: r.v, ok: d0 <= r.r, b: null, fid, tp, d: d0 < 1e9 ? d0 : -1 }); continue; }
    if (r.job) { let n = 0, bb = null, bn = 0; for (const b of S().b) { if (b === ign || !on(b)) continue; const e = DB(b); if (!e.jobs || e.cap || gap(b, x, y, d.w, d.h) > r.r) continue; const f = Math.max(0, (e.jobs || 0) - (b.staff || 0)); n += f; if (f > bn) { bn = f; bb = b; } }
      rows.push({ k: r.k, v: r.v, ok: n >= r.job, b: bb, tp: bb ? bb.t : 'werkstatt', n, d: bb ? gap(bb, x, y, d.w, d.h) : -1 }); continue; }
    for (const b of S().b) { if (b === ign || !r.tps.includes(b.t) || !on(b)) continue; const g = gap(b, x, y, d.w, d.h); if (g < bd) { bd = g; best = b; } }
    const ok = r.cov ? safe(() => SIM.coverOf(r.cov, x, y), 0) > 0 && !!best : !!best && bd <= r.r;
    rows.push({ k: r.k, v: r.v, ok, b: best, tp: best ? best.t : r.tps[0], d: best ? bd : -1, info }); }
  let sum = 0; for (const r of rows) if (r.ok) sum += r.v; sum = Math.min(CAP, sum);
  return { eff: sp.eff, rows, sum, F: 1 + sum };
}
let cK = '', cM = new Map();
const ver = () => safe(() => SIM.version(), '') + ':' + (S().day | 0);
function lageB(b) { const k = ver(); if (k !== cK) { cK = k; cM = new Map(); } const kk = b.id + ':' + (b.lv || 1) + ':' + b.x + ',' + b.y; let v = cM.get(kk); if (v === undefined) { v = calc(b.t, b.x, b.y, b); cM.set(kk, v); } return v; }
let gK = '', gV = null;
function lageGhost(g) { const k = g.t + '|' + g.x + ',' + g.y + '|' + safe(() => SIM.rot, 0) + '|' + ver(); if (k !== gK) { gK = k; gV = calc(g.t, g.x, g.y, safe(() => SIM.movingB, null)); } return gV; }   // nur bei Feldwechsel

// ---------- echte Rechnung (Haken in sim.js / familie.js) ----------
const STUD_BASE = 0.15;   // [S] Tages-Chance je Kandidat ohne Lage; mit Lage × (1 + Summe)
const studOld = b => 0.08 + 0.22 * safe(() => (G.studNah || SIM.studNah)(b), 0);
function studChance(b) { const o = lageB(b), v = STUD_BASE * (o ? o.F : 1), a = b.lageAlt; if (a && (a[0] !== (b.lv || 1) || a[1] !== b.x || a[2] !== b.y)) delete b.lageAlt; return b.lageAlt ? Math.max(v, studOld(b)) : v; }
let dK = '', dM = null;
function dayMax() {   // je Tag: beste Lage freier Familien-Häuser / Kindergärten / Seniorenheime
  const k = ver(); if (k === dK) return dM; dK = k; const occ = new Map(); for (const p of S().people) if (p.home) occ.set(p.home, (occ.get(p.home) || 0) + 1);
  const o = { fam: 0, kita: 0, sen: 0 }; for (const b of S().b) { if (b.closed) continue; const d = DB(b);
    if (b.t === 'kindergarten' && b.staff) o.kita = Math.max(o.kita, lageB(b).sum);
    else if (d.cap && (occ.get(b.id) || 0) < d.cap) { if (FAM[b.t]) o.fam = Math.max(o.fam, lageB(b).sum); else if (b.t === 'seniorenheim') o.sen = Math.max(o.sen, lageB(b).sum); } }
  return (dM = o); }
function famChance(kg) { const M = dayMax(); if (!kg && !M.fam) return 0; const base = kg ? 0.3 + 0.1 * Math.min(3, kg) : 0.12; return Math.min(0.9, base * (1 + M.kita) * (1 + M.fam)); }
const altGate = () => Math.min(0.95, 0.4 * (1 + dayMax().sen));
const schulF = sc => { const o = sc && lageB(sc); return o ? o.F : 1; };

// ---------- Tages-Durchlauf: Abschluss mit 18, Schlüsselstellen, Lohn ----------
function migrate() {
  const s = S(); if (!s || !s.people || s.eduV === 1) return; const alt = (s.day || 0) > 0;
  for (const p of s.people) eduOf(p);
  for (const b of s.b) { const req = keyReq(b); if (req) { const ws = workers(b); if (ws.length && !ws.some(p => eduOf(p) >= req)) { ws.sort((a, c) => eduOf(c) - eduOf(a) || a.id - c.id); ws[0].edu = req; } }   // kein Betrieb fällt am Lade-Tag auf 90 %
    if (alt && b.t === 'studentenheim' && !b.closed) b.lageAlt = [b.lv || 1, b.x, b.y]; }
  s.eduV = 1; kC.clear();
}
const SCHOOL = () => 'Fogwick School', BUSSCH = 'Riverbend School';
function tag() {
  const s = S(); if (!s || !s.people) return; if (kSv !== s) { kSv = s; kC.clear(); } migrate(); const yr = safe(() => SIM.calendar().year, 1985);
  for (const p of s.people) { eduOf(p);
    if (kind(p)) { if (p.edu !== 0) p.edu = 0; p.eduK = 1; if (p.role === 'schueler' && (p.age || 0) >= 6) { const sc = safe(() => SIM.schoolFor(p), null), SC = window.SCHULEN;   // 29-SCHULE: für den Abschluss zählt die Oberschule (12–17)
        if (!SC) p.eduL = Math.max(p.eduL || 0, sc ? (sc.lv || 1) : 0); else if ((p.age || 0) >= 12) { p.eduL = Math.max(p.eduL || 0, sc ? SC.stufe(sc) : 0); p.eduN = SC.kenn(sc); }
        p.eduS = sc ? 1 : (p.eduS || 2); } continue; }
    if (p.edu === 0 && p.eduK) {   // 18. Geburtstag: Zeugnis
      const lv4 = (p.eduL || 0) >= 4, h = hash(p.id, 11) + ((p.ziel === 'karriere' || p.arch === 'beamter') ? -0.2 : 0);
      p.edu = lv4 && h < 0.5 ? 2 : 1; if (window.WG && WG.zeugnis) p.edu = safe(() => WG.zeugnis(p, lv4, hash(p.id, 11), p.edu), p.edu);   /* LW3-2: Lehre → Schulabschluss, High School → Matura (ohne eigene High School: Bus, Chance halbiert) */ p.eduJ = yr; delete p.eduK;
      safe(() => { if (window.ui && ui.toast && !s.fresh) ui.toast(L('{n} hat das Zeugnis in der Hand: ', '{n} has the diploma in hand: ').replace('{n}', p.first || '') + eduName(p.edu, 0)); }); } }
  // Schlüsselkraft: Lohn-Plus (zahlt der Betrieb) · freie Schlüsselstelle → wer den Anspruch erfüllt und Arbeit sucht, zuerst (1 je Tag)
  let hired = 0; const W = window.WOHL ? 10 : 1;
  if (window.LB && LB.an()) return;   /* LW3-3: Lohn-Plus steckt im Stufen-Faktor, Vorrang macht LB.vorrang */
  for (const b of s.b) { const o = keyOf(b); if (!o) continue;
    if (o.p && o.ok) { const k = Math.max(0, eduOf(o.p) - 1); if (k && o.req >= 2) { o.p.geld = (o.p.geld || 0) + k * W; s.gold -= k; if (b.earned != null) b.earned -= k; } continue; }
    if (hired || o.ok || (b.staff || 0) >= (DB(b).jobs || 0)) continue;
    const c = s.people.find(p => p.role === 'erwachsen' && !p.job && !p.pacht && !p.main && !p.queue && !p.wgFort /* LW3-2 */ && eduOf(p) >= o.req);
    if (c && safe(() => SIM.jobSetzen(c, b), false)) { hired = 1; kC.delete(b.id); } }
}

// ---------- Anzeige ----------
const pctS = v => '+' + Math.round(v * 100) + '\u00a0%';
const effName = e => L(EFF[e][0], EFF[e][1]);
const ICON = '<svg class="edu-ic" viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M2 8 L7 3 L12 8 V14 H2 Z" fill="#f2d58a" stroke="#5a3a18" stroke-width="1.2"/><rect x="5.5" y="9.5" width="3" height="4.5" fill="#8a5a2a"/><path d="M10 12 H15 M13 10 L15 12 L13 14" fill="none" stroke="#2f7a2a" stroke-width="1.6"/></svg>';
function shown(o) { const ok = o.rows.filter(r => r.ok).sort((a, b) => b.v - a.v), miss = o.rows.filter(r => !r.ok).sort((a, b) => b.v - a.v); return ok.slice(0, 4).concat(ok.length < 4 && miss.length ? [miss[0]] : []); }   // höchstens 4, höchstens 1 graue
const distS = r => r.k === 'arbeit' ? L(r.n + ' frei', r.n + ' open') : r.d < 0 ? L('fehlt', 'missing') : r.d === 0 ? L('direkt daneben', 'next door') : L(r.d + ' Felder', r.d + ' tiles');
// Baukarte: „Mag: Schule +40 % · Bus +30 %“
function magHtml(tp) { const sp = specOf(tp); if (!sp) return ''; const r = sp.rows.slice().sort((a, b) => b.v - a.v).slice(0, 2);
  return '<p class="mut kb edu-mag">' + esc(L('Mag: ', 'Likes: ') + r.map(x => rName(x.k) + ' ' + pctS(x.v)).join(' · ')) + '</p>'; }
// Bau-Leiste: eine Summen-Zeile
let ghostRows = [];
function lines(g, out) { ghostRows = []; const o = g && lageGhost(g); if (!o) return; const ok = o.rows.filter(r => r.ok).sort((a, b) => b.v - a.v);
  ghostRows = ok.filter(r => r.b).slice(0, 4);
  const s = effName(o.eff) + ' ' + pctS(o.sum) + (ok.length ? ' · ' + ok.slice(0, 3).map(r => rName(r.k)).join(', ') : ' · ' + L('nichts in der Nähe', 'nothing nearby'));
  out.push([o.sum > 0 ? 'good' : '', s]); }
function pos() {   // Schildchen „+40 %“ an den Partnern (je Bild nur Position, keine Rechnung)
  let box = document.getElementById('kblage'); if (!box) { box = document.createElement('div'); box.id = 'kblage'; box.hidden = true; document.body.appendChild(box); css(); }
  const g = G.ghost, pl = document.getElementById('place'), bad = !g || !pl || pl.hidden || (ui.b2 && ui.b2.why) || !G.clientOf; if (bad || !ghostRows.length) { box.hidden = true; return; }
  box.hidden = false; if (box.children.length !== ghostRows.length) box.innerHTML = ghostRows.map(() => '<i></i>').join('');
  const top = Math.max(4, ...['top', 'khud', 'goal'].map(id => document.getElementById(id)).filter(n => n && !n.hidden).map(n => n.getBoundingClientRect().bottom + 4)), bot = pl.getBoundingClientRect().top - 4;
  [...box.children].forEach((c, i) => { const r = ghostRows[i], e = DB(r.b), q = G.clientOf((r.b.x + e.w / 2) * 16, (r.b.y + e.h / 2) * 16, 18 + e.h * 8); const tx = rName(r.k) + ' ' + pctS(r.v); if (c.textContent !== tx) c.textContent = tx;
    const w = c.offsetWidth, h = c.offsetHeight, X = Math.max(4, Math.min(innerWidth - w - 4, q[0] - w / 2)), Y = Math.max(top, Math.min(bot - h, q[1] - h - 14));
    c.style.left = Math.round(X) + 'px'; c.style.top = Math.round(Y) + 'px'; c.style.visibility = q[1] < top - 40 || q[1] > bot + 40 || q[0] < -20 || q[0] > innerWidth + 20 ? 'hidden' : ''; }); }
// Gebäude-Karte: Pille + Blatt (höchstens 4 Zeilen) + Schlüsselstelle
let openId = null, lastT = 0;
function cardHtml(id) { const b = S().b.find(x => x.id === id); if (!b) return ''; const now = performance.now(); if (now - lastT > 1500) openId = null; lastT = now; if (openId !== id) openId = null;
  let h = ''; const o = specOf(b.t) ? lageB(b) : null;
  if (o) { const ok = o.rows.filter(r => r.ok).sort((a, c) => c.v - a.v);
    h += '<button type="button" class="kke-z edu-z" data-edul="1"><small>' + esc(L('Nähe', 'Nearby')) + '</small>' + ICON + '<b>' + esc(effName(o.eff) + ' ' + pctS(o.sum)) + '</b><span class="edu-w">' + esc(ok.slice(0, 2).map(r => rName(r.k)).join(', ')) + '</span><span class="kke-mehr">' + esc(openId === id ? L('zu', 'close') : L('Womit verbunden?', 'Connected to?')) + '</span></button>';
    if (openId === id) h += '<div class="edu-p">' + shown(o).map((r, i) => '<button type="button" class="edu-r' + (r.ok ? '' : ' no') + '" data-edur="' + i + '"><img src="' + thumb(r.tp) + '" alt=""><span>' + esc(rName(r.k)) + '</span><small>' + esc(distS(r)) + '</small><b>' + esc(r.ok ? pctS(r.v) : pctS(r.v) + L(' möglich', ' possible')) + '</b></button>').join('') + '</div>'; }
  const lbOn = window.LB && LB.an(); if (lbOn) h += safe(() => LB.karteHtml(id), '');   /* LW3-3: Pflicht-Beruf + „Wer führt hier“ */
  const k = lbOn ? null : keyOf(b); if (k && k.req >= 2) { const nm = k.p ? (k.p.first || '') + ' ' + (k.p.last || '') : '';
    h += '<p class="edu-key' + (k.ok ? '' : ' no') + '">' + esc(L('Schlüsselstelle: ', 'Key position: ') + eduName(k.req, 1) + ' · ' + (!k.p ? L('noch niemand', 'nobody yet') : k.ok ? nm + ' \u2713' : L('fehlt – Betrieb 90\u00a0%', 'missing – runs at 90\u00a0%'))) + '</p>'; }
  { const sl = window.SCHULEN && SCHULEN.cardLines(b); if (sl) h += sl.map(x => '<p class="edu-key">' + esc(x) + '</p>').join(''); }
  { const wl = window.WG && WG.karte ? safe(() => WG.karte(b), []) : []; if (wl.length) h += wl.map(x => '<p class="edu-key">' + esc(x) + '</p>').join(''); }   /* LW3-2: Vertretung mit dem Bus, Lehrlinge */   // 29-SCHULE: Plätze, Pendler, Altersgruppe, Matura-Bilanz
  return h; }
function click(ev) { const z = ev.target.closest && ev.target.closest('[data-edul],[data-edur]'); if (!z) return; const el = z.closest('[data-stk]'); if (!el) return; ev.stopPropagation(); const id = +el.dataset.stk;
  if (z.dataset.edur != null) { const b = S().b.find(x => x.id === id), o = b && lageB(b), r = o && shown(o)[+z.dataset.edur]; if (r && r.b) { const e = DB(r.b); safe(() => G.focus((r.b.x + e.w / 2) * 16, (r.b.y + e.h / 2) * 16)); } else if (r && r.fid) { const f = safe(() => FLAECHE.get(r.fid), null); if (f) safe(() => G.focus(f.cx * 16, f.cy * 16)); } return; }   /* 29-SCHULE: Fläche */
  openId = openId === id ? null : id; safe(() => window.SND && SND.play('klick')); el._h = ''; safe(() => ui.statFill && ui.statFill()); }
// Akte: eine Zeile „Bildung“
function akteRow(pid) { const p = safe(() => SIM.personById(pid), null); if (!p) return null; const e = eduOf(p);
  const SC = window.SCHULEN, NM = { school: 'Fogwick School', junior: 'Fogwick Junior High', high: 'Fogwick High School', bus: BUSSCH, college: 'Fogwick Valley College', state: 'State University', abend: 'Fogwick Night School' };   /* LW3-2 */   // 29-SCHULE: Schule nach Alter/Abschluss
  let v; if (kind(p)) { const sc = SC && (p.age || 0) >= 6 ? safe(() => SIM.schoolFor(p), null) : null; v = (p.age || 0) < 6 ? L('noch zu klein für die Schule', 'too young for school') : eduName(0, 1) + ' · ' + (SC ? (sc ? SC.nameOf(sc) : BUSSCH + L(' (Bus)', ' (bus)')) : p.eduS === 2 ? BUSSCH + L(' (Bus)', ' (bus)') : SCHOOL()); }
  else v = eduName(e, 0) + (p.eduJ ? ' · ' + (NM[p.eduN] || SCHOOL()) + ', Class of \u2019' + String(p.eduJ).slice(2) : '');
  { const cs = window.CAMPUS && CAMPUS.akte(p); if (cs) v = cs + ' · ' + eduName(e, 0); }
  { const w = window.WG && WG.weg ? safe(() => WG.weg(p), '') : ''; if (w) v = (kind(p) && p.lehre && p.lehre.b ? '' : v + ' · ') + w; }   /* LW3-2: Lehre, Brief, Kurs, auswärts */
  const j = p.job && safe(() => SIM.bOf(p.job), null), k = j && !(window.LB && LB.an()) && keyOf(j); if (k && k.ok && k.p === p && k.req >= 2) v += L(' · Schlüsselkraft', ' · key worker');
  return [L('Bildung', 'Education'), v]; }
function css() { if (document.getElementById('edu-css')) return; const st = document.createElement('style'); st.id = 'edu-css';
  st.textContent = '#sheet .edu-z{gap:4px 7px}#sheet .edu-z .edu-ic{flex:none;image-rendering:pixelated}#sheet .edu-z .edu-w{font-size:13px;opacity:.8;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1 1 40px}'
    + '#sheet .edu-p{margin:4px 0 2px;display:flex;flex-direction:column;gap:3px}#sheet .edu-r{display:flex;align-items:center;gap:6px;min-height:40px;width:100%;padding:3px 7px!important;border:2px solid #5aa64a;border-radius:7px;background:rgba(240,252,228,.85);font:inherit;color:inherit;text-align:left;box-shadow:none}'
    + '#sheet .edu-r img{width:26px;height:26px;image-rendering:pixelated;object-fit:contain;flex:none}#sheet .edu-r span{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px}#sheet .edu-r small{font-size:12px;opacity:.75;white-space:nowrap}#sheet .edu-r b{font-weight:400;font-size:14px;color:#2f7a2a;white-space:nowrap}'
    + '#sheet .edu-r.no{border:2px dashed rgba(74,42,18,.35);background:rgba(240,236,226,.7)}#sheet .edu-r.no img{opacity:.5;filter:grayscale(.8)}#sheet .edu-r.no b,#sheet .edu-r.no span,#sheet .edu-r.no small{color:#6a5a4a}'
    + '#sheet .edu-key{margin:4px 0 0!important;font-size:13px;line-height:1.3;color:#2f6a22}#sheet .edu-key.no{color:#7a5a2a}.bm-det .edu-mag{color:#2f6a22}'
    + '#kblage{position:fixed;left:0;top:0;width:0;height:0;z-index:30;pointer-events:none}#kblage[hidden]{display:none!important}#kblage i{position:fixed;font-style:normal;font-size:12px;line-height:1.1;padding:2px 6px;border-radius:7px;border:2px solid #3f8a35;background:#eaf8d8;color:#24561c;white-space:nowrap;box-shadow:0 1px 0 rgba(0,0,0,.25)}';
  document.head.appendChild(st); }
const boot = () => { if (!window.ui || !G.on || !S()) return setTimeout(boot, 120); css(); safe(migrate); document.addEventListener('click', click, true);
  G.on('event', e => { if (e && e.type === 'day') safe(tag); }); };
window.BILDUNG = { eduOf, eduName, keyOf, keyF, keyReq, calc, lageB, studChance, famChance, altGate, schulF, magHtml, lines, pos, cardHtml, akteRow, tag, migrate, SPEC, specOf };
boot();
})();
