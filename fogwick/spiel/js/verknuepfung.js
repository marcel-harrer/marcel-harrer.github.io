// Fogwick – 29-VERK Verknüpfungen Etappe 1 „Sehen“ (Konzept „Verknüpfungen“ A–D, Entscheidungen Haupt-Chat 1–7, 23.12.)
// 4er-Regel: ein Lieferant beliefert so viele Betriebe, wie er Stufen hat (1/2/3/4; fehlendes Personal sperrt Plätze anteilig).
// Wer schon Partner ist, bleibt es · sonst näher vor weiter. Ohne Lieferant: „von auswärts“ (Abzug wie bisher, nie Stillstand).
// Fuhrhof (Spedition): keine Reichweiten-Grenze mehr, Plätze je Stufe, Abnehmer nach Nähe auf alle Fuhrhöfe verteilt; weite Wege kosten
// etwas Bonus (sichtbar), nie Sperre. Landmaschinen/Tierarzt: Plätze für Höfe (nur gedeckte Höfe bekommen +25 % / +5 % Ernte).
// Holz-Kette: Sägewerk → Baumarkt (neu, ohne Abzug, solange er fehlt) + Sägewerk → Schreinerei → Möbelhaus.
// Die Prozentzahlen der Anzeige sind genau die Faktoren der Rechnung (Haken sim.js // 29-VERK: ecoDay, flEcoDay, ketteDay).
// Rechnen nur bei Tageswechsel (ketteDay) bzw. für die Anzeige bei neuem Tag/Bauen (Schlüssel Tag+Version) oder Feldwechsel des Schattens.
// Alte Spielstände: 30 Tage Bestandsschutz (alte Rechnung läuft weiter), Brief 5 Tage vorher, danach Ausgleichs-Kiste bei > 2 % Verlust.
// Spielstand: S.verk = { v, a: {consumerId:gut → producerId}, h: {farmId:lm|vet → supId}, schutz, brief }.
// Schnittstelle für Firmen (firmen.js): VERK.partner(b) → { plaetze, belegt, liefert: [{ id, t, g, d }], bekommt: [{ id, t, g, f }] }.
(() => {
'use strict';
if (!window.G || !window.SIM) return;
const S = () => G.S;
const en = () => window.LANG === 'en' || document.documentElement.lang === 'en', L = (d, e) => en() ? e : d;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, en() ? ',' : '.');
const DB = b => SIM.DB(b), K = () => SIM.KETTE || G.KETTE || {};
const bName = tp => safe(() => ui._bm.bName(tp), safe(() => SIM.nm(tp), tp));
const thumb = tp => safe(() => ui._bm.thumb(tp), '');
const gut = g => safe(() => window.t('s_gut_' + g), g);
const md = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const NEAR = 12, F_ORT = 1.15, F_AUS = 0.92, F_MIN = 1.08, DMIN = 0.80, DMAX = 1.45, SCHUTZ = 30;   // [S] wie bisher +15 % / −8 %, Deckel 0,80–1,45
const HS = { landmaschinen: { an: ['hof', 'dairyfarm', 'orchard', 'huehner'], f: 0.25, k: 'lm' }, vet: { an: ['hof', 'dairyfarm', 'huehner'], f: 0.05, k: 'vet' } };
const NEU = new Set(['holz:baumarkt']);   // neue Pflicht-Ware: zählt als Plus, fehlt sie, kein Abzug (Konzept E.2)
const pct = f => (f >= 1 ? '+' : '−') + Math.round(Math.abs(f - 1) * 100) + '\u00a0%';
const act = b => !b.closed && b.betrieb !== 'leer' && (!DB(b).jobs || b.staff > 0);

// Holz-Kette: Baumarkt nimmt Bretter vom Sägewerk (Entscheidung 5)
{ const H = K().holz; if (H && !H.an.includes('baumarkt')) H.an.push('baumarkt'); }
/* 31-KETTE: alles, was in echt passt, lässt sich verbinden – Zusatz-Abnehmer ohne Abzug, wenn die Ware fehlt; Nebenwaren zusammen höchstens +15 % */
/* 31-KETTE2: Gastronomie wie in echt – Brötchen (Imbiss), Milch (Wirtshaus, Hofladen), Obst (Diner-Kuchen, Kiosk-Saft, Wirtshaus-Most), Eier vom Hühnerhof (Frühstück, Kuchen, Eis) */
const NEB = { mehl: ['gemischt', 'pizzeria', 'cafe', 'diner', 'wirtshaus', 'grossmarkt', 'imbiss'], milch: ['gemischt', 'baeckerei', 'pizzeria', 'diner', 'kiosk', 'grossmarkt', 'wirtshaus', 'farmstand'],
  fleisch: ['gemischt', 'pizzeria', 'diner', 'grossmarkt'], obst: ['gemischt', 'supermarkt', 'eisdiele', 'baeckerei', 'cafe', 'grossmarkt', 'diner', 'kiosk', 'wirtshaus'], ziegel: ['baumarkt'],
  eier: ['diner', 'cafe', 'baeckerei', 'gemischt', 'supermarkt', 'eisdiele', 'farmstand', 'grossmarkt'],
  /* 32-NEU: Brauerei → Lokale, Getränkemarkt → Lokale/Freizeit, Gärtnerei → Küchen/Läden, Imkerei → Bäckerei/Café … (alles Zusatz-Ware, ohne Abzug, Deckel +15 %) */
  bier: ['wirtshaus', 'diner', 'pizzeria', 'disco', 'bowling', 'grossmarkt'], getraenke: ['wirtshaus', 'diner', 'pizzeria', 'imbiss', 'cafe', 'kiosk', 'disco', 'bowling', 'kino', 'eisdiele', 'lido', 'supermarkt', 'gemischt', 'spielhalle', 'rollschuh', 'sportsground', 'minigolf'],
  gemuese: ['pizzeria', 'diner', 'wirtshaus', 'imbiss', 'gemischt', 'supermarkt', 'farmstand', 'cafe', 'grossmarkt'], blumen: ['supermarkt', 'cafe', 'gemischt', 'wirtshaus'], honig: ['baeckerei', 'cafe', 'farmstand', 'gemischt', 'supermarkt', 'brauerei', 'kiosk', 'eisdiele'],
  /* 32-NEU Etappe 1b: Fisch → Küchen und Läden · Strickwaren → Läden, Sportplatz-Trikots · Kaffee → Lokale, Bäckerei, Tankstelle · Drucksachen → Kino-Plakate, Hefte, Schule, Rathaus, Bücherei, Post */
  fisch: ['wirtshaus', 'imbiss', 'supermarkt', 'diner', 'gemischt', 'grossmarkt', 'hotel'], strick: ['supermarkt', 'farmstand', 'grossmarkt', 'sportsground'],
  kaffee: ['diner', 'baeckerei', 'supermarkt', 'gemischt', 'tankstelle', 'kiosk', 'wirtshaus', 'imbiss', 'grossmarkt', 'hotel'],
  druck: ['comics', 'kino', 'videothek', 'records', 'supermarkt', 'gemischt', 'schule', 'library', 'rathaus', 'postoffice'] };
{ const add = (g, l) => { if (NEB[g]) for (const t of l) if (!NEB[g].includes(t)) NEB[g].push(t); }; add('obst', ['brauerei', 'getraenkemarkt']); add('milch', ['getraenkemarkt']); }   /* 32-NEU: Saft/Limo aus Obst, Milch im Getränkemarkt */
{ const X = safe(() => window.GROSS32 && GROSS32.NEB, null); if (X) for (const g in X) { if (!NEB[g]) NEB[g] = []; for (const t of X[g]) if (!NEB[g].includes(t)) NEB[g].push(t); } }   /* 32-GROSS: Kaufhaus und Theater als Zusatz-Abnehmer (ohne Abzug, Deckel +15 %) */
{ const X = safe(() => window.GEB32 && GEB32.NEB, null); if (X) for (const g in X) { if (!NEB[g]) NEB[g] = []; for (const t of X[g]) if (!NEB[g].includes(t)) NEB[g].push(t); } }   /* 32-NEU Etappe 3: Futter & Saat, Süßwaren, neue Läden als Zusatz-Abnehmer (ohne Abzug, Deckel +15 %) */
const ABZ0 = new Set(safe(() => window.GEB32 && GEB32.ABZ0, null) || []);   /* 32-NEU: Stamm-Abnehmer ohne Abzug (bier:getraenkemarkt, blumen:florist) – zuerst bedient, fehlt die Ware, kostet es nichts */
const NEBMAX = 1.15;
// 32-LUECKE (Ketten-Lücken 32, Punkte 2/5/7/8): ERSATZ = verarbeitete Ware ersetzt die Rohware beim selben Abnehmer (nur bei Zusatz-Ware).
// Wer die Ersatz-Ware schon voll (+15 %) bekommt, stellt sich bei der Rohware hinten an – Platz nur frei, wenn ein anderer wartet (Lieferant verliert nie Absatz).
const ERSATZ = { getraenke: { mit: ['bier'] }, mehl: { mit: ['brot'] }, honig: { mit: ['suess'], nur: ['jahrmarkt', 'kiosk', 'eisdiele', 'kaufhaus'] } };
const BUDE = { jahrmarkt: ['honig', 'fleisch', 'getraenke', 'spielwaren', 'suess', 'bier'] };   // 32-LUECKE: eigene Wirkung je Ware (Buden) – nie „satt“
{ const add = (g, l) => { if (!NEB[g]) NEB[g] = []; for (const t of l) if (!NEB[g].includes(t)) NEB[g].push(t); };   /* 32-LUECKE Punkt 8: fehlende Abnehmer (alle Zusatz, ohne Abzug) */
  add('bier', ['jahrmarkt', 'hotel']); add('getraenke', ['hotel', 'motel', 'tankstelle', 'grossmarkt']); add('druck', ['tankstelle', 'sparkasse', 'hotel']); add('suess', ['tankstelle', 'bowling', 'minigolf']);
  add('fleisch', ['farmstand', 'hotel']); add('gemuese', ['hotel']); add('milch', ['hotel']); add('eier', ['hotel', 'wirtshaus', 'pizzeria']); add('blumen', ['hotel', 'friedhof']); add('fisch', ['farmstand', 'pizzeria']);
  add('wartung', ['tankstelle', 'spedition', 'landmaschinen']);
  /* 32-LUECKE Punkt 5: Brot & Gebäck von der Bäckerei (statt Mehl direkt von der Mühle) */ add('brot', ['imbiss', 'diner', 'wirtshaus', 'cafe', 'hotel', 'farmstand', 'supermarkt', 'jahrmarkt']); }
{ const KK = K(), BD = safe(() => G.BDEF, {}) || {}; if (!KK.brot && BD.baeckerei) { KK.brot = { von: 'baeckerei', roh: 'frei', an: [], keep: 1 };   /* 32-LUECKE: keep = Bäckerei-Ertrag bleibt wie bisher */
    const d = BD.baeckerei; if (d.prodCap == null) { d.prodCap = 16; const PC = [16, 22, 30, 40]; if (d.lvs) d.lvs.forEach((x, i) => { x.prodCap = PC[Math.min(i, 3)]; }); } }
  if (KK.fleisch && !KK.fleisch.roh3 && BD.viehmarkt) KK.fleisch.roh3 = 'viehmarkt'; }   /* 32-LUECKE Punkt 8: Schlachtvieh aus der Viehmarkthalle zählt wie ein Hof */
const T = (k, de, en) => safe(() => { if (I18N.de[k] == null) I18N.de[k] = de; if (I18N.en[k] == null) I18N.en[k] = en; });   /* 32-LUECKE: Texte DE/EN */
T('s_gut_brot', 'Brot & Gebäck', 'bread & pastries'); T('s_gut_fassbier', 'Getränke (Fassbier)', 'drinks (draught beer)'); T('s_ke_ok2', 'Frische Zusatz-Ware: {g} (zusammen höchstens +15 % Ertrag)', 'Extra fresh goods: {g} (+15 % income at most, together)');
safe(() => { I18N.de.s_d_getraenkemarkt = '„Fizz & Barrel“ – Kisten voller Limo, Saft und Bier. Limo und Saft kommen von auswärts, Bier von der Brauerei im Ort bringt +15\u00a0%. Beliefert Lokale in der Nähe.';
  I18N.en.s_d_getraenkemarkt = '“Fizz & Barrel” – crates full of soda, juice and beer. Soda and juice come from out of town, beer from the local brewery adds +15\u00a0%. Supplies eateries nearby.'; });   /* 32-LUECKE Punkt 10 Kleinkram */
{ const KK = K(), BD = safe(() => G.BDEF, {}) || {}; if (!KK.eier && BD.huehner) KK.eier = { von: 'huehner', roh: 'frei', an: [], keep: 1 };   /* 31-KETTE2: keep = Hühnerhof-Absatz bleibt wie bisher (ecoDay) */
  for (const g in NEB) { const x = KK[g]; if (!x) continue; for (const tp of NEB[g]) { if (!BD[tp]) continue; NEU.add(g + ':' + tp); if (!x.an.includes(tp)) x.an.push(tp); } }
  if (KK.fleisch && !KK.fleisch.roh2) KK.fleisch.roh2 = 'dairyfarm'; }   /* 31-KETTE: Kuhstall liefert Schlachtvieh an die Metzgerei wie ein Hof */
{ const KK = K(), ks = Object.keys(KK), ord = ks.filter(k => k !== 'brot');   /* 32-LUECKE: Ersatz-Ware vor der Rohware planen (Brot vor allem, Honig hinter Süßwaren); Korn-Waren (Mehl, Bier) behalten ihre Reihenfolge */
  if (KK.brot) ord.unshift('brot'); const ih = ord.indexOf('honig'), is = ord.indexOf('suess'); if (ih >= 0 && is > ih) { ord.splice(ih, 1); ord.splice(ord.indexOf('suess') + 1, 0, 'honig'); }
  if (ord.join() !== ks.join()) { const tmp = {}; for (const k of ks) { tmp[k] = KK[k]; delete KK[k]; } for (const k of ord) KK[k] = tmp[k]; } }
const nutzt = (c, g) => g === 'futter' || !!(BUDE[c.t] && BUDE[c.t].includes(g)) || !!(DB(c).exp || DB(c).kfAbs);   /* 32-LUECKE Punkt 3: Ware wirkt beim Abnehmer (Verkauf, Absatz, Bude, Futter) */
const gl = (a, b) => { try { return !!(window.FIRMEN && FIRMEN.gleich && FIRMEN.gleich(a, b)); } catch (e) { return false; } };   /* 32-FIRMA: gleiche Firma oder Partner-Firma */
const eigenW = (c, g) => g === 'futter' || !!(BUDE[c.t] && BUDE[c.t].includes(g));

function plaetze(b) { if (!b || !act(b)) return 0; const lv = Math.max(1, Math.min(4, b.lv || 1)), j = DB(b).jobs || 0; if (!j) return lv; return Math.max(1, Math.min(lv, Math.round(lv * Math.min(1, (b.staff || 0) / j)))); }
const lvPl = b => Math.max(1, Math.min(4, b.lv || 1));
function V() { const s = S(); if (!s.verk) { const alt = (s.day || 0) > 3 && (s.b.some(b => b.kette && Object.keys(b.kette).length) || s.b.some(b => b.t === 'landmaschinen' || b.t === 'spedition'));
    s.verk = { v: 1, a: {}, h: {}, schutz: alt ? (s.day || 0) + SCHUTZ : 0, brief: 0 }; } return s.verk; }
/* 32-FIRMA: Lieferziel selbst wählen – Stecknadeln (ohne Nadel = automatisch). v.pin['cid:g']=pid · v.ex['cid:g']=pid (ausgelassen) · Fuhrhof v.spP/v.spX[cid]=sid · Hof-Dienste v.hP/v.hX['fid:k']=sid */
const PN = () => { const v = V(); if (!v.pn) v.pn = { v: 1, pin: {}, ex: {}, spP: {}, spX: {}, hP: {}, hX: {} }; return v.pn; };
const exB = (k, pid) => { const v = V(); return !!(v.pn && v.pn.ex[k] === pid); };
const pinV = () => { const v = V(); return v.pn ? v.pn.v : 0; };
const schutz = () => { const v = V(); return !!v.schutz && S().day < v.schutz; };
const braucht = tp => Object.keys(K()).filter(g => K()[g].an.includes(tp));
const vonG = tp => Object.keys(K()).filter(g => K()[g].von === tp);

// ---------- Plan: Waren (Lieferant → Abnehmer) ----------
function spedOf(store) { if (store.sp) return store.sp; store.sp = []; for (const b of S().b) if (b.t === 'spedition' && act(b)) store.sp.push({ b, n: plaetze(b), used: new Set(), res: new Set() });
  if (store.sp.length) safe(() => spedRes(store));   /* 32-LUECKE Punkt 10 */
  return store.sp; }
// 32-LUECKE Punkt 10: Fuhrhof-Fahrten vorab vergeben – erst Stamm-Ware, dann Zusatz mit Nutzen, dann Rest; innerhalb nach Nähe zum Fuhrhof (nie 54 Felder vor 9 Feldern).
function spedRes(store) { const s = S(), sp = store.sp, cand = new Map();
  for (const g in K()) { const KK = K()[g], pr = s.b.filter(b => b.t === KK.von && act(b) && !b.rohFehlt && (b.lager || 0) > 0 && plaetze(b) > 0); if (!pr.length) continue;
    const cs = s.b.filter(c => KK.an.includes(c.t) && act(c)), nah = (p, alle) => cs.filter(c => md(p, c) <= NEAR && (alle || !NEU.has(g + ':' + c.t))).length;   // geschätzt: Plätze, die nahe Abnehmer schon brauchen
    const raum = [pr.some(p => plaetze(p) > nah(p, 0)), pr.some(p => plaetze(p) > nah(p, 1))];
    for (const c of cs) { if (pr.some(p => md(p, c) <= NEAR)) continue; const z = NEU.has(g + ':' + c.t); if (!raum[z ? 1 : 0]) continue; const st = !z ? 0 : nutzt(c, g) ? 1 : 2, o = cand.get(c.id); if (!o || st < o.st) cand.set(c.id, { c, st }); } }
  const dsp = c => sp.reduce((m, x) => Math.min(m, md(x.b, c)), 1e9), P = V().pn;
  if (P) for (const cid in P.spP) { const x = sp.find(q => q.b.id === P.spP[cid]); if (x && x.res.size < x.n && cand.has(+cid)) { x.res.add(+cid); cand.delete(+cid); } }   /* 32-FIRMA: gewählte Fahrten zuerst */
  for (const o of [...cand.values()].sort((a, b) => a.st - b.st || dsp(a.c) - dsp(b.c) || a.c.id - b.c.id)) { const x = sp.filter(q => q.res.size < q.n && !(P && P.spX[o.c.id] === q.b.id)).sort((a, b) => md(a.b, o.c) - md(b.b, o.c) || a.b.id - b.b.id)[0]; if (!x) break; x.res.add(o.c.id); } }
const spFrei = x => new Set([...x.used, ...x.res]).size < x.n;   /* 32-LUECKE: freie, nicht vergebene Fahrt */
function ersatzVon(g, c, store, write) { const E = ERSATZ[g]; if (!E || !NEU.has(g + ':' + c.t) || (E.nur && !E.nur.includes(c.t))) return null;   /* 32-LUECKE: Ersatz-Ware voll da? */
  for (const e of E.mit) { if (!K()[e] || !K()[e].an.includes(c.t)) continue; if (!store[e]) planG(e, store, write); const r = store[e] && store[e].res.get(c.id); if (r && r.got && r.f >= F_ORT) return e; } return null; }
function nebSo(c, g, store) { let f = 1; for (const k in store) { if (k === g || k === 'sp' || !store[k] || !store[k].res || !NEU.has(k + ':' + c.t)) continue; const r = store[k].res.get(c.id); if (r && r.got && r.f) f *= r.f; } return f; }   /* 32-LUECKE: Zusatz-Bonus, den c in diesem Lauf schon hat */
function planG(g, store, write) {
  const KK = K()[g], s = S(), v = V(), res = new Map(); if (!KK) return (store[g] = { res, prod: [] });
  const prod = s.b.filter(b => b.t === KK.von && act(b)).map(p => ({ p, n: p.rohFehlt || !((p.lager || 0) > 0) ? 0 : plaetze(p), used: [] }));
  const cons = s.b.filter(c => KK.an.includes(c.t) && act(c)), sp = spedOf(store);
  const reach = (pp, c) => { if (md(pp.p, c) <= NEAR) return { via: null }; for (const x of sp) if (x.used.has(c.id) || x.res.has(c.id)) return { via: x };   /* 32-LUECKE: vorab vergebene Fahrt */
    let best = null, bd = 1e9; for (const x of sp) { if (!spFrei(x) || (v.pn && v.pn.spX[c.id] === x.b.id)) continue; const d = md(x.b, c) - (gl(x.b, c) ? 1e6 : 0); if (d < bd) { bd = d; best = x; } } return best ? { via: best } : null; };   /* 32-FIRMA: Fuhrhof der eigenen Firma zuerst */
  const take = (pp, c, r) => { pp.used.push(c.id); if (r.via) { r.via.used.add(c.id); r.via.res.add(c.id); } const d = md(pp.p, c), f = d <= NEAR ? F_ORT : Math.max(F_MIN, +(F_ORT - 0.01 * Math.ceil((d - NEAR) / 8)).toFixed(2));
    res.set(c.id, { got: pp.p, via: r.via ? r.via.b : null, f, d, need: Math.max(1, Math.round((pp.p.lager || 0) / Math.max(1, pp.n))) }); if (write) v.a[c.id + ':' + g] = pp.p.id; };
  const dmin = c => prod.reduce((m, x) => Math.min(m, md(x.p, c)), 1e9), nb = c => NEU.has(g + ':' + c.t) ? 1 : 0;
  /* 32-LUECKE Punkt 3: Zusatz-Abnehmer in Stufen – (0) Nutzen und noch kein Zusatz-Bonus, (1) schon satt (+15 %), (2) Ersatz-Ware schon da, (3) ohne Nutzen. Alte Partner zuerst je Stufe. */
  /* Nachbarn zuerst: ein satter Betrieb direkt nebenan (≤ 12 Felder) kommt vor einem hungrigen, der nur per Fuhrhof erreichbar ist (Spielgefühl, spart Fahrten). Stufen: 0 hungrig nah · 1 satt nah · 2 hungrig fern · 3 satt fern · 4 Ersatz da · 5 ohne Nutzen */
  const ers = new Map(), tier = c => { if (!nutzt(c, g)) return 5; const e = ersatzVon(g, c, store, write); if (e) { ers.set(c.id, e); return 4; } const sa = !eigenW(c, g) && nebSo(c, g, store) >= NEBMAX - 1e-9 ? 1 : 0; return (dmin(c) <= NEAR ? 0 : 2) + sa; };
  const zus = cons.filter(c => nb(c)), tz = new Map(zus.map(c => [c.id, tier(c)]));
  if (v.pn) for (const c of cons) { const pid = v.pn.pin[c.id + ':' + g], pp = pid && prod.find(x => x.p.id === pid); let r; if (pp && pp.used.length < pp.n && (r = reach(pp, c))) take(pp, c, r); }   /* 32-FIRMA: Stecknadel zuerst (der Spieler entscheidet) */
  for (const grp of [cons.filter(c => !nb(c))].concat([0, 1, 2, 3, 4, 5].map(k => zus.filter(c => tz.get(c.id) === k)))) { const left = [];   /* 31-KETTE2: erst alle Stamm-Abnehmer (alte Partner zuerst), dann Zusatz-Abnehmer – Zusatz nimmt nie einem Stamm-Abnehmer den Platz */
  const vor = new Set(); for (const c of grp) { if (res.has(c.id)) { vor.add(c.id); continue; } const pp = prod.filter(x => x.used.length < x.n && gl(x.p, c) && !exB(c.id + ':' + g, x.p.id)).sort((p, q) => md(p.p, c) - md(q.p, c))[0]; let r; if (pp && (r = reach(pp, c))) { take(pp, c, r); vor.add(c.id); } }   /* 32-FIRMA: eigene Firma zuerst – sicherer Platz bei knapper Ware, auch vor alten Partnern (ohne Firma: unverändert) */
  for (const c of grp) { if (vor.has(c.id)) continue; const pid = v.a[c.id + ':' + g], pp = pid && prod.find(x => x.p.id === pid); let r; if (pp && pp.used.length < pp.n && !exB(c.id + ':' + g, pp.p.id) && (r = reach(pp, c))) take(pp, c, r); else left.push(c); }
  const fk = c => prod.some(x => x.used.length < x.n && gl(x.p, c)) ? 0 : 1;   /* 32-FIRMA: Abnehmer der eigenen Firma bekommen freie Plätze zuerst (ohne Firma: unverändert) */
  left.sort((a, b) => fk(a) - fk(b) || dmin(a) - dmin(b) || a.id - b.id);
  for (const c of left) { let done = false; const fv = pp => gl(pp.p, c) ? -1e6 : 0;   // 29-FIRMA: gleiche Firma/Partner zuerst
    for (const pp of prod.filter(x => x.used.length < x.n && !exB(c.id + ':' + g, x.p.id)).sort((a, b) => (fv(a) + md(a.p, c)) - (fv(b) + md(b.p, c)))) { const r = reach(pp, c); if (r) { take(pp, c, r); done = true; break; } }
    if (done) continue; if (write) delete v.a[c.id + ':' + g];
    if (ers.has(c.id)) { res.set(c.id, { why: 'ersatz', ers: ers.get(c.id), fm: 1 }); continue; }   /* 32-LUECKE: durch Ersatz-Ware gedeckt – nicht „fehlt“ */
    const frei = prod.some(x => x.used.length < x.n), voll = prod.length && !frei && prod.some(x => x.n > 0);
    const why = !prod.length ? 'kein' : frei ? (sp.length ? 'weit2' : 'weit') : 'knapp';
    res.set(c.id, { why, voll: !!voll, fern: frei, satt: tz.get(c.id) === 1 || tz.get(c.id) === 3 ? 1 : 0 /* 32-LUECKE */, fm: NEU.has(g + ':' + c.t) || ABZ0.has(g + ':' + c.t) ? 1 : F_AUS }); } }   /* 32-NEU: ABZ0 */
  return (store[g] = { res, prod });
}
// Tages-Lauf (aus sim.js ketteDay): start() setzt zurück, pick() liefert je Abnehmer und Gut das Ergebnis
let RUN = {};
function start() { RUN = {}; try { hofPlan(true); } catch (e) { /* egal */ } }
function pick(g, c) { if (schutz() && !NEU.has(g + ':' + c.t) && !ABZ0.has(g + ':' + c.t)) return null;   /* 32-NEU: ABZ0 */ if (!RUN[g]) planG(g, RUN, true); return RUN[g].res.get(c.id) || null; }
function deckel(b, f) { let fn = 1;   /* 31-KETTE: fehlende Zusatz-Ware nicht als Lücke führen (Firmen, Baufirma), Nebenwaren zusammen höchstens +15 % */
  for (const g of braucht(b.t)) { const k = g + ':' + b.t; if (!(NEU.has(k) || ABZ0.has(k)) || !b.kette) continue; if (b.kette[g] !== 1) { delete b.kette[g]; continue; } if (!NEU.has(k)) continue; const r = RUN[g] && RUN[g].res.get(b.id); if (r && r.got && r.f) fn *= r.f; }   /* 32-LUECKE Punkt 1: fehlende Stamm-Ware ohne Abzug (ABZ0) nicht als Lücke führen (Firmen-Auslastung, Übersicht, Karten-Text) */
  if (fn > NEBMAX) f = f / fn * NEBMAX;
  return schutz() ? f : Math.max(DMIN, Math.min(DMAX, f)); }
/* 31-KETTE: Lieferketten-Ansicht (ui.js) – Zusatz-Waren hinten, richtiger Grund, Bestwert mit Deckel */
function fixInfo(b, I) { if (!b || !I || !I.goods || !I.goods.length) return I; const P = disp(); let core = 1, nn = 0;
  for (const x of I.goods) if (!x.ok && ABZ0.has(x.g + ':' + b.t)) { x.f = 1; x.abz = 1; }   /* 32-LUECKE Punkt 1: Stamm ohne Abzug fehlt = kein Abzug, keine Kern-Lücke */
  for (const x of I.goods) { if (!NEU.has(x.g + ':' + b.t)) { core *= F_ORT; continue; } nn++; x.neu = 1; if (!x.ok) { const r = P[x.g] && P[x.g].res.get(b.id); if (r && !r.got) x.why = r.voll ? 'knapp' : r.why || 'kein'; } }
  if (!nn) { if (I.goods.some(x => x.abz)) { const cOk = I.goods.every(x => x.ok || x.abz), aOk = I.goods.some(x => x.ok); I.col = I.sup !== 'import' && cOk ? 'g' : I.sup === 'import' && !aOk ? 'r' : 'y'; } return I; }   /* 32-LUECKE */
  I.goods.sort((a, c) => (a.neu ? 1 : 0) - (c.neu ? 1 : 0));
  const neuOk = I.goods.some(x => x.neu && x.ok); let erst = !neuOk; for (const x of I.goods) if (x.neu && !x.ok) { x.f = erst ? 1 : F_ORT; erst = false; }
  I.best = 1.15 * Math.min(DMAX, core * NEBMAX); const coreOk = I.goods.every(x => x.neu || x.ok || x.abz) /* 32-LUECKE */, anyOk = I.goods.some(x => x.ok);
  I.col = I.sup !== 'import' && coreOk ? 'g' : I.sup === 'import' && !anyOk ? 'r' : 'y'; return I; }
{ const o0 = G.ketteInfo; if (typeof o0 === 'function' && !o0.v31) { const w = function (b) { const I = o0.apply(this, arguments); return safe(() => fixInfo(b, I), I); }; w.v31 = 1; G.ketteInfo = w; } }
// Anzeige: eigener Plan, neu nur bei neuem Tag / Bauen (Version)
let dK = '', D = null;
const ver = () => pinV() + ':' + safe(() => SIM.occVer, 0) + ':' + S().b.length + ':' + S().b.reduce((a, b) => a + (b.lv || 1) + (b.staff || 0) * 7 + (b.closed ? 3 : 0), 0) + ':' + (S().day | 0);   // Bauen/Ausbau/Personal → neu
function disp() { const k = ver(); if (k === dK && D) return D; dK = k; D = {}; for (const g in K()) planG(g, D, false); return D; }

// ---------- Plan: Höfe (Landmaschinen, Tierarzt) ----------
let hK = '', HP = null;
function hofPlan(force) { const s = S(), k = ver(); if (!force && k === hK && HP) return HP; hK = k; const v = V(), out = {};
  for (const tp in HS) { const H = HS[tp], sup = s.b.filter(b => b.t === tp && act(b)).map(b => ({ b, n: plaetze(b), used: [] })), farms = s.b.filter(b => H.an.includes(b.t) && act(b)), m = new Map(), left = [];
    const hp = v.pn ? v.pn.hP : {}, hx = v.pn ? v.pn.hX : {}, hk = f => f.id + ':' + H.k;   /* 32-FIRMA: gewählter Dienst zuerst, Ausgelassene nicht */
    for (const f of farms) { const x = hp[hk(f)] && sup.find(q => q.b.id === hp[hk(f)]); if (x && x.used.length < x.n) { x.used.push(f.id); m.set(f.id, x.b); } }
    for (const f of farms) { if (m.has(f.id)) continue; const sid = v.h[f.id + ':' + H.k], x = sid && sup.find(q => q.b.id === sid); if (x && x.used.length < x.n && hx[hk(f)] !== x.b.id) { x.used.push(f.id); m.set(f.id, x.b); } else left.push(f); }
    const dmin = f => sup.reduce((a, x) => Math.min(a, md(x.b, f)), 1e9); const PRI = { hof: 0, dairyfarm: 0, orchard: 1, huehner: 2 }; const fh = f => sup.some(x => gl(x.b, f)) ? 0 : 1; left.sort((a, b) => (PRI[a.t] || 0) - (PRI[b.t] || 0) || fh(a) - fh(b) || dmin(a) - dmin(b) || a.id - b.id);   // Bauern zuerst · 32-FIRMA: dann eigene Firma
    for (const f of left) { const x = sup.filter(q => q.used.length < q.n && hx[hk(f)] !== q.b.id).sort((a, b) => (gl(b.b, f) - gl(a.b, f)) || md(a.b, f) - md(b.b, f))[0];   /* 32-FIRMA */ if (x) { x.used.push(f.id); m.set(f.id, x.b); v.h[f.id + ':' + H.k] = x.b.id; } else delete v.h[f.id + ':' + H.k]; }
    out[tp] = { m, sup, farms }; }
  return (HP = out); }
const hofCov = (b, tp) => { const P = hofPlan(); return !!(P[tp] && P[tp].m.get(b.id)); };
function hofOf(feld) { let best = null, bd = 1e9; for (const h of S().b) { if (h.t !== 'hof' || !act(h)) continue; const d = Math.abs(h.x + 1 - feld.x) + Math.abs(h.y + 1 - feld.y); if (d <= 8 && d < bd) { bd = d; best = h; } } return best; }
// echter Faktor auf die Ernte (sim.js ecoDay)
function hofF(b, lm) { const vet = x => hofCov(x, 'vet') ? 1 + HS.vet.f : 1;
  if (b.t === 'feld') { const h = hofOf(b); if (schutz()) return lm ? 1.25 : 1; return h ? (hofCov(h, 'landmaschinen') ? 1 + HS.landmaschinen.f : 1) * vet(h) : 1; }
  if (schutz()) return (lm ? 1.25 : 1) * vet(b);
  return (hofCov(b, 'landmaschinen') ? 1 + HS.landmaschinen.f : 1) * vet(b); }
// Feld-/Weide-Flächen: Anteil der Felder, deren Hof gedeckt ist (hof-felder.js z: Fläche → [[hofId, Felder], …])
function flF(id, lm) { if (schutz()) return lm ? 1.25 : 1; const z = safe(() => HOFFELD.z && HOFFELD.z[id], null); let tot = 0, a = 0, bv = 0;
  if (z && z.length) for (const q of z) { const h = S().b.find(x => x.id === q[0]); if (!h) continue; tot += q[1]; if (hofCov(h, 'landmaschinen')) a += q[1]; if (hofCov(h, 'vet')) bv += q[1]; }
  else { const h = S().b.find(x => (x.t === 'hof' || x.t === 'dairyfarm') && act(x) && safe(() => FLAECHE.abstand(id, x.x, x.y, 3, 3), 99) <= 8); if (h) { tot = 1; a = hofCov(h, 'landmaschinen') ? 1 : 0; bv = hofCov(h, 'vet') ? 1 : 0; } }
  if (!tot) return 1; return (1 + HS.landmaschinen.f * a / tot) * (1 + HS.vet.f * bv / tot); }

// ---------- Auswertung je Gebäude (für Karte, Firmen, Tests) ----------
function info(b) { if (!b || b.closed) return null; const P = disp(), H = hofPlan(), o = { b, liefert: [], wartet: [], bekommt: [], plaetze: 0, belegt: 0, rolle: '' };
  for (const g of vonG(b.t)) { const pl = P[g]; if (!pl) continue; const me = pl.prod.find(x => x.p === b); o.plaetze = (o.rolle === 'lief' ? o.plaetze : 0) + (me ? me.n : 0); /* 32-NEU: 2 Waren = Plätze je Ware */ o.rolle = 'lief'; o.g = o.g || g; o.lvPl = lvPl(b);
    for (const [cid, r] of pl.res) { const c = S().b.find(x => x.id === cid); if (!c) continue; if (r.got === b) o.liefert.push({ id: c.id, t: c.t, g, d: md(b, c), via: r.via, f: r.f, abs: 0.75 / Math.max(1, me ? me.n : 1) }); else if (!r.got && (r.voll || r.fern) && !o.wartet.some(w => w.id === c.id) /* 32-LUECKE: je Betrieb einmal */) o.wartet.push({ id: c.id, t: c.t, g, d: md(b, c), weit: !r.voll && r.fern, satt: r.satt }); }
    o.roh = !!b.rohFehlt; }
  if (HS[b.t]) { const x = H[b.t] && H[b.t].sup.find(q => q.b === b); o.rolle = 'hs'; o.plaetze = x ? x.n : 0; o.lvPl = lvPl(b);
    for (const f of (H[b.t] ? H[b.t].farms : [])) { const s2 = H[b.t].m.get(f.id); if (s2 === b) o.liefert.push({ id: f.id, t: f.t, d: md(b, f), f: 1 + HS[b.t].f }); else if (!s2) o.wartet.push({ id: f.id, t: f.t, d: md(b, f) }); } }
  if (b.t === 'spedition') { const sp = (P.sp || []).find(x => x.b === b); o.rolle = 'sped'; o.plaetze = sp ? sp.n : 0; o.lvPl = lvPl(b);
    if (sp) for (const id of sp.used) { const c = S().b.find(x => x.id === id); if (c) o.liefert.push({ id, t: c.t, d: md(b, c) }); }
    for (const g in K()) for (const [cid, r] of (P[g] ? P[g].res : [])) if (!r.got && r.fern && !o.wartet.some(w => w.id === cid)) { const c = S().b.find(x => x.id === cid); if (c) o.wartet.push({ id: cid, t: c.t, g, d: md(b, c), weit: 1 }); } }
  for (const g of braucht(b.t)) { const r = P[g] && P[g].res.get(b.id); if (!r) continue; o.bekommt.push(r.got ? { g, id: r.got.id, t: r.got.t, d: r.d, f: r.f, via: r.via } : { g, t: K()[g].von, f: r.fm, no: 1, voll: r.voll, why: r.why, neu: NEU.has(g + ':' + b.t), abz: ABZ0.has(g + ':' + b.t) ? 1 : 0 }); }   /* 32-NEU: abz */
  for (const tp in HS) if (HS[tp].an.includes(b.t) && act(b)) { const s2 = H[tp] && H[tp].m.get(b.id); o.bekommt.push(s2 ? { hs: tp, id: s2.id, t: tp, d: md(b, s2), f: 1 + HS[tp].f } : { hs: tp, t: tp, f: 1 + HS[tp].f, no: 1, extra: 1, voll: !!(H[tp] && H[tp].sup.length) }); }
  o.liefert.sort((a, c) => a.d - c.d); o.wartet.sort((a, c) => a.d - c.d); o.belegt = o.liefert.length;
  if (!o.rolle && !o.bekommt.length) return null; return o; }
function partner(b) { const o = info(typeof b === 'object' ? b : S().b.find(x => x.id === b)); if (!o) return { plaetze: 0, belegt: 0, liefert: [], bekommt: [] };
  return { plaetze: o.plaetze, belegt: o.belegt, liefert: o.liefert.map(x => ({ id: x.id, t: x.t, g: x.g || null, d: x.d })), bekommt: o.bekommt.filter(x => !x.no).map(x => ({ id: x.id, t: x.t, g: x.g || x.hs, f: x.f })) }; }

// ---------- Anzeige ----------
const distS = d => d == null || d < 0 ? '' : d === 0 ? L('direkt daneben', 'next door') : L(d + ' Felder', d + ' tiles');
const rolleN = o => o.rolle === 'sped' ? L('Fährt', 'Delivers') : L('Beliefert', 'Supplies');
const kurz = s => s.length > 34 && innerWidth <= 380 ? s.replace(/ \(.*\)$/, '') : s;
// gezeichnete Kiste (voll = Ware, mit Stern = Extra), 16×16 Pixel-Stil
const KISTE = st => '<svg class="vk-ic" viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><rect x="2" y="5" width="12" height="9" fill="' + (st === 'no' ? '#e8dcc4' : '#d89a4c') + '" stroke="#5a3a18" stroke-width="1.2"/><path d="M2 8.5 H14 M6 5 V14 M10 5 V14" stroke="#7a4a1c" stroke-width="1"/><path d="M3 5 L5 2.5 H11 L13 5" fill="' + (st === 'no' ? '#f0e6d0' : '#f2c46a') + '" stroke="#5a3a18" stroke-width="1"/>' + (st === 'x' ? '<path d="M12 0.8 L12.9 2.6 L14.9 2.9 L13.4 4.3 L13.8 6.2 L12 5.3 L10.2 6.2 L10.6 4.3 L9.1 2.9 L11.1 2.6 Z" fill="#ffe27a" stroke="#8a5a10" stroke-width=".7"/>' : '') + '</svg>';
function rows(o) {   // höchstens 4 „bekommt“ + 4 „liefert/wartet“ Zeilen
  const R = [];
  const has = tp => S().b.some(q => q.t === tp && !q.closed);
  const zf = new Map(); { let cum = 1; for (const x of o.bekommt.filter(y => !y.no && y.g && NEU.has(y.g + ':' + o.b.t)).sort((a, c) => c.f - a.f)) { const nx = Math.min(NEBMAX, cum * x.f); zf.set(x, nx > cum + 1e-6 ? pct(nx / cum) : L('\u2713 inklusive', '\u2713 included')); cum = nx; } }   /* 32-LUECKE Punkt 4: Zusatz-Waren zusammen +15 % – erste zeigt den Bonus, weitere „inklusive“ */
  for (const x of o.bekommt.filter(y => !(y.no && y.neu)).slice(0, 6)) { const nmx = x.hs ? bName(x.hs) : bName(x.t) + ' \u2192 ' + gut(x.g);   /* 31-KETTE: echte Lieferanten je Ware (bis 6) */
    if (x.no && !has(x.t)) { R.push({ ok: 0, tp: x.t, bau: x.t, n: nmx, s: L('fehlt – tippen: bauen', 'missing – tap to build'), v: pct(x.extra ? x.f : F_ORT) + L(' möglich', ' possible') }); continue; }
    if (!x.no) R.push({ ok: 1, tp: x.t, id: x.id, n: nmx, s: distS(x.d) + (x.via ? L(' · per Fuhrhof', ' · by haulier') : ''), v: zf.has(x) ? zf.get(x) : pct(x.f) + (x.hs ? L(' Ernte', ' yield') : '') });
    else R.push({ ok: 0, tp: x.t, n: nmx, s: x.extra ? (x.voll ? L('alle Plätze belegt', 'all slots taken') : L('fehlt', 'missing')) : x.neu || x.abz /* 32-LUECKE */ ? L('optional, ohne Abzug', 'optional, no penalty') : x.voll ? L('Lieferant voll', 'supplier full') : x.why === 'kein' ? L('von auswärts', 'from outside') : x.why === 'knapp' ? L('Rohware fehlt', 'raw goods missing') : L('zu weit – Fuhrhof', 'too far – haulier'), v: x.extra || x.neu || x.abz ? pct(x.extra ? x.f : F_ORT) + L(' möglich', ' possible') : pct(x.f) }); }   /* 31-KETTE: Zusatz-Ware zeigt den möglichen Bonus */
  if (!o.rolle && DB(o.b).ware) { const su = o.b.supply, tp = su === 'gm' ? 'grossmarkt' : 'hof';   /* 31-KETTE: Grundware als ein Weg von mehreren (Hof direkt / Großmarkt / auswärts) */
    R.push(su === 'import' ? { ok: 0, tp: 'hof', bau: has('hof') ? null : 'hof', n: L('Grundware', 'Basic goods'), s: L('von auswärts', 'from outside'), v: '\u221225\u00a0%' } : { ok: 1, tp, n: bName(tp) + ' \u2192 ' + L('Grundware', 'basic goods'), s: su === 'gm' ? L('über den Großmarkt', 'via wholesaler') : L('direkt vom Hof', 'straight from the farm'), v: su === 'gm' ? '+15\u00a0%' : '\u00b10\u00a0%' }); }
  const fe = new Set(safe(() => pinsOf(o.b).filter(x => /pin|P$/.test(x.m)).map(x => x.cid), [])), l = o.liefert.slice(0, 4); for (const x of l) R.push({ ok: 1, tp: x.t, id: x.id, n: bName(x.t), s: (fe.has(x.id) ? L('fest gewählt · ', 'fixed · ') : '') /* 32-FIRMA */ + distS(x.d) + (x.via ? L(' · per Fuhrhof', ' · by haulier') : '') + (x.g && !NEU.has(x.g + ':' + x.t) && vonG(x.t).length ? L(' · verteilt weiter', ' · passes it on') : ''),   /* 32-LUECKE Punkt 2C: Getränkemarkt verteilt das Bier weiter */ v: o.rolle === 'lief' ? L('Absatz ', 'Sales ') + '+' + Math.round(x.abs * 100) + '\u00a0%' : o.rolle === 'hs' ? pct(x.f) + L(' Ernte', ' yield') : '' });
  for (const x of o.wartet.slice(0, 2)) R.push({ ok: 0, tp: x.t, id: x.id, n: bName(x.t), s: distS(x.d) + (x.satt ? L(' · hat schon frische Zusatz-Ware', ' · already has fresh extra goods') /* 32-LUECKE */ : x.weit ? ' · ' + weitHilfe() : ''), v: x.weit && o.rolle !== 'sped' /* 32-LUECKE Punkt 10: beim Fuhrhof gibt es kein „zu weit“ */ ? L('zu weit', 'too far') : L('wartet', 'waiting') });
  return R; }
function weitHilfe() {   // 31-FIX: Lösung bei „zu weit“ gleich dazuschreiben
  const sp = S().b.filter(b => b.t === 'spedition' && !b.closed), P = safe(() => disp(), null), frei = P && (P.sp || []).some(x => spFrei(x));
  if (!sp.length) return L('Fuhrhof bauen oder näher rücken', 'build a haulier or move closer');
  if (frei) return L('Fuhrhof übernimmt bald', 'haulier takes it soon');
  /* 32-LUECKE Punkt 10: ganz ausgebaut = nie „ausbauen“; fehlt Personal, das sagen */
  if (sp.some(b => (b.lv || 1) < 4)) return L('Fuhrhof ausbauen oder zweiten bauen', 'upgrade the haulier or build a second');
  if (sp.some(b => plaetze(b) < lvPl(b))) return L('alle Fahrten belegt – Fuhrhof braucht Personal', 'all trips taken – haulier needs staff');
  return L('alle Fahrten belegt – zweiter Fuhrhof hilft', 'all trips taken – a second haulier helps'); }
function pillTxt(o) { if (o.rolle) return rolleN(o) + ' ' + o.belegt + '/' + o.plaetze; const ok = o.bekommt.filter(x => !x.no).length; return L('Bekommt ', 'Receives ') + ok + '/' + o.bekommt.length; }
function wTxt(o) { const v0 = o.rolle === 'lief' && !DB(o.b).ware ? o.bekommt.filter(x => !x.no && x.g && !NEU.has(x.g + ':' + o.b.t)).slice(0, 1).map(x => bName(x.t) + ' \u2713 · ').join('') : '';   /* 32-LUECKE Punkt 2C: „Bier von der Brauerei ✓“ in der Kopfzeile */
  return v0 + wTxt0(o); }
function wTxt0(o) { if (o.rolle === 'lief' && o.roh) return L('Rohware fehlt', 'raw goods missing');
  if (o.rolle && o.wartet.length) { const n = o.wartet.length, st = o.lvPl + n; return n + (n > 1 ? L(' warten', ' waiting') : L(' wartet', ' waiting')) + (o.rolle === 'sped' ? ' · ' + weitHilfe() /* 32-LUECKE Punkt 10 */ : o.wartet.every(w => w.weit) ? L(' · zu weit – ', ' · too far – ') + weitHilfe() : st <= 4 ? L(' · Stufe ' + st + ': alle', ' · level ' + st + ': all') : L(' · ausbauen oder zweiten bauen', ' · upgrade or build another')); }
  if (o.rolle) return o.belegt ? o.liefert.slice(0, 2).map(x => bName(x.t)).join(', ') : L('kein Abnehmer', 'no customer');
  return o.bekommt.slice(0, 3).map(x => (x.hs ? bName(x.hs) : gut(x.g)) + (x.no ? ' –' : ' \u2713')).join(' · '); }
const gesperrt = tp => !S().b.some(q => q.t === tp) && !!safe(() => ui._bm.lockOf(G.BDEF[tp]), '');   /* 32-NEU */
function pillCol(o) { if (o.rolle) return o.plaetze && o.belegt >= o.plaetze ? 'gold' : o.wartet.length && o.belegt < o.plaetze ? 'gelb' : o.belegt ? 'gruen' : 'grau';
  return o.bekommt.some(x => x.no && !x.extra && !x.neu && !(x.abz && gesperrt(x.t))) ? 'gelb' : 'gruen'; }   /* 32-NEU */
// Gebäude-Karte: Pille + Blatt „Womit verbunden?“
let openId = null, lastT = 0, rowCache = [];
/* 31-KETTE2: Abnehmer-Karte = EIN Kasten: Bildkette der echten Lieferanten + Ampel (Gut versorgt / Fehlt: … / Ware kommt von auswärts). Keine Liste möglicher Lieferanten. */
const HAKEN = ok => '<svg class="vk-hk" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="5" fill="' + (ok ? '#4f9a3e' : '#fff6e0') + '" stroke="' + (ok ? '#2f6a24' : '#a8803a') + '" stroke-width="1.4"/>' + (ok ? '<path d="M3.4 6.2 L5.2 8 L8.7 4.2" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' : '') + '</svg>';
let kA = null;   /* 49-FIRMA: letzte Ampel {id, col, txt} */
function kunde(b) { const I = safe(() => G.ketteInfo(b), null), K0 = I && !I.erz ? I : null, o = info(b) || { bekommt: [] };
  const con = o.bekommt.filter(x => !x.no), fehl = o.bekommt.filter(x => x.no && !x.neu && !x.extra && !(x.abz && gesperrt(x.t))), sup = K0 ? K0.sup : null;   /* 32-NEU: Stamm ohne Abzug erst melden, wenn der Lieferant baubar ist */
  const gl = []; if (sup === 'gm' || sup === 'hof') { const q = S().b.filter(x => (sup === 'gm' ? x.t === 'grossmarkt' : !!DB(x).farm && x.t !== 'feld') && act(x)).sort((a, c) => md(a, b) - md(c, b))[0];   /* nur echte Gebäude zeigen (nächster Hof/Großmarkt) */
    if (q) gl.push({ t: q.t, id: q.id, w: L('Grundware', 'basic goods') }); }
  /* 32-LUECKE Punkt 2B/2C: Bier & Limo + Getränke = EINE Sache „Getränke“ – Fassbier direkt oder Kisten vom Getränkemarkt; Kette Brauerei → Getränkemarkt sichtbar */
  let dr = null; const xb = con.find(x => x.g === 'bier' && !gl.some(z => z.t === x.t)), xg = con.find(x => x.g === 'getraenke' && !gl.some(z => z.t === x.t));
  if (xb || xg) { const P = disp(), gm = xg && S().b.find(q => q.id === xg.id), rb = gm && P.bier && P.bier.res.get(gm.id), pg = rb && rb.got ? rb.got : null, pre = xb ? { t: xb.t, id: xb.id, d: xb.d } : pg ? { t: pg.t, id: pg.id, d: md(pg, b), ueber: 1 } : null;
    dr = xg ? { t: xg.t, id: xg.id, d: xg.d, via: xg.via, pre, xb: !!xb, w: xb ? L('Getränke (Kisten)', 'drinks (crates)') : pg ? L('Getränke · Bier von der Brauerei', 'drinks · beer from the brewery') : L('Getränke', 'drinks') }
      : { t: xb.t, id: xb.id, d: xb.d, via: xb.via, w: L('Getränke (Fassbier, direkt)', 'drinks (draught beer, direct)') }; }
  const con2 = con.filter(x => x !== xb && x !== xg);
  const by = new Map(); for (const x of con2) { const e0 = gl.find(y => y.t === (x.hs || x.t)); if (e0 && x.g) { e0.w += ', ' + gut(x.g); continue; } }
  for (const x of con2.filter(y => !gl.some(z => z.t === (y.hs || y.t)))) { const tp = x.hs || x.t, e = by.get(tp) || { t: tp, id: x.id, gs: [], d: x.d, via: x.via }; e.gs.push(x.g ? gut(x.g) : ''); by.set(tp, e); }
  for (const e of by.values()) gl.push({ t: e.t, id: e.id, w: e.gs.filter(Boolean).join(', '), d: e.d, via: e.via });
  if (dr) { const e = gl.find(y => y.t === dr.t); if (e) { e.w += ', ' + dr.w; if (dr.pre && !e.pre) e.pre = dr.pre; } else gl.push(dr); }   /* 32-LUECKE: Getränke-Kette zuletzt – liest sich Brauerei → Getränkemarkt → Betrieb */
  const fAbz = fehl.filter(x => x.abz), fHart = fehl.filter(x => !x.abz);   /* 32-LUECKE Punkt 1: Stamm ohne Abzug = Hinweis, nie „fehlt“ */
  const ex = NEU.size && braucht(b.t).some(g => NEU.has(g + ':' + b.t)), exOk = con.some(x => x.neu || (x.g && NEU.has(x.g + ':' + b.t)));
  let col, txt; if (sup === 'import' && !con.length) { col = 'r'; txt = L('Ware kommt von auswärts', 'Goods come from out of town'); }
  else if (fHart.length) { col = 'y'; txt = L('Fehlt: ', 'Missing: ') + fHart.slice(0, 2).map(x => gut(x.g)).join(', '); }
  else if (sup === 'import') { col = 'y'; txt = L('Grundware reicht nicht – mehr Höfe oder Felder', 'Not enough basic goods – more farms or fields'); }   /* 32-LUECKE Punkt 6 */
  else if (fAbz.length) { col = 'y'; txt = L('Möglich: ', 'Possible: ') + fAbz.slice(0, 2).map(x => gut(x.g)).join(', ') + L(' aus dem Ort (+15\u00a0%)', ' from town (+15\u00a0%)'); }   /* 32-LUECKE Punkt 1 */
  else if (K0 && !sup) { col = 'y'; txt = L('Erste Lieferung kommt morgen', 'First delivery comes tomorrow'); }
  else { col = 'g'; txt = L('Gut versorgt', 'Well supplied'); }
  const auf = openId === b.id, nd = t => '<span class="vk-n"><img src="' + thumb(t) + '" alt="">' + HAKEN(1) + '</span>', ch = gl.length ? '<span class="vk-ch">' + gl.map(x => x.pre && x.pre.t !== x.t ? '<span class="vk-grp">' + nd(x.pre.t) + '<i class="kke-a"></i>' + nd(x.t) + '</span>' : nd(x.t)).join('') /* 32-LUECKE: Unterkette */ + '<i class="kke-a"></i><span class="vk-n me"><img src="' + thumb(b.t) + '" alt=""></span></span>'
    : '';   /* 49-FIRMA: „Noch kein Lieferant“ widersprach „Gut versorgt“ – die Ampel-Zeile sagt alles */
  if (!gl.length && col === 'g') { col = 'o'; txt = L('Läuft auch ohne Lieferung', 'Runs without deliveries'); } kA = { id: b.id, col, txt, tip: !fHart.length && fAbz.length && sup !== 'import' };
  let h = '<button type="button" class="vk-k" data-vkl="1"><span class="vk-l1"><small>' + esc(L('Lieferkette', 'Supply chain')) + '</small>' + ch + '</span><span class="vk-l2"><i class="vk-a ' + col + '"></i><b>' + esc(txt) + '</b><span class="kke-mehr">' + esc(auf ? L('zu', 'close') : L('Details', 'Details')) + '</span></span>'
    + (o.rolle === 'lief' && (o.plaetze || o.wartet.length) ? '<span class="vk-tip vk-lf">' + esc(L('Beliefert ', 'Supplies ') + o.belegt + '/' + o.plaetze + ': ' + (o.belegt ? o.liefert.slice(0, 3).map(x => bName(x.t)).join(', ') : L('noch niemand', 'nobody yet')) + (o.wartet.length ? L(' · ' + o.wartet.length + ' warten', ' · ' + o.wartet.length + ' waiting') : '')) + '</span>' : '')   /* 32-LUECKE Punkt 5: Bäckerei liefert Brot */
    + (ex && !exOk && (col === 'g' || col === 'o') ? '<span class="vk-tip">' + esc(L('Tipp: Passende Betriebe in der Nähe können frische Ware liefern.', 'Tip: suitable businesses nearby can deliver fresh goods.')) + '</span>' : '') + '</button>';
  if (auf) { rowCache = [].concat(...gl.map(x => { const r = { id: x.id, tp: x.t, n: bName(x.t), s: [x.w, distS(x.d), x.via ? L('per Fuhrhof', 'by haulier') : ''].filter(Boolean).join(' · '), ok: 1 };
      if (!x.pre || x.pre.t === x.t) return [r];   /* 32-LUECKE: Getränke-Kette als zwei Zeilen */
      return [{ id: x.pre.id, tp: x.pre.t, n: bName(x.pre.t), s: (x.pre.ueber ? L('Bier \u2192 ', 'beer \u2192 ') + bName(x.t) : L('Getränke (Fassbier, direkt)', 'drinks (draught beer, direct)') + ' · ' + distS(x.pre.d)), ok: 1 }, r]; }))
      .concat(fehl.map(x => { const da = S().b.some(q => q.t === x.t && !q.closed); return { tp: x.t, bau: da ? null : x.t, n: gut(x.g) + L(' fehlt', ' missing'), s: da ? (x.voll ? L('Lieferant ist voll – ausbauen', 'supplier is full – upgrade') : x.why === 'knapp' ? L('Rohware fehlt', 'raw goods missing') : weitHilfe()) : L('tippen: ', 'tap: ') + L(bName(x.t) + ' bauen', 'build ' + bName(x.t)), ok: 0 }; }));
    h += '<div class="edu-p vk-p">' + (rowCache.length ? rowCache.map((r, i) => '<button type="button" class="edu-r' + (r.ok ? '' : ' no') + '" data-vkr="' + i + '"><img src="' + thumb(r.tp) + '" alt=""><span>' + HAKEN(r.ok) + esc(r.n) + '</span><small>' + esc(r.s) + '</small></button>').join('') : '<p class="edu-key">' + esc(col === 'o' ? L('Dieser Betrieb braucht nichts. Frische Ware aus der Nähe wäre ein Extra.', 'This place needs nothing. Fresh goods from nearby would be an extra.') /* 49-FIRMA */ : L('Ware kommt mit dem Lieferwagen von auswärts – das kostet Gewinn.', 'Goods arrive by truck from out of town – that costs profit.')) + '</p>') + '</div>';
    if (schutz()) h += '<p class="edu-key">' + esc(L('Altverträge laufen bis Tag ' + V().schutz + ' – bis dahin wird wie früher geliefert.', 'Old contracts run until day ' + V().schutz + ' – deliveries stay as before until then.')) + '</p>';
    else h += safe(() => wahlKunde(b), '') + (o.rolle ? safe(() => wahlHtml(o), '') : '');   /* 32-FIRMA: Lieferant wählen (und als Lieferant: Abnehmer wählen) */ }
  return h; }
const istKunde = (b, o) => { const I = safe(() => G.ketteInfo(b), null); if (I && !I.erz) return true; return !!(o && !o.rolle && o.bekommt.some(x => x.g)); };

/* 32-FIRMA: Lieferziel wählen – Knöpfe auf Lieferanten- und Abnehmer-Karte, gezeichnete Stecknadel, „Automatisch“ löst sie. Nie Zwang, keine Fehler-Texte. */
let pk = null, pCache = [], aCache = [], cCache = [];
const NADEL = '<svg class="vk-pin" viewBox="0 0 12 14" width="12" height="14" aria-hidden="true"><path d="M6 7.5 L6 13.5" stroke="#5a5a62" stroke-width="1.4"/><path d="M6 13.5 L6 12" stroke="#9a9aa4" stroke-width="1"/><circle cx="6" cy="4.5" r="3.6" fill="#c8402c" stroke="#6a1a10" stroke-width="1"/><circle cx="4.9" cy="3.4" r="1.1" fill="#ffb8a8"/></svg>';
const kindOf = o => o.rolle === 'sped' ? 'sped' : o.rolle === 'hs' ? 'hs' : 'lief';
function setPin(kind, sup, want, g, drop) { const P = PN(), k = HS[sup.t] ? HS[sup.t].k : '';
  if (kind === 'lief') { P.pin[want + ':' + g] = sup.id; delete P.ex[want + ':' + g]; if (drop) P.ex[drop + ':' + g] = sup.id; }
  else if (kind === 'sped') { P.spP[want] = sup.id; delete P.spX[want]; if (drop) P.spX[drop] = sup.id; }
  else { P.hP[want + ':' + k] = sup.id; delete P.hX[want + ':' + k]; if (drop) P.hX[drop + ':' + k] = sup.id; }
  P.v++; pk = null; safe(start); safe(() => window.SND && SND.play('klick')); }
function pinsOf(sup) { const P = V().pn, out = []; if (!P) return out; const k = HS[sup.t] ? HS[sup.t].k : '';
  for (const key in P.pin) if (P.pin[key] === sup.id) out.push({ m: 'pin', key, cid: +key.split(':')[0] });
  for (const key in P.ex) if (P.ex[key] === sup.id) out.push({ m: 'ex', key, cid: +key.split(':')[0] });
  for (const key in P.spP) if (P.spP[key] === sup.id) out.push({ m: 'spP', key, cid: +key });
  for (const key in P.spX) if (P.spX[key] === sup.id) out.push({ m: 'spX', key, cid: +key });
  for (const key in P.hP) if (P.hP[key] === sup.id && key.endsWith(':' + k)) out.push({ m: 'hP', key, cid: +key.split(':')[0] });
  for (const key in P.hX) if (P.hX[key] === sup.id && key.endsWith(':' + k)) out.push({ m: 'hX', key, cid: +key.split(':')[0] });
  return out.filter(x => S().b.some(q => q.id === x.cid)); }
function lose(list) { const P = PN(); for (const x of list) delete P[x.m === 'pin' ? 'pin' : x.m][x.key]; P.v++; safe(start); safe(() => window.SND && SND.play('klick')); }
const bN = id => { const q = S().b.find(x => x.id === id); return q ? bName(q.t) : '?'; };
function wahlHtml(o) { const b = o.b, kind = kindOf(o), ps = pinsOf(b); let h = '';
  if (pk && pk.sup === b.id) { const ls = o.liefert.filter(x => kind !== 'lief' || !pk.g || x.g === pk.g);
    return '<div class="vk-w"><p>' + esc(L('Wen lässt ' + bName(b.t) + ' dafür aus?', 'Who does ' + bName(b.t) + ' skip instead?')) + '</p><div class="vk-wb">' + ls.map(x => '<button type="button" class="ghost" data-vkx="' + x.id + '">' + esc(bName(x.t) + ' · ' + distS(x.d)) + '</button>').join('') + '<button type="button" class="ghost" data-vkq="1">' + esc(L('Abbrechen', 'Cancel')) + '</button></div></div>'; }
  const spDa = S().b.some(q => q.t === 'spedition' && act(q)), erreich = x => kind !== 'lief' || spDa || x.d <= NEAR;   /* nur anbieten, was auch klappt */
  pCache = o.wartet.filter(erreich).slice(0, 3).map(x => ({ kind, sup: b.id, want: x.id, g: x.g, d: x.d }));
  if (pCache.length) h += '<div class="vk-wb">' + pCache.map((x, i) => '<button type="button" class="ghost" data-vkp="' + i + '">' + esc(L('Lieber ' + bN(x.want) + ' (' + distS(x.d) + ') beliefern', 'Supply ' + bN(x.want) + ' (' + distS(x.d) + ') instead')) + '</button>').join('') + '</div>';
  if (ps.length) { aCache = [ps]; h += '<div class="vk-w"><p>' + NADEL + esc(ps.filter(x => /pin|P$/.test(x.m)).map(x => L('fest: ', 'fixed: ') + bN(x.cid)).concat(ps.filter(x => /ex|X$/.test(x.m)).map(x => L('ausgelassen: ', 'skipped: ') + bN(x.cid))).join(' · ')) + '</p><div class="vk-wb"><button type="button" class="ghost" data-vka="0">' + esc(L('Automatisch', 'Automatic')) + '</button></div></div>'; }
  return h; }
function wahlKunde(b) { const P = disp(), Pn = V().pn; let h = ''; cCache = []; const aus = [];
  for (const g of braucht(b.t)) { const pl = P[g]; if (!pl || pl.prod.filter(x => x.n > 0).length < 2) continue; const r = pl.res.get(b.id), cur = r && r.got;
    const fest = Pn && Pn.pin[b.id + ':' + g]; if (fest) aus.push({ m: 'pin', key: b.id + ':' + g, cid: b.id, g, sup: fest });
    const spDa = S().b.some(q => q.t === 'spedition' && act(q));
    for (const x of pl.prod) if (x.n > 0 && x.p !== cur && (spDa || md(x.p, b) <= NEAR)) cCache.push({ sup: x.p.id, g, frei: x.used.length < x.n }); }
  if (pk && pk.from === b.id) { const sb = S().b.find(x => x.id === pk.sup), ls = sb ? [...P[pk.g].res].filter(([, r]) => r.got === sb).map(([cid]) => cid) : [];
    return '<div class="vk-w"><p>' + esc(L('Wen lässt ' + bN(pk.sup) + ' dafür aus?', 'Who does ' + bN(pk.sup) + ' skip instead?')) + '</p><div class="vk-wb">' + ls.map(cid => '<button type="button" class="ghost" data-vkx="' + cid + '">' + esc(bN(cid)) + '</button>').join('') + '<button type="button" class="ghost" data-vkq="1">' + esc(L('Abbrechen', 'Cancel')) + '</button></div></div>'; }
  if (cCache.length) h += '<div class="vk-wb">' + cCache.slice(0, 4).map((x, i) => '<button type="button" class="ghost" data-vkc="' + i + '">' + esc(L(gut(x.g).replace(/^./, c => c.toUpperCase()) + ' lieber von ' + bN(x.sup), gut(x.g).replace(/^./, c => c.toUpperCase()) + ' from ' + bN(x.sup) + ' instead')) + '</button>').join('') + '</div>';
  if (aus.length) { aCache = [aus]; h += '<div class="vk-w"><p>' + NADEL + esc(aus.map(x => gut(x.g) + ': ' + bN(x.sup)).join(' · ')) + '</p><div class="vk-wb"><button type="button" class="ghost" data-vka="0">' + esc(L('Automatisch', 'Automatic')) + '</button></div></div>'; }
  return h; }
/* 49-FIRMA: Erzeuger – aus „Liefert …“, „Lieferkette“ und „Kette · Womit verbunden?“ wird EIN Kasten: Bildkette, eine Ampel-Zeile, alles Weitere unter „Details“ */
function erz(b, o, I) { const auf = openId === b.id, E = ui.ketteErz, w = E.warn(I); let col = I.col, txt = w, det = '';
  const kd = istKunde(b, o) ? kunde(b) : ''; if (kd) det = kd.slice(kd.indexOf('</button>') + 9);
  if (!txt && kd && kA && (kA.col === 'y' || kA.col === 'r')) { col = kA.col; txt = kA.txt; }
  if (!txt && o && o.rolle && o.wartet.length) { col = 'y'; txt = wTxt(o); }
  if (!txt) txt = I.absatz == null && !I.prod ? L('Erste Ware kommt morgen', 'First goods come tomorrow') : E.abs(I);
  kA = { id: b.id, col, txt };
  let h = '<button type="button" class="vk-k" data-vkl="1"><span class="vk-l1"><small>' + esc(L('Lieferkette', 'Supply chain')) + '</small><span class="kke-k">' + E.nodes(I) + '</span></span><span class="vk-l2"><i class="vk-a ' + col + '"></i><b>' + esc(txt) + '</b><span class="kke-mehr">' + esc(auf ? L('zu', 'close') : L('Details', 'Details')) + '</span></span></button>';
  if (auf) { h += E.panel(I); if (kd) h += det; else if (o) { rowCache = rows(o); h += rowsHtml(o) + (o.rolle && !schutz() ? safe(() => wahlHtml(o), '') : ''); } }
  return h; }
const rowsHtml = o => rowCache.length ? '<div class="edu-p vk-p">' + rowCache.map((r, i) => '<button type="button" class="edu-r' + (r.ok ? '' : ' no') + '" data-vkr="' + i + '"><img src="' + thumb(r.tp) + '" alt=""><span>' + (o.rolle ? '' : '<i class="vk-m' + (r.ok ? '' : ' o') + '"></i>') + esc(r.n) + '</span><small>' + esc(r.s) + '</small><b>' + esc(r.v) + '</b></button>').join('') + '</div>' : '';
/* 49-FIRMA: Zustand der Lieferkette für die kleine Karte, ohne „Details“ umzuschalten */
function ampel(b) { if (!b || b.closed) return null; const o0 = openId, l0 = lastT, r0 = rowCache; try { kA = null; openId = null; cardHtml(b.id); return kA && kA.id === b.id ? kA : null; } catch (e) { return null; } finally { openId = o0; lastT = l0; rowCache = r0; } }
function cardHtml(id) { const b = S().b.find(x => x.id === id); if (!b) return ''; const o = info(b); const now = performance.now(); if (now - lastT > 1500) openId = null; lastT = now; if (openId !== id) openId = null;
  { const I = safe(() => G.ketteInfo(b), null); if (I && I.erz && window.ui && ui.ketteErz) return erz(b, o, I); }   /* 49-FIRMA */
  if (istKunde(b, o)) return kunde(b); if (!o) return '';
  let h = '<button type="button" class="kke-z edu-z vk-z vk-' + pillCol(o) + '" data-vkl="1"><small>' + esc(L('Kette', 'Chain')) + '</small>' + KISTE(o.bekommt.some(x => x.extra && !x.no) ? 'x' : '') + '<b>' + esc(pillTxt(o)) + '</b><span class="edu-w">' + esc(wTxt(o)) + '</span><span class="kke-mehr">' + esc(openId === id ? L('zu', 'close') : L('Womit verbunden?', 'Connected to?')) + '</span></button>';
  if (openId === id) { rowCache = rows(o); h += '<div class="edu-p vk-p">' + rowCache.map((r, i) => '<button type="button" class="edu-r' + (r.ok ? '' : ' no') + '" data-vkr="' + i + '"><img src="' + thumb(r.tp) + '" alt=""><span>' + (o.rolle ? '' : '<i class="vk-m' + (r.ok ? '' : ' o') + '"></i>') + esc(r.n) + '</span><small>' + esc(r.s) + '</small><b>' + esc(r.v) + '</b></button>').join('') + '</div>';
    if (o.rolle && !schutz()) h += safe(() => wahlHtml(o), '');   /* 32-FIRMA */
    if (!o.rolle && o.bekommt.filter(x => x.g && NEU.has(x.g + ':' + b.t)).length > 1) h += '<p class="edu-key">' + esc(L('Zusatz-Waren bringen zusammen höchstens +15\u00a0%.', 'Extra goods add at most +15\u00a0% together.')) + '</p>';   /* 31-KETTE */
    if (schutz()) h += '<p class="edu-key">' + esc(L('Altverträge laufen bis Tag ' + V().schutz + ' – bis dahin wird wie früher geliefert.', 'Old contracts run until day ' + V().schutz + ' – deliveries stay as before until then.')) + '</p>';
    else if (o.rolle === 'sped') h += '<p class="edu-key">' + esc(L('Keine Reichweiten-Grenze: weite Wege kosten etwas Bonus.', 'No range limit: long trips cost a little bonus.')) + '</p>'; }
  return h; }
function click(ev) { const z = ev.target.closest && ev.target.closest('[data-vkl],[data-vkr],[data-vkp],[data-vkx],[data-vkq],[data-vka],[data-vkc]'); if (!z) return; const el = z.closest('[data-stk]'); if (!el) return; ev.stopPropagation(); const id = +el.dataset.stk;
  { const re = () => { el._h = ''; safe(() => ui.statFill && ui.statFill()); }, me = S().b.find(x => x.id === id);   /* 32-FIRMA: Lieferziel wählen */
    if (z.dataset.vkp != null) { const x = pCache[+z.dataset.vkp], sb = x && S().b.find(q => q.id === x.sup), o = sb && info(sb); if (!x || !o) return; if (o.belegt < o.plaetze || !o.liefert.length) setPin(x.kind, sb, x.want, x.g, 0); else { pk = { sup: sb.id, kind: x.kind, g: x.g, want: x.want, from: 0 }; safe(() => window.SND && SND.play('klick')); } return re(); }
    if (z.dataset.vkc != null) { const x = cCache[+z.dataset.vkc], sb = x && S().b.find(q => q.id === x.sup); if (!x || !sb || !me) return; if (x.frei) setPin('lief', sb, me.id, x.g, 0); else { pk = { sup: sb.id, kind: 'lief', g: x.g, want: me.id, from: me.id }; safe(() => window.SND && SND.play('klick')); } return re(); }
    if (z.dataset.vkx != null) { const sb = pk && S().b.find(q => q.id === pk.sup); if (sb) setPin(pk.kind, sb, pk.want, pk.g, +z.dataset.vkx); return re(); }
    if (z.dataset.vkq != null) { pk = null; return re(); }
    if (z.dataset.vka != null) { const l = aCache[+z.dataset.vka]; if (l) lose(l); return re(); } }
  if (z.dataset.vkr != null && rowCache[+z.dataset.vkr] && rowCache[+z.dataset.vkr].bau) { const tp = rowCache[+z.dataset.vkr].bau; safe(() => ui.close()); setTimeout(() => safe(() => ui._bm.pickTool(tp)), 30); return; }   /* 31-KETTE: fehlender Lieferant → gleich bauen */
  if (z.dataset.vkr != null) { const r = rowCache[+z.dataset.vkr], b = r && r.id && S().b.find(x => x.id === r.id); if (b) { const e = DB(b); safe(() => G.focus((b.x + e.w / 2) * 16, (b.y + e.h / 2) * 16)); } return; }
  openId = openId === id ? null : id; safe(() => window.SND && SND.play('klick')); el._h = ''; safe(() => ui.statFill && ui.statFill()); }
// Baukarte (Baumenü): eine Zeile
function magHtml(tp) { const P = disp(), H = hofPlan(); let s = '';
  const gs = vonG(tp); if (gs.length) { const g = gs[0], w = P[g] ? [...P[g].res.values()].filter(r => !r.got && r.fm < 1).length : 0;   /* 31-KETTE2: keine Abnehmer-Liste mehr – der Spieler findet selbst heraus, wer die Ware brauchen kann */
    s = L('Liefert ', 'Supplies ') + gut(g) + L(' an Betriebe in der Nähe · je Stufe 1 Abnehmer', ' to nearby businesses · 1 customer per level') + (w ? L(' · ' + w + ' warten', ' · ' + w + ' waiting') : '');
    const bk = braucht(tp).filter(x => !NEU.has(x + ':' + tp)); if (bk.length) s += ' · ' + L('Bekommt: ', 'Receives: ') + bk.map(x => gut(x) + ' ' + pct(F_ORT)).slice(0, 2).join(' · '); }   /* 32-LUECKE: Bäckerei liefert und bekommt */
  else if (HS[tp]) { const w = H[tp] ? H[tp].farms.filter(f => !H[tp].m.get(f.id)).length : 0; s = L('Beliefert Höfe: ', 'Supplies farms: ') + pct(1 + HS[tp].f) + L(' Ernte · je Stufe 1 Hof', ' yield · 1 farm per level') + (w ? L(' · ' + w + ' warten', ' · ' + w + ' waiting') : ''); }
  else if (tp === 'spedition') s = L('Fährt Ware zu fernen Betrieben · je Stufe 1 Betrieb, ohne Reichweiten-Grenze', 'Hauls goods to far-away businesses · 1 per level, no range limit');
  else { const b = braucht(tp), hs = Object.keys(HS).filter(k => HS[k].an.includes(tp)), ro = [...new Set(Object.keys(K()).filter(g => K()[g].roh === tp || K()[g].roh2 === tp).map(g => K()[g].von))];   /* 31-KETTE: Rohware-Lieferanten */
    if (ro.length && !b.length) return '<p class="mut kb vk-mag">' + esc(L('Liefert Rohware an: ', 'Supplies raw goods to: ') + ro.map(bName).join(', ') + (hs.length ? ' · ' + L('Bekommt: ', 'Receives: ') + hs.map(k => bName(k) + ' ' + pct(1 + HS[k].f)).join(' · ') : '')) + '</p>';
    const bk = b.filter(g => !NEU.has(g + ':' + tp));   /* 31-KETTE2: nur Pflicht-Waren nennen, Zusatz-Lieferanten findet der Spieler selbst */
    if (!bk.length && !hs.length) return '';
    s = L('Bekommt: ', 'Receives: ') + bk.map(g => gut(g) + ' ' + pct(F_ORT)).concat(hs.map(k => bName(k) + ' ' + pct(1 + HS[k].f))).slice(0, 4).join(' · '); }
  return '<p class="mut kb vk-mag">' + esc(s) + '</p>'; }
// Bau-Leiste: eine Zeile je Schatten + Schildchen an den Partnern (nur bei Feldwechsel gerechnet)
let gK = '', gV = null, ghostRows = [];
function ghostCalc(g) { const k = g.t + '|' + g.x + ',' + g.y + '|' + ver(); if (k === gK) return gV; gK = k; const P = disp(), H = hofPlan(), at = { x: g.x, y: g.y }, mv = safe(() => SIM.movingB, null); let o = null;
  const spFrei = () => (P.sp || []).some(x => x.used.size < x.n), gs = vonG(g.t);
  if (gs.length) { const gg = gs[0], wait = [], hier = []; for (const [cid, r] of (P[gg] ? P[gg].res : [])) { const c = S().b.find(x => x.id === cid); if (!c || r.got) continue; if (md(at, c) <= NEAR || spFrei()) hier.push(c); else wait.push(c); }
    hier.sort((a, c) => md(at, a) - md(at, c)); const n = Math.min(1, hier.length), all = hier.length + wait.length;
    if (all && !n) o = { cls: 'warn', txt: L(all + ' warten, alle zu weit – Fuhrhof hilft', all + ' waiting, all too far – a haulier helps'), ps: [] }; else
    o = { cls: all ? 'good' : '', txt: all ? L('Deckt ', 'Covers ') + n + L(' von ', ' of ') + all + (all > n ? L(' · ' + (all - n) + ' warten', ' · ' + (all - n) + ' waiting') + (all <= 4 ? L(' (ab Stufe ' + all + ' alle)', ' (level ' + all + ': all)') : '') : '') : L('Noch kein Abnehmer wartet', 'No customer waiting yet'),
      ps: hier.slice(0, 4).map((c, i) => ({ b: c, tx: i < n ? L('beliefert', 'supplied') : L('wartet', 'waiting') })) }; }
  else if (HS[g.t]) { const H2 = H[g.t], wait = H2 ? H2.farms.filter(f => !H2.m.get(f.id)) : []; wait.sort((a, c) => md(at, a) - md(at, c)); const n = Math.min(1, wait.length);
    o = { cls: wait.length ? 'good' : '', txt: wait.length ? L('Deckt ', 'Covers ') + n + L(' von ', ' of ') + wait.length + L(' Höfen ', ' farms ') + pct(1 + HS[g.t].f) : L('Alle Höfe sind schon versorgt', 'All farms already covered'), ps: wait.slice(0, 4).map((c, i) => ({ b: c, tx: i < n ? pct(1 + HS[g.t].f) : L('wartet', 'waiting') })) }; }
  else if (g.t === 'spedition') { const fern = []; for (const gg in K()) for (const [cid, r] of (P[gg] ? P[gg].res : [])) if (!r.got && r.fern && !fern.some(c => c.id === cid)) { const c = S().b.find(x => x.id === cid); if (c) fern.push(c); }
    fern.sort((a, c) => md(at, a) - md(at, c)); o = { cls: fern.length ? 'good' : '', txt: fern.length ? L('Fuhrhof: fährt 1 von ' + fern.length + ' wartenden Betrieben', 'Haulier: serves 1 of ' + fern.length + ' waiting businesses') : L('Fuhrhof: gerade wartet niemand', 'Haulier: nobody is waiting'), ps: fern.slice(0, 4).map((c, i) => ({ b: c, tx: i < 1 ? L('beliefert', 'supplied') : L('wartet', 'waiting') })) }; }
  else { const parts = [], ps = [];
    for (const gg of braucht(g.t)) { const pl = P[gg]; let best = null, bd = 1e9; for (const x of (pl ? pl.prod : [])) { if (x.p === mv || x.used.length >= x.n) continue; const d = md(at, x.p); if ((d <= NEAR || spFrei()) && d < bd) { bd = d; best = x.p; } }
      if (best) { const f = bd <= NEAR ? F_ORT : Math.max(F_MIN, +(F_ORT - 0.01 * Math.ceil((bd - NEAR) / 8)).toFixed(2)); parts.push(gut(gg) + ' \u2713 ' + pct(f)); ps.push({ b: best, tx: gut(gg) + ' ' + pct(f) }); }
      else if (!NEU.has(gg + ':' + g.t)) parts.push(gut(gg) + ' – ' + L('auswärts ', 'outside ') + pct(F_AUS)); }   /* 31-KETTE2: fehlende Zusatz-Ware nicht nennen */
    for (const k in HS) if (HS[k].an.includes(g.t)) { const x = H[k] && H[k].sup.find(q => q.used.length < q.n); parts.push(bName(k) + (x ? ' \u2713 ' + pct(1 + HS[k].f) : ' –')); if (x) ps.push({ b: x.b, tx: pct(1 + HS[k].f) }); }
    if (parts.length) o = { cls: ps.length ? 'good' : 'warn', txt: parts.slice(0, 3).join(' · '), ps: ps.slice(0, 4) }; }
  return (gV = o); }
function lines(g, out) { ghostRows = []; if (!g) return; const o = ghostCalc(g); if (!o) return; ghostRows = o.ps || []; out.push([o.cls, kurz(o.txt)]); }
function pos() {
  let box = document.getElementById('kbverk'); if (!box) { box = document.createElement('div'); box.id = 'kbverk'; box.hidden = true; document.body.appendChild(box); css(); }
  const g = G.ghost, pl = document.getElementById('place'), bad = !g || !pl || pl.hidden || (window.ui && ui.b2 && ui.b2.why) || !G.clientOf; if (bad || !ghostRows.length) { box.hidden = true; return; }
  box.hidden = false; if (box.children.length !== ghostRows.length) box.innerHTML = ghostRows.map(() => '<i></i>').join('');
  const top = Math.max(4, ...['top', 'khud', 'goal'].map(id => document.getElementById(id)).filter(n => n && !n.hidden).map(n => n.getBoundingClientRect().bottom + 4)), bot = pl.getBoundingClientRect().top - 4;
  [...box.children].forEach((c, i) => { const r = ghostRows[i], e = DB(r.b), q = G.clientOf((r.b.x + e.w / 2) * 16, (r.b.y + e.h / 2) * 16, 18 + e.h * 8); if (c.textContent !== r.tx) c.textContent = r.tx; c.className = /warte|wait/.test(r.tx) ? 'w' : '';
    const w = c.offsetWidth, h = c.offsetHeight, X = Math.max(4, Math.min(innerWidth - w - 4, q[0] - w / 2)), Y = Math.max(top, Math.min(bot - h, q[1] - h - 34));
    c.style.left = Math.round(X) + 'px'; c.style.top = Math.round(Y) + 'px'; c.style.visibility = q[1] < top - 40 || q[1] > bot + 40 || q[0] < -20 || q[0] > innerWidth + 20 ? 'hidden' : ''; }); }

// ---------- Alte Spielstände: Brief + Ausgleichs-Kiste ----------
function verlust() { const s = S(), P = {}; for (const g in K()) planG(g, P, false); let tag = 0, base = 0; const teile = [];
  for (const b of s.b) { const d = DB(b); if (!act(b) || !d.gewinn) continue; base += d.gewinn / 30;
    const gs = braucht(b.t); if (gs.length && b.ketteF) { let nf = 1; for (const g of gs) { const r = P[g] && P[g].res.get(b.id); if (r) nf *= r.got ? r.f : r.fm; } nf = Math.max(DMIN, Math.min(DMAX, nf)); const dv = b.ketteF - nf; if (dv > 0.001) { tag += dv * d.gewinn / 30 * 0.6; teile.push(b); } }
    if (HS.landmaschinen.an.includes(b.t) && s.b.some(x => x.t === 'landmaschinen' && act(x)) && !hofCov(b, 'landmaschinen')) { tag += d.gewinn / 30 * 0.2; teile.push(b); } }
  return { tag, base, teile }; }
function tagLauf() { const s = S(); if (!s) return; const v = V(); if (!v.schutz) return;
  if (!v.brief && s.day >= v.schutz - 5) { v.brief = 1; const x = verlust(); if (x.teile.length && G.post && G.post.add) G.post.add({ kind: 'info', who: 'Rosie Crane', key: 'rosi', title: L('Neue Lieferverträge', 'New supply contracts'), lines: [
    L('Ab Tag ' + v.schutz + ' beliefert jeder Betrieb nur noch so viele Kunden, wie er Stufen hat (1 bis 4).', 'From day ' + v.schutz + ' each supplier serves only as many customers as it has levels (1 to 4).'),
    L('Diese Betriebe brauchen dann einen Lieferanten: ', 'These businesses will need a supplier then: ') + [...new Set(x.teile.map(b => bName(b.t)))].slice(0, 4).join(', ') + '.',
    L('Ausbauen oder einen zweiten Lieferanten bauen – unter „Womit verbunden?“ steht, wer wartet.', 'Upgrade or build a second supplier – “Connected to?” shows who is waiting.')] }); }
  if (s.day >= v.schutz) { const x = verlust(); v.schutz = 0; dK = ''; hK = '';
    if (x.base > 0 && x.tag > 0.02 * x.base) { const g = Math.round(20 * x.tag); s.gold += g; if (G.post && G.post.add) G.post.add({ kind: 'info', who: 'Rosie Crane', key: 'rosi', title: L('Ausgleich für die Lieferverträge', 'Compensation for supply contracts'), lines: [L('Weil einige Betriebe jetzt weniger beliefert werden, legt der Kreis einmalig ' + fmt(g) + '\u00a0G in die Stadtkasse.', 'Because some businesses now get fewer deliveries, the county pays ' + fmt(g) + '\u00a0G into the town fund once.')] }); } } }

function css() { if (document.getElementById('vk-css')) return; const st = document.createElement('style'); st.id = 'vk-css';
  st.textContent = '#sheet .vk-z .vk-ic{flex:none;image-rendering:pixelated}#sheet .vk-z.vk-gold{border-color:#c89a2a;background:rgba(255,236,170,.8)}#sheet .vk-z.vk-gruen{border-color:#5aa64a}#sheet .vk-z.vk-gelb{border-color:#d8a83a;background:rgba(255,246,214,.85)}#sheet .vk-z.vk-grau{border-style:dashed}#sheet .vk-p .edu-r{flex-wrap:wrap;row-gap:0}#sheet .vk-p .edu-r span{flex:1 1 calc(100% - 40px);white-space:normal}#sheet .vk-p .edu-r small{margin-left:32px;white-space:normal}#sheet .vk-p .edu-r b{margin-left:auto}#sheet .vk-m{display:inline-block;width:10px;height:10px;margin:0 5px 0 0;border-radius:50%;background:#4f9a3e;box-shadow:inset 0 0 0 2px #2f6a24;vertical-align:-1px}#sheet .vk-m.o{background:transparent;box-shadow:inset 0 0 0 2px #a8803a}'
    + '.bm-det .vk-mag{color:#5a4a1a}'
    /* 31-KETTE2: Abnehmer-Kasten (Bildkette + Ampel) */
    + '#sheet .vk-k{display:flex;flex-direction:column;align-items:stretch;gap:3px;width:100%;margin:5px 0 0;padding:5px 7px;border:2px solid rgba(74,42,18,.3);border-radius:7px;background:rgba(255,236,170,.55);font:inherit;color:inherit;text-align:left;cursor:pointer;box-shadow:none;min-height:44px}'
    + '#sheet .vk-l1,#sheet .vk-l2{display:flex;align-items:center;gap:4px 7px;flex-wrap:wrap;min-width:0}#sheet .vk-l1>small{font-size:12px;opacity:.75}#sheet .vk-ch{display:inline-flex;align-items:center;flex-wrap:wrap;gap:3px}'
    + '#sheet .vk-n{position:relative;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:6px;border:2px solid #5aa64a;background:rgba(255,250,232,.9);flex:none}#sheet .vk-n img{width:22px;height:22px;image-rendering:pixelated;object-fit:contain}#sheet .vk-n.me{border-color:#7a4a10;background:#ffe9a8}'
    + '#sheet .vk-n .vk-hk{position:absolute;right:-5px;bottom:-5px}#sheet .vk-hk{flex:none;vertical-align:-1px;margin-right:4px}#sheet .vk-leer{font-size:13px;opacity:.85}'
    + '#sheet .vk-a{display:inline-block;width:12px;height:12px;border-radius:50%;box-shadow:0 0 0 2px rgba(74,42,18,.55);flex:none}#sheet .vk-a.o{background:#cdb98c}#sheet .vk-l2{flex-wrap:nowrap}#sheet .vk-l2>b{flex:1 1 0;min-width:0;white-space:normal}#sheet .vk-a.g{background:radial-gradient(circle at 35% 35%,#c8f5a8,#3f9a35 60%,#26641f)}#sheet .vk-a.y{background:radial-gradient(circle at 35% 35%,#ffd9a0,#e08a20 60%,#9a5a10)}#sheet .vk-a.r{background:radial-gradient(circle at 35% 35%,#ffb8a8,#c8402c 60%,#7a2016)}'
    + '#sheet .vk-l2>b{font-weight:400;font-size:15px}#sheet .vk-l2 .kke-mehr{margin-left:auto;font-size:13px;opacity:.7;white-space:nowrap}#sheet .vk-tip{font-size:12px;line-height:1.25;opacity:.8}#sheet .vk-tip.vk-lf{opacity:1;font-size:13px}#sheet .vk-grp{display:inline-flex;align-items:center;gap:1px;padding:1px 2px;border-radius:7px;background:rgba(90,166,74,.14)}'   /* 32-LUECKE */
    + '#sheet .vk-wb{display:flex;flex-wrap:wrap;gap:5px;margin:5px 0 0}#sheet .vk-wb button{min-height:40px;padding:2px 10px;font-size:14px;flex:1 1 auto;max-width:100%;white-space:normal;box-shadow:none}#sheet .vk-w{margin:6px 0 0;padding:5px 7px;border:2px dashed rgba(74,42,18,.4);border-radius:7px;background:rgba(255,246,214,.7)}#sheet .vk-w p{margin:0;font-size:13px;line-height:1.3}#sheet .vk-pin{vertical-align:-2px;margin-right:4px}#kbverk{position:fixed;left:0;top:0;width:0;height:0;z-index:30;pointer-events:none}#kbverk[hidden]{display:none!important}#kbverk i{position:fixed;font-style:normal;font-size:12px;line-height:1.1;padding:2px 6px;border-radius:7px;border:2px solid #b8862a;background:#fff1c8;color:#5a3a10;white-space:nowrap;box-shadow:0 1px 0 rgba(0,0,0,.25)}#kbverk i.w{border-style:dashed;background:#f4ecda;color:#6a5a4a}';
  document.head.appendChild(st); }
const boot = () => { if (!window.ui || !G.on || !S()) return setTimeout(boot, 150); css(); safe(V); document.addEventListener('click', click, true);
  setInterval(() => { for (const id of ['kbverk', 'kblage']) { const bx = document.getElementById(id); if (!bx || bx.hidden) continue; const pl = document.getElementById('place'), sh = document.getElementById('sheet');
    if (!G.ghost || !pl || pl.hidden || (sh && !sh.hidden && !(window.ui && ui.open === 'build'))) { bx.hidden = true; if (id === 'kbverk') ghostRows = []; } } }, 200);   /* 32-FIRMA: Schildchen „wartet/beliefert“ verschwinden mit dem Bau-Schatten bzw. wenn eine Karte offen ist (lagePos läuft dann nicht mehr) */
  G.on('event', e => { if (e && e.type === 'day') safe(tagLauf); }); };
const GRUND = { gaertnerei: 0.5, fischteich: 0.5, imkerei: 0.5 };   /* 32-LUECKE Punkt 6: Anteil der Tagesmenge, der als Grundware zählt */
function grund() { let q = 0; for (const b of S().b) if (GRUND[b.t] && act(b) && !b.rohFehlt) q += (b.lager || 0) * GRUND[b.t]; return q; }
const istNeu = (g, tp) => NEU.has(g + ':' + tp);
window.VERK = { ein: 1, ampel, /* 49-FIRMA */ setPin, pinsOf, lose, PN, /* 32-FIRMA */ grund, istNeu, ERSATZ, /* 32-LUECKE */ start, pick, deckel, verlust, tagLauf, hofF, flF, plaetze, info, partner, cardHtml, magHtml, lines, pos, disp, hofPlan, schutz, get st() { return V(); }, NEAR, F_ORT, F_AUS, HS };
boot();
})();
