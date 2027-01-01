// ertrag71.js – 71-ERTRAG: Klassen, Zugpferd-Bonus mit Sättigung, neue Preise, erstes Liebhaberstück (Plan: Fable, „Freischalten Konzept.md“ Abschnitt 3 und 5).
// Eine Rechnung für alles: ERTRAG.f(b) = Faktor auf den Ertrag. sim.js (SIM.zf) nimmt ihn für Pacht, Stadtbetrieb, Verkauf, Pächter-, Chef- und Firmen-Anteil; jede Anzeige liest dieselben Zahlen.
// Nur Bonus, nie Abzug: die ersten floor(Einwohner / satt) + 1 laufenden Betriebe einer Art (älteste zuerst) bekommen ihn, ohne Lieferant zur Hälfte. Alle weiteren laufen wie immer.
// Das Kunden-Soll (ERTRAG.soll) ist Anzeige und Obergrenze des Bonus je Tag; DB(b).exp bleibt für alle Rechnungen beim alten Wert (sonst verdient ein Stadtbetrieb mit wenig Kunden weniger als früher).
// Unter 30 Einwohnern (höchster Stand) gibt es keinen Bonus: Kapitel 1 bleibt, wie es ist.
// Preise: b.pn = 1 steht an Gebäuden zum neuen Preis; alle anderen rechnen überall (Abriss, Kaufpreis, Pacht-Einlage) mit dem alten (SIM.preisVon).
// Spielstand: S.er71 = { v, lb: [Liebhaber-Arten, die es schon einmal gab] }.
// Muss nach allen Gebäude-Dateien und leiter69.js, aber VOR ui.js laden (ui.js startet das Spiel). Texte: texte.json „klassen“ und „ertrag“.
(() => {
'use strict';
const L = (de, en) => ({ de, en }), safe = (f, d) => { try { return f(); } catch (e) { return d; } }, esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ZUG = {   // Typ: [Faktor, 1 je x Einwohner, Lieferanten (einer reicht), neuer Preis, Kunden-Soll Stufe 1]
  supermarkt: [1.3, 50, ['spedition']], baumarkt: [1.2, 80, []], wirtshaus: [1.4, 70, ['metzgerei', 'brauerei'], 2600, 20], pizzeria: [1.6, 60, [], 2000, 20], videothek: [1.3, 80, []], kino: [1.5, 120, ['suesswaren'], 3200, 20],
  diner: [1.5, 90, ['metzgerei'], 2400, 20], tankstelle: [1.3, 100, []], moebelhaus: [1.4, 150, [], 3000], disco: [1.5, 150, ['getraenkemarkt'], 3400, 20], spielhalle: [1.5, 120, [], 3600, 22], computers: [1.4, 150, [], 2600] };
const KL = {}, AB = 30, LIEB = 2; for (const [k, l] of Object.entries({
  wohnen: 'wohnwagen huette siedlung studentenheim seniorenheim bungalow reihenhaus apartments villa',
  grund: 'kiosk imbiss gemischt baeckerei farmstand salon cafe waschsalon spedition autohaendler pharmacy motel getraenkemarkt taxi handwerk carwash',
  zug: Object.keys(ZUG).join(' '),
  handwerk: 'feld weide hof huehner saegewerk orchard schreinerei muehle molkerei metzgerei imkerei steinbruch baufirma werkstatt gaertnerei landhandel strickerei roesterei fischteich landmaschinen druckerei brauerei',
  liebhaber: 'eisdiele rollschuh florist sportsground sportfl eisfl bowling records minigolf vet suesswaren spielladen comics modeladen bmx photo skatepark lido',
  dienst: 'park marktfl arzt polizei spielplatz kindergarten schule fireshed feuerwehr friedhof square sparkasse postoffice grange bauhof library chapel hauptschule stadtbus hangout campusfl',
  gross: 'grossmarkt jahrmarkt kornspeicher wildpark kaufhaus wasserkraft viehmarkt theater abfuellwerk spielfabrik tvsender' })) for (const t of l.split(' ')) KL[t] = k;
const TX = {
  wohnen: [L('Wohnhaus', 'Home'), L('Bringt Miete, Tag für Tag. Die sicherste Einnahme der Stadt.', 'Brings in rent, day after day. The town\'s steadiest income.')],
  grund: [L('Grundversorger', 'Everyday shop'), L('Billig und sicher. Läuft fast überall, bringt aber wenig.', 'Cheap and safe. Works almost anywhere, but earns little.')],
  zug: [L('Zugpferd', 'Crowd-puller'), L('Verdient viel, wenn genug Leute da sind. Zu viele davon teilen sich die Kundschaft.', 'Earns a lot when enough people live here. Too many of them share the same customers.')],
  handwerk: [L('Handwerk', 'Trade'), L('Gibt Arbeit und beliefert andere. Gut nur mit Abnehmern.', 'Creates jobs and supplies others. Only as good as its buyers.')],
  liebhaber: [L('Liebhaberstück', 'Town favorite'), L('Wenig Geld, viel Herz. Macht Leute glücklich und Fogwick bekannt.', 'Little money, lots of heart. Makes people happy and puts Fogwick on the map.')],
  dienst: [L('Dienst', 'Service'), L('Kostet Unterhalt und verdient nichts. Ohne ihn zieht aber niemand her.', 'Costs upkeep and earns nothing. But nobody moves here without it.')],
  gross: [L('Großbau', 'Landmark'), L('Teuer, groß, einmalig. Ein Ziel für lange Abende.', 'Costly, huge, one of a kind. A goal for long evenings.')],
  kunden: L('Kunden am Tag: bis {n}', 'Customers a day: up to {n}'), satt: L('Fogwick verträgt gerade {n} davon', 'Fogwick can keep {n} of these busy right now'),
  voll: L('Fogwick hat schon {d} davon. Noch eins läuft normal, ohne Bonus.', 'Fogwick already has {d} of these. One more runs at normal income, without a bonus.'),
  an: L('Läuft als Zugpferd: +{p} % Ertrag', 'Running as a crowd-puller: +{p}% income'), halb: L('Halber Bonus: Es fehlt ein Lieferant ({a}).', 'Half bonus: a supplier is missing ({a}).'),
  aus: L('Läuft normal: Für so viele ist Fogwick noch zu klein.', 'Running at normal income: Fogwick is still too small for this many.'), ruht: L('Kein Bonus, solange hier niemand arbeitet.', 'No bonus while nobody runs this place.'),
  erstes: L('Das erste Mal in Fogwick: {b}. +{n} Ansehen', 'A first for Fogwick: {b}. +{n} renown') };
const S = () => window.G && G.S, tx = (o, p) => { let s = o[window.LANG === 'en' ? 'en' : 'de']; for (const k in p || {}) s = s.split('{' + k + '}').join(p[k]); return s; };
const oder = l => l.map(t => LEITER.name(t)).join(window.LANG === 'en' ? ' or ' : ' oder ');
// ---------- Preise (einmal beim Laden, vor KREATIV.oeffnen: das freie Bauen setzt sie danach auf 0) ----------
for (const t in ZUG) { const d = SIM.BDEF[t], z = ZUG[t]; if (!d || !z[3]) continue; const alt = d.cost; for (const x of new Set([d].concat(d.lvs || []))) { x.preisAlt = alt; x.cost = z[3]; } }
// ---------- die eine Rechnung ----------
const laeuft = b => !b.closed && !b.ohneWeg && b.betrieb !== 'leer', alt = (a, b) => (a.built || 0) - (b.built || 0) || a.id - b.id, r2 = v => Math.round(v * 100) / 100;
const gross = () => { const s = S(); return Math.max(s.people.length, (s.fs && s.fs.max) || 0) >= AB; };   // ab Markt
const platz = t => Math.floor(S().people.length / ZUG[t][1]) + 1;   // so viele dieser Art trägt die Stadt
const satz = t => { const z = ZUG[t], ok = !z[2].length || S().b.some(b => z[2].includes(b.t) && laeuft(b)); return { f: ok ? z[0] : r2(1 + (z[0] - 1) / 2), halb: !ok }; };
let M = null, sig = '';   // Ergebnis je Betrieb; neu bei jeder Buchung (sim.js bookDay) und wenn sich Stadt, Tag oder Einwohner ändern
function karte() { const s = S(), k = s.day + ':' + s.b.length + ':' + s.people.length; if (M && M.s === s && k === sig) return M; sig = k; const m = new Map(), je = {}; m.s = s; M = m; if (!gross()) return m;
  for (const b of s.b) if (ZUG[b.t] && laeuft(b)) (je[b.t] || (je[b.t] = [])).push(b);
  for (const t in je) { const f = satz(t).f, n = platz(t); je[t].sort(alt).slice(0, n).forEach(b => m.set(b.id, f)); } return m; }
const f = b => b && ZUG[b.t] && S() ? karte().get(b.id) || 1 : 1;
function neu(t) {   // was brächte ein weiteres Gebäude dieser Art? { f, n: verträgt, da: stehen schon, voll, halb }
  const z = ZUG[t]; if (!z || !S()) return null; const n = platz(t), da = S().b.filter(b => b.t === t).length, x = satz(t); return { f: da < n && gross() ? x.f : 1, n, da, voll: da >= n, halb: x.halb && da < n }; }
const soll = b => { const d = typeof b === 'string' ? SIM.BDEF[b] : SIM.DB(b), t = typeof b === 'string' ? b : b.t, z = ZUG[t]; return !d || !d.exp ? 0 : z && z[4] ? Math.round(d.exp * z[4] / SIM.BDEF[t].exp) : d.exp; };
const gew = t => { const d = SIM.BDEF[t], x = neu(t); return Math.round((d.gewinn || 0) * (x ? x.f : 1)); };   // „Ertrag“ auf der Baukarte
// ---------- Erstes Liebhaberstück ----------
const geld = () => !(window.KREATIV && KREATIV.an) || !!KREATIV.geld, lieb = t => KL[t] === 'liebhaber' && t !== 'sportfl' && t !== 'eisfl';
function boot(s, fresh) { M = null; if (!s || (s.er71 && Array.isArray(s.er71.lb))) return; s.er71 = { v: 1, lb: fresh ? [] : Object.keys(KL).filter(t => lieb(t) && (s.b.some(b => b.t === t) || (s.stat && s.stat['built_' + t]))) }; }   // alte Stände: was es schon gab, zählt als gewesen
function gebaut(b) { M = null; const s = S(), t = b.t; if (!lieb(t) || !s.er71 || s.er71.lb.includes(t)) return; s.er71.lb.push(t); if (!geld() || window.GAST40) return;
  SIM.fame(LIEB, 'liebhaber'); if (!(window.KREATIV && KREATIV.an)) { if (!Array.isArray(s.tagebuch)) s.tagebuch = []; s.tagebuch.push({ k: 'FS.lb.' + t, d: s.day, c: +s.flags.kapitel || 1 }); } setTimeout(() => safe(() => ui.toast(erstes(t), true)), 900); }
const erstes = t => tx(TX.erstes, { b: LEITER.name(t), n: LIEB });
const tagebuch = t => { const z = erstes(t); return { blocks: [{ who: '', lines: [z] }], kurz: z, kurzX: z, who: '' }; };
// ---------- Anzeige: Baukarte und Gebäude-Fenster ----------
const kopf = t => { const m = /^(.*?[.!]) (.*)$/.exec(tx(TX[KL[t]][1])) || [0, '', '']; return '<span class="er-k er-' + KL[t] + '">' + esc(tx(TX[KL[t]][0])) + '</span> <span class="er-1">' + esc(m[1]) + '</span> <span class="er-2' + (KL[t] === 'dienst' ? ' ja' : '') + '">' + esc(m[2]) + '</span>'; };   // zweiter Satz nur, wo Platz ist (ohne ihn klänge „Dienst“ nur nach Kosten)
const kunden = b => { const n = soll(b); return n ? tx(TX.kunden, { n }) : ''; }, prozent = x => Math.round((x - 1) * 100);
function karteHtml(t) { if (!KL[t]) return ''; const x = neu(t), z = [kunden(t), x && !x.voll ? tx(TX.satt, { n: x.n }) : ''].filter(Boolean).join(' · ');
  return '<div class="er' + (x && (x.voll || x.halb) ? ' h' : '') + '"><p>' + kopf(t) + '</p>' + (z ? '<p class="mut">' + esc(z) + '</p>' : '') + (x && x.voll ? '<p class="er-h">' + esc(tx(TX.voll, { d: x.da })) + '</p>' : x && x.halb ? '<p class="er-h">' + esc(tx(TX.halb, { a: oder(ZUG[t][2]) })) + '</p>' : '') + '</div>'; }
function fensterHtml(b) { const t = b.t; if (!KL[t]) return ''; const z = [kunden(b)]; let h = '';
  if (ZUG[t]) { const v = f(b); z.push(tx(TX.satt, { n: platz(t) })); if (v > 1) h = tx(TX.an, { p: prozent(v) }) + (satz(t).halb ? '. ' + tx(TX.halb, { a: oder(ZUG[t][2]) }) : ''); else if (!laeuft(b)) h = tx(TX.ruht); else if (gross()) h = tx(TX.aus); }
  const y = z.filter(Boolean).join(' · '); return '<div class="er"><p>' + kopf(t) + '</p>' + (y ? '<p class="mut">' + esc(y) + '</p>' : '') + (h ? '<p class="er-h' + (f(b) > 1 ? ' p' : '') + '">' + esc(h) + '</p>' : '') + '</div>'; }
const css = document.createElement('style'); css.textContent = `#sheet .er{margin:3px 0 5px;text-align:left}#sheet .er p{margin:1px 0!important;font-size:14px;line-height:1.2}
#sheet .er-k{display:inline-block;padding:0 7px;border:1px solid rgba(74,42,18,.55);border-radius:6px;font-size:13px;line-height:1.3;color:#3a2410;background:#e8d9b4;white-space:nowrap}#sheet .er-zug{background:#ffd98a}#sheet .er-liebhaber{background:#f6c4c0}#sheet .er-handwerk{background:#e2c094}#sheet .er-wohnen{background:#cfe3b4}#sheet .er-dienst{background:#c4dcea}#sheet .er-gross{background:#dccbe8}
#sheet .er p.er-h{color:#8a4a10}#sheet .er p.er-h.p{color:#2f7a2a}`;
css.textContent += `#sheet.bm2 .bm-det .er{grid-column:1/-1;margin:0;padding-top:4px;border-top:1px dashed #d9bd8a}#sheet.bm2 .bm-det .er p{font-size:13px}@media (max-width:899px),(max-height:559px){#sheet .er-2:not(.ja){display:none}#sheet .er p,#sheet.bm2 .bm-det .er p{font-size:12.5px;line-height:1.15}#sheet .er-k{font-size:12px}#sheet.bm2 .bm-det .er{line-height:15px}#sheet.bm2 .bm-det .er p{display:inline;margin-right:5px!important;line-height:15px}#sheet.bm2 .bm-det .er .er-k{line-height:14px}}@media (max-height:740px) and (orientation:portrait){body #sheet.bm2 .bm-det .bm-wer{display:none}body #sheet.bm2 .bm-det{gap:3px 7px}body #sheet.bm2 .bm-det>img{width:42px;height:42px}#sheet.bm2 .bm-det .er.h .er-1{display:none}#sheet.bm2 .bm-det .er{padding-top:2px}}`;
/* 72-KLEIN: große Schrift auf kleinen Handys: Text über die ganze Breite, Knöpfe nebeneinander, Blatt etwas höher – die Karten darunter bleiben sichtbar */
css.textContent += `@media (max-height:740px) and (orientation:portrait){html.fw-big body #sheet.bm2:not(.big){height:64vh}html.fw-big body #sheet.bm2 .bm-det:not(.tip){grid-template-columns:1fr}html.fw-big body #sheet.bm2 .bm-det>img,html.fw-big body #sheet.bm2 .bm-det .er p.mut{display:none}html.fw-big body #sheet.bm2 .bm-det .go{flex-direction:row}html.fw-big body #sheet.bm2 .bm-det .go .pri{flex:1 1 auto;min-height:42px}html.fw-big body #sheet.bm2 .bm-det .go .star{flex:0 0 auto;min-width:52px;min-height:42px!important}}`;
document.head.appendChild(css);
window.ERTRAG = { f, neu, soll, gew, platz, boot, gebaut, tagebuch, karteHtml, fensterHtml, ZUG, KL, frisch() { M = null; } };
})();
