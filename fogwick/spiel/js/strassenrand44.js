// Fogwick – 44-WEGE: Straßenrand und Straßen-Ende (Aussehen). Lädt direkt nach grafik36.js und legt sich um G36.strasse und G36.wiese.
// Vorher: gelber Trockenstreifen überall gleich, dunkle Kästchen-Reihe am Gehsteig (Höhen-Sprung im normalen Bild), eckige Straßen-Enden, harte Pfützen.
// Jetzt: Gehsteig-Kante klar, davor unregelmäßige feine Grasbüschel, stellenweise Erde, runde Ecken am Straßen-Ende, ruhiger Asphalt. Läuft nur beim Backen, nie je Bild.
(() => {
'use strict';
const A = window.WART, K2 = A && A.K2, G6 = window.G36; if (!K2 || !G6 || !G6.strasse || !G6.wiese) return;
const { fbm, hash, mulc, mixc, lin, C } = K2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, istS = t => t === 4 || t === 5;
const RANDF = lin('#5d574b'), ERDE = lin('#6b5238'), ERDE2 = lin('#82684a');
// Wie weit wächst das Gras hier über die Kante (Einheiten)? Büschel in Gruppen, einzelne Halme an der Spitze
const NEU = !!(A.RUHE && A.RUHE.an);   /* 57-KANTE: Stil „Gezeichnet“ – gerade Kante mit einer dunklen Linie, nur ab und zu eine Grasnase, keine Einzelpunkte */
const saum = NEU ? (X, Y) => clamp((fbm(X * 0.15 + 7, Y * 0.15, 4401, 1) - 0.7) * 8, 0, 1.5) : (X, Y, k) => { const g = fbm(X * 0.23 + 7, Y * 0.23, 4401, 2), n = fbm(X * 0.9, Y * 0.9, 4402, 2), q = hash(Math.floor((X - Y) * k + 1e-4), Math.floor((X + Y) * 0.25 * k + 1e-4), 4403); return clamp((g - 0.42) * 3.4, 0, 1.3) + (n - 0.42) * 1.1 + (q > 0.8 && g > 0.4 ? 0.45 : 0); };
const erdig = (X, Y) => clamp((fbm(X * 0.17 + 31, Y * 0.17, 4404, 2) - 0.56) * 7, 0, 1);
// runde Ecke: wie weit liegt der Punkt außerhalb des Bogens (Radius r) an einer freien Feld-Ecke? (≤ 0 = drin)
const bogen = (lx, ly, e, s, w, n, r) => { const x = !e && lx > 16 - r ? lx - 16 + r : !w && lx < r ? r - lx : 0, y = !s && ly > 16 - r ? ly - 16 + r : !n && ly < r ? r - ly : 0; return x > 0 && y > 0 ? Math.hypot(x, y) - r : -9; };
window.RAND44 = { saum, erdig, bogen };

const s0 = G6.strasse, w0 = G6.wiese; let TT = null; const ohneWiese = (i, j) => { const q = TT(i, j); return q === 0 ? 1 : q; };
G6.strasse = function (G, X, Y, sx, sy, terr, ti, tj, t, GK) {
  const lx = X - ti * 16, ly = Y - tj * 16, k = GK > 2 ? GK : 1, e = terr(ti + 1, tj), w = terr(ti - 1, tj), s = terr(ti, tj + 1), n = terr(ti, tj - 1);
  let d = 9; if (e === 0) d = 16 - lx; if (w === 0 && lx < d) d = lx; if (s === 0 && 16 - ly < d) d = 16 - ly; if (n === 0 && ly < d) d = ly;
  if (d < 4) { const b = bogen(lx, ly, e, s, w, n, 4.2); if (b > -9) d = Math.min(d, -b); }   // freies Straßen-Ende: Ecken rund
  if (d < 2.6) { const z = saum(X, Y, k) * (d < 0 ? 0 : 1);
    if (d < z) { w0.call(G6, G, X, Y, sx, sy, GK, 0, 0, null); if (NEU) { G.h = 0.3; return G; } const er = erdig(X, Y); if (er > 0 && d > z - 0.7) G.c = mixc(G.c, hash(sx, sy, 4405) > 0.5 ? ERDE : ERDE2, er * 0.7); else if (d > z - 0.35) G.c = mulc(G.c, 0.88); G.h = 0.3; return G; } }
  TT = terr; s0.call(G6, G, X, Y, sx, sy, ohneWiese, ti, tj, t, GK);
  if (NEU && G.h > 0.3) { const z = d < 2.6 ? saum(X, Y) : 0; if (d >= z && d < z + (GK > 1 ? 0.5 : 1)) G.c = mulc(RANDF, 1); G.h = G.h > 1.2 ? 0.42 : 0.34; }
  else if (G.h > 0.3) { if (d < 2.6 && d < saum(X, Y, k) + 0.3) G.c = mulc(G.c, 0.8); else if (d < 0.35) G.c = mulc(G.c, 0.86); G.h = G.h > 1.2 ? 0.42 : 0.34; }   // Gehsteig flach backen: die Kante zeichnet die Farbe, nicht ein grober Schatten
  else if (G.wet > 0) { const q = G.wet; G.c = mulc(G.c, (1 - 0.2 * q) / (1 - 0.4 * q)); G.wet = q * 0.4; G.sp = Math.min(G.sp, 0.1 + q * 0.3); }   // Pfütze: nur ein feuchter Fleck mit weichem Rand
  return G; };
// Abstand zur nächsten Straße (nur bis 5 Einheiten gebraucht)
function abst(terr, X, Y) { const ti = Math.floor(X / 16), tj = Math.floor(Y / 16), lx = X - ti * 16, ly = Y - tj * 16; let d = 99;
  if (lx > 11 && istS(terr(ti + 1, tj))) d = 16 - lx; if (lx < 5 && istS(terr(ti - 1, tj)) && lx < d) d = lx; if (ly > 11 && istS(terr(ti, tj + 1)) && 16 - ly < d) d = 16 - ly; if (ly < 5 && istS(terr(ti, tj - 1)) && ly < d) d = ly; return d; }
G6.wiese = function (G, X, Y, sx, sy, GK, rq, fw, terr) {
  w0.call(G6, G, X, Y, sx, sy, GK, rq > 0.3 ? 0.3 + (rq - 0.3) * 0.18 : rq, fw, null);   // ohne den gelben Streifen, auch am Feldweg nur ein Hauch
  if (terr && NEU) { const d = abst(terr, X, Y); if (d < 2.4 && erdig(X, Y) > 0.55 && d < 0.8 + (fbm(X * 0.12, Y * 0.12, 4406, 1) - 0.3) * 3) G.c = mixc(G.c, ERDE2, 0.45); }   /* stellenweise ein ausgetretener Erdfleck in EINEM Ton */
  else if (terr) { const d = abst(terr, X, Y); if (d < 3) { const er = erdig(X, Y), a = 1 - d / 3, z = fbm(X * 0.5, Y * 0.5, 4406, 2); if (er > 0 && z < 0.35 + a * 0.35) G.c = mixc(G.c, hash(sx, sy, 4405) > 0.5 ? ERDE : ERDE2, er * a * 0.75); else if (d < 0.9) G.c = mulc(G.c, 0.93); else if (z > 0.62) G.c = mixc(G.c, C.gDry, 0.16 * a); } }
  if (G.h > 0.45) G.h = 0.45; return G; };
})();
