// Fogwick 1985 – Wegzeit-System (WEG)  · Konzept Punkte 20/30/37/40
// Wegzeit-Raster über Straßen + Fußwege (Dial-Dijkstra, ganzzahlige Zehntel-Minuten), Gehen/Auto/Stadtbus,
// Cache mit Invalidierung bei Bauänderung, Angebote je Haus, Jobwahl nach Wegzeit + Lohn + Interesse, UI-Hinweise.
// Eigenständig: läuft im Browser (window.WEG) und in Node (module.exports). Daten kommen über einen Adapter (WEG.attach).
(function (root) {
  'use strict';
  // ---------- Einstellungen (Spielminuten je Feld; Anzeige-Maßstab, nicht Echtzeit) ----------
  const CFG = {
    walk: { 4: 0.4, 5: 0.4, 3: 0.5, 1: 0.45, 0: 1.2 },      // TER: STREET 4, CROSS 5, DIRT 3, COBBLE 1, GRASS 0 (Wasser 2 = gesperrt)
    car: { 4: 0.1, 5: 0.1, 3: 0.2, 1: 0.3, 0: 1.2 },        // Auto: Straße schnell, abseits zu Fuß
    carStart: 2,          // Einsteigen/Parken (Min.)
    busWait: 4,           // Ø Warten an der Haltestelle
    busDwell: 0.5,        // je Zwischenhalt
    busF: 1.3,            // Bus langsamer als Auto (Halte, Umwege)
    near: 8, ok: 15,      // Stufen: ≤8 nah, ≤15 ok, darüber „weit“ (Hinweis „zu weit“)
    wTau: 12, wMin: 0.15, // Gewicht = wMin + (1-wMin)·e^(-min/wTau): sinkt, verschwindet nie
    penA: 0.08, penB: 0.5, penFree: 15, // Job-Strafe = min·penA + max(0,min-penFree)·penB
    maxJob: 60,           // über 60 Min. (ohne Auto/Bus) wird kein Job angenommen (Hauptfiguren ausgenommen)
    betterGap: 1,         // hire(): besserer freier Job muss so viel mehr Punkte haben
    switchGap: 2,         // Jobwechsel am Tagesanfang: Mindest-Vorsprung
    maxFields: 1500,      // Speicher-Deckel (~9,5 KB je Feld bei 80×56)
    covCell: 0.2,
    ersatzF: 1.2,         // WEG2: alte Stände, kein Weg → Luftlinie (Felder) × 1,2 Min.         // Dienste: Reichweite cover (Felder) → Minuten = cover·covCell + carStart
  };
  const INF = 65535, U = 20;   // Feldwerte in 1/20 Min.: Kante u→v = (Kosten u + Kosten v)/2 → Wege symmetrisch (A→B = B→A)
  let A = null;                         // Adapter
  let ver = null, MW = 0, MH = 0, N = 0, PW = 0;   // intern: Raster mit gesperrtem Rand (PW = MW+2) → keine Grenz-Prüfungen
  let costW = null, costC = null;       // Kosten je Feld (Zehntel-Min.), 0 = gesperrt
  const fields = new Map();             // key (cell*2+mode) → Uint16Array
  let offC = null, offK = null;         // Angebote je Haus (Cache)
  let busC = null;                      // Bus-Ride-Matrix
  let accC = new Map();                 // Zugangsfeld je Gebäude (Tür; ist sie zugebaut/im Wasser → nächstes freies Feld am Gebäuderand)
  const stats = { rebuild: 0, fields: 0 };

  // ---------- Adapter ----------
  // Pflicht: MW, MH, terrain() → Uint8Array, occ() → Int32Array, version() → String, buildings() → Array,
  //          def(b) → Gebäude-Daten, door(b) → [x,y]. Optional: unlocked(x,y), people(), bOf(id), busStops() → [[x,y]…],
  //          arch(p) → {jobs:[]}, family(p) → 'Moss', lang() → 'de'|'en', isOffer(b,d) → kind|null, wage(b,d) → 0…3
  function attach(ad) { A = ad; ver = null; return api; }

  function check() {
    const v = A.version() + (root && root.WINTERD ? root.WINTERD.sig() : '');   /* 32-WINTER: ungeräumte Straßen ändern die Wegzeit */
    if (v === ver && costW) return;
    ver = v; rebuild();
  }
  function rebuild() {
    MW = A.MW; MH = A.MH; PW = MW + 2; N = PW * (MH + 2);
    const ter = A.terrain(), occ = A.occ(), unl = A.unlocked;
    if (!costW || costW.length !== N) { costW = new Uint8Array(N); costC = new Uint8Array(N); }
    const cw = [], cc = [];
    for (let k = 0; k < 8; k++) { cw[k] = Math.round((CFG.walk[k] || 1.2) * 10); cc[k] = Math.round((CFG.car[k] || 1.2) * 10); }
    costW.fill(0); costC.fill(0); const WD = root && root.WINTERD && root.WINTERD.slow ? root.WINTERD : null;   /* 32-WINTER */
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const i = y * MW + x, q = (y + 1) * PW + x + 1, tt = ter[i];
      if (tt === 2 || occ[i] !== 0) continue;
      const road = tt === 4 || tt === 5 || tt === 3;
      if (!road && unl && !unl(x, y)) continue;
      costW[q] = cw[tt] || 12; costC[q] = cc[tt] || 12;
      if (WD) { const f = WD.slow(x, y); if (f) { costW[q] = Math.min(31, Math.round(costW[q] * f[0])); costC[q] = Math.min(31, Math.max(costC[q] + 1, Math.round(costC[q] * f[1]))); } }   /* 32-WINTER: Schnee auf der Straße = langsamer */
    }
    fields.clear(); offC = new Map(); offK = null; busC = null; accC = new Map(); stats.rebuild++;
  }

  // ---------- Dial-Dijkstra (Kantenkosten 1..63 → Ring-Eimer) ----------
  const B = 64; let bHead = null, nxt = null, nod = null;
  function flood(src, cost, out) {
    if (!bHead) bHead = new Int32Array(B);
    if (!nxt || nxt.length < N * 4 + 16) { nxt = new Int32Array(N * 4 + 16); nod = new Int32Array(N * 4 + 16); }
    out.fill(INF); bHead.fill(-1);
    let pool = 0, cnt = 1, cur = 0;
    out[src] = 0; nod[0] = src; nxt[0] = -1; bHead[0] = 0; pool = 1;
    const W = PW;
    while (cnt > 0) {
      const bi = cur & (B - 1);
      let e = bHead[bi]; bHead[bi] = -1;
      while (e !== -1) {
        const n = nod[e], ne = nxt[e]; cnt--; e = ne;
        if (out[n] !== cur) continue;
        const cn = cost[n];
        // 4 Nachbarn (Rand ist gesperrt → keine Grenz-Prüfung)
        { const k = n + 1, c = cost[k]; if (c) { const d = cur + cn + c; if (d < out[k]) { out[k] = d; const s = d & (B - 1); nod[pool] = k; nxt[pool] = bHead[s]; bHead[s] = pool++; cnt++; } } }
        { const k = n - 1, c = cost[k]; if (c) { const d = cur + cn + c; if (d < out[k]) { out[k] = d; const s = d & (B - 1); nod[pool] = k; nxt[pool] = bHead[s]; bHead[s] = pool++; cnt++; } } }
        { const k = n + W, c = cost[k]; if (c) { const d = cur + cn + c; if (d < out[k]) { out[k] = d; const s = d & (B - 1); nod[pool] = k; nxt[pool] = bHead[s]; bHead[s] = pool++; cnt++; } } }
        { const k = n - W, c = cost[k]; if (c) { const d = cur + cn + c; if (d < out[k]) { out[k] = d; const s = d & (B - 1); nod[pool] = k; nxt[pool] = bHead[s]; bHead[s] = pool++; cnt++; } } }
      }
      cur++;
      if (cur > INF - 70) break;
    }
    stats.fields++;
    return out;
  }
  // Pool 4·N+16 reicht immer: jede Kante wird höchstens einmal entspannt (Knoten werden nur einmal abgearbeitet)

  function field(cell, mode) {   // mode 0 = Gehen, 1 = Auto
    const key = cell * 2 + mode; let f = fields.get(key);
    if (!f) { if (fields.size >= CFG.maxFields) fields.clear(); f = flood(cell, mode ? costC : costW, new Uint16Array(N)); fields.set(key, f); }
    return f;
  }
  // Wegzeit a↔b: vorhandenes Feld von a oder b nutzen, sonst Feld bei b anlegen (b = Angebot/Ziel, wird öfter wiederverwendet)
  function get(a, b, mode) { let f = fields.get(a * 2 + mode); if (f) return at(f, b); return at(field(b, mode), a); }
  const cellOf = xy => (clampC(xy[1]) + 1) * PW + clampX(xy[0]) + 1;
  const clampX = x => x < 0 ? 0 : x >= MW ? MW - 1 : x, clampC = y => y < 0 ? 0 : y >= MH ? MH - 1 : y;
  // PRUEFUNG: Zugang eines Gebäudes. Tür frei → Türfeld. Sonst das freie Feld am Gebäuderand, das der Tür am nächsten liegt (dichte Bebauung, Ufer).
  function bCell(b) {
    let c = accC.get(b); if (c !== undefined) return c;
    const dr = A.door(b); c = cellOf(dr);
    if (!costW[c]) {
      const d = A.def(b), w = (d && d.w) || 1, h = (d && d.h) || 1; let best = -1, bd = 1e9;
      for (let y = b.y - 1; y <= b.y + h; y++) for (let x = b.x - 1; x <= b.x + w; x++) {
        if (x < 0 || y < 0 || x >= MW || y >= MH) continue;
        const inX = x >= b.x && x < b.x + w, inY = y >= b.y && y < b.y + h; if (inX === inY) continue;   // nur Felder Kante an Kante (nicht innen, keine Ecken)
        const q = (y + 1) * PW + x + 1; if (!costW[q]) continue;
        const dd = Math.abs(x - dr[0]) + Math.abs(y - dr[1]); if (dd < bd) { bd = dd; best = q; }
      }
      if (best >= 0) c = best;
    }
    accC.set(b, c); return c;
  }
  // Feldwert am Ziel; Ziel gesperrt (z. B. Tür in Gebäude) → bester Nachbar
  function at(f, c) {
    let v = f[c]; if (v !== INF) return v;
    let m = INF;
    if (f[c + 1] < m) m = f[c + 1]; if (f[c - 1] < m) m = f[c - 1];
    if (f[c + PW] < m) m = f[c + PW]; if (f[c - PW] < m) m = f[c - PW];
    return m === INF ? INF : m + 8;
  }

  // ---------- Stadtbus ----------
  function stopsNow() { const s = A.busStops ? A.busStops() : []; return s || []; }
  // K3-P4: Linie statt Schleife – der Stadtbus pendelt Halt 1 → … → letzter Halt → zurück. Reihenfolge: ab Halt 1 (Bushaltestelle) immer der nächste Halt
  // (Luftlinie), egal in welcher Reihenfolge gebaut wurde. Fahrzeit i→j = Summe der Teilstrecken dazwischen (beide Richtungen gleich).
  function lineOrder(stops) {
    if (!stops || stops.length < 3) return (stops || []).slice();
    const rest = stops.slice(1), out = [stops[0]];
    while (rest.length) { const z = out[out.length - 1]; let bi = 0, bd = 1e9; for (let i = 0; i < rest.length; i++) { const d = Math.abs(rest[i][0] - z[0]) + Math.abs(rest[i][1] - z[1]); if (d < bd) { bd = d; bi = i; } } out.push(rest.splice(bi, 1)[0]); }
    return out;
  }
  function busMatrix(stops) {
    const n = stops.length; if (n < 2) return null;
    stops = lineOrder(stops);
    const cells = stops.map(cellOf), pos = [0];   // pos[k] = Fahrzeit von Halt 1 bis Halt k (Zehntel-Min.), INF ab einer Lücke ohne Straße
    for (let i = 0; i < n - 1; i++) { const v = at(field(cells[i], 1), cells[i + 1]); pos.push(v === INF || pos[i] === INF ? INF : pos[i] + v * CFG.busF + CFG.busDwell * U); }
    const R = [];
    for (let i = 0; i < n; i++) { R[i] = new Float64Array(n); for (let j = 0; j < n; j++) R[i][j] = i === j ? 0 : pos[i] === INF || pos[j] === INF ? INF : Math.abs(pos[j] - pos[i]); }
    return { cells, R, n };
  }
  let linesFn = null;   // 29-BUS: mehrere Linien (js/buslinien.js) – je Linie eigene Matrix, Wartezeit nach Takt
  function busMulti(L) { const ms = []; for (const o of L || []) { const m = busMatrix(o.stops); if (m) { m.wait = o.wait; ms.push(m); } } return ms.length ? { multi: ms } : null; }
  function busFor(stops) {
    if (stops === undefined) { const lk = linesFn ? linesFn.key() : ''; if (!busC || busC.k !== ver || busC.lk !== lk) { const L = linesFn ? linesFn.lines() : null; busC = { k: ver, lk, m: L ? busMulti(L) : busMatrix(stopsNow()) }; } return busC.m; }   // 29-BUS
    return busMatrix(stops);
  }
  // Bus-Zeit a→b in Zehntel-Min. (Gehen zur Haltestelle + Warten + Fahrt + Gehen); INF wenn kein Bus
  function busTime(a, b, m) {
    if (!m) return INF; let best = INF;
    if (m.multi) { for (const x of m.multi) { const v = busTime(a, b, x); if (v < best) best = v; } return best; }   // 29-BUS
    const wa = [], wb = [];
    for (let i = 0; i < m.n; i++) { const f = field(m.cells[i], 0); wa[i] = at(f, a); wb[i] = at(f, b); }
    for (let i = 0; i < m.n; i++) { if (wa[i] === INF) continue; for (let j = 0; j < m.n; j++) { if (i === j || wb[j] === INF) continue; const v = wa[i] + (m.wait != null ? m.wait : CFG.busWait) * U + m.R[i][j] + wb[j]; if (v < best) best = v; } }
    return best;
  }

  // ---------- Kern-Abfragen ----------
  // Minuten von Zelle a (Wohnungstür) zu Gebäude b (Tür). opt: {car:bool, bus:true|false|stops[]}
  function tenths(aCell, b, car, bus) {
    check();
    return fast(aCell, bCell(b), car, bus);
  }
  function fast(aCell, bc, car, bus) {
    let v = get(aCell, bc, 0), mode = 'walk';
    if (car) { const c = get(aCell, bc, 1); if (c !== INF && c + CFG.carStart * U < v) { v = c + CFG.carStart * U; mode = 'car'; } }
    if (bus !== false) { const m = bus && bus.R ? bus : Array.isArray(bus) ? busFor(bus) : busFor(); if (m) { const t = busTime(aCell, bc, m); if (t < v) { v = t; mode = 'bus'; } } }
    return { v, mode };
  }
  function minutes(from, b, opt) {   // from: Gebäude (Haus) oder [x,y]
    opt = opt || {};
    check();   // PRUEFUNG: erst prüfen (vorher war das Raster beim allerersten Aufruf mit [x,y] noch leer)
    const a = Array.isArray(from) ? cellOf(from) : bCell(from);
    const r = tenths(a, b, !!opt.car, opt.bus === undefined ? true : opt.bus);
    return { min: r.v === INF ? Infinity : Math.round(r.v / 2) / 10, mode: r.mode };
  }
  const weight = min => min === Infinity ? 0 : CFG.wMin + (1 - CFG.wMin) * Math.exp(-min / CFG.wTau);
  const level = min => min <= CFG.near ? 'nah' : min <= CFG.ok ? 'ok' : 'weit';
  const hasCar = p => !!(p && p.auto);
  const homeOf = p => p && A.bOf ? A.bOf(p.home) : null;
  function commute(p, opt) { const h = homeOf(p), j = p && p.job && A.bOf ? A.bOf(p.job) : null; if (!h || !j) return null; return minutes(h, j, Object.assign({ car: hasCar(p) }, opt)); }

  // ---------- Angebote je Haus ----------
  function kindOf(b, d) {
    if (A.isOffer) return A.isOffer(b, d);
    if (!d || d.decor || b.closed) return null;
    if (d.cat === 'shops' || d.cat === 'food') return 'laden';
    if (d.cat === 'fun') return 'freizeit';
    if (d.cover && (d.cat === 'public' || d.cat === 'services')) return 'dienst';
    if (d.jobs) return 'arbeit';
    return null;
  }
  function offerList() {
    check(); if (offK === ver) return offerList.L;
    const L = []; for (const b of A.buildings()) { const d = A.def(b), k = kindOf(b, d); if (k || (d && d.jobs && !b.closed)) L.push({ b, d, kind: k || 'arbeit', cell: bCell(b), jobs: d && d.jobs ? d.jobs : 0 }); }
    offK = ver; offerList.L = L; return L;
  }
  // Alle Angebote der Stadt für Haus h, sortiert nach Minuten: [{b, kind, job, min, mode, w, lvl}]
  function offersFor(h, opt) {
    opt = opt || {}; check();
    const key = h.id + ':' + (opt.car ? 1 : 0); let r = offC.get(key); if (r && !opt.kind) return r;
    if (!r) {
      const a = bCell(h), m = busFor(), fw = field(a, 0), fc = opt.car ? field(a, 1) : null; r = [];   // ein Feld vom Haus aus (Wege sind symmetrisch)
      for (const o of offerList()) {
        if (o.b === h) continue;
        let v = at(fw, o.cell), mode = 'walk';
        if (fc) { const c = at(fc, o.cell); if (c !== INF && c + CFG.carStart * U < v) { v = c + CFG.carStart * U; mode = 'car'; } }
        if (m) { const t = busTime(a, o.cell, m); if (t < v) { v = t; mode = 'bus'; } }
        const min = v === INF ? Infinity : Math.round(v / 2) / 10;
        r.push({ b: o.b, kind: o.kind, job: o.jobs > 0, min, mode, w: weight(min), lvl: level(min) });
      }
      r.sort((x, y) => x.min - y.min); offC.set(key, r);
    }
    return opt.kind ? r.filter(o => o.kind === opt.kind || (opt.kind === 'arbeit' && o.job)) : r;
  }

  // ---------- Jobwahl ----------
  function jobPen(min) { if (min === Infinity) return 1e6; return min * CFG.penA + Math.max(0, min - CFG.penFree) * CFG.penB; }
  function lohn(d, b) { if (A.wage) return A.wage(b, d);   // PRUEFUNG: Haken für den echten Lohn aus dem Wohlstand-Modul (0…3)
    if (d.lohn) return d.lohn; const g = (d.gewinn || d.up || 40) / Math.max(1, d.jobs || 1); return Math.min(3, g / 40); }
  // Punkte für Person p bei Gebäude b (ohne Zufall). Bestandteile wie im alten hire(), Abstand → Wegzeit.
  function jobScore(p, b, mm) {
    const d = A.def(b); const ar = A.arch ? A.arch(p) : null;
    let min = mm !== undefined ? mm : (commute1(p, b));   // FIX26b: wurde unten neu zugewiesen (const → let)
    if (min === Infinity && A.ersatz && A.ersatz()) min = luft(p, b);   // WEG2: alte Stände – kein Weg ist kein Job-Verbot (Luftlinie × 1,2 Min.)
    if (min > CFG.maxJob && !p.main && p.home !== b.id) return -1e9;
    let s = lohn(d, b);
    if (ar && ar.jobs && ar.jobs.includes(b.t)) s += 4;
    if (p.interests && d.tags) { let k = 0; for (const t of d.tags) if (p.interests.includes(t)) k++; s += Math.min(2, k); }
    if (p.home === b.id) s += 9;
    if (p.main && p.jobT === b.t) s += 20;
    s += ((p.stats && p.stats.fleiss) || 0) * 0.2;
    if (A.bonus) s += A.bonus(p, b, min) || 0;   // WEG2: z. B. Hilfe-Antrag Arbeit (Wohlstand)
    return s - jobPen(min);
  }
  function luft(p, b) { const h = homeOf(p); if (!h) return 0; const a = A.door(h), c = A.door(b); return Math.hypot(a[0] - c[0], a[1] - c[1]) * CFG.ersatzF; }   // WEG2
  function commute1(p, b) { const h = homeOf(p); if (!h) return 0; return minutes(h, b, { car: hasCar(p) }).min; }
  // Ersatz für den Abstands-Teil in sim.js hire():  … - WEG.pen(p, b)
  const pen = (p, b) => { const h = homeOf(p); return h ? jobPen(minutes(h, b, { car: hasCar(p) }).min) : 0; };
  // Gibt es für p einen freien Job (in open), der klar besser ist als b?  open: [{b, free}]
  function betterOpen(p, b, open) {
    const sb = jobScore(p, b);
    if (sb <= -1e8) return true;
    for (const o of open) { if (o.b === b || o.free <= 0) continue; if (p.jobT && p.jobT === b.t && o.b.t !== p.jobT) continue;   // PRUEFUNG: Wunschberuf – andere Arten darf p gar nicht nehmen (sonst wartet p ewig)
      if (jobScore(p, o.b) > sb + CFG.betterGap) return true; }
    return false;
  }
  // Globale Zuteilung (empfohlen): alle Paare bewerten, beste zuerst. cands: Personen, open: [{b, free}], rnd(): 0..1
  function assignJobs(cands, open, rnd) {
    check(); const P = [], tps = new Set(open.map(o => o.b.t)), oc = open.map(o => bCell(o.b)), m = busFor();
    for (let i = 0; i < cands.length; i++) {
      const p = cands[i], h = homeOf(p), hc = h ? bCell(h) : -1, car = hasCar(p);
      for (let j = 0; j < open.length; j++) {
        const o = open[j]; if (o.free <= 0) continue; if (p.jobT && p.jobT !== o.b.t && tps.has(p.jobT)) continue;
        let min = 0; if (hc >= 0) { const r = fast(hc, oc[j], car, m || false); min = r.v === INF ? Infinity : r.v / U; }
        const s = jobScore(p, o.b, min); if (s > -1e8) P.push(s + (rnd ? rnd() : 0), i, j);
      }
    }
    const idx = []; for (let k = 0; k < P.length; k += 3) idx.push(k); idx.sort((x, y) => P[y] - P[x]);
    const used = new Uint8Array(cands.length), free = open.map(o => o.free), out = [];
    for (const k of idx) { const i = P[k + 1], j = P[k + 2]; if (used[i] || free[j] <= 0) continue; used[i] = 1; free[j]--; out.push([cands[i], open[j].b]); }
    return out;
  }
  // Tages-Wechsel: Angestellte mit weitem Weg, für die ein freier Job ≥ 10 Min. näher und nicht schlechter ist
  function switchCands(people, open, maxN) {
    const out = [];
    for (const p of people) {
      if (out.length >= (maxN || 3)) break; if (!p.job || p.main || p.pacht) continue;
      const cur = A.bOf(p.job); if (!cur) continue; const m0 = commute1(p, cur); if (m0 <= CFG.ok) continue;
      const s0 = jobScore(p, cur, m0); let best = null, bs = s0 + CFG.switchGap;
      for (const o of open) { if (o.free <= 0 || o.b === cur) continue; const m = commute1(p, o.b); if (m > m0 - 10) continue; const s = jobScore(p, o.b, m); if (s > bs) { bs = s; best = o; } }
      if (best) { best.free--; out.push([p, best.b, m0]); }
    }
    return out;
  }
  // Laune je Tag durch den Arbeitsweg (0 bis −2)
  function commuteMood(p) { try { if (root.ZETTEL && root.ZETTEL.wegNah && root.ZETTEL.wegNah(p)) return 0; } catch (e) { /* egal */ } /* 32-NAH3: Arbeit in der Nähe-Zone (auch per Stadtbus) = kein Weg-Abzug, wie die Akte */ const c = commute(p); if (!c || c.min === Infinity) return 0;   // PRUEFUNG: kein Weg → Hinweis statt stiller Höchststrafe
    return -Math.min(2, Math.max(0, c.min - 10) * 0.05); }

  // ---------- Dienste (Ersatz für coverOf: Einsatzfahrt mit Auto) ----------
  function cover(kind, x, y) {
    check(); let best = 0; const a = cellOf([x, y]);
    for (const b of A.buildings()) {
      const d = A.def(b); if (!d || !d[kind] || !d.cover || b.closed) continue;
      const M = d.cover * CFG.covCell, v = at(field(bCell(b), 1), a); if (v === INF) continue;
      const m = v / U; if (m > M) continue; /* PRUEFUNG: Einsteig-Zeit kürzt sich weg – direkt daneben = 1 (wie altes coverOf), vorher höchstens ~0,77 */ const c = 1 - m / M * 0.6; if (c > best) best = c;
    }
    return best;
  }

  // ---------- Texte / Hinweise ----------
  const TX = {
    de: { nah: 'nah', ok: 'gut erreichbar', weit: 'weit weg', zuWeit: 'zu weit', min: '{m} Min.', offer: '{n}: {l}, {m} Min.', fam: 'Familie {f}', hint: '{f}: Arbeit {m} Min. – zu weit', hintNone: '{f}: kein Weg zur Arbeit', bus: '{a} → {b} Min. · hilft {n} Leuten', bus1: '{a} → {b} Min. · hilft 1 Person', walk: 'zu Fuß', car: 'Auto', busm: 'Bus', none: 'nicht erreichbar' },
    en: { nah: 'close', ok: 'easy to reach', weit: 'far away', zuWeit: 'too far', min: '{m} min', offer: '{n}: {l}, {m} min', fam: 'The {f} family', hint: '{f}: work {m} min – too far', hintNone: '{f}: no way to work', bus: '{a} → {b} min · helps {n} people', bus1: '{a} → {b} min · helps 1 person', walk: 'on foot', car: 'car', busm: 'bus', none: 'out of reach' },
  };
  const lang = () => (A && A.lang && A.lang()) === 'en' ? 'en' : 'de';
  const fmt = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] != null ? v[k] : '');
  const tx = (k, v) => fmt(TX[lang()][k] || k, v || {});
  const mStr = m => m === Infinity ? '–' : String(Math.max(1, Math.round(m)));
  function offerText(o, nameOf) { if (o.min === Infinity) return fmt(TX[lang()].offer, { n: nameOf ? nameOf(o.b) : o.b.t, l: tx('none'), m: '–' }); return tx('offer', { n: nameOf ? nameOf(o.b) : o.b.t, l: tx(o.lvl), m: mStr(o.min) }); }
  // Haushalte mit zu weitem Arbeitsweg: [{p, hh, min, b, text}] (längster Weg zuerst, je Haushalt einmal)
  function hints(people, max) {
    const seen = new Set(), out = [];
    for (const p of people) { if (!p.job) continue; const c = commute(p); if (!c || c.min <= CFG.ok) continue; const hk = p.hh ? 'h' + p.hh : 'b' + p.home; /* PRUEFUNG: Haushalts- und Gebäude-Nummern nicht mischen */ const fam = A.family ? A.family(p) : p.last; out.push({ p, hk, min: c.min, mode: c.mode, b: A.bOf(p.job), fam }); }
    out.sort((a, b) => b.min - a.min);
    const r = []; for (const h of out) { if (seen.has(h.hk)) continue; seen.add(h.hk); h.text = tx(h.min === Infinity ? 'hintNone' : 'hint', { f: tx('fam', { f: h.fam }), m: mStr(h.min) }); r.push(h); if (r.length >= (max || 5)) break; }
    return r;
  }
  // Vorschau neuer Stadtbus-Halte: Vergleich ohne/mit (stops = vollständige Liste in Linienreihenfolge)
  function busPreview(people, stops) {
    check(); let a = 0, b = 0, n = 0; const mx = busMatrix(stops) || false;
    for (const p of people) {
      if (!p.job) continue; const h = homeOf(p), j = A.bOf(p.job); if (!h || !j) continue;
      const m0 = minutes(h, j, { car: hasCar(p) }).min, m1 = minutes(h, j, { car: hasCar(p), bus: mx }).min;
      if (m0 - m1 >= 2) { a += m0; b += m1; n++; }
    }
    const before = n ? Math.round(a / n) : 0, after = n ? Math.round(b / n) : 0;
    return { before, after, helped: n, text: n ? tx(n === 1 ? 'bus1' : 'bus', { a: before, b: after, n }) : '' };
  }

  const api = {
    CFG, attach, rebuild: () => { ver = null; check(); }, check, minutes, commute, weight, level, offersFor, offerText,
    jobScore, jobPen, pen, betterOpen, assignJobs, switchCands, commuteMood, cover, hints, busPreview, lineOrder, tx, TX, setLines(f) { linesFn = f || null; busC = null; }, busOnly(from, b) { check(); const m = busFor(); if (!m) return Infinity; const v = busTime(Array.isArray(from) ? cellOf(from) : bCell(from), bCell(b), m); return v === INF ? Infinity : Math.round(v / 2) / 10; },   // 29-BUS: nur Bus (Gehen zum Halt + Warten + Fahrt + Gehen)   // K3-P4: lineOrder
    // Vorrechnen: alle Angebots-Felder (Gehen; mit car=true auch Auto) sofort statt bei Bedarf
    warm(car) { check(); for (const o of offerList()) { field(o.cell, 0); if (car) field(o.cell, 1); } const m = busFor(); return fields.size; },
    // Vorrechnen in Häppchen (je Bild aufrufen): rechnet Gehen-Felder der Angebote, bis ms verbraucht sind; true = fertig
    warmStep(ms, car) { check(); const t0 = Date.now(); for (const o of offerList()) { if (fields.has(o.cell * 2)) continue; field(o.cell, 0); if (Date.now() - t0 >= (ms || 4)) return false; }
      if (car) for (const o of offerList()) { if (!o.jobs || fields.has(o.cell * 2 + 1)) continue; field(o.cell, 1); if (Date.now() - t0 >= (ms || 4)) return false; }   // PRUEFUNG: Auto-Felder der Arbeitsorte ebenfalls in Häppchen
      return true; },
    get stats() { return Object.assign({ cached: fields.size, ver }, stats); },
    _field: field, _cell: cellOf,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.WEG = api;
})(typeof window !== 'undefined' ? window : null);
