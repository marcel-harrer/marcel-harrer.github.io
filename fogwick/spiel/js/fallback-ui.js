// Nebeltal '85 – Ersatz-Oberfläche von Agent STADT. Greift NUR dort, wo ui.js (Agent KUNST) etwas (noch) nicht hat:
// ui.dialog (Questfenster), ui.file (Akte), ui.taxes (Steuern + Bilanz), kleine Kopfzeile mit Kalender/Herz/Einwohner.
// Sobald KUNST die Funktionen liefert, bleibt diese Datei wirkungslos.
(() => {
'use strict';
if (!window.ui) window.ui = {};
const need = { dialog: !ui.dialog, file: !ui.file, taxes: !ui.taxes && !ui.tax, hud: !ui.dialog && !document.querySelector('[data-k-hud],#khud,#hud2') };
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
{
  const st = document.createElement('style'); st.textContent = `
#sfb-dlg{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 8px);width:min(96vw,640px);z-index:30;display:flex;gap:10px;align-items:flex-start;padding:10px 12px;background:linear-gradient(#f6ecd2,#e6d6ac);color:#2a1c10;border:3px solid #6b4a1c;box-shadow:0 0 0 2px #f1cf7a,0 6px 0 #0a0603,0 10px 24px #000a;border-radius:6px;font-size:15px;line-height:1.35}
#sfb-dlg .pf{flex:none;width:56px;height:56px;background:#cdb98a;border:2px solid #6b4a1c;image-rendering:pixelated;display:flex;align-items:center;justify-content:center;font-size:26px}
#sfb-dlg .pf canvas{width:52px;height:52px;image-rendering:pixelated}
#sfb-dlg .bx{flex:1;min-width:0}#sfb-dlg b.nm{display:block;color:#7a2e1c;margin-bottom:2px}#sfb-dlg .tx{min-height:3.9em;white-space:pre-wrap}
#sfb-dlg .q{font-size:12px;background:#fff6dc;border:1px solid #b89a5a;padding:2px 6px;margin-bottom:4px;display:inline-block}
#sfb-dlg .ch{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}#sfb-dlg .ch button{min-height:40px;background:linear-gradient(#fff6dc,#ecd9a6);color:#2a1c10;border:2px solid #6b4a1c;box-shadow:0 2px 0 #6b4a1c55;padding:4px 10px;font-size:14px}
#sfb-dlg .nx{position:absolute;right:10px;bottom:6px;font-size:12px;opacity:.7;animation:sfbb 1s infinite alternate}@keyframes sfbb{to{opacity:.25}}
#sfb-dlg.letter{background:linear-gradient(#fffdf2,#f3ecd6)}
#sfb-panel{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 70px);width:min(96vw,560px);max-height:min(72vh,430px);overflow:auto;z-index:20;padding:10px 12px;background:linear-gradient(#2e1e12f5,#1c120bf5);border:2px solid #c9973f;box-shadow:0 4px 0 #0a0603,0 8px 18px #0008;border-radius:4px;font-size:14px;touch-action:pan-y}
#sfb-panel h2{margin:0 0 4px;font-size:18px;color:#f1cf7a}#sfb-panel h3{margin:8px 0 2px;font-size:13px;color:#f1cf7a;font-weight:600}#sfb-panel p{margin:3px 0}
#sfb-panel .x{position:absolute;right:6px;top:6px;width:44px;min-height:40px;padding:0}#sfb-panel .hd{display:flex;gap:10px;align-items:center;padding-right:48px}
#sfb-panel .pf{flex:none;width:52px;height:52px;background:#0b1414;border:2px solid #6b4a1c}#sfb-panel .pf canvas{width:48px;height:48px;image-rendering:pixelated}
#sfb-panel .now{color:#9dffb0}#sfb-panel .warn{color:#ff9a8a}#sfb-panel .mut{opacity:.75;font-size:12px}#sfb-panel ul{margin:2px 0;padding-left:16px}#sfb-panel li{font-size:13px}
#sfb-panel .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}#sfb-panel .tr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;align-items:center;margin:6px 0}
#sfb-panel input[type=range]{width:100%;height:32px;accent-color:#e2b456}#sfb-panel .lr{display:flex;justify-content:space-between;font-size:13px;padding:1px 0}#sfb-panel .pos{color:#9dffb0}#sfb-panel .neg{color:#ff6a5a}
#sfb-panel.ar{width:min(97vw,720px);max-height:min(80vh,620px);font-size:17px;line-height:1.15;overflow:hidden}
.ar-sum{padding-right:50px}.ar-pane{min-height:150px}@media (max-width:560px) and (min-height:700px){.ar-pane{min-height:372px}}@media (max-width:560px) and (max-height:699px){#sfb-panel.ar{bottom:calc(env(safe-area-inset-bottom) + 60px)!important;max-height:calc(100vh - 66px)!important;padding:6px 8px;font-size:15px}#sfb-panel.ar h2{font-size:18px;margin:0}.ar-wait{margin:2px 0;padding:2px 48px 2px 6px;font-size:13px}.ar-sum{margin:1px 0!important}.ar-row{margin:3px 0;gap:4px}.ar-row button{min-height:34px;font-size:14px;padding:1px 4px}.ar-tabs{margin:3px 0}.ar-tabs button{min-height:30px;font-size:13px;padding:1px 4px}.ar-chips{gap:3px}.ar-chips button{min-height:30px;font-size:14px;padding:1px 7px}.ar-flt{font-size:13px}.ar-flt button{min-height:26px;font-size:13px}.ar-pane{min-height:252px}.ar-it{padding:1px 5px;margin:1px 0}.ar-it small{line-height:1}.ar-it b{font-size:15px}.ar-it small{font-size:12px}.ar-it button{min-height:28px;font-size:13px}.ar-it canvas{width:34px;height:34px}.ar-pg{margin-top:0}.ar-pg button{min-height:26px}}.ar-tabs{display:flex;flex-wrap:wrap;gap:3px;margin:6px 0 5px;border-bottom:2px solid #c9973f}.ar-tabs button{flex:1 1 auto;min-height:38px;padding:2px 6px;font-size:15px;border-radius:4px 4px 0 0;border-bottom:0;opacity:.75;white-space:nowrap}.ar-tabs button.on{opacity:1;background:#c9973f;color:#22150b}
.ar-flt{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center;font-size:15px;margin:2px 0}.ar-flt button{min-height:32px;padding:1px 8px;font-size:15px;border-radius:12px;background:linear-gradient(#e2b456,#a8742a);color:#2a1708;border:2px solid #f5d88a}
.ar-pg{display:flex;gap:12px;justify-content:center;align-items:center;margin-top:4px}.ar-pg button{min-width:48px;min-height:38px}.ar-chips button:not(.on):hover,.ar-chips button:not(.on):focus{background:#24170dcc;color:inherit}
#sfb-panel.ar h2{font-size:22px;padding-right:50px}#sfb-panel.ar h3{font-size:15px;margin:7px 0 3px;opacity:.9}
.ar-chips{display:flex;flex-wrap:wrap;gap:5px}.ar-chips button{min-height:38px;padding:2px 9px;font-size:16px;border-radius:14px;background:#24170dcc;border:2px solid #6b4a1c;box-shadow:none;display:flex;gap:6px;align-items:center}
.ar-chips button b{color:#f1cf7a;font-weight:400}.ar-chips button i{font-style:normal;opacity:.7;font-size:14px}.ar-chips button.on{background:linear-gradient(#e2b456,#a8742a);color:#2a1708;border-color:#f5d88a}.ar-chips button.on b{color:#2a1708}
.ar-chips button.warn b{color:#ff9a8a}.ar-sel{margin:9px 0 4px;padding:6px 8px;background:#0b0705aa;border:1px solid #6b4a1c;color:#fff3d6}
.ar-wait{margin:6px 0;padding:6px 50px 6px 8px;background:#3a2a0acc;border:1px solid #ffd27a;color:#ffe9b0}
.ar-row{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.ar-row button small{display:block;font-size:11px;line-height:1.05;white-space:nowrap;opacity:.8}.ar-row button{min-height:44px;font-size:17px}
.ar-list summary{cursor:pointer;padding:8px 2px;color:#f1cf7a;min-height:40px}.ar-it{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:2px 8px;align-items:center;padding:6px;margin:4px 0;background:linear-gradient(#fbf3dc,#eadbb2);color:#2a1c10;border:2px solid #8a6a34;border-radius:3px}
.ar-it canvas{width:44px;height:44px;image-rendering:pixelated;background:#cdb98a;border:1px solid #6b4a1c}.ar-it b{font-weight:400;color:#7a2e1c;font-size:18px}.ar-it small{display:block;font-size:14px;line-height:1.1}.ar-it .bt{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}
.ar-it button{min-height:38px;padding:2px 8px;font-size:15px;color:#2a1c10;background:linear-gradient(#fff6dc,#ecd9a6);border:2px solid #6b4a1c}.ar-it .tag{font-size:13px;padding:0 5px;border:1px solid #6b4a1c;border-radius:8px;margin-left:4px}.ar-it .tag.ok{background:#9dd8a0}.ar-it .tag.no{background:#f0c070}
@media (max-height:480px){#sfb-panel.ar{top:calc(env(safe-area-inset-top) + 6px);bottom:calc(env(safe-area-inset-bottom) + 6px);max-height:none;z-index:26}}
@media (max-width:560px){#sfb-panel.ar{max-height:calc(100vh - 140px)}.ar-row button{flex:1 1 40%;font-size:16px;padding:2px 6px}.ar-it{grid-template-columns:auto minmax(0,1fr);padding:4px 6px;margin:3px 0}.ar-it .bt{grid-column:1/3;justify-content:flex-start}.ar-it button{min-height:34px}}
@media (max-height:480px){.ar-row{margin:3px 0}.ar-row button{min-height:38px;font-size:16px}.ar-tabs{margin:3px 0}.ar-tabs button{min-height:32px}.ar-chips button{min-height:34px}.ar-it{padding:3px 6px;margin:2px 0}.ar-it small{font-size:13px}#sfb-panel.ar h2{font-size:19px;margin:0}}
#zoom{display:none!important}
#sfb-hud{position:fixed;left:calc(env(safe-area-inset-left) + 8px);top:calc(env(safe-area-inset-top) + 88px);display:flex;gap:6px;flex-wrap:wrap;max-width:70vw;pointer-events:none;font-size:12px}
#sfb-hud span{background:#0b1414cc;border:1px solid #6b4a1c;padding:2px 7px;white-space:nowrap}
@media (max-height:420px){#sfb-panel{bottom:calc(env(safe-area-inset-bottom) + 62px);max-height:calc(100vh - 124px)}}
`; document.head.appendChild(st);
}
function portrait(look, ghost) {
  try { if (ghost && window.CHARS) return CHARS.icon('ghost'); if (look && window.PEOPLEART && PEOPLEART.portrait) return PEOPLEART.portrait(look); } catch (e) { /* Ersatz unten */ }
  return null;
}
// ---------- Questfenster (Schreibmaschinen-Text, antippen = weiter) ----------
if (need.dialog) {
  let el = null, tm = 0;
  ui.dialog = d => {
    if (el) el.remove(); clearInterval(tm);
    el = document.createElement('div'); el.id = 'sfb-dlg'; if (d.letter) el.className = 'letter'; document.body.classList.add('dlg-open');
    el.innerHTML = '<div class="pf"></div><div class="bx">' + (d.quest ? '<span class="q">◆ ' + esc(d.quest.title) + '</span>' : d.letter ? '<span class="q">✉ ' + esc(t('s_ui_letter')) + '</span>' : '') + '<b class="nm">' + esc(d.who || '') + '</b><div class="tx"></div><div class="ch"></div></div><span class="nx"></span>';
    const pc = (d.spurBild && window.SPURBILD && SPURBILD.copy(d.spurBild)) || portrait(d.portraitLook, d.ghost);   // SPURBILD
    if (pc) el.querySelector('.pf').appendChild(pc); else el.querySelector('.pf').textContent = d.letter ? '✉' : '☺';
    document.body.appendChild(el);
    const tx = el.querySelector('.tx'), ch = el.querySelector('.ch'), nx = el.querySelector('.nx'), lines = d.lines || [''];
    let i = 0, n = 0, full = false, shown = 0;
    const close = () => { clearInterval(tm); if (el) { el.remove(); el = null; } document.body.classList.remove('dlg-open'); };
    const showLine = () => {
      n = 0; full = false; ch.innerHTML = ''; nx.textContent = ''; clearInterval(tm);
      tm = setInterval(() => { n += 2; tx.textContent = lines[i].slice(0, n); if (n >= lines[i].length) done(); }, 22);
    };
    const done = () => {
      clearInterval(tm); full = true; tx.textContent = lines[i];
      if (i < lines.length - 1) { nx.textContent = t('s_ui_next'); return; }
      if (d.quest && d.quest.goal) { const g = document.createElement('p'); g.style.cssText = 'margin:4px 0 0;font-size:13px;color:#7a2e1c'; g.textContent = '➜ ' + d.quest.goal; tx.appendChild(g); }
      const cs = d.choices && d.choices.length ? d.choices : [{ label: t(lines.length > 1 || d.quest ? 's_ui_ok' : 's_ui_close'), fn: () => d.onClose && d.onClose() }];
      for (const c of cs) { const b = document.createElement('button'); b.textContent = c.label; b.dataset.id = c.id || ''; b.onclick = e => { e.stopPropagation(); if (performance.now() - shown < 450) return; close(); c.fn ? c.fn() : d.onClose && d.onClose(); }; ch.appendChild(b); }
      shown = performance.now();   // kurz sperren, damit ein Tipper zum Vorspulen keine Auswahl trifft
    };
    el.onclick = () => { if (!full) return done(); if (i < lines.length - 1) { i++; showLine(); } };
    showLine();
  };
}
// ---------- Tafel (Akte, Steuern) ----------
let panel = null, panelT = 0, panelFn = null;
function openPanel(html, refresh) {
  closePanel(); try { ui.close && ui.close(); } catch (e) { /* egal */ } try { ui.endPlacing && ui.endPlacing(); } catch (e) { /* egal */ }
  try { G.hold && G.hold(true); } catch (e) { /* egal */ } panel = document.createElement('div'); panel.id = 'sfb-panel'; panel.innerHTML = '<button class="x" aria-label="' + esc(t('close')) + '">✕</button><div class="in"></div>'; document.body.appendChild(panel);
  panel.querySelector('.x').onclick = closePanel; panelFn = refresh; panel.querySelector('.in').innerHTML = html; if (refresh) panelT = setInterval(() => panel && refresh(panel.querySelector('.in')), 600);
  return panel.querySelector('.in');
}
function closePanel() { clearInterval(panelT); if (panel) { panel.remove(); panel = null; try { G.hold && G.hold(false); } catch (e) { /* egal */ } } }
ui.closeArrivals = closePanel;
const oldClose = ui.close; ui.close = function () { if (!panel || !panel._keep) closePanel(); return oldClose && oldClose.apply(ui, arguments); };
if (need.file) {
  ui.file = d0 => {
    const id = d0.id;
    const draw = box => {
      const d = G.person(id); if (!d) return closePanel();
      const li = a => a.length ? '<ul>' + a.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '<p class="mut">–</p>';
      const html = '<div class="hd"><div class="pf"></div><div><h2>' + esc(d.name) + ' <small class="mut">' + d.age + '</small></h2><p class="mut">' + esc(d.archName) + ' · ' + esc(d.job) + ' · ' + esc(d.home) + (d.group ? ' · ' + esc(d.group) : '') + '</p></div></div>' +
        '<p><b>' + esc(t('s_ui_now')) + '</b> <span class="now">' + esc(d.doing) + '</span></p>' +
        '<div class="row" style="margin:4px 0 6px"></div>' +
        '<p>' + '♥'.repeat(d.hearts) + '♡'.repeat(5 - d.hearts) + ' ' + esc(d.heartsName) + ' · ' + esc(d.moodText) + ' (' + d.mood + ' %) · ' + esc(d.formText) + '</p>' +
        (d.pressure ? '<p class="warn">☁ ' + esc(d.pressureText) + '</p>' : '') +
        '<p class="mut">' + esc(d.zielText) + ' · ' + esc(t('s_ui_konto')) + ' ' + d.konto + '\u00a0G' + (d.leistung ? ' · ' + esc(t('s_ui_perf')) + ' ' + d.leistung + ' %' : '') + ' · ' + esc(t('s_ui_stress')) + ' ' + d.stress + ' / ' + esc(t('s_ui_puffer')) + ' ' + d.puffer + ' %' + (d.lieblingsort ? ' · ' + esc(t('s_ui_fav')) + ': ' + esc(d.lieblingsort) : '') + '</p>' +
        (d.wish ? '<p>✦ ' + esc(d.wish) + '</p>' : '') +
        '<p class="mut">' + d.traits.map(x => x.known ? esc(x.name) : '?').join(', ') + ' · ' + d.interests.map(x => esc(x.name)).join(', ') + '</p>' +
        '<h3>' + esc(t('s_ui_friends')) + '</h3><p>' + (d.friends.map(f => esc(f.first) + (f.crush ? ' ♥' : '')).join(', ') || '–') + (d.foes.length ? ' · <span class="warn">' + esc(t('s_ui_foes')) + ': ' + d.foes.map(f => esc(f.first)).join(', ') + '</span>' : '') + '</p>' +
        '<h3>' + esc(t('s_ui_mem')) + '</h3>' + li(d.memories);
      const sig = html + d.actions.map(x => x.label).join('|'); if (box._sig === sig) return; box._sig = sig; box.innerHTML = html;
      const pc = portrait(d.look); if (pc) { box.querySelector('.pf').appendChild(pc); }
      const row = box.querySelector('.row'); for (const a of d.actions) { const b = document.createElement('button'); b.textContent = a.label; b.className = a.id === 'follow' ? 'pri' : 'ghost'; b.dataset.a = a.id; b.onclick = () => { a.fn(); if (a.id === 'follow' && G.following) closePanel(); else draw(box); }; row.appendChild(b); }
    };
    draw(openPanel('', box => { if (!box.querySelector('button:active')) draw(box); }));
  };
}
if (need.taxes) {
  ui.taxes = () => {
    const led = o => { const ks = Object.keys(o).filter(k => Math.round(o[k])); let s = 0; return ks.map(k => { s += o[k]; return '<div class="lr"><span>' + esc(t(k)) + '</span><b class="' + (o[k] < 0 ? 'neg' : 'pos') + '">' + (o[k] > 0 ? '+' : '') + Math.round(o[k]) + '</b></div>'; }).join('') + '<div class="lr"><span>' + esc(t('s_ui_sum')) + '</span><b>' + Math.round(s) + '\u00a0G</b></div>'; };
    const body = () => '<h3>' + esc(t('s_ui_month')) + '</h3>' + led(G.ledgerMonth) + '<h3>' + esc(t('s_ui_hist')) + '</h3>' + (G.ledgerHistory.length ? G.ledgerHistory.slice(-6).reverse().map(r => '<div class="lr"><span>' + esc(r.name) + ' · ' + r.pop + ' ☺ · ♥ ' + r.herz + ' %</span><b class="' + (r.sum < 0 ? 'neg' : 'pos') + '">' + (r.sum > 0 ? '+' : '') + r.sum + '\u00a0G</b></div>').join('') : '<p class="mut">' + esc(t('s_ui_none')) + '</p>');
    const box = openPanel('<h2>' + esc(t('s_ui_taxes')) + '</h2><p class="mut">' + esc(t('s_ui_taxHint')) + '</p>' +
      '<div class="tr"><label for="sfb-tg">' + esc(t('s_ui_grund')) + '</label><b id="sfb-tgv"></b><input id="sfb-tg" type="range" min="0" max="30" step="1" style="grid-column:1/3"></div>' +
      '<div class="tr"><label for="sfb-tw">' + esc(t('s_ui_gewerbe')) + '</label><b id="sfb-twv"></b><input id="sfb-tw" type="range" min="0" max="30" step="1" style="grid-column:1/3"></div><div id="sfb-led"></div>', () => { const l = $('sfb-led'); if (l) l.innerHTML = body(); });
    const bind = (id, k) => { const i = $(id), v = $(id + 'v'); i.value = G.tax[k]; v.textContent = G.tax[k] + ' %'; i.oninput = () => { v.textContent = G.setTax(k, i.value) + ' %'; }; };
    bind('sfb-tg', 'grund'); bind('sfb-tw', 'gewerbe'); $('sfb-led').innerHTML = body();
  };
}
// Gebäude-Tafel (Bewohner, Stellen, Pacht/Stadtbetrieb, Lager, Wirkung) – nur solange ui.js die neue Tafel nicht hat
if (need.dialog || !ui.binfo || ui.binfoOld) {
  ui.binfo = b => {
    const draw = box => {
      const o = G.buildingInfo(b); if (!o || !G.S.b.includes(b)) return closePanel();
      const names = a => a.map(x => esc(x.name)).join(', ');
      const html = '<div class="hd"><img src="' + (G.thumb ? G.thumb(b.t).toDataURL() : '') + '" alt="" style="max-width:64px;max-height:52px;image-rendering:pixelated"><div><h2>' + esc(o.name) + '</h2><p class="mut">' + esc(o.desc) + '</p></div></div>' +
        o.lines.map((l, i) => '<p' + (i === 0 && (o.closed || o.betrieb === 'leer' || o.eingeschraenkt) ? ' class="warn"' : '') + '>' + esc(l) + '</p>').join('') +
        (o.residents.length ? '<p class="mut">☗ ' + names(o.residents) + '</p>' : '') + (o.staff.length ? '<p class="mut">⚒ ' + names(o.staff) + '</p>' : '') + '<div class="row"></div>';
      const sig = html + o.actions.map(x => x.label).join('|'); if (box._sig === sig) return; box._sig = sig; box.innerHTML = html;
      const row = box.querySelector('.row');
      for (const a of o.actions) { const bt = document.createElement('button'); bt.textContent = a.label; bt.className = a.id === 'reno' || a.id === 'stadt' ? 'pri' : 'ghost'; bt.dataset.a = a.id; bt.onclick = () => { a.fn(); box._sig = ''; draw(box); }; row.appendChild(bt); }
      if (!G.BDEF[b.t].fixed) { const bt = document.createElement('button'); bt.textContent = t('sell'); bt.className = 'ghost'; bt.dataset.a = 'sell'; bt.onclick = () => { G.demolish(b); closePanel(); }; row.appendChild(bt); }
    };
    draw(openPanel('', draw));
  };
}
// ---------- Ankunfts-Übersicht (Bushaltestelle): Gruppen mit Prozent, Filter kombinierbar, ganze Gruppen annehmen/ablehnen ----------
{
  const flt = {}; let openList = false, sure = 0;
  ui.arrivals = ui.queue = () => {
    for (const k in flt) delete flt[k]; tab = 'arch'; pg = 0; sure = 0; arT = performance.now(); try { spd0 = G.paused ? 0 : (G.S.speed || 1); } catch (e) { spd0 = 0; } const box = openPanel('', draw); panel.classList.add('ar'); panel._sig = ''; draw(box);   // 28-BUS: Tempo beim Öffnen merken (spd0)
  };
  let tab = 'arch', pg = 0, arT = 0, spd0 = 0;
  // 28-BUS: wartet nach dem Annehmen/Ablehnen niemand mehr, schließt die Tafel ganz und die Zeit läuft im alten Tempo weiter (kein Fenster zum Wegklicken)
  const fertig = () => { let n = 1; try { n = G.arrivalsOpen; } catch (e) { /* egal */ } if (n > 0 || !panel || !panel.classList.contains('ar')) return false;
    let w = 0; try { w = Math.max(0, G.arrivalsWaiting - zzListe().reduce((k, z) => k + z.n, 0)); } catch (e) { /* egal */ }
    closePanel(); try { if (spd0 && !G.paused && (G.S.speed || 1) < spd0 && !(window.REGIE && REGIE.busy)) G.setSpeed(spd0); } catch (e) { /* egal */ }
    if (w) { try { ui.toast && ui.toast('⌂ ' + t('s_ar_wait', { n: w })); } catch (e) { /* egal */ } }   // Hinweis „brauchen Wohnraum“ bleibt sichtbar, bremst aber nicht
    try { ui.update && ui.update(); } catch (e) { /* egal */ } return true; }; const early = ev => ev && ev.isTrusted && performance.now() - arT < 450;   // der Tap, der die Tafel öffnet, löst darin nichts aus
  const TABS = ['arch', 'life', 'interest', 'wish', 'risk', 'list'];
  function draw(box) {
    const ZB = zzListe().filter(z => z && String(z.name || '').trim() && String(z.text || '').trim()), zn = ZB.reduce((n, z) => n + z.n, 0);   // 28-BAUPLATZ: nie leere Zeilen   // ZUZUGBAU: wartende Haushalte, die selbst bauen wollen
    const A = G.arrivalStats(flt), sig = JSON.stringify([A.people, A.groups, A.waiting, A.beds, A.sel, flt, tab, pg, sure, LANG, innerWidth > innerHeight, ZB.map(z => z.qid + z.k)]); if (panel._sig === sig) return; panel._sig = sig;
    const nP = n => t(n === 1 ? 's_ar_p1' : 's_ar_pN', { n }), nG = n => t(n === 1 ? 's_ar_g1' : 's_ar_gN', { n });
    const chip = (key, c) => '<button data-k="' + key + '" data-v="' + esc(c.id) + '" class="' + (flt[key] === c.id ? 'on' : '') + (key === 'risk' && c.id === 'unruhig' ? ' warn' : '') + '">' + esc(c.name) + ' <b>' + c.pct + ' %</b><i>' + c.n + '</i></button>';
    const chips = (key, arr, max) => arr.filter(c => c.n > 0).slice(0, max || 8).map(c => chip(key, c)).join('');
    let h = '<h2>' + esc(t('s_ar_title')) + '</h2>';
    if (A.waiting - zn > 0) h += '<div class="ar-wait">⌂ ' + esc(t('s_ar_wait', { n: A.waiting - zn })) + '</div>';   // ZUZUGBAU: Bauherren zählen nicht als „brauchen Wohnraum“
    if (ZB.length) h += ZB.slice(0, 2).map(z => '<div class="ar-bau' + (z.post ? ' tap' : '') + '" data-post="' + (z.post || 0) + '"><img class="bp" alt="" src="' + bpIcon() + '"><span><b>' + esc(z.name) + (z.n > 1 ? ' (' + z.n + ')' : '') + '</b> ' + esc(z.text) + '</span></div>').join('') + (ZB.length > 2 ? '<div class="ar-baum">' + esc((LANG === 'en' ? '+{n} more want to build – see the signs on the map' : '+{n} weitere wollen bauen – Schilder auf der Karte').replace('{n}', ZB.length - 2)) + '</div>' : '')   /* 28-BAUPLATZ: kein leerer Kasten */;   // ZUZUGBAU
    if (!A.waiting) { let ph = ''; try { ph = G.policyHint; } catch (e) { /* egal */ } if (ph) h += '<div class="ar-wait">⌂ ' + esc(ph) + '</div>'; }
    { let zb = null; try { zb = G.zuzugBremse; } catch (e) { /* egal */ } if (zb) h += '<div class="ar-wait ar-zb">' + esc(zb.text) + '</div>'; }   // 31-RANG: Hinweis, wenn die Rang-Bremse greift (keine Unterbrechung)
    if (!A.groups) h += '<p class="mut">' + esc(ZB.length ? (LANG === 'en' ? 'Nobody else is waiting. More renown brings more people.' : 'Sonst wartet niemand. Mit mehr Ansehen kommen mehr Leute.') : t('s_ar_none')) + '</p>';   // ZUZUGBAU: kein Widerspruch zur Bauherren-Zeile
    else {
      const nf = Object.keys(flt).length, land = innerWidth > innerHeight, PER = tab === 'list' ? 999 : land || innerHeight < 700 ? 2 : 3, pages = Math.max(1, Math.ceil(A.list.length / PER)); if (pg >= pages) pg = pages - 1;
      const names = { arch: 's_arch_', scene: 's_arch_', life: 's_life_', interest: 's_i_', wish: 's_qwk_', risk: 's_risk_' };
      h += '<p class="ar-sum">' + esc(t('s_ar_sum2', { p: nP(A.people), g: nG(A.groups), b: t(A.beds === 1 ? 's_ar_b1' : 's_ar_bN', { n: A.beds }) })) + (A.savings ? ' · <span>' + (A.savings.min === A.savings.max ? A.savings.min : A.savings.min + '–' + A.savings.max) + '\u00a0G</span>' : '') + '</p>' +
        '<div class="ar-row"><button class="pri" data-do="fit"' + (A.sel.fit ? '' : ' disabled') + '>' + esc(t('s_ar_takeFit', { n: A.sel.fit })) + '</button><button data-do="take"' + (A.sel.people ? '' : ' disabled') + '>' + esc(t('s_ar_take', { n: A.sel.people })) + (A.sel.people > A.sel.fit ? '<small>' + esc(t(A.sel.fit ? 's_ar_takeW' : 's_ar_takeW0', { a: A.sel.fit, w: A.sel.people - A.sel.fit })) + '</small>' : '') /* 35-KAP: sagen, wer sofort einzieht und wer wartet */ + '</button><button class="ghost" data-do="no"' + (A.sel.people ? '' : ' disabled') + '>' + esc(t(sure ? 's_ar_no2' : 's_ar_no')) + '</button></div>' +
        (nf ? '<div class="ar-flt"><span>' + esc(t('s_ar_filter')) + '</span>' + Object.keys(flt).map(k => '<button data-k="' + k + '" data-v="' + esc(flt[k]) + '" class="on">' + esc(t(names[k] + flt[k])) + ' ✕</button>').join('') + '<span class="mut">' + esc(t('s_ar_sel2', { p: nP(A.sel.people), f: A.sel.fit })) + '</span></div>' : '') +
        '<div class="ar-tabs">' + TABS.map(k => '<button data-tab="' + k + '" class="' + (k === tab ? 'on' : '') + '">' + esc(k === 'list' ? t('s_ar_tabList') + ' (' + A.sel.groups + ')' : t('s_ar_' + k)) + '</button>').join('') + '</div>' +
        '<div class="ar-pane">' + (tab === 'list' ? '<div id="sfb-arl"></div>' + (pages > 1 ? '<div class="ar-pg"><button data-pg="-1">‹</button><span>' + esc(t('s_ar_page', { a: pg + 1, b: pages })) + '</span><button data-pg="1">›</button></div>' : '')
          : '<div class="ar-chips">' + (tab === 'life' ? chips('life', A.cats.life, 5) + chips('scene', A.cats.scene, 4) : chips(tab, A.cats[tab], land ? 8 : 9)) + '</div>') + '</div>';
      box._pages = pages; box._per = PER;
    }
    const keepS = (box.querySelector('.ar-pane') || {}).scrollTop || 0;   // Scroll-Position bleibt beim Neuzeichnen
    box.innerHTML = h;
    for (const b of box.querySelectorAll('.ar-chips button, .ar-flt button')) b.onclick = ev => { if (early(ev)) return; const k = b.dataset.k, v = b.dataset.v; if (flt[k] === v) delete flt[k]; else flt[k] = v; sure = 0; pg = 0; draw(box); };
    for (const b of box.querySelectorAll('.ar-bau.tap')) b.onclick = ev => { if (early(ev)) return; const id = +b.dataset.post; closePanel(); setTimeout(() => { try { STORY.readPost(id); } catch (e) { /* egal */ } }, 60); };   // ZUZUGBAU: Antrag öffnen
    for (const b of box.querySelectorAll('[data-tab]')) b.onclick = ev => { if (early(ev)) return; tab = b.dataset.tab; pg = 0; sure = 0; draw(box); };
    for (const b of box.querySelectorAll('[data-pg]')) b.onclick = () => { pg = (pg + +b.dataset.pg + box._pages) % box._pages; draw(box); };
    const act = { take: () => G.acceptGroup(flt, false), fit: () => G.acceptGroup(flt, true), no: () => { if (!sure) { sure = 1; return; } sure = 0; G.rejectGroup(flt); } };
    for (const b of box.querySelectorAll('[data-do]')) b.onclick = ev => { if (early(ev)) return; const d = b.dataset.do; if (d !== 'no') sure = 0; act[d](); if (fertig()) return; panel._sig = ''; draw(box); ui.update && ui.update(); };   // 28-BUS
    if (tab === 'list' && $('sfb-arl')) list($('sfb-arl'), A, box);
    { const pn = box.querySelector('.ar-pane'); if (pn && keepS) pn.scrollTop = keepS; }
  }
  // ZUZUGBAU: Liste + kleines gezeichnetes Bauplan-Symbol (blaues Papier, weißer Hausriss, eingerollter Rand)
  function zzListe() { try { return window.BAUANTRAG && BAUANTRAG.zuzugListe ? BAUANTRAG.zuzugListe() : []; } catch (e) { return []; } }
  let bpUrl = '';
  function bpIcon() { if (bpUrl) return bpUrl; const c = document.createElement('canvas'); c.width = 16; c.height = 14; const x = c.getContext('2d'), r = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    r('#1b3566', 2, 1, 13, 12); r('#2f62b4', 3, 2, 11, 10); r('#3a6fc0', 3, 2, 11, 1);   // Blatt mit dunklem Rand
    for (let i = 5; i < 14; i += 3) r('#4d80cc', i, 2, 1, 10); for (let j = 4; j < 12; j += 3) r('#4d80cc', 3, j, 11, 1);   // Raster
    r('#1b3566', 0, 1, 3, 12); r('#8cb4e8', 1, 2, 1, 10); r('#5b8ed6', 2, 2, 1, 10); r('#d6e6fa', 1, 3, 1, 2);   // eingerollter linker Rand
    const wl = '#eaf2fc'; r(wl, 6, 7, 1, 4); r(wl, 11, 7, 1, 4); r(wl, 6, 10, 6, 1); r(wl, 8, 8, 2, 3);   // Wände + Tür
    r(wl, 8, 4, 2, 1); r(wl, 7, 5, 1, 1); r(wl, 10, 5, 1, 1); r(wl, 6, 6, 1, 1); r(wl, 11, 6, 1, 1); r(wl, 5, 7, 1, 1); r(wl, 12, 7, 1, 1);   // Dach
    r('#f2c14e', 13, 11, 1, 1);   // Maßstab-Punkt
    bpUrl = c.toDataURL(); return bpUrl; }
  { const st = document.createElement('style'); st.textContent = '.ar-bau{display:flex;align-items:center;gap:8px;margin:6px 0;padding:5px 8px;background:#fff0c0;border:2px solid #d9951e;border-radius:8px;color:#4a2a12;font-size:14px;line-height:1.2}.ar-bau.tap{cursor:pointer}.ar-bau.mehr{justify-content:center;padding:2px 8px}.ar-bau .bp{width:32px;height:28px;flex:0 0 auto;image-rendering:pixelated}.ar-bau b{font-weight:700}'; document.head.appendChild(st); }
  // einzelne Steckbriefe: eigener Reiter, alle untereinander – nur diese Liste scrollt (r29)
  function list(el, A, box) {
    el.innerHTML = '';
    for (const q of A.list.slice(pg * box._per, pg * box._per + box._per)) {
      const it = document.createElement('div'); it.className = 'ar-it'; it.dataset.q = q.id;
      it.innerHTML = '<span class="pf"></span><span><b>' + esc(q.name) + (q.n > 1 ? ' (' + q.n + ')' : '') + '</b><span class="tag ' + (q.fits ? 'ok' : 'no') + '">' + esc(t(q.fits ? 's_ar_fit' : 's_ar_nofit')) + '</span><small>' + esc(q.who) + '</small><small>' + esc(q.wish) + ' · ' + q.savings + '\u00a0G' + (q.risk ? ' · ' + esc(t('s_risk_unruhig')) : '') + '</small></span><span class="bt"><button data-o="one">' + esc(t('s_ar_one')) + '</button><button data-o="file">' + esc(t('s_ar_file')) + '</button><button data-o="x">' + esc(t('s_ar_x')) + '</button></span>';
      const pc = portrait(q.look); if (pc) it.querySelector('.pf').appendChild(pc);
      it.querySelector('[data-o="one"]').onclick = () => { G.acceptQueue(q.id); if (fertig()) return; panel._sig = ''; draw(box); };   // 28-BUS: nach dem letzten Annehmen zu
      it.querySelector('[data-o="x"]').onclick = () => { G.rejectImmigrant(q.id, true); panel._sig = ''; draw(box); };
      it.querySelector('[data-o="file"]').onclick = () => { closePanel(); ui.file({ id: q.pid }); };
      el.appendChild(it);
    }
  }
}
if (need.hud) {
  const h = document.createElement('div'); h.id = 'sfb-hud'; document.body.appendChild(h);
  setInterval(() => { if (!G.S) return; const c = G.calendar(), q = window.STORY && STORY.current; h.innerHTML = '<span>' + esc(c.short) + ' · ' + c.clock + ' · ' + esc(c.seasonName) + '</span><span>☺ ' + G.pop + '</span><span>♥ ' + G.herz + ' %</span><span>' + esc(G.stageName) + '</span>' + (G.queue.length ? '<span>🚌 ' + G.queue.length + '</span>' : '') + (q ? '<span>◆ ' + esc(q.title) + ' ' + q.cur + '/' + q.max + '</span>' : ''); const g = $('goal'); if (g) g.hidden = true; const dy = $('day'); if (dy) dy.textContent = c.clock; }, 500);
}
if (!G.started) G.start();
})();

// Ankunfts-Tafel: nie über Kopfleiste, Ziel-Zettel oder Post-Symbol (hoch: darunter beginnen; quer: rechts daneben)
// r32: nur bei neuer Tafel, Größen-/Drehwechsel oder geänderter Kopfleiste – nie im Sekundentakt; Scroll-Position und am PC gezogene Lage bleiben
(() => { let last = '', lastP = null;
  const R = id => { const n = document.getElementById(id); if (!n || n.hidden) return null; const r = n.getBoundingClientRect(); return r.height ? r : null; };
  const sig = () => { const k = r => r ? (r.left | 0) + ',' + (r.top | 0) + ',' + (r.right | 0) + ',' + (r.bottom | 0) : '-'; return innerWidth + 'x' + innerHeight + '|' + k(R('top')) + '|' + k(R('goal')) + '|' + k(R('khud')) + '|' + k(R('dock')); };
  const fit = () => { const p = document.getElementById('sfb-panel'); if (!p || !p.classList.contains('ar')) return; if (p.dataset.moved) return;   // am PC gezogen: Lage gehört dem Spieler
    const keep = []; for (const n of [p, ...p.querySelectorAll('*')]) if (n.scrollTop) keep.push([n, n.scrollTop]);   // Listen nicht nach oben springen lassen
    for (const k of ['top', 'left', 'width', 'max-height', 'transform', 'bottom']) p.style.removeProperty(k);
    const tp = R('top'), gl = R('goal'), kh = R('khud');
    const yTop = Math.max(tp ? tp.bottom : 0, 0) + 6, yLeft = Math.max(gl ? gl.bottom : 0, kh ? kh.bottom : 0) + 6, r = p.getBoundingClientRect();
    if (innerWidth > innerHeight) { const xl = Math.max(gl ? gl.right : 0, kh ? kh.right : 0) + 8; if (r.top < yTop || r.left < xl) { p.style.top = yTop + 'px'; p.style.bottom = 'auto'; p.style.left = xl + 'px'; p.style.width = (innerWidth - xl - 8) + 'px'; p.style.transform = 'none'; p.style.maxHeight = (innerHeight - yTop - 6) + 'px'; } }
    else { const dk = R('dock'), yBot = (dk ? dk.top : innerHeight - 70) - 6, I = (k, v) => p.style.setProperty(k, v, 'important'); I('top', 'auto'); I('bottom', (innerHeight - yBot) + 'px'); I('max-height', Math.max(200, yBot - yLeft) + 'px'); }
    for (const [n, v] of keep) if (n.isConnected) n.scrollTop = v; };
  const run = force => { const p = document.getElementById('sfb-panel'); if (!p) { lastP = null; return; } const s = sig(); if (!force && p === lastP && s === last) return; last = s; lastP = p; fit(); };
  new MutationObserver(() => run(false)).observe(document.body, { childList: true });   // neue Tafel
  setInterval(() => run(false), 1000);   // billig: nur wenn sich Fenster/Kopfleiste wirklich geändert hat
  addEventListener('resize', () => setTimeout(() => run(true), 50)); addEventListener('orientationchange', () => setTimeout(() => run(true), 250)); })();

{ const st = document.createElement('style'); st.textContent = '@media (max-height:480px){#sfb-panel.ar .ar-pane{min-height:0}}'; document.head.appendChild(st); }

// r29: Ankunfts-Tafel = Spalte: Kopf fest, nur die Liste scrollt (iOS-Finger), nie über Kopf- oder Knopfleiste
{ const st = document.createElement('style'); st.textContent = '#sfb-panel.ar{display:flex!important;flex-direction:column;overflow:hidden!important}#sfb-panel.ar>.in{display:flex;flex-direction:column;min-height:0;flex:1 1 auto}' +
  '#sfb-panel.ar>.in>*{flex-shrink:0}#sfb-panel.ar .ar-bau:empty,#sfb-panel.ar .ar-it:empty,#sfb-panel.ar .ar-wait:empty{display:none!important}#sfb-panel.ar .ar-baum{margin:-2px 0 4px 34px;font-size:13px;color:#7a4a10;opacity:.9}' /* 28-BAUPLATZ */ + '#sfb-panel.ar .ar-pane{flex:1 1 auto;min-height:0!important;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;overscroll-behavior:contain}#sfb-panel.ar .ar-pane:has(#sfb-arl){min-height:120px!important}#sfb-panel .ar-sum span{white-space:nowrap}' +
  '@media (max-width:560px){#sfb-panel.ar .ar-row{flex-wrap:nowrap;gap:4px;margin:4px 0}#sfb-panel.ar .ar-row button{flex:1 1 0;min-width:0;min-height:36px;font-size:13px;line-height:1.1;padding:2px 4px}#sfb-panel.ar .ar-tabs button{min-height:30px;font-size:13px;padding:1px 4px}#sfb-panel.ar .ar-tabs{margin:3px 0}#sfb-panel.ar h2{font-size:19px;margin:0}#sfb-panel.ar .ar-sum{margin:2px 0;font-size:14px}}' +
  '#sheet>.body,#sheet>.scroll,#sheet.kfit .body,#kfb,#sheet .cards,#kgeldb{-webkit-overflow-scrolling:touch;overscroll-behavior:contain}#sheet.kfit .body{overflow-y:auto!important;touch-action:pan-y}'; document.head.appendChild(st); }
// 28-TOAST: Meldungen nie über Knöpfen – #toasts wird in die freie Fläche zwischen linker/rechter Knopfspalte gelegt (unter Kopfzeile/Ziel/Post), Text bricht um
(() => {
  const box = () => document.getElementById('toasts'), PROPS = ['top', 'left', 'right', 'width', 'transform', 'max-height', 'align-items'];
  const SEL = 'button,[role=button],a[href],input,select,#top,#goal,#khud,#dock,#kpins,#hband';
  const fixedUI = el => { let e = el; while (e.offsetParent) e = e.offsetParent; if (e === document.body || e === document.documentElement) return false; const cs = getComputedStyle(e); return cs.position === 'fixed' || cs.position === 'sticky'; };
  const rects = () => { const W = innerWidth, H = innerHeight, o = []; for (const el of document.querySelectorAll(SEL)) { if (el.closest('#toasts,#banner,#sheet,#sfb-panel,#kdlg')) continue; const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.bottom <= 0 || r.top >= H || r.right <= 0 || r.left >= W) continue; if (r.width > W * 0.9 && r.height > H * 0.3) continue; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue; if (!fixedUI(el) && cs.position !== 'fixed') continue; o.push(r); } return o; };
  const clear = b => { for (const p of PROPS) b.style.removeProperty(p); };
  let busyT = 0;
  function place() {
    const b = box(); if (!b) return; if (!b.children.length || document.body.classList.contains('ksheet') || document.getElementById('sfb-panel')) { clear(b); return; }
    const W = innerWidth, H = innerHeight, R0 = rects(), sir = 8;
    let T = 0; for (const id of ['top', 'goal', 'khud']) { const n = document.getElementById(id); if (!n || n.hidden) continue; const r = n.getBoundingClientRect(); if (r.height && r.top < H * 0.4) T = Math.max(T, r.bottom); } T = Math.round(T + 6);
    let floor = H; for (const r of R0) if (r.top > H * 0.55) floor = Math.min(floor, r.top);   // unten: Menü/Bauen/Dock
    let L = sir, R = W - sir, h = Math.max(48, b.getBoundingClientRect().height || 48);
    for (let pass = 0; pass < 6; pass++) {
      L = sir; R = W - sir; let lowL = 0, lowR = 0;
      for (const r of R0) { if (r.bottom <= T || r.top >= T + h || r.top > H * 0.55) continue; if (r.left + r.width / 2 < W / 2) { if (r.right + 6 > L) { L = r.right + 6; lowL = Math.max(lowL, r.bottom); } } else if (r.left - 6 < R) { R = r.left - 6; lowR = Math.max(lowR, r.bottom); } }
      if (R - L >= Math.min(220, W * 0.5)) break;
      T = Math.round(Math.min(lowL || 1e9, lowR || 1e9) + 6); if (T + 40 > floor) break;   // zu eng: unter die störende Taste rutschen
    }
    const w = Math.max(120, Math.min(R - L, 460)), x = Math.round(L + (R - L - w) / 2);
    b.style.setProperty('top', T + 'px', 'important'); b.style.setProperty('left', x + 'px', 'important'); b.style.setProperty('right', 'auto', 'important'); b.style.setProperty('width', w + 'px', 'important');
    b.style.setProperty('transform', 'none', 'important'); b.style.setProperty('align-items', 'center', 'important'); b.style.setProperty('max-height', Math.max(40, floor - T - 6) + 'px', 'important');
    const nh = b.getBoundingClientRect().height; if (Math.abs(nh - h) > 4 && !place._re) { place._re = 1; place(); place._re = 0; }
  }
  const st = document.createElement('style'); st.textContent = 'body:not(.ksheet):not(:has(#sfb-panel)) #toasts .toast{white-space:normal!important;overflow-wrap:anywhere;max-width:100%!important;box-sizing:border-box;text-overflow:clip!important}body:not(.ksheet):not(:has(#sfb-panel)) #toasts{overflow:hidden}'; document.head.appendChild(st);
  const go = () => { const b = box(); if (!b) return setTimeout(go, 500); new MutationObserver(place).observe(b, { childList: true, characterData: true, subtree: true }); addEventListener('resize', place); setInterval(() => { const x = box(); if (x && x.children.length) place(); }, 400); place(); };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', go); else go();
  window.TOASTPLATZ = place;
})();
// 28-LINKS (Marcel 23.12.): Lupe, Glocke, Zeitung, Fall-Tafel und angeheftete Personen bleiben bei offenem Fenster (#sheet) sichtbar und bedienbar.
// Nichts überlappt: am Handy/Tablet rückt das Fenster rechts neben die Leiste (schmaler). Am PC schiebt pcfenster.js das Fenster weg (Sperrflächen).
// Schmales Hochformat: Personen rutschen unter die Knöpfe (eine Spalte); bleibt das Fenster dann < 300 px breit (z. B. 360 px), wird die Leiste wie bisher ausgeblendet.
// Tippen auf Lupe/Glocke/Pin bei offenem Fenster: das Ziel ersetzt das Fenster (ui._sheet) bzw. die Lupe schließt es vorher – nie gestapelt.
(() => {
  const $ = id => document.getElementById(id), MINW = 300, GAP = 6, M = 8, BTN = 50;
  const vis = e => !!e && !e.hidden && e.isConnected && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none';
  const PC = () => matchMedia('(pointer: fine)').matches && innerWidth >= 1024;
  const sheetOpen = () => { const s = $('sheet'); return !!s && !s.hidden && document.body.classList.contains('ksheet'); };
  const blocked = () => { try { return !!(window.STORY && STORY.showing) || !!(window.REGIE && REGIE.busy) || !!(window.G && (G.ghost || G.tool)) || vis($('kdlg')) || !!$('sfb-panel') || document.body.classList.contains('mo-foto') || document.body.classList.contains('kregie'); } catch (e) { return true; } };
  let one = false, mine = false;
  window.LRKEEP = () => !!document.body && document.body.classList.contains('lrkeep') && sheetOpen() && !blocked();
  window.LRKEEP_ONE = () => one && window.LRKEEP();
  { const st = document.createElement('style'); st.id = 'lrkeep-css';
    st.textContent = 'html body.lrkeep.ksheet #kpins{visibility:visible!important}body.ksheet:not(.lrkeep) #kpins{visibility:hidden}body.lrkeep #kpins .pl{display:none!important}';
    (document.head || document.documentElement).appendChild(st); }
  const PROPS = ['left', 'right', 'transform', 'translate', 'width', 'max-width', 'min-width', 'margin-left', 'margin-right'];
  const free = s => { if (!mine || !s) return; for (const k of PROPS) s.style.removeProperty(k); mine = false; };
  const cls = (b, on) => { if (b.classList.contains('lrkeep') !== on) b.classList.toggle('lrkeep', on); };   // nur bei Änderung (sonst weckt es den eigenen Beobachter)
  function tick() {
    const b = document.body; if (!b) return; const s = $('sheet');
    if (!sheetOpen() || blocked()) { cls(b, false); one = false; free(s); return; }
    if (PC()) { free(s); one = false; cls(b, true); return; }   // PC: pcfenster.js hält das Fenster von der Leiste fern
    if (s.classList.contains('g49')) { free(s); one = false; const r = s.getBoundingClientRect(); cls(b, r.left > innerWidth * 0.4 || !window.BF49 || r.top >= BF49.oben(1) - 9); return; }   /* 49-FIRMA: Gebäude-Blatt weicht selbst aus und beginnt unter Lupe/Glocke */
    if (s.classList.contains('kfi32') && innerHeight > innerWidth && innerWidth < 640) { free(s); one = false; cls(b, false); return; }   /* 49-FIRMA: Firmen-Fenster nutzt am Handy die ganze Breite */
    const B = window.LRAIL && LRAIL.base(); if (!B) return; const L = B.L, R = B.T, pn = $('kpins'), pins = pn ? pn.children.length : 0, ST = (LRAIL.STEP || 60);
    // rechte Kante der Leiste: Spalte 1 = Knöpfe; Spalte 2 = Personen (oder Zeitung/Fall-Tafel im Querformat)
    let col2 = 0, c1 = 2, bot = R + ST + BTN; for (const id of ['mo-gzb', 'k2fb']) { const e = $(id); if (!vis(e)) continue; const q = e.getBoundingClientRect(); bot = Math.max(bot, q.bottom); if (q.left > L + BTN) col2++; else c1++; }
    const pw = pins ? Math.max(42, Math.min(220, Math.round(pn.getBoundingClientRect().width) || 46)) : 0, ph = pins ? pn.scrollHeight || pins * 46 : 0;
    const rTwo = pins || col2 ? L + BTN + 12 + Math.max(pw, col2 ? BTN : 0) : L + BTN, rOne = L + BTN;
    const bTwo = Math.max(bot, pins ? R + col2 * ST + ph : 0), bOne = Math.max(bot, R + c1 * ST + ph);
    if (mine && window.SCR32 && !SCR32.ruhig()) return;   /* 32-SCROLL: während Wischen/Schwung das Fenster nicht neu vermessen */
    { const kp = []; for (const n of [s, ...s.querySelectorAll('.body,#kfb,.wh-l.sc,#ladl')]) if (n.scrollTop) kp.push([n, n.scrollTop]); if (kp.length) Promise.resolve().then(() => { for (const [n, v] of kp) if (n.isConnected && Math.abs(n.scrollTop - v) > 1) n.scrollTop = v; }); }   /* 32-SCROLL: kurzes Freigeben der Breite darf die Liste nicht nach oben ziehen */
    free(s); const nat = s.getBoundingClientRect(), W = innerWidth;
    const clear = (r, bt) => nat.left >= r + GAP || nat.top >= bt + GAP;   // Fenster liegt neben oder unter der Leiste: nichts zu tun
    const fit = r => W - Math.max(nat.left, r + GAP) - M >= Math.min(MINW, nat.width);
    let r; if (clear(rTwo, bTwo)) { cls(b, true); one = false; return; }
    if (fit(rTwo)) { r = rTwo; one = false; } else if (pins && !col2 && pn.classList.contains('kc') && (clear(rOne, bOne) || fit(rOne))) { r = rOne; one = true; } else { cls(b, false); one = false; return; }
    cls(b, true); try { LRAIL.tick(); } catch (e) { /* egal */ }
    if (clear(r, one ? bOne : bTwo)) return;
    if (nat.left >= r + GAP) return;
    const left = Math.round(r + GAP), w = Math.round(Math.min(nat.width, W - left - M)); mine = true;
    const set = (k, v) => s.style.setProperty(k, v, 'important');
    set('left', left + 'px'); set('right', 'auto'); set('transform', 'none'); set('translate', 'none'); set('margin-left', '0'); set('margin-right', '0'); set('width', w + 'px'); set('max-width', w + 'px'); set('min-width', '0');
  }
  window.LRKEEP_TICK = tick;
  const go = () => { if (!document.body) return setTimeout(go, 300);
    new MutationObserver(tick).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    const hook = () => { const s = $('sheet'); if (!s) return setTimeout(hook, 500); new MutationObserver(tick).observe(s, { attributes: true, attributeFilter: ['hidden', 'class'], childList: true }); };
    hook(); setInterval(tick, 250); addEventListener('resize', () => setTimeout(tick, 60)); };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', go); else go();
})();
