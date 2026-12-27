// feste.js – 29-FEST Etappe 1: Kalender-Feste (Kern) + Frostlight + Last Night. Konzept: /konzept/Feste Konzept.md (B1, D, E, F).
// · Kalender: Tag im Jahr = S.day % 48 (0 = 1. März). Frostlight: Tanne 1. Dez. (Tag 36, 13–16 Uhr), Leute ab 15:30, Lichter 3. Dez. 18:30 (Tag 38; im Spiel ist es um 17 Uhr noch hell), Deko bis 1. Jan. (Tag 40).
//   Last Night: 4. Dez. (Tag 39) ab 21:30 am Platz, Mitternacht = Jahreswechsel (der Spieltag wechselt erst um 6 Uhr → Tag 40).
// · Briefe von Rosie ins Rathaus (nie als Fenster): einmal „Fogwick feiert wieder“, dann je Fest am 1. bzw. 3. Dez. Wahl im Brief und im Fest-Planer
//   (3 Stufen, gratis = klein), bezahlt sofort, bis zum Morgen des Fest-Tags änderbar (Geld zurück). Kein Entscheid = kleine Stufe, nie eine Strafe.
// · Tempo-Regel E: ×1 nur zum Höhepunkt (Frostlight 18:30–20 Uhr, Last Night 23:50–0:20) und nur, wenn der Spieler frei ist (gleicher busy-Test wie
//   eroeffnungsfilm.js + letzte Eingabe ≥ 2 s). Beschäftigt → nur ein Chip „… beginnt – ansehen“ (nicht modal). Film nur beim ersten Mal (js/festfilm.js),
//   danach kurze Kamerafahrt. Verpasst → im Fest-Planer „Film noch einmal ansehen“.
// · Grafik: js/fest-art.js (Tanne, Buden, Masten). Gezeichnet über drei Haken in render.js (// 29-FEST): Figuren-Tiefe (anfang/vor), Lichtschein (licht), Auflage (draw).
// · Alte Spielstände: nur Ersatzwerte (G.S.feste) + 1 Brief. Kein Nachholen vergangener Feste; wer am 1.–4. Dez. lädt, hat die (kleine) Tanne sofort.
// API: window.FESTE = { heute(), read(it), planerHtml(), planerBind(el), anfang(api), licht(...), draw(...), test{} }
(function () {
'use strict';
const T = 16, TPH = 6, JAHR = 48, MD = 4;
const L = (de, en) => ({ de, en }), FT = () => window.FESTTXT || {};
const tx = o => { const s = o == null ? '' : typeof o === 'string' ? o : (o[window.LANG] || o.de || ''); return window.pName ? window.pName(s) : s; };
const fill = (s, p) => { if (p) for (const k in p) s = s.split('{' + k + '}').join(p[k]); return s; };
const beideL = f => { const o = window.LANG; try { window.LANG = 'de'; const de = f(); window.LANG = 'en'; return { de, en: f() }; } finally { window.LANG = o; } };   /* LW3-9: Gazette-Zeile in beiden Sprachen (Stapel folgt dem Sprachwechsel) */
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const S = () => window.G && G.S, safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const dJ = d => ((d % JAHR) + JAHR) % JAHR, jahr = d => 1985 + Math.floor((Math.floor(d / MD) + 2) / 12), fj = d => 1985 + Math.floor(d / JAHR);   // fj = Fest-Jahr (März–Februar): Schlüssel für Wahl/Ablauf, damit die Tanne am 1. Jan. dieselbe bleibt
const stunde = () => S().time * 24;
const KOSTEN = { frostlight: [0, 200, 400], lastnight: [0, 150, 400] };
const FESTTAG = { frostlight: 38, lastnight: 39 };   // Tag im Jahr des Höhepunkts (Wahl änderbar bis zu dessen Morgen)
const BRIEFTAG = { frostlight: 36, lastnight: 38 };
// ---------- Zustand (Ersatzwerte für alte Stände) ----------
function st() { const s = S(); if (!s) return null; const f = s.feste || (s.feste = {}); if (!f.v) { f.v = 1; f.wahl = f.wahl || {}; f.bez = f.bez || {}; f.film = f.film || {}; f.jahr = f.jahr || {}; f.brief = f.brief || {}; f.lauf = f.lauf || {}; f.gz = f.gz || []; } return f; }
const rathausOk = () => safe(() => S().b.some(b => b.t === 'rathaus' && !b.closed), false);
// ---------- Briefe ----------
function rosieName() { return safe(() => { const p = S().people.find(q => q.main && q.first === 'Rosie'); return p ? PEOPLE.name(p) : 'Rosie Crane'; }, 'Rosie Crane'); }
function brief(id, title, text, extra) { if (!window.G || !G.post) return null; try { window.SND && SND.play('brief'); } catch (e) { /* egal */ } return G.post.add(Object.assign({ kind: 'story', who: rosieName(), key: 'rosi', title: tx(title), lines: [tx(text)], mood: 'idee', fest: id }, extra || {})); }
function briefe() { const s = S(), f = st(); if (!f || !rathausOk()) return; const d = s.day, dj = dJ(d), y = fj(d);
  if (!f.brief.start) { f.brief.start = 1; const B = FT().start; if (B) brief('start', B.t, B.x); }
  for (const id of ['frostlight', 'lastnight']) { const k = id + y; if (f.brief[k]) continue; const bt = BRIEFTAG[id];
    if (dj >= bt && dj <= FESTTAG[id]) { f.brief[k] = 1; const B = (FT().brief || {})[id]; if (B) brief(id, B.t, fill(tx(B.x), { j: y })); } } }
function wahlOffen(id) { const s = S(), dj = dJ(s.day); if (dj < BRIEFTAG[id] - 2 || dj > FESTTAG[id]) return false; if (dj === FESTTAG[id] && stunde() >= 6) return false; return true; }
function wahlKey(id) { return id + fj(S().day); }
function wahlVon(id) { const f = st(); const w = f && f.wahl[wahlKey(id)]; return w == null ? -1 : w; }
function waehle(id, w) { const s = S(), f = st(); if (!f || !wahlOffen(id)) return false; const k = wahlKey(id), alt = f.bez[k] || 0, neu = KOSTEN[id][w] || 0;
  if (s.gold + alt < neu) { safe(() => ui.toast(window.t ? t('notEnough') : tx(L('Zu wenig Geld.', 'Not enough money.')))); return false; }
  s.gold += alt - neu; led(alt - neu); f.bez[k] = neu; f.wahl[k] = w; try { window.SND && SND.play(neu > alt ? 'geld' : 'klick'); } catch (e) { /* egal */ }
  if (id === 'frostlight' && TA && TA.y === fj(s.day)) TA.size = w; safe(() => ui.update()); return true; }
function led(v) { const s = S(), Ld = s.ledger; if (!Ld || !v) return; Ld.today.s_l_fest = (Ld.today.s_l_fest || 0) + v; Ld.month.s_l_fest = (Ld.month.s_l_fest || 0) + v; }
function read(it) { if (!it || !it.fest) return false; const id = it.fest, B = (FT().brief || {})[id];
  if (id === 'start' || !B || !wahlOffen(id) || !window.STORY) return false;   // normaler Brief
  const lines = it.lines || [tx(B.x)], w = wahlVon(id), mk = (i) => ({ id: 'fw' + i, label: (w === i ? '» ' : '') + tx(B.w[i]), run: () => waehle(id, i) });
  STORY.dialog('rosi', lines, { mood: 'idee', letter: false, choices: [mk(0), mk(1), mk(2), { id: 'later', label: window.t ? t('s_ui_later') : tx(L('Später', 'Later')), run() { } }] }); return true; }
// ---------- Ort: Tanne, Buden, Masten am Rathausplatz ----------
let TA = null;   // { y, tx, ty, size, buden: [[x, y, art]], masten: [[x, y]], slots, key, cx, cy (Welt-Mitte), trak: [x, y, dir] }
function planOrt() { const s = S(); if (!window.FESTORT || !rathausOk()) return null; const r = FESTORT.ortVon('platz'); if (!r) return null; let D; try { D = FESTORT.platzDaten(r); } catch (e) { return null; }
  { const hp = r.fl && window.HPLATZ ? safe(() => HPLATZ.festOrt(r, D), null) : null; if (hp) return Object.assign(hp, { key: ortKey(r) }); } /* HPLATZ: Tanne im Fest-Kern des Hauptplatzes */
  const frei = new Set(), MW = SIM.MW || 64; for (const f of D.felder) if (!(f[2] | 0) && !f[3]) frei.add(f[1] * MW + f[0]); const has = (x, y) => frei.has(y * MW + x);
  const m = D.mitte || [0, 0], tuer = safe(() => { const b = SIM.bOf(r.bid); return b ? SIM.doorOf(b) : null; }, null) || [m[0], m[1]];
  const nahTuer = (x, y) => Math.abs(x - tuer[0]) <= 1 && Math.abs(y - tuer[1]) <= 1;
  let best = null, bs = 1e9; for (const f of D.felder) { const x = f[0], y = f[1]; if (!(has(x, y) && has(x + 1, y) && has(x, y + 1) && has(x + 1, y + 1))) continue; if (nahTuer(x, y) || nahTuer(x + 1, y) || nahTuer(x, y + 1) || nahTuer(x + 1, y + 1)) continue;
    const d = Math.hypot(x + 1 - m[0], y + 1 - m[1]), sc = Math.abs(d - 3.6) + (d < 2.4 ? 3 : 0); if (sc < bs) { bs = sc; best = [x, y]; } }
  if (!best) return null; const [tx0, ty0] = best, belegt = new Set([ty0 * MW + tx0, ty0 * MW + tx0 + 1, (ty0 + 1) * MW + tx0, (ty0 + 1) * MW + tx0 + 1]), cx = tx0 + 1, cy = ty0 + 1;
  const nimm = (x, y) => { belegt.add(y * MW + x); }, freiN = (x, y) => has(x, y) && !belegt.has(y * MW + x) && !nahTuer(x, y);
  // zwei Buden seitlich (nicht zwischen Tür und Tanne)
  const buden = []; { const c = D.felder.filter(f => freiN(f[0], f[1])).map(f => { const dx = f[0] + 0.5 - cx, dy = f[1] + 0.5 - cy, d = Math.hypot(dx, dy); return [f[0], f[1], Math.abs(d - 2.9) + (Math.hypot(f[0] - tuer[0], f[1] - tuer[1]) < d ? 1.5 : 0)]; }).sort((a, b) => a[2] - b[2]);
    for (const q of c) { if (buden.length >= 2) break; if (buden.some(b => Math.abs(b[0] - q[0]) + Math.abs(b[1] - q[1]) < 3)) continue; buden.push([q[0], q[1], buden.length]); nimm(q[0], q[1]); } }
  // vier Masten für die Lichterketten (je Viertel einer, 4–6 Felder weg)
  const masten = []; for (let qd = 0; qd < 4; qd++) { let mb = null, ms = 1e9; for (const f of D.felder) { if (!freiN(f[0], f[1])) continue; const dx = f[0] + 0.5 - cx, dy = f[1] + 0.5 - cy, a = Math.atan2(dy, dx), q = Math.floor(((a + Math.PI * 2 + Math.PI / 4) % (Math.PI * 2)) / (Math.PI / 2)); if (q !== qd) continue; const d = Math.hypot(dx, dy), sc = Math.abs(d - 4.8); if (d < 3.4 || d > 7) continue; if (sc < ms) { ms = sc; mb = [f[0], f[1]]; } } if (mb) { masten.push(mb); nimm(mb[0], mb[1]); } }
  // Stehplätze um die Tanne (vorn zuerst), je Feld bis 3 (Viertel 0, 3, 1)
  const fe = D.felder.filter(f => freiN(f[0], f[1])).concat(D.rand || []).filter(f => !belegt.has(f[1] * MW + f[0]))
    .map(f => [f[0], f[1], Math.hypot(f[0] + 0.5 - cx, f[1] + 0.5 - cy) + (f[0] + f[1] < tx0 + ty0 ? 1.6 : 0)]).sort((a, b) => a[2] - b[2]);
  const slots = []; for (const f of fe) for (const q of [0, 3, 1]) slots.push([f[0] * T + (q & 1) * 8 + 4, f[1] * T + (q >> 1) * 8 + 6, f[0], f[1]]);
  // Traktor (nur am Baum-Tag): nächstes Straßenfeld
  let trak = null; { let bd = 1e9; for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const x = cx + dx, y = cy + dy; const road = safe(() => !!(SIM.istStr && SIM.istStr(SIM.ter(x, y))) || !!(SIM.isRoad && SIM.isRoad(x, y)), false); if (!road) continue; const d = Math.hypot(dx, dy); if (d < bd) { bd = d; const h = safe(() => !!(SIM.istStr(SIM.ter(x + 1, y)) || SIM.istStr(SIM.ter(x - 1, y))), false); trak = [x, y, h ? 0 : 1]; } } }
  return { tx: tx0, ty: ty0, cx: cx * T, cy: cy * T, buden, masten, slots, trak, key: ortKey(r) }; }
const ortKey = r => safe(() => r.bid + ':' + (SIM.terVer | 0) + ':' + (SIM.occVer | 0) + ':' + S().b.length + (r.fl && window.FLAECHE ? ':f' + r.fl + ':' + FLAECHE.version(r.fl) : '') /* HPLATZ */, '');
// ---------- Ablauf je Tag ----------
// Frostlight-Phasen (Tag im Jahr dj, Stunde h): 36 vor 13 Uhr: nichts · 36 13–16 Uhr: Aufstellen · 36 ab 16 Uhr bis 40: steht · 38 17 Uhr: Lichter
function frostPhase(dj, h) { if (dj < 36 || dj > 40) return null; if (dj === 36 && h < 13) return 'brief'; if (dj === 36 && h < 16) return 'auf'; return 'steht'; }
function auftilt(h) { return h < 14 ? 0 : h < 15 ? 1 : h < 15.75 ? 2 : 3; }
let lastDJ = -1;
function sichern() { const s = S(), f = st(); if (!f) return; const dj = dJ(s.day), h = stunde(), y = fj(s.day), ph = frostPhase(dj, h);
  if (!ph || ph === 'brief' || !rathausOk() || (window.FOGWICK_DEMO)) { if (TA && (!ph || !rathausOk())) TA = null; return; }
  const r = window.FESTORT && FESTORT.ortVon('platz'); if (!r) { TA = null; return; } const key = ortKey(r);
  if (!TA || TA.y !== y || TA.key !== key) { const p = planOrt(); if (!p) { TA = null; return; } const L0 = f.lauf['frostlight' + y] || (f.lauf['frostlight' + y] = {});
    TA = Object.assign(p, { y, size: Math.max(0, wahlVon('frostlight')), L: L0 }); if (L0.an == null) L0.an = (dj > 38 || (dj === 38 && h >= 20)) ? 1 : 0; }   // später geladen: Lichter brennen schon (nur Deko)
}
// ---------- Leute zum Platz holen ----------
const istKind = p => (p.age | 0) < 13, darf = p => p.st !== 'away' && !p.verletzt && (p.age | 0) >= 6 && !(p.act && (p.act.type === 'schule' || p.act.type === 'bus'));
function holen(slots, n, bisTick, filt, tag) { const s = S(); if (!window.PEOPLE || !slots || !slots.length) return []; const L0 = s.people.filter(p => darf(p) && (!filt || filt(p)) && !(p.act && p.act.fest === tag));
  const c0 = slots[0], dq = p => { const t0 = PEOPLE.posTile ? safe(() => PEOPLE.posTile(p), null) : null, x = t0 ? t0[0] * T : p.x, y = t0 ? t0[1] * T : p.y; return Math.abs(x - c0[0]) + Math.abs(y - c0[1]); };
  L0.sort((a, b) => dq(a) - dq(b)); const out = []; let i = 0;   // die Nächsten zuerst (sonst kommen sie bei großen Städten zu spät)
  for (const p of L0) { if (out.length >= n || i >= slots.length) break; const sl = slots[i++]; try { PEOPLE.go(p, { see: 1, x: sl[2], y: sl[3] }, { type: 'freizeit', see: 1, aussen: 1, until: bisTick, fx: sl[0], fy: sl[1], fest: tag }); out.push(p.id); } catch (e) { /* egal */ } }
  return out; }
function feinPos() { const s = S(); for (const p of s.people) { const a = p.act; if (!a || !a.fest || a.fx == null || p.st !== 'out' || a.fs) continue; if (Math.abs(p.x - a.fx) < 18 && Math.abs(p.y - a.fy) < 18) { p.x = a.fx; p.y = a.fy; } a.fs = 1; } }
function bisTick(hZiel) { const s = S(), h = stunde(); let dh = hZiel - h; if (dh < 0) dh += 24; return s.tick + Math.round(dh * TPH); }
// ---------- Sprechzeilen (höchstens 1 gleichzeitig, DOM über der Figur) ----------
let SAY = null, sayT = 0;
function sprecher(rolle, tag) { const s = S(), gast = p => p.act && p.act.fest === tag && p.st === 'out', G0 = s.people.filter(gast);
  const named = { rosie: 'Rosie', alma: 'Alma', quill: 'Quill', otto: 'Otto', milo: 'Milo', ida: 'Ida', hugo: 'Hugo' };
  if (named[rolle]) return G0.find(p => p.first === named[rolle]) || (rolle === 'hugo' ? null : null);
  if (rolle === 'kind') return G0.find(p => istKind(p)); if (rolle === 'menge' || rolle === 'helfer') return G0.find(p => !istKind(p));
  if (rolle === 'einsam') return G0.find(p => !istKind(p) && s.people.filter(q => q.home === p.home).length === 1);
  if (rolle === 'nachbar') return G0.filter(p => !istKind(p))[1]; return null; }
function sag(liste, tag, fest) { if (SAY || !liste || !liste.length) return false; const tries = liste.slice(); for (let k = 0; k < 6 && tries.length; k++) { const i = fest != null ? 0 : (Math.random() * tries.length) | 0, [r, t0] = tries.splice(i, 1)[0], p = sprecher(r, tag); if (!p) continue; SAY = { p, t: tx(t0), t0: performance.now(), dur: 3600 }; return true; } return false; }
let SEL = null;
function sayDom() { if (!SAY) { if (SEL) SEL.hidden = true; return; } if (!SEL) { SEL = document.createElement('div'); SEL.id = 'fest-say'; document.body.appendChild(SEL); }
  const age = performance.now() - SAY.t0; if (age > SAY.dur || !SAY.p || SAY.p.st === 'in' || SAY.p.st === 'away') { SAY = null; SEL.hidden = true; return; }
  const V = safe(() => G.view, null); if (!V || !V.cam) return; const [sx, sy] = V.toScreen(SAY.p.x, SAY.p.y - 3, 22), X = (sx - V.cam.x) * V.SCALE, Y = (sy - V.cam.y) * V.SCALE;
  if (SEL.textContent !== SAY.t) SEL.textContent = SAY.t; const w = SEL.offsetWidth || 120; SEL.hidden = !(X > -40 && Y > 40 && X < innerWidth + 40 && Y < innerHeight - 20) || document.body.classList.contains('kregie') && false;
  SEL.style.left = Math.round(Math.max(6, Math.min(innerWidth - w - 6, X - w / 2))) + 'px'; SEL.style.top = Math.round(Math.max(56, Y - SEL.offsetHeight - 4)) + 'px'; SEL.style.opacity = String(Math.min(1, age / 200, (SAY.dur - age) / 300)); }
// ---------- Spieler frei? (wie eroeffnungsfilm.js busy) ----------
let lastIn = 0; for (const ev of ['pointerdown', 'keydown', 'wheel']) addEventListener(ev, e => { if (e.target && e.target.closest && e.target.closest('#fest-chip')) return; lastIn = performance.now(); }, true);
function busy() { try { const sh = document.getElementById('sheet'); return !!(window.ui && ui.open) || !!(window.G && (G.ghost || G.tool)) || !!(window.STORY && STORY.showing) || !!(window.REGIE && (REGIE.busy || REGIE.pending)) || !!(sh && !sh.hidden) || !!document.getElementById('sfb-panel') || !!document.querySelector('#kdlg,.fd-card,#gb-card,.k-open,#eof,#ffm') || !!(window.SPURFILM && SPURFILM.playing) || !!(window.EROEFFNUNG && (EROEFFNUNG.playing || (EROEFFNUNG.wartet || []).length)) || !!(G.S && G.S.story && G.S.story.k2 && G.S.story.k2.bahnFast) || safe(() => !!SIM.relocating, false) || performance.now() - lastIn < 2000; } catch (e) { return true; } }
// ---------- Chip (nicht modal) ----------
let CHIP = null;
function chip(text, onTap) { if (!CHIP) { CHIP = document.createElement('button'); CHIP.id = 'fest-chip'; CHIP.type = 'button'; document.body.appendChild(CHIP); CHIP.addEventListener('click', e => { e.stopPropagation(); const f = CHIP._tap; chipWeg(); f && f(); }); }
  CHIP.textContent = text; CHIP._tap = onTap; CHIP.hidden = false; CHIP.classList.add('on'); chipPlatz(); }
// freie Stelle oben in der Mitte suchen (nichts überdecken: Kopfleiste, Ziel-Zeile, Knöpfe, Karten)
function chipPlatz() { if (!CHIP || CHIP.hidden) return; const w = CHIP.offsetWidth, h = CHIP.offsetHeight, x0 = CHIP.getBoundingClientRect().left, R = [];
  for (const e of document.querySelectorAll('#khud,#khud>*,#hband,#hpause,#htempo,#hinfo,#kpins,#mo-gzb,#k2fb,#top,#kq,#kpost,#speed,#nw-bell,#fi-btn,.k-open,.kcard,#kdlg,button,[class*="hud"]')) { if (e === CHIP || CHIP.contains(e)) continue; const st = getComputedStyle(e); if (st.display === 'none' || st.visibility === 'hidden') continue; const q = e.getBoundingClientRect(); if (q.width && q.height && q.top < innerHeight * 0.5) R.push(q); }
  let y = 8; for (let k = 0; k < 80; k++) { const hit = R.find(q => q.left < x0 + w + 4 && q.right > x0 - 4 && q.top < y + h + 4 && q.bottom > y - 4); if (!hit) break; y = Math.ceil(hit.bottom + 6); }
  CHIP.style.top = Math.min(y, innerHeight - h - 8) + 'px'; }
setInterval(chipPlatz, 1000); addEventListener('resize', () => setTimeout(chipPlatz, 100));
function chipWeg() { if (CHIP) { CHIP.hidden = true; CHIP.classList.remove('on'); CHIP._tap = null; } }
// ---------- Höhepunkt: zusehen / Film / Tempo ----------
let HL = null;   // { id, schau, filmOk, ende (Stunde), t0 }
function kamera(x, y, dauer) { if (window.REGIE && REGIE.enabled && G.cine && !REGIE.busy) { try { REGIE.play([['camTo', x, y - 26, Math.min(5, Math.max(G.cine.get().z, 3.6)), dauer || 1.4], ['wait', 0.4], ['back', 0.1]], { live: 1 }); return; } catch (e) { /* egal */ } } safe(() => G.focus(x, y)); }
function schauen(id) { if (!HL || HL.schau) return; HL.schau = 1; try { if (window.ui && ui.open) ui.close(); } catch (e) { /* egal */ } safe(() => ui.tempo1('fest'));
  const c = id === 'frostlight' && TA ? [TA.cx, TA.cy] : platzMitte(); if (c) safe(() => G.focus(c[0], c[1] - 10)); }
function platzMitte() { if (TA) return [TA.cx, TA.cy]; return safe(() => { const r = FESTORT.ortVon('platz'), b = SIM.bOf(r.bid), d = SIM.DB(b); return [(b.x + d.w / 2) * T, (b.y + d.h + 1.5) * T]; }, null); }
function hlEnde() { if (!HL) return; chipWeg(); if (HL.schau) safe(() => ui.tempoZurueck('fest')); HL = null; }
function filmSpielen(id, done) { const f = st(); if (!window.FESTFILM || !FESTFILM.has(id) || f.film[id]) { done && done(false); return false; } f.film[id] = 1;
  const ok = FESTFILM.play(id, () => done && done(true), { j: jahr(S().day) }); if (!ok) { f.film[id] = 0; done && done(false); } return ok; }
// ---------- Frostlight: Lichter an ----------
let LAUF = null;   // Lichter laufen hoch: { t0 }
function lichterAn(vonSpieler) { const s = S(), f = st(); if (!TA || TA.L.an) return; const L0 = TA.L; L0.an = 1; L0.tag = s.day; LAUF = { t0: performance.now() }; f.filmFrei = f.filmFrei || {}; f.filmFrei.frostlight = 1;   // verpasst → im Planer ansehen
  if (!vonSpieler) sag([['rosie', ((FT().say || {}).frostAbend || [])[0][1]]], 'frostlight', 1);
  // Wirkung (nur wenn der Abend wirklich gefeiert wurde – nicht beim späten Laden)
  const w = Math.max(0, wahlVon('frostlight')), LA = [2, 3, 3.5][w], AN = [15, 30, 50][w]; let einsam = 0;
  for (const p of s.people) { p.mood = Math.max(-10, Math.min(10, (p.mood || 0) + LA)); if ((p.age | 0) >= 18 && s.people.filter(q => q.home === p.home).length === 1) { einsam++; safe(() => PEOPLE.relief(p, 15)); safe(() => PEOPLE.mem(p, 'fest')); } }
  ruhm(AN); s.festGlow = Math.max(s.festGlow || 0, 3); f.jahr.frostlight = TA.y; L0.einsam = einsam;
  f.gz.push({ d: s.day + 1, k: 'frostlight', w, n: einsam }); safe(() => ui.banner(tx(FT().banner.frostlight), '#ffe9a0')); try { window.SND && (SND.jingle && SND.jingle('fest') || SND.play('star')); } catch (e) { /* egal */ }
  for (let i = 0; i < 26; i++) safe(() => SIM.addP('spark', TA.cx + (Math.random() - 0.5) * 22, TA.cy + (Math.random() - 0.5) * 12, { z: 10 + Math.random() * 50, vx: (Math.random() - 0.5) * 30, vz: 10 + Math.random() * 20, life: 1.1, col: i % 3 ? '#ffd27a' : '#fff6dc' }));
  safe(() => G.save && G.save()); }
function ruhm(v) { const s = S(); if (window.G && G.debug && G.debug.fame) { try { G.debug.fame(v, 'fest'); return; } catch (e) { /* egal */ } } s.ansehen = (s.ansehen || 0) + v; }
// Frostlight-Abend steuern (Tag 38): ab 16:30 kommen die Leute („um fünf“), Lichter in der Dämmerung um 18:30 (vorher ist es im Spiel noch hell:
// SIM.dayLight wird erst ab 17:45 dunkel) – Höhepunkt 18:30–20 Uhr bei ×1
const LICHT_H = 18.5;
function frostAbend(dj, h) { const s = S(), f = st(); if (!TA) return; const y = TA.y, L0 = TA.L;
  if (dj === 38 && h >= 15.5 && h < 20 && !L0.geholt) { L0.geholt = 1; const n = Math.min(TA.slots.length, 60); L0.gaeste = holen(TA.slots, n, bisTick(20.4), null, 'frostlight'); }   // „komm um fünf zum Platz“
  if (dj === 38 && h >= LICHT_H && h < 20 && !L0.an && !HL && !L0.hl) { L0.hl = 1; HL = { id: 'frostlight', t0: performance.now(), rest: 15000, ende: 20, schau: 0 };
    if (!busy() && !(G.paused)) { schauen('frostlight'); chip(tx(FT().chip.licht), () => { lichtSchalter(true); }); }
    else chip(fill(tx(FT().chip.beginnt), { fest: tx(FT().name.frostlight) }), () => { schauen('frostlight'); if (!L0.an) chip(tx(FT().chip.licht), () => lichtSchalter(true)); else filmSpielen('frostlight'); }); }
  if (HL && HL.id === 'frostlight') {
    if (!L0.an) { const dt = Math.min(250, performance.now() - (HL.tl || performance.now())); HL.tl = performance.now(); if (!G.paused && !filmAn()) HL.rest -= dt; if (HL.rest <= 0 || h >= LICHT_H + 0.6) lichtSchalter(false); }   // Rosie knipst an: nach 15 s – bei hohem Tempo spätestens 19:06
    if (!HL.schau && !busy() && !G.paused && h < LICHT_H + (20 - LICHT_H) * (2 / 3) && performance.now() - lastIn > 600) { schauen('frostlight'); if (!L0.an) chip(tx(FT().chip.licht), () => lichtSchalter(true)); else { chipWeg(); filmSpielen('frostlight'); } }
    if (h >= HL.ende || dj !== 38) { if (!L0.an && dj === 38) lichterAn(false); hlEnde(); } }
  void y; void f; }
function lichtSchalter(vonSpieler) { if (!TA || TA.L.an) return; chipWeg(); const frei = HL && HL.schau;
  if (frei && filmSpielen('frostlight', () => lichterAn(vonSpieler))) return;   // erster Abend: Film zeigt das Anknipsen, danach brennen die Lichter
  lichterAn(vonSpieler);
  if (frei && window.REGIE && REGIE.enabled && G.cine && st().film.frostlight) safe(() => REGIE.play([['camTo', TA.cx, TA.cy - 34, Math.min(5.5, Math.max(G.cine.get().z, 4)), 2.2], ['wait', 3.2], ['camTo', TA.cx, TA.cy - 20, Math.max(3, G.cine.get().z - 0.6), 2], ['back', 0.2]], { live: 1 })); }   // Kurzfassung ab dem 2. Jahr
const filmAn = () => !!(window.FESTFILM && FESTFILM.playing);
// ---------- Last Night ----------
let LN = null;   // { y, L, bursts }
function lastNight(dj, h) { const s = S(), f = st(); const y = fj(s.day), k = 'lastnight' + y, L0 = f.lauf[k] || (f.lauf[k] = {});
  if (dj === 39 && h >= 21.5 && !L0.geholt && rathausOk()) { L0.geholt = 1; const sl = TA ? TA.slots : slotsPlatz(); L0.gaeste = holen(sl, Math.min((sl || []).length, 70), bisTick(0.7), null, 'lastnight'); }
  if (dj === 39 && h >= 23.83 && !L0.hl && rathausOk()) { L0.hl = 1; HL = { id: 'lastnight', t0: performance.now(), ende: 0.34, schau: 0, nacht: 1 };
    if (!busy() && !G.paused) schauen('lastnight'); else chip(fill(tx(FT().chip.beginnt), { fest: tx(FT().name.lastnight) }), () => schauen('lastnight')); }
  if (dj === 39 && h >= 23.97 && !L0.zehn && L0.hl) { L0.zehn = 1; SAY = null; sag([((FT().say || {}).lastnight || [])[0]], 'lastnight', 1); }
  if (dj === 39 && h < 6 && L0.hl && !L0.null) { L0.null = 1; mitternacht(L0, y); }   // Achtung: der Spieltag wechselt erst um 6 Uhr – Mitternacht ist noch Tag 39
  if (HL && HL.id === 'lastnight') { if (!HL.schau && !busy() && !G.paused && (h >= 23 || h < 0.1) && performance.now() - lastIn > 600) schauen('lastnight'); if ((h >= HL.ende && h < 6) || dj !== 39) hlEnde(); }
  if (dj === 39 && L0.null && h < 0.7 && !SAY && Math.random() < 0.02) sag(((FT().say || {}).lastnight || []).slice(1), 'lastnight');
  if (dj === 39 && h >= 22.5 && h < 23.9 && !SAY && Math.random() < 0.012) sag(((FT().say || {}).lastnight || []).slice(1, 3), 'lastnight'); }
function slotsPlatz() { const r = window.FESTORT && FESTORT.ortVon('platz'); if (!r) return []; try { const D = FESTORT.platzDaten(r), sl = FESTORT.slots(r, D); return sl.map(q => [q.px, q.py, q.x, q.y]); } catch (e) { return []; } }
function mitternacht(L0, y) { const s = S(), f = st(), w = Math.max(0, wahlVon2('lastnight', y)), c = platzMitte() || [32 * T, 32 * T];
  const LA = [1.5, 2.5, 3][w], AN = [10, 25, 45][w]; for (const p of s.people) p.mood = Math.max(-10, Math.min(10, (p.mood || 0) + LA)); ruhm(AN); s.festGlow = Math.max(s.festGlow || 0, 2); f.jahr.lastnight = y;
  if (w >= 1 && window.K2 && K2.fireworks) safe(() => K2.fireworks(c[0], c[1] - 10, w === 2 ? 5200 : 2000)); else funken(c, 4200);
  if (w === 2) { const ad = s.people.filter(p => (p.age | 0) >= 18 && p.act && p.act.fest === 'lastnight'); let n = 0; for (let i = 0; i < ad.length && n < 2; i++) for (let j = i + 1; j < ad.length && n < 2; j++) { const a = ad[i], b = ad[j]; if (safe(() => PEOPLE.relOf(a, b), 99) < 30) { safe(() => { PEOPLE.relAdd(a, b, 22); PEOPLE.relAdd(b, a, 22); }); n++; } } L0.freunde = n; }
  BOOM = { t0: performance.now(), w, c }; safe(() => ui.banner(fill(tx(FT().banner.lastnight), { j1: y + 1 }), '#ffe9a0')); try { window.SND && (SND.jingle && SND.jingle('fest') || SND.play('star')); } catch (e) { /* egal */ }
  f.gz.push({ d: s.day + 1, k: 'lastnight', w, y, h: 7, r: rueckblick(y) }); safe(() => G.save && G.save()); }
function wahlVon2(id, y) { const f = st(); const w = f && f.wahl[id + y]; return w == null ? -1 : w; }
let BOOM = null;
function funken(c, ms) { const s = S(), L0 = s.people.filter(p => p.act && p.act.fest === 'lastnight' && p.st === 'out').slice(0, 16), t0 = performance.now();
  const iv = setInterval(() => { if (performance.now() - t0 > ms) { clearInterval(iv); return; } for (const p of L0) if (Math.random() < 0.5) safe(() => SIM.addP('spark', p.x + 3, p.y - 1, { z: 8 + Math.random() * 2, vx: (Math.random() - 0.5) * 24, vz: 6 + Math.random() * 10, life: 0.35 + Math.random() * 0.2, col: Math.random() < 0.5 ? '#fff6c0' : '#ffd27a' })); }, 90); void c; }
// ---------- Zeitung am Morgen danach (Glocke / Gazette-Zeile) ----------
function zeitung() { const s = S(), f = st(); if (!f.gz.length || !window.NEWS) return; const h = stunde();
  for (const g of f.gz.slice()) { if (s.day < g.d || (s.day === g.d && h < (g.h || 7))) continue; f.gz.splice(f.gz.indexOf(g), 1); const Z = FT().gz || {}, kopf = tx(FT().gzKopf) + ': ';
    if (g.k === 'frostlight') { add(() => tx(FT().gzKopf) + ': ' + tx(Z.frostlight[g.w])); add(() => tx(FT().gzKopf) + ': ' + tx(Z.frostZusatz)); if (g.n) add(() => tx(FT().gzKopf) + ': ' + fill(tx(Z.frostEinsam), { n: g.n })); }
    if (g.k === 'lastnight') { add(() => tx(FT().gzKopf) + ': ' + fill(tx(Z.lastnight[g.w]), { j1: g.y + 1 })); const r = g.r || rueckblick(g.y); add(() => tx(FT().gzKopf) + ': ' + fill(tx(Z.rueckKopf), { j: g.y }) + ' – ' + fill(tx(Z.rueckZeile), r)); } } }
function add(t) { const tt = typeof t === 'function' ? beideL(t) : t; /* LW3-9 */ safe(() => NEWS.add({ k: 'fest_gz', cat: 'meldung', ic: 'fest', col: 'blau', t: tt })); }
function rueckblick(y) { const s = S(), f = st(), a = f.jahrStart && f.jahrStart.y === y ? f.jahrStart : { pop: s.people.length, b: s.b.length, fest: s.festN || 0 };
  const fr = f.lauf['frostlight' + y], mom = fr && fr.an ? tx(FT().name.frostlight) + ', ' + tx(L('3. Dezember', 'December 3')) : tx(L('Der erste Schnee', 'The first snow'));
  return { n: Math.max(0, s.people.length - a.pop), b: Math.max(0, s.b.length - a.b), f: Math.max(0, (s.festN || 0) - a.fest) + (fr && fr.an ? 1 : 0) + 1, moment: mom }; }
function jahrStart() { const s = S(), f = st(), y = jahr(s.day); if (!f.jahrStart || f.jahrStart.y !== y) f.jahrStart = { y, pop: s.people.length, b: s.b.length, fest: s.festN || 0 }; }
// ---------- Läden: Frostlight 1.–3. Dez. +20 %, Last Night Lokale am Abend (Anteil am Tagesumsatz) ----------
function ladenBonus(e) { const s = S(), dj = dJ(s.day - 1), bk = s.lastBk; if (!bk || !rathausOk()) return; let k = 0;
  if (dj >= 36 && dj <= 38 && st().lauf['frostlight' + fj(s.day - 1)]) k = window.FKAL ? 0 : 0.2; /* HPLATZ: Frostlight-Umsatz rechnet festkalender.js (Buden + übrige Läden) */ if (dj === 39 && st().lauf['lastnight' + fj(s.day - 1)] && st().lauf['lastnight' + fj(s.day - 1)].geholt) k = 0.12;
  const g = Math.round((bk.biz || 0) * k); if (g > 0) { s.gold += g; led(g); } void e; }
// ---------- Haupt-Takt ----------
let hookOk = false;
function haken() { if (hookOk || !window.G || !G.on) return; hookOk = true; G.on('event', e => { try { if (e && e.type === 'day') { ladenBonus(e); if (dJ(S().day) === 40) jahrStart(); } } catch (x) { /* egal */ } }); }
function takt() { const s = S(); if (!s || !s.b || !st()) return; haken(); if (!st().jahrStart) jahrStart();
  const dj = dJ(s.day), h = stunde(); briefe(); sichern();
  if (TA) { TA.size = Math.max(0, wahlVon('frostlight')); if (TA.L && TA.L.an == null) TA.L.an = 0;
    const ph = frostPhase(dj, h);
    if (ph === 'auf' && !TA.L.helfer) { TA.L.helfer = 1; const sl = [[TA.tx * T + 34 - 16 + 0, TA.ty * T + 30 - 16 + 0], [TA.tx * T + 44 - 16, TA.ty * T + 46 - 16]].map(([x, y]) => [x + 16, y, Math.floor((x + 16) / T), Math.floor(y / T)]);
      const pl = sl.concat(TA.slots.slice(0, 4)); const hugo = s.people.find(p => p.first === 'Hugo'); TA.L.hg = holen(pl, 4, bisTick(16.2), p => !istKind(p) && (p.age | 0) < 70, 'frostauf'); if (hugo) TA.L.hugo = hugo.id; }
    if (ph === 'auf' && !SAY && Math.random() < 0.01) sag((FT().say || {}).frostVortag, 'frostauf');
    if (dj >= 36 && dj <= 38 && h > 16.2 && h < 20 && !SAY && Math.random() < 0.006) sag(dj === 38 && TA.L.an ? (FT().say || {}).frostAbend.slice(1) : [((FT().say || {}).frostVortag || [])[0]], dj === 38 ? 'frostlight' : 'frostauf');
    frostAbend(dj, h); }
  else if (HL && HL.id === 'frostlight') hlEnde();
  if (dj === 39) lastNight(dj, h); else if (HL && HL.id === 'lastnight') hlEnde();
  feinPos(); zeitung(); lastDJ = dj; }
setInterval(() => { try { takt(); } catch (e) { console.warn('FESTE', e); } }, 250);
// ======================================================================================================
// Zeichnen (render.js-Haken // 29-FEST): Modelle in Figuren-Tiefe, Lichtschein, Auflage (Funkeln, Lichterketten, Kerzen)
// ======================================================================================================
const H0 = () => stunde(), A = () => window.WART;
function modelV(o) { return o; }
let ITEMS = [], itemsKey = '', API = null, IDX = 0;
function sammeln() { const s = S(); ITEMS = []; if (!TA || !window.FESTART) return; const dj = dJ(s.day), h = H0(), ph = frostPhase(dj, h), sn = (s.snow || 0) >= 0.3 ? 1 : 0, nacht = safe(() => SIM.dayLight().dark > 0.4, false), an = TA.L && TA.L.an && !(LAUF && performance.now() - LAUF.t0 < 2600);
  const size = TA.size, bx = TA.tx * T, by = TA.ty * T, pk = window.KRAFT34 && KRAFT34.pakete() ? 16 : 0;   /* 34-KRAFT: Pakete der Spielzeugfabrik unter der Tanne */
  if (ph === 'auf') { const tl = auftilt(h); if (tl < 3) ITEMS.push({ id: 'fest_tanne_auf', v: size | (tl << 2) | (sn << 4), ox: bx - T, oy: by - T, d: bx + by + 30, sh: 0 });
    else ITEMS.push({ id: 'fest_tanne', v: size | (sn << 3) | pk, ox: bx, oy: by, d: bx + by + 32, sh: 1 });
    if (TA.trak && h < 15.5 && window.SLART2) ITEMS.push({ sl: 'tractor', o: { dir: TA.trak[2], trailer: 'empty', lights: nacht ? 1 : 0, wave: 0 }, wx: TA.trak[0] * T + 8, wy: TA.trak[1] * T + 8, d: TA.trak[0] * T + TA.trak[1] * T + 22 }); }
  else if (ph === 'steht') { ITEMS.push({ id: 'fest_tanne', v: size | (an ? 4 : 0) | (sn << 3) | pk, ox: bx, oy: by, d: bx + by + 32, sh: 1 });
    if (dj <= 39) for (const [x, y, art] of TA.buden) ITEMS.push({ id: 'fest_bude', v: (art & 1) | (sn << 1) | ((nacht || h >= 16.5) && h > 9 ? 4 : 0), ox: x * T, oy: y * T, d: x * T + y * T + 16 });
    if (size === 2 || TA.ketten) /* HPLATZ */ for (const [x, y] of TA.masten) ITEMS.push({ id: 'fest_mast', v: sn | (an && (nacht || h >= 16.5) ? 2 : 0), ox: x * T, oy: y * T, d: x * T + y * T + 16 }); }
  ITEMS.sort((a, b) => a.d - b.d); }
function zeichne(it, api) { try {
  if (it.sl) { const sp = SLART2.model(it.sl, it.o); if (!sp) return; api.spr(sp, Math.round(api.OX + (it.wx - 8) - (it.wy - 8) - sp.ax), Math.round(api.OY + (it.wx - 8 + it.wy - 8) / 2 - sp.ay), api.cx, api.cy, it.d); return; }
  if (it.sh && SCH > 0.05) { const sh = A().model('fest_schatten', TA.size); if (sh) api.lit(sh, Math.round(api.OX + it.ox - it.oy - sh.ax), Math.round(api.OY + (it.ox + it.oy) / 2 - sh.ay), 0.3 * SCH, api.cx, api.cy); }   // Schatten nur bei Tageslicht
  const sp = A().model(it.id, it.v); if (!sp) return; const X = Math.round(api.OX + it.ox - it.oy - sp.ax), Y = Math.round(api.OY + (it.ox + it.oy) / 2 - sp.ay);
  if (X - api.cx > api.VW + 8 || Y - api.cy > api.VH + 8 || X + sp.w - api.cx < -8 || Y + sp.h - api.cy < -8) return; api.spr(sp, X, Y, api.cx, api.cy, it.d); } catch (e) { /* egal */ } }
let SCH = 1;
function anfang(api) { if (!TA) return null; SCH = 1 - Math.min(1, safe(() => SIM.dayLight().dark, 0) * 1.4); sammeln(); if (!ITEMS.length) return null; API = api; IDX = 0; return vor; }
function vor(dep) { while (IDX < ITEMS.length && ITEMS[IDX].d <= dep) zeichne(ITEMS[IDX++], API); }
// Birnchen-Liste in Welt-Punkten (nur zur Kamera gewandte), je Größe einmal
const BW = {}; function birnenW(size) { const k = size + ':' + TA.tx + ':' + TA.ty; if (BW[k]) return BW[k]; const bx = TA.tx * T, by = TA.ty * T;
  return BW[k] = FESTART.birnen(size).filter(q => q[4] + q[5] > -0.2).map(q => [bx + q[0], by + q[1], q[2], q[3]]); }
function kette(a, b, n, sag) { const out = []; for (let i = 0; i <= n; i++) { const k = i / n; out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k - Math.sin(k * Math.PI) * sag]); } return out; }
let KET = null, ketK = '';
function ketten() { const k = TA.tx + ':' + TA.ty + ':' + TA.masten.join(';') + ':' + TA.size /* HPLATZ */; if (KET && ketK === k) return KET; ketK = k; KET = []; const g = FESTART.GR[2], top = [TA.cx, TA.cy, g.H * 0.78];
  if (TA.size === 2) /* HPLATZ: zur Spitze nur bei der großen Tanne */ for (const [x, y] of TA.masten) { const mp = [x * T + 8, y * T + 8, FESTART.MAST_Z + 1]; KET.push(kette(top, mp, 26, 4)); }
  for (let i = 0; i < TA.masten.length; i++) { const a = TA.masten[i], b = TA.masten[(i + 1) % TA.masten.length]; if (TA.masten.length < 3) break; KET.push(kette([a[0] * T + 8, a[1] * T + 8, FESTART.MAST_Z + 1], [b[0] * T + 8, b[1] * T + 8, FESTART.MAST_Z + 1], 22, 3.2)); }
  return KET; }
const HX = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const BC = () => (window.FESTART ? FESTART.BIRNE_HEX : ['#ffe6a8']).map(HX);
function licht(dyn, toScreen, cx, cy, dark) { if (!TA || !TA.L) return; const s = S(), dj = dJ(s.day), h = H0(), ph = frostPhase(dj, h); if (ph !== 'steht') return;
  const an = TA.L.an, nk = Math.min(1, dark || 0); if (!an || nk < 0.08) return; const g = FESTART.GR[TA.size], cols = BC();
  // warmer Schein um die Tanne + einige Birnchen-Schimmer
  const [sx, sy] = toScreen(TA.cx, TA.cy, g.H * 0.45); dyn.push([Math.round(sx - cx), Math.round(sy - cy), TA.size ? 46 : 26, [1.5, 1.05, 0.55], 0.5 * nk]);
  const LK = window.FESTLICHT_SPAR !== 0; /* HPLATZ: weniger, dafür größere Lichtpunkte (Leistung) */ const B = birnenW(TA.size); for (let i = 0; i < B.length; i += TA.size ? (LK ? 12 : 5) : (LK ? 8 : 4)) { const q = B[i], [bx, by] = toScreen(q[0], q[1], q[2]); dyn.push([Math.round(bx - cx), Math.round(by - cy), LK ? 10 : 7, cols[q[3]].map(v => v * 1.6), 0.35 * nk]); }
  if (dj <= 39) for (const [x, y] of TA.buden) { const [bx, by] = toScreen(x * T + 8, y * T + 13, 6); dyn.push([Math.round(bx - cx), Math.round(by - cy), 20, [1.5, 0.95, 0.45], 0.45 * nk]); }
  if (TA.size === 2 || TA.ketten) /* HPLATZ */ { for (const [x, y] of TA.masten) { const [mx, my] = toScreen(x * T + 8, y * T + 8, FESTART.MAST_Z + 1); dyn.push([Math.round(mx - cx), Math.round(my - cy), 16, [1.5, 1.1, 0.6], 0.5 * nk]); }
    for (const K0 of ketten()) for (let i = 2; i < K0.length - 1; i += LK ? 8 : 4) /* HPLATZ */ { const q = K0[i], [kx, ky] = toScreen(q[0], q[1], q[2]); dyn.push([Math.round(kx - cx), Math.round(ky - cy), LK ? 8 : 6, cols[i % cols.length].map(v => v * 1.5), 0.3 * nk]); } }
  // Kerzen in den Fenstern (Schein)
  for (const k of kerzen()) { if (LK && k[2] % 3) continue; /* HPLATZ: nur jede dritte Kerze mit Schein */ const [kx, ky] = toScreen(k[0], k[1], 7); const X = Math.round(kx - cx), Y = Math.round(ky - cy); if (X < -10 || Y < -10 || X > 4000 || Y > 4000) continue; dyn.push([X, Y, 6, [1.5, 0.9, 0.35], 0.4 * nk * (0.85 + 0.15 * Math.sin(performance.now() / 160 + k[2]))]); } }
let KZ = [], kzT = 0;
function kerzen() { const now = performance.now(); if (now - kzT < 3000) return KZ; kzT = now; KZ = []; if (!TA || !TA.L || !TA.L.an) return KZ; const s = S();
  for (const b of s.b) { const d = safe(() => SIM.DB(b), null); if (!d || !d.cap || b.closed || !d.home && d.cap && d.jobs) continue; const dr = safe(() => SIM.doorOf(b), null); if (!dr) continue; const sd = ((b.id * 7) % 2) ? 1 : -1;
    KZ.push([dr[0] * T + 8 + sd * 4, dr[1] * T - 1 - Math.abs(sd) * 0, b.id]); if (KZ.length >= 80) break; } return KZ; }
function draw(g, toScreen, cx, cy, VW, VH, dark) { sayDom(); if (!TA || !TA.L) return; const s = S(), dj = dJ(s.day), h = H0(), ph = frostPhase(dj, h); if (ph !== 'steht') return;
  const nk = Math.min(1, dark || 0), now = performance.now(), cols = window.FESTART ? FESTART.BIRNE_HEX : ['#ffe6a8'], g0 = FESTART.GR[TA.size];
  // Lichter laufen von unten nach oben (2,6 s), danach funkeln einzelne Birnchen
  const B = birnenW(TA.size), lauf = LAUF && now - LAUF.t0 < 2600 ? (now - LAUF.t0) / 2600 : -1;
  if (lauf >= 0) { const zz = g0.zb + lauf * (g0.H - g0.zb + 2); for (const q of B) { if (q[2] > zz) continue; const [bx, by] = toScreen(q[0], q[1], q[2]), X = Math.round(bx - cx), Y = Math.round(by - cy); if (X < 0 || Y < 0 || X >= VW || Y >= VH) continue; g.fillStyle = cols[q[3]]; g.fillRect(X, Y, 1, 1); g.globalAlpha = 0.5; g.fillRect(X - 1, Y, 3, 1); g.fillRect(X, Y - 1, 1, 3); g.globalAlpha = 1; } }
  else if (TA.L.an) { const ph2 = Math.floor(now / 380); for (let i = 0; i < B.length; i++) { if (((i * 37 + ph2 * 11) % 23) !== 0) continue; const q = B[i], [bx, by] = toScreen(q[0], q[1], q[2]), X = Math.round(bx - cx), Y = Math.round(by - cy); if (X < 1 || Y < 1 || X >= VW - 1 || Y >= VH - 1) continue; g.globalAlpha = 0.55 + 0.45 * nk; g.fillStyle = '#fffbe8'; g.fillRect(X, Y, 1, 1); g.fillStyle = cols[q[3]]; g.globalAlpha = 0.35 + 0.4 * nk; g.fillRect(X - 1, Y, 1, 1); g.fillRect(X + 1, Y, 1, 1); g.fillRect(X, Y - 1, 1, 1); g.fillRect(X, Y + 1, 1, 1); g.globalAlpha = 1; } }
  // Lichterketten über den Platz (große Stufe)
  if (TA.size === 2 || TA.ketten) /* HPLATZ */ for (const K0 of ketten()) { let px = null, py = null; for (let i = 0; i < K0.length; i++) { const q = K0[i], [kx, ky] = toScreen(q[0], q[1], q[2]), X = Math.round(kx - cx), Y = Math.round(ky - cy);
      if (px != null && X > -2 && Y > -2 && X < VW + 2 && Y < VH + 2) { g.globalAlpha = 0.7; g.fillStyle = '#2a2420'; const n = Math.max(Math.abs(X - px), Math.abs(Y - py)); for (let k = 0; k < n; k++) g.fillRect(Math.round(px + (X - px) * k / n), Math.round(py + (Y - py) * k / n), 1, 1); g.globalAlpha = 1; }
      if (i > 0 && i < K0.length - 1 && i % 2 === 0 && X >= 0 && Y >= 0 && X < VW && Y < VH) { const on = TA.L.an && (lauf < 0 || lauf > 0.8), tw = on && ((i * 13 + Math.floor(now / 520)) % 9 === 0); g.fillStyle = on ? (tw ? '#ffffff' : cols[i % cols.length]) : '#5a5048'; g.globalAlpha = on ? 0.6 + 0.4 * nk : 0.9; g.fillRect(X, Y + 1, 1, 1); g.globalAlpha = 1; }
      px = X; py = Y; } }
  // Kerzen in den Fenstern (ab dem Lichter-Abend, abends)
  if (TA.L.an && nk > 0.25 && lauf < 0) for (const k of kerzen()) { const [kx, ky] = toScreen(k[0], k[1], 7), X = Math.round(kx - cx), Y = Math.round(ky - cy); if (X < 1 || Y < 2 || X >= VW - 1 || Y >= VH - 1) continue;
    const fl = Math.sin(now / 150 + k[2]) > -0.6; g.globalAlpha = nk; g.fillStyle = '#f4ecd8'; g.fillRect(X, Y, 1, 2); g.fillStyle = fl ? '#ffd060' : '#ffb040'; g.fillRect(X, Y - 1, 1, 1); g.globalAlpha = 1; } }
// ---------- Fest-Planer (Haken in festort.js) ----------
function heute() { const s = S(); if (!s) return null; const dj = dJ(s.day); if (!rathausOk()) return null; if (dj === 38) return tx(FT().name.frostlight); if (dj === 39) return tx(FT().name.lastnight); return null; }
function naechstes() { const s = S(), dj = dJ(s.day); let best = null; for (const id of ['frostlight', 'lastnight']) { let n = FESTTAG[id] - dj; if (n < 0) n += JAHR; if (!best || n < best.n) best = { id, n }; } return best; }
function planerHtml() { if (!S() || !window.FESTTXT) return ''; const P = FT().planer, nx = naechstes();
  let h = '<div class="kfo-ort kfe"><b>' + esc(tx(P.kopf)) + '</b><small>' + esc(nx.n === 0 ? tx(FT().name[nx.id]) + ' – ' + tx(P.heute) : fill(tx(P.naechstes), { fest: tx(FT().name[nx.id]), n: nx.n })) + '</small>';
  for (const id of ['frostlight', 'lastnight']) { const w = wahlVon(id), off = wahlOffen(id), B = FT().brief[id];
    h += '<div class="kfe-f"><div class="kfe-k"><b>' + esc(tx(FT().name[id])) + '</b><small>' + esc(tx(FT().datum[id])) + '</small></div>';
    if (off) { h += '<small class="kfe-w">' + esc(w < 0 ? tx(P.nichts) : fill(tx(P.beitrag), { wahl: tx(B.w[w]) })) + '</small><div class="kfe-b">' + [0, 1, 2].map(i => '<button class="' + (w === i ? 'pri' : 'ghost') + '" data-fw="' + id + ':' + i + '"' + (S().gold + (st().bez[wahlKey(id)] || 0) < KOSTEN[id][i] ? ' disabled' : '') + '>' + esc(tx(B.w[i])) + '</button>').join('') + '</div><small class="kfe-h">' + esc(tx(P.aenderbar)) + '</small>'; }
    else if (w >= 0) h += '<small class="kfe-w">' + esc(fill(tx(P.beitrag), { wahl: tx(B.w[w]) })) + '</small>';
    if ((st().film[id] || (st().filmFrei || {})[id]) && window.FESTFILM && FESTFILM.has(id)) h += '<button class="ghost kfe-film" data-ffilm="' + id + '">' + esc(tx(P.film)) + '</button>';
    h += '</div>'; }
  return h + '</div>'; }
function planerBind(el) { if (!el) return; el.querySelectorAll('[data-fw]').forEach(b => b.onclick = () => { const [id, i] = b.dataset.fw.split(':'); if (waehle(id, +i) && window.FESTORT) FESTORT.planer(); });
  el.querySelectorAll('[data-ffilm]').forEach(b => b.onclick = () => { const id = b.dataset.ffilm; try { ui.close(); } catch (e) { /* egal */ } setTimeout(() => { if (window.FESTFILM && FESTFILM.play(id, null, { j: jahr(S().day) })) st().film[id] = 1; }, 120); }); }
// ---------- CSS ----------
{ const c = document.createElement('style'); c.textContent =
  '#fest-chip{position:fixed;left:50%;transform:translateX(-50%);top:62px;z-index:45;min-height:44px;padding:6px 16px 6px 34px;font-family:Px,monospace;font-size:17px;color:#fff3d6;background:#2a1a0ee6;border:2px solid #c9973f;border-radius:22px;box-shadow:0 3px 0 #1a0e06,0 0 12px rgba(255,200,110,.45);cursor:pointer;white-space:normal;text-wrap:balance;line-height:1.15;text-align:left;width:max-content;max-width:min(340px,calc(100vw - 24px))}'   /* 35-KAP: lange Hinweise umbrechen statt abschneiden */
  + '#fest-chip::before{content:"";position:absolute;left:12px;top:50%;width:12px;height:12px;margin-top:-6px;border-radius:50%;background:radial-gradient(circle,#fff6d0 0,#ffc860 45%,rgba(255,170,60,0) 72%);animation:festchip 1.2s ease-in-out infinite}'
  + '@keyframes festchip{50%{transform:scale(1.35);opacity:.7}}#fest-chip[hidden]{display:none}body.kregie #fest-chip{display:none}'
  + '@media (orientation:landscape) and (max-height:500px){#fest-chip{font-size:15px;min-height:40px}}'
  + '@media (max-width:500px){#fest-chip{left:auto;right:10px;transform:none;max-width:calc(100vw - 86px)}}'   /* 35-KAP: Lupe und Glocke links bleiben frei */
  + '#fest-say{position:fixed;z-index:30;pointer-events:none;max-width:min(62vw,260px);padding:4px 9px;font-family:Px,monospace;font-size:15px;line-height:1.15;color:#2a1a0e;background:#fff6e2;border:2px solid #6b4a1c;border-radius:8px;box-shadow:0 2px 0 #00000055;transition:opacity .2s}'
  + '#fest-say::after{content:"";position:absolute;left:50%;bottom:-7px;margin-left:-5px;border:5px solid transparent;border-top-color:#6b4a1c;border-bottom:0}#fest-say[hidden]{display:none}'
  + '.kfe{gap:4px}.kfe-f{display:flex;flex-direction:column;gap:4px;padding:4px 0;border-top:1px dashed rgba(90,64,40,.35)}.kfe-k{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.kfe-k small,.kfe-w,.kfe-h{font-size:13px;line-height:1.25}.kfe-h{opacity:.75}'
  + '.kfe-b{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.kfe-b button{min-height:44px;font-size:13px;line-height:1.1;padding:2px 4px;white-space:normal}.kfe-film{min-height:40px;align-self:flex-start}@media (max-width:520px){.kfe-b{grid-template-columns:1fr}}';
  document.head.appendChild(c); }
// ---------- Test-Hilfe ----------
const test = {
  tag(dj, h) { const s = S(); const y0 = Math.floor(s.day / JAHR) * JAHR; s.day = y0 + dj + (dj < dJ(s.day) ? JAHR : 0); if (h != null) G.setTime(h / 24); TA = null; return [s.day, dJ(s.day), jahr(s.day)]; },
  get ta() { return TA; }, get hl() { return HL; }, get state() { return st(); }, lichtSchalter, waehle, wahlVon, busy, planOrt, sammeln: () => (sammeln(), ITEMS.map(i => i.id + ':' + i.v)), takt, get say() { return SAY && SAY.t; },
};
window.FESTE = { KOSTEN, /* 33-ZIEL: Preise für den Fest-Rabatt */ heute, read, planerHtml, planerBind, anfang, licht, draw, test, get on() { return !!TA; } };
})();
