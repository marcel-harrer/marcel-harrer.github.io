// Fogwick – Lern-Helfer (Abschnitt 17, wie RimWorld): kleine Ecke mit einer Lektion beim ersten Kontakt mit einem System,
// wird durch Tun abgehakt, abschaltbar im Spielmenü, verdeckt nie Fenster oder Texte. Dazu das Stadt-Notizbuch (alle Lektionen + „So funktioniert Fogwick“).
(() => {
'use strict';
const $ = id => document.getElementById(id), esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const KEY = 'fogwick_lern';
const IDS = ['bauen', 'strasse', 'leben', 'akte', 'wunsch', 'post', 'miete', 'zuzug', 'kette', 'ausbau', 'dienst', 'nacht', 'herz', 'tempo', 'pacht', 'stadtb'];
const ICO = { bauen: 'hammer', strasse: 'road', leben: 'person', akte: 'scroll', wunsch: 'star', post: 'mail', miete: 'coin', zuzug: 'house', kette: 'wheat', ausbau: 'factory', dienst: 'flag', nacht: 'moon', herz: 'heart', tempo: 'play', pacht: 'shop', stadtb: 'hammer' };
let off = false; try { off = localStorage.getItem(KEY) === 'off'; } catch (e) { /* egal */ }
const G = () => window.G, st = () => { const F = G().S.flags; return F.lern || (F.lern = { seen: {}, done: {}, q: [] }); };
const css = document.createElement('style');
css.textContent = `#klern{position:fixed;z-index:19;left:8px;width:min(252px,calc(100vw - 16px));padding:0;background:linear-gradient(#fbf0d2,#f1dcab);color:#3b2414;border:3px solid #8a5a2b;border-radius:9px;box-shadow:0 0 0 2px #4a2a12,0 4px 0 rgba(45,22,6,.4);font-size:15px;line-height:1.18;transition:opacity .25s}
#klern[hidden]{display:none}#klern .kh{display:flex;align-items:center;gap:6px;padding:3px 6px 3px 7px;background:linear-gradient(#b07a3f,#8a5a2b);color:#fff3d6;font-size:15px;border-radius:5px 5px 0 0}
#klern .kh img{width:18px;height:18px;image-rendering:pixelated}#klern .kh b{flex:1;font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#klern .kh button{min-height:0;height:24px;width:26px;padding:0;font-size:15px;line-height:1;background:#5a3416;color:#fff3d6;border:1px solid #c9973f;border-radius:4px}
#klern p{margin:5px 8px 4px}#klern .km{font-size:14px;color:#6b4a2a}#klern .kr{display:flex;gap:6px;margin:0 8px 6px}#klern .kr button{flex:1;min-height:30px;padding:2px 6px;font-size:14px;background:#f7e6bd;color:#3b2414;border:2px solid #8a5a2b;border-radius:5px}
#klern.eng{width:min(300px,calc(100vw - 92px))}#klern.eng .km{display:none}#klern.eng p{margin:3px 6px;max-height:4.8em;overflow:auto}#klern.eng .kr{margin:0 6px 4px}#klern.mini p,#klern.mini .kr{display:none}#klern.mini{width:min(210px,calc(100vw - 92px))}
#klern.ok .kh{background:linear-gradient(#5f9a3a,#3f7a2a)}#klern.ok p{color:#2f7a2a}
#knb{display:flex;flex-direction:column;gap:6px;height:100%}#knb .nbp{flex:1;min-height:0;display:flex;flex-direction:column;gap:5px;overflow:hidden}#knb .nbnav{display:flex;align-items:center;gap:8px;justify-content:center}#knb .nbnav button{min-width:54px}
#knb .nbl{display:grid;grid-template-columns:22px 1fr;gap:3px 7px;align-items:start;font-size:15px;line-height:1.15}#knb .nbl img{width:20px;height:20px;image-rendering:pixelated}#knb .nbl b{font-weight:400;color:#7a3d10}#knb .nbl small{display:block;opacity:.85}#knb .nbl .no{opacity:.55}
#knb canvas{display:block;margin:0 auto;image-rendering:pixelated;max-width:100%;max-height:44vh}#knb .nbt{font-size:15px;line-height:1.2;margin:0}#knb table{border-collapse:collapse;font-size:14px;margin:0 auto}#knb td,#knb th{padding:1px 4px;text-align:center;font-weight:400}#knb th img{width:16px;height:16px;image-rendering:pixelated}#knb td.p{color:#2f7a2a}#knb td.m{color:#c0392b}#knb td.n{color:#8a7a5a}#knb td:first-child{text-align:left}`;
document.head.appendChild(css);
const el = document.createElement('div'); el.id = 'klern'; el.hidden = true; document.body.appendChild(el);
let cur = null, more = false, okT = 0, hideUntil = 0, shownAt = 0, ctxAct = false;
const acting = () => { const g = G(); return !!(g && (g.ghost || g.tool)); };
const dismiss = () => { if (!cur) return; const s = st(); s.later = s.later || {}; s.later[cur] = 1; cur = null; more = false; el.hidden = true; setTimeout(next, 900); };   // weg, bleibt im Notizbuch nachlesbar
const icon = id => window.SKIN ? SKIN.iconUrl(ICO[id] || 'star').url : '';
function render() {
  if (!cur) { el.hidden = true; return; }
  const ok = okT > performance.now();
  el.className = ok ? 'ok' : '';
  el.innerHTML = '<div class="kh"><img src="' + icon(cur) + '" alt=""><b>' + esc(t('s_lh_' + cur + '_t')) + '</b><button data-l="x" aria-label="' + esc(t('close')) + '">✕</button></div>' + (ok ? '<p>✓ ' + esc(t('s_lh_done')) + '</p>' : '<p>' + esc(t('s_lh_' + cur)) + '</p>' + (more ? '<p class="km">' + esc(t('s_lh_' + cur + '_m')) + '</p>' : '') + '<div class="kr"><button data-l="m">' + esc(t(more ? 's_lt_less' : 's_lh_more')) + '</button><button data-l="k">' + esc(t('s_lh_ok')) + '</button></div>');
  place();
}
el.addEventListener('pointerdown', e => { e.stopPropagation(); el._sx = e.clientX; el._sy = e.clientY; });
el.addEventListener('pointerup', e => { if (el._sx == null) return; const dx = e.clientX - el._sx, dy = e.clientY - el._sy; el._sx = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && cur) { el.style.transition = 'transform .2s,opacity .2s'; el.style.transform = 'translateX(' + (dx > 0 ? 120 : -120) + '%)'; el.style.opacity = '0'; setTimeout(() => { el.style.transform = ''; el.style.opacity = ''; dismiss(); }, 220); } });   // Wegwischen
el.style.touchAction = 'pan-y'; el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const k = b.dataset.l;
  if (k === 'm') { more = !more; render(); } else if (k === 'x' || k === 'k') { const s = st(); s.later = s.later || {}; s.later[cur] = 1; cur = null; more = false; el.hidden = true; setTimeout(next, 600); } });
// Platz suchen: unten links über der Leiste oder oben links unter dem Aufgaben-Zettel – nie über Fenstern, Tafeln, Meldungen
const rects = () => { const o = []; { const g = G(); if (g && g.ghost && window.ui && ui.ghostRect) o.push(ui.ghostRect); } for (const s of ['#sheet', '#kdlg', '#klage', '#sfb-panel', '#place', '#tbar', '#dock', '#goal', '#top', '#toasts > *', '#banner > *', '#kwhy', '#zoom', '#bounty', '#gb-card', '.fd-card', '#fs-karte', '#fs-satz' /* 69 · 70 */,  '.ksnd, #tapsnd', 'button:not(#klern button):not(#sheet button):not(#kdlg button)']) for (const n of document.querySelectorAll(s)) {   /* K1 NEU: alle sichtbaren Knöpfe (Brief, Lupe, Glocke …) freihalten */ if (n.hidden || n.offsetParent === null && getComputedStyle(n).position !== 'fixed') continue; const r = n.getBoundingClientRect(); if (r.width > 2 && r.height > 2) o.push(r); } return o; };
function place() {
  if (el.hidden && !cur) return; const bad = acting() /* POLISH: während Bau-/Verschieben-Leiste nur versteckt, danach wieder da */ || document.body.classList.contains('kregie') || !!$('kdlg') || ($('sheet') && !$('sheet').hidden); if (bad || hideUntil > performance.now()) { el.style.visibility = 'hidden'; return; }
  el.style.visibility = 'hidden'; el.hidden = false;
  /* 32-SCHRIFT2: Karte verschwindet nie mangels Platz – erst normal, dann schmal/kurz (rollbar), zuletzt nur die Titelzeile; dabei das ganze Bild absuchen */
  const R = rects(), H = innerHeight, gb = R.filter(r => r.bottom > H * 0.55).reduce((m, r) => Math.min(m, r.top), H), gt = ($('goal') && !$('goal').hidden ? $('goal').getBoundingClientRect().bottom : 70);
  for (const form of ['', 'eng', 'mini']) {
    el.classList.toggle('eng', form === 'eng'); el.classList.toggle('mini', form === 'mini');
    const h = el.offsetHeight, w = el.offsetWidth;
    const frei = (x, y) => x >= 0 && y >= 0 && x + w <= innerWidth && y + h <= H && !R.some(r => !(x + w < r.left || x > r.right || y + h < r.top || y > r.bottom));
    const lx = R.filter(r => r.left < 40 && r.right < innerWidth * 0.3 && r.top > gt - 4 && r.bottom < gb).reduce((m, r) => Math.max(m, r.right), 0) + 8;   // K1 NEU: rechts neben der linken Knopf-Leiste (Querformat)
    let p = [[8, gb - h - 8], [8, gt + 8], [lx, gt + 8], [lx, gb - h - 8], [innerWidth - w - 8, gt + 8], [(innerWidth - w) / 2, gb - h - 8], [innerWidth - w - 8, gb - h - 8]].find(c => frei(c[0], c[1]));
    for (let y = gt + 8; !p && y + h <= H; y += 10) for (let x = 8; !p && x + w <= innerWidth; x += 12) if (frei(x, y)) p = [x, y];
    if (p) { el.style.left = p[0] + 'px'; el.style.top = p[1] + 'px'; el.style.visibility = ''; return; }
  }
  el.style.left = Math.max(8, (innerWidth - el.offsetWidth) / 2) + 'px'; el.style.top = (gt + 8) + 'px'; el.style.visibility = '';   // Notfall: Titelzeile unter dem Aufgaben-Zettel
}
function next() { if (off || cur) return; if (acting()) { clearTimeout(next.t); next.t = setTimeout(next, 800); return; }   // POLISH: nie während Bauen/Verschieben (der Haken stand vorher im Kommentar)
  if (window.STORY && STORY.scene) { clearTimeout(next.t); next.t = setTimeout(next, 1000); return; }   // K2: nie während Story-Szene, Kamerafahrt, Lantern Night { const g = G(); if (g && (g.ghost || g.tool)) { clearTimeout(next.t); next.t = setTimeout(next, 800); return; } }   // nie mitten im Platzieren
  const s = st(); while (s.q.length) { const id = s.q.shift(); if (!s.done[id] && !(s.later && s.later[id])) { cur = id; more = false; s.seen[id] = 1; shownAt = performance.now(); ctxAct = acting(); render(); return; } } }
const LERN = window.LERN = {
  see(id) { if (!G() || !G().S || !IDS.includes(id)) return; const s = st(); if (s.done[id] || s.seen[id] || s.q.includes(id) || cur === id) return; s.q.push(id); next(); },
  done(id) { if (!G() || !G().S) return; const s = st(); if (s.done[id]) return; s.done[id] = 1; s.seen[id] = 1; s.q = s.q.filter(x => x !== id); if (cur === id) { okT = performance.now() + 1400; render(); setTimeout(() => { if (cur === id) { cur = null; el.hidden = true; next(); } }, 1450); } },
  get off() { return off; }, set off(v) { off = !!v; try { localStorage.setItem(KEY, off ? 'off' : 'on'); } catch (e) { /* egal */ } if (off) { cur = null; el.hidden = true; } else next(); },
  get current() { return cur; }, IDS,
  notebook(page) { nb(page || 0); },
  reset() { cur = null; el.hidden = true; },
};
// ---------- Auslöser: erster Kontakt (see) und Tun (done) ----------
let roads = -1, fo = 0, lastS = null;
const roadCount = () => { const T = SIM.terrain; let n = 0; if (T) for (let i = 0; i < T.length; i++) if (T[i] === 3 || T[i] === 4 || T[i] === 5) n++; return n; };
setInterval(() => {
  const g = G(); if (!g || !g.S || !window.SIM) return; const S = g.S;
  if (S !== lastS) { lastS = S; cur = null; el.hidden = true; roads = roadCount(); fo = S.stat.fileOpen || 0; next(); }
  const F = S.flags; if (F.arrival) return;
  /* POLISH: Karte bleibt, bis gelesen – während Bauen/Verschieben nur versteckt (place) */   // bleibt, bis gelesen (× / „Verstanden“ / Wegwischen) – nur beim Ende des Platzierens weg
  try {
    const gh = g.ghost; if (gh && g.BDEF[gh.t] && !g.BDEF[gh.t].paint) { LERN.see('bauen'); if (g.BDEF[gh.t].cover) LERN.see('dienst'); }
    if (g.tool && /^road_/.test(g.tool)) LERN.see('strasse');
    const rc = roadCount(); if (rc > roads && roads >= 0 && g.tool && /^road_(street|dirt|cross)/.test(g.tool)) LERN.done('strasse'); roads = rc;
    if ((S.stat.fileOpen || 0) > fo) { LERN.done('akte'); LERN.done('leben'); } fo = S.stat.fileOpen || 0;
    if (g.post && g.post.unread && S.flags.reno_rathaus) LERN.see('post');
    if (g.arrivalsOpen > 0 && (F.free || (S.story && S.story.done.sicherheit))) LERN.see('zuzug');
    if ($('sfb-panel')) LERN.done('zuzug');
    if (S.people.some(p => p.stress > 60)) LERN.see('akte');
    if (S.b.some(b => b.mf && b.mf !== 1)) LERN.done('miete');
    if (S.b.some(b => b.lv > 1 && !g.BDEF[b.t].fixed)) LERN.done('ausbau');
    const h = S.time * 24; if (h >= 21.5 && S.day >= 1 && !F.flick && F.free) LERN.see('nacht');
    if (window.ui && ui.open === 'goals' && st().seen.herz) LERN.done('herz');
    { const q = window.STORY && STORY.current; if (q && ['bilanz', 'herz', 'markt'].includes(q.id) && !g.paused && (S.speed || 1) <= 1) LERN.see('tempo'); if ((S.speed || 1) >= 2) LERN.done('tempo'); }
  } catch (e) { /* egal */ }
  place();
}, 400);
G() && 0;
const hook = () => {
  const g = G(); if (!g || !g.on || !window.ui) return setTimeout(hook, 200);
  g.on('event', e => { try {
    if (e.type === 'built' && e.b) { const d = g.BDEF[e.b.t]; if (!d.paint) { LERN.done('bauen'); if (!d.decor && !d.flat) setTimeout(() => LERN.see('strasse'), 4000); if (d.cover) LERN.done('dienst'); if (d.lease) LERN.see('pacht'); if (d.macht || d.ware || d.food) LERN.see('kette'); if (d.cap && g.S.people.length > 12) LERN.see('miete'); } }
    if (e.type === 'movein' || e.type === 'moved') { LERN.see('leben'); if (g.S.flags.reno_rathaus) LERN.see('miete'); }
    if (e.type === 'built' && e.b && g.BDEF[e.b.t].lease) LERN.see('pacht');
    if (e.type === 'lease') LERN.done('pacht');
    if (e.type === 'betrieb' && e.mode === 'stadt') { LERN.done('pacht'); LERN.see('stadtb'); }
    if (e.type === 'hired' && e.b && e.b.betrieb === 'stadt') LERN.done('stadtb');
    if (e.type === 'follow') LERN.done('leben');
    if (e.type === 'wish') LERN.see('wunsch');
    if (e.type === 'upgraded') LERN.done('ausbau');
    if (e.type === 'post' && e.item && (e.item.bau || e.item.gruend)) LERN.see('ausbau');
    if (e.type === 'day' && g.S.b.some(b => !g.BDEF[b.t].fixed && g.BDEF[b.t].lvs && (b.lv || 1) < g.BDEF[b.t].lvs.length) && g.S.gold > 1500 && g.S.day >= 3) LERN.see('ausbau');
    if (e.type === 'wilma') LERN.done('nacht');
  } catch (er) { /* egal */ } });
  const wrap = (k, fn) => { const o = ui[k]; if (typeof o !== 'function') return; ui[k] = function () { try { fn.apply(null, arguments); } catch (er) { /* egal */ } return o.apply(this, arguments); }; };
  wrap('post', tab => LERN.done(tab === 'wish' ? 'wunsch' : 'post'));
  wrap('arrivals', () => LERN.done('zuzug'));
  wrap('binfo', b => { const d = b && g.BDEF[b.t]; if (!d) return; if (d.cap && (b.mf || g.S.flags.reno_rathaus)) LERN.done('miete'); if (d.macht || d.ware) LERN.done('kette'); if (d.cover) LERN.see('dienst'); });
};
hook();
// ---------- Stadt-Notizbuch: Seite 1 Kreislauf, Seite 2 Ausstrahlungen je Gruppe, danach gelernte Lektionen (blättern statt scrollen) ----------
function cycleCanvas() {
  const W = 300, H = 186, c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; c.style.width = W + 'px'; const x = c.getContext('2d'); x.scale(2, 2); x.imageSmoothingEnabled = false;
  const nodes = [['house', 's_nb_c1'], ['hammer', 's_nb_c2'], ['shop', 's_nb_c3'], ['ball', 's_nb_c4'], ['star', 's_nb_c5'], ['person', 's_nb_c6']], cx = W / 2, cy = H / 2 - 4, rx = 112, ry = 62;
  const pos = nodes.map((n, i) => { const a = -Math.PI / 2 + i * Math.PI * 2 / nodes.length; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  x.strokeStyle = '#8a5a2b'; x.lineWidth = 2; x.setLineDash([4, 3]); x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.stroke(); x.setLineDash([]);
  for (let i = 0; i < pos.length; i++) { const a = -Math.PI / 2 + (i + 0.5) * Math.PI * 2 / nodes.length, px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry, tx = -Math.sin(a) * rx, ty = Math.cos(a) * ry, l = Math.hypot(tx, ty), ux = tx / l, uy = ty / l; x.fillStyle = '#8a5a2b'; x.beginPath(); x.moveTo(px + ux * 6, py + uy * 6); x.lineTo(px - ux * 3 + uy * 5, py - uy * 3 - ux * 5); x.lineTo(px - ux * 3 - uy * 5, py - uy * 3 + ux * 5); x.fill(); }
  x.font = '15px Vt, Jx, monospace'; x.textAlign = 'center'; x.textBaseline = 'top';
  nodes.forEach((n, i) => { const [px, py] = pos[i]; x.fillStyle = '#fbf0d2'; x.strokeStyle = '#4a2a12'; x.lineWidth = 2; x.beginPath(); x.arc(px, py, 14, 0, 7); x.fill(); x.stroke(); const im = new Image(); im.src = SKIN.iconUrl(n[0]).url; const draw = () => x.drawImage(im, Math.round(px - 9), Math.round(py - 9), 18, 18); if (im.complete) draw(); else im.onload = draw; const lb = t(n[1]), lw = x.measureText(lb).width + 6; x.fillStyle = '#f6e6bf'; x.fillRect(Math.round(px - lw / 2), Math.round(py + 14), Math.round(lw), 15); x.fillStyle = '#3b2414'; x.fillText(lb, px, py + 15); });
  x.textBaseline = 'middle'; const hi = new Image(); hi.src = SKIN.iconUrl('heart').url; const dh = () => x.drawImage(hi, cx - 8, cy - 18, 16, 15); if (hi.complete) dh(); else hi.onload = dh; x.fillStyle = '#7a3d10'; x.font = '15px Vt, Jx, monospace'; x.fillText(t('s_lh_herz_t'), cx, cy + 6);
  return c;
}
let nbPage = 0;
function nb(page) {
  const g = G(); if (!g || !g.S || !window.ui) return; const s = st(), learned = IDS.filter(id => s.seen[id] || s.done[id]), per = innerHeight < 500 ? 3 : 5, lp = Math.max(1, Math.ceil(learned.length / per)), N = 2 + lp; nbPage = page = Math.max(0, Math.min(N - 1, page));
  let body = '';
  if (page === 0) body = '<h3>' + esc(t('s_nb_how')) + '</h3><div id="nbc"></div><p class="nbt">' + esc(t('s_nb_t1')) + '</p>' + (innerHeight >= 700 ? '<p class="nbt">' + esc(t('s_nb_t2')) + '</p>' : '');
  else if (page === 1) { const A = SIM.AUK, gw = SIM.GW, cell = (g2, k) => { const w = gw[g2][k], v = ['gruen', 'sicher', 'leben'].includes(k) ? w : -w; return '<td class="' + (Math.abs(w) < 0.45 ? 'n' : v > 0 ? 'p' : 'm') + '">' + (Math.abs(w) < 0.45 ? '–' : v > 0 ? (w >= 1.4 ? '♥♥' : '♥') : (w >= 1.4 ? '✗✗' : '✗')) + '</td>'; };
    body = '<h3>' + esc(t('s_nb_how')) + '</h3><p class="nbt">' + esc(t('s_nb_t3')) + '</p><table><tr><th></th>' + A.map(k => '<th>' + (window.auImg ? auImg(k) : '') + '</th>').join('') + '</tr>' + SIM.GRP.map(g2 => '<tr><td>' + esc(t('s_grp_' + g2)) + '</td>' + A.map(k => cell(g2, k)).join('') + '</tr>').join('') + '</table><p class="nbt" style="font-size:calc(13px * var(--fzg, 1));text-align:center">' + A.map(k => esc(t('s_ak_' + k))).join(' · ') + '</p>'; }   /* 32-SCHRIFT2 */
  else { const list = learned.slice((page - 2) * per, (page - 1) * per); body = '<h3>' + esc(t('s_nb_lessons')) + ' (' + IDS.filter(id => s.done[id]).length + '/' + IDS.length + ')</h3>' + (list.length ? '<div class="nbl">' + list.map(id => '<img src="' + icon(id) + '" alt=""><div' + (s.done[id] ? '' : ' class="no"') + '><b>' + (s.done[id] ? '✓ ' : '') + esc(t('s_lh_' + id + '_t')) + '</b><small>' + esc(t('s_lh_' + id)) + (innerHeight >= 700 ? ' ' + esc(t('s_lh_' + id + '_m')) : '') + '</small></div>').join('') + '</div>' : '<p>' + esc(t('s_nb_none')) + '</p>'); }
  ui._sheet('nb', '<h2>' + esc(t('s_nb_title')) + '</h2><div class="body" id="knb"><div class="nbp">' + body + '</div><div class="nbnav"><button class="ghost" id="nbl"' + (page ? '' : ' disabled') + '>◀</button><span>' + esc(t('s_nb_page', { a: page + 1, b: N })) + '</span><button class="ghost" id="nbr"' + (page < N - 1 ? '' : ' disabled') + '>▶</button>' + (window.FUND && FUND.open ? '<button class="ghost" id="nbfund">' + esc((document.documentElement.lang === 'en' ? 'Finds' : 'Fundstücke') + ' (' + ((FUND.found && FUND.found().length) || 0) + '/' + (FUND.TOTAL || 30) + ')') + '</button>' : '') + '</div></div>', null, 'kfit');
  { const fb = $('nbfund'); if (fb) fb.onclick = () => { try { FUND.open(); } catch (e) { /* egal */ } }; }
  if (page === 0) $('nbc').appendChild(cycleCanvas());
  $('nbl').onclick = () => nb(nbPage - 1); $('nbr').onclick = () => nb(nbPage + 1);
}
// 28-UEBERLAPP: neue Karten (Gebiet-Kauf, Fundstück) erscheinen, während der Tipp schon steht → Platz regelmäßig neu prüfen
setInterval(() => { if (cur && !el.hidden) try { place(); } catch (e) { /* egal */ } }, 600);
})();
