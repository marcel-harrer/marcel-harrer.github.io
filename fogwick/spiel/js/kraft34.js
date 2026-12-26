// Fogwick – Großbauten-Kräfte, Etappe K3 (Texte und Bauplan: /texte/kraft34.md). Marker 34-KRAFT.
// A. Kaufhaus „Harmon’s“: je Ausbau-Stufe eine Etage mit einer von zwei Abteilungen. Eine Abteilung steht bei Wünschen und beim Dinge-Kauf für die passende Laden-Art ein, immer hinter dem echten Laden
//    (sim.js wishNearest / wishBoard / wishSweep, einkauf.js ladenFuer + kaufen). Umstellen ist gratis und dauert drei Tage, bis dahin bleibt die alte Abteilung offen. Keine Geld-Wirkung.
// B. Spielzeugfabrik: Spielzeug des Jahres. 1. Nov. Wunschzettel der Kinder ins Rathaus (drei Entwürfe), 4. Nov. wählt sonst die Fabrik, 1.–3. Dez. Pakete unter der Tanne (fest-art.js Bit 4),
//    4. Dez. einmal gute Laune in den Familien, bis zu vier Kinder tragen das Stück drei Tage, Album-Seite, bei eigener Wahl ein Dank-Brief. Der Katalog mit zwölf Stücken steht auf der Karte.
// Speicher: S.kraft34 = { v, d, kh: Bau-ID, abt: [4 Abteilungen], um: [je Etage null | { zu, tag }], wn: { d, n }, sz: { y, trio, wahl, wer: 'sp' | 'fab', pid, kn, aus, ok, fert, off: [Angebots-Jahre], kat: [[Jahr, id, wer]], trag: { id, bis, ids } } } – alte Stände bekommen es still.
// Der Kopf der Datei (Bilder) läuft auch im Figuren-Thread (hdworker.js), damit die Nahansicht die Trage-Bilder kennt.
(() => {
'use strict';
// ====================== Die zwölf Spielzeuge, 48 × 48 Pixel ======================
// Rein gerechnet (kein Canvas), damit auch der Figuren-Thread die Trage-Bilder der Nahansicht daraus malen kann.
const KAT34 = ['truck', 'fogbert', 'bus', 'stilts', 'lou', 'planet', 'bot', 'five', 'boo', 'glider', 'yeti', 'blitz'];   // je Jahr drei: Holz, Strick, Druck
const MAL = (() => { const N = 48, rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)), hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''), TC = {};
  const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * k)); };
  const ton = (c, k) => { k = Math.max(-4, Math.min(3, k)); if (!k) return c; const q = c + k; return TC[q] || (TC[q] = k < 0 ? mix(c, '#24123a', 1 - Math.pow(0.8, -k)) : mix(c, '#fff4d0', 1 - Math.pow(0.72, k))); };
  const hs = (x, y, s) => { let h = Math.imul(x * 374761 + y * 668265 + (s | 0) * 1274126, 1103515245); h ^= h >>> 13; return ((h >>> 0) % 1000) / 1000; };
  let P;   // aktuelle Ebene
  const neu = () => new Array(N * N).fill(null), pt = (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (c && x >= 0 && y >= 0 && x < N && y < N) P[y * N + x] = c; };
  const farbe = (c, t, tex, x, y) => { const q = tex ? tex(x, y) : 0; return typeof q === 'string' ? (q[0] === '=' ? q.slice(1) : ton(q, t)) : q === null ? null : ton(c, t + q); };
  const ell = (cx, cy, rx, ry, c, tex) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, q = u * u + v * v; if (q > 1) continue; const z = Math.sqrt(1 - q), l = -u * 0.5 - v * 0.62 + z * 0.6; pt(x, y, farbe(c, l > 0.9 ? 2 : l > 0.66 ? 1 : l > 0.18 ? 0 : l > -0.18 ? -1 : -2, tex, x, y)); } };
  const poly = (L, c, tex, t) => { let y0 = 1e9, y1 = -1e9; for (const p of L) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } for (let y = Math.floor(y0); y < y1; y++) { const Y = y + 0.5, X = []; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; if ((a[1] <= Y) !== (b[1] <= Y)) X.push(a[0] + (Y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } X.sort((a, b) => a - b); for (let k = 0; k + 1 < X.length; k += 2) for (let x = Math.ceil(X[k] - 0.5); x + 0.5 < X[k + 1]; x++) pt(x, y, farbe(c, t || 0, tex, x, y)); } };
  const re = (x, y, w, h, c, tex, t) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], c, tex, t);
  const li = (x0, y0, x1, y1, c, w) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 1.5) || 1; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, C = typeof c === 'function' ? c(i / n) : c; for (let a = 0; a < (w || 1); a++) for (let b = 0; b < (w || 1); b++) pt(x + a, y + b, C); } };
  const bogen = (L, c, w) => { for (let i = 0; i + 1 < L.length; i++) li(L[i][0], L[i][1], L[i + 1][0], L[i + 1][1], c, w); };
  // Ebene: für sich malen, dunkle Kontur in der eigenen Farbe, dann auf das Bild legen
  const eb = (Z, fn, rand) => { const alt = P; P = neu(); fn(); const Q = P; P = alt; if (rand !== 0) { const R = Q.slice(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (Q[y * N + x]) continue; let c = null; for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < N && Y < N && Q[Y * N + X]) { c = Q[Y * N + X]; break; } } if (c) R[y * N + x] = mix(c, '#1c0f28', rand || 0.72); } for (let i = 0; i < R.length; i++) if (R[i]) Z[i] = R[i]; } else for (let i = 0; i < Q.length; i++) if (Q[i]) Z[i] = Q[i]; };
  const holz = s => (x, y) => { const v = hs(Math.floor(x / 7), y, s); return v > 0.78 ? -1 : v < 0.12 ? 1 : 0; }, strick = (x, y) => ((x + (y & 1 ? 1 : 0)) % 3 === 0 ? -1 : 0), HO = '#d8a468', HOD = '#b07a44';
  const strickR = (a, b, h, y0) => (x, y) => { const c = Math.floor((y - y0) / h) & 1 ? b : a; return (x + (y & 1)) % 3 === 0 ? ton(c, -1) : c; };
  const FNT = { A: '010,101,111,101,101', B: '110,101,110,101,110', C: '011,100,100,100,011', F: '111,100,110,100,100', G: '011,100,101,101,011', I: '1,1,1,1,1', K: '101,101,110,101,101', L: '100,100,100,100,111', O: '010,101,101,101,010', S: '011,100,010,001,110', T: '111,010,010,010,010', U: '101,101,101,101,111', W: '10101,10101,10101,10101,01010', '!': '1,1,1,0,1', ' ': '00,00,00,00,00' };
  const wort = (s, x, y, c) => { for (const ch of s) { const g = FNT[ch].split(','); g.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '1') pt(x + i, y + j, c); }); x += g[0].length + 1; } };
  const auge = (x, y) => { re(x, y, 3, 3, '#1c1420'); pt(x, y, '#ffffff'); };
  const M = {
    truck(Z) { const rad = (cx, cy, r) => eb(Z, () => { ell(cx, cy, r, r, HO, (x, y) => { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); return d > r - 1.6 ? -1 : Math.abs(d - r * 0.55) < 0.6 ? -1 : holz(4)(x, y); }); ell(cx, cy, 1.6, 1.6, '#c8382e'); });
      rad(16, 36, 5); rad(38, 36, 5);   // hintere Räder
      eb(Z, () => { re(5, 30, 36, 4, HOD, holz(1)); });
      eb(Z, () => { re(9, 7, 6, 6, '#3f8ac0'); re(10, 8, 4, 1, '#3f8ac0', null, 2); poly([[15, 13], [19, 5], [24, 13]], '#4f9a4a'); re(4, 9, 5, 5, '#d8483c'); re(22, 9, 4, 4, '#8a5ab0'); });   // Bauklötze
      eb(Z, () => { poly([[2, 13], [28, 13], [27, 30], [8, 30]], '#f0bc30', (x, y) => y < 15 ? 1 : (x === 12 || x === 18 || x === 24) && y > 16 ? -1 : y > 27 ? -1 : x > 25 ? -1 : 0); for (let x = 12; x < 25; x += 6) re(x + 1, 17, 1, 9, '#f0bc30', null, 1); });
      eb(Z, () => { poly([[29, 12], [39, 12], [42, 21], [44, 22], [44, 31], [29, 31]], '#d03a30', (x, y) => y < 14 ? 1 : x < 31 ? -1 : y > 28 ? -1 : 0); });
      eb(Z, () => { poly([[33, 15], [38, 15], [40, 21], [33, 21]], '#9ad4e8', (x, y) => (x + y) % 9 < 2 ? 2 : 0); }, 0.55); eb(Z, () => { ell(42.5, 25.5, 1.8, 1.8, '#ffe070'); }, 0.55); re2(Z, 33, 25, 5, 1, '#f4d060');
      rad(12, 38, 6.4); rad(35, 38, 6.4);
      eb(Z, () => { bogen([[45, 29], [46, 33], [44, 38], [45, 42]], '#f4ead0'); }, 0.6); eb(Z, () => ell(44.5, 43.5, 2.6, 2.6, '#3f8ac0'));
      function re2(z, x, y, w, h, c) { const a = P; P = z; re(x, y, w, h, c); P = a; } },
    fogbert(Z) { const G = '#c4ccd8', bein = (x, y, h) => { eb(Z, () => re(x, y, 5, h, '#ffffff', strickR('#2fa8a4', '#f6f2e6', 2, y))); eb(Z, () => ell(x + 2.5, y + h + 1.5, 3.4, 2.8, '#2fa8a4', (a, b) => hs(a, b, 3) > 0.62 ? 1 : hs(a, b, 4) > 0.7 ? -1 : 0)); };
      bein(9, 30, 10); bein(33, 30, 10); bein(17, 32, 11); bein(26, 32, 11);
      eb(Z, () => { const T = (x, y) => (x + (y >> 1) * 2) % 4 === 0 ? -1 : 0; for (const [x, y, a, b] of [[12, 24, 10, 9], [36, 24, 10, 9], [24, 26, 17, 10], [18, 15, 9.5, 9], [30, 14, 10.5, 10]]) ell(x, y, a, b, G, T);
        /* gemeinsames Licht: unten Schatten, oben hell */ for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (P[y * N + x]) { const v = (y - 5) / 30 + (x - 24) / 90, t = v > 0.86 ? -2 : v > 0.68 ? -1 : v < 0.12 ? 2 : v < 0.26 ? 1 : 0; P[y * N + x] = ton(G, Math.max(-3, Math.min(2, t + T(x, y)))); }
        for (const [x, y] of [[11, 19], [25, 8], [37, 20]]) { pt(x, y, ton(G, 3)); pt(x + 1, y - 1, ton(G, 3)); pt(x + 2, y - 1, ton(G, 3)); } });
      eb(Z, () => { ell(17.5, 21.5, 2.6, 2.6, '#2a2030'); ell(30.5, 21.5, 2.6, 2.6, '#2a2030'); }, 0.5); eb(Z, () => { pt(16, 20, '#ffffff'); pt(29, 20, '#ffffff'); pt(18, 22, '#8a7a9a'); pt(31, 22, '#8a7a9a'); bogen([[20, 26], [22, 28], [25, 28], [27, 26]], '#4a3a52'); re(12, 25, 3, 2, '#f0a8b0'); re(33, 25, 3, 2, '#f0a8b0'); }, 0); },
    bus(Z) { eb(Z, () => { poly([[2, 30], [43, 30], [43, 35], [2, 35]], '#22386a', (x, y) => y === 30 ? 1 : 0); }); eb(Z, () => re(2, 3, 41, 27, '#36538a', (x, y) => y < 11 ? '=' + '#22386a' : y < 15 ? '=' + '#4a6496' : y < 20 ? '=' + '#6c84ac' : y < 25 ? '=' + '#93a6c0' : '=' + '#5a6472'));
      eb(Z, () => { for (const [x, h] of [[5, 12], [10, 9], [15, 13], [36, 11], [40, 14]]) for (let k = 0; k < h; k++) { const w = 0.6 + (k % 4) * 0.75 + k * 0.16; re(x - w + 0.5, 25 - h + k, w * 2, 1, k % 4 === 3 ? '#1c3c38' : '#28524a'); } }, 0);
      eb(Z, () => { poly([[17, 21], [4, 18], [4, 27], [17, 24]], '#fff2b0', (x, y) => (x + y) & 1 ? null : 0); }, 0);
      eb(Z, () => { re(18, 14, 19, 10, '#f2b828', (x, y) => y < 16 ? 1 : y === 21 ? '=' + '#2a2030' : y > 22 ? -1 : 0); re(18, 13, 18, 1, '#f2b828', null, 2); }); eb(Z, () => { re(19, 16, 3, 4, '#bfe4f0'); for (let i = 0; i < 4; i++) re(24 + i * 3, 16, 2, 3, i === 1 ? '#ffe9a0' : '#7ab0cc'); pt(18, 22, '#fff8d0'); pt(18, 21, '#fff8d0'); }, 0); eb(Z, () => { ell(22, 25, 2.4, 2.4, '#2a2430'); ell(32.5, 25, 2.4, 2.4, '#2a2430'); }, 0.5); eb(Z, () => { pt(21, 24, '#c8ccd4'); pt(32, 24, '#c8ccd4'); wort('LAST BUS', 7, 5, '#ffe070'); for (let x = 3; x < 42; x++) { if (x % 5 < 3) pt(x, 28, '#c8ccd0'); if (hs(x, 1, 9) > 0.45) pt(x, 27, '#a8b4c4'); } }, 0);
      eb(Z, () => { poly([[31, 37], [37, 34], [44, 37], [38, 40]], '#fbf6e6', null, 1); poly([[31, 37], [38, 40], [38, 47], [31, 44]], '#fbf6e6'); poly([[38, 40], [44, 37], [44, 44], [38, 47]], '#fbf6e6', null, -1); }); eb(Z, () => { for (const [x, y] of [[37, 36], [33, 39], [35, 43], [40, 41], [42, 41], [41, 43]]) pt(x, y, '#c8302c'); }, 0);
      [['#d8382e', 4], ['#2f6fc0', 11], ['#f0bc28', 18], ['#3f9a48', 25]].forEach(([c, x], i) => { const y = i & 1 ? 1 : 0; eb(Z, () => { poly([[x + 1, 46 - y], [x + 2.4, 39 - y], [x + 3.6, 39 - y], [x + 5, 46 - y]], c, (X, Y) => X < x + 2 ? 1 : X > x + 3 ? -1 : 0); ell(x + 3, 37.5 - y, 2.4, 2.4, c); }); }); },
    stilts(Z) { const klotz = (x, y) => { eb(Z, () => bogen([[x + 2, y + 1], [x + 1, y - 16], [x + 3, y - 24], [x + 7, y - 27], [x + 12, y - 25], [x + 15, y - 17], [x + 15, y - 1]], t => (Math.floor(t * 7) & 1 ? '#fffdf2' : '#d8ccb0'), 2)); eb(Z, () => { li(x + 4, y - 26, x + 11, y - 26, '#e0509a', 3); li(x + 4, y - 26, x + 11, y - 26, '#ff8ac0', 1); });
        eb(Z, () => { poly([[x - 1, y], [x + 8, y - 4], [x + 18, y], [x + 9, y + 4]], HO, holz(2), 1); poly([[x - 1, y], [x + 9, y + 4], [x + 9, y + 15], [x, y + 11]], HO, (X, Y) => { const k = Y - (y + (X - x) * 0.42); return k > 3.4 && k < 6 ? '=' + '#ff4f9a' : k >= 6 && k < 8.4 ? '=' + '#ffe030' : holz(3)(X, Y); }); poly([[x + 9, y + 4], [x + 18, y], [x + 17, y + 11], [x + 9, y + 15]], HO, (X, Y) => { const k = Y - (y + 4 - (X - x - 9) * 0.45); return k > 3.4 && k < 6 ? '=' + '#c83078' : k >= 6 && k < 8.4 ? '=' + '#d8b018' : holz(5)(X, Y) - 1; }); });
        eb(Z, () => { ell(x + 4, y + 4, 1.1, 1.1, '#6a4424'); ell(x + 14, y + 3.6, 1.1, 1.1, '#6a4424'); }, 0); }; klotz(25, 28); klotz(5, 32); },
    lou(Z) { const F = '#d8b48c', B = '#f6e4c8', bein = x => { eb(Z, () => re(x, 33, 5, 5, F, strick)); eb(Z, () => re(x - 1, 36, 7, 7, '#ffffff', strickR('#28b0a8', '#ff6aa8', 2, 36))); eb(Z, () => { poly([[x - 1, 43], [x + 5, 43], [x + 7, 45], [x + 7, 47], [x - 1, 47]], '#fbf8f0', (a, b) => b === 46 ? -2 : 0); pt(x + 2, 44, '#ff6aa8'); pt(x + 4, 44, '#ff6aa8'); }); };
      const ohr = (s, kn) => eb(Z, () => { const X = v => 24 + s * v; for (let k = 0; k <= 22; k++) { const q = k / 22, x = 5 + Math.sin(q * 2.2) * 10.5, y = 7 - Math.sin(q * 3) * 4 + q * q * 21, r = 2.4 + Math.sin(q * 3) * 1.3; ell(X(x), y, r, r, F, strick); if (q > 0.25 && q < 0.93) ell(X(x) + s * 0.4, y + 0.4, r * 0.45, r * 0.6, '#f0a0a8'); } });
      ohr(-1); ohr(1); bein(17); bein(26);
      eb(Z, () => ell(24, 28, 8, 8.6, F, strick)); eb(Z, () => ell(24, 29, 4.6, 5.6, B, strick), 0);
      for (const s of [-1, 1]) eb(Z, () => { for (let k = 0; k <= 8; k++) ell(24 + s * (7 + k * 0.55), 24 + k * 1.05, 2.3, 2.3, F, strick); });
      eb(Z, () => ell(24, 14, 10, 9, F, strick)); eb(Z, () => ell(24, 17.4, 5.6, 4.2, B), 0);
      eb(Z, () => { for (let x = 14; x < 34; x++) for (let k = 0; k < 4; k++) { const u = (x + 0.5 - 24) / 10, y = 6 + Math.round(u * u * 3) + k; if (Math.abs(u) < 0.9) pt(x, y, ton('#ff4f9a', k === 0 ? 1 : k === 3 ? -1 : (x % 3 === 0 ? -1 : 0))); } }, 0.5);
      eb(Z, () => { auge(18, 12); auge(27, 12); re(23, 15, 3, 2, '#d85a70'); pt(24, 17, '#8a5a40'); bogen([[21, 17], [22, 18], [23, 18]], '#8a5a40'); bogen([[25, 18], [26, 18], [27, 17]], '#8a5a40'); re(15, 16, 2, 2, '#f4a8a8'); re(31, 16, 2, 2, '#f4a8a8'); }, 0); },
    planet(Z) { const D = '#2a3a78';
      eb(Z, () => { for (const [x, y, a, h] of [[13, 10, -8, 8], [20, 8, -3, 8], [27, 8, 3, 8], [35, 10, 8, 8]]) for (let k = 0; k < h; k++) { pt(x + a * k / h, y - k, k > 5 ? '#fff0c0' : '#ffd868'); if (k < 4) pt(x + 1 + a * k / h, y - k, '#ffe9a0'); } for (const [x, y] of [[9, 7], [24, 2], [38, 5], [16, 2], [32, 2]]) { pt(x, y, '#f0b840'); } }, 0);
      eb(Z, () => poly([[6, 15], [23, 8], [42, 14], [25, 22]], D, null, 1)); eb(Z, () => { poly([[6, 15], [25, 22], [25, 40], [7, 32]], D); poly([[25, 22], [42, 14], [41, 31], [25, 40]], D, null, -1); });
      eb(Z, () => { const st = (x, y, g) => { pt(x, y, '#fffbe0'); if (g) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) pt(x + a, y + b, '#ffc850'); }; for (const [x, y, g] of [[16, 13, 1], [24, 11, 0], [23, 17, 1], [32, 14, 1], [30, 18, 0], [12, 21, 1], [18, 25, 0], [21, 31, 1], [11, 28, 0], [15, 32, 0], [9, 18, 0], [30, 25, 1], [36, 21, 0], [35, 28, 1], [28, 34, 0], [39, 18, 0], [38, 26, 0]]) st(x, y, g); li(23, 25, 25, 26, '#ffc850'); }, 0);
      eb(Z, () => { poly([[2, 36], [20, 38], [18, 47], [0, 45]], '#f4ead0', (x, y) => y > 44 ? -1 : 0); }); eb(Z, () => { bogen([[4, 39], [8, 41], [11, 39], [15, 41], [14, 44], [9, 44], [8, 41]], '#8a9ac8'); for (const [x, y] of [[4, 39], [8, 41], [11, 39], [15, 41], [14, 44], [9, 44]]) pt(x, y, '#d84a3a'); }, 0);
      eb(Z, () => { poly([[25, 40], [38, 34], [40, 38], [27, 44]], '#d8483c', (x, y) => y - (40 - (x - 25) * 0.46) < 1.4 ? 1 : y - (40 - (x - 25) * 0.46) > 3 ? -1 : 0); poly([[37, 33], [42, 30], [45, 37], [40, 39]], '#b8c0cc', (x, y) => x + y > 78 ? -1 : 1); }); eb(Z, () => { li(43, 31, 45, 36, '#fff4b0', 2); re(31, 38, 2, 2, '#f4d060'); }, 0); },
    bot(Z) { const A = '#28a8a0', O = '#ee8630', per = (x, y, i) => eb(Z, () => ell(x, y, 2.5, 2.5, i & 1 ? O : A));
      for (const s of [-1, 1]) { [[11.5, 21], [14, 24.5], [15, 28.8]].forEach(([a, y], i) => per(24 + s * a, y, i)); eb(Z, () => re(24 + s * 15.5 - 3, 31, 6, 5, HO, holz(6))); [[5.5, 36], [5.5, 40]].forEach(([a, y], i) => per(24 + s * a, y, i + 1)); eb(Z, () => re(24 + s * 6 - 4, 42, 8, 5, HO, (x, y) => y === 42 ? 1 : holz(7)(x, y))); }
      eb(Z, () => re(23, 3, 2, 5, HOD)); eb(Z, () => ell(24, 3, 2.7, 2.7, '#d8342c'));
      eb(Z, () => { re(14, 19, 20, 15, O, (x, y) => y === 19 || x === 14 ? 1 : y > 31 || x > 31 ? -1 : 0); }); eb(Z, () => { re(12, 7, 24, 12, A, (x, y) => y === 7 || x === 12 ? 1 : y > 16 || x > 33 ? -1 : 0); });
      eb(Z, () => { ell(18.5, 12, 3, 3, '#fff8e0'); ell(29.5, 12, 3, 3, '#fff8e0'); }, 0.6); eb(Z, () => { re(18, 11, 2, 2, '#2a2030'); re(29, 11, 2, 2, '#2a2030'); for (let x = 19; x < 29; x++) pt(x, x & 1 ? 16 : 17, '#fff0b0'); }, 0);
      eb(Z, () => ell(20.5, 26, 4.2, 4.2, '#fff4d8'), 0.6); eb(Z, () => { li(20, 26, 22, 23, '#d8342c'); for (const [x, y] of [[17, 26], [18, 23], [20, 22], [23, 25]]) pt(x, y, '#5a4a50'); pt(20, 26, '#2a2030'); re(27, 22, 3, 3, '#d8342c'); re(27, 26, 3, 3, '#ffe060'); re(27, 30, 3, 2, '#3f9a48'); pt(27, 22, '#ff9a80'); pt(27, 26, '#fff8d0'); }, 0); },
    five(Z) { const pup = (cx, y0, c, tex) => eb(Z, () => { ell(cx, y0 + 5, 4.6, 5, c, tex || strick); re(cx - 4.6, y0 + 5, 9.2, 40 - y0, c, (x, y) => { const e = x + 0.5 - cx, t = e < -3 ? 1 : e > 2.6 ? -1 : 0, q = y > 42 ? -1 : 0, s = tex ? tex(x, y) : strick(x, y); return typeof s === 'string' ? ton(s, t) : s + t + q; }); }), H = '#f0c49c';
      const ges = (cx, y, haut) => { eb(Z, () => ell(cx, y, 3.9, 3.7, haut || H), 0); eb(Z, () => { pt(cx - 2, y - 0.6, '#2a1c20'); pt(cx + 1, y - 0.6, '#2a1c20'); pt(cx - 1, y + 1.4, '#a04838'); pt(cx, y + 1.4, '#a04838'); pt(cx - 3, y + 0.8, '#ec9a88'); pt(cx + 2, y + 0.8, '#ec9a88'); }, 0); };
      pup(5.5, 15, '#8a3a78'); ges(5.5, 22); eb(Z, () => { ell(5.5, 17, 4.4, 2.8, '#9a4a28'); ell(5.5, 13.8, 2.4, 2.2, '#9a4a28'); }, 0.55); eb(Z, () => { bogen([[2, 28], [3, 31], [5, 33], [7, 31], [8, 28]], '#f4c840', 1); ell(5.5, 34.5, 2, 2, '#ffdc60'); }, 0.45);
      pup(15, 12, '#f2ece0'); ges(15, 21); eb(Z, () => { ell(12.6, 12, 3, 3, '#fffdf6'); ell(17.4, 12, 3, 3, '#fffdf6'); ell(15, 10.4, 3.2, 3, '#fffdf6'); re(11, 13, 8, 4, '#fffdf6', (x, y) => x > 16 ? -1 : 0); }); eb(Z, () => { li(13, 24, 17, 24, '#7a4a2a'); re(12, 30, 6, 9, '#d8c8a8', strick); re(13, 33, 4, 2, '#c07a34'); }, 0);
      pup(24.5, 13, '#2f5a9a'); ges(24.5, 22); eb(Z, () => { ell(24.5, 14, 5, 3.6, '#24406e'); re(19.5, 15, 10, 3, '#24406e', null, 1); }); eb(Z, () => { re(21, 18, 8, 1, '#141a2a'); re(24, 14, 2, 2, '#ffd84a'); for (let y = 29; y < 42; y += 4) pt(24, y, '#ffd84a'); }, 0);
      pup(34, 15, '#e89040', (x, y) => (y % 5 === 0 && Math.abs(x - 34) > 1) ? '#a85a20' : strick(x, y)); eb(Z, () => { poly([[29, 19], [30, 11], [34, 16]], '#e89040'); poly([[34, 16], [38, 11], [39, 19]], '#e89040', null, -1); }); eb(Z, () => { ell(34, 21, 4.4, 4.2, '#f0a050'); ell(34, 23, 2.8, 2, '#fbe8cc'); re(31, 20, 2, 2, '#3a7a3a'); re(35, 20, 2, 2, '#3a7a3a'); pt(31, 21, '#1a1420'); pt(36, 21, '#1a1420'); re(33, 22, 2, 1, '#c85060'); pt(33, 17, '#a85a20'); pt(34, 18, '#a85a20'); pt(35, 17, '#a85a20'); ell(34, 35, 2.8, 5, '#fbe0b8', strick); }, 0);
      pup(43, 18, '#eef2fa'); eb(Z, () => { re(40, 23, 2, 3, '#2a2440'); re(44, 23, 2, 3, '#2a2440'); ell(43, 29, 1.4, 1.7, '#4a3a5a'); pt(39, 27, '#f4b8c8'); pt(46, 27, '#f4b8c8'); }, 0); },
    boo(Z) { eb(Z, () => { poly([[3, 5], [23, 2], [23, 31], [4, 33]], '#6a3a9a', (x, y) => x < 5 ? 1 : 0); poly([[23, 2], [28, 5], [28, 32], [23, 31]], '#6a3a9a', null, -2); }); eb(Z, () => { ell(13, 17, 5.4, 5.4, '#f6f4fc'); poly([[7.6, 17], [18.4, 17], [18.4, 24], [16, 22], [13, 25], [10, 22], [7.6, 24]], '#f6f4fc'); }, 0.5); eb(Z, () => { re(10, 15, 2, 3, '#2a1c40'); re(14, 15, 2, 3, '#2a1c40'); re(12, 19, 2, 2, '#7a4a8a'); wort('BOO!', 7, 5, '#ffd84a'); pt(6, 30, '#ffd84a'); pt(20, 14, '#ffd84a'); pt(19, 30, '#ffd84a'); }, 0);
      const kt = (cx, cy, w, art) => eb(Z, () => { const c = Math.cos(w), s = Math.sin(w); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = Math.floor(dx * c + dy * s + 7.5), v = Math.floor(-dx * s + dy * c + 10.5); if (u < 0 || v < 0 || u > 14 || v > 20) continue; pt(x, y, u === 0 || v === 0 || u === 14 || v === 20 ? '#fffaf0' : art(u, v)); } });
      const eule = (u, v) => { const a = u - 7, b = v - 10; if ((Math.abs(a) === 3 || Math.abs(a) === 4) && v === 4) return '#8a5a30'; if (Math.hypot(a / 5, b / 6.5) > 1) return '#3a7a78'; if (Math.hypot(Math.abs(a) - 2.4, v - 8) < 1.1) return '#2a1c20'; if (Math.hypot(Math.abs(a) - 2.4, v - 8) < 2.3) return '#ffe070'; if (!a && (v === 10 || v === 11)) return '#ee8a28'; if (v > 11 && Math.abs(a) < 3) return (u + v) & 1 ? '#f0d8b0' : '#c89058'; return '#a06a38'; };
      const kuerb = (u, v) => { const a = u - 7, b = v - 11; if (Math.abs(a) < 1 && v < 7 && v > 3) return '#4a7a30'; if (Math.hypot(a / 6, b / 4.8) > 1) return '#f4d890'; if (Math.abs(Math.abs(a) - 2.5) < 1 && v >= 9 && v <= 10) return '#4a2010'; if (v === 13 && Math.abs(a) < 4) return u & 1 ? '#4a2010' : '#ffd84a'; if (v === 12 && Math.abs(a) === 4) return '#4a2010'; return Math.abs(a) === 3 || !a ? '#d86a18' : '#f08a28'; };
      const geist = (u, v) => { const a = u - 6, b = v - 8; if (u > 10 && v > 9 && v < 15) return u === 12 && v > 10 && v < 14 ? '#fff4b0' : '#f0a830'; if (u === 12 && v === 9) return '#4a3a30'; if (Math.abs(a) <= 4 && v > 8 && v < 16 + ((u & 2) ? 1 : 0) || Math.hypot(a / 4.6, b / 5) <= 1) { if ((a === -2 || a === 1) && (v === 7 || v === 8)) return '#2a1c40'; if (v === 11 && a > -2 && a < 1) return '#7a4a8a'; return a > 2 ? '#d4d0ec' : '#fcfbff'; } if (v === 10 && u === 10) return '#fcfbff'; return hs(u, v, 5) > 0.94 ? '#ffe89a' : '#8458b8'; };
      kt(15.5, 36, -0.4, eule); kt(39.5, 35.4, 0.4, kuerb); kt(28, 33.5, 0, geist); },
    glider(Z) { const B = '#ecd0a0', D = '#c89a60', bl = (x0, y0, k) => { poly([[x0, y0], [x0 + 5 * k, y0 - 3], [x0 + 4 * k, y0 + 1.5], [x0 + 9 * k, y0 - 1.5], [x0 + 3 * k, y0 + 6], [x0 + 4 * k, y0 + 2.5]], '#ff4f9a'); };
      eb(Z, () => poly([[7, 10], [13, 9], [17, 14], [12, 17]], D));   // Leitwerk hinten
      eb(Z, () => { poly([[26, 20], [36, 2], [43, 2], [36, 24]], B, holz(8)); }); eb(Z, () => { bogen([[38, 4], [34, 9], [39, 10], [33, 18]], '#ff4f9a', 2); bogen([[40, 5], [37, 9]], '#ffe030'); bogen([[41, 11], [36, 18]], '#ffe030'); }, 0);
      eb(Z, () => { poly([[5, 13], [8, 10], [38, 25], [40, 29], [35, 30]], HO, (x, y) => (y - 11 - (x - 6) * 0.48) < 1.4 ? 1 : (y - 11 - (x - 6) * 0.48) > 3 ? -1 : 0); });
      eb(Z, () => { poly([[5, 11], [3, 3], [8, 3], [12, 13]], B, holz(9)); }); eb(Z, () => { li(5, 5, 9, 11, '#ff4f9a', 2); }, 0);
      eb(Z, () => { poly([[20, 22], [31, 27], [15, 43], [6, 40]], B, (x, y) => holz(8)(x, y) + (y > 40 ? -1 : 0)); }); eb(Z, () => { bogen([[22, 25], [16, 31], [20, 33], [10, 39]], '#ff4f9a', 2); bogen([[25, 26], [20, 31]], '#ffe030'); bogen([[21, 35], [14, 40]], '#ffe030'); }, 0);
      eb(Z, () => ell(39.5, 28, 3.6, 3.4, '#d8342c'));
      eb(Z, () => { li(35, 46, 35, 40, HOD, 3); li(35, 40, 31, 35, HOD, 2); li(36, 40, 41, 35, HOD, 2); }); eb(Z, () => { bogen([[31, 35], [34, 38], [38, 38], [42, 35]], '#8a2a5a', 1); re(35, 38, 3, 2, '#5a3a24'); }, 0.4); },
    yeti(Z) { const W = '#f2f4fa', B = '#8ac8ec', zott = (cx, cy, rx, ry, s) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, a = Math.atan2(v, u), z = 1 + 0.09 * Math.sin(a * 13 + s) + 0.05 * Math.sin(a * 23 + s * 2), q = Math.hypot(u, v); if (q > z) continue; const l = -u * 0.45 - v * 0.6, st = (x + (y >> 2) * 3 + (s | 0)) % 5 === 0 && (y & 3) ? -1 : (x + (y >> 2) * 3) % 5 === 1 && !(y & 3) ? 1 : 0; pt(x, y, ton(W, (l > 0.35 ? 1 : l > -0.25 ? 0 : l > -0.55 ? -1 : -2) + st)); } };
      for (const s of [-1, 1]) { eb(Z, () => zott(24 + s * 7, 42, 6, 5, s)); eb(Z, () => { ell(24 + s * 7.5, 45, 5, 2.6, B, strick); }); }
      for (const s of [-1, 1]) { eb(Z, () => { zott(24 + s * 15.5, 25, 5, 8, 2 + s); }); }
      eb(Z, () => zott(24, 26, 14.5, 17, 1)); eb(Z, () => zott(24, 14, 12.5, 12, 4)); eb(Z, () => { poly([[20, 4], [22, 0], [24, 3], [27, 0], [28, 5]], W); }, 0);
      eb(Z, () => { ell(24, 15, 8.6, 7.6, B, strick); }, 0.45); eb(Z, () => { auge(18, 12); auge(27, 12); bogen([[17, 10], [20, 9]], '#4a88b8'); bogen([[27, 9], [30, 10]], '#4a88b8'); re(23, 15, 3, 2, '#3f78a8'); bogen([[19, 18], [21, 20], [27, 20], [29, 18]], '#2f5a84'); re(21, 20, 2, 2, '#ffffff'); re(26, 20, 2, 2, '#ffffff'); re(16, 16, 2, 2, '#f0a8c0'); re(30, 16, 2, 2, '#f0a8c0'); }, 0);
      eb(Z, () => { ell(20.6, 29, 1.6, 2, '#d8342c', strick); re(23, 25, 7, 8, '#d8342c', strick); ell(26.5, 25.5, 3.5, 3, '#d8342c', strick); }); eb(Z, () => { poly([[15, 31], [33, 31], [32, 39], [28, 42], [20, 42], [16, 39]], '#c8d4ea', strick); re(15, 31, 18, 2, '#5a8ac8', (x) => x & 1 ? 1 : 0); }, 0.55);
      for (const s of [-1, 1]) eb(Z, () => ell(24 + s * 17.5, 34, 5, 5, B, (x, y) => (y === 35 || y === 32) && s * (x - 24) > 14 && s * (x - 24) < 18 ? -1 : strick(x, y))); },
    blitz(Z) { eb(Z, () => { poly([[7, 41], [36, 41], [36, 45], [7, 45]], HOD, holz(1), -1); }); eb(Z, () => poly([[11, 1], [34, 1], [40, 42], [4, 42]], HO, (x, y) => holz(2)(x, y) + (y < 3 ? 1 : 0))); eb(Z, () => poly([[14, 4], [31, 4], [36, 39], [9, 39]], '#4a2a8a', (x, y) => y < 12 ? '#2a3a9a' : y < 22 ? '#4a2a8a' : y < 31 ? '#8a2a80' : '#c83a78'), 0.6);
      eb(Z, () => { poly([[24, 14], [17, 23], [22, 23], [19, 31], [29, 20], [24, 20], [28, 14]], '#ffe030'); for (const [x, y, c] of [[13, 24, '#4fe0e0'], [31, 27, '#4fe0e0'], [17, 8, '#ffe89a'], [30, 9, '#ff8ac0'], [13, 33, '#ffe89a'], [32, 34, '#ffe89a']]) { pt(x, y, '#ffffff'); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) pt(x + a, y + b, c); } }, 0);
      const nag = (x, y, c) => { eb(Z, () => ell(x, y, 3.2, 3, c), 0.6); eb(Z, () => { ell(x, y, 1.7, 1.6, '#e8ecf4'); pt(x - 0.6, y - 0.6, '#ffffff'); }, 0); }; nag(18, 14, '#ff5a4a'); nag(27, 9, '#3fd070'); nag(31, 17, '#ff9a30');
      eb(Z, () => { li(12, 34, 20, 37, '#f0c080', 2); }); eb(Z, () => { li(26, 37, 33, 34, '#f0c080', 2); }); eb(Z, () => { pt(12, 34, '#6a4424'); pt(33, 34, '#6a4424'); }, 0);
      const mur = (x, y, c, d) => { eb(Z, () => ell(x, y, 3.1, 3.1, c)); eb(Z, () => { pt(x - 1.4, y - 1.4, '#ffffff'); pt(x - 0.5, y - 1.6, '#ffffff'); li(x - 1, y + 1, x + 1, y - 0.4, d); }, 0); }; mur(41, 30, '#48b0d8', '#f8f8ff'); mur(44, 38, '#58c070', '#ffe060'); mur(40, 44, '#e05a80', '#ffe8f0'); } };
  const C = {}; return { N, ton, mix, get(id) { if (!C[id]) { const Z = neu(); M[id](Z); C[id] = Z; } return C[id]; } }; })();
// ====================== Trage-Bilder: dasselbe Spielzeug klein in der Hand (a = normale Figur, b = Nahansicht) ======================
const TRAG = { truck: [['yyyr.', 'yyyri', 'HHHHH', '.h.h.'], ['.rbqv....', 'yyyyyrrr.', 'yyyyyriir', '.yyyoriir', '.oooorrrY', 'HHHHHHHHH', '.hhh.hhh.', '.hrh.hrh.', '.HhH.HhH.']],
  fogbert: [['.wwW.', 'wkwkG', 'gggGG', 't.t.t'], ['...wwW...', '.WwwwwWg.', 'WwwwwwwgG', 'WwkwwkwgG', 'gwwkkwwgG', '.ggggGGG.', '.t.t.t.t.', '.w.w.w.w.', '.t.t.t.t.']],
  bus: [['BBBBB', 'ByyyB', 'BkykB', 'nnnnn'], ['BBBBBBBBB', 'BYYYYYYBB', 'BIIIIIIqB', 'BqyyyyyqB', 'BYyiyiyIB', 'BIyyyyyqB', 'BGGkGkGGB', 'BBBBBBBBB', 'nnnnnnnnn']],
  stilts: [['pp.pp', 'w...w', 'hh.hh', 'pp.pp', 'yy.yy'], ['.pp...pp.', 'w..w.w..w', 'w..w.w..w', 'w..w.w..w', 'hhhh.hhhh', 'hhhh.hhhh', 'pppp.pppp', 'yyyy.yyyy', 'HHHH.HHHH']],
  lou: [['e...e', 'epppe', 'ekcke', '.ccc.', '.t.t.', '.p.p.'], ['.ee...ee.', 'eeeeeeeee', 'eepppppee', 'e.ekeke.e', 'e.ccrcc.e', 'e.eccce.e', '..eccce..', '..eecee..', '..tt.tt..', '..pp.pp..', '..ww.ww..']],
  planet: [['Y.Y.Y', 'lllll', 'nYnnn', 'nnnYn'], ['Y...Y...Y', '.Y.Y.Y.Y.', '..lllll..', '.lYlllYl.', 'lllllllll', 'nnnnnnnnn', 'nYnnYnnnn', 'nnnnnnnYn', 'nnYnnYnnn', 'BBBBBBBBB']],
  bot: [['..r..', '.ttt.', '.wtw.', 'ooyro', 'h.o.h'], ['....r....', '....H....', '..ttttt..', '..twtwt..', '..tYYYt..', 'ooooooooo', 't.owoyo.t', 't.ooooo.t', 'h.oooro.h', '..t...t..', '.hh...hh.']],
  five: [['.w...', 'OwBow', 'fffok', 'PcboW', 'VhBOG'], ['..ww......', 'OOwwBBo...', 'OOwwBBooww', 'ffffffooww', 'kfkfkfqokk', 'PPccbbooww', 'PycCbyocwW', 'PPccbbooww', 'VVhhBBOOWG']],
  boo: [['vvvvv', 'vwwwv', 'vkwkv', 'vwwwv', 'VVVVV'], ['vvvvvvvvV', 'vyyyyyyvV', 'vvvwwwvvV', 'vvwwwwwvV', 'vvwkwkwvV', 'vvwwwwwvV', 'vvwwwwwvV', 'vvwvwvwvV', 'vvvvvvvvV', 'VVVVVVVVV']],
  glider: [['c..c.', 'phcp.', '.hhhr', '.cp..', 'cp...'], ['.......ccc', 'cc....cpc.', 'cpc...pyc.', '.chh.cpyc.', '..hhhhhcc.', '...hhhhhhr', '..cpchhhrr', '..cyphh...', '.cpyc.....', '.ccc......']],
  yeti: [['.www.', 'wiiiw', 'wkikw', 'wrrww', 'iwwwi', '.i.i.'], ['..w.ww.w..', '..wwwwww..', '.wwiiiiww.', '.wikiikiw.', '.wiiIIiiw.', '.wwiwwiww.', 'wwwwrrwwww', 'wwbbrrbbww', 'iiWWWWWWii', 'iiWWWWWWii', '..wwwwww..', '..ii..ii..']],
  blitz: [['hhhhh', 'hbrbh', 'hbybh', 'hvyvh', 'hhhhh'], ['.hhhhhhh.', '.hbbbqbh.', '.hrbybbh.', '.hbyybbh.', '.hvyyyvh.', 'hvvvyyvvh', 'hvvyyvvvh', 'hvvyvvvvh', 'hPhPPPhPh', 'hhhhhhhhh', 'HHHHHHHHH']] };
const TPAL = { k: '#1c1420', w: '#ffffff', W: '#dfe5f0', g: '#c4ccd8', G: '#98a2b4', r: '#d8382e', y: '#f4c030', Y: '#fff0a0', o: '#ee8630', O: '#a85a20', b: '#3f7ac8', B: '#22386a', n: '#2f4288', l: '#6474b0', t: '#28a8a0', p: '#ff5aa0', P: '#a83078', h: '#d8a468', H: '#8a5a30', f: '#f0c49c', v: '#7a48b0', V: '#4a2a78', e: '#d8b48c', c: '#f6e4c8', C: '#e0c49c', i: '#8ac8ec', I: '#4a88b8', q: '#4a9a48' };
function tragen(id) { return (s, base, d, ph, o, H) => { const KF = H.KF, gr = KF >= 1, z = gr ? Math.max(1, Math.round(KF)) : 1, R = TRAG[id][gr ? 1 : 0], w = Math.max(...R.map(r => r.length)), h = R.length, vorn = H.front(d), sx = H.SD[d][0] >= 0 ? 1 : -1, dx = s.ax - base.ax, dy = s.ay - base.ay, top = H.topOf(base), hoch = base.ay - top;
  const setz = (X, Y, c) => { if (X < 0 || Y < 0 || X >= s.w || Y >= s.h) return; const i = Y * s.w + X, j = i * 3; for (let k = 0; k < 3; k++) { s.alb[j + k] = c[k]; s.nrm[j + k] = H.N_FR[k]; s.emi[j + k] = 0; } s.a[i] = 1; s.spec[i] = 0.12; }, block = (X, Y, c) => { for (let b = 0; b < z; b++) for (let a = 0; a < z; a++) setz(X + a, Y + b, c); };
  // Hand: Rand des Körpers auf Hüfthöhe. Das Spielzeug beginnt genau dort, daneben – das Gesicht bleibt immer frei
  const hy = Math.round(base.ay - hoch * 0.36); let hx = base.ax; for (let x = 0; x < base.w; x++) { const X = sx > 0 ? base.w - 1 - x : x; if (base.a[hy * base.w + X] > 0.5) { hx = X; break; } }
  const zieh = id === 'truck', spiegel = zieh && sx > 0 || id === 'glider' && sx < 0, x0 = sx > 0 ? hx + dx - (vorn ? (zieh ? -2 : 0) : gr ? 2 : 1) * z : hx + dx - (w - 1) * z + (vorn ? (zieh ? -2 : 0) : gr ? 2 : 1) * z;
  let y0 = hy + dy - Math.round(h * 0.45) * z; if (id === 'glider' || id === 'stilts') y0 = hy + dy - (id === 'glider' ? Math.round(h * 0.62) : 0) * z; y0 = Math.min(y0, s.ay + z - h * z); if (zieh) y0 = s.ay + z - h * z;
  if (vorn) H.blit(s, base, 0, 0);
  const zelle = (x, y) => TPAL[(R[y] || '')[spiegel ? w - 1 - x : x]] || null;
  if (gr) for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) { if (zelle(x, y)) continue; const c = zelle(x, y - 1) || zelle(x, y + 1) || zelle(x - 1, y) || zelle(x + 1, y); if (c) block(x0 + x * z, y0 + y * z, H.lin(MAL.mix(c, '#1c0f28', 0.68))); }   // dunkle Kontur: auch auf Schnee gut zu sehen
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = zelle(x, y); if (c) block(x0 + x * z, y0 + y * z, H.lin(c)); }
  if (zieh) { const vx = sx > 0 ? x0 : x0 + (w - 1) * z, vy = y0 + Math.round(h * 0.5) * z, n = Math.max(1, Math.abs(vy - hy - dy), Math.abs(vx - hx - dx)); for (let i = 1; i < n; i++) setz(Math.round(hx + dx + (vx - hx - dx) * i / n), Math.round(hy + dy + (vy - hy - dy) * i / n), H.lin('#f4ead0')); }
  if (!vorn) { H.blit(s, base, 0, 0); return; }
  // Finger auf dem Spielzeug: Hautfarbe aus dem Gesicht
  const gi = Math.round(top + hoch * 0.3) * base.w + base.ax, haut = base.a[gi] > 0.5 ? [base.alb[gi * 3], base.alb[gi * 3 + 1], base.alb[gi * 3 + 2]] : H.lin('#e8b088'); for (let k = 0; k < (gr ? 2 : 1); k++) block(hx + dx + (k ? sx * z : 0), hy + dy, haut); }; }
if (window.AKTART && AKTART.ext) for (const id in TRAG) AKTART.ext('k34' + id, [14, 4, 14, 4], 1, tragen(id));
if (typeof importScripts === 'function' || typeof document === 'undefined' || !document.body && !document.head) return;   // Figuren-Thread: nur die Trage-Bilder
// ====================== Texte DE | EN (Fable, /texte/kraft34.md; mit * = eigener Entwurf) ======================
const TXT = {
  k34_abt_mode_n: ['Mode', 'Fashion'],
  k34_abt_mode_s: ['Cord, Schulterpolster und ein mutiger Neon-Ständer.', 'Corduroy, shoulder pads and one brave neon rack.'],
  k34_abt_mode_f: ['Im Schaufenster: eine Puppe in Stulpen.', 'In the window: a mannequin in leg warmers.'],
  k34_abt_elektro_n: ['Elektro', 'Electronics'],
  k34_abt_elektro_s: ['Zwölf Fernseher, alle zeigen dasselbe Testbild.', 'Twelve televisions, all showing the same test card.'],
  k34_abt_elektro_f: ['Im Schaufenster: ein Radiorekorder. Nicht anfassen.', 'In the window: a boombox. Do not touch.'],
  k34_abt_spiel_n: ['Spielwaren', 'Toys'],
  k34_abt_spiel_s: ['Eine Modellbahn dreht Runden. Keiner schaltet sie je ab.', 'A model railway runs laps. Nobody ever turns it off.'],
  k34_abt_spiel_f: ['Am Schaufenster: plattgedrückte Nasen, von außen.', 'At the window: noses pressed flat, from outside.'],
  k34_abt_buch_n: ['Bücher', 'Books'],
  k34_abt_buch_s: ['Eine stille Ecke, ein Sessel, der Duft von neuem Papier.', 'A quiet corner, an armchair, the smell of new paper.'],
  k34_abt_buch_f: ['Im Schaufenster: ein Turm Taschenbücher, leicht schief.', 'In the window: a tower of paperbacks, slightly leaning.'],
  k34_abt_haus_n: ['Haushalt', 'Housewares'],
  k34_abt_haus_s: ['Töpfe, Lampen und für jedes Gemüt der passende Toaster.', 'Pots, lamps and a toaster for every temperament.'],
  k34_abt_haus_f: ['Im Schaufenster: ein gedeckter Tisch, an dem nie wer isst.', 'In the window: a table set for a meal nobody eats.'],
  k34_abt_sport_n: ['Sport', 'Sports'],
  k34_abt_sport_s: ['Rollschuhe, Schläger, Schweißbänder in allen Farben.', 'Roller skates, rackets, sweatbands in every color.'],
  k34_abt_sport_f: ['Im Schaufenster: ein Trainingsanzug im Ausfallschritt.', 'In the window: a tracksuit doing a lunge.'],
  k34_abt_imbiss_n: ['Imbiss-Theke', 'Lunch counter'],
  k34_abt_imbiss_s: ['Heiße Suppe, schnelle Brote, ein Hocker, der sich dreht.', 'Hot soup, quick sandwiches, a stool that spins.'],
  k34_abt_imbiss_f: ['Schild im Fenster: Tagessuppe. Jeden Tag.', 'Sign in the window: soup of the day. Every day.'],
  k34_abt_cafe_n: ['Dach-Café', 'Rooftop café'],
  k34_abt_cafe_s: ['Kaffee und Kuchen über den Dächern, Nebel inklusive.', 'Coffee and cake above the rooftops, fog included.'],
  k34_abt_cafe_f: ['Auf dem Dach: Schirme und der beste Blick im Ort.', 'On the roof: sunshades and the best view in town.'],
  k34_abt_liste: ['Abteilungen: {a}', 'Departments: {a}'],
  k34_abt_wahl: ['Abteilung, Etage {n}', 'Department, floor {n}'],
  k34_abt_frei: ['Noch frei', 'Still empty'],
  k34_abt_freiH: ['Diese Etage wartet noch auf ihre Abteilung.', 'This floor is still waiting for its department.'],
  k34_abt_weiter: ['Nächste Etage', 'Next floor'],
  k34_abt_zaehlt: ['Zählt bei Wünschen als kleiner Laden: {l}', 'Counts toward wishes as a small shop: {l}'],
  k34_abt_halb: ['Ein eigener Laden dieser Art bleibt die bessere Wahl.', 'A proper shop of that kind is still the better pick.'],
  k34_abt_monat: ['Diesen Monat {n} Wünsche erfüllt', '{n} wishes granted this month'],
  k34_abt_monat1: ['Diesen Monat 1 Wunsch erfüllt', '1 wish granted this month'],
  k34_abt_bisher: ['Seit der Eröffnung {n} Wünsche erfüllt', '{n} wishes granted since opening'],
  k34_abt_bisher1: ['Seit der Eröffnung 1 Wunsch erfüllt', '1 wish granted since opening'],
  k34_abt_heute0: ['Bisher nur Schaufensterbummel. Auch schön.', 'Only window-shopping so far. That counts too.'],
  k34_abt_ab: ['Ab Stufe {n}: eine weitere Abteilung.', 'From level {n}: one more department.'],
  k34_umbauH: ['Umstellen kostet nichts. Der Umbau dauert 3 Tage.', 'Switching is free. The refit takes 3 days.'],
  k34_umbau: ['Umbau: {a} öffnet in {n} Tagen.', 'Refit: {a} opens in {n} days.'],
  k34_umbau1: ['Umbau: {a} öffnet morgen.', 'Refit: {a} opens tomorrow.'],
  k34_umbauAlt: ['Bis dahin bleibt {a} geöffnet.', 'Until then, {a} stays open.'],
  k34_umbauF: ['Im Schaufenster: Packpapier und ein Schild „Bald neu“.', 'In the window: brown paper and a sign, “Coming soon”.'],
  k34_umbauFertig: ['Harmon’s: {a} ist eröffnet. Der Aufzug macht Pling.', 'Harmon’s: {a} is open. The elevator goes ping.'],
  k34_sz_truck_n: ['Tumble Truck', 'Tumble Truck'],
  k34_sz_truck_w: ['Lädt alles. Kippt es dorthin, wo gerade gefegt wurde.', 'Loads anything. Tips it out where someone just swept.'],
  k34_sz_fogbert_n: ['Fogbert', 'Fogbert'],
  k34_sz_fogbert_w: ['Eine Nebelwolke zum Knuddeln. Verzieht sich nie.', 'A fog cloud to cuddle. Never clears up.'],
  k34_sz_bus_n: ['Last Bus to Fogwick', 'Last Bus to Fogwick'],
  k34_sz_bus_w: ['Schneller sein als der Nebel. Wer den Bus verpasst, läuft.', 'Race the fog home. Miss the bus and you walk.'],
  k34_sz_stilts_n: ['Wobble Stilts', 'Wobble Stilts'],
  k34_sz_stilts_w: ['Einen Kopf größer. Für ungefähr vier Schritte.', 'A whole head taller. For about four steps.'],
  k34_sz_lou_n: ['Legwarmer Lou', 'Legwarmer Lou'],
  k34_sz_lou_w: ['Dieser Hase schwänzt kein Training. Und kein Nickerchen.', 'This hare never skips a workout. Or a nap.'],
  k34_sz_planet_n: ['Shoebox Planetarium', 'Shoebox Planetarium'],
  k34_sz_planet_w: ['Taschenlampe rein, Licht aus: Die Decke wird zum Himmel.', 'Flashlight in, lights out: the ceiling turns to sky.'],
  k34_sz_bot_n: ['Clatterbot', 'Clatterbot'],
  k34_sz_bot_w: ['Kann nichts Nützliches. Das aber sehr laut.', 'Does nothing useful. Does it very loudly.'],
  k34_sz_five_n: ['The Fogwick Five', 'The Fogwick Five'],
  k34_sz_five_w: ['Fünf Fingerpuppen. Eine Hand regiert die ganze Stadt.', 'Five finger puppets. One hand runs the whole town.'],
  k34_sz_boo_n: ['Boo, You’re It!', 'Boo, You’re It!'],
  k34_sz_boo_w: ['Wer am Ende das Gespenst hält, macht den Abwasch.', 'Whoever ends up holding the ghost does the dishes.'],
  k34_sz_glider_n: ['Fogwing Glider', 'Fogwing Glider'],
  k34_sz_glider_w: ['Fliegt weiter, als du rennen kannst. Meist aufs Dach.', 'Flies farther than you can run. Usually onto a roof.'],
  k34_sz_yeti_n: ['Mitten Yeti', 'Mitten Yeti'],
  k34_sz_yeti_w: ['Hebt deine Handschuhe im Bauch auf. Verliert keinen.', 'Keeps your mittens in his belly. Never loses one.'],
  k34_sz_blitz_n: ['Marble Blitz', 'Marble Blitz'],
  k34_sz_blitz_w: ['Eine Spielhalle für den Küchentisch. Ganz ohne Münzen.', 'An arcade for the kitchen table. No coins needed.'],
  k34_wz_titel: ['Wunschzettel (wichtig!)', 'Wish list (important!)'],
  k34_wz1a: ['Hallo {name}! Die Leute von der Toy Works haben gesagt, wir dürfen das Spielzeug des Jahres aussuchen. Wir alle. Das war ein Fehler, wir können uns nämlich nicht einigen.', 'Dear {name}, the Toy Works people said we may choose the toy of the year. All of us. That was a mistake, because we can’t agree.'],
  k34_wz1b: ['Drei sind übrig. Du musst entscheiden. Du hast hier das Sagen, und auf dich darf keiner böse sein.', 'We got it down to three. You have to pick. You’re in charge, and nobody is allowed to be cross with you.'],
  k34_wz2a: ['Hallo {name}! Wir haben in der Pause abgestimmt. Heraus kamen ein Unentschieden zwischen dreien und einmal Nasenbluten. Das Nasenbluten hatte nichts damit zu tun.', 'Dear {name}, we held a vote at recess. It ended in a three-way tie and one nosebleed. The nosebleed was unrelated.'],
  k34_wz2b: ['Bitte such du aus. Bis Frostlight sind wir brav, versprochen. Für danach können wir nichts versprechen.', 'Please choose for us. We promise to be good until Frostlight. After that we can’t promise anything.'],
  k34_wz3a: ['Hallo {name}! Erwachsene sagen immer „mal sehen“. Hier gibt es was zu sehen: drei Zeichnungen. Die sind von uns. In der Werkstatt sahen die Spielzeuge besser aus.', 'Dear {name}, grown-ups always say “we’ll see.” So here is something to see: three drawings. We made them ourselves. The toys looked better in the workshop.'],
  k34_wz3b: ['Such eins aus, dann baut die Toy Works es für uns alle. {k} sagt bitte. Ich bin {k}.', 'Pick one, and the Toy Works will build it for all of us. {k} says please. I am {k}.'],
  k34_wz_ps: ['PS: Hinten stehen noch {m} Unterschriften. Eine ist ein Hund.', 'P.S. There are {m} more signatures on the back. One is a dog.'],
  k34_wz_spaeter: ['Später', 'Later'],
  k34_wz_fabrik: ['Die Fabrik soll aussuchen', 'Let the factory pick'],
  k34_wz_ja: ['Abgemacht: {t}. Wir verraten es keinem. Außer allen.', 'Deal: {t}. We won’t tell anyone. Except everyone.'],
  k34_wz_fabrikJa: ['Na gut. Aber wehe, es wird etwas Vernünftiges.', 'All right. But it had better not be something sensible.'],
  k34_wz_vorbei: ['Die Wunschzettel sind schon in der Fabrik. Dieses Jahr wird es: {t}.', 'The wish lists are already at the factory. This year it is: {t}.'],
  k34_sz_karte0: ['Jeden Herbst wählen die Kinder ein Spielzeug des Jahres.', 'Every fall the children pick a toy of the year.'],
  k34_sz_brief: ['Die Wunschzettel sind da. Der Brief liegt im Rathaus.', 'The wish lists are in. The letter is at the town hall.'],
  k34_sz_wahl: ['Spielzeug des Jahres {y}', 'Toy of the Year {y}'],
  k34_sz_bau: ['In Arbeit für Frostlight: {t}', 'In the works for Frostlight: {t}'],
  k34_sz_jahr: ['Spielzeug des Jahres {y}: {t}', 'Toy of the Year {y}: {t}'],
  k34_sz_katalog: ['Tumbledown-Katalog: {n} von 12 Stücken', 'Tumbledown catalog: {n} of 12 pieces'],
  k34_sz_selbst: ['Keine Antwort. Die Fabrik wählt selbst: {t}', 'No answer. The factory picks for itself: {t}'],
  k34_sz_selbstK: ['{y} hat die Fabrik selbst gewählt: {t}', '{y}: the factory chose by itself: {t}'],
  k34_fl1: ['Unter der Tanne liegen Pakete. Alle klappern verdächtig.', 'Parcels under the tree. Every one rattles suspiciously.'],
  k34_fl2: ['{k} packt aus und sagt drei Minuten lang gar nichts.', '{k} unwraps it and says nothing for three whole minutes.'],
  k34_fl3: ['{k} hatte es längst erraten: {t}', '{k} had guessed it long ago: {t}'],
  k34_fl0: ['Frostlight: Wo Kinder wohnen, raschelt heute Papier.', 'Frostlight: paper rustles wherever children live.'],
  k34_trag: ['{k} nimmt das Geschenk überallhin mit. Auch ins Bad.', '{k} takes the present everywhere. Even to the bath.'],
  k34_dank_titel: ['Danke (mit Glitzer)', 'Thank you (with glitter)'],
  k34_dank1: ['{name}, es war genau das Richtige. {k} hat {t} mit ins Bett genommen.', '{name}, it was exactly the right one. {k} took {t} to bed.'],
  k34_dank2: ['Wir sagen alle danke. Der Glitzer im Umschlag ist Absicht.', 'We all say thank you. The glitter in the envelope is on purpose.'],
  k34_alb_titel: ['Tumbledown-Katalog {y}', 'Tumbledown Catalog {y}'],
  k34_alb_wahl: ['Ausgesucht von {name} und den Kindern von Fogwick', 'Chosen by {name} and the children of Fogwick'],
  k34_alb_fabrik: ['Ausgesucht von der Fabrik. Die Kinder waren einverstanden.', 'Chosen by the factory. The children approved.'],
  k34_alb_neu: ['Neuauflage {y}: {t}, so gut wie damals.', 'Reissue {y}: {t}, as good as ever.'],
  k34_alb_voll: ['Katalog komplett: zwölf Stücke, zwölf Winter.', 'Catalog complete: twelve pieces, twelve winters.'],
  k34_alb_rat: ['Ausgesucht vom Rathaus und den Kindern von Fogwick', 'Chosen by the town hall and the children of Fogwick'],   // *
  k34_abt_zaehltS: ['Wer Sportsachen sucht, wird jetzt hier fündig.', 'Anyone after sports gear now finds it here.'],   // *
  k34_sz_tipp: ['Tippe auf ein Stück, um mehr zu lesen.', 'Tap a piece to read more.'],   // *
  k34_sz_leer: ['Noch nicht im Katalog', 'Not in the catalog yet'],   // *
  k34_sz_kommt: ['Kommt frühestens {y} auf den Wunschzettel.', 'Won’t reach the wish list before {y}.'], k34_sz_jetzt: ['Steht gerade auf dem Wunschzettel.', 'On this year’s wish list right now.'],   // *
  k34_sz_war: ['Stand {y} auf dem Wunschzettel und kommt gern wieder.', 'Was on the wish list in {y} and will gladly be back.'],   // *
};
if (window.I18N) for (const k in TXT) { if (I18N.de[k] == null) I18N.de[k] = TXT[k][0]; if (I18N.en[k] == null) I18N.en[k] = TXT[k][1]; }

const GB = window.GROSS32B; if (!GB || !window.SIM) { console.warn('kraft34: GROSS32B fehlt'); return; }
// ====================== Hilfen ======================
const JAHR = 48, NOV = 32, WAHL_ENDE = 35, DEZ = 36, FERTIG = 39;   // Tag im Jahr (0 = 1. März): 1. Nov. Brief · 4. Nov. wählt sonst die Fabrik · 1.–3. Dez. Pakete · 4. Dez. morgens Bescherung
const S = () => (window.G && G.S) || null, safe = (f, d) => { try { return f(); } catch (e) { return d; } }, demo = () => !!(window.FOGWICK_DEMO || (window.DEMO && DEMO.on));
const pn = s => window.pName ? window.pName(s) : s, en = () => window.LANG === 'en' ? 1 : 0, fill = (s, o) => { for (const k in o || {}) s = s.split('{' + k + '}').join(o[k]); return s.replace(/!\./g, '!'); };   /* „Boo, You’re It!“ am Satzende ohne zweiten Punkt */
const wert = (o, l) => { const q = {}; for (const k in o || {}) q[k] = Array.isArray(o[k]) ? o[k][l] : o[k]; return q; };   // Wert je Sprache: [de, en]
const ohneName = s => s.includes('Dear {name}') && !pn('{name}').trim() ? s.replace('Dear {name}', 'Dear mayor') : s, X = (k, o) => pn(ohneName(fill((TXT[k] || [k, k])[en()], wert(o, en())))), zwei = (k, o) => ({ de: fill(TXT[k][0], wert(o, 0)), en: fill(TXT[k][1], wert(o, 1)) });
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wuerfel = (a, n) => { let h = Math.imul(a + 29, 2654435761); h ^= h >>> 13; h = Math.imul(h, 1597334677); h ^= h >>> 16; return (h >>> 0) % n; };
const DB = b => safe(() => SIM.DB(b), {}), lvOf = b => clamp((b && b.lv) || 1, 1, 4), one = tp => { const s = S(); return s ? s.b.find(b => b.t === tp) || null : null; }, P = id => id ? S().people.find(p => p.id === id) || null : null;
const act = b => !!b && !b.closed && !b.ohneWeg && b.betrieb !== 'leer' && (!DB(b).jobs || b.staff > 0), rathaus = () => S().b.some(b => b.t === 'rathaus' && !b.closed);
const melde = (k, t, ic, b) => { const d = b && DB(b); safe(() => NEWS.add({ k, cat: 'meldung', ic, col: 'blau', t, x: b ? (b.x + (d.w || 6) / 2) * 16 : undefined, y: b ? (b.y + (d.h || 4) / 2) * 16 : undefined })); };
const dJ = d => ((d % JAHR) + JAHR) % JAHR, jahr = d => 1985 + Math.floor(d / JAHR);
function K() { const s = S(); if (!s || demo()) return null; let k = s.kraft34; if (!k || typeof k !== 'object') k = s.kraft34 = { v: 1 }; if (!Array.isArray(k.abt)) k.abt = ['', '', '', '']; if (!Array.isArray(k.um)) k.um = [null, null, null, null]; if (!k.wn) k.wn = { d: -1, n: 0 };
  let z = k.sz; if (!z || typeof z !== 'object') z = k.sz = { y: 0, trio: [], wahl: '', wer: '', pid: 0, kn: '', kat: [] }; if (!Array.isArray(z.kat)) z.kat = []; if (!Array.isArray(z.off)) z.off = []; if (!z.trag) z.trag = { id: '', bis: -1, ids: [] }; return k; }

// ====================== A. Kaufhaus: eine Abteilung je Etage ======================
const ABT = [['mode', 'elektro'], ['spiel', 'buch'], ['haus', 'sport'], ['imbiss', 'cafe']], UMBAU = 3;
const STEHT = { mode: ['modeladen'], elektro: ['computers', 'elektro'], spiel: ['spielladen', 'spielwaren'], buch: ['comics'], haus: ['moebelhaus'], sport: ['sport'], imbiss: ['imbiss'], cafe: ['cafe'] };   // für welche Laden-Arten die Abteilung einsteht
const DING = { buecherregal: 'buch', schreibmaschine: 'buch' };   // Dinge, die auch ohne eigene Laden-Art gut in eine Abteilung passen
const name = a => TXT['k34_abt_' + a + '_n'], AK = { k: '', b: null, l: [] };
// Welche Abteilungen sind offen? Kurz gemerkt, damit die Wunsch-Prüfung vieler Häuser nichts kostet
function aktiv() { const s = S(), k = s && s.kraft34; if (!k || !Array.isArray(k.abt) || !(k.abt[0] || k.abt[1] || k.abt[2] || k.abt[3]) || demo()) return null; const b = one('kaufhaus'); if (!b || !act(b) || (k.kh && k.kh !== b.id)) return null; const key = b.id + ':' + lvOf(b) + ':' + k.abt.join(); if (AK.k !== key || AK.b !== b) { AK.k = key; AK.b = b; AK.l = k.abt.filter((a, i) => a && i < lvOf(b)); } return AK.l.length ? AK : null; }
const gilt = (b, typ) => { if (!b || b.t !== 'kaufhaus') return false; const A = aktiv(); return !!A && A.b === b && A.l.some(a => STEHT[a].includes(typ)); };
const typen = () => { const A = aktiv(); return A ? [].concat(...A.l.map(a => STEHT[a])) : []; };
// einkauf.js: Rang des Kaufhauses in der Laden-Liste eines Dings (immer hinter dem echten Laden), -1 = führt es nicht
function rang(b, ts, ding) { if (b.t !== 'kaufhaus') return -1; const A = aktiv(); if (!A || A.b !== b) return -1; const i = ts.findIndex(t => A.l.some(a => STEHT[a].includes(t))); return i >= 0 ? i + 1 : DING[ding] && A.l.includes(DING[ding]) ? 1 : -1; }
// Wünsche der letzten 4 Tage (ein Spielmonat): n = heute, h = die 3 Tage davor, g = seit der Eröffnung
function zaehl() { const k = K(); if (!k) return; const d = S().day, w = k.wn, lag = d - w.d; if (lag) { const h = lag > 0 && lag < 4 ? [w.n | 0].concat(w.h || []) : []; for (let i = 1; i < lag && i < 4; i++) h.unshift(0); w.h = h.slice(0, 3); w.d = d; w.n = 0; } w.n++; w.g = (w.g | 0) + 1; }
const monat = w => { const lag = S().day - w.d; return lag < 0 || lag > 3 ? 0 : (w.n | 0) + (w.h || []).slice(0, 3 - lag).reduce((a, b) => a + b, 0); };
const abtName = typ => { const A = aktiv(), a = A && A.l.find(q => STEHT[q].includes(typ)); return a ? name(a)[en()] : ''; };   // sim.js: Hinweis nennt die Abteilung statt eines Ladens, den es nicht gibt
function leeren(k) { k.abt = ['', '', '', '']; k.um = [null, null, null, null]; k.kh = 0; }
function waehleAbt(b, i, a) { const k = K(); if (!k || !b || i >= lvOf(b) || (a && !ABT[i].includes(a))) return false; if (k.kh !== b.id) { if (k.kh) leeren(k); k.kh = b.id; }
  if (a === k.abt[i] || !a) { k.um[i] = null; return true; }   /* zurück zur alten Abteilung (oder „Noch frei“): Umbau abgesagt */ if (!(k.um[i] && k.um[i].zu === a)) k.um[i] = { zu: a, tag: S().day + UMBAU }; return true; }
function kaufTag(k) { const b = one('kaufhaus'); if (!k.kh) return; if (!b || b.id !== k.kh) return leeren(k);   // abgerissen: auch der Umbau ist weg, ein neues Haus fängt neu an
  const neu = []; k.um.forEach((u, i) => { if (u && S().day >= u.tag) { k.abt[i] = u.zu; k.um[i] = null; neu.push(name(u.zu)); } }); if (neu.length && act(b)) melde('k34_abt', zwei('k34_umbauFertig', { a: [0, 1].map(l => neu.map(n => n[l]).join(' & ')) }), 'ok', b); }
let ET = { id: 0, i: 0 };   // gezeigte Etage auf der Karte
function kaufKarte(b, o) { const k = K(); if (!k) return null; const n = lvOf(b), da = k.kh === b.id, abt = da ? k.abt : ['', '', '', ''], um = da ? k.um : [], d = S().day, L = []; if (ET.id !== b.id) ET = { id: b.id, i: Math.max(0, [0, 1, 2, 3].findIndex(i => i < n && !abt[i] && !um[i])) }; const i = ET.i = Math.min(ET.i, n - 1), A = abt.filter((a, j) => a && j < n);
  if (A.length) L.push(X('k34_abt_liste', { a: A.map(a => name(a)[en()]).join(', ') }));
  um.forEach((u, j) => { if (!u || j >= n) return; const t = Math.max(1, u.tag - d); L.push(X(t === 1 ? 'k34_umbau1' : 'k34_umbau', { a: name(u.zu), n: t }) + (abt[j] ? ' ' + X('k34_umbauAlt', { a: name(abt[j]) }) : '')); });
  if (um.some((u, j) => u && j < n)) L.push(X('k34_umbauF')); else if (A.length) L.push(X('k34_abt_' + A[d % A.length] + '_f'));
  if (A.some(a => a !== 'mode')) { const m = monat(k.wn), g = k.wn.g | 0; L.push(m ? X(m > 1 ? 'k34_abt_monat' : 'k34_abt_monat1', { n: m }) : g ? X(g > 1 ? 'k34_abt_bisher' : 'k34_abt_bisher1', { n: g }) : X('k34_abt_heute0')); }   // Mode verkauft nichts über die Einkaufszettel: allein kein Zähler
  if (n < 4) L.push(X('k34_abt_ab', { n: n + 1 }));
  const cur = um[i] ? um[i].zu : abt[i], opts = ABT[i].map(a => ({ id: a, label: X('k34_abt_' + a + '_n') })); if (!abt[i]) opts.unshift({ id: '0', label: X('k34_abt_frei') });
  const T = cur ? STEHT[cur][0] : '', nm = T && SIM.BDEF[T] ? safe(() => G.name(T), '') : '';
  o.sort = { cur: cur || '0', label: X('k34_abt_wahl', { n: i + 1 }), opts, hint: (cur ? X('k34_abt_' + cur + '_s') + ' ' + (nm ? X('k34_abt_zaehlt', { l: nm }) + '. ' + X('k34_abt_halb') : X('k34_abt_zaehltS')) : X('k34_abt_freiH')) + ' ' + X('k34_umbauH'), set: a => { if (waehleAbt(b, a === '0' ? i : ABT.findIndex(q => q.includes(a)), a === '0' ? '' : a)) { safe(() => window.SND && SND.play('klick')); safe(() => G.save && G.save()); } } };
  if (n > 1) { o.actions = o.actions || []; o.actions.unshift({ id: 'k34etage', label: X('k34_abt_weiter'), fn: () => { ET = { id: b.id, i: (i + 1) % n }; } }); }
  return L; }

// ====================== B. Spielzeugfabrik: Spielzeug des Jahres ======================
const nameS = id => TXT['k34_sz_' + id + '_n'], kinder = () => S().people.filter(p => p.age >= 4 && p.age <= 12 && p.home && p.st !== 'away' && !p.queue && !p.tot && !p.weg);
const hatK = z => new Set(z.kat.map(e => e[1]));
// Drei Entwürfe: die ersten vier Jahre feste Dreier, danach was im Katalog noch fehlt (Holz, Strick, Druck gemischt), zuletzt Neuauflagen
function dreier(z) { const hat = hatK(z), nr = z.off.length, L = nr < 4 ? KAT34.slice(nr * 3, nr * 3 + 3).filter(id => !hat.has(id)) : [], fehlt = KAT34.filter(id => !hat.has(id)), nimm = id => { if (id && L.length < 3 && !L.includes(id)) L.push(id); };
  for (let t = 0; t < 3; t++) { const F = fehlt.filter(id => KAT34.indexOf(id) % 3 === t && !L.includes(id)); if (nr >= 4 && F.length) nimm(F[nr % F.length]); } for (let i = 0; i < fehlt.length; i++) nimm(fehlt[(i + nr) % fehlt.length]);
  const letzt = z.kat.length ? z.kat[z.kat.length - 1][1] : ''; for (const e of z.kat) if (e[1] !== letzt) nimm(e[1]); for (const id of KAT34) nimm(id); return L; }
const offen = z => { const s = S(); return z.y === jahr(s.day) && !z.aus && dJ(s.day) >= NOV && dJ(s.day) < WAHL_ENDE && z.trio.length === 3; };
function briefZu(z) { const it = (S().post || []).find(q => q.k34 === 'wz' && q.y === z.y); if (it) { it.done = 1; it.read = 1; } }
function waehleS(id, wer) { const k = K(), z = k && k.sz; if (!z || !offen(z) || !z.trio.includes(id)) return false; z.wahl = id; z.wer = wer; briefZu(z); safe(() => G.save && G.save()); return true; }
const fabrikWahl = z => { const hat = hatK(z), N = z.trio.filter(id => !hat.has(id)), L = N.length ? N : z.trio; return L[wuerfel(z.y, L.length)]; };
function start(z, f, L) { const s = S(), y = jahr(s.day), gr = L.filter(p => p.age >= 6), q = (gr.length ? gr : L), p = q[wuerfel(y * 7, q.length)], trio = dreier(z); z.y = y; z.trio = trio; z.wahl = ''; z.wer = ''; z.aus = 0; z.ok = 0; z.fert = 0; z.pid = p.id; z.kn = p.first; z.off.push(y); if (z.off.length > 80) z.off.splice(4, 1);
  if (!rathaus() || !(G.post && G.post.add)) return;   // ohne Rathaus kein Brief: gewählt wird auf der Karte der Fabrik
  const v = (y - 1985) % 3 + 1, m = Math.min(40, L.length); safe(() => G.post.add({ kind: 'antrag', k34: 'wz', y, v, m, kn: p.first, pid: p.id, who: PEOPLE.name(p), title: X('k34_wz_titel'), lines: briefZeilen({ v, m, kn: p.first }) }));
  melde('k34_sz', zwei('k34_sz_brief'), 'brief', f); safe(() => window.SND && SND.play('brief')); }
const briefZeilen = it => [X('k34_wz' + it.v + 'a', { k: it.kn }), X('k34_wz' + it.v + 'b', { k: it.kn })].concat(it.m > 2 ? [X('k34_wz_ps', { m: it.m })] : []);   // m = übrige Kinder + der Hund
const tanne = y => safe(() => !!S().feste.lauf['frostlight' + y], false);   // feste.js legt den Ablauf nur an, wenn die Tanne einen Platz hat
function spielTag(k) { const s = S(), z = k.sz, d = s.day, dj = dJ(d), y = jahr(d), f = one('spielfabrik');
  if (dj >= NOV && dj < WAHL_ENDE && z.y !== y && f && act(f)) { const L = kinder(); if (L.length) return start(z, f, L); }
  if (z.y !== y || z.aus) return;
  if (dj >= WAHL_ENDE && !z.ok) { if (!f || dj >= FERTIG) { z.aus = 1; briefZu(z); return; }   // Fabrik weg, bevor ausgeliefert ist: dieses Jahr kein Stück, die Entwürfe kommen wieder
    if (!z.wahl) { z.wahl = fabrikWahl(z); z.wer = 'fab'; briefZu(z); melde('k34_sz', zwei('k34_sz_selbst', { t: nameS(z.wahl)[0] }), 'info', f); return; } }
  if (dj >= DEZ && dj < FERTIG && !z.ok && z.wahl) z.ok = 1;
  if (dj === DEZ + 1 && z.ok && tanne(y) && kinder().length) melde('k34_sz', zwei('k34_fl1'), 'tanne', f);
  if (dj >= FERTIG && z.ok && !z.fert) bescherung(z, f); }
function bescherung(z, f) { const s = S(), L = kinder(), neu = !hatK(z).has(z.wahl); z.fert = 1; z.kat.push([z.y, z.wahl, z.wer]); if (z.kat.length > 60) z.kat.splice(12, 1);
  if (L.length) { const H = new Set(L.map(p => p.hh)); for (const p of s.people) if (p.hh != null && H.has(p.hh)) p.mood = clamp((p.mood || 0) + (p.age >= 4 && p.age <= 12 ? 1.5 : 1), -10, 10);
    const ids = L.some(p => p.id === z.pid) ? [z.pid] : [], o = wuerfel(z.y * 3, L.length); for (let i = 0; i < L.length && ids.length < 4; i++) { const p = L[(o + i) % L.length]; if (!ids.includes(p.id)) ids.push(p.id); } z.trag = { id: z.wahl, bis: s.day + 2, ids };
    const a = P(ids[0]), v = tanne(z.y) ? (z.y & 1 ? 'k34_fl2' : 'k34_fl3') : 'k34_fl0'; melde('k34_sz', zwei(v, { k: a.first, t: nameS(z.wahl)[0] }), v === 'k34_fl0' ? 'schnee' : 'tanne', f);
    if (z.wer === 'sp' && rathaus()) safe(() => G.post.add({ kind: 'info', k34: 'dank', y: z.y, t: z.wahl, kn: a.first, pid: a.id, who: PEOPLE.name(a), title: X('k34_dank_titel'), lines: dankZeilen({ kn: a.first, t: z.wahl }) })); }
  setTimeout(() => safe(() => album(z.y, z.wahl, z.wer, neu)), 60); }
const dankZeilen = it => [X('k34_dank1', { k: it.kn, t: nameS(it.t)[0] }), X('k34_dank2')];
const pakete = () => { const s = S(), z = s && s.kraft34 && s.kraft34.sz; if (!z || !z.ok || z.aus || z.y !== jahr(s.day)) return false; const dj = dJ(s.day); return dj >= DEZ && dj < FERTIG; };   // feste.js: Pakete unter der Tanne
// ---------- Brief lesen ----------
function lies(id) { const s = S(), it = s && (s.post || []).find(q => q.id === id); if (!it || !it.k34 || !window.STORY || !STORY.say) return false; safe(() => G.post.read(id)); const k = K(), z = k && k.sz, p = P(it.pid), look = p ? safe(() => PEOPLE.lookNow(p), null) : null;
  const sag = (lines, ch, mood) => safe(() => STORY.say({ who: it.who, portraitLook: look, lines, mood: mood || 'nett', letter: true, tap: 1, choices: ch || [{ id: 'ok', label: 'OK', run() { } }] }));
  if (it.k34 === 'dank') { sag(dankZeilen(it), null, 'lachen'); return true; }
  const L = briefZeilen(it); if (!z || z.y !== it.y || !offen(z) || z.wahl) { it.done = 1; const e = z && (z.y === it.y && z.wahl ? [0, z.wahl] : z.kat.find(q => q[0] === it.y)); sag(e ? L.concat([X('k34_wz_vorbei', { t: nameS(e[1])[0] })]) : L); return true; }
  const wahl = (t, wer) => { if (waehleS(t, wer)) setTimeout(() => sag([wer === 'sp' ? X('k34_wz_ja', { t: nameS(t)[0] }) : X('k34_wz_fabrikJa')], null, wer === 'sp' ? 'lachen' : 'nett'), 80); };
  sag(L, z.trio.map(t => ({ id: 'k34' + t, label: nameS(t)[0], bild: bild(t), run: () => wahl(t, 'sp') })).concat([{ id: 'fab', label: X('k34_wz_fabrik'), run: () => wahl(fabrikWahl(z), 'fab') }, { id: 'later', label: X('k34_wz_spaeter'), run() { } }]), 'idee'); return true; }

// ---------- Bilder: farbig oder als Schattenriss ----------
const BC = {};
function leinwand(id, schatten) { const c = document.createElement('canvas'), N = MAL.N, Z = MAL.get(id); c.width = c.height = N; const g = c.getContext('2d'); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (!Z[y * N + x]) continue; const rand = schatten && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const X = x + a, Y = y + b; return X < 0 || Y < 0 || X >= N || Y >= N || !Z[Y * N + X]; }); g.fillStyle = schatten ? (rand ? '#9a8460' : (x + y) & 3 ? '#b7a27c' : '#af9a73') : Z[y * N + x]; g.fillRect(x, y, 1, 1); } return c; }
const bild = (id, schatten) => BC[id + (schatten ? 's' : '')] || (BC[id + (schatten ? 's' : '')] = leinwand(id, schatten).toDataURL());

// ---------- Karte der Fabrik ----------
let ZEIG = '';   // angetipptes Katalog-Stück
const angebot = i => { const z = K().sz, j = Math.floor(i / 3), s = S(); if (j < z.off.length) return z.off[j]; const y = jahr(s.day), n = z.y === y || dJ(s.day) >= WAHL_ENDE ? y + 1 : y; return n + j - z.off.length; };   // Jahr, in dem ein Stück zum ersten Mal auf der Wunschliste steht
function block(b) { const k = K(); if (!k) return ''; const z = k.sz, s = S(), y = jahr(s.day), e = z.kat[z.kat.length - 1], kf = z.kat.length ? new Map(z.kat.slice().reverse().map(q => [q[1], q])) : new Map(), t = id => nameS(id)[0]; let h = '<div class="k34f">';
  if (offen(z)) { h += '<b class="k34t">' + esc(X('k34_sz_wahl', { y })) + '</b>' + (z.wahl || !rathaus() ? '' : '<p>' + esc(X('k34_sz_brief')) + '</p>') + '<div class="k34w">' + z.trio.map(id => '<button type="button" class="' + (z.wahl === id ? 'on' : '') + '" data-k34w="' + id + '"><img alt="" src="' + bild(id) + '"><span>' + esc(t(id)) + '</span></button>').join('') + '</div>' + (z.wahl ? '<p>' + esc(X('k34_sz_' + z.wahl + '_w')) + '</p><p>' + esc(X('k34_sz_bau', { t: t(z.wahl) })) + '</p>' : ''); }
  else { const jetzt = z.y === y && !z.aus && z.wahl && !z.fert, q = jetzt ? [y, z.wahl, z.wer] : e; if (q) { const tr = z.trag.bis >= s.day && !jetzt && z.trag.ids.map(P).find(Boolean); h += '<div class="k34j"><img alt="" src="' + bild(q[1]) + '"><div><b class="k34t">' + esc(X('k34_sz_wahl', { y: q[0] })) + '</b><p><strong>' + esc(t(q[1])) + '</strong></p><p>' + esc(X('k34_sz_' + q[1] + '_w')) + '</p></div></div>'
        + (jetzt ? '<p>' + esc(X('k34_sz_bau', { t: t(q[1]) })) + '</p>' : '') + (q[2] === 'fab' ? '<p>' + esc(X('k34_sz_selbstK', { y: q[0], t: t(q[1]) })) + '</p>' : '') + (tr ? '<p>' + esc(X('k34_trag', { k: tr.first })) + '</p>' : ''); }
    if (!jetzt) h += '<p>' + esc(X('k34_sz_karte0')) + '</p>'; }
  h += '<b class="k34k">' + esc(X('k34_sz_katalog', { n: kf.size })) + '</b><div class="k34g">' + KAT34.map((id, i) => { const q = kf.get(id); return '<button type="button" class="' + (q ? 'da' : '') + (ZEIG === id ? ' an' : '') + '" data-k34k="' + id + '" aria-label="' + esc(q ? t(id) : X('k34_sz_leer')) + '"><img alt="" src="' + bild(id, !q) + '"><small>' + (q ? q[0] : angebot(i)) + '</small></button>'; }).join('') + '</div>';
  if (ZEIG) { const q = kf.get(ZEIG), a = angebot(KAT34.indexOf(ZEIG)); h += '<p class="k34d">' + (q ? '<strong>' + esc(t(ZEIG)) + ', ' + q[0] + '.</strong> ' + esc(X('k34_sz_' + ZEIG + '_w')) : esc(X(offen(z) && z.trio.includes(ZEIG) ? 'k34_sz_jetzt' : a > y || (a === y && !z.off.includes(y)) ? 'k34_sz_kommt' : 'k34_sz_war', { y: a }))) + '</p>'; } else h += '<p class="k34d mut">' + esc(X('k34_sz_tipp')) + '</p>';
  return h + '</div>'; }
document.addEventListener('click', e => { const q = e.target && e.target.closest && e.target.closest('#sheet [data-k34w],#sheet [data-k34k]'); if (!q || !K() || !window.ui) return; e.stopPropagation(); if (e.isTrusted && performance.now() - (ui._bt0 || 0) < 450) return; if (q.dataset.k34w) waehleS(q.dataset.k34w, 'sp'); else ZEIG = ZEIG === q.dataset.k34k ? '' : q.dataset.k34k; safe(() => window.SND && SND.play('klick')); const b = one('spielfabrik'); if (b) { ui._bh = ''; ui.binfo(b, true); } });

// ---------- Album: eine Katalog-Seite je Jahr ----------
const ZIF = { 0: '111,101,101,101,111', 1: '010,110,010,010,111', 2: '111,001,111,100,111', 3: '111,001,011,001,111', 4: '101,101,111,001,001', 5: '111,100,111,001,111', 6: '111,100,111,101,111', 7: '111,001,010,010,010', 8: '111,101,111,101,111', 9: '111,101,111,001,111', A: '010,101,111,101,101', B: '110,101,110,101,110', D: '110,101,101,101,110', E: '111,100,110,100,111', K: '101,101,110,101,101', L: '100,100,100,100,111', M: '10001,11011,10101,10001,10001', N: '1001,1101,1011,1001,1001', O: '010,101,101,101,010', R: '110,101,110,101,101', S: '011,100,010,001,110', T: '111,010,010,010,010', U: '101,101,101,101,111', W: '10101,10101,10101,10101,01010', Y: '101,101,010,010,010', ' ': '00,00,00,00,00' };
function seite(y, id, trio) { const c = document.createElement('canvas'); c.width = 240; c.height = 160; const g = c.getContext('2d'), R = (x, yy, w, h, q) => { g.fillStyle = q; g.fillRect(x, yy, w, h); }; g.imageSmoothingEnabled = false;
  const schrift = (s, x, yy, m, q) => { for (const ch of String(s)) { const Z = ZIF[ch].split(','); Z.forEach((r, j) => [...r].forEach((v, i) => { if (v === '1') R(x + i * m, yy + j * m, m, m, q); })); x += (Z[0].length + 1) * m; } return x; };
  R(0, 0, 240, 160, '#f7ecd0'); for (let i = 0; i < 700; i++) R((i * 73) % 240, (i * 131 + (i >> 3)) % 160, 1, 1, i & 1 ? '#efe0bc' : '#fdf6e2');
  for (let i = 0; i < 20; i++) { const q = i & 1 ? '#fbf6ea' : '#c8382e'; R(i * 12, 0, 12, 14, q); R(i * 12 + 1, 14, 10, 2, q); R(i * 12 + 3, 16, 6, 1, q); R(i * 12, 13, 12, 1, i & 1 ? '#dccfb0' : '#8e2230'); } R(0, 0, 240, 2, '#6b2a22');
  schrift('TUMBLEDOWN TOY WORKS', 32, 22, 2, '#7a2230'); R(16, 36, 208, 1, '#c9a05a'); R(16, 38, 208, 1, '#e4cd9a');
  for (let q = 0; q < 6; q++) { const a = [[14, 46], [116, 44], [12, 140], [118, 142], [8, 92], [122, 96]][q], f = ['#f0bc30', '#28a8a0', '#ff5aa0'][q % 3]; R(a[0] - 1, a[1], 3, 1, f); R(a[0], a[1] - 1, 1, 3, f); }   // Sternchen
  for (let i = 0; i < 100; i++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - ((i - 50) / 50) ** 2)) * 46); if (i > 82) R(66 - w, 60 + i, w * 2, 1, '#e8d6a8'); } g.drawImage(leinwand(id), 18, 47, 96, 96);
  R(136, 48, 88, 34, '#8e2230'); R(138, 50, 84, 30, '#c8382e'); R(140, 52, 80, 1, '#ee8a78'); R(136, 82, 10, 6, '#6e1826'); R(214, 82, 10, 6, '#6e1826'); schrift(y, 148, 55, 4, '#fff4d0');
  const A = (trio || []).filter(q => q !== id).slice(0, 2); A.forEach((q, i) => { const x = 130 + i * 50; R(x + 2, 98, 46, 48, '#d8c494'); R(x, 96, 46, 48, '#fffaf0'); R(x, 96, 46, 1, '#c9a05a'); R(x, 143, 46, 1, '#c9a05a'); R(x, 96, 1, 48, '#c9a05a'); R(x + 45, 96, 1, 48, '#c9a05a'); g.globalAlpha = 0.5; g.drawImage(leinwand(q, 1), 2, 2, 44, 44, x + 1, 98, 44, 44); g.globalAlpha = 1; R(x + 18, 93, 10, 5, 'rgba(240,220,140,.85)'); });   // die beiden anderen Entwürfe als Skizze
  R(0, 157, 240, 3, '#c8382e'); return c; }
function album(y, id, wer, neu) { if (!window.ALBUM || !ALBUM.snap) return; const z = K().sz, t = nameS(id)[0], voll = neu && hatK(z).size === 12, txt = neu ? (X('k34_alb_titel', { y }) + ': ' + t + '. ').replace('!.', '!') + X(wer !== 'sp' ? 'k34_alb_fabrik' : pn('{name}').trim() ? 'k34_alb_wahl' : 'k34_alb_rat') + (wer === 'sp' ? '.' : '') + (voll ? ' ' + X('k34_alb_voll') : '') : X('k34_alb_neu', { y, t });
  ALBUM.snap('k34_sz_' + y, null, null, txt, { quelle: seite(y, id, z.y === y ? z.trio : []), mx: 120, my: 80, marke: t }); }

// ---------- Das neue Lieblingsstück in der Hand (bis zu vier Kinder, drei Tage) ----------
function requisit() { const PE = window.PEOPLE; if (!window.AKTART || !AKTART.ext || !PE || !PE.lookNow || !window.AKT || !PE.lookNow.k33) return false; if (PE.lookNow.k34) return true;
  const o = PE.lookNow, C = new WeakMap(), w = function (p) { const L = o.apply(this, arguments), s = S(), k = s && s.kraft34, T = k && k.sz && k.sz.trag; if (!L || !T || !(T.bis >= s.day) || p.st === 'in' || p.st === 'away' || L.__akt || !T.ids.includes(p.id) || demo()) return L;
    let m = C.get(p); if (m && m.L === L && m.a === T.id) return m.o; const q = Object.assign({}, L); Object.defineProperty(q, '__akt', { value: { prop: 'k34' + T.id, ph: 0, n: 1, old: false, season: 0, h3: 0 }, enumerable: false }); C.set(p, { L, a: T.id, o: q }); return q; };
  for (const k in o) w[k] = o[k]; w.k34 = 1; PE.lookNow = w; return true; }

// ====================== Tageswechsel, Anschluss ======================
function tag() { const s = S(), k = K(); if (!k || k.d === s.day) return; k.d = s.day; try { kaufTag(k); } catch (e) { console.warn('kraft34 kaufhaus', e); } try { spielTag(k); } catch (e) { console.warn('kraft34 spielzeug', e); } }
{ const o = GB.nachEco; GB.nachEco = function () { const r = o.apply(this, arguments); tag(); return r; }; }
const CSS = '.k34f{margin:4px 0 8px;padding:7px 9px 8px;border:2px solid #8a5a2a;border-radius:6px;background:linear-gradient(#fff4d8,#f7e2b4);color:#3a2412;box-shadow:inset 0 0 0 2px #fffaf0}#sheet .k34f p{margin:3px 0;font-size:15px;line-height:1.25;color:#3a2412;overflow-wrap:anywhere}#sheet .k34f strong{font-weight:400;color:#7a2230}.k34f b{display:block;font-weight:400;color:#7a2230;line-height:1.15}.k34f .k34t{font-size:18px}.k34f .k34k{font-size:16px;margin-top:6px;padding-top:6px;border-top:1px dashed #c9a05a}'
  + '.k34f img{display:block;image-rendering:pixelated}.k34j{display:flex;gap:9px;align-items:center}.k34j>img{flex:none;width:96px;height:96px;background:#fffaf0;border:2px solid #c9a05a;border-radius:4px}.k34j>div{min-width:0}'
  + '.k34w{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:5px 0}#sheet .k34w button,#sheet .k34g button{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0;margin:0;padding:4px 2px;border:2px solid #c9a05a;border-radius:5px;background:#fffaf0;color:#3a2412;box-shadow:0 2px 0 #b08a50;text-shadow:none;cursor:pointer}.k34w img{width:72px;height:72px;max-width:100%;object-fit:contain}#sheet .k34w span{font-size:14px;line-height:1.1;overflow-wrap:anywhere}#sheet .k34w button.on{border-color:#2f7a2a;background:#e6f5dc;box-shadow:0 2px 0 #2f7a2a}'
  + '.k34g{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;margin-top:5px}#sheet .k34g button{min-height:44px;padding:2px 0;background:#efe2c2;border-color:#d8c090;box-shadow:none}#sheet .k34g button.da{background:#fffaf0;border-color:#c9a05a}#sheet .k34g button.an{outline:2px solid #b8741a;outline-offset:0}.k34g img{width:48px;height:48px;max-width:100%;object-fit:contain}#sheet .k34g small{font-size:12px;line-height:1;color:#6a4c22}#sheet .k34f .k34d{min-height:38px;margin:6px 0 0}#sheet .k34f .k34d.mut{color:#7a5c38}'
  + '.kd-ch.k34b{display:grid;grid-template-columns:repeat(6,minmax(0,1fr))}.kd-ch.k34b button{grid-column:span 3}.kd-ch.k34b button.bild{grid-column:span 2;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:2px;padding:4px 3px;font-size:16px;line-height:1.05}.kd-ch.k34b img{width:72px;height:72px;image-rendering:pixelated;background:#fffaf0;border:1px solid #c9a05a;border-radius:3px}@media (max-height:480px){.kd-ch.k34b img{width:48px;height:48px}}';
function anschluss() { if (!window.G || !G.buildingInfo || !window.ui || !ui.statPh || !window.STORY || !STORY.readPost || !STORY._b33) return false;   // nach ballsaal33, damit der Brief zuerst hier landet
  if (!ui.statPh._k34) { const o = ui.statPh, w = function (b, col) { const h = o.apply(this, arguments); return !col && b && b.t === 'spielfabrik' && !b.closed ? h + safe(() => block(b), '') : h; }; for (const k in o) w[k] = o[k]; w._k34 = 1; ui.statPh = w; }
  if (!STORY._k34) { STORY._k34 = 1; const o = STORY.readPost; STORY.readPost = function (id) { if (lies(id)) return; return o.apply(this, arguments); }; }
  if (!document.getElementById('k34css')) { const c = document.createElement('style'); c.id = 'k34css'; c.textContent = CSS; document.head.appendChild(c); } K(); return requisit(); }
{ let n = 0; (function an() { if (!safe(anschluss, false) && ++n < 240) setTimeout(an, 250); })(); }
window.KRAFT34 = { abtName, monat, gilt, typen, rang, zaehl, kaufKarte, pakete, bild, KAT: KAT34, MAL, TXT, test: { K, tag, dreier, start, waehleAbt, waehleS, block, seite, album, lies, offen, ABT, get etage() { return ET; } } };
})();
