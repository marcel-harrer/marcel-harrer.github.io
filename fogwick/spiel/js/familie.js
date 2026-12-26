/* Fogwick 1985 – Familie & Freunde (Grundkonzept 32, 37 B: Geburtsbaum, Friedhof mit Namen, Familienbetrieb; 38 Kanon).
   Eigenständiges Modul window.FAM. Kennt das Spiel nur über einen Host (FAM.attach(H)), läuft daher auch in Node.
   Daten: pro Person p.fam (kompakt), Stadt-weit S.fam = { v, a: Archiv (fort/weggezogen), gr: Gräber, gb: Gedenkbuch, tf: Gedenktafel, tr: Geburtsbäume, n: Zähler }.
   Ton: warm, ruhig. Niemand „stirbt“ im Text – man „schläft friedlich ein“ (Kanon: Wilma „eingeschlafen“, Arthur „fort“).
   Paare bilden sich nach Zuneigung und Vorliebe (likes), nicht nach Geschlecht; ohne Aufhebens. Kinder bekommen Mann+Frau-Paare (Entscheidung Marcel 22.12., passt zu 1985). */
(function (root) {
  'use strict';
  const CFG = {
    yearDays: 48,        // 1 Spieljahr = 12 Monate × 4 Tage (sim.js MONTH_DAYS)
    adult: 18, moveOut: [19, 27], fert: [20, 41], kidGap: 2,
    endFrom: 72, endMax: 0.45,         // vorher nie (gemütliches Spiel)
    likeSame: 0.06, likeBoth: 0.06,    // Vorlieben aus dem Seed (nie angezeigt, nie kommentiert)
    kidsLow: 0.18, youngLow: 0.22,     // Ausgleich: wenig Kinder → Kinderwunsch +1; wenig 18–39 → mehr Liebe aus dem Nachbarort
    friendMin: 5, friendMax: 8, knownMax: 6, friendRel: 25, knownRel: 10,
    pairRel: 45, pairAge: 12, pairRate: 0.035, meet: 0.1, meetYoung: 0.12, /* LW3-8: war 0,05 · 0,12 / 0,25 – mehr Paare über Clique/Kollegen/Freunde, mehr Singles (Lauf 1 nur meet: Singles 10,3 %, Netz 58,8 %) */ griefRel: 55,
    graveYears: 30,      // so alte Gräber wandern bei Platzmangel auf die Gedenktafel
    retire: 63, keepWork: 68,
  };
  let H = null;
  const YD = () => CFG.yearDays;
  let CUR = null;                                                  // Spieltag der laufenden Tagesarbeit (läuft evtl. über mehrere Bilder)
  const day = () => (CUR != null ? CUR : H.day());
  const R = () => H.rng();
  const S = () => { const s = H.S(); if (!s.fam) s.fam = { v: 1, a: {}, gr: [], gb: [], tf: [], tr: [], n: {} }; return s.fam; };
  const cnt = k => { const n = S().n; n[k] = (n[k] || 0) + 1; };
  // Personen-Index: während der Tagesarbeit (und der Migration) eigene Map id → Person, sonst der Host.
  // Grund: personById im Spiel sucht bei Fehltreffern (Fortgezogene, Eltern aus dem Archiv) linear durch alle Einwohner.
  let IDX = null;
  const live = id => (IDX ? IDX.get(id) : H.byId(id));
  const ixSet = p => { if (IDX) IDX.set(p.id, p); if (JOB && JOB.ix !== IDX) JOB.ix.set(p.id, p); };
  const ixDel = id => { if (IDX) IDX.delete(id); if (JOB && JOB.ix !== IDX) JOB.ix.delete(id); };
  const fo = id => { const p = live(id); return p ? p.fam : S().a[id]; };   // Familiendaten ohne Kopie (lebend: p.fam, sonst Archiv)
  const rec = id => { const p = live(id); return p ? p.fam && Object.assign({ live: 1, p }, p.fam, { f: p.first, l: p.last, s: p.sex }) : S().a[id] || null; };
  const isFix = p => !!(p.fam && p.fam.fix);
  const ageOf = (bd, d) => Math.floor((d - bd) / YD());
  const yearOf = d => (H.year ? H.year(d) : 1985 + Math.floor((d + 8) / YD()));
  const nm = p => p.first + ' ' + p.last;
  // Haushalte: Index home → hh → Personen. Aufbau einmal pro Tag (in Häppchen), danach nur noch nachgeführt über die eigenen add/move/remove.
  // Sicherheitsnetz: wer inzwischen woanders wohnt oder fort ist, wird beim Nachschlagen ausgefiltert.
  let hhM = null;
  const hk = o => o.hh || -o.id;
  function hxPut(o) { if (!hhM) return; let m = hhM.get(o.home); if (!m) hhM.set(o.home, m = new Map()); const k = hk(o), l = m.get(k); if (!l) m.set(k, [o]); else if (!l.includes(o)) l.push(o); }
  function hxDel(o, home, k) { if (!hhM) return; const m = hhM.get(home), l = m && m.get(k); if (!l) return; const i = l.indexOf(o); if (i >= 0) l.splice(i, 1); if (!l.length) m.delete(k); }
  function hxAll() { hhM = new Map(); for (const o of H.people()) hxPut(o); }
  function hhOf(p) {
    if (!hhM) hxAll();
    const m = hhM.get(p.home), l = m && m.get(hk(p)); if (!l) return [p];
    for (const o of l) if (o.home !== p.home || hk(o) !== hk(p) || !live(o.id)) return l.filter(o => o.home === p.home && hk(o) === hk(p) && live(o.id));   // Spiel hat zwischendurch umgezogen
    return l;
  }
  const seedU = (p, salt) => { let a = (Math.imul((p.seed || p.id || 1) >>> 0, 2654435761) ^ Math.imul(salt + 11, 40503)) >>> 0; a ^= a >>> 15; a = Math.imul(a, 2246822507) >>> 0; a ^= a >>> 13; return (a >>> 0) / 4294967296; };

  const room = n => !H.room || !!H.room(n);                       // Einwohner-Deckel (Demo 130): Host entscheidet
  const endsOn = () => !H.farewells || !!H.farewells();            // Demo/Kapitel 1: keine Abschiede
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let TS = { n: 0, kids: 0.2, young: 0.25 };                       // Stadt-Blick, 1× pro Tag
  // Vorlieben: wen jemand lieben kann. Fest aus dem Seed; ein bestehendes Paar oder eine gegenseitige Schwärmerei gilt immer.
  function likes(p, sex) { const lv = p.fam && p.fam.lv; if (lv) return lv === 'b' || lv === sex; const u = seedU(p, 6); return u < CFG.likeSame ? sex === p.sex : u < CFG.likeSame + CFG.likeBoth ? true : sex !== p.sex; }
  const match = (a, b) => !!window.ALTER && ALTER.ok(a, b) && ((a.crush === b.id && b.crush === a.id) || (likes(a, b.sex) && likes(b, a.sex)));   // ALTER

  // ---------- Grunddaten ----------
  function blank(p, d) { return { bd: d - p.age * YD() - Math.floor(seedU(p, 1) * YD()), el: [], ki: [], pa: 0, st: 's', sd: 0, gb: p.last, kw: (u => u < 0.25 ? 1 : u < 0.7 ? 2 : u < 0.95 ? 3 : 4)(seedU(p, 2)), lb: -999 }; }
  function link(par, kid) { if (!par.fam.ki.includes(kid.id)) par.fam.ki.push(kid.id); if (!kid.fam.el.includes(par.id)) kid.fam.el.push(par.id); }
  function couple(a, b, st, d, fest) { if (!window.ALTER || !(ALTER.ok(a, b) || ((fest || (a.fam.pa === b.id && b.fam.pa === a.id)) && ALTER.adultPair(a, b)))) return false;   /* ALTER: neue Paare mit Abstandsregel; vorgegebene/bestehende Paare nur 18+ */ if (!likes(a, b.sex)) a.fam.lv = 'b'; if (!likes(b, a.sex)) b.fam.lv = 'b'; a.fam.pa = b.id; b.fam.pa = a.id; a.fam.st = b.fam.st = st; a.fam.sd = b.fam.sd = d; a.single = b.single = false; return true; }

  // Migration: Familien aus Haushalten ableiten (alte Spielstände, Zuzügler aus PEOPLE.family()). Läuft nur für Personen ohne p.fam.
  function enroll(list) {
    const d = day(), groups = new Map();
    for (const p of list) if (!p.fam) { p.fam = blank(p, d); if (H.isMain && H.isMain(p)) p.fam.fix = 1; const k = (p.hh ? 'h' + p.hh : 'w' + p.home + '_' + (p.unit || 0)) + '|' + p.last; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); }
    for (const g of groups.values()) {
      g.sort((a, b) => b.age - a.age);
      const ad = g.filter(p => p.age >= CFG.adult), kids = g.filter(p => p.age < CFG.adult);
      let pair = null;
      for (let i = 0; i < ad.length && !pair; i++) for (let j = i + 1; j < ad.length; j++) if (Math.abs(ad[i].age - ad[j].age) <= 15 && ad[i].sex !== ad[j].sex) { pair = [ad[i], ad[j]]; break; }
      if (pair) couple(pair[0], pair[1], 'e', d - Math.floor(Math.min(pair[0].age, pair[1].age) - 22) * YD(), 1);   // ALTER: vorgegebenes Haushalts-Paar
      const core = pair || (ad.length ? [ad.find(p => p.age >= 25 && p.age < 70) || ad[ad.length - 1]] : []);
      const cmin = core.length ? Math.min(...core.map(p => p.age)) : 0, cmax = core.length ? Math.max(...core.map(p => p.age)) : 0;
      for (const k of kids.concat(ad.filter(p => !core.includes(p) && p.age <= cmin - 18))) for (const c of core) link(c, k);
      const elders = ad.filter(p => !core.includes(p) && p.age >= cmax + 18);
      if (elders.length && core.length) { const child = core.find(c => c.fam.gb === elders[0].last) || core[0]; for (const e of elders.slice(0, 2)) link(e, child); if (elders.length >= 2 && elders[0].sex !== elders[1].sex && Math.abs(elders[0].age - elders[1].age) <= 15) couple(elders[0], elders[1], 'e', d - 40 * YD(), 1); }
      for (const p of g) if (p.age < CFG.adult) p.single = true;
    }
    // verliebte Paare über Haushalte hinweg (people.js crush)
    for (const p of list) { const c = p.crush && live(p.crush); if (c && c.crush === p.id && p.fam.st === 's' && c.fam && c.fam.st === 's' && p.age >= CFG.adult && c.age >= CFG.adult && !related(p, c)) couple(p, c, 'p', d); }
    canon(list);
  }
  // Kanon: Rosie und Arthur Crane, verheiratet seit 1938. Arthur ist „fort seit 1979“ – nie „tot“, nie Grab, nie Stein, nie „Witwe“ im Spieltext.
  // Status 'f' (fort) statt 'w': Anzeige „verheiratet mit Arthur Crane · fort seit 1979“. Mehr sagt das Modul nicht (Rest gehört der Story).
  function canon(list) {
    const ro = list.find(p => p.first === 'Rosie' && p.last === 'Crane' && isFix(p)) || H.people().find(p => p.fam && p.first === 'Rosie' && p.last === 'Crane' && isFix(p)); if (!ro) return;
    if (ro.fam.pa === 'k_arthur') { if (ro.fam.st === 'w') ro.fam.st = 'f'; return; } if (ro.fam.pa) return;
    S().a.k_arthur = { f: 'Arthur', l: 'Crane', gb: 'Crane', s: 'm', by: 1912, dy: 1979, w: 'fort', el: [], ki: [], pa: ro.id, kanon: 1 };
    ro.fam.pa = 'k_arthur'; ro.fam.st = 'f'; ro.fam.sd = -47 * YD(); ro.fam.gb = 'Crane';
  }

  // ---------- Verwandtschaft ----------
  const parents = id => { const r = fo(id); return (r && r.el) || []; };
  function anc(id) { const out = [id]; for (const e of parents(id)) { out.push(e); for (const g of parents(e)) out.push(g); } return out; }   // ich, Eltern, Großeltern (max. 7)
  function related(a, b) { if (a.fam && a.fam.pa === b.id) return false; const A = anc(a.id), B = anc(b.id); for (const x of A) if (B.includes(x)) return true; return false; }
  function kinIds(p) { const f = p.fam, s = new Set(); if (!f) return s; const add = x => x && x !== p.id && s.add(x); add(f.pa); f.el.forEach(add); f.ki.forEach(add); for (const e of f.el) { parents(e).forEach(add); const r = fo(e); if (r) (r.ki || []).forEach(add); } for (const k of f.ki) { const r = fo(k); if (r) (r.ki || []).forEach(add); } return s; }
  function siblings(p) { const s = new Set(); for (const e of p.fam.el) { const r = fo(e); if (r) for (const k of r.ki || []) if (k !== p.id) s.add(k); } return [...s]; }

  // Erfundene Eltern für Zugezogene ohne Eltern im Ort (nicht gespeichert, aus dem Seed berechnet)
  const OLD_F = ['Edith', 'Mabel', 'Hazel', 'Agnes', 'Ruth', 'Irene', 'Florence', 'Dorothy', 'Mildred', 'Ethel', 'Gladys', 'Louise'];
  const OLD_M = ['Harold', 'Walter', 'Albert', 'Ernest', 'Frank', 'Clarence', 'Howard', 'Leonard', 'Raymond', 'Herbert', 'Chester', 'Lloyd'];
  const NEIGH = ['Riverbend', 'Marrow Junction', 'Kettle Hill', 'Ashford Vale'];
  function ghosts(p) {
    if (p.fam.el.length || isFix(p)) return [];
    const by = yearOf(p.fam.bd) - 24 - Math.floor(seedU(p, 3) * 10), now = yearOf(day()), out = [];
    for (const [s, pool, salt] of [['m', OLD_M, 4], ['f', OLD_F, 5]]) {
      const b = by - (s === 'm' ? 2 : 0), old = now - b, gone = old > 74 && seedU(p, salt + 9) < Math.min(0.95, (old - 70) / 22);
      out.push({ id: 'g' + p.id + s, f: pool[Math.floor(seedU(p, salt) * pool.length)], l: p.fam.gb, s, by: b, dy: gone ? Math.min(now - 1, b + 70 + Math.floor(seedU(p, salt + 2) * (old - 70))) : 0, w: gone ? 'fort' : 'weg', ort: NEIGH[Math.floor(seedU(p, 12) * NEIGH.length)], ghost: 1 });   // FAM: beide Eltern im selben Nachbarort
    }
    return out;
  }

  // ---------- Freunde (5–8 mit Stärke, Rest Bekannte) ----------
  function friends(p) {
    const kin = kinIds(p), fr = [], be = [];
    for (const k in p.rel || {}) { const id = +k, v = p.rel[k]; if (kin.has(id) || !live(id)) continue; if (v > CFG.friendRel) fr.push({ id, s: v }); else if (v >= CFG.knownRel) be.push({ id, s: v }); }
    fr.sort((a, b) => b.s - a.s); be.sort((a, b) => b.s - a.s);
    const lab = s => s >= 80 ? 'beste' : s >= 55 ? 'gut' : 'freund';
    return { fr: fr.slice(0, CFG.friendMax).map(x => Object.assign(x, { k: lab(x.s) })), be: be.concat(fr.slice(CFG.friendMax)).slice(0, CFG.knownMax), n: fr.length };
  }
  function relUp(a, b, v) { if (H.relAdd) H.relAdd(a, b, v); else { a.rel = a.rel || {}; b.rel = b.rel || {}; a.rel[b.id] = Math.min(100, (a.rel[b.id] || 0) + v); b.rel[a.id] = Math.min(100, (b.rel[a.id] || 0) + v); } }
  function tendFriends(p) {   // sanft: nur wer unter 5 Freunden liegt, lernt 1–2 Leute näher kennen (Nachbarn, Kollegen, Gleichaltrige)
    if (p.age < 6) return; const f = { n: friendN(p) }; if (f.n >= CFG.friendMin) return; tendOnce(p, f); if (CFG.friendMin - f.n > 3) tendOnce(p, f);
  }
  function friendN(p) {   // = friends(p).n, ohne Listen/Sortieren
    const r = p.rel; if (!r) return 0; let kin = null, n = 0;
    for (const k in r) { if (!(r[k] > CFG.friendRel)) continue; const id = +k; if (!live(id)) continue; if (!kin) kin = kinIds(p); if (!kin.has(id)) n++; }
    return n;
  }
  function tendOnce(p, f) {
    const kin = kinIds(p), P = H.people(), cand = [];
    for (let i = 0; i < 24 && P.length > 1; i++) { const o = P[(R() * P.length) | 0]; if (o === p || kin.has(o.id) || o.age < 6) continue; const sc = (o.home === p.home ? 3 : 0) + (o.job && o.job === p.job ? 3 : 0) + (o.group && o.group === p.group ? 2 : 0) + Math.max(0, 3 - Math.abs(o.age - p.age) / 5) + ((p.rel && p.rel[o.id]) || 0) / 20 + R(); cand.push([sc, o]); }
    cand.sort((a, b) => b[0] - a[0]); for (const [, o] of cand.slice(0, Math.min(3, CFG.friendMin - f.n))) { const cur = (p.rel && p.rel[o.id]) || 0; relUp(p, o, Math.max(10, CFG.friendRel + 6 - cur) + ((R() * 12) | 0)); }
  }

  // ---------- Ereignisse ----------
  function ev(k, o) { cnt(k); const e = Object.assign({ type: 'fam', k, day: day() }, o); if (H.emit) H.emit(e); return e; }

  const isSingle = p => p.fam && p.fam.st !== 'p' && p.fam.st !== 'v' && p.fam.st !== 'e' && !p.fam.pa && p.age >= CFG.adult && p.age < 70 && !isFix(p);
  function pairOne(singles) {   // ein Versuch; pro Tag ceil(5 % der Singles) Versuche
      const a = singles[(R() * singles.length) | 0]; if (!live(a.id)) return; let best = null, bs = CFG.pairRel - 1;
      for (const k in a.rel || {}) { if (a.rel[k] + 25 <= bs) continue; const b = live(+k); if (!b || !b.fam || b === a || isFix(b) || b.fam.pa || b.fam.st === 'p' || b.age < CFG.adult || Math.abs(a.age - b.age) > CFG.pairAge) continue; const v = Math.min(a.rel[k], (b.rel && b.rel[a.id]) || 0) + (a.crush === b.id ? 25 : 0) + (root.NETZ ? root.NETZ.paarV(a, b) : 0); /* LW3-5: Gegensatz, Clique, Kollegen */ if (v > bs && match(a, b) && !related(a, b)) { bs = v; best = b; } }
      if (!best && R() < (a.age < 36 ? CFG.meetYoung : CFG.meet)) { const b = singles[(R() * singles.length) | 0]; if (b !== a && !b.fam.pa && Math.abs(a.age - b.age) <= 8 && match(a, b) && !related(a, b)) { best = b; relUp(a, b, 30); } }   // beim Tanzabend / Fest kennengelernt
      if (best && root.NETZ && !root.NETZ.paarOk(a, best)) best = null;   /* LW3-5: gern allein · Freunde reden mit */
      if (best && !best.fam.pa && R() < 0.5 && couple(a, best, 'p', day())) { ev('paar', { a: a.id, b: best.id, names: [nm(a), nm(best)] }); }
  }
  // Partner aus dem Nachbarort (Offline-Nachbarorte, Grundkonzept 37/6): hält kleine Orte lebendig
  function partnerFromAfar(a) {
    if (!H.create || !H.fits || !H.fits(a, 1) || !room(1)) return false;
    if (root.NETZ && root.NETZ.allein(a)) return false;   /* LW3-5: bleibt gern allein */
    const other = a.sex === 'f' ? 'm' : 'f', sex = likes(a, other) ? (likes(a, a.sex) && R() < 0.5 ? a.sex : other) : a.sex;
    const rg = window.ALTER ? ALTER.range(a.age) : [CFG.adult, 69]; if (rg[0] > rg[1]) return false;   // ALTER
    const b = H.create({ sex, age: Math.max(rg[0], Math.min(rg[1], Math.max(CFG.adult + 2, Math.min(69, a.age + Math.round((R() - 0.6) * 8))))), single: false });
    b.fam = blank(b, day()); if (!couple(a, b, 'p', day())) b.single = true;   // ALTER
    H.add(b, a); ev('partnerAusNachbarort', { a: a.id, b: b.id, names: [nm(a), nm(b)], ort: NEIGH[(R() * NEIGH.length) | 0] }); return true;
  }
  function kinFromAfar(g) {
    if (!H.create || !H.fits(g, 1) || !room(1) || g.fam.ki.some(k => { const r = fo(k); return r && (r.ki || []).some(live); })) return false;
    const F = S(), ort = NEIGH[(R() * NEIGH.length) | 0], mid = 'x' + (F.nx = (F.nx || 0) + 1), pa = live(g.fam.pa), gp = [g].concat(pa && pa.fam.st === 'e' ? [pa] : []);
    const age = 18 + ((R() * Math.min(8, g.age - 57)) | 0), sx = R() < 0.5 ? 'f' : 'm', ma = age + 19 + ((R() * (g.age - age - 37)) | 0), by = yearOf(day()) - ma;   // jede Generation mind. 19 Jahre Abstand
    const k = H.create({ last: g.fam.gb === g.last || g.sex === 'm' ? g.last : undefined, single: true, age }); k.fam = blank(k, day()); k.fam.el = [mid];
    F.a[mid] = { f: (sx === 'f' ? OLD_F : OLD_M)[(R() * 12) | 0], l: k.last, gb: g.last, s: sx, by, dy: 0, w: 'weg', ort, el: gp.map(x => x.id), ki: [k.id], pa: 0 };
    for (const x of gp) x.fam.ki.push(mid);
    H.add(k, g); ev('enkelZiehtHer', { p: k.id, g: g.id, names: [nm(g), k.first], ort }); return true;
  }
  const ownHH = p => [p].concat(p.fam.ki.map(live).filter(k => k && k.age < CFG.adult && k.home === p.home && k.hh === p.hh));
  const withParents = p => p.fam.el.some(e => { const o = live(e); return o && o.home === p.home && o.hh === p.hh; });
  function moveTogether(a, b) {
    if (a.home === b.home && a.hh === b.hh) return true;
    const ga = ownHH(a), gb = ownHH(b);
    for (const [stay, mover] of [[b, ga], [a, gb]]) if (!withParents(stay) && H.fits(stay, mover.length)) { H.move(mover, stay); return true; }
    const all = ga.concat(gb), spot = H.findHome(all, { near: a });
    if (spot) { H.move(all, null, spot); return true; }
    return false;
  }
  function wedding(a) {
    const b = live(a.fam.pa); a.fam.wd = 0; if (!b) return; b.fam.wd = 0;
    if (!couple(a, b, 'e', day())) return;   // ALTER
    if (a.sex !== b.sex) { const w = a.sex === 'f' ? a : b, m = w === a ? b : a; w.last = m.last; }   // 1985: meist nimmt sie seinen Namen (Geburtsname bleibt in gb)
    moveTogether(a, b);
    ev('hochzeit', { a: a.id, b: b.id, names: a.last === b.last ? [a.first, nm(b)] : [nm(a), nm(b)], markt: 1 });   // FAM: „Rose und Gary Brandfield“
  }
  function birth(mo, fa) {
    if (!room(1)) return null;
    if (!H.fits(mo, 1)) { const hh = hhOf(mo).slice(), spot = H.findHome(hh.concat([{ age: 0 }]), { near: mo }); if (!spot) return null; H.move(hh, null, spot); }
    const last = mo.fam.st === 'e' && fa ? fa.last : mo.last;
    const k = H.create({ last, single: true, age: 1 }); k.age = 0; k.role = H.roleFor ? H.roleFor(0) : 'kind';
    k.fam = blank(k, day()); k.fam.bd = day(); k.fam.gb = last;
    link(mo, k); if (fa) link(fa, k);
    H.add(k, mo); mo.fam.lb = fa ? (fa.fam.lb = day()) : day();
    const tree = H.plantTree ? H.plantTree(mo, k) : null; if (tree != null) { k.fam.tb = tree; S().tr.push({ pid: k.id, t: tree, d: day() }); }
    ev('geburt', { p: k.id, eltern: [mo.id, fa ? fa.id : 0], names: [k.first, nm(mo), fa ? fa.first : ''], baum: tree != null });
    return k;
  }
  function moveOut(p) {
    const pa = live(p.fam.pa), grp = [p].concat(pa && pa.home === p.home ? [pa] : []).concat(p.fam.ki.map(live).filter(k => k && k.home === p.home && k.age < CFG.adult));
    const spot = H.findHome(grp, { near: p, small: 1 });
    if (spot) { H.move(grp, null, spot); ev('auszug', { p: p.id, names: [nm(p)] }); return 1; }
    if (!p.fam.sw) { p.fam.sw = 1; ev('sucheWohnung', { p: p.id, names: [nm(p)] }); return 0; }
    if (p.age >= 30 && R() < 0.25 * (window.WIRT ? WIRT.heimatF(p) : 1) /* 32-WIRT: Jahrmarkt-Ferienjob = Heimat */) { const ort = NEIGH[(R() * NEIGH.length) | 0]; for (const o of grp) farewell(o, 'weg', ort); ev('wegzugFamilie', { p: p.id, names: [nm(p)], ort }); return 2; }
    return 0;
  }
  function toChildren(p) {   // Umzug zu den Kindern im Alter (Punkt 32)
    const kids = p.fam.ki.map(live).filter(k => k && k.age >= 25 && !withParents(k) && k.home !== p.home);
    for (const k of kids) if (H.fits(k, 1)) { H.move([p], k); ev('zuKindern', { p: p.id, k: k.id, names: [nm(p), k.first] }); return true; }
    const spot = H.findHome([p], { prefer: 'seniorenheim' }); if (spot && spot.pref) { H.move([p], null, spot); ev('seniorenheim', { p: p.id, names: [nm(p)] }); return true; }
    return false;
  }

  // ---------- Lebensende, Erbe, Firma ----------
  const endChance = a => a < CFG.endFrom ? 0 : Math.min(CFG.endMax, 0.00042 * Math.exp(0.092 * (a - 30)));   // 72: 2 % · 80: 4 % · 90: 10 % · 100: 26 % pro Jahr
  // Schonfristen: nie zwei Abschiede am selben Tag, nie im Jahr nach dem Abschied des Partners, nie zwischen Verlobung und Hochzeit, nie im Jahr eines neuen Kindes im Haushalt
  function gentle(p) { const f = p.fam, d = day(); if (S().le === d || f.wd) return false; if (f.st === 'w' && d - f.sd < YD()) return false; const pa = live(f.pa); if (pa && pa.fam.wd) return false; return !hhOf(p).some(o => o.age < 1); }
  function soleCarer(p) { const hh = hhOf(p); return hh.some(o => o.age < CFG.adult) && !hh.some(o => o !== p && o.age >= CFG.adult && o.age < 80); }
  function heirFor(p, bid, why) {   /* 32-NACHF: Reihenfolge Familie im Betrieb · Lehrweg · bester Mitarbeiter (nachfolge.js) · übrige Familie; beim Einschlafen Familie vor Mitarbeitern */
    const pa = live(p.fam.pa), kids = p.fam.ki.map(live).filter(k => k && k.age >= CFG.adult && k.age < CFG.retire);
    const pool = (pa && pa.age < CFG.retire ? [pa] : []).concat(kids).sort((a, b) => ((b.job === bid ? 2 : 0) + (b.job ? 0 : 1)) - ((a.job === bid ? 2 : 0) + (a.job ? 0 : 1)));
    if (pool[0] && pool[0].job === bid) return { h: pool[0], art: 'fam' };
    if (why === 'erbe' && pool[0]) return { h: pool[0], art: 'fam' };
    const nf = root.NF && root.NF.waehle ? (() => { try { return root.NF.waehle(p, bid); } catch (e) { return null; } })() : null;
    if (nf && nf.h) return nf;
    return pool[0] ? { h: pool[0], art: 'fam' } : null;
  }
  function sign(heir, p) { const rel = heir.fam.pa === p.id ? 'Wife' : heir.sex === 'f' ? 'Daughter' : 'Son'; return rel === 'Wife' ? null : p.last + ' & ' + rel; }
  function handOver(p, why) {   // why: 'rente' (63, sucht) · 'spaet' (68, muss) · 'erbe' (eingeschlafen)
    const biz = H.business && H.business(p); if (!biz) return false;
    const r = heirFor(p, biz.id, why), heir = r && r.h;
    if (heir && r.art !== 'fam' && root.NF && root.NF.uebergib) {   /* 32-NACHF: Mitarbeiter/Lehrling übernimmt (Ablöse, Album, Erinnerung, Siegel in nachfolge.js) */
      let o = null; try { o = root.NF.uebergib(p, heir, biz.id, r.art, why, H); } catch (e) { o = null; }
      if (o) { ev(why === 'erbe' ? 'nfTod' : r.art === 'lehr' ? 'nfLehre' : 'nfRente', { p: p.id, h: heir.id, b: biz.id, names: [nm(p), nm(heir), o.b || biz.name || ''], g: (p.sex === 'f' ? 'f' : 'm') + (heir.sex === 'f' ? 'f' : 'm'), abl: o.abl ? 1 : 0 }); return true; }
    }
    if (heir && r.art === 'fam') { const sg = sign(heir, p); H.handBusiness(p, heir, biz.id, sg); if (root.NF && root.NF.besitz) try { root.NF.besitz(p, heir, biz.id); } catch (e) { /* egal */ } ev(why === 'erbe' ? 'erbeFirma' : 'uebergabe', { p: p.id, h: heir.id, b: biz.id, names: [nm(p), heir.first, biz.name || ''], schild: sg }); return true; }   /* 32-NACHF: eigener Besitz geht mit */
    if (why !== 'rente') { H.freeBusiness(biz.id); ev('nachfolgerGesucht', { b: biz.id, names: [biz.name || ''] }); }
    return false;
  }
  function archive(p, w, ort) {
    const f = p.fam, by = yearOf(f.bd);
    S().a[p.id] = { f: p.first, l: p.last, gb: f.gb, s: p.sex, by, dy: w === 'fort' ? yearOf(day()) : 0, w, ort: ort || '', el: f.el.slice(), ki: f.ki.slice(), pa: f.pa };
  }
  function farewell(p, w, ort) {   // w: 'fort' (friedlich eingeschlafen) | 'weg' (weggezogen)
    archive(p, w, ort);
    const pa = live(p.fam.pa); if (pa && w === 'fort') { pa.fam.st = 'w'; pa.fam.sd = day(); } else if (pa && w === 'weg' && pa.home !== p.home) { pa.fam.pa = 0; pa.fam.st = 's'; }
    H.remove(p, w);
  }
  function grave(p) {
    const F = S(), fh = H.friedhof ? H.friedhof() : null, g = { id: p.id, n: nm(p), by: yearOf(p.fam.bd), dy: yearOf(day()) };
    if (!fh) { F.gb.push(g); return 'buch'; }
    if (F.gr.length >= fh.cap) {
      const old = F.gr.findIndex(x => yearOf(day()) - x.dy >= CFG.graveYears);
      if (old >= 0) F.tf.push(F.gr.splice(old, 1)[0]); else { F.gb.push(g); if (!F.voll) { F.voll = 1; ev('friedhofVoll', { names: [] }); } return 'buch'; }
    }
    g.b = fh.id; F.gr.push(g); return 'grab';
  }
  function placeBook() {   // Gedenkbuch → Gräber, sobald der Friedhof (wieder) Platz hat
    const F = S(), fh = H.friedhof ? H.friedhof() : null; if (!fh || !F.gb.length) return;
    if (F.gr.length < fh.cap) F.voll = 0;
    while (F.gb.length && F.gr.length < fh.cap) { const g = F.gb.shift(); g.b = fh.id; F.gr.push(g); }
  }
  function passOn(p) {
    const pa = live(p.fam.pa), heirs = (pa ? [pa] : []).concat(pa ? [] : p.fam.ki.map(live).filter(k => k && k.age >= CFG.adult));
    if (H.erbe) { const r = H.erbe(p, heirs) || {}; if (r.stadt >= 1 && H.gift) { H.gift(Math.round(r.stadt), p); ev('vermaechtnis', { p: p.id, names: [nm(p)], g: Math.round(r.stadt) }); } }   // FAM: Erbe über WOHL.erbe (Sachwerte mit, Stadt gedeckelt)
    else if (p.geld > 0) { if (heirs.length) { const sh = p.geld / heirs.length; for (const h of heirs) h.geld = (h.geld || 0) + sh; } else if (H.gift) { H.gift(Math.round(p.geld), p); ev('vermaechtnis', { p: p.id, names: [nm(p)], g: Math.round(p.geld) }); } p.geld = 0; }
    handOver(p, 'erbe');
    const close = Object.keys(p.rel || {}).filter(k => p.rel[k] >= CFG.griefRel).map(k => live(+k)).filter(Boolean).concat(heirs);
    for (const o of new Set(close)) if (H.grief) H.grief(o, p);
    const alone = hhOf(p).length <= 1, home = p.home;
    const age = p.age, where = grave(p); S().le = day();
    farewell(p, 'fort');
    if (alone && H.inheritHome) { const k = (pa ? [] : p.fam.ki.map(live)).find(x => x && !withParents(x)); if (k && H.inheritHome(k, home)) ev('erbeHaus', { p: k.id, names: [k.first, p.first + ' ' + p.last] }); }
    ev('abschied', { p: p.id, names: [nm(p)], alter: age, grab: where === 'grab', partner: pa ? pa.id : 0 });
  }

  // ---------- Jahreslauf je Person (am Geburtstag, verteilt sich übers Jahr) ----------
  function birthday(p) {
    const f = p.fam, d = day();
    if (isFix(p)) return;
    p.age = ageOf(f.bd, d); if (window.ALTER) ALTER.check(p, live);   // ALTER: mit neuem Alter neu prüfen
    // Rente & Familienbetrieb (vor dem Rollenwechsel, sonst ist der Betrieb schon weg)
    if (p.age >= CFG.retire && H.business && H.business(p)) { if (handOver(p, 'rente')) f.wk = 0; else if (p.age < CFG.keepWork) f.wk = 1; else { f.wk = 0; handOver(p, 'spaet'); }   /* 32-NACHF: mit 68 lebt man noch – Ablöse statt Erbe */ }
    if (H.roleFor) { const r = H.roleFor(p.age); if (r !== p.role && !(r === 'rentner' && f.wk)) { const was = p.role; p.role = r; if (H.roleChanged) H.roleChanged(p, was); } }
    if (p.age === 100) ev('hundert', { p: p.id, names: [nm(p)] });
    // Ruhiges Lebensende
    if (endsOn() && !soleCarer(p) && gentle(p) && R() < endChance(p.age)) { passOn(p); return; }
    // Liebe
    if (f.st === 'p' && live(f.pa)) { const b = live(f.pa); if (d - f.sd >= YD() / 2 && !f.wd && R() < 0.6) { let w = d + 7 + ((R() * 14) | 0); while (H.wd ? H.wd(w) !== 5 : w % 7 !== 5) w++; f.wd = b.fam.wd = w; ev('verlobt', { a: p.id, b: b.id, names: [nm(p), nm(b)], tag: w }); } else if (d - f.sd >= YD() && b.home !== p.home) moveTogether(p, b); }
    else if (f.st === 'p' && !live(f.pa)) { f.st = 's'; f.pa = 0; }
    if (!f.pa && f.st === 's' && p.age >= 22 && p.age <= 42 && R() < (TS.young < CFG.youngLow && p.age <= 34 ? 0.3 : 0.1)) partnerFromAfar(p);
    // Kinder (würfelt die Mutter). Rate hängt an Wohnraum und Wohlstand; sind wenig Kinder im Ort, wächst der Wunsch um eins.
    const pa = live(f.pa);
    if (pa && p.sex === 'f' && pa.sex === 'm' && (f.st === 'e' || f.st === 'p') && pa.home === p.home && p.age >= CFG.fert[0] && p.age <= CFG.fert[1]) {
      const kidsHome = f.ki.filter(k => { const o = live(k); return o && o.home === p.home; }).length, all = f.ki.length;
      const wohl = H.wohlstand ? clamp(H.wohlstand(p), 0.5, 1.4) : 1, want = Math.max(1, f.kw + (TS.kids < CFG.kidsLow ? 1 : 0) + (wohl >= 1.2 ? 1 : wohl < 0.75 ? -1 : 0)), platz = H.fits(p, 1) ? 1.15 : 0.5;   // enges Zuhause, knappe Kasse → man wartet lieber
      const rate = Math.min(0.75, (f.st === 'e' ? 0.35 : 0.2) * wohl * platz);
      if (all < want && kidsHome < 4 && d - f.lb >= CFG.kidGap * YD() && R() < rate) birth(p, pa);
    }
    // Familie rückt zusammen: Enkel/in aus dem Nachbarort zieht zu den Großeltern, wenn im Ort die Jungen fehlen (hält kleine Orte lebendig)
    if (p.age >= 58 && p.age <= 84 && TS.young < CFG.youngLow && R() < Math.min(0.12, (CFG.youngLow - TS.young) * 1.2)) kinFromAfar(p);
    // Auszug erwachsener Kinder
    if (p.age >= CFG.moveOut[0] && withParents(p) && R() < (p.age >= CFG.moveOut[1] ? 0.75 : p.age >= 23 ? 0.45 : 0.25)) { if (moveOut(p) === 2) return; }
    // Alt und allein → zu den Kindern
    if (p.age >= 78 && !live(f.pa) && hhOf(p).length === 1 && !(window.ZL && ZL.bleibt(p)) /* 32-ZIEL: Besitzer bleiben zu Hause */ && R() < (window.BILDUNG ? BILDUNG.altGate() : 0.4)) toChildren(p);   // 29-EDU: Lage des Seniorenheims = Faktor
    tendFriends(p);
  }

  // ---------- Tagesarbeit in Häppchen (Leistung: kein Bild > 4 ms, auch bei 3.000+ Einwohnern) ----------
  // FAM.queue() am Tageswechsel (O(1)), dann jedes Bild FAM.step(ms). Reihenfolge und Zufall exakt wie FAM.day() (Test „gleiches Ergebnis“).
  // Einheiten: Start (Neue, Stadt-Blick, Gedenkbuch) · Durchsicht je 400 Personen · je 1 Geburtstag/Hochzeit · Paar-Suche: Liste + je 1 Versuch.
  const SCAN = 400, QD = []; let JOB = null;
  const now = typeof performance !== 'undefined' && performance.now ? () => performance.now() : () => Date.now();
  function jobStart(d) {
    CUR = d; hhM = new Map(); const P = H.people();
    JOB = { d, P, N: P.length, ix: new Map(), a: 0, news: [], kids: 0, young: 0, b: 0, i: 0, due: [], j: 0, sg: null, s: 0, n: 0, k: 0 };
  }
  function unit() {   // genau eine Arbeitseinheit; false = Tag fertig
    const J = JOB, d = J.d;
    if (J.a < J.N) {   // 1. Durchgang: Neue ohne p.fam, Stadt-Blick (Kinder/Junge), Haushalts-Index
      const P = J.P, end = Math.min(J.N, J.a + SCAN);
      for (let i = J.a; i < end; i++) { const p = P[i]; if (!p.fam) J.news.push(p); if (p.age < 18) J.kids++; else if (p.age < 40) J.young++; hxPut(p); J.ix.set(p.id, p); }
      J.a = end; return true;
    }
    if (!J.b) { J.b = 1; IDX = J.ix; const n = J.N || 1; TS = { n, kids: J.kids / n, young: J.young / n }; if (J.news.length) enroll(J.news); placeBook(); return true; }
    if (J.i < J.N) {   // 2. Durchgang: wer hat heute Geburtstag / Hochzeit / Jubiläum   // Länge fest: Neue (Geburt, Zuzug) kommen erst morgen dran – wie früher
      const P = J.P, end = Math.min(J.N, J.i + SCAN);
      for (let i = J.i; i < end; i++) { const p = P[i], f = p.fam; if (!f) continue; if (f.wd === d && f.pa && f.pa > p.id) J.due.push(1, p); if (((d - f.bd) % YD() + YD()) % YD() === 0 && d !== f.bd) J.due.push(0, p); if (f.st === 'e' && f.pa > p.id && d > f.sd && (d - f.sd) % YD() === 0) { const y = (d - f.sd) / YD(); if (y === 25 || y === 50) ev(y === 25 ? 'silberhochzeit' : 'goldhochzeit', { a: p.id, b: f.pa, names: [nm(p), (live(f.pa) || {}).first || ''] }); } }
      J.i = end; return true;
    }
    if (J.j < J.due.length) { const w = J.due[J.j], p = J.due[J.j + 1]; J.j += 2; if (live(p.id)) { if (w) wedding(p); else birthday(p); } return true; }
    if (!J.sg || J.s < J.sg.P.length) {   // 3. Durchgang: Singles für die Paar-Suche (nach allen Geburtstagen, wie früher)
      if (!J.sg) J.sg = { P: H.people(), l: [] };
      const P = J.sg.P, end = Math.min(P.length, J.s + SCAN);
      for (let i = J.s; i < end; i++) { const p = P[i]; if (isSingle(p)) J.sg.l.push(p); }
      J.s = end; if (J.s >= P.length) J.n = J.sg.l.length ? Math.max(1, Math.ceil(J.sg.l.length * CFG.pairRate)) : 0; return true;
    }
    if (J.k < J.n) { J.k++; pairOne(J.sg.l); return true; }
    S().d = d; JOB = null; CUR = null; IDX = null; return false;
  }
  function busy() { return !!JOB || QD.length > 0; }
  function step(ms) {   // arbeitet höchstens ~ms Millisekunden (plus eine Einheit, meist < 0,5 ms); true = noch Arbeit offen
    if (!busy()) return false;
    const end = now() + (ms > 0 ? ms : 3);
    do { if (!JOB) jobStart(QD.shift()); if (!unit() && !QD.length) break; } while (now() < end);
    return busy();
  }
  function oneUnit() { if (!JOB) { if (!QD.length) return false; jobStart(QD.shift()); return true; } return unit() || busy(); }   // für den Leistungstest: genau eine Einheit
  function flush() { while (busy()) { if (!JOB) jobStart(QD.shift()); while (unit()); } }
  function day1() { flush(); jobStart(H.day()); while (unit()); }   // alles sofort (Tests, Node-Simulation)

  // ---------- Anzeige: Stammbaum + Freunde für die Akte ----------
  function entry(id, rel, extra) {
    if (id && typeof id === 'object') return Object.assign({ rel, tap: 0, st: id.w }, id, { name: id.f + ' ' + id.l });
    const p = live(id), r = rec(id); if (!r) return null;
    if (p) return { id, rel, name: nm(p), first: p.first, age: p.age, st: 'da', tap: 1, s: p.sex, gb: p.fam.gb !== p.last ? p.fam.gb : '' };
    return Object.assign({ id, rel, name: r.f + ' ' + r.l, first: r.f, by: r.by, dy: r.dy, st: r.w, seit: r.kanon ? 1 : 0, tap: 0, s: r.s, ort: r.ort || '', gb: r.gb !== r.l ? r.gb : '' }, extra);
  }
  function tree(p) {
    if (!p.fam) return null;
    const f = p.fam, gh = ghosts(p);
    const el = f.el.length ? f.el.map(e => entry(e, 'el')) : gh.map(g => entry(g, 'el'));
    const gp = f.el.map(e => parents(e).map(g => entry(g, 'gp'))).flat();
    const ge = siblings(p).map(s => entry(s, 'ge'));
    const ki = f.ki.map(k => entry(k, 'ki'));
    const ek = f.ki.map(k => { const r = fo(k); return r ? (r.ki || []).map(x => entry(x, 'ek')) : []; }).flat();
    return { self: entry(p.id, 'ich'), pa: f.pa ? entry(f.pa, f.st === 'f' ? 'pa_f' : f.st === 'w' ? 'pa_w' : f.st === 'e' ? 'pa_e' : 'pa_p') : null, st: f.st, gp: gp.filter(Boolean), el: el.filter(Boolean), ge: ge.filter(Boolean), ki: ki.filter(Boolean), ek: ek.filter(Boolean), baum: f.tb || null };
  }
  function list(p) { const t = tree(p); if (!t) return []; return [].concat(t.gp, t.el, t.pa ? [t.pa] : [], t.ge, t.ki, t.ek); }

  // ---------- Texte DE/EN (Eigennamen englisch; warm, ohne Drama) ----------
  const TXT = {
    de: {
      tab: 'Familie', tabFr: 'Freunde', stammbaum: 'Stammbaum', leer: 'Noch keine Familie im Ort.',
      rel_gp: 'Großeltern', rel_el: 'Eltern', rel_ge: 'Geschwister', rel_ki: 'Kinder', rel_ek: 'Enkel', rel_pa_e: 'verheiratet mit', rel_pa_p: 'zusammen mit', rel_pa_w: 'in liebevoller Erinnerung an', rel_pa_f: 'verheiratet mit',
      st_da: '{a} Jahre', st_weg: 'lebt in {ort}', st_weg0: 'weggezogen', st_fort: '{by}–{dy}', st_seit: 'fort seit {dy}', geb: 'geb. {n}',
      fr_beste: 'beste Freundschaft', fr_gut: 'gute Freundschaft', fr_freund: 'Freundschaft', bekannte: 'Bekannte', baum: 'Geburtsbaum am Haus', tafel: 'Gedenktafel', buch: 'Gedenkbuch im Rathaus',
      e_paar: '{0} und {1} sind jetzt ein Paar.', e_verlobt: '{0} und {1} haben sich verlobt! Hochzeit am Samstag.', e_hochzeit: 'Hochzeit! {0} und {1} haben Ja gesagt. Auf dem Marktplatz wird gefeiert.',
      e_geburt: 'Willkommen auf der Welt, {0}! {1} und {2} freuen sich riesig.', e_geburt_baum: 'Vor dem Haus steht jetzt ein Setzling.', e_enkelZiehtHer: '{1} zieht aus {ort} zu {0}. Die Familie rückt zusammen.', e_sucheWohnung: '{0} möchte in Fogwick bleiben und sucht eine kleine Wohnung.', e_auszug: '{0} zieht in die erste eigene Wohnung.', e_wegzugFamilie: '{0} zieht nach {ort} und verspricht Postkarten.',
      e_zuKindern: '{0} wohnt jetzt bei {1}. Es ist schön, die Familie nah zu haben.', e_seniorenheim: '{0} ist ins Seniorenheim gezogen – mit Blick auf den Garten.',
      e_abschied: '{0} ist mit {alter} Jahren friedlich eingeschlafen. Fogwick sagt leise Danke.', e_abschied_grab: 'Am Friedhof steht nun ein Stein mit dem Namen {0}.',
      e_erbeFirma: '{1} führt jetzt den Betrieb weiter: {2}.', e_uebergabe: '{0} geht in Rente und übergibt {2} an {1}.', e_nachfolgerGesucht: '{0} sucht jemanden, der weitermacht.',
      e_nfRente_mm: '{0} geht in Rente – sein fleißigster Mitarbeiter, {1}, übernimmt den Betrieb: {2}.', e_nfRente_mf: '{0} geht in Rente – seine fleißigste Mitarbeiterin, {1}, übernimmt den Betrieb: {2}.', e_nfRente_fm: '{0} geht in Rente – ihr fleißigster Mitarbeiter, {1}, übernimmt den Betrieb: {2}.', e_nfRente_ff: '{0} geht in Rente – ihre fleißigste Mitarbeiterin, {1}, übernimmt den Betrieb: {2}.',
      e_nfLehre_mm: '{0} geht in Rente – {1} hat bei ihm gelernt und übernimmt den Betrieb: {2}.', e_nfLehre_mf: '{0} geht in Rente – {1} hat bei ihm gelernt und übernimmt den Betrieb: {2}.', e_nfLehre_fm: '{0} geht in Rente – {1} hat bei ihr gelernt und übernimmt den Betrieb: {2}.', e_nfLehre_ff: '{0} geht in Rente – {1} hat bei ihr gelernt und übernimmt den Betrieb: {2}.',
      e_nfTod: '{1} führt {2} weiter – ganz im Sinne von {0}.', e_nfAbl: ' Ein Jahr lang geht ein kleiner Teil vom Gewinn als Ablöse an {0}.',
      e_erbeHaus: '{0} zieht in das Haus von {1}.', e_vermaechtnis: '{0} hat der Stadt {g} G hinterlassen – „für den Park“.', e_hundert: '{0} wird 100! Die ganze Straße singt.',
      e_silberhochzeit: 'Silberhochzeit: {0} und {1} – 25 Jahre!', e_goldhochzeit: 'Goldene Hochzeit: {0} und {1} – 50 Jahre!', e_partnerAusNachbarort: '{0} hat in {ort} jemanden kennengelernt: {1} zieht her.',
      e_friedhofVoll: 'Der Pfarrer schreibt: Am Friedhof wird der Platz knapp. Ein neues Gräberfeld würde helfen.',
      gz_abschied: 'In Erinnerung', gz_geburt: 'Neu in Fogwick', gz_hochzeit: 'Wir gratulieren',
    },
    en: {
      tab: 'Family', tabFr: 'Friends', stammbaum: 'Family tree', leer: 'No family in town yet.',
      rel_gp: 'Grandparents', rel_el: 'Parents', rel_ge: 'Siblings', rel_ki: 'Children', rel_ek: 'Grandchildren', rel_pa_e: 'married to', rel_pa_p: 'together with', rel_pa_w: 'lovingly remembering', rel_pa_f: 'married to',
      st_da: 'age {a}', st_weg: 'lives in {ort}', st_weg0: 'moved away', st_fort: '{by}–{dy}', st_seit: 'gone since {dy}', geb: 'née {n}',
      fr_beste: 'best friends', fr_gut: 'good friends', fr_freund: 'friends', bekannte: 'Acquaintances', baum: 'Birth tree by the house', tafel: 'Memorial plaque', buch: 'Book of remembrance at the town hall',
      e_paar: '{0} and {1} are a couple now.', e_verlobt: '{0} and {1} got engaged! The wedding is on Saturday.', e_hochzeit: 'A wedding! {0} and {1} said yes. Party on the market square.',
      e_geburt: 'Welcome to the world, {0}! {1} and {2} are over the moon.', e_geburt_baum: 'A sapling now stands by the house.', e_enkelZiehtHer: '{1} is moving from {ort} to live with {0}. Family sticks together.', e_sucheWohnung: '{0} wants to stay in Fogwick and is looking for a small flat.', e_auszug: '{0} is moving into a first place of their own.', e_wegzugFamilie: '{0} is moving to {ort} and promises postcards.',
      e_zuKindern: '{0} now lives with {1}. It’s good to have family close.', e_seniorenheim: '{0} has moved into the retirement home – with a view of the garden.',
      e_abschied: '{0} fell asleep peacefully at {alter}. Fogwick quietly says thank you.', e_abschied_grab: 'A stone with the name {0} now stands in the graveyard.',
      e_erbeFirma: '{1} carries on the business: {2}.', e_uebergabe: '{0} retires and hands {2} over to {1}.', e_nachfolgerGesucht: '{0} is looking for someone to carry on.',
      e_nfRente_mm: '{0} retires – his hardest worker, {1}, takes over {2}.', e_nfRente_mf: '{0} retires – his hardest worker, {1}, takes over {2}.', e_nfRente_fm: '{0} retires – her hardest worker, {1}, takes over {2}.', e_nfRente_ff: '{0} retires – her hardest worker, {1}, takes over {2}.',
      e_nfLehre_mm: '{0} retires – {1} learned the trade from him and takes over {2}.', e_nfLehre_mf: '{0} retires – {1} learned the trade from him and takes over {2}.', e_nfLehre_fm: '{0} retires – {1} learned the trade from her and takes over {2}.', e_nfLehre_ff: '{0} retires – {1} learned the trade from her and takes over {2}.',
      e_nfTod: '{1} carries on {2} – just as {0} would have wanted.', e_nfAbl: ' For a year, a small share of the profit goes to {0} as a buy-out.',
      e_erbeHaus: '{0} moves into {1}’s house.', e_vermaechtnis: '{0} left the town {g} G – “for the park”.', e_hundert: '{0} turns 100! The whole street sings.',
      e_silberhochzeit: 'Silver wedding: {0} and {1} – 25 years!', e_goldhochzeit: 'Golden wedding: {0} and {1} – 50 years!', e_partnerAusNachbarort: '{0} met someone in {ort}: {1} is moving here.',
      e_friedhofVoll: 'A letter from the vicar: the graveyard is running out of room. A new burial field would help.',
      gz_abschied: 'In loving memory', gz_geburt: 'New in Fogwick', gz_hochzeit: 'Congratulations',
    },
  };
  function tx(key, v, lang) { const L = lang || (root.LANG === 'en' ? 'en' : 'de'); let s = (TXT[L] && TXT[L][key]) || TXT.de[key] || key; v = v || {}; return s.replace(/\{(\w+)\}/g, (m, k) => v[k] != null ? v[k] : (v.names && v.names[k] != null ? v.names[k] : '')); }
  function status(e, lang) { return e.st === 'da' ? tx('st_da', { a: e.age }, lang) : e.st === 'weg' ? tx(e.ort ? 'st_weg' : 'st_weg0', e, lang) : e.seit ? tx('st_seit', e, lang) : tx('st_fort', e, lang); }
  function evText(e, lang) { if (e.k === 'nfRente' || e.k === 'nfLehre') return tx('e_' + e.k + '_' + (e.g || 'mm'), e, lang) + (e.abl ? tx('e_nfAbl', e, lang) : '');   /* 32-NACHF */ return tx('e_' + e.k, e, lang) + (e.k === 'abschied' && e.grab ? ' ' + tx('e_abschied_grab', e, lang) : '') + (e.k === 'geburt' && e.baum ? ' ' + tx('e_geburt_baum', e, lang) : ''); }

  const FAM = {
    CFG, TXT, tx, evText, status, likes,
    reset() { QD.length = 0; JOB = null; CUR = null; IDX = null; hhM = null; return FAM; },
    attach(host) {   // add/move/remove führen den Haushalts-Index nach (statt ihn jedes Mal neu zu bauen)
      QD.length = 0; JOB = null; CUR = null; IDX = null;   // FAM: neuer/anderer Spielstand → offene Tage verwerfen
      H = Object.assign({}, host); hhM = null;
      if (host.add) H.add = function (p) { const r = host.add.apply(host, arguments); hxPut(p); ixSet(p); return r; };
      if (host.move) H.move = function (mem) { const was = mem.map(o => [o, o.home, hk(o)]); const r = host.move.apply(host, arguments); for (const [o, h, k] of was) { hxDel(o, h, k); hxPut(o); } return r; };
      if (host.remove) H.remove = function (p) { const h = p.home, k = hk(p); const r = host.remove.apply(host, arguments); hxDel(p, h, k); ixDel(p.id); return r; };
      S(); return FAM;
    },
    migrate() { const keep = IDX; IDX = new Map(H.people().map(p => [p.id, p])); try { enroll(H.people()); for (const p of H.people()) for (let i = 0; i < 3; i++) tendFriends(p); } finally { IDX = keep; } return FAM; },
    day: day1, queue() { QD.push(H.day()); return FAM; }, step, flush, busy, _unit: oneUnit, _job: () => !JOB ? 'start' : JOB.a < JOB.N ? 'pass1' : !JOB.b ? 'enroll' : JOB.i < JOB.N ? 'scan' : JOB.j < JOB.due.length ? (JOB.due[JOB.j] ? 'wed' : 'bday') : !JOB.sg ? 'pairInit' : JOB.k < JOB.n ? 'pair' : 'end',
    nachfolger(p) { if (!p || !p.fam || !H || !H.business) return null; const biz = H.business(p); if (!biz) return null; const r = heirFor(p, biz.id, 'rente'); return r ? r.h : null; },   /* 32-NACHF: Vorschau für die Akte */
    tree, list, friends, kin: kinIds, related, siblings, ghosts,
    graves: () => S().gr.slice(), tafel: () => S().tf.slice(), buch: () => S().gb.slice(), stats: () => Object.assign({}, S().n),
    // Story-Hebel: Hauptfiguren (fix) werden nie automatisch verkuppelt/älter/verabschiedet; Story darf selbst:
    marry(a, b) { if (!a.fam) enroll([a]); if (!b.fam) enroll([b]); if (!couple(a, b, 'p', day())) return;   /* ALTER */ a.fam.wd = b.fam.wd = day(); wedding(a); },
    wantsVisit(p) { if (R() > 0.03) return null; const k = kinIds(p); return S().gr.find(g => k.has(g.id)) || null; },   // Grabbesuch: selten, still
    /* LW3-6: stille Trennung (Plan 6.7, 8) – nur über netz.js tagTrennung (sehr selten). Normal: nie mit Kindern unter 16 im Haushalt. Wer nicht Eigentümer ist (sonst der Jüngere) zieht in eine freie Wohnung; ohne Wohnung bleibt alles, wie es ist. */
    trennen(a, b) { if (!a || !b || !a.fam || !b.fam || a.fam.pa !== b.id || b.fam.pa !== a.id || !['p', 'v', 'e'].includes(a.fam.st)) return false;
      if (isFix(a) || isFix(b) || (H.isMain && (H.isMain(a) || H.isMain(b)))) return false;
      const hart = !!(root.WP && root.WP.h && root.WP.h('bez_trennKinder')), klein = p => hhOf(p).some(o => o !== a && o !== b && (o.age || 0) < 16) || p.fam.ki.some(id => { const k = live(id); return k && (k.age || 0) < 16; });
      if (!hart && (klein(a) || klein(b))) return false;
      if (a.home === b.home && (a.unit || 0) === (b.unit || 0)) { const hb = p => { try { return root.SIM && root.SIM.bOf ? root.SIM.bOf(p.home) : null; } catch (e) { return null; } }, ha = hb(a);
        const mo = ha && ha.eigen === a.id ? b : ha && ha.eigen === b.id ? a : (a.age || 0) <= (b.age || 0) ? a : b, spot = H.findHome([mo], { near: mo, small: 1 }); if (!spot) return false; H.move([mo], null, spot); }
      const d = day(); for (const [x, y] of [[a, b], [b, a]]) { x.fam.pa = 0; x.fam.st = 's'; x.fam.sd = d; x.fam.wd = 0; x.fam.ex = y.id; try { if (root.PEOPLE) root.PEOPLE.mem(x, 'famTrennung', { w: y.id }); } catch (e) { /* egal */ } }
      cnt('trennung'); return true; },
    left(list, ort) { for (const p of list) ixDel(p.id); for (const p of list) if (p.fam && !S().a[p.id]) { archive(p, 'weg', ort || ''); const pa = live(p.fam.pa); if (pa && !list.includes(pa)) { pa.fam.pa = 0; pa.fam.st = 's'; } } },   // Wegzug über sim.js leaveTown (Miete etc.)
    _endChance: endChance,
  };
  root.FAM = FAM;
  if (typeof module !== 'undefined' && module.exports) module.exports = FAM;
})(typeof window !== 'undefined' ? window : globalThis);
