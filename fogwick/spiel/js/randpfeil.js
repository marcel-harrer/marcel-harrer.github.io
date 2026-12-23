// Fogwick 1985 – Rand-Pfeile (window.RANDPFEIL). // PFEIL
// Liegt eine Lupe/Spur (story-k2.js), das Ziel-Funkeln der aktiven Aufgabe oder der abgesteckte Platz eines Bauantrags (bauantrag.js)
// außerhalb des Bildes, zeigt ein kleiner gezeichneter Pfeil am Bildrand hin: Lupe, Stern oder Bauplan. Tipp = Kamera fährt hin.
// Regeln: höchstens 2 Pfeile; nie über Kopfleiste, linker Leiste (finder.js LRAIL), Menü-/Bau-Leiste oder Fenstern; aus bei Szenen/Regie,
// offenen Fenstern und im Bau-Modus; leichtes Wippen, keine Toasts. Leistung: Lage wird nur 4× pro Sekunde gerechnet, gezeichnet nur bei neuer Richtung.
// Kein Speicher. Lupen und Ziele liest die Datei von den Knöpfen aus story-k2.js (._wp = Ort in der Welt), dadurch gelten deren Ausblend-Regeln mit.
(function () {
  'use strict';
  const MAXN = 2, TAKT = 250, PX = 2, N = 26, GR = N * PX, HALB = GR / 2, RAND = 6;
  const PAL = {
    lupe: { r: '#5a3010', c: '#8fd0e6', l: '#ffffff', y: '#8a5228' },
    stern: { y: '#b06a12', l: '#ffd23c', w: '#fffbd0' },
    plan: { d: '#1f3f7a', b: '#3f74c8', w: '#eaf4ff' },
  };
  const BILD = {
    lupe: ['..rrr....', '.rcccr...', 'rclcccr..', 'rclcccr..', 'rcccccr..', '.rcccr...', '..rrryy..', '......yy.', '.......yy'],
    stern: ['....y....', '...yly...', 'yyyylyyyy', 'yllllllly', '.yllwlly.', '..yllly..', '.ylyyyly.', '.yy...yy.', '.........'],
    plan: ['ddddddddd', 'dbbbwbbbd', 'dbbwbwbbd', 'dbwbbbwbd', 'dbwwwwwbd', 'dbwbbbwbd', 'dbwbwbwbd', 'dbwwwwwbd', 'ddddddddd'],
  };
  const TXT = { lupe: ['Zur Spur', 'Go to the clue'], stern: ['Zum Ziel', 'Go to the goal'], plan: ['Zum Bauantrag', 'Go to the building request'] };
  const RANG = { lupe: 0, stern: 1, plan: 2 };
  const $ = id => document.getElementById(id), sicht = e => !!e && !e.hidden && e.getClientRects().length > 0;
  let pfeile = [], css = 0, fahrt = 0, zuletzt = [], diag = { n: 0, ms: 0 };

  // ---------- Zeichnen: Plakette mit Symbol, Spitze in Richtung w (Pixel für Pixel, damit jede Richtung sauber bleibt) ----------
  function male(cv, art, w) {
    const x = cv.getContext('2d'), M = N / 2, ux = Math.cos(w), uy = Math.sin(w), m = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const dx = i + 0.5 - M, dy = j + 0.5 - M, d = Math.hypot(dx, dy); let v = d <= 8.2 ? 1 : 0;
      if (!v) { const a = dx * ux + dy * uy, q = Math.abs(-dx * uy + dy * ux); if (a >= 5 && a <= 12.8 && q <= (12.8 - a) * 1.05) v = 2; }
      m[j * N + i] = v;
    }
    const at = (i, j) => i < 0 || j < 0 || i >= N || j >= N ? 0 : m[j * N + i];
    x.clearRect(0, 0, N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const v = m[j * N + i]; if (!v) continue; const kante = !at(i - 1, j) || !at(i + 1, j) || !at(i, j - 1) || !at(i, j + 1), dy = j + 0.5 - M, d = Math.hypot(i + 0.5 - M, dy);
      x.fillStyle = kante ? '#3a2412' : v === 2 ? '#e89a2c' : d > 6.7 ? '#c99a5a' : dy > 4.6 ? '#e3c98f' : '#f7e8c4'; x.fillRect(i, j, 1, 1);
    }
    const B = BILD[art], P = PAL[art], o = Math.round(M - 4.5);
    B.forEach((r, j) => [...r].forEach((ch, i) => { if (P[ch]) { x.fillStyle = P[ch]; x.fillRect(o + i, o + j, 1, 1); } }));
  }

  // ---------- Was gesucht wird ----------
  function ruhe() {
    try {
      const G = window.G; if (!G || !G.S || !G.started || !G.clientOf) return 1;
      if (window.REGIE && REGIE.busy) return 1; if (window.STORY && (STORY.showing || STORY.scene)) return 1; if (window.ui && ui.open) return 1;
      if (G.tool || G.ghost || (G.cine && G.cine.on && !fahrt)) return 1; if (window.BAUANTRAG && (BAUANTRAG.modus || BAUANTRAG.ansicht)) return 1;
      if (window.FINDER && FINDER.isOpen) return 1; if (document.body.classList.contains('kregie')) return 1;
      if (sicht($('sheet')) || sicht($('kdlg')) || sicht($('place')) || $('sfb-panel') || $('dv-card') || document.querySelector('.fd-card')) return 1;
    } catch (e) { return 1; }
    return 0;
  }
  function ziele() {
    const o = [];
    for (const [sel, art] of [['.k2-lupe', 'lupe'], ['.k2-ziel', 'stern']]) for (const b of document.querySelectorAll(sel)) { if (b.style.display === 'none' || !b._wp) continue; o.push({ art, p: [b._wp[0], b._wp[1]], hoch: 20 }); }
    try { const r = window.BAUANTRAG && BAUANTRAG.offen; if (r) { let p = null; if (r.art === 'pacht') { const b = G.S.b.find(b => b.id === r.bid), d = b && SIM.DB(b); if (b) p = [(b.x + d.w / 2) * 16, (b.y + d.h / 2) * 16]; } else { const d = SIM.PD(r.t), q = r.r & 1; p = [(r.x + (q ? d.h : d.w) / 2) * 16, (r.y + (q ? d.w : d.h) / 2) * 16]; } if (p) o.push({ art: 'plan', p, hoch: 8 }); } } catch (e) { /* egal */ }
    return o;
  }

  // ---------- Platz: freie Fläche und Hindernisse (Leisten, Knöpfe, Karten) ----------
  const WELT = '.rpf,.k2-lupe,.k2-ziel,.rp-h,.kholz,#lr-probe,#toasts,#kroadpv,#banner';
  function hindernisse() {
    const vw = innerWidth, vh = innerHeight, o = []; let voll = 0;
    const nimm = (e, tief) => {
      if (e.nodeType !== 1 || e.tagName === 'CANVAS' || e.tagName === 'SCRIPT' || e.tagName === 'STYLE' || e.hidden || (e.matches && e.matches(WELT))) return;
      const r = e.getBoundingClientRect(); if (r.width < 8 || r.height < 8 || r.right <= 0 || r.bottom <= 0 || r.left >= vw || r.top >= vh) return;
      const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return;
      if (r.width * r.height > vw * vh * 0.45) { if (cs.pointerEvents !== 'none') { voll = 1; return; } if (tief < 2) for (const k of e.children) nimm(k, tief + 1); return; }
      o.push({ l: r.left, t: r.top, r: r.right, b: r.bottom });
    };
    for (const e of document.body.children) nimm(e, 0);
    return voll ? null : o;
  }
  function flaeche(H) {
    const vw = innerWidth, vh = innerHeight, F = { l: 0, t: 0, r: vw, b: vh };
    for (const h of H) { const br = h.r - h.l >= vw * 0.5; if (br && h.t <= 8 && h.b < vh * 0.4) F.t = Math.max(F.t, h.b); if (br && h.b >= vh - 8 && h.t > vh * 0.6) F.b = Math.min(F.b, h.t); }
    return F;
  }
  const frei = (x, y, H, andere) => {
    const k = HALB + 4; for (const h of H) if (x + k > h.l && x - k < h.r && y + k > h.t && y - k < h.b) return false;
    for (const a of andere) if (Math.abs(a[0] - x) < GR + 4 && Math.abs(a[1] - y) < GR + 4) return false; return true;
  };
  function platz(tx, ty, F, H, andere) {
    const e = HALB + RAND, x0 = F.l + e, x1 = F.r - e, y0 = F.t + e, y1 = F.b - e; if (x1 < x0 || y1 < y0) return null;
    const ix = Math.max(x0, Math.min(x1, tx)), iy = Math.max(y0, Math.min(y1, ty)); if (frei(ix, iy, H, andere)) return [ix, iy];
    let best = null, bd = 1e9; const pruef = (x, y) => { const d = (x - ix) * (x - ix) + (y - iy) * (y - iy); if (d < bd && frei(x, y, H, andere)) { bd = d; best = [x, y]; } };
    for (const ring of [0, 58, 116]) { const a0 = x0 + ring, a1 = x1 - ring, b0 = y0 + ring, b1 = y1 - ring; if (a1 < a0 || b1 < b0) break;
      for (let x = a0; x <= a1; x += 12) { pruef(x, b0); pruef(x, b1); } for (let y = b0; y <= b1; y += 12) { pruef(a0, y); pruef(a1, y); } pruef(a1, b1);
      if (best && ring === 0 && bd < 150 * 150) break; }
    return best;
  }

  // ---------- Kamerafahrt ----------
  function fahre(p) {
    try {
      const G = window.G, c0 = G.cine.get(), t0 = performance.now(), nr = ++fahrt, D = Math.max(350, Math.min(900, Math.hypot(p[0] - c0.x, p[1] - c0.y) * 2.2)), weich = k => k * k * (3 - 2 * k);
      const halt = ev => { if (ev.target && ev.target.closest && ev.target.closest('.rpf')) return; if (fahrt === nr) fahrt = 0; };
      addEventListener('pointerdown', halt, true); addEventListener('wheel', halt, true);
      const schritt = () => { if (fahrt !== nr) { removeEventListener('pointerdown', halt, true); removeEventListener('wheel', halt, true); return; }
        const k = Math.min(1, (performance.now() - t0) / D), e = weich(k); G.focus(c0.x + (p[0] - c0.x) * e, c0.y + (p[1] - c0.y) * e); if (k < 1) requestAnimationFrame(schritt); else { fahrt = 0; removeEventListener('pointerdown', halt, true); removeEventListener('wheel', halt, true); setTimeout(takt, 30); } };
      requestAnimationFrame(schritt);
    } catch (e) { fahrt = 0; try { G.focus(p[0], p[1]); } catch (e2) { /* egal */ } }
  }

  // ---------- Takt (4× pro Sekunde) ----------
  function knopf() {
    const b = document.createElement('button'); b.className = 'rpf'; b.type = 'button'; const cv = document.createElement('canvas'); cv.width = cv.height = N; b.appendChild(cv);
    b.addEventListener('pointerdown', e => e.stopPropagation()); b.onclick = e => { e.stopPropagation(); if (b._p) fahre(b._p); }; document.body.appendChild(b); return b;
  }
  function zeige(liste) {
    if (!css && liste.length) { css = 1; const s = document.createElement('style');
      s.textContent = '.rpf{position:fixed;z-index:6;left:0;top:0;width:' + GR + 'px;height:' + GR + 'px;min-height:0;margin:-' + HALB + 'px 0 0 -' + HALB + 'px;padding:0;border:0;background:none;box-shadow:none;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}'
        + '.rpf canvas{display:block;width:' + GR + 'px;height:' + GR + 'px;image-rendering:pixelated;pointer-events:none;filter:drop-shadow(0 2px 0 rgba(45,22,6,.5));animation:rpfw 1.5s ease-in-out infinite}'
        + '.rpf:active canvas{filter:brightness(1.15)}@keyframes rpfw{50%{transform:translate(var(--bx,0),var(--by,0))}}@media (prefers-reduced-motion:reduce){.rpf canvas{animation:none}}';
      document.head.appendChild(s); }
    while (pfeile.length > liste.length) pfeile.pop().remove();
    while (pfeile.length < liste.length) pfeile.push(knopf());
    liste.forEach((z, i) => { const b = pfeile[i], w = Math.round(z.w / 0.0873) * 0.0873, key = z.art + w.toFixed(3);
      if (b._key !== key) { b._key = key; male(b.firstChild, z.art, w); b.style.setProperty('--bx', (Math.cos(w) * 3).toFixed(1) + 'px'); b.style.setProperty('--by', (Math.sin(w) * 3).toFixed(1) + 'px'); const t = TXT[z.art][window.LANG === 'en' ? 1 : 0]; b.title = t; b.setAttribute('aria-label', t); }
      b._p = z.p; b._art = z.art; b.style.left = Math.round(z.x) + 'px'; b.style.top = Math.round(z.y) + 'px'; });
  }
  function takt() {
    const t0 = performance.now();
    try {
      let Z = []; if (!ruhe()) Z = ziele(); if (!Z.length) { zuletzt = []; if (pfeile.length) zeige([]); return; }
      const H = hindernisse(); if (!H) { zuletzt = []; zeige([]); return; }
      const F = flaeche(H), aus = [];
      for (const z of Z) { let c; try { c = G.clientOf(z.p[0], z.p[1], 0); } catch (e) { continue; } const x = c[0], y = c[1] - z.hoch, war = zuletzt.some(q => q.art === z.art && Math.abs(q.p[0] - z.p[0]) < 4 && Math.abs(q.p[1] - z.p[1]) < 4), k = war ? 2 : -20;   /* erst zeigen, wenn das Zeichen fast ganz draußen ist; weg, sobald es wieder im Bild ist */
        if (x >= F.l + k && x <= F.r - k && y >= F.t + k && y <= F.b - k) continue; z.cx = x; z.cy = y; z.d = Math.hypot(x - innerWidth / 2, y - innerHeight / 2); aus.push(z); }
      aus.sort((a, b) => RANG[a.art] - RANG[b.art] || a.d - b.d);
      const wahl = []; for (const z of aus) { if (wahl.length >= MAXN) break; if (wahl.some(q => Math.hypot(q.p[0] - z.p[0], q.p[1] - z.p[1]) < 40)) continue; wahl.push(z); }
      const belegt = [], fertig = [];
      for (const z of wahl) { const xy = platz(z.cx, z.cy, F, H, belegt); if (!xy) continue; belegt.push(xy); z.x = xy[0]; z.y = xy[1]; z.w = Math.atan2(z.cy - xy[1], z.cx - xy[0]); fertig.push(z); }
      zuletzt = fertig; zeige(fertig);
    } catch (e) { if (!takt.w) { takt.w = 1; console.warn('RANDPFEIL', e); } }
    finally { const dt = performance.now() - t0; diag.n++; diag.sum = (diag.sum || 0) + dt; diag.ms = Math.max(diag.ms * 0.98, dt); }
  }
  setInterval(takt, TAKT); addEventListener('resize', () => setTimeout(takt, 60));
  window.RANDPFEIL = { takt, get liste() { return zuletzt.map(z => ({ art: z.art, x: z.x, y: z.y, w: z.w, p: z.p })); }, get diag() { return diag; }, _male: male, _hind: hindernisse };
})();
