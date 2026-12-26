// winter-dienst.js – 32-WINTER: Schneeräumen über den Bauhof (Winterdienst).
// · Im Winter bleibt Schnee auf den Straßen liegen (weiß, mit Reifenspuren). Mit jedem neuen Schneefall sind die Straßen wieder zu.
// · Der Bauhof schickt seinen Schneepflug los (ab Stufe 3 dazu ein Streuwagen, Stufe 4 zwei Pflüge): zuerst Busnetz und Hauptstraßen,
//   dann die übrigen Straßen in seiner Reichweite (Straßenfelder ab dem Hof: 22 / 32 / 46 / 64). Geräumt = Asphalt mit Schneewällen am Rand.
// · Ungeräumt: Wegzeit langsamer (Gehen ×1,4, Auto ×2,2 → wegzeit.js), Bewohner mit ungeräumter Straße vor Haus/Arbeit: Laune −0,3 (people.js).
// · Ohne Bauhof (oder außerhalb seiner Reichweite) räumt nach 1 Spieltag der Dienst aus Marrow Junction – nie dauerhaft Frust.
// · Spielstand: G.S.wd (fehlt bei alten Ständen → still angelegt; liegt beim Laden schon Schnee, gilt alles als geräumt wie bisher).
// · Fremde Dateien nur über markierte Haken (32-WINTER): render.js (Schnee-Maske, Neu-Maskieren, Fahrzeuge, Licht, Schnee-Staub),
//   wegzeit.js (Kosten + Version), people.js (Laune, Gehtempo), sim.js (step), hdworker.js (feines Modell), index.html (Script-Zeile).
(function (root) {
  'use strict';
  const WORKER = typeof root.document === 'undefined' || !!(root.document && root.document.hidden === true && typeof root.importScripts === 'function');
  const V = 1;
  const CFG = {
    reich: [22, 32, 46, 64],                 // Reichweite je Stufe (Straßenfelder ab dem Bauhof, über das Straßennetz gezählt)
    tempo: [30, 33, 36, 40],                 // px je Spielsekunde (Lieferwagen 44)
    wagen: [['pflug'], ['pflug'], ['pflug', 'streu'], ['pflug', 'pflug', 'streu']],
    nachbarTage: 1,                          // ohne Bauhof: nach so vielen Spieltagen räumt der Nachbarort
    gehF: 1.4, autoF: 2.2,                   // Wegzeit-Faktoren auf ungeräumter Straße
    gehSicht: 0.82,                          // sichtbares Gehtempo auf ungeräumter Straße
    laune: -0.3,                             // Laune je Tag, wenn vor Haus oder Arbeit nicht geräumt ist
    hauptLauf: 7,                            // gerade Straßenstücke ab dieser Länge = Hauptstraße
    busR: 2,                                 // Straßen so nah an einer Haltestelle = Busnetz
  };
  const L = (de, en) => ({ de, en });
  const TXT = {
    los: L('Der Bauhof rückt aus: zuerst Busnetz und Hauptstraßen.', 'The works yard plows are out: bus routes and main roads first.'),
    fertig: L('Winterdienst: {n} Straßenfelder geräumt und gestreut.', 'Winter service: {n} road tiles plowed and gritted.'),
    ohne: L('Schnee auf den Straßen – Pendler brauchen länger. Ohne Bauhof kommt morgen der Räumdienst aus Marrow Junction.', 'Snow on the roads – commuters take longer. Without a works yard, the Marrow Junction plow comes tomorrow.'),
    rest: L('Schnee am Stadtrand – außerhalb der Reichweite des Bauhofs räumt morgen Marrow Junction.', 'Snow on the outskirts – beyond the works yard’s reach, Marrow Junction plows tomorrow.'),
    nachbar: L('Der Räumdienst aus Marrow Junction hat die restlichen Straßen geräumt.', 'The Marrow Junction plow has cleared the remaining roads.'),
    info: L('Winterdienst: räumt {r} Straßenfelder weit · {w}', 'Winter service: plows {r} road tiles out · {w}'),
    infoJetzt: L('Gerade geräumt: {p} %', 'Cleared right now: {p} %'),
    pflug1: L('1 Schneepflug', '1 snowplow'), pflugN: L('{n} Schneepflüge', '{n} snowplows'), streu: L(' + Streuwagen', ' + gritter'),
  };
  const en = () => root.LANG === 'en', tx = o => (en() ? o.en : o.de) || o.de, fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => o && o[k] != null ? o[k] : m);

  // ====================== Grafik: Schneepflug und Streuwagen (gleiches Bau-Werkzeug wie der Dienst-Wagen) ======================
  // v: Bit 0 Achse, Bit 1 Gegenrichtung, Bit 2 Streuwagen, Bits 3–4 Rundumlicht, Bit 5 Nacht, Bit 6 schiebt Schnee
  function modelle() {
    const K = root.WART && root.WART.K2, AD = root.ARTDIENSTE; if (!K || !AD || !AD.truck || !K.def) return false; if (modelle.ok) return true; modelle.ok = 1;
    const { def, P, E, lin, mulc, mixc, hash, mFlat } = K, GELB = lin('#f2c230'), ORANGE = lin('#e8822a'), STAHL = lin('#5d636b'), SCHW = lin('#1b1c20'), SNOW = lin('#eef3f7'), SNOWD = lin('#c9d5e0'), SALZ = lin('#dfe3e6');
    const LEN = 10.6, WD = 4.4;
    function blade(m, x, y, ax, neg, push, night) {
      // Schild vor dem Bug: gewölbt (unten weiter vorn), schräg gestellt, gelb mit schwarzen Schrägstreifen, Stahl-Schürfleiste, Begrenzungsstäbe an den Enden
      const sg = neg ? -1 : 1, f0 = neg ? -0.35 : LEN + 0.35, q0 = -1.1, q1 = WD + 1.1;
      const P3 = (a, q, z) => ax ? [x + q, y + a, z] : [x + a, y + q, z];
      for (let q = q0; q <= q1 + 1e-6; q += 0.5) { const sk = (q - q0) / (q1 - q0), a0 = f0 + sg * (0.25 + sk * 0.9);
        for (let z = 0.4; z <= 3.6; z += 0.5) { const bow = (1 - Math.min(1, (z - 0.4) / 3.2)) * 0.55, a = a0 + sg * bow, p = P3(a, q, z), o = m.reset();
          if (z < 0.95) { o.c = STAHL; o.sp = 0.7; o.sh = 40; } else if (neg) { const rib = Math.round(q * 2) % 3 === 0 || Math.abs(z - 2.2) < 0.3; o.c = rib ? mulc(STAHL, 1.15) : mulc(GELB, 0.92); o.sp = rib ? 0.6 : 0.4; o.sh = 30; }   /* Rückseite: Rippen */
          else { const st = Math.floor((q * 1.2 + z * 0.9 + 20) / 1.1) % 2; o.c = st ? GELB : mulc(SCHW, 1.4); o.sp = 0.45; o.sh = 30; if (z > 3.2) o.c = mulc(GELB, 0.82); }
          const nn = 0.94; if (ax) m.put(p[0], p[1], p[2], 0.3, nn, 0.12); else m.put(p[0], p[1], p[2], nn, 0.3, 0.12); } }
      // Schubrahmen zum Fahrzeug
      for (const q of [0.9, WD - 0.9]) { const a = P3(neg ? 0.2 : LEN - 0.2, q, 1.5), b = P3(f0 + sg * 0.6, q, 1.6); m.tube(a, b, 0.32, o => { o.c = mulc(SCHW, 1.6); o.sp = 0.4; }); }
      // Begrenzungsstäbe (orange-weiß) an beiden Enden
      for (const q of [q0 + 0.2, q1 - 0.2]) { const sk = (q - q0) / (q1 - q0), a = f0 + sg * (0.25 + sk * 0.9), b0 = P3(a, q, 3.4), b1 = P3(a, q, 7.2);
        m.tube(b0, b1, 0.18, (o, t) => { o.c = Math.floor(t * 5) % 2 ? P.weiss : ORANGE; o.sp = 0.3; }); m.ell(b1[0], b1[1], b1[2] + 0.3, 0.35, 0.35, 0.35, o => { o.c = ORANGE; o.e = E(ORANGE, night ? 1.4 : 0.3); }); }
      // geschobener Schnee: ein Wall vor dem Schild, zur Seite auslaufend
      if (push) { for (let k = 0; k < 9; k++) { const q = q0 + 0.4 + k * (q1 - q0 - 0.4) / 8, sk = (q - q0) / (q1 - q0), a = f0 + sg * (1.25 + sk * 1.0), h = 0.9 + sk * 1.4 + hash(k, 3, 911) * 0.4, p = P3(a, q, 0);
        m.ell(p[0], p[1], 0, ax ? 0.9 : 0.75, ax ? 0.75 : 0.9, h, (o, t, pp) => { o.c = mulc(pp < 1.1 ? SNOW : SNOWD, 0.96 + hash(Math.floor(t * 3), k, 913) * 0.06); o.sp = 0.25; o.sh = 20; }); } }
    }
    function streuer(m, x, y, ax, neg) {
      // Streuteller am Heck: Rutsche, waagrechter Teller, ein paar Salzkörner im Fächer
      const a = neg ? LEN + 0.6 : -0.6, P3 = (aa, q, z) => ax ? [x + q, y + aa, z] : [x + aa, y + q, z], c = P3(a, WD / 2, 0);
      const b0 = ax ? [c[0] - 0.9, c[1] - 0.5] : [c[0] - 0.5, c[1] - 0.9];
      m.box(b0[0], b0[1], 1.4, b0[0] + (ax ? 1.8 : 1), b0[1] + (ax ? 1 : 1.8), 3.4, mFlat(mulc(STAHL, 1.1)), mFlat(mulc(STAHL, 1.3)));
      m.cyl(c[0], c[1], 1.1, 0.7, 1.05, o => { o.c = mulc(SCHW, 1.8); o.sp = 0.5; o.sh = 30; }, o => { o.c = mulc(STAHL, 0.9); });
      for (let k = 0; k < 7; k++) { const an = (k / 6 - 0.5) * 2.2, r = 1.6 + hash(k, 5, 917) * 1.2, dx = ax ? Math.sin(an) * r : (neg ? 1 : -1) * Math.cos(an) * r, dy = ax ? (neg ? 1 : -1) * Math.cos(an) * r : Math.sin(an) * r;
        m.ell(c[0] + dx, c[1] + dy, 0.5 + hash(k, 7, 919) * 0.5, 0.16, 0.16, 0.16, o => { o.c = SALZ; o.sp = 0.6; }); }
    }
    def('wd_pflug', 1, 1, 46, (m, v) => { const ax = v & 1, neg = (v >> 1) & 1, sw = (v >> 2) & 1, bc = (v >> 3) & 3, night = (v >> 5) & 1, push = (v >> 6) & 1, x = ax ? 5.8 : 2.7, y = ax ? 2.7 : 5.8;
      AD.truck(m, x, y, ax, neg, 0, bc, night);
      if (sw) streuer(m, x, y, ax, neg); else blade(m, x, y, ax, neg, push, night); });
    void mixc; return true;
  }

  if (WORKER) { try { modelle(); } catch (e) { /* egal */ } root.WINTERD_MODELLE = 1; return; }   // Bau-Thread: nur das Modell

  // ====================== Spiel ======================
  const G = () => root.G, SIM = () => root.SIM;
  const T_STR = 4, T_CROSS = 5, T_BR = 6;
  let MW = 0, MH = 0, ROAD = null, GRP = null, NBM = null, CL = null, REACH = null, rKey = '', reachKey = '', nRoad = 0, nClear = 0;
  let lastS = null, wver = 0, wverT = 0, wverN = 0, aktivV = 0, wagen = [], taktT = 0, saveT = 0, fallW = false, started = false;
  const remQ = new Set(), remSlow = []; let remRaf = 0;

  const S0 = () => { const g = G(); return g && g.S; };
  function migrate(S) {
    const w = S.wd && typeof S.wd === 'object' && !Array.isArray(S.wd) ? S.wd : null;
    S.wd = { v: V, alle: w ? (w.alle ? 1 : 0) : 1, cl: w && typeof w.cl === 'string' ? w.cl : '', t0: w && Number.isFinite(w.t0) ? w.t0 : null, ev: w ? w.ev | 0 : 0, nb: w ? w.nb | 0 : 0, m: w ? w.m | 0 : 0, n: w ? w.n | 0 : 0 };
    if (!S.wd.alle && !S.wd.t0 && S.wd.t0 !== 0) S.wd.t0 = gt(S);
    return S.wd;
  }
  const st = () => { const S = S0(); if (!S) return null; return S.wd && S.wd.v === V ? S.wd : migrate(S); };
  const gt = S => (S.day || 0) + (((S.time || 0) + 0.75) % 1);   // fortlaufende Spielzeit in Tagen
  const ter = (x, y) => { const s = SIM(); return s && s.ter ? s.ter(x, y) : 0; };
  const isR = t => t === T_STR || t === T_CROSS || t === T_BR;

  // ---------- Straßennetz (Cache je Gelände-Version) ----------
  function roads() {
    const s = SIM(); if (!s || !s.MW) return false; const k = s.MW + 'x' + s.MH + ':' + (s.terVer | 0) + ':' + ((S0() && S0().b.length) || 0);
    if (k === rKey && ROAD) return true; rKey = k;
    const nw = s.MW !== MW || s.MH !== MH; MW = s.MW; MH = s.MH; const N = MW * MH;
    ROAD = new Uint8Array(N); GRP = new Uint8Array(N); NBM = new Uint8Array(N); if (nw || !CL || CL.length !== N) { CL = new Uint8Array(N); loadCl(); }
    nRoad = 0; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (isR(ter(x, y))) { ROAD[y * MW + x] = 1; nRoad++; }
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const i = y * MW + x; if (!ROAD[i]) continue; let m = 0;
      if (x + 1 < MW && ROAD[i + 1]) m |= 1; if (x > 0 && ROAD[i - 1]) m |= 2; if (y + 1 < MH && ROAD[i + MW]) m |= 4; if (y > 0 && ROAD[i - MW]) m |= 8; NBM[i] = m; }
    // Gruppe 0 = Busnetz + Hauptstraßen, 1 = übrige Straßen
    GRP.fill(1); const H = CFG.hauptLauf;
    for (let y = 0; y < MH; y++) { let a = 0; for (let x = 0; x <= MW; x++) { if (x < MW && ROAD[y * MW + x]) continue; if (x - a >= H) for (let q = a; q < x; q++) GRP[y * MW + q] = 0; a = x + 1; } }
    for (let x = 0; x < MW; x++) { let a = 0; for (let y = 0; y <= MH; y++) { if (y < MH && ROAD[y * MW + x]) continue; if (y - a >= H) for (let q = a; q < y; q++) GRP[q * MW + x] = 0; a = y + 1; } }
    const S = S0(); if (S) for (const b of S.b) { if (!/bus/.test(b.t)) continue; let d; try { d = s.doorOf(b); } catch (e) { d = [b.x, b.y]; } const R = CFG.busR;
      for (let yy = d[1] - R; yy <= d[1] + R; yy++) for (let xx = d[0] - R; xx <= d[0] + R; xx++) if (xx >= 0 && yy >= 0 && xx < MW && yy < MH) GRP[yy * MW + xx] = 0; }
    nClear = 0; for (let i = 0; i < N; i++) if (ROAD[i] && CL[i]) nClear++;
    if ((S0() && S0().snow) > 0) { for (let i = 0; i < N; i++) if (ROAD[i]) remSlow.push(i); kickRem(); }   // Maske der Straßen einmal nach dem neuen Stand (Schneewälle / Decke)
    reachKey = ''; return true;
  }
  function loadCl() { const w = st(); CL.fill(0); nClear = 0; if (!w || !w.cl) return; for (const t of w.cl.split(',')) { const i = parseInt(t, 36); if (i >= 0 && i < CL.length) CL[i] = 1; } if (ROAD) for (let i = 0; i < CL.length; i++) if (ROAD[i] && CL[i]) nClear++; }
  function saveCl() { const w = st(); if (!w || !CL) return; if (w.alle) { w.cl = ''; return; } const a = []; for (let i = 0; i < CL.length; i++) if (CL[i] && ROAD && ROAD[i]) a.push(i.toString(36)); w.cl = a.join(','); }
  const geraeumt = i => { const g = root.G, w = g && g.S && g.S.wd; return !w || w.alle || !!CL[i]; };

  // ---------- Bauhöfe und Reichweite ----------
  function hoefe() { try { const R = root.REPARATUR; return R && R.dienste ? R.dienste().filter(e => e.d === 'bauhof') : []; } catch (e) { return []; } }
  function nahStr(x, y) { if (x >= 0 && y >= 0 && x < MW && y < MH && ROAD[y * MW + x]) return [x, y]; for (let r = 1; r <= 4; r++) { let best = null, bd = 1e9; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= MW || Y >= MH || !ROAD[Y * MW + X]) continue; const q = Math.abs(dx) + Math.abs(dy); if (q < bd) { bd = q; best = [X, Y]; } } if (best) return best; } return null; }
  function reach(H) {
    for (const e of H) e.start = nahStr(e.dc[0], e.dc[1]);   // Start immer setzen (Liste ist je Aufruf neu)
    const k = rKey + '|' + H.map(e => e.b.id + ':' + e.lv + ':' + e.dc).join(';'); if (k === reachKey && REACH) return REACH; reachKey = k;
    const N = MW * MH; REACH = new Uint8Array(N); const dist = new Int16Array(N).fill(-1);
    for (const e of H) { const s0 = e.start; if (!s0) continue; const R = CFG.reich[e.lv - 1], q = [s0[1] * MW + s0[0]]; dist.fill(-1); dist[q[0]] = 0;
      for (let h = 0; h < q.length; h++) { const i = q[h]; REACH[i] = 1; const d = dist[i]; if (d >= R) continue; const x = i % MW, m = NBM[i];
        const nb = [m & 1 ? i + 1 : -1, m & 2 ? i - 1 : -1, m & 4 ? i + MW : -1, m & 8 ? i - MW : -1]; void x;
        for (const j of nb) if (j >= 0 && dist[j] < 0) { dist[j] = d + 1; q.push(j); } } }
    return REACH;
  }

  // ---------- Zustand ----------
  const lies = () => { const S = S0(); return !!S && (S.snow || 0) >= 0.3; };
  const schneit = () => { const S = S0(); return !!S && (S.snowT || 0) > 0; };
  function aktiv() { const w = st(); return !!w && !w.alle && (lies() || ((S0().snow || 0) >= 0.18)); }
  function bump(force) { const S = S0(); const t = S ? gt(S) : 0; if (force || (nClear - wverN >= Math.max(10, nRoad * 0.06) && t - wverT > 0.03)) { wver++; wverT = t; wverN = nClear; } }
  function allesNeu(S) {   // neuer Schneefall: Straßen wieder zu (sichtbar gestaffelt)
    const w = st(); w.alle = 0; w.cl = ''; w.t0 = gt(S); w.ev++; w.nb = 0; w.m = 0; w.n = 0; CL.fill(0); nClear = 0; bump(true);
    const L0 = []; for (let i = 0; i < ROAD.length; i++) if (ROAD[i]) L0.push(i); for (let i = L0.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = L0[i]; L0[i] = L0[j]; L0[j] = t; } remSlow.push(...L0); kickRem();
  }
  function allesFrei(still) { const w = st(); if (!w) return; const war = !w.alle; w.alle = 1; w.cl = ''; w.t0 = null; if (war) { const L0 = []; for (let i = 0; i < ROAD.length; i++) if (ROAD[i] && !CL[i]) L0.push(i); CL.fill(1); nClear = nRoad; if (still) remSlow.push(...L0); else for (const i of L0) remQ.add(i); kickRem(); } bump(true); }
  function raeume(i) { if (CL[i] || !ROAD[i]) return false; CL[i] = 1; nClear++; const w = st(); w.n++; remQ.add(i); kickRem(); bump(false); return true; }

  // ---------- Neu maskieren (render.js-Haken WD_REMASK) ----------
  function kickRem() { if (remRaf || typeof requestAnimationFrame !== 'function') return; remRaf = requestAnimationFrame(remTick); }
  let remLast = 0;
  function remTick() {
    remRaf = 0; const f = root.WD_REMASK; if (!f) { if (remQ.size || remSlow.length) remRaf = requestAnimationFrame(remTick); return; }
    const now = performance.now(); if (now - remLast < 120 && !remSlow.length) { remRaf = requestAnimationFrame(remTick); return; } remLast = now;
    const A = []; for (const i of remQ) { remQ.delete(i); A.push([i % MW, (i / MW) | 0]); if (A.length >= 40) break; } if (A.length) try { f(A); } catch (e) { /* egal */ }
    const k = Math.max(3, Math.ceil(nRoad / 300)); for (let j = 0; j < k && remSlow.length; j++) { const i = remSlow.pop(); try { f([[i % MW, (i / MW) | 0]]); } catch (e) { /* egal */ } }
    if (remQ.size || remSlow.length) remRaf = requestAnimationFrame(remTick);
  }

  // ---------- Schnee-Maske je Bildpunkt (render.js snowMask, Haken 32-WINTER) ----------
  // lx, ly: Lage im Feld (0–16 Welteinheiten), n: Rauschen 0–1. Rückgabe: Schwelle (wie render.js SNW) oder null = wie bisher.
  function th(tx, ty, lx, ly, n) {
    if (!ROAD || tx < 0 || ty < 0 || tx >= MW || ty >= MH) return null; const i = ty * MW + tx; if (!ROAD[i]) return null; const m = NBM[i];
    if (geraeumt(i)) {   // geräumt: Asphalt (Matsch nur bei dicker Decke), am Rand zur Wiese ein Schneewall mit Schattenkante
      let d = 99; if (!(m & 1)) d = Math.min(d, 16 - lx); if (!(m & 2)) d = Math.min(d, lx); if (!(m & 4)) d = Math.min(d, 16 - ly); if (!(m & 8)) d = Math.min(d, ly);
      const w = 2.4 + n * 2.4; if (d < w * 0.55) return ((4 + n * 30) & ~7) | 7; if (d < w) return (8 + n * 40) & ~7; if (d < w + 1.1) return 212 + n * 4; return 222 + n * 32;   // Kamm hell, Flanke etwas dunkler, Matsch-Kante zur Fahrbahn
    }
    // ungeräumt: weiße Decke, Reifenspuren entlang der Fahrtrichtung (erst bei hohem Schnee zugeweht)
    const alongX = (m & 3) !== 0, alongY = (m & 12) !== 0, trk = v => (v > 4.4 && v < 5.7) || (v > 10.3 && v < 11.6);
    if ((alongX && trk(ly)) || (alongY && trk(lx)) || (!alongX && !alongY && trk(ly))) return 150 + n * 45;
    return 10 + n * 60;
  }

  // ---------- Wegzeit (wegzeit.js, Haken 32-WINTER) ----------
  const SLOW = [CFG.gehF, CFG.autoF];
  function slow(x, y) { if (!aktivV || !ROAD) return null; const i = y * MW + x; return ROAD[i] && !CL[i] ? SLOW : null; }
  function sig() { const a = aktiv() ? 1 : 0; if (a !== aktivV) { aktivV = a; wver++; } return a ? '|wd' + wver : ''; }
  function gehF(x, y) { if (!aktivV || !ROAD) return 1; const i = y * MW + x; return i >= 0 && i < ROAD.length && ROAD[i] && !CL[i] ? CFG.gehSicht : 1; }
  // ---------- Laune (people.js, Haken 32-WINTER): ungeräumte Straße vor Haus oder Arbeit ----------
  function vorTuer(b) { const s = SIM(); if (!b || !s) return false; let d; try { d = s.doorOf(b); } catch (e) { return false; } const c = nahStr(d[0], d[1]); return !!c && !CL[c[1] * MW + c[0]]; }
  function laune(p) { try { if (!p || !p.job || !aktiv() || !roads()) return 0; const s = SIM(); return vorTuer(s.bOf(p.home)) || vorTuer(s.bOf(p.job)) ? CFG.laune : 0; } catch (e) { return 0; } }

  // ---------- Fahrzeuge ----------
  // BFS über das Straßennetz ab Feld a: bestes ungeräumtes Ziel (Gruppe vor Entfernung) in der Reichweite, nicht reserviert → Pfad (Feld-Indizes)
  function ziel(a, res, R) {
    const N = MW * MH, par = new Int32Array(N).fill(-2), q = [a]; par[a] = -1; let best = -1, bs = 1e9;
    for (let h = 0; h < q.length; h++) { const i = q[h], d = dl[i]; if (!CL[i] && R[i] && !res.has(i)) { const sc = GRP[i] * 400 + d; if (sc < bs) { bs = sc; best = i; } }
      if (d > bs) continue; const m = NBM[i]; const nb = [m & 1 ? i + 1 : -1, m & 2 ? i - 1 : -1, m & 4 ? i + MW : -1, m & 8 ? i - MW : -1];
      for (const j of nb) if (j >= 0 && par[j] === -2) { par[j] = i; dl[j] = d + 1; q.push(j); } }
    if (best < 0) return null; const path = []; for (let i = best; i !== -1; i = par[i]) path.push(i); return path.reverse();
  }
  let dl = new Int32Array(1);
  function pfadZu(a, b) { const N = MW * MH, par = new Int32Array(N).fill(-2), q = [a]; par[a] = -1; for (let h = 0; h < q.length; h++) { const i = q[h]; if (i === b) break; const m = NBM[i]; for (const j of [m & 1 ? i + 1 : -1, m & 2 ? i - 1 : -1, m & 4 ? i + MW : -1, m & 8 ? i - MW : -1]) if (j >= 0 && par[j] === -2) { par[j] = i; q.push(j); } }
    if (par[b] === -2) return null; const p = []; for (let i = b; i !== -1; i = par[i]) p.push(i); return p.reverse(); }
  const px = i => [(i % MW) * 16 + 8, ((i / MW) | 0) * 16 + 8];
  function neueRoute(w, R) {
    const a = w.cell, res = new Set(); for (const o of wagen) if (o !== w && o.pts) for (let k = o.k; k < o.pts.length; k++) res.add(o.pts[k]);
    if (dl.length !== MW * MH) dl = new Int32Array(MW * MH); dl[a] = 0;
    const p = ziel(a, res, R); if (p && p.length) { w.pts = p; w.k = 0; w.heim = 0; return true; }
    const h = w.home != null ? pfadZu(a, w.home) : null; w.pts = h && h.length > 1 ? h : null; w.k = 0; w.heim = 1; return !!w.pts;
  }
  function wagenSoll(H, R) {
    const need = []; for (const e of H) { if (!e.start) continue; for (const typ of CFG.wagen[e.lv - 1]) need.push({ e, typ }); }
    const offen = (() => { for (let i = 0; i < CL.length; i++) if (ROAD[i] && R[i] && !CL[i]) return true; return false; })();
    // fehlende losschicken (nur wenn es im Bereich noch etwas zu räumen gibt), überzählige heimfahren lassen
    const have = new Map(); for (const w of wagen) { const k = w.bid + ':' + w.typ; have.set(k, (have.get(k) || 0) + 1); }
    if (offen) for (const n of need) { const k = n.e.b.id + ':' + n.typ, c = have.get(k) || 0, want = need.filter(x => x.e === n.e && x.typ === n.typ).length; if (c >= want) continue; have.set(k, c + 1);
      const s0 = n.e.start[1] * MW + n.e.start[0], q = px(s0); wagen.push({ id: wagen.length + 1 + ((Math.random() * 1e6) | 0), bid: n.e.b.id, typ: n.typ, lv: n.e.lv, x: q[0], y: q[1], cell: s0, home: s0, pts: null, k: 0, dir: 0, neg: 0, heim: 0, fxT: 0, push: 0, spd: CFG.tempo[n.e.lv - 1] * (n.typ === 'streu' ? 0.92 : 1) }); }
    wagen = wagen.filter(w => H.some(e => e.b.id === w.bid));
  }
  function klar(w) { const c = w.pend; w.pend = null; w.push = raeume(c) ? 1 : w.push * 0.6; }
  function fahre(w, dt, R) {
    if (!w.pts) { if (!neueRoute(w, R)) { w.done = 1; return; } }
    let rest = w.spd * dt, guard = 0;
    while (rest > 0 && guard++ < 50) {
      if (w.k >= w.pts.length) { if (w.pend != null) klar(w); if (w.heim) { w.done = 1; return; } if (!neueRoute(w, R)) { w.done = 1; return; } if (w.k >= w.pts.length) return; }
      const c = w.pts[w.k], [tx, ty] = px(c), dx = tx - w.x, dy = ty - w.y, d = Math.hypot(dx, dy);
      if (d > 0.3) { if (Math.abs(dx) > Math.abs(dy)) { w.dir = 0; w.neg = dx < 0 ? 1 : 0; } else { w.dir = 1; w.neg = dy < 0 ? 1 : 0; } }
      if (d <= rest) { w.x = tx; w.y = ty; rest -= d; w.cell = c; w.k++; if (w.pend != null) klar(w); w.pend = c; w.seit = 0; }
      else { w.x += dx / d * rest; w.y += dy / d * rest; w.seit = (w.seit || 0) + rest; rest = 0; if (w.pend != null && w.seit >= 3.5) klar(w); }   // Feld erst räumen, wenn das Schild (vorn) die Feldkante erreicht
    }
  }
  function staub(w, dt) {   // Schnee-Fontäne am Schild bzw. Salz-Fächer am Heck (Partikel von sim.js)
    const s = SIM(); if (!s || !s.addP || w.heim) return; w.fxT -= dt; if (w.fxT > 0) return; w.fxT = 0.07;
    const fx = w.dir === 0 ? (w.neg ? -1 : 1) : 0, fy = w.dir === 1 ? (w.neg ? -1 : 1) : 0;
    if (w.typ === 'pflug') { if (!(w.push > 0.2)) return; for (let k = 0; k < 2; k++) { const side = (w.dir === 0 ? 1 : -1); s.addP('dust', w.x + fx * 9 + fy * side * 5, w.y + fy * 9 + fx * side * 5, { col: 's', vx: fx * 10 + (fy ? side * (18 + Math.random() * 14) : (Math.random() - 0.5) * 8), vy: fy * 10 + (fx ? side * (18 + Math.random() * 14) : (Math.random() - 0.5) * 8), vz: 10 + Math.random() * 14, g: 55, life: 0.55 + Math.random() * 0.3 }); } }
    else { for (let k = 0; k < 2; k++) { const an = (Math.random() - 0.5) * 2.4, v = 22 + Math.random() * 14, bx = -fx, by = -fy; s.addP('dust', w.x + bx * 8, w.y + by * 8, { col: 's', vx: (bx * Math.cos(an) - by * Math.sin(an)) * v, vy: (by * Math.cos(an) + bx * Math.sin(an)) * v, vz: 4 + Math.random() * 4, g: 40, life: 0.35 + Math.random() * 0.2 }); } }
  }

  // ---------- Meldungen ----------
  function news(k, t) { try { if (root.NEWS && root.NEWS.add) root.NEWS.add({ k: 'wd_' + k, cat: 'meldung', ic: 'info', col: k === 'nachbar' || k === 'fertig' ? 'gruen' : 'orange', t }); } catch (e) { /* egal */ } }

  // ---------- Schritt (aus sim.js step, Spielzeit) ----------
  function step(dt) {
    const S = S0(); if (!S || !(dt > 0)) return; if (S !== lastS) { lastS = S; wagen = []; fallW = (S.snowT || 0) > 0; migrate(S); rKey = ''; if (roads()) { loadCl(); } bump(true); }
    if (!roads()) return; const w = st();
    for (const v of wagen) { fahre(v, Math.min(dt, 2), REACH || new Uint8Array(MW * MH)); staub(v, dt); } if (wagen.some(v => v.done)) wagen = wagen.filter(v => !v.done);
    taktT += dt; if (taktT < 0.25) return; taktT = 0;
    const fall = schneit();
    if (fall && !fallW) allesNeu(S);   // neuer Schneefall → Straßen wieder zu
    fallW = fall;
    sig();
    if (!w.alle && !fall && (S.snow || 0) < 0.12) { allesFrei(true); wagen = []; return; }   // getaut: nichts zu räumen
    if (w.alle) { if (wagen.length) wagen.forEach(v => { if (!v.heim) { v.pts = null; v.heim = 1; const h = pfadZu(v.cell, v.home); v.pts = h && h.length > 1 ? h : null; if (!v.pts) v.done = 1; } }); return; }
    const H = hoefe(), R = reach(H);
    // Meldungen einmal je Schneefall, erst wenn der Schnee liegt
    if (lies()) { if (!(w.m & 1)) { w.m |= 1; news(H.length ? 'los' : 'ohne', H.length ? TXT.los : TXT.ohne); }
      if (H.length && !(w.m & 2)) { let rest = 0; for (let i = 0; i < ROAD.length; i++) if (ROAD[i] && !R[i]) { rest++; break; } if (rest) { w.m |= 2; news('rest', TXT.rest); } else w.m |= 2; } }
    // Nachbarort räumt nach 1 Tag alles, was der Bauhof nicht erreicht (ohne Bauhof: alles)
    if (w.t0 != null && gt(S) - w.t0 >= CFG.nachbarTage && !w.nb) { w.nb = 1; let n = 0; for (let i = 0; i < ROAD.length; i++) if (ROAD[i] && !CL[i] && !R[i]) { CL[i] = 1; nClear++; n++; remSlow.push(i); } kickRem(); bump(true); if (n) news('nachbar', TXT.nachbar); }
    if (H.length) wagenSoll(H, R);
    if (nClear >= nRoad && nRoad) { if (H.length && !(w.m & 4)) { w.m |= 4; news('fertig', { de: fill(TXT.fertig.de, { n: w.n }), en: fill(TXT.fertig.en, { n: w.n }) }); } allesFrei(false); }
    saveT += 0.25; if (saveT > 2) { saveT = 0; saveCl(); }
  }

  // ---------- Zeichnen (render.js-Haken neben REPARATUR R12/R12d) ----------
  function wagenZ(api) {
    if (!wagen.length || !api || !api.A) return; if (!modelle()) return; const A = api.A, tk = performance.now() / 1000;
    for (const w of wagen) { const bc = 1 + (Math.floor(tk * 4 + w.id) & 1), v = (w.dir & 1) | (w.neg ? 2 : 0) | (w.typ === 'streu' ? 4 : 0) | (bc << 3) | (api.dark > 0.45 ? 32 : 0) | (w.typ === 'pflug' && w.push > 0.2 && !w.heim ? 64 : 0);
      let sp = null; try { sp = A.model('wd_pflug', v); } catch (e) { sp = null; } if (!sp) continue;
      api.spr(sp, Math.round(api.OX + (w.x - 8) - (w.y - 8) - sp.ax), Math.round(api.OY + (w.x - 8 + w.y - 8) / 2 - sp.ay), api.cx, api.cy, w.x + w.y + 6); }
  }
  function lichter(dyn, toScreen, cx, cy, dark) {
    if (!wagen.length) return; const tk = performance.now() / 1000;
    for (const w of wagen) { const on = Math.floor(tk * 4 + w.id) & 1, [sx, sy] = toScreen(w.x, w.y, 0); dyn.push([Math.round(sx - cx), Math.round(sy - cy), 22, [1.7, 0.95, 0.2], (0.06 + 0.5 * Math.min(1, dark || 0)) * (on ? 1 : 0.45)]);
      if (dark > 0.3) { const fx = w.dir === 0 ? (w.neg ? -1 : 1) : 0, fy = w.dir === 1 ? (w.neg ? -1 : 1) : 0, [hx, hy] = toScreen(w.x + fx * 16, w.y + fy * 16, 0); dyn.push([Math.round(hx - cx), Math.round(hy - cy), 18, [1.3, 1.2, 0.95], 0.55 * Math.min(1, dark)]); } }
  }

  // ---------- Bauhof-Info (Gebäudekarte): eine Zeile zum Winterdienst ----------
  function infoHook() { const g = G(); const bi0 = g && g.buildingInfo; if (!bi0) return false; if (bi0._wd32) return true;
    const f = function (b) { const o = bi0.apply(this, arguments); try { if (o && b && b.t === 'bauhof') { const lv = Math.max(1, Math.min(4, b.lv || 1)), W = CFG.wagen[lv - 1], np = W.filter(x => x === 'pflug').length;
        const wt = (np === 1 ? tx(TXT.pflug1) : fill(tx(TXT.pflugN), { n: np })) + (W.includes('streu') ? tx(TXT.streu) : ''); o.lines = o.lines || []; o.lines.push(fill(tx(TXT.info), { r: CFG.reich[lv - 1], w: wt }));
        const w = st(); if (w && !w.alle && roads() && nRoad) o.lines.push(fill(tx(TXT.infoJetzt), { p: Math.round(nClear / nRoad * 100) })); } } catch (e) { /* egal */ } return o; };
    for (const k of Object.keys(bi0)) f[k] = bi0[k]; f._wd32 = 1; try { g.buildingInfo = f; } catch (e) { return false; } return true; }

  function init() { if (started) return; const g = G(); if (!g || !g.S || !SIM()) return; started = true; let n = 0; const iv = setInterval(() => { if (infoHook() || ++n > 60) clearInterval(iv); }, 500); }
  if (typeof setInterval === 'function') { const iv = setInterval(() => { init(); if (started) clearInterval(iv); }, 400); }

  root.WINTERD = {
    V, CFG, th, slow, sig, gehF, laune, step, wagenZ, lichter, migrate, modelle,
    get an() { return aktivV === 1; }, get wagen() { return wagen; }, get stand() { const w = st(); return { alle: w ? w.alle : 1, geraeumt: w && w.alle ? nRoad : nClear, strassen: nRoad, wagen: wagen.length, aktiv: aktiv(), nb: w ? w.nb : 0 }; },
    // Prüfskripte: Schneefall auslösen / Tag vorspulen / Zustand lesen
    _test: { allesNeu: () => { const S = S0(); roads(); allesNeu(S); }, frei: () => allesFrei(false), roads: () => (roads(), { nRoad, nClear }), cl: i => CL && CL[i], road: i => ROAD && ROAD[i], grp: i => GRP && GRP[i], reach: () => { roads(); const R = reach(hoefe()); let n = 0; for (let i = 0; i < R.length; i++) n += R[i] && ROAD[i] ? 1 : 0; return n; } },
  };
})(typeof window !== 'undefined' ? window : self);
