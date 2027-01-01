// reparatur.js – REPARATUR: Schäden entstehen sanft, Dienste fahren hin und richten sie (Grundkonzept 43, work59/Reparatur-Prinzip.md).
// · Schäden: Laterne dunkel, Ast auf der Straße, Müll, Stromausfall, Wasserrohr, Schlagloch, Schmiererei (Demo: nur Laterne/Ast/Müll).
// · Auslöser: Gewitter/Herbststurm mit dem Regen-Beginn (Blitz!), Frost im Winter, Alltag, Fest-Ende. Mild + endlich: nie geschlossen, nie abgerissen.
// · Ohne Dienst: Schild am Schaden antippen → Info-Leiste „Richten · 12 G“ → sofort gerichtet (Funkeln, „Danke“ der Nachbarn). Brett-Auftrag mit Belohnung.
// · Mit Dienst (Bauhof, Plumbing & Electric, Sägewerk, Feuerwehr): orangener Wagen mit Rundumlicht fährt sichtbar hin, Arbeiter mit Leiter/Säge/Besen,
//   Fortschrittsbalken am Schild, Wagen fährt heim. Kosten klein (60–30 % der Hand-Kosten), Stadtkasse leer → Trupp wartet (nie ein Minus).
// · Meldungen NIE als Karte/Toast: eine fortgeschriebene Stapel-Zeile je Dienst und Tag (Glocke), Ereignis-Zeile mit „Hinspringen“.
// · Keine Spirale: höchstens 3 + Einw./60 offen (max. 8), frühestens alle 2 Tage ein Ereignis, nach 6 Tagen helfen die Nachbarn.
// · Bauhof verdient Müllgebühren (0,15 G je versorgtem Einwohner und Tag) → ab ~150 Einwohnern kostendeckend (Test „Balance“).
// Spielstand: G.S.rep (fehlt bei alten Ständen → migrate() legt es still an). Wagen sind wie die Lieferwagen nicht gespeichert (laufende Einsätze starten neu).
// Keine fremde Datei wird hier geändert – Haken mit // REPARATUR siehe EINBAU.md. Braucht reparatur-katalog.js (+ reparatur-art.js für Bilder).
(function (root) {
  'use strict';
  const K = root.REPARATUR_KATALOG || (typeof require === 'function' ? require('./reparatur-katalog.js') : null);
  const V = 1, RG = K.REGELN, DI = K.DIENSTE, SCH = K.SCHAEDEN;
  const CFG = {
    takt: 0.5,            // Spiel-Sekunden zwischen zwei Prüfungen (Losfahren, Strom, Gewitter)
    tempo: 44,            // px je Spiel-Sekunde (wie sim.js vanTick)
    parkR: 3,             // Wagen parkt auf der nächsten Straße in diesem Umkreis (Felder)
    zeigeMin: 1.5,        // Info-Leiste: „Erledigt!“ so lange stehen lassen (s)
    blitz: 0.55,          // Dauer des Blitz-Flackerns (s, echte Zeit)
    fertigFx: 1.6,        // Funkel-Ring nach dem Richten (s)
    hitMin: 44,           // Tipp-Fläche des Schilds mindestens 44 px
    bauhofArt: 'bauhof1', handwerkArt: 'handwerk1',   // Grafik-Kennungen (WART/ART2): erst wenn vorhanden, stehen die Gebäude im Baumenü
  };
  const TYP2D = {}; for (const d in DI) for (const t of DI[d].typen) TYP2D[t] = d;
  const en = () => root.LANG === 'en', tx = o => o == null ? '' : typeof o === 'string' ? o : (en() ? o.en : o.de) || o.de || '';
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => o && o[k] != null ? o[k] : m);
  const pn = s => typeof root.pName === 'function' ? root.pName(s) : String(s).replace(/\{name\}/g, '');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const SIMx = () => root.SIM, Gx = () => root.G;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  // ---------- Spielstand ----------
  function migrate(S) {
    let r = S.rep; if (!r || typeof r !== 'object' || Array.isArray(r)) r = S.rep = {};
    r.v = V; r.seq = Number.isFinite(r.seq) && r.seq > 0 ? Math.floor(r.seq) : 1; r.last = Number.isFinite(r.last) ? r.last : -99;
    r.rs = Number.isFinite(r.rs) && r.rs > 0 ? r.rs >>> 0 : ((((S.day || 0) + 7) * 2654435761) >>> 0) || 1;
    const s0 = r.stat && typeof r.stat === 'object' ? r.stat : {}; r.stat = { hand: s0.hand | 0, dienst: s0.dienst | 0, selbst: s0.selbst | 0, neu: s0.neu | 0, gebuehr: +s0.gebuehr || 0 };
    r.tipp = r.tipp | 0; if (!r.tag || typeof r.tag !== 'object' || !r.tag.z || typeof r.tag.z !== 'object') r.tag = { d: S.day || 0, z: {} };
    const seen = new Set(), out = [];
    for (const d of Array.isArray(r.list) ? r.list : []) {
      if (!d || typeof d !== 'object' || !SCH[d.k] || !Number.isFinite(d.x) || !Number.isFinite(d.y) || !Number.isFinite(d.id) || seen.has(d.id)) continue; seen.add(d.id);
      const o = { id: d.id, k: d.k, x: d.x | 0, y: d.y | 0, bid: d.bid || 0, t0: Number.isFinite(d.t0) ? d.t0 : (S.day || 0), day: Number.isFinite(d.day) ? d.day : (S.day || 0), st: 'offen' };
      if (d.k === 'strom') { o.ids = Array.isArray(d.ids) ? d.ids.filter(Number.isFinite) : []; o.bis = Number.isFinite(d.bis) ? d.bis : o.t0 + SCH.strom.vonSelbstStd / 24; }
      if (d.v != null) o.v = d.v | 0; if (Number.isFinite(d.bp)) o.bp = d.bp; out.push(o); if (o.id >= r.seq) r.seq = o.id + 1;
    }
    r.list = out; return r;
  }
  const st = () => { const S = Gx() && Gx().S; if (!S) return null; return S.rep && S.rep.v === V && Array.isArray(S.rep.list) ? S.rep : migrate(S); };
  const gt = S => (S.day || 0) + (((S.time || 0) + 0.75) % 1);   // fortlaufende Spielzeit in Tagen (Tageswechsel um 6 Uhr wie sim.js)
  const hour = S => (S.time || 0) * 24;
  const stdSek = () => ((SIMx() && SIMx().DAY_SEC) || 300) / 24;   // Spiel-Sekunden je Spielstunde
  function rnd() { const r = st(); let t = (r.rs = (r.rs + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---------- Umgebung ----------
  const DB = b => { const s = SIMx(); return (s && s.DB ? s.DB(b) : (Gx().BDEF[b.t] || {})) || {}; };
  const pop = S => (S.people || []).length;
  const demo = () => !!(root.DEMO && root.DEMO.on);
  const arten = () => demo() ? RG.demo : RG.voll;
  const busy = () => { try { return !!(root.STORY && (root.STORY.showing || root.STORY.tutorial)) || !!(root.REGIE && root.REGIE.busy); } catch (e) { return false; } };
  function darf(S) {   // dürfen gerade Schäden entstehen?
    if (!S || (S.day || 0) < RG.abTag || pop(S) < RG.minPop) return false;
    if (S.flags && (S.flags.arrival)) return false; if (busy()) return false; return true;
  }
  const isRoad = (x, y) => { const s = SIMx(); return !!(s && s.isRoad && s.isRoad(x, y)); };
  const unlocked = (x, y) => { const s = SIMx(); return !s || !s.unlocked || s.unlocked(x, y); };
  const occAt = (x, y) => { const s = SIMx(), o = s && s.occ; return o ? o[y * s.MW + x] : 0; };
  const door = b => { const s = SIMx(); try { return s.doorOf(b); } catch (e) { const d = DB(b); return [b.x + (d.w >> 1), b.y + (d.h || 1)]; } };
  const bAt = id => { const S = Gx().S; return id ? S.b.find(b => b.id === id) : null; };
  function artOk(id) { try { const A = root.ART2; return !!(A && A.has && A.has(id)); } catch (e) { return false; } }

  // ---------- Dienste ----------
  let wagen = [];   // laufende Einsätze (nicht gespeichert, wie sim.js vans)
  function dienste(S) {
    const out = [], s = SIMx();
    for (const b of S.b) {
      const d = TYP2D[b.t]; if (!d || b.closed || b.betrieb === 'leer' || b.moving) continue; const db = DB(b), lv = clamp(b.lv || 1, 1, 4);
      if (db.jobs && s && s.jobOf) { try { if (!s.jobOf(b.id).length) continue; } catch (e) { /* egal */ } }   // ohne Leute fährt kein Trupp
      const D = DI[d], cover = db.cover || (D.cover ? D.cover[lv - 1] : 16);
      out.push({ b, d, lv, cover, trupps: D.trupps[lv - 1], aktiv: wagen.filter(w => w.b === b.id).length, dc: door(b) });
    }
    return out;
  }
  const vorhanden = S => { const v = {}; for (const x of dienste(S)) v[x.d] = Math.max(v[x.d] || 0, x.lv); return v; };
  // wer macht diesen Schaden? → { x: Dienst-Eintrag (frei) } | { warte: Dienst-Eintrag (alle Trupps unterwegs) } | null (= Hand)
  function wer(dm, L) {
    const s = SCH[dm.k]; let warte = null;
    for (const d of s.wer) {
      const c = L.filter(x => x.d === d && x.lv >= (s.abStufe || 1)); if (!c.length) continue;
      const dist = x => Math.abs(x.dc[0] - dm.x) + Math.abs(x.dc[1] - dm.y);
      const frei = c.filter(x => x.aktiv < x.trupps).sort((a, b) => dist(a) - dist(b));
      if (frei.length) return { x: frei[0], aussen: dist(frei[0]) > frei[0].cover };
      if (!warte) warte = c.sort((a, b) => dist(a) - dist(b))[0];
    }
    return warte ? { warte } : null;
  }
  // Vorsorge: weniger neue Schäden in der Reichweite eines passenden Dienstes
  function vorsorge(k, x, y, L) { let v = 0; for (const e of L) if (SCH[k].wer.includes(e.d) && Math.abs(e.dc[0] - x) + Math.abs(e.dc[1] - y) <= e.cover) v = Math.max(v, DI[e.d].vorsorge[e.lv - 1]); return v; }

  // ---------- Ziele suchen ----------
  const hat = (r, x, y) => r.list.some(d => d.x === x && d.y === y);
  const hatB = (r, id) => r.list.some(d => d.bid === id || (d.ids && d.ids.includes(id)));
  function ziele(k, S, r) {
    const s = SIMx(), out = [];
    if (k === 'lampe') { for (const b of S.b) if (b.t === 'lamp' && !b.moving && !hatB(r, b.id)) out.push({ x: b.x, y: b.y, bid: b.id }); return out; }
    if (k === 'strom') {
      for (const b of S.b) { const d = DB(b); if (!d.cap || d.decor || hatB(r, b.id)) continue; const ids = S.b.filter(o => { const q = DB(o); return !q.flat && !q.land && Math.abs(o.x - b.x) + Math.abs(o.y - b.y) <= SCH.strom.r && !hatB(r, o.id); }).map(o => o.id); if (ids.length >= 3) out.push({ x: b.x, y: b.y, bid: b.id, ids }); }
      return out;
    }
    if (k === 'muell' || k === 'graffiti') {
      for (const b of S.b) {
        const d = DB(b); if (d.decor || d.flat || d.land || d.cap || b.closed || hatB(r, b.id)) continue;
        const ok = k === 'muell' ? ['shops', 'food', 'fun'].includes(d.cat) || ['square', 'park', 'lido', 'sportsground', 'hangout'].includes(b.t) : ['shops', 'food', 'fun', 'services', 'industry', 'public'].includes(d.cat) && b.t !== 'rathaus' && b.t !== 'friedhof' && b.t !== 'chapel';
        if (!ok) continue; const dc = door(b); if (!unlocked(dc[0], dc[1])) continue;
        let t = null; if (k === 'muell') { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1]]) { const X = dc[0] + dx, Y = dc[1] + dy; if (X < 0 || Y < 0 || X >= s.MW || Y >= s.MH || occAt(X, Y) || hat(r, X, Y)) continue; if (!isRoad(X, Y)) { t = [X, Y]; break; } if (!t) t = [X, Y]; } }
        else t = dc;
        if (t && !hat(r, t[0], t[1])) out.push({ x: t[0], y: t[1], bid: b.id, wand: k === 'graffiti' ? (dc[1] >= b.y + (b.r ? d.w : d.h) ? 'y' : 'x') : undefined });
      }
      if (k === 'graffiti') { const ht = S.b.some(b => b.t === 'hangout' && !b.closed); if (ht && rnd() < (SCH.graffiti.seltener.hangout || 1)) return []; }   // Jugendtreff halbiert die Schmierereien
      return out;
    }
    // Straße: Ast am liebsten neben Bäumen, Rohr/Loch irgendwo auf befahrenen Straßen
    const baum = new Set(); if (k === 'ast') { for (const o of s.objs || []) if (o.kind === 'pine' || o.kind === 'dead' || o.kind === 'bush') baum.add(o.x + ',' + o.y); for (const b of S.b) if (b.t === 'baum' || b.t === 'pine' || b.t === 'orchard') { const d = DB(b); for (let j = 0; j < (d.h || 1); j++) for (let i = 0; i < (d.w || 1); i++) baum.add((b.x + i) + ',' + (b.y + j)); } }
    const nah = [], alle = [];
    for (let y = 0; y < s.MH; y++) for (let x = 0; x < s.MW; x++) {
      if (!isRoad(x, y) || !unlocked(x, y) || hat(r, x, y)) continue; let n = 0; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (isRoad(x + dx, y + dy)) n++;
      if (n < 2) continue; const z = { x, y, v: rnd() < 0.5 ? 0 : 1 }; alle.push(z);
      if (k === 'ast') { let b = false; for (let dx = -1; dx <= 1 && !b; dx++) for (let dy = -1; dy <= 1; dy++) if (baum.has((x + dx) + ',' + (y + dy))) { b = true; break; } if (b) nah.push(z); }
    }
    if (k === 'ast') return nah.length ? nah : alle.filter(() => rnd() < 0.3);
    return alle;
  }

  // ---------- Schäden entstehen ----------
  let fx = [], blitzAt = -1e9;
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  function make(k, n, opt) {
    const S = Gx().S, r = st(); opt = opt || {}; if (!SCH[k] || (!opt.force && !arten().includes(k))) return [];
    if (!opt.force && SCH[k].abPop && pop(S) < SCH[k].abPop) return [];
    const L = dienste(S);
    let frei = RG.maxOffen(pop(S)) - r.list.length; if (frei <= 0) return [];
    const z = shuffle(ziele(k, S, r)), made = []; n = Math.min(n == null ? SCH[k].n[0] : n, frei);
    let slots = 0;
    for (const t of z) {
      if (slots >= n) break; if (hat(r, t.x, t.y) && k !== 'lampe' && k !== 'strom') continue; slots++;
      if (!opt.force && rnd() < vorsorge(k, t.x, t.y, L)) continue;   // Vorsorge greift: dieser Schaden fällt aus (gepflegte Stadt)
      const d = { id: r.seq++, k, x: t.x, y: t.y, bid: t.bid || 0, t0: gt(S), day: S.day || 0, st: 'offen' };
      if (t.v != null) d.v = t.v; if (t.wand) d.v = t.wand === 'x' ? 1 : 0; if (d.bid) { const b = bAt(d.bid); if (b) d.bp = b.x * 1000 + b.y; }
      if (k === 'strom') { d.ids = t.ids.slice(); d.bis = d.t0 + SCH.strom.vonSelbstStd / 24; }
      r.list.push(d); made.push(d);
    }
    if (made.length) { r.stat.neu += made.length; changed(); }
    return made;
  }
  // ein Ereignis aus einer Quelle (gewitter, herbststurm, frost, fest, alltag) – gibt die neuen Schäden zurück
  function ereignis(q, opt) {
    const S = Gx().S, r = st(), Q = K.QUELLEN[q]; opt = opt || {}; if (!S || !Q) return [];
    if (!opt.force && (!darf(S) || gt(S) - r.last < RG.minAbstandTage)) return [];
    const pp = pop(S), maxO = RG.maxOffen(pp); if (r.list.length >= maxO) return [];
    const wurf = k => SCH[k].n[0] + Math.floor(rnd() * (SCH[k].n[1] - SCH[k].n[0] + 1));
    let made = [];
    if (q === 'gewitter') { made = made.concat(make('lampe', wurf('lampe'), opt)); if (rnd() < 0.4) made = made.concat(make('strom', 1, opt)); if (rnd() < 0.4) made = made.concat(make('ast', 1, opt)); }
    else if (q === 'herbststurm') { made = made.concat(make('ast', wurf('ast'), opt)); if (rnd() < 0.4) made = made.concat(make('lampe', 2, opt)); }
    else if (q === 'frost') made = made.concat(rnd() < 0.35 ? make('rohr', 1, opt) : make('schlagloch', wurf('schlagloch'), opt));
    else if (q === 'fest') made = made.concat(make('muell', wurf('muell'), opt));
    else if (q === 'alltag') made = made.concat(pp >= SCH.graffiti.abPop && rnd() < 0.3 ? make('graffiti', 1, opt) : make('muell', 1, opt));
    if (!made.length) return made;
    r.last = gt(S); if (Q.blitz && !ruhe()) blitzAt = nowMs();
    // eine Zeile im Stapel je Art (mit „Hinspringen“), nie eine Karte
    const by = {}; for (const d of made) (by[d.k] = by[d.k] || []).push(d);
    const IC = { gewitter: 'regen', herbststurm: 'regen', frost: 'info', fest: 'feger', alltag: 'feger' };
    for (const k in by) news({ k: 'rep_neu_' + k, cat: 'meldung', ic: IC[q] || 'info', col: 'orange', t: tl(K.NEWS.neu, { t: SCH[k].t, n: by[k].length }), x: by[k][0].x * 16 + 8, y: by[k][0].y * 16 + 8 });
    return made;
  }
  // Text {de,en} mit Platzhaltern füllen (Werte dürfen selbst {de,en} sein)
  const tl = (o, v) => { const out = {}; for (const l of ['de', 'en']) { const vv = {}; for (const k in v || {}) vv[k] = v[k] && typeof v[k] === 'object' ? v[k][l] : v[k]; out[l] = fill(o[l], vv); } return out; };
  function news(e) { try { if (root.NEWS && root.NEWS.add) return root.NEWS.add(e); } catch (er) { /* egal */ } return null; }

  // ---------- Wirkung (Caches für die Haken in sim.js/render.js) ----------
  let dark = new Set(), fxQ = [], weg = null, ver = 0;
  function changed() {
    const r = st(), s = SIMx(); if (!r) return; ver++;
    dark = new Set(); fxQ = []; let w = null;
    for (const d of r.list) {
      const W = SCH[d.k].wirkung || {};
      if (d.k === 'lampe' && d.bid) dark.add(d.bid); if (d.k === 'strom' && d.ids) for (const id of d.ids) dark.add(id);
      if (W.fx) fxQ.push({ x: d.x, y: d.y, r: W.fx.r, P: W.fx.P, L: W.fx.L || 0 });
      if (W.wegzeit && s && s.MW) { if (!w) w = new Float32Array(s.MW * s.MH).fill(1); w[d.y * s.MW + d.x] = Math.max(w[d.y * s.MW + d.x], W.wegzeit); }
    }
    weg = w; try { s && s.repChanged && s.repChanged(); } catch (e) { /* egal */ }
  }

  // REP: Kapitel-1-Gewitter (brett.js/story.js setzen b.dark) → echte Lampen-Schäden; b.dark wird frei, damit nur EIN Weg zum Richten bleibt
  function k1dunkel(S) {
    const r = st(); if (!r || !S || !S.b) return; let n = 0;
    if (root.BRETT && !brettHook()) return;   // REP: erst umwandeln, wenn das Brett unsere Zählung nutzt – sonst zählt das alte brett.js die frei gewordenen Laternen sofort als gerichtet
    for (const b of S.b) if (b.dark && b.t === 'lamp') { b.dark = 0; if (!r.list.some(d => d.k === 'lampe' && d.bid === b.id)) { r.list.push({ id: r.seq++, k: 'lampe', x: b.x, y: b.y, bid: b.id, bp: b.x * 1000 + b.y, t0: gt(S), day: S.day || 0, st: 'offen' }); n++; } try { root.VIEW && root.VIEW.changed('b', b); } catch (e) { /* egal */ } }
    if (n) { r.stat.neu += n; changed(); }
  }
  // ---------- Erledigen ----------
  function ledger(S, k, v) { const L = S.ledger; if (!L) return; L.today = L.today || {}; L.month = L.month || {}; L.today[k] = (L.today[k] || 0) + v; L.month[k] = (L.month[k] || 0) + v; }
  function weg_(d) { const r = st(); const i = r.list.indexOf(d); if (i >= 0) r.list.splice(i, 1); changed(); }   // Wagen merken selbst, dass der Schaden weg ist, und fahren heim
  function feiern(d, laut) {   // sichtbares kleines Erfolgserlebnis: Funkeln, Laterne geht an, Nachbar freut sich
    const s = SIMx(), S = Gx().S, X = d.x * 16 + 8, Y = d.y * 16 + 8; fx.push({ x: X, y: Y, z: d.k === 'lampe' ? 26 : 4, t: 0 });
    try { if (s && s.addP) for (let i = 0; i < 10; i++) s.addP('spark', X, Y, { z: d.k === 'lampe' ? 26 : 8, vx: (Math.random() - 0.5) * 50, vy: (Math.random() - 0.5) * 30, vz: Math.random() * 50, life: 0.8, col: ['#ffd27a', '#ffefc2', '#a6f0a0'][i % 3] }); } catch (e) { /* egal */ }
    try { const p = (S.people || []).filter(q => q.st !== 'in' && q.st !== 'away' && Number.isFinite(q.x) && Math.abs(q.x - X) + Math.abs(q.y - Y) < 7 * 16).sort((a, b) => Math.abs(a.x - X) + Math.abs(a.y - Y) - Math.abs(b.x - X) - Math.abs(b.y - Y))[0]; if (p && s.bubble) s.bubble(p, laut ? 'herz' : 'lachen', !!laut); } catch (e) { /* egal */ }
    if (laut) { try { root.SND && root.SND.play('aufwerten'); } catch (e) { /* egal */ } }
  }
  // Hand: sofort richten (Info-Leiste). → { ok } | { err: 'weg'|'dienst'|'gold'|'nicht', fehlt }
  function richten(id) {
    const S = Gx().S, r = st(), d = r && r.list.find(x => x.id === id); if (!d) return { err: 'weg' };
    if (d.st !== 'offen') return { err: 'dienst' }; const c = K.handKosten(d.k); if (!c) return { err: 'nicht' };
    if ((S.gold || 0) < c) return { err: 'gold', fehlt: Math.ceil(c - (S.gold || 0)) };
    S.gold -= c; ledger(S, K.NEWS.ledger, -c); S.stat = S.stat || {}; S.stat['rep_' + d.k] = (S.stat['rep_' + d.k] || 0) + 1; S.stat.rep_hand = (S.stat.rep_hand || 0) + 1; r.stat.hand++;
    weg_(d); feiern(d, true); try { Gx().debug && Gx().debug.fame && Gx().debug.fame(0.5, 'reparatur'); } catch (e) { /* egal */ }
    tippCheck(S, r); return { ok: 1, g: c };
  }
  // Dienst fertig
  function fertig(w) {
    const S = Gx().S, r = st(), d = r.list.find(x => x.id === w.id); if (!d) return;
    const g = Math.min(w.kost, Math.max(0, Math.floor(S.gold || 0)));   // nie ins Minus
    if (g > 0) { S.gold -= g; ledger(S, K.NEWS.ledger, -g); }
    S.stat = S.stat || {}; S.stat['rep_' + d.k] = (S.stat['rep_' + d.k] || 0) + 1; S.stat.rep_dienst = (S.stat.rep_dienst || 0) + 1; r.stat.dienst++;
    weg_(d); feiern(d, false);
    // eine fortgeschriebene Zeile je Dienst und Tag
    const T = tagZ(S, r), z = T[w.d] = T[w.d] || { n: 0, g: 0, id: 0, t: '' }; z.n++; z.g += g; z.t = d.k;
    const txt = z.n > 1 ? tl(z.g ? K.NEWS.buendel : K.NEWS.buendel0, { b: DI[w.d].name, n: z.n, g: z.g }) : tl(g ? K.NEWS.einzel : K.NEWS.einzel0, { b: DI[w.d].name, t: SCH[d.k].t, g });
    const L = root.NEWS && root.NEWS.list, o = z.id && L && L.find(x => x.id === z.id);
    if (o && root.NEWS.patch) root.NEWS.patch(z.id, { t: txt, u: 1, x: d.x * 16 + 8, y: d.y * 16 + 8 }); else { const e = news({ k: 'rep_' + w.d, cat: 'meldung', ic: 'leiter', col: 'gruen', t: txt, x: d.x * 16 + 8, y: d.y * 16 + 8 }); z.id = e ? e.id : 0; }
  }
  const tagZ = (S, r) => { if (r.tag.d !== S.day) r.tag = { d: S.day, z: {} }; return r.tag.z; };
  function tippCheck(S, r) {   // Rosies Brief, einmal: nach dem 2. Hand-Richten, wenn ein Bauhof baubar wäre und noch keiner steht
    if (r.tipp || r.stat.hand < 2 || !bauhofFrei() || pop(S) < ((K.BDEF_NEU.bauhof.need || {}).pop || 0) || S.b.some(b => b.t === 'bauhof')) return;
    r.tipp = 1; try { const T = K.ROSIE_TIPP; Gx().post.add({ kind: 'info', who: 'Rosie Crane', key: 'rosi', rep: 1, title: pn(tx(T.t)), lines: T.z.map(l => pn(tx(l))) }); } catch (e) { /* egal */ }
  }
  const bauhofFrei = () => artOk(CFG.bauhofArt) && !!(Gx().BDEF && Gx().BDEF.bauhof);

  // ---------- Wagen ----------
  function parkTile(d) {
    if (isRoad(d.x, d.y)) return [d.x, d.y];
    for (let r = 1; r <= CFG.parkR; r++) { let best = null, bd = 1e9; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const X = d.x + dx, Y = d.y + dy; if (!isRoad(X, Y)) continue; const q = Math.abs(dx) + Math.abs(dy); if (q < bd) { bd = q; best = [X, Y]; } } if (best) return best; }
    return null;
  }
  function losfahren(d, a, S) {
    const s = SIMx(), e = a.x, kost = K.dienstKosten(d.k, e.d, e.lv, S.b.filter(b => !b.closed).map(b => b.t));
    if (kost > 0 && (S.gold || 0) < kost) {   // Stadtkasse leer: Trupp wartet, einmal am Tag eine Zeile
      const T = tagZ(S, st()), z = T['k_' + e.d]; if (!z) { T['k_' + e.d] = 1; news({ k: 'rep_kasse_' + e.d, cat: 'meldung', ic: 'info', col: 'orange', t: tl(K.NEWS.kasse, { b: DI[e.d].name }) }); } d.kasse = S.day; return false;
    }
    const pk = parkTile(d), start = e.dc; let path = null; try { if (pk && s.findPath) path = s.findPath(start[0], start[1], pk[0], pk[1]); } catch (er) { path = null; }
    const work = K.arbeitStd(d.k, e.d, e.lv, a.aussen) * stdSek();
    const w = { id: d.id, b: e.b.id, d: e.d, lv: e.lv, kost, work, w: 0, phase: 'hin', col: DI[e.d].col, dir: 0, ein: SCH[d.k].einsatz, aussen: a.aussen ? 1 : 0, ohne: 0 };
    if (path && path.length > 2) { const e2 = path[path.length - 1]; if (e2[0] === d.x && e2[1] === d.y) path = path.slice(0, -1); }   // Wagen hält ein Feld vor dem Schaden (verdeckt ihn nicht, der Arbeiter geht das Stück)
    if (path && path.length > 1) { w.pts = path.map(q => [q[0] * 16 + 8, q[1] * 16 + 8]); w.i = 1; w.x = w.pts[0][0]; w.y = w.pts[0][1]; }
    else { w.ohne = 1; w.t = (path ? 0 : Math.abs(start[0] - d.x) + Math.abs(start[1] - d.y)) * 16 / CFG.tempo; w.x = start[0] * 16 + 8; w.y = start[1] * 16 + 8; }   // kein Weg: erledigt sich nach der Dauer ohne Wagen (bleibt nie hängen)
    d.st = 'fahrt'; delete d.kasse; wagen.push(w); return true;
  }
  function fahren(w, dt) {   // true = Ziel erreicht
    if (w.ohne) { w.t -= dt; return w.t <= 0; }
    let rest = CFG.tempo * dt;
    while (rest > 0) { const p = w.pts[w.i]; if (!p) return true; const dx = p[0] - w.x, dy = p[1] - w.y, dd = Math.hypot(dx, dy); if (Math.abs(dx) > Math.abs(dy)) w.dir = 0; else if (dd > 0.5) w.dir = 1;
      if (dd <= rest) { w.x = p[0]; w.y = p[1]; w.i++; rest -= dd; } else { w.x += dx / dd * rest; w.y += dy / dd * rest; rest = 0; } }
    return !w.pts[w.i];
  }
  function wagenTick(dt) {
    const r = st(); for (const w of wagen) {
      const d = r.list.find(x => x.id === w.id);
      if (w.phase === 'hin') { if (!d) { heim(w); continue; } if (fahren(w, dt)) { w.phase = 'arbeit'; d.st = 'arbeit'; } }
      else if (w.phase === 'arbeit') { if (!d) { heim(w); continue; } w.w += dt; if (w.w >= w.work) { fertig(w); heim(w); } }
      else if (w.phase === 'heim') { if (fahren(w, dt)) w.done = 1; }
    }
    if (wagen.some(w => w.done)) wagen = wagen.filter(w => !w.done);
  }
  function heim(w) { w.phase = 'heim'; if (w.ohne) { w.done = 1; return; } w.pts = w.pts.slice(0, w.i).reverse(); w.i = 1; if (w.pts.length < 2) w.done = 1; }

  // ---------- Schritt (aus sim.js step, Spielzeit) ----------
  let taktT = 0, regenW = null;
  function step(dt) {
    const G = Gx(), S = G && G.S; if (!S || !(dt > 0)) return; const r = st();
    for (let k = fx.length - 1; k >= 0; k--) { fx[k].t += dt; if (fx[k].t > CFG.fertigFx * 4) fx.splice(k, 1); }
    wagenTick(Math.min(dt, 5));
    taktT += dt; if (taktT < CFG.takt) return; taktT = 0; k1dunkel(S);
    // Regen-Beginn → Gewitter (Sommer) / Herbststurm (Herbst)
    const reg = (S.rainT || 0) > 0; if (regenW === false && reg) { const sz = season(S); const wu = S.wx && S.wx.su != null ? S.wx.su : rnd(); /* 33-KRAFT: Sturm steht mit dem Regen fest */ for (const q of ['gewitter', 'herbststurm']) { const Q = K.QUELLEN[q]; if (Q.saison.includes(sz) && wu < Q.chance) { const L = ereignis(q); if (root.KRAFT33) root.KRAFT33.sturm(q, L.length); break; } } } regenW = reg;
    aufraeumen(S, r);
    // Strom kommt von selbst wieder
    const t = gt(S); for (const d of r.list.slice()) if (d.k === 'strom' && d.st === 'offen' && t >= d.bis) { weg_(d); news({ k: 'rep_strom', cat: 'meldung', ic: 'info', col: 'gruen', t: SCH.strom.fertig }); }
    // Trupps rücken aus: tagsüber, nie während Story/Regie, höchstens einer je Takt (gestaffelt, wirkt natürlich)
    const h = hour(S); if (h < RG.nurTagsueber[0] || h >= RG.nurTagsueber[1] || busy()) return;
    if (!r.list.some(d => d.st === 'offen')) return; const L = dienste(S); if (!L.length) return;
    for (const d of r.list) { if (d.st !== 'offen') continue; const a = wer(d, L); if (a && a.x && losfahren(d, a, S)) break; }
  }
  // abgerissen, verschoben, Straße weg: Schaden still entfernen (nie ein Schild ins Leere)
  function aufraeumen(S, r) {
    let ch = false; for (const d of r.list.slice()) {
      let weg = false; if (d.bid) { const b = bAt(d.bid); if (!b || (d.bp != null && b.x * 1000 + b.y !== d.bp && d.k !== 'lampe')) weg = true; else if (d.k === 'lampe' && (b.x !== d.x || b.y !== d.y)) { d.x = b.x; d.y = b.y; ch = true; } }
      if (!d.bid && SCH[d.k].ziel === 'strasse' && !isRoad(d.x, d.y)) weg = true;
      if (d.ids) { const n = d.ids.length; d.ids = d.ids.filter(id => bAt(id)); if (d.ids.length !== n) ch = true; }
      if (weg) { r.list.splice(r.list.indexOf(d), 1); ch = true; }
    }
    if (ch) changed();
  }
  const season = S => { const s = SIMx(); try { if (s && s.season) return s.season(); } catch (e) { /* egal */ } const m = (Math.floor((S.day || 0) / 4) + 4) % 12; return m >= 2 && m <= 4 ? 0 : m >= 5 && m <= 7 ? 1 : m >= 8 && m <= 10 ? 2 : 3; };

  // ---------- Tageswechsel ----------
  function tag() {
    const G = Gx(), S = G && G.S; if (!S) return; const r = st();
    // Ziele, die es nicht mehr gibt (abgerissen), still entfernen
    aufraeumen(S, r); let ch = false;
    // nach 6 Tagen helfen die Nachbarn (nur was gerade kein Trupp macht)
    const alt = r.list.filter(d => d.st === 'offen' && (S.day - d.day) >= RG.selbstHeilTage);
    if (alt.length) { for (const d of alt) { r.list.splice(r.list.indexOf(d), 1); S.stat = S.stat || {}; S.stat['rep_' + d.k] = (S.stat['rep_' + d.k] || 0) + 1; } r.stat.selbst += alt.length; ch = true; news({ k: 'rep_selbst', cat: 'meldung', ic: 'blume', col: 'gruen', t: tl(K.NEWS.selbst, { n: alt.length }) }); }
    if (ch) changed();
    // Bauhof: Müllgebühren je versorgtem Einwohner
    let fee = 0; const homes = {}; for (const p of S.people || []) if (p.home) homes[p.home] = (homes[p.home] || 0) + 1;
    const hb = S.b.filter(b => homes[b.id]); for (const e of dienste(S)) if (e.d === 'bauhof') { const seen = new Set(); for (const b of hb) if (!seen.has(b.id) && Math.abs(b.x - e.b.x) + Math.abs(b.y - e.b.y) <= e.cover) seen.add(b.id); let n = 0; for (const id of seen) n += homes[id]; e.n = n; fee += n * RG.gebuehr; }
    if (fee > 0) { const g = Math.round(fee); S.gold += g; ledger(S, K.NEWS.ledgerG, g); r.stat.gebuehr += g; }
    // Würfel: Frost (Winter/Frühlingsanfang), Alltag
    const sz = season(S); for (const q of ['frost', 'alltag']) { const Q = K.QUELLEN[q]; const wu = q === 'frost' && S.wx && s_wurf() ? s_wurf()(S.wx, S.day, 4) : rnd(); /* 33-KRAFT: Frost steht je Tag fest */ if (Q.saison.includes(sz) && wu < Q.chance) { if (ereignis(q).length) break; } }
    tippCheck(S, r);
  }
  const s_wurf = () => { const s = SIMx(); return s && s.wxWurf; };   /* 33-KRAFT */
  const bereit = n => { const S = Gx().S, r = st(); return darf(S) && gt(S) + (n || 0) - r.last >= RG.minAbstandTage; };   /* 33-KRAFT: könnte in n Tagen ein Wetter-Schaden kommen? */
  let tagD = -1;   // REP: Tag schon über die sim.js-Pipeline gerechnet (Häppchen 'rep')
  function tagPipe() { const S = Gx() && Gx().S; if (!S) return; tagD = S.day; tag(); }
  function onEvent(e) { if (!e) return; if (e.type === 'day') { const S = Gx() && Gx().S; if (!S || tagD !== S.day) tag(); } else if (e.type === 'festEnd') ereignis('fest'); }

  // ---------- Brett (Rosies Aufgabenbrett): Hand-Aufträge zur Laufzeit eintragen ----------
  function handOffen(kinds) { const S = Gx().S, r = st(), L = dienste(S); return r.list.filter(d => kinds.includes(d.k) && d.st === 'offen' && K.handKosten(d.k) > 0 && !wer(d, L)); }
  function brettHook() {
    const B = root.BRETT; if (!B || !B.TYPES || B.TYPES._rep) return !!(B && B.TYPES && B.TYPES._rep);
    const T = B.TYPES; Object.defineProperty(T, '_rep', { value: 1, enumerable: false });
    for (const typ in K.BRETT) {
      const KB = K.BRETT[typ], old = T[typ];
      T[typ] = {
        kind: 'ereignis',
        pick: () => { const S = Gx().S; if (!S || !st()) return null; const auf = new Set(); for (const a of (S.brett && S.brett.open) || []) if (a.rep) for (const id of a.ids || []) auf.add(id); const ids = handOffen(KB.schaden).filter(d => !auf.has(d.id)).map(d => d.id); return ids.length ? { n: ids.length, ids, rep: 1 } : null; },
        prog: a => { if (!a.ids) return old ? old.prog(a) : [a.n || 1, a.n || 1]; const r = st(); if (!a.rep) { const ok = a.ids.filter(bid => { const b = bAt(bid); return !b || (!b.dark && !r.list.some(d => d.k === 'lampe' && d.bid === bid)); }).length; return [ok, a.ids.length]; } /* REP: Kapitel-1-Gewitter (ids = Laternen) – gerichtet, wenn kein Lampen-Schaden mehr offen */ const off = a.ids.filter(id => r.list.some(d => d.id === id)).length; return [a.n - off, a.n]; },   // alter Spielstand (a.base): alte Zählung
        t: KB.t, g: a => a && a.rep ? KB.g : (old && old.g ? (typeof old.g === 'function' ? old.g(a) : old.g) : KB.g),   // REP: neues brett.js hat g als Funktion
      };
    }
    return true;
  }

  // ---------- Abfragen für Info-Leiste / Prüfskripte ----------
  function info(id) {
    const G = Gx(), S = G.S, r = st(), d = r && r.list.find(x => x.id === id); if (!d) return null; const s = SCH[d.k], L = dienste(S), a = wer(d, L), w = wagen.find(x => x.id === d.id);
    const b = d.bid ? bAt(d.bid) : null, wo = b && d.k !== 'lampe' && d.k !== 'strom' ? (G.name ? G.name(b.t) : b.t) : '';
    const hStr = std => std >= 1 ? tl(K.UI.std, { n: Math.max(1, Math.round(std)) }) : tl(K.UI.min, { n: Math.max(10, Math.round(std * 6) * 10) });
    let zeile, ring = 'gelb', pict = s.pict, kann = false, pr = 0, prog = 0;
    if (w && w.phase !== 'heim') {
      const rest = w.phase === 'arbeit' ? (w.work - w.w) / stdSek() : ((w.ohne ? w.t : restWeg(w) / CFG.tempo) + w.work) / stdSek();
      zeile = tl(w.phase === 'arbeit' ? K.UI.arbeit : K.UI.weg, { b: DI[w.d].name, h: hStr(rest) }); ring = w.phase === 'arbeit' ? 'gruen' : 'blau'; pict = w.phase === 'arbeit' ? 'schluessel' : 'wagen'; prog = w.phase === 'arbeit' ? clamp(w.w / w.work, 0, 1) : 0;
    } else if (d.k === 'strom' && !a) { zeile = tl(K.UI.strom, { h: hStr(Math.max(0, d.bis - gt(S)) * 24) }); }
    else if (a) {
      const e = a.x || a.warte, h = hour(S), nacht = h < RG.nurTagsueber[0] || h >= RG.nurTagsueber[1];
      zeile = tl(d.kasse === S.day ? K.UI.kasse : nacht ? K.UI.nacht : a.warte ? K.UI.wartet : K.UI.weg, { b: DI[e.d].name, h: hStr(K.dauerStd(d.k, e.d, e.lv, Math.abs(e.dc[0] - d.x) + Math.abs(e.dc[1] - d.y), a.aussen)) }); ring = 'blau'; pict = 'wagen';
    } else { kann = K.handKosten(d.k) > 0; pr = K.handKosten(d.k); const left = RG.selbstHeilTage - (S.day - d.day), a2 = tl(left <= 1 ? K.UI.selbst1 : K.UI.selbst, { d: left }); zeile = { de: K.UI.hand.de + ' ' + a2.de, en: K.UI.hand.en + ' ' + a2.en }; }
    return { id: d.id, k: d.k, x: d.x, y: d.y, titel: s.t, wo, warum: s.warum, zeile, ring, pict, kann, preis: pr, prog, st: d.st };
  }
  const restWeg = w => { let s = 0, x = w.x, y = w.y; for (let i = w.i; i < w.pts.length; i++) { s += Math.hypot(w.pts[i][0] - x, w.pts[i][1] - y); x = w.pts[i][0]; y = w.pts[i][1]; } return s; };
  function at(x, y) { const r = st(); return r ? r.list.find(d => d.x === x && d.y === y) || r.list.find(d => d.ids && d.bid && bAt(d.bid) && (() => { const b = bAt(d.bid), q = DB(b); return x >= b.x && y >= b.y && x < b.x + q.w && y < b.y + q.h; })()) || null : null; }

  // ---------- Zeichnen (render.js overlays → Welt-Pixel) ----------
  let lastDraw = 0, lastOv = 0;
  const ART = () => root.REPART;
  function zielPos(d) {   // Welt-Pixel des Schadens + Höhe des Schilds
    const S = Gx().S; if (d.k === 'lampe') return [d.x * 16 + 8, d.y * 16 + 8, 40];
    if (d.k === 'strom') { const b = bAt(d.bid), q = b ? DB(b) : { w: 1, h: 1 }; return b ? [(b.x + q.w / 2) * 16, (b.y + q.h / 2) * 16, 46] : [d.x * 16 + 8, d.y * 16 + 8, 40]; }
    if (d.k === 'graffiti') { const g = gwNow.get(d.id); if (g) return [g.X, g.Y, 20]; const p = wand(d); return [p[0], p[1], 30]; }
    void S; return [d.x * 16 + 8, d.y * 16 + 8, 13];
  }
  const wand = d => d.v ? [d.x * 16, d.y * 16 + 8] : [d.x * 16 + 8, d.y * 16];   // Hauswand neben dem Türfeld (unten bzw. rechts)
  // ---------- Welt-Zeichnen im Bild-Puffer von render.js (Haken R12a–R12d): beleuchtet wie Leute, Wagen und Häuser ----------
  // Schmiererei: freie Wandfläche des Hauses im fertigen Haus-Bild suchen (12×7 Einheiten, keine Fenster) – so liegt sie wirklich auf der Mauer
  const grafC = new Map();
  function grafWand(d, api) {
    const b = bAt(d.bid); if (!b || !api.modelOf) return null; let S; try { S = api.modelOf(b.t, b.v, b); } catch (e) { return null; } if (!S || !S.dep || (S.K || 1) !== 1) return null;
    const key = d.id + '|' + (S.id || '') + ':' + (S.variant || 0) + ':' + (S.rot || 0); let q = grafC.get(key); if (q !== undefined) return q; q = null;
    const W = S.w, H = S.h, Wn = 12, Hn = 7, ok = (x, y, f) => { if (x < 0 || y < 0 || x >= W || y >= H) return -1e9; const k = y * W + x; if (S.dep[k] < -1e8) return -1e9; const k3 = k * 3; if (!((f ? S.nrm[k3] : S.nrm[k3 + 1]) > 0.92) || S.emi[k3] + S.emi[k3 + 1] + S.emi[k3 + 2] > 0.01) return -1e9; return S.dep[k]; };
    // Parallelogramm im Haus-Bild: f 0 = Wand zeigt nach +Y (läuft nach rechts unten), f 1 = nach +X (läuft nach rechts oben); u = Schritt nach rechts, v = Höhe
    for (const f of d.wand === 'x' ? [1, 0] : [0, 1]) { let best = null;
      for (let y0 = 8; y0 < H; y0++) for (let x0 = 0; x0 + Wn <= W; x0++) { const d0 = ok(x0, y0, f); if (d0 < -1e8) continue; const sy0 = y0 - S.ay, sx0 = x0 - S.ax, t0 = (d0 + sy0) / 1.5, Z0 = d0 - t0; if (Z0 < 1 || Z0 > 9.5) continue;
        let good = true, c0 = null, dev = 0; for (let u = 0; u < Wn && good; u++) for (let v = 0; v < Hn; v++) { const x = x0 + u, y = y0 + Math.round((f ? -u : u) / 2) - v, dd = ok(x, y, f); if (dd < -1e8 || Math.abs(dd - (d0 + (f ? -u : u) + v)) > 1.3) { good = false; break; } const k3 = (y * W + x) * 3; if (!c0) c0 = [S.alb[k3], S.alb[k3 + 1], S.alb[k3 + 2]]; dev = Math.max(dev, Math.abs(S.alb[k3] - c0[0]) + Math.abs(S.alb[k3 + 1] - c0[1]) + Math.abs(S.alb[k3 + 2] - c0[2])); }
        if (!good || dev > 0.75) continue; const sc = dev + Math.abs(x0 + Wn / 2 - W / 2) * 0.004 + Math.abs(Z0 - 2.4) * 0.03; if (!best || sc < best.sc) best = { sc, x0, y0, d0, X: (t0 + sx0) / 2, Y: (t0 - sx0) / 2, Z: Z0 }; }
      if (best) { const ox = b.x * 16, oy = b.y * 16; q = { f: f ? 'x' : 'y', px: best.x0, py: best.y0, ax: S.ax, ay: S.ay, bx: b.x, by: b.y, X: ox + best.X + (f ? 0 : 6), Y: oy + best.Y - (f ? 6 : 0), occ: ox + oy + best.d0 + 24 }; break; } }
    grafC.set(key, q); if (grafC.size > 60) grafC.delete(grafC.keys().next().value); return q;
  }
  // Wo der Arbeiter steht und wohin er schaut (dir wie die Figuren: 0 = +x, 1 = +y, 2 = −y, 3 = −x)
  function arbPos(d, w, gw) {
    const cx = d.x * 16 + 8, cy = d.y * 16 + 8;
    if (d.k === 'lampe') return [cx + 4.5, cy + 1, 3];
    if (d.k === 'graffiti') { if (gw) return gw.f === 'y' ? [gw.X, gw.Y + 5.5, 2] : [gw.X + 5.5, gw.Y, 3]; return [cx, cy, 2]; }
    if (d.k === 'strom') { const b = bAt(d.bid), dc = b ? door(b) : [d.x, d.y]; return [dc[0] * 16 + 5, dc[1] * 16 + 6, 1]; }
    if (d.k === 'ast') return (d.v & 1) ? [cx - 5.5, cy - 1, 0] : [cx - 1, cy - 5.5, 1];
    return (d.id & 1) ? [cx - 5.5, cy + 0.5, 0] : [cx + 0.5, cy - 5.5, 1];
  }
  const gehT = w => Math.min(1.4, w.work * 0.16);
  // R12a: Arbeiter in die Figuren-Liste von render.js (werden wie Bewohner gezeichnet, nach Tiefe sortiert)
  let gwNow = new Map();
  function figuren(list) {
    const A = ART(), r = st(), P = root.PEOPLE; if (!A || !A.figur || !r || !P || !wagen.length) return; const tk = nowMs() / 1000;
    for (const w of wagen) { if (w.phase !== 'arbeit') { w._e = null; continue; } const d = r.list.find(x => x.id === w.id); if (!d) continue;
      const tool = d.k === 'graffiti' && !gwNow.get(d.id) ? 'besen' : w.ein, fig = A.figur(w.d, w.b + w.id, tool); if (!fig) continue; let e = w._e;
      if (!e) e = w._e = { kind: 'rep', id: 'rep' + w.id, look: fig.look, age: fig.look.age || 35, st: 'out', talkT: 0, anim: 0, moving: false, x: w.x, y: w.y };
      const ap = arbPos(d, w, gwNow.get(d.id)), g = w.ohne ? 0 : gehT(w), sx = w.ohne ? ap[0] : w.x, sy = w.ohne ? ap[1] + 3 : w.y + 3;
      let k = 1; if (g > 0) { if (w.w < g) k = w.w / g; else if (w.work - w.w < g) k = Math.max(0, (w.work - w.w) / g); }
      if (k < 1) { e.moving = true; e.x = sx + (ap[0] - sx) * k; e.y = sy + (ap[1] + 3 - sy) * k; e.anim = tk * 7; }
      else { e.moving = false; e.x = ap[0]; e.y = ap[1] + 3; e._px = e.x; e._py = e.y; e._dir = ap[2]; e.anim = tk * 3.4 + w.id; }
      e._fig = fig; try { e._figL = P.lookNow(e); } catch (er) { continue; } list.push(e); }
  }
  const SEASON_HERBST = 2;
  // R12b: alles, was am Boden liegt oder an der Wand klebt (vor den Figuren)
  function boden(api) {
    if (api && api.modelOf) root.REPARATUR_MODELOF = api.modelOf;   // LEITER: Haus-Bilder für die Leiter-Szenen in stadtleben-katalog.js (Mauer + Dachkante)
    lastDraw = nowMs(); const A = api.A, r = st(), S = Gx().S; if (!A || !r || !S || !ART() || !ART().ready) return; const tk = nowMs() / 1000;
    const put = (id, v, X, Y, Z, occ) => { const sp = A.model(id, v); if (!sp) return; const bx = Math.round(api.OX + (X - 8) - (Y - 8) - sp.ax), by = Math.round(api.OY + (X - 8 + Y - 8) / 2 - (Z || 0) - sp.ay); if (bx - api.cx > api.VW + 8 || by - api.cy > api.VH + 8 || bx - api.cx + sp.w < -8 || by - api.cy + sp.h < -8) return; api.spr(sp, bx, by, api.cx, api.cy, X + Y + (occ == null ? 6 : occ)); };
    const herbst = season(S) === SEASON_HERBST ? 4 : 0; gwNow = new Map();
    for (const d of r.list) { const X = d.x * 16 + 8, Y = d.y * 16 + 8, w = wagen.find(x => x.id === d.id && x.phase === 'arbeit'), dran = w && w.w >= gehT(w);
      if (d.k === 'ast') put('rep_ast', (d.v & 1) | ((d.id & 1) << 1) | herbst, X, Y);
      else if (d.k === 'muell') put('rep_muell', d.id & 3, X, Y);
      else if (d.k === 'schlagloch') put('rep_loch', d.id & 1, X, Y);
      else if (d.k === 'rohr') put('rep_rohr', dran ? 4 : Math.floor(tk * 6) & 3, X, Y);
      else if (d.k === 'graffiti') { const g = grafWand(d, api); if (g) { gwNow.set(d.id, g); const fx_ = g.f === 'x' ? 1 : 0, sp = A.model('rep_graf', fx_ | ((d.id & 3) << 1)); if (sp) {
          const ix = Math.round(api.OX + (g.bx - g.by) * 16 - g.ax), iy = Math.round(api.OY + (g.bx + g.by) * 8 - g.ay), bx = ix + g.px - Math.round(sp.ax - (fx_ ? 4.5 : 6)), by = iy + g.py - Math.round(sp.ay + (fx_ ? 8.25 : 3));
          const al = dran ? Math.max(0, 1 - (w.w - gehT(w)) / Math.max(1, w.work - 2 * gehT(w))) : 1; if (al >= 0.999 || !api.lit) api.spr(sp, bx, by, api.cx, api.cy, g.occ, { l: 0 } /* 46-REIHE: klebt an der Wand */); else if (al > 0.03) api.lit(sp, bx, by, al, api.cx, api.cy, g.occ); } }
        else { const sp = A.model('rep_graf', 8 | ((d.id & 3) << 1)); if (sp) { const bx = Math.round(api.OX + (X - 8) - (Y - 8) - sp.ax), by = Math.round(api.OY + (X - 8 + Y - 8) / 2 - sp.ay), al = dran ? Math.max(0, 1 - (w.w - gehT(w)) / Math.max(1, w.work - 2 * gehT(w))) : 1; if (al >= 0.999 || !api.lit) api.spr(sp, bx, by, api.cx, api.cy, X + Y + 6); else if (al > 0.03) api.lit(sp, bx, by, al, api.cx, api.cy, X + Y + 6); } } }
      if (!w) continue;
      // Baustelle: Hütchen an den Ecken, Warndreieck, Haufen / Werkzeugkiste
      if (d.k === 'ast' || d.k === 'rohr' || d.k === 'schlagloch') { put('rep_ding', 0, X - 6.5, Y - 6.5); put('rep_ding', 0, X + 6.5, Y + 6.5); put('rep_ding', 1, X + 6.5, Y - 6.5); if (d.k !== 'ast') put('rep_ding', 5, X - 5.5, Y + 5.5); }
      else if (d.k === 'strom') { const ap = arbPos(d, w); put('rep_ding', 4, ap[0] + 6, ap[1] + 5); }
      else if (d.k === 'muell') put('rep_ding', 0, X + 6.5, Y + 6.5);
    }
  }
  // R12: Dienst-Wagen (nach den Figuren, wie die Lieferwagen). Rundumlicht blinkt, solange der Trupp im Einsatz ist.
  function wagenZ(api) {
    const A = api.A, R = ART(); if (!A || !R || !wagen.length) return; const tk = nowMs() / 1000, has = A.has && A.has('dienstwagen');
    for (const w of wagen) { if (w.ohne) continue; const lx = w._lx == null ? w.x : w._lx, ly = w._ly == null ? w.y : w._ly; if (Math.abs(w.x - lx) + Math.abs(w.y - ly) > 0.05) w._neg = (w.dir & 1) ? w.y < ly : w.x < lx; w._lx = w.x; w._ly = w.y;
      const blink = w.phase === 'heim' ? 0 : 1 + (Math.floor(tk * 4 + w.id) & 1), sp = has ? A.model('dienstwagen', R.wagenV(w.dir, w._neg, w.d, blink, api.dark > 0.45)) : A.model('van', (w.dir & 1) | (w.col << 1)); if (!sp) continue;
      api.spr(sp, Math.round(api.OX + (w.x - 8) - (w.y - 8) - sp.ax), Math.round(api.OY + (w.x - 8 + w.y - 8) / 2 - sp.ay), api.cx, api.cy, w.x + w.y + 6); }
  }
  // R12d: bewegtes Licht – das Rundumlicht wirft seinen Schein auf Straße und Häuser (abends kräftig, am Tag kaum)
  function lichter(dyn, toScreen, cx, cy, dark) {
    if (!wagen.length) return; const tk = nowMs() / 1000;
    for (const w of wagen) { if (w.ohne || w.phase === 'heim') continue; const on = Math.floor(tk * 4 + w.id) & 1, c = w.d === 'feuerwehr' ? [0.35, 0.6, 1.7] : [1.7, 0.95, 0.2], [sx, sy] = toScreen(w.x, w.y, 0); dyn.push([Math.round(sx - cx), Math.round(sy - cy), 22, c, (0.06 + 0.5 * Math.min(1, dark || 0)) * (on ? 1 : 0.45)]); }
  }
  // Auflage über der Welt: nur noch Plaketten, Funkel-Ring, Blitz und kleine Lichtpunkte (Laternen-Funke, Kerzen)
  function draw(ctx, toScreen, cx, cy, VW, VH, dark, tk) {
    lastDraw = nowMs(); const A = ART(), r = st(), S = Gx().S; if (!A || !r || !S) return;
    const vis = (X, Y, m) => X > -m && Y > -m && X < VW + m && Y < VH + m;
    for (const d of r.list) {
      const [wx, wy] = [d.x * 16 + 8, d.y * 16 + 8];
      if (d.k === 'lampe') { const ph = (tk * 0.37 + d.id * 0.31) % 1; if (ph < 0.08) { const [lx, ly] = toScreen(wx, wy, 29), LX = Math.round(lx - cx), LY = Math.round(ly - cy); if (vis(LX, LY, 10)) { ctx.fillStyle = '#fff3b0'; ctx.fillRect(LX + 2, LY - 1, 1, 1); ctx.fillRect(LX + 3, LY, 1, 1); ctx.fillRect(LX + 2, LY + 1, 1, 1); ctx.fillStyle = '#9ad0ff'; ctx.fillRect(LX - 2, LY, 1, 1); ctx.fillRect(LX - 3, LY + 1, 1, 1); } } }
      if (d.k === 'strom' && dark > 0.3) for (const id of d.ids || []) { const b = bAt(id); if (!b) continue; const q = DB(b); if (!q.cap) continue; const dc = door(b), [bx, by] = toScreen(dc[0] * 16 + 8, dc[1] * 16 + 2, 7), BX = Math.round(bx - cx), BY = Math.round(by - cy); if (!vis(BX, BY, 10)) continue;
        for (const o of [-6, 6]) { const fl = 0.6 + 0.4 * Math.sin(tk * 9 + id * 3 + o); ctx.globalAlpha = Math.min(1, dark) * 0.3 * fl; ctx.fillStyle = '#ffb04a'; ctx.fillRect(BX + o - 2, BY - 2, 5, 5); ctx.globalAlpha = Math.min(1, dark) * fl; ctx.fillStyle = '#ffe9a0'; ctx.fillRect(BX + o, BY, 1, 1); } ctx.globalAlpha = 1; }
    }
    // 3) Funkel-Ring nach dem Richten
    for (const k of fx) { const a = Math.max(0, 1 - k.t / CFG.fertigFx); if (a <= 0) continue; const [sx, sy] = toScreen(k.x, k.y, k.z), X = sx - cx, Y = sy - cy, R = 5 + k.t * 12; ctx.globalAlpha = a; ctx.fillStyle = '#fff3b0'; for (let i = 0; i < 24; i++) { const q = i / 24 * Math.PI * 2; ctx.fillRect(Math.round(X + Math.cos(q) * R), Math.round(Y + Math.sin(q) * R * 0.5), 1, 1); } ctx.globalAlpha = 1; }
    // 4) Schilder (Plaketten wie die Gedankenblasen), mit Fortschritt; in Filmen und Regie-Momenten nicht
    if (!(root.REGIE && root.REGIE.busy)) for (const d of r.list) {
      const [px, py, pz] = zielPos(d), [sx, sy] = toScreen(px, py, pz), w = wagen.find(x => x.id === d.id && x.phase !== 'heim'), ring = w ? (w.phase === 'arbeit' ? 'gruen' : 'blau') : wartetDienst(d) ? 'blau' : 'gelb';
      const P = A.schild(w ? (w.phase === 'arbeit' ? 'schluessel' : 'wagen') : wartetDienst(d) ? 'wagen' : SCH[d.k].pict, ring), bob = ring === 'gelb' ? Math.round(Math.sin(tk * 2.4 + d.id) * 1.2) : 0;
      const X = Math.round(sx - cx - 8), Y = Math.round(sy - cy - 21 + bob); d._sx = sx; d._sy = sy; if (!vis(X, Y, 20)) continue;
      ctx.drawImage(P, X, Y);
      if (w && w.phase === 'arbeit') { const p = clamp(w.w / w.work, 0, 1); ctx.fillStyle = '#3a1e0a'; ctx.fillRect(X + 1, Y + 22, 15, 4); ctx.fillStyle = '#e6cf9a'; ctx.fillRect(X + 2, Y + 23, 13, 2); ctx.fillStyle = '#62b84e'; ctx.fillRect(X + 2, Y + 23, Math.max(1, Math.round(13 * p)), 2); ctx.fillStyle = '#a8e08a'; ctx.fillRect(X + 2, Y + 23, Math.max(1, Math.round(13 * p)), 1); }
    }
    // 5) Blitz: kurzes doppeltes Aufhellen
    { const ph = (nowMs() - blitzAt) / 1000 / CFG.blitz; if (ph >= 0 && ph < 1) { const a = (ph < 0.25 ? 1 - ph * 4 : ph < 0.45 ? 0 : ph < 0.6 ? (ph - 0.45) * 5 : (1 - ph) * 1.6) * 0.32; if (a > 0) { ctx.globalAlpha = a; ctx.fillStyle = '#eef4ff'; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 1; } } }
  }
  const wartetDienst = d => { const S = Gx().S; if (d.st !== 'offen') return false; const a = wer(d, dienstCache(S)); return !!a; };
  let dcT = 0, dcL = [];
  const dienstCache = S => { const t = performance.now(); if (t - dcT > 500) { dcT = t; dcL = dienste(S); } return dcL; };
  // mittlere Zoomstufe: nur die Schilder, in Bildschirm-Pixeln (doppelt groß, damit man sie sieht und trifft)
  function drawOv(ctx, toScreen, cam, SCALE, sw, sh, dark, tk) {
    lastOv = performance.now(); const A = ART(), r = st(); if (!A || !r || (root.REGIE && root.REGIE.busy)) return; const q = 2;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    for (const d of r.list) { const [px, py, pz] = zielPos(d), [sx, sy] = toScreen(px, py, pz), X = (sx - cam.x) * SCALE, Y = (sy - cam.y) * SCALE; if (X < -40 || Y < -40 || X > sw + 40 || Y > sh + 40) continue;
      const w = wagen.find(x => x.id === d.id && x.phase !== 'heim'), ring = w ? (w.phase === 'arbeit' ? 'gruen' : 'blau') : wartetDienst(d) ? 'blau' : 'gelb', P = A.schild(w ? (w.phase === 'arbeit' ? 'schluessel' : 'wagen') : ring === 'blau' ? 'wagen' : SCH[d.k].pict, ring);
      ctx.drawImage(P, Math.round(X - 8 * q), Math.round(Y - 21 * q), 17 * q, 21 * q); }
    ctx.restore(); void dark; void tk;
  }

  // ---------- Tipp-Flächen + Info-Leiste (DOM) ----------
  let layer = null; const hits = {};
  function css() {
    if (typeof document === 'undefined' || document.getElementById('rp-css')) return; const s = document.createElement('style'); s.id = 'rp-css';
    s.textContent = 'body.krepon #klern{visibility:hidden}#rp-layer{position:fixed;left:0;top:0;width:0;height:0;z-index:5}.rp-h{position:fixed;border-radius:50%;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent}'
      + '#rp-card{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 84px);width:min(92vw,400px);max-height:70vh;overflow:auto;z-index:60;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px var(--woodD,#5a3010),inset 0 3px 0 var(--papL,#fff6dc),0 6px 0 2px rgba(45,22,6,.4),0 10px 22px rgba(30,15,5,.35);padding:8px 12px 10px;color:var(--ink,#4a2a12);font-family:Jx,Px,ui-monospace,monospace;font-size:19px;line-height:1.08;letter-spacing:.2px;box-sizing:border-box}'
      + '#rp-card .rp-t{display:flex;gap:8px;align-items:center}#rp-card .rp-t canvas{flex:none;width:34px;height:42px;image-rendering:pixelated}#rp-card h3{margin:0;font-size:23px;font-weight:400;line-height:1.08;color:var(--brass-hi,#7a4a10)}#rp-card .rp-sub{font-size:16px;opacity:.75}'
      + '#rp-card p{margin:5px 0 4px;font-size:18px;line-height:1.1}#rp-card .rp-st{font-size:17px;color:#2e5a7a;margin:2px 0 6px}#rp-card .rp-st.h{color:#3c6a2a}#rp-card .rp-bar{height:6px;border:2px solid #5a3010;border-radius:3px;background:#e8d6a8;margin:0 0 6px}#rp-card .rp-bar i{display:block;height:100%;background:#6ac05a}'
      + '#rp-card .rp-row{display:flex;gap:8px;justify-content:flex-end;align-items:center;flex-wrap:wrap}#rp-card .rp-miss{font-size:16px;color:var(--red,#c0392b);margin-right:auto}#rp-card button{min-height:48px;min-width:96px;font-family:inherit}#rp-card button:disabled{opacity:.5}'
      + '#rp-card .rp-ok{font-size:24px;text-align:center;color:#3c6a2a;padding:10px 0}@media (max-height:430px){#rp-card{bottom:calc(env(safe-area-inset-bottom) + 64px);font-size:17px}#rp-card p{font-size:16px}#rp-card button{min-height:44px}}';
    document.head.appendChild(s);
  }
  const ruhe = () => { const G = Gx(); if (typeof document === 'undefined') return !!(G && (G.ghost || G.tool)) || busy(); try { return !!(G.ghost || G.tool) || !!(root.ui && root.ui.open) || busy() || !!document.getElementById('sfb-panel') || document.body.classList.contains('mo-foto') || document.body.classList.contains('kregie'); } catch (e) { return false; } };
  function hitTick() {
    if (typeof document === 'undefined') return; requestAnimationFrame(hitTick); const G = Gx(), S = G && G.S, V = G && G.view, r = S && st(); if (!r || !V || !V.toScreen) return; css();
    if (!layer) { layer = document.createElement('div'); layer.id = 'rp-layer'; document.body.appendChild(layer); }
    const t = performance.now(), near = t - lastDraw < 400, ov = !near && t - lastOv < 400, act = (near || ov) && !ruhe(), sc = V.SCALE, alive = new Set();
    for (const d of r.list) {
      alive.add(d.id); let e = hits[d.id];
      if (!e) { e = hits[d.id] = document.createElement('div'); e.className = 'rp-h'; const id = d.id; e.addEventListener('pointerdown', ev => ev.stopPropagation()); e.onclick = ev => { ev.stopPropagation(); open(id); }; layer.appendChild(e); }
      const [px, py, pz] = zielPos(d), [sx, sy] = V.toScreen(px, py, pz), q = near ? sc : 2, X = (sx - V.cam.x) * sc, Y = (sy - V.cam.y) * sc - 10 * q, w = Math.max(CFG.hitMin, 17 * q), h = Math.max(CFG.hitMin, 21 * q);
      const vis = act && X + w / 2 > 0 && Y + h / 2 > 0 && X - w / 2 < innerWidth && Y - h / 2 < innerHeight;
      if (vis) { const L = Math.round(X - w / 2) + 'px', T = Math.round(Y - h / 2) + 'px'; if (e.style.left !== L) e.style.left = L; if (e.style.top !== T) e.style.top = T; e.style.width = Math.round(w) + 'px'; e.style.height = Math.round(h) + 'px'; }
      if ((e.style.display === 'none') === vis) e.style.display = vis ? '' : 'none';
    }
    for (const k in hits) if (!alive.has(+k)) { hits[k].remove(); delete hits[k]; }
  }
  let cardId = 0, cardT = 0, cardEl = null, doneT = 0;
  function place(c) {
    const r = c.getBoundingClientRect(); let top = innerHeight;
    for (const id of ['dock', 'bBuild', 'bMenu', 'bMoney', 'bGoals', 'ktone']) { const e = document.getElementById(id); if (!e) continue; const d = e.getBoundingClientRect(); if (!d.width || !d.height) continue; if (d.right > r.left && d.left < r.right) top = Math.min(top, d.top); }
    const hud = document.getElementById('hud') || document.getElementById('top'), hb = hud ? hud.getBoundingClientRect().bottom : 60;
    let bottom = Math.max(10, innerHeight - top + 8); if (innerHeight - bottom - r.height < hb + 4) { bottom = Math.max(10, innerHeight - r.height - hb - 4); c.style.maxHeight = Math.max(160, innerHeight - hb - 16) + 'px'; }
    c.style.bottom = bottom + 'px';
  }
  function close() { cardId = 0; if (cardEl) { cardEl.remove(); cardEl = null; } try { document.body.classList.remove('krepon'); } catch (e) { /* egal */ } }   // REP: Lern-Tipp wieder zeigen
  function open(id) {
    if (typeof document === 'undefined') return false; const I = info(id); if (!I || ruhe()) return false; css();
    try { root.document.getElementById('bs-card') && root.BESONDER && root.BESONDER.close && root.BESONDER.close(); } catch (e) { /* egal */ }
    try { const tw = root.document.getElementById('tippwahl'); if (tw) tw.remove(); } catch (e) { /* egal */ }   // REP: Tipp-Auswahl („Was meinst du?“) zu – nie zwei Fenster gleichzeitig
    cardId = id; doneT = 0; try { document.body.classList.add('krepon'); } catch (e) { /* egal */ } render(true); try { root.SND && root.SND.play('klick'); } catch (e) { /* egal */ } return true;
  }
  function render(first) {
    const I = info(cardId), S = Gx().S; if (!I) { close(); return; }
    let c = cardEl; if (!c) { c = cardEl = document.createElement('div'); c.id = 'rp-card'; c.addEventListener('pointerdown', e => e.stopPropagation()); document.body.appendChild(c); }
    const sig = [I.ring, tx(I.zeile), I.kann, S.gold >= I.preis, Math.round(I.prog * 20)].join('|'); if (!first && c._sig === sig) return; c._sig = sig;
    const fehlt = I.kann && S.gold < I.preis ? Math.ceil(I.preis - S.gold) : 0;
    c.innerHTML = '<div class="rp-t"><span class="rp-ic"></span><div><h3>' + esc(tx(I.titel)) + '</h3>' + (I.wo ? '<div class="rp-sub">' + esc(I.wo) + '</div>' : '') + '</div></div><p>' + esc(tx(I.warum)) + '</p>'
      + '<div class="rp-st' + (I.kann ? ' h' : '') + '">' + esc(tx(I.zeile)) + '</div>' + (I.prog > 0 ? '<div class="rp-bar"><i style="width:' + Math.round(I.prog * 100) + '%"></i></div>' : '')
      + '<div class="rp-row">' + (fehlt ? '<span class="rp-miss">' + esc(tx(tl(K.UI.fehlt, { g: fehlt }))) + '</span>' : '') + '<button class="ghost rp-n">' + esc(tx(K.UI.zu)) + '</button>' + (I.kann ? '<button class="pri rp-y"' + (fehlt ? ' disabled' : '') + '>' + esc(tx(tl(K.UI.richten, { g: I.preis }))) + '</button>' : '') + '</div>';
    try { const A = ART(); if (A) { const ic = c.querySelector('.rp-ic'), cv = document.createElement('canvas'), src = A.schild(I.pict, I.ring); cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); ic.replaceWith(cv); } } catch (e) { /* egal */ }
    c.querySelector('.rp-n').onclick = close;
    const y = c.querySelector('.rp-y'); if (y) y.onclick = () => { const r = richten(cardId); if (r.ok) { c.innerHTML = '<div class="rp-ok">' + esc(tx(K.UI.erledigt)) + ' ' + esc(pn(tx(K.UI.danke))) + '</div>'; c._sig = 'ok'; doneT = performance.now(); place(c); } else render(true); };
    place(c);
  }
  function cardTick() {
    if (typeof document === 'undefined') return; setTimeout(cardTick, 400); if (!cardEl) return;
    if (doneT) { if (performance.now() - doneT > CFG.zeigeMin * 1000) close(); return; }
    const G = Gx(); if (G.ghost || G.tool || busy()) { close(); return; } render(false); place(cardEl);
  }

  // ---------- Ziele-Fenster: bei Reparatur-Aufträgen „Hinspringen →“ statt „Laterne bauen“ (Hülle um ui.goals wie ui.js selbst) ----------
  const L2 = (de, e) => ({ de, en: e });
  function hin(id) { const d = st() && st().list.find(x => x.id === id); if (!d) return; const [px, py] = zielPos(d); try { const f = Gx().focus || (SIMx() && SIMx().focus); if (f) f.call(Gx().focus ? Gx() : SIMx(), px, py - 10); } catch (e) { /* egal */ } setTimeout(() => open(id), 450); }
  function knoepfe() {
    const sh = document.getElementById('sheet'), S = Gx().S, r = st(); if (!sh || !S || !S.brett || !r) return; const raw = S.brett.open || [];
    sh.querySelectorAll('.kg-act.brett').forEach((el, i) => {
      const a = raw[i]; if (!a || !a.ids || !K.BRETT[a.type]) return;
      for (const row of el.querySelectorAll('.kgo-r')) { const em = row.querySelector('em'); if (em) el.appendChild(em); row.remove(); }   // alter Knopf („Laterne bauen“) passt nicht mehr
      const d = r.list.find(x => a.ids.includes(x.id)); if (!d) return;
      const row = document.createElement('div'); row.className = 'kgo-r'; const b = document.createElement('button'); b.className = 'kgo'; b.type = 'button'; b.innerHTML = esc(tx(L2('Hinspringen', 'Go there'))) + ' <i>→</i>';
      b.onclick = ev => { ev.stopPropagation(); try { root.ui.close(); } catch (e) { /* egal */ } hin(d.id); }; row.appendChild(b);
      const em = [...el.children].find(c => c.tagName === 'EM'); el.insertBefore(row, em || null); if (em) row.appendChild(em);
    });
  }
  function goalsHook() { const u = root.ui; if (!u || typeof u.goals !== 'function') return false; if (u.goals._rep) return true; const og = u.goals, w = function () { const res = og.apply(this, arguments); try { knoepfe(); } catch (e) { /* egal */ } return res; }; for (const k of Object.keys(og)) w[k] = og[k]; w._rep = 1; u.goals = w; return true; }

  // ---------- Start ----------
  function i18n() { const I = root.I18N; if (!I) return false; for (const l of ['de', 'en']) { if (!I[l]) continue; for (const k in K.I18N[l]) if (I[l][k] == null) I[l][k] = K.I18N[l][k]; } return true; }
  let started = false;
  function init() {
    const G = Gx(); if (!G || !G.on || !G.S) return false; if (started) return true; started = true;
    migrate(G.S); changed(); i18n(); G.on('event', e => { try { onEvent(e); } catch (er) { /* egal */ } });
    { let n = 0; const iv = setInterval(() => { const a = brettHook(), b = typeof document === 'undefined' || goalsHook(); if ((a && b) || ++n > 80) clearInterval(iv); }, 500); }
    if (typeof document !== 'undefined') { requestAnimationFrame(hitTick); setTimeout(cardTick, 400); try { document.getElementById('game') && document.getElementById('game').addEventListener('pointerdown', () => { if (cardEl && !doneT) close(); }); } catch (e) { /* egal */ } }
    return true;
  }
  // neuer Spielstand / Laden (sim.js boot ersetzt G.S): Caches neu, Wagen weg
  let lastS = null;
  function watch() { const G = Gx(); if (!G || !G.S) return; if (G.S !== lastS) { lastS = G.S; wagen = []; fx = []; regenW = null; migrate(G.S); k1dunkel(G.S); changed(); close(); } }
  if (typeof window !== 'undefined' && typeof document !== 'undefined') { const iv = setInterval(() => { if (init()) { watch(); } }, 400); void iv; }

  root.REPARATUR = {
    V, CFG, K, migrate, make, ereignis, richten, info, at, open, close, step(dt) { watch(); step(dt); }, tag, tagPipe, brettHook, changed, dienste: () => dienste(Gx().S), vorhanden: () => vorhanden(Gx().S),
    draw, drawOv, figuren, boden, wagenZ, lichter, artOk, bauhofFrei, handOffen, hin, bereit, blitz() { if (!ruhe()) { blitzAt = nowMs(); return true; } return false; },   /* 33-KRAFT */
    dunkel: b => !!(b && dark.has(b.id)), get fxQuellen() { return fxQ; }, get weg() { return weg; }, get wagen() { return wagen; }, get list() { const r = st(); return r ? r.list.slice() : []; }, get ver() { return ver; },
    // Baumenü-Haken (sim.js): Gebäude erst eintragen, wenn die Grafik da ist – sonst Fels-Ersatzbild
    gebaeude(id) { return id === 'bauhof' ? artOk(CFG.bauhofArt) : id === 'handwerk' ? artOk(CFG.handwerkArt) : false; },
    _reset() { wagen = []; fx = []; regenW = null; taktT = 0; blitzAt = -1e9; lastS = null; started = false; dcT = 0; },   // nur Tests
    _onEvent: onEvent, _gt: gt, _graf: () => [...gwNow].map(q => [q[0], q[1].f, Math.round(q[1].X), Math.round(q[1].Y)]),
  };
})(typeof window !== 'undefined' ? window : globalThis);
