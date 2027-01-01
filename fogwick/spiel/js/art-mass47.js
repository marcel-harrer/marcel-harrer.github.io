// Fogwick – 47-MASS (28.12.2026): Größen-Maß. Straßenautos, Taxi, Lieferwagen und Zuzugs-Bus kommen jetzt aus der Stadtleben-Fahrzeugfamilie
// (js/art-stadtleben2.js, Baukasten SLART2.kit) – nur in einem kleineren Maß, damit sie auf die 10 Punkte breite Fahrbahn passen:
//   Figur 11 hoch · Straßenauto ~11,5–14 lang, 5 breit, 6 hoch (vorher 7,6 × 3,6 × 4,6) · Lieferwagen 14 × 6,6 × 7,7 · Zuzugs-Bus 31 × 8,6 × 11,5 (vorher 29 × 11 × 16,5).
// Kennungen und Varianten-Zahlen bleiben wie bisher (st_auto: Richtung | Farbe << 2 | Klasse << 5 | Taxi << 7 | Bremslicht << 8; van: Achse | Farbe << 1;
// bus: Achse | Nacht << 1 | rückwärts << 2) – Renderer, Verkehr und alte Spielstände merken nichts. Normal und HD aus demselben Code, auch im Bau-Thread.
// Keine echten Marken. Lädt nach art-strassen.js und art-stadtleben2.js (überschreibt deren st_auto / pkw / van / bus).
(function (root) {
'use strict';
const WA = root.WART, K2 = WA && WA.K2, SL = root.SLART2, kit = SL && SL.kit; if (!K2 || !kit) { if (root.console) console.warn('art-mass47: SLART2.kit fehlt – alte Fahrzeuge bleiben'); return; }
const { def, E, lin, mulc, mixc, hash } = K2, C = kit.C;
const U_AUTO = 0.6, U_VAN = 0.55, U_BUS = Math.max(0.6, (SL.VS || 0.6));   // Bus im Maß der Stadtleben-Familie
const RDIR = [0, 1, 3, 2];   // Verkehr: 0 +X, 1 +Y, 2 −X, 3 −Y → Stadtleben: 0 +X, 1 +Y, 2 −Y, 3 −X
// 8 Lackfarben der 80er (Reihenfolge wie bisher: Rot, Blau, Senf, Mint, Weiß, Anthrazit, Grün, Flieder)
const LACK = ['#c8382a', '#3a6ab0', '#d9a82e', '#58a888', '#efe9da', '#4a4d58', '#5c8a52', '#9a84c0'].map(lin), HOLZ = lin('#8a5a30'), HOLZ2 = lin('#a8743e'), KOFFER = lin('#7a4e2c'), KOFFER2 = lin('#a06c3e'), ROT_AN = lin('#ff3020'), BLAUL = lin('#3a7aff'), ROTL = lin('#ff4030');
// Form 0 = kleiner Wagen (Schrägheck), 1 = Limousine (Chromleiste, Vinyldach), 2 = Kombi (Holzdekor, Koffer auf dem Dachträger)
function wagen(m, v, P0) {   /* 74-MASS: P0 = geparkt auf einem Grundstück { cx, cy, dir, col, form, pol, auf } */
  const u = kit.u, r = v & 3, kl = (v >> 5) & 3, taxi = (v >> 7) & 1, br = (v >> 8) & 1, form = P0 ? P0.form : kl === 0 ? 0 : kl === 2 ? 2 : 1;
  const T = P0 ? kit.frame(m, P0.dir, P0.cx, P0.cy) : kit.frame(m, RDIR[r], 8, 8), hd = T.hd;
  const L = [19, 22, 23][form] * u, Wd = 8 * u, c0 = [2.4, 4.6, 0.9][form] * u, c1 = [11.4, 13.8, 14.6][form] * u, zF = 1.5 * u, belt = 5.7 * u, zT = 10 * u, deck = 5.4 * u;
  const col = P0 && P0.col && !taxi ? P0.col : taxi ? C.YELLOW : mulc(LACK[(v >> 2) & 7], form === 0 ? 0.9 : 1);
  const d = { L, Wd, zF, zS: 2.3 * u, col, fr: 0, lights: 0, wheels: [[(form === 0 ? 4 : 4.6) * u, 2 * u], [L - 4.8 * u, 2 * u]], hub: C.CHROME };
  T.org(L / 2, Wd / 2);
  const f0 = kit.frontM(d), b0 = kit.backM(d);
  d.front = (o, s, z) => { f0(o, s, z); if (o.c === C.HEADL) o.e = E(C.WARM, 1.3); };
  d.back = (o, s, z) => { b0(o, s, z); if (o.c === C.TAIL) { if (br) o.c = [1, 0.12, 0.06]; o.e = E(ROT_AN, br ? 2.6 : 0.3); } };
  d.heads = P0 ? [] : [kit.headOf(((v >> 2) & 7) + kl * 8 + 1, c1 - 2.6 * u, 2.5 * u, 7.9 * u, '*')];
  const tm = (c0 + c1) / 2;   // Türfuge zwischen Vorder- und Hintertür
  const paint = (o, s, z) => { const side = s.F === 'r' || s.F === 'l'; if (z < d.zS) return;
    if (P0 && P0.pol && side && z > 3.2 * u && z < 5 * u) { o.c = P0.pol; return; }
    if (taxi) { if (side && z > 4.3 * u && z < 5.4 * u) o.c = (Math.floor(s.l / (0.6 * u) + 0.01) + (z > 4.85 * u ? 1 : 0)) % 2 ? C.BLACK : C.YELLOW; if (side && z < 4.2 * u) kit.lab(o, s, hd, kit.txt('TAXI'), L / 2, 2.45 * u, C.BLACK); }
    else if (form === 1 && side && Math.abs(z - 3.9 * u) < 0.26) { o.c = mixc(col, C.CHROME, 0.6); o.sp = 0.7; }
    else if (form === 2 && side && z > 3 * u && z < 4.9 * u && s.l > 0.9 * u && s.l < L - 0.9 * u) { o.c = mulc(hd && (Math.floor(s.l * 2) % 3 === 0) ? HOLZ : HOLZ2, 0.95); o.sp = 0.15; }
    else if (form === 0 && hd && side && s.l < 2.2 * u && z < 3.6 * u && hash(Math.floor(s.l * 2), Math.floor(z * 2), 4701) > 0.62) { o.c = mixc(col, C.RUST, 0.7); o.sp = 0.05; }
    if (hd && side && (Math.abs(s.l - tm) < 0.2 || Math.abs(s.l - c1 + 0.3 * u) < 0.2 || (form === 2 && Math.abs(s.l - c0 - 4.4 * u) < 0.2)) && z < belt) o.c = mulc(o.c, 0.66);
    if (hd && side && Math.abs(s.l - tm - 0.8 * u) < 0.3 && Math.abs(z - 4.9 * u) < 0.2) { o.c = C.CHROME; o.sp = 0.9; } };
  const dach = o => { if (taxi) o.c = mulc(col, 1.1); else if (form === 1) { o.c = mulc(col, 0.78); o.sp = 0.2; } };
  d.secs = [{ l0: 0, l1: c0, zt: form === 2 ? 5.6 * u : deck, paint },
    { l0: c0, l1: c1, zt: zT, ins: 0.7 * u, zi: belt, insB: form === 1 ? 0.5 * u : 0.2 * u, win: [6.4 * u, 9.3 * u], pil: form === 2 ? [c0 + 4.4 * u, tm + 1.6 * u] : [tm], paint, top: dach },
    { l0: c1, l1: L, zt: deck, paint }];
  kit.shell(T, d);
  if (P0 && P0.pol) T.box(tm - 0.7 * u, 1.6 * u, zT, tm + 0.7 * u, Wd - 1.6 * u, zT + 1.3 * u, (o, s) => { const c = s.q < Wd / 2 ? BLAUL : ROTL; o.c = c; o.e = E(c, 1.1); }, o => { o.c = BLAUL; o.e = E(BLAUL, 0.5); });
  if (taxi) T.box(tm - 0.8 * u, Wd / 2 - 2.2 * u, zT, tm + 0.8 * u, Wd / 2 + 2.2 * u, zT + 1.6 * u, (o, s) => { o.c = C.AMBER; o.e = E(C.AMBER, 1.2); if (s.a > 0.4 && s.a < s.w - 0.4 && Math.abs(s.z - zT - 0.8 * u) < 0.28 && s.F !== 'r' && s.F !== 'l') { o.c = C.BLACK; o.e = null; } }, o => { o.c = mulc(C.AMBER, 1.1); o.e = E(C.AMBER, 0.3); });
  else if (form === 2 && P0) { if (hd) for (const q of [1.1 * u, Wd - 1.1 * u]) T.tube([c0 + 1 * u, q, zT + 0.45], [c1 - 1.4 * u, q, zT + 0.45], 0.16, o => { o.c = C.CHROME; o.sp = 0.9; }); }
  else if (form === 2) { if (hd) for (const q of [1.1 * u, Wd - 1.1 * u]) T.tube([c0 + 1 * u, q, zT + 0.45], [c1 - 1.4 * u, q, zT + 0.45], 0.16, o => { o.c = C.CHROME; o.sp = 0.9; });
    T.box(c0 + 2.2 * u, 1.7 * u, zT + 0.4, c0 + 7.4 * u, Wd - 1.7 * u, zT + 0.4 + 2 * u, (o, s) => { o.c = Math.abs(s.a - s.w / 2) < 0.25 ? mulc(KOFFER, 0.7) : KOFFER; }, o => { o.c = KOFFER2; }); }
  else if (form === 0 && hd) T.tube([c1 + 0.4 * u, 0.7 * u, deck], [c1 - 0.3 * u, 0.7 * u, deck + 3.4 * u], 0.12, o => { o.c = C.CHROME; o.fine = true; });
}
// ---------- 74-MASS: dieselbe Fahrzeug-Familie geparkt auf den Grundstücken ----------
// Die Modell-Dateien hatten eigene Spielzeug-Autos (7 × 3,4) und Traktoren in doppelter Größe (14 × 7 × 13). Ihre Zeichen-Funktionen rufen jetzt WART.PARK, alle Aufruf-Stellen bleiben gleich:
// x, y = alte Ecke. Autos wachsen vom Straßenrand aus nach hinten, quer stehende aus der Mitte. Maß: Kleinwagen 11,4 × 4,8 (Parkreihen haben 6–6,4 Abstand), Taxi/Streife 12,6, Traktor 12 × 6,5 × 8, Löschwagen 14,5 bzw. 12.
const am = (m, fn) => { const st = m.st; if (st) st.busy++; try { fn(); } finally { if (st) st.busy--; } };   /* steht am Boden: die Aufstockung streckt es nicht */
WA.PARK = {
  auto(m, x, y, col, ax, dir, o) { o = o || {}; const taxi = o.taxi ? 1 : 0, form = o.form != null ? o.form : taxi || o.pol ? 1 : 0, k = form ? 0.57 : U_AUTO, L = [19, 22, 23][form] * k, d = ax === 'x' ? (dir < 0 ? 3 : 0) : (dir > 0 ? 1 : 2);
    const cx = ax === 'x' ? x + 3.5 : x + 1.75, cy = ax === 'x' ? y + 1.75 : y + 7.2 - L / 2; am(m, () => kit.mass(k, () => wagen(m, taxi << 7, { cx, cy, dir: d, col, form, pol: o.pol }))); },
  lieferwagen(m, x, y, col, streif) { am(m, () => kit.mass(0.52, () => kit.FNS.van(m, { dir: 1, fr: 0, liv: 0, lights: 0, open: 0, col, streif }, kit.frame(m, 1, x + 2, y + 8.4 - 26 * 0.52 / 2)))); },
  feuerwehr(m, x, y, big) { const L = big ? 14.5 : 12, k = L / 34; am(m, () => kit.mass(k, () => kit.FNS.fireengine(m, { dir: 1, fr: 0, lights: 0, light: 0, leer: 1 }, kit.frame(m, 1, x + 2.1, y + (big ? 11 : 8.4) + 0.4 - L / 2)))); },
  traktor(m, x, y, col, col2) { am(m, () => kit.mass(0.5, () => kit.FNS.tractor(m, { dir: 0, fr: 0, lights: 0, trailer: 0, plough: 0, beacon: 0, wave: 0, puff: 0, leer: 1, col, col2 }, kit.frame(m, 0, x + 7, y - 1.5)))); },
  // 74-REST: Lastwagen entlang X (dir < 0 = Front nach −X), 17 × 6,5 × 8,5, aus der Mitte des alten Platzes (x … x + l0) gewachsen; zu schmale Höfe: cy rückt so weit herein, dass er auf dem Grundstück bleibt. o = { box, txt: [1–2 Zeilen], txtC, korn, l0 }
  laster(m, x, y, col, dir, o) { const k = o.k || 0.5; am(m, () => kit.mass(k, () => kit.FNS.truck(m, { fr: 0, liv: 0, lights: 0, open: 0, leer: 1, eig: { col, box: o.box, txt: o.txt, txtC: o.txtC || C.WHITE, korn: o.korn } }, kit.frame(m, dir < 0 ? 3 : 0, x + (o.l0 || 13) / 2, Math.max(y + 2.3, 13 * k / 2 + 0.3))))); },
  moped(m, x, y, col, kasten) { am(m, () => { const T = kit.frame(m, 0, x + 2.1, y - 0.1); T.k = kit.FS; kit.FNS.moped(m, { fr: 0, lights: 0, box: kasten ? 1 : 0, rider: 0, puff: 0, col, kasten }, T); }); },
  // ganzes Fahrzeug um (cx, cy) vergrößert weiterzeichnen, für Modelle mit festen Maßen; Muster-Koordinaten bleiben die alten
  gross(m, cx, cy, k, cz) { cz = cz || 0; const ZZ = z => cz + (z - cz) * k, zr = z => cz + (z - cz) / k, X = x => cx + (x - cx) * k, Y = y => cy + (y - cy) * k, xr = x => cx + (x - cx) / k, yr = y => cy + (y - cy) / k, G = Object.create(m), v3 = p => [X(p[0]), Y(p[1]), ZZ(p[2])];
    const mw = f => typeof f === 'function' ? (o, u, v, A, Bb, Z, g) => f(o, u / k, v / k, xr(A), yr(Bb), zr(Z), g) : f, mr = f => typeof f === 'function' ? (o, a, b, A, Bb, Z) => f(o, a, b, A === undefined ? A : xr(A), Bb === undefined ? Bb : yr(Bb), Z === undefined ? Z : zr(Z)) : f;
    G.box = (x0, y0, z0, x1, y1, z1, a, b) => m.box(X(x0), Y(y0), ZZ(z0), X(x1), Y(y1), ZZ(z1), mw(a), b && mw(b)); G.wallX = (x, y0, y1, z0, z1, a) => m.wallX(X(x), Y(y0), Y(y1), ZZ(z0), ZZ(z1), mw(a)); G.wallY = (y, x0, x1, z0, z1, a) => m.wallY(Y(y), X(x0), X(x1), ZZ(z0), ZZ(z1), mw(a)); G.top = (x0, y0, x1, y1, z, a) => m.top(X(x0), Y(y0), X(x1), Y(y1), ZZ(z), mw(a));
    G.tube = (a, b, r, f) => m.tube(v3(a), v3(b), r * k, f); G.poly = (p, r, f) => m.poly(p.map(v3), r * k, f); G.ell = (x, y, z, a, b, c, f, e, cu) => m.ell(X(x), Y(y), ZZ(z), a * k, b * k, c * k, mr(f), e, cu === undefined ? cu : ZZ(cu)); G.cyl = (x, y, r, z0, z1, f, c) => m.cyl(X(x), Y(y), r * k, ZZ(z0), ZZ(z1), f, c); G.cone = (x, y, r0, r1, z0, h, f) => m.cone(X(x), Y(y), r0 * k, r1 * k, ZZ(z0), h * k, f);
    G.light = (x, y, z, ...a) => m.light(X(x), Y(y), ZZ(z), ...a);
    G.put = (x, y, z, nx, ny, nz) => { const e = m.h5 * 0.25, a = Math.abs(nx) < 0.7 ? e : 0, b = Math.abs(ny) < 0.7 ? e : 0, c = Math.abs(nz) < 0.7 ? e : 0, px = X(x), py = Y(y), pz = ZZ(z); for (const i of a ? [-a, a] : [0]) for (const j of b ? [-b, b] : [0]) for (const q of c ? [-c, c] : [0]) m.put(px + i, py + j, pz + q, nx, ny, nz); };
    return G; },
};
def('st_auto', 1, 1, 40, (m, v) => { if (m.rec) return; kit.mass(U_AUTO, () => wagen(m, v | 0)); });
def('pkw', 1, 1, 40, (m, v) => { if (m.rec) return; kit.mass(U_AUTO, () => wagen(m, (v & 1) | ((v >> 1) & 7) << 2 | 1 << 5)); });   // alter Ersatz-Pkw (ohne art-strassen.js)
// Lieferwagen der Spedition: Kastenwagen „VALLEY GOODS“ / Post – v & 1 = fährt entlang Y, v >> 1 = Farbe (0–3)
def('van', 1, 1, 40, (m, v) => { if (m.rec) return; kit.mass(U_VAN, () => { const dir = v & 1; kit.FNS.van(m, { dir, fr: 0, liv: (v >> 1) & 1, lights: 0, open: 0 }, kit.frame(m, dir, 8, 8)); }); });
// Zuzugs-Bus (2×2-Bild, Mitte 16/16): der Überland-Reisebus der Familie. v & 1 = entlang Y, v & 2 = Licht an, v & 4 = Front zur anderen Seite
def('bus', 2, 2, 64, (m, v) => { if (m.rec) return; kit.mass(U_BUS, () => { const dir = v & 1 ? (v & 4 ? 2 : 1) : (v & 4 ? 3 : 0); kit.FNS.coach(m, { dir, fr: 0, lights: v & 2 ? 1 : 0, open: 0 }, kit.frame(m, dir, 16, 16)); }); });
if (WA.vergiss) for (const id of ['st_auto', 'pkw', 'van', 'bus']) WA.vergiss(id);   // Bilder, die vor dem Laden dieser Datei schon im alten Maß gebaut wurden
root.MASS47 = { U_AUTO, U_VAN, U_BUS };
// ---------- Stellplatz: Schotterfleck unter Autos, die im Gras parken ----------
// Autos der Bewohner parken neben der Straße auf dem freien Feld (verkehr.js, Regel 31-PARK). Damit das nicht wie „Auto auf der Wiese“ aussieht, liegt unter
// jedem parkenden Auto ein gezeichneter Schotterfleck mit ausgefranstem, weich auslaufendem Rand. Er blendet ein, wenn das Auto steht, und aus, wenn es wegfährt.
// Gemalt wird ins fertig beleuchtete Bodenbild (Schatten, Nacht, Regen, Schnee bleiben erhalten), vor Figuren und Fahrzeugen. Nichts wird gespeichert.
if (root.document) {
  const PL = new Map(); let tAlt = 0;   // Feld → { x, y, r, a, an }
  const KIES = [lin('#b0a690'), lin('#9c937f'), lin('#c2b9a4'), lin('#8a8270')], HL = 8.6, HQ = 4.5, GRAS_L = 0.19, SCHNEE_L = 0.8;
  root.MASS47.boden = api => {
    const S = root.SIM, cars = S && S.cars; if (!cars) return 0; const now = performance.now(), dt = Math.min(0.25, Math.max(0, (now - tAlt) / 1000)); tAlt = now;
    for (const p of PL.values()) p.an = 0;
    const MW = S.MW;
    for (const c of cars) { if (!c || !c._pk || c.taxi || !(c.x > -1000)) continue; const v = c.vk; if (v && v.ph !== 3) continue;   // nur stehende, geparkte Privat-Autos
      const f = c._pk.f, tx = f % MW, ty = (f / MW) | 0; if (S.ter(tx, ty) !== 0) continue;   // nur auf Gras (Pflaster braucht keinen Fleck)
      let p = PL.get(f); if (!p) PL.set(f, p = { x: c.x, y: c.y, r: c.r & 1, a: 0, an: 0 }); p.x = c.x; p.y = c.y; p.r = (c.r != null ? c.r : c.dir) & 1; p.an = 1; }
    const { fR, fG, fB, VW, VH, cx, cy, W, KIND, OX, OY } = api, schnee = (S.S && S.S.snow || 0) > 0.18, L0 = schnee ? SCHNEE_L : GRAS_L; let n = 0;
    for (const [f, p] of PL) { p.a = p.an ? Math.min(1, p.a + dt / 0.6) : p.a - dt / 1.6; if (p.a <= 0) { PL.delete(f); continue; }
      const sx = OX + p.x - p.y - cx, sy = OY + (p.x + p.y) / 2 - cy; if (sx < -24 || sy < -14 || sx > VW + 24 || sy > VH + 14) continue; n++;
      const x0 = Math.max(0, Math.floor(sx - 14)), x1 = Math.min(VW - 1, Math.ceil(sx + 14)), y0 = Math.max(0, Math.floor(sy - 8)), y1 = Math.min(VH - 1, Math.ceil(sy + 8));
      for (let vy = y0; vy <= y1; vy++) for (let vx = x0; vx <= x1; vx++) {
        const wx = vx + cx - OX + 0.5, wy = vy + cy - OY + 0.5, X = wy + wx / 2, Y = wy - wx / 2, dl = p.r ? Y - p.y : X - p.x, dq = p.r ? X - p.x : Y - p.y;
        const gx = Math.floor(X), gy = Math.floor(Y), h = hash(gx, gy, 4711), d = Math.hypot(dl / HL, dq / HQ) + (h - 0.5) * 0.26; if (d >= 1) continue;
        if (KIND[(vy + cy) * W + vx + cx] === 2) continue;   // Haus/Zaun davor
        let al = (d < 0.6 ? 1 : (1 - d) / 0.4) * 0.86 * p.a; const h2 = hash(gx, gy, 4712); if (d > 0.45 && h2 > 0.82) al *= 0.25;   // Grasbüschel wachsen am Rand durch
        const o = vy * VW + vx, lum = (0.3 * fR[o] + 0.5 * fG[o] + 0.2 * fB[o]) / L0, k = Math.min(lum, 9) * (0.9 + h * 0.2), c = Math.abs(dq) > 1.6 && Math.abs(dq) < 3 && Math.abs(dl) < HL * 0.8 ? KIES[3] : KIES[h2 > 0.7 ? 2 : h2 < 0.25 ? 1 : 0];   // dunklere Fahrspuren
        fR[o] += (c[0] * k - fR[o]) * al; fG[o] += (c[1] * k - fG[o]) * al; fB[o] += (c[2] * k - fB[o]) * al; } }
    return n; };
}
})(typeof window !== 'undefined' ? window : globalThis);
