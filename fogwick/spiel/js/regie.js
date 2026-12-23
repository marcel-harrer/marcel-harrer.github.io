// Fogwick – Regie-Momente in der Spielwelt: Befehle als Daten, sanfte Kamera, Kino-Balken, Tipp = überspringen, danach exakt zurück.
// Befehle: ['camTo', x, y, zoom, dauer] · ['follow', () => figur, dauer] · ['wait', s] · ['bubble', () => figur, art] · ['text', text|{de,en}, dauer] · ['music', name|null] · ['sfx', name] · ['back', dauer]
(() => {
'use strict';
const KEY = 'fogwick_regie';
let enabled = true; try { enabled = localStorage.getItem(KEY) !== 'off'; } catch (e) { /* egal */ }
const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const lang = () => document.documentElement.lang === 'en' ? 'en' : 'de';
const tx = s => { const r = s && typeof s === 'object' ? (s[lang()] || s.de) : s; return window.pName ? window.pName(r) : r; };   // {name} auch in Kamera-Texten (Wilma)
const css = document.createElement('style');
css.textContent = `#regie{position:fixed;inset:0;z-index:200;display:none;pointer-events:auto;touch-action:none}
body.kregie #regie{display:block}body.kregie>*:not(canvas):not(#regie){visibility:hidden!important}
#regie i{position:absolute;left:0;right:0;height:0;background:#07050a;transition:height .5s ease}#regie i.t{top:0}#regie i.b{bottom:0}
body.kregie #regie.in i{height:max(34px,7vh)}
#regie p{position:absolute;left:50%;transform:translateX(-50%);width:max-content;bottom:calc(max(34px,7vh) + 10px);margin:0;max-width:min(92vw,640px);padding:6px 14px;font-size:20px;line-height:1.15;text-align:center;color:#fff3d6;background:#150d08d9;border:2px solid #c9973f;border-radius:4px;opacity:0;transition:opacity .35s}
#regie p.on{opacity:1}#regie small{position:absolute;right:10px;bottom:8px;font-size:13px;color:#b9a98a;opacity:.8}`;
document.head.appendChild(css);
const el = document.createElement('div'); el.id = 'regie'; el.innerHTML = '<i class="t"></i><i class="b"></i><p></p><small></small>'; document.body.appendChild(el);
let run = null, pending = [];
const quiet = () => { const G = window.G, u = window.ui; return G && G.S && !(u && u.open) && !G.ghost && !G.tool && !(window.STORY && STORY.showing) && !document.getElementById('sfb-panel') && !G.cine.on; };
function finish() {
  if (!run) return; const r = run; run = null; cancelAnimationFrame(r.raf);
  const G = window.G; { const c = G.cine.get(); G.cine.set(c.x, c.y, r.home.z); } G.cine.stop();   // 28-FLACKERN: am Ereignis bleiben, nur auf den Zoom von vorher try { window.SND && SND.force && SND.force(null); } catch (e) { /* egal */ }
  if (r.fol) G.follow(r.fol); if (!r.live) G.hold(false); el.classList.remove('in'); document.body.classList.remove('kregie'); el.querySelector('p').classList.remove('on');
  try { r.done && r.done(); } catch (e) { /* egal */ }
}
function tempoHinweis() { const sp = document.getElementById('speed'); if (!sp) return; sp.classList.remove('regie1x'); void sp.offsetWidth; sp.classList.add('regie1x'); setTimeout(() => sp.classList.remove('regie1x'), 4200); try { window.ui && ui.update && ui.update(); } catch (e) { /* egal */ } }
css.textContent += '@keyframes regie1x{0%,100%{box-shadow:0 0 0 0 rgba(255,214,120,0)}50%{box-shadow:0 0 0 4px rgba(255,214,120,.9),0 0 14px 4px rgba(255,214,120,.7)}}#speed.regie1x{animation:regie1x .7s ease-in-out 6;border-radius:999px}';
function start(script, opt) {
  const G = window.G; opt = opt || {};
  const vorspulen = !!(G.S && G.S.story && G.S.story.k2 && G.S.story.k2.bahnFast);   // Bahnhof-Vorspulen (story-k2.js) behält sein Tempo bis 21:40, dann stellt es selbst auf 1×
  if (opt.tempo !== 'halten' && !vorspulen) try { if (!G.paused && (G.S.speed || 1) > 1) { G.setSpeed(1); tempoHinweis(); } } catch (e) { /* egal */ }   // Regel: jede Szene schaltet auf 1× – und es bleibt danach 1× (Spieler stellt selbst wieder schneller)
  const r = run = { steps: script.slice(), i: -1, t: 0, dur: 0, home: G.cine.get(), from: null, fol: G.following || 0, done: opt.done, last: performance.now(), skip: false, born: performance.now() };
  r.live = !!opt.live; if (r.fol) G.follow(0); if (!r.live) G.hold(true); G.cine.start(); document.body.classList.add('kregie'); el.querySelector('small').textContent = tx({ de: 'Tippen: überspringen', en: 'Tap to skip' }); requestAnimationFrame(() => el.classList.add('in'));
  const p = el.querySelector('p');
  const next = () => {
    r.i++; r.t = 0; const s = r.steps[r.i]; if (!s) return finish();
    r.from = G.cine.get(); const k = s[0];
    if (k === 'camTo') { r.dur = s[4] || 1.5; }
    else if (k === 'back') { r.dur = s[1] || 1.5; }
    else if (k === 'follow') { r.dur = s[2] || 6; }
    else if (k === 'wait') { r.dur = s[1] || 1; }
    else if (k === 'text') { p.textContent = tx(s[1]); p.classList.add('on'); r.dur = s[2] || 2.5; }
    else if (k === 'bubble') { try { const f = typeof s[1] === 'function' ? s[1]() : s[1]; f && window.SIM && SIM.bubble(f, s[2] || 'idee', true); } catch (e) { /* egal */ } r.dur = 0; }
    else if (k === 'music') { try { window.SND && SND.force && SND.force(s[1]); } catch (e) { /* egal */ } r.dur = 0; }
    else if (k === 'call') { try { s[1](); } catch (e) { /* egal */ } r.dur = 0; }
    else if (k === 'sfx') { try { window.SND && SND.play(s[1]); } catch (e) { /* egal */ } r.dur = 0; }
    else r.dur = 0;
    if (!r.dur) next();
  };
  const frame = now => {
    if (run !== r) return; const dt = Math.min(0.1, (now - r.last) / 1000); r.last = now; r.t += dt;
    if (r.skip) return finish();
    const s = r.steps[r.i], k = s && s[0], u = r.dur ? Math.min(1, r.t / r.dur) : 1, e = ease(u), F = r.from;
    if (k === 'camTo') G.cine.set(F.x + (s[1] - F.x) * e, F.y + (s[2] - F.y) * e, F.z + ((s[3] || F.z) - F.z) * e);
    else if (k === 'back') G.cine.set(F.x, F.y, F.z + (r.home.z - F.z) * e);   // 28-FLACKERN: nicht zurückfahren – am Ort sanft herauszoomen
    else if (k === 'follow') { let f = null; try { f = typeof s[1] === 'function' ? s[1]() : s[1]; } catch (e2) { /* egal */ } if (f) { const c = G.cine.get(), q = Math.min(1, dt * 3.5); G.cine.set(c.x + (f.x - c.x) * q, c.y + (f.y - c.y) * q, c.z); } else r.t = r.dur; }
    if (k === 'text' && u >= 1) p.classList.remove('on');
    if (u >= 1) next();
    if (run === r) r.raf = requestAnimationFrame(frame);
  };
  next(); if (run === r) r.raf = requestAnimationFrame(frame);
}
el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (run && performance.now() - run.born > 500) run.skip = true; });
// Warteschlange: startet nur in einer ruhigen Lücke, wartet höchstens ~60 s
function request(id, make, opt) {
  if (!enabled || run || pending.some(p => p.id === id)) return false;
  pending.push({ id, make, opt: opt || {}, t0: performance.now() }); return true;
}
setInterval(() => {
  const G = window.G; if (!G || !G.S || !G.cine) return;
  // Auslöser der eingebauten Momente (je Spielstand nur einmal)
  const F = G.S.flags || (G.S.flags = {});
  if (enabled && !run) {
    if (G.wilma && !F.regie_wilma && !G.wilma.gone) request('wilma', MOMENTS.wilma, { once: 'regie_wilma', valid: () => !!G.wilma });
  }
  if (run && performance.now() - run.born > 45000) finish();   // Sicherheitsnetz: kein Moment hängt länger als 45 s
  if (run || !pending.length) return; const p = pending[0];
  if (performance.now() - p.t0 > 60000 || (p.opt.valid && !p.opt.valid())) { pending.shift(); return; }
  if (!quiet()) return;
  pending.shift(); const sc = p.make(); if (!sc) return; if (p.opt.once) F[p.opt.once] = 1; start(sc, p.opt);
}, 500);
const MOMENTS = {
  // Wilma erscheint zum ersten Mal: hin zur Laterne/zum Friedhof, heranzoomen, Spuk-Melodie, ihr ein Stück folgen, zurück
  wilma() { const G = window.G, w = G.wilma; if (!w) return null; const z = Math.min(6, Math.max(G.cine.get().z + 1.5, 4)), W = () => window.G.wilma;
    return [['music', 'musik_spuk'], ['camTo', w.ox, w.oy, z, 2.4], ['sfx', 'geist'], ['text', { de: 'Was schwebt da im Nebel …?', en: 'What is that, drifting in the fog …?' }, 2.6], ['follow', W, 7], ['text', { de: 'Wilma. Sie sucht etwas – schon sehr lange.', en: 'Wilma. She has been searching for something – for a very long time.' }, 3], ['back', 2]]; },
  // Die ersten Zuzügler stehen an der Bushaltestelle
  // Der Bus der Zuzügler: mitfahren, beim Halten kurz stehen bleiben, beim Wegfahren ein Stück folgen, zurück
  // Bus-Ankunft: Kamera steht an der Haltestelle im Dorf, der Bus fährt ins Bild – nie hinaus in den Nebel (Ziel je Bild aus dem echten Bus, aber nur nahe der Haltestelle)
  bus() { const G = window.G, B = () => window.SIM && SIM.bus, hs = G.S.b.find(b => b.t === 'bushalt'), rh = G.S.b.find(b => b.t === 'rathaus'); if (!B() || !hs) return null; const z = Math.min(5, Math.max(G.cine.get().z + 1, 3.5));
    const H = { x: hs.x * 16 + 8, y: hs.y * 16 - 2 }; if (rh) { H.x += ((rh.x + 1.5) * 16 - H.x) * 0.3; H.y += ((rh.y + 1.5) * 16 - H.y) * 0.3; }   // etwas Richtung Dorf: kein Nebelrand unten im Bild
    const nah = () => { const b = B(); if (!b) return H; const d = Math.hypot(b.x - H.x, b.y - H.y); if (d > 170) return H; const k = Math.max(0, 1 - d / 170) * 0.5; return { x: H.x + (b.x - H.x) * k, y: H.y + (b.y - 10 - H.y) * k }; };
    const da = () => { const b = B(), S = hs.x * 16 + 8, T = hs.y * 16 + 8; if (!b || b.ph !== 'in' || Math.hypot(b.x - S, b.y - T) < 40) return null; return nah(); };   // wartet, bis der Bus an der Haltestelle ist (höchstens 7 s)
    return [['camTo', H.x, H.y, z, 0.9], ['follow', da, 7], ['text', { de: 'Der Bus ist da – jemand möchte nach Fogwick ziehen!', en: 'The bus is here – someone wants to move to Fogwick!' }, 2.6], ['follow', nah, 1.2], ['back', 1.4]]; },
};
window.REGIE = { play: (script, opt) => { if (run) return false; start(script, opt); return true; }, request, skip: () => { if (run) run.skip = true; }, get busy() { return !!run; }, get pending() { return pending.length; },
  get enabled() { return enabled; }, set enabled(v) { enabled = !!v; try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch (e) { /* egal */ } if (!enabled) { pending = []; if (run) run.skip = true; } }, MOMENTS };
})();
