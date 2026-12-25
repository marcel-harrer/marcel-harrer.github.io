// hauptplatz.js – HPLATZ (Etappe H1, 25.12.2026). Konzept: /konzept/Hauptplatz und Festkalender.md (B1–B4).
// · Die Fläche `markt` (Kennung bleibt) heißt Hauptplatz. Die größte Markt-Fläche ist der Hauptplatz, kleinere heißen Marktplatz.
// · Platz-Stufe P1–P4 hängt an den Feldern (6/12/20/36), Ausbaustufe gibt nur die Obergrenze frei (11/19/35/54), Ausbau braucht Einwohner (30/80/200).
// · Ein altes 3×3-Gebäude `square` direkt an der Fläche zählt 9 Felder dazu; allein zählt es als P1.
// · Große Teile neu (FLDEF.markt.gross): Fest-Kern 3×3 (ab 12, frei gehalten für Tanne/Bühne), Fahnenmast, Rathaus-Uhr, Musikpavillon (ab 24), Bühne (ab 36), Fahnenreihe.
// · Buden-Plätze = Stand-Plätze der Fläche (nach Nähe zur Mitte). Während eines Kalender-Festes zeigt flaechen-art.js dort Fest-Buden (Haken // HPLATZ → HPLATZ.teil).
// · Alte Stände: Kennung, Felder, Stufe, Name bleiben. Einmal Rosie-Brief „Der Platz kann wachsen“ + Gutschein 4 Platz-Felder (beim nächsten Ziehen erstattet).
// · Haken (alle // HPLATZ bzw. /* HPLATZ */): festort.js ortVon('platz') + platzDaten (Kern frei), feste.js planOrt/ortKey/Ketten, flaechen-art.js teil/Uhr,
//   flaechen-ui.js Vorschau-Zeile/Fenster-Zeilen/Stufen-Grenze. SIM.flAusbau/flInfo/flMalen werden hier umhüllt (sim.js bleibt unverändert).
(function () {
'use strict';
const T = 16;
const Fl = () => window.FLAECHE, S = () => window.SIM && SIM.S, safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const en = () => window.LANG === 'en', L = (de, e) => en() ? e : de, fill = (s, p) => { for (const k in p) s = s.split('{' + k + '}').join(p[k]); return s; };
const MAXF = [11, 19, 35, 54], AB = [6, 12, 20, 36], POP = [20, 30, 80, 200], BUDEN = [2, 4, 7, 10];
const STUFE = [['Dorfplatz', 'Village Green'], ['Marktplatz', 'Market Square'], ['Hauptplatz', 'Main Square'], ['Großer Hauptplatz', 'Grand Main Square']];
const GRATIS = 4;
// ---------- 1. Flächen-Katalog umbauen (vor dem Laden: FLDEF ist ein geteiltes Objekt) ----------
function umbau() { const F = Fl(); if (!F || !F.FLDEF || !F.FLDEF.markt) return false; const d = F.FLDEF.markt; if (d._hp) return true; d._hp = 1; d.max = MAXF.slice();
  // Reihenfolge = Vorrang: Kern zuerst (innerste Stelle), dann Brunnen, Pavillon, Bühne. Gültige alte Anker (Brunnen) bleiben.
  d.gross.unshift({ k: 'kern', ok: n => n >= AB[1], s: () => 3 });
  // Brunnen weicht dem Kern: klein (1×1) als Randteil bis 24 Felder, ab 25 der große Brunnen (2×2) als eigenes Teil
  const bi = d.gross.findIndex(g => g.k === 'brunnen'); if (bi >= 0) d.gross.splice(bi, 1, { k: 'grossbrunnen', ok: n => n >= 25, s: () => 2 }, { k: 'brunnen', ok: n => n >= 9 && n < 25, s: () => 1, rand: 1 });
  d.gross.push({ k: 'musikpavillon', ok: n => n >= 24, s: () => 2 }, { k: 'buehne', ok: n => n >= AB[3], s: () => 3 },
    { k: 'fahnenmast', ok: n => n >= AB[0], s: () => 1, rand: 1 }, { k: 'uhr', ok: n => n >= AB[1], s: () => 1, rand: 1 }, { k: 'fahnen', ok: n => n >= AB[3], s: () => 1, rand: 1 });
  return true; }
umbau();
// ---------- 2. Stufe, Hauptplatz, square ----------
const stufeVon = n => n >= AB[3] ? 4 : n >= AB[2] ? 3 : n >= AB[1] ? 2 : n >= AB[0] ? 1 : 0;
function squareAn(id) { const s = S(), F = Fl(); if (!s || !F) return null; const cs = new Set(F.zellen(id)), MW = F.MW;
  for (const b of s.b) { if (b.t !== 'square' || b.closed) continue; const d = safe(() => SIM.DB(b), null) || { w: 3, h: 3 };
    for (let y = b.y - 1; y <= b.y + d.h; y++) for (let x = b.x - 1; x <= b.x + d.w; x++) if (cs.has(y * MW + x)) return b; } return null; }
let HC = { k: '', id: 0 };
function hauptId() { const F = Fl(), s = S(); if (!F || !F.liste || !s) return 0; const k = F.gver + ':' + s.b.length; if (HC.k === k) return HC.id;
  let best = 0, bn = -1; for (const id of F.liste('markt')) { const f = F.get(id); if (f && f.n > bn) { bn = f.n; best = id; } } HC = { k, id: best }; return best; }
// Platz-Info: { id, n (inkl. square), stufe 0–4, name, buden, kern:[x,y]|null, sq }
function info(id) { const F = Fl(); id = id || hauptId(); const f = id && F && F.get(id); if (!f) { const s = S(), sq = s && s.b.find(b => b.t === 'square' && !b.closed); return sq ? { id: 0, n: 9, stufe: 1, sq: sq.id, buden: BUDEN[0], kern: null, name: STUFE[0][en() ? 1 : 0] } : null; }
  const sq = squareAn(id), n = f.n + (sq ? 9 : 0), st = stufeVon(n), plan = F.inhalt(id), kg = plan && plan.gross.find(g => g.k === 'kern');
  return { id, n, nf: f.n, stufe: st, sq: sq ? sq.id : 0, buden: st ? BUDEN[st - 1] : 0, kern: kg ? [kg.x, kg.y] : null, name: st ? STUFE[st - 1][en() ? 1 : 0] : '', haupt: id === hauptId() }; }
// Einwohner-Grenze für den Ausbau: Stufe 2 ab 30, 3 ab 80, 4 ab 200 [S]
function maxLv() { const s = S(), p = s ? s.people.length : 0; let lv = 1; for (let i = 1; i < 4; i++) if (p >= POP[i]) lv = i + 1; return lv; }
// ---------- 3. Ort für Feste (festort.js ortVon('platz')) ----------
// Hauptplatz nur, wenn sein Fest-Kern liegt (Tanne/Bühne haben Platz) – sonst wie bisher square, dann Rathaus. Kleiner Platz = Fest am Rathaus.
function ortPlatz() { const id = hauptId(); if (!id) return null; const I = info(id); return I && I.kern ? { o: 'platz', fl: id } : null; }
// Buden-Plätze: Stand-Felder des Platzes nach Nähe zur Mitte (Kern bzw. Mittelpunkt), fest je Flächen-Version
const BP = new Map();
function budenPlaetze(id) { const F = Fl(); if (!F || !id) return []; const ver = F.version(id) + ':' + F.gver, c = BP.get(id); if (c && c.ver === ver) return c.L;
  const plan = F.inhalt(id); if (!plan) return []; const I = info(id), m = I && I.kern ? [I.kern[0] + 1.5, I.kern[1] + 1.5] : (plan.mp || [F.get(id).cx, F.get(id).cy]);
  const L0 = plan.teile.filter(t => t.k === 'marktstand').map(t => [t.x, t.y, Math.hypot(t.x + 0.5 - m[0], t.y + 0.5 - m[1]) + ((t.x * 7 + t.y * 13) % 5) * 0.01]).sort((a, b) => a[2] - b[2]).map(q => [q[0], q[1]]);
  BP.set(id, { ver, L: L0 }); return L0; }
// Fest-Ort für feste.js planOrt (Haken): Tanne mitten im Kern, keine Extra-Buden (die Stände werden Buden), Masten + Stehplätze ringsum
function festOrt(r, D) { if (!r || !r.fl) return null; const F = Fl(), I = info(r.fl); if (!I || !I.kern) return null; const MW = F.MW, [kx, ky] = I.kern;
  const inKern = (x, y) => x >= kx && x < kx + 3 && y >= ky && y < ky + 3, tx0 = kx + 0.5, ty0 = ky + 0.5, cx = tx0 + 1, cy = ty0 + 1;
  const frei = D.felder.filter(f => !(f[2] | 0) && !f[3] && !inKern(f[0], f[1])), mk = D.felder.filter(f => !(f[2] | 0) && !inKern(f[0], f[1])).concat(D.rand || []), belegt = new Set();
  const masten = []; for (let qd = 0; qd < 4; qd++) { let mb = null, ms = 1e9; for (const f of mk) { if (belegt.has(f[1] * MW + f[0])) continue; const dx = f[0] + 0.5 - cx, dy = f[1] + 0.5 - cy, a = Math.atan2(dy, dx), q = Math.floor(((a + Math.PI * 2 + Math.PI / 4) % (Math.PI * 2)) / (Math.PI / 2)); if (q !== qd) continue; const d = Math.hypot(dx, dy); if (d < 2.6 || d > 7.5) continue; const sc = Math.abs(d - 4.4); if (sc < ms) { ms = sc; mb = [f[0], f[1]]; } } if (mb) { masten.push(mb); belegt.add(mb[1] * MW + mb[0]); } }
  const fe = frei.concat(D.rand || []).filter(f => !belegt.has(f[1] * MW + f[0]) && !inKern(f[0], f[1])).map(f => [f[0], f[1], Math.hypot(f[0] + 0.5 - cx, f[1] + 0.5 - cy) + (f[0] + f[1] < kx + ky ? 1.4 : 0)]).sort((a, b) => a[2] - b[2]);
  const slots = []; for (const f of fe) for (const q of [0, 3, 1]) slots.push([f[0] * T + (q & 1) * 8 + 4, f[1] * T + (q >> 1) * 8 + 6, f[0], f[1]]);
  let trak = null, bd = 1e9; for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) { const x = Math.round(cx) + dx, y = Math.round(cy) + dy; const road = safe(() => !!(SIM.istStr && SIM.istStr(SIM.ter(x, y))) || !!(SIM.isRoad && SIM.isRoad(x, y)), false); if (!road) continue; const d = Math.hypot(dx, dy); if (d < bd) { bd = d; const h = safe(() => !!(SIM.istStr(SIM.ter(x + 1, y)) || SIM.istStr(SIM.ter(x - 1, y))), false); trak = [x, y, h ? 0 : 1]; } }
  return { tx: tx0, ty: ty0, cx: cx * T, cy: cy * T, buden: [], masten: masten.length >= 3 ? masten : [], slots, trak, ketten: I.stufe >= 3 && masten.length >= 3, hp: r.fl }; }
// ---------- 4. Grafik-Haken (flaechen-art.js teil) ----------
const GT = { fahnenmast: 'hp_fahnenmast', uhr: 'hp_uhr', buehne: 'hp_buehne', fahnen: 'hp_fahnen' };
const snow = () => !!(window.FLART && FLART.jz === 3 && FLART.sn !== 0);
// Schmuck-Zustand des Platzes (vom Festkalender): { fest, zu, arten:[Art je Bude], n } | null
const schmuck = id => (window.FKAL && id && id === hauptId()) ? safe(() => FKAL.schmuck(id), null) : null;
function key(id) { const z = schmuck(id); return z ? '|' + z.fest + (z.zu ? 'z' : 'o') + z.arten.join('') + (snow() ? 's' : '') + (z.kern != null ? 'k' + z.kern + (z.kernM || '') : '') + (z.deko ? z.deko.m + z.deko.ks.join('') : '') + (z.an ? 'a' : '') + (z.rock ? 'r' : '') : ''; }
function teil(t, id, rot) { if (!t) return null; const sn = snow() ? 1 : 0;
  if (t.k === 'musikpavillon') return { id: 'hp_pavillon', v: snow() ? 1 : 0, rot, tx: t.x, ty: t.y };   /* HPLATZ2: eigener Pavillon mit dunkler Kante */
  if (t.k === 'grossbrunnen') return { id: 'fl_brunnen2', v: 1, rot, tx: t.x, ty: t.y };
  if (GT[t.k]) { const z = schmuck(id); return { id: GT[t.k], v: sn | (z && !z.zu ? 2 : 0) | (z && z.rock && t.k === 'buehne' ? 4 : 0), rot, tx: t.x, ty: t.y }; }   /* HPLATZ5: Rock-Bühne */
  if (t.k === 'kern') { const z = schmuck(id); return z && z.kern != null ? { id: z.kernM || 'hp_hkern', v: z.kern | (z.an ? 8 : 0) | (z.sn && snow() ? 16 : 0), rot: 0, tx: t.x, ty: t.y } : null; }   /* HPLATZ5: kernM */   /* H3: Fest-Mitte im Herbst */
  if (t.k !== 'marktstand') return null; const z = schmuck(id); if (!z) return null; const th = z.th | 0;
  if (th) { const L1 = budenPlaetze(id), i1 = L1.findIndex(q => q[0] === t.x && q[1] === t.y); if (i1 < 0) return null; const fig1 = !z.zu && ((t.x * 5 + t.y * 3) % 3 !== 0) ? 1 : 0;   /* H3 */
    if (i1 < z.arten.length) return { id: 'hp_bude', v: (z.arten[i1] & 7) | (z.zu ? 8 : 0) | (z.sn && snow() ? 16 : 0) | (fig1 << 5) | ((th & 7) << 6), rot: 0, tx: t.x, ty: t.y };
    if (z.nurKern) return null; const D = z.deko ? z.deko.ks : th === 1 ? [0, 1, 2] : th === 2 ? [3, 4, 5] : [6], j1 = i1 - z.arten.length; if (!D.length) return null; return { id: z.deko ? z.deko.m : 'hp_hdeko', v: D[j1 % D.length] | (z.an && !z.zu ? 8 : 0) | (z.sn && snow() ? 16 : 0), rot: 0, tx: t.x, ty: t.y }; }
  const L0 = budenPlaetze(id), i = L0.findIndex(q => q[0] === t.x && q[1] === t.y); if (i < 0) return null; const I = info(id), P = I ? I.stufe : 1;
  if (i < z.arten.length) { const art = z.arten[i], fig = !z.zu && ((t.x * 5 + t.y * 3) % 3 !== 0) ? 1 : 0; return { id: 'hp_bude', v: (art & 7) | (z.zu ? 8 : 0) | (sn << 4) | (fig << 5), rot: 0, tx: t.x, ty: t.y }; }
  // übrige Stände: Feuerkorb (ab P2), Krippe (ab P3), Chor-Podest (ab P4), dann zugeklappte Buden
  const j = i - z.arten.length, deko = ['hp_feuerkorb', 'hp_krippe', 'hp_chor'].filter((d, k) => P >= k + 2);
  if (j < deko.length) return { id: deko[j], v: sn | (z.zu ? 0 : 2), rot: 0, tx: t.x, ty: t.y };
  return { id: 'hp_bude', v: ((j * 3 + 1) % 6) | 8 | (sn << 4), rot: 0, tx: t.x, ty: t.y }; }
// ---------- 5. Texte für Vorschau und Fenster ----------
function vorschau(n) { const st = stufeVon(n); if (!st) return fill(L('noch {k} Felder bis zum Dorfplatz', '{k} more tiles to a village green'), { k: AB[0] - n });
  let z = fill(L('{p} ({b} Buden)', '{p} ({b} stalls)'), { p: STUFE[st - 1][en() ? 1 : 0], b: BUDEN[st - 1] });
  if (st < 4) z += ' · ' + fill(L('noch {k} Felder bis {p} ({b} Buden)', '{k} more tiles to {p} ({b} stalls)'), { k: AB[st] - n, p: STUFE[st][en() ? 1 : 0], b: BUDEN[st] });
  return z; }
function popText(lv) { return fill(L('Rot: Stufe {l} ab {p} Einwohnern', 'Red: level {l} from {p} residents'), { l: lv, p: POP[Math.min(3, lv - 1)] }); }
function flZeilen(id) { const I = info(id); if (!I) return null; const o = [];
  o.push(I.stufe ? fill(L('Platz-Stufe {s}: {p} · {b} Buden am Fest', 'Square level {s}: {p} · {b} festival stalls'), { s: I.stufe, p: I.name, b: I.buden }) : fill(L('Noch kein Dorfplatz: {k} Felder fehlen', 'Not a village green yet: {k} tiles to go'), { k: AB[0] - I.n }));
  if (I.sq) o.push(L('Der alte Town Square nebenan zählt 9 Felder mit.', 'The old Town Square next door counts as 9 tiles.'));
  if (I.stufe >= 2) o.push(I.kern ? L('Platz für die große Tanne: ja', 'Room for the big tree: yes') : L('Für die Tanne fehlt eine Reihe (3×3 frei am Stück)', 'The tree needs one more row (3×3 in one piece)'));
  if (I.stufe < 4) o.push(fill(L('Nächste Stufe: {p} ab {n} Feldern', 'Next level: {p} from {n} tiles'), { p: STUFE[I.stufe][en() ? 1 : 0], n: AB[I.stufe] }));
  const f = Fl().get(id), ml = maxLv(); if (f && f.lv < 4 && f.lv + 1 > ml) o.push(fill(L('Ausbau auf Stufe {l} ab {p} Einwohnern', 'Upgrade to level {l} from {p} residents'), { l: f.lv + 1, p: POP[f.lv] }));
  if (!I.haupt) o.push(L('Kleinerer Platz: hier ist nur Wochenmarkt.', 'Smaller square: weekly market only.'));
  const s = S(), g = s && s.hplatz && s.hplatz.gratis; if (g) o.push(fill(L('Gutschein: {n} Platz-Felder gratis beim nächsten Ziehen', 'Voucher: {n} free square tiles next time you expand'), { n: g }));
  return o; }
// ---------- 6. SIM umhüllen (Namen, Einwohner-Grenze, Gutschein) und Baumenü ----------
function rosieName() { return safe(() => { const p = S().people.find(q => q.main && q.first === 'Rosie'); return p ? PEOPLE.name(p) : 'Rosie Crane'; }, 'Rosie Crane'); }
function led(v, k) { const s = S(), Ld = s && s.ledger; if (!Ld || !v) return; k = k || 's_l_bau'; Ld.today[k] = (Ld.today[k] || 0) + v; Ld.month[k] = (Ld.month[k] || 0) + v; }
let wrapped = false;
function huellen() { if (wrapped || !window.SIM || !SIM.flInfo || !SIM.flAusbau || !SIM.flMalen) return false; wrapped = true;
  const info0 = SIM.flInfo, aus0 = SIM.flAusbau, mal0 = SIM.flMalen;
  SIM.flInfo = function (id) { const I = info0.apply(this, arguments); if (I && I.typ === 'markt') { const f = Fl().get(id); if (f && !f.name) I.name = id === hauptId() ? t0('s_fl_markt') : L('Marktplatz', 'Market Square'); I.hp = info(id); } return I; };
  SIM.flAusbau = function (id) { const f = Fl() && Fl().get(id); if (f && f.typ === 'markt' && f.lv < 4 && f.lv + 1 > maxLv()) { safe(() => ui.toast(fill(L('Für Stufe {l} braucht der Platz {p} Einwohner.', 'Level {l} needs {p} residents.'), { l: f.lv + 1, p: POP[f.lv] }))); return false; } return aus0.apply(this, arguments); };
  SIM.flMalen = function (typ, ax, ay, bx, by, nurPruefen) { const s = S(), g = s && s.hplatz && s.hplatz.gratis | 0; const r = mal0.apply(this, arguments);
    if (!nurPruefen && typ === 'markt' && g > 0 && r && r.erlaubt > 0 && r.ids && r.ids.length) { const k = Math.min(g, r.erlaubt), G0 = k * (Fl().FLDEF.markt.kostenFeld || 60); s.gold += G0; led(G0); s.hplatz.gratis = g - k;
      safe(() => ui.toast(fill(L('Rosies Gutschein: {n} Felder gratis (+{g}\u00a0G)', 'Rosie’s voucher: {n} tiles free (+{g}\u00a0G)'), { n: k, g: G0 }), true)); }
    return r; };
  return true; }
const t0 = k => safe(() => window.t(k), k);
// square aus dem Baumenü, sobald es eine Platz-Fläche oder ein square gibt (sonst K1 unverändert)
function baumenu() { const s = S(), CATS = (window.G && G.CATS) || (window.SIM && SIM.CATS); if (!s || !CATS) return; const F = Fl(), weg = (F && F.liste && F.liste('markt').length > 0) || s.b.some(b => b.t === 'square');
  const pub = CATS.find(c => c.id === 'public'); if (!pub) return; const lists = [pub.items].concat((pub.subs || []).filter(x => x.id === 'gemeinschaft').map(x => x.items));
  for (const Lx of lists) { const i = Lx.indexOf('square'); if (weg && i >= 0) Lx.splice(i, 1); else if (!weg && i < 0) { const j = Lx.indexOf('marktfl'); Lx.splice(j >= 0 ? j : Lx.length, 0, 'square'); } } }
// ---------- 7. Alte Stände: Zustand + einmaliger Brief ----------
function st() { const s = S(); if (!s) return null; const h = s.hplatz || (s.hplatz = { v: 1 }); if (h.gratis == null) h.gratis = 0; return h; }
function brief() { const s = S(), h = st(); if (!h || h.brief || window.FOGWICK_DEMO) return; if (!s.b.some(b => b.t === 'rathaus' && !b.closed)) return;
  const F = Fl(); if (!((F && F.liste && F.liste('markt').length) || s.b.some(b => b.t === 'square'))) return; if (!window.G || !G.post || !G.post.add) return;
  const T0 = window.HPTXT && HPTXT.brief; if (!T0) return; h.brief = 1; h.gratis = GRATIS;
  const tx = o => { const v = typeof o === 'string' ? o : (o[window.LANG] || o.de); return window.pName ? window.pName(v) : v; };
  try { window.SND && SND.play('brief'); } catch (e) { /* egal */ }
  safe(() => G.post.add({ kind: 'story', who: rosieName(), key: 'rosi', title: tx(T0.t), lines: T0.x.map(tx), mood: 'idee', hplatz: 1 })); }
function takt() { const s = S(); if (!s || !s.b) return; umbau(); huellen(); st(); baumenu(); brief(); }
setInterval(() => { try { takt(); } catch (e) { console.warn('HPLATZ', e); } }, 1500);
// Suche: „Hauptplatz“, „Dorfplatz“ finden die Fläche
setTimeout(() => { const W = window.SUCHWORT; if (W && W.SYN) { W.SYN.marktfl = (W.SYN.marktfl || '') + ' hauptplatz dorfplatz platz stadtplatz main square village green plaza'; W.reset && W.reset(); } }, 0);
window.HPLATZ = { umbau, info, stufeVon, hauptId, maxLv, ortPlatz, festOrt, budenPlaetze, teil, key, vorschau, popText, flZeilen, squareAn, MAXF, AB, POP, BUDEN, STUFE, get state() { return st(); }, takt };
})();
