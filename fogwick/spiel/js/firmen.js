// Fogwick – 29-FIRMA Firmen neu, Etappe 1 + 2 (Konzept „Firmen neu Konzept.md“, Entscheidungen 1–6).
// Die Firma ist ein DACH über den bisherigen Einzel-Firmen (b.firma): Name, Logo, Inhaber, Mitglieder, Partner. Jedes Mitglied rechnet
// weiter genau wie vorher (sim.js FIRMA26) – kein neuer Geldweg, kein Bonus. Darum ändert sich am Update-Tag kein Wert.
// Regeln: bis 3 Stadt-Firmen (Spieler) · Mitglieder Stadt 2/4/6 nach Einwohnern (0/300/650), Bewohner-Firma höchstens 3 · Firmen-Stufe
// an Gebäude-Stufe gekoppelt (Firma 1 ab Gebäude 2, 2 ab 3, 3 ab 4; Haken sim.js fiLvOk) · Firma 2/3 braucht besetzte Schlüsselstelle
// (bildung.js) · Bewohner gründen erst auf 4/4 und nur mit eigenem Geld ≥ Hälfte (foerdern.js eigenOk) · Zusammenschlüsse immer mit
// Ja/Nein und Vorlauf, Nein kostet nichts.
// Spielstand: S.fi29 = { v, n, l: [{ id, name, own (0 = Stadt, sonst Person-ID), logo, mem: [bid], gd, pa: [{ f, ab }] }], ask: [], bd, ad }
//             b.firma.fid = Firmen-ID · p.rentAuf = 1 (arbeitet noch trotz Rente, nur Anzeige)
// Schnittstelle: window.FIRMEN = { menu, alleP, /* 51 */ hud, frei, ideen, raus, aufloesen, einsatz, icon, /* 32-FIRMA */ liste, ofB, info, kann, stufeOk, npcOk, choices, tab, gleich, partnerOf, erbeJung, rentAufT, dbg }
(() => {
'use strict';
if (!window.G || !window.SIM) return;
const S = () => G.S;
const en = () => window.LANG === 'en' || document.documentElement.lang === 'en', L = (d, e) => en() ? e : d;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : m));
const fillB = (de, en, o) => ({ de: fill(de, o), en: fill(en, o) });   /* LW3-9: Stapel-Zeilen zweisprachig (vorher fest in der Sprache beim Entstehen) */
const fmt = v => String(Math.round(Math.abs(v))).replace(/\B(?=(\d{3})+(?!\d))/g, en() ? ',' : '.');
const sg = v => (v >= 0.5 ? '+' : v <= -0.5 ? '−' : '') + fmt(v);
const toast = m => safe(() => window.ui && ui.toast && ui.toast(m));
const klick = () => safe(() => window.SND && SND.play('klick'));
const news = (t, col) => safe(() => window.NEWS && NEWS.add({ k: 'firma29', cat: 'antrag', ic: 'brief', col: col || 'gruen', t }));

const CFG = { stadtMax: 3, bewMax: 3, memStadt: [[650, 6], [300, 4], [0, 2]], fusVor: 10, partVor: 5, antwort: 2, takt: 30, briefTage: 6, fusAb: 4 };   // [S]
let naL = 0;   /* 32-FIRMA: Neuanfang einmal je Spielstand, gleich beim ersten Zugriff */
const D = () => { const s = S(); if (!s) return null; if (!s.fi29) s.fi29 = { v: 1, n: 1, l: [], ask: [], bd: -99, ad: -99 }; if (!s.fi29.f32 && !naL && s.b) { naL = 1; try { neuAnfang(); } finally { naL = 0; } } return s.fi29; };
const bOf = id => S().b.find(b => b.id === id), pOf = id => id ? safe(() => SIM.personById(id), null) : null;
const ownerP = b => { const F = b.firma; if (!F) return null; return (F.owner && pOf(F.owner)) || (b.betrieb === 'pacht' ? pOf(b.paechter) : null); };   // wie sim.js firmaOwner
const ownId = b => { const o = ownerP(b); return o ? o.id : 0; };
const fOf = id => (D().l || []).find(f => f.id === id);
const bn = b => safe(() => SIM.bn(b), b.t);
const pName = p => p ? safe(() => PEOPLE.name(p), p.first || '') : '';
const DB = b => safe(() => SIM.DB(b), G.BDEF[b.t]) || {};
const lvMax = b => (G.BDEF[b.t] && G.BDEF[b.t].lvs ? G.BDEF[b.t].lvs.length : 1);   /* 32-FIRMA: lvs enthält schon Stufe 1 (war +1 → „Stufe 4/5“) */
const stadtL = () => D().l.filter(f => !f.own);
const stufeMax = f => { let s = 0; for (const id of f.mem) { const b = bOf(id); if (b && b.firma) s = Math.max(s, b.firma.lv || 1); } return s; }, BEW = [2, 3, 5, 8];   /* 55: Bewohner-Firma Stufe 1/2/3 = 3/5/8 Betriebe, ohne Firma 2 */
const maxVon = pid => { const L1 = (D().l || []).filter(f => f.own === pid); return BEW[Math.min(3, L1.reduce((m, f) => Math.max(m, stufeMax(f)), 0))]; };
const memCap = f => f.own ? BEW[Math.min(3, Math.max(1, stufeMax(f)))] : CFG.memStadt.find(x => S().people.length >= x[0])[1];
const room = f => f.mem.length < memCap(f);

// ---------------------------------------------------------------- Logos: 12 gezeichnete Zeichen × 6 Farben (16×16, einmal je Sitzung)
const ZE = [
  ['..K..K..', '.KYKKYK.', 'KYYYYYYK', '.KYYYYK.', '.KYYYYK.', 'KYYKKYYK', '.KK..KK.', '........'],   // Stern
  ['...KK...', '..KYYK..', '.KYKKYK.', '..KYYK..', '.KYKKYK.', '..KYYK..', '...KK...', '...KK...'],   // Ähre
  ['.KKKKK..', 'KYYYYYKK', 'KYyyyYKY', 'KYyyyYKY', 'KYyyyYKK', 'KYYYYYK.', '.KKKKK..', '........'],   // Krug
  ['KKKKK...', 'KYYYK...', 'KKKKK...', '..KYK...', '..KYK...', '..KYK...', '..KYK...', '..KKK...'],   // Hammer
  ['.K.KK.K.', 'KYKYYKYK', '.KYKKYK.', 'KYK..KYK', 'KYK..KYK', '.KYKKYK.', 'KYKYYKYK', '.K.KK.K.'],   // Zahnrad
  ['...KK...', '..KYYK..', '.KYYYYK.', 'KYYYYYYK', '.KYYYYK.', 'KYYYYYYK', '...KK...', '...KK...'],   // Tanne
  ['...KK...', '..KYYK..', '.KYYYYK.', 'KYYYYYYK', '.KYKKYK.', '.KYKKYK.', '.KYKKYK.', '.KKKKKK.'],   // Haus
  ['....KK..', '...K....', '.KKKKKK.', 'KYYYYYyK', 'KYYYYYyK', 'KYYYYYYK', '.KYYYYK.', '..KKKK..'],   // Apfel
  ['....KKK.', '...KYK..', '..KYK...', '.KYYYYK.', '...KYK..', '..KYK...', '.KYK....', '.KK.....'],   // Blitz
  ['K..KK..K', 'KYKYYKYK', 'KYYYYYYK', 'KYYYYYYK', 'KKKKKKKK', 'KyyyyyyK', 'KKKKKKKK', '........'],   // Krone
  ['.KKK....', 'KYyYK...', 'KY.YKKKK', 'KYyYYYYK', '.KKK.KYK', '.....KK.', '........', '........'],   // Schlüssel
  ['..KKKK..', '.KYYYYK.', 'KYKYYKYK', 'KYYYYYYK', 'KYKYYKYK', 'KYYKKYYK', '.KYYYYK.', '..KKKK..'],   // Sonne
];
const ZE_N = ['stern', 'aehre', 'krug', 'hammer', 'zahnrad', 'tanne', 'haus', 'apfel', 'blitz', 'krone', 'schluessel', 'sonne'];
const FARB = [['#3f6fb0', '#9cc0ec'], ['#b8453a', '#f2a08a'], ['#3f9a35', '#a8dc8c'], ['#8a5a2a', '#e0b070'], ['#6a3f9a', '#c0a0e8'], ['#2a7a7a', '#90d8d0']];
const ARTZ = { bake: 1, mill: 1, farm: 1, milk: 2, inn: 2, cafe: 2, snack: 2, ice: 2, diy: 3, wood: 3, build: 3, saw: 5, stone: 3, garage: 4, cars: 4, tractor: 4, cargo: 4, taxi: 8, gas: 8, store: 6, kiosk: 6, butch: 6, furn: 6, cine: 11, disco: 8, bowl: 0, rink: 0, arcade: 8, golf: 0, video: 11, laundry: 10, wild: 5, toyf: 9, orch: 7, grain: 1, feed: 1, hydro: 8, soda: 2, brew: 2, tv: 11, stage: 9, fair: 11, bee: 11, dept: 9 };
const logoFor = (b, id) => { const k = safe(() => SIM.FIRMA[b.t].kind, ''); return { z: ARTZ[k] != null ? ARTZ[k] : (id * 5) % 12, c: (id - 1) % 6 }; };
const lgC = {};
function logo(lg) { lg = lg || { z: 0, c: 0 }; const key = lg.z + ':' + lg.c; if (lgC[key] != null) return lgC[key]; const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'), F = FARB[lg.c % 6];
  const disk = ['....KKKKKKKK....', '..KKBBBBBBBBKK..', '.KBBbbbbbbbbBBK.', '.KBbbbbbbbbbbBK.', 'KBbbbbbbbbbbbbBK', 'KBbbbbbbbbbbbbBK', 'KBbbbbbbbbbbbbBK', 'KBbbbbbbbbbbbbBK', 'KBbbbbbbbbbbbbBK', 'KBbbbbbbbbbbbbBK', 'KBbbbbbbbbbbbbBK', 'KBbbbbbbbbbbbbBK', '.KBbbbbbbbbbbBK.', '.KBBbbbbbbbbBBK.', '..KKBBBBBBBBKK..', '....KKKKKKKK....'];
  const pal = { K: '#3a2410', B: F[0], b: F[1], Y: '#fff1c8', y: '#d8c08a' };
  disk.forEach((r, j) => { for (let i = 0; i < 16; i++) { const ch = r[i]; if (ch === '.') continue; x.fillStyle = pal[ch]; x.fillRect(i, j, 1, 1); } });
  (ZE[lg.z % 12] || ZE[0]).forEach((r, j) => { for (let i = 0; i < 8; i++) { const ch = r[i]; if (ch === '.') continue; x.fillStyle = ch === 'K' ? '#3a2410' : ch === 'y' ? F[0] : '#fff6da'; x.fillRect(4 + i, 4 + j, 1, 1); } });
  try { return (lgC[key] = c.toDataURL()); } catch (e) { return (lgC[key] = ''); } }

// ---------------------------------------------------------------- Abgleich: jede b.firma gehört genau einer Firma (still, ohne Wertänderung)
let ziel = 0;   // Wunsch-Firma für die nächste Gründung/Aufnahme (gesetzt von der Firmenkarte)
function neu(b, o) { const d = D(), id = d.n++, f = { id, name: (b.firma.name || bn(b)).slice(0, 28), own: o, logo: logoFor(b, id), mem: [b.id], gd: S().day, pa: [] }; d.l.push(f); b.firma.fid = id; return f; }
function join(f, b, still) { if (!f.mem.includes(b.id)) f.mem.push(b.id); b.firma.fid = f.id; if (!still) b.firma.name = f.name; }
function assign(b, mig) { const o = ownId(b), d = D();
  if (o) { const f = d.l.find(x => x.own === o); /* 55: eine Person = eine Firma */ if (f) { join(f, b, false); return f; } return neu(b, o); }   // Bewohner mit 2 Einzel-Firmen → eine Firma (Rücklagen bleiben je Mitglied, Summe gleich)
  if (mig) return neu(b, 0);   // Migration: jede Stadt-Firma bleibt eigene Firma (auch über dem Deckel)
  const z = ziel && fOf(ziel); ziel = 0; if (z && !z.own && room(z)) { join(z, b); return z; }
  const L0 = stadtL(); if (L0.length < CFG.stadtMax) return neu(b, 0);
  const f = L0.filter(room).sort((a, c) => a.mem.length - c.mem.length)[0]; if (f) { join(f, b); toast(fill(L('„{b}“ gehört jetzt zur Firma „{f}“.', '“{b}” now belongs to the company “{f}”.'), { b: bn(b), f: f.name })); return f; }
  return neu(b, 0); }
function sync(mig) { const d = D(); if (!d) return; const s = S(), wasN = d.l.length;
  for (const f of d.l) f.mem = f.mem.filter(id => { const b = bOf(id); if (!b || !b.firma || b.firma.fid !== f.id) return false; if (ownId(b) !== f.own) { delete b.firma.fid; return false; } return true; });
  for (const b of s.b) if (b.firma && (!b.firma.fid || !fOf(b.firma.fid) || !fOf(b.firma.fid).mem.includes(b.id))) { const was = b.firma.fid; delete b.firma.fid; const f = assign(b, mig); if (!mig && !was && f.mem.length === 1 && f.own) { const p = pOf(f.own); news(fillB('{n} gründet die Firma „{f}“.', '{n} founds the company “{f}”.', { n: pName(p), f: f.name })); } }
  const weg = d.l.filter(f => !f.mem.length); d.l = d.l.filter(f => f.mem.length);
  for (const b of s.b) if (b.vb != null) { const f = fOf(b.vb); if (!f || f.own || b.firma || b.betrieb !== 'stadt' || b.eigen) vbWeg(b); }   /* Anschluss-Betrag zurück */   /* 32-FIRMA: Angeschlossene prüfen (Firma weg, verpachtet, selbst Firma geworden) */
  for (const f of d.l) f.pa = (f.pa || []).filter(x => fOf(x.f));
  if (!mig) for (const f of weg) news(fillB('Die Firma „{f}“ ist erloschen – die Betriebe laufen weiter.', 'The company “{f}” has dissolved – the businesses carry on.', { f: f.name }), 'gelb');
  void wasN; }
function migrate() { const d = D(); if (!d) return; neuAnfang(); if (d.mig) return; sync(true); d.mig = 1; rentDay(true); brauerei(); }
// 32-FIRMA (Marcel 24.12.): Neuer Anfang – beim ersten Laden mit dem Firmen-Menü werden ALLE bestehenden Firmen aufgelöst. Gebäude, Pacht, Personal,
// Besitz (b.eigen) und Lebenswege bleiben. Ausgleich: der Spieler bekommt alle bezahlten Firmen-Stufen zurück + 10 Tage des bisherigen Firmen-Gewinns der Stadt
// (höchstens 15.000 G), Bewohner bekommen Einlage + Rücklage zurück. Offene Firmen-Briefe laufen still ab. Bewohner-Gründer dürfen neu anfragen (Ideen im Menü).
function neuAnfang() { const d = D(), s = S(); if (!d || d.f32 || !s || !s.b) return; d.f32 = 1; let gE = 0, gB = 0, n = 0; const bew = [];
  for (const b of s.b) { const F = b.firma; if (!F) continue; n++; const o = ownerP(b);
    if (o) { o.geld = (o.geld || 0) + (F.ein || einsatz(b)) + (F.rl || 0); bew.push(o.id); b.fi32w = o.id; }
    else { gE += einsatz(b); const I = safe(() => G.firmaInfo(b), null), st = I && I.stadtProTag != null ? I.stadtProTag : 0; if (st > 0) gB += st * 10; }
    delete b.firma; delete b.firmaAus; delete b.firmaNein; delete b.vb; }
  for (const it of s.post || []) if ((it.fi29 ? it.fi29 !== 'kauf' : it.firma) && !it.done) { it.done = 1; it.read = 1; }
  d.l = []; d.ask = []; d.mig = 1; if (!n) return;
  const g = Math.round(gE + Math.min(15000, Math.round(gB / 10) * 10)); if (g > 0) { s.gold += g; safe(() => { const T = s.ledger.today; T.s_l_foerder = (T.s_l_foerder || 0) + g; }); }
  d.f32a = { n, g, e: Math.round(gE), bew: bew.length, day: s.day }; if (s.firmaAD != null) s.firmaAD = s.day - 4;
  safe(() => setTimeout(() => { if (G.S !== s || !G.post || !G.post.add) return; G.post.add({ kind: 'info', who: 'Rosie Crane', key: 'rosi', title: L('Neuer Anfang für die Firmen', 'A fresh start for the companies'),
    lines: [fill(L('Die alten Firmen sind aufgelöst – die Läden und Höfe laufen ganz normal weiter. Gegründet wird jetzt im Firmen-Menü: das Firmenschild oben links neben Brief und Tasche.', 'The old companies have been dissolved – the shops and farms carry on as usual. Companies are now founded in the company menu: the company sign top left, next to the letter and the bag.'), {}),
      g > 0 ? fill(L('Als Ausgleich liegen {g} G in der Stadtkasse: alles, was du für Gründungen bezahlt hast, dazu der Firmen-Gewinn von 10 Tagen.', 'As compensation there are {g} G in the town fund: everything you paid for founding, plus 10 days of company profit.'), { g: fmt(g) }) : L('Neu gründen kostet so viel wie bisher.', 'Founding again costs the same as before.'),
      bew.length ? L('Pächter mit eigener Firma haben ihre Einlage zurück und dürfen wieder anfragen – Ideen dazu stehen im Firmen-Menü.', 'Tenants who had a company got their stake back and may ask again – ideas for that are in the company menu.') : L('Kein Muss – ohne Firma läuft alles genauso.', 'No pressure – everything runs just the same without one.')] }); }, 1500)); }
// Bewohner-Gründer (alte Firma) fragen auf Wunsch neu an: derselbe Brief wie sim.js firmaAntragDay (Ja/Nein, Nein kostet nichts)
function neuAnfrage(bid) { const b = bOf(bid), p = b && pOf(b.paechter), Lc = b && safe(() => SIM.firmaL(b, 0), null); if (!b || !p || !Lc || b.firma) return false;
  if ((S().post || []).some(x => x.firma && !x.fi29 && !x.done)) { toast(L('Ein Firmen-Brief liegt schon im Postfach.', 'A company letter is already in the mailbox.')); return false; }
  const name = safe(() => (en() ? I18N.en : I18N.de)['s_fi_name_' + SIM.FIRMA[b.t].kind], '') || bn(b), cost = Math.max(10, Math.min(Lc.cost, Math.round((p.geld || 0) * 0.9 / 10) * 10)), o = { n: p.first, b: bn(b), f: name, g: fmt(cost) };
  G.post.add({ kind: 'antrag', bau: b.id, firma: 1, pid: p.id, who: pName(p), fname: name, fcost: cost, title: fill(L('{n} möchte aus „{b}“ wieder die Firma „{f}“ machen', '{n} wants to turn “{b}” into the company “{f}” again'), o),
    lines: [fill(L('{n} führt „{b}“ und würde wieder eine Firma daraus machen. {n} zahlt die {g} G selbst und trägt das Risiko.', '{n} runs “{b}” and would like to make it a company again. {n} pays the {g} G personally and carries the risk.'), o),
      L('Am Besitz ändert sich nichts. Die Stadt bekommt ihren Anteil am Laden, dazu Gewerbesteuer vom Firmengewinn. Ein Nein kostet nichts.', 'Ownership stays the same. The town keeps its share of the shop plus business tax on the company profit. Saying no costs nothing.')] });
  delete b.fi32w; IC.k = ''; klick(); toast(fill(L('{n} schreibt dir – der Brief liegt im Postfach.', '{n} is writing to you – the letter is in the mailbox.'), { n: p.first })); return true; }

// ---------------------------------------------------------------- Regeln für sim.js (Haken)
function kann(b) { const d = D(); if (!d) return null; if (!d.mig) migrate();
  if (b.betrieb === 'pacht') { const p = pOf(b.paechter), f = p && d.l.find(x => x.own === p.id); return f && !room(f) ? { ok: false, t: fill(L('„{f}“ hat schon {n} Betriebe', '“{f}” already has {n} businesses'), { f: f.name, n: f.mem.length }) } : { ok: true }; }
  const L0 = stadtL(); if (L0.length < CFG.stadtMax || L0.some(room)) return { ok: true };
  return { ok: false, t: fill(L('alle {n} Stadt-Firmen sind voll (je {m} Betriebe)', 'all {n} town companies are full ({m} businesses each)'), { n: L0.length, m: memCap(L0[0]) }) }; }
function stufeOk(b, lvNew) { if (lvNew >= 2 && window.LB && LB.an && LB.an() && LB.firmaOk) { const r = safe(() => LB.firmaOk(b, lvNew), null); if (r) return r; }   /* LW3-4: Meister bzw. Geschäftsführung statt Schlüsselkraft */
  if (lvNew < 2 || !window.BILDUNG) return { ok: true }; const k = safe(() => BILDUNG.keyOf(b), null); if (!k || k.ok) return { ok: true };
  return { ok: false, t: fill(L('Firma {l}/3 braucht eine Schlüsselkraft ({e}).', 'Company {l}/3 needs a key worker ({e}).'), { l: lvNew, e: safe(() => BILDUNG.eduName(k.req, 1), '') }) }; }
function npcOk(b) { const a = pOf(b.paechter), Lc = safe(() => SIM.firmaL(b, 0), null); if (!a || !Lc) return false;
  if (window.FOERDER && FOERDER.eigenOk && !safe(() => FOERDER.eigenOk(a, Lc.cost), true)) return false;   // Fördergeld: höchstens die Hälfte des Ziels
  if (window.LB && LB.an && LB.an() && LB.firmaOk) { const r = safe(() => LB.firmaOk(b, 1), null); if (r) return r.ok; }   /* LW3-4: Pflicht-Beruf besetzt (keine Vertretung) */
  const k = window.BILDUNG ? safe(() => BILDUNG.keyOf(b), null) : null; return !k || k.ok; }   // Schlüsselstelle besetzt

// ---------------------------------------------------------------- Lesen
const KET = () => safe(() => G.KETTE || SIM.KETTE, {}) || {};
function reihe(b) { const K = KET(); let von = 0, an = 0; for (const g in K) { if (K[g].von === b.t) von = 1; if ((K[g].an || []).includes(b.t)) an = 1; } const d = DB(b); return von && !an ? 0 : von ? 1 : d.farm && !an ? 0 : 2; }   // 0 Roh · 1 Macht · 2 Verkauft
function partnerB(b) { const out = new Set(), V = window.VERK;
  const r = V && V.partner ? safe(() => V.partner(b), null) : null;
  if (r && r.length != null) for (const x of r) { const o = typeof x === 'number' ? bOf(x) : x && x.t ? x : x && (x.b || x.id) ? (x.b && x.b.t ? x.b : bOf(x.b || x.id)) : null; if (o) out.add(o); }
  else { const K = KET(); for (const g in K) { const k = K[g]; if (k.von === b.t) for (const o of S().b) { if (!o.closed && (k.an || []).includes(o.t)) out.add(o); } if ((k.an || []).includes(b.t)) for (const o of S().b) if (!o.closed && o.t === k.von) out.add(o); } }
  return [...out]; }
function stufe(f) { let s = 3; for (const id of f.mem) { const b = bOf(id); if (b && b.firma) s = Math.min(s, b.firma.lv || 1); } return s; }
function rang(f) { const ms = f.mem.map(bOf).filter(Boolean); if (ms.length >= 4 && new Set(ms.map(reihe)).size === 3 && ms.some(b => (b.firma.lv || 1) >= 3)) return 3;
  if (ms.length >= 2 && ms.some(a => partnerB(a).some(o => ms.includes(o)))) return 2; return 1; }
const RANG = [null, ['Betrieb mit Namen', 'Named business'], ['Kette', 'Chain'], ['Marke im Nebeltal', 'Valley brand']];
let cache = { k: '', v: null };
function info(f) { if (typeof f === 'number') f = fOf(f); if (!f) return null; const ms = f.mem.map(bOf).filter(Boolean); let erg = 0, warn = 0;
  for (const b of ms) { const I = safe(() => G.firmaInfo(b), null); if (I) { erg += I.proTag || 0; if (I.warnung) warn = Math.max(warn, I.warnung.stufe); } }
  const own = pOf(f.own), pa = new Set(); for (const b of ms) for (const o of partnerB(b)) if (!ms.includes(o)) pa.add(o);
  for (const x of f.pa || []) if (S().day >= x.ab) { const g = fOf(x.f); if (g) for (const id of g.mem) { const o = bOf(id); if (o) pa.add(o); } }
  return { an: f.own ? [] : anL(f), /* 32-FIRMA */ id: f.id, name: f.name, logo: logo(f.logo), own: f.own, inhaber: f.own ? pName(own) || L('Bewohner', 'resident') : L('Stadt Fogwick', 'Town of Fogwick'), mem: ms, cap: memCap(f), stufe: stufe(f), rang: rang(f), erg, warn, partner: [...pa], gd: f.gd,
    fpartner: (f.pa || []).map(x => ({ f: fOf(x.f), ab: x.ab })).filter(x => x.f), foerder: !!(own && own.lwF) }; }
function liste() { const d = D(); if (!d) return []; if (!d.mig) migrate(); const k = S().day + ':' + d.l.length + ':' + d.l.map(f => f.mem.length).join(''); if (cache.k === k) return cache.v; sync(false); const v = d.l.map(info).filter(Boolean); cache = { k, v }; return v; }
const ofB = b => { const id = b && (b.firma ? b.firma.fid : b.vb); return id ? fOf(id) : null; };   /* 32-FIRMA: angeschlossene Betriebe (b.vb) zählen für Teilen und Liefer-Vorrang mit */
// 32-FIRMA: „angeschlossen“ = gehört zur Stadt-Firma ohne Firmen-Stufe, ohne Kosten und ohne Geldweg (auch Stufe 1). Teilt Felder, bekommt Lieferungen zuerst. Deckel 4/8/12 je Firma.
const AN_CAP = [[650, 12], [300, 8], [0, 4]];
const anCap = () => AN_CAP.find(x => S().people.length >= x[0])[1];
const anL = f => S().b.filter(b => b.vb === f.id && !b.firma);
const anRoom = f => !!f && !f.own && anL(f).length < anCap();
const anOk = b => !!b && !b.firma && !b.closed && b.betrieb === 'stadt' && !b.eigen && istF(b);
// Anschluss kostet einmalig etwas je Stufe (8 % der Baukosten × Stufe, mind. 50 G) – kommt beim Lösen/Aufnehmen/Auflösen voll zurück (b.vbG)   [S]
const anKost = b => Math.max(50, Math.round(((G.BDEF[b.t] || {}).cost || 600) * 0.08 * Math.max(1, b.lv || 1) / 10) * 10);
function vbWeg(b) { if (!b) return; const g = b.vbG || 0; if (g > 0) { S().gold += g; led(g); } delete b.vb; delete b.vbG; return g; }
function anschl(bid, fid) { const b = bOf(bid), f = fOf(fid); if (!anOk(b) || !f || f.own) return false; if (b.vb === f.id) return true; const c = anKost(b);
  if (S().gold < c) { toast(fill(L('Dafür fehlen {g} G.', 'You are {g} G short.'), { g: fmt(c - S().gold) })); return false; } if (!anRoom(f)) { toast(fill(L('„{f}“ hat schon {n} angeschlossene Betriebe.', '“{f}” already has {n} linked businesses.'), { f: f.name, n: anCap() })); return false; }
  if (b.vb) vbWeg(b); S().gold -= c; led(-c); b.vb = f.id; b.vbG = c; cache.k = ''; IC.k = ''; klick(); toast(fill(L('„{b}“ gehört jetzt zu „{f}“ ({g} G, ohne Firmen-Stufe).', '“{b}” now belongs to “{f}” ({g} G, without a company level).'), { b: bn(b), f: f.name, g: fmt(c) })); return true; }
function abkop(bid) { const b = bOf(bid); if (!b || !b.vb) return false; const g = vbWeg(b); cache.k = ''; IC.k = ''; klick(); toast(fill(L('„{b}“ gehört zu keiner Firma mehr – {g} G zurück.', '“{b}” no longer belongs to a company – {g} G back.'), { b: bn(b), g: fmt(g || 0) })); return true; }
const gleich = (a, b) => { const x = ofB(a), y = ofB(b); return !!(x && y && (x === y || (x.pa || []).some(q => q.f === y.id && S().day >= q.ab))); };   // für Verknüpfungen: „gleiche Firma“-Vorrang
const partnerOf = b => { const f = ofB(b); return f ? (f.pa || []).filter(q => S().day >= q.ab).map(q => q.f) : []; };

// ---------------------------------------------------------------- Zusammenschlüsse (immer Ja/Nein, Vorlauf, Nein kostet nichts)
function mergeStadt(a, b) { const A = fOf(a), B = fOf(b); if (!A || !B || A.own || B.own || A === B) return false; if (A.mem.length + B.mem.length > memCap(A)) { toast(fill(L('Zusammen wären es {n} Betriebe – erlaubt sind {m}.', 'Together that would be {n} businesses – the limit is {m}.'), { n: A.mem.length + B.mem.length, m: memCap(A) })); return false; }
  for (const id of B.mem) { const x = bOf(id); if (x && x.firma) join(A, x); } B.mem = []; sync(false); cache.k = ''; klick(); toast(fill(L('„{b}“ gehört jetzt zu „{a}“.', '“{b}” is now part of “{a}”.'), { a: A.name, b: B.name })); return true; }
function loesen(bid) { const b = bOf(bid), f = b && ofB(b); if (!f || f.mem.length < 2) return false; if (!f.own && stadtL().length >= CFG.stadtMax) { toast(L('Schon 3 Stadt-Firmen – erst zwei zusammenlegen.', 'Already 3 town companies – merge two first.')); return false; }
  f.mem = f.mem.filter(x => x !== bid); delete b.firma.fid; neu(b, f.own); b.firma.name = bn(b).slice(0, 28); D().l[D().l.length - 1].name = b.firma.name; cache.k = ''; return true; }
function post(o) { const it = G.post && G.post.add ? G.post.add(Object.assign({ kind: 'antrag', firma: 1 }, o)) : null; D().bd = S().day; return it; }
function stark(f) { if (!f.mem.length) return false; for (const id of f.mem) { const b = bOf(id); if (!b || (b.lv || 1) < Math.min(CFG.fusAb, lvMax(b)) || !b.firma || (b.firma.ws || 0) > 0) return false; const g = safe(() => SIM.firmaLage(b), null); if (!g || g.a < 0.9) return false; } return true; }
const verbunden = (A, B) => A.mem.some(a => { const x = bOf(a); return x && partnerB(x).some(o => B.mem.includes(o.id)); });
function choices(it) { const fin = (ok, fn) => { it.done = 1; it.read = 1; if (ok) fn(); }, A = fOf(it.fa), B = fOf(it.fb);
  if (it.fi29 === 'kauf') return kaufChoices(it, fin);
  if (!A || !B || it.done) { it.done = 1; return null; }
  if (it.fi29 === 'fusion') return [{ id: 'ok', label: L('Ja, zustimmen', 'Yes, agree'), run: () => fin(1, () => { D().ask.push({ k: 'fusion', a: A.id, b: B.id, ab: S().day + CFG.fusVor }); toast(fill(L('In {d} Tagen werden „{a}“ und „{b}“ eins.', 'In {d} days “{a}” and “{b}” become one.'), { d: CFG.fusVor, a: A.name, b: B.name })); }) },
    { id: 'nein', label: L('Nein, danke', 'No, thanks'), run: () => fin(0) }];
  if (it.fi29 === 'partner') return [{ id: 'ok', label: L('Ja, Partner werden', 'Yes, become partners'), run: () => fin(1, () => partner(A, B, CFG.partVor)) }, { id: 'nein', label: L('Nein, danke', 'No, thanks'), run: () => fin(0) }];
  return null; }
function partner(A, B, vor) { const ab = S().day + vor; A.pa = (A.pa || []).filter(x => x.f !== B.id).concat([{ f: B.id, ab }]); B.pa = (B.pa || []).filter(x => x.f !== A.id).concat([{ f: A.id, ab }]); cache.k = ''; toast(fill(L('„{a}“ und „{b}“ sind ab Tag {d} Partner.', '“{a}” and “{b}” are partners from day {d}.'), { a: A.name, b: B.name, d: ab })); }
function anfragen(fid) { const B = fOf(fid), A = stadtL()[0]; if (!B || !A) return; const d = D(); if (d.ask.some(x => x.k === 'anfr' && x.b === B.id)) return toast(L('Die Anfrage ist schon unterwegs.', 'The request is already on its way.'));
  d.ask.push({ k: 'anfr', a: (ziel && fOf(ziel) && !fOf(ziel).own ? ziel : A.id), b: B.id, ab: S().day + CFG.antwort }); klick(); toast(fill(L('Anfrage an {n} geschickt – Antwort in {d} Tagen.', 'Request sent to {n} – answer in {d} days.'), { n: pName(pOf(B.own)), d: CFG.antwort })); }
function uebernehmen(fid, zielF) { const B = fOf(fid); if (!B) return; let preis = 0; for (const id of B.mem) { const b = bOf(id); if (b) preis += safe(() => SIM.firmaBuyCost(b), 0); }
  if (S().gold < preis) return toast(fill(L('Dafür fehlen {g} G.', 'You are {g} G short.'), { g: fmt(preis - S().gold) }));
  let n = 0; for (const id of B.mem.slice()) { const b = bOf(id); if (!b) continue; if (safe(() => SIM.firmaBuy(b), false)) { n++; const z = zielF && fOf(zielF); if (b.firma && z && !z.own && room(z)) join(z, b); } } if (n) { sync(false); cache.k = ''; } return n; }
function askDay() { const d = D(), day = S().day;
  for (const it of S().post || []) if (it.fi29 && !it.done && day - it.day > CFG.briefTage) { it.done = 1; it.read = 1; if (it.fi29 === 'kauf') { const q = pOf(it.pid); if (q) q.kaufNein = day; } }   /* 32-JOB2: abgelaufener Kauf-Brief zählt wie „Später“ – sonst fragten immer dieselben zuerst und andere Pächter kamen nie dran */   // läuft still ab
  for (const x of d.ask.slice()) { if (day < x.ab) continue; d.ask.splice(d.ask.indexOf(x), 1); const A = fOf(x.a), B = fOf(x.b); if (!A || !B) continue;
    if (x.k === 'fusion') { const o = pOf(A.own), ob = pOf(B.own); if (!o || A.mem.length + B.mem.length > memCap(A)) continue; let ein = 0;
      for (const id of B.mem) { const b = bOf(id); if (b && b.firma) { ein += b.firma.ein || 0; b.firma.owner = o.id; } }
      if (ob) { ob.geld = (ob.geld || 0) + ein; o.geld = Math.max(0, (o.geld || 0) - ein); }   // fair: Einlage wird ausgezahlt
      sync(false); cache.k = ''; news(fillB('„{b}“ gehört jetzt zu „{a}“ von {n}.', '“{b}” now belongs to “{a}” of {n}.', { a: A.name, b: B.name, n: o.first })); }
    if (x.k === 'anfr') { const o = pOf(B.own); if (!o) continue; const ok = verbunden(A, B) || B.mem.every(id => { const b = bOf(id); return b && b.firma && !(b.firma.ws > 0); });
      post({ kind: 'info', firma: 0, who: pName(o), pid: o.id, title: ok ? fill(L('{n}: Ja zur Partnerschaft', '{n}: yes to the partnership'), { n: o.first }) : fill(L('{n}: lieber nicht', '{n}: rather not'), { n: o.first }),
        lines: [ok ? fill(L('„{b}“ und „{a}“ – das passt. Ab Tag {d} arbeiten wir zusammen.', '“{b}” and “{a}” – that fits. From day {d} we work together.'), { a: A.name, b: B.name, d: day + CFG.partVor }) : fill(L('Gerade läuft bei „{b}“ nicht alles rund. Frag mich später noch einmal.', 'Things are not running smoothly at “{b}” right now. Ask me again later.'), { b: B.name })] });
      if (ok) partner(A, B, CFG.partVor); } }
  if (day - (d.ad != null ? d.ad : -99) < CFG.takt || day - (d.bd || -99) < 7 || (S().post || []).some(it => it.fi29 && !it.done)) return;
  const bew = d.l.filter(f => f.own && pOf(f.own));
  // NPC-Firmen schließen sich zusammen, wenn eine sehr gut läuft (alle Mitglieder Stufe 4, ≥ 90 %)
  for (const A of bew) { if (!stark(A)) continue; const B = bew.find(x => x !== A && !stark(x) && A.mem.length + x.mem.length <= memCap(A) && verbunden(A, x)) || bew.find(x => x !== A && !stark(x) && A.mem.length + x.mem.length <= memCap(A));
    if (!B) continue; const o = pOf(A.own), ob = pOf(B.own); d.ad = day;
    post({ bau: A.mem[0], fi29: 'fusion', fa: A.id, fb: B.id, who: pName(o), pid: o.id, title: fill(L('„{a}“ und „{b}“ wollen zusammengehen', '“{a}” and “{b}” want to join forces'), { a: A.name, b: B.name }),
      lines: [fill(L('„{a}“ läuft sehr gut. {m} möchte „{b}“ übernehmen und bekommt seine Einlage ausgezahlt.', '“{a}” is doing very well. {m} would like to take over “{b}” and gets the stake paid out.'), { a: A.name, b: B.name, m: ob ? ob.first : '' }), fill(L('Stimmst du zu, sind sie in {d} Tagen eine Firma. Nein ändert nichts.', 'If you agree, they become one company in {d} days. No changes nothing.'), { d: CFG.fusVor })] }); return; }
  // NPC fragt eine Stadt-Firma nach Partnerschaft (nur wenn die Kette sie verbindet)
  for (const B of bew) { const A = stadtL().find(x => verbunden(x, B) && !(x.pa || []).some(q => q.f === B.id)); if (!A) continue; const o = pOf(B.own); d.ad = day;
    post({ bau: B.mem[0], fi29: 'partner', fa: A.id, fb: B.id, who: pName(o), pid: o.id, title: fill(L('{n} schlägt eine Partnerschaft vor', '{n} proposes a partnership'), { n: o.first }),
      lines: [fill(L('„{b}“ und deine Firma „{a}“ liefern sich schon zu. Als Partner bekommen wir zuerst die freien Plätze.', '“{b}” and your company “{a}” already supply each other. As partners we get first pick of free slots.'), { a: A.name, b: B.name }), fill(L('Gilt ab {d} Tagen nach dem Ja. Nein ist kein Problem.', 'Starts {d} days after a yes. No is no problem.'), { d: CFG.partVor })] }); return; } }

// ---------------------------------------------------------------- Pächter kauft das Gebäude (LW.kaufBereit: Siegel „Läuft rund“ + „Der Kaufpreis“)
// b.eigen = p.id bei b.betrieb 'pacht' = eigener Laden (sim.js: Stadt bekommt nur Gewerbesteuer statt Pacht, kein „Pacht kündigen“, Firma unverkäuflich)
const KAUF = { takt: 6, nein: 20, still: 20, offen: 2 };   // [S] · 32-JOB2: still = unbeantworteter Brief erledigt sich nach 20 Tagen (wie „Später“, Person fragt nach `nein` Tagen wieder), offen = höchstens 2 gleichzeitig
function kaufDay() { const d = D(), s = S(), LW = window.LW; if (!LW || !LW.kaufBereit || s.day - (d.kd != null ? d.kd : -99) < KAUF.takt) return;
  const auf = (s.post || []).filter(it => it.fi29 === 'kauf' && !it.done); for (const it of auf) if (s.day - (it.day != null ? it.day : s.day) > KAUF.still) { it.done = 1; it.still = 1; const q = pOf(it.pid); if (q) q.kaufNein = s.day; }   /* 32-JOB2: ein liegengelassener Brief blockierte früher alle anderen Kauf-Briefe für immer */
  const offen = (s.post || []).filter(it => it.fi29 === 'kauf' && !it.done); if (offen.length >= KAUF.offen) return;
  for (const p of s.people.filter(q => q.pacht).sort((a, c) => (a.kaufF != null ? a.kaufF : -1e9) - (c.kaufF != null ? c.kaufF : -1e9))) /* 32-JOB2: wer am längsten nicht gefragt hat, kommt zuerst dran */ { if (!p.pacht || p.main || (p.kaufNein != null && s.day - p.kaufNein < KAUF.nein) || offen.some(it => it.pid === p.id)) continue; const k = safe(() => LW.kaufBereit(p), null); if (!k || !k.b || k.b.eigen) continue;
    d.kd = s.day; p.kaufF = s.day; const o = { n: pName(p), b: bn(k.b), g: fmt(k.preis) };
    post({ bau: k.b.id, fi29: 'kauf', pid: p.id, preis: k.preis, who: pName(p), title: fill(L('{n} möchte „{b}“ der Stadt abkaufen – {g} G', '{n} would like to buy “{b}” from the town – {g} G'), o),
      lines: [fill(L('„{b}“ läuft rund, und das Geld ist gespart: {g} G für das Gebäude, bar auf den Tisch.', '“{b}” runs smoothly and the money is saved: {g} G for the building, cash on the table.'), o), L('Danach gehört es mir. Die Pacht fällt weg, die Stadt bekommt Gewerbesteuer. Nein ist in Ordnung – dann frage ich in ein paar Wochen wieder.', 'After that it is mine. The lease ends, the town gets business tax. No is fine – then I will ask again in a few weeks.')] });
    safe(() => SIM.bubble(p, 'idee', true)); return; } }
function kaufChoices(it, fin) { const p = pOf(it.pid), b = bOf(it.bau); if (!p || !b || b.eigen || p.pacht !== b.id) { it.done = 1; return null; }
  return [{ id: 'ok', label: fill(L('Ja, verkaufen ({g} G)', 'Yes, sell ({g} G)'), { g: fmt(it.preis) }), run: () => fin(1, () => {
      if ((p.geld || 0) < it.preis) { toast(fill(L('{n} fehlen noch {g} G – sie fragt später wieder.', '{n} is still {g} G short – will ask again later.'), { n: p.first, g: fmt(it.preis - (p.geld || 0)) })); return; }
      p.geld -= it.preis; S().gold += it.preis; safe(() => G.S.ledger && G.S.ledger.today && (G.S.ledger.today.s_l_verkauf = (G.S.ledger.today.s_l_verkauf || 0) + it.preis));
      b.eigen = p.id; b.betrieb = 'pacht'; b.paechter = p.id; safe(() => window.GED && GED.tat(p, 'pa', { t: b.t }));   /* 30-STIMME: Kauf-Brief Ja = große Tat */ p.mood = Math.min(10, (p.mood || 0) + 3); p.glow = 3; safe(() => SIM.bubble(p, 'herz', true));
      safe(() => window.LW && LW.pruefe && LW.pruefe(p)); safe(() => window.SND && SND.play('geld')); cache.k = '';
      toast(fill(L('„{b}“ gehört jetzt {n}. Im Grundbuch steht ein neuer Name.', '“{b}” now belongs to {n}. A new name in the land register.'), { b: bn(b), n: p.first }));
      news(fillB('{n} hat „{b}“ gekauft – ihr eigener Laden.', '{n} has bought “{b}” – a shop of their own.', { n: pName(p), b: bn(b) })); }) },
    { id: 'nein', label: L('Nein, die Stadt behält es', 'No, the town keeps it'), run: () => fin(1, () => { p.kaufNein = S().day; }) }]; }

// ---------------------------------------------------------------- Earl-Fehler: Rentner und Betriebe
function erbeJung(from, to, bid) { const pool = []; const add = id => { const p = pOf(id); if (p && !p.main && p.age >= 18 && p.age < 63 && !p.pacht && !pool.includes(p)) pool.push(p); };
  for (const q of [from, to]) if (q && q.fam) { add(q.fam.pa); for (const k of q.fam.ki || []) add(k); }
  pool.sort((a, c) => (c.job === bid ? 1 : 0) - (a.job === bid ? 1 : 0) || a.id - c.id); return pool[0] || null; }
const rentAufT = (p, name) => (p.fam && p.fam.wk) || p.rentAuf ? fill(L('arbeitet noch trotz Rente: {b}', 'still working despite retirement: {b}'), { b: name }) : fill(L('in Rente (zuletzt {b})', 'retired (last at {b})'), { b: name });
function rentDay(mig) { const s = S(); let n = 0;
  for (const p of s.people) { if (p.main || p.key || p.role !== 'rentner' || !p.job) { if (p.rentAuf && p.role !== 'rentner') delete p.rentAuf; continue; }
    if (p.fam && p.fam.wk && p.age < 68) { p.rentAuf = 1; continue; }   // macht bewusst weiter (familie.js wk) – nur Anzeige
    const b = bOf(p.job); n++;
    if (b && p.pacht === b.id && b.paechter === p.id) { const h = erbeJung(p, p, b.id);
      if (h) { if (h.job && h.job !== b.id) { const o = bOf(h.job); if (o && o.staff > 0) o.staff--; } else if (h.job === b.id && b.staff > 0) b.staff--; h.job = b.id; h.pacht = b.id; b.paechter = h.id; p.pacht = 0; p.job = 0; }
      else { if (b.staff > 0) b.staff--; b.betrieb = 'leer'; b.paechter = 0; delete b.schild; p.pacht = 0; p.job = 0; } }
    else { if (b && b.staff > 0) b.staff--; p.job = 0; p.pacht = 0; }
    safe(() => PEOPLE.init(p)); }
  if (n) { safe(() => SIM.pDirty()); safe(() => SIM.hire()); if (!mig) cache.k = ''; } return n; }

// ---------------------------------------------------------------- Brauerei macht auch Saft/Limo (Entscheidung 2) – greift, sobald es die Brauerei gibt
const WAREN = { brauerei: ['bier', 'saft', 'limo'] };
function brauerei() { /* 32-NEU: Saft/Limo läuft über Obst → Brauerei (Zusatz-Ware in verknuepfung.js); eine eigene Ware „saft“ vom Obstgarten würde dessen Obst-Absatz überschreiben */ }

// ---------------------------------------------------------------- Ansicht: Reiter „Firmen“ (Liste → Firmenkarte → Auswahl)
let host = null, ansicht = { k: 'liste' }, cb = null;
function css() { /* 31-BUG: lange Namen (Karte, Liste, Partner) brechen um statt abgeschnitten zu werden */ css32(); if (document.getElementById('fi29-css')) return; const s = document.createElement('style'); s.id = 'fi29-css';
  s.textContent = '#sheet .t-fi29{display:flex;flex-direction:column;min-height:0;flex:1 1 auto}#sheet .fi29in{display:flex;flex-direction:column;min-height:0;flex:1 1 auto;gap:6px}#sheet .fi-k{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center}#sheet .fi-k b{font-weight:400;font-size:17px}#sheet .fi-k small{opacity:.85;font-size:13px}'
  + '#sheet .fi-bt{display:flex;flex-wrap:wrap;gap:6px}#sheet .fi-bt button{min-height:44px;padding:2px 12px;font-size:15px;flex:1 1 auto}#sheet .fi-bt button[disabled]{opacity:.5}'
  + '#sheet .fi-l{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;border-top:2px solid rgba(74,42,18,.3)}'
  + '#sheet .fi-r{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:8px;align-items:center;min-height:56px;box-sizing:border-box;padding:4px 4px;border-bottom:1px solid rgba(74,42,18,.18);cursor:pointer}#sheet .fi-r:active{background:rgba(255,224,122,.5)}'
  + '#sheet .fi-r img,#sheet .fi-lg{width:32px;height:32px;image-rendering:pixelated}#sheet .fi-r b{display:block;font-weight:400;font-size:16px;line-height:1.15;overflow-wrap:anywhere}#sheet .fi-r small{display:block;font-size:12px;opacity:.85;overflow-wrap:anywhere}#sheet .fi-r em{font-style:normal;font-size:15px;text-align:right;white-space:nowrap}#sheet .fi-r em.m{color:#b0362a}#sheet .fi-r em small{text-align:right}'
  + '#sheet .fi-r.no{opacity:.6;cursor:default}#sheet .fi-pl{display:grid;grid-template-columns:62px minmax(0,1fr);gap:4px 6px;align-items:center;padding:6px 0}#sheet .fi-pl>span{font-size:11px;letter-spacing:.5px;opacity:.75;text-transform:uppercase}'
  + '#sheet .fi-rw{display:flex;gap:6px;flex-wrap:nowrap;min-width:0}#sheet .fi-x{position:relative;flex:0 1 112px;width:112px;min-width:0;min-height:56px;box-sizing:border-box;border:2px solid #6b4a24;border-radius:6px;background:#fff3d0;padding:2px 3px 2px 27px;display:flex;flex-direction:column;justify-content:center;cursor:pointer;min-width:0}'
  + '#sheet .fi-x.g{border-color:#c89a1e;background:#fff0b0}#sheet .fi-x.y{border:2px dashed #c8503c;background:#fff6e6}#sheet .fi-x i{position:absolute;left:2px;top:14px;width:24px;height:24px;background-size:contain;background-repeat:no-repeat;background-position:center;image-rendering:pixelated}'
  + '#sheet .fi-x b{font-weight:400;font-size:11px;line-height:1.1;overflow-wrap:anywhere;hyphens:auto}#sheet .fi-x u{text-decoration:none;font-size:11px;background:#5a3a1a;color:#fff6da;border-radius:8px;padding:0 5px;align-self:flex-start;white-space:nowrap}'
  + '#sheet .fi-ch{display:flex;flex-wrap:wrap;gap:4px}#sheet .fi-ch span{font-size:12px;border:1px solid rgba(74,42,18,.45);border-radius:10px;padding:1px 8px;background:rgba(255,255,255,.4);overflow-wrap:anywhere;max-width:100%;box-sizing:border-box}#sheet .fi-ch span.p{border-style:dashed;color:#2f5f8a}'
  + '#sheet .fi-pp{display:inline-flex;align-items:center;gap:4px;min-height:32px;padding:1px 8px;margin:0 1px;font:inherit;vertical-align:middle;text-decoration:underline dotted}#sheet .fi-pp img{width:13px;height:13px;image-rendering:pixelated}'   /* 32-PORTRAIT */
  + '#sheet .fi-mn{display:flex;gap:6px;flex-wrap:wrap;padding:4px;border:2px solid #6b4a24;border-radius:6px;background:#fff6da}#sheet .fi-mn button{min-height:40px;flex:1 1 auto}#sheet .fi-h{font-size:13px;opacity:.85;margin:0}'
  + '@media (orientation:landscape) and (max-height:520px){#sheet .fi29in.fi-kv{display:grid;grid-template-columns:230px minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);gap:6px 10px}#sheet .fi29in.fi-kv .fi-kp{grid-column:1;grid-row:1/3;overflow-y:auto}#sheet .fi29in.fi-kv .fi-l{grid-column:2;grid-row:1/3;border-top:0}#sheet .fi-bt button{min-height:40px}}';
  document.head.appendChild(s); }
// 32-FIRMA: Firmen-Menü (4 Reiter, Abschnitte, Namens-/Zeichen-Wahl, Ideen) – Rahmen wie „Läden & Betriebe“ (klad, lad-tabs)
function css32() { if (document.getElementById('fi32-css')) return; const s = document.createElement('style'); s.id = 'fi32-css';
  s.textContent = '#sheet .fi-tabs{grid-template-columns:repeat(4,minmax(0,1fr))}#sheet .fi-tabs b{font-weight:400;font-size:12px;background:#5a3a1a;color:#fff6da;border-radius:8px;padding:0 5px;vertical-align:1px}'
  + '#sheet .fi-sh{display:flex;align-items:center;gap:6px;margin:10px 0 2px;padding:0 2px;font-size:15px;font-weight:400;line-height:1.15}#sheet .fi-sh[data-fid]{cursor:pointer}#sheet .fi-sh img{width:20px;height:20px;image-rendering:pixelated;flex:none}#sheet .fi-sh span{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}#sheet .fi-sh small{font-size:12px;opacity:.8;white-space:nowrap}#sheet .fi-l>.fi-sh:first-child{margin-top:4px}'
  + '#sheet .fi-r small.w{color:#9a3a20;opacity:1}#sheet .fi-r.on{background:rgba(255,224,122,.45)}#sheet .fi-x.on{box-shadow:0 0 0 2px #c89a1e}#sheet .fi-l>.fi-mn{margin:2px 0 6px}#sheet .fi-mn .fi-h{flex:1 1 100%}'
  + '#sheet .fi-in{display:block;width:100%;box-sizing:border-box;min-height:44px;font:inherit;font-size:17px;padding:4px 10px;margin:6px 0 2px;border:2px solid #6b4a24;border-radius:6px;background:#fffaf0;color:#3a2410}'
  + '#sheet .fi-lgw{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;margin:2px 0 6px}#sheet .fi-lgw button{min-height:44px;padding:0;display:flex;align-items:center;justify-content:center;box-shadow:none}#sheet .fi-lgw button.on{background:linear-gradient(#ffe9a8,#f3cf74);border-color:#7a4a10}#sheet .fi-lgw img{width:32px;height:32px;image-rendering:pixelated}'
  + '#sheet .fi-id{border:2px solid #6b4a24;border-radius:6px;background:#fff6da;padding:6px 8px;margin:6px 0;display:flex;flex-direction:column;gap:6px}#sheet .fi-id p{margin:0;font-size:14px;line-height:1.25}#sheet .fi-id>button{min-height:44px;align-self:flex-start;padding:2px 12px;font-size:15px;max-width:100%;white-space:normal}'
  + '#sheet .fi-ch span.a{cursor:pointer;background:#fff3d0}#sheet .fi-ch span.a.on{box-shadow:0 0 0 2px #c89a1e}#sheet .fi-ch span.n{border-style:dashed;color:#6b4a24}#sheet .fi-r.zg{grid-template-columns:40px minmax(0,1fr) auto 40px}#sheet .fi-zg{width:40px;height:40px;min-height:40px;padding:0;display:flex;align-items:center;justify-content:center;box-shadow:none}#sheet .fi-zg img{width:24px;height:24px;image-rendering:pixelated}#sheet .fi-vt{border-bottom:1px solid rgba(74,42,18,.35);padding-bottom:2px;font-size:14px;opacity:.95}#sheet .fi-on{opacity:.55;border:2px dashed rgba(74,42,18,.4);border-radius:6px;margin-top:8px}#sheet .fi-ic{width:16px;height:16px;image-rendering:pixelated;vertical-align:-2px}#sheet .fi-bt button.pri{flex:1 1 auto}'
  + '@media (orientation:landscape) and (max-height:520px){#sheet .fi-tabs button{min-height:36px}#sheet .fi-lgw{grid-template-columns:repeat(12,minmax(0,1fr))}#sheet .fi-lgw button{min-height:40px}#sheet .fi-lgw img{width:24px;height:24px}}';
  s.textContent += '#sheet.kfi32{--fz:var(--fzg, 1)}'   /* 32-FIRMA: Grundgrößen wie die Gebäudekarte (Zeilen 16–17 px), „Größere Schrift“ aus dem Hauptmenü ×1,18 */
    + '#sheet.kfi32 .lad-tabs button{font-size:calc(16px * var(--fz));min-height:calc(44px * var(--fz))}#sheet.kfi32 .fi-tabs b{font-size:calc(13px * var(--fz))}'
    + '#sheet .fi-kz{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:2px 0 4px}#sheet .fi-kz span{display:flex;flex-direction:column;align-items:center;background:#fff6da;border:2px solid #d8b878;border-radius:6px;padding:3px 2px;min-width:0}#sheet .fi-kz b{font-size:calc(20px * var(--fz));line-height:1.1}#sheet .fi-kz small{font-size:calc(14px * var(--fz));line-height:1.15;white-space:nowrap}@media(max-height:460px){#sheet .fi-kz{grid-template-columns:repeat(6,1fr)}}#sheet.kfi32 .fi-h{font-size:calc(16px * var(--fz));line-height:1.3}#sheet.kfi32 .fi-k b{font-size:calc(20px * var(--fz))}#sheet.kfi32 .fi-k small{font-size:calc(15px * var(--fz))}#sheet.kfi32 .fi-lg{width:40px;height:40px}'
    + '#sheet.kfi32 .fi-r{min-height:calc(58px * var(--fz))}#sheet.kfi32 .fi-r b{font-size:calc(17px * var(--fz))}#sheet.kfi32 .fi-r small{font-size:calc(14px * var(--fz))}#sheet.kfi32 .fi-r em{font-size:calc(16px * var(--fz))}#sheet.kfi32 .fi-r img{width:36px;height:36px}'
    + '#sheet.kfi32 .fi-sh{font-size:calc(16px * var(--fz))}#sheet.kfi32 .fi-sh small{font-size:calc(13px * var(--fz))}#sheet.kfi32 .fi-id p{font-size:calc(16px * var(--fz))}#sheet.kfi32 .fi-in{font-size:calc(18px * var(--fz))}'
    + '#sheet.kfi32 .fi-bt button{flex:0 1 auto;font-size:calc(16px * var(--fz));min-height:calc(44px * var(--fz));padding:2px 14px}#sheet.kfi32 .fi-bt button[data-fa="zur"]{min-height:40px;padding:2px 12px}#sheet.kfi32 .fi-mn button{font-size:calc(15px * var(--fz))}'
    + '#sheet.kfi32 .fi-pl{grid-template-columns:calc(78px * var(--fz)) minmax(0,1fr);gap:6px 8px}#sheet.kfi32 .fi-pl>span{font-size:calc(13px * var(--fz))}#sheet.kfi32 .fi-ch span{font-size:calc(15px * var(--fz));padding:2px 10px}'
    + '#sheet.kfi32 .fi-x{flex:0 1 150px;width:150px;min-height:calc(64px * var(--fz));padding-left:38px}#sheet.kfi32 .fi-x i{width:32px;height:32px;top:calc(50% - 16px)}#sheet.kfi32 .fi-x b{font-size:calc(14px * var(--fz))}#sheet.kfi32 .fi-x u{font-size:calc(13px * var(--fz))}'
    + '@media (min-width:900px) and (min-height:600px){#sheet.kfi32 .fi-x{flex-basis:200px;width:200px;min-height:calc(76px * var(--fz));padding-left:48px}#sheet.kfi32 .fi-x i{width:40px;height:40px;top:calc(50% - 20px)}#sheet.kfi32 .fi-x b{font-size:calc(16px * var(--fz))}}'
    + '@media (orientation:portrait){#sheet.kfi32 .fi-kp{flex:none;max-height:44vh;overflow-y:auto;overscroll-behavior:contain}}'   /* kleines Handy + große Schrift: Kopf scrollt selbst, Liste bleibt sichtbar */
    + '@media (orientation:landscape) and (max-height:520px){#sheet.kfi32{--fz:calc(.9 * var(--fzg, 1))}#sheet.kfi32 .fi-x{flex-basis:120px;width:120px}}'
    + '#fn-back{position:fixed;inset:0;z-index:118;background:rgba(20,12,4,.45)}#fn-card{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:119;width:min(92vw,380px);box-sizing:border-box;padding:12px 14px;border:3px solid #8a5228;border-radius:10px;background:#f7e8c8;color:#3a2410;box-shadow:0 6px 0 rgba(0,0,0,.3);display:flex;flex-direction:column;gap:8px;font-size:16px}'
    + '#fn-card h3{margin:0;font-size:19px;font-weight:400;display:flex;align-items:center;gap:8px}#fn-card h3 img{width:20px;height:20px;image-rendering:pixelated}#fn-card input{min-height:44px;font:inherit;font-size:18px;padding:4px 10px;border:2px solid #6b4a24;border-radius:6px;background:#fffaf0;color:#3a2410}#fn-card small{font-size:13px;opacity:.8}#fn-card .r{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}#fn-card .r button{min-height:44px;padding:2px 14px;font-size:16px}';
  document.head.appendChild(s); }
const thumb = tp => safe(() => ui._bm.thumb(tp), '');
const anzB = I => I.own ? Math.max(I.mem.length, safe(() => SIM.betriebeVon(pOf(I.own)).length, 0)) : I.mem.length;   /* 55: alle Betriebe des Besitzers, auch die ohne Firmen-Stufe */
function zeile(I) { const sub = [I.inhaber, fill(L('{n}/{m} Betriebe', '{n}/{m} businesses'), { n: anzB(I), m: Math.max(I.cap, anzB(I)) }), fill(L('Stufe {s}/3', 'Level {s}/3'), { s: I.stufe })].join(' · ');
  return '<div class="fi-r" role="button" tabindex="0" data-fid="' + I.id + '"><img src="' + I.logo + '" alt=""><span><b>' + esc(I.name) + '</b><small>' + esc(sub) + '</small></span><em class="' + (I.erg <= -0.5 ? 'm' : '') + '">' + esc(sg(I.erg)) + '<small>' + esc(L('G/Tag', 'G/day')) + '</small></em></div>'; }
function kandidaten(fid) { const f = fid && fOf(fid), out = []; for (const b of S().b) { if (!safe(() => SIM.FIRMA[b.t], null) || b.closed || b.betrieb !== 'stadt' || b.firma) continue; const K = safe(() => SIM.firmaKann(b), { ok: false, t: '' }), Lc = safe(() => SIM.firmaL(b, 0), null);
    let ok = K.ok && !!Lc, t = K.t || ''; if (ok && f && !room(f)) { ok = false; t = L('Firma ist voll', 'company is full'); } out.push({ b, ok, t, cost: Lc ? Lc.cost : 0 }); }
  return out.sort((a, c) => (c.ok ? 1 : 0) - (a.ok ? 1 : 0) || (c.b.lv || 1) - (a.b.lv || 1)); }
// ---------------------------------------------------------------- 32-FIRMA: Firmen-Menü (eigenes Symbol oben links neben Brief und Tasche)
// Gründen nur noch hier (nicht mehr auf der Laden-Karte). Reiter: Betriebe (alle eigenen Stadtgebäude) · Firmen (eigene) · Andere (Bewohner-Firmen,
// später Partnerstädte) · Ideen (Vorschläge). Herausnehmen/Auflösen ohne Strafe: der Einsatz (alle bezahlten Firmen-Stufen) kommt zurück, keine Wartezeit.
// Symbol gesperrt, bis eine Firma möglich ist (Kapitel 2 + ein Betrieb auf Stufe 2) – dann einmal Brief von Rosie. Alte Firmen: sofort offen.
const ab2 = () => { const s = S(), fl = (s && s.flags) || {}; return !(window.DEMO && DEMO.on) && ((+fl.kapitel || 1) >= 2 || !!fl.free || !window.STORY); };
const need1 = b => (G.BDEF[b.t] && G.BDEF[b.t].lvs ? Math.min(2, G.BDEF[b.t].lvs.length + 1) : 1);
const istF = b => !!safe(() => SIM.FIRMA[b.t], null);
const pn = () => safe(() => (window.player && player() || {}).name, '') || '';
const led = g => safe(() => { const T = S().ledger.today; T.s_l_bau = (T.s_l_bau || 0) + g; });
let frT = 0, frV = null;
function frei() { const d = D(); if (!d) return { ok: false, t: '' }; if (d.frei || window.KREATIV && KREATIV.an /* 51 */) return { ok: true };
  const now = performance.now(); if (frV && now - frT < 1500) return frV; frT = now; if (!d.mig) migrate();
  const alt = stadtL().length > 0, ok = alt || (ab2() && (d.l.length > 0 || S().b.some(b => istF(b) && !b.closed && b.betrieb === 'stadt' && (b.lv || 1) >= need1(b))));
  if (ok) { d.frei = 1; frV = null; if (!alt) { d.frNeu = 1; const n = pn(); if (!d.f32a)   /* nach dem Neuanfang genügt Rosies Brief „Neuer Anfang“ */
      safe(() => G.post && G.post.add && G.post.add({ kind: 'info', who: 'Rosie Crane', key: 'rosi', title: L('Zeit für ein eigenes Firmenschild', 'Time for a company sign of your own'),
        lines: [(n ? n + ', o' : 'O') + L('ben links neben Brief und Tasche hängt jetzt dein Firmenschild. Dort gründest du Firmen und siehst alle deine Betriebe auf einen Blick.', 'n the top left, next to the letter and the bag, hangs your company sign now. That is where you found companies and see all your businesses at a glance.'),
          L('Kein Muss – deine Läden laufen ohne Firma genauso weiter.', 'No pressure – your shops run just the same without one.')] })); }
    return { ok: true }; }
  return (frV = { ok: false, t: !ab2() ? L('Firmen gibt es ab Kapitel 2.', 'Companies arrive in chapter 2.') : L('Eine Firma kannst du gründen, sobald ein Betrieb, den die Stadt selbst führt, Stufe 2 hat.', 'You can found a company once a business the town runs itself reaches level 2.') }); }
// Einsatz = alle bezahlten Firmen-Stufen (wie sim.js firmaEin) · Herausnehmen ohne Strafe (keine 20-Tage-Sperre)
function einsatz(b) { let c = 0; for (let i = 0; i < (b.firma ? b.firma.lv || 1 : 0); i++) c += (safe(() => SIM.firmaL(b, i), null) || { cost: 0 }).cost; return c; }
function rausB(b) { if (!b || !b.firma || ownId(b)) return 0; const g = einsatz(b); S().gold += g; led(g); delete b.firma; delete b.firmaAus; b.fi32aus = 1; return g; }
function raus(bid) { const b = bOf(bid), f = b && ofB(b); if (!f || f.own) return false; const g = rausB(b); sync(false); cache.k = ''; IC.k = ''; klick();
  toast(fill(L('„{b}“ gehört zu keiner Firma mehr – {g} G zurück in die Kasse.', '“{b}” no longer belongs to a company – {g} G back in the town fund.'), { b: bn(b), g: fmt(g) })); return true; }
function aufloesen(fid) { const f = fOf(fid); if (!f || f.own) return false; const n = f.name; let g = 0; for (const id of f.mem.slice()) g += rausB(bOf(id)); f.mem = []; sync(false); cache.k = ''; IC.k = ''; klick();
  toast(fill(L('„{f}“ ist aufgelöst. Die Betriebe laufen weiter, {g} G kommen zurück in die Kasse.', '“{f}” is dissolved. The businesses carry on, {g} G go back into the town fund.'), { f: n, g: fmt(g) })); return true; }

// Symbol: gezeichnetes Firmenschild (Balken, zwei Ketten, Schild mit Haus), gesperrt grau mit Schloss · 16×16, einmal je Sitzung
const SCH = ['................', '.KKKKKKKKKKKKKK.', '.KWWWWWWWWWWWWK.', '.KKKKKKKKKKKKKK.', '...c........c...', '...c........c...', '.KKKKKKKKKKKKKK.', '.KPPPPPPPPPPPPK.',
  '.KPPPPPRPPPPPPK.', '.KPPPPRRRPPPPPK.', '.KPPPRRRRRPPPPK.', '.KPPPPwdwPPPPPK.', '.KPPPPwdwPPPPPK.', '.KPPPPPPPPPPPPK.', '.KKKKKKKKKKKKKK.', '................'];
const SCHL = ['..kkkk.', '.k....k', '.k....k', 'kYYYYYk', 'kYyyyYk', 'kYykyYk', 'kYykyYk', 'kYYYYYk', '.kkkkk.'];
const icC = {};
function icon(lock) { const k = lock ? 1 : 0; if (icC[k]) return icC[k]; const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d');
  const pal = lock ? { K: '#2a2420', W: '#7a7068', c: '#8a8a90', P: '#b8b0a0', R: '#8a8078', w: '#d8d2c8', d: '#5a544c' } : { K: '#3a2410', W: '#c08040', c: '#a8a8b0', P: '#f6e2a8', R: '#c0392b', w: '#fff6da', d: '#6b4a24' };
  SCH.forEach((r, j) => { for (let i = 0; i < 16; i++) { const ch = r[i]; if (ch === '.') continue; x.fillStyle = pal[ch]; x.fillRect(i, j, 1, 1); } });
  if (lock) { const lp = { k: '#1a120c', Y: '#e0a830', y: '#ffd860' }; SCHL.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const ch = r[i]; if (ch === '.') continue; x.fillStyle = lp[ch]; x.fillRect(9 + i, 7 + j, 1, 1); } }); }
  try { return (icC[k] = c.toDataURL()); } catch (e) { return (icC[k] = ''); } }
function hud() { const d = D(); if (!d || !S().b) return null; const F = frei(); if (!F.ok) return { lock: 1, t: F.t, src: icon(1), n: 0 };
  const f0 = stadtL()[0]; return { lock: 0, t: L('Firmen', 'Companies'), src: f0 ? logo(f0.logo) : icon(0), n: ideen().length, neu: d.frNeu ? 1 : 0 }; }

// ---------------------------------------------------------------- Ideen (höchstens 5, je ein Knopf, kein Bonus fürs Folgen, kein Abzug fürs Ignorieren)
let IC = { k: '', v: [] };
const kost = b => (safe(() => SIM.firmaL(b, 0), null) || { cost: 0 }).cost;
const kannF = b => safe(() => SIM.firmaKann(b), { ok: false, t: '' }) || { ok: false, t: '' };
function ideen() { const d = D(); if (!d || !d.frei) return []; const s = S(), k = s.day + ':' + s.b.length + ':' + d.l.map(f => f.id + '.' + f.mem.length).join(',');
  if (IC.k === k) return IC.v; IC.k = k; const out = [], own = stadtL();
  // 1) Feld teilen: zwei Höfe in Reichweite, Feld liegt teils brach – geht nur in derselben Firma
  const c = window.HOFFELD ? safe(() => HOFFELD.rechne(), null) : null, seen = new Set();
  if (c && c.z) for (const id in c.z) { const z = c.z[id], fr = c.frei && c.frei[id]; if (!z || !z.length || !(fr > 0)) continue;
    const hs = z.map(q => bOf(q[0])).filter(Boolean), h = hs[0]; if (!h) continue;
    for (const q of (c.cand && c.cand[id]) || []) { const o = q.b; if (!o || o.t !== 'hof' || hs.includes(o)) continue; const key = Math.min(h.id, o.id) + '-' + Math.max(h.id, o.id); if (seen.has(key)) continue; seen.add(key);
      const fh = ofB(h), fo = ofB(o); let A = null;
      if (fh && !fh.own && anOk(o) && anRoom(fh)) A = { fid: fh.id, bids: [o.id] }; else if (fo && !fo.own && anOk(h) && anRoom(fo)) A = { fid: fo.id, bids: [h.id] };
      else if (!fh && !fo && anOk(h) && anOk(o)) { const t = own.find(x => anL(x).length + 2 <= anCap()); if (t) A = { fid: t.id, bids: [h.id, o.id] }; }
      if (!A && (fh || fo || !anOk(h) || !anOk(o))) continue;   // verschiedene Firmen / verpachtet: dafür gibt es „Zusammenlegen“ bzw. Partnerschaft
      const wer = bn(h) === bn(o) ? L('Zwei Höfe', 'Two farms') : fill(L('„{a}“ und „{b}“', '“{a}” and “{b}”'), { a: bn(h), b: bn(o) }), fA = A && fOf(A.fid);
      out.push({ t: fill(L('{w} könnten ein Feld gemeinsam bestellen – {n} Felder liegen brach. Dafür gehören beide zur selben Firma.', '{w} could work a field together – {n} tiles lie fallow. For that both need to belong to the same company.'), { w: wer, n: fr }),
        bt: A ? (A.bids.length > 1 ? fill(L('Beide an „{f}“ anschließen · {g} G', 'Link both to “{f}” · {g} G'), { f: fA.name, g: fmt(A.bids.reduce((a, id) => a + anKost(bOf(id)), 0)) }) : fill(L('„{b}“ an „{f}“ anschließen · {g} G', 'Link “{b}” to “{f}” · {g} G'), { b: bn(bOf(A.bids[0])), f: fA.name, g: fmt(anKost(bOf(A.bids[0]))) })) : L('Firma gründen', 'Found a company'),
        a: A ? 'an' : 'gruend', fid: A ? A.fid : 0, bids: A ? A.bids : [], bid: h.id }); } }
  // 2) Erste Firma
  if (!own.length && !out.some(x => x.a === 'gruend') && s.b.some(b => istF(b) && b.betrieb === 'stadt' && !b.firma && kannF(b).ok)) out.push({ t: L('Ein Betrieb ist bereit für eine Firma. Eine Firma verdient mit, wenn er gut läuft – und trägt das Risiko, wenn nicht.', 'A business is ready to become a company. A company earns more when things go well – and carries the risk when they don’t.'), bt: L('Firma gründen', 'Found a company'), a: 'gruend', fid: 0, bid: 0 });
  // 3) Ketten-Partner in die Firma holen
  for (const f of own) { if (!room(f)) continue; const ms = f.mem.map(bOf).filter(Boolean); let hit = null;
    for (const b of s.b) { if (b.firma || b.closed || b.betrieb !== 'stadt' || !istF(b) || !kannF(b).ok) continue; const m = ms.find(x => partnerB(x).includes(b)); if (m) { hit = [b, m]; break; } }
    if (hit) out.push({ t: fill(L('„{b}“ arbeitet schon mit „{m}“ zusammen. In derselben Firma bekommt es zuerst einen Lieferplatz.', '“{b}” already works with “{m}”. In the same company it gets first pick of delivery slots.'), { b: bn(hit[0]), m: bn(hit[1]) }),
      bt: fill(L('In „{f}“ aufnehmen · {g} G', 'Add to “{f}” · {g} G'), { f: f.name, g: fmt(kost(hit[0])) }), a: 'auf', fid: f.id, bid: hit[0].id }); }
  // 4) Zwei eigene Firmen, die sich beliefern
  for (let i = 0; i < own.length; i++) for (let j = i + 1; j < own.length; j++) { const A = own[i], B = own[j]; if (A.mem.length + B.mem.length <= memCap(A) && verbunden(A, B))
    out.push({ t: fill(L('„{a}“ und „{b}“ beliefern sich schon. Zusammen sind sie eine Kette und teilen Felder.', '“{a}” and “{b}” already supply each other. Together they form a chain and share fields.'), { a: A.name, b: B.name }), bt: L('Zusammenlegen', 'Merge'), a: 'zus', fid: A.id, ff: B.id }); }
  // 4b) Bewohner, die vor dem Neuanfang eine Firma hatten, dürfen neu anfragen
  for (const b of s.b) { if (!b.fi32w || b.firma || b.betrieb !== 'pacht' || b.paechter !== b.fi32w) continue; const p = pOf(b.paechter); if (!p || !kannF(b).ok) continue;
    out.push({ t: fill(L('{n} hatte mit „{b}“ eine eigene Firma. Auf Wunsch fragt {n} neu an – du entscheidest im Brief mit Ja oder Nein.', '{n} used to have a company with “{b}”. If you like, {n} asks again – you decide in the letter with yes or no.'), { n: p.first, b: bn(b) }), bt: fill(L('{n} fragen lassen', 'Let {n} ask'), { n: p.first }), a: 'npc', bid: b.id }); break; }
  // 5) Verpachten statt selbst führen (nur Hinweis)
  for (const b of s.b) { if (b.firma || b.closed || b.betrieb !== 'stadt' || b.eigen || !DB(b).lease || !DB(b).gewinn || DB(b).farm) continue; if (partnerB(b).length) continue;
    out.push({ t: fill(L('„{b}“ hängt an keiner deiner Lieferketten. Verpachten bringt eine sichere Pacht – zurücknehmen geht jederzeit.', '“{b}” is not part of any of your supply chains. Leasing it out brings a steady rent – you can take it back any time.'), { b: bn(b) }), bt: L('Verpachten', 'Lease out'), a: 'pacht', bid: b.id }); break; }
  return (IC.v = out.slice(0, 5)); }

// ---------------------------------------------------------------- Ansicht
let tOpen = 0;
const RT = { betr: ['Betriebe', 'Businesses'], fir: ['Firmen', 'Companies'], andere: ['Andere', 'Others'], ideen: ['Ideen', 'Ideas'] };
const act = (b, id) => b ? ((safe(() => G.buildingInfo(b).actions, []) || []).find(a => a.id === id) || null) : null;
const kp = (h, back) => '<div class="fi-kp">' + (back ? '<div class="fi-bt"><button class="ghost" data-fa="zur">‹ ' + esc(back) + '</button></div>' : '') + (h || '') + '</div>';
const leer = t => '<p class="lad-msg">' + esc(t) + '</p>';
// 32-FIRMA: Listen nach Vierteln (VIERTEL.of, sonst „Außerhalb“), darin nach Art und Name; Knopf „Zeigen“ je Eintrag
const vtl = b => safe(() => { const V = window.VIERTEL; if (!V) return ''; const v = V.of(b.id); if (v) return typeof v === 'string' ? v : v.name || '';
  let best = null, bd = 15; for (const q of V.list() || []) { if (!q.center) continue; const d = Math.abs(q.center[0] - b.x - 1) + Math.abs(q.center[1] - b.y - 1); if (d < bd) { bd = d; best = q; } }   /* Läden stehen oft am Rand eines Wohnviertels: nächstes Viertel (≤ 14 Felder) */
  return best ? fill(L('bei {v}', 'near {v}'), { v: best.name }) : ''; }, '') || '';
function grpV(items) { const m = new Map(); for (const it of items) { const k = vtl(it.b); if (!m.has(k)) m.set(k, []); m.get(k).push(it); }
  const ks = [...m.keys()].sort((a, c) => (a ? 0 : 1) - (c ? 0 : 1) || a.localeCompare(c)); let h = '';
  for (const k of ks) { const L0 = m.get(k).sort((a, c) => bn(a.b).localeCompare(bn(c.b)) || a.b.t.localeCompare(c.b.t) || a.b.id - c.b.id);
    h += '<h3 class="fi-sh fi-vt"><span>' + esc(k || L('Außerhalb', 'Outside the districts')) + '</span><small>' + L0.length + '</small></h3>' + L0.map(x => x.h).join(''); }
  return h; }
let zgI = '';
const zgIc = () => { if (zgI) return zgI; const c = document.createElement('canvas'); c.width = 12; c.height = 12; const x = c.getContext('2d'), P = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  const R = ['...KKKK.....', '..KBBBBK....', '.KBWWbbBK...', 'KBWbbbbbBK..', 'KBbbbbbbBK..', 'KBbbbbbbBK..', 'KBbbbbbbBK..', '.KBbbbbBK...', '..KBBBBKH...', '...KKKKHHH..', '........HHH.', '.........HH.'], C = { K: '#3a2410', B: '#8a5a2a', b: '#bfe4f0', W: '#ffffff', H: '#6b4a24' };
  R.forEach((r, j) => { for (let i = 0; i < 12; i++) { const ch = r[i]; if (ch !== '.') P(i, j, 1, 1, C[ch]); } });   /* gezeichnete Lupe: „Zeigen“ */
  try { zgI = c.toDataURL(); } catch (e) { zgI = ''; } return zgI; };
const zgB = id => '<button type="button" class="fi-zg ghost" data-zg="' + id + '" title="' + esc(L('Zeigen', 'Show')) + '" aria-label="' + esc(L('Zeigen', 'Show')) + '"><img src="' + zgIc() + '" alt=""></button>';
let zgM = null;
/* 32-SCHRIFT: „Größere Schrift“ jetzt zentral in ui.js (SCHRIFT, --fzg) */
// 32-NAME: Gebäude umbenennen – b.eigName (höchstens 24 Zeichen, leer = Standardname), sim.js bn() zeigt ihn überall
let stI = ''; const stift = () => { if (stI) return stI; const c = document.createElement('canvas'); c.width = c.height = 12; const x = c.getContext('2d');
  const R = ['.........KK.', '........KRRK', '.......KYKRK', '......KYYYK.', '.....KYYYK..', '....KYYYK...', '...KYYYK....', '..KYYYK.....', '.KWYYK......', '.KWWK.......', 'KDKK........', 'KK..........'], C = { K: '#3a2410', R: '#e07070', Y: '#f2c046', W: '#f6e2b8', D: '#2a2420' };
  R.forEach((r, j) => { for (let i = 0; i < 12; i++) { const ch = r[i]; if (ch !== '.') { x.fillStyle = C[ch]; x.fillRect(i, j, 1, 1); } } }); try { stI = c.toDataURL(); } catch (e) { stI = ''; } return stI; };
const typN = b => safe(() => ui._bm.bName(b.t), b.t);
function umbenennen(bid, nach) { const b = bOf(bid); if (!b) return; css(); for (const id of ['fn-card', 'fn-back']) { const o = document.getElementById(id); if (o) o.remove(); }
  const bk = document.createElement('div'); bk.id = 'fn-back'; const c = document.createElement('div'); c.id = 'fn-card'; const zu = () => { c.remove(); bk.remove(); };
  const alt = b.eigName || ''; delete b.eigName; const std = bn(b); if (alt) b.eigName = alt;
  c.innerHTML = '<h3><img src="' + stift() + '" alt="">' + esc(L('Gebäude umbenennen', 'Rename building')) + '</h3><div>' + esc(fill(L('Eigener Name für „{b}“:', 'Your own name for “{b}”:'), { b: std })) + '</div><input maxlength="24" autocomplete="off"><small>' + esc(L('Leer lassen = wieder der normale Name.', 'Leave empty = back to the usual name.')) + '</small><div class="r"><button type="button" class="ghost fn-n">' + esc(L('Abbrechen', 'Cancel')) + '</button><button type="button" class="pri fn-y">OK</button></div>';
  document.body.appendChild(bk); document.body.appendChild(c); const inp = c.querySelector('input'); inp.value = alt; inp.placeholder = std; setTimeout(() => { try { inp.focus(); inp.select(); } catch (e) { /* egal */ } }, 30);
  for (const el of [c, bk]) el.addEventListener('pointerdown', e => e.stopPropagation()); bk.onclick = zu;
  const ok = () => { const v = String(inp.value || '').replace(/\s+/g, ' ').trim().slice(0, 24); if (v && v !== std) b.eigName = v; else delete b.eigName; zu(); cache.k = ''; IC.k = ''; klick(); safe(() => SIM.saveSoon && SIM.saveSoon()); if (nach) safe(nach); };
  c.querySelector('.fn-n').onclick = zu; c.querySelector('.fn-y').onclick = ok; inp.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); else if (e.key === 'Escape') zu(); e.stopPropagation(); }); }
function zeige(id) { const b = bOf(id); if (!b) return; const s = document.querySelector('#sheet #ladl'); zgM = { a: Object.assign({}, ansicht, { sc: s ? s.scrollTop : 0 }), t: performance.now() }; safe(() => ui.close());
  setTimeout(() => { safe(() => { if (window.FINDER && FINDER.flyTo) { FINDER.flyTo(b); FINDER.markB && FINDER.markB(b); } else { const d = G.BDEF[b.t] || { w: 1, h: 1 }; G.focus((b.x + d.w / 2) * 16, (b.y + d.h / 2) * 16); } }); }, 30);
  let weg = 0; const pd = () => { weg = 1; }; addEventListener('pointerdown', pd, true);   /* Spieler tippt selbst → nicht dazwischenfunken, Menü öffnet beim nächsten Tipp aufs Firmenschild an derselben Stelle */
  setTimeout(() => { removeEventListener('pointerdown', pd, true); if (!weg && !(window.ui && ui.open) && zgM) menu({ keep: 1 }); }, 2300); }
function bRow(o, b, F) { const fm = ofB(b), g = Math.round((o.plusTag || 0) + (o.firmaTag || 0)), pb = ((o.gruendeT || []).find(t => / −\d/.test(t)) || '').replace(/\s[+−]\d+\s%$/, '') || ((o.gruende || []).includes('personal') ? L('Stellen unbesetzt', 'Jobs unfilled') : '');
  const voll = !!(b.firma && fm && !fm.own), anF = !b.firma && fm && !fm.own ? fm : null;
  const sub = [fill(L('Stufe {l}/{m}', 'Level {l}/{m}'), { l: o.lv, m: lvMax(b) }), o.art === 'pacht' || o.art === 'firma_bew' ? fill(L('Pacht: {n}', 'Lease: {n}'), { n: o.owner ? o.owner.name.split(' ')[0] : '' }) : voll ? fill(L('„{f}“ {l}/3', '“{f}” {l}/3'), { f: fm.name, l: o.flv || 1 }) : anF ? fill(L('dabei bei „{f}“', 'linked to “{f}”'), { f: anF.name }) : L('ohne Firma', 'no company')].filter(Boolean).join(' · ');
  const sub2 = b.eigName ? typN(b) + ' · ' + sub : sub;
  let h = '<div class="fi-r zg' + (ansicht.mb === b.id ? ' on' : '') + '" role="button" tabindex="0" data-bb="' + b.id + '"><img src="' + thumb(b.t) + '" alt=""><span><b>' + esc(bn(b)) + '</b><small>' + esc(sub2) + '</small>' + (pb && typeof pb === 'string' ? '<small class="w">' + esc(pb) + '</small>' : '') + '</span><em class="' + (g <= -0.5 ? 'm' : '') + '">' + esc(sg(g)) + '<small>' + esc(L('G/Tag', 'G/day')) + '</small></em>' + zgB(b.id) + '</div>';
  if (ansicht.mb !== b.id) return h; const bt = [], hin = [];
  bt.push('<button class="ghost" data-ba="sehen" data-b="' + b.id + '">' + esc(L('Ansehen', 'View')) + '</button>'); bt.push('<button class="ghost" data-ba="ren" data-b="' + b.id + '"><img class="fi-ic" src="' + stift() + '" alt=""> ' + esc(L('Umbenennen', 'Rename')) + '</button>');   /* 32-NAME */
  if (voll) bt.push('<button class="ghost" data-ba="raus" data-b="' + b.id + '">' + esc(fill(L('Aus der Firma nehmen (+{g} G)', 'Take out of the company (+{g} G)'), { g: fmt(einsatz(b)) })) + '</button>');
  else if (!b.firma && b.betrieb === 'stadt' && istF(b)) { const K = kannF(b);
    if (anF) bt.push('<button class="ghost" data-ba="abk" data-b="' + b.id + '">' + esc(fill(L('Von „{f}“ lösen', 'Unlink from “{f}”'), { f: anF.name })) + '</button>');
    else { const an = stadtL().filter(anRoom); for (const f of an) bt.push('<button class="ghost" data-ba="an" data-b="' + b.id + '" data-f="' + f.id + '">' + esc(fill(L('An „{f}“ anschließen · {g} G', 'Link to “{f}” · {g} G'), { f: f.name, g: fmt(anKost(b)) })) + '</button>'); if (an.length) hin.push(L('Angeschlossen: teilt Felder, bekommt Lieferungen zuerst. Der Betrag kommt beim Lösen zurück.', 'Linked: shares fields, gets deliveries first. You get the amount back when unlinking.')); }
    if (K.ok) { for (const f of stadtL().filter(room)) bt.push('<button class="ghost" data-ba="auf" data-b="' + b.id + '" data-f="' + f.id + '">' + esc(fill(L('Zu „{f}“ · {g} G', 'To “{f}” · {g} G'), { f: f.name, g: fmt(kost(b)) })) + '</button>');
      if (stadtL().length < CFG.stadtMax) bt.push('<button class="ghost" data-ba="neu" data-b="' + b.id + '">' + esc(L('Neue Firma gründen', 'Found a new company')) + '</button>'); }
    else if (K.t) hin.push(fill(L('Firma: {t}', 'Company: {t}'), { t: K.t })); }
  if (!b.firma && act(b, 'pacht')) bt.push('<button class="ghost" data-ba="pacht" data-b="' + b.id + '">' + esc(L('Verpachten', 'Lease out')) + '</button>');
  if (act(b, 'stadt') && b.betrieb === 'pacht') bt.push('<button class="ghost" data-ba="stadt" data-b="' + b.id + '">' + esc(L('Pacht kündigen', 'End the lease')) + '</button>');
  if (fm && !fm.own && act(b, 'pacht')) hin.push(L('Verpachten geht erst ohne Firma.', 'Leasing out only works without a company.'));
  return h + '<div class="fi-mn">' + bt.join('') + (hin.length ? '<p class="fi-h">' + esc(hin.join(' · ')) + '</p>' : '') + '</div>'; }
// 51: Kreativmodus – Zahlen aller Betriebe und Firmen auf einen Blick, „Alle verpachten“
function kopfK(R) { if (!(window.KREATIV && KREATIV.an)) return ''; const ld = S().b.filter(b => DB(b).lease && !b.closed), n = m => ld.filter(b => b.betrieb === m).length, fi = S().b.filter(b => b.firma), erg = Math.round(R.reduce((s, o) => s + (o.plusTag || 0) + (o.firmaTag || 0), 0)), fz = fi.filter(b => b.firma.ws >= 1).length; let of = 0; for (const b of S().b) { const d = DB(b); if (d.jobs && !b.closed) of += Math.max(0, d.jobs - (b.staff || 0)); }
  const z = [[ld.length, L('Läden', 'Shops')], [n('pacht'), L('verpachtet', 'leased')], [n('stadt') + n('leer'), L('ohne Pächter', 'no tenant')], [fi.length, L('Firmen', 'Companies')], [fz, L('in Not', 'in trouble')], [of, L('freie Stellen', 'open jobs')]];
  return kp('<div class="fi-kz">' + z.map(x => '<span><b>' + fmt(x[0]) + '</b><small>' + esc(x[1]) + '</small></span>').join('') + '</div><p class="fi-h">' + esc(fill(L('Alle Betriebe zusammen: {g} G/Tag für die Stadt', 'All businesses together: {g} G/day for the town'), { g: sg(erg) })) + '</p><div class="fi-bt"><button class="pri" data-ka="1"' + (n('stadt') + n('leer') ? '' : ' disabled') + '>' + esc(L('Alle verpachten', 'Lease out all')) + '</button></div>'); }
function alleP() { const r = safe(() => SIM.selbstPacht(true), null); cache.k = ''; IC.k = ''; if (r) toast(r.n ? fill(L('{n} Läden haben jetzt einen Pächter.', '{n} shops now have a tenant.'), r) + (r.rest ? ' ' + fill(L('Für {n} fehlen noch Leute.', '{n} still lack people.'), { n: r.rest }) : '') : L('Gerade ist niemand frei, der einen Laden übernehmen kann.', 'Nobody is free to take over a shop right now.')); }
function vBetr() { liste(); const R = safe(() => SIM.betriebe(), []) || [];
  const it = R.filter(o => !o.eigen && (o.art === 'stadt' || o.art === 'firma_stadt' || o.art === 'pacht' || o.art === 'firma_bew')).map(o => { const b = bOf(o.id); return b ? { b, h: bRow(o, b) } : null; }).filter(Boolean);
  return kopfK(R) + '<div class="fi-l body" id="ladl">' + (it.length ? grpV(it) : leer(L('Noch keine Betriebe. Bau einen Laden – dann steht er hier.', 'No businesses yet. Build a shop and it shows up here.'))) + '</div>'; }
function vFir() { const R = liste().filter(x => !x.own), F = frei(), voll = stadtL().length >= CFG.stadtMax, sum = R.reduce((s, x) => s + x.erg, 0);
  const hin = !F.ok ? F.t : voll ? L('Schon 3 Firmen – neue Betriebe nimmst du in eine Firma auf (Firma antippen, dann „+“).', 'Already 3 companies – add new businesses to one of them (tap a company, then “+”).') : '';
  return kp('<div class="fi-k"><b>' + esc(fill(L('{n} von {m} Firmen', '{n} of {m} companies'), { n: R.length, m: CFG.stadtMax })) + '</b>' + (R.length ? '<small>' + esc(fill(L('zusammen {g} G/Tag', 'together {g} G/day'), { g: sg(sum) })) + '</small>' : '') + '</div>'
      + '<div class="fi-bt"><button class="pri" data-fa="gruend"' + (F.ok && !voll ? '' : ' disabled') + '>' + esc(L('Firma gründen', 'Found a company')) + '</button></div>' + (hin ? '<p class="fi-h">' + esc(hin) + '</p>' : ''))
    + '<div class="fi-l body" id="ladl">' + (R.length ? R.map(zeile).join('') : leer(L('Noch keine Firma. Eine Firma bündelt Betriebe: Höfe einer Firma bestellen Felder gemeinsam, Lieferungen gehen zuerst an die eigene Firma.', 'No company yet. A company bundles businesses: farms of one company work fields together, deliveries go to your own company first.'))) + '</div>'; }
function vAndere() { const R = liste().filter(x => x.own);
  return '<div class="fi-l body" id="ladl">' + (R.length ? R.map(zeile).join('') : leer(L('Noch keine Bewohner-Firma. Pächter gründen eigene Firmen, wenn ihr Laden voll ausgebaut ist und gut läuft.', 'No resident company yet. Tenants found companies of their own once their shop is fully upgraded and doing well.')))
    + '<div class="fi-r no fi-on"><img src="' + icon(1) + '" alt=""><span><b>' + esc(L('Firmen anderer Städte', 'Companies from other towns')) + '</b><small>' + esc(L('kommt mit dem Online-Teil (Partnerstädte)', 'comes with the online part (partner towns)')) + '</small></span><em></em></div></div>'; }
function vIdeen() { const I = ideen();
  return '<div class="fi-l body" id="ladl">' + (I.length ? I.map((x, i) => '<div class="fi-id"><p>' + esc(x.t) + '</p><button class="ghost" data-ia="' + i + '">' + esc(x.bt) + '</button></div>').join('') : leer(L('Gerade keine Idee – alles läuft. Neue Vorschläge kommen, wenn du baust oder ausbaust.', 'No ideas right now – everything is running. New suggestions come when you build or upgrade.'))) + '</div>'; }
function vWahl() { const f = ansicht.fid && fOf(ansicht.fid);
  if (ansicht.an && f) { const C = S().b.filter(b => anOk(b) && b.vb !== f.id).sort((a, c) => (a.t === 'hof' ? 0 : 1) - (c.t === 'hof' ? 0 : 1) || (c.lv || 1) - (a.lv || 1));
    return kp('<p class="fi-h">' + esc(fill(L('Welcher Betrieb soll zu „{f}“ gehören? Ohne Firmen-Stufe, kleiner Betrag je Stufe, beim Lösen zurück.', 'Which business should belong to “{f}”? No company level, a small amount per level, refunded when unlinking.'), { f: f.name })) + '</p>', f.name)
      + '<div class="fi-l body" id="ladl">' + (C.length ? grpV(C.map(b => { const o = ofB(b); return { b, h: '<div class="fi-r zg" data-fan="' + b.id + '"><img src="' + thumb(b.t) + '" alt=""><span><b>' + esc(bn(b)) + '</b><small>' + esc(fill(L('Stufe {l}/{m}', 'Level {l}/{m}'), { l: b.lv || 1, m: lvMax(b) }) + (o ? ' · ' + fill(L('jetzt bei „{f}“', 'now with “{f}”'), { f: o.name }) : '')) + '</small></span><em>' + esc(fmt(anKost(b))) + '<small>G</small></em>' + zgB(b.id) + '</div>' }; })) : leer(L('Kein freier Stadtbetrieb.', 'No free town business.'))) + '</div>'; }
  const C = kandidaten(ansicht.fid);
  return kp('<p class="fi-h">' + esc(f ? L('Welcher Betrieb kommt dazu? Gleicher Preis wie eine Gründung.', 'Which business joins? Same price as founding.') : L('Welcher Betrieb wird die neue Firma? Ab Gebäude-Stufe 2.', 'Which business becomes the new company? From building level 2.')) + '</p>', f ? f.name : L('Firmen', 'Companies'))
    + '<div class="fi-l body" id="ladl">' + (C.length ? grpV(C.map(x => ({ b: x.b, h: '<div class="fi-r zg' + (x.ok ? '' : ' no') + '" data-fw="' + x.b.id + '"><img src="' + thumb(x.b.t) + '" alt=""><span><b>' + esc(bn(x.b)) + '</b><small>' + esc(x.ok ? fill(L('Stufe {l}/{m}', 'Level {l}/{m}'), { l: x.b.lv || 1, m: lvMax(x.b) }) : x.t) + '</small></span><em>' + (x.ok ? esc(fmt(x.cost)) + '<small>G</small>' : '') + '</em>' + zgB(x.b.id) + '</div>' }))) : leer(L('Kein Stadtbetrieb ohne Firma.', 'No town business without a company.'))) + '</div>'; }
function vName() { const f = ansicht.fid && fOf(ansicht.fid), b = !f && bOf(ansicht.bid); if (!f && !b) { ansicht = { r: 'fir', k: 'liste' }; return vFir(); }
  const nm = ansicht.nm != null ? ansicht.nm : f ? f.name : safe(() => (en() ? I18N.en : I18N.de)['s_fi_name_' + SIM.FIRMA[b.t].kind], '') || bn(b);
  const zs = ZE.map((_, i) => '<button class="ghost' + (i === ansicht.lz ? ' on' : '') + '" data-lz="' + i + '" aria-label="' + ZE_N[i] + '"><img src="' + logo({ z: i, c: ansicht.lc }) + '" alt=""></button>').join('');
  const cs = FARB.map((_, i) => '<button class="ghost' + (i === ansicht.lc ? ' on' : '') + '" data-lc="' + i + '"><img src="' + logo({ z: ansicht.lz, c: i }) + '" alt=""></button>').join('');
  return kp('<p class="fi-h">' + esc(f ? L('Name und Zeichen der Firma', 'Name and sign of the company') : fill(L('Neue Firma mit „{b}“', 'New company with “{b}”'), { b: bn(b) })) + '</p>', L('Zurück', 'Back'))
    + '<div class="fi-l body" id="ladl"><input class="fi-in" maxlength="28" value="' + esc(nm) + '" aria-label="' + esc(L('Name', 'Name')) + '"><p class="fi-h">' + esc(L('Zeichen', 'Sign')) + '</p><div class="fi-lgw">' + zs + '</div><p class="fi-h">' + esc(L('Farbe', 'Colour')) + '</p><div class="fi-lgw">' + cs + '</div>'
    + '<div class="fi-bt"><button class="pri" data-fa="ok">' + esc(f ? L('Speichern', 'Save') : fill(L('Gründen · {g} G', 'Found · {g} G'), { g: fmt(kost(b)) })) + '</button></div>' + (f ? '' : '<p class="fi-h">' + esc(L('Die Firma rechnet wie bisher: Gewinn und Risiko liegen bei der Stadt. Auflösen geht jederzeit, der Einsatz kommt zurück.', 'The company works as before: profit and risk stay with the town. You can dissolve it any time and get the stake back.')) + '</p>') + '</div>'; }
// 32-PORTRAIT: Inhaber einer Bewohner-Firma antippbar → seine Akte (kleine gezeichnete Lupe); Stadt-Firmen bleiben Text
function inhH(I) { const p = I.own && pOf(I.own), tx = L('Inhaber: {n}', 'Owner: {n}'), k = tx.indexOf('{n}'), lu = safe(() => ui._lupe(), '');
  if (!p || k < 0) return esc(fill(tx, { n: I.inhaber })) + ' · ';
  return esc(tx.slice(0, k)) + '<button type="button" class="ghost fi-pp" data-fp="' + p.id + '">' + esc(I.inhaber) + (lu ? '<img src="' + lu + '" alt="">' : '') + '</button>' + esc(tx.slice(k + 3)) + ' · '; }
function vKarte() { const I = info(ansicht.fid); if (!I) { ansicht = { r: ansicht.r || 'fir', k: 'liste' }; return null; }
  const eigen = !I.own, rows = [[], [], []]; for (const b of I.mem) rows[reihe(b)].push(b);
  const box = b => { const F = b.firma || {}, k = safe(() => BILDUNG.keyOf(b), null); return '<div class="fi-x' + ((F.lv || 1) >= 3 ? ' g' : '') + (ansicht.mb === b.id ? ' on' : '') + '" data-fb="' + b.id + '" title="' + esc(bn(b)) + '"><i style="background-image:url(' + thumb(b.t) + ')"></i><b lang="' + (window.LANG === 'en' ? 'en' : 'de') + '">' + esc(bn(b)) + '</b><u>' + esc(fill(L('Firma {f}/3', 'Co. {f}/3'), { f: F.lv || 1 })) + (k && !k.ok ? ' !' : '') + '</u></div>'; };
  const RN = [L('Roh', 'Raw'), L('Macht', 'Makes'), L('Verkauft', 'Sells')];
  let pl = '<div class="fi-pl">'; for (let i = 0; i < 3; i++) { const r = rows[i]; if (!r.length && !(eigen && i === 2 && I.mem.length < I.cap)) continue; pl += '<span>' + esc(RN[i]) + '</span><div class="fi-rw">' + r.slice(0, 3).map(box).join('') + (eigen && i === 2 && I.mem.length < I.cap ? '<div class="fi-x y" data-fa="auf"><b>+</b><u>' + esc(L('aufnehmen', 'add')) + '</u></div>' : '') + '</div>'; }
  if (eigen) pl += '<span>' + esc(L('Dabei', 'Linked')) + '</span><div class="fi-ch">' + I.an.map(b => '<span class="a' + (ansicht.mb === b.id ? ' on' : '') + '" data-fb="' + b.id + '">' + esc(bn(b)) + '</span>').join('') + (I.an.length < anCap() ? '<span class="a n" data-fa="anw">+ ' + esc(L('anschließen', 'link')) + '</span>' : '') + '</div>';   /* 32-FIRMA */
  const pa = I.partner; pl += '<span>' + esc(L('Partner', 'Partners')) + '</span><div class="fi-ch">' + (pa.length ? [...new Map(pa.map(o => [bn(o), o])).values()].slice(0, 3).map(o => '<span' + (I.fpartner.some(x => x.f.mem.includes(o.id)) ? ' class="p"' : '') + '>' + esc(bn(o)) + '</span>').join('') + (new Set(pa.map(bn)).size > 3 ? '<span>+' + (new Set(pa.map(bn)).size - 3) + '</span>' : '') : '<span>' + esc(L('noch keine', 'none yet')) + '</span>') + '</div></div>';
  const mb = ansicht.mb && bOf(ansicht.mb), mn = mb ? '<div class="fi-mn"><button class="ghost" data-fa="sehen">' + esc(fill(L('„{b}“ ansehen', 'View “{b}”'), { b: bn(mb) })) + '</button>' + (eigen && mb.firma ? '<button class="ghost" data-fa="los">' + esc(fill(L('Aus der Firma nehmen (+{g} G)', 'Take out of the company (+{g} G)'), { g: fmt(einsatz(mb)) })) + '</button>' : eigen ? '<button class="ghost" data-fa="abk">' + esc(L('Von der Firma lösen', 'Unlink from the company')) + '</button>' : '') + '</div>' : '';
  const andere = stadtL().filter(x => x.id !== I.id), fp = I.fpartner.map(x => x.f.name + (S().day < x.ab ? ' (' + fill(L('ab Tag {d}', 'from day {d}'), { d: x.ab }) + ')' : '')).join(', ');
  let bt = '<div class="fi-bt">'; if (eigen) { bt += '<button class="ghost" data-fa="name">' + esc(L('Name & Zeichen', 'Name & sign')) + '</button>'; const zu = andere.find(x => I.mem.length + x.mem.length <= I.cap); if (zu) bt += '<button class="ghost" data-fa="zus" data-ff="' + zu.id + '">' + esc(fill(L('Mit „{f}“ zusammenlegen', 'Merge with “{f}”'), { f: zu.name })) + '</button>'; bt += '<button class="ghost" data-fa="aufl">' + esc(L('Auflösen', 'Dissolve')) + '</button>'; }
  else { let preis = 0; for (const b of I.mem) preis += safe(() => SIM.firmaBuyCost(b), 0); if (stadtL().length) bt += '<button class="ghost" data-fa="anfr"' + (I.fpartner.some(x => !x.f.own) ? ' disabled' : '') + '>' + esc(L('Partnerschaft anfragen', 'Ask for partnership')) + '</button>'; bt += '<button class="ghost" data-fa="kauf">' + esc(fill(L('Übernahme anbieten ({g} G)', 'Offer takeover ({g} G)'), { g: fmt(preis) })) + '</button>'; }
  bt += '</div>';
  if (eigen && ansicht.conf) { let g = 0; for (const b of I.mem) g += einsatz(b); bt = '<div class="fi-id"><p>' + esc(fill(L('„{f}“ auflösen? Alle Betriebe laufen weiter wie vorher, {g} G Einsatz kommen zurück in die Kasse.', 'Dissolve “{f}”? All businesses carry on as before, {g} G of stake go back into the town fund.'), { f: I.name, g: fmt(g) })) + '</p><div class="fi-bt"><button class="ghost" data-fa="nein">' + esc(L('Nein, behalten', 'No, keep it')) + '</button><button class="pri" data-fa="aufl2">' + esc(L('Ja, auflösen', 'Yes, dissolve')) + '</button></div></div>'; }
  return '<div class="fi-kp"><div class="fi-bt"><button class="ghost" data-fa="zur">‹ ' + esc(L(RT[ansicht.r || 'fir'][0], RT[ansicht.r || 'fir'][1])) + '</button></div><div class="fi-k"><img class="fi-lg" src="' + I.logo + '" alt=""><b>' + esc(I.name) + '</b></div>'
    + '<p class="fi-h">' + inhH(I) + esc([fill(L('Stufe {s}/3', 'Level {s}/3'), { s: I.stufe }), L(RANG[I.rang][0], RANG[I.rang][1]), fill(L('{n}/{m} Betriebe', '{n}/{m} businesses'), { n: anzB(I), m: Math.max(I.cap, anzB(I)) })].join(' · ')) + '</p>'
    + '<p class="fi-h">' + esc(fill(L('Ergebnis: {g} G/Tag', 'Result: {g} G/day'), { g: sg(I.erg) }) + (fp ? ' · ' + L('Partner-Firma: ', 'Partner company: ') + fp : '') + (I.foerder ? ' · ' + L('mit Fördergeld der Stadt', 'with town support money') : '')) + '</p>'
    + (eigen ? '<p class="fi-h">' + esc(L('Höfe einer Firma bestellen Felder gemeinsam. Lieferungen gehen zuerst an die eigene Firma. „Dabei“ = angeschlossen, ohne Firmen-Stufe.', 'Farms of one company work fields together. Deliveries go to your own company first. “Linked” = joined without a company level.')) + '</p>' : '') + bt + mn + '</div>'
    + '<div class="fi-l body" id="ladl">' + pl + '</div>'; }
function render() { if (!host || !host.isConnected) return; css(); liste(); const w = host; if (!ansicht.r) ansicht.r = 'fir';
  for (const t of document.querySelectorAll('#sheet .fi-tabs [data-rt]')) { const on = t.dataset.rt === ansicht.r; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); }
  const it = document.querySelector('#sheet .fi-tabs [data-rt="ideen"] b'), nI = ideen().length; if (it) it.textContent = String(nI);
  let h = null; if (ansicht.k === 'karte') h = vKarte(); else if (ansicht.k === 'wahl') h = vWahl(); else if (ansicht.k === 'name') h = vName();
  if (h == null) { ansicht.k = 'liste'; h = ansicht.r === 'betr' ? vBetr() : ansicht.r === 'andere' ? vAndere() : ansicht.r === 'ideen' ? vIdeen() : vFir(); }
  const sc = ansicht.k === 'liste' && w._r === ansicht.r && w.querySelector('#ladl') ? w.querySelector('#ladl').scrollTop : 0; w._r = ansicht.r;
  w.classList.toggle('fi-kv', ansicht.k !== 'liste' || ansicht.r === 'fir'); w.innerHTML = h; if (sc) { const l = w.querySelector('#ladl'); if (l) l.scrollTop = sc; } }
function akte(pid) { if (!pOf(pid) || !window.ui || !ui.file) return; const mem = Object.assign({}, ansicht); ui.file({ id: pid });   /* 32-PORTRAIT: Akte des Inhabers, „‹ Firmen“ führt zurück */
  safe(() => { const s = document.getElementById('sheet'), bd = s && s.querySelector('.body'); if (!bd || s.querySelector('#finav')) return; const n = document.createElement('div'); n.className = 'lad-nav'; n.id = 'finav';
    n.innerHTML = '<button type="button" class="ghost">‹ ' + esc(L('Firmen', 'Companies')) + '</button>'; s.insertBefore(n, bd); const t0 = performance.now(); n.onclick = ev => { if (ev.isTrusted && performance.now() - t0 < 350) return; ansicht = mem; menu({ keep: 1 }); }; }); }
function sehen(id) { const b = bOf(id); if (!b || !window.ui || !ui.binfo) return; const mem = Object.assign({}, ansicht); ui.binfo(b);
  safe(() => { const s = document.getElementById('sheet'), bd = s && s.querySelector('.body'); if (!bd || s.querySelector('#finav')) return; const n = document.createElement('div'); n.className = 'lad-nav'; n.id = 'finav';
    n.innerHTML = '<button type="button" class="ghost">‹ ' + esc(L('Firmen', 'Companies')) + '</button>'; s.insertBefore(n, bd); const t0 = performance.now(); n.onclick = ev => { if (ev.isTrusted && performance.now() - t0 < 350) return; ansicht = mem; menu({ keep: 1 }); }; }); }
function idee(x) { if (!x) return; const b = x.bid && bOf(x.bid), f = x.fid && fOf(x.fid);
  if (x.a === 'auf' && b && f) { const K = kannF(b); if (!K.ok) { if (K.t) toast(K.t); return render(); } ziel = f.id; const ok = safe(() => SIM.firmaUp(b, f.name), false); ziel = 0; if (ok) { sync(false); cache.k = ''; IC.k = ''; ansicht = { r: 'fir', k: 'karte', fid: f.id }; } return render(); }
  if (x.a === 'gruend') { if (b && kannF(b).ok && stadtL().length < CFG.stadtMax) return nameV(b); ansicht = { r: 'fir', k: 'wahl', fid: 0 }; return render(); }
  if (x.a === 'an' && f) { for (const id of x.bids || []) anschl(id, f.id); IC.k = ''; ansicht = { r: 'fir', k: 'karte', fid: f.id }; return render(); }
  if (x.a === 'npc' && b) { neuAnfrage(b.id); return render(); }
  if (x.a === 'zus') { mergeStadt(x.fid, x.ff); IC.k = ''; return render(); }
  if (x.a === 'pacht' && b) { const a = act(b, 'pacht'); if (a) { a.fn(); IC.k = ''; } return render(); } }
function nameV(b) { const lg = logoFor(b, D().n); ansicht = { r: 'fir', k: 'name', bid: b.id, fid: 0, lz: lg.z, lc: lg.c, nm: null }; render(); }
function onClick(ev) { const T = s => ev.target.closest && ev.target.closest(s); let e; ev.stopPropagation(); if (ev.isTrusted && performance.now() - tOpen < 350) return;
  const inp = host && host.querySelector('.fi-in'); if (inp) ansicht.nm = inp.value;
  if (T('[data-ka]')) { klick(); alleP(); return render(); }   /* 51 */
  if ((e = T('[data-zg]'))) { klick(); return zeige(+e.dataset.zg); }
  if ((e = T('[data-fp]'))) { klick(); return akte(+e.dataset.fp); }   /* 32-PORTRAIT */
  if ((e = T('[data-lz]'))) { ansicht.lz = +e.dataset.lz; klick(); return render(); }
  if ((e = T('[data-lc]'))) { ansicht.lc = +e.dataset.lc; klick(); return render(); }
  if ((e = T('[data-ia]'))) { klick(); return idee(ideen()[+e.dataset.ia]); }
  if ((e = T('[data-fid]'))) { klick(); ansicht = { r: ansicht.r === 'betr' ? 'betr' : fOf(+e.dataset.fid) && fOf(+e.dataset.fid).own ? 'andere' : 'fir', k: 'karte', fid: +e.dataset.fid }; return render(); }
  if ((e = T('[data-ba]'))) { const a = e.dataset.ba, b = bOf(+e.dataset.b); if (!b) return; klick();
    if (a === 'sehen') return sehen(b.id);
    if (a === 'ren') return umbenennen(b.id, render);
    if (a === 'raus') { raus(b.id); ansicht.mb = 0; return render(); }
    if (a === 'neu') return nameV(b);
    if (a === 'an') { anschl(b.id, +e.dataset.f); return render(); }
    if (a === 'abk') { abkop(b.id); return render(); }
    if (a === 'auf') { const f = fOf(+e.dataset.f); if (!f) return; ziel = f.id; const ok = safe(() => SIM.firmaUp(b, f.name), false); ziel = 0; if (ok) { sync(false); cache.k = ''; IC.k = ''; } return render(); }
    if (a === 'pacht' || a === 'stadt') { const x = act(b, a); if (x) { x.fn(); IC.k = ''; } return render(); } return; }
  if ((e = T('[data-bb]'))) { klick(); ansicht.mb = ansicht.mb === +e.dataset.bb ? 0 : +e.dataset.bb; return render(); }
  if ((e = T('[data-fan]'))) { const f = fOf(ansicht.fid); if (f && anschl(+e.dataset.fan, f.id)) ansicht = { r: 'fir', k: 'karte', fid: f.id }; return render(); }
  if ((e = T('[data-fw]'))) { if (e.classList.contains('no')) return; const b = bOf(+e.dataset.fw); if (!b) return; klick(); const f = ansicht.fid && fOf(ansicht.fid);
    if (f) { ziel = f.id; const ok = safe(() => SIM.firmaUp(b, f.name), false); ziel = 0; if (ok) { sync(false); cache.k = ''; IC.k = ''; ansicht = { r: 'fir', k: 'karte', fid: f.id }; } return render(); }
    return nameV(b); }
  if ((e = T('[data-fb]'))) { klick(); ansicht.mb = ansicht.mb === +e.dataset.fb ? 0 : +e.dataset.fb; return render(); }
  if (!(e = T('[data-fa]')) || e.disabled) return; const a = e.dataset.fa, f = ansicht.fid && fOf(ansicht.fid); klick();
  if (a === 'zur') { ansicht = ansicht.k === 'wahl' && ansicht.fid ? { r: 'fir', k: 'karte', fid: ansicht.fid } : ansicht.k === 'name' && ansicht.fid ? { r: 'fir', k: 'karte', fid: ansicht.fid } : { r: ansicht.r || 'fir', k: 'liste' }; return render(); }
  if (a === 'gruend') { ansicht = { r: 'fir', k: 'wahl', fid: 0 }; return render(); }
  if (a === 'auf' && f) { ansicht = { r: 'fir', k: 'wahl', fid: f.id }; return render(); }
  if (a === 'sehen' && ansicht.mb) return sehen(ansicht.mb);
  if (a === 'los' && ansicht.mb) { raus(ansicht.mb); ansicht.mb = 0; return render(); }
  if (a === 'abk' && ansicht.mb) { abkop(ansicht.mb); ansicht.mb = 0; return render(); }
  if (a === 'anw' && f) { ansicht = { r: 'fir', k: 'wahl', fid: f.id, an: 1 }; return render(); }
  if (a === 'zus' && f) { mergeStadt(f.id, +e.dataset.ff); IC.k = ''; return render(); }
  if (a === 'name' && f) { ansicht = { r: 'fir', k: 'name', fid: f.id, lz: f.logo ? f.logo.z : 0, lc: f.logo ? f.logo.c : 0, nm: null }; return render(); }
  if (a === 'aufl' && f) { ansicht.conf = 1; return render(); }
  if (a === 'nein') { ansicht.conf = 0; return render(); }
  if (a === 'aufl2' && f) { aufloesen(f.id); ansicht = { r: 'fir', k: 'liste' }; return render(); }
  if (a === 'ok') { const name = String(ansicht.nm || '').trim().slice(0, 28);
    if (f) { if (name) { f.name = name; for (const id of f.mem) { const b = bOf(id); if (b && b.firma) b.firma.name = name; } } f.logo = { z: ansicht.lz | 0, c: ansicht.lc | 0 }; cache.k = ''; ansicht = { r: 'fir', k: 'karte', fid: f.id }; return render(); }
    const b = bOf(ansicht.bid); if (!b) return; ziel = 0; const ok = safe(() => SIM.firmaUp(b, name || undefined), false);
    if (ok) { sync(false); cache.k = ''; IC.k = ''; const g = ofB(b); if (g) { g.logo = { z: ansicht.lz | 0, c: ansicht.lc | 0 }; if (name) g.name = name; } ansicht = g ? { r: 'fir', k: 'karte', fid: g.id } : { r: 'fir', k: 'liste' }; } return render(); }
  if (a === 'anfr' && f) { anfragen(f.id); return render(); }
  if (a === 'kauf' && f) { const z = stadtL().find(room); uebernehmen(f.id, z ? z.id : 0); IC.k = ''; ansicht = { r: 'andere', k: 'liste' }; return render(); } }
function menu(o) { o = o || {}; if (!window.ui || !ui._sheet || !S()) return; const F = frei(); if (!F.ok) { toast(F.t); return; } css(); D().frNeu = 0;
  let sc0 = 0; if (zgM && (o.keep || (!o.fid && !o.r && performance.now() - zgM.t < 60000))) { ansicht = zgM.a; sc0 = zgM.a.sc || 0; o = { keep: 1 }; } zgM = null;   /* 32-FIRMA: nach „Zeigen“ an derselben Stelle */
  if (o.fid && fOf(o.fid)) ansicht = { r: fOf(o.fid).own ? 'andere' : 'fir', k: 'karte', fid: o.fid }; else if (o.r && RT[o.r]) ansicht = { r: o.r, k: 'liste' }; else if (!o.keep || !ansicht.r) ansicht = { r: stadtL().length ? 'fir' : 'betr', k: 'liste' };
  tOpen = performance.now(); const nI = ideen().length;
  ui._sheet('firmen', '<h2>' + esc(window.KREATIV && KREATIV.an ? L('Firmen & Betriebe', 'Companies & businesses') : L('Deine Firmen', 'Your companies')) + '</h2><div class="lad-tabs fi-tabs" role="tablist">' + Object.keys(RT).map(k => '<button class="ghost" role="tab" data-rt="' + k + '">' + esc(L(RT[k][0], RT[k][1])) + (k === 'ideen' ? ' <b>' + nI + '</b>' : '') + '</button>').join('') + '</div><div class="lad-wrap t-fi29"><div class="fi29in"></div></div>', null, 'kfit klad kfi32');
  const s = document.getElementById('sheet'); /* 32-SCHRIFT: Größe kommt zentral über --fzg (ui.js SCHRIFT) */ host = s.querySelector('.fi29in'); host.addEventListener('click', onClick);
  s.querySelector('.fi-tabs').onclick = ev => { const b = ev.target.closest('[data-rt]'); if (!b || (ev.isTrusted && performance.now() - tOpen < 350)) return; klick(); ansicht = { r: b.dataset.rt, k: 'liste' }; render(); };
  render(); if (sc0) { let n = 0; const sc = () => { const l = host && host.querySelector('#ladl'); if (!l || !l.isConnected) return; l.scrollTop = sc0; if (Math.abs(l.scrollTop - sc0) > 2 && n++ < 30) requestAnimationFrame(sc); }; sc(); setTimeout(sc, 120); } }
// Reiter „Firmen“ im Fenster „Läden & Betriebe“: nur noch Übersicht, alles Weitere im Firmen-Menü
function tab(w) { css(); const F = frei(), R = F.ok ? liste() : [];
  w.innerHTML = '<div class="fi29in"><div class="fi-kp"><div class="fi-bt"><button class="pri" data-fa="menu"' + (F.ok ? '' : ' disabled') + '><img class="fi-ic" src="' + icon(F.ok ? 0 : 1) + '" alt=""> ' + esc(L('Firmen-Menü öffnen', 'Open the company menu')) + '</button></div>' + (F.ok ? '' : '<p class="fi-h">' + esc(F.t) + '</p>') + '</div>'
    + '<div class="fi-l body" id="ladl">' + (R.length ? R.map(zeile).join('') : leer(L('Noch keine Firma. Gründen kannst du im Firmen-Menü (Firmenschild oben links).', 'No company yet. You can found one in the company menu (company sign, top left).'))) + '</div></div>';
  w.firstElementChild.addEventListener('click', ev => { ev.stopPropagation(); const T = s => ev.target.closest && ev.target.closest(s); let e; if ((e = T('[data-fid]'))) { klick(); return menu({ fid: +e.dataset.fid }); } if ((e = T('[data-fa="menu"]')) && !e.disabled) { klick(); menu(); } }); }

// ---------------------------------------------------------------- Tageslauf + Ereignisse
let sv = null;
function tag() { const s = S(); if (!s) return; if (sv !== s) { sv = s; cache.k = ''; } migrate(); sync(false); safe(askDay); safe(kaufDay); safe(() => rentDay(false)); cache.k = ''; IC.k = ''; /* 32-FIRMA */ safe(frei); if (host && host.isConnected && window.ui && ui.open === 'firmen') safe(render); }
const boot = () => { if (!G.on) return setTimeout(boot, 200); G.on('event', e => { if (!e || !S()) return; if (e.type === 'day') safe(tag); else if (e.type === 'firma' || e.type === 'firmaEnde') { safe(() => { migrate(); sync(false); cache.k = ''; }); } }); safe(() => { if (S() && S().b) migrate(); }); };
boot();
window.FIRMEN = { menu, alleP, /* 51 */ maxVon, /* 55 */ hud, frei, ideen, raus, aufloesen, einsatz, icon, anschl, abkop, anL, anKost, umbenennen, stift, /* 32-NAME */ neuAnfang, neuAnfrage, /* 32-FIRMA */ liste, ofB, info, kann, stufeOk, npcOk, choices, tab, gleich, partnerOf, erbeJung, rentAufT, WAREN, CFG, logo, merge: mergeStadt, loesen, anfragen, uebernehmen,
  dbg: { sync: () => { sync(false); cache.k = ''; }, migrate, rentDay, askDay, stark, D, setZiel: id => { ziel = id; }, partner: (a, b) => partner(fOf(a), fOf(b), 0), kaufDay: () => { D().kd = -99; kaufDay(); }, kaufChoices, fusionBrief: () => { D().ad = -99; D().bd = -99; askDay(); } } };
})();
