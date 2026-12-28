// Fogwick – Kapitel 3, Akt 3: Keller-Fenster, zweite Lantern Night, Abendzug (Regie), Wilma zieht ins Grand, Amtsübergabe, Linde, Nebel-Hebel, Endlos-Zug.   // K3-P7
// Ersetzt die leise Dialog-Form aus js/story-k3.js über K3.keller / K3.hebel / K3.finale; Texte nur aus window.K3TXT (js/i18n-k3.js).
// Regeln: jede Szene ist überspringbar (Regie: Tipp) und nachholbar (Linde antippen → „noch einmal ansehen“; Keller jederzeit über die Sternwarte).
//         Der Zug kommt in jeder Lantern Night um 21:40. Zustände werden nie in einem Regie-Befehl gesetzt, immer im Abschluss (auch nach dem Überspringen richtig).
// Haken in fremden Dateien (alle mit „K3-P7“ markiert): story-k3.js (festOffen, festTick, whoX, _p7) · sim.js (fogK, kein Zufalls-Geist mehr, k3Weg) ·
//   render.js (K3FIN.nebel, K3FIN.licht) · audio.js (AUDIO.moment) · ruf.js (mystPlus). Zeichnen: über STADTLEBEN.modelle, Figuren über K3GAST.figuren/tapAt (umhüllt).
// Speicher: S.flags.k3_finale / k3_hebel / k3_keller (wie Vertrag) · k3_linde (blüht) · k3sig {x,y} (Signal) · S.story.k3.{festGes, zugTag, zugN, karten, finTag, verpasst}
{
if (!window.FOGWICK_DEMO && window.K3 && K3._p7 && window.K2X && window.K3TXT && window.STORY_IN) {
const I = window.STORY_IN, X = window.K2X, T3 = window.K3TXT, P7 = K3._p7;
const { tx, say } = I, { k3say, erz, QT } = P7, T16 = 16;
const S_ = () => G.S, F_ = () => G.S.flags, K_ = () => P7.k3(), M_ = () => T3.misc || {};
const toast = s => { try { window.ui && ui.toast && s && ui.toast(s); } catch (e) { /* egal */ } };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const uhr = () => G.S.time * 24, nachtJetzt = () => { const h = uhr(); return h >= 21.5 || h < 6; };
const ease = u => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const snd = k => { try { window.SND && SND.play(k); } catch (e) { /* egal */ } };
const moment = (k, laden) => { try { return !!(window.AUDIO && AUDIO.moment && AUDIO.moment(k, laden)); } catch (e) { return false; } };
const regieAn = () => !!(window.REGIE && REGIE.enabled);
const drin = () => (+F_().kapitel || 1) >= 3;
const cen = b => X.bCenter(b), bahn = () => X.bahnB(), rathaus = () => X.bOfT('rathaus'), hotel = () => { const b = X.bOfT('hotel'); return b && !b.closed ? b : null; };
const frei = p => { try { return I.freiNahe ? I.freiNahe(p[0], p[1]) : p; } catch (e) { return p; } };
const titel = nach => { const A = T3.amt || {}, P = (() => { try { return window.player && player(); } catch (e) { return null; } })(), an = (P && (P.anrede || P.greet)) || 'hallo', o = (nach ? A.nach : A.vor) || {}; return tx(o[an] || o.hallo || ''); };

// ====================== 1) Nebel-Hebel: Nebeldichte, Spuk-Häufigkeit, Ruf, Gäste (jederzeit umstellbar, ohne Kosten) ======================
const HEBEL = ['dicht', 'morgen'];
const hebelSt = () => (G.S && F_().k3_hebel) || null;
const BAL = { dichtMin: 0.8, morgenMin: 0.6, morgenMax: 0.22, myst: 12, gaeste: 1.12, zugGaeste: 1.2, spuk: { dicht: 1, morgen: 3, '': 2 } };   // [S] Startwerte
function fogK(k) {   // sim.js fogK: dicht = der Schleier bleibt (auch bei vollem Herz), morgen = Sonne ab zehn, der Morgennebel bleibt immer
  const h = hebelSt(); if (!h) return k; if (h === 'dicht') return Math.max(k, BAL.dichtMin);
  const u = uhr(), m = u >= 4 && u < 9 ? 1 : u >= 9 && u < 10 ? 10 - u : u >= 3 && u < 4 ? u - 3 : 0;   // weich ein- und ausblenden
  return Math.min(k, BAL.morgenMax) * (1 - m) + Math.max(k, BAL.morgenMin) * m;
}
const mystPlus = () => hebelSt() === 'dicht' ? BAL.myst : 0;
const wohnt = () => !!(window.G && G.S && F_().k3_finale);
const rosieJob = () => { try { return wohnt() ? tx((T3.amt || {}).rosie) : ''; } catch (e) { return ''; } };   // Akte und Finder: nach der Amtsübergabe ist Rosie Bewohnerin
{ const GA = window.K3GAST; if (GA && GA.occF && !GA.occF._p7) { const o0 = GA.occF; GA.occF = function (b) { let v = o0.apply(this, arguments); try { if (hebelSt() === 'morgen') v *= BAL.gaeste; const K = K_(); if (K.zugTag != null && G.S.day - K.zugTag <= 3 && F_().k3_finale) v *= BAL.zugGaeste; } catch (e) { /* egal */ } return v; }; GA.occF._p7 = 1; } }   // mehr Gäste bei Sonne; der Abendzug bringt drei Tage lang Gäste

// ====================== 2) Feste Dinge in der Welt: Linde (blüht), Signal ======================
const objBs = bs => { try { return (SIM.objs || []).find(o => o.bs === bs && !o.fill) || null; } catch (e) { return null; } };
const neuBild = o => { try { window.VIEW && VIEW.changed('o', o); } catch (e) { /* egal */ } };
function lindeSync() { const o = objBs('k3_linde'); if (!o || o.kind !== 'k3_linde') return; const v = F_().k3_linde ? 2 : 1; if (o.v !== v) { o.v = v; neuBild(o); } }
const hatBild = k => !!(window.WART && WART.has && WART.has(k));
function tileFrei(x, y) { try { return x > 0 && y > 0 && x < SIM.MW - 1 && y < SIM.MH - 1 && SIM.occ[y * SIM.MW + x] === 0 && !(SIM.isRoad && SIM.isRoad(x, y)) && !!SIM.canPlace('lamp', x, y); } catch (e) { return false; } }
// Linie des Zugs: eine freie Reihe direkt am Bahnsteig. Rückgabe { ax: 'x'|'y', q (Reihe/Spalte), f (vorderstes Feld), dir, n (Teile 1–3), roll (Felder Anlauf) } oder null
function zugLinie() {
  const b = bahn(); if (!b) return null; const d = SIM.DB(b), MW = SIM.MW, MH = SIM.MH, occ = SIM.occ; let best = null;
  const ok = (x, y) => x >= 1 && y >= 1 && x < MW - 1 && y < MH - 1 && (occ[y * MW + x] === 0 || Z.tiles.has(y * 4096 + x)) && SIM.ter(x, y) !== SIM.TER.WATER;
  const probe = (ax, q, a0, a1) => { const at = a => ax === 'x' ? ok(a, q) : ok(q, a), mid = (a0 + a1) >> 1; if (!at(mid)) return; let lo = mid, hi = mid; while (mid - lo < 10 && at(lo - 1)) lo--; while (hi - mid < 10 && at(hi + 1)) hi++;
    for (const dir of [1, -1]) { const f = dir > 0 ? Math.min(hi, a1 + 2) : Math.max(lo, a0 - 2), raum = dir > 0 ? f - lo + 1 : hi - f + 1, n = Math.min(3, Math.floor(raum / 3)); if (n < 1) continue;
      let str = 0, vorn = 0; for (let i = 0; i < n * 3; i++) { const a = f - dir * i, x = ax === 'x' ? a : q, y = ax === 'x' ? q : a; if (SIM.isRoad && SIM.isRoad(x, y)) str++;
        const vx = ax === 'x' ? x : x + 1, vy = ax === 'x' ? y + 1 : y; if (vx < MW && vy < MH && occ[vy * MW + vx] !== 0 && !(vx >= b.x && vx < b.x + d.w && vy >= b.y && vy < b.y + d.h)) vorn++; }   // Bäume/Häuser direkt davor würden den Zug verdecken
      const roll = Math.min(4, raum - n * 3), lang = (ax === 'x') === (d.w >= d.h) ? 6 : 0, sc = n * 20 + roll - str * 4 - vorn * 6 + lang; if (!best || sc > best.sc) best = { ax, q, f, dir, n, roll, sc }; } };
  if (b.t === 'bahnsteig') { probe('x', b.y + d.h, b.x, b.x + d.w - 1); probe('x', b.y - 1, b.x, b.x + d.w - 1); probe('y', b.x + d.w, b.y, b.y + d.h - 1); probe('y', b.x - 1, b.y, b.y + d.h - 1); }
  if (best) return best;
  // kein Platz für 3 freie Felder: der Zug steht trotzdem da – auf eigener Ebene über dem Gelände, ganz in der Nebelwand, ohne ein Feld zu belegen
  const q = Math.min(MH - 2, b.y + d.h), f = Math.max(7, Math.min(MW - 2, b.x + d.w + 1)); return { ax: 'x', q, f, dir: 1, n: 2, roll: 0, sc: 0, ueber: 1 };
}
function signalPlatz() {
  const F = F_(), b = bahn(); if (!b) return null; if (F.k3sig && tileFreiOderSignal(F.k3sig.x, F.k3sig.y)) return F.k3sig;
  const d = SIM.DB(b), L = zugLinie(), kand = [];
  if (L) { const q2 = L.q + (L.ax === 'x' ? (L.q > b.y ? 1 : -1) : (L.q > b.x ? 1 : -1)); for (let i = 0; i < 6; i++) { const a = L.f - L.dir * i; kand.push(L.ax === 'x' ? [a, q2] : [q2, a]); } }   // hinter dem Gleis, vorn bei der Lok
  for (let r = 2; r <= 4; r++) for (let dy = -r; dy <= d.h - 1 + r; dy++) for (let dx = -r; dx <= d.w - 1 + r; dx++) kand.push([b.x + dx, b.y + dy]);
  const aufLinie = (x, y) => !!L && (L.ax === 'x' ? y === L.q : x === L.q) || y === b.y - 1 || y === b.y + d.h || x === b.x - 1 || x === b.x + d.w;   // die vier möglichen Gleis-Reihen bleiben frei
  for (const [x, y] of kand) if (!aufLinie(x, y) && tileFrei(x, y)) { F.k3sig = { x, y }; return F.k3sig; }
  return null;
}
const tileFreiOderSignal = (x, y) => { const o = objBs('k3_signal'); return (o && o.x === x && o.y === y) || tileFrei(x, y); };
function signalSync() {
  if (!hatBild('k3_signal')) return; const K = K_(), F = F_(), soll = !!(K.done.haltepunkt || F.k3_finale) && !!bahn() && bahn().t === 'bahnsteig'; let o = objBs('k3_signal');
  if (!soll) return; const v = Z.on || Z.sigAuf ? 1 : 0;
  if (!o) { const p = signalPlatz(); if (!p) return; o = { kind: 'k3_signal', x: p.x, y: p.y, v, block: true, n: 91900, bs: 'k3_signal' }; SIM.objs.push(o); try { SIM.k3Neu(); } catch (e) { /* egal */ } neuBild(o); return; }
  if (o.v !== v) { o.v = v; neuBild(o); }
}
const signalAuf = an => { Z.sigAuf = an ? 1 : 0; signalSync(); };
const signalPos = () => { const o = objBs('k3_signal'); return o ? [o.x * 16 + 8, o.y * 16 + 8] : null; };

// ====================== 3) Der Abendzug: Lok + bis zu 2 Wagen aus der Nebelwand (eigene Zeichen-Ebene, keine Gleise durch die Stadt) ======================
const Z = { on: 0, L: null, ph: '', t0: 0, dur: 5200, acc: 0, sigAuf: 0, tiles: new Set(), A: null, warm: 0 };
const ROT = { x1: 0, 'x-1': 2, y1: 1, 'y-1': 3 };
function zugTeile(off) {   // Welt-Rechtecke der Teile (px), vorn zuerst; off = Abstand hinter dem Halt (px)
  const L = Z.L, out = []; if (!L) return out;
  for (let i = 0; i < L.n; i++) { const a1 = L.f - L.dir * (3 * i), a0 = a1 - L.dir * 2, lo = Math.min(a0, a1) * 16 - L.dir * off; out.push(L.ax === 'x' ? { x: lo, y: L.q * 16, w: 48, h: 16, lok: !i } : { x: L.q * 16, y: lo, w: 16, h: 48, lok: !i }); }
  return out;
}
const zugOff = () => { if (Z.ph !== 'ein') return 0; const u = Math.min(1, (performance.now() - Z.t0) / Z.dur); return (1 - ease(u)) * Z.L.roll * 16; };
function zugSperre(an) {   // stehender Zug sperrt seine Felder (niemand läuft durch); unsichtbare Sperr-Kacheln wie in k3-welt.js
  try { const O = SIM.objs; for (let q = O.length - 1; q >= 0; q--) if (O[q].bs === 'k3_zug') O.splice(q, 1); Z.tiles.clear();
    if (an && Z.L && !Z.L.ueber) { const L = Z.L; for (let i = 0; i < L.n * 3; i++) { const a = L.f - L.dir * i, x = L.ax === 'x' ? a : L.q, y = L.ax === 'x' ? L.q : a; O.push({ kind: 'bs_x', x, y, v: 0, block: true, n: 93000 + i, bs: 'k3_zug', fill: 1 }); Z.tiles.add(y * 4096 + x); } }
    SIM.k3Neu(); } catch (e) { console.warn('k3 zug', e); }
}
function zugEin(L) { if (Z.on) return; L = L || zugLinie(); if (!L || !hatBild('k3_lok')) { Z.L = null; return; } Z.L = L; Z.on = 1; Z.ph = 'ein'; Z.t0 = performance.now(); Z.acc = 14; zugSperre(1); snd('geist'); setTimeout(() => snd('bus'), 1500); }
function zugSteht(L) { if (!Z.on) zugEin(L); if (Z.on) Z.ph = 'steht'; signalSync(); }
function zugWeg(still) { if (!Z.on) { signalAuf(0); return; } Z.ph = 'aus'; Z.t0 = performance.now(); Z.acc = 30; setTimeout(() => { Z.on = 0; Z.ph = ''; zugSperre(0); signalAuf(0); if (!still) toast(tx(M_().zugFort)); }, 2600); }
function zugZeichne(api) {
  if (api && api.A) Z.A = api.A; if (!Z.on || !Z.L || !api || !api.A || !api.A.model) return; if (Z.ph === 'ein' && performance.now() - Z.t0 >= Z.dur) Z.ph = 'steht';
  if (Z.ph === 'ein' && performance.now() - Z.t0 < 900) return;   // erst kommt die Nebelwand
  if (Z.ph === 'aus' && performance.now() - Z.t0 > 1500) return;   // … und sie nimmt ihn wieder mit
  const ro = ROT[Z.L.ax + Z.L.dir];
  const T = zugTeile(zugOff()); for (let i = 0; i < T.length; i++) { const t = T[i], sp = api.A.model(t.lok ? 'k3_lok' : 'k3_wagen', 1, ro); if (!sp) continue; t.bias = zugBias(i); api.spr(sp, Math.round(api.OX + t.x - t.y - sp.ax), Math.round(api.OY + (t.x + t.y) / 2 - sp.ay), api.cx, api.cy, Z.L.ueber ? 1e7 : t.x + t.w / 2 + t.y + t.h / 2 + t.bias); }
}
// Tiefe je Zugteil: stehen direkt davor (zwei Reihen) nur Bäume und Büsche, rückt der Zug im Bild vor sie – Schrift „FOGWICK“ und Fenster bleiben frei.
// Steht dort ein Gebäude (auch der Bahnsteig), bleibt die echte Reihenfolge: das Haus verdeckt den Zug.
function zugBias(i) {
  const L = Z.L; if (!L.bias) L.bias = []; if (L.bias[i] != null) return L.bias[i]; let bau = 0, nat = 0;
  try { const MW = SIM.MW, MH = SIM.MH, occ = SIM.occ; for (let k = 0; k < 3; k++) { const a = L.f - L.dir * (3 * i + k); for (let v = 1; v <= 2; v++) { const x = L.ax === 'x' ? a : L.q + v, y = L.ax === 'x' ? L.q + v : a; if (x < 0 || y < 0 || x >= MW || y >= MH) continue; const o = occ[y * MW + x]; if (o > 0) bau++; else if (o < 0 && !Z.tiles.has(y * 4096 + x)) nat++; } } } catch (e) { /* egal */ }
  return L.bias[i] = bau ? 4 : nat ? 56 : 4;
}
function zugVorwaermen() { if (Z.warm || !Z.A || !Z.A.model || !hatBild('k3_lok')) return; Z.warm = 1; const L = zugLinie(), ro = L ? ROT[L.ax + L.dir] : 0; try { Z.A.model('k3_lok', 1, ro); Z.A.model('k3_wagen', 1, ro); } catch (e) { /* egal */ } }
function nebel(vp, dt) {   // render.js: Nebelwand am Zugende, beim Einfahren über die ganze Länge; Rauch der Lok
  if (!Z.on || !Z.L || !(dt > 0)) return; const L = Z.L, T = zugTeile(zugOff()), ein = Z.ph !== 'steht' || !!L.ueber, len = L.n * 48, R = Math.random;
  Z.acc += dt * (Z.ph !== 'steht' ? 30 : L.ueber ? 16 : 6.5); let n = 0;
  while (Z.acc >= 1 && n++ < 40) { Z.acc--; const u = ein ? R() * (len + 40) - 20 : len - 6 + R() * 30, a = L.f * 16 + (L.dir > 0 ? 16 : 0) - L.dir * (u + zugOff()), c = L.q * 16 + 8 + (R() - 0.5) * 22, x = L.ax === 'x' ? a : c, y = L.ax === 'x' ? c : a;
    vp.push({ k: 'smoke', x, y, z: L.ueber ? R() * 5 : 3 + R() * 12, vx: (R() - 0.5) * 6, vy: (R() - 0.5) * 6, vz: 1.5, t: 0, life: 4 + R() * 2, r: L.ueber ? 12 : ein ? 9 : 10, fog: 1 }); }
  const k = T[0]; if (k && Z.ph !== 'aus' && R() < dt * 5) { const vx = k.x + k.w / 2 + (L.ax === 'x' ? L.dir * 17 : 0), vy = k.y + k.h / 2 + (L.ax === 'y' ? L.dir * 17 : 0); vp.push({ k: 'smoke', x: vx, y: vy, z: 17, vx: 1.5, vy: -1, vz: 7, t: 0, life: 4 + R() * 2, r: 2.4 });
    if (R() < 0.5) vp.push({ k: 'smoke', x: vx + (R() - 0.5) * 10, y: vy + (R() - 0.5) * 10, z: 3, vx: 0.5, vy: 0, vz: 5, t: 0, life: 3, r: 3, steam: 1 }); }
}
function licht(add) {   // render.js: zwei Lampen vorn und warmes Fensterlicht
  if (!Z.on || !Z.L || Z.ph === 'aus') return; const L = Z.L, T = zugTeile(zugOff()), a = Z.ph === 'ein' ? Math.min(1, (performance.now() - Z.t0) / 1400) : 1;
  T.forEach((t, i) => { const mx = t.x + t.w / 2, my = t.y + t.h / 2; if (!i) { const fx = mx + (L.ax === 'x' ? L.dir * 26 : 0), fy = my + (L.ax === 'y' ? L.dir * 26 : 0); const ux = L.ax === 'x' ? L.dir : 0, uy = L.ax === 'y' ? L.dir : 0; add(fx, fy, 6, 40, [1.5, 1.25, 0.7], 1.0 * a); add(fx + ux * 22, fy + uy * 22, 3, 34, [1.4, 1.18, 0.66], 0.7 * a); add(fx + ux * 46, fy + uy * 46, 2, 28, [1.3, 1.1, 0.62], 0.42 * a);   // Stirnlampe: Kegel nach vorn
      add(mx, my, 12, 46, [1.25, 1.08, 0.8], 0.95 * a); add(mx - ux * 16, my - uy * 16, 10, 18, [1.4, 0.7, 0.3], 0.6 * a); }   // Kessel im Licht, Feuerschein im Führerhaus
    else { for (const k of [-14, 0, 14]) add(mx + (L.ax === 'x' ? k : 0), my + (L.ax === 'y' ? k : 0), 9, 24, [1.35, 1.08, 0.66], 0.8 * a); } });   // erleuchtete Wagenfenster
}
{ const SLm = window.STADTLEBEN; if (SLm && SLm.modelle && !SLm.modelle._p7) { const m0 = SLm.modelle; SLm.modelle = function (api) { const r = m0.apply(this, arguments); try { zugZeichne(api); } catch (e) { /* Bild nie stören */ } return r; }; SLm.modelle._p7 = 1; if (m0._k3bus) SLm.modelle._k3bus = 1; } }

// ====================== 4) Figuren: Wilma in Farbe (wohnt im Grand, Nacht-Weg Hotel → Linde → Fest), Nell am Zug ======================
const W = { e: null, pts: null, pi: 0, ziele: [], halt: 0, t: 0, tag: -1, last: 0, sagt: null };
const N = { e: null };
let szeneAn = 0;   // Regie-Szene läuft: Figuren bewegen sich in Echtzeit
function wEnt() { if (!W.e) { let look = null; try { look = window.K3ART && K3ART.wilmaLook ? K3ART.wilmaLook() : null; } catch (e) { /* egal */ } if (!look) return null; W.e = { kind: 'k3fig', id: 'k3_wilma', st: 'out', talkT: 0, anim: 0, moving: false, age: 22, look, k3: 'wilma', x: 0, y: 0, da: 0 };
    // PEOPLE.lookNow baut das Aussehen neu und ließe dabei Wilmas eigene Teile weg (k3fig: lila Kleid mit Creme, rosa Haarband) – darum bekommt sie immer ihr ganzes Aussehen von P3
    const kalt = () => { try { return SIM.season() === 3 || G.S.rainT > 0 ? 4 : 0; } catch (e) { return 0; } };
    Object.defineProperty(W.e, '_lk', { get: () => look, set() { }, enumerable: false }); Object.defineProperty(W.e, '_lkK', { get: kalt, set() { }, enumerable: false }); } return W.e; }
function wWeg(von, nach) { try { const p = SIM.k3Weg(Math.floor(von[0] / 16), Math.floor(von[1] / 16), Math.floor(nach[0] / 16), Math.floor(nach[1] / 16)); if (p && p.length) return p; } catch (e) { /* egal */ } return [nach]; }
function wLos(start, ziele) {   // ziele: [[px, py, haltSek], …]; nach dem letzten Halt geht sie ins Haus (verschwindet)
  const e = wEnt(); if (!e) return; if (start) { e.x = start[0]; e.y = start[1]; e._px = e.x; e._py = e.y; } e.da = 1; W.ziele = ziele.slice(); W.pts = null; W.t = 0; W.halt = 0; wNaechstes();
}
function wNaechstes() { const e = W.e, z = W.ziele.shift(); if (!z) { e.da = 0; W.pts = null; return; } W.pts = wWeg([e.x, e.y], z); W.pi = 0; W.halt = z[2] || 0; W.t = 0; }
function wSchritt() {
  const e = W.e, now = performance.now(), real = Math.min(0.1, (now - (W.last || now)) / 1000); W.last = now; if (!e || !e.da) return;
  const dt = szeneAn ? real : (G.paused || G.held ? 0 : real * (G.S.speed || 1)); if (!dt) { e.moving = false; return; }
  if (W.pts && W.pi < W.pts.length) { const p = W.pts[W.pi], dx = p[0] - e.x, dy = p[1] - e.y, d = Math.hypot(dx, dy), v = 20 * dt; if (d <= v) { e.x = p[0]; e.y = p[1]; W.pi++; } else { e.x += dx / d * v; e.y += dy / d * v; } e.moving = true; e.anim += dt * 7; return; }
  e.moving = false; W.t += dt; if (W.t >= W.halt) wNaechstes();
}
const tuer = b => { try { const d = SIM.doorOf(b); return [d[0] * 16 + 8, d[1] * 16 + 11]; } catch (e) { return cen(b); } };
const lindePos = () => { try { const f = window.K3WELT && K3WELT.feld('linde'); return f && !f.vor ? K3WELT.pos('linde') : null; } catch (e) { return null; } };
function wNachtWeg() {   // fester Wohnort Zimmer 13: Hotel → Linde → (Fest) → Hotel. Wie oft, entscheidet der Hebel („mehr Spuk-Momente“).
  const K = K_(), h = uhr(), S = S_(); if (!wohnt() || P7.busy() || szeneAn || (W.e && W.e.da)) return; if (!(h >= 22 || h < 1)) return; if (W.tag === S.day || K.zugTag === S.day) return;
  const je = BAL.spuk[hebelSt() || ''] || 2; W.tag = S.day; if (S.day % je) return;
  const hb = hotel(), bb = bahn(), start = hb ? tuer(hb) : bb ? frei(cen(bb)) : null, lp = lindePos() || (bb ? cen(bb) : null); if (!start || !lp) return;
  const ziele = [frei(lp).concat([40])]; if (S.fest && rathaus()) ziele.push(tuer(rathaus()).concat([30])); ziele.push(start.concat([0]));
  wLos(start, ziele); try { G.debug.stat('wilma'); } catch (e) { /* egal */ }
}
function nellAn(p) { if (!window.CHARSK3) return; let look = null; try { look = CHARSK3.look('nell'); } catch (e) { /* egal */ } if (!look) return; N.e = { kind: 'k3fig', id: 'k3_nell_zug', st: 'out', talkT: 0, anim: 0, moving: false, age: 31, look, k3: 'nell', x: p[0], y: p[1], _px: p[0], _py: p[1], _dir: 2, da: 1 }; }
{ const GA = window.K3GAST; if (GA && GA.figuren && !GA.figuren._p7) { const f0 = GA.figuren, t0 = GA.tapAt;
    GA.figuren = function (list) { const r = f0.apply(this, arguments); try { if (G.S && drin()) { wSchritt(); if (W.e && W.e.da) list.push(W.e); if (N.e && N.e.da) list.push(N.e); } } catch (e) { /* Bild nie stören */ } return r; }; GA.figuren._p7 = 1;
    GA.tapAt = function (Xw, Yw) { try { const e = W.e; if (G.S && drin() && e && e.da && Math.abs(Xw - e.x) <= 12 && Math.abs(Yw - (e.y - 3)) <= 14) { wilmaTipp(); return true; } } catch (x) { /* egal */ } return t0 ? t0.apply(this, arguments) : false; }; } }
function wilmaTipp() {   // sie führt weiter zu ihren Fundstücken (js/fund.js, Auslöser „wilma“) – jetzt eben zu Fuß
  if (P7.busy()) return; try { const FU = window.FUND, f = FU && FU.LIST.find(x => x.how === 'wilma' && !FU.has(x.id) && (!x.gebiet || (window.GEBIET && GEBIET.has(x.gebiet)))); if (f && FU.reveal && W.e) { const p = frei([W.e.x + 20, W.e.y + 12]); if (FU.reveal(f.id, p[0], p[1]) !== false) { snd('aufgabe'); return; } } } catch (e) { /* egal */ }
  toast(tx(M_().wilmaWohnt)); }
K3.wilmaWho = () => { if (!(Z.farbig || wohnt())) return null; let look = null; try { look = K3ART.wilmaLook(); } catch (e) { /* egal */ } return look ? { who: 'Wilma', portraitLook: look } : null; };

// ====================== 5) Szenen-Helfer ======================
// Regie an: Kamerafahrt (live, die Stadt lebt weiter). Regie aus: Befehle sofort, Texte als Zettel. done läuft in beiden Fällen genau einmal.
function szene(script, done) {
  let fertig = 0; const ende = () => { if (fertig) return; fertig = 1; szeneAn = Math.max(0, szeneAn - 1); try { done && done(); } catch (e) { console.warn('k3 szene', e); } };
  szeneAn++; let vers = 0;
  const los = () => {
    if (regieAn() && (REGIE.busy || REGIE.pending) && vers++ < 60) return void setTimeout(los, 400);   // ein anderer Moment läuft noch: kurz warten statt ihn zu überfahren
    if (regieAn() && REGIE.play(script, { done: ende, live: 1 })) return;
    ohne();
  };
  const ohne = () => {
    let d = 0; for (const s of script) { if (s[0] === 'call') { const fn = s[1]; setTimeout(() => { try { fn(); } catch (e) { /* egal */ } }, d); } else if (s[0] === 'sfx') { const k = s[1]; setTimeout(() => snd(k), d); } else if (s[0] === 'text') { const tt = s[1]; setTimeout(() => toast(tx(tt)), d); d += 2400; } }
    setTimeout(ende, d + 400);
  };
  los();
}
// Die Uhr bleibt während einer Szene stehen (die Stadt lebt weiter, Nebel und Rauch ziehen): sonst wäre aus 21:38 längst Mitternacht geworden.
let pin = null;
{ const st0 = SIM.step; if (st0 && !st0._p7) { SIM.step = function () { const r = st0.apply(this, arguments); if (pin && G.S) { G.S.time = pin.time; G.S.day = pin.day; } return r; }; SIM.step._p7 = 1; if (st0._k3bus) SIM.step._k3bus = 1; } }
const uhrHalt = an => { pin = an && G.S ? { time: G.S.time, day: G.S.day } : null; };
const zoomZiel = () => { try { return Math.min(6, Math.max(G.cine.get().z + 1, 3.5)); } catch (e) { return 4; } };
const hochkant = () => innerHeight > innerWidth;
const zoomZug = () => { try { return hochkant() ? Math.max(G.cine.get().z + 1, 4.2) : Math.max(G.cine.get().z + 1.2, 4.8); } catch (e) { return 4.5; } };   // der ganze Zug im Bild
const zoomNah = () => { try { const zk = (window.PEOPLEART && PEOPLEART.zoomK) || 1; /* 47-MASS */ return Math.max(G.cine.get().z + 3, (hochkant() ? 7.5 : 8) * zk); } catch (e) { return 7.5; } };   // Nell und Wilma groß im Bild (render.js deckelt selbst)
// Henrys Karte als Postkarte (Stempel), gleiche Form wie Henrys Brief in Kapitel 2 (#k2brief)
function karteZeigen(jahr, text, knopf, done) {
  const c = document.createElement('div'); c.id = 'k2brief'; const t0 = performance.now(); X.scene(1);
  c.innerHTML = '<div class="pm">MARROW<br>JUNCTION<br>· ' + esc(jahr) + ' ·</div><h3>' + esc(tx((T3.names || {}).henry)) + '</h3><p>' + esc(text) + '</p><div class="row"><button class="pri">' + esc(knopf) + '</button></div>';
  c.addEventListener('pointerdown', e => e.stopPropagation()); document.body.appendChild(c); snd('brief');
  c.querySelector('button').onclick = () => { if (performance.now() - t0 < 500) return; c.remove(); X.scene(-1); done && done(); };
}
const weiterTxt = () => tx(X.K2T.misc.weiter);

// ====================== 6) Finale am Bahnsteig (Aufgabe 18) – und zum Nachholen noch einmal (opt.replay) ======================
function finale(opt) {
  const rep = !!(opt && opt.replay), T = QT('abendzug'), F = F_(), K = K_(); if (P7.busy()) return; P7.busy(1); X.scene(1); uhrHalt(1); F.regie_wilma = 1;   // der allererste Wilma-Moment (regie.js) soll hier nicht dazwischenfahren
  const bb = bahn(), rh = rathaus(), B1 = bb ? cen(bb) : (rh ? cen(rh) : [21 * 16, 15 * 16]), C1 = rh ? cen(rh) : B1, z = zoomZiel(), zZ = zoomZug(), zN = zoomNah(), L = zugLinie(), gp = frei(B1), np = frei([B1[0] + 14, B1[1] + 10]);
  const ZM = (() => { if (!L) return B1; const m = L.f - L.dir * Math.min(2.5, L.n * 1.5 - 0.5), c = L.q + 0.5; return L.ax === 'x' ? [(m + 0.5) * 16, c * 16] : [c * 16, (m + 0.5) * 16]; })();   // Bildmitte: Lok und erster Wagen
  const sp = () => signalPos() || B1;
  const geist = () => { try { G.wilmaAt(gp[0], gp[1] - 4, 400); } catch (e) { /* egal */ } };
  const farbig = () => { if (Z.farbig) return; Z.farbig = 1; let p = gp; try { const w = G.wilma; if (w && !w.gone) { p = [w.x, w.y + 4]; w.gone = 1; } } catch (e) { /* egal */ }
    for (let i = 0; i < 34; i++) SIM.addP('spark', p[0] + (Math.random() - 0.5) * 18, p[1] + (Math.random() - 0.5) * 10, { z: 4 + Math.random() * 20, vx: (Math.random() - 0.5) * 14, vz: 12 + Math.random() * 22, life: 1.2 + Math.random(), col: i % 3 ? '#ffd27a' : '#fff3c0' });
    const hb = hotel(), ziele = []; if (rh) ziele.push(tuer(rh).concat([hb ? 30 : 60])); if (hb) ziele.push(tuer(hb).concat([0])); wLos(frei(p), ziele); };
  const ende = () => {
    P7.busy(0); X.scene(-1); uhrHalt(0); if (N.e) N.e.da = 0; Z.farbig = 0;
    if (rep) { zugWeg(1); return; }
    F.k3_finale = 1; K.finTag = G.S.day; K.zugTag = G.S.day; K.festGes = G.S.stat.stadtfest || 0; K.verpasst = 0;
    try { const hb = hotel(); if (hb) { window.VIEW && VIEW.changed('b', hb); } } catch (e) { /* egal */ }
    toast(tx((T3.amt || {}).ein).replace('{titel}', titel(1)));
  };
  const s4 = () => { const amt = tx((T3.amt || {}).ein).replace('{titel}', titel(1)), fw = () => { X.fireworks(C1[0], C1[1] - 10, 3400); if (!moment('feierlich')) try { SND.jingle && SND.jingle('kapitel', 'aufgabe'); } catch (e) { /* egal */ } };
    if (!regieAn()) { fw(); toast(tx(T.f11)); return void setTimeout(ende, 600); }
    szene([['camTo', C1[0], C1[1] - 30, Math.max(2.5, z - 1), 2], ['call', fw], ['text', amt, 3.6], ['text', T.f11, 3.4], ['back', 1.8]], ende); };
  const s3 = () => szene([['camTo', gp[0], gp[1] - 6, zN, 1.4], ['call', farbig], ['sfx', 'aufwerten'], ['text', T.f7, 4.6], ['follow', () => (W.e && W.e.da ? W.e : null), 3.4], ['back', 1.4]], () => { farbig(); k3say([].concat(T.f8, T.f9), { after: () => setTimeout(s4, 250) }); });
  const karte = () => { moment('zart'); const k = T.karte[0]; karteZeigen('1927', tx(k.lines[0]), weiterTxt(), () => k3say(T.f6, { after: () => setTimeout(s3, 250) })); };
  const s2 = () => szene([['camTo', np[0], np[1] - 6, zN, 1.4], ['call', () => nellAn(np)], ['text', T.f4, 4.4], ['back', 1.2]], () => { if (!N.e || !N.e.da) nellAn(np); k3say([].concat(T.f4n, [erz(T.f5)]), { choices: [{ id: 'karte', label: tx(T.uebergeben), run: () => setTimeout(karte, 250) }] }); });
  moment('zart', 1); moment('feierlich', 1);
  szene([['camTo', sp()[0], sp()[1] - 14, zZ + 1, 2], ['call', () => { signalAuf(1); snd('klick'); }], ['text', T.f1, 3.2], ['camTo', ZM[0], ZM[1] - 8, zZ, 1.4], ['call', () => zugEin(L)], ['text', T.f2, 4.4], ['wait', 1.4], ['back', 1.4]],
    () => { signalAuf(1); zugSteht(L); geist(); k3say(T.f3, { after: () => setTimeout(s2, 250) }); });
}

// ====================== 7) Endlos: der Abendzug kommt in jeder Lantern Night, Wilma bringt etwas mit, je Fest eine Karte von Henry ======================
function jahresZug() {
  const E = T3.ENDLOS || {}, K = K_(), T = QT('abendzug'); if (P7.busy()) return; P7.busy(1); X.scene(1); uhrHalt(1);
  const bb = bahn(), rh = rathaus(), B1 = bb ? cen(bb) : (rh ? cen(rh) : [21 * 16, 15 * 16]), z = zoomZiel(), L = zugLinie(), wp = frei(B1), n = K.zugN || 0, ki = K.karten || 0;
  const heim = () => { const hb = hotel(), e = wEnt(); if (!e) return; if (e.da) return; const ziele = []; if (rh) ziele.push(tuer(rh).concat([30])); if (hb) ziele.push(tuer(hb).concat([0])); wLos(wp, ziele); };
  const ende = () => { P7.busy(0); X.scene(-1); uhrHalt(0); K.zugN = n + 1; K.zugTag = G.S.day; K.festGes = G.S.stat.stadtfest || 0; if (ki < (E.karten || []).length) K.karten = ki + 1;
    if (n % 4 === 1) { try { X.gold2(150, 's_l_fest'); SIM.sfx('star'); } catch (e) { /* egal */ } }
    if (n % 3 === 2 && (E.familie || []).length) { try { const l = tx(E.familie[((n / 3) | 0) % E.familie.length]), w = X.k2who('nell'); snd('brief'); G.post.add({ kind: 'info', who: w.who, key: 'nell', title: l.slice(0, 40) + ' …', lines: [l] }); } catch (e) { /* egal */ } }   // etwa jede dritte Lantern Night: ein kleiner Brief von Henrys Familie
    if (ki + 1 === (E.karten || []).length && E.kartenEnde) toast(tx(E.kartenEnde)); };
  const karte = () => { const k = (E.karten || [])[ki]; if (!k) return ende(); toast(tx(E.karteVor).replace('{j}', k[0])); moment('zart'); karteZeigen(k[0], tx(k[1]), weiterTxt(), ende); };
  const rede = () => { heim(); const z0 = (E.zug || [])[n % Math.max(1, (E.zug || []).length)]; if (!z0) return karte(); k3say([{ who: 'wilma', mood: 'lachen', lines: [z0] }], { after: () => setTimeout(karte, 250) }); };
  const sp = signalPos() || B1, zZ = zoomZug(); moment('zart', 1);
  szene([['camTo', sp[0], sp[1] - 14, zZ + 1, 1.6], ['call', () => { signalAuf(1); snd('klick'); }], ['text', T.f1, 2.8], ['camTo', B1[0], B1[1] - 6, zZ, 1.2], ['call', () => zugEin(L)], ['text', n ? T.f2 : (E.zugInfo || T.f2), 4.2], ['wait', 1], ['back', 1.2]],
    () => { signalAuf(1); zugSteht(L); rede(); });
}

// ====================== 8) Fest-Nacht: Zähler, Stimmen, Vorspul-Knopf, Zug um 21:40 ======================
let stimmeT = 0, fastAn = 0;
const festLauf = () => { try { return X.k2().fest || null; } catch (e) { return null; } };
function festStand() {   // 'kein' | 'vor' (heute, vor 21:40) | 'zug' (Zug ist fällig) | 'vorbei'
  const K = K_(), S = S_(), fest = festLauf(), n = S.stat.stadtfest || 0; if (K.festGes == null) K.festGes = F_().k3_finale ? n : Math.min(n, 1);
  if (!fest || n <= K.festGes) return 'kein'; const h = uhr();
  if (S.day === fest.day) return h >= 21.63 || h < 6 ? 'zug' : 'vor';
  return S.day > fest.day ? 'vorbei' : 'kein';
}
const zugDran = () => wohnt() || (P7.aktiv() === 'abendzug');
K3.festOffen = () => { try { return !F_().k3_finale && festStand() === 'kein'; } catch (e) { return true; } };
function zumZug() {   // Vorspul-Knopf: Zeit läuft schneller bis 21:40 (wie am Bahnsteig in Kapitel 2)
  if (!G.S || festStand() !== 'vor' || !zugDran()) return false; const bb = bahn(); if (bb) try { X.camTo(cen(bb)); } catch (e) { /* egal */ }
  try { G.setSpeed(3); } catch (e) { /* egal */ } fastAn = 1; toast(tx(QT('abendzug').lauft)); knopf(); return true;
}
K3.zumZug = zumZug;
function festTick() {
  const st = festStand(), K = K_(), T = QT('abendzug'); if (!zugDran()) return;
  if (fastAn && (st !== 'vor' || uhr() >= 21.55)) { fastAn = 0; try { if (!G.paused) G.setSpeed(1); } catch (e) { /* egal */ } }
  if (st === 'vor') { const fest = festLauf(); if (K.festAn !== fest.day) { K.festAn = fest.day; toast(tx(T.lauft)); stimmeT = performance.now(); } zugVorwaermen(); moment('zart', 1);
    if (!wohnt() && performance.now() - stimmeT > 14000 && P7.ruhig()) { stimmeT = performance.now(); const v = T.stimmen[(K.voice = (K.voice || 0) + 1) % T.stimmen.length]; toast((X.k2who(v[0]).who || '') + ': ' + tx(v[1])); } return; }
  if (st === 'zug') { if (!P7.ruhig()) return; if (wohnt()) jahresZug(); else finale(); return; }
  if (st === 'vorbei') { K.festGes = G.S.stat.stadtfest || 0; if (!wohnt()) { K.verpasst = 1; toast(tx(T.verpasst)); } }   // verpasst: einfach noch einmal feiern – der Zug kommt in jeder Lantern Night
}
K3.festTick = festTick;
// Knopf „Zum Abendzug“ (nur in der ruhigen Lücke sichtbar, nie über einem Fenster)
const css = document.createElement('style');
css.textContent = '#k3zugbtn{position:fixed;left:12px;top:104px;z-index:20;display:none;min-height:42px;padding:6px 16px;font:inherit;font-size:18px;color:#3a2412;background:linear-gradient(#ffe9a8,#e9b95a);border:2px solid #8a5228;border-radius:999px;box-shadow:0 0 0 2px #5a3010,0 4px 10px rgba(20,10,4,.45);white-space:nowrap}'
  + '#k3zugbtn.on{display:block}body.kregie #k3zugbtn{display:none}'
  + '.k3kel{display:flex;flex-direction:column;gap:6px;min-height:0;padding-top:10px}.k3k-bild{position:relative;align-self:center;width:min(100%,calc(34vh * 1.6));aspect-ratio:160/100;flex:none;border:3px solid #5a3010;border-radius:4px;background:#120d10;overflow:hidden}'
  + '.k3k-bild canvas{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;display:block}.k3k-bild button.hot{position:absolute;margin:0;padding:0;min-height:0;background:transparent;border:0;box-shadow:none;border-radius:4px}'
  + '.k3k-txt{display:flex;flex-direction:column;gap:5px;min-width:0;flex:1}.k3k-chips{display:grid;grid-template-columns:1fr 1fr;gap:5px}.k3k-chips button{min-height:40px;margin:0;padding:3px 6px;font-size:17px;line-height:1.05}.k3k-chips button.on{outline:2px solid #c9973f}.k3k-chips button.neu::after{content:"";display:inline-block;width:7px;height:7px;margin-left:6px;border-radius:50%;background:#e9a23a;vertical-align:middle}'
  + '.k3k-pan{min-height:150px;display:flex;flex-direction:column;gap:5px}.k3k-pan p{margin:0;font-size:17px;line-height:1.18}.k3k-pan p.blatt{background:linear-gradient(#fbf3de,#f1e2bc);color:#3a2412;border:2px solid #8a5228;border-radius:4px;padding:6px 9px;font-style:italic}.k3k-pan .row{margin-top:auto}.k3k-pan .row button{min-height:40px}.k3k-pan small{opacity:.8}'
  + '@media (orientation:landscape){.kend .kstats{grid-template-columns:repeat(5,minmax(92px,1fr))}}@media (orientation:landscape) and (max-height:480px){.kend h2{font-size:24px;margin:0}.kend .kstats{margin:2px 0}.kend .kstats div{padding:3px 8px}.kend p{margin:2px 0}}'   // Kapitel-Karte: fünf Werte in einer Reihe, der Knopf bleibt im Bild
  + '@media (max-height:700px){.k3k-bild{width:min(100%,calc(21vh * 1.6))}.k3k-pan{min-height:146px}.k3k-pan p.blatt{padding:4px 8px}.k3k-chips button{min-height:36px}}'
  + '@media (max-height:480px) and (min-width:560px){.k3kel{flex-direction:row;gap:10px;align-items:flex-start;padding-top:0}.k3k-chips{margin-right:50px}.k3k-bild{width:min(44%,calc((100vh - 150px) * 1.6));align-self:flex-start}.k3k-pan{min-height:0}.k3k-chips button{min-height:36px}.k3k-pan p{font-size:16px}}';
document.head.appendChild(css);
const btn = document.createElement('button'); btn.id = 'k3zugbtn'; btn.addEventListener('pointerdown', e => e.stopPropagation()); btn.onclick = () => zumZug(); document.body.appendChild(btn);
function knopf() { let an = false; try { an = !!G.S && drin() && zugDran() && festStand() === 'vor' && !fastAn && P7.ruhig() && !(G.ghost || G.tool) && uhr() < 21.5; } catch (e) { an = false; } if (an) { btn.textContent = tx(QT('abendzug').zumZug); const q = document.getElementById('kq'), r = q && !q.hidden ? q.getBoundingClientRect() : null; if (r && r.width) { btn.style.left = Math.round(r.left) + 'px'; btn.style.top = Math.round(r.bottom + 8) + 'px'; } }   // direkt unter dem Aufgaben-Chip
  btn.classList.toggle('on', an); }

// ====================== 9) Keller der Sternwarte: ein Bild, vier antippbare Stellen; der Hebel ======================
const HOTK = ['orgel', 'messuhr', 'hebel', 'seite'];   // Reihenfolge wie Q.keller.look
let kWahl = -1, kSeite = 0, kTon = 0;
const keysDa = () => { const F = F_(); return !!(F.k3_keller || (F.key_rosie && F.key_victor && F.key_alma)); };
const hebelFrei = () => !!F_().k3_finale;
function kellerBild() { const F = F_(); let c = null; try { c = K3ART.keller({ herz: Math.max(0, Math.min(1, (G.S.herz || 0) / 100)), hebel: F.k3_hebel === 'dicht' ? 'schleier' : F.k3_hebel === 'morgen' ? 'morgen' : null, wahl: kWahl >= 0 ? HOTK[kWahl] : null }); } catch (e) { c = null; } return c; }
function kellerFenster(wahl) {
  const T = QT('keller'), K = K_(), seen = K.seen, M = M_(); if (wahl != null) { kWahl = wahl; kSeite = 0; }
  const HOT = (window.K3ART && K3ART.KELLER_HOT) || {}, hots = HOTK.map((k, i) => { const q = HOT[k]; return q ? '<button class="hot" data-k="' + i + '" aria-label="' + esc(tx(T.look[i][0])) + '" style="left:' + (q[0] * 100) + '%;top:' + (q[1] * 100) + '%;width:' + (q[2] * 100) + '%;height:' + (q[3] * 100) + '%"></button>' : ''; }).join('');
  const chips = T.look.map((d, i) => '<button class="ghost' + (i === kWahl ? ' on' : '') + (seen['k' + i] ? '' : ' neu') + '" data-k="' + i + '">' + esc(tx(d[0])) + '</button>').join('');
  const nGes = T.look.filter((d, i) => seen['k' + i]).length; let pan = '';
  if (kWahl < 0) pan = '<p>' + esc(tx(T.keller)) + '</p><small>' + esc(tx(T.gesehen).replace('{n}', nGes)) + '</small>';
  else if (kWahl === 3 && kSeite > 0) { const ls = T.seite[0].lines; pan = '<p class="blatt">' + esc(tx(ls[kSeite - 1])) + '</p><div class="row"><small>' + kSeite + ' / ' + ls.length + '</small>' + (kSeite < ls.length ? '<button class="pri" id="k3kw">' + esc(t('s_ui_next')) + '</button>' : '') + '</div>'; }
  else if (kWahl === 2 && hebelFrei()) { const H = QT('epilog3'), cur = HEBEL.indexOf(F_().k3_hebel);
    pan = '<p>' + esc(cur >= 0 ? tx(M.hebelJetzt).replace('{h}', tx(H.choices[cur])) : tx(T.look[2][1])) + '</p>' + (cur >= 0 ? '<small>' + esc(tx(M.hebelSatz[cur])) + '</small>' : '')
      + '<div class="row">' + H.choices.map((c, i) => '<button class="' + (i === cur ? 'pri' : 'ghost') + '" data-h="' + i + '">' + esc(tx(c)) + '</button>').join('') + '</div>'; }
  else pan = '<p>' + esc(tx(T.look[kWahl][1])) + '</p>' + (kWahl === 2 ? '<small>' + esc(tx(M.hebelZu)) + '</small>' : '') + (kWahl === 3 ? '<div class="row"><button class="pri" id="k3kl">' + esc(tx(T.lesen)) + '</button></div>' : '');
  ui._sheet('k3keller', '<h2>' + esc(tx((P7.HL().zur || {}).keller)) + '</h2><div class="body k3kel"><div class="k3k-bild" id="k3kb">' + hots + '</div><div class="k3k-txt"><div class="k3k-chips">' + chips + '</div><div class="k3k-pan">' + pan + '</div></div></div>', null, 'kfit');
  const box = document.getElementById('k3kb'), c = kellerBild(); if (box && c) box.insertBefore(c, box.firstChild);
  const fertig = () => { if (!F_().k3_keller && T.look.every((d, i) => seen['k' + i]) && K.seen.kSeite) { F_().k3_keller = 1; } };
  document.querySelectorAll('#sheet [data-k]').forEach(b => { b.onclick = () => { const i = +b.dataset.k; if (i !== 3) seen['k' + i] = 1; kWahl = i; kSeite = 0; snd('klick'); fertig(); kellerFenster(); }; });
  const kl = document.getElementById('k3kl'); if (kl) kl.onclick = () => { kSeite = 1; snd('brief'); kellerFenster(); };
  const kw = document.getElementById('k3kw'); if (kw) kw.onclick = () => { kSeite++; kellerFenster(); };
  if (kWahl === 3 && kSeite >= T.seite[0].lines.length) { seen.k3 = 1; K.seen.kSeite = 1; fertig(); }
  document.querySelectorAll('#sheet [data-h]').forEach(b => { b.onclick = () => hebelStell(+b.dataset.h); });
  if (!kTon) { kTon = 1; try { window.SND && SND.force && SND.force('musik_spuk'); } catch (e) { /* egal */ } }   // die kleine Melodie ist die Orgel
}
function hebelStell(i) {
  const F = F_(), H = QT('epilog3'), erst = !F.k3_hebel; if (!hebelFrei() || F.k3_hebel === HEBEL[i]) return;
  F.k3_hebel = HEBEL[i]; snd('aufwerten'); G.emit('event', { type: 'k3hebel', wahl: HEBEL[i] }); toast(tx((M_().hebelSatz || H.info)[i]));
  if (erst) { ui.close(); k3say([H.answers[i]], { auto: 1 }); } else kellerFenster();
}
function keller() {   // K3.keller: Aufgabe 17 – beim ersten Mal die Tür-Szene, dann das Fenster
  if (!keysDa()) return toast(tx(P7.HL().keyR ? QT('schluessel').g : '')); const T = QT('keller'), seen = K_().seen;
  if (!seen.kIn) { seen.kIn = 1; return k3say(T.scene, { after: () => setTimeout(() => kellerFenster(-1), 200) }); }
  kellerFenster(-1);
}
function hebel() {   // K3.hebel: Aufgabe 19 – Rosie erklärt einmal, dann steht man am Hebel
  const H = QT('epilog3'), K = K_(); if (!hebelFrei()) return keller();
  if (!F_().k3_hebel && !K.seen.hebelIn) { K.seen.hebelIn = 1; return k3say(H.scene, { after: () => setTimeout(() => kellerFenster(2), 200) }); }
  kellerFenster(2);
}
K3.keller = keller; K3.hebel = hebel; K3.finale = finale;

// ====================== 10) Linde und Signal antippen; Rathaus- und Sternwarten-Karte ======================
function lindeTipp() {
  const M = M_(); if (!wohnt()) return toast(tx(M.linde));
  ui._sheet('k3linde', '<h2>' + esc(tx(QT('abendzug').t)) + '</h2><div class="body"><p style="margin-right:46px">' + esc(tx(M.linde)) + '</p><p class="mut">' + esc(tx(QT('abendzug').f10)) + '</p><div class="row"><button class="ghost" id="k3ln">' + esc(tx(M.nochmal)) + '</button><button class="pri" id="k3lz">' + esc(t('s_ui_close')) + '</button></div></div>', null, 'kfit');
  document.getElementById('k3lz').onclick = () => ui.close();
  document.getElementById('k3ln').onclick = () => { ui.close(); setTimeout(() => { if (P7.ruhig()) finale({ replay: 1 }); }, 350); };
}
try { if (window.K3WELT && K3WELT.HOOK) K3WELT.HOOK.linde = lindeTipp; } catch (e) { /* egal */ }
{ const bi0 = G.buildingInfo; if (bi0 && !bi0._p7) { const f = function (b) { const o = bi0.apply(this, arguments); try { if (o && b && G.S && drin() && !b.closed) { o.lines = o.lines || []; o.actions = o.actions || [];
      if (b.t === 'sternwarte' && keysDa()) o.actions.push({ id: 'k3keller', label: tx((P7.HL().zur || {}).keller), fn: () => setTimeout(() => (hebelFrei() && !F_().k3_hebel ? hebel() : keller()), 60) });
      if (b.t === 'rathaus') { if (wohnt()) o.lines.unshift(titel(1)); const idx = K_().i, ab = K3.Q3.findIndex(q => q.id === 'abendzug');
        if (idx >= ab && K_().intro.abendzug && festStand() === 'kein' && !G.S.fest) o.actions.push({ id: 'k3fest', label: tx((G.S.stat.stadtfest || 0) < 2 ? M_().fest2 : X.K2T.Q.stadtfest.sheet), fn: () => setTimeout(() => X.festSheet(), 60) }); }
      if (b.t === 'bahnsteig' && objBs('k3_signal')) o.lines.push(tx(Z.on || Z.sigAuf ? M_().signalAuf : M_().signal));
    } } catch (e) { console.warn('k3 info', e); } return o; }; f._p7 = 1; for (const k in bi0) f[k] = bi0[k]; try { G.buildingInfo = f; } catch (e) { /* egal */ } } }

// ====================== 11) Takt: alles, was vom Spielstand abhängt (auch nach dem Laden mitten in der Fest-Nacht) ======================
function takt() {
  if (!window.G || !G.S || !G.S.story || !drin()) { btn.classList.remove('on'); return; } const F = F_(), K = K_(), S = S_();
  try { lindeSync(); signalSync(); } catch (e) { console.warn('k3 sync', e); }
  try { festTick(); } catch (e) { console.warn('k3 fest', e); }
  // der Zug steht bis zum Morgen am Bahnsteig (auch nach dem Laden), dann nimmt ihn der Nebel wieder mit
  if (!P7.busy() && !szeneAn) { const soll = K.zugTag === S.day && nachtJetzt() && wohnt(); if (soll && !Z.on) zugSteht(); else if (!soll && Z.on && Z.ph === 'steht') zugWeg(); }
  // am Morgen danach blüht die Linde – und hört nicht mehr auf
  if (F.k3_finale && !F.k3_linde && (K.finTag == null || S.day > K.finTag) && P7.ruhig()) { F.k3_linde = 1; lindeSync(); const lp = lindePos(), T = QT('abendzug');
    if (lp && regieAn()) szene([['camTo', lp[0], lp[1] - 10, zoomZiel(), 1.6], ['sfx', 'aufwerten'], ['text', T.f10, 4.2], ['back', 1.4]], () => { }); else toast(tx(T.f10)); }
  try { wNachtWeg(); if (W.e && W.e.da && !szeneAn && !P7.busy()) { const h = uhr(); if (h >= 4.5 && h < 21) W.e.da = 0; } } catch (e) { /* egal */ }
  if (kTon && !(window.ui && ui.open === 'k3keller')) { kTon = 0; try { window.SND && SND.force && SND.force(null); } catch (e) { /* egal */ } }
  knopf();
}
setInterval(() => { try { takt(); } catch (e) { console.warn('k3 finale', e); } }, 500);

// Dev/Test: Fest-Nacht sofort (Aufgabe 18 muss laufen oder das Finale schon gesehen sein) – „K3.dev(18); K3FIN.devNacht()“
function devNacht() { if (!G.S || !drin()) return false; const K = K_(); K.intro.abendzug = 1; festStand(); G.S.stat.stadtfest = Math.max(K.festGes + 1, (G.S.stat.stadtfest || 0) + 1); X.k2().fest = { day: G.S.day, st: [0, 1, 2] }; G.setTime(0.898); return true; }
window.K3FIN = { fogK, mystPlus, wohnt, rosieJob, nebel, licht, titel, BAL, zugLinie, zumZug, festStand, devNacht, get zug() { return Z; }, get wilma() { return W; },
  _t: { finale, jahresZug, keller, hebel, kellerFenster, hebelStell, zugEin, zugSteht, zugWeg, signalAuf, signalSync, lindeSync, lindeTipp, wLos, wNachtWeg, takt, szene } };
}
}
