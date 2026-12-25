// Fogwick – 29-SCHULE Etappe 2b (Konzept „Schulen und Campus“ D, „Campus Konzept“ 3, 8b, 9): College-Gelände und Studienjahr.
// Gelände = Flächen-Art „campus“ (schulen.js), gezogen wie der Markt: 12/24/40/60 Felder. Stufen: Valley Trade School → Valley College → mit Uhrturm → Fogwick Valley College.
// Freischaltung: Stufe 1 ab Kapitel 3, 200 Einw. und Hauptschule (Brief) · Stufe 2: 300 Einw. + Hauptschule Stufe 4 · Stufe 3: 10 Abschlüsse + Bücherei · Stufe 4: 450 Einw. nach dem Finale.
// Studienjahr (1 Jahr = 48 Tage): Spätsommer Bewerber-Tafel (1 Zeile) · 1. Herbsttag Welcome Week (Neue kommen mit dem Bus, Einheimische 18–24 schreiben sich ein)
// · 1. Samstag im Sommer Abschlussfeier → p.edu 3; Auswärtige bleiben mit Stelle, sonst fahren sie heim (ohne Strafe).
// Deckel (D.4): Plätze 16/32/48/64, Auswärtige 20/40/50/60 %, Studenten höchstens 12 % der Einwohner; Auswärtige brauchen ein Hall-Zimmer.
// Halls (D.5): Studentenbude bis 6 Felder vom Gelände → Name, Hausfarbe, Wimpel (b.hall 1–8, b.schild). Alles gerechnet nur am Tageswechsel/bei Änderungen.
(() => {
'use strict';
const S = () => window.G && G.S, SIMX = () => window.SIM, F = () => window.FLAECHE;
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const X = (k, v) => window.CTX ? CTX(k, v) : k;
const PLATZ = [16, 32, 48, 64], AUSW = [0.2, 0.4, 0.5, 0.6], HALLR = 6;
const HALLNAME = ['Lantern Hall', 'Foghorn Hall', 'Alder House', 'Millrace House', 'Heron Hall', 'Juniper House', 'Bellwether Hall', 'Old Orchard House'];
const NACHBAR = ['Riverbend', 'Marrow Junction', 'Alder Falls'];
const ids = () => safe(() => F().liste('campus'), []);
const lvl = () => { let m = 0; for (const id of ids()) m = Math.max(m, F().get(id).lv || 1); return m; };
const kapitel = () => +(S().flags && S().flags.kapitel) || 1;
const st = () => { const s = S(); return s.campus || (s.campus = { grads: 0, cls: [] }); };
const yr2 = y => '\u2019' + String(y).slice(2);
// ---------- Stufen-Sperre: Ausbau nur mit erfüllten Bedingungen (Kosten = null → Karte zeigt den Grund) ----------
function gate(f) { const s = S(), lv = f.lv || 1, pop = s.people.length; if (lv >= 4) return null;
  if (lv === 1) { if (pop < 300) return X('gPop', { n: 300 - pop }); if (!(window.SCHULEN && SCHULEN.hs4())) return X('gHs4'); return null; }
  if (lv === 2) { const g = st().grads || 0; if (g < 10) return X('gGrad', { n: 10 - g }); if (!s.b.some(b => b.t === 'library' && !b.closed)) return X('gLib'); return null; }
  if (!(s.flags.k3_finale || s.flags.finale || s.flags.k3end || s.flags.endlos)) return X('gFin'); if (pop < 450) return X('gPop', { n: 450 - pop }); return null; }
const nextName = f => X(['g2', 'g3', 'g4'][Math.min(3, f.lv || 1) - 1]);
// 32-NAH3: Studium später im Leben – Ziel „Karriere“, noch kein Abschluss, genug gespart für 2 Semester (+ Polster); zahlt jedes Semester selbst, sonst Abbruch
const SEM = 800;
const spaet = p => (p.age || 0) >= 25 && (p.age || 0) <= 50 && (p.ziel === 'karriere' || (window.WG && window.ZL && safe(() => ZL.drang(p), 0) >= 6)) /* LW3-2: spätes College auch bei Drang ≥ 6 */ && !p.wgFort && !p.kurs && !p.main && !p.key && !p.pacht && (p.geld || 0) >= SEM * 2 + 400 && (window.BILDUNG ? BILDUNG.eduOf(p) < 3 : true);
function semester2(cal) { const c = st(); if (c.sem2 === cal.year) return; c.sem2 = cal.year;
  for (const p of studs()) { if (!p.stu.selbst) continue; if ((p.geld || 0) >= SEM) { p.geld -= SEM; c.semG = (c.semG || 0) + SEM; } else { delete p.stu; p.stuAb = cal.year; } } }   // Abbruch → zieht nach der Wohnheim-Frist aus (sim.js)
// ---------- Halls ----------
function hallsDay() { const s = S(), L = ids(); if (!s) return; const used = new Set(s.b.filter(b => b.hall).map(b => b.hall));
  for (const b of s.b) { if (b.t !== 'studentenheim') continue; const near = !b.closed && L.some(id => F().abstand(id, b.x, b.y, SIMX().DB(b).w, SIMX().DB(b).h) <= HALLR);
    if (near && !b.hall) { let k = 1 + (b.id % 8); for (let i = 0; i < 8 && used.has(k); i++) k = k % 8 + 1; if (used.has(k)) continue; b.hall = k; used.add(k); if (!b.schild) { b.schild = HALLNAME[k - 1]; b.hallS = 1; }
      safe(() => window.ui && ui.toast(X('wird', { n: HALLNAME[k - 1] }))); safe(() => window.VIEW && VIEW.changed && VIEW.changed('b', b)); }
    else if (!near && b.hall) { used.delete(b.hall); if (b.hallS) { delete b.schild; delete b.hallS; } delete b.hall; safe(() => window.VIEW && VIEW.changed && VIEW.changed('b', b)); } } }
const halls = () => S().b.filter(b => b.t === 'studentenheim' && b.hall && !b.closed);
function rooms() { let b0 = 0, c = 0; const free = []; for (const h of halls()) { const u = SIMX().DB(h).units || 1, occ = new Set(S().people.filter(p => p.home === h.id).map(p => p.unit || 0)); c += u; b0 += occ.size; for (let i = 0; i < u; i++) if (!occ.has(i)) free.push([h, i]); } return { belegt: b0, cap: c, free }; }
// ---------- Studienjahr ----------
const studs = () => S().people.filter(p => p.stu);
function cap() { const lv = lvl(); if (!lv) return { n: 0, a: 0 }; const n = Math.min(PLATZ[lv - 1], Math.floor(S().people.length * 0.12)); return { n, a: Math.round(n * AUSW[lv - 1]) }; }
function bewerber() { const c = cap(), s = S(), now = studs().filter(p => p.stu.aus).length, slots = Math.max(0, c.a - now), fr = rooms().free.length;
  return Math.max(0, Math.round(slots * (0.7 + Math.min(1, (s.ansehen || 0) / 300) * 0.6) + Math.min(fr, 8) * 0.25)); }
function tafel(cal) { const c = st(); if (c.tafel === cal.year) return; c.tafel = cal.year; c.bew = bewerber(); const fr = rooms().free.length;
  safe(() => ui.toast(X('tafel', { n: c.bew, z: fr }))); }
function welcome(cal) { const c = st(); if (c.welc === cal.year) return; c.welc = cal.year; const s = S(), k = cap(), now = studs(), host = window.SCHULEN_DEF && SCHULEN_DEF.host;
  let frei = Math.max(0, k.n - now.length); if (c.bew == null) c.bew = bewerber();
  // Einheimische 18–24 mit Abschluss (Matura zuerst, Ziel Karriere bevorzugt), höchstens die Plätze für Einheimische
  const lokPl = Math.max(0, k.n - k.a - now.filter(p => !p.stu.aus).length), BI = window.BILDUNG;
  const kand = s.people.filter(p => p.role === 'erwachsen' && !p.stu && (p.age || 0) >= 18 && ((p.age || 0) <= 24 || spaet(p)) /* 32-NAH3: auch später, wer studieren will und es selbst zahlt */ && !p.main && !p.key && !p.pacht && !p.queue && !p.wgFort && !p.lehre && !p.kurs /* LW3-2 */ && (BI ? BI.eduOf(p) : 1) >= 1 && (BI ? BI.eduOf(p) : 1) < 3 && !(p.wg18 && p.wg18.w !== 'col' && !spaet(p)) /* LW3-2: wer sich mit 18 gegen das College entschieden hat, nur noch spät */)
    .map(p => [p, ((BI ? BI.eduOf(p) : 1) >= 2 ? 2 : 0) + (p.ziel === 'karriere' ? 2 : 0) + (p.job ? 0 : 0.5) + ((p.seed >>> 5) % 100) / 100 + (p.wg18 && p.wg18.w === 'col' ? 3 : 0) /* LW3-2 */]).filter(q => q[1] >= 2.4).sort((a, b) => b[1] - a[1]);   // Matura oder Ziel Karriere (Campus Konzept 8)
  let lok = 0; for (const [p] of kand) { if (lok >= lokPl || frei <= 0) break; p.stu = { y: cal.year }; if ((p.age || 0) > 24) { p.stu.selbst = 1; p.geld = (p.geld || 0) - SEM; c.semG = (c.semG || 0) + SEM; } lok++; frei--; }   /* 32-NAH3: Ältere zahlen das 1. Semester selbst */
  // Auswärtige: brauchen ein freies Hall-Zimmer, kommen mit dem Bus
  /* 31-PERF4: Auswärtige nicht alle im selben Bild anlegen (je Person mehrere ms, bei 30+ Neuen über 100 ms Hänger) – Plan im Spielstand (c.wq), angelegt in Häppchen über VIEW.idle, Meldung danach */
  const ausPl = Math.max(0, k.a - now.filter(p => p.stu.aus).length);
  c.wq = { y: cal.year, lok, frei, max: Math.min(ausPl, c.bew), aus: 0, r: rooms().free.map(([h, u]) => [h.id, u]) }; c.bew = null;
  welcomeGo(); }
function welcomeStep(ms) { const c = st(), q = c.wq, s = S(); if (!q || !s) return false; const host = window.SCHULEN_DEF && SCHULEN_DEF.host, PM = window.PEOPLE, add = host && host.addPerson, bs = safe(() => SIMX().busStop(), null), t0 = performance.now();
  while (q.r.length && q.aus < q.max && q.frei > 0 && add && PM && PM.create) { const [hid, u] = q.r.shift(), h = s.b.find(b => b.id === hid); if (!h || h.closed) continue;
    const p = PM.create({ age: 18 + ((s.nextId * 7) % 4), role: 'erwachsen', single: true, ziel: 'karriere' }, s.people); if (p.role !== 'erwachsen') continue;
    p.edu = 2; p.stu = { y: q.y, aus: 1, von: NACHBAR[(s.nextId + q.aus) % 3] }; p.unit = u; p.hh = s.nextId++; add(p, h);
    if (bs) { const d = SIMX().doorOf(bs); h.inside = (h.inside || []).filter(i => i !== p.id); p.loc = 0; p.st = 'out'; p.x = d[0] * 16 + 8 + (q.aus % 3) * 4; p.y = d[1] * 16 + 11; p.act = { type: 'warten', until: 0 }; }
    p.glow = 3; q.aus++; q.frei--; if (performance.now() - t0 > ms) return true; }
  delete c.wq; safe(() => SIMX().pDirty && SIMX().pDirty());
  const n = q.lok + q.aus; safe(() => ui.toast(n ? X('welcome', { n, c: collegeName(), a: q.aus, l: q.lok }) : X('welcome0'), true)); return false; }
function welcomeGo() { if (!st().wq) return; if (window.VIEW && VIEW.idle) VIEW.idle(ms => welcomeStep(Math.max(2, ms)), 'cpWelc'); else while (welcomeStep(1e9)); }   /* 31-PERF4 */
function abschluss(cal) { const c = st(); if (c.abs === cal.year) return; const L = studs().filter(p => p.stu.y < cal.year); if (!L.length) return; c.abs = cal.year; const host = window.SCHULEN_DEF && SCHULEN_DEF.host;
  let stay = 0; const geh = [];
  for (const p of L) { const dr = p.stu.dr; p.edu = dr ? 4 : Math.max(3, p.edu || 0); p.eduJ = cal.year; p.eduN = 'college'; const aus = p.stu.aus; delete p.stu;   /* LW3-2: Doktor-Jahr (ab Stufe 3) → edu 4 */
    if (!dr && !aus && window.WG && WG.nachCollege && safe(() => WG.nachCollege(p, cal), false)) { stay++; continue; }   /* LW3-2: Doktor am Ort oder auswärts (State University) */
    if (!aus || p.job || p.pacht) stay++; else geh.push(p); }
  c.grads = (c.grads || 0) + L.length; (c.cls = c.cls || []).push({ y: cal.year, n: L.length, s: stay }); if (c.cls.length > 12) c.cls.shift();
  if (geh.length && host && host.leaveTown) safe(() => host.leaveTown(geh, 'campus', true));
  const y = yr2(cal.year); safe(() => ui.toast(X('absToast', { n: L.length, s: stay }), true));
  safe(() => G.post.add({ kind: 'info', who: collegeName(), title: X('absT', { y }), lines: [X('abs1', { n: L.length, c: collegeName() }), X('abs2', { s: stay, w: geh.length })] })); }
const collegeName = () => X(['st1', 'st2', 'st3', 'st4'][Math.max(1, lvl()) - 1]);
// Termine im Kalender: Monat 7 = August (Spätsommer), 8 = September (1. Herbsttag), Sommer = Monate 5–7, Samstag = wd 5
function termine(cal) { const md = cal.monthDays || 4, dIn = (m, dom) => { let d = (m - cal.month + 12) % 12 * md + (dom - cal.dom); if (d < 0) d += 12 * md; return d; };
  let sat = 0; for (let k = 0; k < 3 * md; k++) { const dd = dIn(5, 1) + k; if ((cal.wd + dd) % 7 === 5) { sat = dd; break; } }
  return { tafel: dIn(7, 1), welc: dIn(8, 1), abs: sat }; }
function tag() { const s = S(); if (!s || !lvl()) { safe(hallsDay); return; } const cal = SIMX().calendar(); hallsDay();
  if (cal.month === 7 && cal.dom === 1) tafel(cal);
  if (cal.month === 8 && cal.dom === 1) welcome(cal);
  if (cal.month === 2 && cal.dom === 1) safe(() => semester2(cal));   // 32-NAH3: Sommersemester-Beitrag
  if (cal.season === 1 && cal.wd === 5) abschluss(cal); }
function briefCheck() { const s = S(); if (!s || s.flags.cpBrief || !window.SCHULEN) return; if (SCHULEN.lock('campusfl') === '' && !ids().length) { s.flags.cpBrief = 1;
  safe(() => { window.SND && SND.play && SND.play('brief'); G.post.add({ kind: 'story', who: 'Rosie Crane', key: 'rosi', title: X('cpBriefT'), lines: [X('cpBrief1'), X('cpBrief2')], mood: 'idee' }); }); } }
// ---------- Karte der Fläche (flaechen-ui.js) ----------
function stufen() { return [X('st1'), X('st2'), X('st3'), X('st4')]; }
function flZeilen(id) { const f = F().get(id); if (!f || f.typ !== 'campus') return null; const k = cap(), L = studs(), r = rooms(), o = [];
  o.push(X('cpStud', { n: L.length, m: k.n, a: L.filter(p => p.stu.aus).length }));
  o.push(halls().length ? X('cpHall', { h: halls().length, b: r.belegt, c: r.cap }) : X('cpHall0'));
  const cal = SIMX().calendar(), T = termine(cal); o.push(L.length && T.abs < T.tafel ? X('cpLauf', { d: T.abs }) : T.tafel <= T.welc ? X('cpTafel', { d: T.tafel }) : X('cpWelc', { d: T.welc }));
  if (st().grads) o.push(X('cpGrads', { g: st().grads }));
  const g = gate(f); if ((f.lv || 1) < 4) o.push(X('cpNext', { t: nextName(f) + (g ? ' (' + g + ')' : '') }));
  return o; }
// Personen-Akte (bildung.js): „studiert am Valley College (Jahrgang ’86)“
function akte(p) { if (!p || !p.stu) return null; return p.stu.aus ? X('stuAus', { c: collegeName(), o: p.stu.von || X('aus') }) : X('stu', { c: collegeName(), y: yr2(p.stu.y + 1) }); }
// ---------- Anschluss ----------
const boot = () => { if (!window.SIM || !window.G || !G.on || !S() || !F()) return setTimeout(boot, 120);
  const a0 = F().ausbauKosten; if (!a0._cp) { F().ausbauKosten = id => { const f = F().get(id); if (f && f.typ === 'campus' && S() && gate(f)) return null; return a0(id); }; F().ausbauKosten._cp = 1; }
  safe(hallsDay); safe(welcomeGo); /* 31-PERF4: angefangene Welcome Week nach dem Laden fertig */ G.on('event', e => { if (!e) return; if (e.type === 'day') { safe(tag); safe(briefCheck); } else if (e.type === 'built' && e.b && e.b.t === 'studentenheim') safe(hallsDay); }); };
window.CAMPUS = { SEM, spaet, semester2, /* 32-NAH3 */ gate, stufen, flZeilen, akte, hallsDay, halls, rooms, cap, studs, tag, termine, collegeName, lvl, HALLNAME, bewerber, welcome, abschluss, tafel };
boot();
})();
