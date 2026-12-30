// Fogwick 1985 – Flächen im Spiel (E3/E4): Texte (DE/EN) und Flächen-Fenster (Tipp auf eine Fläche).
// Kern: js/flaechen.js (window.FLAECHE) · Grafik: js/flaechen-art.js · Logik-Haken: sim.js (FLAECHE) · Malen: ui.js PLAN (zwei Tipps + Griffe).
(() => {
'use strict';
// ---------- Texte (müssen vor dem Spielstart da sein: Baumenü, Meldungen) ----------
const DE = {
  s_b_weide: 'Weide', s_b_forst: 'Forst', s_b_marktfl: 'Wochenmarkt', s_b_park_mal: 'Park', s_b_fl_ab: 'Fläche abreißen',
  s_d_park: 'Start-Park 2×2. Danach wächst er durch Anbauen – mit Bänken, Teich, Pavillon. Macht alle ringsum zufriedener.',
  s_d_feld: 'Zwei Tipps: Startpunkt, dann am Griff ziehen. Braucht einen Hof in der Nähe.',
  s_d_weide: 'Eingezäunte Wiese für Kühe (Milch, Fleisch) oder Schafe (Wolle). Tierart wählen, Herde kaufen – gehört zu einem Hof in der Nähe.',   /* 32-HOF */
  s_d_forst: 'Ein Stück Wald: Bäume, Pilze, später Hochsitz und Holzstapel. Grün und leise.',
  s_d_marktfl: 'Gepflasterter Platz mit Marktständen. Bringt Leben – und etwas Lärm.',
  s_d_park_mal: 'Vom Park aus ziehen: neue Felder wachsen an den Park an.', s_d_fl_ab: 'Rechteck über eine Fläche ziehen: diese Felder werden wieder Wiese.',
  s_fl_park: 'Park', s_fl_feld: 'Feld', s_fl_weide: 'Weide', s_fl_forst: 'Forst', s_fl_markt: 'Wochenmarkt', s_fl_beet: 'Blumenbeet',
  s_fl_neu: '{b} angelegt ({n}/{m} Felder).', s_fl_an: '{b} wächst: {n}/{m} Felder.',
  s_b_sportfl: 'Sportgelände', s_d_sportfl: 'Zwei Tipps, mindestens 3 breit: ein Bolzplatz, der zum Tal-Stadion wächst. Hier entsteht ein Verein.',   /* SPORT */
  s_b_eisfl: 'Eis-Gelände', s_d_eisfl: 'Zwei Tipps, mindestens 3 breit: Natureisplatz im Winter, später Kunsteisbahn und Eishalle.',
  s_fl_sport: 'Sportgelände', s_fl_eis: 'Eis-Gelände', s_sp_kap2: 'Diese Stufe gibt es ab Kapitel 2.', s_sp_kap3: 'Diese Stufe gibt es ab Kapitel 3.',
};
const EN = {
  s_b_weide: 'Pasture', s_b_forst: 'Woodland', s_b_marktfl: 'Market stalls', s_b_park_mal: 'Park', s_b_fl_ab: 'Remove area',
  s_d_park: 'Starter park 2×2. Then it grows as you add on – benches, pond, gazebo. Makes everyone nearby happier.',
  s_d_feld: 'Two taps: starting point, then drag the handle. Needs a farm nearby.',
  s_d_weide: 'A fenced meadow for cows (milk, meat) or sheep (wool). Choose the animals, buy a herd – belongs to a farm nearby.',   /* 32-HOF */
  s_d_forst: 'A patch of woodland: trees, mushrooms, later a deer stand and log piles. Green and quiet.',
  s_d_marktfl: 'A paved square with market stalls. Brings life – and a little noise.',
  s_d_park_mal: 'Drag out from the park: new tiles grow onto it.', s_d_fl_ab: 'Drag a rectangle over an area: those tiles turn back into grass.',
  s_fl_park: 'Park', s_fl_feld: 'Field', s_fl_weide: 'Pasture', s_fl_forst: 'Woodland', s_fl_markt: 'Market stalls', s_fl_beet: 'Flower bed',
  s_fl_neu: '{b} laid out ({n}/{m} tiles).', s_fl_an: '{b} grows: {n}/{m} tiles.',
  s_b_sportfl: 'Sports ground', s_d_sportfl: 'Two taps, at least 3 wide: a kickabout field that grows into a valley stadium. A club starts here.',   /* SPORT */
  s_b_eisfl: 'Ice rink', s_d_eisfl: 'Two taps, at least 3 wide: a frozen meadow in winter, later a refrigerated rink and an ice arena.',
  s_fl_sport: 'Sports ground', s_fl_eis: 'Ice rink', s_sp_kap2: 'This level unlocks in Chapter 2.', s_sp_kap3: 'This level unlocks in Chapter 3.',
};
if (window.I18N) { Object.assign(I18N.de, DE); Object.assign(I18N.en, EN); }

// ---------- Flächen-Fenster ----------
const $ = id => document.getElementById(id), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const en = () => window.LANG === 'en', L = (d, e) => en() ? e : d, fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, en() ? ',' : '.');
const TOOL = { park: 'park_mal', feld: 'feld', weide: 'weide', forst: 'forst', markt: 'marktfl', beet: null, sport: 'sportfl', eis: 'eisfl', campus: 'campusfl' };   /* SPORT */ /* 29-SCHULE */
const THUMB = { park: 'park', feld: 'feld', weide: 'weide', forst: 'forst', markt: 'marktfl', beet: 'flowers', sport: 'sportfl', eis: 'eisfl', campus: 'campusfl' };
const STUFE = typ => typ === 'park' ? [L('Wiese mit Brunnen', 'Lawn with fountain'), L('mit Blumenbeeten', 'with flower beds'), L('mit Laternen und Pavillon', 'with lamps and gazebo'), L('mit Tor', 'with a gate')]
  : typ === 'sport' ? [L('Bolzplatz', 'Kickabout field'), L('Sportplatz mit Vereinsheim', 'Sports ground with clubhouse'), L('Sportanlage mit Tribüne und Flutlicht', 'Sports park with stand and floodlights'), L('Tal-Stadion', 'Valley Stadium')]
  : typ === 'eis' ? [L('Natureisplatz', 'Frozen meadow rink'), L('Eisplatz mit Bande', 'Ice rink with boards'), L('Kunsteisbahn', 'Refrigerated rink'), L('Eishalle „Frostlight Arena“', 'Ice arena “Frostlight Arena”')] : typ === 'campus' && window.CAMPUS ? CAMPUS.stufen() /* 29-SCHULE */ : null;
const HS = { fussball: L0 => L0('Fußball', 'Soccer'), football: L0 => L0('Football', 'Football'), baseball: L0 => L0('Baseball', 'Baseball') };   /* SPORT: Hauptsport */
let cur = 0, t0 = 0, sure = 0;
function open(id, refresh) {
  const I = window.SIM && SIM.flInfo && SIM.flInfo(id); if (!I) { if (refresh) ui.close(); return; }
  const S = window.G.S, ex = (window.ui && ui._bm) || null, thumb = ex ? ex.thumb(THUMB[I.typ] || 'park') : '';
  const au = I.au.length && window.auImg ? '<h3>' + esc(t('s_bi_aus')) + '</h3><div class="klgl kaul">' + I.au.map(a => '<i class="' + (a[1] > 0 ? 'p' : 'm') + '"><span>' + auImg(a[0]) + ' ' + esc(t('s_ak_' + a[0])) + '</span><u>' + (a[1] > 0 ? '+' : '−') + String(Math.abs(+a[1].toFixed(1))).replace('.', window.LANG === 'en' ? '.' : ',') /* 48-FEHLER */ + ' · ' + esc(L(a[2] + ' Felder', a[2] + ' tiles')) + '</u></i>').join('') + '</div>' + (window.I18N && I18N.de.s_wk_leg ? '<p class="sm mut kwkleg">' + esc(t('s_wk_leg')) + '</p>' : '') : '';   // KLEIN: Legende zur Karten-Ansicht wie bei Gebäuden (ui.js // WIRKUNG)
  const lines = [L('Größe: {n} von {m} Feldern', 'Size: {n} of {m} tiles').replace('{n}', I.n).replace('{m}', I.max) + (I.alt ? L(' (alter Bestand)', ' (grandfathered)') : ''),
    L('Stufe {l} von 4', 'Level {l} of 4').replace('{l}', I.lv) + (STUFE(I.typ) ? ' · ' + STUFE(I.typ)[I.lv - 1] : '')];
  if (I.up) lines.push(L('Unterhalt: {g} G im Monat', 'Upkeep: {g} G a month').replace('{g}', fmt(I.up)));
  const fo = I.typ === 'sport' && window.FLAECHE ? FLAECHE.get(id) : null, hs = fo ? fo.hs || 'fussball' : '', kap = window.KREATIV && KREATIV.an ? 3 /* 48-FEHLER */ : +(S.flags && S.flags.kapitel) || 1;   /* SPORT */
  const hsOk = ['fussball'].concat(kap >= 2 ? ['football'] : [], kap >= 3 ? ['baseball'] : []);
  if (fo) lines.push(L('Hauptsport: {s}', 'Main sport: {s}').replace('{s}', HS[hs](L)));
  const hz = window.HOFFELD && HOFFELD.flZeilen(id, I);   // 29-H2: „Bestellt von Hof Hartley 36 (60 %) · …“, Brach-Rest
  const cz = window.CAMPUS && CAMPUS.flZeilen(id); if (cz) lines.push(...cz);   // 29-SCHULE: Studenten, Halls, Studienjahr, nächste Stufe
  const pz = I.typ === 'markt' && window.HPLATZ && HPLATZ.flZeilen(id); if (pz) lines.push(...pz);   /* HPLATZ: Platz-Stufe, Tanne, Einwohner */
  if (hz) lines.push(...hz); else if (I.ertrag) lines.push(I.brach ? L('Liegt brach: kein Hof in der Nähe (höchstens 8 Felder).', 'Lying fallow: no farm nearby (8 tiles at most).') : L('Ertrag: {n} Ware im Monat', 'Yield: {n} goods a month').replace('{n}', fmt(I.ertrag)));
  const up = I.ausbau, poor = up != null && S.gold < up;
  const h = '<div class="kbw kflw"><div><div class="who"><img src="' + thumb + '" alt=""><div><h2>' + esc((window.TIERE && TIERE.tierName(window.FLAECHE && FLAECHE.get(id))) || I.name) /* 32-HOF */ + '</h2><p class="sm mut">' + esc(t('s_d_' + (TOOL[I.typ] === 'park_mal' ? 'park' : TOOL[I.typ] || 'park'))) + '</p></div></div>' + lines.map(l => '<p>' + esc(l) + '</p>').join('') + (I.typ === 'weide' && window.TIERE ? TIERE.karte(id) : '') /* 32-HOF */ + (ui.statFlPh ? ui.statFlPh(id) : '') /* STAT */ + au + '</div>' +
    '<div class="row">' + (up != null ? '<button id="flup" class="pri" data-cost="' + up + '">' + esc(L('Ausbauen · {g} G', 'Upgrade · {g} G').replace('{g}', fmt(up))) + '</button>' : '<button class="ghost" disabled>' + esc(I.lv < 4 && I.typ === 'campus' ? L('Ausbau noch gesperrt', 'Upgrade locked for now') /* 29-SCHULE */ : L('Höchste Stufe', 'Top level')) + '</button>') +
    (TOOL[I.typ] ? '<button id="flgrow" class="ghost">' + esc(I.n >= I.max && I.ausbau != null ? L('Erweitern (mit Ausbau)', 'Expand (with upgrade)') : L('Erweitern', 'Expand'))   /* MARKTZUG */ + '</button>' : '') +
    (fo && hsOk.length > 1 ? '<button id="flhs" class="ghost">' + esc(L('Hauptsport wechseln', 'Change main sport')) + '</button>' : '') +   /* SPORT */
    (window.HOFFELD && HOFFELD.manOf && HOFFELD.manOf(id).length ? '<button id="fllos" class="ghost">' + esc(HOFFELD.T('h32_los')) + '</button>' : '') /* 32-FELD */ + '<button id="flcut" class="ghost">' + esc(L('Teil abreißen', 'Remove part')) + '</button><button id="fldel" class="' + (sure ? 'pri' : 'ghost') + '">' + esc(sure ? L('Wirklich ganz abreißen?', 'Really remove all?') : L('Ganz abreißen', 'Remove all')) + '</button></div></div>';
  const body = $('sheet') && $('sheet').querySelector('.body');
  if (refresh && ui.open === 'fl' && body) { if (body._h === h) return; body.innerHTML = h; body._h = h; } else { t0 = performance.now(); ui._sheet('fl', '<div class="body">' + h + '</div>', { fl: id }, 'kfit'); const b2 = $('sheet').querySelector('.body'); if (b2) b2._h = h; }
  cur = id; ui.flCur = id; /* 29-H2: Karte zeigt die Höfe dieser Fläche */ if (ui.statFill) ui.statFill();   // STAT
  const guard = f => ev => { if (ev && ev.isTrusted && performance.now() - t0 < 450) return; f(); };
  const B = (k, f) => { const e = $(k); if (e) e.onclick = guard(f); };
  if (I.typ === 'weide' && window.TIERE) TIERE.binde(id, guard, () => open(id, true));   /* 32-HOF: Tierwahl, Kaufen, Wechseln */
  B('flup', () => { if (SIM.flAusbau(id)) { window.SND && SND.play && SND.play('klick'); } open(id, true); });
  B('flgrow', () => { const I2 = SIM.flInfo(id); if (!I2) return; if (I2.n >= I2.max && I2.ausbau == null) return ui.toast(L('Die Fläche hat schon die größte Stufe.', 'The area is already at its largest level.')); ui.close(); const tl = TOOL[I2.typ]; setTimeout(() => { ui._bm.pickTool(tl); setTimeout(() => { if (window.PLAN && PLAN.greif && window.G && G.tool === tl) PLAN.greif(id); }, 30); }, 30); });   // MARKTZUG: gleich Griffe an der Fläche – ziehen, Stufen-Grenze wird beim Ziehen gezeigt
  B('flhs', () => { const o = window.FLAECHE && FLAECHE.get(id); if (!o) return; const i = hsOk.indexOf(o.hs || 'fussball'); SIM.flHs(id, hsOk[(i + 1) % hsOk.length]); open(id, true); });   /* SPORT */
  B('fllos', () => { if (HOFFELD.loesen(id)) ui.toast(HOFFELD.T('h32_gelost')); open(id, true); });   /* 32-FELD */
  B('flcut', () => { ui.close(); setTimeout(() => { ui._bm.pickTool('fl_ab'); if (window.PLAN) PLAN.flId = id; }, 30); });
  B('fldel', () => { if (!sure) { sure = 1; open(id, true); setTimeout(() => { if (sure) { sure = 0; if (ui.open === 'fl' && cur === id) open(id, true); } }, 4000); return; } sure = 0; const I2 = SIM.flInfo(id); if (!I2) return ui.close();
    const r = SIM.flAbriss(I2.box[0], I2.box[1], I2.box[2], I2.box[3], { id }); ui.close(); if (r && r.felder) ui.toast(L('{b} abgerissen · +{g}\u00a0G', '{b} removed · +{g}\u00a0G').replace('{b}', I2.name).replace('{g}', fmt(r.erstattung || 0)), true); });
  clearInterval(open.iv); open.iv = setInterval(() => { if (ui.open !== 'fl' || cur !== id) return clearInterval(open.iv); open(id, true); }, 1200);
}
const st = document.createElement('style'); st.textContent = '#sheet .kbw.kflw{display:block!important}#sheet .kflw .who img{width:56px;height:56px;flex:0 0 56px;object-fit:contain;image-rendering:pixelated}#sheet .kflw .row{margin-top:8px;display:flex;flex-wrap:wrap;gap:6px}#sheet .kflw .row button{flex:1 1 40%;min-height:46px}#sheet .kflw p{margin:3px 0}';
document.head.appendChild(st);
const boot = () => { if (!window.ui || !ui._sheet) return setTimeout(boot, 50); ui.flInfo = id => { sure = 0; open(id); }; };
boot();
})();

// ---------- 32-FELD: „Ausbauen + alles bauen“ beim Malen – Fläche gleich auf die nötige Stufe (auch mehrere), Hof/Kuhstall mit, ein Preis, ein Tipp ----------
// ui.js PLAN ruft FELD32.plan() bei jedem Ziehen (statt nur +1 Stufe), FELD32.knopf() für die Beschriftung, FELD32.run() beim Tipp. Leiste: Text oben, zwei Knöpfe nebeneinander darunter.
(() => {
'use strict';
const en = () => window.LANG === 'en', L = (d, e) => en() ? e : d, fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, en() ? ',' : '.'), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fx = (s, o) => { for (const k in o) s = s.split('{' + k + '}').join(o[k]); return s; };
const sum = a => a.reduce((p, q) => p + q, 0);
const bName = b => { try { return SIM.bn(b); } catch (e) { return ''; } };
function plan(typ, a, c, R) { const F = window.FLAECHE; if (!F || !R || !typ || typ === 'campus' || typ === 'beet') return null; const d = F.FLDEF[typ]; if (!d || !d.lvKosten) return null;
  const S = G.S, kap = window.KREATIV && KREATIV.an ? 3 /* 48-FEHLER */ : +(S.flags && S.flags.kapitel) || 1, maxLv = typ === 'sport' || typ === 'eis' ? Math.min(4, Math.max(2, kap + 1)) : typ === 'markt' && window.HPLATZ ? HPLATZ.maxLv() /* HPLATZ: Einwohner-Grenze */ : 4;
  const P = k => F.pruefen(typ, a[0], a[1], c[0], c[1], { frei: SIM.flFrei, lvPlus: k });
  const R0 = P(0), lv0 = R0.glv || 1, kMax = Math.max(0, maxLv - lv0), Rf = kMax ? P(kMax) : R0; let k = 0, Rk = R0; while (k < kMax && Rk.erlaubt < Rf.erlaubt) { k++; Rk = k === kMax ? Rf : P(k); }
  const ids = (Rk.gids || []).slice().sort((p, q) => F.get(q).lv - F.get(p).lv), id = ids[0] || 0, f = id && F.get(id), n0 = f ? f.n : Math.min(R0.erlaubt, d.max[0]), lvS = f ? f.lv : 1;
  const ak = []; for (let i = 0; i < k; i++) ak.push(Math.round(d.lvKosten[lvS - 1 + i] * Math.max(1, Math.sqrt(n0 / d.wirk.nRef))));
  let B = null; if ((typ === 'feld' || typ === 'weide') && window.HOFFELD && HOFFELD.bedarf) { const MW = F.MW, cells = Rk.felder.slice(); for (const g of Rk.gids || []) for (const i of F.zellen(g)) cells.push([i % MW, (i / MW) | 0]); try { B = HOFFELD.bedarf(typ, cells, Rk.gids || [], Rk.n); } catch (e) { B = null; } }
  const hk = B && !B.gesperrt && !B.kein && B.kosten ? sum(B.kosten) : 0, hofUp = hk > 0, fk = Rk.erlaubt * d.kostenFeld, flK = sum(ak);
  const zeig = k > 0 || hofUp, plus = Rk.erlaubt - R.erlaubt;
  // Hinweis-Text für die Leiste (ehrlich: was fehlt, warum)
  const h = []; if (k > 0) h.push(fx(L('Rot: +{n} Felder brauchen Stufe {l}', 'Red: +{n} tiles need level {l}'), { n: Math.max(0, plus), l: lv0 + k }));
  else if (R.ab.length && lv0 >= maxLv) h.push(lv0 >= 4 ? L('Rot: größer geht nicht', 'Red: maximum size') : typ === 'markt' && window.HPLATZ ? HPLATZ.popText(lv0 + 1) /* HPLATZ */ : L('Rot: nächste Stufe erst im nächsten Kapitel', 'Red: next level in the next chapter'));
  if (B) { const hn = B.b ? bName(B.b) : ''; if (B.kein) h.push(typ === 'feld' ? L('kein Hof in der Nähe (8 Felder) – Feld liegt brach', 'no farm nearby (8 tiles) – field lies fallow') : L('kein Hof/Kuhstall in der Nähe (8 Felder)', 'no farm/dairy nearby (8 tiles)'));
    else if (B.gesperrt) h.push(typ === 'feld' ? fx(L('{b} schafft nicht alles und baut selbst aus (Pächter) – Rest liegt brach', '{b} can’t till it all and upgrades itself (tenant) – the rest lies fallow'), { b: hn }) : fx(L('{b} hat keinen freien Weide-Platz', '{b} has no free pasture slot'), { b: hn }));
    else if (hofUp) h.push(typ === 'feld' ? fx(L('{b} bestellt nur {c} → Stufe {l}', '{b} only tills {c} → level {l}'), { b: hn, c: HOFFELD.CAP[B.von - 1], l: B.bis }) : fx(L('{b} braucht Stufe {l} für einen Weide-Platz', '{b} needs level {l} for a pasture slot'), { b: hn, l: B.bis }));
    if (B.rest > 0 && !B.kein && !B.gesperrt && typ === 'feld') h.push(fx(L('{n} Felder bleiben trotzdem brach (zweiter Hof nötig)', '{n} tiles still lie fallow (second farm needed)'), { n: B.rest })); }
  if (typ === 'markt' && window.HPLATZ) h.push(HPLATZ.vorschau(Rk.n));   /* HPLATZ: Stufen-Zeile beim Ziehen */
  return { f32: 1, zeig, id, k, lv2: lv0 + k, plus: Math.max(0, plus), ak: flK, akL: ak, hk, B: hofUp ? B : null, felder: Rk.erlaubt, fk, kosten: flK + hk + fk, hint: h.length ? ' · ' + h.join(' · ') : '',
    cnt: zeig ? fx(L(' · +{n} mit Ausbau', ' · +{n} with upgrade'), { n: Math.max(0, plus) }) : '' }; }
// Beschriftung: Kombi-Knopf zweizeilig, Preis aufgeschlüsselt; zu teuer → data-cost (grau + „Es fehlen X G“, Tipp = Ziel-Rechner)
function knopf(ba, A) { if (!ba) return; ba.hidden = !(A && A.zeig); if (ba.hidden) return; const was = [];
  if (A.k) was.push(fx(L('Fläche Stufe {l}', 'Area level {l}'), { l: A.lv2 })); if (A.B) was.push(fx(L('{b} Stufe {l}', '{b} level {l}'), { b: bName(A.B.b), l: A.B.bis }));
  const teile = (A.ak ? [fmt(A.ak)] : []).concat(A.hk ? [fmt(A.hk)] : []).concat([fmt(A.fk)]);
  const h = '<b>' + esc(fx(L('Ausbauen + alles bauen ({n} Felder)', 'Upgrade + build all ({n} tiles)'), { n: A.felder })) + '</b><small>' + esc(was.join(' + ') + ': ' + teile.join('\u00a0G + ') + '\u00a0G' + (teile.length > 1 ? ' = ' + fmt(A.kosten) + '\u00a0G' : '')) + '</small>';
  if (ba._h !== h) { ba.innerHTML = h; ba._h = h; } ba.disabled = false; if (ba.dataset.cost !== String(A.kosten)) ba.dataset.cost = A.kosten; }
function bauText(R) { return fx(L('Bauen ({n} Felder · {g}\u00a0G)', 'Build ({n} tiles · {g}\u00a0G)'), { n: R.erlaubt, g: fmt(R.kosten) }); }
function run(A, typ, a, c) { const S = G.S; if (S.gold < A.kosten) { ui.toast(fx(L('Es fehlen {g}\u00a0G', '{g}\u00a0G missing'), { g: fmt(Math.ceil(A.kosten - S.gold)) })); return null; }
  let id = A.id; if (!id && A.k) { const r = SIM.flMalen(typ, a[0], a[1], c[0], c[1]); if (!r || !r.ids || !r.ids.length) return null; id = r.ids[0]; }
  for (let i = 0; i < A.k; i++) if (!SIM.flAusbau(id)) break;
  SIM.flMalen(typ, a[0], a[1], c[0], c[1]);
  const nid = SIM.flAt(a[0], a[1]) || id || (A.id || 0);
  if (A.B && window.HOFFELD) HOFFELD.hofAusbau(A.B);
  const f = nid && FLAECHE.get(nid); if (f) { let z = ''; if (window.HOFFELD && (f.typ === 'feld' || f.typ === 'weide')) { const C = HOFFELD.rechne(true), q = C && C.z[nid] || [], n = q.reduce((p, x) => p + x[1], 0);
      z = f.typ === 'weide' ? (q.length ? L(' · Hof zugeordnet', ' · farm assigned') : L(' · noch kein Hof', ' · no farm yet')) : n >= f.n ? L(' · alles bestellt', ' · all tilled') : fx(L(' · {n} brach', ' · {n} fallow'), { n: f.n - n }); }
    ui.toast(fx(L('{b} auf Stufe {l}: {n}/{m} Felder', '{b} now level {l}: {n}/{m} tiles'), { b: SIM.flName(f.typ), l: f.lv, n: f.n, m: FLAECHE.maxOf(nid) }) + z, true); }
  return { id: f ? nid : 0 }; }
window.FELD32 = { plan, knopf, bauText, run };
// Leiste: Text oben über die ganze Breite, darunter „Bauen“ und „Ausbauen + alles bauen“ nebeneinander, „Fertig“ daneben – nichts ragt aus dem Bild
const st = document.createElement('style'); st.textContent = '#tbar:has(#flaus:not([hidden])){flex-wrap:wrap!important;width:min(calc(100vw - 16px),760px)!important;max-width:calc(100vw - 16px)!important;justify-content:stretch!important}' +
  '#tbar:has(#flaus:not([hidden])) .txt{flex:1 1 calc(100% - 50px)!important;max-width:none!important}#tbar:has(#flaus:not([hidden])) #tbhint{white-space:normal}' +
  '#tbar:has(#flaus:not([hidden])) #fldok,#tbar:has(#flaus:not([hidden])) #flaus{flex:1 1 0!important;min-width:0!important;white-space:normal!important;min-height:48px;line-height:1.1;padding:4px 8px!important;letter-spacing:0!important}' +
  '#tbar:has(#flaus:not([hidden])) #tbdone{flex:0 0 auto!important;min-height:48px}#flaus b{display:block;font-weight:400}#flaus small{display:block;font-size:14px;opacity:.9;margin-top:2px}' +
  '#tbar:has(#flaus:not([hidden])) #w32ta{flex:0 0 auto!important}@media (max-width:620px){#tbar:has(#flaus:not([hidden])) #fldok,#tbar:has(#flaus:not([hidden])) #flaus{flex:1 1 100%!important;order:5}#tbar:has(#flaus:not([hidden])) #tbdone{margin-left:auto}}@media (max-width:520px){#tbar:has(#flaus:not([hidden])) #flaus{flex:1.8 1 0!important}#tbar:has(#flaus:not([hidden])) #tbdone{padding:4px 8px!important}}';
document.head.appendChild(st);
})();
