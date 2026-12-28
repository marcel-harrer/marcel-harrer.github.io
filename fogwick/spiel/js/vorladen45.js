// 45-VORLADEN (js/vorladen45.js): feine Grafik (HD) vorher laden statt beim Wischen.
//  1 Ladeseite (gezeichnete Straße im Nebel, echter Fortschritt; nach einigen Sekunden „Weiter“, der Rest läuft still weiter)
//  2 Fertige feine Modelle bleiben im Gerät: eigene Datenbank „fogwick_hd“ (IndexedDB) – nie im Speicher der Städte; Schlüssel = Prüfsumme der Zeichendateien
//  3 Im Spiel in Leerlauf-Zeit weiter: zuerst in Wischrichtung, dann ringsum, bis die ganze Stadt fein da ist (Feinheit 2; Feinheit 4 bleibt nur für den Ausschnitt)
// Haken (45-VORLADEN): nahdetail.js (NAH.vor), render.js (VIEW.vor45, Bildschleife, weiches Einblenden), index.html (Skriptzeile früh, damit die Ladeseite vor dem Start steht).
// Prüfen: ?vor=0 = alles aus (wie früher). VOR45.stand zeigt Zahlen.
(() => {
'use strict';
const q = new URLSearchParams(location.search), ls = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, now = () => performance.now(), safe = (f, d) => { try { return f(); } catch (e) { return d; } };
if (q.get('vor') === '0' || q.has('bench')) return;
const FINGER = !!(window.matchMedia && matchMedia('(pointer:coarse)').matches), MB = 1048576;
const hdAus = () => window.GQ && GQ.hd === 'aus' || window.GRAFIK && GRAFIK.choice === 'low' || (!window.GRAFIK && (ls('fogwick_grafik') === 'low' || safe(() => JSON.parse(ls('fogwick_gopt') || '{}').hd, '') === 'aus'));
const FRISCH = q.get('new') === '1' || q.get('kreativ') === 'neu';
const V = window.VOR45 = { deckt: false, richtung: [0, 0], stand: {}, db: null };

// ---------- Absturz-Schutz: endete die letzte Sitzung mitten im Vorladen (iPhone wirft die Seite bei Speichermangel weg), wird halb so viel vorgehalten ----------
const MK = 'fogwick_vor45', merk = safe(() => JSON.parse(ls(MK) || '{}'), {}) || {}; let stufe = Math.min(3, (+merk.s || 0) + (merk.l ? 1 : 0));
const schreibe = l => { try { localStorage.setItem(MK, JSON.stringify({ s: stufe, l: l ? 1 : 0 })); } catch (e) { /* kein Platz: egal */ } };
if (merk.l) schreibe(0);
addEventListener('pagehide', () => schreibe(0)); document.addEventListener('visibilitychange', () => { if (document.hidden) schreibe(0); });
const DM = +navigator.deviceMemory || 0, GRENZE = (FINGER ? (DM && DM <= 2 ? 20 : DM && DM <= 3 ? 32 : 48) : 160) * MB / Math.pow(2, stufe);   // Arbeitsspeicher für feine Kacheln

// ---------- 2 Gerätespeicher ----------
const DB = (() => {
  const DECKEL = (FINGER ? 40 : 120) * MB; let db = null, ver = '', idx = null, neu = new Map(), t = 0, aus = false;
  const auf = () => new Promise(ok => { if (!window.indexedDB) return ok(null); const z = setTimeout(() => ok(null), 2500); try { const r = indexedDB.open('fogwick_hd', 1); r.onupgradeneeded = () => { r.result.createObjectStore('m'); r.result.createObjectStore('i'); }; r.onsuccess = () => { clearTimeout(z); r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = r.onblocked = () => { clearTimeout(z); ok(null); }; } catch (e) { clearTimeout(z); ok(null); } });
  const lies = (st, keys) => new Promise(ok => { const out = new Map(); if (!db || !keys.length) return ok(out); try { const x = db.transaction(st), s = x.objectStore(st); for (const k of keys) { const r = s.get(k); r.onsuccess = () => { if (r.result) out.set(k, r.result); }; } x.oncomplete = () => ok(out); x.onerror = x.onabort = () => ok(out); } catch (e) { ok(out); } });
  // viele Modelle auf einmal: Schlüssel-Bereiche zu je 40 Stück (ein Ereignis je Bereich statt eines je Modell)
  const liesViele = keys => new Promise(ok => { const out = new Map(), soll = new Set(keys), alle = [...idx.keys()].sort(); if (!db || !keys.length) return ok(out); try { const x = db.transaction('m'), s = x.objectStore('m');
    for (let i = 0; i < alle.length; i += 40) { const T = alle.slice(i, i + 40); if (!T.some(k => soll.has(k))) continue; const r = s.getAll(IDBKeyRange.bound(T[0], T[T.length - 1])); r.onsuccess = () => { for (const o of r.result) if (o && soll.has(o.k)) out.set(o.k, o); }; } x.oncomplete = () => ok(out); x.onerror = x.onabort = () => ok(out); } catch (e) { ok(out); } });
  // Prüfsumme über alles, was der Bau-Thread lädt (hdworker.js nennt seine Dateien selbst). Je ?v= einmal rechnen und merken; auf dem eigenen Rechner immer neu.
  async function pruefsumme() { const s = [...document.scripts].find(e => /\/render\.js/.test(e.src)); if (!s || !(window.crypto && crypto.subtle)) return ''; const zusatz = window.G36 ? Object.keys(G36.teile).filter(k => G36.teile[k]).join(',') : '', vq = (/\?.*$/.exec(s.src) || [''])[0], mk = 'v' + vq;
    const lokal = /^(localhost|127\.)/.test(location.hostname); let h = lokal || !vq ? '' : (await lies('i', [mk])).get(mk) || '';
    if (!h) { const url = n => s.src.replace(/render\.js/, n), w = await (await fetch(url('hdworker.js'))).text(), n = [...new Set([...w.matchAll(/'([\w-]+\.js)'/g)].map(m => m[1]))].filter(f => !/people|leben-art\.js|aktivitaet/.test(f)); let ges = w;
      for (const x of await Promise.all(n.map(f => fetch(url(f)).then(r => r.ok ? r.text() : '').catch(() => '')))) ges += '\n' + x.length + x;
      h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ges)))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
      if (!lokal && vq) try { db.transaction('i', 'readwrite').objectStore('i').put(h, mk); } catch (e) { /* egal */ } }
    return h + '|' + zusatz; }
  const bytes = o => o.rgb.byteLength + o.dep.byteLength + o.sh.byteLength + (o.emi ? o.emi.byteLength : 0);
  return { get an() { return !!db && !!ver && !aus; }, get n() { return idx ? idx.size : 0; },
    async start() { db = await auf(); if (!db) return false; try { ver = await pruefsumme(); } catch (e) { ver = ''; } if (!ver) return false;
      const m = (await lies('i', ['stand'])).get('stand'); if (!m || m.ver !== ver) { idx = new Map(); try { const x = db.transaction(['m', 'i'], 'readwrite'); x.objectStore('m').clear(); x.objectStore('i').put({ ver, l: [] }, 'stand'); } catch (e) { aus = true; } } else idx = new Map(m.l); return !aus; },   // andere Zeichnung → alles Alte weg
    async hol(keys) { if (!this.an) return new Map(); const da = keys.filter(k => idx.has(k)), tag = Math.floor(Date.now() / 864e5); for (const k of da) idx.get(k)[1] = tag; const r = await (da.length > 12 ? liesViele(da) : lies('m', da)); for (const k of da) if (!r.has(k)) idx.delete(k); for (const [k, o] of r) if (!(o && o.rgb instanceof Uint32Array && o.rgb.length === o.w * o.h && o.dep.length === o.rgb.length)) { r.delete(k); idx.delete(k); } return r; },
    leg(k, o) { if (!this.an || k.indexOf('~') >= 0) return; neu.set(k, { k, w: o.w, h: o.h, ax: o.ax, ay: o.ay, rgb: o.rgb, emi: o.emi || null, dep: o.dep, sh: o.sh }); if (!t) t = setTimeout(() => { t = 0; this.schreib(); }, 1500); },
    schreib() { if (!this.an || !neu.size) return; const L = [...neu]; neu = new Map(); const tag = Math.floor(Date.now() / 864e5);
      try { const x = db.transaction(['m', 'i'], 'readwrite'), s = x.objectStore('m'); for (const [k, o] of L) { s.put(o, k); idx.set(k, [bytes(o), tag]); }
        let sum = 0; for (const v of idx.values()) sum += v[0]; if (sum > DECKEL) for (const [k, v] of [...idx].sort((a, b) => a[1][1] - b[1][1])) { if (sum <= DECKEL * 0.85) break; sum -= v[0]; idx.delete(k); s.delete(k); }
        x.objectStore('i').put({ ver, l: [...idx] }, 'stand'); x.onabort = x.onerror = e => { aus = true; if (e && e.preventDefault) e.preventDefault(); }; } catch (e) { aus = true; } } };   // kein Platz → still ohne Gerätespeicher
})(); V.db = DB;

// ---------- 1 Ladeseite ----------
const EN = () => (window.LANG ? LANG === 'en' : ((ls('nebeltal_lang') || ls('monsterspa_lang') || (navigator.language || 'de')).toLowerCase().slice(0, 2) !== 'de'));
const ZEILEN = [['Rosie putzt die Fenster …', 'Rosie is cleaning the windows …'], ['Die Laternen werden angezündet …', 'The street lamps are being lit …'], ['Der Bäcker holt die Semmeln aus dem Ofen …', 'The baker takes the rolls out of the oven …'], ['Jemand streicht noch schnell den Zaun …', 'Someone is touching up the fence …'], ['Die Enten werden durchgezählt …', 'The ducks are being counted …'], ['Der Nebel wird aufgeschüttelt …', 'The fog is being fluffed up …'], ['Wilma übt ihr leisestes „Huuu“ …', 'Wilma is practising her quietest “Boo” …'], ['Die Straßen werden gekehrt …', 'The streets are being swept …'], ['Das Ortsschild wird gerade gerückt …', 'The town sign is being straightened …'], ['Im Diner läuft der Kaffee durch …', 'Coffee is brewing at the diner …']];
let el = null, cv = null, g = null, balk = null, zeile = null, knopf = null, wert = 0, zeigt = 0, t0 = now(), zi = Math.floor(Math.random() * ZEILEN.length), zT = t0, laufT = 0, offenF = 0;
const BW = 176, BH = 104, MAX = +q.get('vormax') || 30000;   // spätestens dann geht es immer los (vormax = nur für Prüfskripte)
function seite() {
  const st = document.createElement('style'); st.id = 'vl45-css';
  st.textContent = '@font-face{font-family:Jx;src:url(font/jersey10-400.woff2) format("woff2");font-display:swap}#vl45{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:radial-gradient(120% 90% at 50% 55%,#6a4a78,#241d4a 72%);color:#ffefc2;font-family:Jx,Px,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;transition:opacity .45s ease;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}#vl45.weg{opacity:0;pointer-events:none}'
    + '#vl45 .vk{width:min(92vw,376px);display:flex;flex-direction:column;gap:10px;align-items:stretch;padding:10px;background:linear-gradient(#f7e8c4,#f1dcab);border:4px solid #8a5228;border-radius:12px;box-shadow:0 0 0 3px #5a3010,inset 0 3px 0 #fff6dc,0 8px 0 2px rgba(30,14,40,.45)}'
    + '#vl45 canvas{display:block;width:100%;height:auto;image-rendering:pixelated;image-rendering:crisp-edges;border:3px solid #5a3010;border-radius:6px;background:#2a2450}#vl45 .vr{min-width:0;display:flex;flex-direction:column;gap:9px}#vl45 p{margin:0;min-height:2.3em;display:flex;align-items:center;justify-content:center;text-align:center;font-size:22px;line-height:1.05;color:#4a2a12;overflow-wrap:anywhere}'
    + '#vl45 .vb{height:18px;border:3px solid #5a3010;border-radius:7px;background:#5a3a20;overflow:hidden}#vl45 .vb i{display:block;height:100%;width:0;background:repeating-linear-gradient(90deg,#ffd27a 0 8px,#f0b04a 8px 10px);box-shadow:inset 0 3px 0 #fff0b8}'
    + '#vl45 .vu{display:flex;align-items:center;justify-content:center;height:46px}#vl45 button{all:unset;box-sizing:border-box;cursor:pointer;min-width:150px;height:44px;text-align:center;line-height:36px;font-family:inherit;font-size:23px;color:#4a2408;background:linear-gradient(#ffd98a,#eab04a);border:3px solid #8a5228;border-radius:9px;box-shadow:inset 0 2px 0 #fff0c0,0 3px 0 #5a3010}#vl45 button[hidden]{display:none}#vl45 button:active{transform:translateY(2px)}#vl45 button:focus-visible{outline:3px solid #3d7ac8}'
    + '@media (max-height:480px) and (min-aspect-ratio:1/1){#vl45 .vk{width:min(94vw,680px);flex-direction:row;align-items:center;gap:14px}#vl45 .vc{flex:0 0 52%}#vl45 .vr{flex:1}}@media (prefers-reduced-motion:reduce){#vl45{transition:none}}';
  document.head.appendChild(st);
  el = document.createElement('div'); el.id = 'vl45'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', EN() ? 'Loading' : 'Lädt'); el.innerHTML = '<div class="vk"><div class="vc"><canvas width="' + BW + '" height="' + BH + '" aria-hidden="true"></canvas></div><div class="vr"><p aria-live="polite"></p><div class="vb" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div><div class="vu"><button type="button" hidden></button></div></div></div>';
  document.body.appendChild(el); cv = el.querySelector('canvas'); g = cv.getContext('2d'); balk = el.querySelector('i'); zeile = el.querySelector('p'); knopf = el.querySelector('button'); knopf.onclick = () => zu('weiter');
  for (const e of ['pointerdown', 'pointerup', 'click', 'wheel', 'touchstart', 'touchmove']) el.addEventListener(e, ev => ev.stopPropagation(), { passive: true }); addEventListener('keydown', taste, true); male(); wacht = setInterval(uhr, 250);
}
const taste = e => { if (!el || el.classList.contains('weg')) return; if ((e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') && !knopf.hidden) { e.preventDefault(); zu('weiter'); } e.stopImmediatePropagation(); };
// kleine Straße im Tal: mit dem Fortschritt gehen die Fenster an, der Nebel steigt, Rosie kommt mit dem Putzeimer vorbei
const HS = [[8, 30, 27, '#b4553e', '#7c2f28', 0], [40, 24, 34, '#d8b070', '#5a4a6a', 1], [69, 32, 24, '#6f8fa8', '#3e4a6a', 0], [106, 26, 38, '#c88a5a', '#6a3a3a', 1], [137, 31, 26, '#8aa070', '#4a5a3a', 0]];
function male() { if (!g) return; const p = zeigt, t = now() / 1000, R = (x, y, w, h, c, a) => { g.globalAlpha = a == null ? 1 : a; g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  ['#2c2858', '#3a3064', '#4e3a70', '#6a4878', '#8a5a7c', '#b0707a', '#d08a78'].forEach((c, i) => R(0, i * 9, BW, 10, c)); for (let i = 0; i < 26; i++) if ((i * 7 + Math.floor(t * 1.5)) % 11) R((i * 53) % BW, (i * 29) % 30, 1, 1, '#fff0c8', 0.8);
  for (let y = -6; y <= 6; y++) { const w = Math.round(Math.sqrt(42 - y * y)); R(152 - w, 13 + y, w * 2 + 1, 1, '#ffeec0'); } R(148, 10, 3, 2, '#e8cf98'); R(153, 15, 4, 2, '#e8cf98'); R(149, 16, 2, 1, '#e8cf98');
  for (let x = 0; x < BW; x++) { const h = 14 + Math.sin(x * 0.05) * 6 + Math.sin(x * 0.021 + 2) * 8; R(x, 62 - h, 1, h + 4, '#4a3f6e'); } for (let i = 0; i < 24; i++) { const x = i * 8 - 3 + (i * 5) % 4, h = 12 + (i * 7) % 9; for (let k = 0; k < h; k++) { const w = 1 + (k >> 2) * 2; R(x + 4 - (w >> 1), 66 - h + k, w, 1, k & 2 ? '#2c3a52' : '#263248'); } }
  R(0, 66, BW, 40, '#3e5a48'); R(0, 67, BW, 2, '#557a56');
  HS.forEach(([x, w, h, c, d, art], i) => { const y = 78 - h, an = p * 5.4 - i; R(x - 2, 77, w + 4, 2, '#26382e'); R(x, y, w, h, c); R(x, y, 2, h, '#ffffff', 0.12); R(x + w - 4, y, 4, h, '#000000', 0.16); for (let k = 3; k < h; k += 4) R(x, y + k, w, 1, '#000000', 0.07);
    if (art) { R(x - 2, y - 3, w + 4, 4, d); R(x - 2, y - 4, w + 4, 1, '#fff0d0', 0.35); } else for (let k = 0; k < 9; k++) R(x - 2 + k * 1.4, y - k, w + 4 - Math.round(k * 2.8), 1, k & 1 ? d : '#000000', 1), k & 1 || R(x - 2 + k * 1.4, y - k, w + 4 - Math.round(k * 2.8), 1, d, 0.85);
    R(x + 5, y - 11, 4, 6, '#6a3a30'); if (an > 0.4) for (let k = 0; k < 3; k++) { const f = (t * 0.5 + k / 3 + i * 0.2) % 1; R(x + 6 + f * 5, y - 13 - f * 11, 2 + k, 2, '#e8dcf0', 0.5 * (1 - f)); }
    const n = w > 27 ? 3 : 2, sp = (w - n * 6) / (n + 1); for (let r = 0; r < (h > 30 ? 2 : 1); r++) for (let k = 0; k < n; k++) { const wx = x + sp + k * (6 + sp), wy = y + 5 + r * 12, li = an > (k + r) * 0.18; R(wx - 1, wy - 1, 8, 8, '#fff0d8'); R(wx, wy, 6, 6, li ? '#ffd25e' : '#2c3352'); if (li) { R(wx, wy, 6, 2, '#fff0a8'); R(wx - 2, wy - 2, 10, 10, '#ffcf6a', 0.16); } R(wx + 2.5, wy, 1, 6, '#fff0d8'); }
    const tx = x + (w >> 1) - 3; R(tx, 68, 7, 10, '#4a2a1c'); R(tx + 1, 69, 5, 9, '#8a4a2a'); R(tx + 4, 73, 1, 1, '#ffd27a'); });
  R(0, 79, BW, 5, '#a89a90'); R(0, 79, BW, 1, '#d0c2b0'); for (let x = 0; x < BW; x += 9) R(x, 80, 1, 4, '#7c7068'); R(0, 84, BW, 20, '#48434e'); R(0, 84, BW, 1, '#2e2a34'); for (let x = 5; x < BW; x += 20) R(x, 93, 10, 2, '#e0cf90', 0.85);
  [36, 102, 170].forEach((x, i) => { const an = p > 0.08 + i * 0.22; if (an) for (let k = 0; k < 4; k++) R(x - 3 - k * 2, 55 - k * 2, 8 + k * 4, 6 + k * 4, '#ffd98a', 0.1); R(x, 59, 2, 22, '#2a2630'); R(x - 1, 80, 4, 2, '#2a2630'); R(x - 1, 55, 4, 5, an ? '#fff2b8' : '#5a5668'); R(x - 2, 54, 6, 1, '#2a2630'); });
  { const x = Math.round(-8 + p * (BW - 10)), s = Math.floor(t * 6) & 1, y = 71; R(x - 1, 87, 9, 1, '#000000', 0.25); R(x + 1, y, 5, 2, '#8a3a24'); R(x, y + 1, 2, 5, '#8a3a24'); R(x + 2, y + 2, 4, 3, '#f0c8a2'); R(x + 5, y + 3, 1, 1, '#2a1a14'); R(x + 1, y + 5, 5, 6, '#c8485a'); R(x + 1, y + 5, 5, 1, '#fff0d8'); R(x + 1, y + 11, 5, 2, '#5a3a6a'); R(x + (s ? 1 : 2), y + 13, 1, 3, '#2a1a14'); R(x + (s ? 5 : 4), y + 13, 1, 3, '#2a1a14'); R(x + 6, y + 7, 2, 1, '#f0c8a2'); R(x + 7, y + 8, 1, 2, '#c8ccd4'); R(x + 6, y + 10, 4, 4, '#7ab4dc'); R(x + 6, y + 10, 4, 1, '#e8f4ff'); }
  for (let i = 0; i < 7; i++) { const w = 46 + (i * 17) % 40, x = ((i * 47 + t * (3 + i % 3)) % (BW + 90)) - 85, y = 56 + (i * 11) % 38 - p * 8, a = 0.34 * (1 - p * 0.75); R(x + 4, y, w - 8, 1, '#e6e0f4', a * 0.7); R(x, y + 1, w, 3, '#e6e0f4', a); R(x + 6, y + 4, w - 14, 1, '#e6e0f4', a * 0.7); } g.globalAlpha = 1; }
let wacht = 0;
function uhr() { if (!el) return; const t = now(); if (t - zT > 2600) { zT = t; zi = (zi + 1) % ZEILEN.length; } const s = ZEILEN[zi][EN() ? 1 : 0]; if (zeile.textContent !== s) zeile.textContent = s; const kt = EN() ? 'Continue' : 'Weiter'; if (knopf.textContent !== kt) knopf.textContent = kt;
  const alt = t - t0; if (knopf.hidden && laufT && t - laufT > (FINGER ? 8000 : 5000)) knopf.hidden = false;
  if (!V.deckt) { zeigt = Math.min(0.06, alt / 60000); male(); } if (alt > 60000 && !laufT) zu('Start hängt'); else if (laufT && t - laufT > MAX) zu('Zeit'); }
function balken(p) { wert = Math.max(wert, Math.min(1, p)); zeigt += (Math.max(zeigt, wert) - zeigt) * 0.35; const w = (zeigt * 100).toFixed(1); balk.style.width = w + '%'; balk.parentNode.setAttribute('aria-valuenow', Math.round(zeigt * 100)); male(); }
function zu(wie) { if (!el || el.classList.contains('weg')) return; V.stand.zu = wie; V.stand.seiteMs = Math.round(now() - t0); V.stand.ladeMs = laufT ? Math.round(now() - laufT) : 0; V.deckt = false; clearInterval(wacht); removeEventListener('keydown', taste, true); el.classList.add('weg'); const e = el; setTimeout(() => { e.remove(); el = null; }, 480); }

// ---------- 3 Reihenfolge und Arbeit ----------
let N = null, W = null, api = null, LISTE = [], listeK = '', listeT = 0, GEBIET = null, gebK = '', modK = -1, geholt = new Set(), dbDa = false, dbFertig = false, wartet = 0, fertig = false, lcx = 0, lcy = 0, lT = 0, nachT = 0, ausAlles = false, ERST = true, mZahl = 0;
const will = () => !ausAlles && !!(N && api) && !hdAus();
// alle Kacheln, in denen freies Land (oder ein Haus darauf) liegt
function gebiet() { const k = SIM.S.ring + '|' + (SIM.S.gebiete || []).join(); if (k === gebK && GEBIET) return GEBIET; gebK = k; listeK = ''; const M = new Set(), S = api; for (let y = 0; y < S.MH; y++) for (let x = 0; x < S.MW; x++) { if (!SIM.unlocked(x, y)) continue; const X = S.OX + (x - y) * 16, Y = S.OY + (x + y) * 8; for (const a of [X - 16, X + 15]) for (const b of [Y - 40, Y, Y + 15]) if (a >= 0 && b >= 0 && a < S.W && b < S.H) M.add((b >> 6) * 4096 + (a >> 6)); } return GEBIET = [...M]; }
const start = () => { const z = Math.max(1, Math.min(safe(() => N.regler.zLo, 3), api.SCALE)), w = innerWidth / z / 2 + 48, h = innerHeight / z / 2 + 48, mx = api.cam.x + innerWidth / api.SCALE / 2, my = api.cam.y + innerHeight / api.SCALE / 2; return [mx - w, my - h, mx + w, my + h]; };
function liste(erzwinge) { const t = now(), mx = api.cam.x + innerWidth / api.SCALE / 2, my = api.cam.y + innerHeight / api.SCALE / 2, r = V.richtung, fx = mx + r[0] * innerWidth / api.SCALE * 0.8, fy = my + r[1] * innerHeight / api.SCALE * 0.8, k = (fx >> 6) + ',' + (fy >> 6) + ',' + gebiet().length; if (!erzwinge && k === listeK && t - listeT < 4000) return LISTE; listeK = k; listeT = t;
  const je = 118000, max = Math.max(60, Math.floor(GRENZE / je)); N.deckel(Math.min(max, GEBIET.length + 40)); LISTE = GEBIET.map(c => { const a = c % 4096, b = (c - a) / 4096, dx = a * 64 + 32 - fx, dy = b * 64 + 32 - fy; return [dx * dx + dy * dy, a, b]; }).sort((p, q2) => p[0] - q2[0]); if (LISTE.length > max - 30) LISTE.length = max - 30; return LISTE; }
// Modelle dieser Stadt: erst aus dem Gerät, der Rest aus dem Bau-Thread
function modelle() { const L = N.modelle(); if (L.length !== modK) { modK = L.length; mZahl = L.length; N.deckelM(L.length + 30); }
  if (!dbFertig) return L.length; const fehl = L.filter(k => !geholt.has(k)); if (fehl.length) { for (const k of fehl) geholt.add(k); wartet++; DB.hol(fehl).then(m => { wartet--; V.stand.ausGeraet = (V.stand.ausGeraet || 0) + m.size; if (m.size < fehl.length * 0.9) V.stand.neu = 1; for (const [k, o] of m) N.setze(k, o); }).catch(() => { wartet--; }); }
  return L.length; }
function schritt(ms, seiteAn) {   // ein Häppchen: Modelle anstoßen, dann nächste Kachel. true = es gibt noch etwas zu tun
  const tE = now() + ms; N.sorge(api); modelle(); let offen = wartet || !dbFertig ? 1 : 0; const mOffen = wartet || !dbFertig ? mZahl : N.fordere(seiteAn ? 10 : 2, tE); if (mOffen) offen = 1;
  for (const c of liste()) { const r = N.kachel(c[1], c[2], tE, !(wartet || !dbFertig)); if (r === 1) continue; offen = 1; if (now() > tE) break; } return !!offen; }
V.bild = () => {   // statt des Spielbilds, solange die Ladeseite davor steht
  const tA = now(); if (!laufT) laufT = tA; if (!will()) return zu('ohne HD'); if (ERST) { ERST = false; schreibe(1); }
  try { const R = start(), nB = W.offen(R); if (V.stand.bodenAnfang === undefined) { V.stand.bodenAnfang = Math.max(1, nB); V.stand.alleAnfang = Math.max(1, W.offen(null)); }
    if (nB) W.backe(seiteZeit() * 0.6); schritt(nB ? 12 : seiteZeit(), true); const L = liste(), nah = L.filter(c => c[1] * 64 + 64 > R[0] && c[1] * 64 < R[2] && c[2] * 64 + 64 > R[1] && c[2] * 64 < R[3]), nF = N.zahl(nah), mF = dbFertig && !wartet ? N.modFertig() : 0, alleF = N.zahl(L), b2 = W.offen(R);
    if (!b2 && nF === nah.length && W.offen(null)) W.backe(20); const lang = !FRISCH && V.stand.neu, bodA = V.stand.alleAnfang, bodR = W.offen(null);
    const muss = 0.4 * (1 - b2 / V.stand.bodenAnfang) + 0.35 * (mZahl ? mF / mZahl : 1) + 0.25 * (nah.length ? nF / nah.length : 1), kann = 0.5 * (1 - bodR / bodA) + 0.5 * (L.length ? alleF / L.length : 1); balken(lang ? 0.75 * muss + 0.25 * kann : muss);
    const da = !b2 && dbFertig && !wartet && mF >= mZahl && nF >= nah.length, ganz = da && alleF >= L.length && !bodR; if (da && !V.stand.mussMs) { V.stand.mussMs = Math.round(now() - laufT); N.leute(FINGER ? 40 : 90); }
    if (ganz || (da && now() - laufT > (lang ? (FINGER ? 8000 : 5000) : 700))) { if (ganz || !lang) balken(1); zu(ganz ? 'ganz' : 'bereit'); } }
  catch (e) { console.warn('45-VORLADEN', e); ausAlles = true; zu('Fehler'); } };
const seiteZeit = () => 42;
let bilder = 0; V.darf = () => { if (!el || el.classList.contains('weg')) return false; if (++bilder < 3 || !api) return false; return V.deckt = true; };   // erst zwei echte Bilder (Licht und Ausschnitt stehen dann), dann hält die Ladeseite das Spiel an
// ----- im Spiel: Leerlauf -----
function leer(ms) { if (V.deckt || !will() || (window.FOTO && (FOTO.on || FOTO.rechnet)) || (window.KREATIV && KREATIV.laeuft)) return false; const t = now(); if (V.bewegt > t - 160 && !(V.richtung[0] || V.richtung[1])) return true;
  const steht = t - (V.bewegt || 0) > 300; try { let m = Math.min(ms, FINGER ? (steht ? 4 : 2) : (steht ? 6 : 3)); if (steht && W.offen(null)) { W.backe(m); return true; } const o = schritt(m, false); if (!o) { if (!fertig) { fertig = true; V.stand.stadtMs = Math.round(t - t0); schreibe(0); N.schlank(); } return false; } return true; } catch (e) { ausAlles = true; console.warn('45-VORLADEN', e); return false; } }
function takt() { if (!api || !W) return; const t = now(), x = api.cam.x, y = api.cam.y, dt = t - lT; if (dt > 60) { const dx = x - lcx, dy = y - lcy, d = Math.hypot(dx, dy); if (d > 1.5 && d < 900) { V.richtung = [dx / d, dy / d]; V.bewegt = t; } else if (t - (V.bewegt || 0) > 900) V.richtung = [0, 0]; if (d >= 900) V.bewegt = t; lcx = x; lcy = y; lT = t; }
  if (!V.deckt && t - nachT > 700) { nachT = t; if (will()) { const n = N.modelle().length; if (n !== modK || fertigWeg()) fertig = false; if (!fertig) VIEW.idle(leer, 'vor45'); else N.schlank(); } } }
const fertigWeg = () => N.zahl(liste()) < LISTE.length || W.offen(null) > 0;
Object.defineProperty(V, 'jetzt', { get: () => N && api ? { kacheln: N.zahl(liste()), soll: LISTE.length, gebiet: gebiet().length, grenzeMB: Math.round(GRENZE / MB), stufe, modelle: N.modFertig(), modelleSoll: mZahl, mb: N.mb(), geraet: DB.n, boden: W.offen(null), fertig, an: will() } : null });
function los() { N = window.NAH && NAH.vor; W = window.VIEW && VIEW.vor45; if (!N || !W || !(window.G && G.S)) { if (now() - t0 > 60000) return; return void setTimeout(los, 60); } api = W.api; N.sorge(api); N.neu((k, o) => DB.leg(k, o)); setInterval(takt, 80); if (!will()) { dbFertig = true; zu('ohne HD'); return; }
  const z = setTimeout(() => { dbFertig = true; }, 4000); DB.start().then(ok => { V.stand.db = ok; }).catch(() => { V.stand.db = false; }).then(() => { clearTimeout(z); dbFertig = true; }); }
if (!hdAus() && document.body) try { seite(); } catch (e) { el = null; }
los();
})();
