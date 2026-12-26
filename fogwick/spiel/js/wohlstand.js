// Fogwick 1985 – Wohlstand neu (Grundkonzept Punkt 29, Reihenfolge Punkt 37: „Flächen + Wohlstand“).
// Eigenständig, kein DOM, keine Grafik. Browser: window.WOHL · Node: module.exports.
// Idee: Bewohner-Geld ist jetzt echtes G (gleiche Einheit wie die Stadtkasse). Reich = ab 20.000 G.
// Damit die Stadtkasse NICHT explodiert, bleiben alle Geldflüsse Bewohner → Stadt (Gemeindeanteil Lohnsteuer, Bankgewinn)
// in der alten Größenordnung; nur Konsum gibt einen kleinen, gedeckelten Umsatz-Faktor für Läden (0,9–1,2).
// Rechnung pro Spieltag (MONTH_DAYS = 4 → 1 Spieltag = 1 Woche „Lebenszeit“).
(function (root) {
'use strict';

// ---------- Stufen (Vermögen = Konto + halber Sachwert) ----------
// id 'normal' bleibt intern (alte Saves, i18n s_wl_normal, ui.js), heißt aber in der Anzeige „Mittelstand“/„middle class“.
const KLASSEN = [
  { id: 'arm', ab: -Infinity, rang: 0, col: '#b8553a' },
  { id: 'knapp', ab: 500, rang: 1, col: '#93679a' },
  { id: 'normal', ab: 2000, rang: 2, col: '#5a7fb0' },
  { id: 'wohlhabend', ab: 7000, rang: 3, col: '#4f9a4a' },
  { id: 'reich', ab: 20000, rang: 4, col: '#c9962a' }
];
const RANG = {}; for (const k of KLASSEN) RANG[k.id] = k.rang;
const HYST = 0.03;      // 3 % Puffer: an der Grenze springt die Klasse nicht jeden Tag hin und her (Hausansicht zeichnet sonst neu)
const BODEN = -1500;    // Schulden-Untergrenze (alt −60)

// ---------- Alte Skala ↔ neue Skala (stückweise linear, monoton → keiner verliert seine Klasse) ----------
// alt: arm <25, normal 25–160, wohlhabend 160–420, reich ≥420 · neu: arm <500, knapp <2.000, Mittelstand <7.000, wohlhabend <20.000, reich ≥20.000
// Alt-arm (0–25) landet in arm/knapp (nie schlechter), alt-normal (25–160) in Mittelstand, alt-wohlhabend in wohlhabend, alt-reich in reich.
const MAP = [[-60, BODEN], [0, 0], [25, 2000], [160, 7000], [420, 20000], [1420, 60000]];
function lin(x, a, b) { // a,b = Spalten-Index
  const M = MAP; if (x <= M[0][a]) return M[0][b] + (x - M[0][a]) * (M[1][b] - M[0][b]) / (M[1][a] - M[0][a]);
  for (let i = 1; i < M.length; i++) if (x <= M[i][a]) { const p = M[i - 1], q = M[i]; return p[b] + (x - p[a]) * (q[b] - p[b]) / (q[a] - p[a]); }
  const p = M[M.length - 2], q = M[M.length - 1]; return q[b] + (x - q[a]) * (q[b] - p[b]) / (q[a] - p[a]); }
const neu = g => lin(+g || 0, 0, 1);          // alter Betrag → neuer Betrag
const alt = g => lin(+g || 0, 1, 0);          // neuer Betrag → alte Skala (für alte Schwellen im Code: p.geld > 60 → WOHL.altG(p) > 60)

// Kind = Schüler, Kleinkind (FAM-Rolle 'klein'/'kind') oder unter 16: kein Lohn, keine Fixkosten, keine Ereignisse (PRUEFUNG)
const istKind = p => !(root.WG && root.WG.lehrling(p)) /* LW3-1: Lehrlinge (Etappe 2) verdienen */ && (p.role === 'schueler' || p.role === 'klein' || p.role === 'kind' || (p.age != null && p.age < 16));

// ---------- Löhne ----------
// Grundlohn je Spieltag nach Gebäude-Art (cat) bzw. Sonder-Gebäude; dann Stufe des Arbeitsplatzes, Einkommensklasse inc, Stadtstufe, Erfahrung, Beförderung
const LOHN_CAT = { farm: 58, land: 58, food: 62, shops: 66, fun: 60, services: 78, industry: 88, public: 92, living: 50, deco: 40, roads: 50 };
const LOHN_T = { sparkasse: 118, rathaus: 112, arzt: 128, polizei: 96, feuerwehr: 92, schule: 104, kindergarten: 84, landmaschinen: 82, autohaendler: 90, baufirma: 92, spedition: 84, computers: 96 };
const P = {   // alle Stellschrauben an einem Ort (Simulation sim_wohlstand.js prüft sie)
  lohnK: 2.8, lebensstil: 0.02, lebensFrei: 3000, lebensFreiReich: 20000,   // lohnK: alle Löhne · lebensstil: Anteil des Ersparten über 3.000 G (Reiche/Unternehmer: über 23.000 G), der täglich zusätzlich ausgegeben wird (Endlos-Bremse: Gleichgewicht = Freigrenze + Sparbetrag/0,02) · PRUEFUNG 22.12.: 0,015 → 0,02, sonst Tag 400 ~31 % wohlhabend
  lvF: 0.08, incF: [0.7, 0.85, 1.0, 1.2, 1.6, 1.8], stufeF: 0.05, erfF: 0.004, erfMax: 0.15, befF: 0.08, befMax: 2, paechterF: 1.45,
  krankF: 0.3, rente: 22, renteInc: 10, stuetze: 13, anfaengerBis: 25, anfaengerF: 0.25,   // arm-Stellschrauben (rente/stuetze/anfaengerF/essenKind) – Werte unten in ARM_PROFIL
  steuer: 0.12, stadtAnteil: 0.03,                 // Bewohner zahlt 12 % Lohnsteuer, die Gemeinde bekommt 3 % davon (≈ alter Wert 8 % von ~13 G)
  kMiete: 10, essen: 14, essenKind: 12, sozialF: 0.5, grund: 8, grundLohn: 0.06,
  sparBasis: 0.16, sparMin: 0, sparMax: 0.5,
  schuldQ: 0.35, schuldMin: 0.15, schuldMax: 0.6,   /* LW3-9: Tilgungs-Anteil vom Überschuss bei Schulden mit Arbeit (0,35 + eigene Sparneigung − 0,16; Genießer ~0,19, Sparsame bis 0,6) */
  zinsF: 0.5, bankMarge: 0.03,                     // Sparzins an Bewohner = Satz × 0,5 · Stadt bekommt nur 3 % davon-Basis (sonst Kassen-Explosion)
  zuschussMax: 1200, antragAb: 1.5, antragMax: 0.4, gruenderMax: 0.3, erbeStadtMax: 1500, erbChMitFam: 0.0003, erbChOhneFam: 0.0006,
  wvVerfall: 0.0025, konsumRef: 140, konsumMin: 0.9, konsumMax: 1.2, konsumK: 0.25,
  eduF2: 1.08, eduF3: 1.18   /* 32-LEBFIX */
};
const AUTO_PREIS = [1500, 4200, 11000];           // klein / Mittelklasse / Luxus (alt 120/320/750 → Stadt-Anteil bleibt alt)

function lohnOf(p, c) {
  c = c || {}; const st = c.stufe || 0;
  if (istKind(p)) return 0;
  if (p.role === 'rentner') return (P.rente + (p.inc || 1) * P.renteInc + st * 2) * P.lohnK;
  if (!p.job && !p.pacht) return p.role === 'erwachsen' ? P.stuetze * P.lohnK : 0;
  const base = (c.jobT && LOHN_T[c.jobT]) || LOHN_CAT[c.jobCat] || 64;
  const LB = root.LB; if (LB && LB.an && LB.an()) {   /* LW3-3: neue Lohn-Formel – p.inc, Beförderungs-Zufall, Bildungs-Zuschlag und Fleiß-Zulage sind raus; Stufe × Fleiß × Pflicht-Beruf aus laufbahn.js */
    const w = p.wohl || {}, erf = Math.min(P.erfMax, (w.jt || 0) * P.erfF);
    let l = base * (1 + P.lvF * ((c.jobLv || 1) - 1)) * (1 + P.stufeF * st) * (1 + erf) * LB.lohnF(p, c);
    if (p.pacht) l *= P.paechterF;
    if (root.WG && root.WG.lohnF) l *= root.WG.lohnF(p);   /* LW3-2: Lehrlings-Lohn ×0,45 */
    if (c.gearbeitet === false) l *= P.krankF;
    return LB.garantie(p, l * P.lohnK, c); }
  const inc = P.incF[Math.max(0, Math.min(P.incF.length - 1, p.inc == null ? 2 : p.inc))];
  const w = p.wohl || {}, erf = Math.min(P.erfMax, (w.jt || 0) * P.erfF), bef = Math.min(P.befMax, w.bef || 0);
  let l = base * (1 + P.lvF * ((c.jobLv || 1) - 1)) * inc * (1 + P.stufeF * st) * (1 + erf) * (1 + P.befF * bef);
  if (p.pacht) l *= P.paechterF;
  if (p.edu >= 2) l *= p.edu >= 3 ? P.eduF3 : P.eduF2;   /* 32-LEBFIX: Bildung zahlt sich aus (Matura +8 %, College +18 %) */
  if (root.WIRT) l *= root.WIRT.lohnF(p);   /* 32-WIRT: Fleiß-Zulage (Fleiß 10 = +10 %) */
  if (root.WG && root.WG.lohnF) l *= root.WG.lohnF(p);   /* LW3-2: Lehrlings-Lohn ×0,45 */
  if (c.gearbeitet === false) l *= P.krankF;     // Fehltag: nur Lohnfortzahlung
  return l * P.lohnK; }

// ---------- Sparquote je Charakter ----------
const TR_SPAR = { geizig: 0.10, pflichtbewusst: 0.03, gewohnheitstier: 0.02, geniesser: -0.12, draufgaenger: -0.06, nachtaktiv: -0.03, romantisch: -0.03, abenteuerlustig: -0.04 };
function sparquote(p, c) {
  const s = p.stats || {}; let q = P.sparBasis + ((s.fleiss != null ? s.fleiss : 5) - 5) * 0.02 + ((s.ordnung != null ? s.ordnung : 5) - 5) * 0.01;
  for (const t of p.traits || []) q += TR_SPAR[t] || 0;
  if ((p.inc || 0) >= 4) q += 0.14; if ((p.age || 30) > 45) q += 0.04; if (c && c.kinder) q -= 0.05; if (p.ziel === 'haus' || p.ziel === 'laden') q += 0.06;
  if (root.ZL) q += root.ZL.sparPlus(p);   // 32-ZIEL: Haus fürs Alter ab 50 (+8 %)
  if (root.WG) q += root.WG.sparPlus(p);   /* LW3-1: Antrieb – arm + fleißig spart mehr, reich + bequem gibt mehr aus */
  if (!root.SCHULD_AUS && (p.geld || 0) < 0 && (p.job || p.pacht) && !istKind(p)) return Math.max(Math.max(P.sparMin, Math.min(P.sparMax, q)), Math.max(P.schuldMin, Math.min(P.schuldMax, P.schuldQ + q - P.sparBasis)));   /* LW3-9: Schulden mit Arbeit – ein Teil des Überschusses tilgt (Konsum war fast nur der stille Rest-Konsum, kaum Ladenkäufe) */
  return Math.max(P.sparMin, Math.min(P.sparMax, q)); }

// ---------- Fixkosten ----------
function fixkosten(p, c) {
  c = c || {}; if (istKind(p)) return { miete: 0, essen: 0, grund: 0, sum: 0 };
  const miete = (c.miete || 0) * P.kMiete * (c.sozial ? P.sozialF : 1) * (1 + ((c.grundsteuer != null ? c.grundsteuer : 10) - 10) / 40);
  const essen = P.essen + P.essenKind * (c.kinder || 0) / Math.max(1, c.erwachsene || 1);
  const grund = P.grund + P.grundLohn * (c.lohn || 0);
  return { miete, essen, grund, sum: miete + essen + grund }; }

// ---------- Vermögen und Klasse ----------
const vermoegen = p => (p.geld || 0) + 0.5 * ((p.wohl && p.wohl.wv) || 0);
function klasseRoh(v) { let k = KLASSEN[0]; for (const x of KLASSEN) if (v >= x.ab) k = x; return k.id; }
function klasse(p) {   // mit Puffer: bleibt in der alten Klasse, solange der Wert weniger als 3 % über/unter die Grenze rutscht
  const v = vermoegen(p), roh = klasseRoh(v), w = p.wohl, last = w && w.k;
  if (!last || last === roh || RANG[last] == null) { if (w) w.k = roh; return roh; }
  const grenze = RANG[roh] > RANG[last] ? KLASSEN[RANG[roh]].ab : KLASSEN[RANG[last]].ab;
  if (Math.abs(v - grenze) <= Math.abs(grenze) * HYST) { if (Math.abs(RANG[roh] - RANG[last]) < 2) return last;
    const nah = KLASSEN[RANG[roh] + (RANG[roh] > RANG[last] ? -1 : 1)].id; w.k = nah; return nah; }   // PRUEFUNG: Sprung über 2 Klassen (Erbschaft) blieb sonst in der alten Klasse hängen
  w.k = roh; return roh; }
const wealthOf = p => (p && p.wohl ? klasse(p) : klasseRoh(vermoegen(p || {})));   // Ersatz für SIM.wealthOf
const rang = id => RANG[id] != null ? RANG[id] : 2;
const grenzen = () => ({ knapp: 500, normal: 2000, wohlhabend: 7000, reich: 20000, liste: KLASSEN.map(k => ({ id: k.id, ab: k.ab, col: k.col })) });

// ---------- Ereignisse (selten, nie Unterbrechung: nur Neuigkeiten-Stapel / Akte-Gedächtnis) ----------
// Jedes Ereignis: chance pro Spieltag, wann(p, c, k) Bedingung, tun(p, c, rng) → Betrag (+/−) und optional Sachwert
const EREIGNIS = [
  { id: 'erbschaft', ch: 0.0006, wann: (p) => (p.age || 30) >= 30 && p.role !== 'schueler', tun: (p, c, r) => ({ g: Math.round((2500 + Math.pow(r(), 2.2) * 26000) / 50) * 50 }) },
  { id: 'befoerderung', ch: 0.006, wann: (p) => p.job && p.role === 'erwachsen' && ((p.stats && p.stats.fleiss) || 5) >= 6 && ((p.wohl && p.wohl.bef) || 0) < P.befMax && ((p.wohl && p.wohl.jt) || 0) >= 8, tun: (p) => { p.wohl.bef = (p.wohl.bef || 0) + 1; return { g: 0 }; } },
  { id: 'reparatur', ch: 0.012, wann: (p) => p.role !== 'schueler', tun: (p, c, r) => ({ g: -Math.round(120 + r() * 480) }) },
  { id: 'anschaffung', ch: 0.02, wann: (p, c, k) => rang(k) >= 2 && p.role !== 'schueler', tun: (p, c, r) => { const g = Math.round(300 + r() * 900); return { g: -g, wv: g * 0.6, laden: 'moebelhaus' }; } },   // Fernseher, Videorekorder, Sofa
  { id: 'urlaub', ch: 0.018, wann: (p, c, k) => rang(k) >= 3 && p.role !== 'schueler', tun: (p, c, r) => ({ g: -Math.round(600 + r() * 1400), laune: 2 }) },
  { id: 'auto', ch: 0.03, wann: (p, c, k) => !p.auto && !(p.wohl && p.wohl.autoK != null) && p.role === 'erwachsen' && rang(k) >= 1 && (p.geld || 0) >= AUTO_PREIS[0] * 1.3, tun: (p, c, r) => {
    const want = (p.inc || 0) >= 4 || rang(klasse(p)) >= 4 ? 2 : rang(klasse(p)) >= 3 ? 1 : 0; let k = want; while (k > 0 && (p.geld || 0) < AUTO_PREIS[k] * 1.3) k--;
    p.wohl.autoK = k; return { g: -AUTO_PREIS[k], wv: AUTO_PREIS[k] * 0.8, laden: 'autohaendler', autoK: k }; } },   // im Spiel: nur wenn es keinen Autohändler gibt (sonst kauft sim.js dort)
  { id: 'boot', ch: 0.012, wann: (p, c, k) => rang(k) >= 3 && !(p.wohl && p.wohl.boot) && (p.geld || 0) >= 14000 && (c.see || (p.interests || []).some(i => i === 'natur' || i === 'sport' || i === 'angeln')), tun: (p, c, r) => { const g = Math.round(6000 + r() * 5000); p.wohl.boot = 1; return { g: -g, wv: g * 0.7, laune: 2 }; } },
  { id: 'lotto', ch: 0.00005, wann: (p) => (p.age || 0) >= 18, tun: () => ({ g: 10000 }) }
];
const EREIGNIS_ID = {}; for (const e of EREIGNIS) EREIGNIS_ID[e.id] = e;

// ---------- Wünsche aus dem Wohlstand (Rückwirkung auf Stadt) ----------
function wunsch(p) {
  const k = wealthOf(p);
  if (istKind(p)) return null;
  if (k === 'reich') return (p.traits || []).some(t => t === 'draufgaenger' || t === 'abenteuerlustig' || t === 'pflichtbewusst') || p.ziel === 'laden' ? 'gruenden' : (p.wohl && p.wohl.boot) ? 'villa' : 'boot';
  if (k === 'wohlhabend') return (p.wohl && p.wohl.autoK != null) || p.auto ? 'haus' : 'auto';
  if (k === 'normal') return 'auto';
  if (k === 'knapp') return p.job ? 'lohn' : 'job';
  return p.job ? 'guenstig' : 'job'; }
// Punkt 28: Wer darf einen NPC-Bauantrag für ein NEUES Gebäude stellen? (Preis wie Spieler, max. 1/Woche regelt sim.js)
const kannBauen = (p, kosten) => p.role === 'erwachsen' && !p.main && rang(wealthOf(p)) >= 3 && (p.geld || 0) >= kosten * 1.1;
const kannGruenden = (p, anteil) => p.role === 'erwachsen' && !p.main && rang(wealthOf(p)) >= 2 && (p.geld || 0) >= anteil * 1.2;

// ---------- Tagesabrechnung eines Bewohners ----------
// c: { stufe, jobCat, jobT, jobLv, gearbeitet, miete (alter rentOf-Wert), grundsteuer, kinder, erwachsene, bank (Tagessatz dep oder 0), see, rng, ereignisse (true/false) }
// Rückgabe: { lohn, steuer, stadtSteuer, fix, konsum, spar, zins, ev:[{id,g}] }. Geld im Laden (sim.js) wird über ausgabe() gebucht und zählt als Konsum.
function wohlOf(p) { return p.wohl || (p.wohl = { jt: 0, bef: 0, wv: 0, aus: 0, k: null, top: null }); }
function tag(p, c) {
  c = c || {}; const w = wohlOf(p), r = c.rng || Math.random, g0 = p.geld || 0;   /* LW3-8: g0 für den sanften Boden */
  if ((p.job || 0) !== (w.jobAlt || 0)) { if (w.jobAlt) w.jt = 0; w.jobAlt = p.job || 0; }   // neuer Job → Erfahrung beginnt neu (Beförderung bleibt)
  if (p.job && c.gearbeitet !== false) w.jt = (w.jt || 0) + 1;
  const lohn = lohnOf(p, c), steuer = lohn * P.steuer, fx = fixkosten(p, Object.assign({}, c, { lohn }));
  const kg = root.WG && lohn > 0 ? root.WG.kostgeld(p, lohn - steuer) : 0;   /* LW3-1: Kostgeld an den Haushalt */
  const netto = lohn - steuer - fx.sum - kg, q = sparquote(p, c);
  const budget = Math.max(0, netto * (1 - q)), schon = w.aus || 0, rest = Math.max(0, budget - schon);
  const stil = Math.max(0, (p.geld || 0) - P.lebensFrei - Math.max((p.inc || 0) >= 4 || c.unternehmer ? P.lebensFreiReich : 0, w.fr || 0)) * P.lebensstil;   // wer viel hat, lebt auch besser (Endlos-Bremse)
  p.geld = (p.geld || 0) + lohn - steuer - fx.sum - kg /* LW3-1 */ - rest - stil; w.aus = 0;
  if (root.WIRT && c.ereignisse !== false) p.geld += root.WIRT.gelegenheit(p, r);   /* 32-WIRT: Gelegenheitsjob für Fleißige ohne Arbeit */
  let zins = 0; if (c.bank && p.geld > 0) { zins = p.geld * c.bank * P.zinsF; p.geld += zins; }
  w.wv = (w.wv || 0) * (1 - P.wvVerfall);
  const ev = [];
  if (c.ereignisse !== false && !istKind(p)) { const k = klasse(p);
    for (const e of EREIGNIS) { if (c.ohne && c.ohne[e.id]) continue; if (e.id === 'befoerderung' && root.LB && root.LB.an && root.LB.an()) continue;   /* LW3-3: befördert wird nach Punkten (laufbahn.js) */ if (r() >= e.ch || !e.wann(p, c, k)) continue; const o = e.tun(p, c, r) || {}; p.geld += o.g || 0; if (o.wv) w.wv += o.wv; ev.push(Object.assign({ id: e.id }, o)); break; } }
  if (p.geld < BODEN) p.geld = BODEN;
  /* LW3-8: sanfter Boden (WP.HAERTE geld_stuetze) – 48 Tage an der Untergrenze → Gemeindedienst (Tagelohn vom Land, kostet die Stadtkasse nichts): deckt die Fixkosten, tilgt langsam, ab 0 G kein Gewinn */
  if (!istKind(p)) { const H = root.WP && root.WP.h, ab = H ? H('geld_stuetze') : null; if (!ab) w.bt = 0; else {
    if (p.geld <= BODEN + 60) w.bt = (w.bt || 0) + 1; else if (p.geld > BODEN + 400 && !w.stz) w.bt = 0;
    const deckt = lohn - steuer - kg >= fx.sum; if (w.stz && (p.job || p.pacht) && deckt && p.geld >= 0) { w.stz = 0; w.bt = 0; delete w.stzL; } else if (!w.stz && w.bt >= ab && (!(p.job || p.pacht) || !deckt)) { w.stz = 1; if (root.WP.stuetzeNeu) try { root.WP.stuetzeNeu(p); } catch (e) { /* egal */ } }
    if (w.stz) { const tl = H('geld_stuetzeTilg') || 0, v = w.stzL != null ? w.stzL : g0, ziel = v < 0 ? Math.min(0, Math.max(v, BODEN) + tl) : v, g = Math.min(Math.max(0, ziel - p.geld), fx.sum + kg + tl + 40); if (g > 0) { p.geld += g; w.stzG = (w.stzG || 0) + g; } w.stzL = p.geld; } } }   /* stzL = Stand nach dem letzten Tag: auch Einkäufe dazwischen zählen */
  w.k = w.k || klasseRoh(vermoegen(p)); const kl = klasse(p); p.wealth = kl;
  let aufstieg = null; if (w.top == null) w.top = RANG[kl]; else if (RANG[kl] > w.top) { w.top = RANG[kl]; if (!istKind(p)) aufstieg = kl; }   // PRUEFUNG: erstes Erreichen einer höheren Klasse (für Neuigkeiten „… ist jetzt reich“), nie doppelt
  const out = { lohn, steuer, stadtSteuer: steuer * P.stadtAnteil, fix: fx.sum, miete: fx.miete, konsum: schon + rest + stil, spar: netto - (schon + rest + stil), zins, ev, klasse: kl, aufstieg };
  if (c.S) sammeln(c.S, p, out);
  return out; }
function ausgabe(p, g) { const w = wohlOf(p); w.aus = (w.aus || 0) + Math.max(0, g); }   // Ladenkauf (sim.js visit): Betrag schon von p.geld abgezogen
const ladenPreis = altPay => altPay * 3;
const betrag = altG => altG * 10;   // kleine Belohnungen/Trinkgelder aus alten Texten (stadtleben-katalog, story-k2): alt +5 G → 50 G        // sim.js:714 pay (alt ~2–10 G) → neuer Ladenpreis (6–30 G); Stadt bekommt weiter ihren Betriebsgewinn wie bisher

// ---------- Stadt: Rückwirkung (Tages-Summen, geglättet) ----------
function sammeln(S, p, o) { const W = S.wohl || (S.wohl = { tag: -1, h: null, g: null }); const h = W.h || (W.h = { steuer: 0, konsum: 0, n: 0, ev: {} });
  h.steuer += o.stadtSteuer; if (!istKind(p)) { h.konsum += o.konsum; h.n++; } for (const e of o.ev) h.ev[e.id] = (h.ev[e.id] || 0) + 1; }
function stadtTagEnde(S) { const W = S.wohl || (S.wohl = {}); if (W.h) { W.g = W.h; W.h = null; } W.tag = S.day; return W.g; }
// Werte pro Spieltag für endDay (dort × f): Gemeindeanteil Lohnsteuer, Bankgewinn, Konsum-Faktor für Läden
function stadt(S, einlagen, bankSatz, bankK) {
  const g = (S.wohl && S.wohl.g) || null, avgK = g && g.n ? g.konsum / g.n : P.konsumRef;
  const konsumF = Math.max(P.konsumMin, Math.min(P.konsumMax, 1 + P.konsumK * (avgK / P.konsumRef - 1)));
  return { lohnSteuer: g ? g.steuer : 0, bankGewinn: Math.max(0, einlagen || 0) * (bankSatz || 0) * (bankK || 1) * P.bankMarge, konsumF, konsumAvg: avgK }; }
const lohnSteuerSchaetzung = (people, c) => people.reduce((s, p) => s + lohnOf(p, c(p)) * P.steuer * P.stadtAnteil, 0);   // vor dem ersten Tagesende

// ---------- Arm mit Ausweg (Haupt-Chat 22.12.: arm 4–7 %, aber nie Sackgasse) ----------
// hilfe(p, c) → null | { art: 'job' | 'sozialwohnung' | 'zuschuss', betrag } – sim.js macht daraus einen Hilfe-Antrag im Rathaus-Postfach (max. 1/Woche je Haushalt)
// job: arbeitslos → freie Stelle mit kurzer Wegzeit bevorzugen (work54) · sozialwohnung: Miete > 35 % des Einkommens → günstige Wohnung (c.sozial halbiert Miete)
// zuschuss: im Minus mit Kindern → einmalig aus der Stadtkasse (Spieler entscheidet; Ja = Laune/Ruf +, Nein = Laune −)
function hilfe(p, c) {
  c = c || {}; if (istKind(p) || p.main || wealthOf(p) !== 'arm') return null;
  if (p.role === 'erwachsen' && !p.job && !p.pacht) return { art: 'job', betrag: 0 };
  const l = lohnOf(p, Object.assign({}, c, { gearbeitet: true })), fx = fixkosten(p, Object.assign({}, c, { lohn: l }));
  if (!c.sozial && fx.miete > l * 0.35) return { art: 'sozialwohnung', betrag: 0 };
  if ((p.geld || 0) < 0 && (c.kinder || 0) > 0) return { art: 'zuschuss', betrag: Math.min(P.zuschussMax, Math.round(-(p.geld || 0) / 50) * 50 + 200) };
  return null; }

// ---------- Pflicht-Punkte aus PRUEFUNG.md als fertige Regeln für sim.js ----------
// (1) Ausbau-Antrag der Bewohner: erst ab 150 % Ersparnis, Bewohner zahlen höchstens 40 %, Rest Stadt/Förderung wie bisher
const antragOk = (geld, kosten) => (geld || 0) >= kosten * P.antragAb;
const antragAnteil = (geld, kosten) => Math.min(Math.max(0, geld || 0) * 0.9, kosten * P.antragMax);
// (2) Gründer-Anteil: Deckel 30 % statt 60 %
const gruenderAnteil = (geld, kosten, bankFound) => Math.round(Math.min(Math.max(0, geld || 0) * 0.8 + (bankFound ? kosten * 0.2 * bankFound : 0), kosten * P.gruenderMax) / 10) * 10;
// (3) helpPerson (+60 alt → echte G), zielPct (alte Skala), Quill-Brief (zeigt echte G)
const hilfeBetrag = altG => betrag(altG);
const zielGeld = p => alt(Math.max(0, p.geld || 0));
// ---------- Familie (work55): (a) Erbe ohne Erben gedeckelt, (b) Sachwerte werden mitvererbt, (c) Zufalls-Erbschaft seltener ----------
function erbe(tote, erben) {
  const g = Math.max(0, tote.geld || 0), wt = (tote.wohl && tote.wohl.wv) || 0; erben = (erben || []).filter(Boolean);
  tote.geld = Math.min(0, tote.geld || 0); if (tote.wohl) tote.wohl.wv = 0;
  if (!erben.length) { const stadt = Math.min(g, P.erbeStadtMax); return { stadt, verfallen: g - stadt, je: 0 }; }
  const je = g / erben.length; for (const e of erben) { e.geld = (e.geld || 0) + je; const w = wohlOf(e); w.wv = (w.wv || 0) + wt / erben.length; }
  return { stadt: 0, verfallen: 0, je }; }
// work54 (Wegzeit) – vorbereitet, noch NICHT eingebaut: Lohn-Gewicht einer Stelle 0…3 für die Jobwahl (Laden ≈ 1,5 · Arzt ≈ 2,8)
const wegLohn = (b, d) => Math.min(3, lohnOf({ role: 'erwachsen', job: 1, inc: 2 }, { jobT: b.t, jobCat: d && d.cat, jobLv: b.lv || 1 }) / P.lohnK / 45);
function mitFamilie(an) { EREIGNIS_ID.erbschaft.ch = an === false ? P.erbChOhneFam : P.erbChMitFam; return EREIGNIS_ID.erbschaft.ch; }

// ---------- Zuzug: Startkapital ----------
function startGeld(p, r) { r = r || Math.random; const inc = p.inc == null ? 2 : p.inc, a = p.age || 30;
  if (istKind(p) || a < 16) return Math.round(r() * 60);
  const z = (r() + r() + r() + r() - 2) * 1.73;   // ~Normal(0,1)
  const basis = inc >= 4 ? 13000 * Math.exp(0.45 * z) : inc >= 2 ? 2300 * Math.exp(0.85 * z) : 500 * Math.exp(0.6 * z);   // log-normal: wenige bringen viel mit
  const alter = (a < P.anfaengerBis ? P.anfaengerF : 1) * (1 + Math.max(0, Math.min(40, a - 22)) * 0.015);   // Ältere bringen etwas mehr mit, Berufsanfänger fast nichts
  return Math.round(basis * alter / 10) * 10; }

// ---------- Migration alter Spielstände ----------
// Einmalig (S.flags.wohl2). Konto alt → neu über MAP (monoton), Klasse bleibt gleich oder steigt (alt-arm 10 G → knapp).
function migrieren(S, altWealth) {
  S.flags = S.flags || {}; if (S.flags.wohl2) return { n: 0, schon: 1 };
  const altKl = altWealth || (g => g < 25 ? 'arm' : g < 160 ? 'normal' : g < 420 ? 'wohlhabend' : 'reich');
  const ALT_R = { arm: 0, normal: 2, wohlhabend: 3, reich: 4 }; let n = 0, verlust = 0;
  for (const p of S.people || []) { const vor = altKl(p.geld || 0); p.geld = Math.round(neu(p.geld || 0)); const w = wohlOf(p); w.k = null; w.jt = p.job ? 10 : 0;
    if (p.auto && w.autoK == null) { w.autoK = p.auto.k || 0; w.wv = AUTO_PREIS[w.autoK] * 0.5; }
    const nach = klasse(p); if (rang(nach) < ALT_R[vor]) verlust++; p.wealth = nach; w.top = rang(nach); n++;
    if (rang(nach) >= 3 && !((p.inc || 0) >= 4)) w.fr = Math.round(KLASSEN[rang(nach)].ab * 1.1 - P.lebensFrei); }   // PRUEFUNG: alte Wohlhabende/Reiche behalten ihre Klasse (eigene Freigrenze), sonst frisst der Lebensstil sie in ~30 Tagen auf
  for (const q of S.queue || []) for (const m of q.members || []) if (m && !m.wohl) { m.geld = Math.round(neu(m.geld || 0)); wohlOf(m); }   // PRUEFUNG: Wartende Zuzügler mit umrechnen
  for (const it of S.post || []) if (it.gruend && it.share != null && !it.done) it.share = Math.round(it.share);   // Gründer-Anteile sind schon echtes G – bleiben
  S.flags.wohl2 = 1; S.wohl = { tag: S.day || 0, h: null, g: null };
  return { n, verlust }; }

// ---------- Listen für Finder / Bank (Punkt 29: „Liste arm/reich und wo sie wohnen“) ----------
// people: S.people · wo(p) → { key, name } (Viertel oder Haus) · liefert je Ort Anzahl je Klasse, Ø Vermögen, reichste Person
function nachOrt(people, wo) { const m = new Map();
  for (const p of people) { if (istKind(p) || (p.age || 30) < 18) continue; const o = wo(p) || { key: '-', name: '' }; let e = m.get(o.key);
    if (!e) { e = { key: o.key, name: o.name, n: 0, sum: 0, cnt: { arm: 0, knapp: 0, normal: 0, wohlhabend: 0, reich: 0 }, top: null }; m.set(o.key, e); }
    const k = wealthOf(p); e.cnt[k]++; e.n++; e.sum += p.geld || 0; if (!e.top || (p.geld || 0) > (e.top.geld || 0)) e.top = p; }
  return [...m.values()].map(e => Object.assign(e, { avg: e.n ? e.sum / e.n : 0, wert: e.n ? (e.cnt.wohlhabend * 3 + e.cnt.reich * 4 + e.cnt.normal * 2 + e.cnt.knapp - 0) / e.n : 0 })).sort((a, b) => b.avg - a.avg); }
function zaehlen(people) { const c = { arm: 0, knapp: 0, normal: 0, wohlhabend: 0, reich: 0 }; let n = 0, sum = 0; for (const p of people) { if (istKind(p) || (p.age || 30) < 18) continue; c[wealthOf(p)]++; n++; sum += p.geld || 0; } return { cnt: c, n, sum, avg: n ? sum / n : 0 }; }

// ---------- Texte DE/EN (Schlüssel für i18n; sim.js/finder.js nehmen sie per WOHL.TXT, falls i18n sie nicht hat) ----------
const TXT = {
  de: { s_wl_arm: 'arm', s_wl_knapp: 'bescheiden', s_wl_normal: 'Mittelstand', s_wl_wohlhabend: 'wohlhabend', s_wl_reich: 'reich',
    wl_grenzen: 'Klassen: bescheiden ab {a} G · Mittelstand ab {b} G · wohlhabend ab {c} G · reich ab {d} G',
    wl_ort: 'Wo wohnen sie?', wl_ort_zeile: '{n} Erwachsene · Ø {g} G', wl_lohn: 'Lohn {g} G/Tag', wl_spar: 'spart {q} %', wl_sach: 'Sachwerte {g} G',
    wl_ev_erbschaft: '{n} hat geerbt: {g} G', wl_ev_befoerderung: '{n} wurde befördert', wl_ev_reparatur: '{n} musste etwas reparieren lassen ({g} G)',
    wl_ev_anschaffung: '{n} hat sich etwas Neues fürs Zuhause gekauft', wl_ev_urlaub: '{n} macht Urlaub am Meer', wl_ev_auto: '{n} hat ein Auto gekauft',
    wl_ev_boot: '{n} hat sich ein Boot gekauft', wl_ev_lotto: '{n} hat im Lotto gewonnen: {g} G',
    wl_w_gruenden: 'möchte eine eigene Firma gründen', wl_w_villa: 'träumt von einer Villa', wl_w_boot: 'träumt von einem Boot', wl_w_haus: 'möchte ein eigenes Haus',
    wl_w_auto: 'spart auf ein Auto', wl_w_lohn: 'hofft auf mehr Lohn', wl_w_job: 'sucht Arbeit', wl_w_guenstig: 'sucht eine günstigere Wohnung',
    wl_auf_knapp: '{n} kommt jetzt über die Runden', wl_auf_normal: '{n} gehört jetzt zum Mittelstand', /* WLTEXT */ wl_auf_wohlhabend: '{n} gilt jetzt als wohlhabend', wl_auf_reich: '{n} gehört jetzt zu den Reichen von Fogwick',
    wl_migr: 'Neue Wohlstands-Rechnung: Ersparnisse in echten G umgerechnet – niemand ist ärmer geworden.',
    wl_h_job: '{n} sucht Arbeit, am liebsten nicht weit von zu Hause.', wl_h_sozialwohnung: '{n} kann die Miete kaum zahlen und bittet um eine günstigere Wohnung.', wl_h_zuschuss: '{n} ist mit den Kindern ins Minus gerutscht und bittet um {g} G Unterstützung.',
    wl_h_ja: 'Helfen', wl_h_nein: 'Ablehnen', wl_h_titel: 'Bitte um Hilfe: {n}' },
  en: { s_wl_arm: 'poor', s_wl_knapp: 'modest', s_wl_normal: 'middle class', s_wl_wohlhabend: 'well-off', s_wl_reich: 'rich',
    wl_grenzen: 'Classes: modest from {a} G · middle class from {b} G · well-off from {c} G · rich from {d} G',
    wl_ort: 'Where do they live?', wl_ort_zeile: '{n} adults · avg {g} G', wl_lohn: 'Wage {g} G/day', wl_spar: 'saves {q} %', wl_sach: 'Belongings {g} G',
    wl_ev_erbschaft: '{n} received an inheritance: {g} G', wl_ev_befoerderung: '{n} got a promotion', wl_ev_reparatur: '{n} had to pay for a repair ({g} G)',
    wl_ev_anschaffung: '{n} bought something new for the home', wl_ev_urlaub: '{n} is on vacation at the beach', wl_ev_auto: '{n} bought a car',
    wl_ev_boot: '{n} bought a boat', wl_ev_lotto: '{n} won the lottery: {g} G',
    wl_w_gruenden: 'wants to start a business', wl_w_villa: 'dreams of a villa', wl_w_boot: 'dreams of a boat', wl_w_haus: 'wants a house of their own',
    wl_w_auto: 'is saving for a car', wl_w_lohn: 'hopes for a raise', wl_w_job: 'is looking for work', wl_w_guenstig: 'is looking for a cheaper place',
    wl_auf_knapp: '{n} is now getting by', wl_auf_normal: '{n} is now middle class', /* WLTEXT */ wl_auf_wohlhabend: '{n} is now well-off', wl_auf_reich: '{n} is now one of the richest people in Fogwick',
    wl_migr: 'New wealth system: savings converted to real G – nobody got poorer.',
    wl_h_job: '{n} is looking for work, ideally close to home.', wl_h_sozialwohnung: '{n} can barely pay the rent and asks for a cheaper place.', wl_h_zuschuss: '{n} has slipped into debt with the kids and is asking for {g} G of support.',
    wl_h_ja: 'Help', wl_h_nein: 'Decline', wl_h_titel: 'Request for help: {n}' }
};

// ---------- Spiel-Anbindung (work62): weitere Texte für Postfach, Glocke, Akte, Finder – gleiche Schlüssel DE/EN ----------
Object.assign(TXT.de, {
  wl_h_l2: 'Rosie meint: „Ein bisschen Hilfe jetzt erspart später viel Kummer, {name}.“', wl_h_news: 'Bitte um Hilfe im Rathaus: {n}',
  wl_h_no: 'Abgelehnt – {n} muss allein zurechtkommen.', wl_h_jobOk: '{n} hat Arbeit gefunden: {b}', wl_h_jobWait: 'Gerade ist keine Stelle frei – {n} bekommt die nächste.',
  wl_h_keine: 'Keine günstige Wohnung frei. Baue eine Siedlung oder einen Wohnwagenplatz.', wl_migrT: 'Neue Wohlstands-Rechnung',
  wl_bun_erbschaft: '{n} Erbschaften', wl_bun_lotto: '{n} Lottogewinne', wl_bun_boot: '{n} neue Boote', wl_bun_befoerderung: '{n} Beförderungen', wl_bun_auf: '{n} Bewohner aufgestiegen',
  s_m_wl_erbschaft: 'geerbt – kaum zu glauben', s_m_wl_lotto: 'im Lotto gewonnen!', s_m_wl_boot: 'ein Boot gekauft', s_m_wl_befoerderung: 'befördert worden',
  s_m_wl_reparatur: 'eine teure Reparatur', s_m_wl_anschaffung: 'etwas Schönes fürs Zuhause gekauft', s_m_wl_urlaub: 'Urlaub am Meer', s_m_wl_auto: 'ein Auto gekauft',
  s_m_wl_auf_knapp: 'kommt endlich über die Runden', s_m_wl_auf_normal: 'jetzt im Mittelstand', s_m_wl_auf_wohlhabend: 'endlich wohlhabend', s_m_wl_auf_reich: 'jetzt reich – wer hätte das gedacht',
  wl_hg_job: 'sucht Arbeit', wl_hg_sozialwohnung: 'Miete zu hoch', wl_hg_zuschuss: 'im Minus', wl_hg_sozial: 'günstige Wohnung',
  wl_a_klasse: 'Wohlstand', wl_a_lohn: 'Einkommen', wl_a_lohnV: '{g} G am Tag', wl_a_spar: 'Spart', wl_a_sparV: '{q} % vom Lohn', wl_a_miete: 'Miete (Anteil)', wl_a_mieteV: '{g} G am Tag',
  wl_a_besitz: 'Besitz', wl_a_auto0: 'Kleinwagen', wl_a_auto1: 'Mittelklasse-Auto', wl_a_auto2: 'Luxuswagen', wl_a_boot: 'Boot', wl_a_moebel: 'schöne Möbel', wl_a_traum: 'Traum',
  wl_bk_note: 'Das Ersparte gehört den Bewohnern. Die Stadt verdient nur an der Marge der Bank.',
  wl_k_hilfe: 'Braucht Hilfe: {w}', wl_h_erl_ja: 'geholfen', wl_h_erl_nein: 'abgelehnt', wl_h_erl_still: 'ohne Antwort', s_l_hilfe: 'Hilfe für Bewohner' });
Object.assign(TXT.en, {
  wl_h_l2: 'Rosie says: “A little help now saves a lot of grief later, {name}.”', wl_h_news: 'Request for help at the town hall: {n}',
  wl_h_no: 'Declined – {n} has to manage alone.', wl_h_jobOk: '{n} found work: {b}', wl_h_jobWait: 'No job free right now – {n} gets the next one.',
  wl_h_keine: 'No cheap housing free. Build a fourplex or a trailer park.', wl_migrT: 'New wealth system',
  wl_bun_erbschaft: '{n} inheritances', wl_bun_lotto: '{n} lottery wins', wl_bun_boot: '{n} new boats', wl_bun_befoerderung: '{n} promotions', wl_bun_auf: '{n} residents moved up',
  s_m_wl_erbschaft: 'inherited money – hard to believe', s_m_wl_lotto: 'won the lottery!', s_m_wl_boot: 'bought a boat', s_m_wl_befoerderung: 'got a promotion',
  s_m_wl_reparatur: 'an expensive repair', s_m_wl_anschaffung: 'bought something nice for the home', s_m_wl_urlaub: 'vacation at the beach', s_m_wl_auto: 'bought a car',
  s_m_wl_auf_knapp: 'finally getting by', s_m_wl_auf_normal: 'middle class now', s_m_wl_auf_wohlhabend: 'finally well-off', s_m_wl_auf_reich: 'rich now – who would have thought',
  wl_hg_job: 'looking for work', wl_hg_sozialwohnung: 'rent too high', wl_hg_zuschuss: 'in debt', wl_hg_sozial: 'cheap housing',
  wl_a_klasse: 'Wealth', wl_a_lohn: 'Income', wl_a_lohnV: '{g} G a day', wl_a_spar: 'Saves', wl_a_sparV: '{q} % of wages', wl_a_miete: 'Rent (share)', wl_a_mieteV: '{g} G a day',
  wl_a_besitz: 'Owns', wl_a_auto0: 'compact car', wl_a_auto1: 'family car', wl_a_auto2: 'luxury car', wl_a_boot: 'boat', wl_a_moebel: 'nice furniture', wl_a_traum: 'Dream',
  wl_bk_note: 'The savings belong to the residents. The town only earns the bank’s margin.',
  wl_k_hilfe: 'Needs help: {w}', wl_h_erl_ja: 'helped', wl_h_erl_nein: 'declined', wl_h_erl_still: 'no answer', s_l_hilfe: 'Help for residents' });
const WOHL = { istKind, KLASSEN, RANG, P, LOHN_CAT, LOHN_T, AUTO_PREIS, EREIGNIS, EREIGNIS_ID, TXT, BODEN, MAP,
  neu, alt, altG: p => alt(p.geld || 0), lohnOf, sparquote, fixkosten, vermoegen, klasse, klasseRoh, wealthOf, rang, grenzen,
  wunsch, kannBauen, kannGruenden, tag, ausgabe, ladenPreis, betrag, stadt, stadtTagEnde, lohnSteuerSchaetzung, startGeld, migrieren, nachOrt, zaehlen, wohlOf,
  hilfe, antragOk, antragAnteil, gruenderAnteil, hilfeBetrag, zielGeld, erbe, mitFamilie, wegLohn };
if (typeof module !== 'undefined' && module.exports) module.exports = WOHL; else root.WOHL = WOHL;
// Spiel: Texte in I18N eintragen (überschreibt alte Klassen-Namen „normal“ → „Mittelstand“)
if (root.I18N) for (const l of ['de', 'en']) if (root.I18N[l]) Object.assign(root.I18N[l], TXT[l]);
})(typeof window !== 'undefined' ? window : this);
