// MOMENTE: kleine Momente der Stadt – Morgennebel, Glühwürmchen, Regenbogen, Sternschnuppe (antippbar), Enten (Kinder füttern),
// Schneemänner, Foto-Modus mit Postkarten-Rahmen und die wöchentliche „Fogwick Gazette“. Agent MOMENTE.
// Zeichnet auf eine eigene Ebene (#mo-cv) über dem Spiel-Canvas (pointer-events:none), Kamera aus G.view.
// Spielstand: G.S.mom (fehlt bei alten Ständen → wird still angelegt). Keine fremde Datei geändert.
(function () {
  'use strict';
  const A = () => window.MOMART, en = () => window.LANG === 'en', $ = id => document.getElementById(id);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const L2 = (de, enS) => en() ? enS : de;
  const toast = (s, m) => { try { window.ui && ui.toast && ui.toast(s, m); } catch (e) { /* egal */ } };
  const pname = () => { const P = window.player && player(); return P && P.name ? P.name : ''; };
  const nameOf = p => p ? (p.first || '') + (p.last ? ' ' + p.last : '') : '';
  const bName = t => { try { return SIM.nm(t); } catch (e) { return t; } };
  const WATER = 2, GRASS = 0;

  // ---------- Zustand im Spielstand ----------
  function M() {
    const S = window.G && G.S; if (!S) return null;
    const m = S.mom || (S.mom = {});
    if (!m.gz) m.gz = { w: null, n: 0, iss: [], unread: 0 };
    if (!Array.isArray(m.log)) m.log = [];
    if (!m.wk) m.wk = { rain: 0, rb: 0, wish: '', feed: 0, sm: 0, pop0: S.people.length, b0: S.b.length, d0: S.day || 0 };
    if (!Array.isArray(m.sm)) m.sm = [];
    if (m.smDay == null) m.smDay = -1;
    return m;
  }

  // ---------- Ebene über dem Spiel ----------
  let cv = null, cx2 = null, frameCv = null, kfein = 1;
  function ensureCanvas() {
    if (cv && cv.isConnected) return true; const game = $('game'); if (!game) return false;
    cv = document.createElement('canvas'); cv.id = 'mo-cv'; game.insertAdjacentElement('afterend', cv); cx2 = cv.getContext('2d');
    return true;
  }
  const css = `
#mo-cv{position:fixed;left:0;top:0;image-rendering:pixelated;image-rendering:crisp-edges;pointer-events:none}
#mo-frame{position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:3;display:none}
body.mo-foto #mo-frame.on{display:block}
body.mo-foto>*:not(#game):not(#mo-cv):not(#mo-frame):not(#mo-fbar):not(script):not(style){visibility:hidden!important;opacity:0!important;pointer-events:none!important}
#mo-fbar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 10px);z-index:90;width:min(94vw,520px);box-sizing:border-box;display:none;flex-direction:column;gap:6px;padding:8px 10px;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:12px;box-shadow:0 0 0 2px var(--woodD,#5a3010),0 5px 0 rgba(45,22,6,.4);color:var(--ink,#3b2414);font-family:Px,monospace}
body.mo-foto #mo-fbar{display:flex}
#mo-fbar .mo-tr{display:flex;align-items:center;gap:8px}#mo-fbar .mo-tr span{font-size:15px;white-space:nowrap}#mo-fbar .mo-tr b{min-width:46px;text-align:right;font-size:15px}
#mo-fbar input[type=range]{flex:1;min-width:0;accent-color:#c8682a;height:28px}
#mo-fbar .mo-br{display:flex;gap:6px;justify-content:space-between}#mo-fbar .mo-br button{flex:1;min-height:40px;padding:4px 6px;font-size:15px}
@media (max-height:430px){#mo-fbar{flex-direction:row;align-items:center;width:min(96vw,760px);padding:5px 8px}#mo-fbar .mo-tr{flex:1.3}#mo-fbar .mo-br{flex:1}#mo-fbar .mo-br button{min-height:36px}}
#mo-gzb{position:fixed;left:calc(env(safe-area-inset-left) + 12px);top:170px;z-index:6;width:50px;height:50px;min-height:0;padding:0;border-radius:50%;border:3px solid var(--wood,#8a5228);background:var(--pap,#f7e8c4);box-shadow:0 0 0 2px var(--woodD,#5a3010),inset 0 2px 0 var(--papL,#fff6dc),inset 0 -4px 0 var(--papD,#e3c98f),0 4px 0 2px rgba(45,22,6,.45);display:none;align-items:center;justify-content:center;animation:mo-wig 2.6s ease-in-out infinite}
#mo-gzb.on{display:flex}#mo-gzb canvas{width:32px;height:32px;image-rendering:pixelated}
#mo-gzb i{position:absolute;right:-3px;top:-3px;width:14px;height:14px;border-radius:50%;background:#d8402a;border:2px solid #5a1a0c;box-shadow:inset 0 2px 0 #ff8a6a}
@keyframes mo-wig{0%,86%,100%{transform:rotate(0)}90%{transform:rotate(-9deg)}94%{transform:rotate(8deg)}}
#sheet.mo-gz{width:min(96vw,560px)}
.mo-np{background:#f4ecd6;color:#241a10;border:1px solid #b8a27a;box-shadow:inset 0 0 18px rgba(140,100,40,.18);padding:8px 10px 10px;font-family:Px,monospace}
.mo-np .mo-mh{text-align:center;border-bottom:3px double #3a2a18;padding-bottom:3px;margin-bottom:5px}
.mo-np .mo-mh h3{margin:0;font-size:clamp(22px,6.4vw,32px);letter-spacing:1px;line-height:1.05;color:#1a120a;font-weight:700}
.mo-np .mo-mh small{display:block;font-size:13px;color:#5a4630;margin-top:2px}
.mo-np .mo-ln{display:flex;justify-content:space-between;gap:6px;font-size:12px;color:#5a4630;border-bottom:1px solid #3a2a18;padding:1px 0 3px;margin-bottom:6px;flex-wrap:wrap}
.mo-np article{padding:5px 0 6px;border-bottom:1px solid #c8b48c;display:flex;gap:8px;align-items:flex-start}
.mo-np article:last-of-type{border-bottom:0}
.mo-np article canvas{flex:none;width:64px;height:40px;image-rendering:pixelated;border:1px solid #8a7458;background:#efe2c2}
.mo-np article h4{margin:0 0 2px;font-size:17px;line-height:1.12;color:#1a120a}
.mo-np article.lead h4{font-size:20px}
.mo-np article p{margin:0;font-size:14px;line-height:1.22;color:#3a2a18}
.mo-np .mo-ad{margin-top:6px;border:2px dashed #8a7458;padding:4px 6px;text-align:center;font-size:13px;color:#5a2a10;background:#f9f1dc}
.mo-np .mo-wx{margin-top:5px;font-size:12px;color:#5a4630;text-align:center}
.mo-gzt{display:flex;gap:6px;margin:0 0 6px;padding-right:50px}.mo-gzt button{flex:1;min-height:34px;padding:2px 6px;font-size:14px}
.mo-wish{display:flex;gap:10px;align-items:center;margin-top:10px}.mo-wish .mo-wp{flex:none;width:78px;height:78px}.mo-wish>div:last-child{flex:1;min-width:0}.mo-wish .mo-wp canvas{width:72px;height:72px;image-rendering:pixelated;border:3px solid var(--wood,#8a5228);border-radius:8px;background:#26304a}
.mo-wish q{display:block;font-size:19px;line-height:1.2;margin:4px 0 2px;color:#5a2a10}
`;
  function addCss() { if ($('mo-css')) return; const st = document.createElement('style'); st.id = 'mo-css'; st.textContent = css; document.head.appendChild(st); }

  // ---------- Licht: Farbe, mit der Bilder multipliziert werden ----------
  function lightRGB(dl) {
    dl = dl || SIM.dayLight(); const d = dl.dark, w = Math.max(dl.dusk, dl.dawn) * (1 - d * 0.6), L = 1 - d * 0.66;
    const r = clamp(L * (1 + 0.1 * w), 0, 1.2), g = clamp(L * (1 - 0.04 * w), 0, 1.2), b = clamp(L * (1 - 0.14 * w) + d * 0.12, 0, 1.2);
    return [Math.round(r * 16) / 16, Math.round(g * 16) / 16, Math.round(b * 16) / 16];
  }

  // ---------- Verdeckung: steht ein Gebäude oder Baum (auf dem Bild) vor diesem Feld? ----------
  let occl = [];
  function buildOccl() {
    const ts = G.view.toScreen; occl = [];
    for (const b of G.S.b) { let d; try { d = SIM.DB(b); } catch (e) { continue; } if (!d || d.flat || d.land || d.paint || d.paintObj) continue;
      const hgt = 26 + 22 * Math.max(d.w, d.h) + (b.t === 'rathaus' ? 30 : 0), l = ts(b.x * 16, (b.y + d.h) * 16)[0], r = ts((b.x + d.w) * 16, b.y * 16)[0], bot = ts((b.x + d.w) * 16, (b.y + d.h) * 16)[1], top = ts(b.x * 16, b.y * 16)[1] - hgt;
      occl.push({ dep: b.x + b.y + d.w + d.h - 2, l: l - 3, r: r + 3, t: top, bo: bot }); }
    for (const o of SIM.objs || []) { if (!o.block || o.kind === 'rock' || o.kind === 'bush') continue; const [sx, sy] = ts(o.x * 16 + 8, o.y * 16 + 8); occl.push({ dep: o.x + o.y, l: sx - 15, r: sx + 15, t: sy - 52, bo: sy + 6 }); }
  }
  function hidden(tx, ty, h) { const [sx, sy] = G.view.toScreen(tx * 16 + 8, ty * 16 + 8, 0), dep = tx + ty; for (const q of occl) if (q.dep > dep && sx > q.l && sx < q.r && sy - (h || 6) < q.bo && sy > q.t) return true; return false; }

  // ---------- Wasser (Teiche/See) suchen, Ententeiche ----------
  let wKey = '', ponds = [], scanT = 0, curS = null;
  function scan() {
    const MW = SIM.MW, MH = SIM.MH, occ = SIM.occ, seen = new Uint8Array(MW * MH), isW = new Uint8Array(MW * MH), out = [];
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (SIM.ter(x, y) === WATER && SIM.unlocked(x, y)) isW[y * MW + x] = 1;
    buildOccl();
    for (let i = 0; i < MW * MH; i++) {
      if (!isW[i] || seen[i]) continue; const tiles = [], st = [i]; seen[i] = 1;
      while (st.length) { const k = st.pop(), x = k % MW, y = (k / MW) | 0; tiles.push(k); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= MW || Y >= MH) continue; const j = Y * MW + X; if (isW[j] && !seen[j]) { seen[j] = 1; st.push(j); } } }
      const good = tiles.filter(k => !hidden(k % MW, (k / MW) | 0, 8));
      if (tiles.length >= 2 && good.length) out.push({ id: Math.min(...tiles), tiles, good, set: new Set(good) });
    }
    ponds = out; syncDucks();
  }
  const isWaterAt = (wx, wy) => { const MW = SIM.MW, x = Math.floor(wx / 16), y = Math.floor(wy / 16); return x >= 0 && y >= 0 && x < MW && y < SIM.MH && ponds.some(p => p.set.has(y * MW + x)); };
  function tileCenter(k) { const MW = SIM.MW; return [(k % MW) * 16 + 8, ((k / MW) | 0) * 16 + 8]; }

  // ---------- Enten ----------
  let ducks = [];
  function syncDucks() {
    const ids = new Set(ponds.map(p => p.id)); ducks = ducks.filter(d => ids.has(d.pond) && (d.st !== 'swim' || isWaterAt(d.x, d.y)));   // 29-WASSER: Ente auf zugeschüttetem Feld verschwindet
    let total = ducks.length;
    for (const p of ponds) {
      const want = Math.min(4, 1 + Math.floor(p.tiles.length / 4)); let have = ducks.filter(d => d.pond === p.id).length;
      while (have < want && total < 14) { const [x, y] = tileCenter(pick(p.good)); ducks.push({ pond: p.id, x: x + rnd(-3, 3), y: y + rnd(-3, 3), tx: x, ty: y, sex: have % 2 ? 'f' : 'm', right: Math.random() < 0.5, st: 'swim', t: 0, wait: rnd(0, 4), ph: Math.random() * 6, kids: [] }); have++; total++; }
    }
  }
  function newTarget(d) { const p = ponds.find(q => q.id === d.pond); if (!p) return; const [x, y] = tileCenter(pick(p.good)); d.tx = x + rnd(-4, 4); d.ty = y + rnd(-4, 4); }
  function duckTick(gdt, dark, season) {
    for (const d of ducks) {
      d.ph += gdt;
      if (dark > 0.62) { d.st = 'sleep'; continue; } else if (d.st === 'sleep') { d.st = 'swim'; d.wait = rnd(1, 3); }
      if (d.st === 'dive') { d.t -= gdt; if (d.t <= 0) { d.st = 'swim'; d.ring = 1.2; } continue; }
      if (d.ring > 0) d.ring -= gdt;
      if (!d.food && Math.random() < gdt * 0.03) { d.st = 'dive'; d.t = rnd(1.4, 2.2); d.ring = 1.2; continue; }
      const tx = d.food ? d.food[0] : d.tx, ty = d.food ? d.food[1] : d.ty, dx = tx - d.x, dy = ty - d.y, dist = Math.hypot(dx, dy);
      if (d.wait > 0 && !d.food) { d.wait -= gdt; }
      else if (dist < 1.5) { if (d.food) { d.food = null; d.peck = 0.6; } else { d.wait = rnd(2, 7); newTarget(d); } }
      else { const sp = (d.food ? 10 : 5) * gdt, nx = d.x + dx / dist * Math.min(sp, dist), ny = d.y + dy / dist * Math.min(sp, dist); if (isWaterAt(nx, ny)) { d.x = nx; d.y = ny; const sx = dx - dy; if (Math.abs(sx) > 0.3) d.right = sx > 0; } else { d.food = null; newTarget(d); } }
      if (d.peck > 0) d.peck -= gdt;
    }
    // Frühling: das erste Weibchen je Teich führt Küken an
    for (const p of ponds) { const mom = ducks.find(d => d.pond === p.id && d.sex === 'f'); if (!mom) continue; if (season === 0 && !mom.kids.length) mom.kids = [0, 1, 2].map(i => ({ x: mom.x - 3 * (i + 1), y: mom.y - 2 * (i + 1) })); if (season !== 0) mom.kids = []; let lead = mom; for (const k of mom.kids) { const dx = lead.x - k.x, dy = lead.y - k.y, dd = Math.hypot(dx, dy); if (dd > 4 || (dd > 0.01 && dd < 2.5)) { const q = dd > 4 ? dd - 4 : (dd - 2.5) * 0.2; k.x += dx / dd * q; k.y += dy / dd * q; if (dd > 4) k.right = (dx - dy) > 0; } lead = k; } }
  }

  // ---------- Kinder füttern Enten ----------
  let feeds = [], crumbs = [], feedCheck = 0;
  function feedTick(gdt, hour, rain) {
    const m = M(); feedCheck -= gdt;
    if (feedCheck <= 0 && ponds.length && !(window.BOOTE && BOOTE.eisQ > 0.35) /* 31-BUG: kein Füttern auf dem Eis */ && hour > 8 && hour < 18.5 && !rain && feeds.length < 2) {
      feedCheck = 2; const now = SIM.clockT;
      for (const p of G.S.people) {
        if (!(p.age < 14) || p.st === 'in' || p.st === 'away' || (p._moFeed && now - p._moFeed < 240)) continue;
        let best = null, bd = 44; for (const pd of ponds) { if (!ducks.some(d => d.pond === pd.id)) continue; for (const k of pd.good) { const [x, y] = tileCenter(k), dd = Math.hypot(x - p.x, y - p.y); if (dd < bd) { bd = dd; best = [x, y, pd.id]; } } }
        if (!best || Math.random() > 0.5) continue;
        p._moFeed = now; feeds.push({ p, wx: best[0], wy: best[1], pond: best[2], t: 0, dur: 9, nx: 0 });
        try { SIM.bubble(p, 'lachen'); } catch (e) { /* egal */ }
        p.mood = clamp((p.mood || 0) + 0.4, -10, 10); if (m) m.wk.feed++; break;
      }
    }
    for (const f of feeds) {
      f.t += gdt; f.nx -= gdt; const p = f.p, far = Math.hypot(p.x - f.wx, p.y - f.wy) > 60;
      if (f.nx <= 0 && f.t < f.dur && !far && p.st !== 'in') { f.nx = rnd(0.5, 0.9); const tx = f.wx + rnd(-7, 7), ty = f.wy + rnd(-7, 7); crumbs.push({ x0: p.x, y0: p.y, x1: tx, y1: ty, t: 0, dur: 0.7, pond: f.pond, land: 0 });
        const nd = ducks.filter(d => d.pond === f.pond && d.st !== 'sleep').sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty)); if (nd[0] && isWaterAt(tx, ty)) { nd[0].food = [tx, ty]; if (nd[0].st === 'dive') nd[0].st = 'swim'; } if (nd[1] && Math.random() < 0.5 && isWaterAt(tx + 3, ty)) { nd[1].food = [tx + 3, ty]; nd[1].st = 'swim'; } }
    }
    feeds = feeds.filter(f => f.t < f.dur + 1);
    for (const c of crumbs) { c.t += gdt; if (c.t >= c.dur) c.land += gdt; }
    crumbs = crumbs.filter(c => c.land < 1.6);
  }

  // ---------- Schneemänner (Winter; bleiben über Tage, schmelzen im Frühling) ----------
  function freeTile(x, y) { const MW = SIM.MW, MH = SIM.MH, occ = SIM.occ; const ok = (X, Y) => X >= 0 && Y >= 0 && X < MW && Y < MH && occ[Y * MW + X] === 0 && SIM.ter(X, Y) === GRASS; return ok(x, y) && SIM.unlocked(x, y); }
  function snowSpot(m) {
    const S = G.S, kidsAt = new Map(); for (const p of S.people) if (p.age < 14 && p.home) kidsAt.set(p.home, (kidsAt.get(p.home) || 0) + 1);
    const homes = S.b.filter(b => kidsAt.has(b.id)), parks = S.b.filter(b => b.t === 'park'), pool = homes.concat(parks, homes.length + parks.length ? [] : S.b.filter(b => { try { return SIM.DB(b).cap; } catch (e) { return false; } }));
    const taken = (x, y) => m.sm.some(s => Math.abs(s.x - x) + Math.abs(s.y - y) < 3);
    for (const b of pool.sort(() => Math.random() - 0.5)) {
      if (m.sm.some(s => s.b === b.id)) continue; const d = SIM.DB(b), door = SIM.doorOf ? SIM.doorOf(b) : [-9, -9], c = [];
      for (let j = -2; j < d.h + 2; j++) for (let i = -2; i < d.w + 2; i++) if (i < 0 || j < 0 || i >= d.w || j >= d.h) c.push([b.x + i, b.y + j]);
      for (const [x, y] of c.sort(() => Math.random() - 0.5)) { if (Math.abs(x - door[0]) + Math.abs(y - door[1]) < 2 || taken(x, y) || !freeTile(x, y) || hidden(x, y, 22)) continue; return { x, y, b: b.id }; }
    }
    return null;
  }
  function buildSnowman(force) {
    const m = M(), S = G.S; if (!m) return null; buildOccl(); const kids = S.people.filter(p => p.age < 14), cap = kids.length ? Math.min(6, 1 + Math.ceil(kids.length / 2)) : 1;
    if (!force && m.sm.length >= cap) return null; const sp = snowSpot(m); if (!sp) return null;
    const s = { x: sp.x, y: sp.y, b: sp.b, v: Math.floor(Math.random() * 12), d: S.day, melt: 0 }; m.sm.push(s); m.wk.sm++;
    const kid = kids.find(p => p.home === sp.b && p.st !== 'in' && p.st !== 'away') || kids.find(p => p.home === sp.b); if (kid) { try { SIM.bubble(kid, 'lachen'); } catch (e) { /* egal */ } kid.mood = clamp((kid.mood || 0) + 0.6, -10, 10); }
    return s;
  }
  function snowTick(gdt, season) {
    const m = M(), S = G.S; if (!m) return;
    const lies = (S.snow || 0) >= 0.3, thaw = season !== 3 || (S.snow || 0) < 0.12 || (S.thaw && !(S.snowT > 0));   // 28-WINTER: nur bei liegendem Schnee bauen; ohne Schnee / bei Tauwetter schmelzen
    if (season === 3 && lies && m.smDay !== S.day && S.time > 0.33 && S.time < 0.7) { m.smDay = S.day; if (Math.random() < 0.75) buildSnowman(); }
    const MW = SIM.MW, occ = SIM.occ;
    for (const s of m.sm) { if (thaw) s.melt = (s.melt || 0) + gdt / (season !== 3 || (S.snow || 0) < 0.12 ? 160 : 260); else if (s.melt > 0 && s.melt < 0.35 && S.snowT > 0) s.melt = Math.max(0, s.melt - gdt / 200);   /* 28-WINTER: frischer Schnee flickt angetaute */ if (occ && occ[s.y * MW + s.x] !== 0 || SIM.ter(s.x, s.y) !== GRASS) s.melt = 9; }
    if (m.sm.some(s => s.melt >= 1)) m.sm = m.sm.filter(s => s.melt < 1);
  }

  // ---------- Morgennebel (5–8 Uhr), Glühwürmchen (Sommerabende) ----------
  let puffs = [], flies = [];
  function groundOf(bx, by) { const V = G.view, a = bx - V.OX, b2 = 2 * (by - V.OY); return [(a + b2) / 2, (b2 - a) / 2]; }
  function okGround(wx, wy, allowTree) { const MW = SIM.MW, x = Math.floor(wx / 16), y = Math.floor(wy / 16); if (x < 0 || y < 0 || x >= MW || y >= SIM.MH || !SIM.unlocked(x, y)) return 0; const t = SIM.ter(x, y), o = SIM.occ[y * MW + x]; if (o > 0 || (o < 0 && !allowTree)) return 0; return t === WATER ? 2 : t === GRASS ? 1 : 0; }
  function fogK(hour) { if (hour < 4.6 || hour > 8.2) return [0, 0]; const inK = clamp((hour - 4.6) / 0.6, 0, 1), lift = clamp((hour - 6.2) / 1.9, 0, 1); return [inK * (1 - lift * lift), lift]; }
  function fogTick(rdt, gdt, hour, cam, VW, VH, season, rain) {
    const [k] = fogK(hour), want = k > 0.02 && !rain ? Math.round(Math.min(30, VW * VH / 3000) * (season === 2 ? 1.25 : season === 1 ? 0.8 : 1)) : 0;
    for (let n = 0; puffs.length < want && n < 6; n++) { const bx = cam.x + rnd(-30, VW + 30), by = cam.y + rnd(-10, VH + 20), [wx, wy] = groundOf(bx, by), g = okGround(wx, wy, true); if (!g) continue; puffs.push({ x: wx, y: wy, n: Math.floor(Math.random() * 4), a: 0, ph: Math.random() * 6, v: rnd(1.5, 3.5) }); }
    for (const p of puffs) { p.x += p.v * gdt; p.y -= p.v * 0.4 * gdt; p.a = Math.min(1, p.a + rdt / 3); const [sx, sy] = G.view.toScreen(p.x, p.y, 0); p.off = sx - cam.x < -90 || sx - cam.x > VW + 90 || sy - cam.y < -60 || sy - cam.y > VH + 60; }
    if (!want) { for (const p of puffs) p.a -= rdt; puffs = puffs.filter(p => p.a > 0 && !p.off); } else { puffs = puffs.filter(p => !p.off); if (puffs.length > want + 3) puffs.length = want + 3; }
  }
  function fliesTick(rdt, hour, cam, VW, VH, season, rain) {
    const ev = season === 1 && !rain && (G.S.wet || 0) < 0.5 ? clamp((hour - 19.6) / 0.8, 0, 1) * clamp((24.2 - hour) / 0.6, 0, 1) + (hour < 1.2 ? clamp((1.2 - hour) / 0.8, 0, 1) : 0) : 0;
    const want = Math.round(Math.min(34, VW * VH / 2600) * ev);
    for (let n = 0; flies.length < want && n < 8; n++) { const bx = cam.x + rnd(0, VW), by = cam.y + rnd(0, VH), [wx, wy] = groundOf(bx, by); if (!okGround(wx, wy, true)) continue; flies.push({ x: wx, y: wy, z: rnd(3, 13), vx: 0, vy: 0, vz: 0, t: 0, life: rnd(6, 11), ph: Math.random() * 6 }); }
    for (const f of flies) { f.t += rdt; f.vx += rnd(-1, 1) * 26 * rdt; f.vy += rnd(-1, 1) * 26 * rdt; f.vz += rnd(-1, 1) * 14 * rdt; f.vx *= 0.97; f.vy *= 0.97; f.vz *= 0.95; f.x += f.vx * rdt; f.y += f.vy * rdt; f.z = clamp(f.z + f.vz * rdt, 2, 16); }
    if (!want) for (const f of flies) f.life = Math.min(f.life, f.t + 1.5);
    flies = flies.filter(f => f.t < f.life); if (flies.length > want + 6) flies.length = want + 6;
  }

  // ---------- Regenbogen nach Regen ----------
  let rb = null, wasRain = false, rbImg = null;
  function makeRainbow(R) {
    const W = Math.ceil(R * 2 + 8), H = Math.ceil(R + 6), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const cols = ['#ff4a4a', '#ff9a3a', '#ffe24a', '#5ad05a', '#4aa8ff', '#5a5ae0', '#a05ae0'], bw = Math.max(2, R / 34);
    for (let k = 0; k < 7; k++) { const r = R - k * bw; for (let a = 0; a < 90; a++) { const t0 = Math.PI + a / 90 * Math.PI, t1 = Math.PI + (a + 1.2) / 90 * Math.PI, e = Math.sin(a / 90 * Math.PI); x.globalAlpha = Math.pow(e, 0.8) * 0.9; x.strokeStyle = cols[k]; x.lineWidth = bw + 0.6; x.beginPath(); x.arc(W / 2, H - 2, r, t0, t1); x.stroke(); } }
    return c;
  }
  function rainbowStart(force) {
    const V = G.view, cam = V.cam, VW = V.VW, VH = V.VH, R = Math.max(VW, VH) * 0.62;
    rb = { t: 0, dur: rnd(30, 60), bx: cam.x + VW * 0.5, by: cam.y + VH * 0.88, R }; rbImg = makeRainbow(R); const m = M(); if (m) m.wk.rb++; return rb;
  }

  // ---------- Sternschnuppe (klare Nacht, antippbar) ----------
  let star = null, starCool = 20;
  function starStart() {
    const V = G.view, cam = V.cam, VW = V.VW, VH = V.VH, dir = Math.random() < 0.5 ? -1 : 1, L = Math.min(VW, VH) * rnd(0.35, 0.5);
    const x0 = cam.x + VW * (dir > 0 ? rnd(0.12, 0.45) : rnd(0.55, 0.88)), y0 = cam.y + VH * rnd(0.12, 0.32), ang = rnd(0.32, 0.55);
    star = { x0, y0, dx: Math.cos(ang) * dir, dy: Math.sin(ang), L, t: 0, fly: 1.15, life: 6.5, done: 0 }; return star;
  }
  function starHit(clientX, clientY) {
    if (!star || star.done || star.t > star.life - 0.3) return false; const V = G.view, k = V.SCALE, bx = clientX / k + V.cam.x, by = clientY / k + V.cam.y;
    const head = Math.min(1, star.t / star.fly) * star.L, px = bx - star.x0, py = by - star.y0, along = clamp(px * star.dx + py * star.dy, -6, head + 6), qx = star.x0 + star.dx * along, qy = star.y0 + star.dy * along;
    return Math.hypot(bx - qx, by - qy) * k < 46;
  }

  // ---------- Wunsch-Karte ----------
  const WISH = {
    kid: [['einen Hund, der Fahrrad fahren kann', 'a dog that can ride a bike'], ['dass morgen schulfrei ist', 'no school tomorrow'], ['einen Videorekorder ganz für sich allein', 'a VCR all of their own'], ['dass es im Sommer schneit', 'snow in the middle of summer'], ['eine Ente als besten Freund', 'a duck as a best friend'], ['ein Baumhaus mit Klingel', 'a tree house with a doorbell']],
    adult: [['eine ganze Woche Ausschlafen', 'a whole week of sleeping in'], ['dass sich der Nebel ganz hebt', 'the fog to lift for good'], ['einen eigenen kleinen Laden', 'a little shop of their own'], ['eine Kassette mit allen Lieblingsliedern', 'a mixtape with every favourite song'], ['dass die Nachbarn öfter winken', 'neighbours who wave more often'], ['ein Auto mit Schiebedach', 'a car with a sunroof'], ['jemanden zum Tanzen am Stadtfest', 'someone to dance with at the town fair']],
    old: [['dass die Enkel öfter anrufen', 'more phone calls from the grandkids'], ['noch einmal einen Walzer wie damals', 'one more waltz like back then'], ['dass Fogwick so lebendig wird wie früher', 'Fogwick as lively as in the old days'], ['einen Garten voller Rosen', 'a garden full of roses']],
  };
  function wishCard() {
    const S = G.S, pool = S.people.filter(p => p.st !== 'away'); if (!pool.length || !window.ui || !ui._sheet) return false;
    const out = pool.filter(p => p.st !== 'in'), p = pick(out.length && Math.random() < 0.6 ? out : pool), grp = p.age < 14 ? 'kid' : p.age >= 65 ? 'old' : 'adult', w = pick(WISH[grp]), wish = L2(w[0], w[1]);
    p.mood = clamp((p.mood || 0) + 1.2, -10, 10); try { SIM.bubble(p, 'herz', true); } catch (e) { /* egal */ }
    const m = M(); if (m) m.wk.wish = nameOf(p); const nm = pname();
    const html = '<h2>' + esc(L2('Eine Sternschnuppe!', 'A shooting star!')) + '</h2><div class="body"><div class="mo-wish"><div class="mo-wp"></div><div><p class="mut sm">' + esc(L2(p.first + ' hat sie auch gesehen und sich schnell etwas gewünscht:', p.first + ' saw it too and quickly made a wish:')) + '</p><q>' + esc(L2(nameOf(p) + ' wünscht sich' + (/^dass /.test(wish) ? ', ' : ' ') + wish + ' …', nameOf(p) + ' wishes for ' + wish + ' …')) + '</q></div></div><p class="mut sm">' + esc(nm ? L2('Psst, ' + nm + ': Hier darf man Wünsche verraten. ' + p.first + ' strahlt jetzt ein bisschen mehr.', 'Psst, ' + nm + ': around here, telling a wish is allowed. ' + p.first + ' is beaming a little more now.') : L2(p.first + ' strahlt jetzt ein bisschen mehr.', p.first + ' is beaming a little more now.')) + '</p><div class="row"><button class="pri" id="mo-wok">' + esc(L2('Möge es wahr werden', 'May it come true')) + '</button></div></div>';
    const sh = ui._sheet('mowish', html, null, 'kfit'); try { const por = window.PEOPLEART && PEOPLEART.portrait(p.look, 'happy', 48, { age: p.age, sex: p.sex }); if (por) { const c = document.createElement('canvas'); c.width = por.width; c.height = por.height; c.getContext('2d').drawImage(por, 0, 0); sh.querySelector('.mo-wp').appendChild(c); } } catch (e) { /* egal */ }
    const ok = $('mo-wok'); if (ok) ok.onclick = () => ui.close(); try { window.SND && SND.play('blase'); } catch (e) { /* egal */ }
    return true;
  }
  const busy = () => { try { return !!(window.ui && ui.open) || !!G.ghost || !!G.tool || !!(window.STORY && STORY.showing) || !!(G.dialogOpen || SIM.dialogOpen) || !!(window.REGIE && REGIE.busy) || foto.on || document.body.classList.contains('ksheet'); } catch (e) { return true; } };
  window.addEventListener('pointerdown', e => {
    if (!star || foto.on || !window.G || !G.S || busy()) return;
    if (starHit(e.clientX, e.clientY)) { e.stopPropagation(); e.preventDefault(); star.done = 1; star.life = Math.min(star.life, star.t + 1); wishCard(); }
  }, true);

  // ---------- Fogwick Gazette ----------
  const GZ = {
    built: [['Neu in Fogwick: {b} eröffnet – halb Fogwick steht Schlange', 'Die Nachbarn brachten Kuchen mit. Braucht man so viel Kuchen? Fogwick sagt: ja.', 'New in Fogwick: the {b} opens – half the town queues up', 'Neighbours brought cake. Does anyone need that much cake? Fogwick says: yes.'],
      ['Frischer Mörtel, frische Hoffnung: {b} steht', 'Die Bauleute pfiffen den ganzen Tag denselben Schlager. Jetzt hat ihn das ganze Tal im Ohr.', 'Fresh mortar, fresh hope: the {b} is up', 'The builders whistled the same pop hit all day. Now the whole valley has it stuck in its head.']],
    lease: [['{n} übernimmt {b}', '„Davon träume ich, seit ich so groß war“, sagt {f} und zeigt auf Kniehöhe. Eröffnungsrabatt: ein Lächeln.', '{n} takes over the {b}', '“I\u2019ve dreamed of this since I was this tall,” says {f}, pointing at knee height. Opening discount: one smile.']],
    founded: [['Eigenes Geschäft! {n} wagt den Sprung', '{f} hat das Sparschwein geschlachtet. Das Sparschwein hätte es so gewollt.', 'A business of their own! {n} takes the plunge', '{f} broke open the piggy bank. The piggy bank would have wanted it that way.']],
    fest: [['Stadtfest! {n} tanzt, bis die Laternen ausgehen', 'Augenzeugen berichten von einem neuen Tanzschritt namens „Der Nebel“. Schwer zu beschreiben, noch schwerer nachzumachen.', 'Town fair! {n} dances till the lanterns go out', 'Witnesses report a new dance move called “The Fog”. Hard to describe, harder to copy.']],
    left: [['Abschied am Bus: {n} verlässt Fogwick', 'Ein Taschentuch wurde geschwenkt. Die Tür bleibt offen – in Fogwick tut sie das immer.', 'Farewell at the bus: {n} leaves Fogwick', 'A handkerchief was waved. The door stays open – in Fogwick it always does.']],
    reno: [['{b} glänzt nach dem Umbau wie neu', 'Man munkelt, die frische Farbe rieche nach Pfefferminz. Unsere Redaktion hat geschnuppert: stimmt nicht. Aber fast.', 'The {b} shines like new after its makeover', 'Rumour says the fresh paint smells of peppermint. Our newsroom sniffed: it doesn\u2019t. Almost, though.']],
    firma: [['{b} wird zur Firma – Krawatten ausverkauft', 'Seither tragen dort alle Krawatte, sogar freitags. Der Kiosk meldet Lieferengpässe.', 'The {b} goes corporate – ties sold out', 'Since then everyone there wears a tie, even on Fridays. The kiosk reports shortages.']],
    pop: [['{c} neue Gesichter im Tal!', 'Der Bus war so voll, dass ein Koffer freiwillig zu Fuß ging. Willkommen in Fogwick!', '{c} new faces in the valley!', 'The bus was so packed that one suitcase volunteered to walk. Welcome to Fogwick!']],
    rain: [['Regenwoche: Pfützen erreichen Rekordtiefe', '{c} Regentage – und Rekord bei den Gummistiefeln. Die Kinder nennen es die beste Woche des Jahres.', 'Rainy week: puddles reach record depth', '{c} days of rain – and record welly sales. The kids call it the best week of the year.']],
    rainbow: [['Regenbogen über Fogwick!', '{n} schwört, das Ende gesehen zu haben – „gleich hinter dem Rathaus“. Der Topf Gold wird noch gesucht.', 'Rainbow over Fogwick!', '{n} swears they saw where it ends – “just behind the town hall”. The pot of gold is still missing.']],
    wish: [['Sternschnuppe über dem Tal', '{n} hat sich etwas gewünscht. Mehr verraten wir nicht, sonst geht es nicht in Erfüllung.', 'Shooting star over the valley', '{n} made a wish. We won\u2019t say more, or it won\u2019t come true.']],
    feed: [['Enten im Glück', 'Fogwicks Kinder haben diese Woche {c}-mal Brotkrumen verteilt. Die Enten bitten höflich um Abwechslung: vielleicht mal Kuchen?', 'Lucky ducks', 'Fogwick\u2019s kids handed out breadcrumbs {c} times this week. The ducks politely request variety: cake, perhaps?']],
    snow: [['Schneemann-Saison eröffnet', '{c} weiße Herren bewachen jetzt die Gärten. Einer trägt angeblich einen Hut, der als vermisst gemeldet war.', 'Snowman season is open', '{c} gentlemen in white now guard the gardens. One is said to wear a hat that was reported missing.']],
    old: [['{n} ({a}) verrät das Geheimnis eines langen Lebens', '„Jeden Morgen tief Nebel atmen. Und nie über Lokalpolitik streiten.“ Die Redaktion nimmt Ersteres ernst.', '{n} ({a}) reveals the secret of a long life', '“Breathe the fog deeply every morning. And never argue about local politics.” We take the first part seriously.']],
    kid: [['{n} ({a}) plant eine Fahrrad-Rampe', 'Die Rampe sei „nur ein bisschen hoch“. Die Eltern haben vorsorglich Pflaster gekauft.', '{n} ({a}) plans a bike ramp', 'The ramp is “only a little bit high”. The parents have bought plasters, just in case.']],
    work: [['Fleißig: {n} von {b}', 'Diese Woche jeden Tag pünktlich, einmal sogar mit selbst gebackenen Muffins. Die Muffins waren schief, die Stimmung nicht.', 'Hard at work: {n} of the {b}', 'On time every day this week, once even with home-baked muffins. The muffins were lopsided, the mood was not.']],
    fog: [['Nebel-Bericht: Er ist noch da', 'Fachleute raten: Laternen an, Mützen auf, Ruhe bewahren. Und nett zu den Nachbarn sein.', 'Fog report: it\u2019s still here', 'Experts advise: lamps on, hats on, stay calm. And be nice to your neighbours.']],
    gnome: [['Gartenzwerg bei {n} verschwunden', 'Inzwischen kam eine Postkarte aus dem Nachbartal: „Mir geht es gut. Gruß, der Zwerg.“', 'Garden gnome missing at {n}\u2019s', 'A postcard has since arrived from the next valley: “I\u2019m fine. Regards, the gnome.”']],
    cat: [['{n} sucht Kater „Mister Socke“', 'Besondere Merkmale: eine weiße Pfote, viele Meinungen. Zuletzt gesehen auf dem warmen Dach des Rathauses.', '{n} is looking for “Mister Socks” the cat', 'Distinguishing marks: one white paw, many opinions. Last seen on the warm roof of the town hall.']],
    radio: [['Rekord: {n} hört 14 Stunden Fog FM am Stück', '„Ich wollte nur das Wetter hören“, sagt {f}. Das Wetter kam dann zum Glück um halb drei.', 'Record: {n} listens to Fog FM for 14 hours straight', '“I only wanted the weather,” says {f}. Luckily, the weather came on at half past two.']],
    // FAM: Familien-Rubriken (Neu in Fogwick · Wir gratulieren · In Erinnerung)
    geburt: [['Neu in Fogwick: {f}', 'Familie {n} freut sich über Nachwuchs. Die Nachbarn haben schon Kuchen und gute Ratschläge vorbeigebracht – beides in großen Mengen.', 'New in Fogwick: {f}', 'The {n} family welcomes a little one. The neighbours have already brought cake and good advice – both in large amounts.'],
      ['Willkommen, {f}!', 'Im Haus der Familie {n} brennt nachts jetzt öfter Licht. Niemand beschwert sich. Alle wollen das Baby sehen.', 'Welcome, {f}!', 'The lights are on more often at night at the {n} house. Nobody minds. Everyone wants to see the baby.']],
    hochzeit: [['Wir gratulieren: {n}', 'Am Samstag wurde auf dem Platz getanzt, bis die Laternen müde wurden. Der Brautstrauß landete – natürlich – im Nebel.', 'Congratulations: {n}', 'On Saturday there was dancing on the square until the lamps grew tired. The bouquet landed – of course – in the fog.']],
    get hochzeitK() { return window.BALLSAAL33 ? BALLSAAL33.gzK : this.hochzeit; },   /* 33-BALL: Feier im Grand fiel aus */
    get hochzeitB() { return window.BALLSAAL33 ? BALLSAAL33.gz : this.hochzeit; },   /* 33-BALL: Hochzeit im Grand */
    abschied: [['In Erinnerung: {n}', '{f} ist mit {a} Jahren friedlich eingeschlafen. Fogwick sagt leise Danke für viele gute Jahre.', 'In loving memory: {n}', '{f} fell asleep peacefully at {a}. Fogwick quietly says thank you for many good years.']],
  };
  const ICON = { built: 'haus', reno: 'haus', lease: 'geld', founded: 'geld', firma: 'geld', fest: 'fest', left: 'abschied', pop: 'leute', rain: 'regen', rainbow: 'bogen', wish: 'stern', feed: 'ente', snow: 'schnee', old: 'alt', kid: 'rad', work: 'haus', fog: 'regen', gnome: 'zwerg', cat: 'katze', radio: 'radio', geburt: 'leute', hochzeit: 'fest', hochzeitB: 'fest', hochzeitK: 'fest' /* 33-BALL */, abschied: 'abschied' };   // FAM
  const ADS = [['ANZEIGE · Fog FM 88,5 – die Stimme des Tals', 'ADVERTISEMENT · Fog FM 88.5 – the voice of the valley'], ['ANZEIGE · Nimbus-Kassetten: jetzt mit 90 Minuten!', 'ADVERTISEMENT · Nimbus Tapes: now 90 minutes long!'], ['ANZEIGE · Glimmer-Haarspray – Halt bei jedem Wetter', 'ADVERTISEMENT · Glimmer Hairspray – hold in any weather'], ['ANZEIGE · Valley Video: 3 Filme, 2 Tage, 1 Preis', 'ADVERTISEMENT · Valley Video: 3 films, 2 days, 1 price']];
  const WX = [['Wetter: Morgennebel, mittags Blütenduft, abends mild.', 'Weather: morning fog, blossom scent at noon, mild evenings.'], ['Wetter: warm, abends Glühwürmchen über den Wiesen.', 'Weather: warm, fireflies over the meadows at night.'], ['Wetter: dichter Nebel am Morgen, buntes Laub am Nachmittag.', 'Weather: thick morning fog, colourful leaves by afternoon.'], ['Wetter: frostig, Schneemann-Wetter. Schal nicht vergessen!', 'Weather: frosty – snowman weather. Don\u2019t forget your scarf!']];

  function logEvent(e) {
    const m = M(); if (!m || !e || !e.type) return; const S = G.S, t = e.b && e.b.t, d = t && G.BDEF[t];
    let o = null;
    if (e.type === 'built' && d && !d.decor && !d.paint && !d.paintObj && !d.flat && !d.land && (d.cost || 0) >= 60) o = { k: 'built', b: t };
    else if (e.type === 'lease' && e.p) o = { k: 'lease', b: t, n: nameOf(e.p), f: e.p.first };
    else if (e.type === 'founded' && e.p) o = { k: 'founded', b: t, n: nameOf(e.p), f: e.p.first };
    else if (e.type === 'fest') { const ad = S.people.filter(p => p.age >= 16 && p.st !== 'away'); const p = ad.length ? pick(ad) : null; if (p) o = { k: 'fest', n: nameOf(p), f: p.first }; }
    else if (e.type === 'left' && e.people && e.people.length) o = { k: 'left', n: nameOf(e.people[0]), c: e.people.length };
    else if ((e.type === 'upgraded' || e.type === 'renovated') && t) o = { k: 'reno', b: t };
    else if (e.type === 'firma' && t) o = { k: 'firma', b: t };
    else if (e.type === 'fam' && e.names && (e.k === 'geburt' || e.k === 'hochzeit' || e.k === 'abschied')) o = e.k === 'geburt' ? { k: 'geburt', n: (e.names[1] || '').split(' ').slice(1).join(' '), f: e.names[0] } : e.k === 'hochzeit' ? { k: window.BALLSAAL33 && BALLSAAL33.gebucht(e.a, e.b) ? 'hochzeitB' : 'hochzeit' /* 33-BALL */, n: e.names[0] + ' & ' + e.names[1] } : { k: 'abschied', n: e.names[0], f: (e.names[0] || '').split(' ')[0], a: e.alter };   // FAM
    if (!o) return; o.d = S.day || 0; m.log.push(o); if (m.log.length > 40) m.log.splice(0, m.log.length - 40);
  }
  function hookEvents() { if (window.G && G.on && !hookEvents.done) { hookEvents.done = 1; G.on('event', e => { try { logEvent(e); } catch (er) { /* egal */ } }); } else if (!hookEvents.done) setTimeout(hookEvents, 400); }

  function gzMake() {
    const m = M(), S = G.S; if (!m) return null; const w0 = m.wk.d0 || 0, L = m.log.filter(o => o.d >= w0 - 0.01), c = [], used = new Set();
    const add = (k, o, w) => c.push(Object.assign({ k, w: w + Math.random() * 1.5, v: Math.floor(Math.random() * GZ[k].length) }, o));
    for (const o of L) { if (o.k === 'hochzeitB' && window.BALLSAAL33) o.k = BALLSAAL33.gzArt(o.d); /* 33-BALL: erst beim Druck steht fest, ob gefeiert wurde */ add(o.k, o, { lease: 5, founded: 5, fest: 6, left: 4, built: 3.5, firma: 4, reno: 2.5, geburt: 5.5, hochzeit: 6.5, hochzeitB: 6.5, hochzeitK: 6.5 /* 33-BALL */, abschied: 5 }[o.k] || 2); }
    const dp = S.people.length - (m.wk.pop0 || 0); if (dp >= 3) add('pop', { c: dp }, 4.5);
    if (m.wk.rain >= 2) add('rain', { c: m.wk.rain }, 2.5);
    const ad = S.people.filter(p => p.age >= 18), anyP = () => pick(ad.length ? ad : S.people);
    if (m.wk.rb && S.people.length) { const p = anyP(); add('rainbow', { n: nameOf(p) }, 5); }
    if (m.wk.wish) add('wish', { n: m.wk.wish }, 4.5);
    if (m.wk.feed) add('feed', { c: m.wk.feed }, 3.5);
    if (m.wk.sm) add('snow', { c: Math.max(m.sm.length, 1) }, 3.5);
    if (S.people.length) {
      const old = S.people.slice().sort((a, b) => b.age - a.age)[0]; if (old && old.age >= 60) add('old', { n: nameOf(old), a: old.age }, 1);
      const kids = S.people.filter(p => p.age >= 7 && p.age < 14); if (kids.length) { const k = pick(kids); add('kid', { n: nameOf(k), a: k.age }, 1); }
      const wk = S.people.filter(p => p.job && SIM.bOf(p.job)); if (wk.length) { const p = pick(wk); add('work', { n: nameOf(p), b: SIM.bOf(p.job).t }, 1); }
      for (const k of ['gnome', 'cat', 'radio']) { const p = anyP(); add(k, { n: nameOf(p), f: p.first }, 0.8); }
    }
    add('fog', {}, 0.3);
    c.sort((a, b) => b.w - a.w); const items = [];
    for (const o of c) { const key = o.k === 'old' || o.k === 'kid' || o.k === 'work' || o.k === 'gnome' || o.k === 'cat' || o.k === 'radio' ? 'filler' + o.k : o.k; if (used.has(key) || (o.n && items.some(i => i.n === o.n))) continue; used.add(key); delete o.w; delete o.d; items.push(o); if (items.length >= 3) break; }
    const cal = SIM.calendar(); m.gz.n = (m.gz.n || 0) + 1;
    const iss = { nr: m.gz.n, day: S.day, date: [cal.dom, cal.month, cal.year], items, ad: Math.floor(Math.random() * ADS.length), wx: cal.season };
    if (window.FRAGEN) try { iss.kl = FRAGEN.kleinanzeigen(); } catch (e) { /* egal */ }   // 30-FRAGEN: Kleinanzeigen
    m.gz.iss.push(iss); if (m.gz.iss.length > 3) m.gz.iss.splice(0, m.gz.iss.length - 3); m.gz.unread = 1;
    m.wk = { rain: 0, rb: 0, wish: '', feed: 0, sm: 0, pop0: S.people.length, b0: S.b.length, d0: S.day || 0 };
    m.log = m.log.filter(o => o.d >= (S.day || 0) - 1);
    return iss;
  }
  function gzTick() {
    const m = M(), S = G.S; if (!m) return; const w = Math.floor((S.day || 0) / 7);
    if (m.gz.w == null) { m.gz.w = w; return; }
    if (w > m.gz.w) { m.gz.w = w; if (S.people.length) gzMake(); }
  }
  function fill(s, o) { return String(s).split('{n}').join(o.n || '').split('{f}').join(o.f || (o.n || '').split(' ')[0]).split('{b}').join(o.b ? bName(o.b) : '').split('{c}').join(o.c != null ? o.c : '').split('{a}').join(o.a != null ? o.a : ''); }
  function gzDate(iss) { try { const mn = window.t ? t('s_mon' + iss.date[1]) : ''; return iss.date[0] + '. ' + mn + ' \u2019' + String(iss.date[2]).slice(2); } catch (e) { return ''; } }
  function gzOpen(i) {
    const m = M(); if (!m || !m.gz.iss.length || !window.ui || !ui._sheet) return false; const list = m.gz.iss; i = i == null ? list.length - 1 : clamp(i, 0, list.length - 1); const iss = list[i];
    const nm = pname() || L2('die Bürgermeisterei', 'the mayor\u2019s office');
    const tabs = list.length > 1 ? '<div class="mo-gzt">' + list.map((s, j) => '<button class="' + (j === i ? 'pri' : 'ghost') + '" data-gz="' + j + '">' + esc(L2('Nr. ', 'No. ') + s.nr) + '</button>').join('') + '</div>' : '';
    const arts = iss.items.map((o, j) => { const T = GZ[o.k] && GZ[o.k][o.v % GZ[o.k].length]; if (!T) return ''; return '<article class="' + (j ? '' : 'lead') + '"><span data-eng="' + (ICON[o.k] || 'haus') + '"></span><div><h4>' + esc(fill(en() ? T[2] : T[0], o)) + '</h4><p>' + esc(fill(en() ? T[3] : T[1], o)) + '</p></div></article>'; }).join('');
    const html = '<div class="body">' + tabs + '<div class="mo-np"><div class="mo-mh"><h3>The Fogwick Gazette</h3><small>' + esc(L2('Die Wochenzeitung des Nebeltals · seit 1902', 'The valley\u2019s weekly paper · since 1902')) + '</small></div><div class="mo-ln"><span>' + esc(L2('Nr. ', 'No. ') + iss.nr) + '</span><span>' + esc(gzDate(iss)) + '</span><span>1 G</span></div>' + arts +
      (window.FRAGEN && iss.kl ? (() => { try { return FRAGEN.klHtml(iss.kl); } catch (e) { return ''; } })() : '') /* 30-FRAGEN */ + '<div class="mo-ad">' + esc(L2(ADS[iss.ad % ADS.length][0], ADS[iss.ad % ADS.length][1])) + '</div><div class="mo-wx">' + esc(L2(WX[iss.wx % 4][0], WX[iss.wx % 4][1])) + ' ' + esc(L2('Frisch gedruckt für ' + nm + '.', 'Fresh off the press for ' + nm + '.')) + '</div></div></div>';
    const sh = ui._sheet('gazette', html, null, 'kfit mo-gz');
    sh.querySelectorAll('[data-eng]').forEach(sp => { const src = A().engraving(sp.dataset.eng), c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); sp.replaceWith(c); });
    sh.querySelectorAll('[data-gz]').forEach(b => { b.onclick = () => gzOpen(+b.dataset.gz); });
    m.gz.unread = 0; gzBtnUpd(true); try { window.SND && SND.play('blase'); } catch (e) { /* egal */ }
    return true;
  }
  let gzBtn = null;
  function gzBtnUpd(force) {
    if (!gzBtn) { gzBtn = document.createElement('button'); gzBtn.id = 'mo-gzb'; gzBtn.type = 'button'; const c = document.createElement('canvas'), src = A().newsIcon(); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); gzBtn.appendChild(c); gzBtn.appendChild(document.createElement('i')); gzBtn.onclick = () => { if (!busy() || (window.LRKEEP && LRKEEP())) gzOpen(); };   /* 28-LINKS */ document.body.appendChild(gzBtn); }
    gzBtn.setAttribute('aria-label', L2('Neue Ausgabe der Fogwick Gazette', 'New issue of the Fogwick Gazette')); gzBtn.title = 'The Fogwick Gazette';
    const m = M(), on = !!(m && m.gz.unread && m.gz.iss.length) && (!busy() || !!(window.LRKEEP && LRKEEP()));   // 28-LINKS gzBtn.classList.toggle('on', on); if (on) gzPlace();
  }

  // freie Lücke in der linken Knopf-Spalte, immer unterhalb der Finder-Lupe (wie finder.js: Hindernisse per elementsFromPoint)
  function gzPlace() {
    if (window.LRAIL) { LRAIL.tick(); return; }   // FEST: Zeitung steht auf festem Platz unter der Glocke (finder.js LRAIL)
    const b = gzBtn, skip = e => e === b || b.contains(e) || (e.closest && e.closest('#nw-bell')) || e.id === 'game' || e.id === 'mo-cv' || e.tagName === 'CANVAS' || e === document.body || e === document.documentElement, iv = [];
    for (let y = 52; y < innerHeight - 56; y += 6) for (const xx of [20, 50]) { const hit = document.elementsFromPoint(xx, y).find(e => !skip(e) && e.getBoundingClientRect().height < 140 && getComputedStyle(e).pointerEvents !== 'none' && !(e.closest && e.closest('#toasts,#banner,#rot'))); if (hit) { const r = hit.getBoundingClientRect(); iv.push([r.top, r.bottom]); y = Math.max(y, r.bottom - 4); break; } }
    const fi = $('fi-btn'), fr = fi && !fi.hidden ? fi.getBoundingClientRect() : null;
    let top = fr && fr.height ? fr.bottom + 10 : 60; for (let k = 0; k < 30; k++) { const c = iv.find(([a, b2]) => a < top + 58 && b2 > top - 8); if (!c) break; top = c[1] + 10; }
    if (top + 50 > innerHeight - 8) top = Math.max(60, innerHeight - 58);
    b.style.top = Math.round(top) + 'px';
  }

  // ---------- Foto-Modus ----------
  const foto = { on: false, frame: true, t0: 0, sp: 1 };
  function fotoBar() {
    let bar = $('mo-fbar'); if (bar) return bar; bar = document.createElement('div'); bar.id = 'mo-fbar'; document.body.appendChild(bar);
    if (!$('mo-frame')) { const f = document.createElement('canvas'); f.id = 'mo-frame'; document.body.appendChild(f); frameCv = f; }
    return bar;
  }
  const canShare = () => !!(navigator.share && navigator.canShare && (window.matchMedia && matchMedia('(pointer:coarse)').matches));
  function fotoUI() {
    const bar = fotoBar(), hh = Math.round(G.S.time * 96) % 96;
    bar.innerHTML = '<div class="mo-tr"><span>' + esc(L2('Tageszeit', 'Time of day')) + '</span><input type="range" id="mo-ft" min="0" max="95" step="1" value="' + hh + '"><b id="mo-ftv"></b></div><div class="mo-br"><button class="ghost" id="mo-ffr">' + esc(L2('Rahmen: ', 'Frame: ') + (foto.frame ? L2('an', 'on') : L2('aus', 'off'))) + '</button><button class="pri" id="mo-fsv">' + esc(canShare() ? L2('Teilen', 'Share') : L2('Speichern', 'Save')) + '</button><button class="ghost" id="mo-fx">' + esc(L2('Fertig', 'Done')) + '</button></div>';
    const show = () => { const v = +$('mo-ft').value, h = Math.floor(v / 4), mi = (v % 4) * 15; $('mo-ftv').textContent = String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0'); };
    show(); $('mo-ft').oninput = () => { G.setTime(+$('mo-ft').value / 96); show(); };
    $('mo-ffr').onclick = () => { foto.frame = !foto.frame; fotoUI(); drawFrame(); }; $('mo-fsv').onclick = () => fotoSave(); $('mo-fx').onclick = () => fotoOff();
    if (window.AUFNAHME && AUFNAHME.flag) { const vb = document.createElement('button'); vb.className = 'ghost'; vb.id = 'mo-fvid'; vb.textContent = 'Video'; bar.querySelector('.mo-br').insertBefore(vb, $('mo-fx')); vb.onclick = () => { fotoOff(); AUFNAHME.open(); }; }   // AUFNAHME
  }
  function drawFrame() {
    const f = $('mo-frame'); if (!f) return; f.classList.toggle('on', foto.frame); if (!foto.frame) return; const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
    f.width = W; f.height = H; const x = f.getContext('2d'); x.clearRect(0, 0, W, H); A().postcard(x, W, H, dpr, String(1985 + Math.floor(((G.S.day || 0) / 4 + 2) / 12)));
  }
  function fotoOn() {
    if (foto.on || !window.G || !G.S) return; try { ui.close(); } catch (e) { /* egal */ }
    foto.on = true; foto.t0 = G.S.time; fotoBar(); document.body.classList.add('mo-foto'); fotoUI(); G.hold(true);
    drawFrame(); try { document.fonts && document.fonts.load('700 20px Px').then(() => foto.on && drawFrame()); } catch (e) { /* egal */ }
  }
  function fotoOff() { if (!foto.on) return; foto.on = false; document.body.classList.remove('mo-foto'); try { G.setTime(foto.t0); } catch (e) { /* egal */ } G.hold(false); }
  function fotoSave() {
    const game = $('game'); if (!game) return; const s = Math.max(2, Math.min(3, window.devicePixelRatio || 1)), W = Math.round(innerWidth * s), H = Math.round(innerHeight * s);
    const out = document.createElement('canvas'); out.width = W; out.height = H; const x = out.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#0b1414'; x.fillRect(0, 0, W, H);
    const gw = parseFloat(game.style.width) || innerWidth, gh = parseFloat(game.style.height) || innerHeight; x.drawImage(game, 0, 0, gw * s, gh * s);
    if (cv && cv.style.display !== 'none') x.drawImage(cv, 0, 0, (parseFloat(cv.style.width) || gw) * s, (parseFloat(cv.style.height) || gh) * s);
    if (foto.frame) A().postcard(x, W, H, s, String(1985 + Math.floor(((G.S.day || 0) / 4 + 2) / 12)));
    const fn = 'fogwick-postcard-' + (G.S.day + 1) + '.png';
    out.toBlob(blob => {
      if (!blob) return toast(L2('Bild konnte nicht erstellt werden.', 'Could not create the picture.'));
      const dl = () => { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = fn; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast(L2('Postkarte gespeichert', 'Postcard saved')); };
      try { const file = new File([blob], fn, { type: 'image/png' }); if (canShare() && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: 'Greetings from Fogwick' }).catch(() => { /* abgebrochen */ }); return; } } catch (e) { /* weiter mit Download */ }
      dl();
    }, 'image/png');
  }
  function menuHook() {
    if ($('mo-fotob')) return; const anchor = $('kdev') || $('kgfx') || $('snd'); if (!anchor) return;
    const b = document.createElement('button'); b.id = 'mo-fotob'; b.className = 'ghost'; b.textContent = L2('Foto-Modus', 'Photo mode'); b.onclick = () => (window.FOTO && FOTO.open ? FOTO.open() : fotoOn()); try { if (window.FOTO && FOTO.symbol) b.prepend(FOTO.symbol()); } catch (e) { /* egal */ } /* 34-HD: neuer HD-Foto-Modus (foto.js) mit Kamera-Symbol */ anchor.insertAdjacentElement('afterend', b);
  }
  function wrapMenu() {
    const u = window.ui; if (!u || typeof u.menu !== 'function') return false; if (u.menu._mom) return true;
    const om = u.menu, w = function () { const r = om.apply(this, arguments); try { menuHook(); } catch (e) { /* egal */ } return r; }; w._mom = 1; if (om._dev) w._dev = om._dev; u.menu = w; return true;
  }

  // ---------- Zeichnen ----------
  function draw(rdt) {
    const V = G.view, game = $('game'); if (!V || !game) return; const VW = V.VW, VH = V.VH, ovr = Math.abs(game.width - VW) > 1 || Math.abs(game.height - VH) > 1 || !!(window.VIEW && VIEW.fern);
    if (ovr) { if (cv.style.display !== 'none') cv.style.display = 'none'; return; } if (cv.style.display === 'none') cv.style.display = '';
    const zq = Math.round((V.zoomScale || G.zoomScale || 1) * (devicePixelRatio || 1));
    const KF = kfein = (V.zoomScale || G.zoomScale || 1) >= 3 && !(window.GQ && GQ.lvl === 'low') && A().duckFein ? (zq % 4 === 0 ? 4 : zq % 2 === 0 ? 2 : zq % 3 === 0 ? 3 : 1) : 1;   /* 46-HD, 73-NATUR: nah heran so fein wie die feine Welt (4, 8, 12 → 4; 6, 10 → 2; 3, 9 → 3) */
    if (cv.width !== VW * KF || cv.height !== VH * KF) { cv.width = VW * KF; cv.height = VH * KF; } if (cv.style.width !== game.style.width) cv.style.width = game.style.width; if (cv.style.height !== game.style.height) cv.style.height = game.style.height;
    const x = cx2, cam = V.cam, ox = cv._cx = Math.floor(cam.x), oy = cv._cy = Math.floor(cam.y) /* 61-KAMERA */, ts = V.toScreen, S = G.S, hour = S.time * 24, tk = SIM.clockT, dl = SIM.dayLight();
    if (window.VIEW && VIEW.versatz) VIEW.versatz(cv);   /* 61-KAMERA */
    x.setTransform(KF, 0, 0, KF, 0, 0); x.clearRect(0, 0, VW, VH); x.imageSmoothingEnabled = false; x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    const lt = lightRGB(dl), vis = (sx, sy, m) => sx > -m && sy > -m && sx < VW + m && sy < VH + m;
    // Regenbogen (hinter allem, sehr zart)
    if (rb && rbImg) { const a = Math.min(1, rb.t / 5, (rb.dur - rb.t) / 7) * 0.3 * (1 - dl.dark); if (a > 0.01) { x.globalAlpha = a; x.drawImage(rbImg, Math.round(rb.bx - ox - rbImg.width / 2), Math.round(rb.by - oy - rbImg.height + 2)); x.globalAlpha = 1; } }
    // Schneemänner
    const m = M();
    if (m) for (const s of m.sm) { const [sx, sy] = ts(s.x * 16 + 8, s.y * 16 + 8, 0), X = Math.round(sx - ox), Y = Math.round(sy - oy); if (!vis(X, Y, 40)) continue; const sz = (s.melt || 0) < 0.35 ? 1 : s.melt < 0.7 ? 0.6 : 0.3, P = A().tint(A().snowPatch(), lt), im = A().tint(A().snowman(s.v, sz), lt); x.globalAlpha = 1 - Math.max(0, (s.melt || 0) - 0.7) * 2; x.drawImage(P, X - 10, Y - 5); x.drawImage(im, X - 7, Y - 21); x.globalAlpha = 1; }
    // 73-ENTE: Diese Ebene liegt über der Welt. Was vor der Ente steht (Baum, Haus, Schild), wird Punkt für Punkt wieder frei gemacht; gleiche Tiefen-Regel wie bei den Figuren.
    const tief = window.VIEW && VIEW.foto && VIEW.foto.api, frei = (X0, Y0, w, h, D) => { if (!tief || !tief.DEP) return; const K = tief.KIND, P = tief.DEP, TW = tief.W; for (let j = Math.max(0, Y0); j < Math.min(VH, Y0 + h); j++) { let a = -1; for (let i = Math.max(0, X0), e = Math.min(VW, X0 + w); i <= e; i++) { const q = (j + oy) * TW + ox + i, zu = i < e && K[q] === 2 && P[q] > D + 3; if (zu) { if (a < 0) a = i; } else if (a >= 0) { x.clearRect(a, j, i - a, 1); a = -1; } } } };
    // Enten + Wellen + Küken
    const wc = dl.dark > 0.5 ? 'rgba(150,175,210,' : 'rgba(225,240,250,';
    const eisZu = window.BOOTE && BOOTE.eisQ > 0.35;   /* 31-BUG: zugefrorener See – keine Enten auf dem Eis */
    if (!eisZu) for (const d of ducks) {
      const [sx, sy] = ts(d.x, d.y, 0), X = Math.round(sx - ox), Y = Math.round(sy - oy); if (!vis(X, Y, 20)) continue;
      if (d.ring > 0) { const r = (1.2 - d.ring) * 7 + 2, a = d.ring / 1.2 * 0.6; x.strokeStyle = wc + a + ')'; x.lineWidth = KF > 1 ? 0.5 : 1; x.beginPath(); x.ellipse(X + 0.5, Y + 0.5, r, r / 2, 0, 0, Math.PI * 2); x.stroke(); }
      if (d.st === 'dive') { if (KF > 1) { x.drawImage(A().tint(A().duckFein(d.sex === 'm' ? 'md' : 'fd', d.right, KF), lt), X - 5, Y - 3, 11, 7); frei(X - 11, Y - 6, 23, 13, d.x + d.y); continue; } const im = A().tint(A().duck(d.sex === 'm' ? 'md' : 'fd', d.right), lt); x.drawImage(im, X - 5, Y - 3); frei(X - 11, Y - 6, 23, 13, d.x + d.y); continue; }
      const bob = d.st === 'sleep' ? 0 : Math.round(Math.sin(d.ph * 2.2) * 0.5), kind = d.st === 'sleep' ? d.sex + 's' : d.sex, im = A().tint(A().duck(kind, d.right), lt);
      x.fillStyle = wc + '0.45)'; const wl = 2 + Math.round((Math.sin(tk * 3 + d.ph) + 1) * 1.5); if (KF > 1) { const p = 1 / KF, b = (X0, Y0, L, h) => { for (let i = 0; i < L * KF; i++) x.fillRect(X0 + i * p, Y0 + Math.round(Math.sin(i / (L * KF) * Math.PI) * h * KF) * p, p, p); }; b(X - 7 - wl, Y + 2, 4, 0.5); b(X + 4 + wl, Y + 2, 4, 0.5); b(X - 6.5, Y + 2.75, 14, 0.75); x.fillStyle = wc + '0.26)'; b(X - 5, Y + 3.5, 11, 0.5); x.fillRect(X - 4.5, Y + 2.5, 10, 0.5); } else { /* 73-NATUR: feine Wasserlinien um die Ente */ x.fillRect(X - 5 - wl, Y + 2, 2, 1); x.fillRect(X + 4 + wl, Y + 2, 2, 1); x.fillStyle = wc + '0.28)'; x.fillRect(X - 6, Y + 3, 13, 1); }
      if (KF > 1) x.drawImage(A().tint(A().duckFein(kind, d.right, KF), lt), X - 5 + (d.peck > 0 ? (d.right ? 1 : -1) : 0), Y - 4 + bob + (d.peck > 0 ? 1 : 0), 11, 7); else
      x.drawImage(im, X - 5 + (d.peck > 0 ? (d.right ? 1 : -1) : 0), Y - 4 + bob + (d.peck > 0 ? 1 : 0));
      /* 45-NEBEL: die Ente schaut aus dem Bodennebel heraus, nur an der Wasserlinie zieht ein Hauch darüber */ if (window.G36 && G36.nebelBei) { const na = G36.nebelBei(X, Y + 2); if (na > 0.01 && G36.sw.css) { x.fillStyle = G36.sw.css; x.globalAlpha = Math.min(0.5, na * 1.6); x.fillRect(X - 6, Y + 2, 13, 2); x.globalAlpha = Math.min(0.3, na); x.fillRect(X - 4, Y + 1, 9, 1); x.globalAlpha = 1; } }
      frei(X - 11, Y - 6, 23, 13, d.x + d.y);
      for (const k of d.kids) { const [kx, ky] = ts(k.x, k.y, 0), KX = Math.round(kx - ox), KY = Math.round(ky - oy); x.fillStyle = wc + '0.3)'; if (KF > 1) x.fillRect(KX - 2, KY + 1.5, 4.5, 0.5); else x.fillRect(KX - 2, KY + 2, 5, 1); if (KF > 1) x.drawImage(A().tint(A().duckFein('kuek', k.right, KF), lt), KX - 2, KY - 2 + Math.round(Math.sin(tk * 4 + k.x) * 0.5), 4, 3); else x.drawImage(A().tint(A().duck('kuek', k.right), lt), KX - 2, KY - 2 + Math.round(Math.sin(tk * 4 + k.x) * 0.5)); frei(KX - 3, KY - 4, 7, 8, k.x + k.y); }
    }
    // Brotkrumen
    x.fillStyle = '#fff0c8'; for (const c of crumbs) { const q = Math.min(1, c.t / c.dur), wx = c.x0 + (c.x1 - c.x0) * q, wy = c.y0 + (c.y1 - c.y0) * q, z = c.t < c.dur ? 10 + Math.sin(q * Math.PI) * 10 - q * 10 : 0, [sx, sy] = ts(wx, wy, z); if (c.land > 0) { x.globalAlpha = Math.max(0, 1 - c.land / 1.6); } x.fillRect(Math.round(sx - ox), Math.round(sy - oy), 1, 1); x.globalAlpha = 1; }
    // Morgennebel: Schwaden heben sich zwischen 6 und 8 Uhr
    const [fk, lift] = fogK(hour);
    if (puffs.length && !(window.G36 && G36.nebelAktiv) /* 36-GRAFIK: der neue Bodennebel ersetzt die weichen Schwaden */) { const pc = lt.map(v => Math.min(1, v * 1.08 + 0.05)); for (const p of puffs) { const [sx, sy] = ts(p.x, p.y, 4 + lift * 30 + Math.sin(tk * 0.5 + p.ph) * 1.5), X = Math.round(sx - ox), Y = Math.round(sy - oy); if (!vis(X, Y, 80)) continue; const a = fk * p.a * (0.68 + 0.2 * Math.sin(tk * 0.3 + p.ph)) * (1 - (G.S.wet || 0) * 0.3); if (a < 0.02) continue; const im = A().tint(A().puff(p.n), pc), sc = 1 + lift * 0.5; x.globalAlpha = a; x.drawImage(im, Math.round(X - 36 * sc), Math.round(Y - 11 * sc), Math.round(72 * sc), Math.round(22 * sc)); } x.globalAlpha = 1; }
    // Glühwürmchen (leuchten, daher „aufhellen“)
    if (flies.length) { x.globalCompositeOperation = 'lighter'; for (const f of flies) { const [sx, sy] = ts(f.x, f.y, f.z), X = Math.round(sx - ox), Y = Math.round(sy - oy); if (!vis(X, Y, 4)) continue; const b = Math.max(0, Math.sin(f.t * 2.4 + f.ph)) * Math.min(1, f.t, f.life - f.t); if (b < 0.06) continue; x.globalAlpha = b * 0.12; x.fillStyle = '#b8ff50'; x.fillRect(X - 2, Y - 2, 5, 5); x.globalAlpha = b * 0.45; x.fillRect(X - 1, Y, 3, 1); x.fillRect(X, Y - 1, 1, 3); x.globalAlpha = b; x.fillStyle = '#fbffb0'; x.fillRect(X, Y, 1, 1); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
    // Sternschnuppe
    if (star) { const s = star, q = Math.min(1, s.t / s.fly), head = q * s.L, fade = Math.max(0, Math.min(1, (s.life - s.t) / 1.5)); x.globalCompositeOperation = 'lighter';
      const tail = Math.min(head, s.L * 0.6 * (s.t < s.fly ? 1 : Math.max(0, 1 - (s.t - s.fly) * 0.8)));
      for (let i = 0; i < tail; i += 1) { const a = (1 - i / Math.max(1, tail)) * 0.85 * fade; x.globalAlpha = a; x.fillStyle = i < 3 ? '#ffffff' : '#bfe0ff'; const tx0 = Math.round(s.x0 + s.dx * (head - i) - ox), ty0 = Math.round(s.y0 + s.dy * (head - i) - oy); x.fillRect(tx0, ty0, 1, 1); if (i < tail * 0.5) { x.globalAlpha = a * 0.45; x.fillRect(tx0, ty0 + 1, 1, 1); } }
      const hx = Math.round(s.x0 + s.dx * head - ox), hy = Math.round(s.y0 + s.dy * head - oy);
      if (s.t < s.fly + 0.2) { x.globalAlpha = fade; x.fillStyle = '#ffffff'; x.fillRect(hx - 1, hy, 3, 1); x.fillRect(hx, hy - 1, 1, 3); }
      else { const tw = 0.55 + 0.45 * Math.sin(s.t * 9); x.globalAlpha = fade * tw; x.fillStyle = '#fff6c0'; x.fillRect(hx - 2, hy, 5, 1); x.fillRect(hx, hy - 2, 1, 5); x.globalAlpha = fade * tw * 0.35; x.fillRect(hx - 1, hy - 1, 3, 3); }
      for (let i = 0; i < 6; i++) { const r = (i * 37 % 100) / 100 * head, a = fade * (0.3 + 0.7 * Math.max(0, Math.sin(s.t * 6 + i * 1.7))); x.globalAlpha = a * 0.7; x.fillStyle = '#fff0a0'; x.fillRect(Math.round(s.x0 + s.dx * r - ox + (i % 3 - 1)), Math.round(s.y0 + s.dy * r - oy + (i % 2 ? 2 : -2)), 1, 1); }
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  }

  // ---------- Takt ----------
  let last = 0, slow = 0, errN = 0, off = false, ms = 0, seasonC = 0;
  function tick(rdt) {
    const S = G.S; if (S !== curS) { curS = S; seasonC = SIM.season(); ducks = []; ponds = []; puffs = []; flies = []; feeds = []; crumbs = []; rb = null; star = null; wKey = ''; M(); }
    const V = G.view, gdt = (G.paused || G.held) ? 0 : rdt * (S.speed || 1), hour = S.time * 24, season = seasonC, rain = (S.rainT || 0) > 0, dl = SIM.dayLight();
    const k = SIM.occVer + ':' + S.ring + ':' + S.b.length; scanT -= rdt; if (k !== wKey || scanT <= 0) { wKey = k; scanT = 8; scan(); }
    duckTick(gdt, dl.dark, season); feedTick(gdt, hour, rain); snowTick(gdt, season);
    fogTick(rdt, gdt, hour, V.cam, V.VW, V.VH, season, rain); fliesTick(rdt, hour, V.cam, V.VW, V.VH, season, rain);
    // Regenbogen nach Regen (selten, 30–60 s)
    if (wasRain && !rain && dl.dark < 0.25 && hour > 7 && hour < 18.5 && Math.random() < 0.4 && !rb) rainbowStart();
    if (!wasRain && rain) { const m = M(); if (m) m.wk.rain++; } wasRain = rain;
    if (rb) { if (!G.paused) rb.t += rdt; if (rb.t > rb.dur || dl.dark > 0.5) { rb = null; rbImg = null; } }
    // Sternschnuppe in klaren Nächten
    starCool -= rdt; if (star) { star.t += rdt; if (star.t > star.life) star = null; }
    else if (starCool <= 0 && dl.dark > 0.85 && !rain && (S.wet || 0) < 0.35 && !G.paused && Math.random() < rdt / 70 && document.visibilityState !== 'hidden') { starStart(); starCool = 25; }
    slow -= rdt; if (slow <= 0) { slow = 0.5; seasonC = SIM.season(); gzTick(); gzBtnUpd(); wrapMenu(); }
    if (foto.on) { try { if (window.ui && ui.open) { ui.close(); } G.hold(true); G.unselect && G.unselect(); } catch (e) { /* egal */ } }
  }
  function loop(ts) {
    requestAnimationFrame(loop); const rdt = Math.min(0.1, (ts - last) / 1000 || 0); last = ts;
    if (window.FOTO && FOTO.rechnet) return;   /* 34-HD: Foto rechnet – zeichne() kommt am Ende einmal */
    if (off || !window.G || !G.S || !G.view || !window.SIM || !SIM.S || !A()) return; if (!ensureCanvas()) return;
    const t0 = performance.now(); try { tick(rdt); if (window.FOTO && FOTO.mitZeit) FOTO.mitZeit(() => draw(rdt)); else draw(rdt); /* 34-HD */ } catch (e) { if (errN++ < 3) console.warn('MOMENTE', e); } ms = ms * 0.95 + (performance.now() - t0) * 0.05;
  }
  addEventListener('resize', () => { if (foto.on) drawFrame(); });
  addCss(); hookEvents(); if (!wrapMenu()) { let n = 0; const iv = setInterval(() => { if (wrapMenu() || ++n > 40) clearInterval(iv); }, 250); }
  setTimeout(() => requestAnimationFrame(loop), 0);

  // ---------- Schnittstelle (auch für Tests) ----------
  window.MOMENTE = {
    zeichne() { if (ensureCanvas()) draw(0); return cv; }, get kf() { return kfein; },   /* 34-HD: Foto (foto.js) – Enten, Schneemänner, Regenbogen … in Foto-Größe */
    get state() { return { ducks: ducks.length, ponds: ponds.length, puffs: puffs.length, flies: flies.length, rb: !!rb, star: star ? { t: star.t } : null, feeds: feeds.length, crumbs: crumbs.length, sm: (M() || {}).sm, foto: foto.on, gz: (M() || {}).gz }; },
    force(kind) {
      if (kind === 'rainbow') return !!rainbowStart(); if (kind === 'star') return !!starStart(); if (kind === 'snow') return (G.S.snow || 0) >= 0.3 ? buildSnowman(true) : null;   // 28-WINTER
      if (kind === 'gazette') { const i = gzMake(); gzBtnUpd(); return i; } if (kind === 'wish') return wishCard(); return null;
    },
    starPoint() { if (!star) return null; const V = G.view, q = Math.min(1, star.t / star.fly) * star.L * 0.7; return [(star.x0 + star.dx * q - V.cam.x) * V.SCALE, (star.y0 + star.dy * q - V.cam.y) * V.SCALE]; },
    feed(p) { const pd = ponds[0]; if (!pd || !p) return false; const [x, y] = tileCenter(pd.good[0]); p._moFeed = SIM.clockT; feeds.push({ p, wx: x, wy: y, pond: pd.id, t: 0, dur: 9, nx: 0 }); const m = M(); if (m) m.wk.feed++; return true; },
    get ponds() { return ponds.map(p => ({ id: p.id, n: p.tiles.length, t: p.good.slice(0, 4) })); },
    get ms() { return +ms.toFixed(3); }, get off() { return off; }, set off(v) { off = !!v; if (cv) cv.style.display = off ? 'none' : ''; },
    gazette: gzOpen, foto: { on: fotoOn, off: fotoOff, save: fotoSave, get active() { return foto.on; } }, wish: wishCard,
  };
})();
