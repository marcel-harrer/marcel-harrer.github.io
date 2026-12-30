// Fogwick – 49-FIRMA: Trittsteine vom Straßenfeld am Grundstück bis zum Eingang (nur Bild, kein Gelände). Lädt nach art-wege32.js, auch im Bau-Thread.
// v: 0 = entlang X, 1 = entlang Y, 2 = Ecke
(() => {
'use strict';
const A = self.WART, K = A && A.K2; if (!K) return;
const { def, lin, mulc, hash } = K, ST = [lin('#a59d90'), lin('#8f887c'), lin('#b4ab9a')];
const stein = (m, x, y, rx, ry, n) => m.ell(x, y, 0.05, rx, ry, 0.55, (o, t2, p, X, Y) => { o.c = mulc(ST[n % 3], 0.86 + hash(Math.floor(X * 2), Math.floor(Y * 2), 4901 + n) * 0.22); o.sp = 0.06; });
def('zu49_tritt', 1, 1, 4, (m, v) => { if (m.rec) return;
  const L = v === 2 ? [[4, 7.6], [8, 8.4], [8.4, 4.2], [12.2, 7.8], [7.8, 12.4]] : [[2.2, 7.4], [6, 8.7], [9.9, 7.5], [13.8, 8.5]];
  L.forEach(([a, b], i) => { const ay = v === 1; stein(m, ay ? b : a, ay ? a : b, ay ? 1.35 : 1.6, ay ? 1.6 : 1.35, i); }); });
})();
