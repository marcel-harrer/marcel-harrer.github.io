// Fogwick 1985 – Grafik-Probe 36 (js/grafik36.js) · PROBE, Standard AUS
// Standard: alle Teile sind an. ?g36=0 = alles aus (Vergleich). ?g36=1 in der Adresse (vor dem Laden) = alle Teile. Einzeln: ?g36=boden,strasse,rauch (Teile: boden, strasse, rauch, farbe, rand, licht, nebel, glanz).
// Ohne das bleibt alles bitgleich wie bisher – alle Haken fragen window.GRAFIK36 und den Teil-Schalter G36.teile.
// Was die Probe zeigt (alles hinter dem einen Schalter):
//  (1) Boden und Straßen beruhigt: Wiese als große, sanfte Flächen, Blumen und Halme in Grüppchen, trockene Ränder an Wegen,
//      warmer Asphalt mit Flicken und Rissen, dunklerer Gehsteig mit Randstein, Gras wächst an die Kante. Rauch als Pixel-Wölkchen.
//  (2) Licht je Tageszeit (Farbtabelle), tief stehende Sonne für lange Schatten (einmal beim Laden gewählt: ?g36s=abend|morgen),
//      stärkerer Schein von Laternen und Fenstern am Boden, engere Schatten am Hausfuß.
//  (3) Bodennebel nach Höhe (Dächer schauen heraus), sammelt sich am Wasser und in Senken, Lichtkegel der Laternen,
//      Kartenrand als geschichtete Nebelbänke mit Baum- und Hügel-Umrissen.
// Regeln: nichts verwischen. Alles hier wird in Welt-Punkten gerechnet und hart gerastert; nur Licht ist weich.
// Haken in fremden Dateien tragen die Marke /* 36-GRAFIK */.
(() => {
'use strict';
const A = window.WART; if (!A) return;
const q = (window.location && location.search) || '';
const TEILE = ['boden', 'strasse', 'rauch', 'farbe', 'rand', 'licht', 'nebel', 'glanz'], wahl = /[?&]g36=([a-z0-9,]+)/.exec(q), wl = wahl ? wahl[1].split(',') : [];
const STD = ['boden', 'strasse', 'rauch', 'farbe', 'rand', 'licht', 'nebel', 'glanz'];   // alles ist Standard; ?g36=0 schaltet alles ab (nur zum Vergleichen), ?g36aus=nebel,glanz lässt einzelne Teile weg
const AN = window.GRAFIK36 = !wl.includes('0');
const { lin, clamp, hash, vnoise, fbm, mixc, mulc, C, P } = A;
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const bay = (x, y) => BAY[((y & 3) << 2) | (x & 3)];
const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const G36 = window.G36 = { an: AN, ms: { welt: 0, n: 0 }, teile: {} };
for (const k of TEILE) G36.teile[k] = AN && (wl.includes('1') || wl.includes(k) || (!wahl && STD.includes(k))) ? 1 : 0;
{ const m = /[?&]g36aus=([a-z,]+)/.exec(q); if (m) for (const k of m[1].split(',')) G36.teile[k] = 0; }   // einzelne Teile zum Vergleich weglassen
G36.teile.schatten = G36.teile.licht;   // tiefe Sonne gehört zum Licht
if (!AN) return;

// ---------- Sonne (einmal beim Laden; für die Probe gebacken) ----------
const SONNE = { abend: [-0.66, 0.44, 0.41], morgen: [0.6, -0.42, 0.36], mittag: null };
const SUN0 = [A.SUN[0], A.SUN[1], A.SUN[2]];   // Sonne des Spiels
{ const m = /[?&]g36s=([a-z]+)/.exec(q), v = m && SONNE[m[1]]; G36.sonne = m ? m[1] : 'mittag';
  if (v && G36.teile.schatten) { const l = Math.hypot(v[0], v[1], v[2]); A.SUN[0] = v[0] / l; A.SUN[1] = v[1] / l; A.SUN[2] = v[2] / l; } else G36.sonne = 'mittag'; }

// ---------- Lange Schatten im Foto-Modus (nur PC) ----------
// Sonnenstand je Tageszeit: Morgen von der einen, Abend von der anderen Seite, Mittag wie im Spiel. Der Stand gilt nur, solange der Foto-Modus mit dem Schalter offen ist
// bzw. für ein FOTO.machen({ schatten: true }); danach steht die Sonne wie vorher und die Schatten werden zurückgebacken. Nichts davon wird gespeichert.
const sonneFuer = t => (t >= 0.2 && t < 0.42 ? 'morgen' : t > 0.62 && t < 0.86 ? 'abend' : 'mittag');
G36.sonneSetzen = function (name) { name = SONNE[name] ? name : 'mittag'; if (name === G36.sonne) return false; const v = SONNE[name] || SUN0, l = Math.hypot(v[0], v[1], v[2]);
  A.SUN[0] = v[0] / l; A.SUN[1] = v[1] / l; A.SUN[2] = v[2] / l; G36.sonne = name; if (A.sonneTag) A.sonneTag(name === 'mittag' ? '' : '~' + name); return true; };
const zeitJetzt = () => { const F = window.FOTO, K = window.KREATIV; if (F && F.zeit != null) return F.zeit; return K && K.an && K.bild ? K.bild(() => SIM.S.time) : SIM.S.time; };
const warte = ms => new Promise(r => setTimeout(r, ms));
// FOTO.machen({ schatten: true }): nur der Bildausschnitt wird umgebacken und danach zurück
function fotoHuelle() { const F = window.FOTO; if (!F || F._g36) return; F._g36 = 1; const innen = F.machen;
  F.machen = async function (o) { if (!o || !o.schatten || FS.an || (window.matchMedia && matchMedia('(pointer:coarse)').matches)) return innen(o);
    const V = VIEW.foto, name = sonneFuer(o.zeit != null ? o.zeit : zeitJetzt()); if (!G36.sonneSetzen(name)) return innen(o);
    const z = Math.max(1, o.zoom || 4), vw = (o.w || 1920) / z, vh = (o.h || 1080) / z; let mx, my; if (o.x != null) { mx = G.view.OX + o.x - (o.y - 3); my = G.view.OY + (o.x + o.y - 3) / 2; } else { mx = G.view.cam.x + G.view.VW / 2; my = G.view.cam.y + G.view.VH / 2; }
    const R = [mx - vw / 2 - 80, my - vh / 2 - 120, mx + vw / 2 + 80, my + vh / 2 + 80]; let ab = false; const esc = e => { if (e.key === 'Escape') ab = true; }; addEventListener('keydown', esc, true);
    const backen = async () => { V.sonne(R); while (V.backen() > 0 || V.offen) { if (ab) break; await warte(0); } };
    try { await backen(); if (ab) { const e = new Error('FOTO: abgebrochen'); e.abbruch = true; throw e; } return await innen(o); }
    finally { removeEventListener('keydown', esc, true); try { G36.sonneSetzen('mittag'); V.sonne(R); } catch (e) { console.error('G36', e); } } }; }   // zurück: das Foto ist sofort da, die Schatten bäckt die normale Schlange nebenbei
if (window.addEventListener) addEventListener('load', () => setTimeout(fotoHuelle, 0));
// Schalter im Foto-Modus
const FS = { an: false, name: 'mittag', iv: 0, k: null, api: null, n0: 0 };
function fsSymbol() { const R = ['...........', '....rr.....', '...rrrr....', '..rrrrrr...', '..wwwwww...', '..wwbwww...', '..wwbwwwss.', '..wwwwwssss', '.....ssssss', '....sssss..', '...........'], P2 = { r: '#b5482e', w: '#f0e4c6', b: '#5f8aa2', s: '#2c2a3a' };
  const c = document.createElement('canvas'); c.width = 11; c.height = 11; const x = c.getContext('2d'); R.forEach((z, j) => { for (let i = 0; i < 11; i++) if (P2[z[i]]) { x.fillStyle = P2[z[i]]; x.fillRect(i, j, 1, 1); } }); c.style.cssText = 'image-rendering:pixelated;image-rendering:crisp-edges;width:22px;height:22px'; c.setAttribute('aria-hidden', 'true'); return c; }
function fsStellen(sofort) { const want = FS.an ? sonneFuer(FS.api.zeit()) : 'mittag'; if (want === G36.sonne) return; if (FS.api.rechnet()) return; G36.sonneSetzen(want); VIEW.foto.sonne(null); FS.n0 = Math.max(1, VIEW.foto.offen);
  if (FS.an) FS.tipp = FS.api.tipp(FS.api.L('Schatten werden neu gerechnet …', 'Recalculating shadows …'), 0, true); }
G36.fotoKnopf = function (zeile, api) { fotoHuelle(); if (api.grob()) return; FS.api = api; FS.an = false;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'ghost ft-k'; b.id = 'ft-schatten'; b.style.cssText = 'min-width:44px;min-height:34px;padding:2px 8px'; b.append(fsSymbol()); const t = api.L('Lange Schatten', 'Long shadows'); b.title = t; b.setAttribute('aria-label', t); b.setAttribute('aria-pressed', 'false');
  b.onclick = e => { e.stopPropagation(); if (api.rechnet()) return; FS.an = !FS.an; b.classList.toggle('an', FS.an); b.setAttribute('aria-pressed', FS.an); if (FS.an && sonneFuer(api.zeit()) === 'mittag') api.tipp(api.L('Lange Schatten gibt es am Morgen und am Abend: Zeit-Regler verschieben', 'Long shadows appear in the morning and evening: move the time slider'), 5000); fsStellen(); };
  zeile.append(b); FS.k = b; clearInterval(FS.iv); let ruhe = 0, letzte = -1;
  FS.iv = setInterval(() => { if (!FS.api) return; const z = api.zeit(); if (z !== letzte) { letzte = z; ruhe = 0; return; } if (++ruhe >= 2) fsStellen();   // erst wenn der Regler kurz ruht
    const t2 = FS.tipp; if (t2 && t2._b) { const n = VIEW.foto.offen; t2._b.style.width = Math.round(100 * (1 - n / FS.n0)) + '%'; if (!n) { t2.classList.add('aus'); FS.tipp = null; } } }, 200); };
G36.fotoZu = function () { clearInterval(FS.iv); FS.iv = 0; FS.an = false; FS.api = null; FS.k = null; FS.tipp = null; if (G36.sonneSetzen('mittag')) VIEW.foto.sonne(null); };

// =====================================================================================================================
// (1) BODEN
// =====================================================================================================================
const W_ = { tief: lin('#35562a'), mitte: lin('#476a2c'), hell: lin('#5a7a30'), klee: lin('#2f5226'), stroh: lin('#8a8444'), strohD: lin('#6e6a3a'), spitze: lin('#86a04a'), erde: lin('#5e4c38') };
// Boden-Grundtöne je Jahreszeit (0 Frühling … 3 Winter): [tief, mitte, hell, klee, spitze, Blumen-Anteil, Stroh-Zuschlag]. Gilt beim Backen; beim Jahreszeitwechsel backt render.js den Boden einmal verteilt neu.
const WJ = [['#3a6e2c', '#4f8a30', '#70a43c', '#2f5c28', '#9cc050', 0.62, 0], ['#33582a', '#456c2c', '#587c30', '#2c5026', '#86a04a', 0.4, 0], ['#3f6229', '#5a7a2e', '#849034', '#3a5a2a', '#d0b040', 0.14, 0.05], ['#3e4c2c', '#525c32', '#686a3c', '#3a4a2a', '#8a8a50', 0, 0.2]];
const GOLD = lin('#b8a23a');
const LAUB = [lin('#c8862c'), lin('#a8521e'), lin('#d8a838'), lin('#8a5a26')];
let JZA = -1, BLK = 0.44, STK = 0, LB = null, lbKey = '';
function jzSetzen(se) { if (se === JZA) return false; JZA = se; const p = WJ[se] || WJ[1]; W_.tief = lin(p[0]); W_.mitte = lin(p[1]); W_.hell = lin(p[2]); W_.klee = lin(p[3]); W_.spitze = lin(p[4]); BLK = p[5]; STK = p[6]; return true; }
const jzJetzt = () => (G36.teile.farbe && window.SIM && SIM.season ? SIM.season() | 0 : 1);
G36.jzPruef = () => jzSetzen(jzJetzt());   // true = Jahreszeit hat gewechselt (render.js backt dann den Boden neu)
// Laubbäume (Deko-Baum) als Liste je Feld, für Laubflecken im Herbst
function laubNah(X, Y) { const S = window.SIM && SIM.S; if (!S) return 0; const k = S.b.length + '|' + (SIM.occVer || 0); if (k !== lbKey) { lbKey = k; LB = new Map(); for (const b of S.b) if (b.t === 'baum' || b.t === 'talbaum') LB.set(b.y * 4096 + b.x, 1); }
  if (!LB.size) return 0; const tx = Math.floor(X / 16), ty = Math.floor(Y / 16); let m = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (LB.has((ty + j) * 4096 + tx + i)) { const d = Math.hypot(X - (tx + i) * 16 - 9, Y - (ty + j) * 16 - 9); if (d < 12) m = Math.max(m, 1 - d / 12); }
  return m; }
const isRoad = t => t === 4 || t === 5;
// Abstand (Welt-Einheiten) zur nächsten Straßen-Kachel; 99 = keine in der Nähe
const SA = { t: null, ti: 1e9, tj: 0, c: -1, e: 0, w: 0, s: 0, n: 0, se: 0, sw: 0, ne: 0, nw: 0 };   // Nachbarn der letzten Kachel
function strAbst(terr, X, Y) { const ti = Math.floor(X / 16), tj = Math.floor(Y / 16), lx = X - ti * 16, ly = Y - tj * 16, A = SA;
  if (A.t !== terr || A.ti !== ti || A.tj !== tj || A.c !== terr(ti, tj)) { A.t = terr; A.ti = ti; A.tj = tj; A.c = terr(ti, tj); A.e = isRoad(terr(ti + 1, tj)); A.w = isRoad(terr(ti - 1, tj)); A.s = isRoad(terr(ti, tj + 1)); A.n = isRoad(terr(ti, tj - 1));
    A.se = isRoad(terr(ti + 1, tj + 1)); A.sw = isRoad(terr(ti - 1, tj + 1)); A.ne = isRoad(terr(ti + 1, tj - 1)); A.nw = isRoad(terr(ti - 1, tj - 1)); }
  let d = 99; const e = A.e, w = A.w, s = A.s, n = A.n;
  if (e) d = 16 - lx; if (w && lx < d) d = lx; if (s && 16 - ly < d) d = 16 - ly; if (n && ly < d) d = ly;
  if (d > 6) { if (!e && !s && A.se) d = Math.min(d, Math.hypot(16 - lx, 16 - ly)); if (!w && !s && A.sw) d = Math.min(d, Math.hypot(lx, 16 - ly));
    if (!e && !n && A.ne) d = Math.min(d, Math.hypot(16 - lx, ly)); if (!w && !n && A.nw) d = Math.min(d, Math.hypot(lx, ly)); }
  return d; }
// Wiesen-Grundfarbe ohne Kleinkram (auch für den Grasrand am Gehsteig)
function wieseFarbe(X, Y) {
  const n = fbm(X * 0.011 + 11, Y * 0.011 + 3, 361, 2), m = vnoise(X * 0.04, Y * 0.04, 362);
  const t = clamp((n - 0.5) * 1.9 + 0.5 + (m - 0.5) * 0.16, 0, 1);   /* 57-RUHE: sehr weiter, ruhiger Verlauf (keine Körnung) */
  return t < 0.5 ? mixc(W_.tief, W_.mitte, sm(t * 2)) : mixc(W_.mitte, W_.hell, sm(t * 2 - 1) * 0.75);
}
// Grüppchen: Zellen von z Einheiten, in einem Teil davon liegt ein Fleck. Liefert 0…1 (1 = Mitte) und merkt die Zell-Kennung in GR
const GR = { id: 0 };
const GC = new Map();   // je Muster die Flecken der letzten Zelle samt Nachbarn (Bildpunkte kommen der Reihe nach, fast immer dieselbe Zelle)
function gruppe(X, Y, z, anteil, r0, r1, s) { const gx = Math.floor(X / z), gy = Math.floor(Y / z); let e = GC.get(s); if (!e) GC.set(s, e = { gx: 1e9, gy: 0, n: 0, a: new Float64Array(45) });
  if (e.gx !== gx || e.gy !== gy) { e.gx = gx; e.gy = gy; let n = 0; const a = e.a;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = gx + i, cy = gy + j, h = hash(cx, cy, s); if (h > anteil) continue;
      a[n] = (cx + 0.2 + hash(cx, cy, s + 1) * 0.6) * z; a[n + 1] = (cy + 0.2 + hash(cx, cy, s + 2) * 0.6) * z; a[n + 2] = r0 + (r1 - r0) * hash(cx, cy, s + 3); a[n + 3] = 0.8 + hash(cx, cy, s + 4) * 0.5; a[n + 4] = h / anteil; n += 5; }
    e.n = n; }
  let best = 0; const a = e.a; for (let q2 = 0; q2 < e.n; q2 += 5) { const dx = X - a[q2], dy = (Y - a[q2 + 1]) * a[q2 + 3], r = a[q2 + 2], d2 = dx * dx + dy * dy; if (d2 >= r * r) continue; const v = 1 - Math.sqrt(d2) / r; if (v > best) { best = v; GR.id = a[q2 + 4]; } }
  return best; }
/* 57-RUHE: gezeichneter Boden. Große ruhige Flächen in festen Tönen, darauf einzelne Büschel, Blüten und Blätter als kleine Zeichen (feste Bildpunkt-Muster, kein Würfeln je Punkt).
   GK = Feinheit (1, 2, 4): dieselben Zeichen am selben Ort, nur feiner gezeichnet. */
// Zeichen-Raster: Zelle zw × zh Welt-Punkte im Bild; ZE.x/y = Bildpunkt im Zeichen ab dessen Anker, ZE.h = Zufallszahl der Zelle
const ZE = { x: 0, y: 0, h: 0, c: 0, r: 0 };
function zeichen(px, py, k, zw, zh, s) { const W1 = zw * k, H1 = zh * k, r = Math.floor(py / H1), q = px + (r & 1) * ((W1 / 2) | 0), c = Math.floor(q / W1); ZE.c = c; ZE.r = r; ZE.h = hash(c, r, s); ZE.x = q - c * W1 - (((0.15 + hash(c, r, s + 1) * 0.45) * W1) | 0); ZE.y = py - r * H1 - (((0.1 + hash(c, r, s + 2) * 0.4) * H1) | 0); return ZE.h; }
// Büschel: 3 Halme (4-fach 5), Spitze hell, Fuß dunkel. 0 = nichts, 1 = Halm, 2 = Spitze, 3 = Fuß
function bueschel(k) { const a = (ZE.h * 7919) % 1; if (a > 0.7) return halm2(k, a); const x = ZE.x, y = a > 0.35 ? ZE.y : ZE.y + (k > 1 ? 1 : 0), h = k === 1 ? 2 : k === 2 ? 4 : 7, m = k === 1 ? 1 : k === 2 ? 2 : 4; if (x < 0 || y < 0 || x > 2 * m || y > h) return 0; const d = Math.abs(x - m); if (y === h) return d < m ? 3 : 0; if (d & 1 && k > 1) return 0; const o = d === 0 ? 0 : k === 1 ? 1 : d === m ? (k === 4 ? 3 : 2) : 1; if (y < o) return 0; return y < o + (k > 2 ? 2 : 1) ? 2 : 1; }
// zwei weitere Formen: einzelner schräger Halm mit Blatt, breites flaches Kissen
function halm2(k, a) { const x = ZE.x, y = ZE.y; if (x < 0 || y < 0) return 0; if (a > 0.86) { const h = k === 1 ? 2 : k === 2 ? 4 : 7; if (y >= h) return 0; const m = k === 1 ? 0 : k === 2 ? 1 : 2, b = k === 1 ? 0 : y < h * 0.35 ? 1 : 0; if (x === m + b) return y === 0 ? 2 : 1; if (x === m - (k > 1 ? 1 : -1) && y === (h >> 1)) return 2; return 0; }
  const w = k === 1 ? 4 : k === 2 ? 7 : 13, h = k === 1 ? 2 : k === 2 ? 3 : 5; if (x >= w || y >= h) return 0; const r = Math.min(x, w - 1 - x); if (y < h - 1 - r) return 0; return y === h - 1 ? 3 : y === h - 1 - r || (r >= h - 1 && y === 0) ? 2 : 1; }
G36.wiese = function (G, X, Y, sx, sy, GK, rq, fw, terr) {
  if (JZA < 0) jzSetzen(jzJetzt());
  const k = GK > 2 ? 4 : GK > 1 ? 2 : 1, px = Math.floor((X - Y) * k + 1e-4), py = Math.floor((X + Y) * 0.5 * k + 1e-4);
  let c = wieseFarbe(X, Y), h = 0.12;
  const kl = gruppe(X, Y, 44, 0.45, 5, 10, 365); if (kl > 0 && kl + (vnoise(X * 0.22, Y * 0.22, 366) - 0.5) * 0.5 > 0.27) c = mixc(c, W_.klee, 0.4);   // wenige satte Klee-Flecken, klarer Rand
  // trockener, ausgetretener Rand an Straße, Pflaster und Feldweg: zwei Töne
  const dS = terr ? strAbst(terr, X, Y) : 99, rn = dS < 5 || rq > 0.3 ? (vnoise(X * 0.33, Y * 0.33, 371) - 0.5) * 1.7 + (vnoise(X * 0.09, Y * 0.09, 372) - 0.5) * 1.6 : 0;
  let trock = 0; if (dS < 5) trock = clamp(1 - (dS + rn) / 2.6, 0, 1); if (rq > 0.3) trock = Math.max(trock, clamp((rq - 0.3) * 5 + rn * 0.12, 0, 1));
  if (trock > 0.78) c = mixc(c, W_.strohD, 0.55); else if (trock > 0.3) c = mixc(c, W_.stroh, 0.32);
  const hg = trock > 0 ? 0 : gruppe(X, Y, 39, 0.4, 4, 8.5, 671), hoch = hg > 0.15; if (hoch) c = mulc(c, 0.9);   // hohes Gras: etwas dunkler, dichter mit Büscheln
  const bu = gruppe(X, Y, 86, 0.34, 11, 26, 381);   /* lockere Gruppen, dazwischen große leere Flächen */
  if (STK) c = mixc(c, JZA === 2 ? GOLD : W_.stroh, STK * (vnoise(X * 0.07, Y * 0.07, 681) > 0.5 ? 1.3 : 0.8));
  const bl = trock > 0.3 || !BLK ? 0 : gruppe(X, Y, 29, BLK, 3.2, 7, 391), blF = bl > 0 ? (GR.id * 3) | 0 : 0; let fertig = 0;
  if (bl > 0 && zeichen(px, py, k, 4, 3, 392) < 0.16 + bl * 0.5) { const fc = C.fl[blF], x = ZE.x, y = ZE.y;   // Blumen in Grüppchen, eine Farbe je Grüppchen; Blüte = kleines Kreuz bzw. Doppelpunkt
    if (k === 1) { if (y === 0 && (x === 0 || x === 1)) { c = mulc(fc, 0.92); fertig = 1; } }
    else if (k === 2) { if (x >= 0 && x < 2 && y >= 0 && y < 2) { c = mulc(fc, y ? 0.84 : 1.05); fertig = 1; } else if (y >= 2 && y < 4 && x === 0) { c = mulc(c, 0.76); fertig = 1; } }
    else { const m = Math.abs(x - 1) + Math.abs(y - 1); if (m <= 1) { c = m === 0 ? (blF === 0 ? C.fl[1] : mulc(fc, 0.8)) : mulc(fc, y > 1 ? 0.86 : 1.05); fertig = 1; } else if (x === 1 && y > 2 && y < 6) { c = mulc(c, 0.76); fertig = 1; } }
    if (fertig) { h = 1.3; G.sp = 0.1; } }
  if (!fertig) { zeichen(px, py, k, 9, 7, 383); if (ZE.h < (hoch ? 0.6 : bu > 0 ? 0.16 + bu * 0.55 : dS < 6 && dS > 1.5 ? 0.2 : fw > 0.1 ? 0.3 : rq > 0.2 ? 0.16 : 0.012)) { const b = bueschel(k); if (b) c = b === 3 ? mulc(c, 0.8) : mixc(c, trock > 0.3 ? W_.stroh : W_.spitze, b === 2 ? 0.5 : 0.24); } }
  if (JZA === 2) { const ln = laubNah(X, Y); if (ln > 0 && zeichen(px, py, k, 4, 3, 682) < ln * 0.75) { const w = k === 1 ? 2 : k === 2 ? 3 : 5, hh = k === 1 ? 1 : k === 2 ? 2 : 3; if (ZE.x >= 0 && ZE.y >= 0 && ZE.x < w && ZE.y < hh && !(k > 1 && (ZE.x === 0 && ZE.y === hh - 1))) c = mulc(LAUB[(ZE.h * 97 | 0) & 3], ZE.y ? 0.82 : 1); } }   // Herbst: Laub unter Laubbäumen
  if (fw > 0.32) c = mixc(c, C.bank, fw > 0.5 ? 0.75 : fw > 0.4 ? 0.45 : 0.2);
  G.c = c; G.h = h; return G;
};

// ---------- Wasser: immer blau-türkis lesbar; flache Kante heller, Tiefe dunkler (Himmelsfarbe kommt nur als Glanzstreifen dazu) ----------
const WA_ = { tief: lin('#123a4e'), mitte: lin('#1d5868'), flach: lin('#3a8088'), kante: lin('#6aa8a0') };
G36.wasser = function (G, depth) { const d = depth < 0.1 ? 0 : depth < 0.24 ? 1 : depth < 0.5 ? 2 : depth < 0.8 ? 3 : 4;   // klare Stufen statt Verlauf
  G.c = d === 0 ? mixc(mulc(C.bank, 0.7), WA_.kante, depth / 0.1) : d === 1 ? WA_.kante : d === 2 ? WA_.flach : d === 3 ? WA_.mitte : WA_.tief; G.h = -2; G.sp = 1; G.sh = 160; G.wet = d === 0 ? 0.9 : 1; G.kind = 3; return G; };

// ---------- Feldweg: zwei angedeutete Fahrspuren, wenige dunkle Kiesel in Grüppchen ----------
const dSeg = (px, py, ax, ay, bx, by) => { const vx = bx - ax, vy = by - ay, t = clamp(((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy), 0, 1); return Math.hypot(px - ax - vx * t, py - ay - vy * t); };
const wegAn = t => t === 3 || t === 4 || t === 5 || t === 6 || t === 7 || t === 1;
G36.weg = function (G, X, Y, sx, sy, GK, rq, pud, terr) {
  const k = GK > 2 ? 4 : GK > 1 ? 2 : 1, px = Math.floor((X - Y) * k + 1e-4), py = Math.floor((X + Y) * 0.5 * k + 1e-4);
  const n2 = fbm(X * 0.1, Y * 0.1, 231, 2); let c = mixc(C.dirt, C.dirt2, n2 > 0.56 ? 0.75 : 0.3), h = 0.2;   /* 57-RUHE: zwei Erdtöne */
  const ti = Math.floor(X / 16), tj = Math.floor(Y / 16);
  if (terr && terr(ti, tj) === 3) { const lx = X - ti * 16, ly = Y - tj * 16, e = wegAn(terr(ti + 1, tj)), s = wegAn(terr(ti, tj + 1)), w = wegAn(terr(ti - 1, tj)), n = wegAn(terr(ti, tj - 1)), cnt = e + s + w + n; let d = 99;
    if (cnt === 2 && !(e && w) && !(n && s)) d = Math.abs(Math.hypot(lx - (e ? 16 : 0), ly - (s ? 16 : 0)) - 8);
    else if (!cnt) d = Math.hypot(lx - 8, ly - 8);
    else { if (e) d = Math.min(d, dSeg(lx, ly, 8, 8, 17, 8)); if (w) d = Math.min(d, dSeg(lx, ly, 8, 8, -1, 8)); if (s) d = Math.min(d, dSeg(lx, ly, 8, 8, 8, 17)); if (n) d = Math.min(d, dSeg(lx, ly, 8, 8, 8, -1)); }
    const dn = d + (fbm(X * 0.2, Y * 0.2, 951, 2) - 0.5) * 1.5;
    if (Math.abs(dn - 2.8) < 0.9) { c = mulc(c, 0.85); h = -0.25; }   // Fahrspur: festgefahren, dunkler
    else if (dn < 1.6) { c = mulc(mixc(c, W_.stroh, 0.14), 1.06); if (gruppe(X, Y, 12, 0.55, 2, 4.2, 661) > 0.2) { c = mixc(wieseFarbe(X, Y), W_.stroh, 0.5); if (zeichen(px, py, k, 9, 7, 383) < 0.5) { const b = bueschel(k); if (b) c = mulc(c, b === 3 ? 0.8 : b === 2 ? 1.25 : 1.1); } h = 0.7; } } }   // Mittelstreifen mit etwas Gras
  const gp = gruppe(X, Y, 21, 0.4, 3, 6.5, 663), zx = Math.floor(X / 2.2), zy = Math.floor(Y / 2.2), ph = hash(zx, zy, 233);
  if (ph < (gp > 0.15 ? 0.2 : 0.012)) { const mx = (zx + 0.5) * 2.2, my = (zy + 0.5) * 2.2, dd = (X - mx) ** 2 + (Y - my) ** 2; if (dd < 1) { c = mulc(C.peb[(ph * 97 | 0) % 3], 0.7); h = 0.8 - dd * 0.4; G.sp = 0.12; G.sh = 14; if (k > 1) c = mulc(c, dd > 0.7 ? 0.76 : (X - mx) + (Y - my) < -0.3 ? 1.14 : 1); } }
  if (rq < (k === 1 ? 0.6 : k === 2 ? 0.56 : 0.54)) { c = mulc(mixc(C.dirt, C.dirt2, 0.75), 0.72); h = 0.1; }   /* 57-KANTE: Wegrand als eine durchgehende dunkle Linie */
  if (pud > 0.6) { const kk = clamp((pud - 0.6) * 5.5, 0, 1); G.wet = kk; c = mulc(c, 1 - 0.55 * kk); G.sp = 0.25 + kk * 0.85; G.sh = 20 + kk * 100; if (kk > 0.5) h = 0; }
  G.c = c; G.h = h; return G;
};

// ---------- Straße ----------
const S_ = { asp: lin('#4b4844'), asp2: lin('#43403c'), flick: lin('#383634'), teer: lin('#2a2826'), geh: lin('#8d8676'), geh2: lin('#9a927f'), fuge: lin('#6b6558'), rand: lin('#b4ad9c'), randD: lin('#7d776a'), linie: lin('#d8d0b4'), rinne: lin('#3b3935') };
const SWK = 3, ASP0 = SWK, ASP1 = 16 - SWK;
function asphalt(X, Y) { return fbm(X * 0.045 + 2, Y * 0.045, 604, 2) > 0.6 ? S_.asp2 : S_.asp; }   /* 57-RUHE: glatte Fahrbahn, wenige große dunklere Flecken */
G36.asphalt = (X, Y) => asphalt(X, Y);
G36.linie = () => S_.linie;
G36.strasse = function (G, X, Y, sx, sy, terr, ti, tj, t, GK) {   /* 57-RUHE */
  const k = GK > 2 ? 4 : GK > 1 ? 2 : 1, px = Math.floor((X - Y) * k + 1e-4), py = Math.floor((X + Y) * 0.5 * k + 1e-4);
  const lx = X - ti * 16, ly = Y - tj * 16;
  const tE = terr(ti + 1, tj), tW = terr(ti - 1, tj), tS = terr(ti, tj + 1), tN = terr(ti, tj - 1);
  const nE = isRoad(tE), nW = isRoad(tW), nS = isRoad(tS), nN = isRoad(tN), cnt = nE + nW + nS + nN;
  const inX = lx >= ASP0 && lx < ASP1, inY = ly >= ASP0 && ly < ASP1;
  let asp = (inX && inY) || (inY && ((lx >= ASP1 && nE) || (lx < ASP0 && nW))) || (inX && ((ly >= ASP1 && nS) || (ly < ASP0 && nN)));
  // nebeneinander liegende Straßenfelder = EINE breite Straße: Ecken zwischen vier Straßenfeldern sind Fahrbahn
  const bSE = nE && nS && isRoad(terr(ti + 1, tj + 1)), bSW = nW && nS && isRoad(terr(ti - 1, tj + 1)), bNE = nE && nN && isRoad(terr(ti + 1, tj - 1)), bNW = nW && nN && isRoad(terr(ti - 1, tj - 1)), block = bSE || bSW || bNE || bNW;
  if (!asp && block) asp = (lx >= ASP1 && ly >= ASP1 && bSE) || (lx < ASP0 && ly >= ASP1 && bSW) || (lx >= ASP1 && ly < ASP0 && bNE) || (lx < ASP0 && ly < ASP0 && bNW);
  const breitX = nE && nW && nS !== nN && (nS ? bSE && bSW : bNE && bNW), breitY = nN && nS && nE !== nW && (nE ? bNE && bSE : bNW && bSW);
  let curve = null;
  if (cnt === 2 && !block && !(nE && nW) && !(nN && nS)) { const cx = nE ? ASP1 : ASP0, cy = nS ? ASP1 : ASP0; curve = [cx, cy]; if (inX && inY && Math.hypot(lx - cx, ly - cy) > ASP1 - ASP0) asp = false; }
  G.sp = 0.05; G.sh = 8; G.wet = 0; G.kind = 1;
  // 57-KANTE: liegt (x, y) auf der Fahrbahn? Daraus folgen Bordstein (innen am Gehsteig) und Rinne (außen an der Fahrbahn) als lückenlose Bänder in ganzen Punkten
  const F_ = (x, y) => { const ax = x >= ASP0 && x < ASP1, ay = y >= ASP0 && y < ASP1; if (curve && ax && ay && Math.hypot(x - curve[0], y - curve[1]) > ASP1 - ASP0) return false; return (ax && ay) || (ay && ((x >= ASP1 && nE) || (x < ASP0 && nW))) || (ax && ((y >= ASP1 && nS) || (y < ASP0 && nN))) || (block && ((x >= ASP1 && y >= ASP1 && bSE) || (x < ASP0 && y >= ASP1 && bSW) || (x >= ASP1 && y < ASP0 && bNE) || (x < ASP0 && y < ASP0 && bNW))); };
  const RD = (f, d) => F_(lx + d, ly) === f || F_(lx - d, ly) === f || F_(lx, ly + d) === f || F_(lx, ly - d) === f || F_(lx + d, ly + d) === f || F_(lx - d, ly - d) === f || F_(lx + d, ly - d) === f || F_(lx - d, ly + d) === f;
  if (!asp) {
    if (curve && Math.hypot(lx - curve[0], ly - curve[1]) > 13) return G36.wiese(G, X, Y, sx, sy, GK, 0, 0, terr);   // Außenkurve: Gehsteig rund, davor Wiese
    if ((inY && ((lx >= ASP1 && tE === 3) || (lx < ASP0 && tW === 3))) || (inX && ((ly >= ASP1 && tS === 3) || (ly < ASP0 && tN === 3)))) { const n2 = fbm(X * 0.18, Y * 0.18, 231, 3); G.c = mixc(C.dirt, C.dirt2, n2 > 0.55 ? 0.75 : 0.3); G.h = 0.2; return G; }
    // Gras wächst vom Rand her auf den Gehsteig (nur wo daneben Wiese ist)
    let dA = 9; if (lx >= ASP1 && tE === 0) dA = Math.min(dA, 16 - lx); if (lx < ASP0 && tW === 0) dA = Math.min(dA, lx); if (ly >= ASP1 && tS === 0) dA = Math.min(dA, 16 - ly); if (ly < ASP0 && tN === 0) dA = Math.min(dA, ly);
    if (dA < 2.4 && gruppe(X, Y, 23, 0.32, 1.8, 3.4, 631) > 0.3) { G.c = mixc(wieseFarbe(X, Y), W_.stroh, 0.36); G.h = 1; return G; }   /* 57-KANTE: gerade Außenkante, nur ab und zu wächst ein Büschel herein */
    // Gehsteig: warme, dunklere Platten, schmale Fugen
    const a = ((X % 4) + 4) % 4, b = ((Y % 4) + 4) % 4, m = Math.min(a, b), n = hash(Math.floor(X / 4), Math.floor(Y / 4), 601);
    let c = n < 0.18 ? mulc(S_.geh, 0.9) : n > 0.82 ? S_.geh2 : mixc(S_.geh, S_.geh2, 0.4);   /* 57-RUHE: 3 Plattentöne */
    if (k > 1) { if (m < (k > 2 ? 0.25 : 0.5)) c = S_.fuge; else if (k > 2 && m < 0.5) c = mulc(c, 1.06); if (hash(Math.floor(X / 4), Math.floor(Y / 4), 612) < 0.07 && Math.abs(a - 1.2 - b * 0.45) < 0.12) c = mulc(c, 0.74); }
    else if (m < 1) c = mixc(c, S_.fuge, 0.45);
    G.c = c; G.h = 1.1; G.sp = 0.07; G.sh = 10;
    if (dA < (k === 1 ? 1 : 0.5)) G.c = mulc(S_.fuge, 0.92);   // Außenkante des Gehsteigs zur Wiese: eine dunkle Linie
    // Randstein: durchgehendes helles Band, 1 Einheit breit; fein: Oberkante heller, alle 4 Einheiten eine Stoßfuge
    if (RD(true, 1)) { G.c = S_.rand; G.h = 1.35; if (k > 1) { const st = Math.min(F_(lx + 1, ly) || F_(lx - 1, ly) ? ((Y % 4) + 4) % 4 : 9, F_(lx, ly + 1) || F_(lx, ly - 1) ? ((X % 4) + 4) % 4 : 9); G.c = st < (k > 2 ? 0.25 : 0.5) && !curve ? mulc(S_.rand, 0.78) : RD(true, k > 2 ? 0.25 : 0.5) ? mulc(S_.rand, 1.1) : S_.rand; } }
    return G;
  }
  // Fahrbahn
  let c = asphalt(X, Y); G.h = 0; G.sp = 0.1; G.sh = 16;
  const alongX = (nE || nW) && !(nN || nS), alongY = (nN || nS) && !(nE || nW);
  // Rinne am Randstein: eine dunkle Linie (1 Spielpunkt), fein mit noch dunklerer Fuge direkt am Stein
  if (RD(false, 1)) c = k > 1 && RD(false, k > 2 ? 0.25 : 0.5) ? mulc(S_.rinne, 0.62) : mixc(c, S_.rinne, k > 1 ? 0.6 : 0.85);
  // helle, abgefahrene Fahrspuren
  { const dq = alongX ? ly : alongY ? lx : -1; if (dq >= 0 && (Math.abs(dq - 5.6) < 0.9 || Math.abs(dq - 10.4) < 0.9)) c = mulc(c, 1.045); }
  // Flicken: frischer, dunkler Asphalt mit Teerfuge (rund jede 5. Kachel)
  { const fh = hash(ti, tj, 651); if (fh < 0.2 && cnt <= 2 && !curve) { const u = alongX ? lx : ly, v = alongX ? ly : lx, u0 = 2 + hash(ti, tj, 652) * 6, u1 = u0 + 4 + hash(ti, tj, 653) * 4, v0 = fh < 0.1 ? ASP0 + 0.6 : 8.4, v1 = v0 + 3.2 + hash(ti, tj, 654) * 1.2;
      if (u >= u0 && u < u1 && v >= v0 && v < v1) { const kante = u - u0 < 0.5 || u1 - u < 0.5 || v - v0 < 0.5 || v1 - v < 0.5; c = kante ? S_.teer : S_.flick; } } }
  // Risse mit Teer: dünne Linien, nur stellenweise
  { const wo = vnoise(X * 0.035 + 9, Y * 0.035, 619); if (wo > 0.66 && Math.abs(fbm(X * 0.1, Y * 0.1, 618, 2) - 0.47) < (k > 2 ? 0.013 : 0) && wo > 0.72) c = mixc(c, S_.teer, 0.4); }
  const line = S_.linie; let mark = 0;
  const zebra = t === 5;
  const abg = zebra || breitX || breitY || cnt >= 2 ? fbm(X * 0.3, Y * 0.3, 621, 2) : 1;   // abgefahrene Farbe
  if (zebra && (alongX || cnt === 0 || cnt > 2 || (!alongX && !alongY))) { if (lx >= 4.5 && lx < 11.5 && inY) { if ((Math.floor((ly - ASP0) / 1.667) % 2) === 0) { G.c = mixc(c, line, abg > 0.33 ? 0.82 : 0.5); G.h = 0.1; G.sp = 0.16; return G; } G.c = c; return G; } }
  else if (zebra && alongY) { if (ly >= 4.5 && ly < 11.5 && inX) { if ((Math.floor((lx - ASP0) / 1.667) % 2) === 0) { G.c = mixc(c, line, abg > 0.33 ? 0.82 : 0.5); G.h = 0.1; G.sp = 0.16; return G; } G.c = c; return G; } }
  // Mittellinie: ein kurzer, dünner Strich je Kachel, nur auf gerader Strecke; an Kreuzungen und Kurven keiner
  if (breitX || breitY) { const e = breitX ? (nS ? 16 - ly : ly) : (nE ? 16 - lx : lx); if (e < 0.55) mark = 0.66; }   // breite Straße: eine durchgehende Mittellinie auf der Naht
  else if (block) mark = 0;
  else if (cnt === 2 && !curve) { const u = alongX ? lx : ly, v = alongX ? ly : lx; if (v >= 7.5 && v < 8.5 && u >= 5.5 && u < 10.5) mark = 0.62; }
  else if (cnt > 2) { // Haltelinien: schmal
    if (nE && lx >= ASP1 - 1.3 && lx < ASP1 - 0.3 && ly > 8 && inY) mark = 0.7;
    if (nW && lx >= ASP0 + 0.3 && lx < ASP0 + 1.3 && ly < 8 && inY) mark = 0.7;
    if (nS && ly >= ASP1 - 1.3 && ly < ASP1 - 0.3 && lx < 8 && inX) mark = 0.7;
    if (nN && ly >= ASP0 + 0.3 && ly < ASP0 + 1.3 && lx > 8 && inX) mark = 0.7; }
  if (mark) { c = mixc(c, line, abg > 0.34 ? mark : mark * 0.35); G.sp = 0.16; }
  else {
    const mh = hash(ti, tj, 609); if (mh < 0.16 && cnt <= 2) { const d = Math.hypot(lx - 5.6, ly - 10.4); if (d < 1.5) { c = d > 1.05 ? lin('#5c5a56') : lin('#34332f'); G.sp = 0.5; G.sh = 30; } }
    const pud = fbm(X * 0.05 + 3, Y * 0.07, 211, 3); if (pud > 0.69) { const kk = clamp((pud - 0.69) * 7, 0, 1); G.wet = kk; c = mulc(c, 1 - 0.4 * kk); G.sp = 0.25 + kk * 0.8; G.sh = 20 + kk * 100; }
  }
  G.c = c; return G;
};


/* 57-STIL >> Stil „Klassisch“: die Boden-Funktionen genau wie bis 30.12.2026. Nur EINE Weiche beim Laden – je Bildpunkt wird nichts gefragt. */
if (window.WART.RUHE && !WART.RUHE.an) {
function wieseFarbeK(X, Y) {
  const n = fbm(X * 0.011 + 11, Y * 0.011 + 3, 361, 2), m = vnoise(X * 0.04, Y * 0.04, 362);
  const t = clamp((n - 0.5) * 2.4 + 0.5 + (m - 0.5) * 0.22, 0, 1);
  return t < 0.5 ? mixc(W_.tief, W_.mitte, sm(t * 2)) : mixc(W_.mitte, W_.hell, sm(t * 2 - 1) * 0.75);
}
G36.wiese = function (G, X, Y, sx, sy, GK, rq, fw, terr) {
  if (JZA < 0) jzSetzen(jzJetzt());
  const k = GK > 2 ? GK : 1, px = Math.floor((X - Y) * k + 1e-4), py = Math.floor((X + Y) * 0.5 * k + 1e-4);
  let c = wieseFarbeK(X, Y), h = 0.12;
  // bewusste Akzente: wenige satte Klee-Flecken
  const kl = gruppe(X, Y, 44, 0.45, 5, 10, 365); if (kl > 0) { const kv = kl + (vnoise(X * 0.22, Y * 0.22, 366) - 0.5) * 0.5, a = kv > 0.36 ? 1 : kv > 0.18 && (kv - 0.18) / 0.18 > bay(px, py) ? 1 : 0; if (a) c = mixc(c, W_.klee, 0.42); }
  // trockener, ausgetretener Rand an Straße, Pflaster und Feldweg
  const dS = terr ? strAbst(terr, X, Y) : 99, rn = dS < 5 || rq > 0.3 ? (vnoise(X * 0.33, Y * 0.33, 371) - 0.5) * 1.7 + (vnoise(X * 0.09, Y * 0.09, 372) - 0.5) * 1.6 : 0;
  let trock = 0; if (dS < 5) trock = clamp(1 - (dS + rn) / 2.6, 0, 1); if (rq > 0.3) trock = Math.max(trock, clamp((rq - 0.3) * 5 + rn * 0.12, 0, 1));
  if (trock > 0) { c = mixc(c, trock > 0.72 ? W_.strohD : W_.stroh, Math.min(0.62, trock * 0.75)); if (trock > 0.88 && hash(px >> (k > 1 ? 1 : 0), py >> (k > 1 ? 1 : 0), 373) > 0.55) c = mixc(c, W_.erde, 0.5); }
  // hohes Gras in Grüppchen: etwas dunkler, mit hellen Spitzen
  const hg = trock > 0 ? 0 : gruppe(X, Y, 39, 0.4, 4, 8.5, 671), hoch = hg > 0.3 || (hg > 0 && hg / 0.3 > bay(px + 2, py + 1));
  if (hoch) c = mulc(c, 0.9);
  // Halme: ruhig, nur in Büschel-Grüppchen kräftiger
  const bu = gruppe(X, Y, 19, 0.42, 3, 6.5, 381), q1 = hash(px, py, 242);
  if (k > 1) { const col = hash(px, 7, 383), ph = (py + Math.floor(col * 5)) % 5, hh = hash(px, Math.floor((py + Math.floor(col * 5)) / 5), 384), stark = bu > 0.12 ? 1 : 0.35;
    let f = 1; if (hh > 0.5) f = ph === 0 ? 1.16 : ph === 1 ? 1.08 : ph === 2 ? 1.0 : ph === 3 ? 0.95 : 0.9; else if (hh < 0.12) f = 0.9;
    f = 1 + (f - 1) * (hoch ? 1.5 : stark); c = mulc(c, f * (0.975 + q1 * 0.05)); h = 0.1 + (f - 0.9) * 1.2; if (hoch && hh > 0.62 && ph === 0) { c = mixc(c, W_.spitze, 0.6); h = 1.1; }
    if (bu > 0.2 && hh > 0.86 && ph === 0) { c = mixc(c, trock > 0.4 ? W_.stroh : W_.spitze, 0.55); h = 0.9; } }
  else { c = mulc(c, 0.965 + q1 * 0.07); h = q1 * 0.2; if (hoch && q1 > 0.7 && (py & 1)) { c = mixc(c, W_.spitze, 0.45); h = 0.9; } if (bu > 0.2 && q1 > 0.74 && (py & 1)) { c = mixc(c, trock > 0.4 ? W_.stroh : W_.spitze, 0.42); h = 0.6; } else if (bu > 0.25 && q1 < 0.14) c = mulc(c, 0.9); }
  // Blumen in Grüppchen, eine Farbe je Grüppchen
  const bl = trock > 0.5 || !BLK ? 0 : gruppe(X, Y, 29, BLK, 3.2, 7, 391);
  if (bl > 0) { const art = (GR.id * 3) | 0, fc = art === 0 ? C.fl[0] : art === 1 ? C.fl[1] : C.fl[2], zx = Math.floor(X / 1.5), zy = Math.floor(Y / 1.5), fh = hash(zx, zy, 392);
    if (fh < 0.09 + bl * 0.5) { const mx = (zx + 0.5) * 1.5, my = (zy + 0.5) * 1.5;
      if (k > 1) { const dx = Math.round((X - Y - mx + my) * k), dy = Math.round(((X + Y - mx - my) / 2) * k), m = Math.abs(dx) + Math.abs(dy);
        if (m <= 1) { c = m === 0 ? (art === 0 ? C.fl[1] : mulc(fc, 1.12)) : mulc(fc, dy > 0 ? 0.8 : 0.98); h = 1.3; G.sp = 0.1; } else if (dx === 0 && dy > 1 && dy < 4) c = mulc(c, 0.82); }
      else if (Math.abs(X - Y - mx + my) < 0.5 && Math.abs((X + Y - mx - my) / 2) < 0.5) { c = mulc(fc, 0.86 + q1 * 0.12); h = 1.3; G.sp = 0.1; } } }
  if (STK) c = mixc(c, JZA === 2 ? GOLD : W_.stroh, STK * (0.5 + vnoise(X * 0.07, Y * 0.07, 681)));
  if (JZA === 2) { const ln = laubNah(X, Y); if (ln > 0) { const zx = Math.floor(X * (k > 1 ? 2 : 1)), zy = Math.floor(Y * (k > 1 ? 2 : 1)), lh = hash(zx, zy, 682); if (lh < ln * 0.55) { c = mulc(LAUB[(lh * 97 | 0) & 3], 0.8 + hash(zx, zy, 683) * 0.3); h = 0.5; } } }   // Herbst: Laub unter Laubbäumen
  if (fw > 0.32) c = mixc(c, (hash(px >> (k > 1 ? 1 : 0), 3, 246) < 0.3 ? C.reed : C.bank), clamp((fw - 0.32) * 4, 0, 0.8));
  G.c = c; G.h = h; return G;
};

G36.weg = function (G, X, Y, sx, sy, GK, rq, pud, terr) {
  const k = GK > 2 ? GK : 1, px = Math.floor((X - Y) * k + 1e-4), py = Math.floor((X + Y) * 0.5 * k + 1e-4), s1 = k > 1 ? 1 : 0;
  const n2 = fbm(X * 0.18, Y * 0.18, 231, 3), q1 = hash(px, py, 232); let c = mulc(mixc(C.dirt, C.dirt2, n2 * 0.85), 0.95 + q1 * 0.08), h = n2 * 0.5;
  const ti = Math.floor(X / 16), tj = Math.floor(Y / 16);
  if (terr && terr(ti, tj) === 3) { const lx = X - ti * 16, ly = Y - tj * 16, e = wegAn(terr(ti + 1, tj)), s = wegAn(terr(ti, tj + 1)), w = wegAn(terr(ti - 1, tj)), n = wegAn(terr(ti, tj - 1)), cnt = e + s + w + n; let d = 99;
    if (cnt === 2 && !(e && w) && !(n && s)) d = Math.abs(Math.hypot(lx - (e ? 16 : 0), ly - (s ? 16 : 0)) - 8);
    else if (!cnt) d = Math.hypot(lx - 8, ly - 8);
    else { if (e) d = Math.min(d, dSeg(lx, ly, 8, 8, 17, 8)); if (w) d = Math.min(d, dSeg(lx, ly, 8, 8, -1, 8)); if (s) d = Math.min(d, dSeg(lx, ly, 8, 8, 8, 17)); if (n) d = Math.min(d, dSeg(lx, ly, 8, 8, 8, -1)); }
    const dn = d + (fbm(X * 0.2, Y * 0.2, 951, 2) - 0.5) * 1.5;
    if (Math.abs(dn - 2.8) < 0.9) { c = mulc(c, 0.85); h = -0.25; }   // Fahrspur: festgefahren, dunkler
    else if (dn < 1.6) { c = mulc(mixc(c, W_.stroh, 0.14), 1.06); if (gruppe(X, Y, 12, 0.55, 2, 4.2, 661) > 0.2 && hash(px >> s1, py >> s1, 662) > 0.62) { c = mulc(mixc(wieseFarbeK(X, Y), W_.stroh, 0.5), 0.92 + q1 * 0.14); h = 0.7; } } }   // Mittelstreifen mit etwas Gras
  const gp = gruppe(X, Y, 21, 0.4, 3, 6.5, 663), zx = Math.floor(X / 2.2), zy = Math.floor(Y / 2.2), ph = hash(zx, zy, 233);
  if (ph < (gp > 0.15 ? 0.2 : 0.012)) { const mx = (zx + 0.5) * 2.2, my = (zy + 0.5) * 2.2, dd = (X - mx) ** 2 + (Y - my) ** 2; if (dd < 1) { c = mulc(C.peb[(ph * 97 | 0) % 3], 0.6 + hash(zx, zy, 234) * 0.2); h = 0.8 - dd * 0.4; G.sp = 0.12; G.sh = 14; if (k > 1) c = mulc(c, dd > 0.7 ? 0.76 : (X - mx) + (Y - my) < -0.3 ? 1.14 : 1); } }
  if (rq < 0.6 && hash(px, py >> 1, 235) < (0.6 - rq) * 6) { c = mulc(mixc(wieseFarbeK(X, Y), W_.stroh, 0.35), 0.92 + q1 * 0.14); h = 0.8; }
  if (pud > 0.6) { const kk = clamp((pud - 0.6) * 5.5, 0, 1); G.wet = kk; c = mulc(c, 1 - 0.55 * kk); G.sp = 0.25 + kk * 0.85; G.sh = 20 + kk * 100; if (kk > 0.5) h = 0; }
  G.c = c; G.h = h; return G;
};

function asphaltK(X, Y, px, py, k) { const n = fbm(X * 0.06 + 2, Y * 0.06, 604, 2), q1 = hash(px, py, 605);
  let c = mulc(mixc(S_.asp, S_.asp2, n), 0.975 + q1 * 0.05);
  if (k > 1) { const q2 = hash(px + 31, py, 617); if (q2 > 0.975) c = mulc(c, 1.22); else if (q2 < 0.03) c = mulc(c, 0.86); }
  return c; }
G36.asphalt = (X, Y) => asphaltK(X, Y, Math.floor(X - Y), Math.floor((X + Y) / 2), 1);
G36.strasse = function (G, X, Y, sx, sy, terr, ti, tj, t, GK) {
  const k = GK > 2 ? GK : 1, px = Math.floor((X - Y) * k + 1e-4), py = Math.floor((X + Y) * 0.5 * k + 1e-4);
  const lx = X - ti * 16, ly = Y - tj * 16;
  const tE = terr(ti + 1, tj), tW = terr(ti - 1, tj), tS = terr(ti, tj + 1), tN = terr(ti, tj - 1);
  const nE = isRoad(tE), nW = isRoad(tW), nS = isRoad(tS), nN = isRoad(tN), cnt = nE + nW + nS + nN;
  const inX = lx >= ASP0 && lx < ASP1, inY = ly >= ASP0 && ly < ASP1;
  let asp = (inX && inY) || (inY && ((lx >= ASP1 && nE) || (lx < ASP0 && nW))) || (inX && ((ly >= ASP1 && nS) || (ly < ASP0 && nN)));
  // nebeneinander liegende Straßenfelder = EINE breite Straße: Ecken zwischen vier Straßenfeldern sind Fahrbahn
  const bSE = nE && nS && isRoad(terr(ti + 1, tj + 1)), bSW = nW && nS && isRoad(terr(ti - 1, tj + 1)), bNE = nE && nN && isRoad(terr(ti + 1, tj - 1)), bNW = nW && nN && isRoad(terr(ti - 1, tj - 1)), block = bSE || bSW || bNE || bNW;
  if (!asp && block) asp = (lx >= ASP1 && ly >= ASP1 && bSE) || (lx < ASP0 && ly >= ASP1 && bSW) || (lx >= ASP1 && ly < ASP0 && bNE) || (lx < ASP0 && ly < ASP0 && bNW);
  const breitX = nE && nW && nS !== nN && (nS ? bSE && bSW : bNE && bNW), breitY = nN && nS && nE !== nW && (nE ? bNE && bSE : bNW && bSW);
  let curve = null;
  if (cnt === 2 && !block && !(nE && nW) && !(nN && nS)) { const cx = nE ? ASP1 : ASP0, cy = nS ? ASP1 : ASP0; curve = [cx, cy]; if (inX && inY && Math.hypot(lx - cx, ly - cy) > ASP1 - ASP0) asp = false; }
  G.sp = 0.05; G.sh = 8; G.wet = 0; G.kind = 1;
  if (!asp) {
    if (curve && Math.hypot(lx - curve[0], ly - curve[1]) > 13.3 + (vnoise(X * 0.4, Y * 0.4, 634) - 0.5) * 0.8) return G36.wiese(G, X, Y, sx, sy, GK, 0, 0, terr);   // Außenkurve: Gehsteig rund, davor Wiese
    if ((inY && ((lx >= ASP1 && tE === 3) || (lx < ASP0 && tW === 3))) || (inX && ((ly >= ASP1 && tS === 3) || (ly < ASP0 && tN === 3)))) { const n2 = fbm(X * 0.18, Y * 0.18, 231, 3); G.c = mulc(mixc(C.dirt, C.dirt2, n2), 0.9 + hash(px, py, 232) * 0.1); G.h = n2 * 0.5; if (hash(Math.floor(X / 2.2), Math.floor(Y / 2.2), 233) < 0.1) G.c = mulc(C.peb[1], 0.9); return G; }
    // Gras wächst vom Rand her auf den Gehsteig (nur wo daneben Wiese ist)
    let dA = 9; if (lx >= ASP1 && tE === 0) dA = Math.min(dA, 16 - lx); if (lx < ASP0 && tW === 0) dA = Math.min(dA, lx); if (ly >= ASP1 && tS === 0) dA = Math.min(dA, 16 - ly); if (ly < ASP0 && tN === 0) dA = Math.min(dA, ly);
    if (dA < 2) { const rn = vnoise(X * 0.45, Y * 0.45, 631) * 1.5 + vnoise(X * 0.12, Y * 0.12, 632) * 0.9 - 0.75; if (dA < rn) { const hq = hash(px, py, 633); G.c = mulc(mixc(wieseFarbeK(X, Y), W_.stroh, 0.42), 0.93 + hq * 0.14); if (hq > 0.86) G.c = mixc(G.c, W_.spitze, 0.4); G.h = 0.9 + hq * 0.3; return G; } }
    // Gehsteig: warme, dunklere Platten, schmale Fugen
    const a = ((X % 4) + 4) % 4, b = ((Y % 4) + 4) % 4, m = Math.min(a, b), n = hash(Math.floor(X / 4), Math.floor(Y / 4), 601), q1 = hash(px, py, 602);
    let c = mulc(mixc(S_.geh, S_.geh2, n), 0.975 + q1 * 0.05);
    if (k > 1) { if (m < 0.25) { c = mulc(S_.fuge, 0.94 + q1 * 0.1); if (dA < 3.2 && hash(px >> 1, py >> 1, 615) > 0.72) c = mulc(C.moss2, 0.78); } else if (m < 0.5) c = mulc(c, 1.06); else if (Math.max(a, b) > 3.75) c = mulc(c, 0.93); if (hash(Math.floor(X / 4), Math.floor(Y / 4), 612) < 0.07 && Math.abs(a - 1.2 - b * 0.45) < 0.12) c = mulc(c, 0.74); }
    else if (m < 0.5) c = mixc(c, S_.fuge, 0.6);
    G.c = c; G.h = 1.1; G.sp = 0.07; G.sh = 10;
    // Randstein: helle Steine mit Stoßfugen, dunkle Kante zur Fahrbahn
    const kx = (inY || (ly < ASP0 && nN) || (ly >= ASP1 && nS)), ky = (inX || (lx < ASP0 && nW) || (lx >= ASP1 && nE));
    const dK = Math.min(kx ? Math.min(Math.abs(lx - ASP0 + 0.3), Math.abs(lx - ASP1 + 0.3)) : 9, ky ? Math.min(Math.abs(ly - ASP0 + 0.3), Math.abs(ly - ASP1 + 0.3)) : 9, curve ? Math.abs(Math.hypot(lx - curve[0], ly - curve[1]) - (ASP1 - ASP0) - 0.3) : 9);
    if (dK < 0.6) { const st = Math.min(kx ? ((Y % 4) + 4) % 4 : 9, ky ? ((X % 4) + 4) % 4 : 9); G.c = mulc(S_.rand, 0.96 + hash(Math.floor(X / 4), Math.floor(Y / 4), 603) * 0.1); G.h = 1.35; if (k > 1) G.c = mulc(G.c, (st < 0.25 && !curve ? 0.7 : dK > 0.4 ? 0.84 : dK < 0.15 ? 1.08 : 1) * (0.97 + q1 * 0.05)); else if (st < 0.5 && !curve) G.c = mulc(G.c, 0.86); }
    return G;
  }
  // Fahrbahn
  let c = asphaltK(X, Y, px, py, k); G.h = 0; G.sp = 0.1; G.sh = 16;
  const alongX = (nE || nW) && !(nN || nS), alongY = (nN || nS) && !(nE || nW);
  // Rinne am Randstein: schmaler dunkler Streifen
  { const dR = Math.min(alongX || (cnt === 1 && (nE || nW)) ? Math.min(ly - ASP0, ASP1 - ly) : 9, alongY || (cnt === 1 && (nN || nS)) ? Math.min(lx - ASP0, ASP1 - lx) : 9, breitX ? (nS ? ly - ASP0 : ASP1 - ly) : 9, breitY ? (nE ? lx - ASP0 : ASP1 - lx) : 9); if (dR < 0.75) c = mixc(c, S_.rinne, 0.5); else if (dR < 1.6 && fbm(X * 0.2, Y * 0.2, 641, 2) > 0.52) c = mulc(c, 0.93); }
  // helle, abgefahrene Fahrspuren
  { const dq = alongX ? ly : alongY ? lx : -1; if (dq >= 0 && (Math.abs(dq - 5.6) < 0.9 || Math.abs(dq - 10.4) < 0.9)) c = mulc(c, 1.045); }
  // Flicken: frischer, dunkler Asphalt mit Teerfuge (rund jede 5. Kachel)
  { const fh = hash(ti, tj, 651); if (fh < 0.2 && cnt <= 2 && !curve) { const u = alongX ? lx : ly, v = alongX ? ly : lx, u0 = 2 + hash(ti, tj, 652) * 6, u1 = u0 + 4 + hash(ti, tj, 653) * 4, v0 = fh < 0.1 ? ASP0 + 0.6 : 8.4, v1 = v0 + 3.2 + hash(ti, tj, 654) * 1.2;
      if (u >= u0 && u < u1 && v >= v0 && v < v1) { const kante = u - u0 < 0.5 || u1 - u < 0.5 || v - v0 < 0.5 || v1 - v < 0.5; c = kante ? mulc(S_.teer, 0.95 + hash(px, py, 655) * 0.15) : mulc(S_.flick, 0.96 + hash(px, py, 656) * 0.07); } } }
  // Risse mit Teer: dünne Linien, nur stellenweise
  { const wo = vnoise(X * 0.035 + 9, Y * 0.035, 619); if (wo > 0.6 && Math.abs(fbm(X * 0.13, Y * 0.13, 618, 3) - 0.47) < (k > 1 ? 0.0045 : 0.011)) c = mixc(c, S_.teer, 0.75); }
  const line = S_.linie; let mark = 0;
  const zebra = t === 5;
  const abg = zebra || breitX || breitY || cnt >= 2 ? fbm(X * 0.7, Y * 0.7, 621, 2) : 1;   // abgefahrene Farbe
  if (zebra && (alongX || cnt === 0 || cnt > 2 || (!alongX && !alongY))) { if (lx >= 4.5 && lx < 11.5 && inY) { if ((Math.floor((ly - ASP0) / 1.667) % 2) === 0) { G.c = mixc(c, line, abg > 0.36 ? 0.82 : 0.3); G.h = 0.1; G.sp = 0.16; return G; } G.c = c; return G; } }
  else if (zebra && alongY) { if (ly >= 4.5 && ly < 11.5 && inX) { if ((Math.floor((lx - ASP0) / 1.667) % 2) === 0) { G.c = mixc(c, line, abg > 0.36 ? 0.82 : 0.3); G.h = 0.1; G.sp = 0.16; return G; } G.c = c; return G; } }
  // Mittellinie: ein kurzer, dünner Strich je Kachel, nur auf gerader Strecke; an Kreuzungen und Kurven keiner
  if (breitX || breitY) { const e = breitX ? (nS ? 16 - ly : ly) : (nE ? 16 - lx : lx); if (e < 0.55) mark = 0.66; }   // breite Straße: eine durchgehende Mittellinie auf der Naht
  else if (block) mark = 0;
  else if (cnt === 2 && !curve) { const u = alongX ? lx : ly, v = alongX ? ly : lx; if (Math.abs(v - 8) < 0.5 && u >= 5.5 && u < 10.5) mark = 0.62; }
  else if (cnt > 2) { // Haltelinien: schmal
    if (nE && lx >= ASP1 - 1.3 && lx < ASP1 - 0.3 && ly > 8 && inY) mark = 0.7;
    if (nW && lx >= ASP0 + 0.3 && lx < ASP0 + 1.3 && ly < 8 && inY) mark = 0.7;
    if (nS && ly >= ASP1 - 1.3 && ly < ASP1 - 0.3 && lx < 8 && inX) mark = 0.7;
    if (nN && ly >= ASP0 + 0.3 && ly < ASP0 + 1.3 && lx > 8 && inX) mark = 0.7; }
  if (mark) { c = mixc(c, line, abg > 0.34 ? mark : mark * 0.35); G.sp = 0.16; }
  else {
    const mh = hash(ti, tj, 609); if (mh < 0.16 && cnt <= 2) { const d = Math.hypot(lx - 5.6, ly - 10.4); if (d < 1.5) { c = d > 1.05 ? lin('#5c5a56') : mulc(lin('#34332f'), (Math.floor(lx * 2) + Math.floor(ly * 2)) % 2 ? 0.85 : 1.1); G.sp = 0.5; G.sh = 30; } }
    const pud = fbm(X * 0.05 + 3, Y * 0.07, 211, 3); if (pud > 0.69) { const kk = clamp((pud - 0.69) * 7, 0, 1); G.wet = kk; c = mulc(c, 1 - 0.4 * kk); G.sp = 0.25 + kk * 0.8; G.sh = 20 + kk * 100; }
  }
  G.c = c; return G;
};

}
/* 57-STIL << */

// =====================================================================================================================
// (2) LICHT je Tageszeit
// =====================================================================================================================
// Stützpunkte: Tageszeit t (0 = Mitternacht, 0,5 = Mittag). sonne/himmel = Farbe (linear) × Stärke, lampe = Schein der Lampen, fenster = Leuchten,
// bel = Belichtung, dunst = Bodennebel-Menge, nf = Nebelfarbe
const K = (t, sonne, sI, himmel, hI, lampe, fenster, bel, dunst, nf) => ({ t, s: lin(sonne).map(v => v * sI), h: lin(himmel).map(v => v * hI), lampe, fenster, bel, dunst, nf: lin(nf) });
const TAG = [
  K(0.00, '#6f86c4', 0.34, '#2f3f7c', 0.92, 1.15, 1.25, 1.78, 0.55, '#27375e'),   // tiefe Nacht: kaltes Mondlicht, warme Fenster
  K(0.18, '#7088c4', 0.34, '#31427e', 0.92, 1.15, 1.20, 1.78, 0.75, '#2b3c64'),
  K(0.235, '#c58aa6', 0.70, '#5a6aa4', 0.92, 0.75, 0.90, 1.55, 1.00, '#8e90b4'),  // Morgengrauen
  K(0.275, '#ffb4a2', 1.70, '#8d9cc9', 0.96, 0.28, 0.50, 1.36, 1.00, '#e0c4c8'),  // Morgen: kühl-rosa, Nebel
  K(0.34, '#ffdcb8', 1.85, '#9eb0cc', 0.90, 0.08, 0.32, 1.22, 0.45, '#d8d4d4'),
  K(0.42, '#fff0d6', 2.15, '#9aaec4', 0.92, 0.07, 0.30, 1.20, 0.05, '#c4ced4'),   // Mittag: warm und klar
  K(0.62, '#ffeccc', 2.15, '#98aac2', 0.92, 0.07, 0.30, 1.20, 0.00, '#c8ccd0'),
  K(0.69, '#ffcf8c', 2.35, '#8f97c0', 0.92, 0.14, 0.42, 1.20, 0.10, '#e4c8a4'),   // später Nachmittag
  K(0.735, '#ffb264', 2.45, '#8688c8', 1.04, 0.55, 0.85, 1.30, 0.13, '#f4c49c'),  // goldener Abend, blau-violette Schatten
  K(0.775, '#ff7a52', 1.35, '#6468b0', 0.80, 0.85, 1.05, 1.36, 0.45, '#b88ca0'),  // Sonnenuntergang
  K(0.815, '#8a7ac0', 0.42, '#3f4f9c', 0.92, 1.10, 1.22, 1.58, 0.60, '#4a5890'),  // blaue Stunde
  K(0.87, '#6f86c4', 0.34, '#30407e', 0.92, 1.15, 1.25, 1.75, 0.55, '#2a3a64'),
  K(1.00, '#6f86c4', 0.34, '#2f3f7c', 0.92, 1.15, 1.25, 1.78, 0.55, '#27375e'),
];
G36.TAG = TAG;
const L3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
let tagMerk = null;
function tagAt(t) { const tq = Math.round(clamp(t, 0, 0.99999) * 720) / 720; if (tagMerk && tagMerk.tq === tq) return tagMerk;
  let i = 0; while (i < TAG.length - 2 && TAG[i + 1].t <= tq) i++; const a = TAG[i], b = TAG[i + 1], k = sm((tq - a.t) / (b.t - a.t)), lf = (x, y) => x + (y - x) * k;
  return tagMerk = { tq, s: L3(a.s, b.s, k), h: L3(a.h, b.h, k), lampe: lf(a.lampe, b.lampe), fenster: lf(a.fenster, b.fenster), bel: lf(a.bel, b.bel), dunst: lf(a.dunst, b.dunst), nf: L3(a.nf, b.nf, k) }; }
// Jahreszeit färbt leicht mit (0 Frühling, 1 Sommer, 2 Herbst, 3 Winter): [Sonne r, g, b, Himmel-Stärke]
const JZ = [[1.0, 1.01, 0.98, 1.0], [1.03, 1.0, 0.96, 1.0], [1.05, 0.99, 0.9, 0.97], [0.96, 1.0, 1.07, 1.06]];
// Aufruf in frameLight (render.js), VOR dem Licht-Schlüssel: F = bisherige Werte. Regen und Schnee bleiben wie gehabt als Dämpfer erhalten.
// F.g36k ändert sich nur, wenn sich Lampen, Fenster, Himmel oder Nebelfarbe sichtbar ändern (mittags und nachts also nie) – dann wird die Welt neu beleuchtet.
G36.licht = function (F, time) { const tl = G36.teile; if (!tl.farbe && !tl.rand && !tl.nebel) return F;
  const T = tagAt(time); F.g36 = T; let k = '';
  if (tl.farbe) { const rk = 1 - F.wet * 0.6, sb = 1 + (F.snowL || 0) * 0.009 * F.day, jz = JZ[(window.SIM && SIM.season ? SIM.season() : 1) | 0] || JZ[1];
    F.sun = [T.s[0] * rk * jz[0], T.s[1] * rk * jz[1], T.s[2] * rk * jz[2]];
    if (jz === JZ[3]) { const m = (F.sun[0] + F.sun[1] + F.sun[2]) / 3; F.sun = [F.sun[0] + (m - F.sun[0]) * 0.5, F.sun[1] + (m - F.sun[1]) * 0.5, F.sun[2] + (m * 1.04 - F.sun[2]) * 0.5]; }   // Winter: Schnee nimmt jede Tönung stark an → Sonne halb entfärbt
    const gr = (T.h[0] + T.h[1] + T.h[2]) / 3 * 0.9, w = F.wet * 0.45 * F.day, hs = sb * jz[3]; F.amb = [(T.h[0] + (gr - T.h[0]) * w) * hs, (T.h[1] + (gr - T.h[1]) * w) * hs, (T.h[2] + (gr - T.h[2]) * w) * hs];
    F.lamp = T.lampe + F.wet * 0.12 * (1 - F.dark); F.emiK = T.fenster; F.exp = T.bel + F.wet * 0.15;
    F.sunI = (F.sun[0] + F.sun[1] + F.sun[2]) / 3; F.warm = clamp((F.sun[0] - F.sun[2]) / (F.sun[0] + F.sun[2] + 0.01) * 0.6 + (F.amb[2] - F.amb[0]) / (F.amb[0] + F.amb[2] + 0.01) * 0.6 + 0.3, 0, 1);   // für die Licht-Schlüssel in render.js
    { const hl = (F.amb[0] + F.amb[1] + F.amb[2]) / 3 + F.sunI * 0.1; F.spiegel = [hl * 0.2 + F.amb[0] * 0.08, hl * 0.42 + F.amb[1] * 0.08, hl * 0.5 + F.amb[2] * 0.1];   /* Wasser: türkiser Grundschimmer, nur leicht vom Himmel getönt */
      const gk = 0.3 + F.day * 0.45; F.glanz = [(T.nf[0] * 0.6 + F.sun[0] * 0.12) * gk, (T.nf[1] * 0.6 + F.sun[1] * 0.12) * gk, (T.nf[2] * 0.6 + F.sun[2] * 0.12) * gk]; }   /* Glanzstreifen in Himmelsfarbe (abends Gold/Rosa) */
    k = 'j' + JZA + 'f' + Math.round(F.lamp * 40) + ',' + Math.round(F.emiK * 40) + ',' + Math.round((F.amb[0] + F.amb[1] + F.amb[2]) * 30) + ',' + Math.round(F.spiegel[0] * 60); }
  SW.an = 0; if (tl.nebel && (window.GQ && GQ.nebel !== undefined ? !!GQ.nebel : !(window.GQ && GQ.lvl === 'low'))) swLicht(F, T);   /* Grafik-Menü: GQ.nebel; sonst an ab Mittel */   /* Bodennebel 2: zieht je Bild, liegt nicht mehr im Welt-Licht */
  if (tl.rand) { randFarbe(F, T); k += 'r' + Math.round(TP[0] * 90) + ',' + Math.round(TP[2] * 90) + ',' + Math.round(TP[45] * 90); }
  if (glanzAn()) k += 'z';   /* Schalter Glanz: Welt neu beleuchten */
  F.g36k = k; return F; };
// Schlagschatten weich: drei Strahlen, leicht gefächert (nur beim Backen). sh = shadow aus render.js
const FA = 0.085;
G36.schatten = function (sh, X, Y, Z, S, maxd) { if (!G36.teile.schatten || G36.sonne === 'mittag') return sh(X, Y, Z, S[0], S[1], S[2], maxd);
  const a = sh(X, Y, Z, S[0], S[1], S[2], 170), c = Math.cos(FA), s = Math.sin(FA);
  const b = sh(X, Y, Z, S[0] * c - S[1] * s, S[0] * s + S[1] * c, S[2], 170), d = sh(X, Y, Z, S[0] * c + S[1] * s, -S[0] * s + S[1] * c, S[2], 170);
  return (a * 2 + b + d) * 0.25; };
// enger Schatten am Hausfuß (Boden dicht an der Wand dunkler): Faktor auf das Himmelslicht
G36.fuss = function (HM, HMW, HMH, X, Y) { let m = 0; const cx = (X * 0.5) | 0, cy = (Y * 0.5) | 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const x = cx + i, y = cy + j; if (x < 0 || y < 0 || x >= HMW || y >= HMH) continue; const h = HM[y * HMW + x]; if (h > m) m = h; }
  return m > 2.5 ? 0.74 : m > 1 ? 0.9 : 1; };
// Laternen und Fenster: Schein auf dem Boden kräftiger
// Laternen und Fenster am Boden: dd = bisheriges Licht (schon mit Schatten), dazu ein warmer Lichtkreis unter Laternen bzw. eine weiche Form vor Fenstern.
// h2 = waagrechter Abstand² zur Lampe. Ergebnis wird wie das übrige Lampenlicht mit der Lampenfarbe multipliziert.
G36.kreis = function (L, h2) { const lampe = L.kind !== 'win', R = lampe ? 12 + L.Z * 0.4 : 10, q = 1 - h2 / (R * R); if (q <= 0) return 0; return q * q * (lampe ? 0.42 : 0.3) * Math.min(1.4, (L.c[0] + L.c[1] + L.c[2]) * 0.5) / Math.max(0.3, (L.c[0] + L.c[1] + L.c[2]) / 3); };

// =====================================================================================================================
// (3) NEBEL, KARTENRAND, RAUCH – in Welt-Punkten gemalt
// =====================================================================================================================
let WP = null, wpKey = '', HT = null, RT = null, RN = null;
// Nähe zum Wasser je 4-Punkte-Zelle (einmal je Gelände-Stand)
function wasserNah(api) { const k = (window.SIM && SIM.terVer) + '|' + api.FW4; if (WP && wpKey === k) return WP; wpKey = k;
  const { FW4, FH4, OX, OY, MW, MH } = api, T = SIM.terrain; WP = new Uint8Array(FW4 * FH4);
  const wl = []; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (T[y * MW + x] === 2) wl.push(x * 16 + 8, y * 16 + 8);
  if (!wl.length) return WP;
  const gz = 64, gw = Math.ceil(MW * 16 / gz) + 1, gh = Math.ceil(MH * 16 / gz) + 1, grid = new Array(gw * gh); for (let i = 0; i < wl.length; i += 2) { const g = Math.floor(wl[i + 1] / gz) * gw + Math.floor(wl[i] / gz); (grid[g] || (grid[g] = [])).push(wl[i], wl[i + 1]); }
  for (let y = 0; y < FH4; y++) for (let x = 0; x < FW4; x++) { const sx = x * 4 + 2 - OX, sy = y * 4 + 2 - OY, X = sy + sx / 2, Y = sy - sx / 2; if (X < -70 || Y < -70 || X > MW * 16 + 70 || Y > MH * 16 + 70) continue;
    const gx = Math.floor(X / gz), gy = Math.floor(Y / gz); let d = 1e9;
    for (let j = gy - 1; j <= gy + 1; j++) for (let i = gx - 1; i <= gx + 1; i++) { if (i < 0 || j < 0 || i >= gw || j >= gh) continue; const L = grid[j * gw + i]; if (L) for (let q2 = 0; q2 < L.length; q2 += 2) { const dd = (L[q2] - X) * (L[q2] - X) + (L[q2 + 1] - Y) * (L[q2 + 1] - Y); if (dd < d) d = dd; } }
    const v = 1 - (Math.sqrt(d) - 8) / 44; WP[y * FW4 + x] = v <= 0 ? 0 : v >= 1 ? 255 : (v * 255) | 0; }
  return WP; }
// Kartenrand: geschichtete Nebelbänke mit Hügel- und Tannen-Umrissen, fest in der Welt.
// Je Schicht n liegt der Verlauf einmal als Zeile vor (Kamm und Baumhöhe je Bildspalte); je Welt-Punkt wird der Ton (0 = Nebel hell … 15 = Umriss dunkel) beim ersten Mal gemerkt.
const RP = 30, RPROF = new Map(); let RW = 0, RH = 0, RL = null, RFW = 0, RFH = 0, RO = null;   // RO: 1 = Punkt ist ganz vom Rand verdeckt (die feine Ebene zeichnet dort nichts)
function randProf(n) { let P = RPROF.get(n); if (P) return P; const k = new Float32Array(RW), b = new Float32Array(RW), zw = 7 + ((hash(n, 3, 403) * 4) | 0);
  for (let bx = 0; bx < RW; bx++) { k[bx] = n * RP + (vnoise(bx * 0.009 + n * 3.7, n * 1.3, 401) - 0.5) * 34 + (vnoise(bx * 0.04, n * 2.1, 402) - 0.5) * 9;
    const zc = Math.floor((bx + n * 5) / zw), th = hash(zc, n, 404); if (th > 0.25 && vnoise(bx * 0.013 + n * 9, n, 405) > 0.38) { const r = Math.abs(bx + n * 5 - (zc + 0.5) * zw) / (zw * 0.52); if (r < 1) b[bx] = (7 + th * 11) * (0.25 + 0.75 * Math.floor((1 - r) * 3.999) / 3) * (1 - r * 0.25); } }
  P = { k, b, f: 0.62 + 0.38 * hash(n, 7, 406) }; RPROF.set(n, P); return P; }
function randTon(bx, by) { const n0 = Math.floor(by / RP);
  for (let n = n0 + 2; n >= n0 - 1; n--) { const P = randProf(n), ka = P.k[bx]; if (by < ka - P.b[bx]) continue;
    const t = by > ka ? (by - ka) / (RP * 1.15) : 0; return t >= 1 ? 0 : (1 - t * t * (3 - 2 * t)) * P.f; }
  return 0; }
// render.js meldet die Nebel-Karte an (LKM = gesperrtes Land je 4-Punkte-Zelle, 0…1; ändert sich beim Freischalten)
G36.randInit = function (o) { RL = o.LKM; RFW = o.FW4; RFH = o.FH4; if (RW !== o.W || RH !== o.H) { RW = o.W; RH = o.H; RT = new Uint8Array(RW * RH); RN = new Uint8Array(RW * RH); RO = G36.ro = new Uint8Array(RW * RH); RPROF.clear(); } };
// Für einen Welt-Punkt (Index i, Spalte bx, Zeile by, kd = Art des Punkts, 0 = außerhalb der Karte): Deckung 0…1; Farbe steht danach in G36.rc.
// Wird nur gerufen, wenn render.js den Punkt neu beleuchtet (das Ergebnis liegt dann im Welt-Zwischenspeicher) – je Bild kostet der Rand nichts.
const RC = G36.rc = new Float32Array(3);
G36.rand = function (i, bx, by, kd) { const q = rand0(i, bx, by, kd); RO[i] = q >= 1 ? 255 : q * 254; return q; };   /* 74-REST: RO = Deckung 0…255; erst 255 heißt ganz verdeckt, dazwischen mischt die feine Ebene selbst */
/* 74-WEIT: Zu den vier Bildkanten der Welt hin laufen Hügel und Tannen wolkig in den glatten Nebelton aus (gleicher Ton wie die Wolken draußen, render.js drawClouds) – keine eckige Kante mehr */
function randAus(bx, by) { const d = Math.min(bx, RW - 1 - bx, by * 1.4, (RH - 1 - by) * 1.4); if (d > 330) return 1; const q = (d - 12 - (vnoise(bx * 0.012, by * 0.02, 413) * 0.75 + vnoise(bx * 0.05, by * 0.09, 414) * 0.25) * 190) / 120; return q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q); }
function rand0(i, bx, by, kd) { let lk = 1;
  if (kd) { const gx = bx >> 2, gy = by >> 2; if (gx >= RFW - 1 || gy >= RFH - 1) return 0; const c = gy * RFW + gx, l00 = RL[c], l10 = RL[c + 1], l01 = RL[c + RFW], l11 = RL[c + RFW + 1]; if (l00 + l10 + l01 + l11 < 0.08) return 0;
    const fx = (bx & 3) * 0.25, fy = (by & 3) * 0.25; lk = (l00 + (l10 - l00) * fx) * (1 - fy) + (l01 + (l11 - l01) * fx) * fy; if (lk < 0.1) return 0; }
  let ton = RT[i]; if (!ton) ton = RT[i] = 1 + Math.min(15, (randTon(bx, by) * randAus(bx, by) * 15 + bay(bx, by) * 0.999) | 0); ton--;
  let qv = lk; if (kd && lk < 0.97) { let rn = RN[i]; if (!rn) rn = RN[i] = 1 + ((vnoise(bx * 0.03, by * 0.045, 411) * 0.7 + vnoise(bx * 0.11, by * 0.15, 412) * 0.3) * 254 | 0); qv = lk + (rn * (1 / 255) - 0.5) * 0.5; }
  if (qv > 0.62) { const p = ((qv < 0.97 ? ton * (qv - 0.62) / 0.35 : ton) | 0) * 3;   /* 74-REST: Umrisse tauchen erst im dichten Nebel auf */ RC[0] = TP[p]; RC[1] = TP[p + 1]; RC[2] = TP[p + 2]; return 1; }
  if (qv > 0.34) { RC[0] = TP[0]; RC[1] = TP[1]; RC[2] = TP[2]; const a = (qv - 0.34) / 0.28; return a * a * (3 - 2 * a); }   /* 74-REST: weicher Auslauf statt vier Stufen */
  return 0; }
const TP = G36.randTP = new Float32Array(16 * 3);
function randFarbe(F, T) { const nf = T.nf, hell = 0.2 + F.day * 0.62, sil = F.day > 0.5 ? [0.30, 0.40, 0.42] : [0.10, 0.13, 0.24];
  for (let i = 0; i < 16; i++) { const a = i / 15 * 0.78; TP[i * 3] = (nf[0] * (1 - a) + nf[0] * sil[0] * a * 1.6) * hell; TP[i * 3 + 1] = (nf[1] * (1 - a) + nf[1] * sil[1] * a * 1.6) * hell; TP[i * 3 + 2] = (nf[2] * (1 - a) + nf[2] * sil[2] * a * 1.6) * hell; } }
const RLIG = [0.62, 0.6, 0.58];
// Rauch-Stempel: fertige Wölkchen (Größe 0…9, Form 0…5, Dichte 0…5) als Liste [dx, dy, Ton 0 Schatten / 1 Mitte / 2 Licht] – einmal gerechnet, dann nur noch kopiert
const STP = new Map(), sz = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
function stempel(gr, form, stufe, links) { const key = ((gr * 6 + form) * 6 + stufe) * 2 + (links < 0 ? 0 : 1); let S = STP.get(key); if (S) return S;
  const R = 1.4 + gr * 0.5, dicht = stufe >= 5 ? 9 : (stufe + 0.5) / 4.3, m = new Map();
  for (let b = 0; b < 3; b++) { const bx = Math.round((sz(form, b) - 0.5) * R * 1.5 + (b - 1) * R * 0.55), by = Math.round((sz(form, b + 7) - 0.5) * R * 0.9 - (b === 1 ? R * 0.35 : 0)), r = R * (b === 1 ? 1 : 0.72), r2 = r * r, ri = Math.ceil(r);
    for (let y = -ri; y <= ri; y++) for (let x = -ri; x <= ri; x++) { const dd = x * x + y * y * 1.25; if (dd > r2) continue; const X = bx + x, Y = by + y; if (bay(X + 64, Y + 64) >= dicht * (1.15 - dd / r2 * 0.45)) continue;
      const lage = (x * links * -0.55 - y * 0.85) / r; m.set((Y + 64) * 128 + X + 64, lage > 0.28 ? 2 : lage < -0.32 ? 0 : 1); } }
  S = new Int8Array(m.size * 3); let q2 = 0; for (const [k2, t] of m) { S[q2++] = (k2 % 128) - 64; S[q2++] = ((k2 / 128) | 0) - 64; S[q2++] = t; }
  STP.set(key, S); return S; }
G36.welt = function (api) { const t0 = performance.now();
  const { fR, fG, fB, NOF, KIND, DEP, W, H, VW, VH, cx, cy, OX, OY, F, LKM, FLM, FW4, FH4, merk, LIGHTS, vparts, toScreen } = api, T = F.g36 || tagAt(SIM.S.time), N = W * H;
  const teile = Object.assign({}, G36.teile, { rand: 0 });   // der Kartenrand liegt im Welt-Licht (G36.rand), nicht mehr hier
  if (!HT) { HT = new Float32Array(64); for (let i = 0; i < 64; i++) HT[i] = Math.exp(-i / 2 / 4.2); }
  // ---- Kartenrand + Bodennebel, zellenweise (4×4 Punkte): leere Zellen kosten fast nichts ----
  // ---- Rauch: geballte Wölkchen mit Licht- und Schattenseite, lösen sich gerastert auf ----
  if (teile.rauch) { const am = F.amb, su = F.sun, links = A.SUN[0] - A.SUN[1] < 0 ? -1 : 1, RF = G36._rf || (G36._rf = new Float32Array(18));
    for (let g = 0; g < 2; g++) { const grau = g ? 1.0 : 0.82; for (let t = 0; t < 3; t++) { const ton = t * 0.5, g2 = grau * (0.93 + ton * 0.16), q3 = (g * 3 + t) * 3;
        RF[q3] = (am[0] * 1.25 + su[0] * 0.1 + 0.01 + (am[0] * 0.25 + su[0] * 0.32 + 0.01) * ton) * RLIG[0] * g2; RF[q3 + 1] = (am[1] * 1.25 + su[1] * 0.1 + 0.01 + (am[1] * 0.25 + su[1] * 0.32 + 0.01) * ton) * RLIG[1] * g2; RF[q3 + 2] = (am[2] * 1.3 + su[2] * 0.1 + 0.02 + (am[2] * 0.2 + su[2] * 0.32 + 0.01) * ton) * RLIG[2] * g2; } }
    for (const p of vparts) { if (p.k !== 'smoke' || p.fog) continue; if (p.g == null) p.g = (Math.random() * 6) | 0;
      const [sx, sy] = toScreen(p.x, p.y, p.z), a = p.t / p.life, px = Math.round(sx - cx), py = Math.round(sy - cy); if (px < -12 || py < -12 || px > VW + 12 || py > VH + 12) continue;
      const R = (p.steam ? 1.4 : 1.6) + Math.min(1, a * 1.6) * (p.steam ? 2.6 : 3.6), dicht = a < 0.1 ? a / 0.1 + 0.4 : a < 0.6 ? 1.6 : 1.6 - (a - 0.6) / 0.4 * 1.6;
      const S = stempel(Math.min(9, Math.round((R - 1.4) * 2)), p.g, dicht >= 1.15 ? 5 : Math.max(0, Math.min(4, (dicht * 4.3) | 0)), links), q0 = p.steam ? 9 : 0;
      for (let k = 0; k < S.length; k += 3) { const X = px + S[k], Y = py + S[k + 1]; if (X < 0 || Y < 0 || X >= VW || Y >= VH) continue; const o = Y * VW + X, q3 = q0 + S[k + 2] * 3; fR[o] = RF[q3]; fG[o] = RF[q3 + 1]; fB[o] = RF[q3 + 2]; } } }   // ohne Merker: die feine Ebene übernimmt den Rauch über ihren Farbabgleich (Prozessor und Grafikkarte gleich)
  const ms = performance.now() - t0; G36.ms.welt = G36.ms.welt * 0.95 + ms * 0.05; G36.ms.letzt = ms; G36.ms.n++;
};
// Wasser-Glitzern: wenige kurze, liegende Striche in Grüppchen (0 = nichts, 1 = eine Stufe heller, 2 = seltener Funke). wx, wy = Welt-Bildpunkt, Tm = Spieluhr
const ih = (a, b) => { let n = Math.imul(a, 374761393) ^ Math.imul(b, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return (n ^ (n >>> 16)) >>> 0; };
G36.glitz = function (wx, wy, Tm) { if (wy & 1) return 0; const g = ih(wx >> 5, wy >> 4); if ((g & 255) > 95) return 0;   // nur in rund 3 von 8 Feldern
  const u = wx + ((wy * 7) % 13), seg = (u / 7) | 0; if (u - seg * 7 > 3 + (wy & 2)) return 0; const h = ih(seg, wy); if ((h & 255) > 44) return 0;
  const t = ((Tm * 0.35 + ((h >>> 8) & 255) * 0.03) | 0) & 3; if (t > 1) return 0; return ((h >>> 16) & 255) < 14 && t === 0 ? 2 : 1; };
// Nebel-Durchgang (render.js fogPass): Faktor für den alten, weichen Nebel
const nebelAus = () => !!(window.GQ && GQ.nebelAus);   /* 72-KLEIN: „Bodennebel aus“ holt den alten Dunst nicht zurück; nur die Stufe „niedrig“ von selbst behält ihn als einfachen Ersatz */
G36.dunstK = () => (SW.an || nebelAus() ? 0 : 1);   // der alte weiche Dunst entfällt, solange der neue Bodennebel läuft (Nebelmaschinen, Rauch und Sperr-Nebel bleiben)
Object.defineProperty(G36, 'nebelAktiv', { get: () => !!SW.an || nebelAus() });   // momente.js: alte Morgen-Schwaden aus, solange der neue Bodennebel läuft
G36.weltAn = () => !!G36.teile.rauch;


// =====================================================================================================================
// Bodennebel 2: dünne Schwaden in drei Lagen über dem Boden
// =====================================================================================================================
// Drei hauchdünne Nebel-Lagen. Jede Lage ist ein einmal gerechnetes, kachelbares Schwaden-Muster (SWW×SWH Welt-Punkte, glatter Rang 0…255), das langsam und
// ganzzahlig durch die Welt zieht. Sichtbar ist eine Lage dort, wo ihr Rang über der Schwelle liegt (Schwelle = Ort × Tageszeit); der Abstand zur Schwelle
// (e) wird je Bildpunkt abgelegt, NICHT die fertige Stufe. Der normale Weg schneidet e je Welt-Punkt in die Töne, die feine Ebene interpoliert e zwischen
// den Welt-Punkten und schneidet erst dann je feinem Punkt (wie bei Distanzfeldern): feine, scharfe Kanten ohne Verwischen. Höhe: je Punkt Höhe z über dem
// Boden wird von e abgezogen – Dächer, Kronen, Schilder schauen heraus, an Wänden läuft der Nebel mit der Schwaden-Form aus statt als waagrechte Kante.
const SWW = 512, SWH = 256, SWZ = [1, 4, 7], SWZK = [90, 26, 14];
const SW = G36.sw = { an: 0, k: 0, ms: 0, v: 1, gen: 1, buf: null, be: null, bg: null, bl: null, rv: null, c: new Float32Array(27), lk: 0, al: [0.18, 0.26, 0.36], at: 0.1, kd: 0.95, g0: -8, g1: 8, fr: 8, cap: 0.4, zk: SWZK, tp: null };
let SWT = null, SWG = null, SWM = null, swKey = '';
// Muster je Lage: liegend gestrecktes Wolken-Rauschen. Die große Form (Bänke, dazwischen freie Wiese) ist allen Lagen gemeinsam, aber je Lage versetzt – so
// überlappen sie nur teilweise (Löcher, 2–3 Töne). Kleine Inseln fallen bei jeder Schwelle weg (Öffnen). SWT = Rang 0…255 (Schwelle = bedeckter Anteil),
// SWG = Rang-Gefälle nach unten (für Oberkante / Körper / Unterseite).
function swBau() { const T = [], Gd = [], n = SWW * SWH, per = (x, y, nx, ny, sd) => { const fx = x * nx / SWW, fy = y * ny / SWH, i = Math.floor(fx), j = Math.floor(fy), u = sm(fx - i), v = sm(fy - j), H = (a, b) => hash(((a % nx) + nx) % nx, ((b % ny) + ny) % ny, sd);
    return (H(i, j) * (1 - u) + H(i + 1, j) * u) * (1 - v) + (H(i, j + 1) * (1 - u) + H(i + 1, j + 1) * u) * v; };
  const lauf = (a, rx, ry, mn) => { const b = new Float32Array(n), c = new Float32Array(n), f = mn ? Math.min : Math.max;
    for (let y = 0; y < SWH; y++) for (let x = 0; x < SWW; x++) { let v = a[y * SWW + x]; for (let d = 1; d <= rx; d++) v = f(v, a[y * SWW + ((x + d) & (SWW - 1))], a[y * SWW + ((x - d) & (SWW - 1))]); b[y * SWW + x] = v; }
    for (let y = 0; y < SWH; y++) for (let x = 0; x < SWW; x++) { let v = b[y * SWW + x]; for (let d = 1; d <= ry; d++) v = f(v, b[((y + d) & (SWH - 1)) * SWW + x], b[((y - d) & (SWH - 1)) * SWW + x]); c[y * SWW + x] = v; } return c; };
  for (let L = 0; L < 3; L++) { let h = new Float32Array(n); const sd = 440 + L * 10;
    for (let y = 0; y < SWH; y++) for (let x = 0; x < SWW; x++) { const wx = x + (per(x, y, 4, 4, 445) - 0.5) * 30 + (per(x, y, 34, 17, sd + 7) - 0.5) * 5, wy = y + (per(x, y, 6, 5, 446) - 0.5) * 12 + (per(x, y, 40, 20, sd + 8) - 0.5) * 3;
      h[y * SWW + x] = per(wx + L * 31, wy + L * 9, 4, 7, 447) * 0.46 + per(wx, wy, 5, 20, sd) * 0.3 + per(wx, wy, 12, 44, sd + 1) * 0.24; }
    h = lauf(lauf(h, 4, 1, 1), 4, 1, 0);
    const ord = Array.from({ length: n }, (_, i) => i).sort((a, b) => h[a] - h[b]), rk = new Float32Array(n); for (let i = 0; i < n; i++) rk[ord[i]] = i * 256 / n;
    const t = new Uint8Array(n), g = new Int8Array(n); for (let y = 0; y < SWH; y++) for (let x = 0; x < SWW; x++) { const o = y * SWW + x, d = (rk[((y + 3) % SWH) * SWW + x] - rk[((y + SWH - 2) % SWH) * SWW + x]) * 0.5; t[o] = rk[o] | 0; g[o] = d > 127 ? 127 : d < -127 ? -127 : d; }
    if (!L) { const gs = Int8Array.from(g).sort(); SW.g0 = gs[(n * 0.22) | 0]; SW.g1 = gs[(n * 0.66) | 0]; }
    T.push(t); Gd.push(g); }
  SWG = Gd; return T; }
// Ort: Nebel-Menge je 4-Punkte-Zelle (0…255), fest in der Welt. Wasser, Wald, Friedhof ziehen ihn an; breite, ruhige Senken dazu.
function swOrt(P) { const S = SIM.S, k = SIM.terVer + '|' + S.b.length + '|' + (SIM.objs ? SIM.objs.length : 0); if (k === swKey && SWM) return; swKey = k;
  const MW = SIM.MW, MH = SIM.MH, T = SIM.terrain, n = MW * MH, wa = new Float32Array(n), tr = new Float32Array(n), fr = new Float32Array(n);
  for (let i = 0; i < n; i++) if (T[i] === 2) wa[i] = 1;
  for (const o of SIM.objs || []) if ((o.kind === 'pine' || o.kind === 'dead') && o.x >= 0 && o.y >= 0 && o.x < MW && o.y < MH) tr[o.y * MW + o.x] += 1;
  for (const b of S.b) { const d = G.BDEF[b.t] || {}; if (b.t === 'pine' || b.t === 'forst') tr[b.y * MW + b.x] += 1; else if (b.t === 'friedhof' || b.t === 'chapel') { for (let j = -1; j <= (d.h || 1); j++) for (let i = -1; i <= (d.w || 1); i++) { const x = b.x + i, y = b.y + j; if (x >= 0 && y >= 0 && x < MW && y < MH) fr[y * MW + x] = 1; } } }
  const box = (a, r, x, y) => { let q2 = 0; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < MW && Y < MH) q2 += a[Y * MW + X]; } return q2; };
  const LO = new Float32Array(n); for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) LO[y * MW + x] = Math.max(Math.min(1, box(wa, 1, x, y) / 3.4), Math.min(1, box(tr, 2, x, y) / 9) * 0.75, fr[y * MW + x] * 0.8);
  /* 45-NEBEL: Bebautes (Wege, Plätze, Häuser) trägt weniger Nebel, Stege und Brücken liegen über dem Wasser und bleiben fast frei */
  const BF = new Float32Array(n).fill(1); for (let i = 0; i < n; i++) { const t = T[i]; if (t === 6 || t === 7) BF[i] = 0.1; else if (t === 1 || t === 3 || t === 4 || t === 5) BF[i] = 0.5; }
  for (const b of S.b) { if (b.t === 'pine' || b.t === 'forst' || b.t === 'friedhof' || b.t === 'chapel') continue; const d = G.BDEF[b.t] || {}; for (let j = 0; j < (d.h || 1); j++) for (let i = 0; i < (d.w || 1); i++) { const x = b.x + i, y = b.y + j; if (x >= 0 && y >= 0 && x < MW && y < MH && BF[y * MW + x] > 0.45) BF[y * MW + x] = 0.45; } }
  const FW4 = P.FW4, FH4 = P.FH4; SWM = new Uint8Array(FW4 * FH4 + FW4 + 2); const Lq = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? 0.6 : LO[y * MW + x]), Bq = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? 1 : BF[y * MW + x]);
  for (let gy = 0; gy < FH4; gy++) for (let gx = 0; gx < FW4; gx++) { const sx = gx * 4 + 2 - P.OX, sy = gy * 4 + 2 - P.OY, X = sy + sx / 2, Y = sy - sx / 2, u = X / 16 - 0.5, v = Y / 16 - 0.5, i0 = Math.floor(u), j0 = Math.floor(v), fu = u - i0, fv = v - j0;
    const lok = (Lq(i0, j0) * (1 - fu) + Lq(i0 + 1, j0) * fu) * (1 - fv) + (Lq(i0, j0 + 1) * (1 - fu) + Lq(i0 + 1, j0 + 1) * fu) * fv, bf = (Bq(i0, j0) * (1 - fu) + Bq(i0 + 1, j0) * fu) * (1 - fv) + (Bq(i0, j0 + 1) * (1 - fu) + Bq(i0 + 1, j0 + 1) * fu) * fv, senke = vnoise(X * 0.0075 + 3, Y * 0.0095, 377);
    SWM[gy * FW4 + gx] = clamp((0.12 + Math.max(0, senke - 0.42) * 0.55 + lok * 0.16) * bf, 0, 1) * 255; } }   /* flache Wiese wenig, Senken und Wasser mehr */
// Licht je Bild: Menge und Farben je Lage (Unterseite, Körper, Oberkante; obere Lagen etwas heller)
const SWGO = [0.66, 0.42, 0.16], SWLI = [0.1, 0.02, 0.3], SWTI = [1.25, 1.05, 1.5], SWKA = [0.72, 0.84, 1.08];
/* 45-NEBEL: zarte Schwaden. Eine ruhige Farbe (Nebelfarbe der Tageszeit, halb entfärbt, mit Himmelslicht), keine getönten Ober-/Unterkanten mehr.
   Deckung je Lage in vier feinen Stufen zum Rand hin (SW.al[0…2], SW.at = voll), alle Lagen zusammen höchstens SW.cap: 25 % am Tag, 35 % in der Nacht.
   Menge: am Tag nur ein Hauch (Senken, Wasser), Morgen/Abend/Nacht mehr, Herbst mehr; mit Werkzeug in der Hand fast weg. */
const swBau3 = () => { const g = window.G; return !!(g && (g.tool || g.ghost)); };
function swLicht(F, T) { const sn = clamp((F.snowL || 0) / 4, 0, 1), fk = 0.6 + 0.4 * clamp(SIM.fogK == null ? 1 : SIM.fogK, 0.2, 1.4), hb = (window.SIM && SIM.season ? SIM.season() : 1) === 2 ? 1.3 : 1;
  const k = fk * Math.max(T.dunst, 0.14) * (1 + F.dark * 1.0) * (1 + F.wet * 0.35) * (1 - 0.5 * sn) * hb * (swBau3() ? 0.15 : 1); SW.k = k; if (k < 0.04) return; SW.an = 1;
  const nf = T.nf, am = F.amb, su = F.sun, d = F.day, C = SW.c, mo = [0.035 * F.dark, 0.06 * F.dark, 0.13 * F.dark], gm = (nf[0] + nf[1] + nf[2]) / 3, KU = [0.98, 1, 1.03];   /* mo: Mondschimmer, damit er nachts heller ist als der Boden */
  for (let L = 0; L < 3; L++) { const g = 0.97 + L * 0.03; for (let c = 0; c < 3; c++) { const o = L * 9 + c, ka = (am[c] * 1.15 + su[c] * 0.06 + mo[c]) * SWKA[c], n = nf[c] + (gm * KU[c] - nf[c]) * 0.55;
      const v = ((n * (0.2 + 1.02 * d) + am[c] * (0.5 - 0.2 * d) + su[c] * 0.07 * d + mo[c] * 0.9) * (1 - sn) + ka * 0.92 * sn) * g; C[o] = C[o + 3] = C[o + 6] = v; } }
  { const A = SW.al, m = 0.11 + 0.04 * F.dark; A[0] = m * 0.3; A[1] = m * 0.55; A[2] = m * 0.8; SW.at = m; SW.cap = 0.25 + 0.1 * F.dark; SW.fr = 6; }
  SW.day = d; SW.kd = 0.95 + 0.05 * sn; SW.tp = TP;
  SW.lk = T.lampe * 0.2; }   /* ruhiger Tageswert der Lampen (ohne Flackern): der Puffer wird nur beim Zug-Schritt neu gerechnet */
// Aus den abgelegten Werten eines Punkts (e je Lage = Abstand zur Schwelle, g je Lage = Gefälle, z = Höhe, Lampenlicht, w = Anteil Rand-Nebel) die Farbe:
// Boden × MX[3] + (MX[0], MX[1], MX[2]). Dieselbe Rechnung steht als Shader in nahgl.js (swMix) – beide gleich halten.
const MX = SW.mx = new Float32Array(4);
function swMix(e0, e1, e2, g0, g1, g2, z, lr, lg, lb, w) { const AL = SW.al, AT = SW.at, FR = SW.fr, F2 = FR * 2, F3 = FR * 3.5, C = SW.c; let a0 = 0, a1 = 0, a2 = 0; const q0 = 1, q1 = 1, q2 = 1;   /* 45-NEBEL: ein Ton je Lage, Deckung in vier Stufen nach Abstand zum Rand */
  e2 -= z * SWZK[2]; if (e2 > 0) a2 = e2 <= FR ? AL[0] : e2 <= F2 ? AL[1] : e2 <= F3 ? AL[2] : AT;
  e1 -= z * SWZK[1]; if (e1 > 0) a1 = e1 <= FR ? AL[0] : e1 <= F2 ? AL[1] : e1 <= F3 ? AL[2] : AT;
  e0 -= z * SWZK[0]; if (e0 > 0) a0 = e0 <= FR ? AL[0] : e0 <= F2 ? AL[1] : e0 <= F3 ? AL[2] : AT;
  if (a0 + a1 + a2 === 0) { MX[3] = 1; return 0; }
  const A = 1 - (1 - a0) * (1 - a1) * (1 - a2), cap = SW.cap; if (A > cap) { const f = cap / A; a0 *= f; a1 *= f; a2 *= f; }
  let r = 0, g = 0, b = 0, E = 1; const KD = SW.kd + (1 - SW.kd) * w, v = 1 - w, tr = TP[0] * w, tg = TP[1] * w, tb = TP[2] * w;   /* w: zum Kartenrand hin Farbe des Rand-Nebels, deckend statt leuchtend */
  lr *= v; lg *= v; lb *= v;
  if (a0) { const j = q0 * 3; r = (C[j] * v + tr + lr) * a0; g = (C[j + 1] * v + tg + lg) * a0; b = (C[j + 2] * v + tb + lb) * a0; E = 1 - a0 * KD; }
  if (a1) { const j = 9 + q1 * 3, e = 1 - a1 * KD; r = r * e + (C[j] * v + tr + lr) * a1; g = g * e + (C[j + 1] * v + tg + lg) * a1; b = b * e + (C[j + 2] * v + tb + lb) * a1; E *= e; }
  if (a2) { const j = 18 + q2 * 3, e = 1 - a2 * KD; r = r * e + (C[j] * v + tr + lr) * a2; g = g * e + (C[j + 1] * v + tg + lg) * a2; b = b * e + (C[j + 2] * v + tb + lb) * a2; E *= e; }
  MX[0] = r; MX[1] = g; MX[2] = b; MX[3] = E; return 1; }
// Nebel-Puffer je Bildpunkt (alle Uint32): SB.e = e0, e1, e2 (+128; 0 = kein Nebel in der Nähe), Höhe ×16 · SB.g = g0, g1, g2 (+128), Rand-Anteil · SB.l = Lampenlicht ×100
// SB.b = fertig geschnitten für den normalen Weg (Deckung ×510, Farbe ×120; Deckung 0 mit Wert ≠ 0 = Nebel nur in der Nähe).
// Gerechnet wird nur, was neu ist: steht die Kamera, bleibt alles bis zum nächsten Zug-Schritt liegen; beim Schwenken wird verschoben und nur der neue Rand gerechnet.
const SB = { b: null, e: null, g: null, l: null, cx: 0, cy: 0, key: '', n: 0, voll: 0, neu: 1, dr: [], pend: 1e9, vw: 0, vh: 0, tn: 0, O: null };
G36.nebelDirty = function (x0, y0, x1, y1) { if (x0 === undefined || SB.dr.length >= 160) SB.neu = 1; else SB.dr.push(x0, y0, x1, y1); };   /* render.js meldet neu gebackene Welt-Ausschnitte (Welt-Punkte, einschließlich) */
function swRect(P, x0, y0, x1, y1, O) { const { KIND, DEP, W, VW, cx, cy, OY, FLM, LKM, FW4 } = P, T0 = SWT[0], T1 = SWT[1], T2 = SWT[2], H0 = SWG[0], H1 = SWG[1], H2 = SWG[2], K = SW.k, lk = SW.lk * 100, M = SWM, D3 = 16 / 3, B = SB.b, BE = SB.e, BG = SB.g, BL = SB.l,
    RO = G36.teile.rand && G36.ro && G36.ro.length === W * P.H ? G36.ro : null, XM = SWW - 1, YM = SWH - 1, ox0 = O[0], oy0 = O[1], ox1 = O[2], oy1 = O[3], ox2 = O[4], oy2 = O[5], mM = M.length - 1, mL = LKM.length - 1, mF = FLM.length - 3;
  const RV = SB.rv;
  for (let y = y0; y < y1; y++) { RV[y]++; const by = y + cy, row = by * W + cx, sy2 = 2 * (by - OY), cr = (by >> 2) * FW4, fy = (by & 3) * 0.25;
    const r0 = ((by + oy0) & YM) * SWW, r1 = ((by + oy1) & YM) * SWW, r2 = ((by + oy2) & YM) * SWW;
    let cc = -1, ma = 0, mb = 0, la = 0, lb2 = 0, leer = true, c = 0, f0 = 0, f1 = 0, f2 = 0, d0 = 0, d1 = 0, d2 = 0;
    for (let x = x0, o = y * VW + x0; x < x1; x++, o++) { const bx = x + cx, fx = (bx & 3) * 0.25; c = cr + (bx >> 2);
      if (c !== cc) { cc = c; const c1 = c < mM ? c + 1 : c, cu = c + FW4 <= mM ? c + FW4 : c, cv = cu < mM ? cu + 1 : cu, k1 = c < mL ? c + 1 : c, ku = c + FW4 <= mL ? c + FW4 : c, kv = ku < mL ? ku + 1 : ku;   /* Menge, Rand und Lampenlicht zwischen den 4er-Zellen weich (sonst Kanten im Zellen-Raster) */
        ma = M[c] + (M[cu] - M[c]) * fy; mb = M[c1] + (M[cv] - M[c1]) * fy; la = LKM[c] + (LKM[ku] - LKM[c]) * fy; lb2 = LKM[k1] + (LKM[kv] - LKM[k1]) * fy; leer = Math.max(ma, mb) * K + Math.max(la, lb2) * 110 < 12;
        if (!leer) { const a = Math.min(c * 3, mF), b = Math.min(c1 * 3, mF), u = Math.min(cu * 3, mF), v = Math.min(cv * 3, mF); f0 = FLM[a] + (FLM[u] - FLM[a]) * fy; f1 = FLM[a + 1] + (FLM[u + 1] - FLM[a + 1]) * fy; f2 = FLM[a + 2] + (FLM[u + 2] - FLM[a + 2]) * fy; d0 = FLM[b] + (FLM[v] - FLM[b]) * fy - f0; d1 = FLM[b + 1] + (FLM[v + 1] - FLM[b + 1]) * fy - f1; d2 = FLM[b + 2] + (FLM[v + 2] - FLM[b + 2]) * fy - f2; } }
      B[o] = 0; BE[o] = 0; BG[o] = 0x808080;
      if (leer) continue; const lq = la + (lb2 - la) * fx; let am = (ma + (mb - ma) * fx) * K + lq * 110; am *= 0.86; if (am > 70) am = 70; const thr = 127 - am;   /* 127 = 255 − 128: e gleich mit Versatz */
      const u0 = r0 + ((bx - ox0) & XM), u1 = r1 + ((bx - ox1) & XM), u2 = r2 + ((bx - ox2) & XM); let e0 = (T0[u0] - thr) | 0, e1 = (T1[u1] - thr) | 0, e2 = (T2[u2] - thr) | 0;
      if (e0 < 80 && e1 < 80 && e2 < 80) continue;   /* weiter als 48 unter der Schwelle: auch die feine Ebene findet hier nichts */
      const i = row + x, kd = KIND[i]; if (!kd) continue; if (lq > 0.02 && RO && RO[i] > 150) continue;
      let zb = kd === 2 ? ((DEP[i] - sy2) * D3) | 0 : 0; if (zb < 0) zb = 0; if (zb > 150) continue;
      if (e0 < 1) e0 = 1; if (e1 < 1) e1 = 1; if (e2 < 1) e2 = 1;
      const g0 = H0[u0] + 128, g1 = H1[u1] + 128, g2 = H2[u2] + 128, w8 = lq > 0.33 ? 255 : lq > 0.02 ? (lq * 765) | 0 : 0;
      let l0 = ((f0 + d0 * fx) * lk) | 0, l1 = ((f1 + d1 * fx) * lk) | 0, l2 = ((f2 + d2 * fx) * lk) | 0; if (l0 > 255) l0 = 255; if (l1 > 255) l1 = 255; if (l2 > 255) l2 = 255;
      BE[o] = (e0 | (e1 << 8) | (e2 << 16) | (zb << 24)) >>> 0; BG[o] = (g0 | (g1 << 8) | (g2 << 16) | (w8 << 24)) >>> 0; BL[o] = l0 | (l1 << 8) | (l2 << 16);
      if (!swMix(e0 - 128, e1 - 128, e2 - 128, g0 - 128, g1 - 128, g2 - 128, zb * 0.0625, l0 * 0.01, l1 * 0.01, l2 * 0.01, w8 * (1 / 255))) { B[o] = 256; continue; }
      const ax = 1 - MX[3], q = 120 / ax; let A8 = (ax * 510 + 0.5) | 0, R8 = (MX[0] * q + 0.5) | 0, G8 = (MX[1] * q + 0.5) | 0, B8 = (MX[2] * q + 0.5) | 0; if (A8 < 1) A8 = 1; if (R8 > 255) R8 = 255; if (G8 > 255) G8 = 255; if (B8 > 255) B8 = 255;
      B[o] = (A8 | (R8 << 8) | (G8 << 16) | (B8 << 24)) >>> 0; } } }
// Feine Ebene (Prozessor): Ist Punkt o an einer Nebel-Kante (ein Nachbar hat eine andere Deckung)? Dann rechnet swFein je feinem Punkt, sonst gilt SB.b.
G36.swKante = function (o, x, y, VW, VH) { const B = SB.b, a = B[o] & 255; if (x < 1 || y < 1 || x >= VW - 1 || y >= VH - 1) return true;
  return (B[o - 1] & 255) !== a || (B[o + 1] & 255) !== a || (B[o - VW] & 255) !== a || (B[o + VW] & 255) !== a || (B[o - VW - 1] & 255) !== a || (B[o - VW + 1] & 255) !== a || (B[o + VW - 1] & 255) !== a || (B[o + VW + 1] & 255) !== a; };
// Feiner Punkt (u, v in normalen Bildpunkten, Mitte des feinen Punkts) im normalen Punkt o: e und g zwischen den vier Nachbarn interpoliert, dann geschnitten → SW.mx; 0 = kein Nebel
G36.swFein = function (o, u, v, VW, VH) { u = Math.floor(u * 2) * 0.5 + 0.25; v = Math.floor(v * 2) * 0.5 + 0.25;   /* Kanten auf halbe normale Punkte gerastert (Pixel-Look) */ const BE = SB.e, BG = SB.g, c = BE[o], l = SB.l[o]; let xa = Math.floor(u - 0.5), ya = Math.floor(v - 0.5); const fx = u - 0.5 - xa, fy = v - 0.5 - ya; let xb = xa + 1, yb = ya + 1; if (xa < 0) xa = 0; if (ya < 0) ya = 0; if (xb >= VW) xb = VW - 1; if (yb >= VH) yb = VH - 1;
  const o00 = ya * VW + xa, o10 = ya * VW + xb, o01 = yb * VW + xa, o11 = yb * VW + xb, w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy, E0 = BE[o00], E1 = BE[o10], E2 = BE[o01], E3 = BE[o11], G0 = BG[o00], G1 = BG[o10], G2 = BG[o01], G3 = BG[o11];
  return swMix((E0 & 255) * w00 + (E1 & 255) * w10 + (E2 & 255) * w01 + (E3 & 255) * w11 - 128, ((E0 >> 8) & 255) * w00 + ((E1 >> 8) & 255) * w10 + ((E2 >> 8) & 255) * w01 + ((E3 >> 8) & 255) * w11 - 128, ((E0 >> 16) & 255) * w00 + ((E1 >> 16) & 255) * w10 + ((E2 >> 16) & 255) * w01 + ((E3 >> 16) & 255) * w11 - 128,
    (G0 & 255) * w00 + (G1 & 255) * w10 + (G2 & 255) * w01 + (G3 & 255) * w11 - 128, ((G0 >> 8) & 255) * w00 + ((G1 >> 8) & 255) * w10 + ((G2 >> 8) & 255) * w01 + ((G3 >> 8) & 255) * w11 - 128, ((G0 >> 16) & 255) * w00 + ((G1 >> 16) & 255) * w10 + ((G2 >> 16) & 255) * w01 + ((G3 >> 16) & 255) * w11 - 128,
    (c >>> 24) * 0.0625, (l & 255) * 0.01, ((l >> 8) & 255) * 0.01, ((l >> 16) & 255) * 0.01, (BG[o] >>> 24) * (1 / 255)); };
function swZug(Tm) { const zx = Math.floor(Tm * 0.4), Tq = zx * 2.5, zy = Math.floor(Tq * 0.02), ru = Math.round; return [zx + ru(7 * Math.sin(Tq * 0.006)), zy + SWZ[0], zx + 9 + ru(8 * Math.sin(Tq * 0.008 + 2)), zy + ru(3 * Math.sin(Tq * 0.005)) + 2 + SWZ[1], zx + 21 + ru(9 * Math.sin(Tq * 0.007 + 4)), zy + ru(3 * Math.sin(Tq * 0.004 + 1)) + 5 + SWZ[2]]; }
G36.schwaden = function (P) { if (!SW.an) { SW.buf = null; return; } const t0 = performance.now(); if (!SWT) SWT = swBau(); const mk = swKey; swOrt(P);
  const { VW, VH, cx, cy, Tm } = P, n = VW * VH; if (!SB.b || SB.b.length < n || SB.b.length > n * 3 /* nach einem großen Foto wieder klein */) { const m = Math.ceil(n * 1.2); SB.b = new Uint32Array(m); SB.e = new Uint32Array(m); SB.g = new Uint32Array(m); SB.l = new Uint32Array(m); SB.key = ''; SB.neu = 1; }
  if (!SB.rv || SB.rv.length < VH) SB.rv = new Uint8Array(VH + 64); SW.rv = SB.rv;
  let O = swZug(Tm);   /* Zug: 0,4 Punkte je Sekunde nach rechts; Pendeln und Sinken der Lagen nur im selben Takt (ein Neu-Rechnen je Schritt, alle 2,5 s) */
  /* Schlüssel: Zug-Schritt und nur grob das Licht – Farbe und Menge werden bei jedem Zug-Schritt (alle 2,5 s) ohnehin frisch übernommen */
  let key = O.join(',') + ',' + ((SW.k * 25 + 0.5) | 0) + ',' + ((SW.day * 8 + 0.5) | 0) + ',' + ((SW.lk * 8 + 0.5) | 0) + ',' + TP[0].toFixed(1) + ',' + ((SW.kd * 20) | 0);   /* SW.al/cap hängen nur an day */
  /* Zug-Schritt oder Lichtschritt: in drei Bändern über drei Bilder (1 Punkt Versatz für zwei Bilder sieht man nicht) – keine Spitze. Foto, erster Lauf, neue Welt: alles sofort. */
  { const nw = performance.now(); if (key !== SB.key && SB.O && !P.ganz && nw - SB.tn < 1200) { O = SB.O; key = SB.key; } else if (key !== SB.key) { SB.tn = nw; SB.O = O; } }   /* höchstens ein Schritt je 1,2 s echter Zeit – im Zeitraffer springt der Nebel dann weiter, rechnet aber nicht öfter */
  let voll = 0, neu = 0; const bh = Math.ceil(VH / 3);
  if (SB.neu || mk !== swKey || P.ganz || SB.vw !== VW || SB.vh !== VH || (key !== SB.key && SB.pend < VH)) { swRect(P, 0, 0, VW, VH, O); SB.voll++; neu = 1; voll = 1; SB.pend = VH; }
  else { if (cx !== SB.cx || cy !== SB.cy) { const dx = SB.cx - cx, dy = SB.cy - cy;   /* Schwenk: verschieben, nur den neuen Rand rechnen */
      if (Math.abs(dx) >= VW || Math.abs(dy) >= VH) { swRect(P, 0, 0, VW, VH, O); voll = 1; SB.pend = VH; }
      else { const d = dy * VW + dx; for (const B of [SB.b, SB.e, SB.g, SB.l]) { if (d > 0) B.copyWithin(d, 0, n - d); else if (d < 0) B.copyWithin(0, -d, n); }
        if (dy > 0) swRect(P, 0, 0, VW, dy, O); else if (dy < 0) swRect(P, 0, VH + dy, VW, VH, O);
        const ya = dy > 0 ? dy : 0, yb = dy < 0 ? VH + dy : VH; if (dx > 0) swRect(P, 0, ya, dx, yb, O); else if (dx < 0) swRect(P, VW + dx, ya, VW, yb, O);
        if (SB.pend < VH) SB.pend = Math.max(0, Math.min(VH, SB.pend + dy)); }
      SW.gen++; SB.rv.fill(SB.rv[0] + 1); }
    if (key !== SB.key) { SB.pend = 0; SB.voll++; }
    if (SB.pend < VH && !voll) { const e = Math.min(VH, SB.pend + bh); swRect(P, 0, SB.pend, VW, e, O); SB.pend = e; neu = 1; } }
  SB.vw = VW; SB.vh = VH;
  if (SB.dr.length) { if (!voll) { const D = SB.dr; for (let q = 0; q < D.length; q += 4) { const xa = Math.max(0, D[q] - cx), ya = Math.max(0, D[q + 1] - cy - 8), xb = Math.min(VW, D[q + 2] - cx + 1), yb = Math.min(VH, D[q + 3] - cy + 1); if (xb > xa && yb > ya) { swRect(P, xa, ya, xb, yb, O); neu = 1; } } } SB.dr.length = 0; }
  if (neu) { SW.v++; SW.gen++; }   /* v: Inhalt neu (feine Ebene rechnet Nebel-Punkte nach) · gen: Puffer geändert, auch nur verschoben (Grafikkarte lädt neu hoch) */
  SB.neu = 0; SB.key = key; SB.cx = cx; SB.cy = cy; SW.buf = SB.b; SW.be = SB.e; SW.bg = SB.g; SW.bl = SB.l; SB.n++;
  const ms = performance.now() - t0; SW.ms = SW.ms * 0.95 + ms * 0.05; };
/* 45-NEBEL Übersicht: derselbe Nebel vereinfacht – gleiche Muster, gleicher Zug, gleiche Menge je Ort, gleiche Stufen und Farbe; je 4 Welt-Punkte ein Wert, ohne Höhen.
   P: FW4, FH4, OX, OY, Tm, ex (Belichtung), TM (Tonwert-Tabelle). Liefert eine Leinwand FW4 × FH4 (Welt/4) oder null. Neu gerechnet nur je Zug-Schritt oder Lichtschritt. */
const OVN = { cv: null, key: '', im: null };
G36.nebelOv = function (P) { if (!SW.an) return null; if (!SWT) SWT = swBau(); swOrt(P); const O = swZug(P.Tm), FW4 = P.FW4, FH4 = P.FH4, C = SW.c;
  const key = O.join(',') + ',' + ((SW.k * 25 + 0.5) | 0) + ',' + ((SW.day * 12 + 0.5) | 0) + ',' + ((P.ex * 20) | 0) + ',' + swKey + ',' + FW4; if (key === OVN.key && OVN.cv) return OVN.cv; OVN.key = key;
  if (!OVN.cv || OVN.cv.width !== FW4 || OVN.cv.height !== FH4) { OVN.cv = document.createElement('canvas'); OVN.cv.width = FW4; OVN.cv.height = FH4; OVN.im = null; } const x2 = OVN.cv.getContext('2d'); if (!OVN.im) OVN.im = x2.createImageData(FW4, FH4);
  const D = new Uint32Array(OVN.im.data.buffer), K = SW.k, M = SWM, XM = SWW - 1, YM = SWH - 1, AL = SW.al, AT = SW.at, FR = SW.fr, F2 = FR * 2, F3 = FR * 3.5, cap = SW.cap, MWp = SIM.MW * 16, MHp = SIM.MH * 16, TM = P.TM, q = P.ex * 1024, col = [0, 0, 0];
  for (let L = 0; L < 3; L++) { let v = 0xff000000; for (let c = 0; c < 3; c++) { let i = (C[L * 9 + 3 + c] * q) | 0; if (i > 8191) i = 8191; v |= (TM[i] & 255) << (c * 8); } col[L] = v >>> 0; }
  const st = e => (e <= 0 ? 0 : e <= FR ? AL[0] : e <= F2 ? AL[1] : e <= F3 ? AL[2] : AT);
  for (let gy = 0; gy < FH4; gy++) { const by = gy * 4 + 2, r0 = ((by + O[1]) & YM) * SWW, r1 = ((by + O[3]) & YM) * SWW, r2 = ((by + O[5]) & YM) * SWW, sy = by - P.OY;
    for (let gx = 0, o = gy * FW4; gx < FW4; gx++, o++) { D[o] = 0; let am = M[o] * K * 0.86; if (am < 10) continue; if (am > 70) am = 70; const bx = gx * 4 + 2, sx = bx - P.OX, X = sy + sx / 2, Y = sy - sx / 2; if (X < 0 || Y < 0 || X >= MWp || Y >= MHp) continue;
      const thr = 255 - am; let a0 = st(SWT[0][r0 + ((bx - O[0]) & XM)] - thr), a1 = st(SWT[1][r1 + ((bx - O[2]) & XM)] - thr), a2 = st(SWT[2][r2 + ((bx - O[4]) & XM)] - thr); if (a0 + a1 + a2 === 0) continue;
      let A = (1 - (1 - a0) * (1 - a1) * (1 - a2)) * 1.45; if (A > cap * 1.2) A = cap * 1.2; if (RL && RL[o] > 0.04) { const lf = 1 - RL[o] * 1.6; if (lf <= 0.03) continue; A *= lf; } /* 74-WEIT: kein Bodennebel über gesperrtem Land (lag dort als schräg abgeschnittener Fleck) */   /* etwas kräftiger: das Weichzeichnen der Übersicht nimmt die Spitzen weg */ const cc = col[a2 >= a1 && a2 >= a0 ? 2 : a1 >= a0 ? 1 : 0]; D[o] = ((cc & 0xffffff) | (((A * 255 + 0.5) | 0) << 24)) >>> 0; } }
  x2.putImageData(OVN.im, 0, 0); return OVN.cv; };
/* 45-NEBEL: Deckung des Bodennebels (0…1) am Bildpunkt (x, y) des normalen Bildes – für Dinge, die nachträglich auf eigener Leinwand gezeichnet werden (Enten, Boote): Fuß leicht umspielen */
G36.nebelBei = function (x, y) { const B = SB.b; if (!SW.an || !B || x < 0 || y < 0 || x >= SB.vw || y >= SB.vh) return 0; return (B[y * SB.vw + x] & 255) * (1 / 510); };
/* 46-HD: Schein der Lampen für die feine Ebene weich und rund. Das Leucht-Raster hat je 4 × 4 Punkte nur einen Wert; fein vergrößert steht sonst ein Rechteck um jede
   Laternenkugel. Zweimal 1-2-1 geglättet (quer und hoch), Helligkeit ausgeglichen. Das normale Bild benutzt weiter das ungeglättete Raster (bleibt pixelgleich). */
let BWa = new Uint8ClampedArray(0), BWb = new Float32Array(0);
G36.scheinWeich = function (bd, fw, fh) { const n = fw * fh * 4; if (BWa.length !== bd.length) { BWa = new Uint8ClampedArray(bd.length); BWb = new Float32Array(bd.length); } const A = BWa, T = BWb, r4 = fw * 4;
  for (let y = 0; y < fh; y++) { const r = y * r4; for (let x = 0; x < fw; x++) { const o = r + x * 4, l = x > 0 ? o - 4 : o, q = x < fw - 1 ? o + 4 : o; T[o] = bd[l] + bd[o] * 2 + bd[q]; T[o + 1] = bd[l + 1] + bd[o + 1] * 2 + bd[q + 1]; T[o + 2] = bd[l + 2] + bd[o + 2] * 2 + bd[q + 2]; } }
  for (let y = 0; y < fh; y++) { const r = y * r4, u = y > 0 ? -r4 : 0, d = y < fh - 1 ? r4 : 0; for (let x = 0; x < fw; x++) { const o = r + x * 4; A[o] = (T[o + u] + T[o] * 2 + T[o + d]) * 0.11; A[o + 1] = (T[o + 1 + u] + T[o + 1] * 2 + T[o + 1 + d]) * 0.11; A[o + 2] = (T[o + 2 + u] + T[o + 2] * 2 + T[o + 2 + d]) * 0.11; A[o + 3] = 255; } }
  return A; };
G36.swFrei = function () { SB.b = SB.e = SB.g = SB.l = SB.rv = null; SW.buf = SW.be = SW.bg = SW.bl = SW.rv = null; SB.key = ''; SB.neu = 1; };   /* Puffer freigeben (kein Nebel) */
/* Muster beim Laden in einer ruhigen Pause vorbereiten, nicht im ersten Nebel-Bild mitten im Spiel */
if (G36.teile.nebel) { const vor = () => { try { if (!SWT) SWT = swBau(); } catch (e) { /* dann eben beim ersten Nebel */ } }; if (window.requestIdleCallback) requestIdleCallback(vor, { timeout: 6000 }); else setTimeout(vor, 2500); }
// Stufen für Figuren und Autos (Höhe über dem Boden): 0 = wie Boden, 1 = Fuß (alle drei Lagen), 2 = Knie (zwei), 3 = Hüfte (eine), 4 = darüber (frei)
G36.swZT = new Float32Array([1, 1, 0.4, 0.12, 0]);   /* 45-NEBEL: nur der Fuß wird umspielt, Knie und Hüfte fast frei (im Shader nahgl.js dieselben Werte) */

// =====================================================================================================================
// Glanz (Teil glanz), a) nasser Boden
// =====================================================================================================================
// Jede Laterne, jedes Leuchtschild und Fenster zieht auf nassem, hartem Boden (Asphalt, Gehsteig, Pflaster) eine senkrechte Lichtbahn nach vorn: oben am Fuß am hellsten,
// nach unten breiter und schwächer, unregelmäßig eingeschnürt und gebrochen (keine Striche im festen Abstand). Die weiche Form wird beim Lampen-Backen einmal je Welt-Punkt
// gerechnet (render.js SPG: 4 Bit Stärke, 4 Bit Farb-Nummer). Beim Zusammenführen kommt sie je nach Nässe als Licht dazu, in klaren Stufen geschnitten: der normale Weg je
// Welt-Punkt, die feine Ebene zwischen den Welt-Punkten interpoliert und erst je feinem Punkt (auf halbe Punkte gerastert) – wie beim Bodennebel. In Pfützen steht die Bahn
// ungebrochen und heller. Trocken kostet das nichts; nass ein Byte Lesen je Bildpunkt.
const BPAL = [], BPF = new Float32Array(48), BST = new Float32Array(16), BL = { p: BPF, s: BST, d: 1, c: new Float32Array(3), o: new Float32Array(3) };
const BLUT = new Int16Array(432).fill(-1);
// Farb-Nummer (0…15) für ein Leuchten (r, g, b): auf 6 Stufen je Kanal gerundet, höchstens 16 verschiedene (danach die ähnlichste). neon = 1: eigene, höhere Stärke
G36.bahnF = function (r, g, b, neon) { const m = Math.max(r, g, b, 0.01), q0 = (r / m * 5 + 0.5) | 0, q1 = (g / m * 5 + 0.5) | 0, q2 = (b / m * 5 + 0.5) | 0, k = q0 * 36 + q1 * 6 + q2 + (neon ? 216 : 0); let i = BLUT[k]; if (i >= 0) return i;
  if (BPAL.length < 16) { i = BPAL.length; BPAL.push(k); } else { let bd = 1e9; for (let n = 0; n < 16; n++) { const p = BPAL[n] % 216, d = Math.abs(((p / 36) | 0) - q0) + Math.abs((((p / 6) | 0) % 6) - q1) + Math.abs(p % 6 - q2) + ((BPAL[n] >= 216) !== !!neon ? 3 : 0); if (d < bd) { bd = d; i = n; } } }
  return BLUT[k] = i; };
// Brüche der Lichtbahn am Welt-Punkt (x, y): liegende Lücken verschiedener Länge, in 3 klaren Stufen
G36.bahnB = function (x, y) { const g = vnoise(x * 0.09 + y * 0.013, y * 0.43, 613) * 0.6 + vnoise(x * 0.31, y * 1.35, 614) * 0.4; return g < 0.36 ? 0.3 : g < 0.47 ? 0.65 : 1; };
// Himmels-/Mondglanz auf nassem Boden: lange, ruhige Flächen in 3 Stufen (fest in der Welt)
G36.nassQ = function (x, y) { const n = vnoise(x * 0.016 + y * 0.008, y * 0.05, 617); return n > 0.6 ? 1 : n > 0.44 ? 0.55 : 0.22; };
// Je Bild (nur 16 Werte): Farben nach Nässe und Lampen-Stärke; Stufen-Tabelle. null = trocken oder Schalter aus
const bstufe = v => (v < 2.5 ? 0 : v < 5.5 ? 0.2 : v < 9.5 ? 0.45 : v < 13 ? 0.75 : 1.05);
for (let i = 0; i < 16; i++) BST[i] = bstufe(i);
const glanzAn = () => { const q = window.GQ; return !!G36.teile.glanz && (q && q.glanz !== undefined ? !!q.glanz : !(q && q.lvl === 'low')); };   /* Grafik-Menü: GQ.glanz; sonst an ab Mittel */
G36.glanzAn = glanzAn;
G36.bahnLicht = function (F) { if (!glanzAn()) return null; const n = clamp((F.wet0 || 0) * 1.35, 0, 1) * (1 - clamp((F.snowL || 0) / 3, 0, 1)); if (n < 0.03) return null; const k = n * Math.max(F.lamp, F.emiK * 0.7) * 0.42;   /* Schnee liegt: kein Glanz; geräumte, nasse Straße glänzt erst, wenn der Schnee weg ist */
  for (let i = 0; i < BPAL.length; i++) { const p = BPAL[i] % 216, r = ((p / 36) | 0) / 5, g = (((p / 6) | 0) % 6) / 5, b = (p % 6) / 5, kk = BPAL[i] >= 216 ? n * F.emiK * 1.25 : k, o = BPAL[i] >= 216 ? 0.1 : 0.35; BPF[i * 3] = r * (o + (1 - o) * r) * kk; BPF[i * 3 + 1] = g * (o + (1 - o) * g) * kk; BPF[i * 3 + 2] = b * (o + (1 - o) * b) * kk; }   /* etwas satter als die Quelle; Neon kräftig */
  const a = F.amb, su = F.sun, c = BL.c, d = F.day, m = (a[0] + a[1] + a[2]) / 3 * 0.17 + (su[0] + su[1] + su[2]) / 3 * 0.01;   /* kühler Himmels-/Mondglanz: nachts tiefes Blau-Grau, am Tag fast neutral mit einem Hauch Rosé */
  c[0] = m * (0.8 + 0.24 * d) * n; c[1] = m * (0.95 + 0.04 * d) * n; c[2] = m * (1.3 - 0.3 * d) * n;
  BL.d = 1 - 0.15 * n; return BL; };
G36.kann = Object.assign(G36.kann || {}, { glanz: true });   /* das Grafik-Menü darf den Schalter zeigen: G36.teile.glanz wirkt im laufenden Spiel sofort */
// Feine Ebene: liegt bei Welt-Punkt i (oder direkt daneben) eine Bahn?
G36.bahnNah = function (S, i, W) { return (S[i] | S[i - 1] | S[i + 1] | S[i - W] | S[i + W] | S[i - W - 1] | S[i - W + 1] | S[i + W - 1] | S[i + W + 1]) !== 0; };
// Feiner Punkt bei (fx, fy) im Welt-Punkt i (0…1, Mitte des feinen Punkts): Stärke zwischen den Nachbarn interpoliert, auf halbe Punkte gerastert, dann in Stufen
// geschnitten → Stufe (0 = nichts), Farbe in BL.o
G36.bahnFein = function (S, i, W, fx, fy) { const ix = fx < 0.5 ? i - 1 : i + 1, dy = fy < 0.5 ? -W : W, a = S[i], b = S[ix], c = S[i + dy], d = S[ix + dy];
  const v = ((a & 15) * 0.75 + (b & 15) * 0.25) * 0.75 + ((c & 15) * 0.75 + (d & 15) * 0.25) * 0.25, st = bstufe(v); if (!st) return 0;
  let m = a, mv = a & 15; if ((b & 15) > mv) { m = b; mv = b & 15; } if ((c & 15) > mv) { m = c; mv = c & 15; } if ((d & 15) > mv) m = d;
  const q = (m >> 4) * 3, o = BL.o; o[0] = BPF[q] * st; o[1] = BPF[q + 1] * st; o[2] = BPF[q + 2] * st; return st; };
})();
