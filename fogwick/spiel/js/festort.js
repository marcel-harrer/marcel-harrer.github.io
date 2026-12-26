// FESTORT: Veranstaltungen mit eigenem Ort + Fest-Planer im Rathaus (22.12.2026)
// · Arten: Großer Markttag (Wochenmarkt-Fläche, ohne Fläche als Krämermarkt am Platz), Parkfest/Picknick (Park), Stadtfest (Marktplatz bzw. Rathausplatz), Fußballfest (Sportgelände)
// · Ort + Stehplätze je Fest gecacht (Schlüssel: Fläche/Gebäude/Gelände-Version) – nur begehbare, freie Felder (keine Bäume, Beete, Stände, Gebäude, Wasser, Straße)
// · Je Feld höchstens 3 Gäste mit Abstand, Haushalte stehen zusammen, Schachbrett-Reihenfolge lässt Lücken; Markt: Kunden wechseln von Stand zu Stand
// · sim.js startFest fragt FESTORT.plan(o); story.js Rathaus-Menü → FESTORT.planer(); flaechen-art.js: Stände während des Markttags offen
(function () {
  'use strict';
  const T = 16, L = (de, en) => ({ de, en }), tx = o => o == null ? '' : typeof o === 'string' ? o : (o[window.LANG] || o.de);
  const S = () => window.SIM && SIM.S, FL = () => window.FLAECHE, flOn = () => !!(window.FLAECHE && FLAECHE.liste && window.SIM && SIM.flInfo);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const ORTE = {
    markt: { name: L('Wochenmarkt', 'Market square'), need: L('braucht eine Wochenmarkt-Fläche (Bauen → Flächen)', 'needs a market area (Build → Areas)') },
    park: { name: L('Park', 'Park'), need: L('braucht eine Park-Fläche ab 4 Feldern', 'needs a park area of 4+ tiles') },
    platz: { name: L('Rathausplatz', 'Town hall square'), need: L('braucht das Rathaus', 'needs the town hall') },
    sport: { name: L('Sportgelände', 'Sports ground'), need: L('braucht ein Sportgelände (Fläche)', 'needs a sports ground (area)') },
    jahrmarkt: { name: L('Lantern Fair', 'Lantern Fair'), need: L('Braucht die Lantern Fair (offen, mit Personal).', 'Needs the Lantern Fair (open and staffed).') },   /* 33-KRAFT: Festgelände */
  };
  const JM_ARTEN = ['stadtfest', 'platzmarkt', 'parkfest'], jmGeht = a => JM_ARTEN.includes(a);   /* 33-KRAFT: diese Feste dürfen auf die Lantern Fair; Kalender-Feste, Platz-Feste mit eigenem Aufbau, Wochenmarkt, Picknick und Fußball bleiben an ihrem Ort */
  // kosten G · dauer Ticks (6 = 1 Std.) · laune/ansehen 1–3 · laeden: Wirkung auf Läden · mag: Interessen, die es besonders freut
  const ARTEN = {
    wochenmarkt: { ort: 'markt', name: L('Großer Markttag', 'Grand market day'), kosten: 150, dauer: 30, laune: 1, ansehen: 1, laeden: 2, mag: ['essen', 'shopping', 'klatsch'],
      info: L('Bauern und Händler an allen Ständen, die Leute bummeln von Stand zu Stand. Standgeld für die Stadtkasse.', 'Farmers and traders at every stall, folks stroll from stall to stall. Stall fees for the town.') },
    platzmarkt: { ort: 'platz', ohne: 'markt', name: L('Krämermarkt am Platz', 'Market on the square'), kosten: 150, dauer: 30, laune: 1, ansehen: 1, laeden: 1, mag: ['essen', 'shopping', 'klatsch'],
      info: L('Ein paar Klapptische vor dem Rathaus – bis es einen echten Wochenmarkt gibt.', 'A few trestle tables outside the town hall – until there is a real market.') },
    parkfest: { ort: 'park', name: L('Parkfest', 'Park festival'), kosten: 300, dauer: 30, laune: 2, ansehen: 2, laeden: 0, mag: ['natur', 'musik', 'tiere'],
      info: L('Musik unter den Bäumen, Kinder auf der Wiese, Familien in Gruppen.', 'Music under the trees, kids on the lawn, families in little groups.') },
    picknick: { ort: 'park', name: L('Picknick im Grünen', 'Picnic in the park'), kosten: 120, dauer: 24, laune: 1, ansehen: 1, laeden: 0, mag: ['natur', 'essen', 'lesen'],
      info: L('Decken, Körbe, Ruhe – klein, günstig, gemütlich.', 'Blankets, baskets, peace and quiet – small, cheap, cosy.') },
    stadtfest: { ort: 'platz', name: L('Stadtfest', 'Town fair'), kosten: 300, dauer: 30, laune: 2, ansehen: 2, laeden: 1, mag: ['klatsch', 'musik', 'trinken'],
      info: L('Die ganze Stadt auf dem Platz – Reden, Musik, Neuigkeiten.', 'The whole town on the square – speeches, music, gossip.') },
    fussballfest: { ort: 'sport', name: L('Fußballfest', 'Football day'), kosten: 350, dauer: 30, laune: 2, ansehen: 2, laeden: 0, mag: ['sport', 'trinken'],
      info: L('Spiel der Stadtmannschaft, Zuschauer am Spielfeldrand.', 'The town team plays, spectators line the pitch.') },
  };
  const INT = { essen: L('Essen', 'food'), shopping: L('Shoppen', 'shopping'), klatsch: L('Tratsch', 'gossip'), natur: L('Natur', 'nature'), musik: L('Musik', 'music'), tiere: L('Tiere', 'animals'), lesen: L('Lesen', 'reading'), trinken: L('Feiern', 'partying'), sport: L('Sport', 'sport') };

  // ---------- Orte finden ----------
  const flGroesste = (typ, min) => { if (!flOn()) return 0; let best = 0, bn = 0; for (const id of FL().liste(typ)) { const f = FL().get(id); if (f && f.n >= (min || 1) && f.n > bn) { bn = f.n; best = id; } } return best; };
  function ortVon(o) { const s = S(); if (!s) return null;
    if (o === 'markt') { const id = flGroesste('markt', 1); return id ? { o, fl: id } : null; }
    if (o === 'sport') { const id = flGroesste('sport', 1); return id ? { o, fl: id } : null; }
    if (o === 'park') { const id = flGroesste('park', 4); if (id) return { o, fl: id }; const b = s.b.find(b => b.t === 'park' && !b.closed); return b ? { o, bid: b.id } : null; }
    if (o === 'platz') { const hp = window.HPLATZ && HPLATZ.ortPlatz(); if (hp) return hp; /* HPLATZ: zuerst Hauptplatz-Fläche (mit Fest-Kern), dann square, dann Rathaus */ const b = s.b.find(b => b.t === 'square' && !b.closed) || s.b.find(b => b.t === 'rathaus'); return b ? { o, bid: b.id } : null; }
    if (o === 'jahrmarkt') { const b = !window.FOGWICK_DEMO && s.b.find(b => b.t === 'jahrmarkt' && !b.closed && !b.ohneWeg && b.betrieb !== 'leer' && b.staff > 0); return b ? { o, bid: b.id } : null; }   /* 33-KRAFT */
    return null; }
  function ortName(r) { if (!r) return ''; try { if (r.fl) { const I = SIM.flInfo(r.fl); return I ? I.name : tx(ORTE[r.o].name); } const b = SIM.bOf(r.bid); if (b && b.t === 'square') return G.name('square'); } catch (e) { /* egal */ } return tx(ORTE[r.o].name); }
  // Stehplätze (gecacht): felder = [[x, y]] Reihenfolge nach Nähe + Lücken, fronten = [[x, y, sx, sy]] Feld vor einem Marktstand, mitte = [x, y] in Feldern
  const CACHE = new Map();
  function schluessel(r) { const s = S(); let k = r.o + ':' + (s.b.length) + ':' + (SIM.terVer | 0) + ':' + (SIM.occVer | 0);
    if (r.fl) { const f = FL().get(r.fl); k += ':f' + r.fl + ':' + (f ? f.n + ',' + f.lv + ',' + f.box + ',' + (f.mp || '') + ',' + JSON.stringify(f.an || 0).length + ',' + (f.q ? f.q.length : 0) : 'x'); }
    else { const b = SIM.bOf(r.bid); k += ':b' + r.bid + ':' + (b ? b.x + ',' + b.y + ',' + (b.rot | 0) : 'x'); } return k; }
  function frei(x, y) { try { return SIM.canWalk ? SIM.canWalk(x, y) : !!SIM.findPath; } catch (e) { return false; } }
  const strasse = (x, y) => { try { return !!(SIM.istStr && SIM.ter && SIM.istStr(SIM.ter(x, y))) || !!(SIM.isRoad && SIM.isRoad(x, y)); } catch (e) { return false; } };
  // Feld = [x, y, sperre (Bit je Viertel qx + 2·qy), hinten (1 = direkt hinter einem Baum → nur wenn nötig)]
  const schild = (x, y) => { try { return !!(window.ORTSSCHILD && ORTSSCHILD.belegt(x - 1, y - 1, 3, 3)); } catch (e) { return false; } };   // Ortsschild + 1 Feld Abstand
  const HOCH = /baum|kiefer|laterne|busch|farn|marktstand|musikecke|brunnen/;
  function platzDaten(r) { const k = schluessel(r), c = CACHE.get(k); if (c) return c; const t0 = performance.now(); const MW = SIM.MW || (FL() && FL().MW) || 64;
    let felder = [], fronten = [], mitte = null, rand = []; const inArea = new Set(), sperre = new Map(), hinten = new Set();
    const sp = (i, m) => sperre.set(i, (sperre.get(i) || 0) | m), hint = (x, y) => { hinten.add(y * MW + x); hinten.add(y * MW + x - 1); hinten.add((y - 1) * MW + x); hinten.add((y - 1) * MW + x - 1); };
    try { for (const o of SIM.objs || []) if (o.block && (o.kind === 'pine' || o.kind === 'dead')) hint(o.x, o.y); } catch (e) { /* egal */ }   // Baumkronen der Landschaft verdecken die Felder dahinter
    const hinterBaum = (x, y) => hinten.has(y * MW + x);
    if (r.fl) { const F = FL(), plan = F.inhalt(r.fl); mitte = F.mittelpunkt(r.fl) || [F.get(r.fl).cx, F.get(r.fl).cy];
      const zellen = F.zellen(r.fl); for (const i of zellen) inArea.add(i);
      if (plan) { for (const g of plan.gross) { if (g.k === 'kern') continue; /* HPLATZ: Fest-Kern bleibt frei */ for (let j = 0; j < g.s; j++) for (let i = 0; i < g.s; i++) sp((g.y + j) * MW + g.x + i, 15); hint(g.x, g.y); }
        for (const t of plan.teile) { if (t.ux != null) { const qx = t.ux & 1, qy = t.uy & 1, i = (t.uy >> 1) * MW + (t.ux >> 1);
            if (HOCH.test(t.k)) { let m = 0; for (let q = 0; q < 4; q++) if ((q & 1) + (q >> 1) <= qx + qy) m |= 1 << q; sp(i, m); if (qx + qy === 0) hint(t.ux >> 1, t.uy >> 1); }   // hohe Dinge: nur Viertel davor bleiben frei
            else sp(i, 1 << (qx + 2 * qy)); }
          else { sp(t.y * MW + t.x, 15); if (HOCH.test(t.k)) hint(t.x, t.y); } } }
      for (const i of zellen) { const x = i % MW, y = (i / MW) | 0, m = sperre.get(i) | 0; if (m !== 15 && frei(x, y)) felder.push([x, y, m, hinten.has(i) ? 1 : 0]); }
      if (plan && r.o === 'markt') { const ok = new Map(felder.map(f => [f[1] * MW + f[0], f])); for (const t of plan.teile) if (t.k === 'marktstand') { for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const f = ok.get((t.y + dy) * MW + t.x + dx); if (f) { fronten.push([f[0], f[1], t.x, t.y, f[2]]); break; } } } }
      // Rand: 1–2 Felder um die Fläche, nur Wiese/Weg (Überlauf bei vielen Gästen)
      const seen = new Set(); for (const i of zellen) { const x = i % MW, y = (i / MW) | 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy, j = Y * MW + X; if (inArea.has(j) || seen.has(j)) continue; seen.add(j); if (frei(X, Y) && !strasse(X, Y) && !(F.at && F.at(X, Y)) && !schild(X, Y) && !hinten.has(j)) rand.push([X, Y, 0, 0]); } } }
    else { const b = SIM.bOf(r.bid), d = b && SIM.DB(b); if (b && d) { mitte = [b.x + d.w / 2, b.y + d.h / 2]; const tuer = SIM.doorOf ? SIM.doorOf(b) : [b.x, b.y + d.h];
        for (let j = -3; j < d.h + 5; j++) for (let i = -3; i < d.w + 5; i++) { if (i >= 0 && i < d.w && j >= 0 && j < d.h) continue; const X = b.x + i, Y = b.y + j, A = flOn() && FL().at ? FL().at(X, Y) : 0;
          if (frei(X, Y) && !strasse(X, Y) && !A && !schild(X, Y) && !hinterBaum(X, Y)) felder.push([X, Y, 0, i < d.w && j < d.h ? 1 : 0]); }   // hinter/neben dem Gebäude (verdeckt) nur wenn nötig
        if (b.t === 'rathaus') mitte = [tuer[0] + 0.5, tuer[1] + 0.5]; } }
    if (!mitte) mitte = [0, 0];
    const dist = f => Math.abs(f[0] + 0.5 - mitte[0]) + Math.abs(f[1] + 0.5 - mitte[1]);
    felder.sort((a, b) => a[3] - b[3] || ((a[0] + a[1]) & 1) - ((b[0] + b[1]) & 1) || dist(a) - dist(b));   // hinter Bäumen zuletzt, Schachbrett zuerst (Lücken), dann Nähe
    rand.sort((a, b) => a[3] - b[3] || ((a[0] + a[1]) & 1) - ((b[0] + b[1]) & 1) || dist(a) - dist(b));
    const d0 = { felder, rand, fronten, mitte, ms: +(performance.now() - t0).toFixed(1) }; CACHE.set(k, d0); if (CACHE.size > 24) CACHE.delete(CACHE.keys().next().value); return d0; }
  // Viertel-Mitte als Fußpunkt; je Feld höchstens 3 Gäste (Reihenfolge 0, 3, 1, 2 = mit Abstand)
  const QOS = [[0, 3, 1, 2], [1, 2, 3, 0], [3, 0, 2, 1], [2, 1, 0, 3]], QP = q => [(q & 1) * 8 + 4, (q >> 1) * 8 + 6];
  const JM_GASSE = [[58, 84], [68, 80], [61, 75], [67, 70], [58, 68], [63, 63], [69, 62], [56, 57], [62, 55], [70, 56], [75, 52], [54, 50], [66, 49], [59, 46], [72, 45], [57, 79], [70, 75], [64, 82], [60, 71], [65, 66], [57, 62], [66, 58], [53, 55], [60, 50], [73, 49], [65, 44], [54, 45], [40, 58], [34, 60], [28, 61], [44, 52], [42, 46], [17, 50], [20, 38], [38, 36]];   // Pixel im Gelände (8×6 Felder), frei von Buden und Fahrgeschäften
  // Punkt im ungedrehten Bau-Bild (Pixel) → Welt, passend zur Drehung des Gebäudes (wie sim.js doorOf)
  function lokal(b, x, y) { const d = G.BDEF[b.t], w = d.w * T, h = d.h * T, q = SIM.rotOf(b), p = q === 1 ? [h - y, x] : q === 2 ? [w - x, h - y] : q === 3 ? [y, w - x] : [x, y]; return [b.x * T + p[0], b.y * T + p[1]]; }
  function slots(r, D) { const out = [], used = new Set(), feld = (f, max, front) => { let n = 0; for (const q of QOS[((f[0] * 7 + f[1] * 13) >>> 0) & 3]) { if (n >= max) break; if ((f[2] | 0) & (1 << q)) continue; const k = f[0] + ',' + f[1] + ',' + q; if (used.has(k)) { n++; continue; } used.add(k); const o = QP(q); out.push({ x: f[0], y: f[1], px: f[0] * T + o[0], py: f[1] * T + o[1], front }); n++; } };
    if (r.o === 'jahrmarkt') { const b = SIM.bOf(r.bid), t = b && SIM.doorOf(b); if (t) for (const q of JM_GASSE) { const [x, y] = lokal(b, q[0], q[1]); out.push({ x: t[0], y: t[1], px: Math.round(x), py: Math.round(y), front: null, innen: b.id }); } }   /* 33-KRAFT: zuerst füllen sich Budengasse und Platz unter den Laternen (Weg führt zum Tor) */
    for (const f of D.fronten) feld([f[0], f[1], f[4]], 2, f);
    for (const f of D.felder) feld(f, 3, null);
    for (const f of D.rand) feld(f, 3, null);
    return out; }

  // ---------- Plan für sim.js startFest ----------
  function artAuto(o) { if (o && o.art && ARTEN[o.art]) return o.art; if (o && o.markt) return ortVon('markt') ? 'wochenmarkt' : 'platzmarkt';
    const s = S(); if (s && s.b.some(b => b.t === 'square' && !b.closed)) return 'stadtfest'; return ortVon('park') ? 'parkfest' : 'stadtfest'; }
  let LAST = null;
  function plan(o) { if (!window.SIM || !S()) return null; const art = artAuto(o), A = ARTEN[art], jmW = !!(o && o.jm && jmGeht(art)), jm = jmW ? ortVon('jahrmarkt') : null; let r = jm || ortVon(A.ort), ersatz = false;   /* 33-KRAFT: gewählter Ort Lantern Fair; abgerissen oder zu → üblicher Ort */
    if (!r && A.ort === 'markt') { r = ortVon('platz'); ersatz = !!r; } if (!r) return null;   // 31-FEST: Ersatzort im Banner sagen   // Markt ohne Fläche → Platz; Park/Sport ohne Ort → kein Fest dort
    const D = platzDaten(r), SL = slots(r, D), name = ortName(r) + (ersatz ? tx(L(' (noch keine Wochenmarkt-Fläche)', ' (no market area yet)')) : jmW && !jm ? tx(L(' (die Lantern Fair ist zu)', ' (the Lantern Fair is closed)')) : '');
    return { art, ort: r.o, fl: r.fl || 0, bid: r.bid || 0, kosten: A.kosten, dauer: A.dauer, name, mitte: D.mitte,
      banner: (jm ? window.t('k33_fo_stapel', { fest: tx(A.name) }) : tx(L('{a} – {o}!', '{a} – {o}!'))).replace('{a}', tx(A.name)).replace('{o}', name),
      ziele(leute) {   // Haushalte zusammen, je Feld bis 3; wer keinen Platz hat, bleibt daheim
        const L0 = leute.slice().sort((a, b) => (a.home | 0) - (b.home | 0) || a.id - b.id), map = new Map(); let inn = null;   /* 33-KRAFT */
        // Plätze feldweise gruppieren, damit ein Haushalt auf einem Feld landet
        let i = 0; for (const p of L0) { if (i >= SL.length) break; const s = SL[i++]; map.set(p.id, { see: 1, x: s.x, y: s.y, fl: r.fl || 0, t: r.fl ? 'fl_' + (FL().get(r.fl) || {}).typ : 'fest', fx: s.px, fy: s.py, front: !!s.front }); if (s.innen) (inn || (inn = new Map())).set(s.px + ',' + s.py, s.innen); }
        let sx = 0, sy = 0; for (const z of map.values()) { sx += z.fx; sy += z.fy; } const nz = map.size || 1;
        LAST = { inn, art, r, D, SL, zentrum: map.size ? [sx / nz / T, sy / nz / T] : D.mitte, belegt: new Map([...map].map(([pid, z]) => [z.fx + ',' + z.fy, pid])), tick: S().tick };
        return map; } }; }

  // ---------- laufend: Feinposition, Markt-Bummel ----------
  function tick() { const s = S(); if (!s || !s.fest || !window.PEOPLE) return; const P = window.PEOPLE;
    for (const p of s.people) { const a = p.act; if (!a || a.type !== 'fest' || p.st !== 'out' || a.fx == null || a.fs) continue; if (LAST && LAST.inn && s.fest.ort === 'jahrmarkt') { const b = LAST.inn.get(a.fx + ',' + a.fy); if (b) { a.innen = b; p.x = a.fx; p.y = a.fy; a.fs = 1; continue; } }   /* 33-KRAFT */
      if (Math.abs(p.x - a.fx) < 14 && Math.abs(p.y - a.fy) < 14) { p.x = a.fx; p.y = a.fy; } a.fs = 1; }
    if (!LAST || s.fest.art !== 'wochenmarkt' && s.fest.art !== 'platzmarkt' || !LAST.D.fronten.length || s.tick === LAST.tick) return; LAST.tick = s.tick;
    const fr = LAST.SL.filter(x => x.front), byId = new Map(s.people.map(p => [p.id, p])), da = p => p && p.act && p.act.type === 'fest' && p.act.fs && p.st === 'out';
    const geh = (p, z) => { const a = p.act; try { P.go(p, { see: 1, x: z.x, y: z.y, fl: LAST.r.fl || 0, t: 'fl_markt' }, { type: 'fest', until: a.until, aussen: 1, fx: z.px, fy: z.py }); } catch (e) { /* egal */ } };
    const freiS = fr.filter(x => !LAST.belegt.has(x.px + ',' + x.py)), weg = s.people.filter(p => da(p) && !fr.some(z => z.px === p.act.fx && z.py === p.act.fy));
    if (freiS.length && weg.length) { const p = weg[(Math.random() * weg.length) | 0], z = freiS[(Math.random() * freiS.length) | 0]; LAST.belegt.delete(p.act.fx + ',' + p.act.fy); LAST.belegt.set(z.px + ',' + z.py, p.id); geh(p, z); return; }
    // alle Stände belegt: ein Kunde geht weiter, ein anderer rückt an den Stand (Tausch)
    const z = fr[(Math.random() * fr.length) | 0], a = z && byId.get(LAST.belegt.get(z.px + ',' + z.py)); if (!da(a) || !weg.length) return; const b = weg[(Math.random() * weg.length) | 0];
    const zb = { x: Math.floor(b.act.fx / T), y: Math.floor(b.act.fy / T), px: b.act.fx, py: b.act.fy }; LAST.belegt.set(z.px + ',' + z.py, b.id); LAST.belegt.set(zb.px + ',' + zb.py, a.id); geh(b, z); geh(a, zb); }
  setInterval(() => { try { tick(); } catch (e) { /* egal */ } }, 450);
  // Wirkung am Ende je Art (zusätzlich zur allgemeinen Fest-Wirkung in sim.js)
  let aktiv = null;
  function hookEvents() { if (!window.G || !G.on || hookEvents.ok) return; hookEvents.ok = 1;
    G.on('event', e => { const s = S(); if (!s) return;
      if (e.type === 'fest' && s.fest) aktiv = { art: s.fest.art, ort: s.fest.ort /* 33-KRAFT */, gaeste: s.people.filter(p => p.act && (p.act.type === 'fest' || p.act.then && p.act.then.type === 'fest')).map(p => p.id) };
      if (e.type === 'festEnd' && aktiv) { const A = ARTEN[aktiv.art], aktiv0 = aktiv; aktiv = null; if (!A) return;
        const da = (A.ansehen - 2) * 10; if (da) s.ansehen = Math.max(0, s.ansehen + da);
        for (const p of s.people) if (p.interests && A.mag.some(m => p.interests.includes(m))) p.mood = Math.max(-10, Math.min(10, p.mood + (aktiv0.ort === 'jahrmarkt' ? 1.25 : 1)));
        if (A.laeden === 2 && LAST && LAST.D.fronten.length) { const g = LAST.D.fronten.length * 12; s.gold += g; const Ld = s.ledger; if (Ld) { Ld.today.s_l_fest = (Ld.today.s_l_fest || 0) + g; Ld.month.s_l_fest = (Ld.month.s_l_fest || 0) + g; } } } }); }
  setTimeout(hookEvents, 0); setInterval(hookEvents, 2000);

  // ---------- Planer im Rathaus ----------
  const vmIds = () => Object.keys(ARTEN).map(a => 'fo_' + a).concat(JM_ARTEN.map(a => 'fo_' + a + '_jm') /* 33-KRAFT */, ['fest', 'markttag']);
  function vorgemerkt() { const VM = window.VORMERK; return !!(VM && vmIds().some(i => VM.has(i))); }
  function zeitOk() { const s = S(); const h = s.time * 24; return h >= 9 && h <= 18; }
  function ruhig() { return !(window.REGIE && (REGIE.busy || REGIE.pending)) && !(window.G && (G.ghost || G.tool)) && !(window.FESTE && FESTE.heute()); }   // 29-FEST: kein Planer-Fest am Kalender-Festtag
  function kamera(pl) { if (!pl || !pl.mitte) return; const x = pl.mitte[0] * T, y = pl.mitte[1] * T;
    if (window.REGIE && REGIE.enabled && G.cine) { try { REGIE.play([['camTo', x, y, Math.min(5, Math.max(G.cine.get().z, 3.5)), 1.6], ['text', pl.banner, 3], ['back', 1.4]], { live: 1 }); return; } catch (e) { /* egal */ } }
    try { G.focus(x, y); } catch (e) { /* egal */ } }
  function starte(art, jm) { const s = S(), o = { art, jm: jm ? 1 : 0 }; if (!s || s.fest || !plan(o)) return false; const ok = G.startFest(o); if (ok) { const pl = plan(o); if (pl && LAST && LAST.zentrum) pl.mitte = LAST.zentrum; kamera(pl); try { window.SND && SND.play && SND.play('brief'); } catch (e) { /* egal */ } } return ok; }
  if (window.VORMERK) for (const a in ARTEN) VORMERK.def('fo_' + a, { titel: L(ARTEN[a].name.de, ARTEN[a].name.en), kosten: () => ARTEN[a].kosten, kann: () => zeitOk() && !S().fest && ruhig() && !!plan({ art: a }), los: () => starte(a) });
  if (window.VORMERK) for (const a of JM_ARTEN) VORMERK.def('fo_' + a + '_jm', { titel: L(ARTEN[a].name.de + ' (Lantern Fair)', ARTEN[a].name.en + ' (Lantern Fair)'), kosten: () => ARTEN[a].kosten, kann: () => zeitOk() && !S().fest && ruhig() && !!plan({ art: a, jm: 1 }), los: () => starte(a, 1) });   /* 33-KRAFT */
  function verfuegbar(a) { const A = ARTEN[a]; if (A.ohne && ortVon(A.ohne)) return false; return true; }
  function eig(A, n, jm) { const st = k => '+'.repeat(k) || '–'; const mag = A.mag.map(m => tx(INT[m] || L(m, m))).join(', ');
    return [A.kosten + '\u00a0G', Math.round(A.dauer / 6) + '\u00a0' + tx(L('Std.', 'h')), tx(L('Laune ', 'Mood ')) + st(A.laune) + (jm ? tx(L(' (+25\u00a0%)', ' (+25%)')) : ''), tx(L('Ansehen ', 'Renown ')) + st(A.ansehen), A.laeden ? tx(L('Läden ', 'Shops ')) + st(A.laeden) : '', n ? tx(L('bis {n} Gäste', 'up to {n} guests')).replace('{n}', n) : '', tx(L('mögen: ', 'liked by: ')) + mag].filter(Boolean).join(' · '); }
  function planer() { const ui = window.ui; if (!ui || !ui._sheet) return false; if (window.FKUI && FKUI.zeige()) return true; /* HPLATZ: Reiter „Jahr“ zuerst */ const s = S(), nacht = !zeitOk(), VM = window.VORMERK, lauf = !!s.fest, fh = window.FESTE && FESTE.heute(), vm = vorgemerkt();   // 29-FEST: fh = heute ist ein Kalender-Fest
    let h = '<h2>' + esc(tx(L('Fest planen', 'Plan a festival'))) + '</h2>' + (window.FKUI ? FKUI.tabs('jetzt') : '') /* HPLATZ */ + '<div class="body kfo">';
    h += '<p class="mut sm">' + esc(tx(lauf ? L('Gerade läuft schon ein Fest.', 'A festival is already on.') : nacht ? L('Feste beginnen tagsüber (9–18 Uhr). Jetzt wird für morgen 9 Uhr vorgemerkt – sofort bezahlt, jederzeit stornierbar.', 'Festivals start by day (9 am–6 pm). Booking now for 9 am tomorrow – paid now, cancel any time.') : L('Wähle einen Ort und was dort passieren soll.', 'Pick a place and what should happen there.'))) + '</p>';
    if (VM) for (const v of (s.vormerk || [])) if (vmIds().includes(v.id)) h += '<div class="kfo-vm"><span>' + esc(VM.zeilen()[(s.vormerk || []).indexOf(v)] || VM.titel(v.id)) + '</span><button class="ghost" data-storno="' + esc(v.id) + '">' + esc(tx(L('Stornieren', 'Cancel'))) + '</button></div>';
    if (fh && window.FESTTXT) h += '<p class="mut sm">' + esc(tx(FESTTXT.planerHeute).replace('{fest}', fh)) + '</p>'; if (window.FESTE) h += FESTE.planerHtml();   // 29-FEST: Feste im Jahr
    for (const o of (S().b.some(b => b.t === 'jahrmarkt') ? ['markt', 'park', 'platz', 'jahrmarkt', 'sport'] : ['markt', 'park', 'platz', 'sport'])) { const jm = o === 'jahrmarkt', r = ortVon(o), arten = Object.keys(ARTEN).filter(a => (jm ? jmGeht(a) : ARTEN[a].ort === o) && verfuegbar(a));   /* 33-KRAFT: Lantern Fair als Ort */
     
      if (!arten.length && r) continue;
      const on = tx(ORTE[o].name), nn = r ? ortName(r) : ''; h += '<div class="kfo-ort' + (r ? '' : ' aus') + '"><b>' + esc(on) + (nn && nn !== on ? ' – ' + esc(nn) : '') + '</b>';
      if (!r) { h += '<small>' + esc(tx(ORTE[o].need)) + '</small></div>'; continue; }
      if (jm) h += '<small>' + esc(window.t('k33_fo_hint')) + '</small>';   /* 33-KRAFT */
      let n = 0; try { n = slots(r, platzDaten(r)).length; } catch (e) { n = 0; }
      for (const a of arten) { const A = ARTEN[a], arm = s.gold < A.kosten, dis = lauf || vm || arm || !!fh;
        h += '<div class="kfo-art"><div><b>' + esc(tx(A.name)) + '</b><small>' + esc(tx(A.info)) + '</small><small class="kfo-eig">' + esc(eig(A, Math.min(n, s.people.length), jm)) + '</small></div><button class="pri" data-art="' + a + (jm ? ':jm' : '') + '"' + (dis ? ' disabled' : '') + '>' + esc(tx(arm ? L('zu wenig Geld', 'not enough money') : nacht ? L('Für morgen vormerken', 'Book for tomorrow') : L('Starten', 'Start'))) + '</button></div>'; }
      h += '</div>'; }
    h += '</div>'; const el = ui._sheet('festplan', h, null, 'kfit kpost'); if (window.FESTE) FESTE.planerBind(el); if (window.FKUI) FKUI.nachJetzt(el); /* HPLATZ */   // 29-FEST
    el.querySelectorAll('[data-art]').forEach(b => b.onclick = () => { const [a, jm] = b.dataset.art.split(':'); if (nacht) { if (VM && VM.add('fo_' + a + (jm ? '_jm' : ''))) ui.close(); return; } ui.close(); setTimeout(() => starte(a, jm), 60); });
    el.querySelectorAll('[data-storno]').forEach(b => b.onclick = () => { VM && VM.storno(b.dataset.storno); planer(); });
    return true; }
  { const st = document.createElement('style'); st.textContent = '.kfo{display:flex;flex-direction:column;gap:8px}.kfo-ort{border:2px solid rgba(90,64,40,.35);border-radius:8px;padding:6px 8px;display:flex;flex-direction:column;gap:6px}.kfo-ort.aus{opacity:.55}.kfo-ort>small{font-size:13px}.kfo-art{display:flex;gap:8px;align-items:center;justify-content:space-between}.kfo-art>div{display:flex;flex-direction:column;min-width:0}.kfo-art small{font-size:13px;line-height:1.25}.kfo-eig{opacity:.8}.kfo-art button,.kfo-vm button{min-height:44px;min-width:96px;flex:0 0 auto}.kfo-vm{display:flex;gap:8px;align-items:center;justify-content:space-between}#sheet .kfo>p.mut{margin:0 56px 0 0!important;padding-right:0}@media (max-width:520px){.kfo-art{flex-direction:column;align-items:stretch;gap:4px}.kfo-art button{width:100%}}'; document.head.appendChild(st); }
  function ortText(art, jm) { const A = ARTEN[artAuto({ art })]; if (jm && jmGeht(art)) { const j = ortVon('jahrmarkt'); if (j) return ortName(j); } let r = ortVon(A.ort); if (!r && A.ort === 'markt') r = ortVon('platz'); return r ? ortName(r) : ''; }
  window.FESTORT = { lokal, jmGeht, ortText, ARTEN, ORTE, plan, planer, starte, vorgemerkt, ortVon, platzDaten, slots, tick, get last() { return LAST; } };
})();
