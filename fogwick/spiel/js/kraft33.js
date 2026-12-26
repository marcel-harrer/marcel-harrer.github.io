// Fogwick – Großbauten-Kräfte, Etappe K2 (Konzept „Großbauten Kräfte.md“ 2.6 + 2.7, Rang 3–4). Marker 33-KRAFT. Hängt sich an js/gross32b.js (GROSS32B).
// 1. Lantern Fair als Festgelände: Ort „jahrmarkt“ in festort.js / festkalender.js (Stadtfest, Krämermarkt, Parkfest); Fest-Laune +25 % (sim.js); hier Karte + laufende Lichter.
// 2. Riesenrad-Abend (ab Stufe 2, Samstag): ein echtes Paar, das sich mag. Wirkung am Sonntagmorgen nur über PEOPLE.relAdd (netz.js); Paar/Verlobung entscheidet allein familie.js.
//    Sonntags tragen bis zu 4 Kinder ein gewonnenes Plüschtier (Requisit über AKTART.ext, wie Schirm und Zeitung).
// 3. „Weather with Wanda“: die nächsten 3 Tage auf der Senderkarte. Das Wetter kommt aus sim.js wetterLauf (eigener, gespeicherter Würfelstrom S.wx); hier läuft dieselbe Funktion auf einer Kopie voraus.
//    Ab Stufe 3 Warnung vor Gewitter/Sturm/Frost einen Tag vorher (höchstens 1 Stapel-Zeile am Tag).
// Speicher: S.kraft33 = { v, rr: { d, a, b, z, last }, let: { d, a, b, v }, pl: { d, k: [[id, Tier]] }, wd } – alte Stände bekommen es still.
(() => {
'use strict';
// ---------- Texte DE/EN (Fable, /texte/kraft33.md; mit * = eigener Entwurf) ----------
const TXT = {
  k33_fo_wahl: ['Auf der Lantern Fair feiern', 'Hold it at the Lantern Fair'], k33_fo_hint: ['Mehr Platz. Karussell und Buden feiern mit.', 'More room. Carousel and stalls join the party.'],
  k33_fo_wirk: ['Fest-Laune +{p}\u00a0%', 'Festive mood +{p}%'], k33_fo_karte: ['Festgelände: Stadtfeste dürfen hierher.', 'Festival ground: town festivals may move here.'],   // * „Jedes“ gestrichen: Kalender-Feste bleiben am Hauptplatz
  k33_fo_next: ['Nächstes Fest hier: {fest}, {datum}', 'Next festival here: {fest}, {datum}'], k33_fo_stapel: ['{fest} auf der Lantern Fair. Die Buden sind wach.', '{fest} at the Lantern Fair. The stalls are up.'],
  k33_fo_jetzt: ['Hier läuft gerade: {fest}', 'On right now: {fest}'],   // *
  k33_rad1: ['{a} und {b} sind ganz oben. Keiner schaut ins Tal.', '{a} and {b} are at the top. Neither looks at the view.'], k33_rad2: ['{a} & {b} hängen oben fest. Der Mann am Hebel zwinkert.', '{a} & {b}, stuck at the top. The man at the lever winks.'],
  k33_rad3: ['{b} hat Höhenangst. {a} hält sich für beide fest.', '{b} is afraid of heights. {a} holds on for two.'], k33_rad4: ['Dritte Runde für {a} und {b}. Alma zählt mit.', 'Third ride for {a} and {b}. Alma is counting.'],
  k33_rad5: ['{a} gibt {b} die ganze Zuckerwatte. Es ist ernst.', '{a} gave {b} all the candy floss. It’s serious.'], k33_rad6: ['{a} & {b}: eine Gondel, ein Paar Handschuhe.', '{a} & {b}: one gondola, one pair of gloves.'],
  k33_rad_verlobt: ['{a} fragte ganz oben. {b} sagte Ja, noch vor unten.', '{a} asked at the top. {b} said yes before the bottom.'], k33_rad_karte: ['Samstag: Riesenrad-Abend für zwei.', 'Saturday: Ferris wheel evening for two.'],
  k33_rad_letzte: ['Letzten Samstag im Rad: {a} & {b}', 'Last Saturday on the wheel: {a} & {b}'], k33_rad_ab2: ['Ab Stufe 2: samstags Riesenrad-Abend.', 'From level 2: Saturday Ferris wheel evenings.'],
  k33_rad_stapel: ['Riesenrad-Abend: {a} & {b} drehen ihre Runden.', 'Ferris wheel evening: {a} & {b} go round.'],
  k33_rad_heute: ['Heute Abend im Riesenrad: {a} & {b}', 'On the Ferris wheel tonight: {a} & {b}'], k33_rad_leer: ['Heute fährt kein Paar. Eine Gondel bleibt frei.', 'No pair tonight. One gondola stays free.'],   // * *
  k33_plue1: ['{n} hat eine Plüsch-Eule gewonnen. Sie hat schon ein Bett.', '{n} won a plush owl. It already has a name and a bed.'], k33_plue3: ['Zwölf Würfe, ein Plüsch-Hase. {n} nennt das günstig.', 'Twelve throws, one plush rabbit. {n} calls it a bargain.'],
  k33_plueB: ['{n} hat einen Plüsch-Bären gewonnen. Er darf überall mit.', '{n} won a plush bear. It goes everywhere now.'],   // * (Fables plue2 „Papa trägt ihn“ passt nicht: im Bild trägt ihn das Kind)
  k33_w_titel: ['Weather with Wanda', 'Weather with Wanda'], k33_w_sub: ['Die nächsten drei Tage', 'The next three days'], k33_w_morgen: ['Morgen', 'Tomorrow'],
  k33_w_ab3: ['Warnungen sendet Wanda ab Stufe 3.', 'Wanda sends warnings from level 3.'], k33_w_ende: ['Das war das Wetter. Zurück zum Testbild.', 'That’s the weather. Back to the test card.'],
  k33_w_aus: ['Sendepause. Heute kein Wetterbericht.', 'Off air. No weather report today.'],   // *
  k33_w_sonne1: ['Sonne! Doch, wirklich. Ich hab zweimal nachgeschaut.', 'Sun! Yes, really. I checked twice.'], k33_w_sonne2: ['Sonne den ganzen Tag. Wäsche raus, Fogwick!', 'Sunshine all day. Washing out, Fogwick!'], k33_w_sonne3: ['Klarer Himmel. Bitte jemand einrahmen.', 'Clear skies. Somebody frame it.'],
  k33_w_regen1: ['Regen. Die Enten lassen danken.', 'Rain. The ducks send their thanks.'], k33_w_regen2: ['Schirme, Leute. Die großen.', 'Umbrellas, people. The big ones.'], k33_w_regen3: ['Nass von oben. Zur Abwechslung.', 'Wet from above. For a change.'],
  k33_w_schnee1: ['Schnee! Sucht jetzt schon den zweiten Fäustling.', 'Snow! Start looking for the other mitten now.'], k33_w_schnee2: ['Schnee bis zum Morgen. Der Hang ist frei für Schlitten.', 'Snow by morning. The hill is open for sledges.'], k33_w_schnee3: ['Weiß auf Grau. Sehr elegant.', 'White on grey. Very smart.'],
  k33_w_nebel1: ['Nebel. Ich weiß es. Ihr wisst es. Weiter.', 'Fog. I know. You know. Moving on.'], k33_w_nebel2: ['Nebel zum Anlehnen.', 'Fog thick enough to lean on.'], k33_w_nebel3: ['Sichtweite: die eigenen Schuhe. Eventuell.', 'Visibility: your own shoes. Possibly.'],
  k33_w_gewitter1: ['Gewitter am Abend. Sekunden zählen, Kinder!', 'Thunder tonight. Count the seconds, kids.'], k33_w_gewitter2: ['Gewitter. Fernseher ausstecken. Nach meiner Sendung.', 'Thunderstorm. Unplug the telly. After my show.'], k33_w_gewitter3: ['Blitze möglich. Die Katze weiß es schon.', 'Lightning likely. The cat already knows.'],
  k33_w_sturmN: ['Sturm. Hut festhalten, Schirm vergessen.', 'Gale. Hold your hat, forget the umbrella.'],   // *
  k33_w_sturm1: ['Wanda warnt: Morgen Sturm. Hut und Hühner festbinden.', 'Wanda warns: gale tomorrow. Tie down hat and hens.'], k33_w_sturm2: ['Sturmwarnung! Wäsche und Gartenzwerg ins Haus.', 'Storm warning! Bring in the washing and the gnome.'],
  k33_w_frost1: ['Wanda warnt: Frost heute Nacht. Tomaten zudecken.', 'Wanda warns: frost tonight. Tuck in the tomatoes.'], k33_w_frost2: ['Frostwarnung! Rohre, Rosen, Nasen: einpacken.', 'Frost warning! Pipes, plants, noses: wrap them.'],
  k33_w_stapel_sturm: ['Wanda warnt vor Sturm (Channel 6).', 'Wanda warns of a gale (Channel 6).'], k33_w_stapel_frost: ['Wanda warnt vor Frost (Channel 6).', 'Wanda warns of frost (Channel 6).'], k33_w_stapel_gewitter: ['Wanda warnt vor Gewitter (Channel 6).', 'Wanda warns of thunder (Channel 6).'],   // * letzter
  k33_w_ev_markt: ['Samstag ist Markttag. Korb nicht vergessen.', 'Saturday is market day. Bring a basket.'], k33_w_ev_jahr: ['Die Lantern Fair hat offen. Kleingeld einstecken.', 'The Lantern Fair is open. Bring small change.'], k33_w_ev_rad: ['Samstag dreht sich das Riesenrad. Für zwei.', 'Saturday the Ferris wheel turns. For two.'],
  k33_w_ev_premiere: ['Premiere im Gaslight. Warm anziehen, laut klatschen.', 'Opening night at the Gaslight. Wrap up, clap loudly.'], k33_w_ev_fest: ['{fest} steht an. Ich komme auch. Privat.', '{fest} is coming up. I’ll be there. Off duty.'], k33_w_ev_zirkus: ['Der Zirkus ist da. Ja, ihr dürft aufbleiben.', 'The circus is in town. Yes, you may stay up.'], k33_w_ev_nichts: ['Nichts los. Genießt es, solange es hält.', 'Nothing on. Enjoy it while it lasts.'],
  k33_w_mix_regen: ['Regen am Markttag. Dem Kraut ist das recht.', 'Rain on market day. The cabbages don’t mind.'], k33_w_mix_nebel: ['Fest im Nebel? Kennen wir. Laternen raus.', 'Festival in the fog? We’ve done worse. Lanterns out.'], k33_w_mix_schnee: ['Schnee zur Premiere. Früh losgehen, schön ankommen.', 'Snow for opening night. Leave early, arrive glamorous.'], k33_w_mix_sonne: ['Sonne am Jahrmarkt. Die Zuckerwatte schwitzt.', 'Sun at the fair. The candy floss is sweating.'],
  // Kurzwörter der Vorschau *
  k33_l_sonne: ['Sonne', 'Sun'], k33_l_regen: ['Regen', 'Rain'], k33_l_gewitter: ['Gewitter', 'Thunder'], k33_l_sturm: ['Sturm', 'Gale'], k33_l_schnee: ['Schnee', 'Snow'], k33_l_nebel: ['Nebel', 'Fog'], k33_l_frost: ['Frost', 'Frost'], k33_l_tau: ['Tauwetter', 'Thaw'],
  k33_z_frueh: ['früh', 'early'], k33_z_vorm: ['vormittags', 'morning'], k33_z_nachm: ['nachmittags', 'afternoon'], k33_z_abend: ['abends', 'evening'], k33_z_nacht: ['nachts', 'at night'],
  k33_e_markt: ['Markttag', 'Market day'], k33_e_premiere: ['Premiere', 'Premiere'], k33_e_zirkus: ['Zirkus', 'Circus'], k33_e_jahr: ['Jahrmarkt', 'Funfair'], k33_e_rad: ['Riesenrad', 'Ferris wheel'],
  s_m_k33rad: ['mit {n} im Riesenrad gefahren, ganz oben war es still', 'rode the Ferris wheel with {n}, very quiet at the top'] };   // *
if (window.I18N) for (const k in TXT) { if (I18N.de[k] == null) I18N.de[k] = TXT[k][0]; if (I18N.en[k] == null) I18N.en[k] = TXT[k][1]; }

const GB = window.GROSS32B; if (!GB || !window.SIM || !SIM.wetterLauf) { console.warn('kraft33: GROSS32B/Wetter fehlt'); return; }
const S = () => (window.G && G.S) || null, safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const tt = (k, o) => safe(() => window.t(k, o), k), esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fill = (s, o) => { for (const k in o || {}) s = s.split('{' + k + '}').join(o[k]); return s; }, zwei = (k, o) => ({ de: fill(TXT[k][0], typeof o === 'function' ? o('de') : o), en: fill(TXT[k][1], typeof o === 'function' ? o('en') : o) });
const tx = o => { const v = o == null ? '' : typeof o === 'string' ? o : (o[window.LANG] || o.de || ''); return window.pName ? window.pName(v) : v; };
const DB = b => safe(() => SIM.DB(b), {}), lvOf = b => Math.max(1, Math.min(4, (b && b.lv) || 1)), one = tp => { const s = S(); return s ? s.b.find(b => b.t === tp) : null; };
const act = b => !!b && !b.closed && !b.ohneWeg && b.betrieb !== 'leer' && (!DB(b).jobs || b.staff > 0);
const demo = () => !!(window.FOGWICK_DEMO || (window.DEMO && DEMO.on)), byId = id => id ? S().people.find(p => p.id === id) || null : null, pname = p => safe(() => PEOPLE.name(p), (p && p.first) || '');
const wuerfel = (a, n) => { let h = Math.imul(a + 17, 2654435761); h ^= h >>> 13; h = Math.imul(h, 1597334677); h ^= h >>> 16; return (h >>> 0) % n; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function K() { const s = S(); if (!s) return null; let k = s.kraft33; if (!k || typeof k !== 'object') k = s.kraft33 = { v: 1 }; if (!k.rr) k.rr = { d: -1, a: 0, b: 0, last: [] }; if (!Array.isArray(k.rr.last)) k.rr.last = []; if (!k.pl || !Array.isArray(k.pl.k)) k.pl = { d: -1, k: [] }; if (k.wd == null) k.wd = -1; return k; }
const melde = (k, o, ic, b) => { const d = b ? DB(b) : null; safe(() => NEWS.add({ k, cat: 'meldung', ic, col: 'blau', t: o, x: b ? (b.x + (d.w || 6) / 2) * 16 : undefined, y: b ? (b.y + (d.h || 4) / 2) * 16 : undefined })); };

// ====================== 3. Wetter: Vorschau ======================
const TAGE = 3, WMIN = 12, FELD = ['rainT', 'wet', 'nextRain', 'snowT', 'snow', 'thaw', 'thawD', 'winA', 'snow1'];   // WMIN: ab ~1 Spielstunde Niederschlag zählt der Tag als nass
const Q = () => safe(() => REPARATUR.K.QUELLEN, null) || { gewitter: { saison: [1], chance: 0.5 }, herbststurm: { saison: [2], chance: 0.6 }, frost: { saison: [3, 0], chance: 0.35 } };
const sturmArt = (su, day) => { const q = Q(), z = SIM.season(day); return su == null ? '' : q.gewitter.saison.includes(z) && su < q.gewitter.chance ? 'gewitter' : q.herbststurm.saison.includes(z) && su < q.herbststurm.chance ? 'sturm' : ''; };
const frostAm = day => { const s = S(), q = Q().frost; return !!(s.wx && q.saison.includes(SIM.season(day)) && SIM.wxWurf(s.wx, day, 4) < q.chance); };
// Läuft auf einer Kopie von jetzt bis zum Ende des n-ten Folgetags (Tag = 6 Uhr bis 6 Uhr). Tauwetter der kommenden Tage wird dabei in S.wx.th festgelegt.
function vorschau(n) { const s = S(); if (!s) return []; n = n || TAGE; const W = {}; for (const f of FELD) W[f] = s[f]; if (!s.wx) return []; const th = s.wx.th || (s.wx.th = {}); W.wx = Object.assign({}, s.wx, { th });
  const neu = d => ({ d, regen: 0, schnee: 0, ab: null, sturm: '', nebel: 0, frost: frostAm(d), tau: 0, z: SIM.season(d) }), out = []; let t = s.time, d = s.day, c = neu(d); const heute = c; const ende = s.day + n, dt = 0.25, step = dt / SIM.DAY_SEC; let g = 0;
  while (g++ < 30000) { const p = t; t += step; if (p < 0.25 && t >= 0.25) { d++; if (d > ende) break; c = neu(d); out.push(c); }
    if (t >= 1) t -= 1; const r0 = W.rainT > 0, s0 = W.snowT > 0; SIM.wetterLauf(W, dt, d, false); const r1 = W.rainT > 0, s1 = W.snowT > 0;
    if (r1) c.regen += dt; if (s1) c.schnee += dt; if ((r1 || s1) && c.ab == null) c.ab = (r0 || s0) ? 6 : t * 24; if (r1 && !r0 && !c.sturm) c.sturm = sturmArt(W.wx.su, d); if (c.z === 3 && W.thaw) c.tau = 1;
    if (t >= 0.27 && t < 0.27 + step && !r1 && !s1 && W.wet > 0.35) c.nebel = 1; }
  out.forEach((x, i) => { const v = out[i - 1] || heute; x.st = x.sturm && x.regen >= WMIN ? x.sturm : v && v.sturm && v.regen < WMIN && x.regen >= WMIN ? v.sturm : ''; });   // Beginn kurz vor 6 Uhr zählt zum neuen Tag
  for (const x of out) x.w = x.st || (x.schnee >= WMIN && x.schnee >= x.regen ? 'schnee' : x.regen >= WMIN ? 'regen' : x.nebel ? 'nebel' : 'sonne');
  return out; }
let VC = { k: '', v: [] };
const vor3 = () => { const s = S(), k = s.day + ':' + s.tick + ':' + (s.wx ? s.wx.s + ':' + s.wx.n : ''); if (VC.k !== k) VC = { k, v: vorschau(TAGE) }; return VC.v; };
function planen() { const s = S(); if (!s || !s.wx) return; for (const k in s.wx.th || {}) if (+k < s.day - 1) delete s.wx.th[k]; vorschau(TAGE); }
// Gewitter/Sturm hat begonnen (Haken reparatur.js). n = neue Schäden; gab es keine, zeigt sich der Sturm bei laufendem Sender trotzdem (Blitz, Laub im Wind) – die Vorhersage soll sichtbar stimmen.
const LOG = []; let STURM = '';
function sturm(q, n) { const s = S(); LOG.push([s.day, q === 'gewitter' ? q : 'sturm', n]); if (LOG.length > 200) LOG.shift(); if (!act(one('tvsender'))) return; STURM = q; if (q === 'gewitter' && !n) safe(() => REPARATUR.blitz()); }
// Was steht an?
const theater = () => { const b = one('theater'); return act(b) && !!window.GROSS32; };
function termine(d) { const L = [], wd = d % 7, jm = one('jahrmarkt'), lv = lvOf(jm);
  if (window.FKAL) safe(() => { const dj = FKAL.dJ(d), rh = S().b.some(b => b.t === 'rathaus' && !b.closed), f = rh && FKAL.KAL.find(k => k.aktiv && k.tage.includes(dj)); if (f) L.push({ k: 'fest', ic: f.marke, n: safe(() => window.FHERBST && FHERBST.DEF[f.id] ? FHERBST.name(f.id) : '', '') || tx(FKTXT.name[f.id]) });
    for (const e of FKAL.belegtAm(d)) L.push({ k: 'fest', ic: 'zettel', n: tx(FESTORT.ARTEN[e.art].name) }); });
  if (theater() && d % 14 === 6) L.push({ k: 'premiere', ic: 'k33_maske' });
  if ((wd === 5 && act(one('viehmarkt'))) || ([1, 3, 5].includes(wd) && safe(() => FLAECHE.liste('markt').length, 0))) L.push({ k: 'markt', ic: 'k33_korb', vieh: wd === 5 });
  if (jm && !jm.closed && safe(() => GB.fair().zb >= d, false)) L.push({ k: 'zirkus', ic: 'k33_zelt' });
  if (act(jm) && wd >= 4) { if (wd === 5 && lv >= 2) L.push({ k: 'rad', ic: 'k33_rad' }); else L.push({ k: 'jahr', ic: 'k33_rad' }); }
  return L; }
const terminText = e => e.k === 'fest' ? e.n : tt('k33_e_' + e.k);
// Wandas zwei Sätze: Wetter von morgen (oder Warnung) + ein Termin (oder Wetter und Termin am selben Tag)
function sprueche(b, V) { const v = V[0], s = S(), h = wuerfel(s.day, 997), L = []; if (!v) return L; const nacht = v.ab != null && (v.ab >= 18 || v.ab < 6);
  if (lvOf(b) >= 3 && v.w === 'sturm') L.push(tt('k33_w_sturm' + (1 + h % 2))); else if (lvOf(b) >= 3 && v.frost && v.w !== 'schnee' && !v.st) L.push(tt('k33_w_frost' + (1 + h % 2)));
  else if (v.w === 'sturm') L.push(tt('k33_w_sturmN'));
  else { let i = 1 + h % 3; if (v.w === 'gewitter' && i === 1 && !(v.ab >= 17)) i = 2; if (v.w === 'schnee' && i === 2 && !nacht) i = 3; if (v.w === 'sonne' && i === 2 && (v.regen || v.schnee)) i = 3; L.push(tt('k33_w_' + v.w + i)); }
  const T = V.map(x => termine(x.d)); let m = ''; V.forEach((x, i) => { const hat = k => T[i].some(e => e.k === k); if (m || i) return;   /* nur morgen: sonst widerspricht der Satz der ersten Kachel */
    if (x.w === 'regen' && hat('markt')) m = 'regen'; else if (x.w === 'nebel' && hat('fest')) m = 'nebel'; else if (x.w === 'schnee' && hat('premiere')) m = 'schnee'; else if (x.w === 'sonne' && x.z !== 3 && (hat('jahr') || hat('rad'))) m = 'sonne'; });
  const al = T.flat(), f = al.find(e => e.k === 'fest');
  if (f) L.push(m === 'nebel' ? tt('k33_w_mix_nebel') : tt('k33_w_ev_fest', { fest: f.n })); else if (m) L.push(tt('k33_w_mix_' + m));
  else { const k = ['premiere', 'zirkus', 'rad'].find(q => al.some(e => e.k === q)) || (al.some(e => e.k === 'markt' && e.vieh) ? 'markt' : T[0].some(e => e.k === 'jahr') ? 'jahr' : ''); if (k) L.push(tt('k33_w_ev_' + k)); else if (!al.length) L.push(tt('k33_w_ev_nichts')); else L.push(tt('k33_w_ende')); }
  return L; }
// Warnung (Stufe 3+), aus dem Tageswechsel
const warnArt = () => { const b = one('tvsender'); if (!b || !act(b) || lvOf(b) < 3 || demo()) return ''; const v = vorschau(1)[0]; if (!v) return ''; if (v.sturm) return v.sturm; return v.frost && safe(() => REPARATUR.bereit(1), false) ? 'frost' : ''; };
const warnt = () => { const k = K(); return !!k && k.wd === S().day; };   // Haken gross32b.js: am Warn-Tag keine zweite Zeile (Studiogast steht auf der Karte)
function warnen() { const k = K(), s = S(); if (k.wd === s.day) return; const a = warnArt(); if (!a) return; k.wd = s.day; melde('k33_warn', zwei('k33_w_stapel_' + a), a === 'frost' ? 'info' : 'regen', one('tvsender')); }

// ====================== 2. Riesenrad-Abend + Plüschtiere ======================
const story = p => safe(() => STIMME.story(p), !!(p.main || p.key || p.pate || p.story));
const da = p => p && p.st !== 'away' && !p.queue && !p.weg && !p.tot && !(p.verletzt > 0);
// Samstagabend (ab 17:30) frei? Wer dann Schicht hat, fährt nicht
const abendFrei = p => { if (p.bed != null && p.bed >= 15 && p.bed < 22.5) return false; const sh = safe(() => SIM.workDay(p) ? SIM.shiftOf(p) : null, null); if (!sh) return true; const [a, b] = sh; return a <= b ? b <= 17.5 || a >= 22 : b <= 17.5 && a >= 22; };
const RMIN = 20;   // [S] beide mögen sich mindestens so sehr
function passt(a, b) { if (!a.fam || !b.fam || !window.ALTER || !ALTER.ok(a, b) || story(a) || story(b)) return false; if (safe(() => FAM.related(a, b), true)) return false;
  const zus = a.fam.pa === b.id && b.fam.pa === a.id; if (zus) return a.fam.st === 'p' && a.fam.wd !== S().day;   /* am Hochzeitstag gehört der Abend der Hochzeit */ if (a.fam.pa || b.fam.pa || ['p', 'v', 'e'].includes(a.fam.st) || ['p', 'v', 'e'].includes(b.fam.st)) return false;
  if (!((a.crush === b.id && b.crush === a.id) || safe(() => FAM.likes(a, b.sex) && FAM.likes(b, a.sex), false))) return false;
  if (safe(() => NETZ.allein(a) || NETZ.allein(b), false)) return false; if ((a.zank && a.zank[b.id] > S().day) || (b.zank && b.zank[a.id] > S().day)) return false; return true; }
function paarWahl(wer) { const s = S(), k = K(), M = new Map(s.people.map(p => [p.id, p])), pause = new Set(k.rr.last), bf = safe(() => BALLSAAL33.heute(), null); if (bf) { pause.add(bf.a); pause.add(bf.b); }   /* 33-BALL: das Paar feiert heute im Grand */ let best = null, bs = -1;
  for (const a of s.people) { if (!(a.age >= 18) || !da(a) || !a.rel || pause.has(a.id) || !abendFrei(a) || (wer && !wer(a))) continue;
    for (const i in a.rel) { const v = a.rel[i]; if (v < RMIN || +i <= a.id) continue; const b = M.get(+i); if (!b || !da(b) || pause.has(b.id)) continue; const w = (b.rel && b.rel[a.id]) || 0; if (w < RMIN) continue;
      const sc = Math.min(v, w) + (a.crush === b.id ? 15 : 0) + (b.crush === a.id ? 15 : 0) + (a.fam && a.fam.pa === b.id ? 10 : 0) + wuerfel(a.id * 31 + b.id + s.day, 20); if (sc > bs && passt(a, b) && abendFrei(b) && (!wer || wer(b))) { bs = sc; best = [a, b]; } } }
  return best; }
function radWirkung() { const k = K(), r = k.rr; if (!r.a || r.d < 0 || r.d >= S().day) return; const a = byId(r.a), b = byId(r.b), d = r.d; r.a = r.b = 0; if (!a || !b || !passt(a, b)) return;   // weggezogen, inzwischen vergeben … → still nichts
  safe(() => { PEOPLE.relAdd(a, b, 6); PEOPLE.relAdd(b, a, 6); }); for (const [p, o] of [[a, b], [b, a]]) { p.mood = clamp((p.mood || 0) + 1.5, -10, 10); p.glow = Math.max(p.glow || 0, 2); safe(() => PEOPLE.mem(p, 'k33rad', { w: o.id })); }
  k.let = { d, a: a.id, b: b.id, na: a.first, nb: b.first }; r.last = [a.id, b.id].concat(r.last).slice(0, 6); }   // die letzten drei Paare pausieren
const PLT = ['k33eule', 'k33hase', 'k33baer'];
function pluesch() { const s = S(), k = K(), L = s.people.filter(p => p.age >= 4 && p.age <= 12 && p.home && p.st !== 'away' && !p.queue); if (!L.length) return; const o = wuerfel(s.day, L.length), out = []; for (let i = 0; i < L.length && out.length < 4; i++) { const p = L[(o + i * 7) % L.length]; if (!out.some(x => x[0] === p.id)) out.push([p.id, (out.length + s.day) % 3]); } k.pl = { d: s.day, k: out }; }
function radTag(still) { const s = S(), k = K(), jm = one('jahrmarkt'), wd = s.day % 7; if (k.rr.t === s.day) return; k.rr.t = s.day;
  if (!jm || demo()) { k.rr.a = k.rr.b = 0; return; } const auf = act(jm), l2 = lvOf(jm) >= 2;
  if (auf && l2) radWirkung(); else k.rr.a = k.rr.b = 0;
  if (!auf) return; if (wd === 5 && l2) { const P = paarWahl(); k.rr.d = s.day; k.rr.a = P ? P[0].id : 0; k.rr.b = P ? P[1].id : 0; k.rr.v = 1 + wuerfel(s.day, 6); k.rr.z = still ? 1 : 0; k.rr.g = 0; k.rr.s = 0; k.rr.n = 0; }
  if (wd === 6) pluesch(); }
// Samstagabend: das Paar geht hin (wenn beide frei sind), Herzen am Rad, eine Zeile im Stapel (nicht bei Feuerwerk der Stufe 4 oder wenn der Jahrmarkt heute schon etwas gemeldet hat)
const imBild = p => safe(() => { const V = G.view, [sx, sy] = V.toScreen(p.x, p.y - 3, 0), X = (sx - V.cam.x) * V.SCALE, Y = (sy - V.cam.y) * V.SCALE; return X > -40 && Y > -40 && X < innerWidth + 40 && Y < innerHeight + 40; }, true);
const freiJetzt = p => { const A = da(p) && p.act && (p.act.type === 'weg' ? p.act.then : p.act); return !!A && ['zuhause', 'freizeit', 'warten', 'drang'].includes(A.type) && !A.fest && !A.b33; };
function radAbend(h) { const k = K(), r = k.rr, s = S(), jm = one('jahrmarkt'); if (r.d !== s.day || !r.a || h < 17.5 || !act(jm) || lvOf(jm) < 2) return false; let a = byId(r.a), b = byId(r.b);
  const hin = p => safe(() => PEOPLE.go(p, jm, { type: 'freizeit', until: s.tick + Math.max(2, Math.ceil((22.5 - h) * 6)) }));
  if (!r.g) { if (h >= 21) { r.a = r.b = 0; return false; }   /* heute hat es niemand geschafft: Karte sagt es, keine Wirkung */
    let ok = freiJetzt(a) && freiJetzt(b);
    if (!ok && h >= 17.8 + 0.4 * (r.n | 0)) { r.n = (r.n | 0) + 1; const P = paarWahl(freiJetzt); if (P) { [a, b] = P; r.a = a.id; r.b = b.id; ok = true; } }   // einer schläft schon oder arbeitet länger: ein anderes Paar, das gerade frei ist (alle 24 Spielminuten ein Versuch)
    if (!ok) return false; r.g = 1; hin(a); hin(b); }
  if (!a || !b) return false;
  if (h < 22) for (const p of [a, b]) { if (p.needs) p.needs.drang = Math.min(p.needs.drang || 0, 25);   // niemand zieht die beiden anderswohin
    const A = p.act && (p.act.type === 'weg' ? p.act.then : p.act); if (!A || A.bid !== jm.id) { if (h < 21 && freiJetzt(p)) hin(p); } else if (p.act.type === 'freizeit') p.act.until = Math.max(p.act.until || 0, s.tick + 2);   // wer zuerst da ist, wartet
    if (h >= 18.5 && p.st === 'walk' && p.path && p.path.length && A && A.bid === jm.id && (h >= 21 || !imBild(p))) { const d = safe(() => SIM.doorOf(jm), null); if (d) { p.x = d[0] * 16 + 8; p.y = d[1] * 16 + 11; p.path = []; } } }   // weiter Weg: das letzte Stück ungesehen überspringen, sonst ist der Abend vorbei
  return h >= 18.5 && h < 22.5; }

// ---------- Tageswechsel (nach gross32b nachEco) ----------
{ const o = GB.nachEco; GB.nachEco = function () { const s = S(), k = K(), F = s && s.fair32 || {}, vf = F.foto || '', vz = F.zd == null ? -1 : F.zd, vj = F.fj ? F.fj.y : -1; try { warnen(); } catch (e) { console.warn('kraft33 warnung', e); }
  const r = o.apply(this, arguments); const G2 = (s && s.fair32) || {}; try { if (k) radTag((G2.foto || '') !== vf || (G2.zd == null ? -1 : G2.zd) !== vz || (G2.fj ? G2.fj.y : -1) !== vj); } catch (e) { console.warn('kraft33 rad', e); } return r; }; }

// ---------- Das Paar in der obersten Gondel ----------
// Das Rad ist ein festes Bild; die Gondel ganz oben bekommt ein kleines Bild mit den echten Köpfen der beiden (einmal je Paar gebaut, danach nur kopiert wie ein Auto).
let PAAR = null, PK = '', PB = null, HB = null;
const lin3 = h => [1, 3, 5].map(i => Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2));
function leer(w, h, ax, ay) { const n = w * h; return { w, h, ax, ay, alb: new Float32Array(n * 3), nrm: new Float32Array(n * 3), emi: new Float32Array(n * 3), dep: new Float32Array(n).fill(-1e9), spec: new Float32Array(n), a: new Float32Array(n), lights: [], smoke: [], steam: [], fogE: [] }; }
function punkt(sp, x, y, c, e, nr) { if (x < 0 || y < 0 || x >= sp.w || y >= sp.h) return; const k = y * sp.w + x, N = nr || [0, 0.75, 0.66]; for (let i = 0; i < 3; i++) { sp.alb[k * 3 + i] = c[i]; sp.nrm[k * 3 + i] = N[i]; sp.emi[k * 3 + i] = c[i] * e; } sp.dep[k] = 0; sp.a[k] = 1; }
function gondelBild(a, b) { const W = 19, KOPF = 9, H = KOPF + 7, sp = leer(W, H, 9, H), rot = lin3('#d8342e'), dkl = lin3('#8a1c20'), gold = lin3('#f0c040'), hell = lin3('#fff0c8'), rand = lin3('#2a1c1c');
  [[a, 0, 5], [b, 1, 13]].forEach(([p, dir, mx]) => { const f = PEOPLEART.make(PEOPLE.lookNow(p)).get('idle', dir, 0); let top = 0; aus: for (; top < f.h; top++) for (let x = 0; x < f.w; x++) if (f.a[top * f.w + x] > 0.5) break aus;
    for (let y = 0; y < KOPF + 1; y++) for (let x = -4; x <= 4; x++) { const X = f.ax + x, Y = top + y, k = Y * f.w + X; if (X < 0 || X >= f.w || Y >= f.h || !(f.a[k] > 0.5)) continue; punkt(sp, mx + x, y, [f.alb[k * 3], f.alb[k * 3 + 1], f.alb[k * 3 + 2]], 0.35, [f.nrm[k * 3], f.nrm[k * 3 + 1], f.nrm[k * 3 + 2]]); } });   // Köpfe und Schultern, einander zugewandt; warmes Gondellicht
  for (let y = 0; y < 7; y++) { const e = y > 4 ? y - 4 : 0; for (let x = 1 + e; x < W - 1 - e; x++) { const kante = x === 1 + e || x === W - 2 - e || y === 6; punkt(sp, x, KOPF + y, y === 0 ? gold : kante ? rand : y === 1 ? hell : (x >> 1) & 1 ? rot : dkl, y === 0 ? 0.9 : 0.3); } }
  return sp; }
function herzBild() { const sp = leer(7, 6, 3, 6), M = ['.kk.kk.', 'kprkrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...'], C = { k: lin3('#2a2430'), r: lin3('#e0303a'), p: lin3('#ff9ab0') }; M.forEach((z, y) => { for (let x = 0; x < 7; x++) if (C[z[x]]) punkt(sp, x, y, C[z[x]], z[x] === 'k' ? 0 : 1.1); }); return sp; }
function paarStand(jm, abend, h) { const r = K().rr, a = abend && byId(r.a), b = abend && byId(r.b), da2 = p => p && p.st === 'in' && p.loc === jm.id; if (!da2(a) || !da2(b)) { PAAR = null; return; }
  const key = a.id + ':' + b.id; if (PK !== key) { PB = safe(() => gondelBild(a, b), null); PK = key; HB = HB || herzBild(); } if (!PB) return; const q = FESTORT.lokal(jm, 104.2, 16);
  if (!PAAR) PAAR = { t0: performance.now() }; r.s = 1; if (!r.z && lvOf(jm) < 4) { r.z = 1; melde('k33_rad', zwei('k33_rad_stapel', { a: a.first, b: b.first }), 'herz', jm); } PAAR.x = q[0]; PAAR.y = q[1]; }
// Haken render.js (nach den Figuren): nur Kopieren zweier fertiger Bilder. Rad-Mitte 23 hoch, Radius 17 → oberste Gondel hängt bei etwa 35
function zeichne(spr, OX, OY, cx, cy) { if (!PAAR || !PB) return; const X = Math.round(OX + PAAR.x - PAAR.y), Y = Math.round(OY + (PAAR.x + PAAR.y) / 2 - 34), o = PAAR.x + PAAR.y + 90, t = ((performance.now() - PAAR.t0) / 1000 + 6) % 10;
  spr(PB, X - PB.ax, Y - PB.ay, cx, cy, o); if (t < 2.4) spr(HB, X - HB.ax + Math.round(Math.sin(t * 3)), Y - PB.h - 1 - Math.round(t * 3) - HB.ay, cx, cy, o); }

// ---------- laufend (400 ms, nur Lichter; nie je Bild) ----------
const P0 = (k, x, y, o) => safe(() => SIM.addP(k, x, y, o)), LF = ['#ffd27a', '#ff9ab0', '#9fe8ff', '#fff3c0'];
let tl = 0;
function takt() { const s = S(); if (!s || !window.G || G.paused || document.hidden) return; tl++; const jm = one('jahrmarkt'), h = (s.time || 0) * 24;
  if (jm && !demo()) { const im = (x, y) => FESTORT.lokal(jm, x, y), fest = s.fest && s.fest.ort === 'jahrmarkt' && s.fest.bid === jm.id, abend = radAbend(h);
    if (fest) for (let i = 0; i < 4; i++) { const a = tl * 0.42 + i * Math.PI / 2; { const q = im(28 + Math.cos(a) * 9.4, 46 + Math.sin(a) * 9.4); P0('spark', q[0], q[1], { z: 16.5, vz: 0, g: 0, life: 0.9, col: LF[i] }); } }   // Lichter laufen um das Kettenkarussell
    if ((fest || abend) && lvOf(jm) >= 2) for (let i = 0; i < 3; i++) { const a = -tl * 0.3 + i * 2.094; { const q = im(104 + Math.cos(a) * 17, 18); P0('spark', q[0], q[1], { z: 23 + Math.sin(a) * 17, vz: 0, g: 0, life: 1, col: LF[(i + tl) & 3] }); } }
    paarStand(jm, abend, h); } else PAAR = null;
  if (STURM) { if (!(s.rainT > 0)) STURM = ''; else if (STURM === 'herbststurm' && s.b.length) for (let i = 0; i < 6; i++) { const b = s.b[(Math.random() * s.b.length) | 0]; P0('dust', b.x * 16 + Math.random() * 40, b.y * 16 + Math.random() * 30, { z: 10 + Math.random() * 26, vx: 55 + Math.random() * 30, vy: -12, vz: 4 - Math.random() * 12, life: 0.9 }); } } }
setInterval(() => { try { takt(); } catch (e) { /* egal */ } }, 400);
// Verlobung nach dem Riesenrad: nur melden, wenn familie.js sie wirklich auslöst
{ let n = 0; (function ev() { if (window.G && G.on) return void G.on('event', e => { if (e && e.type === 'fam' && e.k === 'verlobt') { const k = S() && K(), l = k && k.let; if (l && S().day - l.d <= 1 && ((l.a === e.a && l.b === e.b) || (l.a === e.b && l.b === e.a))) l.vl = 1; } }); if (++n < 200) setTimeout(ev, 250); })(); }

// ---------- Plüschtier als Requisit (gezeichnet in eigenes-leben-art.js, damit auch der Figuren-Thread der Nahansicht es kennt) ----------
function requisit() { const A = window.AKTART, PE = window.PEOPLE; if (!A || !A.ext || !PE || !PE.lookNow || !window.AKT) return false; if (PE.lookNow.k33) return true;
  const o = PE.lookNow, C = new WeakMap(); const w = function (p) { const L = o.apply(this, arguments), s = S(), k = s && s.kraft33; if (!L || !k || !k.pl || k.pl.d !== s.day || p.st === 'in' || p.st === 'away') return L; let e = null; for (const x of k.pl.k) if (x[0] === p.id) { e = x; break; }
    if (!e || L.__akt || !(p.age < 14)) return L; let m = C.get(p); if (m && m.L === L && m.a === e[1]) return m.o; const q = Object.assign({}, L); Object.defineProperty(q, '__akt', { value: { prop: PLT[e[1]], ph: 0, n: 1, old: false, season: 0, h3: 0 }, enumerable: false }); C.set(p, { L, a: e[1], o: q }); return q; };
  w.k33 = 1; PE.lookNow = w; return true; }

// ====================== Bilder: Wetter 24×24, Termine 12×12 ======================
const BC = {};
function bild(k) { if (BC[k]) return BC[k]; const n = k.startsWith('k33_') ? 12 : 24, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), R = (x, y, w, h, q) => { g.fillStyle = q; g.fillRect(x, y, w, h); };
  const kreis = (cx, cy, r, q) => { for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r + r * 0.8 - y * y)); R(cx - w, cy + y, w * 2 + 1, 1, q); } };
  const sonne = (cx, cy, r) => { kreis(cx, cy, r + 1, '#b8641c'); kreis(cx, cy, r, '#ffc83a'); kreis(cx - 1, cy - 1, r - 2, '#ffe078'); R(cx - 2, cy - 3, 2, 1, '#fff6cc'); R(cx - 3, cy - 2, 1, 2, '#fff6cc'); };
  const strahl = (cx, cy, a, b) => { for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4; for (let r = a; r <= b; r++) R(Math.round(cx + Math.cos(w) * r * (i & 1 ? 0.94 : 1)), Math.round(cy + Math.sin(w) * r * (i & 1 ? 0.94 : 1)), 1, 1, r === b ? '#f08a28' : '#ffb830'); } };
  const wolke = (x, y, P) => { const [k0, a, b, h] = P; for (const [dx, dy, r] of [[5, 6, 4], [10, 4, 5], [15, 6, 4]]) kreis(x + dx, y + dy, r, k0); R(x + 1, y + 6, 18, 5, k0); for (const [dx, dy, r] of [[5, 6, 3], [10, 4, 4], [15, 6, 3]]) kreis(x + dx, y + dy, r, a); R(x + 2, y + 6, 16, 4, a); R(x + 2, y + 8, 16, 2, b); R(x + 4, y + 7, 3, 1, b); R(x + 12, y + 7, 4, 1, b); R(x + 8, y + 1, 3, 1, h); R(x + 7, y + 2, 2, 1, h); R(x + 3, y + 4, 2, 1, h); };
  const HELL = ['#5a6a80', '#eef2f6', '#c4d0dc', '#ffffff'], GRAU = ['#38445a', '#a8b4c4', '#8290a4', '#ccd6e0'], DUNKEL = ['#20263a', '#66708a', '#4a5470', '#8c98b0'];
  if (k === 'sonne') { strahl(12, 12, 8, 10); sonne(12, 12, 5); }
  else if (k === 'regen') { wolke(2, 2, GRAU); for (const [x, y] of [[5, 15], [10, 16], [15, 15], [7, 19], [12, 20], [17, 19]]) { R(x, y, 1, 2, '#8ad0ff'); R(x - 1, y + 2, 1, 1, '#4a94e0'); R(x, y + 2, 1, 1, '#4a94e0'); } }
  else if (k === 'gewitter') { wolke(2, 1, DUNKEL); for (const [x, y, w] of [[12, 12, 3], [11, 13, 3], [10, 14, 3], [9, 15, 5], [11, 16, 3], [10, 17, 3], [10, 18, 2], [9, 19, 2], [9, 20, 1]]) { R(x + 1, y, w, 1, '#c87818'); R(x, y, w, 1, '#ffe24a'); } R(12, 12, 1, 1, '#fffbd0'); R(11, 15, 1, 1, '#fffbd0'); for (const [x, y] of [[4, 14], [6, 18], [18, 14], [16, 18]]) { R(x, y, 1, 2, '#8ad0ff'); R(x - 1, y + 2, 1, 1, '#4a94e0'); } }
  else if (k === 'sturm') { wolke(3, 0, DUNKEL); const wind = (y, x0, x1, q) => { R(x0, y, x1 - x0, 1, q); R(x1, y - 1, 1, 1, q); R(x1, y - 2, 1, 1, q); R(x1 - 1, y - 3, 1, 1, q); R(x1 - 2, y - 2, 1, 1, q); }; wind(15, 1, 15, '#e4eef6'); wind(18, 5, 21, '#b8cce0'); wind(21, 2, 13, '#e4eef6'); for (const [x, y, q] of [[18, 13, '#e07a2c'], [3, 18, '#d8a030'], [17, 21, '#c8482a']]) { R(x, y, 2, 1, q); R(x + 1, y + 1, 1, 1, '#7a3a18'); } }
  else if (k === 'schnee') { wolke(2, 1, HELL); for (const [x, y] of [[5, 15], [11, 17], [17, 15], [8, 20], [15, 21]]) { R(x - 1, y, 3, 1, '#ffffff'); R(x, y - 1, 1, 3, '#ffffff'); R(x, y, 1, 1, '#a8d4f4'); } }
  else if (k === 'nebel') { sonne(12, 8, 4); for (const [y, x, w, q] of [[10, 3, 17, '#dfe6ec'], [11, 2, 19, '#c2ccd6'], [14, 5, 17, '#eef2f5'], [15, 4, 18, '#b4c0cc'], [18, 1, 16, '#dfe6ec'], [19, 2, 17, '#a6b4c2'], [22, 7, 13, '#c2ccd6']]) R(x, y, w, 1, q); }
  else if (k === 'frost') { const q = '#d8f2ff', q2 = '#7ab8e8'; R(12, 2, 1, 21, q); R(2, 12, 21, 1, q); for (let i = -7; i <= 7; i++) { R(12 + i, 12 + i, 1, 1, q2); R(12 + i, 12 - i, 1, 1, q2); } for (const [x, y] of [[10, 4], [14, 4], [10, 20], [14, 20], [4, 10], [4, 14], [20, 10], [20, 14], [11, 5], [13, 5], [11, 19], [13, 19], [5, 11], [5, 13], [19, 11], [19, 13]]) R(x, y, 1, 1, q); R(11, 11, 3, 3, '#ffffff'); }
  else { const M = { k33_korb: ['............', '...bbbbbb...', '..b......b..', '..bRRgGGgb..', '..RrRgGyyG..', '.bbbbbbbbbb.', '.bCbCbCbCbb.', '.bbCbCbCbCb.', '..bCbCbCbb..', '..bbbbbbbb..', '............', '............'],
      k33_maske: ['............', 'yyyyy.......', 'yYkYy.......', 'yYYYyBBBBB..', 'yrYryBkBkB..', '.yrryBBBBB..', '..yyBBrrBB..', '....BrBBrB..', '.....BBBB...', '......BB....', '............', '............'],
      k33_zelt: ['.....r......', '.....rR.....', '.....y......', '....rCr.....', '...rrCrr....', '..rrCCCrr...', '.rrCCrCCrr..', 'yyyyyyyyyyy.', '.rCrCkCrCr..', '.rCrkkkrCr..', '.rCrkkkrCr..', '............'],
      k33_rad: ['....RRR.....', '..CC.C.CC...', '.C.C.C.C.C..', '.B..CCC..g..', 'C.CC.y.CC.C.', 'yCCCyyyCCCy.', 'C.CC.y.CC.C.', '.g..CbC..B..', '.C.Cb.bC.C..', '..CCb.bCC...', '...b.R.b....', '..bb...bb...'] }[k];
    const Pq = { b: '#8a5a2c', C: '#fff0d0', R: '#e8503e', r: '#b8282a', g: '#2c8a48', G: '#62b84c', y: '#e8b838', Y: '#ffe890', k: '#2a1e16', B: '#5a9ae0' }; if (M) M.forEach((z, y) => { for (let x = 0; x < z.length; x++) if (Pq[z[x]]) R(x, y, 1, 1, Pq[z[x]]); }); }
  return BC[k] = c.toDataURL(); }
const evBild = ic => ic.startsWith('k33_') ? bild(ic) : (window.KALART ? KALART.icon(ic) : '');
const WANDA = { body: 'slim', skin: 's2', hair: { style: 'dauerwelle', color: 'kupfer' }, face: { shape: 'oval', lashes: true }, top: 'bluse:creme:tuerkis', jacket: 'blazer:tuerkis', bottom: 'rock:navy', shoes: 'halbschuhe:schwarz', accessory: ['ohrringe'], makeup: 'koralle', age: 38, sex: 'f' };
let WB = ''; const wanda = () => WB || (WB = safe(() => PEOPLEART.portrait(WANDA, 'nett', 48, { age: 38, sex: 'f' }).toDataURL(), ''));

// ====================== Karten ======================
const zeit = v => { if (v.ab == null || v.w === 'nebel' || v.w === 'sonne') return v.w === 'nebel' ? tt('k33_z_frueh') : ''; const h = v.ab; return tt('k33_z_' + (h >= 6 && h < 8 ? 'frueh' : h >= 8 && h < 12 ? 'vorm' : h >= 12 && h < 17.5 ? 'nachm' : h >= 17.5 && h < 22 ? 'abend' : 'nacht')); };
let HC = { k: '', h: '' };
function wetterHtml(b) { if (!b || b.t !== 'tvsender' || demo()) return ''; if (!act(b)) return '<p class="sm mut">' + esc(tt('k33_w_aus')) + '</p>'; const V = vor3(); if (!V.length) return '';
  const s = S(), key = VC.k + window.LANG + b.lv + s.b.length; if (HC.k === key) return HC.h;
  let h = '<div class="k33tv"><div class="k33kopf"><b>' + esc(tt('k33_w_titel')) + '</b><small>' + esc(tt('k33_w_sub')) + '</small></div><div class="k33tage">';
  V.forEach((v, i) => { const z = zeit(v), T = termine(v.d);
    h += '<div class="k33t"><b>' + esc(i ? tt('s_wd' + v.d % 7) : tt('k33_w_morgen')) + '</b><img class="k33w" alt="" src="' + bild(v.w) + '"><span>' + esc(tt('k33_l_' + v.w)) + '</span><small>' + (z ? esc(z) : '\u00a0') + '</small>'
      + (v.frost ? '<em class="k33f"><img alt="" src="' + bild('frost') + '">' + esc(tt('k33_l_frost')) + '</em>' : v.tau ? '<em class="k33f">' + esc(tt('k33_l_tau')) + '</em>' : '')
      + T.map(e => '<em><img alt="" src="' + evBild(e.ic) + '"><span>' + esc(terminText(e)) + '</span></em>').join('') + '</div>'; });
  const L = sprueche(b, V), st = V.some(v => v.sturm || v.frost) && lvOf(b) < 3; h += '</div><div class="k33w2">' + (wanda() ? '<img alt="Wanda" src="' + wanda() + '">' : '') + '<div>' + L.map(x => '<p>' + esc(x) + '</p>').join('') + (st ? '<small>' + esc(tt('k33_w_ab3')) + '</small>' : '') + '</div></div></div>';
  HC = { k: key, h }; return h; }
function karteJm(b, o) { o.lines = o.lines || []; const s = S(), k = K(), L = [], lv = lvOf(b), r = k.rr, l = k.let, h = s.time * 24;
  if (s.fest && s.fest.ort === 'jahrmarkt' && s.fest.bid === b.id) L.push(tt('k33_fo_jetzt', { fest: tx(safe(() => FESTORT.ARTEN[s.fest.art].name, '')) }));
  if (lv < 2) L.push(tt('k33_rad_ab2'));
  else if (r.d === s.day && act(b)) { const a = byId(r.a), c = byId(r.b); if (a && c) { let v = r.v || 1; if (v === 4 && !s.people.some(p => p.first === 'Alma' && story(p))) v = 1; L.push(tt(r.s || h < 6 ? 'k33_rad' + v : 'k33_rad_heute', { a: a.first, b: c.first })); } else L.push(tt('k33_rad_leer')); }
  else { if (l && s.day - l.d <= 7) L.push(tt(l.vl ? 'k33_rad_verlobt' : 'k33_rad_letzte', { a: l.na, b: l.nb })); L.push(tt('k33_rad_karte')); }
  if (k.pl.d === s.day) { const e = k.pl.k.find(x => byId(x[0])); if (e) L.push(tt(['k33_plue1', 'k33_plue3', 'k33_plueB'][e[1]], { n: byId(e[0]).first })); }
  if (window.FKAL && !demo()) { const e = safe(() => FKAL.state.eig.find(q => q.jm && q.tag >= s.day), null); L.push(e ? tt('k33_fo_next', { fest: tx(FESTORT.ARTEN[e.art].name), datum: safe(() => FKUI.tagText(e.tag), '') }) : tt('k33_fo_karte') + ' ' + tt('k33_fo_wirk', { p: 25 }) + '.'); }
  o.lines.unshift(...L);
  if (window.FESTORT && act(b) && s.b.some(x => x.t === 'rathaus' && !x.closed)) { o.actions = o.actions || []; o.actions.push({ id: 'k33plan', label: window.LANG === 'en' ? 'Plan a festival' : 'Fest planen', fn: () => { setTimeout(() => safe(() => FESTORT.planer()), 60); return false; } }); } }
const CSS = '.k33tv{margin:4px 0 8px;border:3px solid #3a2a1a;border-radius:8px;background:#24344e;color:#fff3d6;box-shadow:inset 0 0 0 2px #0e1626;padding:6px;overflow:hidden}.k33tv p{margin:0;color:inherit}'
  + '.k33kopf{display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:0 2px 5px}.k33kopf b{color:#ffd27a;font-size:15px}.k33kopf small{font-size:12px;color:#c4d4ea}'
  + '.k33tage{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.k33t{background:#3a5a86;border:2px solid #16223a;border-radius:4px;padding:4px 3px;display:flex;flex-direction:column;align-items:center;min-width:0;text-align:center;line-height:1.15}.k33t>b{font-size:13px;color:#fff3d6}.k33t>span{font-size:14px}.k33t>small{font-size:12px;color:#c9dcf2}'
  + '.k33t img{image-rendering:pixelated}.k33w{width:48px;height:48px;margin:2px 0}.k33t em{display:flex;align-items:center;gap:3px;font-style:normal;font-size:12px;margin-top:3px;max-width:100%;text-align:left}.k33t em>span{min-width:0;overflow-wrap:anywhere;hyphens:auto}.k33t em img{width:18px;height:18px;flex:0 0 auto}.k33f{color:#d8f2ff}'
  + '.k33w2{display:flex;gap:7px;align-items:center;margin-top:6px}.k33w2>img{width:48px;height:48px;flex:0 0 auto;image-rendering:pixelated;background:#5a86a8;border:2px solid #16223a;border-radius:4px}.k33w2>div{flex:1 1 auto;min-width:0;background:#fff6e2;color:#3a2a1a;border-radius:6px;padding:5px 7px;font-size:13px;line-height:1.25}.k33w2 small{font-size:12px;opacity:.75}'
  + '.fk-ortw{min-height:40px;font-size:13px!important;padding:3px 8px!important;margin-top:4px;align-self:flex-start}.fk-ortw.on{background:#5f9a3c;color:#fff}';
function anschluss() { if (!window.G || !G.buildingInfo || !window.ui || !ui.statPh || !G.buildingInfo._k32) return false;   // nach kraft32, damit die Zeilen oben stehen
  if (!G.buildingInfo._k33) { const alt = G.buildingInfo, w = function (b) { const o = alt.apply(this, arguments); try { if (o && b && b.t === 'jahrmarkt') karteJm(b, o); } catch (e) { console.warn('kraft33 karte', e); } return o; }; for (const k in alt) w[k] = alt[k]; w._k33 = 1; G.buildingInfo = w; }
  if (!ui.statPh._k33) { const o = ui.statPh, w = function (b, col) { const h = o.apply(this, arguments); let x = ''; try { if (!col) x = wetterHtml(b); } catch (e) { console.warn('kraft33 wetter', e); } return x + h; }; for (const k in o) w[k] = o[k]; w._k33 = 1; ui.statPh = w; }
  if (!document.getElementById('k33css')) { const s = document.createElement('style'); s.id = 'k33css'; s.textContent = CSS; document.head.appendChild(s); } K(); return requisit(); }
{ let n = 0; (function an() { let ok = false; try { ok = anschluss(); } catch (e) { /* egal */ } if (!ok && ++n < 200) setTimeout(an, 250); })(); }
window.KRAFT33 = { zeichne, get paarBild() { return PAAR && PB; }, planen, vorschau, sturm, warnt, termine, sprueche, paarWahl, passt, radTag, pluesch, bild, wetterHtml, radPaar: id => { const s = S(), r = s && s.kraft33 && s.kraft33.rr; return !!r && r.d === s.day && !!id && (r.a === id || r.b === id); }, frostAm, K, LOG, TXT };
})();
