// viertel.js – Viertel mit Namen und Holzschild
// Gleichartige Gebäude nahe beieinander bilden automatisch ein Viertel (Wohnen, Läden, Freizeit, Industrie, Höfe, Öffentliches).
// Name aus einem Pool (englisch, 80er-Kleinstadt), am Eingang ein Holzschild; Tipp aufs Schild → umbenennen.
// Speicher: S.flags.viertel = { [Anker-Gebäude-ID]: { n: Name, c: Art, own: 1 wenn vom Spieler benannt } }
// API: window.VIERTEL = { list(), of(buildingId), rename(id, name) }
(() => {
  const POOL = {
    wohnen: ['Maple Row', 'Elm Court', 'Willow Heights', 'Rosewood Lane', 'Cedar Park', 'Birch Hollow', 'Lilac Gardens', 'Ivy Terrace', 'Primrose Close', 'Hazel Grove', 'Juniper Way', 'Orchard View'],
    laeden: ['Main Street', 'Market Square', 'Merchant’s Row', 'High Street', 'Bargain Lane', 'Penny Lane', 'Shopkeeper’s Walk', 'Golden Arcade', 'Corner Market', 'Bazaar Row', 'Old Town Mall'],
    freizeit: ['Fairground Lane', 'Neon Boulevard', 'Jukebox Alley', 'Arcade Row', 'Starlight Strip', 'Carousel Corner', 'Funfair Walk', 'Disco Mile', 'Popcorn Plaza', 'Moonlight Promenade'],
    industrie: ['Ironworks District', 'Foundry Row', 'Millstone Yard', 'Copperfield Works', 'Sawdust Flats', 'Anvil Lane', 'Steamgate', 'Brickyard End', 'Cogwheel Corner', 'Smokestack Row'],
    hoefe: ['Harvest Fields', 'Clover Acres', 'Haystack Hollow', 'Barnyard Bend', 'Sunny Meadows', 'Wheatfield Way', 'Pumpkin Patch', 'Cornrow Farms', 'Apple Hill', 'Goose Green'],
    oeffentlich: ['Civic Center', 'Town Hall Square', 'Lantern Plaza', 'Council Green', 'Founders’ Square', 'Liberty Place', 'Fogwick Commons', 'Clocktower Square', 'Bell Square', 'Heritage Row'],
  };
  const CATMAP = { living: 'wohnen', farm: 'hoefe', shops: 'laeden', food: 'laeden', fun: 'freizeit', services: 'industrie', industry: 'industrie', public: 'oeffentlich' };
  const MIN = { wohnen: 3, laeden: 3, freizeit: 3, industrie: 2, hoefe: 2, oeffentlich: 3 };
  const ART = { de: { wohnen: 'Wohnviertel', laeden: 'Einkaufsviertel', freizeit: 'Vergnügungsviertel', industrie: 'Gewerbeviertel', hoefe: 'Bauernland', oeffentlich: 'Stadtzentrum' }, en: { wohnen: 'Residential', laeden: 'Shopping', freizeit: 'Entertainment', industrie: 'Industry', hoefe: 'Farmland', oeffentlich: 'Civic' } };
  const L = () => (window.LANG === 'en' ? 'en' : 'de');
  let catOf = null, cache = [], byB = {}, key = '';
  function cats() { if (catOf) return catOf; catOf = {}; for (const c of (window.G && G.CATS) || []) for (const t of c.items) if (CATMAP[c.id]) catOf[t] = CATMAP[c.id]; delete catOf.wohnwagen; delete catOf.feld; return catOf; }   // Wohnwagen haben schon ihren Trailerpark
  const S = () => window.G && G.S;
  function store() { const s = S(); s.flags.viertel = s.flags.viertel || {}; return s.flags.viertel; }
  function gap(a, b) { const da = SIM.DB(a), db = SIM.DB(b); const gx = Math.max(0, b.x - (a.x + da.w), a.x - (b.x + db.w)), gy = Math.max(0, b.y - (a.y + da.h), a.y - (b.y + db.h)); return Math.max(gx, gy); }
  function rebuild() {
    const s = S(); if (!s) return; const C = cats(), bs = s.b.filter(b => C[b.t] && !b.closed), n = bs.length, par = bs.map((_, i) => i);
    const find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (C[bs[i].t] === C[bs[j].t] && gap(bs[i], bs[j]) <= 2) par[find(i)] = find(j);
    const groups = {}; bs.forEach((b, i) => { (groups[find(i)] = groups[find(i)] || []).push(b); });
    const st = store(), used = new Set(Object.values(st).map(v => v.n)), out = [], seen = new Set(); byB = {};
    for (const g of Object.values(groups)) {
      const c = C[g[0].t]; if (g.length < MIN[c]) continue;
      const anchor = Math.min(...g.map(b => b.id)); seen.add(String(anchor));
      if (!st[anchor] || st[anchor].c !== c) { const pool = POOL[c], h = anchor * 7 + 3; let nm = null; for (let k = 0; k < pool.length; k++) { const q = pool[(h + k) % pool.length]; if (!used.has(q)) { nm = q; break; } } nm = nm || pool[h % pool.length] + ' ' + (anchor % 9 + 2); st[anchor] = { n: nm, c }; used.add(nm); }
      // Schild: an der Tür, die der Mitte des Viertels am nächsten liegt
      let mx = 0, my = 0; for (const b of g) { const d = SIM.DB(b); mx += b.x + d.w / 2; my += b.y + d.h / 2; } mx /= g.length; my /= g.length;
      let best = null, bd = 1e9; for (const b of g) { const dr = SIM.doorOf(b), dd = Math.hypot(dr[0] - mx, dr[1] - my); if (dd < bd) { bd = dd; best = dr; } }
      const v = { id: anchor, name: st[anchor].n, cat: c, art: ART[L()][c], buildings: g.map(b => b.id), center: [mx, my], sign: best, own: !!st[anchor].own };
      out.push(v); for (const b of g) byB[b.id] = v;
    }
    for (const k in st) if (!seen.has(k) && !st[k].own) delete st[k];   // aufgelöste Viertel vergessen (selbst benannte bleiben gemerkt)
    cache = out;
  }
  function check() { const s = S(); if (!s || !window.SIM) return; const k = s.b.length + ':' + SIM.occVer + ':' + s.b.reduce((n, b) => n + (b.closed ? 1 : 0), 0); if (k !== key) { key = k; rebuild(); } }

  // ---------- Schilder (DOM über der Karte) ----------
  let layer = null; const els = {};
  function css() {
    if (document.getElementById('vt-css')) return; const st = document.createElement('style'); st.id = 'vt-css';
    st.textContent = '#vt-layer{position:fixed;left:0;top:0;width:0;height:0;z-index:6;pointer-events:none}'
      + '.vt-s{position:absolute;transform:translate(-50%,-100%);pointer-events:auto;cursor:pointer;display:flex;flex-direction:column;align-items:center;user-select:none}'
      + '.vt-b{background:linear-gradient(#b8844a,#9a6a32);color:#fff3c8;border:2px solid #3a2210;border-radius:3px;padding:1px 7px 2px;font:14px/1.1 Jx,Px,monospace;white-space:nowrap;box-shadow:0 2px 0 rgba(30,15,5,.5);text-shadow:0 1px 0 #3a2210}'
      + '.vt-p{width:4px;height:9px;background:#3a2210}'
      + '#vt-card{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);width:min(90vw,360px);z-index:66;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px #5a3010,0 6px 0 2px rgba(45,22,6,.4);padding:10px 14px 12px;color:var(--ink,#4a2a12);font:19px/1.1 Jx,Px,monospace}'
      + '#vt-card h3{margin:0 0 4px;font-size:22px;font-weight:400;color:var(--brass-hi,#7a4a10)}#vt-card input{width:100%;box-sizing:border-box;font:inherit;padding:6px 8px;margin:6px 0 10px;border:2px solid #8a5228;border-radius:6px;background:#fffaf0;color:inherit}#vt-card .r{display:flex;gap:8px;justify-content:flex-end}#vt-card button{min-height:40px;min-width:90px;font-family:inherit}';
    document.head.appendChild(st);
  }
  function rename(id, name) { const st = store(); if (!st[id]) return false; name = String(name || '').trim().slice(0, 28); if (!name) return false; st[id].n = name; st[id].own = 1; key = ''; check(); return true; }
  function openCard(v) {
    css(); const old = document.getElementById('vt-card'); if (old) old.remove(); const c = document.createElement('div'); c.id = 'vt-card'; const en = L() === 'en';
    c.innerHTML = '<h3>' + v.art + ' · ' + v.buildings.length + (en ? ' buildings' : ' Gebäude') + '</h3><div>' + (en ? 'Name of this district:' : 'Name dieses Viertels:') + '</div><input maxlength="28"><div class="r"><button class="vt-n">' + (en ? 'Cancel' : 'Abbrechen') + '</button><button class="pri vt-y">OK</button></div>';
    document.body.appendChild(c); const inp = c.querySelector('input'); inp.value = v.name; c.addEventListener('pointerdown', e => e.stopPropagation());
    c.querySelector('.vt-n').onclick = () => c.remove(); c.querySelector('.vt-y').onclick = () => { rename(v.id, inp.value); c.remove(); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { rename(v.id, inp.value); c.remove(); } e.stopPropagation(); });
  }
  let lastT = 0;
  function tick(t) {
    requestAnimationFrame(tick); if (t - lastT < 120) return; lastT = t;
    const s = S(), V = window.G && G.view; if (!s || !V || !V.toScreen) return; check(); css();
    if (!layer) { layer = document.createElement('div'); layer.id = 'vt-layer'; document.body.appendChild(layer); }
    const sc = V.SCALE, show = sc <= 4.5 && !G.ghost && !G.tool && !(window.STORY && STORY.showing), alive = new Set();
    for (const v of cache) {
      alive.add(v.id); let e = els[v.id];
      if (!e) { e = els[v.id] = document.createElement('div'); e.className = 'vt-s'; e.innerHTML = '<div class="vt-b"></div><div class="vt-p"></div>'; e.onclick = ev => { ev.stopPropagation(); const cur = cache.find(x => x.id === v.id); if (cur) openCard(cur); }; e.addEventListener('pointerdown', ev => ev.stopPropagation()); layer.appendChild(e); }
      const b = e.firstChild; if (b.textContent !== v.name) b.textContent = v.name;
      const [sx, sy] = V.toScreen(v.sign[0] * 16 + 8, v.sign[1] * 16 + 8, 0), X = (sx - V.cam.x) * sc, Y = (sy - V.cam.y) * sc;
      const vis = show && X > -80 && Y > 0 && X < innerWidth + 80 && Y < innerHeight + 40; e.style.display = vis ? '' : 'none'; if (vis) { e.style.left = Math.round(X) + 'px'; e.style.top = Math.round(Y) + 'px'; }
    }
    for (const k in els) if (!alive.has(+k)) { els[k].remove(); delete els[k]; }
  }
  requestAnimationFrame(tick);
  window.VIERTEL = { list() { check(); return cache.slice(); }, of(bid) { check(); return byB[bid] || null; }, rename, refresh() { key = ''; check(); }, POOL };
})();
