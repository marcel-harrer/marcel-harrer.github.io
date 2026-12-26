// Fogwick 1985 – Lebenswege 2 „Jeder will mehr“ (Konzept: /home/claude/konzept/Lebenswege 2.md), Etappe 1 + 2. Marker 32-ZIEL. window.ZL
// Etappe 1: Drang + Glück (abgeleitet aus Werten/Seed, nichts Neues im Spielstand nötig), Beruf-/Privat-Sprosse, genau EIN Sparziel
//           (über p.wohl.fr – die Lebensstil-Bremse frisst das Ziel-Geld nicht, Deckel 60.000 G), Akte-Block „Nächster Schritt“,
//           Pacht für alle mit Schritt „Pacht“ (Haken in sim.js leaseDay), Einheimische 6 Tage Vorrang vor Zuzugs-Unternehmern (newApplicant),
//           p.inc höchstens ±2 beweglich (College +1, Firma Stufe 2 +1, 30 Tage ohne Arbeit −1 ab inc 3).
// Etappe 2: Ruhestand im eigenen Haus – Haus fürs Alter ab 50 (+8 % Sparquote), Kauf-Brief fürs Miethaus (oder leeres Haus kaufen + einziehen),
//           Bauantrag nur, wenn nichts zu kaufen ist (Haken bauantrag.js hausIdee, lebenswege.js eigenheim), Seniorenheim-Regel umgedreht
//           (sim.js seniorZug, familie.js Umzug im Alter): Besitzer bleiben – außer allein, 80+, sehr gesellig („will unter Leute“).
//           Villa als Bewohner-Ziel (vorhandene Villa per Bauantrag, Eigenanteil ≥ 60 %, höchstens 1 je 60 Einwohner).
// Nie unterbrechen: Briefe nur ins Postfach + Stapel-Zeile; höchstens 1 Leiter-Brief je 6 Tage, 1 offen, die ersten 12 Tage nach dem Update keiner.
// Nein kostet nichts (keine Laune, kein Ruf): gleiche Frage frühestens nach 20 Tagen, nach 2× Nein nie wieder.
// Spielstand: p.zl = { f0 (alte Freigrenze), zk/zg (Sparziel Art/Betrag), i0 (inc beim ersten Blick), ic {c,f,a}, oa (Tage ohne Arbeit) }
//             S.zl = { v, s (Start-Tag), bd (letzter Brief), cur, nein {pid: {n, nach}}, ld } · b.zlL = Tag, seit dem ein Laden leer steht.
// Alte Stände: alles wird beim ersten Blick still angelegt; niemand verliert etwas (Freigrenze nur nach oben, alte bleibt in f0).
(function (root) {
'use strict';
const W = root, G = () => W.G, S = () => W.G && W.G.S, SIM = () => W.SIM, PE = () => W.PEOPLE;
const CFG = {
  deckel: 60000, rollen: 60, ruhe: 12, vorrang: 6, takt: 6, wieder: 20, neinMax: 2, still: 20,
  alterHaus: 50, sparAlter: 0.08, incMax: 2, ohneArbeit: 30,
  pachtDrang: 5, pachtTage: 24, pachtWarte: 24 /* 32-LEBFIX */, pachtBau: 40, pachtPause: 96 /* LW3-4: nach 40 Tagen Bauantrag oder Karriere-Weg */, kaufDrang: 5, firmaDrang: 6,
  villaPop: 200, villaJe: 60, villaEigen: 0.6, villaAlter: 30, villaDrang: 7, villaVerm: 7000,
  heimAlter: 80, heimGesellig: 7, popFremd: 40
};
const KAUF_T = ['wohnwagen', 'huette', 'bungalow', 'reihenhaus'];   // Stadt-Häuser, die ein Haushalt kaufen darf (Rang = Reihenfolge)
const P0_T = ['wohnwagen', 'studentenheim', 'seniorenheim', 'motel', 'hotel'];
const TRD = { abenteuerlustig: 1, draufgaenger: 1, pflichtbewusst: 0.5, gewohnheitstier: -1.5, angsthase: -1, gelassen: -0.5, eigenbroetler: -0.5 };

// ---------- Texte DE / EN ----------
const L = (de, en) => ({ de, en });
const T = {
  kopf: L('Nächster Schritt', 'Next step'), beruf: L('Beruf', 'Work'), privat: L('Privat', 'Home'),
  b_arbeit: L('Arbeit finden', 'find work'), b_passend: L('Arbeit, die passt', 'a job that fits'), b_befoerdert: L('eine Beförderung', 'a promotion'),
  b_pacht: L('eigener Laden (Pacht)', 'a shop of their own (lease)'), b_kauf: L('den Laden kaufen', 'buy the shop'), b_firma: L('eine eigene Firma', 'a company of their own'),
  b_ausbau: L('den Betrieb ausbauen', 'grow the business'),
  b_bauen: L('einen eigenen Laden bauen (Bauantrag)', 'build a shop of their own (planning request)'), b_sparen: L('auf einen eigenen Laden sparen', 'save up for a shop of their own'),   /* 32-LEBFIX */
  p_wohnung: L('eine eigene Wohnung', 'a place of their own'), p_haus: L('ein eigenes Haus', 'a house of their own'), p_hausAlter: L('ein Haus fürs Alter', 'a house to grow old in'),
  p_hauskauf: L('das Haus kaufen, in dem sie wohnen', 'buy the house they live in'), p_villa: L('eine Villa', 'a villa'), p_ruhestand: L('Ruhestand im eigenen Haus – geschafft', 'retired in their own home – made it'),
  ruhig: L('Ist zufrieden, so wie es ist.', 'Content with life just as it is.'),
  spart: L('Spart auf: {z} – {a} von {b} G', 'Saving for: {z} – {a} of {b} G'),
  z_pacht: L('Pacht-Einlage', 'lease deposit'), z_bauen: L('Eigenanteil für den eigenen Laden', 'own share for the new shop'), z_sparen: L('eigener Laden', 'a shop of their own'),   /* 32-LEBFIX */
  z_kauf: L('Kaufpreis des Ladens', 'buying the shop'), z_firma: L('Firmen-Gründung', 'starting a company'),
  z_haus: L('eigenes Haus', 'a home of their own'), z_hausAlter: L('Haus fürs Alter', 'a house for old age'), z_hauskauf: L('Kauf des Hauses', 'buying the house'), z_villa: L('Villa', 'villa'),
  fehlt: L('Fehlt noch: {f}', 'Still needed: {f}'), f_geld: L('noch etwas Erspartes', 'a little more put by'), f_leer: L('ein freier Laden', 'an empty shop'),
  f_polster: L('ein Polster für schlechte Monate', 'a cushion for slow months'), f_platz: L('ein freies Haus oder ein Bauplatz', 'a free house or a building lot'), f_bald: L('nur noch ein wenig Geduld', 'only a little patience'),
  // Kauf-Brief
  tKauf: L('{n} möchte das Haus kaufen', '{n} would like to buy the house'), tKaufU: L('{n} möchte ein Haus kaufen', '{n} would like to buy a house'),
  // Erste Zeile je Ton (STIMME: s schüchtern, f forsch, t trocken); ohne Endung = warm, für alle anderen Töne. Auswahl: tv()
  l1: L('{name}, wir wohnen seit {j} hier ({b}), und es ist unser Zuhause geworden. Dürfen wir das Haus kaufen?', '{name}, we have lived here ({b}) for {j} now, and it has become home. May we buy the house?'),
  l1_s: L('{name}, ich hoffe, die Frage ist in Ordnung. Wir wohnen seit {j} hier ({b}) … dürften wir das Haus vielleicht kaufen?', '{name}, I hope it is all right to ask. We have lived here ({b}) for {j} now … might we buy the house?'),
  l1_f: L('{name}, ohne Umschweife: Seit {j} wohnen wir hier ({b}), und weg wollen wir nicht mehr. Verkauf uns das Haus!', '{name}, straight to it: we have lived here ({b}) for {j}, and we are not leaving. Sell us the house!'),
  l1_t: L('{name}, wir zahlen seit {j} Miete hier ({b}). Wir kennen jede knarrende Stufe. Dürfen wir sie kaufen – samt Haus?', '{name}, we have paid rent here ({b}) for {j}. We know every creaking stair. May we buy them – house included?'),
  l1u: L('{name}, da steht ein Haus leer, an dem wir ständig vorbeispazieren ({b}). Es wäre genau richtig für uns. Dürfen wir es kaufen und einziehen?', '{name}, there is an empty house we keep walking past ({b}). It would be just right for us. May we buy it and move in?'),
  l1u_s: L('{name}, entschuldige die Störung. Da steht ein Haus leer ({b}) … wir schauen es schon lange an. Dürften wir es kaufen und einziehen?', '{name}, sorry to bother you. There is an empty house ({b}) … we have been looking at it for a long time. Might we buy it and move in?'),
  l1u_f: L('{name}, das leere Haus ({b}) steht nur herum. Wir nehmen es! Sag Ja, und wir packen noch heute Abend.', '{name}, that empty house ({b}) is just standing around. We will take it! Say yes and we start packing tonight.'),
  l1u_t: L('{name}, da steht ein Haus leer ({b}). Bisher wohnt dort nur der Durchzug. Wir würden es kaufen und ihm Gesellschaft leisten.', '{name}, there is an empty house ({b}). So far only the draught lives there. We would buy it and keep the draught company.'),
  l1a: L('Hier wollen wir alt werden.', 'This is where we want to grow old.'),
  l1a_s: L('Wir würden hier … gern alt werden.', 'We would … like to grow old here.'),
  l1a_f: L('Hier werden wir alt, und damit basta!', 'We are growing old right here, and that is that!'),
  l1a_t: L('Wir wollen hier alt werden. Angefangen haben wir schon.', 'We plan to grow old here. We have already started.'),
  l2: L('Kaufpreis: {g} G – einmalig, für die Stadtkasse.', 'Price: {g} G – paid once, into the town coffers.'),
  l3: L('Für die Stadt: bisher {a} G Miete am Tag, danach {c} G Grundsteuer am Tag.', 'For the town: {a} G rent a day until now, {c} G property tax a day after.'),
  l3u: L('Für die Stadt: bisher nichts (es steht leer), danach {c} G Grundsteuer am Tag.', 'For the town: nothing until now (it stands empty), {c} G property tax a day after.'),
  j0: L('ein paar Monaten', 'a few months'), j1: L('einem Jahr', 'a year'), jn: L('{n} Jahren', '{n} years'), jw: L('einer ganzen Weile', 'quite a while'),
  ja: L('Verkaufen ({g} G)', 'Sell ({g} G)'), nein: L('Nein', 'No'), spaeter: L('Später', 'Later'),
  jaT: L('{n} hat das Haus gekauft ({b}) – ein Zuhause für immer.', '{n} bought the house ({b}) – a home for good.'),
  neinT: L('{n}: „Schon gut. Zuhause bleibt Zuhause.“', '{n}: “That is all right. Home is home, either way.”'),
  neinT_s: L('{n}: „Oh. Natürlich. Entschuldige die Frage.“', '{n}: “Oh. Of course. Sorry for asking.”'),
  neinT_f: L('{n}: „Na gut! Einen Versuch war es wert.“', '{n}: “Fine! It was worth a try.”'),
  neinT_t: L('{n}: „Notiert. Dann packe ich die Kisten wieder aus.“', '{n}: “Noted. I will unpack the boxes again.”'),
  weg: L('Das hat sich von selbst erledigt.', 'This one has sorted itself out.'), keinGeld: L('{n} ist gerade knapp bei Kasse – vielleicht später.', '{n} is a little short right now – maybe later.'),
  erlJa: L('verkauft', 'sold'), erlNein: L('abgelehnt', 'declined'), erlStill: L('ohne Antwort', 'no answer'), erlWeg: L('erledigt', 'settled'),
  news: L('Brief im Rathaus: {n} möchte ein Haus kaufen', 'Letter at the town hall: {n} would like to buy a house'),
  // Gründe im Bauantrag (bauantrag.js gruende)
  gAlter: L('für unsere alten Tage', 'for our later years'), gAlter_s: L('für später, wenn wir alt sind', 'for later, when we are old'), gAlter_f: L('für ein Alter mit Aussicht', 'for an old age with a view'), gAlter_t: L('für die Jahre, in denen Treppen frech werden', 'for the years when stairs start arguing back'),
  gVilla: L('wir haben lange darauf hingearbeitet', 'we have worked toward this for a long time'), gVilla_s: L('wir haben lange gespart und uns kaum getraut', 'we saved for a long time and hardly dared'), gVilla_f: L('wir haben es uns verdient', 'we have earned it'), gVilla_t: L('irgendwohin muss das Ersparte ja', 'the savings have to go somewhere'),
  // Villa: altes Haus an die Stadt
  villaAlt: L('{n} ist in die Villa gezogen – {b} gehört jetzt der Stadt.', '{n} moved into the villa – {b} now belongs to the town.')
};
const lang = () => (W.LANG === 'en' ? 'en' : 'de');
const tx = (o, v) => { const s = o ? o[lang()] || o.de : ''; return v ? String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m)) : s; };
const both = (o, v) => ({ de: String(o.de).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m)), en: String(o.en).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m)) });
const tv = (k, p) => { const t = p ? safe(() => W.STIMME && W.STIMME.ton(p), '') : ''; return (t && T[k + '_' + t]) || T[k]; };   // Ton-Variante (s/f/t), sonst die warme Grundfassung
const pn = s => (W.pName ? W.pName(s) : String(s).split('{name}, ').join('').split('{name}').join(''));
const fmt = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, lang() === 'en' ? ',' : '.');
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
if (W.I18N) { Object.assign(W.I18N.de || {}, { s_l_hauskauf: 'Hausverkauf an Bewohner', s_l_villaHaus: 'Haus übernommen (Villa)' }); Object.assign(W.I18N.en || {}, { s_l_hauskauf: 'House sold to residents', s_l_villaHaus: 'House taken over (villa)' }); }

// ---------- Helfer Spiel ----------
const day = () => (S() ? S().day || 0 : 0);
const pById = id => safe(() => SIM().personById(+id), null);
const bOf = id => (id ? safe(() => SIM().bOf(id), null) : null);
const DB = b => safe(() => SIM().DB(b), null) || {};
const BD = t => safe(() => SIM().BDEF[t], null);
const resOf = id => safe(() => SIM().resOf(id), []) || [];
const kind = p => !p || (p.age || 0) < 18 || p.role === 'schueler' || p.role === 'klein' || p.role === 'kind';
const story = p => !!(p.main || p.key);
const aus = () => !!W.ZL_AUS;   // nur für Messungen (an/aus)
const pname = p => safe(() => PE().name(p), p.first || '');
const zs = () => { const s = S(); if (!s) return null; const Z = s.zl || (s.zl = { v: 1, s: day(), bd: -99, cur: 0, nein: {}, ld: -1 }); if (!Z.nein) Z.nein = {}; return Z; };
const zl = p => p.zl || (p.zl = {});
function haushalt(p) { const h = p.home; if (!h) return [p]; return S().people.filter(o => o.home === h && (o.unit || 0) === (p.unit || 0) && (o.hh === p.hh || o === p)); }
const erw = hh => hh.filter(o => !kind(o));
const hhGeld = hh => erw(hh).reduce((s, o) => s + Math.max(0, o.geld || 0), 0);
const eigen = (p, h) => !!(h && h.eigen && (h.eigen === p.id || (p.fam && p.fam.pa && h.eigen === p.fam.pa)));
const besitzt = p => S().b.some(b => b.eigen === p.id && DB(b).cap);
const archJobs = p => safe(() => (PE().ARCH[p.arch] || {}).jobs || [], []);
function passt(p, t) { if (!t) return false; if (p.jobT === t || archJobs(p).includes(t)) return true; const tg = (BD(t) || {}).tags || [], iv = p.interests || []; return tg.some(x => iv.includes(x)); }
const leaseG = b => Math.round(((BD(b.t) || {}).cost || 0) * 0.04) * (W.WOHL ? 10 : 1);   // wie sim.js leaseNeed + WOHL.betrag
const kaufPreis = b => safe(() => W.LW.kaufPreis(b), null) || Math.round(((BD(b.t) || {}).cost || 0) / 10) * 10;
const lehrTage = p => { const L2 = p.lw, jb = bOf(p.job); return L2 && L2.jd && L2.jd.id === p.job && jb && DB(jb).lease ? day() - L2.jd.s : 0; };
const verm = p => safe(() => W.WOHL.vermoegen(p), p.geld || 0);
function firmaVon(p) { const F = S().fi29; return F && F.l ? F.l.find(f => f.own === p.id) || null : null; }
function firmaStufe(f) { let s = 3, n = 0; for (const id of f.mem || []) { const b = bOf(id); if (b && b.firma) { s = Math.min(s, b.firma.lv || 1); n++; } } return n ? s : 0; }
const hz = (a, s) => { let h = (Math.imul((a >>> 0) ^ 0x9e3779b9, 2654435761) ^ Math.imul((s | 0) + 1, 40503)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const seedOf = p => (p.seed || (p.id || 1) * 2654435761) >>> 0;

// ---------- 1.1 Drang (0–10, mindestens 2) und Glück (−1 … +1, unsichtbar) ----------
const spaet = p => hz(seedOf(p), 7) < 0.12;   // Spätstarter: Spitze bei 40–55
function alterF(p) { const a = p.age || 30;
  if (spaet(p)) return a < 25 ? 0.7 : a < 40 ? 0.8 : a <= 55 ? 1.1 : a < 59 ? 0.85 : 0.6;
  return a < 25 ? 0.8 : a <= 45 ? 1 : a <= 58 ? 0.85 : 0.6; }
function drang(p) { if (!p) return 2; const s = p.stats || {}, v0 = (s.fleiss != null ? s.fleiss : 5) * 0.3 + (s.mut != null ? s.mut : 5) * 0.2 + (s.neugier != null ? s.neugier : 5) * 0.15;
  let v = v0; for (const t of p.traits || []) v += TRD[t] || 0; v += (hz(seedOf(p), 3) * 2 - 1) * 1.5;
  return Math.round(clamp(2 + v * alterF(p) + (W.WG ? W.WG.drangPlus(p) : 0) /* LW3-1: Antrieb (Herkunft × Fleiß, Vorbild) */, 2, 10) * 10) / 10; }
const glueck = p => (p ? hz(seedOf(p), 11) * 2 - 1 : 0);

// ---------- 2. Sprossen ----------
function bSprosse(p) {   // −1 = keine Berufs-Leiter (Kind, Rentner, Student)
  if (kind(p) || p.role !== 'erwachsen' || p.stu) return -1;
  if (firmaVon(p)) return 5; const pb = bOf(p.pacht); if (pb && pb.eigen === p.id) return 4; if (pb) return 3;
  const jb = bOf(p.job); if (!jb) return 0; return passt(p, jb.t) || (W.JOBA && p.lw && p.lw.aj && p.lw.aj.b === jb.id && p.lw.aj.k >= 1) /* 32-JOB2: Lehrweg „Angekommen“ = passende Stelle */ || ((p.wohl && p.wohl.bef) || 0) >= 1 ? 2 : 1; }
function pSprosse(p) {
  if (kind(p)) return -1; const h = bOf(p.home); if (!h) return 0;
  if (eigen(p, h)) return h.t === 'villa' ? 4 : 2;
  if (P0_T.includes(h.t)) return 0;
  if (p.fam && (p.fam.el || []).some(e => { const o = pById(e); return o && o.home === p.home; })) return 0;   // wohnt noch bei den Eltern
  return 1; }
function willPacht(p, b) {   // sim.js leaseDay: darf p diesen leeren Laden pachten (auch ohne Ziel „Laden“)?
  if (aus() || !p || p.role !== 'erwachsen' || p.pacht || story(p) || p.stu || p.invest || (p.age || 0) < 21 || (p.age || 0) > 60) return false;
  const s = p.stats || {}, lehr = lehrTage(p) >= CFG.pachtTage, dr = drang(p);
  if (!lehr && (dr < CFG.pachtDrang || (s.mut != null ? s.mut : 5) <= 3)) return false;   // Vorsichtige springen nie von selbst
  if (!b) return true;
  if (!passt(p, b.t) && dr < 7.5 && !lehr) return false;
  return (p.geld || 0) >= leaseG(b) * ((s.ordnung != null ? s.ordnung : 5) >= 6 ? 1.5 : 1.3);   // ohne Ziel „Laden“ nie mit dem letzten Geld; Ordentliche wollen mehr Polster
}
function leerFuer(p) { let best = null; for (const b of S().b) { if (b.betrieb !== 'leer' || b.closed || b.ohneWeg || !DB(b).lease) continue; if (!passt(p, b.t) && drang(p) < 7.5) continue; if (!best || leaseG(b) < leaseG(best)) best = b; } return best; }
function typPacht(p) { const t = archJobs(p).find(x => BD(x) && BD(x).lease) || 'kiosk'; return Math.round(((BD(t) || {}).cost || 300) * 0.04) * (W.WOHL ? 10 : 1); }
const rangH = t => KAUF_T.indexOf(t);
function kaufOpt(p, mitVilla) {   // Haus, das der Haushalt kaufen kann: das eigene Miethaus (allein darin) oder ein leeres Stadt-Haus
  const h = bOf(p.home); if (!h || story(p) || p.pachtHome) return null; const hh = haushalt(p); if (hh.some(o => story(o) || o.queue) || hh.some(o => o !== p && besitzt(o)) || besitzt(p)) return null;
  const eng = safe(() => SIM().wohnSit(p).id === 'eng', false);   // wer zu eng wohnt, kauft nicht die enge Wohnung
  if (!eng && (KAUF_T.includes(h.t) || (mitVilla && h.t === 'villa')) && (h.t !== 'wohnwagen' || (p.age || 0) >= CFG.alterHaus) && !h.eigen && !h.closed && !h.moving && resOf(h.id).every(o => hh.includes(o))) return { b: h, preis: kaufPreis(h), umz: 0 };
  let best = null; const r0 = rangH(h.t);
  for (const b of S().b) { const ok = KAUF_T.includes(b.t) && b.t !== 'wohnwagen' || (mitVilla && b.t === 'villa'); if (!ok || b.eigen || b.closed || b.moving || b.ohneWeg || b.id === h.id) continue;
    if ((DB(b).cap || 0) < hh.length || (b.t !== 'villa' && rangH(b.t) < r0) || resOf(b.id).length) continue; const pr = kaufPreis(b); if (!best || pr < best.preis) best = { b, preis: pr, umz: 1 }; }
  return best; }
function hausWill(p) { const a = p.age || 0; if (p.role !== 'erwachsen' && p.role !== 'rentner') return false; return a >= CFG.alterHaus || p.ziel === 'haus' || (drang(p) >= 5 && a >= 32 && haushalt(p).length >= 2); }   // jeder will es – spätestens ab 50; Familien mit Drang früher
function bauG(p) { const n = haushalt(p).length; for (const t of ['huette', 'bungalow', 'reihenhaus']) { const d = BD(t); if (d && (d.cap || 2) >= n) return Math.round(d.cost * 0.45 / 10) * 10; } return 200; }
const villaG = () => Math.round(CFG.villaVerm + ((BD('villa') || {}).cost || 2800) * CFG.villaEigen);
function villaWill(p) { const a = p.age || 0, s = S(); if (!BD('villa') || s.people.length < CFG.villaPop || a < CFG.villaAlter || story(p)) return false;
  const top = bSprosse(p) >= 4 || (p.inc || 0) >= 4 || safe(() => W.WOHL.wealthOf(p) === 'reich', false);
  return top && drang(p) >= CFG.villaDrang && verm(p) >= CFG.villaVerm * 0.7; }
const villaZahl = () => S().b.filter(b => b.t === 'villa' && b.eigen).length;

/* 32-LEBFIX: Ausweg aus „Pacht“ – eigener kleiner Laden per Bauantrag, wenn das Geld reicht (wie bauantrag.js geld()), sonst sparen. p.zl.pw = Tage im Plan „Pacht“ */
function eigenTyp(p) { const t = archJobs(p).find(x => BD(x) && BD(x).lease && !(BD(x).tier > 0)); return t || 'kiosk'; }
function eigenPlan(p, pachtG) { const t = eigenTyp(p), d = BD(t) || { cost: 300 }, bank = safe(() => SIM().bankOn(), false), BA = W.BAUANTRAG;
  const g = BA && BA._r && BA._r.geld ? safe(() => BA._r.geld(p.geld, d.cost, bank, false), null) : null;
  if (g) return { k: 'bauen', g: g.eigen, t };
  const need = Math.round(d.cost * (bank ? 0.4 : 0.7) / 0.8 / 10) * 10; return { k: 'sparen', g: pachtG ? Math.min(pachtG, need) : need, t }; }
const bauWill = p => !aus() && !!p && !p.pacht && !!p.zl && (p.zl.pw || 0) > (W.LB && W.LB.an4 && W.LB.an4() ? CFG.pachtBau : CFG.pachtWarte);   /* LW3-4: 40 Tage */   // bauantrag.js kandidat: darf mit einem eigenen Laden kommen
// ---------- Plan je Person: nächster Schritt Beruf + Privat, ein Sparziel ----------
const cache = new Map();
function plan(p, frisch) {
  if (!p || kind(p) || story(p)) return null; const d = day(), c = cache.get(p.id); if (!frisch && c && c.d === d) return c.r;
  const dr = drang(p), bs = bSprosse(p), ps = pSprosse(p), s = p.stats || {}, a = p.age || 0, h = bOf(p.home), r = { dr, b: bs, p: ps, bn: null, pn: null, z: null };
  // Beruf
  if (bs === 0) r.bn = { k: 'arbeit' };
  else if (bs === 1 || bs === 2) {
    if (willPacht(p) && !(zl(p).pa > d)) { const lb = leerFuer(p), g = lb ? leaseG(lb) : typPacht(p); r.bn = { k: 'pacht', g: Math.round(g * ((s.ordnung || 5) >= 6 ? 1.5 : 1.3) / 10) * 10, fehlt: lb ? '' : 'leer' };
      if ((zl(p).pw || 0) > (W.LB && W.LB.an4 && W.LB.an4() ? CFG.pachtBau : CFG.pachtWarte) && !(lb && (p.geld || 0) >= r.bn.g)) r.bn = eigenPlan(p, lb ? r.bn.g : 0); }   /* LW3-4: 40 Tage */   /* 32-LEBFIX: wer lange auf einen freien Laden wartet, plant um (Bauantrag oder sparen) */
    else if (bs === 1 && dr >= 3) r.bn = { k: 'passend' };
    else if (dr >= 3 && ((p.wohl && p.wohl.bef) || 0) < 2) r.bn = { k: 'befoerdert' };
  } else if (bs === 3 && dr >= CFG.kaufDrang) { const pb = bOf(p.pacht); if (pb) r.bn = { k: 'kauf', g: kaufPreis(pb) }; }
  else if (bs === 4 && dr >= CFG.firmaDrang) { const pb = bOf(p.pacht), Lc = pb && safe(() => SIM().firmaL(pb, 0), null); if (Lc && Lc.cost) r.bn = { k: 'firma', g: Lc.cost }; }
  else if (bs === 5 && dr >= CFG.firmaDrang) r.bn = { k: 'ausbau' };
  // Privat
  const heim = h && h.t === 'studentenheim', seni = h && h.t === 'seniorenheim';
  if (ps === 1 && dr >= 8 && villaWill(p)) r.pn = { k: 'villa', g: villaG(), zk: 'villa' };   // sehr Ehrgeizige springen gleich zur Villa
  else if ((ps === 0 || ps === 1) && hausWill(p) && !seni && !(heim && (p.stu || a <= 24))) { const ko = kaufOpt(p); r.pn = { k: a >= CFG.alterHaus ? 'hausAlter' : 'haus', g: ko ? ko.preis : bauG(p), kauf: ko, zk: ko && !ko.umz ? 'hauskauf' : a >= CFG.alterHaus ? 'hausAlter' : 'haus' }; }
  else if (ps === 0 && a >= 19 && !seni && !(heim && (p.stu || a <= 24))) r.pn = { k: 'wohnung' };
  else if (ps === 2 && villaWill(p)) r.pn = { k: 'villa', g: villaG(), zk: 'villa' };
  else if ((ps === 2 || ps === 4) && p.role === 'rentner') r.pn = { k: 'ruhestand', ok: 1 };
  // ein Sparziel: Herzenswunsch bestimmt nur die Reihenfolge
  const B = r.bn && r.bn.g > 0 ? { k: r.bn.k, g: r.bn.g } : null, P2 = r.pn && r.pn.g > 0 ? { k: r.pn.zk || r.pn.k, g: r.pn.g } : null;
  const privatZuerst = (r.pn && r.pn.k === 'hausAlter') || p.ziel === 'haus' || (p.ziel !== 'laden' && dr < 6);
  r.z = privatZuerst ? P2 || B : B || P2; if (r.z) r.z.g = Math.min(CFG.deckel, Math.round(r.z.g));
  cache.set(p.id, { d, r }); return r; }
function setFr(p, r) {   // Sparziel = persönliche Freigrenze (Lebensstil-Bremse lässt das Ziel-Geld in Ruhe); alte Freigrenze bleibt Untergrenze
  const w = p.wohl; if (!w) return; const z = zl(p); if (z.f0 == null) z.f0 = w.fr || 0;
  const g = !aus() && r && r.z ? r.z.g : 0; z.zk = g ? r.z.k : ''; z.zg = g; const nf = Math.max(z.f0 || 0, g); if (nf) w.fr = nf; else delete w.fr; }
const sparPlus = p => (!aus() && p && p.zl && /^haus/.test(p.zl.zk || '') && (p.age || 0) >= CFG.alterHaus ? CFG.sparAlter : 0);   // Haus fürs Alter (nur wer gerade darauf spart)

/* LW3-4: Plan „Pacht“ hängt nicht mehr fest – ohne Geld für den eigenen Laden nach 40 Tagen auf den Karriere-Weg (2 Spieljahre Pause, Ziel „Laden“ wird „Karriere“) */
function karriereWeg(p, z, d) { const lbOn = W.LB && W.LB.an4 && W.LB.an4(); z.pa = d + (lbOn ? CFG.pachtPause : 48); delete z.pw; cache.delete(p.id); if (!lbOn) return;
  z.kw = d; const s0 = S(); const n = s0.lw3n || (s0.lw3n = {}); n.zl_karriereWeg = (n.zl_karriereWeg || 0) + 1; if (p.ziel === 'laden' && drang(p) < 7.5) { z.zv = 'laden'; p.ziel = 'karriere'; delete p.zielOk; n.zl_zielKarriere = (n.zl_zielKarriere || 0) + 1; } }
// ---------- 1.4 Einkommensklasse beweglich (höchstens ±2 im Leben) ----------
function incTag(p) {
  const z = zl(p), f = z.ic || (z.ic = {}), fi = firmaVon(p);
  if (z.i0 == null) { z.i0 = p.inc == null ? 2 : p.inc; if (p.eduN === 'college') f.c = 1; if (fi && firmaStufe(fi) >= 2) f.f = 1; }   // erster Blick: nichts rückwirkend
  if (p.role === 'erwachsen' && !p.job && !p.pacht && !p.stu) z.oa = (z.oa || 0) + 1; else if (z.oa) z.oa = 0;
  { const bs = p.pacht ? 3 : bSprosse(p), d = day(); if ((bs === 1 || bs === 2) && willPacht(p) && !(z.pa > d)) { z.pw = (z.pw || 0) + 1; if (W.LB && W.LB.an4 && W.LB.an4() ? z.pw > CFG.pachtBau && (eigenPlan(p, 0).k !== 'bauen' || z.pw > CFG.pachtWarte * 3) : z.pw > CFG.pachtWarte * 3) karriereWeg(p, z, d); } else if (z.pw) delete z.pw; }   /* 32-LEBFIX: Tage im Plan „Pacht“; nach 72 Tagen ohne Erfolg 1 Spieljahr Pause (Plan wieder „Beförderung“/„passende Arbeit“) */
  const lim = v => clamp(v, Math.max(0, z.i0 - CFG.incMax), Math.min(5, z.i0 + CFG.incMax)), cur = p.inc == null ? 2 : p.inc;
  if (!f.c && p.eduN === 'college') { f.c = 1; p.inc = lim(cur + 1); return; }
  if (!f.f && fi && firmaStufe(fi) >= 2) { f.f = 1; p.inc = lim(cur + 1); return; }
  if (!f.a && (z.oa || 0) >= CFG.ohneArbeit && cur >= 3) { f.a = 1; p.inc = lim(cur - 1); } }

// ---------- Einheimische zuerst (sim.js newApplicant): Zuzugs-Unternehmer erst, wenn der Laden 6 Tage leer stand ----------
function leerTag() { const d = day(); for (const b of S().b) { if (!DB(b).lease) continue; if (b.betrieb === 'leer' && !b.closed) { if (b.zlL == null) b.zlL = d; } else if (b.zlL != null) delete b.zlL; } }
let fremdC = { d: -1, n: 0 };
function fremdOk(t) {
  if (aus()) return true; const s = S(), d = day(); if (!s || s.people.length < CFG.popFremd) return true;
  if (s.b.some(b => b.t === t && b.betrieb === 'leer' && b.zlL != null && d - b.zlL >= CFG.vorrang)) return true;
  if (fremdC.d !== d) { fremdC = { d, n: s.people.filter(p => willPacht(p)).length }; } return fremdC.n === 0;   // niemand aus dem Ort will → Zuzug sofort
}

// ---------- Etappe 2: Seniorenheim-Regel ----------
const heimWunsch = p => (p.age || 0) >= CFG.heimAlter && haushalt(p).length === 1 && ((p.stats && p.stats.gesellig) || 0) >= CFG.heimGesellig;
function offenerKauf(p) { const hh = haushalt(p).map(o => o.id); return (S().post || []).some(x => x.zl && !x.done && hh.includes(x.pid)); }
function bleibt(p) {   // true = zieht NICHT von selbst ins Seniorenheim / zu den Kindern
  if (aus() || !p) return false; const h = bOf(p.home); if (!h) return false; if (heimWunsch(p)) return false;
  const hh = haushalt(p); if (h.eigen && hh.some(o => o.id === h.eigen)) return true;   // Besitzer bleiben
  if (offenerKauf(p)) return true;
  const z = p.zl; if (z && z.zg > 0 && /^haus/.test(z.zk || '') && hhGeld(hh) >= z.zg * 0.8) return true;   // kurz vor dem eigenen Haus
  return false; }
const kaufStatt = p => !aus() && !!p && !!kaufOpt(p);   // bauantrag.js: kein Neubau, wenn es ein Haus zu kaufen gibt
const hausAlter = p => !aus() && !!p && (p.age || 0) >= CFG.alterHaus && !eigen(p, bOf(p.home)) && !kaufOpt(p);
function grund(rec, p) { if (aus() || !rec || rec.art !== 'haus' || rec.zz) return ''; if (rec.t === 'villa') return tx(tv('gVilla', p)); if (p && (p.age || 0) >= CFG.alterHaus) return tx(tv('gAlter', p)); return ''; }

// ---------- Briefe ----------
function briefOk() {
  const s = S(), Z = zs(), d = day(); if (!s || aus()) return false; if (d < (Z.s || 0) + CFG.ruhe || d - (Z.bd != null ? Z.bd : -99) < CFG.takt) return false;
  if ((s.post || []).some(x => x.zl && !x.done)) return false;
  const BA = W.BAUANTRAG; if (BA && safe(() => BA.belegt() || BA.heute(), true)) return false;
  if ((W.STORY && W.STORY.tutorial) || (s.flags && s.flags.arrival) || (W.DEMO && W.DEMO.on)) return false;
  if (!s.b.some(b => b.t === 'rathaus' && !b.closed)) return false;
  if ((s.post || []).some(x => x.kind === 'story' && !x.read && !x.done)) return false;   // Kapitel-Briefe gehen vor
  return true; }
const steuer = b => { const md = (G() && G().MONTH_DAYS) || 4, m = DB(b).miete || 0; return { miete: Math.max(1, Math.round(m / md * 2)), grund: Math.max(1, Math.round(m / md * 2 * 0.5)) }; };
function jahre(p) { const z = (p.mem || []).filter(m => m && m.k === 'umzug').map(m => m.d).filter(x => x != null); if (p.umzT != null && p.umzT >= 0) z.push(p.umzT); if (!z.length) return tx(T.jw);
  const n = Math.floor(Math.max(0, day() - Math.max(...z)) / ((G() && G().MONTH_DAYS || 4) * 12)); return n <= 0 ? tx(T.j0) : n === 1 ? tx(T.j1) : tx(T.jn, { n }); }
function kaufBrief(p, ko) {
  const b = ko.b, bn = safe(() => SIM().bn(b), b.t), st2 = steuer(b), alt = (p.age || 0) >= CFG.alterHaus;
  const lines = [pn(tx(tv(ko.umz ? 'l1u' : 'l1', p), { b: bn, j: jahre(p) })) + (alt && !ko.umz ? ' ' + tx(tv('l1a', p)) : ''), tx(T.l2, { g: fmt(ko.preis) }), ko.umz ? tx(T.l3u, { c: st2.grund }) : tx(T.l3, { a: st2.miete, c: st2.grund })];
  const it = safe(() => G().post.add({ kind: 'antrag', zl: 'kauf', pid: p.id, bid: b.id, umz: ko.umz, preis: ko.preis, who: pname(p), title: tx(ko.umz ? T.tKaufU : T.tKauf, { n: pname(p) }), lines }), null);
  if (!it) return false; zs().bd = day(); safe(() => SIM().bubble(p, 'idee', true));
  safe(() => W.NEWS && W.NEWS.add({ k: 'zlK' + it.id, cat: 'antrag', ic: 'brief', col: 'gelb', t: both(T.news, { n: pname(p) }) })); safe(() => G().debug.stat('zlKaufBrief')); return true; }
function kaufGueltig(it) { const p = pById(it.pid), b = bOf(it.bid); if (!p || !b || b.eigen || b.closed) return null; const hh = haushalt(p);
  if (it.umz) { if (resOf(b.id).length || (DB(b).cap || 0) < hh.length) return null; } else if (p.home !== b.id || !resOf(b.id).every(o => hh.includes(o))) return null; return { p, b, hh }; }
function erledigt(it, ans) { it.done = 1; it.read = 1; it.ans = ans; it.title = (it.title || '').replace(/ – .*$/, '') + ' – ' + tx({ ja: T.erlJa, nein: T.erlNein, still: T.erlStill, weg: T.erlWeg }[ans]); }
function kaufJa(it) {
  const v = kaufGueltig(it); if (!v) { erledigt(it, 'weg'); return; } const { p, b, hh } = v, preis = it.preis || kaufPreis(b);
  if (hhGeld(hh) < preis) { it.done = 0; safe(() => W.ui.toast(tx(T.keinGeld, { n: p.first }))); return; }
  let rest = preis; for (const o of [p].concat(erw(hh).filter(o => o !== p))) { const pay = Math.min(Math.max(0, o.geld || 0), rest); o.geld -= pay; rest -= pay; }
  const s = S(); s.gold = (s.gold || 0) + preis; { const Ld = s.ledger; if (Ld) { Ld.today.s_l_hauskauf = (Ld.today.s_l_hauskauf || 0) + preis; Ld.month.s_l_hauskauf = (Ld.month.s_l_hauskauf || 0) + preis; } }
  if (it.umz) safe(() => SIM().bauaFertig(b, p, 'haus'));
  else { b.eigen = p.id; if (p.ziel === 'haus') p.zielOk = 1; safe(() => PE().mem(p, 'ziel')); safe(() => SIM().bubble(p, 'herz', true)); for (const o of hh) { o.mood = clamp((o.mood || 0) + 1.5, -10, 10); o.glow = 3; o.base = safe(() => SIM().moodBase(o), o.base); } safe(() => G().debug.stat('eigenheim')); }
  safe(() => G().debug.stat('zlKauf')); erledigt(it, 'ja'); cache.delete(p.id); setFr(p, plan(p, true));
  safe(() => W.ui.toast(tx(T.jaT, { n: pname(p), b: safe(() => SIM().bn(b), b.t) }))); }
function kaufNein(it) { const Z = zs(), n0 = (Z.nein[it.pid] && Z.nein[it.pid].n) || 0; Z.nein[it.pid] = { n: n0 + 1, nach: day() + CFG.wieder }; erledigt(it, 'nein');
  const p = pById(it.pid); if (p) safe(() => W.ui.toast(tx(tv('neinT', p), { n: p.first }))); safe(() => G().debug.stat('zlKaufNein')); }   // Nein kostet nichts
function say(p, lines, ch) { safe(() => W.STORY.say({ who: p ? pname(p) : 'Rosie Crane', portraitLook: p ? safe(() => PE().lookNow(p), null) : null, lines, mood: 'idee', choices: ch })); }
function lies(id) {
  const s = S(), it = s && (s.post || []).find(x => x.id === id); if (!it || !it.zl) return false; safe(() => G().post.read(id)); const p = pById(it.pid);
  if (it.done) { say(p, (it.lines || []).concat([tx(T.weg)]), [{ id: 'ok', label: 'OK', run() { } }]); return true; }
  if (!kaufGueltig(it)) { erledigt(it, 'weg'); say(p, [tx(T.weg)], [{ id: 'ok', label: 'OK', run() { } }]); return true; }
  const ch = [{ id: 'ja', label: tx(T.ja, { g: fmt(it.preis) }), run: () => kaufJa(it) }, { id: 'nein', label: tx(T.nein), run: () => kaufNein(it) }, { id: 'later', label: tx(T.spaeter), run() { } }];
  if (p && W.ui && W.ui.file) ch.splice(2, 0, { id: 'file', label: safe(() => W.t('s_ui_file'), 'Akte'), run: () => W.ui.file({ id: p.id }) });
  say(p, it.lines, ch); return true; }
function wrapRead() { const St = W.STORY; if (!St || !St.readPost || St._zl) return; const o = St.readPost; St._zl = 1; St.readPost = function (id) { if (lies(id)) return; return o.apply(this, arguments); }; }
function briefPflege() { const d = day(); for (const it of S().post || []) if (it.zl && !it.done) { if (!kaufGueltig(it)) erledigt(it, 'weg'); else if (d - (it.day || d) > CFG.still) { erledigt(it, 'still'); zs().nein[it.pid] = { n: (zs().nein[it.pid] || {}).n || 0, nach: d + CFG.wieder }; } } }
const neinOk = p => { const n = zs().nein[p.id]; return !n || (n.n < CFG.neinMax && day() >= n.nach); };
const kopf = p => !erw(haushalt(p)).some(o => o !== p && (o.age || 0) > (p.age || 0) && !(p.fam && o.id === p.fam.pa));   // der Älteste fragt (Paar: beide dürfen)

// ---------- Villa (vorhandenes Gebäude, per Bauantrag) ----------
function villaBereit(p) {
  const s = S(), d = BD('villa'), BA = W.BAUANTRAG; if (!d || !BA || !BA._r || safe(() => SIM().reqLock('villa'), true) || (d.tier || 0) > (s.stage || 0)) return null;
  if (villaZahl() >= Math.floor(s.people.length / CFG.villaJe) || verm(p) < CFG.villaVerm || (p.geld || 0) < d.cost * CFG.villaEigen) return null;
  const g = safe(() => BA._r.geld(p.geld, d.cost, safe(() => SIM().bankOn(), false), false), null); if (!g || g.eigen < d.cost * CFG.villaEigen || g.zusch > 0) return null; return g; }
function villaAlt() {   // altes Eigenheim nach dem Umzug in die Villa: an die Stadt (Mietshaus), der Besitzer bekommt den halben Wert
  for (const v of S().b) { if (v.t !== 'villa' || !v.eigen) continue; const p = pById(v.eigen); if (!p || p.home !== v.id) continue;
    for (const b of S().b) { if (b === v || b.eigen !== p.id || !DB(b).cap || resOf(b.id).length) continue; const g = Math.round(kaufPreis(b) * 0.5 / 10) * 10; delete b.eigen; p.geld = (p.geld || 0) + g; const s = S(); s.gold -= g;
      const Ld = s.ledger; if (Ld) { Ld.today.s_l_villaHaus = (Ld.today.s_l_villaHaus || 0) - g; Ld.month.s_l_villaHaus = (Ld.month.s_l_villaHaus || 0) - g; }
      safe(() => W.NEWS && W.NEWS.add({ k: 'zlV' + b.id, cat: 'lage', ic: 'haus', col: 'gruen', t: both(T.villaAlt, { n: pname(p), b: safe(() => SIM().bn(b), b.t) }) })); } } }

// ---------- Tagesdurchlauf (1× je Spieltag, hängt an LW.tag) ----------
function tag() {
  const s = S(); if (!s || !s.people || !s.b) return; const Z = zs(), d = day(); if (Z.ld === d) return; Z.ld = d;
  if (aus()) { for (const p of s.people) if (p.zl && p.zl.f0 != null && p.wohl) { if (p.zl.f0) p.wohl.fr = p.zl.f0; else delete p.wohl.fr; } return; }
  try { leerTag(); } catch (e) { console.warn('ZL leer', e); }
  for (const p of s.people) if (!kind(p) && !story(p)) { try { incTag(p); } catch (e) { console.warn('ZL inc', e); break; } }
  const L2 = s.people, n = L2.length, cand = [];
  for (let k = 0; k < Math.min(CFG.rollen, n); k++) { const p = L2[(Z.cur + k) % n]; if (kind(p) || story(p)) continue; try { const r = plan(p, true); setFr(p, r); if (r) cand.push([p, r]); } catch (e) { console.warn('ZL plan', e); } }
  Z.cur = (Z.cur + CFG.rollen) % Math.max(1, n);
  try { briefPflege(); villaAlt(); } catch (e) { console.warn('ZL pflege', e); }
  if (!briefOk()) return;
  try {   // 1) Kauf-Brief (Ältere zuerst: Haus fürs Alter) · 2) Villa (erst leere Villa kaufen, sonst Bauantrag)
    const kk = cand.filter(([p, r]) => r.pn && r.pn.kauf && r.pn.k !== 'villa' && kopf(p) && neinOk(p) && hhGeld(haushalt(p)) >= r.pn.kauf.preis * 1.05 + 200 && !offenerKauf(p)).sort((a, b) => (b[0].age || 0) - (a[0].age || 0));
    const kauf = () => !!kk.length && kaufBrief(kk[0][0], kk[0][1].pn.kauf) && !!(Z.lk = 'k');
    const villa = () => { for (const [p, r] of cand) { if (!r.pn || r.pn.k !== 'villa' || !neinOk(p)) continue; const g = villaBereit(p); if (!g) continue;
      const kv = kaufOpt(p, true); if (kv && kv.b.t === 'villa' && kv.umz && (p.geld || 0) >= kv.preis * 1.05) { if (kaufBrief(p, kv)) { Z.lk = 'v'; return true; } }
      if (safe(() => W.BAUANTRAG.zwinge({ p, t: 'villa', art: 'haus', g, eng: false }), false)) { Z.bd = d; Z.lk = 'v'; safe(() => G().debug.stat('zlVilla')); return true; } } return false; };
    if (Z.lk === 'k') { if (!villa()) kauf(); } else if (!kauf()) villa();   // abwechselnd, damit Kauf-Briefe die Villa nie ganz verdrängen
  } catch (e) { console.warn('ZL brief', e); }
}

// ---------- Akte: Block „Nächster Schritt“ (Reiter Arbeit & Geld, unter der Wohlstands-Karte) ----------
function css() { if (!W.document || document.getElementById('zl-css')) return; const st = document.createElement('style'); st.id = 'zl-css';
  st.textContent = '.zl-card{display:flex;flex-direction:column;gap:4px;margin:0 0 6px;padding:7px 9px;border:2px solid #c9a46a;border-radius:10px;background:#fbefd0;box-shadow:inset 0 2px 0 #fffaf0;font-size:15px;line-height:1.25;color:#3a2410}'
    + '.zl-h{font-size:13px;letter-spacing:.04em;text-transform:uppercase;color:#7a5428}.zl-r{display:flex;gap:8px;align-items:baseline;min-width:0}.zl-r span{flex:none;width:58px;color:#7a5428;font-size:13px}.zl-r b{font-weight:normal;min-width:0;overflow-wrap:anywhere}'
    + '.zl-sp{display:flex;flex-direction:column;gap:3px;margin-top:2px}.zl-sp small{font-size:14px;overflow-wrap:anywhere}.zl-bar{position:relative;display:block;height:9px;border:2px solid #3a2410;border-radius:5px;background:#f3dfb0;overflow:hidden}.zl-bar i{position:absolute;left:0;top:0;bottom:0;background:#4f9a4a;border-right:2px solid #2f6a2c}'
    + '.zl-f{margin:0;font-size:13px;color:#8a4a1f}.zl-ok{color:#2f6a2c}';
  document.head.appendChild(st); }
const lvl = p => Math.min(5, Math.floor(Math.max(p.fav || 0, p.favMax || 0) / 20));
function akteHtml(id) {
  if (aus()) return ''; const p = pById(id); if (!p || lvl(p) < 2) return ''; const r = plan(p); if (!r) return ''; css();   // ab Vertrauter
  const zeilen = []; if (r.bn) zeilen.push([tx(T.beruf), (r.bn.k === 'befoerdert' && W.LB && W.LB.an() ? safe(() => W.LB.naechst(p), '') : '') /* LW3-3: „Polier – es fehlt: eine freie Stelle“ */ || tx(T['b_' + r.bn.k])]); if (r.pn) zeilen.push([tx(T.privat), tx(T['p_' + (r.pn.kauf && !r.pn.kauf.umz && r.pn.k !== 'villa' ? 'hauskauf' : r.pn.k)]), r.pn.ok]);
  let h = '<div class="zl-card"><div class="zl-h">' + esc(tx(T.kopf)) + '</div>';
  if (!zeilen.length) h += '<div class="zl-r"><b>' + esc(tx(T.ruhig)) + '</b></div>';
  for (const z of zeilen) h += '<div class="zl-r"><span>' + esc(z[0]) + '</span><b' + (z[2] ? ' class="zl-ok"' : '') + '>' + esc(z[1]) + '</b></div>';
  if (W.NF && W.NF.akteHtml) h += safe(() => W.NF.akteHtml(p), '');   /* 32-NACHF: Nachfolger / Ablöse */
  if (W.WG && W.WG.akteHtml) h += safe(() => W.WG.akteHtml(p), '');   /* LW3-1: Weg (LW3-6: Herkunft, Vorbild, Antrieb stehen unten unter „Woher ich komme“) */
  if (W.LB && W.LB.akteHtml) h += safe(() => W.LB.akteHtml(p), '');   /* LW3-3: Stufe, Punkte, nächster Schritt */
  if (r.z) { const hh = haushalt(p), have = Math.max(0, Math.min(r.z.g, /^haus|villa/.test(r.z.k) ? hhGeld(hh) : Math.max(0, p.geld || 0))), pc = Math.round(100 * have / Math.max(1, r.z.g));
    h += '<div class="zl-sp"><small>' + esc(tx(T.spart, { z: tx(T['z_' + r.z.k]), a: fmt(have), b: fmt(r.z.g) })) + '</small><i class="zl-bar" aria-hidden="true"><i style="width:' + pc + '%"></i></i></div>';
    if (lvl(p) >= 3) { const src = [r.bn, r.pn].find(x => x && (x.zk || x.k) === r.z.k) || {}; const f = src.fehlt === 'leer' ? 'f_leer' : have < r.z.g ? (r.z.k === 'pacht' && (p.geld || 0) >= r.z.g / 1.5 ? 'f_polster' : 'f_geld') : (/^haus/.test(r.z.k) && !(r.pn && r.pn.kauf) ? 'f_platz' : 'f_bald');
      h += '<p class="zl-f">' + esc(tx(T.fehlt, { f: tx(T[f]) })) + '</p>'; } }   // „es fehlt“ ab Freund
  if (W.WG && W.WG.hkHtml) h += safe(() => W.WG.hkHtml(p), '');   /* LW3-6: „Woher ich komme“ als eigener kleiner Abschnitt am Ende der Karte */
  return h + '</div>'; }

// ---------- Glück: verschiebt nur Zufalls-Ereignisse leicht (Reparaturen kosten Glückspilzen etwas weniger, Pechvögeln etwas mehr) ----------
function glueckHaken() { const E = W.WOHL && W.WOHL.EREIGNIS_ID && W.WOHL.EREIGNIS_ID.reparatur; if (!E || E._zl) return; const o = E.tun; E._zl = 1;
  E.tun = function (p, c, r) { const v = o.call(this, p, c, r); if (v && v.g && !aus()) v.g = Math.round(v.g * (1 - 0.3 * glueck(p))); return v; }; }

// ---------- Anbindung (alles still; fehlt ein Modul, passiert nichts) ----------
function anbinden() {
  wrapRead(); glueckHaken();
  const LW = W.LW; if (LW && LW.tag && !LW._zl) { const o = LW.tag; LW._zl = 1; LW.tag = function () { const v = o.apply(this, arguments); try { tag(); } catch (e) { console.warn('ZL tag', e); } return v; }; }
  const WU = W.WOHLUI; if (WU && WU.akte && !WU._zl) { const o = WU.akte; WU._zl = 1; WU.akte = function (d) { let h = o.apply(this, arguments); try { h += akteHtml(d && d.id); } catch (e) { console.warn('ZL akte', e); } return h; }; }
}
const ZL = { CFG, T, drang, glueck, plan, bauWill, /* 32-LEBFIX */ bSprosse, pSprosse, willPacht, fremdOk, sparPlus, bleibt, heimWunsch, kaufStatt, hausAlter, grund, kaufOpt, akteHtml, tag, setFr,
  _kaufJa: kaufJa, _kaufNein: kaufNein, _kaufBrief: kaufBrief, _briefOk: briefOk, _villaBereit: villaBereit, _villaAlt: villaAlt, _incTag: incTag, tx: k => tx(T[k]) };
root.ZL = ZL;
if (W.document) { anbinden(); setInterval(() => { try { anbinden(); } catch (e) { /* egal */ } }, 500); }
})(typeof window !== 'undefined' ? window : globalThis);
