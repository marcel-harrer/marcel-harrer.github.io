// Fogwick – 49-FIRMA: Gebäude-Fenster am Handy/Tablet mit zwei Höhen. Am PC (Maus, ab 1024 px) bleibt das verschiebbare Fenster von pcfenster.js.
// Klein (Tipp auf ein Gebäude): Bild, Name, Stufe, Ampel + wichtigster Zustand, Plus, „Mehr“, X; fehlt etwas, dazu EIN Lösungs-Knopf. Die Zeit läuft weiter, die Karte bleibt frei.
// Voll („Mehr“, Griff, oder aus Listen/Aufgaben/Lern-Hinweisen geöffnet): alles, nur der Inhalt scrollt, die Zeit steht wie bei jedem Fenster.
// Haken: ui.js binfo → nach(b, refresh) · statPh → an() · fallback-ui.js (Leiste links) · warn49.js hoch(b) rückt das Haus in die freie Fläche.
(() => {
'use strict';
if (!window.ui || !window.G || !window.SIM) return;
const $ = id => document.getElementById(id), en = () => window.LANG === 'en' || document.documentElement.lang === 'en', L = (d, e) => en() ? e : d;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const PC = () => matchMedia('(pointer: fine)').matches && innerWidth >= 1024, an = () => !PC();
let voll = false, bid = 0, tipT = -1e9, tauf = 0, karteT = 0, iv = 0;

// Kommt der Aufruf von einem Tipp auf die Karte (oder auf die kleine Auswahl „Was meinst du?“)?
addEventListener('pointerup', e => { const t = e.target; if (t && (t.id === 'game' || (t.closest && t.closest('#tippwahl')))) tipT = performance.now(); }, true);
addEventListener('click', e => { const t = e.target; if (t && t.closest && t.closest('#tippwahl')) tipT = performance.now(); }, true);

// Der Finger-Tipp, der das Fenster öffnet, löst danach noch einen „click“ an derselben Stelle aus – der darf nicht gleich X, „Mehr“ oder „Chef aussuchen“ treffen
addEventListener('click', e => { if (e.isTrusted && karteT && performance.now() - karteT < 450 && e.target && e.target.closest && e.target.closest('#sheet.g49')) { e.stopPropagation(); e.preventDefault(); } }, true);

// Lern-Hinweise und Story-Schritte, die einen Knopf in der Karte meinen → gleich voll öffnen
function braucht(b) { const d = SIM.DB(b) || {}, k = safe(() => LERN.current, '') || '', id = typeof k === 'string' ? k : k.id;
  if (id === 'miete' && d.cap) return true; if (id === 'ausbau' && G.BDEF[b.t].lvs) return true; if ((id === 'pacht' || id === 'stadtb') && d.lease) return true; if (id === 'kette' && (d.ware || d.macht)) return true; if (id === 'dienst' && d.cover) return true;
  return false; }

// Wichtigster Zustand: { c: g/y/r/o, t: Text, k: Knopf-Beschriftung, f: Auswahl des echten Knopfs im Inhalt }
const freiAuf = q => { const e = document.querySelector('#sheet .body ' + q); return e && !e.disabled ? e : null; };
function zustand(b) { const d = SIM.DB(b) || {}, w = safe(() => WARN49.grund(b), null); if (w) return { c: 'r', w: 1 };
  if (b.closed) { const e = document.querySelector('#sheet #renb'); return { c: 'r', t: L('Geschlossen. Erst herrichten, dann geht es los.', 'Closed. Restore it to get going.'), k: e ? e.textContent : '', f: '#renb' }; }
  if (b.betrieb === 'leer') { const e = freiAuf('[data-sa="stadt"]'); return { c: 'y', t: L('Steht leer – noch führt niemand den Laden.', 'Stands empty – nobody runs the shop yet.'), k: e ? e.textContent : '', f: '[data-sa="stadt"]' }; }
  const F = b.firma && safe(() => SIM.firmaInfo(b), null), ws = F && F.warnung ? F.warnung.stufe : 0;
  if (ws >= 2) return { c: 'r', t: ws === 2 ? L('Firma macht seit ' + F.warnung.minusTage + ' Tagen Minus', 'Company has lost money for ' + F.warnung.minusTage + ' days') : L('Firma in Not', 'Company in trouble') };
  if (d.jobs && (b.staff || 0) < d.jobs) return { c: 'y', t: L((d.jobs - (b.staff || 0)) + ' von ' + d.jobs + ' Stellen frei', (d.jobs - (b.staff || 0)) + ' of ' + d.jobs + ' jobs open') };
  const v = safe(() => VERK.ampel(b), null); if (v && !v.tip && (v.col === 'y' || v.col === 'r')) return { c: v.col, t: v.txt };
  if (d.cap) { const n = S().people.filter(p => p.home === b.id).length, I = safe(() => SIM.lageOf(b), null); if (!n) return { c: 'y', t: L('Noch niemand wohnt hier', 'Nobody lives here yet') };
    return { c: 'g', t: L('Bewohner ', 'Residents ') + n + '/' + d.cap + (I && I.label ? ' · ' + L('Lage ', 'Location ') + I.label : '') }; }
  const o = safe(() => SIM.bStat(b), null); if (d.gewinn && !d.fixed && o && o.netS < -0.0005) return { c: 'y', t: L('Macht gerade Verlust', 'Losing money right now') };
  if (d.cover) { const c = safe(() => SIM.coverCount(b), null); if (c) return { c: 'g', t: L(c.n + ' von ' + c.tot + ' Häusern versorgt', c.n + ' of ' + c.tot + ' homes covered') }; }
  if (d.jobs) return { c: 'g', t: L('Läuft gut · ' + b.staff + '/' + d.jobs + ' Leute da', 'Running well · ' + b.staff + '/' + d.jobs + ' staff') };
  if (o && o.kind === 'deko' && o.n != null) return { c: 'g', t: L('Freut ' + o.n + (o.n === 1 ? ' Haus' : ' Häuser'), 'Pleases ' + o.n + (o.n === 1 ? ' home' : ' homes')) };
  return { c: 'g', t: L('Alles in Ordnung', 'All is well') }; }
const S = () => SIM.S;
const zahl = v => { const a = Math.abs(v), n = a >= 0.95 ? 1 : a >= 0.0095 ? 2 : 3; return a < 0.0005 ? '0' : (v > 0 ? '+' : '−') + a.toLocaleString(en() ? 'en' : 'de-AT', { minimumFractionDigits: n, maximumFractionDigits: n }); };
function plusH(b) { const o = safe(() => SIM.bStat(b), null); if (!o || o.kind === 'none' || o.leer) return ''; const v = o.kind === 'deko' ? -(o.upS || 0) : o.netS; if (o.kind === 'deko' && !v) return '';
  return '<small>' + esc(o.kind === 'deko' ? L('Unterhalt', 'Upkeep') : v >= 0 ? L('Plus', 'Profit') : L('Minus', 'Loss')) + '</small><b class="' + (v < 0 ? 'm' : v > 0 ? 'p' : '') + '">' + esc(zahl(v)) + '<i>' + L('/s', '/s') + '</i></b>'; }

function css() { if ($('g49-css')) return; const s = document.createElement('style'); s.id = 'g49-css'; const H = 'html body #sheet.g49';
  s.textContent = H + '{left:8px!important;right:8px!important;top:auto!important;bottom:calc(env(safe-area-inset-bottom) + 8px)!important;width:auto!important;max-width:560px!important;margin:0 auto!important;transform:none!important;translate:none!important;height:auto!important;max-height:none!important;min-height:0!important;padding:0 10px 9px!important;box-sizing:border-box!important;overflow:hidden!important;display:flex!important;flex-direction:column!important;overscroll-behavior:contain}'
    + H + '[hidden]{display:none!important}'
    + H + '.g49v{height:min(calc(100dvh - var(--g49t,300px) - env(safe-area-inset-bottom) - 8px),640px)!important}'
    + H + '>.body{flex:1 1 auto!important;min-height:0!important;max-height:none!important;overflow-x:hidden!important;overflow-y:auto!important;touch-action:pan-y;padding-bottom:4px}'
    + H + '.g49k>*:not(.x):not(.g49g):not(.kbi-hd):not(.g49z):not(.g49a){display:none!important}' + H + '.g49v>.g49z,' + H + '.g49v>.g49a{display:none!important}'
    + H + '>.g49g{flex:none;position:relative;display:block;width:100%;height:20px;min-height:0;margin:0;padding:0;border:0;background:none;box-shadow:none;touch-action:none;cursor:grab}' + H + '>.g49g::before{content:"";position:absolute;left:0;right:0;top:-8px;bottom:-6px}' + H + '>.g49g i{position:absolute;left:50%;top:7px;width:52px;height:6px;margin-left:-26px;border-radius:3px;background:#b98d55;box-shadow:inset 0 -2px 0 rgba(74,42,18,.35)}'
    + H + ' .kbi-hd{margin:0 0 6px}' + H + '.g49k .kbi-hd .who{min-height:48px;margin:0;align-items:center}' + H + '.g49k .kbi-hd .who img{width:48px;height:48px;box-sizing:border-box}' + H + '.g49k .kbi-hd .who p{display:none}'
    + H + '.g49k .kbi-hd h2{margin:0;font-size:calc(19px * var(--fzg,1));line-height:1.15;display:flex;flex-wrap:wrap;align-items:center;gap:1px 8px}' + H + '.g49k .kbi-hd h2 .kst-lv{font-size:13px;padding:0 6px;margin:0}'
    + H + '>.x{top:12px!important;right:8px!important;width:44px!important;height:44px!important}'
    + H + '>.g49z{flex:none;display:flex;align-items:center;gap:9px;min-height:46px}' + H + ' .g49z .a{flex:none;width:14px;height:14px;border-radius:50%;box-shadow:0 0 0 2px rgba(74,42,18,.55);background:#cdb98c}'
    + H + ' .g49z .a.g{background:radial-gradient(circle at 35% 35%,#c8f5a8,#3f9a35 60%,#26641f)}' + H + ' .g49z .a.y{background:radial-gradient(circle at 35% 35%,#ffd9a0,#e08a20 60%,#9a5a10)}' + H + ' .g49z .a.r{background:radial-gradient(circle at 35% 35%,#ffb8a8,#c8402c 60%,#7a2016)}'
    + H + ' .g49z .t{flex:1 1 auto;min-width:0;font-size:calc(16px * var(--fzg,1));line-height:1.15;overflow-wrap:break-word;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}'
    + H + ' .g49z .p{flex:none;display:flex;flex-direction:column;align-items:flex-end;line-height:1.05;white-space:nowrap}' + H + ' .g49z .p:empty{display:none}' + H + ' .g49z .p small{font-size:12px;opacity:.75}' + H + ' .g49z .p b{font-weight:400;font-size:calc(17px * var(--fzg,1))}' + H + ' .g49z .p i{font-style:normal;font-size:12px}' + H + ' .g49z .p .p{color:#2f7a2a;display:inline}' + H + ' .g49z .p .m{color:#b0362a}'
    + H + ' .g49z button{flex:none;min-height:46px;min-width:72px;margin:0;padding:2px 14px;font-size:calc(17px * var(--fzg,1))}'
    + H + '>.g49a{flex:none}' + H + '>.g49a:empty{display:none}' + H + '>.g49a .w49{margin:0 0 6px}' + H + '>.g49a>button{width:100%;min-height:46px;margin:2px 0 6px;font-size:calc(17px * var(--fzg,1));white-space:normal;line-height:1.15}'
    + H + '.g49k.g49w>.g49z .in{display:none!important}' + H + '.g49k.g49w>.g49z{position:absolute;right:20px;bottom:18px;min-height:0}' + H + '.g49k.g49w>.g49a .w49{margin:0}' + H + '.g49k.g49w>.g49a .w49 button{width:auto;margin-right:82px;min-height:46px}'   /* Problem: Lösungs-Knopf und „Mehr“ in einer Reihe */
    // Quer: rechts – klein als Karte unten, voll als schmale Leiste
    + '@media (orientation:landscape){' + H + '{left:auto!important;right:calc(env(safe-area-inset-right) + 8px)!important;width:min(312px,46vw)!important;margin:0!important}' + H + '.g49v{height:auto!important;top:calc(env(safe-area-inset-top) + 60px)!important}'
    + H + ' .kbw{display:block!important}' + H + ' .kbw .row,' + H + ' .row{flex-wrap:wrap!important}' + H + ' .kbw .row button{flex:1 1 auto;font-size:15px!important;min-height:44px;white-space:normal!important}' + H + ' .kbw>div:last-child{padding:0!important;border:0!important;margin-top:4px}' + H + '.g49v .kbi-hd .who img{width:44px;height:44px}' + H + '.g49v .kbi-hd .who p{display:none}' + H + '.g49v .kbi-hd .who{min-height:44px;align-items:center}}'
    // Aufgabe, Lupe und Glocke bleiben sichtbar (das Blatt beginnt darunter)
    + 'body.ksheet:has(#sheet.g49:not([hidden])) #goal{visibility:visible!important}'
    + '@media (orientation:portrait){html body.lrkeep.ksheet:has(#sheet.g49v:not([hidden])) #kpins{visibility:hidden!important}}'
    + '@media (orientation:landscape){body.ksheet:has(#sheet.g49:not([hidden])) #goal{max-width:calc(100vw - 420px)!important}}';
  document.head.appendChild(s); }

function oben(roh) { let t = 96; for (const id of ['goal']) { const e = $(id); if (e && !e.hidden && e.getClientRects().length) t = Math.max(t, e.getBoundingClientRect().bottom); }   // freie Kante unter Aufgabe, Lupe, Glocke
  const B = safe(() => LRAIL.base(), null); if (B) t = Math.max(t, B.T + 50 + (['nw-bell', 'mo-gzb', 'k2fb'].some(i => { const e = $(i); return e && !e.hidden && e.getClientRects().length && getComputedStyle(e).display !== 'none'; }) ? (LRAIL.STEP || 60) : 0));
  return roh ? t + 8 : Math.min(t + 8, Math.max(100, innerHeight - 340)); }

function zeile(b) { const s = $('sheet'); if (!s || !s.classList.contains('g49')) return; const z = s.querySelector(':scope>.g49z'), a = s.querySelector(':scope>.g49a'); if (!z || !a) return; const q = zustand(b);
  const h = '<i class="a ' + q.c + '"></i><span class="t">' + esc(q.t || '') + '</span><span class="p">' + plusH(b) + '</span>'; const m = z.querySelector('.in'); if (m._h !== h) { m._h = h; m.innerHTML = h; }
  s.classList.toggle('g49w', !!q.w); const ah = q.w ? WARN49.kasten(b) : q.k ? '<button type="button" class="pri" data-g49f="' + esc(q.f) + '">' + esc(q.k) + '</button>' : '';
  if (a._h !== ah) { a._h = ah; a.innerHTML = ah; const f = a.querySelector('[data-g49f]'); if (f) f.onclick = ev => { ev.stopPropagation(); if (ev.isTrusted && performance.now() - tauf < 450) return; const e = document.querySelector('#sheet .body ' + f.dataset.g49f); if (e) e.click(); setTimeout(() => { if (ui.open === 'binfo' && ui.wkB === b) zeile(b); }, 60); }; if (q.w) safe(() => WARN49.bind(b, true)); } }

function stell(v) { const s = $('sheet'), b = ui.wkB; if (!s || !s.classList.contains('g49')) return; voll = v; s.classList.toggle('g49v', v); s.classList.toggle('g49k', !v); s.style.setProperty('--g49t', oben() + 'px');
  const g = s.querySelector(':scope>.g49g'); if (g) { g.setAttribute('aria-label', v ? L('Kleiner', 'Smaller') : L('Mehr', 'More')); g.setAttribute('aria-expanded', v); }
  safe(() => G.hold(v)); if (!v) zeile(b); safe(() => window.LRKEEP_TICK && LRKEEP_TICK()); if (b) safe(() => WARN49.hoch(b)); }
const um = v => { if (v === voll) return; safe(() => SND.play('klick')); stell(v); };

function griff(g) { let y0 = null, zog = false;
  g.addEventListener('pointerdown', e => { y0 = e.clientY; zog = false; safe(() => g.setPointerCapture(e.pointerId)); });
  g.addEventListener('pointermove', e => { if (y0 == null || zog) return; const d = e.clientY - y0; if (Math.abs(d) < 26) return; zog = true; um(d < 0); });
  for (const k of ['pointerup', 'pointercancel']) g.addEventListener(k, () => { y0 = null; });
  g.onclick = e => { e.stopPropagation(); if (zog) { zog = false; return; } if (e.isTrusted && performance.now() - tauf < 350) return; um(!voll); }; }

function nach(b, refresh) { const s = $('sheet'); if (!s) return; if (!an()) { if (s.classList.contains('g49')) s.classList.remove('g49', 'g49k', 'g49v', 'g49w'); return; }
  if (refresh && s.querySelector(':scope>.g49z')) return zeile(b);
  css(); tauf = performance.now(); const karte = tauf - tipT < 700; tipT = -1e9; karteT = karte ? tauf : 0;
  const weiter = iv && bid; voll = braucht(b) ? true : weiter ? voll : !karte; bid = b.id;   // offenes Fenster: Tipp aufs nächste Haus tauscht nur den Inhalt
  const g = document.createElement('button'); g.type = 'button'; g.className = 'g49g'; g.innerHTML = '<i></i>'; griff(g); s.insertBefore(g, s.firstChild);
  const z = document.createElement('div'); z.className = 'g49z'; z.innerHTML = '<span class="in" style="display:contents"></span><button type="button" class="ghost">' + esc(L('Mehr', 'More')) + '</button>'; z.querySelector('button').onclick = e => { e.stopPropagation(); if (e.isTrusted && performance.now() - tauf < 350) return; um(true); };
  const a = document.createElement('div'); a.className = 'g49a'; const bd = s.querySelector(':scope>.body'); s.insertBefore(a, bd); s.insertBefore(z, bd);
  s.classList.add('g49'); stell(voll); clearInterval(iv); iv = setInterval(() => { if (ui.open !== 'binfo' || !$('sheet').classList.contains('g49')) { clearInterval(iv); iv = 0; bid = 0; return; } if (!voll) zeile(ui.wkB); else $('sheet').style.setProperty('--g49t', oben() + 'px'); }, 900); }
{ const c0 = ui.close; ui.close = function () { clearInterval(iv); iv = 0; bid = 0; return c0.apply(this, arguments); }; }
addEventListener('resize', () => setTimeout(() => { const s = $('sheet'), b = ui.wkB; if (!s || s.hidden || ui.open !== 'binfo' || !b) return; if (an() !== s.classList.contains('g49')) { ui.binfo(b); return; } if (an()) stell(voll); }, 80));
window.BF49 = { oben, an, nach, stell, zustand, get voll() { return voll; } };
})();
