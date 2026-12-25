// PCFENSTER (22.12.): Nur am PC (Maus + Fenster ≥ 1024 px breit). Handy/Tablet-Touch bleibt unverändert.
// 1. Baumenü bleibt beim Bauen offen (Gebäude wählen → platzieren → nächstes), zu nur mit ✕ oder Esc. Bau-Leiste + Kamera weichen dem Menü aus.
// 2. Alle Fenster (Tafeln, Karten, Dialoge) an der Titelzeile verschiebbar – ersetzt den alten r29-Block in ui.js (nur #sheet/#sfb-panel).
// 3. Größe ändern am Griff unten rechts (Mindest-/Höchstgröße, Inhalt scrollt). Lage + Größe je Fenster-Art gemerkt; Doppelklick auf Titel = Standard.
// Regeln: nie aus dem Bildschirm, nie dauerhaft über Pause/Tempo-Leiste oder Lupe/Glocke-Leiste (finder.js LRAIL). Esc: erst Bau-Schatten weg, dann oberstes Fenster zu.
(() => {
  const $ = id => document.getElementById(id);
  const PC = () => matchMedia('(pointer: fine)').matches && innerWidth >= 1024;
  const KEY = 'fogwick_pcwin', OLD = 'fogwick_winpos', M = 6, MINW = 300, MINH = 200;
  const WINS = ['sheet', 'sfb-panel', 'fi-card', 'nx-card', 'kdlg', 'k2brief', 'rp-card', 'bs-card', 'gb-card'];
  // PCKONTEXT: kleine Welt-Karten (Blase/Ereignis, Gebäude, Person, Fläche, Weg, Wunsch) öffnen am Klickpunkt und merken keine Lage
  const SMALL_IDS = ['rp-card', 'bs-card', 'gb-card', 'tippwahl', 'vt-menu'], SMALL_SHEET = ['binfo', 'file', 'fl', 'roadw', 'mowish', 'grp', 'expand'];
  const isSmall = el => !!el && (SMALL_IDS.includes(el.id) || (el.id === 'sheet' && window.ui && SMALL_SHEET.includes(ui.open)));
  const load = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o) return o; } catch (e) { /* egal */ }
    const n = {}; try { const a = JSON.parse(localStorage.getItem(OLD) || '{}'); for (const k in a) if (Array.isArray(a[k])) n[k === 'ankunft' ? 'sfb-panel' : 'sheet:' + k] = { x: a[k][0], y: a[k][1] }; } catch (e) { /* egal */ } return n; };   // alte r29-Lagen übernehmen
  const store = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* egal */ } };
  let DB = load();
  const vis = el => !!el && !el.hidden && el.isConnected && el.getClientRects().length > 0 && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';
  const kindOf = el => el.id === 'sheet' ? 'sheet:' + ((window.ui && ui.open) || 'x') : el.id;
  const isBuild = el => !!el && el.id === 'sheet' && window.ui && ui.open === 'build';
  const PROPS = ['left', 'top', 'right', 'bottom', 'transform', 'translate', 'margin', 'width', 'height', 'max-width', 'max-height', 'min-width', 'min-height'];
  const setI = (el, k, v) => el.style.setProperty(k, v, 'important');
  const reset = el => { for (const k of PROPS) el.style.removeProperty(k); el.classList.remove('pcf-sized'); delete el.dataset.pcf; };

  // ---------- Sperrflächen: Kopfleiste (Pause/Tempo, Zähler) + linke Knopf-Leiste (Lupe, Glocke, Zeitung, Fall-Tafel) ----------
  const blocks = () => { const o = [];
    const add = e => { if (!vis(e)) return; const r = e.getBoundingClientRect(); if (r.width > 2 && r.height > 2) o.push(r); };
    const top = $('top'); if (top) for (const c of top.children) add(c);
    for (const id of ['speed', 'fi-btn', 'nw-bell', 'mo-gzb', 'k2fb', 'aksheet' /* 32-FIX: angeheftete Akte als Seitenleiste */]) add($(id));
    { const pn = $('kpins'); if (vis(pn)) add(pn); }   // 28-LINKS: angeheftete Personen bleiben bei offenem Fenster sichtbar – nicht überdecken
    try { const L = window.LRAIL && LRAIL.base(); if (L) o.push({ left: L.L - 2, top: L.T - 2, right: L.L + 52, bottom: L.T + LRAIL.STEP + 52 }); } catch (e) { /* egal */ }   // Lupe + Glocke: fester Platz, auch wenn sie gerade versteckt sind
    return o; };
  const hit = (a, b) => a.x < b.right && a.x + a.w > b.left && a.y < b.bottom && a.y + a.h > b.top;
  // Rechteck {x,y,w,h} → in den Bildschirm + aus den Sperrflächen schieben (kleinster Weg)
  function fit(p) {
    const W = innerWidth, H = innerHeight;
    p.w = Math.min(p.w, W - 2 * M); p.h = Math.min(p.h, H - 2 * M);
    const inside = q => { q.x = Math.max(M, Math.min(W - q.w - M, q.x)); q.y = Math.max(M, Math.min(H - q.h - M, q.y)); return q; };
    inside(p); const B = blocks();
    for (let n = 0; n < 6; n++) { const b = B.find(r => hit(p, r)); if (!b) break;
      const c = [{ x: b.right + M, y: p.y }, { x: b.left - p.w - M, y: p.y }, { x: p.x, y: b.bottom + M }, { x: p.x, y: b.top - p.h - M }]
        .map(q => ({ ...q, w: p.w, h: p.h })).filter(q => q.x >= M && q.y >= M && q.x + q.w <= W - M && q.y + q.h <= H - M && !B.some(r => hit(q, r)));
      if (!c.length) { const d = { ...p, y: b.bottom + M }; d.h = Math.max(MINH, Math.min(d.h, H - d.y - M)); Object.assign(p, inside(d)); continue; }   // kein freier Platz: unter die Leiste, notfalls kleiner
      c.sort((a, z) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(z.x - p.x, z.y - p.y)); Object.assign(p, c[0]); }
    return p; }
  // Lage/Größe aufs Fenster legen
  function put(el, p, sized) {
    setI(el, 'left', Math.round(p.x) + 'px'); setI(el, 'top', Math.round(p.y) + 'px'); setI(el, 'right', 'auto'); setI(el, 'bottom', 'auto'); setI(el, 'transform', 'none'); setI(el, 'translate', 'none'); setI(el, 'margin', '0');
    if (sized) { setI(el, 'width', Math.round(p.w) + 'px'); setI(el, 'height', Math.round(p.h) + 'px'); setI(el, 'max-width', 'none'); setI(el, 'max-height', 'none'); setI(el, 'min-width', '0'); setI(el, 'min-height', '0'); el.classList.add('pcf-sized'); }
    el.dataset.pcf = '1'; }
  const rectOf = el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
  // gespeicherte Lage anwenden (beim Öffnen / Wechsel der Fenster-Art)
  function apply(el) {
    if (!el) return; if (!PC()) { if (el.dataset.pcf) reset(el); el._pcfK = null; return; }
    if (!vis(el)) { el._pcfK = null; return; }
    const k = kindOf(el); if (el._pcfK === k && !el._pcfDirty) { if (el.dataset.pcf && el._pcfS && !el.classList.contains('pcf-sized')) el.classList.add('pcf-sized'); return; }   // #sheet setzt className neu → Klasse nachziehen
    el._pcfK = k; el._pcfDirty = false; reset(el); const s = isSmall(el) ? null : DB[k]; /* PCKONTEXT: kleine Karten ohne gemerkte Lage */ if (!s) { el._pcfS = false; return; }
    const r = rectOf(el), p = fit({ x: s.x, y: s.y, w: s.w || r.w, h: s.h || r.h }); el._pcfS = !!(s.w && s.h); put(el, p, el._pcfS); }
  const save = el => { if (isSmall(el)) return; const k = kindOf(el), r = rectOf(el), o = { x: Math.round(r.x), y: Math.round(r.y) }; if (el._pcfS) { o.w = Math.round(r.w); o.h = Math.round(r.h); } DB[k] = o; store(DB); };

  // ---------- Ziehen (Titel) + Größe (Griff) ----------
  const NOGRAB = 'button,input,textarea,select,a,label,[contenteditable="true"],.card,.tab,.cards,.pcf-grip';
  const TITLE = { sheet: ':scope > h2, .bm-top', 'sfb-panel': 'h2', 'fi-card': ':scope > :first-child', 'nx-card': 'h2, h3', kdlg: '.kd-l', k2brief: 'h2, h3' };
  const winOf = t => { for (const id of WINS) { const w = $(id); if (w && w.contains(t)) return w; } return null; };
  const onTitle = (w, e) => { const t = e.target; if (t.closest && t.closest(NOGRAB)) return false; const sel = TITLE[w.id]; if (sel) for (const h of w.querySelectorAll(sel)) if (h.contains(t)) return true;
    const r = w.getBoundingClientRect(); return e.clientY - r.top < 30; };   // sonst: oberster Streifen des Fensters
  let drag = null, eatClick = false;
  addEventListener('pointerdown', e => { if (!PC() || e.button !== 0) return; const t = e.target;
    if (t.classList && t.classList.contains('pcf-grip')) { const w = t._win; if (!w || !vis(w)) return; const r = rectOf(w); drag = { el: w, rs: 1, sx: e.clientX, sy: e.clientY, r, moved: false }; e.preventDefault(); e.stopPropagation(); return; }
    const w = winOf(t); if (!w || !vis(w) || !onTitle(w, e)) return;
    const r = rectOf(w); drag = { el: w, rs: 0, sx: e.clientX, sy: e.clientY, r, moved: false }; e.preventDefault(); }, true);
  addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy; if (!drag.moved && Math.hypot(dx, dy) < 4) return; drag.moved = true; document.body.classList.add('pcf-drag');
    const W = innerWidth, H = innerHeight, r = drag.r, el = drag.el;
    if (drag.rs) { const w = Math.max(MINW, Math.min(W - r.x - M, r.w + dx)), h = Math.max(MINH, Math.min(H - r.y - M, r.h + dy)); el._pcfS = true; put(el, { x: r.x, y: r.y, w, h }, true); }
    else { const x = Math.max(M, Math.min(W - r.w - M, r.x + dx)), y = Math.max(M, Math.min(H - r.h - M, r.y + dy)); put(el, { x, y, w: r.w, h: r.h }, el._pcfS); }   // beim Ziehen frei (auch kurz über Leisten), erst beim Loslassen wird ausgewichen
    grips(); }, true);
  const up = () => { if (!drag) return; const d = drag; drag = null; document.body.classList.remove('pcf-drag'); if (!d.moved) return; eatClick = true; setTimeout(() => { eatClick = false; }, 0);
    const el = d.el, p = fit(rectOf(el)); put(el, p, el._pcfS); el._pcfK = kindOf(el); save(el); grips(); };
  addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  addEventListener('click', e => { if (eatClick) { eatClick = false; e.stopPropagation(); e.preventDefault(); } }, true);   // nach dem Ziehen kein „Weiter“-Klick im Dialog
  addEventListener('dblclick', e => { if (!PC()) return; const w = winOf(e.target); if (!w || !onTitle(w, e)) return; const k = kindOf(w); delete DB[k]; store(DB); reset(w); w._pcfS = false; w._pcfK = k; grips(); e.preventDefault(); }, true);

  // ---------- Griffe unten rechts (eigene Knöpfe über dem Fenster, damit Neuzeichnen des Inhalts sie nicht löscht) ----------
  const GR = {};
  function grips() { for (const id of WINS) { const w = $(id); let g = GR[id]; const show = PC() && vis(w) && !(id === 'kdlg' && w.classList.contains('ghost'));
    if (!show) { if (g) g.hidden = true; continue; }
    if (!g) { g = GR[id] = document.createElement('div'); g.className = 'pcf-grip'; g.title = document.documentElement.lang === 'en' ? 'Drag to resize' : 'Ziehen = Größe ändern'; document.body.appendChild(g); }
    g._win = w; const r = w.getBoundingClientRect(), z = parseInt(getComputedStyle(w).zIndex, 10) || 20;
    g.hidden = false; g.style.left = Math.round(r.right - 22) + 'px'; g.style.top = Math.round(r.bottom - 22) + 'px'; g.style.zIndex = z + 1; } }

  // ---------- Baumenü bleibt offen: Platz rechts für Bau-Leiste + Kamera ----------
  const menuLeft = () => { const s = $('sheet'); if (!PC() || !isBuild(s) || !vis(s)) return innerWidth; const r = s.getBoundingClientRect(); return r.left > innerWidth * 0.4 ? r.left : innerWidth; };
  window.PCF = { on: PC, keepBuild: () => PC() && isBuild($('sheet')) && vis($('sheet')), rightEdge: menuLeft };
  function room() { const L = menuLeft(), rw = Math.max(0, innerWidth - L), b = document.body; if (!b) return;
    b.classList.toggle('pcf-bm', rw > 0); b.style.setProperty('--pcf-rw', rw + 'px'); }

  // ---------- Esc: erst Bau-Schatten/Werkzeug weg, dann oberstes Fenster zu ----------
  addEventListener('keydown', e => { if (e.key !== 'Escape' || !PC() || e.defaultPrevented) return;
    const G = window.G; if (G && (G.ghost || G.tool) && window.ui && ui.endPlacing) { ui.endPlacing(); e.preventDefault(); return; }
    if (e.target && e.target.matches && e.target.matches('input,textarea') && e.target.value && !winOf(e.target)) return;
    const open = WINS.map($).filter(w => vis(w)); if (!open.length) return;
    open.sort((a, b) => (parseInt(getComputedStyle(b).zIndex, 10) || 0) - (parseInt(getComputedStyle(a).zIndex, 10) || 0) || (a.compareDocumentPosition(b) & 4 ? 1 : -1));
    const w = open[0], x = w.querySelector(':scope > .x, #sx, .x, .rp-n, [data-close], button[aria-label="' + (document.documentElement.lang === 'en' ? 'Close' : 'Schließen') + '"]');
    if (w.id === 'sheet' && window.ui) { ui.close(); e.preventDefault(); return; }
    if (x) { x.click(); e.preventDefault(); } });

  // ---------- PCKONTEXT: kleine Karten wie ein Rechtsklick-Menü direkt am Klickpunkt ----------
  // Merkt den letzten Klick in die Welt (Spielfläche oder Tipp-Flächen der Blasen). Öffnet danach (≤ 1,5 s) eine kleine Karte,
  // steht sie neben dem Zeiger: Objekt bleibt frei, Hauptknopf so nah wie möglich am Zeiger, im Bildschirm, nicht über Kopf- oder Lupen-Leiste.
  let P = null;
  const WORLD = '#game, [id$="-layer"], [id$="-layer"] *, .rp-h';
  addEventListener('pointerdown', e => { if (!PC() || e.button !== 0) return; const t = e.target; if (t && t.matches && t.matches(WORLD)) P = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
  const sigOf = el => { const h = el.querySelector('h2, h3, b, .ttl'); return (el.id === 'sheet' ? (window.ui && ui.open) + '|' : '') + (h ? h.textContent.slice(0, 40) : ''); };
  const mainBtn = el => el.querySelector('button.pri:not([disabled])') || el.querySelector('button.pri') || [...el.querySelectorAll('button')].filter(b => !b.matches('.x, #sx') && b.getClientRects().length).pop() || null;
  // Fläche des angeklickten Objekts: Gebäude unter dem Zeiger (Grundfläche + Höhe wie lagePos in ui.js), sonst kleines Feld um den Zeiger (Blase, Person)
  function objBox(cx, cy) {
    let o = { l: cx - 38, t: cy - 52, r: cx + 38, b: cy + 32 };
    try { const G = window.G, S = G && G.S; if (!S || !G.clientOf || !window.SIM || !SIM.PD) return o; let best = null, ba = 1e12;
      for (const b of S.b) { const d = SIM.PD(b.t); if (!d || G.BDEF[b.t] && (G.BDEF[b.t].paint || G.BDEF[b.t].paintObj)) continue;
        const pts = [[0, 0, 0], [d.w, 0, 0], [0, d.h, 0], [d.w, d.h, 0], [d.w / 2, d.h / 2, 16 + Math.max(d.w, d.h) * 10]].map(([i, j, z]) => G.clientOf((b.x + i) * 16, (b.y + j) * 16, z));
        const q = { l: Math.min(...pts.map(p => p[0])), r: Math.max(...pts.map(p => p[0])), t: Math.min(...pts.map(p => p[1])), b: Math.max(...pts.map(p => p[1])) };
        if (cx < q.l || cx > q.r || cy < q.t || cy > q.b) continue; const a = (q.r - q.l) * (q.b - q.t); if (a < ba && a < innerWidth * innerHeight * 0.3) { ba = a; best = q; } }
      if (best) o = { l: Math.min(o.l, best.l), t: Math.min(o.t, best.t), r: Math.max(o.r, best.r), b: Math.max(o.b, best.b) }; } catch (e) { /* egal */ }
    return o; }
  function anchor(el) {
    el.classList.add('pcf-anc');   // schmale Kartenbreite zuerst, dann messen
    const r0 = el.getBoundingClientRect(), b = mainBtn(el), br = b && b.getBoundingClientRect();
    const w = r0.width, h = r0.height, bx = br ? br.left + br.width / 2 - r0.left : w / 2, by = br ? br.top + br.height / 2 - r0.top : h - 30, cx = P.x, cy = P.y, GAP = 12, O = objBox(cx, cy);
    const cand = [{ x: O.r + GAP, y: cy - by }, { x: O.l - GAP - w, y: cy - by }, { x: cx - bx, y: O.b + GAP }, { x: cx - bx, y: O.t - GAP - h },
      { x: O.r + GAP, y: O.t - GAP - h + 40 }, { x: O.l - GAP - w, y: O.b + GAP - 40 }];
    let best = null, bd = 1e9;
    for (const c of cand) { const q = fit({ x: c.x, y: c.y, w, h }); q.w = w; q.h = h;
      const cover = q.x < O.r && q.x + q.w > O.l && q.y < O.b && q.y + q.h > O.t;   // Objekt nie verdecken
      const d = Math.hypot(q.x + bx - cx, q.y + by - cy) + (cover ? 300 + 5000 * (Math.min(q.x + q.w, O.r) - Math.max(q.x, O.l)) * (Math.min(q.y + q.h, O.b) - Math.max(q.y, O.t)) / Math.max(1, (O.r - O.l) * (O.b - O.t)) : 0); if (d < bd) { bd = d; best = q; } }
    el.style.setProperty('--pcf-ax', Math.round(best.x) + 'px'); el.style.setProperty('--pcf-ay', Math.round(best.y) + 'px'); el.classList.add('pcf-anc');
    el._ancD = Math.round(br ? Math.hypot(best.x + bx - cx, best.y + by - cy) : -1); el._ancO = O;   // Abstand Zeiger → Hauptknopf (Test)
  }
  function ctx() {
    const now = performance.now();
    for (const id of [...SMALL_IDS, 'sheet']) { const el = $(id); if (!el) continue;
      if (!PC() || !vis(el) || !isSmall(el)) { if (el.classList.contains('pcf-anc')) el.classList.remove('pcf-anc'); el._ancSig = null; continue; }
      const sig = sigOf(el), fresh = P && now - P.t < 1500 && P.t !== el._ancP;
      if (fresh && sig !== el._ancSig) { for (const k of PROPS) el.style.removeProperty(k); el.classList.remove('pcf-sized'); delete el.dataset.pcf; el._pcfS = false;
        el._ancP = P.t; el._ancSig = sig; anchor(el); grips(); }
      else if (el._ancSig && !el.classList.contains('pcf-anc')) el.classList.add('pcf-anc');   // #sheet setzt className neu → Anker halten
    } }
  window.PCF.ctxTick = ctx; window.PCF._fit = fit; window.PCF._blocks = blocks;
  new MutationObserver(ctx).observe(document.body, { childList: true });

  // ---------- Takt ----------
  setInterval(() => { for (const id of WINS) apply($(id)); ctx(); grips(); room(); }, 150);
  { const sh = $('sheet'); if (sh) new MutationObserver(() => { apply(sh); ctx(); grips(); room(); }).observe(sh, { attributes: true, attributeFilter: ['hidden', 'class'], childList: true }); }
  addEventListener('resize', () => { for (const id of WINS) { const w = $(id); if (w && w.dataset.pcf && vis(w)) put(w, fit(rectOf(w)), w._pcfS); else if (w && !PC()) apply(w); } grips(); room(); });

  const st = document.createElement('style'); st.id = 'pcf-css'; st.textContent =
    '@media (pointer:fine) and (min-width:1024px){'
    + '#sheet>h2,#sheet .bm-top,#sfb-panel h2,#nx-card h2,#k2brief h2{cursor:move;user-select:none}'
    + '.pcf-grip{position:fixed;width:20px;height:20px;cursor:nwse-resize;touch-action:none;border-radius:0 0 10px 0;'
    + 'background:linear-gradient(135deg,transparent 0 45%,#8a5228 45% 52%,transparent 52% 62%,#8a5228 62% 69%,transparent 69% 79%,#8a5228 79% 86%,transparent 86%)}'
    + '.pcf-grip[hidden]{display:none}.pcf-grip:hover{filter:brightness(1.4)}'
    + 'body.pcf-drag,body.pcf-drag *{user-select:none!important;-webkit-user-select:none!important}'
    + '#sheet.pcf-sized,#sfb-panel.pcf-sized,#nx-card.pcf-sized,#k2brief.pcf-sized,#kdlg.pcf-sized{overflow:auto!important;box-sizing:border-box!important}'
    + '#sheet.pcf-sized>.body{flex:1 1 auto!important;min-height:0!important;overflow:auto!important}'
    + '#sheet.bm2.pcf-sized{overflow:hidden!important}#sheet.bm2.pcf-sized .cards{flex:1 1 auto!important;min-height:0!important;grid-template-columns:repeat(auto-fill,minmax(136px,1fr))!important}#sheet.bm2.pcf-sized .card{width:auto!important;justify-self:stretch!important}'   // Karten-Spalten passen sich der Breite an
    + '#fi-card.pcf-sized{overflow:hidden!important}'
    + 'html body #sheet.pcf-anc{width:min(520px,calc(100vw - 12px))!important;max-width:none!important}html body .pcf-anc,html body #sheet.pcf-anc{left:var(--pcf-ax)!important;top:var(--pcf-ay)!important;right:auto!important;bottom:auto!important;transform:none!important;translate:none!important;margin:0!important}'   // PCKONTEXT
    // Bau-Leiste mittig im freien Bereich links vom offenen Baumenü
    + 'body.pcf-bm #place.b2{left:calc((100vw - var(--pcf-rw,0px)) / 2)!important;width:min(560px,calc(100vw - var(--pcf-rw,0px) - 24px))!important;max-width:min(560px,calc(100vw - var(--pcf-rw,0px) - 24px))!important}'
    + 'body.pcf-bm #tbar{left:calc((100vw - var(--pcf-rw,0px)) / 2)!important;transform:translateX(-50%)!important;max-width:calc(100vw - var(--pcf-rw,0px) - 24px)!important}'
    + '}';
  (document.head || document.documentElement).appendChild(st);
})();
