// Fogwick – Ruf & Stadtstufen (Etappe 2): Kopfleiste antippbar (Ansehen → Ruf, Datum → Kalender, Einwohner → Stadtstufen, Herz → Zufriedenheit),
// 5 Rufe + versteckter Geheimnis-Ruf mit kleinen Boni, 17 Stadtstufen mit Aufstiegs-Banner. Eigene Datei, nutzt nur window.G / ui._sheet / FUND.
// Speicher: S.ruf = { v: {key: Wert}, cs: höchste erreichte Stadtstufe (Index), bonusDay } – fehlt bei alten Spielständen und wird still angelegt.
(() => {
'use strict';
const $ = id => document.getElementById(id);
const en = () => window.LANG === 'en';
const L = (de, e) => (en() ? e : de);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = n => Math.round(n).toLocaleString(en() ? 'en' : 'de-AT');
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- Pixel-Symbole (selbst gezeichnet) ----------
const PAL = { k: '#3a1f0c', w: '#fff7e4', c: '#e9d3a8', b: '#8a5a34', d: '#5e3a1c', r: '#c9483a', R: '#f07a6a', g: '#5aa04a', G: '#9bd27a', y: '#f3c542', o: '#d98a2a', u: '#4a7fc0', U: '#9cc8f0', s: '#b8c2cc', S: '#6f7a86', p: '#8a5ab8', P: '#c9a8ec', n: '#2f2a3a', m: '#e7e2f4' };
const PX = {
  cozy: ['..w.w....', '...w.w...', '..w.w....', 'kkkkkkk..', 'kcwwwckkk', 'kcccccc.k', 'kcbbbcckk', '.kcccck..', 'kkkkkkkk.'],
  busy: ['.kkkkk...', 'kSssssk..', 'kSssssk..', '.kkdkk...', '...kdk...', '...kdk...', '...kdk...', '...kdk...', '...kkk...'],
  chic: ['..kkkkk..', '..knnnk..', '..knnnk..', '..knnnk..', '..krrrk..', '..knnnk..', 'kkknnnkkk', 'knnnnnnnk', '.kkkkkkk.'],
  safe: ['kkkkkkkkk', 'kUUUuuuuk', 'kUwUuuuuk', 'kUUUuuuuk', 'kuuuuuuuk', '.kuuuuuk.', '.kuuuuuk.', '..kuuuk..', '...kkk...'],
  live: ['....kkkk.', '....kRRk.', '....kkkk.', '....k....', '....k....', '.kkkk....', 'kRRRk....', 'kRRRk....', '.kkk.....'],
  myst: ['..kkkkk..', '.kmmmmmk.', 'kmmmmmmmk', 'kmkmmmkmk', 'kmkmmmkmk', 'kmmmmmmmk', 'kmmmkmmmk', 'kmmmmmmmk', 'kmkmkmkmk'],
  cal: ['.k.....k.', 'kkkkkkkkk', 'krrrrrrrk', 'kwwwwwwwk', 'kwkwkwkwk', 'kwwwwwwwk', 'kwkwkwrwk', 'kwwwwwwwk', 'kkkkkkkkk'],
  sign: ['kkkkkkkkk', 'kyyyyyyyk', 'kykkkkkyk', 'kyyyyyyyk', 'kykkkykyk', 'kyyyyyyyk', 'kkkkkkkkk', '...kdk...', '...kdk...'],
  up: ['....k....', '...kGk...', '..kGGGk..', '.kGGGGGk.', 'kkkGGGkkk', '..kGGGk..', '..kkkkk..'],
  down: ['..kkkkk..', '..kRRRk..', 'kkkRRRkkk', '.kRRRRRk.', '..kRRRk..', '...kRk...', '....k....'],
  bloom: ['...kkk...', '..kRRRk..', '.kRRyRRk.', '..kRRRk..', '...kgk...', '.kk.kg...', 'kGgkkg...', '.kk.kg...', '....kk...'],
  sun: ['....o....', '.o.....o.', '...kkk...', '..kyyyk..', 'o.kywyk.o', '..kyyyk..', '...kkk...', '.o.....o.', '....o....'],
  star: ['....k....', '...kyk...', 'kkkkykkkk', 'kyyywyyyk', '.kyyyyyk.', '..kyyyk..', '.kyykyyk.', '.kyk.kyk.', 'kkk...kkk'],
  wheat: ['....k....', '...kyk...', '..kyokyk.', '...kyk...', '..kyokyk.', '...kyk...', '....k....', '....k....', '....k....'],
  lantern: ['...kkk...', '....k....', '..kkkkk..', '.kyyyyyk.', '.kyowoyk.', '.kyowoyk.', '.kyyyyyk.', '..kkkkk..', '...kkk...'],
  snow: ['....U....', '.U..U..U.', '..U.U.U..', '...UUU...', 'UUUUwUUUU', '...UUU...', '..U.U.U..', '.U..U..U.', '....U....'],
  rocket: ['....R....', '...yRy...', '....R....', 'R...k...R', '.R..k..R.', '..R.k.R..', '....k....', '....k....', '...kkk...'],
  coin: ['..kkkk..', '.kyyyyk.', 'kywyyyok', 'kyyyyyok', 'kyyyyyok', 'kyyyyook', '.kooook.', '..kkkk..'],
  person: ['..kkk..', '.kcwck.', '.kcccck', '..kkk..', '.kuuuk.', 'kuuuuuk', 'kuuuuuk', '.kkkkk.'],
  heart: ['.kk.kk.', 'kRRkrrk', 'kRrrrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...']
};
const cache = {};
function px(name, sc) {
  sc = sc || 2; const key = name + sc; let o = cache[key];
  if (!o) { const rows = PX[name], h = rows.length, w = Math.max(...rows.map(r => r.length)), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const col = PAL[r[i]]; if (col) { x.fillStyle = col; x.fillRect(i, j, 1, 1); } } });
    o = cache[key] = { url: c.toDataURL(), w, h }; }
  return '<img class="rf-px" alt="" src="' + o.url + '" style="width:' + o.w * sc + 'px;height:' + o.h * sc + 'px">';
}

// ---------- Stadtstufen (eine Tabelle; nur echte Bewohner – jeder ist eine Person mit Namen, nichts wird hochgerechnet) ----------
const STUFEN = [
  ['Einzelhof', 'Homestead', 2, 'Start', 'Start'],
  ['Weiler', 'Hamlet', 6, 'Holzschild', 'Wooden sign'],
  ['Kaff', 'Backwater', 12, 'Laterne, Kneipe', 'Lantern, pub'],
  ['Dorf', 'Village', 20, 'Ortstafel', 'Town sign'],
  ['Markt', 'Market Town', 30, 'Ende Kapitel 1, Rathaus-Ausbau', 'End of chapter 1, town hall upgrade'],
  ['Marktgemeinde', 'Market Borough', 50, 'Bürgermeister-Titel, Bank', 'Mayor title, bank'],
  ['Kleiner Ort mit Schule', 'Parish Town', 80, 'Schule, Kirche', 'School, church'],
  ['Kleinstadt', 'Small Town', 130, 'Stadtrecht, Wappen, Bahnhof, Ende Kapitel 2', 'Town charter, coat of arms, station, end of chapter 2'],
  ['Große Kleinstadt', 'Large Town', 200, 'Kino, Krankenhaus', 'Cinema, hospital'],
  ['Mittelstadt', 'Small City', 300, 'Statutarstadt, Hochschule, Ende Kapitel 3', 'Chartered city, college, end of chapter 3'],
  ['Große Mittelstadt', 'City', 450, 'Erste Hochhäuser, Stadion', 'First high-rises, stadium'],
  ['Großstadt', 'Large City', 650, 'Wolkenkratzer, Stadtbahn', 'Skyscrapers, tram'],
  ['Regionalmetropole', 'Regional Hub', 900, 'Flughafen', 'Airport'],
  ['Millionenstadt', 'Million City', 1300, 'U-Bahn', 'Subway'],
  ['Metropole', 'Metropolis', 2000, 'Skyline', 'Skyline'],
  ['Megastadt', 'Megacity', 3200, 'Monument', 'Monument'],
  ['Megalopolis', 'Megalopolis', 5000, 'Nebel ganz weg, Endlos', 'Fog fully gone, endless']
];
const TV = 2;   // Tabellen-Version (1 = alte Hochrechnung)
const stufeOf = n => { let i = 0; while (i + 1 < STUFEN.length && n >= STUFEN[i + 1][2]) i++; return i; };
const shownPop = n => n;                 // echte Zahl, keine Hochrechnung
const popText = n => fmt(n);

// ---------- Rufe ----------
const RUFE = [
  { k: 'cozy', ico: 'cozy', de: 'Gemütlich', en: 'Cozy', tipDe: 'Deko, Parks, Cafés und frohe Bewohner', tipEn: 'Decorations, parks, cafés and happy residents', bDe: 'Bewohner +{v} Laune je Tag', bEn: 'Residents +{v} mood per day' },
  { k: 'busy', ico: 'busy', de: 'Fleißig', en: 'Hard-working', tipDe: 'Arbeitsplätze besetzen, Höfe und Betriebe bauen', tipEn: 'Fill jobs, build farms and workshops', bDe: 'Aufträge von auswärts +{v} G je Tag', bEn: 'Outside orders +{v} G per day' },
  { k: 'chic', ico: 'chic', de: 'Schick', en: 'Stylish', tipDe: 'Läden, Freizeit, Brunnen und Ausbauten', tipEn: 'Shops, leisure, fountains and upgrades', bDe: 'Touristen +{v} G je Tag', bEn: 'Tourists +{v} G per day' },
  { k: 'safe', ico: 'safe', de: 'Sicher', en: 'Safe', tipDe: 'Polizei, Feuerwehr und Arzt nahe den Häusern, Laternen', tipEn: 'Police, fire station and doctor near homes, lamps', bDe: 'Weniger Stress (−{v} je Tag)', bEn: 'Less stress (−{v} per day)' },
  { k: 'live', ico: 'live', de: 'Lebendig', en: 'Lively', tipDe: 'Mehr Bewohner, Kinder, Feste und Freizeit', tipEn: 'More residents, children, festivals and fun', bDe: 'Mehr Zuzug (+{v} Ansehen je Tag)', bEn: 'More newcomers (+{v} renown per day)' },
  { k: 'myst', ico: 'myst', de: 'Geheimnisvoll', en: 'Mysterious', tipDe: 'Fundstücke entdecken, Wilma begegnen', tipEn: 'Discover finds, meet Wilma', bDe: 'Spuk-Touristen +{v} G je Tag', bEn: 'Ghost tourists +{v} G per day', hidden: 1 }
];
const BON = { cozy: 0.15, busy: 10, chic: 12, safe: 2, live: 0.6, myst: 15 };
const LV = [0, 15, 30, 50, 70, 90];
const LVN = [['Unbekannt', 'Unknown'], ['Bekannt', 'Known'], ['Beliebt', 'Liked'], ['Geschätzt', 'Esteemed'], ['Berühmt', 'Famous'], ['Legendär', 'Legendary']];
const lvOf = v => { let i = 0; while (i + 1 < LV.length && v >= LV[i + 1]) i++; return i; };
const bonVal = (k, lv) => { const v = BON[k] * lv; return v % 1 ? v.toLocaleString(en() ? 'en' : 'de-AT', { maximumFractionDigits: 2 }) : String(v); };
const foundN = () => safe(() => window.FUND.found().length, 0);
const mystOn = () => foundN() > 0;

function ruf() {   // fehlende Felder still anlegen (alte Spielstände)
  const S = window.G && G.S; if (!S) return null;
  if (!S.ruf || typeof S.ruf !== 'object') S.ruf = {};
  const r = S.ruf; if (!r.v) r.v = {}; for (const x of RUFE) if (typeof r.v[x.k] !== 'number') r.v[x.k] = -1;
  if (typeof r.cs !== 'number') r.cs = stufeOf(S.people.length);
  if (r.tv !== TV) { r.cs = Math.max(r.cs, stufeOf(S.people.length)); r.tv = TV; }   // neue Schwellen: Stand still übernehmen, nichts doppelt belohnen
  if (typeof r.bonusDay !== 'number') r.bonusDay = S.day;
  return r;
}
function targets() {
  const S = G.S, DB = window.SIM.DB, live = S.b.filter(b => !b.closed && b.betrieb !== 'leer');
  let deco = 0, cozyB = 0, prod = 0, shops = 0, fun = 0, ups = 0, fount = 0, lamps = 0;
  for (const b of live) { const d = safe(() => DB(b), {}) || {};
    if (d.decor) { deco += (d.fx && d.fx.P) || 0.3; if (b.t === 'brunnen') fount++; if (b.t === 'lamp') lamps++; }
    if (b.t === 'park' || b.t === 'spielplatz') deco += 3;
    if (d.tags && (d.tags.includes('klatsch') || d.tags.includes('ruhe')) && !d.decor) cozyB++;
    if (d.cat === 'farm' || d.cat === 'industry') prod++;
    if (d.cat === 'shops') shops++; if (d.cat === 'fun') fun++;
    if ((b.lv || 1) > 1) ups += (b.lv - 1); }
  if (window.FLAECHE) for (const id of FLAECHE.liste('park')) if (FLAECHE.get(id).n >= 4) deco += 3;   // FLAECHE: Park-Flächen
  const P = S.people, n = P.length, ad = P.filter(p => p.role === 'erwachsen'), jobR = ad.length ? ad.filter(p => p.job).length / ad.length : 0;
  const homes = live.filter(b => { const d = safe(() => DB(b), {}) || {}; return d.cap; });
  let sec = 0; (window.SIM.batch || (f => f()))(() => { for (const h of homes) sec += (safe(() => window.SIM.coverOf('sicher', h.x, h.y), 0) + safe(() => window.SIM.coverOf('feuer', h.x, h.y), 0) + safe(() => window.SIM.coverOf('arzt', h.x, h.y), 0)) / 3; });   // TEMPO: Abdeckung als Stapel (nur lesen)
  sec = homes.length ? sec / homes.length : 0;
  const kids = P.filter(p => p.age < 14).length, festN = S.festN || 0, herz = G.herz || 0, tot = safe(() => window.FUND.TOTAL, 1) || 1, st = S.stat || {};
  return {
    cozy: clamp(deco * 2.2 + cozyB * 7 + herz * 0.35, 0, 100),
    busy: clamp(jobR * 55 * Math.min(1, ad.length / 4) + prod * 7, 0, 100),
    chic: clamp(shops * 6 + fun * 9 + ups * 4 + fount * 3, 0, 100),
    safe: clamp(sec * 85 + Math.min(15, lamps * 1.5), 0, 100),
    live: clamp(n * 1.1 + kids * 2 + festN * 8 + fun * 5, 0, 100),
    myst: clamp(foundN() / tot * 75 + Math.min(25, (st.wilmaSeen || 0) * 1.5 + (st.wilma || 0) * 2) + (window.K3FIN ? K3FIN.mystPlus() : 0) /* K3-P7: Nebel-Hebel „Thick Veil“ */, 0, 100)
  };
}
function tick() {
  const r = ruf(); if (!r) return; const tg = safe(targets, null); if (!tg) return; if (window.ENTSCH) safe(() => ENTSCH.rufZiel(tg), null);   /* ENTSCH: abklingender Ruf-Zuschlag */
  for (const x of RUFE) { const v = r.v[x.k]; r.v[x.k] = v < 0 ? tg[x.k] : v + (tg[x.k] - v) * 0.25; }
  if (window.ZGAST) return;   // 66-GELD: Prämien, Boni und Karte „Neue Stadtstufe“ nur beim Gastgeber (seine Kasse kommt ohnehin herüber)
  checkStufe(); dayBonus();
}
// tägliche kleine Boni (einmal je Spieltag; ein verpasster Tag zählt nicht nach)
function dayBonus() {
  const S = G.S, r = S.ruf; if (r.bonusDay >= S.day) return; r.bonusDay = S.day;
  const lv = k => (RUFE.find(x => x.k === k).hidden && !mystOn()) ? 0 : lvOf(r.v[k]);
  let gold = lv('busy') * BON.busy + lv('chic') * BON.chic + lv('myst') * BON.myst;
  const hol = holidayToday(); if (hol) gold += 10;
  for (const p of S.people) { p.mood = clamp(p.mood + lv('cozy') * BON.cozy + (hol ? 0.5 : 0), -10, 10); if (typeof p.stress === 'number') p.stress = Math.max(0, p.stress - Math.min(lv('safe') * BON.safe, p.stress * lv('safe') * 0.03)); }   /* 32-LEBFIX: Sicherheit senkt Stress anteilig (3 % je Stufe) statt ihn jeden Tag ganz zu löschen */
  S.ansehen += lv('live') * BON.live;
  if (gold > 0) { S.gold += gold; const Lg = S.ledger; if (Lg) { if (Lg.today) Lg.today.s_l_ruf = (Lg.today.s_l_ruf || 0) + gold; if (Lg.month) Lg.month.s_l_ruf = (Lg.month.s_l_ruf || 0) + gold; } }
}

// ---------- Stadtstufen-Aufstieg: Banner nur, wenn gerade nichts offen ist ----------
let pend = [];
function checkStufe() {
  const S = G.S, r = S.ruf, i = stufeOf(S.people.length);
  if (i > r.cs) { let g = 0; for (let j = r.cs + 1; j <= i; j++) g += 40 * j; S.gold += g; const Lg = S.ledger; if (Lg && Lg.month) { Lg.month.s_l_ruf = (Lg.month.s_l_ruf || 0) + g; if (Lg.today) Lg.today.s_l_ruf = (Lg.today.s_l_ruf || 0) + g; }
    S.ansehen += 2 * (i - r.cs); const an = 2 * (i - r.cs); r.cs = i; pend = [{ i, g, an }]; safe(() => G.save()); }   // höchstens 1 Banner, auch bei großen Sprüngen
}
const busy = () => { const sh = $('sheet'), pl = $('place');
  return !!((sh && !sh.hidden) || (pl && !pl.hidden) || safe(() => G.ghost || G.tool || window.SIM.relocating, 0) || safe(() => window.STORY && STORY.showing, 0) || safe(() => window.HAUS && HAUS.isOpen, 0) || safe(() => window.FINDER && FINDER.isOpen, 0) || document.querySelector('#fd-found, .fd-card, #sfb-panel, #rf-ban') || safe(() => window.ui && ui.open, null)); };
// KLEIN: Stadtstufen-Karte neben oder unter die festen Knöpfe setzen (Chips links, Ziel, Glocke, Lupe, Postfach, Kopfleiste) – auf allen Größen ohne Überlappung
function banPlace(el) {
  const W = innerWidth, H = innerHeight, m = 8, vis = e => { if (!e || e === el || el.contains(e) || !e.getClientRects().length) return false; const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05; };
  const els = ['top', 'khud', 'hband', 'hpause', 'htempo', 'hinfo', 'speed', 'goal', 'kpost', 'fi-btn', 'nw-bell', 'mo-gzb', 'k2fb', 'sl-bar', 'dock', 'bBuild', 'zb-pille', 'zb-te' /* 66 · 67 */].map(i => $(i)).concat([...document.querySelectorAll('#kpins button, #kpins .pl, #goal, .kgoal, #klern')]);
  const R = [...new Set(els)].filter(vis).map(e => e.getBoundingClientRect()).filter(q => q.width > 4 && q.height > 4 && q.height < H * 0.6);
  el.style.width = 'max-content'; el.style.maxWidth = ''; const w0 = el.offsetWidth, h = el.offsetHeight, topMin = R.filter(q => q.top < 70 && q.width > W * 0.4).reduce((a, q) => Math.max(a, q.bottom + 6), m);
  const cut = (x, y, w) => R.some(q => !(x + w <= q.left - 4 || x >= q.right + 4 || y + h <= q.top - 4 || y >= q.bottom + 4));
  const ys = [...new Set([topMin, ...R.map(q => q.bottom + 6)])].filter(y => y >= topMin && y + h < H * 0.7).sort((a, b) => a - b);
  let best = null;
  for (const y of ys) { const row = R.filter(q => !(y + h <= q.top - 4 || y >= q.bottom + 4)), xs = [(W - w0) / 2, ...row.map(q => q.right + 6), ...row.map(q => q.left - 6 - w0), W - m - w0, m];
    for (const x0 of xs) { const x = Math.max(m, Math.min(W - m - w0, x0)); if (!cut(x, y, w0)) { best = { x, y, w: w0 }; break; } }
    if (best) break; }
  if (!best) for (const y of ys) { const row = R.filter(q => !(y + h <= q.top - 4 || y >= q.bottom + 4));
    { const rail = row.filter(q => q.left < W / 2).reduce((a, q) => Math.max(a, q.right + 6), m), ww = Math.min(w0, W - m - rail); if (ww >= 190 && !cut(rail, y, ww)) best = { x: rail, y, w: ww }; }   // rechts daneben, notfalls schmaler
    if (best) break; }
  if (!best) return;   // kein freier Platz gefunden: Platz aus dem Stylesheet bleibt
  if (best.w < w0) el.style.maxWidth = Math.floor(best.w) + 'px';
  el.style.left = Math.round(best.x + best.w / 2) + 'px'; el.style.top = Math.round(best.y) + 'px';
}
function showBanner() {
  if (!pend.length || busy() || document.hidden) return; const o = pend.shift(), s = STUFEN[o.i];
  const el = document.createElement('div'); el.id = 'rf-ban';
  el.innerHTML = '<div class="rf-bi">' + px('sign', 3) + '</div><div class="rf-bt"><small>' + esc(L('Neue Stadtstufe', 'New town stage')) + ' ' + (o.i + 1) + '/17</small><b>' + esc(L(s[0], s[1])) + '</b><span>' + px('coin', 2) + '+' + fmt(o.g) + ' G · +' + o.an + ' ' + esc(L('Ansehen', 'renown')) + '</span></div>';
  document.body.appendChild(el); banPlace(el); requestAnimationFrame(() => el.classList.add('on'));   // KLEIN: nie über Personen-Chips, Ziel-Karte, Glocke …
  { const iv = setInterval(() => { if (!el.isConnected) return clearInterval(iv); banPlace(el); }, 400); }   // KLEIN: Chips klappen auf/zu, Handy wird gedreht
  safe(() => window.SND && SND.play('star'));
  el.onclick = () => end(); let done = 0; const end = () => { if (done) return; done = 1; el.classList.remove('on'); setTimeout(() => el.remove(), 400); };
  setTimeout(end, 4200);
}

// ---------- Kalender: eigene Feiertage im Nebeltal ----------
const HOL = [
  [0, 1, 'rocket', 'Neujahr', 'New Year\u2019s Day'], [2, 3, 'sign', 'Gründertag', 'Founders\u2019 Day'], [3, 2, 'bloom', 'Blütenfest', 'Blossom Fair'],
  [5, 3, 'sun', 'Mittsommernacht', 'Midsummer Night'], [8, 4, 'wheat', 'Erntedank', 'Harvest Day'], [9, 4, 'myst', 'Nebelnacht', 'Fog Night'],
  [10, 2, 'lantern', 'Laternenabend', 'Lantern Eve'], [11, 3, 'snow', 'Winterfest', 'Winter Fest']
];
const holidayToday = () => { const c = safe(() => G.calendar(), null); return c && HOL.find(h => h[0] === c.month && h[1] === c.dom); };
function nextEvents(c) {
  const MD = c.monthDays, out = [], dayAt = (m, dom) => { let mi = c.monthIndex + ((m - c.month + 12) % 12); let d = (mi * MD) + (dom - 1); if (d < c.day) d += 12 * MD; return d; };
  for (const h of HOL) out.push({ d: dayAt(h[0], h[1]), ico: h[2], name: L(h[3], h[4]) });
  out.push({ d: (c.monthIndex + 1) * MD, ico: 'coin', name: L('Monatsabschluss', 'Month-end accounts') });
  const sm = [2, 5, 8, 11], nx = sm.find(m => m > c.month) ?? 14, sIdx = sm.indexOf(nx % 12), seaN = [L('Frühling', 'Spring'), L('Sommer', 'Summer'), L('Herbst', 'Autumn'), L('Winter', 'Winter')];
  out.push({ d: dayAt(nx % 12, 1), ico: ['bloom', 'sun', 'wheat', 'snow'][sIdx], name: L('Beginn ', 'Start of ') + seaN[sIdx] });
  return out.filter(e => e.d >= c.day).sort((a, b) => a.d - b.d);
}
const inDays = n => n === 0 ? L('heute', 'today') : n === 1 ? L('morgen', 'tomorrow') : L('in ' + n + ' Tagen', 'in ' + n + ' days');

// ---------- Fenster ----------
const bar = (v, col) => '<span class="rf-bar"><i style="width:' + clamp(v, 0, 100).toFixed(1) + '%;background:' + col + '"></i></span>';
function winRuf() {
  const r = ruf(), S = G.S, ns = G.nextStage; let h = '<div class="rf-top">' + px('star', 3) + '<div><b>' + esc(L('Ansehen', 'Renown')) + ': ' + fmt(G.ansehen) + '</b>' + (ns ? '<small>' + esc(L('Nächste Ausbaustufe', 'Next tier')) + ': ' + fmt(ns.ansehenNow) + '/' + fmt(ns.ansehen) + '</small>' : '') + '</div></div><div class="rf-list">';
  for (const x of RUFE) {
    if (x.hidden && !mystOn()) { h += '<div class="rf-row rf-lock"><span class="rf-ic">' + px('myst', 3) + '</span><div><b>???</b><small>' + esc(L('Ein Ruf, den noch niemand kennt …', 'A reputation nobody knows yet …')) + '</small></div></div>'; continue; }
    const v = Math.max(0, r.v[x.k]), lv = lvOf(v), nx = LV[lv + 1];
    h += '<div class="rf-row"><span class="rf-ic">' + px(x.ico, 3) + '</span><div><div class="rf-hd"><b>' + esc(L(x.de, x.en)) + '</b><em>' + esc(L(LVN[lv][0], LVN[lv][1])) + ' · ' + lv + '/5</em></div>' + bar(v, x.k === 'myst' ? '#8a5ab8' : '#d98a2a') +
      '<small>' + esc(L('So steigt er: ', 'Raise it: ') + L(x.tipDe, x.tipEn)) + (nx ? ' · ' + Math.round(v) + '/' + nx : '') + '</small><small class="rf-bon">' + esc(L('Bonus: ', 'Bonus: ')) + (lv ? esc(L(x.bDe, x.bEn).replace('{v}', bonVal(x.k, lv))) : esc(L('ab Stufe 1', 'from level 1'))) + '</small></div></div>';
  }
  return '<h2>' + esc(L('Ruf der Stadt', 'Town reputation')) + '</h2><div class="body rf-body">' + h + '</div></div>';
}
function winKal() {
  const c = G.calendar(), ev = nextEvents(c), hol = holidayToday(), sea = ['bloom', 'sun', 'wheat', 'snow'][c.season];
  let h = '<div class="rf-top">' + px(sea, 3) + '<div><b>' + esc(c.date) + '</b><small>' + esc(c.clock + ' · ' + c.seasonName + (hol ? ' · ' + L('Feiertag: ', 'Holiday: ') + L(hol[3], hol[4]) : '')) + '</small></div></div>';
  h += '<div class="rf-list"><h3>' + esc(L('Als Nächstes', 'Coming up')) + '</h3>';
  for (const e of ev.slice(0, 4)) h += '<div class="rf-ev">' + px(e.ico, 2) + '<span>' + esc(e.name) + '</span><em>' + esc(inDays(e.d - c.day)) + '</em></div>';
  h += '<h3>' + esc(L('Feiertage im Tal', 'Valley holidays')) + '</h3>';
  for (const x of HOL) h += '<div class="rf-ev">' + px(x[2], 2) + '<span>' + esc(L(x[3], x[4])) + '</span><em>' + esc(en() ? safe(() => window.t('s_mon' + x[0]), '') + ' ' + x[1] : x[1] + '. ' + safe(() => window.t('s_mon' + x[0]), '')) + '</em></div>';
  h += '<p class="rf-note">' + esc(L('An Feiertagen sind alle etwas froher, und Besucher bringen +10 G.', 'On holidays everyone is a little happier, and visitors bring +10 G.')) + '</p></div>';
  return '<h2>' + esc(L('Kalender', 'Calendar')) + '</h2><div class="body rf-body">' + h + '</div>';
}
function winStufe() {
  const S = G.S, n = S.people.length, i = stufeOf(n), a = STUFEN[i], b = STUFEN[i + 1];
  const f = b ? clamp((n - a[2]) / (b[2] - a[2]) * 100, 0, 100) : 100;
  let h = '<div class="rf-top">' + px('sign', 3) + '<div><b>' + esc(L(a[0], a[1])) + ' · ' + (i + 1) + '/17</b><small>' + esc(fmt(n) + L(' Einwohner – jeder mit Namen', ' residents – each with a name')) + '</small></div></div>';
  if (b) h += bar(f, '#5aa04a') + '<p class="rf-note">' + esc(L('Nächste Stufe: ', 'Next stage: ') + L(b[0], b[1]) + ' · ' + fmt(n) + '/' + fmt(b[2]) + ' ' + L('Einwohner', 'residents')) + '</p>';
  h += '<div class="rf-list">';
  STUFEN.forEach((s, j) => { h += '<div class="rf-st' + (j <= i ? ' ok' : '') + (j === i ? ' cur' : '') + '"><i>' + (j + 1) + '</i><div><b>' + esc(L(s[0], s[1])) + '</b><small>' + esc(L('ab ', 'from ') + fmt(s[2]) + L(' Einwohnern', ' residents') + ' · ' + L(s[3], s[4])) + '</small></div></div>'; });
  return '<h2>' + esc(L('Stadtstufen', 'Town stages')) + '</h2><div class="body rf-body">' + h + '</div></div>';
}
function herzParts() {
  const S = G.S, P = S.people; if (!P.length) return [];
  const DB = window.SIM.DB, live = S.b.filter(b => !b.closed && b.betrieb !== 'leer'), food = live.some(b => (safe(() => DB(b), {}) || {}).food);
  const acc = {}; const add = (k, v) => { acc[k] = (acc[k] || 0) + v; };
  for (const p of P) {
    let known = 0; const put = (k, v) => { add(k, v); known += v; };
    if (p.role === 'erwachsen') put('job', p.job ? 0.5 : -1.5);
    put('tax', -((S.tax && S.tax.grund) - 10 || 0) * 0.09);
    put('ans', Math.min(1.5, S.ansehen / 120));
    let fun = 0; const seen = {}; for (const b of live) { const d = safe(() => DB(b), {}) || {}; if (seen[b.t] || !d.tags) continue; if (d.tags.some(t => (p.interests || []).includes(t))) { seen[b.t] = 1; fun += 0.45; } } put('fun', Math.min(1.3, fun));
    if (!food) put('food', -0.6);
    put('fit', (p.form || 0) * 0.5); put('fav', (p.fav || 0) / 50);
    put('stress', -Math.max(0, (p.stress || 0) - 30) * 0.05); if (p.geld < 0) put('money', -1);
    if (S.rainT > 0) put('rain', -0.3); if (S.festGlow > 0) put('fest', 2);
    const base = safe(() => window.SIM.moodBase(p), null); if (typeof base === 'number') add('home', base + 2.1 - known);
  }
  return Object.keys(acc).map(k => ({ k, v: acc[k] / P.length })).filter(x => Math.abs(x.v) >= 0.05);
}
const HN = { job: ['Arbeit', 'Work', 'Mehr Arbeitsplätze schaffen', 'Create more jobs'], tax: ['Grundsteuer', 'Property tax', 'Steuer senken', 'Lower the tax'], ans: ['Ansehen der Stadt', 'Town renown', 'Feste feiern, Wünsche erfüllen', 'Hold festivals, grant wishes'],
  fun: ['Freizeit & Hobbys', 'Leisure & hobbies', 'Läden und Freizeit nach Interessen bauen', 'Build shops and fun that match interests'], food: ['Kein Essen im Ort', 'No food in town', 'Imbiss, Bäckerei oder Supermarkt bauen', 'Build a snack bar, bakery or supermarket'],
  fit: ['Gesundheit & Form', 'Health & fitness', 'Arzt und Parks helfen', 'A doctor and parks help'], fav: ['Beliebtheit bei dir', 'How much they like you', 'Wünsche erfüllen, Leuten helfen', 'Grant wishes, help people'],
  stress: ['Stress', 'Stress', 'Freizeit und Sicherheit bauen', 'Build leisure and safety'], money: ['Geldsorgen', 'Money worries', 'Arbeit und faire Mieten', 'Jobs and fair rents'],
  rain: ['Regenwetter', 'Rainy weather', 'Geht vorbei', 'It will pass'], fest: ['Festfreude', 'Festival joy', 'Öfter feiern', 'Celebrate more often'], home: ['Wohnen & Nachbarschaft', 'Home & neighbourhood', 'Grün, Ruhe und passende Nachbarn', 'Greenery, quiet and fitting neighbours'] };
function winHerz() {
  const parts = herzParts(), pos = parts.filter(x => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 3), neg = parts.filter(x => x.v < 0).sort((a, b) => a.v - b.v).slice(0, 3), mx = Math.max(1, ...parts.map(x => Math.abs(x.v)));
  const row = (x, good) => { const n = HN[x.k]; return '<div class="rf-hz">' + px(good ? 'up' : 'down', 2) + '<div><div class="rf-hd"><b>' + esc(L(n[0], n[1])) + '</b><em class="' + (good ? 'p' : 'm') + '">' + (good ? '+' : '−') + Math.abs(x.v).toFixed(1) + '</em></div>' + bar(Math.abs(x.v) / mx * 100, good ? '#5aa04a' : '#c9483a') + (good ? '' : '<small>' + esc(L(n[2], n[3])) + '</small>') + '</div></div>'; };
  let h = '<div class="rf-top">' + px('heart', 3) + '<div><b>' + esc(L('Zufriedenheit', 'Happiness')) + ': ' + G.herz + ' %</b><small>' + esc(L('Durchschnitt aller Bewohner', 'Average of all residents')) + '</small></div></div>' + bar(G.herz, '#c9483a') + '<div class="rf-list">';
  h += '<h3>' + esc(L('Das freut die Leute', 'What makes people happy')) + '</h3>' + (pos.length ? pos.map(x => row(x, 1)).join('') : '<p class="rf-note">' + esc(L('Noch nichts Besonderes.', 'Nothing special yet.')) + '</p>');
  h += '<h3>' + esc(L('Das drückt die Laune', 'What spoils the mood')) + '</h3>' + (neg.length ? neg.map(x => row(x, 0)).join('') : '<p class="rf-note">' + esc(L('Kaum Sorgen im Tal.', 'Hardly any worries in the valley.')) + '</p>');
  return '<h2>' + esc(L('Herz des Tals', 'Heart of the Valley')) + '</h2><div class="body rf-body">' + h + '</div></div>';
}
const WIN = { ruf: winRuf, kal: winKal, stufe: winStufe, herz: winHerz };
let cur = null, iv = 0;
function open(kind) {
  if (!window.ui || !ui._sheet || !WIN[kind]) return; ruf(); safe(() => ui.close());
  cur = kind; const s = ui._sheet('ruf_' + kind, WIN[kind](), null, 'kbig rf-sheet');
  s.dataset.rf = kind; clearInterval(iv);
  iv = setInterval(() => { if (!window.ui || ui.open !== 'ruf_' + cur) { clearInterval(iv); cur = null; return; } const body = s.querySelector('.rf-body'), html = WIN[cur](), tmp = document.createElement('div'); tmp.innerHTML = html; const nb = tmp.querySelector('.rf-body'); if (body && nb && body.innerHTML !== nb.innerHTML) { const st = (body.querySelector('.rf-list') || {}).scrollTop || 0; body.innerHTML = nb.innerHTML; const l = body.querySelector('.rf-list'); if (l) l.scrollTop = st; } }, 1500);
}

// ---------- Kopfleiste: Antippen je Symbol (Geld bleibt bei ui-skin.js) ----------
function hook() {
  const band = $('hband'); if (!band || band._rf) return !!band; band._rf = 1;
  band.addEventListener('click', e => {
    const seg = e.target.closest && e.target.closest('#hband .seg'); if (!seg) return;
    const i = [...band.querySelectorAll('.seg')].indexOf(seg), kind = [null, 'ruf', 'kal', 'stufe', 'herz'][i]; if (!kind) return;   // 0 = Geld → vorhandenes Geld-Fenster
    e.stopImmediatePropagation(); e.preventDefault(); safe(() => window.SND && SND.play('klick'));
    const hi = $('hinfo'); if (hi) hi.remove();
    if (window.ui && ui.open === 'ruf_' + kind) ui.close(); else open(kind);
  }, true);
  return true;
}

// ---------- Stil (Holz & Papier) ----------
const css = `
#hband .seg{cursor:pointer}
.rf-px{image-rendering:pixelated;flex:none;vertical-align:middle}
#sheet.rf-sheet{display:flex;flex-direction:column;overflow:hidden}
#sheet.rf-sheet .rf-body{display:flex;flex-direction:column;min-height:0;flex:1 1 auto;overflow:hidden;gap:4px}
#sheet.rf-sheet .rf-list{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding-right:4px;overscroll-behavior:contain}
.rf-top{display:flex;align-items:center;gap:10px;padding:4px 6px;background:#fff6e0;border:2px solid #c9a46a;border-radius:9px;flex:none}
.rf-top b{display:block;font-size:19px;font-weight:400;color:#5a2e0e}.rf-top small{display:block;font-size:15px;opacity:.8}
.rf-bar{display:block;height:10px;margin:3px 0;background:#5e3a1c;border:2px solid #8a5a34;border-radius:5px;overflow:hidden;flex:none}.rf-bar i{display:block;height:100%}
.rf-row,.rf-hz{display:flex;gap:9px;align-items:flex-start;padding:6px 6px;margin:4px 0;background:#fffaf0;border:2px solid #d8bb85;border-radius:9px}
.rf-row>div,.rf-hz>div{flex:1 1 auto;min-width:0}
.rf-ic{flex:none;width:30px;height:30px;display:flex;align-items:center;justify-content:center;background:#f3dfb0;border:2px solid #c9a46a;border-radius:8px;padding:1px}
.rf-hd{display:flex;justify-content:space-between;gap:6px;align-items:baseline}.rf-hd b{font-weight:400;font-size:18px;color:#5a2e0e}.rf-hd em{font-style:normal;font-size:15px;color:#8a5a34;white-space:nowrap}
.rf-hd em.p{color:#3d7a2e}.rf-hd em.m{color:#a83226}
.rf-row small,.rf-hz small{display:block;font-size:14px;line-height:1.25;opacity:.85}.rf-row small.rf-bon{color:#3d6a2a;opacity:1}
.rf-lock{opacity:.7;filter:grayscale(.4)}
.rf-ev{display:flex;align-items:center;gap:8px;padding:3px 6px;font-size:17px;border-bottom:1px dashed #d8bb85}.rf-ev span{flex:1 1 auto;min-width:0}.rf-ev em{font-style:normal;font-size:15px;color:#8a5a34;white-space:nowrap}
.rf-note{margin:4px 2px;font-size:14px;opacity:.8}
#sheet.rf-sheet h3{color:#7a3d10;border-bottom:1px solid #c9a46a;text-shadow:none}
.rf-st{display:flex;gap:8px;align-items:center;padding:3px 6px;margin:2px 0;border-radius:8px;opacity:.6}
.rf-st i{font-style:normal;flex:none;width:26px;height:26px;display:flex;align-items:center;justify-content:center;border-radius:50%;background:#d8c7a0;color:#5a2e0e;font-size:15px}
.rf-st b{font-weight:400;font-size:17px;display:block}.rf-st small{display:block;font-size:13px;opacity:.85}
.rf-st.ok{opacity:1}.rf-st.ok i{background:#f3c542;border:2px solid #8a5a34}.rf-st.cur{background:#fff3cf;border:2px solid #d98a2a}
#rf-ban{position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 112px);transform:translate(-50%,-30px);opacity:0;transition:transform .35s ease,opacity .35s ease;z-index:60;display:flex;align-items:center;gap:10px;max-width:min(92vw,420px);padding:8px 16px 8px 10px;background:linear-gradient(#fff4d6,#f1dcab);border:4px solid #8a5a34;border-radius:14px;box-shadow:0 0 0 2px #5e3a1c,0 6px 0 2px rgba(45,22,6,.35);color:#3a1f0c;cursor:pointer}
#rf-ban.on{transform:translate(-50%,0);opacity:1}
#rf-ban .rf-bi{flex:none}#rf-ban small{display:block;font-size:13px;color:#8a5a34}#rf-ban b{display:block;font-size:21px;font-weight:400;color:#7a3d10;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#rf-ban span{display:flex;align-items:center;gap:4px;font-size:14px}
@media (max-height:420px){.rf-top b{font-size:17px}.rf-row,.rf-hz{padding:3px 6px;margin:3px 0}#rf-ban{top:calc(env(safe-area-inset-top) + 96px)}}
`;
function boot() {
  if (!$('rf-css')) { const st = document.createElement('style'); st.id = 'rf-css'; st.textContent = css; document.head.appendChild(st); }
  try { if (window.I18N) { I18N.de.s_l_ruf = 'Ruf & Besucher'; if (I18N.en) I18N.en.s_l_ruf = 'Reputation & visitors'; } } catch (e) { /* egal */ }
  const h = setInterval(() => { if (hook()) clearInterval(h); }, 300);
  setInterval(() => { if (window.G && G.S && G.S.people) { safe(tick); showBanner(); } }, 3000);
  setInterval(() => { if (pend.length && window.G && G.S) showBanner(); }, 700);
}
window.RUF = { open, STUFEN, stufeOf, shownPop, popText, get werte() { const r = ruf(); return r ? Object.assign({}, r.v) : null; }, tick };
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot); else boot();
})();
