// Nebeltal '85 (aus Monster-Kurort 0.2) – Welt-Grafik: Materialien, kleine 3D-Modelle (als Iso-Sprites mit
// Grundfarbe, Normale, Tiefe, Glanz, Eigenleuchten) und das Bodenmaterial (Wiese, Pflaster, Feldweg, Wasser).
// Einheiten: 1 Kachel = 16 Einheiten in X und Y; Z = Höhe in Bildpunkten.
// Iso-Abbildung: sx = X - Y, sy = (X + Y) / 2 - Z, Tiefe D = X + Y + Z (größer = näher am Betrachter).
(() => {
'use strict';
const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 1013904223) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, s, o) { let t = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < (o || 4); i++) { t += a * vnoise(x * f, y * f, s + i * 17); n += a; a *= 0.5; f *= 2; } return t / n; }
const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const mulc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const SUN = (() => { const v = [-0.45, 0.55, 0.7], l = Math.hypot(...v); return v.map(a => a / l); })();

// ---------- Farben (linear) ----------
const C = {
  g1: lin('#2c4520'), g2: lin('#3d5c28'), g3: lin('#56762f'), gDry: lin('#6f7638'), gTip: lin('#7d9844'),
  fl: [lin('#ece6d4'), lin('#e8c548'), lin('#b8a0dc'), lin('#d45a4e'), lin('#f0f0f6')],
  st: [lin('#7a766c'), lin('#8e887b'), lin('#69655d'), lin('#86806f'), lin('#5f5c56'), lin('#757068')], mortar: lin('#35322b'),
  moss: lin('#4d602a'), moss2: lin('#5f7430'), dirt: lin('#6e5a42'), dirt2: lin('#574634'), peb: [lin('#8c867a'), lin('#a09a8e'), lin('#6e6a62')],
  water: lin('#0f2a2c'), water2: lin('#2d5048'), bank: lin('#4a3e2c'), reed: lin('#55682c'),
  plaster: lin('#cfc2a3'), plasterD: lin('#a39778'), beam: lin('#3e2c1f'), slate: lin('#3f454e'), slate2: lin('#4c5362'), slate3: lin('#34383f'),
  shin: lin('#6c4b32'), shin2: lin('#7f5c3d'), shin3: lin('#59402c'), wood: lin('#7a5a3e'), wood2: lin('#6a4c34'), woodD: lin('#4a3424'), gap: lin('#2a1f16'),
  blk: lin('#7c786f'), blk2: lin('#67635b'), crypt: lin('#8d8a82'), crypt2: lin('#76736b'), iron: lin('#2b2d32'), iron2: lin('#3c3f46'),
  copper: lin('#a2603a'), copper2: lin('#c07a4a'), mud: lin('#4b3626'), mud2: lin('#5e4532'), sand: lin('#a48d66'), sand2: lin('#8f7856'),
  straw: lin('#c4a65c'), pumpkin: lin('#d4721e'), pumpkin2: lin('#b55a14'), stem: lin('#4f5d24'), leaf: lin('#2f4c25'), leaf2: lin('#4a6c30'),
  soil: lin('#3e3024'), needle: lin('#1d3824'), needle2: lin('#2d5032'), needle3: lin('#47683a'), bark: lin('#3b2b1f'), bark2: lin('#2a2019'),
  rock: lin('#716d66'), rock2: lin('#5b5852'), gold: lin('#e0b448'), glass: lin('#2a2c2e'), dark: lin('#0d0d10'), rope: lin('#9a8456'),
  warm: lin('#ffad5e'), fire: lin('#ff8a38'), teal: lin('#4ad8c8'), cream: lin('#efe4c8'), cloth: lin('#8a2e24'), cloth2: lin('#3e5a7a'),
};

// ---------- Modell: 3D-Punkte werden in ein kleines Iso-Bild gestempelt ----------
let MK = 1;   // NAH: Bildpunkte je Welt-Punkt (1 = normal, 2 = Nah-Detail: dasselbe Modell doppelt so fein, js/nahdetail.js)
function Model(fw, fh, top) {
  const M = 26; top = top || 120; const K = this.K = MK;   // NAH
  this.fw = fw; this.fh = fh; this.W = ((fw + fh) * 16 + 2 * M) * K; this.H = ((fw + fh) * 8 + top + M) * K;   // NAH: × K
  this.ox = fh * 16 + M; this.oy = top;
  const N = this.W * this.H; if (K > 1) this.prim = new Uint8Array(N);   // NAH
  this.alb = new Float32Array(N * 3); this.nrm = new Float32Array(N * 3); this.emi = new Float32Array(N * 3);
  this.dep = new Float32Array(N).fill(-1e9); this.sp = new Float32Array(N); this.sh = new Float32Array(N); this.wet = new Float32Array(N); if (RUHE.an) this.tp = new Uint8Array(N);   /* 57-KANTE: 1 = Schrift (bleibt beim Aufräumen unberührt) */
  this.hw = fw * 8 + 32; this.hh = fh * 8 + 32; this.hmap = new Float32Array(this.hw * this.hh);
  this.lights = []; this.smoke = []; this.fogE = []; this.steam = []; this.tx = 0; this.ty = 0;
  this.o = { c: null, sp: 0, sh: 8, e: null, dn: null, skip: false, wet: 0, bias: 0, noH: false, fine: false }; if (K > 2 || RUHE.an) this.o.m = this; this.h5 = K > 2 ? 1 / K : 0.5;   // FEIN: h5 = Abtastschritt für direkte Schleifen. HD: fine = Punkt ohne Lückenfüller
}
const MP = Model.prototype;
// Aufstockung: Alles oberhalb der Schnitthöhe zc rückt um dh nach oben, die Wand an der Schnitthöhe wird als neues Band hochgezogen
// (unten/oben ein Zierstreifen, ab 5 Einheiten Höhe mit eigenen Fenstern, die nachts wie alle Fenster leuchten).
function storeyBand(m, st, X, Y, nx, ny, nz) { const o = m.o, c0 = o.c, e0 = o.e, sp0 = o.sp, dn0 = o.dn, wallp = Math.abs(nz) < 0.1 && (ny > 0.9 || nx > 0.9), a = ny > 0.9 ? X - st.x0 : st.y1 - Y, wz0 = st.dh >= 7 ? 2 : 1.5, wz1 = st.dh - 1.5, pa = ((a - 2.4) % 6.2 + 6.2) % 6.2;
  o.dn = null;
  const sf = m.K > 2 && m.hs ? 1 / m.K : 0.5;   // FEIN
  for (let k = sf; k <= st.dh + 1e-6; k += sf) { o.c = c0; o.e = e0; o.sp = sp0;
    if (wallp && !e0) { if (k <= 0.5 || k > st.dh - 0.5) o.c = st.trim; else if (st.dh >= 5 && a > 1.6 && pa < 3.6 && k >= wz0 && k <= wz1) { const fr = m.K > 1 ? (pa < 0.5 || pa >= 3.1 || k < wz0 + 0.5 || k > wz1 - 0.5 || (pa >= 1.6 && pa < 2.1)) : (pa < 0.8 || pa >= 2.9 || k < wz0 + 0.6 || k > wz1 - 0.6); if (fr) o.c = st.fr; else { o.c = k > (wz0 + wz1) / 2 ? st.g1 : st.g2; o.sp = 0.9; o.e = st.lit(Math.floor((a - 2.4) / 6.2), ny > 0.9); } } }
    m.put(X, Y, st.zc + k, nx, ny, nz); }
  o.c = c0; o.e = e0; o.sp = sp0; o.dn = dn0; }
const TRIM = lin('#e6dcc2'), GUT = lin('#c4cace'), GUT2 = lin('#8e989e');   // Windbrett am Giebel, Dachrinne
/* 36-GRAFIK: Teil-Schalter für alles, was in die Modelle gebacken wird. Im Spiel fragt er G36.teile; im Bau-Thread (js/hdworker.js, ohne G36) steht die Liste in der Adresse
   des Threads (&g36t=…, setzt render.js) – so rechnen beide dasselbe. */
const T36 = (() => { const m = /[?&]g36t=([a-z,]*)/.exec((self.location && self.location.search) || ''), L = m ? m[1].split(',') : null; return n => (n === 'mglanz' ? (self.G36 ? !!self.GRAFIK36 : L ? L.some(Boolean) : true) /* Glanz an Modellen: fest eingebaut, sobald die neue Grafik läuft */ : self.G36 ? !!(self.GRAFIK36 && self.G36.teile[n]) : L ? L.includes(n) : n !== 'glanz'); })();
/* 36-GRAFIK Glanz b): fester Sonnen-Glanz, beim Bauen des Modells in die Farbe gerechnet (0 ms je Bild, alle Darstellungswege gleich). Zwei klare Stufen, kein Verlauf.
   Runde und gewellte glänzende Flächen (Rohre, Tanks, Kugeln, Wellblech) bekommen den Glanzstreifen hier; Kanten glänzender Kästen (Autolack, Schilder, Chrom) in glanzKanten(). */
const GH = [0, 0, 1]; let GHk = '';
function glanzPunkt(o, nx, ny, nz) { const k = SUN[0] + ',' + SUN[1]; if (k !== GHk) { GHk = k; const a = SUN[0] + 0.57735, b = SUN[1] + 0.57735, c = SUN[2] + 0.57735, l = Math.hypot(a, b, c); GH[0] = a / l; GH[1] = b / l; GH[2] = c / l; }
  const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, d = (nx * GH[0] + ny * GH[1] + nz * GH[2]) / l; if (d < 0.93) return;
  const q = RUHE.an ? (d > 0.972 ? 0.42 : 0.2) /* 57-RUHE: sonst sind ganze Dachflächen weiß */ : d > 0.972 ? 0.85 : 0.4, m = q * Math.min(1, o.sp + 0.35), c = o.c; o.c = [c[0] + (1.05 - c[0]) * m, c[1] + (1.02 - c[1]) * m, c[2] + (0.95 - c[2]) * m]; }
MP.reset = function () { const o = this.o; o.ng = false; o.txt = 0; if (this.gz === undefined) this.gz = T36('mglanz'); o.sp = 0.05; o.sh = 8; o.e = null; o.dn = null; o.skip = false; o.wet = 0; o.bias = 0; o.noH = false; o.fine = false; return o; };
MP.put = function (X, Y, Z, nx, ny, nz) {
  const o = this.o; if (o.skip) return; X += this.tx; Y += this.ty;
  const st = this.st; if (st && !st.busy && X >= st.x0 && X <= st.x1 && Y >= st.y0 && Y <= st.y1) { if (Z > st.zc) Z += st.dh; else if (Z > st.zc - (this.K > 2 && this.hs ? 1 / this.K : 0.5)) { st.busy = 1; storeyBand(this, st, X - this.tx, Y - this.ty, nx, ny, nz); st.busy = 0; } }   // Aufstockung (Ausbaustufen)
  let vorn = 0; if (o.dn && !this.fr) { if (this.K > 2) { const r = this.rot, q = (r === 1 ? nx - ny : r === 2 ? -nx - ny : r === 3 ? ny - nx : nx + ny) + nz; vorn = q >= -0.15 * Math.sqrt(nx * nx + ny * ny + nz * nz); }   /* FEIN: Ob ein Punkt sichtbar ist, entscheidet die echte Fläche, nicht die gestörte Normale (sonst Löcher im Fels) */ if (!RUHE.an) { nx += o.dn[0]; ny += o.dn[1]; nz += o.dn[2]; } /* 57-RUHE: Licht je Fläche, keine gestörte Neigung */ }
  const rc = this.rec; if (rc) {   /* Mess-Durchgang für gedrehte Ansichten: Höhenfeld (halbe Pixel) + Farben der Vorderwände merken */
    const i = Math.round(X * 2) + RO, j = Math.round(Y * 2) + RO; if (i < 0 || j < 0 || i >= rc.n || j >= rc.n) return;
    if (Z > 0.3 && !o.noH) { const k = j * rc.n + i; if (Z > rc.hf[k]) rc.hf[k] = Z; if (rc.hw && !this.rd && Z > rc.hw[k]) rc.hw[k] = Z; } if (this.rd) return;   /* FEIN: runde Bauteile (rd) werden rundum gezeichnet und brauchen keine Rückwand */
    if (Math.abs(nz) < 0.1 && (ny > 0.9 || nx > 0.9)) { const yw = ny > 0.9, mp = yw ? rc.wy : rc.wx, key = (yw ? i : j) * 4096 + Math.round(Z * 2), pos = yw ? Y : X, pr = (o.e ? 4 : 0) + o.bias; let a = mp.get(key); if (!a) mp.set(key, a = []); let e = a.find(q => Math.abs(q.p - pos) < 0.3); if (!e) a.push(e = { p: pos, pr: 99 }); if (pr < e.pr) { e.pr = pr; e.c = o.c; e.sp = o.sp; e.sh = o.sh; } }
    return; }
  const rt = this.rot; if (rt) { const A = this.FA, B = this.FB; let q; if (rt === 1) { q = X; X = B - Y; Y = q; q = nx; nx = -ny; ny = q; } else if (rt === 2) { X = A - X; Y = B - Y; nx = -nx; ny = -ny; } else { q = X; X = Y; Y = A - q; q = nx; nx = ny; ny = -q; } }   /* gedrehte Ansicht */
  if (this.gz && o.sp >= 0.45 && !o.e && o.wet < 0.1 && !o.ng) glanzPunkt(o, nx, ny, nz);   /* 36-GRAFIK Glanz */
  if (this.K > 2) { const q = nx * nx + ny * ny + nz * nz; if (q !== 1) { const l = Math.sqrt(q) || 1; nx /= l; ny /= l; nz /= l; } if (nx + ny + nz < -0.15 && !vorn) return; return this.putF(X, Y, Z, nx, ny, nz); }   // FEIN: Maßstab 4
  const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  if (nx + ny + nz < -0.15) return;
  if (this.K > 1) return this.putK(X, Y, Z, nx, ny, nz);   // NAH: feines Bild (Punkt + Lückenfüller)
  const sx = Math.round(this.ox + X - Y), sy = Math.round(this.oy + (X + Y) / 2 - Z);
  if (sx < 0 || sy < 0 || sx >= this.W || sy >= this.H) return;
  const i = sy * this.W + sx, d = X + Y + Z + o.bias;
  if (d < this.dep[i]) return;
  this.dep[i] = d; const j = i * 3, c = o.c;
  this.alb[j] = c[0]; this.alb[j + 1] = c[1]; this.alb[j + 2] = c[2];
  this.nrm[j] = nx; this.nrm[j + 1] = ny; this.nrm[j + 2] = nz;
  const e = o.e; this.emi[j] = e ? e[0] : 0; this.emi[j + 1] = e ? e[1] : 0; this.emi[j + 2] = e ? e[2] : 0;
  this.sp[i] = o.sp; this.sh[i] = o.sh; this.wet[i] = o.wet; if (this.tp) this.tp[i] = o.txt;
  if (Z > 0.6 && !o.noH) { const cx = Math.floor(X / 2) + 16, cy = Math.floor(Y / 2) + 16; if (cx >= 0 && cy >= 0 && cx < this.hw && cy < this.hh) { const k = cy * this.hw + cx; if (Z > this.hmap[k]) this.hmap[k] = Z; } }
};
// NAH/HD: wie put, aber K× so fein. Der Punkt selbst hat Vorrang; die Nachbarn rechts/unten füllen nur Lücken (steile Dächer, Rundungen), damit das
// feine Bild geschlossen bleibt. HD: Der Lückenfüller bekommt die Tiefe, die DIESELBE Fläche einen Bildpunkt weiter hätte (aus der Normale) – so
// überschreibt er keine Nachbarn derselben Wand mehr (früher: verschmierte rechte Wände, zugelaufene 1-Punkt-Lücken). Ebene, dicht abgetastete
// Flächen (wallY/wallX/top, this.ex) und feine Bauteile (o.fine) setzen genau einen Bildpunkt.
MP.putK = function (X, Y, Z, nx, ny, nz) {
  const o = this.o, K = this.K, W = this.W, sx = Math.floor(K * (this.ox + X - Y) + K / 2), sy = Math.floor(K * (this.oy + (X + Y) / 2 - Z) + K / 2), d = X + Y + Z + o.bias, c = o.c, e = o.e, pr = this.prim, one = o.fine || this.ex > 0;
  let dR = 0, dD = 0; if (!one) { const sm = nx + ny + nz; if (sm > 0.25) { dR = -1.5 * (nx - ny) / (sm * K); dD = (3 * nz / sm - 1) / K; dR = dR > 1.2 ? 1.2 : dR < -1.2 ? -1.2 : dR; dD = dD > 1.2 ? 1.2 : dD < -1.2 ? -1.2 : dD; } }
  for (let q = 0; q < (one ? 1 : 4); q++) { const x = sx + (q & 1), y = sy + (q >> 1); if (x < 0 || y < 0 || x >= W || y >= this.H) continue; const i = y * W + x; let dq = d;
    if (q === 0) { if (pr[i] ? d < this.dep[i] : d < this.dep[i] - 0.8) continue; pr[i] = 1; } else { dq = d + (q & 1) * dR + (q >> 1) * dD; if (dq <= this.dep[i] + (pr[i] ? 0.8 : 0)) continue; pr[i] = 0; }
    this.dep[i] = dq; const j = i * 3; this.alb[j] = c[0]; this.alb[j + 1] = c[1]; this.alb[j + 2] = c[2]; this.nrm[j] = nx; this.nrm[j + 1] = ny; this.nrm[j + 2] = nz;
    this.emi[j] = e ? e[0] : 0; this.emi[j + 1] = e ? e[1] : 0; this.emi[j + 2] = e ? e[2] : 0; this.sp[i] = o.sp; this.sh[i] = o.sh; this.wet[i] = o.wet; if (this.tp) this.tp[i] = o.txt; }
  if (Z > 0.6 && !o.noH) { const cx = Math.floor(X / 2) + 16, cy = Math.floor(Y / 2) + 16; if (cx >= 0 && cy >= 0 && cx < this.hw && cy < this.hh) { const k = cy * this.hw + cx; if (Z > this.hmap[k]) this.hmap[k] = Z; } }
};
// FEIN >> Maßstab 4 (K > 2). Zwei Arten von Punkten:
//  hs > 0: Die Grundbauteile tasten selbst mit Schritt 1/K ab. Ebene Raster (ex > 0) setzen genau 1 Bildpunkt, Rundungen und Dächer dazu 3 Lückenfüller.
//  hs = 0: Punkte aus alten Schleifen mit Schritt 0,5. Sie füllen einen Block K/2 × K/2 (= derselbe Fleck wie bei K = 2) mit der Tiefe, die dieselbe
//          Fläche dort hätte; runde/schräge Teile bekommen darüber hinaus Lückenfüller, feine Teile (o.fine) nicht – sie werden also nie dicker.
//  Rang im Bild (prim): 1 = echter Punkt, 2 = Block, 0 = Lückenfüller.
MP.putF = function (X, Y, Z, nx, ny, nz) {
  const o = this.o, K = this.K, W = this.W, qx0 = K * (this.ox + X - Y) + K / 2 + 0.004, qy0 = K * (this.oy + (X + Y) / 2 - Z) + K / 2 + 0.004, sx = Math.floor(qx0), sy = Math.floor(qy0), pr = this.prim, hs = this.hs > 0, one = hs ? this.ex > 0 : (o.fine || this.ex > 0), B = hs ? 1 : K >> 1, N = one ? B : hs ? 2 : K;
  let dR = 0, dD = 0, d = X + Y + Z + o.bias; { const sm = nx + ny + nz; if (sm > 0.25) { dR = -1.5 * (nx - ny) / (sm * K); dD = (3 * nz / sm - 1) / K; dR = dR > 1.2 ? 1.2 : dR < -1.2 ? -1.2 : dR; dD = dD > 1.2 ? 1.2 : dD < -1.2 ? -1.2 : dD; } }
  const steil = nx + ny + nz <= 0.75; if (!steil) d += (sx + 0.5 - qx0) * dR + (sy + 0.5 - qy0) * dD;   // Tiefe genau in der Punktmitte: aufeinanderliegende Flächen (Fußmatte auf Pflaster) flimmern nicht
  let xf = 0; const rk = this.rk; if (rk && !(this.st && this.st.busy)) { const ex = (sx + 0.5 - qx0) / K, ey = (sy + 0.5 - qy0) / K; let u, v;   // liegt die Punktmitte in der Fläche?
    if (rk.d) { const a = ex / 2 + ey, b = ey - ex / 2, r = rk.s; const du = r === 0 ? a : r === 1 ? b : r === 2 ? -a : -b, dv = r === 0 ? b : r === 1 ? -a : r === 2 ? -b : a; u = rk.u + (rk.g ? dv : du); v = rk.v + (rk.g ? du : dv); } else { u = rk.u + (rk.g ? -ex : ex); v = rk.v + ex * rk.s - ey; }
    const g = rk.d ? -6e-3 : 6e-3; let l = u < -g, t = v < -g, r = u > rk.w + g, b = v > rk.h + g; if (rk.g) { let q = l; if (rk.d) { l = t; t = q; q = r; r = b; b = q; } else { l = r; r = q; } }   /* genau auf der Kante: gehört der Wand */ if (l || t || r || b) { if (!rk.f) return; if (rk.d ? (rk.s < 2 ? l : r) || (rk.s === 0 || rk.s === 3 ? t : b) : l || b) return; xf = 1; } }   // Füller nur zum Betrachter hin (rechts/unten)
  if (xf) {   // Randstreifen: füllt nur, wo nichts Gleichwertiges steht
    if (sx < 0 || sy < 0 || sx >= W || sy >= this.H) return; const i = sy * W + sx; const j = i * 3; if (d <= this.dep[i] + (this.dep[i] > -1e8 && nx * this.nrm[j] + ny * this.nrm[j + 1] + nz * this.nrm[j + 2] > 0.9 ? 0.05 : pr[i] || nz > 0.9 ? 2.5 : 0.4)) return; pr[i] = 0; this.setF(i, d, nx, ny, nz); return; }
  for (let qy = 0; qy < N; qy++) for (let qx = 0; qx < N; qx++) { const x = sx + qx, y = sy + qy; if (x < 0 || y < 0 || x >= W || y >= this.H) continue; const i = y * W + x, p = pr[i], old = this.dep[i], zz = qx * dR + qy * dD, dq = d + (steil && zz > 0.3 ? 0.3 : zz);
    if (qx + qy === 0) { if (p === 1 ? d < old - 1e-3 : p === 2 ? d < old - 0.1 : d < old - 0.25) continue; pr[i] = 1; }
    else if (qx < B && qy < B) { if (p === 1 ? dq <= old + 0.012 : p === 2 ? dq < old - 0.02 : dq < old - 0.25) continue; pr[i] = 2; }
    else if (hs) { if (p === 1 ? dq <= old + 0.012 : p === 2 ? dq < old - 0.02 : dq < old - 0.25) continue; pr[i] = 2; }
    else { if (dq <= old + (p ? 0.4 : 0)) continue; pr[i] = 0; }
    this.setF(i, dq, nx, ny, nz); }
  if (Z > 0.6 && !o.noH) { const cx = Math.floor(X / 2) + 16, cy = Math.floor(Y / 2) + 16; if (cx >= 0 && cy >= 0 && cx < this.hw && cy < this.hh) { const k = cy * this.hw + cx; if (Z > this.hmap[k]) this.hmap[k] = Z; } }
};
MP.setF = function (i, d, nx, ny, nz) { const o = this.o, c = o.c, e = o.e, j = i * 3; this.dep[i] = d; this.alb[j] = c[0]; this.alb[j + 1] = c[1]; this.alb[j + 2] = c[2]; this.nrm[j] = nx; this.nrm[j + 1] = ny; this.nrm[j + 2] = nz;
  this.emi[j] = e ? e[0] : 0; this.emi[j + 1] = e ? e[1] : 0; this.emi[j + 2] = e ? e[2] : 0; this.sp[i] = o.sp; this.sh[i] = o.sh; this.wet[i] = o.wet; if (this.tp) this.tp[i] = o.txt; };
// Schritt der Grundbauteile: halb = 0,5 (K 1/2) bzw. 1/K. hsOn/hsOff klammern alles ein, was mit diesem Schritt abtastet.
MP.hsOn = function () { this.hs = (this.hs || 0) + 1; return 1 / this.K; };
MP.hsOff = function () { this.hs--; };
// Ebenes Rechteck wie auf der Grafikkarte: Ein Bildpunkt gehört genau dann zur Fläche, wenn seine Mitte darin liegt (Prüfung über rk in putF). So stoßen Wände und
// Deckflächen an gemeinsamen Kanten lückenlos und ohne Zackenmuster aneinander. Was bei K = 2 darüber hinaus noch bedeckt war (dort zählt der letzte
// Punkt voll: halber Schritt rechts/unten), wird nur als Füller gesetzt. Bilder auf der Wand (o.bias > 0,1) behalten genau ihr HD-Raster.
// Damit Ränder links/rechts und oben/unten gleich breit werden, bekommt die zweite Hälfte ihre Koordinate einen Punkt zurückversetzt (roh = 1: ohne, für Schrift).
// wand: f 'y' (+Y) | 'x' (+X) | 'b' (−Y) | 'l' (−X); mat(o, u, v, X, Y, Z, f), u läuft im Bild von links nach rechts
MP.wand = function (f, p, a0, a1, z0, z1, mat, bias, roh) { if (a1 < a0 - 1e-6 || z1 < z0 - 1e-6 || this.weg(f === 'x' ? 1 : f === 'l' ? -1 : 0, f === 'y' ? 1 : f === 'b' ? -1 : 0, 0)) return;   // abgewandte Wände gar nicht erst rechnen
  const st = this.hsOn(), w = a1 - a0, h = z1 - z0, N = 2 * (Math.floor(w * 2 + 1e-5) + 1), M = 2 * (Math.floor(h * 2 + 1e-5) + 1), ya = f === 'y' || f === 'b', vor = f === 'y' || f === 'l', nx = f === 'x' ? 1 : f === 'l' ? -1 : 0, ny = f === 'y' ? 1 : f === 'b' ? -1 : 0, u00 = vor ? 0 : w - (N - 2) * st, c = roh ? 1e9 : N / 2, cv = roh ? 1e9 : M / 2;
  const r = this.rot | 0, gs = this.gesp | 0, gx = gs ? ny : nx, gy = gs ? nx : ny, ln = r === 0 ? gy : r === 1 ? gx : r === 2 ? -gy : -gx, rk = { d: 0, g: gs, s: ln > 0 ? 0.5 : -0.5, u: 0, v: 0, w, h, f: 0 }; this.ex = (this.ex || 0) + 1;
  for (let i = -1; i <= N + 1; i++) { const ki = i < 0 ? 0 : i >= N ? N - 1 : i, ua = u00 + i * st, uk = u00 + ki * st, u = Math.max(0, ki >= c ? uk - st : uk), a = vor ? a0 + ua : a1 - ua, am = vor ? a0 + u : a1 - u;
    for (let j = -1; j <= M + 1; j++) { const kj = j < 0 ? 0 : j >= M ? M - 1 : j, v = (kj >= cv ? kj - 1 : kj) * st, Z = z0 + (j - 1) * st; if (ya ? this.zu(a, p, Z) : this.zu(p, a, Z)) continue; const o = this.reset(), innen = i === ki && j === kj; if (bias) o.bias = bias; if (ya) mat(o, u, v, am, p, z0 + v, f); else mat(o, u, v, p, am, z0 + v, f); if (o.skip) continue;
      if (o.bias > 0.1) { if (!innen) continue; } else { rk.u = ua; rk.v = Z - z0; rk.f = innen; this.rk = rk; } if (ya) this.put(a, p, Z, nx, ny, 0); else this.put(p, a, Z, nx, ny, 0); this.rk = null; } }
  this.ex--; this.hsOff(); };
MP.deck = function (x0, y0, x1, y1, z, mat) { if (x1 < x0 - 1e-6 || y1 < y0 - 1e-6) return;
  const st = this.hsOn(), w = x1 - x0, h = y1 - y0, N = 2 * (Math.floor(w * 2 + 1e-5) + 1), M = 2 * (Math.floor(h * 2 + 1e-5) + 1), rk = { d: 1, g: this.gesp | 0, s: this.rot | 0, u: 0, v: 0, w, h, f: 0 }; this.ex = (this.ex || 0) + 1;
  for (let j = -1; j <= M + 1; j++) for (let i = -1; i <= N + 1; i++) { const ki = i < 0 ? 0 : i >= N ? N - 1 : i, kj = j < 0 ? 0 : j >= M ? M - 1 : j, u = (ki >= N / 2 ? ki - 1 : ki) * st, v = (kj >= M / 2 ? kj - 1 : kj) * st; if (this.zu(x0 + i * st, y0 + j * st, z)) continue; const o = this.reset(), innen = i === ki && j === kj; mat(o, u, v, x0 + ki * st, y0 + kj * st, z, 'z'); if (o.skip) continue;
    if (o.bias > 0.1) { if (!innen) continue; } else { rk.u = i * st; rk.v = j * st; rk.f = innen; this.rk = rk; } this.put(x0 + i * st, y0 + j * st, z, 0, 0, 1); this.rk = null; }
  this.ex--; this.hsOff(); };
// Mess-Durchgang bei K > 2: Farben der Vorderwände in Schritten von 0,25 merken, daraus füllt backFill die Rückwände genauso fein
MP.recFein = function (f, p, a0, a1, z0, z1, mat) { const rc = this.rec, ya = f === 'y', mp = rc[ya ? 'fy' : 'fx'] || (rc[ya ? 'fy' : 'fx'] = new Map()), ta = ya ? this.tx : this.ty, tp = p + (ya ? this.ty : this.tx), st = this.st;
  for (let a = a0; a <= a1 + 0.2501; a += 0.25) for (let Z = Math.max(z0, 0); Z <= z1 + 0.2501; Z += 0.25) { const o = this.reset(), am = Math.min(a, a1), zm = Math.min(Z, z1); if (ya) mat(o, am - a0, zm - z0, am, p, zm, 'y'); else mat(o, a1 - am, zm - z0, p, am, zm, 'x'); if (o.skip) continue;
    const X = (ya ? a : p) + this.tx, Y = (ya ? p : a) + this.ty; let z = Z; if (st && !st.busy && X >= st.x0 && X <= st.x1 && Y >= st.y0 && Y <= st.y1 && Z > st.zc) z += st.dh;
    const key = Math.floor((a + ta) * 4 + 4096.01) * 4096 + Math.floor(z * 4 + 0.01), pr = (o.e ? 4 : 0) + o.bias; let l = mp.get(key); if (!l) mp.set(key, l = []); let e = null; for (const q of l) if (Math.abs(q.p - tp) < 0.3) { e = q; break; } if (!e) l.push(e = { p: tp, pr: 99 }); if (pr < e.pr) { e.pr = pr; e.c = o.c; } } };
// Kreisdeckel (cyl) punktgenau, runder Rand; weg: zeigt die Fläche vom Betrachter weg? (spart Material-Rechnung)
MP.kreis = function (cx, cy, r, z, cap) { const st = 1 / this.K, n = Math.floor(r / st + 1e-6); this.ex = (this.ex || 0) + 1; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const X = i * st, Y = j * st; if (X * X + Y * Y > r * r) continue; const o = this.reset(); cap(o, X, Y, cx + X, cy + Y, z); this.put(cx + X, cy + Y, z, 0, 0, 1); } this.ex--; };
MP.weg = function (nx, ny, nz) { if (this.rec) return false; if (this.gesp) { const q = nx; nx = ny; ny = q; } const r = this.rot, s = r === 1 ? nx - ny : r === 2 ? -nx - ny : r === 3 ? ny - nx : nx + ny; return s + nz < -0.95 * (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); };
// Steht an dieser Stelle schon etwas, das deutlich näher am Betrachter ist? Dann braucht das Material nicht gerechnet zu werden (3,6 = größter o.bias + Reserve)
// gesp = 1: Das Segment wird gerade an der Diagonalen gespiegelt gezeichnet (Stadionecke, art-sport eckBau) – Sichtprüfung und Raster spiegeln mit
MP.zu = function (X, Y, Z) { if (this.st || this.rec) return false; if (this.gesp) { const q = X; X = Y; Y = q; } X += this.tx; Y += this.ty; const r = this.rot; let q; if (r === 1) { q = X; X = this.FB - Y; Y = q; } else if (r === 2) { X = this.FA - X; Y = this.FB - Y; } else if (r === 3) { q = X; X = Y; Y = this.FA - q; }
  const K = this.K, x = Math.floor(K * (this.ox + X - Y) + K / 2 + 0.004), y = Math.floor(K * (this.oy + (X + Y) / 2 - Z) + K / 2 + 0.004); if (x < 0 || y < 0 || x >= this.W || y >= this.H) return true; const i = y * this.W + x; return this.prim[i] === 1 && this.dep[i] > X + Y + Z + 3.6; };
// << FEIN
// HD: Dächer über einer Aufstockung. Im normalen Bild bleibt der Dachrand, der über den Aufstockungs-Kasten hinausragt (Überstand, Traufe), an der
// alten Höhe stehen. ownRoof: Gehört dieses Dach zum aufgestockten Körper? putE: Dann wandert JEDER seiner Punkte mit nach oben.
MP.ownRoof = function (x0, y0, x1, y1, zb) { const st = this.st; if (!st || st.busy || this.K < 2) return false; const cx = (x0 + x1) / 2 + this.tx, cy = (y0 + y1) / 2 + this.ty; return zb >= st.zc && cx >= st.x0 && cx <= st.x1 && cy >= st.y0 && cy <= st.y1; };
MP.putE = function (X, Y, Z, nx, ny, nz, own) { const st = this.st; if (own && st && !st.busy) { const x = X + this.tx, y = Y + this.ty; if (!(Z > st.zc && x >= st.x0 && x <= st.x1 && y >= st.y0 && y <= st.y1)) { st.busy = 1; this.put(X, Y, Z + st.dh, nx, ny, nz); st.busy = 0; return; } } this.put(X, Y, Z, nx, ny, nz); };
// HD: Abstand zwischen dem, was an dieser Stelle schon im Bild steht, und dem Punkt (0 = genau diese Fläche ist dort schon gezeichnet)
MP.probe = function (X, Y, Z) { X += this.tx; Y += this.ty; const st = this.st; if (st && X >= st.x0 && X <= st.x1 && Y >= st.y0 && Y <= st.y1 && Z > st.zc) Z += st.dh;
  const rt = this.rot; if (rt) { const A = this.FA, B = this.FB; let q; if (rt === 1) { q = X; X = B - Y; Y = q; } else if (rt === 2) { X = A - X; Y = B - Y; } else { q = X; X = Y; Y = A - q; } }
  const K = this.K, sx = Math.floor(K * (this.ox + X - Y) + K / 2), sy = Math.floor(K * (this.oy + (X + Y) / 2 - Z) + K / 2); if (this.rec || sx < 0 || sy < 0 || sx >= this.W || sy >= this.H) return 1e9; return this.dep[sy * this.W + sx] - (X + Y + Z); };
// Flächen: mat(o, u, v, X, Y, Z) füllt o
// 57-KANTE: normales Bild – Bänder auf Wänden (Sockel, Fugen, Gesims) sind immer ganze Punkte hoch, sonst zerfallen sie auf der 2:1-Schräge zu Strichen
function stufe1(v, h) { return v > h - 1 + 1e-6 ? h : Math.floor(v + 1e-6) + 0.25; }
MP.wallY = function (y, x0, x1, z0, z1, mat) { if (this.K > 2) return this.wand('y', y, x0, x1, z0, z1, mat); const kl = RUHE.an && this.K === 1; if (this.fr & 1) this.recFein('y', y, x0, x1, z0, z1, mat); const hd = this.K > 1; if (hd) this.ex = (this.ex || 0) + 1; for (let X = x0; X <= x1 + 1e-6; X += 0.5) for (let Z = z0; Z <= z1 + 1e-6; Z += 0.5) { const o = this.reset(), q = kl ? stufe1(Z - z0, z1 - z0) : Z - z0; mat(o, X - x0, q, X, y, z0 + q, 'y'); this.put(X, y, Z, 0, 1, 0); } if (hd) this.ex--; };
MP.wallX = function (x, y0, y1, z0, z1, mat) { if (this.K > 2) return this.wand('x', x, y0, y1, z0, z1, mat); const kl = RUHE.an && this.K === 1; if (this.fr & 2) this.recFein('x', x, y0, y1, z0, z1, mat); const hd = this.K > 1; if (hd) this.ex = (this.ex || 0) + 1; for (let Y = y0; Y <= y1 + 1e-6; Y += 0.5) for (let Z = z0; Z <= z1 + 1e-6; Z += 0.5) { const o = this.reset(), q = kl ? stufe1(Z - z0, z1 - z0) : Z - z0; mat(o, y1 - Y, q, x, Y, z0 + q, 'x'); this.put(x, Y, Z, 1, 0, 0); } if (hd) this.ex--; };
MP.top = function (x0, y0, x1, y1, z, mat) { if (this.K > 2) return this.deck(x0, y0, x1, y1, z, mat); const hd = this.K > 1; if (hd) this.ex = (this.ex || 0) + 1; for (let Y = y0; Y <= y1 + 1e-6; Y += 0.5) for (let X = x0; X <= x1 + 1e-6; X += 0.5) { const o = this.reset(); mat(o, X - x0, Y - y0, X, Y, z, 'z'); this.put(X, Y, z, 0, 0, 1); } if (hd) this.ex--; };
MP.box = function (x0, y0, z0, x1, y1, z1, side, top) { this.wallX(x1, y0, y1, z0, z1, side); this.wallY(y1, x0, x1, z0, z1, side); this.top(x0, y0, x1, y1, z1, top || side); };
// Satteldach, First entlang X (Vorderseite zeigt nach +Y)
MP.roofX = function (x0, y0, x1, y1, zb, rise, ov, mat, gable) {
  const ym = (y0 + y1) / 2, hw = (y1 - y0) / 2, s = rise / hw, L = Math.sqrt(1 + s * s), hd = this.K > 1, fn = this.K > 2, ST = fn ? this.hsOn() : 0.5, dS = hd ? ST * 0.5 : 0.5, pe = hd ? 'putE' : 'put', own = hd && this.ownRoof(x0, y0, x1, y1, zb);   // HD: Dachfläche doppelt so dicht, Firstziegel einzeln, Rinne mit Fallrohr
  if (gable) for (let Y = y0; Y <= y1; Y += ST) { const zt = zb + rise * (1 - Math.abs(Y - ym) / hw); for (let Z = zb; Z <= (fn ? zt - 0.5 : zt); Z += ST) { const o = this.reset(); gable(o, y1 - Y, Z - zb, x1, Y, Z, 'x'); this.put(x1, Y, Z, 1, 0, 0); } }
  for (let Y = y0 - ov; Y <= y1 + ov + 1e-6; Y += dS) {
    const k = Math.abs(Y - ym) / hw, Z = zb + rise * (1 - k), front = Y >= ym;
    for (let X = x0 - ov; X <= x1 + ov + 1e-6; X += ST) { const o = this.reset(); mat(o, Math.abs(Y - ym) * L, X - x0 + ov, X, Y, Z, front ? 'f' : 'b'); o.bias = 0.3; if (Y < y0 || Y > y1 || X < x0 || X > x1) o.noH = true; this[pe](X, Y, Z, 0, front ? s : -s, 1, own); }
    // Ortgang (Kante an der +X-Seite)
    for (let t = fn ? ST : 0; t <= 1.5; t += ST) { const o = this.reset(); mat(o, 0, 0, x1 + ov, Y, Z - t, 'e'); o.c = hd ? TRIM : t < 0.9 ? mulc(o.c, 0.55) : TRIM; o.bias = 0.3; o.fine = hd; o.noH = true; this[pe](x1 + ov, Y, Z - t, 1, 0, 0.2, own); }   /* HD: sauberes Windbrett direkt unter den Ziegeln */
  }
  // Traufkante vorne mit Dachrinne
  const ze = zb - rise * ov / hw;
  for (let X = x0 - ov; X <= x1 + ov; X += ST) for (let t = 0; t <= (hd ? 0.5 : 1.5); t += ST) { const o = this.reset(); mat(o, 0, 0, X, y1 + ov, ze - t, 'e'); if (t < 0.9) o.c = mulc(o.c, 0.5); else { o.c = t > 1.2 ? GUT2 : GUT; o.sp = 0.4; o.sh = 24; } o.bias = 0.3; o.noH = true; this[pe](X, y1 + ov, ze - t, 0, 1, 0.2, own); }
  for (let X = x0 - ov; X <= x1 + ov; X += ST) for (const dy of (fn ? [-0.5, -0.25, 0, 0.25, 0.5] : [0, 0.5])) { const o = this.reset(); mat(o, 0.9, X - x0 + ov, X, ym, zb + rise, 'f'); o.c = mulc(o.c, hd ? ((((X - x0 + ov) % 3) + 3) % 3 < (fn ? 0.25 : 0.5) ? 0.7 : dy ? 1.15 : 1.4) : dy ? 1.22 : 1.38); o.bias = 0.5; o.noH = true; this[pe](X, ym + dy, zb + rise + (dy < 0 ? 0.4 + dy * 0.7 : 0.4), 0, dy < 0 ? -0.6 : 0.3, 1, own); }
  if (fn) this.hsOff();
  if (hd) gutterHD(this, [x0 - ov, y1 + ov + 0.45, ze - 1], [x1 + ov, y1 + ov + 0.45, ze - 1], zb, own, [x1 - 0.7, y1 + 0.55]);
};
// Satteldach, First entlang Y (Giebel zeigt nach +Y, Dachfläche nach +X)
MP.roofY = function (x0, y0, x1, y1, zb, rise, ov, mat, gable) {
  const xm = (x0 + x1) / 2, hw = (x1 - x0) / 2, s = rise / hw, L = Math.sqrt(1 + s * s), hd = this.K > 1, fn = this.K > 2, ST = fn ? this.hsOn() : 0.5, dS = hd ? ST * 0.5 : 0.5, pe = hd ? 'putE' : 'put', own = hd && this.ownRoof(x0, y0, x1, y1, zb);
  if (gable) for (let X = x0; X <= x1; X += ST) { const zt = zb + rise * (1 - Math.abs(X - xm) / hw); for (let Z = zb; Z <= (fn ? zt - 0.5 : zt); Z += ST) { const o = this.reset(); gable(o, X - x0, Z - zb, X, y1, Z, 'y'); this.put(X, y1, Z, 0, 1, 0); } }
  for (let X = x0 - ov; X <= x1 + ov + 1e-6; X += dS) {
    const k = Math.abs(X - xm) / hw, Z = zb + rise * (1 - k), front = X >= xm;
    for (let Y = y0 - ov; Y <= y1 + ov + 1e-6; Y += ST) { const o = this.reset(); mat(o, Math.abs(X - xm) * L, Y - y0 + ov, X, Y, Z, front ? 'f' : 'b'); o.bias = 0.3; if (Y < y0 || Y > y1 || X < x0 || X > x1) o.noH = true; this[pe](X, Y, Z, front ? s : -s, 0, 1, own); }
    for (let t = fn ? ST : 0; t <= 1.5; t += ST) { const o = this.reset(); mat(o, 0, 0, X, y1 + ov, Z - t, 'e'); o.c = hd ? TRIM : t < 0.9 ? mulc(o.c, 0.55) : TRIM; o.bias = 0.3; o.fine = hd; o.noH = true; this[pe](X, y1 + ov, Z - t, 0, 1, 0.2, own); }
  }
  const ze = zb - rise * ov / hw;
  for (let Y = y0 - ov; Y <= y1 + ov; Y += ST) for (let t = 0; t <= (hd ? 0.5 : 1.5); t += ST) { const o = this.reset(); mat(o, 0, 0, x1 + ov, Y, ze - t, 'e'); if (t < 0.9) o.c = mulc(o.c, 0.5); else { o.c = t > 1.2 ? GUT2 : GUT; o.sp = 0.4; o.sh = 24; } o.bias = 0.3; o.noH = true; this[pe](x1 + ov, Y, ze - t, 1, 0, 0.2, own); }
  for (let Y = y0 - ov; Y <= y1 + ov; Y += ST) for (const dx of (fn ? [-0.5, -0.25, 0, 0.25, 0.5] : [0, 0.5])) { const o = this.reset(); mat(o, 0.9, Y - y0 + ov, xm, Y, zb + rise, 'f'); o.c = mulc(o.c, hd ? ((((Y - y0 + ov) % 3) + 3) % 3 < (fn ? 0.25 : 0.5) ? 0.7 : dx ? 1.15 : 1.4) : dx ? 1.22 : 1.38); o.bias = 0.5; o.noH = true; this[pe](xm + dx, Y, zb + rise + (dx < 0 ? 0.4 + dx * 0.7 : 0.4), dx < 0 ? -0.6 : 0.3, 0, 1, own); }
  if (fn) this.hsOff();
  if (hd) gutterHD(this, [x1 + ov + 0.45, y0 - ov, ze - 1], [x1 + ov + 0.45, y1 + ov, ze - 1], zb, own, [x1 + 0.55, y1 - 0.7]);
};
let KUG = NaN, FAC = 1; const NT = () => (MK > 1 && RUHE.an ? self.NAT73 : null);   /* 73-NATUR: feine Natur-Materialien (art-natur73.js), nur HD; FAC = Blick auf die Fläche (0 = Umriss) */
// Ellipsoid (optional mit Verformung disp(theta, phi) -> Faktor)
MP.ell = function (cx, cy, cz, rx, ry, rz, mat, disp, cutZ) {
  const fn = this.K > 2, sg = fn ? 0.9 * this.hsOn() : 0.45, R = Math.max(rx, ry, rz), np = Math.ceil(Math.PI * R / sg) + 2, nt = Math.ceil(2 * Math.PI * R / sg) + 3;
  const P = (t, p) => { const f = disp ? disp(t, p) : 1; return [cx + Math.cos(t) * Math.sin(p) * rx * f, cy + Math.sin(t) * Math.sin(p) * ry * f, cz + Math.cos(p) * rz * f]; };
  let GP = null; const kt = fn && disp ? Math.max(1, Math.round(0.02 / (Math.PI * 2 / nt))) : 1, kp = fn && disp ? Math.max(1, Math.round(0.02 / (Math.PI / np))) : 1;   // FEIN: verformte Körper – Punkte einmal ausrechnen, Normalen aus den Nachbarn (statt fünfmal je Punkt)
  if (fn && disp) { GP = new Float64Array((np + 1) * nt * 3); for (let a = 0, k = 0; a <= np; a++) for (let b = 0; b < nt; b++, k += 3) { const q = P(b / nt * Math.PI * 2, Math.min(Math.PI - 1e-3, Math.max(a ? 1e-3 : 0, a / np * Math.PI))); GP[k] = q[0]; GP[k + 1] = q[1]; GP[k + 2] = q[2]; } }
  const G3 = (a, b) => { const k = ((a < 0 ? 0 : a > np ? np : a) * nt + (b + nt) % nt) * 3; return [GP[k], GP[k + 1], GP[k + 2]]; };
  for (let a = 0; a <= np; a++) {
    const p = a / np * Math.PI;
    for (let b = 0; b < nt; b++) {
      const t = b / nt * Math.PI * 2, q = GP ? G3(a, b) : P(t, p); if (cutZ !== undefined && q[2] < cutZ) continue;
      let nx, ny, nz;
      if (disp) { const e = 0.02, a1 = GP ? G3(a, b + kt) : P(t + e, p), a2 = GP ? G3(a, b - kt) : P(t - e, p), b1 = GP ? G3(a + kp, b) : P(t, Math.min(Math.PI - 1e-3, p + e)), b2 = GP ? G3(a - kp, b) : P(t, Math.max(1e-3, p - e)); const tx = [a1[0] - a2[0], a1[1] - a2[1], a1[2] - a2[2]], px = [b1[0] - b2[0], b1[1] - b2[1], b1[2] - b2[2]]; nx = px[1] * tx[2] - px[2] * tx[1]; ny = px[2] * tx[0] - px[0] * tx[2]; nz = px[0] * tx[1] - px[1] * tx[0]; if (nx * (q[0] - cx) + ny * (q[1] - cy) + nz * (q[2] - cz) < 0) { nx = -nx; ny = -ny; nz = -nz; } if (p < 0.05) { nx = 0; ny = 0; nz = 1; } }
      else { nx = (q[0] - cx) / (rx * rx); ny = (q[1] - cy) / (ry * ry); nz = (q[2] - cz) / (rz * rz); }
      if (fn && (this.weg(nx, ny, nz) || this.zu(q[0], q[1], q[2]))) continue;
      if (RUHE.an) { const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, rt = this.rot | 0, a = rt === 1 ? -ny : rt === 2 ? -nx : rt === 3 ? ny : nx, b = rt === 1 ? nx : rt === 2 ? -ny : rt === 3 ? -nx : ny; KUG = (-0.42 * a + 0.3 * b + 0.86 * nz) / l; FAC = (a + b + nz) / (l * 1.732); }   /* 57-RUHE: Licht von oben links, wie es auf dem Bild ankommt (für Laub in Bändern) */
      const o = this.reset(); mat(o, t, p, q[0], q[1], q[2]); KUG = NaN; FAC = 1; this.put(q[0], q[1], q[2], nx, ny, nz);
    }
  }
  if (fn) this.hsOff();
};
MP.cyl = function (cx, cy, r, z0, z1, mat, cap) {
  const fn = this.K > 2, ST = fn ? this.hsOn() : 0.5, sg = fn ? 0.9 * ST : 0.45, nt = Math.ceil(2 * Math.PI * r / sg) + 4;
  for (let b = 0; b < nt; b++) { const t = b / nt * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); if (fn ? this.weg(c, s, 0) : c + s < -0.3) continue; for (let Z = z0; Z <= z1 + 1e-6; Z += ST) { const o = this.reset(); mat(o, t * r, Z - z0, cx + c * r, cy + s * r, Z); this.put(cx + c * r, cy + s * r, Z, c, s, 0); } }
  if (cap && fn) this.kreis(cx, cy, r, z1, cap); else if (cap) for (let Y = -r; Y <= r; Y += ST) for (let X = -r; X <= r; X += ST) if (X * X + Y * Y <= r * r) { const o = this.reset(); cap(o, X, Y, cx + X, cy + Y, z1); this.put(cx + X, cy + Y, z1, 0, 0, 1); }
  if (fn) this.hsOff();
};
MP.cone = function (cx, cy, r0, r1, z0, h, mat) {
  const fn = this.K > 2, ST = fn ? this.hsOn() : 0.5, sg = fn ? 0.9 * ST : 0.45, nt = Math.ceil(2 * Math.PI * r0 / sg) + 4, sl = (r0 - r1) / h, sz = fn ? ST * 0.85 / Math.max(1, Math.hypot(1, sl)) : ST;   // FEIN: Schritt entlang der Mantellinie (flache Schirme bleiben dicht)
  for (let b = 0; b < nt; b++) { const t = b / nt * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); if (fn && this.weg(c, s, sl)) continue; for (let z = 0; z <= h + 1e-6; z += sz) { const r = r0 + (r1 - r0) * z / h; const o = this.reset(); mat(o, t, z / h, cx + c * r, cy + s * r, z0 + z); this.put(cx + c * r, cy + s * r, z0 + z, c, s, sl); } }
  if (fn) this.hsOff();
};
// dünner Ast/Stab zwischen zwei Punkten
MP.rod = function (a, b, r, mat) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), fn = this.K > 2, ST = fn ? this.hsOn() : 0.5, n = Math.ceil(L / (fn ? 0.8 * ST : 0.4));
  const u = Math.abs(d[2]) / L < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let p1 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]; const l1 = Math.hypot(...p1); p1 = p1.map(v => v / l1);
  let p2 = [d[1] * p1[2] - d[2] * p1[1], d[2] * p1[0] - d[0] * p1[2], d[0] * p1[1] - d[1] * p1[0]]; const l2 = Math.hypot(...p2); p2 = p2.map(v => v / l2);
  const na = Math.max(6, Math.ceil(2 * Math.PI * r / (fn ? 0.9 * ST : 0.45)));
  for (let i = 0; i <= n; i++) { const k = i / n, rr = r * (1 - k * 0.35); for (let j = 0; j < na; j++) { const t = j / na * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); const nx = p1[0] * c + p2[0] * s, ny = p1[1] * c + p2[1] * s, nz = p1[2] * c + p2[2] * s; if (fn && this.weg(nx, ny, nz)) continue; const X = a[0] + d[0] * k + nx * rr, Y = a[1] + d[1] * k + ny * rr, Z = a[2] + d[2] * k + nz * rr; const o = this.reset(); mat(o, t, k, X, Y, Z); this.put(X, Y, Z, nx, ny, nz); } }
  if (fn) this.hsOff();
};
MP.light = function (X, Y, Z, r, col, k, kind) { this.lights.push({ X, Y, Z, r, c: mulc(col, k), kind: kind || 'lamp' }); };
MP.finish = function () {
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; const W = this.W;
  for (let i = 0; i < this.dep.length; i++) if (this.dep[i] > -1e8) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) { x0 = y0 = 0; x1 = y1 = 0; }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, n = w * h;
  const S = { w, h, K: this.K, ax: this.ox * this.K - x0, ay: this.oy * this.K - y0, /* NAH: × K */ fw: this.fw, fh: this.fh, alb: new Float32Array(n * 3), nrm: new Float32Array(n * 3), emi: new Float32Array(n * 3), dep: new Float32Array(n), sp: new Float32Array(n), sh: new Float32Array(n), wet: new Float32Array(n), hw: this.hw, hh: this.hh, hmap: this.hmap, lights: this.lights, smoke: this.smoke, fogE: this.fogE, steam: this.steam };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = (y + y0) * W + x + x0, d = y * w + x; S.dep[d] = this.dep[s]; S.sp[d] = this.sp[s]; S.sh[d] = this.sh[s]; S.wet[d] = this.wet[s];
    for (let c = 0; c < 3; c++) { S.alb[d * 3 + c] = this.alb[s * 3 + c]; S.nrm[d * 3 + c] = this.nrm[s * 3 + c]; S.emi[d * 3 + c] = this.emi[s * 3 + c]; }
  }
  if (this.tp) { S.tp = new Uint8Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) S.tp[y * w + x] = this.tp[(y + y0) * W + x + x0]; }
  if (this.K > 2) punktLinien(S);
  if (T36('mglanz')) glanzKanten(S);   /* 36-GRAFIK */
  polish(S);
  ruhig(S); delete S.tp;   /* 57-RUHE */
  return S;
};
/* 36-GRAFIK Glanz b): klare Glanzkante an glänzenden Kästen (Autolack, Blechschilder, Chrom-Rahmen): wo eine glänzende Oberseite an ihre eigene Seitenfläche stößt, wird die
   Kante der Oberseite hell (Breite ein halber Welt-Punkt; bei einfacher Feinheit ein Punkt). An der vorderen Ecke (beide Seitenflächen sichtbar) sitzt ein einzelner heller
   Glanzpunkt. Kein Zufall, nichts flimmert. */
function glanzKanten(S) { const w = S.w, h = S.h, K = S.K || 1, br = Math.max(1, K >> 1), st = K === 1 ? 0.5 : 0.7, dep = S.dep, nrm = S.nrm, sp = S.sp, emi = S.emi, wet = S.wet, al = S.alb, T = [];
  const gl = k => dep[k] > -1e8 && sp[k] >= 0.4 && wet[k] < 0.1 && emi[k * 3] + emi[k * 3 + 1] + emi[k * 3 + 2] < 0.01;
  for (let y = 0; y < h - br; y++) for (let x = br; x < w - br; x++) { const k = y * w + x; if (!gl(k) || nrm[k * 3 + 2] < 0.6) continue; const u = k + br * w; if (!gl(u) || nrm[u * 3 + 2] > 0.3 || Math.abs(dep[u] - dep[k]) > 2.5) continue;
    let q = st; { const a = u - br, b = u + br; if (gl(a) && gl(b) && nrm[a * 3 + 2] < 0.3 && nrm[b * 3 + 2] < 0.3 && (nrm[a * 3] - nrm[b * 3]) * (nrm[a * 3] - nrm[b * 3]) + (nrm[a * 3 + 1] - nrm[b * 3 + 1]) * (nrm[a * 3 + 1] - nrm[b * 3 + 1]) > 0.5) q = 1; }
    T.push(k, q); }
  for (let i = 0; i < T.length; i += 2) { const j = T[i] * 3, q = T[i + 1]; al[j] += (1.05 - al[j]) * q; al[j + 1] += (1.02 - al[j + 1]) * q; al[j + 2] += (0.95 - al[j + 2]) * q; } }
// FEIN: Punktlinien an Traufen und Ortgängen (jeder 2. Bildpunkt einer Kante gehört zur Nachbarfläche) glätten. Ein Punkt, dessen Nachbarn sich zu dritt einig sind, während er selbst
// deutlich absticht, bekommt Farbe und Tiefe der Nachbarn – aber nur, wenn im Umkreis von 3 Punkten mindestens zwei gleiche solche Punkte liegen (einzelne Blüten, Nieten, Funken bleiben).
function punktLinien(S) {
  const w = S.w, h = S.h, n = w * h, A = new Float32Array(n * 3), dep = S.dep, von = new Int32Array(n).fill(-1), al = S.alb; for (let i = 0; i < n * 3; i++) A[i] = Math.sqrt(al[i]);
  const df = (i, j) => { i *= 3; j *= 3; return Math.abs(A[i] - A[j]) + Math.abs(A[i + 1] - A[j + 1]) + Math.abs(A[i + 2] - A[j + 2]); }, lt = i => S.emi[i * 3] + S.emi[i * 3 + 1] + S.emi[i * 3 + 2], L = [];   // hell: leuchtendes Fenster, das durch die Traufe davor blitzt (nur wenn es tiefer liegt – Lichterketten und Neon vorn bleiben)
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const k = y * w + x; if (dep[k] < -1e8) continue; const hell = lt(k) > 0.02, N = [k - 1, k + 1, k - w, k + w]; let nah = 0; for (const q of N) if (dep[q] < -1e8 || df(k, q) < 0.24) nah++; if (nah > 1) continue;
    let best = -1; for (const q of N) { if (dep[q] < -1e8 || df(k, q) < 0.24 || (hell && (lt(q) > 0.02 || dep[q] - dep[k] < 0.5))) continue; let c = 0; for (const r of N) if (dep[r] > -1e8 && df(q, r) < 0.2) c++; if (c >= 3) { best = q; break; } } if (hell && best < 0 && dep[k - w] - dep[k] > 2 && dep[k + w] - dep[k] > 2 && lt(k + w) <= 0.02) best = k + w /* Fenster scheint durch einen 1 Punkt hohen Spalt zwischen Dach und Traufbrett */; if (best >= 0) { von[k] = best; L.push(k); } }
  const weg = L.filter(k => { let c = 0; const x = k % w, y = (k / w) | 0; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { if (!a && !b) continue; const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = Y * w + X; if (von[q] >= 0 && df(k, q) < 0.2) c++; } return c >= 2; });
  for (const k of weg) { const q = von[k]; dep[k] = dep[q]; S.sp[k] = S.sp[q]; S.sh[k] = S.sh[q]; S.wet[k] = S.wet[q]; for (let c = 0; c < 3; c++) { al[k * 3 + c] = al[q * 3 + c]; S.nrm[k * 3 + c] = S.nrm[q * 3 + c]; S.emi[k * 3 + c] = S.emi[q * 3 + c]; } }
}
// Feinschliff im fertigen Bild (kostet keine Punkte): Schatten unter Dachüberständen/Markisen/Simsen, Bodenkontakt, Licht-Kanten an Firsten,
// Dachrändern und Hausecken, sattere Schattenseite. Arbeitet nur auf der Grundfarbe; Normalen, Tiefe und Leuchten (Fenster) bleiben unberührt.
function polish(S) {
  const w = S.w, h = S.h, dep = S.dep, nrm = S.nrm, alb = S.alb, emi = S.emi, n = w * h, f = new Float32Array(n).fill(1), lt = new Float32Array(n);
  const has = k => dep[k] > -1e8, PK = S.K || 1;   // NAH: PK = Feinheit des Bildes (Abstände in Welt-Punkten)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x; if (!has(k)) continue; const k3 = k * 3, nx = nrm[k3], ny = nrm[k3 + 1], nz = nrm[k3 + 2], d = dep[k], wall = nz < 0.35, lit = emi[k3] + emi[k3 + 1] + emi[k3 + 2] > 0.02;
    const Z = d - (d + (y - S.ay) / PK) / 1.5;   // NAH: / PK
    let m = 1, a = 0;
    if (wall) {
      // Schatten von oben: etwas ragt weiter oben deutlich nach vorne (Traufe, Markise, Vordach, Balkon)
      for (let q = 1; q <= 4 * PK && y - q >= 0; q++) { const u = k - q * w; if (!has(u)) break; const qq = q / PK, dd = dep[u] - d - qq; if (dd > (PK > 2 ? 1.35 : 1.05)) { m *= qq <= 1 ? 0.66 : qq <= 2 ? 0.76 : qq <= 3 ? 0.86 : 0.93; break; } if (dd < -1.5) break; }   // NAH: Schritte in Welt-Punkten
      if (Z < 3.2 && Z > -0.5) m *= 0.8 + 0.2 * Math.max(0, Z) / 3.2;                 // Sockel: zum Boden hin dunkler
      if (nx > 0.7) a = 1;                                                            // Schattenseite: satter, leicht warm
      // Hausecke: helle Kante auf der Sonnenseite
      if (ny > 0.7 && x + 1 < w && has(k + 1) && nrm[k3 + 3] > 0.7 && Math.abs(dep[k + 1] - d) < 1.6) m *= 1.22;
      // Oberkante: darüber liegt eine Deckfläche desselben Körpers
      if (y > 0 && has(k - w) && nrm[(k - w) * 3 + 2] > 0.8 && Math.abs(dep[k - w] - d) < 2.2) m *= ny > 0.7 ? 1.14 : 1.08;
    } else {
      // Dach/Deckfläche: First- und Randlicht, wo dahinter nichts oder etwas viel Ferneres liegt
      if (y === 0 || !has(k - w) || d - dep[k - w] > 5) { if (Z > 2) m *= 1.28; }
      else if (Z < 0.9 && nz > 0.9) {                                                  // Boden direkt vor einer Wand: Kontaktschatten
        const u = k - w * PK, u3 = u * 3; if (u < 0 || !has(u)) { /* NAH */ } else if (nrm[u3 + 2] < 0.35 && Math.abs(dep[u] - d) < 2.6) m *= 0.8; else if (y > 1 && has(u - w) && nrm[(u - w) * 3 + 2] < 0.35 && Math.abs(dep[u - w] - d) < 3.6) m *= 0.9;
      }
    }
    if (lit) m = 1 + (m - 1) * 0.3;
    f[k] = m; lt[k] = a;
  }
  for (let k = 0; k < n; k++) { if (!has(k)) continue; const k3 = k * 3; let r = alb[k3], g = alb[k3 + 1], b = alb[k3 + 2];
    if (lt[k]) { const l = r * 0.3 + g * 0.55 + b * 0.15; r = (l + (r - l) * 1.3) * 1.1; g = (l + (g - l) * 1.3) * 1.0; b = (l + (b - l) * 1.3) * 0.93; }
    { const l = r * 0.3 + g * 0.55 + b * 0.15, sa = 1.16; r = l + (r - l) * sa; g = l + (g - l) * sa; b = l + (b - l) * sa; }   // kräftigere Farben
    const m = f[k]; alb[k3] = Math.max(0, r * m); alb[k3 + 1] = Math.max(0, g * m); alb[k3 + 2] = Math.max(0, b * m); }
}

/* 57-RUHE >> Ruhiges Bild: räumt das FERTIGE Modell auf (alle Feinheiten 1, 2, 4 – normales Bild und HD-Ebene aus derselben Funktion, darum keine Nähte zwischen Kacheln).
   Regel: Flächen flach, Kanten hart. Es wird nie über eine Materialkante gemischt.
   1) Körnung einer Fläche einebnen (nur Nachbarn derselben Fläche mit fast gleicher Farbe), Neigung ebenso (sonst rauscht das Licht).
   2) Kleine Farbpalette je Modell: jede Farbe wird einer Stufe zugeordnet.
   3) Einzelpunkte und Krümel gehen in die ähnlichste Nachbarfläche; Leuchtendes und kräftige bunte Akzente (Blüten, Klinken) bleiben.
   4) Umriss: eigene Farbe, dunkler – außen und wo ein Teil weit vor dem anderen steht. */
/* 57-STIL: EINE Weiche für das ganze Spiel. „neu“ = Gezeichnet (Standard), „klassisch“ = bildgleich wie bis 30.12.2026. Merker: localStorage fogwick_stil; der Bau-Thread (ohne localStorage)
   bekommt ihn in der Adresse (&stil=…, setzt render.js). Gilt ab dem Laden, wird nie im laufenden Spiel gewechselt – darum ist immer nur ein Stil im Speicher. Umschalten: js/grafik.js (Grafik-Blatt) */
const STIL = self.FOGSTIL = (() => { const m = /[?&]stil=(neu|klassisch)/.exec((self.location && self.location.search) || ''); if (m) return m[1]; try { return self.localStorage && localStorage.getItem('fogwick_stil') === 'klassisch' ? 'klassisch' : 'neu'; } catch (e) { return 'neu'; } })();
const RUHE = { an: STIL === 'klassisch' ? 0 : 1, sig: 0.1, stufe: 0.1, min: { 1: 3, 2: 4, 4: 8 }, rand: 0.5 };
function ruhig(S) { if (!RUHE.an) return; const w = S.w, h = S.h, n = w * h, K = S.K || 1, dep = S.dep, al = S.alb, emi = S.emi, N0 = S.nrm; if (n < 9) return;
  const F = new Uint8Array(n), LIM = K === 1 ? 2.4 : K === 2 ? 1.5 : 1.1, D4 = [-w, -1, 1, w], D8 = [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1]; let nv = 0;
  const tp = S.tp || new Uint8Array(n);   /* Schrift: Klasse 3 – eigene Fläche, wird nie geglättet, nie als Krümel entfernt, nie vom Umriss überdeckt */
  for (let i = 0; i < n; i++) if (dep[i] > -1e8) { F[i] = tp[i] ? 3 : emi[i * 3] + emi[i * 3 + 1] + emi[i * 3 + 2] > 0.02 ? 2 : 1; nv++; }
  if (!nv) return;
  // Haarriss im Grundstück (leere Spalte, 1 Punkt breit, entsteht beim Runden krummer Bodenmaße): vom Nachbarn füllen
  for (let y = 0; y < h; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (F[i] || !F[i - 1] || !F[i + 1]) continue; const a = dep[i - 1], b = dep[i + 1]; if (Math.abs(a - b) > 3 || a - (a + (y - S.ay) / K) / 1.5 > 0.6 || b - (b + (y - S.ay) / K) / 1.5 > 0.6) continue; for (let c = 0; c < 3; c++) { al[i * 3 + c] = al[i * 3 - 3 + c]; N0[i * 3 + c] = N0[i * 3 - 3 + c]; } dep[i] = a; S.sp[i] = S.sp[i - 1]; S.sh[i] = S.sh[i - 1]; S.wet[i] = S.wet[i - 1]; F[i] = 1; }
  // Nachbarn auf derselben Fläche, je Punkt als 8 Bit (einmal rechnen)
  const G = new Uint8Array(n); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!F[i]) continue; const a = i * 3, d = dep[i], f = F[i]; let g = 0;
    for (let q = 0; q < 8; q++) { const j = i + D8[q]; if (F[j] !== f) continue; const e = dep[j] - d; if (e > LIM || e < -LIM) continue; const b = j * 3; if (N0[a] * N0[b] + N0[a + 1] * N0[b + 1] + N0[a + 2] * N0[b + 2] > 0.55) g |= 1 << q; } G[i] = g; }
  // 1) Körnung einebnen
  let A = new Float32Array(n * 3), B = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) A[i] = Math.sqrt(al[i]) * 255; const T1 = RUHE.sig;
  for (let p = 0; p < 2; p++) { B.set(A); for (let i = 0; i < n; i++) { const g = G[i]; if (!g) continue; const a = i * 3, r = A[a], gr = A[a + 1], b = A[a + 2], T = 7 + (r + gr + b) * T1; let sr = r, sg = gr, sb = b, c = 1;
      for (let q = 0; q < 8; q++) if (g & (1 << q)) { const j = (i + D8[q]) * 3, r2 = A[j], g2 = A[j + 1], b2 = A[j + 2], u = r - r2, v = gr - g2, z = b - b2; if ((u < 0 ? -u : u) + (v < 0 ? -v : v) + (z < 0 ? -z : z) < T) { sr += r2; sg += g2; sb += b2; c++; } }
      B[a] = sr / c; B[a + 1] = sg / c; B[a + 2] = sb / c; } const t = A; A = B; B = t; }
  { let M = new Float32Array(N0), Q = new Float32Array(n * 3); for (let p = 0; p < 2; p++) { Q.set(M); for (let i = 0; i < n; i++) { const g = G[i]; if (!g) continue; const a = i * 3, x = M[a], y = M[a + 1], z = M[a + 2]; let sx = x, sy = y, sz = z;
      for (let q = 0; q < 8; q++) if (g & (1 << q)) { const j = (i + D8[q]) * 3; if (x * M[j] + y * M[j + 1] + z * M[j + 2] > 0.7) { sx += M[j]; sy += M[j + 1]; sz += M[j + 2]; } }
      const l = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1; Q[a] = sx / l; Q[a + 1] = sy / l; Q[a + 2] = sz / l; } const t = M; M = Q; Q = t; } N0.set(M); }
  // 2) Palette: häufigste Farben zuerst, was nah genug liegt, gehört dazu
  const L = new Int16Array(n).fill(-1), kn = new Map(); for (let i = 0; i < n; i++) if (F[i]) { const a = i * 3, k = (Math.min(63, A[a] >> 2) << 12) | (Math.min(63, A[a + 1] >> 2) << 6) | Math.min(63, A[a + 2] >> 2); let e = kn.get(k); if (!e) kn.set(k, e = [0, 0, 0, 0, 0]); e[0]++; e[1] += A[a]; e[2] += A[a + 1]; e[3] += A[a + 2]; }
  const P0 = [], ds = (r, g, b, p) => { const u = r - p[0], v = g - p[1], z = b - p[2], l = u * 0.3 + v * 0.59 + z * 0.11; return Math.sqrt(l * l * 3 + (u - l) * (u - l) + (v - l) * (v - l) * 0.8 + (z - l) * (z - l) * 0.6); }, ST = RUHE.stufe;
  for (const e of [...kn.values()].sort((a, b) => b[0] - a[0])) { const r = e[1] / e[0], g = e[2] / e[0], b = e[3] / e[0]; let bi = -1, bd = 7 + (r * 0.3 + g * 0.59 + b * 0.11) * ST; for (let i = 0; i < P0.length; i++) { const d = ds(r, g, b, P0[i]); if (d < bd) { bd = d; bi = i; } } if (bi < 0) { bi = P0.length; P0.push([r, g, b, 0, 0, 0, 0]); } e[4] = bi; const p = P0[bi]; p[3] += e[0]; p[4] += e[1]; p[5] += e[2]; p[6] += e[3]; }
  for (const p of P0) { p[0] = p[4] / p[3]; p[1] = p[5] / p[3]; p[2] = p[6] / p[3]; }
  for (let i = 0; i < n; i++) if (F[i]) { const a = i * 3; L[i] = kn.get((Math.min(63, A[a] >> 2) << 12) | (Math.min(63, A[a + 1] >> 2) << 6) | Math.min(63, A[a + 2] >> 2))[4]; }
  // 3) Krümel: zusammenhängende Stücke gleicher Stufe, die zu klein sind, gehen in die ähnlichste Nachbarfläche
  const MIN = RUHE.min[K] || 2, seen = new Int32Array(n), st = new Int32Array(64); let mark = 0;
  for (let p = 0; p < 2; p++) { seen.fill(0); mark = 0; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i0 = y * w + x; if (F[i0] !== 1 || seen[i0]) continue; mark++; const lb = L[i0]; let m = 0, sz = 0, gross = 0; st[m++] = i0; seen[i0] = mark; const T = [];
      while (m) { const i = st[--m]; sz++; if (sz <= MIN) T.push(i); if (m > 50) { gross = 1; break; } for (let q = 0; q < 8; q++) { const j = i + D8[q]; if (j < 0 || j >= n || seen[j] || F[j] !== 1 || L[j] !== lb) continue; seen[j] = mark; st[m++] = j; if (sz + m > 4096) { gross = 1; } } if (gross) break; }
      if (gross) { m = 0; const S2 = [i0]; for (const i of st) if (i && seen[i] === mark) S2.push(i); while (S2.length) { const i = S2.pop(); for (let q = 0; q < 8; q++) { const j = i + D8[q]; if (j < 0 || j >= n || seen[j] || F[j] !== 1 || L[j] !== lb) continue; seen[j] = mark; S2.push(j); } } continue; }
      if (sz >= MIN) continue; const c = P0[lb], sat = Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]); let bi = -1, bd = 1e9;
      for (const i of T) for (let q = 0; q < 4; q++) { const j = i + D4[q]; if (F[j] !== 1 || L[j] === lb) continue; const e = dep[j] - dep[i]; const d = ds(c[0], c[1], c[2], P0[L[j]]) + (e > 4 || e < -4 ? 25 : 0); if (d < bd) { bd = d; bi = L[j]; } }
      if (bi < 0 || (bd > 60 && (sz > 1 || (K < 2 && sat > 80)))) continue; for (const i of T) L[i] = bi; } }
  for (let i = 0; i < n; i++) if (F[i]) { const a = i * 3, p = P0[L[i]]; for (let c = 0; c < 3; c++) { const v = p[c] / 255; al[a + c] = v * v; } }
  kantenForm(S, F);   /* 57-KANTE */
  // 4) Umriss
  const TI = K === 1 ? 13 : 9, RB = K > 1 ? 2 : 1, R = RUHE.rand, O = new Uint8Array(n), leer = (x, y) => x < 0 || y < 0 || x >= w || y >= h || !F[y * w + x];
  // außen: überall, wo daneben nichts steht (oder nur der Boden des Grundstücks). Breite 2 feine Punkte (normal 1); Teile unter 3,5 Einheiten bekommen 1 feinen Punkt, dünne Stäbe keinen.
  const HO = new Uint8Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (F[i] && !(N0[i * 3 + 2] > 0.9 && dep[i] - (dep[i] + (y - S.ay) / K) / 1.5 < 0.8)) HO[i] = 1; }   // alles außer der Bodenplatte des Grundstücks
  const frei = (x, y) => x < 0 || y < 0 || x >= w || y >= h || !HO[y * w + x], d1 = K === 1 ? 4 : K === 2 ? 5 : 6, d2 = Math.round(3.5 * K);
  const DU = new Uint8Array(n); for (const [s1, s2, A, B] of [[1, w, w, h], [w, 1, h, w]]) for (let b = 0; b < B; b++) for (let a = 0; a < A;) { const i = b * s2 + a * s1; if (!HO[i]) { a++; continue; } let l = 1; while (a + l < A && HO[i + l * s1]) l++; if (l < d1) for (let t = 0; t < l; t++) DU[i + t * s1] = 1; a += l; }   // dünn in einer Richtung (Latten, Riegel, Masten): kein Umriss
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (F[i] !== 1 || !HO[i] || DU[i]) continue; const d = dep[i]; let o = 0, nah = 0;
    for (let q = 0; q < 4; q++) { const dx = q === 1 ? 1 : q === 3 ? -1 : 0, dy = q === 0 ? -1 : q === 2 ? 1 : 0; let t = 0; if (frei(x + dx, y + dy)) t = 1; else if (RB > 1 && frei(x + 2 * dx, y + 2 * dy)) t = 2; if (!t) continue; nah = 1; 
      let l = 1; while (l < d2 && !frei(x - l * dx, y - l * dy)) l++; if (l >= d2 ? 1 : l >= d1 && t === 1) o = 1; }
    if (o) { O[i] = 1; continue; } if (nah && leer(x, y - 1) + leer(x, y + 1) + leer(x - 1, y) + leer(x + 1, y)) continue;
    // innen: dahinter liegt etwas viel Ferneres
    if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue; const e = Math.min(dep[i - 1], dep[i + 1], dep[i - w]); if (d - e > TI) { let q = 0; if (dep[i - 1] < d - TI && dep[i + 1] < d - TI) q = 1; if (!q) O[i] = 2; } }
  // Dach: heller Streifen am First (gleich unter dem Umriss), dunkler Streifen über der Traufe
  const DA = i => { if (F[i] !== 1) return 0; const z = N0[i * 3 + 2]; return z > 0.35 && z < 0.97; }, tr = Math.round(K * 1.5);
  for (let y = 1; y < h - 1; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!DA(i) || O[i]) continue; const d = dep[i]; if (d - (d + (y - S.ay) / K) / 1.5 < 6) continue; let q = 0;
    for (let t = 1; t <= tr; t++) { const j = i + t * w; if (y + t >= h || !F[j]) { q = 3; break; } if (!DA(j)) { if (dep[j] - d < 2.5 * t / K + 1) q = 3; break; } }
    if (!q) for (let t = 1; t <= 2 * K; t++) { const j = i - t * w; if (y - t < 0 || !F[j]) { q = 4; break; } if (!DA(j)) { if (dep[j] < d - 4) q = 4; break; } if (t <= K && d - dep[j] > 6) { q = 4; break; } if (t > K && !O[j]) break; }
    if (q) O[i] = q; }
  for (let i = 0; i < n; i++) if (O[i] > 2) { const a = i * 3, m = O[i] === 3 ? 0.7 : 1.32; al[a] *= m; al[a + 1] *= m; al[a + 2] *= m; }
  for (let i = 0; i < n; i++) if (O[i] === 1 || O[i] === 2) { const a = i * 3, l = Math.sqrt(al[a] * 0.3 + al[a + 1] * 0.59 + al[a + 2] * 0.11) * 255, q = O[i] === 1 ? Math.min(R, 62 / (l + 1)) : Math.min(R + 0.2, 95 / (l + 1)), m = q * q;   /* helle Farben (Weiß, Gelb) stärker abdunkeln, sonst wäre ihr Umriss so hell wie das Gras */ al[a] *= m; al[a + 1] *= m; al[a + 2] *= m; }
  if (K === 1) S.um = O.map((v, i) => v === 1 || v === 2 || tp[i] === 1 ? 1 : 0);   /* Umriss-Maske für render.js (bleibt im Schnee sichtbar) */
  S.farben = P0.length;
}
/* 57-KANTE >> Kanten-Regeln für den Außenrand des fertigen Modells (alles, was höher als 0,6 Einheiten über dem Boden steht):
   a) Kerben (1 Punkt tief) werden gefüllt, Nasen (1 Punkt) entfernt, Löcher geschlossen. Enden dünner Stäbe bleiben.
   b) Schräge Ränder bekommen gleich lange Stufen (1:1, 2:1, 3:1, 4:1), wenn der Rand dafür höchstens einen Spielpunkt wandern muss. Runde Ränder bleiben rund.
   c) Dünne Stäbe und Leinen werden mindestens einen Spielpunkt stark. */
function kantenForm(S, F) { const w = S.w, h = S.h, n = w * h, K = S.K || 1, dep = S.dep, al = S.alb, emi = S.emi, N0 = S.nrm, NZ = S.tp, R = new Uint8Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (F[i] && dep[i] - (dep[i] + (y - S.ay) / K) / 1.5 > 0.6) R[i] = 1; }
  const kopie = (von, nach, dd, f) => { const a = von * 3, b = nach * 3; for (let c = 0; c < 3; c++) { al[b + c] = al[a + c]; emi[b + c] = emi[a + c]; N0[b + c] = N0[a + c]; } S.sp[nach] = S.sp[von]; S.sh[nach] = S.sh[von]; S.wet[nach] = S.wet[von]; dep[nach] = dep[von] + dd; F[nach] = F[von]; R[nach] = f; };
  const weg = (i, von) => { if (von >= 0 && F[von] && !R[von]) { kopie(von, i, 0, 0); return; } R[i] = F[i] = 0; dep[i] = -1e9; const a = i * 3; for (let c = 0; c < 3; c++) al[a + c] = emi[a + c] = N0[a + c] = 0; S.sp[i] = S.sh[i] = S.wet[i] = 0; };
  const D = [-w, 1, w, -1], Q = [1, w, 1, w];   // Q = quer zur Richtung
  const putzen = () => { for (let p = 0; p < 2; p++) { let c = 0; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, m = R[i - w] + R[i + 1] + R[i + w] + R[i - 1];
      if (NZ && (NZ[i] === 2 || NZ[i - 1] === 2 || NZ[i + 1] === 2)) continue;   // Netz
      if (!R[i]) { if (m < 3) continue; let q = 0; while (q < 4 && R[i + D[q]]) q++; if (q < 4) { const j = i + D[q]; if (j >= w && j < n - w && R[j + Q[q]] && R[j - Q[q]]) continue; q = (q + 2) & 3; } else q = 2; kopie(i + D[q], i, 0, 1); c++; }
      else if (m <= 1) { let q = 0; while (q < 4 && !R[i + D[q]]) q++; if (q === 4) { if (!(R[i - w - 1] + R[i - w + 1] + R[i + w - 1] + R[i + w + 1])) continue; } else { const j = i + D[q]; if (j < w || j >= n - w) continue; if (!(R[j + Q[q]] || R[j - Q[q]])) { const e = j + D[q]; if (K === 1 || e < w || e >= n - w || !R[e] || !(R[e + Q[q]] || R[e - Q[q]])) continue; } } weg(i, i + D[(q + 2) & 3]); c++; } }
    if (!c) break; } };
  // b) ein Rand als Zahlenreihe p[a] = Lage quer dazu; aussen = Richtung nach draußen (−1/+1). Liefert die neue Reihe oder null
  const TOL = K === 1 ? 1 : K === 2 ? 2 : 3;
  const stufen = (p, m, tu) => { let i = 0; while (i < m - 1) { const s = p[i + 1] - p[i]; if (s !== 1 && s !== -1) { i++; continue; } const g = [i]; let j = i; for (;;) { let k = j + 1; while (k < m - 1 && p[k + 1] === p[k]) k++; if (k < m - 1 && p[k + 1] - p[k] === s) { g.push(k); j = k; } else break; }
      i = j + 1; const c = g.length - 1; if (c < 4) continue;   // g = Stellen, an denen eine Stufe liegt; Längen = Abstände
      const L = []; let un = 0; for (let k = 0; k < c; k++) { L.push(g[k + 1] - g[k]); if (L[k] !== L[0]) un = 1; } if (!un) continue;
      const mit = (a, b) => { let t = 0; for (let k = a; k < b; k++) t += L[k]; return t / (b - a); }, d3 = Math.max(1, Math.round(c / 3)), v = mit(0, d3), e = mit(c - d3, c), ge = mit(0, c), mi = mit(d3, Math.max(d3 + 1, c - d3));
      if (c > 5 && Math.abs(e - v) > 0.45 * ge && (mi - v) * (e - mi) >= 0) continue;   // rund: Stufen werden stetig länger oder kürzer
      let bl = 0, bo = 0, bf = 1e9; for (const l of [1, 2, 3, 4]) { let lo = 1e9, hi = -1e9; for (let k = 0; k <= c; k++) { const q = g[k] - k * l; if (q < lo) lo = q; if (q > hi) hi = q; } const f = (hi - lo) / 2 / l; if (f < bf) { bf = f; bl = l; bo = Math.round((lo + hi) / 2); } }
      if (bf > TOL) continue; const a0 = g[0], a1 = g[c], p0 = p[a0]; for (let a = a0 + 1; a <= a1; a++) { const k = Math.max(0, Math.min(c, Math.floor((a - 1 - bo) / bl) + 1)); tu(a, p[a], p0 + s * k); } } };
  const breit = 2 * K;
  const rand = (len, tief, at, quer, dd) => { const p = new Int32Array(len), ok = new Uint8Array(len); for (let a = 0; a < len; a++) { p[a] = -9; for (let b = 0; b < tief; b++) if (R[at(a, b)]) { p[a] = b; break; } if (p[a] >= 0) { let t = 1; while (t < breit && p[a] + t < tief && R[at(a, p[a] + t)]) t++; ok[a] = t >= breit ? 1 : 0; } }
    let a = 0; while (a < len) { if (!ok[a]) { a++; continue; } let e = a; while (e + 1 < len && ok[e + 1]) e++; if (e - a >= 5) { const q = p.slice(a, e + 1), a00 = a; stufen(q, q.length, (k, alt, neu) => { const x = a00 + k; if (neu < 0) return; if (neu < alt) { const v = at(x, alt); for (let b = alt - 1; b >= neu; b--) kopie(v, at(x, b), dd * (alt - b) / K, 1); } else for (let b = alt; b < neu && b < tief; b++) weg(at(x, b), b > 0 ? at(x, b - 1) : -1); }); } a = e + 1; } };
  // c) dünne Stäbe: Zeilen- bzw. Spaltenstücke unter T Punkten, die über mindestens 3 Einheiten zusammenhängen, wachsen nach rechts bzw. unten auf T
  const T = K === 1 ? 1 : K === 2 ? 2 : 3;
  const dick = quer => { const s1 = quer ? w : 1, s2 = quer ? 1 : w, A = quer ? h : w, B = quer ? w : h, X = new Uint8Array(n); for (let b = 1; b < B - 1; b++) for (let a = 1; a < A - T - 1; a++) { const i = b * s2 + a * s1; if (!R[i] || R[i - s1]) continue; let l = 1; while (R[i + l * s1]) if (++l >= T) break; if (l >= T || a + T + 1 >= A) continue; let frei = 1; for (let t = l; t <= T; t++) if (R[i + t * s1]) frei = 0; if (frei) X[i] = l; }
    const V = new Uint16Array(n), H = new Uint16Array(n); for (let b = 1; b < B - 1; b++) for (let a = 1; a < A - 1; a++) { const i = b * s2 + a * s1; if (X[i]) V[i] = 1 + Math.max(V[i - s2], V[i - s2 - s1], V[i - s2 + s1]); } for (let b = B - 2; b > 0; b--) for (let a = 1; a < A - 1; a++) { const i = b * s2 + a * s1; if (X[i]) H[i] = 1 + Math.max(H[i + s2], H[i + s2 - s1], H[i + s2 + s1]); }
    for (let i = 0; i < n; i++) if (X[i] && V[i] + H[i] > 3 * K) for (let t = X[i]; t < T; t++) kopie(i, i + t * s1, 0, 1); };
  // steile Dächer (Turmhelme): waagrechte Lücken von 1–3 Punkten zwischen zwei Reihen derselben Fläche schließen
  if (K < 3) for (let x = 0; x < w; x++) for (let y = 1; y < h - 1; y++) { const i = y * w + x; if (R[i] || !R[i - w]) continue; let t = 1; while (t < 4 && y + t < h && !R[i + t * w]) t++; if (t > 3 || y + t >= h) continue; const a = i - w, b = i + t * w; if (N0[a * 3 + 2] < 0.15 || N0[b * 3 + 2] < 0.15 || N0[a * 3 + 2] > 0.8 || N0[a * 3] * N0[b * 3] + N0[a * 3 + 1] * N0[b * 3 + 1] + N0[a * 3 + 2] * N0[b * 3 + 2] < 0.95 || Math.abs(dep[a] - dep[b]) > 5) continue; for (let q = 0; q < t; q++) kopie(a, i + q * w, (dep[b] - dep[a]) * (q + 1) / (t + 1), 1); }
  putzen(); if (T > 1) { dick(0); dick(1); }
  // Schlitze und Löcher von 1 Punkt Breite zwischen zwei Teilen auf gleicher Tiefe (Latten, Stäbe, Sprossen): kein Durchblick, sondern eine dunkle Fuge – der Rand bleibt geschlossen, der Takt sichtbar
  if (K < 3) { const Fu = []; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (R[i]) continue; if (R[i - 1] && R[i + 1] && Math.abs(dep[i - 1] - dep[i + 1]) < 4) { if (!NZ || (NZ[i - 1] !== 2 && NZ[i + 1] !== 2)) Fu.push(i, i - 1); } else if (R[i - w] && R[i + w] && (!NZ || (NZ[i - w] !== 2 && NZ[i + w] !== 2)) && Math.abs(dep[i - w] - dep[i + w]) < 5) Fu.push(i, i - w); }
    for (let q = 0; q < Fu.length; q += 2) { kopie(Fu[q + 1], Fu[q], -0.5, 1); const b = Fu[q] * 3; for (let c = 0; c < 3; c++) { al[b + c] *= 0.42; emi[b + c] = 0; } if (F[Fu[q]] > 1) F[Fu[q]] = 1; } }
  for (let p = 0; p < 2; p++) { rand(w, h, (a, b) => b * w + a, w, 1); rand(h, w, (a, b) => a * w + b, 1, 0); rand(h, w, (a, b) => a * w + w - 1 - b, 1, 0); putzen(); }
}
/* 57-KANTE << */
/* 57-RUHE << */

/* 57-RUHE >> Gezeichnete Flächen. EIN Material-System für normales Bild und HD (Feinheit 1, 2, 4): je Fläche eine Grundfarbe, darauf durchgehende Linien in festem Abstand und wenige
   bewusst gesetzte Zeichen (angedeutete Steine, Astlöcher, Putzstriche). Kein Würfeln je Punkt, keine gestörte Neigung (o.dn) – das Licht ist auf einer Fläche überall gleich.
   Feiner heißt: dünnere Linien und mehr Zeichen, nicht mehr Körnung. */
const korn = self.KORN = !RUHE.an ? (a, b, s) => hash(Math.floor(a), Math.floor(b), s) : (a, b, s) => { const r = Math.floor(b / 4), c = Math.floor((a + (r & 1) * 3 + hash(r, 3, s) * 2) / 6), h = hash(c, r, s); return h < 0.2 ? 0.1 : h < 0.45 ? 0.35 : h < 0.72 ? 0.55 : h < 0.9 ? 0.78 : 0.97; };   // Ersatz für „hash je halbem Welt-Punkt“: zusammenhängende Flecken (3 × 2 Welt-Punkte) in 5 Stufen
const LW = () => MK === 1 ? 0.99 : MK === 2 ? 0.5 : 0.375, md = (a, b) => ((a % b) + b) % b, STUFE3 = h => h < 0.16 ? 0.84 : h > 0.9 ? 1.14 : 1;
const zPutz = (col, s, sock) => (o, u, v, X, Y, Z) => { o.sp = 0.04;
  if (Z < 2.4) { o.c = mulc(sock || mulc(col, 0.62), MK > 1 && Z >= 1.9 ? 1.2 : 1); return; }
  let f = 1; const r = Math.floor(v / 5), c = Math.floor((u + r * 4.3) / 11), h = hash(c, r, s + 31);   // Putz: glatt, ab und zu ein kurzer Kellenstrich
  if (h < (MK > 1 ? 0.24 : 0.1)) { const a = md(u + r * 4.3, 11) - 2 - h * 14, b = md(v, 5) - 1.5; if (a >= 0 && a < 2.5 && b >= 0 && b < LW()) f = 0.8; else if (MK > 1 && a >= 1 && a < 4 && b >= 1 && b < 1 + LW()) f = 0.8; }
  o.c = f === 1 ? col : mulc(col, f); };
const zKlinker = (c1, c2, s) => { const cm = mixc(c1, c2, 0.4), fu = mulc(mixc(cm, P.fuge, 0.22), 0.72); return (o, u, v) => { o.sp = 0.05; const w = LW();
  if (MK === 1) { const r = Math.floor(v / 4); if (md(v, 4) < w) { o.c = fu; return; } o.c = mulc(cm, STUFE3(hash(Math.floor((u + (r & 1) * 3) / 6), r, s))); return; }
  const r = Math.floor(v / 2 + 1e-4), uu = u + (r & 1) * 2, b = Math.floor(uu / 4 + 1e-4), h = hash(b, r, s), g = hash(b >> 1, r >> 1, s + 5);
  if (md(v, 2) < w || (md(uu, 4) < w && (MK > 2 || g < 0.6))) { o.c = fu; return; }   // Lagerfugen laufen durch, Stoßfugen nur gruppenweise (HD) bzw. überall (4-fach)
  let f = STUFE3(h); if (MK > 2 && md(v, 2) >= 1.75) f *= 1.12; o.c = mulc(cm, f); }; };
const zSiding = (col, s, h0) => (o, u, v) => { let h = h0 || 2; if (MK === 1 && h < 3) h *= 2; o.sp = 0.05; const row = Math.floor(v / h + 1e-4), k = v - row * h, w = LW(); let f = k < w ? 0.68 : 1;
  if (f === 1 && MK > 1) { const uj = md(u + (row % 3) * 5, 15); if (hash(row, Math.floor((u + (row % 3) * 5) / 15), s + 4) > 0.6 && uj < w) f = 0.74; else if (k >= h - w && h >= 2) f = 1.1; } o.c = f === 1 ? col : mulc(col, f); };
const zVSiding = (col, s, w0) => (o, u, v) => { let b = w0 || 2; if (MK === 1 && b < 3) b *= 2; o.sp = 0.05; const row = Math.floor(u / b + 1e-4), k = u - row * b, w = LW(); let f = k < w ? 0.68 : 1;
  if (f === 1 && MK > 1) { const kn = Math.floor(v / 5), q = md(v, 5); if (k < 2 * w) f = 1.1; else if (hash(row, kn, s + 5) < 0.1 && q >= 2 && q < 3 && k >= b - 2 * w - 0.01) f = 0.74; } o.c = f === 1 ? col : mulc(col, f); };
const zWasch = (col, s) => (o, u, v) => { o.sp = 0.06; o.c = md(u, 8) < LW() ? mulc(col, 0.68) : md(v, 8) < LW() ? mulc(col, 0.8) : korn(u * 2, v * 2, s) > 0.9 ? mulc(col, 0.84) : col; };
const zLogs = (cm, eck, s, w) => (o, u, v) => { const st = 2.5, k = md(v, st), l = LW(); o.sp = 0.06; const e = u < 1.5 || u > w - 1.5; let f = k < l ? 0.55 : k >= st - (MK === 1 ? 0.6 : 0.75) ? 1.2 : 1;
  if (!e && f === 1 && MK > 1) { const row = Math.floor(v / st), q = md(u + row * 5, 13), h = hash(row, Math.floor((u + row * 5) / 13), s); if (h < 0.3 && q >= 4 && q < 5.5 && k >= 1 && k < 1.5) f = 0.66; else if (h > 0.6 && q >= 6 && q < 10 && k >= 1 && k < 1 + l) f = 0.84; }   // Astloch, kurze Maserung
  o.c = mulc(e ? eck : cm, f); };
function zPlanks(o, u, v, s, hor, c0) { const a = hor ? v : u, b = hor ? u : v, B = MK === 1 ? 4 : 3, row = Math.floor(a / B + 1e-4), k = a - row * B, l = LW(), h = hash(row, 3, s); o.sp = 0.06; const c = c0 || mixc(C.wood, C.wood2, 0.35);
  if (k < l) { o.c = c0 ? mulc(c, 0.5) : mixc(C.gap, c, 0.25); return; } let f = h < 0.3 ? 0.9 : h > 0.75 ? 1.08 : 1;
  if (MK > 1) { const q = md(b + row * 7, 13), g = hash(row, Math.floor((b + row * 7) / 13), s + 2); if (q < l) f *= 0.66; else if (g < 0.3 && q >= 5 && q < 6 && k >= 1.25 && k < 2) f *= 0.64; else if (g > 0.55 && q >= 3 && q < 8 && k >= 1.5 && k < 1.5 + l) f *= 0.84; } o.c = mulc(c, f); }
function zSlate(o, u, v, X, Y, s, c1, c2, c3, mossK) { const RH = MK === 1 ? 4 : 2.5, TW = MK === 1 ? 6 : 4, row = Math.floor(u / RH + 1e-4), ku = u - row * RH, vv = v + (row & 1) * TW / 2, t = Math.floor(vv / TW + 1e-4), kv = vv - t * TW, l = LW(), h = hash(t, row, s); o.sp = 0.12; o.sh = 14;
  let c = mixc(c1, c2, 0.35); if (mossK > -0.5 && fbm(X * 0.09, Y * 0.12 + row * 0.12, s + 4, 2) > 0.64 - mossK) c = mixc(c, C.moss2, 0.55);   // Moos als ganze Reihenstücke
  const dr = md(row, 3) === 2 ? 0.87 : 1; let f = dr; if (ku < l) f = 0.62; else { if (h < 0.05) f = 0.8; else if (h > 0.97) f = 1.12; if (MK > 1) { if (kv < l && (MK > 2 || hash(t >> 1, row >> 1, s + 7) < 0.55)) f *= 0.74; else if (ku >= RH - l) f *= 1.13; } }   // Reihen laufen durch, Traufkante hell, Stöße nur angedeutet
  o.c = f === 1 ? c : mulc(c, f); }
function zStone(o, u, v, X, Y, Z, s, bw, bh, c1, c2) { if (MK === 1) { bw = Math.max(bw, 6); bh = Math.max(bh, 4); } const r = Math.floor(v / bh + 1e-4), uu = u + (r & 1) * bw / 2, b = Math.floor(uu / bw + 1e-4), pu = uu - b * bw, pv = v - r * bh, l = LW(), h = hash(b, r, s); o.sp = 0.06; o.sh = 10; const cm = mixc(c1, c2, 0.4);
  if (pu < l || pv < l) { o.c = mixc(mulc(cm, 0.6), C.mortar, 0.3); return; } let c = h < 0.22 ? mulc(c2, 0.88) : h > 0.85 ? mulc(c1, 1.12) : cm; if (MK > 1 && pv >= bh - l) c = mulc(c, 1.12);
  if (Z < 9 && fbm(b * 0.8, r * 0.7, s + 9, 2) > 0.66) c = mixc(c, C.moss, 0.6); o.c = c; }   // Moos auf ganzen Steinen
const zBlech = (col, s, rost, b0) => (o, u, v) => { const b = MK === 1 ? 4 : b0 || 2, k = md(u, b), l = LW(); let c = mulc(col, k < l ? 0.68 : k < 2 * l && MK > 1 ? 1.1 : 0.95); if (rost !== 0 && fbm(Math.floor(u / b) * 0.9, v * 0.09, s, 2) > (rost ? 1 - rost : 0.72)) c = mixc(c, P.rost, 0.5); o.c = c; o.sp = 0.3; o.sh = 20; };   // Wellblech: Rillen, Rost als ganze Bahnen
function zPave(o, X, Y) { const g = 4, q = Math.floor(Y / g), xx = X + (q & 1) * 2, b = Math.floor(xx / g), l = LW() * (MK === 1 ? 0.6 : 1); if (md(xx, g) < l || md(Y, g) < l) { o.c = mulc(P.stein, 0.68); return; } const h = hash(b, q, 812); o.c = mulc(P.stein, h < 0.18 ? 0.86 : h > 0.88 ? 1.08 : 0.98); }
// Rasen: ruhige Fläche; Büschel aus 3 Halmen und kleine Blüten sitzen in festen Zellen (Bildlage, stehen also immer aufrecht)
function zLawn(o, X, Y) { bild(o, X, Y, 0.3); const zw = 7, zh = 5, r = Math.floor(SY / zh), q = SX + (r & 1) * 3.5, c = Math.floor(q / zw), h = hash(c, r, 818); if (h > 0.4) return; const p = MK, x = Math.floor((q - c * zw - 1 - hash(c, r, 819) * 2) * p + 0.01), y = Math.floor((SY - r * zh - 1 - hash(c, r, 820)) * p + 0.01), hh = MK;
  if (h < 0.1) { const m = MK > 1 ? 1 : 0, w = MK > 2 ? 3 : MK > 1 ? 2 : 1; if (x >= 0 && x < w && y >= 0 && y < w) o.c = h < 0.05 ? P.weiss : P.gelb; return; }
  if (y < 0 || y > hh + 1 || x < 0 || x > 2 * hh) return; const d = Math.abs(x - hh); if (d % 2 === 0 && y >= (d ? 1 : 0)) o.c = mulc(o.c, y <= (d ? 1 : 0) ? 1.25 : 1.12); else if (y > hh) o.c = mulc(o.c, 0.8); }
function zKies(o, X, Y, c1, c2, s) { const n = korn(X * 2, Y * 2, s); o.c = n > 0.9 ? mulc(c1, 1.12) : n < 0.2 ? mulc(c2, 0.84) : mixc(c1, c2, 0.5); }
function zAsph(o, X, Y, c, s) { const n = vnoise(X * 0.16, Y * 0.16, s); o.c = n > 0.78 ? mulc(c, 0.84) : c; }
// Laub: Blattbüschel mit klarer Ober- und Unterkante – normal und HD grob gestuft, 4-fach mit einzelnen Blättern
function zLaub(o, X, Y, Z, s, c1, c2, c3, t2, t3) {
  const nt = NT(); if (nt) { bild(o, X, Y, Z); BL = nt.laub(o, SX, SY, KUG, FAC, s, c1, c2, c3, MK); BL2 = hash(Math.floor(BL * 9973), 7, s); BR = 0; return; }   /* 73-NATUR */
  if (KUG === KUG) {   /* Baumkrone, Busch: drei klare Töne mit gebuchtetem Rand (Blattkanten), dazu wenige einzelne Blätter */
    bild(o, X, Y, Z); const zw = 3.4, zh = 1.9, r = Math.floor(SY / zh), q = SX + (r & 1) * 1.7 + 200, c = Math.floor(q / zw), x = (q - c * zw) / zw * 2 - 1, y = (SY - r * zh) / zh, h = hash(c, r, s), k = KUG + (0.32 - x * x * 0.5) * 0.34 - (y - 0.5) * 0.1 + (h - 0.5) * 0.12; BL = h; BR = 0; o.sp = 0.05;
    const n = k > 0.74 ? 3 : k > 0.22 ? 2 : 1; let col = n === 3 ? mixc(c2, c3, 0.55) : n === 2 ? c2 : mulc(c1, 0.92);
    if (MK > 1 && h < (MK > 2 ? 0.3 : 0.16)) { const d = Math.abs(x) * 1.7, e = y * zh - 0.35 - d * d * 0.35; if (d < 1 && e >= 0 && e < (MK > 2 ? 0.45 : 0.5)) col = mulc(col, n === 1 ? 1.28 : 0.8); }   // einzelnes Blatt: kurzer Bogen
    o.c = col; return; }
  if (MK > 2) { const f = blatt(o, X, Y, Z, s), g = korn(SX * 1.2 + 80, SY * 1.6 + 80, s + 2); o.c = mulc(BL > t3 ? c3 : g > 0.5 ? c2 : c1, f < 1 ? (f < 0.7 ? 0.74 : 0.9) : f > 1.1 ? 1.14 : 1); o.sp = 0.05; return; }
  bild(o, X, Y, Z); const zh = MK === 1 ? 3 : 2.5, zw = MK === 1 ? 5 : 4.5, r = Math.floor(SY / zh), q = SX + (r & 1) * zw / 2 + hash(r, 5, s) * 1.5, c = Math.floor(q / zw), y = SY - r * zh, x = q - c * zw, h = hash(c, r, s); BL = h; BR = 0; const rand = (x < 0.99 || x >= zw - 0.99) && y < 0.99;
  o.sp = 0.05; const b = h > t3 ? c3 : h > t2 ? c2 : c1; o.c = rand ? mulc(c1, 0.8) : y < 0.99 ? mulc(b, 1.2) : y >= zh - (MK === 1 ? 1 : 0.75) ? mulc(b, 0.76) : b; }
/* 57-RUHE << */

// ---------- Material-Bausteine ----------
const vary = (c, x, y, s, k) => RUHE.an ? mulc(c, 1 - k / 2 + korn(x * 2, y * 2, s) * k) /* 57-RUHE */ : MK > 2 ? mulc(c, 1 - k / 2 + (KORN(x * 2, y * 2, s) * 0.6 + h4(x, y, s + 91) * 0.4) * k) : mulc(c, 1 - k / 2 + KORN(x * 2, y * 2, s) * k);
function stoneBlocks(o, u, v, X, Y, Z, s, bw, bh, c1, c2) { if (RUHE.an) return zStone(o, u, v, X, Y, Z, s, bw, bh, c1, c2);   /* 57-RUHE */
  // Bruchstein / Quader
  if (MK > 2) return feinStone(o, u, v, X, Y, Z, s, bw, bh, c1, c2);
  const r = Math.floor(v / bh), off = (r % 2) * bw / 2, b = Math.floor((u + off) / bw);
  const jw = MK > 1 ? 0.5 : 0.8, edge = ((u + off) % bw) < jw || (v % bh) < jw;   // HD: Fuge 1 Punkt, Lichtkante oben, Schattenkante rechts
  let c = mixc(c1, c2, hash(b, r, s)); c = vary(c, u, v, s + 3, 0.18); if (MK > 1 && !edge) c = mulc(c, ((v % bh) >= bh - 0.5 ? 1.12 : 1) * (((u + off) % bw) >= bw - 0.5 ? 0.9 : 1));
  if (edge) c = mulc(C.mortar, 1.2);
  if (fbm(X * 0.15 + Y * 0.1, Z * 0.2, s + 9, 3) > 0.6 && Z < 9) c = mixc(c, C.moss, 0.65);
  o.c = c; o.sp = 0.06; o.sh = 10; if (!edge) o.dn = [(hash(b, r, s + 5) - 0.5) * 0.4, 0, (hash(b, r, s + 6) - 0.5) * 0.3]; else o.dn = [0, 0, -0.2];
}
function plasterTimber(o, u, v, X, Y, Z, s, wlen, wh) { // Fachwerk: Putz + dunkle Balken
  const bx = u % 16, beam = bx < 2 || v < 1.6 || v > wh - 1.6 || Math.abs(v - wh * 0.5) < 0.9 || (Math.abs((bx - 2) - (v - 1.6) * 0.95) < 1.1 && v < wh * 0.5) || u > wlen - 2;
  if (beam) { o.c = vary(mulc(C.beam, 0.9 + hash(Math.floor(u / 16), 1, s) * 0.2), u, v, s, 0.25); o.sp = 0.05; o.dn = [0, 0.15, 0]; return; }
  let c = mixc(C.plaster, C.plasterD, clamp((6 - v) / 6, 0, 1) * 0.6 + fbm(u * 0.25, v * 0.3, s, 3) * 0.35);
  o.c = vary(c, u, v, s + 1, 0.1); o.sp = 0.03;
}
function planks(o, u, v, s, hor) { if (RUHE.an) return zPlanks(o, u, v, s, hor);   /* 57-RUHE */
  // Holzbretter
  if (MK > 2) return feinPlanks(o, u, v, s, hor);
  const a = hor ? v : u, b = hor ? u : v, row = Math.floor(a / 3), gap = (a % 3) < (MK > 1 ? 0.5 : 0.6);
  let c = mixc(C.wood, C.wood2, hash(row, Math.floor((b + row * 7) / 13), s)); c = mulc(c, 0.85 + 0.3 * vnoise(b * 0.6, row * 3 + a * 0.3, s));
  if (gap) c = C.gap; else if (MK > 1) c = mulc(c, ((a % 3) < 1 ? 1.1 : 1) * (0.96 + hash(Math.floor(b * 0.5 + row * 5), Math.floor((a % 3) * 2), s + 2) * 0.08));   // HD: helle Brettkante, Maserung
  o.c = c; o.sp = 0.06; o.dn = gap ? null : [0, 0, (a % 3 - 1.5) * 0.12];
}
function slate(o, u, v, X, Y, s, c1, c2, c3, mossK) { if (RUHE.an) return zSlate(o, u, v, X, Y, s, c1, c2, c3, mossK);   /* 57-RUHE */
  // Schiefer-/Schindeldach
  if (MK > 1) return slateHD(o, u, v, X, Y, s, c1, c2, c3, mossK);
  const row = Math.floor(u / 2.6), t = Math.floor((v + (row % 2) * 2.5) / 5);
  const edge = (u % 2.6) < 0.6 || ((v + (row % 2) * 2.5) % 5) < 0.55;
  const k = hash(t, row, s); let c = k < 0.4 ? c1 : k < 0.8 ? c2 : c3; c = mulc(c, 0.82 + hash(t, row, s + 1) * 0.3);
  const ku = u % 2.6; c = mulc(c, ku < 0.6 ? 0.6 : ku > 1.9 ? 1.14 : edge ? 0.8 : 1);
  if (fbm(X * 0.09, Y * 0.12 + v * 0.05, s + 4, 3) > 0.62 - mossK) c = mixc(c, hash(t, row, s + 2) < 0.5 ? C.moss : C.moss2, 0.65);
  o.c = c; o.sp = 0.18; o.sh = 14; o.dn = [(hash(t, row, s + 3) - 0.5) * 0.25, 0, (u % 2.6) * 0.08];
}
function windowY(m, X0, Z0, w, h, y) { // Fenster in +Y-Wand
  if (m.K > 1) { winHD(m, 'y', y - 0.25, X0, Z0, w, h, { fr: C.beam, old: 1, g0: mixc(C.glass, GLAS_U, 0.5), g1: C.glass, glow: C.warm, lit: 1.5, sill: 0, hd: 0 }); faceHD(m, 'y', y + 0.6, X0 - 0.5, Z0 - 1.5, w + 1, 0.5, 0.4, (o, iu, iv) => { o.c = mulc(C.wood, iv ? 1 : 0.7); }); m.light(X0 + w / 2, y + 4, Z0 + h / 2, 44, C.warm, 1.0, 'win'); return; }
  m.wallY(y, X0, X0 + w, Z0, Z0 + h, (o, u, v) => {
    const fr = u < 1 || v < 1 || u > w - 1 || v > h - 1 || Math.abs(u - w / 2) < 0.5 || Math.abs(v - h / 2) < 0.5;
    o.bias = 0.2; if (fr) { o.c = C.beam; return; } o.c = C.glass; o.sp = 0.9; o.sh = 60; o.e = mulc(C.warm, 1.3 + hash(Math.floor(u), Math.floor(v), 3) * 0.5);
  });
  m.wallY(y + 0.6, X0 - 0.5, X0 + w + 0.5, Z0 - 1.5, Z0 - 0.6, o => { o.c = mulc(C.wood, 0.8); o.bias = 0.4; });
  m.light(X0 + w / 2, y + 4, Z0 + h / 2, 44, C.warm, 1.0, 'win');
}
function windowX(m, Y0, Z0, w, h, x) { // Fenster in +X-Wand
  if (m.K > 1) { winHD(m, 'x', x - 0.25, Y0, Z0, w, h, { fr: C.beam, old: 1, g0: mixc(C.glass, GLAS_U, 0.5), g1: C.glass, glow: C.warm, lit: 1.4, sill: 0, hd: 0 }); m.light(x + 4, Y0 + w / 2, Z0 + h / 2, 44, C.warm, 0.9, 'win'); return; }
  m.wallX(x, Y0, Y0 + w, Z0, Z0 + h, (o, u, v) => {
    const fr = u < 1 || v < 1 || u > w - 1 || v > h - 1 || Math.abs(u - w / 2) < 0.5 || Math.abs(v - h / 2) < 0.5;
    o.bias = 0.2; if (fr) { o.c = C.beam; return; } o.c = C.glass; o.sp = 0.9; o.sh = 60; o.e = mulc(C.warm, 1.2 + hash(Math.floor(u), Math.floor(v), 4) * 0.5);
  });
  m.light(x + 4, Y0 + w / 2, Z0 + h / 2, 44, C.warm, 0.9, 'win');
}
function doorY(m, X0, w, h, y, col) { // Holztür mit Rundbogen
  if (m.K > 1) return doorYHD(m, X0, w, h, y, col);
  m.wallY(y + 0.3, X0, X0 + w, 0, h, (o, u, v) => {
    const cx = w / 2, arc = v > h - cx ? (u - cx) ** 2 + (v - (h - cx)) ** 2 > cx * cx : false;
    if (arc) { o.skip = true; return; }
    const edge = u < 0.8 || u > w - 0.8 || (v > h - cx && (u - cx) ** 2 + (v - (h - cx)) ** 2 > (cx - 0.8) ** 2);
    o.bias = 0.3; o.c = edge ? C.beam : mulc(col || C.woodD, (Math.floor(u / 2) % 2 ? 0.85 : 1) * (0.9 + hash(Math.floor(u / 2), Math.floor(v), 7) * 0.2));
    if (Math.abs(u - w * 0.75) < 0.6 && Math.abs(v - h * 0.45) < 0.6) { o.c = C.gold; o.sp = 0.8; o.sh = 40; }
  });
}
function chimney(m, x0, y0, x1, y1, z0, z1) {
  m.box(x0, y0, z0, x1, y1, z1, (o, u, v, X, Y, Z) => stoneBlocks(o, u, v, X, Y, Z, 31, 3, 2, C.blk2, C.rock2), (o, u, v) => { o.c = (u > 1 && v > 1 && u < x1 - x0 - 1 && v < y1 - y0 - 1) ? C.dark : C.rock2; });
  m.smoke.push([(x0 + x1) / 2, (y0 + y1) / 2, z1 + 1]);
}
const grassTop = (o, u, v, X, Y) => { const g = fbm(X * 0.2, Y * 0.2, 5, 2); o.c = mulc(g > 0.5 ? C.g3 : C.g2, 0.75 + KORN(X * 2, Y * 2, 8) * 0.5); };

// ---------- Gebäude ----------
const BUILD = {};
BUILD.buffet = () => {
  const m = new Model(2, 2), x0 = 3, x1 = 29, y0 = 4, y1 = 27, wh = 25;
  const wall = (o, u, v, X, Y, Z, f) => { if (Z < 5) return stoneBlocks(o, u, v, X, Y, Z, 11, 5, 2.5, C.blk, C.blk2); plasterTimber(o, u, Z - 5, X, Y, Z, 12, f === 'y' ? x1 - x0 : y1 - y0, wh - 5); };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  m.roofX(x0, y0, x1, y1, wh, 15, 3, (o, u, v, X, Y) => slate(o, u, v, X, Y, 21, C.slate, C.slate2, C.slate3, 0.02), (o, u, v, X, Y, Z) => plasterTimber(o, u, v + 3, X, Y, Z, 13, 99, 30));
  chimney(m, 20, 8, 25, 13, wh + 4, wh + 22);
  doorY(m, 20, 8, 14, y1);
  windowY(m, 6, 11, 8, 8, y1 + 0.2); windowX(m, 8, 11, 6, 8, x1 + 0.2); windowX(m, 17, 11, 6, 8, x1 + 0.2);
  // Wirtshausschild
  m.rod([17, y1 + 0.5, 17], [17, y1 + 4, 17], 0.4, o => { o.c = C.iron; o.sp = 0.4; });
  m.wallY(y1 + 4, 14.5, 19.5, 12, 17, (o, u, v) => { const e = u < 0.7 || v < 0.7 || u > 4.3 || v > 4.3; o.c = e ? C.beam : C.wood2; if (!e && (u - 2.5) ** 2 + (v - 2.5) ** 2 < 2.2) o.c = C.gold; o.bias = 0.2; });
  // Fass an der Wand
  m.cyl(7, 30, 2.6, 0, 6, (o, u, v) => { o.c = (v > 1 && v < 1.6) || (v > 4.4 && v < 5) ? C.iron2 : mulc(C.wood, Math.floor(u) % 2 ? 0.85 : 1); o.sp = 0.1; }, (o) => { o.c = C.wood2; });
  m.light(24, y1 + 5, 13, 40, C.warm, 0.8, 'lamp');
  return m.finish();
};
BUILD.mud = () => {
  const m = new Model(2, 2);
  const rim = (o, u, v, X, Y, Z) => stoneBlocks(o, u, v, X, Y, Z, 41, 4, 2, C.rock, C.rock2);
  const rimTop = (o, u, v, X, Y) => { o.c = vary(mixc(C.rock, C.blk, hash(Math.floor(X / 4), Math.floor(Y / 4), 2)), X, Y, 42, 0.25); if (fbm(X * 0.2, Y * 0.2, 43, 2) > 0.62) o.c = mixc(o.c, C.moss, 0.6); };
  // Außenkanten des Beckens
  m.wallX(29, 3, 29, 0, 4, rim); m.wallY(29, 3, 29, 0, 4, rim);
  // Rand oben (Rahmen)
  m.top(3, 3, 29, 7, 4, rimTop); m.top(3, 25, 29, 29, 4, rimTop); m.top(3, 7, 7, 25, 4, rimTop); m.top(25, 7, 29, 25, 4, rimTop);
  // Innenwände
  m.wallX(7, 7, 25, 1.5, 4, rim); m.wallY(7, 7, 25, 1.5, 4, rim);
  // Schlamm
  m.top(7, 7, 25, 25, 2, (o, u, v, X, Y) => { const n = fbm(X * 0.18, Y * 0.18, 44, 3); o.c = mulc(mixc(C.mud, C.mud2, n), 0.9 + hash(Math.floor(X), Math.floor(Y), 45) * 0.15); o.sp = 0.5; o.sh = 45; o.wet = 0.25; o.dn = [(vnoise(X * 0.5, Y * 0.5, 46) - 0.5) * 0.5, (vnoise(X * 0.5, Y * 0.5, 47) - 0.5) * 0.5, 0]; });
  for (const [bx, by, r] of [[12, 13, 1.6], [19, 17, 1.2], [15, 21, 1.0], [20, 11, 0.9]]) m.ell(bx, by, 2, r, r, r * 0.7, o => { o.c = mulc(C.mud2, 1.15); o.sp = 0.8; o.sh = 60; o.wet = 0.8; }, null, 2);
  // Pfosten mit Laterne und Holzschild
  m.box(3.5, 3.5, 4, 5.5, 5.5, 20, (o, u, v) => planks(o, u, v, 48, false));
  m.rod([5, 5, 19], [9, 9, 19], 0.4, o => { o.c = C.iron; });
  m.box(8, 8, 13, 11, 11, 17.5, (o, u, v) => { const g = u > 0.7 && u < 2.3 && v > 0.7 && v < 3.8; o.c = g ? C.glass : C.iron; if (g) { o.e = mulc(C.warm, 2.2); o.sp = 0.8; } else o.sp = 0.5; });
  m.light(9.5, 9.5, 15, 52, C.warm, 1.0, 'lamp');
  // Handtücher auf einer Stange
  m.rod([27, 9, 4], [27, 9, 11], 0.5, o => { o.c = C.wood; }); m.rod([27, 21, 4], [27, 21, 11], 0.5, o => { o.c = C.wood; }); m.rod([27, 9, 11], [27, 21, 11], 0.4, o => { o.c = C.wood; });
  m.wallX(27.6, 11, 15, 6, 10.5, (o, u, v) => { o.c = mulc(C.cream, 0.9 + (Math.floor(v) % 2) * 0.1); o.bias = 0.2; });
  m.wallX(27.6, 16, 19, 7, 10.5, (o, u, v) => { o.c = mulc(C.cloth2, 1 + (Math.floor(v) % 2) * 0.15); o.bias = 0.2; });
  m.steam.push([14, 14, 3], [19, 19, 3]);
  return m.finish();
};
BUILD.sauna = () => {
  const m = new Model(2, 2), x0 = 3, x1 = 24, y0 = 5, y1 = 27, wh = 21;
  const logs = (o, u, v, X, Y, Z, f) => { const row = Math.floor(v / 2.5), k = v % 2.5; o.c = mulc(mixc(C.wood, C.shin, hash(row, Math.floor((u + row * 5) / 11), 51)), 0.75 + Math.sin(k / 2.5 * Math.PI) * 0.35); o.dn = [0, 0, (k - 1.25) * 0.4]; o.sp = 0.06; if ((f === 'y' && (u < 1.5 || u > x1 - x0 - 1.5)) || (f === 'x' && (u < 1.5 || u > y1 - y0 - 1.5))) o.c = mulc(C.wood2, 0.75 + Math.sin(k / 2.5 * Math.PI) * 0.4); };
  m.wallX(x1, y0, y1, 0, wh, logs); m.wallY(y1, x0, x1, 0, wh, logs);
  m.roofX(x0, y0, x1, y1, wh, 11, 3, (o, u, v, X, Y) => slate(o, u, v, X, Y, 52, C.shin, C.shin2, C.shin3, 0.06), (o, u, v) => planks(o, u, v, 53, false));
  m.cyl(19, 11, 1.8, wh + 4, wh + 21, (o, u, v) => { o.c = v > 15 ? C.iron2 : C.iron; o.sp = 0.5; o.sh = 25; }, o => { o.c = C.dark; });
  m.smoke.push([19, 11, wh + 22]);
  doorY(m, 13, 7, 12, y1, C.wood2);
  windowX(m, 12, 10, 6, 6, x1 + 0.2);
  // Holzstapel
  for (let r = 0; r < 4; r++) for (let k = 0; k < 6 - (r % 2); k++) { const yy = 8 + k * 3 + (r % 2) * 1.5, zz = 1.4 + r * 2.6; m.rod([26, yy, zz], [30, yy, zz], 1.3, (o, t, kk) => { o.c = mulc(C.wood, 0.8 + hash(r, k, 54) * 0.3); }); m.wallX(30.1, yy - 1.2, yy + 1.2, zz - 1.2, zz + 1.2, (o, u, v) => { const d = (u - 1.2) ** 2 + (v - 1.2) ** 2; if (d > 1.6) { o.skip = true; return; } o.c = mixc(C.straw, C.wood2, d < 0.5 ? 0.2 : 0.6); o.bias = 0.3; }); }
  // Steine für den Aufguss
  for (let i = 0; i < 5; i++) m.ell(6 + i * 2.4, 30, 1.2, 1.4, 1.2, 1.2, o => { o.c = vary(C.rock2, i, 0, 55, 0.3); });
  m.steam.push([14, 30, 4]);
  return m.finish();
};
BUILD.crypt = () => {
  const m = new Model(2, 2), x0 = 4, x1 = 28, y0 = 5, y1 = 26, wh = 22;
  const st = (o, u, v, X, Y, Z) => stoneBlocks(o, u, v, X, Y, Z, 61, 6, 3, C.crypt, C.crypt2);
  m.box(2, 3, 0, 30, 29.5, 2, st, (o, u, v, X, Y) => { o.c = vary(C.crypt2, X, Y, 62, 0.2); if (fbm(X * 0.2, Y * 0.2, 63, 2) > 0.6) o.c = mixc(o.c, C.moss, 0.6); });
  m.wallX(x1, y0, y1, 2, wh, st); m.wallY(y1, x0, x1, 2, wh, st);
  m.roofX(x0, y0, x1, y1, wh, 10, 2, (o, u, v, X, Y) => { const r = Math.floor(u / 4), e = (u % 4) < 0.7; o.c = mulc(mixc(C.crypt, C.crypt2, hash(r, Math.floor(v / 9), 64)), e ? 0.55 : 0.85 + hash(Math.floor(v), r, 65) * 0.2); if (fbm(X * 0.1, Y * 0.15, 66, 3) > 0.58) o.c = mixc(o.c, C.moss, 0.7); o.sp = 0.1; }, st);
  // Säulen und Bogentür
  m.box(17, y1, 2, 19, y1 + 2, 16, st); m.box(29, y1, 2, 31, y1 + 2, 16, st);
  m.wallY(y1 + 0.3, 19, 29, 2, 15, (o, u, v) => { const c = 5, inA = v < 10 || (u - c) ** 2 + (v - 10) ** 2 < c * c; if (!inA) { o.skip = true; return; } o.bias = 0.3; o.c = C.dark; const g = Math.max(0, 1 - Math.abs(u - c) / 4.5) * Math.max(0, 1 - v / 12); o.e = mulc(C.teal, g * 1.1); });
  m.wallY(y1 + 2, 17, 31, 15, 17, st);
  // Kreuz auf dem First
  m.box(15, 15, wh + 9, 17, 17, wh + 19, (o, u, v, X, Y, Z) => { o.c = vary(C.crypt, u, Z, 67, 0.2); });
  m.box(12, 15, wh + 14, 20, 17, wh + 16, (o, u, v, X, Y, Z) => { o.c = vary(C.crypt, u, Z, 68, 0.2); });
  // Kerzen
  for (const xx of [8, 12]) { m.cyl(xx, y1 + 2, 0.7, 2, 4.5, o => { o.c = C.cream; o.sp = 0.2; }); m.ell(xx, y1 + 2, 5.3, 0.5, 0.5, 0.9, o => { o.c = C.warm; o.e = mulc(C.warm, 3); }); }
  m.light(24, y1 + 4, 6, 50, C.teal, 1.3, 'crypt');
  m.light(10, y1 + 3, 6, 26, C.warm, 0.7, 'lamp');
  return m.finish();
};
BUILD.gym = () => {
  const m = new Model(3, 2);
  m.top(2, 2, 46, 30, 0.6, (o, u, v, X, Y) => { const n = fbm(X * 0.12, Y * 0.12, 71, 3); o.c = mulc(mixc(C.sand, C.sand2, n), 0.85 + KORN(X * 2, Y * 2, 72) * 0.25); if (hash(Math.floor(X), Math.floor(Y), 73) < 0.03) o.c = C.peb[1]; o.dn = [(vnoise(X * 0.4, Y * 0.4, 74) - 0.5) * 0.3, 0, 0]; o.noH = true; });
  const post = (x, y, h) => { m.box(x, y, 0, x + 1.8, y + 1.8, h, (o, u, v) => { o.c = mulc(C.wood2, 0.8 + hash(x, y, 75) * 0.3); o.dn = [0, 0, (Math.floor(v) % 3 === 0) ? -0.2 : 0]; }); m.top(x + 0.4, y + 0.4, x + 1.4, y + 1.4, h + 1, o => { o.c = C.wood; }); };
  for (let x = 2; x <= 45; x += 2.2) post(x, 2, 11 + hash(x, 1, 76) * 2);
  for (let y = 4.2; y <= 29; y += 2.2) post(2, y, 11 + hash(y, 2, 77) * 2);
  // Seil vorne
  for (const [a, b] of [[[4, 30, 6], [20, 30, 6]], [[28, 30, 6], [45, 30, 6]], [[45, 4, 6], [45, 30, 6]]]) m.rod(a, b, 0.35, o => { o.c = C.rope; });
  post(3, 29, 8); post(19.5, 29, 8); post(28, 29, 8); post(44.5, 29, 8); post(44.5, 3, 8); post(44.5, 16, 8);
  // Übungspuppe
  m.cyl(14, 14, 0.9, 0, 14, o => { o.c = C.wood; });
  m.rod([9, 14, 11], [19, 14, 11], 0.6, o => { o.c = C.wood; });
  m.ell(14, 14, 9, 3.4, 3.4, 5, (o, t, p, X, Y, Z) => { o.c = mulc(C.straw, 0.75 + 0.35 * hash(Math.floor(t * 6), Math.floor(Z), 78)); if (Math.abs(Z - 9) < 0.6) o.c = C.rope; });
  m.ell(14, 14, 15.5, 2.3, 2.3, 2.3, (o, t, p, X, Y, Z) => { o.c = mulc(C.cloth, 0.9 + hash(Math.floor(t * 4), Math.floor(Z), 79) * 0.2); });
  // Waffenständer
  m.box(32, 6, 0, 42, 7.5, 1.5, o => { o.c = C.wood2; }); m.box(32, 6, 9, 42, 7.5, 10.5, o => { o.c = C.wood2; });
  for (let k = 0; k < 4; k++) { const x = 33.5 + k * 2.5; m.rod([x, 7, 0.5], [x, 7.5, 14], 0.35, o => { o.c = k % 2 ? C.wood : C.iron2; o.sp = k % 2 ? 0.1 : 0.6; o.sh = 30; }); }
  m.ell(36, 22, 1.6, 3, 3, 1.6, o => { o.c = C.iron2; o.sp = 0.6; o.sh = 30; }, null, 0.5);
  // Fackeln
  for (const [x, y] of [[8, 29], [40, 29]]) { m.cyl(x, y, 0.6, 0, 14, o => { o.c = C.wood2; }); m.cyl(x, y, 1.1, 13, 15, o => { o.c = C.iron; }); m.ell(x, y, 16.5, 1.1, 1.1, 2.2, o => { o.c = C.fire; o.e = mulc(C.fire, 3.2); }); m.light(x, y + 1, 17, 52, C.fire, 1.1, 'fire'); }
  return m.finish();
};
BUILD.smith = () => {
  const m = new Model(2, 2), x0 = 3, x1 = 29, y0 = 3, y1 = 19, wh = 23;
  const wall = (o, u, v, X, Y, Z, f) => { if (Z < 9) return stoneBlocks(o, u, v, X, Y, Z, 81, 5, 3, C.blk, C.rock2); planks(o, u, v, 82, false); };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  m.roofX(x0, y0, x1, y1, wh, 10, 3, (o, u, v, X, Y) => slate(o, u, v, X, Y, 83, C.slate3, C.slate, C.iron2, 0.0), (o, u, v) => planks(o, u, v, 84, false));
  doorY(m, 20, 7, 12, y1, C.woodD); windowY(m, 8, 10, 6, 5, y1 + 0.2);
  // Esse vorne mit Glut
  const brick = (o, u, v, X, Y, Z) => stoneBlocks(o, u, v, X, Y, Z, 85, 3, 1.5, lin('#7a4a36'), lin('#5e3a2c'));
  m.box(3, 21, 0, 13, 30, 8, brick, (o, u, v) => { const inner = u > 2 && u < 8 && v > 2 && v < 7; o.c = inner ? lin('#3a1606') : lin('#5e3a2c'); if (inner) { o.e = mulc(C.fire, 1.4 + KORN(u * 2, v * 2, 86) * 2.2); o.c = lin('#2a1004'); } });
  m.box(5, 22, 8, 11, 26, 30, brick); m.smoke.push([8, 24, 31]);
  m.light(8, 26, 12, 58, C.fire, 1.4, 'fire');
  // Amboss
  m.box(17, 25, 0, 20, 27, 4, o => { o.c = C.wood2; });
  m.box(15.5, 24.5, 4, 21.5, 27.5, 6.5, o => { o.c = C.iron2; o.sp = 0.7; o.sh = 40; });
  m.box(21.5, 25.3, 5, 24, 26.7, 6.5, o => { o.c = C.iron2; o.sp = 0.7; o.sh = 40; });
  // Wassertrog
  m.box(24, 22, 0, 30, 26, 4, (o, u, v) => planks(o, u, v, 87, true), (o, u, v) => { const in_ = u > 0.8 && v > 0.8 && u < 5.2 && v < 3.2; o.c = in_ ? C.water : C.wood2; if (in_) { o.sp = 0.9; o.sh = 80; o.wet = 1; } });
  return m.finish();
};
BUILD.fog = () => {
  const m = new Model(2, 2);
  m.box(3, 3, 0, 29, 29, 2.5, (o, u, v, X, Y, Z) => stoneBlocks(o, u, v, X, Y, Z, 91, 5, 2.5, C.rock, C.rock2), (o, u, v, X, Y) => { o.c = vary(C.rock2, X, Y, 92, 0.25); if (fbm(X * 0.2, Y * 0.2, 93, 2) > 0.6) o.c = mixc(o.c, C.moss, 0.6); });
  // Kessel
  m.cyl(15, 17, 8, 2.5, 12, (o, u, v) => { const band = (v > 2 && v < 3.2) || (v > 7.5 && v < 8.7); o.c = band ? C.copper2 : mulc(C.iron, 1 + 0.2 * Math.sin(u)); o.sp = band ? 0.85 : 0.4; o.sh = band ? 45 : 20; }, (o, X, Y) => { const r = Math.hypot(X, Y); if (r > 6.8) { o.c = C.iron2; return; } o.c = lin('#1c4a42'); o.e = mulc(C.teal, 0.8 + 0.6 * vnoise(X * 0.6, Y * 0.6, 94)); o.sp = 0.9; o.sh = 80; o.wet = 1; });
  for (let k = 0; k < 4; k++) m.cyl(15 + Math.cos(k * 1.57 + 0.78) * 7, 17 + Math.sin(k * 1.57 + 0.78) * 7, 1, 0, 3, o => { o.c = C.iron2; });
  // Glastank
  m.cyl(24, 7, 3.6, 2.5, 19, (o, u, v) => { const frame = v < 1.2 || v > 15.3; if (frame) { o.c = C.copper; o.sp = 0.8; o.sh = 40; return; } o.c = lin('#173c38'); o.sp = 1.0; o.sh = 90; o.e = mulc(C.teal, 0.9 + 0.5 * Math.sin(v * 0.9 + u)); }, o => { o.c = C.copper2; o.sp = 0.8; });
  // Rohre
  m.rod([24, 10, 15], [24, 14, 15], 0.8, o => { o.c = C.copper2; o.sp = 0.85; o.sh = 45; });
  m.rod([24, 14, 15], [20, 17, 12], 0.8, o => { o.c = C.copper2; o.sp = 0.85; o.sh = 45; });
  m.rod([8, 24, 3], [8, 24, 20], 1.2, o => { o.c = C.copper; o.sp = 0.8; o.sh = 40; });
  m.rod([8, 24, 20], [12, 20, 22], 1.2, o => { o.c = C.copper; o.sp = 0.8; o.sh = 40; });
  m.cone(12, 20, 2.6, 1.2, 20, 4, o => { o.c = C.copper2; o.sp = 0.8; o.sh = 40; });
  // Zahnrad / Kurbel
  m.wallY(29.5, 18, 26, 3, 11, (o, u, v) => { const d = Math.hypot(u - 4, v - 4); if (d > 4 || (d > 3 && Math.floor(Math.atan2(v - 4, u - 4) * 2.5) % 2)) { o.skip = true; return; } o.c = d < 1 ? C.iron : C.copper; o.sp = 0.7; o.sh = 35; o.bias = 0.2; });
  m.fogE.push([15, 17, 13], [12, 20, 25]);
  m.light(15, 17, 16, 52, C.teal, 1.2, 'crypt');
  return m.finish();
};
BUILD.pumpkin = () => {
  const m = new Model(1, 1, 60);
  m.top(1.5, 1.5, 14.5, 14.5, 0.8, (o, u, v, X, Y) => { o.c = mulc(mixc(C.soil, C.dirt2, fbm(X * 0.3, Y * 0.3, 101, 2)), 0.8 + KORN(X * 2, Y * 2, 102) * 0.4); if ((Math.floor(Y) % 4) === 0) o.c = mulc(o.c, 0.7); o.noH = true; });
  const pk = (x, y, r, carved) => {
    m.ell(x, y, r * 0.8, r, r, r * 0.8, (o, t, p, X, Y, Z) => { const rib = Math.cos(t * 8); o.c = mulc(mixc(C.pumpkin, C.pumpkin2, 0.5 - rib * 0.5), 0.9 + hash(Math.floor(t * 5), Math.floor(p * 4), 103) * 0.15); o.sp = 0.35; o.sh = 22; o.dn = [-Math.sin(t * 8) * Math.sin(t) * 0.4, Math.sin(t * 8) * Math.cos(t) * 0.4, 0];
      if (carved) { const lx = (X - x) - (Y - y), lz = Z - r * 0.8; const face = (Y - y) + (X - x) > r * 0.6; if (face && ((Math.abs(lx + 2.2) < 1.1 && lz > 0.3 && lz < 1.8 - Math.abs(lx + 2.2)) || (Math.abs(lx - 2.2) < 1.1 && lz > 0.3 && lz < 1.8 - Math.abs(lx - 2.2)) || (Math.abs(lx) < 3 && lz < -0.6 && lz > -1.8 + Math.abs(lx) * 0.2 && Math.floor(lx + 4) % 2))) { o.c = lin('#3a1a04'); o.e = mulc(C.warm, 2.6); } } }, null, 0.4);
    m.rod([x, y, r * 1.5], [x + 0.5, y - 0.3, r * 1.5 + 2], 0.5, o => { o.c = C.stem; });
  };
  pk(5, 5, 3.2); pk(11, 9, 3.8, true); pk(5, 12, 2.6);
  for (const [x, y] of [[9, 3.5], [13, 4], [2.5, 8.5], [9, 13.5]]) m.ell(x, y, 1, 2.2, 1.6, 0.6, o => { o.c = vary(C.leaf2, x, y, 104, 0.3); o.sp = 0.15; });
  m.light(12, 13, 4, 30, C.warm, 0.8, 'lamp');
  return m.finish();
};
BUILD.lamp = () => {
  const m = new Model(1, 1, 70);
  m.box(6, 6, 0, 10, 10, 2, (o, u, v, X, Y, Z) => stoneBlocks(o, u, v, X, Y, Z, 111, 4, 1, C.rock, C.rock2));
  m.box(7.4, 7.4, 2, 8.6, 8.6, 25, o => { o.c = C.iron2; o.sp = 0.6; o.sh = 30; });
  m.box(6.5, 6.5, 24, 9.5, 9.5, 25, o => { o.c = C.iron2; o.sp = 0.5; });
  m.cyl(8, 8, 2.4, 25.5, 31, (o, u, v) => { const bar = Math.abs(((u / 2.4 + 0.4) % 1.57) - 0.78) > 0.68; if (bar) { o.c = C.iron; o.sp = 0.5; o.sh = 30; return; } o.c = lin('#e8b060'); o.e = mulc(lin('#ffc070'), 2.4 + 0.6 * Math.sin(v * 0.7)); o.sp = 0.5; });
  m.cyl(8, 8, 2.9, 24.6, 25.4, o => { o.c = C.iron2; o.sp = 0.5; }, o => { o.c = C.iron2; });
  m.cone(8, 8, 3.6, 0.5, 31.5, 3.5, o => { o.c = C.iron2; o.sp = 0.55; o.sh = 30; }); m.ell(8, 8, 35.6, 0.8, 0.8, 0.8, o => { o.c = C.iron2; o.sp = 0.6; });
  m.light(8, 8, 28.5, 78, lin('#ffb868'), 1.3, 'lamp');
  return m.finish();
};
BUILD.grave = () => {
  const m = new Model(1, 1, 60);
  m.ell(8, 9.5, 0, 5.5, 4.2, 2, (o, t, p, X, Y, Z) => { o.c = mulc(fbm(X * 0.4, Y * 0.4, 121, 2) > 0.5 ? C.g2 : C.soil, 0.8 + KORN(X * 2, Y * 2, 122) * 0.4); }, null, 0);
  m.box(3.5, 4, 0, 12.5, 6, 13, (o, u, v, X, Y, Z, f) => { const w = f === 'y' ? 9 : 2, cx = w / 2, top = 9.5; if (f === 'y' && v > top && (u - cx) ** 2 + (v - top) ** 2 > cx * cx) { o.skip = true; return; } let c = vary(C.crypt2, u, v, 123, 0.22); if (fbm(X * 0.3, Z * 0.3, 124, 2) > 0.58) c = mixc(c, C.moss, 0.7); if (f === 'y' && ((Math.abs(u - cx) < 0.5 && v > 4 && v < 10) || (Math.abs(v - 8.2) < 0.5 && Math.abs(u - cx) < 2))) c = mulc(c, 0.45); o.c = c; o.sp = 0.08; }, (o, u, v) => { o.c = C.crypt2; });
  m.wallX(12.5, 4, 6, 9.5, 13.5, o => { o.skip = true; });
  m.ell(8, 5, 9.6, 4.5, 1, 4.2, (o, t, p, X, Y, Z) => { o.c = vary(C.crypt2, X, Z, 125, 0.2); }, null, 9.6);
  for (const [x, y] of [[4, 11], [11, 12]]) m.ell(x, y, 1.2, 1, 1, 1.6, o => { o.c = C.fl[2]; o.sp = 0.2; });
  return m.finish();
};
// ---------- Natur ----------
BUILD.pine = (v) => {
  const m = new Model(1, 1, 90), s = [1, 1.15, 0.9, 1.25][v & 3], H = 36 * s, R0 = 9.5 * s;
  m.cyl(8, 8, 1.3, 0, 7, (o, u, vv, X, Y, Z) => { const nt = NT(); if (nt) { bild(o, X, Y, Z); return nt.borke(o, SX, SY, MK, C.bark, 131, 1.2); } o.c = mulc(C.bark, 0.8 + hash(Math.floor(u * 2), Math.floor(vv), 131) * 0.4); });
  const tiers = 4;
  for (let t = 0; t < tiers; t++) {
    const z0 = 5 * s + t * (H - 6 * s) / tiers * 0.95, r = R0 * (1 - t / (tiers + 0.6)), h = r * 1.35;
    m.cone(8, 8, r, 0.4, z0, h, (o, a, k, X, Y, Z) => { const nt = NT(); if (nt) { bild(o, X, Y, Z); return nt.tanne(o, SX, SY, k, a, r, 132 + t, MK, C.needle, C.needle2, C.needle3); } /* 73-NATUR */ const nd = KORN(X * 2, Z * 2, 132 + t); if (RUHE.an) { if (k < 0.12 && Math.floor(a * 7) % 2) { o.skip = true; return; } bild(o, X, Y, Z); const zw = 4, r2 = Math.floor(SY / 3), e = md(SX + (r2 & 1) * 2, zw), y2 = SY - r2 * 3; const hell = mixc(C.needle, C.needle2, 0.75); o.c = k < 0.16 ? mixc(C.needle2, C.needle3, 0.35) : k < 0.3 ? hell : y2 < 0.99 && e >= 1 && e < 3 && hash(Math.floor((SX + (r2 & 1) * 2) / zw), r2, 134 + t) < 0.5 ? hell : k > 0.74 ? mulc(C.needle, 0.74) : C.needle; o.sp = 0.03; return; } if (k < 0.12 && nd < 0.45) { o.skip = true; return; } o.c = mulc(nd > 0.66 ? C.needle2 : nd > 0.93 ? C.needle3 : C.needle, 0.7 + nd * 0.55 + (1 - k) * 0.1); if (k < 0.15 && nd > 0.7) o.c = C.needle3; o.sp = 0.04; o.dn = [(nd - 0.5) * 0.6, (KORN(Y * 2, Z * 2, 133) - 0.5) * 0.6, 0.2]; });
  }
  return m.finish();
};
BUILD.dead = (v) => {
  const m = new Model(1, 1, 80), r = (a, b) => hash(v, a, b);
  const bark = (o, t, k, X, Y, Z) => { const nt = NT(); if (nt) { bild(o, X, Y, Z); return nt.borke(o, SX, SY, MK, C.bark2, 141, 1.15); } o.c = mulc(C.bark2, 0.8 + hash(Math.floor(t * 3), Math.floor(k * 10), 141) * 0.5); };
  m.rod([8, 8, 0], [8.5, 8, 22], 1.6, bark);
  for (let i = 0; i < 5; i++) { const z = 8 + i * 3.2, a = r(i, 1) * 6.28, L = 6 + r(i, 2) * 5; const e = [8 + Math.cos(a) * L, 8 + Math.sin(a) * L, z + 4 + r(i, 3) * 6]; m.rod([8, 8, z], e, 0.7, bark); m.rod(e, [e[0] + Math.cos(a + 0.8) * 3, e[1] + Math.sin(a + 0.8) * 3, e[2] + 3], 0.35, bark); }
  return m.finish();
};
BUILD.bush = (v) => {
  const m = new Model(1, 1, 50);
  const blobs = [[7, 7, 4.5, 5], [10.5, 9.5, 3.8, 4], [5.5, 10.5, 3.5, 3.6], [9, 5, 3.2, 3.5]].slice(0, 3 + (v & 1));
  for (const [x, y, rr, z] of blobs) m.ell(x, y, z * 0.75, rr, rr, z * 0.9, (o, t, p, X, Y, Z) => { const n = KORN(X * 2, Y * 2 + Z * 2, 151); if (p > 2.6) { o.skip = true; return; } if (MK > 2 || RUHE.an) { laubF(o, X, Y, Z, 151, C.leaf, C.leaf2, P.laub, 0.5, 0.9); if (NT()) { if (v & 2) fruchtF(o, 155, 0.17, lin('#b8283e')); return; } /* 73-NATUR */ if (v & 2 && BL > 0.93 && !BR) { o.c = mulc(lin('#a8243a'), 0.8 + BL2 * 0.5); o.sp = 0.5; o.sh = 30; } return; } o.c = mulc(n > 0.55 ? C.leaf2 : C.leaf, 0.7 + n * 0.55); o.sp = 0.08; o.dn = [(n - 0.5) * 0.9, (KORN(Z * 2, X * 2, 152) - 0.5) * 0.9, 0]; if (v & 2 && n > 0.965) { o.c = lin('#a8243a'); o.sp = 0.5; o.sh = 30; } });
  return m.finish();
};
BUILD.flowers = () => {
  const m = new Model(1, 1, 50);
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, x = 8 + Math.cos(a) * 6, y = 8 + Math.sin(a) * 6; m.ell(x, y, 0.6, 1.3, 1.3, 1.1, o => { o.c = vary(C.rock, x, y, 161, 0.35); }); }
  m.top(2.5, 2.5, 13.5, 13.5, 0.7, (o, u, v, X, Y) => { if ((X - 8) ** 2 + (Y - 8) ** 2 > 30) { o.skip = true; return; } o.c = mulc(C.soil, 0.8 + KORN(X * 2, Y * 2, 162) * 0.4); o.noH = true; });
  for (let k = 0; k < 22; k++) { const a = hash(k, 1, 163) * 6.28, rr = Math.sqrt(hash(k, 2, 163)) * 4.6, x = 8 + Math.cos(a) * rr, y = 8 + Math.sin(a) * rr, h = 2 + hash(k, 3, 163) * 3.5, col = C.fl[[0, 1, 2, 3, 1, 2][k % 6]];
    m.rod([x, y, 0.5], [x, y, h], 0.25, o => { o.c = C.leaf2; });
    m.ell(x, y, h + 0.3, 1.0, 1.0, 0.6, o => { o.c = mulc(col, 0.9 + hash(k, 4, 164) * 0.2); o.sp = 0.2; });
    if (k % 3 === 0) m.ell(x + 0.8, y, 1.5, 1.2, 0.6, 0.4, o => { o.c = C.leaf; }); }
  return m.finish();
};
BUILD.rock = (v) => {
  const m = new Model(1, 1, 50), s = [1, 0.8, 1.15, 0.9][v & 3];
  m.ell(8, 8.5, 1, 6 * s, 5 * s, 4.5 * s, (o, t, p, X, Y, Z) => { const nt = NT(); if (nt) { bild(o, X, Y, Z); return nt.fels(o, SX, SY, FAC, 171 + v, MK, C.rock, C.rock2, C.moss, p < 0.95 && fbm(X * 0.25, Y * 0.25, 173 + v, 2) > 0.53 ? 1 : 0); } /* 73-NATUR */ const n = fbm(X * 0.3, Y * 0.3 + Z * 0.3, 171 + v, 3); if (RUHE.an) { o.c = n > 0.56 ? C.rock2 : C.rock; if (p < 0.9 && fbm(X * 0.25, Y * 0.25, 173 + v, 2) > 0.55) o.c = C.moss; o.sp = 0.06; return; } o.c = mulc(mixc(C.rock, C.rock2, n), 0.8 + KORN(X * 2, Z * 2, 172) * 0.3); if (p < 0.9 && fbm(X * 0.25, Y * 0.25, 173 + v, 2) > 0.5) o.c = mixc(o.c, C.moss, 0.75); o.sp = 0.1; o.sh = 12; }, (t, p) => 0.85 + 0.25 * fbm(Math.cos(t) * 1.5 + 5, Math.sin(t) * 1.5 + p, 174 + v, 3), 0);
  if (v & 1) m.ell(13, 12, 0.5, 2, 1.7, 1.6, o => { o.c = vary(C.rock2, 1, 1, 175, 0.3); }, null, 0);
  return m.finish();
};
BUILD.glow = () => {
  const m = new Model(1, 1, 40);
  for (const [x, y, h, r] of [[6, 7, 4, 2.2], [10, 10, 3, 1.7], [9, 5, 2.2, 1.3], [5, 11, 1.8, 1.1]]) {
    m.cyl(x, y, r * 0.35, 0, h, o => { o.c = C.cream; o.sp = 0.1; });
    m.ell(x, y, h, r, r, r * 0.75, (o, t, p) => { o.c = lin('#2a8a80'); o.e = mulc(C.teal, p < 1.2 ? 1.6 : 0.8); o.sp = 0.5; o.sh = 30; }, null, h);
  }
  m.light(8, 9, 4, 30, C.teal, 0.9, 'crypt');
  return m.finish();
};
BUILD.cave = () => {
  const m = new Model(3, 3, 130);
  m.ell(24, 21, 0, 21, 19, 26, (o, t, p, X, Y, Z) => {
    const n = fbm(X * 0.12, Y * 0.12 + Z * 0.15, 181, 4), nx = (X - 24), lz = Z, ent = (Y - 21) + (X - 24) * 0.0 > 6 && Math.abs(nx) < 7 && lz < 15 && (nx * nx) / 49 + ((lz - 0) * (lz - 0)) / 225 < 1;
    if (ent) { o.c = C.dark; const g = Math.max(0, 1 - Math.hypot(nx / 7, lz / 15)); o.e = mulc(lin('#ffb040'), g * g * 0.5); o.sp = 0; return; }
    o.c = mulc(mixc(C.rock, C.rock2, n), 0.75 + hash(Math.floor(X), Math.floor(Z * 1.5), 182) * 0.35);
    const flat = p < 1.0; if (flat && fbm(X * 0.1, Y * 0.1, 183, 3) > 0.45) o.c = mixc(o.c, fbm(X * 0.3, Y * 0.3, 184, 2) > 0.5 ? C.g2 : C.moss, 0.8);
    o.sp = 0.08; o.sh = 10;
  }, (t, p) => 0.82 + 0.3 * fbm(Math.cos(t) * 2 + 3, Math.sin(t) * 2 + p * 1.5, 185, 4), 0);
  // Goldhaufen vor dem Eingang
  for (let k = 0; k < 9; k++) m.ell(21 + hash(k, 1, 186) * 6, 40 + hash(k, 2, 186) * 3, 0.5, 1, 1, 0.7, o => { o.c = C.gold; o.sp = 0.9; o.sh = 50; });
  for (const x of [13, 35]) { m.cyl(x, 42, 2.2, 0, 7, o => { o.c = C.iron; o.sp = 0.4; }, (o) => { o.c = lin('#3a1606'); o.e = mulc(C.fire, 2.6); }); m.ell(x, 42, 8, 1.6, 1.6, 2.6, o => { o.c = C.fire; o.e = mulc(C.fire, 3.2); }); m.light(x, 43, 10, 60, C.fire, 1.2, 'fire'); }
  return m.finish();
};
BUILD.chest = (open) => {
  const m = new Model(1, 1, 50);
  const wd = (o, u, v) => { o.c = (Math.floor(v) === 2 || Math.floor(v) === 5 || u < 0.8 || u > 7.2) ? C.iron2 : mulc(C.wood, Math.floor(v / 1.5) % 2 ? 0.85 : 1); o.sp = 0.15; };
  m.box(4, 5, 0, 12, 11, 6, wd, (o, u, v) => { if (open && u > 0.8 && v > 0.8 && u < 7.2 && v < 5.2) { o.c = C.dark; return; } o.c = mulc(C.wood, 0.9); });
  if (!open) { m.roofX(4, 5, 12, 11, 6, 2.5, 0.3, o => { o.c = mulc(C.wood2, 0.95); o.sp = 0.15; }, (o) => { o.c = C.wood; }); m.wallY(11.4, 7.3, 8.7, 3.5, 6.5, o => { o.c = C.gold; o.sp = 0.9; o.sh = 50; o.bias = 0.2; }); }
  else { m.wallY(5, 4, 12, 6, 12, (o, u, v) => { o.c = mulc(C.wood2, 0.8); }); for (let k = 0; k < 4; k++) m.ell(6 + k * 1.5, 8, 5.4, 0.9, 0.9, 0.5, o => { o.c = C.gold; o.sp = 0.9; o.sh = 50; }); }
  return m.finish();
};

// =====================================================================================
// ---------- Nebeltal '85: Palette, Material und Bauteile (Agent KUNST) ----------
// =====================================================================================
const P = {
  rosa: lin('#e9a8b6'), rosaD: lin('#c97f92'), mint: lin('#a6d8be'), mintD: lin('#72b294'), tuerkis: lin('#46b4ac'), tuerkisD: lin('#2c8a86'),
  koralle: lin('#ea7f68'), koralleD: lin('#c75d4a'), senf: lin('#dcab3c'), senfD: lin('#b4842a'), creme: lin('#f0e4c6'), cremeD: lin('#d6c6a0'),
  braun: lin('#8a5a34'), braunD: lin('#5e3c22'), orange: lin('#dc7a32'), himmel: lin('#8fc0dc'), flieder: lin('#b8a2d8'), weiss: lin('#f2efe6'),
  klinker: lin('#aa553c'), klinker2: lin('#8c4232'), klinkerG: lin('#c9a468'), klinkerG2: lin('#b08a54'), fuge: lin('#6e5a4c'),
  beton: lin('#b4b0a4'), betonD: lin('#8e8a80'), asphalt: lin('#44464c'), asphalt2: lin('#3a3c42'), stein: lin('#a8a296'), steinD: lin('#857f74'),
  blech: lin('#9eaab0'), blechD: lin('#6e7a82'), rost: lin('#8a5234'), chrom: lin('#d0d8e0'), schwarz: lin('#1a1a20'), anthr: lin('#3a3e46'),
  zRot: lin('#b4533a'), zRot2: lin('#9a4230'), zRot3: lin('#c6654a'), zBraun: lin('#6e4a36'), zBraun2: lin('#5c3c2c'), zBraun3: lin('#7e5840'),
  zGrau: lin('#4e545e'), zGrau2: lin('#5c6470'), zGrau3: lin('#424851'), zGruen: lin('#4e6e58'), zGruen2: lin('#426050'), zGruen3: lin('#5c7e66'),
  kupfer: lin('#5ea890'), kupferD: lin('#3e8470'), scheune: lin('#a83a2e'), scheuneD: lin('#7e2a22'),
  glas: lin('#27394a'), glasT: lin('#5a8ea8'), warm: lin('#ffb866'), kalt: lin('#bfe6ff'),
  nPink: lin('#ff4fa6'), nCyan: lin('#3fe6ff'), nGelb: lin('#ffe34f'), nGruen: lin('#5dff8a'), nRot: lin('#ff4a3a'), nBlau: lin('#4a7dff'), nLila: lin('#b06aff'),
  rasen: lin('#4e8a34'), rasen2: lin('#5c9a3c'), hecke: lin('#2e5a2a'), hecke2: lin('#3e6e34'), laub: lin('#3f7a30'), laub2: lin('#58963c'), laubH: lin('#7ab04a'),
  kies: lin('#b0a68e'), kies2: lin('#968c76'), erde: lin('#5a4230'), erde2: lin('#6e5440'), stroh: lin('#d8bc62'), holzH: lin('#c89a5c'), holzM: lin('#a0723e'),
  rot: lin('#c8342c'), gelb: lin('#f0c82c'), blau: lin('#2c5cb0'), gruen: lin('#2e8a3e'), gold: lin('#e8b84a'), brot: lin('#c88a3a'), brotD: lin('#9a5e22'),
};
const GLAS_O = lin('#5f8aa2'), GLAS_U = lin('#2f4a60');   // Fensterglas: oben Himmelsspiegelung, unten dunkel
const pick = (v, arr) => arr[((v | 0) % arr.length + arr.length) % arr.length];
const E = (c, k) => mulc(c, k);
const WALLS = [P.creme, P.rosa, P.mint, P.senf, P.himmel, P.koralle, P.flieder, P.weiss];
const TILES = [[P.zRot, P.zRot2, P.zRot3], [P.zBraun, P.zBraun2, P.zBraun3], [P.zGrau, P.zGrau2, P.zGrau3], [P.zGruen, P.zGruen2, P.zGruen3]];

// Stab ohne Verjüngung
MP.tube = function (a, b, r, mat) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1e-6, fn = this.K > 2, ST = fn ? this.hsOn() : 0.5, n = Math.ceil(L / (fn ? 0.8 * ST : 0.4));
  const u = Math.abs(d[2]) / L < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let p1 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]; const l1 = Math.hypot(...p1); p1 = p1.map(v => v / l1);
  let p2 = [d[1] * p1[2] - d[2] * p1[1], d[2] * p1[0] - d[0] * p1[2], d[0] * p1[1] - d[1] * p1[0]]; const l2 = Math.hypot(...p2); p2 = p2.map(v => v / l2);
  const na = Math.max(6, Math.ceil(2 * Math.PI * r / (fn ? 0.8 * ST : 0.4)));
  for (let i = 0; i <= n; i++) { const k = i / n; for (let j = 0; j < na; j++) { const t = j / na * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); const nx = p1[0] * c + p2[0] * s, ny = p1[1] * c + p2[1] * s, nz = p1[2] * c + p2[2] * s; if (fn && this.weg(nx, ny, nz)) continue; const o = this.reset(); mat(o, t, k, a[0] + d[0] * k + nx * r, a[1] + d[1] * k + ny * r, a[2] + d[2] * k + nz * r); this.put(a[0] + d[0] * k + nx * r, a[1] + d[1] * k + ny * r, a[2] + d[2] * k + nz * r, nx, ny, nz); } }
  if (fn) this.hsOff();
};
MP.poly = function (pts, r, mat) { for (let i = 0; i < pts.length - 1; i++) this.tube(pts[i], pts[i + 1], r, mat); };
// Walmdach / Zeltdach: zb = Höhe an der Traufe (Rand inkl. Überstand)
MP.hip = function (x0, y0, x1, y1, zb, rise, ov, mat) {
  const X0 = x0 - ov, X1 = x1 + ov, Y0 = y0 - ov, Y1 = y1 + ov, dm = Math.min(X1 - X0, Y1 - Y0) / 2, s = rise / dm, hd = this.K > 1, fn = this.K > 2, ST = fn ? this.hsOn() : 0.5, dS = hd ? ST * 0.5 : 0.5, Lh = Math.sqrt(1 + s * s), pe = hd ? 'putE' : 'put', own = hd && this.ownRoof(x0, y0, x1, y1, zb);
  for (let Y = Y0; Y <= Y1 + 1e-6; Y += dS) for (let X = X0; X <= X1 + 1e-6; X += dS) {
    const a = X - X0, b = X1 - X, c = Y - Y0, d = Y1 - Y, q = Math.min(a, b, c, d), Z = zb + q * s;
    let nx = 0, ny = 0; if (q === b) nx = s; else if (q === d) ny = s; else if (q === a) nx = -s; else ny = -s;
    const o = this.reset(); mat(o, hd ? (dm - q) * Lh : q, (q === b || q === a) ? Y - Y0 : X - X0, X, Y, Z, (q === b || q === d) ? 'f' : 'b'); o.bias = 0.3; if (X < x0 || X > x1 || Y < y0 || Y > y1) o.noH = true;
    if (q < 0.9 && (q === b || q === d)) o.c = mulc(o.c, 0.55);
    this[pe](X, Y, Z, nx, ny, 1, own);
  }
  for (let t = fn ? 0.25 : 0.5; t <= 1.5; t += ST) { for (let X = X0; X <= X1; X += ST) { const o = this.reset(); mat(o, 0, 0, X, Y1, zb, 'e'); o.c = mulc(o.c, 0.5); o.bias = 0.3; o.noH = true; this[pe](X, Y1, zb - t, 0, 1, 0.2, own); } for (let Y = Y0; Y <= Y1; Y += ST) { const o = this.reset(); mat(o, 0, 0, X1, Y, zb, 'e'); o.c = mulc(o.c, 0.55); o.bias = 0.3; o.noH = true; this[pe](X1, Y, zb - t, 1, 0, 0.2, own); } }
  if (fn) this.hsOff();
  if (hd) { gutterHD(this, [X0, Y1 + 0.45, zb - 1.2], [X1, Y1 + 0.45, zb - 1.2], zb, own); gutterHD(this, [X1 + 0.45, Y0, zb - 1.2], [X1 + 0.45, Y1, zb - 1.2], zb, own); }
};
const Q = (m, f, pl, a0, a1, z0, z1, fn) => f === 'y' ? m.wallY(pl, a0, a1, z0, z1, fn) : m.wallX(pl, a0, a1, z0, z1, fn);

// ---------- Wand-Materialien: (o, u, v, X, Y, Z, f) ----------
const mPutz = (col, s, sock) => RUHE.an ? zPutz(col, s, sock) : MK > 1 ? hdPutz(col, s, sock) : (o, u, v, X, Y, Z) => { let c = mulc(col, (0.93 + fbm(u * 0.3, v * 0.3, s, 2) * 0.14) * (0.95 + 0.07 * Math.min(1, v / 12))); if (v > 2.4 && v < 6.5 && fbm(u * 0.35, v * 0.6, s + 9, 2) > 0.66) c = mixc(c, C.moss2, 0.22); else if (fbm(u * 0.5, v * 0.12, s + 11, 2) > 0.7) c = mulc(c, 0.93);   /* Moos am Sockel, Regenspuren */ if (Z < 2.4) c = mulc(sock || mulc(col, 0.6), 0.9 + hash(Math.floor(u), Math.floor(v), s) * 0.15); o.c = c; o.sp = 0.04; };
const mKlinker = (c1, c2, s) => RUHE.an ? zKlinker(c1, c2, s) : MK > 1 ? hdKlinker(c1, c2, s) : (o, u, v) => { const r = Math.floor(v / 2), off = (r % 2) * 2, b = Math.floor((u + off) / 4), edge = ((u + off) % 4) < 0.5 || (v % 2) < 0.5; o.c = mulc(mixc(c1, c2, hash(b, r, s)), (edge ? 0.72 : 0.9 + hash(b, r, s + 1) * 0.22)); o.sp = 0.05; };
const mSiding = (col, s, h) => RUHE.an ? zSiding(col, s, h) : MK > 1 ? hdSiding(col, s, h) : (o, u, v) => { h = h || 2; const row = Math.floor(v / h), k = v % h; o.c = mulc(col, (k < 0.5 ? 0.72 : 1) * (0.92 + hash(row, Math.floor(u / 9 + row * 3), s) * 0.14)); o.dn = [0, 0, (k - h / 2) * 0.15]; o.sp = 0.05; };
const mVSiding = (col, s, w) => RUHE.an ? zVSiding(col, s, w) : MK > 1 ? hdVSiding(col, s, w) : (o, u, v) => { w = w || 2; const row = Math.floor(u / w), k = u % w; o.c = mulc(col, (k < 0.5 ? 0.7 : 1) * (0.9 + hash(row, 3, s) * 0.18) * (0.95 + vnoise(row * 3.1, v * 0.4, s) * 0.1)); o.sp = 0.05; };
const mBlech = (col, s) => RUHE.an ? zBlech(col, s) : (o, u, v, X, Y, Z, f) => { const k = (u % 2) * Math.PI; let c = mulc(col, 0.84 + 0.16 * Math.cos(k)); if (fbm(u * 0.5, v * 0.07, s, 2) > 0.7) c = mixc(c, P.rost, 0.45); o.c = c; const d = Math.sin(k) * 0.45; o.dn = f === 'x' ? [0, d, 0] : [d, 0, 0]; o.sp = 0.35; o.sh = 20; };
const mWasch = (col, s) => RUHE.an ? zWasch(col, s) : MK > 1 ? hdWasch(col, s) : (o, u, v) => { let c = mulc(col, 0.8 + KORN(u * 2, v * 2, s) * 0.38); if ((u % 8) < 0.5) c = mulc(c, 0.7); o.c = c; o.sp = 0.06; };
const mLogs = (s, w) => RUHE.an ? zLogs(mixc(P.holzM, C.shin, 0.45), P.braunD, s, w) : (o, u, v) => { const row = Math.floor(v / 2.5), k = v % 2.5; o.c = mulc(mixc(P.holzM, C.shin, hash(row, Math.floor((u + row * 5) / 11), s)), 0.75 + Math.sin(k / 2.5 * Math.PI) * 0.38); o.dn = [0, 0, (k - 1.25) * 0.4]; o.sp = 0.06; if (u < 1.5 || u > w - 1.5) o.c = mulc(P.braunD, 0.85 + Math.sin(k / 2.5 * Math.PI) * 0.4); };
const mFlat = (c) => (o) => { o.c = c; };
const rTiles = (set, s) => (o, u, v, X, Y) => slate(o, u, v, X, Y, s, set[0], set[1], set[2], -1);
const rKies = (col, s) => RUHE.an ? (o, u, v, X, Y) => { zAsph(o, X, Y, mulc(col, 0.97), s); o.sp = 0.04; } : (o, u, v, X, Y) => { o.c = mulc(col, 0.84 + KORN(X * 2, Y * 2, s) * 0.3); o.sp = 0.04; };
const rBlech = (col, s) => RUHE.an ? (o, u, v) => { zBlech(col, s, undefined, 3)(o, v, u); o.sp = 0.4; o.sh = 24; } : (o, u, v) => { const k = (v % 3); o.c = mulc(col, k < 0.5 ? 0.72 : 0.94 + hash(Math.floor(v / 3), Math.floor(u / 6), s) * 0.1); o.sp = 0.4; o.sh = 24; if (fbm(v * 0.3, u * 0.1, s, 2) > 0.72) o.c = mixc(o.c, P.rost, 0.4); };

// =====================================================================================
// ---------- HD (Maßstab 2, WART.modelK(kind, v, rot, 2)): feine Bauteile ----------
// Alles in diesem Block läuft NUR bei MK > 1 bzw. m.K > 1. Die normale Darstellung (Maßstab 1) nimmt den alten Weg und bleibt pixelgleich.
// 1 feiner Bildpunkt = 0,5 Welt-Einheiten. iu/iv zählen feine Bildpunkte ab links unten (im Bild von links nach rechts).
// =====================================================================================
const HDR = x => Math.round(x * 2), HIGL = lin('#cfe4ee'), TERRA = lin('#b5623c');
/* 36-GRAFIK: ruhiges Glas. Tag: Himmelsverlauf in 3 Tönen ohne Glitzer-Striche. Nacht: warmes Licht mit dunkleren Vorhang-Rändern und einer Lampen-Andeutung, rund jedes 5. kleine Fenster bleibt dunkel.
   Im Bau-Thread (ohne G36) immer an. g36e(iu, iv, nu, nv, sd, pl, klein) → Faktor fürs Leuchten (Raster des Fensters: nu × nv Punkte) */
const G36GL = () => T36('licht');
function g36e(iu, iv, nu, nv, sd, pl, klein) { if (klein && hash(sd, Math.floor(pl * 3), 991) < 0.2) return 0.1;
  const rb = Math.max(1, Math.round(nu * 0.16)), dm = Math.min(iu, nu - iu); let f = dm <= rb ? 0.62 : 0.95; if (iv < nv * 0.4) f *= 1.12;
  if (nu >= 6) { const lx = rb + 2 + ((hash(sd, 5, 992) * Math.max(1, nu - 2 * rb - 4)) | 0), ly = Math.round(nv * 0.38), r = nu >= 14 ? 2 : 1; if (Math.abs(iu - lx) <= r && Math.abs(iv - ly) <= r) f = 1.7; }
  return f; }
// Fläche Punkt für Punkt, ohne Lückenfüller. fn(o, iu, iv, nu, nv)
function faceHD(m, f, pl, a, z, w, h, bias, fn) {
  if (m.K > 2) return faceEpx(m, f, pl, a, z, w, h, bias, fn);   // FEIN
  const nu = HDR(w), nv = HDR(h);
  for (let iu = 0; iu <= nu; iu++) for (let iv = 0; iv <= nv; iv++) { const o = m.reset(); o.bias = bias; o.fine = true; fn(o, iu, iv, nu, nv); if (o.skip) continue;
    if (f === 'y') m.put(a + iu * 0.5, pl, z + iv * 0.5, 0, 1, 0); else m.put(pl, a + w - iu * 0.5, z + iv * 0.5, 1, 0, 0); }
}
// ---------- Wand-Materialien HD (gleiche Grundfarben und Steinlagen wie die normalen) ----------
const hdKlinker = (c1, c2, s) => (o, u, v) => { if (MK > 2) return feinKlinker(o, u, v, c1, c2, s); const r = Math.floor(v / 2), uu = u + (r % 2) * 2, b = Math.floor(uu / 4), px = uu - b * 4, py = v - r * 2, c = mixc(c1, c2, hash(b, r, s));
  let f = 0.9 + hash(b, r, s + 1) * 0.22; if (hash(b, r, s + 2) < 0.07) f *= 0.76; else if (hash(b, r, s + 3) < 0.06) f *= 1.13;   // einzelne dunkel gebrannte / helle Steine
  if (px < 0.5 || py < 0.5) { o.c = mulc(mixc(c, P.fuge, 0.4), 0.62); o.sp = 0.02; return; }                                        // Fuge (1 Punkt)
  if (py >= 1.5) f *= 1.08; if (px >= 3.5) f *= 0.92; if (KORN(u * 2, v * 2, s + 5) < 0.1) f *= 0.9;         // Lichtkante oben, Schattenkante rechts, Körnung
  o.c = mulc(c, f); o.sp = 0.05; };
const hdPutz = (col, s, sock) => (o, u, v, X, Y, Z) => { if (MK > 2) return feinPutz(o, u, v, X, Y, Z, col, s, sock); let c = mulc(col, (0.93 + fbm(u * 0.3, v * 0.3, s, 2) * 0.14) * (0.95 + 0.07 * Math.min(1, v / 12)));
  if (v > 2.4 && v < 6.5 && fbm(u * 0.35, v * 0.6, s + 9, 2) > 0.66) c = mixc(c, C.moss2, 0.22); else if (fbm(u * 0.5, v * 0.12, s + 11, 2) > 0.7) c = mulc(c, 0.93);
  const g = KORN(u * 2, v * 2, s + 21); c = mulc(c, g > 0.955 ? 0.9 : g < 0.04 ? 1.05 : 0.975 + g * 0.05);   // feiner Rauputz: einzelne Körner
  if (Z < 2.4) { c = mulc(sock || mulc(col, 0.6), 0.9 + hash(Math.floor(u), Math.floor(v), s) * 0.15); c = mulc(c, Z >= 1.9 ? 1.16 : 0.95 + g * 0.1); }   // Sockel mit heller Oberkante
  o.c = c; o.sp = 0.04; };
const hdWasch = (col, s) => (o, u, v) => { if (MK > 2) return feinWasch(o, u, v, col, s); const iu = Math.floor(u * 2), iv = Math.floor(v * 2), g = hash(iu, iv, s), g2 = hash(iu, iv, s + 7); let c = mulc(col, 0.8 + g * 0.38);
  if (g2 > 0.9) c = mixc(c, P.kies2, 0.45); else if (g2 < 0.07) c = mulc(c, 0.8);                                                    // einzelne Kiesel im Waschbeton
  if ((u % 8) < 0.5) c = mulc(c, 0.62); else if ((u % 8) < 1) c = mulc(c, 1.08); o.c = c; o.sp = 0.06; };                             // Plattenfuge mit heller Kante
const hdSiding = (col, s, h) => (o, u, v) => { h = h || 2; if (MK > 2) return feinSiding(o, u, v, col, s, h); const row = Math.floor(v / h), k = v - row * h, seg = Math.floor(u / 9 + row * 3), ju = (u + (row % 3) * 3) % 9;
  let f = (k < 0.5 ? 0.66 : k >= h - 0.5 ? 1.07 : 1) * (0.92 + hash(row, seg, s) * 0.14) * (0.97 + hash(Math.floor(u * 0.4), row * 7 + Math.floor(k * 2), s + 3) * 0.06);   // Schattenfuge, helle Brettkante, Maserung
  if (ju < 0.5 && k >= 0.5 && hash(row, Math.floor((u + (row % 3) * 3) / 9), s + 4) > 0.45) f *= 0.72;                               // Brettstoß
  o.c = mulc(col, f); o.dn = [0, 0, (k - h / 2) * 0.15]; o.sp = 0.05; };
const hdVSiding = (col, s, w) => (o, u, v) => { w = w || 2; if (MK > 2) return feinVSiding(o, u, v, col, s, w); const row = Math.floor(u / w), k = u - row * w;
  let f = (k < 0.5 ? 0.62 : k < 1 ? 1.06 : 1) * (0.9 + hash(row, 3, s) * 0.18) * (0.95 + vnoise(row * 3.1, v * 0.4, s) * 0.1) * (0.975 + hash(row, Math.floor(v * 0.7), s + 4) * 0.05);
  if (k >= 0.5 && hash(row, Math.floor(v / 2.5), s + 5) < 0.05 && (v % 2.5) < 0.5) f *= 0.74;                                        // Astloch
  o.c = mulc(col, f); o.sp = 0.05; };
// Dachziegel einzeln: Reihen 2 Einheiten, Ziegel 2 breit, versetzt; Schatten unter der oberen Reihe, helle runde Unterkante, Stoßfuge
function slateHD(o, u, v, X, Y, s, c1, c2, c3, mossK) { if (MK > 2) return feinSlate(o, u, v, X, Y, s, c1, c2, c3, mossK); const RH = 2, TW = 2, row = Math.floor(u / RH), ku = u - row * RH, vv = v + (row % 2), t = Math.floor(vv / TW), kv = vv - t * TW, k = hash(t, row, s);
  let c = k < 0.4 ? c1 : k < 0.8 ? c2 : c3, f = 0.84 + hash(t, row, s + 1) * 0.28; if (hash(t, row, s + 6) < 0.05) f *= 0.74;
  if (ku < 0.42) f *= 0.56; else if (ku >= RH - 0.42) f *= kv < 0.5 ? 0.8 : 1.2; else if (kv < 0.5) f *= 0.8;
  c = mulc(c, f); if (fbm(X * 0.09, Y * 0.12 + v * 0.05, s + 4, 3) > 0.62 - mossK) c = mixc(c, hash(t, row, s + 2) < 0.5 ? C.moss : C.moss2, 0.5 + KORN(u * 3, v * 2, s + 8) * 0.3);
  o.c = c; o.sp = 0.18; o.sh = 14; o.dn = [(hash(t, row, s + 3) - 0.5) * 0.25, 0, ku * 0.08]; }
// Dachrinne (halbrund, mit Haltern); wall = [x, y] Wandpunkt unter der Traufe: dort läuft ein Fallrohr mit Schellen bis zum Boden, wenn die Wand schon steht
function gutterHD(m, a, b, zb, own, wall) { if (m.rec) return; const alongX = a[1] === b[1], n = HDR(alongX ? b[0] - a[0] : b[1] - a[1]);
  if (m.K > 2) gutterF(m, a, b, own); else for (let i = 0; i <= n; i++) for (let j = 0; j < 3; j++) { const o = m.reset(), br = (i % 10) === 2; o.c = j === 0 ? mulc(GUT, br ? 0.8 : 1.08) : j === 1 ? mulc(GUT, br ? 0.7 : 0.92) : mulc(GUT2, br ? 0.7 : 0.9); o.sp = 0.45; o.sh = 26; o.noH = true; o.fine = true; o.bias = 0.5;
    if (alongX) m.putE(a[0] + i * 0.5, a[1], a[2] - j * 0.5, 0, 1, 0.2, zb); else m.putE(a[0], a[1] + i * 0.5, a[2] - j * 0.5, 1, 0, 0.2, own); }
  if (!wall || zb < 7) return; const [wx, wy] = wall, pr = (z) => Math.abs(m.probe(alongX ? wx : wx - 0.55, alongX ? wy - 0.55 : wy, z)) < 1.3; if (!pr(zb * 0.4) || !pr(zb * 0.8) || !pr(2.5)) return;
  const st = m.st, L = own ? st.dh : 0, gz = a[2] + L, pipe = (o, t, k, X, Y, Z) => { o.c = Math.abs((Z % 5) - 2.5) < 0.3 ? mulc(GUT2, 0.8) : mulc(GUT, 0.95); o.sp = 0.45; o.sh = 26; o.noH = true; };
  if (L) st.busy = 1;   // Rohr läuft an der aufgestockten Wand durch (selbst verlängert, nicht vom Aufstocken zerschnitten)
  if (alongX) { m.tube([wx, a[1], gz - 0.3], [wx, wy, gz - 2.2], 0.36, pipe); m.tube([wx, wy, gz - 2.2], [wx, wy, 1.4], 0.36, pipe); m.tube([wx, wy, 1.4], [wx + 0.2, wy + 1, 0.6], 0.36, pipe); }
  else { m.tube([a[0], wy, gz - 0.3], [wx, wy, gz - 2.2], 0.36, pipe); m.tube([wx, wy, gz - 2.2], [wx, wy, 1.4], 0.36, pipe); m.tube([wx, wy, 1.4], [wx + 1, wy + 0.2, 0.6], 0.36, pipe); }
  if (L) st.busy = 0;
}
// ---------- Fenster HD ----------
// op wie win(): fr, lit, glow, arch, bars (0 | 1 senkrecht | 2 Kreuz), sh (Läden), shw, box (Blumenkasten), sill (Farbe | 0), inner(o, u, v), light, glass
// zusätzlich nur HD: cur (Vorhangfarbe), tie, blind (0..1 Jalousie), cell (Gitter), pot (1 | 2 Topfpflanze), hd: 0 = keine automatische Einrichtung, old (dunkler Holzrahmen der alten Fenster), g0/g1 (Glasfarben)
function winHD(m, f, pl, a, z, w, h, op) {
  op = op || {}; const fr = op.fr || P.weiss, lit = op.lit === undefined ? 1 : op.lit, glow = op.glow || P.warm, bars = op.bars === undefined ? 2 : op.bars, sd = Math.floor(a * 7 + z * 3 + (f === 'y' ? 0 : 50)), r = w / 2;
  const g0 = op.g0 || GLAS_O, g1 = op.g1 || GLAS_U, tieC = op.tie || P.gold, old = op.old;
  let cur = op.cur, blind = op.blind, pot = op.pot;
  if (op.hd !== 0 && !old && !op.inner && !op.glass && !op.arch && !op.cell && w >= 2.4 && w <= 6.6 && h >= 3.4 && h <= 8) {   // kleine Wohn-/Bürofenster richten sich selbst ein
    const hk = hash(sd, Math.floor(pl * 3), 977);
    if (cur === undefined && blind === undefined) { if (op.sh || op.box) cur = mixc(op.sh || P.rosa, P.weiss, 0.4); else if (hk < 0.3) blind = 0.25 + hash(sd, 3, 978) * 0.45; }
    if (pot === undefined && !op.box && hk > 0.8) pot = hk > 0.9 ? 2 : 1;
  }
  if (m.K > 2) { winF(m, f, pl, a, z, w, h, op, { fr, lit, glow, bars, sd, g0, g1, tieC, old, cur, blind, pot }); if (op.light) { const c = a + w / 2; f === 'y' ? m.light(c, pl + 4, z + h / 2, op.lr || 40, glow, op.light, 'win') : m.light(pl + 4, c, z + h / 2, op.lr || 40, glow, op.light, 'win'); } return; }   // FEIN
  faceHD(m, f, pl + 0.25, a, z, w, h, 0.2, (o, iu, iv, nu, nv) => {
    const mid = Math.round(nu / 2), bar = Math.round(nv * 0.6);
    if (op.arch && iv * 0.5 > h - r) { const d = (iu * 0.5 - r) ** 2 + (iv * 0.5 - (h - r)) ** 2; if (d > (r + 0.2) ** 2) { o.skip = true; return; } if (d > (r - 0.45) ** 2) { o.c = mulc(fr, 1.04); return; } }
    if (iu === 0 || iu === nu || iv === 0 || iv === nv) { o.c = mulc(fr, iv === nv ? 1.06 : iu === nu ? 0.84 : 1); return; }                       // Rahmen außen (1 Punkt)
    if (old && (iu === 1 || iu === nu - 1 || iv === 1 || iv === nv - 1)) { o.c = mulc(fr, iv === 1 ? 1.7 : 1.35); return; }                       // alter Holzrahmen: zweite, hellere Leiste
    if ((bars && iu === mid) || (bars === 2 && iv === bar)) { o.c = mulc(fr, old ? 1.2 : 0.94); return; }                                           // Sprossen (1 Punkt)
    const g3 = G36GL(); let c = g3 ? (iv > nv * 0.68 ? g0 : iv > nv * 0.38 ? mixc(g0, g1, 0.5) : g1) /* 36-GRAFIK */ : iv > nv * 0.55 ? g0 : g1; const d = ((iu + iv + sd) % 11); if (!g3 && d < 2 && iv > 2) c = mixc(c, HIGL, d ? 0.22 : 0.4);                    // Glas mit schräger Spiegelung
    if (nu >= 8 && (iv === nv - 1 || iu === 1)) c = mulc(c, 0.55);                                                                                 // Schatten der Laibung oben und links
    o.c = op.glass || c; o.sp = 0.9; o.sh = 60; if (lit) o.e = E(glow, lit * (g3 ? g36e(iu, iv, nu, nv, sd, pl, w <= 6.6 && !op.glass && !op.inner) : 0.95 + hash(iu >> 1, iv >> 1, 7 + sd) * 0.4));
    if (op.inner) op.inner(o, iu * 0.5, iv * 0.5);
    if (blind !== undefined) { const low = nv - 1 - Math.round((nv - 3) * blind); if (iv >= low) { const sl = (nv - iv) % 2; o.c = mulc(P.weiss, iv === low ? 0.6 : sl ? 0.93 : 0.7); o.sp = 0.2; o.e = lit ? E(glow, lit * (sl ? 0.5 : 0.28)) : null; } else if (iu === mid + 2 && iv > low - 3) { o.c = P.creme; o.e = null; } }
    if (op.cell && (iu % 2) === 0) { o.c = P.anthr; o.sp = 0.4; o.e = null; }
    if (cur) { const dm = Math.min(iu - 1, nu - 1 - iu), top = nv - 1 - iv, big = nu >= 12, tie = Math.round(nv * 0.4);                          // Vorhang: Querbehang oben, geraffte Schals an den Seiten
      const on = top === 0 || (big ? (iv > tie ? dm < 3 - (top > 5 ? 1 : 0) : iv === tie ? dm < 1 : dm < 2) : (top === 1 ? dm < 2 : top === 2 ? dm < 1 : false));
      if (on) { o.c = big && iv === tie ? tieC : mulc(cur, top === 0 ? (iu % 2 ? 0.9 : 1) : dm % 2 ? 0.8 : 0.96); o.sp = 0.05; o.e = lit ? E(mixc(cur, glow, 0.5), lit * 0.55) : null; } }
    if (pot && iv <= 6) { const p0 = (pot === 2 ? mid + 2 : 2 + (nu > 8 ? 1 : 0)), q = iu - p0; if (q >= 0 && q <= 1 && iv === 1) { o.c = TERRA; o.e = null; o.sp = 0.1; } else if (q >= -1 && q <= 2 && (iv === 2 || (iv === 3 && q >= 0 && q <= 1))) { o.c = (q + iv) % 2 ? P.laub : P.laub2; o.e = null; o.sp = 0.1; } else if (iv === 4 && q === 0) { o.c = P.rot; o.e = lit ? E(P.rot, 0.3) : null; o.sp = 0.1; } }
  });
  if (op.sill !== 0) faceHD(m, f, pl + 0.8, a - 0.5, z - 1, w + 1, 0.5, 0.4, (o, iu, iv, nu) => { o.c = mulc(op.sill || P.stein, iv ? 1.14 : iu === 0 || iu === nu ? 0.8 : 0.82); });   // Fensterbank: helle Oberkante, dunkle Unterkante
  if (op.sh) { const sw = op.shw || 2; for (const [s0, hin] of [[a - sw - 0.3, 1], [a + w + 0.3, 0]]) faceHD(m, f, pl + 0.5, s0, z, sw, h, 0.3, (o, iu, iv, nu, nv) => {
    const edge = iu === 0 || iu === nu || iv === 0 || iv === nv, rail = iv === Math.round(nv / 2);
    o.c = mulc(op.sh, edge ? 0.68 : rail ? 0.8 : iv % 2 ? 1.14 : 0.86); o.sp = 0.06;
    if ((iu === (hin ? nu : 0)) && (iv === 2 || iv === nv - 2)) { o.c = P.anthr; o.sp = 0.5; } }); }                                                // Lamellen-Läden mit Bändern
  if (op.box) flowerBoxHD(m, f, pl + 1.5, a - 0.3, z - 2.6, w + 0.6, sd);
  if (op.light) { const c = a + w / 2; f === 'y' ? m.light(c, pl + 4, z + h / 2, op.lr || 40, glow, op.light, 'win') : m.light(pl + 4, c, z + h / 2, op.lr || 40, glow, op.light, 'win'); }
}
// Blumenkasten: Holzkasten mit Kante, Laub in Büscheln, hängende Ranken, Blüten mit gelber Mitte
function flowerBoxHD(m, f, pl, a, z, w, sd) { if (m.K > 2) return flowerBoxF(m, f, pl, a, z, w, sd);
  faceHD(m, f, pl, a, z, w, 1.5, 0.4, (o, iu, iv, nu, nv) => { o.c = mulc(P.braunD, iv === nv ? 1.5 : iv === 0 ? 0.7 : (iu % 5) === 0 ? 0.8 : 1.12); if ((iu === 1 || iu === nu - 1) && iv === 1) o.c = P.anthr; });
  const cols = [P.rot, P.rosa, P.gelb, P.weiss, P.koralle, P.flieder], pt = (A0, y, Z, col, nz, b) => { const o = m.reset(); o.c = col; o.bias = b || 0.45; o.sp = 0.08; o.fine = true; o.noH = true; if (f === 'y') m.put(A0, pl + y, Z, 0, 1, nz); else m.put(pl + y, a + a + w - A0, Z, 1, 0, nz); };
  for (let k = 0; k <= HDR(w); k++) { const A0 = a + k * 0.5, hh = hash(k, sd, 31), top = 2 + Math.floor(hh * 2.6);
    for (let j = 0; j < top; j++) pt(A0, -0.2, z + 1.5 + j * 0.5, mulc(hash(k, j, sd + 2) > 0.5 ? P.laub2 : P.laub, 0.8 + hash(k, j, sd + 3) * 0.4), 0.5);
    if (hash(k, sd, 33) > 0.62) for (let j = 1; j <= 1 + Math.floor(hash(k, sd, 34) * 2.4); j++) pt(A0, 0.1, z + 1.5 - j * 0.5, mulc(P.laub2, 0.9 + (j % 2) * 0.2), 0.3, 0.5); }
  for (let k = 1; k < HDR(w); k += 3) { const A0 = a + k * 0.5 + (hash(k, sd, 35) > 0.5 ? 0.5 : 0), Z = z + 2.5 + Math.floor(hash(k, sd, 36) * 2) * 0.5, col = pick(k + sd, cols);
    pt(A0, 0, Z, P.gelb, 0.4, 0.6); for (const [da, dz] of [[-0.5, 0], [0.5, 0], [0, 0.5], [0, -0.5]]) pt(A0 + da, 0, Z + dz, mulc(col, dz > 0 ? 1.12 : 1), 0.4, 0.55); }
}
// ---------- Tür HD ----------
// op wie door(): col, fr, glass (0 | 1 Glas oben mit Sprossen | 2 Glastür), arch, step, stepC, dbl, glow, z; zusätzlich nur HD: slot: 0 = kein Briefschlitz, kick (Trittblech an der Glastür), sticker
function doorHD(m, f, pl, a, w, h, op) {
  op = op || {}; const col = op.col || P.braun, fr = op.fr || P.weiss, glow = op.glow || P.warm, z0 = op.z || 0, brass = P.gold, r = w / 2;
  if (m.K > 2) doorF(m, f, pl, a, w, h, op); else faceHD(m, f, pl + 0.3, a, z0, w, h, 0.3, (o, iu, iv, nu, nv) => {
    const mid = Math.round(nu / 2);
    if (op.arch && iv * 0.5 > h - r) { const d = (iu * 0.5 - r) ** 2 + (iv * 0.5 - (h - r)) ** 2; if (d > (r + 0.2) ** 2) { o.skip = true; return; } if (d > (r - 0.45) ** 2) { o.c = fr; return; } if (d > (r - 0.95) ** 2) { o.c = mulc(fr, 0.7); return; } }
    if (iu === 0 || iu === nu || iv === nv) { o.c = mulc(fr, iu === nu ? 0.85 : 1); return; }                                                     // Zarge
    if (iu === 1 || iu === nu - 1 || iv === nv - 1) { o.c = mulc(fr, iv === nv - 1 ? 0.62 : iu === 1 ? 0.7 : 0.82); return; }                     // Schattenfuge der Zarge
    if (op.dbl && iu === mid) { o.c = mulc(col, 0.45); return; }
    const L = 2, Rr = nu - 2, hx = op.dbl ? mid - 2 : Rr - 2, hz = Math.round(nv * 0.44);
    if (op.glass === 2) {   // Glastür: Rahmen, Glas, Stoßgriff, Aufkleber
      const inL = op.dbl ? (iu < mid ? iu - L : iu - mid - 1) : iu - L, inR = op.dbl ? (iu < mid ? mid - 1 - iu : Rr - iu) : Rr - iu;
      if (inL < 1 || inR < 1 || iv < 3 || iv > nv - 4) { o.c = mulc(col, iv < 3 ? 0.8 : inL < 1 ? 1.1 : 0.9); o.sp = 0.4; if (iv === 1 && op.kick) { o.c = P.chrom; o.sp = 0.8; } return; }
      let c = iv > nv * 0.55 ? GLAS_O : GLAS_U; if (((iu + iv) % 9) < 2) c = mixc(c, HIGL, 0.3); o.c = c; o.sp = 0.9; o.sh = 60; o.e = E(glow, 0.9);
      if (iv === hz || (iv === hz + 1 && (inL === 1 || inR === 1))) { o.c = P.chrom; o.sp = 0.9; o.e = null; }
      if (op.sticker && iv >= hz + 4 && iv <= hz + 6 && inL >= 2 && inL <= 5 && iu < (op.dbl ? mid : 99)) { o.c = iv === hz + 5 ? P.weiss : P.rot; o.e = E(o.c, 0.4); }
      return; }
    const gl0 = Math.round(nv * 0.5), gl1 = nv - 4;
    if (op.glass && iv >= gl0 && iv <= gl1 && iu >= L + 2 && iu <= Rr - 2) {   // Glas-Einsatz mit Sprossen
      const gu = iu - L - 2, gv = iv - gl0, gw = Rr - L - 4, gh = gl1 - gl0; if (gu === Math.round(gw / 2) || gv === Math.round(gh / 2) || gu === 0 || gu === gw || gv === 0 || gv === gh) { o.c = mulc(col, gu === 0 || gv === gh ? 0.6 : 1.15); return; }
      o.c = mixc(P.glas, GLAS_O, 0.3); o.sp = 0.9; o.sh = 60; o.e = E(glow, 0.95); return; }
    let fc = (Math.floor(iu / 3) % 2 ? 0.9 : 1) * (0.94 + hash(iu, iv >> 2, 9) * 0.1);                                                           // Holzmaserung: Bretter + feine Streifen
    const pan = (u0, u1, v0, v1) => { if (u1 - u0 >= 2 && v1 - v0 >= 2 && iu >= u0 && iu <= u1 && iv >= v0 && iv <= v1) { fc = iu === u0 || iv === v1 ? 0.62 : iu === u1 || iv === v0 ? 1.22 : 0.92 + ((iu + iv * 3) % 5 === 0 ? -0.06 : 0); } };   // Füllungen
    const pm = Math.round((L + Rr) / 2), vt = op.arch ? Math.min(gl1, HDR(h - r) - 1) : gl1;
    if (op.dbl) { pan(L + 1, mid - 2, 3, gl0 - 3); pan(mid + 2, Rr - 1, 3, gl0 - 3); if (!op.glass) { pan(L + 1, mid - 2, gl0 + 1, vt); pan(mid + 2, Rr - 1, gl0 + 1, vt); } }
    else { pan(L + 1, pm - 1, 3, gl0 - 3); pan(pm + 1, Rr - 1, 3, gl0 - 3); if (!op.glass) { pan(L + 1, pm - 1, gl0 + 1, vt); pan(pm + 1, Rr - 1, gl0 + 1, vt); } }
    o.c = mulc(col, fc); o.sp = 0.1;
    if (iv <= 1) { o.c = mulc(brass, 0.8); o.sp = 0.7; o.sh = 40; }                                                                              // Trittblech
    if (op.slot !== 0 && !op.dbl && nu >= 7 && iv === gl0 - 2 && Math.abs(iu - pm) <= 2) { o.c = Math.abs(iu - pm) <= 1 ? mulc(brass, 0.5) : brass; o.sp = 0.8; o.sh = 40; }   // Briefschlitz
    if (iu === hx + 1 && iv >= hz - 1 && iv <= hz + 2) { o.c = brass; o.sp = 0.8; o.sh = 40; if (iv === hz - 1) o.c = mulc(brass, 0.35); }        // Langschild mit Schlüsselloch
    if (iv === hz + 1 && (iu === hx || iu === hx - 1)) { o.c = mulc(brass, 1.25); o.sp = 0.9; o.sh = 50; }                                        // Klinke
  });
  if (op.step !== 0) { const sc = op.stepC || P.stein, st = (o, u, v) => { o.c = mulc(sc, v >= 0.9 ? 1.1 : 0.9); }, tp = (o, u, v) => { o.c = mulc(sc, v > 1.6 ? 0.88 : 1.04); }; f === 'y' ? m.box(a - 0.8, pl, 0, a + w + 0.8, pl + 2, 1, st, tp) : m.box(pl, a - 0.8, 0, pl + 2, a + w + 0.8, 1, st, mFlat(mulc(sc, 1.04))); }
  const c = a + w / 2; m.door = f === 'y' ? [c / 16, (pl + 4) / 16] : [(pl + 4) / 16, c / 16];
}
// Alte Holztür mit Rundbogen: Bohlen mit Fugen, Eisenbänder mit Nieten, Ringgriff
function doorYHD(m, X0, w, h, y, col) { if (m.K > 2) return doorYF(m, X0, w, h, y, col); const cx = w / 2, base = col || C.woodD;
  faceHD(m, 'y', y + 0.3, X0, 0, w, h, 0.3, (o, iu, iv, nu, nv) => { const u = iu * 0.5, v = iv * 0.5, da = (u - cx) ** 2 + (v - (h - cx)) ** 2, top = v > h - cx;
    if (top && da > (cx + 0.2) ** 2) { o.skip = true; return; }
    if (iu === 0 || iu === nu || (top && da > (cx - 0.45) ** 2)) { o.c = C.beam; return; }
    if (iu === 1 || iu === nu - 1 || (top && da > (cx - 0.95) ** 2)) { o.c = mulc(C.beam, 1.5); return; }
    const band = iv === 3 || iv === 4 || iv === HDR(h - cx) - 1 || iv === HDR(h - cx) - 2;
    if (band) { o.c = (iu % 4) === 2 ? mulc(C.iron2, 1.5) : C.iron; o.sp = 0.5; o.sh = 30; return; }
    const g = iu % 4; o.c = mulc(base, (g === 0 ? 0.6 : g === 1 ? 1.1 : 1) * (0.9 + hash(iu >> 2, iv >> 1, 7) * 0.2)); o.sp = 0.06;
    const hu = Math.round(nu * 0.75), hv = Math.round(nv * 0.45); if (Math.abs(iu - hu) <= 1 && Math.abs(iv - hv) <= 1) { o.c = iu === hu && iv === hv ? mulc(base, 0.5) : C.gold; o.sp = 0.8; o.sh = 40; } });
}
// ---------- Lattenzaun HD: einzelne Latten (2 Punkte breit, 1 Punkt Lücke) mit Spitze, zwei Riegel, Pfosten mit Kappe ----------
function picketHD(m, x0, y0, x1, y1, h, col) { if (RUHE.an) return zPicket(m, x0, y0, x1, y1, h, col); if (m.K > 2) return picketF(m, x0, y0, x1, y1, h, col); const hor = Math.abs(x1 - x0) > Math.abs(y1 - y0), a0 = hor ? Math.min(x0, x1) : Math.min(y0, y1), a1 = hor ? Math.max(x0, x1) : Math.max(y0, y1), pl = hor ? y0 : x0, n = HDR(a1 - a0), nv = HDR(h), r1 = Math.round(nv * 0.3), r2 = Math.round(nv * 0.75);
  for (let iu = 0; iu <= n; iu++) { const k = iu % 3, post = iu <= 1 || iu >= n - 1 || (iu % 24) < 2;
    for (let iv = 0; iv <= nv + 2; iv++) { let f;
      if (post) { if (iv > nv + 2) continue; f = iv === nv + 2 ? 1.1 : (iu % 24 === 0 || iu === 0 || iu === n - 1) ? 0.98 : 0.8; }
      else if (k === 2) { if (iv !== r1 && iv !== r2) continue; f = 0.62; }                                    // Riegel hinter den Latten
      else { if (iv > nv + 1 || (iv === nv + 1 && k !== 0)) continue; f = iv >= nv ? 1.05 : k ? 0.84 : 1; }
      for (const s of [1, -1]) { const o = m.reset(); o.c = mulc(col, f); o.bias = 0.2; o.noH = true; o.fine = true; if (hor) m.put(a0 + iu * 0.5, pl, 0.3 + iv * 0.5, 0, s, 0); else m.put(pl, a0 + iu * 0.5, 0.3 + iv * 0.5, s, 0, 0); } } }
}
// =====================================================================================
// ---------- FEIN (Maßstab 4, WART.modelK(kind, v, rot, 4)): Zusatz-Detail ----------
// Läuft NUR bei MK > 2 bzw. m.K > 2. 1 Bildpunkt = 0,25 Welt-Einheiten. Gleiche Grundfarben, gleiche Steinlagen, gleiche Zufallszahlen wie HD –
// ein Haus sieht also gleich aus, nur mit Fugen, Kanten, Maserung und Blättern statt größerer Flecken.
// =====================================================================================
const h4 = (a, b, s) => KORN(a * 4 + 0.01, b * 4 + 0.01, s);
// Bildlage eines Punktes (rechts, unten) in Welt-Punkten, auch in gedrehten Ansichten: für Blätter und Halme, die immer aufrecht stehen sollen
let SX = 0, SY = 0;
function bild(o, X, Y, Z) { const r = o.m ? o.m.rot | 0 : 0; if (r === 0) { SX = X - Y; SY = (X + Y) / 2 - Z; } else if (r === 1) { SX = -Y - X; SY = (X - Y) / 2 - Z; } else if (r === 2) { SX = Y - X; SY = -(X + Y) / 2 - Z; } else { SX = X + Y; SY = (Y - X) / 2 - Z; } }
// Blätter: versetztes Raster aus kleinen Blättern (4 × 3 Punkte) mit heller Oberkante, dunkler Unterkante und Schattenlücken. Gibt den Helligkeits-Faktor; BL = Zufallszahl des Blattes, BR = 1 in der Lücke
let BL = 0, BL2 = 0, BR = 0; const BLATT = [[0, 1, 1, 0, 2, 2, 2, 2, 0, 3, 3, 0], [1, 1, 0, 0, 2, 2, 2, 0, 0, 3, 3, 3], [0, 0, 1, 1, 0, 2, 2, 2, 3, 3, 3, 0]], BLF = [0.62, 1.2, 1.03, 0.84];
function blatt(o, X, Y, Z, s) { bild(o, X, Y, Z); const py = Math.floor(SY * 4 + 0.02), r = Math.floor(py / 3), px = Math.floor(SX * 4 + 0.02) + (r & 1) * 2 + Math.floor(hash(r, 5, s) * 2), c = Math.floor(px / 4); BL = hash(c, r, s); BL2 = hash(c, r, s + 1); const k = BLATT[Math.floor(BL2 * 2.999)][(py - r * 3) * 4 + px - c * 4]; BR = k ? 0 : 1; return BLF[k]; }
function laubF(o, X, Y, Z, s, c1, c2, c3, t2, t3) { if (RUHE.an) return zLaub(o, X, Y, Z, s, c1, c2, c3, t2, t3); /* 57-RUHE */ const f = blatt(o, X, Y, Z, s), gr = vnoise(SX * 0.45 + 40, SY * 0.45 + 40, s + 2); o.c = mulc(BL > t3 ? c3 : BL > t2 ? c2 : c1, f * (0.84 + BL2 * 0.24 + gr * 0.26)); o.sp = 0.06; o.dn = [(BL - 0.5) * 0.55, (BL2 - 0.5) * 0.55, 0.3]; }
// runde Früchte auf Laub (Raster 2,25 × 2): true, wenn gemalt
function fruchtF(o, s, dichte, col) { const r = Math.floor(SY / 2), q = SX + (r & 1) * 1.1, c = Math.floor(q / 2.25), h = hash(c, r, s); if (h > dichte) return false; const dx = q - c * 2.25 - 0.7 - hash(c, r, s + 1) * 0.8, dy = SY - r * 2 - 0.7 - hash(c, r, s + 2) * 0.6, d = dx * dx + dy * dy; if (d > 0.4) return false; o.c = mulc(col, d < 0.4 && dx < 0 && dy < 0 ? 1.18 : dy > 0.25 ? 0.72 : 0.96); o.sp = 0.4; o.sh = 30; o.dn = null; return true; }
// ---------- Wände ----------
function feinKlinker(o, u, v, c1, c2, s) { const r = Math.floor(v / 2 + 1e-4), uu = u + (r % 2) * 2, b = Math.floor(uu / 4 + 1e-4), px = Math.floor((uu - b * 4) * 4 + 0.01), py = Math.floor((v - r * 2) * 4 + 0.01), c = mixc(c1, c2, hash(b, r, s));
  let f = 0.92 + hash(b, r, s + 1) * 0.22; if (hash(b, r, s + 2) < 0.07) f *= 0.76; else if (hash(b, r, s + 3) < 0.06) f *= 1.13;
  const g = h4(u, v, s + 5); if (px <= 0 || py <= 0 || ((px === 1 || px === 15) && (py === 1 || py === 7) && hash(b * 4 + px, r * 8 + py, s + 6) < 0.55)) { o.c = mulc(mixc(c, P.fuge, 0.5), 0.6 + g * 0.12); o.sp = 0.02; return; }   // Mörtelfuge 1 Punkt, Steinecken leicht rund
  if (py === 1) f *= 0.8; else if (py === 7) f *= 1.13; if (px === 1) f *= 1.04; else if (px === 15) f *= 0.84;                                                       // Unterkante im Schatten, Oberkante im Licht
  f *= 0.95 + vnoise(u * 1.1 + b * 7, v * 1.6 + r * 3, s + 7) * 0.1; if (g < 0.07) f *= 0.84; else if (g > 0.95) f *= 1.1; o.c = mulc(c, f); o.sp = 0.05; }
function feinPutz(o, u, v, X, Y, Z, col, s, sock) { let c = mulc(col, (0.93 + fbm(u * 0.3, v * 0.3, s, 2) * 0.14) * (0.95 + 0.07 * Math.min(1, v / 12)));
  if (v > 2.4 && v < 6.5 && fbm(u * 0.35, v * 0.6, s + 9, 2) > 0.66) c = mixc(c, C.moss2, 0.16 + h4(u, v, s + 23) * 0.12); else if (fbm(u * 0.5, v * 0.12, s + 11, 2) > 0.7) c = mulc(c, 0.93);
  const g = h4(u, v, s + 21); c = mulc(c, (g > 0.972 ? 0.86 : g < 0.03 ? 1.07 : 0.982 + g * 0.036) * (0.975 + vnoise(u * 1.3, v * 2.1, s + 22) * 0.05));                    // Rauputz: Körner und Kellenstrich
  if (Z < 2.4) { c = mulc(sock || mulc(col, 0.6), 0.9 + hash(Math.floor(u), Math.floor(v), s) * 0.15); c = mulc(c, Z >= 2.1 ? 1.26 : Z >= 1.85 ? 1.06 : 0.92 + g * 0.14); }
  o.c = c; o.sp = 0.04; }
function feinWasch(o, u, v, col, s) { const iu = Math.floor(u * 2 + 0.01), iv = Math.floor(v * 2 + 0.01), g = hash(iu, iv, s), g2 = hash(iu, iv, s + 7), g4 = h4(u, v, s + 9), k = (Math.floor(u * 4 + 0.01) & 1) + (Math.floor(v * 4 + 0.01) & 1) * 2; let c = mulc(col, 0.84 + g * 0.3);
  if (g2 > 0.8) c = mixc(c, P.kies2, 0.55), c = mulc(c, k === 2 ? 1.16 : k === 1 ? 0.76 : 1); else if (g2 < 0.1) c = mulc(c, 0.8); c = mulc(c, 0.93 + g4 * 0.14);              // Kiesel mit Licht oben links, Schatten unten rechts
  const q = u % 8; if (q < 0.25) c = mulc(c, 0.52); else if (q < 0.5) c = mulc(c, 0.8); else if (q < 0.75) c = mulc(c, 1.1); o.c = c; o.sp = 0.06; }
function feinSiding(o, u, v, col, s, h) { const row = Math.floor(v / h + 1e-4), k = v - row * h, seg = Math.floor(u / 9 + row * 3), uj = u + (row % 3) * 3, ju = uj % 9;
  let f = (k < 0.24 ? 0.54 : k < 0.49 ? 0.82 : k >= h - 0.26 ? 1.12 : 1) * (0.92 + hash(row, seg, s) * 0.14) * (0.965 + hash(Math.floor(u * 0.7 + row * 5), row * 16 + Math.floor(k * 4 + 0.01), s + 3) * 0.07);   // Schatten unter dem Brett, Lichtkante, feine Maserung
  const stoss = hash(row, Math.floor(uj / 9), s + 4) > 0.45; if (stoss && k >= 0.24) { if (ju < 0.24) f *= 0.6; else if ((ju >= 0.5 && ju < 0.74 || ju >= 8.5 && ju < 8.74) && k >= h * 0.5 && k < h * 0.5 + 0.24) f *= 0.7; }   // Brettstoß mit Nägeln
  o.c = mulc(col, f); o.dn = [0, 0, (k - h / 2) * 0.15]; o.sp = 0.05; }
function feinVSiding(o, u, v, col, s, w) { const row = Math.floor(u / w + 1e-4), k = u - row * w;
  let f = (k < 0.24 ? 0.5 : k < 0.49 ? 0.86 : k < 0.74 ? 1.09 : k >= w - 0.26 ? 0.93 : 1) * (0.9 + hash(row, 3, s) * 0.18) * (0.95 + vnoise(row * 3.1, v * 0.4, s) * 0.1) * (0.965 + hash(row * 16 + Math.floor(k * 4 + 0.01), Math.floor(v * 0.6 + row * 3), s + 4) * 0.07);
  const kn = Math.floor(v / 2.5); if (k >= 0.74 && hash(row, kn, s + 5) < 0.06) { const a = Math.floor((k - 0.74) * 4), b = Math.floor((v - kn * 2.5) * 4); if (b < 3 && a < 3) f *= a === 1 && b === 1 ? 0.55 : 0.8; }                     // Astloch mit Ring
  o.c = mulc(col, f); o.sp = 0.05; }
function feinPlanks(o, u, v, s, hor) { const a = hor ? v : u, b = hor ? u : v, row = Math.floor(a / 3 + 1e-4), k = a - row * 3, gap = k < 0.24;
  let c = mixc(C.wood, C.wood2, hash(row, Math.floor((b + row * 7) / 13), s)); c = mulc(c, (0.85 + 0.3 * vnoise(b * 0.6, row * 3 + a * 0.3, s)) * (k < 0.49 ? 0.76 : k < 0.99 ? 1.12 : k >= 2.74 ? 0.9 : 1) * (0.95 + hash(row * 16 + Math.floor(k * 4 + 0.01), Math.floor(b * 0.7 + row * 5), s + 2) * 0.1));
  const e = (b + row * 7) % 13; if (e < 0.24) c = mulc(c, 0.6); else if (((e > 0.5 && e < 0.76) || (e > 12.4 && e < 12.7)) && (Math.abs(k - 0.9) < 0.13 || Math.abs(k - 2.15) < 0.13)) c = mulc(C.iron2, 1.1);                          // Brettstoß mit Nagelköpfen
  if (gap) c = C.gap; o.c = c; o.sp = 0.06; o.dn = gap ? null : [0, 0, (k - 1.5) * 0.12]; }
function feinStone(o, u, v, X, Y, Z, s, bw, bh, c1, c2) { const r = Math.floor(v / bh + 1e-4), off = (r % 2) * bw / 2, b = Math.floor((u + off) / bw + 1e-4), pu = u + off - b * bw, pv = v - r * bh, ru = bw - pu, rv = bh - pv;
  const eck = (pu < 0.5 || ru <= 0.26) && (pv < 0.5 || rv <= 0.26) && hash(b * 2 + (pu < 0.5 ? 0 : 1), r * 2 + (pv < 0.5 ? 0 : 1), s + 12) < 0.75, edge = pu < 0.24 || pv < 0.24 || eck;
  let c = mixc(c1, c2, hash(b, r, s)); c = mulc(vary(c, u, v, s + 3, 0.1), (0.9 + vnoise(u * 0.9, v * 1.3, s + 8) * 0.2) * (0.95 + h4(u, v, s + 10) * 0.1));
  if (!edge) c = mulc(c, (rv <= 0.26 ? 1.18 : rv <= 0.51 ? 1.06 : pv < 0.49 ? 0.8 : 1) * (ru <= 0.26 ? 0.84 : pu < 0.49 ? 1.05 : 1)); else c = mulc(C.mortar, 1 + h4(u, v, s + 11) * 0.45);
  if (fbm(X * 0.15 + Y * 0.1, Z * 0.2, s + 9, 3) > 0.6 && Z < 9) c = mixc(c, mulc(C.moss, 0.85 + h4(u, v, s + 13) * 0.4), 0.65);
  o.c = c; o.sp = 0.06; o.sh = 10; if (!edge) o.dn = [(hash(b, r, s + 5) - 0.5) * 0.4, 0, (hash(b, r, s + 6) - 0.5) * 0.3]; else o.dn = [0, 0, -0.2]; }
// ---------- Dächer: Biberschwanz-Ziegel mit runder Unterkante, Schatten der oberen Reihe, Stoßfuge, Körnung ----------
const ZRUND = [2, 1, 0, 0, 0, 0, 1, 2];   // wie viele Punkte die Unterkante je Spalte zurückspringt
function feinSlate(o, u, v, X, Y, s, c1, c2, c3, mossK) { let row = Math.floor(u / 2 + 1e-4), pu = Math.floor((u - row * 2) * 4 + 0.01), vv = v + (((row % 2) + 2) % 2), t = Math.floor(vv / 2 + 1e-4), pv = Math.floor((vv - t * 2) * 4 + 0.01); if (pv > 7) pv = 7;
  const rz = ZRUND[pv], ku = pu - (8 - rz), g = h4(u, v, s + 9); let f;
  if (ku >= 0) f = ku === 0 ? 0.5 : 0.62;                                                     // neben der Rundung: man sieht die nächste Reihe im Schatten
  else { f = 0.86 + hash(t, row, s + 1) * 0.28; if (hash(t, row, s + 6) < 0.05) f *= 0.74; f *= pu === 0 ? 0.52 : pu === 1 ? 0.76 : ku === -1 ? 1.24 : ku === -2 ? 1.08 : 1; if (pv === 0 && pu > 0) f *= 0.72; else if (pv === 1) f *= 1.05; else if (pv === 7) f *= 0.9; f *= 0.955 + g * 0.09; }
  const k = hash(t, row, s); let c = mulc(k < 0.4 ? c1 : k < 0.8 ? c2 : c3, f);
  if (fbm(X * 0.09, Y * 0.12 + v * 0.05, s + 4, 3) > 0.62 - mossK) c = mixc(c, mulc(hash(t, row, s + 2) < 0.5 ? C.moss : C.moss2, 0.8 + g * 0.4), 0.4 + KORN(u * 4, v * 4, s + 8) * 0.35);
  o.c = c; o.sp = 0.18; o.sh = 14; o.dn = [(hash(t, row, s + 3) - 0.5) * 0.25, 0, (u - row * 2) * 0.08]; }
// ---------- Böden ----------
function feinPave(o, X, Y) { if (RUHE.an) return zPave(o, X, Y); /* 57-RUHE */ const iu = Math.floor(X * 4 + 0.01), iv = Math.floor(Y * 4 + 0.01), q = Math.floor((iv + 1) / 12), off = (q & 1) * 6, a = iu + off + 1, b = Math.floor(a / 12), ju = a - b * 12, jv = iv + 1 - q * 12, g = hash(iu, iv, 817);   // Platten wie HD (3 × 3 im Verband), Fuge 1 Punkt + weiche Kante
  if (ju === 0 || jv === 0) { o.c = hash(iu >> 1, iv >> 1, 816) > 0.8 ? mulc(C.moss2, 0.7 + g * 0.35) : mulc(P.stein, 0.48 + g * 0.1); return; }
  let f = (0.92 + hash(b, q, 812) * 0.2) * (jv === 1 || ju === 1 ? 1.1 : jv === 11 || ju === 11 ? 0.86 : 1) * (0.96 + g * 0.07) * (0.96 + vnoise(X * 0.8, Y * 0.8, 819) * 0.08); if (g < 0.03) f *= 0.8;
  if ((ju === 1 || ju === 11) && (jv === 1 || jv === 11)) f *= 0.82; if (hash(b, q, 821) < 0.07 && Math.abs(ju - 3 - jv * 0.6 - hash(jv >> 1, b, 822) * 2) < 0.6) f *= 0.66;   // Ecken, ab und zu ein Sprung
  o.c = mulc(P.stein, f); }
// Rasen: Büschel aus aufrechten Halmen (Spitze hell, Fuß dunkel), Gänseblümchen und Butterblumen mit Mitte
function halme(o, X, Y, s) { bild(o, X, Y, 0.3); const ci = Math.floor(SX * 4 + 0.02), ri = Math.floor(SY * 4 + 0.02), q = ri + Math.floor(hash(ci, 7, s) * 5), z = Math.floor(q / 5), p = q - z * 5, h = hash(ci, z, s + 1); return h > 0.5 ? (p === 0 ? 1.17 : p === 1 ? 1.1 : p === 2 ? 1.02 : p === 3 ? 0.93 : 0.86) : h < 0.12 ? 0.88 : 0.97 + hash(ci, ri, s + 2) * 0.06; }
function bluemchen(o, dichte, s) { const cu = Math.floor(SX * 0.8), cv0 = Math.floor(SY), h = hash(cu, cv0, s); if (h >= dichte) return 0; const px = Math.floor(SX * 4 + 0.02) - (Math.floor(cu * 5) + 2), py = Math.floor(SY * 4 + 0.02) - (cv0 * 4 + 1), d = Math.abs(px) + Math.abs(py); if (d > 1) return py === 2 && px === 0 ? 3 : 0; return d === 0 ? 2 : 1; }
function feinLawn(o, X, Y) { if (RUHE.an) return zLawn(o, X, Y); /* 57-RUHE */ o.c = mulc(o.c, halme(o, X, Y, 818)); const b = bluemchen(o, 0.02, 823); if (b) { const g = hash(Math.floor(SX * 0.8), Math.floor(SY), 824) > 0.4; o.c = b === 2 ? (g ? P.gelb : P.orange) : b === 3 ? mulc(o.c, 0.75) : g ? P.weiss : P.gelb; } }
// Kies: einzelne Steinchen, Licht oben links, Schatten unten rechts
function feinKies(o, X, Y, c1, c2, s) { if (RUHE.an) return zKies(o, X, Y, c1, c2, s); /* 57-RUHE */ bild(o, X, Y, 0.3); const py = Math.floor(SY * 4 + 0.02), r = Math.floor(py / 3), px = Math.floor(SX * 4 + 0.02) + (r & 1) * 2 + Math.floor(hash(r, 6, s) * 3), c = Math.floor(px / 4), a = px - c * 4, b = py - r * 3, h = hash(c, r, s), h2 = hash(c, r, s + 1); let k = h > 0.5 ? c1 : c2;
  const f = (b === 0 && (a === 0 || a === 3)) || (b === 2 && a === 0) ? 0.72 : b === 2 || a === 3 ? 0.88 : b === 0 || a === 0 ? 1.14 : 1.04; if (h2 > 0.94) k = mixc(k, P.steinD, 0.6); o.c = mulc(k, f * (0.9 + h2 * 0.18)); }
function feinAsph(o, X, Y, c, s) { if (RUHE.an) return zAsph(o, X, Y, c, s); /* 57-RUHE */ const g = h4(X, Y, s), g2 = h4(X + 7, Y, s + 1); let f = 0.93 + g * 0.13; if (g2 > 0.965) f *= 1.32; else if (g2 < 0.05) f *= 0.8; o.c = mulc(c, f * (0.96 + vnoise(X * 0.5, Y * 0.5, s + 2) * 0.08)); }
// ---------- Wandflächen mit Punkt-Rechnung: fn(o, x, y, nx, ny), x/y = Bildpunkte ab links unten (0 … nx−1) ----------
function faceF(m, f, pl, a, z, w, h, bias, fn) { const nx = 2 * (HDR(w) + 1), ny = 2 * (HDR(h) + 1); m.hsOn(); m.ex = (m.ex || 0) + 1;
  for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) { const o = m.reset(); o.bias = bias; o.fine = true; fn(o, x, y, nx, ny); if (o.skip) continue; if (f === 'y') m.put(a + x * 0.25, pl, z - 0.25 + y * 0.25, 0, 1, 0); else m.put(pl, a + w - x * 0.25, z - 0.25 + y * 0.25, 1, 0, 0); }
  m.ex--; m.hsOff(); }
// alte HD-Zeichnungen (faceHD, 1 Punkt = 0,5): Raster ausrechnen, Schrägen und Rundungen kantengeglättet verdoppeln (Scale2x auf Farbgleichheit)
function epxZeichne(m, nu, nv, bias, noH, fn, put) { const n1 = nu + 1, G2 = new Array(n1 * (nv + 1));
  for (let iu = 0; iu <= nu; iu++) for (let iv = 0; iv <= nv; iv++) { const o = m.reset(); o.bias = bias; o.fine = true; o.noH = !!noH; fn(o, iu, iv); G2[iv * n1 + iu] = o.skip ? null : { c: o.c, e: o.e, sp: o.sp, sh: o.sh, dn: o.dn, wet: o.wet, bias: o.bias, noH: o.noH }; }
  const at = (x, y) => x < 0 || y < 0 || x > nu || y > nv ? undefined : G2[y * n1 + x], eq = (p, q) => p === q || (!!p && !!q && Math.abs(p.c[0] - q.c[0]) + Math.abs(p.c[1] - q.c[1]) + Math.abs(p.c[2] - q.c[2]) < 0.03 && !p.e === !q.e);
  m.hsOn(); m.ex = (m.ex || 0) + 1;
  for (let y = 0; y <= nv; y++) for (let x = 0; x <= nu; x++) { const p = at(x, y), l = at(x - 1, y), r = at(x + 1, y), u = at(x, y + 1), d = at(x, y - 1); if (!p && !l && !r) continue;
    for (let q = 0; q < 4; q++) { const lr = q & 1 ? r : l, ud = q >> 1 ? u : d, ol = q & 1 ? l : r, ou = q >> 1 ? d : u, k = lr !== undefined && ud !== undefined && eq(lr, ud) && !eq(lr, ou) && !eq(ud, ol) ? lr : p; if (!k) continue;
      const o = m.reset(); o.c = k.c; o.e = k.e; o.sp = k.sp; o.sh = k.sh; o.dn = k.dn; o.wet = k.wet; o.bias = k.bias; o.noH = k.noH; put(x * 0.5 + (q & 1) * 0.25, y * 0.5 + (q >> 1) * 0.25); } }
  m.ex--; m.hsOff(); }
// f: 'y' | 'x' | 'Y' (−Y) | 'X' (−X), u im Bild von links nach rechts
function faceEpx(m, f, pl, a, z, w, h, bias, fn, noH) { const nu = HDR(w), nv = HDR(h); epxZeichne(m, nu, nv, bias, noH, (o, iu, iv) => fn(o, iu, iv, nu, nv), (U, V) => { const Z = z + V - 0.25; if (f === 'y') m.put(a + U, pl, Z, 0, 1, 0); else if (f === 'x') m.put(pl, a + w - U, Z, 1, 0, 0); else if (f === 'Y') m.put(a + w - U, pl, Z, 0, -1, 0); else m.put(pl, a + U, Z, -1, 0, 0); }); }
function topEpx(m, x0, y0, w, d, z, bias, fn, noH) { const nx = HDR(w), ny = HDR(d); epxZeichne(m, nx, ny, bias, noH, (o, ix, iy) => fn(o, ix, iy, nx, ny), (U, V) => m.put(x0 + U, y0 + V, z, 0, 0, 1)); }
// ---------- Fenster FEIN: Rahmen mit Licht- und Schattenkante, Sprossen mit Profil, Glas mit Himmel und Spiegelung, Vorhänge mit Falten, Topfpflanzen ----------
function winF(m, f, pl, a, z, w, h, op, q) { const { fr, lit, glow, bars, sd, g0, g1, tieC, old, cur, blind, pot } = q, r = w / 2;
  faceF(m, f, pl + 0.25, a, z, w, h, 0.2, (o, x, y, nx, ny) => {
    const X = nx - 1 - x, Y = ny - 1 - y, u = x * 0.25, v = y * 0.25 - 0.25, mx = 2 * Math.round(HDR(w) / 2), my = 2 * Math.round(HDR(h) * 0.6), W2 = (nx - 1) * 0.25; let rand = Math.min(x, X, y, Y), bog = 0;
    if (op.arch && v > h - r) { const d = Math.hypot(u - W2 / 2, v - (h - r)); if (d > W2 / 2 + 0.12) { o.skip = true; return; } rand = Math.min(rand, Math.floor((W2 / 2 + 0.12 - d) * 4)); bog = 1; }
    const nr = old ? 4 : 2; if (rand < nr) { const li = x === rand || (bog && u < W2 / 2), ob = Y === rand; o.c = mulc(fr, old ? (rand === 0 ? 0.8 : rand === 1 ? 1.15 : rand === 2 ? 1.7 : 1.25) : rand === 0 ? (ob ? 1.1 : li ? 1.04 : 0.88) : (ob || li ? 0.74 : 0.96)); o.sp = 0.1; return; }   // Rahmen
    if (bars && (x === mx || x === mx + 1)) { o.c = mulc(fr, (old ? 1.25 : 1) * (x === mx ? 1.03 : 0.76)); return; }
    if (bars === 2 && (y === my || y === my + 1)) { o.c = mulc(fr, (old ? 1.25 : 1) * (y === my + 1 ? 1.03 : 0.74)); return; }                       // Sprossen: 1 Punkt Licht, 1 Punkt Schatten
    const t = y / ny, dz = (x + y & 1) * 0.5; let c = mixc(g1, g0, clamp((t * ny - ny * 0.5 + dz) / 3 + 0.3, 0, 1)); const g3 = G36GL(), d = (((x + y + sd * 2) % 26) + 26) % 26; if (g3) { /* 36-GRAFIK: kein Glitzer-Strich */ } else if (d < 4 && y > 5) c = mixc(c, HIGL, d === 0 || d === 3 ? 0.24 : 0.46); else if (d === 6 && y > 5) c = mixc(c, HIGL, 0.2);
    const lai = Y === nr || x === nr || (bars && x === mx + 2) || (bars === 2 && y === my - 1); if (lai) c = mulc(c, 0.55);                                                                    // Schatten der Laibung
    o.c = op.glass || c; o.sp = 0.9; o.sh = 60; if (lit) { const cu = (x - nx / 2) / nx, cv = t - 0.6; o.e = E(glow, lit * (g3 ? g36e(x, y, nx, ny, sd, pl, w <= 6.6 && !op.glass && !op.inner) * 1.05 : (1.32 - (cu * cu + cv * cv) * 1.3) * (lai ? 0.72 : 1) * (0.96 + hash(x >> 1, y >> 1, 7 + sd) * 0.08))); }
    if (op.inner) op.inner(o, Math.floor(u * 2) * 0.5, Math.max(0, Math.floor(y / 2) * 0.5));
    if (blind !== undefined) { const low = 2 * (HDR(h) - 1 - Math.round((HDR(h) - 3) * blind)); if (y >= low) { const sl = (Y - 2) % 3, ls = y < low + 2; o.c = mulc(P.weiss, ls ? (y === low ? 0.5 : 0.8) : sl === 0 ? 1 : sl === 1 ? 0.86 : 0.56); if (!ls && (x === 5 || X === 5)) o.c = mulc(o.c, 0.8); o.sp = 0.2; o.e = lit ? E(glow, lit * (sl === 0 ? 0.5 : sl === 1 ? 0.42 : 0.24)) : null; } else if (x === mx + 5 && y > low - 7) { o.c = y === low - 6 ? P.gold : P.creme; o.e = null; } }
    if (op.cell && (x % 4 === 0 || y % 6 === 0)) { o.c = x % 4 === 0 ? P.anthr : mulc(P.anthr, 0.8); o.sp = 0.4; o.e = null; }
    if (cur) { const dm = Math.min(x, X) - 2, top = Y - 2, big = nx >= 24, tie = Math.round(ny * 0.4), breit = big ? (y > tie ? (top > 10 ? 4 : top > 5 ? 5 : 6) : y > tie - 2 ? 3 : y > 5 ? 4 : 5) : top <= 2 ? 99 : top <= 4 ? 5 : top <= 6 ? 3 : 0, saum = top === 2 && x % 4 === 3;
      if ((top <= 2 && !saum) || dm < breit) { const fa = (top <= 2 ? x : dm + (y > tie ? 0 : 1)) % 4, rd = dm === breit - 1 && top > 2; o.c = big && (y === tie || y === tie - 1) && dm < 3 ? mulc(tieC, y === tie ? 1.1 : 0.75) : mulc(cur, (top === 0 ? 0.72 : fa === 0 ? 0.84 : fa === 1 ? 1.04 : fa === 2 ? 1.08 : 0.9) * (rd ? 0.78 : 1)); o.sp = 0.05; o.e = lit ? E(mixc(cur, glow, 0.5), lit * (fa === 0 || rd ? 0.4 : 0.58)) : null; } }
    if (pot && y <= 14) { const p0 = pot === 2 ? mx + 6 : 6 + (nx > 18 ? 1 : 0), dx = x - p0, yy = y - 2; let c2 = null, f2 = 1; if (yy < 3 && dx >= -2 && dx <= 1 && (yy > 0 || dx > -2 && dx < 2)) { c2 = TERRA; f2 = yy === 2 ? 1.2 : dx === 1 ? 0.78 : 0.95; } else if (yy >= 3 && yy < 9) { const dd = (dx + 0.5) ** 2 / 9 + (yy - 5.5) ** 2 / 7; if (dd < 1 + (hash(x, y, sd) - 0.5) * 0.5) { const n = hash(x, y, sd + 4); c2 = n > 0.5 ? P.laub2 : P.laub; f2 = 0.8 + n * 0.4; if (yy >= 6 && hash(x >> 1, y >> 1, sd + 5) > 0.6) { c2 = P.rot; f2 = 0.9 + n * 0.3; } } } if (c2) { o.c = mulc(c2, f2); o.e = lit && c2 === P.rot ? E(P.rot, 0.2) : null; o.sp = 0.08; } }
  });
  if (op.sill !== 0) faceF(m, f, pl + 0.8, a - 0.5, z - 1, w + 1, 0.5, 0.4, (o, x, y, nx) => { o.c = mulc(op.sill || P.stein, (y === 3 ? 1.22 : y === 2 ? 1.04 : y === 1 ? 0.84 : 0.6) * (x === 0 || x === nx - 1 ? 0.86 : 1)); });
  if (op.sh) { const sw = op.shw || 2; for (const [s0, hin] of [[a - sw - 0.3, 1], [a + w + 0.3, 0]]) faceF(m, f, pl + 0.5, s0, z, sw, h, 0.3, (o, x, y, nx, ny) => { const X = nx - 1 - x, Y = ny - 1 - y, e = Math.min(x, X, y, Y), mr = Math.abs(y - (ny >> 1)) < 1.1, b = hin ? X : x;
    o.c = mulc(op.sh, e === 0 ? (Y === 0 || x === 0 ? 1.02 : 0.58) : e === 1 ? (Y === 1 || x === 1 ? 0.66 : 0.98) : mr ? (y > (ny >> 1) ? 1.12 : 0.85) : y % 3 === 0 ? 0.6 : y % 3 === 1 ? 0.98 : 1.24); o.sp = 0.06; if (b < 3 && (Math.abs(y - 5) < 1 || Math.abs(Y - 5) < 1)) { o.c = mulc(P.anthr, b === 0 ? 1.5 : 1); o.sp = 0.5; } }); }   // Lamellen-Läden: Rahmen, Lamellen mit Licht und Schatten, Bänder
  if (op.box) flowerBoxF(m, f, pl + 1.5, a - 0.3, z - 2.6, w + 0.6, sd);
}
// Blumenkasten: Holz mit Maserung und Eisenband, Laub aus Blättchen, Ranken, runde Blüten mit Mitte
function flowerBoxF(m, f, pl, a, z, w, sd) { faceF(m, f, pl, a, z, w, 1.5, 0.4, (o, x, y, nx, ny) => { const e = y >= ny - 2; o.c = mulc(P.braunD, (e ? (y === ny - 1 ? 1.7 : 1.35) : y === 0 ? 0.55 : y === ny - 3 ? 0.62 : y === 3 ? 0.78 : 1.12) * (x === 0 ? 1.1 : x === nx - 1 ? 0.7 : 1) * (0.92 + hash(x >> 2, y, sd + 40) * 0.16)); if (!e && (x === 4 || x === nx - 5)) o.c = P.anthr; });
  const cols = [P.rot, P.rosa, P.gelb, P.weiss, P.koralle, P.flieder], nb = Math.max(1, Math.floor(w / 1.5));
  faceF(m, f, pl + 0.1, a, z + 0.5, w, 3.5, 0.45, (o, x, y, nx) => { o.noH = true; o.sp = 0.08; const yb = y - 5; let bl = 0; for (let k = 0; k < nb; k++) { const cx = Math.round((k + 0.5) * nx / nb + (hash(k, sd, 35) - 0.5) * 2), cy = 5 + Math.round(hash(k, sd, 36) * 3), dx = x - cx, dy = yb - cy, d = dx * dx + dy * dy; if (d <= 5) { const c = pick(k + sd, cols); o.c = d === 0 ? P.gelb : mulc(c, d <= 1 ? 0.9 : dy > 0 ? 1.12 : dy < -1 || dx > 1 ? 0.76 : 1); if (d === 0 && c === P.gelb) o.c = P.orange; bl = 1; break; } }
    if (bl) return; const top = 4 + Math.round(vnoise(x * 0.35, 1, sd + 31) * 5), ran = hash(x >> 1, sd, 33) > 0.68 ? -1 - Math.floor(hash(x >> 1, sd, 34) * 4) : 0; if (yb >= top || yb < ran) { o.skip = true; return; } const n = hash(x >> 1, yb >> 1, sd + 2), n2 = hash(x, yb, sd + 3); if (yb === top - 1 && n2 < 0.4) { o.skip = true; return; } o.c = mulc(n > 0.5 ? P.laub2 : P.laub, (0.72 + n2 * 0.45) * (yb >= top - 1 ? 1.15 : yb < 0 ? 0.95 : 1)); }); }
// ---------- Tür FEIN: Zarge mit Profil, Kassetten mit Licht- und Schattenkante, Holzmaserung, Beschläge ----------
function doorF(m, f, pl, a, w, h, op) { const col = op.col || P.braun, fr = op.fr || P.weiss, glow = op.glow || P.warm, z0 = op.z || 0, brass = P.gold, r = w / 2;
  faceF(m, f, pl + 0.3, a, z0, w, h, 0.3, (o, x, y, nx, ny) => { const X = nx - 1 - x, Y = ny - 1 - y, u = x * 0.25, v = y * 0.25 - 0.25, W2 = (nx - 1) * 0.25; let rand = Math.min(x, X, Y);
    if (op.arch && v > h - r) { const d = Math.hypot(u - W2 / 2, v - (h - r)); if (d > W2 / 2 + 0.12) { o.skip = true; return; } rand = Math.min(rand, Math.floor((W2 / 2 + 0.12 - d) * 4)); }
    if (rand < 4) { o.c = mulc(fr, rand === 0 ? (Y === 0 ? 1.1 : x === 0 ? 1.04 : 0.86) : rand === 1 ? 0.97 : rand === 2 ? 0.8 : 0.52); return; }
    const L = 4, R = nx - 5, gw = R - L + 1, mid = L + (gw >> 1), B = ny - 5; if (op.dbl && (x === mid || x === mid - 1)) { o.c = mulc(col, x === mid ? 0.36 : 0.7); return; }
    const li = op.dbl ? (x < mid ? x - L : x - mid - 1) : x - L, re = op.dbl ? (x < mid ? mid - 2 - x : R - x) : R - x, gr = op.dbl ? (x < mid ? re : li) : re, hz = Math.round(ny * 0.44), gl0 = Math.round(ny * 0.5);
    if (op.glass === 2) { const e = Math.min(li, re); if (e < 2 || y < 6 || y > B - 3) { o.c = mulc(col, y < 6 ? (y === 5 ? 1.05 : 0.8) : li === 0 ? 1.18 : re === 0 ? 0.8 : 0.96); o.sp = 0.4; if ((y === 2 || y === 3) && op.kick) { o.c = mulc(P.chrom, y === 3 ? 1 : 0.8); o.sp = 0.8; } return; }
      let c = mixc(GLAS_U, GLAS_O, clamp((y / ny - 0.42) * 4, 0, 1)); const d = (x + y) % 20; if (d < 5) c = mixc(c, HIGL, d === 0 || d === 4 ? 0.2 : 0.38); if (li === 2 || y === B - 3) c = mulc(c, 0.6); o.c = c; o.sp = 0.9; o.sh = 60; o.e = E(glow, 0.98);
      if (gr < 5 && Math.abs(y - hz) < 7) { if (gr === 3 || (gr === 2 && Math.abs(y - hz) > 4)) { o.c = mulc(P.chrom, gr === 3 ? 1 : 0.7); o.sp = 0.9; o.e = null; } } else if (y === hz || y === hz - 1) { o.c = mulc(P.chrom, y === hz ? 1 : 0.62); o.sp = 0.9; o.e = null; }
      if (op.sticker && y >= hz + 8 && y <= hz + 13 && li >= 4 && li <= 11 && (!op.dbl || x < mid)) { const b2 = y === hz + 8 || y === hz + 13; o.c = b2 || (y < hz + 12 && y > hz + 9 && li % 2) ? P.rot : P.weiss; o.e = E(o.c, 0.4); } return; }
    if (op.glass && y >= gl0 && y <= B - 3 && li >= 3 && re >= 3) { const gx = li - 3, gX = re - 3, gy = y - gl0, gY = B - 3 - y, e = Math.min(gx, gX, gy, gY), hx = (gx + gX) >> 1, hy = (gy + gY) >> 1; if (e === 0) { o.c = mulc(col, gx === 0 || gY === 0 ? 0.55 : 1.2); return; }
      if (gx === hx || gy === hy) { o.c = mulc(col, 1.18); return; } let c = mixc(P.glas, GLAS_O, 0.2 + 0.4 * gy / (gy + gY)); const d = (x + y) % 14; if (d < 3) c = mixc(c, HIGL, 0.34); if (gx === 1 || gY === 1 || gx === hx + 1 || gy === hy - 1) c = mulc(c, 0.6); o.c = c; o.sp = 0.9; o.sh = 60; o.e = E(glow, 1); return; }
    let fc = 0.955 + hash(x, y >> 3, 9) * 0.07 + (vnoise(x * 0.8, y * 0.12, 10) - 0.5) * 0.12; if (li === 0) fc *= 1.14; else if (re === 0) fc *= 0.78;
    const pan = (x0, x1, y0, y1) => { if (x1 - x0 < 3 || y1 - y0 < 3 || li < x0 || li > x1 || y < y0 || y > y1) return; const l = li - x0, q = x1 - li, b = y - y0, t = y1 - y, e = Math.min(l, q, b, t); fc *= e === 0 ? (l === 0 || t === 0 ? 0.55 : 1.26) : e === 1 ? 0.88 : e === 2 ? (l === 2 || t === 2 ? 1.16 : 0.84) : 1.02; };   // Kassette: vertieft, Mittelfeld erhaben
    const br = li + re, pm = br >> 1, vt = op.arch ? Math.min(B - 3, 2 * HDR(h - r) - 2) : B - 3; if (br >= 13 && !op.dbl) { pan(2, pm - 1, 6, gl0 - 5); pan(pm + 2, br - 2, 6, gl0 - 5); if (!op.glass) { pan(2, pm - 1, gl0 + 1, vt); pan(pm + 2, br - 2, gl0 + 1, vt); } } else { pan(2, br - 2, 6, gl0 - 5); if (!op.glass) pan(2, br - 2, gl0 + 1, vt); }
    o.c = mulc(col, fc); o.sp = 0.12;
    if (y < 4) { o.c = mulc(brass, y === 3 ? 1.02 : y === 0 ? 0.55 : 0.78); if (y === 2 && (li === 1 || re === 1)) o.c = mulc(brass, 0.5); o.sp = 0.7; o.sh = 40; }
    const sy = y - (gl0 - 4); if (op.slot !== 0 && !op.dbl && nx >= 16 && sy >= 0 && sy < 2 && Math.abs(li - pm) <= 3) { o.c = mulc(brass, sy === 0 ? 0.42 : 1.05); o.sp = 0.8; o.sh = 40; }            // Briefschlitz
    if (gr === 2 && y >= hz - 2 && y <= hz + 3) { o.c = mulc(brass, y === hz + 3 ? 1.15 : y === hz - 1 ? 0.2 : 0.88); o.sp = 0.8; o.sh = 40; }                                  // Langschild, Schlüsselloch
    if (gr >= 3 && gr <= 4 && (y === hz + 2 || y === hz + 1)) { o.c = y === hz + 2 ? mulc(brass, 1.3) : mulc(o.c, 0.55); if (y === hz + 2) { o.sp = 0.9; o.sh = 50; } }                                                                                                       // Klinke mit Schatten
  }); }
function doorYF(m, X0, w, h, y0, col) { const base = col || C.woodD, r = w / 2;
  faceF(m, 'y', y0 + 0.3, X0, 0, w, h, 0.3, (o, x, y, nx, ny) => { const u = x * 0.25, v = y * 0.25 - 0.25, W2 = (nx - 1) * 0.25; let rand = Math.min(x, nx - 1 - x); if (v > h - r) { const d = Math.hypot(u - W2 / 2, v - (h - r)); if (d > W2 / 2 + 0.12) { o.skip = true; return; } rand = Math.min(rand, Math.floor((W2 / 2 + 0.12 - d) * 4)); }
    if (rand < 4) { o.c = mulc(C.beam, [1.25, 1.6, 1.1, 0.55][rand]); return; } const bnd = [6, 2 * HDR(h - r) - 3]; for (const b of bnd) if (y >= b - 1 && y <= b + 3) { const k = y - b, nt = x % 8 === 4 && k === 1; o.c = k < 0 ? mulc(base, 0.5) : nt ? mulc(C.iron2, 2) : mulc(C.iron, k === 3 ? 1.6 : k === 0 ? 0.8 : 1.1); o.sp = 0.5; o.sh = 30; return; }
    const g = x % 8; o.c = mulc(base, (g === 0 ? 0.45 : g === 1 ? 0.8 : g === 2 ? 1.18 : 1) * (0.88 + hash(x >> 3, 1, 7) * 0.16 + hash(x, y >> 3, 8) * 0.1)); o.sp = 0.06;
    const dx = x - Math.round(nx * 0.75), dy = y - Math.round(ny * 0.45), d = Math.hypot(dx, dy + 1); if (d > 1.4 && d < 2.9) { o.c = mulc(C.gold, dy > 0 ? 1.2 : 0.8); o.sp = 0.8; o.sh = 40; } else if (Math.abs(dx) < 1 && dy === 2) o.c = C.gold; }); }
// Lattenzaun: Latten 3 Punkte breit mit Spitze und Nagel, Riegel dahinter, Pfosten mit Kappe
function picketF(m, x0, y0, x1, y1, h, col) { const hor = Math.abs(x1 - x0) > Math.abs(y1 - y0), a0 = hor ? Math.min(x0, x1) : Math.min(y0, y1), a1 = hor ? Math.max(x0, x1) : Math.max(y0, y1), pl = hor ? y0 : x0, n = 2 * HDR(a1 - a0) + 1, nv = 2 * HDR(h) + 1, r1 = Math.round(nv * 0.3), r2 = Math.round(nv * 0.72); m.hsOn(); m.ex = (m.ex || 0) + 1;
  for (let i = 0; i <= n; i++) { const pi = Math.min(i % 48, n - i), post = i % 48 < 4 || n - i < 4, q = i % 6; for (let j = 0; j <= nv + 5; j++) { let k = 0;
      if (post) { if (j > nv + 4) continue; const p = i % 48 < 4 ? i % 48 : 3 - pi; if (j === nv + 4 && (p === 0 || p === 3)) continue; k = j >= nv + 3 ? 1.12 : j === nv + 2 ? 0.66 : p === 0 ? 1.06 : p === 3 ? 0.72 : 0.94; }
      else if (q >= 4) { if (Math.abs(j - r1) > 1 && Math.abs(j - r2) > 1) continue; k = j === r1 + 1 || j === r2 + 1 ? 0.78 : 0.56; }
      else { const top = nv + (q === 0 || q === 3 ? 1 : 3); if (j > top) continue; k = j === top ? 1.12 : q === 0 ? 1.06 : q === 3 ? 0.7 : 0.97; if ((j === r1 || j === r2) && q === 1) k = 0.62; k *= 0.97 + hash(i, j >> 2, 77) * 0.06; if (j < 2) k *= 0.8; }
      for (const s of [1, -1]) { const o = m.reset(); o.c = mulc(col, k); o.bias = 0.2; o.noH = true; o.fine = true; if (hor) m.put(a0 + i * 0.25, pl, 0.05 + j * 0.25, 0, s, 0); else m.put(pl, a0 + i * 0.25, 0.05 + j * 0.25, s, 0, 0); } } } m.ex--; m.hsOff(); }
/* 57-KANTE: gezeichnete Zäune. Alle Punkte werden auf dem Bildraster gesetzt: Latten sind aufrecht (beide Spalten gleich hoch), der Zaun läuft in gleichmäßigen 2:1-Stufen. */
function bildLage(m, X, Y, Z) { X += m.tx || 0; Y += m.ty || 0; const r = m.rot | 0; let q; if (r === 1) { q = X; X = m.FB - Y; Y = q; } else if (r === 2) { X = m.FA - X; Y = m.FB - Y; } else if (r === 3) { q = X; X = Y; Y = m.FA - q; } return [m.K * (m.ox + X - Y), m.K * (m.oy + (X + Y) / 2 - Z)]; }
// malt je Bildspalte: fn(k = Spalten-Paar, i = Spalte im Paar, a = Lage am Zaun 0…L, setz(z0, z1, Farbfaktor)); z in Einheiten
function zZeile(m, x0, y0, x1, y1, col, fn) { const K = m.K, hor = Math.abs(x1 - x0) > Math.abs(y1 - y0), a0 = hor ? Math.min(x0, x1) : Math.min(y0, y1), L = Math.abs(hor ? x1 - x0 : y1 - y0), pl = hor ? y0 : x0, n = Math.round(L * K), g = K > 2 ? 4 : 2, hs = K > 2; if (hs) { m.hsOn(); m.ex = (m.ex || 0) + 1; }
  for (let i = 0; i <= n; i++) { const a = a0 + i / K, X = hor ? a : pl, Y = hor ? pl : a, q = bildLage(m, X, Y, 0), sx = Math.floor(q[0] + 0.25), k = Math.floor(sx / g), d = sx - k * g, q0 = bildLage(m, hor ? a + 1 / K : pl, hor ? pl : a + 1 / K, 0), st = (q0[1] - q[1]) * (q0[0] > q[0] ? 1 : -1), dz = st * d / K, rest = q[1] - st * d, fr = (rest - Math.floor(rest + 0.25)) / K;
    fn(k, d, i / K, (z0, z1, f) => { const b0 = Math.round(z0 * K), b1 = Math.round(z1 * K); for (let b = b0; b <= b1; b++) for (const s of [1, -1]) { const o = m.reset(); o.c = f === 1 ? col : mulc(col, f); o.bias = 0.2 - 3 * dz - fr; o.noH = true; o.fine = true; m.put(X, Y, b / K + dz + fr + 0.02, hor ? 0 : s, hor ? s : 0, 0); } }, L); }
  if (hs) { m.ex--; m.hsOff(); } }
function zPicket(m, x0, y0, x1, y1, h, col) { const K = m.K, g = K > 2 ? 4 : 2, p = 1 / K; zZeile(m, x0, y0, x1, y1, col, (k, d, a, setz, L) => { const ende = a < g * p || a > L - g * p;
  if (K === 1) { setz(0, h, k & 1 ? 0.8 : 1); return; }   // normal: geschlossenes Band mit Latten-Takt
  if (K > 2) {   // Ultra: einzelne Latten mit gebrochenen Ecken, dahinter zwei schmale Riegel, dazwischen Durchblick
    if (ende) { setz(0, h + 1.5, d === 0 ? 1.06 : d === 3 ? 0.76 : 0.94); return; }
    if (k & 1) { setz(h * 0.32, h * 0.32 + p, 0.66); setz(h * 0.82, h * 0.82 + p, 0.72); return; }
    const o = h + (d === 0 || d === 3 ? 0.5 : 0.75); setz(0, o - 2 * p, d === 0 ? 1.04 : d === 3 ? 0.74 : 0.94); setz(o - p, o, 1.1); return; }
  if (ende) { setz(0, h + 1.5, d < g / 2 ? 1.04 : 0.86); return; }
  if (k & 1) { setz(h * 0.35, h - p, 0.62); return; } setz(0, h + 0.5, d < g / 2 ? 1 : 0.86); }); }
function zFence(m, pts, h, col, rails) { const K = m.K, p = 1 / K; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if (Math.abs(a[0] - b[0]) > 0.01 && Math.abs(a[1] - b[1]) > 0.01) return false; }
  for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], B = pts[i + 1], L0 = Math.abs(A[0] - B[0]) + Math.abs(A[1] - B[1]); if (L0 < 0.4) continue; const n = Math.max(1, Math.round(L0 / 5)), oben = K === 1 ? Math.round(h) : h, dick = K > 1 || oben >= 3 ? 1 - (K > 1 ? p : 0) : 0, zu0 = Math.round(oben * 0.42 * K) / K, zwei = (rails || 2) > 1 && K > 1 && oben - (K > 1 ? 0.5 : 0) - dick - (zu0 + dick / 2) >= 3 * p - 1e-6;
    zZeile(m, A[0], A[1], B[0], B[1], col, (k, d, a, setz, L) => { const t = a / L * n, q = Math.round(t), w = Math.abs(a - q * L / n); if (w < 0.5 - 1e-3 || (q === 0 && a < 1 - 1e-3) || (q === n && a > L - 1 + 1e-3)) { setz(0, oben + (K > 1 ? 0.5 : 0), K > 1 && d >= (K > 2 ? 2 : 1) ? 0.84 : 1); return; } setz(oben - dick - (K > 1 ? 0.5 : 0), oben - (K > 1 ? 0.5 : 0), 0.93); if (zwei) setz(zu0 - dick / 2, zu0 + dick / 2, 0.8); }); }
  return true; }
// Markise: Streifen mit Saum, weiche Falten zwischen den Stangen, gewebter Stoff, Volant mit runden Bögen und Naht
function awningF(m, f, pl, a0, a1, zt, d, drop, c1, c2, sw) { const L = Math.hypot(d, drop); sw = sw || 2; const st = m.hsOn(), nt = Math.ceil(L / (0.6 * st)), col = A => Math.floor((A - a0 + 1e-4) / sw) % 2 ? c1 : c2;
  for (let i = 0; i <= nt; i++) { const t = i / nt; for (let A = a0; A <= a1 + 1e-6; A += st) { const o = m.reset(), k = ((A - a0) % sw), n = (Math.round(A * 4) + i) & 1; let q = 0.9 + t * 0.15; if (k < 0.24) q *= 0.8; else if (k >= sw - 0.26) q *= 0.93; q *= 0.965 + n * 0.035 + (vnoise(A * 0.55, t * 1.5, 71) - 0.5) * 0.1; if (t < 0.06) q *= 0.75; if (A < a0 + 0.2 || A > a1 - 0.2) q *= 0.85; o.c = mulc(col(A), q); o.bias = 0.45; const z = zt - t * drop; if (f === 'y') m.put(A, pl + t * d, z, 0, drop, d); else m.put(pl + t * d, A, z, drop, 0, d); } }
  m.hsOff(); Q(m, f, pl + d, a0, a1, zt - drop - 1.85, zt - drop, (o, u, v) => { const k = ((u % sw) + sw) % sw, rd = Math.abs(k - sw / 2 + 0.125) / (sw / 2), bo = 0.62 * rd * rd * rd; if (v < bo) { o.skip = true; return; } o.c = mulc(Math.floor((u + 1e-4) / sw) % 2 ? (f === 'y' ? c1 : c2) : (f === 'y' ? c2 : c1), v < bo + 0.25 ? 0.62 : v > 1.55 ? 1.08 : v > 1.3 ? 0.74 : 0.9); o.bias = 0.5; }); }
// Dachrinne: Halbrund mit Glanzkante, Halter
function gutterF(m, a, b, own) { const alongX = a[1] === b[1], n = 2 * HDR(alongX ? b[0] - a[0] : b[1] - a[1]) + 1; m.hsOn(); m.ex = (m.ex || 0) + 1; const T = [0.92, 1.16, 1.02, 0.88, 0.72, 0.56];
  for (let i = 0; i <= n; i++) for (let j = 0; j < 6; j++) { const o = m.reset(), br = i % 20 === 4 || i % 20 === 5; o.c = mulc(j < 3 ? GUT : GUT2, T[j] * (br ? 0.74 : 1)); o.sp = 0.45; o.sh = 26; o.noH = true; o.fine = true; o.bias = 0.5; const z = a[2] + 0.02 - j * 0.25; if (alongX) m.putE(a[0] + i * 0.25, a[1], z, 0, 1, 0.2, own); else m.putE(a[0], a[1] + i * 0.25, z, 1, 0, 0.2, own); } m.ex--; m.hsOff(); }
// ---------- Boden HD ----------
function paveHD(o, X, Y) { if (RUHE.an) return zPave(o, X, Y); /* 57-RUHE */ if (MK > 2) return feinPave(o, X, Y); const iu = Math.round(X * 2), iv = Math.round(Y * 2), r = Math.floor(iv / 6), off = (r & 1) * 3, ju = ((iu + off) % 6 + 6) % 6, jv = ((iv % 6) + 6) % 6, b = Math.floor((iu + off) / 6);   // Platten 3×3 im Verband, Fuge 1 Punkt
  if (ju === 0 || jv === 0) { o.c = hash(iu, iv, 816) > 0.86 ? mulc(C.moss2, 0.8) : mulc(P.stein, 0.6); return; }
  o.c = mulc(P.stein, (0.9 + hash(b, r, 812) * 0.2) * (jv === 1 ? 1.07 : 1) * (ju === 5 ? 0.93 : 1) * (hash(iu, iv, 817) < 0.08 ? 0.9 : 1)); }
function lawnHD(o, X, Y) { if (RUHE.an) return zLawn(o, X, Y); /* 57-RUHE */ if (MK > 2) return feinLawn(o, X, Y); const iu = Math.round(X * 2), iv = Math.round(Y * 2), h2 = hash(iu, iv, 818);                               // einzelne Halme, Gänseblümchen, Butterblumen
  if (h2 < 0.06) o.c = mulc(o.c, 1.17); else if (h2 > 0.95) o.c = mulc(o.c, 0.85); else if (h2 > 0.9455) o.c = h2 > 0.9478 ? P.weiss : P.gelb; }
// ---------- Schrift HD: eigene 6×10-Schrift (Strich 2 Punkte) für alles, was normal in 3×5 steht; 5×7-Schrift und Bilder werden kantengeglättet verdoppelt ----------
const FONT6 = {}, FONT6N = {}, FONT6W = {};   // SCHILD: FONT6W = M und W mit Mittelspitze (8 breit, ragen je 1 Punkt in die Buchstaben-Lücken – die Wortbreite bleibt gleich)
{ const G = (F, s) => { const p = s.trim().split(/\s+/); for (let i = 0; i < p.length; i += 11) F[p[i] === 'SP' ? ' ' : p[i]] = p.slice(i + 1, i + 11).map(x => x.replace(/\./g, ' ')); };
  G(FONT6, `
A .####. ###### ##..## ##..## ###### ###### ##..## ##..## ##..## ##..##
B #####. ###### ##..## ##..## #####. #####. ##..## ##..## ###### #####.
C .##### ###### ##.... ##.... ##.... ##.... ##.... ##.... ###### .#####
D #####. ###### ##..## ##..## ##..## ##..## ##..## ##..## ###### #####.
E ###### ###### ##.... ##.... #####. #####. ##.... ##.... ###### ######
F ###### ###### ##.... ##.... #####. #####. ##.... ##.... ##.... ##....
G .##### ###### ##.... ##.... ##.### ##.### ##..## ##..## ###### .####.
H ##..## ##..## ##..## ##..## ###### ###### ##..## ##..## ##..## ##..##
I ## ## ## ## ## ## ## ## ## ##
J ....## ....## ....## ....## ....## ....## ##..## ##..## ###### .####.
K ##..## ##..## ##.### #####. ####.. ####.. #####. ##.### ##..## ##..##
L ##.... ##.... ##.... ##.... ##.... ##.... ##.... ##.... ###### ######
M ##..## ###### ###### ###### ##..## ##..## ##..## ##..## ##..## ##..##
N ##..## ###.## ###.## ###### ###### ##.### ##.### ##..## ##..## ##..##
O .####. ###### ##..## ##..## ##..## ##..## ##..## ##..## ###### .####.
P #####. ###### ##..## ##..## ###### #####. ##.... ##.... ##.... ##....
Q .####. ###### ##..## ##..## ##..## ##..## ##.### ###### .##### ....##
R #####. ###### ##..## ##..## ###### #####. ##.##. ##.### ##..## ##..##
S .##### ###### ##.... ##.... #####. .##### ....## ....## ###### #####.
T ###### ###### ..##.. ..##.. ..##.. ..##.. ..##.. ..##.. ..##.. ..##..
U ##..## ##..## ##..## ##..## ##..## ##..## ##..## ##..## ###### .####.
V ##..## ##..## ##..## ##..## ##..## ##..## ##..## .####. .####. ..##..
W ##..## ##..## ##..## ##..## ##..## ##..## ###### ###### ###### ##..##
X ##..## ##..## ##..## .####. ..##.. ..##.. .####. ##..## ##..## ##..##
Y ##..## ##..## ##..## .####. .####. ..##.. ..##.. ..##.. ..##.. ..##..
Z ###### ###### ....## ...### ..###. .###.. ###... ##.... ###### ######
Ä ##..## ...... .####. ###### ##..## ###### ###### ##..## ##..## ##..##
Ö ##..## ...... .####. ###### ##..## ##..## ##..## ##..## ###### .####.
Ü ##..## ...... ##..## ##..## ##..## ##..## ##..## ##..## ###### .####.
0 .####. ###### ##..## ##.### ##.### ###.## ###.## ##..## ###### .####.
1 ..##.. .###.. ####.. ..##.. ..##.. ..##.. ..##.. ..##.. ###### ######
2 .####. ###### ##..## ....## ...### ..###. .###.. ###... ###### ######
3 #####. ###### ....## ....## .####. .####. ....## ....## ###### #####.
4 ##..## ##..## ##..## ##..## ###### ###### ....## ....## ....## ....##
5 ###### ###### ##.... #####. ###### ....## ....## ##..## ###### .####.
6 .####. ###### ##.... ##.... #####. ###### ##..## ##..## ###### .####.
7 ###### ###### ....## ....## ...##. ...##. ..##.. ..##.. ..##.. ..##..
8 .####. ###### ##..## ##..## .####. .####. ##..## ##..## ###### .####.
9 .####. ###### ##..## ##..## ###### .##### ....## ....## ###### .####.
? .####. ###### ##..## ....## ...### ..###. ..##.. ...... ..##.. ..##..
- ...... ...... ...... ...... ###### ###### ...... ...... ...... ......
+ ...... ...... ..##.. ..##.. ###### ###### ..##.. ..##.. ...... ......
/ ....## ....## ...##. ...##. ..##.. ..##.. .##... .##... ##.... ##....
$ ..##.. .##### ###### ##.... #####. .##### ....## ###### #####. ..##..
% ##..## ##.### ...##. ..###. ..##.. .###.. .##... ###.## ##..## ......
* ...... ..##.. ##.### .####. ###### .####. ###.## ..##.. ...... ......
' ## ## .# .. .. .. .. .. .. ..
. .. .. .. .. .. .. .. .. ## ##
, .. .. .. .. .. .. .. ## ## .#
! ## ## ## ## ## ## .. .. ## ##
: .. .. ## ## .. .. ## ## .. ..
& ..###... .##.##.. .##.##.. ..###... .####.## ##.##### ##..###. ##..###. ######## .####.##
SP .... .... .... .... .... .... .... .... .... ....
`);
  G(FONT6N, `
1 ..## .### #### ..## ..## ..## ..## ..## ..## ..##
- .... .... .... .... #### #### .... .... .... ....
. ...... ...... ...... ...... ...... ...... ...... ...... ..##.. ..##..
! ..##.. ..##.. ..##.. ..##.. ..##.. ..##.. ...... ...... ..##.. ..##..
' ..##.. ..##.. ...#.. ...... ...... ...... ...... ...... ...... ......
I ###### ###### ..##.. ..##.. ..##.. ..##.. ..##.. ..##.. ###### ######
`); }
{ const G6W = `M ##....## ###..### ######## ##.##.## ##.##.## ##....## ##....## ##....## ##....## ##....##
W ##....## ##....## ##....## ##....## ##....## ##.##.## ##.##.## ######## ###..### ##....##`; for (const q of G6W.split('\n')) { const p = q.split(' '); FONT6W[p[0]] = p.slice(1).map(r => r.replace(/\./g, ' ')); } }   // SCHILD
// SCHILD: ein Zeichen an eine 10-zeilige HD-Schriftzeile hängen (sep = Lücke davor); M/W breit mit Mittelspitze, Lücken daneben je 1 Punkt schmaler
function add6(r, ch, g, sep) { const Wg = FONT6W[ch], wide = !!Wg && g === FONT6[ch]; let s = r[0].length ? sep : ''; if (s.length > 1 && (wide || r._wide)) s = s.slice(1); for (let i = 0; i < 10; i++) r[i] += s + (wide ? Wg[i] : g[i]); r._wide = wide; return r; }
// Kantenglättende Verdopplung (Scale2x) eines Zeichen-Bildes
function epx2(rows) { const H = rows.length, W = Math.max(...rows.map(r => r.length)), g = (x, y) => (y < 0 || y >= H || x < 0 || x >= rows[y].length) ? ' ' : rows[y][x], out = [];
  for (let y = 0; y < H; y++) { let r0 = '', r1 = ''; for (let x = 0; x < W; x++) { const p = g(x, y), a = g(x, y - 1), b = g(x + 1, y), c = g(x - 1, y), d = g(x, y + 1);
      r0 += (c === a && c !== d && a !== b ? a : p) + (a === b && a !== c && b !== d ? b : p); r1 += (d === c && d !== b && c !== a ? c : p) + (b === d && b !== a && d !== c ? d : p); } out.push(r0, r1); } return out; }
// Doppelt so feines Zeichen-Bild: Schriftzüge aus textRows (rows.txt) in der 6×10-Schrift, alles andere geglättet verdoppelt
function hdRows(rows) { if (rows._hd) return rows._hd; let out; const s = rows.txt, F = rows.F;
  if (s !== undefined && F && !rows.big && rows.length === 5) { out = Array(10).fill(''); for (const ch of s) { const g = F[ch] || F[' '], w = g[0].length; let g6 = FONT6[ch]; if (!g6 || g6[0].length !== w * 2) g6 = FONT6N[ch]; if (!g6 || g6[0].length !== w * 2 || !F[ch]) g6 = epx2(g); const Wg = g6 === FONT6[ch] ? FONT6W[ch] : null, cut = Wg && out[0].length && !out._wide ? 1 : 0; /* SCHILD: M/W mit Mittelspitze */ for (let i = 0; i < 10; i++) out[i] = (cut ? out[i].slice(0, -1) : out[i]) + (Wg ? Wg[i] + ' ' : g6[i] + '  '); out._wide = !!Wg; } }
  else out = epx2(rows);
  rows._hd = out; return out; }
const hdTag = (rows, s, big, F) => { rows.txt = s; rows.big = !!big; rows.F = F; return rows; };
// Schrift punktgenau (1 Schrift-Punkt = 1 feiner Bildpunkt), in den Drehungen 1/2 trägt die Rückseite denselben Schriftzug
function pixTextHD(m, y, a0, z0, rows, col, glow) { const R2 = hdRows(rows), H = R2.length, yr = y; a0 = Math.round(a0); y = Math.ceil(y - 1e-6); z0 = Math.round(z0);
  const fn = m.K > 2 && !m.rec, R4 = fn ? hdRows4(rows) : null, H4 = 2 * H, frF = q => (((q % 0.5) + 0.5) % 0.5) / 2; if (fn) { m.hsOn(); m.ex = (m.ex || 0) + 1; }   // FEIN
  const pt = (X, Yp, Z, ny, bi) => { const o = m.reset(); o.c = col; if (glow) o.e = E(col, glow); o.bias = bi || 1.7; o.sp = 0.1; o.txt = 1; o.fine = true; m.put(X, Yp, Z, 0, ny, 0); };
  if (m.rec) schildMerk(m, 'y', yr, a0 - 0.5, R2[0].length / 2, z0, H / 2);   // SCHILD
  if (!m.rec && (m.rot === 1 || m.rot === 2)) { const Wd = R2[0].length, hi = schildHinten(m, 'y', yr, a0 - 0.5, Wd / 2, z0, H / 2), ok = hi && !hi.alt, yb = ok ? Math.floor(hi.p) : Math.floor(yr + 1e-6) - 1, zb = ok ? Math.round(hi.z) : z0, bi = ok && (hi.R.p = yb, schildBrett(m, 'y', hi, col, SCHILD_BG)) ? 3.2 : 1.7;   /* SCHILD */
    if (fn) { for (let r = 0; r < H4; r++) for (let c = 0; c < 2 * Wd; c++) { if (R4[H4 - 1 - r][2 * Wd - 1 - c] !== '#') continue; const X = a0 - 0.75 + c * 0.25; pt(X, yb, zb - 0.25 + r * 0.25 + frF(m.rot === 1 ? X - yb : -X - yb), -1, bi); } }
    else for (let r = 0; r < H; r++) for (let c = 0; c < Wd; c++) { if (R2[H - 1 - r][Wd - 1 - c] !== '#') continue; const X = a0 + (c - 1) * 0.5, fr = (((m.rot === 1 ? X - yb : -X - yb) % 1) + 1) % 1; pt(X, yb, zb + r * 0.5 + fr / 2, -1, bi); } }
  if (fn) { for (let r = 0; r < H4; r++) for (let c = 0; c < R4[r].length; c++) { if (R4[H4 - 1 - r][c] !== '#') continue; const X = a0 - 0.5 + c * 0.25; pt(X, y, z0 - 0.25 + r * 0.25 + frF(X + y), 1); } m.ex--; m.hsOff(); return; }
  for (let r = 0; r < H; r++) for (let c = 0; c < R2[r].length; c++) { if (R2[H - 1 - r][c] !== '#') continue; const X = a0 + (c - 1) * 0.5; pt(X, y, z0 + r * 0.5 + (((X + y) % 1) + 1) % 1 / 2, 1); } }
function bitmapHD(m, f, pl, a0, z0, rows, pal, sc, bias) { sc = sc || 1; const fn = m.K > 2, R2 = fn ? hdRows4(rows) : hdRows(rows), H = R2.length, Wd = Math.max(...R2.map(r => r.length)), s2 = fn ? sc / 4 : sc / 2, rd = fn ? 0.25 : 0.5;   // FEIN
  const F = fn ? (mm, ff, pp, x0, x1, y0, y1, g) => mm.wand(ff, pp, x0, x1, y0, y1, g, 0, 1) : Q; F(m, f, pl, a0, a0 + Wd * s2 - (fn ? 0.5 : rd), z0, z0 + H * s2 - (fn ? 0.5 : rd), (o, u, v) => { const ch = R2[H - 1 - Math.min(H - 1, Math.floor(v / s2 + 1e-6))][Math.min(Wd - 1, Math.floor(u / s2 + 1e-6))]; if (ch === ' ' || ch === undefined) { o.skip = true; return; }
    const p = pal[ch]; if (!p) { o.skip = true; return; } o.bias = bias === undefined ? 0.5 : bias; if (rows.txt !== undefined) o.txt = 1; if (p.c) { o.c = p.c; if (p.e) o.e = p.e; o.sp = p.sp || 0.1; o.sh = 30; } else o.c = p; }); }
function hdRows4(rows) { return rows._h4 || (rows._h4 = epx2(hdRows(rows))); }   // FEIN: Buchstaben noch einmal kantengeglättet verdoppelt
function backTextHD(m, pl, a0, z0, rows, sc, fg, glow) { if (m.rec || (m.rot !== 1 && m.rot !== 2)) return; const fn = m.K > 2, R2 = fn ? hdRows4(rows) : hdRows(rows), H = R2.length, Wd = R2[0].length, s2 = fn ? sc / 4 : sc / 2, o = m.o, rd = m.h5; if (fn) { m.hsOn(); m.ex = (m.ex || 0) + 1; z0 -= 0.25; }
  for (let u = 0; u <= Wd * s2 - rd + 1e-6; u += rd) for (let vv = 0; vv <= H * s2 - rd + 1e-6; vv += rd) { const ch = R2[H - 1 - Math.min(H - 1, Math.floor(vv / s2 + 1e-6))][Wd - 1 - Math.min(Wd - 1, Math.floor(u / s2 + 1e-6))]; if (ch !== '#') continue; m.reset(); o.c = fg; if (glow) o.e = E(fg, glow); o.bias = 1.2; o.txt = 1; o.fine = true; m.put(a0 + u, pl, z0 + vv, 0, -1, 0); } if (fn) { m.ex--; m.hsOff(); } }
// Weitergabe an die Zusatz-Dateien (art-neu.js, art-k2.js, besonder-art.js): dort stehen Kopien der Helfer, die bei Maßstab 2 hierher umleiten
const HDX = { ruhe: RUHE.an, lage: (o, X, Y, Z) => { bild(o, X, Y, Z); return [SX, SY]; }, /* 73-NATUR */ zFence, zPicket, zAntenne,  zLogs, zBlech, zPlanks, zAsph,  on: () => MK > 1, fein: () => MK > 2, blatt, laub: laubF, frucht: fruchtF, kies: feinKies, asph: feinAsph, halme: feinLawn, h4, awning: awningF, faceE: faceEpx, topE: topEpx, rows4: hdRows4, faceF, bl: () => [BL, BL2, BR], face: faceHD, mKlinker: RUHE.an ? zKlinker : hdKlinker, mPutz: RUHE.an ? zPutz : hdPutz, mWasch: RUHE.an ? zWasch : hdWasch, blech: zBlech, mSiding: RUHE.an ? zSiding : hdSiding, mVSiding: RUHE.an ? zVSiding : hdVSiding, win: winHD, door: doorHD, doorY: doorYHD, picket: picketHD, pave: paveHD, lawn: lawnHD, rows: hdRows, tag: hdTag, epx: epx2, pixText: pixTextHD, bitmap: bitmapHD, backText: backTextHD, gutter: gutterHD, flowerBox: flowerBoxHD, FONT6, FONT6N, FONT6W, add6, pixTextN: (m, y, a0, z0, rows, col, glow) => pixText(m, y, a0, z0, rows, col, glow), bitmapN: (m, f, pl, a0, z0, rows, pal, sc, bias) => bitmap(m, f, pl, a0, z0, rows, pal, sc, bias) };   // SCHILD: pixTextN/bitmapN = vollständige Helfer (alle Drehungen) für die Zusatz-Dateien

// ---------- Bauteile ----------
// Fenster: op = { fr, lit, glow, arch, bars (0 keine, 1 senkrecht, 2 Kreuz), sh (Läden-Farbe), box (Blumenkasten), sill, inner(o,u,v), light }
function win(m, f, pl, a, z, w, h, op) {
  if (m.K > 1) return winHD(m, f, pl, a, z, w, h, op);   // HD
  op = op || {}; const fr = op.fr || P.weiss, lit = op.lit === undefined ? 1 : op.lit, glow = op.glow || P.warm, bars = op.bars === undefined ? 2 : op.bars, r = w / 2;
  Q(m, f, pl + 0.25, a, a + w, z, z + h, (o, u, v) => {
    o.bias = 0.2;
    if (op.arch && v > h - r) { const d = (u - r) ** 2 + (v - (h - r)) ** 2; if (d > r * r) { o.skip = true; return; } if (d > (r - 0.95) ** 2) { o.c = fr; return; } }
    if (u < 0.9 || v < 0.9 || u > w - 0.9 || v > h - 0.9 || (bars && Math.abs(u - w / 2) < 0.45) || (bars === 2 && Math.abs(v - h * 0.55) < 0.45)) { o.c = fr; return; }
    o.c = op.glass || (v > h * 0.52 ? GLAS_O : (u - 0.9) < (w - 1.8) * 0.45 && v > h * 0.3 ? GLAS_O : GLAS_U); o.sp = 0.9; o.sh = 60; if (lit) o.e = E(glow, lit * (0.95 + hash(Math.floor(u), Math.floor(v), 7) * 0.4));
    if (op.inner) RUHE.an && MK === 1 ? op.inner(o, Math.floor(u / 2) * 2 + 0.75, Math.floor(v / 2) * 2 + 0.75) /* 57-KANTE: Auslage in 2×2-Klötzen statt Einzelpunkten */ : op.inner(o, u, v);
  });
  if (op.sill !== 0) Q(m, f, pl + 0.8, a - 0.5, a + w + 0.5, z - 1, z - 0.3, o => { o.c = op.sill || P.stein; o.bias = 0.4; });
  if (op.sh) for (const s0 of [a - 2.3, a + w + 0.3]) Q(m, f, pl + 0.5, s0, s0 + 2, z, z + h, (o, u, v) => { o.c = mulc(op.sh, v > h - 0.6 ? 1.25 : (v % 1.5) < 0.5 ? 0.72 : 1.05); o.bias = 0.3; });
  if (op.box) { Q(m, f, pl + 1.5, a - 0.3, a + w + 0.3, z - 2.6, z - 1, o => { o.c = P.braunD; o.bias = 0.4; }); for (let k = 0.5; k < w; k += 1.4) { const col = pick(Math.floor(k * 3 + a), [P.rot, P.rosa, P.gelb, P.weiss, P.koralle]); const A = a + k, p = f === 'y' ? [A, pl + 1.1, z - 0.4] : [pl + 1.1, A, z - 0.4]; m.ell(p[0], p[1], p[2], 0.9, 0.9, 0.9, (o, t, pp) => { o.c = pp < 1.3 ? col : P.laub; o.sp = 0.1; }); } }
  if (op.light) { const c = a + w / 2; f === 'y' ? m.light(c, pl + 4, z + h / 2, op.lr || 40, glow, op.light, 'win') : m.light(pl + 4, c, z + h / 2, op.lr || 40, glow, op.light, 'win'); }
}
// Tür: op = { col, fr, glass (Glas oben), arch, step, knob, dbl }
function door(m, f, pl, a, w, h, op) {
  if (m.K > 1) return doorHD(m, f, pl, a, w, h, op);   // HD
  op = op || {}; const col = op.col || P.braun, fr = op.fr || P.weiss, r = w / 2, z0 = op.z || 0;
  Q(m, f, pl + 0.3, a, a + w, z0, z0 + h, (o, u, v) => {
    o.bias = 0.3;
    if (op.arch && v > h - r) { const d = (u - r) ** 2 + (v - (h - r)) ** 2; if (d > r * r) { o.skip = true; return; } if (d > (r - 0.9) ** 2) { o.c = fr; return; } }
    if (u < 0.8 || u > w - 0.8 || v > h - 0.8) { o.c = fr; return; }
    if (op.dbl && Math.abs(u - w / 2) < 0.4) { o.c = mulc(col, 0.5); return; }
    if (op.glass && v > h * (op.glass === 2 ? 0.12 : 0.45) && v < h - 1.8 && u > 1.6 && u < w - 1.6) { o.c = P.glas; o.sp = 0.9; o.sh = 60; o.e = E(op.glow || P.warm, 0.9); return; }
    o.c = mulc(col, (Math.floor(u / 1.5) % 2 ? 0.88 : 1) * (0.92 + hash(Math.floor(u), Math.floor(v), 9) * 0.14)); o.sp = 0.1;
    if (Math.abs(u - (op.dbl ? w / 2 - 1 : w - 1.9)) < 0.5 && Math.abs(v - h * 0.45) < 0.5) { o.c = P.gold; o.sp = 0.8; o.sh = 40; }
  });
  if (op.step !== 0) { const sc = op.stepC || P.stein; f === 'y' ? m.box(a - 0.8, pl, 0, a + w + 0.8, pl + 2, 1, mFlat(sc)) : m.box(pl, a - 0.8, 0, pl + 2, a + w + 0.8, 1, mFlat(sc)); }
  const c = a + w / 2; m.door = f === 'y' ? [c / 16, (pl + 4) / 16] : [(pl + 4) / 16, c / 16];
}
// Markise (gestreift), d = Ausladung, drop = Gefälle
function awning(m, f, pl, a0, a1, zt, d, drop, c1, c2, sw) {
  if (m.K > 2) return awningF(m, f, pl, a0, a1, zt, d, drop, c1, c2, sw);
  const L = Math.hypot(d, drop); sw = sw || 2;
  for (let t = 0; t <= 1.0001; t += 0.45 / L) for (let A = a0; A <= a1 + 1e-6; A += m.h5) { const o = m.reset(); o.c = mulc(Math.floor((A - a0) / sw) % 2 ? c1 : c2, 0.9 + t * 0.15); o.bias = 0.45; const z = zt - t * drop; if (f === 'y') m.put(A, pl + t * d, z, 0, drop, d); else m.put(pl + t * d, A, z, drop, 0, d); }
  Q(m, f, pl + d, a0, a1, zt - drop - 1.6, zt - drop, (o, u, v) => { o.c = mulc(Math.floor(u / sw) % 2 ? (f === 'y' ? c1 : c2) : (f === 'y' ? c2 : c1), v < 0.5 && Math.floor(u) % 2 ? 0.6 : 0.85); o.bias = 0.5; });
}
// Flachdach mit Attika
function flat(m, x0, y0, x1, y1, z, ph, topMat, rimMat) {
  m.top(x0, y0, x1, y1, z, topMat);
  if (ph > 0) { m.box(x0, y0, z, x1, y0 + 1, z + ph, rimMat); m.box(x0, y0, z, x0 + 1, y1, z + ph, rimMat); m.box(x1 - 1, y0, z, x1, y1, z + ph, rimMat); m.box(x0, y1 - 1, z, x1, y1, z + ph, rimMat); }
}
// Pixel-Bild auf einer Wandfläche; pal: Zeichen -> { c, e, sp } oder Farbe
function bitmap(m, f, pl, a0, z0, rows, pal, sc, bias) {
  schildAuto(m, f, pl, a0, z0, rows, pal, sc || 1); if (rows.txt !== undefined && (sc || 1) === 1 && m.K === 1 && !m.rec) a0 += f === 'y' ? schildAus(m, 1, pl, a0) : schildAus(m, 0, pl, a0 + Math.max(...rows.map(r => r.length)) - 1);   // SCHILD: Rückseite + Schrift nicht verschmiert
  if (m.K > 1) return bitmapHD(m, f, pl, a0, z0, rows, pal, sc, bias);   // HD
  sc = sc || 1; const H = rows.length, Wd = Math.max(...rows.map(r => r.length));
  Q(m, f, pl, a0, a0 + Wd * sc - 0.5, z0, z0 + H * sc - 0.5, (o, u, v) => {
    const ch = rows[H - 1 - Math.min(H - 1, Math.floor(v / sc))][Math.min(Wd - 1, Math.floor(u / sc))]; if (ch === ' ' || ch === undefined) { o.skip = true; return; }
    const p = pal[ch]; if (!p) { o.skip = true; return; } o.bias = bias === undefined ? 0.5 : bias; if (rows.txt !== undefined) o.txt = 1;
    if (p.c) { o.c = p.c; if (p.e) o.e = p.e; o.sp = p.sp || 0.1; o.sh = 30; } else o.c = p;
  });
}
// Kreisscheibe auf Wandfläche
function disc(m, f, pl, ca, cz, r, fn) { Q(m, f, pl, ca - r, ca + r, cz - r, cz + r, (o, u, v) => { const d = Math.hypot(u - r, v - r); if (d > r + 0.2) { o.skip = true; return; } o.bias = 0.4; fn(o, d, Math.atan2(v - r, u - r), u - r, v - r); }); }
// Rad (Achse entlang Y, Sichtseite +Y) bzw. Achse entlang X
function wheel(m, ax, cx, cy, cz, r, t, hub) {
  const tyre = lin('#22242a');
  const face = (o, d, an) => { if (d > r * 0.55) { o.c = mulc(tyre, 0.9 + (Math.floor(an * 4) % 2) * 0.25); o.sp = 0.1; } else { o.c = d < r * 0.2 ? mulc(hub, 0.6) : hub; o.sp = 0.5; o.sh = 30; } };
  if (ax === 'y') disc(m, 'y', cy, cx, cz, r, face); else disc(m, 'x', cx, cy, cz, r, face);
  for (let an = 0; an < 6.283; an += (m.K > 2 ? 0.2 : 0.4) / r) for (let d = 0; d <= t; d += m.h5) { const o = m.reset(); o.c = mulc(tyre, 0.85 + (Math.floor(an * r) % 2) * 0.25); const c = Math.cos(an), s = Math.sin(an); if (ax === 'y') m.put(cx + c * r, cy - d, cz + s * r, c, 0, s); else m.put(cx - d, cy + c * r, cz + s * r, 0, c, s); }
}
function chimney80(m, x0, y0, x1, y1, z0, z1, col, col2) {
  m.box(x0, y0, z0, x1, y1, z1, mKlinker(col || P.klinker, col2 || P.klinker2, 31), (o, u, v) => { o.c = (u > 0.9 && v > 0.9 && u < x1 - x0 - 0.9 && v < y1 - y0 - 0.9) ? C.dark : P.betonD; });
  m.box(x0 - 0.5, y0 - 0.5, z1 - 1.2, x1 + 0.5, y1 + 0.5, z1 - 0.4, mFlat(P.betonD));
  m.smoke.push([(x0 + x1) / 2, (y0 + y1) / 2, z1 + 1]);
}
function zAntenne(m, x, y, z, h) { const mt = o => { o.c = P.blechD; o.sp = 0.2; }; m.tube([x, y, z], [x, y, z + h], 0.45, mt); for (const [k, l] of [[0.96, 2.5], [0.68, 3.5]]) m.tube([x - l, y, z + h * k], [x + l, y, z + h * k], 0.4, mt); }   /* 57-KANTE: Mast mit zwei klaren Querstäben */
function antenna(m, x, y, z, h) { if (RUHE.an) return zAntenne(m, x, y, z, h);
  const mt = o => { o.c = P.blech; o.sp = 0.6; o.sh = 30; };
  m.tube([x, y, z], [x, y, z + h], 0.3, mt);
  for (const [k, l] of [[0.95, 2.4], [0.8, 3], [0.65, 3.6]]) m.tube([x - l, y, z + h * k], [x + l, y, z + h * k], 0.25, mt);
  m.tube([x, y - 2, z + h * 0.5], [x, y + 2, z + h * 0.5], 0.25, mt);
}
function dish(m, x, y, z) { m.tube([x, y, z], [x, y, z + 2], 0.4, o => { o.c = P.blechD; }); m.ell(x + 0.6, y + 0.6, z + 3.2, 2.4, 2.4, 2, (o, t, p, X, Y) => { const k = (X - x) + (Y - y); o.c = k > 1.2 ? P.weiss : P.blech; o.sp = 0.3; if (k > 2.2) o.c = P.blechD; }); }
function bin(m, x, y, col) { m.cyl(x, y, 1.5, 0, 4, (o, u, v) => { o.c = mulc(col || P.blechD, (Math.floor(u * 1.2) % 2 ? 0.85 : 1)); o.sp = 0.4; o.sh = 20; }, o => { o.c = mulc(col || P.blechD, 0.7); }); m.cyl(x, y, 1.7, 4, 4.6, o => { o.c = P.blech; o.sp = 0.5; }, o => { o.c = P.blech; o.sp = 0.5; }); }
function lampGlobe(m, x, y, h, col) { const nt = NT(); if (nt && !m.rec) { nt.kugellampe(m, x, y, h, col, P.anthr, MILCH47, E(col || P.warm, 1.8)); m.light(x, y, h + 1.5, 62, col || P.warm, 1.1, 'lamp'); return; } /* 73-NATUR */ m.tube([x, y, 0], [x, y, h], 0.45, o => { o.c = P.anthr; o.sp = 0.5; o.sh = 30; }); m.ell(x, y, h + 1.4, 1.7, 1.7, 1.7, o => { o.c = MILCH47; o.e = E(col || P.warm, 1.8); o.sp = 0.6; }); m.light(x, y, h + 1.5, 62, col || P.warm, 1.1, 'lamp'); }
const MILCH47 = lin('#c6c1b2');   /* 47-MASS: Lampen-Kugeln sind Milchglas – am Tag keine weiß strahlenden Bälle mehr (vorher P.weiss + Leuchten 2,2); nachts leuchten sie weiter */
const FIG47 = (() => { let v = 0; try { const g = typeof self !== 'undefined' ? self : globalThis, m = /[?&]figur=([0-9.]+)/.exec((g.location && g.location.search) || ''); if (m) v = +m[1]; else { try { v = +g.localStorage.getItem('fogwick_figur') || 0; } catch (e) { /* Thread */ } } } catch (e) { v = 0; } return v >= 5 && v <= 11 ? v : 7; })(), KL47 = FIG47 < 9.5;   /* 47-MASS: Figuren-Maß (Standard 7 Punkte, ?figur=11 = alt). KL47: Kleinteile in den Grundstücken (Bank-Höhe, Hühner, Zwerge) im Verhältnis kleiner */
function bench(m, x, y, ax, col) { const nt = NT(); if (nt && !m.rec) return nt.bank(m, x, y, ax, col || P.braun, P.anthr, KL47 ? 0.68 : 1);   /* 73-NATUR, 47-MASS */
  if (KL47) { const c = col || P.braun, w = o => { o.c = mulc(c, 0.9); o.sp = 0.08; }, X = ax === 'x';   /* Sitz 1,4 hoch, Lehne bis 3,8 (vorher 2 / 5,6) */
    m.box(x, y, 1.4, x + (X ? 7 : 2.4), y + (X ? 2.4 : 7), 2, w, (o, u, v) => { o.c = mulc(c, Math.floor((X ? v : u) / 0.8) % 2 ? 1 : 0.8); }); if (X) m.wallY(y, x, x + 7, 2.4, 3.8, (o, u, v) => { o.c = mulc(c, v < 0.5 ? 0.6 : 1); }); else m.wallX(x, y, y + 7, 2.4, 3.8, (o, u, v) => { o.c = mulc(c, v < 0.5 ? 0.6 : 1); });
    for (const q of [0.6, 6.4]) X ? m.box(x + q - 0.4, y, 0, x + q + 0.4, y + 2.2, 1.4, mFlat(P.anthr)) : m.box(x, y + q - 0.4, 0, x + 2.2, y + q + 0.4, 1.4, mFlat(P.anthr)); return; }
  const c = col || P.braun, w = o => { o.c = mulc(c, 0.9); o.sp = 0.08; };
  if (ax === 'x') { m.box(x, y, 2, x + 7, y + 2.4, 2.8, w, (o, u, v) => { o.c = mulc(c, Math.floor(v / 0.8) % 2 ? 1 : 0.8); }); m.wallY(y, x, x + 7, 3.4, 5.6, (o, u, v) => { o.c = mulc(c, v < 0.5 ? 0.6 : 1); }); for (const xx of [x + 0.6, x + 6.4]) m.box(xx - 0.4, y, 0, xx + 0.4, y + 2.2, 2, mFlat(P.anthr)); }
  else { m.box(x, y, 2, x + 2.4, y + 7, 2.8, w, (o, u, v) => { o.c = mulc(c, Math.floor(u / 0.8) % 2 ? 1 : 0.8); }); m.wallX(x, y, y + 7, 3.4, 5.6, (o, u, v) => { o.c = mulc(c, v < 0.5 ? 0.6 : 1); }); for (const yy of [y + 0.6, y + 6.4]) m.box(x, yy - 0.4, 0, x + 2.2, yy + 0.4, 2, mFlat(P.anthr)); }
}
function hedge(m, x0, y0, x1, y1, h, s) { m.box(x0, y0, 0, x1, y1, h, (o, u, v, X, Y, Z) => { if (MK > 2 || RUHE.an) return laubF(o, X, Y, Z, s || 3, P.hecke, P.hecke2, P.laub, 0.5, 0.88); const n = KORN(X * 2 + Y * 2, Z * 2, s || 3); o.c = mulc(n > 0.55 ? P.hecke2 : P.hecke, 0.75 + n * 0.5); o.dn = [(n - 0.5) * 0.8, (n - 0.5) * 0.6, 0]; }, (o, u, v, X, Y) => { if (MK > 2) return laubF(o, X, Y, h, (s || 3) + 1, P.laub, P.hecke2, P.laub2, 0.5, 0.85); const n = KORN(X * 2, Y * 2, (s || 3) + 1); o.c = mulc(n > 0.5 ? P.hecke2 : P.laub, 0.8 + n * 0.45); o.dn = [(n - 0.5) * 0.7, (n - 0.5) * 0.7, 0]; }); }
function tree(m, ...a) { if (!RUHE.an) return tree0(m, ...a); const st = m.st; m.st = null; try { tree0(m, ...a); } finally { m.st = st; } }   /* 57-RUHE: ein Baum neben dem Haus wird nicht mit aufgestockt (sonst hingen grüne Streifen aus der Krone) */
function tree0(m, x, y, s, c1, c2, c3, seed, kahl /* 48-FEHLER: Winter */) {
  s = s || 1; m.tube([x, y, 0], [x, y, 9 * s], 1.1 * s, (o, t, k, X, Y, Z) => { const nt = NT(); if (nt) { bild(o, X, Y, Z); return nt.borke(o, SX, SY, MK, C.bark, 131, 1.25); } o.c = mulc(C.bark, 0.85 + hash(Math.floor(t * 3), Math.floor(k * 9), 131) * 0.4); });
  if (NT() && !m.rec) for (const [a, l] of [[2.4, 2.2], [0.3, 1.9], [4.4, 1.7]]) m.tube([x, y, 1.1 * s], [x + Math.cos(a) * l * s, y + Math.sin(a) * l * s, 0.1], 0.5 * s, (o, t, k, X, Y, Z) => { bild(o, X, Y, Z); NT().borke(o, SX, SY, MK, C.bark, 133, 1.2); });   /* 73-NATUR: Wurzelanläufe */
  for (const [dx, dy, dz, r] of [[0, 0, 15, 6.2], [-3.4, 1.5, 11.5, 4.4], [3.2, -1, 12, 4.6], [0.5, 3.2, 11, 4], [-1, -3, 13, 4.2]]) m.ell(x + dx * s, y + dy * s, dz * s, r * s, r * s, r * s * 0.9, (o, t, p, X, Y, Z) => { if (kahl) { const h = hash(Math.floor(X * 2), Math.floor(Y * 2 + Z * 2), (seed || 151) + 7); if (h < 0.6) { o.skip = true; return; } o.c = p < 0.95 && h > 0.74 ? lin('#e6edf4') : mulc(C.bark, 0.85 + h * 0.3); return; } if (MK > 2 || RUHE.an) return laubF(o, X, Y, Z, seed || 151, c1, c2, c3, 0.5, 0.86); const n = KORN(X * 2, Y * 2 + Z * 2, seed || 151); o.c = mulc(n > 0.86 ? c3 : n > 0.5 ? c2 : c1, 0.72 + n * 0.5); o.sp = 0.06; o.dn = [(n - 0.5) * 0.9, (KORN(Z * 2, X * 2, 152) - 0.5) * 0.9, 0]; });
}
function fence(m, pts, h, col, rails) { if (RUHE.an && zFence(m, pts, h, col, rails)) return;
  const w = o => { o.c = col; o.sp = 0.05; };
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 4)); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; m.box(x - 0.4, y - 0.4, 0, x + 0.4, y + 0.4, h, w); } for (let r = 0; r < (rails || 2); r++) { const z = h * (0.45 + r * 0.4); m.tube([a[0], a[1], z], [b[0], b[1], z], 0.3, w); } }
}
function crate(m, x, y, z, w, d, h, col, fill) { m.box(x, y, z, x + w, y + d, z + h, (o, u, v) => { o.c = mulc(col || P.holzH, (v % 1.5) < 0.5 ? 0.7 : 1); }, (o, u, v) => { const e = u < 0.6 || v < 0.6 || u > w - 0.6 || v > d - 0.6; o.c = e ? mulc(col || P.holzH, 0.8) : (fill ? mulc(pick(Math.floor(u * 1.3) + Math.floor(v * 1.3) * 3, fill), 0.85 + KORN(u * 2, v * 2, 5) * 0.3) : P.braunD); if (!e && fill) o.sp = 0.3; }); }
// Neonröhre (leuchtender Stab)
function neon(m, pts, col, r) { m.poly(pts, r || 0.45, o => { o.c = mixc(col, [1, 1, 1], 0.5); o.e = E(col, 3.2); o.bias = 0.6; }); }
function gnd(m, x0, y0, x1, y1, fn) { m.top(x0, y0, x1, y1, 0.3, (o, u, v, X, Y) => { fn(o, u, v, X, Y); o.noH = true; }); }
const gBeton = s => (o, u, v, X, Y) => { o.c = mulc(P.beton, 0.86 + KORN(X * 2, Y * 2, s) * 0.16); if (MK > 2) { const a = X % 8, b = Y % 8, e = Math.min(a, b), g = h4(X, Y, s + 4); o.c = mulc(P.beton, (0.93 + KORN(X * 2, Y * 2, s) * 0.05 + g * 0.05) * (e < 0.24 ? 0.6 : e < 0.49 ? 0.95 : e < 0.74 ? 1.07 : 1) * (g < 0.025 ? 0.84 : 1)); o.sp = 0.06; return; } if ((X % 8) < 0.5 || (Y % 8) < 0.5) o.c = mulc(o.c, 0.78); o.sp = 0.06; };
const gKies = s => (o, u, v, X, Y) => { if (MK > 2) return feinKies(o, X, Y, P.kies, P.kies2, s); o.c = mulc(KORN(X * 2, Y * 2, s) > 0.5 ? P.kies : P.kies2, 0.85 + KORN(X * 2, Y * 2, s + 1) * 0.25); };
const gRasen = s => (o, u, v, X, Y) => { o.c = mulc((Math.floor((X + Y) / 4) % 2) ? P.rasen : P.rasen2, 0.85 + KORN(X * 2, Y * 2, s) * 0.28); if (MK > 2) feinLawn(o, X, Y); };
const gErde = s => (o, u, v, X, Y) => { o.c = mulc(mixc(P.erde, P.erde2, fbm(X * 0.2, Y * 0.2, s, 2)), 0.85 + KORN(X * 2, Y * 2, s + 1) * 0.3); };
// Huhn
function hen(m, x, y, col, rooster, z0) { const k = (rooster ? 1.25 : 1) * (KL47 ? 0.7 : 1) /* 47-MASS */; z0 = z0 || 0; m.ell(x, y, z0 + 1.6 * k, 1.5 * k, 1.3 * k, 1.4 * k, o => { o.c = col; o.sp = 0.1; }); m.ell(x + 1.1 * k, y + 0.9 * k, z0 + 2.9 * k, 0.9 * k, 0.9 * k, 0.9 * k, o => { o.c = col; }); m.ell(x + 1.2 * k, y + 1 * k, z0 + 3.9 * k, 0.5, 0.5, 0.55, o => { o.c = P.rot; }); m.ell(x + 1.9 * k, y + 1.6 * k, z0 + 2.7 * k, 0.45, 0.45, 0.3, o => { o.c = P.gelb; }); m.ell(x - 1.3 * k, y - 0.9 * k, z0 + 2.4 * k, 0.9 * k, 0.8 * k, 1.1 * k, o => { o.c = rooster ? P.gruen : mulc(col, 0.85); }); }
// Traktor (zeigt nach +X), Länge ~15
function tractor(m, x, y, col, col2) { const PK = window.WART && WART.PARK; if (PK) return PK.traktor(m, x, y, col, col2);   /* 74-MASS */
  const body = o => { o.c = col; o.sp = 0.45; o.sh = 30; };
  wheel(m, 'y', x + 3.5, y - 4.2, 4.2, 4.2, 2, col2);                      // hinten, abgewandte Seite
  wheel(m, 'y', x + 11.5, y - 3.6, 2.2, 2.2, 1.4, col2);
  m.box(x + 5, y - 3, 3.6, x + 14, y, 7.6, body, o => { o.c = mulc(col, 1.08); o.sp = 0.5; o.sh = 30; });   // Motorhaube
  m.wallX(x + 14.05, y - 3, y, 4.2, 7, (o, u, v) => { o.c = (Math.floor(u * 1.4) % 2) ? P.schwarz : P.blechD; o.bias = 0.2; });   // Kühlergrill
  m.box(x + 0.5, y - 3.4, 3, x + 5.5, y + 0.4, 6, body);                   // Heck
  for (const [px, py] of [[x + 0.8, y - 3.2], [x + 5.2, y - 3.2], [x + 0.8, y + 0.2], [x + 5.2, y + 0.2]]) m.tube([px, py, 6], [px, py, 12.4], 0.35, o => { o.c = P.schwarz; });
  m.box(x + 0.2, y - 3.8, 12.2, x + 5.8, y + 0.8, 13, o => { o.c = mulc(col, 0.8); }, o => { o.c = P.weiss; o.sp = 0.3; });  // Kabinendach
  m.box(x + 2, y - 2.4, 6, x + 3.6, y - 0.4, 8.4, o => { o.c = P.schwarz; });   // Sitz
  m.tube([x + 12, y - 0.6, 7.6], [x + 12, y - 0.6, 12], 0.4, o => { o.c = P.schwarz; o.sp = 0.4; });   // Auspuff
  m.ell(x + 14, y - 0.5, 6.6, 0.5, 0.6, 0.6, o => { o.c = P.gelb; o.e = E(P.nGelb, 0.6); });
  wheel(m, 'y', x + 3.5, y + 1.6, 4.2, 4.2, 2, col2);                      // hinten, vorne sichtbar
  wheel(m, 'y', x + 11.5, y + 1, 2.2, 2.2, 1.4, col2);
  m.box(x + 1.4, y + 0.2, 7.2, x + 5.6, y + 2, 8, o => { o.c = mulc(col, 0.9); });   // Kotflügel
}
// ---------- Gebäude Nebeltal '85 ----------
const DIM = {};
const FN = {}; const MIR = 0, RO = 64;
// Rückwände für gedrehte Ansichten: Die Modelle zeichnen nur ihre Vorderseiten. Aus dem Höhenfeld des Mess-Durchgangs entstehen die hinteren Wände,
// ihre Farbe kommt von der gegenüberliegenden Vorderwand (gleiche Höhe) – so sind Häuser von allen vier Seiten geschlossen.
// Rückseite liebevoll: Hintertür mit Lämpchen, Fenster (bei hohen Häusern auch oben), Lüftungsgitter, Mülltonne. ax 0: Rückwand zeigt nach −Y, ax 1: nach −X.
function backDeco(m, rc, ax, FA, FB, sd) { const n = rc.n, hf = rc.hf, H = (a, b) => ax ? hf[a * n + b] : hf[b * n + a];   // H(längs, quer)
  let best = null; for (let q = 2; q < n - 1; q++) { let s = -1; for (let a = 0; a <= n; a++) { const on = a < n && H(a, q) >= 9 && H(a, q - 1) < 2; if (on && s < 0) s = a; else if (!on && s >= 0) { if (!best || a - s > best.l + 3) best = { q, s, l: a - s }; s = -1; } } }
  if (!best || best.l < 20) return; const a0 = (best.s - RO) / 2, L = best.l / 2, pl = (best.q - RO) / 2; let hh = 1e9; for (let a = best.s + 2; a < best.s + best.l - 2; a++) hh = Math.min(hh, H(a, best.q)); if (hh < 9) return;
  if (pl < 0.5 || a0 < -1 || a0 + L > (ax ? FB : FA) + 1) return;
  const o = m.o, bq = (u0, u1, z0, z1, fn) => { for (let u = u0; u <= u1 + 1e-6; u += m.h5) for (let Z = z0; Z <= z1 + 1e-6; Z += m.h5) { m.reset(); o.bias = 0.3; o.fine = HDF; fn(o, u - u0, Z - z0); if (ax) m.put(pl, u, Z, -1, 0, 0); else m.put(u, pl, Z, 0, -1, 0); } }, HDF = m.K > 1;
  const win = (u, z) => { bq(u, u + 4, z, z + 4, (o, a, b) => { const fr = HDF ? (a < 0.4 || b < 0.4 || a > 3.6 || b > 3.6 || Math.abs(a - 2) < 0.2) : (a < 0.9 || b < 0.9 || a > 3.1 || b > 3.1 || Math.abs(a - 2) < 0.4); if (fr) { o.c = C.beam; return; } o.c = C.glass; o.sp = 0.9; o.sh = 60; o.e = mulc(C.warm, 1.1 + hash(Math.floor(u + a), Math.floor(z + b), 3) * 0.5); }); bq(u - 0.5, u + 4.5, z - 1, z - 0.6, o => { o.c = mulc(C.wood, 0.8); o.bias = 0.4; }); };
  const du = a0 + Math.max(2, Math.min(L - 7, L * (sd < 0.5 ? 0.24 : 0.68) - 2.2)), wu = sd < 0.5 ? [0.6, 0.84] : [0.14, 0.4], dA = du + 2.25;
  bq(du, du + 4.5, 0.5, 8.5, (o, a, b) => { const fr = a < 0.6 || a > 3.9 || b > 7.4; o.c = fr ? P.cremeD : (Math.abs(b - 3.8) < 0.3 || Math.abs(a - 2.25) < 0.3) ? P.braunD : P.braun; if (!fr && a > 3 && Math.abs(b - 4) < 0.6) { o.c = P.gold; o.sp = 0.8; } });
  bq(dA - 0.5, dA + 0.5, 9.6, 10.4, o => { o.c = P.warm; o.e = mulc(P.warm, 2.2); o.bias = 0.5; }); if (ax) m.light(pl - 2.5, dA, 8, 26, P.warm, 0.55, 'lamp'); else m.light(dA, pl - 2.5, 8, 26, P.warm, 0.55, 'lamp');
  for (const f of wu) { const u = a0 + L * f - 2; if (u < a0 + 1.5 || u + 4 > a0 + L - 1.5 || (u < du + 6 && u + 4 > du - 1.5)) continue; win(u, 4); }
  if (m.rueck) return;   /* 31-BUG: Modell zeichnet seine Rückseiten-Geschosse selbst (m.rueck) */
  if (hh >= 20) for (const f of [0.2, 0.5, 0.8]) { const u = a0 + L * f - 2; if (u >= a0 + 1.5 && u + 4 <= a0 + L - 1.5) win(u, Math.min(hh - 7, 14.5)); }
  if (hh >= 12 && L >= 16) { const u = a0 + L * (sd < 0.5 ? 0.9 : 0.06), z = hh >= 20 ? 9.5 : hh - 4.2; if (u + 3 < a0 + L - 0.5 && !(u < du + 5.5 && u + 3 > du - 1)) bq(u, u + 3, z, z + 2, (o, a, b) => { o.c = (Math.round(b * 2) % 2) ? P.blechD : P.blech; o.sp = 0.4; if (a < 0.4 || a > 2.6) o.c = P.blechD; }); }
  if (pl >= 3.2) { const u = du + (sd < 0.5 ? -3 : 7.6); if (u > 1.5 && u < (ax ? FB : FA) - 1.5) { if (ax) bin(m, pl - 2, u, sd < 0.3 ? P.zGruen : null); else bin(m, u, pl - 2, sd < 0.3 ? P.zGruen : null); } }
}
for (const k of ['ell', 'cyl', 'cone', 'rod', 'tube']) { const f = MP[k]; if (f) MP[k] = function (...a) { if (!this.fr && !(RUHE.an && this.rec)) return f.apply(this, a); this.rd = (this.rd || 0) + 1; try { return f.apply(this, a); } finally { this.rd--; } }; }   // FEIN: siehe put (Mess-Durchgang)
function backFill(m, rc) { const n = rc.n, hf = rc.hw || rc.hf, o = m.o;
  const pick = (mp, key, pos) => { const a = mp.get(key); if (!a) return null; let b = null; for (const e of a) if (e.p >= pos - 0.26 && e.c && (!b || e.p < b.p)) b = e; return b; };
  for (let j = 1; j < n; j++) for (let i = 1; i < n; i++) { const h = hf[j * n + i]; if (h <= 0.6) continue; const X = (i - RO) / 2, Y = (j - RO) / 2;
    for (let side = 0; side < 2; side++) { const hn = side ? hf[j * n + i - 1] : hf[(j - 1) * n + i]; if (hn >= h - 0.4) continue;
      for (let Z = Math.max(0, Math.ceil(hn * 2) / 2); Z <= h + 1e-6; Z += 0.5) { let e = pick(side ? rc.wx : rc.wy, (side ? j : i) * 4096 + Math.round(Z * 2), side ? X : Y);
        if (!e && m.K > 2) { const nb = side ? n : 1, k0 = j * n + i; for (const d of [1, -1]) if (hf[k0 - d * nb] < Z - 0.3 && hf[k0 + d * nb] >= Z - 0.1 && (e = pick(side ? rc.wx : rc.wy, ((side ? j : i) + d) * 4096 + Math.round(Z * 2), side ? X : Y))) break; }   /* FEIN: Randzelle krummer Hausecken ohne gemerkte Farbe: Nachbar nehmen, sonst Spalt in der Ecke */
        if (!e) continue;
        if (m.K > 2) { const mp = side ? rc.fx : rc.fy, A = side ? Y : X, schraeg = h > 5 && (side ? hf[j * n + i + 1] : hf[(j + 1) * n + i]) > h + 0.1, kante = (side ? hf[(j - 1) * n + i] : hf[j * n + i - 1]) < Z - 0.3; m.hsOn(); m.ex = (m.ex || 0) + 1;   // FEIN: vier Punkte statt einem
          for (let q = 0; q < 4; q++) { if (kante && (q & 1)) continue; const a = A - (q & 1) * 0.25, z = Z - (q >> 1) * 0.25; let c = e.c; const l = mp && mp.get(Math.floor(a * 4 + 4096.01) * 4096 + Math.floor(z * 4 + 0.01)); if (l) for (const g of l) if (g.c && Math.abs(g.p - e.p) < 0.3) { c = g.c; break; } m.reset(); o.c = c; o.sp = e.sp; o.sh = e.sh; o.bias = schraeg ? -0.3 : 0.3; if (side) m.put(X, a, z, -1, 0, 0); else m.put(a, Y, z, 0, -1, 0);
            if (q < 2 && Z + 0.5 > h && h - Z > 0.2 && !schraeg && Math.abs((side ? hf[(j - 1) * n + i] : hf[j * n + i - 1]) - h) < 0.05) { m.reset(); o.c = c; o.sp = e.sp; o.sh = e.sh; o.bias = 0.2; const zo = Z + 0.25; if (side) m.put(X, a, zo, -1, 0, 0); else m.put(a, Y, zo, 0, -1, 0); } }   /* Rest bis zur Oberkante (Attika 1,4 hoch): sonst ein Punkt Luft unter der Deckfläche */
          m.ex--; m.hsOff(); continue; }
        m.reset(); o.c = e.c; o.sp = e.sp; o.sh = e.sh; o.fine = m.K > 1; if (side) m.put(X, Y, Z, -1, 0, 0); else m.put(X, Y, Z, 0, -1, 0); } } } }
const TOPS = {};
const def = (id, fw, fh, top, fn) => { FN[id] = fn; DIM[id] = [fw, fh]; TOPS[id] = top; BUILD[id] = (v, rot) => { rot = (rot | 0) & 3; const od = rot & 1, m = new Model(od ? fh : fw, od ? fw : fh, top + (rot ? 12 : 0)); m.rot = rot; m.FA = fw * 16; m.FB = fh * 16;
  let rec = null; if (rot) { const r0 = new Model(1, 1, 8); if (r0.K > 2) { r0.K = 2; r0.h5 = 0.5; r0.fr = rot === 1 ? 1 : rot === 3 ? 2 : 3; }   /* FEIN: gemessen wird wie bei HD, dazu merkt recFein die Wandfarben in voller Feinheit */ rec = r0.rec = { n: Math.max(fw, fh) * 32 + 2 * RO, wy: new Map(), wx: new Map() }; r0.rec.hf = new Float32Array(r0.rec.n * r0.rec.n); if (r0.fr || RUHE.an) r0.rec.hw = new Float32Array(r0.rec.n * r0.rec.n); FN[id](r0, v | 0); m.door = null; }
  m.recS = rec; m.sid = id;   /* SCHILD: Höhenfeld für Rückwand-Schilder */ FN[id](m, v | 0); if (rot) { backFill(m, rec); if (m.door && Math.max(fw, fh) >= 2) backDeco(m, rec, m.door[0] >= fw ? 1 : 0, fw * 16, fh * 16, hash(fw * 7 + id.length, fh * 3 + id.charCodeAt(0), 5)); if (m.rueck) m.rueck(m); }   /* 31-BUG: m.rueck */
  const S = m.finish(); S.door = m.door || [fw / 2, fh + 0.2]; S.sign = m.sign || null; S.id = id; S.variant = v | 0; S.rot = rot;
  if (rot) { const T = (x, y, k) => rot === 1 ? [fh * k - y, x] : rot === 2 ? [fw * k - x, fh * k - y] : [y, fw * k - x]; for (const l of S.lights) { const q = T(l.X, l.Y, 16); l.X = q[0]; l.Y = q[1]; } for (const a of [S.smoke, S.steam, S.fogE]) for (let k = 0; k < a.length; k++) { const q = T(a[k][0], a[k][1], 16); a[k] = [q[0], q[1], a[k][2]]; } S.door = T(S.door[0], S.door[1], 1); if (S.sign) { const q = T(S.sign.X, S.sign.Y, 16); S.sign = Object.assign({}, S.sign, { X: q[0], Y: q[1], back: rot === 1 || rot === 2 }); } }
  return S; }; };
const mGlasb = (o, u, v) => { const e = (u % 2) < 0.5 || (v % 2) < 0.5; o.c = e ? lin('#7f9c9c') : lin('#b4d8d4'); o.sp = 0.7; o.sh = 40; if (!e) o.e = E(P.warm, 0.45); o.bias = 0.2; };
const ring = (m, x0, y0, x1, y1, z0, z1, mat) => { m.box(x0, y0, z0, x1, y0 + 1, z1, mat); m.box(x0, y0, z0, x0 + 1, y1, z1, mat); m.box(x1 - 1, y0, z0, x1, y1, z1, mat); m.box(x0, y1 - 1, z0, x1, y1, z1, mat); };
const items = (cols, k) => (o, u, v) => { if ((v % 2.4) < 0.6) { o.c = P.braunD; o.e = null; return; } const c = pick(Math.floor(u / (k || 1)) * 7 + Math.floor(v / 2.4) * 3 + Math.floor(hash(Math.floor(u / (k || 1)), Math.floor(v / 2.4), 77) * 5), cols); o.c = c; o.e = E(c, 0.55); o.sp = 0.2; };

// --- Wohnwagen ---
def('caravan', 1, 1, 60, (m, v) => {
  const st = pick(v, [P.tuerkis, P.koralle, P.senf, P.rosaD]), dc = pick(v, [P.tuerkisD, P.koralleD, P.senfD, P.rosaD]);
  const body = (o, u, vv, X, Y, Z) => { o.c = P.weiss; if (Z > 6.4 && Z < 8.4) o.c = st; if (Z < 4) o.c = mulc(P.blech, 0.85); o.sp = 0.35; o.sh = 24; };
  m.box(1.5, 5, 3, 14.5, 11.5, 12, body, o => { o.c = P.weiss; });
  m.ell(8, 8.25, 12, 6.5, 3.25, 2.2, o => { o.c = P.weiss; o.sp = 0.4; o.sh = 24; }, null, 12);
  m.box(6.6, 7, 13.6, 9.4, 9.4, 14.6, mFlat(P.blech), o => { o.c = P.glasT; o.sp = 0.9; });
  win(m, 'y', 11.5, 2.6, 7.6, 5, 3.4, { fr: P.blechD, bars: 1, sill: 0 });
  door(m, 'y', 11.5, 9.6, 3.4, 8, { z: 3, col: dc, fr: P.weiss, glass: 1, step: 0 });
  m.box(9.4, 11.5, 0, 13.2, 13.4, 2.6, mFlat(P.blechD), mFlat(P.blech));
  win(m, 'x', 14.5, 6.4, 7.6, 3.6, 3.4, { fr: P.blechD, bars: 0, sill: 0, lit: 0.8 });
  wheel(m, 'y', 5.4, 11.8, 2.2, 2.2, 1.6, P.blech);
  m.tube([14.5, 8.25, 3.4], [15.9, 8.25, 2.6], 0.45, o => { o.c = P.blechD; });
  m.cyl(15, 11, 0.9, 0, 3.4, o => { o.c = pick(v, [P.rot, P.blau, P.gruen, P.rot]); o.sp = 0.5; }, o => { o.c = P.blech; });
  m.box(2.4, 13.2, 0, 4.8, 15, 2.2, (o, u) => { o.c = Math.floor(u) % 2 ? st : P.weiss; }, (o, u) => { o.c = Math.floor(u) % 2 ? st : P.weiss; }); m.wallY(13.2, 2.4, 4.8, 2.2, 4.8, (o, u) => { o.c = Math.floor(u) % 2 ? st : P.weiss; });
  m.cyl(7, 14, 0.9, 0, 1.6, o => { o.c = lin('#a8623a'); }); m.ell(7, 14, 2.4, 1.1, 1.1, 1, (o, t, p) => { o.c = p < 1.3 ? P.rot : P.laub; });
  antenna(m, 3.5, 7.5, 13.6, 6);
  m.light(8, 14, 8, 34, P.warm, 0.8, 'lamp');
});
// --- Holzhütte ---
def('cabin', 1, 1, 60, (m, v) => {
  const x0 = 2, x1 = 14, y0 = 3, y1 = 12.5, wh = 13, col = pick(v, [P.zGruen, P.scheune, P.blau, P.senfD]);
  m.wallX(x1, y0, y1, 0, wh, mLogs(311, y1 - y0)); m.wallY(y1, x0, x1, 0, wh, mLogs(312, x1 - x0));
  m.roofX(x0, y0, x1, y1, wh, 7, 2, rTiles(pick(v, [[C.shin, C.shin2, C.shin3], TILES[3], TILES[0], TILES[2]]), 313), (o, u, vv) => planks(o, u, vv, 314, false));
  chimney(m, 4, 5, 7, 8, wh + 2, wh + 12);
  door(m, 'y', y1, 8.2, 4.4, 10, { col, fr: P.braunD });
  win(m, 'y', y1, 3, 5, 3.6, 4.6, { fr: P.creme, box: 1 });
  win(m, 'x', x1, 5.2, 5, 4.2, 4.6, { fr: P.creme, sh: col, box: 1, light: 0.8 });
  for (let r = 0; r < 3; r++) for (let k = 0; k < 3 - (r % 2); k++) { const xx = 2.6 + k * 2 + (r % 2), zz = 1 + r * 1.8; m.tube([xx, 13.4, zz], [xx, 15.6, zz], 0.95, o => { o.c = mulc(C.wood, 0.8 + hash(r, k, 54) * 0.3); }); disc(m, 'y', 15.65, xx, zz, 0.95, (o, d) => { o.c = mixc(C.straw, C.wood2, d < 0.4 ? 0.2 : 0.6); }); }
  m.ell(13.3, 14.4, 5.6, 0.7, 0.7, 0.9, o => { o.c = P.gelb; o.e = E(P.warm, 2.4); }); m.light(13, 14.5, 6, 32, P.warm, 0.8, 'lamp');
});
// --- Bungalow (80er, Flachdach) ---
def('bungalow', 2, 2, 70, (m, v) => {
  const wc = pick(v, [P.creme, P.rosa, P.mint, P.himmel]), fc = pick(v, [P.braun, P.braunD, P.anthr, P.zBraun]), dc = pick(v, [P.orange, P.tuerkisD, P.koralleD, P.senf]);
  const wall = (o, u, vv, X, Y, Z) => { if (Z < 4.5) return mKlinker(P.klinker, P.klinker2, 321)(o, u, vv); mPutz(wc, 322)(o, u, vv, X, Y, 9); };
  m.wallX(29, 4, 19, 0, 14, wall); m.wallY(19, 15, 29, 0, 14, wall); m.wallX(15, 19, 28, 0, 14, wall); m.wallY(28, 3, 15, 0, 14, wall);
  const fas = (o, u, vv) => { o.c = mulc(fc, vv < 0.5 ? 0.7 : 1); }, rt = (w, d) => (o, u, vv, X, Y) => { const e = u < 1 || vv < 1 || u > w - 1 || vv > d - 1; o.c = e ? P.blech : mulc(P.kies2, 0.8 + KORN(X * 2, Y * 2, 323) * 0.3); if (e) o.sp = 0.4; };
  m.box(1.5, 2.5, 14, 30.5, 20.5, 16.6, fas, rt(29, 18)); m.box(1.5, 20, 14, 16.5, 29.5, 16.6, fas, rt(15, 9.5));
  m.box(6, 7, 16.6, 10, 10, 22, mPutz(P.weiss, 324, P.weiss), (o, u, vv) => { o.c = (u > 1 && vv > 1 && u < 3 && vv < 2) ? C.dark : P.betonD; }); m.smoke.push([8, 8.5, 23]);
  antenna(m, 23, 8, 16.6, 9); m.ell(24, 14.5, 16.6, 2.6, 2.6, 1.5, o => { o.c = P.glasT; o.sp = 1; o.sh = 60; }, null, 16.6);
  win(m, 'y', 19, 17.5, 4, 9.5, 7, { bars: 1, fr: fc, light: 0.9, inner: (o, u, vv) => { if (u < 2 || u > 7.5) { o.c = P.creme; o.e = E(P.warm, 0.5); } } });
  win(m, 'x', 29, 6, 5.5, 5, 5.5, { fr: fc }); win(m, 'x', 29, 13, 5.5, 4, 5.5, { fr: fc, lit: 0.3 });
  win(m, 'y', 28, 5.5, 5.5, 6, 5.5, { fr: fc, box: 1 });
  door(m, 'x', 15, 20.5, 4.6, 11, { col: dc, fr: P.weiss, glass: 1 });
  Q(m, 'x', 15.25, 25.8, 27.4, 2, 11, mGlasb);
  gnd(m, 15.5, 19.5, 30.5, 30.5, (o, u, vv, X, Y) => { o.c = mulc((Math.floor(X / 3) + Math.floor(Y / 3)) % 2 ? P.beton : P.cremeD, 0.9 + hash(Math.floor(X), Math.floor(Y), 325) * 0.12); });
  if (m.st) m.st.busy++;   /* Sonnenschirm steht am Boden: Aufstockung darf ihn nicht strecken */
  m.tube([24, 25.5, 0], [24, 25.5, 12], 0.35, o => { o.c = P.weiss; }); m.cone(24, 25.5, 5.6, 0.3, 9.6, 2.8, (o, t) => { o.c = Math.floor(t / 6.283 * 8) % 2 ? dc : P.weiss; o.sp = 0.1; }); if (m.st) m.st.busy--;
  m.cyl(24, 25.5, 2, 3.4, 4, o => { o.c = P.weiss; }, o => { o.c = P.weiss; o.sp = 0.3; });
  for (const [x, y] of [[20.4, 25.5], [27.4, 26.5]]) m.box(x - 0.9, y - 0.9, 0, x + 0.9, y + 0.9, 2.6, mFlat(dc), mFlat(mulc(dc, 1.1)));
  hedge(m, 17, 29.6, 30.6, 31.2, 3.4, 326);
  m.tube([3, 30, 0], [3, 30, 4.5], 0.35, o => { o.c = P.blechD; }); m.box(2, 29.2, 4.5, 4, 30.8, 6.3, mFlat(P.gelb), mFlat(mulc(P.gelb, 1.1)));
  m.ell(8, 30.4, 1.3, 1, 1, 1.3, o => { o.c = P.blau; }); m.ell(8, 30.4, 2.8, 0.8, 0.8, 0.8, o => { o.c = C.cream; }); m.cone(8, 30.4, 0.9, 0.1, 3.2, 2.2, o => { o.c = P.rot; });
  m.light(17.5, 23, 9, 36, P.warm, 0.7, 'lamp');
});
// --- Reihenhaus (3 Einheiten) ---
def('rowhouse', 2, 1, 80, (m, v) => {
  const x0 = 1.5, x1 = 30.5, y0 = 2, y1 = 11, wh = 21, uw = (x1 - x0) / 3;
  const cols = pick(v, [[P.creme, P.rosa, P.mint], [P.senf, P.himmel, P.creme], [P.koralle, P.creme, P.flieder], [P.mint, P.weiss, P.senf]]), dcs = pick(v, [[P.zGruen, P.braun, P.blau], [P.braunD, P.rot, P.zGruen], [P.blau, P.koralleD, P.braun], [P.rot, P.tuerkisD, P.braunD]]);
  m.wallY(y1, x0, x1, 0, wh, (o, u, vv, X, Y, Z) => { const i = Math.min(2, Math.floor(u / uw)); mPutz(cols[i], 331 + i)(o, u, vv, X, Y, Z); if (i > 0 && (u - i * uw) < 0.5) o.c = mulc(o.c, 0.7); if (Math.abs(vv - 11.5) < 0.5) o.c = mulc(o.c, 0.82); });
  m.wallX(x1, y0, y1, 0, wh, mPutz(cols[2], 334));
  m.roofX(x0, y0, x1, y1, wh, 6.5, 1.5, rTiles(pick(v, TILES), 335), mPutz(cols[2], 336, cols[2]));
  for (let i = 0; i < 3; i++) {
    const ux = x0 + i * uw;
    door(m, 'y', y1, ux + 1.2, 3.8, 9.6, { col: dcs[i], glass: i === 1 ? 1 : 0, stepC: P.beton });
    m.box(ux + 0.6, y1, 10.2, ux + 5.6, y1 + 2, 10.9, mFlat(dcs[i]), mFlat(mulc(dcs[i], 1.15)));
    win(m, 'y', y1, ux + 5.9, 4, 3, 5, { box: i !== 1 });
    win(m, 'y', y1, ux + 1.4, 13.5, 2.8, 5, { lit: i === 0 ? 0.25 : 1 }); win(m, 'y', y1, ux + 5.6, 13.5, 2.8, 5, { lit: i === 2 ? 0.25 : 1 });
    if (i < 2) hedge(m, ux + uw - 0.6, y1 + 0.6, ux + uw + 0.6, 15.6, 2.6, 337 + i);
    gnd(m, ux + 5.5, y1 + 0.5, ux + uw - 0.8, 15.5, gRasen(338));
    m.ell(ux + 7.2, 14, 0.8, 1, 1, 0.9, (o, t, p) => { o.c = p < 1.2 ? pick(i + v, [P.rot, P.gelb, P.rosa, P.weiss]) : P.laub; });
  }
  chimney80(m, x0 + 3.5, 4.5, x0 + 6, 6.5, wh + 3, wh + 10.5); chimney80(m, x0 + 2 * uw + 3.5, 4.5, x0 + 2 * uw + 6, 6.5, wh + 3, wh + 10.5);
  antenna(m, x0 + uw + 3, 6.5, wh + 6.5, 7); dish(m, x0 + uw + 7, 8.5, wh + 2.5);
  win(m, 'x', x1, 5, 13.5, 3, 5, {}); win(m, 'x', x1, 5, 4, 3, 5, { lit: 0.3 });
  m.tube([x1 + 0.3, y1 + 0.3, 0], [x1 + 0.3, y1 + 0.3, wh], 0.35, o => { o.c = P.blech; o.sp = 0.5; });
  m.light(16, 14, 9, 36, P.warm, 0.6, 'lamp');
});
// --- Kleiner Hof ---
def('farm', 3, 3, 100, (m, v) => {
  const ts = pick(v, [TILES[0], TILES[1], TILES[0], TILES[2]]), sc = pick(v, [P.zGruen, P.zGruen, P.blau, P.scheune]), tc = pick(v, [P.gruen, P.rot, P.blau, P.orange]);
  gnd(m, 1, 1, 47, 47, (o, u, vv, X, Y) => { gErde(341)(o, u, vv, X, Y); if (KORN(X * 2, Y * 2, 342) > 0.93) o.c = mulc(P.stroh, 0.9); if (fbm(X * 0.08, Y * 0.08, 343, 2) > 0.62) o.c = mixc(o.c, P.rasen, 0.7); });
  // Wohnhaus
  const hw = (o, u, vv, X, Y, Z) => { if (Z < 10) return mPutz(P.weiss, 344)(o, u, vv, X, Y, Z); mVSiding(P.braun, 345)(o, u, vv); };
  m.wallX(22, 4, 18, 0, 19, hw); m.wallY(18, 4, 22, 0, 19, hw);
  m.roofY(4, 4, 22, 18, 19, 8, 2.5, rTiles(ts, 346), mVSiding(P.braun, 347));
  chimney80(m, 7, 8, 9.5, 10.5, 22, 31);
  door(m, 'y', 18, 11, 4.6, 9, { col: sc, fr: P.weiss });
  win(m, 'y', 18, 5.6, 3.6, 3.4, 4.6, { sh: sc }); win(m, 'y', 18, 17, 3.6, 3.4, 4.6, { lit: 0.3 });
  win(m, 'y', 18, 6.5, 12.2, 3, 4.4, {}); win(m, 'y', 18, 16, 12.2, 3, 4.4, {});
  m.box(5, 18, 9.6, 21, 20.6, 10.3, mFlat(P.braunD), mFlat(P.braun));
  m.wallY(20.6, 5, 21, 10.3, 13, (o, u, vv) => { if (vv < 2.2 && (u % 1.5) > 0.9) { o.skip = true; return; } o.c = mulc(P.braun, vv > 2.2 ? 0.8 : 1); });
  for (let x = 6; x < 21; x += 1.8) m.ell(x, 20.9, 13.3, 0.9, 0.8, 0.8, (o, t, p) => { o.c = p < 1.3 ? pick(Math.floor(x), [P.rot, P.rosa, P.rot, P.weiss]) : P.laub; });
  for (const x of [5.5, 20.5]) m.tube([x, 20.3, 0], [x, 20.3, 9.6], 0.4, o => { o.c = P.braunD; });
  win(m, 'x', 22, 7.5, 3.6, 3.4, 4.6, { sh: sc }); win(m, 'x', 22, 8, 12.2, 3.4, 4.4, { box: 1 });
  // Scheune
  const bw = (o, u, vv, X, Y, Z, f) => { mVSiding(P.scheune, 348)(o, u, vv); const L = f === 'y' ? 17 : 22; if (u < 1 || u > L - 1) o.c = P.weiss; };
  m.wallX(44, 5, 27, 0, 16, bw); m.wallY(27, 27, 44, 0, 16, bw);
  m.roofY(27, 5, 44, 27, 16, 9.5, 2, rBlech(pick(v, [P.zGrau2, P.blechD, P.zGrau, P.zBraun]), 349), (o, u, vv) => { mVSiding(P.scheune, 350)(o, u, vv); if (vv < 0.6) o.c = P.weiss; });
  Q(m, 'y', 27.3, 30, 41, 0, 12, (o, u, vv) => { o.bias = 0.3; const hu = u % 5.5, e = u < 0.8 || u > 10.2 || vv > 11.2 || Math.abs(u - 5.5) < 0.5 || Math.abs(hu / 5.5 - vv / 12) < 0.09 || Math.abs(1 - hu / 5.5 - vv / 12) < 0.09; o.c = e ? P.weiss : mulc(P.scheuneD, (u % 1.5) < 0.5 ? 0.8 : 1); });
  Q(m, 'y', 27.3, 33.5, 37.5, 17.5, 21.5, (o, u, vv) => { o.bias = 0.3; const e = u < 0.6 || u > 3.4 || vv < 0.6 || vv > 3.4; o.c = e ? P.weiss : (vv < 2 ? mulc(P.stroh, 0.9 + KORN(u * 2, vv * 2, 3) * 0.2) : C.dark); });
  for (const y of [9, 18]) win(m, 'x', 44, y, 6, 3.4, 3.4, { fr: P.weiss, lit: 0.3 });
  m.tube([35.5, 16, 25.5], [35.5, 16, 30], 0.3, o => { o.c = P.schwarz; }); bitmap(m, 'y', 16, 33, 30, [' XX  ', 'XXX X', ' XXXX', ' XXX ', '  X  '], { X: P.schwarz }, 1);
  // Misthaufen mit Brettern und Gabel
  m.box(4, 31, 0, 16, 32, 2.6, mVSiding(P.braunD, 351)); m.box(15, 32, 0, 16, 41, 2.6, mVSiding(P.braunD, 352));
  m.ell(9.5, 37, 0, 6, 5, 4.6, (o, t, p, X, Y, Z) => { const n = KORN(X * 2, Y * 2 + Z * 2, 353); o.c = n > 0.8 ? mulc(P.stroh, 0.8) : mulc(lin('#4a3320'), 0.8 + n * 0.4); o.dn = [(n - 0.5) * 0.8, (n - 0.5) * 0.6, 0]; }, (t, p) => 0.85 + 0.2 * fbm(Math.cos(t) * 2 + 3, Math.sin(t) * 2 + p, 354, 2), 0);
  m.tube([11, 38, 3], [13.5, 40, 9.5], 0.3, o => { o.c = P.holzH; }); m.steam.push([9.5, 37, 5]);
  // Heuballen, Milchkannen, Trog
  m.box(27.5, 29, 0, 32.5, 32, 2.6, (o, u, vv) => { o.c = mulc(P.stroh, 0.8 + KORN(u * 2, vv * 2, 355) * 0.3); if (Math.abs(u - 2.5) < 0.3) o.c = P.braunD; }); m.box(28.5, 29.2, 2.6, 32, 31.6, 5, (o, u, vv) => { o.c = mulc(P.stroh, 0.85 + KORN(u * 2, vv * 2, 356) * 0.3); });
  for (const x of [16.6, 19]) { m.cyl(x, 21.6, 1, 0, 3, o => { o.c = P.blech; o.sp = 0.7; o.sh = 30; }); m.cyl(x, 21.6, 0.6, 3, 4, o => { o.c = P.blech; o.sp = 0.7; }, o => { o.c = P.blechD; }); }
  m.box(18, 30, 0, 24, 32.4, 2, (o, u, vv) => planks(o, u, vv, 357, true), (o, u, vv) => { const i = u > 0.6 && vv > 0.6 && u < 5.4 && vv < 1.8; o.c = i ? C.water2 : C.wood2; if (i) { o.sp = 0.9; o.sh = 80; } });
  tree(m, 5.5, 26, 0.7, P.laub, P.laub2, P.rot, 358);
  tractor(m, 28, 39.5, tc, pick(v, [P.gelb, P.weiss, P.gelb, P.weiss]));
  hen(m, 22, 37, P.weiss); hen(m, 24.5, 41.5, lin('#b8743c')); hen(m, 19.5, 43, lin('#e0d0b0'));
  fence(m, [[2, 46], [20, 46]], 4.4, P.holzH, 2); fence(m, [[46, 30], [46, 46], [28, 46]], 4.4, P.holzH, 2);
  m.ell(22.6, 18.6, 9, 0.7, 0.7, 0.9, o => { o.c = P.gelb; o.e = E(P.warm, 2.6); }); m.ell(35.5, 27.6, 14, 0.8, 0.8, 0.9, o => { o.c = P.gelb; o.e = E(P.warm, 2.6); });
  m.light(13, 22.5, 7, 44, P.warm, 1, 'lamp'); m.light(23.5, 19.5, 9, 40, P.warm, 0.9, 'lamp'); m.light(35.5, 29.5, 13, 54, P.warm, 1, 'lamp');
  m.door = [13.3 / 16, 24 / 16];
});
// --- Feld (Varianten = Jahreslauf: 0 Frühling, 1 Sommer, 2 Herbst/reif, 3 Winter) ---
def('field', 1, 1, 40, (m, v) => {
  const soil = lin('#5a4028'), soil2 = lin('#70533a'), gY = lin('#6aa83a'), gD = lin('#3e7a2c'), wheat = lin('#e0b848'), wheat2 = lin('#c89a34'), snow = lin('#eef2f6');
  for (let Y = 0; Y <= 16; Y += 0.5) for (let X = 0; X <= 16; X += 0.5) {
    const k = (Y % 4) / 4, ridge = Math.sin(k * Math.PI), n = KORN(X * 2, Y * 2, 361), n2 = hash(Math.floor(X), Math.floor(Y / 4), 362);
    let c = mulc(mixc(soil, soil2, ridge), 0.82 + n * 0.3), h = 0.3 + ridge * 0.9, sp = 0.04, dnz = (0.5 - k) * 0.8;
    if (v === 0) { if (ridge > 0.8 && (Math.floor(X) % 2 === 0) && (X % 1) < 0.5) { c = mulc(gY, 0.85 + n * 0.3); h = 1.4 + n2 * 1.2; } }
    else if (v === 1) { if (ridge > 0.45) { c = mulc(n > 0.8 ? gY : gD, 0.75 + n * 0.45); h = 2.6 + ridge * 2 + n2 * 0.8; if (n > 0.95) c = P.gelb; } }
    else if (v === 2) { c = mulc(n > 0.6 ? wheat : wheat2, 0.82 + n * 0.3 + ridge * 0.08); h = 3.2 + ridge * 0.9 + n * 0.6; if (n > 0.96) c = mulc(wheat, 1.25); }
    else { const s = fbm(X * 0.22, Y * 0.22, 363, 3); if (s > 0.42) { c = mulc(snow, 0.9 + n * 0.1); sp = 0.3; h += 0.4; } else if (ridge > 0.7 && n > 0.6) { c = mulc(P.stroh, 0.8); h += 0.6; } }
    const top = h, edge = X > 15.4 || Y > 15.4;
    for (let z = edge ? 0 : top; z <= top; z += m.h5) { const o = m.reset(); o.c = z < top - 0.2 ? mulc(c, 0.7) : c; o.sp = sp; o.noH = true; if (z < top - 0.2) m.put(X, Y, z, X > 15.4 ? 1 : 0, Y > 15.4 ? 1 : 0, 0.2); else m.put(X, Y, z, (n - 0.5) * 0.5, dnz, 1); }
  }
});
// --- Hühnerhof ---
def('henhouse', 2, 2, 70, (m, v) => {
  const col = pick(v, [P.scheune, P.senf, P.tuerkisD, P.weiss]);
  gnd(m, 1.5, 1.5, 30.5, 30.5, (o, u, vv, X, Y) => { gErde(371)(o, u, vv, X, Y); const n = KORN(X * 2, Y * 2, 372); if (n > 0.86) o.c = mulc(P.stroh, 0.85); if (n < 0.03) o.c = P.gelb; });
  for (const [x, y] of [[5, 5], [16, 5], [5, 12], [16, 12]]) m.tube([x, y, 0], [x, y, 4], 0.5, o => { o.c = P.braunD; });
  m.box(4, 4, 4, 17, 13, 13, (o, u, vv, X, Y, Z, f) => { mVSiding(col, 373)(o, u, vv); if (vv < 0.6 || vv > 8.4) o.c = P.weiss; });
  m.roofX(4, 4, 17, 13, 13, 5, 1.6, rTiles(pick(v, [TILES[2], TILES[0], TILES[1], TILES[0]]), 374), (o, u, vv) => { mVSiding(col, 375)(o, u, vv); });
  Q(m, 'y', 13.3, 9, 12, 4.4, 8.4, (o, u, vv) => { o.bias = 0.3; const e = u < 0.5 || u > 2.5 || vv > 3.5; o.c = e ? P.weiss : C.dark; });
  for (let t = 0; t <= 1; t += 0.04) for (let X = 9.3; X <= 11.7; X += m.h5) { const o = m.reset(); o.c = mulc(P.holzH, Math.floor(t * 9) % 2 ? 0.75 : 1); m.put(X, 13.3 + t * 6.5, 4.3 - t * 4, 0, 4, 6.5); }
  disc(m, 'x', 17.3, 8.5, 9, 1.6, (o, d) => { o.c = d > 1.1 ? P.weiss : P.glas; if (d <= 1.1) { o.e = E(P.warm, 1); o.sp = 0.8; } });
  m.box(17, 5.5, 5, 19.6, 11.5, 8, mVSiding(mulc(col, 0.85), 376), (o) => { o.c = P.braunD; });
  hen(m, 10, 8.5, lin('#e8dcc0'), true, 18.2);
  hen(m, 8, 22, P.weiss); hen(m, 14, 26, lin('#b8743c')); hen(m, 24, 13.5, P.weiss); hen(m, 20.5, 26.5, lin('#e0d0b0')); hen(m, 26, 21, lin('#3a3430'));
  for (const [x, y] of [[11.5, 22.5], [17.5, 24.5]]) m.ell(x, y, 0.6, 0.6, 0.6, 0.6, o => { o.c = P.gelb; });
  m.cyl(22, 20.5, 1.7, 0, 1.4, o => { o.c = P.blech; o.sp = 0.6; }, (o, X, Y) => { o.c = Math.hypot(X, Y) < 1.2 ? P.gelb : P.blech; });
  m.cyl(6, 17, 1.2, 0, 1.2, o => { o.c = P.blechD; }, (o, X, Y) => { o.c = Math.hypot(X, Y) < 0.8 ? C.water2 : P.blechD; o.sp = 0.9; });
  crate(m, 20, 6, 0, 3.6, 2.8, 2, P.holzH, [P.weiss, P.creme, lin('#d8b890')]);
  fence(m, [[1.5, 1.5], [30.5, 1.5]], 5.4, P.holzH, 2); fence(m, [[1.5, 1.5], [1.5, 30.5]], 5.4, P.holzH, 2); fence(m, [[1.5, 30.5], [12, 30.5]], 5.4, P.holzH, 2); fence(m, [[18, 30.5], [30.5, 30.5], [30.5, 1.5]], 5.4, P.holzH, 2);
  const mesh = (o, u, vv) => { if (((u + vv) % 2) >= 0.5 && ((u - vv + 60) % 2) >= 0.5) { o.skip = true; return; } o.c = P.blech; o.sp = 0.5; o.noH = true; };
  m.wallY(30.5, 1.5, 12, 0.5, 4.5, mesh); m.wallY(30.5, 18, 30.5, 0.5, 4.5, mesh); m.wallX(30.5, 1.5, 30.5, 0.5, 4.5, mesh);
  m.tube([27.5, 27.5, 0], [27.5, 27.5, 9], 0.45, o => { o.c = P.braunD; });
  m.ell(27.5, 27.5, 12, 2.5, 2.5, 3.3, o => { o.c = P.creme; o.sp = 0.5; o.sh = 30; }, (t, p) => 1 - 0.12 * Math.cos(p));
  m.light(13, 16, 7, 30, P.warm, 0.6, 'lamp'); m.door = [15 / 16, 31.5 / 16];
});
// --- Kiosk ---
def('kiosk', 1, 1, 70, (m, v) => {
  const col = pick(v, [P.tuerkis, P.koralle, P.senf, P.rosaD]);
  const wall = (o, u, vv, X, Y, Z) => { o.c = Z < 5 ? mulc(col, (u % 2) < 0.5 ? 0.8 : 1) : mulc(P.weiss, 0.95); o.sp = 0.15; };
  m.wallX(13, 3, 11.5, 0, 12, wall); m.wallY(11.5, 3, 13, 0, 12, wall);
  win(m, 'y', 11.5, 4.2, 5.2, 7.6, 5.6, { bars: 0, fr: P.weiss, sill: 0, inner: items([P.rot, P.gelb, P.blau, P.rosa, P.gruen, P.weiss]) });
  m.box(3.6, 11.5, 4.3, 12.4, 13.2, 5.1, mFlat(P.blech), o => { o.c = P.chrom; o.sp = 0.6; });
  bitmap(m, 'x', 13.3, 4.4, 1.6, ['WWRWWBW', 'WWWWWWW', 'kkWkkWk', 'WWWWWWW', 'WWGWWRW', 'WWWWWWW', 'kkWkkWk'], { W: P.weiss, R: P.rot, B: P.blau, G: P.gruen, k: lin('#55555c') }, 1, 0.3);
  m.box(1.4, 1.4, 12, 14.6, 13.4, 13.8, (o, u, vv) => { o.c = mulc(col, vv < 0.5 ? 0.7 : 1); }, (o, u, vv) => { const e = u < 1 || vv < 1 || u > 12.2 || vv > 11; o.c = e ? col : P.weiss; });
  awning(m, 'y', 11.5, 3.2, 12.8, 12.6, 1.8, 0.9, col, P.weiss);
  // Eistüte als Erkennungszeichen
  m.cyl(8, 7, 2.2, 13.8, 14.6, o => { o.c = col; }, o => { o.c = mulc(col, 1.1); });
  m.cone(8, 7, 0.5, 2.7, 14.6, 5.4, (o, t, k) => { o.c = mulc(P.holzH, (Math.floor(t * 4) + Math.floor(k * 5)) % 2 ? 0.82 : 1.05); o.sp = 0.1; });
  m.ell(8, 7, 21.4, 3, 3, 2.7, (o, t, p, X, Y, Z) => { o.c = mulc(P.rosa, 0.95 + KORN(X * 2, Z * 2, 6) * 0.1); o.sp = 0.35; o.e = E(P.nPink, 0.18); });
  m.ell(8.2, 7.2, 24.4, 2.3, 2.3, 2.1, o => { o.c = P.creme; o.sp = 0.35; o.e = E(P.weiss, 0.15); });
  m.ell(8.3, 7.3, 26.7, 0.8, 0.8, 0.8, o => { o.c = P.rot; o.sp = 0.9; o.sh = 50; });
  // Kaugummiautomat
  m.tube([14.2, 14.2, 0], [14.2, 14.2, 3.4], 0.4, o => { o.c = P.rot; }); m.ell(14.2, 14.2, 4.6, 1.3, 1.3, 1.3, (o, t, p, X, Y, Z) => { const n = KORN(X * 3, Z * 3, 5); o.c = n > 0.6 ? P.gelb : n > 0.3 ? P.rot : P.blau; o.sp = 1; o.sh = 60; });
  m.light(8, 13.5, 8, 38, P.warm, 0.9, 'lamp'); m.light(8, 9, 22, 26, P.nPink, 0.5, 'neon'); m.sign = { X: 8, Y: 7, Z: 22, c: 'pink' }; m.door = [8 / 16, 15.5 / 16];
});
// --- Arztpraxis (klein, 80er): weißer Putz, türkise Tür, rot-weiße Markise, leuchtendes Kreuz-Schild auf dem Flachdach ---
def('clinic', 1, 1, 78, (m, v) => {
  const wc = pick(v, [P.weiss, P.creme, P.mint, P.weiss]), ac = pick(v, [P.tuerkis, P.blau, P.tuerkis, P.zGruen]);
  const wall = (o, u, vv, X, Y, Z) => { o.c = Z < 2.2 ? mulc(ac, 0.85) : mulc(wc, 0.94 + KORN(u * 2, Z * 2, 611) * 0.08); o.sp = 0.12; };
  m.wallX(13, 3, 11.5, 0, 11.5, wall); m.wallY(11.5, 3, 13, 0, 11.5, wall);
  // Flachdach mit Kante
  m.box(2.4, 2.4, 11.5, 13.6, 12.1, 12.6, (o, u, vv) => { o.c = mulc(ac, vv < 0.5 ? 0.75 : 1); }, (o, u, vv) => { const e = u < 0.8 || vv < 0.8 || u > 10.4 || vv > 8.9; o.c = e ? mulc(P.weiss, 0.92) : lin('#8d949c'); });
  door(m, 'y', 11.5, 3.8, 3.4, 8.4, { col: ac, glass: 2, fr: P.weiss });
  win(m, 'y', 11.5, 8.2, 3.6, 4, 4.8, { bars: 1, fr: ac, sill: 1, light: 0.9, inner: items([P.weiss, P.mint, P.rosa, P.weiss]) });
  win(m, 'x', 13, 5, 3.6, 3.6, 4.8, { bars: 1, fr: ac, sill: 1, light: 0.6 });
  awning(m, 'y', 11.5, 3.2, 12.8, 10.2, 1.5, 0.8, P.rot, P.weiss);
  // Kreuz-Schild: weißer Leuchtkasten mit rotem Kreuz, auf einem kurzen Mast
  m.tube([8, 7, 12.6], [8, 7, 15.2], 0.45, o => { o.c = P.chrom; o.sp = 0.6; });
  m.box(5.4, 6.4, 15.2, 10.6, 7.6, 20.4, (o, u, vv) => { o.c = P.weiss; o.e = E(P.weiss, 0.22); }, o => { o.c = mulc(P.weiss, 0.9); });
  bitmap(m, 'y', 7.75, 6.1, 15.9, [' RR ', 'RRRR', 'RRRR', ' RR '], { R: P.rot }, 0.95, 0.3);
  bitmap(m, 'x', 10.75, 6.5, 16.6, ['R', 'R', 'R'], { R: P.rot }, 0.9, 0.3);
  // Bank und Blumentopf vor der Tür
  m.box(9.4, 12.2, 0, 12.6, 13.2, 1.3, o => { o.c = P.holzH; }, o => { o.c = mulc(P.holzH, 1.1); });
  m.cyl(3.2, 13, 0.8, 0, 1.4, o => { o.c = P.koralle; }, o => { o.c = P.braunD; }); m.ell(3.2, 13, 2.2, 1, 1, 0.9, o => { o.c = P.gruen; });
  m.light(8, 13.5, 7.5, 36, P.warm, 0.9, 'lamp'); m.light(8, 8.2, 18, 24, P.weiss, 0.55, 'neon'); m.sign = { X: 8, Y: 7, Z: 18, c: 'pink' }; m.door = [6 / 16, 15.5 / 16];
});
// --- Siedlungshaus (2×2, 4 Wohnungen): breiter Zweigeschosser mit Treppenhaus-Mittelteil, je Wohnung eigenes Fenster + Balkon/Terrasse in eigener Farbe ---
// v = Belegungs-Maske (Bit 0–3 = Whg. 1–4): nur bewohnte Wohnungen haben nachts Licht. Whg. 1/2 unten links/rechts, 3/4 oben links/rechts.
def('estate', 2, 2, 122, (m, v) => {
  const wc = P.creme, ac = P.zBraun, x0 = 1.5, x1 = 30.5, y0 = 5, y1 = 22, wh = 23, FL = 11.5;
  const flat = [P.koralle, P.tuerkis, P.senf, P.rosa], on = k => (v >> k) & 1;
  const wall = (o, u, vv, X, Y, Z) => { if (Z < 2.6) return mKlinker(P.klinker, P.klinker2, 701)(o, u, vv); mPutz(wc, 702)(o, u, vv, X, Y, 9); if (Z > FL - 0.5 && Z < FL + 0.5) o.c = mulc(P.weiss, 0.9); };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  m.roofX(x0, y0, x1, y1, wh, 6, 1.4, rTiles(TILES[0], 703), mPutz(wc, 704, wc));
  chimney80(m, 6, 7, 8.5, 9.5, wh + 2.5, wh + 9); chimney80(m, 23.5, 7, 26, 9.5, wh + 2.5, wh + 9); m.smoke.push([7.2, 8.2, wh + 10]);
  antenna(m, 20, 9, wh + 4.5, 8);
  // Treppenhaus: vorspringender Mittelteil mit Glasstreifen über beide Stockwerke und eigenem Flachdach
  const sx0 = 13.2, sx1 = 18.8, sy = y1 + 2.2;
  m.wallY(sy, sx0, sx1, 0, wh - 1.5, (o, u, vv, X, Y, Z) => { mPutz(P.weiss, 707)(o, u, vv, X, Y, 9); if (Z < 2.6) o.c = mulc(P.klinker, 0.95); });
  m.wallX(sx1, y1, sy, 0, wh - 1.5, mPutz(P.weiss, 708)); m.wallX(sx0, y1, sy, 0, wh - 1.5, mPutz(P.weiss, 709));
  m.box(sx0 - 0.4, y1, wh - 1.5, sx1 + 0.4, sy + 0.4, wh - 0.8, mFlat(ac), mFlat(TILES[0][0]));
  Q(m, 'y', sy + 0.2, 15, 17, 10.4, wh - 3, (o, u, vv) => { o.bias = 0.25; const e = (vv % 3) < 0.4; o.c = e ? P.blechD : P.glas; o.sp = 0.9; o.sh = 50; if (!e) o.e = E(P.warm, v ? 0.55 : 0.08); });   // Treppenhaus-Licht, sobald jemand im Haus wohnt
  door(m, 'y', sy, 14.3, 3.4, 8.6, { col: ac, glass: 2, fr: P.weiss, stepC: P.beton });
  m.box(sx0 - 0.4, sy, 9.2, sx1 + 0.4, sy + 2.2, 9.9, mFlat(P.betonD), mFlat(P.beton));                                              // Vordach
  // Briefkastenanlage (4 Fächer in den Wohnungsfarben) und Klingelschild neben der Tür
  for (let k = 0; k < 4; k++) m.box(sx1 + 0.9 + (k % 2) * 1.5, y1, 5.2 + (k >> 1) * 1.7, sx1 + 2.1 + (k % 2) * 1.5, y1 + 0.7, 6.5 + (k >> 1) * 1.7, o => { o.c = flat[k]; o.sp = 0.4; }, o => { o.c = P.blechD; });
  bitmap(m, 'y', sy + 0.3, 13.5, 4.6, ['W', 'W', 'W', 'W'], { W: P.gold }, 0.5, 0.3);
  // vier Wohnungen: unten Terrasse mit Markise, oben Balkon mit Geländer und Blumenkasten – jede in ihrer Farbe
  const unit = (k, wx) => { const up = k > 1, z = up ? FL + 2.2 : 3.4, c = flat[k], lit = on(k);
    win(m, 'y', y1, wx, z, 4.2, 5.6, { bars: 1, fr: P.weiss, sill: up ? 0 : 1, light: lit ? 1 : 0, lit: lit ? 0.9 : 0, inner: (o, u, vv) => { if (u < 1.1 || u > 3.1) { o.c = c; if (lit) o.e = E(P.warm, 0.45); } else if (!lit) { o.c = lin('#39424e'); } } });
    win(m, 'y', y1, wx + 5.2, z, 2.6, 5.6, { bars: 0, fr: P.weiss, sill: up ? 0 : 1, light: lit ? 0.7 : 0, lit: lit ? 0.6 : 0 });
    if (up) { m.box(wx - 0.6, y1, FL + 0.6, wx + 8.4, y1 + 2.6, FL + 1.2, mFlat(P.betonD), mFlat(P.beton));
      Q(m, 'y', y1 + 2.6, wx - 0.6, wx + 8.4, FL + 1.2, FL + 3.6, (o, u, vv) => { o.bias = 0.2; if (vv > 1.9) { o.c = c; o.sp = 0.3; return; } if ((u % 1.1) > 0.45) { o.skip = true; return; } o.c = P.blechD; o.sp = 0.4; });
      m.box(wx, y1 + 1.8, FL + 3.4, wx + 7.6, y1 + 2.8, FL + 4.2, o => { o.c = P.braunD; }, (o, u) => { o.c = [P.rot, P.gelb, P.rosa, P.weiss][(Math.floor(u * 1.3) + k) % 4]; }); }
    else awning(m, 'y', y1, wx - 0.4, wx + 8.2, 9.6, 1.6, 0.8, c, P.weiss);
    if (lit) m.light(wx + 3.5, y1 + 1.5, z + 3, 26, P.warm, 0.7, 'lamp'); };
  unit(0, 3); unit(1, 20.6); unit(2, 3); unit(3, 20.6);
  // Seite: Küchenfenster je Stockwerk (Licht wie die rechte Wohnung)
  win(m, 'x', x1, 8, 3.6, 3.6, 5, { bars: 1, fr: P.weiss, sill: 1, light: on(1) ? 0.8 : 0, lit: on(1) ? 0.7 : 0 }); win(m, 'x', x1, 15, 3.6, 3.6, 5, { bars: 1, fr: P.weiss, sill: 1, lit: 0.1 });
  win(m, 'x', x1, 8, FL + 2.2, 3.6, 5.6, { bars: 1, fr: P.weiss, light: on(3) ? 0.8 : 0, lit: on(3) ? 0.7 : 0 }); win(m, 'x', x1, 15, FL + 2.2, 3.6, 5.6, { bars: 1, fr: P.weiss, lit: 0.1 });
  // Vorgarten: Hecke, Fahrradständer mit zwei Rädern, Wäscheleine mit bunter Wäsche
  hedge(m, x0 - 0.8, y1 + 5.6, 4.6, y1 + 7, 2.2, 705); hedge(m, 27.4, y1 + 5.6, x1 + 0.8, y1 + 7, 2.2, 706);
  const spoke = o => { o.c = P.schwarz; };
  for (const bx of [5.6, 9]) { m.tube([bx, y1 + 5.2, 0.2], [bx, y1 + 5.2, 2.6], 0.22, spoke); m.tube([bx + 2.2, y1 + 5.2, 0.2], [bx + 2.2, y1 + 5.2, 2.6], 0.22, spoke); m.tube([bx, y1 + 5.2, 2.2], [bx + 2.2, y1 + 5.2, 2.2], 0.18, o => { o.c = bx < 7 ? P.rot : P.blau; o.sp = 0.5; }); m.tube([bx + 0.4, y1 + 5.2, 2.2], [bx + 0.2, y1 + 5.2, 3.3], 0.14, o => { o.c = P.chrom; }); }
  m.tube([20.4, y1 + 5.6, 0], [20.4, y1 + 5.6, 6], 0.28, o => { o.c = P.weiss; }); m.tube([26.4, y1 + 5.6, 0], [26.4, y1 + 5.6, 6], 0.28, o => { o.c = P.weiss; }); m.tube([20.4, y1 + 5.6, 5.8], [26.4, y1 + 5.6, 5.8], 0.12, o => { o.c = P.blech; });
  bitmap(m, 'y', y1 + 5.7, 21, 3.4, ['RR WW B', 'RR WW B', 'RR    B'], { R: P.rot, W: P.weiss, B: P.blau }, 0.75, 0.2);
  m.light(16, sy + 1.6, 8.4, 30, P.warm, 0.8, 'lamp');
  m.door = [16 / 16, (sy + 2) / 16];
});
// --- Polizeiwache (Stufe 2, 3×2): Klinker-Bau mit blauem Band, Wachraum-Fensterband, Garage mit Streifenwagen-Tor, Zellenfenster, Blaulicht, Funkmast ---
def('station', 3, 2, 128, (m, v) => {
  const x0 = 3, x1 = 45, y0 = 4, y1 = 23, wh = 22;
  const wall = (o, u, vv, X, Y, Z) => { if (Z < 11) mKlinker(P.klinker, P.klinker2, 741)(o, u, vv); else mWasch(P.beton, 742)(o, u, vv); if (Z >= 11 && Z < 12.8) { o.c = Z > 11.6 && Z < 12.1 ? P.weiss : P.blau; o.sp = 0.3; } };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  flat(m, x0, y0, x1, y1, wh, 1.5, rKies(P.kies2, 743), mFlat(P.betonD));
  // Aufbau (Funkraum) mit eigenem Dach
  m.box(8, 7, wh, 20, 16, wh + 7, mWasch(P.beton, 744), rKies(P.kies2, 745)); Q(m, 'y', 16.25, 9.5, 18.5, wh + 2, wh + 5.5, (o, u, vv) => { o.bias = 0.2; o.c = P.glas; o.sp = 0.9; o.e = E(P.kalt, 0.7); if ((u % 3) < 0.5) { o.c = P.blechD; o.e = null; } });
  const band = (o, u, vv) => { o.bias = 0.2; const e = vv < 0.7 || vv > 4.3 || (u % 3.6) < 0.7; if (e) { o.c = P.blechD; o.sp = 0.5; return; } o.c = P.glas; o.sp = 0.9; o.sh = 60; o.e = E(P.kalt, hash(Math.floor(u / 3.6), 3, 746) > 0.3 ? 0.9 : 0.15); };
  Q(m, 'y', y1 + 0.25, 4.4, 43.6, 14, 19, band); Q(m, 'x', x1 + 0.25, 5.4, 21.6, 14, 19, band);
  door(m, 'y', y1, 14, 6, 10, { col: P.blau, fr: P.chrom, glass: 2, dbl: 1, glow: P.kalt, stepC: P.beton });
  m.box(12.4, y1, 10.4, 21.6, y1 + 3.8, 11.4, mFlat(P.betonD), mFlat(P.beton));
  m.box(13.2, y1 + 2.4, 11.4, 20.8, y1 + 3.6, 15.4, o => { o.c = P.blau; o.e = E(P.nBlau, 0.9); }, o => { o.c = P.blau; });
  bitmap(m, 'y', y1 + 3.75, 14.6, 11.8, ['  W  ', 'WWWWW', ' WWW ', ' WWW ', 'W   W'], { W: { c: P.weiss, e: E(P.weiss, 1.4) } }, 0.7);
  win(m, 'y', y1, 5, 3.8, 5.4, 5, { bars: 1, fr: P.blechD, glow: P.kalt, light: 0.7 });
  // zwei Garagentore, eines halb offen mit Streifenwagen-Schnauze
  const gate = open => (o, u, vv) => { o.bias = 0.3; const e = u < 0.6 || u > 9.4 || vv > 8.8; if (e) { o.c = P.betonD; return; } if (open && vv < 5) { o.c = vv < 2.2 ? (u > 2 && u < 8 ? P.weiss : lin('#15171c')) : (u > 2.6 && u < 7.4 && vv < 3.6 ? P.blau : lin('#15171c')); if (vv < 1.2 && (u < 3.2 || u > 6.8) && u > 2 && u < 8) { o.c = P.gelb; o.e = E(P.warm, 1.2); } return; } o.c = mulc(P.weiss, (vv % 1.5) < 0.5 ? 0.78 : 0.96); if (vv > 3.6 && vv < 5.2 && !open) o.c = mulc(P.blau, (vv % 1.5) < 0.5 ? 0.8 : 1); o.sp = 0.3; };
  Q(m, 'y', y1 + 0.3, 23.5, 33.5, 0, 9.4, gate(1)); Q(m, 'y', y1 + 0.3, 34.5, 44.5, 0, 9.4, gate(0));
  // Zellenfenster mit Gittern an der Seite
  for (const yy of [7, 13.5]) { win(m, 'x', x1, yy, 5.6, 4, 3.2, { bars: 0, fr: P.betonD, lit: 0.2 }); Q(m, 'x', x1 + 0.6, yy, yy + 4, 5.6, 8.8, (o, u) => { if ((u % 1.1) >= 0.45) { o.skip = true; return; } o.c = C.iron; o.bias = 0.4; }); }
  const mt = o => { o.c = P.blech; o.sp = 0.6; o.sh = 30; };
  m.tube([14, 11, wh + 7], [14, 11, wh + 26], 0.45, mt); for (let z = 4; z < 18; z += 4) { m.tube([12.6, 11, wh + 7 + z], [15.4, 11, wh + 9 + z], 0.25, mt); m.tube([15.4, 11, wh + 7 + z], [12.6, 11, wh + 9 + z], 0.25, mt); }
  m.ell(14, 11, wh + 26.6, 0.8, 0.8, 0.8, o => { o.c = P.rot; o.e = E(P.nRot, 2.6); }); m.light(14, 11, wh + 26, 26, P.nRot, 0.6, 'neon');
  m.cyl(38, 19.5, 1.3, wh + 1.5, wh + 3, o => { o.c = P.blechD; }, o => { o.c = P.blech; }); m.ell(38, 19.5, wh + 3, 1.5, 1.5, 2.2, o => { o.c = lin('#2a5ae0'); o.e = E(P.nBlau, 2.6); o.sp = 1; o.sh = 60; }, null, wh + 3); m.light(38, 20.5, wh + 4, 60, P.nBlau, 1.2, 'neon');
  dish(m, 30, 9, wh);
  m.tube([5.4, 28, 0], [5.4, 28, 27], 0.4, o => { o.c = P.weiss; o.sp = 0.4; }); bitmap(m, 'y', 28, 5.8, 20.6, ['BBBBBBBB ', 'BBBWBBBBB', 'WWWWWWWW ', 'WWWWWWWWW', 'BBBBBBBB ', 'BBBBBBBBB'], { B: P.blau, W: P.weiss }, 0.9);
  hedge(m, 6, y1 + 1.4, 11.6, y1 + 3, 2.4, 747);
  m.light(17, y1 + 5, 12, 46, P.nBlau, 0.7, 'neon'); m.light(29, y1 + 4, 5, 40, P.kalt, 0.6, 'lamp'); m.sign = { X: 17, Y: y1 + 3.5, Z: 13.5, c: 'blue' }; m.door = [17 / 16, (y1 + 4) / 16];
});
// --- Ärztehaus (Stufe 2, 2×2): zweigeschossig, weiß mit türkisem Band, großes Kreuz-Schild, Vordach für den Krankenwagen, Wartebank, Blumenbeet ---
def('medhouse', 2, 2, 112, (m, v) => {
  const x0 = 3, x1 = 29, y0 = 4, y1 = 22, wh = 21, ac = P.tuerkis;
  const wall = (o, u, vv, X, Y, Z) => { o.c = Z < 2.4 ? mulc(ac, 0.8) : mulc(P.weiss, 0.94 + KORN(u * 2, Z * 2, 761) * 0.07); o.sp = 0.12; if (Z > 10.2 && Z < 11.4) o.c = ac; };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  flat(m, x0, y0, x1, y1, wh, 1.4, rKies(P.kies2, 762), mFlat(mulc(P.weiss, 0.9)));
  door(m, 'y', y1, 6, 5.4, 9, { col: ac, glass: 2, dbl: 1, fr: P.weiss, glow: P.warm, stepC: P.beton });
  const pills = items([P.weiss, P.mint, P.rosa, P.weiss, P.himmel]);
  win(m, 'y', y1, 14, 3.6, 5, 5.4, { bars: 1, fr: ac, sill: 1, light: 0.9, inner: pills }); win(m, 'y', y1, 21.4, 3.6, 5, 5.4, { bars: 1, fr: ac, sill: 1, light: 0.5 });
  for (let k = 0; k < 4; k++) win(m, 'y', y1, 4.6 + k * 6.1, 13, 4.2, 5.6, { bars: 1, fr: ac, light: k % 2 ? 0.8 : 0.3, lit: k % 2 ? 0.9 : 0.4 });
  win(m, 'x', x1, 6.5, 3.6, 4, 5.4, { bars: 1, fr: ac, sill: 1, lit: 0.5 }); win(m, 'x', x1, 14.5, 13, 4, 5.6, { bars: 1, fr: ac, light: 0.6 }); win(m, 'x', x1, 6.5, 13, 4, 5.6, { bars: 1, fr: ac, lit: 0.3 });
  // Vordach (Krankenwagen-Zufahrt) an der Seite auf zwei Stützen
  m.box(x1, 12, 9.6, x1 + 4.5, 21, 10.4, mFlat(mulc(ac, 0.8)), (o, u, vv) => { o.c = (Math.floor(vv / 1.5) % 2) ? P.weiss : P.rot; });
  m.tube([x1 + 4, 12.6, 0], [x1 + 4, 12.6, 9.6], 0.35, o => { o.c = P.chrom; o.sp = 0.6; }); m.tube([x1 + 4, 20.4, 0], [x1 + 4, 20.4, 9.6], 0.35, o => { o.c = P.chrom; o.sp = 0.6; });
  // großes Leuchtkreuz auf dem Dach
  m.tube([10, 12, wh + 1.4], [10, 12, wh + 4.5], 0.5, o => { o.c = P.chrom; o.sp = 0.6; });
  m.box(6, 11.3, wh + 4.5, 14, 12.7, wh + 12.5, o => { o.c = P.weiss; o.e = E(P.weiss, 0.3); }, o => { o.c = mulc(P.weiss, 0.9); });
  bitmap(m, 'y', 12.85, 7, wh + 5.5, ['  RR  ', '  RR  ', 'RRRRRR', 'RRRRRR', '  RR  ', '  RR  '], { R: { c: P.rot, e: E(P.nRot, 0.9) } }, 1, 0.3);
  dish(m, 23, 9, wh);
  // Wartebank, Blumenbeet, Markise über dem Eingang
  awning(m, 'y', y1, 4.6, 12.8, 10.2, 1.8, 0.9, P.rot, P.weiss);
  m.box(15, y1 + 1, 0, 20, y1 + 2.2, 1.4, o => { o.c = P.holzH; }, o => { o.c = mulc(P.holzH, 1.1); });
  m.box(21.5, y1 + 0.8, 0, 28, y1 + 2.6, 1, o => { o.c = P.braunD; }, (o, u, vv) => { o.c = [P.rot, P.gelb, P.rosa, P.gruen][(Math.floor(u * 1.2) + Math.floor(vv * 2)) % 4]; });
  m.light(9, y1 + 3, 8, 40, P.warm, 0.9, 'lamp'); m.light(10, 14, wh + 9, 34, P.nRot, 0.5, 'neon'); m.sign = { X: 10, Y: 12, Z: wh + 9, c: 'pink' }; m.door = [9 / 16, (y1 + 3.6) / 16];
});
// --- Gemischtwaren ---
def('general', 2, 1, 80, (m, v) => {
  const wc = pick(v, [P.creme, P.senf, P.mint, P.rosa]), ac = pick(v, [P.zGruen, P.scheune, P.blau, P.braun]), x0 = 2, x1 = 30, y0 = 2, y1 = 10.5, wh = 14;
  m.wallX(x1, y0, y1, 0, wh, mPutz(wc, 381)); m.wallY(y1, x0, x1, 0, wh, mPutz(wc, 382));
  m.roofX(x0, y0, x1, y1, wh, 6, 1.5, rTiles(pick(v, [TILES[0], TILES[1], TILES[2], TILES[0]]), 383), mPutz(wc, 384, wc));
  chimney80(m, 23, 3.5, 25.5, 5.5, wh + 2.5, wh + 10);
  const goods = items([P.rot, P.gelb, P.gruen, P.blau, P.weiss, P.orange, P.rosa]);
  win(m, 'y', y1, 3.2, 3.4, 8.6, 6.4, { bars: 1, fr: ac, inner: goods, light: 0.8 }); win(m, 'y', y1, 20.2, 3.4, 8.6, 6.4, { bars: 1, fr: ac, inner: goods });
  door(m, 'y', y1, 13.4, 5.2, 10.4, { col: ac, glass: 2, dbl: 1, fr: P.weiss });
  awning(m, 'y', y1, 2.4, 29.6, 12.4, 2.2, 1.1, ac, P.weiss);
  // Ladenschild über der Markise: Korb, Flasche, Apfel
  Q(m, 'y', y1 + 0.3, 7, 25, 13.2, 18, (o, u, vv) => { o.bias = 0.3; const e = u < 0.6 || u > 17.4 || vv < 0.6 || vv > 4.2; o.c = e ? P.gold : P.braunD; if (e) o.sp = 0.6; });
  bitmap(m, 'y', y1 + 0.6, 8.4, 14, [' F    hhh   A ', ' F   h   h AAA', 'FFF  KKKKK AAA', 'FFF  KkKkK  A '], { F: P.gruen, h: P.holzH, K: P.stroh, k: P.holzM, A: P.rot }, 1.1);
  crate(m, 3, 12.2, 0, 4.2, 3, 2.4, P.holzH, [P.rot, P.rot, P.gelb]); crate(m, 7.8, 12.2, 0, 4.2, 3, 2.4, P.holzH, [P.orange, P.orange, P.gelb]); crate(m, 3.6, 12.6, 2.4, 3.6, 2.4, 2, P.holzH, [P.gruen, P.laubH]);
  crate(m, 21, 12.2, 0, 4.2, 3, 2.4, P.holzH, [P.laubH, P.gruen, P.weiss]);
  m.ell(27, 13, 1.6, 1.6, 1.5, 1.9, o => { o.c = mulc(P.creme, 0.92); }); m.ell(28.6, 14, 1.2, 1.4, 1.3, 1.5, o => { o.c = mulc(P.cremeD, 0.95); });
  m.tube([19.6, 11.4, 0.5], [19, 11, 9], 0.3, o => { o.c = P.holzH; }); m.ell(19.7, 11.6, 0.8, 0.9, 0.6, 0.9, o => { o.c = P.stroh; });
  disc(m, 'x', x1 + 0.3, 6.2, 9, 2.6, (o, d, an) => { o.c = d > 2.1 ? P.weiss : d < 1.1 ? P.gelb : P.rot; o.sp = 0.4; });
  win(m, 'x', x1, 4.6, 3.2, 3.2, 3.2, { lit: 0.3 });
  m.tube([x1 + 0.3, y1 + 0.3, 0], [x1 + 0.3, y1 + 0.3, wh], 0.35, o => { o.c = P.blech; o.sp = 0.5; });
  m.light(16, 14, 8, 40, P.warm, 0.8, 'lamp'); m.sign = { X: 16, Y: y1, Z: 14, c: 'gold' };
});
// --- Bäckerei mit Riesen-Brezel ---
function pretzel(m, cx, py, z0, s, r) {
  const mat = (o, t, k, X, Y, Z) => { const n = KORN(X * 2, Z * 2, 391); o.c = n > 0.9 ? P.weiss : mulc(mixc(P.brot, P.brotD, 0.35 + 0.3 * Math.sin(t)), 0.9 + n * 0.2); o.sp = 0.55; o.sh = 30; o.e = E(P.brot, 0.16); };
  const W = (px, pz) => [cx + px * s, py, z0 + pz * s], out = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.PI * 2; out.push(W(5.4 * Math.sin(t), 4.5 - 4.5 * Math.cos(t) - 2.3 * Math.exp(-(((t - Math.PI) / 0.55) ** 2)))); }
  m.poly(out, r, mat);
  m.poly([W(-0.3, 6.6), W(-1.6, 7.6), W(-0.2, 5.4), W(3.4, 1.3)].slice(1), r, mat); m.poly([W(1.6, 7.6), W(0.2, 5.4), W(-3.4, 1.3)], r, mat);
}
def('bakery', 2, 1, 90, (m, v) => {
  const wc = pick(v, [P.creme, P.rosa, P.senf, P.mint]), ac = pick(v, [P.braun, P.rosaD, P.orange, P.tuerkisD]), x0 = 2, x1 = 30, y0 = 2, y1 = 10.5, wh = 14;
  const wall = (o, u, vv, X, Y, Z) => { if (Z < 4) return mKlinker(P.klinker, P.klinker2, 392)(o, u, vv); mPutz(wc, 393)(o, u, vv, X, Y, 9); };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  m.roofX(x0, y0, x1, y1, wh, 7, 1.5, rTiles(pick(v, [TILES[0], TILES[1], TILES[0], TILES[2]]), 394), mPutz(wc, 395, wc));
  chimney80(m, 24, 2.6, 28, 6, wh + 1, wh + 15);
  win(m, 'y', y1, 3, 3.6, 10, 6.6, { bars: 0, fr: P.braun, light: 1, inner: (o, u, vv) => { if (Math.abs(vv - 3.1) < 0.4) { o.c = P.braunD; o.e = null; return; } for (const bz of [1.9, 4.6]) { const k = ((u + (bz > 3 ? 1.2 : 0)) % 2.6) - 1.3; if (k * k / 1.3 + (vv - bz) ** 2 / 0.55 < 1) { o.c = bz > 3 ? P.brot : P.brotD; o.e = E(P.brot, 0.5); o.sp = 0.2; } } } });
  door(m, 'y', y1, 14.6, 4.8, 10.4, { col: P.braun, glass: 1, fr: P.creme });
  win(m, 'y', y1, 21, 3.6, 7, 6.6, { bars: 1, fr: P.braun, inner: (o, u, vv) => { if (vv < 3 && ((u * 0.9) % 2) < 1.2) { o.c = vv > 2 ? P.rot : vv > 1.2 ? P.weiss : P.rosa; o.e = E(o.c, 0.5); } } });
  awning(m, 'y', y1, 2.4, 29.6, 12.6, 2.2, 1.1, ac, P.creme);
  for (const x of [6.5, 13.5]) m.tube([x, 6, wh + 6], [x, 6, wh + 10], 0.4, o => { o.c = P.anthr; });
  pretzel(m, 25.2, 6.3, wh + 8.2, 0.85, 0.85);   // kleiner und rechts, damit das Dachschild frei bleibt
  crate(m, 20, 12, 0, 3.6, 2.8, 2.2, P.holzM, [P.brot, P.brotD, P.brot]); m.tube([20.4, 13.4, 2.4], [23.2, 13.4, 3.6], 0.6, o => { o.c = P.brot; o.sp = 0.3; });
  m.ell(28, 13, 1.6, 1.6, 1.5, 1.9, o => { o.c = P.weiss; }); m.ell(26, 14, 1.3, 1.4, 1.3, 1.5, o => { o.c = P.creme; });
  win(m, 'x', x1, 4.6, 5.4, 3.4, 4.6, { sh: ac, box: 1 });
  m.light(8, 14, 7, 44, P.warm, 1.1, 'lamp'); m.light(10, 9, wh + 14, 34, P.warm, 0.7, 'lamp'); m.sign = { X: 10, Y: 6.3, Z: wh + 14, c: 'warm' };
});
// --- Videothek mit Riesen-Kassette ---
def('video', 2, 2, 100, (m, v) => {
  const c1 = pick(v, [P.nPink, P.nCyan, P.nGelb, P.nLila]), c2 = pick(v, [P.nCyan, P.nPink, P.nPink, P.nCyan]), wc = pick(v, [P.weiss, P.weiss, P.creme, P.weiss]), x0 = 3, x1 = 29, y0 = 4, y1 = 25, wh = 16;
  const k1 = mixc(c1, P.weiss, 0.25), k2 = mixc(c2, P.weiss, 0.25);
  const wall = (o, u, vv, X, Y, Z) => { mPutz(wc, 401, P.anthr)(o, u, vv, X, Y, Z); if (Z > 10.4 && Z < 12) { o.c = k1; o.e = E(c1, 0.25); } if (Z > 12.6 && Z < 13.5) { o.c = k2; o.e = E(c2, 0.25); } if ((u % 8.7) < 0.5 && Z > 2.4) o.c = mulc(o.c, 0.8); };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  flat(m, x0, y0, x1, y1, wh, 1.6, rKies(P.kies2, 402), mFlat(P.weiss));
  m.box(21, 6, wh, 26, 10, wh + 3.4, (o, u, vv) => { o.c = mulc(P.blech, (vv % 1) < 0.5 ? 0.75 : 1); o.sp = 0.4; }, (o, u, vv) => { o.c = Math.hypot(u - 2.5, vv - 2) < 1.5 ? P.anthr : P.blech; });
  const tapes = [P.rot, P.blau, P.gelb, P.schwarz, P.weiss, P.gruen, P.nLila, P.orange];
  win(m, 'y', y1, 4.4, 2.2, 13.2, 7.6, { bars: 0, fr: P.anthr, glow: P.kalt, light: 0.9, inner: items(tapes, 0.5) });
  door(m, 'y', y1, 19.6, 6.4, 10, { col: P.anthr, fr: P.chrom, glass: 2, dbl: 1, glow: P.kalt });
  // Filmplakate (erfunden) an der Seite
  const posters = [[lin('#2a2a6a'), P.gelb, 0], [lin('#8a1c2a'), P.weiss, 1], [lin('#1c5a4a'), P.orange, 2]];
  posters.forEach(([bg, fg, kind], i) => Q(m, 'x', x1 + 0.3, 6 + i * 6, 10.4 + i * 6, 2.6, 9.2, (o, u, vv) => { o.bias = 0.3; if (u < 0.5 || u > 3.9 || vv < 0.5 || vv > 6.1) { o.c = P.chrom; o.sp = 0.6; return; } let c = mulc(bg, 0.7 + vv * 0.08); const dx = u - 2.2, dz = vv - 4; if (kind === 0 && dx * dx + dz * dz < 1.6) c = fg; if (kind === 1 && Math.abs(dx) < (5.4 - vv) * 0.5 && vv > 2.4) c = fg; if (kind === 2 && (Math.abs(dx) + Math.abs(dz) < 1.5)) c = fg; if (vv < 1.6 && (u % 1) < 0.5) c = P.weiss; o.c = c; o.e = E(c, 0.4); }));
  // Riesen-Kassette auf dem Dach
  const K = { K: lin('#1c1c22'), L: { c: P.weiss, e: E(P.weiss, 0.5) }, P: { c: k1, e: E(c1, 1.2) }, C: { c: k2, e: E(c2, 1.2) }, G: lin('#4a4e58'), W: { c: P.weiss, e: E(P.weiss, 0.35) }, k: lin('#0c0c10') };
  m.box(6, 12, wh + 1.5, 24, 15, wh + 12.5, mFlat(lin('#1c1c22')), mFlat(lin('#2a2a32')));
  bitmap(m, 'y', 15.2, 6, wh + 1.5, ['KKKKKKKKKKKKKKKKKK', 'KLLLLLLLLLLLLLLLLK', 'KPPPPPPPPPPPPPPPPK', 'KLLCCCCCCCCCCCCLLK', 'KKKKKKKKKKKKKKKKKK', 'KKGGGGGGGGGGGGGGKK', 'KKGWWWGGGGGGGWWWGK', 'KKGWkWGGkkkGGWkWGK', 'KKGWWWGGGGGGGWWWGK', 'KKGGGGGGGGGGGGGGKK', 'KKKkkKKKKKKKKkkKKK'], K, 1, 0.3);
  for (const x of [8, 22]) m.box(x - 0.6, 13, wh, x + 0.6, 14, wh + 1.5, mFlat(P.anthr));
  neon(m, [[5.4, 15.5, wh + 1], [24.6, 15.5, wh + 1], [24.6, 15.5, wh + 13], [5.4, 15.5, wh + 13], [5.4, 15.5, wh + 1]], c1);
  neon(m, [[x0 + 1, y1 + 0.6, 14.6], [x1, y1 + 0.6, 14.6]], c2, 0.4); neon(m, [[x1 + 0.6, y0 + 1, 14.6], [x1 + 0.6, y1, 14.6]], c2, 0.4);
  m.box(27, 26, 0, 29.4, 28, 4.4, mFlat(P.blau), mFlat(mulc(P.blau, 1.2))); Q(m, 'y', 28.1, 27.4, 29, 3, 3.6, o => { o.c = P.schwarz; o.bias = 0.3; });
  bin(m, 5, 27.5, P.blechD);
  m.light(15, 17, wh + 8, 60, c1, 1.2, 'neon'); m.light(11, 28, 9, 44, c2, 0.9, 'neon'); m.light(31, 15, 10, 36, c2, 0.6, 'neon');
  m.sign = { X: 15, Y: 15, Z: wh + 7, c: 'pink' };
});
// --- Imbissbude mit Pommes-Tüte ---
def('snack', 1, 1, 80, (m, v) => {
  const col = pick(v, [P.rot, P.gelb, P.tuerkis, P.orange]), col2 = pick(v, [P.weiss, P.rot, P.weiss, P.braunD]);
  const wall = (o, u, vv, X, Y, Z) => { if (Z < 5) mVSiding(col, 411)(o, u, vv); else { o.c = mulc(P.weiss, 0.96); } o.sp = 0.12; };
  m.wallX(13, 3, 10.5, 0, 12, wall); m.wallY(10.5, 3, 13, 0, 12, wall);
  win(m, 'y', 10.5, 4, 5.4, 8, 5.2, { bars: 0, fr: P.blech, sill: 0, light: 0.9, inner: (o, u, vv) => { if (vv < 1.6) { o.c = lin('#3a1606'); o.e = E(C.fire, 1.2 + hash(Math.floor(u * 2), 1, 3)); } else if (vv > 3 && Math.floor(u * 0.8) % 2) { o.c = lin('#a84a2a'); o.e = E(lin('#a84a2a'), 0.5); } } });
  m.box(3.4, 10.5, 4.5, 12.6, 12.6, 5.3, mFlat(P.blech), o => { o.c = P.chrom; o.sp = 0.6; });
  for (const [x, c] of [[4.6, P.rot], [5.9, P.gelb]]) { m.cyl(x, 11.6, 0.5, 5.3, 7, o => { o.c = c; o.sp = 0.5; }); m.cone(x, 11.6, 0.4, 0.1, 7, 0.8, o => { o.c = c; }); }
  for (let Y = 1.8; Y <= 12.8; Y += m.h5) for (let X = 1.8; X <= 14.2; X += m.h5) { const o = m.reset(); rBlech(col2, 412)(o, Y, X); if (Y > 12.2 || X > 13.6) o.c = mulc(col, 0.8); m.put(X, Y, 15.6 - (Y - 1.8) * 0.3, 0, 0.3, 1); }
  for (let X = 1.8; X <= 14.2; X += m.h5) for (let z = 0; z < 1.2; z += m.h5) { const o = m.reset(); o.c = mulc(col, 0.7); m.put(X, 12.8, 12.3 - z, 0, 1, 0); }
  for (let Y = 1.8; Y <= 12.8; Y += m.h5) for (let z = 0; z < 1.2; z += m.h5) { const o = m.reset(); o.c = mulc(col, 0.75); m.put(14.2, Y, 15.6 - (Y - 1.8) * 0.3 - z, 1, 0, 0); }
  for (let x = 2.4; x <= 13.8; x += 1.9) { const c = Math.round(x) % 2 ? P.nGelb : P.nRot; m.ell(x, 13, 11.6, 0.5, 0.5, 0.55, o => { o.c = c; o.e = E(c, 2.4); }); }
  // Pommes-Tüte
  m.cone(8, 6.4, 1.5, 3.7, 14.4, 7, (o, t) => { o.c = Math.floor(t / 6.283 * 8) % 2 ? P.rot : P.weiss; o.sp = 0.15; });
  m.ell(8, 6.4, 21.4, 3.5, 3.5, 0.7, o => { o.c = mulc(P.gelb, 0.85); });
  [[-1.9, -0.6, 5.2], [0, -1.6, 6.6], [1.9, -0.4, 5], [-0.9, 0.9, 4.4], [1.1, 1.3, 5.6], [-2.2, 1.4, 3.6], [0.2, 0.2, 7.2]].forEach(([dx, dy, h], i) => m.tube([8 + dx, 6.4 + dy, 20.6], [8 + dx * 1.3, 6.4 + dy * 1.3, 21.4 + h], 0.75, o => { o.c = mulc(P.gelb, 0.92 + (i % 3) * 0.07); o.e = E(P.gelb, 0.18); o.sp = 0.2; }));
  m.tube([11.6, 4, 14.4], [11.6, 4, 19], 0.6, o => { o.c = P.blech; o.sp = 0.6; o.sh = 30; }); m.smoke.push([11.6, 4, 20]);
  bitmap(m, 'x', 13.3, 4.4, 5.6, ['KKKKK', 'KYYKK', 'KKKKK', 'KWWWK', 'KKKKK', 'KWWKK'], { K: lin('#22262a'), Y: P.gelb, W: P.weiss }, 1, 0.3);
  m.tube([4.6, 14.4, 0], [4.6, 14.4, 6.4], 0.4, o => { o.c = P.blechD; o.sp = 0.5; }); m.cyl(4.6, 14.4, 2, 6.4, 7, o => { o.c = P.weiss; }, o => { o.c = P.weiss; o.sp = 0.3; });
  bin(m, 13.6, 14, col);
  m.light(8, 13, 8, 40, P.warm, 1, 'lamp'); m.light(8, 8, 23, 30, P.nGelb, 0.5, 'neon'); m.sign = { X: 8, Y: 6, Z: 21, c: 'yellow' }; m.door = [8 / 16, 15.5 / 16];
});
// --- Café mit Kaffeetasse und Sonnenschirmen ---
def('cafe', 2, 1, 90, (m, v) => {
  const wc = pick(v, [P.rosa, P.mint, lin('#f2d48a'), P.himmel]), ac = pick(v, [P.koralle, P.tuerkis, P.orange, P.rosaD]), x0 = 2, x1 = 30, y0 = 1.5, y1 = 9.5, wh = 16;
  const wall = (o, u, vv, X, Y, Z) => { mPutz(wc, 421, mulc(wc, 0.7))(o, u, vv, X, Y, Z); if (Z > 14.2) o.c = mulc(P.weiss, (Z < 15 && Math.floor(u) % 2) ? 0.8 : 0.98); };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  flat(m, x0, y0, x1, y1, wh, 1.3, rKies(P.kies2, 422), mFlat(P.weiss));
  // Tasse mit Untertasse
  m.cyl(10, 5.5, 5.6, wh + 1, wh + 1.9, o => { o.c = P.weiss; o.sp = 0.6; o.sh = 40; }, (o, X, Y) => { o.c = Math.hypot(X, Y) > 4.6 ? ac : P.weiss; o.sp = 0.6; });
  m.cyl(10, 5.5, 4.1, wh + 1.9, wh + 8.4, (o, u, vv) => { o.c = (vv > 3.8 && vv < 5.2) ? ac : P.weiss; o.sp = 0.7; o.sh = 40; o.e = E(P.weiss, 0.1); }, (o, X, Y) => { const d = Math.hypot(X, Y); o.c = d > 3.4 ? P.weiss : (Math.hypot(X - 0.8, Y + 0.6) < 1.2 ? lin('#b88858') : lin('#4a2a14')); o.sp = 0.7; });
  m.poly([[13.9, 5.5, wh + 7.4], [16.4, 5.5, wh + 7], [16.8, 5.5, wh + 4.8], [14, 5.5, wh + 3.4]], 0.7, o => { o.c = P.weiss; o.sp = 0.7; o.sh = 40; });
  m.steam.push([10, 5.5, wh + 10]);
  win(m, 'y', y1, 3.6, 2.6, 7.2, 9.4, { arch: 1, bars: 1, fr: P.weiss, light: 0.9 }); win(m, 'y', y1, 21.2, 2.6, 7.2, 9.4, { arch: 1, bars: 1, fr: P.weiss });
  door(m, 'y', y1, 13.4, 5.2, 11.6, { arch: 1, col: ac, glass: 2, fr: P.weiss });
  win(m, 'x', x1, 3.4, 3.4, 4.2, 8, { arch: 1, bars: 1, fr: P.weiss, lit: 0.5 });
  awning(m, 'x', x1, 2.6, 8.4, 13.4, 1.8, 0.9, ac, P.weiss);
  gnd(m, 1.5, y1, 30.5, 16, (o, u, vv, X, Y) => { o.c = mulc((Math.floor(X / 2) + Math.floor(Y / 2)) % 2 ? lin('#c88a64') : lin('#e0c8a0'), 0.9 + hash(Math.floor(X), Math.floor(Y), 423) * 0.12); });
  for (const [x, y] of [[6, 13.2], [25.5, 13.2]]) {
    m.cyl(x, y, 1.8, 3.6, 4.2, o => { o.c = P.weiss; }, o => { o.c = P.weiss; o.sp = 0.4; }); m.tube([x, y, 0], [x, y, 11.4], 0.35, o => { o.c = P.braunD; });
    m.cone(x, y, 4.6, 0.3, 9.4, 2.6, (o, t) => { o.c = Math.floor(t / 6.283 * 8) % 2 ? ac : P.weiss; o.sp = 0.1; });
    for (const dx of [-2.8, 2.8]) m.box(x + dx - 0.8, y - 0.2, 0, x + dx + 0.8, y + 1.4, 2.4, mFlat(P.braun), mFlat(ac));
  }
  for (const x of [11.8, 20.2]) { m.cyl(x, 11.2, 1.3, 0, 2.2, o => { o.c = P.beton; }); m.ell(x, 11.2, 3.2, 1.6, 1.6, 1.5, (o, t, p, X, Y, Z) => { const n = KORN(X * 2, Z * 2 + Y, 424); o.c = n > 0.6 ? P.rot : n > 0.45 ? P.weiss : P.laub; }); }
  m.box(15, 13.6, 0, 17.4, 14.4, 3.6, (o, u, vv) => { o.c = lin('#22302a'); if (vv > 1 && vv < 3 && Math.floor(vv * 2) % 2 && u > 0.5 && u < 2) o.c = P.weiss; });
  neon(m, [[x0 + 1, y1 + 0.6, 14], [x1, y1 + 0.6, 14]], P.nPink, 0.4);
  m.light(16, 13, 9, 46, P.warm, 0.9, 'lamp'); m.light(16, 12, 14, 36, P.nPink, 0.5, 'neon'); m.sign = { X: 10, Y: 5.5, Z: wh + 5, c: 'white' };
});
// --- Wirtshaus (Altbau) ---
def('inn', 2, 2, 100, (m, v) => {
  const wc = pick(v, [P.creme, lin('#ecd48c'), lin('#e8c0b0'), lin('#c4dcc4')]), sc = pick(v, [P.zGruen, P.braun, P.zGruen, P.scheuneD]), x0 = 3, x1 = 27, y0 = 4, y1 = 21, wh = 22;
  const wall = (o, u, vv, X, Y, Z, f) => { const L = f === 'y' ? x1 - x0 : y1 - y0; if (Z < 4.4) return stoneBlocks(o, u, vv, X, Y, 99, 441, 4, 2.2, P.stein, P.steinD); mPutz(wc, 442, wc)(o, u, vv, X, Y, Z); if ((u < 2 || u > L - 2) && Math.floor(Z / 2.2) % 2) o.c = mulc(P.weiss, 0.94); if (Z > 20.4) o.c = mulc(P.weiss, (Math.floor(u) % 2 && Z < 21.4) ? 0.78 : 0.98); };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  m.box(x0, y1, 11.4, x1 + 0.6, y1 + 0.6, 12.2, mFlat(mulc(P.weiss, 0.96))); m.box(x1, y0, 11.4, x1 + 0.6, y1 + 0.6, 12.2, mFlat(mulc(P.weiss, 0.96)));
  m.hip(x0, y0, x1, y1, wh, 11, 1.4, rTiles(pick(v, [TILES[0], TILES[0], TILES[1], TILES[2]]), 443));
  chimney80(m, 7, 8, 10.5, 11, wh + 6, wh + 17);
  m.box(12.6, 17.2, wh + 1, 17.4, 20.6, wh + 6, mPutz(wc, 444, wc)); m.roofY(12.6, 16.2, 17.4, 20.6, wh + 6, 2.6, 0.9, rTiles(TILES[0], 445), mPutz(wc, 446, wc)); win(m, 'y', 20.6, 13.5, wh + 1.8, 3, 3.4, { sill: 0 });
  door(m, 'y', y1, 12.4, 5.2, 10.4, { arch: 1, dbl: 1, col: P.braun, fr: P.stein });
  win(m, 'y', y1, 5.4, 4.6, 4.4, 5.8, { arch: 1, bars: 1, light: 0.8 }); win(m, 'y', y1, 20.2, 4.6, 4.4, 5.8, { arch: 1, bars: 1 });
  win(m, 'y', y1, 6.4, 14, 4, 5, { sh: sc, box: 1 }); win(m, 'y', y1, 19.6, 14, 4, 5, { sh: sc, box: 1, lit: 0.35 });
  disc(m, 'y', y1 + 0.3, 15, 16.4, 2.5, (o, d) => { o.c = d > 1.9 ? P.gold : lin('#1e3a2a'); if (d > 1.9) o.sp = 0.7; });
  bitmap(m, 'y', y1 + 0.5, 13.9, 15.2, ['WWW ', 'GGGH', 'GGGH'], { W: P.weiss, G: P.gold, H: P.senfD }, 0.75);
  win(m, 'x', x1, 5.2, 4.6, 4.4, 5.8, { arch: 1, bars: 1 }); win(m, 'x', x1, 15.6, 4.6, 4.4, 5.8, { arch: 1, bars: 1, lit: 0.4 });
  // Erker
  m.box(x1, 8.5, 12.2, x1 + 3, 16.5, 20.4, mPutz(wc, 447, wc)); m.hip(x1 - 1, 8.5, x1 + 3, 16.5, 20.4, 2.6, 0.5, rTiles(TILES[0], 448));
  for (let t = 0; t < 2.5; t += 0.5) m.box(x1, 9 + t, 12.2 - t - 0.5, x1 + 3 - t, 16 - t, 12.2 - t, mFlat(mulc(P.weiss, 0.9)));
  win(m, 'x', x1 + 3, 9.8, 13.8, 5.4, 5.2, { bars: 1, light: 0.7 });
  // Riesen-Bierkrug am schmiedeeisernen Ausleger
  const cx = x1 + 3.4, cy = y1 + 3.4, ir = o => { o.c = C.iron; o.sp = 0.5; };
  m.tube([x1 - 0.5, y1 - 0.5, 20], [cx + 0.6, cy + 0.6, 20], 0.45, ir); m.tube([x1, y1, 16], [cx - 1.4, cy - 1.4, 19.8], 0.3, ir); m.tube([cx, cy, 20], [cx, cy, 17.4], 0.25, ir);
  m.cyl(cx, cy, 2.2, 11.4, 16.4, (o, u, vv) => { o.c = mulc(P.gold, (vv < 0.6 || vv > 4.4) ? 0.75 : (Math.floor(u / 1.2) % 2 ? 1.08 : 0.92)); o.sp = 0.7; o.sh = 40; o.e = E(P.gold, 0.3); }, o => { o.c = P.weiss; });
  m.ell(cx, cy, 16.6, 2.5, 2.5, 1.5, (o, t, p) => { o.c = mulc(P.weiss, 0.94 + 0.06 * Math.sin(t * 5)); o.e = E(P.weiss, 0.25); o.sp = 0.3; });
  m.poly([[cx + 2.1, cy, 15.2], [cx + 3.7, cy, 14.8], [cx + 3.7, cy, 12.9], [cx + 2.1, cy, 12.5]], 0.5, o => { o.c = P.senfD; o.sp = 0.6; });
  m.light(cx, cy + 2, 15, 44, P.warm, 1, 'lamp');
  // Biergarten
  m.cyl(7, 27, 2.6, 0, 6, (o, u, vv) => { o.c = (vv > 1 && vv < 1.6) || (vv > 4.4 && vv < 5) ? C.iron2 : mulc(C.wood, Math.floor(u) % 2 ? 0.85 : 1); o.sp = 0.1; }, o => { o.c = C.wood2; });
  m.cyl(6.4, 26.6, 0.7, 6, 7.6, o => { o.c = P.gold; o.sp = 0.6; }, o => { o.c = P.weiss; });
  for (const [x, y] of [[3.4, 28], [10.6, 28.6]]) m.cyl(x, y, 1.1, 0, 3, o => { o.c = C.wood2; }, o => { o.c = C.wood; });
  bench(m, 15, 27.4, 'x', P.braun); crate(m, 21.6, 23, 0, 3.4, 2.6, 2.2, P.gelb, [P.braunD, P.zGruen]); crate(m, 21.8, 23.2, 2.2, 3.2, 2.4, 2.2, P.rot, [P.braunD, P.zGruen]);
  for (const x of [10.6, 19.4]) { m.cyl(x, y1 + 1.6, 1.2, 0, 2.4, o => { o.c = lin('#a8623a'); }); m.ell(x, y1 + 1.6, 3.4, 1.5, 1.5, 1.5, (o, t, p, X, Y, Z) => { const n = KORN(X * 2, Z * 2 + Y, 449); o.c = n > 0.6 ? P.rot : P.laub; }); }
  m.light(15, 25, 8, 40, P.warm, 0.8, 'lamp'); m.sign = { X: cx, Y: cy, Z: 14, c: 'gold' };
});
// --- Spielhalle mit Riesen-Joystick ---
def('arcade', 2, 2, 100, (m, v) => {
  const wc = pick(v, [lin('#2a3270'), lin('#4c2c72'), lin('#1c5c66'), lin('#2a2a34')]), n1 = pick(v, [P.nPink, P.nCyan, P.nGelb, P.nPink]), n2 = pick(v, [P.nCyan, P.nGelb, P.nPink, P.nGruen]), x0 = 3, x1 = 29, y0 = 4, y1 = 25, wh = 17;
  const zig = (u, vv, z) => Math.abs(vv - (z + 2 * Math.abs(((u + 300) % 6) / 3 - 1))) < 0.55;
  const wall = (o, u, vv, X, Y, Z, f) => { o.c = mulc(wc, 0.9 + hash(Math.floor(u / 4), Math.floor(vv / 4), 451) * 0.16); if (Z < 2) o.c = mulc(wc, 0.5); o.sp = 0.2; o.sh = 20; if (f === 'y') { if (zig(u, vv, 12.6)) { o.c = mixc(n1, P.weiss, 0.4); o.e = E(n1, 2.4); } else if (zig(u + 3, vv, 11)) { o.c = mixc(n2, P.weiss, 0.4); o.e = E(n2, 2); } } if (Z > 15.6) { o.c = P.schwarz; if (Math.floor(u / 1.5) % 2 === 0 && Z > 16 && Z < 16.8) { const c = Math.floor(u / 3) % 2 ? n1 : P.nGelb; o.c = c; o.e = E(c, 2.2); } } };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  flat(m, x0, y0, x1, y1, wh, 1.4, rKies(P.anthr, 452), mFlat(P.schwarz));
  // Eingang mit leuchtenden Automaten
  Q(m, 'y', y1 + 0.3, 13.6, 26.4, 0, 9.6, (o, u, vv) => { o.bias = 0.3; o.c = lin('#0c0c14'); const k = u % 4.2, i = Math.floor(u / 4.2); if (k > 0.6 && k < 3.6 && vv < 8.4) { o.c = lin('#1c2048'); if (vv > 4.6 && vv < 7.4 && k > 1 && k < 3.2) { const c = pick(i, [P.nCyan, P.nGruen, P.nPink]); const px = KORN(u * 2, vv * 2, 453 + i) > 0.45; o.c = px ? c : lin('#101830'); o.e = E(c, px ? 2 : 0.5); } if (vv > 3.2 && vv < 4.2 && k > 1 && k < 3.2) { o.c = (Math.floor(u * 2) % 2) ? P.rot : P.gelb; o.e = E(o.c, 0.8); } } });
  neon(m, [[13.4, y1 + 0.8, 0], [13.4, y1 + 0.8, 9.9], [26.6, y1 + 0.8, 9.9], [26.6, y1 + 0.8, 0]], P.nGelb, 0.4);
  m.box(13, y1, 0, 27, y1 + 2.4, 0.8, o => { o.c = lin('#7a1c3a'); }, (o, u, vv) => { o.c = (Math.floor(u / 2) + Math.floor(vv / 1.2)) % 2 ? lin('#7a1c3a') : lin('#9a2a4a'); });
  // Plakat links: Stern
  Q(m, 'y', y1 + 0.3, 4.6, 11.4, 2.4, 9.6, (o, u, vv) => { o.bias = 0.3; const e = u < 0.6 || u > 6.2 || vv < 0.6 || vv > 6.6; o.c = e ? P.chrom : lin('#14142a'); if (e) { o.sp = 0.6; return; } const dx = Math.abs(u - 3.4), dz = Math.abs(vv - 3.6); if (dx + dz < 2.6 && (dx < 0.7 || dz < 0.7 || dx + dz < 1.6)) { o.c = P.nGelb; o.e = E(P.nGelb, 1.8); } });
  // 60: Blitz (eigenes Zeichen der Spielhalle) als Neon an der Seitenwand
  bitmap(m, 'x', x1 + 0.3, 6.2, 3.4, ['      XXXX ', '     XXXX  ', '    XXXX   ', '   XXXXXXX ', '      XXX  ', '     XXX   ', '    XX     ', '   X       '], { X: { c: mixc(n2, P.weiss, 0.35), e: E(n2, 2.6) } }, 1.5);
  // Joystick auf dem Dach
  m.box(5, 8, wh + 1.4, 16, 17, wh + 4.6, (o, u, vv) => { o.c = vv < 0.6 || vv > 2.6 ? lin('#c8342c') : lin('#22222a'); o.sp = 0.4; o.sh = 30; }, (o, u, vv) => { o.c = lin('#2c2c36'); o.sp = 0.4; });
  for (const [x, y, c] of [[13.2, 10.4, P.nGelb], [13.2, 14.2, P.nCyan]]) m.cyl(x, y, 1.3, wh + 4.6, wh + 5.4, o => { o.c = c; o.e = E(c, 1.6); }, o => { o.c = mixc(c, P.weiss, 0.3); o.e = E(c, 1.8); });
  m.cyl(8.6, 12.4, 1.6, wh + 4.6, wh + 5.4, o => { o.c = P.schwarz; }, o => { o.c = lin('#34343e'); });
  m.tube([8.6, 12.4, wh + 5], [7.4, 13, wh + 13], 0.75, o => { o.c = P.chrom; o.sp = 1; o.sh = 60; });
  m.ell(7.2, 13.1, wh + 14.6, 2.5, 2.5, 2.5, o => { o.c = lin('#e8281e'); o.sp = 1; o.sh = 70; o.e = E(P.nRot, 0.7); });
  m.light(7.2, 14, wh + 15, 50, P.nRot, 0.9, 'neon'); m.light(20, y1 + 4, 7, 46, n2, 1.1, 'neon'); m.light(x1 + 5, 15, 9, 44, n2, 0.9, 'neon'); m.light(9, y1 + 3, 13, 36, n1, 0.8, 'neon');
  m.door = [20 / 16, (y1 + 4) / 16]; m.sign = { X: 7.2, Y: 13, Z: wh + 14, c: 'red' };
});
// --- Minigolf ---
def('minigolf', 3, 2, 80, (m, v) => {
  const bc = pick(v, [P.weiss, P.rot, P.senf, P.weiss]), hc = pick(v, [P.rot, P.tuerkis, P.koralle, P.blau]), felt = lin('#35a060'), felt2 = lin('#2c8c52');
  gnd(m, 0.5, 0.5, 47.5, 31.5, (o, u, vv, X, Y) => { gRasen(461)(o, u, vv, X, Y); if (fbm(X * 0.12, Y * 0.12, 462, 2) > 0.6) gKies(463)(o, u, vv, X, Y); });
  const lane = (a, b, c, d) => { ring(m, a, b, c, d, 0, 1.8, (o, u, vv) => { o.c = mulc(bc, vv < 0.5 ? 0.75 : 1); }); m.top(a + 1, b + 1, c - 1, d - 1, 0.7, (o, u, vv, X, Y) => { o.c = mulc((Math.floor((X + Y) / 3) % 2) ? felt : felt2, 0.92 + KORN(X * 2, Y * 2, 464) * 0.12); o.noH = true; }); };
  const hole = (x, y, c) => { m.top(x - 0.8, y - 0.8, x + 0.8, y + 0.8, 0.8, (o, u, vv) => { if ((u - 0.8) ** 2 + (vv - 0.8) ** 2 > 0.7) { o.skip = true; return; } o.c = C.dark; o.noH = true; }); m.tube([x, y, 0.8], [x, y, 6.6], 0.25, o => { o.c = P.weiss; }); bitmap(m, 'y', y, x + 0.2, 4.6, ['XX ', 'XXX', 'XX '], { X: c }, 0.8); };
  const ball = (x, y, c) => m.ell(x, y, 1.4, 0.7, 0.7, 0.7, o => { o.c = c; o.sp = 0.8; o.sh = 40; });
  lane(4, 4, 31, 10.5); lane(4, 14, 23, 20); lane(17, 14, 23, 29); lane(30, 16, 45, 29);
  m.top(18, 15, 22, 19.4, 0.72, (o, u, vv, X, Y) => { o.c = mulc((Math.floor((X + Y) / 3) % 2) ? felt : felt2, 0.95); o.noH = true; });
  // Windmühle
  m.cone(17, 7.2, 3.1, 2, 0.8, 9.5, (o, t, k) => { o.c = Math.floor(k * 5) % 2 ? hc : P.weiss; o.sp = 0.15; }); m.cone(17, 7.2, 2.7, 0.2, 10.3, 3, o => { o.c = mulc(hc, 0.8); });
  Q(m, 'y', 10.2, 15.8, 18.2, 0.8, 3.6, (o, u, vv) => { if (vv > 1.6 && (u - 1.2) ** 2 + (vv - 1.6) ** 2 > 1.44) { o.skip = true; return; } o.c = C.dark; o.bias = 0.4; });
  for (const a of [0.5, 2.07, 3.64, 5.21]) m.tube([17, 10.6, 9.4], [17 + Math.cos(a) * 6, 10.6, 9.4 + Math.sin(a) * 6], 0.8, o => { o.c = P.braunD; o.bias = 0.5; }); m.ell(17, 10.6, 9, 0.9, 0.6, 0.9, o => { o.c = P.braunD; o.bias = 0.6; });
  hole(28, 7.2, P.rot); ball(7, 7.2, P.weiss);
  // Looping-Bogen und Vulkan
  const arc = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; arc.push([10.5, 17 - Math.cos(a) * 2.6, 1.6 + Math.sin(a) * 3.4]); } m.poly(arc, 0.6, (o, t, k, X, Y, Z) => { o.c = Math.floor(Z * 1.2 + Y) % 2 ? P.rot : P.weiss; });
  hole(20, 26.4, P.gelb); ball(6.4, 17, P.orange);
  m.cone(37.5, 22.5, 4, 1.4, 0.8, 4.6, (o, t, k, X, Y, Z) => { o.c = mulc(mixc(C.rock2, P.braunD, hash(Math.floor(t * 4), Math.floor(k * 5), 465)), 0.9 + k * 0.2); if (k > 0.75 && hash(Math.floor(t * 6), 2, 466) > 0.5) { o.c = P.orange; o.e = E(C.fire, 1.6); } });
  m.ell(37.5, 22.5, 5.4, 1.4, 1.4, 0.6, o => { o.c = P.orange; o.e = E(C.fire, 2.6); }); m.light(37.5, 23, 7, 30, C.fire, 0.7, 'fire');
  hole(42.4, 26.4, hc); ball(32.6, 18.4, P.rosa);
  // Kassenhäuschen mit Golfball
  m.wallX(44, 3, 10, 0, 9, mVSiding(P.weiss, 467)); m.wallY(10, 34, 44, 0, 9, mVSiding(P.weiss, 468));
  win(m, 'y', 10, 36, 3.6, 6, 4.2, { bars: 0, fr: hc, light: 0.8, sill: P.holzH });
  m.hip(34, 3, 44, 10, 9, 5, 1.4, (o, u, vv) => { o.c = mulc(Math.floor(vv / 2) % 2 ? hc : P.weiss, 0.95); o.sp = 0.1; });
  m.tube([39, 6.5, 13], [39, 6.5, 16.4], 0.5, o => { o.c = P.holzH; }); m.ell(39, 6.5, 18.6, 2.6, 2.6, 2.6, (o, t, p, X, Y, Z) => { o.c = mulc(P.weiss, hash(Math.floor(X * 1.5), Math.floor(Z * 1.5 + Y), 469) > 0.8 ? 0.8 : 1); o.sp = 0.6; o.sh = 30; o.e = E(P.weiss, 0.1); });
  hedge(m, 0.8, 0.8, 33, 2.4, 3.2, 470); hedge(m, 0.8, 2.4, 2.4, 31, 3.2, 471);
  bench(m, 6, 24, 'x', hc); lampGlobe(m, 27, 26.5, 10); bin(m, 13.4, 25.5, P.zGruen);
  m.door = [39 / 16, 12.5 / 16]; m.sign = { X: 39, Y: 6.5, Z: 18.6, c: 'white' };
});
// --- Tankstelle ---
def('gas', 2, 2, 100, (m, v) => {
  const c1 = pick(v, [P.rot, P.blau, P.gruen, P.orange]), c2 = pick(v, [P.gelb, P.weiss, P.gelb, P.weiss]);
  gnd(m, 0.5, 0.5, 31.5, 31.5, (o, u, vv, X, Y) => { gBeton(481)(o, u, vv, X, Y); if (fbm(X * 0.15, Y * 0.2, 482, 2) > 0.7) o.c = mulc(o.c, 0.7); });
  const wall = (o, u, vv, X, Y, Z) => { mPutz(P.weiss, 483, P.betonD)(o, u, vv, X, Y, Z); if (Z > 9.6) o.c = Z > 10.2 && Z < 11 ? c2 : c1; };
  m.wallX(29, 2.5, 11, 0, 12, wall); m.wallY(11, 3, 29, 0, 12, wall);
  m.top(3, 2.5, 29, 11, 12, (o, u, vv, X, Y) => { const e = u < 1 || vv < 1 || u > 25 || vv > 7.5; o.c = e ? c1 : mulc(P.kies2, 0.85 + KORN(X * 2, Y * 2, 484) * 0.25); });
  win(m, 'y', 11, 4.6, 2.4, 13, 6.4, { bars: 1, fr: P.blech, glow: P.kalt, inner: items([P.rot, P.gelb, P.blau, P.weiss, P.gruen, P.orange]) });
  door(m, 'y', 11, 20.4, 5, 9.2, { col: P.blech, fr: P.chrom, glass: 2, glow: P.kalt, step: 0 });
  // Dach über den Zapfsäulen
  for (const x of [10, 22]) m.box(x, 19, 0, x + 2, 21, 17, mFlat(P.weiss), mFlat(P.weiss));
  m.box(5, 13, 17, 29, 27, 19.8, (o, u, vv) => { o.c = vv > 0.9 && vv < 1.9 ? c2 : c1; o.sp = 0.3; if (vv < 0.5) { o.c = P.weiss; o.e = E(P.kalt, 1.2); } }, (o, u, vv, X, Y) => { const e = u < 1 || vv < 1 || u > 23 || vv > 13; o.c = e ? c1 : mulc(P.weiss, 0.86 + hash(Math.floor(X), Math.floor(Y), 485) * 0.1); });
  disc(m, 'y', 27.3, 17, 18.4, 1.7, (o, d) => { o.c = d > 1.2 ? P.weiss : c2; o.e = E(o.c, 0.5); });
  m.box(8, 18.4, 0, 26, 21.6, 1, mFlat(P.betonD), mFlat(P.beton));
  for (const x of [13.6, 18]) {
    m.box(x, 19, 1, x + 2.6, 21, 9, (o, u, vv, X, Y, Z, f) => { o.c = vv < 3.6 ? c1 : P.weiss; o.sp = 0.4; o.sh = 30; if (f === 'y' && vv > 4.6 && vv < 6.8 && u > 0.5 && u < 2.1) { o.c = lin('#10201a'); if (Math.floor(u * 2) % 2 && Math.floor(vv * 2) % 2) { o.c = P.nGruen; o.e = E(P.nGruen, 1.4); } } }, mFlat(P.chrom));
    m.box(x + 0.3, 19.3, 9, x + 2.3, 20.7, 10.6, o => { o.c = c2; o.e = E(c2, 0.9); }, o => { o.c = c2; });
    m.poly([[x + 2.7, 20.6, 7], [x + 3.6, 21.6, 4.4], [x + 3.2, 21.4, 2], [x + 2.7, 21, 4.6]], 0.3, o => { o.c = P.schwarz; });
  }
  // Preis-Mast (vorne links, verdeckt nichts)
  for (const y of [23.6, 29.4]) m.tube([3.6, y, 0], [3.6, y, 11], 0.45, o => { o.c = P.blech; o.sp = 0.5; });
  m.box(2.7, 22.5, 10.6, 4.5, 30.5, 26, mFlat(P.weiss), mFlat(P.blech));
  bitmap(m, 'x', 4.65, 22.5, 10.6, ['aaaaaaaa', 'aabbbbaa', 'abbwwbba', 'abwwwwba', 'abwwwwba', 'abbwwbba', 'aabbbbaa', 'aaaaaaaa', 'kkkkkkkk', 'kyykyyyk', 'kkkkkkkk', 'kyykyyyk', 'kkkkkkkk', 'kyykyyyk', 'kkkkkkkk'], { a: { c: c1, e: E(c1, 0.6) }, b: { c: c2, e: E(c2, 0.8) }, w: { c: P.weiss, e: E(P.weiss, 0.8) }, k: lin('#101014'), y: { c: P.nGelb, e: E(P.nGelb, 1.6) } }, 1, 0.3);
  // Reifenstapel, Ölregal, Eimer
  for (let k = 0; k < 3; k++) m.cyl(26.4, 14.6, 2.1, k * 1.6, k * 1.6 + 1.5, o => { o.c = lin('#22242a'); }, (o, X, Y) => { o.c = Math.hypot(X, Y) < 1 ? C.dark : lin('#2c2e36'); });
  for (let k = 0; k < 4; k++) m.cyl(5 + k * 1.4, 12.2, 0.6, 0, 2 + (k % 2), o => { o.c = pick(k, [c1, c2, P.blau, P.rot]); o.sp = 0.6; }, o => { o.c = P.chrom; });
  bin(m, 27.5, 24.5, c1); m.cyl(24, 23.4, 1, 0, 1.6, o => { o.c = P.blau; }, o => { o.c = C.water2; o.sp = 0.9; });
  m.light(12, 22, 15, 60, P.kalt, 1.1, 'lamp'); m.light(22, 22, 15, 60, P.kalt, 1.1, 'lamp'); m.light(7, 26.5, 19, 36, c2, 0.6, 'neon'); m.light(12, 13, 7, 34, P.kalt, 0.6, 'win');
  m.sign = { X: 4.6, Y: 26.5, Z: 22, c: 'yellow' };
});
// --- Waschsalon ---
def('laundry', 1, 1, 80, (m, v) => {
  const col = pick(v, [P.mintD, lin('#5a9cc8'), P.rosaD, P.senf]), x0 = 2, x1 = 14, y0 = 2.5, y1 = 11.5, wh = 14;
  const cd = mulc(col, 0.92), wall = (o, u, vv, X, Y, Z) => { if (Z > 11.6) { o.c = P.weiss; return; } if (Z < 2) { o.c = mulc(cd, 0.6); return; } const e = (u % 3) < 0.5 || (vv % 3) < 0.5; o.c = mulc((Math.floor(u / 3) + Math.floor(vv / 3)) % 2 ? cd : mixc(cd, P.weiss, 0.22), e ? 0.86 : 1); o.sp = 0.4; o.sh = 30; };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  flat(m, x0, y0, x1, y1, wh, 1.2, rKies(P.kies2, 491), mFlat(P.weiss));
  win(m, 'y', y1, 2.8, 1.8, 7.4, 8.4, { bars: 0, fr: P.chrom, glow: P.kalt, sill: 0, inner: (o, u, vv) => { const k = u % 3.4, d = Math.hypot(k - 1.9, vv - 3); if (vv < 5.6 && k > 0.5) { o.c = P.weiss; o.e = E(P.weiss, 0.35); o.sp = 0.5; if (d < 1.2) { o.c = lin('#2a6ab0'); o.e = E(P.nCyan, 0.9 + 0.5 * Math.sin(k * 4 + vv * 3)); } else if (d < 1.6) { o.c = P.blechD; o.e = null; } if (vv > 4.6 && vv < 5.2 && k > 2.4) { o.c = P.rot; o.e = E(P.nRot, 1); } } } });
  door(m, 'y', y1, 10.4, 3.2, 10, { col: P.blech, fr: P.chrom, glass: 2, glow: P.kalt, step: 0 });
  // Bullauge als Dachschild
  for (const x of [5, 11]) m.tube([x, 8, wh], [x, 8, wh + 2.4], 0.4, o => { o.c = P.blechD; });
  for (let an = 0; an < 6.283; an += 0.08) for (let d = 0; d <= 2; d += m.h5) { const o = m.reset(); o.c = P.anthr; o.sp = 0.8; o.sh = 40; const c = Math.cos(an), s = Math.sin(an); m.put(8 + c * 5, 9 - d, wh + 7 + s * 5, c, 0, s); }
  disc(m, 'y', 9, 8, wh + 7, 5, (o, d, an, du, dv) => { if (d > 3.9) { o.c = d > 4.5 ? P.anthr : P.chrom; o.sp = 0.9; o.sh = 50; return; } const w = dv < Math.sin(du * 1.3) * 0.7 - 0.3; o.c = w ? lin('#1e5eb0') : lin('#7ec4e8'); o.e = E(w ? P.nBlau : P.nCyan, w ? 0.5 : 0.3); o.sp = 0.9; if (!w && (du + 1.2) ** 2 + (dv - 1.8) ** 2 < 0.6) { o.c = P.weiss; o.e = E(P.weiss, 1.2); } });
  for (const [x, z, r] of [[14, wh + 10, 1.3], [13, wh + 14, 0.9], [2.6, wh + 12.5, 1], [4, wh + 15.5, 0.7]]) m.ell(x, 9, z, r, r, r, o => { o.c = lin('#d8f0fa'); o.sp = 1; o.sh = 80; o.e = E(P.nCyan, 0.5); });
  m.cyl(x1 + 0.6, 6, 0.9, 8.6, 9.6, o => { o.c = P.blech; o.sp = 0.6; }, o => { o.c = C.dark; }); m.steam.push([x1 + 1.5, 6, 10.5]);
  m.cyl(4.4, 13.8, 1.7, 0, 2.6, (o, u, vv) => { o.c = mulc(P.senf, (Math.floor(u * 1.5) + Math.floor(vv * 1.5)) % 2 ? 0.8 : 1); }, o => { o.c = P.senfD; }); m.ell(4.2, 13.6, 3, 1.4, 1.3, 0.9, (o, t) => { o.c = Math.floor(t * 1.2) % 2 ? P.weiss : P.rosa; });
  m.light(8, 14, 6, 34, P.kalt, 0.5, 'lamp'); m.light(8, 11, wh + 8, 30, P.nCyan, 0.45, 'neon'); m.sign = { X: 8, Y: 9, Z: wh + 7, c: 'cyan' };
});
// --- Rathaus (Altbau, Startgebäude) ---
function clock(m, f, pl, ca, cz, r) { disc(m, f, pl, ca, cz, r, (o, d, an, du, dv) => { if (d > r - 0.7) { o.c = P.gold; o.sp = 0.8; o.sh = 40; return; } o.c = P.weiss; o.e = E(P.warm, 0.7); const seg = (ex, ez) => { const t = clamp((du * ex + dv * ez) / (ex * ex + ez * ez), 0, 1); return Math.hypot(du - ex * t, dv - ez * t) < 0.42; }; if (seg(-1.2, 1.2) || seg(1.5, 1.9) || d < 0.5 || (d > r - 1.5 && (Math.abs(du) < 0.35 || Math.abs(dv) < 0.35))) { o.c = P.schwarz; o.e = null; } }); }
def('townhall', 3, 3, 140, (m, v) => {
  const wc = pick(v, [lin('#e6c468'), lin('#e4d8ba'), lin('#dc9c8c'), lin('#9cc8ac')]), ts = pick(v, [TILES[0], TILES[2], TILES[1], TILES[0]]), x0 = 5, x1 = 43, y0 = 5, y1 = 33, wh = 29;
  const wall = (L) => (o, u, vv, X, Y, Z) => {
    if (Z < 14) { stoneBlocks(o, u, vv, X, Y, 99, 501, 5, 2.4, P.stein, mulc(P.stein, 0.9)); return; }
    mPutz(wc, 502, wc)(o, u, vv, X, Y, Z);
    if (Z < 15.4) o.c = mulc(P.weiss, 0.97);
    if ((u < 2.4 || u > L - 2.4) && Math.floor(Z / 2.4) % 2) o.c = mulc(P.weiss, 0.95);
    if (Z > 26.6) o.c = mulc(P.weiss, (Z < 27.6 && Math.floor(u) % 2) ? 0.76 : 0.98);
  };
  m.wallX(x1, y0, y1, 0, wh, wall(y1 - y0)); m.wallY(y1, x0, x1, 0, wh, wall(x1 - x0));
  m.box(x0, y1, 14, x1 + 0.8, y1 + 0.8, 15.2, mFlat(mulc(P.weiss, 0.97))); m.box(x1, y0, 14, x1 + 0.8, y1 + 0.8, 15.2, mFlat(mulc(P.weiss, 0.97)));
  m.hip(x0, y0, x1, y1, wh, 10, 1.8, rTiles(ts, 503));
  for (const [cx, cy] of [[12, 12], [36, 12]]) chimney80(m, cx - 1.5, cy - 1.5, cx + 1.5, cy + 1.5, wh + 5, wh + 15);
  const wins = (f, pl, a) => { win(m, f, pl, a, 4.4, 4, 7, { arch: 1, bars: 1, fr: P.weiss, lit: (a * 7 % 3) ? 1 : 0.3 }); win(m, f, pl, a, 17.6, 4, 6.6, { bars: 2, fr: P.weiss, sill: P.weiss, lit: (a * 5 % 4) ? 1 : 0.3 }); Q(m, f, pl + 0.7, a - 0.7, a + 4.7, 24.6, 25.4, o => { o.c = P.weiss; o.bias = 0.4; }); };
  for (const a of [8, 13.6, 30.4, 36]) wins('y', y1, a);
  for (const a of [8, 14.5, 21, 27.5]) wins('x', x1, a);
  // Mittelbau mit Uhrturm
  const tx0 = 19.5, tx1 = 28.5, ty1 = 37;
  const tw = (o, u, vv, X, Y, Z, f) => { const L = f === 'y' ? tx1 - tx0 : 9; if (Z < 14) { stoneBlocks(o, u, vv, X, Y, 99, 504, 4.5, 2.4, P.stein, mulc(P.stein, 0.9)); return; } mPutz(wc, 505, wc)(o, u, vv, X, Y, Z); if (u < 1.3 || u > L - 1.3 || (Z > 28 && Z < 30) || Z < 15.4) o.c = mulc(P.weiss, 0.96); };
  m.wallX(tx1, 28, ty1, 0, 47, tw); m.wallY(ty1, tx0, tx1, 0, 47, tw);
  m.box(tx0 - 1, 27, 47, tx1 + 1, ty1 + 1, 48.6, (o, u, vv) => { o.c = mulc(P.weiss, (Math.floor(u) % 2 && vv < 0.9) ? 0.76 : 0.98); }, mFlat(P.weiss));
  m.hip(tx0, 28, tx1, ty1, 48.6, 10, 0.9, (o, u, vv) => { o.c = mulc(mixc(P.kupfer, P.kupferD, hash(Math.floor(vv / 1.5), Math.floor(u / 2), 506)), (vv % 1.5) < 0.5 ? 0.78 : 1); o.sp = 0.35; o.sh = 20; });
  m.tube([24, 32.5, 57], [24, 32.5, 70], 0.4, o => { o.c = P.gold; o.sp = 0.8; }); m.ell(24, 32.5, 59.4, 1.2, 1.2, 1.2, o => { o.c = P.gold; o.sp = 1; o.sh = 60; });
  bitmap(m, 'y', 32.5, 24.4, 64.4, ['TTTTTTTT ', 'TTTGGTTTT', 'TTGGGGTT ', 'CCGGGGCCC', 'CCCGGCCC ', 'CCCCCCCCC'], { T: P.tuerkis, C: P.creme, G: P.gold }, 0.9);
  clock(m, 'y', ty1 + 0.3, 24, 40.6, 3.5); clock(m, 'x', tx1 + 0.3, 32.5, 40.6, 3.5);
  win(m, 'y', ty1, 22.4, 31, 3.2, 4.4, { arch: 1, bars: 0, lit: 0.3, sill: 0 });
  door(m, 'y', ty1, 21, 6, 12, { arch: 1, dbl: 1, col: P.braun, fr: P.weiss, step: 0 });
  m.box(18.6, ty1, 0, 29.4, ty1 + 4.6, 1, mFlat(P.steinD), mFlat(P.stein)); m.box(19.6, ty1, 1, 28.4, ty1 + 3.4, 2, mFlat(P.steinD), mFlat(P.stein));
  for (const x of [20.4, 27.6]) { m.cyl(x, ty1 + 2.6, 0.8, 2, 14.4, o => { o.c = P.weiss; o.sp = 0.15; }); m.cyl(x, ty1 + 2.6, 1.1, 13.6, 14.4, o => { o.c = P.weiss; }); }
  m.box(19.4, ty1, 14.4, 28.6, ty1 + 3.6, 15.3, mFlat(mulc(P.weiss, 0.92)), mFlat(P.stein));
  m.wallY(ty1 + 3.6, 19.4, 28.6, 15.3, 18.2, (o, u, vv) => { if (vv < 2.2 && vv > 0.4 && (u % 1.5) > 0.8) { o.skip = true; return; } o.c = mulc(P.weiss, 0.95); }); m.wallX(28.6, ty1, ty1 + 3.6, 15.3, 18.2, (o, u, vv) => { if (vv < 2.2 && vv > 0.4 && (u % 1.5) > 0.8) { o.skip = true; return; } o.c = mulc(P.weiss, 0.92); });
  win(m, 'y', ty1, 22, 15.8, 4, 8.6, { arch: 1, bars: 1, sill: 0, light: 0.8 });
  bitmap(m, 'y', ty1 + 0.4, 22.5, 25.6, ['GGGGGG', 'GTTTTG', 'GTGGTG', ' GTTG ', '  GG  '], { G: { c: P.gold, sp: 0.7 }, T: P.tuerkis }, 0.5);
  // Vorplatz
  lampGlobe(m, 16.4, ty1 + 3.4, 10); lampGlobe(m, 31.6, ty1 + 3.4, 10);
  for (const x of [8.6, 15, 33, 39.4]) { m.cyl(x, y1 + 2.2, 1.4, 0, 2.4, o => { o.c = P.stein; }); m.ell(x, y1 + 2.2, 3.6, 1.8, 1.8, 1.7, (o, t, p, X, Y, Z) => { const n = KORN(X * 2, Z * 2 + Y, 507); o.c = n > 0.62 ? pick(Math.floor(x), [P.rot, P.gelb, P.rosa, P.weiss]) : P.laub; }); }
  bench(m, 34, y1 + 5, 'x', P.zGruen);
  for (const x of [7.4, 12.6]) m.tube([x, y1 + 7, 0], [x, y1 + 7, 7], 0.4, o => { o.c = P.braunD; });
  Q(m, 'y', y1 + 7, 7, 13, 2.8, 7.4, (o, u, vv) => { const e = u < 0.6 || u > 5.4 || vv < 0.6 || vv > 4; o.c = e ? P.braun : lin('#3a5a44'); if (!e && ((u > 1 && u < 2.6 && vv > 1.2 && vv < 3.4) || (u > 3.2 && u < 4.8 && vv > 1.8 && vv < 3.6))) o.c = P.weiss; });
  m.light(24, ty1 + 5, 8, 50, P.warm, 0.9, 'lamp'); m.light(24, ty1 + 6, 41, 44, P.warm, 0.7, 'lamp'); m.light(x1 + 6, 19, 9, 46, P.warm, 0.5, 'lamp');
  m.door = [24 / 16, (ty1 + 6) / 16]; m.sign = { X: 24, Y: ty1, Z: 40.6, c: 'warm' };
});
// --- Park mit Springbrunnen ---
def('park', 2, 2, 80, (m, v) => {
  const tc = pick(v, [[P.laub, P.laub2, P.laubH], [P.rosaD, P.rosa, P.weiss], [P.orange, P.senf, lin('#f0c450')], [P.hecke, P.laub, P.laub2]]);
  gnd(m, 0, 0, 32, 32, (o, u, vv, X, Y) => { gRasen(511)(o, u, vv, X, Y); const d = Math.hypot(X - 16, Y - 16); if ((d > 6 && d < 9) || ((Math.abs(X - 16) < 1.8 || Math.abs(Y - 16) < 1.8) && d > 6)) gKies(512)(o, u, vv, X, Y); });
  m.cyl(16, 16, 5, 0, 2.2, (o, u, vv, X, Y, Z) => stoneBlocks(o, u, vv, X, Y, 99, 513, 3, 1.1, P.stein, P.steinD), (o, X, Y) => { const d = Math.hypot(X, Y); if (d > 4) { o.c = P.stein; return; } o.c = mixc(lin('#3a8ab0'), lin('#2a6a94'), d / 4); { const nt = NT(); if (nt) nt.becken(o, X, Y, 4, lin('#2a6a94'), lin('#5aa6c4')); } o.sp = 1; o.sh = 120; o.wet = 1; o.e = E(P.nCyan, 0.12); });
  m.cyl(16, 16, 0.9, 2, 6.4, o => { o.c = P.stein; }); m.cyl(16, 16, 2.4, 6.4, 7.2, o => { o.c = P.steinD; }, (o, X, Y) => { o.c = Math.hypot(X, Y) < 1.9 ? lin('#3a8ab0') : P.stein; o.sp = 0.9; });
  for (let k = 0; k < 6; k++) { const a = k * 1.047 + 0.4; for (let t = 0.1; t <= 1; t += 0.3) { const r = 0.4 + t * 3.2, z = 7.4 + 3.4 * t * (1 - t) * 4 * 0.5 - t * 5; m.ell(16 + Math.cos(a) * r, 16 + Math.sin(a) * r, z + 1, 0.35, 0.35, 0.35, o => { o.c = lin('#bfe2f2'); o.e = E(P.kalt, 0.15); o.sp = 1; }); } }
  m.ell(16, 16, 8.6, 0.6, 0.6, 1.3, o => { o.c = lin('#bfe2f2'); o.e = E(P.kalt, 0.15); });
  tree(m, 6, 6, 1, tc[0], tc[1], tc[2], 514); tree(m, 26.5, 7, 0.82, tc[0], tc[1], tc[2], 515);
  for (const [bx, by] of [[6.5, 25.5], [25.5, 25.5]]) {
    m.top(bx - 3.6, by - 3.6, bx + 3.6, by + 3.6, 0.6, (o, u, vv) => { const d = Math.hypot(u - 3.6, vv - 3.6); if (d > 3.6) { o.skip = true; return; } o.c = d > 3 ? P.stein : mulc(C.soil, 0.9); o.noH = true; });
    for (let k = 0; k < 12; k++) { const a = k * 2.4, rr = 0.5 + (k % 4) * 0.62, col = pick(k + v, [P.rot, P.gelb, P.weiss, P.rosa, P.flieder]); m.ell(bx + Math.cos(a) * rr, by + Math.sin(a) * rr, 1.8, 0.8, 0.8, 0.7, (o, t, p) => { o.c = p < 1.3 ? col : P.laub2; o.sp = 0.15; }); }
  }
  bench(m, 12.5, 25, 'x', P.zGruen); bench(m, 24.5, 12.5, 'y', P.zGruen);
  lampGlobe(m, 27.5, 19, 11); bin(m, 9.6, 21.4, P.zGruen);
  for (const [x, y] of [[12, 13], [13.4, 11.4]]) { m.ell(x, y, 0.8, 0.9, 0.7, 0.7, o => { o.c = lin('#8a90a0'); }); m.ell(x + 0.6, y + 0.5, 1.4, 0.45, 0.45, 0.45, o => { o.c = lin('#6a7080'); }); }
  m.door = [1, 2.1];
});
// --- Friedhof mit Kapelle und Gruft ---
def('cemetery', 3, 3, 110, (m, v) => {
  gnd(m, 0.5, 0.5, 47.5, 47.5, (o, u, vv, X, Y) => { const g = fbm(X * 0.1, Y * 0.1, 521, 2); o.c = mulc(g > 0.5 ? C.g3 : C.g2, 0.8 + KORN(X * 2, Y * 2, 522) * 0.4); if ((Math.abs(X - 24) < 2.4 && Y > 17) || (Math.abs(Y - 31) < 1.8 && X > 5 && X < 43)) gKies(523)(o, u, vv, X, Y); });
  const st = (o, u, vv, X, Y, Z) => stoneBlocks(o, u, vv, X, Y, Z, 524, 5, 2.2, C.crypt, C.crypt2);
  m.box(1, 1, 0, 47, 2.4, 6, st, (o) => { o.c = C.crypt2; }); m.box(1, 2.4, 0, 2.4, 47, 6, st, (o) => { o.c = C.crypt2; });
  fence(m, [[2, 46.4], [19, 46.4]], 6, C.iron2, 2); fence(m, [[29, 46.4], [46.4, 46.4], [46.4, 2]], 6, C.iron2, 2);
  for (const x of [19.6, 28.4]) { m.box(x - 1.2, 45.2, 0, x + 1.2, 47.6, 9.5, st, o => { o.c = C.crypt; }); m.ell(x, 46.4, 10.6, 1.2, 1.2, 1.2, o => { o.c = C.crypt; }); }
  const arc = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; arc.push([24 - Math.cos(a) * 4.4, 46.4, 9.5 + Math.sin(a) * 4]); } m.poly(arc, 0.4, o => { o.c = C.iron; o.sp = 0.4; });
  m.tube([24, 46.4, 13.5], [24, 46.4, 17], 0.35, o => { o.c = C.iron; }); m.tube([22.8, 46.4, 15.8], [25.2, 46.4, 15.8], 0.35, o => { o.c = C.iron; });
  // Kapelle
  const cw = mPutz(pick(v, [lin('#d8d2c2'), P.creme, lin('#c8ccd0'), lin('#dcd0b8')]), 525, C.crypt2);
  m.wallX(20, 5, 17, 0, 14, cw); m.wallY(17, 6, 20, 0, 14, cw);
  m.roofY(6, 5, 20, 17, 14, 9, 1.5, rTiles(pick(v, [TILES[2], TILES[0], TILES[2], TILES[1]]), 526), cw);
  door(m, 'y', 17, 10.4, 5.2, 9.6, { arch: 1, dbl: 1, col: P.braunD, fr: C.crypt });
  disc(m, 'y', 17.3, 13, 15.8, 2.2, (o, d, an) => { if (d > 1.6) { o.c = C.crypt; return; } const c = pick(Math.floor((an + 3.2) * 1.3), [P.nLila, P.nBlau, P.nGelb, P.nRot]); o.c = mulc(c, 0.5); o.e = E(c, 0.9); o.sp = 0.6; });
  for (const y of [7.4, 12.4]) win(m, 'x', 20, y, 4, 2.4, 7, { arch: 1, bars: 0, fr: C.crypt, glow: P.nLila, lit: 0.8, sill: 0 });
  m.box(11.2, 12.6, 20, 14.8, 16.2, 29, cw, o => { o.c = C.crypt2; }); Q(m, 'y', 16.5, 12, 14, 24, 27.4, (o, u, vv) => { o.bias = 0.3; o.c = C.dark; if (Math.hypot(u - 1, vv - 1.3) < 0.9) { o.c = P.gold; o.sp = 0.8; } });
  m.hip(11.2, 12.6, 14.8, 16.2, 29, 5.4, 0.8, rTiles(TILES[2], 527));
  m.tube([13, 14.4, 34], [13, 14.4, 39.4], 0.35, o => { o.c = P.gold; o.sp = 0.8; }); m.tube([11.4, 14.4, 37.4], [14.6, 14.4, 37.4], 0.35, o => { o.c = P.gold; o.sp = 0.8; });
  // Gruft
  m.box(31, 5, 0, 43, 16, 1.6, st); m.wallX(42, 6, 15, 1.6, 11, st); m.wallY(15, 32, 42, 1.6, 11, st);
  m.box(31.4, 5.4, 11, 42.6, 15.6, 12.4, st, (o, u, vv, X, Y) => { o.c = vary(C.crypt2, X, Y, 528, 0.2); if (fbm(X * 0.2, Y * 0.2, 529, 2) > 0.55) o.c = mixc(o.c, C.moss, 0.6); }); m.box(33, 7, 12.4, 41, 14, 13.6, st, (o) => { o.c = C.crypt2; });
  Q(m, 'y', 15.3, 34.6, 39.4, 1.6, 9, (o, u, vv) => { const c = 2.4, inA = vv < 5 || (u - c) ** 2 + (vv - 5) ** 2 < c * c; if (!inA) { o.skip = true; return; } o.bias = 0.3; o.c = C.dark; const g = Math.max(0, 1 - Math.abs(u - c) / 2.4) * Math.max(0, 1 - vv / 7); o.e = E(C.teal, g * 1.2); });
  for (const x of [33.4, 40.6]) m.cyl(x, 15.8, 0.8, 1.6, 11, o => { o.c = C.crypt; });
  m.light(37, 18, 4, 30, C.teal, 0.9, 'crypt');
  // Gräber
  const stone = lin('#9a978e');
  const grave = (x, y, kind, k) => {
    m.ell(x, y + 3, 0, 2.2, 3, 1.1, (o, t, p, X, Y) => { o.c = mulc(fbm(X * 0.5, Y * 0.5, 530 + k, 2) > 0.5 ? C.g2 : C.soil, 0.85 + KORN(X * 2, Y * 2, 531) * 0.3); o.noH = true; }, null, 0);
    const sm = (o, u, vv, X, Y, Z) => { o.c = vary(mulc(stone, 0.9 + (k % 3) * 0.08), u, vv, 532 + k, 0.2); if (fbm(X * 0.3 + k, Z * 0.3, 533, 2) > 0.6) o.c = mixc(o.c, C.moss, 0.6); };
    if (kind === 0) { m.box(x - 1.8, y - 0.6, 0, x + 1.8, y + 0.6, 4.6, sm); m.ell(x, y, 4.6, 1.8, 0.6, 1.8, (o, t, p, X, Y, Z) => sm(o, X, Z, X, Y, Z), null, 4.6); }
    else if (kind === 1) { m.box(x - 0.6, y - 0.5, 0, x + 0.6, y + 0.5, 7, sm); m.box(x - 2, y - 0.5, 4, x + 2, y + 0.5, 5.2, sm); }
    else { m.box(x - 1.4, y - 1, 0, x + 1.4, y + 1, 1.6, sm); m.cone(x, y, 1.1, 0.5, 1.6, 6.4, (o, t, kk, X, Y, Z) => sm(o, t * 3, Z, X, Y, Z)); }
    if (k % 3 === 0) { m.cyl(x + 1.4, y + 1.6, 0.5, 0, 1.6, o => { o.c = P.rot; o.e = E(P.nRot, 1.6); }); }
    if (k % 2 === 1) m.ell(x - 1.2, y + 1.6, 0.9, 0.9, 0.9, 0.8, (o, t, p) => { o.c = p < 1.3 ? pick(k, [P.weiss, P.gelb, P.flieder, P.rosa]) : P.laub; });
  };
  let k = v;
  for (const y of [22, 36]) for (const x of [7, 13.5, 30.5, 36.5, 42.5]) { if (y === 22 && x > 40) { k++; continue; } grave(x, y + (k % 2), (k * 7 + v) % 3, k); k++; }
  // toter Baum mit Rabe
  const bark = (o, t, kk, X, Y, Z) => { const nt = NT(); if (nt) { bild(o, X, Y, Z); return nt.borke(o, SX, SY, MK, C.bark2, 141, 1.15); } o.c = mulc(C.bark2, 0.8 + hash(Math.floor(t * 3), Math.floor(kk * 10), 141) * 0.5); };
  m.rod([40.5, 27, 0], [41, 27, 15], 1.2, bark); m.rod([40.8, 27, 8], [44.5, 25, 15], 0.55, bark); m.rod([40.8, 27, 10], [37, 28.5, 17], 0.55, bark); m.rod([41, 27, 13], [42.5, 30, 20], 0.45, bark);
  m.ell(37.2, 28.5, 18, 1.1, 0.8, 0.9, o => { o.c = lin('#15151c'); o.sp = 0.5; }); m.ell(37.8, 29.2, 18.7, 0.6, 0.6, 0.6, o => { o.c = lin('#15151c'); });
  m.light(13, 20, 7, 30, P.nLila, 0.5, 'win'); m.fogE.push([24, 30, 3]);
  m.door = [24 / 16, 48.5 / 16];
});
// --- Polizei (80er-Neubau) ---
def('police', 2, 2, 120, (m, v) => {
  const k1 = pick(v, [P.klinker, P.klinkerG, P.zBraun, P.betonD]), k2 = pick(v, [P.klinker2, P.klinkerG2, P.zBraun2, P.beton]), x0 = 3, x1 = 29, y0 = 4, y1 = 23, wh = 21;
  const wall = (o, u, vv, X, Y, Z) => { if (Z < 10.4) mKlinker(k1, k2, 541)(o, u, vv); else mWasch(P.beton, 542)(o, u, vv); if (Z >= 10.4 && Z < 12.2) { o.c = Z > 11 && Z < 11.5 ? P.weiss : P.blau; o.sp = 0.3; } };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  flat(m, x0, y0, x1, y1, wh, 1.5, rKies(P.kies2, 543), mFlat(P.betonD));
  const band = (o, u, vv) => { o.bias = 0.2; const e = vv < 0.7 || vv > 4.3 || (u % 3.6) < 0.7; if (e) { o.c = P.blechD; o.sp = 0.5; return; } o.c = P.glas; o.sp = 0.9; o.sh = 60; const lit = hash(Math.floor(u / 3.6), 3, 544) > 0.35; o.e = E(P.kalt, lit ? 0.9 : 0.15); };
  Q(m, 'y', y1 + 0.25, 4.4, 27.6, 13.4, 18.4, band); Q(m, 'x', x1 + 0.25, 5.4, 21.6, 13.4, 18.4, band);
  door(m, 'y', y1, 13, 6, 10, { col: P.blau, fr: P.chrom, glass: 2, dbl: 1, glow: P.kalt, stepC: P.beton });
  m.box(11.6, y1, 10.4, 20.4, y1 + 3.6, 11.4, mFlat(P.betonD), mFlat(P.beton));
  m.box(12.6, y1 + 2.2, 11.4, 19.4, y1 + 3.4, 15.6, o => { o.c = P.blau; o.e = E(P.nBlau, 0.9); }, o => { o.c = P.blau; });
  bitmap(m, 'y', y1 + 3.55, 13.9, 11.7, ['  W  ', 'WWWWW', ' WWW ', ' WWW ', 'W   W'], { W: { c: P.weiss, e: E(P.weiss, 1.4) } }, 0.75);
  win(m, 'y', y1, 5, 3.8, 5.4, 5, { bars: 1, fr: P.blechD, glow: P.kalt });
  win(m, 'y', y1, 22.4, 5.6, 4.6, 3.4, { bars: 0, fr: P.betonD, lit: 0.25 }); Q(m, 'y', y1 + 0.6, 22.4, 27, 5.6, 9, (o, u) => { if ((u % 1.2) >= 0.5) { o.skip = true; return; } o.c = C.iron; o.bias = 0.4; });
  Q(m, 'y', y1 + 0.3, 20.2, 21.8, 4.4, 8, (o, u, vv) => { o.bias = 0.3; o.c = P.creme; if (Math.hypot(u - 0.8, vv - 2.2) < 0.7 || (vv < 1.4 && vv > 0.4)) o.c = P.schwarz; });
  // Garagentor für später
  Q(m, 'x', x1 + 0.3, 5.6, 15.6, 0, 9.4, (o, u, vv) => { o.bias = 0.3; const e = u < 0.6 || u > 9.4 || vv > 8.8; o.c = e ? P.betonD : mulc(P.weiss, (vv % 1.5) < 0.5 ? 0.78 : 0.96); if (!e && vv > 3.6 && vv < 5.2) o.c = mulc(P.blau, (vv % 1.5) < 0.5 ? 0.8 : 1); o.sp = 0.3; });
  win(m, 'x', x1, 17.4, 4, 4, 5, { bars: 1, fr: P.blechD, glow: P.kalt, lit: 0.4 });
  // Funkmast, Blaulicht
  const mt = o => { o.c = P.blech; o.sp = 0.6; o.sh = 30; };
  m.tube([8, 8, wh], [8, 8, wh + 22], 0.45, mt); for (let z = 4; z < 20; z += 4) { m.tube([6.6, 8, wh + z], [9.4, 8, wh + z + 2], 0.25, mt); m.tube([9.4, 8, wh + z], [6.6, 8, wh + z + 2], 0.25, mt); } m.tube([6.6, 8, wh], [8, 8, wh + 16], 0.3, mt); m.tube([9.4, 8, wh], [8, 8, wh + 16], 0.3, mt);
  m.ell(8, 8, wh + 22.6, 0.8, 0.8, 0.8, o => { o.c = P.rot; o.e = E(P.nRot, 2.6); }); m.light(8, 8, wh + 22, 26, P.nRot, 0.6, 'neon');
  m.cyl(24.5, 19.5, 1.3, wh + 1.5, wh + 3, o => { o.c = P.blechD; }, o => { o.c = P.blech; }); m.ell(24.5, 19.5, wh + 3, 1.5, 1.5, 2.2, o => { o.c = lin('#2a5ae0'); o.e = E(P.nBlau, 2.6); o.sp = 1; o.sh = 60; }, null, wh + 3);
  m.light(24.5, 20.5, wh + 4, 56, P.nBlau, 1.2, 'neon');
  dish(m, 20, 8, wh);
  // Fahnenmast
  m.tube([5.4, 28, 0], [5.4, 28, 26], 0.4, o => { o.c = P.weiss; o.sp = 0.4; }); m.ell(5.4, 28, 26.4, 0.7, 0.7, 0.7, o => { o.c = P.gold; o.sp = 0.9; });
  bitmap(m, 'y', 28, 5.8, 19.6, ['BBBBBBBB ', 'BBBWBBBBB', 'WWWWWWWW ', 'WWWWWWWWW', 'BBBBBBBB ', 'BBBBBBBBB'], { B: P.blau, W: P.weiss }, 0.9);
  hedge(m, 22, y1 + 1.4, 29, y1 + 3, 2.6, 545);
  m.light(16, y1 + 5, 12, 44, P.nBlau, 0.7, 'neon'); m.light(16, y1 + 4, 6, 36, P.kalt, 0.6, 'lamp');
  m.sign = { X: 16, Y: y1 + 3.5, Z: 13.5, c: 'blue' };
});
// --- Sägewerk ---
def('sawmill', 3, 2, 110, (m, v) => {
  const wc = pick(v, [P.braun, P.scheune, P.zGruen, P.senfD]), rc = pick(v, [P.blech, P.zGrau2, P.blech, P.zBraun3]);
  gnd(m, 0.5, 0.5, 47.5, 31.5, (o, u, vv, X, Y) => { gErde(551)(o, u, vv, X, Y); if (fbm(X * 0.1, Y * 0.1, 552, 3) > 0.5) o.c = mixc(o.c, P.holzH, 0.55); });
  const x0 = 3, x1 = 22, y0 = 4, y1 = 20, wh = 14, ws = (o, u, vv, X, Y, Z, f) => { mVSiding(wc, 556)(o, u, vv); const L = f === 'y' ? x1 - x0 : y1 - y0; if (u < 1 || u > L - 1) o.c = P.weiss; };
  m.wallX(x1, y0, y1, 0, wh, ws); m.wallY(y1, x0, x1, 0, wh, ws);
  m.roofX(x0, y0, x1, y1, wh, 7, 2, rBlech(rc, 557), (o, u, vv) => { mVSiding(wc, 558)(o, u, vv); if (vv < 0.6) o.c = P.weiss; });
  door(m, 'y', y1, 14.6, 4.6, 10, { col: mulc(wc, 0.7), fr: P.weiss });
  win(m, 'y', y1, 5.6, 5, 5.4, 4.6, { fr: P.weiss, bars: 2, light: 0.7 });
  Q(m, 'x', x1 + 0.3, 6.5, 17.5, 0, 11.4, (o, u, vv) => { o.bias = 0.3; const e = u < 0.8 || u > 10.2 || vv > 10.6; if (e) { o.c = P.weiss; return; } o.c = lin('#1a1410'); o.e = E(P.warm, 0.3); if (vv < 5.6 && u > 1.6 && u < 9.4) { o.c = mulc(P.holzH, (vv % 1.2) < 0.5 ? 0.7 : 1); o.e = E(P.warm, 0.35); } });
  // großes Sägeblatt als Dachzeichen
  const blade = R => (o, d, an) => { const tt = ((an + Math.PI) / 6.2832 * 12) % 1; if (d > R * (0.78 + 0.22 * tt)) { o.skip = true; return; } o.c = d < R * 0.22 ? P.rot : mulc(P.blech, d > R * 0.72 ? 0.62 : (d > R * 0.42 && d < R * 0.5) ? 0.55 : 0.82 + 0.1 * Math.cos(an * 2)); o.sp = 0.7; o.sh = 40; };
  for (const x of [9.5, 15.5]) m.tube([x, 12, wh + 6], [x, 12, wh + 10], 0.5, o => { o.c = P.anthr; });
  disc(m, 'y', 12.4, 12.5, wh + 14, 6.6, blade(6.6));
  // Absaugung / Schornstein
  m.cyl(6, 7, 1.5, 14, 33, (o, u, vv) => { o.c = mulc(P.blech, (vv % 5) < 0.5 ? 0.7 : 1); o.sp = 0.6; o.sh = 30; }, o => { o.c = C.dark; }); m.smoke.push([6, 7, 34]);
  // Sägetisch im Freien mit Blatt und Stamm
  m.box(26, 9.5, 0, 41, 14.5, 4, (o, u, vv) => { o.c = mulc(P.zGruen, vv > 3.2 ? 1.15 : 0.9); o.sp = 0.3; }, (o, u, vv) => { o.c = (vv % 1.4) < 0.5 ? P.blechD : P.blech; o.sp = 0.6; });
  disc(m, 'y', 12, 33.5, 6.4, 4.6, blade(4.6));
  m.tube([25.5, 13.5, 5.4], [41.5, 13.5, 5.4], 1.4, (o, t, k) => { o.c = mulc(C.bark, 0.9 + hash(Math.floor(t * 3), Math.floor(k * 12), 558) * 0.4); });
  disc(m, 'x', 41.6, 13.5, 5.4, 1.4, (o, d) => { o.c = mixc(P.holzH, P.holzM, (Math.floor(d * 3) % 2) * 0.6); });
  m.ell(31, 16.4, 0.3, 3, 1.8, 1.5, o => { o.c = mulc(P.holzH, 1.12); }, null, 0.3);
  m.tube([24.6, 11, 0], [24.6, 11, 10], 0.4, o => { o.c = P.braunD; }); m.ell(24.6, 11.4, 10.4, 0.9, 0.9, 1, o => { o.c = P.gelb; o.e = E(P.warm, 2.4); }); m.light(25.5, 13, 10, 50, P.warm, 1, 'lamp');
  // Stammstapel
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4 - r; k++) { const cx = 35 + k * 2.9 + r * 1.45, cz = 1.5 + r * 2.5; m.tube([cx, 19, cz], [cx, 30, cz], 1.4, (o, t, kk) => { o.c = mulc(C.bark, 0.85 + hash(Math.floor(t * 3) + r, Math.floor(kk * 14) + k, 559) * 0.4); }); disc(m, 'y', 30.05, cx, cz, 1.4, (o, d) => { o.c = d > 1.1 ? C.bark : mixc(P.holzH, P.holzM, (Math.floor(d * 3.5) % 2) * 0.6); }); }
  for (const x of [33.4, 46.4]) m.box(x - 0.5, 24, 0, x + 0.5, 25, 6.4, mFlat(P.braunD));
  // Bretterstapel, Sägemehl, Hackstock
  const pl = (a, b, c, d, h) => m.box(a, b, 0, c, d, h, (o, u, vv) => { o.c = mulc(P.holzH, (vv % 1) < 0.5 ? 0.72 : 1); }, (o, u, vv) => { o.c = mulc(P.holzH, (vv % 2) < 0.5 ? 0.8 : 1.05); });
  pl(4, 23.5, 15, 27.5, 3.6); pl(5, 23.9, 13.5, 27.1, 5.4); pl(17, 25, 26, 29, 2.6);
  m.ell(25, 20.5, 0, 3.4, 2.6, 2.4, (o, t, p, X, Y, Z) => { o.c = mulc(P.holzH, 0.98 + KORN(X * 2, Y * 2 + Z * 2, 560) * 0.25); }, null, 0);
  m.cyl(29.5, 26.5, 1.6, 0, 2.6, o => { o.c = C.bark; }, (o, X, Y) => { o.c = mixc(P.holzH, P.holzM, (Math.floor(Math.hypot(X, Y) * 3) % 2) * 0.6); }); m.tube([29.5, 26.5, 2.6], [31.4, 27.4, 6.4], 0.3, o => { o.c = P.holzM; }); m.box(28.9, 26, 2.6, 30.3, 26.6, 4.2, o => { o.c = P.chrom; o.sp = 0.9; });
  m.light(18, 23, 8, 36, P.warm, 0.6, 'lamp');
  m.door = [17 / 16, 24 / 16]; m.sign = { X: 12.5, Y: 12.4, Z: wh + 13.6, c: 'steel' };
});
// --- Lebensmittel-Großmarkt ---
def('wholesale', 4, 3, 110, (m, v) => {
  const bc = pick(v, [P.tuerkis, P.orange, P.rot, P.blau]), x0 = 4, x1 = 60, y0 = 4, y1 = 32, wh = 17;
  gnd(m, 0.5, 0.5, 63.5, 47.5, gBeton(571));
  const wall = (o, u, vv, X, Y, Z, f) => { if (Z < 3) { o.c = mulc(P.betonD, 0.9 + hash(Math.floor(u), Math.floor(vv), 572) * 0.15); return; } mBlech(P.weiss, 573)(o, u, vv, X, Y, Z, f); if (Z > 12 && Z < 15.4) { o.c = mulc(bc, 0.9 + 0.1 * Math.cos((u % 2) * Math.PI)); } };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  m.roofX(x0, y0, x1, y1, wh, 5, 1.2, rBlech(P.blech, 574), wall);
  for (const x of [12, 52]) { m.cyl(x, 18, 1.6, wh + 4, wh + 7.4, o => { o.c = P.blech; o.sp = 0.6; }, o => { o.c = P.blechD; }); m.cone(x, 18, 2.2, 0.4, wh + 7.4, 1.4, o => { o.c = P.blechD; o.sp = 0.5; }); }
  // Riesen-Kiste mit Obst auf dem Dach
  crate(m, 25, 13, wh, 14, 9, 10.5, P.holzH, null);
  Q(m, 'y', 22.2, 27, 37, wh + 3.4, wh + 8.4, (o, u, vv) => { o.bias = 0.3; const e = u < 0.6 || u > 9.4 || vv < 0.6 || vv > 4.4; o.c = e ? bc : P.weiss; o.e = E(o.c, 0.3); const d = Math.hypot(u - 5, vv - 2.4); if (!e && d < 1.7) { o.c = P.rot; o.e = E(P.rot, 0.4); } if (!e && Math.abs(u - 5.6) < 0.5 && vv > 3.8) o.c = P.gruen; });
  m.ell(29.5, 17.5, wh + 13.6, 3.6, 3.6, 3.4, (o, t, p) => { o.c = mulc(P.rot, 0.9 + 0.2 * Math.sin(t * 3)); o.sp = 0.7; o.sh = 40; o.e = E(P.rot, 0.12); }); m.tube([29.5, 17.5, wh + 16.6], [30.2, 17.5, wh + 18.6], 0.4, o => { o.c = P.braunD; }); m.ell(31.2, 17.5, wh + 18.2, 1.4, 0.7, 0.6, o => { o.c = P.gruen; });
  m.ell(35.6, 16.6, wh + 13, 3, 3, 3, (o, t, p, X, Y, Z) => { o.c = mulc(P.orange, 0.9 + KORN(X * 2, Z * 2, 575) * 0.15); o.sp = 0.4; o.e = E(P.orange, 0.12); });
  m.ell(33, 20.4, wh + 12.6, 2.6, 2.4, 3.2, (o, t, p) => { o.c = mulc(P.laubH, 0.95 + 0.1 * Math.sin(p * 5)); o.sp = 0.3; }, (t, p) => 1 - 0.25 * Math.cos(p) * (p < 1.5 ? 1 : 0));
  m.poly([[37.2, 20.6, wh + 11], [38.4, 20.8, wh + 13], [38.2, 21, wh + 15.4], [36.8, 21, wh + 17]], 0.9, o => { o.c = P.gelb; o.sp = 0.3; o.e = E(P.gelb, 0.12); });
  // Laderampe mit Rolltoren
  m.box(6, y1, 0, 41, y1 + 5, 3.6, (o, u, vv) => { o.c = mulc(P.beton, 0.85 + hash(Math.floor(u), Math.floor(vv), 576) * 0.1); if (vv > 2.8) o.c = Math.floor(u / 1.5) % 2 ? P.gelb : P.schwarz; }, (o, u, vv, X, Y) => { gBeton(577)(o, u, vv, X, Y); });
  m.box(41, y1, 0, 44, y1 + 5, 1.8, mFlat(P.betonD), mFlat(P.beton));
  [8, 19, 30].forEach((a, i) => Q(m, 'y', y1 + 0.3, a, a + 9, 3.6, 13.4, (o, u, vv) => { o.bias = 0.3; const e = u < 0.7 || u > 8.3 || vv > 9.1; if (e) { o.c = P.blechD; return; } if (i === 1 && vv < 6.4) { o.c = lin('#1a1612'); o.e = E(P.warm, 0.35); const k = u % 3; if (vv < 4 && k > 0.4 && k < 2.6) { o.c = pick(Math.floor(u / 3) + Math.floor(vv / 2), [P.holzH, P.creme, P.koralle, P.holzM]); o.e = E(P.warm, 0.25); if ((vv % 2) < 0.5) o.c = mulc(o.c, 0.7); } return; } o.c = mulc(P.blech, (vv % 1.4) < 0.5 ? 0.72 : 1); o.sp = 0.4; if (Math.abs(u - 4.5) < 0.8 && Math.abs(vv - 7.6) < 0.9) o.c = bc; }));
  crate(m, 9, y1 + 1.4, 3.6, 4.4, 3, 2.6, P.holzH, [P.rot, P.orange]); crate(m, 9.4, y1 + 1.6, 6.2, 3.6, 2.6, 2.2, P.holzH, [P.laubH, P.gruen]);
  m.box(14.4, y1 + 1.6, 3.6, 17.6, y1 + 4, 4.2, mFlat(P.holzM)); m.box(14.6, y1 + 1.8, 4.2, 17.4, y1 + 3.8, 6.8, (o, u, vv) => { o.c = mulc(P.creme, (vv % 1.3) < 0.5 ? 0.8 : 1); }, mFlat(P.cremeD));
  for (const x of [33, 35.4, 37.8]) m.cyl(x, y1 + 3.4, 1.1, 3.6, 6.8, (o, u, vv) => { o.c = mulc(bc, (vv > 0.8 && vv < 1.2) || (vv > 2.2 && vv < 2.6) ? 0.7 : 1); o.sp = 0.5; }, o => { o.c = mulc(bc, 0.8); });
  // Gabelstapler
  m.box(21, 40, 1, 26.4, 43.6, 4.4, o => { o.c = P.gelb; o.sp = 0.4; }, o => { o.c = mulc(P.gelb, 1.1); }); m.box(21, 40.4, 4.4, 23, 43.2, 5.4, mFlat(P.schwarz));
  for (const [x, y] of [[21.4, 40.3], [21.4, 43.3], [25, 40.3], [25, 43.3]]) m.tube([x, y, 4.4], [x, y, 9], 0.3, o => { o.c = P.schwarz; }); m.box(21, 40, 9, 25.4, 43.6, 9.6, mFlat(P.gelb), mFlat(P.gelb));
  for (const y of [40.6, 43]) { m.tube([26.8, y, 0.5], [26.8, y, 10.5], 0.35, o => { o.c = P.anthr; o.sp = 0.5; }); m.tube([26.8, y, 1.2], [30.4, y, 1.2], 0.3, o => { o.c = P.blech; o.sp = 0.7; }); }
  crate(m, 27.4, 40.2, 1.5, 3, 3.2, 2.4, P.holzH, [P.orange, P.gelb]);
  wheel(m, 'y', 22.4, 43.8, 1.3, 1.3, 0.8, P.blech); wheel(m, 'y', 25.4, 43.8, 1.3, 1.3, 0.8, P.blech);
  // Kundeneingang
  door(m, 'y', y1, 48.4, 6.4, 10, { col: P.blech, fr: P.chrom, glass: 2, dbl: 1, glow: P.kalt, step: 0 });
  m.box(46, y1, 10.4, 57.4, y1 + 3.6, 11.6, mFlat(bc), mFlat(mulc(bc, 1.15)));
  for (const x of [46.6, 56.8]) m.tube([x, y1 + 3.2, 0], [x, y1 + 3.2, 10.4], 0.35, o => { o.c = P.chrom; o.sp = 0.7; });
  crate(m, 44.6, y1 + 0.6, 0, 3, 2.6, 2, bc, [P.rot, P.gelb]); crate(m, 56.6, y1 + 5, 0, 3.4, 2.8, 2.2, P.holzH, [P.laubH, P.weiss, P.orange]);
  Q(m, 'x', x1 + 0.3, 8, 13, 0, 9.4, (o, u, vv) => { o.bias = 0.3; const e = u < 0.6 || u > 4.4 || vv > 8.8; o.c = e ? P.blechD : bc; });
  crate(m, 61, 18, 0, 2.4, 6, 1.2, P.holzM, null); crate(m, 61, 18.4, 1.2, 2.2, 5, 2.4, P.creme, null);
  lampGlobe(m, 4, 44, 14, P.kalt);
  m.light(23, y1 + 6, 12, 60, P.warm, 0.9, 'lamp'); m.light(51.5, y1 + 6, 9, 44, P.kalt, 0.8, 'lamp'); m.light(32, 24, wh + 12, 40, P.warm, 0.6, 'lamp');
  m.sign = { X: 32, Y: 18, Z: wh + 12, c: 'red' };
});
// --- Landmaschinen-Händler ---
def('farmshop', 3, 2, 100, (m, v) => {
  const c1 = pick(v, [P.gruen, P.rot, P.blau, P.orange]), c2 = pick(v, [P.rot, P.blau, P.gruen, P.gruen]), x0 = 4, x1 = 34, y0 = 3, y1 = 14, wh = 14;
  gnd(m, 0.5, 0.5, 47.5, 31.5, (o, u, vv, X, Y) => { gKies(581)(o, u, vv, X, Y); if (Y < 16 && X < 36) gBeton(582)(o, u, vv, X, Y); });
  const wall = (o, u, vv, X, Y, Z) => { mPutz(P.weiss, 583, P.betonD)(o, u, vv, X, Y, Z); if (Z > 11) o.c = mulc(c1, Z < 11.6 ? 0.7 : 1); };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  m.box(x0 - 1, y0 - 1, wh, x1 + 1, y1 + 1, wh + 1.8, (o, u, vv) => { o.c = mulc(c1, vv < 0.5 ? 0.7 : 1); }, (o, u, vv, X, Y) => { const e = u < 1 || vv < 1 || u > 31 || vv > 12; o.c = e ? mulc(c1, 1.1) : mulc(P.kies2, 0.85 + KORN(X * 2, Y * 2, 584) * 0.25); });
  for (const a of [5.4, 13.2, 21]) win(m, 'y', y1, a, 1.6, 7, 8.4, { bars: 0, fr: P.chrom, sill: 0, light: a === 13.2 ? 0.9 : 0, inner: (o, u, vv) => { if (a === 13.2) { const w = Math.hypot(u - 2, vv - 1.8) < 1.7 || Math.hypot(u - 5.4, vv - 1.2) < 1.1, b = (vv > 2 && vv < 4.4 && u > 1.6 && u < 6.4) || (u > 1.4 && u < 3.6 && vv > 4.4 && vv < 6.6); if (w) { o.c = P.schwarz; o.e = null; } else if (b) { o.c = c2; o.e = E(c2, 0.5); } } } });
  door(m, 'y', y1, 28.6, 4.4, 10, { col: P.blech, fr: P.chrom, glass: 2, step: 0 });
  // Dachschild mit Traktor
  for (const x of [11, 27]) m.tube([x, 7.6, wh + 1.8], [x, 7.6, wh + 4], 0.45, o => { o.c = P.blechD; });
  m.box(8, 7, wh + 3.4, 30, 8.2, wh + 15.4, o => { o.c = P.weiss; o.e = E(P.warm, 0.5); }, o => { o.c = c1; });
  Q(m, 'y', 8.3, 8, 30, wh + 3.4, wh + 15.4, (o, u, vv) => { const e = u < 0.7 || u > 21.3 || vv < 0.7 || vv > 11.3; if (!e) { o.skip = true; return; } o.c = c1; o.e = E(c1, 0.4); o.bias = 0.3; });
  const T = { T: { c: c1, e: E(c1, 0.45) }, W: { c: P.schwarz }, K: { c: P.gelb, e: E(P.gelb, 0.6) }, E: { c: P.schwarz } };
  bitmap(m, 'y', 8.4, 9.6, wh + 4.6, ['         TTTTT  ', '         T   T  ', '   E     T   T  ', '   E  TTTTTTTTT ', ' TTTTTTTTTTWWWTT', ' TTTTTTTTTWWKWWT', ' TWWWTTTTTWKKKWT', '  WKW    WWKWW  ', '  WWW     WWW   '], T, 1.2);
  // Ausstellung
  tractor(m, 5, 22.5, c1, P.gelb); tractor(m, 24, 27, c2, P.weiss);
  const pc = [P.rot, P.gelb, P.blau, P.weiss, P.orange];
  for (let k = 0; k < 15; k++) bitmap(m, 'y', y1 + 1.2, x0 + k * 2.1, wh - 2.8, ['XXX', 'XXX', ' X '], { X: pc[k % 5] }, 0.9);
  for (let k = 0; k < 6; k++) bitmap(m, 'x', x1 + 1.2, y0 + 0.4 + k * 2.1, wh - 2.8, ['XXX', 'XXX', ' X '], { X: pc[(k + 2) % 5] }, 0.9);
  m.tube([45.5, 30, 0], [45.5, 30, 15], 0.4, o => { o.c = P.weiss; }); bitmap(m, 'x', 45.5, 23.6, 10.5, ['TTTTTTT', 'TTTTTT ', 'WWWWWWW', 'WWWWWW ', 'TTTTTTT'], { T: c1, W: P.weiss }, 0.9);
  // Egge, Reifenstapel, Fass
  m.tube([37, 8, 3], [46, 8, 3], 0.5, o => { o.c = P.rot; }); m.tube([41.5, 8, 3], [41.5, 4, 5], 0.45, o => { o.c = P.rot; });
  for (let x = 38; x <= 45; x += 1.75) disc(m, 'x', x, 8, 2, 2, (o, d) => { o.c = d < 0.5 ? P.rot : mulc(P.chrom, 0.9); o.sp = 0.9; o.sh = 40; });
  for (let k = 0; k < 3; k++) m.cyl(43.5, 16.5, 2.3, k * 1.8, k * 1.8 + 1.7, o => { o.c = lin('#22242a'); }, (o, X, Y) => { o.c = Math.hypot(X, Y) < 1.1 ? C.dark : lin('#2c2e36'); });
  m.cyl(38, 15.4, 1.3, 0, 3.6, (o, u, vv) => { o.c = mulc(c1, (vv > 1 && vv < 1.4) || (vv > 2.4 && vv < 2.8) ? 0.7 : 1); o.sp = 0.5; }, o => { o.c = mulc(c1, 0.8); });
  lampGlobe(m, 46, 20, 12);
  m.light(19, 17, 8, 50, P.warm, 0.8, 'lamp'); m.light(19, 10, wh + 10, 44, P.warm, 0.7, 'lamp');
  m.sign = { X: 19, Y: 8.3, Z: wh + 9, c: 'white' };
});
// ---------- Deko und Landschaft im 80er-Stil ----------
def('tree', 1, 1, 70, (m, v) => { const t = pick(v, [[P.laub, P.laub2, P.laubH], [P.hecke, P.laub, P.laub2], [P.orange, P.senf, lin('#f0c450')], [P.rosaD, P.rosa, P.weiss]]); tree(m, 8, 8, [1, 0.86, 1.08, 0.92][v & 3], t[0], t[1], t[2], 591 + (v & 3), v & 4); });
def('bench', 1, 1, 40, (m, v) => { bench(m, 4.5, 6.5, 'x', pick(v, [P.zGruen, P.braun, P.rot, P.blau])); });
def('phone', 1, 1, 60, (m, v) => {
  const c = pick(v, [P.gelb, P.rot, P.tuerkis, P.orange]);
  m.box(5, 5, 0, 11, 11, 1, mFlat(P.betonD), mFlat(P.beton));
  m.box(5.4, 5.4, 1, 10.6, 10.6, 16, (o, u, vv) => { const e = u < 0.8 || u > 4.4 || vv < 2 || vv > 12.6 || Math.abs(vv - 7) < 0.4; o.c = e ? c : P.glas; if (!e) { o.sp = 0.9; o.sh = 60; o.e = E(P.kalt, 0.7); if (vv > 7.6 && vv < 10.6 && u > 2 && u < 3.6) { o.c = P.schwarz; o.e = null; } } else o.sp = 0.4; }, mFlat(mulc(c, 0.9)));
  m.box(5, 5, 16, 11, 11, 17.4, (o) => { o.c = P.weiss; o.e = E(P.kalt, 0.6); }, mFlat(c));
  m.light(8, 11.5, 10, 30, P.kalt, 0.6, 'lamp');
});
def('slamp', 1, 1, 70, (m, v) => {
  m.box(6.8, 6.8, 0, 9.2, 9.2, 1.4, mFlat(P.betonD)); m.tube([8, 8, 1], [8, 8, 24], 0.5, o => { o.c = P.blechD; o.sp = 0.5; o.sh = 30; });
  m.poly([[8, 8, 24], [8.6, 8.6, 26], [10.4, 10.4, 26.6]], 0.45, o => { o.c = P.blechD; o.sp = 0.5; });
  m.box(9.6, 9.6, 26, 12.4, 12.4, 27, (o) => { o.c = P.blech; o.sp = 0.5; }, mFlat(P.blech)); m.ell(11.2, 11.2, 25.2, 1.7, 1.7, 1.3, o => { o.c = MILCH47; o.e = E(P.warm, 2.1); /* 47-MASS */ });
  m.light(11, 11, 24, 84, lin('#ffc880'), 1.3, 'lamp');
});
// --- Brunnen (Deko): Steinbecken mit Wasser, Mittelsäule mit Schale, kleiner Strahl, Blumen am Rand ---
def('fountain', 1, 1, 60, (m, v) => {
  const st = pick(v, [P.stein, P.cremeD, P.stein, P.beton]), wtr = lin('#3f8fa6');
  m.cyl(8, 8, 6.2, 0, 2.6, (o, u, vv) => { o.c = mulc(st, (Math.floor(u * 2.2) % 2 ? 0.86 : 1) * (vv > 0.82 ? 1.12 : 0.95)); o.sp = 0.1; }, (o, X, Y) => { const d = Math.hypot(X, Y); if (d > 5) { o.c = mulc(st, 1.08); return; } { const nt = NT(); if (nt) nt.becken(o, X, Y, 5, wtr, lin('#8fd0dc')); else o.c = mixc(wtr, lin('#8fd0dc'), 0.25 + 0.3 * Math.sin(d * 2.4)); } o.sp = 0.9; o.sh = 80; o.wet = 1; o.e = E(lin('#6fc0d0'), 0.06); });
  m.cyl(8, 8, 1, 2.4, 7.4, o => { o.c = mulc(st, 0.92); o.sp = 0.15; });
  m.cyl(8, 8, 2.8, 7.4, 8.4, o => { o.c = st; }, (o, X, Y) => { const d = Math.hypot(X, Y); o.c = d > 2.1 ? mulc(st, 1.1) : wtr; if (d <= 2.1) { o.sp = 0.9; o.sh = 80; } });
  m.tube([8, 8, 8.4], [8, 8, 11], 0.35, o => { o.c = lin('#bfe6f0'); o.sp = 0.8; o.e = E(lin('#bfe6f0'), 0.12); });
  m.ell(8, 8, 11.4, 1.1, 1.1, 0.7, o => { o.c = lin('#d8f2f8'); o.sp = 0.8; o.e = E(lin('#bfe6f0'), 0.15); });
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.6; m.poly([[8 + Math.cos(a) * 2.4, 8 + Math.sin(a) * 2.4, 8.2], [8 + Math.cos(a) * 3.6, 8 + Math.sin(a) * 3.6, 6], [8 + Math.cos(a) * 4, 8 + Math.sin(a) * 4, 3]], 0.22, o => { o.c = lin('#c8ecf4'); o.sp = 0.7; }); }
  for (const [fx, fy, c] of [[13.6, 13, P.rot], [14.4, 11.4, P.gelb], [12, 14.4, P.rosa], [2.4, 12.8, P.weiss]]) m.ell(fx, fy, 1.1, 0.8, 0.8, 0.9, (o, t, p) => { o.c = p < 1.2 ? c : P.laub; });
  m.light(8, 8, 9, 30, lin('#bfe6f0'), 0.35, 'lamp');
});
def('trash', 1, 1, 40, (m, v) => { bin(m, 6.5, 8, pick(v, [P.blechD, P.zGruen, P.orange, P.blau])); bin(m, 10, 9, pick(v + 1, [P.blechD, P.zGruen, P.orange, P.blau])); });
def('hedge', 1, 1, 40, (m, v) => { hedge(m, 0.5, 5.5, 15.5, 10.5, 4.6 + (v & 1), 595 + v); });
def('busstop', 1, 1, 60, (m, v) => {
  const c = pick(v, [P.tuerkis, P.koralle, P.senf, P.blau]);
  gnd(m, 1, 3, 15, 13, gBeton(597));
  for (const x of [2.5, 13.5]) for (const y of [4.5, 9.5]) m.tube([x, y, 0], [x, y, 12], 0.4, o => { o.c = P.blechD; o.sp = 0.5; });
  m.wallY(4.6, 2.5, 13.5, 2, 11, (o, u, vv) => { const e = u < 0.6 || u > 10.4 || vv < 0.6 || vv > 8.4 || Math.abs(u - 5.5) < 0.4; o.c = e ? P.blechD : P.glasT; if (!e) { o.sp = 0.9; o.sh = 60; o.e = E(P.kalt, 0.25); if (u > 6.6 && u < 9.6 && vv > 3 && vv < 7.4) { o.c = (Math.floor(vv * 1.5) % 2) ? P.weiss : P.creme; o.e = E(P.weiss, 0.3); } } });
  m.box(1.6, 3.6, 12, 14.4, 10.6, 13.2, (o, u, vv) => { o.c = mulc(c, vv < 0.5 ? 0.7 : 1); }, (o) => { o.c = mulc(c, 1.1); o.sp = 0.3; });
  Q(m, 'y', 10, 2, 14, 13.2, 20, (o, u, vv) => { const e = u < 0.5 || u > 11.5 || vv < 0.5 || vv > 6.3; o.c = e ? P.weiss : mulc(c, 0.55); o.e = E(c, 0.25); o.bias = 0.3; }); pixText(m, 10, 3, 14, textRows('BUS'), P.weiss, 0.9);   // Schild „BUS“ über dem Dach
  bench(m, 4.5, 6, 'x', P.braun);
  m.tube([1.8, 14.9, 0], [1.8, 14.9, 14.8], 0.4, o => { o.c = P.blechD; o.sp = 0.5; });   /* 46-HD: Mast vorn links vor dem Dach, Plakette tiefer – sie verdeckt das S von BUS nicht mehr */
  disc(m, 'y', 15.3, 1.8, 12.8, 2.2, (o, d) => { o.c = d > 1.6 ? P.gruen : P.gelb; o.e = E(o.c, 0.3); if (d < 1.1 && d > 0.5) o.c = P.gruen; });
  m.light(8, 8, 10, 34, P.kalt, 0.6, 'lamp');
});
// ---------- Bodenmaterial ----------
// terr(tx, ty) -> 0 Gras, 1 Pflaster, 2 Wasser, 3 Feldweg (außerhalb: 0)
const G = { c: [0, 0, 0], h: 0, sp: 0.05, sh: 8, wet: 0, kind: 1 };
const sm = t => t * t * (3 - 2 * t);
// FEIN: Boden mit Zusatz-Detail. GK = Bildpunkte je Welt-Punkt der laufenden Abfrage (nur groundK setzt mehr als 1; alle normalen Abfragen bleiben gleich).
// groundK(X, Y, sx, sy, terr, K): wie ground, aber sx/sy zählen Bildpunkte im feinen Raster (sx = Bildspalte, sy = Bildzeile bei K Punkten je Welt-Punkt).
// Bis K = 2 genau dasselbe wie ground(X, Y, sx, sy, terr). Ab K = 4: Halme, Pflasterfugen mit Kante, Asphaltkörnung und Risse, Gehsteigplatten, Bordsteine, abgefahrene Farbe.
let GK = 1;
function groundK(X, Y, sx, sy, terr, K) { const f = window.WART.ground; if (!(K > (RUHE.an ? 1 : 2))) return f(X, Y, sx, sy, terr); const k0 = GK; GK = K; let g; try { g = f(X, Y, sx, sy, terr); } finally { GK = k0; } return bodenKorn(g, sx, sy); }
// feine Körnung für jeden Boden (auch FLART.boden / SPART.boden bei K = 4): bodenKorn(g, sx, sy) → g
function bodenKorn(g, sx, sy) { if (RUHE.an) return g; /* 57-RUHE: keine Körnung */ if (g && g.kind !== 3) g.c = mulc(g.c, 0.965 + hash(sx, sy, 619) * 0.07); return g; }
function halmeB(sx, sy, s) { const q = sy + Math.floor(hash(sx, 7, s) * 6), z = Math.floor(q / 6), p = q - z * 6, h = hash(sx, z, s + 1); HH = h; return h > 0.42 ? (p === 0 ? 1.3 : p === 1 ? 1.18 : p === 2 ? 1.06 : p === 3 ? 0.96 : p === 4 ? 0.86 : 0.78) : h < 0.14 ? 0.76 : 0.92 + hash(sx, sy, s + 2) * 0.1; }
let HH = 0;
function ground(X, Y, sx, sy, terr) {
  const u = X / 16 - 0.5, v = Y / 16 - 0.5, i0 = Math.floor(u), j0 = Math.floor(v), fu = sm(u - i0), fv = sm(v - j0);
  const t00 = terr(i0, j0), t10 = terr(i0 + 1, j0), t01 = terr(i0, j0 + 1), t11 = terr(i0 + 1, j0 + 1);
  const w00 = (1 - fu) * (1 - fv), w10 = fu * (1 - fv), w01 = (1 - fu) * fv, w11 = fu * fv;
  const F = k => (t00 === k ? w00 : 0) + (t10 === k ? w10 : 0) + (t01 === k ? w01 : 0) + (t11 === k ? w11 : 0);
  const fw = F(2), fc = F(1), fd = F(3);
  const n1 = RUHE.an ? fbm(X * 0.07, Y * 0.07, 201, 1) : fbm(X * 0.09, Y * 0.09, 201, 3);   /* 57-KANTE: Ränder von Wegen und Ufern schwingen weit statt auszufransen */
  G.sp = 0.05; G.sh = 8; G.wet = 0; G.kind = 1; G.h = 0;
  const wq = fw + (n1 - 0.5) * 0.3;
  const nt = GK > 1 && RUHE.an ? self.NAT73 : null; if (nt && wq > 0.4 && nt.ufer(G, X, Y, wq, GK, C.g2, C.bank)) return G;   /* 73-NATUR */
  if (wq > 0.5) { // Wasser: Ufer flach und heller, Mitte tief und dunkel
    const depth = clamp((wq - 0.5) * 2.6, 0, 1);
    if (window.GRAFIK36 && G36.teile.farbe) return G36.wasser(G, depth);   /* 36-GRAFIK */
    G.c = mixc(C.water2, C.water, depth); G.h = -2; G.sp = 1; G.sh = 160; G.wet = 1; G.kind = 3;
    if (depth < 0.1) { G.c = mixc(mulc(C.bank, 0.8), C.water2, depth / 0.1); G.wet = 0.9; }
    return G;
  }
  if (wq > 0.4) { // nasses Ufer mit Schilf
    const k = (wq - 0.4) / 0.1, rd = hash(sx, sy >> 1, 247);
    if (RUHE.an) {   /* 57-KANTE: Ufer in drei ruhigen Bändern, Schilf in Büscheln aus geraden Halmen */
      G.c = k > 0.72 ? mulc(C.bank, 0.66) : k > 0.3 ? C.bank : mixc(C.g1, C.bank, 0.45); G.h = 0.2; G.wet = k * 0.5; G.sp = 0.15 + k * 0.3; G.sh = 20;
      const S = X - Y, T = (X + Y) / 2, zc = Math.floor(S / 7), zr = Math.floor(T / 5), hh = hash(zc, zr, 249); if (hh < 0.42) { const a = S - zc * 7 - 1 - hh * 5, b = T - zr * 5 - 0.4, q = Math.floor(a / 1.5), w1 = GK > 1 ? 0.6 : 1, hi = 1 + (q & 1) * 0.9; if (a >= 0 && q < 3 && a - q * 1.5 < w1 && b > 1.9 - hi && b < 4) { G.c = b < 2.7 - hi ? lin('#9a9148') : q === 1 ? C.reed : mulc(C.reed, 0.84); G.h = 1.2; G.wet = 0; } }
      return G; }
    G.c = mulc(mixc(C.g1, C.bank, k), 0.8 + rd * 0.3); G.h = rd * 0.6; G.wet = k * 0.5; G.sp = 0.15 + k * 0.3; G.sh = 20;
    if (rd > 0.86 - k * 0.2 && (sx & 1)) { G.c = mulc(hash(sx, 5, 248) < 0.5 ? C.reed : lin('#7a7a3a'), 0.9 + rd * 0.3); G.h = 1.2; G.wet = 0; }
    return G;
  }
  const rq = fc + fd + (n1 - 0.5) * 0.36, pud = fbm(X * 0.035 + 3, Y * 0.05, 211, 3);
  if (rq > 0.5) {
    if (fc >= fd) { // Kopfsteinpflaster (Voronoi in Weltkoordinaten)
      const cell = 5.2, gx = Math.floor(X / cell), gy = Math.floor(Y / cell);
      let d1 = 1e9, d2 = 1e9, id = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = (gx + i + 0.15 + hash(gx + i, gy + j, 221) * 0.7) * cell, cy = (gy + j + 0.15 + hash(gx + i, gy + j, 222) * 0.7) * cell, d = (X - cx) ** 2 + (Y - cy) ** 2; if (d < d1) { d2 = d1; d1 = d; id = hash(gx + i, gy + j, 223); } else if (d < d2) d2 = d; }
      const e = Math.sqrt(d2) - Math.sqrt(d1), edgeZone = !RUHE.an && rq < 0.6;
      if (e < 1.0 || (edgeZone && hash(Math.floor(id * 999), 1, 224) < (0.6 - rq) * 6)) {
        const mo = fbm(X * 0.25, Y * 0.25, 225, 2); if (RUHE.an) { G.c = mixc(C.mortar, mo > 0.5 ? C.moss2 : C.moss, mo > 0.45 ? 0.6 : 0.15); G.h = -0.5; G.wet = 0.06; return G; }
        if (GK > 2) { if (e >= 0.62 && !(edgeZone && e >= 1.0)) { G.c = mulc(C.st[(id * 6) | 0], 0.58 + (e - 0.62) * 0.9); G.h = 0; G.sp = 0.1; G.wet = 0.06; return G; } if (edgeZone && e >= 1.0) { G.c = mulc(C.g2, 0.92 * halmeB(sx, sy, 226)); G.h = 0.3; G.wet = 0.06; return G; } }   // FEIN: runde Steinkante, schmale Fuge
        G.c = edgeZone && e >= 1.0 ? mulc(C.g2, 0.8 + hash(sx, sy >> 1, 226) * 0.4) : mixc(C.mortar, mo > 0.5 ? C.moss2 : C.moss, mo > 0.45 ? 0.75 : 0.15); G.h = -0.5;
      } else if (RUHE.an) { G.c = mulc(C.st[(id * 6) | 0], e < 1.5 ? 0.84 : 0.98); G.h = Math.min(1.2, e * 0.32); G.sp = 0.12; G.sh = 12; }   /* 57-RUHE: Stein flach, dunkler Rand */
      else { G.c = mulc(C.st[(id * 6) | 0], 0.82 + hash(sx, sy, 227) * 0.2 + Math.min(0.12, e * 0.03)); G.h = Math.min(1.2, e * 0.32); G.sp = 0.12; G.sh = 12; if (GK > 2) { const q = hash(sx, sy, 228), a = vnoise(X * 1.4 + id * 50, Y * 1.4, 229); G.c = mulc(C.st[(id * 6) | 0], (0.86 + Math.min(0.12, e * 0.03) + a * 0.16) * (e < 1.35 ? 0.86 : e < 1.75 ? 1.1 : 1) * (q < 0.04 ? 0.8 : q > 0.97 ? 1.14 : 1)); } }
      if (pud > 0.64) { const k = clamp((pud - 0.64) * 6, 0, 1); G.wet = k; G.c = mulc(G.c, 1 - 0.5 * k); G.sp = 0.25 + k * 0.8; G.sh = 20 + k * 90; if (k > 0.5) G.h = 0; } else G.wet = 0.06;
      return G;
    }
    // Feldweg mit Kieseln
    if (window.GRAFIK36 && G36.teile.boden) return G36.weg(G, X, Y, sx, sy, GK, rq, pud, G36T);   /* 36-GRAFIK */
    const n2 = fbm(X * 0.18, Y * 0.18, 231, 3); G.c = mulc(mixc(C.dirt, C.dirt2, n2), 0.85 + hash(sx, sy, 232) * 0.2); G.h = n2 * 0.6; if (GK > 2) { const q = hash(sx >> 1, sy >> 1, 238); if (q > 0.94) G.c = mulc(C.peb[(q * 997 | 0) % 3], (sx & 1) + (sy & 1) === 0 ? 1.05 : (sx & 1) + (sy & 1) === 2 ? 0.62 : 0.85); else if (q < 0.05) G.c = mulc(G.c, 0.8); }   // FEIN: Steinchen im Weg
    const px = Math.floor(X / 2.2), py = Math.floor(Y / 2.2), ph = hash(px, py, 233);
    if (ph < 0.11) { const cx = (px + 0.5) * 2.2, cy = (py + 0.5) * 2.2, d = (X - cx) ** 2 + (Y - cy) ** 2; if (d < 1.1) { G.c = mulc(C.peb[(ph * 27) | 0 % 3] || C.peb[0], 0.85 + hash(px, py, 234) * 0.3); G.h = 0.9 - d * 0.5; G.sp = 0.15; G.sh = 14; if (GK > 2) G.c = mulc(G.c, d > 0.75 ? 0.72 : (X - cx) + (Y - cy) < -0.3 ? 1.16 : 0.98); } }
    if (rq < 0.6 && hash(sx, sy >> 1, 235) < (0.6 - rq) * 7) { G.c = mulc(C.g2, 0.7 + hash(sx, sy, 236) * 0.5); G.h = 0.8; }
    else if (Math.abs((X + Y) % 16 - 8) < 0.9 && fbm(X * 0.1, Y * 0.1, 237, 2) > 0.45) G.c = mulc(G.c, 0.82); // Fahrspuren
    if (pud > 0.6) { const k = clamp((pud - 0.6) * 5.5, 0, 1); G.wet = k; G.c = mulc(G.c, 1 - 0.55 * k); G.sp = 0.25 + k * 0.85; G.sh = 20 + k * 100; if (k > 0.5) G.h = 0; }
    return G;
  }
  // Wiese
  if (window.GRAFIK36 && G36.teile.boden) return G36.wiese(G, X, Y, sx, sy, GK, rq, fw, G36T);   /* 36-GRAFIK */
  const g = fbm(X * 0.05, Y * 0.05, 241, 3), blade = hash(sx, sy >> 1, 242), near = rq > 0.36;
  let c = g > 0.58 ? C.g3 : g > 0.42 ? C.g2 : C.g1;
  if (fbm(X * 0.03 + 7, Y * 0.03, 243, 2) > 0.66) c = mixc(c, C.gDry, 0.5);
  if (near) c = mixc(c, C.dirt2, (rq - 0.36) * 1.6);
  if (GK > 2) {   // FEIN: Büschel aus Halmen, Blüten mit Mitte und Stiel
    const f = halmeB(sx, sy, 242), cx = (Math.floor(X / 1.5) + 0.5) * 1.5, cy = (Math.floor(Y / 1.5) + 0.5) * 1.5, h0 = hash(Math.floor(X / 1.5), Math.floor(Y / 1.5), 244);
    c = mulc(c, f * (0.86 + vnoise(X * 0.35, Y * 0.35, 239) * 0.24)); G.h = (f - 0.78) * 0.8; if (HH > 0.9 && f > 1.1) c = mixc(c, C.gTip, 0.6);
    if (h0 < 0.006 + (g > 0.55 ? 0.008 : 0)) { const dx = Math.round((X - Y - cx + cy) * GK), dy = Math.round(((X + Y - cx - cy) / 2) * GK), m = Math.abs(dx) + Math.abs(dy), k = (hash(Math.floor(X / 1.5), Math.floor(Y / 1.5), 245) * 5) | 0; if (m <= 2 && Math.abs(dx) < 2 + (dy === 0 ? 1 : 0)) { c = m === 0 ? (k === 1 ? lin('#a8622a') : C.fl[1]) : mulc(C.fl[k], dy > 0 ? 0.82 : dy < 0 ? 1.08 : 0.96); G.h = 1.4; G.sp = 0.1; } else if (dx === 0 && dy > 2 && dy < 6) c = mulc(C.g3, 1.1); }
    if (fw > 0.32) c = mixc(c, (hash(sx >> 1, 3, 246) < 0.3 ? C.reed : C.bank), clamp((fw - 0.32) * 4, 0, 0.8)); G.c = c; return G; }
  c = mulc(c, 0.8 + blade * 0.36); G.h = blade * 0.45;
  if (blade > 0.93 && (sy & 1)) c = mixc(c, C.gTip, 0.6);
  const fh = hash(Math.floor(X / 1.5), Math.floor(Y / 1.5), 244);
  if (fh < 0.003 + (g > 0.55 ? 0.004 : 0)) { c = mulc(C.fl[(hash(Math.floor(X / 1.5), Math.floor(Y / 1.5), 245) * 5) | 0], 0.9 + blade * 0.2); G.h = 1.6; G.sp = 0.1; }
  if (fw > 0.32) { c = mixc(c, (hash(sx, 3, 246) < 0.3 ? C.reed : C.bank), clamp((fw - 0.32) * 4, 0, 0.8)); }
  G.c = c; return G;
}

// ---------- Kleine Symbole (Gedanken, Münze) ----------
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function icon(kind) {
  const c = cv(9, 9), x = c.getContext('2d'), R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  R(1, 0, 7, 9, '#f4ecda'); R(0, 1, 9, 7, '#f4ecda'); const ink = '#1d1b24';
  if (kind === 'hungry') { R(2, 3, 5, 3, '#d0681e'); R(3, 2, 3, 5, '#d0681e'); R(3, 3, 1, 1, '#f09a3a'); R(6, 5, 2, 1, '#9a4416'); }
  if (kind === 'tired') { R(2, 2, 3, 1, ink); R(3, 3, 1, 1, ink); R(2, 4, 3, 1, ink); R(5, 5, 2, 1, '#4f6f8a'); R(5, 6, 1, 1, '#4f6f8a'); R(5, 7, 2, 1, '#4f6f8a'); }
  if (kind === 'hurt') { R(2, 3, 2, 2, '#c9304a'); R(5, 3, 2, 2, '#c9304a'); R(2, 4, 5, 2, '#c9304a'); R(3, 6, 3, 1, '#c9304a'); R(4, 7, 1, 1, '#c9304a'); R(2, 3, 1, 1, '#ff8a9a'); }
  if (kind === 'angry') { R(2, 2, 5, 5, '#c9304a'); R(3, 3, 1, 1, '#f4ecda'); R(5, 3, 1, 1, '#f4ecda'); R(3, 5, 3, 1, '#f4ecda'); }
  if (kind === 'happy') { R(5, 1, 1, 5, ink); R(5, 1, 2, 1, ink); R(7, 2, 1, 1, ink); R(3, 5, 3, 3, ink); }
  if (kind === 'zz') { R(2, 2, 4, 1, '#4f6f8a'); R(4, 3, 1, 1, '#4f6f8a'); R(3, 4, 1, 1, '#4f6f8a'); R(2, 5, 4, 1, '#4f6f8a'); }
  return c;
}

// ---------- Straßen: zweispurig mit Gehsteig, Bordstein, Mittellinie, Zebrastreifen ----------
// Gelände-Kennzahlen: 0 Wiese, 1 Pflaster (Platz), 2 Wasser, 3 Feldweg, 4 Straße, 5 Zebrastreifen
const isRoadT = t => t === 4 || t === 5;
/* 36-GRAFIK: Farben der neuen Straße, auch für Brücken (art-strassen.js) und Straßen-Arten (art-wege32.js). an(): im Bau-Thread (ohne G36) immer an */
const STR36 = { an: () => (window.G36 ? !!(window.GRAFIK36 && window.G36.teile.strasse) : true), asp: lin('#4b4844'), asp2: lin('#43403c'), geh: lin('#8d8676'), geh2: lin('#9a927f'), fuge: lin('#6b6558'), rand: lin('#b4ad9c'), linie: lin('#d8d0b4') };
const SWK = 3, ASP0 = SWK, ASP1 = 16 - SWK;
function street(X, Y, sx, sy, terr, ti, tj, t) {
  if (window.GRAFIK36 && G36.teile.strasse) return G36.strasse(G, X, Y, sx, sy, terr, ti, tj, t, GK);   /* 36-GRAFIK */
  const lx = X - ti * 16, ly = Y - tj * 16;
  const nE = isRoadT(terr(ti + 1, tj)), nW = isRoadT(terr(ti - 1, tj)), nS = isRoadT(terr(ti, tj + 1)), nN = isRoadT(terr(ti, tj - 1)), cnt = nE + nW + nS + nN;
  const inX = lx >= ASP0 && lx < ASP1, inY = ly >= ASP0 && ly < ASP1;
  let asp = (inX && inY) || (inY && ((lx >= ASP1 && nE) || (lx < ASP0 && nW))) || (inX && ((ly >= ASP1 && nS) || (ly < ASP0 && nN)));
  // Kurven außen abrunden
  let curve = null;
  if (cnt === 2 && !(nE && nW) && !(nN && nS)) { const cx = nE ? ASP1 : ASP0, cy = nS ? ASP1 : ASP0; curve = [cx, cy]; if (inX && inY && Math.hypot(lx - cx, ly - cy) > ASP1 - ASP0) asp = false; }
  G.sp = 0.05; G.sh = 8; G.wet = 0; G.kind = 1;
  if (!asp) { // Feldweg-Einmündung: Gehsteig abgesenkt, Schotter bis an die Fahrbahn
    if ((inY && ((lx >= ASP1 && terr(ti + 1, tj) === 3) || (lx < ASP0 && terr(ti - 1, tj) === 3))) || (inX && ((ly >= ASP1 && terr(ti, tj + 1) === 3) || (ly < ASP0 && terr(ti, tj - 1) === 3)))) { const n2 = fbm(X * 0.18, Y * 0.18, 231, 3); G.c = mulc(mixc(C.dirt, C.dirt2, n2), 0.85 + hash(sx, sy, 232) * 0.2); G.h = n2 * 0.5; if (hash(Math.floor(X / 2.2), Math.floor(Y / 2.2), 233) < 0.1) G.c = mulc(C.peb[1], 0.9); return G; }
    // Gehsteig aus Platten
    const e = (X % 4) < 0.5 || (Y % 4) < 0.5, n = hash(Math.floor(X / 4), Math.floor(Y / 4), 601);
    G.c = mulc(mixc(P.beton, P.cremeD, n * 0.5), (e ? 0.8 : 0.94 + hash(sx, sy, 602) * 0.1)); G.h = 1.1; G.sp = 0.08; G.sh = 10;
    if (GK > 2) { const a = ((X % 4) + 4) % 4, b = ((Y % 4) + 4) % 4, m = Math.min(a, b), M = Math.max(a, b), q = hash(sx, sy, 602), px = Math.floor(X / 4), py = Math.floor(Y / 4), riss = hash(px, py, 612) < 0.09 && Math.abs(a - 1.2 - b * 0.45 - (vnoise(b * 1.5, px, 613) - 0.5) * 1.4) < 0.13;   // FEIN: Platten mit Fuge, Licht- und Schattenkante, selten ein Riss
      G.c = mulc(mixc(P.beton, P.cremeD, n * 0.5), (m < 0.25 ? 0.6 + q * 0.08 : m < 0.5 ? 1.09 : M > 3.75 ? 0.86 : 0.97 + (vnoise(X * 0.9, Y * 0.9, 614) - 0.5) * 0.09) * (q < 0.03 ? 0.82 : q > 0.975 ? 1.1 : 1) * (riss ? 0.66 : 1)); if (m < 0.25) { G.h = 0.9; if (hash(sx >> 1, sy >> 1, 615) > 0.9) G.c = mulc(C.moss2, 0.8); } }
    // Bordstein: Kante zur Fahrbahn
    const kx = (inY || (ly < ASP0 && nN) || (ly >= ASP1 && nS)), ky = (inX || (lx < ASP0 && nW) || (lx >= ASP1 && nE));
    const dK = Math.min(kx ? Math.min(Math.abs(lx - ASP0 + 0.25), Math.abs(lx - ASP1 + 0.25)) : 9, ky ? Math.min(Math.abs(ly - ASP0 + 0.25), Math.abs(ly - ASP1 + 0.25)) : 9, curve ? Math.abs(Math.hypot(lx - curve[0], ly - curve[1]) - (ASP1 - ASP0) - 0.25) : 9);
    if (dK < 0.55) { G.c = mulc(P.stein, 1.02 + hash(Math.floor(X / 2), Math.floor(Y / 2), 603) * 0.1); G.h = 1.3; if (GK > 2) { const l = Math.min(kx ? Math.abs(((Y % 4) + 4) % 4) : 9, ky ? Math.abs(((X % 4) + 4) % 4) : 9); G.c = mulc(G.c, (l < 0.25 && !curve ? 0.66 : dK > 0.36 ? 0.8 : dK < 0.14 ? 1.12 : 1) * (0.95 + hash(sx, sy, 616) * 0.08)); } }
    return G;
  }
  // Fahrbahn
  const n = fbm(X * 0.3, Y * 0.3, 604, 2); let c = mulc(mixc(P.asphalt, P.asphalt2, n), 0.9 + hash(sx, sy, 605) * 0.18);
  if (fbm(X * 0.07 + 5, Y * 0.07, 606, 2) > 0.68) c = mulc(c, 0.86);
  if (GK > 2) {   // FEIN: Splitt, feine Risse mit Teer
    const q = hash(sx, sy, 605), q2 = hash(sx + 31, sy, 617), r = fbm(X * 0.16, Y * 0.16, 618, 3); c = mulc(mixc(P.asphalt, P.asphalt2, n), (0.95 + q * 0.1) * (q2 > 0.965 ? 1.34 : q2 < 0.05 ? 0.78 : 1) * (0.95 + vnoise(X * 0.7, Y * 0.7, 620) * 0.1)); if (Math.abs(r - 0.42) < 0.0035) c = mulc(c, 0.66); }
  G.h = 0; G.sp = 0.12; G.sh = 16;
  const line = lin('#e8e2c8'); let mark = false;
  const dashX = ((X + 2) % 8) < 5, dashY = ((Y + 2) % 8) < 5, mid = 8, LW = 0.8;
  const zebra = t === 5;
  const alongX = (nE || nW) && !(nN || nS), alongY = (nN || nS) && !(nE || nW);
  if (zebra && (alongX || cnt === 0 || cnt > 2 || (!alongX && !alongY))) { if (lx >= 4.5 && lx < 11.5 && inY) { mark = (Math.floor((ly - ASP0) / 1.667) % 2) === 0; if (mark) { G.c = mulc(line, 0.92 + hash(sx, sy, 607) * 0.1); if (GK > 2 && fbm(X * 0.8, Y * 0.8, 621, 2) < 0.31) G.c = mixc(c, line, 0.45); G.h = 0.1; G.sp = 0.2; return G; } return (G.c = c, G); } }
  else if (zebra && alongY) { if (ly >= 4.5 && ly < 11.5 && inX) { mark = (Math.floor((lx - ASP0) / 1.667) % 2) === 0; if (mark) { G.c = mulc(line, 0.92 + hash(sx, sy, 607) * 0.1); if (GK > 2 && fbm(X * 0.8, Y * 0.8, 621, 2) < 0.31) G.c = mixc(c, line, 0.45); G.h = 0.1; G.sp = 0.2; return G; } return (G.c = c, G); } }
  if (cnt <= 2) {
    if (curve) { const d = Math.hypot(lx - curve[0], ly - curve[1]); if (inX && inY) mark = Math.abs(d - 5) < LW && (Math.floor(Math.atan2(ly - curve[1], lx - curve[0]) * 3 + 20) % 2 === 0); else mark = (inY && Math.abs(ly - mid) < LW && dashX) || (inX && Math.abs(lx - mid) < LW && dashY); }
    else if (alongX || (cnt === 1 && (nE || nW))) mark = Math.abs(ly - mid) < LW && dashX && (cnt === 2 || (nE ? lx > 6 : lx < 10));
    else if (alongY || (cnt === 1 && (nN || nS))) mark = Math.abs(lx - mid) < LW && dashY && (cnt === 2 || (nS ? ly > 6 : ly < 10));
  } else { // Kreuzung / T-Stück: Haltelinien an den Einmündungen
    if (nE && lx >= ASP1 - 1.8 && lx < ASP1 - 0.2 && ly > mid && inY) mark = true;
    if (nW && lx >= ASP0 + 0.2 && lx < ASP0 + 1.8 && ly < mid && inY) mark = true;
    if (nS && ly >= ASP1 - 1.8 && ly < ASP1 - 0.2 && lx < mid && inX) mark = true;
    if (nN && ly >= ASP0 + 0.2 && ly < ASP0 + 1.8 && lx > mid && inX) mark = true;
  }
  if (mark && GK > 2) { const w = fbm(X * 0.8, Y * 0.8, 621, 2), q = hash(sx, sy, 608); c = w < 0.3 || q < 0.05 ? mixc(c, line, 0.35) : mulc(line, 0.88 + q * 0.1 + (w - 0.5) * 0.12); G.sp = 0.2; }   // FEIN: abgefahrene Farbe
  else if (mark) { c = mulc(line, 0.86 + hash(sx, sy, 608) * 0.14); G.sp = 0.2; }
  else {
    // Kanaldeckel, Pfützen
    const mh = hash(ti, tj, 609); if (mh < 0.16 && cnt <= 2) { const d = Math.hypot(lx - 5.6, ly - 10.4); if (d < 1.5) { c = d > 1.05 ? lin('#5a5c62') : mulc(lin('#34363c'), (Math.floor(lx * 2) + Math.floor(ly * 2)) % 2 ? 0.85 : 1.1); G.sp = 0.5; G.sh = 30; } }
    const pud = fbm(X * 0.05 + 3, Y * 0.07, 211, 3); if (pud > 0.69) { const k = clamp((pud - 0.69) * 7, 0, 1); G.wet = k; c = mulc(c, 1 - 0.4 * k); G.sp = 0.25 + k * 0.8; G.sh = 20 + k * 100; }
  }
  G.c = c; return G;
}
const ground0 = ground;
// Straßenkachel, an die ein Feldweg stößt: für die weiche Überblendung des Feldwegs wie Feldweg behandeln
const isDirtLink = (terr, i, j) => false;
let G36T = null;   /* 36-GRAFIK: Gelände mit Straßen, für den trockenen Wiesenrand */
function ground2(X, Y, sx, sy, terr) { G36T = terr;
  const ti = Math.floor(X / 16), tj = Math.floor(Y / 16), t = terr(ti, tj);
  if (isRoadT(t)) return street(X, Y, sx, sy, terr, ti, tj, t);
  return ground0(X, Y, sx, sy, (i, j) => { const q = terr(i, j); return isRoadT(q) ? (t === 3 || isDirtLink(terr, i, j) ? 3 : 0) : q; });
}
// ---------- ART2: Schnittstelle laut Vertrag + kleine Licht-Vorschau (Thumbnails, Test-Seite) ----------
// ====================== Grundstücke und Ausbau-Stufen (Etappe 4) ======================
// Jedes Gebäude steht von Stufe 1 an auf seinem festen Grundstück (Endgröße). Das Haus wächst darauf; den Garten richten die Bewohner selbst ein.
// sub(): ein vorhandenes Modell an einer Stelle des Grundstücks zeichnen
function sub(m, id, v, tx, ty) {
  const n = [m.smoke.length, m.steam.length, m.fogE.length], L0 = m.lights.length; m.tx += tx; m.ty += ty; m.door = null; FN[id](m, v | 0); m.tx -= tx; m.ty -= ty;
  [m.smoke, m.steam, m.fogE].forEach((a, i) => { for (let k = n[i]; k < a.length; k++) { a[k] = a[k].slice(); a[k][0] += tx; a[k][1] += ty; } });
  for (let k = L0; k < m.lights.length; k++) { m.lights[k].X += tx; m.lights[k].Y += ty; }
  if (m.sign) m.sign = Object.assign({}, m.sign, { X: m.sign.X + tx, Y: m.sign.Y + ty });
  const d = m.door; return d ? [d[0] * 16 + tx, d[1] * 16 + ty] : null;
}
const LAWN = (o, u, v, X, Y) => { if (RUHE.an) { o.c = mixc(P.rasen, P.rasen2, 0.5); return zLawn(o, X, Y); } const s = Math.floor((X + Y) / 3) % 2; o.c = mulc(s ? P.rasen : P.rasen2, 0.92 + KORN(X * 2, Y * 2, 811) * 0.16); if (MK > 1) lawnHD(o, X, Y); };
const PAVE = (o, u, v, X, Y) => { if (RUHE.an) return zPave(o, X, Y); if (MK > 1) return paveHD(o, X, Y); const e = (Math.floor(X) % 3 === 0) || (Math.floor(Y) % 3 === 0); o.c = mulc(P.stein, e ? 0.78 : 0.95 + hash(Math.floor(X / 3), Math.floor(Y / 3), 812) * 0.12); };
const GRAVEL = (o, u, v, X, Y) => { if (RUHE.an || MK > 2) return feinKies(o, X, Y, P.kies, P.kies2, 813); o.c = mulc(KORN(X * 2, Y * 2, 813) > 0.5 ? P.kies : P.kies2, 0.9 + KORN(X * 3, Y * 3, 814) * 0.2); };
const ASPH = (o, u, v, X, Y) => { if (RUHE.an || MK > 2) return feinAsph(o, X, Y, P.asphalt, 815); o.c = mulc(P.asphalt, 0.9 + KORN(X * 2, Y * 2, 815) * 0.2); };
// Zaun mit Tor-Lücke an der Vorderkante (y) bzw. durchgehend an den anderen Kanten
function picket(m, x0, y0, x1, y1, h, col) { if (m.K > 1 || RUHE.an) return picketHD(m, x0, y0, x1, y1, h, col); const hor = Math.abs(x1 - x0) > Math.abs(y1 - y0), L = hor ? x1 - x0 : y1 - y0; const n = Math.max(1, Math.round(L / 3)); for (let k = 0; k <= n; k++) { const x = hor ? x0 + L * k / n : x0, y = hor ? y0 : y0 + L * k / n; m.box(x - 0.4, y - 0.4, 0, x + 0.4, y + 0.4, h, o => { o.c = col; }); } const r = o => { o.c = mulc(col, 0.88); }; m.tube([x0, y0, h * 0.7], [x1, y1, h * 0.7], 0.3, r); }
function frontFence(m, W, H, gx, gw, kind, col) {   // vorne und rechts niedrig (verdeckt nichts), hinten und links höher
  const f = (a, b, c, d) => kind === 'hecke' ? hedge(m, Math.min(a, c) - 0.6, Math.min(b, d) - 0.6, Math.max(a, c) + 0.6, Math.max(b, d) + 0.6, 2.4, 820 + a + b) : kind === 'draht' ? fence(m, [[a, b], [c, d]], 3.2, P.blechD, 3) : picket(m, a, b, c, d, 2, col || P.weiss);
  if (gx - gw / 2 > 1.6) f(0.9, H - 0.9, gx - gw / 2, H - 0.9); if (gx + gw / 2 < W - 1.6) f(gx + gw / 2, H - 0.9, W - 0.9, H - 0.9); f(W - 0.9, 0.9, W - 0.9, H - 0.9);
  for (const px of [gx - gw / 2, gx + gw / 2]) { m.box(px - 0.5, H - 1.4, 0, px + 0.5, H - 0.4, 2.8, o => { o.c = kind === 'draht' ? P.betonD : mulc(col || P.weiss, 0.92); }); }
}
function backHedge(m, W, H, s, h) { hedge(m, 0.4, 0.4, W - 0.4, 1.8, h || 3.4, s); hedge(m, 0.4, 0.4, 1.8, H - 1, h || 3.4, s + 1); }
function path(m, x, y0, y1, w, mat) { const mt = mat || PAVE; gnd(m, x - w / 2, y0, x + w / 2, y1, RUHE.an ? (o, u, v, X, Y, Z) => { mt(o, u, v, X, Y, Z); if (m.K === 2) o.bias += 0.7; } /* 57-KANTE: liegt auf dem Rasen (gleiche Höhe → Streifen) */ : mt); }
function mailbox(m, x, y, col) { m.tube([x, y, 0], [x, y, 3.2], 0.3, o => { o.c = P.braunD; }); m.box(x - 0.9, y - 0.6, 3.2, x + 0.9, y + 0.6, 4.6, o => { o.c = col; o.sp = 0.4; }, o => { o.c = mulc(col, 1.15); }); }
function car(m, x, y, col, ax, o) { const PK = window.WART && WART.PARK; if (PK) return PK.auto(m, x, y, col, ax, 0, o);   /* 74-MASS */
  // kleines 80er-Auto (7 lang, 3.4 breit), ax 'x' = Länge entlang X
  const body = o => { o.c = col; o.sp = 0.5; o.sh = 40; }, glass = o => { o.c = P.glasT; o.sp = 0.9; o.sh = 60; };
  if (ax === 'y') { m.box(x, y, 1, x + 3.4, y + 7, 2.8, body); m.box(x + 0.3, y + 1.6, 2.8, x + 3.1, y + 5.4, 4.4, glass, body); wheel(m, 'x', x + 3.4, y + 1.6, 1, 1, 0.6, P.chrom); wheel(m, 'x', x + 3.4, y + 5.4, 1, 1, 0.6, P.chrom); m.box(x + 0.4, y + 7, 1.6, x + 1.1, y + 7.2, 2.2, o => { o.c = P.rot; o.e = E(P.nRot, 0.3); }); m.box(x + 2.3, y + 7, 1.6, x + 3, y + 7.2, 2.2, o => { o.c = P.rot; o.e = E(P.nRot, 0.3); }); }
  else { m.box(x, y, 1, x + 7, y + 3.4, 2.8, body); m.box(x + 1.6, y + 0.3, 2.8, x + 5.4, y + 3.1, 4.4, glass, body); wheel(m, 'y', x + 1.6, y + 3.4, 1, 1, 0.6, P.chrom); wheel(m, 'y', x + 5.4, y + 3.4, 1, 1, 0.6, P.chrom); m.box(x + 7, y + 0.4, 1.6, x + 7.2, y + 1.1, 2.2, o => { o.c = P.gelb; o.e = E(P.warm, 0.3); }); m.box(x + 7, y + 2.3, 1.6, x + 7.2, y + 3, 2.2, o => { o.c = P.gelb; o.e = E(P.warm, 0.3); }); }
}
// 3×5-Pixelschrift für Schilder
const FONT = { A: ['###', '# #', '###', '# #', '# #'], B: ['###', '# #', '## ', '# #', '###'], E: ['###', '#  ', '## ', '#  ', '###'], H: ['# #', '# #', '###', '# #', '# #'], G: ['###', '#  ', '# #', '# #', '###'], I: ['#', '#', '#', '#', '#'], K: ['# #', '# #', '## ', '# #', '# #'], L: ['#  ', '#  ', '#  ', '#  ', '###'], M: ['# #', '###', '###', '# #', '# #'], N: ['## ', '# #', '# #', '# #', '# #'], O: ['###', '# #', '# #', '# #', '###'], P: ['###', '# #', '###', '#  ', '#  '], R: ['## ', '# #', '## ', '# #', '# #'], T: ['###', ' # ', ' # ', ' # ', ' # '], U: ['# #', '# #', '# #', '# #', '###'], Z: ['###', '  #', ' # ', '#  ', '###'], C: ['###', '#  ', '#  ', '#  ', '###'], D: ['## ', '# #', '# #', '# #', '## '], W: ['# #', '# #', '###', '###', '# #'], Q: ['###', '# #', '# #', '###', '  #'], V: ['# #', '# #', '# #', '# #', ' # '], X: ['# #', '# #', ' # ', '# #', '# #'], Y: ['# #', '# #', ' # ', ' # ', ' # '], S: ['###', '#  ', '###', '  #', '###'], F: ['###', '#  ', '## ', '#  ', '#  '], ' ': ['  ', '  ', '  ', '  ', '  '] };
const FONT7 = { 'A': [' ### ', '#   #', '#   #', '#####', '#   #', '#   #', '#   #'], 'B': ['#####', '#   #', '#   #', '#### ', '#   #', '#   #', '#####'], 'C': [' ####', '#    ', '#    ', '#    ', '#    ', '#    ', ' ####'], 'D': ['#### ', '#   #', '#   #', '#   #', '#   #', '#   #', '#### '], 'E': ['#####', '#    ', '#    ', '#### ', '#    ', '#    ', '#####'], 'F': ['#####', '#    ', '#    ', '#### ', '#    ', '#    ', '#    '], 'G': [' ####', '#    ', '#    ', '# ###', '#   #', '#   #', ' ####'], 'H': ['#   #', '#   #', '#   #', '#####', '#   #', '#   #', '#   #'], 'I': ['###', ' # ', ' # ', ' # ', ' # ', ' # ', '###'], 'K': ['#   #', '#  # ', '# #  ', '##   ', '# #  ', '#  # ', '#   #'], 'L': ['#    ', '#    ', '#    ', '#    ', '#    ', '#    ', '#####'], 'M': ['#   #', '## ##', '# # #', '# # #', '#   #', '#   #', '#   #'], 'N': ['#   #', '##  #', '# # #', '# # #', '#  ##', '#   #', '#   #'], 'O': [' ### ', '#   #', '#   #', '#   #', '#   #', '#   #', ' ### '], 'P': ['#### ', '#   #', '#   #', '#### ', '#    ', '#    ', '#    '], 'R': ['#### ', '#   #', '#   #', '#### ', '# #  ', '#  # ', '#   #'], 'S': [' ####', '#    ', '#    ', ' ### ', '    #', '    #', '#### '], 'T': ['#####', '  #  ', '  #  ', '  #  ', '  #  ', '  #  ', '  #  '], 'U': ['#   #', '#   #', '#   #', '#   #', '#   #', '#   #', ' ### '], 'V': ['#   #', '#   #', '#   #', '#   #', ' # # ', ' # # ', '  #  '], 'W': ['#   #', '#   #', '#   #', '# # #', '# # #', '## ##', '#   #'], 'X': ['#   #', '#   #', ' # # ', '  #  ', ' # # ', '#   #', '#   #'], 'Y': ['#   #', '#   #', ' # # ', '  #  ', '  #  ', '  #  ', '  #  '], ' ': ['  ', '  ', '  ', '  ', '  ', '  ', '  '] };
// big = hübschere 5×7-Schrift (für Schilder, auf denen sie Platz hat)
// SCHILD >> Schilder in allen 4 Drehungen lesbar. Zeigt die Wand eines Schildes in dieser Drehung vom Betrachter weg, gibt es drei Fälle:
//  frei stehende Tafel → Schrift auf der echten Rückseite der Tafel · Schild klebt an der Hauswand → dasselbe Schild noch einmal an der Rückwand
//  (Brett in der Farbe des vorderen Schildes) · Rückseite von einem eigenen Bauteil verdeckt (Schornstein, Turm, Dach-Figur) → Tafel wandert dahinter aufs Dach.
// Mehrzeilige Schilder bleiben zusammen: Im Mess-Durchgang meldet jede Zeile ihr Feld (schildMerk), daraus entsteht die Gruppe.
function schildMerk(m, f, pl, a0, w, z0, h) { if (m.rec) (m.rec.sl || (m.rec.sl = [])).push({ f, pl, a0, a1: a0 + w, z0, z1: z0 + h }); }
const SCHILD_HD_AUS = new Set();   // Modelle, deren HD-Datei die Rückseite selbst zeichnet (js/art-hd-b.js)
function schildHinten(m, f, pl, a0, w, z0, h, frei) { const rc = m.recS; if (!rc || m.rec) return null; if (f === 'y' ? (m.rot !== 1 && m.rot !== 2) : (m.rot !== 2 && m.rot !== 3)) return null;
  const g = { a0, a1: a0 + w, z0, z1: z0 + h }, sl = rc.sl || [], used = new Set(); for (let ch = 1; ch;) { ch = 0; for (const s of sl) { if (used.has(s) || s.f !== f || Math.abs(s.pl - pl) > 1.6 || s.a1 < g.a0 - 1 || s.a0 > g.a1 + 1 || s.z0 > g.z1 + 4 || s.z1 < g.z0 - 4) continue; used.add(s); ch = 1; g.a0 = Math.min(g.a0, s.a0); g.a1 = Math.max(g.a1, s.a1); g.z0 = Math.min(g.z0, s.z0); g.z1 = Math.max(g.z1, s.z1); } }
  g.a0 = Math.floor(g.a0 + 0.26); g.a1 = Math.ceil(g.a1 - 0.26); g.z0 = Math.floor(g.z0 * 2 + 0.2) / 2; g.z1 = Math.ceil(g.z1 * 2 - 0.2) / 2;   // gleiche Gruppe in normal und HD → gleiche Entscheidung
  const key = f + ':' + Math.round(g.a0 * 2) + ':' + Math.round(g.z0 * 2) + ':' + Math.round(g.z1 * 2) + ':' + Math.round(pl), mc = m._sg || (m._sg = new Map()); let R = mc.get(key);
  if (R === undefined) { R = schildPlatz(m, rc, f, pl, g.a0, g.a1 - g.a0, g.z0, g.z1 - g.z0); if (R) { R.g = g; R.p = m.K > 1 ? Math.floor(R.p * 2 + 1e-6) / 2 : Math.floor(R.p + 1e-6); } mc.set(key, R); }
  if (!R) return frei ? null : { alt: 1 }; return { p: R.p, z: z0 + R.dz, z0, bg: R.bg, wand: R.wand, neu: R.neu, R }; }
function schildPlatz(m, rc, f, pl, a0, w, z0, h) {
  const n = rc.n, hf = rc.hf, tx = m.tx || 0, ty = m.ty || 0, zt = z0 + 0.5, HXY = (X, Y) => { const i = Math.round((X + tx) * 2) + RO, j = Math.round((Y + ty) * 2) + RO; return i < 0 || j < 0 || i >= n || j >= n ? 0 : hf[j * n + i]; }, Hc = (a, q) => f === 'y' ? HXY(a, q) : HXY(q, a);
  const solid = q => { let k = 0, c = 0; for (let a = a0; a <= a0 + w + 1e-6; a += 0.5) { c++; if (Hc(a, q) >= zt) k++; } return k / c; };
  const wand = solid(pl - 1.5) >= 0.6 && solid(pl - 2.5) >= 0.6; let q = pl - 2.5; if (!wand) { q = null; for (const d of [0, -0.5, 0.5, -1, 1, -1.5]) if (solid(pl + d) >= 0.6) { q = pl + d; break; } if (q === null) return null; }
  while (q > -30 && solid(q - 0.5) >= 0.6) q -= 0.5;
  const mp = f === 'y' ? rc.wy : rc.wx, cnt = new Map(); let bg = null, bn = 0;   // Brettfarbe = Farbe des vorderen Schildes (aus dem Mess-Durchgang)
  for (const fa of [0.08, 0.3, 0.5, 0.7, 0.92]) for (const fz of [0.06, 0.5, 0.94]) { const a = a0 + w * fa, e0 = mp.get((Math.round(((f === 'y' ? a + tx : a + ty)) * 2) + RO) * 4096 + Math.round((z0 + h * fz) * 2)); if (!e0) continue; let b = null; for (const e of e0) if (e.c && Math.abs(e.p - (pl + (f === 'y' ? ty : tx))) <= 1.3 && (!b || e.p > b.p)) b = e; if (!b) continue; const k = b.c.map(x => Math.round(x * 40)).join(), c = (cnt.get(k) || 0) + 1; cnt.set(k, c); if (c > bn) { bn = c; bg = b.c; } }
  const dx = f === 'y' ? (m.rot === 1 ? 1 : -1) : -1, dy = f === 'y' ? -1 : (m.rot === 3 ? 1 : -1);   // Blickrichtung zum Betrachter (im Modell-Raster)
  const frei1 = (X, Y, Z) => { for (let t = 1; t < 46; t += 0.5) if (HXY(X + dx * t, Y + dy * t) > Z + t + 0.4) return 0; return 1; };
  const nS = Math.max(7, Math.ceil(w * 1.4)), sicht = (p, zb) => { let k = 0, c = 0; for (let i = 0; i < nS; i++) for (const fz of [0.1, 0.36, 0.64, 0.9]) { const a = a0 + w * (0.03 + 0.94 * i / (nS - 1)); c++; k += f === 'y' ? frei1(a, p, zb + h * fz) : frei1(p, a, zb + h * fz); } return k / c; };
  let hc = null; { const e0 = mp.get((Math.round(((f === 'y' ? a0 + w / 2 + tx : a0 + w / 2 + ty)) * 2) + RO) * 4096 + Math.round((z0 + h / 2) * 2)), pq = q + (f === 'y' ? ty : tx); let b = null; if (e0) for (const e of e0) if (e.c && e.p >= pq - 0.26 && (!b || e.p < b.p)) b = e; if (b) hc = b.c; }   // Farbe der Tafel-Rückseite (wie backFill sie wählt)
  const p0 = q - 0.5, r = { p: p0, dz: 0, bg, wand, neu: 0, hc }, v0 = sicht(p0, z0); if (v0 >= 0.93) return r;
  let best = null; const kand = (p, zb, wd) => { const v = sicht(p, zb); if (!best || v > best.v + 0.02) best = { v, p, dz: zb - z0, bg, wand: wd, neu: 1 }; return v >= 0.95; };
  for (let pp = p0 - 1; pp > 0; pp -= 0.5) { let s0 = 1e9, s1 = 0; for (let a = a0 - 1; a <= a0 + w + 1 + 1e-6; a += 0.5) { const v = Math.max(Hc(a, pp), Hc(a, pp + 0.5)); if (v < s0) s0 = v; if (v > s1) s1 = v; } if (s1 < 3 || s1 - s0 > 2.6) continue; if (kand(pp - 0.5, Math.ceil(s1 + 1.6), 0)) return best; }   // ebener Platz auf dem Dach dahinter
  for (let pp = p0 - 1; pp >= 1.5; pp -= 0.5) { let s1 = 0; for (let a = a0 - 1; a <= a0 + w + 1 + 1e-6; a += 0.5) s1 = Math.max(s1, Hc(a, pp), Hc(a, pp + 0.5)); if (s1 >= 3) continue; if (kand(pp - 0.5, Math.ceil(s1 + 1.6), 0)) return best; }   // kein Platz auf dem Dach: Tafel steht hinter dem Haus am Boden
  if (v0 < 0.75) { let qq = p0 - 1; while (qq > 0 && solid(qq) < 0.6) qq -= 0.5; if (qq > 0) { while (qq > -30 && solid(qq - 0.5) >= 0.6) qq -= 0.5; if (kand(qq - 0.5, z0, 1)) return best; } }   // sonst: an die Rückwand des Bauteils, das die Tafel verdeckt
  if (best && v0 < 0.75 && best.v >= v0 + 0.15) return best;   // nichts ganz frei: der deutlich bessere Platz
  return r; }
const schildLum = c => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
// normal (1 Bildpunkt je Einheit): Gerasterte Schrift tastet jede Spalte zweimal ab. Fallen die beiden Punkte auf verschiedene Bildpunkte, verschmiert die Schrift –
// schildAus schiebt den Anfang um höchstens ¾ Punkt, bis beide auf demselben Bildpunkt landen (in jeder Drehung).
function schildSx(m, X, Y) { X += m.tx || 0; Y += m.ty || 0; const r = m.rot | 0; return Math.round(m.ox + (r === 1 ? m.FB - Y - X : r === 2 ? m.FA - X - m.FB + Y : r === 3 ? Y - m.FA + X : X - Y)); }
function schildAus(m, ya, pl, a) { if (m.K > 1 || m.rec) return 0; for (const d of [0, 0.25, -0.25, 0.5]) { const s0 = ya ? schildSx(m, a + d, pl) : schildSx(m, pl, a + d), s1 = ya ? schildSx(m, a + d + 0.5, pl) : schildSx(m, pl, a + d + 0.5), s2 = ya ? schildSx(m, a + d + 1, pl) : schildSx(m, pl, a + d + 1); if (s0 === s1 && s1 !== s2) return d; } return 0; }
// Brett hinter der Rückwand-Schrift (einmal je Schild-Gruppe)
function schildBrett(m, f, h, fg, bg) { const R = h.R; if (R.brett) return 1; if (!(R.wand || R.neu) && !SCHILD_FEST && !(R.hc && Math.abs(schildLum(R.hc) - schildLum(fg)) < 0.1)) return 0;   /* frei stehend: Brett nur, wenn die Schrift auf der Tafel-Rückseite keinen Kontrast hätte */ R.brett = 1; bg = bg || R.bg; if (!bg || Math.abs(schildLum(bg) - schildLum(fg)) < 0.12) bg = schildLum(fg) > 0.25 ? lin('#2c2a2e') : P.creme;
  const g = R.g, rim = mulc(bg, 0.62), hd = m.K > 1, e = hd ? 0.3 : 0.6, st = m.h5, w = g.a1 - g.a0, hh = g.z1 - g.z0, z0 = g.z0 + R.dz;
  for (let u = -1; u <= w + 1 + 1e-6; u += st) for (let v = -1; v <= hh + 1 + 1e-6; v += st) { const o = m.reset(); o.c = (u < -1 + e || v < -1 + e || u > w + 1 - e || v > hh + 1 - e) ? rim : bg; o.bias = 0.9; o.fine = hd; if (f === 'y') m.put(g.a0 + u, R.p, z0 + v, 0, -1, 0); else m.put(R.p, g.a0 + u, z0 + v, -1, 0, 0); } return 1; }
let SCHILD_BG = null, SCHILD_AUS = 0, SCHILD_FEST = 0;   // SCHILD_FEST: Rückseite immer in der Schildfarbe (Baumarkt)
   // von signBoard gesetzt: echte Brettfarbe / bitmap soll nicht selbst eine Rückseite anlegen
// gerasterte Rückseiten-Schrift (Y-Wand: Drehung 1/2, X-Wand: Drehung 2/3)
function schildRaster(m, f, h, a0, rows, sc, fg, em) { if (m.K === 1 && sc > 0.7 && sc < 1.3) sc = 1;   /* normal: fast-1:1-Schrift punktgenau statt verwaschen */ const fn = m.K > 2, rd = m.h5, R = fn ? hdRows4(rows) : m.K > 1 ? hdRows(rows) : rows, s2 = fn ? sc / 4 : m.K > 1 ? sc / 2 : sc, H = R.length, Wd = Math.max(...R.map(r => r.length)), o = m.o, bi = h.R.brett ? 3.2 : 1.2; if (sc === 1) a0 += schildAus(m, f === 'y', h.p, a0);
  if (fn) { m.hsOn(); m.ex = (m.ex || 0) + 1; }
  for (let u = 0; u <= Wd * s2 - rd + 1e-6; u += rd) for (let vv = 0; vv <= H * s2 - rd + 1e-6; vv += rd) { const c = Math.min(Wd - 1, Math.floor(u / s2 + 1e-6)), ch = R[H - 1 - Math.min(H - 1, Math.floor(vv / s2 + 1e-6))][f === 'y' ? Wd - 1 - c : c]; if (ch !== '#') continue; m.reset(); o.c = fg; if (em) o.e = em; o.bias = bi; o.sp = 0.1; o.txt = 1; o.fine = m.K > 1; if (f === 'y') m.put(a0 + u, h.p, h.z + vv, 0, -1, 0); else m.put(h.p, a0 + u, h.z + vv, -1, 0, 0); } if (fn) { m.ex--; m.hsOff(); } }
function schildAuto(m, f, pl, a0, z0, rows, pal, sc) { if (SCHILD_AUS || rows.txt === undefined) return; const p = pal['#']; if (!p) return; const w = rows[0].length * sc, hh = rows.length * sc; if (m.rec) return schildMerk(m, f, pl, a0, w, z0, hh);
  if (!m.recS || (m.K > 1 && SCHILD_HD_AUS.has(String(m.sid).replace(/\d+$/, '')))) return; const fg = p.c || p, h = schildHinten(m, f, pl, a0, w, z0, hh, 1); if (!h) return;
  schildBrett(m, f, h, fg, SCHILD_BG); schildRaster(m, f, h, a0, rows, sc, fg, p.e || null); }
// << SCHILD
function textRows(s, big) { const F = big ? FONT7 : FONT, n = big ? 7 : 5, r = Array(n).fill(''); for (const ch of s) { const g = F[ch] || F[' ']; for (let i = 0; i < n; i++) r[i] += g[i] + ' '; } return hdTag(MIR ? r.map(x => [...x].reverse().join('')) : r, s, big, F); }
const textW = (s, big) => textRows(s, big)[0].length;
// In den Drehungen 1 und 2 sieht man Schilder von hinten: dort trägt die Rückseite denselben Schriftzug (nicht gespiegelt lesbar).
function backText(m, pl, a0, z0, rows, sc, fg, glow) { if (m.rec) return schildMerk(m, 'y', pl + 1.2, a0, rows[0].length * sc, z0, rows.length * sc); if (m.rot !== 1 && m.rot !== 2) return; { const h = schildHinten(m, 'y', pl + 1.2, a0, rows[0].length * sc, z0, rows.length * sc); if (h && !h.alt) { schildBrett(m, 'y', h, fg, SCHILD_BG); schildRaster(m, 'y', h, a0, rows, sc, fg, glow ? E(fg, glow) : null); return; } }   /* SCHILD */ if (m.K > 1) return backTextHD(m, pl, a0, z0, rows, sc, fg, glow); const H = rows.length, Wd = rows[0].length, o = m.o; for (let u = 0; u <= Wd * sc - 0.5 + 1e-6; u += m.h5) for (let vv = 0; vv <= H * sc - 0.5 + 1e-6; vv += m.h5) { const ch = rows[H - 1 - Math.min(H - 1, Math.floor(vv / sc))][Wd - 1 - Math.min(Wd - 1, Math.floor(u / sc))]; if (ch !== '#') continue; m.reset(); o.c = fg; if (glow) o.e = E(fg, glow); o.bias = 1.2; o.txt = 1; m.put(a0 + u, pl, z0 + vv, 0, -1, 0); } }
function signBoard(m, f, pl, a0, z0, txt, sc, bg, fg, glow, big) { const rows = textRows(txt, big), w = rows[0].length * sc + 1.2, h = rows.length * sc + 1.6; const px = f === 'y' && sc === 1; SCHILD_BG = bg; SCHILD_AUS = f === 'y' ? 1 : 0; try { signBoard0(m, f, pl, a0, z0, sc, bg, fg, glow, rows, w, h, px); } finally { SCHILD_BG = null; SCHILD_AUS = 0; } return w; }   // SCHILD: Brettfarbe für die Rückwand-Kopie
function signBoard0(m, f, pl, a0, z0, sc, bg, fg, glow, rows, w, h, px) { if (f === 'y' && !px) backText(m, pl - 1.2, a0 + 0.3, z0 + 0.9, rows, sc, fg, glow); Q(m, f, pl, a0, a0 + w, z0, z0 + h, (o, u, vv) => { o.c = bg; o.bias = 0.35; if (glow) o.e = E(bg, glow * 0.4); if (m.K > 1) { if (u < 0.25 || vv < 0.25 || u > w - 0.7 || vv > h - 0.7) o.c = mulc(bg, 0.62); else if (vv > h - 1.2) o.c = mulc(bg, 1.16); } }); if (px) pixText(m, pl, a0 + 0.9, z0 + 0.9, rows, fg, glow); else bitmap(m, f, pl + 0.15, a0 + 0.9, z0 + 0.9, rows, { '#': glow ? { c: fg, e: E(fg, glow) } : fg }, sc, 0.5); return w; }   // Schrift pixelgenau (jeder Buchstabe klar), nur skalierte Schilder über die alte Rasterung
// ---------- Garten-Dinge, die sich Bewohner selbst hinstellen (Feld x0,y0 … x1,y1) ----------
// 1 Wäscheleine · 2 Holzstapel · 3 Blumentöpfe · 4 Gemüsebeet · 5 Pool · 6 Teich · 7 Carport · 8 Werkstatt · 9 Schaukel · 10 Blumenbeet
function gitem(m, code, x0, y0, x1, y1, seed) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - x0, h = y1 - y0, fl = [P.rot, P.gelb, P.rosa, P.weiss, P.koralle, P.flieder];
  if (code === 1) { const a = [x0 + 0.6, cy], b = [x1 - 0.6, cy]; for (const p of [a, b]) m.tube([p[0], p[1], 0], [p[0], p[1], 6.4], 0.3, o => { o.c = P.weiss; }); m.tube([a[0], cy, 6.1], [b[0], cy, 6.1], 0.12, o => { o.c = P.blech; }); bitmap(m, 'y', cy + 0.1, a[0] + 0.8, 3.4, ['RR WW B GG', 'RR WW B GG', 'RR    B   '].map(r => r.slice(0, Math.max(4, Math.floor((w - 2.4) / 0.7)))), { R: fl[seed % 6], W: P.weiss, B: P.blau, G: P.gelb }, 0.7, 0.2); }
  else if (code === 2) { for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - (r % 2); k++) { const xx = x0 + 1.2 + k * 1.9 + (r % 2), zz = 1 + r * 1.75; m.tube([xx, cy - 1.4, zz], [xx, cy + 1.4, zz], 0.9, o => { o.c = mulc(C.wood, 0.8 + hash(r, k, 54 + seed) * 0.3); }); disc(m, 'y', cy + 1.45, xx, zz, 0.9, (o, d) => { o.c = mixc(C.straw, C.wood2, d < 0.4 ? 0.2 : 0.6); }); } m.box(x1 - 2.2, cy - 0.5, 0, x1 - 0.8, cy + 0.9, 1.6, o => { o.c = C.wood; }); m.tube([x1 - 1.5, cy + 0.2, 1.6], [x1 - 0.6, cy + 0.2, 4.4], 0.22, o => { o.c = P.braunD; }); m.box(x1 - 1.1, cy - 0.1, 4, x1 - 0.2, cy + 0.5, 4.9, o => { o.c = P.blech; o.sp = 0.6; }); }
  else if (code === 3) { for (let k = 0; k < 3; k++) { const px = x0 + 1.4 + k * (w - 2.8) / 2, py = cy + (k % 2 ? -1.2 : 0.8), r = 0.9 + (k === 1 ? 0.3 : 0); m.cyl(px, py, r, 0, 1.6 + (k === 1 ? 0.6 : 0), o => { o.c = lin('#a8623a'); }, o => { o.c = P.braunD; }); m.ell(px, py, 2.6 + (k === 1 ? 0.8 : 0), r + 0.3, r + 0.3, 1.1, (o, t, p) => { o.c = p < 1.2 ? fl[(seed + k) % 6] : P.laub; }); } }
  else if (code === 4) { m.box(x0 + 0.4, y0 + 0.6, 0, x1 - 0.4, y1 - 0.6, 0.9, o => { o.c = P.braunD; }, (o, u, v) => { const e = u < 0.6 || v < 0.6 || u > w - 1.4 || v > h - 1.8; o.c = e ? P.braun : mulc(P.erde, 0.9 + KORN(u * 2, v * 2, 61) * 0.25); }); for (let r = 0; r < 3; r++) for (let k = 0; k < Math.floor((w - 2) / 1.5); k++) { const px = x0 + 1.4 + k * 1.5, py = y0 + 1.8 + r * (h - 3.6) / 2; m.ell(px, py, 1.5, 0.6, 0.6, 0.8, (o, t, p) => { o.c = r === 1 && p < 1 ? P.rot : r === 2 && p < 0.8 ? P.orange : mulc(P.gruen, 0.9 + (k % 2) * 0.2); }); } m.tube([x0 + 0.8, y0 + 0.9, 0], [x0 + 0.8, y0 + 0.9, 5], 0.2, o => { o.c = P.holzH; }); m.ell(x0 + 0.8, y0 + 0.9, 5.4, 0.9, 0.9, 0.7, o => { o.c = P.stroh; }); }
  else if (code === 5) { const r = Math.min(w, h) / 2 - 0.5; m.cyl(cx, cy, r, 0, 2.6, (o, u, vv) => { o.c = Math.floor(u * 1.4) % 2 ? P.himmel : P.weiss; o.sp = 0.3; }, (o, X, Y) => { const d = Math.hypot(X, Y); if (d > r - 0.7) { o.c = P.weiss; return; } o.c = mixc(lin('#39a7c4'), lin('#9fe2ee'), 0.3 + 0.3 * Math.sin(X * 1.7 + Y * 1.1)); o.sp = 0.9; o.sh = 80; o.wet = 1; o.e = E(lin('#6fd0e0'), 0.08); }); m.poly([[cx + r - 0.2, cy + r * 0.3, 0], [cx + r - 0.2, cy + r * 0.3, 3.8], [cx + r - 1.6, cy + r * 0.3, 3.8]], 0.2, o => { o.c = P.chrom; o.sp = 0.7; }); m.ell(cx - 1, cy - 0.6, 3, 1.1, 1.1, 0.5, (o, t) => { o.c = Math.floor(t * 2.5) % 2 ? P.rot : P.weiss; }); }
  else if (code === 6) { gnd(m, x0 + 0.4, y0 + 0.6, x1 - 0.4, y1 - 0.6, (o, u, v, X, Y) => { const d = Math.hypot((X - cx) / (w / 2 - 0.6), (Y - cy) / (h / 2 - 0.8)); if (d > 1) { o.skip = true; return; } if (d > 0.82) { o.c = mulc(P.stein, 0.8 + hash(Math.floor(X), Math.floor(Y), 62) * 0.3); return; } o.c = mixc(C.water2, lin('#4f8f9a'), 0.4); o.sp = 1; o.sh = 120; o.wet = 1; }); for (const [ax, ay] of [[-0.55, -0.3], [0.5, 0.35], [0.1, -0.6]]) m.ell(cx + ax * w / 2, cy + ay * h / 2, 0.5, 0.9, 0.7, 0.2, o => { o.c = P.gruen; }); for (let k = 0; k < 3; k++) m.tube([x0 + 1.2 + k * 0.6, y0 + 1.4, 0], [x0 + 1.1 + k * 0.7, y0 + 1.2, 3.4 + k * 0.5], 0.16, o => { o.c = C.reed; }); m.ell(cx + 0.4, cy + 0.2, 0.7, 0.45, 0.45, 0.3, o => { o.c = P.orange; }); }
  else if (code === 7) { const cc = [P.rot, P.blau, P.senf, P.mint, P.weiss, P.orange][seed % 6]; gnd(m, x0, y0, x1, y1, PAVE); const zr = 7; for (const [px, py] of [[x0 + 0.5, y0 + 0.5], [x1 - 0.5, y0 + 0.5], [x0 + 0.5, y1 - 0.5], [x1 - 0.5, y1 - 0.5]]) m.box(px - 0.4, py - 0.4, 0, px + 0.4, py + 0.4, zr, o => { o.c = P.braun; }); car(m, cx - 1.7, cy - 3.5, cc, 'y'); m.box(x0 - 0.2, y0 - 0.2, zr, x1 + 0.2, y1 + 0.2, zr + 0.8, o => { o.c = P.braunD; }, (o, u) => { o.c = mulc(P.blech, (u % 2) < 1 ? 0.85 : 1); o.sp = 0.4; }); }
  else if (code === 8) { const wc = [P.scheune, P.zGruen, P.blau, P.senfD][seed % 4]; m.wallX(x1 - 0.6, y0 + 0.8, y1 - 1.6, 0, 6.6, mVSiding(wc, 63)); m.wallY(y1 - 1.6, x0 + 0.6, x1 - 0.6, 0, 6.6, mVSiding(wc, 64)); m.roofX(x0 + 0.6, y0 + 0.8, x1 - 0.6, y1 - 1.6, 6.6, 2.6, 0.8, rBlech(P.blechD, 65), mVSiding(wc, 66)); door(m, 'y', y1 - 1.6, cx - 2.6, 2.6, 5.4, { col: P.braunD, fr: P.weiss, step: 0 }); win(m, 'y', y1 - 1.6, cx + 0.6, 2.6, 2.4, 2.4, { fr: P.weiss, bars: 2, sill: 0, lit: 0.8, glow: P.warm }); m.box(x0 + 0.8, y1 - 1.4, 0, x0 + 2.6, y1 - 0.4, 1.4, o => { o.c = P.blechD; }); m.tube([x1 - 1.2, y1 - 1.3, 0], [x1 - 1.6, y1 - 1.5, 4.6], 0.2, o => { o.c = P.holzH; }); }
  else if (code === 9) { const fr = o => { o.c = [P.rot, P.blau, P.gelb, P.gruen][seed % 4]; o.sp = 0.5; }, z = 7.4; for (const sx of [x0 + 0.8, x1 - 0.8]) { m.tube([sx, cy - 2, 0], [sx, cy, z], 0.3, fr); m.tube([sx, cy + 2, 0], [sx, cy, z], 0.3, fr); } m.tube([x0 + 0.8, cy, z], [x1 - 0.8, cy, z], 0.3, fr); for (const k of [0.33, 0.67]) { const sx = x0 + 0.8 + (w - 1.6) * k; m.tube([sx - 0.8, cy, z], [sx - 0.8, cy + 0.6, 2.2], 0.1, o => { o.c = P.blech; }); m.tube([sx + 0.8, cy, z], [sx + 0.8, cy + 0.6, 2.2], 0.1, o => { o.c = P.blech; }); m.box(sx - 1, cy + 0.2, 2, sx + 1, cy + 1, 2.4, o => { o.c = P.holzH; }); } }
  else if (code === 10) { m.box(x0 + 0.5, y0 + 1, 0, x1 - 0.5, y1 - 1, 0.6, o => { o.c = P.stein; }, o => { o.c = P.erde; }); for (let r = 0; r < 3; r++) for (let k = 0; k < Math.floor((w - 1.6) / 1.3); k++) { const px = x0 + 1.3 + k * 1.3 + (r % 2) * 0.5, py = y0 + 2 + r * (h - 4) / 2; m.ell(px, py, 1.4, 0.7, 0.7, 0.8, (o, t, p) => { o.c = p < 1.1 ? fl[(seed + k + r * 2) % 6] : P.laub; }); } }
}
// ---------- Wohnwagen-Kette (Grundstück 2×1) ----------
function wagon(m, v, x0, x1, big) {
  const st = pick(v, [P.tuerkis, P.koralle, P.senf, P.rosaD]), dc = pick(v, [P.tuerkisD, P.koralleD, P.senfD, P.rosaD]), y0 = big ? 2.6 : 3.4, y1 = big ? 10.6 : 9.9, zt = big ? 13.2 : 12, L = x1 - x0;
  const body = (o, u, vv, X, Y, Z) => { o.c = P.weiss; if (Z > 6.4 && Z < 8.4) o.c = st; if (big && Z > 9 && Z < 9.6) o.c = dc; if (Z < 4) o.c = mulc(P.blech, 0.85); o.sp = 0.35; o.sh = 24; };
  m.box(x0, y0, 3, x1, y1, zt, body, o => { o.c = P.weiss; });
  m.ell((x0 + x1) / 2, (y0 + y1) / 2, zt, L / 2, (y1 - y0) / 2, 2.2, o => { o.c = P.weiss; o.sp = 0.4; o.sh = 24; }, null, zt);
  m.box((x0 + x1) / 2 - 1.4, (y0 + y1) / 2 - 1.2, zt + 1.6, (x0 + x1) / 2 + 1.4, (y0 + y1) / 2 + 1.2, zt + 2.6, mFlat(P.blech), o => { o.c = P.glasT; o.sp = 0.9; });
  const dx = x0 + Math.min(L * 0.58, L - 5.4);
  door(m, 'y', y1, dx, 3.4, 8, { z: 3, col: dc, fr: P.weiss, glass: 1, step: 0 }); m.box(dx - 0.2, y1, 0, dx + 3.6, y1 + 1.9, 2.6, mFlat(P.blechD), mFlat(P.blech));
  win(m, 'y', y1, x0 + 1.2, 7.6, Math.min(5, dx - x0 - 2.4), 3.4, { fr: P.blechD, bars: 1, sill: 0 });
  if (x1 - dx - 3.4 > 5) win(m, 'y', y1, dx + 4.6, 7.6, Math.min(big ? 6.5 : 4.6, x1 - dx - 6), 3.4, { fr: P.blechD, bars: 1, sill: 0, lit: 0.8, box: big ? 1 : 0 });
  win(m, 'x', x1, y0 + 1.4, 7.6, y1 - y0 - 2.8, 3.4, { fr: P.blechD, bars: 0, sill: 0, lit: 0.8 });
  wheel(m, 'y', x0 + L * 0.3, y1 + 0.3, 2.2, 2.2, 1.6, P.blech); if (L > 17) wheel(m, 'y', x0 + L * 0.3 + 4.8, y1 + 0.3, 2.2, 2.2, 1.6, P.blech);
  m.tube([x1, (y0 + y1) / 2, 3.4], [x1 + 1.5, (y0 + y1) / 2, 2.6], 0.45, o => { o.c = P.blechD; });
  antenna(m, x0 + 2, y0 + 2.5, zt + 1.6, 6); m.light(dx + 1.7, y1 + 2.5, 8, 34, P.warm, 0.8, 'lamp');
  return { st, dc, dx: dx + 1.7, y1 };
}
function wagenPlot(lv) { return (m, v) => {
  const col = v & 3, sign = (v >> 2) & 1, g0 = (v >> 3) & 15, g1 = (v >> 7) & 15, W = 32, H = 16;
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { if (Y > 10.5 || X < 3 || X > W - 3) LAWN(o, u, vv, X, Y); else GRAVEL(o, u, vv, X, Y); });
  const span = [[9.5, 22.5], [7.5, 24], [5.5, 26], [2.5, 29.5]][lv - 1], wg = wagon(m, col, span[0], span[1], lv === 4);
  picket(m, 0.9, 0.9, 0.9, H - 0.9, 2, P.braun); picket(m, 0.9, 0.9, W - 0.9, 0.9, 2, P.braun); frontFence(m, W, H, wg.dx, 4.4, 'latte', P.braun);
  path(m, wg.dx, wg.y1 + 1.9, H - 0.4, 3, GRAVEL); mailbox(m, wg.dx + 3.6, H - 1.4, wg.st);
  if (lv === 1) { m.cyl(25.5, 12.6, 0.9, 0, 3.4, o => { o.c = P.rot; o.sp = 0.5; }, o => { o.c = P.blech; }); m.box(4, 11.6, 0, 6.4, 13.4, 2.2, (o, u) => { o.c = Math.floor(u) % 2 ? wg.st : P.weiss; }); }
  if (lv === 2 || lv === 3) {   // Vorzelt: gestreifte Plane auf zwei Stangen, Klappstuhl und Tischchen darunter
    const a0 = wg.dx + 2.6, a1 = Math.min(W - 3.4, a0 + 8); awning(m, 'y', wg.y1, a0, a1, 11.4, 4.6, 2.4, wg.st, P.weiss, 2); for (const px of [a0 + 0.4, a1 - 0.4]) m.tube([px, wg.y1 + 4.5, 0], [px, wg.y1 + 4.5, 9], 0.25, o => { o.c = P.blech; o.sp = 0.5; });
    m.box(a0 + 1.2, wg.y1 + 1.4, 0, a0 + 3, wg.y1 + 3, 2.2, (o, u) => { o.c = Math.floor(u) % 2 ? wg.st : P.weiss; }); m.cyl(a0 + 5, wg.y1 + 2.4, 1.2, 2.6, 3, o => { o.c = P.weiss; }); m.tube([a0 + 5, wg.y1 + 2.4, 0], [a0 + 5, wg.y1 + 2.4, 2.6], 0.25, o => { o.c = P.blech; }); }
  if (lv >= 3) { for (let k = 0; k < 4; k++) m.ell(2.4 + k * 0.2, 3 + k * 2.2, 1.6, 1, 1, 1.2, (o, t, p) => { o.c = p < 1 ? [P.rot, P.gelb, P.rosa, P.weiss][k] : P.laub; }); }
  if (lv === 4) {   // großer 80er-Wohnwagen: Holzveranda mit Stufen, Lichterkette, Satellitenschüssel
    const a0 = wg.dx - 4.5, a1 = wg.dx + 5.5; m.box(a0, wg.y1, 0, a1, wg.y1 + 3.6, 2.6, (o, u, vv) => planks(o, u, vv, 831, true), (o, u, vv) => planks(o, u, vv, 832, false)); m.box(wg.dx - 1.6, wg.y1 + 3.6, 0, wg.dx + 1.6, wg.y1 + 4.8, 1.3, (o, u, vv) => planks(o, u, vv, 833, true));
    for (const px of [a0 + 0.3, a1 - 0.3]) m.tube([px, wg.y1 + 3.4, 2.6], [px, wg.y1 + 3.4, 10.6], 0.3, o => { o.c = P.weiss; }); awning(m, 'y', wg.y1, a0 - 0.4, a1 + 0.4, 12.2, 3.9, 1.6, wg.dc, P.weiss, 2);
    for (let k = 0; k < 6; k++) m.ell(a0 + 0.8 + k * (a1 - a0 - 1.6) / 5, wg.y1 + 3.6, 9.6 - (k % 2) * 0.5, 0.4, 0.4, 0.4, o => { const c = [P.nGelb, P.nPink, P.nCyan][k % 3]; o.c = c; o.e = E(c, 2.2); });
    dish(m, span[1] - 3.5, 4.2, 13.6); m.light(wg.dx, wg.y1 + 3, 9, 40, P.warm, 0.7, 'lamp'); }
  if (g0) gitem(m, g0, 1.8, 10.6, Math.max(9, wg.dx - 4.6) > 9.5 ? 9.2 : 8.6, 15, col + 1);
  if (g1) gitem(m, g1, Math.min(W - 9.2, Math.max(wg.dx + 5.8, 22.6)), 10.6, W - 1.8, 15, col + 3);
  if (sign) {   // Schild „TRAILER PARK“ auf zwei hohen Pfosten hinter dem Wagen, mit Lämpchen
    for (const px of [2, 30]) m.tube([px, 1.2, 0], [px, 1.2, 13.4], 0.4, o => { o.c = P.braunD; }); Q(m, 'y', 1.4, 1.4, 30.6, 13.2, 24.2, (o, u, vv) => { o.bias = 0.3; const e = u < 0.5 || vv < 0.5 || u > 28.7 || vv > 10.5; o.c = e ? P.nGelb : P.tuerkisD; if (e) o.e = E(P.nGelb, (Math.floor(u + vv) % 2) ? 1.6 : 0.3); });
    bitmap(m, 'y', 2, 2.6, 18.8, textRows('TRAILER'), { '#': { c: P.weiss, e: E(P.nGelb, 0.9) } }, 1, 0.5); bitmap(m, 'y', 2, 8.6, 13.6, textRows('PARK'), { '#': { c: P.nPink, e: E(P.nPink, 1.4) } }, 1, 0.5); m.light(16, 4, 19, 34, P.nGelb, 0.4, 'neon'); }
  m.door = [wg.dx / 16, H / 16 + 0.2];
}; }
for (let lv = 1; lv <= 4; lv++) def('wagen' + lv, 2, 1, 64, wagenPlot(lv));
// ---------- Holzhütte → Häuschen → Einfamilienhaus → mit Wintergarten → Landhaus (Grundstück 2×2) ----------
function hausPlot(lv) { return (m, v) => {
  const col = v & 3, g = [(v >> 2) & 15, (v >> 6) & 15, (v >> 10) & 15], W = 32, H = 32;
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, LAWN); backHedge(m, W, H, 840 + lv); let dx = 19.4, fy = 17.5;
  const wc = pick(col, [P.creme, P.himmel, P.rosa, P.mint]), rc = pick(col, [TILES[0], TILES[2], TILES[1], TILES[0]]), ac = pick(col, [P.zGruen, P.blau, P.rosaD, P.tuerkisD]);
  if (lv === 1) { const d = sub(m, 'cabin', col, 9, 5); dx = d ? d[0] : 19.4; fy = 17.6; }
  else {
    const D = [null, null, { x0: 9, x1: 25, y0: 5, y1: 16.5, wh: 12, rise: 6 }, { x0: 7, x1: 26.5, y0: 4, y1: 17, wh: 14.5, rise: 8 }, { x0: 7, x1: 26.5, y0: 4, y1: 17, wh: 14.5, rise: 8 }, { x0: 5, x1: 28, y0: 3.4, y1: 17, wh: 22, rise: 6.5 }][lv], { x0, x1, y0, y1, wh } = D; fy = y1;
    const wall = (o, u, vv, X, Y, Z) => { if (Z < 2.4) return mKlinker(P.klinker, P.klinker2, 851)(o, u, vv); mPutz(wc, 852)(o, u, vv, X, Y, 9); if (lv === 5 && Z > 11 && Z < 11.8) o.c = mulc(P.weiss, 0.92); };
    m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
    if (lv === 5) m.hip(x0, y0, x1, y1, wh, D.rise, 1.6, rTiles(rc, 853)); else m.roofX(x0, y0, x1, y1, wh, D.rise, 1.5, rTiles(rc, 853), mPutz(wc, 854, wc));
    chimney80(m, x0 + 3, y0 + 2.5, x0 + 5.6, y0 + 5, wh + 2, wh + D.rise + 4);
    dx = lv === 5 ? 16.5 : x0 + (x1 - x0) * 0.56;
    door(m, 'y', y1, dx - 2, 4, 9.4, { col: ac, fr: P.weiss, glass: lv >= 3 ? 1 : 0, arch: lv === 5 });
    win(m, 'y', y1, x0 + 1.8, 4, 4.4, 5, { fr: P.weiss, sh: ac, box: 1, light: 0.8 });
    if (x1 - dx - 2 > 6.5) win(m, 'y', y1, dx + 3.6, 4, Math.min(4.4, x1 - dx - 5.4), 5, { fr: P.weiss, sh: lv >= 3 ? ac : null, box: lv >= 3 ? 1 : 0 });
    win(m, 'x', x1, y0 + 2.4, 4, 4.2, 5, { fr: P.weiss, sh: ac, light: 0.7 }); if (y1 - y0 > 12) win(m, 'x', x1, y0 + 8, 4, 3, 5, { fr: P.weiss, lit: 0.3 });
    if (lv === 3 || lv === 4) {   // Gaube mit Fenster im Dach, kleines Vordach über der Tür
      const gx = x0 + 3.4; m.box(gx, y1 - 4.6, wh + 1.5, gx + 5.4, y1 - 0.6, wh + 6.4, mPutz(wc, 855), rTiles(rc, 856)); win(m, 'y', y1 - 0.6, gx + 1, wh + 2.2, 3.4, 3.4, { fr: P.weiss, sill: 0, lit: 0.9 });
      m.box(dx - 3, y1, 10.4, dx + 3, y1 + 2.4, 11.1, mFlat(P.braunD), rTiles(rc, 857)); for (const px of [dx - 2.7, dx + 2.7]) m.tube([px, y1 + 2.1, 0], [px, y1 + 2.1, 10.4], 0.3, o => { o.c = P.weiss; }); }
    if (lv === 4) {   // Wintergarten: verglaster Anbau rechts vorne mit Pflanzen darin
      const a0 = x1 - 8.5, a1 = x1 + 0.5, b1 = y1 + 6.5; const gl = (o, u, vv) => { const e = (u % 2.8) < 0.5 || vv < 1 || (vv % 4.4) < 0.4; o.c = e ? P.weiss : P.glas; if (!e) { o.sp = 0.9; o.sh = 60; o.e = E(P.warm, 0.5); } o.bias = 0.2; };
      m.wallY(b1, a0, a1, 0, 8.4, gl); m.wallX(a1, y1, b1, 0, 8.4, gl); for (let t = 0; t <= 1.001; t += 0.06) for (let X = a0; X <= a1; X += m.h5) { const o = m.reset(); const e = ((X - a0) % 2.8) < 0.5; o.c = e ? P.weiss : P.glasT; o.sp = 0.8; o.bias = 0.3; m.put(X, y1 + t * (b1 - y1), 11.6 - t * 3.2, 0, 3.2, 6.5); }
      m.ell(a0 + 2.5, y1 + 3, 5.4, 1.6, 1.4, 2.4, o => { o.c = P.gruen; o.e = E(P.warm, 0.05); }); m.light((a0 + a1) / 2, b1 + 1, 6, 30, P.warm, 0.6, 'win'); }
    if (lv === 5) {   // Landhaus: Obergeschoss, Säulen-Vordach mit Balkon, Fensterläden, Dachgaube
      for (const wx of [x0 + 1.8, dx - 1.7, x1 - 6.2]) win(m, 'y', y1, wx, 13.6, wx === dx - 1.7 ? 3.4 : 4.4, 5.4, { fr: P.weiss, sh: wx === dx - 1.7 ? null : ac, sill: 0, lit: wx === x0 + 1.8 ? 0.9 : 0.4 });
      win(m, 'x', x1, y0 + 2.4, 13.6, 4.2, 5.4, { fr: P.weiss, sh: ac }); win(m, 'x', x1, y0 + 8.4, 13.6, 3, 5.4, { fr: P.weiss, lit: 0.8 });
      m.box(dx - 4.4, y1, 11, dx + 4.4, y1 + 3.6, 11.8, mFlat(P.weiss), mFlat(P.cremeD)); for (const px of [dx - 4, dx + 4]) m.cyl(px, y1 + 3.1, 0.55, 0, 11, o => { o.c = P.weiss; o.sp = 0.2; });
      Q(m, 'y', y1 + 3.6, dx - 4.4, dx + 4.4, 11.8, 14.2, (o, u, vv) => { o.bias = 0.2; if (vv > 1.9) { o.c = P.weiss; return; } if ((u % 1.1) > 0.45) { o.skip = true; return; } o.c = P.weiss; });
      m.box(x1 - 9, y1 - 5, wh + 1.2, x1 - 4, y1 - 1.6, wh + 5.6, mPutz(wc, 858), rTiles(rc, 859)); win(m, 'y', y1 - 1.6, x1 - 8.2, wh + 1.8, 3.4, 3, { fr: P.weiss, sill: 0, lit: 0.7 }); m.light(dx, y1 + 4, 9, 44, P.warm, 0.9, 'lamp'); }
    m.light(dx, y1 + 2.5, 8, 36, P.warm, 0.8, 'lamp');
  }
  path(m, dx, fy + (lv === 5 ? 3.6 : lv >= 3 ? 2.4 : 0.8), H - 0.4, 3.2); frontFence(m, W, H, dx, 4.6, 'latte', P.weiss); mailbox(m, dx + 3.8, H - 1.5, ac);
  if (lv >= 2) { m.ell(dx - 3.6, H - 2.6, 1.6, 1.3, 1.1, 1.3, (o, t, p) => { o.c = p < 0.9 ? P.rosa : P.laub; }); }
  if (lv >= 4) tree(m, 4.6, 4.8, 0.72, P.laub, P.laub2, P.laubH, 861);
  // Garten-Felder: vorne links, vorne rechts, links neben dem Haus
  const FRy = lv === 4 ? 24.6 : 20.4; if (g[0]) gitem(m, g[0], 2.6, 20.6, dx - 3.4, 29.8, col + 2);
  if (g[1]) gitem(m, g[1], dx + 3.6 + (lv === 1 ? 0 : 1.6), FRy, 30, 29.8, col + 4);
  if (g[2] && lv < 5) gitem(m, g[2], 2.2, 7, lv >= 3 ? 6.4 : 8.4, 18, col + 5);
  m.door = [dx / 16, H / 16 + 0.2];
}; }
for (let lv = 1; lv <= 5; lv++) def('haus' + lv, 2, 2, [70, 74, 80, 80, 90][lv - 1], hausPlot(lv));
// ---------- Siedlungshaus → Mehrfamilienhaus → Wohnblock → Hochhaus (Grundstück 3×2); v = wie viele Wohnungen Licht haben (0–4 Viertel) ----------
function aptPlot(lv) { return (m, v) => {
  const W = 48, H = 32, frac = lv === 1 ? 1 : (v & 7) / 4;
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { if (Y > 23.5 && X > 27) ASPH(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); if (Y > 23.5 && X > 27 && (Math.abs(X - 34.5) < 0.3 || Math.abs(X - 41) < 0.3) && Y < 30) o.c = P.weiss; });
  hedge(m, 0.4, 0.4, W - 0.4, 1.6, 3, 870 + lv); hedge(m, 0.4, 0.4, 1.6, H - 1, 3, 871 + lv); let dx = 24, fy = 21;
  if (lv === 1) { const d = sub(m, 'estate', v & 15, 8, -2.5); dx = d ? d[0] : 24; fy = 22.5; }
  else {
    const F = [0, 0, 3, 5, 8][lv], fh = 8.6, x0 = lv === 4 ? 9 : 4, x1 = lv === 4 ? 39 : 44, y0 = 3, y1 = lv === 4 ? 20 : 19, wh = F * fh + 2.4, wc = lv === 2 ? P.creme : lv === 3 ? P.weiss : P.beton, bc = [P.koralle, P.tuerkis, P.senf, P.rosa, P.mint, P.himmel, P.flieder, P.orange];
    const wall = (o, u, vv, X, Y, Z) => { if (Z < 2.6) return mKlinker(P.klinker, P.klinker2, 872)(o, u, vv); if (lv === 4) mWasch(wc, 873)(o, u, vv); else mPutz(wc, 873)(o, u, vv, X, Y, 9); const k = (Z - 2.4) % fh; if (k < 0.6 && Z > 4) o.c = mulc(lv === 2 ? P.weiss : P.betonD, 0.95); };
    m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
    if (lv === 2) { m.roofX(x0, y0, x1, y1, wh, 6.5, 1.4, rTiles(TILES[0], 874), mPutz(wc, 875, wc)); chimney80(m, x0 + 5, y0 + 3, x0 + 7.6, y0 + 5.6, wh + 2.5, wh + 10); chimney80(m, x1 - 8, y0 + 3, x1 - 5.4, y0 + 5.6, wh + 2.5, wh + 10); antenna(m, 26, 8, wh + 5, 8); }
    else { flat(m, x0, y0, x1, y1, wh, 1.4, rKies(P.kies, 876), mFlat(P.betonD)); m.box(dx - 4, y0 + 3, wh, dx + 4, y0 + 9, wh + 5, mWasch(P.beton, 877), mFlat(P.betonD)); antenna(m, x0 + 5, y0 + 5, wh + 1.4, 9); dish(m, x1 - 5, y0 + 5, wh + 1.4);
      if (lv === 4) { m.tube([dx, y0 + 6, wh + 5], [dx, y0 + 6, wh + 15], 0.4, o => { o.c = P.blechD; o.sp = 0.5; }); m.ell(dx, y0 + 6, wh + 15.6, 0.8, 0.8, 0.8, o => { o.c = P.rot; o.e = E(P.nRot, 3); }); m.light(dx, y0 + 6, wh + 15, 30, P.nRot, 0.5, 'neon'); } }
    // Treppenhaus in der Mitte mit Glasstreifen, Haustür mit Vordach
    const sy = y1 + 1.8; m.wallY(sy, dx - 3.2, dx + 3.2, 0, wh - 1, mPutz(lv === 2 ? P.weiss : P.betonD, 878)); m.wallX(dx + 3.2, y1, sy, 0, wh - 1, mPutz(P.weiss, 879)); m.top(dx - 3.2, y1, dx + 3.2, sy, wh - 1, mFlat(P.betonD));
    Q(m, 'y', sy + 0.2, dx - 1, dx + 1, 10.6, wh - 2.4, (o, u, vv) => { o.bias = 0.25; const e = (vv % 2.8) < 0.4; o.c = e ? P.blechD : P.glas; o.sp = 0.9; o.sh = 50; if (!e) o.e = E(P.warm, frac > 0 ? 0.55 : 0.06); });
    door(m, 'y', sy, dx - 1.8, 3.6, 8.6, { col: P.zBraun, glass: 2, fr: P.weiss, stepC: P.beton }); m.box(dx - 3.6, sy, 9.3, dx + 3.6, sy + 2.4, 10, mFlat(P.betonD), mFlat(P.beton));
    // Wohnungen: je Stockwerk links und rechts vom Treppenhaus Fenster + Balkon in eigener Farbe; Licht nur in bewohnten
    for (let f = 0; f < F; f++) for (const side of [0, 1]) { const z = 3.6 + f * fh, n = lv === 4 ? 2 : 3, xa = side ? dx + 4.4 : x0 + 1.6, xb = side ? x1 - 1.6 : dx - 4.4, sw = (xb - xa) / n, lit = hash(f, side, 880 + lv) < frac, c = bc[(f * 2 + side) % 8];
      for (let k = 0; k < n; k++) { const wx = xa + k * sw + (sw - 3.6) / 2, l2 = lit && hash(f * 7 + k, side, 881) < 0.75; win(m, 'y', y1, wx, z, 3.6, 4.8, { bars: 1, fr: P.weiss, sill: 0, lit: l2 ? 0.9 : 0, light: l2 && f < 2 && k === 1 ? 0.6 : 0, inner: (o, u) => { if (u < 1) { o.c = c; if (l2) o.e = E(P.warm, 0.4); } else if (!l2) o.c = lin('#39424e'); } }); }
      if (f > 0 && lv >= 3) { const ba = side ? xb - sw * 1.6 : xa, bb = ba + sw * 1.6; m.box(ba, y1, z - 1.6, bb, y1 + 2, z - 1, mFlat(P.betonD), mFlat(P.beton)); Q(m, 'y', y1 + 2, ba, bb, z - 1, z + 1.6, (o, u) => { o.bias = 0.2; o.c = mulc(c, (u % 2) < 0.3 ? 0.8 : 1); o.sp = 0.2; }); }
      else if (f === 0) awning(m, 'y', y1, xa + 0.4, xa + sw * 1.3, 9.4, 1.5, 0.7, c, P.weiss);
      if (lit && f % 2 === 0 && f < 6) m.light((xa + xb) / 2, y1 + 1.5, z + 3, 24, P.warm, 0.55, 'lamp'); }
    for (let f = 0; f < F; f++) for (const wy of [y0 + 3, y0 + 10]) { const l2 = hash(f, wy, 882) < frac * 0.7; win(m, 'x', x1, wy, 3.6 + f * fh, 3.4, 4.8, { bars: 1, fr: P.weiss, sill: 0, lit: l2 ? 0.8 : 0.05, light: 0 }); }
    for (let k = 0; k < 4; k++) m.box(dx + 4 + (k % 2) * 1.5, sy - 1.6, 5 + (k >> 1) * 1.7, dx + 5.2 + (k % 2) * 1.5, sy - 1, 6.3 + (k >> 1) * 1.7, o => { o.c = bc[k]; o.sp = 0.4; });
    m.light(dx, sy + 1.6, 8.4, 30, P.warm, 0.8, 'lamp'); fy = sy;
    // 31-BUG: Rückseiten in den Drehungen – jedes Geschoss mit Fensterreihe (lange und kurze Rückwand), ab Stufe 3 Balkone, Licht nur in bewohnten Fenstern
    m.rueck = mm => { const o = mm.o, HDF = mm.K > 1, st = HDF ? 0.25 : 0.5;
      const put = (ax, pl, u, Z, fn) => { mm.reset(); o.bias = 0.35; o.fine = HDF; fn(o); if (ax) mm.put(pl, u, Z, -1, 0, 0); else mm.put(u, pl, Z, 0, -1, 0); };
      const fenster = (ax, pl, u0, z0, w, lit, c) => { for (let a = 0; a <= w + 1e-6; a += st) for (let b = 0; b <= 4.8 + 1e-6; b += st) put(ax, pl, u0 + a, z0 + b, q => { if (b < 0.5) { q.c = mulc(P.betonD, 0.85); return; } if (a < 0.4 || a > w - 0.4 || b > 4.4 || (Math.abs(a - w / 2) < 0.15 && b > 2.6)) { q.c = lin('#e8e4da'); q.sp = 0.3; return; } if (b > 3.5 && (a < 1.0 || a > w - 1.0)) { q.c = c; if (lit) q.e = E(P.warm, 0.4); return; } q.c = lit ? lin('#ffe0a0') : lin('#3a4452'); q.sp = 0.35; q.sh = 20; if (lit) q.e = E(P.warm, 0.9); }); };
      for (let f = 0; f < F; f++) { const z = 3.6 + f * fh, c = bc[(f * 3 + 1) % 8];
        if (f > 0) for (let a = x0 + 2.2, k = 0; a + 4.2 < x1 - 1.4; a += 6.4, k++) { const lit = hash(f * 11 + k, 7, 890 + lv) < frac * 0.8; fenster(0, y0 - 0.05, a, z, 4.2, lit, c);
          if (lv >= 3 && (k + f) % 2 === 0) { const ua = a - 0.8, ub = a + 5; for (let u = ua; u <= ub + 1e-6; u += st) for (let Z = z - 1.8; Z <= z + 0.9 + 1e-6; Z += st) put(0, y0 - 1.8, u, Z, q => { q.c = Z > z + 0.5 ? lin('#e8e4da') : Z < z - 1.4 ? mulc(P.betonD, 0.8) : mulc(c, (Math.floor(u * 2) % 3) < 1 ? 0.82 : 1); q.sp = 0.2; });
            for (const u of [ua, ub]) for (let y = y0 - 1.8; y <= y0 + 1e-6; y += st) for (let Z = z - 1.8; Z <= z + 0.9 + 1e-6; Z += st) { mm.reset(); o.bias = 0.35; o.fine = HDF; o.c = mulc(c, 0.7); mm.put(u, y, Z, u === ua ? -1 : 1, 0, 0); } } }
        for (const wy of [y0 + 3, y0 + 10]) { const lit = hash(f, wy, 891 + lv) < frac * 0.7; fenster(1, x0 - 0.05, wy, z, 4, lit, c); } } };
  }
  // Hof: Weg, Parkplatz mit Autos, Fahrradständer, Wäschestangen / Sandkasten / Bank – wächst mit dem Haus
  path(m, dx, fy + 1.2, H - 0.4, 3.4); frontFence(m, W, H, dx, 5, 'hecke');
  const cars = [1, 1, 2, 2][lv - 1]; for (let k = 0; k < cars; k++) { const q = lv === 1 && WART.PARK; /* 74-MASS: vor dem tiefen Haus steht es längs */ car(m, q ? 33 : 29.6 + k * 6.6 + 1.3, q ? 26 : 24.4, [P.rot, P.blau, P.senf][(k + lv) % 3], q ? 'x' : 'y'); }
  if (lv <= 2) gitem(m, 1, 3, 23.5, 12, 27.5, lv + 1); if (lv === 2) gitem(m, 10, 13.5, 24, 20, 29.5, 3);
  if (lv >= 3) { m.box(4, 23, 0, 12, 30, 0.9, (o, u, vv) => planks(o, u, vv, 883, true), (o, u, vv) => { const e = u < 0.7 || vv < 0.7 || u > 7.3 || vv > 6.3; o.c = e ? P.holzH : mulc(P.stroh, 0.95 + KORN(u * 2, vv * 2, 884) * 0.12); }); m.ell(7, 26, 1.3, 0.8, 0.8, 0.5, o => { o.c = P.rot; }); m.ell(9.4, 27.6, 1.2, 0.5, 0.5, 0.4, o => { o.c = P.blau; }); gitem(m, 9, 13.5, 23.5, 20.5, 29.5, 1); }
  if (lv === 4) { bench(m, 3.4, 20.2, 'x', P.zGruen); bin(m, 27.2, 22.4, P.orange); lampGlobe(m, 21.4, 30, 9, P.warm); m.light(21.4, 30, 9, 50, P.warm, 0.9, 'lamp'); }
  m.door = [dx / 16, H / 16 + 0.2];
}; }
[124, 100, 118, 148].forEach((top, i) => def('apt' + (i + 1), 3, 2, top, aptPlot(i + 1)));
// ---------- Studentenwohnheim (Abschnitt 17): Klinkerbau, bunte Vorhänge, Fahrräder, Poster; wächst nach oben (Grundstück 3×2) ----------
function bike(m, x, y, col) { for (const dx of [0, 3.2]) m.cyl(x + dx, y, 1.2, 0.2, 0.5, o => { o.c = P.schwarz; o.sp = 0.3; }, o => { o.c = P.blechD; }); m.tube([x, y, 1.4], [x + 3.2, y, 1.4], 0.25, o => { o.c = col; o.sp = 0.5; }); m.tube([x + 1.4, y, 1.4], [x + 1.2, y, 2.8], 0.22, o => { o.c = col; }); m.box(x + 0.8, y - 0.4, 2.8, x + 1.8, y + 0.4, 3.1, o => { o.c = P.schwarz; }); m.tube([x + 3, y, 1.4], [x + 3, y, 3.2], 0.2, o => { o.c = P.blech; }); }
function dormPlot(lv) { return (m, v) => {
  const W = 48, H = 32, F = lv + 1, fh = 8, x0 = 6, x1 = 40, y0 = 3, y1 = 18, wh = F * fh + 1.6, bc = [P.koralle, P.tuerkis, P.senf, P.flieder, P.mint, P.orange, P.rosa, P.himmel];
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { if (Y > 21 && X > 15 && X < 30) PAVE(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  hedge(m, 0.4, 0.4, W - 0.4, 1.6, 3, 1601 + lv); hedge(m, 0.4, 0.4, 1.6, H - 1, 3, 1602 + lv);
  const wall = (o, u, vv, X, Y, Z) => { mKlinker(lv >= 3 ? P.klinker2 : P.klinker, lv >= 3 ? P.klinker : P.klinker2, 1603)(o, u, vv); const k = (Z - 1) % fh; if (k < 0.7 && Z > 3) o.c = mulc(P.beton, 0.95); };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  if (lv === 1) { m.roofX(x0, y0, x1, y1, wh, 6, 1.4, rTiles(TILES[2], 1604), wall); chimney80(m, x0 + 4, y0 + 3, x0 + 6.6, y0 + 5.6, wh + 2, wh + 8); }
  else { flat(m, x0, y0, x1, y1, wh, 1.4, rKies(P.kies, 1605), mFlat(P.betonD)); antenna(m, x0 + 4, y0 + 4, wh + 1.4, 8); if (lv >= 3) dish(m, x1 - 4, y0 + 4, wh + 1.4);
    if (lv === 4) { for (let k = 0; k < 7; k++) { const lx = x0 + 3 + k * 4.6; m.ell(lx, y1 - 1.5, wh + 5.2 - (k % 2) * 0.6, 0.45, 0.45, 0.45, o => { o.c = bc[k]; o.e = E(bc[k], 2.2); }); } m.tube([x0 + 2, y1 - 1.5, wh + 5.4], [x1 - 2, y1 - 1.5, wh + 5.4], 0.12, o => { o.c = P.schwarz; }); for (const px of [x0 + 2, x1 - 2]) m.tube([px, y1 - 1.5, wh], [px, y1 - 1.5, wh + 5.6], 0.25, o => { o.c = P.blechD; }); m.box(x0 + 10, y0 + 4, wh + 1.4, x0 + 16, y0 + 8, wh + 2.4, o => { o.c = P.koralle; }); m.light((x0 + x1) / 2, y1 - 1.5, wh + 5, 50, P.warm, 0.8, 'lamp'); } }
  // Fenster: jedes Zimmer eine eigene Vorhangfarbe, Licht zufällig (Studenten sind nachts wach)
  for (let f = 0; f < F; f++) { const z = 2.6 + f * fh, n = 6; for (let k = 0; k < n; k++) { const wx = x0 + 2 + k * 5.4; if (f === 0 && k >= 2 && k <= 3) continue; const c = bc[(f * 3 + k + v) % 8], l2 = hash(f * 9 + k, v, 1606) < 0.7;
    win(m, 'y', y1, wx, z, 3.4, 4.6, { bars: 1, fr: P.weiss, sill: 0, lit: l2 ? 1 : 0, inner: (o, u, vv) => { if (u < 1.1 || u > 2.3) { o.c = c; if (l2) o.e = E(c, 0.5); } } }); }
    for (const wy of [y0 + 3, y0 + 9]) win(m, 'x', x1, wy, z, 3.4, 4.6, { bars: 1, fr: P.weiss, sill: 0, lit: hash(f, wy, 1607) < 0.6 ? 0.8 : 0 }); }
  // Poster und Wimpel an der Fassade, Eingang mit Vordach, Fahrräder
  const dx = 23; door(m, 'y', y1, dx - 2, 4, 7.4, { col: P.tuerkis, glass: 2, fr: P.weiss, stepC: P.beton }); m.box(dx - 3.6, y1, 7.8, dx + 3.6, y1 + 2.4, 8.4, mFlat(P.betonD), mFlat(P.beton));
  signBoard(m, 'y', y1 + 0.3, dx - 5.4, 9.2, 'UNI', 0.9, P.koralle, P.weiss, 1.2);
  if (lv >= 2) Q(m, 'y', y1 + 0.3, x0 + 2.4, x0 + 6, fh + 3, fh + 7.4, (o, u, vv) => { o.bias = 0.3; o.c = vv > 2.5 ? P.gelb : P.schwarz; if (Math.hypot(u - 1.8, vv - 3.2) < 0.9) o.c = P.koralle; });
  const nb = [1, 2, 3, 4][lv - 1]; for (let k = 0; k < nb; k++) bike(m, 30 + k * 4.4, 23 + (k % 2) * 0.6, bc[k + 2]);
  m.tube([29, 21.6, 1.6], [30 + nb * 4.4, 21.6, 1.6], 0.2, o => { o.c = P.blech; o.sp = 0.6; });
  if (lv >= 3) { bench(m, 4, 24, 'x', P.koralle); bin(m, 9, 22.5, P.tuerkis); } if (lv >= 2) tree(m, 8, 27, 0.8, P.laub, P.laub2, P.laubH, 1608 + lv);
  path(m, dx, y1 + 2.4, H - 0.4, 4); frontFence(m, W, H, dx, 6, 'hecke'); m.light(dx, y1 + 2.4, 7.4, 36, P.warm, 0.85, 'lamp');
  m.door = [dx / 16, H / 16 + 0.2];
}; }
[86, 104, 120, 140].forEach((top, i) => def('dorm' + (i + 1), 3, 2, top, dormPlot(i + 1)));
// ---------- Seniorenwohnheim (Abschnitt 17): heller Putz, Balkone mit Blumenkästen, Garten mit Bänken und Teich ----------
function seniorPlot(lv) { return (m, v) => {
  const W = 48, H = 32, F = lv, fh = 8.4, x0 = 4, x1 = lv >= 3 ? 34 : 32, y0 = 3, y1 = 16, wh = F * fh + 2, wc = [P.creme, P.creme, P.senf, P.creme][lv - 1];
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { if (Y > 19 && X > 15 && X < 21) GRAVEL(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  hedge(m, 0.4, 0.4, W - 0.4, 1.6, 3.2, 1621 + lv); hedge(m, 0.4, 0.4, 1.6, H - 1, 3.2, 1622 + lv);
  const wall = mPutz(wc, 1623, P.stein);
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  if (lv <= 2) m.roofX(x0, y0, x1, y1, wh, 6, 1.6, rTiles(TILES[0], 1624), wall); else flat(m, x0, y0, x1, y1, wh, 1.4, rKies(P.kies2, 1625), mFlat(P.stein));
  if (lv === 4) { m.box(x1 - 12, y0 + 2, wh, x1 - 2, y1 - 2, wh + 6, (o, u, vv, X, Y, Z) => { o.c = P.glas; o.sp = 0.9; o.sh = 60; o.e = E(P.warm, 0.35); if ((u % 2.5) < 0.3 || Z > wh + 5.6) o.c = P.weiss; }, mFlat(P.weiss)); tree(m, x1 - 7, y0 + 7, 0.35, P.laub, P.laub2, P.laubH, 1626); }
  const dx = 18;
  for (let f = 0; f < F; f++) { const z = 3 + f * fh; for (let k = 0; k < 5; k++) { const wx = x0 + 2 + k * 5.6; if (f === 0 && Math.abs(wx + 1.7 - dx) < 3.5) continue; win(m, 'y', y1, wx, z, 3.4, 4.4, { fr: P.zGruen, bars: 1, sh: lv <= 2 ? P.zGruen : null, lit: hash(f, k, 1627 + v) < 0.55 ? 0.8 : 0, box: (k + f) % 2, inner: (o, u, vv) => { if (vv > 3.2) o.c = P.rosa; } }); }
    win(m, 'x', x1, y0 + 4, z, 3.4, 4.4, { fr: P.zGruen, bars: 1, lit: 0.6, box: f % 2 });
    if (f > 0) { m.box(x0 + 1.4, y1, z - 1.6, x0 + 12.6, y1 + 2.2, z - 1, mFlat(P.stein), mFlat(P.stein)); Q(m, 'y', y1 + 2.2, x0 + 1.4, x0 + 12.6, z - 1, z + 1.4, (o, u) => { o.bias = 0.2; o.c = (u % 1.4) < 0.35 ? P.weiss : P.zGruen; }); } }
  // Eingang mit Rampe und Vordach, Garten: Bänke, Teich, Blumenbeete, Laterne
  door(m, 'y', y1, dx - 2.4, 4.8, 7.6, { col: P.zGruen, glass: 2, fr: P.weiss, dbl: 1, stepC: P.stein }); m.box(dx - 4, y1, 8, dx + 4, y1 + 3, 8.6, mFlat(P.zRot), mFlat(P.zRot2));
  m.box(dx + 2.8, y1 + 0.2, 0, dx + 8, y1 + 2.6, 0.8, mFlat(P.stein), mFlat(P.stein));
  bench(m, 6, 23, 'x', P.zGruen); if (lv >= 2) bench(m, 25, 24, 'x', P.braunD);
  m.cyl(38, 25, 3.6 + lv * 0.3, 0, 0.5, o => { o.c = P.wasser || P.glas; o.sp = 0.9; o.sh = 60; }, o => { o.c = mulc(P.himmel, 0.8); o.sp = 0.9; o.sh = 60; });
  for (let k = 0; k < 2 + lv; k++) m.ell(8 + k * 3, 28.6, 0.8, 0.9, 0.9, 0.8, o => { o.c = [P.rot, P.rosa, P.gelb, P.weiss, P.flieder][k % 5]; });
  if (lv >= 2) tree(m, 42, 8, 0.9, P.laub, P.laub2, P.laubH, 1628 + lv); if (lv >= 3) tree(m, 4, 14, 0.6, P.laub, P.laub2, P.laubH, 1629);
  lampGlobe(m, 24, 21, 7, P.warm);
  path(m, dx, y1 + 3, H - 0.4, 3.4, GRAVEL); frontFence(m, W, H, dx, 5, 'hecke');
  m.door = [dx / 16, H / 16 + 0.2];
}; }
[78, 92, 108, 124].forEach((top, i) => def('senior' + (i + 1), 3, 2, top, seniorPlot(i + 1)));
// ---------- Polizeiposten → Wache → Revier → Hauptrevier (Grundstück 3×2) ----------
function polPlot(lv) { return (m, v) => {
  const W = 48, H = 32; let dx = 24, fy = 24;
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { if (Y > 22 || (lv === 1 && X > 33)) { ASPH(o, u, vv, X, Y); if (Y > 24 && Y < 30.5 && X > 30 && (Math.abs(X - 31) < 0.3 || Math.abs(X - 37.4) < 0.3 || Math.abs(X - 43.8) < 0.3)) o.c = P.weiss; } else LAWN(o, u, vv, X, Y); });
  fence(m, [[0.9, H - 0.9], [0.9, 0.9], [W - 0.9, 0.9]], 4, P.blechD, 3);
  if (lv === 1) { const d = sub(m, 'police', v & 3, 1.5, -1); dx = d ? d[0] : 17; fy = 22.5; m.tube([40, 6, 0], [40, 6, 17], 0.35, o => { o.c = P.weiss; }); bitmap(m, 'y', 6.1, 40.3, 12.4, ['BBBBBB', 'WWWWWW', 'BBBBBB', 'WWWWWW'], { B: P.blau, W: P.weiss }, 0.9, 0.2); tree(m, 41, 15, 0.7, P.laub, P.laub2, P.laubH, 891); }
  else if (lv === 2) { const d = sub(m, 'station', 0, 0, -1.5); dx = d ? d[0] : 24; fy = 22; }
  else {
    const F = lv, fh = 10.4, x0 = 3, x1 = 45, y0 = 3, y1 = 20, wh = F * fh + 1;
    const wall = (o, u, vv, X, Y, Z) => { if (Z < fh) mKlinker(P.klinker, P.klinker2, 892)(o, u, vv); else mWasch(P.beton, 893)(o, u, vv); const k = (Z % fh); if (Z >= fh && k < 1.8) { o.c = k > 0.6 && k < 1.1 ? P.weiss : P.blau; o.sp = 0.3; } };
    m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall); flat(m, x0, y0, x1, y1, wh, 1.6, rKies(P.kies, 894), mFlat(P.betonD));
    dx = 19; door(m, 'y', y1, dx - 2.2, 4.4, 8.8, { col: P.blau, glass: 2, fr: P.weiss, dbl: 1, stepC: P.beton }); m.box(dx - 4, y1, 9.4, dx + 4, y1 + 3, 10.2, mFlat(P.blau), mFlat(P.betonD)); for (const px of [dx - 3.6, dx + 3.6]) m.tube([px, y1 + 2.7, 0], [px, y1 + 2.7, 9.4], 0.3, o => { o.c = P.chrom; o.sp = 0.6; });
    signBoard(m, 'y', y1 + 0.3, 21.4, fh + 2.4, 'POLICE', 1, P.blau, P.weiss, 1.1); m.light(dx, y1 + 3, 13, 40, P.nBlau, 0.6, 'neon');
    win(m, 'y', y1, 4.4, 3.6, 4.2, 4.8, { bars: 1, fr: P.blau, light: 0.8 }); win(m, 'y', y1, 9.8, 3.6, 4.2, 4.8, { bars: 1, fr: P.blau, lit: 0.4 }); for (const gx of [25, 35]) { Q(m, 'y', y1 + 0.2, gx, gx + 8.4, 0, 8.6, (o, u, vv) => { o.bias = 0.25; const e = u < 0.5 || u > 7.9 || vv > 8.1; o.c = e ? P.betonD : mulc(P.blech, (vv % 1.7) < 0.3 ? 0.7 : 1); o.sp = 0.4; if (!e && vv > 5.4 && vv < 6.8 && (u % 2.6) > 0.7) { o.c = P.glasT; o.e = E(P.kalt, 0.35); } }); }
    for (let f = 1; f < F; f++) for (let k = 0; k < 6; k++) if (!(f === 1 && k >= 2 && k <= 5)) win(m, 'y', y1, 5 + k * 6.6, f * fh + 3.2, 4.2, 4.6, { bars: 1, fr: P.blau, sill: 0, lit: hash(f, k, 895) < 0.55 ? 0.85 : 0.05, light: k === 2 && f === 1 ? 0.6 : 0 });
    for (let f = 0; f < F; f++) for (const wy of [y0 + 3, y0 + 10]) Q(m, 'x', x1 + 0.2, wy, wy + 3.4, f * fh + 4, f * fh + 7.4, (o, u, vv) => { o.bias = 0.2; if (f === 0 && (u % 0.9) < 0.3) { o.c = P.anthr; return; } o.c = P.glas; o.sp = 0.9; o.e = E(P.kalt, f ? 0.4 : 0.15); });
    // Dach: Funkmast, Blaulicht-Kasten, Lüfter; Hauptrevier: Leitstellen-Aufbau mit Rundum-Fenster und Scheinwerfer
    m.tube([x1 - 6, y0 + 5, wh + 1.6], [x1 - 6, y0 + 5, wh + (lv === 4 ? 26 : 17)], 0.4, o => { o.c = P.blechD; o.sp = 0.5; }); for (let k = 0; k < (lv === 4 ? 4 : 2); k++) { const zz = wh + 8 + k * 5; m.tube([x1 - 8.4, y0 + 5, zz], [x1 - 3.6, y0 + 5, zz], 0.25, o => { o.c = P.blech; }); } m.ell(x1 - 6, y0 + 5, wh + (lv === 4 ? 26.6 : 17.6), 0.8, 0.8, 0.8, o => { o.c = P.rot; o.e = E(P.nRot, 3); });
    m.box(dx - 1, y1 - 2, wh + 1.6, dx + 1, y1, wh + 3.2, o => { o.c = P.blau; o.e = E(P.nBlau, 2.6); o.sp = 0.6; }); m.light(dx, y1 + 1, wh + 3, 46, P.nBlau, 0.8, 'neon'); m.box(8, y0 + 4, wh + 1.6, 11, y0 + 7, wh + 3.4, mBlech(P.blech, 896));
    if (lv === 4) { m.box(20, y0 + 3, wh + 1.6, 32, y0 + 11, wh + 8.6, (o, u, vv) => { const e = vv < 2.4 || vv > 6.2 || (u % 3) < 0.4; o.c = e ? P.betonD : P.glas; if (!e) { o.sp = 0.9; o.e = E(P.kalt, 0.7); } }, mFlat(P.beton)); m.light(26, y0 + 12, wh + 6, 40, P.kalt, 0.6, 'win'); m.cyl(36, y0 + 8, 3.2, wh + 1.6, wh + 2, o => { o.c = P.betonD; }, (o, X, Y) => { const d = Math.hypot(X, Y); o.c = d > 2.6 ? P.gelb : (Math.abs(X) < 0.4 && Math.abs(Y) < 1.6) || (Math.abs(Y) < 0.4 && Math.abs(X) < 1.2) || Math.abs(Math.abs(X) - 1.2) < 0.4 && Math.abs(Y) < 1.6 ? P.weiss : P.betonD; }); }
    fy = y1 + 3; m.sign = { X: dx, Y: y1 + 3.5, Z: 13.5, c: 'blue' };
  }
  path(m, dx, fy, H - 0.4, 4); frontFence(m, W, H, dx, 6, 'draht');
  // Hof: Streifenwagen (ab Stufe 2 zwei, ab 4 drei) – weiß-grün mit Blaulicht
  const nc = [1, 2, 2, 3][lv - 1]; for (let k = 0; k < nc; k++) { const px = 32.4 + (lv === 1 ? 6.4 : k * 6.4), py = 24.4; car(m, px, py, P.weiss, 'y', { pol: P.zGruen }); if (!WART.PARK) m.box(px, py + 2.2, 1.6, px + 3.5, py + 4.6, 2.3, o => { o.c = P.zGruen; o.sp = 0.4; }); if (!WART.PARK) m.box(px + 1.2, py + 3, 4.4, px + 2.2, py + 3.8, 5.1, o => { o.c = P.blau; o.e = E(P.nBlau, 1.6); }); if (lv === 1) break; }
  m.door = [dx / 16, H / 16 + 0.2];
}; }
[124, 128, 110, 126].forEach((top, i) => def('pol' + (i + 1), 3, 2, top, polPlot(i + 1)));
// ---------- Arztpraxis → Ärztehaus → Gesundheitszentrum → Klinik-Ambulanz (Grundstück 2×2) ----------
function medPlot(lv) { return (m, v) => {
  const W = 32, H = 32, ac = P.tuerkis; let dx = 16, fy = 22;
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { if (lv === 4 && Y > 21.5 && X > 17) ASPH(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); }); backHedge(m, W, H, 900 + lv, 2.8);
  if (lv === 1) { const d = sub(m, 'clinic', v & 3, 9, 6); dx = d ? d[0] : 15; fy = 18; bench(m, 3.4, 22, 'x', P.tuerkis); tree(m, 26, 9, 0.7, P.laub, P.laub2, P.laubH, 901); gitem(m, 10, 20, 22, 29.5, 29.5, 2); }
  else if (lv === 2) { const d = sub(m, 'medhouse', 0, 0, -1.5); dx = d ? d[0] : 9; fy = 21; }
  else {
    const F = lv - 1, fh = 10, x0 = 3, x1 = 29, y0 = 3, y1 = 19, wh = F * fh + 1;
    const wall = (o, u, vv, X, Y, Z) => { o.c = Z < 2.4 ? mulc(ac, 0.8) : mulc(P.weiss, 0.94 + KORN(u * 2, Z * 2, 902) * 0.07); o.sp = 0.12; const k = Z % fh; if (Z > fh - 1 && k < 1.2) o.c = ac; };
    m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall); flat(m, x0, y0, x1, y1, wh, 1.4, rKies(P.kies2, 903), mFlat(P.weiss));
    dx = 10; Q(m, 'y', y1 + 0.25, dx - 4, dx + 4, 0, 8.8, (o, u, vv) => { o.bias = 0.25; const e = u < 0.6 || u > 7.4 || vv > 8.2 || Math.abs(u - 4) < 0.35; o.c = e ? ac : P.glas; if (!e) { o.sp = 0.9; o.sh = 60; o.e = E(P.warm, 0.8); } }); m.box(dx - 5, y1, 9.2, dx + 5, y1 + 3.4, 10, mFlat(ac), mFlat(P.weiss)); m.box(dx - 4, y1, 0, dx + 4, y1 + 2.4, 0.8, mFlat(P.beton));
    for (let f = 0; f < F; f++) for (let k = 0; k < (f ? 4 : 2); k++) win(m, 'y', y1, (f ? 4.6 : 17.4) + k * 6.2, f * fh + 3.4, 4.2, 4.8, { bars: 1, fr: ac, sill: f ? 0 : P.stein, lit: hash(f, k, 904) < 0.6 ? 0.9 : 0.1, light: f === 0 && k === 0 ? 0.8 : 0, inner: f ? null : items([P.weiss, P.mint, P.rosa, P.weiss]) });
    for (let f = 0; f < F; f++) for (const wy of [y0 + 3, y0 + 9.6]) win(m, 'x', x1, wy, f * fh + 3.4, 3.6, 4.8, { bars: 1, fr: ac, sill: 0, lit: hash(f, wy, 905) < 0.5 ? 0.8 : 0.1 });
    // Leuchtkreuz auf dem Dach, Lüftung; Ambulanz: Rettungswagen unter dem Vordach, rote Notfall-Leuchte
    m.tube([22, 9, wh + 1.4], [22, 9, wh + 4.4], 0.5, o => { o.c = P.chrom; o.sp = 0.6; }); m.box(18.6, 8.2, wh + 4.4, 25.4, 9.8, wh + 11.2, (o) => { o.c = P.weiss; o.e = E(P.weiss, 0.25); }, o => { o.c = mulc(P.weiss, 0.9); }); bitmap(m, 'y', 9.95, 19.5, wh + 5.2, [' RR ', ' RR ', 'RRRR', 'RRRR', ' RR ', ' RR '], { R: { c: P.rot, e: E(P.nRot, 0.6) } }, 1.25, 0.3); bitmap(m, 'x', 25.55, 8.3, wh + 6.6, ['R', 'R', 'R'], { R: P.rot }, 1.2, 0.3);
    m.light(22, 11, wh + 8, 40, P.nRot, 0.5, 'neon'); m.box(6, y0 + 3, wh + 1.4, 10, y0 + 7, wh + 3.4, mBlech(P.blech, 906)); m.sign = { X: 22, Y: 9, Z: wh + 9, c: 'red' };
    if (lv === 4) { m.box(17.5, y1, 10.4, 30, y1 + 9, 11.2, mFlat(P.rot), mFlat(P.weiss)); for (const [px, py] of [[18, y1 + 8.6], [29.5, y1 + 8.6]]) m.tube([px, py, 0], [px, py, 10.4], 0.35, o => { o.c = P.chrom; o.sp = 0.6; });
      const bx = 20, by = y1 + 1.2; m.box(bx, by, 1.2, bx + 4.2, by + 7.4, 6.4, (o, u, vv) => { o.c = vv > 1.6 && vv < 2.8 ? P.rot : P.weiss; o.sp = 0.4; }, o => { o.c = P.weiss; }); m.box(bx + 0.3, by + 5.4, 3.4, bx + 3.9, by + 7.45, 5.6, o => { o.c = P.glasT; o.sp = 0.9; }); wheel(m, 'x', bx + 4.2, by + 1.6, 1.1, 1.1, 0.6, P.chrom); wheel(m, 'x', bx + 4.2, by + 5.8, 1.1, 1.1, 0.6, P.chrom); m.box(bx + 1.5, by + 3, 6.4, bx + 2.7, by + 4.2, 7.2, o => { o.c = P.blau; o.e = E(P.nBlau, 2); }); bitmap(m, 'x', bx + 4.35, by + 2.8, 3.4, [' R ', 'RRR', ' R '], { R: P.rot }, 0.7, 0.3);
      m.ell(17.5, y1 + 0.6, 11.8, 0.7, 0.7, 0.7, o => { o.c = P.rot; o.e = E(P.nRot, 2.6); }); m.light(24, y1 + 6, 8, 40, P.kalt, 0.7, 'lamp'); }
    else { bench(m, 19, 22.4, 'x', ac); gitem(m, 10, 19, 25.4, 29.5, 29.8, 4); }
    fy = y1 + 2.4; m.light(dx, y1 + 3.5, 8, 40, P.warm, 0.9, 'lamp');
  }
  path(m, dx, fy, H - 0.4, 3.6); frontFence(m, W, H, dx, 5, 'hecke');
  m.door = [dx / 16, H / 16 + 0.2];
}; }
[82, 112, 96, 108].forEach((top, i) => def('med' + (i + 1), 2, 2, top, medPlot(i + 1)));
// ---------- Bäckerei (Grundstück 2×2): Laden → mit Terrasse → mit Backstube → Café-Konditorei ----------
function bakPlot(lv) { return (m, v) => {
  const W = 32, H = 32, ty = 7;
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { if (Y > 18.5) PAVE(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  if (lv >= 3) {   // Backstube hinten: hoher Klinker-Anbau mit großem Schornstein, warmem Fenster und Mehlsäcken
    m.wallX(29, 1.5, ty + 2, 0, 24, mKlinker(P.klinker, P.klinker2, 911)); m.wallY(ty + 2, 3, 29, 0, 24, mKlinker(P.klinker, P.klinker2, 912)); m.roofX(3, 1.5, 29, ty + 2, 24, 4, 1, rTiles(TILES[1], 913), mKlinker(P.klinker, P.klinker2, 914));
    for (const wx of [6, 13.5, 21]) win(m, 'y', ty + 2, wx, 17, 4.4, 4.6, { fr: P.weiss, arch: 1, sill: 0, lit: 1, light: wx === 13.5 ? 0.8 : 0, glow: P.warm }); win(m, 'x', 29, 3, 16.5, 3.4, 5, { fr: P.weiss, lit: 0.9 });
    chimney80(m, 22, 2.6, 26, 6, 26, 31); m.steam.push([24, 4.3, 32]); }
  const d = sub(m, 'bakery', v & 3, 0, ty), dx = d ? d[0] : 10;
  path(m, dx, ty + 12, H - 0.4, 4);
  // Terrasse: Tische mit Sonnenschirm (ab Stufe 2), Blumenkübel, Fahrradständer; Stufe 4: Lichterkette, Eis-Aufsteller, mehr Tische
  const table = (tx, tyy, c) => { m.cyl(tx, tyy, 1.6, 3, 3.4, o => { o.c = P.weiss; }); m.tube([tx, tyy, 0], [tx, tyy, 9], 0.25, o => { o.c = P.blech; }); m.cone(tx, tyy, 4, 0.3, 8.4, 2.2, (o, t) => { o.c = Math.floor(t * 8 / 6.283) % 2 ? c : P.weiss; }); for (const a of [0.6, 2.7, 4.8]) m.box(tx + Math.cos(a) * 2.6 - 0.6, tyy + Math.sin(a) * 2.6 - 0.6, 0, tx + Math.cos(a) * 2.6 + 0.6, tyy + Math.sin(a) * 2.6 + 0.6, 2, o => { o.c = c; }); };
  for (const [fx, fy] of [[2.6, 21], [29.4, 21]]) { m.cyl(fx, fy, 1.3, 0, 2, o => { o.c = lin('#a8623a'); }, o => { o.c = P.braunD; }); m.ell(fx, fy, 3.2, 1.5, 1.5, 1.4, (o, t, p) => { o.c = p < 1.1 ? P.rosa : P.laub; }); }
  if (lv >= 2) { table(24, 25.5, P.rot); if (dx > 13) table(6.5, 25.5, P.senf); }
  if (lv >= 4) { table(dx > 13 ? 14 : 15, 27.5, P.tuerkis); for (let k = 0; k < 9; k++) m.ell(2.5 + k * 3.4, 30.6, 8.6 - Math.sin(k / 8 * Math.PI) * 1.6, 0.4, 0.4, 0.4, o => { const c = [P.nGelb, P.nPink, P.nCyan][k % 3]; o.c = c; o.e = E(c, 2.2); }); for (const px of [1.4, 30.6]) m.tube([px, 30.6, 0], [px, 30.6, 9], 0.3, o => { o.c = P.braunD; });
    m.box(dx + 3.4, 21.2, 0, dx + 5.4, 21.9, 4.6, o => { o.c = P.rosa; o.e = E(P.nPink, 0.25); }, o => { o.c = P.weiss; }); m.cone(dx + 4.4, 21.9, 0.15, 0.9, 4, 1.7, o => { o.c = P.brot; }); m.ell(dx + 4.4, 21.9, 6, 0.9, 0.9, 0.8, o => { o.c = P.rosa; }); m.light(16, 28, 8, 46, P.warm, 0.6, 'lamp');
    }
  // Dachschild: „BAKERY“ auf der Backstube (ab Stufe 3), bei den kleinen Stufen „BAKE“ auf dem First
  if (lv >= 3) { for (const px of [5, 27.6]) m.tube([px, ty + 1.9, 27], [px, ty + 1.9, 32.4], 0.3, o => { o.c = P.braunD; }); signBoard(m, 'y', ty + 2.2, 3.4, 32, 'BAKERY', 1, P.braunD, P.nGelb, 1.3); } else { for (const px of [2.8, 19.6]) m.tube([px, 12.7, 19], [px, 12.7, 22.4], 0.3, o => { o.c = P.braunD; }); Q(m, 'y', 13, 1, 21.4, 22, 28.6, o => { o.c = P.braunD; o.e = E(P.braunD, 0.5); o.bias = 0.35; }); pixText(m, 13, 2, 23, F4('BAKE'), P.nGelb, 1.3); }
  frontFence(m, W, H, dx, 8, 'latte', P.braun);
  m.door = [dx / 16, H / 16 + 0.2];
}; }
[96, 96, 112, 112].forEach((top, i) => def('bak' + (i + 1), 2, 2, top, bakPlot(i + 1)));
// ---------- Baumarkt & Garten (3×2): Halle mit großem Schild, Gartencenter mit Pflanzen, Holz und Schubkarre ----------
def('diy', 3, 2, 104, (m, v) => {
  const W = 48, H = 32, x0 = 3, x1 = 31, y0 = 3, y1 = 20, wh = 15, oc = P.orange;
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { if (X > 32 && Y < 21) GRAVEL(o, u, vv, X, Y); else ASPH(o, u, vv, X, Y); if (Y > 24.5 && Y < 30.5 && X < 30 && Math.abs((X % 6.4) - 3) < 0.3) o.c = P.weiss; });
  const wall = (o, u, vv, X, Y, Z) => { mBlech(P.weiss, 921)(o, u, vv, X, Y, Z); if (Z > 10.4 && Z < 13) { o.c = oc; o.sp = 0.3; } if (Z < 1.6) o.c = P.betonD; };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall); flat(m, x0, y0, x1, y1, wh, 1, rBlech(P.blech, 922), mFlat(oc));
  Q(m, 'y', y1 + 0.25, 13, 23, 0, 9, (o, u, vv) => { o.bias = 0.25; const e = u < 0.6 || u > 9.4 || vv > 8.4 || Math.abs(u - 5) < 0.3; o.c = e ? P.anthr : P.glas; if (!e) { o.sp = 0.9; o.sh = 60; o.e = E(P.warm, 0.85); } }); awning(m, 'y', y1, 12, 24, 10.4, 2.4, 1, oc, P.weiss, 2);
  m.box(5, y1 - 1, wh + 1, 29, y1, wh + 15.4, mFlat(P.anthr), mFlat(P.anthr)); Q(m, 'y', y1 + 0.15, 5, 29, wh + 1, wh + 15.4, (o, u, vv) => { o.bias = 0.3; o.c = oc; o.e = E(oc, 0.35); if (u < 0.7 || vv < 0.7 || u > 23.3 || vv > 13.7) o.c = P.weiss; }); SCHILD_BG = oc; SCHILD_FEST = 1; /* SCHILD: Rückseite orange wie vorn (und wie in HD) */ bitmap(m, 'y', y1 + 0.3, 11.5, wh + 9, textRows('DIY'), { '#': { c: P.weiss, e: E(P.weiss, 0.9) } }, 1, 0.5); bitmap(m, 'y', y1 + 0.3, 7.5, wh + 2.6, textRows('STORE'), { '#': { c: P.weiss, e: E(P.weiss, 0.9) } }, 1, 0.5); SCHILD_BG = null; SCHILD_FEST = 0;
  bitmap(m, 'y', y1 + 0.3, 25.4, 3.2, ['  HHH', '  HHH', '  S  ', '  S  ', '  S  ', '  S  '], { H: P.blechD, S: P.holzH }, 0.9, 0.3); win(m, 'x', x1, 6, 4, 8, 5, { bars: 1, fr: oc, lit: 0.8, light: 0.6, inner: items([P.rot, P.gelb, P.blau, P.gruen]) });
  // Gartencenter rechts: Drahtzaun, Pflanzen in Reihen, Holzstapel, Säcke, Schubkarre, Gewächshaus-Bogen
  fence(m, [[32.5, 1.2], [46.8, 1.2], [46.8, 20.5]], 4.4, P.zGruen, 3); for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) { const px = 34.5 + k * 2.5, py = 4 + r * 3.4; m.cyl(px, py, 0.7, 0, 1.2, o => { o.c = P.schwarz; }); m.ell(px, py, 2 + (k % 2) * 0.6, 0.9, 0.9, 1 + (k % 3) * 0.4, (o, t, p) => { o.c = p < 1 && r !== 1 ? [P.rot, P.gelb, P.rosa, P.weiss, P.flieder][(k + r) % 5] : mulc(P.gruen, 0.85 + (k % 2) * 0.25); }); }
  gitem(m, 2, 33.5, 14.2, 41.5, 18.4, 7); for (let k = 0; k < 3; k++) m.box(42.4, 14.4 + k * 1.5, 0, 45.4, 15.6 + k * 1.5, 1.2 + k * 0.1, o => { o.c = mulc(P.creme, 0.9); }, o => { o.c = P.creme; });
  m.box(35.5, 23, 1.4, 39.5, 25.6, 2.8, o => { o.c = P.zGruen; o.sp = 0.4; }, o => { o.c = P.erde; }); wheel(m, 'y', 35, 25.6, 1.1, 1.1, 0.6, P.rot); m.tube([39.5, 23.4, 2.6], [42, 23.4, 3.4], 0.2, o => { o.c = P.holzH; }); m.tube([39.5, 25.2, 2.6], [42, 25.2, 3.4], 0.2, o => { o.c = P.holzH; });
  car(m, 5.5, 24.6, P.blau, 'y'); car(m, 18.4, 24.6, P.senf, 'y'); for (const px of [x0 + 6, x1 - 6]) { m.box(px - 1.2, y0 + 5, wh + 1, px + 1.2, y0 + 7.4, wh + 2.6, mBlech(P.blech, 923)); }
  lampGlobe(m, 31.5, 30, 10, P.warm); m.light(31.5, 30, 10, 56, P.warm, 1, 'lamp'); m.light(18, y1 + 3, 8, 46, P.warm, 0.9, 'lamp'); m.light(14, y1 + 2, 19, 40, P.orange, 0.5, 'neon');
  m.door = [18 / 16, H / 16 + 0.2]; m.sign = { X: 14, Y: y1, Z: 19, c: 'gold' };
});
// ====================== Paket A: Familie & Bildung – Spielplatz, Kindergarten, Volksschule, Feuerwehr (je 4 Stufen, festes Grundstück) ======================
const SAND = (o, u, v, X, Y) => { o.c = mulc(P.stroh, 0.95 + KORN(X * 2, Y * 2, 931) * 0.12); };
function sandbox(m, x0, y0, x1, y1, s) { m.box(x0, y0, 0, x1, y1, 0.9, (o, u, vv) => planks(o, u, vv, 932 + s, true), (o, u, vv) => { const e = u < 0.7 || vv < 0.7 || u > x1 - x0 - 0.7 || vv > y1 - y0 - 0.7; if (e) { o.c = P.holzH; return; } SAND(o, u, vv, x0 + u, y0 + vv); }); m.ell(x0 + 2.4, y0 + 2.6, 1.3, 0.8, 0.8, 0.5, o => { o.c = P.rot; }); m.cone(x1 - 2.6, y1 - 2.4, 1.1, 0.2, 0.9, 1.6, o => { o.c = P.stroh; }); m.box(x1 - 4.6, y0 + 1.4, 0.9, x1 - 3.6, y0 + 2.4, 1.9, o => { o.c = P.blau; }); }
function slide(m, x, y, col) { const st = o => { o.c = col; o.sp = 0.5; }; for (const px of [x, x + 2.4]) { m.tube([px, y, 0], [px, y, 8.4], 0.25, st); } for (let k = 1; k < 5; k++) m.tube([x, y, k * 1.6], [x + 2.4, y, k * 1.6], 0.18, o => { o.c = P.blech; }); for (let t = 0; t <= 1.001; t += 0.04) for (let X = x; X <= x + 2.4; X += m.h5) { const o = m.reset(); const e = X < x + 0.4 || X > x + 2; o.c = e ? col : P.chrom; o.sp = 0.7; o.sh = 40; o.bias = 0.2; m.put(X, y + 0.4 + t * 9, 7.6 - t * 7, 0, 7, 9); } }
function tower(m, x, y, s, rc) { const post = o => { o.c = C.wood; }; for (const [px, py] of [[x, y], [x + s, y], [x, y + s], [x + s, y + s]]) m.tube([px, py, 0], [px, py, 10.4], 0.4, post); m.box(x - 0.3, y - 0.3, 5.4, x + s + 0.3, y + s + 0.3, 6.1, (o, u, vv) => planks(o, u, vv, 934, true), (o, u, vv) => planks(o, u, vv, 935, false)); Q(m, 'y', y + s + 0.3, x - 0.3, x + s + 0.3, 6.1, 8, (o, u) => { if ((u % 1.2) > 0.5) { o.skip = true; return; } o.c = P.holzH; o.bias = 0.2; }); Q(m, 'x', x + s + 0.3, y - 0.3, y + s + 0.3, 6.1, 8, (o, u) => { if ((u % 1.2) > 0.5) { o.skip = true; return; } o.c = P.holzH; o.bias = 0.2; }); m.hip(x - 0.4, y - 0.4, x + s + 0.4, y + s + 0.4, 10.4, 3.6, 0.8, (o, u, vv) => { o.c = mulc(rc, (Math.floor(vv) % 2) ? 0.85 : 1); }); m.tube([x + s / 2, y + s / 2, 14], [x + s / 2, y + s / 2, 17], 0.2, o => { o.c = P.blech; }); bitmap(m, 'y', y + s / 2 + 0.1, x + s / 2 + 0.2, 15.2, ['RR ', 'RRR', 'RR '], { R: P.gelb }, 0.7, 0.2); }
function fireTruck(m, x, y, big) { const PK = window.WART && WART.PARK; if (PK) return PK.feuerwehr(m, x, y, big);   /* 74-MASS */
  // rotes Löschfahrzeug, Länge entlang Y (Front nach vorne)
  const L = big ? 11 : 8.4, red = o => { o.c = P.rot; o.sp = 0.5; o.sh = 40; };
  m.box(x, y, 1.2, x + 4.2, y + L, 5.2, (o, u, vv) => { red(o); if (vv > 1.4 && vv < 2) o.c = P.weiss; if (vv < 0.5) o.c = P.blechD; }, red);
  m.box(x + 0.2, y + L - 3, 5.2, x + 4, y + L - 0.2, 7.2, (o, u, vv) => { if (vv > 0.4 && vv < 1.6) { o.c = P.glasT; o.sp = 0.9; } else red(o); }, red);
  m.box(x + 1.5, y + L - 2, 7.2, x + 2.7, y + L - 1, 8, o => { o.c = P.blau; o.e = E(P.nBlau, 2.2); });
  if (big) { for (const px of [x + 1.2, x + 3]) m.tube([px, y + 0.4, 5.6], [px, y + L - 3.4, 5.9], 0.2, o => { o.c = P.chrom; o.sp = 0.7; }); for (let k = 0; k < 6; k++) m.tube([x + 1.2, y + 0.8 + k * 1.2, 5.7], [x + 3, y + 0.8 + k * 1.2, 5.7], 0.15, o => { o.c = P.chrom; }); } else m.cyl(x + 2.1, y + 2.2, 1.3, 5.2, 6.4, o => { o.c = P.gelb; }, o => { o.c = P.blechD; });
  for (const wy of [y + 1.8, y + L - 2]) wheel(m, 'x', x + 4.2, wy, 1.2, 1.2, 0.7, P.chrom);
  for (const lx of [x + 0.5, x + 3.1]) m.box(lx, y + L, 2, lx + 0.7, y + L + 0.2, 2.7, o => { o.c = P.gelb; o.e = E(P.warm, 0.5); });
}
// ---------- Spielplatz → Abenteuerspielplatz → Wasserspielplatz → Familienpark (2×2) ----------
function playPlot(lv) { return (m, v) => {
  const W = 32, H = 32, cs = [P.rot, P.blau, P.gelb, P.zGruen];
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { if (Math.hypot(X - 16, Y - 30) < 7 || (Math.abs(X - 16) < 1.6 && Y > 12)) GRAVEL(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  hedge(m, 0.4, 0.4, W - 0.4, 1.6, 2.6, 941 + lv); hedge(m, 0.4, 0.4, 1.6, H - 1, 2.6, 942 + lv); frontFence(m, W, H, 16, 5, 'latte', pick(v, [P.rot, P.blau, P.gelb, P.zGruen]));
  sandbox(m, 3, 19, 12, 28, 1); gitem(m, 9, 19.5, 22, 28.5, 28, v + 1); slide(m, 23, 3.4, cs[(v + 1) & 3]); bench(m, 12.6, 14.6, 'x', P.zGruen);
  if (lv >= 2) {   // Abenteuer: Kletterturm mit Hängebrücke, Balancier-Stämme, Reifenschaukel
    tower(m, 4, 4, 6, P.zRot); for (let k = 0; k <= 8; k++) m.box(10.4 + k * 0.9, 6, 5.6 - Math.sin(k / 8 * Math.PI) * 0.8, 11 + k * 0.9, 8.6, 6 - Math.sin(k / 8 * Math.PI) * 0.8, o => { o.c = k % 2 ? P.holzH : C.wood; }); for (const py of [6, 8.6]) m.tube([10.4, py, 8], [18.6, py, 8], 0.14, o => { o.c = P.stroh; });
    for (const px of [18.6]) for (const py of [6, 8.6]) m.tube([px, py, 0], [px, py, 8.4], 0.35, o => { o.c = C.wood; }); for (let k = 0; k < 4; k++) m.cyl(4.4 + k * 2.3, 15.4 + (k % 2) * 0.8, 0.9, 0, 1 + k * 0.5, o => { o.c = C.wood; }, o => { o.c = mixc(C.straw, C.wood2, 0.5); }); }
  else tree(m, 6.5, 7, 0.75, P.laub, P.laub2, P.laubH, 943);
  if (lv >= 3) {   // Wasser: Planschbecken mit Fontänen und Handpumpe
    const cx = 25.5, cy = 16.5, r = 4.3; m.cyl(cx, cy, r, 0, 1.2, (o, u) => { o.c = Math.floor(u * 1.5) % 2 ? P.himmel : P.weiss; }, (o, X, Y) => { const d = Math.hypot(X, Y); if (d > r - 0.7) { o.c = P.weiss; return; } o.c = mixc(lin('#39a7c4'), lin('#9fe2ee'), 0.3 + 0.3 * Math.sin(X * 1.7 + Y * 1.1)); o.sp = 0.9; o.sh = 80; o.wet = 1; o.e = E(lin('#6fd0e0'), 0.08); });
    for (const [ax, ay] of [[-1.4, -0.6], [1.2, 0.8], [0, 0]]) { m.tube([cx + ax, cy + ay, 1.2], [cx + ax, cy + ay, 4.4 + ax], 0.22, o => { o.c = lin('#c8ecf4'); o.sp = 0.7; o.e = E(lin('#bfe6f0'), 0.12); }); m.ell(cx + ax, cy + ay, 4.8 + ax, 0.7, 0.7, 0.4, o => { o.c = lin('#e4f6fa'); }); }
    m.tube([20.4, 13.4, 0], [20.4, 13.4, 4.6], 0.4, o => { o.c = P.zGruen; o.sp = 0.4; }); m.poly([[20.4, 13.4, 4.4], [21.8, 14.2, 4.8], [22.4, 14.6, 3.6]], 0.25, o => { o.c = P.zGruen; }); m.tube([20.4, 13.4, 4.4], [19.2, 12.6, 6], 0.2, o => { o.c = P.blechD; }); }
  if (lv >= 4) {   // Familienpark: Karussell, Pavillon mit gestreiftem Dach, Laternen, Blumenbeet
    const kx = 14, ky = 8.4; if (lv >= 4) { m.cyl(kx + 6.4, 12.4, 2.6, 0, 0.8, o => { o.c = P.blechD; }, (o, X, Y) => { o.c = [P.rot, P.gelb, P.blau, P.zGruen][(Math.floor((Math.atan2(Y, X) + 3.15) / 1.571)) & 3]; }); m.tube([kx + 6.4, 12.4, 0.8], [kx + 6.4, 12.4, 3.6], 0.3, o => { o.c = P.chrom; o.sp = 0.7; }); for (let a = 0; a < 4; a++) m.tube([kx + 6.4, 12.4, 3.4], [kx + 6.4 + Math.cos(a * 1.571) * 2.2, 12.4 + Math.sin(a * 1.571) * 2.2, 2.6], 0.16, o => { o.c = P.chrom; }); }
    gitem(m, 10, 13, 17.6, 18.4, 21.6, v + 3); lampGlobe(m, 13.2, 29.4, 8, P.warm); lampGlobe(m, 18.8, 29.4, 8, P.warm); m.light(16, 29, 8, 50, P.warm, 0.9, 'lamp');
    for (let k = 0; k < 7; k++) m.ell(4 + k * 4, 2.2, 4.2 + (k % 2) * 0.5, 0.45, 0.45, 0.45, o => { const c = [P.nGelb, P.nPink, P.nCyan][k % 3]; o.c = c; o.e = E(c, 2); }); }
  m.light(16, 20, 7, 30, P.warm, 0.3, 'lamp'); m.door = [1, H / 16 + 0.1];
}; }
for (let lv = 1; lv <= 4; lv++) def('play' + lv, 2, 2, 60, playPlot(lv));
// ---------- Kindergarten → Kita → Familienzentrum → Kinderhaus (2×2) ----------
function kigaPlot(lv) { return (m, v) => {
  const W = 32, H = 32, F = lv >= 3 ? 2 : 1, x0 = lv === 1 ? 8 : 4, x1 = lv === 1 ? 26 : 29, y0 = 3, y1 = 15.5, fh = 10.5, wh = F * fh + 1, wc = pick(v, [P.gelb, P.himmel, P.mint, P.rosa]), cs = [P.rot, P.blau, P.zGruen, P.orange];
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, LAWN); backHedge(m, W, H, 951 + lv, 2.6);
  const wall = (o, u, vv, X, Y, Z) => { mPutz(wc, 952)(o, u, vv, X, Y, 9); if (Z < 2.2) o.c = mulc(P.weiss, 0.92); const k = Z % fh; if (Z > fh - 0.6 && k < 1) o.c = P.weiss; };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  if (lv === 4) { flat(m, x0, y0, x1, y1, wh, 1.6, (o, u, vv, X, Y) => { o.c = mulc(P.holzH, (Math.floor(Y) % 2) ? 0.85 : 1); }, mFlat(P.weiss)); m.tube([x1 - 6, y0 + 5, wh], [x1 - 6, y0 + 5, wh + 8], 0.25, o => { o.c = P.blech; }); m.cone(x1 - 6, y0 + 5, 4, 0.3, wh + 7.4, 2.2, (o, t) => { o.c = Math.floor(t * 8 / 6.283) % 2 ? P.rot : P.weiss; }); m.cyl(x1 - 6, y0 + 5, 1.5, wh + 2.6, wh + 3, o => { o.c = P.weiss; });
    m.box(x0, y0, wh, x0 + 6.5, y0 + 6.5, wh + 7, mPutz(P.weiss, 953), mFlat(P.rot)); m.hip(x0, y0, x0 + 6.5, y0 + 6.5, wh + 7, 4, 0.8, (o, u, vv) => { o.c = mulc(P.rot, (Math.floor(vv) % 2) ? 0.85 : 1); }); disc(m, 'y', y0 + 6.7, x0 + 3.25, wh + 3.8, 1.9, (o, d, an) => { o.c = d > 1.5 ? P.gold : P.weiss; if (d < 1.4 && (Math.abs(an - 1.57) < 0.18 || Math.abs(an) < 0.2 && d < 1)) o.c = P.schwarz; }); }
  else m.roofX(x0, y0, x1, y1, wh, lv === 1 ? 5 : 6, 1.4, rTiles(pick(v, [TILES[0], TILES[0], TILES[1], TILES[2]]), 954), mPutz(wc, 955, wc));
  const dx = x0 + (x1 - x0) * 0.5; door(m, 'y', y1, dx - 2.2, 4.4, 8.6, { col: cs[v & 3], fr: P.weiss, glass: 2, dbl: 1 }); awning(m, 'y', y1, dx - 3.4, dx + 3.4, 10.4, 2.4, 0.9, P.rot, P.gelb, 1.5);
  for (let f = 0; f < F; f++) { let k = 0; for (let wx = x0 + 1.6; wx + 3.6 < x1 - 0.8; wx += 5.2) { if (f === 0 && wx + 3.6 > dx - 3.6 && wx < dx + 3.6) continue; win(m, 'y', y1, wx, f * fh + 3.4, 3.6, 4.4, { bars: 2, fr: cs[(k++ + f) & 3], sill: f ? 0 : P.stein, lit: 0.6, light: k === 1 && !f ? 0.7 : 0, inner: (o, u, vv) => { if (vv < 1.4 && Math.floor(u) % 2) { o.c = cs[Math.floor(u * 1.3) & 3]; } } }); } win(m, 'x', x1, y0 + 3, f * fh + 3.4, 4.4, 4.4, { bars: 2, fr: cs[(f + 2) & 3], sill: 0, lit: 0.5 }); }
  // lachende Sonne an der Wand (ab Stufe 2), Wimpelkette
  if (lv >= 2) { const sx = lv >= 3 ? dx : x0 + 3.6, sz = lv >= 3 ? fh + 5.6 : 0; if (lv >= 3) disc(m, 'y', y1 + 0.3, sx, sz, 2.6, (o, d, an, du, dv) => { o.c = d > 2 ? P.orange : P.gelb; if (d < 1.9 && ((Math.abs(Math.abs(du) - 0.8) < 0.35 && Math.abs(dv - 0.6) < 0.35) || (dv < -0.3 && dv > -1 && Math.abs(du) < 1.1 && Math.abs(Math.hypot(du, dv + 0.2) - 1) < 0.3))) o.c = P.braunD; o.e = E(P.warm, 0.15); });
    for (let k = 0; k < 9; k++) { const wxp = x0 + 1 + k * (x1 - x0 - 2) / 8; m.cone(wxp, y1 + 0.5, 0.05, 0.7, (lv >= 3 ? fh : wh) - 1.7 - Math.sin(k / 8 * Math.PI) * 1, 1.3, o => { o.c = cs[k & 3]; }); } }
  // Garten: Sandkasten, kleine Rutsche, Dreiräder, Malwand – wächst mit
  path(m, dx, y1 + 0.8, H - 0.4, 3.4); frontFence(m, W, H, dx, 5, 'latte', cs[(v + 1) & 3]); sandbox(m, 3, 20.4, 11, 28, 2);
  if (lv >= 2) slide(m, 23.4, 17, cs[(v + 2) & 3]); else m.ell(25, 23, 1.6, 1.5, 1.5, 1.5, (o, t, p) => { o.c = Math.floor(t * 3) % 2 ? P.rot : P.weiss; });
  for (const [bx, by, c] of [[20.4, 28, P.rot], [lv >= 3 ? 12.4 : 99, 18.6, P.blau]]) if (bx < 40) { m.box(bx, by, 0.9, bx + 2, by + 1, 1.5, o => { o.c = c; }); wheel(m, 'y', bx + 0.3, by + 1.1, 0.7, 0.7, 0.3, P.chrom); wheel(m, 'y', bx + 1.8, by + 1.1, 0.7, 0.7, 0.3, P.chrom); m.tube([bx + 1.8, by + 0.5, 1.2], [bx + 1.8, by + 0.5, 2.6], 0.14, o => { o.c = P.chrom; }); }
  if (lv >= 3) { gitem(m, 9, 20, 23, 28.4, 28.4, v + 2); tree(m, 3.6, 4.6, 0.6, P.rosaD, P.rosa, P.weiss, 956); }
  m.light(dx, y1 + 3, 8, 40, P.warm, 0.9, 'lamp'); m.door = [dx / 16, H / 16 + 0.2];
}; }
[70, 72, 86, 96].forEach((top, i) => def('kiga' + (i + 1), 2, 2, top, kigaPlot(i + 1)));
// ---------- Volksschule → größere Volksschule → Mittelschule → Gymnasium (3×2) ----------
function schoolPlot(lv) { return (m, v) => {
  const W = 48, H = 32, F = [1, 2, 2, 3][lv - 1], fh = 10.4, gym = lv >= 3, x0 = 3, x1 = gym ? 31 : (lv === 1 ? 36 : 40), y0 = 3, y1 = 17, wh = F * fh + 1.4, kc = lv === 4 ? P.klinkerG : P.klinker, kc2 = lv === 4 ? P.klinkerG2 : P.klinker2;
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { if (Y > 19.5 && X > 5 && X < 43) { ASPH(o, u, vv, X, Y); const hx = X - 30, hy = Y - 23; if (hx >= 0 && hx < 9 && hy >= 0 && hy < 3 && ((hx % 3) < 0.35 || hy < 0.35 || hy > 2.65)) o.c = P.weiss; } else LAWN(o, u, vv, X, Y); });
  hedge(m, 0.4, 0.4, W - 0.4, 1.6, 2.8, 961 + lv); hedge(m, 0.4, 0.4, 1.6, H - 1, 2.8, 962 + lv);
  const wall = (o, u, vv, X, Y, Z) => { mKlinker(kc, kc2, 963)(o, u, vv); if (Z < 2.2) o.c = P.betonD; const k = Z % fh; if (Z > fh - 0.5 && k < 0.9) o.c = mulc(P.creme, 0.95); };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  if (lv === 4) flat(m, x0, y0, x1, y1, wh, 1.6, rKies(P.kies, 964), mFlat(P.creme)); else m.roofX(x0, y0, x1, y1, wh, 7, 1.4, rTiles(TILES[lv === 1 ? 0 : 2], 964), mKlinker(kc, kc2, 965));
  // Mittelteil mit Eingang, Uhr und Glockentürmchen
  const dx = (x0 + x1) / 2, sy = y1 + 2; m.wallY(sy, dx - 4, dx + 4, 0, wh + 3, (o, u, vv, X, Y, Z) => { mPutz(P.creme, 966)(o, u, vv, X, Y, 9); if (Z < 2.2) o.c = P.betonD; }); m.wallX(dx + 4, y1, sy, 0, wh + 3, mPutz(P.creme, 967)); m.roofY(dx - 4, y1 - 5, dx + 4, sy, wh + 3, 3.4, 0.8, rTiles(TILES[lv === 1 ? 0 : 2], 968), mPutz(P.creme, 969));
  door(m, 'y', sy, dx - 2.4, 4.8, 9, { col: P.zGruen, fr: P.weiss, glass: 1, dbl: 1, arch: 1, stepC: P.beton }); disc(m, 'y', sy + 0.3, dx, wh - 0.6, 2, (o, d, an) => { o.c = d > 1.6 ? P.gold : P.weiss; if (d < 1.5 && (Math.abs(an - 1.57) < 0.16 || (Math.abs(an - 0.3) < 0.2 && d < 1.1))) o.c = P.schwarz; });
  m.box(dx - 1.6, y1 - 3, wh + 6, dx + 1.6, y1 + 0.2, wh + 10, (o, u, vv) => { if (vv > 0.8 && vv < 3 && u > 0.7 && u < 2.5) { o.c = P.braunD; return; } o.c = P.creme; }, mFlat(P.creme)); m.hip(dx - 1.6, y1 - 3, dx + 1.6, y1 + 0.2, wh + 10, 3, 0.6, (o) => { o.c = P.kupfer; o.sp = 0.4; }); m.ell(dx, y1 - 1.4, wh + 8, 0.8, 0.8, 0.9, o => { o.c = P.gold; o.sp = 0.8; });
  for (let f = 0; f < F; f++) { let k = 0; for (let wx = x0 + 1.6; wx + 3.8 < x1 - 0.6; wx += 5) { if (wx + 3.8 > dx - 4.4 && wx < dx + 4.4) continue; win(m, 'y', y1, wx, f * fh + 3.4, 3.8, 5, { bars: 2, fr: P.weiss, sill: P.stein, lit: hash(f, k, 970) < 0.5 ? 0.8 : 0.15, light: !f && k === 0 ? 0.7 : 0, inner: !f && k++ % 2 ? (o, u, vv) => { if (vv < 1.6) o.c = [P.rot, P.gelb, P.blau][Math.floor(u) % 3]; } : null }); } for (const wy of [y0 + 2.6, y0 + 8.4]) win(m, 'x', x1, wy, f * fh + 3.4, 3.6, 5, { bars: 2, fr: P.weiss, sill: 0, lit: 0.3 }); }
  if (gym) {   // Turnhalle rechts: flacher Bau mit Oberlichtband und Tor
    const g0 = 32.4, g1 = 45.4, gy1 = 16, gh = 12; m.wallX(g1, y0, gy1, 0, gh, mWasch(P.beton, 971)); m.wallY(gy1, g0, g1, 0, gh, mWasch(P.beton, 972)); flat(m, g0, y0, g1, gy1, gh, 1.2, rBlech(P.blech, 973), mFlat(P.betonD));
    Q(m, 'y', gy1 + 0.2, g0 + 1, g1 - 1, 7.4, 10.4, (o, u) => { o.bias = 0.25; const e = (u % 2.6) < 0.4; o.c = e ? P.blechD : P.glas; if (!e) { o.sp = 0.9; o.e = E(P.warm, 0.5); } }); door(m, 'y', gy1, g0 + 4, 4.4, 6.4, { col: P.orange, fr: P.weiss, dbl: 1, step: 0 });
    m.tube([g1 - 2.4, 22, 0], [g1 - 2.4, 22, 9.4], 0.3, o => { o.c = P.blechD; }); m.box(g1 - 3.6, 21.8, 7.4, g1 - 1.2, 22.2, 9.4, o => { o.c = P.weiss; }); Q(m, 'y', 22.4, g1 - 3.2, g1 - 1.6, 7, 7.4, o => { o.c = P.orange; o.bias = 0.3; }); }
  // Hof: Fahnenmast, Fahrradständer, Bank, Baum – Gymnasium mit Bäumen und Laternen
  path(m, dx, sy + 1, H - 0.4, 4.4); frontFence(m, W, H, dx, 6, 'draht');
  m.tube([8, 24, 0], [8, 24, 16], 0.3, o => { o.c = P.weiss; }); bitmap(m, 'y', 24.1, 8.3, 11.6, ['GGGGG', 'WWWWW', 'GGGGG', 'WWWWW'], { G: P.zGruen, W: P.weiss }, 0.9, 0.2);
  for (const bx of [11.5, 14.6, 17.7]) { m.tube([bx, 28.6, 0.2], [bx, 28.6, 2.4], 0.2, o => { o.c = P.schwarz; }); m.tube([bx + 2, 28.6, 0.2], [bx + 2, 28.6, 2.4], 0.2, o => { o.c = P.schwarz; }); m.tube([bx, 28.6, 2], [bx + 2, 28.6, 2], 0.16, o => { o.c = [P.rot, P.blau, P.gelb][Math.round(bx) % 3]; o.sp = 0.5; }); }
  bench(m, 36, 28.4, 'x', P.zGruen); if (lv >= 2) tree(m, 43.5, gym ? 26 : 9, 0.7, P.laub, P.laub2, P.laubH, 974); if (lv === 4) { lampGlobe(m, 21, 30, 9, P.warm); lampGlobe(m, 27, 30, 9, P.warm); tree(m, 4.4, 26.4, 0.6, P.orange, P.senf, P.koralle, 975); }
  m.light(dx, sy + 3, 8, 44, P.warm, 0.9, 'lamp'); m.door = [dx / 16, H / 16 + 0.2];
}; }
[84, 96, 96, 112].forEach((top, i) => def('school' + (i + 1), 3, 2, top, schoolPlot(i + 1)));
// ---------- Feuerwehr: Löschhütte → Feuerwache → Hauptwache → Feuerwehrzentrale (3×2) ----------
function firePlot(lv) { return (m, v) => {
  const W = 48, H = 32; let dx = 8;
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { if (Y > 17.5 || (lv === 1 && X > 8 && X < 30 && Y > 13)) { if (lv === 1) GRAVEL(o, u, vv, X, Y); else { ASPH(o, u, vv, X, Y); if (Y > 20 && Y < 20.6 && X > 14 && X < 44 && (X % 3) < 1.8) o.c = P.gelb; } } else LAWN(o, u, vv, X, Y); });
  fence(m, [[0.9, H - 0.9], [0.9, 0.9], [W - 0.9, 0.9]], 3.4, P.rot, 2);
  const gate = (gx, y, w, h) => Q(m, 'y', y + 0.2, gx, gx + w, 0, h, (o, u, vv) => { o.bias = 0.25; const e = u < 0.5 || u > w - 0.5 || vv > h - 0.5; o.c = e ? P.weiss : mulc(P.rot, (vv % 1.8) < 0.3 ? 0.7 : 1); o.sp = 0.3; if (!e && vv > h - 3.4 && vv < h - 1.6 && (u % 2.4) > 0.6) { o.c = P.glasT; o.e = E(P.warm, 0.5); } });
  if (lv === 1) {   // Löschhütte: Holzschuppen mit rotem Tor, Schlauch-Trockenmast, Handsirene, Löscheimer
    const x0 = 9, x1 = 27, y0 = 3, y1 = 13, wh = 10; m.wallX(x1, y0, y1, 0, wh, mVSiding(P.scheune, 981)); m.wallY(y1, x0, x1, 0, wh, mVSiding(P.scheune, 982)); m.roofX(x0, y0, x1, y1, wh, 5, 1.4, rTiles([C.shin, C.shin2, C.shin3], 983), mVSiding(P.scheune, 984));
    gate(15.5, y1, 9, 8.4); door(m, 'y', y1, 10.4, 3.4, 7.6, { col: P.rot, fr: P.weiss, step: 0 }); dx = 12;
    m.tube([32, 6, 0], [32, 6, 20], 0.4, o => { o.c = C.wood; }); m.tube([30.4, 6, 19], [33.6, 6, 19], 0.3, o => { o.c = C.wood; }); for (const hx of [30.8, 33.2]) m.tube([hx, 6, 19], [hx, 6, 8], 0.22, o => { o.c = P.creme; });
    m.tube([6, 8, 0], [6, 8, 11], 0.3, o => { o.c = P.blechD; }); m.cone(6, 8, 0.4, 1.6, 11, 1.8, o => { o.c = P.rot; o.sp = 0.5; }); for (let k = 0; k < 3; k++) m.cyl(29.4 + k * 1.8, 14.4, 0.7, 0, 1.6, o => { o.c = P.rot; }, o => { o.c = lin('#3f8fa6'); o.sp = 0.8; });
    fireTruck(m, 35.5, 18, false); m.light(20, 15, 8, 40, P.warm, 0.8, 'lamp');
  } else {
    const bays = [0, 0, 1, 2, 3][lv], F = lv >= 3 ? 2 : 1, fh = 11, x0 = 3, x1 = [0, 0, 30, 38, 45][lv], y0 = 3, y1 = 16.5, wh = F * fh + 1;
    const wall = (o, u, vv, X, Y, Z) => { mKlinker(P.klinker, P.klinker2, 985)(o, u, vv); if (Z < 2) o.c = P.betonD; if (Z > fh - 0.2 && Z < fh + 1.2) o.c = Z > fh + 0.3 && Z < fh + 0.7 ? P.rot : P.weiss; };
    m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall); flat(m, x0, y0, x1, y1, wh, 1.4, rKies(P.kies, 986), mFlat(P.weiss));
    dx = 8; door(m, 'y', y1, dx - 1.8, 3.6, 8.4, { col: P.rot, fr: P.weiss, glass: 1, stepC: P.beton }); for (let b = 0; b < bays; b++) gate(13.5 + b * 10.4, y1, 9, 9.4);
    if (F > 1) for (let wx = x0 + 2; wx + 3.8 < x1 - 0.8; wx += 5.4) win(m, 'y', y1, wx, fh + 3.4, 3.8, 4.6, { bars: 1, fr: P.weiss, sill: 0, lit: hash(wx, lv, 987) < 0.6 ? 0.85 : 0.1, light: wx < 8 ? 0.6 : 0 });
    for (let f = 0; f < F; f++) win(m, 'x', x1, y0 + 4, f * fh + 3.6, 4.4, 4.6, { bars: 1, fr: P.weiss, sill: 0, lit: 0.4 });
    m.box(15.6, y1 - 1.4, wh + 1.4, 33.4, y1 - 0.6, wh + 8.2, mFlat(P.anthr), mFlat(P.anthr)); signBoard(m, 'y', y1 - 0.5, 16, wh + 1.5, 'FIRE', 1, P.rot, P.weiss, 1);
    // Schlauchturm: hoch und schmal, mit Lamellen, Uhr (ab Hauptwache) und Sirene
    const tx0 = x0, tx1 = x0 + 6, ty1 = y0 + 6, th = wh + [0, 0, 12, 16, 24][lv]; m.wallX(tx1, y0, ty1, wh, th, mKlinker(P.klinker, P.klinker2, 988)); m.wallY(ty1, tx0, tx1, wh, th, (o, u, vv, X, Y, Z) => { mKlinker(P.klinker, P.klinker2, 989)(o, u, vv); if (Z > th - 5 && Z < th - 1.4 && u > 1.2 && u < 4.8) o.c = (Z % 1) < 0.4 ? P.anthr : P.blechD; }); m.hip(tx0, y0, tx1, ty1, th, 3.4, 0.8, (o) => { o.c = P.rot; o.sp = 0.3; });
    if (lv >= 3) disc(m, 'y', ty1 + 0.3, x0 + 3, th - 8, 1.8, (o, d, an) => { o.c = d > 1.4 ? P.gold : P.weiss; if (d < 1.3 && (Math.abs(an - 1.57) < 0.18 || (Math.abs(an + 0.5) < 0.2 && d < 1))) o.c = P.schwarz; });
    m.tube([x0 + 3, y0 + 3, th + 3.4], [x0 + 3, y0 + 3, th + 6], 0.25, o => { o.c = P.blechD; }); m.cone(x0 + 3, y0 + 3, 0.4, 1.5, th + 6, 1.6, o => { o.c = P.rot; o.sp = 0.5; });
    m.box(dx - 0.8, y1 - 1.6, wh + 1.4, dx + 0.8, y1, wh + 2.8, o => { o.c = P.blau; o.e = E(P.nBlau, 2.4); }); m.light(dx, y1 + 1, wh + 3, 40, P.nBlau, 0.6, 'neon');
    if (lv === 4) { m.box(x1 - 16, y0 + 3, wh + 1.4, x1 - 5, y0 + 10, wh + 8, (o, u, vv) => { const e = vv < 2.2 || vv > 5.8 || (u % 3) < 0.4; o.c = e ? P.weiss : P.glas; if (!e) { o.sp = 0.9; o.e = E(P.warm, 0.7); } }, mFlat(P.rot)); m.tube([x1 - 4, y0 + 4, wh + 1.4], [x1 - 4, y0 + 4, wh + 16], 0.35, o => { o.c = P.blechD; }); m.ell(x1 - 4, y0 + 4, wh + 16.5, 0.7, 0.7, 0.7, o => { o.c = P.rot; o.e = E(P.nRot, 3); }); m.light(x1 - 10, y0 + 11, wh + 5, 36, P.warm, 0.6, 'win'); }
    const nt = [0, 0, 1, 1, 2][lv]; for (let k = 0; k < nt; k++) fireTruck(m, 16 + k * 10.4, 19, lv >= 3); if (lv >= 3) { m.cyl(40, 26, 1.1, 0, 2.6, o => { o.c = P.rot; o.sp = 0.5; }, o => { o.c = P.blechD; }); m.box(39.4, 25.4, 2.6, 40.6, 26.6, 3.2, o => { o.c = P.chrom; }); }
    for (let b = 0; b < bays; b++) m.light(18 + b * 10.4, y1 + 3, 8, 40, P.warm, 0.7, 'lamp'); m.sign = { X: dx, Y: y1, Z: wh + 3, c: 'red' };
  }
  path(m, dx, (lv === 1 ? 13 : 16.5) + 0.8, H - 0.4, 3.6, lv === 1 ? GRAVEL : PAVE); frontFence(m, W, H, 24, 40, 'latte', P.rot);
  m.door = [dx / 16, H / 16 + 0.2];
}; }
[70, 84, 100, 116].forEach((top, i) => def('fire' + (i + 1), 3, 2, top, firePlot(i + 1)));
// ====================== Paket B: Lebensmittel-Kette – Mühle, Molkerei, Metzgerei, Spedition, Supermarkt (je 4 Stufen) + Lieferwagen ======================
function sacks(m, x, y, n, s) { for (let k = 0; k < n; k++) m.ell(x + (k % 3) * 2.1, y + Math.floor(k / 3) * 0.6, 1.1 + Math.floor(k / 3) * 1.5, 1.1, 0.9, 1.1, (o, t, p) => { o.c = mulc(P.creme, 0.85 + hash(k, s, 991) * 0.2); if (p < 0.5) o.c = P.braun; }); }
function silo(m, x, y, r, h, col) { m.cyl(x, y, r, 0, h, (o, u, vv) => { o.c = mulc(col, 0.88 + 0.12 * Math.cos(u * 1.6)); o.sp = 0.5; o.sh = 30; if ((vv * h) % 5 < 0.4) o.c = mulc(col, 0.7); }); m.cone(x, y, r, 0.4, h, r * 0.6, o => { o.c = mulc(col, 0.8); o.sp = 0.4; }); m.tube([x + r, y, 0], [x + r, y, h], 0.2, o => { o.c = P.blechD; }); }
function churn(m, x, y) { m.cyl(x, y, 0.8, 0, 2.2, o => { o.c = P.chrom; o.sp = 0.7; o.sh = 40; }); m.cyl(x, y, 0.5, 2.2, 3, o => { o.c = P.blech; o.sp = 0.6; }, o => { o.c = P.blechD; }); }
function pallet(m, x, y, col) { m.box(x, y, 0, x + 3, y + 2.6, 0.5, o => { o.c = P.holzH; }); m.box(x + 0.2, y + 0.2, 0.5, x + 2.8, y + 2.4, 2.6, (o, u, vv) => { o.c = mulc(col, (Math.floor(u * 0.9) + Math.floor(vv * 0.9)) % 2 ? 0.85 : 1); }, o => { o.c = mulc(col, 1.1); }); }
// Lieferwagen: v & 1 = fährt entlang Y (sonst X), v >> 1 = Farbe. Eigenes kleines Modell, wird vom Renderer frei über die Straße bewegt.
// ---------- Linienbus der Zuzügler (2×2-Bild, Mitte 16/16): 80er-Überlandbus, creme mit roter Bauchbinde, Fensterband, Scheinwerfer ----------
def('bus', 2, 2, 64, (m, v) => {
  const ax = v & 1, L0 = 1.5, L1 = 30.5, W0 = 10.5, W1 = 21.5, H = 16.5;
  const B = (a0, b0, z0, a1, b1, z1, side, top) => ax ? m.box(b0, a0, z0, b1, a1, z1, side, top) : m.box(a0, b0, z0, a1, b1, z1, side, top);
  const side = (o, u, vv, X, Y, Z) => { const k = ax ? Y : X, win = Z >= 8.4 && Z < 13.8; o.c = Z < 5.6 ? P.creme : Z < 7.4 ? P.rot : win ? P.glasT : Z < 15.4 ? P.creme : P.rot; o.sp = win ? 0.9 : 0.45; o.sh = 40; if (win && (k % 4.6) < 0.6) o.c = P.blechD; if (win && v & 2) o.e = E(P.warm, 0.5); if (Z < 2.6) o.c = P.anthr; };
  B(L0, W0, 1.4, L1, W1, H, side, o => { o.c = P.weiss; o.sp = 0.3; });
  B(L0 + 6, W0 + 2, H, L0 + 14, W1 - 2, H + 1.4, o => { o.c = P.blechD; }, o => { o.c = P.blech; o.sp = 0.5; });   // Lüfter auf dem Dach
  for (const a of [L0 + 5, L1 - 6]) for (const b of [W0, W1]) ax ? wheel(m, 'x', b, a, 1.9, 1.9, 0.8, P.chrom) : wheel(m, 'y', a, b, 1.9, 1.9, 0.8, P.chrom);
  const Fr = v & 4 ? L0 - 0.4 : L1, Fl = v & 4 ? L0 - 5 : L1 + 5;   // Front: vorne in Fahrtrichtung
  B(Fr, W0 + 1, 7.6, Fr + 0.4, W1 - 1, 14, o => { o.c = P.glasT; o.sp = 0.9; o.sh = 60; if (v & 2) o.e = E(P.warm, 0.4); });   // Frontscheibe
  for (const b of [W0 + 1, W1 - 2.2]) B(Fr, b, 3, Fr + 0.4, b + 1.2, 4.2, o => { o.c = P.gelb; o.e = E(P.warm, 1.6); });
  B(Fr, W0 + 3, 14.4, Fr + 0.4, W1 - 3, 15.8, o => { o.c = P.schwarz; o.e = E(P.orange, 1.4); });   // Zielschild
  ax ? m.light(16, Fl, 3.5, 34, P.warm, 0.9, 'lamp') : m.light(Fl, 16, 3.5, 34, P.warm, 0.9, 'lamp');
});
def('van', 1, 1, 40, (m, v) => {
  const col = [P.gelb, P.weiss, P.tuerkis, P.orange][(v >> 1) & 3], body = o => { o.c = col; o.sp = 0.5; o.sh = 40; }, cab = (o, u, vv) => { if (vv > 0.3 && vv < 1.7) { o.c = P.glasT; o.sp = 0.9; } else body(o); };
  if (v & 1) { m.box(6, 3.4, 1.2, 10, 9.4, 5.6, (o, u, vv) => { body(o); if (vv > 1.6 && vv < 2.2) o.c = P.rot; }, body); m.box(6.2, 9.4, 1.2, 9.8, 12.2, 4.4, cab, body); wheel(m, 'x', 10, 5, 1.1, 1.1, 0.6, P.chrom); wheel(m, 'x', 10, 10.6, 1.1, 1.1, 0.6, P.chrom); for (const lx of [6.5, 8.9]) m.box(lx, 12.2, 1.8, lx + 0.6, 12.4, 2.4, o => { o.c = P.gelb; o.e = E(P.warm, 1.2); }); m.light(8, 14, 2, 22, P.warm, 0.5, 'lamp'); }
  else { m.box(3.4, 6, 1.2, 9.4, 10, 5.6, (o, u, vv) => { body(o); if (vv > 1.6 && vv < 2.2) o.c = P.rot; }, body); m.box(9.4, 6.2, 1.2, 12.2, 9.8, 4.4, cab, body); wheel(m, 'y', 5, 10, 1.1, 1.1, 0.6, P.chrom); wheel(m, 'y', 10.6, 10, 1.1, 1.1, 0.6, P.chrom); for (const ly of [6.5, 8.9]) m.box(12.2, ly, 1.8, 12.4, ly + 0.6, 2.4, o => { o.c = P.gelb; o.e = E(P.warm, 1.2); }); m.light(14, 8, 2, 22, P.warm, 0.5, 'lamp'); }
});
// ---------- Mühle (2×2): Windmühle → mit Kornspeicher → Steinmühle mit Silo → Mühlenwerk ----------
function millPlot(lv) { return (m, v) => {
  const W = 32, H = 32, cx = lv >= 3 ? 10 : 11, cy = 9, stone = lv >= 3;
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { if (Y > 21 || (X > 13 && X < 19 && Y > 14)) GRAVEL(o, u, vv, X, Y); else { const s = Math.floor(X / 2.5) % 2; o.c = mulc(s ? P.stroh : P.senf, 0.85 + KORN(X * 2, Y * 2, 992) * 0.2); if (Y > 16 || X > 22) LAWN(o, u, vv, X, Y); } });
  picket(m, 0.9, 0.9, 0.9, H - 0.9, 2, P.braun); picket(m, 0.9, 0.9, W - 0.9, 0.9, 2, P.braun);
  // Mühlenturm: unten breit, oben schmal, Kappe und vier Flügel
  const th = stone ? 24 : 20, r0 = stone ? 6 : 5.2; m.cone(cx, cy, r0, r0 * 0.62, 0, th, (o, t, k) => { if (stone) { stoneBlocks(o, t * 5, k * th, 0, 0, 0, 993, 3, 2, P.stein, P.steinD); } else { o.c = mulc(pick(v, [P.weiss, P.creme, P.weiss, P.cremeD]), 0.9 + 0.1 * Math.cos(t * 6)); if (((k * th) % 5) < 0.4) o.c = mulc(P.braun, 0.9); } });
  m.cone(cx, cy, r0 * 0.7, 0.4, th, 5, o => { o.c = pick(v, [P.zRot, P.zBraun, P.zGrau, P.zRot]); o.sp = 0.2; });
  door(m, 'y', cy + r0 - 0.3, cx - 1.6, 3.2, 7, { col: P.braunD, fr: P.creme, arch: 1, step: 0 }); win(m, 'y', cy + r0 * 0.8, cx - 1.2, 12, 2.4, 3, { fr: P.creme, sill: 0, lit: 0.8, bars: 2 });
  const hx = cx + 0.5, hy = cy + r0 * 0.66 + 0.8, hz = th - 1.5; for (let a = 0; a < 4; a++) { const an = a * Math.PI / 2 + 0.5 + v * 0.3, ex = Math.cos(an), ez = Math.sin(an); m.tube([hx, hy, hz], [hx + ex * 11, hy, hz + ez * 11], 0.3, o => { o.c = P.braunD; }); for (let k = 3; k <= 10.5; k += m.h5) for (let w2 = 0; w2 <= 2.4; w2 += m.h5) { const o = m.reset(); o.c = (Math.floor(k) + Math.floor(w2 * 2)) % 2 ? P.creme : mulc(P.creme, 0.82); o.bias = 0.3; m.put(hx + ex * k - ez * w2, hy + 0.2, hz + ez * k + ex * w2, 0, 1, 0); } }
  m.ell(hx, hy, hz, 0.9, 0.6, 0.9, o => { o.c = P.blechD; });
  sacks(m, 16, 19, lv + 1, v); m.box(22, 24, 1, 28, 27, 2.4, (o, u, vv) => planks(o, u, vv, 994, true), o => { o.c = P.stroh; }); wheel(m, 'y', 23.4, 27, 1.2, 1.2, 0.5, P.braunD); wheel(m, 'y', 26.6, 27, 1.2, 1.2, 0.5, P.braunD);
  if (lv >= 2) { const x0 = 19, x1 = 29, y0 = 4, y1 = 12; m.wallX(x1, y0, y1, 0, 9, mVSiding(P.scheune, 995)); m.wallY(y1, x0, x1, 0, 9, mVSiding(P.scheune, 996)); m.roofX(x0, y0, x1, y1, 9, 4, 1, rTiles([C.shin, C.shin2, C.shin3], 997), mVSiding(P.scheune, 998)); door(m, 'y', y1, 21.6, 4.6, 6.6, { col: P.braunD, fr: P.creme, dbl: 1, step: 0 }); }
  if (lv >= 3) silo(m, 26, 17, 2.6, lv === 4 ? 17 : 13, P.blech);
  if (lv === 4) { silo(m, 20.6, 16, 2.2, 14, P.blech); m.tube([13, 8, 16], [20.6, 16, 15], 0.5, o => { o.c = P.blechD; o.sp = 0.4; }); m.tube([20.6, 16, 15.4], [26, 17, 18], 0.4, o => { o.c = P.blechD; }); lampGlobe(m, 4, 28, 8, P.warm); m.light(4, 28, 8, 40, P.warm, 0.8, 'lamp'); }
  m.light(cx, cy + r0 + 2, 7, 36, P.warm, 0.8, 'lamp'); frontFence(m, W, H, 16, 6, 'latte', P.braun); m.door = [1, H / 16 + 0.2];
}; }
[92, 92, 100, 100].forEach((top, i) => def('mill' + (i + 1), 2, 2, top, millPlot(i + 1)));
// ---------- Molkerei (3×2): Hofmolkerei → Molkerei → Großmolkerei → Milchwerk ----------
function dairyPlot(lv) { return (m, v) => {
  const W = 48, H = 32, F = lv >= 3 ? 2 : 1, fh = 10.5, x0 = 3, x1 = [0, 24, 30, 30, 34][lv], y0 = 3, y1 = 17, wh = F * fh + 1, bl = P.himmel;
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { if ((Y > 18.5 || X > x1 + 1) && !(X > 30 && Y > 21)) PAVE(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); });
  picket(m, 30, 21, 46.4, 21, 2, P.braun); picket(m, 30, 21, 30, 30.6, 2, P.braun); cow(m, 33, 23.4); if (lv >= 2) cow(m, 38.6, 26.4); for (let k = 0; k < 3; k++) churn(m, 20 + k * 2, 27.6); m.box(41.6, 22, 0, 45.4, 23.6, 1.6, o => { o.c = P.holzH; }, o => { o.c = lin('#3f8fa6'); o.sp = 0.8; });
  hedge(m, 0.4, 0.4, W - 0.4, 1.6, 2.6, 1001 + lv); hedge(m, 0.4, 0.4, 1.6, H - 1, 2.6, 1002 + lv);
  const wall = (o, u, vv, X, Y, Z) => { const t = (Math.floor(u / 1.6) + Math.floor(Z / 1.6)) % 2; o.c = Z < 5 ? mulc(t ? P.weiss : bl, 0.96) : mulc(P.weiss, 0.94 + KORN(u * 2, Z * 2, 1003) * 0.07); o.sp = 0.2; const k = Z % fh; if (Z > fh - 0.6 && k < 1.2) o.c = bl; };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall);
  if (lv === 1) m.roofX(x0, y0, x1, y1, wh, 5.5, 1.4, rTiles(TILES[0], 1004), mPutz(P.weiss, 1005, P.weiss)); else flat(m, x0, y0, x1, y1, wh, 1.4, rKies(P.kies2, 1004), mFlat(bl));
  const dx = 9; door(m, 'y', y1, dx - 2, 4, 8.4, { col: bl, fr: P.weiss, glass: 1 }); awning(m, 'y', y1, dx - 3.2, dx + 3.2, 10.2, 2, 0.8, bl, P.weiss, 1.5);
  for (let f = 0; f < F; f++) for (let wx = 14; wx + 4 < x1 - 0.6; wx += 5.6) win(m, 'y', y1, wx, f * fh + 3.6, 4, 4.6, { bars: 1, fr: bl, sill: f ? 0 : P.stein, lit: 0.7, light: !f && wx === 14 ? 0.7 : 0, inner: f ? null : items([P.weiss, P.gelb, P.weiss, P.himmel]) });
  for (let f = 0; f < F; f++) win(m, 'x', x1, y0 + 4, f * fh + 3.6, 4.4, 4.6, { bars: 1, fr: bl, sill: 0, lit: 0.4 });
  // große Milchkanne als Zeichen auf dem Dach / am Giebel
  const sx = x0 + 6, sy = y1 - 3, sz = lv === 1 ? wh + 3 : wh + 1.4; m.cyl(sx, sy, 2.2, sz, sz + 5, o => { o.c = P.chrom; o.sp = 0.7; o.sh = 40; }); m.cone(sx, sy, 2.2, 1.1, sz + 5, 1.6, o => { o.c = P.chrom; o.sp = 0.7; }); m.cyl(sx, sy, 1.2, sz + 6.6, sz + 7.6, o => { o.c = P.blech; }, o => { o.c = P.blechD; }); Q(m, 'y', sy + 2.3, sx - 1.2, sx + 1.2, sz + 1.6, sz + 3.4, o => { o.c = bl; o.bias = 0.3; }); m.sign = { X: sx, Y: sy, Z: sz + 4, c: 'white' };
  // Hof: Milchkannen an der Rampe, Edelstahl-Tanks wachsen mit
  m.box(x1 - 9, y1, 0, x1 - 1, y1 + 3, 2, mFlat(P.beton), mFlat(P.betonD)); for (let k = 0; k < 2 + lv; k++) churn(m, x1 - 8 + k * 1.9, y1 + 1.5 + (k % 2) * 0.6);
  const nt = [0, 1, 2, 3, 4][lv]; for (let k = 0; k < nt; k++) { const tx = x1 + 4.4 + (k % 2) * 6, ty = 6 + Math.floor(k / 2) * 7; if (tx < W - 3) silo(m, tx, ty, 2.5, 12 + lv * 1.5, P.chrom); }
  if (lv >= 3) { m.tube([x1, 8, wh - 2], [x1 + 4.4, 6, 12], 0.4, o => { o.c = P.chrom; o.sp = 0.6; }); bench(m, 4, 21, 'x', bl); }
  if (lv === 4) { signBoard(m, 'y', y1 + 0.3, 14, fh - 0.2, 'MILK', 0.62, bl, P.weiss, 0.8); car(m, 24.6, 22.6, P.weiss, 'y'); }
  path(m, dx, y1 + 0.8, H - 0.4, 3.6); frontFence(m, W, H, 24, 36, 'latte', P.weiss); m.light(dx, y1 + 3, 8, 40, P.warm, 0.9, 'lamp'); m.door = [dx / 16, H / 16 + 0.2];
}; }
[84, 84, 96, 96].forEach((top, i) => def('dairy' + (i + 1), 3, 2, top, dairyPlot(i + 1)));
// ---------- Metzgerei (2×2): Metzgerei → mit Räucherkammer → Fleischerei → Feinkost ----------
function butcherPlot(lv) { return (m, v) => {
  const W = 32, H = 32, F = lv >= 3 ? 2 : 1, fh = 10.5, x0 = lv === 1 ? 6 : 4, x1 = lv === 1 ? 26 : 29, y0 = 3, y1 = 15.5, wh = F * fh + 1, wc = pick(v, [P.creme, P.weiss, P.rosa, P.creme]);
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { if (Y > 17) PAVE(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); }); backHedge(m, W, H, 1011 + lv, 2.6);
  const wall = (o, u, vv, X, Y, Z) => { if (Z < 2.6) { const t = (Math.floor(u / 1.3) + Math.floor(Z / 1.3)) % 2; o.c = t ? P.weiss : P.rot; o.sp = 0.3; return; } mPutz(wc, 1012)(o, u, vv, X, Y, 9); const k = Z % fh; if (Z > fh - 0.6 && k < 1) o.c = P.rot; };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall); m.roofX(x0, y0, x1, y1, wh, 6, 1.4, rTiles(TILES[lv >= 3 ? 1 : 0], 1013), mPutz(wc, 1014, wc));
  const dx = x1 - 6; door(m, 'y', y1, dx - 2, 4, 8.4, { col: P.rot, fr: P.weiss, glass: 1 });
  Q(m, 'y', y1 + 0.25, x0 + 2, dx - 3.4, 3, 8.6, (o, u, vv) => { o.bias = 0.25; const w2 = dx - 5.4 - x0, e = u < 0.6 || u > w2 - 0.6 || vv < 0.6 || vv > 5; if (e) { o.c = P.weiss; return; } o.c = P.glas; o.sp = 0.9; o.e = E(P.warm, 0.8); if (vv > 3.2 && vv < 4.6 && (u % 1.5) < 0.9) { o.c = lin('#a8452f'); o.e = E(P.warm, 0.3); } if (vv > 0.8 && vv < 2.2 && (u % 2.4) < 1.6) { o.c = P.rosa; o.e = E(P.warm, 0.3); } });
  awning(m, 'y', y1, x0 + 1, x1 - 1, 11.2, 1.7, 0.9, P.rot, P.weiss, 2); m.light(x0 + 6, y1 + 3, 7, 40, P.warm, 1, 'lamp');
  // Zeichen: Wurstkette über der Markise
  m.box(x0 + 0.6, y1 - 0.2, wh + 1.6, x0 + 18.6, y1 + 0.6, wh + 8.6, mFlat(P.braunD), mFlat(P.braunD)); signBoard(m, 'y', y1 + 0.7, x0 + 1, wh + 1.8, 'MEAT', 1, P.rot, P.weiss, 0.9); m.sign = { X: x0 + 8, Y: y1, Z: wh, c: 'red' };
  if (F > 1) { for (let wx = x0 + 2; wx + 3.6 < x1 - 0.8; wx += 5.4) win(m, 'y', y1, wx, fh + 3.4, 3.6, 4.6, { bars: 2, fr: P.weiss, sh: P.rot, sill: 0, lit: hash(wx, lv, 1015) < 0.6 ? 0.8 : 0.1, box: lv === 4 ? 1 : 0 }); win(m, 'x', x1, y0 + 4, fh + 3.4, 4, 4.6, { bars: 2, fr: P.weiss, sill: 0, lit: 0.4 }); }
  win(m, 'x', x1, y0 + 4, 3.6, 4, 4.6, { bars: 2, fr: P.weiss, sill: 0, lit: 0.5 });
  if (lv >= 2) { chimney80(m, x0 + 2, y0 + 2, x0 + 5.4, y0 + 5.4, wh + 2, wh + 14); m.smoke.push([x0 + 3.7, y0 + 3.7, wh + 15]); } else chimney80(m, x0 + 3, y0 + 2.5, x0 + 5.4, y0 + 5, wh + 2, wh + 9);
  if (lv === 4) { signBoard(m, 'x', x1 + 0.3, y0 + 1.4, fh - 1.4, 'DELI', 0.62, P.rot, P.nGelb, 1.2); for (const px of [3.4, 28.6]) { m.cyl(px, 20.4, 1.3, 0, 2, o => { o.c = lin('#a8623a'); }, o => { o.c = P.braunD; }); m.ell(px, 20.4, 3.4, 1.5, 1.5, 1.6, o => { o.c = P.laub; }); } }
  // Vorplatz: Tafel mit Angebot, Kisten, Bank
  m.box(dx + 3.6, 19, 0, dx + 5.4, 19.6, 4.4, o => { o.c = P.braunD; }, o => { o.c = P.braun; }); bitmap(m, 'y', 19.7, dx + 3.8, 1.6, ['WWW', '   ', 'WW ', '   ', 'WWW'], { W: P.weiss }, 0.45, 0.3);
  crate(m, x0 + 1, 18.4, 0, 3, 2.4, 1.8, P.holzH, [P.rot, P.rosa]); if (lv >= 2) crate(m, x0 + 4.6, 18.8, 0, 3, 2.4, 1.8, P.holzH, [P.weiss, P.creme]); if (lv >= 3) bench(m, 4, 25, 'x', P.rot);
  path(m, dx, y1 + 0.8, H - 0.4, 3.6); frontFence(m, W, H, 16, 26, 'latte', P.weiss); m.door = [dx / 16, H / 16 + 0.2];
}; }
[76, 82, 92, 92].forEach((top, i) => def('butch' + (i + 1), 2, 2, top, butcherPlot(i + 1)));
// ---------- Spedition (3×2): Fuhrhof → Spedition → Speditionshof → Logistikzentrum ----------
function cargoPlot(lv) { return (m, v) => {
  const W = 48, H = 32, bays = [0, 1, 2, 2, 3][lv], x0 = 3, x1 = [0, 20, 28, 30, 37][lv], y0 = 3, y1 = 15, wh = lv >= 3 ? 14 : 11, oc = P.gelb;
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { ASPH(o, u, vv, X, Y); if (Y > 21.6 && Y < 22.2 && X > 4 && X < 44 && (X % 3) < 1.8) o.c = P.weiss; });
  fence(m, [[0.9, H - 0.9], [0.9, 0.9], [W - 0.9, 0.9]], 3.6, P.blechD, 3);
  const wall = (o, u, vv, X, Y, Z) => { mBlech(P.blech, 1021)(o, u, vv, X, Y, Z); if (Z > wh - 3 && Z < wh - 1.4) { o.c = oc; o.sp = 0.3; } if (Z < 1.6) o.c = P.betonD; };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall); flat(m, x0, y0, x1, y1, wh, 1, rBlech(P.blechD, 1022), mFlat(oc));
  for (let b = 0; b < bays; b++) { const gx = x0 + 8.5 + b * 9.4; Q(m, 'y', y1 + 0.2, gx, gx + 8, 0, 8, (o, u, vv) => { o.bias = 0.25; const e = u < 0.5 || u > 7.5 || vv > 7.5; o.c = e ? P.betonD : mulc(P.weiss, (vv % 1.6) < 0.3 ? 0.72 : 0.96); o.sp = 0.3; }); m.box(gx, y1, 0, gx + 8, y1 + 2.4, 1.6, mFlat(P.beton), mFlat(P.betonD)); m.light(gx + 4, y1 + 3, 7, 36, P.warm, 0.6, 'lamp'); }
  const dx = x0 + 4; door(m, 'y', y1, dx - 1.8, 3.6, 7.6, { col: oc, fr: P.weiss, glass: 1, stepC: P.beton }); win(m, 'x', x1, y0 + 3, 4, 5, 4.4, { bars: 1, fr: oc, sill: 0, lit: 0.7 });
  if (lv >= 3) { const bx0 = x1 + 1, bx1 = Math.min(W - 3, x1 + 11), F = lv === 4 ? 3 : 2, bh = F * 9.6 + 1; if (lv === 3 || lv === 4) { m.wallX(bx1, y0, 12, 0, bh, mWasch(P.beton, 1023)); m.wallY(12, bx0, bx1, 0, bh, (o, u, vv, X, Y, Z) => { mWasch(P.beton, 1024)(o, u, vv); if ((Z % 9.6) > 8.4) o.c = oc; }); flat(m, bx0, y0, bx1, 12, bh, 1.2, rKies(P.kies, 1025), mFlat(P.betonD)); for (let f = 0; f < F; f++) for (let wx = bx0 + 1.2; wx + 3 < bx1; wx += 4.2) win(m, 'y', 12, wx, f * 9.6 + 3.2, 3, 4.2, { bars: 1, fr: oc, sill: 0, lit: hash(f, wx, 1026) < 0.6 ? 0.85 : 0.1 }); antenna(m, bx0 + 3, y0 + 3, bh + 1.2, 8); } }
  if (lv === 4) { m.box(x0 + 9, y1 - 1.4, wh + 1, x0 + 31, y1 - 0.6, wh + 8, mFlat(P.anthr), mFlat(P.anthr)); signBoard(m, 'y', y1 - 0.5, x0 + 9.6, wh + 1.2, 'CARGO', 1, oc, P.anthr, 0.8); m.light(x0 + 20, y1 + 1, wh + 5, 40, oc, 0.4, 'neon'); }
  // Hof: Lieferwagen (wachsen mit), Paletten, Fässer, Zapfsäule
  const nv = [0, 1, 1, 2, 3][lv]; for (let k = 0; k < nv; k++) { const px = 30 - k * 7.4, py = 23.4; if (WART.PARK) { WART.PARK.lieferwagen(m, px, py, oc, P.rot); continue; } /* 74-MASS */ m.box(px, py, 1.2, px + 4, py + 6, 5.6, (o, u, vv) => { o.c = oc; o.sp = 0.5; if (vv > 1.6 && vv < 2.2) o.c = P.rot; }, o => { o.c = oc; }); m.box(px + 0.2, py + 6, 1.2, px + 3.8, py + 8.4, 4.4, (o, u, vv) => { if (vv > 0.3 && vv < 1.7) { o.c = P.glasT; o.sp = 0.9; } else o.c = oc; }, o => { o.c = oc; }); wheel(m, 'x', px + 4, py + 1.6, 1.1, 1.1, 0.6, P.chrom); wheel(m, 'x', px + 4, py + 7, 1.1, 1.1, 0.6, P.chrom); }
  pallet(m, 38, 17, P.creme); pallet(m, 41.6, 17.4, P.koralle); if (lv >= 2) { pallet(m, 38.4, 20.6, P.mint); m.box(38.6, 17.2, 2.6, 41.2, 19.4, 4.6, o => { o.c = P.himmel; }); } for (let k = 0; k < 2; k++) m.cyl(4 + k * 2.2, 18.4, 1, 0, 2.8, o => { o.c = k ? P.blau : P.rot; o.sp = 0.4; }, o => { o.c = P.blechD; });
  lampGlobe(m, 44.4, 28.6, 10, P.warm); m.light(44, 28.6, 10, 56, P.warm, 1, 'lamp'); m.light(dx, y1 + 3, 7, 36, P.warm, 0.8, 'lamp');
  frontFence(m, W, H, 22, 30, 'draht'); m.door = [dx / 16, H / 16 + 0.2]; m.sign = { X: x0 + 12, Y: y1, Z: wh + 2, c: 'yellow' };
}; }
[70, 70, 96, 108].forEach((top, i) => def('cargo' + (i + 1), 3, 2, top, cargoPlot(i + 1)));
// ---------- Supermarkt (3×2): Kaufladen → Supermarkt → großer Supermarkt → Einkaufsmarkt ----------
function martPlot(lv) { return (m, v) => {
  const W = 48, H = 32, x0 = 3, x1 = [0, 26, 33, 40, 45][lv], y0 = 3, y1 = [0, 15, 16, 17, 17][lv], wh = [0, 11, 12, 13, 15][lv], rc = P.rot;
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { ASPH(o, u, vv, X, Y); if (Y > 24 && Y < 30.4 && X > 22 && Math.abs((X % 6.2) - 3) < 0.3) o.c = P.weiss; if (X > x1 + 1 && Y < y1) LAWN(o, u, vv, X, Y); });
  const wall = (o, u, vv, X, Y, Z) => { o.c = mulc(P.weiss, 0.94 + KORN(u * 2, Z * 2, 1031) * 0.07); o.sp = 0.15; if (Z < 1.8) o.c = P.betonD; if (Z > wh - 3.4) { o.c = Z > wh - 2.4 && Z < wh - 1.8 ? P.gelb : rc; o.sp = 0.3; } };
  m.wallX(x1, y0, y1, 0, wh, wall); m.wallY(y1, x0, x1, 0, wh, wall); flat(m, x0, y0, x1, y1, wh, 1, rKies(P.kies2, 1032), mFlat(rc));
  // Glasfront mit Regalen und Schiebetür, Vordach
  Q(m, 'y', y1 + 0.25, x0 + 1.4, x1 - 1.4, 1.8, wh - 4, (o, u, vv) => { o.bias = 0.25; const w2 = x1 - x0 - 2.8, e = u < 0.5 || u > w2 - 0.5 || vv > wh - 6.4 || (u % 5.2) < 0.4; if (e) { o.c = P.weiss; return; } o.c = P.glas; o.sp = 0.9; o.sh = 60; o.e = E(P.warm, 0.85); if (vv > 1 && vv < 4 && (vv % 1.5) > 0.5) { o.c = [P.rot, P.gelb, P.gruen, P.blau, P.orange][Math.floor(u * 1.2) % 5]; o.e = E(P.warm, 0.35); } });
  const dx = x0 + 9; door(m, 'y', y1, dx - 2.6, 5.2, 7.4, { col: P.glasT, fr: P.weiss, glass: 2, dbl: 1, step: 0 }); m.box(x0 + 1, y1, wh - 4, x1 - 1, y1 + 2.6, wh - 3.2, mFlat(rc), mFlat(P.weiss));
  const txt = lv === 1 ? 'SHOP' : 'MART', sw = 4 * 4 + 1.2; m.box(x0 + 2, y1 - 1.4, wh + 1, x0 + 3.4 + sw, y1 - 0.6, wh + 8, mFlat(P.anthr), mFlat(P.anthr)); signBoard(m, 'y', y1 - 0.5, x0 + 2.6, wh + 1.2, txt, 1, rc, P.weiss, 1.2); m.light(x0 + 11, y1 + 1, wh + 5, 40, P.nRot, 0.45, 'neon'); m.sign = { X: x0 + 11, Y: y1, Z: wh + 5, c: 'red' };
  win(m, 'x', x1, y0 + 3, 4, y1 - y0 - 6, 4.6, { bars: 1, fr: rc, sill: 0, lit: 0.7, inner: items([P.rot, P.gelb, P.blau, P.gruen]) });
  // Vorplatz: Einkaufswagen-Reihe, Obststand, Parkplatz mit Autos, Lüftung auf dem Dach
  for (let k = 0; k < 2 + lv; k++) { const px = x0 + 15 + k * 1.3, py = y1 + 3.2; m.box(px, py, 1.2, px + 1, py + 1.8, 2.6, (o, u, vv) => { if ((Math.floor(u * 3) + Math.floor(vv * 3)) % 2) { o.skip = true; return; } o.c = P.chrom; o.sp = 0.7; }); m.tube([px + 0.5, py + 1.8, 2.6], [px + 0.5, py + 2.3, 3.4], 0.14, o => { o.c = P.rot; }); }
  crate(m, x0 + 1, y1 + 2.6, 0, 3.4, 2.6, 2, P.holzH, [P.rot, P.orange, P.gelb]); crate(m, x0 + 1.2, y1 + 5.6, 0, 3.4, 2.6, 2, P.holzH, [P.gruen, P.gelb]);
  const cars = [0, 1, 2, 2, 3][lv]; for (let k = 0; k < cars; k++) car(m, 23.6 + k * 6.2 + 1.2, 24.6, [P.blau, P.senf, P.mint][k % 3], 'y');
  m.box(x0 + 4, y0 + 3, wh + 1, x0 + 8, y0 + 6, wh + 2.8, mBlech(P.blech, 1033)); if (lv >= 3) m.box(x1 - 9, y0 + 3, wh + 1, x1 - 4, y0 + 7, wh + 3, mBlech(P.blech, 1034));
  if (lv === 4) { m.tube([44.4, 27, 0], [44.4, 27, 22], 0.5, o => { o.c = P.blechD; }); m.box(42, 26.6, 16, 46.8, 27.4, 22, o => { o.c = rc; o.e = E(P.nRot, 0.5); }, o => { o.c = P.weiss; }); bitmap(m, 'y', 27.5, 43, 17.6, ['W W', 'WWW', 'W W'], { W: { c: P.weiss, e: E(P.weiss, 0.8) } }, 1, 0.3); for (let k = 0; k < 8; k++) m.ell(x0 + 2 + k * (x1 - x0 - 4) / 7, y1 + 2.7, wh - 4.4, 0.4, 0.4, 0.4, o => { const c = [P.nGelb, P.nPink, P.nCyan][k % 3]; o.c = c; o.e = E(c, 2); }); }
  lampGlobe(m, 20.6, 30, 10, P.warm); m.light(20.6, 30, 10, 56, P.warm, 1, 'lamp'); m.light(dx, y1 + 4, 7, 50, P.warm, 1.1, 'lamp');
  m.door = [dx / 16, H / 16 + 0.2];
}; }
[78, 80, 82, 86].forEach((top, i) => def('mart' + (i + 1), 3, 2, top, martPlot(i + 1)));
// ====================== Paket C: 80er-Freizeit – Eisdiele, Kino, Disco, Bowling, Rollschuhbahn, Spielhalle, Videothek (je 4 Stufen) ======================
function parasol(m, x, y, c) { const st = m.st; if (st) st.busy++;   /* steht am Boden: die Aufstockung darf ihn nicht strecken */ try { schirm(m, x, y, c); } finally { if (st) st.busy--; } }
function schirm(m, x, y, c) { m.cyl(x, y, 1.6, 3, 3.4, o => { o.c = P.weiss; }); m.tube([x, y, 0], [x, y, 9], 0.25, o => { o.c = P.blech; }); m.cone(x, y, 4, 0.3, 8.4, 2.2, (o, t) => { o.c = Math.floor(t * 8 / 6.283) % 2 ? c : P.weiss; }); }
function cow(m, x, y) { const pat = s => (o, u, vv) => { o.c = hash(Math.floor(u * 1.2), Math.floor(vv * 1.2), s) > 0.55 ? P.schwarz : P.weiss; }; m.box(x, y, 1.6, x + 4, y + 2, 3.8, pat(1099), pat(1098)); for (const [lx, ly] of [[x + 0.4, y + 0.3], [x + 3.4, y + 0.3], [x + 0.4, y + 1.7], [x + 3.4, y + 1.7]]) m.tube([lx, ly, 0], [lx, ly, 1.6], 0.3, o => { o.c = P.weiss; }); m.box(x + 4, y + 0.4, 2.6, x + 5.4, y + 1.6, 4.2, o => { o.c = P.weiss; }, o => { o.c = P.schwarz; }); m.ell(x + 5.5, y + 1, 2.9, 0.5, 0.6, 0.5, o => { o.c = P.rosa; }); }
function bulbs(m, x0, x1, y, z, n) { for (let k = 0; k < n; k++) m.ell(x0 + (x1 - x0) * k / (n - 1), y, z, 0.4, 0.4, 0.4, o => { const c = [P.nGelb, P.nPink, P.nCyan][k % 3]; o.c = c; o.e = E(c, 2.2); }); }
function mirrorBall(m, x, y, z, r) { m.tube([x, y, z - r - 2], [x, y, z - r], 0.2, o => { o.c = P.blechD; }); m.ell(x, y, z, r, r, r, (o, t, p) => { const k = (Math.floor(t * 4) + Math.floor(p * 4)) % 2; o.c = k ? P.chrom : P.weiss; o.sp = 0.9; o.sh = 60; o.e = E([P.nPink, P.nCyan, P.nGelb][(Math.floor(t * 4) + Math.floor(p * 3)) % 3], k ? 0.5 : 1.4); }); m.light(x, y, z, 40, P.nPink, 0.5, 'neon'); }
// Halle mit farbigem Band, Glasfront und Neon-Schild (englisch) über dem Eingang
function hall(m, o) {
  const fh = 10, wall = (q, u, vv, X, Y, Z) => { mPutz(o.wc, 1101)(q, u, vv, X, Y, 9); if (Z < 2) q.c = P.betonD; if (Z > o.wh - 2.6) { q.c = Z > o.wh - 1.8 && Z < o.wh - 1.2 ? P.weiss : o.bc; q.sp = 0.3; } };
  m.wallX(o.x1, o.y0, o.y1, 0, o.wh, wall); m.wallY(o.y1, o.x0, o.x1, 0, o.wh, wall); flat(m, o.x0, o.y0, o.x1, o.y1, o.wh, 1.2, rKies(P.kies, 1102), mFlat(o.bc));
  door(m, 'y', o.y1, o.dx - 2.2, 4.4, 8, { col: o.bc, fr: P.weiss, glass: 2, dbl: 1, stepC: P.beton, glow: o.gc });
  for (const g of o.glass || []) Q(m, 'y', o.y1 + 0.25, g[0], g[1], 2.4, 8.4, (q, u, vv) => { q.bias = 0.25; const w = g[1] - g[0], e = u < 0.5 || u > w - 0.5 || vv > 5.5 || (u % 4) < 0.4; q.c = e ? P.weiss : P.glas; if (!e) { q.sp = 0.9; q.e = E(o.gc || P.warm, 0.8); if (o.inner && vv < 3.4 && (u % 2) > 0.7) { q.c = o.inner[Math.floor(u * 0.7) % o.inner.length]; q.e = E(q.c, 0.5); } } });
  for (let f = 1; f * fh + 8 < o.wh; f++) for (let wx = o.x0 + 2; wx + 4 < o.x1 - 0.6; wx += 5.4) win(m, 'y', o.y1, wx, f * fh + 2.6, 4, 4.4, { bars: 1, fr: o.bc, sill: 0, lit: 0.8, glow: o.gc || P.warm });
  win(m, 'x', o.x1, o.y0 + 3, 3.6, Math.min(6, o.y1 - o.y0 - 6), 4.4, { bars: 1, fr: o.bc, sill: 0, lit: 0.6, glow: o.gc || P.warm });
  if (o.sign) { const sc = o.sign.sc || 1, big = sc === 1 && textW(o.sign.t, 1) + 2 <= o.x1 - o.x0, w = textW(o.sign.t, big) * sc + 1.2, hh = (big ? 7 : 5) * sc, a0 = Math.max(o.x0 + 0.4, Math.min(o.sign.a0 != null ? o.sign.a0 : 1e9, o.x1 - w - 0.4, (o.x0 + o.x1 - w) / 2 + (o.sign.a0 != null ? 99 : 0))), z = o.wh + 1.2; m.box(a0 - 0.4, o.y1 - 1.4, z - 0.2, a0 + w + 0.4, o.y1 - 0.6, z + hh + 1.8, mFlat(P.anthr), mFlat(P.anthr)); signBoard(m, 'y', o.y1 - 0.5, a0, z, o.sign.t, sc, P.anthr, o.sign.col, 1.6, big); m.light((o.x0 + o.x1) / 2, o.y1 + 1.5, z + 3, 44, o.sign.col, 0.6, 'neon'); m.sign = { X: (o.x0 + o.x1) / 2, Y: o.y1, Z: z + 3, c: 'pink' }; }
  if (o.tube) { neon(m, [[o.x0, o.y1 + 0.3, o.wh - 3.2], [o.x1, o.y1 + 0.3, o.wh - 3.2]], o.tube, 0.3); neon(m, [[o.x1 + 0.3, o.y0, o.wh - 3.2], [o.x1 + 0.3, o.y1, o.wh - 3.2]], o.tube, 0.3); }
  m.box(o.dx - 3, o.y1, 8.7, o.dx + 3, o.y1 + 2.2, 9.5, (q, u) => { q.c = Math.floor(u / 1.5) % 2 ? P.weiss : o.bc; }, q => { q.c = mulc(o.bc, 1.1); q.sp = 0.3; });   // Türvordach in Hausfarbe
  if (o.tube) for (const px of [o.dx - 4.4, o.dx + 4.4]) if (px > o.x0 + 1 && px < o.x1 - 1) tub(m, px, o.y1 + 1.6, Math.floor(o.dx + o.wh));   // ab Stufe 3: Blumenkübel am Eingang
  m.light(o.dx, o.y1 + 3, 7, 40, o.gc || P.warm, 0.9, 'lamp');
}
const plotGnd = (m, W, H, yPave, back) => { gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { if (Y > yPave) (back === 'asph' ? ASPH : PAVE)(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); }); hedge(m, 0.4, 0.4, W - 0.4, 1.6, 2.6, 1103 + W); hedge(m, 0.4, 0.4, 1.6, H - 1, 2.6, 1104 + H); };
// ---------- Eisdiele (2×2): Eiswagen → Eisdiele → Eiscafé → Eispalast ----------
function icePlot(lv) { return (m, v) => {
  const W = 32, H = 32, pc = pick(v, [P.rosa, P.mint, P.himmel, P.gelb]); plotGnd(m, W, H, 16.5); let dx = 16;
  const cone = (x, y, z, s) => { m.cone(x, y, 0.3 * s, 2 * s, z, 5 * s, (o, t, k) => { o.c = mulc(P.brot, (Math.floor(t * 3) + Math.floor(k * 6)) % 2 ? 0.85 : 1); }); m.ell(x, y, z + 6 * s, 2.3 * s, 2.3 * s, 2 * s, o => { o.c = P.rosa; o.sp = 0.3; }); m.ell(x + 0.6 * s, y + 0.4 * s, z + 8.2 * s, 1.8 * s, 1.8 * s, 1.6 * s, o => { o.c = P.creme; o.sp = 0.3; }); m.ell(x + 0.8 * s, y + 0.6 * s, z + 9.8 * s, 0.6 * s, 0.6 * s, 0.6 * s, o => { o.c = P.rot; }); };
  if (lv === 1) { m.box(10, 6, 2, 22, 13, 9.6, (o, u, vv) => { o.c = vv < 2.4 ? pc : P.weiss; o.sp = 0.3; if (vv > 3.4 && vv < 6.4 && u > 1.5 && u < 10.5) { o.c = P.glas; o.e = E(P.warm, 0.8); } }, o => { o.c = P.weiss; }); wheel(m, 'y', 12.5, 13, 1.4, 1.4, 0.6, P.chrom); wheel(m, 'y', 19.5, 13, 1.4, 1.4, 0.6, P.chrom); awning(m, 'y', 13, 9.4, 22.6, 10, 3, 1.2, pc, P.weiss, 1.5); cone(16, 9.5, 9.6, 0.8); m.light(16, 15, 6, 36, P.warm, 0.9, 'lamp'); parasol(m, 24.5, 22, pc); }
  else { const o = { x0: 5, x1: 27, y0: 4, y1: 15, wh: lv === 4 ? 21 : 11.5, wc: pc, bc: P.tuerkis, dx: 22.5, glass: [[7, 19]], inner: [P.rosa, P.creme, P.mint, P.braun], sign: lv >= 3 ? { t: 'ICE', col: P.nPink, a0: 6 } : null, tube: lv === 4 ? P.nCyan : null }; hall(m, o); dx = o.dx; awning(m, 'y', 15, 6, 20, 10.4, 2.4, 1, P.rosa, P.weiss, 1.5); cone(lv >= 3 ? 23 : 12, 9, o.wh + 1.2, lv === 4 ? 1.25 : 1);
    parasol(m, 6, 22, P.rosa); if (lv >= 3) { parasol(m, 13, 26, P.tuerkis); bulbs(m, 3, 29, 30.4, 7.4, 9); for (const px of [2.4, 29.6]) m.tube([px, 30.4, 0], [px, 30.4, 8], 0.3, o2 => { o2.c = P.weiss; }); } if (lv === 4) parasol(m, 27, 24, P.gelb); }
  for (const [fx, fy] of [[2.8, 18.5], [29.2, 18.5]]) { m.cyl(fx, fy, 1.2, 0, 1.8, o => { o.c = P.weiss; }, o => { o.c = P.braunD; }); m.ell(fx, fy, 3, 1.4, 1.4, 1.3, (o, t, p) => { o.c = p < 1.1 ? P.rosa : P.laub; }); }
  path(m, dx, 16, H - 0.4, 3.6); frontFence(m, W, H, dx, 6, 'latte', P.weiss); m.door = [dx / 16, H / 16 + 0.2];
}; }
[70, 74, 78, 92].forEach((top, i) => def('ice' + (i + 1), 2, 2, top, icePlot(i + 1)));
// ---------- Kino (3×2): Autokino → Kino → Doppelkino → Multiplex ----------
function cinePlot(lv) { return (m, v) => {
  const W = 48, H = 32; let dx = 24;
  if (lv === 1) { gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { ASPH(o, u, vv, X, Y); if (Y > 9 && ((Y - 9) % 7) < 0.4 && X > 4 && X < 34) o.c = P.weiss; }); fence(m, [[0.9, H - 0.9], [0.9, 0.9], [W - 0.9, 0.9]], 3.4, P.braun, 2);
    for (const px of [5, 29]) m.tube([px, 3, 0], [px, 3, 22], 0.6, o => { o.c = P.blechD; }); m.box(3, 2.4, 7, 31, 3.6, 22, o => { o.c = P.anthr; }, o => { o.c = P.anthr; }); Q(m, 'y', 3.7, 4, 30, 8, 21, (o, u, vv) => { o.bias = 0.3; o.c = P.weiss; const s = hash(Math.floor(u / 3), Math.floor(vv / 3), 1110 + v); o.e = E(s > 0.6 ? P.nCyan : s > 0.3 ? P.kalt : P.nGelb, 0.55); }); m.light(17, 8, 14, 70, P.kalt, 0.9, 'neon');
    for (const [cx2, cy2, c] of [[6, 10, P.rot], [14, 10.6, P.senf], [22, 10, P.blau], [10, 18, P.mint], [19, 18.4, P.weiss]]) car(m, cx2, cy2, c, 'y');
    m.box(36, 20, 0, 45, 27, 8, mVSiding(P.rot, 1111), mFlat(P.blechD)); Q(m, 'y', 27.2, 38, 43, 3, 6, o => { o.bias = 0.25; o.c = P.glas; o.e = E(P.warm, 1); }); awning(m, 'y', 27, 36.5, 44.5, 7.6, 2, 0.8, P.rot, P.weiss, 1.5); m.box(38.6, 20.6, 8, 40.2, 22, 9.6, o => { o.c = P.anthr; }, o => { o.c = P.gelb; o.e = E(P.warm, 2); }); m.light(40, 28, 6, 36, P.warm, 0.8, 'lamp'); bulbs(m, 36, 45, 27.6, 8.6, 6); dx = 40; }
  else { plotGnd(m, W, H, 18.5, 'asph'); const o = { x0: 4, x1: [0, 0, 36, 44, 44][lv], y0: 3, y1: 17, wh: [0, 0, 15, 17, 26][lv], wc: P.creme, bc: P.rot, dx: 14, sign: { t: lv === 2 ? 'FILM' : 'CINEMA', col: P.nGelb, a0: 5 }, tube: lv >= 3 ? P.nRot : null, gc: P.warm }; hall(m, o); dx = o.dx;
    m.box(o.dx - 6, 17, 9, o.dx + 6, 20.4, 10.4, mFlat(P.rot), mFlat(P.weiss)); bulbs(m, o.dx - 5.6, o.dx + 5.6, 20.5, 9.4, 8); for (const px of [o.dx - 5.6, o.dx + 5.6]) m.tube([px, 20, 0], [px, 20, 9], 0.3, q => { q.c = P.gold; q.sp = 0.6; });
    const np = lv >= 3 ? 4 : 2; for (let k = 0; k < np; k++) { const px = 22 + k * 5.2; if (px + 4 > o.x1 - 1) break; Q(m, 'y', 17.25, px, px + 4, 2.6, 8.6, (q, u, vv) => { q.bias = 0.25; const e = u < 0.5 || u > 3.5 || vv < 0.5 || vv > 5.5; q.c = e ? P.gold : [P.blau, P.rot, P.zGruen, P.flieder][(k + v) & 3]; if (!e) { q.e = E(q.c, 0.35); if (vv > 3.4 && Math.abs(u - 2) < 0.8) q.c = P.gelb; } }); }
    gnd(m, o.dx - 2, 20.4, o.dx + 2, H - 0.6, (q, u, vv) => { q.c = mulc(P.rot, 0.9 + (Math.floor(vv) % 2) * 0.1); }); car(m, 38, 23.6, P.blau, 'y'); if (lv >= 3) car(m, 31.6, 23.6, P.senf, 'y'); if (lv === 4) { for (const sx of [8, 40]) { m.cyl(sx, 8, 1.2, o.wh + 1.2, o.wh + 3, q => { q.c = P.blechD; }); m.tube([sx, 8, o.wh + 3], [sx + (sx < 24 ? -3 : 3), 8, o.wh + 13], 0.5, q => { q.c = P.weiss; q.e = E(P.kalt, 1.6); }); } } }
  if (lv > 1) frontFence(m, W, H, dx, 8, 'hecke'); m.door = [dx / 16, H / 16 + 0.2];
}; }
[70, 84, 88, 104].forEach((top, i) => def('cine' + (i + 1), 3, 2, top, cinePlot(i + 1)));
// ---------- Disco (2×2): Tanzschuppen → Disco → Diskothek → Tanzpalast ----------
function discoPlot(lv) { return (m, v) => {
  const W = 32, H = 32; plotGnd(m, W, H, 17, 'asph'); const o = { x0: lv === 1 ? 7 : 4, x1: lv === 1 ? 25 : 28, y0: 3, y1: 15.5, wh: [0, 11, 13, 15, 22][lv], wc: lin('#3a3050'), bc: P.flieder, dx: 22, gc: P.nPink, sign: lv >= 2 ? { t: 'DISCO', col: P.nCyan, a0: 5.4 } : null, tube: P.nPink }; hall(m, o);
  if (lv === 1) bitmap(m, 'y', 15.8, 9, 4, ['  ##', '  # ', '  # ', '### ', '### '], { '#': { c: P.nCyan, e: E(P.nCyan, 2) } }, 1, 0.4);
  for (let k = 0; k < (lv === 1 ? 2 : 3); k++) Q(m, 'y', 15.75, 6 + k * 5, 9 + k * 5, 3, 8, (q, u, vv) => { q.bias = 0.25; q.c = [P.nPink, P.nCyan, P.nGelb][k]; q.e = E(q.c, 0.5 + 0.5 * ((Math.floor(vv) + k) % 2)); if (u < 0.4 || u > 2.6) { q.c = P.anthr; q.e = null; } });
  if (lv >= 2) mirrorBall(m, 22, 9, o.wh + 5.4, 2.2); if (lv >= 3) { gnd(m, 20, 16, 24, H - 0.6, (q, u, vv) => { q.c = mulc(P.rot, 0.9 + (Math.floor(vv) % 2) * 0.1); }); for (const py of [19, 24, 29]) for (const px of [19.4, 24.6]) { m.tube([px, py, 0], [px, py, 3], 0.25, q => { q.c = P.gold; q.sp = 0.7; }); } for (const px of [19.4, 24.6]) m.tube([px, 19, 2.6], [px, 29, 2.6], 0.2, q => { q.c = P.rot; }); }
  if (lv === 4) { for (const sx of [7, 13]) m.tube([sx, 7, o.wh + 1.2], [sx - 2 + (sx > 10 ? 5 : 0), 7, o.wh + 12], 0.45, q => { q.c = P.weiss; q.e = E(sx > 10 ? P.nCyan : P.nPink, 1.8); }); bulbs(m, 5, 27, 15.9, o.wh - 4.6, 10); }
  m.light(10, 17, 6, 40, P.nCyan, 0.5, 'neon'); bin(m, 5, 19, P.anthr); frontFence(m, W, H, 22, 6, 'draht'); m.door = [22 / 16, H / 16 + 0.2];
}; }
[70, 84, 86, 96].forEach((top, i) => def('disco' + (i + 1), 2, 2, top, discoPlot(i + 1)));
// ---------- Bowling (3×2): Kegelbahn → Bowlingbahn → Bowling-Center → Bowling-Palast ----------
function bowlPlot(lv) { return (m, v) => {
  const W = 48, H = 32; plotGnd(m, W, H, 18.5, 'asph'); const pin = (x, y, z, s) => { m.cyl(x, y, 1.5 * s, z, z + 5 * s, (o, u, vv) => { o.c = vv > 0.7 && vv < 0.86 ? P.rot : P.weiss; o.sp = 0.5; }); m.ell(x, y, z + 6.6 * s, 1.1 * s, 1.1 * s, 1.7 * s, (o, t, p) => { o.c = P.weiss; o.sp = 0.5; }); };
  let dx = 12;
  if (lv === 1) { const x0 = 5, x1 = 31, y0 = 3, y1 = 15, wh = 10; m.wallX(x1, y0, y1, 0, wh, mVSiding(P.zGruen, 1121)); m.wallY(y1, x0, x1, 0, wh, mVSiding(P.zGruen, 1122)); m.roofX(x0, y0, x1, y1, wh, 5, 1.4, rTiles(TILES[1], 1123), mVSiding(P.zGruen, 1124)); door(m, 'y', y1, 10, 4, 8, { col: P.braunD, fr: P.creme }); for (const wx of [16, 22]) win(m, 'y', y1, wx, 4, 4, 4.4, { fr: P.creme, sh: P.braunD, lit: 0.8, box: 1 }); pin(27.6, 17.4, 0, 0.8); m.ell(25, 18.4, 1.2, 1.2, 1.2, 1.2, o => { o.c = P.schwarz; o.sp = 0.7; }); bench(m, 34, 12, 'x', P.zGruen); tree(m, 40, 8, 0.7, P.laub, P.laub2, P.laubH, 1125); m.light(12, 17, 7, 40, P.warm, 0.9, 'lamp'); }
  else { const o = { x0: 4, x1: lv >= 3 ? 44 : 38, y0: 3, y1: 17, wh: lv === 4 ? 17 : 12.5, wc: P.weiss, bc: P.blau, dx: 12, glass: [[18, lv >= 3 ? 42 : 36]], inner: [P.rot, P.gelb, P.blau, P.weiss], sign: { t: 'BOWL', col: P.nRot, a0: 5 }, tube: lv >= 3 ? P.nBlau : null }; hall(m, o); pin(30, 9, o.wh + 1.2, 1.5); if (lv === 4) pin(36, 9, o.wh + 1.2, 1.2); m.ell(24.4, 10, o.wh + 3.6, 2.6, 2.6, 2.6, (q, t, p) => { q.c = P.blau; q.sp = 0.8; q.sh = 60; if (p < 0.9 && p > 0.3 && Math.abs(t - 1.2) < 0.9 && (Math.floor(t * 5) % 2)) q.c = P.schwarz; }); car(m, 32, 23.6, P.rot, 'y'); if (lv >= 3) car(m, 38.4, 23.6, P.mint, 'y'); lampGlobe(m, 44.6, 29, 9, P.warm); m.light(44.6, 29, 9, 50, P.warm, 0.9, 'lamp'); }
  path(m, dx, 17.6, H - 0.4, 3.6); frontFence(m, W, H, dx, 6, 'hecke'); m.door = [dx / 16, H / 16 + 0.2];
}; }
[70, 84, 84, 92].forEach((top, i) => def('bowl' + (i + 1), 3, 2, top, bowlPlot(i + 1)));
// ---------- Rollschuhbahn (3×2): Rollschuhplatz → Rollschuhbahn → Rollschuhhalle → Roller-Disco ----------
function rinkPlot(lv) { return (m, v) => {
  const W = 48, H = 32; let dx = 8;
  if (lv <= 2) { const cx = 28, cy = 15, rx = 15, ry = 10; gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { const d = Math.hypot((X - cx) / rx, (Y - cy) / ry); if (d < 1) { o.c = mulc(lin('#c9d6e0'), 0.95 + hash(Math.floor(X), Math.floor(Y), 1131) * 0.08); o.sp = 0.5; o.sh = 40; if (Math.abs(d - 0.55) < 0.03) o.c = P.koralle; } else if (d < 1.12) o.c = P.koralle; else LAWN(o, u, vv, X, Y); }); hedge(m, 0.4, 0.4, W - 0.4, 1.6, 2.6, 1132);
    const pts = []; for (let a = 0; a <= 28; a++) { if (a > 9 && a < 13) continue; pts.push([cx + Math.cos(a / 28 * 6.283) * (rx + 1), cy + Math.sin(a / 28 * 6.283) * (ry + 1)]); } for (let i = 0; i < pts.length - 1; i++) if (Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) < 6) fence(m, [pts[i], pts[i + 1]], 2.4, P.weiss, 1);
    m.box(3, 5, 0, 11, 12, 8, mVSiding(P.tuerkis, 1133), mFlat(P.blechD)); Q(m, 'y', 12.2, 4.4, 9.6, 3, 6, o => { o.bias = 0.25; o.c = P.glas; o.e = E(P.warm, 0.9); }); awning(m, 'y', 12, 3.4, 10.6, 7.6, 2, 0.8, P.koralle, P.weiss, 1.5); for (let k = 0; k < 3; k++) { m.box(4.4 + k * 1.8, 12.6, 2.4, 5.6 + k * 1.8, 13.4, 3.4, o => { o.c = [P.rot, P.weiss, P.blau][k]; }); }
    for (const [lx, ly] of [[14, 4], [44, 26]]) { m.tube([lx, ly, 0], [lx, ly, 14], 0.35, o => { o.c = P.blechD; }); m.box(lx - 1.2, ly - 0.6, 14, lx + 1.2, ly + 0.6, 15.2, o => { o.c = P.weiss; o.e = E(P.warm, 2); }); m.light(lx, ly, 13, 70, P.warm, 1, 'lamp'); }
    bench(m, 4, 22, 'x', P.koralle); if (lv === 2) { bulbs(m, 14, 44, 4, 12.6, 12); m.box(38, 3, 0, 45, 8, 7, mVSiding(P.koralle, 1134), mFlat(P.blechD)); bitmap(m, 'y', 8.2, 39.4, 2.4, ['  ##', '  # ', '### ', '### '], { '#': { c: P.nPink, e: E(P.nPink, 2) } }, 1, 0.4); bench(m, 4, 26, 'x', P.tuerkis); } }
  else { plotGnd(m, W, H, 18.5); const o = { x0: 4, x1: 44, y0: 3, y1: 17, wh: lv === 4 ? 18 : 14, wc: P.mint, bc: P.koralle, dx: 8, glass: [[13, 42]], inner: [lin('#c9d6e0'), P.koralle, P.weiss], gc: lv === 4 ? P.nPink : P.warm, sign: { t: 'ROLLER', col: P.nPink, a0: 14 }, tube: lv === 4 ? P.nCyan : null }; hall(m, o); m.box(34, 5, o.wh + 1.2, 42, 9, o.wh + 3, (q, u, vv) => { q.c = P.weiss; }, q => { q.c = P.koralle; }); for (const wx2 of [35.4, 40.6]) wheel(m, 'y', wx2, 9.2, o.wh + 1.6, 1.3, 0.6, P.gelb); m.box(40, 5, o.wh + 3, 42, 9, o.wh + 6, q => { q.c = P.weiss; }, q => { q.c = P.koralle; });
    if (lv === 4) { mirrorBall(m, 24, 9, o.wh + 6, 2.4); bulbs(m, 5, 43, 17.4, o.wh - 4.4, 14); } bench(m, 30, 22, 'x', P.koralle); bench(m, 38, 22, 'x', P.tuerkis); }
  path(m, dx, lv <= 2 ? 13 : 17.6, H - 0.4, 3.4); frontFence(m, W, H, dx, 6, 'latte', P.weiss); m.door = [dx / 16, H / 16 + 0.2];
}; }
[60, 60, 84, 96].forEach((top, i) => def('rink' + (i + 1), 3, 2, top, rinkPlot(i + 1)));
// ---------- Spielhalle und Videothek: Stufe 1 = bisheriges Gebäude, danach Hallen mit Neon ----------
def('arc1', 2, 2, 100, (m, v) => FN.arcade(m, v)); def('vid1', 2, 2, 100, (m, v) => FN.video(m, v));
function arcPlot(lv) { return (m, v) => { const W = 32, H = 32; plotGnd(m, W, H, 17, 'asph'); const o = { x0: 4, x1: 28, y0: 3, y1: 15.5, wh: [0, 0, 13, 15, 22][lv], wc: lin('#2c3350'), bc: P.tuerkis, dx: 22, gc: P.nLila, glass: [[6, 18]], inner: [P.nPink, P.nCyan, P.nGelb, P.nGruen], sign: { t: 'ARCADE', col: P.nGelb, a0: 3.4 }, tube: lv >= 3 ? P.nCyan : null }; hall(m, o);
  m.tube([8, 8, o.wh + 1.2], [9.4, 8, o.wh + 8.6], 0.5, q => { q.c = P.anthr; }); m.ell(9.6, 8, o.wh + 9.6, 1.6, 1.6, 1.6, q => { q.c = P.rot; q.sp = 0.6; q.e = E(P.nRot, 0.6); }); m.box(5.6, 6, o.wh + 1.2, 11, 10, o.wh + 2.2, mFlat(P.anthr), mFlat(P.blechD));
  if (lv >= 3) { for (const bx of [5, 8.6]) { m.tube([bx, 19, 0.2], [bx + 2, 19, 0.2], 0.2, q => { q.c = P.schwarz; }); m.tube([bx, 19, 0.2], [bx, 19, 2.4], 0.2, q => { q.c = P.schwarz; }); m.tube([bx, 19, 2], [bx + 2, 19, 2], 0.16, q => { q.c = bx < 7 ? P.rot : P.gelb; }); } } if (lv === 4) bulbs(m, 5, 27, 15.9, o.wh - 4.6, 10);
  bin(m, 28.6, 19, P.orange); frontFence(m, W, H, 22, 6, 'draht'); m.door = [22 / 16, H / 16 + 0.2]; }; }
function vidPlot(lv) { return (m, v) => { const W = 32, H = 32; plotGnd(m, W, H, 17); const o = { x0: 4, x1: 28, y0: 3, y1: 15.5, wh: [0, 0, 12, 14, 21][lv], wc: P.weiss, bc: P.blau, dx: 22, gc: P.kalt, glass: [[6, 18]], inner: [P.rot, P.gelb, P.blau, P.zGruen, P.flieder], sign: { t: 'VIDEO', col: P.nBlau, a0: 5.4 }, tube: lv >= 3 ? P.nGelb : null }; hall(m, o);
  if (lv >= 3) { m.box(18, 6, o.wh + 1.2, 27, 7.6, o.wh + 6.4, (q, u, vv) => { q.c = P.schwarz; if (vv > 1.6 && vv < 3.8 && (Math.hypot(u - 2.6, vv - 2.7) < 1.1 || Math.hypot(u - 6.4, vv - 2.7) < 1.1)) q.c = P.weiss; if (vv > 4.2 && vv < 4.8 && u > 1 && u < 8) q.c = P.gelb; }, q => { q.c = P.anthr; }); } if (lv === 4) bulbs(m, 5, 27, 15.9, o.wh - 4.6, 10);
  m.box(3, 18.4, 0, 6.4, 19.2, 5, q => { q.c = P.blau; }, q => { q.c = P.weiss; }); bitmap(m, 'y', 19.3, 3.4, 1.4, ['###', '#Y#', '###', '#R#', '###'], { '#': P.weiss, Y: P.gelb, R: P.rot }, 0.8, 0.3); frontFence(m, W, H, 22, 6, 'latte', P.blau); m.door = [22 / 16, H / 16 + 0.2]; }; }
[84, 86, 96].forEach((top, i) => { def('arc' + (i + 2), 2, 2, top, arcPlot(i + 2)); def('vid' + (i + 2), 2, 2, top, vidPlot(i + 2)); });
// ====================== Paket D: Bau-Kette (Sägewerk-Stufen, Schreinerei, Möbelhaus, Steinbruch/Ziegelei, Baufirma) und Autos (Händler, Werkstatt, Taxi, Pkw) ======================
const CARC = () => [P.rot, P.blau, P.senf, P.mint, P.weiss, P.anthr, P.zGruen, P.flieder];
// Pkw der Bewohner: v Bit 0 = fährt entlang Y, Bits 1–3 Farbe, Bits 4–5 Klasse (0 günstig, 1 Mittelklasse, 2 teuer), Bit 6 = Taxi
def('pkw', 1, 1, 40, (m, v) => { const ax = v & 1 ? 'y' : 'x', k = (v >> 4) & 3, taxi = (v >> 6) & 1, col = taxi ? P.gelb : mulc(CARC()[(v >> 1) & 7], k === 0 ? 0.8 : 1), x = ax === 'y' ? 6.3 : 4.5, y = ax === 'y' ? 4.5 : 6.3; car(m, x, y, col, ax);
  if (k === 2) { if (ax === 'y') { m.box(x, y - 1.4, 1, x + 3.4, y, 2.6, o => { o.c = col; o.sp = 0.6; }); m.box(x - 0.1, y + 0.4, 2.4, x + 3.5, y + 6.6, 2.7, o => { o.c = P.chrom; o.sp = 0.8; }); } else { m.box(x - 1.4, y, 1, x, y + 3.4, 2.6, o => { o.c = col; o.sp = 0.6; }); m.box(x + 0.4, y - 0.1, 2.4, x + 6.6, y + 3.5, 2.7, o => { o.c = P.chrom; o.sp = 0.8; }); } }
  if (k === 0) m.box(x + 0.6, y + 0.6, 2.8, x + 1.4, y + 1.4, 2.9, o => { o.c = P.rost; });
  if (taxi) m.box(x + (ax === 'y' ? 1.1 : 3), y + (ax === 'y' ? 3 : 1.1), 4.4, x + (ax === 'y' ? 2.3 : 4.2), y + (ax === 'y' ? 4.2 : 2.3), 5.2, o => { o.c = P.weiss; o.e = E(P.nGelb, 1.6); });
  ax === 'y' ? m.light(8, 13.5, 2, 20, P.warm, 0.4, 'lamp') : m.light(13.5, 8, 2, 20, P.warm, 0.4, 'lamp'); });
function planksPile(m, x, y, n) { for (let k = 0; k < n; k++) m.box(x, y, k * 0.9, x + 6, y + 2.6, k * 0.9 + 0.8, (o, u, vv) => { o.c = mulc(C.straw, 0.85 + (k % 2) * 0.15); }, (o, u, vv) => { o.c = mulc(C.straw, (Math.floor(vv / 0.9) % 2) ? 0.9 : 1.05); }); }
function tyres(m, x, y, n) { for (let k = 0; k < n; k++) m.cyl(x, y, 1.3, k * 0.9, k * 0.9 + 0.8, o => { o.c = lin('#22242a'); }, (o, X, Y) => { o.c = Math.hypot(X, Y) < 0.6 ? P.anthr : lin('#2c2e34'); }); }
function shed(m, x0, y0, x1, y1, wh, col, s, dxr) { m.wallX(x1, y0, y1, 0, wh, mVSiding(col, s)); m.wallY(y1, x0, x1, 0, wh, mVSiding(col, s + 1)); m.roofX(x0, y0, x1, y1, wh, 5, 1.4, rTiles(TILES[1], s + 2), mVSiding(col, s + 3)); door(m, 'y', y1, x0 + (x1 - x0) * dxr - 2.4, 4.8, 7.4, { col: P.braunD, fr: P.creme, dbl: 1, step: 0 }); m.light(x0 + (x1 - x0) * dxr, y1 + 3, 7, 40, P.warm, 0.9, 'lamp'); return x0 + (x1 - x0) * dxr; }
// Sägewerk Stufe 2–4: das bisherige Werk bekommt Bretterlager, Späne-Silo und Schornstein
[2, 3, 4].forEach(lv => def('saw' + lv, 3, 2, 120, (m, v) => { const d = sub(m, 'sawmill', v, 0, 0); planksPile(m, 2, 27.6, 3); planksPile(m, 9.4, 28, 2); if (lv >= 3) { silo(m, 43.6, 5, 2.4, 16, P.blech); planksPile(m, 38, 27.4, 4); } if (lv === 4) { chimney80(m, 38.4, 9.4, 41.4, 12.4, 0, 30); lampGlobe(m, 46, 29, 9, P.warm); m.light(46, 29, 9, 50, P.warm, 0.9, 'lamp'); } m.door = d ? [d[0] / 16, d[1] / 16] : null; }));
def('saw1', 3, 2, 110, (m, v) => FN.sawmill(m, v));
// Schreinerei (2×2): Werkstatt → Schreinerei → Tischlerei → Möbelwerkstatt
function joinPlot(lv) { return (m, v) => { const W = 32, H = 32; plotGnd(m, W, H, 17); let dx = 22;
  if (lv === 1) dx = shed(m, 6, 4, 26, 15, 10, P.senfD, 1141, 0.7); else { const o = { x0: 3, x1: 29.5, y0: 3, y1: 15.5, wh: [0, 0, 12, 18, 24][lv], wc: P.creme, bc: P.braun, dx: 22, glass: [[6, 18]], inner: [P.holzH, P.braun, P.senf], sign: { t: 'WOOD', col: P.nGelb, a0: 5 } }; hall(m, o); chimney80(m, 6, 5, 8.6, 7.6, o.wh, o.wh + 8); }
  planksPile(m, 3, 19, lv + 1); bench(m, 4, 25.4, 'x', P.holzH); m.box(12.6, 19.4, 0, 16.6, 22, 2.6, o => { o.c = P.holzH; }, o => { o.c = C.straw; }); if (lv >= 3) { m.box(25, 20, 0, 28.6, 23, 4.4, o => { o.c = P.braun; }, o => { o.c = P.holzH; }); m.box(25, 20, 4.4, 25.8, 23, 8.4, o => { o.c = P.braun; }); }
  path(m, dx, 16.4, H - 0.4, 3.6); frontFence(m, W, H, dx, 6, 'latte', P.braun); m.door = [dx / 16, H / 16 + 0.2]; }; }
[70, 84, 92, 100].forEach((top, i) => def('join' + (i + 1), 2, 2, top, joinPlot(i + 1)));
// Möbelhaus (3×2)
function furnPlot(lv) { return (m, v) => { const W = 48, H = 32; plotGnd(m, W, H, 18.5, 'asph'); const o = { x0: 4, x1: [0, 30, 38, 44, 44][lv], y0: 3, y1: 17, wh: [0, 12, 13, 15, 24][lv], wc: P.weiss, bc: P.senf, dx: 10, glass: [[15, [0, 28, 36, 42, 42][lv]]], inner: [P.rot, P.tuerkis, P.braun, P.senf, P.rosa], sign: { t: 'HOME', col: P.nGelb, a0: 5 }, tube: lv >= 3 ? P.nGelb : null }; hall(m, o);
  const sofa = (x, y, c) => { m.box(x, y, 0, x + 5, y + 2.4, 1.8, q => { q.c = c; }); m.box(x, y, 1.8, x + 5, y + 0.8, 3.6, q => { q.c = mulc(c, 0.85); }); }; sofa(16, 20.4, P.rot); if (lv >= 2) sofa(23, 20.8, P.tuerkis); if (lv >= 3) { m.box(31, 20.4, 0, 34, 23, 3.4, q => { q.c = P.braun; }, q => { q.c = P.holzH; }); m.tube([36, 21.6, 0], [36, 21.6, 6], 0.25, q => { q.c = P.gold; }); m.cone(36, 21.6, 1.8, 0.8, 6, 2, q => { q.c = P.creme; q.e = E(P.warm, 1); }); }
  car(m, 38, 24.2, P.blau, 'y'); path(m, 10, 17.6, H - 0.4, 3.6); frontFence(m, W, H, 10, 6, 'hecke'); m.door = [10 / 16, H / 16 + 0.2]; }; }
[84, 84, 86, 100].forEach((top, i) => def('furn' + (i + 1), 3, 2, top, furnPlot(i + 1)));
// Steinbruch → Ziegelei → Ziegelwerk → Baustoffwerk (3×2)
function quarryPlot(lv) { return (m, v) => { const W = 48, H = 32; gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, GRAVEL); fence(m, [[0.9, H - 0.9], [0.9, 0.9], [W - 0.9, 0.9]], 3.4, P.braun, 2);
  for (const [x, y, w, d, h] of [[3, 3, 14, 9, 13], [8, 6, 12, 8, 8], [17, 3, 9, 6, 17], [3, 12, 7, 5, 5]]) m.box(x, y, 0, x + w, y + d, h, (o, u, vv, X, Y, Z) => stoneBlocks(o, u, vv, X, Y, Z, 1151 + x, 4, 3, P.stein, P.steinD), (o, u, vv, X, Y) => { o.c = mulc(P.stein, 0.85 + hash(Math.floor(X), Math.floor(Y), 1152) * 0.25); });
  for (let k = 0; k < 3; k++) m.ell(22 + k * 2.6, 14 + (k % 2) * 1.6, 1.2, 1.6, 1.3, 1.2, o => { o.c = mulc(P.steinD, 0.9 + k * 0.08); }); m.tube([6, 17, 0], [9, 19, 6], 0.25, o => { o.c = P.holzH; }); m.box(8.4, 18.4, 5.6, 10, 19.6, 6.6, o => { o.c = P.blechD; });
  let dx = 34; if (lv >= 2) { m.cyl(36, 9, 5.4, 0, 9, (o, u, vv) => mKlinker(P.klinker, P.klinker2, 1153)(o, u * 4, vv * 9), null); m.cone(36, 9, 5.4, 1.6, 9, 4, (o, t, k) => mKlinker(P.klinker, P.klinker2, 1154)(o, t * 5, k * 6)); chimney80(m, 34.6, 7.6, 37.4, 10.4, 12, lv === 4 ? 30 : 22); Q(m, 'y', 14.5, 34.4, 37.6, 0, 4, (o, u, vv) => { o.bias = 0.3; o.c = P.anthr; if (Math.hypot(u - 1.6, vv) < 1.6) { o.c = P.orange; o.e = E(P.orange, 2); } }); m.light(36, 16, 3, 30, P.orange, 0.8, 'lamp'); for (let k = 0; k < lv; k++) pallet(m, 26 + (k % 2) * 4, 20 + Math.floor(k / 2) * 3.4, P.klinker); }
  if (lv >= 3) { const o = { x0: 28, x1: 45, y0: 17.5, y1: 25, wh: lv === 4 ? 12 : 10, wc: P.beton, bc: P.klinker, dx: 40, sign: lv === 4 ? { t: 'BRICK', col: P.nRot, sc: 1, a0: 27 }   /* SCHILD: 1:1 statt 0,75 – in der normalen Ansicht sonst unlesbar */  : null }; hall(m, o); dx = 40; } else m.box(40, 20, 0, 46, 25, 7, mVSiding(P.scheune, 1155), mFlat(P.blechD));
  m.box(12, 23, 1, 19, 26.4, 3, o => { o.c = P.blechD; }, o => { o.c = P.steinD; }); wheel(m, 'y', 13.6, 26.4, 1.2, 1.2, 0.6, P.rost); wheel(m, 'y', 17.4, 26.4, 1.2, 1.2, 0.6, P.rost);
  frontFence(m, W, H, dx, 8, 'draht'); m.door = [dx / 16, H / 16 + 0.2]; }; }
[70, 84, 84, 92].forEach((top, i) => def('quarry' + (i + 1), 3, 2, top, quarryPlot(i + 1)));
// Baufirma (3×2): Bauhof → Baufirma → Bauunternehmen → Bau-Konzern
function buildPlot(lv) { return (m, v) => { const W = 48, H = 32; gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { if (Y > 18) GRAVEL(o, u, vv, X, Y); else ASPH(o, u, vv, X, Y); }); fence(m, [[0.9, H - 0.9], [0.9, 0.9], [W - 0.9, 0.9]], 3.4, P.orange, 2); let dx = 10;
  if (lv === 1) dx = shed(m, 4, 4, 24, 15, 10, P.orange, 1161, 0.3); else { const o = { x0: 4, x1: 36, y0: 3, y1: 16, wh: [0, 0, 12, 21, 30][lv], wc: P.beton, bc: P.orange, dx: 10, glass: [[15, 34]], sign: { t: 'BUILD', col: P.nGelb, a0: 5 } }; hall(m, o); }
  pallet(m, 38, 3, P.klinker); pallet(m, 42, 3.4, P.klinker); pallet(m, 40, 6.6, P.creme); planksPile(m, 38, 15, 3); m.ell(22, 24, 3.2, 2.4, 2.4, 2.6, (o, t, p) => { o.c = Math.floor(t * 3) % 2 ? P.orange : P.weiss; o.sp = 0.3; }); m.box(20.4, 22.6, 0, 23.6, 25.4, 1.2, o => { o.c = P.blechD; });
  for (const sx of [28, 31, 34]) { m.tube([sx, 20, 0], [sx, 20, 8], 0.2, o => { o.c = P.blech; }); } m.tube([28, 20, 4], [34, 20, 4], 0.2, o => { o.c = P.blech; }); m.tube([28, 20, 8], [34, 20, 8], 0.2, o => { o.c = P.blech; }); m.box(28, 19.4, 4, 34, 20.6, 4.4, o => { o.c = P.holzH; });
  if (lv >= 3) { const cx = 42, cy = 12, ch = lv === 4 ? 40 : 30; for (const [ox, oy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) m.tube([cx + ox, cy + oy, 0], [cx + ox, cy + oy, ch], 0.22, o => { o.c = P.gelb; o.sp = 0.4; }); for (let z = 3; z < ch; z += 3) m.tube([cx - 1, cy + 1, z], [cx + 1, cy + 1, z + 3], 0.16, o => { o.c = P.gelb; }); m.tube([cx + 4, cy, ch], [cx - 22, cy, ch], 0.4, o => { o.c = P.gelb; o.sp = 0.4; }); m.box(cx + 1.4, cy - 1.2, ch - 2.4, cx + 4.4, cy + 1.2, ch - 0.4, o => { o.c = P.betonD; }); m.tube([cx - 14, cy, ch], [cx - 14, cy, ch - 9], 0.12, o => { o.c = P.anthr; }); m.box(cx - 15, cy - 1, ch - 11, cx - 13, cy + 1, ch - 9, o => { o.c = P.klinker; }); m.ell(cx, cy, ch + 0.8, 0.7, 0.7, 0.7, o => { o.c = P.rot; o.e = E(P.nRot, 2.4); }); }
  car(m, 40, 23.6, P.orange, 'y'); m.box(40, 25.6, 2.6, 43.4, 30.4, 3.2, o => { o.c = P.blechD; }); path(m, dx, 16.6, H - 0.4, 3.6, GRAVEL); frontFence(m, W, H, dx, 8, 'draht'); m.door = [dx / 16, H / 16 + 0.2]; }; }
[70, 84, 100, 116].forEach((top, i) => def('build' + (i + 1), 3, 2, top, buildPlot(i + 1)));
// Autohändler (3×2): Gebrauchtwagenplatz → Autohaus → großes Autohaus → Luxus-Autohaus
function dealerPlot(lv) { return (m, v) => { const W = 48, H = 32, cc = CARC(); gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { ASPH(o, u, vv, X, Y); if (Y > 20 && Y < 29 && X > 15 && Math.abs((X % 6.2) - 3) < 0.3) o.c = P.weiss; }); hedge(m, 0.4, 0.4, W - 0.4, 1.6, 2.6, 1171); let dx = 8;
  const tag = (x, y, c) => { if (WART.PARK) return; /* 74-MASS: die Preis-Schildchen standen vor den jetzt größeren Autos */ m.tube([x, y, 0], [x, y, 4.6], 0.16, o => { o.c = P.weiss; }); m.box(x - 0.9, y - 0.2, 4.6, x + 0.9, y + 0.2, 6, o => { o.c = c; o.e = E(c, 0.4); }); };
  if (lv === 1) { m.box(3, 5, 0, 12, 12, 8, mVSiding(P.weiss, 1172), mFlat(P.rot)); Q(m, 'y', 12.2, 4.4, 10.6, 3, 6, o => { o.bias = 0.25; o.c = P.glas; o.e = E(P.warm, 0.9); }); awning(m, 'y', 12, 3.4, 11.6, 7.6, 2, 0.8, P.rot, P.weiss, 1.5); for (const px of [14, 46]) m.tube([px, 4, 0], [px, 4, 12], 0.3, o => { o.c = P.weiss; }); bulbs(m, 14, 46, 4, 11.6, 12); for (const px of [14, 46]) m.tube([px, 17, 0], [px, 17, 12], 0.3, o => { o.c = P.weiss; }); bulbs(m, 14, 46, 17, 11.6, 12); for (let k = 0; k < 4; k++) { car(m, 17 + k * 7, 7, mulc(cc[(k + v) & 7], 0.8), 'y'); tag(20.4 + k * 7, 15, P.gelb); } m.light(30, 12, 10, 70, P.warm, 0.9, 'lamp'); }
  else { const o = { x0: 4, x1: [0, 0, 34, 42, 44][lv], y0: 3, y1: 16, wh: [0, 0, 12, 13, 23][lv], wc: P.weiss, bc: lv === 4 ? P.anthr : P.rot, dx: 8, gc: P.kalt, glass: [[13, [0, 0, 32, 40, 42][lv]]], inner: cc, sign: { t: 'CARS', col: lv === 4 ? P.nCyan : P.nRot, a0: 5 }, tube: lv >= 3 ? (lv === 4 ? P.nCyan : P.nRot) : null }; hall(m, o);
    if (lv === 4) { antenna(m, 36, 8, o.wh + 1.2, 9); } }
  const n = [3, 3, 4, 5][lv - 1]; for (let k = 0; k < n; k++) { car(m, 16.6 + k * 6.2, 21.4, mulc(cc[(k * 3 + v + lv) & 7], lv === 1 ? 0.8 : 1), 'y'); if (lv > 1) tag(20 + k * 6.2, 29.6, lv === 4 ? P.nCyan : P.gelb); }
  lampGlobe(m, 4, 28, 10, P.warm); m.light(4, 28, 10, 56, P.warm, 1, 'lamp'); m.door = [dx / 16, H / 16 + 0.2]; }; }
[70, 84, 84, 100].forEach((top, i) => def('dealer' + (i + 1), 3, 2, top, dealerPlot(i + 1)));
// Autowerkstatt (2×2) und Taxi-Firma (2×2)
function garagePlot(lv) { return (m, v) => { const W = 32, H = 32; plotGnd(m, W, H, 16.6, 'asph'); const o = { x0: lv === 1 ? 6 : 4, x1: lv === 1 ? 26 : 28, y0: 3, y1: 15.5, wh: [0, 11, 12, 18, 24][lv], wc: P.blech, bc: P.blau, dx: lv === 1 ? 9.4 : 7.4, sign: lv >= 2 ? { t: 'FIX', col: P.nCyan, a0: 5 } : null }; hall(m, o);
  for (let g = 0; g < (lv >= 3 ? 2 : 1); g++) { const gx = 12.4 + g * 7.8; if (gx + 7 > o.x1 - 0.4) break; Q(m, 'y', 15.75, gx, gx + 7, 0, 8, (q, u, vv) => { q.bias = 0.25; const e = u < 0.5 || u > 6.5 || vv > 7.5; q.c = e ? P.betonD : lin('#30343c'); if (!e && vv > 1 && vv < 3.6 && u > 1.4 && u < 5.6) { q.c = [P.rot, P.senf][g]; q.e = E(P.warm, 0.3); } if (!e && vv > 5) q.e = E(P.warm, 0.5); }); }
  tyres(m, 28.6, 19, 2 + lv); tyres(m, 26, 19.6, lv); m.cyl(4, 19, 1, 0, 2.8, q => { q.c = P.blau; q.sp = 0.4; }, q => { q.c = P.blechD; }); if (lv >= 2) car(m, lv >= 3 ? 15.4 : 18, 22, P.senf, 'y'); if (lv >= 3) { car(m, 21, 22.4, P.rot, 'y'); m.box(8, 20, 0, 11, 24, 3.2, q => { q.c = P.rot; q.sp = 0.4; }, q => { q.c = P.blech; q.sp = 0.5; }); } if (lv === 4) { m.box(20, 5, o.wh + 1.2, 26, 9, o.wh + 2, q => { q.c = P.blechD; }); m.tube([23, 7, o.wh + 2], [23, 7, o.wh + 6], 0.3, q => { q.c = P.chrom; }); m.ell(23, 7, o.wh + 7, 2.2, 0.6, 2.2, (q, t, p) => { q.c = lin('#22242a'); }); }
  frontFence(m, W, H, 16, 22, 'draht'); m.door = [o.dx / 16, H / 16 + 0.2]; }; }
[70, 84, 92, 100].forEach((top, i) => def('garage' + (i + 1), 2, 2, top, garagePlot(i + 1)));
function taxiPlot(lv) { return (m, v) => { const W = 32, H = 32; plotGnd(m, W, H, 16.6, 'asph'); const o = { x0: lv === 1 ? 8 : 4, x1: lv === 1 ? 24 : 28, y0: 3, y1: 15.5, wh: [0, 10, 12, 14, 21][lv], wc: P.gelb, bc: P.anthr, dx: lv === 1 ? 12 : 8, glass: lv >= 2 ? [[13, 26]] : null, sign: { t: 'TAXI', col: P.nGelb, a0: lv === 1 ? 7.4 : 5 }, tube: lv >= 3 ? P.nGelb : null }; hall(m, o);
  Q(m, 'y', 15.75, o.x0, o.x1, 2.2, 3.4, (q, u) => { q.bias = 0.2; q.c = Math.floor(u / 1.2) % 2 ? P.anthr : P.gelb; }); const n = [1, 2, 2, 3][lv - 1]; for (let k = 0; k < n; k++) { const px = 22 - k * 6.4, py = 20.4; car(m, px, py, P.gelb, 'y', { taxi: 1 }); m.box(px + 1.1, py + 3, 4.4, px + 2.3, py + 4.2, 5.2, q => { q.c = P.weiss; q.e = E(P.nGelb, 1.6); }); }
  m.tube([29, 28.6, 0], [29, 28.6, 9], 0.3, q => { q.c = P.anthr; }); m.box(27.4, 28.4, 7, 30.6, 28.8, 9, q => { q.c = P.gelb; q.e = E(P.nGelb, 0.6); }); if (lv >= 3) antenna(m, 24, 6, o.wh + 1.2, 10);
  frontFence(m, W, H, 16, 22, 'draht'); m.door = [o.dx / 16, H / 16 + 0.2]; }; }
[70, 84, 86, 96].forEach((top, i) => def('taxi' + (i + 1), 2, 2, top, taxiPlot(i + 1)));
// Breitere Schrift 4×5 für Schilder mit Platz: B mit zwei Bäuchen, R, K, E klar verschieden
const FONT4 = { B: ['####', '#  #', '### ', '#  #', '####'], A: [' ## ', '#  #', '####', '#  #', '#  #'], K: ['# ##', '### ', '##  ', '### ', '# ##'], E: ['####', '#   ', '### ', '#   ', '####'], R: ['### ', '#  #', '### ', '# # ', '#  #'], Y: ['#  #', '#  #', ' ## ', ' #  ', ' #  '], ' ': ['    ', '    ', '    ', '    ', '    '] };
const F4 = t => { const r = ['', '', '', '', '']; for (const ch of t) { const g = FONT4[ch] || FONT4[' ']; for (let i = 0; i < 5; i++) r[i] += g[i] + ' '; } return hdTag(r, t, 0, FONT4); };
// Schrift pixelgenau auf eine nach vorne zeigende Tafel: genau ein Punkt je Bildpunkt (kein Ausfransen, in allen Drehungen lesbar)
function pixText(m, y, a0, z0, rows, col, glow) { if (m.K > 1) return pixTextHD(m, y, a0, z0, rows, col, glow); const H = rows.length, yr = y; a0 = Math.round(a0); y = Math.ceil(y - 1e-6); z0 = Math.round(z0); const gm = gMid(rows);   // POLISH: jeder Buchstabe aufrecht (Treppe je Buchstabe statt je Spalte – sonst las sich O wie D)
  if (m.rec) schildMerk(m, 'y', yr, a0, rows[0].length, z0, H);   // SCHILD
  if (!m.rec && (m.rot === 1 || m.rot === 2)) { const Wd = rows[0].length, hi = schildHinten(m, 'y', yr, a0, Wd, z0, H), ok = hi && !hi.alt, yb = ok ? hi.p : Math.floor(yr + 1e-6) - 1, zb = ok ? Math.round(hi.z) : z0, bi = ok && schildBrett(m, 'y', hi, col, SCHILD_BG) ? 3.2 : 1.7;   /* SCHILD: Rückseite an Tafel-Rückseite / Rückwand / hinter dem Verdecker; je Buchstabe aufrecht (Vorzeichen war vertauscht → Schrift lag schief) */
    for (let r = 0; r < H; r++) for (let c = 0; c < Wd; c++) { if (rows[H - 1 - r][Wd - 1 - c] !== '#') continue; const X = a0 + c, o = m.reset(), fr = (X - a0 - (Wd - 1 - gm[Wd - 1 - c])) / 2; o.c = col; if (glow) o.e = E(col, glow); o.bias = bi; o.sp = 0.1; o.txt = 1; m.put(X, yb, zb + r + (m.rot === 1 ? fr : -fr), 0, -1, 0); } }
  for (let r = 0; r < H; r++) for (let c = 0; c < rows[r].length; c++) { if (rows[H - 1 - r][c] !== '#') continue; const X = a0 + c, o = m.reset(); o.c = col; if (glow) o.e = E(col, glow); o.bias = 1.7; o.sp = 0.1; o.txt = 1; m.put(X, y, z0 + r + (m.rot === 3 ? gm[c] - c : c - gm[c]) / 2, 0, 1, 0); } }   // SCHILD: Drehung 3 – Wand läuft am Bildschirm aufwärts, Treppe je Buchstabe andersherum
function gMid(rows) { if (rows._gm) return rows._gm; const Wd = Math.max(...rows.map(r => r.length)), on = c => rows.some(r => r[c] === '#'), gm = new Array(Wd).fill(0); let c = 0; while (c < Wd) { if (!on(c)) { gm[c] = c; c++; continue; } let e = c; while (e + 1 < Wd && on(e + 1)) e++; for (let k = c; k <= e; k++) gm[k] = (c + e) / 2; c = e + 1; } rows._gm = gm; return gm; }   // POLISH: Mitte des Buchstabens je Spalte
// ---------- Bank „Fogwick Savings“ (Grundstück 2×2): kleine Sparkasse → Bankfiliale → Bankhaus → großes Bankhaus mit Uhr ----------
function savingsPlot(lv) { return (m, v) => {
  const W = 32, H = 32, SG = lin('#1f4a3a'), ST = lin('#d8c9a2'), ST2 = lin('#c2b08a'), F = [1, 1, 2, 3][lv - 1], fh = 9.6;
  const x0 = lv === 1 ? 7 : 3, x1 = lv === 1 ? 25 : 30, y0 = 3.4, y1 = lv === 1 ? 15 : 16.5, wh = lv === 1 ? 12.5 : lv === 2 ? 14.5 : F * fh + 5, dx = 16, pd = lv === 1 ? 2.6 : 3.6, L = x1 - x0;
  gnd(m, 0.6, 0.6, W - 0.6, H - 0.6, (o, u, vv, X, Y) => { if (Y > y1 + 0.5 && Y < 27.5) PAVE(o, u, vv, X, Y); else LAWN(o, u, vv, X, Y); }); backHedge(m, W, H, 1300 + lv, 3);
  // Mauern: Sandsteinquader, Sockel dunkel, helles Gesims je Stockwerk, Eckquader
  const quad = (o, u, Z, sd) => { const r = Math.floor(Z / 2.4), b = Math.floor((u + (r % 2) * 2.2) / 4.4); o.c = mulc(mixc(ST, ST2, hash(b, r, sd) * 0.5), (Z % 2.4) < 0.5 ? 0.86 : ((u + (r % 2) * 2.2) % 4.4) < 0.5 ? 0.9 : 1); o.sp = 0.05; };
  const wall = Lw => (o, u, vv, X, Y, Z) => { quad(o, u, Z, 1301); if (Z < 2.2) o.c = mulc(P.steinD, 0.9 + hash(Math.floor(u), Math.floor(vv), 1302) * 0.12); const k = (Z - 3) % fh; if (Z > 8 && k < 0.9 && Z < wh - 3) o.c = mulc(P.weiss, 0.96); if (Z > wh - 2.4) o.c = mulc(P.weiss, (Z < wh - 1.5 && Math.floor(u) % 2) ? 0.78 : 0.98); if ((u < 1.6 || u > Lw - 1.6) && Z > 2.2 && Z < wh - 2.4 && Math.floor(Z / 2.4) % 2) o.c = mulc(P.weiss, 0.93); };
  m.wallX(x1, y0, y1, 0, wh, wall(y1 - y0)); m.wallY(y1, x0, x1, 0, wh, wall(L));
  // Dach: Stufe 1 grünes Kupfer-Walmdach, sonst Flachdach mit Brüstung
  const cu = (o, u, vv) => { o.c = mulc(mixc(P.kupfer, P.kupferD, hash(Math.floor(vv / 1.5), Math.floor(u / 2), 1303)), (vv % 1.5) < 0.5 ? 0.78 : 1); o.sp = 0.35; o.sh = 20; };
  if (lv === 1) m.hip(x0, y0, x1, y1, wh, 5, 1.2, cu); else flat(m, x0, y0, x1, y1, wh, 1.4, rKies(P.kies, 1304), mFlat(mulc(P.weiss, 0.94)));
  // Fenster: hohe Rundbogenfenster mit Gitter unten, oben Sprossenfenster
  const wxs = lv === 1 ? [x0 + 1.6, x1 - 5.2] : [x0 + 1.6, x0 + 6.4, x1 - 10, x1 - 5.2].filter(a => a + 3.6 < dx - pd - 0.4 || a > dx + pd + 0.4);
  for (const a of wxs) win(m, 'y', y1, a, 3.6, 3.6, 6.4, { arch: 1, bars: 1, fr: P.weiss, sill: P.weiss, light: a === wxs[0] ? 0.8 : 0, lit: hash(a, lv, 1305) < 0.7 ? 1 : 0.35 });
  for (let f = 1; f < F; f++) for (let k = 0; k < 4; k++) win(m, 'y', y1, x0 + 1.8 + k * (L - 7.4) / 3, f * fh + 5.2, 3.8, 5, { bars: 2, fr: P.weiss, sill: P.weiss, sh: lv === 3 ? SG : null, lit: hash(f, k, 1306 + lv) < 0.6 ? 0.9 : 0.1 });
  for (let f = 0; f < F; f++) for (const wy of [y0 + 2.2, y0 + 7.6]) if (wy + 3.4 < y1 - 1) win(m, 'x', x1, wy, f * fh + (f ? 5.2 : 3.6), 3.4, f ? 5 : 6.4, { arch: f ? 0 : 1, bars: f ? 2 : 1, fr: P.weiss, sill: P.weiss, lit: hash(f, wy, 1307) < 0.5 ? 0.9 : 0.15 });
  // Eingang: Stufen, Säulen-Portikus, Giebeldreieck, Messingtür
  const ph = lv <= 2 ? wh - 2.6 : lv === 3 ? fh + 3 : 2 * fh + 3, py = y1 + pd, cols = lv === 1 ? [dx - 3.4, dx + 3.4] : lv === 4 ? [dx - 5.6, dx - 2.9, dx + 2.9, dx + 5.6] : [dx - 4.6, dx - 2.6, dx + 2.6, dx + 4.6], pw = cols[cols.length - 1] - dx + 1.2;
  m.box(dx - pw - 0.8, y1, 0, dx + pw + 0.8, py + 1.6, 1, mFlat(P.steinD), mFlat(P.stein)); m.box(dx - pw, y1, 1, dx + pw, py + 0.6, 2, mFlat(P.steinD), mFlat(P.stein));
  door(m, 'y', y1, dx - 2.2, 4.4, lv === 1 ? 8.4 : 9.4, { z: 2, arch: lv >= 3, dbl: 1, col: lin('#6a4526'), fr: P.gold, glass: 1, step: 0 });
  for (const cx of cols) { m.cyl(cx, py - 0.4, 0.75, 2, ph, (o, u) => { o.c = mulc(P.weiss, 0.9 + (Math.floor(u * 2.2) % 2) * 0.1); o.sp = 0.15; }); m.cyl(cx, py - 0.4, 1.05, ph - 0.8, ph, o => { o.c = P.weiss; }); m.cyl(cx, py - 0.4, 1.05, 2, 2.8, o => { o.c = mulc(P.weiss, 0.92); }); }
  m.box(dx - pw, y1, ph, dx + pw, py + 0.4, ph + 1.4, (o, u, vv) => { o.c = mulc(P.weiss, vv < 0.5 ? 0.82 : 0.98); }, mFlat(P.stein));
  m.roofY(dx - pw, y1, dx + pw, py + 0.4, ph + 1.4, lv === 1 ? 2.6 : 3.4, 0.5, lv === 1 ? cu : (o => { o.c = mulc(P.weiss, 0.9); }), (o, u, vv) => { o.c = mulc(ST, 1.08); if (vv < 0.5) o.c = P.weiss; });
  if (lv >= 2) disc(m, 'y', py + 0.55, dx, ph + 2.7, 1.05, (o, d) => { o.c = d > 0.7 ? P.gold : lin('#f6dc7a'); o.sp = 0.9; o.sh = 50; o.e = E(P.gold, 0.25); });   // goldene Münze im Giebel
  m.light(dx, py + 1.5, 8, 40, P.warm, 0.9, 'lamp');
  // Schild auf dem Dach: grün mit goldener Schrift, sanft beleuchtet
  const sy = lv === 1 ? (y0 + y1) / 2 : 15, sz = lv === 1 ? wh + 3.2 : Math.round(wh + 2.6);
  for (const px of lv === 1 ? [3.4, 28.6] : [x0 + 1.5, x1 - 1.5]) m.tube([px, sy - 0.3, lv === 1 ? wh - 2 : wh + 1.4], [px, sy - 0.3, sz + 0.4], 0.35, o => { o.c = P.anthr; });
  if (lv === 1) signBoard(m, 'y', sy, 2, sz, 'SAVINGS', 1, SG, P.gold, 0.9);
  else { const CR = lin('#f6e6b0'); Q(m, 'y', sy, x0, x1, sz, sz + 16, (o, u, vv) => { o.c = Math.abs(vv - 8) < 0.3 || vv < 0.5 || vv > 15.5 ? P.gold : SG; o.e = E(SG, 0.3); o.bias = 0.3; }); pixText(m, sy, 3, sz + 9.5, textRows('FOGWICK'), CR, 0.8); pixText(m, sy, 3, sz + 2, textRows('SAVINGS'), CR, 0.8); }
  m.light(16, sy + 3, sz + 5, 36, P.gold, 0.45, 'neon');
  // Ausbau-Details je Stufe
  if (lv === 1) { bench(m, 20.4, y1 + 0.6, 'x', P.zGruen); m.box(8.6, y1, 0, 10.6, y1 + 1.2, 4.6, o => { o.c = SG; o.sp = 0.4; }, o => { o.c = P.gold; }); }   // Bank + kleiner Einwurfkasten
  if (lv >= 2) { for (const px of [dx - pw - 2.4, dx + pw + 2.4]) lampGlobe(m, px, py + 2.4, 8, P.warm);
    Q(m, 'y', y1 + 0.3, x1 - 4.6, x1 - 1.4, 3.2, 7.6, (o, u, vv) => { o.bias = 0.3; const e = u < 0.5 || u > 2.7 || vv < 0.5 || vv > 3.9; o.c = e ? P.blechD : vv > 2.2 ? P.glas : P.blech; o.sp = 0.6; if (!e && vv > 2.2) o.e = E(P.nGruen, 0.9); if (!e && vv < 1.6 && Math.floor(u * 2) % 2 && Math.floor(vv * 2) % 2) o.c = P.anthr; });   // Geldautomat
    for (const px of [x0 + 4.7, x1 - 4.7]) tub(m, px, y1 + 2, Math.floor(px)); }
  if (lv >= 3) { if (lv === 3) { m.tube([x1 - 3.5, y0 + 3, wh + 1.4], [x1 - 3.5, y0 + 3, wh + 26], 0.3, o => { o.c = P.weiss; }); bitmap(m, 'y', y0 + 3.1, x1 - 3.2, wh + 21.6, ['GGGGGG', 'GGYYGG', 'GGYYGG', 'GGGGGG'], { G: SG, Y: P.gold }, 0.9, 0.2); }   // Fahne
    Q(m, 'y', y1 + 0.4, x0, x1, fh + 2.6, fh + 3.4, (o, u) => { o.c = (Math.floor(u * 1.2) % 2) ? P.gold : mulc(P.weiss, 0.95); o.sp = 0.5; o.bias = 0.2; });   // goldener Zierfries
    for (const px of [5.4, 26.6]) m.ell(px, 24, 2.2, 1.8, 1.8, 2.2, (o, t, p) => { const n = KORN(t * 3, p * 4, 1311); o.c = mulc(n > 0.5 ? P.hecke2 : P.laub, 0.8 + n * 0.4); }); }
  if (lv === 4) {   // Uhrturm mit Kupferhaube über dem Eingang, Dachgarten-Brüstung, Tresor-Lüfter
    const tx0 = x0, tx1 = x0 + 9, ty0 = y0, ty1 = y0 + 8, tz = wh + 31, cz = wh + 25.4, tmx = x0 + 4.5, tmy = y0 + 4;
    const tw = (o, u, vv, X, Y, Z) => { quad(o, u, Z, 1312); if (u < 1.2 || u > 7.8 || Z > tz - 1.6 || (Z > wh + 19.4 && Z < wh + 20.6)) o.c = mulc(P.weiss, 0.96); };
    m.wallX(tx1, ty0, ty1, wh + 1.4, tz, tw); m.wallY(ty1, tx0, tx1, wh + 1.4, tz, tw);
    m.box(tx0, ty0, tz, tx1 + 0.8, ty1 + 0.8, tz + 1.2, (o, u, vv) => { o.c = mulc(P.weiss, (Math.floor(u) % 2 && vv < 0.7) ? 0.78 : 0.98); }, mFlat(P.weiss));
    m.hip(tx0, ty0, tx1, ty1, tz + 1.2, 7, 0.6, cu); m.tube([tmx, tmy, tz + 7.6], [tmx, tmy, tz + 13], 0.35, o => { o.c = P.gold; o.sp = 0.8; }); m.ell(tmx, tmy, tz + 9, 1, 1, 1, o => { o.c = P.gold; o.sp = 1; o.sh = 60; });
    clock(m, 'y', ty1 + 0.3, tmx, cz, 3.3); clock(m, 'x', tx1 + 0.3, tmy, cz, 3.3); m.light(tmx, ty1 + 3, cz, 40, P.warm, 0.5, 'win');
    m.box(x1 - 7, y0 + 2.5, wh + 1.4, x1 - 3, y0 + 6, wh + 3.6, mBlech(P.blech, 1313)); }
  path(m, dx, py + 1.6, H - 0.4, 4.4); frontFence(m, W, H, dx, 6, lv >= 3 ? 'hecke' : 'latte', P.weiss); mailbox(m, dx + 4.6, H - 1.5, SG);
  m.door = [dx / 16, H / 16 + 0.2];
}; }
[84, 104, 120, 150].forEach((top, i) => def('savings' + (i + 1), 2, 2, top, savingsPlot(i + 1)));
// ---------- Liebevolle Einzeldetails je Gebäude (zweite Runde) ----------
// Zusätze werden nach dem Grundbild gezeichnet. Bodenteile nur dort, wo im Grundbild wirklich Platz ist (Höhenfeld-Probe), so passt es für jede Stufe.
const RZ = {};
function scratch(id, f0) { if (!RZ[id]) { const k0 = MK; MK = 1; try { const t = new Model(DIM[id][0], DIM[id][1], TOPS[id]); f0(t, 0); RZ[id] = t; } finally { MK = k0; } } return RZ[id]; }   // HD: gemessen wird immer am normalen Modell
function hAt(id, f0, x, y) { const t = scratch(id, f0); return t.hmap[(Math.floor(y / 2) + 16) * t.hw + Math.floor(x / 2) + 16] || 0; }
function isFree(id, f0, x0, y0, x1, y1) { for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) if (hAt(id, f0, x, y) > 0) return false; return hAt(id, f0, x1, y1) <= 0 && hAt(id, f0, x1, y0) <= 0 && hAt(id, f0, x0, y1) <= 0; }
const ADD = (ids, fn) => ids.forEach((id, i) => { const f0 = FN[id]; if (!f0) return; FN[id] = (m, v) => { f0(m, v); const d = m.door, sg = m.sign; fn(m, v, i + 1, (a, b, c, e) => isFree(id, f0, a, b, c, e), (x, y) => hAt(id, f0, x, y)); m.door = d; m.sign = sg; }; });
function gnome(m, x, y) { const q = KL47 ? 0.72 : 1; /* 47-MASS */ m.cyl(x, y, 0.6 * q, 0, 1.5 * q, o => { o.c = P.blau; }); m.ell(x, y, 2 * q, 0.6 * q, 0.6 * q, 0.55 * q, o => { o.c = lin('#f0c8a0'); }); m.cone(x, y, 0.7 * q, 0.05, 2.3 * q, 1.7 * q, o => { o.c = P.rot; }); }
function barrel(m, x, y) { m.cyl(x, y, 1.5, 0, 3.4, (o, u, vv) => { o.c = mulc(P.holzM, Math.abs(vv - 0.9) < 0.3 || Math.abs(vv - 2.6) < 0.3 ? 0.45 : 0.85 + (Math.floor(u * 1.4) % 2) * 0.2); }, (o, X, Y) => { o.c = Math.hypot(X, Y) > 1.1 ? P.braunD : P.holzH; }); }
function laundry(m, x, y0, y1, z) { for (const y of [y0, y1]) { m.tube([x, y, 0], [x, y, z + 0.6], 0.3, o => { o.c = P.weiss; }); } m.tube([x, y0, z], [x, y1, z], 0.15, o => { o.c = P.blechD; }); const cl = [P.weiss, P.rot, P.himmel, P.gelb, P.rosa]; let k = 0; for (let y = y0 + 1; y + 1.6 < y1; y += 2.2, k++) { const c = cl[k % 5], hgt = 2.2 + (k % 2) * 0.8; Q(m, 'x', x + 0.1, y, y + 1.6, z - hgt, z, o => { o.c = c; o.bias = 0.2; }); } }
function pennants(m, a, b, z, sag) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 1.6), cs = [P.rot, P.gelb, P.weiss, P.blau, P.tuerkis, P.koralle]; for (const q of [a, b]) m.tube([q[0], q[1], 0], [q[0], q[1], z + 0.4], 0.3, o => { o.c = P.weiss; }); for (let k = 0; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, zz = z - sag * 4 * t * (1 - t), c = cs[k % 6]; for (const [dz, w] of [[0, 0.5], [-0.5, 0.5], [-1, 0]]) for (let d = -w; d <= w; d += m.h5) { const o = m.reset(); o.c = c; o.bias = 0.2; m.put(x + (a[1] === b[1] ? d : 0), y + (a[1] === b[1] ? 0 : d), zz + dz, a[1] === b[1] ? 0 : 1, a[1] === b[1] ? 1 : 0, 0); } } }
function board(m, x, y, w, h, z0, rows, pal, bg) { Q(m, 'y', y, x, x + w, z0, z0 + h, (o, u, vv) => { const e = u < 0.5 || u > w - 0.5 || vv < 0.5 || vv > h - 0.5; o.c = e ? P.braunD : bg; o.bias = 0.25; }); if (rows) bitmap(m, 'y', y + 0.15, x + 0.8, z0 + 0.8, rows, pal, 0.8, 0.5); }
function cart(m, x, y) { m.box(x, y, 0.8, x + 1.5, y + 2.2, 2.4, (o, u, vv) => { o.c = (Math.floor(u * 2) + Math.floor(vv * 2)) % 2 ? P.chrom : P.blechD; o.sp = 0.7; }, o => { o.c = P.blechD; }); m.tube([x, y + 2.3, 2.6], [x + 1.5, y + 2.3, 2.6], 0.2, o => { o.c = P.rot; }); }
// --- Wohnhäuser Stufe 2–5: Gaube/Erker, Vordach, Wäscheleine, Rosenbogen am Gartentor, Fahrrad, Gartenzwerg, Antenne/Schüssel, Gartenlampe ---
ADD(['haus1', 'haus2', 'haus3', 'haus4', 'haus5'], (m, v, lv, free) => { if (lv === 1) { if (free(24, 20, 28, 24)) { gnome(m, 25, 21.5); barrel(m, 27.4, 23); } return; }
  const col = v & 3, wc = pick(col, [P.creme, P.himmel, P.rosa, P.mint]), rc = pick(col, [TILES[0], TILES[2], TILES[1], TILES[0]]), ac = pick(col, [P.zGruen, P.blau, P.rosaD, P.tuerkisD]);
  const D = [0, 0, [9, 25, 5, 16.5, 12, 6], [7, 26.5, 4, 17, 14.5, 8], [7, 26.5, 4, 17, 14.5, 8], [5, 28, 3.4, 17, 22, 6.5]][lv], [x0, x1, y0, y1, wh, rise] = D, dx = lv === 5 ? 16.5 : x0 + (x1 - x0) * 0.56, H = 32;
  if (lv === 2) {   // Gaube rechts, Vordach über der Tür, Wäscheleine neben dem Haus, Antenne
    const gx = x1 - 6.6; m.box(gx, y1 - 4.4, wh + 1.4, gx + 4.6, y1 - 0.8, wh + 5.4, mPutz(wc, 1501), rTiles(rc, 1502)); win(m, 'y', y1 - 0.8, gx + 0.8, wh + 2, 3, 2.8, { fr: P.weiss, sill: 0, lit: 0.9 });
    m.box(dx - 2.8, y1, 10.2, dx + 2.8, y1 + 2.2, 10.9, mFlat(P.braunD), rTiles(rc, 1503)); for (const px of [dx - 2.5, dx + 2.5]) m.tube([px, y1 + 1.9, 0], [px, y1 + 1.9, 10.2], 0.28, o => { o.c = P.weiss; });
    laundry(m, 28.4, 5.5, 15.5, 7.4); antenna(m, x0 + 9, (y0 + y1) / 2, wh + rise, 6); }
  if (lv === 3 || lv === 4) {   // Erker an der Giebelseite mit eigenem Dächlein, Satellitenschüssel
    const b0 = y0 + 1.6, b1 = y0 + 7.4; m.box(x1, b0, 2.4, x1 + 2.2, b1, 10.6, mPutz(mulc(P.weiss, 0.97), 1504), rTiles(rc, 1505)); win(m, 'x', x1 + 2.2, b0 + 1, 4.6, 3.8, 4.4, { fr: ac, sill: P.weiss, lit: 1, light: 0.6 }); m.box(x1, b0, 0, x1 + 2.2, b1, 2.4, mKlinker(P.klinker, P.klinker2, 1506));
    dish(m, x1 - 5, y0 + 3.4, wh + rise * 0.45); }
  if (lv >= 3) {   // Rosenbogen über dem Gartentor
    for (const px of [dx - 2.5, dx + 2.5]) m.tube([px, H - 0.9, 0], [px, H - 0.9, 7.4], 0.32, o => { o.c = P.weiss; }); for (let t = 0; t <= 1.001; t += 0.1) { const a = t * Math.PI; m.ell(dx - Math.cos(a) * 2.5, H - 0.9, 7.4 + Math.sin(a) * 1.8, 0.7, 0.6, 0.7, (o, tt, pp) => { o.c = hash(Math.floor(t * 10), Math.floor(pp * 3), 1507) > 0.55 ? pick(col, [P.rot, P.rosa, P.weiss, P.koralle]) : P.laub; }); } }
  if (free(dx + 3.4, y1 + 1, dx + 7, y1 + 2.4)) bike(m, dx + 3.6, y1 + 1.6, pick(col + 1, [P.rot, P.blau, P.senf, P.tuerkis]));
  if (free(dx - 4.4, y1 + 2.6, dx - 2.8, y1 + 4)) gnome(m, dx - 3.6, y1 + 3.2);
  if (lv >= 4 && free(4, 26, 6, 28)) lampGlobe(m, 5, 27, 5.4, P.warm);
});
// --- Bäckerei: Kreidetafel, Bank unter dem Vordach, Brotkisten, Brezel-Fahne ---
ADD(['bak1', 'bak2', 'bak3', 'bak4'], (m, v, lv, free) => {
  if (free(11, 20, 14, 22)) { board(m, 11.4, 21.2, 3.2, 5, 0, ['ww ', '   ', 'www', '   ', 'w w'], { w: P.weiss }, lin('#26342c')); m.box(11.4, 20.4, 0, 14.6, 21.2, 0.6, mFlat(P.braunD)); }
  if (free(3.6, 19.4, 9, 20.6)) bench(m, 3.6, 19, 'x', P.zGruen);
  if (free(20, 19.6, 26, 21)) { crate(m, 20.4, 19.4, 0, 2.8, 2.2, 1.8, P.holzH, [P.brot, P.brotD, P.stroh]); crate(m, 23.6, 19.4, 0, 2.8, 2.2, 1.8, P.holzH, [P.brotD, P.brot]); if (lv >= 3) crate(m, 22, 19.6, 1.8, 2.8, 2, 1.6, P.holzH, [P.brot, P.stroh]); }
});
// --- Arzt: Schild „DR HOLLIS“ auf dem Dach, Krankenwagen auf markiertem Parkplatz ---
ADD(['med1', 'med2', 'med3', 'med4'], (m, v, lv, free, hAt) => { const z = Math.round(Math.max(hAt(16, 19), hAt(8, 19), hAt(24, 17), hAt(16, 15))) + 1, y = lv === 1 ? 17 : 19, BG = lin('#f4f2ec'), RD = lin('#c8342c');
  if (lv >= 2) { for (const px of [5, 27]) m.tube([px, y - 0.3, z - 2], [px, y - 0.3, z + 1], 0.35, o => { o.c = P.anthr; }); Q(m, 'y', y, 3, 30, z, z + 14.5, (o, u, vv) => { o.c = u < 0.5 || u > 26.5 || vv < 0.5 || vv > 14 ? RD : BG; o.e = E(P.weiss, 0.25); o.bias = 0.3; }); const bk = m.rot === 1 || m.rot === 2; pixText(m, y, bk ? 22 : 5, z + 8, textRows('DR'), RD, 0.5); bitmap(m, 'y', y + 0.2, 16, z + 8, [' r ', 'rrr', ' r '], { r: { c: RD, e: E(P.nRot, 0.8) } }, 1.6, 1.2); pixText(m, y, bk ? 6 : 5, z + 1.6, textRows('HOLLIS'), lin('#1f5f66'), 0.5); m.light(16, y + 3, z + 7, 34, P.kalt, 0.4, 'neon'); }
  else { for (const px of [19, 29]) m.tube([px, 27.7, 0], [px, 27.7, 5], 0.3, o => { o.c = P.weiss; }); Q(m, 'y', 28, 17, 31, 4, 12.5, (o, u, vv) => { o.c = u < 0.5 || u > 13.5 || vv < 0.5 || vv > 8 ? RD : BG; o.bias = 0.3; }); pixText(m, 28, 19, 6, textRows('DOC'), RD, 0.5); }
  const ax = lv === 3 ? 4 : 23.4, ay = 22.6; if (lv >= 2 && free(ax - 0.4, ay, ax + 4, ay + 6.6)) { gnd(m, ax - 1.2, ay - 0.4, ax + 4.8, ay + 7.4, (o, u, vv, X, Y) => { ASPH(o, u, vv, X, Y); if (u < 0.5 || u > 5.5 || vv < 0.5) o.c = P.weiss; });
    car(m, ax, ay, P.weiss, 'y'); m.box(ax, ay + 2.2, 1.6, ax + 3.5, ay + 4.6, 2.3, o => { o.c = RD; o.sp = 0.4; }); m.box(ax + 1.2, ay + 3, 4.4, ax + 2.2, ay + 3.8, 5.2, o => { o.c = P.blau; o.e = E(P.nBlau, 1.8); }); m.light(ax + 1.7, ay + 3.4, 6, 18, P.nBlau, 0.5, 'neon'); }
});
// --- Polizei: rot-weiße Schranke an der Einfahrt, Blaulicht-Schein, Fahnenmast-Laterne ---
ADD(['pol1', 'pol2', 'pol3', 'pol4'], (m, v, lv, free) => {
  if (free(26, 22.6, 30, 23.6)) { m.box(25.2, 22.6, 0, 26.4, 23.8, 3.6, o => { o.c = P.weiss; }, o => { o.c = P.rot; }); for (let x = 26.4; x <= 31.4; x += m.h5) for (const dz of [0, 0.5]) { const o = m.reset(); o.c = Math.floor((x - 26.4) / 1.25) % 2 ? P.weiss : P.rot; m.put(x, 23.2, 3 + dz, 0, 1, 0.3); } }
  if (free(3, 24, 6, 28)) { lampGlobe(m, 4.4, 26, 8, P.kalt); }
  if (free(8, 25, 12, 28)) tub(m, 10, 26.6, 3);
  m.light(38, 27, 6, 26, P.nBlau, 0.5, 'neon');
});
// --- Autohaus: Wimpelketten über dem Platz, Preisschilder vor den Wagen, Luftballons ---
ADD(['dealer2', 'dealer3', 'dealer4'], (m, v, lv, free) => {
  pennants(m, [46.4, 30.6], [46.4, 18.6], 9.4, 1.2); pennants(m, [1.6, 30.6], [1.6, 19.4], 9.4, 1.2);
  for (let k = 0; k < 4; k++) { const x = 17 + k * 6.2; if (x > 40 || !free(x, 29.4, x + 1.6, 30.2)) continue; m.tube([x + 0.8, 29.8, 0], [x + 0.8, 29.8, 1.6], 0.2, o => { o.c = P.anthr; }); Q(m, 'y', 29.9, x, x + 1.8, 1.4, 3.4, (o, u, vv) => { o.c = (vv > 0.6 && vv < 1.4 && u > 0.4 && u < 1.4) ? P.rot : P.gelb; o.e = E(P.nGelb, 0.3); o.bias = 0.3; }); }
  if (free(3, 20.5, 6, 23)) for (const [bx, c] of [[3.6, P.rot], [4.6, P.gelb], [5.4, P.blau]]) { m.tube([4.4, 21.6, 0], [bx, 21.6, 6.4], 0.12, o => { o.c = P.weiss; }); m.ell(bx, 21.6, 7.4, 1, 1, 1.2, o => { o.c = c; o.sp = 0.6; o.sh = 30; }); }
});
// --- Rathaus: Blumenbeete und Laternen am Vorplatz, roter Teppich auf der Treppe, Anschlagtafel ---
ADD(['townhall'], (m, v, lv, free) => {
  for (const [bx0, bx1] of [[4, 15], [33, 44]]) if (free(bx0, 43, bx1, 45)) { m.box(bx0, 42.6, 0, bx1, 45.6, 0.9, o => { o.c = P.stein; }, (o, u, vv) => { const e = u < 0.6 || vv < 0.6 || u > bx1 - bx0 - 0.6 || vv > 2.4; o.c = e ? P.stein : P.erde; }); for (let x = bx0 + 1; x < bx1 - 0.5; x += 1.5) m.ell(x, 44.1, 1.5, 0.8, 0.8, 0.9, (o, t, pp) => { o.c = pp < 1.2 ? pick(Math.floor(x * 2), [P.rot, P.gelb, P.weiss, P.koralle, P.flieder]) : P.laub; }); }
  for (const px of [17.4, 30.6]) if (free(px - 1, 44, px + 1, 46)) lampGlobe(m, px, 45, 9, P.warm);
  gnd(m, 22.6, 41.6, 25.4, 47.4, (o, u, vv) => { o.c = mulc(lin('#a8242c'), u < 0.5 || u > 2.3 ? 0.75 : 1); });
});
// --- Wirtshaus: geschmiedeter Ausleger mit Wappenschild, Fässer, Speisetafel ---
ADD(['inn'], (m, v, lv, free) => {
  m.tube([24, 22.4, 16.4], [24, 26.4, 16.4], 0.3, o => { o.c = P.anthr; }); m.tube([24, 22.4, 13.6], [24, 24.6, 16.2], 0.22, o => { o.c = P.anthr; });
  Q(m, 'x', 24.1, 23.2, 26.6, 11.2, 15.8, (o, u, vv) => { const d = Math.abs(u - 1.7); if (vv < 1.6 && d > vv * 1.1 + 0.1) { o.skip = true; return; } const e = d > 1.3 || vv > 4.1 || (vv < 1.6 && d > vv * 1.1 - 0.5); o.c = e ? P.gold : (u < 1.7) === (vv > 2.6) ? P.rot : lin('#f2efe6'); o.sp = e ? 0.8 : 0.2; o.bias = 0.3; });
  if (free(1, 22.4, 4.6, 26.4)) { barrel(m, 3, 23.6); barrel(m, 2.6, 26.4); }
  if (free(20, 23.4, 22.6, 24.6)) board(m, 19.6, 24.4, 3.2, 5, 0, ['www', '   ', 'ww ', '   ', 'www'], { w: P.weiss }, lin('#26342c'));
});
// --- Kino: Glühbirnen-Rand an der Dachkante, Filmplakate als Aufsteller, Kassenhäuschen-Licht ---
ADD(['cine2', 'cine3', 'cine4'], (m, v, lv, free, hAt) => { const z = (hAt(20, 9) || 18) + 2.2, x1 = hAt(40, 9) > 6 ? 44 : 28;
  for (let k = 0; k * 2 + 5 <= x1; k++) m.ell(5 + k * 2, 17.4, z - 3.4, 0.45, 0.45, 0.45, o => { const c = k % 2 ? P.nGelb : P.weiss; o.c = c; o.e = E(P.nGelb, k % 2 ? 2.4 : 1.2); o.bias = 0.4; });
  const posters = [[lin('#243a7a'), P.gelb, P.rot], [lin('#7a2430'), P.weiss, P.gelb], [lin('#1f5f4a'), P.koralle, P.weiss]];
  for (let k = 0; k < 3; k++) { const x = 25 + k * 5.2; if (!free(x, 18.6, x + 3.4, 20.2)) continue; const pc = posters[k]; Q(m, 'y', 19.6, x, x + 3.4, 0.4, 6.4, (o, u, vv) => { const e = u < 0.4 || u > 3 || vv < 0.4 || vv > 5.6; o.c = e ? P.gold : vv > 4 ? pc[1] : (Math.abs(u - 1.7) < 0.9 && vv > 1.4 && vv < 3.6) ? pc[2] : pc[0]; if (!e) o.e = E(o.c, 0.35); o.bias = 0.3; }); m.box(x, 18.8, 0, x + 3.4, 19.6, 0.4, mFlat(P.anthr)); }
});
// --- Supermarkt: Einkaufswagen-Reihe, Neonschild „OPEN“ auf dem Parkplatz, Obstkisten am Eingang ---
ADD(['mart1', 'mart2', 'mart3', 'mart4'], (m, v, lv, free) => {
  for (let k = 0; k < 3; k++) if (free(6.4 + k * 2.2, 20.4, 8 + k * 2.2, 23)) cart(m, 6.4 + k * 2.2, 20.6);
  const sy = [19.2, 18.6, 20.4, 22, 30, 31].find(y => free(35.4, y - 0.5, 36.6, y + 0.5) && free(44.4, y - 0.5, 45.6, y + 0.5));   /* 74-MASS: Schild hängt über den größeren Autos, nur die zwei Pfosten brauchen Platz */
  if (sy) { for (const px of [36, 45]) m.tube([px, sy, 0], [px, sy, 7], 0.35, o => { o.c = P.anthr; }); Q(m, 'y', sy + 0.3, 33, 48, 6.6, 14, (o, u, vv) => { const e = u < 0.5 || u > 14.5 || vv < 0.5 || vv > 6.9; o.c = e ? P.nPink : lin('#1c1c28'); if (e) o.e = E(P.nPink, 1.6); o.bias = 0.3; }); pixText(m, sy + 0.3, 34, 8, textRows('OPEN'), mixc(P.nGruen, [1, 1, 1], 0.4), 2.2); m.light(40, sy + 1.8, 10, 30, P.nGruen, 0.5, 'neon'); }
  if (free(18, 18.6, 22, 19.4)) crate(m, 18.4, 18.4, 0, 3, 2, 1.6, P.holzH, [P.rot, P.gruen, P.orange]);
});
// --- Schule: Fahrradständer mit Rädern, Hüpfkästchen und Ball auf dem Hof, Wippe ---
ADD(['school1', 'school2', 'school3', 'school4'], (m, v, lv, free) => {
  if (free(27, 19.6, 38, 22.6)) { m.tube([27, 19.8, 1.8], [38, 19.8, 1.8], 0.28, o => { o.c = P.chrom; o.sp = 0.6; }); for (const px of [27, 32.5, 38]) m.tube([px, 19.8, 0], [px, 19.8, 1.8], 0.28, o => { o.c = P.chrom; }); bike(m, 27.6, 21, P.rot); bike(m, 31.2, 21.4, P.blau); bike(m, 34.6, 21, P.senf); }
  if (free(26, 25, 36, 27.4)) { gnd(m, 26, 24.6, 36, 27.6, (o, u, vv) => { const e = (u % 2.5) < 0.4 || vv < 0.4 || vv > 2.6; o.c = e ? P.weiss : mulc(pick(Math.floor(u / 2.5), [P.koralle, P.himmel, P.gelb, P.mint]), 0.9); }); m.ell(37.4, 26, 1, 0.9, 0.9, 0.9, o => { o.c = P.rot; o.sp = 0.5; }); }
  if (free(4, 25.6, 11, 27.6)) { m.box(7, 26, 0, 8, 27.2, 1.4, o => { o.c = P.blau; }); for (let t = 0; t <= 1; t += 0.04) for (const dy of [0, 0.5, 1]) { const o = m.reset(); o.c = t < 0.12 || t > 0.88 ? P.rot : P.gelb; m.put(4 + t * 7, 26.1 + dy, 0.6 + t * 2.2, 0, 0, 1); } }
});
// ---------- Ausbaustufen 2–4 für Gebäude, die bisher nur ein Bild hatten (Grundbild = Stufe 1) ----------
// Jede Stufe schmückt das Grundstück sichtbar etwas mehr: Blumenkübel → Kugellampe + Bank/Sonnenschirm → Fahne bzw. Bäumchen, Lichterkette, goldene Dachspitze.
// Freie Plätze werden einmal je Bild aus dem Höhenfeld des ungedrehten Grundbilds gesucht (so stehen die Sachen in allen vier Drehungen gleich).
const SPOTS = {};
function freeSpots(base, v) { const key = base + ':' + v; if (SPOTS[key]) return SPOTS[key];
  const [fw, fh] = DIM[base], W = fw * 16, H = fh * 16, k0 = MK, t = (MK = 1, new Model(fw, fh, TOPS[base])); try { FN[base](t, v); } finally { MK = k0; } const hm = t.hmap, hw = t.hw, dxp = t.door ? t.door[0] * 16 : W / 2;
  const cw = W / 2, ch = H / 2, occ = new Uint8Array(cw * ch); let hi = [W / 2, H / 2, 0];
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const z = hm[(j + 16) * hw + i + 16]; if (z > 0) occ[j * cw + i] = 1; if (z > hi[2]) hi = [i * 2 + 1, j * 2 + 1, z]; }
  const out = [], free = (i, j) => { for (let b = -1; b <= 2; b++) for (let a = -1; a <= 2; a++) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= cw || y >= ch) { if (a >= 0 && a <= 1 && b >= 0 && b <= 1) return false; continue; } if (occ[y * cw + x]) return false; } return true; };
  for (let j = ch - 3; j >= 1 && out.length < 9; j--) { const order = []; for (let i = 1; i < cw - 2; i++) order.push(i); order.sort((a, b) => hash(a, j, 41) - hash(b, j, 41));
    for (const i of order) { const X = i * 2 + 2, Y = j * 2 + 2; if (Math.abs(X - dxp) < 4.2 || !free(i, j)) continue; out.push([X, Y]); for (let b = -2; b <= 3; b++) for (let a = -3; a <= 4; a++) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < cw && y < ch) occ[y * cw + x] = 1; } if (out.length >= 9) break; } }
  return SPOTS[key] = { out, hi };
}
function tub(m, x, y, s) { m.cyl(x, y, 1.3, 0, 1.8, (o, u, vv) => { o.c = mulc(lin('#b5623c'), vv > 1.2 ? 1.15 : 0.9); }, o => { o.c = P.erde; }); for (const [ax, ay, k] of [[-0.6, -0.3, 0], [0.6, 0.2, 1], [0, 0.7, 2], [0.1, -0.6, 3]]) m.ell(x + ax, y + ay, 2.7, 0.75, 0.75, 0.8, (o, t, pp) => { o.c = pp < 1.2 ? pick(s + k, [P.rot, P.gelb, P.rosa, P.weiss, P.koralle, P.flieder]) : P.laub; }); }
function flagPole(m, x, y, h, c1, c2) { m.cyl(x, y, 0.9, 0, 0.8, o => { o.c = P.stein; }, o => { o.c = P.steinD; }); m.tube([x, y, 0.8], [x, y, h], 0.3, o => { o.c = P.weiss; o.sp = 0.4; }); m.ell(x, y, h + 0.5, 0.55, 0.55, 0.55, o => { o.c = P.gold; o.sp = 0.9; o.sh = 50; }); bitmap(m, 'y', y + 0.1, x + 0.3, h - 4.4, ['AAAAAA ', 'AABBAAA', 'AABBAAA', 'AAAAAA '], { A: c1, B: c2 }, 0.9, 0.2); }
const LVKIND = { bungalow: 'home', rowhouse: 'home', farm: 'farm', henhouse: 'farm', farmshop: 'shop', kiosk: 'shop', general: 'shop', wholesale: 'shop', snack: 'shop', cafe: 'shop', inn: 'shop', diy: 'shop', laundry: 'shop', gas: 'shop', minigolf: 'fun', townhall: 'public', park: 'public', cemetery: 'quiet', busstop: 'public' };
function chain(m, a, b, z, sag, sd) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(3, Math.round(L / 1.9)); for (let k = 0; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, zz = z - sag * 4 * t * (1 - t); if (k % 2 === 0) { const c = [P.nGelb, P.nPink, P.nCyan, P.nGruen][(k / 2 + sd) % 4]; for (const dz of [0, -0.5]) { const o = m.reset(); o.c = mixc(c, [1, 1, 1], 0.35); o.e = E(c, 2); o.bias = 0.3; m.put(x, y, zz + dz, 0, 0.5, 1); } } else { const o = m.reset(); o.c = P.anthr; m.put(x, y, zz, 0, 0.5, 1); } } }
function post(m, x, y, h, globe) { m.tube([x, y, 0], [x, y, h], 0.32, o => { o.c = P.anthr; o.sp = 0.4; }); if (globe) { m.ell(x, y, h + 1, 1.1, 1.1, 1.1, o => { o.c = P.weiss; o.e = E(P.warm, 2); o.sp = 0.5; }); m.light(x, y, h + 1, 34, P.warm, 0.7, 'lamp'); } }
function lvExtras(m, base, v, lv) { const kind = LVKIND[base], sp = freeSpots(base, v), S = sp.out.slice(), nx = () => S.shift(), sd = base.length * 7 + base.charCodeAt(1), [fw, fh] = DIM[base], W = fw * 16, H = fh * 16, dxp = m.door ? m.door[0] * 16 : W / 2, cozy = kind === 'home' || kind === 'quiet'; let q;
  const fc = kind === 'public' ? [P.tuerkis, P.gold] : kind === 'shop' ? [P.koralle, P.weiss] : kind === 'fun' ? [P.nPink, P.gelb] : kind === 'farm' ? [P.gruen, P.gelb] : [P.zGruen, P.creme];
  if (base === 'busstop') { const dh = [0, 0, 2.5, 5, 8][lv] * 0.5;   // Fahrplan-Tafel, Seitenwand aus Glas, Mülleimer, Uhr
    m.tube([1.6, 12.6, 0], [1.6, 12.6, 7], 0.3, o => { o.c = P.blechD; }); bitmap(m, 'y', 12.8, 0.4, 3.4, ['WWWW', 'WbbW', 'WWWW', 'WbbW', 'WWWW'], { W: P.weiss, b: P.blau }, 0.8, 0.3);
    m.wallX(13.6, 4.6, 9.6, 2, 11 + dh, (o, u, vv) => { const e = u < 0.5 || u > 4.5 || vv < 0.5 || (vv % 4.5) < 0.4; o.c = e ? P.blechD : P.glasT; if (!e) { o.sp = 0.9; o.e = E(P.kalt, 0.2); } });
    if (lv >= 3) bin(m, 11.6, 12, P.zGruen);
    if (lv >= 4) { m.tube([4.6, 12.8, 0], [4.6, 12.8, 13], 0.35, o => { o.c = P.anthr; }); clock(m, 'y', 13.1, 4.6, 14.6, 2.3); } }
  if (base === 'kiosk' || base === 'snack') { const dh = [0, 0, 2.5, 5, 8][lv], zc = STRETCH[base][4]; awning(m, 'y', 13.7, 0.6, 15.4, zc + dh + 0.5, 2 + lv * 0.4, 1.4, base === 'kiosk' ? P.tuerkis : P.rot, P.weiss, 2); }   // Vordach wächst mit
  // Stufe 2: Blumensaum an der vorderen Grundstückskante (Eingang bleibt frei) und an der rechten Kante, dazu Kübel auf freien Plätzen
  const bloom = (x, y, k) => { for (const [ax, ay, az, g] of [[0, 0, 1.6, 0], [0.5, 0, 1.2, 0], [0, 0.5, 0.8, 1], [0.5, 0.5, 0.4, 1]]) { const o = m.reset(); o.c = g ? P.laub : pick(sd + k, [P.rot, P.gelb, P.weiss, P.rosa, P.koralle, P.flieder]); o.bias = 0.2; m.put(x + ax, y + ay, az, 0, 0.4, 1); } };
  for (let x = 2.2, k = 0; x < W - 1.6; x += lv >= 4 ? 1.8 : 2.6, k++) if (Math.abs(x - dxp) > 3.4) bloom(x, H - 0.5, k);
  if (lv >= 3) for (let y = 2.4, k = 0; y < H - 1.6; y += lv >= 4 ? 1.8 : 2.6, k++) bloom(W - 0.5, y, k + 3);
  if ((q = nx())) tub(m, q[0], q[1], sd); if ((q = nx())) tub(m, q[0], q[1], sd + 2);
  // Stufe 3: Kugellämpchen an den vorderen Ecken; Läden/Höfe/Plätze: bunte Lichterkette über der Vorderkante
  if (lv >= 3) { const h = cozy ? 5.4 : 8.4; post(m, 0.9, H - 0.7, h, 1); post(m, W - 0.7, H - 0.7, h, 1); if (!cozy) chain(m, [0.9, H - 0.7], [W - 0.7, H - 0.7], h - 0.2, 1.6, sd);
    if ((q = nx())) { if (kind === 'farm') crate(m, q[0] - 1.6, q[1] - 1.4, 0, 3.2, 2.8, 2.2, P.holzH, [P.rot, P.gruen, P.gelb]); else if (kind === 'quiet' || kind === 'public') bench(m, q[0] - 3, q[1] - 1, 'x', P.zGruen); else parasol(m, q[0], q[1], pick(sd, [P.koralle, P.tuerkis, P.senf, P.rosaD])); } }
  // Stufe 4: Fahne (bzw. goldene Wetterfahne) auf dem höchsten Punkt, zweite Lichterkette an der rechten Kante, mehr Grün
  if (lv >= 4) { const R = STRETCH[base]; let [hx, hy, hz] = sp.hi; if (R && hx >= R[0] && hx <= R[2] && hy >= R[1] && hy <= R[3] && hz > R[4]) hz += 8 * (R[5] || 1); if (!cozy) { post(m, W - 0.7, 0.9, 8.4, 1); chain(m, [W - 0.7, H - 0.7], [W - 0.7, 0.9], 8.2, 1.6, sd + 1); }
    if (hz > 6 && hz < 56) { m.tube([hx, hy, hz], [hx, hy, hz + (cozy ? 5 : 10)], 0.3, o => { o.c = cozy ? P.gold : P.weiss; o.sp = 0.6; o.sh = 40; }); m.ell(hx, hy, hz + (cozy ? 5.4 : 10.4), 0.75, 0.75, 0.75, o => { o.c = P.gold; o.sp = 1; o.sh = 60; });
      if (cozy) { m.tube([hx - 2, hy, hz + 3.4], [hx + 2, hy, hz + 3.4], 0.25, o => { o.c = P.gold; o.sp = 0.8; }); bitmap(m, 'y', hy + 0.1, hx + 0.4, hz + 3.8, ['G  ', 'GG ', 'GGG'], { G: P.gold }, 0.6, 0.2); }
      else bitmap(m, 'y', hy + 0.1, hx + 0.3, hz + 5.6, ['AAAAAA ', 'AABBAAA', 'AABBAAA', 'AAAAAA '], { A: fc[0], B: fc[1] }, 0.9, 0.2); }
    if ((q = nx())) { if (cozy) tree(m, q[0], q[1], 0.5, P.laub, P.laub2, P.laubH, 1400 + sd); else tub(m, q[0], q[1], sd + 4); } if ((q = nx())) tub(m, q[0], q[1], sd + 5); }
}
// Hauptkörper je Gebäude [x0, y0, x1, y1, Schnitthöhe]: wird je Stufe aufgestockt (2: +2,5 · 3: +5 mit Fensterband · 4: +8 mit hohem Fensterband)
const STRETCH = { bungalow: [0, 2, 32, 30.5, 11.5], rowhouse: [0, 1.5, 32, 11.6, 11.5], farm: [3.5, 7, 24.5, 21.5, 10.5], henhouse: [3.5, 7, 20.5, 23, 7], farmshop: [1.5, 1.5, 36.5, 15.5, 11], kiosk: [0, 0, 16, 13.6, 8.5], general: [1.5, 1.5, 32, 13.4, 11.5], wholesale: [3.5, 3.5, 62.5, 33.5, 11],
  snack: [0, 0, 16, 13.6, 8], cafe: [1.5, 0, 32, 11.6, 11.5], inn: [1.5, 3.5, 28.5, 22.4, 12], diy: [1.5, 1.5, 31.5, 21.5, 11], laundry: [1.5, 1.5, 16, 11.6, 11], gas: [1.5, 1.5, 30.5, 11.6, 9], townhall: [3.5, 3.5, 44.5, 38.5, 15.8], busstop: [0, 2, 16, 12.5, 9.5, 0.5] };
for (const base of Object.keys(LVKIND)) for (let lv = 2; lv <= 4; lv++) { const R = STRETCH[base], dh = R ? [0, 0, 2.5, 5, 8][lv] * (R[5] || 1) : 0;
  def(base + lv, DIM[base][0], DIM[base][1], TOPS[base] + dh + (lv === 4 ? 14 : 0), (m, v) => {
    if (R) m.st = { x0: R[0], y0: R[1], x1: R[2], y1: R[3], zc: R[4], dh, busy: 0, trim: mulc(P.weiss, 0.95), fr: P.weiss, g1: GLAS_O, g2: GLAS_U, lit: (k, f) => E(P.warm, hash(k, f ? lv : lv + 9, base.length * 13) < 0.7 ? 1 : 0.25) };
    FN[base](m, v); m.st = null;
    if (R) for (const arr of [m.smoke, m.steam, m.fogE]) for (const q of arr) if (q[0] >= R[0] && q[0] <= R[2] && q[1] >= R[1] && q[1] <= R[3] && q[2] > R[4]) q[2] += dh;
    if (R) for (const l of m.lights) if (l.X >= R[0] && l.X <= R[2] && l.Y >= R[1] && l.Y <= R[3] && l.Z > R[4]) l.Z += dh;
    const d = m.door, sg = m.sign; lvExtras(m, base, v, lv); m.door = d; m.sign = sg; }); }
const ALIAS = { wohnwagen: 'caravan', trailer: 'caravan', huette: 'cabin', holzhuette: 'cabin', hut: 'cabin', reihenhaus: 'rowhouse', row: 'rowhouse', hof: 'farm', bauernhof: 'farm', kleinerhof: 'farm', smallfarm: 'farm', feld: 'field', huehnerhof: 'henhouse', hens: 'henhouse', chicken: 'henhouse', coop: 'henhouse',
  gemischtwaren: 'general', store: 'general', shop: 'general', baeckerei: 'bakery', videothek: 'video', videostore: 'video', imbiss: 'snack', imbissbude: 'snack', wirtshaus: 'inn', pub: 'inn', tavern: 'inn', spielhalle: 'arcade', tankstelle: 'gas', gasstation: 'gas', waschsalon: 'laundry', laundromat: 'laundry',
  rathaus: 'townhall', cityhall: 'townhall', friedhof: 'cemetery', graveyard: 'cemetery', polizei: 'police', polizei2: 'station', polizeiwache: 'station', arzt2: 'medhouse', aerztehaus: 'medhouse', siedlung: 'estate', siedlungshaus: 'estate', arzt: 'clinic', arztpraxis: 'clinic', doctor: 'clinic', saegewerk: 'sawmill', grossmarkt: 'wholesale', market: 'wholesale', landmaschinen: 'farmshop', tractors: 'farmshop', dealer: 'farmshop', farmdealer: 'farmshop', laterne: 'slamp', bushalt: 'busstop', haltestelle: 'busstop', streetlamp: 'slamp', telefon: 'phone', baum: 'tree', bank: 'bench', muell: 'trash' };
const rid = id => BUILD[id] ? id : (ALIAS[id] || id);
const NEW_IDS = ['caravan', 'cabin', 'bungalow', 'rowhouse', 'farm', 'field', 'henhouse', 'kiosk', 'general', 'bakery', 'video', 'snack', 'cafe', 'inn', 'arcade', 'minigolf', 'gas', 'laundry', 'townhall', 'park', 'cemetery', 'police', 'clinic', 'estate', 'station', 'medhouse', 'sawmill', 'wholesale', 'farmshop'];
const DECO_IDS = ['tree', 'bench', 'phone', 'slamp', 'trash', 'hedge', 'busstop', 'fountain'];
const cache = {};
/* 36-GRAFIK: Sonnen-Kennung. Steht die Sonne für ein Foto anders (lange Schatten), bekommen die Modelle eine Kennung „art~abend“ (gleiches Bild, eigener Eintrag) –
   die feine Ebene rechnet ihre Bilder dann unter dieser Kennung neu und findet nach dem Foto die alten unverändert wieder. */
let SONNE_TAG = ''; const ohneTag = kind => { const q = typeof kind === 'string' ? kind.indexOf('~') : -1; return q < 0 ? kind : kind.slice(0, q); };
function model(kind, v, rot) { { const q = typeof kind === 'string' ? kind.indexOf('~') : -1, tag = q >= 0 ? kind.slice(q) : SONNE_TAG; if (tag) { const b = model0(q >= 0 ? kind.slice(0, q) : kind, v, rot), k2 = b._k.join(':') + tag; return cache[k2] || (cache[k2] = Object.assign({}, b, { _k: [b._k[0] + tag, b._k[1], b._k[2]] })); } } return model0(kind, v, rot); }
function model0(kind, v, rot) { kind = rid(kind); if (!BUILD[kind] && self.NAT73) NAT73.anmelden(kind); /* 73-NATUR: Schilder, Absteckband */ rot = (rot | 0) & 3; const k = kind + ':' + (v || 0) + (rot ? ':r' + rot : ''); if (!cache[k]) { cache[k] = BUILD[kind] ? BUILD[kind](v || 0, rot) : BUILD.rock(0); if (!cache[k]._k) cache[k]._k = [BUILD[kind] ? kind : 'rock', BUILD[kind] ? v || 0 : 0, BUILD[kind] ? rot : 0]; /* NAH: Kennung für das feine Bild */ } return cache[k]; }
function modelK(kind, v, rot, K) { if (!BUILD[kind] && self.NAT73) NAT73.anmelden(ohneTag(kind)); /* 73-NATUR */ const f = BUILD[rid(ohneTag(kind))]; if (!f) return null; MK = K || 2; try { return f(v || 0, (rot | 0) & 3); } finally { MK = 1; } }   // NAH: dasselbe Modell K× so fein (nicht zwischengespeichert – das macht js/nahdetail.js)

const L_AMBD = lin('#98a6b6'), L_AMBN = lin('#3a4c78'), L_NOON = lin('#fff3e0'), L_MOON = lin('#7d93c8');
function envOf(night) { const d = 1 - (night || 0), sunI = 0.34 + d * 1.75; return { amb: mixc(L_AMBN, L_AMBD, d).map(x => x * (0.85 + d * 0.1)), sun: mixc(L_MOON, L_NOON, Math.min(1, d * 1.3)).map(x => x * sunI), lamp: 0.07 + (night || 0) * 1.05, emiK: 0.32 + (night || 0) * 0.9, exp: 1.2 + (night || 0) * 0.55, sunI }; }
const TM = (x, ex) => 255 * Math.pow(1 - Math.exp(-x * ex), 1 / 2.2);
function shadePx(d, o, a, n, e, sp, X, Y, Z, Ls, env) {
  const nl = Math.max(0, n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]), sk = 0.62 + 0.38 * Math.max(0, n[2]);
  let lr = env.amb[0] * sk + env.sun[0] * nl, lg = env.amb[1] * sk + env.sun[1] * nl, lb = env.amb[2] * sk + env.sun[2] * nl, hs = 0;
  for (let k = 0; k < Ls.length; k++) { const L = Ls[k], dx = L.X - X, dy = L.Y - Y, dz = L.Z - Z, dist = Math.hypot(dx, dy, dz); if (dist > L.r || dist < 0.01) continue; const q = (n[0] * dx + n[1] * dy + n[2] * dz) / dist; if (q <= 0) continue; const att = (1 - dist / L.r) ** 2 / (1 + dist * dist / (L.r * L.r * 0.1)) * env.lamp * 2.4; lr += L.c[0] * q * att; lg += L.c[1] * q * att; lb += L.c[2] * q * att; hs += att * q; }
  const hl = sp * (Math.pow(nl, 12) * env.sunI * 0.5 + hs * 0.3);
  d[o] = TM(a[0] * lr + e[0] * env.emiK + hl, env.exp); d[o + 1] = TM(a[1] * lg + e[1] * env.emiK + hl, env.exp); d[o + 2] = TM(a[2] * lb + e[2] * env.emiK + hl, env.exp); d[o + 3] = 255;
}
// Szene: Boden + Modelle, beleuchtet. opt = { tw, th, terr(i,j), items:[{ id|spr, v, tx, ty }], night, top, ground }
function scene(opt) {
  const tw = opt.tw, th = opt.th, top = opt.top === undefined ? 90 : opt.top, W = (tw + th) * 16 + 8, H = (tw + th) * 8 + top + 8, ox = th * 16 + 4, oy = top, N = W * H;
  const alb = new Float32Array(N * 3), nrm = new Float32Array(N * 3), emi = new Float32Array(N * 3), dep = new Float32Array(N).fill(-1e9), spc = new Float32Array(N), ok = new Uint8Array(N);
  const terr = opt.terr || (() => 0), Ls = [];
  if (opt.ground !== false) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const sx = x - ox, sy = y - oy, X = sy + sx / 2, Y = sy - sx / 2; if (X < 0 || Y < 0 || X >= tw * 16 || Y >= th * 16) continue; const g = ground2(X, Y, x, y, terr), i = y * W + x, j = i * 3; alb[j] = g.c[0]; alb[j + 1] = g.c[1]; alb[j + 2] = g.c[2]; nrm[j + 2] = 1; spc[i] = g.sp; ok[i] = 1; }
  for (const it of opt.items || []) {
    const S = it.spr || model(it.id, it.v), bx = ox + (it.tx - it.ty) * 16 - S.ax, by = oy + (it.tx + it.ty) * 8 - S.ay, dd = (it.tx + it.ty) * 16;
    for (let y = 0; y < S.h; y++) { const Yp = by + y; if (Yp < 0 || Yp >= H) continue; for (let x = 0; x < S.w; x++) { const k = y * S.w + x; if (S.dep[k] < -1e8) continue; const Xp = bx + x; if (Xp < 0 || Xp >= W) continue; const i = Yp * W + Xp, D = S.dep[k] + dd; if (ok[i] === 2 && D < dep[i]) continue; dep[i] = D; ok[i] = 2; spc[i] = S.sp[k]; for (let c = 0; c < 3; c++) { alb[i * 3 + c] = S.alb[k * 3 + c]; nrm[i * 3 + c] = S.nrm[k * 3 + c]; emi[i * 3 + c] = S.emi[k * 3 + c]; } } }
    for (const l of S.lights) Ls.push({ X: it.tx * 16 + l.X, Y: it.ty * 16 + l.Y, Z: l.Z, r: l.r, c: l.c });
  }
  const c = cv(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data, env = envOf(opt.night);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!ok[i]) continue; const sx = x - ox, sy = y - oy; let X, Y, Z; if (ok[i] === 1) { X = sy + sx / 2; Y = sy - sx / 2; Z = 0; } else { const s = (dep[i] + sy) / 1.5; Z = dep[i] - s; X = (s + sx) / 2; Y = (s - sx) / 2; } const j = i * 3; shadePx(d, i * 4, [alb[j], alb[j + 1], alb[j + 2]], [nrm[j], nrm[j + 1], nrm[j + 2]], [emi[j], emi[j + 1], emi[j + 2]], spc[i], X, Y, Z, Ls, env); }
  g.putImageData(im, 0, 0); return c;
}
// einzelnes Modell beleuchtet (ohne Boden), eng zugeschnitten
function litSprite(S, night) {
  const c = cv(S.w, S.h), g = c.getContext('2d'), im = g.createImageData(S.w, S.h), d = im.data, env = envOf(night);
  for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) { const k = y * S.w + x; if (S.dep[k] < -1e8) continue; const sx = x - S.ax, sy = y - S.ay, s = (S.dep[k] + sy) / 1.5, Z = S.dep[k] - s, j = k * 3; shadePx(d, k * 4, [S.alb[j], S.alb[j + 1], S.alb[j + 2]], [S.nrm[j], S.nrm[j + 1], S.nrm[j + 2]], [S.emi[j], S.emi[j + 1], S.emi[j + 2]], S.sp[k], (s + sx) / 2, (s - sx) / 2, Z, S.lights, env); }
  g.putImageData(im, 0, 0); return c;
}
const ROADK = { dirt: 3, road_dirt: 3, street: 4, road_street: 4, road: 4, crossing: 5, road_crossing: 5, road_cross: 5, zebra: 5, cobble: 1, road_cobble: 1 };
// Straßen-Kachel als Bild-Daten; mask: Bit 0 Nord (−Y), 1 Ost (+X), 2 Süd (+Y), 3 West (−X)
function road(kind, mask) {
  const code = ROADK[kind] === undefined ? 4 : ROADK[kind], k = 'road:' + code + ':' + (mask & 15); if (cache[k]) return cache[k];
  const nb = code === 5 ? 4 : code, terr = (i, j) => (i === 0 && j === 0) ? code : (j === -1 && i === 0 && (mask & 1)) || (i === 1 && j === 0 && (mask & 2)) || (j === 1 && i === 0 && (mask & 4)) || (i === -1 && j === 0 && (mask & 8)) ? nb : 0;
  const w = 32, h = 17, n = w * h, S = { w, h, ax: 16, ay: 0, fw: 1, fh: 1, alb: new Float32Array(n * 3), nrm: new Float32Array(n * 3), emi: new Float32Array(n * 3), dep: new Float32Array(n).fill(-1e9), sp: new Float32Array(n), sh: new Float32Array(n), wet: new Float32Array(n), lights: [], smoke: [], steam: [], fogE: [], kind, mask: mask & 15, terr: code };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const sx = x - 16 + 0.5, sy = y + 0.25, X = sy + sx / 2, Y = sy - sx / 2; if (X < 0 || Y < 0 || X >= 16 || Y >= 16) continue; const g = ground2(X, Y, x, y, terr), i = y * w + x; S.alb[i * 3] = g.c[0]; S.alb[i * 3 + 1] = g.c[1]; S.alb[i * 3 + 2] = g.c[2]; S.nrm[i * 3 + 2] = 1; S.dep[i] = X + Y; S.sp[i] = g.sp; S.sh[i] = g.sh; S.wet[i] = g.wet; }
  return cache[k] = S;
}
const thumbs2 = {};
function thumb2(id, v, night) {
  const key = id + ':' + (v || 0) + ':' + (night ? 1 : 0); if (thumbs2[key]) return thumbs2[key];
  let c;
  if (ROADK[id] !== undefined) { const code = ROADK[id], nb = code === 5 ? 4 : code; c = scene({ tw: 3, th: 1, top: 4, terr: (i, j) => j === 0 && i >= 0 && i < 3 ? (i === 1 ? code : nb) : 0, night }); }
  else c = litSprite(model(id, v), night ? 1 : 0);
  return thumbs2[key] = c;
}
window.ART2 = {
  ids: NEW_IDS.slice(), deco: DECO_IDS.slice(), dim: id => DIM[rid(id)] || [1, 1], has: id => !!BUILD[rid(id)], alias: ALIAS, variants: 4,
  building(id, variant) { return model(id, (variant | 0) & 3); },
  road, roadCode: k => ROADK[k], thumb: thumb2, lit: litSprite, scene, palette: P,
};
window.WART = { RUHE,
  lin, clamp, hash, vnoise, fbm, mixc, mulc, C, P, SUN, STR36, cv, ground: ground2, groundK, bodenKorn, groundOld: ground0, model, modelK, sonneTag: t => { SONNE_TAG = t || ''; }, cached: (kind, v, rot) => { kind = rid(ohneTag(kind)); rot = (rot | 0) & 3; return !!cache[kind + ':' + (v || 0) + (rot ? ':r' + rot : '')]; },   /* TEMPO: Modell schon gebaut? (ohne zu bauen) */ put: (kind, v, rot, S) => { kind = rid(kind); rot = (rot | 0) & 3; if (!BUILD[kind] || !S || !S.alb) return false; const k = kind + ':' + (v || 0) + (rot ? ':r' + rot : ''); if (!cache[k]) { S._k = [kind, v || 0, rot]; cache[k] = S; } return true; },   /* TEMPO: fertiges Modell aus dem Bau-Thread (js/hdworker.js) übernehmen */ /* NAH */
  figPx: FIG47,   /* 47-MASS */
  has: k => !!BUILD[rid(k)],
  vergiss: kind => { kind = rid(kind); let n = 0; for (const k in cache) if (k === kind || k.startsWith(kind + ':') || k.startsWith(kind + '~')) { delete cache[k]; n++; } return n; },   /* 47-MASS: schon gebaute Bilder eines neu festgelegten Modells verwerfen (js/art-mass47.js lädt nach dem Spielstart) */
  icon: { hungry: icon('hungry'), tired: icon('tired'), hurt: icon('hurt'), angry: icon('angry'), happy: icon('happy'), zz: icon('zz') },
};
// K2 – Bau-Werkzeug für js/art-k2.js (Sternwarte, Alter Bahnsteig): nur Weitergabe, ändert nichts
window.WART.K2 = { ids: () => Object.keys(BUILD), hd: HDX, def, Model, P, C, E, lin, mulc, mixc, hash, fbm, vary, pick, mFlat, gnd, gBeton, disc, bench, lampGlobe, windowY, windowX, doorY, stoneBlocks, planks, slate, Q, win };
window.WART.K2.schild = { aus: SCHILD_HD_AUS, hinten: (m, f, pl, a0, w, z0, h) => schildHinten(m, f, pl, a0, w, z0, h, 1) };   // SCHILD: HD-Dateien melden Modelle, deren Rückseiten-Schild sie selbst zeichnen
window.WART.K2.B2 = { FN, DIM, TOPS, back: f => { backDeco = f(backDeco); } };   // HD-B2: Haken für js/art-hd-b.js (Gebäude nachträglich verfeinern, Rückseiten in HD)
})();
