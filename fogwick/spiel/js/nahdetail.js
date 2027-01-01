// Fogwick 1985 – Nah-Detail (js/nahdetail.js)
// Ganz nah herangezoomt legt sich eine doppelt so feine Ebene über das Spielbild und blendet beim Herauszoomen wieder weich aus.
//  · Welt (Boden, Häuser, Bäume): dieselben Modelle, nur 2× so fein gerechnet (WART.modelK / WART.ground) – Licht, Schatten, Nebel,
//    Nacht kommen 1:1 aus dem normalen Bild (render.js), deshalb passt beides nahtlos aufeinander.
//  · Leute und Autos: dieselbe Figur 2× so fein (PEOPLEART.hires) an derselben Stelle, gleiche Bewegung.
//  · Gärten: was die Bewohner draußen haben (Regeln aus hausansicht.js: Wohlstand, Kinder, Haustier, Wäsche in ihren Farben, Jahreszeit).
// Alles nur für den sichtbaren Ausschnitt, in Häppchen gebaut und zwischengespeichert. render.js ruft NAH.frame / NAH.dirty (Haken „// NAH“).
(() => {
'use strict';
const A = window.WART, game = document.getElementById('game'); if (!A || !A.modelK || !game) return;
/* 34-HD: Feinheit K = 2 oder 4 (umschalten nur über NAH.setK), KS = Schiebe-Schritte (>> KS = / K), KK = feine Punkte je Welt-Punkt. FO = gerade wird ein Foto gerechnet (js/foto.js) */
let K = 2, KS = 1, KK = 4, CD = 64 * 2, HO = 0.25, FO = false; const CS = 64, PCM = !(window.matchMedia && matchMedia('(pointer:coarse)').matches), MAXG = PCM ? 240 : 100, MAXP = PCM ? 400 : 130;   // PC: mehr Leute/Gärten, weil beim Herauszoomen mehr Fläche zu sehen ist
const WSD4 = 1 / 16383.75;   /* 31-PERF4: Rückrechnung des Wurzel-Kodes der Welt-Zwischenspeicherung (render.js WSQ) */
const FS = (window.PEOPLEART && PEOPLEART.FIG) || 1;   // Größe der feinen Figur gegenüber der ALTEN Grundgröße (darauf rechnet PEOPLEART.hires): aus der Welt-Figur abgeleitet (people-art.js, BOXS.scale) – feine und normale Figur sind gleich groß, beim Überblenden springt nichts
const enc = v => v <= 0 ? 0 : v >= 1 ? 255 : Math.round(Math.sqrt(v) * 255);
const coarse = () => !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const SUN = A.SUN, SQ = Math.SQRT1_2, NEU = !!(A.RUHE && A.RUHE.an);   /* 57-STIL */
let P = null, cv = null, g = null, img = null, out = null, outW = 0, outH = 0, capO = 0, bufO = null;
const hdW = () => (window.GQ ? GQ.hd : undefined);   /* Grafik-Menü: 'an' = Regler nimmt HD nicht zurück, 'aus' = HD aus, sonst wie bisher */
let alpha = 0, zLo = 4, FORCE = null, OFF = false, frameNo = 0, lastBuild = 0, zLast = 0, zT = 0, thrN = 0;
const REC = [], ST = { chunks: 0, models: 0, figs: 0, ms: 0, bake: 0, drawnP: 0, drawnG: 0, coarseP: 0, fallP: 0, coarseK: [] };   // 31-HDFIG: coarseP/fallP/coarseK
let MASK = new Uint8Array(0), FV = new Float32Array(0), FROW = new Float32Array(0), VXT = new Float32Array(0);

// ---------- 34-FEIN: zwei Feinheiten nebeneinander ----------
// Jede Feinheit (2 und 4) hat eigene Zwischenspeicher (Kacheln, Modelle, Figuren). waehle(k) tauscht sie aus, mit(k, fn) nur für die Dauer von fn. So bleibt K = 2 immer da und
// dient bei K = 4 als Ersatz (jeder Punkt doppelt), bis das 4-fache fertig ist: beim Wechsel sieht das Bild zuerst genau aus wie vorher und wird dann Kachel für Kachel weich feiner.
const BU = {}; let KF = null, K4AN = false, K4LOCK = 0, K4N = 0, K4AUS = 0;
function buendel(k) { return { CH: new Map(), HI: new Map(), MQ: [], HIW: new WeakMap(), LOW: new WeakMap(), DTMP: new Float32Array((CS * k) ** 2), FQ: [], FIGS: [], HK: new Map(), WSP: [], NHK: k === 4 ? '_nh4' : '_nh' }; }
function waehle(k) { if (k === K) return; BU[K] = { CH, HI, MQ, HIW, LOW, DTMP, FQ, FIGS, HK, WSP, NHK }; const b = BU[k] || (BU[k] = buendel(k)); K = k; KS = k === 4 ? 2 : 1; KK = k * k; CD = CS * k; HO = (k - 1) / (2 * k);
  CH = b.CH; HI = b.HI; MQ = b.MQ; HIW = b.HIW; LOW = b.LOW; DTMP = b.DTMP; FQ = b.FQ; FIGS = b.FIGS; HK = b.HK; WSP = b.WSP; NHK = b.NHK; }
function mit(k, fn) { const k0 = K; if (k === k0) return fn(); waehle(k); try { return fn(); } finally { waehle(k0); } }
const k4Darf = () => regAn && (PCM ? /^(high|ultra)$/ : /^(mid|high|ultra)$/) /* 47-NAH+: auch am Handy – so nah sind es weniger Bildpunkte als bei Zoom 4 mit Feinheit 2 */.test((window.GQ && GQ.lvl) || 'high') && performance.now() >= K4LOCK;
// ab Zoom 8 vierfach fein (zurück erst unter 7,4), wenn die gemessene Zeit es hergibt
function wahlK(z) { if (KF) return KF; if (!k4Darf() || alpha <= 0) return K4AN = false, 2; if (K4AN) K4AN = z >= 7.4; else if (z >= 7.9 && (!REG.mpp || REG.js + REG.mpp * 3 * P.VW * P.VH / 1e6 < (PCM ? 17 : 27))) K4AN = true; return K4AN ? 4 : 2; }
// doppelt vergrößertes Bild der Feinheit 2 (Modell oder Figur) als Ersatz bei K = 4
const UP2 = new WeakMap(), SP4 = new Set();   // SP4 = Figurenbilder, an denen eine 4-fache Fassung hängt (zum Freigeben nach einem Foto)
function hoch(h) { let u = UP2.get(h); if (u) return u; const w = h.w * 2, hh = h.h * 2, z = (a, T) => { if (!a) return null; const o = new T(w * hh); for (let y = 0; y < hh; y++) { const r = (y >> 1) * h.w, q = y * w; for (let x = 0; x < w; x++) o[q + x] = a[r + (x >> 1)]; } return o; };
  u = { w, h: hh, ax: h.ax * 2, ay: h.ay * 2, rgb: z(h.rgb, Uint32Array), emi: z(h.emi, Uint32Array), dep: z(h.dep, Float32Array), sh: z(h.sh, Uint16Array), K: 4, up: 1 }; UP2.set(h, u); return u; }
const ersatz = sp => { if (K !== 4 || FO) return lowOf(sp); const h = mit(2, () => hiOf(sp, 2)); return h ? hoch(h) : lowOf(sp); };

// ---------- Leinwand ----------
function ensureCanvas() {
  if (!cv) { cv = document.createElement('canvas'); cv.id = 'nah'; cv.style.cssText = 'position:fixed;left:0;top:0;image-rendering:pixelated;image-rendering:crisp-edges;pointer-events:none;display:none'; g = cv.getContext('2d'); }
  const an = (window.NAHGL && NAHGL.anker) || game; /* 34-GL: liegt die GL-Leinwand über dem Spielbild, kommt diese hier direkt darüber */ if (an.nextElementSibling !== cv) an.after(cv);   // immer direkt über dem Spielbild, unter allen anderen Ebenen und Anzeigen
}
function hide() { if (cv && cv.style.display !== 'none') cv.style.display = 'none'; }
// Ab welchem Zoom: fest ab 4, auf großen Bildschirmen erst, wenn die feine Ebene nicht mehr als ein Budget an Bildpunkten hat (je Grafikstufe)
const BUD = { low: [120000, 160000], mid: [180000, 240000], high: [240000, 300000], ultra: [300000, 400000] };
// 34-HD: am PC gemessen statt geraten. HD ist im ganzen normalen Zoombereich an (alles außer der Übersicht). Schafft es der Rechner mehrere Sekunden lang nicht
// (unter 45 Bilder/s UND die feine Ebene selbst kostet spürbar), rückt die Schwelle um einen Zoom-Schritt hinauf (weich übergeblendet) und wird gemerkt; bei echter Luft
// (≥ 55 Bilder/s, 8 s lang, vorausgerechnete Zeit MIT feiner Ebene unter 15 ms) wieder hinunter. Klappt das nicht, Sperre 2, 4, 8 … min – kein Hin und Her.
// Nie schlechter als die alte feste Regel (zAlt). Handy (Finger) und Stufe „Niedrig“: unverändert feste Regel.
const HKEY = 'fogwick_hdz', REG = { z: 0, mpp: 0, slow: 0, fast: 0, lock: 0, lockN: 0, downAt: -1e9, n: 0, acc: 0, cms: 0, cm: 0, fps: 0, last: 0, t: 0, js: 0, chg: 0, luft: 0, ln: 0 };
const regKey = () => coarse() ? 't' + Math.min(screen.width, screen.height) + 'x' + Math.max(screen.width, screen.height) /* Handy: Drehen und Adressleiste ändern nichts */ : innerWidth + 'x' + innerHeight + '@' + (window.devicePixelRatio || 1) + 'k2';
// Gemerkt je Fenstergröße (die letzten 8) + gemessene Zeit je Million Bildpunkte (m) + Grundzeit ohne feine Ebene (j). Unbekannte Größe: daraus schätzen statt neu lernen.
function regLesen() { try { const o = JSON.parse(localStorage.getItem(HKEY) || 'null'); if (!o) return { l: {} }; if (!o.l) { o.l = {}; if (o.k) o.l[o.k] = +o.z || 0; } return o; } catch (e) { return { l: {} }; } }
function regLoad() { const o = regLesen(); REG.k = regKey(); REG.mpp = REG.mpp || +o.m || 0; REG.jb = REG.jb || +o.j || 0; REG.ok = REG.ok || +o.o || 0; REG.z = REG.k in o.l ? +o.l[REG.k] || 0 : vorsicht() ? zStart() : REG.mpp ? Math.max(0, Math.sqrt(innerWidth * innerHeight / 1e6 * REG.mpp / Math.max(4, 16 - (REG.jb || 6))) - 0.6) : 0; REG.c = 0; }
function regSave() { try { const o = regLesen(), l = o.l; delete l[REG.k]; const ks = Object.keys(l); while (ks.length > 7) delete l[ks.shift()]; l[REG.k] = +REG.z.toFixed(3); REG.sT = performance.now(); localStorage.setItem(HKEY, JSON.stringify({ l, m: +REG.mpp.toFixed(2), j: +(REG.jb || 0).toFixed(1), o: +(REG.ok || 0).toFixed(4) })); } catch (e) { /* egal */ } }
let zAlt = 4, regAn = false, bauHd = null;
// 34-HANDY: Finger-Geräte haben denselben Regler. Vorsichtiger Start: HD voll ab Zoom 3 (große Tablets: gleiche Bildpunkt-Menge), weiter hinaus erst mit gemessener Luft; zu langsam (< 34 Bilder/s
// und HD kostet spürbar) → zurück auf diese Stufe, sonst auf Zoom 4 wie früher. „Niedrig“ bleibt nur dann fest ab 4, wenn der SPIELER es gewählt hat.
const zStart = () => Math.min(zAlt, Math.max(2.4, Math.sqrt(innerWidth * innerHeight / 40000) - 0.6)), vorsicht = () => coarse() || (window.GQ && GQ.lvl) === 'low';
function thresholds() {
  const lvl = (window.GQ && GQ.lvl) || 'high', lv = BUD[lvl] || BUD.high, bud = coarse() ? lv[0] : lv[1]; zAlt = Math.max(4, Math.sqrt(innerWidth * innerHeight * 4 / bud)); const zm = P ? P.ZMAX : 12; if (zAlt > zm - 2) zAlt = Math.max(4, zm - 2);
  regAn = !!P && (window.GRAFIK && GRAFIK.choice ? GRAFIK.choice !== 'low' : lvl !== 'low'); if (!regAn) { zLo = zAlt; zLoDa = 0; return; }
  let neu = false; if (REG.k !== regKey()) { regLoad(); neu = true; }
  const zN = Math.min(zAlt, Math.max((P.zMin1 || P.zMin) - 0.65, REG.z)); if (neu || !zLoDa || zN > zLo || wechselFrei()) { zLo = zN; zLoDa = 1; } }
/* 61-RUHE: HD schaltet sich im Stand nie von selbst EIN (was der Regler dazugelernt hat, gilt ab dem nächsten Zoomen). Zu langsam → AUS geht sofort, einmal: erst ein neues Zoomen kann es wieder bringen. */
let zLoDa = 0, zuDa = false, zW = -1e9; const wechselFrei = () => performance.now() - zW < 700;
const kannNach = z => (K === 4 && !KF) || z < zAlt;   // kann die feine Ebene hier überhaupt nachgeben?
// Weg (2D oder Grafikkarte): nur wenn der jetzige zu langsam ist, den anderen 2 s lang messen (gleiche Lage: steht oder schwenkt) und den schnelleren behalten
const WEG = { p: null, sperr: 0, n: 0, log: [] };
const glAn = () => !!(window.NAHGL && NAHGL.on);
function wegEnde(now, bleibt, wie) { const p = WEG.p; WEG.p = null; if (!bleibt) NAHGL.auto = p.von; if (!NAHGL.auto && wie !== 'lage' && wie !== 'abgebrochen') NAHGL.leeren();   /* für 2D entschieden: Grafikkarten-Speicher frei */ WEG.sperr = now + (wie === 'lage' ? 30000 : 600000); WEG.log.push([p.von ? 'gl' : '2d', Math.round(p.fps), p.n ? Math.round(p.s / p.n) : 0, bleibt ? 'gewechselt' : wie || 'geblieben']); if (WEG.log.length > 10) WEG.log.shift(); }
function wegStart(now, fps, mv) { const N = window.NAHGL; if (!N || !N.frei || K !== 2 || now < WEG.sperr) return false; const von = N.auto; if (von && !N.on) return false; WEG.p = { von, fps, mv: mv > 0.5, t: now, s: 0, n: 0 }; WEG.n++; N.auto = !von; if (!von && !N.on) { WEG.p = null; N.auto = false; WEG.sperr = Infinity; return false; } return true; }
function wegMessen(now, fps, mv) { const p = WEG.p; if (!p) return false; if (!NAHGL.frei || K !== 2 || alpha <= 0 || (!p.von && !NAHGL.on)) { wegEnde(now, false, 'abgebrochen'); return false; }
  if (now - p.t < 1800) return true; if ((mv > 0.5) !== p.mv) { if (now - p.t > 15000) wegEnde(now, false, 'lage'); return true; } p.s += fps; if (++p.n < 2) return true; wegEnde(now, p.s / p.n > p.fps * 1.1); REG.slow = 1; return true; }
function regeln(now, z) {   // einmal je Bild mit Spielbild
  const dt = now - REG.last; REG.last = now; if (!regAn || document.hidden || dt > 1500 || FORCE != null || OFF) { REG.n = REG.acc = REG.cms = REG.mv = REG.slow = REG.fast = 0; if (WEG.p) wegEnde(now, false, 'abgebrochen'); return; }
  REG.n++; REG.acc += dt; REG.cms += REG.cm; { const k = P.cam.x + ',' + P.cam.y; if (k !== REG.ck) { REG.ck = k; REG.mv = (REG.mv || 0) + 1; } } if (REG.acc < 1000) return;
  const fps = REG.n * 1000 / REG.acc, c = REG.cms / REG.n, mv = (REG.mv || 0) / REG.n, M = P.VW * P.VH / 1e6, G = window.G, js = (G && G.view && G.view.prof && G.view.prof().frame) || 0; REG.fps = fps; REG.c = c; REG.js = js; REG.n = REG.acc = REG.cms = REG.mv = 0;
  if (!REG.luft && alpha <= 0 && now - REG.t0 > 1500) { if (fps >= 45 && js + (REG.mpp || 60) * M < 22) { if (++REG.ln >= 2) REG.luft = 1; } else REG.ln = 0; }   /* 34-HANDY: Startprüfung – erst 2 s ohne HD messen, dann HD unter Zoom 4 */
  if ((G && G.cine && G.cine.on) || now - REG.t0 < 5000) { REG.slow = REG.fast = 0; return; }
  const T = coarse(), lahm = fps < (T ? 34 : 45), teuer = REG.teuer = c > (T ? 5 : 6) && js > (T ? 18 : 14);
  const laden = REG.laden = alpha > 0 && !!(MQ.length || HWP || (window.VIEW && VIEW.bakeQ > 0) || VT.some(q => q && (q.needG || q.needS || q.miss)));   // wird gerade noch gebaut? Dann zählt die Messung nur halb
  if (wegMessen(now, fps, mv)) return;
  if (K === 4 && !KF) { REG.fast = 0; if (alpha >= 1 && lahm && teuer) { if ((REG.slow += laden || VT.some(q => q && (q.neu || !q.echt)) ? 0.15 : 1) >= 4) { REG.slow = 0; REG.chg++; REG.k4n = (REG.k4n || 0) + 1; K4LOCK = now + 60000 * Math.pow(2, Math.min(6, REG.k4n)); } } else REG.slow = Math.max(0, REG.slow - 1); return; }   /* 34-FEIN: zu langsam → zurück auf 2, Sperre 2, 4, 8 … min */
  if (alpha > 0) { const m = c / M; if (!laden) { REG.mpp = REG.mpp ? REG.mpp * 0.7 + m * 0.3 : m; const b = Math.max(0, js - c); REG.jb = REG.jb ? REG.jb * 0.7 + b * 0.3 : b; if (fps >= 50 && alpha >= 1) REG.ok = Math.max(REG.ok || 0, M); if (now - (REG.sT || 0) > 30000) regSave(); }
    const karte = !teuer && glAn() && K === 2 && now > (REG.capT || 0);   // Prozessor hat Luft, Grafikkarte zeichnet: liegt es an ihr?
    if (lahm && kannNach(z) && (teuer || karte)) { REG.slow += laden ? (T ? 0.5 : 0.2) : 1; REG.fast = 0; if (REG.slow >= 2 && (karte || (!laden && !glAn())) && wegStart(now, fps, mv)) return;
      if (REG.slow >= (T ? 3 : 4) && hdW() !== 'an') { REG.slow = 0; REG.chg++; if (now - REG.downAt < (T ? 300000 : 40000)) { REG.lockN++; REG.lock = now + 60000 * Math.pow(2, Math.min(6, REG.lockN)); } if (karte) REG.lock = Math.max(REG.lock, now + 120000); REG.prob = karte ? { fps, z: REG.z, t: now, n: 0, s: 0 } : null;
        REG.z = vorsicht() ? (z < zStart() ? zStart() : zAlt) : Math.min(zAlt, z + 0.35); thresholds(); regSave(); return; } }
    else REG.slow = Math.max(0, REG.slow - 1); }
  else REG.slow = 0;
  if (REG.prob && alpha <= 0) { const p = REG.prob; p.s += fps; if (++p.n >= 3) { REG.prob = null; if (p.s / p.n < p.fps * 1.15) { REG.z = p.z; REG.capT = now + 1800000; REG.lock = 0; thresholds(); regSave(); return; } } } else if (REG.prob && now - REG.prob.t > 20000) REG.prob = null;   // ohne HD gleich langsam (z. B. Stromsparmodus mit 30 Bildern/s): HD war nicht schuld, wieder an
  if (alpha < 1 && z < zLo + 0.6 && z >= P.zMin - 0.01) { if (fps >= 55 && alpha <= 0) REG.mpp *= 0.996;   /* alte Messung verblasst (halb nach ~3 min) – war der Rechner nur kurz beschäftigt, wird es wieder versucht */ const dyn = window.GRAFIK && GRAFIK.dyn ? GRAFIK.dyn.lvl : 0;
    const gut = T && REG.ok; /* Handy, bei Zoom 3 schon Luft gemessen: 45 Bilder/s ohne HD genügen für den Versuch (Ziel dort 34) */
    if (fps >= (gut ? 45 : 55) && !dyn && js + (alpha > 0 ? 0 : (REG.mpp || 60) * M) < (gut ? 22 : 15) && now > REG.lock) { if (++REG.fast >= (!vorsicht() ? 8 : REG.ok ? 4 : 15)) { REG.fast = 0; if (REG.z > z - 0.64) { REG.chg++; REG.downAt = now; REG.z = z - 0.65; thresholds(); regSave(); } /* 61-RUHE: wirkt erst beim nächsten Zoomen – nur einmal merken */ } } else REG.fast = Math.max(0, REG.fast - 2); }
  else REG.fast = 0;
}
addEventListener('resize', () => { thresholds(); REG.slow = REG.fast = 0; });

// ---------- feine Modelle (Häuser, Bäume, Autos) ----------
let HI = new Map(), MQ = [], HIW = new WeakMap(), LOW = new WeakMap();
function compact(S, dyn, ESC) {
  const n = S.w * S.h, rgb = new Uint32Array(n), dep = new Float32Array(n); let emi = null, sh = dyn ? new Uint16Array(n) : null;
  for (let k = 0; k < n; k++) { const d = S.dep[k]; if (d < -1e8) { dep[k] = -1e9; continue; } const k3 = k * 3; dep[k] = d;
    rgb[k] = (0xff000000 | (enc(S.alb[k3 + 2]) << 16) | (enc(S.alb[k3 + 1]) << 8) | enc(S.alb[k3])) >>> 0;
    const e0 = S.emi[k3], e1 = S.emi[k3 + 1], e2 = S.emi[k3 + 2]; if (e0 > 0 || e1 > 0 || e2 > 0) { if (!emi) emi = new Uint32Array(n); emi[k] = (Math.min(255, e2 * ESC) << 16) | (Math.min(255, e1 * ESC) << 8) | Math.min(255, e0 * ESC); }
    if (sh) { const nx = S.nrm[k3], ny = S.nrm[k3 + 1], nz = S.nrm[k3 + 2], nl = Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]), sk = 0.55 + 0.45 * nz; sh[k] = Math.min(255, Math.round(nl * 255)) | (Math.max(0, Math.min(255, Math.round(sk * 255))) << 8); } }
  return { w: S.w, h: S.h, ax: S.ax, ay: S.ay, rgb, emi, dep, sh };
}
// Notlösung, falls ein Bild keine Kennung hat: das normale Bild, jeder Punkt doppelt
function compactBase(sp, ESC) { const w = sp.w * K, h = sp.h * K, S = { w, h, ax: sp.ax * K, ay: sp.ay * K, alb: new Float32Array(w * h * 3), nrm: new Float32Array(w * h * 3), emi: new Float32Array(w * h * 3), dep: new Float32Array(w * h) };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = (y >> KS) * sp.w + (x >> KS), d = y * w + x; S.dep[d] = sp.dep[s]; for (let c = 0; c < 3; c++) { S.alb[d * 3 + c] = sp.alb[s * 3 + c]; S.nrm[d * 3 + c] = sp.nrm[s * 3 + c]; S.emi[d * 3 + c] = sp.emi[s * 3 + c]; } }
  return compact(S, true, ESC); }
// Ersatz, solange das feine Modell noch nicht gebaut ist: das normale Bild, jeder Punkt doppelt (billig, sieht aus wie vorher)
function lowOf(sp) { let h = LOW.get(sp); if (h) return h; const w = sp.w * K, hh = sp.h * K, rgb = new Uint32Array(w * hh), dep = new Float32Array(w * hh), sh = new Uint16Array(w * hh), ESC = P.ESC; let emi = null;
  for (let y = 0; y < sp.h; y++) for (let x = 0; x < sp.w; x++) { const k = y * sp.w + x, d = sp.dep[k], o = (y * K) * w + x * K; if (d < -1e8) { for (let q = 0; q < KK; q++) dep[o + (q >> KS) * w + (q & (K - 1))] = -1e9; continue; } const k3 = k * 3;
    const v = (0xff000000 | (enc(sp.alb[k3 + 2]) << 16) | (enc(sp.alb[k3 + 1]) << 8) | enc(sp.alb[k3])) >>> 0, nx = sp.nrm[k3], ny = sp.nrm[k3 + 1], nz = sp.nrm[k3 + 2], sv = Math.min(255, Math.round(Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]) * 255)) | (Math.max(0, Math.min(255, Math.round((0.55 + 0.45 * nz) * 255))) << 8);
    const e0 = sp.emi[k3], e1 = sp.emi[k3 + 1], e2 = sp.emi[k3 + 2]; let ev = 0; if (e0 > 0 || e1 > 0 || e2 > 0) { if (!emi) emi = new Uint32Array(w * hh); ev = (Math.min(255, e2 * ESC) << 16) | (Math.min(255, e1 * ESC) << 8) | Math.min(255, e0 * ESC); }
    for (let q = 0; q < KK; q++) { const oq = o + (q >> KS) * w + (q & (K - 1)); rgb[oq] = v; dep[oq] = d; sh[oq] = sv; if (ev) emi[oq] = ev; } }
  h = { w, h: hh, ax: sp.ax * K, ay: sp.ay * K, rgb, emi, dep, sh, low: 1 }; LOW.set(sp, h); return h; }
// liefert das feine Bild zu einem normalen Modell-Bild oder undefined (wird gerade gebaut)
function hiOf(sp, pri) {
  let h = HIW.get(sp); if (h) { if (h.e) h.e.last = frameNo; return h; }
  const k = sp._k; if (!k) return lowOf(sp);
  const key = k[0] + ':' + k[1] + ':' + k[2]; let e = HI.get(key);
  if (!e) { e = { key, k, hi: null, pri: pri || 0, q: true, sps: [], last: frameNo }; HI.set(key, e); MQ.push(e); return undefined; }
  if (!e.hi) { if (pri > e.pri) e.pri = pri; return undefined; }
  let base = null; try { base = A.model(k[0], k[1], k[2]); } catch (er) { base = sp; }
  h = base === sp ? e.hi : (e.closed || (e.closed = Object.assign({}, e.hi, { emi: null })));   // geschlossen/leer: dasselbe Bild ohne Leuchten
  HIW.set(sp, h); e.sps.push(sp); e.last = frameNo; LOW.delete(sp); return h;
}
// TEMPO: feine Modelle im Hintergrund-Thread (js/hdworker.js, gleiche Bau-Dateien) – das Spielbild hängt nicht mehr 100–235 ms je Modell; bis zur Antwort Normalbild.
// Ohne Worker (alter Browser, Fehler) wie bisher hier im Hauptprogramm.
let HWP = 0; const HW = window.ARTW && window.ARTW.ok ? window.ARTW : null;   // Bau-Thread aus render.js (window.ARTW)
function modelDone(e, S) {
  if (!S && e.weit !== 1) { e.weit = 1; try { S = A.modelK(e.k[0], e.k[1], e.k[2], K); } catch (er) { S = null; } }   /* 74-REST: Kennung, die nur das Hauptprogramm kennt (Viertel-Schilder, Ballsaal) – dann hier fein bauen statt das grobe Bild zu verdoppeln */
  if (!S) { try { e.hi = compactBase(A.model(e.k[0], e.k[1], e.k[2]), P.ESC); } catch (er) { HI.delete(e.key); return; } } else e.hi = S.kp ? { w: S.w, h: S.h, ax: S.ax, ay: S.ay, rgb: S.rgb, emi: S.emi || null, dep: S.dep, sh: S.sh } : compact(S, true, P.ESC);   /* 34-FEIN: K = 4 kommt schon fertig verpackt aus dem Thread */
  e.hi.e = e; ST.models++;
  const cap = K > 2 ? (coarse() ? 24 : 70) /* 47-NAH+: Handy-Speicher */ : coarse() ? 90 : 420; /* 34-HD */ if (!FO && HI.size > cap) { const old = [...HI.values()].filter(q => q.hi && q.last < frameNo - 600).sort((p, q) => p.last - q.last); for (let i = 0; i < old.length && HI.size > cap * 0.8; i++) { for (const sp of old[i].sps) HIW.delete(sp); HI.delete(old[i].key); } }   // lange nicht gebrauchte feine Modelle vergessen
}
function buildModel() {
  if (!MQ.length) return false; if (HW && HWP >= (FO ? 16 : 2)) return false;   // TEMPO: höchstens 2 unterwegs
  let bi = 0; for (let i = 1; i < MQ.length; i++) if (MQ[i].pri > MQ[bi].pri) bi = i; const e = MQ.splice(bi, 1)[0]; e.q = false;
  if (HW && HW.ok) { HWP++; if ((kq => HW.req(e.k, kq, S => { HWP--; mit(kq, () => { if (HI.get(e.key) === e) modelDone(e, S); }); }, kq === 4 ? { sun: SUN, esc: P.ESC } : null))(K)) return true; HWP--; }   // TEMPO: im Bau-Thread; Antwort → modelDone
  let S = null; try { S = A.modelK(e.k[0], e.k[1], e.k[2], K); } catch (er) { S = null; }
  modelDone(e, S);
  return true;
}

// ---------- Welt in Kacheln (64×64 Welt-Punkte = 128×128 feine Punkte): Boden + Modelle, nur Grundfarbe und Leuchten ----------
let CH = new Map(); let IDX = null, idxInst = null, idxDirty = true;
const terrF = (x, y) => SIM.ter(x, y);
function index() {
  const inst = P.inst; if (IDX && idxInst === inst && !idxDirty) return; IDX = new Map(); idxInst = inst; idxDirty = false;
  for (const s of inst) { const sp = s.spr, a0 = (s.bx - 2) >> 6, a1 = (s.bx + sp.w + 2) >> 6, b0 = (s.by - 2) >> 6, b1 = (s.by + sp.h + 2) >> 6; for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const key = b * 4096 + a; let l = IDX.get(key); if (!l) IDX.set(key, l = []); l.push(s); } }
}
function chunkAt(a, b) { const key = b * 4096 + a; let c = CH.get(key); if (!c) { c = { a, b, key, x0: a * CS, y0: b * CS, g: null, row: 0, rgb: null, emi: null, needG: true, needS: true, t0: 0, last: frameNo, v: 0, cv: -1 };   /* 31-PERF: v = Stand der Kachel (Zwischenspeicher) */ CH.set(key, c); } return c; }
// Boden einer Kachel in Zeilen (Zeitscheiben). true = fertig
function bakeGround(c, tEnd) {
  if (!c.g) { c.g = new Uint32Array(CD * CD); c.row = 0; }
  const G = c.g, OX = P.OX, OY = P.OY, XM = P.MW * 16, YM = P.MH * 16, gx = (c.x0 - OX) * K, gy = (c.y0 - OY) * K;
  while (c.row < CD) {
    const dy = c.row, sy = c.y0 + dy / K - HO - OY, o = dy * CD;
    for (let dx = 0; dx < CD; dx++) { const sx = c.x0 + dx / K - HO - OX, X = sy + sx / 2, Y = sy - sx / 2; if (X < 0 || Y < 0 || X >= XM || Y >= YM) { G[o + dx] = 0; continue; }
      const q = (P.ground || A.ground)(X, Y, gx + dx, gy + dy, P.ground ? K : terrF);   /* FLAECHE: Flächen-Boden auch in der Nahansicht */ if (!q.kind || q.kind === 3) { G[o + dx] = 0; continue; }   // Wasser bleibt beim normalen Bild (Wellen)
      const cc = q.c; G[o + dx] = (0xff000000 | (enc(cc[2]) << 16) | (enc(cc[1]) << 8) | enc(cc[0])) >>> 0; }
    c.row++; if ((c.row & 1) === 0 && performance.now() > tEnd) return false;
  }
  return true;
}
// Modelle in die Kachel stempeln (gleiche Reihenfolge und Tiefen-Regel wie render.js)
let DTMP = new Float32Array(CD * CD); const NATUR = /baum|bush|busch|tanne|fichte|pine|tree|hecke/i;
const fertigM = sp => { if (HIW.has(sp)) return true; const k = sp._k; if (!k) return true; const e = HI.get(k[0] + ':' + k[1] + ':' + k[2]); return !e || !!e.hi; };   /* 34-HD: gibt es das feine Modell inzwischen? */
function stamp(c) {
  const list = IDX.get(c.key) || [], his = []; let miss = 0; c.mw = null;
  for (const s of list) { let h = hiOf(s.spr, 100 - (c.d || 0)); if (!h) { miss++; (c.mw || (c.mw = [])).push(s.spr); h = ersatz(s.spr); } his.push(h); }   // feines Modell noch nicht fertig: so lange das normale Bild (doppelt), später nachschärfen
  c.miss = miss; c.mv = ST.models;
  const rgb = c.rgb || (c.rgb = new Uint32Array(CD * CD)), csh = c.sh || (c.sh = new Uint16Array(CD * CD)); rgb.set(c.g); let emi = c.emi; if (emi) emi.fill(0);
  const D = DTMP, OY = P.OY, cx0 = c.x0 * K, cy0 = c.y0 * K; for (let dy = 0; dy < CD; dy++) D.fill(2 * (c.y0 + dy / K - HO - OY), dy * CD, dy * CD + CD);
  for (let n = 0; n < list.length; n++) { const s = list[n], h = his[n], sp = s.spr, X0 = (s.bx + sp.ax) * K - h.ax - cx0, Y0 = (s.by + sp.ay) * K - h.ay - cy0, base = s.base, art = NATUR.test((sp._k && sp._k[0]) || '') ? 0xfd000000 : 0xfe000000 /* 74-REST: 253 = Baum/Busch (Schnee bleibt auf den hellen Büscheln) */;
    const y0 = Math.max(0, -Y0), y1 = Math.min(h.h, CD - Y0), x0 = Math.max(0, -X0), x1 = Math.min(h.w, CD - X0); if (y1 <= y0 || x1 <= x0) continue; const hd = h.dep, hr = h.rgb, he = h.emi, hs = h.sh;
    for (let y = y0; y < y1; y++) { const ro = y * h.w, co = (y + Y0) * CD + X0; for (let x = x0; x < x1; x++) { const d = hd[ro + x]; if (d < -1e8) continue; const DD = d + base, i = co + x; if (DD < D[i] - 0.6) continue; D[i] = DD; rgb[i] = ((hr[ro + x] & 0xffffff) | art) >>> 0; csh[i] = hs[ro + x];   // 254 = Punkt mit eigener Neigung (Modell), 255 = Boden
      if (he) { const ev = he[ro + x]; if (ev) { if (!emi) emi = c.emi = new Uint32Array(CD * CD); emi[i] = ev; } else if (emi) emi[i] = 0; } else if (emi) emi[i] = 0; } } }
  if (!c.t0) c.t0 = performance.now(); c.v++; /* 31-PERF */ ST.chunks++; return true;
}
function dirty(x0, y0, x1, y1, ground) {
  idxDirty = true; BI.inst = null; if (!P) { CH.clear(); return; }
  if (BU[2] && BU[4] && !dirty.n) { dirty.n = 1; try { mit(K === 4 ? 2 : 4, () => dirty(x0, y0, x1, y1, ground)); } finally { dirty.n = 0; } }   /* 34-FEIN: beide Feinheiten */
  if ((x1 - x0) * (y1 - y0) > P.W * P.H * 0.4) { CH.clear(); return; }
  for (let b = (y0 - 2) >> 6; b <= (y1 + 2) >> 6; b++) for (let a = (x0 - 2) >> 6; a <= (x1 + 2) >> 6; a++) { const c = CH.get(b * 4096 + a); if (!c) continue; c.needS = true; c.v++; /* 31-PERF: Welt darunter neu gebacken → Zwischenspeicher dieser Kachel sofort ungültig */ if (ground) { c.needG = true; c.row = 0; } }
}
// Arbeit in Häppchen: Kacheln im Blick (nächste zuerst), dann fehlende Modelle und Figuren
/* 61-RUHE: Feine Kacheln erscheinen nicht einzeln. Beim Schieben kommt nichts Neues dazu (außer fertig vorausgerechnete, die schon beim Hereinkommen scharf sind); steht das Bild 0,2 s und sind alle
   sichtbaren fertig, werden sie zusammen scharf. Bewegt sich das Bild lange (Kamera folgt jemandem), kommen fertige gesammelt alle 1,2 s. c.zs = Zeitpunkt des Zeigens (0 = noch grob), c.an = wird gezeigt */
let zeigF = 0, zeigT = 0; function zeigen(t) { let offen = 0, bereit = true; for (const c of VT) { if (!c) continue; const q = K === 4 && !c.echt ? BU[2].CH.get(c.key) : c /* noch nicht 4-fach: es zählt die 2-fache darunter */; c.da = !!(c.t0 && q && !q.needG && !q.needS && !q.miss); if (!c.zs) { if (c.da && c.sf !== zeigF) { c.zs = 1; c.v++; } else { offen++; if (!c.da) bereit = false; } } c.sf = frameNo; }
  zeigF = frameNo; if (!offen) { zeigT = t; return; } const st = t - moveT, lang = t - zeigT > (st > 200 ? 1400 : 1200); if ((st > 200 && bereit) || lang) { zeigT = t; for (const c of VT) if (c && !c.zs && c.t0 && (c.da || st > 200)) { c.zs = t; c.v++; } } }
let VT = [], vtA = 0, vtB = 0, vtW = 0, vtH = 0, camK = '', moveT = 0;
const z4 = () => P.SCALE < 4;
// 34-FEIN: K = 4 in Häppchen. Zuerst K = 2 wie immer (Ersatz), dann je Kachel: Boden 4-fach, Modelle 4-fach (aus dem Thread), weich überblenden.
function work4(cxw, cyw) {
  mit(2, () => work(cxw, cyw)); const c2 = BU[2].CH, t0 = performance.now(), tEnd = t0 + (t0 - moveT > 220 ? 6 : 3); index();
  const a0 = cxw >> 6, b0 = cyw >> 6, w = ((cxw + P.VW - 1) >> 6) - a0 + 1, h = ((cyw + P.VH - 1) >> 6) - b0 + 1, todo = [], ma = a0 + (w - 1) / 2, mb = b0 + (h - 1) / 2; vtA = a0; vtB = b0; vtW = w; vtH = h; VT.length = w * h; let mix = 0;
  for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const c = chunkAt(a0 + a, b0 + b), q = c2.get(c.key); c.last = frameNo; VT[b * w + a] = c;
    if (!c.echt && !c.neu && q && q.t0 && c.qv !== q.v) { c.qv = q.v; kachelHoch(c, q); }   // noch nicht 4-fach: Kachel der Feinheit 2 vergrößert zeigen
    if (c.miss && !c.needS && c.mw.some(fertigM) && (t0 - c.ts > 400 || c.mw.every(fertigM))) c.needS = true;
    if (c.needG || c.needS) { c.d = Math.abs(a0 + a - ma) + Math.abs(b0 + b - mb); todo.push(c); } }
  todo.sort((p, q) => p.d - q.d);
  for (const c of todo) { if (performance.now() > tEnd) break; if (c.neu && !c.needS) continue; if (c.needG) { if (!bakeGround(c, tEnd)) break; c.needG = false; c.needS = true; } if (performance.now() > tEnd || mix >= 1) break;   /* höchstens 1 Kachel je Bild */
    mix++; const war = c.echt, alt = c.t0 ? { rgb: c.rgb, sh: c.sh, emi: c.emi } : null; c.rgb = c.sh = c.emi = null; stamp(c); c.needS = false; c.echt = true; c.ts = t0; if (alt && c.zs) { c.neu = { rgb: c.rgb, sh: c.sh, emi: c.emi }; c.rgb = alt.rgb; c.sh = alt.sh; c.emi = alt.emi; c.echt = war; c.v++; } else c.neu = null; }
  /* 61-RUHE: alle sichtbaren zusammen von 2-fach auf 4-fach (kein Nachschärfen Stück für Stück) */
  if (VT.some(c => c.neu)) { const st = t0 - moveT, fertig = VT.every(c => c.neu || (c.echt && !c.needG && !c.needS)); if (st > 200 && (fertig || st > 5000)) for (const c of VT) if (c.neu) { c.rgb = c.neu.rgb; c.sh = c.neu.sh; c.emi = c.neu.emi; c.echt = true; c.neu = null; c.v++; } }
  /* Rand vorausrechnen (nur PC, nur im Stand): ein Kachel-Ring um das Bild, damit beim Schieben gleich Feines hereinkommt */
  if (PCM && !todo.length && t0 - moveT > 220) ring: for (let b = -1; b <= h; b++) for (let a = -1; a <= w; a++) { if (a >= 0 && a < w && b >= 0 && b < h) continue; if (a0 + a < 0 || b0 + b < 0 || (a0 + a) * 64 >= P.W || (b0 + b) * 64 >= P.H) continue; const c = chunkAt(a0 + a, b0 + b); c.last = frameNo; if (c.miss && !c.needS && c.mw.some(fertigM) && (t0 - c.ts > 400 || c.mw.every(fertigM))) c.needS = true; if (!c.needG && !c.needS) continue;
    if (performance.now() > tEnd) break ring; if (c.needG) { if (!bakeGround(c, tEnd)) break ring; c.needG = false; c.needS = true; } stamp(c); c.needS = false; c.echt = true; c.neu = null; c.ts = t0; break ring; }
  if (MQ.length && !BU[2].MQ.length) buildModel();
  if (FWK && !BU[2].FQ.length) while (FWN < 5) { let bq = null; for (const q of FQ) if (q.key && (!bq || q.pri < bq.pri)) bq = q; if (!bq) break; FQ.splice(FQ.indexOf(bq), 1); buildFig(bq); }
  const re = PCM ? 26 + 2 * (w + h) : 8;   /* 47-NAH+: Handy hält weniger 4-fach-Kacheln vor */ if (CH.size > w * h + re) { const old = [...CH.values()].filter(c => c.last < frameNo - 30).sort((p, q) => p.last - q.last); for (let i = 0; i < old.length && CH.size > w * h + (re >> 1) + 1; i++) CH.delete(old[i].key); }
}
function kachelHoch(c, q) { const n = CD * CD, d = CD >> 1, m = (a, T) => { if (!a) return null; const o = new T(n); for (let y = 0; y < CD; y++) { const r = (y >> 1) * d, z = y * CD; for (let x = 0; x < CD; x++) o[z + x] = a[r + (x >> 1)]; } return o; }; c.rgb = m(q.rgb, Uint32Array); c.sh = m(q.sh, Uint16Array); c.emi = m(q.emi, Uint32Array); c.t0 = q.t0; c.v++; }
function work(cxw, cyw) {
  const t0 = performance.now(), VW = P.VW, VH = P.VH, co = coarse(); index();
  const ck = cxw + ',' + cyw + ',' + P.SCALE; if (ck !== camK) { camK = ck; moveT = t0; } const still = t0 - moveT > 220;   // steht das Bild? Große Brocken (Modelle) nur dann – beim Schieben und Zoomen ruckelt nichts
  const knapp = regAn && z4() && REG.fps > 0 && REG.fps < 45, tEnd0 = t0 + (still ? (co ? 5 : knapp ? 4 : 8) : (co ? 2 : knapp ? 2 : 4));   /* 34-HD: weit draußen und knapp → kleinere Häppchen, es wird etwas später scharf */
  vtA = cxw >> 6; vtB = cyw >> 6; vtW = ((cxw + VW - 1) >> 6) - vtA + 1; vtH = ((cyw + VH - 1) >> 6) - vtB + 1; VT.length = vtW * vtH;
  const todo = [], ma = vtA + (vtW - 1) / 2, mb = vtB + (vtH - 1) / 2;
  for (let b = 0; b < vtH; b++) for (let a = 0; a < vtW; a++) { const c = chunkAt(vtA + a, vtB + b); c.last = frameNo; VT[b * vtW + a] = c; if (c.miss && c.mv !== ST.models) { c.mv = ST.models; if (!c.mw || c.mw.some(fertigM)) c.needS = true; }   /* 34-HD: nur neu stempeln, wenn ein Modell DIESER Kachel fertig wurde */
     if (c.needG || c.needS) { c.d = Math.abs(vtA + a - ma) + Math.abs(vtB + b - mb); todo.push(c); } }
  const tEnd = tEnd0 + (still && !knapp && todo.some(c => c.t0) ? (co ? 3 : 5) : 0);   /* 49: im Bild wurde etwas gebaut oder abgerissen → zügiger nachziehen, sonst bleiben kurz Reste stehen */
  todo.sort((p, q) => p.d - q.d);
  for (const c of todo) { if (performance.now() > tEnd) break; if (c.needG) { if (!bakeGround(c, tEnd)) break; c.needG = false; c.needS = true; } if (c.needS) { stamp(c); c.needS = false; } }
  // Modelle kosten je 15–100 ms: nur wenn das Bild steht, höchstens eines alle paar Bilder (nächste zuerst). Figuren (je ~6 ms) in der übrigen Zeit
  let bmd = false; if (still && MQ.length && frameNo - lastBuild >= (co ? (HW && HW.ok ? 8 : 20) : 4)) { buildModel(); lastBuild = frameNo; bmd = true; }   // ZOOMSCHARF: bmd
  if (FWK && FQ.length) while (FWN < 6) { let bq = null; for (const q of FQ) if (q.key && (!bq || q.pri < bq.pri)) bq = q; if (!bq) break; FQ.splice(FQ.indexOf(bq), 1); buildFig(bq); }   // ZOOMSCHARF: Figuren-Thread immer (kostet hier nichts), höchstens 6 unterwegs
  const urg = URG; URG = 0;   // 31-HDFIG
  if (!bmd && FQ.length && (still || urg || frameNo % (co ? 6 : 3) === 0)) { const tf = performance.now() + (still && !MQ.length ? (co ? 4 : 6) : 0.5); do { const m = FWK ? FQ.filter(q => !q.key) : FQ; if (!m.length) break; let bi = 0; for (let i = 1; i < m.length; i++) if (m[i].pri < m[bi].pri) bi = i; FQ.splice(FQ.indexOf(m[bi]), 1); buildFig(m[bi]); } while (FQ.length && performance.now() < tf); }   // ohne Thread / Figuren mit Requisite: wie bisher im Hauptprogramm   // ohne Thread / Figuren mit Requisite: wie bisher im Hauptprogramm
  const capC = co ? Math.max(70, Math.ceil(vtW * vtH * 1.3)) : Math.max(180, Math.ceil(vtW * vtH * 1.5));   /* 34-HD: weiter draußen sind mehr Kacheln im Blick */
  if (CH.size > capC) { const old = [...CH.values()].filter(c => c.last < frameNo - 30).sort((p, q) => p.last - q.last); for (let i = 0; i < old.length && CH.size > Math.floor(capC * (co ? 0.72 : 0.8)); i++) CH.delete(old[i].key); }
  ST.bake = ST.bake * 0.9 + (performance.now() - t0) * 0.1;
}

// ---------- feine Figuren ----------
let FQ = [], FIGS = [];
function compactFig(S) {
  const n = S.w * S.h, rgb = new Uint32Array(n), sh = new Uint16Array(n); let emi = null;
  for (let k = 0; k < n; k++) { const a = S.a[k]; if (a <= 0.02) continue; const k3 = k * 3, nx = S.nrm[k3], ny = S.nrm[k3 + 1], nz = S.nrm[k3 + 2], wx = (nx + ny) * SQ, wy = (ny - nx) * SQ, nl = wx * SUN[0] + wy * SUN[1] + nz * SUN[2];
    rgb[k] = ((Math.min(255, Math.round(a * 255)) << 24) | (enc(S.alb[k3 + 2]) << 16) | (enc(S.alb[k3 + 1]) << 8) | enc(S.alb[k3])) >>> 0;
    sh[k] = Math.min(255, Math.round(Math.max(0, (nl + 0.3) / 1.3) * 255)) | (Math.min(255, Math.round((0.62 + 0.38 * Math.max(0, nz)) * 255)) << 8);
    const e0 = S.emi[k3], e1 = S.emi[k3 + 1], e2 = S.emi[k3 + 2]; if (e0 > 0.004 || e1 > 0.004 || e2 > 0.004) { if (!emi) emi = new Uint32Array(n); emi[k] = (Math.min(255, e2 * 48) << 16) | (Math.min(255, e1 * 48) << 8) | Math.min(255, e0 * 48); } }
  return { w: S.w, h: S.h, ax: S.ax, ay: S.ay, rgb, sh, emi, last: frameNo };
}
// 34-FEIN: Figur bei K = 4 – erst wenn ALLE Schrittbilder 4-fach da sind, sonst die 2-fache vergrößert (kein Wechsel von Schritt zu Schritt)
function fig4(sp, pri) { const h2 = mit(2, () => figHi(sp, pri)), h = figHi(sp, pri), nk = sp._nk; if (h && (!nk || nk[1] !== 'walk' || !h.key || [0, 1, 2, 3].every(f => HK.get(nk[0].key + '|walk' + nk[2] + f)))) return h; return h2 ? hoch(h2) : h || null; }
function figHi(sp, pri) {
  let h = sp[NHK]; if (h) { if ((h.K || 2) === K && (h.sv === SV || h.sv === undefined /* eigene feine Bilder, z. B. die Hexe */)) { h.last = frameNo; return h; } if (!h.K && h.sv === undefined) return null; h = sp[NHK] = undefined; } if (h === null) return null;   /* 34-HD: Bild aus anderer Feinheit gilt nicht mehr */
  if (h === undefined) { const nk = sp._nk, look = nk && nk[0] && nk[0].look; const akOk = !!(window.AKTART && AKTART.hd);   // 31-HDFIG: Freizeit-Requisiten (Angel, Rad, Schirm …) gibt es jetzt auch fein (aktivitaet-art.js) – nur ohne diesen Haken bleibt das grobe Bild
    if (!look || (!akOk && (look.__akt || /\}\|A[a-z]/.test(nk[0].key || ''))) || !window.PEOPLEART || !PEOPLEART.hires) { sp[NHK] = null; return null; }
    // ZOOMSCHARF: plain Figuren (ohne Requisite/Werkzeug) im Figuren-Thread; Ergebnis je Look+Bild gemerkt (HK), die übrigen Schritt-Bilder gleich mitbestellt
    const fw = FW(), plain = fw && !look.__sl2 && !look.__rep, key = plain ? nk[0].key + '|' + nk[1] + nk[2] + nk[3] : null, hk = key && HK.get(key);
    if (K === 4 && !plain && !FO) return null;   /* 34-FEIN: Figuren mit Requisite rechnet das Hauptprogramm – im Spiel bleibt da die Feinheit 2 */
    if (K === 4) SP4.add(sp); if (hk) { sp[NHK] = hk; hk.sp = sp; hk.last = frameNo; return hk; } sp[NHK] = 0;
    if (plain) { if (hk === undefined) { HK.set(key, 0); FQ.push({ sp, pri, key, look, anim: nk[1], dir: nk[2], frame: nk[3] }); } else WSP.push(sp);
      if (!FO) { if (nk[1] === 'walk' || !coarse() || PREF()) for (let f = 1; f < 4; f++) { const fr = (nk[3] + f) & 3, k2 = nk[0].key + '|walk' + nk[2] + fr; if (!HK.has(k2)) { HK.set(k2, 0); FQ.push({ sp: null, pri: pri + 4e6 * f, key: k2, look, anim: 'walk', dir: nk[2], frame: fr }); } }   // 31-HDFIG: Schrittbilder immer vorbestellen (Figuren-Thread), nicht nur am PC auf hoher Stufe
      for (const an of ['idle', 'talk', 'walk']) if (an !== nk[1] || (an === 'walk' && nk[3])) preq(nk[0].key + '|' + an + nk[2] + 0, look, an, nk[2], 0, pri + 5e6); }   // 31-HDFIG: stehen/reden/losgehen auch gleich – ein Wechsel zeigt dann sofort die feine Figur
    }
    else FQ.push({ sp, pri });
    if (fw && !FO) try { pre(look, nk, pri); } catch (er) { /* 31-HDFIG: Vorbestellen ist nur ein Plus */ } }
  return null;
}
// 31-HDFIG: vorbestellen, damit beim Wechsel nichts grob aufblitzt: die anderen Bewegungsbilder einer Freizeit-Requisite (Angel wippt, Rad dreht …)
// und die Figur ohne Requisite (Ende einer Szene/Freizeit: sofort fein weiter). Alles im Figuren-Thread, niedrige Wichtigkeit.
function preq(key, look, anim, dir, frame, pri) { if (HK.has(key)) return; HK.set(key, 0); FQ.push({ sp: null, pri, key, look, anim, dir, frame }); }
function pre(look, nk, pri) {
  const ak = look.__akt, dir = nk[2];
  if (ak && window.AKTART) { const n = AKTART.phases(ak.prop); for (let p2 = 0; p2 < n; p2++) { if (p2 === (ak.ph | 0)) continue; const k0 = nk[0].key, tag = '|A' + ak.prop + (ak.ph | 0) + '|'; if (k0.indexOf(tag) < 0) break;
    const l2 = Object.assign({}, look); Object.defineProperty(l2, '__akt', { value: Object.assign({}, ak, { ph: p2 }), enumerable: false }); preq(k0.replace(tag, '|A' + ak.prop + p2 + '|') + '|' + nk[1] + dir + nk[3], l2, nk[1], dir, nk[3], pri + 2e6 * (p2 + 1)); } }
  if (ak || look.__sl2) { const lp = Object.assign({}, look), bf = PEOPLEART.make(lp), bk = bf && bf.key; if (!bk) return;   // nur die sichtbaren Merkmale – ohne Requisite
    preq(bk + '|idle' + dir + '0', lp, 'idle', dir, 0, pri + 6e6); for (let f = 0; f < 4; f++) preq(bk + '|walk' + dir + f, lp, 'walk', dir, f, pri + 7e6 + f); }
}
// 31-HDFIG: solange das neue feine Bild einer Person noch entsteht, ihr letztes feines Bild weiterzeigen (kurz), statt grob aufzublitzen
const LASTH = new WeakMap(); let URG = 0;
function urgent(sp) { URG = 1; for (const q of FQ) if (q.sp === sp) { q.pri = -1; break; } }
// ZOOMSCHARF: Figuren-Thread (js/hdworker.js?figw=1) – das Spielbild rechnet keine feinen Figuren mehr selbst (je ~4–6 ms); bis zur Antwort grobe Figur.
let HK = new Map(), WSP = [], NHK = '_nh'; let FWK = null, FWN = 0, FWI = 0; const FWCB = new Map();
const FWSRC = (document.currentScript && document.currentScript.src) || 'js/nahdetail.js';
function FW() { if (FWK === false) return null; if (FWK) return FWK; if (!window.Worker || /[?&]figw=0/.test(location.search)) { FWK = false; return null; }
  try { const src = FWSRC.replace(/nahdetail\.js/, 'hdworker.js'); FWK = new Worker(src + (src.indexOf('?') < 0 ? '?' : '&') + 'figw=1' + (window.PEOPLEART && PEOPLEART.figPx ? '&figur=' + PEOPLEART.figPx : '') /* 47-MASS: gleiches Figuren-Maß im Thread */);
    FWK.onmessage = ev => { const m = ev.data, q = FWCB.get(m.id); FWCB.delete(m.id); FWN--; if (q && q.sv === SV) mit(q.K, () => figDone(q, m.S)); };
    FWK.onerror = er => { console.warn('NAH Figuren-Thread aus', er && er.message); FWK = false; const qs = [...FWCB.values()]; FWCB.clear(); FWN = 0; for (const q of qs) mit(q.K, () => figDone(q, null)); }; } catch (e) { FWK = false; }
  return FWK || null; }
const PREF = () => !coarse() && /^(high|ultra)$/.test((window.GQ && GQ.lvl) || 'high');   // Schritt-Bilder vorbestellen nur am PC auf hoher Stufe
function figDone(q, S) {
  if (!S) { HK.delete(q.key); if (q.sp && q.sp[NHK] === 0) q.sp[NHK] = FWK === false ? undefined : null; if (FWK === false) { for (const sp of WSP) if (sp[NHK] === 0) sp[NHK] = undefined; WSP.length = 0; } return; }
  const h = { w: S.w, h: S.h, ax: S.ax, ay: S.ay, rgb: S.rgb, sh: S.sh, emi: S.emi || null, last: frameNo, key: q.key, sp: q.sp || null, K, sv: SV }; HK.set(q.key, h); FIGS.push(h); ST.figs++;
  if (q.sp) { q.sp[NHK] = h; if (K === 4) SP4.add(q.sp); }
  for (let i = WSP.length - 1; i >= 0; i--) { const sp = WSP[i], nk = sp._nk; if (nk && nk[0].key + '|' + nk[1] + nk[2] + nk[3] === q.key) { sp[NHK] = h; WSP.splice(i, 1); } }
  if (WSP.length > 200) for (const sp of WSP.splice(0, 100)) if (sp[NHK] === 0) sp[NHK] = undefined;
  if (FIGS.length > FIGCAP && !FO) evict();
}
const FIGCAP = PCM ? 3000 : 900;   /* 34-HD: PC zeigt beim Herauszoomen viel mehr Leute (je Bild ~9 KB) */
// 36-GRAFIK: Feine Figuren tragen das Sonnenlicht schon in sich. Steht die Sonne anders (lange Schatten im Foto), gelten die alten Bilder nicht mehr – auch die noch bestellten.
let SV = 0, SVK = SUN[0] + ',' + SUN[1] + ',' + SUN[2];
function sonneNeu() { const k = SUN[0] + ',' + SUN[1] + ',' + SUN[2]; if (k === SVK) return; SVK = k; SV++;
  for (const q of FWCB.values()) { const n = q.K === 4 ? '_nh4' : '_nh'; if (q.sp && q.sp[n] === 0) q.sp[n] = undefined; }
  const weg = () => { for (const q of FQ) if (q.sp && q.sp[NHK] === 0) q.sp[NHK] = undefined; for (const sp of WSP) if (sp[NHK] === 0) sp[NHK] = undefined; FQ.length = 0; WSP.length = 0; HK.clear(); FIGS.length = 0; };
  weg(); if (BU[2] && BU[4]) mit(K === 4 ? 2 : 4, weg); }
function evict() { FIGS.sort((a, b) => a.last - b.last); for (const o of FIGS.splice(0, 300)) { if (o.sp) o.sp[NHK] = undefined; if (o.key) HK.delete(o.key); } }
function buildFig(q0) {   // ZOOMSCHARF: q0 = bestimmter Eintrag (schon aus FQ genommen)
  if (!q0 && !FQ.length) return false; let bi = 0; if (!q0) for (let i = 1; i < FQ.length; i++) if (FQ[i].pri < FQ[bi].pri) bi = i; const q = q0 || FQ.splice(bi, 1)[0], sp = q.sp;
  if (q.key) { const w = FW(); if (w) { const id = ++FWI; q.K = K; q.sv = SV; FWCB.set(id, q); FWN++; try { w.postMessage({ id, sun: SUN, fig: { look: q.look, anim: q.anim, dir: q.dir, frame: q.frame, K: K * FS, akt: (q.look && q.look.__akt) || null /* 31-HDFIG */ } }); return true; } catch (er) { FWCB.delete(id); FWN--; } }   // ZOOMSCHARF: an den Figuren-Thread
    HK.delete(q.key); if (!sp) return true; }
  const nk = sp._nk;
  try { const h = compactFig(PEOPLEART.hires(nk[0].look, nk[1], nk[2], nk[3], K * FS)); h.sp = sp; h.K = K; h.sv = SV; sp[NHK] = h; FIGS.push(h); ST.figs++; } catch (er) { sp[NHK] = null; }
  if (FIGS.length > FIGCAP && !FO) evict();   // ZOOMSCHARF: gemeinsame Aufräum-Regel
  return true;
}

// ---------- ein Bild zusammensetzen ----------
function pools(VW, VH, fw) {
  const n = VW * VH; if (MASK.length < n) { MASK = new Uint8Array(Math.ceil(n * 1.3)); FV = new Float32Array(Math.ceil(n * 1.3) * 5); }
  if (FROW.length < fw * 4 + 8) FROW = new Float32Array(fw * 4 + 8); if (VXT.length < VW) VXT = new Float32Array(VW + 64);
  const OW = VW * K, OH = VH * K, no = OW * OH;
  if (no > capO) { capO = Math.ceil(no * 1.3); bufO = new ArrayBuffer(capO * 4); }
  if (OW !== outW || OH !== outH) { outW = OW; outH = OH; cv.width = OW; cv.height = OH; out = new Uint32Array(bufO, 0, no); img = new ImageData(new Uint8ClampedArray(bufO, 0, no * 4), OW, OH); }
}
// 31-PERF: Zwischenspeicher der feinen Welt (Bildschirm-Raster): BASE = fertige Punkte, LC/LA = beleuchtete Farbe je feinem Punkt (vor Abgleich/Nebel/Tonwert) + deckend?,
// SC = Vergleichswert S je normalem Punkt, LV = 0 ungültig / 1 gültig / 2 leer, QR/QG/QB/QM = normales Bild und Masken bei der letzten Fertigstellung, NG/BG = Nebel-/Leucht-Gitter dazu (34-HD TEMPO: ungeänderte Punkte kosten nur noch 4 Vergleiche)
let BASE = new Uint32Array(0), LC = new Float32Array(0), LA = new Uint8Array(0), SC = new Float32Array(0), LV = new Uint8Array(0), QR = new Float32Array(0), QG = QR, QB = QR, QM = new Uint8Array(0), QS = new Uint32Array(0), QV = new Uint8Array(0), QZ = new Uint8Array(0), NG = new Float32Array(0), BG = new Uint8Array(0), BD = new Uint8Array(0), cW = -1, cH = -1, cCX = 0, cCY = 0, cLK = '', cFK = '', cOk = false, cSV = -1;
const NW = {};
function cacheBufs(VW, VH) {
  if (VW === cW && VH === cH) return; cW = VW; cH = VH; cOk = false; const n = VW * VH, no = n * K * K;
  if (BASE.length < no) { const m = Math.ceil(no * 1.3); BASE = new Uint32Array(m); LC = new Float32Array(m * 3); LA = new Uint8Array(m); }
  if (LV.length < n) { const m = Math.ceil(n * 1.3); LV = new Uint8Array(m); SC = new Float32Array(m * 3); if (!FO) { QR = new Float32Array(m); QG = new Float32Array(m); QB = new Float32Array(m); QM = new Uint8Array(m); QS = new Uint32Array(m); QV = new Uint8Array(m); QZ = new Uint8Array(m); } }
}
function shiftBuf(a, w, h, ch, dx, dy) {   // neu[y][x] = alt[y + dy][x + dx]
  const rw = w * ch, sh = dx * ch, row = (y) => { const d = y * rw, s = (y + dy) * rw; if (sh >= 0) a.copyWithin(d, s + sh, s + rw); else a.copyWithin(d - sh, s, s + rw + sh); };
  if (dy >= 0) for (let y = 0; y < h - dy; y++) row(y); else for (let y = h - 1; y >= -dy; y--) row(y);
}
function shiftAll(VW, VH, dx, dy) {
  const OW = VW * K, OH = VH * K; shiftBuf(LC, OW, OH, 3, dx * K, dy * K); shiftBuf(LA, OW, OH, 1, dx * K, dy * K); shiftBuf(SC, VW, VH, 3, dx, dy); shiftBuf(LV, VW, VH, 1, dx, dy);
  /* 58-TEMPO: beim Schieben auch die FERTIGEN Punkte mitnehmen (vorher wurde das ganze feine Bild bei jedem Schritt neu gerechnet); neu ist nur der Rand und was sich bewegt */
  shiftBuf(BASE, OW, OH, 1, dx * K, dy * K); shiftBuf(QR, VW, VH, 1, dx, dy); shiftBuf(QG, VW, VH, 1, dx, dy); shiftBuf(QB, VW, VH, 1, dx, dy); shiftBuf(QM, VW, VH, 1, dx, dy); shiftBuf(QS, VW, VH, 1, dx, dy); shiftBuf(QV, VW, VH, 1, dx, dy); shiftBuf(QZ, VW, VH, 1, dx, dy); shiftBuf(FV, VW, VH, 5, dx, dy);
  if (dx > 0) for (let y = 0; y < VH; y++) LV.fill(0, y * VW + VW - dx, y * VW + VW); else if (dx < 0) for (let y = 0; y < VH; y++) LV.fill(0, y * VW, y * VW - dx);
  if (dy > 0) LV.fill(0, (VH - dy) * VW, VH * VW); else if (dy < 0) LV.fill(0, 0, -dy * VW);
}
// 34-HD TEMPO: welche Nebel-/Leucht-Felder (4×4 Punkte) haben sich seit der letzten Fertigstellung merklich geändert? (Schwelle unter einer Farbstufe; verglichen wird mit dem zuletzt GEZEICHNETEN Wert, nichts läuft davon)
// 34-FEIN: bei K = 4 laufen Sonnenschatten, Himmelslicht und Lampenlicht zwischen benachbarten normalen Punkten derselben Fläche fein über (sonst stehen Schattenkanten als große Klötze im feinen Bild).
const NB4 = new Float32Array(9 * 7);
/* 46-HD: An Umrissen gehören feiner Punkt und normaler Punkt zu verschiedenen Dingen (feiner Boden im Punkt einer Baumkrone oder umgekehrt). Dann kommen Licht, Schatten und
   Rest vom nächsten Nachbarn der passenden Art (want: 1 Boden, 2 Körper) – sonst steht um jedes feine Ding eine Treppe aus groben Kästchen im falschen Licht.
   DN = Licht r, g, b (flach) · Schatten-Faktor · Himmels-Faktor · Lampe r, g, b · Rest r, g, b. Dieselbe Regel steht im Shader (nahgl.js, Durchgang B). */
const DN = new Float32Array(13); let dnM = -1;   /* 57-SCHATTEN: 11 = Himmel, 12 = volle Sonne des Nachbarn */
// 57-SCHATTEN: liegt der feine Punkt (a, b) des normalen Punkts i im gezeichneten Bodenschatten (js/schatten57.js)? eben57 = Punkt ist ebener Boden, auch Hof/Vorplatz eines Modells
const bit57 = (v, K, a, b) => (v >> (K === 4 ? (b << 2) | a : (((b << 1) | 1) << 2) | (a << 1) | 1)) & 1;
const eben57 = (i, wy) => P.KIND[i] !== 2 || (P.NRM[i * 3 + 2] > 114 && P.DEP[i] - (P.DEP[i] + wy - P.OY) / 1.5 < 1.3);
/* ---------- 74-REST: feine Kanten innerhalb eines normalen Punkts ----------
   Ein normaler Punkt wird in K×K feine geteilt. Was nur je normalem Punkt bekannt ist (Schnee, Sonnenschatten auf Körpern), steht sonst als Treppe im feinen Bild. Hier wird es aus den
   3×3 Nachbarn mit einer weichen Glocke (B-Spline) gemittelt und dann je feinem Punkt geschnitten. Gerechnet wird nur an Kanten und nur, wenn die Kachel neu beleuchtet wird (LC) – nicht je Bild.
   Dieselben Regeln stehen im Shader (nahgl.js). */
const KERN = {}; function kern(K) { let T = KERN[K]; if (T) return T; T = KERN[K] = new Float32Array(K * K * 9); const w = u => [0.5 * (0.5 - u) ** 2, 0.75 - u * u, 0.5 * (0.5 + u) ** 2]; for (let s = 0; s < K * K; s++) { const a = w(((s % K) + 0.5) / K - 0.5), b = w((Math.floor(s / K) + 0.5) / K - 0.5); for (let q = 0; q < 9; q++) T[s * 9 + q] = a[q % 3] * b[(q / 3) | 0]; } return T; }
/* Sonnenkante auf einem Körper: 9 Bits (Nachbar in der Sonne?), -1 = keine Kante hier. Nachbarn einer anderen Fläche zählen wie der Punkt selbst */
function sonnenBits(i, W) { const S = P.SUNB, KI = P.KIND, a = S[i] > 8; if ((S[i - 1] > 8) === a && (S[i + 1] > 8) === a && (S[i - W] > 8) === a && (S[i + W] > 8) === a) return -1;
  const D = P.DEP, N = P.NRM, j = i * 3, d0 = D[i], n0 = N[j], n1 = N[j + 1], n2 = N[j + 2]; let b = 0;
  for (let q = 0; q < 9; q++) { const m = i + (q % 3) - 1 + (((q / 3) | 0) - 1) * W, k = m * 3; if (KI[m] === 2 && Math.abs(D[m] - d0) < 3.2 && Math.abs(N[k] - n0) + Math.abs(N[k + 1] - n1) + Math.abs(N[k + 2] - n2) <= 40 ? S[m] > 8 : a) b |= 1 << q; }
  return b === 0 || b === 511 ? -1 : b; }
const sonneFein = (b, T, s) => { let v = 0; for (let q = 0, o = s * 9; q < 9; q++) if (b >> q & 1) v += T[o + q]; return v > 0.5 ? 1 : 0; };
/* Schnee eines normalen Punkts: Deckung SQ, Helligkeit SV (wie render.js) */
let SQ1 = 0, SV1 = 0; const schneeP = (m, sl) => { const th = P.SNW[m]; SV1 = th > 211 ? 0.42 : NEU ? 0.965 : 0.93 + (th & 7) * 0.011; if (!th || th >= sl) { SQ1 = 0; return; } SQ1 = Math.min(1, (sl - th) * 0.035) * (th > 211 ? 0.5 : 1); };
/* Schnee rund um den Punkt i für die Art want (1 Boden, 2 Körper) sammeln; Umriss- und Fensterpunkte (Schwelle 0) zählen bei Körpern nur wenig, damit die Decke bis an die feine Kante reicht */
const SNG = [0, 1].map(() => ({ q: new Float32Array(9), c: new Float32Array(9), v: new Float32Array(9), m: 0, u: false, da: -1 }));
function schneeSammeln(i, W, want, sl) { const G = SNG[want - 1]; if (G.da === i) return G; G.da = i; let mx = 0, u = true; for (let q = 0; q < 9; q++) { const m = i + (q % 3) - 1 + (((q / 3) | 0) - 1) * W; if (P.KIND[m] !== want) { G.c[q] = G.q[q] = G.v[q] = 0; u = false; continue; } schneeP(m, sl); G.q[q] = SQ1; G.v[q] = SV1; G.c[q] = P.SNW[m] || want === 1 ? 1 : 0.3; if (SQ1 > mx) mx = SQ1; if (G.c[q] !== 1 || SQ1 !== G.q[0]) u = false; } G.m = mx; G.u = u; return G; }
const klem = v => v < 0 ? 0 : v > 1 ? 1 : v, SNF = [0, 0, 0, 0];
/* Deckung und Farbe für einen feinen Punkt: pv = Farbwert mit Art (253 = Baum/Busch), sv = Neigung, f0…f2 = Farbe, lc = Helligkeit des normalen Punkts */
function schneeFein(i, W, want, sl, T, s, pv, sv, f0, f1, f2, lc) { const G = schneeSammeln(i, W, want, sl), A = SNA0; SNF[3] = 0; if (!G.m) return; let S = 0, C = 0, V = 0; for (let q = 0, o = s * 9; q < 9; q++) { const w = T[o + q]; C += w * G.c[q]; S += w * G.q[q]; V += w * G.q[q] * G.v[q]; } if (S <= 0) return; V /= S; S /= C;
  if (want === 2) { const r = S / G.m, t = (f0 * 0.3 + f1 * 0.55 + f2 * 0.15) / (lc + 0.004), up = klem(((sv >> 8) * (1 / 255) - 0.55) * 22 - 3.4);
    if (pv < 0xfe000000 || (f1 > f0 * 1.6 && f1 > f2 * 2.6)) { S = G.m * klem((r * 0.9 + (t - 1) * 1.1 - 0.62) * 3.5 + 0.5) * Math.min(1, up + 0.25); V *= 0.82 + 0.18 * klem((t - 0.7) * 1.3); }   /* Laub und Nadeln: helle Büschel tragen Schnee, dunkle schauen durch */
    else { S = (G.u ? S : G.m * klem((r - 0.5) * 2.2 + 0.5)) * up; V *= 0.925 + 0.075 * klem(t); } }
  else { if (!G.u) S = G.m * klem((S / G.m - 0.5) * 1.5 + 0.5); const th = P.SNW[i]; if (th && th < 211) V *= 1.01 - th * 0.00028; }   /* Boden: ganz leichte, breite Wellen */
  SNF[0] = A[0] * V; SNF[1] = A[1] * V; SNF[2] = A[2] * V * 1.03; SNF[3] = S; }
let SNA0 = [0, 0, 0];
/* feiner Punkt zeigt Wasser, der normale Punkt aber Baum, Steg oder Ufer: Farbe des nächsten Wasserpunkts (o = Bildpunkt) */
function wasser(i, o, x, W, VW, n, dx, dy) { const KI = P.KIND; let a = dx, b = 0; if (KI[i + dx] !== 3) { a = 0; b = dy; if (KI[i + dy * W] !== 3) { a = dx; if (KI[i + dy * W + dx] !== 3) { a = -dx; b = 0; if (KI[i - dx] !== 3) { a = 0; b = -dy; if (KI[i - dy * W] !== 3) return -1; } } } }
  const q = o + a + b * VW; return x + a < 0 || x + a >= VW || q < 0 || q >= n || MASK[q] ? -1 : q; }
function donor(i, W, want, dx, dy) { const KIND = P.KIND; let m = i + dx; if (KIND[m] !== want) { m = i + dy * W; if (KIND[m] !== want) { m = i + dy * W + dx; if (KIND[m] !== want) { m = i - dx; if (KIND[m] !== want) { m = i - dy * W; if (KIND[m] !== want) return false; } } } }
  if (m === dnM) return true; dnM = m; const Q = NW, j = m * 3, NRM = P.NRM, LD = P.LD, ALIN = P.ALIN, ALB = P.ALB, EMI = P.EMI, WS = P.WS, il = Q.il, sky = P.SKY[m] * (1 / 255), sd = P.SUNB[m], Lr = LD[j] * il, Lg = LD[j + 1] * il, Lb = LD[j + 2] * il;
  const lr = Q.ar * sky + Q.sr * sd + Lr, lg = Q.ag * sky + Q.sg * sd + Lg, lb = Q.ab * sky + Q.sb * sd + Lb, nl = NRM[j] * Q.S0 + NRM[j + 1] * Q.S1 + NRM[j + 2] * Q.S2;
  DN[0] = lr; DN[1] = lg; DN[2] = lb; DN[3] = nl > 0.04 ? Math.min(1, sd / (255 * nl)) : 0.6; DN[4] = sky / (0.55 + 0.45 * NRM[j + 2] * (1 / 127)); DN[5] = Lr; DN[6] = Lg; DN[7] = Lb; DN[11] = sky; DN[12] = Math.max(0, nl) * 255; DN[8] = DN[9] = DN[10] = 0;
  if (WS.v[m] >= (WS.ok || Q.ver) && !(Q.RO && Q.RO[m])) { const a = WS.r[m] * WSD4, b = WS.g[m] * WSD4, c = WS.b[m] * WSD4; let a0 = ALIN[ALB[j]], a1 = ALIN[ALB[j + 1]], a2 = ALIN[ALB[j + 2]]; if (Q.sl) { schneeP(m, Q.sl); if (SQ1) { const s = SNA0; a0 += (s[0] * SV1 - a0) * SQ1; a1 += (s[1] * SV1 - a1) * SQ1; a2 += (s[2] * SV1 * 1.03 - a2) * SQ1; } }   /* 74-REST: auch bei Schnee */
    DN[8] = a * a - (a0 * lr + EMI[j] * Q.ie); DN[9] = b * b - (a1 * lg + EMI[j + 1] * Q.ie); DN[10] = c * c - (a2 * lb + EMI[j + 2] * Q.ie); if (NEU) for (let q = 8; q < 11; q++) if (DN[q] < 0) DN[q] = 0; }
  return true; }
/* Deckung des Randnebels je feinem Punkt (zwischen den normalen Punkten interpoliert) */
function randFein(i, W, r0, u, w) { const R = NW.RO, a = u < 0 ? -1 : 1, b = w < 0 ? -W : W, g = m => { const v = R[m]; return v ? (v > 254 ? 1 : v * (1 / 254)) : r0 > 0.3 ? r0 : 0; }; u = Math.abs(u); w = Math.abs(w); return r0 * (1 - u) * (1 - w) + g(i + a) * u * (1 - w) + g(i + b) * (1 - u) * w + g(i + a + b) * u * w; }
let Q0RT = new Float32Array(3);   /* 74-REST: Ton des Randnebels */
function fein4(c, i, x, wx, wy, ly, lx, f0, OW, W, shv, A0, Lr, Lg, Lb, sky, sd, lc, rq, adr, adg, adb, sl, o, n) {
  const TK = kern(4), TPR = Q0RT, Q = NW, KIND = P.KIND, DEP = P.DEP, NRM = P.NRM, SKY = P.SKY, SUNB = P.SUNB, LD = P.LD, ALIN = P.ALIN, CD = 256, cr = c.rgb, cs = c.sh, ce = c.emi, il = Q.il, ar = Q.ar, ag = Q.ag, ab = Q.ab, sr = Q.sr, sg = Q.sg, sb = Q.sb, su0 = Q.su0, su1 = Q.su1, su2 = Q.su2, ie = Q.ie, S0 = Q.S0, S1 = Q.S1, S2 = Q.S2, N = NB4, j = i * 3, k0 = KIND[i], d0 = DEP[i], n0 = NRM[j], n1 = NRM[j + 1], n2 = NRM[j + 2]; let gleich = true;
  // zuerst billig: haben alle 8 Nachbarn (fast) dieselben Rohwerte? Dann ist nichts zu glätten (der Regelfall)
  const inn = wx > 0 && wy > 0 && wx < W - 1 && wy < P.H - 1, u0 = SUNB[i], y0 = SKY[i], l00 = LD[j]; if (inn) for (let q = 0; q < 8; q++) { const m = i + (q < 3 ? q - 1 - W : q === 3 ? -1 : q === 4 ? 1 : q - 6 + W), e = SUNB[m] - u0, h = SKY[m] - y0; if (e > 5 || e < -5 || h > 6 || h < -6 || Math.abs(LD[m * 3] - l00) * il > 0.006) { gleich = false; break; } }
  if (!gleich) { gleich = true; for (let q = 0, b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++, q += 7) { const m = i + b * W + a, m3 = m * 3;
    if ((a || b) && (KIND[m] !== k0 || Math.abs(DEP[m] - d0) > 3.2 || Math.abs(NRM[m3] - n0) + Math.abs(NRM[m3 + 1] - n1) + Math.abs(NRM[m3 + 2] - n2) > 40)) { N[q] = shv; N[q + 1] = A0; N[q + 2] = Lr; N[q + 3] = Lg; N[q + 4] = Lb; N[q + 5] = sky; N[q + 6] = sd; continue; }
    if (a || b) gleich = false; const nl = NRM[m3] * S0 + NRM[m3 + 1] * S1 + NRM[m3 + 2] * S2, sk = SKY[m] * (1 / 255), su = SUNB[m]; N[q] = nl > 0.04 ? Math.min(1, su / (255 * nl)) : 0.6; N[q + 1] = sk / (0.55 + 0.45 * NRM[m3 + 2] * (1 / 127)); N[q + 2] = LD[m3] * il; N[q + 3] = LD[m3 + 1] * il; N[q + 4] = LD[m3 + 2] * il; N[q + 5] = sk; N[q + 6] = su; } }
  dnM = -1; const sf = P.SF ? P.SF[i] : 0, eb = P.SF ? eben57(i, wy) : false, svoll = Math.max(0, n0 * S0 + n1 * S1 + n2 * S2) * 255, rz = rq ? 0 : 1;
  for (let s = 0; s < 16; s++) { const sx2 = s & 3, sy2 = s >> 2, ci = (ly + sy2) * CD + lx + sx2, pv = cr[ci], fi = f0 + sy2 * OW + sx2; if (pv < 0x1000000) { LA[fi] = 0; if (k0 !== 3) { const w = wasser(i, o, x, W, Q.VW, n, sx2 < 2 ? -1 : 1, sy2 < 2 ? -1 : 1); if (w >= 0) { const f3 = fi * 3; LA[fi] = 1; LC[f3] = P.fR[w]; LC[f3 + 1] = P.fG[w]; LC[f3 + 2] = P.fB[w]; } } continue; }
    let sm4 = 0; if (sl) { schneeFein(i, W, pv < 0xff000000 ? 2 : 1, sl, TK, s, pv, cs[ci], ALIN[pv & 255], ALIN[(pv >> 8) & 255], ALIN[(pv >> 16) & 255], lc); sm4 = SNF[3]; }
    { const want = pv < 0xff000000 ? 2 : 1; if (k0 !== want && donor(i, W, want, sx2 < 2 ? -1 : 1, sy2 < 2 ? -1 : 1)) { let f = ALIN[pv & 255], f1 = ALIN[(pv >> 8) & 255], f2 = ALIN[(pv >> 16) & 255]; const D = DN; let r, g2, b; if (sm4) { f += (SNF[0] - f) * sm4; f1 += (SNF[1] - f1) * sm4; f2 += (SNF[2] - f2) * sm4; }   /* 46-HD */
        if (want === 2) { const sv = cs[ci], sn = (sv & 255) * (1 / 255) * D[3], sk = (sv >> 8) * (1 / 255) * D[4]; r = f * (ar * sk + su0 * sn + D[5]) + D[8] * rz; g2 = f1 * (ag * sk + su1 * sn + D[6]) + D[9] * rz; b = f2 * (ab * sk + su2 * sn + D[7]) + D[10] * rz; }
        else if (P.SF) { const sB = bit57(sf, 4, sx2, sy2) ? 0 : D[12]; r = f * (ar * D[11] + sr * sB + D[5]) + D[8] * rz; g2 = f1 * (ag * D[11] + sg * sB + D[6]) + D[9] * rz; b = f2 * (ab * D[11] + sb * sB + D[7]) + D[10] * rz; }   /* 57-SCHATTEN */
        else { r = f * D[0] + D[8] * rz; g2 = f1 * D[1] + D[9] * rz; b = f2 * D[2] + D[10] * rz; }
        if (ce) { const ev = ce[ci]; if (ev) { r += (ev & 255) * ie; g2 += ((ev >> 8) & 255) * ie; b += ((ev >> 16) & 255) * ie; } }
        if (rq) { const rf = randFein(i, W, rq, (sx2 - 1.5) * 0.25, (sy2 - 1.5) * 0.25); r += (TPR[0] - r) * rf; g2 += (TPR[1] - g2) * rf; b += (TPR[2] - b) * rf; } LA[fi] = 1; const f3 = fi * 3; LC[f3] = r; LC[f3 + 1] = g2; LC[f3 + 2] = b; continue; } }
    let v = shv, a0 = A0, l0 = Lr, l1 = Lg, l2 = Lb, sy = sky, su = sd;
    if (!gleich) { let vh = 0; let u = (sx2 - 1.5) * 0.25, w = (sy2 - 1.5) * 0.25; const qa = u < 0 ? 21 : 35, qb = w < 0 ? 7 : 49, qc = qb + (u < 0 ? -7 : 7); u = Math.abs(u); w = Math.abs(w); const e0 = (1 - u) * (1 - w), e1 = u * (1 - w), e2 = (1 - u) * w, e3 = u * w, M = 28;
      if (pv < 0xff000000) { v = N[M] * e0 + N[qa] * e1 + N[qb] * e2 + N[qc] * e3; a0 = N[M + 1] * e0 + N[qa + 1] * e1 + N[qb + 1] * e2 + N[qc + 1] * e3; if (NEU) { v = 0; for (let q = 0, t = s * 9; q < 9; q++) v += TK[t + q] * N[q * 7]; v = v > 0.5 ? 1 : 0; } /* 57-RUHE: klare Schattenkante, 74-REST: über 3×3 geglättet */ } else { vh = N[M] * e0 + N[qa] * e1 + N[qb] * e2 + N[qc] * e3; sy = N[M + 5] * e0 + N[qa + 5] * e1 + N[qb + 5] * e2 + N[qc + 5] * e3; su = !NEU ? N[M + 6] * e0 + N[qa + 6] * e1 + N[qb + 6] * e2 + N[qc + 6] * e3 : vh > 0.5 ? Math.max(0, n0 * S0 + n1 * S1 + n2 * S2) * 255 : 0; }
      l0 = N[M + 2] * e0 + N[qa + 2] * e1 + N[qb + 2] * e2 + N[qc + 2] * e3; l1 = N[M + 3] * e0 + N[qa + 3] * e1 + N[qb + 3] * e2 + N[qc + 3] * e3; l2 = N[M + 4] * e0 + N[qa + 4] * e1 + N[qb + 4] * e2 + N[qc + 4] * e3; }
    if (eb) { if (bit57(sf, 4, sx2, sy2)) v = su = 0; else { v = 1; su = svoll; } }   /* 57-SCHATTEN */
    if (sm4 > 0.5 && k0 === 1 && pv >= 0xff000000) su = su > 8 ? SUN[2] * 255 : 0;   /* 74-REST */
    let f = ALIN[pv & 255], f1 = ALIN[(pv >> 8) & 255], f2 = ALIN[(pv >> 16) & 255], r, g2, b; if (sm4) { f += (SNF[0] - f) * sm4; f1 += (SNF[1] - f1) * sm4; f2 += (SNF[2] - f2) * sm4; }
    if (pv < 0xff000000) { const sv = cs[ci], sn = (sv & 255) * (1 / 255) * v, sk = (sv >> 8) * (1 / 255) * a0; r = f * (ar * sk + su0 * sn + l0) * KRA[0] + adr; g2 = f1 * (ag * sk + su1 * sn + l1) * KRA[1] + adg; b = f2 * (ab * sk + su2 * sn + l2) * KRA[2] + adb; }
    else { r = f * (ar * sy + sr * su + l0) * KRA[0] + adr; g2 = f1 * (ag * sy + sg * su + l1) * KRA[1] + adg; b = f2 * (ab * sy + sb * su + l2) * KRA[2] + adb; }
    if (ce) { const ev = ce[ci]; if (ev) { r += (ev & 255) * ie; g2 += ((ev >> 8) & 255) * ie; b += ((ev >> 16) & 255) * ie; } }
    if (rq) { const rf = randFein(i, W, rq, (sx2 - 1.5) * 0.25, (sy2 - 1.5) * 0.25); r += (TPR[0] - r) * rf; g2 += (TPR[1] - g2) * rf; b += (TPR[2] - b) * rf; } LA[fi] = 1; const f3 = fi * 3; LC[f3] = r; LC[f3 + 1] = g2; LC[f3 + 2] = b; }
}
// 57-RUHE: liegt der feine Punkt (u, v = Lage im normalen Punkt, 0…1) in der Sonne? Zwischen den 4 nächsten Boden-Punkten interpoliert, dann hart geschnitten (dieselbe Regel in nahgl.js)
function schattenFein(i, W, u, v) { const S = P.SUNB, KI = P.KIND, a = u < 0.5 ? -1 : 1, b = v < 0.5 ? -W : W, s0 = S[i] > 8 ? 1 : 0, g = m => KI[m] === 1 ? (S[m] > 8 ? 1 : 0) : s0; u = Math.abs(u - 0.5); v = Math.abs(v - 0.5); return s0 * (1 - u) * (1 - v) + g(i + a) * u * (1 - v) + g(i + b) * (1 - u) * v + g(i + a + b) * u * v > 0.5 - (s0 ? 0 : 1e-6); }
const KRA = [1, 1, 1];
let CDK = new Uint8Array(0);
function gitterSchieb(fw, fh, dx, dy) {   /* 58-TEMPO: Nebel-/Leucht-Gitter liegt fest in der Welt: mit der Kamera weiterrücken, neue Randfelder als geändert merken */
  if (Math.abs(dx) >= fw || Math.abs(dy) >= fh) { BG.fill(255); NG.fill(-1); return; } shiftBuf(NG, fw, fh, 4, dx, dy); shiftBuf(BG, fw, fh, 4, dx, dy); const weg = (x0, y0, x1, y1) => { for (let y = y0; y < y1; y++) { NG.fill(-1, (y * fw + x0) * 4, (y * fw + x1) * 4); BG.fill(255, (y * fw + x0) * 4, (y * fw + x1) * 4); } };
  if (dx > 0) weg(fw - dx, 0, fw, fh); else if (dx < 0) weg(0, 0, -dx, fh); if (dy > 0) weg(0, fh - dy, fw, fh); else if (dy < 0) weg(0, 0, fw, -dy); }
/* 58-TEMPO: Die Randabdunkelung hängt am Bildschirm, nicht an der Welt. Sie liegt darum nicht mehr in jedem Punkt, sondern als eine Lage über dem feinen Bild (nur wo es deckt). */
const RD = { cv: null, key: '' }; function rand(vk, ex) { const TM = P.TM, q = 0.28 * ex * 1024, key = outW + ',' + outH + ',' + vk.toFixed(2) + ',' + ex.toFixed(1); if (RD.key === key) return RD.cv; RD.key = key; const c = RD.cv || (RD.cv = document.createElement('canvas')), n = 48, im = new ImageData(n, n), s = document.createElement('canvas'); s.width = s.height = n; if (c.width !== outW) c.width = outW; if (c.height !== outH) c.height = outH;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = (x + 0.5) / n - 0.5, b = (y + 0.5) / n - 0.5; im.data[(y * n + x) * 4 + 3] = 255 * (1 - TM[(q * (1 - vk * (a * a + b * b))) | 0] / TM[q | 0]) + 0.5; } s.getContext('2d').putImageData(im, 0, 0); const x = c.getContext('2d'); x.clearRect(0, 0, outW, outH); x.imageSmoothingEnabled = true; x.drawImage(s, 0, 0, outW, outH); return c; }
let DX4 = 0, DY4 = 0;   /* Raster-Punkte (Dithering) fest in der Welt */
function gitter(voll, fogD, bd, fw, fh, leucht) {
  const n = fw * fh; if (NG.length < n * 4) { const m = Math.ceil(n * 1.3); NG = new Float32Array(m * 4); BG = new Uint8Array(m * 4); BD = new Uint8Array(m); CDK = new Uint8Array(m); voll = true; }
  if (voll) { NG.set(fogD.subarray(0, n * 4)); if (leucht) BG.set(bd.subarray(0, n * 4)); BD.fill(1, 0, n); return; }
  for (let k = 0, q = 0; k < n; k++, q += 4) { const f0 = NG[q], f1 = fogD[q]; let d = 0;
    if (f0 > 0.003 || f1 > 0.003) { const e = Math.abs(f1 - f0) + Math.max(f0, f1) * Math.max(Math.abs(fogD[q + 1] - NG[q + 1]), Math.abs(fogD[q + 2] - NG[q + 2]), Math.abs(fogD[q + 3] - NG[q + 3])); if (e > 0.0005 || (f0 > 0.003) !== (f1 > 0.003)) d = 1; }
    if (leucht && !d && (Math.abs(bd[q] - BG[q]) > 1 || Math.abs(bd[q + 1] - BG[q + 1]) > 1 || Math.abs(bd[q + 2] - BG[q + 2]) > 1)) d = 1;
    if (d) { NG[q] = f1; NG[q + 1] = fogD[q + 1]; NG[q + 2] = fogD[q + 2]; NG[q + 3] = fogD[q + 3]; if (leucht) { BG[q] = bd[q]; BG[q + 1] = bd[q + 1]; BG[q + 2] = bd[q + 2]; } } CDK[k] = d; }
  for (let j = 0; j < fh; j++) { const a = j * fw, b = j + 1 < fh ? a + fw : a; for (let i = 0; i < fw; i++) { const e = i + 1 < fw ? i + 1 : i; BD[a + i] = CDK[a + i] | CDK[a + e] | CDK[b + i] | CDK[b + e]; } }
}
/* 58-TEMPO: Vorprüfung in einer kleinen eigenen Funktion (läuft im Browser viel schneller als mitten in nahWorld): 1 = an diesem Punkt hat sich nichts geändert. Gleiche Regel wie in nahWorld;
   Punkte unter Bodennebel entscheidet weiter nahWorld selbst. */
let SKP = new Uint8Array(0);
function pruefen(VW, VH, W, cx, cy, offx, offy, fw, gz, fR, fG, fB, NOF, VM, RO, SWB) { const n = VW * VH; if (SKP.length < n) SKP = new Uint8Array(Math.ceil(n * 1.3)); const S = SKP, R0 = QR, G0 = QG, B0 = QB, M0 = QM, S0 = QS, Z0 = QZ, L = LV, MA = MASK, D = BD;
  for (let y = 0, o = 0; y < VH; y++) { const bdr = ((y + offy) >> 2) * fw, wr = (y + cy) * W + cx;
    for (let x = 0; x < VW; x++, o++) { if (fR[o] !== R0[o] || fG[o] !== G0[o] || fB[o] !== B0[o] || L[o] === 0 || S0[o] !== 0 || Z0[o] !== gz || D[bdr + ((x + offx) >> 2)] !== 0) { S[o] = 0; continue; }
      if (SWB !== null && SWB[o] !== 0) { S[o] = 0; continue; } let mk = MA[o] | (NOF[o] << 2); if (VM !== null) mk |= VM[o] << 3; if (RO !== null && RO[wr + x] === 255) mk |= 64; S[o] = (mk & 255) === M0[o] ? 1 : 0; } } }
function nahWorld(fullF) {
  const Q = NW, K = Q.K, KS = Q.KS, KK = K * K, K1 = K - 1, CD = Q.CD, ya = Q.ya, yb = Q.yb, yc = Q.yc, VM = Q.VM, VR = Q.VR, VG = Q.VG, VB = Q.VB,   /* 34-HD: Zeilen ya…yb; yc = erste Zeile der Zwischenspeicher (Foto rechnet in Bändern); VM = im Bild gemalte Schilder (render.js VOR) */
    VW = Q.VW, VH = Q.VH, W = Q.W, cx = Q.cx, cy = Q.cy, fw = Q.fw, fh = Q.fh, fogD = Q.fogD, offx = Q.offx, offy = Q.offy, vk = Q.vk, ex = Q.ex, bnight = Q.bnight, t = Q.t, bgain = Q.bgain, bd = Q.bd, sl = Q.sl;
  const ar = Q.ar, ag = Q.ag, ab = Q.ab, sr = Q.sr, sg = Q.sg, sb = Q.sb, il = Q.il, ie = Q.ie, su0 = Q.su0, su1 = Q.su1, su2 = Q.su2, S0 = Q.S0, S1 = Q.S1, S2 = Q.S2, ver = Q.ver;
  const GZS = P.gz && P.spg ? P.spg : null, GZO = GZS ? P.gz.o : null, gzn = GZS ? (((P.gz.p[0] + P.gz.p[1] + P.gz.p[2]) * 200) | 0) + 1 : 0;   /* 36-GRAFIK Glanz */
  const SWB = P.swb || null, SWZ = P.swz, SWT = SWB ? G36.swZT : null, MX = SWB ? G36.sw.mx : null, KI = 1 / K, SWRV = SWB ? G36.sw.rv : null; let swv = 0;   /* 36-GRAFIK */
  const fR = P.fR, fG = P.fG, fB = P.fB, NOF = P.NOF, KIND = P.KIND, ALB = P.ALB, EMI = P.EMI, SKY = P.SKY, SUNB = P.SUNB, LD = P.LD, ALIN = P.ALIN, TM = P.TM, BAY = P.BAY, WS = P.WS, WR = WS.r, WG = WS.g, WB = WS.b, WV = WS.v, okv = WS.ok || ver, NRM = P.NRM, SNW = P.SNW, SNA = P.SNA, RO = window.G36 && G36.teile && G36.teile.rand && G36.ro && G36.ro.length === W * P.H ? G36.ro : null;   /* 36-GRAFIK: 1 = Punkt vom Kartenrand verdeckt */
  const OW = VW * K, fw4 = fw * 4, vtw = vtW, B = Q.B, merk = !FO; let nL = 0, nF = 0; const SK = !FO && !fullF; SNG[0].da = SNG[1].da = -1; Q.RO = RO; if (sl) SNA0 = SNA; if (RO) Q0RT = G36.randTP; const TK = kern(K), nBild = VW * VH; if (SK) pruefen(VW, VH, W, cx, cy, offx, offy, fw, gzn & 255, fR, fG, fB, NOF, VM, RO, SWB);
  for (let y = ya; y < yb; y++) { if (SWRV) swv = (SWRV[y - 1] + SWRV[y] + SWRV[y + 1]) & 255;   /* 36-GRAFIK: Stand der Nebel-Zeilen (nur neu gerechnete Bänder werden fein nachgezogen) */
    const fy = (y + offy) / 4, fy0 = fy | 0, ty = fy - fy0, vy = y / VH - 0.5, r0 = fy0 * fw4, r1 = r0 + fw4, bdr = fy0 * fw; let zeile = false;   // Nebelzeile erst rechnen, wenn in der Zeile etwas neu ist
    const vbase = FO ? (1 - vy * vy * vk) * ex : ex, vkx = FO ? vk * ex : 0 /* 58-TEMPO: Rand siehe rand() */, wy = y + cy, crow = ((wy >> 6) - vtB) * vtw - vtA, ly = (wy & 63) * K, wrow = wy * W + cx, o0 = y * VW, oy = y * K, ocD = yc * VW, flD = yc * K * OW;
    let bfy = 0, by0 = 0, by1 = 0; if (bgain) { const v = (y + offy + (P.g36bl ? 0 : 2) /* 36-GRAFIK */) / 4 - 0.5; by0 = Math.max(0, Math.min(fh - 1, Math.floor(v))); by1 = Math.min(fh - 1, by0 + 1); bfy = Math.max(0, Math.min(1, v - by0)); }
    let c = null, neu = true;
    for (let x = 0; x < VW; x++) {
      const q = x + offx, o = o0 + x, wx = x + cx, oc = o - ocD; if (x === 0 || !(wx & 63)) { c = VT[crow + (wx >> 6)]; neu = fullF || !!(c && (c.dv || c.da)); }
      if (SK && !neu && SKP[o] === 1) continue;   /* 58-TEMPO */
      const mk = MASK[o] | (NOF[o] << 2) | (VM ? VM[o] << 3 : 0) | (RO && RO[wrow + x] === 255 ? 64 : 0);
      let sw = 0, swf = 1, swF = 0; if (SWB) { sw = SWB[o]; if (sw && MASK[o] === 1) { const zf = SWZ[o]; swF = zf ? (zf > 3 || !(sw & 255) ? 0 : ((sw & 0xffffff00) | Math.max(1, ((sw & 255) * SWT[zf]) | 0)) >>> 0) : 0; }   /* 45-NEBEL: swF = Nebel für die feine Figur selbst (nach Höhe: nur der Fuß), sw = für den Boden dahinter (voll) */ if (sw) { const fgM = MASK[o] === 1, zc = fgM ? 0 : SWZ[o];   /* 45-NEBEL: hinter fein gezeichneten Figuren liegt Boden – voller Nebel bis an die Figur heran */ if (zc) { swf = SWT[zc]; if (zc > 3) sw = 0; else if (sw & 255) sw = ((sw & 0xffffff00) | Math.max(1, ((sw & 255) * swf) | 0)) >>> 0; } else if (NOF[o] && !fgM) sw = 0; } }   /* 36-GRAFIK Bodennebel 2: wirksamer Wert dieses Punkts (Figuren nach Höhe) */
      if (!neu && LV[oc] !== 0 && BD[bdr + (q >> 2)] === 0 && fR[o] === QR[o] && fG[o] === QG[o] && fB[o] === QB[o] && mk === QM[o] && sw === QS[o] && (!sw || QV[o] === swv) && QZ[o] === (gzn & 255)) continue;   // nichts geändert → fertige Punkte bleiben
      if (merk) { QR[o] = fR[o]; QG[o] = fG[o]; QB[o] = fB[o]; QM[o] = mk; QS[o] = sw; QV[o] = swv; QZ[o] = gzn & 255; }
      const voll = (mk & 64) !== 0 && mk < 72;   /* 74-REST: ganz vom Randnebel verdeckt – der Nebel selbst, zwischen den normalen Punkten weich überblendet */
      if (mk & 64 && (!c || !c.an || !voll)) { const f0 = oy * OW + x * K; for (let s = 0; s < KK; s++) B[f0 + (s >> KS) * OW + (s & K1)] = 0; continue; }
      if (!zeile) { zeile = true; for (let k = 0; k < fw4; k++) FROW[k] = fogD[r0 + k] + (fogD[r1 + k] - fogD[r0 + k]) * ty; }
      const j0 = (q >> 2) << 2, j1 = j0 + 4, tx = (q & 3) * 0.25, f5 = o * 5;
      let fd = FROW[j0] + (FROW[j1] - FROW[j0]) * tx, fcr = FROW[j0 + 1] + (FROW[j1 + 1] - FROW[j0 + 1]) * tx, fcg = FROW[j0 + 2] + (FROW[j1 + 2] - FROW[j0 + 2]) * tx, fcb = FROW[j0 + 3] + (FROW[j1 + 3] - FROW[j0 + 3]) * tx; const vig = vbase - VXT[x] * vkx;
      if (fd <= 0.003 || NOF[o]) fd = 0;
      const gzk = GZS !== null && !NOF[o] && G36.bahnNah(GZS, wrow + x, W);   /* 36-GRAFIK Glanz: Lichtbahn auf nassem Boden an diesem Punkt */
      const fdG = fd, fcrG = fcr, fcgG = fcg, fcbG = fcb, swk = sw !== 0 && G36.swKante(o, x, y, VW, VH);   /* 36-GRAFIK: an Nebel-Kanten je feinem Punkt (unten), sonst der fertige Wert des normalen Punkts */
      let Ffd = -1, Ffr = 0, Ffg = 0, Ffb = 0; if (SWB && MASK[o] === 1) { Ffd = fd; Ffr = fcr; Ffg = fcg; Ffb = fcb; if (swF & 255) { const a = (swF & 255) * (1 / 510), f1 = 1 - (1 - a) * (1 - fd), w = a * (1 - fd) / f1, u = 1 - w; Ffr = ((swF >>> 8) & 255) * (1 / 120) * w + fcr * u; Ffg = ((swF >>> 16) & 255) * (1 / 120) * w + fcg * u; Ffb = (swF >>> 24) * (1 / 120) * w + fcb * u; Ffd = f1; } }
      if (sw & 255) { const a = (sw & 255) * (1 / 510), f1 = 1 - (1 - a) * (1 - fd), w = a * (1 - fd) / f1, u = 1 - w; fcr = ((sw >>> 8) & 255) * (1 / 120) * w + fcr * u; fcg = ((sw >>> 16) & 255) * (1 / 120) * w + fcg * u; fcb = (sw >>> 24) * (1 / 120) * w + fcb * u; fd = f1; }   /* 36-GRAFIK: erst Schwaden, dann Gitter-Nebel – als eine Mischung */
      let blr = 0, blg = 0, blb = 0;
      if (bgain) { const u = (x + offx + (P.g36bl ? 0 : 2) /* 36-GRAFIK */) / 4 - 0.5, bx0 = Math.max(0, Math.min(fw - 1, Math.floor(u))), bx1 = Math.min(fw - 1, bx0 + 1), bfx = Math.max(0, Math.min(1, u - bx0)), p00 = (by0 * fw + bx0) * 4, p10 = (by0 * fw + bx1) * 4, p01 = (by1 * fw + bx0) * 4, p11 = (by1 * fw + bx1) * 4, w00 = (1 - bfx) * (1 - bfy) * bgain, w10 = bfx * (1 - bfy) * bgain, w01 = (1 - bfx) * bfy * bgain, w11 = bfx * bfy * bgain;
        blr = bd[p00] * w00 + bd[p10] * w10 + bd[p01] * w01 + bd[p11] * w11; blg = bd[p00 + 1] * w00 + bd[p10 + 1] * w10 + bd[p01 + 1] * w01 + bd[p11 + 1] * w11; blb = bd[p00 + 2] * w00 + bd[p10 + 2] * w10 + bd[p01 + 2] * w01 + bd[p11 + 2] * w11; }
      if (Ffd >= 0) { FV[f5] = Ffd; FV[f5 + 1] = Ffr; FV[f5 + 2] = Ffg; FV[f5 + 3] = Ffb; } else { FV[f5] = fd; FV[f5 + 1] = fcr; FV[f5 + 2] = fcg; FV[f5 + 3] = fcb; } FV[f5 + 4] = vig;
      const i = wrow + x, fi0 = oy * OW + x * K; let lv = LV[oc]; const rec = lv === 0 || !!(c && c.dv);
      if (rec) { nL++;
        const k0h = KIND[i];
        if (voll) { lv = 1; const o3 = oc * 3, f0 = fi0 - flD; SC[o3] = fR[o]; SC[o3 + 1] = fG[o]; SC[o3 + 2] = fB[o];
          for (let s = 0; s < KK; s++) { const u = ((s & K1) + 0.5) / K - 0.5, w = ((s >> KS) + 0.5) / K - 0.5, a = u < 0 ? (x > 0 ? -1 : 0) : x < VW - 1 ? 1 : 0, b = w < 0 ? (y > 0 ? -VW : 0) : y < VH - 1 ? VW : 0, p = Math.abs(u), q2 = Math.abs(w), e0 = (1 - p) * (1 - q2), e1 = p * (1 - q2), e2 = (1 - p) * q2, e3 = p * q2, fl = f0 + (s >> KS) * OW + (s & K1), f3 = fl * 3; LA[fl] = 1;
            LC[f3] = fR[o] * e0 + fR[o + a] * e1 + fR[o + b] * e2 + fR[o + a + b] * e3; LC[f3 + 1] = fG[o] * e0 + fG[o + a] * e1 + fG[o + b] * e2 + fG[o + a + b] * e3; LC[f3 + 2] = fB[o] * e0 + fB[o + a] * e1 + fB[o + b] * e2 + fB[o + a + b] * e3; } }
        else if (!c || !c.an || !KIND[i]) lv = 2;   /* 36-GRAFIK: vom Kartenrand verdeckte Punkte sind oben schon ausgelassen (RO) */
        else { lv = 1;
          const j = i * 3, sky = SKY[i] * (1 / 255), sd = SUNB[i], lr = ar * sky + sr * sd + LD[j] * il, lg = ag * sky + sg * sd + LD[j + 1] * il, lb = ab * sky + sb * sd + LD[j + 2] * il;
          let sq = 0, s0 = 0, s1 = 0, s2 = 0, c0 = ALIN[ALB[j]], c1 = ALIN[ALB[j + 1]], c2 = ALIN[ALB[j + 2]];
          if (sl) { const th = SNW[i]; if (th && th < sl) { sq = (sl - th) * 0.035; if (sq > 1) sq = 1; const v = th > 211 ? 0.42 : NEU ? 0.965 : 0.93 + (th & 7) * 0.011; if (th > 211) sq *= 0.5; s0 = SNA[0] * v; s1 = SNA[1] * v; s2 = SNA[2] * v * 1.03; c0 += (s0 - c0) * sq; c1 += (s1 - c1) * sq; c2 += (s2 - c2) * sq; } }   // 28-WINTER
          const b0r = c0 * lr + EMI[j] * ie, b0g = c1 * lg + EMI[j + 1] * ie, b0b = c2 * lb + EMI[j + 2] * ie;
          let Sr = b0r, Sg = b0g, Sb = b0b; if (WV[i] >= (WS.ok || ver) /* 32-FPS: auch Bänder der laufenden Neubeleuchtung (render.js) */) { Sr = WR[i] * WSD4; Sr *= Sr; Sg = WG[i] * WSD4; Sg *= Sg; Sb = WB[i] * WSD4; Sb *= Sb; }   /* 31-PERF4: WS als Wurzel-Kode (render.js wsq) */
          let adr = Sr - b0r, adg = Sg - b0g, adb = Sb - b0b; KRA[0] = KRA[1] = KRA[2] = 1; const rq = RO ? RO[i] * (1 / 254) : 0, rz = rq ? 0 : 1, lc = ALIN[ALB[j]] * 0.3 + ALIN[ALB[j + 1]] * 0.55 + ALIN[ALB[j + 2]] * 0.15; if (rq) adr = adg = adb = 0;   /* 74-REST: im Auslauf des Randnebels mischt jeder feine Punkt selbst */
          else if (NEU) { if (adr < 0) { KRA[0] = Sr / b0r; adr = 0; } if (adg < 0) { KRA[1] = Sg / b0g; adg = 0; } if (adb < 0) { KRA[2] = Sb / b0b; adb = 0; } }   /* 57-RUHE: dunkler (nasser Boden) als Faktor statt Abzug – sonst schwarze Krümel, wo der feine Punkt eine andere Farbe hat */
          const kr0 = KRA[0], kr1 = KRA[1], kr2 = KRA[2], o3 = oc * 3; SC[o3] = Sr; SC[o3 + 1] = Sg; SC[o3 + 2] = Sb;
          const cr = c.rgb, ce = c.emi, cs = c.sh, lx = (wx & 63) * K;
          const nlb = NRM[j] * S0 + NRM[j + 1] * S1 + NRM[j + 2] * S2, shv = nlb > 0.04 ? Math.min(1, sd / (255 * nlb)) : 0.6, A0 = sky / (0.55 + 0.45 * NRM[j + 2] * (1 / 127)), Lr = LD[j] * il, Lg = LD[j + 1] * il, Lb = LD[j + 2] * il;
          if (K === 4 && (c.echt || FO)) { fein4(c, i, x, wx, wy, ly, lx, fi0 - flD, OW, W, shv, A0, Lr, Lg, Lb, sky, sd, lc, rq, adr, adg, adb, sl, o, nBild); } else
          { dnM = -1; const KH = K >> 1; let kante = 0; const sf = P.SF ? P.SF[i] : 0, sm = sf !== 0 && sf !== 65535 && eben57(i, wy);   /* 57-SCHATTEN: Kante läuft durch diesen Punkt */ if (NEU && !P.SF && k0h === 1) { const a = SUNB[i] > 8; if (SUNB[i - 1] > 8 !== a || SUNB[i + 1] > 8 !== a || SUNB[i - W] > 8 !== a || SUNB[i + W] > 8 !== a) kante = 1; }   /* 57-RUHE: Schattenkante auf dem Boden je feinem Punkt schneiden */ const sbt = NEU && k0h === 2 && !sm && nlb > 0.04 ? sonnenBits(i, W) : -1;
          for (let s = 0; s < KK; s++) {
            const sx2 = s & K1, sy2 = s >> KS, ci = (ly + sy2) * CD + lx + sx2, pv = cr[ci], fi = fi0 - flD + sy2 * OW + sx2; if (pv < 0x1000000) { LA[fi] = 0; if (k0h !== 3) { const w = wasser(i, o, x, W, VW, nBild, sx2 < KH ? -1 : 1, sy2 < KH ? -1 : 1); if (w >= 0) { const f3 = fi * 3; LA[fi] = 1; LC[f3] = fR[w]; LC[f3 + 1] = fG[w]; LC[f3 + 2] = fB[w]; } } continue; }   /* 74-REST: kein grober Saum um Bäume, Stege und Ufer am Wasser */
            let r, gg, b; const want = pv < 0xff000000 ? 2 : 1, dn = k0h !== want && donor(i, W, want, sx2 < KH ? -1 : 1, sy2 < KH ? -1 : 1), D = DN;   /* 46-HD: Licht vom Nachbarn der passenden Art */
            let f0 = ALIN[pv & 255], f1 = ALIN[(pv >> 8) & 255], f2 = ALIN[(pv >> 16) & 255]; if (sl) { schneeFein(i, W, want, sl, TK, s, pv, cs[ci], f0, f1, f2, lc); const sg = SNF[3]; if (sg) { f0 += (SNF[0] - f0) * sg; f1 += (SNF[1] - f1) * sg; f2 += (SNF[2] - f2) * sg; } }   // 28-WINTER, 74-REST
            if (dn) { if (want === 2) { const sv = cs[ci], sn = (sv & 255) * (1 / 255) * D[3], sk = (sv >> 8) * (1 / 255) * D[4]; r = f0 * (ar * sk + su0 * sn + D[5]) + D[8] * rz; gg = f1 * (ag * sk + su1 * sn + D[6]) + D[9] * rz; b = f2 * (ab * sk + su2 * sn + D[7]) + D[10] * rz; } else if (P.SF) { const sB = bit57(sf, K, sx2, sy2) ? 0 : D[12]; r = f0 * (ar * D[11] + sr * sB + D[5]) + D[8] * rz; gg = f1 * (ag * D[11] + sg * sB + D[6]) + D[9] * rz; b = f2 * (ab * D[11] + sb * sB + D[7]) + D[10] * rz; } else { r = f0 * D[0] + D[8] * rz; gg = f1 * D[1] + D[9] * rz; b = f2 * D[2] + D[10] * rz; } }
            else if (pv < 0xff000000) { const sv = cs[ci], sn = (sv & 255) * (1 / 255) * (sm ? 1 - bit57(sf, K, sx2, sy2) : sbt >= 0 ? sonneFein(sbt, TK, s) : shv), sk = (sv >> 8) * (1 / 255) * A0; r = f0 * (ar * sk + su0 * sn + Lr) * kr0 + adr; gg = f1 * (ag * sk + su1 * sn + Lg) * kr1 + adg; b = f2 * (ab * sk + su2 * sn + Lb) * kr2 + adb; }
            else if (sl && k0h === 1 && SNF[3] > 0.5 && !kante && !sm) { const su = sd > 8 ? SUN[2] * 255 : 0; r = f0 * (ar * sky + sr * su + Lr) * kr0 + adr; gg = f1 * (ag * sky + sg * su + Lg) * kr1 + adg; b = f2 * (ab * sky + sb * su + Lb) * kr2 + adb; }   /* 74-REST: Schnee deckt die Grashuckel zu */
            else if (kante || sm) { const su = (sm ? !bit57(sf, K, sx2, sy2) : schattenFein(i, W, (sx2 + 0.5) / K, (sy2 + 0.5) / K)) ? Math.max(0, nlb) * 255 : 0; r = f0 * (ar * sky + sr * su + Lr) * kr0 + adr; gg = f1 * (ag * sky + sg * su + Lg) * kr1 + adg; b = f2 * (ab * sky + sb * su + Lb) * kr2 + adb; }
            else { r = f0 * lr * kr0 + adr; gg = f1 * lg * kr1 + adg; b = f2 * lb * kr2 + adb; }
            if (ce) { const ev = ce[ci]; if (ev) { r += (ev & 255) * ie; gg += ((ev >> 8) & 255) * ie; b += ((ev >> 16) & 255) * ie; } }
            if (rq) { const rf = randFein(i, W, rq, (sx2 + 0.5) / K - 0.5, (sy2 + 0.5) / K - 0.5); r += (Q0RT[0] - r) * rf; gg += (Q0RT[1] - gg) * rf; b += (Q0RT[2] - b) * rf; }
            LA[fi] = 1; const f3 = fi * 3; LC[f3] = r; LC[f3 + 1] = gg; LC[f3 + 2] = b;
          } } }
        if (GZS && lv === 1 && !voll && k0h === 1 && P.SPC[i] >= 16) { const GC = P.gz.c, q0 = G36.nassQ(wx, wy), a = G36.nassQ(wx - 0.25, wy - 0.25), b2 = G36.nassQ(wx + 0.25, wy - 0.25), c2 = G36.nassQ(wx - 0.25, wy + 0.25), d2 = G36.nassQ(wx + 0.25, wy + 0.25);   /* 36-GRAFIK Glanz: Stufen des Himmelsglanzes auf halbe Punkte fein schneiden */
          if (a !== q0 || b2 !== q0 || c2 !== q0 || d2 !== q0) { const h = K >> 1, fb = fi0 - flD; for (let s = 0; s < KK; s++) { const sx2 = s & K1, sy2 = s >> KS, fl = fb + sy2 * OW + sx2; if (!LA[fl]) continue; const dq = (sy2 < h ? (sx2 < h ? a : b2) : sx2 < h ? c2 : d2) - q0; if (dq) { const f3 = fl * 3; LC[f3] += GC[0] * dq; LC[f3 + 1] += GC[1] * dq; LC[f3 + 2] += GC[2] * dq; } } } }
        LV[oc] = lv; }
      if (lv === 2) { if (rec || fullF) for (let s = 0; s < KK; s++) B[fi0 + (s >> KS) * OW + (s & K1)] = 0; continue; }
      const o3 = oc * 3, Sr = SC[o3], Sg = SC[o3 + 1], Sb = SC[o3 + 2];
      let mr = 1, mg = 1, mb = 1, dr = 0, dg = 0, db = 0;
      if (VM && VM[o]) { mr = mg = mb = 0; if (MASK[o]) { dr = VR[o]; dg = VG[o]; db = VB[o]; } else { dr = fR[o]; dg = fG[o]; db = fB[o]; } }   /* 34-HD: gemaltes Schild (Bauantrag, Milo): deckt die feine Welt ganz ab – auch hinter Figuren kein Loch */
      else if (!MASK[o]) { const Br = fR[o], Bg = fG[o], Bb = fB[o];   // was sich im normalen Bild bewegt (Schatten, Funken, Geist, Markierungen): heller → dazuzählen, dunkler → abdunkeln
        if (Br !== Sr) { if (Br > Sr) dr = Br - Sr; else mr = Sr > 1e-6 ? Br / Sr : 1; } if (Bg !== Sg) { if (Bg > Sg) dg = Bg - Sg; else mg = Sg > 1e-6 ? Bg / Sg : 1; } if (Bb !== Sb) { if (Bb > Sb) db = Bb - Sb; else mb = Sb > 1e-6 ? Bb / Sb : 1; } }
      else if (P.g36v) { const Br = P.g36v.r[o], Bg = P.g36v.g[o], Bb = P.g36v.b[o];   /* 36-GRAFIK: unter Figuren die Welt samt Bodennebel (Stand vor den Figuren) */
        if (Br !== Sr) { if (Br > Sr) dr = Br - Sr; else mr = Sr > 1e-6 ? Br / Sr : 1; } if (Bg !== Sg) { if (Bg > Sg) dg = Bg - Sg; else mg = Sg > 1e-6 ? Bg / Sg : 1; } if (Bb !== Sb) { if (Bb > Sb) db = Bb - Sb; else mb = Sb > 1e-6 ? Bb / Sb : 1; } }
      else if (WV[i] >= okv) { let Br = WR[i] * WSD4, Bg = WG[i] * WSD4, Bb = WB[i] * WSD4; Br *= Br; Bg *= Bg; Bb *= Bb;   /* 34-HD TEMPO: unter Figuren den Licht-Rest gegen die normale Welt ohne Figur ausgleichen (bei gleichem Licht genau 1/0) */
        if (Br !== Sr) { if (Br > Sr) dr = Br - Sr; else mr = Sr > 1e-6 ? Br / Sr : 1; } if (Bg !== Sg) { if (Bg > Sg) dg = Bg - Sg; else mg = Sg > 1e-6 ? Bg / Sg : 1; } if (Bb !== Sb) { if (Bb > Sb) db = Bb - Sb; else mb = Sb > 1e-6 ? Bb / Sb : 1; } }
      const ca = c.ca; nF++;
      const vb = vig * bnight;
      for (let s = 0; s < KK; s++) {
        const sx2 = s & K1, sy2 = s >> KS, fi = fi0 + sy2 * OW + sx2, fl = fi - flD; if (!LA[fl]) { B[fi] = 0; continue; }
        const f3 = fl * 3; let r = LC[f3], gg = LC[f3 + 1], b = LC[f3 + 2];
        r = r * mr + dr; gg = gg * mg + dg; b = b * mb + db;
        if (gzk && G36.bahnFein(GZS, wrow + x, W, (sx2 + 0.5) * KI, (sy2 + 0.5) * KI)) { const fa = sw & 255, q = fa ? (fa > 250 ? 0 : 1 - fa * 0.004) : 1; r += GZO[0] * q; gg += GZO[1] * q; b += GZO[2] * q; }
        if (swk) { if (G36.swFein(o, x + (sx2 + 0.5) * KI, y + (sy2 + 0.5) * KI, VW, VH)) { const e = 1 - (1 - MX[3]) * swf; r = r * e + MX[0] * swf; gg = gg * e + MX[1] * swf; b = b * e + MX[2] * swf; } if (fdG) { r += (fcrG - r) * fdG; gg += (fcgG - gg) * fdG; b += (fcbG - b) * fdG; } }
        else if (fd) { r += (fcr - r) * fd; gg += (fcg - gg) * fd; b += (fcb - b) * fd; }
        r *= vig; gg *= vig; b *= vb;
        const X2 = x * K + sx2, Y2 = oy + sy2, dth = BAY[(((Y2 + DY4) & 3) << 2) | ((X2 + DX4) & 3)];
        let ri = (r * 1024) | 0, gi = (gg * 1024) | 0, bi = (b * 1024) | 0; if (ri > 8191) ri = 8191; else if (ri < 0) ri = 0; if (gi > 8191) gi = 8191; else if (gi < 0) gi = 0; if (bi > 8191) bi = 8191; else if (bi < 0) bi = 0;
        let R = (TM[ri] + dth + blr) | 0, G2 = (TM[gi] + dth + blg) | 0, Bq = (TM[bi] + dth + blb) | 0; if (R > 255) R = 255; if (G2 > 255) G2 = 255; if (Bq > 255) Bq = 255;
        B[fi] = ((ca << 24) | (Bq << 16) | (G2 << 8) | R) >>> 0;
      }
    }
  }
  ST.cL = nL; ST.cF = nF;
}
const DRAW = [], FOB = 64, LI = { alt: null, st: null, p: -1 };   // LI = Licht-Stand der ältesten Zeile, Stand des laufenden Durchgangs, nächste Zeile
function lichtWeg(a, b) { if (!b) return 1; let m = 0; for (let k = 0; k < a.length; k++) { const d = Math.abs(a[k] - b[k]) / Math.max(0.08, b[k]); if (d > m) m = d; } return m; }
function compose(real) {
  const VW = P.VW, VH = P.VH, W = P.W, F = P.F, cx = Math.floor(P.cam.x), cy = Math.floor(P.cam.y), fw = P.fw, fogD = P.fogD, WS = P.WS;
  if (!F || !WS.r || !fogD) return false;
  pools(VW, VH, fw); const OW = outW;
  const fR = P.fR, fG = P.fG, fB = P.fB, NOF = P.NOF, KIND = P.KIND, DEP = P.DEP, ALB = P.ALB, EMI = P.EMI, SKY = P.SKY, SUNB = P.SUNB, LD = P.LD, ALIN = P.ALIN, TM = P.TM, BAY = P.BAY, WR = WS.r, WG = WS.g, WB = WS.b, WV = WS.v, ver = WS.ver, NRM = P.NRM, S0 = SUN[0] / 127, S1 = SUN[1] / 127, S2 = SUN[2] / 127;
  const amb = F.amb, sun = F.sun, ar = amb[0], ag = amb[1], ab = amb[2], sr = sun[0] / 255, sg = sun[1] / 255, sb = sun[2] / 255, il = F.lamp / P.LSC, ie = F.emiK / P.ESC, su0 = sun[0], su1 = sun[1], su2 = sun[2];
  const LQ = !FO && window.__NAHLICHT !== 0, ex = LQ ? Math.round(F.exp * 320) / 320 : F.exp, night = LQ ? Math.round(F.dark * 128) / 128 : F.dark, /* 34-HD TEMPO: Belichtung in feinen Stufen (< 0,3 %) */ offx = cx & 3, offy = cy & 3, vk = 0.5 + night * 0.5, bnight = 1 + night * 0.05, t = performance.now();
  const SNW = P.SNW, SNA = P.SNA, sl = SNW && SNA ? Math.round((F.snowL || 0) * 21.25) : 0;   // 28-WINTER: Schneedecke wie im normalen Bild (render.js worldPass)
  MASK.fill(0, 0, VW * VH);   // 31-PERF: out wird unten aus dem Zwischenspeicher (BASE) gefüllt
  // 1) welche Figuren/Autos gibt es fein? Deren Umriss im normalen Bild merken (dort zeigt die Ebene die Welt ohne die grobe Figur)
  DRAW.length = 0; let nP = 0; ST.coarseP = 0; ST.fallP = 0; ST.coarseK = [];   // 31-HDFIG: Zähler für Tests (grob gezeichnete / mit letztem feinem Bild überbrückte Figuren)
  { const hw = VW / 2, hh = VH / 2, cand = [];
    for (let k = 0; k < REC.length; k += 6) { const e = REC[k], sp = REC[k + 1], x = REC[k + 2], y = REC[k + 3]; if (REC[k + 5] === -1 && !e) continue;   /* 46-REIHE: durchscheinend, nur im normalen Bild */
      if (e) { if (e.kind === 'ghost' || !sp._nk || !sp.a) continue; const dx = x + sp.ax - hw, dy = y + sp.ay - hh; cand.push([dx * dx + dy * dy, k]); }
      else { let h = hiOf(sp, 1); if (!h && K === 4 && !FO) h = ersatz(sp); if (!h || !h.sh) continue; const d = REC[k + 4]; DRAW.push({ t: 1, sp, h, x, y, d, z: d, k }); const tg = P.tiefGrund ? P.tiefGrund(sp, y + cy, d) : NaN, tp = tg === tg;   /* 49-TIEFE */
        const y0 = Math.max(0, -y), y1 = Math.min(sp.h, VH - y), x0 = Math.max(0, -x), x1 = Math.min(sp.w, VW - x); for (let py = y0; py < y1; py++) { const wrow = (py + y + cy) * W + cx + x, orow = (py + y) * VW + x; for (let px = x0; px < x1; px++) { const dq = sp.dep[py * sp.w + px]; if (dq < -1e8) continue; const wi = wrow + px; if (KIND[wi] === 2 && DEP[wi] > (tp ? tg + dq : d + 3)) continue; MASK[orow + px] = 1; } } } }
    if (cand.length > MAXP && !FO) { cand.sort((p, q) => p[0] - q[0]); cand.length = MAXP; }
    for (const [dist, k] of cand) { const e = REC[k], sp = REC[k + 1], x = REC[k + 2], y = REC[k + 3], d = REC[k + 4], h0 = K === 4 ? fig4(sp, dist) : figHi(sp, dist); let h = h0; if (h) LASTH.set(e, [h, frameNo]); else { const L = LASTH.get(e); if (L && !FO && frameNo - L[1] < 50 && (L[0].K || 2) === K) { h = L[0]; urgent(sp); ST.fallP++; } else { ST.coarseP++; if (ST.coarseK.length < 8) ST.coarseK.push(((sp._nk && sp._nk[0] && sp._nk[0].key) || '?').slice(-24) + '|' + (sp._nk ? sp._nk[1] : '') + '@' + x + ',' + y); continue; } } nP++;   /* 31-HDFIG: Übergang ohne groben Zwischenschritt */ DRAW.push({ t: 0, sp, h, x, y, d, z: d + 0.01, fwi: REC[k + 5], e, k });
      const al = sp.a, y0 = Math.max(0, -y), y1 = Math.min(sp.h, VH - y), x0 = Math.max(0, -x), x1 = Math.min(sp.w, VW - x); for (let py = y0; py < y1; py++) { const wrow = (py + y + cy) * W + cx + x, orow = (py + y) * VW + x, Dc = d + sp.ay - py + 3; for (let px = x0; px < x1; px++) { if (al[py * sp.w + px] <= 0.02) continue; const wi = wrow + px; if (KIND[wi] === 2 && DEP[wi] > Dc) continue; MASK[orow + px] = 1; } }
      { const fx = x + sp.ax, fy = y + sp.ay, rw = Math.ceil(Math.max(4, sp.w * 0.32)) + 4, rh = Math.ceil(Math.max(4, sp.w * 0.32) * 0.45) + 1; for (let py = Math.max(0, fy - rh); py <= Math.min(VH - 1, fy + rh); py++) for (let px = Math.max(0, fx - rw); px <= Math.min(VW - 1, fx + rw); px++) MASK[py * VW + px] = 1; } } }   // auch der große Bodenschatten der normalen Figur – die feine bekommt ihren eigenen
  grobe(VW, VH, W, cx, cy, KIND, DEP);   /* 46-REIHE */
  ST.drawnP = nP;
  // 2) Leuchten (Schein um Lampen und Fenster) wie im normalen Bild
  const bl = window.GQ && GQ.bloom != null ? GQ.bloom : 2, fh = P.fh, bd = bl > 0 && window.G36 && G36.scheinWeich ? G36.scheinWeich(P.bloom.data, P.fw, P.fh) /* 46-HD: Lampenschein weich und rund */ : P.bloom.data; let bgain = 0;
  if (bl > 0) { let any = false; for (let i = 3, n = fw * fh * 4; i < n; i += 4) if (bd[i]) { any = true; break; } if (any) bgain = 0.32 + night * 0.22 + (bl > 1 ? 0.18 + night * 0.12 : 0); }
  // 3) Welt: je normalem Bildpunkt Licht/Nebel einmal, dann seine 4 feinen Punkte
  // 31-PERF: beleuchtete feine Welt zwischengespeichert (LC) – neu nur bei Licht-/Kachel-Änderung, beim Schwenken nur der neue Rand (Rest verschoben);
  // Nebel/Leuchten/Abgleich mit dem normalen Bild je Bildpunkt geprüft, fertige Punkte (BASE) nur neu, wo sich etwas geändert hat. Ergebnis bitgleich (Prüfung: window.__NAHCHK).
  for (let x = 0; x < VW; x++) { const vx = x / VW - 0.5; VXT[x] = vx * vx; }
  if (!FO && window.NAHGL && NAHGL.on && K === 2 && P.vor) { const V = P.vor, L = V.l; for (let q = 0; q < V.n; q++) { const o = L[q]; if (MASK[o]) { fR[o] = V.r[o]; fG[o] = V.g[o]; fB[o] = V.b[o]; } MASK[o] = 2; } }   /* 34-HD: gemalte Schilder auch auf der Grafikkarte deckend (Maske 2) */
  if (!FO) zeigen(t); for (const c of VT) if (c) c.an = FO ? !!c.t0 : !!c.zs;
  /* 34-GL */ GLM = !FO && K === 2 && !!(window.NAHGL && NAHGL.on && NAHGL.world({ P, K, CD, VT, vtA, vtB, vtW, vtH, MASK, DRAW, cx, cy, bgain, sl, t })); if (GLM) return composeGL(cx, cy);
  cacheBufs(VW, FO ? FOB : VH);
  // 34-HD TEMPO: Das Licht ändert sich tagsüber jedes Bild ein wenig. Statt jedes Mal alles neu zu beleuchten, bleibt das gemerkte Licht (LC, dazu der Vergleichswert SC mit DEMSELBEN Licht) stehen;
  // den kleinen Rest gleicht der Abgleich mit dem normalen Bild je Punkt aus (mr/dr). Ab 0,4 % Abstand wird streifenweise nachgezogen (1/12 der Zeilen je Bild), ab 6 % (Uhr gestellt, Wetter) alles auf einmal.
  const alt0 = FO || window.__NAHLICHT === 0, cur = [amb[0], amb[1], amb[2], sun[0], sun[1], sun[2], F.lamp, F.emiK], lk = alt0 ? cur.join() + ',' + sl + ',' + ver + ',' + W : sl + ',' + W;
  let fullL = FO || !cOk || lk !== cLK || !!window.__NAHFULL; const moved = !cOk || cx !== cCX || cy !== cCY;
  if (!fullL && moved) { const dx = cx - cCX, dy = cy - cCY; if (Math.abs(dx) * 3 < VW && Math.abs(dy) * 3 < VH) shiftAll(VW, VH, dx, dy); else fullL = true; if (!fullL && LI.p >= 0) LI.p = Math.max(0, LI.p - dy); }
  if (!fullL && !alt0) { const d = lichtWeg(cur, LI.alt); if (d > 0.06) fullL = true; else { if (LI.p < 0 && d > 0.012 /* 58-TEMPO: vorher 0,004 – den Rest gleicht der Abgleich je Punkt ohnehin aus */) { LI.p = 0; LI.st = cur; } if (LI.p >= 0) { const y1 = Math.min(VH, LI.p + Math.ceil(VH / (d > 0.03 ? 4 : 12))); LV.fill(0, LI.p * VW, y1 * VW); LI.p = y1; if (y1 >= VH) { LI.p = -1; LI.alt = LI.st; } } } }
  if (fullL) { LI.alt = cur; LI.p = -1; }
  const sv = P.swb ? G36.sw.v : -1, fk = ex + ',' + night + ',' + bgain, fullF = fullL || fk !== cFK; DX4 = FO ? 0 : (cx * K) & 3; DY4 = FO ? 0 : (cy * K) & 3;
  if (!fullF && moved) { const gx = (cx >> 2) - (cCX >> 2), gy = (cy >> 2) - (cCY >> 2); if (gx || gy) gitterSchieb(fw, fh, gx, gy);
    if (P.swb) { const V = G36.sw.rv, u = sv === cSV ? 0 : 1; for (let y = 0; y < VH; y++) QV.fill(((V[y - 1] + V[y] + V[y + 1]) & 255) ^ u, y * VW, y * VW + VW); } } cSV = sv;   /* Schwaden nur mitverschoben (gleicher Inhalt): Zeilen-Stand übernehmen; ist er weitergezogen, alle Nebel-Punkte neu */   /* 58-TEMPO */
  if (fullL) LV.fill(0, 0, VW * VH);
  { for (const c of VT) if (c) { c.an = FO ? !!c.t0 : !!c.zs; c.dv = c.cv !== c.v; const age = FO ? 1e9 : t - c.zs, ca = !c.an || age >= 120 ? 255 : Math.max(8, (age / 120 * 255) | 0); c.da = c.ca !== ca; c.ca = ca; } }   // da = Kachel blendet gerade ein
  if (!FO) gitter(fullF, fogD, bd, fw, fh, bgain > 0);
  const WQ = NW; WQ.VW = VW; WQ.VH = VH; WQ.W = W; WQ.cx = cx; WQ.cy = cy; WQ.fw = fw; WQ.fh = fh; WQ.fogD = fogD; WQ.offx = offx; WQ.offy = offy; WQ.vk = vk; WQ.ex = ex; WQ.bnight = bnight; WQ.t = t; WQ.bgain = bgain; WQ.bd = bd; WQ.sl = sl;
  WQ.ar = ar; WQ.ag = ag; WQ.ab = ab; WQ.sr = sr; WQ.sg = sg; WQ.sb = sb; WQ.il = il; WQ.ie = ie; WQ.su0 = su0; WQ.su1 = su1; WQ.su2 = su2; WQ.S0 = S0; WQ.S1 = S1; WQ.S2 = S2; WQ.ver = ver;
  WQ.K = K; WQ.KS = KS; WQ.CD = CD; WQ.ya = 0; WQ.yb = VH; WQ.yc = 0; WQ.B = BASE; { const V = P.vor; WQ.VM = V ? V.m : null; WQ.VR = V && V.r; WQ.VG = V && V.g; WQ.VB = V && V.b; }   /* 34-HD */
  if (FO) { WQ.t = Infinity; WQ.B = out; for (let y = 0; y < VH; y += FOB) { WQ.ya = WQ.yc = y; WQ.yb = Math.min(VH, y + FOB); LV.fill(0, 0, VW * FOB); nahWorld(true); } }   /* 34-HD: Foto – in Bändern, damit die Zwischenspeicher klein bleiben */
  else { nahWorld(fullF); ST.cL1 = ST.cL; ST.cF1 = ST.cF;
  if (window.__NAHCHK) { const no = outW * outH, tmp = BASE.slice(0, no); LV.fill(0, 0, VW * VH); nahWorld(true); LI.alt = cur; LI.p = -1; let bad = 0; const hi = ST.chkH || (ST.chkH = new Array(9).fill(0)); for (let q = 0; q < no; q++) { const a = tmp[q], b = BASE[q]; if (a !== b) { bad++; const d = Math.max(Math.abs((a & 255) - (b & 255)), Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)), Math.abs(((a >> 16) & 255) - ((b >> 16) & 255))); hi[Math.min(8, d)]++; } } ST.chkPx = no; ST.chk = (ST.chk || 0) + bad; ST.chkN = (ST.chkN || 0) + 1; }
  }   // Prüfskript: Zwischenspeicher gegen volle Rechnung
  for (const c of VT) if (c) c.cv = c.v;
  cOk = true; cLK = lk; cFK = fk; cCX = cx; cCY = cy;
  if (FO) cOk = false; else out.set(BASE.subarray(0, outW * outH));
  // 4) Gärten, Autos, Figuren – von hinten nach vorn
  folge(cx, cy); malAlle(cx, cy); staubFein();   /* 46-REIHE */
  g.putImageData(img, 0, 0); if (!FO) { g.globalCompositeOperation = 'source-atop'; g.drawImage(rand(vk, ex), 0, 0); g.globalCompositeOperation = 'source-over'; }
  g.setTransform(K, 0, 0, K, 0, 0); g.imageSmoothingEnabled = false; try { P.overlay(g); } catch (er) { /* Anzeigen bleiben dann im normalen Bild */ } g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  return true;
}
/* 34-GL: Die Welt hat die Grafikkarte gezeichnet (js/nahgl.js, eigene Leinwand darunter) – hier nur noch Gärten, Autos, Figuren und Anzeigen in die durchsichtige Leinwand */
let GLM = false;
function composeGL(cx, cy) {
  cOk = false; out.fill(0); folge(cx, cy); malAlle(cx, cy); staubFein();   /* 46-REIHE */
  g.putImageData(img, 0, 0);
  g.setTransform(K, 0, 0, K, 0, 0); g.imageSmoothingEnabled = false; try { P.overlay(g); } catch (er) { /* Anzeigen bleiben dann im normalen Bild */ } g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  return true;
}
// ein fertig beleuchteter Farbwert → Bildpunkt (Nebel, Randabdunklung, Tonwert wie im normalen Bild)
function put(idx, o, X2, Y2, r, gg, b, a, fog) {
  if (GLM) NAHGL.fv(o, FV);   /* 34-GL: Nebel/Rand nur für die Punkte der Figuren (die Welt rechnet die Grafikkarte) */
  const f5 = o * 5, fd = FV[f5], vig = FV[f5 + 4], TM = P.TM;
  if (fog && fd) { r += (FV[f5 + 1] - r) * fd; gg += (FV[f5 + 2] - gg) * fd; b += (FV[f5 + 3] - b) * fd; }
  r *= vig; gg *= vig; b *= vig * (1 + P.F.dark * 0.05);
  const dth = P.BAY[(((Y2 + DY4) & 3) << 2) | ((X2 + DX4) & 3)];
  let ri = (r * 1024) | 0, gi = (gg * 1024) | 0, bi = (b * 1024) | 0; if (ri > 8191) ri = 8191; else if (ri < 0) ri = 0; if (gi > 8191) gi = 8191; else if (gi < 0) gi = 0; if (bi > 8191) bi = 8191; else if (bi < 0) bi = 0;
  let R = (TM[ri] + dth) | 0, G2 = (TM[gi] + dth) | 0, B = (TM[bi] + dth) | 0; if (R > 255) R = 255; if (G2 > 255) G2 = 255; if (B > 255) B = 255;
  if (a < 250) { const d = out[idx], da = d >>> 24; if (da) { const k = a / 255, k1 = 1 - k; R = (R * k + (d & 255) * k1) | 0; G2 = (G2 * k + ((d >> 8) & 255) * k1) | 0; B = (B * k + ((d >> 16) & 255) * k1) | 0; a = da > a ? da : a; } }
  out[idx] = ((a << 24) | (B << 16) | (G2 << 8) | R) >>> 0;
}
/* 46-REIHE: Bewegliches kommt in der Reihenfolge des normalen Bildes (REC, js/reihe.js). Garten-Bilder gibt es nur hier: jedes kommt direkt vor das hinterste Ding, das vor ihm steht. */
function folge(cx, cy) {
  const M = DRAW.slice().sort((a, b) => a.k - b.k), G = []; gardens(cx, cy, G); DRAW.length = 0; if (!G.length) { for (const m of M) DRAW.push(m); return; }
  const OX = P.OX - cx, OY = P.OY - cy, RE = window.REIHE, n = M.length; G.sort((a, b) => a.z - b.z);
  for (const m of M) { m.u0 = m.x - 1; m.u1 = m.x + m.sp.w + 1; m.v0 = m.y - 1; m.v1 = m.y + m.sp.h + 1; if (m.t !== 0) { m.l = 1; RE.kasten(m, m.sp, m.x + m.sp.ax - OX, m.y + m.sp.ay - OY, m.d, 0); } }
  for (let i = G.length - 1; i >= 0; i--) { const q = G[i], h = q.h, sx = OX + q.X - q.Y, sy = OY + (q.X + q.Y) / 2 - q.zo; q.u0 = sx - h.w / 2 - 2; q.u1 = sx + h.w / 2 + 2; q.v0 = sy - h.ay / 2 - 2; q.v1 = sy + (h.h - h.ay) / 2 + 2; q.p = n;
    const hit = o => o.u0 < q.u1 && o.u1 > q.u0 && o.v0 < q.v1 && o.v1 > q.v0;
    if (q.u1 > 0 && q.u0 < P.VW && q.v1 > 0 && q.v0 < P.VH) { q.l = 1; q.x0 = q.X - 2; q.x1 = q.X + 2; q.y0 = q.Y - 2; q.y1 = q.Y + 2; q.z0 = q.zo; q.z1 = q.zo + h.ay / 2; q.s = q.X + q.Y;
      for (let j = 0; j < n; j++) { const m = M[j]; if (hit(m) && (m.t === 0 ? m.z > q.z : RE.vor(m, q) > 0)) { q.p = j; break; } }
      for (let j = i + 1; j < G.length; j++) { const o = G[j]; if (o.p < q.p && hit(o)) q.p = o.p; } } }
  G.sort((a, b) => a.p - b.p || a.z - b.z); let j = 0; for (let i = 0; i <= n; i++) { while (j < G.length && G[j].p <= i) DRAW.push(G[j++]); if (i < n) DRAW.push(M[i]); }
}
/* 74-REST: Bau- und Straßenstaub, Funken (render.js NAPI.staub) als Körnchen in halber Größe */
function staubFein() { const L = P.staub; if (!L) return; const OW = outW, OH = outH, h = K >> 1; for (let k = 0; k < L.length; k += 6) { const X = Math.round(L[k] * K), Y = Math.round(L[k + 1] * K); for (let b = 0; b < h; b++) for (let a = 0; a < h; a++) { const x = X + a, y = Y + b; if (x < 0 || y < 0 || x >= OW || y >= OH) continue; put(y * OW + x, (y >> KS) * P.VW + (x >> KS), x, y, L[k + 2], L[k + 3], L[k + 4], Math.max(1, Math.min(249, L[k + 5] * 255)) | 0, true); } } }
function malAlle(cx, cy) { for (const it of DRAW) { if (it.t === 0) drawFig(it, cx, cy); else if (it.t === 1) drawCar(it, cx, cy); else if (it.t === 3) drawGrob(it, cx, cy); else drawFlat(it, cx, cy); } }
/* 46-REIHE: Was (noch) kein feines Bild hat (Modell wird gerade gebaut, durchscheinend, Geist), steht nur im normalen Bild. Liegt etwas Feines dahinter, würde es darüber gemalt –
   darum kommen genau die Punkte, an denen das grobe Ding das vorderste ist, an seiner Stelle der Reihenfolge fertig aus dem normalen Bild. */
let TOPN = new Int32Array(0);
function grobe(VW, VH, W, cx, cy, KIND, DEP) {
  ST.grob = 0; const da = new Set(); for (const it of DRAW) da.add(it.k); if (!DRAW.length || da.size * 6 >= REC.length) return;
  const jedes = (k, f) => { const e = REC[k], sp = REC[k + 1], x = REC[k + 2], y = REC[k + 3], d = REC[k + 4], y0 = Math.max(0, -y), y1 = Math.min(sp.h, VH - y), x0 = Math.max(0, -x), x1 = Math.min(sp.w, VW - x), al = e ? sp.a : null, dep = sp.dep, tg = !e && P.tiefGrund ? P.tiefGrund(sp, y + cy, d) : NaN, tp = tg === tg;   /* 49-TIEFE */
    for (let py = y0; py < y1; py++) { const D = e ? d + sp.ay - py + 3 : d + 3, wrow = (py + y + cy) * W + cx + x, orow = (py + y) * VW + x, r = py * sp.w; for (let px = x0; px < x1; px++) { if (e ? !(al && al[r + px] > 0.5) : dep[r + px] < -1e8) continue; const wi = wrow + px; if (KIND[wi] === 2 && DEP[wi] > (tp ? tg + dep[r + px] : D)) continue; f(orow + px); } } };
  let G = null; for (let k = 0; k < REC.length; k += 6) { if (da.has(k)) continue; let hit = false; jedes(k, o => { if (MASK[o]) hit = true; }); if (hit) (G || (G = [])).push(k); }
  if (!G) return; const n = VW * VH; if (TOPN.length < n) TOPN = new Int32Array(Math.ceil(n * 1.2)); TOPN.fill(-1, 0, n);
  for (let k = 0; k < REC.length; k += 6) jedes(k, o => { TOPN[o] = k; });
  for (const k of G) { const L = []; jedes(k, o => { if (TOPN[o] === k && MASK[o]) L.push(o); }); if (L.length) { const C = new Float32Array(L.length * 3); L.forEach((o, i) => { C[i * 3] = P.fR[o]; C[i * 3 + 1] = P.fG[o]; C[i * 3 + 2] = P.fB[o]; }); DRAW.push({ t: 3, k, L, C, sp: REC[k + 1], x: REC[k + 2], y: REC[k + 3], d: REC[k + 4], z: REC[k + 4] }); ST.grob++; } }
}
function drawGrob(it) { const VW = P.VW, NOF = P.NOF, C = it.C; for (let i = 0; i < it.L.length; i++) { const o = it.L[i], vy = (o / VW) | 0, vx = o - vy * VW; for (let b = 0; b < K; b++) for (let a = 0; a < K; a++) { const X2 = vx * K + a, Y2 = vy * K + b; put(Y2 * outW + X2, o, X2, Y2, C[i * 3], C[i * 3 + 1], C[i * 3 + 2], 255, !NOF[o]); } } }
function drawFig(it, cx, cy) {
  const h = it.h, sp = it.sp, VW = P.VW, VH = P.VH, W = P.W, F = P.F, KIND = P.KIND, DEP = P.DEP, ALIN = P.ALIN, OW = outW, OH = outH, X0 = (it.x + sp.ax) * K - h.ax, Y0 = (it.y + sp.ay) * K - h.ay, fwi = it.fwi, N = P.W * P.H;
  const ok = fwi > 0 && fwi < N && KIND[fwi] !== 0 /* 48-FEHLER: ungebackener Boden → volles Licht */, FL = ok && it.e && P.figLicht ? P.figLicht(it.e, fwi) : null /* 61-FIGUR: ruhiges Licht wie im normalen Bild */, sv = FL ? FL[0] / 6 : ok ? Math.max(0, Math.min(1, P.SUNB[fwi] / (255 * SUN[2] * 0.95))) : 1, ao = FL ? FL[1] / 6 : ok ? P.SKY[fwi] / 255 : 1, il = F.lamp / P.LSC * 0.7, lmr = ok ? P.LD[fwi * 3] * il : 0, lmg = ok ? P.LD[fwi * 3 + 1] * il : 0, lmb = ok ? P.LD[fwi * 3 + 2] * il : 0;
  const a0 = F.amb[0] * ao, a1 = F.amb[1] * ao, a2 = F.amb[2] * ao, s0 = F.sun[0] * sv, s1 = F.sun[1] * sv, s2 = F.sun[2] * sv, ek = F.emiK / 48, rgb = h.rgb, shd = h.sh, emi = h.emi;
  const y0 = Math.max(0, -Y0), y1 = Math.min(h.h, OH - Y0), x0 = Math.max(0, -X0), x1 = Math.min(h.w, OW - X0);
  { const fx = (it.x + sp.ax) * K + Math.round(F.day * K), fy = (it.y + sp.ay) * K, rw = Math.max(3, h.w * 0.2), rh = rw * 0.45;   // kleiner Bodenschatten
    for (let y = Math.ceil(fy - rh); y <= fy + rh; y++) for (let x = Math.ceil(fx - rw); x <= fx + rw; x++) { if (x < 0 || y < 0 || x >= OW || y >= OH) continue; const q = ((x - fx) / rw) ** 2 + ((y - fy) / rh) ** 2; if (q > 1) continue; const wi = ((y >> KS) + cy) * W + (x >> KS) + cx; if (KIND[wi] === 2 && DEP[wi] > it.d + 3) continue; const i2 = y * OW + x, d = out[i2]; if (d < 0x1000000) continue; const k = 0.6 + 0.3 * q; out[i2] = ((d & 0xff000000) | (((d >> 16) & 255) * k << 16) | (((d >> 8) & 255) * k << 8) | ((d & 255) * k)) >>> 0; } }
  for (let y = y0; y < y1; y++) { const Y2 = y + Y0, vy = Y2 >> KS, Dc = it.d + (h.ay - y) / K + 3, wrow = (vy + cy) * W + cx, ro = y * h.w;
    for (let x = x0; x < x1; x++) { const pv = rgb[ro + x], a = pv >>> 24; if (!a) continue; const X2 = x + X0, vx = X2 >> KS, wi = wrow + vx; if (KIND[wi] === 2 && DEP[wi] > Dc) continue;
      const s = shd[ro + x], sd = (s & 255) * (1 / 255), sk = (s >> 8) * (1 / 255); let r = ALIN[pv & 255] * (a0 * sk + s0 * sd + lmr), gg = ALIN[(pv >> 8) & 255] * (a1 * sk + s1 * sd + lmg), b = ALIN[(pv >> 16) & 255] * (a2 * sk + s2 * sd + lmb);
      if (emi) { const ev = emi[ro + x]; if (ev) { r += (ev & 255) * ek; gg += ((ev >> 8) & 255) * ek; b += ((ev >> 16) & 255) * ek; } }
      put(Y2 * OW + X2, vy * VW + vx, X2, Y2, r, gg, b, a, true); } }
}
function drawCar(it, cx, cy) {
  const h = it.h, sp = it.sp, VW = P.VW, W = P.W, F = P.F, KIND = P.KIND, DEP = P.DEP, ALIN = P.ALIN, OW = outW, OH = outH, X0 = (it.x + sp.ax) * K - h.ax, Y0 = (it.y + sp.ay) * K - h.ay, lamp = F.lamp, amb = F.amb, sun = F.sun, ek = F.emiK / P.ESC, D = it.d + 3, tg = P.tiefGrund ? P.tiefGrund(sp, it.y + cy, it.d) : NaN, tp = tg === tg && !!h.dep, hdep = h.dep;   /* 49-TIEFE */
  const y0 = Math.max(0, -Y0), y1 = Math.min(h.h, OH - Y0), x0 = Math.max(0, -X0), x1 = Math.min(h.w, OW - X0), rgb = h.rgb, shd = h.sh, emi = h.emi;
  for (let y = y0; y < y1; y++) { const Y2 = y + Y0, vy = Y2 >> KS, wrow = (vy + cy) * W + cx, ro = y * h.w;
    for (let x = x0; x < x1; x++) { const pv = rgb[ro + x]; if (pv < 0x1000000) continue; const X2 = x + X0, vx = X2 >> KS, wi = wrow + vx; if (KIND[wi] === 2 && DEP[wi] > (tp ? tg + hdep[ro + x] : D)) continue;
      const s = shd[ro + x], nl = (s & 255) * (1 / 255), sk = (s >> 8) * (1 / 255); let r = ALIN[pv & 255] * (amb[0] * sk + sun[0] * nl + lamp * 0.25), gg = ALIN[(pv >> 8) & 255] * (amb[1] * sk + sun[1] * nl + lamp * 0.2), b = ALIN[(pv >> 16) & 255] * (amb[2] * sk + sun[2] * nl + lamp * 0.15);
      if (emi) { const ev = emi[ro + x]; if (ev) { r += (ev & 255) * ek; gg += ((ev >> 8) & 255) * ek; b += ((ev >> 16) & 255) * ek; } }
      put(Y2 * OW + X2, vy * VW + vx, X2, Y2, r, gg, b, 255, false); } }
}
// ---------- Gärten: kleine Pixel-Bilder (2 Punkte je Welt-Einheit, Licht von links oben wie in der Welt) ----------
const CC = new Map();
function col(h) { let v = CC.get(h); if (v === undefined) { const n = parseInt(h.slice(1, 7), 16), a = h.length > 7 ? parseInt(h.slice(7, 9), 16) : 255, f = c => enc(Math.pow(c / 255, 2.2)); v = ((a << 24) | (f(n & 255) << 16) | (f((n >> 8) & 255) << 8) | f((n >> 16) & 255)) >>> 0; CC.set(h, v); } return v; }
function tone(h, k) { const n = parseInt(h.slice(1, 7), 16), f = c => Math.max(0, Math.min(255, Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k)))); return '#' + ((1 << 24) | (f((n >> 16) & 255) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1); }
function SP(w, h, ax, ay, fn) {
  const rgb = new Uint32Array(w * h);
  const Pt = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= w || y >= h) return; rgb[y * w + x] = col(c); };
  const R = (x, y, ww, hh, c) => { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) Pt(x + i, y + j, c); };
  const L = (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let k = 0; k <= n; k++) Pt(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, c); };
  const E = (cx, cy, rx, ry, c) => { for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) Pt(x, y, c); };
  const S = (cx, cy, rx, ry) => { for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && x >= 0 && y >= 0 && x < w && y < h && !rgb[y * w + x]) rgb[y * w + x] = 0x48000000; };   // weicher Bodenschatten
  fn(R, Pt, L, E, S); return { w, h, ax, ay, rgb };
}
const flip = s => { const r = new Uint32Array(s.w * s.h); for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) r[y * s.w + x] = s.rgb[y * s.w + s.w - 1 - x]; return { w: s.w, h: s.h, ax: s.w - 1 - s.ax, ay: s.ay, rgb: r, emi: s.emi ? (() => { const e = new Uint32Array(s.w * s.h); for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) e[y * s.w + x] = s.emi[y * s.w + s.w - 1 - x]; return e; })() : null }; };
const WHT = '#f2efe6', WHD = '#c8c4b8', MET = '#9a9ca2', METD = '#5a5c64', WOOD = '#a8744a', WOODD = '#6a4a2a', SNOW = '#f4f8fa', SKIN = '#eab890';
const GS = new Map();
function gs(key, make) { let s = GS.get(key); if (!s) { s = make(); GS.set(key, s); } return s; }
const ART = {
  // Gartenzwerg (Mütze je Haus anders); k = Farbe, w = Winter
  zwerg: (k, w) => gs('zw' + k + w, () => SP(7, 12, 3, 10, (R, P, L, E, S) => { const hat = ['#c8302c', '#2e8a44', '#2c58b0', '#e07a2c'][k & 3], coat = ['#2c58b0', '#c8302c', '#e0b040', '#2e8a44'][k & 3]; S(3, 10.4, 3.2, 1.4);
    P(3, 0, w ? SNOW : hat); R(2, 1, 3, 1, hat); R(2, 2, 3, 1, hat); P(2, 2, tone(hat, 0.25)); R(1, 3, 5, 1, hat); P(5, 3, tone(hat, -0.3)); R(2, 4, 3, 1, SKIN); P(2, 4, '#2a1c18'); P(4, 4, '#2a1c18'); P(3, 5, '#e8908a'); P(2, 5, WHT); P(4, 5, WHT); R(2, 6, 3, 2, WHT); P(3, 8, WHT);
    R(1, 6, 1, 3, coat); R(5, 6, 1, 3, tone(coat, -0.3)); R(2, 8, 1, 1, coat); R(4, 8, 1, 1, tone(coat, -0.3)); R(1, 9, 5, 1, '#3a2a20'); P(3, 9, '#e0b040'); R(1, 10, 2, 1, '#2a1c18'); R(4, 10, 2, 1, '#2a1c18'); })),
  // Kugelgrill (ab normalem Wohlstand) oder kleiner Rost; on = glüht
  grill: (tier, on, w) => gs('gr' + tier + on + w, () => tier ? SP(11, 17, 5, 15, (R, P, L, E, S) => { S(5, 15.2, 5, 2); L(2, 9, 1, 15, MET); L(8, 9, 9, 15, METD); L(5, 10, 5, 14, METD); P(1, 15, '#2a2a30'); P(9, 15, '#2a2a30');
      E(5, 8, 4.6, 2.6, '#8a1f1c'); E(5, 7.4, 4.6, 2.4, '#c8302c'); R(1, 6, 9, 1, on ? '#3a3c44' : '#2a2a30'); R(2, 7, 2, 1, '#e85a48');
      if (on) { R(2, 6, 7, 1, '#3a3c44'); P(3, 6, '#ff9a3c'); P(5, 6, '#ffc85a'); P(7, 6, '#ff7a2c'); R(3, 5, 2, 1, '#a8502c'); R(6, 5, 2, 1, '#8a3a24'); }
      else { E(5, 4.6, 4.4, 2.6, '#2a2a30'); R(1, 5, 9, 1, '#2a2a30'); R(2, 3, 3, 1, '#5a5c64'); P(2, 4, '#4a4c54'); R(4, 1, 3, 1, '#1e1c22'); P(5, 2, '#1e1c22'); if (w) { R(3, 2, 5, 1, SNOW); R(2, 3, 2, 1, SNOW); } } })
    : SP(11, 9, 5, 7, (R, P, L, E, S) => { S(5, 7.2, 5, 1.6); R(1, 2, 9, 3, '#3a3c44'); R(1, 2, 9, 1, on ? '#ff8a3c' : '#5a5c64'); R(1, 2, 1, 3, '#5a5c64'); L(2, 5, 1, 7, MET); L(8, 5, 9, 7, METD); if (on) { P(3, 2, '#ffc85a'); P(6, 2, '#ffd87a'); R(4, 1, 3, 1, '#a8502c'); } if (w && !on) R(1, 1, 9, 1, SNOW); })),
  rauch: f => gs('ra' + f, () => SP(4, 3, 1, 1, (R, P) => { R(0, 0, 3, 2, f ? '#e8e4dc70' : '#e8e4dc98'); P(3, 1, '#e8e4dc50'); if (f) P(1, 2, '#e8e4dc50'); })),
  // Wäscheleine (12 Einheiten lang, entlang +X): tops = [[Farbe, klein]], f = weht
  leine: (tops, f, w) => gs('le' + tops.map(t => t[0] + t[1]).join('') + f + w, () => SP(32, 38, 15, 30, (R, P, L, E, S) => { const ax = 2, ay = 24, bx = 28, by = 37, top = 21;
    S(ax + 1, ay + 0.6, 2.4, 1.2); S(bx + 1, by + 0.6, 2.4, 1.2);
    R(ax, ay - top, 2, top + 1, WHT); R(ax + 1, ay - top, 1, top + 1, WHD); R(ax - 2, ay - top, 6, 1, WHT); R(bx, by - top, 2, top + 1, WHT); R(bx + 1, by - top, 1, top + 1, WHD); R(bx - 2, by - top, 6, 1, WHT);
    const ly = x => (ay - top) + (x - ax) * 0.5 + Math.sin((x - ax) / (bx - ax) * Math.PI) * 1.6; for (let x = ax + 1; x < bx; x++) P(x, ly(x) + 1, '#d8d8d0');
    if (w) { for (let x = ax - 2; x < ax + 4; x++) P(x, ay - top - 1, SNOW); for (let x = bx - 2; x < bx + 4; x++) P(x, by - top - 1, SNOW); }
    let x = ax + 4; for (const [c, kid] of tops) { const ww = kid ? 3 : 4, hh = kid ? 5 : 7; if (x + ww > bx - 2) break; const c2 = tone(c, -0.28), c0 = tone(c, 0.22);
      for (let i = 0; i < ww; i++) { const y0 = Math.round(ly(x + i)) + 2; R(x + i, y0, 1, hh + (f && i === ww - 1 ? 1 : 0), i === ww - 1 ? c2 : i === 0 ? c0 : c); if (i === 0 || i === ww - 1) P(x + i, y0 - 1, '#b08a54'); }
      P(x - 1, Math.round(ly(x)) + 2, c0); P(x + ww, Math.round(ly(x + ww)) + 2 + (f ? 1 : 0), c2); x += ww + 2; }
    if (tops.length && x + 4 <= bx - 2) { for (let i = 0; i < 4; i++) R(x + i, Math.round(ly(x + i)) + 2, 1, 5 + (f ? 0 : 1), i === 3 ? WHD : WHT); P(x, Math.round(ly(x)) + 1, '#b08a54'); P(x + 3, Math.round(ly(x + 3)) + 1, '#b08a54'); }
    if (tops.length) { R(13, 31, 6, 3, '#b08a54'); R(13, 31, 6, 1, '#d8b070'); R(18, 31, 1, 3, '#8a6a3c'); R(14, 30, 4, 1, WHT); S(16, 34.2, 4, 1.3); } })),
  // Schaukel (rot, 80er): Gestell entlang +X; ph = -1/0/1 Schwung
  schaukel: (ph, w) => gs('sc' + ph + w, () => SP(38, 42, 18, 33, (R, P, L, E, S) => { const red = '#c8302c', rd = '#8a1f1c', rl = '#e85a48', x0 = 7, y0 = 26, x1 = 29, y1 = 37, top = 25;
    const leg = (ax, ay, fx, fy, c1, c2) => { L(ax, ay, fx, fy, c1); L(ax + 1, ay, fx + 1, fy, c2); };
    for (const [bx, by] of [[x0, y0], [x1, y1]]) { S(bx - 5, by + 3.4, 2.6, 1.2); S(bx + 7, by - 2.4, 2.6, 1.2); }
    leg(x0, y0 - top, x0 + 6, y0 - 3, rd, rd); leg(x1, y1 - top, x1 + 6, y1 - 3, rd, rd);   // hintere Beine (dunkel)
    const sx = 18 + ph * 2, sy = 23 + (ph ? -1 : 0); L(14, y0 - top + 4, sx - 4, sy - 1, MET); L(22, y0 - top + 8, sx + 4, sy + 3, METD);
    L(sx - 4, sy - 1, sx + 4, sy + 3, '#f0c82c'); L(sx - 4, sy, sx + 4, sy + 4, '#c89a1c'); L(sx - 5, sy, sx + 3, sy + 4, '#f0c82c'); if (w) L(sx - 4, sy - 2, sx + 4, sy + 2, SNOW);
    for (let k = 0; k < 2; k++) { L(x0, y0 - top + k, x1, y1 - top + k, k ? red : rl); } L(x0, y0 - top + 2, x1, y1 - top + 2, rd);   // Querbalken
    leg(x0, y0 - top, x0 - 6, y0 + 3, rl, red); leg(x1, y1 - top, x1 - 6, y1 + 3, rl, red);   // vordere Beine (hell)
    if (w) L(x0, y0 - top - 1, x1, y1 - top - 1, SNOW); })),
  // Sandkasten (6×6 Einheiten) mit Eimer und Schaufel
  sand: () => gs('sa', () => SP(27, 16, 13, 8, (R, P, L, E, S) => { for (let y = 0; y < 14; y++) { const d = y < 7 ? y : 13 - y, hw = 1 + d * 2; R(13 - hw, y + 1, hw * 2 + 1, 1, '#f0dca0'); P(13 - hw, y + 1, y < 7 ? '#d8b070' : '#b8844a'); P(13 + hw, y + 1, y < 7 ? '#8a6a3c' : '#b8844a'); P(13 - hw - 1, y + 1, y < 7 ? '#d8b070' : '#b8844a'); P(13 + hw + 1, y + 1, y < 7 ? '#8a6a3c' : '#a8744a'); }
    L(0, 8, 13, 15, '#8a6a3c'); L(26, 8, 13, 15, '#6a4a2a'); L(0, 7, 13, 0, '#d8b070'); L(26, 7, 13, 0, '#c89a5a');
    for (const [x, y] of [[8, 6], [15, 4], [18, 9], [11, 10], [14, 12], [6, 8], [20, 7]]) P(x, y, '#e0c88a'); R(9, 7, 3, 2, '#f8e8b8'); P(10, 6, '#f8e8b8');
    R(15, 5, 3, 3, '#c8302c'); R(15, 5, 3, 1, '#e85a48'); P(17, 6, '#8a1f1c'); P(16, 4, WHT); L(18, 10, 21, 9, '#3a6ad8'); P(21, 8, '#3a6ad8'); R(12, 9, 2, 2, '#f0c82c'); })),
  schneemann: () => gs('sm', () => SP(11, 17, 5, 15, (R, P, L, E, S) => { S(5, 15.4, 5, 1.8); E(5, 12, 4, 3.4, WHT); E(5, 7, 3, 2.8, WHT); E(5, 3.4, 2.2, 2.2, WHT); R(7, 11, 2, 4, '#d4dde4'); R(7, 6, 1, 3, '#d4dde4'); P(6, 3, '#d4dde4');
    P(4, 3, '#1e1c22'); P(6, 3, '#1e1c22'); P(5, 4, '#e07a2c'); P(4, 4, '#e07a2c'); R(3, 5, 5, 1, '#c8302c'); R(7, 6, 1, 2, '#c8302c'); P(5, 8, '#1e1c22'); P(5, 11, '#1e1c22'); R(3, 0, 5, 2, '#2a2a30'); R(2, 2, 7, 1, '#2a2a30'); L(1, 8, 0, 6, WOODD); L(9, 8, 10, 6, WOODD); })),
  // Hund (4 Fellfarben), wedelt; Hundehütte
  hund: (k, f) => gs('hu' + k + f, () => SP(13, 9, 6, 8, (R, P, L, E, S) => { const c = ['#b8844a', '#f2efe6', '#3a2a20', '#d8b070'][k & 3], d = tone(c, -0.3), l = tone(c, 0.18); S(6, 8.2, 5.4, 1.4);
    R(2, 3, 7, 3, c); R(2, 3, 7, 1, l); R(2, 5, 7, 1, d); R(8, 1, 4, 4, c); R(8, 1, 3, 1, l); P(12, 3, c); P(12, 3, '#1e1c22'); P(10, 2, '#1e1c22'); R(8, 0, 1, 2, d); P(11, 0, d); R(2, 6, 1, 2, c); R(4, 6, 1, 2, d); R(7, 6, 1, 2, c); R(8, 6, 1, 2, d); R(8, 4, 2, 1, '#c8302c');
    if (f) { P(1, 2, c); P(0, 1, c); } else { P(1, 3, c); P(0, 3, l); } if ((k & 3) === 1) { R(4, 3, 2, 2, '#3a2a20'); P(9, 1, '#3a2a20'); } })),
  huette: w => gs('hh' + w, () => SP(21, 22, 9, 17, (R, P, L, E, S) => { S(9, 18, 9.5, 3.2); const oy = 5, rf = w ? SNOW : '#a83a2c', rfd = w ? '#d4dde4' : '#7c1c30', rfl = w ? '#ffffff' : '#c8503c';
    for (let x = 0; x <= 8; x++) { const gy = oy + 12 + x * 0.5, gb = 4 * (1 - Math.abs(x - 4) / 4), t = Math.round(gy - 7 - gb); for (let y = t; y <= Math.round(gy); y++) P(x, y, (y - t) % 3 === 2 ? '#8a5a34' : '#b8844a'); P(x, t, '#d09a5a'); }   // Giebelwand vorn links (hell)
    for (let x = 9; x <= 17; x++) { const gy = oy + 16 - (x - 8) * 0.5; for (let y = Math.round(gy - 7); y <= Math.round(gy); y++) P(x, y, (x % 3) === 0 ? '#5a3a20' : WOODD); }   // Seitenwand rechts (Schatten)
    R(3, oy + 9, 3, 6, '#2a1c18'); P(4, oy + 8, '#2a1c18'); R(3, oy + 14, 3, 1, '#1e1410'); P(3, oy + 15, '#2a1c18'); P(4, oy + 15, '#2a1c18'); P(5, oy + 16, '#2a1c18');
    for (let k = -1; k <= 10; k++) { const ax = 4 + k, ay = oy + 3 - k * 0.5, bx = 9 + k, by = oy + 10 - k * 0.5; L(ax, ay, bx, by, rfd); L(ax, ay + 1, bx, by + 1, rfd); }   // Dachfläche rechts
    for (let k = -1; k <= 10; k++) { P(4 + k, oy + 3 - k * 0.5, rfl); P(4 + k, oy + 2 - k * 0.5, rf); }   // First
    for (let x = -1; x <= 4; x++) { const y = oy + 14 + x * 0.5 - 7 - 4 * (1 - Math.abs(x - 4) / 4); P(x, y - 1, rf); P(x, y - 2, rfl); } })),
  katze: (k, f) => gs('ka' + k + f, () => SP(9, 8, 4, 7, (R, P, L, E, S) => { const c = ['#e07a2c', '#3a3c44', '#f2efe6', '#b8a898'][k & 3], d = tone(c, -0.3); S(4, 7.2, 3.6, 1.2);
    R(2, 3, 4, 4, c); R(5, 3, 1, 4, d); R(3, 0, 3, 3, c); P(3, 0, c); P(5, 0, c); P(4, 0, 0 ? c : '#00000000'); P(3, 1, '#2a3a1c'); P(5, 1, '#2a3a1c'); P(4, 2, '#e8908a'); R(2, 6, 1, 1, tone(c, 0.2)); R(4, 6, 1, 1, tone(c, 0.2));
    if (f) { P(6, 6, c); P(7, 5, c); P(8, 4, c); } else { P(6, 6, c); P(7, 6, c); P(8, 5, c); } if ((k & 3) === 0) { P(3, 4, d); P(4, 5, d); } })),
  // Fahrrad (lehnt, entlang +X)
  rad: k => gs('rd' + k, () => SP(19, 14, 9, 12, (R, P, L, E, S) => { const c = ['#c8302c', '#2c58b0', '#e0b040', '#32a8a0', '#7a4ab0', '#2e8a44'][k % 6], ring = (cx, cy) => { for (let a = 0; a < 16; a++) P(cx + Math.cos(a / 16 * 6.283) * 3, cy + Math.sin(a / 16 * 6.283) * 3, '#2a2a30'); P(cx, cy, MET); P(cx - 1, cy - 1, MET); P(cx + 1, cy + 1, MET); };
    S(9, 12.2, 8, 1.6); ring(4, 7); ring(14, 10); L(4, 7, 8, 9, c); L(8, 9, 14, 10, c); L(8, 9, 7, 3, c); L(7, 3, 12, 5, c); L(12, 5, 14, 10, c); L(12, 5, 12, 2, METD); L(11, 1, 14, 2, '#2a2a30'); R(5, 2, 3, 1, '#2a2a30'); P(8, 9, METD); })),
  // Sitzplatz arm: Klappstuhl + Getränkekiste
  klapp: w => gs('kl' + w, () => SP(19, 15, 9, 12, (R, P, L, E, S) => { S(6, 12.4, 5, 1.6); S(14, 13, 3.6, 1.4); const t = '#3fa8a0', td = '#2a7a74';
    L(2, 12, 5, 4, MET); L(9, 12, 6, 4, METD); L(3, 12, 8, 7, MET); R(3, 7, 6, 1, t); R(3, 8, 6, 1, td); L(5, 1, 5, 5, MET); L(9, 3, 9, 7, METD); R(5, 1, 5, 2, t); R(5, 3, 5, 1, '#f2efe6'); R(5, 4, 5, 1, t); P(9, 2, td); if (w) R(3, 6, 6, 1, SNOW);
    R(12, 9, 5, 4, '#c8302c'); R(12, 9, 5, 1, '#e85a48'); R(16, 9, 1, 4, '#8a1f1c'); R(13, 8, 1, 1, '#6a4a2a'); R(15, 8, 1, 1, '#2e8a44'); })),
  // Sitzplatz normal: Tisch, zwei weiße Stühle, Sonnenschirm (im Winter zugeklappt)
  sitz: (w, k) => gs('si' + w + k, () => SP(31, 34, 15, 27, (R, P, L, E, S) => { const c1 = ['#e07a2c', '#c8302c', '#2e8a44', '#2c58b0'][k & 3], c2 = WHT; S(15, 27.6, 12, 4.6);
    const chair = (x, y, m) => { R(x, y - 7, 1, 7, WHT); R(x + (m ? -4 : 4), y - 3, 1, 4, WHD); L(x, y - 3, x + (m ? -4 : 4), y - 2, WHT); R(x + (m ? -3 : 1), y - 3, 3, 1, WHT); R(x, y - 7, 1, 1, WHT); L(x, y - 7, x + (m ? -1 : 1), y - 6, WHD); if (w) R(x + (m ? -3 : 1), y - 4, 3, 1, SNOW); };
    chair(4, 26, 0); chair(26, 29, 1);
    E(15, 21, 6, 2.6, WHT); R(9, 21, 13, 1, WHD); E(15, 20.4, 6, 2.4, WHT); R(15, 22, 1, 6, MET); R(13, 28, 5, 1, METD); if (!w) { R(12, 19, 2, 2, '#f0c82c'); P(12, 18, '#f0c82c'); R(17, 20, 2, 1, '#7ab4dc'); P(17, 19, '#bfe8f4'); } else E(15, 20, 5, 1.6, SNOW);
    R(15, 3, 1, 17, MET);
    if (w) { for (let j = 0; j < 12; j++) { R(14, 4 + j, 3, 1, j % 4 < 2 ? c1 : c2); P(16, 4 + j, tone(j % 4 < 2 ? c1 : c2, -0.25)); } P(15, 3, SNOW); }
    else { for (let j = 0; j < 7; j++) { const hw = [2, 5, 8, 10, 12, 13, 14][j]; for (let i = -hw; i <= hw; i++) { const seg = Math.floor((i + 15) / 5) & 1, cc = seg ? c1 : c2; P(15 + i, 2 + j, i > hw * 0.45 ? tone(cc, -0.22) : i < -hw * 0.5 ? tone(cc, 0.15) : cc); } } for (let i = -14; i <= 14; i += 5) R(15 + i - 1, 9, 3, 1, (Math.floor((i + 15) / 5) & 1) ? tone(c1, -0.2) : WHD); P(15, 1, MET); } })),
  // Sitzplatz wohlhabend: Hollywoodschaukel mit Dach
  holly: (w, k) => gs('ho' + w + k, () => SP(32, 40, 15, 31, (R, P, L, E, S) => { const c = ['#3c8a6a', '#c8642a', '#2c58b0', '#b04a7a'][k & 3], cd = tone(c, -0.28), cu = '#e8c060', cud = '#b89030', Ax = 9, Ay = 24, Bx = 27, By = 33, top = 21; S(15, 32, 13, 4.6);
    R(Ax, Ay - top, 1, top, WHD); R(Bx, By - top, 1, top, WHD);   // hintere Pfosten
    for (let i = 1; i < 18; i++) { const x = Ax + i, y = Ay + i * 0.5; R(x, y - 12, 1, 6, i % 4 === 0 ? cud : cu); P(x, y - 13, '#f0d078'); }   // Rückenlehne
    for (let j = 0; j <= 4; j++) for (let i = 1; i < 18; i++) { const x = Ax + i - j, y = Ay + i * 0.5 + j * 0.5 - 6; P(x, y, j === 4 ? cud : i % 4 === 0 ? '#d8b050' : '#f0d078'); if (j === 4) P(x, y + 1, '#8a6a2c'); }   // Sitzpolster
    R(Ax - 5, Ay + 3 - top, 1, top, WHT); R(Bx - 5, By + 3 - top, 1, top, WHT);   // vordere Pfosten
    L(Ax - 4, Ay - 3, Ax, Ay - 5, MET); L(Bx - 4, By - 3, Bx, By - 5, MET);
    for (let j = -1; j <= 6; j++) for (let i = -1; i <= 19; i++) { const x = Ax + i - j, y = Ay - top + i * 0.5 + j * 0.5 - 1, st = (Math.floor((i + 1) / 3) & 1) ? WHT : c; P(x, y, j === 6 ? tone(st, -0.25) : st); if (j === 6) P(x, y + 1, (Math.floor((i + 1) / 3) & 1) ? WHD : cd); }   // gestreiftes Dach
    if (w) for (let i = -1; i <= 19; i++) for (let j = -1; j <= 3; j++) P(Ax + i - j, Ay - top + i * 0.5 + j * 0.5 - 2, SNOW); })),
  // Planschbecken / Pool (wohlhabend); f = Glitzern, w = Winter (Eis)
  pool: (f, w) => gs('po' + f + w, () => SP(33, 19, 16, 10, (R, P, L, E, S) => { E(16, 10.5, 16, 8, '#d8d2c2'); E(16, 9.5, 16, 8, WHT); E(16, 9.8, 13.6, 6.4, w ? '#cfe0ea' : '#3a94c0'); E(16, 10.4, 12.6, 5.6, w ? '#dfeaf0' : '#6ab8d8');
    if (!w) { for (const [x, y] of f ? [[9, 9], [17, 7], [22, 11], [13, 13]] : [[11, 8], [19, 9], [24, 10], [15, 12], [8, 11]]) R(x, y, 3, 1, '#bfe8f4'); E(21, 12, 2.2, 1.4, '#e0509a'); E(21, 11.6, 1.2, 0.7, '#6ab8d8'); } else { L(8, 9, 14, 12, WHT); L(18, 7, 23, 10, WHT); }
    R(29, 3, 1, 7, MET); R(27, 3, 3, 1, MET); R(27, 3, 1, 4, METD); })),
  // Gemüsebeet (8×4 Einheiten, entlang +X); s = Jahreszeit
  beet: s => gs('be' + s, () => SP(27, 15, 13, 8, (R, P, L, E, S) => { const soil = s === 3 ? '#dfe6ea' : '#6a4a30', so2 = s === 3 ? '#c8d2d8' : '#553a24';
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const x = 9 + i * 2 - j * 2, y = 1 + i + j; R(x, y, 4, 2, (i + j) & 1 ? soil : so2); }
    L(8, 1, 0, 5, WOOD); L(0, 6, 16, 14, WOODD); L(26, 9, 17, 14, WOODD); L(9, 0, 26, 8, WOOD);
    if (s !== 3 && s !== 4) for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const x = 9 + i * 2 - j * 2.4, y = 2 + i + j * 1.2, k = (i + j * 3) % 4, gcol = k === 0 ? '#4e9a48' : k === 1 ? '#7ac060' : k === 2 ? '#3e7a3a' : '#5aa850'; R(x, y - 1, 2, 2, gcol); P(x, y - 2, tone(gcol, 0.2)); if (k === 1 && s > 0) P(x + 1, y - 1, j === 1 ? '#c8302c' : '#e07a2c'); if (k === 3 && s === 2) P(x, y - 1, '#e0a030'); }
    R(24, 2, 1, 8, WOODD); R(23, 2, 3, 1, WOOD); })),
  kuebel: (k, s) => gs('ku' + k + s, () => SP(7, 9, 3, 7, (R, P, L, E, S) => { S(3, 7.4, 3, 1.2); R(1, 4, 5, 4, '#b5623c'); R(1, 4, 5, 1, '#d07a4c'); R(5, 5, 1, 3, '#8a4628'); if (s === 3) { R(1, 3, 5, 1, SNOW); return; } if (s === 4) { R(1, 3, 5, 1, '#5a3e2a'); P(2, 2, '#3e6a3a'); P(3, 1, '#2e5a34'); P(4, 2, '#3e6a3a'); P(3, 2, '#4a7a44'); return; }   /* 28-WINTER: Winter ohne Schnee */ R(1, 2, 5, 2, '#3e7a3a'); P(3, 1, '#4e9a48'); P(0, 3, '#4e9a48'); P(6, 3, '#3e7a3a'); if (s < 2) { const f = ['#e0509a', '#f0c82c', '#c8302c', '#f2efe6', '#7a4ab0'][k % 5]; P(1, 1, f); P(3, 0, f); P(5, 2, f); P(2, 3, tone(f, 0.3)); P(4, 1, f); } })),
  huhn: (k, f) => gs('hn' + k + f, () => SP(7, 7, 3, 6, (R, P, L, E, S) => { const c = ['#f2efe6', '#b8703c', '#3a2a20'][k % 3]; S(3, 6.2, 2.6, 1); R(1, 2, 4, 3, c); R(1, 4, 4, 1, tone(c, -0.25)); R(4, 0 + f, 2, 3, c); P(6, 1 + f, '#e0a030'); P(4, 0 + f - 0, '#c8302c'); P(5, 0 + f, '#1e1c22'); P(0, 1, c); P(2, 5, '#e0a030'); P(4, 5, '#e0a030'); })),
  flamingo: () => gs('fl', () => SP(7, 13, 3, 12, (R, P, L, E, S) => { S(3, 12.2, 2.4, 1); R(3, 7, 1, 5, '#e0509a'); E(3, 5.4, 2.6, 1.8, '#ff7ab0'); R(1, 6, 4, 1, '#e0509a'); R(5, 1, 1, 4, '#ff7ab0'); R(5, 0, 2, 1, '#ff7ab0'); P(6, 1, '#1e1c22'); P(5, 0, '#ffb0d0'); })),
  ball: k => gs('ba' + k, () => SP(5, 5, 2, 4, (R, P, L, E, S) => { S(2, 4.2, 2.2, 0.9); const c = ['#c8302c', '#2c58b0', '#f0c82c'][k % 3]; R(1, 0, 3, 4, c); R(0, 1, 5, 2, c); P(1, 1, WHT); P(2, 0, WHT); P(3, 3, tone(c, -0.3)); P(4, 2, tone(c, -0.3)); })),
  bank: w => gs('bk' + w, () => SP(21, 14, 10, 11, (R, P, L, E, S) => { S(10, 11.6, 9, 2.4); for (let i = 0; i < 14; i++) { const x = 3 + i, y = 3 + i * 0.5; R(x, y - 3, 1, 3, i % 5 === 4 ? WOODD : '#8a5a34'); R(x, y + 1, 1, 2, WOOD); P(x, y + 3, WOODD); if (w) P(x, y, SNOW); } R(3, 4, 1, 7, METD); R(16, 10, 1, 4, METD); R(6, 7, 1, 5, METD); })),
};
// ---------- Gärten: was steht wo (einmal je Haus, neu wenn sich Haus/Bewohner/Jahreszeit ändern) ----------
const LAY = new Map(); let BI = new Map(), layTick = 0;
const hsh = (a, b, c) => A.hash(a | 0, b | 0, c | 0);
function layout(b, s, info) {
  const sp = s.spr, cw = sp.fw * 8, ch = sp.fh * 8, hw = sp.hw, hm = sp.hmap, occ = new Uint8Array(cw * ch), seed = info.seed, items = [];
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const k = j * cw + i; if (i === 0 || j === 0 || i === cw - 1 || j === ch - 1 || hm[(j + 16) * hw + i + 16] > 0) { occ[k] = 1; continue; }
    const X = i * 2 + 1, Y = j * 2 + 1, px = sp.ax + Math.round(X - Y), py = sp.ay + Math.round((X + Y) / 2); if (px < 0 || py < 0 || px >= sp.w || py >= sp.h) { occ[k] = 1; continue; }
    const q = py * sp.w + px, d = sp.dep[q]; if (d < -1e8 || Math.abs(d - (X + Y)) > 1.7) { occ[k] = 1; continue; }   // Boden dort nicht zu sehen (verdeckt) oder etwas steht darauf
    const r = sp.alb[q * 3], g2 = sp.alb[q * 3 + 1], bb = sp.alb[q * 3 + 2]; occ[k] = g2 > r * 1.1 && g2 > bb * 1.2 ? 0 : 2; }   // 0 = Rasen, 2 = Pflaster/Kies
  { const dr = sp.door || [sp.fw / 2, sp.fh], di = Math.round(dr[0] * 8), dj = Math.round(dr[1] * 8), mark = (i, j) => { if (i >= 0 && j >= 0 && i < cw && j < ch && !occ[j * cw + i]) occ[j * cw + i] = 3; };   // Weg zur Tür frei lassen
    if (dj >= ch - 1) for (let j = ch - 1; j > ch - 9; j--) for (let a = -2; a <= 1; a++) mark(di + a, j); else if (di >= cw - 1) for (let i = cw - 1; i > cw - 9; i--) for (let a = -2; a <= 1; a++) mark(i, dj + a); else if (dj <= 0) for (let j = 0; j < 8; j++) for (let a = -2; a <= 1; a++) mark(di + a, j); else for (let i = 0; i < 8; i++) for (let a = -2; a <= 1; a++) mark(i, dj + a); }
  // Platz suchen: fw×fh Zellen (je 2 Einheiten); hard = darf auch auf Pflaster. Liefert Mitte in Welt-Einheiten
  const place = (id, fw, fh, hard, turn, o) => { const cand = []; for (const t of turn ? [0, 1] : [0]) { const a = t ? fh : fw, c = t ? fw : fh; for (let j = 1; j + c < ch; j++) for (let i = 1; i + a < cw; i++) { let ok = true; for (let y = 0; y < c && ok; y++) for (let x = 0; x < a; x++) { const v = occ[(j + y) * cw + i + x]; if (v === 1 || v === 3 || v > 3 || (v === 2 && !hard)) { ok = false; break; } } if (ok) cand.push([hsh(i * 7 + t, j * 13, seed + id.length * 31 + id.charCodeAt(0)) - (i + j) * 0.012, i, j, t, a, c]); } }
    if (!cand.length) return null; cand.sort((p, q) => p[0] - q[0]); const [, i, j, t, a, c] = cand[0]; for (let y = -1; y <= c; y++) for (let x = -1; x <= a; x++) { const xx = i + x, yy = j + y; if (xx >= 0 && yy >= 0 && xx < cw && yy < ch && occ[yy * cw + xx] !== 1) occ[yy * cw + xx] = 4; }
    const it = Object.assign({ id, X: s.tx * 16 + (i + a / 2) * 2, Y: s.ty * 16 + (j + c / 2) * 2, t }, o || {}); items.push(it); return it; };
  const G0 = b.garden || [], has = c => G0.includes(c), win = info.season === 3, sd = seed >>> 3;
  if (info.kids > 0) { if (win && info.snow) place('schneemann', 2, 2, false, false); else if (!has(9) && place('schaukel', 6, 3, false, true)) { /* steht */ } else place('sand', 4, 4, false, false); if (!win) place('ball', 1, 1, true, false, { k: sd }); }
  if (info.pet === 1 && !info.block) { place('huette', 4, 4, false, false); place('hund', 3, 2, true, false, { k: info.petSeed, m: sd & 1 }); } else if (info.pet === 2) place('katze', 2, 1, true, false, { k: info.petSeed, m: (sd >> 1) & 1 });
  if (info.n > 0 && !has(1)) place('leine', 7, 2, false, true);
  if (info.n > 0) { if (info.block) place('bank', 5, 2, true, true); else if (info.tier === 0 || info.trailer) place('klapp', 4, 2, true, false, { m: sd & 1 }); else if (info.tier === 1) place('sitz', 6, 5, true, false, { k: sd }) || place('klapp', 4, 2, true, false, { m: sd & 1 }); else { place('holly', 6, 4, true, false, { k: sd }) || place('sitz', 6, 5, true, false, { k: sd }); if (!has(5)) place('pool', 8, 7, false, false); } }
  if (!info.block && info.n > 0) place('grill', 2, 2, true, false);
  if (!info.block) place('zwerg', 1, 1, false, false, { k: sd });
  if (!info.block && !info.trailer && info.tier > 0 && !info.kids && !has(4)) place('beet', 6, 4, false, true);
  if (info.n > 0) place('rad', 4, 1, true, true, { k: sd >> 2 }); if (info.n > 2) place('rad', 4, 1, true, true, { k: (sd >> 2) + 3 });
  if (info.hof) for (let k = 0; k < 3; k++) place('huhn', 1, 1, true, false, { k, m: k & 1 });
  if (info.trailer) place('flamingo', 1, 1, false, false);
  place('kuebel', 1, 1, true, false, { k: sd }); if (info.tier > 0) place('kuebel', 1, 1, true, false, { k: sd + 2 });
  return items;
}
function gardens(cx, cy, list) {
  let n = 0; const H = window.HAUS; if (!H || !H.gartenInfo) { ST.drawnG = 0; return; }
  const VW = P.VW, VH = P.VH, OX = P.OX, OY = P.OY, S = SIM.S, tk = SIM.clockT || 0, hour = (S.time || 0) * 24, dark = P.F.dark;
  if (idxInst !== BI.inst) { BI = new Map(); BI.inst = idxInst; for (const s of idxInst) if (s.isB && s.ref && s.ref.id) BI.set(s.ref.id, s); }
  const vis = []; for (const s of BI.values()) { const sp = s.spr, X = (s.tx + sp.fw / 2) * 16, Y = (s.ty + sp.fh / 2) * 16, sx = OX + X - Y - cx, sy = OY + (X + Y) / 2 - cy, m = (sp.fw + sp.fh) * 16; if (sx < -m || sy < -m || sx > VW + m || sy > VH + m) continue; const d = SIM.BDEF[s.ref.t]; if (!d || !d.cap) continue; vis.push([(sx - VW / 2) ** 2 + (sy - VH / 2) ** 2, s]); }
  if (vis.length > MAXG && !FO) { vis.sort((p, q) => p[0] - q[0]); vis.length = MAXG; }
  let fresh = 0; layTick++;
  for (const [, s] of vis) { const b = s.ref; let L = LAY.get(b.id);
    if (!L || L.spr !== s.spr || (layTick - L.tick > 150 && fresh < 3)) { let info = null; try { info = H.gartenInfo(b); } catch (er) { info = null; } if (!info) continue; fresh++; info.snow = (S.snow || 0) >= 0.3 ? 1 : 0;   // 28-WINTER: Garten-Schneemann nur bei liegendem Schnee
      const sig = [info.tier, info.kids, info.n, info.season, info.snow, info.pet, (b.garden || []).join(''), info.tops.map(t => t[0] + t[1]).join('')].join('|');
      if (!L || L.spr !== s.spr || L.sig !== sig) { let items = []; try { items = layout(b, s, info); } catch (er) { items = []; } L = { spr: s.spr, sig, items, info, tick: layTick }; LAY.set(b.id, L); } else { L.info = info; L.tick = layTick; } }
    const info = L.info, winS = info.season === 3 ? 1 : 0, win = winS && (S.snow || 0) >= 0.25 ? 1 : 0, sea = win ? 3 : winS ? 4 : info.season, day = hour >= 7.5 && hour < 20.5 && dark < 0.5, out = day && !info.rain; n++;
    for (const it of L.items) { let sp = null, id = it.id;
      if (id === 'zwerg') sp = ART.zwerg(it.k, win); else if (id === 'kuebel') sp = ART.kuebel(it.k, sea);
      else if (id === 'grill') { const on = !winS && !info.rain && hour >= 17 && hour < 20.5 && info.home > 0 && ((info.seed >> 9) + (S.day | 0)) % 3 !== 0 ? 1 : 0; sp = ART.grill(info.tier > 0 ? 1 : 0, on, win); if (on) for (let q = 0; q < 3; q++) { const f = (tk * 1.6 + q * 0.37) % 1; list.push({ t: 2, h: ART.rauch(q & 1), X: it.X, Y: it.Y, z: it.X + it.Y + 0.5, zo: (info.tier > 0 ? 9 : 4) + f * 9, xo: Math.sin(f * 5 + q * 2) * 2 + f * 2, a: 1 - f, nosh: 1 }); } }
      else if (id === 'leine') { const full = out && !winS && info.tops.length ? info.tops : []; sp = ART.leine(full, full.length ? Math.floor(tk * 1.3 + info.seed) & 1 : 0, win); }
      else if (id === 'schaukel') sp = ART.schaukel(out && !winS && info.kidsHome > 0 ? Math.round(Math.sin(tk * 3)) : 0, win);
      else if (id === 'sand') sp = ART.sand(); else if (id === 'schneemann') { if (!win) continue; sp = ART.schneemann(); } else if (id === 'ball') sp = ART.ball(it.k);
      else if (id === 'huette') sp = ART.huette(win); else if (id === 'hund') { if (dark > 0.7 || info.rain) continue; sp = ART.hund(it.k, Math.floor(tk * 4 + info.seed) & 1); }
      else if (id === 'katze') { if (info.rain || (Math.floor(hour / 3) + info.seed) % 3 === 0) continue; sp = ART.katze(it.k, Math.floor(tk * 0.8 + info.seed) & 1); }
      else if (id === 'klapp') sp = ART.klapp(win); else if (id === 'sitz') sp = ART.sitz(win, it.k); else if (id === 'holly') sp = ART.holly(win, it.k); else if (id === 'pool') sp = ART.pool(Math.floor(tk * 1.5) & 1, win);
      else if (id === 'beet') sp = ART.beet(sea); else if (id === 'rad') { if (winS && (it.k & 1)) continue; sp = ART.rad(it.k); } else if (id === 'huhn') { if (dark > 0.6) continue; sp = ART.huhn(it.k, Math.floor(tk * 2 + it.k * 1.7) % 4 === 0 ? 1 : 0); }
      else if (id === 'flamingo') sp = ART.flamingo(); else if (id === 'bank') sp = ART.bank(win);
      if (!sp) continue; if (it.t || it.m) sp = sp.f || (sp.f = flip(sp));
      list.push({ t: 2, h: sp, X: it.X, Y: it.Y, z: it.X + it.Y, zo: 0, xo: 0, a: 1 }); } }
  ST.drawnG = n;
}
// Garten-Bild zeichnen: steht auf dem Boden bei (X, Y); Licht vom Boden an seinem Fuß (liegt es im Hausschatten, ist es dunkel), Lampen nachts inklusive
const UPS = new WeakMap(); function gross(s) { let r = UPS.get(s); if (r) return r; const f = K >> 1, w = s.w * f, h = s.h * f, rgb = new Uint32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) rgb[y * w + x] = s.rgb[((y / f) | 0) * s.w + ((x / f) | 0)]; r = { w, h, ax: s.ax * f, ay: s.ay * f, rgb, w0: s.w }; UPS.set(s, r); return r; }   /* 34-HD: Garten-Bilder haben 2 Punkte je Welt-Punkt; bei K = 4 jeder Punkt doppelt */
function drawFlat(it, cx, cy) {
  const h = K === 2 ? it.h : gross(it.h), VW = P.VW, W = P.W, F = P.F, KIND = P.KIND, DEP = P.DEP, ALIN = P.ALIN, OW = outW, OH = outH;
  const sxW = P.OX + it.X - it.Y, syW = P.OY + (it.X + it.Y) / 2, X0 = Math.floor((sxW - cx) * K + K / 2 + it.xo * (K >> 1)) - h.ax, Y0 = Math.floor((syW - cy) * K + K / 2 - it.zo * K) - h.ay;
  if (X0 >= OW || Y0 >= OH || X0 + h.w <= 0 || Y0 + h.h <= 0) return;
  const fx = Math.round(sxW), fy = Math.round(syW); if (fx < 1 || fy < 1 || fx >= W - 1 || fy >= P.H - 1) return; const fi = fy * W + fx, j = fi * 3;
  const roh = !KIND[fi] /* 48-FEHLER */, sky = roh ? 1 : P.SKY[fi] / 255, sd = roh ? 200 : P.SUNB[fi], il = F.lamp / P.LSC, lr = F.amb[0] * sky + F.sun[0] / 255 * sd + P.LD[j] * il, lg = F.amb[1] * sky + F.sun[1] / 255 * sd + P.LD[j + 1] * il, lb = F.amb[2] * sky + F.sun[2] / 255 * sd + P.LD[j + 2] * il;
  const D = it.X + it.Y + 3, rgb = h.rgb, al = it.a, y0 = Math.max(0, -Y0), y1 = Math.min(h.h, OH - Y0), x0 = Math.max(0, -X0), x1 = Math.min(h.w, OW - X0), glow = F.emiK * 1.4;
  for (let y = y0; y < y1; y++) { const Y2 = y + Y0, vy = Y2 >> KS, wrow = (vy + cy) * W + cx, ro = y * h.w, Dc = D + (h.ay - y) / K + it.zo;
    for (let x = x0; x < x1; x++) { const pv = rgb[ro + x]; let a = pv >>> 24; if (!a) continue; const X2 = x + X0, vx = X2 >> KS, wi = wrow + vx; if (KIND[wi] === 2 && DEP[wi] > Dc) continue;
      if (al < 1) a = (a * al) | 0; const rr = pv & 255, gg = (pv >> 8) & 255, bb = (pv >> 16) & 255; let r = ALIN[rr] * lr, g2 = ALIN[gg] * lg, b = ALIN[bb] * lb;
      if (rr > 240 && gg > 120 && gg < 215 && bb < 110 && it.h.w === 11) { r += ALIN[rr] * glow; g2 += ALIN[gg] * glow; b += ALIN[bb] * glow; }   // Glut im Grill leuchtet
      put(Y2 * OW + X2, vy * VW + vx, X2, Y2, r, g2, b, a, true); } }
}

// ---------- je Bild (von render.js) ----------
function frame(api, real) {
  frameNo++; if (!api) { REG.c = REG.cm = 0; /* Übersicht: hier kostet HD nichts, die Grafikstufe regelt */ hide(); return; }
  if (!P) { P = api; REG.t0 = performance.now(); thresholds(); } P = api;
  if (!api.busy) bauHd = null; else if (bauHd === null) bauHd = coarse() && regAn && REG.fps >= 50 && (alpha > 0 || api.SCALE < zLo);   /* 34-HANDY: beim Bauen bleibt HD an, wenn vorher genug Luft war */
  const z = api.SCALE, busy = document.body.classList.contains('mo-foto') || (api.busy && !bauHd && !(window.matchMedia && matchMedia('(pointer:fine)').matches && innerWidth >= 1024 && /^(high|ultra)$/.test((window.GQ && GQ.lvl) || '')));   // ZOOMSCHARF: Bau-Werkzeuge (Straße, Gebäude, Flächen) schalten die feine Ebene nur noch am Handy/kleiner Grafikstufe ab (Leistung); am PC (Maus, ≥1024 breit, Stufe hoch) bleibt sie an – Vorschau/Raster kommen wie Markierungen aus dem normalen Bild darüber; neu gebaute Felder werden über NAH.dirty nur dort neu gerechnet
  if (++thrN > 30) { thrN = 0; thresholds(); }   // Grafikstufe kann sich ändern
  sonneNeu(); regeln(performance.now(), z); REG.cm = 0;
  if (Math.abs(z - zLast) > 1e-4) zW = performance.now(); if (z > zLast + 1e-4) zT = performance.now(); zLast = z;   // wird gerade hineingezoomt? Dann schon kurz vor der Schwelle vorbereiten
  let zu = regAn && vorsicht() && z < zAlt && (!REG.luft || (!REG.ok && zLo < zAlt && zLo === zStart() && z < zLo + 0.5));   /* 34-HANDY: noch keine Luft gemessen – nicht für 10 % Einblendung schon alles rechnen (das Spiel startet am Handy bei Zoom 2 bis 2,5) */
  if (zu) zuDa = true; else if (zuDa) { if (z >= zAlt || wechselFrei() || !REG.erst /* 75-START: war das Gerät nur beim Laden langsam, wird es einmal von selbst fein, sobald Luft gemessen ist – sonst blieb das Bild bis zum ersten Zoomen grob */) { zuDa = false; REG.erst = 1; } else zu = true; }   /* 61-RUHE: Luft gemessen – HD kommt trotzdem erst beim nächsten Zoomen, nicht mitten im Hinsehen */
  let tgt = OFF || hdW() === 'aus' || busy || zu ? 0 : z >= zLo + 0.3 ? 1 : 0; /* 61-RUHE: ganz oder gar nicht (kein halb durchsichtiges Feinbild im Stand) */ if (FORCE != null && !OFF) tgt = FORCE;
  const r = Math.min(0.1, real || 0.016); alpha += (tgt - alpha) * Math.min(1, r * 9); if (Math.abs(tgt - alpha) < 0.012) alpha = tgt;
  { const w = wahlK(z), k = w > K && alpha >= 1 && !KF && !wechselFrei() ? K : w; /* 61-RUHE: hinauf auf 4-fach nur rund ums Zoomen, hinunter immer */ if (k !== K) { waehle(k); cW = -1; cOk = false; if (k === 4) K4N++; else K4AUS = performance.now(); } if (K === 2 && K4AUS && performance.now() - K4AUS > 15000 && BU[4]) { K4AUS = 0; BU[4].CH.clear(); } }   /* 34-FEIN */
  const cx = Math.floor(api.cam.x), cy = Math.floor(api.cam.y), arb = K === 4 ? work4 : work;
  if (alpha <= 0) { hide(); if (REC.length) REC.length = 0; api.rec = null; if (!OFF && hdW() !== 'aus' && !busy && !zu && z > zLo - 0.7 && performance.now() - zT < 1200) { try { arb(cx, cy); } catch (er) { /* nächstes Bild */ } } return; }
  const t0 = performance.now(); ensureCanvas(); api.rec = REC;
  let tc = 0; try { arb(cx, cy); tc = performance.now(); if (compose(r)) { const st = cv.style, gs = api.cvs.style; if (st.width !== gs.width) st.width = gs.width; if (st.height !== gs.height) st.height = gs.height; const op = alpha >= 1 ? '1' : alpha.toFixed(3); if (st.opacity !== op) st.opacity = op; if (st.display !== 'block') st.display = 'block'; } else hide(); }
  catch (er) { hide(); if (!frame.err) { frame.err = 1; console.error('NAH', er); } }
  REC.length = 0; { const n1 = performance.now(), d = n1 - t0; REG.cm = tc ? n1 - tc : d; ST.ms = ST.ms * 0.9 + d * 0.1; }
}
// ---------- 34-HD: Feinheit erzwingen (2 oder 4; null = automatisch) ----------
function setK(n) { KF = n === 4 ? 4 : n === 2 ? 2 : null; return KF || 'auto'; }   // 2 oder 4 erzwingen, null = automatisch (34-FEIN)
// ---------- 34-HD: ein stehendes Foto (js/foto.js über render.js VIEW.foto) ----------
// an(api) → render() füllt REC → vor(api, ms) bis offen = 0 → mal(api) = Leinwand der feinen Ebene (ohne Deckel, ohne Einblenden) → aus()
const FOTO_NAH = {
  an(api, k) { this.k0 = K; waehle(k === 4 ? 4 : 2); FO = true; P = api; REC.length = 0; api.rec = REC; }, neu() { REC.length = 0; },
  vorab(api) { P = api; sonneNeu(); frameNo++; index(); const cx = api.cam.x, cy = api.cam.y; for (const s of P.inst) if (s.bx < cx + api.VW + 64 && s.by < cy + api.VH + 64 && s.bx + s.spr.w > cx - 64 && s.by + s.spr.h > cy - 64) hiOf(s.spr, 1); while (MQ.length && HW && HW.ok && buildModel()) { /* Bau-Thread füttern, während das Licht noch bäckt */ } },
  vor(api, ms) { const t0 = performance.now(), tE = t0 + ms, W2 = (sonneNeu(), api.VW), H2 = api.VH, cx = Math.floor(api.cam.x), cy = Math.floor(api.cam.y); P = api; frameNo++; index();
    let m = 0, f = 0, k = 0; const seen = new Set(), will = sp => { if (seen.has(sp)) return; seen.add(sp); if (!hiOf(sp, 1)) m++; };
    for (const s of P.inst) if (s.bx < cx + W2 + 64 && s.by < cy + H2 + 64 && s.bx + s.spr.w > cx - 64 && s.by + s.spr.h > cy - 64) will(s.spr);
    for (let q = 0; q < REC.length; q += 6) { const e = REC[q], sp = REC[q + 1]; if (!e) { if (REC[q + 5] !== -1) will(sp); /* 46-REIHE */ } else if (e.kind !== 'ghost' && sp._nk && sp.a) { if (!figHi(sp, q) && sp[NHK] !== null) f++; } }
    while (MQ.length) { if (!buildModel() || performance.now() > tE) break; }
    while (FQ.length && FWN < 8 && performance.now() < tE) buildFig();
    vtA = cx >> 6; vtB = cy >> 6; vtW = ((cx + W2 - 1) >> 6) - vtA + 1; vtH = ((cy + H2 - 1) >> 6) - vtB + 1; VT.length = vtW * vtH;
    for (let b = 0; b < vtH; b++) for (let a = 0; a < vtW; a++) { const c = chunkAt(vtA + a, vtB + b); c.last = frameNo; VT[b * vtW + a] = c; if (c.miss && (!c.mw || c.mw.some(fertigM))) c.needS = true;   /* nicht über c.mv: das hat work() evtl. schon abgehakt */
      if (c.needG && performance.now() < tE && bakeGround(c, tE)) { c.needG = false; c.needS = true; } if (!c.needG && c.needS && !m && performance.now() < tE) { stamp(c); c.needS = false; c.echt = true; c.neu = null; } if (c.needG || c.needS || c.miss) k++; }
    this.kehren(); return { m, f, k }; },
  mal(api) { P = api; const c0 = cv, g0 = g, c = document.createElement('canvas'); cv = c; g = c.getContext('2d'); outW = outH = cW = -1; let ok = false; try { ok = compose(0); } finally { cv = c0; g = g0; REC.length = 0; } return { cv: ok ? c : null, grob: ST.coarseP, figuren: ST.drawnP, K }; },
  // während des Fotos: was weder im Bild noch bestellt ist, fliegt raus, sobald ein Deckel überschritten ist
  kehren() { const f = frameNo - 2; if (HI.size > (K === 4 ? 120 : 300)) for (const [k, e] of HI) if (e.hi && e.last < f) { for (const sp of e.sps) HIW.delete(sp); HI.delete(k); }
    if (CH.size > vtW * vtH + 40) for (const [k, c] of CH) if (c.last < f) CH.delete(k);
    if (FIGS.length > (K === 4 ? 600 : 1500)) FIGS = FIGS.filter(h => { if (h.last >= f) return true; if (h.sp) h.sp[NHK] = undefined; if (h.key) HK.delete(h.key); return false; }); },
  weg4() { for (const sp of SP4) sp._nh4 = undefined; SP4.clear(); BU[4] = null; K4AUS = 0; },   // 4-fach-Bündel ganz verwerfen
  aus(api) { FO = false; const cap4 = K === 4;  api.rec = null; REC.length = 0; outW = outH = cW = -1; cOk = false; capO = 0; bufO = null; out = null; img = null; MASK = new Uint8Array(0); FV = new Float32Array(0); BASE = new Uint32Array(0); LC = new Float32Array(0); LA = new Uint8Array(0); LV = new Uint8Array(0); REG.n = REG.acc = REG.cms = REG.slow = 0; REG.last = performance.now();
    const cap = coarse() ? 70 : 180; for (const [k, c] of CH) { if (CH.size <= cap) break; if (c.last >= frameNo) CH.delete(k); } if (FIGS.length > FIGCAP) evict(); if (cap4) { for (const [k, e] of HI) { if (HI.size <= 40) break; if (!e.hi) continue; for (const sp of e.sps) HIW.delete(sp); HI.delete(k); } } waehle(this.k0); if (cap4 && this.k0 === 2) this.weg4(); },
};
window.NAH = { frame, setK, get K() { return K; }, foto: FOTO_NAH, get regler() { return { an: regAn, zAlt, zLo, z: REG.z, fps: REG.fps, ms: REG.c, js: REG.js, mpp: REG.mpp, slow: REG.slow, fast: REG.fast, chg: REG.chg, ok: REG.ok || 0, weg: glAn() ? 'gl' : '2d', wege: WEG.log.slice(), probe: !!WEG.p, lock: Math.max(0, Math.round(REG.lock - performance.now())) }; }, get gibtNach() { return regAn && alpha > 0 && FORCE == null && !OFF && kannNach(P.SCALE) && (!!REG.teuer || (REG.c > (coarse() ? 5 : 6) && !!REG.laden) || !!WEG.p); }, get zGerade() { return Math.max(4, zLo); }, zTeiler(z) { return OFF || hdW() === 'aus' || !P || z < zLo + 0.3 ? 1 : z >= 7 && (KF === 4 || (!KF && k4Darf())) ? 4 : 2; }, get k4() { return { an: K === 4, zwang: KF, wechsel: K4N, sperre: Math.max(0, Math.round(K4LOCK - performance.now())), kacheln: BU[4] ? (K === 4 ? CH : BU[4].CH).size : 0, modelle: K === 4 ? HI.size : BU[4] ? BU[4].HI.size : 0, offen: K === 4 ? VT.filter(c => !c || !c.echt || c.miss || c.neu).length : 0 }; }, get leinwand() { return !GLM && alpha > 0.5 && cv && cv.style.display === 'block' ? cv : null; },   /* 34-HD */
  dirty, want(sp, x, y) { if (alpha > 0 && P && sp && sp._nk && sp.a && sp[NHK] === undefined) { const dx = x + sp.ax - P.VW / 2, dy = y + sp.ay - P.VH / 2; figHi(sp, 1e5 + dx * dx + dy * dy); } },   /* 31-HDFIG: Figur knapp außerhalb des Bildes – feine Fassung schon bestellen */ _art: ART, _lay: LAY, _probe: (x, y) => { const cx = Math.floor(P.cam.x), cy = Math.floor(P.cam.y), i = (y + cy) * P.W + x + cx, o = y * P.VW + x, c = VT[(((y + cy) >> 6) - vtB) * vtW - vtA + ((x + cx) >> 6)], ly = ((y + cy) & 63) * K, lx = ((x + cx) & 63) * K; return { kind: P.KIND[i], alb: [P.ALB[i * 3], P.ALB[i * 3 + 1], P.ALB[i * 3 + 2]], B: [P.fR[o], P.fG[o], P.fB[o]], S: [P.WS.r[i], P.WS.g[i], P.WS.b[i]], wv: P.WS.v[i] === P.WS.ver, mask: MASK[o], ch: c ? [0, 1, 2, 3].map(q => (c.rgb[(ly + (q >> 1)) * CD + lx + (q & 1)] >>> 0).toString(16)) : null, miss: c && c.miss, out: [0, 1, 2, 3].map(q => (out[(y * K + (q >> 1)) * outW + x * K + (q & 1)] >>> 0).toString(16)) }; }, _inst: () => (P ? P.inst : []), _dbg: () => ({ view: VT.map(c => c ? [c.a, c.b, c.t0 ? 1 : 0, c.needG ? 1 : 0, c.needS ? 1 : 0, (IDX.get(c.key) || []).filter(s => !HIW.get(s.spr)).map(s => (s.spr._k || ['?']).join(':'))] : null), mq: MQ.map(e => e.key) }), get z0() { return zLo; }, get alpha() { return alpha; }, get stats() { return Object.assign({ queueM: MQ.length, queueF: FQ.length, held: CH.size }, ST); },
  ruh() { REG.last = 0; }, get voll() { return alpha > 0 && (MQ.length || FQ.length || HWP || FWN || alpha < 1 || VT.some(c => c && (c.needG || c.needS || c.miss || !c.zs || c.neu || performance.now() - c.zs < 400))); },   /* 34-HANDY: Akku (render.js ruhBild) */
  get off() { return OFF; }, set off(v) { OFF = !!v; }, force(v) { FORCE = v == null ? null : +v; }, clear() { CH.clear(); const o = BU[K === 4 ? 2 : 4]; if (o) o.CH.clear(); idxDirty = true; } };
})();
