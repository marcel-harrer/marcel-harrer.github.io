// AUFNAHME: Video-Aufnahme für Kurzvideos (Marketing-Plan v2, Punkt 9) – Agent AUFNAHME.
// Nimmt die Spielfläche ohne Oberfläche auf (alle Spiel-Ebenen #game, #nah, #mo-cv, #sl-cv übereinander), 9:16 (1080×1920) oder 16:9 (1920×1080),
// per MediaRecorder (MP4 wo möglich, sonst WebM), 30 fps, mit Spiel-Ton (Web Audio, über SND._rec), optional Logo „FOGWICK 1985“.
// Gleichmäßige Bildzeit: Während der Aufnahme bekommen alle requestAnimationFrame-Schleifen eine künstliche Zeit mit fester Schrittweite
// (60 Spielbilder/s, jedes zweite wird aufgenommen) – so ruckelt nichts, auch wenn der Rechner kurz hängt.
// Kamera-Programme: begleiten, rauszoomen, tagnacht, fahrt, waechst. Zugang: Dev-Menü und Foto-Modus (nur wenn Flag „aufnahme“ an oder Dev an).
(function () {
  'use strict';
  const $ = id => document.getElementById(id), en = () => window.LANG === 'en', L2 = (de, enS) => en() ? enS : de;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const toast = s => { try { window.ui && ui.toast && ui.toast(s); } catch (e) { /* egal */ } };
  const K_FLAG = 'fogwick_aufnahme', K_OPT = 'fogwick_aufnahme_opt';
  const FMT = { '9x16': [1080, 1920], '16x9': [1920, 1080] }, FPS = 30, VSTEP = 1000 / 60;
  let tonMax = 1.08;   // Ton nur, wenn die Aufnahme fast in Echtzeit lief
  const PROGS = ['begleiten', 'rauszoomen', 'tagnacht', 'fahrt', 'waechst'];
  const PNAME = { begleiten: ['Begleiten', 'Follow'], rauszoomen: ['Rauszoomen', 'Zoom out'], tagnacht: ['Tag \u2192 Nacht', 'Day \u2192 night'], fahrt: ['Fahrt', 'Drive-by'], waechst: ['Stadt wächst', 'Town grows'] };
  try { if (/[?&]aufnahme=1\b/.test(location.search)) localStorage.setItem(K_FLAG, '1'); } catch (e) { /* egal */ }
  const flagOn = () => { try { return localStorage.getItem(K_FLAG) === '1' || !!(window.DEV && DEV.on); } catch (e) { return false; } };
  let opt = { fmt: '9x16', len: 15, prog: 'begleiten', logo: true, ton: true };
  try { Object.assign(opt, JSON.parse(localStorage.getItem(K_OPT) || '{}')); } catch (e) { /* egal */ }
  const saveOpt = () => { try { localStorage.setItem(K_OPT, JSON.stringify(opt)); } catch (e) { /* egal */ } };

  // ---------- künstliche Bildzeit: requestAnimationFrame umhüllen ----------
  const oRAF = window.requestAnimationFrame.bind(window), oCAF = window.cancelAnimationFrame.bind(window);
  let virt = false, Q = new Map(), qid = 0, vts = 0, nextT = 0;
  window.requestAnimationFrame = function (cb) { if (!virt) return oRAF(cb); const id = -(++qid); Q.set(id, cb); return id; };
  window.cancelAnimationFrame = function (id) { if (id < 0) Q.delete(id); else oCAF(id); };
  function unvirt() { virt = false; const q = Q; Q = new Map(); for (const cb of q.values()) oRAF(cb); }

  // ---------- Zustand ----------
  let R = null;   // laufende Aufnahme
  const css = `
#au-panel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:120;width:min(94vw,440px);max-height:calc(100vh - 20px);box-sizing:border-box;display:flex;flex-direction:column;padding:10px 12px;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:12px;box-shadow:0 0 0 2px var(--woodD,#5a3010),0 6px 0 rgba(45,22,6,.45);color:var(--ink,#3b2414);font-family:Px,monospace}
#au-panel h3{margin:0 0 4px;font-size:21px;flex:none}
#au-panel .au-l{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain}
#au-panel h4{margin:6px 0 3px;font-size:15px;color:#6a4020}
#au-panel .au-g{display:flex;flex-wrap:wrap;gap:5px}
#au-panel .au-g button{flex:1 1 30%;min-height:38px;padding:3px 5px;font-size:15px;font-family:inherit;line-height:1.1}
#au-panel .au-g button.on{outline:3px solid var(--wood,#8a5228);outline-offset:-3px;background:#ffe6a6}
#au-panel .au-w{font-size:13px;color:#6a4020;margin-top:5px}
#au-panel .au-r{display:flex;gap:8px;justify-content:flex-end;margin-top:8px;flex:none}#au-panel .au-r button{min-height:42px;min-width:110px;font-size:16px}
@media (max-height:430px){#au-panel{width:min(96vw,720px);padding:6px 10px}#au-panel h4{margin:3px 0 2px}#au-panel .au-g button{flex:1 1 17%;min-height:34px}#au-panel .au-r{margin-top:5px}#au-panel .au-r button{min-height:36px}}
body.au-rec>*:not(#game):not(#nah):not(#mo-cv):not(#sl-cv):not(#zs-blasen):not(#au-shield):not(#au-bar):not(script):not(style){visibility:hidden!important;opacity:0!important;pointer-events:none!important}
#au-shield{position:fixed;inset:0;z-index:200;display:none;touch-action:none}body.au-rec #au-shield{display:block}
#au-shield i{position:absolute;box-shadow:0 0 0 9999px rgba(0,0,0,.55);outline:2px dashed rgba(255,230,170,.7)}
#au-bar{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 8px);z-index:201;display:none;align-items:center;gap:10px;padding:4px 6px 4px 12px;background:rgba(30,16,8,.85);border:2px solid #c8682a;border-radius:10px;color:#ffe9c0;font-family:Px,monospace;font-size:16px}
body.au-rec #au-bar{display:flex}#au-bar b{width:12px;height:12px;border-radius:50%;background:#e03a22;animation:au-bl 1s steps(2) infinite}#au-bar button{min-height:34px;padding:2px 12px;font-size:15px}
@keyframes au-bl{50%{opacity:.2}}
@media (max-width:380px){#au-panel .au-g button{font-size:14px;padding:3px 2px}}`;
  function addCss() { if ($('au-css')) return; const st = document.createElement('style'); st.id = 'au-css'; st.textContent = css; document.head.appendChild(st); }

  // ---------- Einstell-Fenster ----------
  function close() { const p = $('au-panel'); if (p) p.remove(); }
  function open() {
    if (R) return; addCss(); try { window.ui && ui.close && ui.close(); } catch (e) { /* egal */ } try { window.DEV && DEV.close && DEV.close(); } catch (e) { /* egal */ }
    try { localStorage.setItem(K_FLAG, '1'); } catch (e) { /* egal */ }
    let p = $('au-panel'); if (!p) { p = document.createElement('div'); p.id = 'au-panel'; document.body.appendChild(p); p.addEventListener('pointerdown', e => e.stopPropagation()); }
    const B = (k, v, lab) => '<button class="ghost' + (opt[k] === v ? ' on' : '') + '" data-k="' + k + '" data-v="' + esc(v) + '">' + esc(lab) + '</button>';
    const onoff = v => v ? L2('an', 'on') : L2('aus', 'off');
    p.innerHTML = '<h3>' + esc(L2('Video-Aufnahme', 'Video recording')) + '</h3><div class="au-l">'
      + '<h4>' + esc(L2('Format', 'Format')) + '</h4><div class="au-g">' + B('fmt', '9x16', L2('9:16 hoch', '9:16 tall')) + B('fmt', '16x9', L2('16:9 quer', '16:9 wide')) + '</div>'
      + '<h4>' + esc(L2('Länge', 'Length')) + '</h4><div class="au-g">' + [15, 30, 60].map(n => B('len', n, n + ' s')).join('') + B('len', 0, L2('bis Stopp', 'until stop')) + '</div>'
      + '<h4>' + esc(L2('Kamera', 'Camera')) + '</h4><div class="au-g">' + PROGS.map(k => B('prog', k, PNAME[k][en() ? 1 : 0])).join('') + '</div>'
      + '<h4>' + esc(L2('Extras', 'Extras')) + '</h4><div class="au-g"><button class="ghost' + (opt.logo ? ' on' : '') + '" data-t="logo">' + esc(L2('Logo: ', 'Logo: ') + onoff(opt.logo)) + '</button><button class="ghost' + (opt.ton ? ' on' : '') + '" data-t="ton">' + esc(L2('Ton: ', 'Sound: ') + onoff(opt.ton)) + '</button></div>'
      + '<div class="au-w">' + esc(L2('Die Oberfläche wird ausgeblendet. Datei: ', 'The interface is hidden. File: ') + (window.VideoEncoder || mime().indexOf('mp4') >= 0 ? 'MP4' : 'WebM')) + '</div>'
      + '</div><div class="au-r"><button class="ghost" id="au-x">' + esc(L2('Schließen', 'Close')) + '</button><button class="pri" id="au-go">' + esc(L2('Aufnehmen', 'Record')) + '</button></div>';
    p.querySelectorAll('button[data-k]').forEach(b => { b.onclick = () => { const k = b.dataset.k; opt[k] = k === 'len' ? +b.dataset.v : b.dataset.v; saveOpt(); open(); }; });
    p.querySelectorAll('button[data-t]').forEach(b => { b.onclick = () => { opt[b.dataset.t] = !opt[b.dataset.t]; saveOpt(); open(); }; });
    $('au-x').onclick = close; $('au-go').onclick = () => { close(); start(opt); };
  }

  // ---------- Format / Ausschnitt ----------
  function mime() {
    const MR = window.MediaRecorder; if (!MR) return '';
    for (const m of ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']) { try { if (MR.isTypeSupported(m)) return m; } catch (e) { /* weiter */ } }
    return '';
  }
  function crop(OW, OH) {   // Ausschnitt der Spielfläche in CSS-Pixeln, mittig, im Seitenverhältnis des Videos
    const iw = innerWidth, ih = innerHeight, a = OW / OH; let cw, ch; if (iw / ih > a) { ch = ih; cw = ih * a; } else { cw = iw; ch = iw / a; }
    return { x: (iw - cw) / 2, y: (ih - ch) / 2, w: cw, h: ch };
  }
  function shield(on, C) {
    let s = $('au-shield'); if (on && !s) { s = document.createElement('div'); s.id = 'au-shield'; s.innerHTML = '<i></i>'; document.body.appendChild(s); for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'touchstart', 'contextmenu']) s.addEventListener(ev, e => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); }, { passive: false }); }
    if (s && C) { const i = s.firstChild; Object.assign(i.style, { left: C.x + 'px', top: C.y + 'px', width: C.w + 'px', height: C.h + 'px' }); }
    let b = $('au-bar'); if (on && !b) { b = document.createElement('div'); b.id = 'au-bar'; b.innerHTML = '<b></b><span id="au-tm"></span><button class="ghost" id="au-stop"></button>'; document.body.appendChild(b); b.addEventListener('pointerdown', e => e.stopPropagation()); $('au-stop').onclick = () => stop(); }
    if (b) $('au-stop').textContent = L2('Stopp', 'Stop');
    document.body.classList.toggle('au-rec', !!on);
  }
  const keyBlock = e => { if (R && !e.ctrlKey && !e.metaKey) { if (e.key === 'Escape') stop(); e.stopPropagation(); e.preventDefault(); } };
  addEventListener('keydown', keyBlock, true);

  // ---------- Stadt-Daten für die Kamera ----------
  function town() {   // Mitte und Ausdehnung (Bildschirm-Raum) aller Gebäude
    const S = G.S, V = G.view; let n = 0, mx = 0, my = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const b of S.b) { let d; try { d = SIM.DB(b); } catch (e) { d = { w: 1, h: 1 }; } const cx = (b.x + d.w / 2) * 16, cy = (b.y + d.h / 2) * 16; mx += cx; my += cy; n++;
      for (const [ax, ay] of [[b.x, b.y], [b.x + d.w, b.y], [b.x, b.y + d.h], [b.x + d.w, b.y + d.h]]) { const [sx, sy] = V.toScreen(ax * 16, ay * 16, 0); x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy - 30); y1 = Math.max(y1, sy); } }
    if (!n) { const c = G.cine.get(); return { x: c.x, y: c.y, sw: 300, sh: 200 }; }
    return { x: mx / n, y: my / n, sw: x1 - x0, sh: y1 - y0 };
  }
  function people() { return (G.S.people || []).filter(p => p.st !== 'in' && p.st !== 'away' && p.x != null); }
  function walkers() { return people().filter(p => p.st === 'walk'); }
  function roadRun() {   // längste gerade Straße (freigeschaltet), sonst null
    const MW = SIM.MW, MH = SIM.MH, ok = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && SIM.isRoad(x, y) && SIM.unlocked(x, y); const runs = [];
    for (let y = 0; y < MH; y++) { let s = -1; for (let x = 0; x <= MW; x++) { if (x < MW && ok(x, y)) { if (s < 0) s = x; } else if (s >= 0) { if (x - s >= 5) runs.push({ a: [s, y], b: [x - 1, y], n: x - s }); s = -1; } } }
    for (let x = 0; x < MW; x++) { let s = -1; for (let y = 0; y <= MH; y++) { if (y < MH && ok(x, y)) { if (s < 0) s = y; } else if (s >= 0) { if (y - s >= 5) runs.push({ a: [x, s], b: [x, y - 1], n: y - s }); s = -1; } } }
    // nur Abschnitte mit Häusern daneben (sonst fährt die Kamera ins leere Gebiet / in den Nebel)
    const occ = SIM.occ, near = (x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < MW && Y < MH && occ[Y * MW + X] > 0) return 1; } return 0; };
    const good = []; for (const r of runs) { const dx = Math.sign(r.b[0] - r.a[0]), dy = Math.sign(r.b[1] - r.a[1]); let f = -1, l = -1, n = 0; for (let i = 0; i < r.n; i++) if (near(r.a[0] + dx * i, r.a[1] + dy * i)) { if (f < 0) f = i; l = i; n++; } if (l - f >= 6) good.push({ a: [r.a[0] + dx * f, r.a[1] + dy * f], b: [r.a[0] + dx * l, r.a[1] + dy * l], n }); }
    if (!good.length) return null; good.sort((p, q) => q.n - p.n); const top = good.slice(0, 3); return top[Math.floor(Math.random() * top.length)];
  }

  // ---------- Kamera-Programme: init(R) und step(R, dt, q) (q = Fortschritt 0..1, dt in s, feste Schrittweite) ----------
  const P = {
    begleiten: {   // laufende Stadtleben-Szene (wie „Zuschauen“) oder eine Person mit weitem Weg begleiten
      init(R) {
        R.z = clamp(R.C.w / (R.fmt === '9x16' ? 100 : 170), 3, 12); R.sid = 0; R.still = 0;
        try { const L = STADTLEBEN.list.filter(i => !i.done && i.t < 6 && i.view); if (L.length) R.sid = L[0].sid; } catch (e) { R.sid = 0; }
        const tg = this.target(R, 0) || [G.cine.get().x, G.cine.get().y]; R.cx = tg[0]; R.cy = tg[1]; G.cine.set(R.cx, R.cy, R.z);
      },
      pick(R) {   // Person mit dem weitesten Weg, möglichst nah an der Kamera
        const W = walkers(), A = W.length ? W : people(); if (!A.length) return null; const c = [R.cx, R.cy], far = R.cx == null;
        const sc = p => (p.path ? p.path.length : 0) * 10 - (far ? Math.random() * 60 : Math.hypot(p.x - c[0], p.y - c[1]) * 0.6);
        A.sort((a, b) => sc(b) - sc(a)); const p = far ? A[Math.floor(Math.random() * Math.min(4, A.length))] : A[0]; R.pid = p.id; R.still = 0; return p;
      },
      target(R, dt) {
        if (R.sid) { const I = (window.STADTLEBEN && STADTLEBEN._run || []).find(i => i.sid === R.sid); if (I && !(I.done && I.end > 1)) { const pts = []; for (const r in I.roles) { const q = I.roles[r]; if (q && !I.lost[r] && q.st !== 'in' && q.st !== 'away') pts.push([q.x, q.y]); } if (pts.length) return [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length]; } R.sid = 0; }
        let p = R.pid && SIM.personById ? SIM.personById(R.pid) : null;
        if (p && p.st !== 'walk') R.still += dt; if (!p || p.st === 'in' || p.st === 'away' || R.still > 3) p = this.pick(R);
        return p ? [p.x, p.y] : null;
      },
      step(R, dt) { const tg = this.target(R, dt); if (!tg) return; const k = 1 - Math.exp(-dt * 2.2); R.cx += (tg[0] - R.cx) * k; R.cy += (tg[1] - R.cy) * k; G.cine.set(R.cx, R.cy, R.z); },
    },
    rauszoomen: {
      init(R) {
        const T = town(), W = walkers(), p = W.length ? W[Math.floor(Math.random() * W.length)] : null; R.a = p ? [p.x, p.y] : [T.x, T.y]; R.b = [T.x, T.y];
        R.z0 = clamp(R.C.w / (R.fmt === '9x16' ? 90 : 150), 4, 12); R.z1 = Math.max(0.5, Math.min(R.C.w / T.sw, R.C.h / T.sh) * 0.92); R.hold = 0.18; G.cine.set(R.a[0], R.a[1], R.z0); R.pid = p ? p.id : 0;
      },
      step(R, dt, q) {   // 18 % nah stehen (Person folgen), dann weich heraus
        if (R.pid) { const p = SIM.personById && SIM.personById(R.pid); if (p && p.st !== 'in' && p.st !== 'away') { const k = 1 - Math.exp(-dt * 2.2); R.a[0] += (p.x - R.a[0]) * k; R.a[1] += (p.y - R.a[1]) * k; } }
        const u = ease(clamp((q - R.hold) / (1 - R.hold - 0.08), 0, 1)), z = Math.exp(Math.log(R.z0) + (Math.log(R.z1) - Math.log(R.z0)) * u);
        G.cine.set(R.a[0] + (R.b[0] - R.a[0]) * u, R.a[1] + (R.b[1] - R.a[1]) * u, z);
      },
    },
    tagnacht: {
      init(R) {
        const T = town(); R.c = [T.x, T.y]; R.z = Math.max(0.5, Math.min(R.C.w / T.sw, R.C.h / T.sh) * (R.fmt === '9x16' ? 1.6 : 1.15)); G.setTime(0.6875); G.cine.set(R.c[0], R.c[1], R.z);
        const dur = R.len || 20; R.speed = clamp((0.96 - 0.6875) * SIM.DAY_SEC / dur, 1, 12); G.setSpeed(R.speed);   // 16:30 → 23:00
      },
      step(R, dt, q) { const zz = R.z * (1 + 0.06 * q); G.cine.set(R.c[0], R.c[1], zz); },   // ganz langsam etwas näher
    },
    fahrt: {
      init(R) {
        const run = roadRun(); R.z = clamp(R.C.w / (R.fmt === '9x16' ? 110 : 190), 3, 10);
        if (!run) { const T = town(); R.a = [T.x - 80, T.y]; R.b = [T.x + 80, T.y]; }
        else { R.a = [run.a[0] * 16 + 8, run.a[1] * 16 + 8]; R.b = [run.b[0] * 16 + 8, run.b[1] * 16 + 8]; if (Math.random() < 0.5) { const t = R.a; R.a = R.b; R.b = t; } }
        const L = Math.hypot(R.b[0] - R.a[0], R.b[1] - R.a[1]), dur = R.len || 20; R.pp = L / (dur * 32) < 0.6;   // kurze Straße: hin und zurück
        G.cine.set(R.a[0], R.a[1], R.z);
      },
      step(R, dt, q) {   // gleichmäßige Fahrt mit weichem Anfahren/Bremsen (Trapez-Geschwindigkeit), kurze Straßen hin und zurück
        const r = 0.1, tr = v => v < r ? v * v / (2 * r) / (1 - r) : v < 1 - r ? (v - r / 2) / (1 - r) : 1 - (1 - v) * (1 - v) / (2 * r) / (1 - r);
        const u = R.pp ? (q < 0.5 ? tr(q * 2) : tr(2 - q * 2)) : tr(q); G.cine.set(R.a[0] + (R.b[0] - R.a[0]) * u, R.a[1] + (R.b[1] - R.a[1]) * u, R.z);
      },
    },
    waechst: {
      init(R) { const T = town(); R.c = [T.x, T.y]; R.z = Math.max(0.5, Math.min(R.C.w / T.sw, R.C.h / T.sh) * (R.fmt === '9x16' ? 1.5 : 1.05)); R.speed = Math.min(12, 0.6 * SIM.DAY_SEC / (R.len || 20)); G.setTime(0.35); G.setSpeed(R.speed); G.cine.set(R.c[0], R.c[1], R.z); },   // 8:24 → höchstens 0,6 Tage weiter: kein Morgennebel im Bild
      step(R) { G.cine.set(R.c[0], R.c[1], R.z); },
    },
  };

  // ---------- Bild zusammensetzen ----------
  function compose(R) {
    const x = R.x, OW = R.cv.width, OH = R.cv.height, C = R.C, k = OW / C.w; x.imageSmoothingEnabled = false; x.fillStyle = '#0b1414'; x.fillRect(0, 0, OW, OH);
    for (const id of ['game', 'nah', 'mo-cv', 'sl-cv', 'zs-blasen']) {   // ZOOMSCHARF: Blasen-Leinwand
      const el = $(id); if (!el || !el.width || el.style.display === 'none' || !el.isConnected) continue; const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
      try { x.drawImage(el, (r.left - C.x) * k, (r.top - C.y) * k, r.width * k, r.height * k); } catch (e) { /* egal */ }
    }
    if (R.logo) logo(x, OW, OH);
  }
  function logo(x, OW, OH) {
    const s = Math.round(Math.min(OW, OH) * 0.034), y = Math.round(OH - (OW < OH ? OH * 0.075 : OH * 0.06)), t = 'FOGWICK 1985';
    x.save(); x.font = '700 ' + s + 'px Px, monospace'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; try { x.letterSpacing = Math.round(s * 0.12) + 'px'; } catch (e) { /* egal */ }
    // dunkle Kontur + weicher Schatten: auch auf hellem Boden (Nebel, Gehsteig, Schnee) lesbar
    const o = Math.max(2, Math.round(s * 0.09));
    x.lineJoin = 'round'; x.miterLimit = 2; x.globalAlpha = 0.6; x.fillStyle = '#120802'; x.fillText(t, OW / 2 + o, y + o + 1);
    x.globalAlpha = 0.9; x.strokeStyle = '#1a0e06'; x.lineWidth = o * 2; x.strokeText(t, OW / 2, y);
    x.globalAlpha = 0.95; x.fillStyle = '#ffe2a0'; x.fillText(t, OW / 2, y); x.restore();
  }

  // ---------- MP4 schreiben (WebCodecs-Weg): H.264-Video mit exakter Bildzeit, Ton AAC oder Opus ----------
  function mp4(V, A) {   // V/A: { samples:[{d:Uint8Array,dur,key}], ts, ... }
    const u32 = n => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255], u16 = n => [(n >> 8) & 255, n & 255], str = s => [...s].map(c => c.charCodeAt(0));
    const box = (t, ...parts) => { const body = []; for (const q of parts) for (const b of q) body.push(b); return u32(body.length + 8).concat(str(t), body); };
    const full = (t, v, f, ...parts) => box(t, [v, (f >> 16) & 255, (f >> 8) & 255, f & 255], ...parts);
    const MAT = [0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000].flatMap(u32), Z = n => new Array(n).fill(0);
    const tracks = [V].concat(A && A.samples.length ? [A] : []); tracks.forEach((T, i) => { T.id = i + 1; T.len = T.samples.reduce((s, q) => s + q.dur, 0); });
    const movDur = Math.max(...tracks.map(T => Math.round(T.len * 1000 / T.ts)));
    // Reihenfolge im mdat: nach Zeit verschränkt
    const order = []; for (const T of tracks) { let t = 0; for (const q of T.samples) { order.push({ T, q, t: t / T.ts }); t += q.dur; } } order.sort((a, b) => a.t - b.t || a.T.id - b.T.id);
    const stts = T => { const runs = []; for (const q of T.samples) { const r = runs[runs.length - 1]; if (r && r[1] === q.dur) r[0]++; else runs.push([1, q.dur]); } return full('stts', 0, 0, u32(runs.length), runs.flatMap(r => u32(r[0]).concat(u32(r[1])))); };
    const entry = T => T.kind === 'v'
      ? box('avc1', Z(6), u16(1), Z(16), u16(T.w), u16(T.h), u32(0x00480000), u32(0x00480000), u32(0), u16(1), Z(32), u16(0x18), u16(0xffff), box('avcC', T.desc))
      : T.codec === 'opus'
        ? box('Opus', Z(6), u16(1), Z(8), u16(T.ch), u16(16), Z(4), u32(T.sr << 16 >>> 0), box('dOps', [0, T.ch], u16(T.pre || 312), u32(T.sr), u16(0), [0]))
        : box('mp4a', Z(6), u16(1), Z(8), u16(T.ch), u16(16), Z(4), u32(T.sr << 16 >>> 0), full('esds', 0, 0, (() => { const asc = T.desc, dsi = [5, asc.length].concat(asc), dcd = [4, 13 + dsi.length, 0x40, 0x15, 0, 0, 0].concat(u32(160000), u32(160000), dsi), es = [3, 3 + dcd.length + 3, 0, 1, 0].concat(dcd, [6, 1, 2]); return es; })()));
    const trak = (T, offs) => box('trak',
      full('tkhd', 0, 3, u32(0), u32(0), u32(T.id), u32(0), u32(Math.round(T.len * 1000 / T.ts)), Z(8), u16(0), u16(0), u16(T.kind === 'a' ? 0x0100 : 0), u16(0), MAT, u32((T.w || 0) << 16 >>> 0), u32((T.h || 0) << 16 >>> 0)),
      box('mdia', full('mdhd', 0, 0, u32(0), u32(0), u32(T.ts), u32(T.len), u16(0x55c4), u16(0)),
        full('hdlr', 0, 0, u32(0), str(T.kind === 'v' ? 'vide' : 'soun'), Z(12), str(T.kind === 'v' ? 'VideoHandler' : 'SoundHandler'), [0]),
        box('minf', T.kind === 'v' ? full('vmhd', 0, 1, Z(8)) : full('smhd', 0, 0, Z(4)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))),
          box('stbl', full('stsd', 0, 0, u32(1), entry(T)), stts(T),
            T.kind === 'v' ? full('stss', 0, 0, u32(T.samples.filter(q => q.key).length), T.samples.map((q, i) => q.key ? i + 1 : 0).filter(Boolean).flatMap(u32)) : [],
            full('stsc', 0, 0, u32(1), u32(1), u32(1), u32(1)), full('stsz', 0, 0, u32(0), u32(T.samples.length), T.samples.flatMap(q => u32(q.d.length))),
            full('stco', 0, 0, u32(T.samples.length), offs.flatMap(u32))))));
    const ftyp = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41'));
    const moovOf = base => { const offs = new Map(tracks.map(T => [T, []])); let o = base + 8; for (const e of order) { offs.get(e.T).push(o); o += e.q.d.length; }
      return box('moov', full('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(movDur), u32(0x00010000), u16(0x0100), Z(10), MAT, Z(24), u32(tracks.length + 1)), ...tracks.map(T => trak(T, offs.get(T)))); };
    const m0 = moovOf(0), base = ftyp.length + m0.length, moov = moovOf(base);   // Größe hängt nicht von den Werten ab → schnellstart (moov vorn)
    const mlen = order.reduce((s, e) => s + e.q.d.length, 0) + 8, parts = [new Uint8Array(ftyp), new Uint8Array(moov), new Uint8Array(u32(mlen).concat(str('mdat')))];
    for (const e of order) parts.push(e.q.d); return new Blob(parts, { type: 'video/mp4' });
  }
  async function wcSetup(R, OW, OH, audioTrack, sr) {   // true = WebCodecs-Weg bereit
    if (!window.VideoEncoder || !window.VideoFrame) return false; let cfg = null;
    for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.420028']) { const c = { codec, width: OW, height: OH, bitrate: 10e6, framerate: FPS, avc: { format: 'avc' } }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) { cfg = c; break; } } catch (e) { /* weiter */ } }
    if (!cfg) return false;
    const V = R.V = { kind: 'v', ts: 90000, w: OW, h: OH, samples: [], desc: null };
    R.enc = new VideoEncoder({ output: (ch, md) => { if (md && md.decoderConfig && md.decoderConfig.description && !V.desc) V.desc = [...new Uint8Array(md.decoderConfig.description)]; const d = new Uint8Array(ch.byteLength); ch.copyTo(d); V.samples.push({ d, dur: 3000, key: ch.type === 'key' }); }, error: e => { console.warn('AUFNAHME video', e); R.bad = 1; } });
    R.enc.configure(cfg);
    if (audioTrack && window.AudioEncoder && window.MediaStreamTrackProcessor) {
      let ac = null; for (const codec of ['mp4a.40.2', 'opus']) { const c = { codec, sampleRate: sr, numberOfChannels: 2, bitrate: 160000 }; try { if ((await AudioEncoder.isConfigSupported(c)).supported) { ac = c; break; } } catch (e) { /* weiter */ } }
      if (ac) {
        const A = R.A = { kind: 'a', codec: ac.codec === 'opus' ? 'opus' : 'aac', ts: ac.codec === 'opus' ? 48000 : sr, sr: ac.codec === 'opus' ? 48000 : sr, ch: 2, samples: [], desc: null, n: 0 };
        R.aenc = new AudioEncoder({ output: (ch, md) => { if (md && md.decoderConfig && md.decoderConfig.description && !A.desc) A.desc = [...new Uint8Array(md.decoderConfig.description)]; const d = new Uint8Array(ch.byteLength); ch.copyTo(d); A.samples.push({ d, dur: Math.max(1, Math.round((ch.duration || (A.codec === 'opus' ? 20000 : 1024 / sr * 1e6)) * A.ts / 1e6)) }); }, error: e => { console.warn('AUFNAHME audio', e); R.A = null; } });
        R.aenc.configure(ac);
        const rd = new MediaStreamTrackProcessor({ track: audioTrack }).readable.getReader(); R.ard = rd;
        (async () => { for (;;) { let r; try { r = await rd.read(); } catch (e) { break; } if (r.done) break; const ad = r.value; try { if (R.on && R.aenc && R.aenc.state === 'configured') { if (A.t0 == null) A.t0 = ad.timestamp; R.aenc.encode(ad); A.n += ad.numberOfFrames; } } catch (e) { /* egal */ } ad.close(); } })();
      }
    }
    return true;
  }
  async function wcFinish(R) {
    try { await R.enc.flush(); } catch (e) { R.bad = 1; } try { R.enc.close(); } catch (e) { /* egal */ }
    if (R.aenc) { try { R.ard.cancel(); } catch (e) { /* egal */ } try { await R.aenc.flush(); R.aenc.close(); } catch (e) { R.A = null; } }
    if (R.bad || !R.V.samples.length || !R.V.desc) return null;
    const D = R.V.samples.length / FPS, wall = ((R.w1 || performance.now()) - R.w0) / 1000; let A = R.A;
    if (A && (!A.samples.length || (A.codec === 'aac' && !A.desc) || wall > D * tonMax || R.hadWait)) { R.noTon = A && A.samples.length ? (R.hadWait ? 'pause' : 'slow') : ''; A = null; }   // Rechner zu langsam → Ton passt nicht zur Bildzeit, lieber ohne Ton
    if (A && A.codec === 'opus' && A.desc && A.desc.length >= 12) A.pre = A.desc[10] | (A.desc[11] << 8);
    if (A) { let t = 0; const max = D * A.ts; A.samples = A.samples.filter(q => (t += q.dur) <= max + q.dur); }
    return mp4(R.V, A);
  }

  // ---------- Takt während der Aufnahme ----------
  function pump(ts) {
    if (!R || R.restored) return; oRAF(pump);
    if (!R.ready) return;
    if (ts < nextT - 4) return;   // Bildzeit noch nicht erreicht (schnelle Bildschirme)
    if (R.enc && R.enc.encodeQueueSize > 3) return;   // Kodierer hinterher: warten statt Bilder verlieren (Spielzeit steht so lange)
    // Ein Brief/Dialog öffnet sich (das Spiel steht dann): Aufnahme pausieren und die Oberfläche zeigen, bis er zu ist
    const dlg = !!(SIM.dialogOpen || (window.STORY && STORY.showing) || (window.REGIE && REGIE.busy)); if (dlg !== !!R.wait) { R.wait = dlg; if (dlg && R.on) R.hadWait = 1; document.body.classList.toggle('au-rec', !dlg); if (!dlg) { try { G.cine.on || G.cine.start(); } catch (e) { /* egal */ } } }   // Regie-Moment: deren Kamera hat Vorrang, danach wieder unsere
    nextT = Math.max(nextT + VSTEP, ts - VSTEP); vts += VSTEP;
    if (R.wait) { const q = Q; Q = new Map(); for (const cb of q.values()) { try { cb(vts); } catch (e) { console.error(e); } } return; }
    R.vf++;
    const dt = VSTEP / 1000, len = R.len;
    try { P[R.prog].step(R, dt, R.on ? clamp(R.rf / ((len || 20) * FPS), 0, 1) : 0); } catch (e) { if (R.err++ < 3) console.warn('AUFNAHME', e); }
    const q = Q; Q = new Map(); for (const cb of q.values()) { try { cb(vts); } catch (e) { console.error(e); } }
    if (R.vf === R.warm) { try { if (!R.enc) R.mr.start(1000); R.on = true; R.w0 = performance.now(); } catch (e) { console.error(e); R.on = false; finish(null); return; } }
    if (R.on && (R.vf & 1) === 0) {
      compose(R);
      if (R.enc) { const f = new VideoFrame(R.cv, { timestamp: Math.round(R.rf * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); try { R.enc.encode(f, { keyFrame: R.rf % 60 === 0 }); } finally { f.close(); } }
      else { try { R.track.requestFrame(); } catch (e) { /* egal */ } }
      R.rf++;
      const tm = $('au-tm'); if (tm && R.rf % 15 === 0) { const s = Math.floor(R.rf / FPS), mm = v => Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0'); tm.textContent = 'REC ' + mm(s) + (len ? ' / ' + mm(len) : ''); }
      if (len && R.rf >= len * FPS) stop();
    }
  }

  function start(o) {
    if (R) return false; o = Object.assign({}, opt, o || {});
    if (!window.G || !G.S || !G.view || !G.cine) return false;
    if ((window.REGIE && REGIE.busy) || (window.STORY && STORY.showing) || SIM.dialogOpen || G.cine.on) { toast(L2('Gerade läuft eine Szene – gleich nochmal versuchen.', 'A scene is playing – try again in a moment.')); return false; }
    const type = mime(); if (!window.VideoEncoder && (!type || !HTMLCanvasElement.prototype.captureStream)) { toast(L2('Dieser Browser kann keine Videos aufnehmen.', 'This browser cannot record video.')); return false; }
    try { window.MOMENTE && MOMENTE.foto && MOMENTE.foto.active && MOMENTE.foto.off(); } catch (e) { /* egal */ }
    try { window.ui && ui.close && ui.close(); } catch (e) { /* egal */ } close();
    const [OW, OH] = FMT[o.fmt] || FMT['9x16'], C = crop(OW, OH);
    const cv = document.createElement('canvas'); cv.width = OW; cv.height = OH; const x = cv.getContext('2d', { alpha: false });
    R = { prog: PROGS.includes(o.prog) ? o.prog : 'begleiten', fmt: o.fmt, len: +o.len || 0, logo: !!o.logo, C, cv, x, vf: 0, rf: 0, warm: 24, on: false, err: 0, ready: false,
      sp0: G.paused ? 0 : (G.S.speed || 1), oTick: SIM.cineTick, type };
    let aTrack = null, sr = 48000;
    if (o.ton) { try { const A = window.SND && SND._rec && SND._rec(); if (A && A.AC && A.AC.state === 'running') { R.dest = A.AC.createMediaStreamDestination(); A.master.connect(R.dest); R.master = A.master; aTrack = R.dest.stream.getAudioTracks()[0] || null; sr = A.AC.sampleRate; } } catch (e) { aTrack = null; } }
    try { G.unselect && G.unselect(); if (SIM.followId) G.follow(0); if (window.STADTLEBEN && STADTLEBEN.watching) STADTLEBEN.unwatch(); } catch (e) { /* egal */ }
    if (G.paused) G.setSpeed(1);
    // Regie-Kamera an (Eingaben ruhen, kein Zoom-Einrasten); SIM.cineTick nur, wenn das Spiel wirklich steht – sonst liefe Wilma doppelt
    const oT = R.oTick; SIM.cineTick = function (dt) { if (G.held || G.paused) return oT.apply(this, arguments); }; G.cine.start();
    shield(true, C); const tm = $('au-tm'); if (tm) tm.textContent = 'REC 0:00';
    try { P[R.prog].init(R); } catch (e) { console.warn('AUFNAHME init', e); }
    virt = true; vts = performance.now(); nextT = vts; Q.clear(); oRAF(pump);
    const me = R;
    wcSetup(R, OW, OH, aTrack, sr).catch(e => { console.warn('AUFNAHME wc', e); return false; }).then(ok => {
      if (R !== me) return;
      if (!ok) {   // Ersatz: MediaRecorder (Zeitstempel = Echtzeit)
        const stream = cv.captureStream(0); R.track = stream.getVideoTracks()[0]; if (aTrack) stream.addTrack(aTrack);
        try { R.mr = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 12e6, audioBitsPerSecond: 160e3 } : undefined); } catch (e) { toast(L2('Aufnahme nicht möglich.', 'Recording failed.')); finish(null); return; }
        R.chunks = []; R.mr.ondataavailable = e => { if (e.data && e.data.size) me.chunks.push(e.data); };
      }
      R.ready = true;
    });
    return true;
  }
  function stop() {
    if (!R || R.stopping) return; const r = R; r.stopping = true; r.w1 = performance.now(); const was = r.on; r.on = false; restore();
    if (!was) return finish(null);
    if (r.enc) { wcFinish(r).then(b => finish(b, r), e => { console.warn(e); finish(null, r); }); return; }
    try { r.mr.onstop = () => finish(new Blob(r.chunks, { type: (r.type || 'video/webm').split(';')[0] }), r); r.mr.stop(); } catch (e) { finish(null, r); }
  }
  function restore() {
    if (!R || R.restored) return; R.restored = true; unvirt();
    try { SIM.cineTick = R.oTick; } catch (e) { /* egal */ } try { G.cine.stop(); } catch (e) { /* egal */ }
    try { if (R.sp0 === 0) G.setSpeed(0); else G.setSpeed(R.sp0); } catch (e) { /* egal */ }
    try { if (R.master && R.dest) R.master.disconnect(R.dest); } catch (e) { /* egal */ }
    shield(false); try { window.ui && ui.update && ui.update(); } catch (e) { /* egal */ }
  }
  function finish(blob, r) {
    r = r || R; if (!r) return; restore(); if (R === r) R = null;
    try { r.track && r.track.stop(); } catch (e) { /* egal */ } try { r.dest && r.dest.stream.getTracks().forEach(t => t.stop()); } catch (e) { /* egal */ }
    if (!blob || !blob.size) { toast(L2('Aufnahme abgebrochen.', 'Recording cancelled.')); return; }
    const ext = /mp4/.test(blob.type) ? 'mp4' : 'webm', d = new Date(), p2 = n => String(n).padStart(2, '0');
    const fn = 'fogwick-' + r.prog + '-' + r.fmt + '-' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes()) + p2(d.getSeconds()) + '.' + ext;
    last = { name: fn, size: blob.size, frames: r.rf, type: blob.type, wc: !!r.enc, ton: r.enc ? !!(r.A && r.A.samples.length) && !r.noTon : !!r.dest, noTon: r.noTon || '', wall: r.w0 ? +(((r.w1 || performance.now()) - r.w0) / 1000).toFixed(1) : 0 };
    const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = fn; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
    toast(L2('Video gespeichert: ', 'Video saved: ') + fn + (r.noTon === 'slow' ? L2(' (ohne Ton – Rechner war zu langsam)', ' (no sound – computer too slow)') : r.noTon === 'pause' ? L2(' (ohne Ton – Aufnahme war unterbrochen)', ' (no sound – recording was paused)') : ''));
  }
  let last = null;
  addEventListener('visibilitychange', () => { if (document.hidden && R) stop(); });

  // ---------- Schnittstelle (auch für Tests) ----------
  window.AUFNAHME = {
    open, close, start, stop, get flag() { return flagOn(); }, set flag(v) { try { if (v) localStorage.setItem(K_FLAG, '1'); else localStorage.removeItem(K_FLAG); } catch (e) { /* egal */ } },
    get active() { return !!R; }, get state() { return R ? { prog: R.prog, fmt: R.fmt, len: R.len, frames: R.rf, vf: R.vf, on: R.on } : null; }, get last() { return last; }, get opt() { return Object.assign({}, opt); }, progs: PROGS.slice(), mime, set _tonMax(v) { tonMax = +v || 1.08; },
  };
})();
