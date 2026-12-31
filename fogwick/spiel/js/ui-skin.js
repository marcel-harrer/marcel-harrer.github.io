// Fogwick – Bedienung „Holz & Papier“ (Entwurf A): oberes Band, runder Tempo-Knopf, Aufgaben-Zettel, runde Knöpfe, goldener Bauen-Knopf,
// Bau-Menü mit Papierkarten. Legt sich als Stil-Schicht über js/ui.js; die Logik (Knöpfe, Tafeln) bleibt dort.
(() => {
'use strict';
const ICONS = {
  coin: ['...kkkkk...', '.kkyyyyykk.', '.kywwyyyyk.', 'kywyyyyyyok', 'kwyyyyyyyok', 'kwyyyyyyyok', 'kyyyyyyyyok', 'kyyyyyyyook', '.kyyyyyyok.', '.kkoooookk.', '...kkkkk...'],
  star: ['.....k.....', '....kwk....', '....kyk....', 'kkkkwyykkkk', 'kwyyyyyyyok', '.kyyyyyyok.', '..kyyyyyk..', '..kyyoyyk..', '.kyyokoyyk.', '.kyok.koyk.', 'kkk.....kkk'],
  heart: ['.kkk...kkk.', 'kwwrk.krrrk', 'kwrrrkrrrdk', 'krrrrrrrrdk', 'krrrrrrrrdk', '.krrrrrrdk.', '..krrrrdk..', '...krrdk...', '....kdk....', '.....k.....'],
  sun: ['.....y.....', '.y...y...y.', '..y.kkk.y..', '...kwwyk...', '..kwyyyok..', 'yykyyyyokyy', '..kyyyook..', '...koook...', '..y.kkk.y..', '.y...y...y.', '.....y.....'],
  moon: ['....kkkk...', '..kkwwwk...', '.kwwwkk....', '.kwwk......', 'kwwwk......', 'kwwwk......', 'kwwwwk....k', '.kwwwwkkkwk', '.kkwwwwwwk.', '...kkwwkk..', '.....kk....'],
  person: ['..kkkkk..', '.khhhhhk.', '.khssshk.', '.ksesesk.', '.ksssssk.', '..kkkkk..', '.kbbbbbk.', 'kbbbbbbbk', 'kbbbbbbbk', 'kskbbbksk', 'kkkkkkkkk'],
  hammer: ['....kkkk....', '...kkgwkk...', '...kdggwkk..', '...kddggwkk.', '...kkddggwkk', '...kklddggwk', '..kklooddggk', '.kklookkddkk', 'kklookkkkkk.', 'klookk......', 'kookk.......', 'kkkk........'],
  scroll: ['.kkkkkkkkkk.', 'kqqwwwwwwqqk', '.kkkkkkkkkk.', '..kpppppppk.', '..kpllllppk.', '..kpppppppk.', '..kplllpppk.', '..kpppppppk.', '..kpllllppk.', '.kkkkkkkkkk.', 'kqqwwwwwwqqk', '.kkkkkkkkkk.'],
  gear: ['....kkkk....', '.kk.kggk.kk.', '.kgkkggkkgk.', '..kggggggk..', 'kkggkkkkggkk', 'kgggk..kgggk', 'kgggk..kgggk', 'kkggkkkkggkk', '..kggggggk..', '.kgkkggkkgk.', '.kk.kggk.kk.', '....kkkk....'],
  play: ['kk.....', 'kwk....', 'kwwk...', 'kwwwk..', 'kwwwwk.', 'kwwwk..', 'kwwk...', 'kwk....', 'kk.....'],
  hpause: ['.kkk...kkk.', 'kwyok.kwyok', 'kwyok.kwyok', 'kwyok.kwyok', 'kwyok.kwyok', 'kwyok.kwyok', 'kwyok.kwyok', 'kwyok.kwyok', 'kwyok.kwyok', 'kyook.kyook', '.kkk...kkk.'],   // PAUSE
  hplay: ['kk.......', 'kwkk.....', 'kwyykk...', 'kwyyyykk.', 'kwyyyyyyk', 'kyyyyyyok', 'kyyyyyook', 'kyyoookk.', 'kyookk...', 'kokk.....', 'kk.......'],   // PAUSE
  pause: ['kkkk.kkkk', 'kwwk.kwwk', 'kwwk.kwwk', 'kwwk.kwwk', 'kwwk.kwwk', 'kwwk.kwwk', 'kwwk.kwwk', 'kkkk.kkkk'],
  house: ['.....kk.....', '....krrk....', '...krrrrk...', '..krrrrrrk..', '.krrrrrrrrk.', 'kkkkkkkkkkkk', '.kcccccccck.', '.kcwwcccddk.', '.kcwwcccddk.', '.kccccccddk.', '.kkkkkkkkkk.'],
  shop: ['kkkkkkkkkkkk', 'krvrvrvrvrvk', 'krvrvrvrvrvk', '.kkkkkkkkkk.', '.kcccccccck.', '.kcwwwcddck.', '.kcwwwcddck.', '.kcccccddck.', '.kkkkkkkkkk.'],
  road: ['kaaaayyaaaak', 'kaaaayyaaaak', 'kaaaaaaaaaak', 'kaaaaaaaaaak', 'kaaaayyaaaak', 'kaaaayyaaaak', 'kaaaaaaaaaak', 'kaaaaaaaaaak', 'kaaaayyaaaak', 'kaaaayyaaaak'],
  tree: ['...kkkkk...', '.kkGGgggkk.', 'kGGgggggggk', 'kGgggggggnk', 'kgggggggnnk', '.kgggggnnk.', '..kkkbkkk..', '....kbk....', '....kbk....', '...kkbkk...'],
  flag: ['kkkkkkk...', 'kwrrrrrk..', 'kwrrrrrrk.', 'kwrrrrrk..', 'kwkkkkk...', 'kwk.......', 'kwk.......', 'kwk.......', 'kwk.......', 'kkk.......'],
  close: ['kk....kk', 'kwk..kwk', '.kwkkwk.', '..kwwk..', '..kwwk..', '.kwkkwk.', 'kwk..kwk', 'kk....kk'],
  sparkle: ['...w...', '...w...', '..www..', 'wwwywww', '..www..', '...w...', '...w...'],
  wheat: ['....k.k....', '...kykyk...', '..kykykyk..', '..kykykyk..', '...kykyk...', '..kykykyk..', '...kykyk...', '....kok....', '....kok....', '....kok....', '....kkk....'],
  cup: ['..k..k..k..', '...k..k....', '.kkkkkkkk..', '.kwwwwwwkkk', '.kwccccwk.k', '.kwccccwkkk', '.kwccccwk..', '..kwwwwk...', 'kkkkkkkkkk.', 'kqqqqqqqqk.', '.kkkkkkkk..'],
  ball: ['...kkkkk...', '.kkrrwwwkk.', '.krrrwwwwk.', 'krrrwwwbbbk', 'kyyywwbbbbk', 'kyyyykbbbbk', 'kyyyyGGGbbk', '.kyyGGGGGk.', '.kkGGGGGkk.', '...kkkkk...'],
  factory: ['.......kk...', '......kggk..', '.kk...kggk..', 'kggk..kggk..', 'kggk.kkkkkk.', 'kkkkkkccccck', 'kccccccwwcck', 'kcwwccccccck', 'kccccccddcck', 'kkkkkkkkkkkk'],
  bush: ['....kkk....', '..kkGGGkk..', '.kGGggggnk.', 'kGggggggnnk', 'kgggrggggnk', 'kggggggrgnk', '.kgggggnnk.', '..kkkkkkk..'],
  mail: ['kkkkkkkkkkkk', 'kwwwwwwwwwwk', 'kqwwwwwwwwqk', 'kwqqwwwwqqwk', 'kwwwqqqqwwwk', 'kwwwwwwwwwwk', 'kwwwwwwwwwwk', 'kkkkkkkkkkkk'],
};
// PAUSE: Tacho für den Tempo-Knopf (Nadel steht bei 1× links, 2× oben, 3× rechts) – Halbkreis mit grün/gelb/rotem Rand
for (const sp of [1, 2, 3]) { const W = 15, H = 8, cx = 7, cy = 7, R = 7.4, na = [155, 90, 25][sp - 1] * Math.PI / 180, g = [];
  for (let y = 0; y < H; y++) { const r = []; for (let x = 0; x < W; x++) { const dx = x - cx, dy = cy - y, d = Math.hypot(dx, dy), an = Math.atan2(dy, dx); let c = '.';
    if (d <= R) c = (d > R - 1 || y === H - 1) ? 'k' : d > R - 2.2 ? (an > 2.2 ? 'G' : an > 0.95 ? 'y' : 'r') : 'w'; r.push(c); } g.push(r); }
  for (let t = 0; t <= 4.6; t += 0.25) { const x = Math.round(cx + Math.cos(na) * t), y = Math.round(cy - 1 - Math.sin(na) * t); if (g[y] && g[y][x] && g[y][x] !== 'k') g[y][x] = 'e'; }
  g[cy - 1][cx] = 'o'; ICONS['tacho' + sp] = g.map(r => r.join('')); }
const PAL = { y: '#f6c843', w: '#fff7cf', o: '#c98a1b', r: '#e8485a', d: '#a8243a', h: '#6b3b1f', s: '#f2c08f', e: '#2a1a10', b: '#4f7fd9', g: '#b8c2cc', l: '#d08a4a', p: '#f3e2b8', q: '#d9b77e', c: '#f1dfb4', v: '#fff2e0', a: '#5b5f6b', G: '#8fd16a', n: '#2f6e2a', k: '#3b2414' };
const IPAL = { hammer: { w: '#eef3f7', g: '#b8c2cc', d: '#6f7a86', l: '#d08a4a', o: '#8a4f24' }, scroll: { w: '#fff4d6', l: '#b48a5a' }, heart: { w: '#ffb3bd' }, house: { r: '#c9573a', w: '#7fc4e8', d: '#7a4a2a' }, shop: { r: '#e05a6a', w: '#7fc4e8', d: '#7a4a2a' }, tree: { g: '#4fa63a', b: '#7a4a2a' }, bush: { g: '#4fa63a' }, flag: { w: '#d8c7a0' }, gear: { g: '#c9ced6' }, play: { w: '#f39a2e' }, hpause: { w: '#e6b07a', y: '#b8783e', o: '#7a4520' }, tacho1: { w: '#fffbe9', o: '#c0392b' }, tacho2: { w: '#fffbe9', o: '#c0392b' }, tacho3: { w: '#fffbe9', o: '#c0392b' }, hplay: { w: '#fff3b8', y: '#f39a2e', o: '#c4661a' },   // PAUSE
 close: { w: '#d9573a' }, moon: { w: '#dfe6ff' }, cup: { w: '#fff7ef', c: '#8a5a34' }, factory: { g: '#8a8f98', w: '#ffd27a', d: '#6b3b1f' }, mail: { w: '#fff7e4' }, ball: { w: '#fff7ef' } };
const urlC = {};
function iconUrl(name, extra) {
  const key = name + (extra ? JSON.stringify(extra) : ''); if (urlC[key]) return urlC[key];
  const rows = ICONS[name] || ICONS.star, h = rows.length, w = Math.max(...rows.map(r => r.length)), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const x = cv.getContext('2d'), pal = Object.assign({}, PAL, IPAL[name] || {}, extra || {});
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '.' || ch === ' ') return; x.fillStyle = pal[ch] || '#f0f'; x.fillRect(i, j, 1, 1); }));
  const o = { url: cv.toDataURL(), w, h }; urlC[key] = o; return o;
}
const img = (name, sc, cls) => { const o = iconUrl(name); return '<img class="pxi ' + (cls || '') + '" alt="" src="' + o.url + '" style="width:' + o.w * (sc || 2) + 'px;height:' + o.h * (sc || 2) + 'px">'; };
const CATICO = { living: 'house', farm: 'wheat', shops: 'shop', food: 'cup', fun: 'ball', services: 'gear', public: 'flag', industry: 'factory', roads: 'road', land: 'tree', deco: 'bush' };
const bg = (name, sc) => { const o = iconUrl(name); return 'url(' + o.url + ') center/' + o.w * sc + 'px ' + o.h * sc + 'px no-repeat'; };
const $ = id => document.getElementById(id);
const tr = (k, p) => { try { return window.t ? t(k, p) : k; } catch (e) { return k; } };
const lang = () => (window.I18N && I18N.lang) || document.documentElement.lang || 'de';
const fmt = n => { n = Math.round(+n || 0); return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, /^en/.test(lang()) ? ',' : '.'); };
const short = n => { n = Math.round(+n || 0); const a = Math.abs(n), en = /^en/.test(lang()), d = v => v.toFixed(1).replace('.', en ? '.' : ','); return a < 10000 ? fmt(n) : a < 1e6 ? d(n / 1000) + 'k' : d(n / 1e6) + (en ? 'M' : '\u00a0Mio'); };

// ---------- Stil ----------
const css = `
html:root,html:root body{--ink:#4a2a12;--wood:#8a5228;--woodD:#4a2a12;--woodL:#b8783e;--pap:#f7e8c4;--papD:#e6cd96;--papL:#fffbe9;--brass:#b8783e;--brass-hi:#7a4a10;--brass-dk:#8a5228;--gold:#8a5a10;--red:#c0392b;--edge:#8a5228;--paper:#f7e8c4;--paper2:#e6cd96}
body{color:var(--ink)}
.pxi{image-rendering:pixelated;flex:none;vertical-align:middle}
body button{color:var(--ink);background:linear-gradient(#fbf1d6,#f1dcab);border:2px solid var(--wood);border-radius:9px;box-shadow:0 3px 0 rgba(45,22,6,.42),inset 0 2px 0 var(--papL);text-shadow:none;transition:transform .07s,box-shadow .07s,filter .07s}
body button:active{transform:translateY(3px) scale(.96);box-shadow:0 0 0 rgba(45,22,6,.4),inset 0 2px 0 var(--papD);filter:brightness(.96)}
body button.pri{background:linear-gradient(#ffe489,#f0a92a);border-color:#6b3a12;color:#4a2a12;box-shadow:0 3px 0 rgba(45,22,6,.5),inset 0 2px 0 #fff3b8}
body button.ghost{background:linear-gradient(#fbf1d6,#f3e0b2)}
body button.on{background:linear-gradient(#ffe489,#f6c843);border-color:#6b3a12;color:#4a2a12}
body button:disabled{opacity:.5}
body button:focus-visible{outline:2px solid #d9951e}
/* altes Band und Tempo-Knöpfe weg, neue Elemente */
#top{background:none;gap:6px;align-items:center;padding:calc(env(safe-area-inset-top) + 8px) calc(env(safe-area-inset-right) + 8px) 0 calc(env(safe-area-inset-left) + 8px)}
#top>.pill,#top>#speed,#khud>#kpop,#khud>#kherz,#khud>#kstage{display:none!important}
#hband{display:flex;align-items:center;height:42px;padding:0 8px;gap:5px;flex:0 1 auto;min-width:0;min-height:0;border-radius:12px;border:3px solid var(--wood);background:var(--pap);box-shadow:0 0 0 2px var(--woodD),inset 0 2px 0 var(--papL),inset 0 -3px 0 var(--papD),0 4px 0 2px rgba(45,22,6,.45)}
#hband:active{transform:translateY(2px)}
#hband .seg{display:flex;align-items:center;gap:4px;white-space:nowrap}#hband .seg b{font-weight:400;font-size:20px;line-height:1;color:var(--ink)}#hband .seg.gold b{color:#7a4a10}@media (orientation:landscape) and (max-height:520px){html body.ksheet #toasts{display:none!important}}#hgseg .gv{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;line-height:1;gap:1px}#hgseg .gv b{line-height:1}#hrate{font-size:11px;line-height:1;margin:0;padding:0;white-space:nowrap}#hband{max-width:calc(100vw - 122px - env(safe-area-inset-left) - env(safe-area-inset-right));overflow:hidden}#hband .seg{flex:none}@media (max-width:430px) and (orientation:portrait){#hband{gap:2px!important;padding:0 4px!important}#hband .seg{gap:2px}#hband .seg b{font-size:16px}#hband .seg img,#hband .seg .pxi{width:18px!important;height:18px!important}#hband .sep{margin:0 1px}#hband .hbar{width:22px}#hrate{font-size:10px}}@media (max-width:380px) and (orientation:portrait){#hband .hbar{width:16px}#hband .seg b{font-size:15px}#hband .sep{width:1px;margin:0}}#hrate.p{color:#2f7a2a}#hrate.m{color:#c0392b}
#hband .sep{width:2px;height:20px;flex:none;background:var(--papD);box-shadow:1px 0 0 var(--papL)}
#hband .hbar{display:block;width:40px;height:12px;position:relative;background:#e7d3a8;border:2px solid var(--woodD);border-radius:3px}#hband .hbar i{position:absolute;left:1px;top:1px;bottom:1px;background:linear-gradient(#ff8a9a,#e8485a);border-radius:1px}
#htempo{width:48px;height:48px;min-height:0;padding:0;border-radius:50%;display:flex;align-items:center;justify-content:center;gap:3px;flex:none;border:3px solid var(--wood);background:var(--pap);box-shadow:0 0 0 2px var(--woodD),inset 0 2px 0 var(--papL),inset 0 -3px 0 var(--papD),0 4px 0 2px rgba(45,22,6,.45);position:relative}
#htempo b{font-weight:400;font-size:20px}
/* PAUSE: eigener runder Pause-Knopf links neben dem Tempo-Knopf (Holz & Papier), leuchtet sanft im Pausenzustand */
#hpause{margin-left:auto;width:42px;height:42px;min-height:0;padding:0;border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none;border:3px solid var(--wood);background:var(--pap);box-shadow:0 0 0 2px var(--woodD),inset 0 2px 0 var(--papL),inset 0 -3px 0 var(--papD),0 4px 0 2px rgba(45,22,6,.45);position:relative;pointer-events:auto}
#hpause::before{content:'';position:absolute;inset:-6px -4px;border-radius:50%}
#hpause.on{background:radial-gradient(circle at 42% 36%,#fffbe0 0 22%,#ffe489 55%,#f6c843 100%);border-color:#6b3a12;animation:hpzg 1.8s ease-in-out infinite}
@keyframes hpzg{0%,100%{box-shadow:0 0 0 2px var(--woodD),inset 0 2px 0 #fff8d0,inset 0 -3px 0 #e0a830,0 4px 0 2px rgba(45,22,6,.45),0 0 4px 2px rgba(255,214,90,.35)}50%{box-shadow:0 0 0 2px var(--woodD),inset 0 2px 0 #fff8d0,inset 0 -3px 0 #e0a830,0 4px 0 2px rgba(45,22,6,.45),0 0 14px 7px rgba(255,214,90,.75)}}
#hpause.on::after{content:attr(data-p);position:absolute;top:calc(100% + 7px);left:50%;transform:translateX(-50%);font-size:15px;line-height:17px;padding:0 7px 1px;border-radius:5px;background:linear-gradient(#fffbe9,#f7e8c4);color:var(--ink);border:2px solid var(--wood);box-shadow:0 2px 0 rgba(45,22,6,.4);white-space:nowrap;pointer-events:none}
body.sheet-open #hpause.on::after,body.ksheet #hpause.on::after,body:has(#hinfo) #hpause.on::after{display:none}
#htempo.pz{filter:saturate(.55) brightness(.97)}#htempo.pz b{opacity:.6}
#hpzv{position:fixed;inset:0;z-index:0;pointer-events:none;opacity:0;transition:opacity .35s;box-shadow:inset 0 0 0 3px rgba(246,200,67,.55),inset 0 0 0 5px rgba(74,42,18,.25),inset 0 0 90px 28px rgba(34,20,8,.34)}
#hpzv.on{opacity:1}
@media (max-width:380px){#hpause{width:40px;height:40px}}
.hhz{position:relative;display:inline-flex;flex:none}.hfill{display:none;position:absolute;left:0;top:0}#hband.f4 .hhz>.pxi{filter:grayscale(1) brightness(1.25) opacity(.55)}#hband.f4 .hfill{display:block}   /* UHR: engste Stufe – Herz füllt sich von unten */
#hclk::before{content:'·';margin:0 4px;opacity:.6}#hband.f1 #hclk::before{content:'';margin:0 0 0 5px}   /* UHR */
#hband.f1{gap:3px;padding:0 5px}#hband.f1 .seg{gap:2px}#hband.f2 .seg b{font-size:17px}#hband.f2 #hrate{display:none}#hband.f2 .hbar{width:20px}#hband.f3 .seg b{font-size:15px}#hband.f3 #hsun{width:14px!important;height:14px!important}#hband.f3 .seg{gap:1px}#hband.f3{gap:2px}#hband.f4 .seg b{font-size:14px}#hband.f4 .hbar{display:none}#hband.f4 #hsun{width:12px!important;height:12px!important}#hband.f4 #hclk::before{margin-left:3px}#hband.f5 .seg img{transform:scale(.8);margin:0 -2px}#hband.f5{padding:0 3px}   /* UHR: letzte Stufen */   /* PAUSE: Band wird nur so eng wie nötig (fit) – Trennstriche und Datums-Symbol bleiben immer */
#htempo{flex-direction:column;gap:1px}#htempo b{font-size:16px;line-height:14px}   /* PAUSE: Tempo = Tacho + 1×/2×/3× */
#hinfo{position:fixed;left:calc(env(safe-area-inset-left) + 10px);top:calc(env(safe-area-inset-top) + 62px);z-index:45;min-width:230px;max-width:calc(100vw - 20px);padding:8px 12px 9px;background:linear-gradient(var(--pap),#f1dcab);border:3px solid var(--wood);border-radius:10px;box-shadow:0 0 0 2px var(--woodD),0 5px 0 2px rgba(45,22,6,.4);font-size:18px;line-height:1.25}
#hinfo div{display:flex;align-items:center;gap:8px;white-space:nowrap}#hinfo div b{font-weight:400;margin-left:auto;padding-left:14px;color:#7a4a10}#hinfo small{display:block;font-size:15px;opacity:.75;margin:-2px 0 2px 30px;white-space:normal}
/* Aufgaben-Zettel mit Pinnnadel */
body #goal{top:calc(env(safe-area-inset-top) + 64px);left:calc(env(safe-area-inset-left) + 12px);background:#fbf1d6!important;border:2px solid #c9a46a!important;border-left:2px solid #c9a46a!important;border-radius:4px 10px 6px 10px;transform:none;box-shadow:0 3px 0 rgba(45,22,6,.35),inset 0 -2px 0 var(--papD);color:var(--ink);font-size:17px;min-height:32px;padding:5px 10px 5px 32px;max-width:min(64vw,360px);overflow:visible}
#goal:active{transform:translateY(2px)}
#goal::before{content:'';position:absolute;left:8px;top:50%;width:18px;height:18px;margin-top:-9px;background:VAR_SCROLL;image-rendering:pixelated}
#goal::after{content:'';position:absolute;top:-8px;left:50%;width:10px;height:14px;margin-left:-5px;background:radial-gradient(circle at 50% 36%,#fff 0 1.5px,#e8485a 2px 4.5px,#3b2414 5px 5.6px,transparent 6px),linear-gradient(#3b2414,#3b2414) 50% 100%/2px 5px no-repeat}
#khud{top:calc(env(safe-area-inset-top) + 104px)!important;left:calc(env(safe-area-inset-left) + 12px)!important;gap:6px}
#khud>*{background:var(--pap)!important;border:2px solid var(--wood)!important;border-radius:8px!important;color:var(--ink)!important;box-shadow:0 3px 0 rgba(45,22,6,.4)}
/* runde Knöpfe unten + goldener Bauen-Knopf */
#dock{gap:12px;align-items:flex-end;right:calc(env(safe-area-inset-right) + 12px);bottom:calc(env(safe-area-inset-bottom) + 10px)}
#dock button{position:relative;min-width:54px!important;min-height:0;height:22px;margin-top:60px;padding:0 6px!important;font-size:16px;line-height:18px;border-radius:5px;border:2px solid var(--woodD);background:var(--pap);box-shadow:0 2px 0 rgba(45,22,6,.4);overflow:visible;transition:none}
#dock button:active{transform:none;filter:none}
#dock button::before{content:'';position:absolute;left:50%;bottom:calc(100% + 4px);width:52px;height:52px;margin-left:-26px;border-radius:50%;border:3px solid var(--wood);background-color:var(--pap);box-shadow:0 0 0 2px var(--woodD),inset 0 2px 0 var(--papL),inset 0 -4px 0 var(--papD),0 4px 0 2px rgba(45,22,6,.45);image-rendering:pixelated;transition:transform .07s}
#dock button:active::before{transform:translateY(3px) scale(.94)}
#bMenu::before{background:VAR_GEAR}#bMoney::before{background:VAR_COIN}#bGoals::before{background:VAR_SCROLLB}
#dock{padding-right:8px}
#dock #bBuild{min-width:86px!important;height:28px;margin-top:112px;font-size:22px;line-height:24px;border:3px solid #6b3a12;border-radius:8px;box-shadow:0 3px 0 rgba(45,22,6,.45),inset 0 -2px 0 var(--papD);z-index:2}
#dock #bBuild::before{width:92px;height:92px;margin-left:-46px;bottom:calc(100% + 1px);border:4px solid #6b3a12;background:VAR_HAMMER,radial-gradient(circle at 38% 32%,#fff3a8 0 12%,#ffd659 30%,#f0a92a 62%,#c4761a 100%);box-shadow:0 0 0 3px #f9e2a0,0 0 0 6px #6b3a12,inset 0 -6px 0 rgba(140,70,10,.45),inset 0 4px 0 rgba(255,255,230,.7),0 7px 0 4px rgba(45,22,6,.45)}
#dock #bBuild.wip::before{animation:bwip 1.1s ease-in-out infinite}   /* nur die goldene Scheibe wippt – das Tippfeld bleibt ruhig */
@keyframes bwip{0%,100%{transform:rotate(0) translateY(0)}25%{transform:rotate(-6deg) translateY(-5px)}50%{transform:rotate(0) translateY(0)}75%{transform:rotate(5deg) translateY(-3px)}}
#dock #bBuild.wip::after{content:'!';position:absolute;right:-12px;bottom:calc(100% + 74px);width:26px;height:26px;border-radius:50%;font-size:20px;line-height:22px;text-align:center;background:#e8485a;color:#fff7e0;border:3px solid #6b3a12;z-index:3;animation:bspk .7s steps(2) infinite}
@keyframes bspk{50%{box-shadow:0 0 0 3px #ffe27a,0 0 12px 6px #ffe27aaa}}
#dock #bBuild.wip::before{box-shadow:0 0 0 3px #f9e2a0,0 0 0 6px #6b3a12,0 0 22px 14px rgba(255,226,120,.75),inset 0 -6px 0 rgba(140,70,10,.45),inset 0 4px 0 rgba(255,255,230,.7),0 7px 0 4px rgba(45,22,6,.45)}
body.sheet-open #dock button::before,body.sheet-open #dock #bBuild::after{display:none}body.sheet-open #dock #bBuild,body.sheet-open #dock button{margin-top:0}
#zoom button{border-radius:50%;width:44px;height:44px;min-height:0;border:3px solid var(--wood);background:var(--pap);box-shadow:0 0 0 2px var(--woodD),0 3px 0 2px rgba(45,22,6,.4)}
/* Fenster: Papier im Holzrahmen */
body #sheet{background:linear-gradient(var(--pap),#f1dcab)!important;border:4px solid var(--wood)!important;border-radius:14px;box-shadow:0 0 0 2px var(--woodD),inset 0 3px 0 var(--papL),0 6px 0 2px rgba(45,22,6,.4),0 10px 22px rgba(30,15,5,.35);color:var(--ink)}
#sheet h2{color:var(--ink);text-shadow:none}#sheet h2 small{color:var(--ink)}#sheet h3{color:#7a4a10;border-bottom:2px solid #dcc08a}
#sheet .mut,#sheet .muted{opacity:.72}#sheet p,#sheet small,#sheet span,#sheet b,#sheet em,#sheet li,#sheet label{text-shadow:none}
#sheet .x,#sx{border-radius:50%;width:40px;height:40px;min-height:0;padding:0;border:3px solid var(--wood);box-shadow:0 0 0 2px var(--woodD);color:#c0392b;background:var(--pap)}
.kbar,.bar{background:#e7d3a8!important;border:2px solid var(--woodD)!important;border-radius:3px}
.who img,#sheet .who img{background:#cfe3b4;border:2px solid var(--woodD);border-radius:7px}
.toast{background:linear-gradient(var(--pap),#f1dcab)!important;border:2px solid var(--wood)!important;border-radius:8px;color:var(--ink)!important;box-shadow:0 3px 0 rgba(45,22,6,.4)!important}.toast.minor{opacity:.92}
#place,#tbar{background:linear-gradient(var(--pap),#f1dcab)!important;border:3px solid var(--wood)!important;border-radius:12px;box-shadow:0 0 0 2px var(--woodD),0 5px 0 2px rgba(45,22,6,.4)!important;color:var(--ink)}
#tbar .txt small{color:#7a4a10}#tbar img,#place img{background:#cfe3b4;border:2px solid var(--woodD);border-radius:6px}
#kwhy{background:#ffe1d6!important;color:#8a2416!important;border:2px solid #c0392b!important;border-radius:8px}#kwhy.good{background:#dff3cf!important;color:#245c1c!important;border-color:#3f8a2f!important}#kwhy.hint{background:#dceaf8!important;color:#1f4a78!important;border-color:#4a8ad0!important}
#klage{background:linear-gradient(var(--pap),#f1dcab)!important;color:var(--ink)!important;border:3px solid var(--wood)!important;border-radius:9px!important;box-shadow:0 0 0 2px var(--woodD),0 4px 0 rgba(45,22,6,.4)}
#klage.g b,.klgl i.p u,#klage i.p u{color:#2f7a2a!important}#klage.r b,.klgl i.m u,#klage i.m u{color:#c0392b!important}#klage.n b{color:#7a4a10!important}
#kfol,#ktone{background:var(--pap)!important;color:var(--ink)!important;border:3px solid var(--wood)!important;border-radius:20px!important;box-shadow:0 0 0 2px var(--woodD),0 3px 0 2px rgba(45,22,6,.4)}#kfol b{color:#7a4a10!important}
.krent>span{color:#7a4a10!important}.krent button.on{background:linear-gradient(#ffe489,#f6c843)!important;color:#4a2a12!important;border-color:#6b3a12!important}.krent button.on.w{background:linear-gradient(#ff9a8a,#e8485a)!important;color:#fff7e0!important}
#banner{color:#fff7cf;text-shadow:3px 3px 0 #3b2414,-2px -2px 0 #3b2414,2px -2px 0 #3b2414,-2px 2px 0 #3b2414}
#kdlg{background:linear-gradient(var(--pap),#f1dcab)!important;border:4px solid var(--wood)!important;border-radius:14px!important;box-shadow:0 0 0 2px var(--woodD),inset 0 3px 0 var(--papL),0 6px 0 2px rgba(45,22,6,.4)!important}
#kdlg .kd-name{background:linear-gradient(#ffe489,#f0a92a)!important;color:#4a2a12!important;border:2px solid #6b3a12!important;border-radius:7px;text-shadow:none!important}
#kdlg .kd-port{border:3px solid var(--woodD)!important;border-radius:9px;background:radial-gradient(circle at 50% 40%,#cfe3b4,#8fb87a)!important}
#kdlg .kd-paper{background:#fffaf0!important;border:2px solid #c9a46a!important;border-radius:9px!important;color:#4a2a12!important}
#kdlg .kd-ch button{color:#4a2a12}
/* helle Schriftfarben des alten dunklen Stils auf Papier lesbar machen */
#sheet h2{text-shadow:none!important}
#sheet .pos,#sheet .kf-now b,#sheet .kf-now span,#sheet .kf-now em{color:#2f7a2a!important}#sheet .neg{color:#c0392b!important}
.card b,.kz-o b,.kp-it b,.kw-it b,.kf-sit b{color:var(--ink)!important}.card .facts{color:#3f6a2f!important}
#sheet .chip.no,#sheet .no{color:#a8321f!important}#sheet .chip.int{color:#1f5a78!important;background:#dceef6!important}#sheet .chip.mk,#sheet .mk{color:#8a2a5a!important}
#sheet .chip{background:#f3dfb0;border-color:#c9a46a;color:var(--ink)}
#kpost{color:var(--ink)!important}
#sheet .kp-it,#sheet .kw-it,#sheet .kz-o,#sheet .kf-b,#sheet [class^="kf-"] button{color:var(--ink)}
#sheet .kp-it.rd{opacity:.6}
#sheet input[type=range]{accent-color:#d9951e}
#sheet .warn{color:#a8321f!important}
body #toasts{top:var(--ktop,calc(env(safe-area-inset-top) + 108px))!important}
@media (orientation:landscape){body #toasts{top:var(--ktop,calc(env(safe-area-inset-top) + 62px))!important}}
@media (orientation:landscape){body #sheet:not(.build){max-height:calc(100vh - 52px)!important;bottom:calc(env(safe-area-inset-bottom) + 6px)!important}body.sheet-open #dock{visibility:hidden}}
@media (orientation:landscape){body #sheet:not(.build){max-height:calc(100vh - 66px)!important}}@media (max-height:440px){body #sheet,body #sheet.build,body #sheet.kbig{top:calc(env(safe-area-inset-top) + 60px)!important}} /* QUER-KOPF */ Querformat: Fenster beginnen unter der oberen Leiste (#hband bis 51 px + Schatten), Inhalt scrollt
@media (orientation:landscape) and (max-height:480px){.kchart{height:68px!important}#sheet p.ksoh{display:none}#sheet .kbw .row{flex-wrap:nowrap!important;gap:6px!important}#sheet .kbw .row button{padding:6px 9px!important;font-size:13px!important;white-space:nowrap;min-width:0}#sheet .krent{margin:2px 0!important}}
.kchart{background:#4a2f1a!important;border:2px solid var(--woodD)!important;border-radius:6px}
body.sheet-open #dock,body.ksheet #dock{visibility:hidden}   /* bei offenem Fenster ist die untere Leiste weg – zu geht es über das × */
body.sheet-open #sheet{bottom:calc(env(safe-area-inset-bottom) + 8px)}
@media (orientation:portrait){body #sheet:not(.build){max-height:min(calc(100vh - 170px),600px)}}
@media (max-width:380px){#hband{padding:0 5px;gap:3px}#hband .seg{gap:2px}#hband .seg b{font-size:18px}#hband .hbar{width:28px}#sheet.build .tab{font-size:11.5px!important}}
/* Nacharbeit: restliche dunkle Kästen (Ziele, Politik, Wunschbrett, Ankunfts-Übersicht) auf Papier */
#sheet .kg-act{background:#fffaf0!important;border:2px solid #d9951e!important;border-radius:9px;box-shadow:inset 0 3px 0 #f6c843}#sheet .kg-act.side{border-color:#4a8ad0!important;box-shadow:inset 0 3px 0 #8ab8f0}
#sheet .kg-act small{color:#7a4a10!important}#sheet .kg-act b{color:var(--ink)!important}#sheet .kg-act em{color:#7a4a10!important}#sheet .kg-act p,#sheet .kg-act span{color:var(--ink)!important;opacity:1!important}
#sheet .goals li em,#sheet .goals li span,#sheet li em{color:#7a4a10!important}
#sheet .kz-o{opacity:1!important}#sheet .kz-o.on{background:linear-gradient(#ffe489,#f6c843)!important;border-color:#6b3a12!important;box-shadow:inset 0 2px 0 #fff3b8,0 3px 0 rgba(45,22,6,.42)!important}#sheet .kz-o.on b,#sheet .kz-o b,#sheet .kz-o small{color:var(--ink)!important}
#sheet .kz-r button{border-radius:14px}#sheet .kz-r button:not(.on){opacity:.75}
#sheet .kw-it{background:#fffaf0!important;border:2px solid #c9a46a!important;border-radius:9px}#sheet .kw-it small,#sheet .kw-it span,#sheet .kw-n{color:var(--ink)!important;opacity:.85}
#sheet .kw-it img{background:#cfe3b4;border:2px solid var(--woodD);border-radius:6px}
#sheet .kp-tabs button{border-radius:9px 9px 3px 3px}#sheet .kp-tabs button.on{background:linear-gradient(#ffe489,#f6c843)!important;color:var(--ink)!important;border-color:#6b3a12!important}
#sheet .kp-it small,#sheet .kp-it em{color:var(--ink)!important}
body #sfb-panel{background:linear-gradient(var(--pap),#f1dcab)!important;border:4px solid var(--wood)!important;border-radius:14px;box-shadow:0 0 0 2px var(--woodD),inset 0 3px 0 var(--papL),0 6px 0 2px rgba(45,22,6,.4)!important;color:var(--ink)!important}
#sfb-panel h2,#sfb-panel h3{color:#7a4a10!important;text-shadow:none!important}#sfb-panel .x{border-radius:50%;width:40px;height:40px;min-height:0;border:3px solid var(--wood);box-shadow:0 0 0 2px var(--woodD);color:#c0392b}
#sfb-panel .now,#sfb-panel .pos{color:#2f7a2a!important}#sfb-panel .warn,#sfb-panel .neg{color:#a8321f!important}#sfb-panel .pf{background:#cfe3b4!important;border-color:var(--woodD)!important}
#sfb-panel .ar-sel{background:#fffaf0!important;border:2px solid #c9a46a!important;border-radius:8px;color:var(--ink)!important}
#sfb-panel .ar-wait{background:#fff0c0!important;border:2px solid #d9951e!important;border-radius:8px;color:var(--ink)!important}
#sfb-panel .ar-chips button{background:#fbecc8!important;border:2px solid #c9a46a!important;color:var(--ink)!important}#sfb-panel .ar-chips button b{color:#7a4a10!important}
#sfb-panel .ar-chips button.on,#sfb-panel .ar-tabs button.on,#sfb-panel .ar-flt button{background:linear-gradient(#ffe489,#f6c843)!important;color:var(--ink)!important;border-color:#6b3a12!important}#sfb-panel .ar-chips button.on b{color:var(--ink)!important}
#sfb-panel .ar-chips button.warn b{color:#a8321f!important}#sfb-panel .ar-tabs button{opacity:1!important}#sfb-panel .ar-list summary{color:#7a4a10!important}
#sfb-panel .ar-it{background:#fffaf0!important;border:2px solid #c9a46a!important;border-radius:8px}#sfb-panel input[type=range]{accent-color:#d9951e}
#sfb-panel *{text-shadow:none}
#sfb-hud span{background:var(--pap)!important;border:2px solid var(--wood)!important;border-radius:6px;color:var(--ink)}
/* „Tippen für Ton“ liegt unter Fenstern; Meldungen bei offenem Fenster ganz oben über dem Band */
#ktone{z-index:15!important}@media (orientation:portrait){#ktone{bottom:calc(env(safe-area-inset-bottom) + 152px)!important}}body:has(#place:not([hidden])) #ktone,body:has(#tbar:not([hidden])) #ktone{display:none!important}
html body.ksheet #toasts .toast:nth-child(n+2),html body:has(#sfb-panel) #toasts .toast:nth-child(n+2){display:none}
@media (orientation:landscape) and (max-height:480px){#sheet .ktax p,#sheet p.sm{margin:1px 0}#sheet input[type=range]{height:26px}}
/* Meldungen bei offenem Fenster: nur eine, klein, unter dem Band (hoch) bzw. rechts neben dem Band (quer) */
html body.ksheet #toasts,html body:has(#sfb-panel) #toasts{top:var(--ktop,calc(env(safe-area-inset-top) + 104px))!important;z-index:95!important;left:auto!important;right:calc(env(safe-area-inset-right) + 8px)!important;transform:none!important;width:auto!important;max-width:50vw!important;align-items:flex-end!important}
html body.ksheet .toast,html body:has(#sfb-panel) .toast{font-size:14px!important;padding:1px 8px!important;max-width:92vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media (orientation:landscape){html body.ksheet #toasts,html body:has(#sfb-panel) #toasts{top:var(--ktop,calc(env(safe-area-inset-top) + 104px))!important;left:auto!important;right:calc(env(safe-area-inset-right) + 70px)!important;transform:none!important;width:auto!important;max-width:calc(100vw - 520px)!important;align-items:flex-end!important}}
/* Tafel-Kopf: Platz für den runden ×-Knopf */
#sheet .who{padding-right:52px}#sheet .kbw .who p,#sheet .who p{overflow-wrap:anywhere}
/* Platzieren: untere Knöpfe weg, Leiste darf umbrechen */
body:has(#place:not([hidden])) #dock button:not(#bBuild),body:has(#tbar:not([hidden])) #dock button:not(#bBuild){visibility:hidden}
body:has(#place:not([hidden])) #dock #bBuild::before,body:has(#place:not([hidden])) #dock #bBuild::after,body:has(#tbar:not([hidden])) #dock #bBuild::before,body:has(#tbar:not([hidden])) #dock #bBuild::after{display:none}   /* beim Platzieren bleibt nur das Schildchen „Bauen“ (beendet den Baumodus) */
#placehint{white-space:normal!important;max-width:none!important}body:has(#place:not([hidden])) #bBuild,body:has(#tbar:not([hidden])) #bBuild,body:has(#place:not([hidden])) #dock,body:has(#tbar:not([hidden])) #dock{visibility:hidden!important}#lmorb{flex:none!important;min-width:0!important;padding:2px 9px!important;font-size:15px!important}@media (orientation:portrait){#kwhy{bottom:calc(env(safe-area-inset-bottom) + 200px)!important}}#placehint small.krot{display:block;font-size:11px;opacity:.75;margin-top:1px}#rotb{flex:0 0 42px!important;max-width:42px!important;width:42px!important;min-width:42px!important;height:42px!important;border-radius:50%!important;padding:0!important;font-size:24px!important;line-height:1!important;flex:none}
@media (orientation:landscape){#place,#tbar{bottom:calc(env(safe-area-inset-bottom) + 8px)!important;max-width:min(92vw,620px)!important}body #sheet.build{top:calc(env(safe-area-inset-top) + 58px)!important;bottom:calc(env(safe-area-inset-bottom) + 6px)!important;height:auto!important;max-height:none!important}#sheet.build .card b{font-size:15px;line-height:1.1;padding:0;white-space:nowrap}}
/* Bau-Menü: Reiter mit Symbol, Papierkarten */
#sheet.build .tabs{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;overflow:visible}
@media (min-width:640px){#sheet.build .tabs{grid-template-columns:repeat(11,minmax(0,1fr))}}
#sheet.build .tab{flex-direction:column;justify-content:flex-end;gap:1px;min-height:46px;min-width:0;padding:4px 0 3px;font-size:12.5px;letter-spacing:-.3px;overflow:hidden;white-space:nowrap;line-height:1;background:#ead2a0;border:2px solid #b98d55;border-bottom-width:2px;color:#6b4423;border-radius:9px 9px 3px 3px;box-shadow:none}
#sheet.build .tab img{width:auto;height:20px}
#sheet.build .tab.on{background:#fff6da;border-color:var(--wood);color:var(--ink);box-shadow:inset 0 3px 0 #f6c843}
#sheet.build .sub{min-height:30px;font-size:15px;border-radius:14px}
#sheet.build .cards{gap:8px;padding:8px 6px 6px;background:#fff6da;border:2px solid var(--wood);border-radius:10px}
#sheet.build .card{background:#fbecc8;border:2px solid #c9a46a;border-radius:10px;box-shadow:0 3px 0 rgba(120,70,20,.25);color:var(--ink);padding:5px 5px 6px;gap:2px;min-height:0}
@media (min-width:640px){#sheet.build .card{flex:1 1 0;width:auto;min-width:0}}
#sheet.build .card:active{transform:translateY(3px) scale(.97)}
#sheet.build .card .pic{height:70px;background:#6a9a55;border:2px solid var(--woodD);border-radius:7px;align-items:center;margin-bottom:1px;overflow:hidden}
#sheet.build .card .pic img{max-height:64px}
#sheet.build .card b{color:var(--ink);font-size:18px;line-height:1.02}
#sheet.build .card .facts,#sheet.build .card .eff{display:none}
#sheet.build .card .cost{display:flex;align-items:center;justify-content:center;gap:4px;color:#7a4a10;font-size:19px;margin-top:auto}
#sheet.build .card .cost::before{content:'';width:16px;height:16px;background:VAR_COINS;image-rendering:pixelated}
#sheet.build .card.poor .cost{color:#c0392b}
#sheet.build .card .fxc{display:flex;justify-content:center;gap:3px;min-height:20px;flex-wrap:nowrap}
#sheet.build .card .chip.au{gap:1px;padding:0 3px}#sheet.build .card .chip.au em{display:flex;font-style:normal;padding:1px;border-radius:7px}#sheet.build .card .chip.au em.m{background:#f0b3a6}#sheet.build .card .chip.au em.p{background:#bfe3a8}#sheet.build .card .chip .kai{width:13px;height:13px}
#sheet.build .card .chip{display:flex;align-items:center;gap:2px;padding:0 5px;border-radius:9px;font-size:15px;line-height:17px;background:#f3dfb0;border:1px solid #c9a46a;white-space:nowrap;color:#4a2a12}
#sheet.build .card .chip.neg{background:#ffd9c9;border-color:#d98a6a;color:#8a2416}
#sheet.build .card .lock{background:#4a2a12;color:#fff3d6;border:0;border-radius:6px}
#sheet.build .card.locked{filter:grayscale(.7) opacity(.75)}
`.replace('VAR_SCROLLB', bg('scroll', 2.5)).replace('VAR_SCROLL', bg('scroll', 1.5)).replace('VAR_GEAR', bg('gear', 2.5)).replace('VAR_COINS', bg('coin', 1.45)).replace('VAR_COIN', bg('coin', 2.5)).replace('VAR_HAMMER', bg('hammer', 3.5));
const st = document.createElement('style'); st.id = 'kskin'; st.textContent = css; document.head.appendChild(st);

// ---------- oberes Band + Tempo-Knopf ----------
let band, tempo, info, pz, pzv;
function togglePause() { try { const g = window.G; g.setSpeed(g.paused ? (g.S.speed || 1) : 0); window.SND && SND.play('klick'); } catch (e) { /* egal */ } upd(); }   // PAUSE: hält nur die Spielzeit an, Fenster bleiben wie sie sind
function build() {
  const top = $('top'); if (!top || $('hband')) return;
  band = document.createElement('button'); band.id = 'hband';
  band.innerHTML = '<span class="seg gold" id="hgseg">' + img('coin') + '<span class="gv"><b id="hgold">0</b><small id="hrate"></small></span></span><i class="sep"></i><span class="seg">' + img('star') + '<b id="hfame">0</b></span><i class="sep"></i><span class="seg">' + '<img class="pxi" id="hsun" alt="" style="width:22px;height:22px">' + '<b id="hday"></b><b id="hclk"></b></span><i class="sep"></i><span class="seg">' + img('person') + '<b id="hpop">0</b></span><i class="sep"></i><span class="seg">' + '<span class="hhz" id="hhz">' + img('heart') + '<span class="hfill" id="hfill">' + img('heart') + '</span></span>' + '<span class="hbar"><i id="hherz"></i></span></span>';
  tempo = document.createElement('button'); tempo.id = 'htempo'; tempo.innerHTML = '<img class="pxi" id="htico" alt=""><b id="htx">1×</b>';
  pz = document.createElement('button'); pz.id = 'hpause'; pz.innerHTML = '<img class="pxi" id="hpico" alt="">';   // PAUSE
  top.insertBefore(band, top.firstChild); top.appendChild(pz); top.appendChild(tempo);
  pzv = document.createElement('div'); pzv.id = 'hpzv'; { const gm = $('game'); if (gm && gm.parentNode) gm.parentNode.insertBefore(pzv, gm.nextSibling); else document.body.prepend(pzv); }   // PAUSE: dezenter Rahmen ums Spielbild
  band.onclick = e => { if (!info && e.target.closest('.fs-seg') && window.LEITER && LEITER.zeige()) return;   /* 69-LEITER: Einwohner antippen */ if (e.target.closest('#hgseg')) { closeInfo(); try { ui.geld(); } catch (er) { /* egal */ } return; } info ? closeInfo() : openInfo(); };   // Münzen antippen = Kasse mit Tagesübersicht
  // Tempo: Tippen = 1× → 2× → 3× → 1×; in der Pause: Tippen = weiter im gewählten Tempo. PAUSE: Pause hat jetzt einen eigenen Knopf (+ Leertaste am PC)
  const G = () => window.G;
  pz.addEventListener('click', () => { togglePause(); });
  addEventListener('keydown', e => { if (e.code !== 'Space' && e.key !== ' ') return; if (e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target; if (t && (/^(input|textarea|select)$/i.test(t.tagName) || t.isContentEditable)) return; if (!band || !window.G || !G().S) return; e.preventDefault(); if (e.repeat) return; togglePause(); });   // PAUSE: Leertaste
  tempo.addEventListener('click', () => { try { const g = G(); if (g.paused) g.setSpeed(g.S.speed || 1); else g.setSpeed((g.S.speed || 1) % 3 + 1); } catch (e) { /* egal */ } upd(); });
  tempo.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('pointerdown', e => { if (info && !e.target.closest('#hinfo') && !e.target.closest('#hband')) closeInfo(); }, true);
}
function openInfo() { info = document.createElement('div'); info.id = 'hinfo'; document.body.appendChild(info); fillInfo(); }
function closeInfo() { if (info) info.remove(); info = null; }
function fillInfo() {
  if (!info) return; const G = window.G, S = G.S, c = G.calendar(), ns = G.nextStage;
  const row = (ic, name, val, sub) => '<div>' + img(ic, 2) + '<span>' + name + '</span><b>' + val + '</b></div>' + (sub ? '<small>' + sub + '</small>' : '');
  const h = row('coin', tr('gold'), window.KREATIV && KREATIV.an && !KREATIV.geld /* 66-GELD */ ? KREATIV.unendlich : /* 34-KREATIV */ fmt(S.gold) + '\u00a0G') + row('star', tr('s_ui_ansehen'), fmt(G.ansehen), G.stageName + (ns ? ' → ' + tr('s_stage' + (S.stage + 1)) + ': ' + ns.popNow + '/' + ns.pop + ' · ' + ns.ansehenNow + '/' + ns.ansehen : '')) + row(isNight() ? 'moon' : 'sun', c.date, c.clock, c.seasonName) + row('person', tr('s_ui_people'), S.people.length, tr('s_hi_frei', { n: G.freeUnits() })) + row('heart', tr('s_ui_herz'), G.herz + ' %');
  if (info._h !== h) { info._h = h; info.innerHTML = h; }
}
const isNight = () => { try { const h = G.S.time * 24; return h >= 20 || h < 5.5; } catch (e) { return false; } };
let sig = '';
function upd() {
  const G = window.G, S = G && G.S; if (!S || !band) return;
  const c = G.calendar(), night = isNight(), sp = G.paused ? 0 : S.speed || 1;
    { const rt = window.SIM && SIM.secRate ? SIM.secRate() : 0, r = $('hrate'); if (r) { const av = Math.abs(rt), nd = av < 0.095 && av > 0 ? 2 : 1, tx = av < 0.005 ? '' : (rt >= 0 ? '+' : '−') + av.toLocaleString(lang() === 'en' ? 'en' : 'de-AT', { minimumFractionDigits: nd, maximumFractionDigits: nd }) + '/s'; if (r.textContent !== tx) { r.textContent = tx; r.className = rt >= 0 ? 'p' : 'm'; } } }
  clk(c);   // UHR: höchstens 2× pro Sekunde, nur die Uhr-Spanne
  const s = [Math.round(S.gold), G.ansehen, c.narrow || c.short, S.people.length, G.herz, night, sp, lang(), (($('hrate') || {}).textContent || '').length, uhr(c).length].join('|'); if (s === sig) { fillInfo(); wip(); return; } sig = s;
  $('hgold').textContent = short(S.gold); $('hgold').title = fmt(S.gold) + ' G'; $('hfame').textContent = short(G.ansehen); $('hday').textContent = c.short; $('hday').dataset.n = c.narrow || c.short; clk(c, true); /* UHR: kurze Form setzt fit() */ $('hpop').textContent = short(S.people.length); $('hherz').style.width = Math.max(4, Math.min(100, G.herz)) * 0.94 + '%'; $('hfill').style.clipPath = 'inset(' + (100 - Math.max(8, Math.min(100, G.herz))) + '% 0 0 0)'; $('hhz').title = Math.round(G.herz) + ' %';
  $('hsun').src = iconUrl(night ? 'moon' : 'sun').url;
  const spd = Math.round(S.speed || 1), ti = $('htico'), o = iconUrl('tacho' + Math.max(1, Math.min(3, spd))); ti.src = o.url; ti.style.width = o.w * 2 + 'px'; ti.style.height = o.h * 2 + 'px'; $('htx').textContent = spd + '×'; $('htx').hidden = false;   // PAUSE: Tempo zeigt immer 1×/2×/3×
  tempo.classList.toggle('pz', !sp); tempo.setAttribute('aria-label', spd + '×');
  { const on = !sp, pi = $('hpico'), q = iconUrl(on ? 'hplay' : 'hpause'); pi.src = q.url; pi.style.width = q.w * 2 + 'px'; pi.style.height = q.h * 2 + 'px'; pz.classList.toggle('on', on); pzv.classList.toggle('on', on); pz.dataset.p = tr('s_hi_pause'); const en = /^en/.test(lang()); pz.setAttribute('aria-label', on ? (en ? 'Resume' : 'Weiter') : (en ? 'Pause' : 'Pause')); pz.title = (on ? (en ? 'Resume' : 'Weiter') : 'Pause') + (matchMedia('(hover:hover)').matches ? (en ? ' (Space)' : ' (Leertaste)') : ''); }   // PAUSE
  fit(); fillInfo(); wip();
}
// PAUSE: passt das Band nicht neben Pause + Tempo, Stufe für Stufe enger (ohne Trennstriche → kleinere Schrift → ohne Sonne)
const kurz = n => { n = Math.round(+n || 0); const a = Math.abs(n), en = /^en/.test(lang()), d = v => v.toFixed(1).replace('.', en ? '.' : ',').replace(/[.,]0$/, ''); return a < 1000 ? String(n) : a < 1e4 ? d(n / 1000) + 'k' : a < 1e6 ? Math.round(n / 1000) + 'k' : d(n / 1e6) + 'M'; };   // PAUSE: 9.999 → 10k, 1.234 → 1,2k
// UHR: Spiel-Uhrzeit in 10-Minuten-Schritten, DE 24 h, EN 12 h mit am/pm
const uhr = c => { if (!/^en/.test(lang())) return c.clock; const h = c.hour % 12 || 12; return h + ':' + String(c.minute).padStart(2, '0') + (band && band.classList.contains('f4') ? (c.hour < 12 ? 'a' : 'p') : (c.hour < 12 ? '\u00a0am' : '\u00a0pm')); };
let clkT = 0;
function clk(c, force) { const e = $('hclk'); if (!e) return; const now = performance.now(); if (!force && now - clkT < 500) return; clkT = now; const tx = uhr(c); if (e.textContent !== tx) e.textContent = tx; }
// 27B-LEISTUNG: fit() misst nicht mehr ab Stufe 0 (bis 6 erzwungene Layouts je Gold-/Uhr-Änderung), sondern ab der letzten Stufe −1 und geht nur so weit wie nötig.
// Ergebnis gleich wie vorher (kleinste Stufe, bei der das Band passt); gleiche Nebenwirkungen je Stufe (fitStep).
let fitN = 0;
const fitOver = () => band.scrollWidth > band.clientWidth + 1;
function fitStep(i) { band.classList.add('f' + i); if (i === 4) try { { const e = $('hclk'), x = uhr(G.calendar()); if (e.textContent !== x) e.textContent = x; } } catch (e) { /* egal */ } if (i === 1) { const d = $('hday'); if (d && d.dataset.n) d.textContent = d.dataset.n; } /* UHR: zuerst Wochentag/Jahr weg */ if (i === 2) { try { const G = window.G; $('hgold').textContent = kurz(G.S.gold); $('hfame').textContent = kurz(G.ansehen); $('hpop').textContent = kurz(G.S.people.length); } catch (e) { /* egal */ } } }
function fitAt(n) { band.classList.remove('f1', 'f2', 'f3', 'f4', 'f5'); { const d = $('hday'); if (d && d.dataset.n && window.G) try { d.textContent = G.calendar().short; { const e = $('hclk'), x = uhr(G.calendar()); if (e.textContent !== x) e.textContent = x; } } catch (e) { /* egal */ } }
  if (n < 2 && window.G && G.S) try { $('hgold').textContent = short(G.S.gold); $('hfame').textContent = short(G.ansehen); $('hpop').textContent = short(G.S.people.length); } catch (e) { /* egal */ }
  for (let i = 1; i <= n; i++) fitStep(i); }
// 31-PERF: gleiche Textlängen wie beim letzten Messen → gleiche Stufe ohne erneutes Messen (jede Messung erzwingt ein Layout); spätestens alle 2 s doch messen
let fitK = '', fitT = 0, fitW = innerWidth; addEventListener('resize', () => { fitW = innerWidth; fitK = ''; });
function fit() { if (!band) return; { const k = band.textContent.length + '|' + fitW + '|' + band.className.replace(/\bf\d\b/g, '').trim() + '|' + lang(), now = performance.now(); if (k === fitK && now - fitT < 2000) { fitAt(fitN); return; } fitK = k; fitT = now; }
  let n = Math.max(0, fitN - 1); fitAt(n);
  if (n > 0 && !fitOver()) { while (n > 0) { fitAt(n - 1); if (fitOver()) { fitStep(n); break; } n--; } }
  else while (n < 5 && fitOver()) { n++; fitStep(n); }
  fitN = n; }
addEventListener('resize', () => { sig = ''; });
// Bauen-Knopf wippt und funkelt, wenn die aktuelle Aufgabe auf Bauen wartet (und gerade kein Fenster/Baumodus offen ist)
function wip() {
  const b = $('bBuild'); if (!b) return; let on = false;
  try { const q = window.STORY && STORY.current, def = q && STORY.quests.find(x => x.id === q.id), sh = $('sheet'); on = !!def && /"built"|"platz"/.test(JSON.stringify(def.need)) && q.cur < q.max && !STORY.showing && !(G.ghost || G.tool) && (!sh || sh.hidden); } catch (e) { on = false; }
  if (b.classList.contains('wip') !== on) b.classList.toggle('wip', on);
}
// Karten im Bau-Menü: Wirkung als kleine Marken (Lage ♥, Plätze, Ertrag)
function chips(id) {
  const d = window.G && G.BDEF[id]; if (!d) return ''; const o = [];
  if (d.au && window.auImg) { const gd = d.au.filter(a => a[1] > 0)[0], bd = d.au.filter(a => a[1] < 0)[0]; o.push('<span class="chip au">' + (gd ? '<em class="p">' + auImg(gd[0]) + '</em>' : '') + (bd ? '<em class="m">' + auImg(bd[0]) + '</em>' : '') + '</span>'); }
  if (d.cap) o.push('<span class="chip">' + img('person', 1) + d.cap + '</span>'); else if (d.jobs) o.push('<span class="chip">' + img('hammer', 1) + d.jobs + '</span>');
  if (d.gewinn && o.length < 3) o.push('<span class="chip">' + img('coin', 1) + '+' + (window.ERTRAG ? ERTRAG.gew(id) /* 71-ERTRAG */ : d.gewinn) + '</span>'); else if (d.cover && o.length < 3) o.push('<span class="chip">' + img('flag', 1) + d.cover + '</span>');
  return '<span class="fxc">' + o.slice(0, 2).join('') + '</span>';
}
window.SKIN = { icon: cat => iconUrl(CATICO[cat] || 'star').url, iconUrl, img, chips, upd };
const fitTabs = () => { const bs = [...document.querySelectorAll('#sheet.build .card b')]; let fm = 15; for (const b of bs) { b.style.fontSize = ''; b.style.letterSpacing = ''; const c = b.parentElement; let f = 15; while (f > 10 && b.offsetWidth > c.clientWidth - 6) { f -= 0.5; b.style.fontSize = f + 'px'; b.style.letterSpacing = '-.4px'; } fm = Math.min(fm, f); } for (const b of bs) { b.style.fontSize = fm + 'px'; b.style.letterSpacing = fm < 15 ? '-.4px' : ''; } for (const l of document.querySelectorAll('#sheet.build .tab .l')) { l.style.fontSize = ''; const tb = l.parentElement; let f = 13; while (f > 9 && l.offsetWidth > tb.clientWidth - 3) { f -= 0.5; l.style.fontSize = f + 'px'; l.style.letterSpacing = '-.4px'; } } };
const boot = () => { build(); upd(); setInterval(upd, 250); const sh = $('sheet'), so = () => document.body.classList.toggle('sheet-open', !!sh && !sh.hidden); if (sh) new MutationObserver(() => { if (sh.classList.contains('build')) fitTabs(); }).observe(sh, { childList: true }); if (sh) { new MutationObserver(so).observe(sh, { attributes: true, attributeFilter: ['hidden'] }); so(); } };
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot); else boot();
})();

// r31c: Post-/Koffer-Leiste rutscht unter den Aufgaben-Zettel, auch wenn der zweizeilig ist
setInterval(() => { const g = document.getElementById('goal'), k = document.getElementById('khud'); if (!g || !k) return; const r = g.getBoundingClientRect(), top = !g.hidden && r.height ? Math.round(r.bottom + 6) : null;
  if (top && Math.abs((parseFloat(k.style.top) || 0) - top) > 1) k.style.setProperty('top', top + 'px', 'important'); else if (!top && k.style.top) k.style.removeProperty('top'); }, 300);
