// Fogwick 1985 – Ortsschild-Auftrag (js/ortsschild-auftrag.js) · 31-ORT
// Steigt Fogwick eine Ortsstufe auf (Brief/Zettel zur nächsten Ebene), wartet am Ortsschild eine kleine Aufgabe „Ortsschild erneuern“:
//  · pulsierende Pinsel-Markierung über dem Schild + Eintrag im Aufgaben-Fenster + einmal ein leiser Hinweis (nie mitten in einer Aktion)
//  · Antippen: Kamera fährt hin, eine Farbrolle streicht in ~3 s das alte Schild zum neuen (Wisch von links nach rechts), +2 Ansehen, zurück
//  · wer nicht tippt: spätestens nach 3 Spieltagen wechselt das Schild still von selbst
// Stufen (Bild: js/art-moment.js, 6 Stufen): 1 Dorf · 2 Markt (K1-Moment in story.js) · 3 Marktgemeinde · 4 Kleinstadt · 5 Große Kleinstadt · 6 Mittelstadt
// Fremde Dateien bleiben unverändert: ORTSSCHILD (story.js) wird hier nur erweitert (stufe/inst/setze), gezeichnet wird über den Zeichen-Haken
// REPARATUR.boden bzw. STADTLEBEN.modelle (render.js reicht dort drawSpriteLit herein). Alte Spielstände: einmal umgezogen (F.ortSt).
(() => {
'use strict';
const G0 = () => window.G, S = () => window.G && G.S, de = () => document.documentElement.lang !== 'en';
const L = (d, e) => ({ de: d, en: e }), tx = o => (o && typeof o === 'object' ? (de() ? o.de : o.en) : o) || '';
const NAMEN = [null, L('Dorf', 'Village'), L('Markt', 'Market town'), L('Marktgemeinde', 'Market borough'), L('Kleinstadt', 'Small town'), L('Große Kleinstadt', 'Large town'), L('Mittelstadt', 'Small city')];
const T = {
  titel: L('Ortsschild erneuern', 'Renew the town sign'),
  ziel: L('Neue Ortsstufe „{s}“ – das Schild am Ortseingang braucht frische Farbe. Tippe auf das Schild.', 'New town level “{s}” – the sign at the town entrance needs fresh paint. Tap the sign.'),
  toast: L('Neue Ortsstufe: {s}! Das Ortsschild wartet auf frische Farbe – tippe drauf, wenn du magst.', 'New town level: {s}! The town sign is waiting for fresh paint – tap it whenever you like.'),
  hin: L('Streichen', 'Paint it'),
  kurz: L('Neue Ortsstufe „{s}“ – frische Farbe fürs Schild am Ortseingang.', 'New town level “{s}” – fresh paint for the sign at the entrance.'),
  moment: L('Frische Farbe – so sieht eine {s} aus!', 'Fresh paint – that is what a {s} looks like!'),
  rosie: L('Das hast du geschafft, {name}. Nicht ich, nicht das Land. Du.', 'You did this, {name}. Not me, not the county. You.'),   // 70-FEIER
  fertig: L('Neues Ortsschild: {s} · +2 Ansehen', 'New town sign: {s} · +2 renown'),
  still: L('Das Ortsschild wurde über Nacht frisch gestrichen: {s}.', 'The town sign got a fresh coat of paint overnight: {s}.'),
  knopf: L('Ortsschild erneuern', 'Renew the town sign'),
};
const fill = (s, st) => String(s).replace('{s}', tx(NAMEN[st] || NAMEN[1]));
const ORT = () => window.ORTSSCHILD;
const toast = m => { try { window.ui && ui.toast && ui.toast(m); } catch (e) { /* egal */ } };
const sfx = n => { try { window.SND && SND.play(n); } catch (e) { /* egal */ } };
const ton = (n, o) => { try { window.TONMOMENT && TONMOMENT.spiel(n, o); } catch (e) { /* egal */ } };

// ---------- Ortsstufe aus dem Spielstand ----------
function ziel() {
  const s = S(), F = s.flags, k2 = (s.story && s.story.k2 && s.story.k2.done) || {}, k3 = (s.story && s.story.k3 && s.story.k3.done) || {}, pop = (s.people || []).length;
  let n = s.stage >= 1 && (F.ortNeu || F.free || F.kapEnd) ? 2 : 1;   // Markt: erst im Stadtstufen-Moment aus Kapitel 1 (wie bisher)
  if (F.free) { if (n >= 2 && pop >= 50) n = 3; if (n >= 3 && pop >= 130) n = 4; if (n >= 4 && pop >= 200) n = 5; if (n >= 5 && pop >= 300) n = 6; return n; }   // freies Spiel: nach Einwohnern
  if (k2.gemeinde) n = Math.max(n, 3); if (k2.kleinstadt) n = Math.max(n, 4); if (k3.nell) n = Math.max(n, 5); if (k3.mittelstadt) n = Math.max(n, 6);
  return n;
}
function stand() {   // einmal je Spielstand: was hing bisher am Ortseingang?
  const s = S(), F = s.flags; if (F.ortSt != null) return F.ortSt | 0;
  const alt = s.stage >= 1 && (F.ortNeu || F.free || F.kapEnd) ? 2 : 1, z = ziel();
  F.ortSt = z > alt ? Math.max(alt, z - 1) : z;   // alter Stand weiter oben: passendes Schild bis eine Stufe darunter, die letzte Stufe darf er selbst streichen
  return F.ortSt;
}

// ---------- ORTSSCHILD erweitern ----------
const M = { lauf: null, css: 0, btn: null, wrapped: 0, hook: 0 };
function erweitern() {
  const O = ORT(); if (!O || O._o31) return !!(O && O._o31); O._o31 = 1;
  const setze0 = O.setze;
  O.stufe = function () { const s = S(); if (!s) return 1; return Math.max(1, Math.min(6, stand())); };
  O.wappen = () => (S() && +S().flags.wappen) | 0;
  O.inst = function () { if (!window.MOMENTART || !S()) return null; const o = this.spot(); if (!o) return null; const s = S(), F = s.flags;
    if (F.ortPop == null || F.ortPopDay !== s.day) { F.ortPop = s.people.length; F.ortPopDay = s.day; }
    if (M.lauf && !M.lauf.fertig) return null;   // während des Streich-Moments zeichnet diese Datei das Schild selbst (danach schon das neue backen)
    try { return { spr: MOMENTART.schild(this.stufe(), F.ortPop, o.d & 1 ? 1 : 0, { wappen: this.wappen() }), x: o.x, y: o.y, kind: 'ortsschild' }; } catch (e) { return null; } };
  O.setze = function () { const r = setze0.apply(this, arguments); try { const F = S().flags; stand(); if (ziel() >= 2 && F.ortSt < 2) F.ortSt = 2; if (F.ortAuf && F.ortSt >= F.ortAuf.zu) F.ortAuf = null; neuBacken(); } catch (e) { /* egal */ } return r; };   // K1-Moment (story.js): die Markt-Tafel kommt sofort, höhere Stufen bleiben kleine Aufträge
  O.auftrag = () => { const F = S() && S().flags; return F && F.ortAuf ? { zu: F.ortAuf.zu, tag: F.ortAuf.tag } : null; };
  O.starten = () => starten();
  return true;
}
function neuBacken() { try { const F = S().flags; F.ortPopDay = -1; window.VIEW && VIEW.ortsschild && VIEW.ortsschild(); } catch (e) { /* egal */ } }

// ---------- Aufgabe verwalten ----------
const ruhig = () => { const G = G0(); return !!(G && G.S) && !(window.STORY && STORY.showing) && !(window.REGIE && (REGIE.busy || REGIE.pending)) && !(window.ui && ui.open) && !G.ghost && !G.tool && !document.getElementById('sfb-panel') && !document.querySelector('.fd-card'); };
function pruefen() {
  const s = S(); if (!s || !s.flags || !ORT() || !erweitern()) return; const F = s.flags; stand(); if (M.lauf || window.__o31stop) return;   // __o31stop: nur für Prüfskripte (Stufen-Bilder)
  const z = ziel();
  if (z > F.ortSt) { if (!F.ortAuf) F.ortAuf = { zu: z, tag: s.day | 0, hin: 0 }; else if (F.ortAuf.zu < z) F.ortAuf.zu = z; }
  if (F.ortAuf && F.ortSt >= F.ortAuf.zu) F.ortAuf = null;
  const A = F.ortAuf; if (!A) return;
  if (!ORT().spot()) return;
  if (!A.hin && ruhig()) { A.hin = 1; toast(fill(tx(T.toast), A.zu)); }
  if ((s.day | 0) >= A.tag + 3 && ruhig()) { F.ortSt = A.zu; F.ortAuf = null; neuBacken(); toast(fill(tx(T.still), F.ortSt)); }   // still nachgeholt
}

// ---------- Markierung über dem Schild ----------
function ico() { const c = document.createElement('canvas'), Mx = ['.kkkkkkkkk..', 'kWWWWWWWWWk.', 'kRRRRRRRRRkk', '.kkRkkkkkk.k', '...R.......k', '......kkkkkk', '......k.....', '.....kwk....', '.....kwk....', '.....kwk....', '.....kwk....', '.....kwk....', '......k.....'],
  pal = { k: '#3a2412', W: '#ffd0b8', R: '#ef6a4a', w: '#d49a52' }; c.width = 36; c.height = 39; const x = c.getContext('2d'); Mx.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i * 3, j * 3, 3, 3); } })); return c; }
function css() { if (M.css) return; M.css = 1; const st = document.createElement('style'); st.textContent =
  '.o31-ziel{position:fixed;z-index:6;width:40px;height:44px;margin:-50px 0 0 -20px;padding:0;border:0;background:none;cursor:pointer;animation:o31z 1.15s ease-in-out infinite;touch-action:manipulation}' +
  '.o31-ziel canvas{width:36px;height:39px;image-rendering:pixelated;filter:drop-shadow(0 0 4px #ffd23c) drop-shadow(0 2px 0 #3a2412aa)}@keyframes o31z{50%{transform:translateY(-4px) scale(1.1);filter:brightness(1.22)}}' +
  '#sheet .o31-auf{display:flex;align-items:center;gap:8px;padding:5px 8px;margin:4px 0 6px;background:#fffaf0;border:2px solid #d9951e;border-radius:9px;box-shadow:inset 0 3px 0 #f6c843}' +
  '#sheet .o31-auf .o31-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}#sheet .o31-auf b{font-weight:400;font-size:16px;color:var(--ink,#3a2412)}#sheet .o31-auf span{color:var(--ink,#3a2412);font-size:13px;line-height:1.2}' +
  '#sheet .o31-auf .o31-k{flex:none;font:inherit;font-size:15px;line-height:1.15;padding:6px 11px;min-height:34px;border-radius:8px;border:2px solid #b8741a;background:#ffd98a;color:#3a2412;cursor:pointer;box-shadow:0 2px 0 #8a5410}';
  document.head.appendChild(st); }
function zielPunkt() { const o = ORT() && ORT().spot(); if (!o) return null; const h = { 1: 30, 2: 31, 3: 31, 4: 40, 5: 46, 6: 33 }[Math.max(1, Math.min(6, (S().flags.ortSt | 0) || 1))] || 32; return [(o.x + (o.d & 1 ? 0.5 : 1.5)) * 16, (o.y + (o.d & 1 ? 1.5 : 0.5)) * 16, h]; }
function marker() {
  const s = S(), G = G0(), A = s && s.flags && s.flags.ortAuf, hide = !A || M.lauf || !ruhig() || !G.clientOf || !!(G.cine && G.cine.on);
  if (hide) { if (M.btn) M.btn.style.display = 'none'; return; }
  css(); if (!M.btn) { const b = M.btn = document.createElement('button'); b.className = 'o31-ziel'; b.type = 'button'; b.appendChild(ico()); b.addEventListener('pointerdown', e => e.stopPropagation()); b.onclick = e => { e.stopPropagation(); starten(); }; document.body.appendChild(b); }
  M.btn.title = tx(T.titel); const p = zielPunkt(); let xy = null; try { xy = p && G.clientOf(p[0], p[1], p[2]); } catch (e) { /* egal */ }
  if (!xy || xy[0] < -30 || xy[1] < -30 || xy[0] > innerWidth + 30 || xy[1] > innerHeight + 60) { M.btn.style.display = 'none'; return; }
  let [x, y] = xy; for (const o of document.querySelectorAll('.k2-ziel')) { if (o.style.display === 'none') continue; const r = o.getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + r.height / 2 + 26; if (Math.abs(ox - x) < 40 && Math.abs(oy - y) < 44) x = ox + 44; }   // nicht auf andere Ziel-Zeichen
  M.btn.style.display = ''; M.btn.style.left = Math.round(x) + 'px'; M.btn.style.top = Math.round(y) + 'px';
}

// ---------- Eintrag im Aufgaben-Fenster (ohne ui.js zu ändern: ui.goals wird nur ergänzt) ----------
function goalsWrap() {
  if (!window.ui || typeof ui.goals !== 'function' || ui.goals._o31) return; const og = ui.goals;
  const w = function () { const r = og.apply(this, arguments); try { const A = S() && S().flags.ortAuf, sh = document.getElementById('sheet'), bd = sh && sh.querySelector('.body'); if (!A || !bd || bd.querySelector('.o31-auf')) return r; css();
    const d = document.createElement('div'); d.className = 'o31-auf'; const tx0 = document.createElement('div'); tx0.className = 'o31-t'; const b = document.createElement('b'); b.textContent = tx(T.titel); const sp = document.createElement('span'); sp.textContent = fill(tx(T.kurz), A.zu);
    const k = document.createElement('button'); k.type = 'button'; k.className = 'o31-k'; k.textContent = tx(T.hin) + ' →'; k.onclick = ev => { ev.stopPropagation(); try { ui.close(); } catch (e) { /* egal */ } setTimeout(starten, 120); };
    tx0.append(b, sp); d.append(tx0, k); const ref = bd.querySelector('.kbrett') || null, main = bd.querySelector('.kg-act:not(.side):not(.brett)');
    if (main && main.parentNode === bd) bd.insertBefore(d, main.nextSibling); else if (ref && ref.parentNode === bd) bd.insertBefore(d, ref); else bd.appendChild(d); } catch (e) { console.warn('o31 goals', e); } return r; };
  w._o31 = 1; for (const k in og) if (!(k in w)) w[k] = og[k]; ui.goals = w;
}

// ---------- Streich-Moment ----------
// Bild: altes und neues Schild als ein gemeinsames Bild; links der Wisch-Kante schon neu (frisch glänzend), rechts noch alt
function vereine(A, B) {
  const ax = Math.max(A.ax, B.ax), ay = Math.max(A.ay, B.ay), w = ax + Math.max(A.w - A.ax, B.w - B.ax), h = ay + Math.max(A.h - A.ay, B.h - B.ay), n = w * h;
  const U = { w, h, ax, ay, alb: new Float32Array(n * 3), nrm: new Float32Array(n * 3), emi: new Float32Array(n * 3), dep: new Float32Array(n).fill(-1e9), sp: new Float32Array(n), lights: [] };
  let x0 = 1e9, x1 = -1e9; for (const S0 of [A, B]) for (let y = 0; y < S0.h; y++) for (let x = 0; x < S0.w; x++) if (S0.dep[y * S0.w + x] > -1e8) { const sx = x - S0.ax; if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; }
  for (const S0 of [A, B]) if (!S0._o31lm) {   // Laternenschein (nachts): Licht der Schild-Lampen grob auf die Bildpunkte gelegt, einmal je Bild
    const lm = S0._o31lm = new Float32Array(S0.w * S0.h * 3), Ls = (S0.lights || []).map(l => [l.X - l.Y + S0.ax, (l.X + l.Y) / 2 - l.Z + S0.ay, l.r * 0.7, l.c]);
    if (Ls.length) for (let y = 0; y < S0.h; y++) for (let x = 0; x < S0.w; x++) { const k = y * S0.w + x; if (S0.dep[k] < -1e8) continue; for (const [lx, ly, r, c] of Ls) { const d = Math.hypot(x - lx, (y - ly) * 1.3), f = d < r ? (1 - d / r) ** 2 : 0; if (f) for (let q = 0; q < 3; q++) lm[k * 3 + q] += c[q] * f; } } }
  return { U, A, B, x0, x1, kante: null, nacht: 0 };
}
function wisch(V, kante) {
  const { U, A, B } = V, k = Math.round(kante); if (V.kante === k) return U; V.kante = k; U.dep.fill(-1e9);
  for (let y = 0; y < U.h; y++) for (let x = 0; x < U.w; x++) { const sx = x - U.ax, neu = sx < k, S0 = neu ? B : A, xx = sx + S0.ax, yy = y - U.ay + S0.ay; if (xx < 0 || yy < 0 || xx >= S0.w || yy >= S0.h) continue;
    const i = yy * S0.w + xx; if (S0.dep[i] < -1e8) continue; const o = y * U.w + x, f = neu && k - sx < 4 ? 1.14 : 1;   // frische Farbe glänzt noch
    U.dep[o] = S0.dep[i]; U.sp[o] = neu && k - sx < 4 ? Math.min(1, S0.sp[i] + 0.35) : S0.sp[i]; for (let c = 0; c < 3; c++) { U.alb[o * 3 + c] = S0.alb[i * 3 + c] * f; U.nrm[o * 3 + c] = S0.nrm[i * 3 + c]; U.emi[o * 3 + c] = S0.emi[i * 3 + c] + U.alb[o * 3 + c] * S0._o31lm[i * 3 + c] * V.nacht; } }
  return U;
}
const BRETT = { 1: [15, 25], 2: [15, 25], 3: [15, 25], 4: [15, 27], 5: [9, 32], 6: [8, 23] };   // Höhe der Tafel je Stufe (für die Rolle)
function zeichne(api) {
  const R = M.lauf; if (!R || !R.V || !api || !api.lit) return; const o = R.o, now = performance.now(), p = Math.max(0, Math.min(1, (now - R.t0) / R.dauer)), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  const V = R.V, nacht = Math.max(0, Math.min(1, (api.dark || 0) * 1.1)); if (Math.abs(nacht - V.nacht) > 0.05) { V.nacht = nacht; V.kante = null; }
  const kante = R.fertig ? 1e6 : V.x0 - 2 + (V.x1 - V.x0 + 6) * e, U = wisch(V, kante);
  const bx = Math.round(api.OX + (o.x - o.y) * 16 - U.ax), by = Math.round(api.OY + (o.x + o.y) * 8 - U.ay);
  // im Moment über allem Gebauten (ein Haus davor verdeckt sonst das Schild); danach sanft ausblenden – darunter liegt das frisch gebackene Schild mit normaler Verdeckung
  const a = R.fertig ? Math.max(0, Math.min(1, 1 - (now - R.tEnde - 450) / 900)) : 1; if (a > 0) api.lit(U, bx, by, a, api.cx, api.cy);
  if (R.fertig || p >= 1) return;
  // Farbrolle an der Wisch-Kante: fährt rasch auf und ab, während sie nach rechts wandert
  const br = BRETT[R.zu] || [15, 25], t = (now - R.t0) / 1000, auf = 0.5 + 0.5 * Math.sin(t * 9.5), zr = br[0] + 2 + (br[1] - br[0] - 4) * auf, wx = Math.round(kante) + 1;
  const d1 = o.d & 1, P = d1 ? [o.x * 16 + 10.5, o.y * 16 + 10.5 - wx, zr] : [o.x * 16 + wx + 10.5, o.y * 16 + 10.5, zr];
  if (!R.rolle) try { R.rolle = MOMENTART.modell('ortsrolle', R.zu, d1); } catch (er) { R.rolle = null; }
  const sp = R.rolle; if (sp) api.lit(sp, Math.round(api.OX + (P[0] - 8) - (P[1] - 8) - sp.ax), Math.round(api.OY + (P[0] - 8 + P[1] - 8) / 2 - (P[2] - 12) - sp.ay), 1, api.cx, api.cy);
  if (now - (R.tr || 0) > 140 && window.SIM && SIM.addP) { R.tr = now; const col = R.farbe; SIM.addP('spark', P[0], P[1], { z: P[2] - 1.5, vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, vz: -4 - Math.random() * 6, life: 0.6, col }); }
}
function hook() {   // in den Zeichen-Durchgang von render.js einhängen (fremde Module werden nur umwickelt). Lieber REPARATUR.boden (vor den Figuren), sonst STADTLEBEN.modelle
  const wrap = (obj, k, tag) => { if (!obj || typeof obj[k] !== 'function') return false; if (obj[k]._o31) return true; const f = obj[k], w = function (api) { const r = f.apply(this, arguments); if (M.aktiv === tag) try { zeichne(api); } catch (e) { /* egal */ } return r; }; w._o31 = 1; for (const q in f) if (!(q in w)) w[q] = f[q]; obj[k] = w; return true; };
  if (window.REPARATUR && REPARATUR.boden && wrap(REPARATUR, 'boden', 'rep')) { M.aktiv = 'rep'; M.hook = 1; return 1; }
  if (window.STADTLEBEN && STADTLEBEN.modelle && wrap(STADTLEBEN, 'modelle', 'sl')) { M.aktiv = 'sl'; M.hook = 2; return 2; }
  return 0;
}
const FARBE = { 1: '#d2a86c', 2: '#f3e8c8', 3: '#f3e8c8', 4: '#f7f3e8', 5: '#f3e8c8', 6: '#e0b040' };
function starten() {
  const s = S(), G = G0(); if (!s || M.lauf) return false; const F = s.flags, A = F.ortAuf; if (!A || !window.MOMENTART) return false; const o = ORT() && ORT().spot(); if (!o) return false;
  if (window.REGIE && REGIE.busy) return false; hook();
  const von = Math.max(1, Math.min(6, F.ortSt | 0)), zu = Math.max(von + 1, Math.min(6, A.zu | 0)), pop = F.ortPop != null ? F.ortPop : s.people.length, d = o.d & 1, op = { wappen: +F.wappen | 0 };
  let V = null; try { V = vereine(MOMENTART.schildModell(von, pop, d, op), MOMENTART.schildModell(zu, pop, d, op)); } catch (e) { console.warn('o31', e); }
  const R = M.lauf = { o, von, zu, V, t0: performance.now() + 1e9, dauer: 3200, farbe: FARBE[zu] || '#f3e8c8', fertig: 0 };
  if (M.btn) M.btn.style.display = 'none';
  neuBacken();   // das Welt-Bild ohne Schild nachbacken – solange zeichnet diese Datei das alte Schild
  const los = () => { R.t0 = performance.now(); sfx('bau'); ton('staub', { x: mx, y: my }); },
    ende = () => { if (M.lauf !== R) return; R.fertig = 1; R.tEnde = performance.now(); F.ortSt = zu; if (F.ortAuf && F.ortAuf.zu <= zu) F.ortAuf = null; s.ansehen = (s.ansehen || 0) + 2;
      ton('glanz', { x: mx, y: my }); sfx('aufwerten'); for (let i = 0; i < 18; i++) try { SIM.addP('spark', mx + (Math.random() - 0.5) * 40, my + (Math.random() - 0.5) * 14, { z: 14 + Math.random() * 18, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 16, vz: 16 + Math.random() * 30, life: 0.9, col: ['#ffd27a', '#ffefc2', '#ffffff'][i % 3] }); } catch (e) { /* egal */ }
      neuBacken(); setTimeout(() => { if (M.lauf === R) M.lauf = null; }, 1600);   // neues Schild ins Welt-Bild backen; solange zeichnet diese Datei es noch darüber (nahtlos)
      setTimeout(() => toast(fill(tx(T.fertig), zu)), 400); };
  const mx = (o.x + (d ? 0.5 : 1.5)) * 16, my = (o.y + (d ? 1.5 : 0.5)) * 16;
  const aus = () => { if (M.lauf === R && !R.fertig) ende(); };   // Regie übersprungen: sofort fertig streichen
  if (window.REGIE && REGIE.enabled && G.cine) {
    const z = Math.min(3.9, Math.max(G.cine.get().z, 3.4));   // knapp unter der Nah-Detail-Schwelle (nahdetail.js: ab 4) – sonst läge die feine Ebene über dem Moment
    const ok = REGIE.play([['camTo', mx, my - 10, z, 1.4], ['call', los], ['text', { de: T.moment.de.replace('{s}', NAMEN[zu].de), en: T.moment.en.replace('{s}', NAMEN[zu].en.toLowerCase()) }, 3.2], ['wait', 0.25], ['call', ende], ['wait', 1], ['text', T.rosie, 3.2] /* 70-FEIER */, ['back', 1.2]], { live: 1, done: aus });
    if (!ok) { M.lauf = null; neuBacken(); return false; }
  } else { los(); setTimeout(ende, R.dauer + 100); }
  return true;
}

// ---------- Takt ----------
setInterval(() => { try { erweitern(); pruefen(); goalsWrap(); if (M.hook !== 1) hook(); } catch (e) { /* egal */ } }, 1000);
(function lauf() { try { marker(); } catch (e) { /* egal */ } setTimeout(() => requestAnimationFrame(lauf), 120); })();
window.ORTAUF = { ziel: () => S() && ziel(), stand: () => S() && stand(), pruefen, starten, get laeuft() { return !!M.lauf; }, _M: M, NAMEN };
})();
