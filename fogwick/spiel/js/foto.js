// Fogwick 1985 – Foto-Modus in HD (js/foto.js)   // 34-HD
//  · FOTO.machen({ w, h, zoom, x, y, zeit, ui, hd }) rechnet EIN stehendes Bild der echten Spielgrafik mit der feinen Ebene in beliebiger Größe (auch größer als der Bildschirm).
//    Wartet, bis Licht, feine Modelle, Kacheln und Figuren fertig sind; Spiel und Bild stehen so lange. Danach sind Ausschnitt, Zoom, Kamera und Pause genau wie vorher.
//    zoom = Ausgabepunkte je Welt-Punkt. Jeder feine Punkt ist genau 1, 2, 3 … Ausgabepunkte groß (gestochen scharf) – der Zoom rastet darum auf gerade Werte ein;
//    fein = 2 | 4 | 'auto': Feinheit der Grafik. auto = 4, wo der Zoom durch 4 teilbar ist (4, 8, 12 …) und am PC, sonst 2; Handy immer 2 (Speicher). fein: 4 rastet auf 4, 8, 12 … ein.
//    unter 1,5 gibt es keine feine Ebene (ein Welt-Punkt = ein Ausgabepunkt). Für weite Bilder in HD: gleicher Ausschnitt in doppelter Größe (3840×2160, zoom 2).
//    bau: false lässt Absteckung, Schild und Antragsteller offener Bauanträge weg (für Werbebilder).
//    momente: false lässt Enten, Schneemänner, Regenbogen und die groben Nebelschwaden (Ebene von momente.js, nur einfache Feinheit) weg.
//    x/y = Bildmitte in Welt-Einheiten (wie G.focus, 16 je Feld), sonst die jetzige Mitte. zeit = 0…1 (Tageszeit nur fürs Bild, S.time bleibt).
//  · Foto-Modus für Spieler: Menü → „Foto-Modus“. Anzeigen weg, Spiel steht, frei schieben/zoomen, Tageszeit, Postkarten-Rahmen, Auslöser.
(() => {
'use strict';
const $ = id => document.getElementById(id), en = () => window.LANG === 'en', L = (d, e) => (en() ? e : d), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const grob = () => !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);
const pause = ms => new Promise(r => { if (ms) setTimeout(r, ms); else { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); } });
let zeit = null, on = false, rechnet = false, abbruch = false;
// Kreativmodus (js/kreativ.js): Foto-Licht gilt nur in KREATIV.bild(…), sonst sind die echten Werte da. Ohne Kreativmodus: einfach fn()
const KR = () => (window.KREATIV && KREATIV.an ? KREATIV : null), licht = fn => { const k = KR(); return k && k.bild ? k.bild(fn) : fn(); };
async function sprungAus() { const k = KR(); if (!k || !k.stopp) return; k.stopp(); for (let i = 0; k.laeuft && i < 100; i++) await pause(20); }
// S.time nur für die Dauer von fn umstellen (alles in einem Stück, ein Speichern dazwischen ist nicht möglich)
function mitZeit(fn, z) { const S = window.SIM && SIM.S, q = z === undefined ? zeit : z; if (!S || q == null) return fn(); const d = KR() && Object.getOwnPropertyDescriptor(S, 'time');
  if (d && d.get) { Object.defineProperty(S, 'time', { configurable: true, enumerable: true, writable: true, value: q }); try { return fn(); } finally { Object.defineProperty(S, 'time', d); } }   /* Kreativmodus: Feld nur überdecken – der Regler gilt vor dem Foto-Licht, die echte Uhrzeit wird nie angefasst */
  const t = S.time; S.time = q; try { return fn(); } finally { S.time = t; } }

// ---------- Ein Foto rechnen ----------
async function machen(o) {
  o = o || {}; const V = window.VIEW && VIEW.foto, N = window.NAH; if (!V || !window.SIM || !SIM.S) throw new Error('FOTO: Spiel läuft nicht'); if (rechnet) throw new Error('FOTO: rechnet schon');
  const t0 = performance.now(), w = Math.round(o.w || 1920), h = Math.round(o.h || 1080), wunsch = o.zoom || 4, z2 = Math.max(1, Math.round(wunsch / 2)) * 2, fein = o.fein === 4 || o.fein === 2 ? o.fein : !grob() && z2 >= 4 && z2 % 4 === 0 ? 4 : 2, K = N ? fein : 2, hd = !!N && o.hd !== false && wunsch >= 1.5;
  let z = hd ? Math.max(1, Math.round(wunsch / K)) * K : Math.max(1, Math.round(wunsch)); const st = hd ? K : 1; while (Math.ceil(w / z) > V.W - 2 || Math.ceil(h / z) > V.H - 2) z += st;   // nie größer als die Karte
  const zt = o.zeit == null ? zeit : clamp(+o.zeit, 0, 0.99999), T = fn => licht(() => mitZeit(fn, zt)), weiter = () => { if (abbruch) { const e = new Error('FOTO: abgebrochen'); e.abbruch = true; throw e; } return performance.now() < max; }, max = t0 + (o.max || 180000), al = window.ALBUM_SAUBER, melde = p => { try { o.fort && o.fort(p); } catch (e) { /* egal */ } };
  const esc = e => { if (e.key === 'Escape') { abbruch = true; e.stopImmediatePropagation(); e.preventDefault(); } }; let d = null, nah = false, out = null, info = null;
  rechnet = true; abbruch = false;
  try {
    addEventListener('keydown', esc, true); await sprungAus(); d = decke(); await pause(30); weiter();
    if (!o.ui) window.ALBUM_SAUBER = 1; V.ohneBau = o.bau === false;
    const [vw, vh] = T(() => V.an({ vw: Math.ceil(w / z), vh: Math.ceil(h / z), zoom: z, x: o.x, y: o.y })), api = V.api;
    // 1) Licht: alles im Bild fertig backen
    if (hd) { nah = true; N.foto.an(api, K); } T(() => V.licht()); let n0 = 0; for (let n = V.backen(); n > 0 && weiter(); n = T(() => V.backen())) { n0 = Math.max(n0, n); melde(0.25 * (1 - n / n0)); if (hd) T(() => N.foto.vorab(api)); await pause(0); }
    // 2) Bild + feine Modelle, Kacheln, Figuren
    let fein = null, offen = { m: 0, f: 0, k: 0 }, cvs = null;
    if (hd) { let k0 = 0;
      for (let v = 0; v < 12; v++) {
        N.foto.neu(); cvs = T(() => V.bild()); offen = T(() => N.foto.vor(api, 40)); if (!(offen.m + offen.f + offen.k)) break;
        while (offen.m + offen.f + offen.k && weiter()) { const s = offen.m * 3 + offen.f + offen.k; k0 = Math.max(k0, s); melde(0.25 + 0.7 * (1 - s / k0)); await pause(offen.k && !offen.m ? 0 : 12); offen = T(() => N.foto.vor(api, 40)); }
        if (performance.now() >= max) { N.foto.neu(); cvs = T(() => V.bild()); break; } }
      fein = T(() => { V.tief(true); try { return N.foto.mal(api); } finally { V.tief(false); } }); }
    else cvs = T(() => V.bild());
    // 3) zusammensetzen – ganzzahlig vergrößert, nichts geglättet
    out = document.createElement('canvas'); out.width = w; out.height = h; const x = out.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#0b1414'; x.fillRect(0, 0, w, h);
    x.drawImage(cvs, 0, 0, vw * z, vh * z); if (fein && fein.cv) x.drawImage(fein.cv, 0, 0, vw * z, vh * z);
    try { const m = o.momente !== false && window.MOMENTE && MOMENTE.zeichne ? T(() => MOMENTE.zeichne()) : null; if (m && (m.width === vw || m.width === vw * (MOMENTE.kf || 1)) /* 46-HD: feine Enten-Ebene */ && m.style.display !== 'none') x.drawImage(m, 0, 0, vw * z, vh * z); } catch (e) { /* Enten fehlen dann */ }
    info = { w, h, zoom: z, wunsch, hd: !!(fein && fein.cv), K: hd ? K : 1, punkt: hd ? z / K : z, vw, vh, figuren: fein ? fein.figuren : null, grob: fein ? fein.grob : 0, offen: offen.m + offen.f + offen.k, zeit: zt };
    if (fein && fein.cv) { fein.cv.width = fein.cv.height = 1; } melde(1);
    await pause(0); weiter();
  } finally { removeEventListener('keydown', esc, true); try { if (nah) N.foto.aus(V.api); } catch (e) { console.error('FOTO', e); } try { window.ALBUM_SAUBER = on ? 1 : al || 0; licht(() => mitZeit(() => V.aus())); if (zt !== zeit) licht(() => mitZeit(() => V.licht())); } finally { rechnet = false; if (d) { await zwei(); d.remove(); } } }
  info.ms = Math.round(performance.now() - t0); info.canvas = out; info.blob = (typ, q) => new Promise((r, j) => out.toBlob(b => (b ? r(b) : j(new Error('FOTO: kein Bild'))), typ || 'image/png', q)); return info;
}
const zwei = () => new Promise(r => { let f = 0; const go = () => { if (!f) { f = 1; r(); } }; requestAnimationFrame(() => requestAnimationFrame(go)); setTimeout(go, 400); });
// Standbild über dem Spiel, solange gerechnet wird (dahinter ändert sich die Leinwand)
function decke() { const c = document.createElement('canvas'), g = $('game'), n = $('nah'), gl = $('nahgl'), m = $('mo-cv'), q = Math.min(2, window.devicePixelRatio || 1); c.id = 'ft-decke'; c.width = Math.round(innerWidth * q); c.height = Math.round(innerHeight * q); const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  for (const e of [g, gl, n, m]) if (e && e.style.display !== 'none' && e.width) { x.globalAlpha = e.style.opacity === '' ? 1 : +e.style.opacity; x.drawImage(e, (e._vx || 0) * q, (e._vy || 0) * q, (parseFloat(e.style.width) || innerWidth) * q, (parseFloat(e.style.height) || innerHeight) * q); }
  c.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:auto;z-index:2'; (n && n.parentNode ? n : g).after(c); return c; }

// ---------- Gezeichnete Symbole (Pixelbilder) ----------
const PAL = { o: '#3b2010', b: '#8a5228', h: '#c98a4a', k: '#2a2430', g: '#5a5564', s: '#c8ccd6', w: '#fff6dc', r: '#d8402a', y: '#ffd24a', z: '#f0a030', c: '#7ad0e8', d: '#2c6a90', n: '#33406e', m: '#e8e4c8', p: '#f2e4c2', t: '#e8406a' };
const BILD = {
  kamera: ['....oooooo......', '...oggggggo.rr..', '.oooookkooooroo.', 'ohhhhhhhhhhhhhho', 'obbyybbssssbbbbo', 'obbyybsooookbbbo', 'okkkksoddddoskko', 'okkksoddccddoskk', 'okkksodcwcddoskk', 'okkksoddcdddoskk', 'okkkksoddddoskko', 'obbbbbsoooosbbbo', 'obbbbbbssssbbbbo', '.oooooooooooooo.'],
  sonne: ['.....y.....', '.y...y...y.', '..y.....y..', '....zzz....', '...zyyyz...', 'yy.zywyz.yy', '...zyyyz...', '....zzz....', '..y.....y..', '.y...y...y.', '.....y.....'],
  mond: ['...oooo....', '..ommmoo...', '.ommmo.....', '.ommo...w..', 'ommmo......', 'ommmo......', 'ommmmo...o.', '.ommmmoooo.', '.ommmmmmmo.', '..oommmoo..', '....ooo....'],
  karte: ['ooooooooooooo', 'opppppppppppo', 'optttttppnnpo', 'opzzzzzppnnpo', 'opyyyyyppnnpo', 'opppppppppppo', 'opbbbbbppbbpo', 'opppppppppppo', 'opbbbpppbbbpo', 'ooooooooooooo'],
  zu: ['oo.....oo', 'orro.orro', '.orroorr.', '..orrrro.', '...orro..', '..orrrro.', '.orroorr.', 'orro.orro', 'oo.....oo'],
};
function symbol(id, k) { const R = BILD[id || 'kamera'], c = document.createElement('canvas'), w = R[0].length, h = R.length; c.width = w; c.height = h; const x = c.getContext('2d'); R.forEach((z, j) => { for (let i = 0; i < w; i++) { const f = PAL[z[i]]; if (f) { x.fillStyle = f; x.fillRect(i, j, 1, 1); } } }); k = k || 1; c.style.cssText = 'image-rendering:pixelated;image-rendering:crisp-edges;width:' + w * k + 'px;height:' + h * k + 'px;vertical-align:-2px;' + (id ? '' : 'margin-right:7px'); c.setAttribute('aria-hidden', 'true'); return c; }

// ---------- Foto-Modus für Spieler ----------
const SCHAU = 'body.ft-an>*:not(#game):not(#nah):not(#nahgl):not(#mo-cv):not(#game-fade):not(#ft-decke):not(#ft-lage):not(#ft-rahmen):not(#ft-leiste):not(#ft-tipp):not(#ft-fertig):not(script):not(style){visibility:hidden!important;opacity:0!important;pointer-events:none!important}';
function css() { if ($('ft-css')) return; const s = document.createElement('style'); s.id = 'ft-css'; s.textContent = SCHAU + `
#ft-lage{position:fixed;inset:0;z-index:3;touch-action:none;cursor:grab}#ft-lage.zieht{cursor:grabbing}
#ft-rahmen{position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:4;pointer-events:none}
#ft-leiste{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 10px);z-index:90;box-sizing:border-box;width:min(calc(100vw - 20px),460px);display:grid;grid-template-columns:1fr auto 1fr;grid-template-areas:"t t t" "r a z";align-items:center;gap:6px 10px;padding:8px 12px 10px;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px var(--woodD,#5a3010),0 5px 0 rgba(45,22,6,.4);color:var(--ink,#3b2414);font-family:Px,monospace;font-size:15px}
#ft-leiste.aus,#ft-tipp.aus{opacity:0;pointer-events:none}
#ft-leiste .ft-t{grid-area:t;display:flex;align-items:center;gap:8px;min-width:0}#ft-leiste .ft-t input{flex:1;min-width:0;height:28px;margin:0;accent-color:#c8682a}#ft-leiste .ft-t button{min-width:74px;min-height:34px;padding:2px 8px;font-size:15px}
#ft-leiste canvas{display:block;flex:none}
#ft-leiste .ft-r{grid-area:r;justify-self:start}#ft-leiste .ft-z{grid-area:z;justify-self:end}#ft-leiste .ft-k{min-height:44px;min-width:44px;padding:4px 10px;display:flex;align-items:center;gap:7px;font-size:15px}
#ft-leiste .ft-k.an{box-shadow:inset 0 0 0 3px #e8a83a}
#ft-ausl{grid-area:a;width:66px;height:66px;min-height:0;padding:0;border-radius:50%;border:4px solid var(--woodD,#5a3010);background:radial-gradient(circle at 50% 35%,#fff6dc,#f0d08a);box-shadow:0 0 0 3px #e8a83a,0 5px 0 2px rgba(45,22,6,.45);display:flex;align-items:center;justify-content:center;cursor:pointer}#ft-ausl:active{transform:translateY(3px);box-shadow:0 0 0 3px #e8a83a,0 2px 0 2px rgba(45,22,6,.45)}
#ft-tipp{position:fixed;width:max-content;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 12px);z-index:90;max-width:calc(100vw - 32px);box-sizing:border-box;padding:6px 12px;border-radius:10px;background:rgba(30,18,10,.82);color:#fff2d0;font:15px/1.25 Px,monospace;text-align:center;transition:opacity .4s;pointer-events:none}
#ft-tipp i{display:block;height:6px;margin-top:5px;border-radius:3px;background:rgba(255,242,208,.2);overflow:hidden}#ft-tipp i b{display:block;height:100%;width:0;background:#f0a030;transition:width .2s}
#ft-fertig{position:fixed;inset:0;z-index:95;display:flex;align-items:center;justify-content:center;background:rgba(20,12,8,.55);padding:12px;box-sizing:border-box;font-family:Px,monospace;color:#3b2414}
#ft-fertig>div{background:#fdf8ea;padding:12px 12px 10px;border-radius:6px;box-shadow:0 0 0 2px #5a3010,0 8px 0 rgba(20,10,4,.45);max-width:100%;max-height:100%;box-sizing:border-box;display:flex;flex-direction:column;gap:9px}
#ft-fertig canvas{display:block;margin:0 auto;box-shadow:inset 0 0 0 1px #b8a27a}#ft-fertig p{margin:0;text-align:center;font-size:15px;line-height:1.2}#ft-fertig .ft-b{display:flex;gap:10px}#ft-fertig .ft-b button{flex:1;min-height:44px;font-size:16px;white-space:nowrap}
@media (max-height:500px){#ft-leiste{width:min(calc(100vw - 20px),700px);grid-template-columns:1fr auto auto auto;grid-template-areas:"t r a z";padding:5px 10px 6px}#ft-ausl{width:52px;height:52px}#ft-fertig>div{flex-direction:row;align-items:center}#ft-fertig .ft-s{display:flex;flex-direction:column;gap:9px;width:170px}#ft-fertig .ft-b{flex-direction:column}}
@media (min-height:501px){#ft-fertig .ft-s{display:flex;flex-direction:column;gap:9px}}`; document.head.appendChild(s); }

let M = null;   // Zustand des offenen Foto-Modus
function open() {
  if (on || rechnet || !window.VIEW || !VIEW.foto || !window.G || !G.S) return false; { const k = KR(); if (k && k.stopp) k.stopp(); } css(); try { ui.close(); } catch (e) { /* egal */ }
  const V = VIEW.foto; M = { st: V.stand(), held: G.held, fol: SIM.followId, al: window.ALBUM_SAUBER || 0, rahmen: false, ptr: new Map(), px: 0 };
  on = true; zeit = null; G.hold(true); try { G.unselect && G.unselect(); } catch (e) { /* egal */ } window.ALBUM_SAUBER = 1; document.body.classList.add('ft-an');
  if (M.st.zf < V.zMin) V.zoom(V.zMin / M.st.zf, innerWidth / 2, innerHeight / 2);
  lage(); leiste(); tipp(grob() ? L('Schieben und mit zwei Fingern zoomen', 'Drag to move, pinch to zoom') : L('Ziehen verschiebt, Mausrad zoomt, Esc schließt', 'Drag to move, wheel to zoom, Esc to close'), 5000);
  addEventListener('keydown', taste, true); addEventListener('resize', groesse); M.iv = setInterval(wache, 200); return true;
}
function close() {
  if (!on || rechnet) return false; const V = VIEW.foto, m = M; removeEventListener('keydown', taste, true); removeEventListener('resize', groesse); clearInterval(m.iv); clearTimeout(tipp.t);
  for (const id of ['ft-lage', 'ft-leiste', 'ft-tipp', 'ft-rahmen', 'ft-fertig']) { const e = $(id); if (e) e.remove(); }
  on = false; zeit = null; M = null; window.ALBUM_SAUBER = m.al; document.body.classList.remove('ft-an'); try { V.setze(m.st); } finally { G.hold(!!m.held);
    try { if (window.G36 && G36.fotoZu) G36.fotoZu(); } catch (e) { console.error('FOTO', e); setTimeout(() => { try { if (!on) { G36.sonneSetzen('mittag'); VIEW.foto.sonne(null); } } catch (e2) { /* egal */ } }, 500); } }   /* 36-GRAFIK: zuletzt – ein Fehler hier lässt nie das Spiel angehalten zurück */
  return true;
}
// Solange offen: Spiel steht, keine Fenster, keine Welt-Symbole (Album-Fotos schalten sie sonst wieder ein)
function wache() { if (!on || rechnet) return; window.ALBUM_SAUBER = 1; try { if (window.ui && ui.open) ui.close(); if (!G.held) G.hold(true); } catch (e) { /* egal */ } }
function groesse() { if ($('ft-rahmen')) rahmen(); const f = $('ft-fertig'); if (f && f._mass) f._mass(); }
function taste(e) { if (!on) return; const k = e.key; if (e.ctrlKey || e.metaKey || e.altKey) return; const V = VIEW.foto, F = $('ft-fertig'), inB = e.target && e.target.closest && e.target.closest('#ft-leiste button,#ft-fertig button');
  if (k === 'Tab' || ((k === 'Enter' || k === ' ') && inB)) { e.stopImmediatePropagation(); return; } if (e.target && e.target.id === 'ft-zeit' && /^Arrow/.test(k)) { e.stopImmediatePropagation(); return; }
  e.stopImmediatePropagation(); e.preventDefault(); if (rechnet) { if (k === 'Escape') abbruch = true; return; }
  if (k === 'Escape') { if (F) F.remove(); else close(); return; } if (F) return;
  if (k === 'Enter' || k === ' ') ausloesen(); else if (k === '+' || k === '=') V.zoom(1.3, innerWidth / 2, innerHeight / 2); else if (k === '-') V.zoom(1 / 1.3, innerWidth / 2, innerHeight / 2);
  else if (k === 'ArrowLeft') V.schieb(60, 0); else if (k === 'ArrowRight') V.schieb(-60, 0); else if (k === 'ArrowUp') V.schieb(0, 60); else if (k === 'ArrowDown') V.schieb(0, -60); }
// eigene Eingabe-Fläche über dem Spiel: Tipps öffnen nichts
function lage() { const el = document.createElement('div'); el.id = 'ft-lage'; document.body.appendChild(el); const V = VIEW.foto, P = M.ptr; const stop = e => { e.stopPropagation(); };
  el.addEventListener('pointerdown', e => { stop(e); if (rechnet) return; if (e.isPrimary) P.clear(); try { el.setPointerCapture(e.pointerId); } catch (er) { /* egal */ } P.set(e.pointerId, { x: e.clientX, y: e.clientY }); el.classList.add('zieht'); });
  el.addEventListener('pointermove', e => { stop(e); const p = P.get(e.pointerId); if (!p || rechnet) return; const a = [...P.values()];
    if (P.size >= 2) { const [u, v] = a, d0 = Math.max(10, Math.hypot(u.x - v.x, u.y - v.y)), mx0 = (u.x + v.x) / 2, my0 = (u.y + v.y) / 2; p.x = e.clientX; p.y = e.clientY; const d = Math.max(10, Math.hypot(u.x - v.x, u.y - v.y)), mx = (u.x + v.x) / 2, my = (u.y + v.y) / 2; V.schieb(mx - mx0, my - my0); if (Math.abs(d / d0 - 1) > 0.001) V.zoom(d / d0, mx, my); }
    else { V.schieb(e.clientX - p.x, e.clientY - p.y); p.x = e.clientX; p.y = e.clientY; } });
  const up = e => { stop(e); P.delete(e.pointerId); if (!P.size) el.classList.remove('zieht'); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { stop(e); e.preventDefault(); if (rechnet) return; const dy = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY; V.zoom(Math.exp(-dy * 0.0015), e.clientX, e.clientY); }, { passive: false }); el.addEventListener('contextmenu', e => e.preventDefault()); }
const uhr = v => { const h = Math.floor(v / 4), m = ':' + String((v % 4) * 15).padStart(2, '0'); return en() ? (h % 12 || 12) + m + (h < 12 ? '\u00a0am' : '\u00a0pm') : String(h).padStart(2, '0') + m; };   // wie die Uhr im Spiel (ui-skin.js)
function knopf(cls, bild, text, fn, gross) { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.append(symbol(bild, gross || 2)); if (text) { const s = document.createElement('span'); s.textContent = text; b.append(s); } b.onclick = e => { e.stopPropagation(); if (!rechnet) fn(b); }; return b; }
function leiste() { const el = document.createElement('div'); el.id = 'ft-leiste'; el.addEventListener('pointerdown', e => e.stopPropagation());
  const t = document.createElement('div'); t.className = 'ft-t'; let sy = symbol('sonne', 2); const r = document.createElement('input'); r.type = 'range'; r.id = 'ft-zeit'; r.min = 0; r.max = 95; r.step = 1; const j = () => Math.round(licht(() => G.S.time) * 96) % 96; r.value = j(); r.setAttribute('aria-label', L('Tageszeit im Bild', 'Time of day in the picture'));
  const b = document.createElement('button'); b.type = 'button'; b.className = 'ghost'; b.id = 'ft-jetzt'; const zeig = () => { const v = +r.value, tag = v >= 24 && v < 80; b.textContent = zeit == null ? L('Jetzt', 'Now') : uhr(v); const n = symbol(tag ? 'sonne' : 'mond', 2); sy.replaceWith(n); sy = n; };
  r.oninput = () => { if (rechnet) return; zeit = +r.value / 96; zeig(); }; b.title = L('Zurück zur jetzigen Uhrzeit', 'Back to the current time'); b.onclick = () => { if (rechnet) return; zeit = null; r.value = j(); zeig(); }; t.append(sy, r, b); el.append(t); zeig(); if (window.G36 && G36.fotoKnopf) G36.fotoKnopf(t, { L, tipp, grob, rechnet: () => rechnet, zeit: () => (zeit != null ? zeit : licht(() => G.S.time)) });   /* 36-GRAFIK: Schalter „Lange Schatten“ (nur PC) */
  const ra = knopf('ghost ft-k ft-r', 'karte', L('Rahmen', 'Frame'), k => { M.rahmen = !M.rahmen; k.classList.toggle('an', M.rahmen); k.setAttribute('aria-pressed', M.rahmen); rahmen(); }); ra.setAttribute('aria-pressed', 'false');
  const au = knopf('', 'kamera', '', () => ausloesen(), 2); au.id = 'ft-ausl'; au.setAttribute('aria-label', L('Foto machen', 'Take photo')); au.title = L('Foto machen', 'Take photo');
  const zu = knopf('ghost ft-k ft-z', 'zu', L('Schließen', 'Close'), () => close()); zu.id = 'ft-zu'; el.append(ra, au, zu); document.body.appendChild(el); }
const jahr = () => String(1985 + Math.floor(((G.S.day || 0) / 4 + 2) / 12));
function rahmen() { let c = $('ft-rahmen'); if (!M || !M.rahmen || !window.MOMART) { if (c) c.remove(); return; } if (!c) { c = document.createElement('canvas'); c.id = 'ft-rahmen'; document.body.appendChild(c); } const q = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(innerWidth * q); c.height = Math.round(innerHeight * q); const x = c.getContext('2d'); MOMART.postcard(x, c.width, c.height, q, jahr());
  try { if (!rahmen.f && document.fonts) { rahmen.f = 1; document.fonts.load('700 20px Px').then(() => rahmen()); } } catch (e) { /* egal */ } }
function tipp(s, ms, balken) { let t = $('ft-tipp'); if (!t) { t = document.createElement('div'); t.id = 'ft-tipp'; document.body.appendChild(t); } t.textContent = s; t.classList.remove('aus'); t.setAttribute('role', 'status'); if (balken) { const i = document.createElement('i'), b = document.createElement('b'); i.append(b); t.append(i); t._b = b; } clearTimeout(tipp.t); if (ms) tipp.t = setTimeout(() => t.classList.add('aus'), ms); return t; }
// Bildgröße: gleicher Ausschnitt wie am Schirm, so groß wie sinnvoll (PC bis 4K, Handy bis 4 Mio. Punkte – Speicher)
function groesseFuer() { const V = G.view, K = window.NAH && !grob() ? 4 : 2, vw = Math.min(V.W - 2, innerWidth / V.SCALE), vh = Math.min(V.H - 2, innerHeight / V.SCALE), max = grob() ? 4e6 : 8.4e6; const f = Math.max(1, Math.floor(Math.sqrt(max / (vw * vh)) / K)), z = f * K; return { w: Math.round(vw) * z, h: Math.round(vh) * z, zoom: z }; }
async function ausloesen() {
  if (rechnet || !on) return null; const o = groesseFuer(), b = $('ft-leiste'); b.classList.add('aus'); const t = tipp(L('Foto wird entwickelt\u00a0…', 'Developing your photo\u00a0…') + (grob() ? '' : L(' Esc bricht ab.', ' Esc cancels.')), 0, true); try { window.SND && SND.play && SND.play('blase'); } catch (e) { /* egal */ }
  let r = null, ab = false; try { r = await machen({ w: o.w, h: o.h, zoom: o.zoom, max: 90000, fort: p => { if (t._b) t._b.style.width = Math.round(p * 100) + '%'; } }); if (M && M.rahmen && window.MOMART) MOMART.postcard(r.canvas.getContext('2d'), r.w, r.h, r.w / innerWidth, jahr()); } catch (e) { ab = !!(e && e.abbruch); if (!ab) console.error('FOTO', e); }
  b.classList.remove('aus'); if (ab) { tipp(L('Foto abgebrochen', 'Photo cancelled'), 2500); return null; } if (!r) { tipp(L('Das Foto hat leider nicht geklappt.', 'Sorry, that photo didn\u2019t work out.'), 4000); return null; } t.classList.add('aus'); FOTO.letztes = { w: r.w, h: r.h, zoom: r.zoom, ms: r.ms, figuren: r.figuren, grob: r.grob, offen: r.offen }; fertig(r); return r;
}
function fertig(r) { const el = document.createElement('div'); el.id = 'ft-fertig'; el.addEventListener('pointerdown', e => e.stopPropagation()); const k = document.createElement('div'), c = document.createElement('canvas'), s = document.createElement('div'), p = document.createElement('p'), bb = document.createElement('div'); s.className = 'ft-s'; bb.className = 'ft-b';
  const mass = el._mass = () => { const quer = innerHeight <= 500, mw = quer ? innerWidth - 250 : Math.min(innerWidth - 48, 760), mh = quer ? innerHeight - 50 : innerHeight - 170, f = Math.min(mw / r.w, mh / r.h), q = Math.min(2, window.devicePixelRatio || 1), w = Math.floor(r.w * f), h = Math.floor(r.h * f); c.width = Math.round(w * q); c.height = Math.round(h * q); c.style.width = w + 'px'; c.style.height = h + 'px'; const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(r.canvas, 0, 0, c.width, c.height); }; mass();
  const teilen = grob() && !!(navigator.share && navigator.canShare); p.textContent = L('Fogwick, Tag ', 'Fogwick, day ') + ((G.S.day | 0) + 1) + ' · ' + r.w + '\u00a0×\u00a0' + r.h; const B = (id, cl, tx, fn) => { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = cl; b.textContent = tx; b.onclick = fn; return b; };
  const zu = () => { el.remove(); r.canvas.width = r.canvas.height = 1; r.canvas = null; }; bb.append(B('ft-weg', 'ghost', L('Weiter', 'Continue'), zu), B('ft-sichern', 'pri', teilen ? L('Teilen', 'Share') : L('Speichern', 'Save'), async () => { if (await sichern(r, teilen)) zu(); }));
  s.append(p, bb); k.append(c, s); el.append(k); document.body.appendChild(el); let blob = null; r.blob().then(b => { blob = r.fertig = b; }).catch(() => { /* beim Speichern neuer Versuch */ }); }
async function sichern(r, teilen) { const fn = 'fogwick-' + ((G.S.day | 0) + 1) + '-' + Date.now().toString(36) + '.png'; let b = r.fertig; try { if (!b) b = await r.blob(); } catch (e) { tipp(L('Bild konnte nicht erstellt werden.', 'Could not create the picture.'), 4000); return false; }
  if (teilen) try { const f = new File([b], fn, { type: 'image/png' }); if (navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Greetings from Fogwick' }); return true; } catch (e) { if (e && e.name === 'AbortError') return false; } } } catch (e) { /* weiter mit Download */ }
  const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = fn; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000); tipp(L('Foto gespeichert', 'Photo saved'), 3000); return true; }

const FOTO = window.FOTO = { machen, mitZeit, symbol, open, close, ausloesen, letztes: null, get on() { return on; }, get rechnet() { return rechnet; }, abbrechen() { if (rechnet) abbruch = true; }, get zeit() { return zeit; } };
})();
