// Fogwick 1985 – Hof & Tiere 2 (Etappen T1–T3, Konzept „Hof und Tiere 2.md“), Marker 32-HOF. Lädt NACH flaechen.js/gebaeude32c.js und VOR sim.js.
// T1 Weide: Tierart wählen (Kuh / Schaf) – Daten fl.tier / fl.h in flaechen.js (Plätze, Füllung, Ertrag × Füllung, Heuwiese 25 %).
// T2 Tierkauf: „Weide füllen“ herdenweise. Von auswärts +30 % (mit Landhandel +20 %), Lieferung am nächsten Morgen. Mit Viehmarkthalle Hallenpreis und sofort.
//    Nachwuchs samstags +10 % (mit Tierarzt +15 %, mind. 1 ab 2 Tieren): passt er auf die Weide, bleibt er, sonst wird er verkauft (65 %, Halle am Markttag 85–94 %).
// T3 Kuhstall → Kleiner Hof: beim ersten Laden (sim.js hofMig): gleicher Platz, gleiche Stufe, Bild bleibt (b.skin = 'stall'), Stellen bis zum nächsten Ausbau,
//    Ausstrahlung, alte Weiden (b.wAlt); alle bestehenden Weiden gratis voll (Art aus dem alten Bild); Höfe ohne Weide: Stallkühe (Altbestand, b.stallKuh).
//    Vergleich Tagesgewinn vorher/nachher (sim.js hofCmp) → bei mehr als 2 % weniger Ausgleichs-Kiste. Erste gewählte Herde schenkt der Kreis (Brief).
(() => {
'use strict';
const PREIS = { kuh: 120, schaf: 35 }, PACK = { kuh: 5, schaf: 10 }, AUS = 1.3, AUS_LH = 1.2, NW = 0.10, NW_VET = 0.15, VERK = 0.65, ARTEN = ['kuh', 'schaf'];   // [S]
const S = () => (window.G && G.S) || null, FL = () => window.FLAECHE;
const en = () => window.LANG === 'en', L = (d, e) => en() ? e : d;
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, en() ? ',' : '.');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const tt = (k, o) => { try { return window.t(k, o); } catch (e) { return k; } };
const nm = s => { try { return window.pName ? window.pName(s) : s; } catch (e) { return s; } };
const DB = b => { try { return SIM.DB(b); } catch (e) { return {}; } };
const act = b => !b.closed && !b.ohneWeg && b.betrieb !== 'leer' && (!DB(b).jobs || b.staff > 0);
const lvOf = b => Math.max(1, Math.min(4, b.lv || 1));
const wd = () => ((S() && S().day) || 0) % 7;   // 5 = Samstag (wie gross32b.js)
const toast = (s, g) => { try { window.ui && ui.toast && ui.toast(s, g); } catch (e) { /* egal */ } };
const snd = k => { try { window.SND && SND.play && SND.play(k); } catch (e) { /* egal */ } };
const touch = id => { try { FL().beruehren(id); } catch (e) { /* egal */ } };
const buch = (g, key) => { const s = S(); if (!s || !g) return; s.gold += g; const Lg = s.ledger; if (Lg) { const k = key || (g > 0 ? 's_l_betrieb' : 's_l_bau'); Lg.today[k] = (Lg.today[k] || 0) + g; Lg.month[k] = (Lg.month[k] || 0) + g; } };
const post = it => { try { if (window.G && G.post && G.post.add) { G.post.add(Object.assign({ kind: 'info', who: 'Rosie Crane', key: 'rosi' }, it)); return true; } } catch (e) { /* egal */ } return false; };

// ---------- Texte ----------
const TX = {
  de: { s_32h_kuh: 'Kühe', s_32h_schaf: 'Schafe', s_32h_kuh1: 'Kuh', s_32h_schaf1: 'Schaf', s_32h_kuhW: 'Kuhweide', s_32h_schafW: 'Schafweide', s_32h_milch: '(Milchhof)', s_32h_mh1: 'Kleiner Hof (Milchhof)', s_32h_mh2: 'Milchhof mit Scheune', s_32h_mh3: 'Milchhof mit Silo', s_32h_mh4: 'Großer Milchhof',
    s_32h_wahl: 'Welche Tiere?', s_32h_wahlS: 'Gratis wählen – dann die Weide mit einer Herde füllen.', s_32h_kuhD: 'Milch + Fleisch', s_32h_schafD: 'Wolle + Lamm',
    s_32h_stand: '{n}/{p} {k}', s_32h_heu: 'Heuwiese – noch keine Tiere (Ertrag 25\u00a0%)', s_32h_nw: 'Nachwuchs kommt samstags', s_32h_nwV: 'Voll – Nachwuchs wird verkauft',
    s_32h_ertrag: 'Ertrag {p}\u00a0% · volle Weide 100\u00a0%', s_32h_ertragV: 'Ertrag {p}\u00a0%', s_32h_ertragH: 'Ertrag {p}\u00a0% · volle Weide mit Viehmarkthalle bis {h}\u00a0%', s_32h_kommt: '+{n} {k} kommen morgen früh',
    s_32h_fill: 'Weide füllen · {n} {k} · {g}\u00a0G', s_32h_auf: 'Auffüllen · {n} {k} · {g}\u00a0G', s_32h_pack: '{n} {k} · {g}\u00a0G',
    s_32h_aus: 'von auswärts, kommt morgen früh', s_32h_ausLh: 'von auswärts über den Landhandel (günstiger), kommt morgen früh', s_32h_halle: 'aus der Viehmarkthalle, sofort',
    s_32h_wechsel: 'Tierart wechseln', s_32h_wechselQ: 'Neue Tierart wählen – die Herde wird dabei verkauft (+{g}\u00a0G):', s_32h_wechselQ0: 'Neue Tierart wählen:', s_32h_abbr: 'Abbrechen', s_32h_keinHof: 'Tiere kaufen geht erst, wenn ein Hof mit freiem Weide-Platz in der Nähe ist (8 Felder).',
    s_32h_keinHofB: 'Erst einen Hof in der Nähe bauen',
    s_32h_gekauft: '{n} {k} gekauft – sie stehen schon auf der Weide.', s_32h_bestellt: '{n} {k} bestellt – der Viehtransporter kommt morgen früh.', s_32h_teil: 'Das Geld reicht für {n} {k} – mehr geht später.',
    s_32h_geld: 'Für {n} {k} fehlen noch {g}\u00a0G.', s_32h_voll: 'Die Weide ist schon voll.', s_32h_verk: 'Herde verkauft: +{g}\u00a0G',
    s_32h_hofW: 'Weiden {n}/{c}: {l}', s_32h_hofW0: 'Weide-Plätze: {c} – Weide in der Nähe anlegen (8 Felder)', s_32h_stall: 'Im Stall: {n} Kühe (Altbestand) – legst du eine Kuhweide an, ziehen sie gratis dorthin.',
    s_32h_geliefert: 'Der Viehtransporter war da: {n} Tiere stehen jetzt auf den Weiden.', s_32h_nwT: 'Nachwuchs auf den Weiden: {j} Jungtiere{g}.', s_32h_nwG: ', {g}\u00a0G aus dem Verkauf',
    s_32h_giftT: 'Ein Geschenk vom Kreis', s_32h_gift1: 'Hallo {name}, der Kreis schenkt Fogwick die erste Herde.', s_32h_gift2: 'Sie steht schon auf deiner Weide und grast. Weitere Tiere kaufst du direkt auf der Weide.',
    s_32h_migT: 'Neues von den Höfen', s_32h_mig1: 'Aus dem Kuhstall ist ein Kleiner Hof geworden – er sieht aus wie vorher und bestellt jetzt auch Felder.', s_32h_mig1b: 'Auf den Höfen hat sich etwas geändert.',
    s_32h_mig2: 'Deine Tiere stehen auf den Weiden, jede Weide ist voll.', s_32h_mig3: 'Neue Tiere kaufst du ab jetzt direkt auf der Weide, {name}.',
    s_32h_kisteT: 'Ausgleich für die Höfe', s_32h_kiste1: 'Weil die Höfe jetzt etwas anders rechnen, legt der Kreis einmalig {g}\u00a0G in die Stadtkasse.',
    s_req_kuhstall: 'Den Kuhstall gibt es nicht mehr: Kleiner Hof + Kuhweide.',
    s_32h_vmW: '{k}: {n}/{p} auf {w} Weiden', s_32h_vmW0: '{k}: noch keine {ww} – auf einer Weide die Tierart wählen', s_32h_vmFill: 'Alle Weiden füllen', s_32h_vmFillS: '{n} Tiere · {g}\u00a0G (Hallenpreis, sofort)', s_32h_vmFillV: 'alle Weiden sind voll',
    s_32h_vmVerk: 'Ein Viertel der Hühner verkaufen',
    s_d_hof: 'Wohnhaus + Stall. Bestellt Felder, dazu 1–3 Weiden für Kühe oder Schafe.', s_d_vet: '„Paws & Claws“ – für Hund, Katze und Kuh. Auf den Weiden kommt mehr Nachwuchs (15 statt 10\u00a0%).' },
  en: { s_32h_kuh: 'cows', s_32h_schaf: 'sheep', s_32h_kuh1: 'cow', s_32h_schaf1: 'sheep', s_32h_kuhW: 'Cow pasture', s_32h_schafW: 'Sheep pasture', s_32h_milch: '(dairy)', s_32h_mh1: 'Small Farm (dairy)', s_32h_mh2: 'Dairy farm with barn', s_32h_mh3: 'Dairy farm with silo', s_32h_mh4: 'Large dairy farm',
    s_32h_wahl: 'Which animals?', s_32h_wahlS: 'Choose for free – then fill the pasture with a herd.', s_32h_kuhD: 'Milk + meat', s_32h_schafD: 'Wool + lamb',
    s_32h_stand: '{n}/{p} {k}', s_32h_heu: 'Hay meadow – no animals yet (yield 25\u00a0%)', s_32h_nw: 'Young ones arrive on Saturdays', s_32h_nwV: 'Full – young ones get sold',
    s_32h_ertrag: 'Yield {p}\u00a0% · full pasture 100\u00a0%', s_32h_ertragV: 'Yield {p}\u00a0%', s_32h_ertragH: 'Yield {p}\u00a0% · full pasture with the stockyard up to {h}\u00a0%', s_32h_kommt: '+{n} {k} arrive tomorrow morning',
    s_32h_fill: 'Fill pasture · {n} {k} · {g}\u00a0G', s_32h_auf: 'Top up · {n} {k} · {g}\u00a0G', s_32h_pack: '{n} {k} · {g}\u00a0G',
    s_32h_aus: 'from out of town, arrives tomorrow morning', s_32h_ausLh: 'from out of town via the feed store (cheaper), arrives tomorrow morning', s_32h_halle: 'from the stockyard, right away',
    s_32h_wechsel: 'Change animals', s_32h_wechselQ: 'Choose the new animals – the herd gets sold (+{g}\u00a0G):', s_32h_wechselQ0: 'Choose the new animals:', s_32h_abbr: 'Cancel', s_32h_keinHof: 'You can buy animals once a farm with a free pasture slot is nearby (8 tiles).',
    s_32h_keinHofB: 'Build a farm nearby first',
    s_32h_gekauft: 'Bought {n} {k} – they are already out on the pasture.', s_32h_bestellt: 'Ordered {n} {k} – the cattle truck comes tomorrow morning.', s_32h_teil: 'The money covers {n} {k} – more later.',
    s_32h_geld: 'You still need {g}\u00a0G for {n} {k}.', s_32h_voll: 'The pasture is already full.', s_32h_verk: 'Herd sold: +{g}\u00a0G',
    s_32h_hofW: 'Pastures {n}/{c}: {l}', s_32h_hofW0: 'Pasture slots: {c} – lay out a pasture nearby (8 tiles)', s_32h_stall: 'In the barn: {n} cows (from before) – lay out a cow pasture and they move there for free.',
    s_32h_geliefert: 'The cattle truck came by: {n} animals are out on the pastures now.', s_32h_nwT: 'Young ones on the pastures: {j}{g}.', s_32h_nwG: ', {g}\u00a0G from selling',
    s_32h_giftT: 'A gift from the county', s_32h_gift1: 'Hello {name}, the county gives Fogwick its first herd.', s_32h_gift2: 'It is already grazing on your pasture. You buy more animals right there on the pasture.',
    s_32h_migT: 'News from the farms', s_32h_mig1: 'The dairy barn is a Small Farm now – it looks just the same and also tills fields.', s_32h_mig1b: 'Something changed on the farms.',
    s_32h_mig2: 'Your animals are out on the pastures, every pasture is full.', s_32h_mig3: 'From now on you buy new animals right on the pasture, {name}.',
    s_32h_kisteT: 'Compensation for the farms', s_32h_kiste1: 'Because the farms now work out a little differently, the county pays {g}\u00a0G into the town fund once.',
    s_req_kuhstall: 'The dairy barn is gone: Small Farm + cow pasture.',
    s_32h_vmW: '{k}: {n}/{p} on {w} pastures', s_32h_vmW0: '{k}: no {ww} yet – choose the animals on a pasture', s_32h_vmFill: 'Fill all pastures', s_32h_vmFillS: '{n} animals · {g}\u00a0G (stockyard price, right away)', s_32h_vmFillV: 'all pastures are full',
    s_32h_vmVerk: 'Sell a quarter of the hens',
    s_d_hof: 'Farmhouse + barn. Tills fields, plus 1–3 pastures for cows or sheep.', s_d_vet: '“Paws & Claws” – for dogs, cats and cows. More young ones on the pastures (15 instead of 10\u00a0%).' } };
if (window.I18N) { Object.assign(I18N.de, TX.de); Object.assign(I18N.en, TX.en); }
const T = (k, o) => { let s = (en() ? TX.en : TX.de)[k] || k; for (const q in o || {}) s = s.split('{' + q + '}').join(o[q]); return s; };
const kN = (k, n) => T(n === 1 ? 's_32h_' + k + '1' : 's_32h_' + k);

// ---------- Zustand ----------
const st = () => { const s = S(); if (!s.tiere) s.tiere = { v: 1, gift: 0 }; return s.tiere; };
const one = tp => S().b.find(b => b.t === tp);
const halle = () => { const b = one('viehmarkt'); return b && act(b) ? b : null; };
const hatAkt = tp => S().b.some(b => b.t === tp && act(b));
const preis = k => halle() ? PREIS[k] : Math.round(PREIS[k] * (hatAkt('landhandel') ? AUS_LH : AUS) / 5) * 5;
const preisV = k => { const h = halle(); return Math.round(PREIS[k] * (h ? (wd() === 5 ? 0.85 : 0.65) + 0.03 * (lvOf(h) - 1) : VERK)); };
const weiden = k => { const F = FL(), o = []; if (!F) return o; for (const id of F.liste('weide')) { const f = F.get(id); if (f && (!k || f.tier === k)) o.push([id, f]); } return o; };
const frei = f => Math.max(0, FL().plaetze(f) - (f.h || 0) - (f.hNeu || 0));
// Hof der Weide (hof-felder.js Zuordnung, ganze Weide je Hof)
function hofVon(id) { try { const z = window.HOFFELD && HOFFELD.z; const q = z && z[id] && z[id][0]; return q ? S().b.find(b => b.id === q[0]) || null : null; } catch (e) { return null; } }
const summe = k => { let n = 0, p = 0, w = 0; for (const [, f] of weiden(k)) { n += f.h || 0; p += FL().plaetze(f); w++; } return { n, p, w }; };
const fuellArt = k => { const s = summe(k); return s.p ? Math.min(1, s.n / s.p) : 0; };
const kuehe = b => { let n = b.stallKuh || 0; for (const [id, f] of weiden('kuh')) { const h = hofVon(id); if (h === b) n += f.h || 0; } return n; };
// Hallen-Bonus des Hofs (gross32b.js): Füllung seiner Kuhweiden, Stallkühe zählen voll
function hofF(b) { if (b.stallKuh > 0) return 1; let n = 0, p = 0; for (const [id, f] of weiden('kuh')) { if (hofVon(id) !== b) continue; n += f.h || 0; p += FL().plaetze(f); } return p ? Math.min(1, n / p) : 0; }

// ---------- Tierart wählen ----------
function waehlen(id, k) { const F = FL(), f = F && F.get(id); if (!f || f.typ !== 'weide' || !PREIS[k] || f.tier === k) return false;
  let g = 0; if (f.tier) { g = (f.h || 0) * preisV(f.tier) + (f.hNeu || 0) * preis(f.tier); if (g) { buch(g); toast(T('s_32h_verk', { g: fmt(g) }), true); } }
  f.tier = k; f.h = 0; f.hNeu = 0; stallUm(id, f);
  const s = st(); if (!s.gift) { s.gift = 1; const p = F.plaetze(f); if (p > f.h) { f.h = p; s.giftId = id; post({ title: T('s_32h_giftT'), lines: [nm(T('s_32h_gift1')), T('s_32h_gift2')] }); toast(T('s_32h_giftT') + ' – ' + T('s_32h_stand', { n: f.h, p, k: kN(k, p) }), true); snd('geld'); } }
  touch(id); return true; }
// Stallkühe (Altbestand) ziehen gratis auf eine Kuhweide ihres Hofs – danach ist der Altbestand aufgelöst
function stallUm(id, f) { if (f.tier !== 'kuh') return 0; const h = hofVon(id); if (!h || !(h.stallKuh > 0)) return 0; const m = Math.min(h.stallKuh, frei(f)); f.h = (f.h || 0) + m; h.stallKuh = 0; if (m) touch(id); return m; }

// ---------- Kaufen ----------
// Angebot für die Karte: wie viele Tiere „füllen“, ein Paket, Preis, Herkunft
function angebot(id) { const F = FL(), f = F && F.get(id); if (!f || !f.tier) return null; const k = f.tier, p = preis(k), fr = frei(f), hl = !!halle();
  return { k, p, frei: fr, fillN: fr, fillG: fr * p, packN: Math.min(PACK[k], fr), packG: Math.min(PACK[k], fr) * p, halle: hl, lh: !hl && hatAkt('landhandel'), hof: hofVon(id) }; }
function kaufen(id, nurPack, still) { const F = FL(), f = F && F.get(id), s = S(); if (!f || !f.tier) return 0; const k = f.tier, a = angebot(id);
  if (!a.hof) { if (!still) toast(T('s_32h_keinHof')); return 0; } if (a.frei <= 0) { if (!still) toast(T('s_32h_voll')); return 0; }
  const soll = nurPack ? a.packN : a.fillN, kann = Math.floor(Math.max(0, s.gold) / a.p); let n = soll;
  if (kann < soll) { n = Math.min(soll, Math.floor(kann / PACK[k]) * PACK[k]); if (n <= 0) { if (!still) toast(T('s_32h_geld', { n: Math.min(PACK[k], soll), k: kN(k, 2), g: fmt(Math.min(PACK[k], soll) * a.p - s.gold) })); return 0; } }
  const g = n * a.p; buch(-g, 's_l_bau');
  if (a.halle) { f.h = (f.h || 0) + n; touch(id); } else f.hNeu = (f.hNeu || 0) + n;
  if (!still) { snd('geld'); toast(n < soll ? T('s_32h_teil', { n, k: kN(k, n) }) : T(a.halle ? 's_32h_gekauft' : 's_32h_bestellt', { n, k: kN(k, n) }), true); }
  return n; }
// Viehmarkthalle: alle Weiden (mit Tierart und Hof) zum Hallenpreis füllen
function fuelleAlle() { let n = 0, g0 = S().gold; for (const [id, f] of weiden()) { if (!f.tier || !hofVon(id) || frei(f) <= 0) continue; n += kaufen(id, false, true); }
  const g = Math.round(g0 - S().gold); if (n) { snd('geld'); toast(T('s_32h_gekauft', { n, k: L('Tiere', 'animals') }), true); } else toast(T('s_32h_vmFillV')); return { n, g }; }
const fuelleAlleWert = () => { let n = 0, g = 0; for (const [id, f] of weiden()) { if (!f.tier || !hofVon(id)) continue; const fr = frei(f); n += fr; g += fr * preis(f.tier); } return { n, g }; };

// ---------- Tageswechsel (sim.js ecoDay, vor der Viehmarkthalle) ----------
function nachEco() { const s = S(), F = FL(); if (!s || !F) return; const T0 = st(); let lief = 0, j = 0, gv = 0;
  for (const [id, f] of weiden()) { let ch = 0; const p = F.plaetze(f);
    if (f.hNeu) { const m = Math.min(f.hNeu, Math.max(0, p - (f.h || 0))); lief += f.hNeu; f.h = (f.h || 0) + m; if (f.hNeu > m) gv += (f.hNeu - m) * preis(f.tier || 'kuh'); f.hNeu = 0; ch = 1; }   // Lieferung am Morgen (passt sie nicht mehr: Geld zurück)
    if (f.hX && f.hX.length) { for (const [k, n] of f.hX) gv += (n || 0) * Math.round(PREIS[k] * VERK); delete f.hX; }   // fremde Art nach Verschmelzen
    if (f.tier && (f.h || 0) > p) { gv += (f.h - p) * Math.round(PREIS[f.tier] * VERK); f.h = p; ch = 1; }   // Weide verkleinert: Überzählige gehen weg, nie ins Minus
    if (f.tier === 'kuh' && stallUm(id, f)) ch = 1;
    if (ch) touch(id); }
  if (wd() === 5 && T0.nwT !== s.day) { T0.nwT = s.day; const r = hatAkt('vet') ? NW_VET : NW; let g = 0;   // Nachwuchs samstags
    for (const [id, f] of weiden()) { const h = f.h || 0; if (!f.tier || h < 2) continue; const n = Math.max(1, Math.round(h * r)), rein = Math.min(n, Math.max(0, F.plaetze(f) - h)); j += n; f.h = h + rein; g += (n - rein) * preisV(f.tier); if (rein) touch(id); }
    T0.nw = { d: s.day, j, g }; gv += g; }
  if (gv) buch(Math.round(gv));
  if (lief && (s.speed || 1) <= 3) toast(T('s_32h_geliefert', { n: lief }), true);
  if (j && !halle() && (s.speed || 1) <= 3) toast(T('s_32h_nwT', { j, g: T0.nw.g ? T('s_32h_nwG', { g: fmt(T0.nw.g) }) : '' }), true);
  briefe(); }
// Briefe (nie mitten in einer Aktion: nur ins Postfach)
function briefe() { const s = S(), T0 = s && s.tiere; if (!T0) return;
  if (T0.brief === 1 && post({ title: T('s_32h_migT'), lines: [T0.conv ? T('s_32h_mig1') : T('s_32h_mig1b'), T('s_32h_mig2'), nm(T('s_32h_mig3'))] })) T0.brief = 2; }

// ---------- Migration (sim.js boot → hofMig): Kuhstall → Kleiner Hof, Herden für alte Weiden ----------
function migrieren(s) { if (s.tiere && s.tiere.v >= 1) return null; const F = FL(); s.tiere = { v: 1, gift: 0 };
  const WPL = [1, 2, 3, 3], zAlt = (s.hofF && s.hofF.z) || {}, cnt = {}, r = { conv: 0, weiden: 0, kuh: 0, schaf: 0, stall: 0, wAlt: 0 };
  for (const id in zAlt) { const f = F && F.get(+id); if (!f || f.typ !== 'weide') continue; const q = (zAlt[id] || [])[0]; if (q) cnt[q[0]] = (cnt[q[0]] || 0) + 1; }
  for (const b of s.b) { if (b.t !== 'dairyfarm') continue; b.t = 'hof'; b.skin = 'stall'; b.skinLv = b.lv || 1; r.conv++; }
  for (const b of s.b) { if (b.t !== 'hof') continue; const c = cnt[b.id] || 0; if (c > WPL[lvOf(b) - 1]) { b.wAlt = c; r.wAlt++; } }
  if (F) for (const id of F.liste('weide')) { const f = F.get(id); if (!f || f.tier) continue; f.tier = (f.seed >>> 5) & 1 ? 'kuh' : 'schaf'; f.h = F.plaetze(f); f.hNeu = 0; r.weiden++; r[f.tier] += f.h; touch(id); }
  if (s.vieh32) { s.vieh32.kuhAlt = s.vieh32.kuh || 0; s.vieh32.schafAlt = s.vieh32.schaf || 0; s.vieh32.kuh = 0; s.vieh32.schaf = 0; }   // zählt ab jetzt nur je Weide (alle sind voll)
  // Höfe ohne Weide: Stallkühe als Altbestand (Kleiner Hof 4 je Stufe, umgebauter Kuhstall 12 je Stufe – wie die Hallen-Plätze bisher)
  for (const b of s.b) { if (b.t !== 'hof' || cnt[b.id]) continue; b.stallKuh = (b.skin === 'stall' ? 12 : 4) * lvOf(b); r.stall++; }
  if (r.weiden) s.tiere.gift = 1;
  s.tiere.conv = r.conv; s.tiere.brief = r.conv || r.weiden ? 1 : 0; s.tiere.mig = r; return r; }

// ---------- Karten ----------
let TH = {}; const thumb = k => { if (TH[k]) return TH[k]; try { const c = window.G && G.thumb && G.thumb('tier_' + k), u = c && c.toDataURL ? c.toDataURL() : typeof c === 'string' ? c : ''; if (u) TH[k] = u; return u; } catch (e) { return ''; } };   // Bild aus render.js (FLTH tier_kuh/tier_schaf)
// Hof-Karte (hof-felder.js hofZeilen): Weiden mit Herde, Stallkühe
function hofZeilen(b, wid, cap) { const F = FL(), o = [];
  const l = wid.map(id => { const f = F.get(id); if (!f) return '?'; const w = f.tier ? T('s_32h_' + f.tier + 'W') : (f.name || L('Weide', 'Pasture')); return f.tier ? w + ' ' + (f.h || 0) + '/' + F.plaetze(f) : w + ' · ' + L('Heu', 'hay'); });
  o.push(wid.length ? T('s_32h_hofW', { n: wid.length, c: cap, l: l.join(' · ') }) : T('s_32h_hofW0', { c: cap }));
  if (b.stallKuh > 0) o.push(T('s_32h_stall', { n: b.stallKuh })); return o; }
const tierName = f => f && f.typ === 'weide' && f.tier && !f.name ? T('s_32h_' + f.tier + 'W') : null;
let sure = 0, sureId = 0;
// Weide-Karte (flaechen-ui.js): Bild-Knöpfe, Stand, Ertrag, Kaufen, Wechseln
function karte(id) { const F = FL(), f = F && F.get(id); if (!f || f.typ !== 'weide') return ''; const hof = hofVon(id);
  if (!f.tier) return '<div class="t32"><h3>' + esc(T('s_32h_wahl')) + '</h3><p class="sm mut">' + esc(T('s_32h_wahlS')) + '</p><div class="t32w">' +
    ARTEN.map(k => '<button id="t32_' + k + '" class="t32b"><img src="' + thumb(k) + '" alt=""><b>' + esc(T('s_32h_' + k).replace(/^./, c => c.toUpperCase())) + '</b><span>' + esc(T('s_32h_' + k + 'D')) + '</span></button>').join('') + '</div>' +
    (hof ? '' : '<p class="sm mut">' + esc(T('s_32h_keinHof')) + '</p>') + '</div>';
  const k = f.tier, p = F.plaetze(f), h = f.h || 0, a = angebot(id), pc = Math.round(F.faktor(f) * 100), H = halle();
  const z2 = h <= 0 && !f.hNeu ? T('s_32h_heu') : h >= p ? T('s_32h_nwV') : T('s_32h_nw');
  const hv = H && window.GROSS32B ? Math.round(100 * (1 + (0.2 + 0.05 * (lvOf(H) - 1)))) : 0;
  let x = '<div class="t32"><div class="t32k"><img src="' + thumb(k) + '" alt=""><div><b>' + esc(T('s_32h_stand', { n: h, p, k: kN(k, p) })) + '</b><span>' + esc(z2) + '</span></div></div>' +
    '<p>' + esc(hv ? T('s_32h_ertragH', { p: pc, h: hv }) : pc >= 100 ? T('s_32h_ertragV', { p: pc }) : T('s_32h_ertrag', { p: pc })) + '</p>' + (f.hNeu ? '<p class="t32n">' + esc(T('s_32h_kommt', { n: f.hNeu, k: kN(k, f.hNeu) })) + '</p>' : '');
  if (a.frei > 0) { if (!hof) x += '<div class="row"><button class="ghost" disabled>' + esc(T('s_32h_keinHofB')) + '</button></div><p class="sm mut">' + esc(T('s_32h_keinHof')) + '</p>';
    else x += '<div class="row"><button id="t32fill" class="pri" data-cost="' + a.fillG + '">' + esc(T(h > 0 || f.hNeu ? 's_32h_auf' : 's_32h_fill', { n: a.fillN, k: kN(k, a.fillN), g: fmt(a.fillG) })) + '</button>' +
      (a.fillN > a.packN ? '<button id="t32pack" class="ghost t32s" data-cost="' + a.packG + '">' + esc(T('s_32h_pack', { n: a.packN, k: kN(k, a.packN), g: fmt(a.packG) })) + '</button>' : '') + '</div>' +
      '<p class="sm mut">' + esc(T(a.halle ? 's_32h_halle' : a.lh ? 's_32h_ausLh' : 's_32h_aus')) + '</p>'; }
  const wg = h * preisV(k) + (f.hNeu || 0) * preis(k), ok = sure && sureId === id;
  const wahl = ARTEN.filter(q => q !== k).map(q => '<button id="t32_' + q + '" class="t32b"><img src="' + thumb(q) + '" alt=""><b>' + esc(T('s_32h_' + q).replace(/^./, c => c.toUpperCase())) + '</b><span>' + esc(T('s_32h_' + q + 'D')) + '</span></button>').join('');
  if (ok) x += '<p class="t32q">' + esc(wg > 0 ? T('s_32h_wechselQ', { g: fmt(wg) }) : T('s_32h_wechselQ0')) + '</p><div class="t32w t32w2">' + wahl + '</div>';
  x += '<div class="row"><button id="t32wx" class="ghost t32s">' + esc(ok ? T('s_32h_abbr') : T('s_32h_wechsel')) + '</button></div>';
  return x + '</div>'; }
// Knöpfe binden (guard = Schutz gegen Doppel-Tipp aus flaechen-ui.js)
const zeig = () => setTimeout(() => { try { const e = document.querySelector('#sheet .t32w2'); if (e) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* egal */ } }, 30);   // Wahl-Knöpfe nach „Tierart wechseln“ ins Bild holen
function binde(id, guard, neu) { const $ = q => document.getElementById(q), B = (q, fn) => { const e = $(q); if (e) e.onclick = guard(fn); };
  for (const k of ARTEN) B('t32_' + k, () => { const f = FL().get(id); if (f && f.tier && (f.h || f.hNeu) && !(sure && sureId === id)) return; sure = 0; if (waehlen(id, k)) snd('klick'); neu(); });
  B('t32fill', () => { kaufen(id, false); neu(); }); B('t32pack', () => { kaufen(id, true); neu(); });
  B('t32wx', () => { const f = FL().get(id); if (!f) return; if (!(f.h || f.hNeu)) { sure = 1; sureId = id; neu(); zeig(); return; } if (sure && sureId === id) { sure = 0; neu(); return; } sure = 1; sureId = id; neu(); zeig(); setTimeout(() => { if (sure && sureId === id) { sure = 0; neu(); } }, 10000); }); }
const CSS = '#sheet .t32{margin-top:6px;border-top:2px dashed rgba(90,60,30,.25);padding-top:6px}#sheet .t32 h3{margin:2px 0}#sheet .t32w{display:flex;gap:8px;margin:6px 0}#sheet .t32b{flex:1 1 0;min-width:0;min-height:86px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px 4px}' +
  '#sheet .t32b img{width:min(128px,100%);height:auto;aspect-ratio:64/34;object-fit:contain;image-rendering:pixelated}#sheet .t32b span{font-size:.82em;opacity:.8}#sheet .t32k{display:flex;align-items:center;gap:8px}#sheet .t32k img{width:64px;height:34px;object-fit:contain;image-rendering:pixelated;flex:0 0 auto}' +
  '#sheet .t32k div{display:flex;flex-direction:column;min-width:0}#sheet .t32k span{font-size:.88em;opacity:.85}#sheet .t32n{color:#3f7a2a;font-weight:bold}#sheet .t32q{font-weight:bold;color:#8a3a1a;margin-top:6px}#sheet .kflw .t32 .row button.t32s{flex:1 1 30%}#sheet .t32w2{margin-top:2px}';
try { const e = document.createElement('style'); e.textContent = CSS; document.head.appendChild(e); } catch (e) { /* egal */ }

window.TIERE = { PREIS, PACK, AUS, AUS_LH, NW, NW_VET, VERK, ARTEN, waehlen, kaufen, angebot, fuelleAlle, fuelleAlleWert, nachEco, migrieren, hofVon, hofF, kuehe, summe, fuellArt, preis, preisV, frei,
  karte, binde, hofZeilen, tierName, briefe, T, get st() { return S() ? st() : null; } };
})();
