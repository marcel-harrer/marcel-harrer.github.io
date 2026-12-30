// Fogwick – 32-WEG: Straßen- und Wege-Arten (Logik + Bau-Leiste). Grafik und Werte-Tabelle: js/art-wege32.js (W32ARTEN).
// Gespeichert wird nur S.wegA = { Feld-Index: Art-Kennzahl } – alte Stände haben nichts davon, dort bleibt jede Straße genau wie sie ist
// (Asphalt = Gelände Straße ohne Eintrag, Feldweg = Gelände Feldweg ohne Eintrag).
// Fahrstraßen-Arten liegen auf Gelände „Straße“ (Autos, Bus, Lieferwagen, Kreuzungen wie bisher), Fußweg-Arten auf Gelände „Feldweg“ (verkehr.js sperrt sie für Fahrzeuge).
// Haken in fremden Dateien (Marker 32-WEG): sim.js (canPaint, paintCost, paint, roadPlan/buildRoad, wegSelbst, findPath, calcFx), verkehr.js (Sperre + Tempo), ui.js (Planen-Werkzeug).
(() => {
'use strict';
const TAB = window.W32ARTEN; if (!TAB || !window.SIM) { console.warn('wege32: W32ARTEN/SIM fehlt'); return; }
const { ARTEN, BYC } = TAB, BYID = {}; for (const a of ARTEN) BYID[a.id] = a;
const en = () => document.documentElement.lang === 'en', L = (d, e) => en() ? e : d, nm = a => (en() ? a.en : a.de)[0], ds = a => (en() ? a.en : a.de)[1];
const $ = id => document.getElementById(id), esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmt = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, en() ? ',' : '.');
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };

// ---------- gemerkte Wahl (Gerät) ----------
const LS = { tool: 'fogwick_w32tool', haus: 'fogwick_w32haus' };
const lies = (k, d) => { try { const v = localStorage.getItem(k); return v && BYID[v] ? v : d; } catch (e) { return d; } };
let wahlTool = lies(LS.tool, 'kopf'), wahlHaus = lies(LS.haus, 'feldweg');
const artTool = () => BYID[wahlTool], artHaus = () => BYID[wahlHaus];

// ---------- Ebene: Art je Feld ----------
let MW = SIM.MW, MH = SIM.MH, LA = new Uint8Array(MW * MH), lastS = null, ver = 0, terV = -1, fussF = null, fxL = null, fxV = -1;
function rebuild() { const S = SIM.S; lastS = S; MW = SIM.MW; MH = SIM.MH; if (LA.length !== MW * MH) LA = new Uint8Array(MW * MH); else LA.fill(0);
  if (!S) return; const m = S.wegA; if (!m || typeof m !== 'object') return; const ter = SIM.terrain;
  for (const k in m) { const i = +k, c = m[k] | 0, a = BYC[c]; if (!a || !(i >= 0 && i < LA.length)) { delete m[k]; continue; } const t = ter ? ter[i] : (a.fahr ? 4 : 3); if (t !== (a.fahr ? 4 : 3)) { delete m[k]; continue; } LA[i] = c; }
  ver++; fussF = null; }
const chk = () => { if (SIM.S !== lastS) rebuild(); };
const at = (i, j) => { if (SIM.S !== lastS) rebuild(); return i < 0 || j < 0 || i >= MW || j >= MH ? 0 : LA[j * MW + i]; };
function setz(x, y, c) { chk(); const S = SIM.S; if (!S) return; const i = y * MW + x; if ((LA[i] | 0) === (c | 0)) return; if (c) { (S.wegA || (S.wegA = {}))[i] = c; LA[i] = c; } else { LA[i] = 0; if (S.wegA) delete S.wegA[i]; } ver++; fussF = null; }
// Gelände anders als gespeichert (fremder Code setzt Gelände direkt, z. B. roadLoss) → Eintrag still verwerfen
setInterval(() => { try { const tv = SIM.terVer; if (tv !== terV) { terV = tv; rebuild(); } } catch (e) { /* egal */ } }, 1000);

// ---------- Werkzeuge ----------
const zielArt = tp => /^road_w_/.test(tp) ? BYID[tp.slice(7)] || null : tp === 'road_street' ? BYID.asphalt : tp === 'road_dirt' ? BYID.feldweg : tp === 'road_art' ? artTool() : tp === 'road_auto' ? artHaus() : null;
function anders(tp, x, y) { const a = zielArt(tp); if (!a || x < 0 || y < 0 || x >= MW || y >= MH) return false; const t = SIM.ter(x, y); if (t !== (a.fahr ? 4 : 3)) return false; return at(x, y) !== a.code; }
function gesetzt(tp, x, y, nt) { const a = zielArt(tp); if (a && nt === (a.fahr ? 4 : 3)) setz(x, y, a.code); else if (nt !== 3 && nt !== 4) setz(x, y, 0); else if (!a) setz(x, y, 0); }
function kosten(tp, x, y, cur, nt) { const a = zielArt(tp) || BYID.asphalt; const umbau = (cur === 3 || cur === 4 || cur === 5) && cur !== 2; return umbau ? Math.max(1, Math.round(a.cost * 0.75)) : a.cost; }
const reg = () => { const B = SIM.BDEF; if (!B || B.road_art) return;
  const mk = f => ({ w: 1, h: 1, tier: 0, paint: 1, wa: 1, get terr() { return f().fahr ? 4 : 3; }, get cost() { return f().cost; } });
  B.road_art = mk(artTool); B.road_auto = mk(artHaus);   // road_art: nur noch Umwandeln-Werkzeug der Weg-Karte (nicht im Menü)
  // 32-WEG: jede Art als eigene Karte im Reiter „Straßen“: erst Fahrstraßen (Asphalt = road_street), dann Fußwege (Feldweg = road_dirt)
  for (const a of ARTEN) if (a.code) B['road_w_' + a.id] = { w: 1, h: 1, tier: 0, cat: 'roads', paint: 1, wa: 1, w32: a.id, terr: a.fahr ? 4 : 3, cost: a.cost };
  const GC = window.G || {}, R = (SIM.CATS || GC.CATS || []).find(c => c.id === 'roads');
  if (R) { const rest = R.items.filter(t => !/^road_(street|dirt|art|remove|w_)/.test(t)); R.items.length = 0; R.items.push('road_remove', 'road_street', ...ARTEN.filter(a => a.fahr && a.code).map(a => 'road_w_' + a.id), 'road_dirt', ...ARTEN.filter(a => !a.fahr && a.code).map(a => 'road_w_' + a.id), ...rest); }
  const BO = SIM.BORDER || GC.BORDER; if (BO) for (const t of R ? R.items : []) if (!BO.includes(t)) BO.push(t); };
reg();
// Fußgänger-Kosten je Feld (Faktor auf sim.js-Wegsuche), Autos-Tempo, Wirkung
function fussK() { chk(); if (fussF && fussF.length === MW * MH) return fussF; const f = new Float32Array(MW * MH).fill(1); for (let i = 0; i < LA.length; i++) if (LA[i]) { const a = BYC[LA[i]]; f[i] = a.fahr ? a.fuss / 0.62 : a.fuss; } return (fussF = f); }   // Asphalt-Grundwert 0,5 in sim.js ≙ 0,62
const nurFuss = (x, y) => { const c = at(x, y); return !!(c && !BYC[c].fahr); };
const tempoF = f => { if (SIM.S !== lastS) rebuild(); const c = LA[f]; return c ? BYC[c].tempo : 1; };
function fxQuellen() { chk(); if (fxL && fxV === ver) return fxL; fxV = ver; fxL = []; for (let i = 0; i < LA.length; i++) { const a = BYC[LA[i]]; if (a && (a.P || a.L)) fxL.push({ x: i % MW, y: (i / MW) | 0, r: 1, P: a.P, L: a.L }); } return fxL; }

// ---------- Texte ----------
try { const I = window.I18N; for (const a of ARTEN) if (a.code) { I.de['s_b_road_w_' + a.id] = a.de[0]; I.de['s_d_road_w_' + a.id] = a.de[1]; I.en['s_b_road_w_' + a.id] = a.en[0]; I.en['s_d_road_w_' + a.id] = a.en[1]; } } catch (e) { /* ohne I18N */ }
try { const I = window.I18N; Object.assign(I.de, { s_b_road_art: 'Wege & Pflaster', s_d_road_art: '21 Straßen- und Wege-Arten: Pflaster, Kies, Allee, Promenade … Über alte Wege gezogen, werden sie umgewandelt.' });
  Object.assign(I.en, { s_b_road_art: 'Roads & paving', s_d_road_art: '21 road and path styles: cobbles, gravel, avenue, promenade … Drag over old roads to convert them.' }); } catch (e) { /* ohne I18N */ }

// ---------- Vorschaubilder (einmal je Art) ----------
const TH = {};
function thumbCv(a, w, h) { w = w || 64; h = h || 34; const A = window.WART, GR = window.W32GROUND; const c = document.createElement('canvas'); c.width = w; c.height = h; if (!A || !GR) return c;
  const x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data, T = a.fahr ? 4 : 3, terr = (i, j) => (j === 1 ? T : 0), SUN = A.SUN || [0.35, -0.55, 0.76];
  GR.probe((i, j) => (j === 1 ? a.code : 0)); const hs = new Float32Array(w * h), al = new Float32Array(w * h * 3), ok = new Uint8Array(w * h);
  try { for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const sx = i - w / 2, sy = y - 1; if (Math.abs(sx) / (w / 2) + Math.abs(sy - h / 2 + 1) / (h / 2 - 1) > 1) continue; const X = 16 + sy + sx / 2, Y = 16 + sy - sx / 2, g = A.ground(X, Y, i, y, terr), k = y * w + i; ok[k] = 1; hs[k] = g.h; al[k * 3] = g.c[0]; al[k * 3 + 1] = g.c[1]; al[k * 3 + 2] = g.c[2]; } }
  finally { GR.probe(null); }
  const amb = [0.46, 0.49, 0.58], sun = [1.62, 1.5, 1.3];
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const k = y * w + i; if (!ok[k]) continue; const hl = i > 0 && ok[k - 1] ? hs[k - 1] : hs[k], hr = i < w - 1 && ok[k + 1] ? hs[k + 1] : hs[k], hu = y > 0 && ok[k - w] ? hs[k - w] : hs[k], hd = y < h - 1 && ok[k + w] ? hs[k + w] : hs[k];
    const ga = (hr - hl) * 0.5, gb = (hd - hu) * 0.5, hX = ga + gb / 2, hY = gb / 2 - ga, ln = Math.hypot(hX, hY, 1), n0 = -hX / ln, n1 = -hY / ln, n2 = 1 / ln, nl = Math.max(0, n0 * SUN[0] + n1 * SUN[1] + n2 * SUN[2]), sk = 0.55 + 0.45 * n2, o = k * 4;
    for (let q = 0; q < 3; q++) { const v = al[k * 3 + q] * (amb[q] * sk + sun[q] * nl) * 1.25; d[o + q] = 255 * Math.pow(1 - Math.exp(-v), 1 / 2.2); } d[o + 3] = 255; }
  x.putImageData(im, 0, 0); return c; }
const thumb = id => TH[id] || (TH[id] = safe(() => thumbCv(BYID[id]).toDataURL(), ''));
// Bild für das Baumenü (road_art) – render.js-Vorschau würde die Karte lesen
const thumbHook = () => { const G = window.G; if (!G || typeof G.thumb !== 'function') return setTimeout(thumbHook, 300); if (G._w32th) return; G._w32th = 1; const o = G.thumb;
  G.thumb = function (id) { if (/^road_w_/.test(id) && BYID[id.slice(7)]) { const c = safe(() => thumbCv(BYID[id.slice(7)]), null); if (c) return c; } if (id === 'road_art') { const c = safe(() => thumbCv(BYID.kopf), null); if (c) return c; } return o.apply(this, arguments); }; };
thumbHook();

// ---------- Baumenü (baumenu.js): Zwischen-Überschriften, Kennzeichen Auto/Fußgänger, Antippen = sofort bauen, Stichwörter ----------
const artVon = id => id === 'road_street' ? BYID.asphalt : id === 'road_dirt' ? BYID.feldweg : /^road_w_/.test(id) ? BYID[id.slice(7)] : null;
const ICO = {}; function ico(k) { if (ICO[k]) return ICO[k]; const c = document.createElement('canvas'); c.width = 13; c.height = 11; const g = c.getContext('2d'), P = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  if (k === 'auto') { P(3, 2, 7, 1, '#2c3a52'); P(2, 3, 9, 2, '#3f6fa8'); P(4, 3, 2, 2, '#bfe0f2'); P(7, 3, 2, 2, '#bfe0f2'); P(0, 5, 13, 3, '#3f6fa8'); P(0, 5, 1, 1, '#f2d36a'); P(12, 6, 1, 1, '#c9302a'); P(0, 8, 13, 1, '#2c3a52'); P(2, 8, 3, 3, '#1c1c22'); P(8, 8, 3, 3, '#1c1c22'); P(3, 9, 1, 1, '#9aa2a8'); P(9, 9, 1, 1, '#9aa2a8'); }
  else { P(5, 0, 3, 3, '#d9a07a'); P(5, 0, 3, 1, '#5a3a22'); P(4, 3, 5, 4, '#3f8a3a'); P(3, 4, 1, 3, '#d9a07a'); P(9, 4, 1, 3, '#d9a07a'); P(4, 7, 2, 3, '#2c3a52'); P(7, 7, 2, 2, '#2c3a52'); P(8, 9, 2, 1, '#2c3a52'); P(3, 10, 3, 1, '#4a2e1c'); P(8, 10, 3, 1, '#4a2e1c'); }
  return (ICO[k] = c.toDataURL()); }
function badge(id) { const a = artVon(id); if (!a) return ''; const z = a.id === 'feldweg'; return '<span class="w32k ' + (a.fahr || z ? 'f' : 'p') + '"><img alt="" src="' + ico(a.fahr || z ? 'auto' : 'fuss') + '">' + esc(a.fahr ? L('Fahrstraße', 'Road') : z ? L('Zufahrt', 'Driveway') : L('nur Fußweg', 'Footpath')) + '</span>'; }
function kopf(id, vor) { const a = artVon(id), b = vor ? artVon(vor) : null; if (!a) return ''; const ga = a.fahr || a.id === 'feldweg' ? 1 : 0; if (a.id === 'feldweg') return '<div class="w32sec">' + esc(L('Fußwege & Zufahrten · nur Leute', 'Footpaths & driveways · people only')) + '</div>';
  if (b && (b.fahr ? 1 : 0) === (a.fahr ? 1 : 0) && b.id !== 'feldweg') return ''; return a.fahr ? '<div class="w32sec">' + esc(L('Fahrstraßen · Autos, Bus, Lieferwagen', 'Roads · cars, bus, vans')) + '</div>' : ''; }
const sofort = id => !!artVon(id);
const SYNW = { asphalt: 'asphalt teer strasse straße road street blacktop', feldweg: 'feldweg erde schotter dirt zufahrt driveway', flicken: 'landstrasse landstraße alt geflickt flicken county patched', haupt: 'hauptstrasse hauptstraße main mainstreet gelb yellow', kopf: 'kopfstein kopfsteinpflaster pflaster granit cobble cobblestone altstadt', pflaster: 'pflaster pflasterstrasse verkehrsberuhigt pavers rot grau', ziegel: 'ziegel klinker backstein brick herringbone fischgrät', schotter: 'schotter kies gravel strasse road', beton: 'beton betonplatten platten concrete slabs', allee: 'allee baum bäume avenue tree trees grün', kies: 'kies kiesweg gravel walk splitt', wald: 'wald waldweg nadeln forest trail', sand: 'sand sandweg strand sandy', tritt: 'trittsteine steine stepping stones rasen', platten: 'platten plattenweg waschbeton slab', garten: 'garten gartenweg blumen splitt garden', bohlen: 'bohlen holz steg boardwalk planken holzweg', promenade: 'promenade flanieren laterne lampen klinker', fussg: 'fussgaengerzone fußgängerzone pflaster pedestrian zone fussweg', trampel: 'trampelpfad pfad trampel footpath', rinde: 'rinde rindenmulch mulch bark kurpark' };
const synHook = () => { const SW = window.SUCHWORT; if (!SW || !SW.SYN) return setTimeout(synHook, 300); for (const a of ARTEN) { const k = a.code ? 'road_w_' + a.id : a.id === 'asphalt' ? 'road_street' : 'road_dirt'; SW.SYN[k] = ((SW.SYN[k] || '') + ' ' + SYNW[a.id] + ' weg wege').trim(); } SW.reset && SW.reset(); };
synHook();

// ---------- Auswahl-Fenster (Liste mit Bildern, scrollt) ----------
const tags = a => { const t = []; t.push(a.fahr ? L('Autos + Bus', 'Cars + bus') : a.id === 'feldweg' ? L('Autos nur langsam bis vor die Tür', 'cars crawl to the door') : L('nur zu Fuß', 'walk only'));
  if (a.fahr) t.push(L('Tempo ', 'Speed ') + Math.round(a.tempo * 100) + ' %'); if (a.P) t.push((a.P > 0 ? '+' : '−') + L('Schönheit', 'beauty')); if (a.L) t.push((a.L > 0 ? '+' : '−') + L('Lärm', 'noise'));
  if (!a.fahr && a.fuss < 0.8) t.push(L('Leute gehen gern', 'people like it')); return t; };
let pickZiel = null;
function picker(ziel, onDone) { pickZiel = ziel; let p = $('w32pick'); if (p) p.remove(); p = document.createElement('div'); p.id = 'w32pick'; p.setAttribute('role', 'dialog');
  const cur = ziel === 'haus' ? wahlHaus : ziel === 'wechsel' ? ((artVon(window.G && G.tool) || {}).id) : wahlTool, row = a => '<button type="button" class="w32r' + (a.id === cur ? ' on' : '') + '" data-a="' + a.id + '"><img alt="" src="' + thumb(a.id) + '"><span class="w32t"><b>' + esc(nm(a)) + '<i>' + fmt(a.cost) + '\u00a0G</i></b><small>' + esc(ds(a)) + '</small><em>' + tags(a).map(esc).join(' · ') + '</em></span></button>';
  const fa = ARTEN.filter(a => a.fahr), fu = ARTEN.filter(a => !a.fahr);
  p.innerHTML = '<div class="w32h"><b>' + esc(ziel === 'haus' ? L('Weg zum Eingang', 'Road to the entrance') : L('Straßen- und Wege-Art', 'Road and path style')) + '</b><button type="button" class="w32x" data-x="1">' + esc(L('Fertig', 'Done')) + '</button></div>'
    + '<div class="w32l"><h4>' + esc(L('Fahrstraßen · Autos, Bus, Lieferwagen', 'Roads · cars, bus, vans')) + '</h4>' + fa.map(row).join('') + '<h4>' + esc(L('Fußwege · nur für Leute', 'Footpaths · people only')) + '</h4>' + fu.map(row).join('') + '</div>';
  p.onclick = e => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) { p.remove(); onDone && onDone(); return; } const id = b.dataset.a; if (!BYID[id]) return;
    if (ziel === 'wechsel') { p.remove(); onDone && onDone(id); return; }   /* 32-WEG: Art des laufenden Werkzeugs wechseln */
    if (ziel === 'haus') { wahlHaus = id; try { localStorage.setItem(LS.haus, id); } catch (er) { /* egal */ } } else { wahlTool = id; try { localStorage.setItem(LS.tool, id); } catch (er) { /* egal */ } }
    for (const q of p.querySelectorAll('.w32r')) q.classList.toggle('on', q.dataset.a === id); p.remove(); onDone && onDone(); };
  for (const ev of ['pointerdown', 'touchstart', 'wheel']) p.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  document.body.appendChild(p); const on = p.querySelector('.w32r.on'); if (on) on.scrollIntoView({ block: 'nearest' }); }

// ---------- Werkzeug-Leiste (Malen mit „Wege & Pflaster“) ----------
let tbOpen = 0;
const toolOf = id => id === 'asphalt' ? 'road_street' : id === 'feldweg' ? 'road_dirt' : 'road_w_' + id;
// gewählte Art wechseln, Startpunkt des Planens bleibt
const wechsel = id => { if (!id || !BYID[id]) return; const st = safe(() => window.PLAN && PLAN.start, null), cu = safe(() => window.PLAN && PLAN.cur, null); safe(() => ui._bm.pickTool(toolOf(id))); if (st) setTimeout(() => safe(() => PLAN.set(st, cu || st)), 0); };
function tbar() { const tb = $('tbar'), G = window.G; let b = $('w32ta'); const art = !!(tb && !tb.hidden && G && G.tool !== 'road_art' && artVon(G.tool));
  if (art) { const a = artVon(G.tool); if (!b) { b = document.createElement('button'); b.id = 'w32ta'; b.type = 'button'; b.className = 'ghost'; const dn = $('tbdone'); if (dn) dn.before(b); else tb.appendChild(b); }
    b.onclick = e => { e.stopPropagation(); picker('wechsel', wechsel); }; b.hidden = false; const k = 'w' + a.id + LANGK(); if (b._k !== k) { b._k = k; b.innerHTML = '<img alt="" src="' + thumb(a.id) + '"><span>' + esc(L('Art', 'Style')) + '</span>'; b.title = nm(a) + ' – ' + L('Art wechseln', 'change style'); } tbOpen = 0; return; }   /* 32-WEG: Bild der aktiven Art, Antippen = wechseln */
  const on = !!(tb && !tb.hidden && G && G.tool === 'road_art'); if (b && on) b.onclick = e => { e.stopPropagation(); picker('tool', tbFill); };
  if (!on) { if (b) b.hidden = true; tbOpen = 0; return; }
  const a = artTool(); if (!b) { b = document.createElement('button'); b.id = 'w32ta'; b.type = 'button'; b.className = 'ghost'; b.onclick = e => { e.stopPropagation(); picker('tool', tbFill); }; const dn = $('tbdone'); if (dn) dn.before(b); else tb.appendChild(b); }
  b.hidden = false; tbFill(); if (!tbOpen) { tbOpen = 1; picker('tool', tbFill); } }
function tbFill() { const a = artTool(), b = $('w32ta'); if (b) { const k = a.id + LANGK(); if (b._k !== k) { b._k = k; b.innerHTML = '<img alt="" src="' + thumb(a.id) + '"><span>' + esc(L('Art', 'Style')) + '</span>'; } }
  const im = $('tbimg'); if (im && im._w32 !== a.id) { im._w32 = a.id; im.src = thumb(a.id); }
  const h = $('tbhint'); if (h) { const tx = nm(a) + ' · ' + L('Startpunkt tippen, ziehen – über alte Wege = umwandeln', 'Tap a start, drag – over old roads = convert'); if (h.textContent !== tx) h.textContent = tx; }
  const c = $('tbcost'); if (c) { const tx = fmt(a.cost) + '\u00a0G ' + L('je Feld', 'per tile') + ' · ' + (a.fahr ? L('Autos', 'cars') : a.id === 'feldweg' ? L('Autos langsam', 'cars slow') : L('nur zu Fuß', 'walk only')); if (c.textContent !== tx) c.textContent = tx; }
  safe(() => window.PLAN && PLAN.start && PLAN.set && PLAN.set(PLAN.start, PLAN.cur || PLAN.start)); }
const LANGK = () => (en() ? 'e' : 'd');

// ---------- Bau-Leiste: „Bauen“ und „Bauen + Weg“ nebeneinander ----------
let modus = null;
function grundKosten(g) { const G = window.G; if (safe(() => SIM.relocating, 0)) return SIM.moveCost(); const gr = safe(() => G.S.gruend, null), d = G.BDEF[g.t] || {}; return (d.cost || 0) - (gr && gr.t === g.t ? gr.share : 0) - safe(() => window.BAUANTRAG ? BAUANTRAG.anteil(g.t) : 0, 0); }
function zeigt(g) { const d = g ? safe(() => SIM.PD(g.t), null) : null; return !!(d && !d.decor && !d.flat && !d.land && !d.paintObj && !d.paint && !d.fl && !d.flAb && !safe(() => window.K3BUS && K3BUS.pair, null) && !safe(() => SIM.canPlace(g.t, g.x, g.y), true) && !safe(() => SIM.canPlaceWeg(g.t, g.x, g.y).rand, 0) /* 49-FIRMA: Straße liegt schon am Grundstück */); }
function leiste() { const p = $('place'), G = window.G, g = G && G.ghost && p && !p.hidden ? G.ghost : null; let wb = $('w32wb'), wa = $('w32wa');
  const zeig = !!(g && zeigt(g)); p && p.classList.toggle('w32', zeig);
  const br0 = $('w32br'); if (!zeig) { if (wb) wb.hidden = true; if (wa) wa.hidden = true; if (br0) br0.hidden = true; return; }
  modus = 'auto'; let w = null; try { w = SIM.mitSelbst ? SIM.mitSelbst(() => SIM.canPlaceWeg(g.t, g.x, g.y)) : SIM.canPlaceWeg(g.t, g.x, g.y); } catch (e) { w = null; } finally { modus = null; }
  if (!w || !w.ok) { if (wb) wb.hidden = true; if (wa) wa.hidden = true; if (br0) br0.hidden = true; p.classList.remove('w32'); return; }
  if (!wb) { wb = document.createElement('button'); wb.id = 'w32wb'; wb.type = 'button'; wb.className = 'pri'; p.appendChild(wb);
    wb.onclick = e => { e.stopPropagation(); if (wb.classList.contains('aus')) { window.ui && ui.toast(wb._why || ''); return; } modus = 'auto'; try { $('okb').onclick && $('okb').onclick(); } finally { modus = null; } setTimeout(() => window.ui && ui.lage && ui.lage(), 0); }; }
  if (!wa) { wa = document.createElement('button'); wa.id = 'w32wa'; wa.type = 'button'; wa.className = 'ghost'; wa.title = L('Weg-Art wählen', 'Choose road style'); p.appendChild(wa);
    wa.onclick = e => { e.stopPropagation(); picker('haus', () => { window.ui && ui.lage ? ui.lage() : leiste(); }); }; }
  let br = $('w32br'); if (!br) { br = document.createElement('i'); br.id = 'w32br'; br.setAttribute('aria-hidden', 'true'); p.appendChild(br); } br.hidden = false;
  wb.hidden = false; wa.hidden = false; const c = grundKosten(g), ah = artHaus(), mv = safe(() => SIM.relocating, 0), cs = c ? fmt(c) + '\u00a0G' : L('gratis', 'free');
  const okb = $('okb'), t1 = '<b>' + esc(mv ? L('Verschieben', 'Move') : L('Bauen', 'Build')) + '</b><small>' + esc(cs + ' · ' + L('ohne Weg', 'no road')) + '</small>'; if (okb && (okb._w32 !== t1 || !okb.querySelector('b'))) { okb.innerHTML = t1; okb._w32 = t1; }
  let t2; wb.classList.toggle('aus', !w.plan); wb._why = '';
  if (w.plan) t2 = '<b>' + esc((mv ? L('Verschieben', 'Move') : L('Bauen', 'Build')) + ' + ' + L('Weg', 'road')) + '</b><small>' + esc(cs + ' + ' + fmt(w.plan.cost) + '\u00a0G') + '</small>';
  else { const zt = w.planZuTeuer; wb._why = zt ? L('Es fehlen ', 'You need ') + fmt(Math.ceil(c + zt.cost - G.S.gold)) + '\u00a0G' + L('.', ' more.') : L('Kein Weg bis zur nächsten Straße möglich (zu weit oder versperrt).', 'No road possible to the nearest street (too far or blocked).');
    t2 = '<b>' + esc((mv ? L('Verschieben', 'Move') : L('Bauen', 'Build')) + ' + ' + L('Weg', 'road')) + '</b><small>' + esc(zt ? L('zu teuer', 'too expensive') + ' · ' + fmt(zt.cost) + '\u00a0G' : L('kein Weg möglich', 'no road possible')) + '</small>'; }
  if (wb._t !== t2) { wb.innerHTML = t2; wb._t = t2; }
  const k2 = ah.id + LANGK(); if (wa._k !== k2) { wa._k = k2; wa.innerHTML = '<img alt="" src="' + thumb(ah.id) + '"><span>' + esc(nm(ah)) + '</span>'; }
  const wg = $('wegb'); if (wg) wg.hidden = true; }
// „Bauen“ (#okb) = ohne Weg, solange die Leiste beide Knöpfe zeigt
const okHook = () => { const ok = $('okb'); if (!ok) return setTimeout(okHook, 300); if (ok._w32h) return; ok._w32h = 1; ok.addEventListener('click', () => { const p = $('place'); if (p && p.classList.contains('w32') && !modus) { modus = 'selbst'; setTimeout(() => { modus = null; }, 0); } }, true); };
okHook();
const uiHook = () => { const U = window.ui; if (!U || !U.roadCheck) return setTimeout(uiHook, 300); if (U._w32) return; U._w32 = 1; const rc = U.roadCheck; U.roadCheck = function () { const r = rc.apply(this, arguments); try { leiste(); } catch (e) { console.warn('32-WEG leiste', e); } return r; };
  const wb = U._wegb; if (wb) U._wegb = function (g) { const r = wb.apply(this, arguments); const b = $('wegb'); if (b) b.hidden = true; return r; }; };
uiHook();
setInterval(() => { try { tbar(); const p = $('place'); if (p && !p.hidden && p.classList.contains('w32') && !($('okb') && $('okb').querySelector('b'))) leiste();   /* Beschriftung von fremdem Code überschrieben → neu */ if (p && p.hidden) { const wb = $('w32wb'); if (wb && !wb.hidden) { wb.hidden = true; const wa = $('w32wa'); if (wa) wa.hidden = true; const br = $('w32br'); if (br) br.hidden = true; p.classList.remove('w32'); } } if ($('w32pick') && !(($('tbar') && !$('tbar').hidden) || (p && !p.hidden))) $('w32pick').remove(); } catch (e) { /* egal */ } }, 250);

// ---------- Allee-Bäumchen und Promenaden-Laternen als feste Teile (render.js buildInst über STRASSENART.instanzen) ----------
const instHook = () => { const R = window.STRASSENART; if (!R || !R.instanzen) return setTimeout(instHook, 300); if (R._w32) return; R._w32 = 1; const o = R.instanzen;
  R.instanzen = function () { const out = o.apply(this, arguments); try { chk(); const T = SIM.terrain, q = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH ? 0 : T[y * MW + x];
    for (let i = 0; i < LA.length; i++) { const c = LA[i]; if (c !== 8 && c !== 16) continue; const x = i % MW, y = (i / MW) | 0;
      const am = W32GROUND.arme(SIM.ter, x, y), gl = (i, j) => q(i, j) === T[y * MW + x] && LA[j * MW + i] === c;   /* 44-WEGE: Richtung aus den Anschlüssen; breite Allee/Promenade: nur am Außenrand */
      let ax = (am & 5) && !(am & 10) ? 0 : (am & 10) && !(am & 5) ? 1 : -1, ohne = 0;
      if (ax < 0) { const g = [gl(x + 1, y), gl(x, y + 1), gl(x - 1, y), gl(x, y - 1)], e2 = (i, j) => gl(x + i, y + j); if (g[0] && g[2] && g[1] !== g[3] && e2(1, g[1] ? 1 : -1) && e2(-1, g[1] ? 1 : -1) && !(am & (g[1] ? 8 : 2))) { ax = 0; ohne = g[1] ? 16 : 8; } else if (g[1] && g[3] && g[0] !== g[2] && e2(g[0] ? 1 : -1, 1) && e2(g[0] ? 1 : -1, -1) && !(am & (g[0] ? 4 : 1))) { ax = 1; ohne = g[0] ? 16 : 8; } }
      if (ax < 0 || (c === 16 && ohne === 8)) continue;
      if (c === 8) out.push({ id: 'w32_baum', v: ax | (((x * 7 + y * 3) & 1) << 1) | (((x + y) & 1) << 2) | ohne | (window.WINTERLAUB ? 32 : 0) /* 48-FEHLER: Winter kahl */, rot: 0, x, y });
      else if (((ax ? y : x) & 1) === 0) out.push({ id: 'w32_lampe', v: ax, rot: 0, x, y }); } } catch (e) { console.warn('32-WEG inst', e); } return out; }; };
instHook();

// ---------- Weg-Karte beim Antippen: Art im Titel + „Umwandeln“ ----------
let tapT = null;
addEventListener('pointerdown', e => { if (!e.target || e.target.id !== 'game') return; const G = window.G, v = G && G.view; if (!v) return; const r = e.target.getBoundingClientRect(), bx = (e.clientX - r.left) * v.VW / r.width + Math.floor(v.cam.x), by = (e.clientY - r.top) * v.VH / r.height + Math.floor(v.cam.y), sx = bx - v.OX, sy = by - v.OY; tapT = [Math.floor((sy + sx / 2) / 16), Math.floor((sy - sx / 2) / 16)]; }, true);
new MutationObserver(() => { const b = $('tippwahl'); if (!b || !b.dataset.weg || b._w32 || !tapT) return; b._w32 = 1; const [x, y] = tapT; if (!safe(() => SIM.isRoad(x, y), false)) return; const c = at(x, y), a = c ? BYC[c] : null;
  if (a && !/kz|ampel/.test(b.dataset.weg)) { const h = b.querySelector('.tw-h'); if (h) h.textContent = nm(a); const pp = b.querySelector('.tw-p'); if (pp) pp.textContent = ds(a); }
  { const ta = c ? BYC[c] : (() => { const t0 = SIM.ter(x, y); return t0 === 3 || t0 === 7 ? BYID.feldweg : BYID.asphalt; })(), wb = document.createElement('button'); wb.id = 'krdw32w'; wb.className = 'pri';   /* 32-WEG: Weiterbauen mit genau dieser Art (Pipette) */
    const wi = document.createElement('img'); wi.alt = ''; wi.src = thumb(ta.id); wb.appendChild(wi); const ws = document.createElement('span'); ws.textContent = L('Weiterbauen', 'Keep building') + ' · ' + nm(ta); wb.appendChild(ws);
    wb.onclick = ev => { ev.stopPropagation(); b.remove(); safe(() => window.ui && ui.close && ui.close()); const tl = toolOf(ta.id); safe(() => ui._bm.pickTool(tl)); setTimeout(() => safe(() => window.PLAN && G.tool === tl && PLAN.set([x, y])), 0); };
    const h0 = b.querySelector('button'); if (h0) b.insertBefore(wb, h0); else b.appendChild(wb); }
  const bt = document.createElement('button'); bt.id = 'krdw32'; const im = document.createElement('img'); im.alt = ''; im.src = thumb(artTool().id); bt.appendChild(im); const sp = document.createElement('span'); sp.textContent = L('Umwandeln …', 'Convert …'); bt.appendChild(sp);
  bt.onclick = ev => { ev.stopPropagation(); b.remove(); safe(() => window.ui && ui.close && ui.close()); safe(() => ui._bm.pickTool('road_art')); setTimeout(() => safe(() => window.PLAN && G.tool === 'road_art' && PLAN.set([x, y])), 0); };
  b.appendChild(bt); }).observe(document.body, { childList: true });

// ---------- Aussehen ----------
{ const st = document.createElement('style'); st.textContent =
  '#w32pick{position:fixed;z-index:40;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 8px);width:min(520px,calc(100vw - 16px));max-height:min(70vh,calc(100vh - 90px));display:flex;flex-direction:column;box-sizing:border-box;background:linear-gradient(#f7e8c4,#f1dcab);border:3px solid #8a5228;border-radius:12px;box-shadow:0 0 0 2px #5a3414,0 5px 0 2px rgba(45,22,6,.4);color:#3a2408}'
  + '#w32pick .w32h{display:flex;align-items:center;gap:8px;padding:6px 8px 4px 12px;border-bottom:2px solid #c9a46a}#w32pick .w32h b{flex:1;font-weight:400;font-size:19px}#w32pick .w32x{min-height:40px;padding:2px 14px;font-size:16px}'
  + '#w32pick .w32l{overflow-y:auto;overscroll-behavior:contain;padding:4px 6px 8px;-webkit-overflow-scrolling:touch}#w32pick h4{margin:8px 4px 4px;font-weight:400;font-size:14px;color:#7a4a10;text-transform:none}'
  + '#w32pick .w32r{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;margin:0 0 4px;padding:4px 8px 4px 4px;text-align:left;background:#fbf2dc;border:2px solid #d8bb86;border-radius:8px;color:#3a2408;min-height:56px;height:auto}'
  + '#w32pick .w32r.on{background:#e8f4d2;border-color:#3f8a3a;box-shadow:inset 0 0 0 1px #3f8a3a}#w32pick .w32r img{flex:none;width:64px;height:34px;image-rendering:pixelated;background:none;border:0}'
  + '#w32pick .w32t{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.15}#w32pick .w32t b{font-weight:400;font-size:16px;display:flex;justify-content:space-between;gap:8px}#w32pick .w32t b i{font-style:normal;color:#7a5200;white-space:nowrap}#w32pick .w32t small{font-size:13px;color:#5a4020}#w32pick .w32t em{font-style:normal;font-size:12px;color:#2f6a22}'
  + '#w32ta{display:inline-flex;align-items:center;gap:4px;flex:none!important;padding:2px 8px!important;min-height:44px}#w32ta[hidden]{display:none!important}#w32ta img{width:44px!important;height:24px!important;border:0!important;background:none!important}'
  + 'body #place.b2 #w32wb,body #place.b2 #okb{display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.05;padding:2px 6px!important;overflow:hidden}body #place.b2 #okb b,body #place.b2 #w32wb b{font-weight:400;font-size:16px;white-space:nowrap}body #place.b2 #okb small,body #place.b2 #w32wb small{font-size:12px;white-space:nowrap;opacity:.9}'
  + 'body #place.b2 #w32wb[hidden],body #place.b2 #w32wa[hidden]{display:none!important}body #place.b2.w32 #wegb{display:none!important}body #place.b2 #w32wb.aus{opacity:.55;filter:saturate(.4)}'
  + '#w32br{display:block;order:7;flex:1 1 100%;height:0;margin:-3px 0}#w32br[hidden]{display:none}body #place.b2.w32 #okb{order:8;flex:1 1 0!important;min-width:0}body #place.b2 #w32wb{order:9;flex:1 1 0!important;min-width:0}body #place.b2 #w32wa{order:6;flex:0 0 auto!important;display:inline-flex;align-items:center;gap:4px;padding:2px 8px!important;max-width:44%}body #place.b2 #w32wa span{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}body #place.b2 #w32wa img{width:40px!important;height:22px!important;border:0!important;background:none!important;flex:none}'
  + 'body #place.b2.w32 #okb{background:#efe0bc!important;color:#3a2408!important;border-color:#8a5a1c!important}'
  + '@media (orientation:landscape) and (max-height:520px){#w32br{display:none!important}body #place.b2.w32 #okb{grid-column:4/6!important;grid-row:2}body #place.b2 #w32wb{grid-column:6/8;grid-row:2;align-self:start}body #place.b2 #w32wa{grid-column:6;grid-row:1;max-width:none}body #place.b2 #w32wa span{display:none}}'
  + '#tippwahl #krdw32 img,#tippwahl #krdw32w img{width:44px;height:24px}#tippwahl #krdw32w{min-height:52px;font-size:17px;background:linear-gradient(#ffd86a,#e8a83a);border-color:#8a5a1c;color:#3a2408}'
  + '#sheet .w32sec{grid-column:1/-1;flex:1 1 100%;width:100%;box-sizing:border-box;margin:6px 2px 0;padding:2px 6px;font-size:14px;color:#7a4a10;border-bottom:2px solid #c9a46a;text-align:left}#sheet .w32sec:first-child{margin-top:0}'
  + '#sheet .card .w32k{display:inline-flex;align-items:center;gap:3px;font-size:11px;font-style:normal;line-height:1;padding:1px 4px;border-radius:4px;white-space:nowrap}#sheet .card .w32k img{width:13px;height:11px;image-rendering:pixelated;border:0;background:none}#sheet .card .w32k.f{color:#20406a;background:#dbe8f4}#sheet .card .w32k.p{color:#1f5a1c;background:#dcefd0}';
  document.head.appendChild(st); }

window.WEGE32 = { badge, kopf, sofort, artVon, ARTEN, BYID, BYC, at, nurFuss, tempoF, fussK, fxQuellen, anders, gesetzt, kosten, thumb, thumbCv, picker, leiste,
  get modus() { return modus; }, set modus(v) { modus = v; },
  get wahlTool() { return wahlTool; }, set wahlTool(v) { if (BYID[v]) wahlTool = v; }, get wahlHaus() { return wahlHaus; }, set wahlHaus(v) { if (BYID[v]) wahlHaus = v; },
  autoTp: () => 'road_auto', wahlKey: () => wahlHaus, get ver() { return ver; }, rebuild };
})();
