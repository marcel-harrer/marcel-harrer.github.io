// gebiet.js – Gebietserweiterung „Der Nebel weicht“
// Die Karte ist größer als das alte Tal (44×30 → 64×44). Das alte Tal (mit seinen Ringen) bleibt das Start-Gebiet.
// Rundherum liegen Gebiete unter dichtem Nebel; man kauft sie über ein Schild am Nebelrand oder einen Tipp in den Nebel.
// API: window.GEBIET = { count(), buy(id), list(), has(id), owned(x, y), areaAt(x, y), offer(id), ter(x, y), gen(objs, startTer) }
// Speicherstand: S.gebiete = [ids]; alte Stände haben nichts → nur Start-Gebiet.
(() => {
  const OLD_W = 44, OLD_H = 30;
  const AREAS = [
    { id: 'wald', x0: 43, y0: 8, x1: 53, y1: 21, cost: 2000, sign: [44, 13], tree: 0.5, kind: ['pine', 'pine', 'pine', 'bush'],
      de: ['Waldrand', 'Hohe Fichten an der Hauptstraße nach Osten. Holz, Ruhe und Platz für die ersten neuen Häuser.'],
      en: ['Forest Edge', 'Tall spruces along the main road east. Timber, quiet and room for the first new houses.'] },
    { id: 'wiese', x0: 1, y0: 29, x1: 22, y1: 42, cost: 3500, sign: [21, 30], tree: 0.07, kind: ['bush', 'bush', 'pine', 'rock'],
      de: ['Südwiese', 'Weite, flache Wiesen entlang der Landstraße. Ideal für Felder, Höfe und Siedlungen.'],
      en: ['South Meadow', 'Wide, flat meadows along the country road. Ideal for fields, farms and housing.'] },
    { id: 'see', x0: 23, y0: 29, x1: 42, y1: 42, cost: 5000, sign: [23, 31], tree: 0.16, kind: ['pine', 'bush', 'bush', 'rock'],
      de: ['Seeufer', 'Ein stiller See im Süden. Die Leute lieben Plätze mit Blick aufs Wasser.'],
      en: ['Lakeshore', 'A quiet lake to the south. People love places with a view of the water.'] },
    { id: 'ost', x0: 54, y0: 8, x1: 62, y1: 21, cost: 7500, sign: [55, 14], tree: 0.09, kind: ['bush', 'rock', 'pine', 'bush'],
      de: ['Ostfeld', 'Offenes Land hinter dem Wald, wo die Hauptstraße die Stadt verlässt. Gut für Gewerbe.'],
      en: ['East Field', 'Open land beyond the forest where the main road leaves town. Good for business.'] },
    { id: 'bach', x0: 43, y0: 22, x1: 62, y1: 42, cost: 10000, sign: [44, 33], tree: 0.22, kind: ['pine', 'dead', 'bush', 'rock'],
      de: ['Mühlbach', 'Ein Bach schlängelt sich durchs Tal im Südosten. Viel Platz für eine große Stadt.'],
      en: ['Mill Brook', 'A brook winds through the south-east valley. Lots of room for a big town.'] },
    { id: 'huegel', x0: 43, y0: 1, x1: 62, y1: 7, cost: 15000, sign: [50, 7], tree: 0.3, kind: ['rock', 'pine', 'rock', 'dead'], lock: 2,
      de: ['Hügel mit Sternwarte', 'Oben auf dem Hügel steht eine alte Sternwarte. Was dort nachts leuchtet? Öffnet sich in Kapitel 2.'],
      en: ['Observatory Hill', 'An old observatory stands on the hilltop. What glows up there at night? Opens in chapter 2.'] },
  ];
  const BY = {}; for (const a of AREAS) BY[a.id] = a;
  const L = () => (window.LANG === 'en' ? 'en' : 'de');
  const SIMr = () => window.SIM, Sr = () => window.SIM && SIM.S;
  let grid = null, gridRef = null, gridLen = -1;
  const NONE = []; const owned = () => { const S = Sr(); return (S && Array.isArray(S.gebiete)) ? S.gebiete : NONE; };
  function rebuild() {
    const own = owned(); if (grid && own === gridRef && own.length === gridLen) return; gridRef = own; gridLen = own.length;
    const MW = SIMr() ? SIM.MW : 64, MH = SIMr() ? SIM.MH : 44; grid = new Uint8Array(MW * MH);
    for (const id of own) { const a = BY[id]; if (!a) continue; for (let y = a.y0; y <= a.y1; y++) for (let x = a.x0; x <= a.x1; x++) grid[y * MW + x] = 1; }
  }
  const has = id => owned().includes(id);
  function areaAt(x, y) { for (const a of AREAS) if (x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1) return a; return null; }
  function chapter() { const S = Sr(); return (S && S.flags && +S.flags.kapitel) || 1; }   // Kapitel-Nummer setzt story.js (S.flags.kapitel); Sternwarte ab 2
  const lockedByChapter = a => !!(a.lock && chapter() < a.lock);

  // Gelände der neuen Gebiete: Straßen-Anschlüsse, See, Bach (nur außerhalb des alten Tals; das alte Tal bleibt unverändert)
  function ter(x, y) {
    if (x < OLD_W && y < OLD_H) return null;
    // See im Seeufer
    if (((x - 33) / 5.2) ** 2 + ((y - 38) / 2.6) ** 2 <= 1) return 2;
    // Mühlbach (mit Straßenbrücke = Straße)
    if (x === 57 && y >= 23 && y !== 34) return 2;
    // Querstraße in den Süden-Osten, Bergstraße zum Hügel
    if (y === 34 && x >= 23 && x <= 62) return x === 22 ? 5 : 4;
    if (x === 50 && y >= 2 && y <= 14) return 4;
    if (x === 50 && y === 15) return 5;
    if (x === 22 && y === 34) return 5;
    return null;
  }
  // Natur der neuen Gebiete (eigener Zufall, eigene Nummern ab 5000 → alte Spielstände und gefällte Bäume bleiben gültig)
  function gen(objs, startTer, cut) {
    const MW = SIM.MW, MH = SIM.MH; let s = 98765; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    let n = 5000;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const rr = r(), k = r(); n++;
      if (x < OLD_W && y < OLD_H) continue;
      if (startTer(x, y)) continue;
      let near = false; for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (startTer(x + dx, y + dy)) near = true;
      const a = areaAt(x, y), edge = !a; const p = edge ? 0.85 : near ? a.tree * 0.25 : a.tree;
      if (rr < p && !(cut && cut[n])) { const kinds = a ? a.kind : ['pine', 'pine', 'dead', 'rock'], kind = kinds[(k * kinds.length) | 0]; objs.push({ kind, x, y, v: (k * 97 | 0) & 3, block: true, n }); }
    }
  }

  // ---------- Kaufkarte ----------
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, L() === 'en' ? ',' : '.');
  const TX = {
    de: { t: 'Neues Land', buy: 'Kaufen', later: 'Später', miss: 'Es fehlen {g} G', cap: 'Öffnet sich in Kapitel {k}', road: 'Straße führt hin', got: 'Der Nebel weicht: {n}' },
    en: { t: 'New land', buy: 'Buy', later: 'Later', miss: '{g} G missing', cap: 'Opens in chapter {k}', road: 'Road connected', got: 'The fog lifts: {n}' },
  };
  const tx = (k, o) => { let s = TX[L()][k]; for (const q in (o || {})) s = s.split('{' + q + '}').join(o[q]); return s; };
  function css() {
    if (document.getElementById('gb-css')) return; const st = document.createElement('style'); st.id = 'gb-css';
    st.textContent = '#gb-card{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 84px);width:min(92vw,400px);z-index:60;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px var(--woodD,#5a3010),inset 0 3px 0 var(--papL,#fff6dc),0 6px 0 2px rgba(45,22,6,.4),0 10px 22px rgba(30,15,5,.35);padding:8px 12px 10px;color:var(--ink,#4a2a12);font-family:Jx,Px,ui-monospace,monospace;font-size:19px;line-height:1.08;letter-spacing:.2px}'
      + '#gb-card h3{margin:0 0 4px;font-size:24px;font-weight:400;line-height:1.08;color:var(--brass-hi,#7a4a10)}#gb-card p{margin:4px 0 8px;font-size:19px;line-height:1.08}'
      + '#gb-card .gb-row{display:flex;gap:8px;justify-content:flex-end;align-items:center}#gb-card .gb-pr{margin-right:auto;font-size:21px;font-weight:400}'
      + '#gb-card button{min-height:42px;min-width:96px;font-family:inherit}#gb-card button:disabled{opacity:.5}'
      + '#gb-card .gb-miss{font-size:17px;color:var(--red,#c0392b);margin-top:4px;text-align:right}';
    document.head.appendChild(st);
  }
  // über die Knopfleiste (Menü/Kasse/Ziele/Bauen) legen, nichts überdecken
  function place(c) {
    const r = c.getBoundingClientRect(); let top = innerHeight;
    for (const id of ['dock', 'bBuild', 'bMenu', 'bMoney', 'bGoals', 'ktone']) { const e = document.getElementById(id); if (!e) continue; const d = e.getBoundingClientRect(); if (!d.width || !d.height) continue; if (d.right > r.left && d.left < r.right) top = Math.min(top, d.top); }
    const hud = document.getElementById('hud') || document.getElementById('top'), hb = hud ? hud.getBoundingClientRect().bottom : 60;
    let bottom = Math.max(10, innerHeight - top + 8); if (innerHeight - bottom - r.height < hb + 4) bottom = Math.max(10, innerHeight - r.height - hb - 4);
    c.style.bottom = bottom + 'px';
  }
  function close() { const c = document.getElementById('gb-card'); if (c) c.remove(); }
  function offer(id) {
    const a = BY[id]; if (!a || has(id)) return false; css(); close();
    const [name, desc] = a[L()], S = Sr(), gold = S ? S.gold : 0, lk = lockedByChapter(a);
    const c = document.createElement('div'); c.id = 'gb-card';
    c.innerHTML = '<h3>' + tx('t') + ': ' + name + '</h3><p>' + desc + '</p>'
      + '<div class="gb-row"><span class="gb-pr">' + (lk ? '🔒 ' + tx('cap', { k: a.lock }) : fmt(a.cost) + ' G') + '</span>'
      + '<button class="gb-n">' + tx('later') + '</button>' + (lk ? '' : '<button class="gb-y pri"' + (gold < a.cost ? ' disabled' : '') + '>' + tx('buy') + '</button>') + '</div>'
      + (!lk && gold < a.cost ? '<div class="gb-miss">' + tx('miss', { g: fmt(a.cost - gold) }) + '</div>' : '');
    document.body.appendChild(c); place(c);
    c.querySelector('.gb-n').onclick = close;
    const y = c.querySelector('.gb-y'); if (y) y.onclick = () => { if (buy(id)) close(); };
    c.addEventListener('pointerdown', e => e.stopPropagation());
    return true;
  }
  function buy(id) {
    const a = BY[id], S = Sr(); if (!a || !S || has(id) || lockedByChapter(a) || S.gold < a.cost) return false;
    if (!Array.isArray(S.gebiete)) S.gebiete = [];
    S.gebiete.push(id); rebuild();
    if (SIM.buyLand) SIM.buyLand(a.cost); else S.gold -= a.cost;
    try { window.VIEW && VIEW.lift && VIEW.lift(a); } catch (e) { /* egal */ }
    try { if (window.SND) { SND.play('aufwerten'); SND.scene && SND.scene('amb_wind', { gain: 0.7 }); setTimeout(() => { try { SND.sceneEnd && SND.sceneEnd(); } catch (e) { /* egal */ } }, 4200); } } catch (e) { /* egal */ }
    try { window.ui && ui.toast && ui.toast(tx('got', { n: a[L()][0] })); window.ui && ui.update && ui.update(); } catch (e) { /* egal */ }
    try { window.G && G.emit && G.emit('event', { type: 'gebiet', id }); } catch (e) { /* egal */ }
    return true;
  }
  window.GEBIET = {
    AREAS, OLD_W, OLD_H,
    count: () => owned().length,
    list: () => AREAS.map(a => ({ id: a.id, name: a[L()][0], desc: a[L()][1], cost: a.cost, owned: has(a.id), locked: lockedByChapter(a), box: [a.x0, a.y0, a.x1, a.y1], sign: a.sign })),
    has, buy, offer, close, areaAt, ter, gen,
    owned(x, y) { rebuild(); return grid[y * SIM.MW + x] === 1; },
    reset() { grid = null; gridRef = null; gridLen = -1; },
  };
})();
