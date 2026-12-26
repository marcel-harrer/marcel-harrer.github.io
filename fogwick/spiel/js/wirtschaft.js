// Fogwick 1985 – Bewohner-Wirtschaft (Testbericht „Ergebnis Bewohner-Wirtschaft.md“, Konzept „Lebenswege 2.md“). Marker 32-WIRT. window.WIRT
// Ziel: Bewohner schaffen aus eigenem Willen Arbeit, steigen auf und können abstürzen – ohne den Spieler zu überrollen.
//  1) Bauanträge nach Bedarf (bauantrag.js): Abstand sinkt mit Stadtgröße und Arbeitslosigkeit (6 → höchstens alle 2 Tage), bei hoher
//     Arbeitslosigkeit Vorrang für Läden/Betriebe, Deckel „1 Laden je 40 Einwohner und Typ“ wird bis „1 je 16“ gelockert. Kapitel 1/Demo unverändert.
//  2) Ausbau-Anträge der Betriebe (sim.js antragDay) wieder an – nicht in Kapitel 1/Demo, gleiche Brief-Drossel (1 offener Brief, gleicher Abstand).
//  3) Ziel „Laden“ kann im Leben neu entstehen (nach Arbeitslosigkeit, nach langer Zeit im Laden-Job); Unternehmer-Zuzug 65 % → 35 %.
//  4) Abstürze abfangen: Gelegenheitsjobs für Fleißige ohne Arbeit, Fleiß-Zulage, mehr Beförderungen (wohlstand.js), Eigenheim nur mit Rücklage
//     (bauantrag.js), hohe Pacht kostet schwache Läden (sim.js pachtNot).
//  5) Hinweis-Brief „Viele suchen Arbeit“ (höchstens 1× je Spieljahr, nie in Kapitel 1, nur Postfach + Stapel-Zeile).
//  6) Jahrmarkt-Ferienjob (p.heimat32) → Wegzug junger Erwachsener seltener (familie.js moveOut).
//  7) Arbeitssuchende Familien zögern, in eine Stadt ohne Arbeit zu ziehen (weiche Bremse in sim.js newApplicant; nie Story, nie Unternehmer).
//  8) Wer ≥ 36 Tage ohne Arbeit im Minus steckt (kein eigenes Haus, niemand im Haushalt mit Arbeit), zieht der Arbeit hinterher – still, 1 Haushalt/Tag.
// Nie unterbrechen: nur Briefe ins Postfach + Stapel-Zeile. Nein kostet nichts (bauantrag.js/sim.js wie bisher).
// Spielstand: S.w32 = { v, hd (Tag letzter Hinweis-Brief), hn (Tage in Folge viel Arbeitslosigkeit), ad (Tag letzter Ausbau-Brief), ld, n {zaehler} }
//             p.w32 = { z0 (altes Ziel), zd (Tag Zielwechsel), gj (Gelegenheitsjob-Tage) } · b.w32c = geglättete Kundschaft (Pacht-Not).
// Alte Stände: alles wird still angelegt; nichts wird rückwirkend geändert. Messschalter: window.WIRT_AUS = true → altes Verhalten.
(function (root) {
'use strict';
const W = root, G = () => W.G, S = () => W.G && W.G.S, SIM = () => W.SIM, PE = () => W.PEOPLE;
const CFG = {
  abstand: 6, abstandMin: 2, abstandMin1: 400, popSchritt: 150, jeEinw: 25, jobF: 2.5, alAb: 0.25, alF: 8, chance: 0.55, chanceMax: 0.95,
  ladenJe: 40, ladenJeMin: 16, ladenBonus: 4,
  zielTage: 12, zielJobTage: 24, zielCh: 0.006, zielAlter: [21, 56], rollen: 80,
  quote: 0.35, quoteAlt: 0.65,
  zzAb: 0.35, zzF: 1.5, zzMax: 0.5, zzPop: 60,
  wegTage: 36, wegCh: 0.01, wegPop: 60, wegAlter: 58,
  hinweisAl: 0.35, hinweisTage: 3, hinweisPop: 40,
  gjFleiss: 6, gjCh: 0.12, gjChF: 0.05, gjLohn: 0.5, zulageF: 0.02, befMax: 4, befCh: 0.009, befFleiss: 5,
  rueckTage: 12, rueckMin: 1500, pachtSchwach: 2.5, pachtMin: 3, heimatF: 0.3
};
const aus = () => !!W.WIRT_AUS;
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const day = () => (S() ? S().day | 0 : 0);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const kapitel = () => { const s = S(); return +(s && s.flags && s.flags.kapitel) || 1; };
const k1 = () => kapitel() <= 1 || !!(W.DEMO && W.DEMO.on);
const ws = () => { const s = S(); if (!s) return null; const o = s.w32 || (s.w32 = { v: 1, hd: -999, hn: 0, ad: -99, ld: -1, n: {} }); if (!o.n) o.n = {}; return o; };
const zaehl = (k, v) => { const o = ws(); if (o) o.n[k] = (o.n[k] || 0) + (v || 1); };
const pw = p => p.w32 || (p.w32 = {});
const story = p => !!(p && (p.main || p.key));
const md = () => (G() && G().MONTH_DAYS) || 4;

// ---------- Arbeitslosigkeit (je Spieltag gecacht; gleiche Zählung wie der Test-Bot: Erwachsene ohne Stelle und ohne Pacht) ----------
let alC = { d: -1, n: 0, er: 0, al: 0, frei: 0 };
function lage() {
  const s = S(); if (!s || !s.people) return alC; const d = day(); if (alC.d === d && alC.n === s.people.length) return alC;
  let er = 0, al = 0; for (const p of s.people) { if (p.role !== 'erwachsen' || p.main) continue; er++; if (!p.job && !p.pacht && !p.stu) al++; }
  let frei = 0; for (const b of s.b) { const db = safe(() => SIM().DB(b), null); if (!db || !db.jobs || b.closed) continue; if (b.betrieb === 'leer') { frei += 1 + db.jobs; continue; } frei += Math.max(0, db.jobs - (b.staff || 0)); }
  alC = { d, n: s.people.length, er, al: er ? al / er : 0, ohne: al, frei }; return alC; }
const al = () => (aus() ? 0 : lage().al);
const druck = () => clamp((al() - CFG.alAb) / (1 - CFG.alAb), 0, 1);   // 0 = genug Arbeit … 1 = fast niemand hat Arbeit

// ---------- 1) Bauanträge nach Bedarf (bauantrag.js) ----------
function abstand() {   // Tage zwischen zwei Bewohner-Briefen (Bauantrag + Ausbau-Antrag gemeinsam)
  if (aus()) return CFG.abstand; const s = S(), pop = s ? s.people.length : 0;
  const alt = Math.max(pop >= CFG.abstandMin1 && druck() >= 0.5 ? 1 : CFG.abstandMin, Math.round(CFG.abstand - pop / CFG.popSchritt - druck() * CFG.alF * 0.5));
  const ziel = pop >= 60 ? Math.floor(CFG.jeEinw * md() * 12 / pop * 0.6 / (1 + druck())) : CFG.abstand;   /* 32-WIRT2: Ziel ≥ 1 Antrag je 25 Einwohner und Jahr */
  return clamp(Math.min(alt, ziel), 1, CFG.abstand); }   // großer Ort + viele ohne Arbeit: bis täglich (nur 1 offener Brief – wer nicht antwortet, bekommt keinen neuen)
const chance = () => (aus() ? CFG.chance : CFG.chance + (CFG.chanceMax - CFG.chance) * druck());
const ladenJe = () => (aus() ? CFG.ladenJe : Math.round(CFG.ladenJe - (CFG.ladenJe - CFG.ladenJeMin) * clamp((al() - 0.2) / 0.4, 0, 1)));
function ladenBonus(art, eng) {   // Punkt-Bonus in kandidat(): Läden/Betriebe vor Eigenheimen, wenn viele Arbeit suchen
  if (aus()) return 0; const dr = druck(); if (!dr) return 0;
  if (art === 'laden' || art === 'pacht' || art === 'invest') return CFG.ladenBonus * dr; if (art === 'haus' && !eng) return -1.5 * dr; return 0; }
function willLaden(p) {   // auch ohne Ziel „Laden“: Mutige/Fleißige denken bei hoher Arbeitslosigkeit an einen eigenen Laden
  if (aus() || !p || story(p) || druck() < 0.15) return false; const a = p.age || 0, s = p.stats || {}; if (a < 22 || a > 60) return false;
  const dr = W.ZL ? safe(() => W.ZL.drang(p), 4) : (s.fleiss || 5) * 0.6; return dr >= 5.5 || ((s.fleiss || 0) >= 7 && (s.mut || 0) >= 5); }
// Eigenheim nur mit Rücklage: nach dem Eigenanteil sollen noch ~3 Monatslöhne übrig sein (verhindert „reich → Eigenheim → kein Einkommen → pleite“)
function rueckOk(p, eigen) {
  if (aus() || !p) return true; const Wo = W.WOHL; let lohn = 0;
  if (Wo) lohn = safe(() => Wo.lohnOf(p, Object.assign(SIM().wctx(p), { gearbeitet: true })), 0);
  const r = Math.max(CFG.rueckMin, lohn * CFG.rueckTage * (p.job || p.pacht ? 1 : 2));   // ohne Stelle: doppeltes Polster
  return (p.geld || 0) - (eigen || 0) >= r; }

// ---------- 2) Ausbau-Anträge (sim.js antragDay) ----------
function offeneBriefe() { const s = S(); return (s.post || []).some(x => !x.done && x.bau && !x.firma); }   // Ausbau-Briefe; Kauf-Briefe (ziel-leiter.js) haben eine eigene Drossel
function letzterBrief() { const B = S() && S().bauA; return Math.max(B ? B.last : -99, ws().ad); }
const jobBonus = d => (aus() || !d ? 0 : druck() * Math.max(0, (d.jobs || 1) - 1) * CFG.jobF);   // 32-WIRT2: idee() – Läden mit mehr Stellen zuerst
function ausbauOk() {
  if (aus() || k1()) return false; const BA = W.BAUANTRAG; if (BA && safe(() => BA.belegt(), true)) return false;
  if (offeneBriefe()) return false; { const B = S().bauA; if (B && B.last === day()) return false; } if (day() - ws().ad < Math.max(3, abstand() * 3)) return false;   /* 32-WIRT2: eigener Takt, nie am Tag eines Bauantrags */ if ((W.STORY && W.STORY.tutorial)) return false;
  return true; }
const ausbauGepostet = () => { ws().ad = day(); zaehl('ausbau'); };
const offenSperre = () => !aus() && offeneBriefe();   // bauantrag.js sperre: offener Ausbau-/Kauf-Brief zählt als „offen“

// ---------- 3) Ziele im Leben ändern + Unternehmer-Zuzug ----------
const quote = () => (aus() ? CFG.quoteAlt : CFG.quote);
function zielTag(p, n) {   // n = Personen je Tag / CFG.rollen (Besuchs-Abstand) – Chance je Besuch hochgerechnet
  if (p.role !== 'erwachsen' || story(p) || p.ziel === 'laden' || p.pacht || p.invest || p.stu) return;
  const a = p.age || 0; if (a < CFG.zielAlter[0] || a > CFG.zielAlter[1]) return; const s = p.stats || {}, w = p.wohl || {}, z = pw(p);
  if (z.zd != null && day() - z.zd < 48) return;
  if (p.zl && p.zl.kw != null && day() - p.zl.kw < 96) return;   /* LW3-4: hat gerade vom Plan „Pacht“ auf den Karriere-Weg gewechselt */
  const oa = (p.zl && p.zl.oa) || 0, jb = safe(() => SIM().bOf(p.job), null), ladenJob = jb && safe(() => SIM().DB(jb).lease, false);
  let f = 0; if (!p.job && oa >= CFG.zielTage) f = 1;   // „jetzt mach ich mich selbstständig“
  else if (ladenJob && (w.jt || 0) >= CFG.zielJobTage) f = 0.8;   // kennt den Laden von innen
  if (!f) return; const ch = CFG.zielCh * f * (0.4 + (s.fleiss || 5) / 10 + (s.mut || 5) / 12) * (p.traits && p.traits.includes('gewohnheitstier') ? 0.4 : 1) * Math.max(1, n);
  if (Math.random() >= ch) return;
  if (z.z0 == null) z.z0 = p.ziel || ''; z.zd = day(); p.ziel = 'laden'; delete p.zielOk; zaehl('zielLaden');
  safe(() => SIM().bubble(p, 'idee', true)); }

// ---------- 7) weiche Zuzug-Bremse: wer Arbeit sucht, zögert bei hoher Arbeitslosigkeit ----------
function zuzugNein(members, wish) {
  if (aus() || !members || !members.length) return false; const s = S(); if (!s || s.people.length < CFG.zzPop || k1()) return false;
  if (members.some(m => m.main || m.invest || m.wantLease) || wish === 'laden' || wish === 'laeden' && members[0].invest) return false;
  const such = members.filter(m => m.role === 'erwachsen').length; if (!such) return false;   // Rentner-Paare, Studenten: keine Arbeitssuche
  const L = lage(); if (L.frei >= such * 2) return false;
  const p = clamp((L.al - CFG.zzAb) * CFG.zzF, 0, CFG.zzMax); if (Math.random() >= p) return false; zaehl('zuzugNein'); return true; }

// ---------- 4) Wohlstand: Gelegenheitsjobs, Fleiß-Zulage, Beförderungen ----------
function lohnF(p) { if (aus() || !p || (!p.job && !p.pacht)) return 1; const f = (p.stats && p.stats.fleiss) || 5; return 1 + CFG.zulageF * Math.max(0, f - 5); }   // Fleiß 10 = +10 %
function gelegenheit(p, r) {   // Tagelohn für Fleißige ohne Arbeit (Aushilfe, Ernte, Umzugshilfe) – kein Arbeitsplatz, nur Geld
  if (aus() || !p || p.job || p.pacht || p.role !== 'erwachsen' || p.stu || story(p)) return 0; const f = (p.stats && p.stats.fleiss) || 5, anf = (p.age || 0) >= 18 && (p.age || 0) <= 22; if (f < CFG.gjFleiss && !anf) return 0;   /* 32-LEBFIX: Berufsanfänger bekommen Tagelohn auch ohne hohen Fleiß */
  if ((r || Math.random)() >= CFG.gjCh + CFG.gjChF * Math.max(0, f - CFG.gjFleiss)) return 0;
  const Wo = W.WOHL; if (!Wo) return 0; const g = (Wo.LOHN_CAT.shops || 64) * CFG.gjLohn * Wo.P.lohnK * (0.8 + f / 25); const z = pw(p); z.gj = (z.gj || 0) + 1; return g; }
function wohlAnpassen() {   // Beförderung: bis 4 Stufen, etwas häufiger, ab Fleiß 5 (Erfahrung ≥ 8 Tage wie bisher)
  const Wo = W.WOHL; if (!Wo || Wo._w32) return; Wo._w32 = 1; const E = Wo.EREIGNIS_ID && Wo.EREIGNIS_ID.befoerderung; if (!E) return; const P = Wo.P, ch0 = E.ch, max0 = P.befMax, w0 = E.wann;
  Object.defineProperty(E, 'ch', { get: () => (aus() ? ch0 : CFG.befCh), set() { }, configurable: true });
  E.wann = function (p, c, k) { if (aus()) return w0.call(this, p, c, k); return !!(p.job && p.role === 'erwachsen' && ((p.stats && p.stats.fleiss) || 5) >= CFG.befFleiss && ((p.wohl && p.wohl.bef) || 0) < CFG.befMax && ((p.wohl && p.wohl.jt) || 0) >= 8); };
  Object.defineProperty(P, 'befMax', { get: () => (aus() ? max0 : CFG.befMax), set() { }, configurable: true }); }

// ---------- 4) Pacht spürbar: hohe Pacht + schwache Kundschaft = Pacht-Not (sim.js pachtNot) ----------
function pachtSchwach(b) {
  if (aus() || !b) return false; const db = safe(() => SIM().DB(b), {}) || {}, c = b.custY || 0;
  b.w32c = b.w32c == null ? c : b.w32c * 0.8 + c * 0.2;   // geglättet (ca. 5 Tage)
  if (b.built != null && day() - b.built < 8) return false;   // neue Läden bekommen Anlaufzeit
  return b.w32c < Math.max(CFG.pachtMin, CFG.pachtSchwach * (db.jobs || 1)); }

// ---------- 4b) Absturz sichtbar, aber warm: wer lange ohne Arbeit im Minus steckt, zieht der Arbeit hinterher (still, ohne Ansehen-Verlust) ----------
const ORTE = ['Millbrook', 'Harlow Falls', 'Pine Ridge', 'Cedar Bend', 'Ashford'];
const TW = { de: '{n} zieht nach {o} – dort gibt es Arbeit.', en: '{n} is moving to {o} – there is work there.' };
function hhVon(p) { const s = S(); if (!p.home) return [p]; return s.people.filter(o => o.home === p.home && (o.unit || 0) === (p.unit || 0) && (o.hh === p.hh || o === p)); }
function wegTag() {
  const s = S(); if (k1() || s.people.length < CFG.wegPop || lage().al < CFG.zzAb) return; const host = W.SCHULEN_DEF && W.SCHULEN_DEF.host; if (!host || !host.leaveTown) return;
  for (const p of s.people) { if (p.role !== 'erwachsen' || story(p) || p.job || p.pacht || p.stu || p.invest || (p.age || 0) > CFG.wegAlter || (p.geld || 0) >= 0) continue;
    const oa = (p.zl && p.zl.oa) || 0; if (oa < CFG.wegTage || Math.random() >= CFG.wegCh) continue;
    const hh = hhVon(p); if (hh.some(o => story(o) || o.job || o.pacht || o.stu || o.invest || s.b.some(b => b.eigen === o.id))) continue;   // wer Arbeit, einen Laden oder ein eigenes Haus hat, bleibt
    const o = ORTE[(p.id || 0) % ORTE.length], nm = safe(() => (hh.length > 1 ? W.t('s_fam', { n: p.last }) : PE().name(p)), p.first);
    if (!safe(() => { host.leaveTown(hh, 'arbeit', true); return true; }, false)) return; zaehl('weg'); zaehl('wegP', hh.length);
    safe(() => W.NEWS && W.NEWS.add({ k: 'w32w' + p.id, cat: 'lage', ic: 'haus', col: 'blau', t: { de: TW.de.replace('{n}', nm).replace('{o}', o), en: TW.en.replace('{n}', nm).replace('{o}', o) } }));
    return; } }   // höchstens 1 Haushalt je Tag

// ---------- 6) Jahrmarkt-Heimat ----------
const heimatF = p => (!aus() && p && p.heimat32 ? CFG.heimatF : 1);

// ---------- 5) Hinweis-Brief „Viele suchen Arbeit“ ----------
const L2 = (de, en) => ({ de, en });
const T = {
  titel: L2('Viele suchen Arbeit', 'Lots of folks need work'),
  l1: L2('{name}, im Rathaus fragen gerade viele nach Arbeit – {n} von {m} Erwachsenen haben keine Stelle.', '{name}, lots of folks have been asking at the town hall about work – {n} of {m} adults have no job.'),
  l2: L2('Jeder Laden und jeder Betrieb bringt Stellen. Wer Arbeit hat, kann sparen – und vielleicht eines Tages selbst etwas eröffnen.', 'Every shop and business brings jobs. People with work can save up – and maybe open something of their own one day.'),
  l3: L2('Solange es wenig Arbeit gibt, überlegen es sich Familien zweimal, ob sie herziehen.', 'While work is scarce, families think twice about moving here.'),
  news: L2('Brief im Rathaus: Viele suchen Arbeit', 'Letter at the town hall: lots of folks need work')
};
const lang = () => (W.LANG === 'en' ? 'en' : 'de');
const tx = (o, v) => { const s = o[lang()] || o.de; return v ? s.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m)) : s; };
const pn = s => (W.pName ? W.pName(s) : String(s).split('{name}, ').join('').split('{name}').join(''));
function hinweis() {
  const o = ws(), s = S(), L = lage(); if (k1() || !s.b.some(b => b.t === 'rathaus' && !b.closed) || L.er < CFG.hinweisPop * 0.5 || s.people.length < CFG.hinweisPop) { o.hn = 0; return; }
  o.hn = L.al >= CFG.hinweisAl ? (o.hn || 0) + 1 : 0; if (o.hn < CFG.hinweisTage || day() - o.hd < md() * 12) return;
  if ((W.STORY && W.STORY.tutorial) || (s.flags && s.flags.arrival) || (s.post || []).some(x => x.kind === 'story' && !x.read && !x.done)) return;   // Kapitel-Briefe gehen vor
  const it = safe(() => G().post.add({ kind: 'info', w32: 1, who: 'Rosie Crane', key: 'rosi', title: tx(T.titel), lines: [pn(tx(T.l1, { n: L.ohne, m: L.er })), tx(T.l2), tx(T.l3)] }), null);
  if (!it) return; o.hd = day(); o.hn = 0; zaehl('hinweis');
  safe(() => W.NEWS && W.NEWS.add({ k: 'w32h' + day(), cat: 'antrag', ic: 'brief', col: 'gelb', t: { de: T.news.de, en: T.news.en } })); }

// ---------- Tagesdurchlauf (hängt an LW.tag, wie ziel-leiter.js) ----------
let cur = 0;
function tag() {
  const s = S(); if (!s || !s.people || aus()) return; const o = ws(), d = day(); if (o.ld === d) return; o.ld = d;
  const P2 = s.people, n = P2.length, k = Math.min(CFG.rollen, n), f = n / Math.max(1, k);
  for (let i = 0; i < k; i++) { const p = P2[(cur + i) % n]; try { zielTag(p, f); } catch (e) { console.warn('WIRT ziel', e); break; } }
  cur = (cur + k) % Math.max(1, n);
  try { hinweis(); } catch (e) { console.warn('WIRT hinweis', e); }
  try { wegTag(); } catch (e) { console.warn('WIRT weg', e); } }
function anbinden() {
  wohlAnpassen();
  const LW = W.LW; if (LW && LW.tag && !LW._w32) { const og = LW.tag; LW._w32 = 1; LW.tag = function () { const v = og.apply(this, arguments); try { tag(); } catch (e) { console.warn('WIRT tag', e); } return v; }; }
}
const tierMax = () => (!aus() && druck() >= 0.2 ? 1 : 0);   // 32-WIRT2: Bewohner dürfen bei Arbeitsmangel auch Stufe-1-Läden bauen (Café, Wirtshaus, Videothek …)
const WIRT = { CFG, T, jobBonus, tierMax, lage, al, druck, abstand, chance, ladenJe, ladenBonus, willLaden, rueckOk, ausbauOk, ausbauGepostet, offenSperre, quote, zuzugNein,
  lohnF, gelegenheit, pachtSchwach, heimatF, tag, hinweis, zaehler: () => Object.assign({ al: Math.round(lage().al * 1000) / 1000, abstand: abstand() }, (ws() || {}).n) };
root.WIRT = WIRT;
if (W.document) { anbinden(); setInterval(() => { try { anbinden(); } catch (e) { /* egal */ } }, 500); }
})(typeof window !== 'undefined' ? window : globalThis);
