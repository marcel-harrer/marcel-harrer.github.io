// STADTLEBEN: der Regisseur der kleinen sichtbaren Ereignisse (konzept/Stadtleben-Regie.md) – Agent STADTLEBEN.
// · Er erfindet nichts: Kandidaten kommen aus echten Daten (wer ist verknallt, wer hat Geburtstag, wer hat gerade gepachtet …),
//   der Regisseur wählt nur Zeitpunkt und Ort. Budget je Stadtgröße (1.2), Abklingzeiten, Publikum-Regel (70 % im Bild), Frisch-Regel,
//   Schonzeit bei Belastung. Ruhig / Normal / Alle kommt aus neuigkeiten.js.
// · Szenen laufen LIVE: keine Pause, kein Fenster. Echte Bewohner werden kurz „ausgeliehen“ (wie beim Fest: eigene Tätigkeit,
//   danach freigegeben), Statisten (z. B. Schornsteinfeger) und Requisiten malt diese Datei auf eine eigene Ebene (#sl-cv, Prinzip #mo-cv).
// · „Zuschauen“: Kamera gleitet hin und folgt, das Spiel läuft weiter; jede eigene Bewegung beendet das Folgen sofort.
// · Antrag mit Frist: kommt ins Rathaus-Postfach (Frist ≥ 3 Spieltage, Countdown im Titel, letzter Tag orange), läuft die Frist ab,
//   gilt still die vorher genannte milde Standard-Antwort. Höchstens 3 offen.
// Haken nur von außen: PEOPLE.move / G.person / STORY.readPost werden umhüllt (wie aktivitaet.js), G.on('event') wird gelesen.
// Spielstand: G.S.sl (cd, seen, cnt, ant, fol, pend, feed) – fehlt bei alten Ständen → wird still angelegt. Laufende Szenen werden nicht gespeichert.
(function () {
  'use strict';
  if (!window.PEOPLE || !window.SIM || !window.G) return;
  const PE = window.PEOPLE, T = 16, WATER = 2;
  const $ = id => document.getElementById(id), en = () => window.LANG === 'en', L2 = (de, e) => en() ? e : de;
  const tx = o => o == null ? '' : typeof o === 'string' ? o : (en() ? o.en : o.de) || o.de || '';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, R = Math.random, pick = a => a[(R() * a.length) | 0];
  const S = () => G.S, tick = () => SIM.S.tick, hour = () => G.S.time * 24, dayF = () => G.S.day + G.S.time;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const pname = () => { const P = window.player && player(); return P && P.name ? P.name : ''; };
  const pn = s => window.pName ? window.pName(s) : String(s).split(', {name}').join('').split('{name}').join('');
  const zweiL = f => { const o = window.LANG; try { window.LANG = 'de'; const d = f(); window.LANG = 'en'; const e = f(); return d && typeof d === 'object' && e && typeof e === 'object' ? { de: d.de, en: e.en } : d; } finally { window.LANG = o; } };   /* LW3-9: Zeile in beiden Sprachen bauen (Gebäudenamen über SIM.nm je Sprache) */   // Spielername wie in allen Briefen (i18n.js)

  // ---------- Spielstand ----------
  function SL() {
    const s = window.G && G.S; if (!s) return null; const o = s.sl || (s.sl = {});
    for (const k of ['cd', 'seen', 'cnt', 'fol']) if (!o[k] || typeof o[k] !== 'object') o[k] = {};
    for (const k of ['ant', 'pend', 'feed']) if (!Array.isArray(o[k])) o[k] = [];
    if (!o.v) o.v = 1; return o;
  }

  // ---------- Figurengröße messen (people-art.js BOXS.scale kann sich ändern → Requisiten wachsen/schrumpfen mit) ----------
  let figH = 20, figT = -1e9;
  function measure() {
    const t = performance.now(); if (t - figT < 8000) return figH; figT = t;
    try { const PA = window.PEOPLEART, sp = PA.make(PA.preset('popper')).get('idle', 1, 0); let top = -1, bot = -1; for (let y = 0; y < sp.h; y++) { let on = false; for (let x = 0; x < sp.w; x++) if (sp.a[y * sp.w + x] > 0.35) { on = true; break; } if (on) { if (top < 0) top = y; bot = y; } } if (top >= 0) figH = clamp(bot - top + 1, 8, 60); } catch (e) { /* bleibt */ }
    return figH;
  }
  const unit = () => measure() / 12;   // Weltpixel je Requisiten-Einheit (Requisiten sind für eine 12 Pixel große Figur gezeichnet)

  // ---------- Kleine Helfer (Welt) ----------
  const MWf = () => SIM.MW, MHf = () => SIM.MH;
  const tileOk = (x, y) => x >= 0 && y >= 0 && x < MWf() && y < MHf() && SIM.unlocked(x, y) && SIM.occ[y * MWf() + x] === 0 && SIM.ter(x, y) !== WATER;
  const okW = (wx, wy) => tileOk(Math.floor(wx / T), Math.floor(wy / T));
  const dirOf = (dx, dy) => Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 3) : (dy > 0 ? 1 : 2);
  function front(b) {   // Türfeld, nach außen (zur Kamera) und seitlich (Bildschirm-rechts)
    if (!b) return null; let d; try { d = SIM.DB(b); } catch (e) { return null; } const dr = SIM.doorOf(b), w = d.w, h = d.h;
    let o = [0, 1]; if (dr[0] >= b.x + w) o = [1, 0]; else if (dr[1] >= b.y + h) o = [0, 1]; else if (dr[0] < b.x) o = [-1, 0]; else if (dr[1] < b.y) o = [0, -1];
    const s = o[0] ? [0, -o[0]] : [o[1], 0];
    return { b, at: [dr[0] * T + 8, dr[1] * T + 8], o, s, d };
  }
  const spot = (F, a, b) => [F.at[0] + (F.o[0] * a + F.s[0] * b) * T, F.at[1] + (F.o[1] * a + F.s[1] * b) * T];
  function viewRect() { const V = G.view; if (!V) return null; return { x: V.cam.x, y: V.cam.y, w: V.VW, h: V.VH }; }
  function inView(wx, wy, m) { const V = G.view, r = viewRect(); if (!r) return false; const [sx, sy] = V.toScreen(wx, wy, 0); m = m == null ? 0 : m; return sx > r.x + m && sy > r.y + m && sx < r.x + r.w - m && sy < r.y + r.h - m; }
  const blds = types => S().b.filter(b => types.includes(b.t) && !b.closed);
  const homeOf = p => p && p.home ? SIM.bOf(p.home) : null;
  const byId = id => SIM.personById(id);
  const age = p => p.age || 0;
  const near = (p, wx, wy) => { const q = PE.posTile(p); return Math.hypot(q[0] * T + 8 - wx, q[1] * T + 8 - wy) / T; };

  // ---------- Ausleihen echter Bewohner ----------
  const CTRL = new Map();          // Person → { I, role, path, v, face, act, pace }
  const FREE_ACT = { zuhause: 1, freizeit: 1, warten: 1, drang: 1, frei: 1 };
  function free(p, o) {
    if (!p || p.st === 'away' || p.queue || p.main || CTRL.has(p) || p.verletzt > 0 && !(o && o.hurt)) return false;
    const a = p.act; if (!a) return false; const ty = a.type === 'weg' && a.then ? a.then.type : a.type;
    if (a.sub === 'sl' || (a.then && a.then.sub === 'sl')) return false;
    if (a.runde || a.elr || (a.then && (a.then.runde || a.then.elr))) return false;   // 30-LEBEN: Freundesrunde/Abholen nicht ausleihen (js/eigenes-leben.js)
    if (o && o.work && (a.bid === o.work || (a.then && a.then.bid === o.work)) && (ty === 'arbeit')) return true;
    if (o && o.school && p.role === 'schueler' && (ty === 'schule' || FREE_ACT[ty]) && p.st !== 'away') return true;   // Einschulung: Schulkinder auf dem Schulweg
    if (!FREE_ACT[ty]) return false; if (ty === 'zuhause' && (a.sub === 'schlaf')) return false;
    try { if (PE.shouldWork(p)) return false; } catch (e) { /* egal */ }
    if (p.talkT > 0 && !(o && o.talk)) return false;
    return true;
  }
  function borrow(p, I, role) {
    if (!p) return false;
    if (p.st === 'in' || p.loc) { const b = p.loc ? SIM.bOf(p.loc) : null; if (b) { const i = b.inside.indexOf(p.id); if (i >= 0) b.inside.splice(i, 1); if (p.st === 'in') { const d = SIM.doorOf(b); p.x = d[0] * T + 8; p.y = d[1] * T + 11; } } p.loc = 0; }
    if (!p.x && !p.y) { const h = homeOf(p); if (h) { const d = SIM.doorOf(h); p.x = d[0] * T + 8; p.y = d[1] * T + 11; } }
    if (p.talkT > 0) { const o = byId(p.talkW); p.talkT = 0; p.talkW = 0; if (o && o.talkW === p.id) { o.talkT = 0; o.talkW = 0; } }
    let work = false; try { work = PE.shouldWork(p); } catch (e) { /* egal */ }
    const act = work ? { type: p.role === 'schueler' ? 'schule' : 'arbeit', sub: 'sl', akt: 'sl', sl: I.def.nr, bid: p.job || 0, until: tick() + 30, dur: 4 } : { type: 'freizeit', sub: 'sl', akt: 'sl', sl: I.def.nr, until: tick() + 30, dur: 4 };   // während der Arbeitszeit: bleibt „bei der Arbeit“ (sonst holt die Simulation die Person sofort zurück)
    p.act = act; p.st = 'out'; p.path = null; p.moving = 0;
    CTRL.set(p, { I, role, path: null, v: 19, face: null, act }); return true;
  }
  function release(p, o) {
    if (p._sl2) delete p._sl2;   // STADTLEBEN2 S3: Hand-Requisite weg
    const c = CTRL.get(p); if (!c) return; CTRL.delete(p); p.moving = 0; if (p.talkT > 0 && c.talk) { p.talkT = 0; p.talkW = 0; }
    if (p.act !== c.act) return;
    try {
      if (o && o.into) { const b = SIM.bOf(o.into); if (b) { PE.go(p, b, { type: 'freizeit', sub: o.sub || 'kauf', dur: 4 }); return; } }
      if (o && o.home) { const h = homeOf(p); if (h) { PE.go(p, h, { type: 'zuhause', sub: null, dur: 6 }); return; } }
    } catch (e) { /* egal */ }
    c.act.until = tick();
  }
  function walkTo(p, wx, wy, run) {
    const c = CTRL.get(p); if (!c) return false; const q = PE.posTile(p), tx0 = Math.floor(wx / T), ty0 = Math.floor(wy / T);
    let path = null; if (q[0] !== tx0 || q[1] !== ty0) { try { path = SIM.pathFor(q[0], q[1], tx0, ty0); } catch (e) { path = null; } }
    path = path ? path.slice() : []; if (path.length > 40 && Math.hypot(p.x - wx, p.y - 3 - wy) / T < 6) path = [];
    if (path.length) path.pop(); path.push([wx, wy + 3]);
    c.path = path; c.v = run ? 34 : (age(p) > 68 ? 15 : age(p) < 14 ? 21 : 19); c.face = null; c.t0 = 0; return true;
  }
  const atTarget = p => { const c = CTRL.get(p); return !c || !c.path || !c.path.length; };

  // ---------- Statisten (keine Bewohner; nur auf unserer Ebene gezeichnet) ----------
  const LOOKS = {
    feger: { body: 'slim', skin: 's2', hair: { style: 'kurz', color: 'schwarz' }, face: { shape: 'kantig', detail: 'schnauzer' }, top: 'strickpulli:schwarz:dunkelgrau', bottom: 'stoffhose:schwarz', shoes: 'stiefel:schwarz' },
    maler: { body: 'normal', skin: 's3', hair: { style: 'kurz', color: 'braun' }, face: { shape: 'oval', detail: 'stoppeln' }, top: 'tshirt:weiss', bottom: 'latzhose:weiss', shoes: 'stiefel:braun', head: 'kappe:weiss:weiss' },
  };

  if (window.SLART2 && SLART2.LOOKS) for (const k in SLART2.LOOKS) if (!LOOKS[k]) LOOKS[k] = SLART2.LOOKS[k];   // STADTLEBEN2 S1: Looks der Statisten (traeger, fahrer …)
  const SL2HOLD = () => (window.SLART2 && SLART2.holds ? SLART2.holds() : []);
  let SL2MOD = [];   // STADTLEBEN2 S2: 3D-Requisiten dieses Bildes (render.js zeichnet sie über STADTLEBEN.modelle)
  // ---------- Szenen-Instanzen ----------
  let SEQ = 1; const RUN = [];
  function H() { return HAPI; }
  function start(def, B, why) {
    const sl = SL(); if (!sl || !B) return null;
    const I = { sid: SEQ++, def, B, nr: def.nr, t: 0, si: -1, st: 0, wait: 0, props: new Map(), fx: [], stat: {}, roles: {}, lost: {}, done: false, end: 0, born: performance.now(), why: why || '', sym: def.g === 'S', news: null, symT: 0, fade: 0, pbub: [] };
    I.anchor = B.at; I.col = B.col || def.col || 'blau';
    for (const r in (B.roles || {})) { const p = B.roles[r]; if (!p) continue; if ((B.loose || []).includes(r)) { I.roles[r] = p; continue; } if (borrow(p, I, r)) I.roles[r] = p; }
    for (const r in (B.stat || {})) { const st = B.stat[r]; I.stat[r] = { look: LOOKS[st.look] || st.look, x: st.at[0], y: st.at[1] + 3, z: 0, dir: st.dir || 1, moving: 0, anim: 0, a: 1, path: null, v: 18, hat: st.hat }; }
    RUN.push(I); sl.cd[def.nr] = dayF() + (def.cool || 1); sl.seen[def.nr] = 1; sl.cnt[def.nr] = (sl.cnt[def.nr] || 0) + 1;
    if (def.g === 'S' && window.NEWS) { const vis = NEWS.allowed(def.cat || 'szene'); if (vis) I.news = NEWS.add({ k: 'sl' + def.nr, cat: def.cat || 'szene', ic: def.ic, col: I.col, t: def.line ? zweiL(() => def.line(B)) : def.name, /* LW3-9: Gebäudenamen je Sprache */ bun: def.bun || null, sid: I.sid, x: B.at[0], y: B.at[1], who: Object.values(B.roles || {}).filter(p => p && p.id).map(p => p.id) /* MELD: Personen für Faden, Filter „Leute“, Chip-Punkte */ }); }
    if (inView(B.at[0], B.at[1], -8) && !busy() && def.g === 'S' && NEWS.level !== 'ruhig') sfx('blase', B.at, 0.35);
    today.push({ nr: def.nr, w: def.w || 1, t: def.line ? zweiL(() => def.line(B)) : def.name, d: G.S.day });   /* LW3-9 */
    next(I); return I;
  }
  function roleP(I, r) { if (!r) return null; if (I.stat[r]) return I.stat[r]; const p = I.roles[r]; if (!p || I.lost[r]) return null; return p; }
  function posOf(I, at) {   // Ort aus Spot-Name, '@rolle' oder [x,y]
    if (Array.isArray(at)) return at; if (typeof at !== 'string') return I.anchor;
    if (at[0] === '@') { const p = roleP(I, at.slice(1)); return p ? [p.x, p.y - 3, p.z || 0] : null; }
    const sp = I.B.sp && I.B.sp[at]; if (sp) return sp; const p = roleP(I, at); return p ? [p.x, p.y - 3, p.z || 0] : null;
  }
  function faceTo(I, r, tg) {
    const p = roleP(I, r); if (!p) return; let d = null;
    if (typeof tg === 'number') d = tg; else if (tg === 'out') d = dirOf(I.B.o ? I.B.o[0] : 0, I.B.o ? I.B.o[1] : 1); else if (tg === 'in') d = dirOf(I.B.o ? -I.B.o[0] : 0, I.B.o ? -I.B.o[1] : -1);
    else { const q = posOf(I, tg); if (q) d = dirOf(q[0] - p.x, q[1] - (p.y - 3)); }
    if (d == null) return; const c = CTRL.get(p); if (c) c.face = d; if (I.stat[r]) I.stat[r].dir = d; else { p._dir = d; p._px = p.x; p._py = p.y; }
  }
  // ein Schritt; true = weiter zum nächsten
  function next(I) {
    for (let guard = 0; guard < 40; guard++) {
      I.si++; I.st = 0; const s = I.def.steps[I.si]; if (!s) { finish(I); return; }
      if (!exec(I, s)) return;
    }
  }
  function exec(I, s) {
    const op = s[0], A = s[1];
    try {
      switch (op) {
        case 'go': { const p = roleP(I, A), q = posOf(I, s[2]), o = s[3] || {}; if (!p || !q) return true; if (I.stat[A]) { const st = I.stat[A]; st.path = [[q[0], q[1] + 3]]; st.v = o.run ? 32 : 18; st.faceAfter = o.face; } else { walkTo(p, q[0], q[1], o.run); const c = CTRL.get(p); if (c) c.faceAfter = o.face; } if (o.nowait) return true; I.waitGo = A; I.wait = 30; return false; }
        case 'waitgo': I.waitAll = true; I.wait = 30; return false;
        case 'face': faceTo(I, A, s[2]); return true;
        case 'bub': { const p = roleP(I, A), k = typeof s[2] === 'function' ? s[2](I.B) : s[2]; if (p && !I.stat[A] && p.st !== 'in') SIM.bubble(p, k, true); else if (p && I.stat[A]) I.pbub.push({ r: A, k, t: 0, life: 2.6, bub: 1 }); return true; }
        case 'pbub': { if (roleP(I, A)) I.pbub.push({ r: A, k: s[2], t: 0, life: s[3] || 3 }); return true; }
        case 'wait': I.wait = A; return false;
        case 'prop': { const o = Object.assign({}, s[4] || {}), pr = { art: s[2], at: s[3], o, t: 0, a: 0 }; I.props.set(A, pr);
          if (o.hold && typeof s[3] === 'string' && s[3][0] === '@' && SL2HOLD().includes(s[2])) { const r = s[3].slice(1), p = I.stat[r] ? null : roleP(I, r); if (p) { p._sl2 = (p._sl2 || []).filter(h => h.art !== s[2]).concat([{ art: s[2], v: o.v }]); pr.fig = 1; } }   // STADTLEBEN2 S3: ins Figuren-Bild
          return true; }
        case 'set': { const pr = I.props.get(A); if (pr) pr.o[s[2]] = typeof s[3] === 'function' ? s[3](pr.o[s[2]]) : s[3]; return true; }
        case 'tween': { const pr = I.props.get(A); if (pr) pr.tw = { k: s[2], from: pr.o[s[2]] || 0, to: s[3], t: 0, d: s[4] || 2 }; return true; }
        case 'move': { const pr = I.props.get(A); const q = posOf(I, s[2]); if (pr && q) { const q0 = posOf(I, pr.at) || q; pr.mv = { from: q0.slice(), to: q.slice(), t: 0, d: s[3] || 2, z0: (s[4] && s[4].z0) || 0, z1: (s[4] && s[4].z1) || 0 }; } return true; }
        case 'unprop': { const pr = I.props.get(A); if (pr) { pr.out = 1; if (pr.fig) { const p = roleP(I, pr.at.slice(1)); if (p && p._sl2) { p._sl2 = p._sl2.filter(h => h.art !== pr.art); if (!p._sl2.length) delete p._sl2; } pr.fig = 0; } } return true; }   // STADTLEBEN2 S3
        case 'fx': { const q = posOf(I, s[2]), o = s[3] || {}; if (!q) return true; const to = o.to ? posOf(I, o.to) : null; I.fx.push({ k: A, w: q.slice(), to: to ? to.slice() : null, age: 0, dur: o.dur || 1.6, seed: (R() * 1e6) | 0, dz: o.dz || 0, tz: o.tz || 0, r: o.r }); return true; }
        case 'talk': { const a = roleP(I, A), b = roleP(I, s[2]); if (a && b && !I.stat[A] && !I.stat[s[2]]) { a.talkT = b.talkT = s[3] || 3; a.talkW = b.id; b.talkW = a.id; const ca = CTRL.get(a), cb = CTRL.get(b); if (ca) ca.talk = 1; if (cb) cb.talk = 1; } I.wait = s[3] || 3; return false; }
        case 'call': { s[1](I.B, HAPI, I); return true; }
        case 'extras': { const n = s[2], spots = s[3] || [], o = s[4] || {}; const c = HAPI.near(I.anchor, o.r || 9, o.f || (p => age(p) >= 6), n + 2, I); let k = 0; for (const p of c) { if (k >= n || k >= spots.length) break; const r = A + k; if (borrow(p, I, r)) { I.roles[r] = p; const q = posOf(I, spots[k]); if (q) walkTo(p, q[0], q[1], o.run); const cc = CTRL.get(p); if (cc && o.face) cc.faceAfter = o.face; k++; } } if (!o.nowait && k) { I.waitAll = true; I.wait = 22; return false; } return true; }
        case 'sfx': sfx(A, I.anchor, s[2] || 0.7); return true;
        case 'rel': { const p = I.roles[A]; if (p && !I.lost[A]) { release(p, s[2] ? Object.assign({}, s[2], s[2].into === 'b' ? { into: I.B.b && I.B.b.id } : null) : null); I.lost[A] = 1; } return true; }
        case 'pace': { const p = roleP(I, A), a = posOf(I, s[2]), b = posOf(I, s[3]); if (!p || !a || !b) return true; const c = CTRL.get(p); if (c) { c.pace = { a, b, n: s[4] || 3, k: 0 }; walkTo(p, a[0], a[1]); c.pace.go = 1; } return true; }
        case 'z': { const st = I.stat[A]; if (st) st.zt = { from: st.z, to: s[2] * unit(), t: 0, d: s[3] || 2 }; I.wait = s[3] || 2; return false; }
        case 'fade': { const st = I.stat[A]; if (st) st.fadeOut = 1; return true; }
        case 'if': { if (!s[1](I.B, HAPI, I)) I.si += (s[2] || 1); return true; }
        case 'end': I.si = 1e6; finish(I); return false;
      }
    } catch (e) { if (errN++ < 5) console.warn('STADTLEBEN step', op, e); }
    return true;
  }
  let errN = 0;
  function finish(I) {
    if (I.done) return; I.done = true; I.end = 0;
    for (const r in I.roles) if (!(I.B.loose || []).includes(r)) { const p = I.roles[r]; if (p && CTRL.get(p) && CTRL.get(p).I === I) release(p); }
    try { if (I.def.fin) I.def.fin(I.B, HAPI, I); } catch (e) { if (errN++ < 5) console.warn('STADTLEBEN fin', e); }
    if (I.news && window.NEWS) NEWS.patch(I.news.id, { sid: 0, res: I.def.res ? I.def.res(I.B, I) : null });
    for (const st of Object.values(I.stat)) st.fadeOut = 1;
    if (watch && watch.sid === I.sid) unwatchSoon();
  }
  // Takt einer Szene (Spielzeit)
  function stepI(I, dt) {
    I.t += dt;
    for (const [k, pr] of I.props) { pr.t += dt; pr.a = pr.out ? pr.a - dt * 1.6 : Math.min(1, pr.a + dt * 2.5); if (pr.out && pr.a <= 0) I.props.delete(k); if (pr.tw) { pr.tw.t += dt; const q = Math.min(1, pr.tw.t / pr.tw.d); pr.o[pr.tw.k] = pr.tw.from + (pr.tw.to - pr.tw.from) * q; if (q >= 1) pr.tw = null; } if (pr.mv) { pr.mv.t += dt; if (pr.mv.t >= pr.mv.d) { pr.at = pr.mv.to; pr.mv = null; } } }
    for (let i = I.fx.length - 1; i >= 0; i--) { const f = I.fx[i]; f.age += dt; if (f.age > f.dur) I.fx.splice(i, 1); }
    for (let i = I.pbub.length - 1; i >= 0; i--) { const b = I.pbub[i]; b.t += dt; if (b.t > b.life) I.pbub.splice(i, 1); }
    for (const r in I.stat) { const st = I.stat[r], had = !!st.path; statStep(st, dt); if (had && !st.path && st.faceAfter != null) { faceTo(I, r, st.faceAfter); st.faceAfter = null; } }
    // verlorene Darsteller (das Spiel hat sie gebraucht: Arbeit, Schlaf …)
    for (const r in I.roles) { const p = I.roles[r]; if (I.lost[r] || (I.B.loose || []).includes(r)) continue; const c = CTRL.get(p); if (!c || c.I !== I || p.act !== c.act) { I.lost[r] = 1; if (CTRL.get(p) && CTRL.get(p).I === I) CTRL.delete(p); if (r === (I.def.main || 'a') && !I.done) { I.endWhy = 'lost:' + r; I.si = 1e6; finish(I); } } }
    if (I.done) { I.end += dt; return; }
    if (I.waitGo) { const p = roleP(I, I.waitGo); const ok = !p || (I.stat[I.waitGo] ? !I.stat[I.waitGo].path : atTarget(p)); I.wait -= dt; if (ok || I.wait <= 0) { I.waitGo = null; I.wait = 0; next(I); } return; }
    if (I.waitAll) { let ok = true; for (const r in I.roles) { const p = I.roles[r]; if (!I.lost[r] && CTRL.get(p) && !atTarget(p)) ok = false; } for (const st of Object.values(I.stat)) if (st.path) ok = false; I.wait -= dt; if (ok || I.wait <= 0) { I.waitAll = false; I.wait = 0; next(I); } return; }
    if (I.wait > 0) { I.wait -= dt; if (I.wait <= 0) { I.wait = 0; next(I); } return; }
    if (I.t > 240 && !I.done) finish(I);   // Sicherheitsnetz
  }
  function statStep(st, dt) {
    if (st.zt) { st.zt.t += dt; const q = Math.min(1, st.zt.t / st.zt.d); st.z = st.zt.from + (st.zt.to - st.zt.from) * q; if (q >= 1) st.zt = null; }
    if (st.fadeOut) st.a = Math.max(0, st.a - dt * 0.9);
    if (st.path && st.path.length) { const [tx0, ty0] = st.path[0], dx = tx0 - st.x, dy = ty0 - st.y, d = Math.hypot(dx, dy), v = st.v * dt; st.moving = 1; st.anim += dt * 7 * (st.v / 17); if (d > 0.01) st.dir = dirOf(dx, dy); if (d <= v) { st.x = tx0; st.y = ty0; st.path.shift(); if (!st.path.length) { st.path = null; st.moving = 0; } } else { st.x += dx / d * v; st.y += dy / d * v; } }
    else st.moving = 0;
  }
  // Bewegung der ausgeliehenen Bewohner (läuft nach PEOPLE.move, in Spielzeit)
  function moveCtrl(dt) {
    for (const [p, c] of CTRL) {
      if (p.act !== c.act) { CTRL.delete(p); continue; }
      c.act.until = Math.max(c.act.until, tick() + 30); p.st = 'out'; p.loc = 0; p.path = null;
      if (p.talkT > 0 && !c.talk) { const o = byId(p.talkW); if (!(o && CTRL.get(o) && CTRL.get(o).I === c.I)) { p.talkT = 0; p.talkW = 0; if (o && o.talkW === p.id) { o.talkT = 0; o.talkW = 0; } } }
      if (p.talkT > 0) { p.moving = 0; continue; } else c.talk = 0;
      if (c.path && c.path.length) {
        const x0 = p.x, y0 = p.y; let left = c.v * dt; while (left > 0 && c.path.length) { const [tx0, ty0] = c.path[0], dx = tx0 - p.x, dy = ty0 - p.y, d = Math.hypot(dx, dy); if (d <= left) { p.x = tx0; p.y = ty0; left -= d; c.path.shift(); } else { p.x += dx / d * left; p.y += dy / d * left; left = 0; } }
        { const mx = p.x - x0, my = p.y - y0, ml = Math.hypot(mx, my); if (ml > 0.01) c.mv = [mx / ml, my / ml]; } p.moving = 1; p.anim += dt * 7 * (c.v / 17);
        if (!c.path.length) { c.path = null; p.moving = 0; if (c.pace && c.pace.go) { const P = c.pace; P.k++; if (P.k < P.n * 2) { const q = P.k % 2 ? P.b : P.a; walkTo(p, q[0], q[1]); c.pace = P; } else { c.pace = null; } } if (c.faceAfter != null && !c.pace) { const I = c.I; faceTo(I, c.role, c.faceAfter); } }
      } else { p.moving = 0; if (c.face != null) { p._dir = c.face; p._px = p.x; p._py = p.y; } }
    }
  }

  // ---------- Regisseur ----------
  const today = []; let dirT = 6, tupT = 12, evQ = [], lastRain = null, lastGz = -1, simAcc = 0, dayMark = -1, sumDone = -1;
  const KAT = () => (window.SLKAT && SLKAT.list) || [];
  const byNr = nr => KAT().find(d => d.nr === nr || d.id === nr);
  const pop = () => S().people.length;
  function budget() {
    const n = pop(), lv = window.NEWS ? NEWS.level : 'normal', k = lv === 'ruhig' ? 2 : lv === 'alle' ? 1 / 1.5 : 1;
    const row = n <= 30 ? [1, 1, 90] : n <= 130 ? [2, 2, 60] : n <= 650 ? [4, 2, 45] : [6, 3, 35];
    const coarse = window.matchMedia && matchMedia('(pointer:coarse)').matches;
    return { all: row[0], view: coarse ? Math.min(3, row[1]) : row[1], every: row[2] * k, tupView: (window.GQ && GQ.low) ? 0 : 4 };
  }
  function stress() { const P = S().people; if (!P.length) return 0; let s = 0; for (const p of P) s += p.stress || 0; return s / P.length; }
  const calm = () => stress() > 55 || S().gold < 0;
  function running(g) { return RUN.filter(I => !I.done && (!g || I.def.g === g)); }
  function canStart(def, force) {
    const sl = SL(); if (!sl) return false; if (force) return true; if (def.demo === false && window.DEMO && DEMO.on) return false;   // STADTLEBEN2: greift Kapitel 2/3 vor
    if ((sl.cd[def.nr] || 0) > dayF()) return false; if (def.antrag && sl.ant.filter(a => !a.done).length >= 3) return false;
    if (def.bad && calm()) return false; if (running().some(I => I.def.nr === def.nr)) return false; return true;
  }
  function tryCast(def, seed, pref, force) {
    HAPI.pref = pref; HAPI.force = !!force; let B = null;
    try { if (!force && def.when && !def.when(HAPI, seed)) return null; B = def.cast(HAPI, seed); } catch (e) { if (errN++ < 8) console.warn('STADTLEBEN cast', def.nr, e); B = null; }
    if (!B || !B.at) return null; if (!force && RUN.some(I => !I.done && Math.hypot(I.anchor[0] - B.at[0], I.anchor[1] - B.at[1]) < 3 * T)) return null;
    if (!force && G.ghost) { try { const d = SIM.PD(G.ghost.t); const gx = G.ghost.x * T, gy = G.ghost.y * T; if (B.at[0] > gx - 2 * T && B.at[0] < gx + (d.w + 2) * T && B.at[1] > gy - 2 * T && B.at[1] < gy + (d.h + 2) * T) return null; } catch (e) { /* egal */ } }
    return B;
  }
  function director(dt) {
    const sl = SL(); if (!sl) return; if ((window.STORY && STORY.tutorial) || (G.S.flags && G.S.flags.arrival) || (window.REGIE && REGIE.busy)) { evQ.length = 0; return; }   // Einführung und Kino-Momente haben Vorrang
    const b = budget();
    // Tagesrückblick „Heute in Fogwick“ (abends, die schönsten Szenen des Tages)
    if (hour() >= 20 && sumDone !== G.S.day) { sumDone = G.S.day; const L = today.filter(x => x.d === G.S.day && byNr(x.nr) && byNr(x.nr).g === 'S').sort((a, b2) => b2.w - a.w).slice(0, 3); if (L.length >= 2 && window.NEWS) NEWS.add({ k: 'heute', cat: 'szene', ic: 'glocke', col: 'gelb', t: { de: 'Heute in Fogwick: ' + L.map(x => x.t && x.t.de || tx(x.t)).join(' · '), en: 'Today in Fogwick: ' + L.map(x => x.t && x.t.en || tx(x.t)).join(' · ') } }); }   /* LW3-9: EN-Teil mit EN-Zeilen */
    if (today.length > 60) today.splice(0, today.length - 60);
    pendTick();
    // Ereignis-Auslöser (echte Meldungen der Simulation)
    for (let i = evQ.length - 1; i >= 0; i--) { const e = evQ[i]; if (performance.now() - e.t0 > 20000) { evQ.splice(i, 1); continue; } const def = byNr(e.nr); if (!def) { evQ.splice(i, 1); continue; }
      const sc = running('S').length, vis = running('S').filter(I => inView(I.anchor[0], I.anchor[1])).length;
      if (def.g === 'S' && (sc >= b.all + 1 || vis >= b.view + 1)) continue;
      if (!canStart(def, false)) { evQ.splice(i, 1); continue; } const B = tryCast(def, e.seed, 'any', false); evQ.splice(i, 1); if (B) start(def, B, 'ev'); }
    // Szenen nach Takt
    dirT -= dt; tupT -= dt;
    if (dirT <= 0) {
      dirT = b.every * (0.75 + R() * 0.5);
      const sc = running('S'), vis = sc.filter(I => inView(I.anchor[0], I.anchor[1]));
      if (sc.length < b.all) {
        const wantView = vis.length < b.view && R() < 0.7, defs = KAT().filter(d => d.g === 'S' && !d.evOnly && canStart(d));
        const fresh = defs.filter(d => !sl.seen[d.nr]); let pool = defs.slice().sort(() => R() - 0.5); if (fresh.length) pool = fresh.concat(pool.filter(d => sl.seen[d.nr]));
        let got = false; for (const d of pool) { const pref = !sl.seen[d.nr] || wantView ? 'view' : 'any'; if (R() > weight(d) && !(!sl.seen[d.nr])) continue; const B = tryCast(d, null, pref, false); if (!B) continue; if (pref === 'view' && !inView(B.at[0], B.at[1]) && vis.length >= b.view) continue; start(d, B, 'takt'); got = true; break; }
        if (!got) dirT = Math.min(dirT, 8);
      }
    }
    if (tupT <= 0) {
      tupT = 22 + R() * 18; const tv = running('T').filter(I => inView(I.anchor[0], I.anchor[1])).length;
      if (tv < b.tupView) { const defs = KAT().filter(d => d.g === 'T' && !d.evOnly && canStart(d)).sort(() => R() - 0.5); for (const d of defs) { if (R() > weight(d)) continue; const B = tryCast(d, null, R() < 0.8 ? 'view' : 'any', false); if (B) { start(d, B, 'takt'); break; } } }
    }
  }
  function weight(d) {   // Ruf, Folgen und Grundgewicht (0..1)
    let w = d.w || 0.6; const rw = window.RUF && RUF.werte, RK = { gemuetlich: 'cozy', lebendig: 'live', fleissig: 'busy', schick: 'chic', sicher: 'safe', geheimnisvoll: 'myst' }; if (rw && d.ruf) for (const k in d.ruf) { const v = rw[RK[k] || k]; if (v > 0) w *= 1 + d.ruf[k] * Math.min(1, v / 50); }   // POLISH: deutsche Katalog-Schlüssel → RUF-Kürzel
    const f = SL().fol; if (d.nr === 63 && f.musik != null) w *= f.musik; return clamp(w, 0.05, 1);
  }
  // Nachfolge-Szenen (z. B. Versöhnung am nächsten Tag)
  function pendTick() { const sl = SL(); for (let i = sl.pend.length - 1; i >= 0; i--) { const pd = sl.pend[i]; if (dayF() < pd.at) continue; if (dayF() > pd.at + 2) { sl.pend.splice(i, 1); continue; } const def = byNr(pd.nr); if (!def) { sl.pend.splice(i, 1); continue; } const B = tryCast(def, pd, 'any', true); if (B) { sl.pend.splice(i, 1); start(def, B, 'pend'); } } }
  function onEvent(e) {
    if (!e || !e.type) return;
    if (e.type === 'built' && e.b) { try { const d = SIM.DB(e.b), x0 = (e.b.x - 1) * T, y0 = (e.b.y - 1) * T, x1 = (e.b.x + d.w + 1) * T, y1 = (e.b.y + d.h + 1) * T; for (const I of RUN) if (!I.done && I.anchor[0] > x0 && I.anchor[0] < x1 && I.anchor[1] > y0 && I.anchor[1] < y1) { I.endWhy = 'gebaut'; finish(I); } } catch (er) { /* egal */ } }   /* gebaut mitten hinein: die Szene endet freundlich · R25: Schleife stand vorher im Kommentar */ for (const d of KAT()) if (d.ev && d.ev.includes(e.type)) { if (evQ.some(x => x.nr === d.nr)) continue; let ok = true; try { ok = !d.evOk || d.evOk(e, HAPI); } catch (er) { ok = false; } if (ok) evQ.push({ nr: d.nr, seed: e, t0: performance.now() }); }
  }
  function weatherWatch() {
    const r = (S().rainT || 0) > 0; if (lastRain === null) lastRain = r; if (r && !lastRain) onEvent({ type: 'rainStart' }); lastRain = r;
    const sn = (S().snowT || 0) > 0; if (weatherWatch.sn == null) weatherWatch.sn = sn; if (sn && !weatherWatch.sn) onEvent({ type: 'snowStart' }); weatherWatch.sn = sn;   // 28-WINTER
    const gz = S().mom && S().mom.gz && S().mom.gz.iss ? S().mom.gz.iss.length : 0; if (lastGz < 0) lastGz = gz; if (gz > lastGz) onEvent({ type: 'gazette' }); lastGz = gz;
  }

  // ---------- Antrag mit Frist ----------
  const FRIST = 3;
  function antrag(def, B, A) {
    const sl = SL(); if (sl.ant.filter(a => !a.done).length >= 3) return null;
    const who = B.roles && B.roles[A.who || 'a'], pids = {}; for (const r in (B.roles || {})) if (B.roles[r]) pids[r] = B.roles[r].id;
    const ctx = { n: who ? PE.name(who) : '', f: who ? who.first : '', o: B.roles && B.roles.b ? B.roles.b.first : '' };
    const fill = s => pn(tx(s).replace(/\{(\w+)\}/g, (m, k) => ctx[k] != null ? ctx[k] : m));
    const rec = { id: 0, nr: def.nr, key: A.key, pids, day0: dayF(), due: dayF() + FRIST, def: A.def, done: 0, ctx };
    const it = G.post.add({ kind: 'antrag', who: who ? PE.name(who) : L2('Bürger', 'Citizen'), pid: who ? who.id : 0, title: fill(A.title), lines: A.lines.map(fill), sl: 1 });
    rec.id = it.id; it.slBase = it.title; sl.ant.push(rec); updAnt();
    try { window.SND && SND.play('brief'); } catch (e) { /* egal */ }
    if (window.NEWS) { const I0 = RUN.find(x => x.B === B && x.news); /* MELD: Faden – Antrag hängt an der Szene */ NEWS.add({ nid: I0 ? I0.news.id : 0, k: 'ant' + rec.id, cat: 'antrag', ic: 'brief', col: 'orange', t: { de: 'Antrag im Rathaus: ' + fill(A.title), en: 'Request at the town hall: ' + fill(A.title) } }); NEWS.card(L2('Neuer Antrag im Rathaus-Postfach: ', 'New request in the town hall mailbox: ') + fill(A.title) + L2(' (Frist 3 Tage)', ' (3 days to decide)')); }
    return rec;
  }
  function antDef(rec) { const def = byNr(rec.nr); return def && def.antrag && def.antrag[rec.key] ? def.antrag[rec.key] : null; }
  function antB(rec) { const roles = {}; for (const r in rec.pids) { const p = byId(rec.pids[r]); if (p) roles[r] = p; } return { roles, ctx: rec.ctx }; }
  function decide(rec, optId, still) {
    if (rec.done) return; const A = antDef(rec); rec.done = 1; rec.ans = optId; rec.still = still ? 1 : 0; const o = A && A.opts.find(x => x.id === optId);
    try { if (o && o.eff) o.eff(antB(rec), HAPI); } catch (e) { console.warn('STADTLEBEN antrag', e); }
    const it = (S().post || []).find(x => x.id === rec.id), fill = s => pn(tx(s).replace(/\{(\w+)\}/g, (m, k) => rec.ctx && rec.ctx[k] != null ? rec.ctx[k] : m));
    if (it) { it.read = 1; it.title = (it.slBase || it.title) + ' – ' + L2('entschieden', 'decided'); it.lines = (it.lines || []).concat([fill(o ? o.res : '')]); }
    if (still) { G.post.add({ kind: 'info', who: rec.ctx && rec.ctx.n || '', title: L2('Frist abgelaufen: ', 'Deadline passed: ') + fill(o ? o.res : ''), lines: [fill(A && A.still || ''), fill(o ? o.res : '')].filter(Boolean) }); }
    if (window.NEWS) { const fl = (s, l) => pn(String(s == null ? '' : typeof s === 'string' ? s : s[l] || s.de || '').replace(/\{(\w+)\}/g, (m, k) => rec.ctx && rec.ctx[k] != null ? rec.ctx[k] : m)), r0 = o ? o.res : ''; NEWS.add({ k: 'antr' + rec.id, cat: 'antrag', ic: 'brief', col: 'blau', t: { de: (still ? 'Ohne Antwort: ' : 'Entschieden: ') + fl(r0, 'de'), en: (still ? 'No answer: ' : 'Decided: ') + fl(r0, 'en') } }); }   /* LW3-9: zweisprachig statt fester Sprache beim Entstehen (englische Zeile im deutschen Stapel) */
    const sl = SL(); if (sl.ant.length > 12) sl.ant = sl.ant.filter(a => !a.done).concat(sl.ant.filter(a => a.done).slice(-6));
    updAnt();
  }
  let urgent = false;
  function updAnt() {
    const sl = SL(); if (!sl) return; urgent = false;
    for (const rec of sl.ant) { if (rec.done) continue; const left = rec.due - dayF(); if (left <= 0) { const A = antDef(rec); decide(rec, A ? A.def : rec.def, true); continue; }
      if (left < 1) urgent = true; const it = (S().post || []).find(x => x.id === rec.id); if (!it) { rec.done = 1; continue; }
      const h = Math.ceil(left * 24), lt = left >= 1 ? L2('noch ' + Math.ceil(left) + (Math.ceil(left) === 1 ? ' Tag' : ' Tage'), Math.ceil(left) + (Math.ceil(left) === 1 ? ' day left' : ' days left')) : L2('noch ' + h + ' Std.', h + ' h left');
      it.title = (it.slBase || it.title) + ' · ' + lt; }
    document.body.classList.toggle('sl-urgent', urgent);
  }
  // Postfach: Anträge der Regie öffnen ihre eigene Auswahl (STORY.say wie alle Briefe)
  function wrapRead() {
    const St = window.STORY; if (!St || !St.readPost || St.readPost._sl) return !!(St && St.readPost && St.readPost._sl);
    const o = St.readPost, w = function (id) {
      const sl = SL(), rec = sl && sl.ant.find(a => a.id === id);
      if (!rec) return o.apply(this, arguments);
      const it = G.post.read(id), A = antDef(rec); if (!it || !A) return;
      const fill = s => pn(tx(s).replace(/\{(\w+)\}/g, (m, k) => rec.ctx && rec.ctx[k] != null ? rec.ctx[k] : m)), p = byId(it.pid);
      if (rec.done) { St.say({ who: it.who, portraitLook: p ? PE.lookNow(p) : null, lines: it.lines, mood: 'nett' }); return; }
      const left = rec.due - dayF(), lt = left >= 1 ? L2('Antwort bis in ' + Math.ceil(left) + ' Tagen. Ohne Antwort: ', 'Answer within ' + Math.ceil(left) + ' days. Without an answer: ') : L2('Nur noch heute! Ohne Antwort: ', 'Today is the last day! Without an answer: ');
      const dflt = A.opts.find(x => x.id === A.def);
      St.say({ who: it.who, portraitLook: p ? PE.lookNow(p) : null, lines: it.lines.concat([lt + fill(dflt ? dflt.res : '')]), mood: 'nett',
        choices: A.opts.map(x => ({ id: x.id, label: fill(x.label), run: () => decide(rec, x.id, false) })).concat([{ id: 'later', label: L2('Später', 'Later'), run: () => { it.read = 0; } }]) });
    }; w._sl = 1; St.readPost = w; return true;
  }
  // Akte: „gerade: verkauft Limonade“
  function wrapPerson() {
    const gp = G.person; if (!gp || gp._sl) return; const w = function (id) {
      const d = gp.apply(this, arguments); if (!d) return d; try { const p = id && typeof id === 'object' ? (id.ref || id) : byId(id); const c = p && CTRL.get(p); if (c && p.act === c.act) { const def = c.I.def, s = def.doing && def.doing[c.role] ? def.doing[c.role] : def.doing && def.doing['*'] ? def.doing['*'] : def.name; d.doing = d.gerade = tx(s); } } catch (e) { /* egal */ } return d; };
    w._sl = 1; for (const k of ['_akt']) if (gp[k]) w[k] = gp[k]; G.person = w;
  }

  // ---------- Zuschauen ----------
  let watch = null;
  const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  function mainPos(I) {   // Mitte aller sichtbaren Darsteller nahe der Hauptfigur (z. B. beide beim Heiratsantrag)
    const m = roleP(I, I.def.main || 'a'), c = m && m.st !== 'in' ? [m.x, m.y] : [I.anchor[0], I.anchor[1] + 3]; let sx = 0, sy = 0, n = 0;
    const add = q => { if (!q || q.st === 'in' || q.st === 'away' || Math.hypot(q.x - c[0], q.y - c[1]) > 70) return; sx += q.x; sy += q.y; n++; };
    for (const r in I.roles) if (!I.lost[r]) add(I.roles[r]); for (const r in I.stat) add(I.stat[r]);
    return n ? [sx / n, sy / n] : c;
  }
  function watchStart(sid) {
    const I = RUN.find(x => x.sid === sid && !x.done); if (!I || !G.cine) return false; try { window.ui && ui.tempo1 && ui.tempo1('sl'); } catch (e) { /* egal */ }   // TEMPO1: vor dem Schließen der Akte, sonst springt das Tempo kurz zurück
    try { window.ui && ui.open && ui.close(); } catch (e) { /* egal */ }
    if (SIM.followId) G.follow(0);
    const home = watch && watch.home ? watch.home : G.cine.get(), from = G.cine.get(), z1 = Math.max(from.z, 9 * ((window.PEOPLEART && PEOPLEART.zoomK) || 1) /* 47-MASS */);   // nah genug: Darsteller groß und mittig
    watch = { sid, home, from, t: 0, z1: Math.round(z1 * 2) / 2, user: false, glide: 1.1, back: 0, I };
    bar(true); return true;
  }
  function unwatch(back) { if (!watch) return; if (back && !watch.user) { watch.back = 1; watch.t = 0; watch.from = G.cine.get(); } else { watch = null; } bar(false); }
  function unwatchSoon() { if (!watch) return; setTimeout(() => { if (watch && !watch.back) unwatch(window.NEWS ? NEWS.back : true); }, 1400); }
  function jump(x, y) { if (!G.cine) return; watch = { sid: 0, jump: [x, y + 3], from: G.cine.get(), t: 0, user: false, glide: 0.9 }; }
  function watchFrame(rdt) {
    if (!watch) return; const W = watch; W.t += rdt;
    if (W.user) { watch = null; bar(false); return; }
    if (W.back) { const q = ease(Math.min(1, W.t / 1.0)), F = W.from, H0 = W.home; G.cine.set(F.x, F.y, F.z + (H0.z - F.z) * q);   /* 28-FLACKERN: am Ort bleiben, nur herauszoomen */ if (q >= 1) watch = null; return; }
    if (W.jump) { const q = ease(Math.min(1, W.t / W.glide)), F = W.from; G.cine.set(F.x + (W.jump[0] - F.x) * q, F.y + (W.jump[1] - F.y) * q, 0); if (q >= 1) watch = null; return; }
    const I = W.I; if (!I) { watch = null; bar(false); return; }
    const tg = mainPos(I);
    if (W.t < W.glide) { const q = ease(W.t / W.glide), F = W.from; G.cine.set(F.x + (tg[0] - F.x) * q, F.y + (tg[1] - F.y) * q, F.z + (W.z1 - F.z) * q); }
    else { const c = G.cine.get(), k = Math.min(1, rdt * 3); G.cine.set(c.x + (tg[0] - c.x) * k, c.y + (tg[1] - c.y) * k, 0); }
    if (I.done && I.end > 1.2 && !W.back) unwatch(window.NEWS ? NEWS.back : true);
  }
  // jede eigene Bewegung beendet das Folgen (Wischen, Zoomen, Tippen auf die Karte)
  const userMove = e => { if (!watch || watch.back) return; const t = e.target; if (e.type === 'keydown' ? /Arrow|^[wasdqe+-]$/i.test(e.key) : (t && (t.id === 'game' || t.id === 'sl-cv' || t.tagName === 'CANVAS'))) { watch.user = true; bar(false); } };
  addEventListener('pointerdown', userMove, true); addEventListener('wheel', userMove, { capture: true, passive: true }); addEventListener('keydown', userMove, true);
  // KLEIN: Leiste „Du schaust zu“ nie über Dock-Knöpfen, Lern-Karte, Zoom-Knöpfen: so weit nach oben, bis sie frei steht (390×844: Dock ist höher als 72 px)
  function barPlace() { const b = $('sl-bar'); if (!b || !b.classList.contains('on')) return; b.style.bottom = ''; b.style.left = ''; const H = innerHeight;
    const vis = e => { if (!e.getClientRects().length) return false; const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05; };
    const R = [...document.querySelectorAll('#dock, #klern, #zoom button, #bounty, #place, #tbar, #nx-ban')].filter(vis).map(e => e.getBoundingClientRect()).filter(q => q.width > 4 && q.height > 4 && q.bottom > H * 0.45);
    for (let k = 0; k < 6; k++) { const r = b.getBoundingClientRect(), hit = R.filter(q => r.left < q.right + 4 && q.left < r.right + 4 && r.top < q.bottom + 4 && q.top < r.bottom + 4); if (!hit.length) break;
      { const l = Math.min(...hit.map(q => q.left)); if (!k && l - 8 - r.width >= 8) { b.style.left = Math.round(l - 8 - r.width / 2) + 'px'; continue; } }   // Querformat: erst links neben das Dock rücken
      const top = Math.min(...hit.map(q => q.top)); if (top - 8 - r.height < H * 0.3) break; b.style.bottom = Math.round(H - top + 8) + 'px'; } }
  function bar(on) {
    let b = $('sl-bar'); if (!b) { b = document.createElement('div'); b.id = 'sl-bar'; b.innerHTML = '<span></span><button type="button"></button>'; document.body.appendChild(b); b.querySelector('button').onclick = e => { e.stopPropagation(); unwatch(true); }; b.addEventListener('pointerdown', e => e.stopPropagation()); }
    if (on && watch && watch.I) { b.querySelector('span').innerHTML = esc(L2('Du schaust zu: ', 'Watching: ')) + '<b>' + esc(tx(watch.I.def.name)) + '</b>'; b.querySelector('button').textContent = L2('Zurück', 'Back'); }
    b.classList.toggle('on', !!on); if (on) { barPlace(); clearInterval(bar.iv); bar.iv = setInterval(() => { const e = $('sl-bar'); if (!e || !e.classList.contains('on')) return clearInterval(bar.iv); barPlace(); }, 500); }   // KLEIN
    try { if (window.ui) { if (on && watch && watch.I) ui.tempo1 && ui.tempo1('sl'); else if (!on) ui.tempoZurueck && ui.tempoZurueck('sl'); } } catch (e) { /* egal */ }   // TEMPO1: Zuschauen = 1×, Ende/Zurück = altes Tempo
  }

  // ---------- Zeichnen (eigene Ebene über dem Spiel) ----------
  let cv = null, cx = null, K = 1;
  const css = `#sl-cv{position:fixed;left:0;top:0;image-rendering:pixelated;image-rendering:crisp-edges;pointer-events:none}
#sl-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 72px);z-index:40;display:none;align-items:center;gap:10px;max-width:min(94vw,460px);padding:4px 6px 4px 12px;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:3px solid var(--wood,#8a5228);border-radius:10px;box-shadow:0 0 0 2px var(--woodD,#5a3010),0 4px 0 rgba(45,22,6,.4);color:var(--ink2,#3b2414);font-family:Px,monospace;font-size:15px}
#sl-bar.on{display:flex}#sl-bar span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#sl-bar button{flex:none;min-height:36px;padding:2px 12px;font-size:15px}
body.kregie #sl-bar,body.mo-foto #sl-bar,body.ksheet #sl-bar{display:none!important}
body.sl-urgent #kpost{border-color:#f08a2a!important;box-shadow:0 0 0 2px #f08a2a,0 0 8px #f08a2a!important}
@media (max-height:430px){#sl-bar{bottom:calc(env(safe-area-inset-bottom) + 66px)}}`;
  function ensureCv() {
    if (!$('sl-css')) { const st = document.createElement('style'); st.id = 'sl-css'; st.textContent = css; document.head.appendChild(st); }
    if (cv && cv.isConnected) return true; const game = $('game'); if (!game) return false;
    cv = document.createElement('canvas'); cv.id = 'sl-cv'; const ref = $('mo-cv') || game; ref.insertAdjacentElement('afterend', cv); cx = cv.getContext('2d'); return true;
  }
  function lightRGB() { const dl = SIM.dayLight(), d = dl.dark, w = Math.max(dl.dusk, dl.dawn) * (1 - d * 0.6), L = 1 - d * 0.66; return [clamp(L * (1 + 0.1 * w), 0, 1.2), clamp(L * (1 - 0.04 * w), 0, 1.2), clamp(L * (1 - 0.14 * w) + d * 0.12, 0, 1.2)].map(v => Math.round(v * 16) / 16); }
  const TC = new Map(); let tcKey = '';
  function colFn(lt) {
    const k = lt.join(','); if (k !== tcKey) { TC.clear(); tcKey = k; }
    return hex => { let c = TC.get(hex); if (c) return c; const n = parseInt(hex.slice(1, 7), 16); c = 'rgb(' + Math.min(255, Math.round(((n >> 16) & 255) * lt[0])) + ',' + Math.min(255, Math.round(((n >> 8) & 255) * lt[1])) + ',' + Math.min(255, Math.round((n & 255) * lt[2])) + ')'; TC.set(hex, c); return c; };
  }
  // Verdeckung über die Höhenkarte des Spielbilds (render.js, dieselbe wie für die Sonnen-Schatten): vom Punkt aus Richtung Kamera
  // (Welt +t, +t, Höhe +t) – ragt dort ein Haus oder Baum höher, ist der Punkt verdeckt. Genau statt geschätzt.
  let HMr = null, occT = 0;
  function buildOccl() { try { const D = G.view._dbg && G.view._dbg(); HMr = D && D.HM ? { HM: D.HM, W: D.HMW, H: D.HM.length / D.HMW } : null; } catch (e) { HMr = null; } }
  const HC = new Map(); let hcT = 0;
  function hidden(wx, wy, z) {
    if (!HMr) return false; z = z || 0; const key = ((wx * 2) | 0) + ',' + ((wy * 2) | 0) + ',' + (z | 0); let v = HC.get(key); if (v !== undefined) return v; v = hiddenRay(wx, wy, z); HC.set(key, v); return v;
  }
  function hiddenRay(wx, wy, z) {
    const { HM, W, H: HH } = HMr;
    for (let t = 2; t < 140; t += 2) { const cx = ((wx + t) * 0.5) | 0, cy = ((wy + t) * 0.5) | 0; if (cx >= W || cy >= HH) break; if (HM[cy * W + cx] > z + t + 1.5) return true; }
    return false;
  }
  let symHits = [];
  function draw() {
    const V = G.view, game = $('game'); if (!V || !game) return; const VW = V.VW, VH = V.VH, ovr = Math.abs(game.width - VW) > 1 || Math.abs(game.height - VH) > 1 || !!(window.VIEW && VIEW.fern);
    if (ovr || document.body.classList.contains('kregie')) { if (cv.style.display !== 'none') cv.style.display = 'none'; symHits = []; return; } if (cv.style.display === 'none') cv.style.display = '';
    const nah = $('nah'); K = nah && nah.style.display !== 'none' && nah.width >= VW * 1.9 ? 2 : 1;
    if (cv.width !== VW * K || cv.height !== VH * K) { cv.width = VW * K; cv.height = VH * K; } if (cv.style.width !== game.style.width) cv.style.width = game.style.width; if (cv.style.height !== game.style.height) cv.style.height = game.style.height;
    const x = cx; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.imageSmoothingEnabled = false; x.globalAlpha = 1;
    symHits = []; if (!RUN.length) return;
    occT -= 1; if (occT <= 0 || !HMr) { occT = 120; buildOccl(); } if (++hcT > 20 || HC.size > 400) { hcT = 0; HC.clear(); }
    const cam = V.cam, ox = cv._cx = Math.floor(cam.x), oy = cv._cy = Math.floor(cam.y) /* 61-KAMERA */, ts = V.toScreen, u = unit(), s = u * K, lt = lightRGB(), g = { x, col: colFn(lt), a: 1 }, dark = SIM.dayLight().dark;
    if (window.VIEW && VIEW.versatz) VIEW.versatz(cv);   /* 61-KAMERA */
    const scr = (wx, wy, wz) => { const [a, b] = ts(wx, wy, wz || 0); return [(a - ox) * K, (b - oy) * K]; };
    const vis = (X, Y, m) => X > -m && Y > -m && X < cv.width + m && Y < cv.height + m;
    const list = []; SL2MOD = [];   // STADTLEBEN2 S2
    for (const I of RUN) {
      if (!inView(I.anchor[0], I.anchor[1], -40) && !I.done && (I.col === 'orange' || I.col === 'rot') && !busy()) arrow(I, scr, g);   // Darsteller können verteilt sein: jedes Teil prüft selbst, ob es im Bild ist
      const fa = I.done ? Math.max(0, 1 - I.end / 1.4) : 1;
      for (const [k, pr] of I.props) {
        if (pr.fig) continue;   // STADTLEBEN2 S3: steckt im Figuren-Bild
        if (pr.art === 'ribbon') { const a = posOf(I, pr.o.a), b = posOf(I, pr.o.b); if (!a || !b || hidden(a[0], a[1], 4 * u) || hidden(b[0], b[1], 4 * u)) continue; list.push({ dep: (a[0] + a[1] + b[0] + b[1]) / 2 + 1, f: () => { const [X0, Y0] = scr(a[0], a[1], 6 * u), [X1, Y1] = scr(b[0], b[1], 6 * u); g.x.globalAlpha = pr.a * fa; SLART.ribbon(g, X0, Y0, X1, Y1, s, pr.o.cut); } }); continue; }
        let q = posOf(I, pr.at); if (!q) continue; if (pr.mv) { const t = Math.min(1, pr.mv.t / pr.mv.d), e = ease(t); q = [pr.mv.from[0] + (pr.mv.to[0] - pr.mv.from[0]) * e, pr.mv.from[1] + (pr.mv.to[1] - pr.mv.from[1]) * e, (pr.mv.z0 + (pr.mv.z1 - pr.mv.z0) * e) * u]; }
        const held = typeof pr.at === 'string' && pr.at[0] === '@', who = held ? roleP(I, pr.at.slice(1)) : null; if (held && (!who || who.st === 'in' || who.st === 'away' || hidden(who.x, who.y - 3, 6 * u + (who.z || 0)))) continue;
        const cw = who && CTRL.get(who), fw = pr.o.fwd && cw && cw.mv ? cw.mv : null, dd = who ? (who._dir != null ? who._dir : who.dir || 0) : 0, hf = 1;
        const wx = q[0] + (pr.o.dx || 0) * u * (held && (dd === 1 || dd === 3) ? -1 : 1) + (fw ? fw[0] * pr.o.fwd * u : 0), wy = q[1] + (pr.o.dy || 0) * u + (fw ? fw[1] * pr.o.fwd * u : 0), wz = (q[2] || 0) + (pr.o.z || 0) * u;
        if (!held && !pr.o.top && hidden(wx, wy, 4 * u)) continue;
        let flip = !!pr.o.flip; if (held && (pr.o.hold || pr.o.fwd)) flip = fw ? fw[0] - fw[1] < 0 : (dd === 1 || dd === 3);
        if (window.SLART2 && SLART2.has(pr.art)) { if (pr.a * fa > 0.05) SL2MOD.push({ art: pr.art, o: Object.assign({ t: pr.t, run: pr.mv && pr.mv.t < pr.mv.d ? 1 : 0, lights: pr.o.veh && dark > 0.45 ? 1 : 0 }, pr.o), wx, wy, wz, a: pr.a * fa }); continue; }   // STADTLEBEN2 S2: 3D-Modell (render.js)
        if (pr.art === 'glow') { list.push({ dep: 1e9, f: () => { const [X, Y] = scr(wx, wy, pr.o.h || 18); const fl = pr.o.flick ? (Math.sin(I.t * 13) * Math.sin(I.t * 3.7 + 1) > -0.25 ? 1 : 0.18) : 1; SLART.glow(x, X, Y, 26 * K, pr.o.rgb || '255,214,140', (pr.o.k || 0.55) * fl * pr.a * fa * (0.4 + dark * 0.6)); } }); continue; }
        list.push({ dep: wx + wy + (held ? 0.5 : 0) + (pr.o.dep || 0), f: () => { const [X, Y] = scr(wx, wy, wz); if (!vis(X, Y, 60 * K)) return; g.x.globalAlpha = pr.a * fa; SLART.draw(g, pr.art, X, Y, s * hf, Object.assign({ t: pr.t }, pr.o, { flip })); } });
      }
      for (const r in I.stat) { const st = I.stat[r]; if (st.a <= 0) continue; list.push({ dep: st.x + st.y - 3 + 0.25, f: () => drawStat(I, st, scr, g, lt, fa) }); }
      for (const f of I.fx) list.push({ dep: 1e8, f: () => { const [X, Y] = scr(f.w[0], f.w[1], f.dz * u + (f.w[2] || 0)); if (!vis(X, Y, 80 * K) && f.k !== 'steps') return; const o = Object.assign({}, f, { x: X, y: Y }); if (f.to) { const [X2, Y2] = scr(f.to[0], f.to[1], f.tz * u + (f.to[2] || 0)); o.tx = X2; o.ty = Y2; } if (f.k === 'steps') { drawSteps(I, f, scr, s); return; } g.x.globalAlpha = fa; SLART.fx(g, o, K * Math.max(1, Math.round(u)) * 0.6); } });
      for (const b of I.pbub) list.push({ dep: 1e9 + 1, f: () => drawPbub(I, b, scr) });
      // schwebendes Symbol
      if (I.sym && !I.done || (I.sym && I.done && I.end < 1)) { const lv = window.NEWS ? NEWS.level : 'normal'; if (lv !== 'ruhig' || I.col === 'orange' || I.col === 'rot') list.push({ dep: 2e9, f: () => drawSym(I, scr) }); }
    }
    list.sort((a, b) => a.dep - b.dep); for (const it of list) { try { it.f(); } catch (e) { if (errN++ < 5) console.warn('STADTLEBEN draw', e); } } x.globalAlpha = 1;
  }
  function drawStat(I, st, scr, g, lt, fa) {
    const fr = Math.floor(st.anim) & 3, hd = K === 2 && !!SLART.statistPre, im = SLART.statist(st.look, st.moving ? 'walk' : 'idle', st.dir & 3, st.moving ? fr : 0, hd); if (!im) return;   // 31-HDFIG: in der Nahansicht feine Fassung
    if (hd) try { SLART.statistPre(st.look, st.dir & 3); } catch (e) { /* egal */ }
    const [X, Y] = scr(st.x, st.y - 3, st.z); const img = tintImg(im.img, lt); g.x.globalAlpha = st.a * fa; const q = im.hd ? 1 : K;
    g.x.drawImage(img, Math.round(X - im.ax * q), Math.round(Y - im.ay * q), im.img.width * q, im.img.height * q);
    if (st.hat) SLART.draw(g, st.hat, X, Math.round(Y - measure() * K), unit() * K, { t: I.t });
    g.x.globalAlpha = 1;
  }
  const TI = new Map(); let tiKey = '';
  function tintImg(c, lt) { const k = lt.join(','); if (k !== tiKey) { TI.clear(); tiKey = k; } let o = TI.get(c); if (o) return o; o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const x = o.getContext('2d'); x.drawImage(c, 0, 0); const im = x.getImageData(0, 0, o.width, o.height), d = im.data; for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; d[i] = Math.min(255, d[i] * lt[0]); d[i + 1] = Math.min(255, d[i + 1] * lt[1]); d[i + 2] = Math.min(255, d[i + 2] * lt[2]); } x.putImageData(im, 0, 0); if (TI.size > 80) TI.clear(); TI.set(c, o); return o; }
  function drawSteps(I, f, scr, s) {
    const P = I.B.sp && I.B.sp.path; if (!P || !P.length) return; const n = P.length, shown = Math.min(n, Math.floor(f.age / f.dur * n * 1.6) + 1);
    for (let i = 0; i < shown; i++) { const ag = f.age - i * f.dur / (n * 1.6), a = clamp(1 - ag / (f.dur * 0.75), 0, 1) * 0.95; if (a <= 0) continue; const [X, Y] = scr(P[i][0], P[i][1], 0); SLART.glow(cx, X, Y, 7 * K, '170,210,255', a * 0.4); SLART.footprint(cx, X, Y, Math.max(1, s), a, i % 2 === 0); }
  }
  function drawPbub(I, b, scr) {
    const p = roleP(I, b.r); if (!p || p.st === 'in' || hidden(p.x, p.y - 3, measure())) return; const [X, Y] = scr(p.x, p.y - 3, (p.z || 0) + measure() + 4), im = b.bub && window.BUBBLES ? BUBBLES[b.k] : SLART.symbol(b.k, 'gelb');
    if (!im) return; const a = Math.min(1, b.t * 4, (b.life - b.t) * 3); if (window.ZSBLASE) { ZSBLASE.push(im, p.x, p.y - 3, (p.z || 0) + measure() + 4, a, Math.sin(Math.min(1, b.t * 3) * Math.PI) * 2 - 3); return; }   // ZOOMSCHARF: Blase auf der Blasen-Leinwand (gedeckelte Größe, scharf)
    cx.globalAlpha = a; cx.drawImage(im, Math.round(X - im.width * K / 2), Math.round(Y - im.height * K - Math.sin(Math.min(1, b.t * 3) * Math.PI) * 2 * K), im.width * K, im.height * K); cx.globalAlpha = 1;
  }
  function drawSym(I, scr) {
    const m = mainPos(I), p = roleP(I, I.def.main || 'a'), base = I.B.symAt || (p && p.st !== 'in' ? [p.x, p.y - 3] : I.anchor);
    const [X, Y0] = scr(base[0], base[1], measure() * 1.25 + 10), im = SLART.symbol(I.def.ic, I.col), sc = K * clamp(Math.round(2.6 / G.view.SCALE * 2) / 2, 1, 2.5);
    const bob = I.t < 3 ? Math.round(Math.sin(I.t * 6) * 2 * K) : 0, a = I.done ? Math.max(0, 1 - I.end) : Math.min(1, I.t * 2);
    const w = im.width * sc, h = im.height * sc, X0 = Math.round(X - w / 2), Y = Math.round(Y0 - h + bob);
    cx.globalAlpha = a; cx.drawImage(im, X0, Y, w, h); cx.globalAlpha = 1;
    const r = cv.getBoundingClientRect(), kx = r.width / cv.width, ky = r.height / cv.height; symHits.push({ sid: I.sid, x: r.left + (X0 + w / 2) * kx, y: r.top + (Y + h / 2) * ky, r: Math.max(22, w * kx * 0.7) }); void m;
  }
  function arrow(I, scr, g) {
    const [X, Y] = scr(I.anchor[0], I.anchor[1], 0), W = cv.width, Hh = cv.height, cxm = W / 2, cym = Hh / 2, dx = X - cxm, dy = Y - cym, k = Math.min((W / 2 - 14 * K) / Math.abs(dx || 1e-6), (Hh / 2 - 14 * K) / Math.abs(dy || 1e-6));
    const ax = cxm + dx * k, ay = cym + dy * k, an = Math.atan2(dy, dx), col = I.col === 'rot' ? '#e04a32' : '#f08a2a', x = g.x;
    x.save(); x.translate(Math.round(ax), Math.round(ay)); x.rotate(an); x.fillStyle = '#2a2430'; x.beginPath(); x.moveTo(7 * K, 0); x.lineTo(-5 * K, -6 * K); x.lineTo(-5 * K, 6 * K); x.closePath(); x.fill(); x.fillStyle = col; x.beginPath(); x.moveTo(5 * K, 0); x.lineTo(-3 * K, -4 * K); x.lineTo(-3 * K, 4 * K); x.closePath(); x.fill(); x.restore();
  }
  // Tipp auf ein Symbol = Zuschauen (ohne dass darunter etwas ausgewählt wird)
  let downSym = null;
  addEventListener('pointerdown', e => { downSym = null; if (!symHits.length || busy()) return; for (const h of symHits) if (Math.hypot(e.clientX - h.x, e.clientY - h.y) < h.r) { downSym = { sid: h.sid, x: e.clientX, y: e.clientY }; e.stopPropagation(); e.preventDefault(); return; } }, true);
  addEventListener('pointerup', e => { if (!downSym) return; const d = downSym; downSym = null; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14) { e.stopPropagation(); watchStart(d.sid); } }, true);

  // ---------- Ton (nur im Bild, leiser bei weitem Blick) ----------
  function sfx(name, at, gain) { try { if (!window.SND || busy() || !at || !inView(at[0], at[1], 0)) return; const z = G.view.SCALE; SND.play(name, (gain || 0.7) * clamp(0.3 + z * 0.14, 0.3, 1)); } catch (e) { /* egal */ } }
  const busy = () => { try { return !!(window.ui && ui.open) || !!G.ghost || !!G.tool || !!(window.STORY && STORY.showing) || !!(window.REGIE && REGIE.busy) || !!$('sfb-panel') || document.body.classList.contains('mo-foto') || !!(window.LERN && LERN.current); } catch (e) { return true; } };

  // ---------- Schnittstelle für den Katalog ----------
  const HAPI = {
    pref: 'any', force: false, T, spot, front, inView, blds, homeOf, byId, free, age, rnd: R, pick, clamp, tileOk, okW, L: (de, e) => ({ de, en: e }),
    get hour() { return hour(); }, get day() { return G.S.day; }, get season() { return SIM.season(); }, get cal() { return SIM.calendar ? SIM.calendar() : null; },
    get rain() { return (S().rainT || 0) > 0; }, get snow() { return (S().snow || 0) >= 0.3; },   /* 28-WINTER: liegt Schnee */ get dark() { return SIM.dayLight().dark; }, get people() { return S().people; }, get sl() { return SL(); }, get pop() { return pop(); },
    name: p => p ? PE.name(p) : '', first: p => p ? p.first : '', pname,
    // freie Leute in der Nähe eines Punkts (nach Abstand), f = Filter
    near(at, r, f, n, I) { const out = []; for (const p of S().people) { if (!free(p) || (f && !f(p))) continue; if (I && Object.values(I.roles).includes(p)) continue; const d = near(p, at[0], at[1]); if (d <= r) out.push([d, p]); } out.sort((a, b) => a[0] - b[0]); return out.slice(0, n || 6).map(x => x[1]); },
    // aus Kandidaten (mit .at) einen wählen: Publikum-Regel (im Bild bevorzugt)
    choose(list) { if (!list.length) return null; if (HAPI.pref === 'view') { const v = list.filter(c => inView(c.at[0], c.at[1], 12)); if (v.length) return pick(v); if (!HAPI.force) return null; } return pick(list); },
    // Spot prüfen: begehbar? sonst Ersatz in der Nähe
    fix(sp, F) { if (okW(sp[0], sp[1])) return sp; let best = null, bd = 1e9; for (let r = 0.25; r <= 1.5 && !best; r += 0.25) for (let k = 0; k < 12; k++) { const an = k / 12 * Math.PI * 2, q = [sp[0] + Math.cos(an) * r * T, sp[1] + Math.sin(an) * r * T]; if (!okW(q[0], q[1])) continue; const d = Math.hypot(q[0] - F.at[0], q[1] - F.at[1]); if (d < bd) { bd = d; best = q; } } return best || sp; },
    mood(p, d) { if (p) p.mood = clamp((p.mood || 0) + d, -10, 10); }, rel(a, b, d) { if (a && b) { PE.relAdd(a, b, d); PE.relAdd(b, a, d); } }, relief(p, d) { if (p) try { PE.relief(p, d); } catch (e) { /* egal */ } },
    mem(p, k, o) { try { PE.mem(p, k, o); } catch (e) { /* egal */ } }, herz(d) { G.S.herz = clamp((G.S.herz || 0) + d, 0, 100); },
    antrag: (def, B, A) => antrag(def, B, A), path(a, b) { try { return SIM.pathFor(Math.floor(a[0] / T), Math.floor(a[1] / T), Math.floor(b[0] / T), Math.floor(b[1] / T)) || []; } catch (e) { return []; } },
    lookOf: k => LOOKS[k], doorPx(b) { const d = SIM.doorOf(b); return [d[0] * T + 8, d[1] * T + 8]; }, center(b) { const d = SIM.DB(b); return [(b.x + d.w / 2) * T, (b.y + d.h / 2) * T]; },
    workers(b) { return S().people.filter(p => p.job === b.id); }, shouldWork: p => { try { return PE.shouldWork(p); } catch (e) { return false; } },
  };

  // ---------- Takt ----------
  let last = 0, slowT = 0, curS = null, off = false, ms = 0;
  function simDt(dt) {   // aus PEOPLE.move: Spielzeit
    if (!G.S) return; moveCtrl(dt);
    for (let i = RUN.length - 1; i >= 0; i--) { const I = RUN[i]; stepI(I, dt); if (I.done && I.end > 2) RUN.splice(i, 1); }
    simAcc += dt; if (simAcc >= 1) { const d = simAcc; simAcc = 0; weatherWatch(); if (!off) director(d); }
  }
  const oMove = PE.move; PE.move = function (dt) { const r = oMove.apply(this, arguments); try { simDt(dt); } catch (e) { if (errN++ < 8) console.warn('STADTLEBEN', e); } return r; };
  function loop(t) {
    requestAnimationFrame(loop); const rdt = Math.min(0.1, (t - last) / 1000 || 0); last = t;
    if (!window.G || !G.S || !G.view || !window.SIM || !SIM.S || !window.SLART) return;
    if (G.S !== curS) { curS = G.S; for (const p of G.S.people) { const a = p.act; if (a && a.sub === 'sl') a.until = 0; }   // geladener Stand: ausgeliehene Leute sofort frei
      for (const I of RUN) finish(I); RUN.length = 0; CTRL.clear(); watch = null; bar(false); evQ = []; lastRain = null; lastGz = -1; SL(); }
    if (!ensureCv()) return; const t0 = performance.now();
    try { watchFrame(rdt); draw(); } catch (e) { if (errN++ < 8) console.warn('STADTLEBEN draw', e); }
    slowT -= rdt; if (slowT <= 0) { slowT = 1; try { updAnt(); wrapRead(); wrapPerson(); } catch (e) { /* egal */ } }
    ms = ms * 0.95 + (performance.now() - t0) * 0.05;
  }
  function hook() { if (G.on && !hook.done) { hook.done = 1; G.on('event', e => { try { onEvent(e); } catch (er) { /* egal */ } }); } else if (!hook.done) setTimeout(hook, 400); }
  hook(); setTimeout(() => requestAnimationFrame(loop), 0);

  // ---------- Schnittstelle (auch für Tests) ----------
  window.STADTLEBEN = {
    get list() { return RUN.map(I => ({ sid: I.sid, nr: I.nr, g: I.def.g, t: +I.t.toFixed(1), si: I.si, done: I.done, why: I.endWhy || '', roles: Object.keys(I.roles), at: I.anchor, view: inView(I.anchor[0], I.anchor[1]) })); },
    running: sid => RUN.some(I => I.sid === sid && !I.done), aktiv: id => { try { const p = byId(id); const c = p && CTRL.get(p); return !!(c && p.act === c.act && !c.I.done); } catch (e) { return false; } },   // TEMPO1
    watch: watchStart, unwatch: () => unwatch(true), jump, get watching() { return watch ? { sid: watch.sid, user: watch.user, back: !!watch.back } : null; },
    get urgent() { return urgent; }, get symbols() { return symHits.slice(); }, get ms() { return +ms.toFixed(3); }, get off() { return off; }, set off(v) { off = !!v; },
    get ctrl() { return [...CTRL.keys()].map(p => p.id); }, budget, unit, measure,
    // Test: Szene sofort starten (Bedingungen/Abklingzeit übersprungen, Darsteller wie im Spiel gesucht)
    force(nr, seed) { const def = byNr(nr); if (!def) return 0; const B = tryCast(def, seed || null, 'view', true) || tryCast(def, seed || null, 'any', true); if (!B) return 0; const I = start(def, B, 'test'); return I ? I.sid : 0; },
    event: onEvent, decide: (id, opt) => { const rec = SL().ant.find(a => a.id === id); if (rec) decide(rec, opt, false); }, get antraege() { return SL().ant.slice(); }, updAnt,
    modelle(api) { if (!window.SLART2 || !SL2MOD.length) return; const L = SL2MOD; SL2MOD = [];   // STADTLEBEN2 S2: Fahrzeuge, Tiere, Requisiten mit gleichem Licht/Verdeckung wie Lieferwagen
      for (const m of L) { try { if (m.o.shadow) { const sh = SLART2.model(m.art, Object.assign({}, m.o, { sh: 1 })); if (sh) api.lit(sh, Math.round(api.OX + (m.wx - 8) - (m.wy - 8) - sh.ax), Math.round(api.OY + (m.wx - 8 + m.wy - 8) / 2 - sh.ay), 0.3 * m.a, api.cx, api.cy); }
        const sp = SLART2.model(m.art, m.o); if (!sp) continue; const bx = Math.round(api.OX + (m.wx - 8) - (m.wy - 8) - sp.ax), by = Math.round(api.OY + (m.wx - 8 + m.wy - 8) / 2 - sp.ay) - Math.round(m.wz || 0);
        if (m.a < 0.98) api.lit(sp, bx, by, m.a, api.cx, api.cy, undefined, m.wz ? { hub: Math.round(m.wz) } : undefined /* 46-REIHE */); else api.spr(sp, bx, by, api.cx, api.cy, (m.wz || 0) > 40 ? 1e7 : m.wx + m.wy + 6, m.wz ? { hub: Math.round(m.wz) } : undefined /* 46-REIHE */); /* 31-BALLON: hoch in der Luft immer vor den Häusern */ } catch (e) { /* egal */ } } },
    _H: HAPI, _run: RUN, _dbg: { hidden, posOf, inView, buildOccl: () => buildOccl() },
  };
})();
