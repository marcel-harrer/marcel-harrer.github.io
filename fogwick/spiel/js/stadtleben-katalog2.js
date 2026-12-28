// STADTLEBEN-KATALOG 2: Etappen S2 („Räder“) und S3 („Jahreslauf und Tiere“) als Daten. Agent AUTOR. NICHT eingebunden (Entwurf).
// Format genau wie stadtleben-katalog.js: nr, id, g, col, ic, cat, cool, w, ev/evOnly/evOk, main, ruf, bun, name, doing, when, cast, steps, line, res, fin, antrag.
// Neu ist nur das Feld demo (true = darf in der Demo laufen, false = erst Vollversion, weil es Kapitel 2/3 vorgreift).
// FAHRZEUGE: solange es fahrzeuge.js nicht gibt, sind Fahrzeuge Requisiten mit { veh: 1 } und fahren mit dem Befehl 'move'
//   (Helfer vin/vout unten: kommt die Straße entlang, hält am Bordstein 'vAt', fährt weiter nach 'vOut'). Blickrichtung o.dir = 0 rechts, 1 unten, 2 oben, 3 links.
//   Ohne Straße vor dem Haus startet eine Fahrzeug-Szene nicht (curb() gibt null). Kein Unfall, kein Stau, keine Kosten (Grundkonzept 15).
// STATISTEN (B.stat) mit neuen Looks als Name: traeger, fahrer, muell, hebamme, sani, tourist, guide, trucker, kostuem (in stadtleben.js LOOKS eintragen).
// NEUE MELDUNGEN aus sim.js/momente.js (ev): birth {mother, father} · leaving {people, why} (VOR dem Wegzug) · snowStart · fogMorning · heat · shopTrouble {b, p} · closing {b, p} · vacant {b} · petNew {p} · petLost · festSoon {b} · collapse {p}.
// NEUE Blasen: baby, kalt, heiss, eis, schnee; pbub: stop, rutsch, schief, zeigen, karte. NEUE fx: rice, dust, water, bluelight, snowball, foam, zzz, heat. Alles Weitere: Requisiten-Liste.md.
(function () {
  'use strict';
  const L = (de, en) => ({ de, en });
  const has = (p, t) => (p.traits || []).includes(t), likes = (p, i) => (p.interests || []).includes(i);
  const kid = p => p.age >= 5 && p.age <= 12, adult = p => p.age >= 18;
  const street = t => t === 4 || t === 5;
  function mk(H, F, sp, roles, more) {
    const tx = Math.floor(F.at[0] / 16), ty = Math.floor(F.at[1] / 16), dS = street(SIM.ter(tx, ty)), oS = street(SIM.ter(tx + F.o[0], ty + F.o[1]));
    const map = a => dS ? -0.36 + Math.max(-0.4, a) * 0.24 : oS ? Math.min(a, 1.6) * 0.55 : a;
    const B = Object.assign({ at: F.at.slice(), o: F.o, s: F.s, sp: { door: F.at.slice() }, roles: roles || {}, b: F.b }, more || {});
    if (dS) B.at = H.spot(F, -0.3, 0);
    for (const k in sp) B.sp[k] = H.fix(H.spot(F, map(sp[k][0]), sp[k][1]), F); return B;
  }
  const homeF = (H, p) => { const h = H.homeOf(p); return h ? H.front(h) : null; };
  const bname = b => { try { return SIM.nm(b.t); } catch (e) { return ''; } };
  const HOMES = () => Object.keys(G.BDEF).filter(k => G.BDEF[k].cap && !G.BDEF[k].decor), SHOPS = () => Object.keys(G.BDEF).filter(k => G.BDEF[k].lease);
  const sat = H => !!(H.cal && H.cal.wd === 5), sun = H => !!(H.cal && H.cal.wd === 6);
  const fol = (H, k) => H.sl.fol[k] || (H.sl.fol[k] = {});
  const bF = (H, types, f) => { const c = []; for (const b of H.blds(types)) { if (f && !f(b)) continue; const F = H.front(b); if (F) c.push({ at: F.at, F, b }); } return H.choose(c); };
  const anyHome = (H, f) => { const c = []; for (const p of H.people) { if (!H.free(p) || (f && !f(p))) continue; const F = homeF(H, p); if (F) c.push({ at: F.at, p, F }); } return H.choose(c); };
  const mate = (H, p, f) => H.people.find(q => q !== p && q.home === p.home && H.free(q) && (!f || f(q)));
  const DIR = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1]; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 3) : (dy > 0 ? 1 : 2); };
  // Bordstein: nächstes Straßenfeld vor der Tür, dazu Einfahrt/Ausfahrt entlang der Straße (bis n Felder)
  function curb(H, F, n) {
    const t0 = [Math.floor(F.at[0] / 16), Math.floor(F.at[1] / 16)]; let st = null;
    for (let a = 0; a <= 3 && !st; a++) { const x = t0[0] + F.o[0] * a, y = t0[1] + F.o[1] * a; if (street(SIM.ter(x, y))) st = [x, y]; } if (!st) return null;
    const run = d => { let k = 0; while (k < (n || 7) && street(SIM.ter(st[0] + d[0] * (k + 1), st[1] + d[1] * (k + 1)))) k++; return k; };
    const ax = [F.s, F.o].map(d => [d, run(d), run([-d[0], -d[1]])]).sort((p, q) => (q[1] + q[2]) - (p[1] + p[2]))[0]; if (ax[1] + ax[2] < 3) return null;
    const px = k => [(st[0] + ax[0][0] * k) * 16 + 8, (st[1] + ax[0][1] * k) * 16 + 8], bk = ax[2] ? -1 : 1;
    return { vAt: px(0), vIn: px(-ax[2]), vOut: px(ax[1]), vB: px(bk * 1.3), vC: px(bk * 2.6), vMid: px(Math.round((ax[1] - ax[2]) / 2)) };
  }
  // Bindung mit Straße: wie mk, dazu die Fahrzeug-Orte vIn, vAt, vOut, vB, vC (zweites/drittes Fahrzeug dahinter), vMid
  function rd(H, F, sp, roles, more, n) { const C = curb(H, F, n); if (!C) return null; const B = mk(H, F, sp, roles, more); Object.assign(B.sp, C); return B; }
  // Fahrzeug-Befehle (ergeben normale Schritt-Zeilen)
  const turn = (id, a, b) => ['call', (B, H, I) => { const pr = I.props.get(id), p = B.sp[a], q = B.sp[b]; if (pr && p && q && (p[0] !== q[0] || p[1] !== q[1])) pr.o.dir = DIR(p, q); }];
  const vin = (id, art, o, d, at) => [['prop', id, art, 'vIn', Object.assign({ veh: 1, run: 1 }, o)], turn(id, 'vIn', at || 'vAt'), ['move', id, at || 'vAt', d || 4], ['wait', d || 4], ['set', id, 'run', 0]];
  const vout = (id, d, from) => [['set', id, 'run', 1], turn(id, from || 'vAt', 'vOut'), ['move', id, 'vOut', d || 4], ['wait', d || 4], ['unprop', id]];
  const when = (f, steps) => [['if', f, steps.length]].concat(steps);   // Schritte nur, wenn f(B, H, I) stimmt
  const moodAll = (B, H, I, d) => { for (const r in I.roles) H.mood(I.roles[r], d); };

  const LIST = [
    // =====================================================================================================
    // S2 „Räder“ – alles, was fährt
    // =====================================================================================================
    { nr: 1, id: 'umzug', g: 'S', col: 'blau', ic: 'kiste', cat: 'familie', cool: 0.2, w: 1, ev: ['movein', 'moved'], evOnly: true, demo: true, ruf: { gemuetlich: 0.3 },
      bun: L('{n} Umzüge heute', '{n} moves today'),
      name: L('Umzugswagen', 'Moving van'), doing: { a: L('zieht gerade ein', 'moving in'), b: L('zieht gerade ein', 'moving in'), '*': L('schaut den neuen Nachbarn zu', 'watching the new neighbors') },
      evOk: e => !!(e.home || (e.people && e.people.length)),
      cast(H, seed) { let home = seed && seed.home, fam = seed && (seed.members || seed.people); if (!home && fam && fam[0]) home = H.homeOf(fam[0]);
        if (!home) { const ch = anyHome(H, adult); if (!ch) return null; home = H.homeOf(ch.p); } const F = H.front(home); if (!F) return null;
        fam = H.people.filter(p => p.home === home.id && H.free(p)).sort((a, b) => b.age - a.age); if (!fam.length) return null;
        const B = rd(H, F, { box: [0.55, 0.75], sofa: [1.0, -0.7], lamp: [0.6, 1.35], a: [0.3, -0.35], b: [0.35, 0.3], n0: [0.9, 2.3], n1: [1.2, -2.2] }, fam[1] ? { a: fam[0], b: fam[1] } : { a: fam[0] }); if (!B) return null;
        B.stat = { m0: { look: 'traeger', at: B.sp.vAt }, m1: { look: 'traeger', at: B.sp.vAt } }; return B; },
      steps: [...vin('lk', 'truck', { liv: 'move' }, 5), ['sfx', 'bremse', 0.4], ['set', 'lk', 'open', 1], ['go', 'a', 'a', { nowait: 1, face: 'out' }], ['go', 'b', 'b', { nowait: 1, face: 'out' }],
        ['prop', 'c0', 'crate', '@m0', { hold: 1 }], ['go', 'm0', 'box'], ['unprop', 'c0'], ['prop', 'c1', 'crate', 'box', { n: 1 }], ['prop', 'lp', 'floorlamp', '@m1', { hold: 1 }], ['go', 'm1', 'lamp'], ['unprop', 'lp'], ['prop', 'lp2', 'floorlamp', 'lamp'],
        ['go', 'm0', 'vAt', { nowait: 1 }], ['go', 'm1', 'vAt'], ['prop', 'sf', 'sofa', '@m0', { hold: 1, two: 'm1' }], ['go', 'm0', 'sofa', { nowait: 1 }], ['go', 'm1', 'sofa'], ['unprop', 'sf'], ['prop', 'sf2', 'sofa', 'sofa'],
        ['extras', 'x', 2, ['n0', 'n1'], { r: 9, f: adult, face: 'a' }], ['bub', 'x0', 'frage'], ['wait', 1.5], ['face', 'a', 'x0'], ['bub', 'a', 'nett'], ['bub', 'x0', 'lachen'], ['wait', 2],
        ['set', 'c1', 'n', 3], ['bub', 'b', 'herz'], ['wait', 2], ['move', 'sf2', 'door', 2.5], ['wait', 2.5], ['unprop', 'sf2'], ['unprop', 'lp2'], ['unprop', 'c1'],
        ['go', 'm0', 'vAt', { nowait: 1 }], ['go', 'm1', 'vAt'], ['fade', 'm0'], ['fade', 'm1'], ['set', 'lk', 'open', 0], ['call', (B, H, I) => { if (I.roles.x0) H.rel(B.roles.a, I.roles.x0, 6); }], ['rel', 'x0'], ['rel', 'x1'], ...vout('lk', 5), ['rel', 'a', { home: 1 }], ['rel', 'b', { home: 1 }]],
      line: B => L('Familie ' + B.roles.a.last + ' zieht ein – der Umzugswagen ist da', 'The ' + B.roles.a.last + ' family is moving in – the van has arrived'),
      res: () => L('Sofa drin, Stehlampe heil, die Nachbarn kennen schon die Vornamen', 'Sofa in, floor lamp in one piece, the neighbors already know the first names'),
      fin(B, H) { H.mood(B.roles.a, 1.2); H.herz(0.2); } },

    { nr: 2, id: 'lieferung', g: 'T', ic: 'tupfer', cat: 'routine', cool: 0.3, w: 1, demo: true, ruf: { fleissig: 0.6 },
      name: L('Lieferwagen zu den Läden', 'Delivery van'), doing: { a: L('nimmt die Ware an', 'taking in the delivery') },
      when: H => H.hour >= 5.5 && H.hour < 8.5 && H.cal && H.cal.wd < 6,
      cast(H) { const ch = bF(H, SHOPS()); if (!ch) return null; const w = H.workers(ch.b).find(p => H.free(p, { work: ch.b.id })); const B = rd(H, ch.F, { own: [0.1, 0.4], cart: [0.5, -0.4] }, w ? { a: w } : {}); if (!B) return null; B.stat = { d: { look: 'fahrer', at: B.sp.vAt } }; return B; },
      steps: [...vin('v', 'van', { liv: 'ware' }, 4), ['set', 'v', 'open', 1], ['prop', 'ct', 'handcart', '@d', { hold: 1, n: 3 }], ['go', 'd', 'cart'], ['go', 'a', 'own', { face: 'out' }], ['bub', 'a', 'nett'], ['go', 'd', 'door'], ['set', 'ct', 'n', 0], ['sfx', 'ladenglocke', 0.4], ['wait', 1.5],
        ['go', 'd', 'vAt'], ['unprop', 'ct'], ['fade', 'd'], ['set', 'v', 'open', 0], ['rel', 'a', { into: 'b' }], ...vout('v', 4)] },

    { nr: 4, id: 'muell', g: 'T', ic: 'tupfer', cat: 'routine', cool: 6, w: 1, demo: true,
      name: L('Müllabfuhr', 'Bin lorry'),
      when: H => H.cal && H.cal.wd === 1 && H.hour >= 6.5 && H.hour < 10 && H.pop >= 12,
      cast(H) { const ch = bF(H, HOMES()); if (!ch) return null; const B = rd(H, ch.F, { bin: [1.4, 0.6], bin2: [1.4, -0.9] }, {}, null, 9); if (!B) return null; B.stat = { m: { look: 'muell', at: B.sp.vIn } }; return B; },
      steps: [['prop', 'b0', 'bin', 'bin'], ['prop', 'b1', 'bin', 'bin2'], ...vin('v', 'binlorry', { riders: 2 }, 6), ['go', 'm', 'bin'], ['move', 'b0', 'vAt', 1.2], ['wait', 1.4], ['set', 'v', 'tip', 1], ['sfx', 'klappern', 0.4], ['wait', 1.2], ['set', 'v', 'tip', 0], ['move', 'b0', 'bin', 1.2],
        ['go', 'm', 'bin2'], ['move', 'b1', 'vAt', 1.2], ['wait', 1.4], ['set', 'v', 'tip', 1], ['wait', 1.2], ['set', 'v', 'tip', 0], ['move', 'b1', 'bin2', 1.2], ['go', 'm', 'vAt'], ['fade', 'm'], ...vout('v', 6), ['unprop', 'b0'], ['unprop', 'b1']] },

    { nr: 7, id: 'autowaschen', g: 'T', ic: 'tupfer', cool: 1, w: 0.7, demo: true, ruf: { schick: 0.4 },
      name: L('Auto waschen', 'Washing the car'), doing: { a: L('wäscht das Auto', 'washing the car'), k: L('hilft beim Autowaschen (mit dem Schlauch)', 'helping wash the car (with the hose)') },
      when: H => sat(H) && H.hour >= 9 && H.hour < 16 && !H.rain && H.season <= 2,
      cast(H) { const ch = anyHome(H, p => adult(p) && p.auto); if (!ch) return null; const k = mate(H, ch.p, kid); return rd(H, ch.F, { a: [1.3, -0.5], k: [1.3, 0.9], bk: [1.2, -1.0] }, k ? { a: ch.p, k } : { a: ch.p }); },
      steps: [['prop', 'car', 'car', 'vAt', { veh: 1, liv: 'own', parked: 1 }], ['prop', 'bk', 'bucket', 'bk'], ['go', 'a', 'a', { nowait: 1 }], ['go', 'k', 'k', { nowait: 1 }], ['waitgo'], ['face', 'a', 'vAt'], ['face', 'k', 'vAt'],
        ['prop', 'sp', 'sponge', '@a', { hold: 1 }], ['fx', 'foam', 'vAt', { dz: 4, dur: 8 }], ['wait', 4], ['prop', 'hs', 'hose', '@k', { hold: 1 }], ['fx', 'water', '@k', { to: 'vAt', dz: 5, dur: 2 }], ['wait', 2],
        ['face', 'k', 'a'], ['fx', 'water', '@k', { to: '@a', dz: 5, dur: 1.2 }], ['fx', 'splash', '@a', { dur: 0.8 }], ['bub', 'k', 'lachen'], ['wait', 1], ['bub', 'a', 'naja'], ['wait', 1.5], ['bub', 'a', 'lachen'], ['fx', 'sparkle', 'vAt', { dz: 5, dur: 2.5 }], ['wait', 3],
        ['unprop', 'sp'], ['unprop', 'hs'], ['unprop', 'bk'], ['unprop', 'car']],
      fin(B, H) { H.mood(B.roles.a, 0.6); if (B.roles.k) { H.mood(B.roles.k, 1); H.rel(B.roles.a, B.roles.k, 3); } } },

    { nr: 139, id: 'waschstrasse', g: 'T', ic: 'tupfer', cool: 1, w: 0.7, demo: true, ruf: { schick: 0.5 },
      name: L('Samstag an der Waschstraße', 'Saturday at the car wash'),
      when: H => sat(H) && H.hour >= 9 && H.hour < 17 && !H.rain,
      cast(H) { const ch = bF(H, ['carwash']); if (!ch) return null; return rd(H, ch.F, {}, {}); },
      steps: [...vin('c0', 'car', { liv: 1, dirty: 1 }, 3.5), ['prop', 'c1', 'car', 'vB', { veh: 1, liv: 3, dirty: 1 }], turn('c1', 'vIn', 'vAt'), ['fx', 'foam', 'door', { dz: 6, dur: 6 }], ['sfx', 'buersten', 0.35], ['move', 'c0', 'door', 2], ['wait', 4],
        ['set', 'c0', 'dirty', 0], ['move', 'c0', 'vAt', 2], ['wait', 2], ['fx', 'sparkle', 'vAt', { dz: 5, dur: 2 }], ...vout('c0', 3.5), ['move', 'c1', 'vAt', 1.5], ['wait', 5], ['unprop', 'c1']] },

    { nr: 15, id: 'hochzeit', g: 'S', col: 'gelb', ic: 'ring', cat: 'familie', cool: 1, w: 1, main: 'b', demo: true, ruf: { gemuetlich: 0.5, lebendig: 0.5 },
      name: L('Hochzeitszug', 'Wedding procession'), doing: { a: L('heiratet heute', 'getting married today'), b: L('heiratet heute', 'getting married today'), '*': L('wirft Reis bei der Hochzeit', 'throwing rice at the wedding') },
      when: H => (sat(H) || sun(H)) && H.hour >= 10.5 && H.hour < 16,
      cast(H) { const vs = (H.sl.fol.verlobt || []).filter(v => H.day - v.d >= 2), c = []; for (const v of vs) { const a = H.byId(v.a), b = H.byId(v.b); if (!a || !b || !window.ALTER || !ALTER.adultPair(a, b) || !H.free(a) || !H.free(b)) continue; const pl = H.blds(['chapel'])[0] || H.blds(['rathaus'])[0]; const F = pl && H.front(pl); if (F) c.push({ at: F.at, a, b, F, v }); }
        const ch = H.choose(c); if (!ch) return null; return rd(H, ch.F, { A: [0.5, -0.35], B: [0.5, 0.35], g0: [1.1, -1.2], g1: [1.1, 1.2], g2: [1.6, -1.9], g3: [1.6, 1.9] }, { a: ch.a, b: ch.b }, { v: ch.v, wet: H.rain, feier: (H.sl.fol.feier || {})[ch.a.id] || 'wirt' }, 10); },
      steps: [['extras', 'x', 4, ['g0', 'g1', 'g2', 'g3'], { r: 18, f: p => p.age >= 6, face: 'door' }], ['sfx', 'glocke', 0.6], ['prop', 'vl', 'veil', '@b', { hold: 1 }], ['prop', 'bq', 'bouquet', '@b', { hold: 1 }], ['prop', 'th', 'tophat', '@a', { hold: 1 }],
        ['go', 'a', 'A', { nowait: 1, face: 'out' }], ['go', 'b', 'B', { nowait: 1, face: 'out' }], ['waitgo'],
        ...when(B => B.wet, [['prop', 'u0', 'umbrella', '@a', { v: 0 }], ['prop', 'u1', 'umbrella', '@x0', { v: 2 }], ['prop', 'u2', 'umbrella', '@x1', { v: 4 }]]),
        ['fx', 'rice', 'A', { dz: 9, dur: 3 }], ['fx', 'rice', 'B', { dz: 9, dur: 3 }], ['bub', 'x0', 'lachen'], ['bub', 'x1', 'herz'], ['wait', 1.5], ['fx', 'flash', 'g2', { dz: 9, dur: 0.6 }], ['bub', 'a', 'herz'], ['bub', 'b', 'verknallt'], ['fx', 'hearts', 'B', { dz: 9.5, dur: 3 }], ['wait', 3],
        ['unprop', 'bq'], ['fx', 'arc', '@b', { to: 'g3', dz: 8, tz: 6, dur: 0.9, c: 'b' }], ['wait', 1], ['bub', 'x3', 'lachen'], ['wait', 1.2],
        ...when(B => !B.wet, [['prop', 'c0', 'car', 'vAt', { veh: 1, liv: 'white', deco: 1, cans: 1 }], ['prop', 'c1', 'car', 'vB', { veh: 1, liv: 2, deco: 1 }], ['prop', 'c2', 'car', 'vC', { veh: 1, liv: 4, deco: 1 }], turn('c0', 'vAt', 'vOut'), turn('c1', 'vAt', 'vOut'), turn('c2', 'vAt', 'vOut'),
          ['go', 'a', 'vAt', { nowait: 1 }], ['go', 'b', 'vAt'], ['set', 'c0', 'pair', 1], ['sfx', 'hupe', 0.5], ['set', 'c0', 'run', 1], ['move', 'c0', 'vOut', 7], ['wait', 0.9], ['set', 'c1', 'run', 1], ['move', 'c1', 'vOut', 7], ['sfx', 'hupe', 0.4], ['wait', 0.9], ['set', 'c2', 'run', 1], ['move', 'c2', 'vOut', 7], ['wait', 7], ['unprop', 'c0'], ['unprop', 'c1'], ['unprop', 'c2']]),
        ['unprop', 'vl'], ['unprop', 'th'], ['call', (B, H, I) => { for (const r of ['x0', 'x1', 'x2', 'x3']) if (I.roles[r]) { H.mood(I.roles[r], 1.5); H.rel(B.roles.a, I.roles[r], 4); H.mem(I.roles[r], 'hochzeit', { a: B.roles.a.id, b: B.roles.b.id }); } }], ['rel', 'x0'], ['rel', 'x1'], ['rel', 'x2'], ['rel', 'x3'], ['wait', 2]],
      line: B => L(B.roles.a.first + ' und ' + B.roles.b.first + ' heiraten – gleich fliegt der Reis', B.roles.a.first + ' and ' + B.roles.b.first + ' are getting married – rice at the ready'),
      res: B => B.feier === 'wirt' ? L('Jetzt wird im Wirtshaus gefeiert', 'Now the party moves to the inn') : L('Jetzt wird auf dem Platz gefeiert', 'Now the party moves to the square'),
      fin(B, H) { const f = H.sl.fol; f.verlobt = (f.verlobt || []).filter(v => v !== B.v && !(v.a === B.roles.a.id && v.b === B.roles.b.id)); (f.ehe || (f.ehe = [])).push({ a: B.roles.a.id, b: B.roles.b.id, d: H.day }); H.rel(B.roles.a, B.roles.b, 20); H.mood(B.roles.a, 3); H.mood(B.roles.b, 3); H.herz(B.feier === 'wirt' ? 1 : 2); } },

    { nr: 16, id: 'geburt', g: 'S', col: 'gelb', ic: 'storch', cat: 'familie', cool: 0.3, w: 1, ev: ['birth'], evOnly: true, main: 'p', demo: true,
      name: L('Ein Kind kommt zur Welt', 'A baby is on the way'), doing: { m: L('bekommt ein Kind', 'having a baby'), p: L('ist furchtbar nervös', 'terribly nervous'), '*': L('drückt die Daumen', 'keeping fingers crossed') },
      evOk: e => !!e.mother,
      cast(H, seed) { let m = seed && seed.mother, p = seed && seed.father; if (!m) { const ch = anyHome(H, q => q.age >= 20 && q.age <= 40 && !!mate(H, q, adult)); if (!ch) return null; m = ch.p; } if (!p) p = mate(H, m, adult); const F = homeF(H, m); if (!F || !H.free(m)) return null;
        const amb = H.blds(['arzt']).length > 0, roles = p && H.free(p) ? { m, p } : { m }, sp = { m: [0.3, 0], p: [0.6, 0.7], pa: [1.1, -0.4], pb: [1.1, 1.0], n0: [1.3, 2.2], hv: [3.2, -1.5] }; let B = amb ? rd(H, F, sp, roles, { amb: 1 }) : null;
        if (!B) { B = mk(H, F, sp, roles, { amb: 0 }); B.stat = { h: { look: 'hebamme', at: B.sp.hv } }; } else B.stat = { s: { look: 'sani', at: B.sp.vIn } }; return B; },
      steps: [['go', 'p', 'pa', { nowait: 1 }], ['bub', 'p', 'angst'],
        ...when(B => !!B.amb, [...vin('v', 'ambulance', { light: 1 }, 4), ['fx', 'bluelight', 'vAt', { dz: 9, dur: 14 }], ['go', 's', 'm'], ['go', 'm', 'm', { face: 'out' }], ['bub', 'm', 'nett'], ['go', 'm', 'vAt', { nowait: 1 }], ['go', 's', 'vAt'], ['fade', 's'], ['rel', 'm', { away: 1 }], ['pace', 'p', 'pa', 'pb', 2], ['wait', 3], ['go', 'p', 'vAt', { run: 1 }], ...vout('v', 4)]),
        ...when(B => !B.amb, [['prop', 'hb', 'bike', '@h', { hold: 1, ride: 1 }], ['prop', 'bg', 'docbag', '@h', { hold: 1 }], ['go', 'h', 'm', { run: 1 }], ['unprop', 'hb'], ['bub', 'h', 'nett'], ['go', 'h', 'door'], ['unprop', 'bg'], ['fade', 'h'], ['rel', 'm', { home: 1 }], ['pace', 'p', 'pa', 'pb', 4], ['wait', 7]]),
        ['extras', 'x', 1, ['n0'], { r: 9, f: adult, face: 'door' }], ['bub', 'x0', 'frage'], ['wait', 2], ['sfx', 'baby', 0.4], ['fx', 'sparkle', 'door', { dz: 10, dur: 3 }], ['bub', 'p', 'baby'], ['wait', 1.5], ['bub', 'x0', 'herz'], ['fx', 'hearts', '@p', { dz: 9.5, dur: 3 }], ['wait', 3], ['rel', 'x0'],
        ['call', (B, H) => { const p = B.roles.p || B.roles.m; H.sl.pend.push({ nr: 140, at: H.day + G.S.time + 0.8, a: B.roles.m.id }); H.sl.pend.push({ nr: 134, at: H.day + G.S.time + 2, a: p.id, m: B.roles.m.id }); }]],
      line: B => L('Bei Familie ' + B.roles.m.last + ' ist es so weit', 'It’s time at the ' + B.roles.m.last + ' house'),
      res: () => L('Alles gut gegangen – Fogwick hat einen Bewohner mehr', 'All went well – Fogwick has one more resident'),
      fin(B, H) { H.mood(B.roles.m, 3); if (B.roles.p) { H.mood(B.roles.p, 3); H.rel(B.roles.m, B.roles.p, 10); } H.herz(0.5); } },

    { nr: 140, id: 'strampler', g: 'T', ic: 'tupfer', cool: 0, w: 1, evOnly: true, demo: true, ruf: { gemuetlich: 0.5 },
      name: L('Strampler an der Leine', 'Rompers on the line'), doing: { n: L('bringt Kuchen für die junge Familie', 'bringing cake for the new family') },
      cast(H, seed) { const m = seed && seed.a ? H.byId(seed.a) : (anyHome(H, adult) || {}).p; const F = m && homeF(H, m); if (!F) return null; const n = H.near(F.at, 10, q => adult(q) && q.home !== m.home, 1)[0]; return mk(H, F, { ln: [0.2, 1.3], n: [0.5, 0.2] }, n ? { n } : {}); },
      steps: [['prop', 'ln', 'line', 'ln', { baby: 1 }], ['prop', 'ck', 'cake', '@n', { hold: 1 }], ['go', 'n', 'n'], ['face', 'n', 'door'], ['bub', 'n', 'herz'], ['wait', 2], ['unprop', 'ck'], ['rel', 'n'], ['wait', 12], ['unprop', 'ln']] },

    { nr: 134, id: 'geburtsbaum', g: 'S', col: 'gelb', ic: 'setzling', cat: 'familie', cool: 0, w: 1, evOnly: true, demo: true, ruf: { gemuetlich: 0.8 },
      name: L('Ein Geburtsbaum', 'A birth tree'), doing: { a: L('pflanzt einen Baum für das Kind', 'planting a tree for the baby'), '*': L('hilft beim Geburtsbaum', 'helping with the birth tree') },
      when: H => H.hour >= 9 && H.hour < 18 && !H.rain && H.season !== 3,
      cast(H, seed) { const a = seed && seed.a ? H.byId(seed.a) : (anyHome(H, adult) || {}).p; if (!a || !H.free(a)) return null; const F = homeF(H, a); if (!F) return null; const m = seed && seed.m ? H.byId(seed.m) : mate(H, a, adult), roles = { a }; if (m && m !== a && H.free(m)) roles.m = m;
        const B = mk(H, F, { tr: [0.9, 1.5], a: [0.9, 0.9], m: [0.5, 1.9], k: [1.3, 2.1] }, roles); if (!H.okW(B.sp.tr[0], B.sp.tr[1])) return null; return B; },
      steps: [['prop', 'sd', 'spade', '@a', { hold: 1 }], ['go', 'a', 'a'], ['go', 'm', 'm', { nowait: 1 }], ['face', 'a', 'tr'], ['fx', 'dust', 'tr', { dur: 2.5 }], ['sfx', 'spaten', 0.4], ['wait', 2.5], ['prop', 'tr', 'sapling', 'tr', { grow: 0 }], ['tween', 'tr', 'grow', 1, 1.5], ['unprop', 'sd'],
        ['extras', 'x', 1, ['k'], { r: 9, f: p => p.age >= 5, face: 'tr' }], ['prop', 'wc', 'wateringcan', '@x0', { hold: 1 }], ['fx', 'drops', 'tr', { dz: 4, dur: 2 }], ['wait', 2], ['unprop', 'wc'], ['prop', 'tg', 'treetag', 'tr'], ['face', 'a', 'm'], ['bub', 'a', 'herz'], ['bub', 'm', 'herz'], ['bub', 'x0', 'lachen'], ['wait', 3], ['rel', 'x0'], ['rel', 'm', { home: 1 }], ['wait', 1]],
      line: B => L(B.roles.a.first + ' pflanzt einen Baum für das Neugeborene', B.roles.a.first + ' plants a tree for the newborn'),
      res: () => L('Der Baum bleibt stehen und wächst mit dem Kind', 'The tree stays and grows up with the child'),
      // der Setzling wird ein echter, geschützter Baum mit Namensschild (Baum-Akte, Grundkonzept 37): sim.js liest H.sl.fol.btree
      fin(B, H) { (H.sl.fol.btree || (H.sl.fol.btree = [])).push({ at: B.sp.tr.map(Math.round), home: B.roles.a.home, d: H.day }); H.mood(B.roles.a, 1.5); H.herz(0.3); } },

    { nr: 35, id: 'schulbus', g: 'S', col: 'gelb', ic: 'bus', cool: 0.4, w: 0.9, main: 'k0', demo: true, bun: L('Der Schulbus war {n}× unterwegs', 'The school bus ran {n}×'),
      name: L('Schulbus', 'School bus'), doing: { '*': L('wartet auf den Schulbus', 'waiting for the school bus'), late: L('rennt dem Schulbus hinterher', 'running after the school bus') },
      when: H => H.cal && H.cal.wd < 5 && H.hour >= 6.8 && H.hour < 7.8 && H.season !== 1,
      cast(H) { if (!H.blds(['schule']).length) return null; const ch = anyHome(H, kid); if (!ch) return null; const ks = H.near(ch.F.at, 12, p => kid(p) && p !== ch.p, 3), roles = { k0: ch.p }; ks.slice(0, 2).forEach((k, i) => { roles['k' + (i + 1)] = k; }); if (ks[2]) roles.late = ks[2];
        return rd(H, ch.F, { k0: [1.5, 0.2], k1: [1.5, 0.9], k2: [1.5, -0.5], far: [0.3, 3.2] }, roles, null, 10); },
      steps: [['prop', 's0', 'satchel', '@k0', { hold: 1 }], ['prop', 's1', 'satchel', '@k1', { hold: 1, v: 1 }], ['prop', 's2', 'satchel', '@k2', { hold: 1, v: 2 }], ['go', 'k0', 'k0', { nowait: 1 }], ['go', 'k1', 'k1', { nowait: 1 }], ['go', 'k2', 'k2', { nowait: 1 }], ['go', 'late', 'far', { nowait: 1 }], ['waitgo'],
        ...vin('bus', 'schoolbus', { flash: 0 }, 5), ['set', 'bus', 'flash', 1], ['set', 'bus', 'open', 1], ['sfx', 'bustuer', 0.5], ['go', 'k0', 'vAt'], ['unprop', 's0'], ['rel', 'k0', { away: 1 }], ['go', 'k1', 'vAt'], ['unprop', 's1'], ['rel', 'k1', { away: 1 }], ['go', 'k2', 'vAt'], ['unprop', 's2'], ['rel', 'k2', { away: 1 }],
        ['set', 'bus', 'open', 0], ['wait', 0.8], ['prop', 's3', 'satchel', '@late', { hold: 1, v: 3 }], ['go', 'late', 'k0', { run: 1, nowait: 1 }], ['bub', 'late', 'angst'], ['wait', 1.6], ['sfx', 'hupe', 0.3], ['set', 'bus', 'open', 1], ['go', 'late', 'vAt', { run: 1 }], ['unprop', 's3'], ['bub', 'late', 'lachen'], ['rel', 'late', { away: 1 }], ['set', 'bus', 'open', 0], ['set', 'bus', 'flash', 0], ...vout('bus', 5)],
      line: () => L('Der Schulbus sammelt die Kinder ein', 'The school bus is picking up the children'),
      res: B => B.roles.late ? L(B.roles.late.first + ' hat ihn gerade noch erwischt', B.roles.late.first + ' only just caught it') : L('Alle an Bord', 'All aboard') },

    { nr: 36, id: 'abschied', g: 'S', col: 'blau', ic: 'koffer', cat: 'familie', cool: 0.2, w: 1, ev: ['leaving'], evOnly: true, main: 'a', demo: true,
      name: L('Abschied am Bus', 'Goodbye at the bus'), doing: { a: L('nimmt Abschied von Fogwick', 'saying goodbye to Fogwick'), '*': L('winkt zum Abschied', 'waving goodbye') },
      // 'leaving' muss sim.js kurz VOR dem Wegzug melden (Leute noch da); 'left' kommt zu spät
      evOk: e => !!(e.people && e.people.length),
      cast(H, seed) { const hs = H.blds(['bushalt'])[0]; if (!hs) return null; const a = seed && seed.people ? seed.people[0] : (H.force ? H.people.find(p => adult(p) && H.free(p)) : null); if (!a || !H.free(a)) return null; const F = H.front(hs); if (!F) return null;
        const fr = Object.keys(a.rel || {}).map(k => [a.rel[k], H.byId(+k)]).filter(x => x[1] && x[0] >= 30 && H.free(x[1])).sort((p, q) => q[0] - p[0]).slice(0, 2).map(x => x[1]), roles = { a }; fr.forEach((p, i) => { roles['f' + i] = p; });
        return mk(H, F, { a: [0.7, 0], f0: [0.9, 0.9], f1: [1.1, -0.9] }, roles); },
      steps: [['prop', 'kf', 'suitcase', '@a', { hold: 1, dx: 2 }], ['go', 'a', 'a', { nowait: 1 }], ['go', 'f0', 'f0', { nowait: 1 }], ['go', 'f1', 'f1', { nowait: 1 }], ['waitgo'], ['face', 'a', 'f0'], ['face', 'f0', 'a'], ['face', 'f1', 'a'], ['talk', 'a', 'f0', 3], ['bub', 'f0', 'traurig'], ['bub', 'a', 'nett'], ['wait', 2],
        ['prop', 'hk', 'hanky', '@f0', { hold: 1 }], ['bub', 'f1', 'herz'], ['face', 'a', 'out'], ['wait', 3], ['unprop', 'hk'], ['unprop', 'kf'], ['rel', 'f0'], ['rel', 'f1'], ['rel', 'a']],
      line: B => L(B.roles.a.first + ' ' + B.roles.a.last + ' nimmt den Bus – Abschied an der Haltestelle', B.roles.a.first + ' ' + B.roles.a.last + ' is taking the bus – goodbyes at the stop'),
      res: B => B.roles.f0 ? L(B.roles.f0.first + ' hat gewinkt, bis der Bus im Nebel war', B.roles.f0.first + ' waved until the bus was lost in the fog') : L('Gute Reise', 'Safe travels'),
      fin(B, H) { if (B.roles.f0) H.mood(B.roles.f0, -0.5); } },

    { nr: 37, id: 'panne', g: 'S', col: 'blau', ic: 'auto', cool: 4, w: 0.4, demo: true, ruf: { gemuetlich: 0.4 },
      name: L('Panne', 'Breakdown'), doing: { a: L('hat eine Panne', 'broken down'), '*': L('schiebt mit an', 'helping to push') },
      when: H => H.hour >= 8 && H.hour < 19,
      cast(H) { const ch = anyHome(H, p => adult(p) && p.auto); if (!ch) return null; return rd(H, ch.F, { a: [1.3, 0.5], h0: [1.4, -0.9], h1: [1.4, -1.6] }, { a: ch.p }, null, 8); },
      steps: [['prop', 'car', 'car', 'vIn', { veh: 1, liv: 'old', run: 1 }], turn('car', 'vIn', 'vAt'), ['move', 'car', 'vAt', 3.5], ['wait', 3.5], ['set', 'car', 'run', 0], ['set', 'car', 'hood', 1], ['sfx', 'puff', 0.4], ['fx', 'steam', 'vAt', { dz: 6, dur: 9 }],
        ['go', 'a', 'a'], ['face', 'a', 'vAt'], ['bub', 'a', 'naja'], ['wait', 2.5], ['extras', 'x', 2, ['h0', 'h1'], { r: 10, f: p => p.age >= 16, face: 'vAt' }], ['bub', 'x0', 'idee'], ['talk', 'a', 'x0', 2.5], ['set', 'car', 'hood', 0],
        ['go', 'x0', 'vB', { nowait: 1 }], ['go', 'x1', 'vB'], ['set', 'car', 'run', 1], turn('car', 'vAt', 'vOut'), ['move', 'car', 'vOut', 9], ['go', 'x0', 'vAt', { nowait: 1 }], ['go', 'x1', 'vAt'], ['sfx', 'motor', 0.4], ['fx', 'steam', 'vAt', { dz: 3, dur: 1 }], ['bub', 'a', 'lachen'], ['bub', 'x0', 'lachen'], ['wait', 2.5],
        ['call', (B, H, I) => { for (const r of ['x0', 'x1']) if (I.roles[r]) H.rel(B.roles.a, I.roles[r], 8); }], ['unprop', 'car'], ['rel', 'x0'], ['rel', 'x1']],
      line: B => L(B.roles.a.first + ' steht mit dampfender Motorhaube da', B.roles.a.first + ' is stuck with a steaming bonnet'),
      res: () => L('Angeschoben, angesprungen – und zwei Helfer zum Kaffee eingeladen', 'Pushed, started – and two helpers invited for coffee'),
      fin(B, H) { H.mood(B.roles.a, 0.8); } },

    { nr: 38, id: 'pizzabote', g: 'T', ic: 'tupfer', cool: 0.5, w: 0.8, demo: true, ruf: { lebendig: 0.4 },
      name: L('Pizza-Bote', 'Pizza delivery'), doing: { a: L('bekommt Pizza geliefert', 'getting a pizza delivered') },
      when: H => H.hour >= 18 && H.hour < 22,
      cast(H) { if (!H.blds(['pizzeria']).length) return null; const ch = anyHome(H, p => p.age >= 14); if (!ch) return null; const B = rd(H, ch.F, { a: [0.3, 0], d: [0.7, 0.2] }, { a: ch.p }); if (!B) return null; B.stat = { d: { look: 'fahrer', at: B.sp.vAt, hat: 'helmet' } }; return B; },
      steps: [...vin('mp', 'moped', { box: 1, rider: 0 }, 3), ['sfx', 'moped', 0.35], ['prop', 'pz', 'pizzabox', '@d', { hold: 1 }], ['go', 'd', 'd'], ['go', 'a', 'a', { face: 'out' }], ['unprop', 'pz'], ['prop', 'pz2', 'pizzabox', '@a', { hold: 1 }], ['fx', 'coin', 'a', { to: '@d', dz: 5.5, dur: 0.7 }], ['bub', 'a', 'lachen'], ['wait', 1.2], ['go', 'd', 'vAt'], ['fade', 'd'], ['unprop', 'pz2'], ['rel', 'a', { home: 1 }], ...vout('mp', 3)],
      fin(B, H) { H.mood(B.roles.a, 0.6); } },

    { nr: 39, id: 'fahrschule', g: 'T', ic: 'tupfer', cool: 3, w: 0.5, demo: true,
      name: L('Fahrschulauto', 'Learner driver'),
      when: H => H.hour >= 9 && H.hour < 18 && !H.rain && H.people.some(p => p.age >= 17 && p.age < 19.5),
      cast(H) { const ch = bF(H, HOMES()); if (!ch) return null; return rd(H, ch.F, {}, {}, null, 9); },
      steps: [['prop', 'car', 'car', 'vIn', { veh: 1, liv: 'school', sign: 'L', run: 1 }], turn('car', 'vIn', 'vAt'), ['move', 'car', 'vB', 3], ['wait', 3], ['set', 'car', 'run', 0], ['set', 'car', 'jerk', 1], ['sfx', 'puff', 0.3], ['fx', 'steam', 'vB', { dz: 3, dur: 1 }], ['wait', 1.8],
        ['set', 'car', 'run', 1], ['move', 'car', 'vAt', 1.2], ['wait', 1.2], ['set', 'car', 'run', 0], ['sfx', 'puff', 0.3], ['wait', 2], ['set', 'car', 'jerk', 0], ['set', 'car', 'run', 1], turn('car', 'vAt', 'vOut'), ['move', 'car', 'vOut', 5], ['wait', 5], ['unprop', 'car']] },

    { nr: 40, id: 'taxi', g: 'T', ic: 'tupfer', cool: 0.6, w: 0.8, demo: true, ruf: { lebendig: 0.5 },
      name: L('Taxi in der Nacht', 'Night taxi'), doing: { a: L('kommt mit dem Taxi heim', 'coming home by taxi') },
      when: H => (H.hour >= 23 || H.hour < 2.5) && H.blds(['taxi']).length > 0,
      cast(H) { if (!H.blds(['disco', 'wirtshaus', 'bowling']).length) return null; const ch = anyHome(H, p => p.age >= 18 && p.age <= 45); if (!ch) return null; return rd(H, ch.F, { a: [1.1, 0.2] }, { a: ch.p }); },
      steps: [...vin('tx', 'car', { liv: 'taxi', sign: 'TAXI', lights: 1 }, 4), ['wait', 0.8], ['go', 'a', 'a'], ['face', 'a', 'vAt'], ['bub', 'a', 'lachen'], ['fx', 'notes', '@a', { dz: 10, dur: 2 }], ['wait', 1.5], ['sfx', 'hupe', 0.2], ...vout('tx', 4), ['bub', 'a', 'nett'], ['rel', 'a', { home: 1 }]] },

    { nr: 42, id: 'oldtimer', g: 'S', col: 'gelb', ic: 'auto', cool: 12, w: 0.5, main: 'x0', demo: true, ruf: { schick: 1 },
      name: L('Oldtimer-Treff', 'Classic car meet'), doing: { '*': L('bestaunt die alten Wagen', 'admiring the old cars') },
      when: H => sun(H) && H.season === 1 && H.hour >= 10 && H.hour < 16 && !H.rain,
      cast(H) { const ch = bF(H, ['diner', 'tankstelle', 'wirtshaus']); if (!ch) return null; return rd(H, ch.F, { g0: [1.2, -1.2], g1: [1.2, 0.2], g2: [1.2, 1.5] }, {}, null, 10); },
      steps: [...vin('o0', 'classic', { liv: 0 }, 5), ['prop', 'o1', 'classic', 'vIn', { veh: 1, liv: 1, run: 1 }], turn('o1', 'vIn', 'vAt'), ['move', 'o1', 'vB', 4.5], ['sfx', 'hupe_alt', 0.4], ['wait', 2], ['prop', 'o2', 'classic', 'vIn', { veh: 1, liv: 2, run: 1 }], turn('o2', 'vIn', 'vAt'), ['move', 'o2', 'vC', 4], ['wait', 4], ['set', 'o1', 'run', 0], ['set', 'o2', 'run', 0],
        ['extras', 'x', 3, ['g0', 'g1', 'g2'], { r: 14, f: p => p.age >= 6, face: 'vAt' }], ['bub', 'x0', 'idee'], ['fx', 'sparkle', 'vAt', { dz: 5, dur: 3 }], ['wait', 3], ['bub', 'x1', 'herz'], ['fx', 'flash', '@x2', { dz: 9, dur: 0.6 }], ['wait', 4], ['bub', 'x2', 'lachen'], ['wait', 5], ['call', (B, H, I) => moodAll(B, H, I, 1)], ['rel', 'x0'], ['rel', 'x1'], ['rel', 'x2'],
        ['set', 'o2', 'run', 1], turn('o2', 'vAt', 'vOut'), ['move', 'o2', 'vOut', 5], ['wait', 1], ['set', 'o1', 'run', 1], turn('o1', 'vAt', 'vOut'), ['move', 'o1', 'vOut', 5], ['wait', 1], ...vout('o0', 5), ['unprop', 'o1'], ['unprop', 'o2']],
      line: () => L('Oldtimer-Treff: drei alte Schätze rollen vor', 'Classic car meet: three old beauties roll up'),
      res: () => L('Chrom poliert, Kuchen gegessen, weitergefahren', 'Chrome polished, pie eaten, on they went'),
      fin(B, H) { H.herz(0.2); } },

    { nr: 73, id: 'eiswagen', g: 'S', col: 'gelb', ic: 'eis', cool: 1, w: 0.9, main: 'k', demo: true, ruf: { gemuetlich: 0.5, lebendig: 0.5 },
      name: L('Der Eiswagen', 'The ice cream van'), doing: { '*': L('steht am Eiswagen an', 'queuing at the ice cream van') },
      when: H => H.season === 1 && H.hour >= 13.5 && H.hour < 18 && !H.rain,
      cast(H) { const ch = anyHome(H, kid); if (!ch) return null; return rd(H, ch.F, { q0: [1.5, 0.3], q1: [1.5, 1.0], q2: [1.5, 1.7], q3: [1.5, 2.4], e: [1.9, -0.9] }, { k: ch.p }, null, 10); },
      steps: [...vin('ic', 'icevan', { cone: 1 }, 6), ['sfx', 'eiswagen', 0.6], ['set', 'ic', 'open', 1], ['fx', 'notes', 'vAt', { dz: 12, dur: 5 }], ['go', 'k', 'q0', { run: 1, nowait: 1 }], ['extras', 'x', 3, ['q1', 'q2', 'q3'], { r: 14, f: p => p.age >= 4 && p.age <= 15, run: 1, face: 'vAt' }], ['face', 'k', 'vAt'],
        ['bub', 'k', 'eis'], ['wait', 1.5], ['fx', 'coin', '@k', { to: 'vAt', dz: 5.5, tz: 7, dur: 0.7 }], ['prop', 'i0', 'icecone', '@k', { hold: 1, v: 0 }], ['go', 'k', 'e'], ['bub', 'k', 'lachen'],
        ['go', 'x0', 'q0'], ['fx', 'coin', '@x0', { to: 'vAt', dz: 5.5, tz: 7, dur: 0.7 }], ['prop', 'i1', 'icecone', '@x0', { hold: 1, v: 1 }], ['rel', 'x0'], ['go', 'x1', 'q0'], ['fx', 'coin', '@x1', { to: 'vAt', dz: 5.5, tz: 7, dur: 0.7 }], ['prop', 'i2', 'icecone', '@x1', { hold: 1, v: 2 }], ['bub', 'x1', 'herz'], ['rel', 'x1'],
        ['go', 'x2', 'q0'], ['prop', 'i3', 'icecone', '@x2', { hold: 1, v: 0 }], ['rel', 'x2'], ['wait', 3], ['call', (B, H, I) => moodAll(B, H, I, 1.5)], ['set', 'ic', 'open', 0], ['unprop', 'i0'], ['unprop', 'i1'], ['unprop', 'i2'], ['unprop', 'i3'], ...vout('ic', 6)],
      line: () => L('Der Eiswagen klingelt durch die Straße', 'The ice cream van is jingling down the street'),
      res: B => L('Alle Kinder versorgt – ' + B.roles.k.first + ' war zuerst da', 'Every child served – ' + B.roles.k.first + ' got there first') },

    { nr: 101, id: 'katzebaum', g: 'S', col: 'orange', ic: 'katze', cool: 6, w: 0.4, main: 'k', demo: true, ruf: { sicher: 0.4, gemuetlich: 0.4 },
      name: L('Katze im Baum', 'Cat up a tree'), doing: { k: L('sorgt sich um die Katze im Baum', 'worried about the cat up the tree'), f: L('rettet eine Katze (die keine Rettung braucht)', 'rescuing a cat (that needs no rescue)') },
      when: H => H.hour >= 9 && H.hour < 19 && !H.rain,
      cast(H) { const ts = H.blds(['baum', 'pine']), c = []; for (const t of ts) { const ce = H.center(t), k = H.near(ce, 10, kid, 1)[0]; if (k) c.push({ at: ce, t, k }); } const ch = H.choose(c); if (!ch) return null;
        const F = { b: null, at: [ch.at[0], ch.at[1] + 12], o: [0, 1], s: [1, 0] }, fw = H.blds(['feuerwehr', 'fireshed'])[0], f = (fw && H.workers(fw).find(p => H.free(p, { work: fw.id }))) || H.near(ch.at, 12, adult, 1)[0]; if (!f) return null;
        const sp = { k: [0.5, -0.8], ld: [0.2, 0.5], f: [0.6, 0.6], land: [0.9, -0.2], bush: [0.9, 1.4] }; let B = fw ? rd(H, F, sp, { k: ch.k, f }, { fw: 1 }, 9) : null; if (!B) B = mk(H, F, sp, { k: ch.k, f }, { fw: 0 }); B.sp.top = [ch.at[0], ch.at[1], 16]; return B; },
      steps: [['prop', 'ct', 'cat', 'top', { sit: 1 }], ['go', 'k', 'k'], ['face', 'k', 'top'], ['bub', 'k', 'angst'], ['sfx', 'miau', 0.4], ['wait', 2],
        ...when(B => !!B.fw, [...vin('fe', 'fireengine', { light: 0 }, 4), ['go', 'f', 'f'], ['prop', 'ld', 'ladder', 'ld', { h: 15 }], ['face', 'f', 'top'], ['bub', 'f', 'nett'], ['wait', 1.5]]),
        ...when(B => !B.fw, [['prop', 'lh', 'ladder', '@f', { hold: 1, h: 9 }], ['go', 'f', 'f'], ['unprop', 'lh'], ['prop', 'ld', 'ladder', 'ld', { h: 15 }], ['face', 'f', 'top'], ['wait', 1]]),
        ['set', 'ct', 'sit', 0], ['move', 'ct', 'land', 0.8, { z0: 16, z1: 0 }], ['wait', 0.9], ['sfx', 'miau', 0.3], ['bub', 'k', 'lachen'], ['bub', 'f', 'naja'], ['wait', 1.2],
        ...when(B => !B.fw, [['go', 'f', 'bush', { run: 1 }], ['fx', 'leaves', 'bush', { dur: 1.5 }], ['bub', 'f', 'lachen']]),
        ['move', 'ct', 'k', 1.2], ['wait', 1.2], ['fx', 'hearts', '@k', { dz: 9, dur: 2.5 }], ['talk', 'k', 'f', 2.5], ['unprop', 'ld'], ['unprop', 'ct'], ['rel', 'f'],
        ...when(B => !!B.fw, vout('fe', 4))],
      line: () => L('Eine Katze sitzt im Baum und traut sich nicht herunter', 'A cat is up a tree and won’t come down'),
      res: B => B.fw ? L('Leiter ausgefahren – da ist sie von selbst gesprungen', 'Ladder up – and then she jumped down by herself') : L(B.roles.f.first + ' fiel in die Hecke, die Katze nicht', B.roles.f.first + ' fell in the hedge, the cat did not'),
      fin(B, H) { H.rel(B.roles.k, B.roles.f, 10); H.mood(B.roles.k, 1.5); } },

    { nr: 104, id: 'kreislauf', g: 'S', col: 'orange', ic: 'kreuz', cool: 8, w: 0.3, ev: ['collapse'], bad: true, main: 'a', demo: true, ruf: { sicher: 0.3 },
      name: L('Schwächeanfall im Wirtshaus', 'A dizzy spell at the inn'), doing: { a: L('braucht einen Moment Ruhe', 'needs a moment’s rest'), '*': L('macht sich Sorgen', 'worried') },
      when: H => H.hour >= 11 && H.hour < 22 && H.blds(['arzt']).length > 0,
      cast(H, seed) { const ch = bF(H, ['wirtshaus', 'cafe', 'diner', 'grange']); if (!ch) return null; const a = (seed && seed.p) || H.near(ch.F.at, 14, p => p.age >= 62, 1)[0]; if (!a || !H.free(a)) return null;
        const B = rd(H, ch.F, { a: [0.4, 0], g0: [0.8, 1.2], g1: [0.9, -1.2], s: [0.8, 0.2] }, { a }); if (!B) return null; B.stat = { s: { look: 'sani', at: B.sp.vAt } }; return B; },
      steps: [['go', 'a', 'a', { face: 'out' }], ['prop', 'ch', 'chair', 'a'], ['bub', 'a', 'naja'], ['extras', 'x', 2, ['g0', 'g1'], { r: 9, f: adult, face: 'a' }], ['bub', 'x0', 'angst'], ['wait', 1.5],
        ...vin('v', 'ambulance', { light: 1 }, 3.5), ['fx', 'bluelight', 'vAt', { dz: 9, dur: 12 }], ['prop', 'bg', 'docbag', '@s', { hold: 1 }], ['go', 's', 's', { run: 1 }], ['face', 's', 'a'], ['wait', 2.5], ['bub', 's', 'nett'], ['bub', 'a', 'nett'], ['wait', 1.5], ['bub', 'x0', 'lachen'], ['bub', 'x1', 'herz'],
        ['prop', 'gw', 'glass', '@x1', { hold: 1 }], ['wait', 2], ['unprop', 'gw'], ['unprop', 'bg'], ['go', 's', 'vAt'], ['fade', 's'], ['rel', 'x0'], ['rel', 'x1'], ...vout('v', 4), ['unprop', 'ch'], ['rel', 'a', { home: 1 }]],
      line: B => L(B.roles.a.first + ' ist im ' + bname(B.b) + ' schwindlig geworden', B.roles.a.first + ' felt faint at the ' + bname(B.b)),
      res: () => L('Nur der Kreislauf. Ein Glas Wasser, ein Tag Ruhe – alles gut', 'Just a dizzy spell. A glass of water, a day’s rest – all is well'),
      fin(B, H) { H.relief(B.roles.a, 20); H.herz(0.2); } },

    { nr: 116, id: 'touristenbus', g: 'S', col: 'gelb', ic: 'kamera', cool: 6, w: 0.5, main: 'g', demo: false, ruf: { schick: 1.2, lebendig: 0.6 },   // demo:false – die Gäste-Welle gehört zu Kapitel 3 (Akt „Gäste“)
      name: L('Touristenbus', 'Coach party'), doing: { '*': L('erklärt Gästen den Weg', 'giving visitors directions') },
      when: H => H.hour >= 10 && H.hour < 16 && !H.rain && H.pop >= 130,
      cast(H) { const ch = bF(H, ['rathaus', 'brunnen', 'square', 'chapel']); if (!ch) return null; const B = rd(H, ch.F, { g: [1.0, 0], t0: [1.5, -0.7], t1: [1.5, 0.1], t2: [1.5, 0.9], t3: [1.9, 0.5], loc: [1.2, 1.8] }, {}, null, 10); if (!B) return null;
        B.stat = { g: { look: 'guide', at: B.sp.vAt }, t0: { look: 'tourist', at: B.sp.vAt }, t1: { look: 'tourist', at: B.sp.vAt }, t2: { look: 'tourist', at: B.sp.vAt }, t3: { look: 'tourist', at: B.sp.vAt } }; return B; },
      steps: [...vin('co', 'coach', { liv: 'tour' }, 6), ['set', 'co', 'open', 1], ['prop', 'fl', 'tourflag', '@g', { hold: 1 }], ['go', 'g', 'g', { nowait: 1 }], ['go', 't0', 't0', { nowait: 1 }], ['go', 't1', 't1', { nowait: 1 }], ['go', 't2', 't2', { nowait: 1 }], ['go', 't3', 't3'], ['face', 'g', 'out'], ['bub', 'g', 'idee'], ['wait', 2],
        ['prop', 'cm', 'camera', '@t0', { hold: 1 }], ['fx', 'flash', '@t0', { dz: 9, dur: 0.6 }], ['wait', 1], ['fx', 'flash', '@t2', { dz: 9, dur: 0.6 }], ['bub', 't1', 'herz'], ['wait', 2], ['extras', 'x', 1, ['loc'], { r: 10, f: adult, face: 't3' }], ['prop', 'mp', 'map', '@t3', { hold: 1, flip: 1 }], ['bub', 't3', 'frage'], ['wait', 1.5], ['bub', 'x0', 'idee'], ['wait', 2], ['bub', 't3', 'lachen'], ['rel', 'x0'], ['unprop', 'mp'], ['unprop', 'cm'],
        ['go', 'g', 'vAt', { nowait: 1 }], ['go', 't0', 'vAt', { nowait: 1 }], ['go', 't1', 'vAt', { nowait: 1 }], ['go', 't2', 'vAt', { nowait: 1 }], ['go', 't3', 'vAt'], ['unprop', 'fl'], ['fade', 'g'], ['fade', 't0'], ['fade', 't1'], ['fade', 't2'], ['fade', 't3'], ['set', 'co', 'open', 0], ...vout('co', 6)],
      line: B => L('Ein Reisebus hält – Gäste fotografieren: ' + bname(B.b), 'A coach has stopped – visitors are photographing: ' + bname(B.b)),
      res: () => L('Viele Fotos, ein paar Münzen in den Läden und ein „Charming!“ im Gästebuch', 'Lots of photos, a few coins in the shops and a “Charming!” in the visitors’ book'),
      fin(B, H) { G.S.gold += 20; H.herz(0.3); } },

    { nr: 130, id: 'feueruebung', g: 'S', col: 'gelb', ic: 'helm', cool: 10, w: 0.5, main: 'f0', demo: true, ruf: { sicher: 1 },
      name: L('Feuerwehr-Übung', 'Fire drill'), doing: { f0: L('übt mit dem Schlauch', 'practicing with the hose'), f1: L('übt mit dem Schlauch', 'practicing with the hose'), '*': L('schaut der Feuerwehr zu', 'watching the fire brigade') },
      when: H => sat(H) && H.hour >= 14 && H.hour < 17.5 && !H.rain && H.season !== 3,
      cast(H) { const ch = bF(H, ['fireshed', 'feuerwehr']); if (!ch) return null; const ws = H.workers(ch.b).filter(p => H.free(p, { work: ch.b.id })); const vs = ws.length ? ws : H.near(ch.F.at, 16, p => p.age >= 18 && p.age <= 55, 2); if (!vs.length) return null; const roles = { f0: vs[0] }; if (vs[1]) roles.f1 = vs[1];
        return rd(H, ch.F, { f0: [1.2, -0.3], f1: [1.2, 0.5], tg: [1.3, -2.6], c0: [0.9, -1.4], c1: [1.7, -1.4], k0: [1.8, 1.6], k1: [2.1, 2.3] }, roles, null, 8); },
      steps: [['prop', 'fe', 'fireengine', 'vAt', { veh: 1, light: 0 }], ['prop', 'tc0', 'trafficcone', 'c0'], ['prop', 'tc1', 'trafficcone', 'c1'], ['prop', 'tg', 'drilltarget', 'tg'], ['prop', 'h0', 'firehelmet', '@f0', { hold: 1 }], ['prop', 'h1', 'firehelmet', '@f1', { hold: 1 }],
        ['go', 'f0', 'f0', { nowait: 1 }], ['go', 'f1', 'f1', { nowait: 1 }], ['waitgo'], ['face', 'f0', 'tg'], ['face', 'f1', 'tg'], ['prop', 'hs', 'firehose', '@f0', { hold: 1, to: 'vAt' }], ['extras', 'x', 2, ['k0', 'k1'], { r: 12, f: p => p.age >= 5 && p.age <= 14, face: 'tg' }],
        ['sfx', 'wasser', 0.5], ['fx', 'water', '@f0', { to: 'tg', dz: 6, tz: 5, dur: 3 }], ['wait', 2], ['set', 'tg', 'down', 1], ['bub', 'x0', 'lachen'], ['wait', 1.5], ['face', 'f0', 'x0'], ['fx', 'water', '@f0', { to: 'k0', dz: 6, tz: 9, dur: 1 }], ['fx', 'splash', 'k0', { dur: 0.8 }], ['bub', 'x0', 'lachen'], ['bub', 'x1', 'lachen'], ['bub', 'f1', 'naja'], ['wait', 2.5],
        ['unprop', 'hs'], ['prop', 'h2', 'firehelmet', '@x0', { hold: 1 }], ['bub', 'x0', 'herz'], ['wait', 3], ['unprop', 'h2'], ['call', (B, H, I) => { for (const r of ['x0', 'x1']) if (I.roles[r]) { H.mood(I.roles[r], 1.2); H.rel(B.roles.f0, I.roles[r], 4); } }], ['rel', 'x0'], ['rel', 'x1'], ['unprop', 'h0'], ['unprop', 'h1'], ['unprop', 'tc0'], ['unprop', 'tc1'], ['unprop', 'tg'], ['unprop', 'fe']],
      line: B => L('Die Feuerwehr übt: ' + B.roles.f0.first + ' rollt den Schlauch aus', 'Fire drill: ' + B.roles.f0.first + ' is rolling out the hose'),
      res: () => L('Ziel getroffen, zwei Kinder nass, ein Helm anprobiert', 'Target hit, two children soaked, one helmet tried on'),
      fin(B, H) { H.mood(B.roles.f0, 1); const f = H.sl.fol; f.uebung = Math.min(5, (f.uebung || 0) + 1); } },   // f.uebung (Deckel 5): Feuerwehr rückt etwas schneller aus – liest das Dienste-System

    { nr: 131, id: 'postauto', g: 'T', ic: 'tupfer', cat: 'routine', cool: 0.8, w: 0.8, demo: true,
      name: L('Das Postauto', 'The mail van'), doing: { a: L('lädt die Postsäcke aus', 'unloading the mail sacks') },
      when: H => H.cal && H.cal.wd < 6 && H.hour >= 6 && H.hour < 8,
      cast(H) { const ch = bF(H, ['postoffice']); if (!ch) return null; const w = H.workers(ch.b).find(p => H.free(p, { work: ch.b.id })); return rd(H, ch.F, { a: [0.9, 0.3], s: [0.5, -0.5] }, w ? { a: w } : {}); },
      steps: [...vin('pv', 'van', { liv: 'post' }, 4), ['set', 'pv', 'open', 1], ['go', 'a', 'a'], ['prop', 'sk', 'mailsack', '@a', { hold: 1 }], ['go', 'a', 's'], ['unprop', 'sk'], ['prop', 'sk2', 'mailsack', 's', { n: 1 }], ['go', 'a', 'a'], ['prop', 'sk3', 'mailsack', '@a', { hold: 1 }], ['go', 'a', 's'], ['unprop', 'sk3'], ['set', 'sk2', 'n', 2], ['bub', 'a', 'kaffee'],
        ['set', 'pv', 'open', 0], ...vout('pv', 4), ['unprop', 'sk2'], ['rel', 'a', { into: 'b' }]] },

    { nr: 132, id: 'traktor', g: 'T', ic: 'tupfer', cool: 2, w: 0.6, demo: true, ruf: { gemuetlich: 0.5 },
      name: L('Traktor auf der Straße', 'Tractor on the road'),
      when: H => H.season <= 2 && H.hour >= 7 && H.hour < 18 && H.blds(['hof', 'feld', 'dairyfarm', 'orchard']).length > 0 && H.blds(['landmaschinen']).length > 0 && (window.G && G.S && G.S.people.some(p => p.auto)),   // 31-FIX: Traktor erst mit Landmaschinen-Händler, Auto erst wenn jemand eins hat
      cast(H) { const ch = bF(H, HOMES().concat(SHOPS())); if (!ch) return null; return rd(H, ch.F, {}, {}, null, 12); },
      steps: [['prop', 'tr', 'tractor', 'vIn', { veh: 1, run: 1, trailer: 'hay' }], turn('tr', 'vIn', 'vOut'), ['move', 'tr', 'vOut', 16], ['wait', 3], ['prop', 'c0', 'car', 'vIn', { veh: 1, liv: 2, run: 1 }], turn('c0', 'vIn', 'vOut'), ['move', 'c0', 'vMid', 9], ['fx', 'dust', 'vIn', { dur: 3 }], ['wait', 5], ['sfx', 'hupe', 0.2], ['wait', 4],
        ['set', 'tr', 'wave', 1], ['wait', 4], ['move', 'c0', 'vOut', 4], ['unprop', 'tr'], ['wait', 4], ['unprop', 'c0']] },

    { nr: 135, id: 'fernfahrer', g: 'S', col: 'gelb', ic: 'truck', cool: 3, w: 0.7, main: 't', demo: true, ruf: { fleissig: 0.5, lebendig: 0.4 },
      name: L('Fernfahrer-Rast', 'Trucker’s stop'), doing: { w: L('bedient einen Fernfahrer', 'serving a trucker'), '*': L('hört Geschichten von der Landstraße', 'listening to tales of the road') },
      // Kombo Diner + Motel + Tankstelle: nur wenn alle drei nah beieinander stehen (der Kombo-Bonus wird sichtbar)
      when: H => H.hour >= 17.5 && H.hour < 21.5 && !!H.blds(['diner']).length && !!H.blds(['motel']).length && !!H.blds(['tankstelle']).length,
      cast(H) { const ch = bF(H, ['diner'], d => { const c = H.center(d); return ['motel', 'tankstelle'].every(t => H.blds([t]).some(b => { const q = H.center(b); return Math.hypot(q[0] - c[0], q[1] - c[1]) < 16 * 9; })); }); if (!ch) return null;
        const mo = H.blds(['motel'])[0], w = H.workers(ch.b).find(p => H.free(p, { work: ch.b.id })); const B = rd(H, ch.F, { t: [0.6, 0], w: [0.2, 0.6], l0: [1.0, 1.1], l1: [1.2, -1.0] }, w ? { w } : {}, null, 12); if (!B) return null;
        B.sp.mot = H.front(mo).at; B.stat = { t: { look: 'trucker', at: B.sp.vAt, hat: 'cap' } }; return B; },
      steps: [...vin('bt', 'bigtruck', { liv: 'haul', lights: 1 }, 7), ['sfx', 'lkwhorn', 0.4], ['sfx', 'bremse', 0.4], ['fx', 'steam', 'vAt', { dz: 3, dur: 1.2 }], ['go', 't', 't'], ['go', 'w', 'w', { face: 't' }], ['prop', 'cf', 'thermos', '@t', { hold: 1 }], ['bub', 'w', 'nett'], ['bub', 't', 'kaffee'], ['wait', 2],
        ['prop', 'pl', 'pieplate', '@w', { hold: 1 }], ['wait', 1], ['unprop', 'pl'], ['bub', 't', 'herz'], ['extras', 'x', 2, ['l0', 'l1'], { r: 10, f: p => p.age >= 8, face: 't' }], ['face', 't', 'x0'], ['pbub', 't', 'karte', 3], ['wait', 3], ['bub', 'x0', 'idee'], ['bub', 'x1', 'lachen'], ['wait', 2],
        ['call', (B, H, I) => { for (const r of ['x0', 'x1']) H.mood(I.roles[r], 0.8); G.S.gold += 12; }], ['rel', 'x0'], ['rel', 'x1'], ['rel', 'w', { into: 'b' }], ['unprop', 'cf'], ['set', 'bt', 'lights', 0], ['go', 't', 'mot'], ['fade', 't'], ['fx', 'zzz', 'mot', { dz: 14, dur: 4 }], ['wait', 4]],
      line: () => L('Ein Fernfahrer macht Rast: tanken, Pie, Bett', 'A trucker pulls in: fuel, pie, bed'),
      res: () => L('Diner, Tankstelle und Motel haben alle drei verdient – morgen früh rollt er weiter', 'Diner, filling station and motel all earned a little – he rolls on in the morning'),
      // der Sattelzug bleibt über Nacht als parkendes Fahrzeug stehen (H.sl.fol.truck) und fährt um 6 Uhr ohne Szene ab
      fin(B, H) { H.sl.fol.truck = { at: B.sp.vAt.map(Math.round), till: H.day + 1 }; H.herz(0.1); } },

    // =====================================================================================================
    // Läden und Firmen
    // =====================================================================================================
    { nr: 30, id: 'ladennot', g: 'S', col: 'orange', ic: 'schild', cool: 4, w: 1, ev: ['shopTrouble'], evOnly: true, bad: true, demo: true,
      name: L('Ein Laden in Not', 'A shop in trouble'), doing: { a: L('sorgt sich um den Laden', 'worried about the shop') },
      evOk: e => !!(e.b && e.p),
      cast(H, seed) { let b = seed && seed.b, a = seed && seed.p; if (!b) { const ch = bF(H, SHOPS(), x => H.workers(x).length > 0); if (!ch) return null; b = ch.b; a = H.workers(b)[0]; } if (!a || !H.free(a, { work: b.id })) return null; return mk(H, H.front(b), { a: [0.3, 0.4], sg: [0.15, -0.9], c: [0.9, 1.2] }, { a }); },
      steps: [['go', 'a', 'a', { face: 'out' }], ['prop', 'sg', 'salesign', 'sg', { t: 'SALE' }], ['bub', 'a', 'traurig'], ['wait', 2.5], ['extras', 'x', 1, ['c'], { r: 9, f: adult, face: 'a' }], ['talk', 'a', 'x0', 3], ['bub', 'x0', 'nett'], ['wait', 1.5], ['rel', 'x0'], ['call', (B, H, I) => { H.antrag(I.def, B, I.def.antrag.pacht); }], ['wait', 2], ['rel', 'a', { into: 'b' }], ['wait', 6], ['unprop', 'sg']],
      line: B => L('„' + bname(B.b) + '“ läuft schlecht – ' + B.roles.a.first + ' hängt ein „SALE“-Schild auf', '“' + bname(B.b) + '” is struggling – ' + B.roles.a.first + ' hangs up a “SALE” sign'),
      res: () => L('Im Rathaus liegt ein Brief dazu', 'There is a letter about it at the town hall'),
      // sim.js liest H.sl.fol.laden[Personen-Nr]: stund/hilfe = Schließung aufgeschoben bis „bis“; allein = normale Regel. Erst danach darf 'closing' kommen.
      antrag: { pacht: { key: 'pacht', who: 'a', title: L('{f} bittet: Darf ich die Pacht später zahlen?', '{f} asks: may I pay the lease later?'),
        lines: [L('{greet}, es ist mir unangenehm. Der Laden läuft gerade schlecht. Mit zwei Wochen Luft bei der Pacht schaffe ich es vielleicht.', '{greet}, this is awkward. The shop is going through a bad patch. With two weeks’ grace on the lease I might pull through.')],
        def: 'nichts', still: L('Keine Antwort aus dem Rathaus – {f} versucht es noch ein paar Tage allein.', 'No answer from the town hall – {f} tries on alone for a few more days.'),
        opts: [{ id: 'stunden', label: L('Pacht 2 Wochen stunden', 'Two weeks’ grace on the lease'), res: L('{f} atmet auf. Die Pacht kommt später, in einem Stück.', '{f} breathes again. The lease will follow later, in one piece.'), eff: (B, H) => { fol(H, 'laden')[B.roles.a ? B.roles.a.id : 0] = { k: 'stund', bis: H.day + 14 }; H.mood(B.roles.a, 2); H.herz(0.5); } },
          { id: 'hilfe', label: L('120 G Starthilfe geben', 'Give 120 G to tide over'), res: L('{f} kauft neue Ware und hängt das Schild wieder ab.', '{f} buys new stock and takes the sign down again.'), eff: (B, H) => { const ok = G.S.gold >= 120; if (ok) G.S.gold -= 120; fol(H, 'laden')[B.roles.a ? B.roles.a.id : 0] = { k: ok ? 'hilfe' : 'stund', bis: H.day + (ok ? 20 : 14) }; H.mood(B.roles.a, ok ? 3 : 2); H.herz(1); } },
          { id: 'nichts', label: L('Nichts tun', 'Do nothing'), res: L('{f} versucht es allein. Vielleicht reicht es, vielleicht nicht.', '{f} tries alone. It may be enough, it may not.'), eff: (B, H) => { fol(H, 'laden')[B.roles.a ? B.roles.a.id : 0] = { k: 'allein', bis: H.day + 4 }; } }] } } },

    { nr: 141, id: 'ausverkauf', g: 'S', col: 'blau', ic: 'schild', cool: 1, w: 1, ev: ['closing'], evOnly: true, bad: true, demo: true, bun: L('{n} Läden schließen', '{n} shops closing'),
      name: L('Ausverkauf und Schließung', 'Closing-down sale'), doing: { a: L('räumt den Laden aus', 'clearing out the shop'), '*': L('trägt ein Schnäppchen heim', 'carrying a bargain home') },
      evOk: e => !!e.b,
      cast(H, seed) { let b = seed && seed.b; if (!b) { const ch = bF(H, SHOPS()); if (!ch) return null; b = ch.b; } const a = (seed && seed.p) || H.workers(b)[0]; return mk(H, H.front(b), { a: [0.3, 0.5], sg: [0.15, -0.9], q0: [0.8, 0.9], q1: [1.2, 1.5], q2: [1.5, -0.6], out: [3, 2.4] }, a && H.free(a, { work: b.id }) ? { a } : {}); },
      steps: [['prop', 'sg', 'salesign', 'sg', { t: 'EVERYTHING MUST GO' }], ['go', 'a', 'a', { face: 'out' }], ['extras', 'x', 3, ['q0', 'q1', 'q2'], { r: 14, f: p => p.age >= 10, face: 'door' }], ['go', 'x0', 'door'], ['prop', 'b0', 'crate', '@x0', { hold: 1, v: 1 }], ['bub', 'x0', 'lachen'], ['go', 'x0', 'out', { nowait: 1 }],
        ['go', 'x1', 'door'], ['prop', 'b1', 'floorlamp', '@x1', { hold: 1 }], ['go', 'x1', 'out', { nowait: 1 }], ['go', 'x2', 'a'], ['face', 'x2', 'a'], ['talk', 'x2', 'a', 3], ['bub', 'x2', 'traurig'], ['bub', 'a', 'nett'], ['wait', 2], ['unprop', 'b0'], ['unprop', 'b1'], ['rel', 'x0'], ['rel', 'x1'], ['rel', 'x2'],
        ['prop', 'bd', 'boards', 'door', { n: 0 }], ['sfx', 'hammer', 0.4], ['tween', 'bd', 'n', 3, 3], ['wait', 3.2], ['unprop', 'sg'], ['face', 'a', 'door'], ['bub', 'a', 'traurig'], ['wait', 2.5], ['rel', 'a'],
        ['call', (B, H) => { if (B.b) H.sl.pend.push({ nr: 133, at: H.day + G.S.time + 1.5, bid: B.b.id }); }]],
      line: B => L('„' + bname(B.b) + '“ macht zu – heute ist Ausverkauf', '“' + bname(B.b) + '” is closing – everything must go today'),
      res: () => L('Die Regale sind leer, die Fenster vernagelt. Warum? Steht in der Warum-Liste des Ladens', 'The shelves are empty, the windows boarded. Why? See the shop’s reasons list'),
      fin(B, H) { if (B.roles.a) H.mood(B.roles.a, -1.5); } },

    { nr: 133, id: 'forlease', g: 'S', col: 'blau', ic: 'schild', cool: 3, w: 0.6, ev: ['vacant'], main: 'a', demo: true,
      name: L('„For Lease“', '“For Lease”'), doing: { a: L('schaut sich einen leeren Laden an', 'looking over an empty shop'), o: L('träumt mit vom eigenen Laden', 'sharing a shopkeeper’s dream') },
      when: H => H.hour >= 9 && H.hour < 18,
      cast(H, seed) { let b = seed && (seed.b || (seed.bid && SIM.bOf(seed.bid))); if (!b) b = G.S.b.find(x => G.BDEF[x.t] && G.BDEF[x.t].lease && (x.closed || x.vacant)); if (!b) return null; const F = H.front(b); if (!F) return null;
        const a = H.near(F.at, 20, p => p.age >= 20 && p.age <= 55 && ((window.ZL && ZL.drang ? ZL.drang(p) >= 6 : has(p, 'zielstrebig')) /* LW3-4: Drang statt „zielstrebig“ */ || !p.job), 1)[0] || H.near(F.at, 20, adult, 1)[0]; if (!a) return null; const o = mate(H, a, adult); return mk(H, F, { sg: [0.15, -0.9], a: [0.4, 0.3], o: [0.6, 1.0], w: [0.15, 0.8] }, o ? { a, o } : { a }); },
      steps: [['prop', 'bd', 'boards', 'door', { n: 3 }], ['prop', 'sg', 'leasesign', 'sg', { t: 'FOR LEASE' }], ['go', 'a', 'a', { nowait: 1 }], ['go', 'o', 'o', { nowait: 1 }], ['waitgo'], ['face', 'a', 'door'], ['wait', 1.5], ['go', 'a', 'w'], ['face', 'a', 'in'], ['bub', 'a', 'frage'], ['wait', 2.5],
        ['face', 'a', 'o'], ['face', 'o', 'a'], ['bub', 'a', 'idee'], ['talk', 'a', 'o', 3.5], ['bub', 'o', 'lachen'], ['wait', 1], ['fx', 'sparkle', 'sg', { dz: 8, dur: 2 }], ['bub', 'a', 'herz'], ['wait', 2], ['rel', 'o'], ['wait', 1]],
      // Bretter und Schild bleiben am leeren Laden hängen, bis er neu verpachtet ist (Dauer-Deko aus b.closed, nicht aus der Szene)
      line: B => L(B.roles.a.first + ' drückt die Nase an die Scheibe des leeren Ladens', B.roles.a.first + ' presses a nose against the empty shop’s window'),
      res: B => L(B.roles.a.first + ' hat einen Plan – der Wunsch nach diesem Laden hängt jetzt am Wunschbrett', B.roles.a.first + ' has a plan – a wish for this shop is now on the wish board'),
      // sim.js: f.lease → dieser Bewohner pachtet den Laden bevorzugt (Wunschbrett), danach läuft Nr. 12 Eröffnung
      fin(B, H) { if (B.b) fol(H, 'lease')[B.b.id] = { p: B.roles.a.id, d: H.day }; H.mood(B.roles.a, 1); } },

    { nr: 138, id: 'apfelkarren', g: 'T', ic: 'tupfer', cool: 1.5, w: 0.7, demo: true, ruf: { gemuetlich: 0.6, fleissig: 0.3 },
      name: L('Äpfel für den Hofladen', 'Apples for the farm stand'), doing: { a: L('bringt Äpfel zum Hofladen', 'taking apples to the farm stand') },
      // Kombo Obstgarten + Hofladen
      when: H => H.season === 2 && H.hour >= 8 && H.hour < 16 && !H.rain,
      cast(H) { const or = H.blds(['orchard'])[0], fs = H.blds(['farmstand'])[0]; if (!or || !fs) return null; const F = H.front(fs), F0 = H.front(or); if (!F || !F0) return null; const a = H.workers(or).concat(H.workers(fs)).find(p => H.free(p, { work: p.job })) || H.near(F0.at, 12, adult, 1)[0]; if (!a) return null;
        const B = mk(H, F, { st: [0.5, 0.4], cr: [0.4, -0.5] }, { a }); B.sp.or = H.fix(H.spot(F0, 0.5, 0), F0); return B; },
      steps: [['go', 'a', 'or'], ['prop', 'ct', 'handcart', '@a', { hold: 1, n: 3, v: 'apple' }], ['go', 'a', 'st'], ['fx', 'arc', '@a', { to: 'cr', dz: 4, tz: 1, dur: 0.5, c: 'r' }], ['bub', 'a', 'naja'], ['wait', 1], ['unprop', 'ct'], ['prop', 'cr', 'crate', 'cr', { n: 3, v: 'apple' }], ['bub', 'a', 'lachen'], ['wait', 6], ['unprop', 'cr']] },

    // =====================================================================================================
    // S3 „Jahreslauf und Tiere“ – Tiere
    // =====================================================================================================
    { nr: 23, id: 'haustier', g: 'S', col: 'gelb', ic: 'pfote', cat: 'familie', cool: 4, w: 0.5, ev: ['petNew'], main: 'k', demo: true, ruf: { gemuetlich: 0.8 },
      name: L('Neues Haustier', 'A new pet'), doing: { k: L('zeigt allen den neuen Hund', 'showing everyone the new dog'), '*': L('streichelt den neuen Hund', 'petting the new dog') },
      when: H => H.hour >= 13 && H.hour < 18.5 && !H.rain && H.blds(['vet', 'hof', 'dairyfarm']).length > 0,
      cast(H, seed) { const pets = fol(H, 'pets'); let k = seed && seed.p; if (!k) { const ch = anyHome(H, p => kid(p) && !pets[p.home] && H.people.some(q => q.home === p.home && has(q, 'tierlieb'))) || (H.force ? anyHome(H, kid) : null); if (!ch) return null; k = ch.p; } const F = homeF(H, k); if (!F || !H.free(k)) return null;
        return mk(H, F, { far: [3.2, -2.2], k: [1.0, 0], c0: [1.3, 0.9], c1: [1.4, -0.9], c2: [0.6, 1.2] }, { k }); },
      steps: [['go', 'k', 'far', { run: 1 }], ['prop', 'dg', 'dog', '@k', { hold: 1, leash: 1, pup: 1 }], ['go', 'k', 'k'], ['face', 'k', 'out'], ['sfx', 'wuff', 0.4], ['fx', 'bark', '@k', { dur: 1 }], ['extras', 'x', 3, ['c0', 'c1', 'c2'], { r: 14, f: p => p.age >= 4 && p.age <= 14, run: 1, face: 'k' }],
        ['bub', 'x0', 'herz'], ['bub', 'x1', 'lachen'], ['wait', 2], ['fx', 'hearts', '@k', { dz: 5, dur: 3 }], ['bub', 'k', 'lachen'], ['wait', 3], ['bub', 'x2', 'frage'], ['talk', 'k', 'x2', 2.5], ['call', (B, H, I) => { for (const r of ['x0', 'x1', 'x2']) if (I.roles[r]) { H.rel(B.roles.k, I.roles[r], 5); H.mood(I.roles[r], 0.8); } }], ['rel', 'x0'], ['rel', 'x1'], ['rel', 'x2'], ['go', 'k', 'door'], ['unprop', 'dg']],
      line: B => L(B.roles.k.first + ' kommt mit einem Welpen nach Hause', B.roles.k.first + ' comes home with a puppy'),
      res: B => L('Der Welpe wohnt jetzt bei Familie ' + B.roles.k.last, 'The puppy now lives with the ' + B.roles.k.last + ' family'),
      fin(B, H) { fol(H, 'pets')[B.roles.k.home] = { kind: 'dog', d: H.day, own: B.roles.k.id }; H.mood(B.roles.k, 3); } },   // das Haustier bleibt als antippbarer Tupfer am Haus: gezeichnet aus f.pets

    { nr: 50, id: 'entlaufen', g: 'S', col: 'orange', ic: 'pfote', cool: 8, w: 0.4, ev: ['petLost'], main: 'a', demo: true, ruf: { gemuetlich: 0.5 },
      name: L('Entlaufener Hund', 'Runaway dog'), doing: { a: L('sucht den entlaufenen Hund', 'looking for the runaway dog'), '*': L('hilft suchen', 'helping to search') },
      when: H => H.hour >= 9 && H.hour < 19,
      cast(H) { const pets = fol(H, 'pets'), c = []; for (const hid in pets) { if (pets[hid].kind !== 'dog') continue; const a = H.byId(pets[hid].own) || H.people.find(p => String(p.home) === String(hid)); if (a && H.free(a)) { const F = homeF(H, a); if (F) c.push({ at: F.at, a, F }); } } let ch = H.choose(c); if (!ch && H.force) { ch = anyHome(H, p => p.age >= 8); if (ch) ch.a = ch.p; } if (!ch) return null;
        const lp = H.blds(['lamp'])[0], B = mk(H, ch.F, { a: [0.8, 0], pst: [1.3, -1.0], s0: [1.6, 1.2], s1: [2.2, -1.8] }, { a: ch.a });
        let hide = null; for (let k = 0; k < 16 && !hide; k++) { const q = [ch.F.at[0] + (Math.random() - 0.5) * 320, ch.F.at[1] + (Math.random() - 0.5) * 320]; if (H.okW(q[0], q[1]) && Math.hypot(q[0] - ch.F.at[0], q[1] - ch.F.at[1]) > 90) hide = q; } B.sp.hide = hide || B.sp.s1; if (lp) B.sp.pst = [H.center(lp)[0], H.center(lp)[1] + 6]; return B; },
      // der Hund sitzt die ganze Zeit sichtbar am Versteck und ist antippbar (tap: 1): tippt der Spieler ihn an, darf die Regie direkt zum Fund springen. Ohne Tippen findet ihn ein Nachbar.
      steps: [['go', 'a', 'a'], ['bub', 'a', 'traurig'], ['prop', 'dg', 'dog', 'hide', { sit: 1, tap: 1 }], ['go', 'a', 'pst'], ['prop', 'ps', 'lostposter', 'pst', { z: 7 }], ['sfx', 'papier', 0.3], ['extras', 'x', 2, ['s0', 's1'], { r: 14, f: p => p.age >= 6, face: 'a' }], ['talk', 'a', 'x0', 2.5], ['bub', 'x0', 'idee'],
        ['pace', 'x1', 's1', 's0', 2], ['go', 'x0', 'hide', { run: 1 }], ['face', 'x0', 'hide'], ['bub', 'x0', 'lachen'], ['sfx', 'wuff', 0.4], ['fx', 'bark', 'hide', { dur: 1 }], ['set', 'dg', 'sit', 0], ['go', 'a', 'hide', { run: 1 }], ['fx', 'hearts', 'hide', { dz: 5, dur: 3 }], ['bub', 'a', 'herz'], ['talk', 'a', 'x0', 2.5],
        ['call', (B, H, I) => { if (I.roles.x0) H.rel(B.roles.a, I.roles.x0, 10); }], ['unprop', 'dg'], ['prop', 'dg2', 'dog', '@a', { hold: 1, leash: 1 }], ['rel', 'x0'], ['rel', 'x1'], ['go', 'a', 'door'], ['unprop', 'dg2'], ['unprop', 'ps']],
      line: B => L('Der Hund von ' + B.roles.a.first + ' ist ausgebüxt – überall hängen Zettel', B.roles.a.first + '’s dog has run off – there are notes on every lamp post'),
      res: () => L('Gefunden! Er saß die ganze Zeit ganz brav da und wartete', 'Found! He had been sitting there all along, waiting politely'),
      fin(B, H) { H.mood(B.roles.a, 2); H.herz(0.3); } },

    { nr: 136, id: 'katzen', g: 'T', ic: 'tupfer', cool: 0.8, w: 0.8, demo: true, ruf: { gemuetlich: 0.6 },
      name: L('Katzen in der Abendsonne', 'Cats in the evening sun'), doing: { a: L('krault eine Katze', 'tickling a cat') },
      when: H => H.hour >= 16 && H.hour < 20.5 && !H.rain && H.season !== 3,
      cast(H) { const ch = anyHome(H, p => p.age >= 60 || kid(p)); if (!ch) return null; return mk(H, ch.F, { c0: [0.15, 1.1], c1: [0.2, 1.7], a: [0.5, 0.9], m: [0.5, 2.3] }, { a: ch.p }); },
      steps: [['prop', 'c0', 'cat', 'c0', { sit: 1, v: 0 }], ['prop', 'c1', 'cat', 'c1', { sit: 1, v: 1, wash: 1 }], ['wait', 3], ['go', 'a', 'a'], ['face', 'a', 'c0'], ['set', 'c0', 'purr', 1], ['fx', 'hearts', 'c0', { dz: 4, dur: 2.5 }], ['bub', 'a', 'herz'], ['wait', 3], ['prop', 'ms', 'milkdish', 'm'], ['set', 'c1', 'sit', 0], ['set', 'c1', 'wash', 0], ['move', 'c1', 'm', 1.2], ['wait', 4], ['rel', 'a'], ['set', 'c0', 'sit', 0], ['move', 'c0', 'm', 1.5], ['wait', 5], ['unprop', 'c0'], ['unprop', 'c1'], ['unprop', 'ms']],
      fin(B, H) { H.mood(B.roles.a, 0.6); } },

    { nr: 47, id: 'enten', g: 'S', col: 'gelb', ic: 'ente', cool: 6, w: 0.6, main: 'p', demo: true, ruf: { gemuetlich: 1 },
      name: L('Entenfamilie quert die Straße', 'Duck family crossing'), doing: { p: L('hält den Verkehr für die Enten an', 'stopping traffic for the ducks'), '*': L('wartet auf die Enten', 'waiting for the ducks') },
      when: H => H.season === 0 && H.hour >= 8 && H.hour < 17 && !H.rain && H.blds(['pond', 'brunnen']).length > 0,
      cast(H) { const ch = bF(H, HOMES().concat(SHOPS())); if (!ch) return null; const po = H.blds(['polizei'])[0], p = (po && H.workers(po).find(q => H.free(q, { work: po.id }))) || H.near(ch.F.at, 12, adult, 1)[0]; if (!p) return null;
        const B = rd(H, ch.F, { p: [1.3, 0.6], k: [1.2, -0.9] }, { p }, null, 9); if (!B) return null; const o = B.o; B.sp.d0 = [B.sp.vAt[0] - o[0] * 20, B.sp.vAt[1] - o[1] * 20]; B.sp.d1 = [B.sp.vAt[0] + o[0] * 22, B.sp.vAt[1] + o[1] * 22]; return B; },
      steps: [['prop', 'du', 'ducks', 'd0', { n: 5 }], ['go', 'p', 'p'], ['face', 'p', 'vIn'], ['bub', 'p', 'idee'], ['prop', 'c0', 'car', 'vIn', { veh: 1, liv: 3, run: 1 }], turn('c0', 'vIn', 'vAt'), ['move', 'c0', 'vB', 3], ['wait', 3], ['set', 'c0', 'run', 0], ['pbub', 'p', 'stop', 3],
        ['extras', 'x', 1, ['k'], { r: 10, f: p => p.age >= 5 && p.age <= 12, face: 'vAt' }], ['sfx', 'ente', 0.4], ['move', 'du', 'd1', 9], ['wait', 4], ['bub', 'x0', 'herz'], ['set', 'du', 'lag', 1], ['wait', 2.5], ['set', 'du', 'lag', 0], ['bub', 'p', 'lachen'], ['wait', 2.5], ['fx', 'flash', 'k', { dz: 9, dur: 0.6 }],
        ['unprop', 'du'], ['face', 'p', 'vIn'], ['bub', 'p', 'nett'], ['set', 'c0', 'run', 1], ['move', 'c0', 'vOut', 5], ['rel', 'x0'], ['rel', 'p'], ['wait', 5], ['unprop', 'c0']],
      line: () => L('Eine Ente führt ihre Küken über die Straße – alles wartet', 'A duck is leading her ducklings across the road – everything waits'),
      res: B => L('Alle fünf Küken drüben. ' + B.roles.p.first + ' hat persönlich abgesichert', 'All five ducklings across. ' + B.roles.p.first + ' saw to it personally'),
      fin(B, H) { H.herz(0.3); H.mood(B.roles.p, 1); } },

    { nr: 45, id: 'storch', g: 'T', ic: 'tupfer', cool: 6, w: 0.6, main: 'a', demo: true, ruf: { gemuetlich: 0.5 },
      name: L('Störche und Zugvögel', 'Storks and wild geese'),
      when: H => (H.season === 0 || H.season === 2) && H.hour >= 7 && H.hour < 18 && !H.rain,
      cast(H) { const ch = bF(H, HOMES()); if (!ch) return null; const ce = H.center(ch.b), d = SIM.DB(ch.b), a = H.near(ch.F.at, 10, p => p.age >= 5, 1)[0]; const B = mk(H, ch.F, { a: [1.2, 0.4] }, a ? { a } : {}, { spring: H.season === 0 });
        B.sp.roof = [ce[0], ce[1], 16 + 8 * Math.max(d.w, d.h)]; B.sp.skyA = [ce[0] - 150, ce[1] - 40, 70]; B.sp.skyB = [ce[0] + 170, ce[1] + 30, 70]; return B; },
      steps: [...when(B => B.spring, [['prop', 'sk', 'stork', 'skyA', { fly: 1 }], ['move', 'sk', 'roof', 4], ['wait', 4], ['set', 'sk', 'fly', 0], ['prop', 'ns', 'storknest', 'roof'], ['sfx', 'storch', 0.3], ['go', 'a', 'a'], ['face', 'a', 'door'], ['bub', 'a', 'idee'], ['wait', 8], ['unprop', 'sk'], ['unprop', 'ns']]),
        ...when(B => !B.spring, [['prop', 'gs', 'geeseV', 'skyA', { n: 7, shadow: 1 }], ['sfx', 'gaense', 0.3], ['move', 'gs', 'skyB', 12], ['go', 'a', 'a'], ['face', 'a', 'out'], ['bub', 'a', 'traurig'], ['wait', 12], ['unprop', 'gs']])] },

    { nr: 28, id: 'viehtrieb', g: 'S', col: 'gelb', ic: 'kuh', cool: 8, w: 0.6, main: 'f', demo: true, ruf: { gemuetlich: 1 },
      name: L('Viehtrieb', 'Cattle drive'), doing: { f: L('treibt die Kühe über die Straße', 'driving the cows across the road'), k: L('streichelt eine Kuh', 'stroking a cow') },
      when: H => (H.season === 0 || H.season === 2) && H.hour >= 7 && H.hour < 11 && !H.rain,
      cast(H) { const ch = bF(H, ['dairyfarm', 'hof'], b => b.t === 'dairyfarm' || !!(window.TIERE && TIERE.kuehe(b) > 0)); /* 32-HOF: Höfe mit Kühen */ if (!ch) return null; const f = H.workers(ch.b).find(p => H.free(p, { work: ch.b.id })) || H.near(ch.F.at, 14, adult, 1)[0]; if (!f) return null; const k = H.near(ch.F.at, 14, kid, 1)[0];
        const B = rd(H, ch.F, { f: [1.4, -0.6], k: [1.5, 1.0] }, k ? { f, k } : { f }, { herbst: H.season === 2 }, 10); if (!B) return null; const o = B.o; B.sp.h0 = [B.sp.vAt[0] - o[0] * 22, B.sp.vAt[1] - o[1] * 22]; B.sp.h1 = [B.sp.vAt[0] + o[0] * 60, B.sp.vAt[1] + o[1] * 60]; return B; },
      steps: [['prop', 'st', 'stick', '@f', { hold: 1 }], ['go', 'f', 'f'], ['prop', 'c0', 'cow', 'h0', { v: 0 }], ['prop', 'c1', 'cow', 'h0', { v: 1 }], ['prop', 'c2', 'cow', 'h0', { v: 2 }], ...when(B => B.herbst, [['set', 'c0', 'crown', 1], ['set', 'c1', 'bell', 1], ['set', 'c2', 'crown', 1]]),
        ['sfx', 'kuhglocke', 0.5], ['move', 'c0', 'vAt', 4], ['wait', 1.5], ['move', 'c1', 'vAt', 4.5], ['prop', 'car', 'car', 'vIn', { veh: 1, liv: 1, run: 1 }], turn('car', 'vIn', 'vAt'), ['move', 'car', 'vC', 3], ['wait', 1.5], ['move', 'c2', 'vAt', 5], ['wait', 1.5], ['set', 'car', 'run', 0],
        ['move', 'c0', 'h1', 6], ['set', 'c1', 'stop', 1], ['go', 'k', 'k'], ['face', 'k', 'vAt'], ['bub', 'k', 'herz'], ['fx', 'hearts', 'vAt', { dz: 8, dur: 2.5 }], ['sfx', 'muh', 0.4], ['wait', 3], ['bub', 'f', 'lachen'], ['set', 'c1', 'stop', 0], ['move', 'c1', 'h1', 6], ['wait', 1.5], ['move', 'c2', 'h1', 5.5], ['rel', 'k'], ['wait', 5.5],
        ['unprop', 'c0'], ['unprop', 'c1'], ['unprop', 'c2'], ['unprop', 'st'], ['set', 'car', 'run', 1], ['move', 'car', 'vOut', 5], ['rel', 'f'], ['wait', 5], ['unprop', 'car']],
      line: B => B.herbst ? L('Die Kühe kommen geschmückt von der Hochweide heim', 'The cows come home from the high meadows, crowned with flowers') : L('Die Kühe ziehen auf die Weide – die Straße gehört kurz ihnen', 'The cows are off to pasture – the road is theirs for a moment'),
      res: () => L('Drei Kühe, ein wartendes Auto, niemand hatte es eilig', 'Three cows, one waiting car, nobody in a hurry'),
      fin(B, H) { H.herz(0.3); if (B.roles.k) H.mood(B.roles.k, 1.5); } },

    // =====================================================================================================
    // S3 – Höfe und Markt
    // =====================================================================================================
    { nr: 27, id: 'ernte', g: 'S', col: 'gelb', ic: 'ballen', cool: 8, w: 0.7, main: 'f', demo: true, ruf: { fleissig: 0.8, gemuetlich: 0.4 },
      name: L('Erntetag', 'Harvest day'), doing: { f: L('fährt die Ernte ein', 'bringing in the harvest'), '*': L('hilft bei der Ernte', 'helping with the harvest') },
      when: H => H.cal && (H.cal.month === 7 || H.cal.month === 8) && H.hour >= 9 && H.hour < 18 && !H.rain && H.blds(['landmaschinen']).length > 0,   // 31-FIX: Erntetag mit Traktor erst mit Landmaschinen-Händler
      cast(H) { const ch = bF(H, ['feld']); if (!ch) return null; const hf = H.blds(['hof'])[0], f = (hf && H.workers(hf).find(p => H.free(p, { work: hf.id }))) || H.near(ch.F.at, 16, adult, 1)[0]; if (!f) return null;
        const ce = H.center(ch.b), B = mk(H, ch.F, { f: [0.6, 0], h0: [0.8, 1.2], h1: [0.9, -1.2], b0: [0.4, 1.8], b1: [0.4, -1.8] }, { f }); B.sp.t0 = [ce[0] - 20, ce[1]]; B.sp.t1 = [ce[0] + 20, ce[1]]; B.sp.t2 = B.sp.door; return B; },
      steps: [['prop', 'tr', 'tractor', 't0', { veh: 1, run: 1, trailer: 'empty' }], ['sfx', 'traktor', 0.4], turn('tr', 't0', 't1'), ['move', 'tr', 't1', 5], ['fx', 'dust', 't0', { dur: 5 }], ['go', 'f', 'f'], ['extras', 'x', 2, ['h0', 'h1'], { r: 14, f: p => p.age >= 12, face: 'f' }], ['prop', 'pf0', 'pitchfork', '@x0', { hold: 1 }], ['prop', 'pf1', 'pitchfork', '@x1', { hold: 1 }],
        ['prop', 'b0', 'haybale', 'b0'], ['prop', 'b1', 'haybale', 'b1'], ['wait', 2], turn('tr', 't1', 't2'), ['move', 'tr', 't2', 4], ['wait', 4], ['set', 'tr', 'run', 0], ['move', 'b0', 't2', 1.2, { z1: 5 }], ['wait', 1.3], ['unprop', 'b0'], ['set', 'tr', 'trailer', 'half'], ['move', 'b1', 't2', 1.2, { z1: 5 }], ['wait', 1.3], ['unprop', 'b1'], ['set', 'tr', 'trailer', 'hay'],
        ['bub', 'f', 'lachen'], ['prop', 'jg', 'jug', '@f', { hold: 1 }], ['bub', 'x0', 'nett'], ['bub', 'x1', 'lachen'], ['wait', 3], ['unprop', 'jg'], ['unprop', 'pf0'], ['unprop', 'pf1'], ['call', (B, H, I) => { for (const r of ['x0', 'x1']) if (I.roles[r]) { H.rel(B.roles.f, I.roles[r], 5); H.mood(I.roles[r], 0.8); } }], ['rel', 'x0'], ['rel', 'x1'], ['set', 'tr', 'run', 1], turn('tr', 't2', 't0'), ['move', 'tr', 't0', 5], ['wait', 5], ['unprop', 'tr']],
      line: B => L('Erntetag: ' + B.roles.f.first + ' holt mit dem Traktor das Heu ein', 'Harvest day: ' + B.roles.f.first + ' is bringing in the hay by tractor'),
      res: () => L('Der Anhänger ist voll, die Scheune auch', 'The trailer is full, and so is the barn'),
      fin(B, H) { H.mood(B.roles.f, 1.5); } },

    { nr: 33, id: 'wochenmarkt', g: 'S', col: 'gelb', ic: 'korb', cool: 5, w: 0.9, main: 'v0', demo: true, ruf: { gemuetlich: 0.8, lebendig: 0.6 },
      name: L('Wochenmarkt', 'Weekly market'), doing: { v0: L('verkauft am Marktstand', 'selling at a market stall'), v1: L('verkauft am Marktstand', 'selling at a market stall'), '*': L('kauft auf dem Wochenmarkt ein', 'shopping at the market') },
      when: H => sat(H) && H.hour >= 7.5 && H.hour < 12.5 && !H.rain && H.season !== 3,
      cast(H) { const ch = bF(H, ['square']); if (!ch) return null; const fs = H.blds(['hof', 'dairyfarm', 'orchard', 'farmstand', 'huehner']); if (!fs.length) return null; const vs = fs.map(b => H.workers(b)).flat().filter(p => H.free(p, { work: p.job })).slice(0, 2); if (!vs.length) return null;
        const roles = { v0: vs[0] }; if (vs[1]) roles.v1 = vs[1]; return mk(H, ch.F, { s0: [1.0, -1.0], s1: [1.0, 1.0], v0: [0.7, -1.0], v1: [0.7, 1.0], c0: [1.5, -1.0], c1: [1.5, 1.0], c2: [1.9, 0] }, roles); },
      steps: [['prop', 's0', 'stall', 's0', { v: 'veg', up: 0 }], ['prop', 's1', 'stall', 's1', { v: 'cheese', up: 0 }], ['go', 'v0', 'v0', { nowait: 1, face: 'out' }], ['go', 'v1', 'v1', { nowait: 1, face: 'out' }], ['waitgo'], ['tween', 's0', 'up', 1, 1.5], ['tween', 's1', 'up', 1, 1.5], ['wait', 1.6],
        ['extras', 'x', 3, ['c0', 'c1', 'c2'], { r: 16, f: p => p.age >= 14, face: 'v0' }], ['prop', 'k0', 'basket', '@x0', { hold: 1 }], ['prop', 'k1', 'basket', '@x1', { hold: 1 }], ['talk', 'v0', 'x0', 2.5], ['fx', 'coin', '@x0', { to: 's0', dz: 5.5, dur: 0.8 }], ['sfx', 'geld', 0.3], ['bub', 'x0', 'nett'],
        ['talk', 'v1', 'x1', 2.5], ['fx', 'coin', '@x1', { to: 's1', dz: 5.5, dur: 0.8 }], ['bub', 'x1', 'lachen'], ['go', 'x2', 'c0'], ['face', 'x2', 'x0'], ['talk', 'x2', 'x0', 3], ['bub', 'x2', 'lachen'], ['wait', 4],
        ['call', (B, H, I) => { for (const r of ['x0', 'x1', 'x2']) if (I.roles[r]) H.mood(I.roles[r], 0.8); if (I.roles.x0 && I.roles.x2) H.rel(I.roles.x0, I.roles.x2, 3); }], ['unprop', 'k0'], ['unprop', 'k1'], ['rel', 'x0'], ['rel', 'x1'], ['rel', 'x2'], ['wait', 6], ['tween', 's0', 'up', 0, 1.5], ['tween', 's1', 'up', 0, 1.5], ['wait', 1.6], ['unprop', 's0'], ['unprop', 's1']],
      line: B => L('Wochenmarkt auf dem kleinen Stadtplatz – ' + B.roles.v0.first + ' hat den Stand aufgebaut', 'Weekly market on the Little Town Square – ' + B.roles.v0.first + ' has set up the stall'),
      res: () => L('Körbe voll, Kasse voll, und der neueste Tratsch ist auch verteilt', 'Baskets full, till full, and the latest gossip well distributed'),
      fin(B, H) { for (const r of ['v0', 'v1']) if (B.roles[r]) { B.roles[r].geld = (B.roles[r].geld || 0) + 6; H.mood(B.roles[r], 1); } H.herz(0.3); } },

    // =====================================================================================================
    // S3 – Wetter
    // =====================================================================================================
    { nr: 58, id: 'schnee', g: 'S', col: 'gelb', ic: 'schnee', cool: 3, w: 0.9, ev: ['snowStart'], main: 'k0', demo: true, ruf: { gemuetlich: 0.6, lebendig: 0.4 },
      name: L('Schneeballschlacht', 'Snowball fight'), doing: { '*': L('ist mitten in einer Schneeballschlacht', 'in the middle of a snowball fight'), e: L('kratzt das Auto frei', 'scraping the car clear') },
      when: H => H.season === 3 && H.snow && H.hour >= 8 && H.hour < 17 && !H.rain,   // 28-WINTER: nur bei liegendem Schnee
      cast(H) { const ch = anyHome(H, kid); if (!ch) return null; const ks = H.near(ch.F.at, 14, p => kid(p) && p !== ch.p, 3); if (!ks.length) return null; const roles = { k0: ch.p, k1: ks[0] }; if (ks[1]) roles.k2 = ks[1]; if (ks[2]) roles.k3 = ks[2]; const e = H.near(ch.F.at, 10, p => adult(p) && p.auto, 1)[0]; if (e) roles.e = e;
        return mk(H, ch.F, { k0: [1.2, -1.5], k2: [1.6, -2.1], k1: [1.2, 1.5], k3: [1.6, 2.1], w0: [1.2, -0.9], w1: [1.2, 0.9], e: [0.7, 0] }, roles); },
      steps: [['go', 'k0', 'k0', { run: 1, nowait: 1 }], ['go', 'k1', 'k1', { run: 1, nowait: 1 }], ['go', 'k2', 'k2', { run: 1, nowait: 1 }], ['go', 'k3', 'k3', { run: 1, nowait: 1 }], ['go', 'e', 'e', { nowait: 1 }], ['waitgo'], ['prop', 'w0', 'snowwall', 'w0'], ['prop', 'w1', 'snowwall', 'w1'], ['prop', 'sc', 'scraper', '@e', { hold: 1 }],
        ['face', 'k0', 'k1'], ['face', 'k1', 'k0'], ['face', 'k2', 'k1'], ['face', 'k3', 'k0'], ['bub', 'k0', 'lachen'], ['fx', 'snowball', '@k0', { to: '@k1', dz: 6, tz: 6, dur: 0.7 }], ['wait', 0.8], ['fx', 'splash', '@k1', { dur: 0.5, c: 'w' }], ['fx', 'snowball', '@k1', { to: '@k0', dz: 6, tz: 6, dur: 0.7 }], ['fx', 'snowball', '@k3', { to: 'w0', dz: 6, tz: 3, dur: 0.7 }], ['wait', 1],
        ['bub', 'k1', 'lachen'], ['fx', 'snowball', '@k2', { to: '@k3', dz: 6, tz: 6, dur: 0.7 }], ['wait', 0.9], ['fx', 'splash', '@k3', { dur: 0.5, c: 'w' }], ['bub', 'k3', 'schnee'], ['wait', 1.2], ['face', 'k0', 'e'], ['fx', 'snowball', '@k0', { to: '@e', dz: 6, tz: 8, dur: 0.8 }], ['wait', 0.9], ['fx', 'splash', '@e', { dur: 0.5, c: 'w' }], ['face', 'e', 'k0'], ['bub', 'e', 'naja'], ['wait', 1.2],
        ['unprop', 'sc'], ['fx', 'snowball', '@e', { to: '@k0', dz: 7, tz: 6, dur: 0.7 }], ['bub', 'e', 'lachen'], ['bub', 'k0', 'lachen'], ['bub', 'k2', 'lachen'], ['wait', 3], ['call', (B, H, I) => { moodAll(B, H, I, 1.5); H.rel(B.roles.k0, B.roles.k1, 5); }], ['rel', 'e'], ['wait', 2], ['unprop', 'w0'], ['unprop', 'w1']],
      line: B => L('Schnee! ' + B.roles.k0.first + ' und ' + B.roles.k1.first + ' eröffnen die Schneeballschlacht', 'Snow! ' + B.roles.k0.first + ' and ' + B.roles.k1.first + ' open the snowball fight'),
      res: B => B.roles.e ? L('Unentschieden. ' + B.roles.e.first + ' hat auch einen abbekommen – und zurückgeworfen', 'A draw. ' + B.roles.e.first + ' caught one too – and threw one back') : L('Unentschieden, rote Nasen, nasse Handschuhe', 'A draw, red noses, wet mittens') },

    { nr: 41, id: 'schneepflug', g: 'S', col: 'blau', ic: 'schnee', cool: 2, w: 0.8, ev: ['snowStart'], main: 'a', demo: true, ruf: { sicher: 0.5, fleissig: 0.4 },
      name: L('Schneepflug', 'Snowplow'), doing: { a: L('schaufelt den Gehsteig frei', 'shoveling the sidewalk'), b: L('schaufelt den Gehsteig frei', 'shoveling the sidewalk') },
      when: H => H.season === 3 && H.snow && H.hour >= 5.5 && H.hour < 10 && !H.rain,   // 28-WINTER
      // Pflug = Traktor mit Schild, sobald es Baufirma oder Landmaschinen-Betrieb gibt (ein eigener Bauhof ist noch kein Gebäude)
      cast(H) { const ch = anyHome(H, p => p.age >= 16 && p.age <= 70); if (!ch) return null; const n = H.near(ch.F.at, 10, p => p.age >= 16 && p.home !== ch.p.home, 1)[0]; return rd(H, ch.F, { a: [1.3, -0.5], b: [1.3, 1.6] }, n ? { a: ch.p, b: n } : { a: ch.p }, { hof: H.blds(['baufirma', 'landmaschinen']).length > 0 }, 11); },
      steps: [['prop', 'sh0', 'snowshovel', '@a', { hold: 1 }], ['prop', 'sh1', 'snowshovel', '@b', { hold: 1 }], ['go', 'a', 'a', { nowait: 1 }], ['go', 'b', 'b', { nowait: 1 }], ['waitgo'], ['fx', 'snowball', '@a', { to: 'door', dz: 3, tz: 2, dur: 0.6 }], ['wait', 1], ['fx', 'snowball', '@b', { to: 'door', dz: 3, tz: 2, dur: 0.6 }], ['wait', 1.2], ['bub', 'a', 'kalt'],
        ...when(B => B.hof, [['prop', 'pl', 'tractor', 'vIn', { veh: 1, run: 1, plough: 1, beacon: 1 }], turn('pl', 'vIn', 'vOut'), ['sfx', 'traktor', 0.4], ['move', 'pl', 'vOut', 9], ['fx', 'snowball', 'vAt', { to: 'a', dz: 2, tz: 1, dur: 4, n: 8 }], ['wait', 4.5], ['face', 'a', 'vAt'], ['bub', 'a', 'naja'], ['bub', 'b', 'lachen'], ['wait', 4.5], ['unprop', 'pl']]),
        ...when(B => !B.hof, [['face', 'a', 'b'], ['face', 'b', 'a'], ['talk', 'a', 'b', 3], ['bub', 'b', 'lachen'], ['wait', 2]]),
        ['fx', 'snowball', '@a', { to: 'door', dz: 3, tz: 2, dur: 0.6 }], ['wait', 1.5], ['prop', 'tm', 'thermos', '@b', { hold: 1 }], ['bub', 'b', 'kaffee'], ['bub', 'a', 'nett'], ['wait', 2.5], ['unprop', 'tm'], ['unprop', 'sh0'], ['unprop', 'sh1'], ['rel', 'b']],
      line: B => B.hof ? L('Der Schneepflug räumt die Straße', 'The snowplow is clearing the road') : L(B.roles.a.first + ' schaufelt Schnee – einen Pflug hat Fogwick noch nicht', B.roles.a.first + ' is shoveling snow – Fogwick has no plow yet'),
      res: B => B.hof ? L('Straße frei. Der Gehsteig allerdings wieder zu', 'Road clear. The sidewalk, however, is buried again') : L('Gehsteig frei, heißer Tee geteilt', 'Pavement clear, hot tea shared'),
      fin(B, H) { if (B.roles.b) H.rel(B.roles.a, B.roles.b, 6); } },

    { nr: 61, id: 'glatteis', g: 'T', ic: 'tupfer', cool: 3, w: 0.6, main: 'a', demo: true,
      name: L('Glatteis-Morgen', 'Icy morning'), doing: { a: L('schlittert über den Gehsteig', 'skating along the sidewalk') },
      when: H => H.season === 3 && H.hour >= 6 && H.hour < 9.5,
      cast(H) { const ch = anyHome(H, p => p.age >= 14 && p.age <= 60); if (!ch) return null; return mk(H, ch.F, { a0: [1.0, -1.6], a1: [1.0, 0.4], a2: [1.0, 1.8], g: [1.3, 0.4] }, { a: ch.p }); },
      steps: [['prop', 'ic', 'icepatch', 'a1'], ['go', 'a', 'a0'], ['go', 'a', 'a1', { run: 1 }], ['pbub', 'a', 'rutsch', 1.5], ['fx', 'sparkle', 'a1', { dz: 1, dur: 1.2 }], ['go', 'a', 'a2', { run: 1 }], ['bub', 'a', 'lachen'], ['wait', 1.5], ['prop', 'gb', 'gritbucket', '@a', { hold: 1 }], ['go', 'a', 'g'], ['fx', 'dust', 'a1', { dur: 1.5 }], ['wait', 1.5], ['unprop', 'gb'], ['unprop', 'ic']] },

    { nr: 62, id: 'nebelmorgen', g: 'T', ic: 'tupfer', cool: 2, w: 0.7, ev: ['fogMorning'], main: 'a', demo: true, ruf: { geheimnisvoll: 0.6 },
      name: L('Nebelmorgen', 'Foggy morning'), doing: { a: L('geht mit der Laterne durch den Nebel', 'walking through the fog with a lantern') },
      when: H => H.hour >= 5 && H.hour < 7.2 && !H.rain,
      cast(H) { const ch = anyHome(H, p => p.age >= 16); if (!ch) return null; const n = H.near(ch.F.at, 10, p => p.age >= 16 && p.home !== ch.p.home, 1)[0], sp = { a: [1.3, -1.8], m: [1.3, 0], b: [1.3, 1.8] }, roles = n ? { a: ch.p, b: n } : { a: ch.p }; return rd(H, ch.F, sp, roles, null, 9) || mk(H, ch.F, sp, roles, { noCar: 1 }); },
      steps: [['prop', 'l0', 'handlantern', '@a', { hold: 1, glow: 1 }], ['prop', 'l1', 'handlantern', '@b', { hold: 1, glow: 1 }], ['go', 'a', 'a', { nowait: 1 }], ['go', 'b', 'b', { nowait: 1 }], ['waitgo'], ['sfx', 'nebelhorn', 0.3],
        ...when(B => !B.noCar, [['prop', 'c0', 'car', 'vIn', { veh: 1, liv: 0, run: 1, lights: 1, slow: 1 }], turn('c0', 'vIn', 'vOut'), ['move', 'c0', 'vOut', 14]]),
        ['go', 'a', 'm', { nowait: 1 }], ['go', 'b', 'm'], ['face', 'a', 'b'], ['face', 'b', 'a'], ['bub', 'a', 'nett'], ['bub', 'b', 'nett'], ['wait', 2], ['go', 'a', 'b', { nowait: 1 }], ['go', 'b', 'a'], ['wait', 6], ['unprop', 'l0'], ['unprop', 'l1'], ['unprop', 'c0']] },

    { nr: 59, id: 'hitze', g: 'S', col: 'gelb', ic: 'sonne', cool: 4, w: 0.7, ev: ['heat'], main: 'k0', demo: true, ruf: { lebendig: 0.5 },
      name: L('Hitzetag', 'Heatwave'), doing: { '*': L('kühlt sich am Rasensprenger ab', 'cooling off in the sprinkler'), o: L('sucht Schatten', 'looking for shade') },
      when: H => H.season === 1 && H.hour >= 12 && H.hour < 17.5 && !H.rain,
      cast(H) { const ch = bF(H, ['park', 'lido']) || anyHome(H, kid); if (!ch) return null; const ks = H.near(ch.F.at, 16, kid, 3); if (!ks.length) return null; const roles = { k0: ks[0] }; if (ks[1]) roles.k1 = ks[1]; if (ks[2]) roles.k2 = ks[2]; const o = H.near(ch.F.at, 14, p => p.age >= 62, 1)[0]; if (o) roles.o = o;
        return mk(H, ch.F, { spr: [1.4, 0], k0: [1.4, -0.9], k1: [1.4, 0.9], k2: [2.0, 0], o: [0.5, 1.6] }, roles); },
      steps: [['fx', 'heat', 'spr', { dz: 2, dur: 30 }], ['go', 'o', 'o', { nowait: 1, face: 'out' }], ['prop', 'fn', 'handfan', '@o', { hold: 1 }], ['bub', 'o', 'heiss'], ['prop', 'sr', 'sprinkler', 'spr', { on: 0 }], ['go', 'k0', 'k0', { nowait: 1 }], ['go', 'k1', 'k1', { nowait: 1 }], ['go', 'k2', 'k2', { nowait: 1 }], ['waitgo'], ['bub', 'k0', 'heiss'], ['wait', 1.5],
        ['set', 'sr', 'on', 1], ['sfx', 'sprenger', 0.4], ['fx', 'water', 'spr', { to: 'k0', dz: 2, tz: 6, dur: 12 }], ['fx', 'water', 'spr', { to: 'k1', dz: 2, tz: 6, dur: 12 }], ['pace', 'k0', 'k0', 'k1', 3], ['pace', 'k1', 'k1', 'k2', 3], ['bub', 'k0', 'lachen'], ['wait', 3], ['fx', 'splash', 'spr', { dur: 1 }], ['bub', 'k1', 'lachen'], ['wait', 3], ['go', 'k2', 'spr', { run: 1 }], ['bub', 'k2', 'lachen'], ['wait', 3],
        ['bub', 'o', 'lachen'], ['wait', 3], ['set', 'sr', 'on', 0], ['call', (B, H, I) => moodAll(B, H, I, 1.2)], ['unprop', 'fn'], ['unprop', 'sr'], ['rel', 'o']],
      line: B => L('Die Luft flimmert – ' + B.roles.k0.first + ' hat den Rasensprenger entdeckt', 'The air is shimmering – ' + B.roles.k0.first + ' has found the sprinkler'),
      res: () => L('Alle nass, alle froh. Die Eisdiele meldet Rekord', 'Everyone soaked, everyone happy. The ice cream parlour reports a record') },

    // =====================================================================================================
    // S3 – Feste und Jahreszeiten
    // =====================================================================================================
    { nr: 64, id: 'flohmarkt', g: 'S', col: 'gelb', ic: 'troedel', cool: 20, w: 0.7, main: 'a', demo: true, ruf: { gemuetlich: 0.5, lebendig: 0.6 },
      name: L('Flohmarkt', 'Flea market'), doing: { a: L('verkauft Trödel', 'selling bric-a-brac'), '*': L('stöbert auf dem Flohmarkt', 'browsing the flea market') },
      when: H => sun(H) && H.hour >= 9 && H.hour < 14 && !H.rain && H.season !== 3 && H.sl.fol.floh !== 0,
      cast(H) { const ch = bF(H, ['square', 'park', 'grange']); if (!ch) return null; const a = H.near(ch.F.at, 20, p => p.age >= 30, 1)[0]; if (!a) return null; return mk(H, ch.F, { t0: [1.1, -1.0], t1: [1.1, 1.0], bl: [1.7, 0], a: [0.8, -1.0], c0: [1.6, -1.2], c1: [1.6, 1.0], c2: [2.2, 0.2] }, { a }, { ask: H.sl.fol.floh == null }); },
      steps: [['prop', 't0', 'fleatable', 't0', { v: 0 }], ['prop', 't1', 'fleatable', 't1', { v: 1, glint: 1 }], ['prop', 'bl', 'fleablanket', 'bl'], ['go', 'a', 'a', { face: 'out' }], ['extras', 'x', 3, ['c0', 'c1', 'c2'], { r: 16, f: p => p.age >= 8, face: 't0' }],
        ['bub', 'x0', 'frage'], ['talk', 'a', 'x0', 2.5], ['fx', 'coin', '@x0', { to: 't0', dz: 5.5, dur: 0.8 }], ['prop', 'fl', 'floorlamp', '@x0', { hold: 1 }], ['bub', 'x0', 'lachen'], ['wait', 1.5], ['face', 'x1', 't1'], ['fx', 'sparkle', 't1', { dz: 5, dur: 3 }], ['bub', 'x1', 'idee'], ['wait', 3], ['bub', 'x2', 'herz'], ['wait', 4],
        ['call', (B, H, I) => { moodAll(B, H, I, 0.8); if (B.ask) H.antrag(I.def, B, I.def.antrag.floh); }], ['unprop', 'fl'], ['rel', 'x0'], ['rel', 'x1'], ['rel', 'x2'], ['wait', 5], ['unprop', 't0'], ['unprop', 't1'], ['unprop', 'bl']],
      line: B => L('Flohmarkt! ' + B.roles.a.first + ' hat den halben Dachboden mitgebracht', 'Flea market! ' + B.roles.a.first + ' has brought half the attic'),
      res: () => L('Eine Stehlampe hat ein neues Zuhause. Ein Tisch hat gefunkelt', 'A floor lamp has a new home. One table had a certain glint'),
      // der Funkel-Tisch: fund.js darf beim Antippen ein Fundstück vergeben (H.sl.fol.flohFund = Tag) – freiwillig, ohne Zeitdruck
      fin(B, H) { B.roles.a.geld = (B.roles.a.geld || 0) + 4; H.sl.fol.flohFund = H.day; },
      antrag: { floh: { key: 'floh', who: 'a', title: L('{f} fragt: Darf es jeden Monat einen Flohmarkt geben?', '{f} asks: may we hold a flea market every month?'),
        lines: [L('{greet}, heute haben wir einfach ein paar Tische aufgestellt. Es war so nett! Dürfen wir das einmal im Monat am Sonntag machen? Wir räumen auch alles wieder weg.', '{greet}, today we simply put out a few tables. It was lovely! May we do it one Sunday a month? We will tidy everything away again.')],
        def: 'selten', still: L('Keine Antwort – der Flohmarkt findet ab und zu einfach statt.', 'No answer – the flea market simply happens now and then.'),
        opts: [{ id: 'ja', label: L('Ja, jeden Monat', 'Yes, every month'), res: L('Der Flohmarkt ist jetzt fest im Kalender.', 'The flea market is now a fixture in the calendar.'), eff: (B, H) => { H.sl.fol.floh = 2; H.herz(1); H.mood(B.roles.a, 1.5); } },
          { id: 'selten', label: L('Ab und zu, ohne festen Termin', 'Now and then, no fixed date'), res: L('Der Flohmarkt kommt, wenn jemand Lust hat.', 'The flea market happens when someone feels like it.'), eff: (B, H) => { H.sl.fol.floh = 1; } },
          { id: 'nein', label: L('Lieber nicht', 'Rather not'), res: L('Die Tische bleiben auf dem Dachboden.', 'The tables stay in the attic.'), eff: (B, H) => { H.sl.fol.floh = 0; H.mood(B.roles.a, -1); } }] } } },

    { nr: 65, id: 'festaufbau', g: 'S', col: 'gelb', ic: 'wimpel', cool: 2, w: 1, ev: ['festSoon'], evOnly: true, main: 'w0', demo: true, ruf: { lebendig: 0.8 },
      name: L('Fest-Aufbau', 'Setting up for the fair'), doing: { '*': L('baut für das Fest auf', 'setting up for the fair') },
      cast(H, seed) { const b = (seed && seed.b) || H.blds(['square'])[0] || H.blds(['rathaus'])[0]; if (!b) return null; const F = H.front(b), ws = H.near(F.at, 18, p => p.age >= 16 && p.age <= 60, 3); if (ws.length < 2) return null; const roles = {}; ws.forEach((p, i) => { roles['w' + i] = p; });
        const sp = { st: [1.2, 0], bA: [1.9, -1.0], bB: [1.9, 1.0], pA: [0.6, -1.8], pB: [0.6, 1.8], w0: [1.5, -0.5], w1: [1.5, 0.5], w2: [0.8, 1.6], k: [2.4, 0] }; return rd(H, F, sp, roles, null, 9) || mk(H, F, sp, roles, { noV: 1 }); },
      steps: [...when(B => !B.noV, [...vin('lk', 'truck', { liv: 'fest' }, 5), ['set', 'lk', 'open', 1]]), ['go', 'w0', 'w0', { nowait: 1 }], ['go', 'w1', 'w1', { nowait: 1 }], ['go', 'w2', 'w2', { nowait: 1 }], ['waitgo'],
        ['prop', 'stg', 'stage', 'st', { up: 0 }], ['sfx', 'hammer', 0.4], ['tween', 'stg', 'up', 1, 4], ['wait', 4], ['prop', 'b0', 'beerbench', 'bA'], ['wait', 1], ['prop', 'b1', 'beerbench', 'bB'], ['prop', 'pA', 'post', 'pA'], ['prop', 'pB', 'post', 'pB'], ['prop', 'ld', 'ladder', 'pB', { h: 12 }], ['go', 'w2', 'pB'], ['wait', 1.5],
        ['prop', 'bn', 'bunting', null, { a: 'pA', b: 'pB' }], ['fx', 'sparkle', 'st', { dz: 12, dur: 2 }], ['unprop', 'ld'], ['bub', 'w0', 'lachen'], ['extras', 'x', 1, ['k'], { r: 12, f: kid, face: 'st' }], ['bub', 'x0', 'herz'], ['wait', 3], ['rel', 'x0'], ['rel', 'w0'], ['rel', 'w1'], ['rel', 'w2'],
        ...when(B => !B.noV, [['set', 'lk', 'open', 0], ...vout('lk', 5)]), ['wait', 2]],
      // Bühne, Bänke und Wimpel bleiben bis zum Fest-Ende stehen: gezeichnet aus H.sl.fol.festDeko (nicht aus der Szene)
      line: () => L('Morgen ist Fest: die Bühne wird aufgebaut', 'Fair tomorrow: the stage is going up'),
      res: () => L('Bühne steht, Wimpel hängen – ganz Fogwick freut sich auf morgen', 'Stage up, bunting hung – all of Fogwick is looking forward to tomorrow'),
      fin(B, H) { H.sl.fol.festDeko = { bid: B.b ? B.b.id : 0, d: H.day }; for (const p of H.people) if (Math.random() < 0.3) H.mood(p, 0.4); } },

    { nr: 66, id: 'laternen', g: 'S', col: 'gelb', ic: 'laterne', cool: 20, w: 0.9, main: 'k0', demo: true, ruf: { gemuetlich: 1, geheimnisvoll: 0.3 },   // neutral gehalten: kein Bezug zum großen Licht oder zur Lantern Night aus Kapitel 2
      name: L('Laternenumzug', 'Lantern walk'), doing: { '*': L('geht beim Laternenumzug mit', 'walking in the lantern parade'), t: L('führt den Laternenumzug an', 'leading the lantern walk') },
      when: H => H.season === 2 && H.cal && H.cal.month === 10 && H.hour >= 17.5 && H.hour < 20 && !H.rain,
      cast(H) { const sc = H.blds(['schule', 'kindergarten', 'chapel'])[0]; if (!sc) return null; const F = H.front(sc), ks = H.near(F.at, 24, p => p.age >= 4 && p.age <= 11, 4); if (ks.length < 2) return null; const roles = {}; ks.forEach((k, i) => { roles['k' + i] = k; }); const t = H.workers(sc).find(p => H.free(p, { work: sc.id })) || H.near(F.at, 16, adult, 1)[0]; if (t) roles.t = t;
        const B = mk(H, F, { t: [1.0, -1.2], k0: [1.0, -0.6], k1: [1.0, 0], k2: [1.0, 0.6], k3: [1.0, 1.2], e0: [1.9, 2.5] }, roles); const end = H.blds(['square', 'brunnen', 'park'])[0], E = end && H.front(end);
        const tg = E || { at: H.spot(F, 1.2, 6), o: F.o, s: F.s }; ['t', 'k0', 'k1', 'k2', 'k3'].forEach((r, i) => { B.sp['z' + r] = H.fix(H.spot(tg, 1.2, (i - 2) * 0.6), tg); }); return B; },
      steps: [['prop', 'l0', 'paperlantern', '@k0', { hold: 1, v: 0, glow: 1 }], ['prop', 'l1', 'paperlantern', '@k1', { hold: 1, v: 1, glow: 1 }], ['prop', 'l2', 'paperlantern', '@k2', { hold: 1, v: 2, glow: 1 }], ['prop', 'l3', 'paperlantern', '@k3', { hold: 1, v: 3, glow: 1 }], ['prop', 'lt', 'handlantern', '@t', { hold: 1, glow: 1 }],
        ['go', 't', 't', { nowait: 1 }], ['go', 'k0', 'k0', { nowait: 1 }], ['go', 'k1', 'k1', { nowait: 1 }], ['go', 'k2', 'k2', { nowait: 1 }], ['go', 'k3', 'k3', { nowait: 1 }], ['waitgo'], ['sfx', 'kinderlied', 0.4], ['fx', 'notes', '@k1', { dz: 10, dur: 20 }], ['bub', 't', 'musik'], ['wait', 2],
        ['go', 't', 'zt', { nowait: 1 }], ['wait', 0.7], ['go', 'k0', 'zk0', { nowait: 1 }], ['wait', 0.7], ['go', 'k1', 'zk1', { nowait: 1 }], ['wait', 0.7], ['go', 'k2', 'zk2', { nowait: 1 }], ['wait', 0.7], ['go', 'k3', 'zk3', { nowait: 1 }], ['extras', 'x', 1, ['e0'], { r: 12, f: p => p.age >= 55, face: 'k1', nowait: 1 }], ['waitgo'],
        ['bub', 'x0', 'herz'], ['bub', 'k0', 'lachen'], ['bub', 'k2', 'musik'], ['wait', 4], ['call', (B, H, I) => moodAll(B, H, I, 1.5)], ['rel', 'x0'], ['unprop', 'l0'], ['unprop', 'l1'], ['unprop', 'l2'], ['unprop', 'l3'], ['unprop', 'lt']],
      line: B => L('Laternenumzug: ' + Object.keys(B.roles).filter(r => r[0] === 'k').length + ' kleine Lichter ziehen singend durch die Straße', 'Lantern walk: ' + Object.keys(B.roles).filter(r => r[0] === 'k').length + ' little lights go singing down the street'),
      res: () => L('Keine Laterne ist abgebrannt. Fast keine', 'Not one lantern caught fire. Well, hardly one'),
      fin(B, H) { H.herz(0.5); } },

    { nr: 67, id: 'hollowseve', g: 'S', col: 'gelb', ic: 'kuerbis', cool: 30, w: 1, main: 'k0', demo: true, ruf: { geheimnisvoll: 1, lebendig: 0.5 },   // der Geist wird nie beim Namen genannt (Anzeige bleibt „???“)
      name: L('Hollow’s Eve', 'Hollow’s Eve'), doing: { '*': L('zieht verkleidet von Tür zu Tür', 'going door to door in costume'), a: L('verteilt Süßes', 'handing out sweets') },
      when: H => H.season === 2 && H.cal && H.cal.month === 9 && H.cal.dom >= 3 && H.hour >= 18 && H.hour < 21 && !H.rain,
      cast(H) { const ch = anyHome(H, p => p.age >= 25); if (!ch) return null; const ks = H.near(ch.F.at, 20, p => p.age >= 5 && p.age <= 12 && p.home !== ch.p.home, 3); if (ks.length < 2) return null; const roles = { a: ch.p }; ks.forEach((k, i) => { roles['k' + i] = k; });
        const B = mk(H, ch.F, { a: [0.2, 0], k0: [0.7, -0.5], k1: [0.7, 0.2], k2: [0.7, 0.9], g: [0.8, 1.7], pk: [0.2, -0.9], away: [3, 3] }, roles); B.stat = { g: { look: 'kostuem', at: B.sp.away } }; return B; },
      steps: [['prop', 'pk', 'pumpkin', 'pk', { lit: 1 }], ['prop', 'm0', 'costume', '@k0', { hold: 1, v: 'sheet' }], ['prop', 'm1', 'costume', '@k1', { hold: 1, v: 'witch' }], ['prop', 'm2', 'costume', '@k2', { hold: 1, v: 'robot' }], ['go', 'k0', 'k0', { nowait: 1 }], ['go', 'k1', 'k1', { nowait: 1 }], ['go', 'k2', 'k2', { nowait: 1 }], ['go', 'g', 'g', { nowait: 1 }], ['waitgo'],
        ['sfx', 'klingel', 0.4], ['go', 'a', 'a', { face: 'out' }], ['bub', 'k0', 'lachen'], ['bub', 'a', 'angst'], ['wait', 1.2], ['bub', 'a', 'lachen'], ['prop', 'bw', 'sweetbowl', '@a', { hold: 1 }], ['fx', 'arc', '@a', { to: '@k0', dz: 6, tz: 5, dur: 0.5, c: 's' }], ['fx', 'arc', '@a', { to: '@k1', dz: 6, tz: 5, dur: 0.5, c: 's' }], ['wait', 0.6], ['fx', 'arc', '@a', { to: '@k2', dz: 6, tz: 5, dur: 0.5, c: 's' }], ['wait', 0.6],
        ['face', 'a', 'g'], ['fx', 'arc', '@a', { to: 'g', dz: 6, tz: 5, dur: 0.5, c: 's' }], ['wait', 0.8], ['bub', 'a', 'frage'], ['bub', 'g', 'nett'], ['wait', 1.5], ['unprop', 'bw'], ['rel', 'a', { home: 1 }], ['go', 'g', 'away', { nowait: 1 }], ['fade', 'g'], ['face', 'k1', 'away'], ['bub', 'k1', 'frage'], ['wait', 2], ['bub', 'k0', 'lachen'], ['call', (B, H, I) => moodAll(B, H, I, 1.5)], ['wait', 2], ['unprop', 'm0'], ['unprop', 'm1'], ['unprop', 'm2'], ['wait', 6], ['unprop', 'pk']],
      line: B => L('Hollow’s Eve: kleine Gespenster klingeln bei ' + B.roles.a.first, 'Hollow’s Eve: little ghosts ring ' + B.roles.a.first + '’s bell'),
      res: B => L(B.roles.a.first + ' schwört: Es waren vier Kinder. Gezählt wurden drei', B.roles.a.first + ' swears there were four children. Only three were counted'),
      fin(B, H) { H.mood(B.roles.a, 1); H.herz(0.3); } },

    { nr: 68, id: 'blaskapelle', g: 'S', col: 'gelb', ic: 'tuba', cool: 20, w: 0.8, ev: ['fest'], main: 'm0', demo: true, ruf: { lebendig: 1, gemuetlich: 0.4 },
      name: L('Umzug der Blaskapelle', 'Brass band parade'), doing: { '*': L('marschiert mit der Blaskapelle', 'marching with the brass band') },
      when: H => (sun(H) || !!G.S.fest) && H.hour >= 10 && H.hour < 16 && !H.rain && H.pop >= 50,
      cast(H) { const ch = bF(H, ['grange', 'fireshed', 'feuerwehr', 'rathaus']); if (!ch) return null; const ms = H.near(ch.F.at, 30, p => p.age >= 14 && p.age <= 70 && (likes(p, 'musik') || H.force), 3); if (ms.length < 2) return null; const roles = {}; ms.forEach((p, i) => { roles['m' + i] = p; });
        const B = rd(H, ch.F, { g0: [0.5, -1.5], g1: [0.5, 2.6] }, roles, null, 12); if (!B) return null; const d = [B.sp.vOut[0] - B.sp.vIn[0], B.sp.vOut[1] - B.sp.vIn[1]], n = Math.hypot(d[0], d[1]) || 1;
        ['m0', 'm1', 'm2'].forEach((r, i) => { B.sp['a' + r] = [B.sp.vIn[0] + d[0] / n * (30 - i * 11), B.sp.vIn[1] + d[1] / n * (30 - i * 11)]; B.sp['z' + r] = [B.sp.vOut[0] - d[0] / n * i * 11, B.sp.vOut[1] - d[1] / n * i * 11]; }); return B; },
      steps: [['prop', 'i0', 'bassdrum', '@m0', { hold: 1 }], ['prop', 'i1', 'trumpet', '@m1', { hold: 1 }], ['prop', 'i2', 'tuba', '@m2', { hold: 1 }], ['prop', 'h0', 'bandcap', '@m0', { hold: 1 }], ['prop', 'h1', 'bandcap', '@m1', { hold: 1 }], ['prop', 'h2', 'bandcap', '@m2', { hold: 1 }],
        ['go', 'm0', 'am0', { nowait: 1 }], ['go', 'm1', 'am1', { nowait: 1 }], ['go', 'm2', 'am2', { nowait: 1 }], ['waitgo'], ['sfx', 'marsch', 0.6], ['fx', 'notes', '@m1', { dz: 11, dur: 30 }], ['extras', 'x', 2, ['g0', 'g1'], { r: 14, f: p => p.age >= 5, face: 'vAt', nowait: 1 }],
        ['go', 'm0', 'zm0', { nowait: 1 }], ['go', 'm1', 'zm1', { nowait: 1 }], ['go', 'm2', 'zm2', { nowait: 1 }], ['wait', 4], ['bub', 'x0', 'musik'], ['wait', 3], ['bub', 'x1', 'lachen'], ['pbub', 'm2', 'schief', 2], ['wait', 2], ['bub', 'm1', 'lachen'], ['waitgo'],
        ['call', (B, H, I) => moodAll(B, H, I, 1.2)], ['rel', 'x0'], ['rel', 'x1'], ['unprop', 'i0'], ['unprop', 'i1'], ['unprop', 'i2'], ['unprop', 'h0'], ['unprop', 'h1'], ['unprop', 'h2']],
      line: B => L('Die Blaskapelle marschiert – ' + B.roles.m0.first + ' gibt an der Pauke den Takt', 'The brass band is on the march – ' + B.roles.m0.first + ' keeps time on the big drum'),
      res: () => L('Fast alle Töne getroffen. Die Tuba übt noch', 'Nearly every note was right. The tuba is still practicing'),
      fin(B, H) { H.herz(0.5); } },

    { nr: 44, id: 'ballon', g: 'T', ic: 'tupfer', cool: 10, w: 0.4, main: 'k', demo: true,
      name: L('Heißluftballon', 'Hot-air balloon'), doing: { k: L('zeigt auf den Ballon', 'pointing at the balloon') },
      when: H => H.season === 1 && H.hour >= 17 && H.hour < 20 && !H.rain,
      cast(H) { const ch = anyHome(H, kid); if (!ch) return null; const B = mk(H, ch.F, { k: [1.2, 0] }, { k: ch.p }); B.sp.s0 = [ch.F.at[0] - 220, ch.F.at[1] - 60, 90]; B.sp.s1 = [ch.F.at[0] + 240, ch.F.at[1] + 20, 105]; B.sp.s2 = [ch.F.at[0] + 760, ch.F.at[1] + 120, 150]; return B; },
      steps: [['prop', 'bl', 'hotairballoon', 's0', { shadow: 1, v: 0 }], ['move', 'bl', 's1', 26], ['wait', 6], ['go', 'k', 'k'], ['face', 'k', 'out'], ['pbub', 'k', 'zeigen', 3], ['sfx', 'brenner', 0.25], ['set', 'bl', 'burn', 1], ['wait', 2], ['set', 'bl', 'burn', 0], ['bub', 'k', 'lachen'], ['rel', 'k'], ['move', 'bl', 's2', 30], ['unprop', 'bl']] },   // 31-BALLON: fliegt steigend aus dem Bild statt mitten in der Luft zu verschwinden
  ];

  const S2 = [1, 2, 4, 7, 139, 15, 16, 140, 134, 35, 36, 37, 38, 39, 40, 42, 73, 101, 104, 116, 130, 131, 132, 135], S3 = [30, 141, 133, 138, 23, 50, 136, 47, 45, 28, 27, 33, 58, 41, 61, 62, 59, 64, 65, 66, 67, 68, 44];
  window.SLKAT2 = { list: LIST, S2, S3 };
  // SL2: eingebunden (index.html nach stadtleben-katalog.js) – Fahrzeuge/Tiere/Requisiten aus art-stadtleben2.js (SLART2), Szenen mit demo:false nur in der Vollversion
  if (window.SLKAT && Array.isArray(SLKAT.list)) { const have = new Set(SLKAT.list.map(d => d.nr)); for (const d of LIST) if (!have.has(d.nr)) SLKAT.list.push(d); }
})();
