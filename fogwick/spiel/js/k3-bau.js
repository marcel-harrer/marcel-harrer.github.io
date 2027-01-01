// Fogwick – Kapitel 3: The Fogwick Grand (Hotel) und Hollow Works (Werk mit Weiche).   // K3-P5
// Gebäude-Daten wie mk() in js/story-k2.js. Texte nur aus window.K3TXT (hotelUI, werkUI, sterne, Q.weiche, letters.hotelPlatz, bau).
// Bilder von P3 (js/art-k3.js): hotel1..4, worksT1..4, worksG1..4, worksK1..4 – ohne Bild entsteht kein Gebäude (kein Platzhalter).
// Orte von P2 (js/k3-welt.js): 'hotel' (Ruine am Seeufer) und 'werk' (Bauplatz) – beim Herrichten / bei der Weiche gibt K3WELT.gib den Platz frei.
// Flags: reno_hotel · k3_werk = thorne | genoss | kultur · k3_hotelStern = 1 (Brief liegt, Platz frei wählbar) / 2 (gesetzt)
// Speicher: S.k3w = { n: Zahl der Besitz-Wechsel, tag: Tag der Wahl, auf: Tag des letzten Thorne-Ausbaus }
// Haken in sim.js: // K3WERK (bookDay: Gewerbesteuer der fremden Firma). API: window.K3BAU
(() => {
'use strict';
if (window.FOGWICK_DEMO || !window.K3TXT || !window.SIM || !window.G) return;
const T3 = window.K3TXT, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const S = () => G.S, F = () => G.S.flags, DB = b => SIM.DB(b);
const tx = l => l == null ? '' : typeof l === 'string' ? l : (window.LANG === 'en' ? l.en : l.de) || '';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = n => Math.round(n).toLocaleString(window.LANG === 'en' ? 'en' : 'de-DE');   // 2.500 / 2,500 – wie in den Texten von K3TXT
const toast = s => { try { window.ui && ui.toast && s && ui.toast(s); } catch (e) { /* egal */ } };
const hat = k => !!(window.WART && WART.has && WART.has(k));
const k3ab = () => !!S() && (+F().kapitel || 1) >= 3;
const bT = t => S().b.find(b => b.t === t);
const neuOcc = () => { try { const f = SIM.k3Neu || G.k3Neu; if (f) f(); } catch (e) { /* egal */ } };   // Belegung neu aufbauen (Haken von P2)
const WERK = ['thorne', 'genoss', 'kultur'], TYP = { thorne: 'werk_t', genoss: 'werk_g', kultur: 'werk_k' }, WAHL = { werk_t: 'thorne', werk_g: 'genoss', werk_k: 'kultur' };
const werkB = () => S().b.find(b => WAHL[b.t]);
const sw = () => { const s = S(); if (!s.k3w) s.k3w = { n: 0 }; return s.k3w; };
const buch = (g, key) => { if (!g) return; const s = S(); s.gold += g; const L = s.ledger, k = key || 's_l_bau'; L.today[k] = (L.today[k] || 0) + g; L.month[k] = (L.month[k] || 0) + g; };
// ---------- Startwerte [S] (Balance: hier anpassen; gemessen mit /home/claude/test/k3p5/weiche.js, Kasse 20 Tage nach der Wahl) ----------
const BAL = {
  hotelReno: 2500,
  thorneGeld: 6000,            // Kaufpreis, sofort
  thorneSteuer: [45, 55, 65, 80],   // Gewerbesteuer je Tag (vor ECO) bei voller Belegschaft; kein Gewinn für die Stadt
  thorneAusbau: 12,            // Thorne baut selbst aus: alle 12 Tage eine Stufe, wenn die Stellen besetzt sind
  genossKredit: 2500,          // Übernahme auf Bankkredit (Zinsen nach Zinssatz der Bank)
  kulturUmbau: 2500,           // Umbau, sofort aus der Kasse (Rest auf Kredit)
  rueckkauf: 1.5,              // Werk von Thorne zurückkaufen: Kaufpreis × 1,5
  wechselF: 1.5, wechselJe: 0.25,   // späterer Wechsel: Grundpreis × 1,5, jeder weitere Wechsel + 25 %
  thorneSpaeter: 0.5,          // wer später an Thorne verkauft, bekommt nur noch die Hälfte
  genossHerz: 4, kulturHerz: 3, kulturRuf: 6, kulturAnsehenTag: 1.5, thorneHerz: -2,
  genossAbsatz: [0.8, 0.15],   // Absatz der Genossenschaft: 80 % ohne Lieferung, + 15 % je Gut (Holz, Ziegel) aus der Bau-Kette
};
// ---------- Gebäude: je 4 Stufen, Grundstück von Anfang an in Endgröße ----------
function defs() {
  const D = G.BDEF, mk = (k, d, lvs, au) => { if (D[k]) return; d.id = k; d.stufe = d.tier; d.house = 0; d.home = 0; d.appeal = (d.fx && d.fx.P) || 0; d.au = au; d.lg = [Math.round(au.reduce((s, e) => s + e[1], 0)), Math.max(...au.map(e => e[2]))];
    Object.defineProperties(d, { name: { get: () => t('s_b_' + k) }, desc: { get: () => t('s_d_' + k) }, unlock: { get: () => 0 }, locked: { get: () => false } });
    let prev = d; d.lvs = [d].concat(lvs.map((o, i) => { const e = Object.create(prev); Object.assign(e, o, { lv: i + 2, upCost: o.cost }); delete e.cost; e.cost = d.cost; e.house = 0; if (o.fx) e.appeal = o.fx.P || 0; prev = e; return e; })); d.lv = 1; D[k] = d; };
  // The Fogwick Grand: Zimmer je Stufe (ohne die Dreizehn – sie wird nie vergeben). Die Flügel sind die Stufen.
  mk('hotel', { w: 4, h: 3, cost: 0, tier: 0, cat: 'special', fixed: 1, hidden: 1, k3: 1, jobs: 3, open: [0, 24], shift: [7, 19], days: 'all', up: 30, rooms: 13, rate: 6, fx: { P: 2, r: 5 }, fans: ['fein', 'alt'] },
    [{ cost: 3200, rooms: 19, jobs: 4, up: 40, fx: { P: 2.5, r: 6 } }, { cost: 5200, rooms: 25, jobs: 6, up: 52, fx: { P: 3, r: 6 } }, { cost: 8000, rooms: 33, jobs: 8, up: 66, fx: { P: 4, r: 7 } }],
    [['leben', 2, 4, 'gaeste']]);
  // Hollow Works – Thorne & Sons: fremde Firma. Viele Stellen, großer Ring, kein Gewinn für die Stadt (nur Steuern).
  mk('werk_t', { w: 6, h: 4, cost: 0, tier: 0, cat: 'special', fixed: 1, hidden: 1, k3: 1, k3werk: 1, jobs: 18, shift: [6, 16], days: 'mofr', fx: { L: 4, A: 2, r: 8 }, fans: ['arbeiter'], gegner: ['alt', 'fein', 'land'] },
    [{ cost: 0, jobs: 22, fx: { L: 4.5, A: 2.3, r: 9 } }, { cost: 0, jobs: 26, fx: { L: 5, A: 2.6, r: 9 } }, { cost: 0, jobs: 30, fx: { L: 5.5, A: 3, r: 10 } }],
    [['leben', 1, 3, 'arbeit'], ['laerm', -5, 8, 'maschinen']]);
  // Genossenschaft: Stadtbetrieb. Weniger Stellen, mittlerer Ring, Gewinn in die Stadtkasse.
  mk('werk_g', { w: 6, h: 4, cost: 0, tier: 0, cat: 'special', fixed: 1, hidden: 1, k3: 1, gewinn: 800, jobs: 12, shift: [7, 16], days: 'mofr', up: 60, fx: { L: 3, A: 1, r: 6 }, fans: ['arbeiter'], gegner: ['fein'] },
    [{ cost: 2600, gewinn: 930, jobs: 14, up: 70 }, { cost: 4200, gewinn: 1070, jobs: 17, up: 82 }, { cost: 6500, gewinn: 1230, jobs: 20, up: 96, fx: { L: 3, A: 1, P: 1, r: 6 } }],
    [['leben', 2, 3, 'arbeit'], ['laerm', -3, 6, 'maschinen']]);
  // Kulturfabrik: Freizeit-Gebäude. Wenige Stellen, kaum Rauch, zieht Jugend und Gäste an.
  mk('werk_k', { w: 6, h: 4, cost: 0, tier: 0, cat: 'special', fixed: 1, hidden: 1, k3: 1, gewinn: 520, jobs: 5, open: [14, 24], shift: [13, 23], days: 'all', tags: ['film', 'kunst', 'musik'], up: 40, fx: { L: 1, P: 4, r: 7 }, fans: ['jung', 'fein'] },
    [{ cost: 2200, gewinn: 610, jobs: 6, up: 48, fx: { L: 1, P: 4.5, r: 7 } }, { cost: 3600, gewinn: 710, jobs: 7, up: 56, fx: { L: 1, P: 5, r: 8 } }, { cost: 5600, gewinn: 820, jobs: 8, up: 66, fx: { L: 1, P: 6, r: 8 } }],
    [['leben', 4, 6, 'treff'], ['laerm', -1, 3, 'musik']]);
  Object.assign(SIM.LVA, { hotel: 'hotel', werk_t: 'worksT', werk_g: 'worksG', werk_k: 'worksK' });   // Grafik je Stufe: hotel1…4, worksT1…4 … (js/art-k3.js)
  // Bau-Kette: das Werk (Thorne und Genossenschaft) nimmt Holz und Ziegel ab
  try { const K = SIM.KETTE || G.KETTE; for (const g of ['holz', 'ziegel']) for (const tp of ['werk_t', 'werk_g']) if (K[g] && !K[g].an.includes(tp)) K[g].an.push(tp); } catch (e) { console.warn('k3 kette', e); }
}
try { defs(); } catch (e) { console.warn('k3 defs', e); }
// ---------- Setzen ohne Geld (Platz ist fest, Preis wird gesondert gebucht) ----------
function setze(tp, x, y) {
  const g0 = S().gold, tst = window.ui && ui.toast, rot = SIM.rot, vor = S().b.length; let b = null;
  if (window.ui) ui.toast = () => { };
  try { for (const q of [0, 3, 1, 2]) { SIM.setRot(q); if (SIM.canPlaceWeg ? SIM.canPlaceWeg(tp, x, y).ok : SIM.canPlace(tp, x, y)) { (SIM.placeMitWeg || G.place)(tp, x, y); if (S().b.length > vor) break; } } } catch (e) { console.warn('k3 setze', e); }
  finally { if (window.ui) ui.toast = tst; SIM.setRot(rot); }
  if (S().b.length > vor) { b = S().b[S().b.length - 1]; if (b.t !== tp) b = bT(tp); }
  const weg = g0 - S().gold; S().gold = g0; if (weg > 0) { const L = S().ledger; for (const k of ['s_l_bau', 's_l_weg']) for (const m of [L.today, L.month]) if (m[k] < 0) m[k] = Math.min(0, m[k] + weg); }   // ein automatisch gelegter Weg kostet hier nichts
  return b;
}
const bildDa = tp => hat(SIM.LVA[tp] + '1');
// ---------- Hotel ----------
const hotelB = () => bT('hotel');
const z13 = () => { const f = F(), U = T3.hotelUI; return f.k3_finale ? U.z13Wilma : ((S().story.k3 || {}).intro || {}).fall6 ? U.z13Vorhang : U.z13; };
function hotelV(b) { const f = F(), v = f.k3_finale ? 2 : ((S().story.k3 || {}).intro || {}).fall6 ? 1 : 0; if (b && b.v !== v) { b.v = v; try { window.VIEW && VIEW.changed('b', b); } catch (e) { /* egal */ } } }   // Fenster von Zimmer 13: dunkel / Vorhang / Licht
function herrichten() {
  const s = S(), f = F(); if (hotelB()) return hotelB(); if (!bildDa('hotel')) return null;
  if (s.gold < BAL.hotelReno) { toast(t('s_no_geldX', { g: Math.ceil(BAL.hotelReno - s.gold) })); return null; }
  const W = window.K3WELT, p = W && W.feld('hotel'); if (!p || p.vor) return null;
  const pl = W.gib('hotel'), b = setze('hotel', pl.x, pl.y);
  if (!b) { console.warn('k3 hotel: kein Platz'); return null; }
  buch(-BAL.hotelReno, 's_l_bau'); f.reno_hotel = 1; hotelV(b);
  try { SIM.sfx('combo'); window.SND && SND.play('bau'); } catch (e) { /* egal */ }
  G.emit('event', { type: 'renovated', b }); try { ui.close(); } catch (e) { /* egal */ }
  return b;
}
function ruineFenster() {
  const U = T3.hotelUI, s = S(), see = !window.GEBIET || GEBIET.has('see'), zuWenig = s.gold < BAL.hotelReno;
  const h = '<h2>' + esc(tx(U.ruine)) + '</h2><div class="body"><p style="margin-right:48px">' + esc(tx(U.ruineD)) + '</p><p class="mut sm">' + esc(t('s_d_hotelruine')) + '</p>' + (see ? '' : '<p class="warn">' + esc(tx(U.see)) + '</p>') +
    '<p class="mut sm">' + esc(tx(U.z13)) + '</p></div><div class="row"><button class="pri" id="k3reno"' + (!see || !zuWenig ? '' : ' disabled') + '>' + esc(see ? tx(U.herrichten).replace('{g}', fmt(BAL.hotelReno)) : tx(U.seeKauf)) + '</button></div>';
  ui._sheet('k3hotel', h, null, 'kfit kfirma');
  const bt = document.getElementById('k3reno'); if (bt) bt.onclick = () => { if (see) { herrichten(); return; } ui.close(); setTimeout(() => { try { GEBIET.offer('see'); } catch (e) { /* egal */ } }, 60); };   /* 72-KLEIN: ohne Seeufer führt der Knopf zur Kaufkarte */
}
// Altstand: Seeufer verbaut → Brief von Rosie + Platz frei wählbar (gratis)
function sternNoetig() {
  const f = F(), W = window.K3WELT; if (f.k3_hotelStern || f.reno_hotel || hotelB() || !W || !bildDa('hotel') || !hat('k3_hotelruine')) return false;
  if (!window.GEBIET || !GEBIET.has('see')) return false;   // erst, wenn das Seeufer gekauft ist (vorher gilt der Hinweis „erst Seeufer kaufen“)
  return !W.feld('hotel');   // kein Platz gefunden
}
function sternBrief() {
  const f = F(), Lt = T3.letters || {}; f.k3_hotelStern = 1; menue();
  let who = 'Rosie'; try { who = window.K2X.k2who(window.STORY_IN.R).who || who; } catch (e) { /* egal */ }
  window.SND && SND.play && SND.play('brief');
  G.post.add({ kind: 'story', k3hotel: 1, who, key: 'rosi', title: tx(Lt.hotelPlatz).slice(0, 60) + ' …', lines: [tx(Lt.hotelPlatz)], mood: 'nett' });
  toast(tx((T3.hilfe || {}).hotelPlatz) || tx(T3.hotelUI.setzen));
}
const sternOffen = () => F().k3_hotelStern === 1 && !hotelB();
function menue() {   // solange der Stern offen ist, steht das Grand im Baumenü (kostet nichts)
  const D = G.BDEF.hotel, c = G.CATS.find(c => c.id === 'services') || G.CATS[0]; if (!D || !c) return; const i = c.items.indexOf('hotel');
  if (sternOffen()) { D.hidden = 0; if (i < 0) c.items.push('hotel'); } else { D.hidden = 1; if (i >= 0) c.items.splice(i, 1); }
}
function platzWaehlen() { try { ui.close(); setTimeout(() => ui._bm && ui._bm.pickTool ? ui._bm.pickTool('hotel') : ui.tool && ui.tool('hotel'), 40); } catch (e) { /* egal */ } }
function sternLesen(it) {
  const Lt = T3.letters || {}, U = T3.hotelUI; let w = { who: it.who, portraitLook: null }; try { w = window.K2X.k2who('rosi'); } catch (e) { /* egal */ }
  const ch = sternOffen() ? [{ id: 'k3platz', label: tx(U.setzen), run: platzWaehlen }, { id: 'later', label: t('s_ui_later'), run: () => { it.read = 0; } }] : undefined;
  window.STORY_IN.say({ who: w.who, portraitLook: w.portraitLook, lines: [tx(Lt.hotelPlatz)], mood: 'nett', choices: ch }); return true;
}
// ---------- Werk ----------
const idx = w => WERK.indexOf(w);
function personalKuerzen(b) {
  try { const d = DB(b), st = S().people.filter(p => p.job === b.id); if (d.jobs != null && st.length > d.jobs) { for (const p of st.slice(d.jobs)) p.job = 0; SIM.pDirty && SIM.pDirty(); } G.debug.hire(); } catch (e) { console.warn('k3 personal', e); }
}
function werkSetzen(wahl) {   // Gebäude zur Wahl hinstellen oder umstellen (kostet hier nichts – Geld bucht waehle())
  const tp = TYP[wahl]; if (!tp || !bildDa(tp)) return null; let b = werkB();
  if (b) { if (b.t !== tp) { try { window.VIEW && VIEW.changed('b', b); } catch (e) { /* egal */ } b.t = tp; b.betrieb = 'stadt'; b.v = 0; b.earned = 0; b.stock = DB(b).ware ? DB(b).exp : 0; delete b.firma; delete b.kette; delete b.absatz; personalKuerzen(b); try { neuOcc(); window.VIEW && VIEW.changed('b', b); window.WEG && WEG.rebuild(); } catch (e) { /* egal */ } } return b; }
  const W = window.K3WELT, p = W && W.feld('werk'); if (!p || p.vor) return null;
  const pl = W.gib('werk'); b = setze(tp, pl.x, pl.y); if (!b) { if (!werkSetzen.w) { werkSetzen.w = 1; console.warn('k3 werk: kein Platz', window.GEBIET && !GEBIET.has('werk') ? '(Gebiet werk nicht gekauft)' : ''); } return null; }   // HOTFIX-FALL5: nur einmal melden; sichern() versucht es jeden Tag neu (z. B. nach dem Gebietskauf)
  b.v = 0; b.betrieb = 'stadt'; return b;
}
// Preis eines Wechsels: > 0 kostet, < 0 bringt Geld (Thorne zahlt später nur noch die Hälfte)
function wechselPreis(nach) {
  const von = F().k3_werk, n = sw().n || 0, f = BAL.wechselF + BAL.wechselJe * n; if (!von || von === nach) return 0;
  if (nach === 'thorne') return -Math.round(BAL.thorneGeld * BAL.thorneSpaeter / (1 + BAL.wechselJe * n) / 50) * 50;
  let g = (nach === 'genoss' ? BAL.genossKredit : BAL.kulturUmbau) * f; if (von === 'thorne') g += BAL.thorneGeld * BAL.rueckkauf;
  return Math.round(g / 50) * 50;
}
function folgen(wahl, erste) {   // Geld und Stimmung der ersten Wahl
  const s = S();
  if (wahl === 'thorne') { buch(BAL.thorneGeld, 's_l_foerder'); try { G.addHerz(BAL.thorneHerz); } catch (e) { /* egal */ } }
  if (wahl === 'genoss') { const L = s.loan || { debt: 0 }, z = (SIM.BANK_R && SIM.BANK_R[s.bankRate || 'mittel'] || { loan: 0.1 }).loan; L.debt = (L.debt || 0) + BAL.genossKredit * (1 + z); L.taken = (L.taken || 0) + BAL.genossKredit; s.loan = L; try { G.addHerz(BAL.genossHerz); } catch (e) { /* egal */ } }
  if (wahl === 'kultur') { zahle(BAL.kulturUmbau); rufPlus(); try { G.addHerz(BAL.kulturHerz); } catch (e) { /* egal */ } }
}
function zahle(g) {   // aus der Kasse; was fehlt, kommt auf Kredit
  const s = S(), bar = Math.max(0, Math.min(g, Math.floor(s.gold))), rest = g - bar; buch(-bar, 's_l_bau');
  if (rest > 0) { const L = s.loan || { debt: 0 }, z = (SIM.BANK_R && SIM.BANK_R[s.bankRate || 'mittel'] || { loan: 0.1 }).loan; L.debt = (L.debt || 0) + rest * (1 + z); L.taken = (L.taken || 0) + rest; s.loan = L; }
}
function rufPlus() { try { const r = S().ruf; if (r && r.v) r.v.live = (r.v.live || 0) + BAL.kulturRuf; } catch (e) { /* egal */ } }
function nachWahl(wahl, erste) {
  const w = sw(); if (erste) { w.tag = S().day; w.n = 0; folgen(wahl, true); } w.auf = S().day;
  const b = werkSetzen(wahl); if (!b) w.fehlt = 1; else delete w.fehlt;
  try { G.debug.hire(); } catch (e) { /* egal */ }
}
function wechsle(nach) {
  const f = F(), von = f.k3_werk; if (!von || von === nach || !TYP[nach]) return false; const g = wechselPreis(nach);
  if (g > 0 && S().gold < g) { toast(t('s_no_geldX', { g: Math.ceil(g - S().gold) })); return false; }
  if (g > 0) buch(-g, 's_l_bau'); else if (g < 0) buch(-g, 's_l_foerder');
  if (nach === 'kultur') rufPlus();
  const w = sw(); w.n = (w.n || 0) + 1; f.k3_werk = nach; nachWahl(nach, false);
  G.emit('event', { type: 'k3werk', wahl: nach, wechsel: 1 }); try { SIM.sfx('combo'); } catch (e) { /* egal */ }
  return true;
}
// Fremde Firma: Gewerbesteuer je Tag (vor ECO), nur an Werktagen voll – sim.js bookDay (// K3WERK)
function tagGeld(b) {
  if (b.t !== 'werk_t' || b.closed || b.ohneWeg) return 0; const d = DB(b), q = d.jobs ? clamp((b.staff || 0) / d.jobs, 0, 1) : 0;
  return BAL.thorneSteuer[clamp((b.lv || 1) - 1, 0, 3)] * q * ((S().day % 7) < 5 ? 1 : 0.3) * (b.ketteF ? clamp(b.ketteF, 0.85, 1.3) : 1);
}
function stufeHoch(b) { const from = b.lv || 1; if (from >= 4) return false; try { window.VIEW && VIEW.changed('b', b); } catch (e) { /* egal */ } b.lv = from + 1; try { neuOcc(); window.VIEW && VIEW.changed('b', b); } catch (e) { /* egal */ } G.emit('event', { type: 'upgraded', b, from }); return true; }
function takt() {   // einmal je Spieltag (K3GAST.tag)
  if (!S() || !k3ab()) return; const f = F(), w = sw();
  try { sichern(); } catch (e) { console.warn('k3 sichern', e); }
  const b = werkB();
  if (b && b.t === 'werk_t' && (b.lv || 1) < 4 && S().day - (w.auf != null ? w.auf : S().day) >= BAL.thorneAusbau && (b.staff || 0) >= DB(b).jobs * 0.75) { w.auf = S().day; if (stufeHoch(b)) { try { toast(t('s_up_done', { b: SIM.bn(b) })); G.debug.hire(); } catch (e) { /* egal */ } } }
  if (b && b.t === 'werk_k' && !b.closed && !b.ohneWeg) { try { G.debug.fame(BAL.kulturAnsehenTag * (0.7 + 0.1 * (b.lv || 1)), 'kultur'); } catch (e) { /* egal */ } }
  if (b && b.t === 'werk_g') { const k = b.kette || {}; b.absatz = BAL.genossAbsatz[0] + BAL.genossAbsatz[1] * ((k.holz === 1 ? 1 : 0) + (k.ziegel === 1 ? 1 : 0)); }   // läuft nach ketteDay: Holz und Ziegel aus dem Tal heben den Absatz
  hotelV(hotelB());
}
// alles, was nach Flags da sein muss, hinstellen (Laden alter Stände, verpasste Ereignisse, Bild kam später)
function sichern() {
  if (!k3ab()) return; const f = F();
  if (f.k3_werk && TYP[f.k3_werk]) { const b = werkB(); if (!b || b.t !== TYP[f.k3_werk]) nachWahl(f.k3_werk, sw().tag == null); }
  if (f.reno_hotel && !hotelB() && bildDa('hotel')) { const W = window.K3WELT, p = W && W.feld('hotel'); let hb = null; if (p && !p.vor) { const pl = W.gib('hotel'); hb = setze('hotel', pl.x, pl.y); if (hb) hotelV(hb); } if (!hb) { if (!f.k3_hotelStern) sternBrief(); else if (f.k3_hotelStern !== 1) { f.k3_hotelStern = 1; menue(); } } }   // HOTFIX-FALL5: Grand abgerissen/Platz verbaut → Bau-Stern wieder offen (sonst hängen Fall 6 und Mittelstadt)   // Dev-Sprung / fremder Stand: Flag ohne Haus
  if (sternNoetig()) sternBrief();
  if (hotelB() && !f.reno_hotel) f.reno_hotel = 1;   // HOTFIX-HOTEL: Grand steht schon, Flag fehlt → Aufgabe nicht hängen lassen
  menue();
}
// ---------- Fenster: stilles Werk, Weiche (drei Karten), Besitz ändern ----------
const QW = () => T3.Q.weiche || {};
const weicheLaeuft = () => { try { const K = window.K3 && K3.on ? K3.state : null, q = K && K3.Q3[K.i]; return !!(q && q.id === 'weiche' && K.intro.weiche && !F().k3_werk); } catch (e) { return false; } };
function stillFenster() {
  const U = T3.werkUI, an = weicheLaeuft();
  const h = '<h2>' + esc(t('s_b_werk')) + '</h2><div class="body"><p style="margin-right:48px">' + esc(tx(U.still)) + '</p><p class="mut sm">' + esc(t('s_d_werk')) + '</p><p class="mut sm">' + esc(tx(U.kessel)) + '</p></div>' + (an ? '<div class="row"><button class="pri" id="k3wahl">' + esc(tx(QW().t)) + '</button></div>' : '');
  ui._sheet('k3werk', h, null, 'kfit kfirma');
  const bt = document.getElementById('k3wahl'); if (bt) bt.onclick = () => weicheFenster();
}
const preisText = (i, erste) => { const w = WERK[i]; if (erste) return w === 'thorne' ? '+' + fmt(BAL.thorneGeld) + '\u00a0G' : w === 'genoss' ? t('s_l_kredit') + ' ' + fmt(BAL.genossKredit) + '\u00a0G' : '−' + fmt(BAL.kulturUmbau) + '\u00a0G'; const g = wechselPreis(w); return (g < 0 ? '+' : '−') + fmt(Math.abs(g)) + '\u00a0G'; };
function karten(erste) {
  const T = QW(), jetzt = F().k3_werk; let h = '';
  for (let i = 0; i < 3; i++) { if (WERK[i] === jetzt) continue; const g = erste ? 0 : wechselPreis(WERK[i]), zu = !erste && g > 0 && S().gold < g;
    h += '<div class="kbk k3karte"><h3>' + esc(tx(T.choices[i])) + ' <small class="kst-lv">' + esc(preisText(i, erste)) + '</small></h3><p class="sm">' + esc(tx(T.info[i])) + '</p><div class="row"><button class="' + (erste ? 'pri' : 'ghost') + '" data-k3w="' + i + '"' + (zu ? ' disabled' : '') + '>' + esc(erste ? tx(T.choices[i]) : tx(T3.werkUI.wechsel).replace('{g}', (g < 0 ? '+' : '') + fmt(Math.abs(g)))) + '</button></div></div>'; }
  return h;
}
function weicheFenster() {   // ersetzt die Dialog-Form von story-k3.js (K3.weiche): drei Karten, das Spiel wartet
  if (F().k3_werk) return wechselFenster(); const T = QW(), U = T3.werkUI;
  ui._sheet('k3weiche', '<h2>' + esc(t('s_b_werk')) + '</h2><div class="body"><p class="mut sm" style="margin-right:48px">' + esc(tx(U.kopf)) + '</p>' + karten(true) + '<p class="mut sm">' + esc(tx(U.kessel)) + '</p></div>', null, 'kfit kfirma');
  for (const bt of document.querySelectorAll('#sheet [data-k3w]')) bt.onclick = () => waehle(+bt.dataset.k3w);
}
function waehle(i) {
  const f = F(), T = QW(); if (f.k3_werk || !WERK[i]) return; f.k3_werk = WERK[i]; try { ui.close(); } catch (e) { /* egal */ }
  G.emit('event', { type: 'k3werk', wahl: WERK[i] });
  try { window.K2X.k2say([T.answers[i], T.answers2[i]].filter(Boolean), { auto: 1 }); } catch (e) { /* egal */ }
}
function wechselFenster() {
  const T = QW(), U = T3.werkUI, i = idx(F().k3_werk); if (i < 0) return weicheFenster();
  ui._sheet('k3weiche', '<h2>' + esc(tx(T.t)) + '</h2><div class="body"><p style="margin-right:48px"><b>' + esc(tx(U.besitz[i])) + '</b></p><p class="mut sm" style="margin-right:48px">' + esc(tx(U.wechselD)) + '</p>' + karten(false) + '</div>', null, 'kfit kfirma');
  for (const bt of document.querySelectorAll('#sheet [data-k3w]')) bt.onclick = () => { if (wechsle(WERK[+bt.dataset.k3w])) { try { ui.close(); } catch (e) { /* egal */ } } };
}
// ---------- Gebäudekarte (ui.js liest G.buildingInfo): Zeilen und Knöpfe für Hotel, Motel und Werk ----------
if (!G.buildingInfo._k3) { const alt = G.buildingInfo; G.buildingInfo = function (b) { const o = alt.apply(this, arguments); try { if (o && b) karte(b, o); } catch (e) { console.warn('k3 karte', e); } return o; }; G.buildingInfo._k3 = 1; }
function karte(b, o) {
  const d = DB(b), GA = window.K3GAST, U = T3.hotelUI, SU = T3.sterne; o.lines = o.lines || []; o.actions = o.actions || [];
  const sternZeile = () => { if (!GA || !k3ab()) return; const v = GA.sterne(); o.lines.push(tx(SU.titel) + ': ' + (v == null ? tx(SU.keine) : tx(SU.zeile).replace('{s}', GA.fmtS(v)))); o.actions.push({ id: 'k3sterne', label: tx(SU.titel), fn: () => GA.fenster() }); };
  if (b.t === 'hotel') {
    const gz = t('s_bi_gaeste', { n: b.gaeste || 0, m: d.rooms, s: b.gaesteSum || 0 }), i = o.lines.indexOf(gz);
    const zeilen = [tx(U.fluegel[clamp((b.lv || 1) - 1, 0, 3)]) + ' · ' + tx(U.zimmer).replace('{b}', b.gaeste || 0).replace('{z}', d.rooms), tx(z13())]; if (F().k3_nell) zeilen.push(tx(U.z12));
    if (i >= 0) o.lines.splice(i, 1, ...zeilen); else o.lines.unshift(...zeilen);
    sternZeile(); if (!sternOffen()) o.actions = o.actions.filter(a => a.id !== 'move');
  } else if (d.rooms && !b.closed) sternZeile();
  if (WAHL[b.t]) { const W = T3.werkUI, i = idx(WAHL[b.t]);
    o.lines.unshift(tx(W.besitz[i])); o.lines.push(tx(b.t === 'werk_k' && !(b.v & 1) ? W.wand : W.kessel));
    o.actions = o.actions.filter(a => a.id !== 'move' && !(b.t === 'werk_t' && a.id === 'up'));   // das Werk bleibt, wo es steht; Thorne baut selbst aus
    o.actions.push({ id: 'k3wechsel', label: tx(W.wechsel).replace(' ({g}\u00a0G)', '').replace(' ({g} G)', ''), fn: () => wechselFenster() }); }
}
// ---------- Versammlung „auf dem Platz“: ENTSCH-Ablauf (Brief mit Stimmungsbild aus echten Zahlen), danach die sechs Stimmen von story-k3.js ----------
function platzZahlen() {
  const P = S().people, A = P.filter(p => p.age >= 18), ohne = A.filter(p => p.role === 'erwachsen' && !p.job).length, alt = A.filter(p => p.age >= 60).length, n = A.length;
  const zahl = clamp(Math.round(n * 0.25 + ohne * 0.6), 1, Math.max(1, n)), zahl2 = clamp(Math.round(n * 0.2 + alt * 0.5), 0, Math.max(0, n - zahl));
  return { zahl, zahl2, n: Math.max(0, n - zahl - zahl2) };
}
let platzAn = null, platzT = 0;
function versammlung() {
  const K = window.K3 && K3.state, leise = () => { try { K3._t.versammlung(); } catch (e) { /* egal */ } }; if (!K || K.vers || S().stat.versammlung) return;
  try { const E = window.ENTSCH, kat = window.ENTSCHEID_KATALOG, a = (window.STORY_IN && STORY_IN.main && STORY_IN.main(STORY_IN.R)) || S().people.find(p => p.age >= 18);
    if (!E || !E.zwinge || !E._schritte || !kat || !kat.byId('werkPlatz') || !a || E.zu) return leise();
    if (!versammlung._s) { versammlung._s = 1; E._schritte.push(() => { if (platzAn) E.kontext.werkPlatz = platzAn; }); }
    const z = platzZahlen(); platzAn = { a, zahl: z.zahl, zahl2: z.zahl2, ort: String(z.n) }; let rec = null; try { rec = E.zwinge('werkPlatz'); } finally { platzAn = null; }
    if (!rec || !rec.id) return leise();
    sw().vers = rec.id; versWarte(); E.lies(rec.id);
  } catch (e) { console.warn('k3 versammlung', e); leise(); }
}
function versWarte() {   // entschieden (oder Frist um)? Dann reden die sechs Stimmen, story-k3.js zählt die Versammlung
  if (platzT) return; platzT = setInterval(() => { try { const w = S() && sw(); if (!w || !w.vers) { clearInterval(platzT); platzT = 0; return; }
    if (window.ENTSCH && ENTSCH.offen.some(r => r.fid === 'werkPlatz')) return; w.vers = 0; clearInterval(platzT); platzT = 0;
    const K = window.K3 && K3.state; if (K && !K.vers && !S().stat.versammlung) K.vers = { n: 0 }; } catch (e) { /* egal */ } }, 1000);
}
// ---------- Anschluss ----------
function anschluss() {
  const W = window.K3WELT; if (W && W.HOOK) { W.HOOK.hotel = () => { if (!hotelB()) ruineFenster(); else if (!F().reno_hotel) F().reno_hotel = 1; };   /* HOTFIX-HOTEL */ W.HOOK.werk = () => { if (!werkB()) stillFenster(); }; }
  if (window.K3) { K3.weiche = weicheFenster; K3.versammlung = versammlung; }
  const H = window.STORY_K3; if (H && !H._k3p5) { const r0 = H.read; H.read = it => (it && it.k3hotel ? sternLesen(it) : r0(it)); H._k3p5 = 1; }
}
try { anschluss(); } catch (e) { console.warn('k3 anschluss', e); }
G.on('event', e => { if (!S()) return;
  if (e.type === 'k3werk' && !e.wechsel) { try { nachWahl(e.wahl, sw().tag == null); } catch (x) { console.warn('k3 werk', x); } }
  if (e.type === 'built' && e.b && e.b.t === 'hotel' && F().k3_hotelStern === 1) { const f = F(); f.k3_hotelStern = 2; f.reno_hotel = 1; hotelV(e.b); menue(); G.emit('event', { type: 'renovated', b: e.b }); }   // Altstand: selbst gesetzt, gratis, gleich hergerichtet
  if (e.type === 'gebiet' && (e.id === 'see' || e.id === 'werk')) setTimeout(() => { try { sichern(); } catch (x) { /* egal */ } }, 50); });
let erst = 0; const start = () => { if (!S()) return void setTimeout(start, 500); if (erst) return; erst = 1; try { anschluss(); sichern(); if (sw().vers) versWarte(); } catch (e) { console.warn('k3 start', e); } };
setTimeout(start, 800);
window.K3BAU = { BAL, WERK, TYP, defs, herrichten, ruineFenster, stillFenster, weicheFenster, wechselFenster, waehle, wechsle, wechselPreis, werkSetzen, tag: tagGeld, takt, sichern, sternBrief, sternOffen, platzWaehlen, hotelB, werkB, versammlung, platzZahlen, _setze: setze };
})();
