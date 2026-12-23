// bench.js – Belastungstest (Entwickler-Menü → „Belastungstest“). window.BENCH
// Läuft von selbst eine feste Folge von Szenen ab (je ~16–20 s), misst jedes Bild und zeigt oben eine Anzeige (FPS jetzt, Ø, 1 %-Tief,
// längstes Bild, Verlauf). Danach Ergebnis-Karte (Tabelle je Szene, Gerät, Grafikstufe, Version) mit „Senden“, „Kopieren“, „Nochmal“, „Schließen“.
// Spielstand: Während des Tests schreibt NICHTS in den localStorage (Sperre um Storage.prototype, äußerste Hülle), Album-Fotos
// (IndexedDB) werden nicht angefasst. Am Ende wird geprüft, dass der Speicher Byte für Byte gleich ist, und die Seite neu geladen –
// so läuft danach wieder genau der alte Spielstand. Das Ergebnis wartet so lange im sessionStorage.
// Szenen erweiterbar: BENCH.add({ id, de, en, dur, ok(), prep(C), setup(C), step(C, dt, q), end(C) }) – ok() falsch → „nicht im Spiel“.
// Nutzt nur vorhandene Schnittstellen (G, SIM, DEV, REPARATUR, FLART, FINDER, ui, GRAFIK, BAUMOMENT, MOMENTE) – keine fremde Datei wird geändert.
(() => {
  if (window.FOGWICK_DEMO) return;
  // ---------- Senden (Supabase, nur Einfügen erlaubt; Lesen ist gesperrt) – leer = nur „Ergebnis kopieren“ ----------
  const SEND_URL = window.BENCH_SEND_URL != null ? window.BENCH_SEND_URL : 'https://kgwlswqagrxzflypexru.supabase.co/rest/v1/bench_ergebnis';
  const SEND_KEY = window.BENCH_SEND_KEY != null ? window.BENCH_SEND_KEY : 'sb_publishable_wn14nncvKE1IY0VLTLI7aw_E0PpxJ5Y';   // öffentlicher „publishable“ Schlüssel
  const RES_K = 'fogwick_bench_res', NAME_K = 'fogwick_bench_name';

  // ---------- Speicher-Sperre (nur während des Tests aktiv) ----------
  const SP = Storage.prototype, iSet = SP.setItem, iDel = SP.removeItem, iClr = SP.clear;
  let BLOCK = false;
  const isLS = st => { try { return st === window.localStorage; } catch (e) { return false; } };
  SP.setItem = function (k, v) { if (BLOCK && isLS(this)) return; return iSet.call(this, k, v); };
  SP.removeItem = function (k) { if (BLOCK && isLS(this)) return; return iDel.call(this, k); };
  SP.clear = function () { if (BLOCK && isLS(this)) return; return iClr.call(this); };
  // roher Zugriff ohne die Schlüssel-Umleitungen (slots.js / dev.js): benannte Eigenschaften des Storage-Objekts
  const LSraw = () => { const o = {}; try { const ls = window.localStorage; for (const k of Object.keys(ls)) if (k !== NAME_K) o[k] = ls[k]; } catch (e) { /* kein Speicher */ } return o; };
  const hashOf = o => { let h = 0x811c9dc5; for (const k of Object.keys(o).sort()) { const s = k + '\u0001' + o[k] + '\u0002'; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } } return (h >>> 0).toString(16).padStart(8, '0'); };
  const LOAD_HASH = hashOf(LSraw());   // Stand beim Laden der Seite (für Tests: BENCH.hash)

  // ---------- Texte ----------
  const TX = {
    de: {
      title: 'Belastungstest', rec: 'Bildschirmaufnahme jetzt starten!', recS: 'Der Test läuft danach ca. {m} Minuten von selbst – bitte nichts antippen.',
      build: 'Teststadt wird gebaut …', stop: 'Stopp', scene: 'Szene', now: 'jetzt', avg: 'Ø', low: '1 %-Tief', max: 'längstes Bild', slow: 'Bilder > 50 ms',
      resT: 'Ergebnis Belastungstest', skip: 'nicht im Spiel', err: 'Fehler', total: 'Gesamt', dev: 'Gerät', gfx: 'Grafikstufe', ver: 'Version', when: 'Zeit',
      saveOk: 'Spielstand unverändert ✓', saveBad: 'Achtung: Spielstand wurde wiederhergestellt', aborted: 'Test abgebrochen (Teil-Ergebnis)',
      name: 'Name (freiwillig)', nameP: 'z. B. Marcel', send: 'Ergebnis senden', sending: 'Wird gesendet …', sent: 'Gesendet – danke!', sendErr: 'Senden ging nicht – bitte „Kopieren“ nehmen.',
      copy: 'Ergebnis kopieren', copied: 'Kopiert – jetzt in den Chat einfügen', again: 'Nochmal', close: 'Schließen', what: 'Das wird gesendet (keine weiteren Daten):',
      vgl: 'Vergleich', pass: 'Durchgang', ms: 'ms', home: 'Home-Bildschirm', yes: 'ja', no: 'nein', cores: 'Kerne', ram: 'RAM', gpu: 'Grafikchip', scr: 'Bildschirm', brw: 'Browser', os: 'System', model: 'Modell',
      copyFail: 'Kopieren ging nicht – Text unten markieren und kopieren.',
      s_weit: 'Großstadt weit', s_nah: 'Nah-Zoom HD', s_tage: 'Tageswechsel ×3', s_nacht: 'Abend → Nacht', s_bau: '10 Gebäude bauen', s_monat: 'Monatswechsel + Markt',
      s_rep: 'Reparatur-Trupps', s_wetter: 'Regen · Winter · Gewitter', s_fenster: 'Fenster auf/zu', s_max: 'Höchstlast', s_verkehr: 'Verkehr', s_stadion: 'Stadion',
    },
    en: {
      title: 'Stress test', rec: 'Start screen recording now!', recS: 'The test then runs about {m} minutes on its own – please don\u2019t tap.',
      build: 'Building the test town …', stop: 'Stop', scene: 'Scene', now: 'now', avg: 'avg', low: '1 % low', max: 'longest frame', slow: 'frames > 50 ms',
      resT: 'Stress test result', skip: 'not in game', err: 'error', total: 'Total', dev: 'Device', gfx: 'Graphics', ver: 'Version', when: 'Time',
      saveOk: 'Save unchanged ✓', saveBad: 'Note: save was restored', aborted: 'Test stopped (partial result)',
      name: 'Name (optional)', nameP: 'e.g. Marcel', send: 'Send result', sending: 'Sending …', sent: 'Sent – thank you!', sendErr: 'Sending failed – please use “Copy”.',
      copy: 'Copy result', copied: 'Copied – now paste it into the chat', again: 'Again', close: 'Close', what: 'This is what gets sent (nothing else):',
      vgl: 'Comparison', pass: 'Run', ms: 'ms', home: 'Home screen', yes: 'yes', no: 'no', cores: 'Cores', ram: 'RAM', gpu: 'GPU', scr: 'Screen', brw: 'Browser', os: 'System', model: 'Model',
      copyFail: 'Copy failed – select the text below and copy it.',
      s_weit: 'Big city wide', s_nah: 'Close zoom HD', s_tage: 'Day change ×3', s_nacht: 'Evening → night', s_bau: 'Build 10 buildings', s_monat: 'New month + market',
      s_rep: 'Repair crews', s_wetter: 'Rain · winter · storm', s_fenster: 'Windows open/close', s_max: 'Peak load', s_verkehr: 'Traffic', s_stadion: 'Stadium',
    },
  };
  const L = () => (window.LANG === 'en' ? 'en' : 'de');
  const tx = (k, o) => { let s = TX[L()][k] || TX.de[k] || k; for (const q in (o || {})) s = s.split('{' + q + '}').join(o[q]); return s; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const $ = id => document.getElementById(id);
  const S = () => window.G && G.S;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  const safe = f => { try { return f(); } catch (e) { console.warn('BENCH', e); return null; } };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const version = () => { const sc = document.querySelector('script[src*="bench.js"]') || document.querySelector('script[src*="sim.js"]'); const m = sc && /[?&]v=([\w.-]+)/.exec(sc.getAttribute('src')); return (window.FOGWICK_DEMO ? 'Demo ' : '') + (window.GAME_VERSION ? window.GAME_VERSION + ' · ' : '') + (m ? m[1] : 'lokal ' + (document.lastModified || '').slice(0, 10)); };   // R25: Spielversion mit ins Ergebnis

  // ---------- Aussehen ----------
  function css() {
    if ($('bn-css')) return; const st = document.createElement('style'); st.id = 'bn-css';
    st.textContent = 'body.bn-on #goal,body.bn-on #toasts,body.bn-on #heroes,body.bn-on #banner{visibility:hidden!important}'
      + '#bn-hud{position:fixed;left:50%;transform:translateX(-50%);width:min(94vw,440px);z-index:79;pointer-events:none;box-sizing:border-box;background:rgba(20,12,4,.94);border:3px solid #c9a46a;border-radius:10px;padding:4px 8px 6px;color:#ffe9a0;font:13px/1.25 monospace;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 8px;align-items:center}'
      + '#bn-hud .bn-sc{font:15px/1.15 Px,monospace;color:#fff3d0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#bn-hud .bn-st,#bn-hud .bn-s2{white-space:nowrap;overflow:hidden}#bn-hud b{font-size:18px}'
      + '#bn-hud canvas{grid-column:2;grid-row:1/3;width:96px;height:34px;image-rendering:pixelated;background:rgba(0,0,0,.4);border-radius:4px}'
      + '#bn-hud .bn-dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px;vertical-align:0;background:#5c5}'
      + '#bn-hud button{pointer-events:auto;grid-column:2;min-height:28px;padding:0 10px;font:14px/1 Px,monospace}'
      + '#bn-hud .bn-pb{grid-column:1/-1;height:4px;background:rgba(255,255,255,.15);border-radius:2px;overflow:hidden}#bn-hud .bn-pb i{display:block;height:100%;width:0;background:#e9b44c}'
      + '.bn-card{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(94vw,480px);max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);display:flex;flex-direction:column;z-index:80;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px var(--woodD,#5a3010),inset 0 3px 0 var(--papL,#fff6dc),0 6px 0 2px rgba(45,22,6,.4),0 10px 22px rgba(30,15,4,.45);padding:10px 12px;color:var(--ink,#3a2410);box-sizing:border-box;font-family:inherit}'
      + '.bn-card h3{margin:0 0 4px;font-size:21px;font-weight:400;line-height:1.1;color:var(--brass-hi,#7a4a10);flex:none}'
      + '.bn-card .bn-l{overflow-y:auto;overflow-x:hidden;flex:1 1 auto;min-height:0;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}'
      + '.bn-card table{width:100%;border-collapse:collapse;font:12px/1.2 monospace;margin:2px 0 4px}.bn-card th{font:12px/1.1 Px,monospace;text-align:right;padding:2px 3px;border-bottom:2px solid rgba(138,82,40,.45);color:var(--wood,#8a5228)}'
      + '.bn-card td{text-align:right;padding:2px 3px;border-bottom:1px dashed rgba(138,82,40,.25);white-space:nowrap}.bn-card td:first-child,.bn-card th:first-child{text-align:left;white-space:normal;font-family:Px,monospace}.bn-card tr.bn-tot td{font-weight:700;border-top:2px solid rgba(138,82,40,.45)}'
      + '.bn-card .g{background:#cfe9b0}.bn-card .y{background:#f6df8a}.bn-card .r{background:#f2a68f}.bn-card .sk{opacity:.55;text-align:center!important;font-style:italic}'
      + '.bn-card .bn-i{font:12px/1.3 monospace;margin:2px 0;overflow-wrap:anywhere}.bn-card .bn-ok{color:#2f6b1f;font-size:14px;margin:3px 0}.bn-card .bn-bad{color:var(--red,#b0301c);font-size:14px;margin:3px 0}'
      + '.bn-card h4{margin:6px 0 2px;font-size:14px;font-weight:400;color:var(--wood,#8a5228);border-bottom:2px dashed rgba(138,82,40,.35)}'
      + '.bn-card input{width:100%;box-sizing:border-box;font-family:inherit;font-size:16px;padding:4px 8px;border:3px solid var(--wood,#8a5228);border-radius:8px;background:#fffaf0;color:inherit}'
      + '.bn-card .bn-r{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;margin-top:6px;flex:none}.bn-card .bn-r button{min-height:40px;min-width:86px;font-family:inherit;font-size:15px;padding:4px 8px}'
      + '.bn-card .bn-msg{min-height:16px;font-size:13px;margin-top:3px;flex:none}.bn-card textarea{width:100%;height:90px;font:11px monospace;box-sizing:border-box}'
      + '.bn-card .bn-big{font-size:64px;text-align:center;line-height:1;margin:8px 0;color:var(--brass-hi,#7a4a10)}.bn-card .bn-txt{font-size:15px;text-align:center;margin:2px 0}'
      + '.bn-bar{height:16px;border:3px solid var(--wood,#8a5228);border-radius:8px;background:#fffaf0;overflow:hidden;margin:6px 0}.bn-bar i{display:block;height:100%;width:0;background:linear-gradient(#ffd27a,#d99a2b)}'
      + '@media (max-height:500px){.bn-card.bn-res{width:min(97vw,820px);padding:6px 10px}.bn-card td,.bn-card th{padding:1px 3px;line-height:1.1}.bn-card table{font-size:11.5px}.bn-card .bn-i{font-size:11.5px;line-height:1.2}.bn-card .bn-r{margin-top:3px}.bn-card .bn-r button{min-height:36px}.bn-card h4{margin:3px 0 1px}.bn-card.bn-res .bn-l{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:0 12px}.bn-card h3{font-size:18px}}';
    document.head.appendChild(st);
  }
  function card(id, cls, html) {
    css(); const o = $(id); if (o) o.remove();
    const c = document.createElement('div'); c.id = id; c.className = 'bn-card ' + (cls || ''); c.innerHTML = html; document.body.appendChild(c);
    for (const ev of ['pointerdown', 'wheel', 'touchstart']) c.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    for (const ev of ['keydown', 'keyup']) c.addEventListener(ev, e => e.stopPropagation());
    return c;
  }

  // ---------- Gerät automatisch erkennen (niemand muss etwas eintippen) ----------
  const IPHONES = [   // [kurze Seite, lange Seite, dpr, Modelle] – nur Schätzung („ca.“): Safari verrät das Modell nicht
    [320, 568, 2, 'iPhone SE (1.) / 5s'], [375, 667, 2, 'iPhone 6–8 / SE (2./3.)'], [414, 736, 3, 'iPhone 6–8 Plus'], [375, 812, 3, 'iPhone X / XS / 11 Pro / 12–13 mini'],
    [414, 896, 2, 'iPhone XR / 11'], [414, 896, 3, 'iPhone XS Max / 11 Pro Max'], [390, 844, 3, 'iPhone 12 / 13 / 14 / 12–13 Pro / 16e'], [428, 926, 3, 'iPhone 12–13 Pro Max / 14 Plus'],
    [393, 852, 3, 'iPhone 14 Pro / 15 / 15 Pro / 16'], [430, 932, 3, 'iPhone 14 Pro Max / 15 Plus / 15 Pro Max / 16 Plus'], [402, 874, 3, 'iPhone 16 Pro / 17 / 17 Pro'], [440, 956, 3, 'iPhone 16 Pro Max / 17 Pro Max'], [420, 912, 3, 'iPhone Air'],
  ];
  let DEVI = null;
  async function deviceInfo() {
    if (DEVI) return DEVI; const n = navigator, ua = n.userAgent || '', d = {};
    const dpr = Math.round((window.devicePixelRatio || 1) * 100) / 100, sw = screen.width, sh = screen.height;
    d.bildschirm = sw + '×' + sh; d.fenster = innerWidth + '×' + innerHeight; d.dpr = dpr;
    d.kerne = n.hardwareConcurrency || null; d.ram_gb = n.deviceMemory || null;
    d.home = !!((window.matchMedia && matchMedia('(display-mode: standalone)').matches) || n.standalone);
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && n.maxTouchPoints > 1);
    let hi = null; try { if (n.userAgentData && n.userAgentData.getHighEntropyValues) hi = await Promise.race([n.userAgentData.getHighEntropyValues(['model', 'platformVersion', 'fullVersionList']), wait(1500).then(() => null)]); } catch (e) { hi = null; }
    if (ios) {
      const m = /OS (\d+)[_.](\d+)(?:[_.](\d+))?/.exec(ua); d.system = (/iPad/.test(ua) || !/iPhone|iPod/.test(ua) ? 'iPadOS ' : 'iOS ') + (m ? m[1] + '.' + m[2] + (m[3] ? '.' + m[3] : '') : '?');
      const a = Math.min(sw, sh), b = Math.max(sw, sh), f = IPHONES.find(q => q[0] === a && q[1] === b && Math.abs(q[2] - dpr) < 0.2);
      d.modell = /iPad/.test(ua) || !/iPhone|iPod/.test(ua) ? 'iPad (ca.)' : f ? 'ca. ' + f[3] : 'iPhone ' + a + '×' + b + '@' + dpr + 'x';
    } else if (/Android/.test(ua)) {
      const m = /Android ([\d.]+)(?:; ([^;)]+))?/.exec(ua); const pv = hi && hi.platformVersion;
      d.system = 'Android ' + (pv || (m ? m[1] : '?'));
      d.modell = (hi && hi.model) || (m && m[2] && m[2] !== 'K' ? m[2].trim() : 'Android-Gerät');
    } else {
      d.system = /Windows/.test(ua) ? 'Windows' + (hi && hi.platformVersion ? ' (' + hi.platformVersion + ')' : '') : /Mac OS X/.test(ua) ? 'macOS' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : '?';
      d.modell = 'PC';
    }
    // Browser + Version
    let br = '';
    if (hi && hi.fullVersionList) { const l = hi.fullVersionList.filter(x => !/Not.?A.?Brand|Chromium/i.test(x.brand)); const x = l.find(q => !/Google Chrome/.test(q.brand)) || l[0]; if (x) br = x.brand + ' ' + x.version; }
    if (!br) { const R = [[/SamsungBrowser\/([\d.]+)/, 'Samsung Internet'], [/EdgA?\/([\d.]+)/, 'Edge'], [/OPR\/([\d.]+)/, 'Opera'], [/CriOS\/([\d.]+)/, 'Chrome (iOS)'], [/FxiOS\/([\d.]+)/, 'Firefox (iOS)'], [/Firefox\/([\d.]+)/, 'Firefox'], [/Chrome\/([\d.]+)/, 'Chrome'], [/Version\/([\d.]+).*Safari/, 'Safari']];
      for (const [re, nm] of R) { const m = re.exec(ua); if (m) { br = nm + ' ' + m[1]; break; } } if (!br && ios) br = 'Safari / WebView'; }
    d.browser = br || '?';
    // Grafikchip (WebGL)
    try { const cv = document.createElement('canvas'), gl = cv.getContext('webgl') || cv.getContext('experimental-webgl'); if (gl) { const e = gl.getExtension('WEBGL_debug_renderer_info'); d.gpu = String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).slice(0, 120); const lo = gl.getExtension('WEBGL_lose_context'); if (lo) lo.loseContext(); } } catch (e) { /* egal */ }
    if (!d.gpu) d.gpu = '?';
    d.ua = ua.slice(0, 200);
    return (DEVI = d);
  }

  // ---------- Szenen ----------
  const LIST = [];
  const add = sc => { if (!sc || !sc.id) return; const i = LIST.findIndex(x => x.id === sc.id); if (i >= 0) LIST[i] = sc; else LIST.push(sc); return sc; };
  const cam = (x, y, z) => safe(() => G.cine.set(x, y, z));
  // Grundzustand vor jeder Szene: Tag, Tempo 1, kein Regen, alle Fenster zu
  function base(C, time) {
    safe(() => window.ui && ui.close && ui.close()); safe(() => window.FINDER && FINDER.isOpen && FINDER.close());
    safe(() => G.setRain(false)); safe(() => G.setSpeed(1)); if (time != null) safe(() => G.setTime(time));
    if (C.day0 != null && S() && S().day !== C.day0) { S().day = C.day0; }
    if (window.FLART) FLART.markt = null;
  }
  function toWinter(C) { const s = S(); if (!s || !SIM.season) return; let g = 0; while (SIM.season() !== 3 && g++ < 400) s.day++; s.snow = Math.max(s.snow || 0, 0.85); s.snowT = Math.max(s.snowT || 0, 120); s.thaw = 0; s.thawD = s.day; s.winA = 1; }   // 28-WINTER: Schneedecke + Schneefall für die Messung
  function spotsFor(C, n) {   // Bauplätze vorab suchen (nicht in der Messung): verschiedene Gebäude, nah an der Mitte, nicht überlappend
    const B = G.BDEF, tps = Object.keys(B).filter(k => { const d = B[k]; return !d.paint && !d.paintObj && !d.decor && (d.tier || 0) <= 1 && k !== 'rathaus' && k !== 'bushalt' && !(SIM.reqLock && SIM.reqLock(k)); });
    const out = [], used = [], cx = Math.round(C.T.x / 16), cy = Math.round(C.T.y / 16), MW = SIM.MW, MH = SIM.MH, r0 = SIM.rot;
    const free = (x, y, w, h) => !used.some(u => x < u[0] + u[2] + 1 && u[0] < x + w + 1 && y < u[1] + u[3] + 1 && u[1] < y + h + 1);
    for (let i = 0; out.length < n && i < tps.length * 3; i++) {
      const tp = tps[(i * 7) % tps.length]; if (out.some(o => o.tp === tp) && i < tps.length) continue; let best = null, bd = 1e9;
      for (const r of [0, 1]) { SIM.setRot(r); const d = SIM.PD(tp); for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) { const dd = Math.abs(x - cx) + Math.abs(y - cy); if (dd >= bd || !free(x, y, d.w, d.h)) continue; if (SIM.canPlace(tp, x, y)) { bd = dd; best = { tp, x, y, r, w: d.w, h: d.h }; } } }
      if (best) { out.push(best); used.push([best.x, best.y, best.w, best.h]); }
    }
    SIM.setRot(r0); return out;
  }
  function ensureRepair(C) {
    if (!window.REPARATUR || !window.DEV) return; let L = []; try { L = REPARATUR.dienste(); } catch (e) { L = []; }
    if (!L.length) { safe(() => DEV.quietly(() => { const a = DEV.putB('bauhof', Math.round(C.T.x / 16), Math.round(C.T.y / 16)); const b = DEV.putB('handwerk', Math.round(C.T.x / 16), Math.round(C.T.y / 16)); return a || b; })); safe(() => G.debug.hire()); }
  }

  add({ id: 'weit', dur: 18, ok: () => true, setup(C) { base(C, 0.45); cam(C.T.x, C.T.y, C.zmin); }, step: (C, dt, q) => { const a = q * Math.PI * 2; cam(C.T.x + Math.cos(a) * C.T.rw * 0.18, C.T.y + Math.sin(a) * C.T.rh * 0.18, C.zmin * (1 + 0.15 * Math.sin(q * Math.PI))); } });
  add({ id: 'nah', dur: 18, ok: () => true, setup(C) { base(C, 0.45); }, step: (C, dt, q) => { const u = ease(q), L = Math.min(C.T.rw * 0.35, 420); cam(C.T.x - L + 2 * L * u, C.T.y + Math.sin(q * Math.PI * 2) * 40, C.zmax); } });
  // Tageswechsel ×3: dreimal kurz vor 6 Uhr springen (Tempo 3) – gemessen wird der echte Tagesabschluss, kein unrealistischer Zeitraffer
  add({ id: 'tage', dur: 18, ok: () => true, setup(C) { base(C, 0.45); C.tw = 0; safe(() => G.setSpeed(3)); },
    step: (C, dt, q) => { const k = Math.floor(q * 3); if (k < 3 && C.tw <= k) { C.tw = k + 1; safe(() => G.setTime(0.2465)); } cam(C.T.x + Math.sin(q * Math.PI * 2) * 120, C.T.y, C.zmid); },
    end(C) { safe(() => G.setSpeed(1)); C.day0 = S().day; } });
  add({ id: 'nacht', dur: 16, ok: () => true, setup(C) { base(C, 0.72); safe(() => G.setSpeed(Math.max(1, 0.24 * SIM.DAY_SEC / 16))); }, step: (C, dt, q) => cam(C.T.x - 150 + 300 * ease(q), C.T.y - 60 + 120 * q, C.zmid * 1.3), end() { safe(() => G.setSpeed(1)); } });
  add({ id: 'bau', dur: 18, ok: () => !!window.DEV, prep(C) { base(C, 0.45); C.sp = spotsFor(C, 10); C.bi = 0; C.bt = 0; },
    setup(C) { const p = C.sp[0]; if (p) cam(p.x * 16 + 16, p.y * 16 + 16, C.zmid * 1.6); else cam(C.T.x, C.T.y, C.zmid * 1.6); },
    step(C, dt) {
      C.bt -= dt; const s = S(); if (C.bt > 0 || C.bi >= C.sp.length || !s) { const p = C.sp[Math.max(0, C.bi - 1)]; if (p) { const g = G.cine.get(), k = 1 - Math.exp(-dt * 3); cam(g.x + (p.x * 16 + p.w * 8 - g.x) * k, g.y + (p.y * 16 + p.h * 8 - g.y) * k, C.zmid * 1.6); } return; }
      const p = C.sp[C.bi++]; C.bt = 1.6; const d = G.BDEF[p.tp], r0 = SIM.rot; SIM.setRot(p.r); s.gold += (d.cost || 0) + 5; const n0 = s.b.length;
      const ok = safe(() => DEV.quietly(() => G.place(p.tp, p.x, p.y))); SIM.setRot(r0);
      const b = ok && s.b.length > n0 ? s.b[s.b.length - 1] : null;
      if (b && window.BAUMOMENT && !BAUMOMENT.has(b.id)) safe(() => BAUMOMENT.start({ art: 'haus', id: b.id, tx: b.x, ty: b.y, w: SIM.DB(b).w || p.w, h: SIM.DB(b).h || p.h, gebacken: true, hoehe: 24 }));
    } });
  add({ id: 'monat', dur: 16, ok: () => true, setup(C) { base(C, 0.4); C.mt = 0; C.mdone = 0; safe(() => G.setSpeed(3)); if (window.FLART) FLART.markt = 1;
      let m = null; try { const id = window.FLAECHE && FLAECHE.liste('markt')[0]; m = id != null && FLAECHE.mittelpunkt(id); } catch (e) { m = null; } C.mk = m ? [m[0] * 16, m[1] * 16] : [C.T.x, C.T.y]; cam(C.mk[0], C.mk[1], C.zmid * 1.4); },
    step(C, dt, q) { C.mt += dt; if (!C.mdone && C.mt > 2) { C.mdone = 1; const s = S(), M = G.MONTH_DAYS || 4; if (s) { s.day += (M - 1) - (((s.day % M) + M) % M); safe(() => G.setTime(0.2465)); } }   /* letzter Tag des Monats, kurz vor 6 Uhr: der echte Monatsabschluss läuft im Spiel ab */ cam(C.mk[0] + Math.sin(q * 6) * 40, C.mk[1], C.zmid * 1.4); },
    end(C) { if (window.FLART) FLART.markt = null; safe(() => G.setSpeed(1)); C.day0 = S().day; } });
  add({ id: 'rep', dur: 18, ok: () => !!window.REPARATUR, prep(C) { base(C, 0.38); ensureRepair(C); },
    setup(C) { safe(() => G.setSpeed(3)); for (const [k, n] of [['schlagloch', 2], ['lampe', 2], ['muell', 1], ['ast', 1]]) safe(() => REPARATUR.make(k, n, { force: true })); cam(C.T.x, C.T.y, C.zmid * 1.4); },
    step(C, dt) { let w = null; try { w = REPARATUR.wagen.find(v => v.x != null); } catch (e) { w = null; } let tg = w ? [w.x, w.y] : null; if (!tg) { try { const d = REPARATUR.list[0]; if (d) tg = [d.x * 16 + 8, d.y * 16 + 8]; } catch (e) { /* egal */ } }
      if (!tg) return; const g = G.cine.get(), k = 1 - Math.exp(-dt * 2); cam(g.x + (tg[0] - g.x) * k, g.y + (tg[1] - g.y) * k, C.zmid * 1.6); },
    end() { safe(() => G.setSpeed(1)); } });
  add({ id: 'wetter', dur: 18, ok: () => true, setup(C) { base(C, 0.5); safe(() => G.setRain(true)); C.ph = 0; cam(C.T.x, C.T.y, C.zmid * 1.2); },
    step(C, dt, q) {
      if (C.ph === 0 && q > 0.33) { C.ph = 1; toWinter(C); safe(() => G.setRain(false)); for (let i = 0; i < 4; i++) safe(() => window.MOMENTE && MOMENTE.force('snow')); }
      if (C.ph === 1 && q > 0.66) { C.ph = 2; safe(() => G.setRain(true)); safe(() => window.REPARATUR && REPARATUR.ereignis('gewitter', { force: true })); }
      if (C.ph >= 1 && S() && S().rainT > 0) S().rainT = Math.max(S().rainT, 20);
      cam(C.T.x + Math.cos(q * 5) * 90, C.T.y + Math.sin(q * 5) * 50, C.zmid * 1.2);
    } });
  add({ id: 'fenster', dur: 18, ok: () => !!window.ui, setup(C) { base(C, 0.45); C.ft = 0.3; C.fi = 0; cam(C.T.x, C.T.y, C.zmid * 1.3); },
    step(C, dt) {
      C.ft -= dt; if (C.ft > 0) return; C.ft = 1.1; const s = S(), P = s ? s.people.filter(p => !p.main) : [];
      const A = [() => P.length && ui.file({ id: P[(Math.random() * P.length) | 0].id }), () => ui.close(), () => ui.build && ui.build(), () => ui.close(),
        () => window.FINDER && FINDER.open(), () => window.FINDER && FINDER.close(), () => ui.finance && ui.finance(), () => ui.close()];
      safe(A[C.fi++ % A.length]);
    }, end() { safe(() => ui.close()); safe(() => window.FINDER && FINDER.isOpen && FINDER.close()); } });
  add({ id: 'max', dur: 20, ok: () => true, setup(C) { base(C, 0.9); toWinter(C); safe(() => G.setRain(true)); safe(() => window.REPARATUR && REPARATUR.ereignis('gewitter', { force: true })); safe(() => G.setSpeed(3)); },
    step: (C, dt, q) => { if (S() && S().time < 0.85 && S().time > 0.3) safe(() => G.setTime(0.9)); if (S() && S().rainT < 10) S().rainT = 20; const a = q * Math.PI * 2; cam(C.T.x + Math.cos(a) * C.T.rw * 0.22, C.T.y + Math.sin(a) * C.T.rh * 0.22, C.zmid * (0.8 + 0.8 * Math.sin(q * Math.PI))); },
    end() { safe(() => G.setSpeed(1)); safe(() => G.setRain(false)); } });
  // später: Verkehr und Stadien – werden übersprungen, solange es sie im Spiel nicht gibt
  add({ id: 'verkehr', dur: 18, ok: () => !!window.VERKEHR, setup(C) { base(C, 0.33); safe(() => G.setSpeed(2)); }, step: (C, dt, q) => cam(C.T.x - 200 + 400 * ease(q), C.T.y, C.zmid * 1.6) });
  // SPORT: Stadion (Tal-Stadion Stufe 4, Heimspiel unter Flutlicht, volle Ränge, Spieler) – fehlt eines, wird es vor der Messung gebaut (Spielstand wird danach ohnehin neu geladen)
  function ensureStadion(C) { const F = window.FLAECHE, s = S(); if (!F || !s || !SIM.flMalen) return null; let best = null;
    for (const id of F.liste()) { const f = F.get(id); if (f && f.typ === 'sport' && (!best || f.lv > best.lv)) best = f; }
    if (!best || best.lv < 4) { const k0 = s.flags.kapitel, g0 = s.gold; s.flags.kapitel = 3; s.gold = 1e7; const cx = Math.round(C.T.x / 16), cy = Math.round(C.T.y / 16); let hit = null, bd = 1e9;
      for (let y = 1; y < SIM.MH - 7; y++) for (let x = 1; x < SIM.MW - 9; x++) { const dd = Math.abs(x - cx) + Math.abs(y - cy); if (dd >= bd) continue; let ok = true; for (let yy = y; yy < y + 6 && ok; yy++) for (let xx = x; xx < x + 8 && ok; xx++) if (!SIM.flFrei(xx, yy)) ok = false; if (ok) { hit = [x, y]; bd = dd; } }
      if (hit) { const r = SIM.flMalen('sport', hit[0], hit[1], hit[0] + 3, hit[1] + 2), id = r && r.ids && r.ids[0]; if (id) { for (let i = 0; i < 3; i++) SIM.flAusbau(id); SIM.flMalen('sport', hit[0], hit[1], hit[0] + 7, hit[1] + 5); best = F.get(id); } }
      s.flags.kapitel = k0; s.gold = g0; }
    if (!best) return null; const id = F.liste().find(i => F.get(i) === best); return { id, x: (best.box[0] + best.box[2] + 1) * 8, y: (best.box[1] + best.box[3] + 1) * 8 }; }
  function stadionSpiel(C) { const s = S(); if (!C.sta || !s || !s.tal || !s.tal.plan) return; s.tal.plan = s.tal.plan.filter(e => e.id !== 'bench'); const er = s.people.filter(p => p.role === 'erwachsen');
    s.tal.plan.push({ id: 'bench', art: 'spiel', team: 'fussball', d: s.day, std: s.time * 24 - 0.2, dauer: 3, heim: 1, geg: 0, ort: 'f' + C.sta.id, lauf: 1, kader: er.slice(0, 6).map(p => p.id), reihe: s.people.slice(8, 28).map(p => p.id), fb: 8, z: 1200, pl: 1200, erg: { tore: [{ t: 0.3, wir: 1 }], a: 1, b: 0 } }); }
  add({ id: 'stadion', dur: 18, ok: () => !!(window.SPART && window.TALENT && window.FLAECHE), prep(C) { base(C, 0.8); C.sta = ensureStadion(C); },
    setup(C) { base(C, 0.8); safe(() => G.setSpeed(1)); stadionSpiel(C); const t = C.sta || C.T; cam(t.x, t.y, C.zmid * 1.2); },
    step: (C, dt, q) => { const t = C.sta || C.T; cam(t.x - 80 + 160 * ease(q), t.y + 20 * Math.sin(q * 6.28), C.zmid * (1.1 + 0.6 * q)); } });

  // ---------- Messung ----------
  const FRAMES = [];   // Verlauf für den Graphen (letzte 96 Bildzeiten)
  let RUN = null, rafOn = false, lastT = 0;
  function stats(a) {
    const n = a.length; if (!n) return null; let sum = 0, mx = 0, slow = 0; for (const v of a) { sum += v; if (v > mx) mx = v; if (v > 50) slow++; }
    const s = a.slice().sort((x, y) => y - x), k = Math.max(1, Math.ceil(n / 100)); let w = 0; for (let i = 0; i < k; i++) w += s[i];
    return { n, avg: +(n * 1000 / sum).toFixed(1), low: +(1000 / (w / k)).toFixed(1), max: Math.round(mx), slow };
  }
  const amp = (fps, mx) => fps < 24 || mx > 50 ? 'r' : fps < 30 ? 'y' : 'g';
  function loop(t) {
    if (!RUN) { rafOn = false; return; } requestAnimationFrame(loop);
    const dt = lastT ? t - lastT : 0; lastT = t; if (!dt) return;
    const R = RUN, sc = R.sc;
    if (document.hidden) { if (R.rec) R.pauses++; lastT = 0; return; }   // App im Hintergrund: nicht mitzählen
    FRAMES.push(dt); if (FRAMES.length > 96) FRAMES.shift();
    if (sc && R.rec) { R.rec.push(dt); R.el += dt / 1000; const q = clamp(R.el / sc.dur, 0, 1); try { sc.step && sc.step(R.C, Math.min(dt, 100) / 1000, q); } catch (e) { R.err = 1; console.warn('BENCH step', e); } }
    R.hudT -= dt; if (R.hudT <= 0) { R.hudT = 250; hud(); dlgAway(R); }
  }
  // Geschichte-Dialoge/Regie-Momente, die in der Teststadt auftauchen, gleich weitertippen (sonst steht die Zeit) – gezählt im Ergebnis
  function dlgAway(R) {
    const d = $('kdlg'); if (d && R.sc) { R.dlgT = (R.dlgT || 0) + 1; if (R.dlgT >= 3) { R.dlgT = 0; const b = d.querySelector('.kd-ch button'), pp = d.querySelector('.kd-paper'); safe(() => (b || pp || d).click()); R.dlg = (R.dlg || 0) + 1; } } else R.dlgT = 0;
    if (window.REGIE && REGIE.busy) safe(() => REGIE.skip());
  }
  function startLoop() { if (!rafOn) { rafOn = true; lastT = 0; requestAnimationFrame(loop); } }

  // ---------- Anzeige oben ----------
  function hudTop() { let y = 0; for (const id of ['top', 'hband']) { const e = $(id); if (!e) continue; const r = e.getBoundingClientRect(); if (r.height && r.bottom < innerHeight * 0.4 && getComputedStyle(e).visibility !== 'hidden') y = Math.max(y, r.bottom); } return Math.round(y + 4); }
  function hudMake() {
    css(); let h = $('bn-hud'); if (h) return h; h = document.createElement('div'); h.id = 'bn-hud';
    h.innerHTML = '<div class="bn-sc"></div><canvas width="96" height="34"></canvas><div class="bn-st"></div><div class="bn-s2"></div><button type="button">' + esc(tx('stop')) + '</button><div class="bn-pb"><i></i></div>';
    h.querySelector('button').onclick = e => { e.stopPropagation(); if (RUN) RUN.abort = 1; };
    h.querySelector('button').addEventListener('pointerdown', e => e.stopPropagation());
    document.body.appendChild(h); h.style.top = hudTop() + 'px'; return h;
  }
  // Spiel-Knöpfe, die unter der Anzeige lägen (Lupe, Glocke, Post …), während des Tests ausblenden – Fenster/Dialoge bleiben
  const HID = new Set(), KEEP = /^(top|hband|sheet|fi-card|kdlg|kdlgbk|bn-hud|bn-res|bn-cd|bn-prog|game|nah|dv-card)$/;
  function hideUnder(h) {
    const r = h.getBoundingClientRect();
    for (const el of document.body.children) {
      if (HID.has(el) || KEEP.test(el.id || '') || el.tagName === 'CANVAS' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.classList.contains('bn-card')) continue;
      const q = el.getBoundingClientRect(); if (!q.width || !q.height || q.height > innerHeight * 0.6) continue;
      if (q.left < r.right && r.left < q.right && q.top < r.bottom && r.top < q.bottom) { el.style.visibility = 'hidden'; HID.add(el); }
    }
  }
  function hud() {
    const R = RUN; if (!R) return; const h = hudMake(); h.style.top = hudTop() + 'px';
    const sc = R.sc, a = R.rec || [], st = stats(a), recent = stats(FRAMES.slice(-20)), now = recent ? recent.avg : 0, col = st ? amp(st.avg, now ? 0 : 0) : 'g';
    const nm = sc ? (R.passes > 1 ? R.lvl + ' · ' : '') + (R.idx + 1) + '/' + R.total + ' ' + tx('s_' + sc.id) : '';
    h.querySelector('.bn-sc').textContent = nm;
    const C = { g: '#5c5', y: '#e9c13a', r: '#e2553a' }, cNow = now < 24 ? 'r' : now < 30 ? 'y' : 'g';
    h.querySelector('.bn-st').innerHTML = '<span class="bn-dot" style="background:' + C[cNow] + '"></span><b>' + Math.round(now) + '</b> FPS' + (st ? ' · ' + tx('avg') + ' <b>' + Math.round(st.avg) + '</b>' : '');
    h.querySelector('.bn-s2').textContent = st ? '1%-' + (L() === 'en' ? 'low' : 'Tief') + ' ' + Math.round(st.low) + ' · max ' + st.max + ' ms' : '';
    if ((R.hideT = (R.hideT || 0) - 1) <= 0) { R.hideT = 4; hideUnder(h); }
    h.style.borderColor = st ? C[amp(st.avg, st.max)] : '#c9a46a';
    h.querySelector('.bn-pb i').style.width = Math.round(100 * clamp((R.done + (sc ? clamp(R.el / sc.dur, 0, 1) : 0)) / R.total, 0, 1)) + '%';
    const cv = h.querySelector('canvas'), x = cv.getContext('2d'); x.clearRect(0, 0, 96, 34);
    for (const [v, c] of [[1000 / 30, 'rgba(255,255,255,.25)'], [50, 'rgba(226,85,58,.5)']]) { x.fillStyle = c; x.fillRect(0, Math.round(34 - v / 70 * 34), 96, 1); }
    FRAMES.forEach((v, i) => { const hh = Math.min(34, Math.max(1, Math.round(v / 70 * 34))); x.fillStyle = v > 50 ? '#e2553a' : v > 1000 / 30 ? '#e9c13a' : '#7fd36a'; x.fillRect(i, 34 - hh, 1, hh); });
    void col;
  }

  // ---------- Ablauf ----------
  function town() {
    const s = S(), B = s ? s.b : []; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const b of B) { const d = safe(() => SIM.DB(b)) || { w: 1, h: 1 }; x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + (d.w || 1)); y1 = Math.max(y1, b.y + (d.h || 1)); }
    if (x0 > x1) { x0 = 0; y0 = 0; x1 = SIM.MW; y1 = SIM.MH; }
    return { x: (x0 + x1) * 8, y: (y0 + y1) * 8, rw: (x1 - x0) * 16, rh: (y1 - y0) * 16 };
  }
  function zooms(C) { const g = G.cine.get(); cam(g.x, g.y, 0.001); C.zmin = G.cine.get().z; cam(g.x, g.y, 999); C.zmax = G.cine.get().z / 1.1; C.zmid = Math.sqrt(C.zmin * C.zmax) * 0.8; cam(g.x, g.y, g.z); }
  function quiet(on) {   // Meldungen, Lern-Tipps, Regie-Momente, Album während des Tests aus (die Seite wird danach ohnehin neu geladen)
    const u = window.ui;
    if (on) {
      document.body.classList.add('bn-on');
      if (u && u.toast && !RUN.oToast) { RUN.oToast = u.toast; u.toast = () => { }; }
      const A = window.ALBUM; if (A && !RUN.oAlb) { RUN.oAlb = { leeren: A.leeren, snap: A.snap, stadt: A.stadt, text: A.text, klick: A.klick }; A.leeren = () => Promise.resolve(); A.snap = () => null; A.stadt = () => null; A.text = () => null; A.klick = () => null; }
      safe(() => { if (window.LERN) LERN.off = true; }); safe(() => { if (window.REGIE) REGIE.enabled = false; });
    } else {
      document.body.classList.remove('bn-on'); if (u && RUN.oToast) u.toast = RUN.oToast;
    }
  }
  function countdown(sec, mins) {
    return new Promise(res => {
      const c = card('bn-cd', '', '<h3>' + esc(tx('title')) + '</h3><div class="bn-txt"><b>' + esc(tx('rec')) + '</b></div><div class="bn-big" id="bn-n">' + sec + '</div><div class="bn-txt">' + esc(tx('recS', { m: mins })) + '</div>'
        + '<div class="bn-r"><button class="ghost" id="bn-cx">' + esc(tx('stop')) + '</button></div>');
      let n = sec; const iv = setInterval(() => { n--; if (n <= 0) { clearInterval(iv); c.remove(); res(true); } else c.querySelector('#bn-n').textContent = n; }, 1000);
      c.querySelector('#bn-cx').onclick = () => { clearInterval(iv); c.remove(); res(false); };
    });
  }
  async function start(opt) {
    opt = opt || {}; if (RUN || !window.G || !G.S || !window.SIM) return false;
    safe(() => window.DEV && DEV.close()); safe(() => window.ui && ui.close());
    const snap = LSraw(), h0 = hashOf(snap), gq0 = window.GRAFIK ? GRAFIK.choice : 'auto', lv0 = window.GRAFIK ? GRAFIK.level : (window.GQ && GQ.lvl) || '?';
    BLOCK = true;
    RUN = { opt, snap, h0, C: {}, res: [], pauses: 0, hudT: 0, idx: 0, done: 0, total: 0, passes: 1, lvl: lv0, abort: 0, err: 0, t0: Date.now() };
    quiet(true); try { sessionStorage.removeItem(RES_K); } catch (e) { /* egal */ }
    // 1) Teststadt (~1.300 Einwohner) – nur im Speicher
    if (window.DEV && DEV.bigCity) {
      const pc = card('bn-prog', '', '<h3>' + esc(tx('build')) + '</h3><div class="bn-bar"><i style="width:30%"></i></div>'); pc.style.zIndex = 70;
      await wait(50); try { await DEV.bigCity(opt.f || 5, { bench: true, pop: opt.pop || 1300 }); } catch (e) { console.warn(e); } pc.remove();
      safe(() => { if (window.LERN) LERN.off = true; });
      { const F = S() && S().flags; if (F) { F.legende = 1; if (F.foerderKiste == null) F.foerderKiste = 1; } }
    }
    const passes = opt.cmp && window.GRAFIK ? ['high', 'low'] : [gq0 === 'auto' ? lv0 : gq0];
    const act = LIST.filter(sc => safe(() => sc.ok()));
    RUN.passes = passes.length; RUN.total = LIST.length * passes.length;
    const secs = passes.length * act.reduce((n, sc) => n + sc.dur + 0.6, 0);
    safe(() => G.cine.start()); const C = RUN.C; C.T = town(); zooms(C); cam(C.T.x, C.T.y, C.zmin); C.day0 = S().day; safe(() => G.setTime(0.45));
    if (!await countdown(opt.cd != null ? opt.cd : 5, Math.max(1, Math.round(secs / 60)))) { RUN.abort = 1; }
    startLoop();
    for (let pi = 0; pi < passes.length && !RUN.abort; pi++) {
      if (window.GRAFIK) safe(() => GRAFIK.set(passes[pi])); RUN.lvl = passes[pi];
      for (const sc of LIST) {
        if (RUN.abort) break;
        const row = { id: sc.id, lvl: passes[pi] };
        if (!safe(() => sc.ok())) { row.skip = 1; RUN.res.push(row); RUN.done++; continue; }
        RUN.sc = sc; RUN.rec = null; RUN.el = 0; RUN.idx = RUN.done % LIST.length; hud();
        try { sc.prep && sc.prep(C); sc.setup && sc.setup(C); } catch (e) { row.err = 1; console.warn('BENCH setup', e); }
        await wait(0); RUN.rec = []; RUN.el = 0;   // ab jetzt zählt jedes Bild
        const dur = (opt.durK || 1) * sc.dur; sc.dur0 = sc.dur0 || sc.dur; sc.dur = dur;
        while (RUN.el < dur && !RUN.abort) await wait(100);
        sc.dur = sc.dur0;
        Object.assign(row, stats(RUN.rec) || { n: 0 }); if (RUN.err) { row.err = 1; RUN.err = 0; }
        try { sc.end && sc.end(C); } catch (e) { /* egal */ }
        RUN.res.push(row); RUN.rec = null; RUN.done++; await wait(300);
      }
    }
    return finish();
  }
  async function finish() {
    const R = RUN; if (!R) return; R.sc = null;
    const all = []; for (const r of R.res) if (r.n) all.push(r);
    const dev = await deviceInfo();
    const out = { v: 1, ver: version(), t: new Date().toISOString(), lang: L(), grafik: R.passes > 1 ? 'high+low' : R.lvl + (window.GRAFIK && GRAFIK.choice === 'auto' ? ' (auto)' : ''),
      gq0: R.opt.cmp ? 'vergleich' : null, pauses: R.pauses, dlg: R.dlg || 0, abort: R.abort ? 1 : 0, rows: R.res, dev, pop: S() ? S().people.length : 0, bld: S() ? S().b.length : 0 };
    // Speicher prüfen: alles wie vorher? Sonst roh zurückschreiben (benannte Eigenschaften, ohne Umleitungen)
    let now = LSraw(), same = hashOf(now) === R.h0;
    if (!same) { try { const ls = window.localStorage; for (const k of Object.keys(now)) if (!(k in R.snap)) delete ls[k]; for (const k in R.snap) if (ls[k] !== R.snap[k]) ls[k] = R.snap[k]; } catch (e) { console.warn(e); } now = LSraw(); }
    out.saveOk = same; out.saveNow = hashOf(now) === R.h0; out.h0 = R.h0;
    try { sessionStorage.setItem(RES_K, JSON.stringify(out)); } catch (e) { /* egal */ }
    RUN = null; const h = $('bn-hud'); if (h) h.remove();
    // Sperre bleibt bis zum Neuladen an: auch das letzte Speichern beim Verlassen landet nie im Spielstand
    if (window.BENCH_NO_RELOAD) { BLOCK = false; quietRestore(); showResult(out); return out; }
    setTimeout(() => location.reload(), 60); return out;
  }
  function quietRestore() { document.body.classList.remove('bn-on'); for (const el of HID) el.style.visibility = ''; HID.clear(); }

  // ---------- Ergebnis-Karte ----------
  function devLines(d) {
    return [[tx('model'), d.modell], [tx('os'), d.system], [tx('brw'), d.browser], [tx('gpu'), d.gpu], [tx('cores') + ' / ' + tx('ram'), (d.kerne || '?') + ' / ' + (d.ram_gb ? d.ram_gb + ' GB' : '?')],
      [tx('scr'), d.bildschirm + ' · ' + d.fenster + ' · dpr ' + d.dpr], [tx('home'), tx(d.home ? 'yes' : 'no')]];
  }
  function tableHtml(r) {
    const passes = [...new Set(r.rows.map(x => x.lvl))], multi = passes.length > 1;
    let h = '<table><tr><th>' + esc(tx('scene')) + '</th><th>' + esc(tx('avg')) + '</th><th>1%</th><th>max ms</th><th>&gt;50</th></tr>';
    for (const lv of passes) {
      if (multi) h += '<tr><td colspan="5"><b>' + esc(tx('gfx') + ': ' + lv) + '</b></td></tr>';
      const rows = r.rows.filter(x => x.lvl === lv), ok = [], sk = [];
      for (const x of rows) {
        const nm = esc(tx('s_' + x.id) !== 's_' + x.id ? tx('s_' + x.id) : x.id);
        if (x.skip) { sk.push(nm); continue; }
        if (!x.n) { h += '<tr><td>' + nm + '</td><td colspan="4" class="sk">' + esc(tx('err')) + '</td></tr>'; continue; }
        ok.push(x); h += '<tr><td>' + nm + (x.err ? ' *' : '') + '</td><td class="' + amp(x.avg, 0) + '">' + x.avg.toFixed(0) + '</td><td class="' + amp(x.low, 0) + '">' + x.low.toFixed(0) + '</td><td class="' + (x.max > 50 ? 'r' : x.max > 34 ? 'y' : 'g') + '">' + x.max + '</td><td class="' + (x.slow ? (x.slow > 5 ? 'r' : 'y') : 'g') + '">' + x.slow + '</td></tr>';
      }
      if (ok.length) { const n = ok.reduce((a, x) => a + x.n, 0), avg = n / ok.reduce((a, x) => a + x.n / x.avg, 0), low = Math.min(...ok.map(x => x.low)), mx = Math.max(...ok.map(x => x.max)), sl = ok.reduce((a, x) => a + x.slow, 0);
        if (sk.length && lv === passes[passes.length - 1]) h += '<tr><td colspan="5" class="sk" style="text-align:left!important">' + sk.join(', ') + ': ' + esc(tx('skip')) + '</td></tr>';
        h += '<tr class="bn-tot"><td>' + esc(tx('total')) + '</td><td class="' + amp(avg, 0) + '">' + avg.toFixed(0) + '</td><td class="' + amp(low, 0) + '">' + low.toFixed(0) + '</td><td class="' + (mx > 50 ? 'r' : mx > 34 ? 'y' : 'g') + '">' + mx + '</td><td>' + sl + '</td></tr>'; }
    }
    return h + '</table>';
  }
  function textOf(r) {
    const d = r.dev || {}, lines = ['Fogwick Belastungstest · ' + r.ver + ' · ' + new Date(r.t).toLocaleString(L() === 'en' ? 'en-GB' : 'de-AT'), (r.name ? 'Name: ' + r.name : null)];
    for (const [k, v] of devLines(d)) lines.push(k + ': ' + v);
    lines.push(tx('gfx') + ': ' + r.grafik + ' · ' + r.pop + ' Einw. / ' + r.bld + ' Geb.' + (r.abort ? ' · ' + tx('aborted') : '') + (r.pauses ? ' · Pausen: ' + r.pauses : ''));
    lines.push('Szene | Ø FPS | 1%-Tief | max ms | >50ms');
    for (const x of r.rows) lines.push((x.lvl && r.grafik === 'high+low' ? '[' + x.lvl + '] ' : '') + (tx('s_' + x.id) || x.id) + ' | ' + (x.skip ? '-' : x.n ? x.avg + ' | ' + x.low + ' | ' + x.max + ' | ' + x.slow + (x.err ? ' *' : '') : 'Fehler'));
    lines.push((r.saveOk ? tx('saveOk') : tx('saveBad')) + ' · UA: ' + (d.ua || ''));
    return lines.filter(Boolean).join('\n');
  }
  function payload(r) {
    const name = (r.name || '').trim().slice(0, 40) || null, d = Object.assign({}, r.dev);
    const erg = { t: r.t, lang: r.lang, pop: r.pop, bld: r.bld, abort: r.abort, pauses: r.pauses, saveOk: r.saveOk, rows: r.rows.map(x => x.skip ? { id: x.id, lvl: x.lvl, skip: 1 } : { id: x.id, lvl: x.lvl, n: x.n, avg: x.avg, low: x.low, max: x.max, slow: x.slow, err: x.err || 0 }) };
    return { name, geraet: d, version: String(r.ver).slice(0, 40), grafik: String(r.grafik).slice(0, 20), ergebnis: erg };
  }
  async function send(r) {
    if (!SEND_URL) return false;
    const ctl = window.AbortController ? new AbortController() : null, to = setTimeout(() => ctl && ctl.abort(), 12000);
    try { const res = await fetch(SEND_URL, { method: 'POST', headers: { apikey: SEND_KEY, Authorization: 'Bearer ' + SEND_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(payload(r)), signal: ctl ? ctl.signal : undefined }); return res.ok; }
    catch (e) { return false; } finally { clearTimeout(to); }
  }
  async function copyText(s) {
    try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(s); return true; } } catch (e) { /* weiter */ }
    try { const ta = document.createElement('textarea'); ta.value = s; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, s.length); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; }
  }
  function showResult(r) {
    if (!r) return; const d = r.dev || {};
    let nm = ''; try { nm = localStorage.getItem(NAME_K) || ''; } catch (e) { /* egal */ }
    const info = devLines(d).map(([k, v]) => '<div class="bn-i"><b>' + esc(k) + ':</b> ' + esc(v) + '</div>').join('');
    const html = '<h3>' + esc(tx('resT')) + '</h3><div class="bn-l"><div>'
      + '<div class="bn-i">' + esc(tx('ver')) + ': ' + esc(r.ver) + ' · ' + esc(tx('gfx')) + ': <b>' + esc(r.grafik) + '</b> · ' + esc(r.pop) + ' / ' + esc(r.bld) + '</div>'
      + tableHtml(r)
      + '<div class="' + (r.saveOk || r.saveNow ? 'bn-ok' : 'bn-bad') + '">' + esc(r.saveOk ? tx('saveOk') : tx('saveBad')) + (r.abort ? ' · ' + esc(tx('aborted')) : '') + '</div></div>'
      + '<div><h4>' + esc(tx('dev')) + '</h4>' + info + '<div class="bn-i">' + esc(new Date(r.t).toLocaleString(L() === 'en' ? 'en-GB' : 'de-AT')) + '</div>'
      + (SEND_URL ? '<h4>' + esc(tx('name')) + '</h4><input id="bn-nm" maxlength="40" autocomplete="off" placeholder="' + esc(tx('nameP')) + '" value="' + esc(nm) + '">'
        + '<div class="bn-i" style="opacity:.8">' + esc(tx('what')) + ' ' + esc(tx('name')) + ', ' + esc(tx('model')) + ', ' + esc(tx('os')) + ', ' + esc(tx('brw')) + ', ' + esc(tx('gpu')) + ', ' + esc(tx('cores')) + ', ' + esc(tx('ram')) + ', ' + esc(tx('scr')) + ', ' + esc(tx('home')) + ', Browser-Kennung (UA), ' + esc(tx('ver')) + ', ' + esc(tx('gfx')) + ', Tabelle.</div>' : '')
      + '<div id="bn-ta"></div></div></div>'
      + '<div class="bn-msg" id="bn-msg"></div>'
      + '<div class="bn-r">' + (SEND_URL ? '<button class="pri" id="bn-send">' + esc(tx('send')) + '</button>' : '') + '<button class="' + (SEND_URL ? 'ghost' : 'pri') + '" id="bn-copy">' + esc(tx('copy')) + '</button><button class="ghost" id="bn-again">' + esc(tx('again')) + '</button><button class="ghost" id="bn-x">' + esc(tx('close')) + '</button></div>';
    const c = card('bn-res', 'bn-res', html), msg = c.querySelector('#bn-msg'), inp = c.querySelector('#bn-nm');
    const getR = () => { const o = Object.assign({}, r); if (inp) { o.name = inp.value.trim().slice(0, 40); try { localStorage.setItem(NAME_K, o.name); } catch (e) { /* egal */ } } return o; };
    c.querySelector('#bn-copy').onclick = async () => { const s = textOf(getR()); if (await copyText(s)) { msg.textContent = tx('copied'); msg.style.color = '#2f6b1f'; } else { msg.textContent = tx('copyFail'); c.querySelector('#bn-ta').innerHTML = '<textarea readonly>' + esc(s) + '</textarea>'; const ta = c.querySelector('textarea'); ta.focus(); ta.select(); } };
    const sb = c.querySelector('#bn-send');
    if (sb) sb.onclick = async () => { sb.disabled = true; msg.style.color = ''; msg.textContent = tx('sending'); const ok = await send(getR()); if (ok) { msg.textContent = tx('sent'); msg.style.color = '#2f6b1f'; sb.textContent = tx('sent'); r.sent = 1; } else { msg.textContent = tx('sendErr'); msg.style.color = '#b0301c'; sb.disabled = false; c.querySelector('#bn-copy').className = 'pri'; } };
    if (r.sent && sb) { sb.disabled = true; sb.textContent = tx('sent'); }
    c.querySelector('#bn-x').onclick = () => { c.remove(); try { sessionStorage.removeItem(RES_K); } catch (e) { /* egal */ } };
    c.querySelector('#bn-again').onclick = () => { c.remove(); try { sessionStorage.removeItem(RES_K); } catch (e) { /* egal */ } start({ cmp: r.grafik === 'high+low' }); };
    if (inp) { inp.addEventListener('keydown', e => e.stopPropagation()); }
    return c;
  }
  // nach dem Neuladen: Ergebnis zeigen, sobald das Spiel steht
  function pending() { let r = null; try { r = JSON.parse(sessionStorage.getItem(RES_K) || 'null'); } catch (e) { r = null; } if (!r) return; const go = (n) => { if (window.G && G.S && document.body) { setTimeout(() => showResult(r), 600); } else if (n < 100) setTimeout(() => go(n + 1), 200); }; go(0); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pending); else pending();

  window.BENCH = { start, add, list: LIST, stats, deviceInfo, showResult, textOf, payload, get running() { return !!RUN; }, get run() { return RUN; }, get blocked() { return BLOCK; }, hash: () => hashOf(LSraw()), LOAD_HASH,
    stop() { if (RUN) RUN.abort = 1; }, get sendUrl() { return SEND_URL; } };
})();
