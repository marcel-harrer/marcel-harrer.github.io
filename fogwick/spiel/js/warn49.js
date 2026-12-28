// Fogwick – 49-FIRMA: Warn-Dreieck verständlich. Ein Kasten oben in der Gebäudekarte (gleiches Dreieck, ein Satz, ein Knopf), Pfeil am Eingang, Trittsteine zum Eingang.
// Dreieck auf der Karte = auf(b): (1) keine Straße am Grundstück (b.ohneWeg), (2) Straße wieder weg (b.keinWeg), (3) niemand arbeitet hier (seit mindestens 1 Tag).
// Andere Schilder bleiben: „Pächter gesucht“ (leer) und „geschlossen“. Fehlende Ware erklärt die Lieferkette der Karte; Strom als Gebäude-Problem gibt es im Spiel nicht.
// Haken: sim.js (buildingInfo → zeilen), ui.js (binfo → kasten, bind), render.js (overlays → auf, pfeil; tap → Dreieck antippbar).
(() => {
'use strict';
if (!window.SIM || !window.G) return;
const en = () => window.LANG === 'en' || document.documentElement.lang === 'en', L = (d, e) => en() ? e : d;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmt = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, en() ? ',' : '.');
const safe = (f, d) => { try { return f(); } catch (e) { return d; } }, S = () => SIM.S;

const niemand = (b, d) => !!d.jobs && !(b.staff > 0) && !b.closed && b.betrieb !== 'leer' && !d.decor && S().day - (b.built || 0) >= 1;
const auf = (b, d) => !!(b.ohneWeg || b.keinWeg || niemand(b, d || SIM.DB(b)));   // je Bild: nur Felder lesen
const sucht = () => S().people.filter(p => p.role === 'erwachsen' && !p.job && !p.main && !p.wgFort && !p.gast);

// Weg-Plan nur neu rechnen, wenn sich Gelände oder Haus geändert haben (die Karte zeichnet sich alle 1,2 s neu)
let plK = '', plV = null;
function plan(b) { const k = [b.id, b.x, b.y, b.q, b.lv, SIM.terVer, S().b.length].join(); if (k !== plK) { plV = safe(() => SIM.wegPlan(b), null); plK = [b.id, b.x, b.y, b.q, b.lv, SIM.terVer, S().b.length].join(); } return plV; }

function grund(b) { const d = SIM.DB(b); if (!d) return null;
  if (b.ohneWeg || b.keinWeg) { const p = plan(b);
    const t = b.ohneWeg ? (d.jobs ? L('Hier fehlt eine Straße am Grundstück. Ohne sie kommt niemand zur Arbeit.', 'There is no road at this lot. Without one nobody can come to work.') : d.cap ? L('Hier fehlt eine Straße am Grundstück. Ohne sie zieht niemand ein.', 'There is no road at this lot. Without one nobody moves in.') : L('Hier fehlt eine Straße am Grundstück. Ohne sie kommt niemand hin.', 'There is no road at this lot. Without one nobody gets here.'))
      : L('Hier fehlt eine Straße am Grundstück. Alles läuft weiter, aber die Leute ärgern sich.', 'There is no road at this lot. Everything keeps running, but folks are annoyed.');
    return p ? { k: 'weg', t, bt: L('Weg bauen', 'Build road') + ' (' + fmt(p.cost) + '\u00a0G)' } : { k: 'schieb', t: t + ' ' + L('Von hier ist kein Weg möglich.', 'No road is possible from here.'), bt: L('Verschieben', 'Move') }; }
  if (niemand(b, d)) { const n = sucht().length;
    return n ? { k: 'leute', t: L('Niemand arbeitet hier, darum ist geschlossen. ', 'Nobody works here, so it is closed. ') + (n === 1 ? L('Eine Person im Ort sucht Arbeit.', 'One person in town is looking for work.') : L(n + ' Leute im Ort suchen Arbeit.', n + ' people in town are looking for work.')), bt: L('Leute einstellen', 'Hire people') }
      : { k: 'wohn', t: L('Niemand arbeitet hier, darum ist geschlossen. Alle im Ort haben schon Arbeit – neue Leute brauchen eine Wohnung.', 'Nobody works here, so it is closed. Everyone in town has a job – new people need a home.'), bt: L('Wohnungen bauen', 'Build homes') }; }
  return null; }

// Text nur einmal: der Kasten ersetzt „Wartet auf einen Weg“, „sucht Leute“, „Niemand arbeitet hier“ und „erst Stellen besetzen“
const txt = (k, o) => safe(() => t(k, o), '\u0000');
function zeilen(b, o) { const d = SIM.DB(b), g = b.ohneWeg || b.keinWeg || niemand(b, d), n = o.staff ? o.staff.length : 0;
  const stelle = l => /erst Stellen besetzen|fill the jobs first/.test(l), suche = txt('s_bi_staffSucht', { n: b.staff || 0, m: d.jobs });
  const weg = [txt('w_bi_warten'), txt('w_bi_kein')], leer0 = txt('s_bi_jobsNone', { n, c: d.jobs, l: o.leistung });
  const teil = d.jobs && n && n < d.jobs;   // teilweise besetzt: nur die Zeile mit der Leistung bleibt
  o.lines = o.lines.filter(l => { const s = String(l); if (weg.includes(s)) return false; if (g && (s === suche || s === leer0 || stelle(s))) return false; if (teil && (s === suche || stelle(s))) return false; return true; }); }

let bild = '';
function dreieck() { if (bild) return bild; const c = document.createElement('canvas'); c.width = 17; c.height = 15; const x = c.getContext('2d'), R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };   // gleiche Zeichnung wie render.js zsWarn
  for (let y = 0; y < 15; y++) { const h = Math.round(y * 8 / 14); R(8 - h, y, 2 * h + 1, 1, '#2a1708'); if (y > 1 && y < 14 && h > 1) R(9 - h, y, 2 * h - 1, 1, y < 6 ? '#ffd968' : '#f2a91c'); } R(8, 5, 1, 5, '#2a1708'); R(8, 11, 1, 2, '#2a1708');
  return (bild = safe(() => c.toDataURL(), '')); }
function css() { if (document.getElementById('w49-css')) return; const s = document.createElement('style'); s.id = 'w49-css';
  s.textContent = '#sheet .w49{display:grid;grid-template-columns:34px minmax(0,1fr);gap:6px 10px;align-items:center;margin:2px 0 8px;padding:8px 10px;border:2px solid #b8741a;border-radius:9px;background:#ffe9a6;color:#3a2410}'
    + '#sheet .w49 img{width:34px;height:30px;image-rendering:pixelated}#sheet .w49 p{margin:0;font-size:calc(16px * var(--fzg,1));line-height:1.25;overflow-wrap:break-word}#sheet .w49 button{grid-column:1/3;min-height:46px;width:100%;font-size:calc(17px * var(--fzg,1))}'
    + '@media (orientation:portrait) and (max-width:639px){body #sheet.w49k{max-height:min(60vh,520px)!important}}'
    + '@media (orientation:landscape) and (max-height:520px){body #sheet.w49k{left:auto!important;right:8px!important;transform:none!important;translate:none!important;width:min(58vw,520px)!important}#sheet.w49k .kbw{display:block}#sheet.w49k .kbw .row{flex-wrap:wrap!important}}';
  document.head.appendChild(s); }
function kasten(b) { const g = safe(() => grund(b), null); if (!g) return ''; css(); return '<div class="w49" role="alert"><img src="' + dreieck() + '" alt=""><p>' + esc(g.t) + '</p><button type="button" class="pri" data-w49="' + g.k + '">' + esc(g.bt) + '</button></div>'; }

function einstellen(b) { const d = SIM.DB(b), m = [b.x, b.y], dist = p => { const h = p.home && SIM.bOf(p.home); return h ? Math.abs(h.x - m[0]) + Math.abs(h.y - m[1]) : 99; };
  let n = 0; for (const p of sucht().sort((a, c) => dist(a) - dist(c))) { if ((b.staff || 0) >= d.jobs) break; if (safe(() => SIM.jobSetzen(p, b), false)) n++; }
  ui.toast(n === 1 ? L('Eine Person fängt hier an.', 'One person starts here.') : L(n + ' Leute fangen hier an.', n + ' people start here.')); return n; }
function los(b, k) { const neu = () => { ui._bh = ''; ui.binfo(b, true); };
  if (k === 'weg') { const p = plan(b); if (!p) return neu(); if (S().gold < p.cost) return ui.toast(L('Dafür fehlen ', 'You are short by ') + fmt(Math.ceil(p.cost - S().gold)) + '\u00a0G.');
    if (SIM.fixRoad(b)) { SIM.wegPruefen(); safe(() => SIM.save()); } return neu(); }
  if (k === 'schieb') return ui.moveB(b);
  if (k === 'leute') { einstellen(b); return neu(); }
  if (k === 'wohn') { ui.close(); setTimeout(() => ui.build('living'), 30); } }

// Beim Öffnen: Das Haus rückt in den freien Streifen über dem Fenster (sonst sieht man weder Dreieck noch Eingangs-Pfeil)
let ruck = 0;
function hoch(b) { const n = ++ruck, d = SIM.DB(b), t0 = performance.now(); const f = () => { const sh = document.getElementById('sheet'); if (n !== ruck || !sh || sh.hidden || ui.open !== 'binfo' || ui.wkB !== b || SIM.followId || performance.now() - t0 > 3000) return;
    const r = sh.getBoundingClientRect(), c = document.getElementById('game').getBoundingClientRect(), v = G.view, wx = (b.x + d.w / 2) * 16, wy = (b.y + d.h / 2) * 16, p0 = G.clientOf(wx, wy, 0), D = SIM.doorOf(b), pD = G.clientOf(D[0] * 16 + 8, D[1] * 16 + 8, 0), p = [(p0[0] + pD[0]) / 2, (p0[1] + pD[1]) / 2], u = Math.max(p0[1], pD[1]), o = Math.min(p0[1], pD[1]);   // Haus und Eingang sollen frei liegen
    const hochf = innerHeight > innerWidth, ob = Math.min(150, r.top * 0.45), zy = hochf ? (ob + r.top) / 2 + 8 : innerHeight * 0.55, zx = hochf ? innerWidth * 0.58 : r.left > innerWidth * 0.3 ? r.left / 2 + 30 : innerWidth / 2;
    if (hochf ? u < r.top - 26 && o > ob + 10 && p[0] > 60 && p[0] < innerWidth - 40 : (Math.max(p0[0], pD[0]) < r.left - 30 && Math.min(p0[0], pD[0]) > 70 || Math.min(p0[0], pD[0]) > r.right + 30) && o > 70 && u < innerHeight - 40) return;
    const k = performance.now() - t0 > 450 ? 1 : 0.35, sx = (p[0] - zx) * v.VW / c.width, sy = (p[1] - zy) * v.VH / c.height; if (Math.abs(p[0] - zx) < 3 && Math.abs(p[1] - zy) < 3) return;
    const mx = innerWidth / 2 - c.left, my = innerHeight / 2 - c.top, bx = (p[0] - c.left - mx) * v.VW / c.width, by = (p[1] - c.top - my) * v.VH / c.height, dx = bx - sx * k, dy = by - sy * k;   // Haus soll um k näher ans Ziel: Bildmitte = Haus − neuer Abstand
    G.focus(wx - (dy + dx / 2), wy - (dy - dx / 2)); requestAnimationFrame(f); }; requestAnimationFrame(f); }
let t0 = 0;
function bind(b, refresh) { if (!refresh) t0 = performance.now(); const q = document.querySelector('#sheet [data-w49]'); if (!q) return;
  q.onclick = ev => { ev.stopPropagation(); if (ev.isTrusted && performance.now() - t0 < 450) return; safe(() => SND.play('klick')); los(b, q.dataset.w49); };
  if (!refresh) { const sh = document.getElementById('sheet'); if (sh) sh.classList.add('w49k'); hoch(b); } }   // Fenster bleibt auch nach dem Lösen niedrig, damit man das Haus sieht

// Pfeil am Eingang, solange die Karte offen ist (gezeichnet, 11 × 13)
let pfB = null;
function pfBild() { if (pfB) return pfB; const c = document.createElement('canvas'); c.width = 11; c.height = 13; const x = c.getContext('2d'), R = ['..KKKKKKK..', '..KYYYYOK..', '..KYYYYOK..', '..KYYYYOK..', '..KYYYYOK..', 'KKKYYYYOKKK', 'KYYYYYYYOOK', '.KYYYYYOOK.', '..KYYYOOK..', '...KYOOK...', '....KOK....', '.....K.....'], P = { K: '#2a1708', Y: '#ffd968', O: '#f2a91c' };
  R.forEach((r, j) => [...r].forEach((ch, i) => { if (P[ch]) { x.fillStyle = P[ch]; x.fillRect(i, j, 1, 1); } })); return (pfB = c); }
function pfeil(Q, toScreen, tk) { if (!window.ui || ui.open !== 'binfo') return; const b = ui.wkB; if (!b || b.moving || !S().b.includes(b)) return; const d = SIM.DB(b); if (!d || !SIM.needRoad(d)) return;
  const q = SIM.doorOf(b), [sx, sy] = toScreen(q[0] * 16 + 8, q[1] * 16 + 8, 0); Q.push({ im: pfBild(), sx, sy, a: 1, lift: 2 + Math.sin(tk * 4) * 2 }); }

// Trittsteine: Straße liegt nur an einer anderen Seite → kürzeste freie Runde am Rand entlang bis zum Eingang (nur beim Neuaufbau der Karten-Teile)
function steine(b) { const q = SIM.seitWeg(b); if (!q) return []; const d = SIM.DB(b), R = []; const { x, y } = b, w = d.w, h = d.h;
  for (let i = -1; i <= w; i++) R.push([x + i, y - 1]); for (let j = 0; j <= h; j++) R.push([x + w, y + j]); for (let i = w - 1; i >= -1; i--) R.push([x + i, y + h]); for (let j = h - 1; j >= 0; j--) R.push([x - 1, y + j]);
  const D = SIM.doorOf(b), n = R.length, a = R.findIndex(p => p[0] === q[0] && p[1] === q[1]), z = R.findIndex(p => p[0] === D[0] && p[1] === D[1]); if (a < 0 || z < 0) return [];
  const frei = p => p[0] >= 0 && p[1] >= 0 && p[0] < SIM.MW && p[1] < SIM.MH && !(SIM.occ[p[1] * SIM.MW + p[0]] > 0) && SIM.ter(p[0], p[1]) !== SIM.TER.WATER && SIM.unlocked(p[0], p[1]); let best = null;
  for (const s of [1, -1]) { const L0 = []; let ok = true; for (let i = a; i !== z;) { i = (i + s + n) % n; if (!frei(R[i])) { ok = false; break; } L0.push(R[i]); } if (ok && (!best || L0.length < best.length)) best = L0; }
  if (!best) return []; const alle = [q].concat(best); return best.map((p, i) => { const v = alle[i], m = alle[i + 2] || p, ax = v[0] !== p[0] || m[0] !== p[0], ay = v[1] !== p[1] || m[1] !== p[1]; return { x: p[0], y: p[1], v: ax && ay ? 2 : ay ? 1 : 0 }; })
    .filter(p => !SIM.isRoad(p.x, p.y) && !SIM.occ[p.y * SIM.MW + p.x] && !(SIM.flAt && SIM.flAt(p.x, p.y))); }
const hook = () => { const R = window.STRASSENART; if (!R || !R.instanzen) return setTimeout(hook, 300); if (R._w49) return; R._w49 = 1; const o = R.instanzen;
  R.instanzen = function () { const out = o.apply(this, arguments); try { const da = new Set(); for (const b of S().b) { const d = SIM.DB(b); if (!d || b.closed || b.moving || !SIM.needRoad(d)) continue; for (const p of steine(b)) { const k = p.y * SIM.MW + p.x; if (da.has(k)) continue; da.add(k); out.push({ id: 'zu49_tritt', v: p.v, rot: 0, x: p.x, y: p.y }); } } } catch (e) { console.warn('49-FIRMA Zugang', e); } return out; }; };
hook();
window.WARN49 = { auf, grund, zeilen, kasten, bind, pfeil, steine, dreieck, einstellen };
})();
