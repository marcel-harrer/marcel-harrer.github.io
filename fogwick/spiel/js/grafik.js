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
      d_ultra: 'Alles an, alle Leute zu sehen, weiter herauszoomen – für starke PCs.' },
    en: { title: 'Graphics', auto: 'Automatic', low: 'Low', mid: 'Medium', high: 'High', ultra: 'Ultra', now: 'now', close: 'Done',
      d_auto: 'The game picks for you and quietly steps down one level if it stutters.',
      d_low: 'For older phones: fewer people visible at once, simpler light – the town keeps living anyway.',
      d_mid: 'For most phones: slightly softer glow, up to 120 people visible at once.',
      d_high: 'Full light effects, up to 250 people visible at once – for newer phones and PCs.',
      d_ultra: 'Everything on, everyone visible, zoom out further – for strong PCs.' },
  };
  const L = () => (window.LANG === 'en' ? 'en' : 'de'), tx = k => TX[L()][k] || k;
  const touch = () => !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);
  let choice = 'auto'; try { choice = localStorage.getItem(KEY) || 'auto'; } catch (e) { /* egal */ }
  if (choice !== 'auto' && !P[choice]) choice = 'auto';
  function startLevel() {
    const c = navigator.hardwareConcurrency || 4, m = navigator.deviceMemory || 4;
    if (touch()) return (c <= 4 || m <= 2) ? 'low' : 'mid';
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
    if (last) { const dt = Math.min(250, t - last); acc += dt; n++; sinceChange += dt; }
    last = t;
    if (acc >= 1000) {   // jede Sekunde auswerten
      const fps = n * 1000 / acc; acc = 0; n = 0; const target = touch() ? 30 : 55;
      if (document.hidden) { slow = fast = 0; }
      else { if (fps < target * 0.8) { slow++; fast = 0; } else if (fps > target * 1.4) { fast++; slow = 0; } else { slow = 0; fast = 0; } }
      GQ.fps = Math.round(fps);
      if (choice === 'auto' && sinceChange > 4000 && quiet()) {
        const i = LV.indexOf(autoLv);
        if (slow >= 5 && i > 0) { autoLv = LV[i - 1]; slow = 0; sinceChange = 0; apply(); }
        else if (fast >= 30 && i < LV.indexOf(autoTop)) { autoLv = LV[i + 1]; fast = 0; sinceChange = 0; apply(); }
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // ---------- Einstellung (kleines Fenster aus dem Spielmenü) ----------
  function css() {
    if (document.getElementById('gq-css')) return; const st = document.createElement('style'); st.id = 'gq-css';
    st.textContent = '#gq-card{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(94vw,420px);max-height:94vh;overflow:auto;z-index:70;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px #5a3010,0 6px 0 2px rgba(45,22,6,.4);padding:8px 12px 10px;color:var(--ink,#4a2a12);font:15px/1.3 Px,ui-monospace,monospace}'
      + '#gq-card h3{margin:0 0 6px;font-size:18px}#gq-card .gq-o{display:flex;gap:8px;align-items:flex-start;padding:5px 6px;border:2px solid transparent;border-radius:8px;cursor:pointer;margin-bottom:2px}'
      + '#gq-card .gq-o.on{border-color:var(--wood,#8a5228);background:#fff3d0}#gq-card .gq-o b{min-width:104px;display:inline-block}#gq-card .gq-o span{font-size:13px;line-height:1.2;opacity:.85}'
      + '#gq-card .gq-r{display:flex;justify-content:flex-end;margin-top:6px}#gq-card button{min-height:40px;min-width:92px}'
      + '@media (max-height:480px){#gq-card{width:min(96vw,720px)}#gq-card .gq-l{display:grid;grid-template-columns:1fr 1fr;gap:2px 8px}#gq-card .gq-o span{font-size:12px}}';
    document.head.appendChild(st);
  }
  const label = () => tx('title') + ': ' + tx(choice) + (choice === 'auto' ? ' (' + tx(autoLv) + ')' : '');
  function open() {
    css(); close(); const c = document.createElement('div'); c.id = 'gq-card';
    c.innerHTML = '<h3>' + tx('title') + '</h3><div class="gq-l">' + ['auto'].concat(LV).map(k => '<div class="gq-o' + (k === choice ? ' on' : '') + '" data-k="' + k + '"><b>' + tx(k) + (k === 'auto' ? ' <small>(' + tx('now') + ': ' + tx(autoLv) + ')</small>' : '') + '</b><span>' + tx('d_' + k) + '</span></div>').join('') + '</div><div class="gq-r"><button class="pri" id="gq-ok">' + tx('close') + '</button></div>';
    document.body.appendChild(c);
    c.querySelectorAll('.gq-o').forEach(el => { el.onclick = () => { set(el.dataset.k); open(); }; });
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
  window.GRAFIK = { get choice() { return choice; }, get level() { return level(); }, set, open, close, menuHook, levels: LV, P };
})();
