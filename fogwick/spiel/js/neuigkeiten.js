// NEUIGKEITEN: Glocken-Stapel (Grundkonzept 25, Stadtleben-Regie 1.3/1.6/1.8) – Agent STADTLEBEN.
// · Glocken-Knopf in der linken Knopf-Spalte (gleiche Lücken-Suche wie Lupe/Gazette/Fall-Tafel), Zahl = ungelesen.
// · Stapel (höchstens 30 Einträge): Szenen der Stadtleben-Regie mit „Zuschauen“ (läuft) bzw. „Hinspringen“ (vorbei) + Ergebnis-Zeile,
//   und alle Spiel-Meldungen, die nicht als Karte kommen müssen. Gleichartige werden gebündelt („3 Umzüge heute“).
// · Meldungs-Bremse: ui.toast läuft über NEWS.toast (Haken „// NEWS“ in ui.js). Antworten auf eigene Handlungen kommen sofort,
//   alles andere höchstens 1 Karte je 8 s, gleichartige zusammengefasst, Unwichtiges nur in den Stapel. Nie während Bauen/Fenster/Lektion.
// · Einstellung Ruhig / Normal / Alle + „nach dem Zuschauen: zurück / hier bleiben“ (im Stapel und im Menü), gespeichert im Browser.
// Spielstand: G.S.sl.feed (fehlt bei alten Ständen → wird still angelegt).
(function () {
  'use strict';
  const $ = id => document.getElementById(id), en = () => window.LANG === 'en', L2 = (de, e) => en() ? e : de;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const tx = o => o == null ? '' : typeof o === 'string' ? o : (en() ? o.en : o.de) || o.de || '';
  const KEY = 'fogwick_news', MAX = 30, GAP = 8000;

  // ---------- Einstellungen ----------
  let set = { lv: 'normal', back: 1 };
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && ['ruhig', 'normal', 'alle'].includes(s.lv)) set.lv = s.lv; if (s && s.back != null) set.back = s.back ? 1 : 0; } catch (e) { /* egal */ }
  const saveSet = () => { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch (e) { /* egal */ } };
  const LV = { ruhig: ['Ruhig', 'Quiet'], normal: ['Normal', 'Normal'], alle: ['Alle', 'All'] };

  // ---------- Spielstand ----------
  function F() { const S = window.G && G.S; if (!S) return null; const sl = S.sl || (S.sl = {}); if (!Array.isArray(sl.feed)) sl.feed = []; return sl.feed; }
  const now = () => { const S = G.S; return (S.day || 0) + (S.time || 0); };

  // ---------- Einträge ----------
  // e = { k: Art (Bündeln), cat: familie|lage|antrag|szene|meldung|routine, ic: Bildchen, col, t: {de,en}|string, bun: {de,en} mit {n}, sid, x, y, res }
  let seq = 1, live = {};
  const allowed = cat => cat !== 'routine' && (set.lv !== 'ruhig' || cat === 'familie' || cat === 'lage' || cat === 'antrag' || cat === 'warn');
  function add(e) {
    const L = F(); if (!L || !e) return null; if (!allowed(e.cat || 'szene')) return null;
    if (bad(e.t)) return null;   // nie einen Satz mit nicht ersetztem Platzhalter in den Stapel
    const d = Math.floor(now()); let o = e.k ? L.find(x => x.k === e.k && Math.floor(x.d) === d && !x.sid === !e.sid && x.bun) : null;
    if (o && e.bun) { o.n = (o.n || 1) + 1; o.t = e.t; o.d = now(); o.u = 1; if (e.sid) { o.sid = e.sid; o.x = e.x; o.y = e.y; o.res = null; } L.splice(L.indexOf(o), 1); L.unshift(o); upd(); return o; }
    o = { id: (Date.now() % 1e9) * 10 + (seq++ % 10), k: e.k || '', cat: e.cat || 'szene', ic: e.ic || 'info', col: e.col || 'blau', t: e.t, bun: e.bun || null, n: 1, d: now(), u: 1, sid: e.sid || 0, x: e.x, y: e.y, res: e.res || null };
    L.unshift(o); while (L.length > MAX) L.pop(); upd(); return o;
  }
  function bad(t) { const v = [].concat(typeof t === 'string' ? [t] : t ? [t.de, t.en] : ['']); return v.some(x => !x || /\{|undefined|null|NaN|:\s*\.?$|:\s*\.$/.test(String(x))); }
  function patch(id, p) { if (p && p.res && bad(p.res)) p.res = null; const L = F(); const o = L && L.find(x => x.id === id); if (o) Object.assign(o, p); upd(); return o; }
  const unread = () => { const L = F(); return L ? L.filter(x => x.u).length : 0; };

  // ---------- Meldungs-Bremse (ui.toast → NEWS.toast) ----------
  let lastIn = 0, lastShown = -1e9; const q = [];
  for (const ev of ['pointerdown', 'keydown', 'click']) addEventListener(ev, () => { lastIn = performance.now(); }, true);
  // Text → Schlüssel aus den Sprachtabellen ({x} = Platzhalter), damit „Familie Hale zieht ein!“ und „Ida zieht ein!“ gleich sind
  let TPL = null, TPLL = '';
  function tpl() {
    const lang = en() ? 'en' : 'de'; if (TPL && TPLL === lang) return TPL; TPLL = lang; TPL = [];
    const D = window.I18N && I18N[lang]; if (!D) return TPL;
    for (const k in D) { const v = D[k]; if (typeof v !== 'string' || v.length > 160) continue; const lit = v.replace(/\{[a-z]+\}/g, '').length; if (lit < 7) continue;
      try { TPL.push([k, new RegExp('^' + v.split(/\{[a-z]+\}/).map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.{1,60}?)') + '$'), lit]); } catch (e) { /* egal */ } }
    TPL.sort((a, b) => b[2] - a[2]); return TPL;
  }
  function keyOf(s) { s = String(s || ''); for (const [k, re] of tpl()) if (re.test(s)) return k; return null; }
  const WARN = /^(s_mieteWeg|s_mieteUmzug|s_unfall|s_unfallArzt|s_fa_weg|s_no_|s_druck|s_bk_)/;
  const FAM = /^(s_movedIn|s_ar_moved|s_ar_moved1|s_ar_split|s_n_verknallt|s_umzug|s_mieteWeg|s_mieteUmzug)$/;
  const BUN = {
    s_movedIn: ['{n} Haushalte ziehen ein', '{n} households move in'], s_ar_moved: ['{n} Zuzüge heute', '{n} arrivals today'], s_ar_moved1: ['{n} Zuzüge heute', '{n} arrivals today'],
    s_umzug: ['{n} Umzüge heute', '{n} moves today'], s_mieteUmzug: ['{n} Umzüge wegen der Miete', '{n} moves because of the rent'], s_mieteWeg: ['{n} Wegzüge wegen der Miete', '{n} left because of the rent'],
    s_n_verknallt: ['{n} neue Schwärmereien', '{n} new crushes'], s_unfall: ['{n} kleine Unfälle', '{n} small accidents'], s_unfallArzt: ['{n} kleine Unfälle', '{n} small accidents'],
    s_wishDone: ['{n} Wünsche erfüllt', '{n} wishes granted'], s_wb_done: ['{n} Wünsche erfüllt', '{n} wishes granted'], s_pachtNeu: ['{n} neue Pächter', '{n} new tenants'],
    s_ba_done: ['{n} Häuser ausgebaut', '{n} homes extended'], s_ba_doneF: ['{n} Häuser ausgebaut', '{n} homes extended'], s_fa_ok: ['{n} Firmen gegründet', '{n} companies founded'], s_up_done: ['{n} Bauten ausgebaut', '{n} buildings upgraded'],
    built: ['{n} Bauten fertig', '{n} buildings done'], s_builtHome: ['{n} Bauten fertig', '{n} buildings done'], s_builtLease: ['{n} Bauten fertig', '{n} buildings done'],
  };
  const ICON = k => !k ? 'info' : /moved|movein|umzug|miete|ar_|tp_neu|builtHome/i.test(k) ? 'haus' : /verknallt/.test(k) ? 'herz' : /unfall/.test(k) ? 'pflaster' : /wish|wb_/.test(k) ? 'blume' : /dawn|geld|bk_/.test(k) ? 'brief' : 'info';
  const busy = () => { try { return !!(window.ui && ui.open) || !!(G.ghost || G.tool) || !!(window.STORY && STORY.showing) || !!(window.REGIE && REGIE.busy) || !!$('sfb-panel') || !!(window.LERN && LERN.current) || document.body.classList.contains('mo-foto'); } catch (e) { return false; } };
  const bellBusy = () => { try { return !!(window.ui && ui.open) || !!(G.ghost || G.tool) || !!(window.STORY && STORY.showing) || !!(window.REGIE && REGIE.busy) || !!$('sfb-panel') || document.body.classList.contains('mo-foto'); } catch (e) { return false; } };
  // true = übernommen (zeigt selbst später oder nur im Stapel), false = ui.toast zeigt sofort wie bisher
  function toast(s, minor) {
    try {
      if (!window.G || !G.S) return false;
      if (performance.now() - lastIn < 1500) return false;                                         // Antwort auf eine eigene Handlung
      if ((window.STORY && STORY.tutorial) || (G.S.flags && G.S.flags.arrival)) return false;        // Einführung: wie bisher
      const k = keyOf(s), warn = !!(k && WARN.test(k)), story = !k, cat = warn ? 'warn' : k && FAM.test(k) ? 'familie' : 'meldung';
      if (k !== 's_rain') add({ k: k || ('x:' + s), cat, ic: ICON(k), col: warn ? 'orange' : 'blau', t: String(s), bun: k && BUN[k] ? { de: BUN[k][0], en: BUN[k][1] } : null });
      const show = warn || story || (set.lv === 'alle') || (set.lv === 'normal' && !minor && k !== 's_rain');
      if (show) q.push({ s: String(s), minor: !!minor, k: k || ('x:' + s), t0: performance.now(), warn });
      pump(); return true;
    } catch (e) { return false; }
  }
  function pump() {
    const t = performance.now(); for (let i = q.length - 1; i >= 0; i--) if (t - q[i].t0 > 30000) q.splice(i, 1);   // zu alt: steht ja im Stapel
    if (!q.length || t - lastShown < GAP || busy()) return;
    const a = q.shift(), same = q.filter(x => x.k === a.k); for (const x of same) q.splice(q.indexOf(x), 1);
    let s = a.s; if (same.length) { const b = BUN[a.k]; s = b ? (en() ? b[1] : b[0]).replace('{n}', same.length + 1) : a.s + ' ' + L2('(+' + same.length + ' weitere)', '(+' + same.length + ' more)'); }
    lastShown = t; try { window.ui && ui.toast && ui.toast(s, a.minor && !a.warn, true); } catch (e) { /* egal */ }
  }
  // für die Regie: eine wichtige Karte (Antrag, Gefahr) – geht durch dieselbe Bremse
  function card(s, warn) { q.push({ s, minor: false, k: 'sl:' + s, t0: performance.now(), warn: !!warn }); pump(); }
  setInterval(pump, 400);

  // ---------- Glocken-Knopf ----------
  const css = `
#nw-bell{position:fixed;left:calc(env(safe-area-inset-left) + 12px);top:230px;z-index:6;width:50px;height:50px;min-height:0;padding:0;border-radius:50%;border:3px solid var(--wood,#8a5228);background:var(--pap,#f7e8c4);box-shadow:0 0 0 2px var(--woodD,#5a3010),inset 0 2px 0 var(--papL,#fff6dc),inset 0 -4px 0 var(--papD,#e3c98f),0 4px 0 2px rgba(45,22,6,.45);display:none;align-items:center;justify-content:center}
#nw-bell.on{display:flex}#nw-bell canvas{width:30px;height:30px;image-rendering:pixelated;pointer-events:none}
#nw-bell:active{transform:translateY(3px) scale(.94)}
#nw-bell b{position:absolute;right:-6px;top:-6px;min-width:22px;height:22px;padding:0 4px;border-radius:11px;background:#d8402a;border:2px solid #5a1a0c;color:#fff6dc;font:700 13px/18px Px,monospace;text-align:center;box-shadow:inset 0 2px 0 #ff8a6a;display:none}
#nw-bell.n b{display:block}#nw-bell.ring{animation:nw-ring 1.2s ease-in-out 2}
#nw-bell.orange{border-color:#f08a2a}
@keyframes nw-ring{0%,100%{transform:rotate(0)}15%{transform:rotate(-14deg)}30%{transform:rotate(12deg)}45%{transform:rotate(-8deg)}60%{transform:rotate(5deg)}}
#sheet.knews{display:flex;flex-direction:column;width:min(96vw,560px)}
#sheet.knews .body{display:flex;flex-direction:column;min-height:0;flex:1}
#sheet.knews .nw-list{overflow-y:auto;overflow-x:hidden;min-height:0;flex:1;touch-action:pan-y;display:flex;flex-direction:column;gap:4px;padding-right:2px}
.nw-it{display:flex;align-items:center;gap:8px;padding:4px 6px;border:2px solid #c8a46a;background:#fbf1d8;color:#3b2414;border-radius:6px}
.nw-it.u{border-color:#e0a030;background:#fff6dc}.nw-it.live{border-color:#4a9a6a}
.nw-it canvas{flex:none;width:27px;height:27px;image-rendering:pixelated}
.nw-it span{flex:1;min-width:0;display:flex;flex-direction:column}.nw-it b{font-size:15px;line-height:1.12;font-weight:600;overflow-wrap:anywhere}
.nw-it small{font-size:13px;line-height:1.1;opacity:.8;overflow-wrap:anywhere}
.nw-it button{flex:none;min-height:36px;padding:2px 8px;font-size:14px}
.nw-set{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.nw-set button{flex:1 1 150px;min-height:36px;padding:2px 6px;font-size:14px}
.nw-empty{padding:10px 4px;opacity:.75}
@media (max-height:430px){#sheet.knews .nw-it b{font-size:14px}.nw-it button{min-height:32px}.nw-set button{min-height:32px}}
`;
  let bell = null;
  function ensure() {
    if (!$('nw-css')) { const st = document.createElement('style'); st.id = 'nw-css'; st.textContent = css; document.head.appendChild(st); }
    if (bell && bell.isConnected) return bell; if (!document.body || !window.SLART) return null;
    bell = document.createElement('button'); bell.id = 'nw-bell'; bell.type = 'button';
    const c = document.createElement('canvas'), src = SLART.bell(); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); bell.appendChild(c); bell.appendChild(document.createElement('b'));
    bell.addEventListener('pointerdown', e => e.stopPropagation()); bell.onclick = e => { e.stopPropagation(); open(); }; document.body.appendChild(bell); return bell;
  }
  let lastN = 0, placeT = 0;
  function upd() {
    const b = ensure(); if (!b) return; const L = F(); const n = unread(), hide = !L || !L.length || bellBusy() || document.body.classList.contains('kregie');
    b.classList.toggle('on', !hide); b.classList.toggle('n', n > 0); b.querySelector('b').textContent = n > 99 ? '99' : String(n);
    b.setAttribute('aria-label', L2('Neuigkeiten', 'News') + (n ? ' (' + n + ')' : '')); b.title = L2('Neuigkeiten', 'News');
    b.classList.toggle('orange', !!(window.STADTLEBEN && STADTLEBEN.urgent));
    if (n > lastN && !hide) { b.classList.remove('ring'); void b.offsetWidth; b.classList.add('ring'); } lastN = n;
    if (!hide) place();
  }
  // freie Lücke in der linken Spalte, unterhalb von Lupe und Gazette (dieselbe Hindernis-Suche wie finder.js / momente.js)
  function place() {
    if (window.LRAIL) { if (bell.style.top) bell.style.removeProperty('top'); return; }   // FEST: Glocke hat einen festen Platz (finder.js LRAIL), keine Lückensuche mehr
    const t = performance.now(); if (t - placeT < 700 && bell.style.top) return; placeT = t;
    const b = bell, skip = e => e === b || b.contains(e) || e.id === 'game' || e.tagName === 'CANVAS' || e === document.body || e === document.documentElement, iv = [];
    for (let y = 52; y < innerHeight - 56; y += 6) for (const xx of [20, 50]) { const hit = document.elementsFromPoint(xx, y).find(e => !skip(e) && e.getBoundingClientRect().height < 140 && getComputedStyle(e).pointerEvents !== 'none' && !(e.closest && e.closest('#toasts,#banner,#rot,#sl-bar'))); if (hit) { const r = hit.getBoundingClientRect(); iv.push([r.top, r.bottom]); y = Math.max(y, r.bottom - 4); break; } }
    let top = 60; for (const id of ['fi-btn', 'mo-gzb']) { const e = $(id); if (e && !e.hidden && getComputedStyle(e).display !== 'none') { const r = e.getBoundingClientRect(); if (r.height) top = Math.max(top, r.bottom + 10); } }
    for (let k = 0; k < 30; k++) { const c = iv.find(([a, b2]) => a < top + 58 && b2 > top - 8); if (!c) break; top = c[1] + 10; }
    if (top + 50 > innerHeight - 8) top = Math.max(60, innerHeight - 58);
    b.style.top = Math.round(top) + 'px';
  }
  setInterval(() => { try { upd(); } catch (e) { /* egal */ } }, 500);

  // ---------- Stapel-Fenster ----------
  function when(d) {
    const S = G.S, td = Math.floor(now()), dd = Math.floor(d), h = Math.floor((d - dd) * 24), m = Math.floor(((d - dd) * 24 - h) * 6) * 10, hm = (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
    return dd === td ? hm : dd === td - 1 ? L2('gestern', 'yesterday') + ' ' + hm : L2('Tag ', 'day ') + (dd + 1);
  }
  function text(o) { return o.n > 1 && o.bun ? tx(o.bun).replace('{n}', o.n) : tx(o.t); }
  let openSig = '';
  function open() {
    if (!window.ui || !ui._sheet || !G.S) return false; const L = F() || [];
    const SL = window.STADTLEBEN, rows = L.map(o => {
      const lv = !!(o.sid && SL && SL.running(o.sid)), can = o.x != null && o.y != null;
      const btn = lv ? '<button class="pri" data-nw="w" data-id="' + o.id + '">' + esc(L2('Zuschauen', 'Watch')) + '</button>' : can ? '<button class="ghost" data-nw="j" data-id="' + o.id + '">' + esc(L2('Hinspringen', 'Go there')) + '</button>' : '';
      return '<div class="nw-it' + (o.u ? ' u' : '') + (lv ? ' live' : '') + '" data-ic="' + esc(o.ic) + '"><span class="nw-ic"></span><span><b>' + esc(text(o)) + '</b><small>' + esc(when(o.d)) + (o.res ? ' · ' + esc(tx(o.res)) : '') + '</small></span>' + btn + '</div>';
    }).join('');
    const html = '<h2>' + esc(L2('Neuigkeiten', 'News')) + '</h2><div class="body"><div class="nw-list">' + (rows || '<p class="nw-empty">' + esc(L2('Noch ist es ruhig in Fogwick.', 'All quiet in Fogwick so far.')) + '</p>') + '</div>' +
      '<div class="nw-set"><button class="ghost" id="nw-lv">' + esc(L2('Meldungen: ', 'Notices: ') + (en() ? LV[set.lv][1] : LV[set.lv][0])) + '</button><button class="ghost" id="nw-bk">' + esc(L2('Nach dem Zuschauen: ', 'After watching: ') + (set.back ? L2('zurück', 'go back') : L2('hier bleiben', 'stay'))) + '</button></div></div>';
    const sh = ui._sheet('news', html, null, 'kfit knews');
    sh.querySelectorAll('.nw-it').forEach(el => { const ic = el.querySelector('.nw-ic'), c = document.createElement('canvas'), src = SLART.pict(el.dataset.ic, 3); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); ic.replaceWith(c); });
    const t0 = performance.now(), early = ev => ev && ev.isTrusted && performance.now() - t0 < 350;
    sh.querySelectorAll('[data-nw]').forEach(b => { b.onclick = ev => { if (early(ev)) return; const o = L.find(x => x.id === +b.dataset.id); if (!o) return; ui.close(); if (b.dataset.nw === 'w' && SL) SL.watch(o.sid); else if (SL) SL.jump(o.x, o.y); }; });
    $('nw-lv').onclick = () => { set.lv = set.lv === 'normal' ? 'alle' : set.lv === 'alle' ? 'ruhig' : 'normal'; saveSet(); open(); };
    $('nw-bk').onclick = () => { set.back = set.back ? 0 : 1; saveSet(); open(); };
    for (const o of L) o.u = 0; upd(); try { window.SND && SND.play('blase'); } catch (e) { /* egal */ }
    return true;
  }
  // Menü: Zeile „Meldungen: …“ (Hülle wie momente.js, keine fremde Datei geändert)
  function menuHook() {
    if ($('nw-mlv')) return; const anchor = $('kreg'); if (!anchor) return;
    const b = document.createElement('button'); b.id = 'nw-mlv'; b.className = 'ghost'; b.textContent = L2('Meldungen: ', 'Notices: ') + (en() ? LV[set.lv][1] : LV[set.lv][0]);
    b.onclick = () => { set.lv = set.lv === 'normal' ? 'alle' : set.lv === 'alle' ? 'ruhig' : 'normal'; saveSet(); b.textContent = L2('Meldungen: ', 'Notices: ') + (en() ? LV[set.lv][1] : LV[set.lv][0]); };
    anchor.insertAdjacentElement('afterend', b);
  }
  function wrapMenu() {
    const u = window.ui; if (!u || typeof u.menu !== 'function') return false; if (u.menu._nw) return true;
    const om = u.menu, w = function () { const r = om.apply(this, arguments); try { menuHook(); } catch (e) { /* egal */ } return r; }; for (const k of ['_mom', '_dev']) if (om[k]) w[k] = om[k]; w._nw = 1; u.menu = w; return true;
  }
  { let n = 0; const iv = setInterval(() => { if (wrapMenu() || ++n > 60) clearInterval(iv); }, 300); }

  window.NEWS = {
    add, patch, open, toast, card, get list() { return (F() || []).slice(); }, get unread() { return unread(); }, keyOf,
    get level() { return set.lv; }, set level(v) { if (LV[v]) { set.lv = v; saveSet(); } }, get back() { return !!set.back; }, set back(v) { set.back = v ? 1 : 0; saveSet(); },
    allowed, get queue() { return q.length; }, _pump: pump, _reset() { lastShown = -1e9; q.length = 0; lastIn = 0; },
  };
})();
