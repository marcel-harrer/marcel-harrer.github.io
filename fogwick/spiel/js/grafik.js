// grafik.js – Grafikstufen (Automatisch / Niedrig / Mittel / Hoch / Ultra)
// render.js liest window.GQ (aktuelle Werte). Die Automatik wählt eine Startstufe nach Gerät und schaltet still
// einen Schritt zurück, wenn es länger ruckelt – nur in ruhigen Momenten (kein Fenster, kein Dialog, kein Finger auf dem Bild).
(() => {
  const KEY = 'fogwick_grafik';
  const LV = ['low', 'mid', 'high', 'ultra'];
  const P = {
    low:   { maxFig: 60,  cars: 16, bloom: 0, charLights: false, shadow: false, rainK: 0.4, fogEvery: 3, budgetT: 70000,  budgetP: 140000 },
    mid:   { maxFig: 120, cars: 32, bloom: 1, charLights: true,  shadow: true,  rainK: 0.7, fogEvery: 2, budgetT: 100000, budgetP: 200000 },
    high:  { maxFig: 250, cars: 48, bloom: 2, charLights: true,  shadow: true,  rainK: 1,   fogEvery: 2, budgetT: 100000, budgetP: 250000 },
    ultra: { maxFig: 1e9, cars: 48, bloom: 2, charLights: true,  shadow: true,  rainK: 1,   fogEvery: 1, budgetT: 130000, budgetP: 330000 },
  };
  const TX = {
    de: { title: 'Grafik', auto: 'Automatisch', low: 'Niedrig', mid: 'Mittel', high: 'Hoch', ultra: 'Ultra', now: 'jetzt', close: 'Fertig',
      d_auto: 'Das Spiel wählt selbst und schaltet still einen Schritt zurück, wenn es ruckelt.',
      d_low: 'Für ältere Handys: weniger Leute gleichzeitig zu sehen, einfacheres Licht – die Stadt lebt trotzdem weiter.',
      d_mid: 'Für die meisten Handys: etwas schwächeres Leuchten, bis zu 120 Leute gleichzeitig zu sehen.',
      d_high: 'Volle Lichteffekte, bis zu 250 Leute gleichzeitig zu sehen – für neuere Handys und PCs.',
      d_ultra: 'Alles an, alle Leute zu sehen, weiter herauszoomen – für starke PCs.',
      dyn: 'Bild\u00adausschnitt anpassen', d_dyn: 'Ruckelt es ganz weit draußen, rückt das Bild ein kleines Stück heran – flüssiger, gleich scharf.', on: 'An', off: 'Aus',   // 31-PERF
      emp: 'Empfohlen', d_emp: 'Gerät kurz prüfen (2 Sekunden) und die passende Stufe setzen.', empIst: 'Empfohlen für dein Gerät: {s}', mess: 'Gerät wird geprüft …', kerne: '{n} Kerne', gb: '{n} GB' },   // 31-WUNSCH2
    en: { title: 'Graphics', auto: 'Automatic', low: 'Low', mid: 'Medium', high: 'High', ultra: 'Ultra', now: 'now', close: 'Done',
      d_auto: 'The game picks for you and quietly steps down one level if it stutters.',
      d_low: 'For older phones: fewer people visible at once, simpler light – the town keeps living anyway.',
      d_mid: 'For most phones: slightly softer glow, up to 120 people visible at once.',
      d_high: 'Full light effects, up to 250 people visible at once – for newer phones and PCs.',
      d_ultra: 'Everything on, everyone visible, zoom out further – for strong PCs.',
      dyn: 'Adapt view', d_dyn: 'If it stutters when fully zoomed out, the view moves in a little – smoother, just as sharp.', on: 'On', off: 'Off',   // 31-PERF
      emp: 'Recommended', d_emp: 'Check your device briefly (2 seconds) and pick the matching level.', empIst: 'Recommended for your device: {s}', mess: 'Checking your device …', kerne: '{n} cores', gb: '{n} GB' },   // 31-WUNSCH2
  };
  const L = () => (window.LANG === 'en' ? 'en' : 'de'), tx = k => TX[L()][k] || k;
  const touch = () => !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);
  let choice = 'auto'; try { choice = localStorage.getItem(KEY) || 'auto'; } catch (e) { /* egal */ }
  if (choice !== 'auto' && !P[choice]) choice = 'auto';
  const EKEY = 'fogwick_empf';   /* 31-WUNSCH2: Geräte-Empfehlung { lv, dyn, fps } */
  const empfAlt = () => { try { const o = JSON.parse(localStorage.getItem(EKEY) || 'null'); return o && P[o.lv] ? o : null; } catch (e) { return null; } };
  function startLevel() { { const e = empfAlt(); if (e) return e.lv; }
    const c = navigator.hardwareConcurrency || 4, dm = navigator.deviceMemory, m = dm || 4;
    if (touch()) return (c <= 2 || m <= 2 || (c <= 4 && dm)) ? 'low' : 'mid';   /* 34-HANDY: iPhones melden immer 4 Kerne und keinen Speicher – daraus nicht auf „schwach“ schließen; die 2-Sekunden-Messung und die Automatik stufen bei Bedarf herunter */
    return c >= 8 && m >= 8 ? 'high' : 'mid';
  }
  let autoLv = startLevel(), autoTop = autoLv;
  const level = () => (choice === 'auto' ? autoLv : choice);
  const GQ = window.GQ = {};
  function apply() {
    const lv = level(), p = P[lv]; Object.assign(GQ, p, { lvl: lv, choice, budget: coarse => (coarse ? p.budgetT : p.budgetP) });
    try { window.VIEW && VIEW.requal && VIEW.requal(); } catch (e) { /* egal */ }
  }
  apply();
  function set(c) { choice = (c === 'auto' || P[c]) ? c : 'auto'; try { localStorage.setItem(KEY, choice); } catch (e) { /* egal */ } if (choice === 'auto') { autoLv = autoTop = startLevel(); } apply(); }

  // ---------- Automatik: still nachregeln ----------
  let fingers = 0; addEventListener('pointerdown', () => { fingers++; }, true); addEventListener('pointerup', () => { fingers = Math.max(0, fingers - 1); }, true); addEventListener('pointercancel', () => { fingers = Math.max(0, fingers - 1); }, true);
  const quiet = () => { const u = window.ui, G = window.G; return !fingers && !(u && u.open) && !(window.STORY && STORY.showing) && !(G && (G.ghost || G.tool)) && !document.getElementById('gb-card') && !document.getElementById('gq-card') && !document.hidden; };
  let last = 0, acc = 0, n = 0, slow = 0, fast = 0, sinceChange = 0;
  function tick(t) {
    if (window.FOTO && FOTO.rechnet) { last = 0; acc = n = slow = fast = 0; requestAnimationFrame(tick); return; }   /* 34-HD: ein Foto darf dauern, das ist kein Ruckeln */
    if (last) { const dt = Math.min(250, t - last); acc += dt; n++; sinceChange += dt; }
    last = t;
    if (acc >= 1000) {   // jede Sekunde auswerten
      const fps = n * 1000 / acc; acc = 0; n = 0; const target = touch() ? 30 : 55;
      if (document.hidden) { slow = fast = 0; }
      else { if (fps < target * 0.8) { slow++; fast = 0; } else if (fps > target * 1.4) { fast++; slow = 0; } else { slow = 0; fast = 0; } }
      if (window.NAH && NAH.gibtNach) slow = 0;   /* 34-HD: am PC gibt zuerst die feine Ebene nach (nahdetail.js), nicht die Grafikstufe */
      GQ.fps = Math.round(fps);
      try { dynTick(fps); } catch (e) { /* 31-PERF: nur ein Plus */ }
      if (choice === 'auto' && sinceChange > 4000 && quiet()) {
        const i = LV.indexOf(autoLv);
        if (slow >= 5 && i > 0) { autoLv = LV[i - 1]; slow = 0; sinceChange = 0; apply(); }
        else if (fast >= 30 && i < LV.indexOf(autoTop)) { autoLv = LV[i + 1]; fast = 0; sinceChange = 0; apply(); }
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // ---------- 31-PERF: Dynamische Auflösung ----------
  // Ganz weit draußen (Zoom-Untergrenze) und ≥ 2 s unter 40 Bildern/s → render.js hebt die Untergrenze um einen scharfen Schritt an (weniger Bildpunkte, gleich scharf).
  // Zurück erst, wenn es 4 s lang ≥ 55 läuft und die Rechenzeit auch mit mehr Bildpunkten unter 14 ms bliebe; springt es gleich wieder herunter, Sperre 90 s, 180 s … (kein Hin und Her).
  // Nur in ruhigen Momenten, nie während einer Kamerafahrt oder im Bau-Modus. Abschaltbar im Grafik-Fenster (localStorage fogwick_dynres = '0').
  const DKEY = 'fogwick_dynres'; let dynOn = true; try { dynOn = localStorage.getItem(DKEY) !== '0'; } catch (e) { /* egal */ }
  let dynTestOff = false, dynL = 0, dSlow = 0, dFast = 0, dSince = 1e9, dUpAt = -1e9, dLock = 0, dLockN = 0; const dT0 = performance.now();
  function dynSet(l) { dynL = l; dSince = 0; dSlow = 0; dFast = 0; try { window.VIEW && VIEW.dynRes && VIEW.dynRes(l); } catch (e) { /* egal */ } }
  function dynTick(fps) {
    const V = window.VIEW; if (!V || !V.dynInfo) return; dSince += 1000;
    if (!dynOn || dynTestOff) { if (dynL) dynSet(0); return; }
    const I = V.dynInfo(), G = window.G; if (I.lvl !== dynL) dynL = I.lvl;
    if (window.NAH && NAH.gibtNach) { dSlow = 0; dFast = 0; return; }   /* 34-HD: erst die feine Ebene, dann der Bildausschnitt */
    if (document.hidden || !quiet() || (G && G.cine && G.cine.on) || I.ovr || !I.atLimit || (V.bakeQ || 0) > 0 || performance.now() < dT0 + 10000) { dSlow = 0; dFast = 0; return; }   // nicht beim Laden/Nachbacken (kurzes Ruckeln, kein Dauerzustand)
    if (fps < 40) { dSlow++; dFast = 0; } else if (fps >= 55) { dFast++; dSlow = 0; } else { dSlow = 0; dFast = 0; }
    const now = performance.now(), jsMs = (G && G.view && G.view.prof && G.view.prof().frame) || 99;   // Rechenzeit je Bild (Mittel) – die Bildrate selbst ist bei 60 gedeckelt
    if (dSlow >= 2 && dSince > 4000 && I.canDown) { if (now - dUpAt < 15000) { dLockN++; dLock = now + 90000 * dLockN; } dynSet(dynL + 1); }
    else if (dFast >= 4 && dynL > 0 && dSince > 6000 && now > dLock && jsMs / I.ratioUp < 14) { dUpAt = now; dynSet(dynL - 1); }
  }

  // ---------- 31-WUNSCH2: Geräte-Erkennung (erster Start + Knopf „Empfohlen“) ----------
  // Gerät: Bildschirm × devicePixelRatio, Kerne, Speicher, Touch; dazu 2 s Bildrate messen (gedeckelt durch die Bildwiederholrate).
  // Erster Start: Automatik startet auf der Empfehlung (bleibt „Automatisch“, regelt weiter still nach), kurzer Hinweis ohne Unterbrechung.
  // Knopf: setzt die Stufe fest auf die Empfehlung. Eine selbst gewählte Stufe wird beim ersten Start nie überschrieben.
  function geraet() { const n = navigator, sc = window.screen || {}, dpr = Math.min(4, window.devicePixelRatio || 1), w = Math.round((sc.width || innerWidth) * dpr), h = Math.round((sc.height || innerHeight) * dpr);
    return { kerne: n.hardwareConcurrency || 0, gb: n.deviceMemory || 0, dpr, w, h, touch: touch(), px: w * h }; }
  function messen(ms) { return new Promise(res => { let n = 0, t0 = 0, worst = 0, lt = 0; const f = t => { if (!t0) { t0 = lt = t; } else { n++; worst = Math.max(worst, t - lt); lt = t; } if (t - t0 < ms) requestAnimationFrame(f); else res({ fps: n * 1000 / Math.max(1, t - t0), worst }); }; requestAnimationFrame(f); }); }
  function empfehlen(d, m) { const c = d.kerne || 4, g = d.gb || 4; let p = 0;
    p += c >= 8 ? 2 : c >= 6 ? 1 : 0; p += g >= 8 ? 2 : g >= 4 ? 1 : 0; if (!d.touch) p += 1; if (d.px > 5e6) p -= 1;   // sehr viele Bildpunkte (4K, große Retina) kosten
    let i = p >= 5 ? 3 : p >= 3 ? 2 : p >= 1 ? 1 : 0; if (d.touch) i = Math.min(i, 2);   // Handy/Tablet höchstens „Hoch“
    const f = m ? m.fps : 60; if (f < 24) i = 0; else if (f < 40) i = Math.min(i, 1); else if (f < 52) i = Math.min(i, 2);
    const lv = LV[i]; return { lv, dyn: lv !== 'ultra', fps: Math.round(f), d }; }
  let messLauf = null;
  function pruefen() { if (messLauf) return messLauf; const d = geraet(); messLauf = messen(2000).then(m => { messLauf = null; const e = empfehlen(d, m); try { localStorage.setItem(EKEY, JSON.stringify({ lv: e.lv, dyn: e.dyn, fps: e.fps })); } catch (x) { /* egal */ } return e; }); return messLauf; }
  const empfText = e => tx('empIst').replace('{s}', tx(e.lv));
  function dynSetzen(v) { dynOn = !!v; try { localStorage.setItem(DKEY, dynOn ? '1' : '0'); } catch (x) { /* egal */ } if (!dynOn && dynL) dynSet(0); }
  let letzte = empfAlt();
  function empfKnopf() {
    return pruefen().then(e => { letzte = e; set(e.lv); dynSetzen(e.dyn); if (document.getElementById('gq-card')) open(); hinweis(empfText(e)); return e; }); }
  function hinweis(s) { try { if (window.ui && ui.toast) ui.toast(s); } catch (x) { /* egal */ } }
  (function ersterStart() { if (window.FOGWICK_DEMO) return; let neu = false; try { neu = localStorage.getItem(EKEY) === null; } catch (x) { return; } if (!neu) return;
    const t0 = performance.now(), warte = () => { if (document.hidden || !window.G || !G.started || !quiet() || performance.now() - t0 < 6000) { setTimeout(warte, 1500); return; }   // erst, wenn das Spiel ruhig läuft
      pruefen().then(e => { letzte = e; if (choice !== 'auto') return; autoLv = autoTop = e.lv; apply(); let dk = null; try { dk = localStorage.getItem(DKEY); } catch (x) { /* egal */ } if (dk === null) dynSetzen(e.dyn); hinweis(empfText(e)); }); };
    setTimeout(warte, 1500); })();

  // ---------- Einstellung (kleines Fenster aus dem Spielmenü) ----------
  function css() {
    if (document.getElementById('gq-css')) return; const st = document.createElement('style'); st.id = 'gq-css';
    st.textContent = '#gq-card{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(94vw,420px);max-height:94vh;overflow:auto;z-index:70;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px #5a3010,0 6px 0 2px rgba(45,22,6,.4);padding:8px 12px 10px;color:var(--ink,#4a2a12);font:15px/1.3 Px,ui-monospace,monospace}'
      + '#gq-card h3{margin:0 0 6px;font-size:18px}#gq-card .gq-o{display:flex;gap:8px;align-items:flex-start;padding:5px 6px;border:2px solid transparent;border-radius:8px;cursor:pointer;margin-bottom:2px}'
      + '#gq-card .gq-o.on{border-color:var(--wood,#8a5228);background:#fff3d0}#gq-card .gq-o b{min-width:104px;display:inline-block}#gq-card .gq-o span{font-size:13px;line-height:1.2;opacity:.85}#gq-card .gq-dyn{margin-top:6px;background:rgba(138,82,40,.08)}'   /* 31-PERF */
      + '#gq-card .gq-r{display:flex;justify-content:flex-end;gap:8px;margin-top:6px}#gq-card button{min-height:40px;min-width:92px}#gq-card #gq-emp{white-space:nowrap;padding:2px 10px}'   /* 31-WUNSCH2 */
      + '@media (max-height:700px) and (max-width:480px){#gq-card{padding:6px 10px 8px}#gq-card h3{margin-bottom:3px}#gq-card .gq-o{padding:3px 6px}#gq-card .gq-o span{font-size:12px}#gq-card .gq-o b{min-width:96px}}'
      + '@media (max-height:480px){#gq-card{width:min(96vw,720px)}#gq-card .gq-l{display:grid;grid-template-columns:1fr 1fr;gap:2px 8px}#gq-card .gq-o span{font-size:12px}}';
    document.head.appendChild(st);
  }
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const geraetZeile = e => { const d = e.d, a = []; if (d.kerne) a.push(tx('kerne').replace('{n}', d.kerne)); if (d.gb) a.push(tx('gb').replace('{n}', d.gb)); a.push(d.w + '×' + d.h); a.push(e.fps + ' FPS'); return a.join(' · '); };   // 31-WUNSCH2
  const label = () => tx('title') + ': ' + tx(choice) + (choice === 'auto' ? ' (' + tx(autoLv) + ')' : '');
  function open() {
    css(); close(); const c = document.createElement('div'); c.id = 'gq-card';
    c.innerHTML = '<h3>' + tx('title') + '</h3><div class="gq-l">' + ['auto'].concat(LV).map(k => '<div class="gq-o' + (k === choice ? ' on' : '') + '" data-k="' + k + '"><b>' + tx(k) + (k === 'auto' ? ' <small>(' + tx('now') + ': ' + tx(autoLv) + ')</small>' : '') + '</b><span>' + tx('d_' + k) + '</span></div>').join('') + '</div><div class="gq-o gq-dyn" id="gq-dyn"><b>' + tx('dyn') + ': ' + tx(dynOn ? 'on' : 'off') + '</b><span>' + tx('d_dyn') + '</span></div><div class="gq-r"><button class="ghost" id="gq-emp" title="' + esc(letzte && letzte.d ? geraetZeile(letzte) : tx('d_emp')) + '">' + tx('emp') + (letzte ? ': ' + tx(letzte.lv) : '') + '</button><button class="pri" id="gq-ok">' + tx('close') + '</button></div>';   // 31-PERF: Zeile „Bildausschnitt anpassen“
    document.body.appendChild(c);
    c.querySelectorAll('.gq-o[data-k]').forEach(el => { el.onclick = () => { set(el.dataset.k); open(); }; });   // 31-PERF: [data-k]
    { const d = c.querySelector('#gq-dyn'); if (d) d.onclick = () => { dynOn = !dynOn; try { localStorage.setItem(DKEY, dynOn ? '1' : '0'); } catch (e) { /* egal */ } if (!dynOn && dynL) dynSet(0); open(); }; }   // 31-PERF
    { const em = c.querySelector('#gq-emp'); if (em) em.onclick = () => { if (messLauf) return; em.textContent = tx('mess'); em.disabled = true; empfKnopf(); }; }   // 31-WUNSCH2: Knopf „Empfohlen“ (2 s messen, dann Stufe setzen)
    c.querySelector('#gq-ok').onclick = () => { close(); try { window.ui && ui.menu && ui.menu(); } catch (e) { /* egal */ } };
  }
  function close() { const c = document.getElementById('gq-card'); if (c) c.remove(); }
  // Haken im Spielmenü: ein Knopf in der Zeile mit „Ton“
  function menuHook() {
    const snd = document.getElementById('snd'); if (!snd || document.getElementById('kgfx')) return;
    const b = document.createElement('button'); b.id = 'kgfx'; b.className = 'ghost'; b.textContent = label();
    b.onclick = () => { try { window.ui && ui.close && ui.close(); } catch (e) { /* egal */ } open(); };
    snd.insertAdjacentElement('afterend', b);
  }
  window.GRAFIK = { get choice() { return choice; }, get level() { return level(); }, set, open, close, menuHook, levels: LV, P,
    empfehlen: empfKnopf, pruefen, get empf() { return letzte; },   /* 31-WUNSCH2 */
    get dyn() { return { on: dynOn, lvl: dynL, slow: dSlow, fast: dFast, since: dSince, lock: Math.max(0, Math.round(dLock - performance.now())) }; }, dynOff(v) { dynTestOff = !!v; if (v && dynL) dynSet(0); } };   // 31-PERF: dynOff nur für Prüfskripte (nicht gespeichert)
})();
