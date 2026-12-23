// Fogwick – Baumenü neu (Konzept „Baumenue Neugestaltung.md“): Karten nach Inhalt hoch, große Pixelbilder (ganzzahlig skaliert),
// Details mit „Bauen“, Gesperrte als Silhouette mit Klartext + Fortschritt, NEU-Band, „Gerade gefragt“, Zuletzt gebaut, Favoriten, Suche (PC).
// Layout: PC Seitenpanel rechts (3 Spalten) · Handy hoch Bottom-Sheet (3 Spalten) · Handy quer Schiene links + Panel rechts (2 Spalten).
(() => {
'use strict';
const $ = id => document.getElementById(id), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LS = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } }, SV = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* egal */ } };
let sel = null, query = '', big = false;
const TX = { de: { suche: 'Suchen … z. B. Spielplatz', gefragt: 'Gerade gefragt', zuletzt: 'Zuletzt', fav: 'Favoriten', neu: 'NEU', bauen: 'Bauen', noch: 'Noch {n} gesperrt', fehlt: 'Es fehlen {g} G', gratis: 'gratis', proFeld: 'pro Feld', ma: '{n} Mitarbeiter', pl: '{n} Plätze', gew: '+{n} G/Monat', leer: 'Hier ist noch nichts.', tip: 'Tippe eine Karte an – noch einmal tippen baut sofort.', groesse: 'Größe {w}×{h}', mehr: 'größer', weniger: 'kleiner', gesucht: 'von {n} Bewohnern gewünscht' },
  en: { suche: 'Search … e.g. playground', gefragt: 'In demand', zuletzt: 'Recent', fav: 'Favourites', neu: 'NEW', bauen: 'Build', noch: '{n} more locked', fehlt: '{g} G short', gratis: 'free', proFeld: 'per tile', ma: '{n} staff', pl: '{n} places', gew: '+{n} G/month', leer: 'Nothing here yet.', tip: 'Tap a card – tap again to build right away.', groesse: 'Size {w}×{h}', mehr: 'larger', weniger: 'smaller', gesucht: 'wished for by {n} residents' } };
const tr = (k, p) => { let s = (TX[window.LANG] || TX.de)[k] || k; if (p) for (const x in p) s = s.split('{' + x + '}').join(p[x]); return s; };
const css = document.createElement('style');
css.textContent = `
html body #sheet.bm2{position:fixed!important;transform:none!important;display:flex;flex-direction:column;gap:6px;padding:8px!important;width:auto;max-width:none!important;max-height:none!important;z-index:45}
#sheet.bm2 .bm-sq input{width:100%;box-sizing:border-box;font:inherit;font-size:17px;padding:8px 12px;border:2px solid #8a5a2b;border-radius:10px;background:#fffaf0;color:#3a2410}#sheet.bm2 .bm-top{display:flex;gap:6px;align-items:center;padding-right:52px;min-height:40px}#sheet.bm2 .bm-top input{flex:1;min-width:0;font:inherit;font-size:16px;padding:6px 10px;border:2px solid #c9a46a;border-radius:8px;background:#fffaf0;color:#3b2414}
#sheet.bm2 .tabs{display:flex!important;flex-wrap:nowrap;gap:4px;overflow-x:auto;scrollbar-width:none;flex:none}#sheet.bm2 .tabs::-webkit-scrollbar{display:none}
#sheet.bm2 .tab{position:relative;flex:none;display:flex;align-items:center;gap:5px;min-height:44px;padding:4px 10px;font-size:15px;white-space:nowrap;background:#fbecc8;border:2px solid #c9a46a;border-radius:10px;color:#4a2a12}
#sheet.bm2 .tab img{width:24px;height:24px;image-rendering:pixelated}#sheet.bm2 .tab.on{background:#fff6da;border-color:#8a5228;box-shadow:inset 0 3px 0 #f6c843}
#sheet.bm2 .tab i.dot{position:absolute;top:3px;right:3px;width:9px;height:9px;border-radius:50%;background:#e8485a;box-shadow:0 0 0 2px #fff6da}
#sheet.bm2 .bm-det{flex:none;display:grid;grid-template-columns:auto 1fr auto;gap:4px 10px;align-items:center;padding:6px 8px;background:#fffaf0;border:2px solid #c9a46a;border-radius:10px;min-height:64px}
#sheet.bm2 .bm-det>img{width:64px;height:64px;object-fit:contain;image-rendering:pixelated}#sheet.bm2 .bm-det .kai{width:15px;height:15px}#sheet.bm2 .bm-det b{font-size:18px;font-weight:400;color:#7a3d10}#sheet.bm2 .bm-det p{margin:1px 0;font-size:14px;line-height:1.15}
#sheet.bm2 .bm-det .au{display:flex;flex-wrap:wrap;gap:2px 8px;font-size:13px}#sheet.bm2 .bm-det .au span{display:inline-flex;align-items:center;gap:2px}#sheet.bm2 .bm-det .au .p{color:#2f7a2a}#sheet.bm2 .bm-det .au .m{color:#c0392b}
#sheet.bm2 .bm-det .go{display:flex;flex-direction:column;gap:4px;align-items:stretch}#sheet.bm2 .bm-det .go button{min-height:46px;min-width:104px;font-size:17px}#sheet.bm2 .bm-det .star{min-height:34px!important;font-size:18px!important}#sheet.bm2 .bm-det.tip{display:block;font-size:14px;opacity:.85;min-height:0}
#sheet.bm2 .bm-fn{grid-column:1/-1;min-height:44px;padding:6px 12px;font:inherit;font-size:16px;text-align:left;color:#4a2a12;background:#fbecc8;border:2px solid #c9a46a;border-radius:10px;box-shadow:inset 0 -3px 0 #e0c48c}
#sheet.bm2 .cards{flex:1;min-height:0;overflow-y:auto;display:grid;align-content:start;gap:8px;padding:8px;background:#fff6da;border:2px solid #8a5228;border-radius:10px;overscroll-behavior:contain}
#sheet.bm2 .cards h4{grid-column:1/-1;margin:2px 0 -2px;font-weight:400;font-size:15px;color:#7a4a10}
#sheet.bm2 .card{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 5px 7px;background:#fbecc8;border:2px solid #c9a46a;border-radius:10px;box-shadow:0 3px 0 rgba(120,70,20,.25);color:#4a2a12;min-width:0;text-align:center}
#sheet.bm2 .cards{grid-template-rows:none!important;grid-auto-rows:max-content!important;align-items:start!important;touch-action:pan-y!important;scroll-snap-type:none!important}#sheet.bm2 .card{overflow:visible!important;min-height:0!important;font-size:14px}#sheet.bm2 .card.locked{filter:none!important;opacity:1!important}#sheet.bm2 .card{height:auto!important;max-height:none!important}#sheet.bm2 .card .pic{flex:none!important;max-height:none!important;min-height:0!important;align-items:center!important;background:#6a9a55}#sheet.bm2 .card .pic img{max-height:none!important}#sheet.bm2 .card b{color:#4a2a12!important}#sheet.bm2 .card .cost{margin-top:0}
#sheet.bm2 .card.sel{border-color:#8a5228;background:#fff2c8;box-shadow:0 0 0 3px #f6c843,0 3px 0 rgba(120,70,20,.25)}
#sheet.bm2 .card .pic{display:flex;align-items:center;justify-content:center;width:100%;background:#6a9a55;border:2px solid #4a2a12;border-radius:7px;overflow:hidden}
#sheet.bm2 .card .pic img{image-rendering:pixelated;max-width:100%}#sheet.bm2 .card b{font-weight:400;font-size:15px;line-height:1.08;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.16em}
#sheet.bm2 .card .row2{display:flex;align-items:center;justify-content:center;gap:4px;flex-wrap:wrap;min-height:20px}#sheet.bm2 .card .row2 .kai{width:15px;height:15px}#sheet.bm2 .card .row2 em{font-style:normal;font-size:13px}
#sheet.bm2 .card .cost{font-size:17px;color:#7a4a10}#sheet.bm2 .card.poor .cost{color:#c0392b}#sheet.bm2 .card.poor .cost small{display:block;font-size:11px}
#sheet.bm2 .card .neu{position:absolute;top:6px;left:-4px;padding:1px 7px;font-size:12px;background:#e8485a;color:#fff;border-radius:3px;box-shadow:0 2px 0 #7a1a1a}
#sheet.bm2 .card .want{position:absolute;top:6px;right:-4px;padding:1px 6px;font-size:12px;background:#2f63c9;color:#fff;border-radius:3px}
#sheet.bm2 .card.locked .pic img{filter:brightness(0) opacity(.45)}#sheet.bm2 .card.locked .pic{background:#8a8070}#sheet.bm2 .card.locked .cost{color:#6b5a48}
#sheet.bm2 .card .lk{font-size:12px;line-height:1.1;color:#5a3a1a}#sheet.bm2 .card .lk::before{content:'🔒 ';}#sheet.bm2 .card .bar{width:90%;height:6px;background:#e0cfa8;border-radius:3px;overflow:hidden}#sheet.bm2 .card .bar i{display:block;height:100%;background:#6fd08a}
@media (max-height:740px){#sheet.bm2 .bm-det .kb{display:none}}
#sheet.bm2 .more{grid-column:1/-1;text-align:center;font-size:14px;opacity:.75;padding:4px}
#sheet.bm2 .grip{position:absolute;left:50%;top:-2px;transform:translateX(-50%);width:64px;height:22px;display:flex;align-items:center;justify-content:center;border:0;background:none;min-height:0!important;padding:0}#sheet.bm2 .grip::before{content:'';width:46px;height:5px;border-radius:3px;background:#8a5228;opacity:.6}
/* PC: Seitenpanel rechts, 3 Spalten */
@media (min-width:900px) and (min-height:560px){html body #sheet.bm2{right:12px;left:auto;top:calc(env(safe-area-inset-top) + 72px);bottom:auto!important;height:auto!important;max-height:calc(100vh - 84px - env(safe-area-inset-top));width:476px}#sheet.bm2 .tabs{flex-wrap:wrap!important;overflow:visible}#sheet.bm2 .tab{flex:1 1 30%;justify-content:flex-start;font-size:14px;padding:3px 7px;min-height:38px}#sheet.bm2 .cards{grid-template-columns:repeat(3,minmax(0,1fr))}#sheet.bm2 .grip{display:none}}
@media (min-width:900px) and (min-height:560px){html body #sheet.bm2{height:calc(100vh - 84px - env(safe-area-inset-top))!important;max-height:calc(100vh - 84px - env(safe-area-inset-top))!important}} /* QUER-KOPF: PC-Panel passt immer auf den Bildschirm */
/* Handy hoch: Bottom-Sheet 46 vh (Griff: 85 vh), 3 Spalten */
@media (max-width:899px) and (orientation:portrait),(max-height:559px) and (orientation:portrait){html body #sheet.bm2{left:6px;right:6px;bottom:calc(env(safe-area-inset-bottom) + 6px);top:auto;height:52vh;padding-top:14px!important}html body #sheet.bm2.big{height:85vh}#sheet.bm2 .tabs{margin-right:50px}#sheet.bm2 .cards{grid-template-columns:repeat(3,minmax(0,1fr))}#sheet.bm2 .bm-top{display:none}}
/* Handy quer: Schiene links + Panel rechts (2 Spalten), Rest frei für die Vorschau */
@media (orientation:landscape) and (max-height:559px),(orientation:landscape) and (max-width:899px){#sheet.bm2 .bm-det,#sheet.bm2 .bm-sq{margin-right:50px!important}#sheet.bm2 .tab .l{white-space:normal!important;line-height:1.02!important;font-size:10.5px!important;text-align:center;overflow:visible!important;text-overflow:clip!important;word-break:normal}html body #sheet.bm2{right:6px;left:auto;top:calc(env(safe-area-inset-top) + 50px);bottom:calc(env(safe-area-inset-bottom) + 6px);width:min(62vw,560px);display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto 1fr;padding:6px!important}
  #sheet.bm2 .tabs{grid-row:1/4;flex-direction:column;overflow-y:auto;overflow-x:hidden;width:58px}#sheet.bm2 .tab{flex-direction:column;gap:0;padding:3px 2px;font-size:10px;min-height:46px;width:54px;justify-content:center}#sheet.bm2 .tab .l{display:block;max-width:52px;overflow:hidden;text-overflow:ellipsis}
  #sheet.bm2 .bm-top{grid-column:2}#sheet.bm2 .bm-top input{display:none}#sheet.bm2 .bm-det{grid-column:2;min-height:0}#sheet.bm2 .bm-det>img{width:44px;height:44px}#sheet.bm2 .bm-det p{font-size:12px}#sheet.bm2 .bm-det .go button{min-height:40px;min-width:90px}
  #sheet.bm2 .cards{grid-column:2;grid-template-columns:repeat(2,minmax(0,1fr))}#sheet.bm2 .grip{display:none}#sheet.bm2 .bm-top{min-height:0;padding-right:46px}}
`;
document.head.appendChild(css);
const box = () => innerWidth >= 900 && innerHeight >= 560 ? 112 : innerWidth > innerHeight ? 72 : 80;
const fit = img => { const B = box(), w = img.naturalWidth || 1, h = img.naturalHeight || 1, r = Math.min(B / w, B * 0.8 / h), k = Math.max(1, r >= 2 ? Math.floor(r * 4) / 4 : Math.floor(r)); img.style.width = w * k + 'px'; img.style.height = h * k + 'px'; img.parentElement.style.height = Math.round(B * 0.8) + 4 + 'px'; };
function render(catId) {
  const U = ui._bm, G = window.G, S = G.S; if (!S) return;
  const CS = U.cats().filter(c => c.items.length); let cur = catId || U.lastCat || LS('fogwick_bmcat', null) || CS[0].id;
  const seen = LS('fogwick_seen', null), first = !seen, seenSet = new Set(seen || []), recent = LS('fogwick_recent', []), favs = LS('fogwick_fav', []);
  const all = [].concat(...CS.map(c => c.items)), isNew = id => !first && !U.lockOf(G.BDEF[id]) && !seenSet.has(id);
  const wish = {}; try { for (const r of G.wishBoard || []) wish[r.t] = r.n; } catch (e) { /* egal */ }
  const special = [{ id: '_gefragt', items: Object.keys(wish).filter(k => G.BDEF[k]), ico: 'star', name: tr('gefragt') }, { id: '_zuletzt', items: recent.filter(k => G.BDEF[k]), ico: 'hammer', name: tr('zuletzt') }, { id: '_fav', items: favs.filter(k => G.BDEF[k]), ico: 'heart', name: tr('fav') }].filter(c => c.items.length);
  const TABS = special.concat(CS.map(c => ({ id: c.id, items: c.items, name: U.catName(c.id), icon: window.SKIN ? SKIN.icon(c.id) : '' })));
  if (!TABS.find(c => c.id === cur)) cur = TABS.find(c => c.id === CS[0].id).id; U.lastCat = cur.startsWith('_') ? U.lastCat : cur; SV('fogwick_bmcat', cur);
  const T = TABS.find(c => c.id === cur);
  const SW = window.SUCHWORT, fnHits = query && SW ? SW.fns(query) : [];   // SUCHE: Stichwörter DE+EN, Tippfehler, Funktions-Treffer
  let items = query && SW ? SW.match(query, [...new Set(all)]) : query ? all.filter(id => (U.bName(id) + ' ' + id + ' ' + ['de', 'en'].map(l => ['s_b_', 'b_', 'w_b_', 'u_b_'].map(k => ((window.I18N || {})[l] || {})[k + id] || '').join(' ')).join(' ')).toLowerCase().includes(query.toLowerCase())) : T.items.slice();
  // Ordnung: gefragt zuerst, dann frei, dann gesperrt (nur die nächsten 3 zeigen)
  const free = items.filter(id => !U.lockOf(G.BDEF[id])), locked = items.filter(id => U.lockOf(G.BDEF[id])).sort((a, b) => (G.BDEF[a].tier || 0) - (G.BDEF[b].tier || 0) || G.BDEF[a].cost - G.BDEF[b].cost);
  if (!query) free.sort((a, b) => (wish[b] ? 1 : 0) - (wish[a] ? 1 : 0));   // SUCHE: bei Suche Trefferfolge behalten
  const prog = d => { const n = d.need || {}; if (n.pop) return [S.people.length, n.pop]; if ((d.tier || 0) > S.stage) { const ns = G.nextStage; if (ns) return [ns.popNow, ns.pop]; } if (n.kids) return [S.people.filter(p => p.age < 14).length, n.kids]; return null; };
  const card = id => { const d = G.BDEF[id], lk = U.lockOf(d), road = U.isRoad(id), poor = !lk && S.gold < (d.cost || 0), pr = lk ? prog(d) : null;
    const au = d.au ? d.au.slice().sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3).map(a => window.auImg ? '<span title="' + esc(t('s_ak_' + a[0])) + '">' + auImg(a[0]) + '</span>' : '').join('') : '';
    return '<button class="card' + (lk ? ' locked' : '') + (poor ? ' poor' : '') + (sel === id ? ' sel' : '') + '" data-t="' + esc(id) + '">' + (isNew(id) ? '<span class="neu">' + tr('neu') + '</span>' : '') + (wish[id] && !lk ? '<span class="want">♥ ' + wish[id] + '</span>' : '') +
      '<span class="pic"><img src="' + U.thumb(id) + '" alt=""></span><b>' + esc(U.bName(id)) + '</b>' +
      (lk ? '<span class="lk">' + esc(lk) + '</span>' + (pr ? '<span class="bar"><i style="width:' + Math.min(100, Math.round(pr[0] / pr[1] * 100)) + '%"></i></span><em style="font-size:11px;font-style:normal">' + pr[0] + '/' + pr[1] + '</em>' : '') :
        '<span class="row2">' + au + (d.cap ? '<em>👤' + d.cap + '</em>' : d.jobs ? '<em>⚒' + d.jobs + '</em>' : '') + '</span><span class="cost">' + (d.cost ? U.fmt(d.cost) + '\u00a0G' + (road ? ' <small style="display:inline">' + tr('proFeld') + '</small>' : '') : tr('gratis')) + (poor ? '<small>' + esc(tr('fehlt', { g: U.fmt(d.cost - S.gold) })) + '</small>' : '') + '</span>') + '</button>'; };
  const LKN = query ? locked.length : 3;   // SUCHE: bei Suche alle gesperrten Treffer zeigen (mit „ab …“-Hinweis)
  let cards = fnHits.map((f, i) => '<button class="bm-fn" data-fn="' + i + '">' + esc(SW.label(f)) + '</button>').join('') + free.map(card).join('') + locked.slice(0, LKN).map(card).join('') + (locked.length > LKN ? '<div class="more">' + esc(tr('noch', { n: locked.length - LKN })) + '</div>' : '');
  if (!items.length && !fnHits.length) cards = '<p class="more">' + esc(tr('leer')) + '</p>';
  const tabs = TABS.map(c => '<button class="tab' + (c.id === cur && !query ? ' on' : '') + '" data-c="' + esc(c.id) + '">' + (c.icon ? '<img src="' + c.icon + '" alt="">' : window.SKIN ? '<img src="' + SKIN.iconUrl(c.ico).url + '" alt="">' : '') + '<span class="l">' + esc(c.name) + '</span>' + (c.items.some(isNew) ? '<i class="dot"></i>' : '') + '</button>').join('');
  const d = sel && G.BDEF[sel], lk = d && U.lockOf(d);
  const det = d ? '<div class="bm-det"><img src="' + U.thumb(sel) + '" alt=""><div><b>' + esc(U.bName(sel)) + '</b><p>' + esc(U.bDesc(sel)) + '</p><p class="mut">' + esc([d.w && !U.isRoad(sel) ? tr('groesse', { w: d.w, h: d.h }) : '', d.cap ? tr('pl', { n: d.cap }) : '', d.jobs ? tr('ma', { n: d.jobs }) : '', d.gewinn ? tr('gew', { n: d.gewinn }) : '', wish[sel] ? tr('gesucht', { n: wish[sel] }) : ''].filter(Boolean).join(' · ')) + '</p>' + (window.SIM && SIM.KOMBO_P && SIM.KOMBO_P[sel] ? '<p class="mut kb">' + esc(t('s_kb_want', { b: SIM.KOMBO_P[sel].slice(0, 3).map(k => U.bName(k)).join(', ') })) + '</p>' : '') +   // WELLE 1: Kombo-Partner
     
      (d.au ? '<div class="au">' + d.au.map(a => '<span class="' + (a[1] > 0 ? 'p' : 'm') + '">' + (window.auImg ? auImg(a[0]) : '') + esc(t('s_ak_' + a[0])) + ' ' + (a[1] > 0 ? '+' : '−') + Math.abs(a[1]) + '</span>').join('') + '</div>' : '') + (lk ? '<p style="color:#a8321f">🔒 ' + esc(U.lockWhy(d)) + '</p>' : '') + '</div>' +
      '<div class="go"><button id="bmgo" class="pri"' + (lk ? ' disabled' : ' data-cost="' + (U.isRoad(sel) ? 0 : d.cost || 0) + '"') + '>' + esc(tr('bauen')) + (d.cost ? ' · ' + U.fmt(d.cost) + '\u00a0G' : '') + '</button><button class="ghost star" id="bmfav">' + (favs.includes(sel) ? '★' : '☆') + '</button></div></div>' : '<div class="bm-det tip bm-sq"><input id="bmq" type="search" placeholder="' + esc(tr('suche')) + '" value="' + esc(query) + '" autocomplete="off"></div>';
  const keep = $('sheet') && $('sheet').querySelector('.cards'), st = keep ? keep.scrollTop : 0;
  const tb0 = $('sheet') && $('sheet').querySelector('.tabs'), tsx = tb0 ? tb0.scrollLeft : 0, tsy = tb0 ? tb0.scrollTop : 0;   // Reiterleiste: Scroll-Lage über das Neuzeichnen retten
  ui._sheet('build', '<button class="grip" id="bmgrip" aria-label="' + esc(tr(big ? 'weniger' : 'mehr')) + '"></button><div class="bm-top"></div><div class="tabs" role="tablist">' + tabs + '</div>' + det + '<div class="cards">' + cards + '</div>', null, 'bm2' + (big ? ' big' : ''));
  const sh = $('sheet'); for (const pc of sh.querySelectorAll('.card .pic')) pc.style.height = Math.round(box() * 0.8) + 4 + 'px'; for (const im of sh.querySelectorAll('.card .pic img')) { if (im.complete) fit(im); else im.onload = () => fit(im); }
  if (keep && cur === render.last) sh.querySelector('.cards').scrollTop = st; render.last = cur;
  { const tb = sh.querySelector('.tabs'); if (tb) { tb.scrollLeft = tsx; tb.scrollTop = tsy; const on = tb.querySelector('.tab.on'); if (on) { const r = on.getBoundingClientRect(), R = tb.getBoundingClientRect(); if (r.left < R.left || r.right > R.right || r.top < R.top || r.bottom > R.bottom) try { on.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); } catch (e) { /* egal */ } } } }   // nie nach links zurückspringen, gewählten Reiter nur sanft zeigen
  for (const b of sh.querySelectorAll('.tab')) b.onclick = () => { query = ''; sel = null; render(b.dataset.c); };
  for (const c of sh.querySelectorAll('.card')) c.onclick = () => { const id = c.dataset.t; if (sel === id && !U.lockOf(G.BDEF[id])) { go(id); return; } sel = id; render(cur); };
  const gb = $('bmgo'); if (gb) gb.onclick = () => go(sel);
  for (const b of sh.querySelectorAll('.bm-fn')) b.onclick = () => { const f = fnHits[+b.dataset.fn]; query = ''; if (f) f.go(); };   // SUCHE: Funktions-Treffer öffnen Fenster
  const fb = $('bmfav'); if (fb) fb.onclick = () => { const f = LS('fogwick_fav', []), i = f.indexOf(sel); if (i >= 0) f.splice(i, 1); else f.unshift(sel); SV('fogwick_fav', f.slice(0, 12)); render(cur); };
  $('bmgrip').onclick = () => { big = !big; render(cur); };
  const q = $('bmq'); if (q) q.oninput = () => { query = q.value; const p = q.selectionStart; render(cur); const n = $('bmq'); n.focus(); n.setSelectionRange(p, p); };
  // gesehen merken (NEU-Band verschwindet beim nächsten Öffnen)
  setTimeout(() => { const s2 = new Set(LS('fogwick_seen', [])); for (const id of all) if (!U.lockOf(G.BDEF[id])) s2.add(id); SV('fogwick_seen', [...s2]); }, 1500);
}
function go(id) { if (!id) return; const r = LS('fogwick_recent', []).filter(x => x !== id); r.unshift(id); SV('fogwick_recent', r.slice(0, 8)); sel = null; ui._bm.pickTool(id); }
const hook = () => { if (!window.ui || !ui._bm || !ui._sheet) return setTimeout(hook, 100);
  ui.build = c => render(c); ui.buildRefresh = () => { if (ui.open === 'build' && !document.activeElement.matches('#bmq')) { const BD = G.BDEF, gd = G.S.gold, sig = Object.keys(BD).filter(k => (BD[k].cost || 0) <= gd).length + '|' + G.S.people.length + '|' + G.S.stage; if (sig !== render.sig) { render.sig = sig; render(); } } };
  addEventListener('keydown', e => { if (ui.open !== 'build' || e.target.matches('input')) { if (e.key === 'b' && !e.target.matches('input') && !ui.open) { /* nichts */ } return; }
    if (e.key === '/') { e.preventDefault(); const q = $('bmq'); q && q.focus(); } else if (/^[1-9]$/.test(e.key)) { const t2 = document.querySelectorAll('#sheet .tab')[+e.key - 1]; t2 && t2.click(); } else if (e.key === 'Enter' && sel) go(sel); }); };
hook();
// iPhone-Tastatur (r31b): solange das Suchfeld Fokus hat, sitzt das Baumenü direkt über der Tastatur (visualViewport), die Seite selbst rutscht nicht
(() => {
  const vv = window.visualViewport, sh = () => document.getElementById('sheet'); let on = false, tOff = 0;
  const fit = () => { const s = sh(); if (!on || !s || !vv) return; const kb = Math.max(0, innerHeight - vv.height - vv.offsetTop), top = vv.offsetTop;
    if (window.scrollY || document.documentElement.scrollTop) window.scrollTo(0, 0);
    s.style.setProperty('bottom', kb + 'px', 'important'); s.style.setProperty('top', 'auto', 'important'); s.style.setProperty('max-height', Math.max(160, vv.height - 6) + 'px', 'important'); s.style.setProperty('height', 'auto', 'important'); s.dataset.kb = Math.round(kb); };
  const start = () => { const s = sh(); if (!s || on) return; on = true; document.body.classList.add('bmkbd'); fit(); setTimeout(fit, 120); setTimeout(fit, 400); };
  const stop = () => { const s = sh(); on = false; document.body.classList.remove('bmkbd'); if (!s) return; for (const k of ['bottom', 'top', 'max-height', 'height']) s.style.removeProperty(k); delete s.dataset.kb; window.scrollTo(0, 0); };
  const touch = () => matchMedia('(pointer:coarse)').matches;
  addEventListener('focusin', e => { if (e.target && e.target.id === 'bmq' && touch()) { clearTimeout(tOff); start(); } });
  addEventListener('focusout', e => { if (e.target && e.target.id === 'bmq') { clearTimeout(tOff); tOff = setTimeout(() => { const a = document.activeElement; if (!a || a.id !== 'bmq') stop(); }, 150); } });
  addEventListener('keydown', e => { if (e.target && e.target.id === 'bmq' && e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); e.target.blur(); } }, true);   // „Fertig/Enter“: Tastatur zu, Ergebnisse bleiben
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
  addEventListener('input', e => { if (e.target && e.target.id === 'bmq') setTimeout(fit, 0); }, true);
  setInterval(() => { if (on && ui.open !== 'build') stop(); }, 500);
  const st = document.createElement('style'); st.textContent = '#bmq{font-size:16px!important}body.bmkbd #sheet.bm2 .tabs,body.bmkbd #sheet.bm2 .grip,body.bmkbd #sheet.bm2 .subs{display:none!important}body.bmkbd #sheet.bm2{transition:none!important}body.bmkbd #sheet.bm2 .cards{min-height:0}@media (orientation:landscape) and (max-height:520px){body.bmkbd #sheet.bm2 .card .pic{height:40px!important}body.bmkbd #sheet.bm2 .card .pic img{max-height:36px!important;width:auto!important;height:auto!important}body.bmkbd #sheet.bm2 .card .row2,body.bmkbd #sheet.bm2 .card .want{display:none!important}body.bmkbd #sheet.bm2 .card{padding:2px!important}}';
  document.head.appendChild(st);
})();
})();
