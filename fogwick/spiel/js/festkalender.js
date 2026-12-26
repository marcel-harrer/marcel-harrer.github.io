// festkalender.js – FKAL (Etappe H2, 25.12.2026). Konzept: /konzept/Hauptplatz und Festkalender.md (C, D).
// · Jahr = 48 Tage (Monat = 4 Tage, Tag 0 = 1. März). Tabelle aller 8 Kalender-Feste; aktiv ist zunächst nur Frostlight (1.–4. Dez. = ganzer Dezember, Tag 36–39).
// · Frostlight Market: Buden nach Platz-Stufe 2/4/7/10 (am Rathaus 2). Jede Bude gehört einem echten Betrieb (offen, mit Personal, nächster zum Platz) → +X % auf
//   dessen Tagesumsatz je Festtag (bei „klein“ die Hälfte, Tradition +10 Punkte). Fehlt der Betrieb: Gasthändler von auswärts, 15 G Standgeld.
//   Alle übrigen Läden +25 % (am Platz zusätzlich +10 %). Der alte +20 %-Haken in feste.js ist abgeschaltet (// HPLATZ).
// · Aufbau als reines Bild am 4. Nov. (Tag 35): Buden stehen, noch zu. Leute schlendern in den vier Tagen über den Markt.
// · Planen: Wahl (Tanne, Feuerwerk) vormerken – Geld erst am Morgen des 1. Dez.; reicht es nicht, still „klein“ + Zeile im Rathaus-Brief. „Jedes Jahr so“.
//   Eigene Feste auf einen Tag (frühestens morgen), 1–3 Tage, Anzahlung voll zurück bis zum Morgen des Festtags, höchstens 6 Einträge. Erinnerung als Brief 2 Tage vorher.
// · Nicht-Planen wird nie bestraft: kein Abzug, kein mahnender Brief. Spieler nie unterbrechen: eigene Feste starten ohne Kamerafahrt (nur Banner).
// Zustand: G.S.fkal = { v, plan:{ frostlight:{w,jedes,y}, lastnight:{…} }, eig:[…], trad:{}, snap:{bid:earned}, log, besuch, brief:{} } (Ersatzwerte beim Laden)
(function () {
'use strict';
const T = 16, JAHR = 48, MD = 4, TPH = 6;
const S = () => window.G && G.S, safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const L = (de, en) => ({ de, en }), tx = o => { const v = o == null ? '' : typeof o === 'string' ? o : (o[window.LANG] || o.de || ''); return window.pName ? window.pName(v) : v; };
const fill = (s, p) => { if (p) for (const k in p) s = s.split('{' + k + '}').join(p[k]); return s; };
const dJ = d => ((d % JAHR) + JAHR) % JAHR, fj = d => 1985 + Math.floor(d / JAHR), stunde = () => S().time * 24;
const rathausOk = () => safe(() => S().b.some(b => b.t === 'rathaus' && !b.closed), false);
// ---------- Kalender-Feste (Daten, alle 8) ----------
const KAL = [
  { id: 'bloom', tage: [6, 7], hp: 7, aufbau: 5, marke: 'bluete', aktiv: 1 },   /* HPLATZ5: H4 */
  { id: 'founders', tage: [13], hp: 13, aufbau: 12, marke: 'fahne', aktiv: 1 },
  { id: 'rock', tage: [18, 19], hp: 19, aufbau: 17, marke: 'gitarre', aktiv: 1 },
  { id: 'harvest', tage: [24, 25], hp: 25, aufbau: 23, marke: 'aehre', aktiv: 1 },   /* H3 */
  { id: 'hollow', tage: [29, 30, 31], hp: 31, aufbau: 28, marke: 'kuerbis', aktiv: 1 },
  { id: 'bell', tage: [33], hp: 33, marke: 'kerze', aktiv: 1 },
  { id: 'frostlight', tage: [36, 37, 38, 39], hp: 38, aufbau: 35, marke: 'tanne', aktiv: 1 },
  { id: 'mask', tage: [46, 47], hp: 47, aufbau: 45, marke: 'maske', aktiv: 1 },
];
// Frostlight-Buden in Reihenfolge (Platz-Stufe nimmt die ersten 2/4/7/10). art = Budenbild in platz-art.js (0 Punsch, 1 Lebkuchen, 2 Mandeln, 3 Spielzeug, 4 Strick, 5 Bratwurst, 6 Tannen)
const FROST = [
  { art: 1, typen: ['baeckerei'], p: 0.8, ware: L('Lebkuchen & Kekse', 'Gingerbread & cookies') },
  { art: 0, typen: ['cafe', 'wirtshaus', 'diner'], p: 0.6, ware: L('Punsch', 'Hot punch') },
  { art: 2, typen: ['suesswaren', 'imkerei', 'roesterei'], p: 0.6, ware: L('Gebrannte Mandeln', 'Roasted almonds') },
  { art: 5, typen: ['metzgerei', 'imbiss'], p: 0.5, ware: L('Bratwurst vom Rost', 'Grilled sausages') },
  { art: 3, typen: ['spielladen', 'spielfabrik'], p: 0.5, ware: L('Holzspielzeug & Kugeln', 'Wooden toys & baubles') },
  { art: 4, typen: ['strickerei', 'modeladen'], p: 0.5, ware: L('Mützen & Fäustlinge', 'Hats & mittens') },
  { art: 6, typen: ['gaertnerei', 'florist'], p: 0.4, ware: L('Christbäume', 'Christmas trees') },
  { art: 0, typen: ['wirtshaus', 'cafe', 'diner', 'brauerei', 'getraenkemarkt'], p: 0.6, ware: L('Punsch', 'Hot punch') },
  { art: 2, typen: ['imkerei', 'suesswaren', 'roesterei'], p: 0.6, ware: L('Honig & Mandeln', 'Honey & almonds') },
  { art: 1, typen: ['muehle', 'baeckerei'], p: 0.6, ware: L('Stollen & Früchtebrot', 'Stollen & fruit loaf') },
];
const GAST = ['Riverbend', 'Thistledown', 'Marrow Junction'], STANDGELD = 15, UEBRIG = 0.25, AMPLATZ = 0.1;
const KOSTEN = { frostlight: [0, 200, 400], lastnight: [0, 150, 400] };
// ---------- Zustand ----------
function st() { const s = S(); if (!s) return null; const f = s.fkal || (s.fkal = {}); if (!f.v) f.v = 1; for (const k of ['plan', 'trad', 'snap', 'brief']) if (!f[k] || typeof f[k] !== 'object') f[k] = {}; if (!Array.isArray(f.eig)) f.eig = []; if (f.nid == null) f.nid = 1; return f; }
function led(v, k) { const s = S(), Ld = s && s.ledger; if (!Ld || !v) return; k = k || 's_l_bude'; Ld.today[k] = (Ld.today[k] || 0) + v; Ld.month[k] = (Ld.month[k] || 0) + v; }
const aktivFest = () => !window.FOGWICK_DEMO && rathausOk();
// ---------- Ort, Buden, Betriebe ----------
const platzId = () => { const r = safe(() => FESTORT.ortVon('platz'), null); return r && r.fl ? r.fl : 0; };
function budenZahl() { const id = platzId(); if (!id) return 2; const I = window.HPLATZ && HPLATZ.info(id); return I ? Math.min(I.buden, HPLATZ.budenPlaetze(id).length) : 2; }
function mitte() { const id = platzId(), F = window.FLAECHE; if (id && F) { const I = HPLATZ.info(id); if (I && I.kern) return [I.kern[0] + 1.5, I.kern[1] + 1.5]; const m = F.mittelpunkt(id); if (m) return m; }
  return safe(() => { const r = FESTORT.ortVon('platz'), b = SIM.bOf(r.bid), d = SIM.DB(b); return [b.x + d.w / 2, b.y + d.h / 2]; }, [0, 0]); }
const offen = b => !b.closed && b.betrieb !== 'leer' && (b.staff | 0) > 0 && !b.ohneWeg;
const ZUC = {};   // Zuordnung je Fest und Tag gecacht
function zuordnen(key, liste, n, trad, force) { const s = S(); if (!s) return []; const id = platzId(), k = s.day + ':' + s.b.length + ':' + id + ':' + n + ':' + s.b.reduce((a, b) => a + (offen(b) ? 1 : 0), 0); const c = ZUC[key]; if (!force && c && c.k === k) return c.L;
  const m = mitte(), used = new Set(), L0 = []; let gi = 0; const dist = b => { const d = safe(() => SIM.doorOf(b), null) || [b.x, b.y]; return Math.hypot(d[0] - m[0], d[1] - m[1]); };
  for (let i = 0; i < Math.min(n, liste.length); i++) { const W = liste[i]; let best = null, bd = 1e9;
    for (const b of s.b) { if (used.has(b.id) || !W.typen.includes(b.t) || !offen(b)) continue; const d = dist(b); if (d < bd) { bd = d; best = b; } }
    if (best) used.add(best.id); L0.push({ i, art: W.art, ware: W.ware, p: W.p + (trad || 0), bid: best ? best.id : 0, typ: best ? best.t : W.typen[0], gast: best ? null : GAST[(gi++) % GAST.length] }); }
  ZUC[key] = { k, L: L0 }; return L0; }
function zuordnung(force) { return zuordnen('frost', FROST, budenZahl(), (st().trad.frostlight || {}).ok ? 0.1 : 0, force); }
const bName = b => safe(() => SIM.bn(b), '') || safe(() => G.name(b.t), b.t);
// Schmuck für den Platz (hauptplatz.js / flaechen-art.js): Aufbau 4. Nov. (zu), Markt 1.–4. Dez. (offen)
function phase(dj) { if (dj === 35) return 'aufbau'; if (dj >= 36 && dj <= 39) return 'markt'; return null; }
function schmuck(id) { const s = S(); if (!s || !aktivFest() || id !== platzId()) return null; const ph = phase(dJ(s.day)); if (!ph) return (window.FHERBST ? safe(() => FHERBST.schmuck(id), null) : null) || (window.FSOMMER ? safe(() => FSOMMER.schmuck(id), null) : null);   /* H3 · HPLATZ5 */
  return { fest: 'frostlight', zu: ph === 'aufbau' ? 1 : 0, arten: zuordnung().map(z => z.art) }; }
// ---------- Wahl (Tanne / Feuerwerk): direkt, wenn FESTE offen ist, sonst vormerken ----------
const FE = () => window.FESTE && FESTE.test;
function wahlJetzt(id) { return safe(() => FE().wahlVon(id), -1); }
function wahlOffen(id) { const s = S(), dj = dJ(s.day), bt = id === 'frostlight' ? 36 : 38, ft = id === 'frostlight' ? 38 : 39; if (dj < bt - 2 || dj > ft) return false; if (dj === ft && stunde() >= 6) return false; return true; }
function zielJahr() { const s = S(), dj = dJ(s.day); return fj(s.day) + (dj > 39 ? 1 : 0); }   // Dezember dieses Fest-Jahres, nach dem Fest das nächste
function planVon(id) { const p = st().plan[id]; if (!p) return null; if (p.jedes || p.y === zielJahr()) return p; return null; }
function waehle(id, w) { if (window.FHERBST && FHERBST.DEF[id]) return FHERBST.waehle(id, w);   /* H3 */
  if (wahlOffen(id) && FE()) { const ok = FE().waehle(id, w); const p = st().plan[id]; if (p && p.jedes) p.w = w; return ok; }
  const f = st(), p = f.plan[id] || (f.plan[id] = { w: 0, jedes: 0 }); p.w = w; p.y = zielJahr(); try { window.SND && SND.play('klick'); } catch (e) { /* egal */ } return true; }
function jedesJahr(id, an) { if (window.FHERBST && FHERBST.DEF[id]) return FHERBST.jedesJahr(id, an);   /* H3 */ const f = st(), p = f.plan[id] || (f.plan[id] = { w: Math.max(0, wahlJetzt(id)), jedes: 0, y: zielJahr() }); p.jedes = an ? 1 : 0; if (!an) p.y = zielJahr(); return true; }
function wahlAnzeige(id) { if (window.FHERBST && FHERBST.DEF[id]) return FHERBST.wahlAnzeige(id);   /* H3 */ const w = wahlOffen(id) ? wahlJetzt(id) : -1; if (w >= 0) return { w, bezahlt: 1 }; const p = planVon(id); return p ? { w: p.w, plan: 1, jedes: !!p.jedes } : { w: -1 }; }
// am Morgen des 1. Dez.: vorgemerkte Wahl anwenden (Geld erst jetzt). Reicht es nicht → still „klein“ + Zeile im Brief
function planAnwenden() { const s = S(), f = st(), dj = dJ(s.day), y = fj(s.day); if (dj !== 36 || stunde() < 6 || !FE() || !aktivFest()) return; const k = 'pa' + y; if (f.brief[k]) return; f.brief[k] = 1; const arm = [];
  for (const id of ['frostlight', 'lastnight']) { const p = planVon(id); if (!p || wahlJetzt(id) >= 0) continue; let w = p.w | 0; if (w > 0 && s.gold < KOSTEN[id][w]) { arm.push(id); w = 0; } safe(() => FE().waehle(id, w)); }
  if (arm.length) brief('arm', T0().arm, { fest: arm.map(i => tx(T0().name[i] || i)).join(' & ') }); }
// Tradition: drei Jahre „mittel“ oder „groß“ (Aussetzen pausiert nur). Danach Buden +10 Punkte, Zuschuss 25 % billiger (Rückzahlung)
function tradition() { const s = S(), f = st(), dj = dJ(s.day), y = fj(s.day); if (dj !== 40) return; const k = 'tr' + y; if (f.brief[k]) return; f.brief[k] = 1;
  const w = safe(() => (s.feste.wahl || {})['frostlight' + y], -1); if (w == null || w < 1) return; const t0 = f.trad.frostlight || (f.trad.frostlight = { n: 0 }); if (t0.last === y) return; t0.n++; t0.last = y;
  if (t0.n >= 3 && !t0.ok) { t0.ok = 1; brief('trad', T0().trad, { j: y }); } }
function tradRabatt() { const s = S(), f = st(), y = fj(s.day); if (!(f.trad.frostlight || {}).ok) return; for (const id of ['frostlight', 'lastnight']) { const k = 'rb' + id + y, bez = safe(() => s.feste.bez[id + y], 0) | 0; if (!bez || f.brief[k] === bez) continue;
    const alt = f.brief[k] | 0, g = Math.round((bez - alt) * 0.25); f.brief[k] = bez; if (g) { s.gold += g; led(g, 's_l_fest'); } } }
// ---------- Tagesabrechnung: Buden, Standgeld, übrige Läden ----------
const istLaden = d => d && d.gewinn && (d.cat === 'shops' || d.cat === 'food' || d.cat === 'fun');
function amPlatz(b) { const id = platzId(), F = window.FLAECHE; if (!id || !F) return false; const dr = safe(() => SIM.doorOf(b), null); if (!dr) return false; const MW = F.MW;
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (Math.abs(dx) + Math.abs(dy) <= 3 && F.at(dr[0] + dx, dr[1] + dy) === id) return true; void MW; return false; }
// Rechnung für einen Festtag: Z = Buden-Zuordnung, halb = 0,5 bei „klein“, uebrig = Aufschlag übrige Läden, nur = { typ: Anteil } (z. B. Gärtnerei beim Glockentag)
function rechne(Z, halb, uebrig, nur, snap, rec) { const s = S(); let bude = 0, gast = 0, laeden = 0; const eig = new Set(Z.filter(z => z.bid).map(z => z.bid));
  for (const z of Z) { if (!z.bid) { gast += STANDGELD; continue; } const b = safe(() => SIM.bOf(z.bid), null); if (!b || snap[b.id] == null) continue; const base = Math.max(0, (b.earned || 0) - snap[b.id]), g = Math.round(base * z.p * halb * 100) / 100;
    if (g > 0) { s.gold += g; b.earned = (b.earned || 0) + g; bude += g; } rec.bude.push([b.id, b.t, +base.toFixed(2), +g.toFixed(2), z.p * halb]); }
  for (const b of s.b) { if (eig.has(b.id) || snap[b.id] == null || b.closed) continue; const d = safe(() => SIM.DB(b), null); let k = 0;
    if (nur) k = nur[b.t] || 0; else if (istLaden(d) && uebrig) k = uebrig + (amPlatz(b) ? AMPLATZ : 0); if (!k) continue;
    const g = Math.max(0, (b.earned || 0) - snap[b.id]) * k; if (g > 0) { s.gold += g; b.earned = (b.earned || 0) + g; laeden += g; } }
  if (gast) s.gold += gast; const sum = bude + gast + laeden; if (sum) led(sum); rec.gast = gast; rec.laeden = +laeden.toFixed(2); rec.summe = +sum.toFixed(2); return rec; }
function tagAbrechnung() { const s = S(), f = st(); if (!s || !f) return; const dj = dJ(s.day - 1), y = fj(s.day - 1), snap = f.snap, neu = {};
  if (phase(dj) === 'markt' && aktivFest()) { const w = safe(() => (s.feste.wahl || {})['frostlight' + y], -1); f.log = rechne(zuordnung(true), w == null || w < 1 ? 0.5 : 1, UEBRIG, null, snap, { dj, y, fest: 'frostlight', bude: [] }); }
  else { let H = window.FHERBST && safe(() => FHERBST.abrechnung(dj, y), null); if (!H && window.FSOMMER) H = safe(() => FSOMMER.abrechnung(dj, y, s.day - 1), null); /* HPLATZ5 */ if (H) f.log = rechne(H.Z, H.halb, H.uebrig, H.nur, snap, { dj, y, fest: H.id, bude: [] }); }   /* H3 */
  for (const b of s.b) if (b.earned != null) neu[b.id] = +(+b.earned).toFixed(3); f.snap = neu; }
// ---------- Leute schlendern über den Markt (jeder Erwachsene einmal, wenn ein Weg hinführt) ----------
let lastBes = -1;
function bummeln() { const s = S(), f = st(), dj = dJ(s.day), h = stunde(); if (!(phase(dj) === 'markt' || (window.FHERBST && FHERBST.marktTag(dj))) || h < 9 || h > 21 || !aktivFest() || !window.PEOPLE) return;   /* H3: auch Herbst-Märkte */ if (s.tick - lastBes < 2) return; lastBes = s.tick;
  const id = platzId(); if (!id || !window.HPLATZ) return; const y = fj(s.day), B = f.besuch && f.besuch.y === y ? f.besuch : (f.besuch = { y, ids: [] }), seen = new Set(B.ids);
  const pl = HPLATZ.budenPlaetze(id).slice(0, budenZahl()), fr = []; for (const [x, yy] of pl) for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0]]) if (safe(() => SIM.canWalk(x + dx, yy + dy), false) && window.FLAECHE.at(x + dx, yy + dy) === id) { fr.push([x + dx, yy + dy]); break; } if (!fr.length) return;
  const da = s.people.filter(p => p.act && (p.act.fest === 'fmarkt' || (p.act.then && p.act.then.fest === 'fmarkt'))).length; if (da >= Math.min(40, fr.length * 3)) return;
  const frei = p => (p.age | 0) >= 8 && p.st !== 'away' && !p.verletzt && p.act && (p.act.type === 'zuhause' || p.act.type === 'warten' || (p.act.type === 'freizeit' && !p.act.fest));
  let kand = s.people.filter(p => !seen.has(p.id) && frei(p)); if (!kand.length) { B.ids = []; kand = s.people.filter(frei); }   // alle waren schon da: wer mag, kommt wieder
  const m0 = mitte(), dq = p => { const t0 = safe(() => PEOPLE.posTile(p), null); return t0 ? Math.abs(t0[0] - m0[0]) + Math.abs(t0[1] - m0[1]) : Math.abs(p.x / T - m0[0]) + Math.abs(p.y / T - m0[1]); };
  kand.sort((a, b) => dq(a) - dq(b));   // die Nächsten zuerst (kommen rasch an)
  for (const p of kand.slice(0, 6)) { const [x, yy] = fr[(Math.random() * fr.length) | 0]; try { PEOPLE.go(p, { see: 1, x, y: yy }, { type: 'freizeit', see: 1, aussen: 1, until: s.tick + 12 + ((Math.random() * 6) | 0), fx: x * T + 3 + ((Math.random() * 10) | 0), fy: yy * T + 4 + ((Math.random() * 8) | 0), fest: 'fmarkt' }); B.ids.push(p.id); } catch (e) { /* egal */ } } }
// ---------- Eigene Feste (Planer-Feste auf einen Tag) ----------
const MAXEIG = 6, DAUER = { wochenmarkt: 2, stadtfest: 3, platzmarkt: 1, parkfest: 1, picknick: 1, fussballfest: 1 }, PREIS = [1, 0.8, 0.6];
const A0 = art => safe(() => FESTORT.ARTEN[art], null);
function kosten(art, n) { const A = A0(art); if (!A) return 0; let g = 0; for (let i = 0; i < n; i++) g += Math.round(A.kosten * PREIS[i]); return g; }
const platzArt = art => { const A = A0(art); return A && (A.ort === 'platz' || A.ort === 'markt'); };
function belegtAm(tag) { const f = st(); return f.eig.filter(e => tag >= e.tag && tag < e.tag + e.dauer); }
function kannTag(tag, art) { const s = S(); if (tag <= s.day) return 'vorbei'; const dj = dJ(tag); if (platzArt(art) && KAL.some(k => k.aktiv && k.tage.includes(dj)) && aktivFest()) return 'kalender';
  if (belegtAm(tag).length) return 'belegt'; { const A = A0(art); if (A && A.von >= 16 && window.BALLSAAL33 && BALLSAAL33.tagBelegt(tag)) return 'belegtBall'; }   /* 33-BALL: am Abend feiert ein Paar im Grand */ { const A = A0(art); if (A && A.minP >= 2 && safe(() => HPLATZ.info(platzId()).stufe, 0) < A.minP) return 'stufe' + Math.min(3, A.minP); }   /* HPLATZ5 */ return null; }
function satt(tag) { const f = st(); return f.eig.some(e => e.tag < tag && tag - (e.tag + e.dauer - 1) < 4 && tag > e.tag + e.dauer - 1) || (f.letztEnde != null && tag > f.letztEnde && tag - f.letztEnde < 4); }   // nur frühere eigene Feste zählen
function eintragen(art, tag, dauer, jm) { const s = S(), f = st(); const A = A0(art); if (!A || f.eig.length >= MAXEIG) return 'voll'; dauer = Math.max(1, Math.min(DAUER[art] || 1, dauer | 0));
  for (let i = 0; i < dauer; i++) { const g = kannTag(tag + i, art); if (g) return g; } const g = kosten(art, dauer); if (s.gold < g) return 'geld';
  s.gold -= g; led(-g, 's_l_fest'); const e = { id: f.nid++, art, tag, dauer, g, ok: [] }; if (jm && FESTORT.jmGeht(art)) e.jm = 1;   /* 33-KRAFT: auf der Lantern Fair */ f.eig.push(e); f.eig.sort((a, b) => a.tag - b.tag); try { window.SND && SND.play('geld'); } catch (x) { /* egal */ } return e; }
function absagen(id) { const s = S(), f = st(), i = f.eig.findIndex(e => e.id === id); if (i < 0) return false; const e = f.eig[i], h = stunde(); if (s.day > e.tag || (s.day === e.tag && h >= 9)) return false;
  f.eig.splice(i, 1); if (e.g) { s.gold += e.g; led(e.g, 's_l_fest'); } try { window.SND && SND.play('klick'); } catch (x) { /* egal */ } return true; }
function eigTakt() { const s = S(), f = st(), h = stunde();
  for (const e of f.eig.slice()) { const i = s.day - e.tag;
    if (i === -2 || (i === -1 && !e.br)) { if (!e.br) { e.br = 1; const A = A0(e.art); if (A) brief('eig', e.tag - s.day === 1 ? T0().erinnerung1 : T0().erinnerung, { fest: tx(A.name), n: e.tag - s.day }); } }
    if (i < 0) continue; if (i >= e.dauer) { f.eig.splice(f.eig.indexOf(e), 1); continue; }
    if (e.ok[i]) continue; const teil = Math.round((A0(e.art) || { kosten: 0 }).kosten * PREIS[i]), AH = A0(e.art) || {}, hpA = !!(AH.hp && window.FSOMMER);   /* HPLATZ5: Planer-Feste mit eigener Uhrzeit */
    if (h >= (hpA ? AH.von + 2.5 : 13.5)) { e.ok[i] = 'aus'; if (teil) { s.gold += teil; led(teil, 's_l_fest'); } continue; }   // nicht zustande gekommen (z. B. anderes Fest lief): Tagesanteil zurück
    if (h < (hpA ? AH.von : 9) || s.fest || safe(() => FESTE.heute(), null) || safe(() => REGIE.busy || REGIE.pending, false)) continue;
    const g0 = s.gold; let ok = false; try { ok = hpA ? FSOMMER.eigStart(e.art) : G.startFest({ art: e.art, jm: e.jm /* 33-KRAFT */ }); } catch (x) { ok = false; } if (!ok) continue;
    const d = Math.round(g0 - s.gold); if (d > 0) { s.gold += d; led(d, 's_l_fest'); } e.ok[i] = 1; if (s.fest) s.fest.hpEig = { satt: satt(e.tag) && i === 0, idx: i }; if (i === e.dauer - 1) f.letztEnde = e.tag + e.dauer - 1; } }
// ---------- Briefe (nie als Fenster) ----------
const T0 = () => window.FKTXT || {};
function rosie() { return safe(() => { const p = S().people.find(q => q.main && q.first === 'Rosie'); return p ? PEOPLE.name(p) : 'Rosie Crane'; }, 'Rosie Crane'); }
function brief(k, B, p) { if (!B || !window.G || !G.post || !G.post.add) return; try { window.SND && SND.play('brief'); } catch (e) { /* egal */ } safe(() => G.post.add({ kind: 'story', who: rosie(), key: 'rosi', title: fill(tx(B.t), p), lines: [].concat(B.x).map(l => fill(tx(l), p)), mood: 'idee', fkal: k })); }
function marktBrief() { const s = S(), f = st(), dj = dJ(s.day), y = fj(s.day); if (dj !== 34 || !aktivFest() || !T0().markt) return; const k = 'mb' + y; if (f.brief[k]) return; f.brief[k] = 1;
  const Z = zuordnung(), eig = Z.filter(z => z.bid).length; brief('markt', T0().markt, { n: Z.length, e: eig, g: Z.length - eig }); }
// ---------- Laune beim eigenen Fest: zweites Fest in 4 Tagen halb, Folgetage nur +0,5 (Konzept C2) ----------
let LM = null;   // { satt, idx, m: Map(pid → Laune kurz vor Ende), an: Ansehen }
function launeTakt() { const s = S(); if (!s.fest || !s.fest.hpEig) return; const H = s.fest.hpEig; if (s.fest.end - s.tick > 2) return; LM = { satt: H.satt, idx: H.idx, m: new Map(s.people.filter(p => p.act && p.act.type === 'fest').map(p => [p.id, p.mood])), an: s.ansehen }; }
function launeEnde() { const s = S(); if (!LM || !s) return; const L0 = LM; LM = null; if (!L0.satt && !L0.idx) return;
  for (const p of s.people) { if (!L0.m.has(p.id)) continue; const d = p.mood - L0.m.get(p.id); if (d <= 0) continue; const soll = L0.idx ? Math.min(d, 0.5) : d / 2; p.mood -= d - soll; }
  const da = (s.ansehen || 0) - (L0.an || 0); if (da > 0) s.ansehen -= L0.idx ? da : da / 2; }
// ---------- Lieferwagen am Vortag (ab 15 Uhr) bzw. am Aufbautag des Weihnachtsmarkts; zwei Helfer ----------
let WG = null, wgK = '';
function strasseNah(m) { let best = null, bd = 1e9; for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) { const x = Math.round(m[0]) + dx, y = Math.round(m[1]) + dy; const road = safe(() => !!(SIM.istStr && SIM.istStr(SIM.ter(x, y))) || !!(SIM.isRoad && SIM.isRoad(x, y)), false); if (!road) continue; const d = Math.hypot(dx, dy); if (d < bd) { bd = d; const h = safe(() => !!(SIM.istStr(SIM.ter(x + 1, y)) || SIM.istStr(SIM.ter(x - 1, y))), false); best = [x, y, h ? 0 : 1]; } } return best; }
function wagenZiel() { const s = S(), f = st(), h = stunde(), dj = dJ(s.day);
  const e = f.eig.find(q => q.tag === s.day + 1); if (e && h >= 15 && h < 21) { const pl = safe(() => FESTORT.plan({ art: e.art, jm: e.jm /* 33-KRAFT */ }), null); if (pl && pl.mitte) return { k: 'e' + e.id, m: pl.mitte, e }; }
  if (dj === 35 && h >= 9 && h < 16 && aktivFest()) { const m = mitte(); if (m) return { k: 'f' + s.day, m }; } return null; }
function wagenTakt() { const s = S(), z = wagenZiel(); if (!z) { WG = null; wgK = ''; return; } if (wgK === z.k && WG) return; wgK = z.k; const r = strasseNah(z.m); if (!r) { WG = null; return; } WG = { x: r[0], y: r[1], dir: r[2] };
  // zwei Helfer stellen Tische und Buden auf (nur wenn frei, bis 18 Uhr)
  const H = s.people.filter(p => (p.age | 0) >= 18 && (p.age | 0) < 65 && p.st !== 'away' && !p.verletzt && p.act && (p.act.type === 'zuhause' || (p.act.type === 'freizeit' && !p.act.fest))).slice(0, 2), m = z.m;
  H.forEach((p, i) => { const x = Math.round(m[0]) + (i ? 1 : -1), y = Math.round(m[1]); if (!safe(() => SIM.canWalk(x, y), false)) return; try { PEOPLE.go(p, { see: 1, x, y }, { type: 'freizeit', see: 1, aussen: 1, until: s.tick + 3 * TPH, fx: x * T + 6, fy: y * T + 8, fest: 'aufbau' }); } catch (e) { /* egal */ } }); }
// render.js-Haken (// HPLATZ): Lieferwagen als ein Sprite in Figuren-Tiefe
function wagen(spr, OX, OY, cx, cy, lit, VW, VH) { if (window.FHERBST && FHERBST.zeichne) safe(() => FHERBST.zeichne(spr, lit, OX, OY, cx, cy, VW, VH));   /* HPLATZ4 */ if (!WG || !window.SLART2) return; const nacht = safe(() => SIM.dayLight().dark > 0.4, false), sp = safe(() => SLART2.model('van', { dir: WG.dir, liv: 'ware', lights: nacht ? 1 : 0, open: 1 }), null); if (!sp) return;
  const wx = WG.x * T + 8, wy = WG.y * T + 8; spr(sp, Math.round(OX + (wx - 8) - (wy - 8) - sp.ax), Math.round(OY + (wx - 8 + wy - 8) / 2 - sp.ay), cx, cy, wx + wy - 10); }
// ---------- Kalenderblatt über dem Rathaus (2 Tage vor einem Fest, nicht modal; Tipp öffnet den Kalender) ----------
let MK = null;
function markeZiel() { const s = S(); if (!s || !rathausOk()) return null; const nx = naechstes(); if (!nx || nx.n > 2) return null; const rh = s.b.find(b => b.t === 'rathaus' && !b.closed); return rh; }
function marke() { requestAnimationFrame(marke); const rh = safe(markeZiel, null), V = safe(() => G.view, null), aus = !rh || !V || !V.cam || document.body.classList.contains('ksheet') || document.body.classList.contains('kregie') || !!(window.ui && ui.open);
  if (!MK) { if (aus) return; MK = document.createElement('button'); MK.id = 'fk-marke'; MK.type = 'button'; MK.setAttribute('aria-label', 'Festkalender'); MK.innerHTML = '<img alt="" src="' + (window.KALART ? KALART.icon('blatt') : '') + '">'; MK.onclick = e => { e.stopPropagation(); safe(() => FESTORT.planer()); }; document.body.appendChild(MK); }
  if (aus) { MK.hidden = true; return; } const d = safe(() => SIM.DB(rh), null) || { w: 3, h: 3 }, [sx, sy] = V.toScreen((rh.x + d.w / 2) * T, (rh.y + d.h / 2) * T, 58), X = (sx - V.cam.x) * V.SCALE, Y = (sy - V.cam.y) * V.SCALE;
  MK.hidden = !(X > 30 && Y > 70 && X < innerWidth - 30 && Y < innerHeight - 90); MK.style.transform = 'translate(' + Math.round(X - 18) + 'px,' + Math.round(Y - 40) + 'px)'; }
if (typeof requestAnimationFrame === 'function') requestAnimationFrame(marke);
{ const c = document.createElement('style'); c.textContent = '#fk-marke{position:fixed;left:0;top:0;z-index:14;width:36px;height:36px;min-height:0;padding:2px;background:#fff6e2;border:2px solid #8a5a2b;border-radius:8px 8px 8px 2px;box-shadow:0 2px 0 #00000055;cursor:pointer;animation:fkm 2.4s ease-in-out infinite}#fk-marke img{width:28px;height:28px;image-rendering:pixelated;display:block}#fk-marke[hidden]{display:none}@keyframes fkm{50%{margin-top:-3px}}'; document.head.appendChild(c); }
// ---------- Takt ----------
let hookOk = false;
function haken() { if (hookOk || !window.G || !G.on) return; hookOk = true; G.on('event', e => { if (e && e.type === 'day') { try { tagAbrechnung(); } catch (x) { console.warn('FKAL tag', x); } } if (e && e.type === 'festEnd') { try { launeEnde(); } catch (x) { /* egal */ } } }); }
function takt() { const s = S(); if (!s || !s.b || !st()) return; haken(); planAnwenden(); tradition(); tradRabatt(); marktBrief(); eigTakt(); bummeln(); launeTakt(); wagenTakt(); }
setInterval(() => { try { takt(); } catch (e) { console.warn('FKAL', e); } }, 500);
// ---------- Abfragen für die Oberfläche ----------
function naechstes() { const s = S(), dj = dJ(s.day); let best = null; for (const k of KAL) { if (!k.aktiv) continue; for (const d of k.tage) { let n = d - dj; if (n < 0) n += JAHR; if (!best || n < best.n) best = { id: k.id, n }; } }
  for (const e of st().eig) { const n = e.tag - s.day; if (n >= 0 && (!best || n < best.n)) best = { id: 'eig', art: e.art, n }; } return best; }
function schaetzung(Z0) { const s = S(); const Z = Z0 || zuordnung(); let lo = 0, hi = 0; for (const z of Z) { if (!z.bid) { lo += STANDGELD * 4; hi += STANDGELD * 4; continue; } const b = SIM.bOf(z.bid), d = b && SIM.DB(b); const tag = d && d.gewinn ? d.gewinn / ((window.G && G.MONTH_DAYS) || 30) * 0.5 : 0; lo += tag * z.p * 0.5 * 4; hi += tag * z.p * 4 * 1.4; } void s; return [Math.round(lo), Math.round(hi)]; }
window.FKAL = { zuordnen, rechne, KAL, FROST, GAST, KOSTEN, MAXEIG, DAUER, PREIS, dJ, fj, phase, schmuck, zuordnung, budenZahl, platzId, waehle, wahlOffen, wahlAnzeige, jedesJahr, planVon, zielJahr,
  kosten, kannTag, satt, eintragen, absagen, belegtAm, naechstes, schaetzung, bName, tagAbrechnung, wagen, get wg() { return WG; }, get state() { return st(); }, takt, test: { launeEnde, launeTakt, wagenTakt, get lm() { return LM; }, set lm(v) { LM = v; }, planAnwenden, tradition, bummeln, eigTakt, amPlatz } };
})();
