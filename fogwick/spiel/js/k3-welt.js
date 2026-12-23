// k3-welt.js – Kapitel 3: Ostband der Karte (Spalten 79–95) und die festen Orte.   // K3-P2
// Nur Daten und Platz. Bilder zeichnet art-k3.js (P3): solange ein Bild fehlt, bleibt der Ort unsichtbar (leere Sperr-Kachel bs_x) und ist nicht antippbar.
// Regeln:
//  - Orte im Ostband (liegt bei allen Ständen im Nebel) halten ihren Platz von Anfang an frei.
//  - Orte in der alten Stadt / am See (kreuzung, linde, hotel) sperren erst, wenn ihr Bild da ist – vorher gibt es nur die Koordinate.
//  - Platz bei Altständen verbaut → nächster freier Platz (wie BESONDER), sonst pos = null (P5: Brief + Stern zum Selbst-Setzen).
// Speicher: S.flags.k3orte = { id: { x, y } } (einmal gesetzt, bleibt). Objekt-Nummern 91000 + k·20 (Orte), 92000 + i (Gleis), 31000 + i (feste Büsche).
// API: siehe VERTRAG-K3-ORTE.md
(() => {
  'use strict';
  const OST0 = 79, GLEIS_X = 93;
  const S = () => window.SIM && SIM.S;
  const hat = k => !!(window.WART && WART.has && WART.has(k));
  // Fluss im Ostband: von der Flussaue (y 22) nach Osten, dann nach Süden, unter dem Viadukt hinaus
  const wasser = (x, y) => (y === 22 && x >= OST0 && x <= 85) || (x === 85 && y >= 22 && y <= 39) || (y === 39 && x >= 85);
  const ter = (x, y) => x >= OST0 && wasser(x, y) ? 2 : null;
  // id, Gebiet (null = alte Stadt), Wunschplatz, Größe, Bild-Kennung für P3, Maske (L Land, W Wasser)
  const O = (id, area, at, w, h, kind, x) => Object.assign({ id, area, at, w, h, kind }, x || {});
  const ORTE = [
    O('werktor', 'werk', [85, 14], 3, 1, 'k3_werktor', { ost: 1 }),          // Tor mit Kette, direkt an der Hauptstraße (y 15)
    O('pfoertner', 'werk', [88, 13], 2, 2, 'k3_pfoertner', { ost: 1 }),      // Pförtnerhaus mit Stempeluhr, rechts neben dem Tor
    O('werk', 'werk', [83, 9], 6, 4, 'k3_werkplatz', { ost: 1, platz: 1 }),  // Bauplatz der Hollow Works (P5 setzt das Gebäude, K3WELT.gib('werk'))
    O('meilenstein', 'trasse1', [92, 23], 1, 1, 'k3_meilenstein', { ost: 1 }),
    O('viadukt', 'trasse2', [GLEIS_X, 38], 1, 3, 'k3_viadukt', { ost: 1, mask: ['L', 'W', 'L'] }),
    O('kreuzung', null, [23, 16], 1, 1, 'k3_wegweiser', { rad: 10, ecke: 1 }),   // Wegweiser an der Kreuzung Hauptstraße / Landstraße (22,15), Südost-Ecke   // TEST27: eigenes Feld am Straßenrand, kein Gebäude daneben
    O('linde', null, null, 1, 1, 'k3_linde', { rad: 4, bei: 'bahnsteig' }),   // Wilmas Linde: neben dem Bahnsteig (sonst Bushaltestelle)
    O('hotel', 'see', [31, 31], 4, 3, 'k3_hotelruine', { rad: 12, platz: 1 }),   // The Fogwick Grand: Ruine am Nordufer des Sees, Grundstück in Endgröße
  ];
  const BY = {}; ORTE.forEach((o, k) => { BY[o.id] = o; o.k = k; });
  // altes Gleis: Spalte 93 vom Flussufer (Meilenstein Null) bis zum Südrand (ohne Viadukt)
  const GLEIS = []; for (let y = 23; y <= 54; y++) if (y < 38 || y > 40) GLEIS.push([GLEIS_X, y]);
  const GSET = new Set(GLEIS.map(g => g[1] * 4096 + g[0]));
  // feste, fällbare Büsche für die Fund-Auslöser (P1/P6): stabile Nummern 31000 + i
  const BUSCH = [
    ['werk', 81, 17], ['werk', 84, 18], ['werk', 88, 17], ['werk', 91, 19],
    ['trasse1', 88, 25], ['trasse1', 90, 28], ['trasse1', 91, 31],
    ['trasse2', 87, 35], ['trasse2', 89, 36], ['trasse2', 91, 37], ['trasse2', 90, 42], ['trasse2', 88, 43],
  ].map((b, i) => ({ area: b[0], x: b[1], y: b[2], n: 31000 + i }));
  const BSET = new Set(BUSCH.map(b => b.y * 4096 + b.x));

  let GRID = null, GW = 96, GH = 56, POS = {};
  const store = () => { const s = S(); if (!s) return {}; s.flags = s.flags || {}; s.flags.k3orte = s.flags.k3orte || {}; return s.flags.k3orte; };
  const k3an = () => { const s = S(); return !!s && (+((s.flags || {}).kapitel) || 1) >= 3; };   // TEST27: Kapitel 3 hat begonnen (k3begin)
  const aktiv = o => !!o.ost || (hat(o.kind) && k3an());   // TEST27: Orte in der alten Stadt erst ab Kapitel 3 (vorher nur die Koordinate)
  const kindOf = o => hat(o.kind) && k3an() ? o.kind : 'bs_x';   // TEST27: Ostband hält den Platz frei, zeigt aber vor Kapitel 3 nichts
  // Flächen (Felder, Parks …) alter Stände: Lauflängen-Text S.flR, Breite 80 oder 96
  function flSet(s, MW) {
    const set = new Set(); if (!s.flR) return set; let p = 0; const run = [];
    for (const t of String(s.flR).split(',')) { if (!t) continue; const k = t.indexOf(':'), v = parseInt(k < 0 ? t : t.slice(0, k), 36), c = k < 0 ? 1 : parseInt(t.slice(k + 1), 36); if (!(c > 0)) return set; if (v) run.push([p, c]); p += c; }
    const w = p === 80 * 56 ? 80 : MW; for (const [a, c] of run) for (let i = a; i < a + c; i++) set.add(((i / w) | 0) * 4096 + i % w); return set;
  }
  // läuft in SIM.genMap über GEBIET.gen (vor BESONDER.gen): Büsche, Gleis, Orte
  let LAST_TER = null;   // TEST27: für start()
  function gen(objs, startTer, cut, live) {
    const s = S(); if (!s) return; LAST_TER = startTer; if (!live) STARTED = k3an(); const MW = GW = SIM.MW, MH = GH = SIM.MH, st = store(); GRID = new Uint8Array(MW * MH); POS = {};
    if (MW <= OST0 + 1) return;
    const T = live && SIM.terrain && SIM.terrain.length === MW * MH ? (x, y) => SIM.terrain[y * MW + x] : (() => { const t = s.ter; if (t && t.length === MW * MH) return (x, y) => t.charCodeAt(y * MW + x) - 48;
      if (t && t.length === 80 * 56) return (x, y) => x < 79 ? t.charCodeAt(y * 80 + x) - 48 : startTer(x, y); return startTer; })();
    const used = new Uint8Array(MW * MH), fl = flSet(s, MW);
    for (const b of s.b || []) { try { const d = SIM.DB(b); if (!d) continue; for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) { const X = b.x + i, Y = b.y + j; if (X >= 0 && Y >= 0 && X < MW && Y < MH) used[Y * MW + X] = 1; } if (!d.decor && !d.flat) { const dr = SIM.doorOf(b); if (dr && dr[0] >= 0 && dr[1] >= 0 && dr[0] < MW && dr[1] < MH) used[dr[1] * MW + dr[0]] = 1; } } catch (e) { /* egal */ } }
    const bsAlt = (() => { const o = {}, b = (s.flags && s.flags.besonder) || {}; if (window.BESONDER) for (const sp of BESONDER.LIST) { const r = b[sp.id] || { x: sp.at[0], y: sp.at[1] }; if (r.x != null) for (let j = -1; j <= sp.h; j++) for (let i = -1; i <= sp.w; i++) o[(r.y + j) * 4096 + r.x + i] = 1; } return (x, y) => !!o[y * 4096 + x]; })();
    let streng = 0;   // TEST27
    const fits = (o, x, y) => {
      for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) { const X = x + i, Y = y + j; if (X < 1 || Y < 1 || X >= MW - 1 || Y >= MH - 1 || used[Y * MW + X] || GRID[Y * MW + X] || fl.has(Y * 4096 + X) || bsAlt(X, Y)) return false;
        if (o.area) { const a = window.GEBIET && GEBIET.areaAt(X, Y); if (!a || a.id !== o.area) return false; }
        const want = o.mask ? o.mask[j][i] : 'L', t = T(X, Y); if (want === 'W' ? t !== 2 : t !== 0) return false;
        if (window.ORTSSCHILD && ORTSSCHILD.belegt && ORTSSCHILD.belegt(X - 1, Y - 1, 3, 3)) return false;   // TEST27: nicht auf/an das Ortsschild
        if (live && window.FLAECHE && FLAECHE.at && FLAECHE.at(X, Y)) return false; }   // TEST27: gemalte Flächen (laufendes Spiel)
      if (o.ecke) { let rd = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = T(x + dx, y + dy); if (t >= 3 && t <= 7) rd = true; } if (!rd) return false;
        if (streng) { let kr = false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (T(x + i, y + j) === 5) kr = true; if (!kr) return false; }   // erste Durchgänge: direkt an einer Kreuzung
        for (const [i, j] of [[1, 0], [0, 1], [1, 1], [2, 0], [0, 2], [2, 1], [1, 2], [2, 2]]) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < MW && Y < MH && used[Y * MW + X]) return false; }   // dann: kein Gebäude davor (würde den Wegweiser verdecken)
        if (streng > 1) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < MW && Y < MH && used[Y * MW + X]) return false; }   // zuerst: gar kein Gebäude daneben   // TEST27: Wegweiser steht am Straßenrand …
        for (const [i, j] of [[-1, 0], [0, -1], [-1, -1]]) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < MW && Y < MH && used[Y * MW + X]) return false; } }   // … und nie direkt vor einem Gebäude (Bild deckt sonst die Fassade zu)
      return true; };
    const wunsch = o => { if (o.at) return o.at; const bs = (s.b || []).find(b => b.t === 'bushalt'), list = (s.b || []).filter(b => b.t === o.bei).sort((a, b) => bs ? (Math.abs(a.x - bs.x) + Math.abs(a.y - bs.y)) - (Math.abs(b.x - bs.x) + Math.abs(b.y - bs.y)) : 0), b = list[0] || bs; return b ? [b.x - 1, b.y] : [21, 20]; };   // neues Spiel: links neben der Start-Bushaltestelle
    // 1) Gleis (nur Ostband): hält die Spalte frei
    GLEIS.forEach(([x, y], i) => { GRID[y * MW + x] = 200; objs.push({ kind: hat('k3_gleis') && k3an() ? 'k3_gleis' : 'bs_x', x, y, v: y & 3, block: true, n: 92000 + i, bs: 'k3_gleis', fill: 1 }); });
    // 2) Orte
    ORTE.forEach((o, k) => {
      const w = wunsch(o), r = st[o.id]; let pos = r && r.x != null && !r.frei ? [r.x, r.y] : null;
      if (r && r.frei) { POS[o.id] = { x: r.x, y: r.y, frei: 1 }; return; }   // Platz an ein Gebäude abgegeben (gib)
      if (pos && !o.ost && !fits(o, pos[0], pos[1])) pos = null;   // TEST27: gemerkter Platz in der alten Stadt passt nicht mehr (Gebäude daneben, Straße …) → neu suchen
      for (const st1 of o.ecke ? [2, 1, 0] : [0]) if (!pos && w) { streng = st1; const R = o.rad != null ? o.rad : 3; for (let rad = 0; rad <= R && !pos; rad++) for (let dy = -rad; dy <= rad && !pos; dy++) for (let dx = -rad; dx <= rad; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== rad) continue; if (fits(o, w[0] + dx, w[1] + dy)) { pos = [w[0] + dx, w[1] + dy]; break; } } }
      streng = 0;
      if (!pos) return;   // kein Platz: POS bleibt leer → pos(id) = null
      if (!aktiv(o)) { POS[o.id] = { x: pos[0], y: pos[1], vor: 1 }; return; }   // Bild fehlt: nur die Koordinate, nichts gesperrt, nichts gespeichert
      st[o.id] = { x: pos[0], y: pos[1] }; POS[o.id] = { x: pos[0], y: pos[1] }; const [x, y] = pos;
      for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) GRID[(y + j) * MW + x + i] = k + 1;
      for (let q = objs.length - 1; q >= 0; q--) { const ob = objs[q]; if (!ob.bs && ob.x >= x - 1 && ob.x <= x + o.w && ob.y >= y - 1 && ob.y <= y + o.h) objs.splice(q, 1); }   // Natur rundherum weg (ohne S.cut)
      objs.push({ kind: kindOf(o), x, y, v: 0, block: true, n: 91000 + k * 20, bs: 'k3_' + o.id });
      for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) if (i || j) objs.push({ kind: 'bs_x', x: x + i, y: y + j, v: 0, block: true, n: 91000 + k * 20 + j * o.w + i, bs: 'k3_' + o.id, fill: 1 });
    });
    // 3) feste Büsche (nach den Orten, damit keiner weggeräumt wird)
    const bk = hat('k3_brombeer') && k3an() ? 'k3_brombeer' : 'bush';   // TEST27: vor Kapitel 3 normale Büsche
    for (const b of BUSCH) if (!(cut && cut[b.n]) && !GRID[b.y * MW + b.x]) objs.push({ kind: bk, x: b.x, y: b.y, v: b.n & 3, block: true, n: b.n });
  }
  const inMap = (x, y) => !!GRID && x >= 0 && y >= 0 && x < GW && y < GH;
  const blocks = (x, y) => inMap(x, y) && GRID[y * GW + x] > 0;
  const besitzt = o => !o.area || !!(window.GEBIET && GEBIET.has(o.area));
  // antippbar: Bild da, Gebiet gekauft, kein reiner Bauplatz
  const tappbar = o => !!o && k3an() && hat(o.kind) && besitzt(o) && !!POS[o.id] && !POS[o.id].vor && !POS[o.id].frei;
  function at(x, y) { if (!blocks(x, y)) return null; const o = ORTE[GRID[y * GW + x] - 1]; return tappbar(o) ? 'k3_' + o.id : null; }
  const HOOK = {};
  function tap(id) { id = String(id).replace(/^k3_/, ''); const o = BY[id]; if (!o) return false; try { if (HOOK[id]) HOOK[id](o); } catch (e) { console.warn('k3ort', e); } try { window.G && G.emit && G.emit('event', { type: 'k3ort', id }); } catch (e) { /* egal */ } return true; }
  // Mitte des Orts in Welt-Punkten [px, py] (wie spurPos in story-k2.js) oder null
  function pos(id) { const o = BY[id], p = POS[id]; if (!o || !p) return null; return [(p.x + o.w / 2) * 16, (p.y + o.h / 2) * 16]; }
  function feld(id) { const o = BY[id], p = POS[id]; if (!o || !p) return null; return { x: p.x, y: p.y, w: o.w, h: o.h, vor: !!p.vor, frei: !!p.frei }; }
  const cen = b => { if (!b) return null; const d = SIM.DB(b); return [(b.x + d.w / 2) * 16, (b.y + d.h / 2) * 16]; };
  const bT = t => { const s = S(); return s && (s.b || []).find(b => b.t === t); };
  // Spur-Orte für die Fall-Tafel (sp.at): werktor, stempeluhr, kreuzung, motel, post, hotel (+ linde, viadukt, meilenstein, werk)
  function spurPos(a) {
    if (a === 'werktor') return pos('werktor');
    if (a === 'stempeluhr') return pos('pfoertner');
    if (a === 'kreuzung') return pos('kreuzung') || [22 * 16 + 8, 15 * 16 + 8];
    if (a === 'motel') return cen(bT('motel'));
    if (a === 'post') return cen(bT('post')) || cen(bT('rathaus'));
    if (a === 'hotel') return cen(bT('hotel')) || cen(bT('hotelruine')) || pos('hotel');
    return BY[a] ? pos(a) : null;
  }
  // Bauplatz an ein Gebäude abgeben (P5: Hotel, Werk): Sperre weg, Platz bleibt gemerkt. Gibt { x, y, w, h } zurück.
  function gib(id) {
    const o = BY[id], p = POS[id]; if (!o || !p) return null; const out = { x: p.x, y: p.y, w: o.w, h: o.h }; if (p.vor || p.frei) return out;
    for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) GRID[(p.y + j) * GW + p.x + i] = 0;
    store()[id] = { x: p.x, y: p.y, frei: 1 }; p.frei = 1;
    try { const L = SIM.objs; for (let q = L.length - 1; q >= 0; q--) if (L[q].bs === 'k3_' + id) L.splice(q, 1); SIM.k3Neu && SIM.k3Neu(); } catch (e) { console.warn('k3 gib', e); }
    return out;
  }
  // TEST27: Kapitel 3 beginnt im laufenden Spiel → Orte/Gleis/Büsche neu setzen und nur diese Stellen nachbacken
  let STARTED = false;
  function start() {
    if (STARTED || !k3an() || !LAST_TER || !window.SIM || !SIM.objs) return false; STARTED = true; const s = S();
    try {
      const L = SIM.objs, vor = new Set(L), weg = [];
      for (let q = L.length - 1; q >= 0; q--) { const o = L[q]; if ((o.n >= 91000 && o.n < 91200) || (o.n >= 92000 && o.n < 93000) || BN.has(o.n)) { weg.push(o); L.splice(q, 1); } }
      gen(L, LAST_TER, s.cut || {}, true);
      const nach = new Set(L); for (const o of vor) if (!nach.has(o) && !weg.includes(o)) weg.push(o);
      SIM.k3Neu && SIM.k3Neu();
      if (window.VIEW && VIEW.changed) { for (const o of weg) { if (!o.bs) o.bs = 'k3_weg'; VIEW.changed('o', o); }   /* bs: kein Fundstück-Auslöser (Natur nur weggeräumt) */ for (const o of L) if (!vor.has(o)) VIEW.changed('o', o); }
    } catch (e) { console.warn('k3welt start', e); }
    return true;
  }
  const BN = new Set(BUSCH.map(b => b.n));
  (function wach() { try { if (window.SIM && SIM.S && k3an()) { if (!STARTED && LAST_TER) start(); } else STARTED = false; } catch (e) { /* egal */ } setTimeout(wach, 1000); })();   // Sicherheitsnetz (Dev-Sprung, fremder Stand)
  window.K3WELT = {
    start, OST0, GLEIS_X, ORTE, GLEIS, BUSCH, ter, gen, blocks, at, tap, pos, feld, spurPos, gib, HOOK,
    reserviert: (x, y) => GSET.has(y * 4096 + x) || BSET.has(y * 4096 + x),
    blocksRect(x, y, w, h, door) { if (!GRID) return false; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (blocks(x + i, y + j)) return true; return !!(door && blocks(door[0], door[1])); },
    tappbar: () => ORTE.filter(tappbar).map(o => 'k3_' + o.id),
    sichtbar: id => !!BY[id] && k3an() && hat(BY[id].kind) && !!POS[id] && !POS[id].vor && !POS[id].frei,
  };
})();
