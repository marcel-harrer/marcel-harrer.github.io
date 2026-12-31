// Fogwick – Kapitel 3, Paket P4: Stadtbus (Gebäudetyp `stadtbus`, Paar-Bau, Bus fährt die Halte ab, Wirkung als Wegzeit). // K3-P4
// Texte: window.K3TXT.busUI (js/i18n-k3.js). Grafik: js/art-k3b.js (stadtbus1..4 = Halt „CITY BUS“, k3_bus = Fahrzeug) – fehlt sie, bleibt der Typ gesperrt („kommt bald“).
// Rechnung: js/wegzeit.js (busPreview ohne/mit, WEG-Adapter busStops in sim.js kennt `stadtbus`). Fahrzeug: js/verkehr.js (wie der ROVERS-Bus in sim.js busTick).
// Laden: in index.html VOR ui.js (ui.js startet das Spiel → alte Stände mit Halten brauchen G.BDEF.stadtbus), z. B. direkt nach story-k3.js.
// Haken in fremden Dateien: ui.js `// K3BUS` (Bestätigen-Knopf → K3BUS.ok, Info-Zeilen der Bau-Leiste → K3BUS.lines). Sonst nur Umhüllungen
// von SIM.step, SIM.reqLock, G.buildingInfo und STADTLEBEN.modelle (Zeichnen mit gleichem Licht wie die Lieferwagen).
// Speicher: nichts Neues – Halte sind normale Gebäude in S.b. Alte Stände ohne Halte laufen unverändert (kein Bus, keine Linie).
(() => {
'use strict';
if (!window.G || !window.SIM || !G.BDEF) return;
const T16 = 16;
const BT = () => (window.K3TXT && K3TXT.busUI) || {};
const lang = () => window.LANG === 'en' ? 'en' : 'de';
const tx = (o, v) => { let s = o ? (typeof o === 'string' ? o : (o[lang()] || o.de || '')) : ''; if (v) s = s.replace(/\{(\w+)\}/g, (m, k) => v[k] != null ? v[k] : m); return s; };
const toast = s => { try { if (s && window.ui && ui.toast) ui.toast(s); } catch (e) { /* egal */ } };
const S = () => G.S;
const artOK = () => !!(window.WART && WART.has && WART.has('stadtbus1') && WART.has('stadtbus4') && WART.has('k3_bus'));
const count = () => { const s = S(); return s && s.b ? s.b.filter(b => b.t === 'stadtbus').length : 0; };
const bushalt = () => { const s = S(); return s && s.b ? s.b.find(b => b.t === 'bushalt') : null; };
const bahnLv = () => { const b = bushalt(); return b ? (b.lv || 1) : 1; };
const CAP = lv => lv * 2;   // Deckel: Stadtbus-Halte je Stufe der Bushaltestelle (1 → 2, 2 → 4, 3 → 6, 4 → 8)

// ---------- Gebäude: 1×1, 4 Stufen (Halt · Bank · Dach · Uhr), Grundstück von Anfang an in Endgröße ----------
function defs() {
  const D = G.BDEF; if (D.stadtbus) return;
  const d = { w: 1, h: 1, cost: 600, tier: 0, cat: 'public', outdoor: 1, up: 6, halt: 1, fx: { P: 0.5, r: 2 } }, au = [['leben', 1, 2, 'bus2']];
  const lvs = [{ cost: 250, fx: { P: 0.8, r: 2 } }, { cost: 450, fx: { P: 1.1, r: 3 } }, { cost: 700, fx: { P: 1.5, r: 3 } }];
  d.id = 'stadtbus'; d.stufe = d.tier; d.house = 0; d.home = 0; d.appeal = d.fx.P; d.au = au; d.lg = [Math.round(au.reduce((s, e) => s + e[1], 0)), Math.max(...au.map(e => e[2]))];
  Object.defineProperties(d, { name: { get: () => window.t ? t('s_b_stadtbus') : 'Stadtbus' }, desc: { get: () => window.t ? t('s_d_stadtbus') : '' }, unlock: { get: () => 0 }, locked: { get: () => false } });
  let prev = d; d.lvs = [d].concat(lvs.map((o, i) => { const e = Object.create(prev); Object.assign(e, o, { lv: i + 2, upCost: o.cost }); delete e.cost; e.cost = d.cost; e.house = 0; prev = e; return e; })); d.lv = 1; D.stadtbus = d;
  try { if (SIM.LVA) SIM.LVA.stadtbus = 'stadtbus'; } catch (e) { /* egal */ }   // artOf → stadtbus1..4, Tür aus der Grafik je Stufe
  const c = (G.CATS || []).find(x => x.id === 'public');
  if (c && !c.items.includes('stadtbus')) { c.items.push('stadtbus'); const sb = (c.subs || []).find(x => x.id === 'dienste'); if (sb && !sb.items.includes('stadtbus')) sb.items.push('stadtbus'); }
  if (G.BORDER && !G.BORDER.includes('stadtbus')) G.BORDER.push('stadtbus');
}
try { defs(); } catch (e) { console.warn('k3-bus defs', e); }

// ---------- Sperre im Baumenü: Grafik fehlt („kommt bald“) · vor Kapitel 3 · Deckel nach Bahnhof-Stufe ----------
function setI18N(k, o) { try { if (window.I18N) { I18N.de[k] = tx(o && o.de != null ? o.de : o, null); I18N.en[k] = o && o.en != null ? o.en : I18N.de[k]; } } catch (e) { /* egal */ } }
function lockKey() {
  const s = S(); if (!s) return '';
  if (!artOK()) { setI18N('s_req_k3bald', BT().bald || { de: 'Kommt bald', en: 'Coming soon' }); return 's_req_k3bald'; }
  if ((+(s.flags && s.flags.kapitel) || 1) < 3 && !(s.flags && s.flags.free)) return 's_req_spaeter';
  const lv = bahnLv(); if (count() >= CAP(lv)) { const B = BT(), o = lv < 4 && B.deckel ? { de: tx(B.deckel.de, { n: lv + 1 }), en: tx(B.deckel.en, { n: lv + 1 }) } : B.linie ? { de: tx(B.linie.de, { n: count() + 1 }), en: tx(B.linie.en, { n: count() + 1 }) } : null; if (o) setI18N('s_req_k3deckel', o); return 's_req_k3deckel'; }
  return '';
}
{ const rl0 = SIM.reqLock; if (rl0 && !rl0._k3bus) { SIM.reqLock = function (tp) { if (tp === 'stadtbus') { const k = lockKey(); if (k) return k; } return rl0.apply(this, arguments); }; SIM.reqLock._k3bus = 1; } }
const lockText = k => (window.tt && tt(k)) || (window.t ? t(k) : k);

// ---------- Paar-Bau: erster Tipp merkt sich Halt A (noch nichts gebaut, nichts bezahlt), zweiter Tipp baut beide für einen Preis ----------
let pair = null, sug = null;   // pair = { x, y, rot, door } · sug = [x, y] Vorschlag für den Partner-Halt
const doorAt = (x, y) => { try { return SIM.doorOf({ t: 'stadtbus', x, y, lv: 1 }); } catch (e) { return [x, y + 1]; } };   // ohne id: Richtung = aktuelle Bau-Drehung
const stopsNow = () => { const s = S(); if (!s || !s.b) return []; const a = bushalt(), L = a ? [SIM.doorOf(a)] : []; for (const b of s.b) if (b.t === 'stadtbus') L.push(SIM.doorOf(b)); return L; };   // wie der WEG-Adapter in sim.js (Halt 1 = Bushaltestelle)
function stopsWith(extra) { if (window.BUSLINIEN) return BUSLINIEN.previewStops(extra);   // 29-BUS: Linie, zu der der neue Halt käme
  const L = stopsNow(); for (const e of extra) L.push(e); return L; }
function people() { const s = S(); return s ? s.people : []; }
// Vorschlag: Häuser/Arbeitsorte der Leute mit weitem Arbeitsweg, je ein freier Platz an der Straße daneben; der Platz mit der größten Ersparnis gewinnt (einmal, beim ersten Tipp)
function suggest() {
  sug = null; const W = window.WEG; if (!W || !pair) return null;
  const t0 = performance.now(), P = people(), cnt = new Map();
  try {
    for (const p of P) { if (!p.job || !p.home) continue; const c = W.commute(p); if (!c || c.min < 10 || c.min === Infinity) continue; for (const id of [p.home, p.job]) cnt.set(id, (cnt.get(id) || 0) + 1); }
    const top = [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14).map(e => SIM.bOf(e[0])).filter(Boolean);
    const seen = new Set(), cand = [];
    for (const b of top) { const dr = SIM.doorOf(b); let best = null, bd = 1e9;
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = dr[0] + dx, y = dr[1] + dy, dd = Math.abs(dx) + Math.abs(dy); if (dd >= bd || Math.max(Math.abs(x - pair.x), Math.abs(y - pair.y)) < 5) continue; if (SIM.canPlace('stadtbus', x, y)) { bd = dd; best = [x, y]; } }
      if (best && !seen.has(best + '')) { seen.add(best + ''); cand.push(best); } if (cand.length >= 8) break; }
    let win = null, wv = 0;
    for (const c of cand) { const r = W.busPreview(P, stopsWith([pair.door, doorAt(c[0], c[1])])); const v = r.helped * Math.max(0, r.before - r.after); if (v > wv) { wv = v; win = c; } if (performance.now() - t0 > 400) break; }
    sug = win;
  } catch (e) { console.warn('k3-bus suggest', e); }
  return sug;
}
// Bestätigen-Knopf (ui.js // K3BUS). Rückgabe: false = nicht zuständig · 'bleib' = Bau-Schatten bleibt · 'ende' = Bau-Modus endet
function ok() {
  const g = G.ghost; if (!g || g.t !== 'stadtbus' || SIM.relocating) return false;
  const k = lockKey(); if (k) { toast(lockText(k)); pair = null; return 'ende'; }
  if (!SIM.canPlace('stadtbus', g.x, g.y)) { const w = SIM.whyNot('stadtbus', g.x, g.y); toast(window.t ? t(w || 'cantPlace') : ''); return 'bleib'; }
  const d = G.BDEF.stadtbus;
  if (count() === 0) {
    if (!pair) {
      if (S().gold < d.cost) { toast(window.t ? t('s_no_geldX', { g: Math.ceil(d.cost - S().gold) }) : ''); return 'bleib'; }
      pair = { x: g.x, y: g.y, rot: SIM.rot, door: doorAt(g.x, g.y) }; prevC = null;
      try { window.SND && SND.play && SND.play('tick'); } catch (e) { /* egal */ }
      const s0 = suggest(); if (s0 && G.ghostTo) G.ghostTo(s0[0], s0[1]);
      watch(); return 'bleib';
    }
    if (Math.max(Math.abs(g.x - pair.x), Math.abs(g.y - pair.y)) <= 1) { toast(tx(BT().paar2)); return 'bleib'; }
    const A = pair, r0 = SIM.rot; pair = null; sug = null;
    let okA = false; SIM.setRot(A.rot); try { okA = !!G.place('stadtbus', A.x, A.y); } finally { SIM.setRot(r0); }
    if (!okA) return 'ende';
    const c0 = d.cost; d.cost = 0; try { G.place('stadtbus', g.x, g.y); } finally { d.cost = c0; }   // ein Preis für beide
    gebaut(); return 'ende';
  }
  if (!G.place('stadtbus', g.x, g.y)) return 'bleib';
  gebaut(); return 'ende';
}
function gebaut() { prevC = null; BUS.neu = 1; try { window.BUSLINIEN && BUSLINIEN.sync(true); } catch (e) { /* egal */ } /* 29-BUS */ setTimeout(() => toast(tx(BT().linie, { n: stopsWith([]).length })), 900); }
// Abbruch: Bau-Schatten weg (Abbrechen, anderes Fenster, anderer Bau) → Halt A vergessen, nichts gebaut, nichts bezahlt
let watchOn = false;
function watch() { if (watchOn) return; watchOn = true; const f = () => { if (!pair) { watchOn = false; return; } const g = G.ghost; if (!g || g.t !== 'stadtbus') { pair = null; sug = null; watchOn = false; toast(tx(BT().abbruch)); return; } setTimeout(f, 150); }; setTimeout(f, 150); }

// ---------- Wirkung in der Bau-Leiste: „18 → 7 Min. · hilft 34 Leuten“ (nur bei neuer Schatten-Lage gerechnet, nie je Bild) ----------
let prevC = null, prevT = 0;
function preview(g) {
  const key = g.x + ',' + g.y + ',' + SIM.rot + ',' + (pair ? pair.x + ',' + pair.y : '-') + ',' + count();
  if (prevC && prevC.k === key) return prevC.r;
  clearTimeout(prevT); prevT = setTimeout(() => { const g2 = G.ghost; if (!g2 || g2.t !== 'stadtbus') return; let r = null;
    try { r = window.WEG ? WEG.busPreview(people(), stopsWith((pair ? [pair.door] : []).concat([doorAt(g2.x, g2.y)]))) : null; } catch (e) { r = null; }
    prevC = { k: key, r }; try { window.ui && ui.lage && ui.lage(); } catch (e) { /* egal */ } }, 160);
  return null;
}
function lines(g, L) {
  if (!g || g.t !== 'stadtbus' || SIM.relocating) return; const B = BT(), add = [];
  const r = preview(g);
  if (r) add.push(r.helped ? ['good', r.helped === 1 && window.WEG ? r.text : tx(B.wirkung, { a: r.before, b: r.after, n: r.helped })] : ['', tx(B.keine)]);
  if (count() === 0) { try { const ob = document.getElementById('okb'); const pt = window.KREATIV && KREATIV.an && !KREATIV.geld /* 66-GELD */ ? (lang() === 'en' ? 'Build' : 'Bauen') /* 48-FEHLER: ohne „0 G“ */ : tx(B.preis, { g: (G.BDEF.stadtbus.cost || 0).toLocaleString(lang() === 'en' ? 'en' : 'de-AT') }); if (ob && pt && ob.textContent !== pt) ob.textContent = pt; } catch (e) { /* egal */ }   // Knopf: „Beide Halte: 600 G“
    if (pair && sug && g.x === sug[0] && g.y === sug[1]) add.push(['good', tx(B.partner)]); add.push(['', tx(pair ? B.paar2 : B.paar1)]); }
  L.unshift(...add);
}

// ---------- Bus: pendelt über die Linie (Halt 1 = Bushaltestelle), tagsüber, rechte Spur über VERKEHR ----------
const BUS = { c: null, i: 0, d: 1, ph: 'halt', t: 0, fail: 0, neu: 0 };   // pendelt: Halt 1 → … → letzter Halt → zurück (Reihenfolge wie WEG.lineOrder)
function busEnde() { const VK = window.VERKEHR; if (BUS.c && VK) try { VK.weg(BUS.c); } catch (e) { /* egal */ } BUS.c = null; BUS.ph = 'halt'; BUS.t = 0; BUS.fail = 0; }
function busStep(dt) {
  const s = S(), VK = window.VERKEHR; if (!s || !VK || !s.b) return;
  if (window.BUSLINIEN) { if (BUS.c) busEnde(); return; }   // 29-BUS: Busse fahren jetzt in js/buslinien.js (Linien, Fahrplan)
  if (!count() || !artOK()) { if (BUS.c) busEnde(); return; }
  const st0 = stopsNow(), st = window.WEG && WEG.lineOrder ? WEG.lineOrder(st0) : st0; if (st.length < 2) { if (BUS.c) busEnde(); return; }
  const h = s.time * 24, nacht = h < 5.5 || h >= 23.5;
  if (BUS.i >= st.length) BUS.i = 0;
  if (!BUS.c) { if (nacht) return; BUS.c = { x: 0, y: 0, dir: 0, r: 0, neg: false, vf: 1.25, hid: 1, k3bus: 1 }; BUS.ph = 'halt'; BUS.t = 2.5; BUS.i = 0; BUS.d = 1; }
  const c = BUS.c; BUS.t += dt;
  if (BUS.ph === 'halt') {
    if (BUS.t < 3.2) return;
    if (nacht && !c.hid) { busEnde(); return; }   // letzte Fahrt vorbei: Bus fährt ins Depot (ausgeblendet)
    let tries = 0;
    while (tries < st.length) { let j = BUS.i + BUS.d; if (j >= st.length || j < 0) { BUS.d = -BUS.d; j = BUS.i + BUS.d; } if (j < 0 || j >= st.length) j = 0; const okL = VK.los(c, st[BUS.i], st[j], c.hid ? null : [c.x, c.y], null, { vor: 1 }); BUS.i = j; tries++; if (okL) { c.hid = 0; BUS.ph = 'fahrt'; BUS.t = 0; BUS.fail = 0; return; } }
    BUS.fail++; BUS.t = 0; c.hid = 1; return;   // keine Straße zwischen den Halten: Bus bleibt weg, später neu versuchen
  }
  if (BUS.ph === 'fahrt') { let fertig = false; try { fertig = VK.schritt(c, dt); } catch (e) { fertig = true; } if (fertig || BUS.t > 240) { BUS.ph = 'halt'; BUS.t = 0; } }
}
{ const st0 = SIM.step; if (st0 && !st0._k3bus) { SIM.step = function (d) { const r = st0.apply(this, arguments); try { busStep(d); if (!slWrap) wrapSL(); } catch (e) { /* egal */ } return r; }; SIM.step._k3bus = 1; } }
const rotOfBus = c => c.r === 0 ? 0 : c.r === 1 ? 1 : c.r === 2 ? 2 : 3;
function zeichne(api) {
  if (!api || !api.A || !api.A.model) return; const A = api.A;
  // Bus
  if (window.BUSLINIEN) { if (artOK()) BUSLINIEN.zeichne(api); } else { const c = BUS.c; if (c && !c.hid && WART.has('k3_bus')) { const ro = rotOfBus(c), dl = SIM.dayLight ? SIM.dayLight() : 1, sp = A.model('k3_bus', dl < 0.5 ? 1 : 0, ro);
    const w = ro & 1 ? 1 : 2, hh = ro & 1 ? 2 : 1, x0 = c.x - w * 8, y0 = c.y - hh * 8;
    api.spr(sp, Math.round(api.OX + x0 - y0 - sp.ax), Math.round(api.OY + (x0 + y0) / 2 - sp.ay), api.cx, api.cy, c.x + c.y + 4); } }   // 29-BUS
  // Halt A des Paars (gemerkt, noch nicht gebaut): als heller Schatten an seinem Platz
  if (pair && api.lit && WART.has('stadtbus1')) { const sp = A.model('stadtbus1', 0, pair.rot & 3), x0 = pair.x * T16, y0 = pair.y * T16;
    api.lit(sp, Math.round(api.OX + x0 - y0 - sp.ax), Math.round(api.OY + (x0 + y0) / 2 - sp.ay), 0.72, api.cx, api.cy); }
}
// stadtleben.js lädt erst nach ui.js (dort startet das Spiel) → Umhüllung beim ersten Sim-Schritt, wenn es STADTLEBEN gibt
let slWrap = false;
function wrapSL() { const SLm = window.STADTLEBEN; if (!SLm || !SLm.modelle) return; slWrap = true; if (SLm.modelle._k3bus) return; const m0 = SLm.modelle; SLm.modelle = function (api) { const r = m0.apply(this, arguments); try { zeichne(api); } catch (e) { /* egal */ } return r; }; SLm.modelle._k3bus = 1; }
wrapSL();

// ---------- Gebäude-Karte: Linie und Halt 1 ----------
{ const bi0 = G.buildingInfo; if (bi0 && !bi0._k3bus) { const f = function (b) { const o = bi0.apply(this, arguments); try { if (o && b && count() && !window.BUSLINIEN /* 29-BUS: Karte macht buslinien.js */) { const B = BT(); o.lines = o.lines || [];
      if (b.t === 'stadtbus') o.lines.unshift(tx(B.linie, { n: stopsWith([]).length })); else if (b.t === 'bushalt') o.lines.unshift(tx(B.halt1)); } } catch (e) { /* egal */ } return o; }; f._k3bus = 1; try { G.buildingInfo = f; } catch (e) { /* egal */ } } }

window.K3BUS = { stops: () => stopsNow(), ok, lines, lockKey, artOK, suggest, cap: () => CAP(bahnLv()), get pair() { return pair; }, get sug() { return sug; }, get bus() { return BUS; }, busStep, _cancel() { pair = null; sug = null; } };
})();
