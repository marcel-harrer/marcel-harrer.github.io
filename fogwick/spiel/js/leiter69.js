// leiter69.js – 69-LEITER: Freischaltungen über die Einwohnerzahl · 70-FEIER: Kärtchen, Tagebuch, Gazette (Plan: Fable, „Freischalten Konzept.md“).
// Es zählt der höchste je erreichte Stand (S.fs.max). Was einmal frei ist, bleibt frei; „braucht vorher“ gilt, sobald das Gebäude einmal stand.
// Muss nach sim.js und allen Gebäude-Dateien, aber VOR ui.js laden (ui.js startet das Spiel).
// Spielstand: S.fs = { v, max, frei: [Typen], da: [schon gebaute Voraussetzungen], ziel: 'Typ', k: wartende Karte, z: Gazette } · alles: 1 = Welt ohne Leiter (Kreativmodus, gemeinsame Welten von früher).
// Sperr-Schlüssel 's_fs_<Typ>' stehen als Getter in I18N: jede Stelle, die t(SIM.reqLock(tp)) zeigt, bekommt denselben Satz aus dieser Datei.
// Haken: sim.js (reqLock, boot, Wünsche), ui.js, baumenu.js, ui-skin.js, schulen.js, bauantrag.js, zusammen.js, kreativ.js, brett.js, story.js, dev.js.
(() => {
'use strict';
const L = (de, en) => ({ de, en }), safe = (f, d) => { try { return f(); } catch (e) { return d; } }, $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// ---------- 1. Daten: Einwohner → Typen · * = in Kapitel 1 über die Aufgabe (Zahl gilt nur frei und online) · <x = braucht x · Reihenfolge = Wichtigkeit für die Anzeige ----------
const LEITER_T = {
  0: 'wohnwagen huette siedlung feld weide hof huehner saegewerk kiosk imbiss gemischt baeckerei park marktfl arzt polizei',
  5: 'farmstand spielplatz*',
  10: 'orchard schreinerei<saegewerk phonebox kindergarten eisdiele* muehle*',
  15: 'schule fireshed feuerwehr* molkerei*<hof',
  20: 'salon rollschuh friedhof metzgerei*<hof studentenheim*',
  25: 'supermarkt imkerei square seniorenheim* steinbruch*',
  30: 'sparkasse postoffice cafe bungalow florist',
  36: 'reihenhaus baumarkt waschsalon',
  42: 'wirtshaus spedition baufirma',
  50: 'pizzeria<muehle grange autohaendler pharmacy bauhof',
  58: 'werkstatt<autohaendler videothek gaertnerei',
  64: 'motel getraenkemarkt',
  70: 'sportsground sportfl eisfl taxi',
  76: 'kino landhandel',
  85: 'apartments bowling handwerk',
  95: 'diner library records',
  105: 'tankstelle minigolf vet',
  118: 'moebelhaus<schreinerei chapel suesswaren',
  130: 'hauptschule disco grossmarkt<spedition spielladen strickerei',
  145: 'spielhalle comics carwash',
  160: 'stadtbus modeladen roesterei',
  180: 'computers bmx fischteich',
  200: 'villa hangout campusfl photo landmaschinen<hof',
  220: 'druckerei skatepark',
  240: 'brauerei jahrmarkt',
  260: 'lido',
  280: 'kornspeicher<muehle',
  300: 'wildpark<vet',
  340: 'kaufhaus<grossmarkt',
  380: 'wasserkraft',
  420: 'viehmarkt<hof',
  460: 'theater',
  500: 'abfuellwerk<brauerei',
  560: 'spielfabrik',
  620: 'tvsender',
};
const STUFEN = [{ pop: 0, n: L('Dorf', 'Village') }, { pop: 30, n: L('Markt', 'Market town') }, { pop: 50, n: L('Marktgemeinde', 'Market borough') }, { pop: 130, n: L('Kleinstadt', 'Small town') }, { pop: 200, n: L('Große Kleinstadt', 'Large town') }, { pop: 300, n: L('Mittelstadt', 'Small city') }];
const TX = {
  sperre: { pop: L('ab {n} Einwohnern', 'needs {n} residents'), braucht: L('braucht: {a}', 'needs: {a}'), popBraucht: L('ab {n} Einwohnern · braucht: {a}', 'needs {n} residents · needs: {a}'), fortschritt: L('{n} von {m} Einwohnern', '{n} of {m} residents') },
  warum: { pizzeria: L('Ohne Mehl kein Teig: Erst die Windmühle, dann die Pizza.', 'No flour, no dough: first the windmill, then the pizza.'), moebelhaus: L('Die Möbel kommen aus der Holzwerkstatt nebenan.', 'The furniture comes from the woodshop next door.'), grossmarkt: L('Ein Großmarkt braucht Lieferwagen. Die stehen im Fuhrhof.', 'A wholesale market needs delivery vans. They are parked at the haulage yard.'), kaufhaus: L('Vier Etagen wollen gefüllt werden. Das schafft nur der Großmarkt.', 'Four floors need filling. Only the wholesale market can do that.'), landmaschinen: L('Wer Traktoren verkauft, braucht einen Hof, der sie fährt.', 'To sell tractors, you need a farm to drive them.'), viehmarkt: L('Kein Viehmarkt ohne Vieh: Dazu gehört ein Hof.', 'No cattle market without cattle: that takes a farm.'), kornspeicher: L('Der Speicher füllt die Mühle. Ohne Mühle bleibt er leer.', 'The silo feeds the mill. Without a mill it stays empty.'), abfuellwerk: L('Abgefüllt wird, was die Brauerei braut.', 'The plant bottles what the brewery brews.'), wildpark: L('Hirsche und Luchse brauchen einen Tierarzt in der Nähe.', 'Deer and lynx need a vet close by.'), schreinerei: L('Die Bretter kommen vom Sägewerk.', 'The boards come from the sawmill.'), werkstatt: L('Geschraubt wird an den Wagen vom Gebrauchtwagenplatz.', 'The garage works on cars from the used-car lot.'), molkerei: L('Die Milch kommt vom Hof.', 'The milk comes from the farm.'), metzgerei: L('Das Fleisch kommt vom Hof.', 'The meat comes from the farm.') },
  anz: { pop: L('Noch {n} Einwohner bis {b}', '{n} more residents until {b}'), pop1: L('Noch 1 Einwohner bis {b}', '1 more resident until {b}'), popMehr: L('Noch {n} Einwohner bis {b} und {m} mehr', '{n} more residents until {b} and {m} more'), popBraucht: L('Noch {n} Einwohner und {a} bis {b}', '{n} more residents and {a} until {b}'), braucht: L('Baue {a}, dann kommt {b}', 'Build {a} to unlock {b}'), stufe: L('Noch {n} Einwohner bis zur Ortsstufe {s}', '{n} more residents until Fogwick is a {s}'), stufeAns: L('Für die Ortsstufe {s} fehlt noch Ansehen ({n} von {m})', 'Becoming a {s} still takes renown ({n} of {m})'), bereit: L('Neu und noch nicht gebaut: {b}', 'New and not built yet: {b}'), meinZiel: L('Mein Ziel', 'My goal'), meinZielAn: L('Als mein Ziel merken', 'Set as my goal'), meinZielAus: L('Ziel lösen', 'Clear goal'), meilenstein: L('Nächster Meilenstein: {n} Einwohner', 'Next milestone: {n} residents'), alles: L('Alles freigeschaltet. Ab hier schreibt Fogwick seine eigene Geschichte.', 'Everything is unlocked. From here on, Fogwick writes its own story.'), zeileTitel: L('Nächste Freischaltung', 'Next unlock'), danach: L('Danach: {b}', 'After that: {b}') },
  brief: { briefAltTitel: L('Ein neues Verzeichnis im Bauamt', 'A new register at the planning office'), briefAlt: L('{name}, ich habe im Bauamt aufgeräumt. Ab jetzt steht bei jedem Gebäude, wie viele Einwohner Fogwick dafür braucht. Keine Sorge: Alles, was du schon bauen durftest, bleibt dir. Als Nächstes wartet {b} auf dich. Du siehst es oben bei der Einwohnerzahl. Deine Rosie', '{name}, I tidied up the planning office. From now on every building shows how many residents Fogwick needs for it. Don\'t worry: everything you were already allowed to build stays yours. Next in line for you: {b}. You can see it up by the resident count. Yours, Rosie'), briefAltAlles: L('{name}, ich habe im Bauamt aufgeräumt. Ab jetzt steht bei jedem Gebäude, wie viele Einwohner Fogwick dafür braucht. Du hast längst alles, was im Verzeichnis steht. Ich wollte es dir nur schriftlich geben. Deine Rosie', '{name}, I tidied up the planning office. From now on every building shows how many residents Fogwick needs for it. You have long had everything on the list. I just wanted you to have that in writing. Yours, Rosie') },
};
const T = {}, SCHRITTE = [], FOLGE = [], BRAUCH = [];   // T[typ] = { pop, b, q }
for (const p in LEITER_T) { SCHRITTE.push(+p); for (const w of LEITER_T[p].split(' ')) { const m = /^(\w+)(\*?)(?:<(\w+))?$/.exec(w); T[m[1]] = { pop: +p, b: m[3] || '', q: m[2] ? 1 : 0 }; FOLGE.push(m[1]); if (m[3] && !BRAUCH.includes(m[3])) BRAUCH.push(m[3]); } }
const LEISE = ['phonebox', 'sportsground', 'eisfl', 'feld', 'weide'];   // nie Überschrift: Deko, altes Sportplatz-Gebäude, Beiwerk
const S = () => window.G && G.S, BD = () => window.SIM ? SIM.BDEF : {}, KR = () => !!(window.KREATIV && KREATIV.an), spr = () => window.LANG === 'en' ? 'en' : 'de';
const fuell = (s, o) => { for (const k in o || {}) s = s.split('{' + k + '}').join(o[k]); return s; };
const tx = (o, p, l) => { const s = fuell(o[l || spr()] || o.de, p); return /^1 more residents/.test(s) ? s.replace('residents', 'resident') : s; };
const name = (t, l) => { if (l && l !== window.LANG) { const D = (window.I18N || {})[l] || {}; for (const k of ['s_b_', 'b_', 'w_b_', 'u_b_']) if (D[k + t]) return String(D[k + t]).split(' – ')[0]; } return String(safe(() => ui._bm.bName(t), '') || safe(() => G.name(t), t) || t).split(' – ')[0]; };
const an = s => { s = s || S(); return !!(s && s.fs && !s.fs.alles); };
const gast = () => !!(window.GAST40 || (window.BESUCH && BESUCH.visiting));   // Besuch in einer fremden Stadt: nur schauen
const story = () => !!(window.STORY && !KR() && S() && !S().flags.free);
const steht = t => S().b.some(b => b.t === t), da = t => S().fs.da.includes(t) || steht(t);
const hoch = () => Math.max(S().fs.max || 0, S().people.length);
// ---------- 2. Sperre ----------
const ALT = {};   // Regeln vor der Leiter: nur für die einmalige Übernahme alter Spielstände
function regeln() { const D = BD(); for (const t in T) { const d = D[t]; if (!d) continue; if (!ALT[t]) { ALT[t] = { tier: d.tier || 0, need: d.need || null }; d.tierA = d.tier || 0; }   // tierA: „Stufe-1-Laden“ für bauantrag.js
    const n = { fs: 1 }, a = ALT[t].need || {}; if (!T[t].q) n.pop = T[t].pop; if (T[t].b) n.b = T[t].b; if (a.quest) n.quest = a.quest; if (a.kids) n.kids = a.kids; d.need = n; d.tier = 0; d.stufe = 0; } }
const AUFG = { k2_bank: 'sparkasse', k3_motel: 'motel', k3_versammlung: 'square', k3_stadtbus: 'stadtbus' };   // verlangt die laufende Aufgabe ein Gebäude, ist es nie gesperrt (Netz für Test-Sprünge und sehr alte Stände)
const gefragt = t => !KR() && Object.values(AUFG).includes(t) && safe(() => AUFG[STORY.current.id] === t, false);
const popZu = t => hoch() < T[t].pop, bZu = t => !!T[t].b && !da(T[t].b);
const questZu = t => { const q = T[t].q && safe(() => BD()[t].need.quest, ''); return !!(q && story() && !S().story.done[q]); };
const kidsZu = t => { const k = safe(() => BD()[t].need.kids, 0); return !!k && S().people.filter(p => p.age < 14).length < k; };
function lock(t) {   // '' = frei, sonst Text-Schlüssel
  const E = T[t], d = E && BD()[t]; if (!d || !an() || !d.need || !d.need.fs /* Entwickler: „alle Gebäude“ */ || S().fs.frei.includes(t)) return '';
  if (window.BAUANTRAG && safe(() => BAUANTRAG.erlaubt(t), false)) return '';   // Milos Laden aus der Geschichte
  if (gefragt(t)) return ''; if (questZu(t)) return 's_req_spaeter'; if ((!(E.q && story()) && popZu(t)) || bZu(t)) return 's_fs_' + t; return kidsZu(t) ? 's_req_kids' : ''; }
const zu = t => { const E = T[t], d = E && BD()[t]; return !!(d && an() && d.need && d.need.fs && !S().fs.frei.includes(t) && !questZu(t) && ((!(E.q && story()) && popZu(t)) || bZu(t))); };   // von der Leiter gesperrt (nicht von einer Aufgabe)
function satz(t, l) { const E = T[t]; if (!an()) return tx(TX.sperre.pop, { n: E.pop }, l); const p = !(E.q && story()) && popZu(t), b = bZu(t); return tx(TX.sperre[p && b ? 'popBraucht' : b ? 'braucht' : 'pop'], { n: E.pop, a: E.b ? name(E.b, l) : '' }, l); }
for (const l of ['de', 'en']) for (const t in T) safe(() => Object.defineProperty(I18N[l], 's_fs_' + t, { get: () => satz(t, l), enumerable: false, configurable: true }));   // nicht aufzählbar: neuigkeiten.js liest alle Schlüssel
const warum = t => (T[t] && T[t].b && an() && bZu(t) && TX.warum[t] ? ' ' + tx(TX.warum[t]) : '');   // Zusatz für die große Karte: ein Satz zum Grund
const fortschritt = t => T[t] && an() && lock(t) && !questZu(t) ? popZu(t) ? [S().people.length, T[t].pop] : kidsZu(t) && !bZu(t) ? [S().people.filter(p => p.age < 14).length, BD()[t].need.kids] : null : null;
// ---------- 3. Laden und Übernahme ----------
function altFrei(t) {   // genau die Regeln von vorher (sim.js reqLock + Stufe)
  const s = S(), A = ALT[t], n = A && A.need; if (!A || A.tier > s.stage || (window.DEMO && DEMO.lock(t)) || (window.SCHULEN && SCHULEN.lock(t))) return false;
  if (t === 'stadtbus') return (+s.flags.kapitel || 1) >= 3 || !!s.flags.free; if (!n) return true;
  return !(n.quest && window.STORY && !s.flags.free && !s.story.done[n.quest]) && !(n.kids && s.people.filter(p => p.age < 14).length < n.kids && !steht(t)) && !(n.b && !steht(n.b)) && !(n.pop && s.people.length < n.pop && !steht(t)); }
function boot(s, fresh) {   // aus sim.js boot(), ganz am Ende
  bub(); karteWeg(false); if (!s) return; if (gast()) { s.fs = { v: 1, alles: 1 }; return; } const geld = KR() && KREATIV.geld;
  if (!s.fs || typeof s.fs !== 'object' || !(s.fs.alles || (Array.isArray(s.fs.frei) && Array.isArray(s.fs.da)))) {
    if (KR() && !(fresh && geld)) s.fs = { v: 1, alles: 1 };   // Kreativmodus und Welten von früher: alles bleibt frei
    else if (fresh) s.fs = { v: 1, max: 0, frei: [], da: [] };
    else { const frei = Object.keys(T).filter(t => BD()[t] && (safe(() => altFrei(t), false) || s.b.some(b => b.t === t) || safe(() => FLAECHE.liste(BD()[t].fl).length > 0 && !!BD()[t].fl, false)));
      s.fs = { v: 1, max: s.people.length, frei, da: BRAUCH.filter(t => s.b.some(b => b.t === t)) }; regeln(); pruefe(true); brief(); return; } }
  if (KR() && s.fs.alles) return; if (KR() && !geld) { s.fs = { v: 1, alles: 1 }; return; }
  regeln(); pruefe(true); }
function brief() { const z = naechstes(), p = z && z.t ? { b: name(z.t) } : null, w = x => window.pName ? pName(x) : x; safe(() => G.post.add({ kind: 'info', who: 'Rosie Crane', key: 'rosi', title: tx(TX.brief.briefAltTitel), lines: [w(tx(p ? TX.brief.briefAlt : TX.brief.briefAltAlles, p))], mood: 'idee' })); }
// ---------- 4. Takt: was ist neu frei? ----------
const REIHE = () => { const o = new Set(); for (const c of (window.G && G.CATS) || []) for (const t of c.items) o.add(t); return o; };   // was im Baumenü steht
function pruefe(still) {
  const s = S(), F = s && s.fs; if (!an() || !window.SIM) return; const n = s.people.length, vor = F.max; if (n > F.max) F.max = n;
  for (const t of BRAUCH) if (!F.da.includes(t) && steht(t)) F.da.push(t);
  const neu = [], im = REIHE(); for (const t of FOLGE) { if (F.frei.includes(t)) continue; const d = BD()[t]; if (!d || !d.need || !d.need.fs) continue; const quest = T[t].q && story();
    if (questZu(t) || (!quest && popZu(t)) || bZu(t) || kidsZu(t) || SIM.reqLock(t)) continue; F.frei.push(t); if (!quest && im.has(t) && !d.hidden) neu.push(t); }
  if (neu.length) { safe(() => { if (ui.open === 'build') ui.buildRefresh(true); }); if (!still) feier(neu, vor); } }
let feier = () => { };   // 70-FEIER, unten
// ---------- 5. Was kommt als Nächstes? ----------
function naechstes() {   // { t, mehr, pop, von, liste } · { t, a } (nur noch die Voraussetzung fehlt) · { ms } Meilenstein
  const s = S(); if (!an()) return s ? meilen() : null; const m = hoch(), im = REIHE(), of = FOLGE.filter(t => !s.fs.frei.includes(t) && im.has(t) && BD()[t] && !BD()[t].hidden && !questZu(t));
  const sp = of.filter(popZu); if (sp.length) { const pop = Math.min(...sp.map(t => T[t].pop)); return schritt(pop, sp, m); }
  const b = of.find(t => bZu(t) && !LEISE.includes(t)); if (b) return { t: b, a: T[b].b }; return meilen(); }
function schritt(pop, sp, m) { const l = sp.filter(t => T[t].pop === pop), ok = l.filter(t => !bZu(t) && !LEISE.includes(t)), t = ok[0] || l.find(x => !LEISE.includes(x)) || l[0]; return { t, pop, von: Math.max(0, ...SCHRITTE.filter(p => p <= m)), mehr: Math.max(0, l.filter(x => !bZu(x)).length - (ok[0] ? 1 : 0)), liste: l }; }
function offenB(ohne) { const s = S(), im = REIHE(), t = FOLGE.find(x => !s.fs.frei.includes(x) && im.has(x) && x !== ohne && !BD()[x].hidden && !questZu(x) && !(!(T[x].q && story()) && popZu(x)) && bZu(x) && !demoZu(x)); return t ? zeile(t) : ''; }   // schon genug Einwohner, es fehlt nur ein Bau
function meilen() { const s = S(), n = s.people.length; const z = window.FREIZIEL && FREIZIEL.naechst && !KR() ? safe(() => FREIZIEL.naechst(), null) : null; if (z) return { fz: z }; const ms = (Math.floor(n / 50) + 1) * 50; return { ms, von: ms - 50 }; }
function danach(pop) { const s = S(), im = REIHE(), sp = FOLGE.filter(t => !s.fs.frei.includes(t) && im.has(t) && !BD()[t].hidden && !questZu(t) && T[t].pop > pop && !LEISE.includes(t)); if (!sp.length) return ''; const p = Math.min(...sp.map(t => T[t].pop)), l = sp.filter(t => T[t].pop === p), st = STUFEN.find(x => x.pop === p); return tx(TX.anz.danach, { b: name(l.find(t => !bZu(t)) || l[0]) }) + (st ? ' (' + tx(st.n) + ')' : ''); }
const demoZu = t => !!(t && window.DEMO && safe(() => DEMO.lock(t), '')), plus = t => demoZu(t) ? ' (' + safe(() => window.t('s_req_demo'), '') + ')' : '';
function zeile(t, mehr) {   // „Noch 12 Einwohner bis Pizzeria“
  const n = Math.max(1, T[t].pop - S().people.length), b = name(t), p = !(T[t].q && story()) && popZu(t), v = bZu(t); if (p && v) return tx(TX.anz.popBraucht, { n, a: name(T[t].b), b }) + plus(t); if (v) return tx(TX.anz.braucht, { a: name(T[t].b), b }) + plus(t);
  if (p) return tx(mehr ? TX.anz.popMehr : n === 1 ? TX.anz.pop1 : TX.anz.pop, { n, b, m: mehr }) + plus(t); const k = lock(t) || safe(() => SIM.reqLock(t), ''); return b + (k ? ': ' + safe(() => window.t(k), '') : ''); }
const ziel = () => { const t = an() && S().fs.ziel; return t && T[t] && BD()[t] && !S().fs.frei.includes(t) ? t : ''; };
function merke(t) { if (!an() || !T[t]) return; S().fs.ziel = S().fs.ziel === t ? '' : t; sig = ''; mal(); safe(() => G.save()); }
// Hängt das Wachsen nur an Wohnungen? Dann sagt die Anzeige genau das, statt „Danach: …“
const wartet = () => { const q = S().queue || []; if (q.length < 3 || safe(() => SIM.freiWohn, 1)) return 0; return q.reduce((a, x) => a + ((x.members && x.members.length) || 1), 0); };
function rat() { const n = wartet(); return n ? tx(L('{n} Leute warten auf eine Wohnung. Bau ein Haus!', '{n} people are waiting for a home. Build a house!'), { n }) : ''; }
function stand() {   // eine Rechnung für Balken, Satz und Aufgaben-Fenster
  const s = S(); if (!s || gast() || (KR() && !KREATIV.geld)) return null; const n = s.people.length, k = v => Math.max(0, Math.min(1, v)), z = ziel(), N = naechstes(); if (!N) return null; const nTx = N.t ? zeile(N.t, N.mehr) : N.fz ? N.fz.t : tx(TX.anz.meilenstein, { n: N.ms });
  const nK = N.pop ? k((n - N.von) / (N.pop - N.von)) : N.a ? 1 : N.fz ? k(N.fz.cur / N.fz.max) : k((n - N.von) / 50);
  if (z) return { ziel: 1, t: z, s: zeile(z), k: k(n / T[z].pop), unter: rat() || nTx };
  return { t: N.t || '', s: nTx, k: nK, unter: rat() || (N.pop ? offenB(N.t) || danach(N.pop) : ''), alles: !N.t && an() }; }
// ---------- 6. Anzeige: Balken an der Einwohnerzahl, Satz beim Antippen, Zeile im Aufgaben-Fenster ----------
const PAP = 'background:linear-gradient(#f7e8c4,#f1dcab);border:3px solid #8a5228;color:#3a2410;box-shadow:0 0 0 2px #5a3010,inset 0 2px 0 #fff6dc,0 4px 0 1px rgba(45,22,6,.4)';
const css = document.createElement('style'); css.textContent = `#hband .seg.fs-seg{position:relative;align-self:stretch;cursor:pointer}
#fs-balken{position:absolute;left:0;right:0;bottom:1px;height:5px;box-sizing:border-box;background:#e0c890;border:1px solid #5a3010;border-radius:2px;overflow:hidden}#fs-balken[hidden]{display:none}#fs-balken u{display:block;height:100%;width:100%;transform-origin:0 0;transform:scaleX(0);background:#4e9a3a;box-shadow:inset 0 1px 0 #8ed06a}#fs-balken.z u{background:#d9951e;box-shadow:inset 0 1px 0 #ffd98a}
#hband .seg.fs-seg:not(.leer)>img,#hband .seg.fs-seg:not(.leer)>b{transform:translateY(-3px)}
#fs-satz{position:fixed;z-index:60;${PAP};border-radius:10px;box-sizing:border-box;width:max-content;max-width:min(calc(100vw - 16px),330px);padding:7px 11px 8px;font-size:16px;line-height:1.2;pointer-events:none}#fs-satz small{display:block;margin-top:3px;font-size:13px;line-height:1.2;color:#6b4a24}
#sheet .fs-zeile{display:grid;grid-template-columns:52px minmax(0,1fr);gap:2px 10px;align-items:center;margin:0 0 8px;padding:6px 10px 7px 7px;background:#fffaf0;border:2px solid #c9a46a;border-radius:9px;box-shadow:inset 0 3px 0 #6fd08a;color:#3a2410;text-align:left}#sheet .fs-zeile.z{border-color:#d9951e;box-shadow:inset 0 3px 0 #f6c843}
#sheet .fs-zeile .fs-b{grid-row:1/5;width:52px;height:46px;display:flex;align-items:center;justify-content:center;background:#8a8070;border:2px solid #4a2a12;border-radius:7px;overflow:hidden;box-sizing:border-box;padding:0;cursor:pointer;min-height:0}#sheet .fs-zeile .fs-b img{max-width:46px;max-height:40px;image-rendering:pixelated;filter:brightness(0) opacity(.45)}#sheet .fs-zeile .fs-b.st{background:#fff1cf;cursor:default}#sheet .fs-zeile .fs-b.st img{filter:none}
#sheet .fs-zeile small{font-size:13px;line-height:1.15;color:#7a5a2c;display:flex;justify-content:space-between;align-items:center;gap:8px}#sheet .fs-zeile b{font-weight:400;font-size:16px;line-height:1.15}#sheet .fs-zeile .fs-bar{height:7px;border-radius:3px;background:#e0cfa8;overflow:hidden}#sheet .fs-zeile .fs-bar i{display:block;height:100%;background:#6fd08a}#sheet .fs-zeile.z .fs-bar i{background:#e8a030}#sheet .fs-zeile span.d{font-size:13px;line-height:1.15;color:#7a5a2c}
#sheet .fs-zeile .fs-x{flex:none;min-height:28px;padding:1px 9px;font:inherit;font-size:13px;line-height:1.1;color:#4a2a12;background:#fbecc8;border:2px solid #c9a46a;border-radius:7px;cursor:pointer}
#sheet.bm2 .bm-det .fs-lk{grid-column:1/-1;margin:0;color:#a8321f}@media (max-width:899px),(max-height:559px){#sheet.bm2 .bm-det.zu .kb,#sheet.bm2 .bm-det.zu .au{display:none}}
#sheet.bm2 .bm-det .star.zl{font-size:13px!important;line-height:1.05;padding:2px 6px;max-width:118px;white-space:normal}#sheet.bm2 .bm-det .star.zl.an{background:#ffd98a;border-color:#b8741a}`;
document.head.appendChild(css);
let sig = '', bal = null, bubT = 0;
function mal() {
  const p = $('hpop'), seg = p && p.parentNode; if (!seg) return; if (!bal) { seg.classList.add('fs-seg'); bal = document.createElement('i'); bal.id = 'fs-balken'; bal.appendChild(document.createElement('u')); seg.appendChild(bal); }
  const st = stand(), x = st ? Math.round(st.k * 100) + '|' + (st.ziel | 0) + '|' + st.s : '-'; if (x === sig) return; sig = x; bal.hidden = !st; seg.classList.toggle('leer', !st); if (!st) return; bal.classList.toggle('z', !!st.ziel); bal.firstChild.style.transform = 'scaleX(' + Math.max(0.04, st.k).toFixed(3) + ')'; seg.title = st.s; const b = $('fs-satz'); if (b) b.innerHTML = satzHtml(st); }
const satzHtml = st => esc((st.ziel ? tx(TX.anz.meinZiel) + ': ' : '') + st.s) + (st.unter ? '<small>' + esc(st.unter) + '</small>' : '');
const hind = ohne => { const o = []; for (const e of document.querySelectorAll('#hband,#goal,#khud,#klern,#sheet,#kdlg,#place,#tbar,#dock,#toasts>*,#banner>*,#zb-te,#zb-pille,#zb-meld.an,#kfix,#kpins,#kfol,#kwhy,#hinfo,#gb-card,.fd-card,#tapsnd,.ksnd,#fs-satz,#fs-karte,button')) { if (e === ohne || ohne.contains(e) || e.hidden) continue; const r = e.getBoundingClientRect(); if (r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden') o.push(r); } return o; };   // was gerade am Bildschirm liegt
const passt = (R, x, y, w, h) => x >= 4 && y >= 4 && x + w <= innerWidth - 4 && y + h <= innerHeight - 4 && !R.some(r => r.left < x + w + 3 && r.right > x - 3 && r.top < y + h + 4 && r.bottom > y - 4);
function legen(el, xs, ys, starr) {   // auf den ersten freien Fleck; liegt es schon frei, bleibt es liegen
  const R = hind(el), w = el.offsetWidth, h = el.offsetHeight, q = el.getBoundingClientRect(); if (!starr && el._l && passt(R, q.left, q.top, w, h)) return true; let P = null;
  for (const y of ys(h)) { for (const x of xs(w)) if (passt(R, x, y, w, h)) { P = [x, y]; break; } if (P) break; } if (!P) return false; el._l = 1; el.style.left = Math.round(P[0]) + 'px'; el.style.top = Math.round(P[1]) + 'px'; return true; }
const reihe_ = (a, b, d) => { const o = []; for (let v = a; d > 0 ? v <= b : v >= b; v += d) o.push(v); return o; };
function bub() { clearInterval(bubT); const b = $('fs-satz'); if (b) b.remove(); }
function zeige() { const st = stand(), p = $('hpop'); if (!st || !p) return false; if ($('fs-satz')) { bub(); return true; } bub(); const b = document.createElement('div'); b.id = 'fs-satz'; b.setAttribute('role', 'status'); b.innerHTML = satzHtml(st); document.body.appendChild(b);
  const r = p.parentNode.getBoundingClientRect(), un = $('hband').getBoundingClientRect().bottom + 8, mitte = w => Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2));
  const l = neu => { if (!legen(b, w => [mitte(w), innerWidth - w - 8, 8], () => reihe_(un, innerHeight * 0.6, 6), neu) && neu) { b.style.left = Math.round(mitte(b.offsetWidth)) + 'px'; b.style.top = Math.round(un) + 'px'; } }; l(true);
  const t0 = performance.now(), of = ui.open; safe(() => window.SND && SND.play('klick')); bubT = setInterval(() => { if (performance.now() - t0 > 4000 || ui.open !== of || $('kdlg')) bub(); else l(false); }, 200); return true; }
function html() {   // feste erste Zeile im Aufgaben-Fenster (ui.js goals)
  const st = stand(); if (!st) return ''; const bild = st.t ? '<button type="button" class="fs-b" data-fs="auf" aria-label="' + esc(name(st.t)) + '"><img src="' + safe(() => ui._bm.thumb(st.t), '') + '" alt=""></button>' : '<span class="fs-b st"><img src="' + safe(() => SKIN.iconUrl('person').url, '') + '" alt="" style="width:26px"></span>';
  return '<div class="fs-zeile' + (st.ziel ? ' z' : '') + '" data-fst="' + esc(st.t) + '">' + bild + '<small><span>' + esc(tx(st.ziel ? TX.anz.meinZiel : TX.anz.zeileTitel)) + '</span>' + (st.ziel ? '<button type="button" class="fs-x" data-fs="los">' + esc(tx(TX.anz.meinZielAus)) + '</button>' : '') + '</small><b>' + esc(st.s) + '</b><span class="fs-bar"><i style="width:' + Math.round(st.k * 100) + '%"></i></span><span class="d">' + esc(st.alles && !st.unter ? tx(TX.anz.alles) : st.unter || '') + '</span></div>'; }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#sheet .fs-zeile [data-fs]'); if (!b) return; e.stopPropagation(); safe(() => window.SND && SND.play('klick')); const t = b.closest('.fs-zeile').dataset.fst; if (b.dataset.fs === 'los') { merke(t); const bd = document.querySelector('#sheet .body'), y = bd ? bd.scrollTop : 0; ui.goals(); const b2 = document.querySelector('#sheet .body'); if (b2) b2.scrollTop = y; } else auf(t); }, true);
function auf(t) { safe(() => ui.close()); setTimeout(() => safe(() => ui.buildZeig(t)), 40); }
const sternHtml = t => { const z = S().fs.ziel === t; return '<button class="ghost star zl' + (z ? ' an' : '') + '" id="bmziel">' + (z ? '★ ' : '☆ ') + esc(tx(z ? TX.anz.meinZielAus : TX.anz.meinZielAn)) + '</button>'; };   // baumenu.js: Stern bei gesperrten Gebäuden
// ==================== 70-FEIER: ein Kärtchen, das wartet · Zeile im Tagebuch · Fogwick Gazette am nächsten Morgen ====================
// S.fs.k = { t: [Typen], b: Voraussetzung } wartet auf Ruhe (nichts in der Hand, kein Fenster, kein Dialog, kein Film) · S.fs.z = Meldung für die Gazette
const FTX = {
  feier: { titel: L('Neu im Baumenü', 'New in the build menu'), titelStufe: L('Fogwick ist jetzt {s}', 'Fogwick is now a {s}'), grundPop: L('{n} Leute nennen Fogwick ihr Zuhause.', '{n} people call Fogwick home.'), grundBau: L('Dein Bau macht es möglich: {a}.', 'Your own building made this possible: {a}.'), liste1: L('Jetzt baubar: {b}', 'Now available: {b}'), liste2: L('Jetzt baubar: {b} und {c}', 'Now available: {b} and {c}'), liste3: L('Jetzt baubar: {b}, {c} und {d}', 'Now available: {b}, {c} and {d}'), mehr: L('und {n} weitere', 'and {n} more'), knopf: L('Ansehen', 'Show me'), spaeter: L('Später', 'Later'), chronik: L('Tag {t}: {b} freigeschaltet ({n} Einwohner)', 'Day {t}: {b} unlocked ({n} residents)') },
  pop: [L('{n} Einwohner! Im Rathaus spricht man schon von {b}.', '{n} residents! Word at the town hall is: {b} next.'), L('Fogwick wächst auf {n} Köpfe. Platz für {b} wäre jetzt da.', 'Fogwick grows to {n} souls. There is room for {b} now.'), L('Die Gazette zählt nach: {n}. Wer baut {b}?', 'The Gazette counted twice: {n}. Who will build {b}?')],
  stufe: L('Es ist amtlich: Fogwick ist {s}. Das Ortsschild bekommt frische Farbe.', 'It is official: Fogwick is a {s}. The town sign gets a fresh coat of paint.'),
};
const KARTE_MS = 6000; let kEl = null, kSeit = 0, kZeit = 0, ruheS = 0, finger = 0, fingerT = -1e9;
for (const ev of ['pointerdown', 'pointerup', 'pointercancel']) addEventListener(ev, e => { finger = ev === 'pointerdown' && !(kEl && kEl.contains(e.target)) ? 1 : 0; fingerT = performance.now(); }, true);
const inHand = () => !!(G.ghost || G.tool || SIM.movingB), ruhig = () => !document.hidden && !finger && performance.now() - fingerT > 700 && !inHand() && !ui.open && !G.dialogOpen && !(window.STORY && STORY.showing) && !(window.REGIE && REGIE.busy) && !(G.cine && G.cine.on) && !(window.FOTO && FOTO.on) && !(S().flags || {}).arrival
  && !document.querySelector('#kdlg,#sfb-panel,.fd-card,#zb-decke,#eof.on,#ldr,#tippwahl') && !document.body.classList.contains('kregie') && !document.body.classList.contains('dlg-open');
const kopf = l => l.slice().sort((a, b) => T[b].pop - T[a].pop || FOLGE.indexOf(a) - FOLGE.indexOf(b)).filter((t, i, A) => !LEISE.includes(t) || A.every(x => LEISE.includes(x)));   // höchster Schritt zuerst, ohne Beiwerk
const stufeZu = l => { const i = Math.max(-1, ...l.map(t => STUFEN.findIndex(x => x.pop === T[t].pop && x.pop > 0))); return i > 0 && safe(() => ORTAUF.ziel() > i, false) ? i : 0; };   // nur, wenn Fogwick die Ortsstufe wirklich hat
feier = (neu, vor) => { const s = S(), F = s.fs, gr = t => T[t].b && T[t].pop <= vor ? T[t].b : BD()[t].req === 'baeckerei' ? 'baeckerei' : '', b = neu.every(gr) ? gr(neu[0]) : ''; if (F.k) { F.k.t.push(...neu.filter(t => !F.k.t.includes(t))); if (!b) F.k.b = ''; } else F.k = { t: neu.slice(), b };
  if (KR()) return; const K = kopf(neu); if (!K.length) return; F.z = { t: K[0], n: s.people.length, d: s.day, st: stufeZu(neu) }; safe(() => { const L0 = Array.isArray(s.tagebuch) ? s.tagebuch : (s.tagebuch = []); L0.push({ k: 'FS.' + s.people.length + '.' + K.join('-'), d: s.day, c: +s.flags.kapitel || 1 }); }); };
const aufz = (l, max, sp) => l.length <= max ? l.map(t => name(t, sp)).join(', ') : l.slice(0, max - 1).map(t => name(t, sp)).join(', ') + ' ' + tx(FTX.feier.mehr, { n: l.length - max + 1 }, sp);
function karteBau() {
  const F = S().fs, l = kopf(F.k.t), st = stufeZu(F.k.t), n = l.length, N = l.slice(0, 3).map(t => name(t)), li = n === 1 ? ['liste1', { b: N[0] }] : n === 2 ? ['liste2', { b: N[0], c: N[1] }] : n === 3 ? ['liste3', { b: N[0], c: N[1], d: N[2] }] : ['liste1', { b: aufz(l, 3) }];
  const e = document.createElement('div'); e.id = 'fs-karte'; e.setAttribute('role', 'status'); e.dataset.t = l.join(' '); const sn = tx(STUFEN[st].n), stern = '<img class="fs-st" src="' + safe(() => SKIN.iconUrl('star').url, '') + '" alt="">';
  e.innerHTML = '<div class="fs-bild"><img src="' + safe(() => ui._bm.thumb(l[0]), '') + '" alt=""><em>' + esc(tx({ de: 'NEU', en: 'NEW' })) + '</em>' + stern + stern + stern + '</div><div class="fs-tx"><small>' + esc(st ? tx(FTX.feier.titelStufe, { s: spr() === 'en' ? sn.toLowerCase() : sn }) : tx(FTX.feier.titel)) + '</small><b>' + esc(name(l[0])) + '</b><p>' + esc(F.k.b ? tx(FTX.feier.grundBau, { a: name(F.k.b) }) : tx(FTX.feier.grundPop, { n: S().people.length })) + '</p>' + (n > 1 ? '<p class="li">' + esc(tx(FTX.feier[li[0]], li[1])) + '</p>' : '') + '</div><button type="button" class="fs-ok">' + esc(tx(FTX.feier.knopf)) + '</button><button type="button" class="fs-zu" aria-label="' + esc(tx(FTX.feier.spaeter)) + '" title="' + esc(tx(FTX.feier.spaeter)) + '">×</button>';
  const im = e.querySelector('.fs-bild>img'), fit = () => { const w = im.naturalWidth, h = im.naturalHeight; if (!w) return; const B = innerWidth >= 900 && innerHeight >= 560 ? 132 : 84, k = Math.max(1, Math.floor(Math.min(B / w, B * 0.85 / h))); im.style.width = w * k + 'px'; im.style.height = h * k + 'px'; }; im.onload = fit; if (im.complete) fit();
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'wheel']) e.addEventListener(ev, x => x.stopPropagation(), { passive: true });
  e.addEventListener('click', x => { x.stopPropagation(); const b = x.target.closest('button'); if (!b) return; safe(() => window.SND && SND.play('klick')); const t = l[0]; karteWeg(true); if (b.classList.contains('fs-ok')) auf(t); }); return e; }
function karteWeg(fertig) { if (kEl) { const e = kEl; kEl = null; e.classList.add('aus'); setTimeout(() => e.remove(), fertig ? 260 : 0); } if (fertig && an()) S().fs.k = null; ruheS = 0; }
const kLage = e => { e.classList.remove('eng'); const ys = h => reihe_(innerHeight - h - 8, 56, -8), xs = w => [8, (innerWidth - w) / 2, innerWidth - w - 8]; if (legen(e, xs, ys)) return true; e.classList.add('eng'); return legen(e, xs, ys); };
function karteTakt() {
  if (!an() || !window.ui || !G.BDEF) { if (kEl) karteWeg(false); return; } const F = S().fs, now = performance.now();
  if (F.k && !(F.k.t = (F.k.t || []).filter(t => T[t])).length) F.k = null;
  if (kEl) { if (!F.k || inHand() || ui.open || $('kdlg') || G.dialogOpen || document.body.classList.contains('kregie')) return karteWeg(kZeit > 3000 || !F.k); const da_ = kLage(kEl); kEl.style.visibility = da_ ? '' : 'hidden'; if (da_ && !document.hidden) kZeit += Math.min(400, now - kSeit); kSeit = now; if (kZeit >= KARTE_MS) karteWeg(true); return; }   // Lesezeit zählt nur, solange sie zu sehen ist
  if (!F.k) return; if (!ruhig()) { ruheS = 0; return; } if (!ruheS) ruheS = now; if (now - ruheS < 1200) return;
  bub(); const e = karteBau(); e.style.visibility = 'hidden'; document.body.appendChild(e); if (!kLage(e)) { e.remove(); ruheS = now; return; } e.style.visibility = ''; kEl = e; kZeit = 0; kSeit = now; API.zahl++; safe(() => window.SND && SND.play('aufgabe')); }
function gazette() { const s = S(), F = s && s.fs, z = F && F.z; if (!z || KR() || !(s.day > z.d) || s.time * 24 < 7) return; F.z = null; if (!T[z.t]) return; const m = l => 'Fogwick Gazette: ' + (z.st ? tx(FTX.stufe, { s: l === 'en' ? STUFEN[z.st].n.en.toLowerCase() : STUFEN[z.st].n.de }, l) : tx(FTX.pop[z.n % FTX.pop.length], { n: z.n, b: name(z.t, l) }, l)); safe(() => NEWS.add({ k: 'leiter_gz', cat: 'meldung', ic: 'fest', col: 'blau', t: { de: m('de'), en: m('en') } })); }
function tagebuch(k) { const p = String(k).split('.'); if (p[1] === 'lb') return window.ERTRAG && T[p[2]] ? ERTRAG.tagebuch(p[2]) : null; /* 71-ERTRAG */ const l = (p[2] || '').split('-').filter(t => T[t]); if (!l.length) return null; const z = tx(FTX.feier.chronik, { t: '', b: aufz(l, 4), n: p[1] }).replace(/^[^:]*:\s*/, ''); return { blocks: [{ who: '', lines: [z] }], kurz: z, kurzX: z, who: '' }; }   // Tag steht im Tagebuch schon daneben
css.textContent += `#fs-karte{position:fixed;z-index:19;${PAP};border-color:#b8741a;border-radius:11px;box-sizing:border-box;width:min(348px,calc(100vw - 16px));padding:9px 10px 10px;display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 11px;align-items:center;font-family:inherit;text-align:left;animation:fsRein .35s ease-out}
#fs-karte.aus{opacity:0;transform:translateY(8px);transition:opacity .22s,transform .22s;pointer-events:none}@keyframes fsRein{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
#fs-karte .fs-bild{position:relative;align-self:center;display:flex;align-items:center;justify-content:center;min-width:76px;min-height:66px;padding:5px;background:#6a9a55;border:2px solid #4a2a12;border-radius:7px;box-shadow:inset 0 0 0 2px #86b56c}#fs-karte .fs-bild>img{image-rendering:pixelated;display:block}#fs-karte .fs-bild em{position:absolute;left:-7px;top:-6px;padding:1px 7px;font-style:normal;font-size:12px;line-height:1.25;background:#e8485a;color:#fff;border-radius:3px;box-shadow:0 2px 0 #7a1a1a}
#fs-karte .fs-bild .fs-st{position:absolute;width:13px;height:13px;image-rendering:pixelated;opacity:0;animation:fsStern 1.5s ease-out .3s 2}#fs-karte .fs-st:nth-of-type(2){right:-6px;top:-7px}#fs-karte .fs-st:nth-of-type(3){right:4px;bottom:-6px;animation-delay:.65s}#fs-karte .fs-st:nth-of-type(4){left:-7px;bottom:8px;animation-delay:1s}@keyframes fsStern{0%{opacity:0;transform:scale(.3)}35%{opacity:1;transform:scale(1.25)}100%{opacity:0;transform:scale(.8) translateY(-7px)}}
#fs-karte .fs-tx{min-width:0;padding-right:26px}#fs-karte small{display:block;font-size:13px;line-height:1.15;color:#8a4a10}#fs-karte b{display:block;font-weight:400;font-size:20px;line-height:1.1;color:#7a3d10;overflow-wrap:anywhere}#fs-karte p{margin:3px 0 0;font-size:14px;line-height:1.2}#fs-karte p.li{color:#6b4a24;font-size:13px}
#fs-karte .fs-ok{grid-column:1/-1;min-height:42px;margin-top:4px;padding:2px 12px;font-family:inherit;font-size:17px;color:#3a2410;background:linear-gradient(#ffd98a,#eab04a);border:2px solid #8a5228;border-radius:8px;cursor:pointer}#fs-karte .fs-zu{position:absolute;right:5px;top:5px;width:34px;min-height:34px;padding:0;font-family:inherit;font-size:20px;line-height:1;color:#6b3a12;background:none;border:0;box-shadow:none;cursor:pointer}
#fs-karte.eng{width:min(300px,calc(100vw - 16px));grid-template-columns:auto minmax(0,1fr) auto;padding:5px 7px;gap:2px 8px}#fs-karte.eng .fs-bild{min-width:52px;min-height:44px;padding:2px}#fs-karte.eng .fs-bild>img{max-width:60px;max-height:44px;object-fit:contain}#fs-karte.eng p{display:none}#fs-karte.eng .fs-tx{padding-right:0}#fs-karte.eng b{font-size:16px}#fs-karte.eng .fs-ok{grid-column:auto;margin:0;min-height:40px;font-size:15px}#fs-karte.eng .fs-zu{display:none}
@media (max-height:520px){#fs-karte{width:min(392px,calc(100vw - 16px));grid-template-columns:auto minmax(0,1fr) auto}#fs-karte .fs-ok{grid-column:auto;margin:24px 0 0;align-self:end}}
@media (prefers-reduced-motion:reduce){#fs-karte,#fs-karte .fs-st{animation:none}}`;
const API = window.LEITER = { zahl: 0, tagebuch, get karte() { return kEl; }, _ruhig: () => ruhig(), T, SCHRITTE, STUFEN, TX, tx, name, lock, zu, an, satz, warum, fortschritt, boot, pruefe, naechstes, stand, ziel, merke, zeige, html, mal, auf, sternHtml, popZu: t => an() && !S().fs.frei.includes(t) && popZu(t),
  hoch(n) { if (an() && Number.isInteger(n) && n > S().fs.max && n < 1e5) S().fs.max = n; }, sprung(n) { if (an()) { S().fs.max = Math.max(S().fs.max, n); pruefe(true); } },   // hoch: Stand vom Gastgeber · sprung: Test-Menü (Kapitel übersprungen)
  paket: p => FOLGE.filter(t => T[t].pop === p && BD()[t] && !BD()[t].hidden), meilenstein: n => SCHRITTE.find(v => v > n), regeln, ALT };
regeln();
setInterval(() => { if (!S()) return; safe(() => { pruefe(); mal(); gazette(); }); }, 600); setInterval(() => { if (S()) safe(karteTakt); }, 250);
addEventListener('resize', bub);
})();
