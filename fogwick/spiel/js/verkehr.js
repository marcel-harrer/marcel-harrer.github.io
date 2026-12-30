// Fogwick 1985 – Verkehr (Plan „Straßen frei bauen“, Etappe E2 Autos + E3 Kreuzungen).
// Eigenständig, kein DOM, keine Grafik. Browser: window.VERKEHR · Node: module.exports.
// Alles wird aus dem Gelände abgeleitet (alte Spielstände laufen sofort). Gespeichert wird nur S.kreuz (Stufen > 0).
// Leistung: Tabellen nur bei Gelände-Änderung neu, je Auto und Bild höchstens ein Blick ins nächste Feld, keine Paar-Vergleiche,
// Ampel-Phase ohne Zustand (aus Spielzeit), Wegsuche nur beim Losfahren (mit Zwischenspeicher).
(function (root) {
'use strict';

// ---------- Feste Werte ----------
const T = 16, MITTE = 8;
const LANE = 3;              /* 47-MASS: war 2,5 – Autos sind jetzt 5 breit (Fahrbahn 10): Gegenverkehr berührt sich nicht, Außenkante am Bordstein */
const HALT = 7.5;            /* 47-MASS: war 3 – Autos sind jetzt 13 lang: die Nase bleibt vor Haltelinie und Zebrastreifen */
const HOLD = 7.5;  /* 47-MASS: war 6 (Wagenlänge) */            // altes Feld bleibt belegt, bis das Auto 6 Einheiten im neuen Feld ist → Abstand ≥ 16 beim Aufreihen
const ACC = 190;             // 0 → 58 in 0,3 s (sanft anfahren / bremsen)
const V_STR = 58, V_DIRT = 26, V_KURVE = 40;
const WARTE_MAX = 6, WARTE_BUS = 1.5, STOPP_ZEIT = 0.6, WARTE_SCHLANGE = 25;   // Schlange: wer hinter einem stehenden Auto steht, drängelt nicht nach 6 s
const ZYKLUS = 16;           // Ampel: Hauptachse 55 % (7,5 grün · 0,8 gelb · 0,5 alles rot), Nebenachse Rest
const P_MG = 7.5, P_MY = 8.3, P_MR = 8.8, P_NG = 14.7, P_NY = 15.5;
const DIRT_NAH = 8, CACHE_MAX = 300;
const TER_DIRT = 3, TER_STREET = 4, TER_CROSS = 5, TER_BRUECKE = 6;
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];   // 0 Ost, 1 Süd, 2 West, 3 Nord (Kartenrichtung, y nach unten)
// Stufen-Regeln (Startwerte fürs Balancing, Tabelle 3.4)
const REGEL = { s1: { n: 6, st: 1 }, s2: { n: 20, fuss: 40, st: 3 }, s3: { n: 45, st: 5 }, s4: { st: 8 }, abstand: 3 };

// ---------- Geometrie: Bahn je (Einfahrt-Richtung, Ausfahrt-Richtung) als quadratische Bézier-Kurve im Feld ----------
const GEO = new Array(16);
(function () {
  for (let hi = 0; hi < 4; hi++) for (let ho = 0; ho < 4; ho++) {
    if (ho === ((hi + 2) & 3)) continue;
    const x0 = -DX[hi] * 8 - DY[hi] * LANE, y0 = -DY[hi] * 8 + DX[hi] * LANE;
    const x2 = DX[ho] * 8 - DY[ho] * LANE, y2 = DY[ho] * 8 + DX[ho] * LANE;
    let cx, cy; if (ho === hi) { cx = (x0 + x2) / 2; cy = (y0 + y2) / 2; } else if (DY[hi] === 0) { cx = x2; cy = y0; } else { cx = x0; cy = y2; }
    let L = 0, px = x0, py = y0; for (let k = 1; k <= 24; k++) { const t = k / 24, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t, qx = a * x0 + b * cx + c * x2, qy = a * y0 + b * cy + c * y2; L += Math.hypot(qx - px, qy - py); px = qx; py = qy; }
    GEO[hi * 4 + ho] = { x0, y0, cx, cy, x2, y2, L, kurve: ho !== hi };
  }
})();
const geoPunkt = (g, u, out) => { const t = u <= 0 ? 0 : u >= g.L ? 1 : u / g.L, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t; out[0] = a * g.x0 + b * g.cx + c * g.x2; out[1] = a * g.y0 + b * g.cy + c * g.y2; out[2] = 2 * (1 - t) * (g.cx - g.x0) + 2 * t * (g.x2 - g.cx); out[3] = 2 * (1 - t) * (g.cy - g.y0) + 2 * t * (g.y2 - g.cy); return out; };
// Bewegungen in einer Kreuzung: mi = Einfahrt-Richtung × 3 + (0 rechts, 1 geradeaus, 2 links). Konflikt-Tabelle einmal aus der Geometrie.
const MOV_AUS = k => k === 0 ? 1 : k === 1 ? 0 : 3;   // Ausfahrt = (hi + MOV_AUS) & 3
const movIdx = (hi, ho) => { const d = (ho - hi + 4) & 3; return hi * 3 + (d === 1 ? 0 : d === 0 ? 1 : 2); };
const KONFLIKT = new Uint16Array(12);
(function () {
  const pts = []; const o = [0, 0, 0, 0];
  for (let m = 0; m < 12; m++) { const hi = (m / 3) | 0, ho = (hi + MOV_AUS(m % 3)) & 3, g = GEO[hi * 4 + ho], a = []; for (let k = 0; k <= 20; k++) { geoPunkt(g, g.L * k / 20, o); a.push([o[0], o[1]]); } pts.push(a); }
  for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) {
    let k = (a / 3 | 0) === (b / 3 | 0);   // gleiche Einfahrt: hintereinander, nie gleichzeitig
    if (!k) { let md = 1e9; for (const p of pts[a]) for (const q of pts[b]) md = Math.min(md, Math.hypot(p[0] - q[0], p[1] - q[1])); k = md < 4.5; }
    if (k) KONFLIKT[a] |= 1 << b;
  }
})();

// ---------- Zustand ----------
let env = null, W = 0, H = 0, N = 0, ver = null, verCheckT = 0, hashAlt = -1;
let wart, typ, achs, kz, kzAchse, kzNeben, kzLv, kzMask, kzMov, spur, zebraN, zeb, armOf, armDir, kzCnt, kzCntG, fussCnt, fussCntG;
let liste = [];             // Kreuzungen: { f, x, y, typ, lv, achse, neben, off }
const aktiv = new Set();    // fahrende Autos (für Gelände-Wechsel)
const cache = new Map();
let fussT = 0, uhr = 0, stand = 0, simV = null, simS = null;
const Z = { pfadSuchen: 0, pfadCache: 0, erzwungen: 0, grund: {} };

function istStr(k) { return k === TER_STREET || k === TER_CROSS || k === TER_BRUECKE; }
const terK = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : env.ter(x, y);
const zeit = () => env.zeit ? env.zeit() : uhr;
const stunde = () => env.stunde ? env.stunde() : 12;
const store = () => env.speicher ? env.speicher() : null;
const key = f => (f % W) + ',' + ((f / W) | 0);

// ---------- Tabellen bauen (nur bei Gelände-Änderung) ----------
function alloc() {
  W = env.W | 0; H = env.H | 0; N = W * H;
  typ = new Uint8Array(N); achs = new Uint8Array(N); kz = new Uint8Array(N); kzAchse = new Uint8Array(N); kzNeben = new Uint8Array(N); kzLv = new Uint8Array(N);
  kzMask = new Uint16Array(N); kzMov = new Uint8Array(N * 12); spur = new Int32Array(N * 4); wart = new Uint8Array(N * 4); zebraN = new Int16Array(N); zeb = new Uint8Array(N);
  armOf = new Int32Array(N); armDir = new Int8Array(N); kzCnt = new Float32Array(N * 2); kzCntG = new Float32Array(N * 2); fussCnt = new Float32Array(N); fussCntG = new Float32Array(N);
}
function baue() {
  if (!typ || env.W !== W || env.H !== H) alloc();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = env.ter(x, y), f = y * W + x; typ[f] = istStr(k) ? 1 : k === TER_DIRT ? 2 : 0; if (typ[f] === 2 && root.WEGE32 && root.WEGE32.nurFuss(x, y)) typ[f] = 0; /* 32-WEG: Fußweg-Arten nur für Leute */ zeb[f] = k === TER_CROSS ? 1 : 0; }
  const S = (x, y) => x >= 0 && y >= 0 && x < W && y < H && typ[y * W + x] === 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const f = y * W + x; achs[f] = typ[f] !== 1 ? 0 : ((S(x - 1, y) || S(x + 1, y)) ? 1 : 0) | ((S(x, y - 1) || S(x, y + 1)) ? 2 : 0) || 3; }
  const block = (x, y) => (S(x - 1, y) && S(x, y - 1) && S(x - 1, y - 1)) || (S(x + 1, y) && S(x, y - 1) && S(x + 1, y - 1)) || (S(x - 1, y) && S(x, y + 1) && S(x - 1, y + 1)) || (S(x + 1, y) && S(x, y + 1) && S(x + 1, y + 1));
  const grad = (x, y) => (S(x + 1, y) ? 1 : 0) + (S(x - 1, y) ? 1 : 0) + (S(x, y + 1) ? 1 : 0) + (S(x, y - 1) ? 1 : 0);
  // Stich: Arm endet nach höchstens 2 Feldern (Hof-Einfahrt) oder führt in eine Asphalt-Fläche
  const stich = (x, y, d) => { let px = x, py = y, cx = x + DX[d], cy = y + DY[d];
    for (let n = 1; n <= 2; n++) { if (block(cx, cy)) return true; const g = grad(cx, cy); if (g <= 1) return true; if (g >= 3) return false;
      let nx = -1, ny = -1; for (let e = 0; e < 4; e++) { const qx = cx + DX[e], qy = cy + DY[e]; if ((qx !== px || qy !== py) && S(qx, qy)) { nx = qx; ny = qy; } } px = cx; py = cy; cx = nx; cy = ny; }
    return false; };
  kz.fill(0); kzNeben.fill(0); kzAchse.fill(0); liste = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const f = y * W + x; if (typ[f] !== 1 || grad(x, y) < 3 || block(x, y)) continue;
    let arme = 0, n = 0; for (let d = 0; d < 4; d++) if (S(x + DX[d], y + DY[d]) && !stich(x, y, d)) { arme |= 1 << d; n++; }
    if (n < 3) continue; kz[f] = n === 3 ? 1 : 2;
    if (n === 3) { let st = 0;   // Stiel = Arm ohne Gegenüber (Nebenarm)
      for (let d = 0; d < 4; d++) if ((arme & (1 << d)) && !(arme & (1 << ((d + 2) & 3)))) st = d;
      kzAchse[f] = (st & 1) ^ 1; kzNeben[f] = 1 << st; }
    liste.push({ f, x, y, typ: kz[f], lv: 0, achse: 0, neben: 0, off: ((x * 7919 + y * 104729) % 1000) / 1000 * ZYKLUS, arme });
  }
  stufenLesen();
  spur.fill(0); wart.fill(0); kzMov.fill(0); kzMask.fill(0); cache.clear();
  // fahrende Autos: Weg noch befahrbar → Belegung neu eintragen; sonst sofort am Ziel parken
  for (const c of Array.from(aktiv)) { const v = c.vk; if (!v || v.ph === 3) continue; let ok = true; for (let i = v.i; i < v.r.length; i++) if (!typ[v.r[i]]) { ok = false; break; }
    if (!ok) { ende(c, true); continue; }
    if (v.ph === 1 || (v.ph === 0 && v.hat)) { v.hat = 1; v.cl = belege(v, v.i); v.hold = -1e9; v.nx = 0; v.ncl = 0; } }
  if (env.terVer) ver = env.terVer(); else hashAlt = hash();
}
function hash() { let h = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) h = (h * 31 + env.ter(x, y)) | 0; return h; }
// Stufen + Achsen aus dem Speicher; Arme mit Zebra
function stufenLesen() {
  const s = store(); if (s && !s.kreuz && liste.length) schaetzen(s);   // erst schätzen, wenn das Gelände schon Kreuzungen hat (Lade-Reihenfolge egal)
  stand++;
  const kr = (s && s.kreuz) || {};
  kzLv.fill(0); armOf.fill(-1); armDir.fill(-1);
  for (const k of liste) { const e = kr[k.x + ',' + k.y]; k.lv = e ? Math.min(4, e.lv | 0) : 0; kzLv[k.f] = k.lv;
    if (k.typ === 2) { kzAchse[k.f] = e && e.ax ? 1 : 0; kzNeben[k.f] = kzAchse[k.f] ? 5 : 10; }   // Nebenachse: bei Haupt W–O → N/S (Bits 1,3 = 10)
    k.achse = kzAchse[k.f]; k.neben = kzNeben[k.f];
    if (k.lv >= 2) for (let d = 0; d < 4; d++) if (k.arme & (1 << d)) { const a = k.f + DX[d] + DY[d] * W; if (armOf[a] < 0 && !kz[a]) { armOf[a] = k.f; armDir[a] = d; zeb[a] = 1; } } }
}
// Alter Spielstand ohne S.kreuz: Stufen aus Stadtstufe und Auto-Zahl schätzen (ohne Moment, ohne Meldung)
function schaetzen(s) {
  const st = env.stufe ? env.stufe() : 0, autos = env.autoZahl ? env.autoZahl() : 0, kr = {};
  const amp = [], cap = 2 + st;
  for (const k of liste) { let lv = 0; if (st >= 1 && autos >= 4) lv = 1; if (st >= 3 && autos >= 10 && k.typ === 2) lv = 2;
    if (st >= 5 && autos >= 25 && k.typ === 2 && amp.length < cap && amp.every(a => Math.abs(a.x - k.x) + Math.abs(a.y - k.y) >= REGEL.abstand)) { lv = st >= 8 ? 4 : 3; amp.push(k); }
    if (lv) kr[k.x + ',' + k.y] = { lv, man: 0, tag: -1 }; }
  s.kreuz = kr; if (amp.length && s.flags) s.flags.ersteAmpel = 1;
}

// ---------- Gelände-Wechsel erkennen ----------
function pruefe(dt) {
  if (!env) return;
  if (!typ) { baue(); return; }
  if (env.terVer) { if (env.terVer() !== ver) baue(); return; }
  verCheckT -= dt; if (verCheckT <= 0) { verCheckT = 1; if (hash() !== hashAlt) baue(); }   // ohne Zähler: Prüfsumme 1× pro Sekunde
}

// ---------- Ampel ----------
// Zustand je Achse: 0 rot, 1 gelb, 2 grün, 3 Blinken (an), 4 Blinken (aus). Achse 0 = West–Ost, 1 = Nord–Süd.
const nacht = () => { const h = stunde(); return h >= 22 || h < 5; };
function achsLicht(f, achse, lv) {
  if (lv == null) lv = kzLv[f]; if (lv < 3) return -1;
  if (lv >= 4 && nacht()) return (zeit() % 1) < 0.5 ? 3 : 4;
  let off = 0; for (const k of liste) if (k.f === f) { off = k.off; break; }
  return achsLichtT(f, achse, (zeit() + off) % ZYKLUS);
}
function achsLichtT(f, achse, t) { const haupt = achse === kzAchse[f];
  if (haupt) return t < P_MG ? 2 : t < P_MY ? 1 : 0; return t < P_MR ? 0 : t < P_NG ? 2 : t < P_NY ? 1 : 0; }
const offOf = new Map(); // f → Versatz (schnell im Auto-Schritt)
const lichtFuer = (f, hi) => { let o = offOf.get(f); if (o == null) { o = ((f % W) * 7919 + ((f / W) | 0) * 104729) % 1000 / 1000 * ZYKLUS; offOf.set(f, o); }
  if (kzLv[f] >= 4 && nacht()) return 3; return achsLichtT(f, hi & 1, (zeit() + o) % ZYKLUS); };

// ---------- Belegung ----------
// Kennung: ≥ 0 Spur-Feld (Feld × 4 + Einfahrt-Richtung) · < 0 Kreuzungs-Bewegung −(Feld × 12 + mi) − 1
function code(v, i) { const f = v.r[i], hi = v.hi[i], ho = v.ho[i]; return kz[f] ? -(f * 12 + movIdx(hi, ho)) - 1 : f * 4 + hi; }
function belege(v, i) { const c = code(v, i); if (c >= 0) spur[c]++; else { const q = -c - 1, f = (q / 12) | 0, m = q % 12; if (kzMov[q]++ === 0) kzMask[f] |= 1 << m; } return c; }
function gib(c) { if (c == null || c === -1e9) return; if (c >= 0) { if (spur[c] > 0) spur[c]--; wart[c] = 0; } else { const q = -c - 1, f = (q / 12) | 0, m = q % 12; if (kzMov[q] > 0 && --kzMov[q] === 0) kzMask[f] &= ~(1 << m); } }
const frei = (v, i) => { const c = code(v, i); return c >= 0 ? spur[c] === 0 : !(KONFLIKT[(-c - 1) % 12] & kzMask[((-c - 1) / 12) | 0]); };

// Steht das Auto vor mir selbst (Schlange)? Spur des nächsten Felds bzw. der Ausfahrt hinter der Kreuzung
function schlange(v, i) { const f = v.r[i]; if (!kz[f]) return wart[f * 4 + v.hi[i]] === 1; if (i + 1 < v.r.length) { const e = v.r[i + 1]; return wart[e * 4 + v.hi[i + 1]] === 1; } return false; }
// Darf das Auto ins Feld i (nächstes Feld) einfahren? Ein Blick, keine Paar-Vergleiche. 0 = ja, sonst Grund:
// 1 Zebra belegt · 2 Spur belegt (Vordermann) · 3 Fußgänger auf der Kreuzung · 4 Rot/Gelb · 5 Stoppschild · 6 Vorfahrt achten · 7 Kreuzung belegt · 8 Ausfahrt voll
const GRUND = ['', 'zebra', 'spur', 'fussKreuzung', 'rot', 'stopp', 'vorfahrt', 'kreuzung', 'ausfahrt'];
function darf(c, v, i) {
  const f = v.r[i], hi = v.hi[i];
  if (zeb[f] && zebraN[f] > 0) return 1;
  if (!kz[f]) return spur[f * 4 + hi] === 0 ? 0 : 2;
  const lv = kzLv[f], arm = (hi + 2) & 3, neben = (kzNeben[f] >> arm) & 1, vor = c.vor;
  if (lv >= 1 && zebraN[f] > 0) return 3;
  const nachtB = lv >= 4 && nacht();
  if (lv >= 3 && !nachtB) { if (lichtFuer(f, hi) !== 2) return 4; }
  else if (neben && !vor) {
    if ((lv === 1 || nachtB) && v.stopT < STOPP_ZEIT) return 5;      // Stoppschild: ganz anhalten
    if (lv >= 1) for (let d = 0; d < 4; d++) { if ((kzNeben[f] >> d) & 1) continue; const a = f + DX[d] + DY[d] * W, k = a * 4 + ((d + 2) & 3); if (typ[a] === 1 && spur[k] > 0 && !wart[k]) return 6; }   // Vorfahrt: nur rollende Autos auf dem Hauptarm
  }
  if (KONFLIKT[movIdx(hi, v.ho[i])] & kzMask[f]) return 7;
  if (i + 1 < v.r.length) { const e = v.r[i + 1]; if (zeb[e] && zebraN[e] > 0) return 8; if (!kz[e] && spur[e * 4 + v.hi[i + 1]] > 0) return 8; }   // nicht in der Kreuzung stehen bleiben
  return 0;
}

// ---------- Wegsuche (A* über Feld × Richtung, nur Straße; Feldweg teuer und nur nahe Start/Ziel; nie Wiese) ----------
let gS, stp, par, hpN, hpF, stamp = 1;
function aStern(s, t) {
  const M = N * 4; if (!gS || gS.length !== M) { gS = new Float32Array(M); stp = new Int32Array(M); par = new Int32Array(M); hpN = new Int32Array(M * 4); hpF = new Float32Array(M * 4); }
  stamp++; let hn = 0; const tx = t % W, ty = (t / W) | 0, sx = s % W, sy = (s / W) | 0;
  const push = (n, fv) => { let i = hn++; while (i > 0) { const p = (i - 1) >> 1; if (hpF[p] <= fv) break; hpN[i] = hpN[p]; hpF[i] = hpF[p]; i = p; } hpN[i] = n; hpF[i] = fv; };
  const pop = () => { const r = hpN[0], ln = hpN[--hn], lf = hpF[hn]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= hn) break; if (c + 1 < hn && hpF[c + 1] < hpF[c]) c++; if (hpF[c] >= lf) break; hpN[i] = hpN[c]; hpF[i] = hpF[c]; i = c; } hpN[i] = ln; hpF[i] = lf; return r; };
  const hz = f => Math.abs((f % W) - tx) + Math.abs(((f / W) | 0) - ty);
  for (let h = 0; h < 4; h++) { const n = s * 4 + h; gS[n] = 0; stp[n] = stamp; par[n] = -1; push(n, hz(s)); }
  let ziel = -1, guard = 0;
  while (hn > 0 && guard++ < M * 4) { const n = pop(), f = n >> 2, h = n & 3; if (stp[n] === -stamp) continue; stp[n] = -stamp; if (f === t) { ziel = n; break; }
    const g0 = gS[n], x = f % W, y = (f / W) | 0;
    for (let d = 0; d < 4; d++) { if (f !== s && d === ((h + 2) & 3)) continue; const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const nf = ny * W + nx, ty0 = typ[nf]; if (!ty0) continue;
      let k = 1; if (ty0 === 2) { if (Math.abs(nx - sx) + Math.abs(ny - sy) > DIRT_NAH && Math.abs(nx - tx) + Math.abs(ny - ty) > DIRT_NAH) continue; k = 2.5; }
      if (d !== h && f !== s) k += 0.35;
      const m = nf * 4 + d, g = g0 + k; if (stp[m] === -stamp) continue; if (stp[m] === stamp && gS[m] <= g) continue; stp[m] = stamp; gS[m] = g; par[m] = n; push(m, g + hz(nf)); } }
  if (ziel < 0) return null; const out = []; for (let n = ziel; n >= 0; n = par[n]) out.push(n >> 2); out.reverse(); return Int32Array.from(out);
}
function naechste(x, y, ab) {   // befahrbares Feld am Eingang (Tür-Feld selbst oder bis 2 Felder daneben)
  if (x >= 0 && y >= 0 && x < W && y < H && typ[y * W + x]) return y * W + x;
  for (let r = 1; r <= 2; r++) { let best = -1, bd = 9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = x + i, Y = y + j, d = Math.abs(i) + Math.abs(j); if (d > r || X < 0 || Y < 0 || X >= W || Y >= H || !typ[Y * W + X]) continue; const pr = d * 2 + (typ[Y * W + X] === 2 ? 1 : 0); if (pr < bd) { bd = pr; best = Y * W + X; } } if (best >= 0) return best; }
  if (!ab && Z49) { const q = Z49(x, y); if (q) return naechste(q[0], q[1], 1); }   /* 49-FIRMA: Straße liegt an einer anderen Seite des Grundstücks */
  return -1;
}
const Z49 = typeof window !== 'undefined' ? (x, y) => { try { return window.SIM && SIM.zugangAb ? SIM.zugangAb(x, y) : null; } catch (e) { return null; } } : null;
function pfad(sx, sy, tx, ty) {
  pruefe(0); const s = naechste(sx, sy), t = naechste(tx, ty); if (s < 0 || t < 0) return null;
  const kk = s * N + t; let r = cache.get(kk); if (r !== undefined) { Z.pfadCache++; cache.delete(kk); cache.set(kk, r); return r; }
  Z.pfadSuchen++; r = s === t ? Int32Array.of(s) : aStern(s, t);
  cache.set(kk, r); if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value); return r;
}
// Punkte auf der rechten Spur (Pixel wie SIM, Feld-Mitte = x·16+8) – für Vorschau/Debug
function spurPunkte(r) { const o = [0, 0, 0, 0], out = []; if (!r) return out; const v = route(r); for (let i = 0; i < r.length; i++) { const g = GEO[v.hi[i] * 4 + v.ho[i]], f = r[i]; geoPunkt(g, g.L / 2, o); out.push([(f % W) * T + MITTE + o[0], ((f / W) | 0) * T + MITTE + o[1]]); } return out; }
function route(r) { const n = r.length, hi = new Uint8Array(n), ho = new Uint8Array(n);
  const rich = (a, b) => { const d = b - a; return d === 1 ? 0 : d === W ? 1 : d === -1 ? 2 : 3; };
  for (let i = 0; i < n; i++) { ho[i] = i + 1 < n ? rich(r[i], r[i + 1]) : (n > 1 ? rich(r[n - 2], r[n - 1]) : 0); hi[i] = i > 0 ? rich(r[i - 1], r[i]) : ho[i]; }
  return { r, hi, ho }; }

// ---------- Parken (// 31-PARK) ----------
// Regel: Autos der Bewohner parken nie auf einer Fahrspur (Straße, Feldweg, Kreuzung, Zebra-Arm), nie auf einer Tür und nie zu zweit auf einem Feld.
// Platz-Wahl: (1) Feld am eigenen Grundstück neben der Straße (Hof/Einfahrt), (2) Seitenstreifen neben der Straße nahe der Tür,
// (3) nächster freier Platz bis PARK_MAX Felder (Rest zu Fuß), (4) nichts frei → das Auto fährt nicht (los = false, Person geht zu Fuß / Bus).
// Das Auto fährt bis zur Straße neben dem Platz und biegt dann ein; geparkt steht es parallel zur Straße am Rand des Felds.
// Alte Stände/Start: Autos werden nicht gespeichert; parkCheck() setzt falsch stehende Autos (auch neu erzeugte) jede Sekunde um.
const PARK_MAX = 6, PARK_RAND = 1.5;
const parkBel = new Map();   // Feld → Auto (geparkt oder auf dem Weg dorthin)
let parkT = 0, parkN = -1, tuerV = '', tuerSet = new Set();
function tueren() { const v = env.tuerVer ? env.tuerVer() : ''; if (v !== tuerV || !env.tuerVer) { tuerV = v; tuerSet = new Set(env.tueren ? env.tueren() : []); } return tuerSet; }
// Feld f als Parkplatz für Auto c? Gibt Richtung zur Straße (0–3) zurück, sonst −1
function parkFeld(f, c) {
  if (f < 0 || f >= N || typ[f] || zeb[f]) return -1; const x = f % W, y = (f / W) | 0;
  if (env.parkOk && !env.parkOk(x, y)) return -1; if (tueren().has(f)) return -1;
  const o = parkBel.get(f); if (o && o !== c) return -1;
  for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const nf = ny * W + nx;
    if (typ[nf] === 1 && !kz[nf] && armOf[nf] < 0 && !zeb[nf]) return d; }   // nur an einer normalen Straßenkachel (keine Kreuzung, kein Zebra)
  return -1;
}
const parkPx = (f, d) => [(f % W) * T + MITTE + DX[d] * PARK_RAND, ((f / W) | 0) * T + MITTE + DY[d] * PARK_RAND];
const parkR = (d, alt) => { const a = (d & 1) ? 0 : 1; return alt != null && (alt & 1) === a ? alt : a; };   // parallel zur Straße
// Kandidaten um die Tür (tx, ty), sortiert: eigenes Grundstück zuerst, dann Nähe
function parkSuche(tx, ty, c, max) {
  const bid = env.gebAn ? env.gebAn(tx, ty) : 0, out = [];
  for (let j = -PARK_MAX; j <= PARK_MAX; j++) for (let i = -PARK_MAX; i <= PARK_MAX; i++) { const dist = Math.abs(i) + Math.abs(j); if (dist > PARK_MAX) continue;
    const x = tx + i, y = ty + j; if (x < 0 || y < 0 || x >= W || y >= H) continue; const f = y * W + x, d = parkFeld(f, c); if (d < 0) continue;
    let eigen = false; if (bid) for (let e = 0; e < 4 && !eigen; e++) eigen = env.gebAn1 ? env.gebAn1(x + DX[e], y + DY[e]) === bid : false;
    out.push({ f, d, s: dist - (eigen ? 2.5 : 0) }); }
  out.sort((a, b) => a.s - b.s); return out.slice(0, max || 4);
}
function parkSetz(c, f, d) { const p = parkPx(f, d); c.x = p[0]; c.y = p[1]; setzeR(c, parkR(d, c.r)); c.brems = 0; c._pk = { f, d }; parkBel.set(f, c); c._pkWeg = 0; }
const amPlatz = c => c._pk && Math.abs(c.x - parkPx(c._pk.f, c._pk.d)[0]) < 2 && Math.abs(c.y - parkPx(c._pk.f, c._pk.d)[1]) < 2;
const privat = c => c && c.pid != null && !c.taxi;
// Jede Sekunde: Belegung neu, falsch stehende Autos umsetzen (Laden alter Stände, neu erzeugte Autos, Gelände geändert)
function parkCheck() {
  if (!env.cars) return; const L = env.cars(); parkBel.clear(); const fix = [];
  for (const c of L) { if (!privat(c)) continue; if (c._pk) parkBel.set(c._pk.f, c); }
  for (const c of L) { if (!privat(c) || c._tk || (c.vk && c.vk.ph !== 3) || c.pts) continue;
    if (c._pkWeg) { if ((c._pkWeg = (c._pkWeg | 0) + 1) % 5) continue; }   // ohne Platz: alle 5 s neu versuchen
    else if (c._pk && amPlatz(c) && parkFeld(c._pk.f, c) >= 0) continue;
    if (c._pk && parkBel.get(c._pk.f) === c) parkBel.delete(c._pk.f); c._pk = null; fix.push(c); }
  for (const c of fix) { const dr = env.tuerVon ? env.tuerVon(c.at) : null, tx = dr ? dr[0] : Math.floor(c.x / T), ty = dr ? dr[1] : Math.floor(c.y / T);
    const k = parkSuche(tx, ty, c, 1)[0]; if (k) parkSetz(c, k.f, k.d); else { c.x = c.y = -9999; c._pkWeg = c._pkWeg || 1; } }
}
// Prüfskript/Test: Zahl geparkter Privat-Autos auf einer Fahrspur-Kachel
function parkFehler() { if (!env || !env.cars || !typ) return -1; let n = 0;
  for (const c of env.cars()) { if (!privat(c) || (c.vk && c.vk.ph !== 3) || c.pts || c.x < -1000) continue; const x = Math.floor(c.x / T), y = Math.floor(c.y / T); if (x < 0 || y < 0 || x >= W || y >= H) continue; const f = y * W + x; if (typ[f] || tueren().has(f)) n++; }
  return n; }

// ---------- Auto fahren ----------
// los(c, von, nach, parkA, parkB, opt): von/nach = Tür-Felder [x, y]; parkA/parkB = Parkplatz in Pixeln. false = kein Straßen-Weg (Auto bleibt stehen).
// 31-PARK: Privat-Auto mit Ziel-Parkplatz (parkB, nicht opt.fest) → eigener Platz nach parkSuche; kein Platz → false (Person geht zu Fuß).
function los(c, von, nach, parkA, parkB, opt) {
  pruefe(0);
  let pk = null;
  if (privat(c)) {
    if (amPlatz(c)) { const o = c._pk, rx = o.f % W + DX[o.d], ry = ((o.f / W) | 0) + DY[o.d]; von = [rx, ry]; parkA = [c.x, c.y]; }   // ausparken über die Straße neben dem Platz
    else if (c.x < -1000) parkA = null;   // Auto hatte keinen Platz: erscheint auf der Spur
    if (parkB && !(opt && opt.fest)) {
      for (const k of parkSuche(nach[0], nach[1], c, 3)) { const rx = k.f % W + DX[k.d], ry = ((k.f / W) | 0) + DY[k.d]; if (pfad(von[0], von[1], rx, ry)) { pk = k; nach = [rx, ry]; parkB = parkPx(k.f, k.d); break; } }
      if (!pk) return false;
    }
  }
  weg(c); const r = pfad(von[0], von[1], nach[0], nach[1]); if (!r) return false;
  if (privat(c)) { if (c._pk && parkBel.get(c._pk.f) === c) parkBel.delete(c._pk.f); c._pk = null; c._pkWeg = 0; if (pk) { c._pk = { f: pk.f, d: pk.d }; parkBel.set(pk.f, c); } }
  const v = route(r); v.i = 0; v.u = 0; v.v = 0; v.ph = 0; v.hat = 0; v.cl = -1e9; v.hold = -1e9; v.ncl = 0; v.nx = 0; v.w = 0; v.wq = 0; v.stopT = 0;
  v.A = parkA || mitte(r[0], v, 0); v.B = parkB || mitte(r[r.length - 1], v, r.length - 1);
  if (r.length > 1) { const g = GEO[v.hi[0] * 4 + v.ho[0]]; v.u = g.L / 2; }
  v.pr = pk ? pk.d : -1;   // 31-PARK: Straßen-Richtung am Ziel-Platz (geparkt parallel)
  c.vk = v; c.vor = opt && opt.vor ? 1 : 0; c.x = v.A[0]; c.y = v.A[1]; c.brems = 0; setzeR(c, v.ho[0]); aktiv.add(c); return true;
}
function mitte(f, v, i) { const o = [0, 0, 0, 0], g = GEO[v.hi[i] * 4 + v.ho[i]]; geoPunkt(g, g.L / 2, o); return [(f % W) * T + MITTE + o[0], ((f / W) | 0) * T + MITTE + o[1]]; }
function setzeR(c, r) { c.r = r; c.dir = r & 1; c.neg = r >= 2; }
function ende(c, sofort) { const v = c.vk; if (!v) return; gib(v.cl); gib(v.hold); if (v.ncl) gib(v.nc); v.cl = v.hold = -1e9; v.ncl = 0; v.ph = 3; aktiv.delete(c); if (sofort) { c.x = v.B[0]; c.y = v.B[1]; } c.brems = 0; if (v.pr >= 0 && Math.abs(c.x - v.B[0]) < 1 && Math.abs(c.y - v.B[1]) < 1) setzeR(c, parkR(v.pr, c.r)); }   /* 31-PARK */
function weg(c) { if (c && c.vk) { ende(c, false); c.vk = null; } aktiv.delete(c); }
const lin = (c, Z0, dt, sp) => { const dx = Z0[0] - c.x, dy = Z0[1] - c.y, d = Math.hypot(dx, dy), s = sp * dt; if (d < 1e-6) { c.x = Z0[0]; c.y = Z0[1]; return true; } if (Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3) setzeR(c, Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3)); if (d <= s) { c.x = Z0[0]; c.y = Z0[1]; return true; } c.x += dx / d * s; c.y += dy / d * s; return false; };
const pt = [0, 0, 0, 0];
// schritt(c, dt) → true, wenn angekommen (Belegung schon freigegeben)
function schritt(c, dt) {
  const v = c.vk; if (!v) return true; if (v.ph === 3) { aktiv.delete(c); return true; }
  if (!(dt > 0)) return false; if (dt > 0.25) dt = 0.25;   // Schutz: rAF kann dt ≤ 0 liefern; große Sprünge (Tab im Hintergrund) begrenzen
  const r = v.r, maxW = c.vor ? WARTE_BUS : WARTE_MAX;
  if (r.length === 1) { if (lin(c, v.B, dt, V_DIRT)) { ende(c); return true; } return false; }
  if (v.ph === 0) {   // ausparken: erst wenn die Spur frei ist
    if (!v.hat) { if (frei(v, 0) || (v.w += dt) > WARTE_SCHLANGE) { if (v.w > WARTE_SCHLANGE) { Z.erzwungen++; Z.grund.ausparken = (Z.grund.ausparken || 0) + 1; } v.cl = belege(v, 0); v.hat = 1; v.w = 0; } else { c.brems = 1; return false; } }
    c.brems = 0; if (!v.m0) v.m0 = mitte(r[0], v, 0); if (lin(c, v.m0, dt, V_DIRT)) v.ph = 1; return false;
  }
  if (v.ph === 2) { if (lin(c, v.B, dt, V_DIRT)) { ende(c); return true; } return false; }
  // ph 1: auf der Fahrbahn
  let g = GEO[v.hi[v.i] * 4 + v.ho[v.i]]; const last = v.i === r.length - 1;
  let stopD = Infinity, gr = -1, schl = false;
  if (last) stopD = g.L / 2 - v.u;
  else if (!v.nx) { const d = g.L - HALT - v.u, brems = v.v * v.v / (2 * ACC) + 2;
    gr = d <= brems ? darf(c, v, v.i + 1) : -1;
    // Rot zählt nie (Ampel-Umlauf ist begrenzt) → nie über Rot. In der Schlange hinter einem stehenden Auto: eigene, lange Geduld (nur Totlock-Bremse).
    schl = (gr === 2 || gr === 8) && schlange(v, v.i + 1);
    if (gr === 0 || (gr > 0 && gr !== 4 && (v.w > maxW || v.wq > WARTE_SCHLANGE))) { if (gr > 0) { if (globalThis.VK_DEBUG) globalThis.VK_DEBUG(c, v, gr);  Z.erzwungen++; Z.grund[GRUND[gr]] = (Z.grund[GRUND[gr]] || 0) + 1; } v.nc = belege(v, v.i + 1); v.ncl = 1; v.nx = 1; v.w = v.wq = 0; }
    else stopD = Math.max(0, d); }   // ohne Freigabe nie über die Haltelinie (auch bei großem dt)
  const f = r[v.i], vm = (typ[f] === 2 ? V_DIRT : (g.kurve || kz[f]) ? V_KURVE : V_STR) * (c.vf || 1) * (root.WEGE32 ? root.WEGE32.tempoF(f) : 1) /* 32-WEG: Tempo je Art */;   // WEG: c.vf = Tempo-Faktor (Bus)
  const vz = Math.min(vm, Math.sqrt(2 * ACC * Math.max(0, stopD)));
  v.v = v.v < vz ? Math.min(vz, v.v + ACC * dt) : vz;
  let adv = v.v * dt; if (adv > stopD) adv = Math.max(0, stopD);
  v.u += adv; c.brems = v.v < vm * 0.6 && stopD < 20 ? 1 : 0;
  if (adv < 0.01 && stopD < 1) { if (gr === 4) { /* Rot: zählt nicht */ } else if (schl) v.wq += dt; else v.w += dt; v.stopT += dt; if (v.cl >= 0) wart[v.cl] = 1; if (v.hold >= 0) wart[v.hold] = 1; } else { if (v.v > 2) v.w = v.wq = 0; if (v.cl >= 0) wart[v.cl] = 0; if (v.hold >= 0) wart[v.hold] = 0; }
  while (v.u >= g.L && v.i < r.length - 1) {   // Feldwechsel
    v.u -= g.L; gib(v.hold); v.hold = v.cl; v.cl = v.nc; v.ncl = 0; v.nx = 0; v.i++; v.stopT = 0;
    const nf = r[v.i]; if (kz[nf]) { kzCnt[nf * 2 + (v.hi[v.i] & 1)]++; }
    g = GEO[v.hi[v.i] * 4 + v.ho[v.i]];
  }
  if (v.hold !== -1e9 && v.u >= HOLD) { gib(v.hold); v.hold = -1e9; }
  const f2 = r[v.i]; geoPunkt(g, v.u, pt); c.x = (f2 % W) * T + MITTE + pt[0]; c.y = ((f2 / W) | 0) * T + MITTE + pt[1];
  if (Math.abs(pt[2]) + Math.abs(pt[3]) > 0.01) setzeR(c, Math.abs(pt[2]) >= Math.abs(pt[3]) ? (pt[2] > 0 ? 0 : 2) : (pt[3] > 0 ? 1 : 3));
  if (v.i === r.length - 1 && v.u >= g.L / 2 - 0.01) { gib(v.cl); gib(v.hold); v.cl = v.hold = -1e9; v.ph = 2; }
  return false;
}

// ---------- Fußgänger (Schnittstelle für people.js) ----------
// Variante A (ohne people.js-Änderung): env.leute() liefert die Figuren → Zählung alle 0,25 s (300 Leute ≈ 300 Schritte).
// Variante B (gröber, ohne Fahrbahn-Prüfung): fuss(altFeld, neuFeld) beim Feldwechsel (Feld = y·W + x, −1 = keins). Nicht mit A mischen.
function fuss(a, b) { if (a >= 0 && a < N && zebraN[a] > 0) zebraN[a]--; if (b >= 0 && b < N && typ[b] === 1) { zebraN[b]++; const k = kz[b] ? b : armOf[b]; if (k >= 0 && (zeb[b] || kz[b])) fussCnt[k]++; } }
function fussZaehlen() {
  if (!env.leute) return; zebraN.fill(0); const fx = env.fussXY;
  for (const p of env.leute()) { if (!p || p.hid || p.moving === 0 || (p.st && p.st !== 'walk' && p.st !== 'out')) continue;
    let px, py; if (fx) { const q = fx(p); px = q[0]; py = q[1]; } else { px = p.x; py = p.y - 3; }   // Figuren stehen 3 Einheiten unter der Feld-Mitte (sim.js pathFor: y·16 + 11)
    const x = Math.floor(px / T), y = Math.floor(py / T); if (x < 0 || y < 0 || x >= W || y >= H) continue; const f = y * W + x; if (typ[f] !== 1) continue;
    // nur auf der Fahrbahn zählen (Gehsteig liegt 6,5 neben der Mitte): Straße W–O → |dy| < 5, N–S → |dx| < 5, Kreuzung = Kreuz-Form
    const dx = Math.abs(px - x * T - MITTE), dy = Math.abs(py - y * T - MITTE), a = achs[f]; if (!(((a & 1) && dy < 5) || ((a & 2) && dx < 5))) continue;
    zebraN[f]++; const k = kz[f] ? f : armOf[f]; if (k >= 0 && p._vkF !== f) fussCnt[k] += 1; p._vkF = f; }
}
// fussDarf: darf eine Figur jetzt vom Feld a ins Feld b (Zebra-Arm)? Nur Stufe 4 (WALK) bei Tag schränkt ein; people.js wartet höchstens 4 s.
function fussDarf(ax, ay, bx, by) { if (!typ || bx < 0 || by < 0 || bx >= W || by >= H) return true; const b = by * W + bx, k = armOf[b]; if (k < 0 || kzLv[k] < 4 || nacht()) return true;
  const achse = armDir[b] & 1; return lichtFuer(k, achse) === 0; }   // WALK, wenn die Fahrbahn-Achse dieses Arms Rot hat

// ---------- Tageswechsel: Stufen steigen (höchstens 1 Aufstieg pro Tag in der ganzen Stadt) ----------
function tag() {
  pruefe(0); const s = store(); if (s && !s.kreuz) s.kreuz = {}; const kr = s ? s.kreuz : {}, st = env.stufe ? env.stufe() : 0, heute = s && s.day != null ? s.day : 0;
  for (let i = 0; i < N * 2; i++) { kzCntG[i] = kzCnt[i]; kzCnt[i] = 0; } for (let i = 0; i < N; i++) { fussCntG[i] = fussCnt[i]; fussCnt[i] = 0; }
  // Hauptachse bei X: mehr Durchfahrten (Gleichstand: West–Ost)
  for (const k of liste) if (k.typ === 2) { const ax = kzCntG[k.f * 2 + 1] > kzCntG[k.f * 2] ? 1 : 0; const e = kr[k.x + ',' + k.y]; if (e) e.ax = ax; }
  const ampeln = liste.filter(k => k.lv >= 3), cap = 2 + st; let best = null, bestN = -1;
  for (const k of liste) {
    const n = kzCntG[k.f * 2] + kzCntG[k.f * 2 + 1], fu = fussCntG[k.f]; let ziel = 0;
    if (n >= REGEL.s1.n && st >= REGEL.s1.st) ziel = 1;
    if ((n >= REGEL.s2.n || fu >= REGEL.s2.fuss) && st >= REGEL.s2.st) ziel = 2;
    if (n >= REGEL.s3.n && st >= REGEL.s3.st) ziel = 3;
    if (k.lv >= 3 && st >= REGEL.s4.st) ziel = 4;
    if (ziel <= k.lv) continue;
    if (k.lv === 2 && (ampeln.length >= cap || ampeln.some(a => Math.abs(a.x - k.x) + Math.abs(a.y - k.y) < REGEL.abstand))) continue;   // Ampel-Deckel / Abstand: bleibt Stufe 2
    if (n + fu * 0.5 > bestN) { bestN = n + fu * 0.5; best = k; best._ziel = ziel; }
  }
  const auf = []; if (best) { const lv = best._ziel; /* ein Aufstieg = direkt auf die Ziel-Stufe */ kr[best.x + ',' + best.y] = Object.assign(kr[best.x + ',' + best.y] || { man: 0 }, { lv, tag: heute });
    const erste = lv === 3 && s && s.flags && !s.flags.ersteAmpel; if (erste) s.flags.ersteAmpel = 1;
    auf.push({ x: best.x, y: best.y, lv, erste }); }
  stufenLesen(); return { auf, neuBacken: auf.length ? backFelder(auf[0].x, auf[0].y) : [] };
}
const backFelder = (x, y) => { const o = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) o.push([x + i, y + j]); return o; };
// Kreuzungs-Karte „Früher ausbauen“: eine Stufe hoch (Geld zieht die UI ab). Ampel-Regeln (Abstand) gelten auch hier.
function ausbauen(x, y) { pruefe(0); const f = y * W + x; if (!kz[f]) return false; const s = store(); if (!s) return false; if (!s.kreuz) s.kreuz = {}; const k = liste.find(q => q.f === f); if (!k || k.lv >= 4) return false;
  const st = env.stufe ? env.stufe() : 0; if (k.lv === 3 && st < REGEL.s4.st) return false;
  if (k.lv === 2 && liste.some(a => a !== k && a.lv >= 3 && Math.abs(a.x - k.x) + Math.abs(a.y - k.y) < REGEL.abstand)) return false;
  const e = s.kreuz[x + ',' + y] = Object.assign(s.kreuz[x + ',' + y] || {}, { lv: k.lv + 1, man: 1, tag: s.day != null ? s.day : 0 }); if (e.lv === 3 && s.flags && !s.flags.ersteAmpel) s.flags.ersteAmpel = 1;
  stufenLesen(); return { lv: e.lv, neuBacken: backFelder(x, y) }; }

// ---------- Daten fürs Zeichnen / UI ----------
function info(x, y) { pruefe(0); const f = y * W + x; if (!typ || !kz[f]) return null; const k = liste.find(q => q.f === f);
  return { typ: kz[f] === 1 ? 'T' : 'X', lv: kzLv[f], achse: kzAchse[f], neben: kzNeben[f], autosHeute: kzCnt[f * 2] + kzCnt[f * 2 + 1], autosGestern: kzCntG[f * 2] + kzCntG[f * 2 + 1], fussGestern: fussCntG[f], arme: k ? k.arme : 0 }; }
// Ampelzustand je Kreuzung mit Stufe ≥ 3: { x, y, lv, a0, a1, walk0, walk1 } (a0 = Licht für Autos auf der West–Ost-Achse, a1 = Nord–Süd)
const lPool = [];
function lichter(out) { out = out || lPool; out.length = 0; if (!typ) return out; const nb = nacht(); let n = 0;   // ohne Speicher-Müll: Objekte werden wiederverwendet
  for (const k of liste) { if (k.lv < 3) continue; let a0, a1; if (k.lv >= 4 && nb) { a0 = a1 = (zeit() % 1) < 0.5 ? 3 : 4; } else { const t = (zeit() + k.off) % ZYKLUS; a0 = achsLichtT(k.f, 0, t); a1 = achsLichtT(k.f, 1, t); }
    const o = k._l || (k._l = {}); o.x = k.x; o.y = k.y; o.lv = k.lv; o.a0 = a0; o.a1 = a1; o.walk0 = k.lv >= 4 && !nb && a0 === 0 ? 1 : 0; o.walk1 = k.lv >= 4 && !nb && a1 === 0 ? 1 : 0; out[n++] = o; }
  return out; }
// Kreuzungen mit Stufe ≥ 1 (Schilder/Ampel-Instanzen bauen; neu holen bei terVer- oder Stufen-Wechsel)
function kreuzungen() { pruefe(0); return liste.map(k => ({ x: k.x, y: k.y, typ: k.typ === 1 ? 'T' : 'X', lv: k.lv, achse: k.achse, neben: k.neben, arme: k.arme })); }
// Zebra an einem Kreuzungs-Arm ab Stufe 2: Bit der Seite, die zur Kreuzung zeigt (0 = keins). Für world-art street() über terrF.
function zebraArm(x, y) { if (!typ) pruefe(0); if (x < 0 || y < 0 || x >= W || y >= H) return 0; const f = y * W + x; return armOf[f] >= 0 ? 1 << ((armDir[f] + 2) & 3) : 0; }
function istKreuzung(x, y) { if (!typ) pruefe(0); return x < 0 || y < 0 || x >= W || y >= H ? 0 : kz[y * W + x]; }
function spurSumme() { let s = 0; if (spur) for (let i = 0; i < spur.length; i++) s += spur[i]; if (kzMov) for (let i = 0; i < kzMov.length; i++) s += kzMov[i]; return s; }

// ---------- Rahmen ----------
// anSpiel(SIM): am Anfang von carTick aufrufen – verbindet beim ersten Mal und nach jedem Laden (S wechselt). Kostet sonst 2 Vergleiche.
function anSpiel(SIM) { if (env && simV === SIM && simS === SIM.S) return; simV = SIM; simS = SIM.S; verbinde(spielEnv(SIM)); }
function verbinde(e) { env = e; typ = null; aktiv.clear(); cache.clear(); offOf.clear(); uhr = 0; baue(); return API; }
function tick(dt) { if (!(dt >= 0)) dt = 0; uhr += dt; pruefe(dt); parkT -= dt; if (env.cars && (parkT <= 0 || env.cars().length !== parkN)) { parkT = 1; parkN = env.cars().length; parkCheck(); }   /* 31-PARK */ fussT -= dt; if (fussT <= 0 && env.leute) { fussT = 0.25; fussZaehlen(); } }
// Spiel-Anbindung (Browser): liest SIM direkt, ohne sim.js-Interna zu ändern
function spielEnv(SIM) { const S = () => SIM.S;
  return { get W() { return SIM.MW; }, get H() { return SIM.MH; }, ter: (x, y) => SIM.ter(x, y), terVer: SIM.terVer != null ? () => SIM.terVer : null,
    zeit: () => (S().day + S().time) * SIM.DAY_SEC, stunde: () => S().time * 24, stufe: () => S().stage || 0, autoZahl: () => S().people.filter(p => p.auto).length,
    speicher: () => S(), leute: () => S().people,
    // 31-PARK: Parkplatz-Daten (nur lesen)
    cars: () => SIM.cars || [], parkOk: (x, y) => { const t = SIM.ter(x, y), o = SIM.occ; return (t === 0 || t === 1) && SIM.unlocked(x, y) && (!o || o[y * SIM.MW + x] === 0) && !(SIM.flAt && SIM.flAt(x, y)); },
    tuerVer: () => SIM.occVer + ':' + S().b.length, tueren: () => { const o = []; for (const b of S().b) { try { const d = SIM.doorOf(b); o.push(d[1] * SIM.MW + d[0]); } catch (e) { /* egal */ } } return o; },
    gebAn1: (x, y) => { const o = SIM.occ; return x < 0 || y < 0 || x >= SIM.MW || y >= SIM.MH || !o ? 0 : o[y * SIM.MW + x]; },
    gebAn: (x, y) => { const o = SIM.occ; if (!o) return 0; for (let d = 0; d < 4; d++) { const X = x + DX[d], Y = y + DY[d]; if (X < 0 || Y < 0 || X >= SIM.MW || Y >= SIM.MH) continue; const v = o[Y * SIM.MW + X]; if (v > 0) return v; } return 0; },
    tuerVon: id => { const b = id != null ? SIM.bOf(id) : null; return b ? SIM.doorOf(b) : null; } }; }

function ampelZahl() { let n = 0; for (const k of liste) if (k.lv >= 3) n++; return n; }
const API = { verbinde, anSpiel, spielEnv, ampelZahl, get stand() { return stand; }, tick, baue, pfad, spurPunkte, los, schritt, weg, darf: (c, i) => c && c.vk ? darf(c, c.vk, i == null ? c.vk.i + 1 : i) === 0 : true, GRUND,
  fuss, fussDarf, tag, ausbauen, info, lichter, kreuzungen, zebraArm, istKreuzung, spurSumme, Z, KONFLIKT, GEO, REGEL,
  get kz() { return kz; }, get kzLv() { return kzLv; }, get spur() { return spur; }, get zebraN() { return zebraN; }, get W() { return W; }, get H() { return H; },
  parkFehler, parkCheck, parkSuche: (x, y) => parkSuche(x, y, null, 4), PARK_MAX, get aktiv() { return aktiv.size; }, get autos() { return aktiv; }, achsLicht, ZYKLUS, V_STR, V_DIRT };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.VERKEHR = API;
})(typeof window !== 'undefined' ? window : this);
