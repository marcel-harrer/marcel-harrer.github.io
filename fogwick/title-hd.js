// Fogwick – Titelbild in HD (37-TITEL): gleiche Szene wie title.js, aber mit feinen Punkten neu gezeichnet.
// Stadt, Wald und Sternwarte sind ein gebackenes Foto der echten Spielgrafik (feine Ebene, img/titel/quer_*.webp und hoch_*.webp, siehe titel-werkzeug/).
(function () {
'use strict';
const MH = window.MH, U = MH.u, { clamp, lerp, smooth, hash, fbm, cv, hex, bay, glow, tint, mix, tick } = U, PH = MH.PH;
const SEQ = ['dusk', 'night', 'dawn', 'day'], NUM = ['fogK', 'star', 'fly', 'lampK', 'pnight'], VER = '62c';
// 62-TITEL: das ganze Bild ist EIN Foto der echten Spielgrafik (Stadt, Wald, Sternwarte), dahinter nur Himmel. Ausschnitt quer und hoch aus demselben Foto; x, y = Lage im großen Foto (1700×1140).
const FOTOS = { quer: { x: 80, y: 125, w: 1540, h: 590 }, hoch: { x: 590, y: 125, w: 690, h: 1015 } }, PLATZ = 515;   /* PLATZ = Zeile des Marktplatzes im großen Foto */
// Feld (u, v) der Spielkarte → Punkt im großen Foto (Straße A: v 28…29, Straße B: u 40…41, Kreuzung 40/28)
const ipx = (u, v) => [460 + 32 * (u - v), 16 * (u + v) - 525], SMOKE = [[893, 384], [940, 356], [712, 371], [780, 386]];
// Rand unten und seitlich: ruhig dunkler, damit die Knöpfe lesbar sind
const RAND = { dusk: [20, 14, 38], night: [4, 8, 24], dawn: [30, 28, 48], day: [16, 46, 34] };
// Stufen mit feinem Raster nur an der Naht: v → ganze Stufe
const stepQ = (v, x, y, seam) => { const k = Math.floor(v), fr = v - k, s = seam || 0.3; return fr > 1 - s && bay(x, y) < (fr - (1 - s)) / s ? k + 1 : k; };

// ---------- Aufteilung ----------
function layout(W, H) {
  const portrait = H > W * 1.1, f = clamp(Math.min(W, H) / 210, 1.5, 3.05), L = { W, H, portrait, f }, R = v => Math.round(v * f); L.R = R; L.g = f * (portrait ? 1.12 : 1.36);
  L.hy = Math.round(H * (portrait ? 0.365 : 0.36));                                   /* Maß für den Schriftzug (logo.js) */
  L.tcy = portrait ? Math.max(Math.round(H * 0.53), Math.min(545, H - 150)) : Math.max(Math.round(H * 0.7), Math.min(280, H - 28));   /* Bildzeile des Marktplatzes */
  L.tcx = portrait ? 930 : 850; L.hz = L.tcy - 268;                                   /* hz = hier geht der Wald in den Himmel über */
  L.foto = portrait ? 'hoch' : 'quer'; const F = L.F = FOTOS[L.foto]; L.P = clamp(Math.min(R(portrait ? 12 : 16), F.w - W), 0, 60);   /* so weit wandert der Blick */
  L.fx = F.x - L.tcx + Math.round(W / 2) + Math.round(L.P / 2); L.fy = L.tcy - (PLATZ - F.y);
  L.rand = portrait ? 128 : 46;                                                       /* Höhe der Abdunklung unten */
  L.sun = { x: Math.round(W * (portrait ? 0.24 : 0.17)), y: L.hz - R(4) };
  return L;
}

// ---------- Himmel: ruhige Bänder, Sonne/Mond mit Lichtringen ----------
function buildSky(L, p, k) {
  const R = L.R, w = L.W, h = clamp(L.hz + 90, 40, L.H), c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), D = im.data, S = p.sky.slice(0, k === 'day' ? 5 : k === 'night' ? 4 : 5).map(hex).concat([p.haze, p.haze]), n = S.length - 1, NB = n * 4, hz = Math.max(30, L.hz + 26);
  const sun = k === 'dusk' || k === 'dawn' ? hex(p.orb.c) : null, G1 = sun && hex(p.orb.g1), ox = k === 'dawn' ? w - L.sun.x : L.sun.x, oy = L.sun.y;   /* Sonne nur als Schein im Dunst, ohne Scheibe; nachts Mondlicht ebenso */
  const col = sun ? mix(G1, sun, 0.3) : k === 'night' ? [150, 176, 226] : [255, 252, 232], str = sun ? 0.72 : k === 'night' ? 0.4 : 0.3, rad = R(sun ? 92 : 80);
  for (let y = 0; y < h; y++) { const tv = clamp(Math.pow(clamp(y / hz, 0, 1), 0.9), 0, 1) * NB; for (let x = 0; x < w; x++) {
    const b = clamp(stepQ(tv + 0.4 * Math.sin(x / R(60) + 1.3), x, y, 0.5), 0, NB) / 4, q = Math.min(n - 1, Math.floor(b)); let c0 = mix(S[q], S[q + 1], b - q);
    const d = Math.hypot((x - ox) * 0.72, y - oy) / rad; if (d < 1) c0 = mix(c0, col, str * stepQ(Math.pow(1 - d, 1.5) * 9, x, y, 0.55) / 9);
    const j = (y * w + x) * 4; D[j] = c0[0]; D[j + 1] = c0[1]; D[j + 2] = c0[2]; D[j + 3] = 255;
  } }
  g.putImageData(im, 0, 0); return c;
}

// ---------- Nebel: dünne Schwaden (Maske, in x kachelbar) ----------
function buildFog(L, seed, hh, o) {
  const TW = 512, h = L.R(hh), c = cv(TW, h), g = c.getContext('2d'), im = g.createImageData(TW, h), D = im.data, sy = L.f * o.sy, lv = o.lv || 3;
  for (let y = 0; y < h; y++) { const pr = o.profile(y / (h - 1)); for (let x = 0; x < TW; x++) {
    const n = fbm(x / 128, y / sy, seed, 3, 4) * 0.8 + fbm(x / 32 + 3, y / (sy * 0.6), seed + 5, 2, 16) * 0.2;
    const a = clamp(stepQ(smooth((n - o.thr) * o.gain) * pr * lv, x, y, 0.45) / lv, 0, 1), j = (y * TW + x) * 4; D[j] = D[j + 1] = D[j + 2] = 255; D[j + 3] = a * 255;
  } }
  g.putImageData(im, 0, 0); return c;
}

// ---------- Foto der Spielstadt mit ruhig dunklerem Rand ----------
const imgs = {}, imgsOk = {}, datei = (L, k) => 'img/titel/' + L.foto + '_' + k + (k === 'A' || k === 'B' ? '.png' : '.webp');
function loadImg(L, k) { const u = datei(L, k); return imgs[u] || (imgs[u] = new Promise((res, rej) => { const i = new Image(); i.onload = () => { imgsOk[k] = 1; (i.decode ? i.decode().then(() => res(i), () => res(i)) : res(i)); }; i.onerror = () => { delete imgs[u]; rej(new Error('Titelbild fehlt: ' + u)); }; i.src = u + '?v=' + VER; })); }
function buildFoto(L, img, k) {
  const F = L.F, R = L.R, c = cv(F.w, Math.max(1, Math.min(F.h, L.H - L.fy))), g = c.getContext('2d'), h = c.height; g.drawImage(img, 0, 0);
  const u = L.H - L.fy, d0 = u - R(L.rand), dh = u - d0, C = RAND[k], v = cv(64, h), q = v.getContext('2d'), im = q.createImageData(64, h), D = im.data;   /* Kachel 64 breit: der Verlauf hängt nur von der Zeile ab */
  for (let y = Math.max(0, d0); y < h; y++) { const t = clamp((y - d0) / dh, 0, 1); for (let x = 0; x < 64; x++) { const a = stepQ(smooth(t) * 0.9 * 24, x, y, 0.7) / 24, j = (y * 64 + x) * 4; D[j] = C[0]; D[j + 1] = C[1]; D[j + 2] = C[2]; D[j + 3] = a * 255; } }
  q.putImageData(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = g.createPattern(v, 'repeat-x'); g.fillRect(0, 0, F.w, h); return c;
}

// ---------- Fahrzeuge (Iso-Quader, fein gerastert), Leute, Geist ----------
function boxCar(alongX, front, night, o) {
  const s = 4, hx = alongX ? o.len : o.wid, hyy = alongX ? o.wid : o.len, Z1 = o.Z, w = 26 * s, h = 20 * s, ax = 13, ay = 13, c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), D = im.data;
  const body = o.body, stripe = o.stripe || body, glass = night ? [255, 226, 140] : [104, 168, 190], dark = [40, 34, 34], roof = o.roof;
  const put = (x, y, col, k, emi) => { const j = (y * w + x) * 4, n = night && !emi ? [0.34 * k, 0.4 * k, 0.6 * k] : [k, k, k]; D[j] = clamp(col[0] * n[0], 0, 255); D[j + 1] = clamp(col[1] * n[1], 0, 255); D[j + 2] = clamp(col[2] * n[2], 0, 255); D[j + 3] = 255; };
  const side = (a, half, Z, k, x, y) => { const z = Z / Z1, wh = Math.abs(Math.abs(a) - half * 0.6);
    if (z < 0.1) { if (wh < 1.0) put(x, y, dark, 1); return; }
    if (z < 0.3 && wh < 1.2) return put(x, y, Math.hypot(wh, (z - 0.1) * Z1) < 0.45 ? [150, 150, 150] : dark, 1);
    if (o.bus ? (z > 0.55 && z < 0.87 && Math.abs(a) < half - 0.5 && ((a + half) % 2.2) > 0.5) : (z > 0.56 && z < 0.9 && Math.abs(a) < half * 0.62 && Math.abs(a - 0.2) > 0.16)) return put(x, y, glass, night ? 1 : k, night);
    if (!o.bus && z > 0.56 && Math.abs(a) > half * 0.7) return;   /* Auto: Haube und Heck sind niedriger */
    if (z > 0.33 && z < 0.5) return put(x, y, stripe, k);
    put(x, y, body, z > 0.5 && z < 0.56 ? k * 0.86 : k); };
  const end = (a, half, Z, k, x, y) => { const z = Z / Z1; if (z < 0.1) return; if (!o.bus && z > 0.56) return;
    if (front) { if (o.bus && z > 0.54 && z < 0.87 && Math.abs(a) < half - 0.3) return put(x, y, glass, night ? 0.9 : k * 1.1, night); if (z > 0.17 && z < 0.37 && Math.abs(a) > half - 1.1) return put(x, y, [255, 248, 200], 1, true); if (o.bus && z > 0.88) return put(x, y, [255, 190, 70], 1, true); }
    else { if (o.bus && z > 0.6 && z < 0.85 && Math.abs(a) < half - 0.6) return put(x, y, glass, night ? 0.7 : k, night); if (z > 0.19 && z < 0.39 && Math.abs(a) > half - 1) return put(x, y, [255, 70, 60], 1, true); }
    if (z > 0.33 && z < 0.5) return put(x, y, stripe, k);
    put(x, y, body, k); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = (x + 0.5) / s - ax, sy = (y + 0.5) / s - ay, t = 2 * (sy + Z1), X = (t + sx) / 2, Y = (t - sx) / 2;
    if (!o.bus) { const cabL = o.len * 0.62, tc = 2 * (sy + Z1), Xc = (tc + sx) / 2, Yc = (tc - sx) / 2, al = alongX ? Xc : Yc, ac = alongX ? Yc : Xc; if (Math.abs(al) <= cabL && Math.abs(ac) <= o.wid) { put(x, y, Math.min(cabL - Math.abs(al), o.wid - Math.abs(ac)) < 0.35 ? roof.map(v => v * 0.82) : roof, 1); continue; }
      const th = 2 * (sy + Z1 * 0.56), Xh = (th + sx) / 2, Yh = (th - sx) / 2; if (Math.abs(Xh) <= hx && Math.abs(Yh) <= hyy && Math.abs(alongX ? Xh : Yh) > cabL) { put(x, y, body, 1.06); continue; } }
    else if (Math.abs(X) <= hx && Math.abs(Y) <= hyy) { const e = Math.min(hx - Math.abs(X), hyy - Math.abs(Y)), al = alongX ? X : Y; put(x, y, e < 0.45 ? [214, 196, 160] : (Math.abs(alongX ? Y : X) < 0.9 && Math.abs(Math.abs(al) - 2.6) < 0.9 ? [200, 190, 170] : roof), 1); continue; }
    const Xa = sx + hyy, Za = (Xa + hyy) / 2 - sy;
    if (Math.abs(Xa) <= hx && Za >= 0 && Za <= Z1) { alongX ? side(Xa, hx, Za, 0.86, x, y) : end(Xa, hx, Za, 0.86, x, y); continue; }
    const Yb = hx - sx, Zb = (hx + Yb) / 2 - sy;
    if (Math.abs(Yb) <= hyy && Zb >= 0 && Zb <= Z1) { alongX ? end(Yb, hyy, Zb, 0.7, x, y) : side(Yb, hyy, Zb, 0.7, x, y); }
  }
  g.putImageData(im, 0, 0); return { c, ax: ax * s, ay: ay * s };
}
const BUS = { bus: 1, len: 5.6, wid: 2.3, Z: 5.4, body: [244, 226, 184], stripe: [232, 112, 56], roof: [255, 246, 220] }, CARS = [{ len: 3.5, wid: 1.75, Z: 2.9, body: [196, 64, 56], roof: [226, 96, 84] }, { len: 3.5, wid: 1.75, Z: 2.9, body: [70, 120, 168], roof: [104, 152, 196] }, { len: 3.7, wid: 1.8, Z: 3, body: [226, 190, 96], roof: [246, 216, 132] }];
function carSet(o) { const r = {}; for (const ax of [1, 0]) for (const fr of [1, 0]) r[ax + '' + fr] = { d: boxCar(!!ax, !!fr, false, o), n: boxCar(!!ax, !!fr, true, o) }; return r; }
function ghostSprite(blink) {
  const w = 26, h = 32, c = cv(w, h), g = c.getContext('2d'), P = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); }, ins = (x, y) => { const dx = x - 12.5; if (y < 13) return Math.hypot(dx, (y - 13) * 1.02) < 12.2; if (y > 29.5) return false; return Math.abs(dx) < 12.2 && y < 26.5 + 3 * Math.abs(Math.sin((x + 0.5) * 0.74)); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!ins(x, y)) continue; const edge = !ins(x - 1, y) || !ins(x + 1, y) || !ins(x, y - 1) || !ins(x, y + 1); P(x, y, edge ? '#8aa0d8' : x > 17 && y > 6 ? '#dfe8fb' : '#f4f8ff'); }
  for (const ex of [7, 15]) { if (blink) { g.fillStyle = '#2a2a4a'; g.fillRect(ex, 13, 4, 1); } else { g.fillStyle = '#2a2a4a'; g.fillRect(ex, 10, 3, 5); g.fillRect(ex + 1, 9, 1, 7); g.fillStyle = '#fff'; g.fillRect(ex, 10, 1, 2); } }
  g.fillStyle = '#ffb0c8'; g.fillRect(11, 17, 3, 2); g.fillRect(4, 16, 2, 1); g.fillRect(20, 16, 2, 1);
  return c;
}

// ---------- Aufbau: erst die Tageszeit des Starts, die anderen danach im Hintergrund ----------
const T = MH.titleHD = { hd: true, ready: false, L: null, lay: {}, force: null, camX: 0, have: {}, busy: {}, lag: 0, times: [], tok: 0, fail: {} };
const LAYS = ['sky', 'foto', 'fogA', 'fogB'];
function freePhase(lay, k) { for (const n of LAYS) { const c = lay[n] && lay[n][k]; if (c) { c.width = c.height = 0; delete lay[n][k]; } } delete T.have[k]; }   /* Leinwand auf 0 = Speicher sofort frei */
async function buildPhase(L, lay, M, k, img, tok) {
  const p = PH[k], o = {}, gone = () => tok !== T.tok;
  o.sky = buildSky(L, p, k); await tick(); if (gone()) return;
  if (img) { o.foto = buildFoto(L, img, k); await tick(); if (gone()) return; }
  o.fogA = tint(M.fogA, p.fog); o.fogB = tint(M.fogB, p.fog);
  for (const n of LAYS) if (o[n]) lay[n][k] = o[n];
  T.have[k] = true;
}
// Tageszeit nachladen und aufbauen (Bild kommt aus dem Browser-Zwischenspeicher, das entpackte Bild wird danach wieder losgelassen)
T.ensure = function (k) {
  if (T.have[k] || T.busy[k] || !T.ready) return; const now = performance.now(); if (T.fail[k] && now - T.fail[k] < 20000) return;
  const tok = T.tok, L = T.L; T.busy[k] = 1;
  loadImg(L, k).then(img => (tok === T.tok ? buildPhase(L, T.lay, T.M, k, img, tok) : null)).catch(e => { T.fail[k] = performance.now(); console.warn(e && e.message); }).then(() => { delete T.busy[k]; delete imgs[datei(L, k)]; });
};
T.build = async function (W, H, onStep) {
  T.ready = false; if (T.lay && T.lay.sky) for (const k of Object.keys(T.have)) freePhase(T.lay, k);
  T.have = {}; T.busy = {}; T.fail = {}; T.perf = null; T.lag = 0; T.last = null; T.first = null; const tok = ++T.tok, L = layout(W, H), R = L.R, lay = { sky: {}, foto: {}, fogA: {}, fogB: {} }, t0 = performance.now(), times = T.times = [], step = async s => { times.push(s + ':' + Math.round(performance.now() - t0)); if (onStep) onStep(s); await tick(); };
  const O = MH.title, f0 = T.force || (O && O.force), first = SEQ.includes(f0) ? f0 : MH.phaseAt(MH.stage.t || 0).a, pre = loadImg(L, first); pre.catch(() => { });
  const M = {}, bell = t => Math.sin(Math.PI * t); M.fogA = buildFog(L, 3, 20, { sy: 5.5, thr: 0.4, gain: 4, profile: bell }); await step(0.3); M.fogB = buildFog(L, 8, 14, { sy: 3.6, thr: 0.5, gain: 5, profile: bell, lv: 4 }); await step(0.5);
  let im = null; try { im = await pre; } catch (e) { console.warn(e && e.message); for (const k of SEQ) { if (im) break; try { im = await loadImg(L, k); T.first = k; } catch (e2) { /* nächste */ } } }
  if (tok !== T.tok) return; const fk = im && T.first && !imgsOk[first] ? T.first : first;
  await buildPhase(L, lay, M, fk, im, tok); if (tok !== T.tok) return; delete imgs[datei(L, fk)];
  await step(0.85);
  lay.gFly = glow(R(3), '#e8ff8a', 1.2); lay.gHead = glow(22, '#ffe9a0', 1.3);
  const Rn = (i, s) => hash(i, s, 91), hs = Math.max(R(20), L.hz - R(14));
  lay.stars = []; for (let i = 0; i < Math.round(W * hs / (170 * L.f)); i++) lay.stars.push({ x: Math.floor(Rn(i, 1) * W), y: Math.floor(Math.pow(Rn(i, 2), 1.5) * hs), p: Rn(i, 3) * 6.28, s: 0.6 + Rn(i, 4) * 2, b: Rn(i, 5) < 0.14 });
  lay.flies = []; for (let i = 0; i < (L.portrait ? 14 : 20); i++) lay.flies.push({ x: Rn(i, 6) * W, y: L.tcy + R(8) + Rn(i, 7) * (H - L.tcy - R(14)), a: 0.2 + Rn(i, 8) * 0.4, b: 0.3 + Rn(i, 9) * 0.5, p: Rn(i, 10) * 6.28, c: 0.7 + Rn(i, 11) * 1.4, r: R(6 + Rn(i, 12) * 14) });
  lay.tmp = cv(104, 80); lay.bus = carSet(BUS); lay.cars = CARS.map(carSet); lay.ghost = [ghostSprite(false), ghostSprite(true)];
  lay.walk = [{ v: 28.04, a: 31, b: 39.6, s: 0.42 }, { v: 28.96, a: 35, b: 46, s: 0.36 }, { u: 40.96, a: 22, b: 27.8, s: 0.4 }, { v: 28.04, a: 41.2, b: 50, s: 0.47 }, { u: 40.04, a: 29.2, b: 37, s: 0.38 }, { v: 28.96, a: 27, b: 34.5, s: 0.44 }, { u: 40.04, a: 20, b: 27.6, s: 0.34 }].map((d, i) => Object.assign({ o: i * 4.7, seed: 11 + i * 7 }, d));
  T.veh = [{ t: -5, k: 'bus', route: 0 }, { t: -11, k: 0, route: 1 }, { t: -19, k: 1, route: 2 }, { t: -30, k: 2, route: 3 }]; T.ghost = { next: 13, t: -1 }; T.shoot = { next: 9, t: -1 }; T.birds = { next: 4, t: -1 };
  T.L = L; T.lay = lay; T.M = M; await step(1);
  T.ready = true;
  T.readyAt = performance.now();
  // Rest im Hintergrund: Masken, Figuren, dann die übrigen Tageszeiten nur in den Zwischenspeicher des Browsers holen (aufgebaut wird erst kurz vor der Überblendung).
  (async () => {
    try { const mk = await Promise.all([loadImg(L, 'A'), loadImg(L, 'B')]); if (tok !== T.tok) return;
      mk.forEach((m, i) => { const c = cv(L.F.w, L.F.h), g = c.getContext('2d'); g.drawImage(m, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), D = d.data; for (let j = 0; j < D.length; j += 4) D[j + 3] = D[j] > 127 ? 255 : 0; g.putImageData(d, 0, 0); lay[i ? 'maskB' : 'maskA'] = c; }); delete imgs[datei(L, 'A')]; delete imgs[datei(L, 'B')]; } catch (e) { console.warn(e && e.message); }
    try { const PA = window.PEOPLEART; if (PA && PA.hires && PA.random) { const FK2 = 2 * (PA.FIG || 0.54); for (const w of lay.walk) { const look = PA.random(w.seed), sp = { f: [], b: [] }, onB = w.u !== undefined;
        for (const [key, dir] of [['f', onB ? FIGDIR.vF : FIGDIR.uF], ['b', onB ? FIGDIR.vB : FIGDIR.uB]]) { for (let fr = 0; fr < 4; fr++) { sp[key].push(shadeFig(PA.hires(look, 'walk', dir, fr, FK2))); await new Promise(r => setTimeout(r, 25)); if (tok !== T.tok) return; } sp[key].idle = shadeFig(PA.hires(look, 'idle', dir, 0, FK2)); }
        w.sp = sp; } } } catch (e) { console.warn('Titel-Figuren:', e && e.message); }
    for (const k of SEQ) { if (k === fk) continue; await new Promise(r => setTimeout(r, 300)); if (tok !== T.tok) return; try { const r = await fetch(datei(L, k) + '?v=' + VER); await r.blob(); } catch (e) { /* dann eben später */ } }
  })();
};
// Spielfigur (PEOPLEART.hires liefert Farbe + Flächenrichtung) mit festem, weichem Licht einfärben
const FIGDIR = { uF: 0, uB: 2, vF: 1, vB: 3 };
function shadeFig(s) { const c = cv(s.w, s.h), g = c.getContext('2d'), id = g.createImageData(s.w, s.h), D = id.data; for (let i = 0, n = s.w * s.h; i < n; i++) { const a = s.a[i]; if (!a) continue; const l = 255 * (0.72 + 0.28 * clamp(-s.nrm[i * 3] * 0.5 - s.nrm[i * 3 + 1] * 0.3 + s.nrm[i * 3 + 2] * 0.8, 0, 1)); D[i * 4] = s.alb[i * 3] * l; D[i * 4 + 1] = s.alb[i * 3 + 1] * l; D[i * 4 + 2] = s.alb[i * 3 + 2] * l; D[i * 4 + 3] = a * 255; } g.putImageData(id, 0, 0); c.ax = s.ax; c.ay = s.ay; return c; }

// ---------- Zeichnen ----------
T.draw = function (g, t, dt, W, H) {
  const L = T.L, lay = T.lay, R = L.R, O = MH.title, f0 = T.force || (O && O.force);
  const want = {}, forced = SEQ.includes(f0); let d;
  if (forced) { d = { a: f0, b: f0, k: 0 }; want[f0] = 1; } else { d = MH.phaseAt(t - T.lag); const s2 = MH.phaseAt(t - T.lag + 7); want[d.a] = want[d.b] = want[s2.a] = want[s2.b] = 1; }
  for (const q in want) if (!T.have[q]) T.ensure(q);
  let ph = d; if (!T.have[d.a] || !T.have[d.b]) { if (!forced) T.lag += dt; const k0 = T.last && T.have[T.last] ? T.last : Object.keys(T.have)[0]; ph = { a: k0, b: k0, k: 0 }; } else T.last = d.k > 0.5 ? d.b : d.a;
  for (const q of Object.keys(T.have)) if (!want[q] && q !== ph.a && q !== ph.b && !T.busy[q]) freePhase(lay, q);   /* nie mehr als zwei Tageszeiten im Speicher */
  const A = PH[ph.a], B = PH[ph.b], k = ph.k, V = {}; for (const n of NUM) V[n] = lerp(A[n], B[n], k);
  T.phase = ph; const reduce = MH.reduceMotion;
  // Flüssig bleiben (nur Geräte mit Finger-Bedienung): läuft das Bild nach dem Laden zweimal 3 s lang unter 38 Bildern je Sekunde, einmal eine Stufe gröber neu aufbauen (und merken)
  { const pf = T.perf || (T.perf = { t0: 0, n: 0, last: 0 }), now = performance.now(); if (!pf.done && !document.hidden && now - T.readyAt > 2500) { if (!pf.t0 || now - pf.last > 400 || Object.keys(T.busy).length) { pf.t0 = now; pf.n = 0; } else if (++pf.n && now - pf.t0 > 3000) { pf.fps = pf.n * 1000 / (now - pf.t0); const slow = pf.fps < 38 && !MH.stage.hdBias && window.matchMedia && matchMedia('(pointer:coarse)').matches; if (slow && !pf.again) { pf.again = 1; pf.t0 = 0; } else pf.done = 1;   /* nur Handy/Tablet, und erst nach zwei schlechten Messungen hintereinander */
      if (slow && pf.done) { MH.stage.hdBias = 1; try { localStorage.setItem('fogwick_titel_grob', String(Date.now())); } catch (e) { /* egal */ } if (MH.stage.onResize) setTimeout(MH.stage.onResize, 0); } } pf.last = now; } }
  const target = (reduce ? 0 : Math.sin(t * 0.045) * 0.62) + ((O && O.ptr) || 0) * 0.38; T.camX += (target - T.camX) * Math.min(1, dt * 2.2);
  const cam = clamp(T.camX * 0.5 + 0.5, 0, 1);
  const X = (lyr, x, y, al) => { g.globalAlpha = al === undefined ? 1 : al; g.drawImage(lyr[ph.a], x, y); if (k > 0) { g.globalAlpha = (al === undefined ? 1 : al) * k; g.drawImage(lyr[ph.b], x, y); } g.globalAlpha = 1; };
  const tile = (lyr, tw, x, y, al) => { x = Math.round(x) % tw; if (x > 0) x -= tw; for (let xx = x; xx < W; xx += tw) { g.globalAlpha = al * (1 - k); g.drawImage(lyr[ph.a], xx, y); if (k > 0) { g.globalAlpha = al * k; g.drawImage(lyr[ph.b], xx, y); } } g.globalAlpha = 1; };
  const fogMul = clamp(V.fogK, 0, 1.6), f = L.f;
  const sh = T.shoot; if (sh.t < 0 && t > sh.next && V.star > 0.8) { sh.t = 0; sh.x = W * (0.15 + 0.6 * hash(Math.floor(t), 1, 5)); sh.y = R(6) + L.hy * 0.25 * hash(Math.floor(t), 2, 5); }
  const fx = L.fx - Math.round(cam * L.P);
  X(lay.sky, 0, 0); if (H > lay.sky[ph.a].height) { g.fillStyle = U.rgb(mix(RAND[ph.a], RAND[ph.b], k)); g.fillRect(0, lay.sky[ph.a].height, W, H - lay.sky[ph.a].height); }
  if (V.star > 0.02) { g.fillStyle = '#fff'; for (const s of lay.stars) { const a = V.star * (0.45 + 0.55 * Math.sin(t * s.s + s.p)) * clamp((L.hz - s.y) / R(26), 0, 1); if (a < 0.08) continue; g.globalAlpha = Math.min(1, a); g.fillRect(s.x, s.y, s.b ? 2 : 1, s.b ? 2 : 1); if (s.b && a > 0.75) { g.globalAlpha = a * 0.5; g.fillRect(s.x - 2, s.y, 6, 2); g.fillRect(s.x, s.y - 2, 2, 6); } } g.globalAlpha = 1; }
  if (sh.t >= 0) { sh.t += dt; const q = sh.t / 0.7; if (q > 1) { sh.t = -1; sh.next = t + 16 + 22 * hash(Math.floor(t), 3, 5); } else { g.fillStyle = '#fff'; for (let i = 0; i < 16; i++) { g.globalAlpha = (1 - q) * (1 - i / 16); g.fillRect(Math.round(sh.x + q * R(46) - i * 2), Math.round(sh.y + q * R(20) - i), i < 4 ? 2 : 1, i < 4 ? 2 : 1); } g.globalAlpha = 1; } }
  // Vögel (morgens und am Tag)
  const bd = T.birds; if (bd.t < 0 && t > bd.next && (ph.a === 'day' || ph.a === 'dawn') && k < 0.3 && !reduce) { bd.t = 0; bd.y = L.hy * (0.3 + 0.3 * hash(Math.floor(t), 4, 5)); bd.dir = hash(Math.floor(t), 5, 5) < 0.5 ? 1 : -1; }
  if (bd.t >= 0) { bd.t += dt; const sp = 15 * f, bx0 = bd.dir > 0 ? -R(14) + bd.t * sp : W + R(14) - bd.t * sp; if (bx0 < -R(40) || bx0 > W + R(40)) { bd.t = -1; bd.next = t + 14 + 12 * hash(Math.floor(t), 6, 5); } else { g.fillStyle = ph.a === 'day' ? '#2c3a4a' : '#4a3a5a'; for (let i = 0; i < 5; i++) { const x = Math.round(bx0 - bd.dir * i * R(7) + (i % 2) * R(2)), y = Math.round(bd.y + i * R(3) * (i % 2 ? 1 : -1) + Math.sin(t * 2 + i) * R(1.5)), w = Math.sin(t * 9 + i * 1.7), up = w > 0.3 ? -1 : w < -0.3 ? 1 : 0; g.fillRect(x - 1, y, 3, 2); for (let q = 1; q <= 4; q++) { const yy = y + Math.round(up * q * 0.8); g.fillRect(x - 1 - q, yy, 1, q < 3 ? 2 : 1); g.fillRect(x + 1 + q, yy, 1, q < 3 ? 2 : 1); } } } }
  tile(lay.fogA, 512, -t * 2.2 * f + 40, L.hz - R(12), 0.5 * fogMul);   /* Schwaden hinter den vorderen Tannenspitzen */
  if (lay.foto[ph.a]) { X(lay.foto, fx, L.fy); drawTown(g, t, dt, fx, L.fy, V, ph); }
  tile(lay.fogB, 512, t * 2 * f + 70 - cam * L.P, L.hz + R(8), 0.2 * fogMul);   /* dünne Schwaden nur über dem Wald, nie über Häusern und Schildern */
  if (V.fly > 0.03) { g.fillStyle = '#f2ffa0'; const gr = (lay.gFly.width - 1) / 2; for (const q of lay.flies) { const x = Math.round(q.x + Math.sin(t * q.a + q.p) * q.r + Math.sin(t * 0.9 + q.p * 2) * R(3) ), y = Math.round(q.y + Math.sin(t * q.b + q.p * 1.7) * q.r * 0.5), bl2 = Math.max(0, Math.sin(t * q.c + q.p)); if (bl2 < 0.15) continue; g.globalAlpha = V.fly * bl2; g.fillRect(x, y, 2, 2); if (bl2 > 0.5) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = V.fly * bl2 * 0.5; g.drawImage(lay.gFly, x - gr, y - gr); g.globalCompositeOperation = 'source-over'; } } g.globalAlpha = 1; }
  if (MH.logo && MH.logo.draw && !T.noLogo) MH.logo.draw(g, t, W, H, L, V);
};

// ---------- Leben in der Stadt: Leute, Bus, Autos, Rauch ----------
// Rauchwölkchen: Form und Licht wie rauchBild() in js/render.js, drei nahe Töne je Tageszeit (Schatten, Mitte, Licht)
const PUFF = { takt: 2.6, life: 7, ton: { dusk: [[150, 122, 134], [172, 142, 146], [198, 166, 158]], night: [[62, 72, 104], [74, 86, 120], [90, 104, 138]], dawn: [[176, 164, 176], [198, 184, 188], [220, 204, 200]], day: [[188, 194, 196], [210, 214, 212], [232, 234, 230]] }, b: {} };
const PBALL = [[[0, 0, 0.78], [0.62, 0.2, 0.52], [-0.6, 0.24, 0.5], [0.16, -0.42, 0.52]], [[0, 0, 0.76], [-0.62, 0.12, 0.54], [0.58, 0.3, 0.46], [-0.2, -0.44, 0.5]], [[0, 0.04, 0.8], [0.56, -0.16, 0.5], [-0.58, 0.26, 0.48], [-0.1, -0.4, 0.48]], [[0, 0, 0.78], [-0.56, -0.14, 0.5], [0.6, 0.24, 0.5], [0.24, 0.34, 0.5]]];
function puffBild(k, form) { const id = k + form; if (PUFF.b[id]) return PUFF.b[id]; const N = 24, G = 15, m = N * 2, c = cv(m, m), x = c.getContext('2d'), im = x.createImageData(m, m), D = im.data, C = PUFF.ton[k], st = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  for (let v = 0; v < m; v++) for (let u = 0; u < m; u++) { let d = -1e9, l = -9; for (const [a, b, q] of PBALL[form]) { const r = q * G, dx = u + 0.5 - N - a * G, dy = (v + 0.5 - N - b * G) * 1.08, e = Math.sqrt(dx * dx + dy * dy), h = (-dx * 0.5 - dy) / r; if (r - e > d) d = r - e; if (e < r + 3 && h > l) l = h; }
    const al = st(-5, 4, d); if (al <= 0) continue; const w0 = 1 - st(-0.5, 0, l), w2 = st(0.25, 0.75, l), o = (v * m + u) * 4; for (let j = 0; j < 3; j++) D[o + j] = C[0][j] * w0 + C[1][j] * (1 - w0 - w2) + C[2][j] * w2; D[o + 3] = 255 * al; }
  x.putImageData(im, 0, 0); return (PUFF.b[id] = c); }
// in halben Punkten fertig verkleinert (rund 20 Größen): beim Zeichnen muss nichts mehr umgerechnet werden
function puffKlein(k, form, n) { const id = k + form + '_' + n; if (PUFF.b[id]) return PUFF.b[id]; const c = cv(n + 2, n + 2), x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(puffBild(k, form), 1, 1, n, n); return (PUFF.b[id] = c); }
function vehPos(v, t) {   /* → { u, v, ax, front, stop } oder null (Fahrt zu Ende) */
  const sp = 2.3;
  if (v.route === 0) { const stopU = 41.9, d0 = 20, tA = (stopU - d0) / sp, wait = 3.6; if (t < tA - 1) return { u: d0 + t * sp, v: 28.7, ax: 1, front: 1 }; if (t < tA) { const q = tA - t; return { u: stopU - sp * q * q * 0.5 - 0 * q, v: 28.7, ax: 1, front: 1 }; } if (t < tA + wait) return { u: stopU, v: 28.7, ax: 1, front: 1, stop: 1 }; const q = t - tA - wait, d = q < 1.6 ? sp * q * q / 3.2 : sp * (q - 0.8); return stopU + d < 58 ? { u: stopU + d, v: 28.7, ax: 1, front: 1 } : null; }
  if (v.route === 1) { const u = 58 - t * sp * 1.25; return u > 20 ? { u, v: 28.3, ax: 1, front: 0 } : null; }
  // Route 2 und 3: über die Landstraße am Waldrand (v 15) und die Straße B
  if (v.route === 2) { const u = 64 - t * sp * 1.2; if (u > 40.3) return { u, v: 15.3, ax: 1, front: 0 }; const vv = 15.3 + (40.3 - u); return vv < 46 ? { u: 40.3, v: vv, ax: 0, front: 1 } : null; }
  const vv = 46 - t * sp * 1.1; if (vv > 15.7) return { u: 40.7, v: vv, ax: 0, front: 0 }; const u = 40.7 + (15.7 - vv); return u < 64 ? { u, v: 15.7, ax: 1, front: 1 } : null;
}
function masked(lay, w, h, draw, x, y, mask) { const tmp = lay.tmp, tg = tmp.getContext('2d'); tg.globalCompositeOperation = 'source-over'; tg.globalAlpha = 1; tg.clearRect(0, 0, w, h); draw(tg); if (mask) { tg.globalCompositeOperation = 'destination-out'; tg.drawImage(mask, -x, -y); } return tmp; }
function drawTown(g, t, dt, vx, vy, V, ph) {
  const L = T.L, lay = T.lay, nightK = clamp((V.pnight - 0.25) * 2.2, 0, 1), x0 = L.F.x, y0 = L.F.y, rf = U.rgb(mix(RAND[ph.a], RAND[ph.b], ph.k)), dunkel = y => 0.9 * smooth((vy + y - (L.H - L.R(L.rand))) / L.R(L.rand)), schatten = (tg, y, w, h) => { const a = dunkel(y); if (a > 0.02) { tg.globalCompositeOperation = 'source-atop'; tg.globalAlpha = a; tg.fillStyle = rf; tg.fillRect(0, 0, w, h); tg.globalAlpha = 1; tg.globalCompositeOperation = 'source-over'; } },   /* Leute und Autos werden am unteren Rand gleich dunkel wie das Foto */
    P = (u, v) => { const p = ipx(u, v); return [p[0] - x0, p[1] - y0]; };
  if (!lay.maskA || !lay.maskB) return;   /* erst wenn die Abdeck-Masken da sind (sonst führen Bus und Leute durch Häuser) */
  for (const w of lay.walk) {
    if (!w.sp) continue; const span = w.b - w.a, per = span / w.s, cyc = 2 * per + 9, q = ((t + w.o * 3) % cyc + cyc) % cyc; let pos, idle = false, back = false;
    if (q < per) pos = w.a + q * w.s; else if (q < per + 4.5) { pos = w.b; idle = true; } else if (q < 2 * per + 4.5) { pos = w.b - (q - per - 4.5) * w.s; back = true; } else { pos = w.a; idle = true; back = true; }
    const onB = w.u !== undefined, p = onB ? P(w.u, pos) : P(pos, w.v); if (p[0] < 30 || p[0] > L.F.w - 30) continue;
    const set = w.sp[back ? 'b' : 'f'], im = idle || MH.reduceMotion ? set.idle : set[Math.floor(t * 6 + w.o) & 3], x = Math.round(p[0]) - im.ax, y = Math.round(p[1]) - im.ay;
    const tmp = masked(lay, im.width, im.height, tg => { tg.drawImage(im, 0, 0); if (nightK > 0) { tg.globalCompositeOperation = 'source-atop'; tg.globalAlpha = nightK * 0.55; tg.fillStyle = '#0a1030'; tg.fillRect(0, 0, im.width, im.height); tg.globalAlpha = 1; tg.globalCompositeOperation = 'source-over'; } schatten(tg, p[1], im.width, im.height); }, x, y, onB ? lay.maskB : lay.maskA);
    g.drawImage(tmp, 0, 0, im.width, im.height, vx + x, vy + y, im.width, im.height);
  }
  for (const v of T.veh) {
    v.t += dt; if (v.t < 0) continue; const p = vehPos(v, v.t);
    if (!p) { v.t = -(7 + 14 * hash(Math.floor(t), 8 + v.route, 5)); if (v.k === 'bus') v.route = 0; continue; }
    const q = P(p.u, p.v); const set = v.k === 'bus' ? lay.bus : lay.cars[v.k], s = set[p.ax + '' + p.front], x = Math.round(q[0] - s.d.ax), y = Math.round(q[1] - s.d.ay);
    if (x < -104 || x > L.F.w || y > L.F.h) continue;
    const tmp = masked(lay, 104, 80, tg => { tg.drawImage(s.d.c, 0, 0); if (nightK > 0.02) { tg.globalAlpha = nightK; tg.drawImage(s.n.c, 0, 0); tg.globalAlpha = 1; } schatten(tg, q[1], 104, 80); }, x, y, p.ax ? lay.maskA : lay.maskB);
    g.globalAlpha = p.v < 29 && p.v > 27 ? clamp((p.u - 23) / 2.5, 0, 1) : 1; g.drawImage(tmp, vx + x, vy + y); g.globalAlpha = 1;   /* am Waldrand links taucht der Verkehr weich auf */
    if (nightK > 0.02 && p.front) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = nightK * 0.6 * (1 - dunkel(q[1])); const hx = p.ax ? x + 84 : x + 20, hy2 = y + 60; g.drawImage(lay.gHead, vx + hx - 22, vy + hy2 - 22); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  }
  // Geist (Wilma) schaut neben der alten Kapelle hinter der Tanne hervor
  { const gh = T.ghost; if (gh.t < 0 && t > gh.next && ph.a !== 'day' && !T.quiet) gh.t = 0;
    if (gh.t >= 0) { gh.t += dt; const q = gh.t, sl = smooth(q / 1.2) - smooth((q - 4.2) / 0.9); if (q > 5.2) { gh.t = -1; gh.next = t + 38 + 40 * hash(Math.floor(t), 7, 5); gh.seen = (gh.seen || 0) + 1; } else { const im = lay.ghost[(q % 2.6) > 2.4 ? 1 : 0], x = 1080 - x0 + Math.round(sl * 42), y = 496 - y0 + Math.round(Math.sin(q * 2.4) * 3), tmp = masked(lay, im.width, im.height, tg => { tg.drawImage(im, 0, 0); for (let i = 0; i < im.height; i++) { const Y = y + y0 + i, hw = Y < 477 ? 0 : Y < 492 ? 11 : Y < 508 ? 12 + (Y - 492) * 0.6 : Math.min(29, 22 + (Y - 508) * 0.35); if (hw) tg.clearRect(1101 - hw - x0 - x, i, hw * 2, 1); } }, x, y, null);   /* Umriss der Tanne: dahinter bleibt sie verborgen */ g.globalAlpha = 0.86 * clamp(sl * 1.4, 0, 1); g.drawImage(tmp, 0, 0, im.width, im.height, vx + x, vy + y, im.width, im.height); g.globalAlpha = 1; } } }
  if (!MH.reduceMotion) {
    /* 61-TITEL: derselbe ruhige, runde Rauch wie im Spiel (js/render.js, 61-RAUCH): je Schornstein im festen Takt ein Wölkchen, weich verschoben. Hängt nur an der Zeit t, merkt sich nichts. */
    const gs = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true;
    SMOKE.forEach((s, i) => { const tk = t + i * 1.13, n0 = Math.floor(tk / PUFF.takt);
      for (let n = n0; n >= 0 && tk - n * PUFF.takt < PUFF.life; n--) { const q = tk - n * PUFF.takt, a = q / PUFF.life, al = 0.72 * Math.min(1, a / 0.14) * Math.min(1, (1 - a) / 0.7); if (al < 0.02) continue;
        const px = s[0] - x0 + q * 5 + q * q * 0.35, py = s[1] - y0 - q * 7 + q * q * 0.2
        const r = (1.8 + a * 3.2) * 3.2, f = (n + i) & 3, put = (k, m) => { if (m > 0.01) { g.globalAlpha = al * m; const b = puffKlein(k, f, Math.round(r * 2)); g.drawImage(b, vx + px - b.width / 2, vy + py - b.width / 2); } }; put(ph.a, 1); put(ph.b, ph.k); } });
    g.imageSmoothingEnabled = gs;
    g.globalAlpha = 1;
  }
}
T.layout = layout;
})();
