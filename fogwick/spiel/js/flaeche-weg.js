// Fogwick 1985 – 42-FLAECHE: Rechteck aufziehen beim Entfernen (Straße/Weg, Wasser, Flächen, Deko) wie der Boden bei den Sims (28.12.2026)
// · Maus: drücken, ziehen, loslassen · Finger: einer zieht, zwei verschieben/zoomen · Bildrand rollt mit · Tipp = ein Feld sofort.
// · Danach „Entfernen“ / „Abbrechen“ in der vorhandenen Leiste; Esc und Rechtsklick brechen ab (rechts ziehen schiebt die Karte).
// · Es geht nur weg, was zum Werkzeug gehört. Schutz: SIM.canPaint/wasserSchutz, Brücken nur einzeln, Bäume und Gebäude nie, der Hexenhaus-Garten bleibt.
// · Ein Rückgängig je Zug, 10 Sekunden lang (Geld kommt genau zurück). Hat sich dort schon etwas geändert, wird nichts überschrieben.
// · Bauen genauso: Rechteck ist Voreinstellung bei allen Flächen, Wasser, Beeten und Bäumen; „Pinsel“ für freie Formen.
// Haken: ui.js PLAN (kind, paint, set/start/tiles/commit/flId) und roadWarn; sim.js malListe/terZurueck/dekoWeg/dekoZurueck/flZurueck.
(() => {
'use strict';
const $ = id => document.getElementById(id), en = () => document.documentElement.lang === 'en', L = (d, e) => en() ? e : d, NB = '\u00a0';
const fx = (s, o) => { for (const k in o) s = s.split('{' + k + '}').join(o[k]); return s; }, fmt = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, en() ? ',' : '.');
const safe = (f, d) => { try { return f(); } catch (e) { console.warn('42-FLAECHE', e); return d; } };
const RM = { road_remove: 1, water_fill: 1, fl_ab: 1, deko_ab: 1 }, MAXR = 40, MAXB = 16, UNDO_S = 10, KEY = 'fogwick_rechteck';
const KEIN_DEKO = { baum: 1, talbaum: 1, bahnsteig: 1 };   // Bäume und der Alte Bahnsteig (Kapitel 2) bleiben
const tool = () => window.G && G.tool, istWeg = tp => { const d = window.SIM && SIM.BDEF[tp]; return !!(d && d.paint && d.terr === 3 && tp !== 'road_art' && tp !== 'road_auto'); };
// Bauen: Wasser, Fußwege/Pflaster, Beete, Bäume zeichnet diese Datei; Flächen (Platz, Park, Feld …) bekommen von hier nur die Eingabe, Vorschau/Ausbau/Kauf macht ui.js PLAN.
// Umschalter „Fläche | Pinsel“; Feld- und Fußwege: „Linie | Fläche“ (Voreinstellung Linie). Fahrstraßen bleiben eine Linie.
const AREA = { flowers: 1, baum: 1, pine: 1, bush: 1 }, SPARSE = { baum: 1, pine: 1, bush: 1 };
const eing = tp => { const d = tp && window.SIM && SIM.BDEF[tp]; return !!(d && d.paintObj && d.fl); };
const weg0 = tp => /^road_/.test(tp || '') && tp !== 'road_remove' && istWeg(tp), kannBau = tp => tp === 'pond' || !!AREA[tp] || weg0(tp);
let re = { pinsel: 0, weg: 0 }; try { const v = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; re.pinsel = v.pinsel ? 1 : 0; re.weg = v.weg ? 1 : 0; } catch (e) { /* egal */ }
const pinsel = tp => !RM[tp] && !weg0(tp) && !!re.pinsel;
const hat = tp => !!RM[tp] || (kannBau(tp) && (!weg0(tp) || !!re.weg));
const breit = tp => { const d = eing(tp) && FLAECHE.FLDEF[SIM.BDEF[tp].fl]; return d ? Math.min(3, d.minBreite || 1) : 1; };
const hash = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
const P = { a: null, b: null, r: null, flId: 0, sel: null }; let g = null, live = false, rc = null, U = null;

// ---------- Werkzeug „Deko entfernen“ und Karten im Baumenü ----------
(function reg() { const B = SIM.BDEF; if (B.deko_ab) return; B.deko_ab = { w: 1, h: 1, cost: 0, tier: 0, cat: 'deco', paint: 1, terr: 0, dekoAb: 1 };
  const C = SIM.CATS || G.CATS, deco = C.find(c => c.id === 'deco'), land = C.find(c => c.id === 'land'); if (deco) deco.items.unshift('deko_ab'); if (land) { const i = land.items.indexOf('water_fill'); land.items.splice(i + 1, 0, 'fl_ab'); }
  Object.assign(I18N.de, { s_b_deko_ab: 'Deko entfernen', s_d_deko_ab: 'Rechteck über Bänke, Laternen, Beete … ziehen. Bäume und Häuser bleiben stehen.', s_b_fl_ab: 'Fläche entfernen', s_d_fl_ab: 'Rechteck über Platz, Park, Feld, Weide … ziehen: wird wieder Wiese, halbes Geld zurück.' });
  Object.assign(I18N.en, { s_b_deko_ab: 'Remove decorations', s_d_deko_ab: 'Drag a rectangle over benches, lamps, flower beds … Trees and houses stay.', s_b_fl_ab: 'Remove area', s_d_fl_ab: 'Drag a rectangle over a square, park, field, pasture … It turns back into grass, half the money back.' }); })();
// Vorschaubild: Wiese mit Bank und rotem Kreuz (wie „Fläche abreißen“)
function thumb() { const c = document.createElement('canvas'); c.width = 64; c.height = 34; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const mal = (id, x0, w) => { const a = VIEW_THUMB(id); if (!a) return; const d = a.getContext('2d').getImageData(0, 0, a.width, a.height).data; let l = 1e9, o = 1e9, re = -1, u = -1; for (let j = 0; j < a.height; j++) for (let i = 0; i < a.width; i++) if (d[(j * a.width + i) * 4 + 3] > 20) { l = Math.min(l, i); re = Math.max(re, i); o = Math.min(o, j); u = Math.max(u, j); }
    if (re < 0) return; const bw = re - l + 1, bh = u - o + 1, k = Math.min(w / bw, 32 / bh); x.drawImage(a, l, o, bw, bh, Math.round(x0 + (w - bw * k) / 2), Math.round(33 - bh * k), Math.round(bw * k), Math.round(bh * k)); };   // leerer Rand der Vorschaubilder weg
  safe(() => mal('flowers', 0, 32)); safe(() => mal('bank', 34, 30));
  x.strokeStyle = '#ff5a4a'; x.lineWidth = 3; x.beginPath(); x.moveTo(22, 9); x.lineTo(42, 25); x.moveTo(42, 9); x.lineTo(22, 25); x.stroke(); return c; }
let VIEW_THUMB = () => null;

// ---------- Rechnen: was liegt im Rechteck? ----------
function dekoFest(b) { const d = SIM.DB(b); if (!d || !d.decor || d.cat !== 'deco' || KEIN_DEKO[b.t]) return -1;   // −1 = gehört nicht zum Werkzeug, 1 = geschützt
  return d.fixed || b.moving || !SIM.unlocked(b.x, b.y) || (window.HEXE && HEXE.zone(b.x, b.y)) ? 1 : 0; }
function rechne(tp, a, b, sel) { const mx = RM[tp] ? MAXR : MAXB, lim = (p, q) => Math.max(p - mx + 1, Math.min(p + mx - 1, q)), B = [lim(a[0], b[0]), lim(a[1], b[1])];
  const x0 = Math.min(a[0], B[0]), x1 = Math.max(a[0], B[0]), y0 = Math.min(a[1], B[1]), y1 = Math.max(a[1], B[1]), one = x0 === x1 && y0 === y1, r = { tp, x0, y0, x1, y1, one, tiles: [], rot: [], geld: 0, kost: 0, n: 0, br: 0, hint: '', grund: '' };
  if (tp === 'fl_ab') { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const v = SIM.flAt(x, y); if (v && (!P.flId || v === P.flId)) r.tiles.push([x, y]); }
    if (r.tiles.length) { const q = SIM.flAbriss(x0, y0, x1, y1, { id: P.flId, nurPruefen: 1 }); r.geld = q.erstattung || 0; r.ids = q.betroffen; r.mitN = q.mitEntfernt; for (const m of q.mit || []) r.tiles.push(m); if (r.mitN) r.hint = fx(L('{n} schmale Reste gehen mit', '{n} narrow leftovers go too'), { n: r.mitN }); } r.n = r.tiles.length; return r; }
  if (tp === 'deko_ab') { r.deko = []; let fest = 0; for (const q of SIM.S.b) { const d0 = SIM.BDEF[q.t]; if (!d0 || !d0.decor || q.x > x1 || q.y > y1) continue; const d = SIM.DB(q), w = d.w || 1, h = d.h || 1; if (q.x + w <= x0 || q.y + h <= y0) continue; const f = dekoFest(q); if (f < 0) continue;
      const to = f ? r.rot : r.tiles; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) to.push([q.x + i, q.y + j]); if (f) fest++; else { r.deko.push(q); r.geld += SIM.dekoGeld(q); } }
    r.n = r.deko.length; if (fest) r.hint = fx(L('{n} geschützt – bleibt', '{n} protected – stays'), { n: fest }); return r; }
  const rm = tp === 'road_remove', fill = tp === 'water_fill';
  const w0 = SIM.MW, Lf = []; if (sel) { r.sel = 1; for (const i of sel) Lf.push([i % w0, (i / w0) | 0]); } else for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) Lf.push([x, y]);
  for (const [x, y] of Lf) { const k = SIM.ter(x, y); if (AREA[tp]) { if (SPARSE[tp] && !sel && !(x === a[0] && y === a[1]) && hash(x, y) >= 0.55) continue; if (SIM.canPlace(tp, x, y)) { r.tiles.push([x, y]); r.kost += window.KREATIV && KREATIV.an ? 0 : SIM.BDEF[tp].cost || 0; } else r.rot.push([x, y]); continue; }
    if (rm) { if (!SIM.isRoad(x, y)) continue; if ((k === 6 || k === 7) && !one) { r.br++; r.rot.push([x, y]); continue; } }   // Brücken/Stege nur einzeln
    else if (fill && k !== 2) continue;
    if (SIM.canPaint(tp, x, y)) { r.tiles.push([x, y]); r.kost += SIM.paintCost(tp, x, y) || 0; } else { if (!rm && !fill && tp !== 'pond' && SIM.isRoad(x, y)) continue; r.rot.push([x, y]); if (fill && !r.grund) r.grund = SIM.wasserSchutz(x, y) || ''; } }
  r.n = r.tiles.length; if (r.br) r.hint = r.br === 1 ? L('1 Brückenfeld bleibt (einzeln antippen)', '1 bridge tile stays (tap it on its own)') : fx(L('{n} Brückenfelder bleiben (einzeln antippen)', '{n} bridge tiles stay (tap them one by one)'), { n: r.br });
  else if (r.rot.length) r.hint = r.grund ? t(r.grund) : fx(L('{n} Felder bleiben, wie sie sind', '{n} tiles stay as they are'), { n: r.rot.length });
  if (!RM[tp]) { let bm = 0; for (const [x, y] of r.tiles) bm += SIM.treesAt ? SIM.treesAt(x, y) : 0; if (bm) r.hint = fx(L('fällt {n} Bäume', 'fells {n} trees'), { n: bm }) + (r.hint ? ' · ' + r.hint : ''); }
  return r; }
const nTxt = r => r.tp === 'deko_ab' || SPARSE[r.tp] ? (r.n === 1 ? L('1 Teil', '1 item') : fx(L('{n} Teile', '{n} items'), { n: r.n })) : r.n === 1 ? L('1 Feld', '1 tile') : fx(L('{n} Felder', '{n} tiles'), { n: fmt(r.n) });
const gTxt = r => window.KREATIV && KREATIV.an ? '' : r.geld ? ' · +' + fmt(r.geld) + NB + 'G ' + L('zurück', 'back') : r.kost ? ' · –' + fmt(r.kost) + NB + 'G' : '';
const leer = tp => ({ road_remove: L('Hier liegt kein Weg', 'No road here'), water_fill: L('Hier ist kein Wasser', 'No water here'), fl_ab: L('Hier ist keine Fläche', 'No area here'), deko_ab: L('Hier steht keine Deko', 'No decorations here') })[tp] || L('Hier geht es nicht', 'Not possible here');

// ---------- Ausführen + Rückgängig ----------
function tun(r, danach) { const S = SIM.S, tp = r.tp, g0 = S.gold; if (!r.n) return false; if (r.kost > S.gold) { ui.toast(t('s_no_geldX', { g: Math.ceil(r.kost - S.gold) })); return false; }
  let u = null, n = 0;
  if (tp === 'fl_ab') { const F = FLAECHE, q = { f: {}, z: {}, neu: [], man: {} }; for (const id of r.ids) { q.f[id] = JSON.parse(JSON.stringify(F.get(id))); q.z[id] = F.zellen(id).slice(); const m = S.hofF && S.hofF.man && S.hofF.man[id]; if (m) q.man[id] = m.slice(); }
    const e = SIM.flAbriss(r.x0, r.y0, r.x1, r.y1, { id: P.flId }); if (!e || !e.felder) return false; for (const x of e.geteilt) q.neu.push(...x.neu); n = e.felder + (e.mitEntfernt || 0); q.sig = flSig(q); u = { fl: q }; }
  else if (tp === 'deko_ab') { const D = r.deko.filter(b => S.b.includes(b)); SIM.dekoWeg(D); n = D.length; u = { deko: D }; }
  else { const M = window.WEGE32, vor = r.tiles.map(([x, y]) => [x, y, SIM.ter(x, y), M ? M.at(x, y) : 0]); n = SIM.malListe(tp, r.tiles); if (RM[tp]) u = { ter: vor.slice(0, n), nach: vor.slice(0, n).map(q => SIM.ter(q[0], q[1])) }; }
  if (u && n) { u.geld = S.gold - g0; u.n = n; u.tp = tp; u.S = S; u.bis = performance.now() + UNDO_S * 1000; U = u; undoZeig(); }
  if (n) safe(() => ui.toast((RM[tp] ? L('Entfernt: ', 'Removed: ') : L('Gebaut: ', 'Built: ')) + nTxt(Object.assign({}, r, { n })) + (RM[tp] ? gTxt(r) : ''), true));
  ui.update && ui.update(); danach && danach(); return n; }
const flSig = q => { const F = FLAECHE, o = []; for (const id of Object.keys(q.f).map(Number).concat(q.neu)) { const f = F.get(id); o.push(id + ':' + (f ? f.typ + f.lv + ',' + F.zellen(id).join('.') : '-')); } return o.join('|'); };
const frei = (x, y) => !SIM.ter(x, y) && !(SIM.occ[y * SIM.MW + x] > 0) && !SIM.flAt(x, y);
function undoOk(u) { if (u.ter) return u.ter.every(([x, y], i) => SIM.ter(x, y) === u.nach[i] && !(SIM.occ[y * SIM.MW + x] > 0) && !SIM.flAt(x, y));
  if (u.deko) return u.deko.every(b => { const d = SIM.DB(b); for (let j = 0; j < (d.h || 1); j++) for (let i = 0; i < (d.w || 1); i++) if (!frei(b.x + i, b.y + j)) return false; return true; });
  const q = u.fl, w = SIM.MW, un = new Set(Object.keys(q.f).map(Number).concat(q.neu)); if (flSig(q) !== q.sig) return false; for (const id in q.z) for (const i of q.z[id]) { const v = FLAECHE.FL[i]; if (v ? !un.has(v) : !frei(i % w, (i / w) | 0)) return false; } return true; }
function undo() { const u = U; U = null; undoZeig(); if (!u || u.S !== SIM.S) return false; if (!undoOk(u)) { ui.toast(L('Dort hat sich schon etwas geändert – das bleibt jetzt so.', 'Something has already changed there – it stays as it is.')); return false; }
  if (u.geld > 0 && SIM.S.gold < u.geld) { ui.toast(t('s_no_geldX', { g: Math.ceil(u.geld - SIM.S.gold) })); return false; }
  if (u.ter) SIM.terZurueck(u.ter); else if (u.deko) SIM.dekoZurueck(u.deko); else { SIM.flZurueck(u.fl); const H = SIM.S.hofF; if (H && H.man) for (const id in u.fl.man) if (!H.man[id]) H.man[id] = u.fl.man[id]; }
  if (u.geld) SIM.geldBuchen(-u.geld); safe(() => SIM.sfx('snap')); ui.toast(L('Wieder da.', 'Back again.'), true); neu(); leiste(); ui.update && ui.update(); return true; }
function undoZeig() { let b = $('fwundo'); if (!U) { if (b) b.hidden = true; return; } if (!b) { b = document.createElement('button'); b.id = 'fwundo'; b.type = 'button'; b.onclick = e => { e.stopPropagation(); undo(); }; document.body.appendChild(b); } b.hidden = false; undoTakt(); }
function undoTakt() { const b = $('fwundo'); if (!U || !b) return; const s = Math.ceil((U.bis - performance.now()) / 1000); if (s <= 0 || U.S !== SIM.S) { U = null; b.hidden = true; return; }
  const tx = L('Rückgängig', 'Undo') + ' (' + s + ')'; if (b.textContent !== tx) b.textContent = tx; let top = innerHeight - 8; for (const id of ['tbar', 'place', 'dock']) { const e = $(id); if (!e || e.hidden || getComputedStyle(e).visibility === 'hidden') continue; const q = e.getBoundingClientRect(); if (q.height && q.top > innerHeight * 0.4) top = Math.min(top, q.top); } const bt = Math.round(innerHeight - top + 8) + 'px'; if (b.style.bottom !== bt) b.style.bottom = bt;
  const vis = document.body.classList.contains('ksheet') && innerWidth < 900 ? 'hidden' : ''; if (b.style.visibility !== vis) b.style.visibility = vis; }

const neu = () => { P.r = P.a ? rechne(tool(), P.a, P.b, P.sel) : null; };
function weg() { P.a = P.b = P.r = P.sel = null; g = null; if (eing(tool()) && window.PLAN) PLAN.leer(); leiste(); }   // Auswahl verwerfen, Werkzeug bleibt
function ausf(r) { const tp = r.tp; if (!r.n) return; const los = () => { const fid = P.flId; tun(r); weg(); if (tool() !== tp) { ui._bm.pickTool(tp); P.flId = fid; } leiste(); };
  if (tp === 'road_remove' && ui.roadWarn) return ui.roadWarn(r.tiles, los); los(); }
function commit() { const tp = tool(); if (!P.a || !hat(tp)) return; ausf(rechne(tp, P.a, P.b, P.sel)); }
function set(a, b) { P.a = a.slice(); P.b = (b || a).slice(); P.sel = null; P.r = rechne(tool(), P.a, P.b); leiste(); }

// ---------- Eingabe ----------
const tileAt = (cx, cy) => { const v = G.view, r = $('game').getBoundingClientRect(), sx = (cx - r.left) * v.VW / r.width + v.cam.x - v.OX, sy = (cy - r.top) * v.VH / r.height + v.cam.y - v.OY; return [Math.max(0, Math.min(SIM.MW - 1, Math.floor((sy + sx / 2) / 16))), Math.max(0, Math.min(SIM.MH - 1, Math.floor((sy - sx / 2) / 16)))]; };
const offen = tp => eing(tp) ? !!(window.PLAN && PLAN.start) : !!P.a, merk = tp => eing(tp) ? [PLAN.start, PLAN.cur, PLAN.sel] : [P.a, P.b, P.sel];
const zeig = (tp, a, b, sel) => { if (eing(tp)) { if (a) PLAN.ziehen(a, b, sel); else PLAN.leer(); leiste(); return; } P.a = a; P.b = b; P.sel = sel || null; neu(); leiste(); };
addEventListener('pointerdown', e => { const tp = tool(); if (!(hat(tp) || eing(tp)) || e.target.id !== 'game' || (e.button && e.button !== 0)) return; live = true;
  if (g && g.id !== e.pointerId) { const v = g.vor; if (g.zug) zeig(tp, v[0], v[1], v[2]); g = null; leiste(); return; }   // zweiter Finger: Karte verschieben/zoomen (render.js), Auswahl von vorher bleibt
  if (!e.isPrimary) return; const t0 = tileAt(e.clientX, e.clientY); g = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, t: t0, zug: false, vor: merk(tp), tp, griff: eing(tp) ? PLAN.griff(t0, e.pointerType === 'mouse') : null }; }, true);
addEventListener('pointermove', e => { if (!g || e.pointerId !== g.id) return; g.x = e.clientX; g.y = e.clientY; if (tool() !== g.tp) { g = null; return; }
  if (!g.zug) { if (Math.hypot(g.x - g.sx, g.y - g.sy) < 9) return; g.zug = true; g.l = null; if (pinsel(g.tp)) { g.sel = new Set(g.vor[2] || []); strich(g.t); } } zieh(); }, true);
// Pinsel: Felder unter dem Zeiger sammeln (bei Flächen mit Mindestbreite 2/3 Felder breit), ohne Lücken bei schnellen Zügen
function strich(n) { const w = SIM.MW, b = breit(g.tp); let [x, y] = g.l || n; for (let k = 0; k < 200; k++) { for (let j = 0; j < b; j++) for (let i = 0; i < b; i++) if (x + i < w && y + j < SIM.MH) g.sel.add((y + j) * w + x + i); if (x === n[0] && y === n[1]) break; if (x !== n[0] && Math.abs(n[0] - x) >= Math.abs(n[1] - y)) x += Math.sign(n[0] - x); else y += Math.sign(n[1] - y); } g.l = n; }
function zieh() { const n = tileAt(g.x, g.y); if (g.n && n[0] === g.n[0] && n[1] === g.n[1]) return; g.n = n;
  if (g.sel) { strich(n); return zeig(g.tp, g.vor[0] && g.vor[2] ? g.vor[0] : g.t, n, g.sel); }
  if (g.griff === 'start') return zeig(g.tp, n, g.vor[1]); zeig(g.tp, g.griff ? g.vor[0] : g.t, n); }
const ende = () => setTimeout(() => { if (!g) live = false; }, 0);
addEventListener('pointerup', e => { if (!g) return ende(); if (e.pointerId !== g.id) return; const tp = g.tp; if (g.zug && tool() === tp) { g.x = e.clientX; g.y = e.clientY; zieh(); }   /* schneller Zug: Loslass-Punkt zählt */ const q = g; g = null; ende(); if (tool() !== tp) return;
  if (eing(tp)) { if (!q.zug) { if (pinsel(tp)) { g = q; q.sel = new Set(q.vor[2] || []); strich(q.t); g = null; zeig(tp, q.t, q.t, q.sel); } else PLAN.tipp(q.t); } leiste(); return; }
  if (q.zug) { if (!P.r || !P.r.n) { ui.toast(P.r && P.r.hint || leer(tp)); weg(); } else leiste(); return; }
  if (pinsel(tp) && !RM[tp]) { g = q; q.sel = new Set(q.vor[2] || []); strich(q.t); g = null; return zeig(tp, q.t, q.t, q.sel); }
  if (P.a) return weg();   // Tipp daneben = Auswahl weg
  const r = rechne(tp, q.t, q.t); if (!r.n) return ui.toast(r.grund ? t(r.grund) : r.hint || leer(tp)); if (RM[tp]) ausf(r); else set(q.t); }, true);
addEventListener('pointercancel', e => { if (g && e.pointerId === g.id) { const v = g.vor; if (g.zug) zeig(g.tp, v[0], v[1], v[2]); g = null; leiste(); } ende(); }, true);
addEventListener('mousedown', e => { if (e.button !== 2 || !(hat(tool()) || eing(tool())) || e.target.id !== 'game') { rc = null; return; } if (g) { rc = null; weg(); return; } rc = [e.clientX, e.clientY]; }, true);
addEventListener('mouseup', e => { if (e.button !== 2 || !rc) return; const d = Math.hypot(e.clientX - rc[0], e.clientY - rc[1]); rc = null; const tp = tool(); if (d > 6 || !(hat(tp) || eing(tp))) return; if (offen(tp)) weg(); else ui.endPlacing(); }, true);
addEventListener('keydown', e => { const tp = tool(); if (e.key !== 'Escape' || !(hat(tp) || eing(tp)) || !(offen(tp) || g) || (ui.open && ui.open !== 'build')) return; e.preventDefault(); e.stopImmediatePropagation(); weg(); }, true);
addEventListener('click', e => { const tp = tool(); if (((P.a && hat(tp)) || (eing(tp) && PLAN.tiles.length)) && e.target && e.target.id === 'tbdone') { e.preventDefault(); e.stopImmediatePropagation(); weg(); } }, true);

// ---------- Leiste ----------
const BILD = {}; function bild(k) { if (BILD[k]) return BILD[k]; const c = document.createElement('canvas'); c.width = 14; c.height = 12; const x = c.getContext('2d'), p = (a, b, w, h, f) => { x.fillStyle = f; x.fillRect(a, b, w, h); };   // gezeichnete Zeichen im Pixelstil
  if (k === 'flaeche') { p(1, 1, 12, 10, '#5a3414'); p(2, 2, 10, 8, '#9bd46a'); p(5, 2, 1, 8, '#5f9a3e'); p(9, 2, 1, 8, '#5f9a3e'); p(2, 5, 10, 1, '#5f9a3e'); p(0, 0, 3, 3, '#ffd84a'); p(11, 9, 3, 3, '#ffd84a'); }
  else if (k === 'linie') { p(0, 8, 4, 4, '#ffd84a'); for (let i = 0; i < 7; i++) p(3 + i, 8 - i, 3, 3, '#a07a4a'); p(10, 0, 4, 4, '#ffd84a'); }
  else { for (let i = 0; i < 6; i++) p(7 + i, 5 - i, 2, 2, '#a5682e'); p(5, 5, 4, 3, '#c8ccd4'); p(2, 7, 5, 4, '#5f9a3e'); p(1, 9, 3, 2, '#9bd46a'); }
  return (BILD[k] = '<img alt="" src="' + c.toDataURL() + '">'); }
// Schild und Hinweis für Flächen (ui.js PLAN)
function schild(R, typ) { const kf = FLAECHE.FLDEF[typ].kostenFeld || 0, kr = window.KREATIV && KREATIV.an, z = typ === 'markt' ? '' : ' (' + R.text + ')', a = R.erlaubt + R.zuTeuer.length; if (R.zuTeuer.length && !kr) return fx(L('{n} Felder · {k}\u00a0G – es fehlen {g}\u00a0G', '{n} tiles · {k}\u00a0G – {g}\u00a0G short'), { n: a, k: fmt(a * kf), g: fmt(Math.ceil(a * kf - SIM.S.gold)) });
  return (R.erlaubt ? '+' + (R.erlaubt === 1 ? L('1 Feld', '1 tile') : fx(L('{n} Felder', '{n} tiles'), { n: fmt(R.erlaubt) })) + (kr ? '' : ' · –' + fmt(R.kosten) + NB + 'G') : L('keine neuen Felder', 'no new tiles')) + z; }
const hinweis = tp => pinsel(tp) ? (matchMedia('(pointer:coarse)').matches ? L('Mit dem Pinsel malen · zwei Finger: Karte', 'Paint with the brush · two fingers: map') : L('Mit dem Pinsel malen · rechte Maustaste: Karte', 'Paint with the brush · right button: map')) : matchMedia('(pointer:coarse)').matches ? L('Fläche aufziehen, auch über die alte · zwei Finger: Karte', 'Drag an area, also across the old one · two fingers: map') : L('Fläche aufziehen, auch über die alte · rechte Maustaste: Karte', 'Drag an area, also across the old one · right button: map');
function leiste() { const tb = $('tbar'), tp = tool(), done = $('tbdone'); if (!tb || !done) return; let b = $('fwok'), m = $('fwmod');
  if (!b) { b = document.createElement('button'); b.id = 'fwok'; b.type = 'button'; b.className = 'pri'; b.hidden = true; b.onclick = e => { e.stopPropagation(); commit(); }; done.before(b); }
  if (!m) { m = document.createElement('button'); m.id = 'fwmod'; m.type = 'button'; m.className = 'ghost'; m.hidden = true; m.onclick = e => { e.stopPropagation(); const tp2 = tool(); if (!(kannBau(tp2) || eing(tp2))) return; if (hat(tp2) || eing(tp2)) weg(); else if (window.PLAN && PLAN.start) PLAN.leer(); const k = weg0(tp2) ? 'weg' : 'pinsel'; re[k] = re[k] ? 0 : 1; try { localStorage.setItem(KEY, JSON.stringify(re)); } catch (er) { /* egal */ } leiste(); }; b.before(m); }
  const an = !tb.hidden && hat(tp), fl = !tb.hidden && eing(tp), kb = !tb.hidden && (kannBau(tp) || fl); m.hidden = !kb;
  if (kb) { const fw = weg0(tp), z = fw ? !!re.weg : !!re.pinsel, h = '<i class="' + (z ? '' : 'on') + '">' + (fw ? bild('linie') + L('Linie', 'Line') : bild('flaeche') + L('Fläche', 'Area')) + '</i><i class="' + (z ? 'on' : '') + '">' + (fw ? bild('flaeche') + L('Fläche', 'Area') : bild('pinsel') + L('Pinsel', 'Brush')) + '</i>'; if (m._h !== h) { m._h = h; m.innerHTML = h; } }
  tb.classList.toggle('fwfl', fl);
  if (fl) { b.hidden = true; b._an = 1; const o = PLAN.tiles.length > 0, dt = o ? L('Abbrechen', 'Cancel') : L('Fertig', 'Done'); if (done.textContent !== dt) done.textContent = dt; done.classList.toggle('pri', !o); done.classList.toggle('ghost', o); tb.classList.remove('fw'); return; }
  tb.classList.toggle('fw', an); if (!an) { b.hidden = true; if (b._an) { b._an = 0; done.textContent = L('Fertig', 'Done'); done.classList.add('pri'); done.classList.remove('ghost'); } return; } b._an = 1;
  const r = P.r, ok = !!(P.a && r && r.n && !g); b.hidden = !P.a; b.disabled = !ok || r.kost > SIM.S.gold;
  if (P.a && r) { const w = tp === 'water_fill' ? t('s_wk_fillBtn') : tp === 'pond' ? L('Graben', 'Dig') : RM[tp] ? L('Entfernen', 'Remove') : L('Bauen', 'Build'), tx = w + ' (' + fmt(r.n) + ')'; if (b.textContent !== tx) b.textContent = tx; }
  const dt = P.a ? L('Abbrechen', 'Cancel') : L('Fertig', 'Done'); if (done.textContent !== dt) done.textContent = dt; done.classList.toggle('pri', !P.a); done.classList.toggle('ghost', !!P.a);
  const h = $('tbhint'), tch = matchMedia('(pointer:coarse)').matches, x = P.a && r ? (r.kost > SIM.S.gold ? t('s_no_geldX', { g: fmt(Math.ceil(r.kost - SIM.S.gold)) }) : r.n ? nTxt(r) + gTxt(r) + (r.hint ? ' · ' + r.hint : '') : r.hint || leer(tp)) : RM[tp] ? (tch ? L('Rechteck ziehen oder antippen · zwei Finger: Karte', 'Drag a rectangle or tap · two fingers: map') : L('Rechteck ziehen oder anklicken · rechte Maustaste: Karte', 'Drag a rectangle or click · right button: map')) : hinweis(tp);
  if (h && h.textContent !== x) h.textContent = x; }
const st = document.createElement('style'); st.textContent = '#fwpv{position:fixed;inset:0;pointer-events:none;z-index:15}#fwpv[hidden],#fwok[hidden],#fwmod[hidden],#fwundo[hidden]{display:none!important}#fwpv canvas{position:absolute;left:0;top:0;width:100%;height:100%}' +
  '#fwpv b{position:absolute;left:0;top:0;padding:2px 9px;font-weight:400;font-size:18px;line-height:1.15;color:#7a1a10;background:#fff1e6;border:2px solid #b0301e;border-radius:8px;box-shadow:0 2px 0 rgba(60,16,8,.35);white-space:nowrap}#fwpv.bau b{color:#1f5a1c;background:#eaf7dc;border-color:#3f8a3a}' +
  '#fwundo{position:fixed;left:50%;transform:translateX(-50%);z-index:21;min-height:44px;padding:4px 16px;font:inherit;font-size:17px;color:#3a2210;background:linear-gradient(#ffe9a6,#f3c65a);border:3px solid #8a5228;border-radius:12px;box-shadow:0 0 0 2px #5a3414,0 4px 10px rgba(40,20,0,.4);white-space:nowrap;cursor:pointer}' +
  '#tbar.fw #tbhint{white-space:normal}#fwmod i,#tbar button#fwok{white-space:nowrap}@media (min-width:600px){#tbar:not(.fwfl):has(#fwmod:not([hidden])),#tbar.fw{width:max-content!important}#tbar:not(.fwfl):has(#fwmod:not([hidden])) button,#tbar.fw button{flex:none!important;width:auto!important;padding-left:12px!important;padding-right:12px!important}#tbar.fw .txt{flex:0 1 auto!important;max-width:240px!important}}#sheet .fwwarn{padding-right:52px}@media (min-width:600px){#tbar.fwfl{flex-wrap:wrap!important;width:min(620px,92vw)!important;justify-content:flex-end}#tbar.fwfl img#tbimg{flex:none}#tbar.fwfl .txt{flex:1 1 calc(100% - 60px)!important;max-width:none!important;}#tbar.fwfl .txt small{display:none}#tbar.fwfl #fldok{flex:1 1 auto!important}}#fwmod{display:inline-flex!important;gap:3px;padding:3px!important;align-items:stretch}#fwmod img{width:21px!important;height:18px!important;margin-right:5px;image-rendering:pixelated;flex:none;background:none!important;border:0!important}#fwmod i{font-style:normal;display:flex;align-items:center;justify-content:center;flex:1 1 auto;padding:3px 8px;border-radius:6px;opacity:.75}#fwmod i.on{background:#e8c878;color:#3a2408;opacity:1}#tbar button#fwok,#tbar button#fwmod{min-height:44px}';
document.head.appendChild(st);

// ---------- Vorschau: Rechteck blass, betroffene Felder kräftig, Geschütztes schraffiert, Schild am Zeiger ----------
const pv = document.createElement('div'); pv.id = 'fwpv'; pv.hidden = true; pv.innerHTML = '<canvas></canvas><b></b>'; document.body.appendChild(pv); const cv = pv.firstChild, cx = cv.getContext('2d'), sch = pv.lastChild; let sig = '', pat = null;
const muster = () => { if (pat) return pat; const k = document.createElement('canvas'); k.width = k.height = 8; const q = k.getContext('2d'); q.fillStyle = 'rgba(255,240,214,.45)'; q.fillRect(0, 0, 8, 8); q.strokeStyle = 'rgba(90,60,30,.65)'; q.lineWidth = 2; q.beginPath(); for (let i = -8; i <= 16; i += 8) { q.moveTo(i, 8); q.lineTo(i + 8, 0); } q.stroke(); return (pat = cx.createPattern(k, 'repeat')); };
function zeichne() { const r = P.r; if (!P.a || !r || !G.clientOf) { if (!pv.hidden) { pv.hidden = true; sig = ''; } return; }
  const o = G.clientOf(0, 0, 0), ax = G.clientOf(16, 0, 0), ay = G.clientOf(0, 16, 0), dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr), s = [o, ax, ay].map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join() + W + 'x' + H + '|' + [r.tp, r.sel ? r.tiles.join('.') : '', r.x0, r.y0, r.x1, r.y1, r.n, r.rot.length, r.geld, r.kost, en(), g ? 1 : 0].join();
  pv.hidden = false; if (s === sig) return; sig = s; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } const bau = !RM[r.tp]; pv.className = bau ? 'bau' : '';
  const Q = (x, y) => [(o[0] + x * (ax[0] - o[0]) + y * (ay[0] - o[0])) * dpr, (o[1] + x * (ax[1] - o[1]) + y * (ay[1] - o[1])) * dpr], quad = (p, x, y, w, h) => { const c = [Q(x, y), Q(x + w, y), Q(x + w, y + h), Q(x, y + h)]; p.moveTo(...c[0]); for (let i = 1; i < 4; i++) p.lineTo(...c[i]); p.closePath(); };
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, H); cx.lineJoin = 'round'; const al = new Path2D(), vo = new Path2D(), fe = new Path2D(), w = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1; if (!r.sel) quad(al, r.x0, r.y0, w, h); for (const [x, y] of r.tiles) quad(vo, x, y, 1, 1); for (const [x, y] of r.rot) quad(fe, x, y, 1, 1);
  cx.fillStyle = bau ? 'rgba(190,240,150,.16)' : 'rgba(255,150,130,.18)'; cx.fill(al); cx.fillStyle = bau ? 'rgba(130,215,90,.5)' : 'rgba(226,58,36,.58)'; cx.fill(vo); cx.strokeStyle = bau ? 'rgba(31,90,28,.55)' : 'rgba(110,20,10,.6)'; cx.lineWidth = r.sel ? 3 * dpr : dpr; cx.stroke(vo); if (r.rot.length) { cx.fillStyle = muster(); cx.fill(fe); }
  cx.lineWidth = 5 * dpr; cx.strokeStyle = bau ? '#1f5a1c' : '#7a1a10'; cx.stroke(al); cx.lineWidth = 2 * dpr; cx.strokeStyle = bau ? '#c9f59a' : '#ffc9bd'; cx.stroke(al);
  sch.textContent = nTxt(r) + gTxt(r); const e = Q(P.b[0] + 0.5, P.b[1] + 0.5), bw = sch.offsetWidth, bh = sch.offsetHeight, tb = $('tbar'), un = tb && !tb.hidden ? tb.getBoundingClientRect().top : innerHeight, ub = $('fwundo'), un2 = ub && !ub.hidden ? Math.min(un, ub.getBoundingClientRect().top) : un;
  sch.style.transform = 'translate(' + Math.round(Math.max(6, Math.min(innerWidth - bw - 6, e[0] / dpr - bw / 2))) + 'px,' + Math.round(Math.max(96, Math.min(un2 - bh - 8, e[1] / dpr - bh - 34))) + 'px)'; }
let lt = 0; function takt(ts) { const dt = Math.min(0.05, (ts - lt) / 1000 || 0); lt = ts; if (window.G && G.S && G.view) { const tp = tool();
    if (P.flId && tp !== 'fl_ab') P.flId = 0; if (P.a && (!hat(tp) || (P.r && P.r.tp !== tp && !g))) { P.a = P.b = P.r = P.sel = null; g = null; leiste(); }
    if (g && g.zug) { const tb = $('tbar'), un = tb && !tb.hidden ? tb.getBoundingClientRect().top : innerHeight, k = (v, b, v0) => { const Z = Math.min(44, b * 0.09); return v < Z && v < v0 - 20 ? -Math.min(1, (Z - v) / Z) : v > b - Z && v > v0 + 20 ? Math.min(1, (v - b + Z) / Z) : 0; }, kx = k(g.x, innerWidth, g.sx), ky = k(g.y, un, g.sy); if (kx || ky) { const v = G.view, q = $('game').getBoundingClientRect(), sp = 460 * dt; v.cam.x = Math.max(0, Math.min(Math.max(0, v.W - v.VW), v.cam.x + kx * sp * v.VW / q.width)); v.cam.y = Math.max(0, Math.min(Math.max(0, v.H - v.VH), v.cam.y + ky * sp * v.VH / q.height)); zieh(); } }   // Bildrand rollt mit
    zeichne(); } requestAnimationFrame(takt); }
requestAnimationFrame(takt);
setInterval(() => { if (!window.G || !G.S) return; if (P.a && !g && hat(tool())) neu(); leiste(); undoTakt(); }, 250);

window.FWEG = { hat, eing, schild, hinweis, pinsel, set, commit, undo, weg, thumb: f => { VIEW_THUMB = f; return thumb(); }, rechne, get live() { return live; }, get start() { return P.a; }, get tiles() { return P.r ? P.r.tiles : []; }, get r() { return P.r; }, get kannUndo() { return !!U; }, set flId(v) { P.flId = v || 0; } };
})();
