// Fogwick – Neue Gebäude 32, Etappe 3 (Konzept „Neue Gebäude 32.md“, Runde 2: Ketten fertig machen + Einkaufen).
// Landhandel „Seed & Feed“ (3×2): neue Ware „Futter & Saat“ → Höfe, Kuhstall, Hühnerhof, Gärtnerei, Fischteich, Viehmarkthalle (+ Weiden-Flächen in der Nähe).
// Süßwaren „Honeydrop Sweets & Popcorn“ (2×2, Laden mit Werkstatt): Honig (Stamm), Milch, Mehl, Eier, Obst rein → neue Ware „Süßwaren“ an Kino (Stamm),
//   Café, Jahrmarkt (Zuckerwatte-Bude), Kaufhaus, Theater, Spielhalle, Kiosk …
// Modeladen „Shoulder Pad Palace“ (2×2): Strickwaren (Stamm), Drucksachen (Modehefte, Zusatz). Spielwaren „Wonder Crate Toys“ (2×2): Spielwaren der
//   Spielzeugfabrik (Stamm), Drucksachen (Hefte), Möbel der Schreinerei (Holzspielzeug), Süßwaren (Zusatz).
// Hängt sich an js/gebaeude32.js (GEB32: gleiche Haken in sim.js für Gebäude, Stufen-Grafik, Ausstrahlungen, Kombos, Waren; ABZ0/NEB in verknuepfung.js).
// Lädt NACH gebaeude32.js, gross32.js und gross32b.js, VOR sim.js. Grafik: js/art-neu32c.js.
// Bestehende Betriebe verlieren nie etwas: neue Waren sind bei ihnen Zusatz-Ware bzw. Stamm ohne Abzug (fehlt sie, kostet es nichts).
(() => {
'use strict';
const E = window.GEB32; if (!E) { console.warn('gebaeude32c: GEB32 fehlt'); return; }
const IDS = ['landhandel', 'suesswaren', 'modeladen', 'spielladen'];
// [S] Preis = Stufe 1 laut Konzept; Ausbau ~55/90/140 % wie die Runde-1-Gebäude; Werte wie vergleichbare Läden (Comic-Laden, Plattenladen, Getränkemarkt)
const BDEF = {
  landhandel: { w: 3, h: 2, cost: 1600, tier: 0, cat: 'farm', gewinn: 80, jobs: 2, shift: [6, 16], days: 'mosa', lease: 1, macht: 'futter', prodCap: 20, kfAbs: 1, need: { pop: 30 }, fans: ['land', 'arbeiter', 'alt'], gegner: ['fein'],
    lvs: [{ cost: 900, gewinn: 102, prodCap: 35 }, { cost: 1450, gewinn: 128, prodCap: 55, jobs: 3 }, { cost: 2300, gewinn: 160, prodCap: 80, jobs: 4 }] },
  suesswaren: { w: 2, h: 2, cost: 1200, tier: 0, cat: 'shops', gewinn: 60, jobs: 2, open: [9, 19], days: 'mosa', tags: ['essen', 'shopping', 'klatsch'], price: 1, exp: 9, lease: 1, macht: 'suess', prodCap: 20, need: { pop: 80 }, fans: ['familie', 'jung'],
    lvs: [{ cost: 700, gewinn: 76, exp: 11, prodCap: 35 }, { cost: 1100, gewinn: 96, exp: 13, prodCap: 55, jobs: 3 }, { cost: 1700, gewinn: 120, exp: 15, prodCap: 80, jobs: 3 }] },
  modeladen: { w: 2, h: 2, cost: 1400, tier: 0, cat: 'shops', gewinn: 72, jobs: 2, open: [10, 19], days: 'mosa', tags: ['shopping', 'kunst', 'tanz'], price: 2, exp: 8, lease: 1, need: { pop: 130 }, fans: ['jung', 'fein'], gegner: ['alt'],
    lvs: [{ cost: 800, gewinn: 90, exp: 10 }, { cost: 1300, gewinn: 114, exp: 12, jobs: 3 }, { cost: 2000, gewinn: 142, exp: 14, jobs: 3 }] },
  spielladen: { w: 2, h: 2, cost: 1100, tier: 0, cat: 'shops', gewinn: 55, jobs: 1, open: [9, 18], days: 'mosa', tags: ['basteln', 'arcade', 'shopping'], price: 1, exp: 8, lease: 1, need: { pop: 80 }, fans: ['familie', 'jung'],
    lvs: [{ cost: 650, gewinn: 70, exp: 10 }, { cost: 1000, gewinn: 88, exp: 12, jobs: 2 }, { cost: 1550, gewinn: 110, exp: 14, jobs: 2 }] },
};
const AURA = { landhandel: [['leben', 1, 3, 'bauern'], ['geruch', -1, 2, 'futter'], ['verkehr', -1, 2, 'traktoren']],
  suesswaren: [['leben', 2, 3, 'naschen'], ['laerm', -1, 2, 'kinderschar']], modeladen: [['leben', 2, 3, 'mode'], ['verkehr', -1, 2, 'kundschaft']],
  spielladen: [['leben', 2, 3, 'spielsachen'], ['laerm', -1, 2, 'kinderschar']] };
// Nachbar-Kombos (+8 % je Paar im Umkreis 5)
const KOMBO = [['landhandel', 'hof'], ['landhandel', 'muehle'], ['landhandel', 'vet'], ['landhandel', 'landmaschinen'], ['landhandel', 'viehmarkt'], ['landhandel', 'kornspeicher'],
  ['suesswaren', 'kino'], ['suesswaren', 'imkerei'], ['suesswaren', 'spielhalle'], ['suesswaren', 'eisdiele'], ['suesswaren', 'jahrmarkt'],
  ['modeladen', 'salon'], ['modeladen', 'disco'], ['modeladen', 'strickerei'], ['modeladen', 'photo'],
  ['spielladen', 'kindergarten'], ['spielladen', 'spielplatz'], ['spielladen', 'comics'], ['spielladen', 'spielfabrik']];
// Neue Waren: Futter & Saat (haltbar, Rest geht an Bauern von auswärts → min 0,55), Süßwaren (haltbar → 0,6)
const GUETER = { futter: { von: 'landhandel', roh: 'frei', an: [], min: 0.55 }, suess: { von: 'suesswaren', roh: 'frei', an: ['kino'], min: 0.6 } };
// Stamm-Abnehmer ohne Abzug (verknuepfung.js: zuerst bedient, fehlt die Ware, kostet es nichts)
const ABZ0 = ['suess:kino', 'honig:suesswaren', 'strick:modeladen', 'spielwaren:spielladen'];
// Zusatz-Abnehmer (verknuepfung.js: ohne Abzug, alle Nebenwaren zusammen höchstens +15 %)
const NEB = { futter: ['hof', 'dairyfarm', 'huehner', 'gaertnerei', 'fischteich', 'viehmarkt'], mehl: ['landhandel', 'suesswaren'],
  milch: ['suesswaren'], eier: ['suesswaren'], obst: ['suesswaren'],
  suess: ['cafe', 'jahrmarkt', 'kaufhaus', 'theater', 'spielhalle', 'kiosk', 'videothek', 'supermarkt', 'gemischt', 'rollschuh', 'lido', 'eisdiele', 'spielladen'],
  druck: ['modeladen', 'spielladen'], moebel: ['spielladen'] };
// ---------- an GEB32 anhängen (sim.js / verknuepfung.js lesen diese Listen erst nach diesem Skript) ----------
for (const k of IDS) { if (!E.BDEF[k]) E.BDEF[k] = BDEF[k]; if (!E.IDS.includes(k)) E.IDS.push(k); if (!E.AURA[k]) E.AURA[k] = AURA[k]; }
for (const p of KOMBO) E.KOMBO.push(p);
for (const g in GUETER) if (!E.GUETER[g]) E.GUETER[g] = GUETER[g];
if (E.GUETER.honig && !E.GUETER.honig.an.includes('suesswaren')) E.GUETER.honig.an.push('suesswaren');
if (E.GUETER.strick && !E.GUETER.strick.an.includes('modeladen')) E.GUETER.strick.an.push('modeladen');
{ const B = window.GROSS32B; if (B && B.GUT && B.GUT.spielwaren && !B.GUT.spielwaren.an.includes('spielladen')) B.GUT.spielwaren.an.push('spielladen'); }
for (const a of ABZ0) if (!E.ABZ0.includes(a)) E.ABZ0.push(a);
{ const N = E.NEB || (E.NEB = {}); for (const g in NEB) { const L = N[g] || (N[g] = []); for (const t of NEB[g]) if (!L.includes(t)) L.push(t); } }
for (const k of ['suesswaren', 'modeladen', 'spielladen']) if (!E.DEMO_AUS.includes(k)) E.DEMO_AUS.push(k);   // Demo (Kapitel 1): nur der Landhandel (Konzept Abschnitt 10)
{ const o = E.reg; E.reg = (BD, CATS) => { o(BD, CATS);
  const add = (c, id, sub) => { const C = CATS.find(x => x.id === c); if (!C || C.items.includes(id)) return; C.items.push(id); if (sub && C.subs) { const S = C.subs.find(x => x.id === sub); if (S && !S.items.includes(id)) S.items.push(id); } };
  add('farm', 'landhandel'); add('shops', 'suesswaren', 'alltag'); add('shops', 'modeladen', 'besonders'); add('shops', 'spielladen', 'besonders'); }; }

// ---------- Futter & Saat: Wirkung (Haken sim.js ecoDay, nach GROSS32B.nachEco – einmal je Tageswechsel) ----------
// Belieferte Betriebe (b.kette.futter === 1, Plätze nach der 4er-Regel in verknuepfung.js): Absatz +8 %. Weiden-Flächen bis 12 Felder um einen Landhandel:
// je Stufe 2 Weiden, ebenfalls +8 %. Jede belieferte Weide hebt den Absatz des Landhandels um 4 % (Deckel 1,15).
const FUT = 0.08, WEIDE_JE_LV = 2, WEIDE_R = 12;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DB = b => { try { return SIM.DB(b); } catch (e) { return BDEF[b.t] || {}; } };
const lvOf = b => clamp(b.lv || 1, 1, 4);
const act = b => !b.closed && !b.ohneWeg && b.betrieb !== 'leer' && (!DB(b).jobs || b.staff > 0);
function weidenVon(b) { const FL = window.FLAECHE; if (!FL || !FL.liste) return []; const d = DB(b), out = [];
  for (const id of FL.liste('weide')) { let a = 99; try { a = FL.abstand(id, b.x, b.y, d.w, d.h); } catch (e) { /* egal */ } if (a <= WEIDE_R) out.push([id, a]); }
  return out.sort((p, q) => p[1] - q[1] || String(p[0]).localeCompare(String(q[0]))).map(x => x[0]); }
function nachEco() { const s = window.G && G.S; if (!s) return; const st = s.fut32 = { d: s.day, b: 0, w: {} };
  for (const b of s.b) { if (b.closed || b.absatz == null || !b.kette || b.kette.futter !== 1) continue; b.absatz = Math.min(Math.max(b.absatz, 1.25), b.absatz * (1 + FUT)); st.b++; }
  const E2 = s.flEco || {}, done = new Set();
  for (const lh of s.b.filter(b => b.t === 'landhandel' && act(b))) { let n = 0, cap = lvOf(lh) * WEIDE_JE_LV;
    for (const id of weidenVon(lh)) { if (n >= cap) break; if (done.has(id) || !E2[id] || E2[id].absatz == null) continue; done.add(id); E2[id].absatz *= 1 + FUT; n++; }
    st.w[lh.id] = n; if (n && lh.absatz != null) lh.absatz = Math.min(Math.max(lh.absatz, 1.15), lh.absatz * (1 + 0.04 * n)); } }
// ---------- Gebäudekarte ----------
const tt = (k, o) => { try { return window.t(k, o); } catch (e) { return k; } };
function karte(b, o) { o.lines = o.lines || []; const s = G.S, st = s.fut32 || { w: {} };
  if (b.t === 'landhandel') { const kunden = s.b.filter(x => x.kette && x.kette.futter === 1).length, w = st.w[b.id] || 0, mw = weidenVon(b).length;
    o.lines.unshift(tt('s_g32c_lh', { n: kunden, w }), tt(mw ? 's_g32c_lhW' : 's_g32c_lhW0', { m: lvOf(b) * WEIDE_JE_LV })); }
  else if (b.kette && b.kette.futter === 1) o.lines.unshift(tt('s_g32c_fut'));
  if (b.t === 'suesswaren') { const ein = ['honig', 'milch', 'mehl', 'eier', 'obst'].filter(g => b.kette && b.kette[g] === 1).map(g => tt('s_gut_' + g)); o.lines.unshift(ein.length ? tt('s_g32c_sw', { a: ein.join(', ') }) : tt('s_g32c_sw0')); } }
function anschluss() { if (!window.G || !G.buildingInfo) return false;
  if (!G.buildingInfo._g32c) { const alt = G.buildingInfo; G.buildingInfo = function (b) { const o = alt.apply(this, arguments); try { if (o && b && (IDS.includes(b.t) || (b.kette && b.kette.futter === 1))) karte(b, o); } catch (e) { console.warn('gebaeude32c karte', e); } return o; }; G.buildingInfo._g32c = 1; }
  return true; }
{ let n = 0; (function an() { let ok = false; try { ok = anschluss(); } catch (e) { /* egal */ } if (!ok && ++n < 120) setTimeout(an, 250); })(); }

// ---------- Texte DE/EN ----------
const DE = { s_b_landhandel: 'Landhandel', s_b_landhandel_2: 'Landhandel mit Vordach', s_b_landhandel_3: 'Landhandel mit Ladenanbau', s_b_landhandel_4: 'Landhandel mit Siloturm',
  s_d_landhandel: '„Seed & Feed“ – Futter und Saatgut für Höfe, Weiden, Gärtnerei und Fischteich. Bestellt Tiere von auswärts günstiger mit. Kleie von der Mühle macht ihn besser. Treffpunkt der Bauern.',   /* 32-HOF */
  s_b_suesswaren: 'Süßwarenladen', s_b_suesswaren_2: 'Süßwarenladen mit Popcornwagen', s_b_suesswaren_3: 'Süßwarenladen mit Zuckerküche', s_b_suesswaren_4: 'Süßwaren-Paradies',
  s_d_suesswaren: '„Honeydrop Sweets & Popcorn“ – Bonbons, Popcorn und Zuckerwatte. Braucht Honig, gern auch Milch, Mehl, Eier und Obst. Beliefert Kino, Café, Jahrmarkt und Kaufhaus.',
  s_b_modeladen: 'Modeladen', s_b_modeladen_2: 'Modeladen mit Markise', s_b_modeladen_3: 'Modeladen mit Laufsteg-Fenster', s_b_modeladen_4: 'Mode-Palast',
  s_d_modeladen: '„Shoulder Pad Palace“ – Schulterpolster, Neonfarben, Glitzer. Strickwaren aus dem Ort und Modehefte von der Druckerei machen ihn besser.',
  s_b_spielladen: 'Spielwarenladen', s_b_spielladen_2: 'Spielwarenladen mit Markise', s_b_spielladen_3: 'Spielwarenladen mit Türmchen', s_b_spielladen_4: 'Spielwaren-Wunderland',
  s_d_spielladen: '„Wonder Crate Toys“ – Kreisel, Teddys, Bausteine. Spielwaren der Spielzeugfabrik, Holzspielzeug der Schreinerei und Hefte der Druckerei machen ihn besser.',
  s_gut_futter: 'Futter & Saat', s_gut_suess: 'Süßwaren',
  s_auy_futter: 'Futtergeruch', s_auy_naschen: 'Naschereien', s_auy_kinderschar: 'Kinderschar', s_auy_mode: 'Mode', s_auy_spielsachen: 'Spielsachen',
  s_g32c_lh: 'Futter & Saat geht an: {n} Betriebe · {w} Weiden (je +8\u00a0% Absatz)', s_g32c_lhW: 'Weiden bis 12 Felder entfernt: diese Stufe versorgt bis zu {m}', s_g32c_lhW0: 'Noch keine Weide in der Nähe – diese Stufe könnte {m} versorgen',
  s_g32c_fut: 'Futter & Saat vom Landhandel: +8\u00a0% Absatz', s_g32c_sw: 'Zutaten aus dem Ort: {a}', s_g32c_sw0: 'Honig (Imkerei), Milch, Mehl, Eier und Obst aus dem Ort machen die Süßwaren besser.',
  s_g32b_bude_honig: 'Zuckerwatte (Honig oder Süßwaren)', s_g32b_fair: 'Offen: Freitag bis Sonntag abends · Unterhalt nur an offenen Tagen', s_g32b_fair2: 'Offen: im Sommer täglich, sonst Freitag bis Sonntag · Unterhalt nur an offenen Tagen' };
const EN = { s_b_landhandel: 'Feed store', s_b_landhandel_2: 'Feed store with canopy', s_b_landhandel_3: 'Feed store with shop wing', s_b_landhandel_4: 'Feed store with silo tower',
  s_d_landhandel: '“Seed & Feed” – feed and seed for farms, pastures, the market garden and the fish pond. Orders animals from out of town for less. Bran from the mill makes it better. Where the farmers meet.',   /* 32-HOF */
  s_b_suesswaren: 'Candy shop', s_b_suesswaren_2: 'Candy shop with popcorn cart', s_b_suesswaren_3: 'Candy shop with sugar kitchen', s_b_suesswaren_4: 'Candy paradise',
  s_d_suesswaren: '“Honeydrop Sweets & Popcorn” – candy, popcorn and cotton candy. Needs honey, and likes milk, flour, eggs and fruit. Supplies the cinema, café, fair and department store.',
  s_b_modeladen: 'Fashion boutique', s_b_modeladen_2: 'Fashion boutique with awning', s_b_modeladen_3: 'Fashion boutique with runway window', s_b_modeladen_4: 'Fashion palace',
  s_d_modeladen: '“Shoulder Pad Palace” – shoulder pads, neon colors, sequins. Knitwear from town and fashion magazines from the print shop make it better.',
  s_b_spielladen: 'Toy shop', s_b_spielladen_2: 'Toy shop with awning', s_b_spielladen_3: 'Toy shop with turret', s_b_spielladen_4: 'Toy wonderland',
  s_d_spielladen: '“Wonder Crate Toys” – spinning tops, teddies, building blocks. Toys from the toy factory, wooden toys from the carpenter and comics from the print shop make it better.',
  s_gut_futter: 'feed & seed', s_gut_suess: 'sweets',
  s_auy_futter: 'smell of feed', s_auy_naschen: 'treats', s_auy_kinderschar: 'crowds of kids', s_auy_mode: 'fashion', s_auy_spielsachen: 'toys',
  s_g32c_lh: 'Feed & seed goes to: {n} businesses · {w} pastures (+8\u00a0% sales each)', s_g32c_lhW: 'Pastures up to 12 tiles away: this level supplies up to {m}', s_g32c_lhW0: 'No pasture nearby yet – this level could supply {m}',
  s_g32c_fut: 'Feed & seed from the feed store: +8\u00a0% sales', s_g32c_sw: 'Local ingredients: {a}', s_g32c_sw0: 'Honey (apiary), milk, flour, eggs and fruit from town make the sweets better.',
  s_g32b_bude_honig: 'Cotton candy (honey or sweets)', s_g32b_fair: 'Open: Friday to Sunday evenings · upkeep only on open days', s_g32b_fair2: 'Open: daily in summer, otherwise Friday to Sunday · upkeep only on open days' };
if (window.I18N) { for (const k in DE) if (I18N.de[k] == null || k.startsWith('s_g32b_')) I18N.de[k] = DE[k]; for (const k in EN) if (I18N.en[k] == null || k.startsWith('s_g32b_')) I18N.en[k] = EN[k]; }
{ const GR = { landhandel: 'einen Landhandel', suesswaren: 'einen Süßwarenladen', modeladen: 'einen Modeladen', spielladen: 'einen Spielwarenladen' }, o = window.artB;
  if (typeof o === 'function') window.artB = id => (GR[id] && window.LANG !== 'en' ? GR[id] : o(id)); }
const SYN = { landhandel: 'landhandel lagerhaus futter saat saatgut kleie silo bauern landwirt dünger feed seed store farm supply grain sacks',
  suesswaren: 'süßwaren suesswaren süßigkeiten bonbon zuckerl popcorn zuckerwatte lutscher naschen candy sweets sweet shop lollipop honeydrop',
  modeladen: 'mode modeladen boutique kleidung kleider schulterpolster jacke fashion clothes clothing dress shoulder pad palace',
  spielladen: 'spielwaren spielzeug spielladen kreisel teddy bausteine puppe eisenbahn toys toy shop store wonder crate' };
{ let n = 0; (function syn() { if (window.SUCHWORT && SUCHWORT.SYN) { for (const k in SYN) if (!SUCHWORT.SYN[k]) SUCHWORT.SYN[k] = SYN[k]; try { SUCHWORT.reset(); } catch (e) { /* egal */ } return; } if (++n < 80) setTimeout(syn, 250); })(); }
window.GEB32C = { IDS, BDEF, AURA, KOMBO, GUETER, ABZ0, NEB, FUT, nachEco, weidenVon, karte };
})();
