// Fogwick – Rosies Aufgabenbrett (Endlos-Spiel und zwischen Kapiteln): immer 3 offene Aufträge, neue kommen nach, wenn einer erledigt ist.
// Arten: Bewohner-Wünsche, Rosies Aufträge, Meilensteine, kleine Ereignisse. Fortschritt nur über Zählwerte (speicherbar), Texte DE/EN mit Spielername.
(() => {
'use strict';
const L = (de, en) => ({ de, en }), tx = o => window.pName((o && (o[window.LANG] || o.de)) || '');
const G = () => window.G, S = () => G().S, stat = k => S().stat[k] || 0, cnt = ts => S().b.filter(b => ts.includes(b.t) && !b.closed).length + (window.SIM && SIM.flCount ? SIM.flCount(ts) : 0);   // FLAECHE
const SHOPS0 = ['kiosk', 'gemischt', 'baeckerei', 'metzgerei', 'supermarkt', 'baumarkt', 'moebelhaus', 'videothek', 'imbiss', 'cafe', 'wirtshaus', 'eisdiele'];
const cntL = () => S().b.filter(b => SHOPS.includes(b.t) && !b.abriss).length + (window.SIM && SIM.flCount ? SIM.flCount(SHOPS) : 0);   /* 32-LAEDEN */
const SHOPS = new Proxy(SHOPS0, { get(t, k) { if (k === 'includes') return tp => { try { const d = window.SIM && SIM.BDEF && SIM.BDEF[tp]; if (d && !d.hidden && (d.cat === 'shops' || d.cat === 'food')) return true; } catch (e) { /* egal */ } return t.includes(tp); }; return t[k]; } });   // 31-FIX: alle Läden und Lokale zählen (auch Blumenladen, Apotheke, Pizzeria …)
// Arten: pick(stadt) → Parameter oder null (passt gerade nicht) · prog(a) → [jetzt, ziel] · Texte
const TYPES = {
  wunsch: { kind: 'wunsch', pick: c => c.wishes ? { n: Math.min(3, 1 + (c.pop / 30 | 0)), base: stat('wishes') + stat('boardWishes') } : null, prog: a => [stat('wishes') + stat('boardWishes') - a.base, a.n],
    t: L('Wünsche erfüllen', 'Grant wishes'), g: L('Die Leute hoffen auf dich: Erfülle {n} Bewohner-Wünsche (Wunschbrett im Rathaus).', 'People are counting on you: grant {n} residents\u2019 wishes (wish board at the town hall).') },
  laeden: { kind: 'rosie', pick: c => c.pop >= 8 && cntL() < Math.max(3, c.pop / 10) ? { n: c.pop >= 40 ? 3 : 2, base: cntL(), v2: 1 } : null, prog: a => [cntL(), (a.base || 0) + a.n],   /* 48: zählt alle Läden im Ort, auch die von vor dem Auftrag (vorher „0/3“ trotz Kiosk) */   /* 32-LAEDEN: auch Läden mit „Pächter gesucht“ zählen; bei schon vielen Läden kommt die Aufgabe nicht */
    t: L('Mehr Läden', 'More shops'), g: a => { const z = (a.base || 0) + a.n; return L('Rosie: „Ein Ort lebt von seinen Läden.“ Sorge für insgesamt ' + z + ' Läden und Lokale im Ort.', 'Rosie: “A town lives on its shops.” Bring the town to ' + z + ' shops and eateries in total.'); } },
  baeume: { kind: 'rosie', pick: () => ({ n: 20, base: stat('built_baum') + stat('built_pine') + stat('built_bush') }), prog: a => [stat('built_baum') + stat('built_pine') + stat('built_bush') - a.base, a.n],
    t: L('Grünes Fogwick', 'Green Fogwick'), g: L('Die Kinder fragen nach Schatten zum Spielen: Pflanze {n} Bäume oder Büsche.', 'The children are asking for shade to play in: plant {n} trees or bushes.') },
  autohaus: { kind: 'rosie', pick: c => !cnt(['autohaendler']) && c.pop >= 15 ? { n: 1 } : null, prog: () => [cnt(['autohaendler']), 1],
    t: L('Der erste Autohändler', 'The first car dealer'), g: L('Die Pendler träumen vom eigenen Wagen. Baue einen Autohändler.', 'The commuters dream of their own car. Build a car dealer.') },
  unfall: { kind: 'rosie', pick: c => c.pop >= 12 ? { n: 5, d0: S().day, u0: stat('unfall') } : null, prog: a => { if (stat('unfall') !== a.u0) { a.u0 = stat('unfall'); a.d0 = S().day; } return [Math.min(a.n, S().day - a.d0), a.n]; },
    t: L('Sicher durch die Woche', 'A safe week'), g: L('5 Tage ohne Unfall. Ein Arzt und gute Wege helfen.', '5 days without an accident. A doctor and good roads help.') },
  pop: { kind: 'meilenstein', pick: c => { const z = (window.LEITER ? LEITER.SCHRITTE : [30, 50, 75, 100, 150, 200]) /* 69-LEITER: gleiche Zahlen wie die Freischaltungen */.find(v => v > c.pop + 3 && !(window.DEMO && DEMO.on && v > DEMO.CAP)); /* DEMO */ return z ? { n: z } : null; }, prog: a => [S().people.length, a.n],
    t: L('Meilenstein: {n} Einwohner', 'Milestone: {n} residents'), g: L('Fogwick wächst! Erreiche {n} Einwohner.', 'Fogwick is growing! Reach {n} residents.') },
  gebiet: { kind: 'meilenstein', pick: () => window.GEBIET && GEBIET.count && GEBIET.count() < 1 ? { n: 1 } : null, prog: () => [window.GEBIET && GEBIET.count ? GEBIET.count() : 0, 1],
    t: L('Erstes Gebiet erweitern', 'Expand your first area'), g: L('Hinter dem Nebel liegt mehr Land. Erweitere das Gebiet zum ersten Mal.', 'There is more land beyond the fog. Expand the area for the first time.') },
  konzert: { kind: 'ereignis', pick: c => c.pop >= 15 && !cnt(['park']) ? null : c.pop >= 15 ? { n: 1, base: stat('fest') } : null, prog: a => [stat('fest') - a.base, 1],
    t: L('Rockkonzert im Park', 'Rock concert in the park'), g: L('Eine Band aus der Stadt will im Park spielen! Richte im Rathaus ein Fest aus.', 'A band from the city wants to play in the park! Hold a festival at the town hall.') },
  gewitter: { kind: 'ereignis', pick: () => gewitterPick(), prog: a => a.ids ? [a.ids.filter(id => { const b = S().b.find(x => x.id === id); return !b || !b.dark; }).length, a.ids.length] : [stat('built_lamp') - a.base, a.n],   // K1 NEU (E1): echte dunkle Laternen richten; alter Auftrag ohne ids zählt nach alter Regel
    t: KB('gewitterT', L('Gewitter: Laternen dunkel', 'Storm: lamps gone dark')), g: a => a.ids ? KB('gewitterG', L('Das Gewitter hat {n} Laternen erwischt. Tippe die dunklen Laternen an und lass sie richten.', 'The storm caught {n} street lamps. Tap the dark lamps and have them fixed.')) : L('Ein Gewitter hat die Straßenlampen zerstört. Stelle {n} neue Laternen auf.', 'A storm has knocked out the street lamps. Put up {n} new lamps.') },
  einbruch: { kind: 'ereignis', pick: c => c.pop >= 20 && polLv() < polMax() ? { n: 1, lv: polLv() } : null, prog: a => [polLv() > a.lv ? 1 : 0, 1],
    t: L('Einbruchserie', 'A string of burglaries'), g: a => a.lv ? L('Nachts wird eingebrochen! Baue die Polizei auf Stufe {s} aus.', 'Burglaries at night! Upgrade the police to level {s}.') : L('Nachts wird eingebrochen! Baue eine erste Polizeiwache.', 'Burglaries at night! Build a first police station.') },
  // Polizei schon ganz ausgebaut → statt „ausbauen“ mehr Licht an dunklen Ecken
  streife: { kind: 'ereignis', pick: c => c.pop >= 20 && polLv() >= polMax() ? { n: 3, base: stat('built_lamp') } : null, prog: a => [stat('built_lamp') - a.base, a.n],
    t: L('Streife verstärken', 'Step up the patrols'), g: L('Einbrecher meiden das Licht: Stelle {n} Laternen an dunkle Ecken.', 'Burglars avoid the light: put up {n} lamps in dark corners.') },
  zirkus: { kind: 'ereignis', pick: c => c.pop >= 25 ? { n: 3, d0: S().day } : null, prog: a => { if (S().herz < 55) a.d0 = S().day; return [Math.min(a.n, S().day - a.d0), a.n]; },
    t: L('Der Zirkus kommt', 'The circus is coming'), g: L('Der Zirkus kommt nur in fröhliche Orte: Halte das Herz des Tals 3 Tage über 55 %.', 'The circus only visits happy towns: keep the Heart of the Valley above 55 % for 3 days.') },
};
// K1 NEU (Paket E): Gewitter nur am Morgen nach einer Regen-Nacht und nur bei mindestens 3 Laternen; nie Wilmas Laterne (≤ 4 Felder zur Haltestelle)
function KB(k, d) { const K = window.K1NEU && K1NEU.brett; return (K && K[k]) || d; }
function gewitterPick() { const s = S(), B = st(), h = s.time * 24; if (h < 6 || h > 11 || B.regenNacht !== s.day - 1) return null; const bs = s.b.find(b => b.t === 'bushalt');
  const lamps = s.b.filter(b => b.t === 'lamp' && !b.closed && !b.dark && !(bs && Math.abs(b.x - bs.x) + Math.abs(b.y - bs.y) <= 4)); if (lamps.length < 3) return null;
  const pick = lamps.sort(() => Math.random() - 0.5).slice(0, 3); for (const b of pick) { b.dark = s.day; try { window.VIEW && VIEW.changed('b', b); } catch (e) { /* egal */ } } return { n: pick.length, ids: pick.map(b => b.id) }; }
function gewitterSlow() { const s = S(), B = st(), h = s.time * 24; if (s.rainT > 0 && (h >= 20 || h < 6)) B.regenNacht = h < 12 ? s.day - 1 : s.day;   // Regen in der Nacht merken
  for (const a of B.open.slice()) if (a.type === 'gewitter' && a.ids && !a.rep && s.day - a.born >= 3)   /* REP-Aufträge (Reparatur-Dienst) regelt reparatur.js */ { for (const id of a.ids) { const b = s.b.find(x => x.id === id); if (b && b.dark) { b.dark = 0; try { window.VIEW && VIEW.changed('b', b); } catch (e) { /* egal */ } } } B.open = B.open.filter(x => x !== a); window.ui && ui.toast && ui.toast(tx(KB('nachbarn', L('Die Nachbarn haben die letzte Laterne selbst gerichtet.', 'The neighbours fixed the last lamp themselves.')))); setTimeout(() => fill(), 900); } }   // E4: nach 3 Tagen richten die Nachbarn den Rest – keine Dauer-Strafe
const polLv = () => Math.max(0, ...S().b.filter(b => b.t === 'polizei' && !b.closed).map(b => b.lv || 1)), polMax = () => { const d = G().BDEF.polizei; return d && d.lvs ? d.lvs.length : 1; };
const st = () => S().brett || (S().brett = { open: [], done: 0, seq: 1, on: 0 });
const city = () => ({ pop: S().people.length, wishes: (S().wishes || []).length > 0 || stat('wishes') > 0 });
function make(type) { const T = TYPES[type]; if (!T) return null; const a = T.pick(city()); if (!a) return null; const B = st(), o = Object.assign({ id: B.seq, type, born: S().day }, a); try { const pr = T.prog(o); if (pr[0] >= pr[1]) return null; } catch (e) { return null; } B.seq++; return o; }   // schon erfüllt → nicht anbieten
function fill(prefer) { const B = st(), have = new Set(B.open.map(a => a.type)); for (const ty of prefer || []) { if (B.open.length >= 3) break; if (have.has(ty)) continue; const a = make(ty); if (a) { B.open.push(a); have.add(ty); } }
  const pool = Object.keys(TYPES).filter(k => !have.has(k) && k !== (B.last || '')).sort(() => Math.random() - 0.5); for (const ty of pool) { if (B.open.length >= 3) break; const a = make(ty); if (a) { B.open.push(a); have.add(ty); } } }
const reward = a => { if (a.type === 'ent_wort') return { g: 0, an: 2, h: 0 };   /* ENTSCH: Versprechen bringt Ansehen, kein Fördergeld */
  const p = S().people.length; return { g: Math.round((150 + p * 8) / 10) * 10, an: TYPES[a.type].kind === 'meilenstein' ? 8 : 4, h: TYPES[a.type].kind === 'ereignis' ? 3 : 1 }; };
const view = a => { const T = TYPES[a.type], pr = T.prog(a), r = reward(a), rep = s => { const r = tx(s).split('{n}').join(a.n); return r.charAt(0).toUpperCase() + r.slice(1); }; return { id: a.id, type: a.type, kind: T.kind, title: rep(T.t), goal: rep(typeof T.g === 'function' ? T.g(a) : T.g).split('{s}').join((a.lv || 0) + 1), cur: Math.max(0, Math.min(pr[0], pr[1])), max: pr[1], gold: r.g, an: r.an, herz: r.h }; };
function check() { const g = G(); if (!g || !g.S) return; const B = st(); try { gewitterSlow(); } catch (e) { /* egal */ } if (!B.on) { if (S().flags.free && S().day >= 1) { B.on = 1; fill(['wunsch', 'laeden', 'baeume']); } else return; }
  for (const a of B.open.slice()) { if (a.type === 'einbruch' && a.lv >= polMax()) { const i = B.open.indexOf(a), n = make('streife'); if (n) B.open[i] = n; else B.open.splice(i, 1); continue; }   // alter Spielstand: Polizei war schon voll ausgebaut
    if (!TYPES[a.type]) { B.open.splice(B.open.indexOf(a), 1); continue; } const v = view(a); if (v.cur < v.max) continue; B.open = B.open.filter(x => x !== a); B.done++; B.last = a.type; (B.hist || (B.hist = [])).unshift({ type: a.type, title: v.title, gold: v.gold, day: S().day }); if (B.hist.length > 5) B.hist.length = 5;   /* 31-HAKEN: erledigte Aufträge merken */ S().gold += v.gold; const Ld = S().ledger; Ld.today.s_l_foerder = (Ld.today.s_l_foerder || 0) + v.gold; Ld.month.s_l_foerder = (Ld.month.s_l_foerder || 0) + v.gold; g.debug.fame(v.an, 'brett'); g.addHerz && g.addHerz(v.herz);
    window.ui && ui.toast && ui.toast(window.pName(tx(L('Auftrag erledigt: {t} · +{g}\u00a0G – danke, {name}!', 'Task done: {t} · +{g}\u00a0G – thank you, {name}!')).split('{t}').join(v.title).split('{g}').join(v.gold))); window.SND && SND.play('aufgabe'); setTimeout(() => fill(), 900); }
  if (B.open.length < 3 && !B._f) { B._f = 1; setTimeout(() => { B._f = 0; fill(); }, 1500); } }
setInterval(check, 1000);
window.BRETT = {
  get on() { const g = G(); return !!(g && g.S && st().on); }, get list() { return G() && G().S ? st().open.map(view) : []; }, get done() { return st().done; }, get hist() { return G() && G().S ? (st().hist || []) : []; },
  start(prefer) { const B = st(); if (B.on) return; B.on = 1; fill(prefer); },
  TYPES, L, tx,
};
})();
