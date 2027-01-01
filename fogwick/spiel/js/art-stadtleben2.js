// Fogwick – ART-STADTLEBEN 2 (22.12.2026): Fahrzeuge, Tiere, Requisiten und Figuren-Bewegungen für Stadtleben S2 „Räder“ und S3 „Jahreslauf und Tiere“.
//  A) 3D-Punktmodelle über das Bau-Werkzeug window.WART.K2 (wie Gebäude und der Dienst-Wagen): Kennung 'sl2_<name>', Kachel 1×1, Mitte (8, 8).
//     Jedes Modell wird aus der Blickrichtung o.dir (0 rechts +X, 1 unten +Y, 2 oben −Y, 3 links −X) wirklich gedreht gebaut – nichts ist gespiegelt,
//     Schrift steht auf jeder sichtbaren Seite richtig herum. Normal (1 Bildpunkt je Einheit) und HD (2 Bildpunkte, WART.modelK) aus demselben Code.
//     Zustände und Bewegungsbilder stecken in der Varianten-Zahl: SLART2.v(name, o) rechnet die Requisiten-Angaben (o.liv, o.open, o.t …) um.
//  B) Hand-Requisiten und Haltungen werden Punkt für Punkt ins echte Figuren-Bild gemalt (PEOPLEART.make, Technik wie reparatur-art.js):
//     SLART2.figur(look, [{ art, v … }]) liefert eine Figur mit get(anim, dir, frame) – Licht, Nacht und Nahansicht wirken wie bei jedem Bewohner.
//  C) Bildchen (9×9) für Symbole, Blasen und die neuen Partikel (fx) im Format von stadtleben-art.js.
// Maßstab: Figur = 11 Listen-Punkte ≈ 12 Einheiten. Tiere/Requisiten 1 Punkt = FS Einheiten, Fahrzeuge 1 Punkt = VS Einheiten (eine Zahl, siehe EINBAU.md).
// Keine echten Marken, alle Schilder englisch, keine System-Emojis.
(function (root) {
'use strict';
const WA = root.WART, K2 = WA && WA.K2; if (!K2) { if (root.console) console.warn('art-stadtleben2: WART.K2 fehlt'); return; }
const { def, E, lin, mulc, mixc, hash, fbm } = K2;
const MK47 = (() => { try { const m = /[?&]figur=([0-9.]+)/.exec((typeof location !== 'undefined' && location.search) || ''); let v = m ? +m[1] : 0; if (!m) { try { v = +localStorage.getItem('fogwick_figur') || 0; } catch (e) { /* Thread */ } } return (v >= 5 && v <= 11 ? v : 7) / 11; } catch (e) { return 7 / 11; } })();   /* 47-MASS: Figur 8,5 statt 11 → Fahrzeuge, Tiere und Requisiten im selben Verhältnis kleiner (Fahrzeuge 0,7 → 0,6 wie die Straßenautos; Tiere/Requisiten 1 → 0,8). ?figur=11 = altes Maß */
const VS = MK47 > 0.99 ? 0.7 : 0.6, FS = MK47 > 0.99 ? 1 : Math.min(1, MK47 * 1.02) /* Figur 7 → 0,65 · 8,5 → 0,79 */; let u = VS;   /* 47-MASS: u ist umstellbar (SLART2.kit.mass) – dieselben Fahrzeuge in einem zweiten Maß für die Straße, siehe js/art-mass47.js */
const cl = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------- Farben (linear) ----------
const GLASS = lin('#27475c'), GLASSL = lin('#6c9cb4'), CHROME = lin('#d2d9df'), CHROMED = lin('#8b949c'), TYRE = lin('#202227'), DARK = lin('#2a2c33'), DARK2 = lin('#3c3f48'),
  HEADL = lin('#fff3c4'), TAIL = lin('#d8281e'), AMBER = lin('#ffb020'), WARM = lin('#ffad5e'), WHITE = lin('#f6f2e6'), CREAM = lin('#efe3c4'), BLACK = lin('#17181c'),
  RED = lin('#c8382a'), REDD = lin('#8e2218'), BLUE = lin('#3a6ab0'), NAVY = lin('#22345e'), GREEN = lin('#3f8a4a'), GREEND = lin('#2a5e34'), YELLOW = lin('#f2c62e'), ORANGE = lin('#e8822a'),
  PINK = lin('#f29ab8'), TEAL = lin('#2f8f9a'), GOLD = lin('#d8a838'), WOOD = lin('#b88a52'), WOODD = lin('#7c5a30'), STRAW = lin('#e0c060'), STRAWD = lin('#b89438'), RUST = lin('#8a4a22'),
  SKINS = [lin('#f0c8a0'), lin('#d9a377'), lin('#9a6644')], HAIRS = [lin('#4a3020'), lin('#d8b060'), lin('#28201c'), lin('#a84a20'), lin('#9a9aa2')], MUD = lin('#6e5236'), BLUEL = lin('#4aa0ff');

// ---------- 3×5-Schrift (ein Schrift-Punkt = halbe Einheit = 1 HD-Bildpunkt) ----------
const GLY = { A: '####.#####.##.#', B: '##.#.###.#.###.', C: '####..#..#..###', D: '##.#.##.##.###.', E: '####..##.#..###', F: '####..##.#..#..', G: '####..#.##.####', H: '#.##.#####.##.#', K: '#.##.###.#.##.#', L: '#..#..#..#..###',
  M: '#.########.##.#', N: '##.#.##.##.##.#', O: '####.##.##.####', P: '####.#####..#..', R: '##.#.###.#.##.#', S: '####..###..####', T: '###.#..#..#..#.', U: '#.##.##.##.####', V: '#.##.##.##.#.#.', W: '#.##.########.#', X: '#.##.#.#.#.##.#', Y: '#.##.#.#..#..#.', 2: '###..#####..###', 6: '####..####.####', Z: '###..#.#.#..###', J: '..#..#..##.####', Q: '####.##.####..#' };   /* 74-REST: Z, 6, J, Q (fehlten, wurden zu O) */
const TXC = {};
function txt(str) { if (TXC[str]) return TXC[str]; const r = ['', '', '', '', '']; for (const ch of str) { let g; if (ch === 'I') g = ['#', '#', '#', '#', '#']; else if (ch === ' ') g = ['.', '.', '.', '.', '.']; else if (ch === '.') g = ['.', '.', '.', '.', '#']; else if (ch === "'") g = ['#', '#', '.', '.', '.']; else { const s = GLY[ch] || GLY.O; g = [0, 1, 2, 3, 4].map(i => s.substr(i * 3, 3)); } for (let i = 0; i < 5; i++) r[i] += (r[i] ? '.' : '') + g[i]; } return TXC[str] = r; }
// Schrift/Bild auf einer Kastenseite: ac = Mitte (lokal längs der Seite), zb = Unterkante. Normal-Ansicht: angedeutete Wort-Balken.
function lab(o, s, hd, rows, ac, zb, col) { const wU = rows[0].length * 0.5, du = s.u - (s.U(ac) - wU / 2), dv = s.z - zb; if (du < 0 || dv < 0 || du >= wU || dv >= 2.5) return false;
  if (hd) { const r = rows[4 - Math.floor(dv * 2 + 0.01)]; if (r && r[Math.floor(du * 2 + 0.01)] === '#') { o.c = col; o.txt = 1; return true; } return false; }
  if (dv < 0.6 || dv >= 1.9) return false; const i = Math.floor(du) * 2; for (let j = 1; j < 4; j++) if (rows[j][i] === '#' || rows[j][i + 1] === '#') { o.c = mixc(col, o.c, 0.25); return true; } return false; }
function pic(o, s, rows, pal, ac, zb, sc) { sc = sc || 0.5; const wU = rows[0].length * sc, du = s.u - (s.U(ac) - wU / 2), dv = s.z - zb; if (du < 0 || dv < 0 || du >= wU || dv >= rows.length * sc) return false; const ch = rows[rows.length - 1 - Math.floor(dv / sc + 0.01)][Math.floor(du / sc + 0.01)], c = pal[ch]; if (!c) return false; o.c = c; return true; }

// ---------- Bau-Rahmen: lokale Achsen l (vorwärts), q (nach rechts), z; dir dreht das ganze Modell ----------
const DV = [[1, 0], [0, 1], [0, -1], [-1, 0]];
const rng = (a, b, st) => { const r = []; for (let x = a; x < b - 1e-6; x += st) r.push(x); r.push(b); return r; };
function frame(m, dir, cx, cy, ol, oq) {
  const f = DV[dir & 3], sv = [-f[1], f[0]], T = { m, dir: dir & 3, f, s: sv, hd: m.K > 1, lean: 0, dz: 0, k: 1 /* 47-MASS: Maß für Tiere/Requisiten (alles in lokalen Einheiten × k) */ }; ol = ol || 0; oq = oq || 0;
  const w = T.w = (l, q, z) => { q += (z || 0) * T.lean; const k = T.k; return [cx + (f[0] * (l - ol) + sv[0] * (q - oq)) * k, cy + (f[1] * (l - ol) + sv[1] * (q - oq)) * k, (z || 0) * k + T.dz]; };
  T.org = (l, q) => { ol = l; oq = q; };
  const S = { F: '', u: 0, v: 0, a: 0, w: 0, h: 0, l: 0, q: 0, z: 0, u0: 0, du: 1, U(a) { return this.u0 + this.du * a; } };
  const ex = on => { if (T.hd) m.ex = (m.ex || 0) + (on ? 1 : -1); if (m.K > 2 && !T.lean) { if (on) m.hsOn(); else m.hsOff(); } }, st5 = m.h5;   // FEIN: Abtastschritt
  // Kasten: nur die drei Flächen, die zur Kamera zeigen. side(o, s) mit s.F = 'f' vorn | 'b' hinten | 'r' rechts | 'l' links, s.a längs der Seite, s.u von links nach rechts im Bild
  T.box = (l0, q0, z0, l1, q1, z1, side, top) => {
    if (m.K > 2 && !T.lean) {   // FEIN: Flächen punktgenau über die gemeinsamen Bauteile (world-art.js)
      for (const [F, pl, sg, ax] of [['f', l1, 1, 0], ['b', l0, -1, 0], ['r', q1, 1, 1], ['l', q0, -1, 1]]) { const n = ax ? [sv[0] * sg, sv[1] * sg] : [f[0] * sg, f[1] * sg]; if (n[0] + n[1] <= 0) continue;
        const a0 = ax ? l0 : q0, len = (ax ? l1 : q1) - a0, pA = ax ? w(a0, pl) : w(pl, a0), pB = ax ? w(a0 + len, pl) : w(pl, a0 + len), vor = pA[0] - pA[1] < pB[0] - pB[1], yF = n[1] > 0.5, k = yF ? 0 : 1;
        S.F = F; S.w = len; S.h = z1 - z0; S.u0 = vor ? 0 : len; S.du = vor ? 1 : -1;
        m.wand(yF ? 'y' : 'x', pA[1 - k], Math.min(pA[k], pB[k]), Math.max(pA[k], pB[k]), z0 + T.dz, z1 + T.dz, (o, u, v) => { const a = vor ? u : len - u; S.a = a; S.u = u; S.v = v; S.l = ax ? a0 + a : pl; S.q = ax ? pl : a0 + a; S.z = z0 + v; side(o, S); }); }
      const tp = top === undefined ? side : top; if (tp) { S.F = 't'; S.w = l1 - l0; S.h = q1 - q0; S.u0 = 0; S.du = 1; const A = w(l0, q0, z1), Bq = w(l1, q1, z1);
        m.deck(Math.min(A[0], Bq[0]), Math.min(A[1], Bq[1]), Math.max(A[0], Bq[0]), Math.max(A[1], Bq[1]), A[2], (o, u, v, X, Y) => { const l = cl((X - cx) * f[0] + (Y - cy) * f[1] + ol, l0, l1), q = cl((X - cx) * sv[0] + (Y - cy) * sv[1] + oq, q0, q1); S.a = l - l0; S.u = S.a; S.v = q - q0; S.l = l; S.q = q; S.z = z1; tp(o, S); }); }
      return; }
    ex(1);
    for (const [F, pl, sg, ax] of [['f', l1, 1, 0], ['b', l0, -1, 0], ['r', q1, 1, 1], ['l', q0, -1, 1]]) {
      const n = ax ? [sv[0] * sg, sv[1] * sg] : [f[0] * sg, f[1] * sg]; if (n[0] + n[1] <= 0) continue;
      const a0 = ax ? l0 : q0, a1 = ax ? l1 : q1, len = a1 - a0, pA = ax ? w(a0, pl) : w(pl, a0), pB = ax ? w(a1, pl) : w(pl, a1), sA = pA[0] - pA[1], sB = pB[0] - pB[1];
      S.F = F; S.w = len; S.h = z1 - z0; S.u0 = sA < sB ? 0 : len; S.du = sA < sB ? 1 : -1;
      for (const a of rng(0, len, st5)) for (const z of rng(z0, z1, st5)) { const l = ax ? a0 + a : pl, q = ax ? pl : a0 + a, o = m.reset(); S.a = a; S.u = S.u0 + S.du * a; S.v = z - z0; S.l = l; S.q = q; S.z = z; side(o, S); if (o.skip) continue; const p = w(l, q, z); m.put(p[0], p[1], p[2], n[0], n[1], 0); } }
    const tp = top === undefined ? side : top; if (tp) { S.F = 't'; S.w = l1 - l0; S.h = q1 - q0; S.u0 = 0; S.du = 1; for (const l of rng(l0, l1, st5)) for (const q of rng(q0, q1, st5)) { const o = m.reset(); S.a = l - l0; S.u = S.a; S.v = q - q0; S.l = l; S.q = q; S.z = z1; tp(o, S); if (o.skip) continue; const p = w(l, q, z1); m.put(p[0], p[1], p[2], 0, 0, 1); } }
    ex(0);
  };
  T.flat = (l0, q0, l1, q1, z, mat) => T.box(l0, q0, z, l1, q1, z, o => { o.skip = true; }, mat);
  // beliebiges Viereck (zweiseitig): a + U·(b−a) + V·(c−a); mat(o, s) mit s.u/s.v in Einheiten
  T.quad = (a, b, c, mat) => {
    const A = w(a[0], a[1], a[2]), B = w(b[0], b[1], b[2]), Cc = w(c[0], c[1], c[2]), e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; if (n[0] + n[1] + n[2] < 0) n = [-n[0], -n[1], -n[2]];
    const L1 = Math.hypot(e1[0], e1[1], e1[2]), L2 = Math.hypot(e2[0], e2[1], e2[2]), st = st5 < 0.5 ? 0.18 : 0.36; S.F = 'q'; S.w = L1; S.h = L2;
    for (const p of rng(0, 1, st / Math.max(st, L1))) for (const r of rng(0, 1, st / Math.max(st, L2))) { const o = m.reset(); S.u = p * L1; S.v = r * L2; S.a = S.u; S.z = A[2] + e1[2] * p + e2[2] * r; mat(o, S); if (o.skip) continue; m.put(A[0] + e1[0] * p + e2[0] * r, A[1] + e1[1] * p + e2[1] * r, S.z, n[0], n[1], n[2]); }
  };
  const ax2 = (rl, rq) => f[0] ? [rl, rq] : [rq, rl];
  T.ell = (l, q, z, rl, rq, rz, mat, cutZ) => { const k = T.k, p = w(l, q, z), r = ax2(rl * k, rq * k); m.ell(p[0], p[1], p[2], r[0], r[1], rz * k, mat, null, cutZ === undefined ? undefined : cutZ * k + T.dz); };
  T.tube = (a, b, r, mat) => m.tube(w(a[0], a[1], a[2]), w(b[0], b[1], b[2]), r * T.k, typeof mat === 'function' ? mat : o => { o.c = mat; });
  T.cyl = (l, q, r, z0, z1, mat, cap) => { const k = T.k, p = w(l, q, 0); m.cyl(p[0], p[1], r * k, z0 * k + T.dz, z1 * k + T.dz, mat, cap); };
  T.cone = (l, q, r0, r1, z0, h, mat) => { const k = T.k, p = w(l, q, 0); m.cone(p[0], p[1], r0 * k, r1 * k, z0 * k + T.dz, h * k, mat); };
  T.light = (l, q, z, r, col, k) => { const p = w(l, q, z); m.light(p[0], p[1], p[2], r, col, k, 'lamp'); };
  T.dot = (l, q, z, c, e, n) => { const o = m.reset(); o.c = c; if (e) o.e = e; o.fine = true; const p = w(l, q, z); n = n || [0.4, 0.4, 0.8]; m.put(p[0], p[1], p[2], n[0], n[1], n[2]); };
  // Rad (Achse quer): Scheibe auf der Seite zur Kamera, Lauffläche rundum; ph = Bewegungsbild (Speichen drehen)
  T.wheel = (l, qc, zc, r, wd, hub, ph, ww) => {
    const vis = sv[0] + sv[1] > 0 ? 1 : -1, qf = qc + vis * wd / 2, n = [sv[0] * vis, sv[1] * vis]; ex(1);
    for (const dl of rng(-r, r, st5)) for (const dz of rng(-r, r, st5)) { const d = Math.hypot(dl, dz); if (d > r + 0.12) continue; const o = m.reset(), an = Math.atan2(dz, dl) + (ph ? 0.79 : 0);
      if (d > r * 0.62) { o.c = ww && d < r * 0.84 ? WHITE : mulc(TYRE, 0.95 + (Math.floor(an * 2.6 + 9) % 2) * 0.3); o.sp = 0.1; } else { const spk = Math.abs(Math.sin(an * 2)) < 0.5; o.c = d < r * 0.2 ? mulc(hub, 0.55) : spk ? hub : mulc(hub, 0.72); o.sp = 0.6; o.sh = 30; }
      const p = w(l + dl, qf, zc + dz); m.put(p[0], p[1], p[2], n[0], n[1], 0); }
    ex(0);
    for (let an = 0; an < 6.283; an += (st5 < 0.5 ? 0.18 : 0.36) / r) for (const dq of rng(-wd / 2, wd / 2, st5)) { const c = Math.cos(an), sn = Math.sin(an), o = m.reset(); o.c = mulc(TYRE, 0.8 + (Math.floor(an * r * 1.4 + (ph ? 0.5 : 0)) % 2) * 0.3); const p = w(l + c * r, qc + dq, zc + sn * r); m.put(p[0], p[1], p[2], f[0] * c, f[1] * c, sn); }
  };
  return T;
}
// kleine Figur als Punktmodell (Fahrer, Müllmänner): o = { top, legs, skin, hair, hat, sit, arm: 'up' | 'fwd' | 'side', k: Größe }
function man(T, l, q, z0, o) {
  const k = (o.k || 1) * (T.k !== 1 ? 1 : MK47) /* 47-MASS: Fahrer und Helfer im Figuren-Maß */, sk = o.skin || SKINS[0], top = o.top || BLUE, leg = o.legs || NAVY, hz = z0 + (o.sit ? 6.2 : 10) * k;
  if (!o.sit) for (const dq of [-0.75, 0.75]) T.tube([l, q + dq * k, z0], [l, q + dq * k, z0 + 4.6 * k], 0.62 * k, leg);
  else for (const dq of [-0.75, 0.75]) { T.tube([l, q + dq * k, z0 + 0.6 * k], [l + 2.4 * k, q + dq * k, z0 + 0.9 * k], 0.62 * k, leg); T.tube([l + 2.4 * k, q + dq * k, z0 + 0.9 * k], [l + 2.8 * k, q + dq * k, z0 - 2 * k], 0.55 * k, leg); }
  const tz = z0 + (o.sit ? 2.9 : 6.6) * k; T.ell(l, q, tz, 1.25 * k, 1.75 * k, 2.5 * k, (c, t, p, X, Y, Z) => { c.c = top; if (o.vest && Math.abs(Z - T.dz - tz) < 0.5 * k) c.c = lin('#f4f0c0'); });
  const sh = tz + 1.6 * k, arm = (sg, a) => { const e = a === 'up' ? [l + 0.6 * k, q + sg * 2.4 * k, sh + 3.4 * k] : a === 'fwd' ? [l + 3.2 * k, q + sg * 1.5 * k, sh - 0.8 * k] : a === 'back' ? [l - 1.6 * k, q + sg * 2.2 * k, sh - 1.6 * k] : [l + 0.3 * k, q + sg * 2.1 * k, sh - 3.2 * k]; T.tube([l, q + sg * 1.6 * k, sh], e, 0.5 * k, top); T.ell(e[0], e[1], e[2], 0.55 * k, 0.55 * k, 0.55 * k, c => { c.c = sk; }); };
  arm(-1, o.armL || o.arm); arm(1, o.armR || o.arm);
  T.ell(l, q, hz, 1.35 * k, 1.35 * k, 1.45 * k, (c, t, p, X, Y, Z) => { c.c = Z - T.dz > hz + 0.5 * k ? (o.hair || HAIRS[0]) : sk; });
  if (o.hat === 'cap') { T.ell(l, q, hz + 0.75 * k, 1.5 * k, 1.5 * k, 0.95 * k, c => { c.c = o.hatC || RED; }, hz + 0.6 * k); T.flat(l + 0.9 * k, q - 1 * k, l + 2.3 * k, q + 1 * k, hz + 0.7 * k, c => { c.c = mulc(o.hatC || RED, 0.8); }); }
  else if (o.hat === 'helmet') { T.ell(l, q, hz + 0.3 * k, 1.65 * k, 1.65 * k, 1.6 * k, (c, t, p, X, Y, Z) => { c.c = Math.abs(Z - T.dz - hz - 0.9 * k) < 0.3 * k ? WHITE : (o.hatC || RED); c.sp = 0.7; c.sh = 40; }, hz + 0.1 * k); }
  else if (o.hat === 'straw') { T.cyl(l, q, 2.3 * k, hz + 0.9 * k, hz + 1.1 * k, c => { c.c = STRAWD; }, c => { c.c = STRAW; }); T.ell(l, q, hz + 1.1 * k, 1.3 * k, 1.3 * k, 1.1 * k, c => { c.c = STRAW; }, hz + 1.1 * k); }
}

// ---------- Varianten: Angaben der Requisite ↔ eine Zahl ----------
const SCH = {}, TOPS = {}, INFO = {};
const frOf = (o, hz, n) => Math.floor((o.t || 0) * hz) % (n || 2);
const RUN = ['fr', 2, (x, o) => o.run ? frOf(o, 7) : 0], DIR = ['dir', 4];
const ix = (list, d) => x => { const i = list.indexOf(String(x == null ? list[d || 0] : x)); return i < 0 ? (d || 0) : i; };
function enc(name, o) { o = o || {}; let v = 0, mul = 1; for (const [k, n, fn] of SCH[name]) { let x = fn ? fn(o[k], o) : (o[k] === true ? 1 : o[k] | 0); x = x < 0 || !(x === x) ? 0 : x >= n ? n - 1 : x | 0; v += x * mul; mul *= n; } return v; }
function dec(name, v) { const s = {}; for (const [k, n] of SCH[name]) { s[k] = v % n; v = Math.floor(v / n); } return s; }
// D(name, Höhe, Schema, Baufunktion, Info): Info = { g: Gruppe, dirs: Zahl der Ansichten, sc: Maßstab }
const FNS = {};   /* 47-MASS */
const KA47 = { dog: 0.8, cat: 0.62, stork: 0.72, ducks: 0.75 };   /* 47-MASS: diese Tiere waren schon im alten Maß zu groß (Katze so lang wie ein Hund, Storch so hoch wie ein Mensch) */
function D(name, top, sch, fn, info) { FNS[name] = fn; SCH[name] = sch; TOPS[name] = top; INFO[name] = Object.assign({ g: 'prop', dirs: sch.some(q => q[0] === 'dir') ? 4 : 1 }, info); def('sl2_' + name, 1, 1, top, (m, v) => { const s = dec(name, v | 0), T = frame(m, s.dir || 0, 8, 8); if (INFO[name].sc !== VS) T.k = FS * (MK47 > 0.99 ? 1 : KA47[name] || 1); /* 47-MASS: Tiere, Requisiten, Moped/Rad im Figuren-Maß */ fn(m, s, T); }); }

// =====================================================================================================================
// 1. Fahrzeug-Baukasten
// =====================================================================================================================
const glassM = (d) => (o, s) => { o.c = ((s.u + (s.z - d.zF) * 0.8) % 4.4) < 0.9 ? GLASSL : GLASS; o.sp = 0.9; o.sh = 60; if (d.lights) { o.c = mixc(o.c, WARM, 0.22); o.e = E(WARM, 0.2); }
  if (d.heads) for (const h of d.heads) { const dd = s.F === 'f' || s.F === 'b' ? Math.hypot(s.q - h.q, s.z - h.z) : Math.hypot(s.l - h.l, s.z - h.z); if ((s.F === 'f' || s.F === 'b') && h.f !== s.F && h.f !== '*') continue; if (dd < h.r) { o.c = s.z > h.z + h.r * 0.25 ? h.hair : h.skin; if (h.veil && s.z > h.z - h.r * 0.2 && (s.F === 'b' || s.l < h.l)) o.c = WHITE; o.sp = 0.1; o.e = null; } } };
// Karosserie aus Abschnitten: secs = [{ l0, l1, zt, col?, ins?, zi?, win?: [z0, z1], pil?: [a…], rwin?, paint?(o, s, z), top?(o, s) }] von hinten nach vorn
function shell(T, d) {
  const m = T.m, hd = T.hd, n = d.secs.length, G = glassM(d), col = d.col, bob = d.bob || 0; T.dz = bob;
  const arch = (o, s) => { for (const wl of d.wheels) { const dd = Math.hypot(s.l - wl[0], s.z + bob - wl[1]); if (dd < wl[1] + 0.45 && s.z < wl[1] * 2 + 0.4) { o.c = BLACK; o.sp = 0.05; return true; } } return false; };
  d.secs.forEach((sc, i) => {
    const nx = d.secs[i + 1], pv = d.secs[i - 1], c0 = sc.col || col, len = sc.l1 - sc.l0;
    const mat = (lowPart) => (o, s) => { const z = s.z, side = s.F === 'r' || s.F === 'l';
      o.c = c0; o.sp = 0.5; o.sh = 40;
      if (z < d.zS) { o.c = d.sill || DARK2; o.sp = 0.2; }
      if (sc.win && z >= sc.win[0] && z <= sc.win[1]) {
        if (side) { const e = sc.pe === undefined ? 0.45 : sc.pe; let pil = s.a < e || s.a > s.w - e; if (sc.pil) for (const p of sc.pil) if (Math.abs(s.l - p) < (sc.pw || 0.3)) pil = true; if (!pil) G(o, s); else if (sc.pilC) o.c = sc.pilC; }
        else if (s.a > 0.45 && s.a < s.w - 0.45) { if (s.F === 'f' && !(nx && nx.zt >= sc.win[1]) && z > (nx ? nx.zt + 0.25 : 0)) G(o, s); else if (s.F === 'b' && sc.rwin !== 0 && !(pv && pv.zt >= sc.win[1]) && z > (pv ? pv.zt + 0.25 : 0) && z > (sc.rwin || 0)) G(o, s); } }
      if (sc.paint) sc.paint(o, s, z);
      if (s.F === 'f' && !nx && d.front) d.front(o, s, z); if (s.F === 'b' && !pv && d.back) d.back(o, s, z);
      if (side && lowPart) arch(o, s); };
    const topM = (o, s) => { o.c = mulc(c0, 1.1); o.sp = 0.45; o.sh = 30; if (sc.top) sc.top(o, s); };
    if (sc.ins) { T.box(sc.l0, 0, d.zF, sc.l1, d.Wd, sc.zi, mat(1), (o, s) => { o.c = mulc(c0, 1.04); o.sp = 0.4; }); T.box(sc.l0 + (sc.insB || 0), sc.ins, sc.zi, sc.l1 - (sc.insF || 0), d.Wd - sc.ins, sc.zt, mat(0), topM); }
    else T.box(sc.l0, sc.q0 || 0, sc.z0 || d.zF, sc.l1, d.Wd - (sc.q0 || 0), sc.zt, mat(1), topM);
  });
  T.dz = 0;
  for (const wl of d.wheels) for (const qc of [wl[2] === undefined ? 0.75 * u : wl[2], d.Wd - (wl[2] === undefined ? 0.75 * u : wl[2])]) T.wheel(wl[0], qc, wl[1], wl[1], wl[3] || 1.5 * u, d.hub || CHROME, d.fr, d.ww);
  if (d.lights) T.light(d.L + 4, d.Wd / 2, 2, 26, WARM, 0.75);
}
// Bug und Heck: Stoßstange, Scheinwerfer, Kühler bzw. Rücklichter, Nummernschild
const frontM = (d, o2) => (o, s, z) => { o2 = o2 || {}; const zb = d.zF + (o2.bh || 1.1 * u), hw = o2.hw || 2.1 * u, hz = o2.hz || [zb + 0.5 * u, zb + 2.4 * u], end = s.a < hw || s.a > s.w - hw;
  if (z < zb) { o.c = o2.bump || CHROME; o.sp = 0.8; o.sh = 50; return; }
  if (z >= hz[0] && z <= hz[1]) { if (end) { o.c = HEADL; o.e = E(WARM, d.lights ? 2.6 : 0.35); o.sp = 0.9; } else if (o2.grill !== 0) { o.c = (Math.floor(s.a * 2.01) % 2) ? (o2.grillC || DARK) : (o2.grillL || CHROMED); o.sp = 0.5; } } };
const backM = (d, o2) => (o, s, z) => { o2 = o2 || {}; const zb = d.zF + (o2.bh || 1.1 * u), hw = o2.hw || 1.7 * u, hz = o2.hz || [zb + 0.6 * u, zb + 2.2 * u], end = s.a < hw || s.a > s.w - hw;
  if (z < zb) { o.c = o2.bump || CHROME; o.sp = 0.8; o.sh = 50; return; }
  if (z >= hz[0] && z <= hz[1]) { if (end) { o.c = TAIL; o.e = E(lin('#ff3020'), d.lights ? 1.5 : 0.35); } else if (Math.abs(s.a - s.w / 2) < 1.5 * u && o2.plate !== 0) { o.c = WHITE; } } };
const headOf = (seed, l, q, z, f) => ({ l, q, z, r: 1.25 * u, f: f || 'f', skin: SKINS[Math.floor(hash(seed, 3, 91) * 3)], hair: HAIRS[Math.floor(hash(seed, 5, 92) * 5)] });
const VINFO = { g: 'veh', sc: VS };

// ---------- PKW (22×11×10): 5 Farben + own, old, white, taxi, school · deco, cans, dirty, parked, hood, pair ----------
const CARC = [RED, BLUE, lin('#d9a82e'), lin('#4a9a78'), lin('#8a62b4'), TEAL, lin('#a89468'), WHITE, YELLOW, WHITE], CARL = ['0', '1', '2', '3', '4', 'own', 'old', 'white', 'taxi', 'school'];
const LROW = ['#..', '#..', '#..', '#..', '###'];
D('car', 34, [DIR, RUN, ['liv', 10, ix(CARL)], ['lights', 2], ['parked', 2], ['hood', 2], ['deco', 2], ['cans', 3, (x, o) => x ? 1 + (o.run ? frOf(o, 6) : 0) : 0], ['dirty', 2], ['pair', 2]], (m, s, T) => {
  const L = 22 * u, Wd = 11 * u, col = CARC[s.liv], liv = CARL[s.liv], hd = T.hd, zF = 1.5 * u, belt = 5.7 * u, d = { L, Wd, zF, zS: 2.3 * u, col, fr: s.fr, lights: s.lights, wheels: [[4.6 * u, 2 * u], [17.2 * u, 2 * u]], hub: liv === 'old' ? CHROMED : CHROME };
  d.bob = s.fr ? 0.5 : 0; T.org(L / 2, Wd / 2); d.front = frontM(d); d.back = backM(d);
  d.heads = s.parked ? [] : [headOf(s.liv + 1, 11.2 * u, 3.2 * u, 7.9 * u, '*')];
  if (s.pair) { d.heads.push({ l: 7.2 * u, q: 3.4 * u, z: 7.8 * u, r: 1.25 * u, f: '*', skin: SKINS[0], hair: HAIRS[1], veil: 1 }); d.heads.push({ l: 7.2 * u, q: 7.4 * u, z: 7.9 * u, r: 1.25 * u, f: 'b', skin: SKINS[1], hair: HAIRS[2] }); }
  const paint = (o, s2, z) => { const side = s2.F === 'r' || s2.F === 'l'; if (z < d.zS) return;
    if (side && Math.abs(z - 3.9 * u) < 0.26 && liv !== 'old') { o.c = liv === 'own' ? WHITE : liv === 'school' ? RED : mixc(col, CHROME, 0.6); o.sp = 0.7; }
    if (liv === 'taxi' && side && z > 4.3 * u && z < 5.4 * u) o.c = (Math.floor(s2.l / (0.55 * u) + 0.01) + (z > 4.85 * u ? 1 : 0)) % 2 ? BLACK : YELLOW;
    if (liv === 'taxi' && side && z < 4.2 * u) lab(o, s2, hd, txt('TAXI'), 11 * u, 2.45 * u, BLACK);
    if (liv === 'old') { if (side && s2.l > 9.2 * u && s2.l < 13.4 * u && z < belt) o.c = lin('#8d9296'); const r = fbm(s2.l * 0.7 + 3, z * 0.9 + s2.q, 77, 2); if (r > 0.62 && z < 4.6 * u) { o.c = RUST; o.sp = 0.05; } }
    if (s.dirty) { const r = KORN(s2.l * 2, z * 2, 31), k = cl((4.6 * u - z) / (2.4 * u), 0, 1) * (0.55 + 0.45 * Math.cos((s2.l - 4.6 * u) * 0.5)); if (r < k * 0.9) { o.c = mulc(MUD, 0.8 + r * 0.5); o.sp = 0.03; } else o.sp = 0.2; }
    if (hd && side && (Math.abs(s2.l - 9.1 * u) < 0.2 || Math.abs(s2.l - 13.5 * u) < 0.2) && z < belt) o.c = mulc(o.c, 0.66);
    if (hd && side && Math.abs(s2.l - 9.9 * u) < 0.3 && Math.abs(z - 4.9 * u) < 0.2) { o.c = CHROME; o.sp = 0.9; }
    if (s.deco && side && Math.abs(s2.l - 9.9 * u) < 0.7 && z > 3.4 * u && z < 5.3 * u && ((s2.l + z) * 2 | 0) % 2 === 0) o.c = WHITE; };
  d.secs = [{ l0: 0, l1: 4.6 * u, zt: 5.4 * u, paint }, { l0: 4.6 * u, l1: 13.8 * u, zt: 10 * u, ins: 0.7 * u, zi: belt, insB: 0.5 * u, win: [6.4 * u, 9.3 * u], pil: [9.1 * u], paint, top: (o) => { if (liv === 'school' || liv === 'taxi') o.c = mulc(col, 1.1); } },
    { l0: 13.8 * u, l1: L, zt: 5.4 * u, paint, top: (o, s2) => { if (s.hood) { o.c = (Math.floor(s2.l * 1.6) + Math.floor(s2.q * 1.6)) % 3 ? DARK : CHROMED; o.sp = 0.3; } else if (s.deco) { const k = (s2.l - 13.8 * u) / (8.2 * u); if (Math.abs(Math.abs(s2.q - Wd / 2) - (1 - k) * Wd * 0.46) < 0.42) o.c = WHITE; } } }];
  shell(T, d); T.dz = d.bob;
  if (s.hood) { const a = [13.9 * u, 0.2, 5.5 * u], t = [18.6 * u, 0.2, 12 * u]; T.quad(a, [a[0], Wd - 0.2, a[2]], t, o => { o.c = mulc(col, 0.92); o.sp = 0.4; }); T.tube([18 * u, Wd - 0.8, 5.4 * u], [17.2 * u, Wd - 0.8, 10 * u], 0.18, CHROMED); }
  if (liv === 'taxi') T.box(8.4 * u, 3 * u, 10 * u, 10 * u, 8 * u, 11.7 * u, (o, s2) => { o.c = AMBER; o.e = E(AMBER, s.lights ? 1.6 : 0.4); if (s2.a > 0.5 && s2.a < s2.w - 0.5 && Math.abs(s2.z - 10.9 * u) < 0.3 && s2.F !== 'r' && s2.F !== 'l') { o.c = BLACK; o.e = null; } }, o => { o.c = mulc(AMBER, 1.1); o.e = E(AMBER, 0.3); });
  if (liv === 'school') T.box(8.4 * u, 3.4 * u, 10 * u, 9.4 * u, 7.6 * u, 13 * u, (o, s2) => { o.c = WHITE; if (s2.F === 'f' || s2.F === 'b') { if (!pic(o, s2, LROW, { '#': RED }, s2.w / 2, 10.3 * u, 0.5)) o.c = WHITE; } if (s2.z > 12.6 * u || s2.z < 10.25 * u) o.c = RED; }, o => { o.c = RED; });
  if (s.deco) { for (const q of [1.2 * u, Wd - 1.2 * u]) { T.ell(13.4 * u, q, 6.4 * u, 0.6, 0.6, 0.6, o => { o.c = WHITE; }); T.ell(13.4 * u, q, 5.9 * u, 0.35, 0.35, 0.5, o => { o.c = PINK; }); }
    for (const [dl, dq, c] of [[0, 0, WHITE], [-0.7, -0.6, PINK], [-0.7, 0.6, lin('#f4e08a')], [0.5, 0.5, PINK], [0.4, -0.6, WHITE]]) T.ell(L - 0.9 + dl, Wd / 2 + dq, 5.4 * u + 0.5, 0.55, 0.55, 0.5, o => { o.c = c; }); T.ell(L - 1.2, Wd / 2, 5.4 * u + 0.2, 1.3, 1.5, 0.3, o => { o.c = GREEN; }); }
  T.dz = 0;
  if (s.cans) { const hop = s.cans === 2; for (const [k, q] of [[0, 2.2 * u], [1, 5.6 * u], [2, 8.6 * u]]) { const l = -(2.2 + k * 0.9) * u - (k === 1 ? 1.2 : 0), z = 0.5 + ((hop ? k + 1 : k) % 2 ? 0.9 : 0); T.tube([0.2, Wd / 2 + (q - Wd / 2) * 0.4, 2.2 * u], [l, q, z], 0.12, o => { o.c = lin('#c8c0a8'); o.fine = true; }); T.tube([l - 0.5, q, z], [l + 0.5, q, z], 0.42, o => { o.c = k === 1 ? lin('#c0c6cc') : k ? RED : lin('#e8c040'); o.sp = 0.8; o.sh = 40; }); } }
}, VINFO);

// ---------- Oldtimer (24×11×10): Creme, Weinrot, Türkis, Chrom, Weißwandreifen ----------
const CLC = [CREAM, lin('#7e1f2c'), lin('#3fb0a8')];
D('classic', 34, [DIR, RUN, ['liv', 3], ['lights', 2]], (m, s, T) => {
  const L = 24 * u, Wd = 11 * u, col = CLC[s.liv], fen = mulc(col, 0.62), zF = 1.8 * u, d = { L, Wd, zF, zS: 2.5 * u, sill: fen, col, fr: s.fr, bob: s.fr ? 0.5 : 0, lights: s.lights, ww: 1, wheels: [[5 * u, 2.3 * u], [19.6 * u, 2.3 * u]] };
  T.org(L / 2, Wd / 2); d.heads = [{ l: 10.2 * u, q: 3 * u, z: 8.2 * u, r: 1.2 * u, f: '*', skin: SKINS[0], hair: lin('#6a5a48') }];
  d.front = (o, s2, z) => { const c = Math.abs(s2.a - s2.w / 2); if (z < zF + 1 * u) { o.c = CHROME; o.sp = 0.9; return; } if (c < 1.3 * u) { o.c = (Math.floor(s2.a * 2.01) % 2) ? CHROME : CHROMED; o.sp = 0.9; o.sh = 60; } };
  d.back = backM(d, { hw: 1.3 * u });
  const paint = (o, s2, z) => { if (z < d.zS) return; if ((s2.F === 'r' || s2.F === 'l') && Math.abs(z - 4.3 * u) < 0.26) { o.c = CHROME; o.sp = 0.95; o.sh = 70; } if (T.hd && (s2.F === 'r' || s2.F === 'l') && (Math.abs(s2.l - 8.3 * u) < 0.2 || Math.abs(s2.l - 12.8 * u) < 0.2) && z < 6 * u) o.c = mulc(o.c, 0.66); };
  d.secs = [{ l0: 0.8 * u, l1: 5.4 * u, zt: 5.6 * u, q0: 1.2 * u, paint }, { l0: 5.4 * u, l1: 13 * u, zt: 10 * u, ins: 1.5 * u, zi: 6 * u, insB: 0.3 * u, win: [6.7 * u, 9.2 * u], pil: [8.3 * u], paint, top: o => { o.c = mulc(lin('#2c2622'), 1.2); o.sp = 0.1; } },
    { l0: 13 * u, l1: 22.6 * u, zt: 6.2 * u, q0: 2.6 * u, paint, top: (o, s2) => { if (Math.abs(s2.q - Wd / 2) < 0.26) { o.c = CHROME; o.sp = 0.95; } } }];
  shell(T, d); T.dz = d.bob;
  // geschwungene Kotflügel, Trittbrett, runde Lampen, Kühlerfigur, Reserverad
  for (const q of [0.9 * u, Wd - 0.9 * u]) { for (const wl of d.wheels) T.ell(wl[0], q, wl[1] + 0.5 * u, 3.3 * u, 1.3 * u, 2.6 * u, (o, t, p, X, Y, Z) => { o.c = fen; o.sp = 0.7; o.sh = 50; if (Z - d.bob > wl[1] + 2.75 * u) o.c = mulc(col, 0.8); }, wl[1] + 1.5 * u);
    T.box(7.6 * u, q - 0.9 * u, 2.6 * u, 17 * u, q + 0.9 * u, 3 * u, o => { o.c = fen; }, o => { o.c = lin('#3a3028'); });
    T.ell(22.5 * u, q + (q < Wd / 2 ? 1.5 : -1.5) * u, 5.4 * u, 0.9 * u, 1 * u, 1 * u, (o, t, p, X, Y, Z) => { const fr = T.w(22.9 * u, 0, 0), dd = (X - fr[0]) * T.f[0] + (Y - fr[1]) * T.f[1]; if (dd > 0) { o.c = HEADL; o.e = E(WARM, s.lights ? 2.6 : 0.4); } else { o.c = CHROME; o.sp = 0.95; o.sh = 70; } }); }
  T.box(22.6 * u, 3.4 * u, zF + 1 * u, 23.2 * u, Wd - 3.4 * u, 6.6 * u, (o, s2) => { o.c = (Math.floor(s2.a * 2.01) % 2) ? CHROME : DARK; o.sp = 0.9; o.sh = 60; if (s2.z > 6.2 * u) o.c = CHROME; }, o => { o.c = CHROME; o.sp = 0.95; });
  T.dot(23 * u, Wd / 2, 7.1 * u, CHROME); T.wheel(0.5 * u, Wd / 2, 4.6 * u, 1.9 * u, 1.2 * u, col, 0, 1);
  T.tube([-0.2, 0.6 * u, 2.2 * u], [-0.2, Wd - 0.6 * u, 2.2 * u], 0.3, o => { o.c = CHROME; o.sp = 0.95; o.sh = 70; }); T.tube([L - 0.3, 0.8 * u, 2.2 * u], [L - 0.3, Wd - 0.8 * u, 2.2 * u], 0.3, o => { o.c = CHROME; o.sp = 0.95; o.sh = 70; });
  T.dz = 0;
}, VINFO);

// ---------- Kastenwagen (26×12×14): van (ware, post), icevan, ambulance ----------
const ARM = ['..##.', '.###.', '###..', '.##..', '.####', '..###'], HORN = ['......##', '.....###', '#######.', '.######.', '..#..#..', '...##...'], STAR = ['..#..', '#.#.#', '.###.', '#.#.#', '..#..'], APPLE = ['..g.', '.rr.', 'rrrr', 'rrrr', '.rr.'];
function vanBody(m, s, T, kind) {
  const L = 26 * u, Wd = 12 * u, hd = T.hd, zF = 1.6 * u, zT = 14 * u, bx = 16.5 * u, liv = kind === 'van' ? (s.liv ? 'post' : 'ware') : kind;
  const col = s.col ? s.col : liv === 'ware' ? CREAM : liv === 'post' ? NAVY : liv === 'icevan' ? lin('#fbeedc') : WHITE, d = { L, Wd, zF, zS: 2.5 * u, col, fr: s.fr, bob: s.fr ? 0.5 : 0, lights: s.lights, wheels: [[5 * u, 2.2 * u], [20.6 * u, 2.2 * u]] };
  T.org(L / 2, Wd / 2); d.front = frontM(d); d.back = backM(d, { plate: s.open ? 0 : 1 }); d.heads = s.col ? [] : [headOf(kind.length + s.liv, 18.6 * u, 3.4 * u, 9.6 * u, '*')];
  const boxP = (o, s2, z) => { const side = s2.F === 'r' || s2.F === 'l', a = s2.l; if (z < d.zS) return;
    if (s.col) { if (z > 3 * u && z < 4.4 * u) o.c = s.streif || WHITE; }   /* 74-MASS: Lieferwagen auf Grundstücken, ohne Aufschrift */
    else if (liv === 'ware') { if (z > 3 * u && z < 4.4 * u) o.c = GREEN; if (side) { lab(o, s2, hd, txt('VALLEY'), bx / 2, 9.2 * u, GREEND); lab(o, s2, hd, txt('GOODS'), bx / 2 + 1.2 * u, 5.2 * u, GREEND); if (hd) pic(o, s2, APPLE, { r: RED, g: GREEN }, 2.4 * u, 5.4 * u); } }
    else if (liv === 'post') { if (z > 3 * u && z < 4.2 * u) o.c = CREAM; if (side) { lab(o, s2, hd, txt('MAIL'), bx / 2, 5.6 * u, CREAM); pic(o, s2, HORN, { '#': GOLD }, bx / 2, 9.4 * u); } }
    else if (liv === 'icevan') { if (z < 5.4 * u) { o.c = PINK; if (z > 4.6 * u && (Math.floor(s2.u / (0.8 * u)) % 2)) o.c = col; } if (z > 12.6 * u) o.c = PINK;
      if (side && a > 3.4 * u && a < 13.6 * u && z > 6 * u && z < 10 * u) { const e = a < 3.9 * u || a > 13.1 * u || z < 6.5 * u || z > 9.5 * u; if (s.open) { o.c = e ? CHROMED : lin('#3a2a30'); if (!e && z < 7.4 * u) o.c = lin('#e8f4f6'); if (!e && z >= 7.4 * u && z < 8.6 * u && (Math.floor(a / (1.1 * u)) % 2 === 0)) o.c = [PINK, lin('#f4e08a'), lin('#8a5a3c'), lin('#bfe8d0')][Math.floor(a / (1.1 * u)) % 4]; } else { o.c = e ? CHROMED : mulc(col, 0.9); if (!e && Math.abs(z - 8 * u) < 0.2) o.c = CHROMED; } }
      if (side) lab(o, s2, hd, txt("FRED'S"), bx / 2, 10.4 * u, lin('#c8386a')); }
    else if (liv === 'ambulance') { if (z > 5 * u && z < 6.4 * u) o.c = ORANGE; if (side) pic(o, s2, STAR, { '#': BLUE }, bx / 2, 7.6 * u, T.hd ? 0.5 : 1); if (side && a > 11.5 * u && a < 15 * u && z > 8.8 * u && z < 11.6 * u) { o.c = GLASS; o.sp = 0.9; } }
    if (s2.F === 'b') { if (s.open) { o.c = lin('#2a2420'); o.sp = 0.02; if (z > d.zS + 0.4 && z < 6.5 * u) { const k = Math.floor(s2.a / (2.6 * u)); o.c = liv === 'post' ? [lin('#c8a060'), lin('#b0b8c0'), lin('#c8a060'), lin('#d8c8a0')][k % 4] : [WOOD, lin('#c8a060'), WOODD, WOOD][k % 4]; if (Math.abs(z - 4.4 * u) < 0.2) o.c = mulc(o.c, 0.7); } }
      else { if (Math.abs(s2.a - s2.w / 2) < 0.2 && z > d.zS + 0.5) o.c = mulc(col, 0.6); if (z > 8.4 * u && z < 11.4 * u && Math.abs(Math.abs(s2.a - s2.w / 2) - 2.6 * u) < 1.5 * u) { o.c = GLASS; o.sp = 0.9; } if (liv === 'ambulance' && z > 4.4 * u && z < 7.4 * u) pic(o, s2, STAR, { '#': BLUE }, s2.w / 2, 4.6 * u, T.hd ? 0.5 : 1); } } };
  const cabP = (o, s2, z) => { if (z < d.zS) return; if (liv === 'ware' && z > 3 * u && z < 4.4 * u) o.c = s.col ? s.streif || WHITE : GREEN; if (liv === 'post' && z > 3 * u && z < 4.2 * u) o.c = CREAM; if (liv === 'icevan' && z < 5.4 * u) o.c = PINK; if (liv === 'ambulance' && z > 5 * u && z < 6.4 * u) o.c = ORANGE; if (hd && (s2.F === 'r' || s2.F === 'l') && Math.abs(s2.l - bx - 0.3) < 0.2) o.c = mulc(o.c, 0.62); };
  d.secs = [{ l0: 0, l1: bx, zt: zT, paint: boxP }, { l0: bx, l1: 21.6 * u, zt: 12.4 * u, win: [8 * u, 11.2 * u], pe: 0.5, paint: cabP }, { l0: 21.6 * u, l1: L, zt: 7 * u, paint: cabP }];
  shell(T, d); T.dz = d.bob;
  if (s.open && liv !== 'icevan') for (const [q, dq] of [[0.1, -1.4 * u], [Wd - 0.1, 1.4 * u]]) T.quad([0, q, d.zS + 0.3], [-5.4 * u, q + dq, d.zS + 0.3], [0, q, zT - 0.3], (o, s2) => { o.c = mulc(col, 0.9); if (s2.v > 6 * u && s2.v < 9.4 * u && s2.u > 1 * u && s2.u < 4.4 * u) { o.c = GLASS; o.sp = 0.9; } });
  if (liv === 'icevan') {   // Schild FROSTY längs auf dem Dach, große Eistüte über dem Fahrerhaus, Klappe + Markise auf der Seite zur Kamera
    T.box(0.5 * u, Wd / 2 - 0.25, zT, bx - 0.3 * u, Wd / 2 + 0.25, zT + 3.6, (o, s2) => { o.c = lin('#c8386a'); if (s2.F === 'r' || s2.F === 'l') { if (!lab(o, s2, hd, txt('FROSTY'), s2.w / 2, zT + 0.5, WHITE) && (s2.z > zT + 3.3 || s2.z < zT + 0.2)) o.c = WHITE; } }, o => { o.c = WHITE; });
    const cl2 = 19 * u, cz = 12.4 * u, wob = s.cone ? 0.35 : 0; T.cone(cl2, Wd / 2, 0.3, 1.9, cz, 3.6, (o, t, k) => { o.c = (Math.floor(t * 3 + k * 5) % 2) ? lin('#d8a25a') : lin('#b87a34'); });
    for (const [dl, dz, r, c] of [[0, 4.4, 2.2, PINK], [wob, 6.6, 1.8, lin('#fff6e0')], [wob * 1.6, 8.2, 1.3, lin('#bfe8d0')]]) T.ell(cl2 + dl, Wd / 2, cz + dz, r, r, r * 0.85, o => { o.c = c; o.sp = 0.3; }); T.ell(cl2 + wob * 1.8, Wd / 2, cz + 9.5, 0.55, 0.55, 0.55, o => { o.c = RED; o.sp = 0.8; });
    if (s.open) { const vis = T.s[0] + T.s[1] > 0 ? 1 : -1, q0 = vis > 0 ? Wd : 0; T.quad([3.4 * u, q0, 10 * u], [13.6 * u, q0, 10 * u], [3.4 * u, q0 + vis * 3.2, 8.6 * u], (o, s2) => { o.c = (Math.floor(s2.u / 1.05) % 2) ? PINK : WHITE; if (s2.v > 3.1) o.c = lin('#c8386a'); }); T.box(3.4 * u, q0 + (vis > 0 ? 0 : -1), 6 * u - 0.3, 13.6 * u, q0 + (vis > 0 ? 1 : 0), 6 * u, o => { o.c = CHROMED; }, o => { o.c = CHROME; o.sp = 0.8; }); } }
  if (liv === 'ambulance') { const on = s.light, ph = s.light === 2; T.box(17.2 * u, 2.4 * u, 12.4 * u, 18.6 * u, Wd - 2.4 * u, 12.4 * u + 1.1, (o, s2) => { const left = (s2.F === 'f' || s2.F === 'b' ? s2.a < s2.w / 2 : true) !== ph; o.c = on ? mixc(BLUEL, WHITE, left ? 0.6 : 0.1) : mulc(BLUEL, 0.55); o.e = on ? E(BLUEL, left ? 4 : 1.2) : E(BLUEL, 0.1); o.sp = 0.8; }, (o, s2) => { const left = (s2.q < Wd / 2) !== ph; o.c = on ? mixc(BLUEL, WHITE, left ? 0.6 : 0.1) : mulc(BLUEL, 0.55); o.e = on ? E(BLUEL, left ? 4 : 1.2) : E(BLUEL, 0.1); });
    if (on) T.light(18 * u, ph ? Wd + 3 : -3, 12, 30, BLUEL, 0.9); }
  T.dz = 0;
}
const LIGHT = ['light', 3, (x, o) => x ? 1 + frOf(o, 4) : 0];
D('van', 40, [DIR, RUN, ['liv', 2, ix(['ware', 'post'])], ['lights', 2], ['open', 2]], (m, s, T) => vanBody(m, s, T, 'van'), VINFO);
D('icevan', 46, [DIR, RUN, ['lights', 2], ['open', 2], ['cone', 2, (x, o) => x || o.open ? frOf(o, 3) : 0]], (m, s, T) => vanBody(m, s, T, 'icevan'), VINFO);
D('ambulance', 40, [DIR, RUN, ['lights', 2], ['open', 2], LIGHT], (m, s, T) => vanBody(m, s, T, 'ambulance'), VINFO);

// ---------- LKW (34×13×17): truck (move, fest), binlorry, fireengine ----------
function lorry(m, s, T, kind) {
  const L = 34 * u, Wd = 13 * u, hd = T.hd, zF = 1.9 * u, bx = 24 * u, eg = s.eig /* 74-REST: Laster auf Grundstücken (WART.PARK.laster) { col, box, txt: [Zeilen], txtC, korn } */, liv = eg ? 'eig' : kind === 'truck' ? (s.liv ? 'fest' : 'move') : kind, zT = (eg ? (eg.korn ? 10.5 : 17) : liv === 'fireengine' ? 12.5 : liv === 'binlorry' ? 16 : 17) * u;
  const col = eg ? eg.col : liv === 'move' ? lin('#d8482e') : liv === 'fest' ? lin('#3f7a8e') : liv === 'binlorry' ? GREEN : RED, bcol = eg ? eg.box : liv === 'move' ? CREAM : liv === 'fest' ? WHITE : col;
  const d = { L, Wd, zF, zS: 3 * u, col, fr: s.fr, bob: s.fr ? 0.5 : 0, lights: s.lights, wheels: [[6 * u, 2.5 * u, 0.9 * u, 2.2 * u], [28.6 * u, 2.5 * u]] };
  T.org(L / 2, Wd / 2); d.front = frontM(d, { bump: liv === 'fireengine' ? CHROME : DARK2 }); d.back = backM(d, { plate: s.open ? 0 : 1, bump: DARK2 }); d.heads = s.leer ? [] : [headOf(kind.length * 3 + s.liv, 27 * u, 3.6 * u, 10.6 * u, '*')];
  const boxP = (o, s2, z) => { const side = s2.F === 'r' || s2.F === 'l', a = s2.l; if (z < d.zS) return; o.c = bcol;
    if (eg) { const r = s2.u % (2.4 * u); if (eg.korn) { o.c = mulc(bcol, (z % (2 * u)) < 0.4 ? 0.72 : r < 0.5 ? 0.86 : 1); o.sp = 0.08; } else { if (r < 0.4) o.c = mulc(bcol, 0.88); if (z < 4.4 * u || z > zT - 1 * u) o.c = mulc(bcol, 0.78); if (side && eg.txt) eg.txt.forEach((t, i) => lab(o, s2, hd, txt(t), bx / 2, (eg.txt.length > 1 ? 10.6 - i * 5.6 : 8) * u, eg.txtC)); } }
    else if (liv === 'move') { if (z < 4.6 * u || z > 15.8 * u) o.c = col; if (side) { lab(o, s2, hd, txt('STRONG'), bx / 2, 10.6 * u, col); lab(o, s2, hd, txt('ARMS'), bx / 2, 6.2 * u, col); if (hd) for (const ac of [2.8 * u, bx - 2.8 * u]) pic(o, s2, ARM, { '#': lin('#e8b890') }, ac, 7.6 * u); else if (Math.abs(z - 9 * u) < 1 && Math.abs(Math.abs(a - bx / 2) - bx / 2 + 2.8 * u) < 1) o.c = lin('#e8b890'); } }
    else if (liv === 'fest') { if (z > 6 * u) { o.c = (Math.floor(s2.u / (1.6 * u)) % 2) ? lin('#3f9a5a') : WHITE; o.sp = 0.08; if (z < 6.8 * u) o.c = mulc(o.c, 0.8); } else o.c = WOOD; }
    else if (liv === 'binlorry') { o.c = (a % (3.4 * u)) < 0.5 ? GREEND : col; if (z > 12 * u && z < 13.2 * u) o.c = lin('#f0e8c8'); if (side && hd && z > 6 * u && z < 9 * u && Math.abs(a - bx * 0.55) < 3 * u && ((a + z) * 2 | 0) % 2 === 0 && Math.abs(z - 7.5 * u) < 0.5) o.c = lin('#f0e8c8'); }
    else if (liv === 'fireengine') { if (z > 5.4 * u && z < 6.4 * u) o.c = WHITE; if (side) { if (z < 5.2 * u && z > 3.3 * u && a > 9 * u && a < 22.6 * u) { const k = (a - 9 * u) % (4.6 * u); o.c = k < 0.4 ? DARK2 : (Math.floor(z * 2.6) % 2 ? CHROME : CHROMED); o.sp = 0.7; } lab(o, s2, hd, txt('FOGWICK'), bx / 2 + 0.6 * u, 9.6 * u - 0.6, GOLD); lab(o, s2, hd, txt('VOL.FIRE'), bx / 2 + 0.6 * u, 6.9 * u, GOLD); } }
    if (s2.F === 'b' && liv !== 'binlorry') { if (s.open) { o.c = lin('#2a2420'); o.sp = 0.02; if (z < 9 * u && z > 4 * u) { const k = Math.floor(s2.a / (2.9 * u)); o.c = [WOOD, lin('#c8a060'), lin('#9aa4b0'), WOODD][k % 4]; if (Math.abs(z - 6.4 * u) < 0.2 || z > 8.6 * u) o.c = mulc(o.c, 0.7); } } else if (liv !== 'fest' && (Math.abs(s2.a - s2.w / 2) < 0.2 || z > zT - 0.5)) o.c = mulc(bcol, 0.6); } };
  const cabP = (o, s2, z) => { if (z < d.zS) return; if (liv === 'fireengine' && z > 5.4 * u && z < 6.4 * u) o.c = WHITE; if (liv === 'move' && (s2.F === 'r' || s2.F === 'l') && hd && z > 5 * u && z < 7.6 * u) lab(o, s2, hd, txt('2'), 27.6 * u, 5 * u, CREAM); if (hd && (s2.F === 'r' || s2.F === 'l') && Math.abs(s2.l - 24.9 * u) < 0.2) o.c = mulc(o.c, 0.62); };
  const tailL = liv === 'binlorry' ? 5.5 * u : 0;
  d.secs = [{ l0: tailL, l1: bx, zt: zT, col: bcol, paint: boxP, top: (o, s2) => { if (liv === 'fest') o.c = (Math.floor(s2.l / (1.6 * u)) % 2) ? lin('#3f9a5a') : WHITE; if (eg && eg.korn && s2.l > 1 * u && s2.l < bx - 1 * u && s2.q > 1 * u && s2.q < Wd - 1 * u) { const n = fbm(s2.l * 1.3, s2.q * 1.3, 77, 2); o.c = mulc(lin('#e0b848'), 0.78 + n * 0.45); o.sp = 0.03; } } }, { l0: bx, l1: 24.5 * u, zt: 4.4 * u, col: DARK2, q0: 1.5 * u }, { l0: 24.5 * u, l1: 30 * u, zt: 13.2 * u, win: [8.8 * u, 12 * u], pe: 0.5, paint: cabP }, { l0: 30 * u, l1: L, zt: 7.6 * u, paint: cabP }];
  if (tailL) d.secs.unshift({ l0: 0, l1: tailL, zt: 7 * u, col: GREEND, paint: (o, s2, z) => { if (z > d.zS && s2.F === 'b') { o.c = (Math.floor((s2.a + z) * 1.2) % 2) ? YELLOW : BLACK; if (z > 4.6 * u) o.c = DARK; } } });
  shell(T, d); T.dz = d.bob;
  if (liv === 'move' || liv === 'fest') { if (s.open) T.quad([0, 1.2 * u, 3.4 * u], [-8 * u, 1.2 * u, 0.2 - d.bob], [0, Wd - 1.2 * u, 3.4 * u], (o, s2) => { o.c = (Math.floor(s2.u * 1.3) % 2) ? CHROMED : mulc(CHROMED, 0.8); o.sp = 0.5; }); }
  if (liv === 'fest') { const vis = T.s[0] + T.s[1] > 0 ? Wd + 0.1 : -0.1, cs = [RED, YELLOW, BLUE, lin('#f29ab8'), lin('#3f9a5a')]; for (let k = 0; k < 9; k++) { const l = (1.6 + k * 2.6) * u; for (let j = 0; j < 3; j++) for (let i = -1 + j * 0.5; i <= 1 - j * 0.5; i += 0.5) T.dot(l + i, vis, zT - 0.3 - j * 0.6, cs[k % 5]); } }
  if (liv === 'binlorry') {   // Schütte (kippt in 3 Bildern), zwei Mann auf dem Tritt
    const an = [0.25, 0.8, 1.35][s.tip], hl = 0.3, hz = 7 * u; T.quad([hl, 1 * u, hz], [hl - Math.cos(an) * 5 * u, 1 * u, hz + Math.sin(an) * 5 * u], [hl, Wd - 1 * u, hz], (o, s2) => { o.c = (s2.u < 0.5 || s2.v < 0.5 || s2.v > s2.h - 0.5) ? DARK2 : mulc(CHROMED, 0.85); o.sp = 0.5; });
    T.quad([tailL, 0, 7 * u], [tailL, 0, zT], [tailL, Wd, 7 * u], o => { o.c = GREEND; }); T.box(-2.4 * u, 0.6 * u, 1.6 * u, 0, Wd - 0.6 * u, 2 * u, o => { o.c = DARK2; }, o => { o.c = CHROMED; });
    if (s.riders) { man(T, -1.2 * u, 2.2 * u, 2 * u, { k: 0.74, top: ORANGE, vest: 1, legs: NAVY, hat: 'cap', hatC: ORANGE, armR: 'fwd', skin: SKINS[1] }); if (s.riders > 1) man(T, -1.2 * u, Wd - 2.2 * u, 2 * u, { k: 0.74, top: ORANGE, vest: 1, legs: NAVY, hat: 'cap', hatC: YELLOW, armL: 'fwd', hair: HAIRS[2] }); } }
  if (liv === 'fireengine') { for (const q of [4.4 * u, Wd - 4.4 * u]) T.tube([1 * u, q, zT + 0.9], [23 * u, q, zT + 0.9], 0.28, o => { o.c = CHROME; o.sp = 0.9; o.sh = 60; }); for (let l = 2 * u; l < 23 * u; l += 1.5 * u) T.tube([l, 4.4 * u, zT + 0.9], [l, Wd - 4.4 * u, zT + 0.9], 0.2, o => { o.c = CHROMED; o.sp = 0.8; });
    T.cyl(3.4 * u, 2.4 * u, 1.3, zT, zT + 1.4, (o, a, z) => { o.c = (Math.floor(a * 2) % 2) ? lin('#d8c890') : lin('#b8a468'); }, o => { o.c = RED; });
    const on = s.light, ph = s.light === 2; for (const [q, k] of [[2.6 * u, 0], [Wd - 2.6 * u, 1]]) { const hot = on && (k === 1) === ph; T.ell(27.2 * u, q, 13.2 * u + 0.7, 0.9, 0.9, 0.9, o => { o.c = on ? mixc(TAIL, WHITE, hot ? 0.6 : 0.05) : mulc(TAIL, 0.7); o.e = on ? E(lin('#ff3828'), hot ? 4 : 1) : E(TAIL, 0.1); o.sp = 0.8; }); } if (on) T.light(27 * u, ph ? Wd + 3 : -3, 12, 30, lin('#ff4030'), 0.9); }
  T.dz = 0;
}
D('truck', 44, [DIR, RUN, ['liv', 2, ix(['move', 'fest'])], ['lights', 2], ['open', 2]], (m, s, T) => lorry(m, s, T, 'truck'), VINFO);
D('binlorry', 44, [DIR, RUN, ['lights', 2], ['riders', 3], ['tip', 3, (x, o) => x ? [1, 2, 2, 1][frOf(o, 3, 4)] : 0]], (m, s, T) => lorry(m, s, T, 'binlorry'), VINFO);
D('fireengine', 40, [DIR, RUN, ['lights', 2], LIGHT], (m, s, T) => lorry(m, s, T, 'fireengine'), VINFO);

// ---------- Sattelzug (52×14×19) „Long Haul Lines“ ----------
D('bigtruck', 48, [DIR, RUN, ['lights', 2], ['puff', 3, (x, o) => o.run ? 0 : 1 + frOf(o, 2.5)]], (m, s, T) => {
  const L = 52 * u, Wd = 14 * u, hd = T.hd, zF = 2 * u, col = lin('#2f5fa8'), d = { L, Wd, zF, zS: 3.2 * u, col, fr: s.fr, bob: s.fr ? 0.5 : 0, lights: s.lights, wheels: [[3.6 * u, 2.6 * u, 0.9 * u, 2.2 * u], [8.8 * u, 2.6 * u, 0.9 * u, 2.2 * u], [36.4 * u, 2.6 * u, 0.9 * u, 2.2 * u], [47.6 * u, 2.6 * u]] };
  T.org(L / 2, Wd / 2); d.front = frontM(d, { hz: [zF + 2 * u, zF + 4.6 * u], grillL: CHROME }); d.back = backM(d, { bump: DARK2 }); d.heads = [headOf(7, 42.6 * u, 4 * u, 12 * u, '*')];
  const tl0 = 0, tl1 = 34 * u, tz0 = 5.2 * u, tz1 = 19 * u;
  const tr = (o, s2, z) => { const side = s2.F === 'r' || s2.F === 'l'; o.c = WHITE; o.sp = 0.35; if (z < tz0 + 0.5 || z > tz1 - 0.5) o.c = CHROMED; else if (z > tz0 + 1.2 * u && z < tz0 + 2.4 * u) o.c = RED; else if (z > tz0 + 2.4 * u && z < tz0 + 3.2 * u) o.c = col;
    if (side) { lab(o, s2, hd, txt('LONG HAUL'), 17 * u, 13.6 * u, col); lab(o, s2, hd, txt('LINES'), 17 * u, 9.6 * u, RED); if (hd && (s2.l % (5.6 * u)) < 0.3 && z > tz0 + 3.4 * u && o.c === WHITE) o.c = mulc(WHITE, 0.9); if (z > tz1 - 1.1 && z < tz1 - 0.5 && (s2.l % (6.6 * u)) < 0.6) { o.c = AMBER; o.e = E(AMBER, s.lights ? 2.2 : 0.3); } }
    if (s2.F === 'b') { if (Math.abs(s2.a - s2.w / 2) < 0.2) o.c = CHROMED; if (z < tz0 + 1.6 * u) o.c = (Math.floor((s2.a + z) * 1.1) % 2) ? RED : WHITE; } };
  const cabP = (o, s2, z) => { if (z < d.zS) return; if (z > 6.4 * u && z < 7.4 * u) o.c = WHITE; if (z > 7.4 * u && z < 8 * u) o.c = RED; if (hd && (s2.F === 'r' || s2.F === 'l') && Math.abs(s2.l - 39.4 * u) < 0.2) o.c = mulc(o.c, 0.62); };
  d.secs = [{ l0: tl0 + 1 * u, l1: 44 * u, zt: 4.6 * u, col: DARK2, q0: 2.4 * u }, { l0: 35.2 * u, l1: 39 * u, zt: 15.6 * u, paint: cabP }, { l0: 39 * u, l1: 45 * u, zt: 15 * u, win: [10 * u, 13.6 * u], pe: 0.5, paint: cabP }, { l0: 45 * u, l1: L, zt: 9.4 * u, q0: 1.2 * u, paint: cabP }];
  shell(T, d); T.dz = d.bob;
  T.box(tl0, 0.3 * u, tz0, tl1, Wd - 0.3 * u, tz1, (o, s2) => tr(o, s2, s2.z), o => { o.c = lin('#e4e2d8'); o.sp = 0.3; });
  for (const q of [1.2 * u, Wd - 1.2 * u]) { T.tube([34.8 * u, q, 4.6 * u], [34.8 * u, q, 19.6 * u], 0.42, o => { o.c = CHROME; o.sp = 0.95; o.sh = 70; }); if (s.puff) { const k = s.puff - 1; T.ell(34.8 * u - 0.4 - k, q, 19.6 * u + 1.4 + k * 1.3, 1 + k * 0.5, 1 + k * 0.5, 0.9 + k * 0.4, o => { o.c = mulc(lin('#b8b8bc'), k ? 1.1 : 0.9); }); } }
  for (const q of [3.4 * u, Wd - 3.4 * u]) T.tube([24 * u, q, 0], [24 * u, q, tz0], 0.3, o => { o.c = DARK2; });
  for (const q of [0.4 * u, Wd - 0.4 * u]) { T.ell(47.6 * u, q, 5.4 * u, 3.3 * u, 1.1 * u, 1.6 * u, o => { o.c = col; o.sp = 0.6; }, 5 * u); T.cyl(38 * u, q, 0.9, 3.4 * u, 6.2 * u, o => { o.c = CHROME; o.sp = 0.95; o.sh = 70; }, o => { o.c = CHROME; }); }
  if (s.lights) for (const q of [3 * u, Wd / 2, Wd - 3 * u]) T.dot(44.6 * u, q, 15 * u + 0.4, AMBER, E(AMBER, 3));
  T.dz = 0;
}, VINFO);

// ---------- Busse: Schulbus (44×13×17) und Reisebus (48×13×18) ----------
const KIDH = [HAIRS[1], HAIRS[0], HAIRS[3], HAIRS[2], HAIRS[1], HAIRS[0]];
function busBody(m, s, T, kind) {
  const sb = kind === 'schoolbus', L = (sb ? 44 : 48) * u, Wd = 13 * u, hd = T.hd, zF = 2 * u, zT = (sb ? 17 : 18) * u, hl = sb ? 38 * u : L, col = sb ? lin('#f2b21c') : WHITE, w0 = (sb ? 10 : 9.4) * u, w1 = (sb ? 14.2 : 15.2) * u, teal = lin('#2f9a9a');
  const d = { L, Wd, zF, zS: 3 * u, col, fr: s.fr, bob: s.fr ? 0.5 : 0, lights: s.lights, wheels: [[8 * u, 2.6 * u, 0.9 * u, 2 * u], [(sb ? 35.5 : 40) * u, 2.6 * u]] };
  T.org(L / 2, Wd / 2); d.front = frontM(d, { bump: sb ? BLACK : CHROME, grill: sb ? 1 : 0 }); d.back = backM(d, { bump: sb ? BLACK : CHROME });
  d.heads = [Object.assign(headOf(sb ? 4 : 9, hl - 3.4 * u, 3.6 * u, (w0 + w1) / 2 - 0.2, '*'), sb ? {} : { hair: lin('#28201c') })];
  const nK = s.kids || 0; for (let k = 0; k < nK; k++) d.heads.push({ l: (4.6 + k * 4.6) * u + 1.5 * u, q: Wd / 2, z: w0 + 1.15 * u, r: 1.05 * u, f: 'x', skin: SKINS[k % 3], hair: KIDH[k] });
  const dl0 = hl - 6.6 * u, dl1 = hl - 2.4 * u;
  const P2 = (o, s2, z) => { const side = s2.F === 'r' || s2.F === 'l', a = s2.l; if (z < d.zS) return;
    if (sb) { if (Math.abs(z - 9 * u) < 0.3 || Math.abs(z - 5.2 * u) < 0.3 || Math.abs(z - 3.8 * u) < 0.2) o.c = BLACK; if (side) lab(o, s2, hd, txt('SCHOOL BUS'), 17 * u, 5.9 * u, BLACK); if (z > zT - 1.2 * u && (s2.F === 'f' || s2.F === 'b')) { const e = s2.a < 2 * u || s2.a > s2.w - 2 * u, hot = s.flash && ((s2.a < s2.w / 2) === (s.flash === 2)); if (e) { o.c = s.flash ? mixc(TAIL, WHITE, hot ? 0.5 : 0) : mulc(TAIL, 0.7); o.e = E(lin('#ff3020'), s.flash ? (hot ? 3.6 : 0.6) : 0.15); } else if (Math.abs(s2.a - s2.w / 2) < 2.6 * u) o.c = BLACK; } }
    else { const k = (a / L); if (z > (4.4 + k * 3) * u && z < (5.6 + k * 3) * u) o.c = teal; else if (z > (3.4 + k * 3) * u && z < (4.4 + k * 3) * u) o.c = ORANGE; if (side) lab(o, s2, hd, txt('VALLEY VIEW TOURS'), L / 2 - 1 * u, 6.9 * u - (hd ? 0 : 0), NAVY); if (z > w1 + 0.6 * u) o.c = teal; }
    if (side && a > dl0 && a < dl1 && z > d.zS && z < w1 + 0.4 * u) { const e = a < dl0 + 0.4 || a > dl1 - 0.4 || z > w1; if (s.open) { o.c = e ? BLACK : lin('#3a3028'); o.sp = 0.03; if (!e && z < 4.4 * u) o.c = CHROMED; if (!e && z >= 4.4 * u && z < 5.8 * u && a > dl0 + 1.4 * u) o.c = mulc(CHROMED, 0.8); } else { o.c = e || Math.abs(a - (dl0 + dl1) / 2) < 0.2 ? BLACK : (z > 5 * u ? GLASS : mulc(col, 0.92)); if (!e && z > 5 * u) o.sp = 0.9; } } };
  const pil = []; for (let l = 4.6 * u; l < hl - 7 * u; l += 4.6 * u) pil.push(l);
  d.secs = [{ l0: 0, l1: hl, zt: zT, win: [w0, w1], pil: pil.concat([dl0, dl1]), pw: sb ? 0.4 : 0.26, pe: 1.2 * u, pilC: sb ? null : BLACK, rwin: w0, paint: P2, top: (o, s2) => { o.c = sb ? mulc(col, 1.08) : lin('#e8e6dc'); if (!sb && s2.l > 10 * u && s2.l < 20 * u && Math.abs(s2.q - Wd / 2) < 2.4 * u) o.c = CHROMED; } }];
  if (sb) d.secs.push({ l0: hl, l1: L, zt: 8.4 * u, q0: 1.1 * u, paint: (o, s2, z) => { if (z > d.zS && Math.abs(z - 5.2 * u) < 0.3) o.c = BLACK; } });
  // Kinder-Köpfe sitzen in den Seitenfenstern (f: 'x' = nur Seiten)
  for (const h of d.heads) if (h.f === 'x') h.f = '-';
  shell(T, d); T.dz = 0;
}
D('schoolbus', 44, [DIR, RUN, ['lights', 2], ['open', 2], ['flash', 3, (x, o) => x ? 1 + frOf(o, 3) : 0], ['kids', 7]], (m, s, T) => busBody(m, s, T, 'schoolbus'), VINFO);
D('coach', 44, [DIR, RUN, ['lights', 2], ['open', 2]], (m, s, T) => busBody(m, s, T, 'coach'), VINFO);

// ---------- Traktor (24×13×16) mit Anhänger (+26), Schneeschild, Blinklicht ----------
const TRL = ['0', 'empty', 'half', 'hay'];
D('tractor', 44, [DIR, RUN, ['lights', 2], ['trailer', 4, x => x === 1 || x === true ? 1 : Math.max(0, TRL.indexOf(String(x)))], ['plough', 2], ['beacon', 3, (x, o) => x ? 1 + frOf(o, 3) : 0], ['wave', 3, (x, o) => x ? 1 + frOf(o, 3) : 0], ['puff', 2, (x, o) => frOf(o, 3)]], (m, s, T) => {
  const L = 24 * u, Wd = 13 * u, tl = s.trailer ? 29 * u : 0, R = 4.3 * u, r = 2.3 * u, red = s.col || lin('#c8322a'), redD = s.col ? mulc(s.col, 0.62) : lin('#8e2018'), FG = s.col2 || lin('#e8d8a0') /* 74-MASS: Händler-Traktoren in Markenfarbe, ohne Fahrer */, bob = s.fr ? 0.5 : 0;
  T.org((L - tl) / 2, Wd / 2);
  T.wheel(5.4 * u, 1.5 * u, R, R, 2.6 * u, FG, s.fr); T.wheel(5.4 * u, Wd - 1.5 * u, R, R, 2.6 * u, FG, s.fr); T.wheel(19.6 * u, 2.6 * u, r, r, 1.5 * u, FG, s.fr); T.wheel(19.6 * u, Wd - 2.6 * u, r, r, 1.5 * u, lin('#e8d8a0'), s.fr);
  T.dz = bob;
  T.box(2 * u, 4.6 * u, 3 * u, 11 * u, Wd - 4.6 * u, 6.4 * u, o => { o.c = DARK2; }, o => { o.c = DARK; });
  T.box(10.4 * u, 4.2 * u, 4.2 * u, 23.4 * u, Wd - 4.2 * u, 9 * u, (o, s2) => { o.c = red; o.sp = 0.5; o.sh = 40; if (s2.z < 5.2 * u) o.c = DARK2; if ((s2.F === 'r' || s2.F === 'l') && s2.a > 2 * u && s2.a < 10 * u && s2.z > 5.8 * u && s2.z < 7.8 * u && (Math.floor(s2.a * 1.6) % 2)) o.c = redD;
    if (s2.F === 'f') { o.c = (Math.floor(s2.z * 2.01) % 2) ? DARK : CHROMED; if (s2.z > 8.2 * u) o.c = red; if (s2.z < 5.2 * u) o.c = DARK2; if (s2.z > 5.6 * u && s2.z < 6.8 * u && (s2.a < 0.8 || s2.a > s2.w - 0.8)) { o.c = HEADL; o.e = E(WARM, s.lights ? 2.6 : 0.3); } } }, o => { o.c = mulc(red, 1.1); o.sp = 0.5; });
  for (const q of [1.5 * u, Wd - 1.5 * u]) T.ell(5.4 * u, q, R + 0.4 * u, 5 * u, 1.9 * u, 4.6 * u, (o, t, p, X, Y, Z) => { o.c = Z - bob > 2 * R + 0.2 ? red : redD; o.sp = 0.5; }, R + 2.6 * u);
  T.tube([17 * u, Wd / 2 + 1.4 * u, 9 * u], [17 * u, Wd / 2 + 1.4 * u, 13.4 * u], 0.36, o => { o.c = DARK; o.sp = 0.5; }); if (s.puff && (s.fr || 1)) T.ell(17 * u - 0.6, Wd / 2 + 1.4 * u, 13.4 * u + 1.3, 1, 1, 0.8, o => { o.c = lin('#a8a8ac'); });
  for (const [l, q] of [[2.4 * u, 2.6 * u], [2.4 * u, Wd - 2.6 * u], [10.4 * u, 3.4 * u], [10.4 * u, Wd - 3.4 * u]]) T.tube([l, q, 7 * u], [l, q, 15 * u], 0.3, o => { o.c = DARK; });
  T.box(1.6 * u, 2 * u, 15 * u, 11.4 * u, Wd - 2 * u, 16 * u, o => { o.c = redD; }, o => { o.c = red; o.sp = 0.4; });
  if (!s.leer) man(T, 6 * u, Wd / 2, 6.6 * u, { k: 0.74, sit: 1, top: lin('#4a78b0'), legs: lin('#3a5a8a'), hat: 'straw', arm: 'fwd', armR: s.wave ? (s.wave === 2 ? 'up' : 'side') : 'fwd', skin: SKINS[1] });
  T.tube([9 * u, Wd / 2, 8.6 * u], [10.2 * u, Wd / 2, 10.4 * u], 0.25, o => { o.c = DARK; });
  if (s.beacon) { const hot = s.beacon === 2; T.ell(6.4 * u, Wd / 2, 16 * u + 0.8, 0.8, 0.8, 0.9, o => { o.c = mixc(AMBER, WHITE, hot ? 0.6 : 0.1); o.e = E(AMBER, hot ? 4.2 : 1.2); }); T.light(6 * u, hot ? Wd + 3 : -3, 12, 28, AMBER, 0.8); }
  if (s.plough) { const yl = lin('#f0b828'); T.quad([L + 1.6 * u, -1.6 * u, 0.4 - bob], [L + 3.4 * u, Wd + 1.6 * u, 0.4 - bob], [L + 0.6 * u, -1.6 * u, 5.6 * u], (o, s2) => { o.c = s2.v > 3.2 ? mulc(yl, 0.85) : yl; if (s2.v < 0.5) o.c = CHROMED; if ((Math.floor(s2.u * 0.5) % 3) === 0 && s2.v > 3.4) o.c = BLACK; o.sp = 0.5; });
    for (const q of [4 * u, Wd - 4 * u]) T.tube([23 * u, q, 4.6 * u], [L + 1.8 * u, q, 2.6 * u], 0.3, o => { o.c = DARK2; }); T.ell(L + 2.6 * u, Wd / 2 + 2, 0.7 - bob, 1.6, 4.4, 1, o => { o.c = lin('#f4f6fa'); }); }
  T.dz = 0; if (s.lights) T.light(L + 4, Wd / 2, 3, 24, WARM, 0.7);
  if (s.trailer) { const a0 = -29 * u, a1 = -3 * u, zb = 4.2 * u, zt = 7.6 * u; T.tube([0.6 * u, Wd / 2, 3.2 * u], [a1, Wd / 2, 3.4 * u], 0.3, o => { o.c = DARK2; });
    T.wheel(-17 * u, 1.3 * u, r, r, 1.5 * u, lin('#e8d8a0'), s.fr); T.wheel(-17 * u, Wd - 1.3 * u, r, r, 1.5 * u, lin('#e8d8a0'), s.fr); T.dz = bob;
    T.box(a0, 1 * u, 3.2 * u, a1, Wd - 1 * u, zb, o => { o.c = DARK2; }, o => { o.c = mulc(WOODD, 0.8); });
    const pl = (o, s2) => { const k = Math.floor((s2.z - zb) / 0.8); o.c = mulc(lin('#4f8a56'), 0.86 + (k % 2) * 0.16 + hash(Math.floor(s2.a * 0.6), k, 51) * 0.1); if ((s2.a % (4.4 * u)) < 0.4 || s2.a > s2.w - 0.4) o.c = DARK2; };
    T.box(a0, 1 * u, zb, a0 + 0.5, Wd - 1 * u, zt, pl, o => { o.c = lin('#3a6a42'); }); T.box(a1 - 0.5, 1 * u, zb, a1, Wd - 1 * u, zt, pl, o => { o.c = lin('#3a6a42'); }); T.box(a0, 1 * u, zb, a1, 1 * u + 0.5, zt, pl, o => { o.c = lin('#3a6a42'); }); T.box(a0, Wd - 1 * u - 0.5, zb, a1, Wd - 1 * u, zt, pl, o => { o.c = lin('#3a6a42'); });
    const hay = (o, t, p, X, Y, Z) => { const n = fbm(X * 1.3, Y * 1.3 + Z, 61, 2); o.c = mulc(n > 0.55 ? STRAW : STRAWD, 0.85 + hash(Math.floor(X * 2.3), Math.floor(Z * 2.3 + Y), 62) * 0.35); o.sp = 0.03; };
    if (s.trailer === 2) T.ell(a0 + 9 * u, Wd / 2, zb, 8 * u, 4.6 * u, 4.6 * u, hay, zb);
    if (s.trailer === 3) { for (const [l, z, k] of [[a0 + 4.6 * u, zt - 1.2, 0], [a0 + 13 * u, zt - 1.2, 1], [a0 + 21.4 * u, zt - 1.2, 2], [a0 + 8.8 * u, zt + 3.4 * u, 3], [a0 + 17.2 * u, zt + 3.4 * u, 4]]) T.box(l - 3.9 * u, 1.6 * u, z, l + 3.9 * u, Wd - 1.6 * u, z + 4.6 * u, (o, s2) => { o.c = mulc(KORN(s2.u * 2, s2.z * 3, 63 + k) > 0.5 ? STRAW : STRAWD, 0.9 + hash(Math.floor(s2.u * 2.7), Math.floor(s2.z * 2.2), 64) * 0.25); if (Math.abs(s2.a - s2.w * 0.3) < 0.2 || Math.abs(s2.a - s2.w * 0.7) < 0.2) o.c = lin('#7a5a2a'); o.sp = 0.03; }, (o, s2) => { o.c = mulc(STRAW, 0.95 + hash(Math.floor(s2.l * 2.5), Math.floor(s2.q * 2.5), 65) * 0.2); }); }
    T.dz = 0; }
}, VINFO);

// ---------- Moped (13×5×9, Figuren-Maßstab): rider 0 = steht leer auf dem Ständer, box = Pizza-Kiste ----------
const SLICE = ['#####', '.#o#.', '.###.', '..#..'];
D('moped', 30, [DIR, RUN, ['lights', 2], ['box', 2], ['rider', 2], ['puff', 2, (x, o) => o.run ? frOf(o, 4) : 0]], (m, s, T) => {
  const L = 13, q = 0, red = s.col || lin('#c8322a'), ko = s.kasten; T.org(L / 2, 0); if (!s.rider) T.lean = 0.14;
  T.wheel(2.2, q, 2, 2, 0.9, CHROME, s.fr); T.wheel(10.8, q, 2, 2, 0.9, CHROME, s.fr);
  T.tube([2.2, q, 2], [5.4, q, 3.2], 0.4, o => { o.c = DARK2; }); T.tube([10.8, q, 2], [9.6, q, 7.2], 0.34, o => { o.c = CHROME; o.sp = 0.9; }); T.tube([5.4, q, 3], [9.2, q, 5.4], 0.5, o => { o.c = red; o.sp = 0.6; });
  T.ell(6.6, q, 4.9, 2, 1.1, 1.2, o => { o.c = red; o.sp = 0.7; o.sh = 40; }); T.box(2.6, q - 0.9, 5, 6, q + 0.9, 5.8, o => { o.c = BLACK; }, o => { o.c = DARK2; });
  T.ell(5.6, q, 2.6, 1.3, 1, 1, o => { o.c = CHROMED; o.sp = 0.8; }); T.tube([1, q + 0.9, 2.4], [4.6, q + 0.9, 2.6], 0.3, o => { o.c = CHROME; o.sp = 0.9; });
  T.tube([9.6, q - 1.9, 7.4], [9.6, q + 1.9, 7.4], 0.26, o => { o.c = DARK; }); T.ell(10.6, q, 6.4, 0.7, 0.7, 0.7, o => { o.c = HEADL; o.e = E(WARM, s.lights ? 2.6 : 0.4); });
  T.box(1.2, q - 0.5, 3.6, 3.4, q + 0.5, 4.4, o => { o.c = red; }, o => { o.c = red; });
  if (s.box) T.box(-0.4, q - 2, 5.8, 3, q + 2, 8.8, (o, s2) => { if (ko) { o.c = s2.z > 8.2 ? mulc(ko, 0.75) : ko; return; } o.c = s2.z > 8.2 ? lin('#3f9a5a') : s2.z < 6.4 ? RED : WHITE; if (s2.z >= 6.4 && s2.z <= 8.2) pic(o, s2, SLICE, { '#': lin('#e8a838'), o: RED }, s2.w / 2, 6.4, T.hd ? 0.5 : 0.5); }, o => { o.c = ko ? mulc(ko, 1.15) : lin('#e8e2d0'); });
  if (!s.rider) T.tube([5.6, q, 2.4], [5.2, q - 1.7, 0], 0.22, o => { o.c = CHROMED; });
  if (s.puff) T.ell(-0.6, q + 0.9, 3, 0.9, 0.9, 0.7, o => { o.c = lin('#b8b8bc'); });
  if (s.rider) { man(T, 4.6, q, 5.4, { sit: 1, top: lin('#3f7a5a'), legs: lin('#3a5a8a'), hat: 'helmet', hatC: RED, arm: 'fwd', k: 0.92 }); }
  if (s.lights) T.light(L + 3, 0, 3, 18, WARM, 0.6);
}, { g: 'veh', sc: FS });

// =====================================================================================================================
// 2. Tiere (Figuren-Maßstab): 4 Blickrichtungen, 2–4 Bewegungsbilder
// =====================================================================================================================
const F = c => o => { o.c = c; };
const WALK = ['fr', 2, (x, o) => o.run || o.walk || o.moving ? frOf(o, 6) : 0], AINFO = { g: 'tier', sc: FS }, SHD = lin('#141a12');
// Vierbeiner: d = { L, W, H, col(o, X, Y, Z, l), leg, legC, head: [rl, rq, rz], hz, neck, ears, tail … }
function beast(T, d, fr, sit, headDown) {
  const { L, W, H } = d, lh = H * (d.legK || 0.42), by = lh + H * 0.2, bl = L * 0.44, st = sit ? 0 : (fr ? 1 : -1) * (d.step || L * 0.07);
  const body = (o, t, p, X, Y, Z) => { d.col(o, X, Y, Z); o.sp = 0.06; };
  for (const [l, q, sg] of [[L * 0.2, -1, 1], [L * 0.2, 1, -1], [L * 0.68, -1, -1], [L * 0.68, 1, 1]]) { const back = l < L * 0.4;
    if (sit && back) T.ell(l + L * 0.05, q * W * 0.36, d.lr * 1.2, d.lr * 2.2, d.lr * 1.3, d.lr * 1.3, body);
    else T.tube([l + (sit ? L * 0.05 : 0), q * W * 0.3, sit ? lh * 1.3 : lh + 0.3], [l + (sit ? L * 0.08 : sg * st), q * W * 0.3, d.lr], d.lr, o => { o.c = d.legC || d.base; }); }
  if (sit) { T.ell(L * 0.3, 0, lh * 0.75, L * 0.2, W * 0.5, H * 0.24, body); T.ell(L * 0.5, 0, lh * 1.15, L * 0.2, W * 0.46, H * 0.3, body); }
  else T.ell(bl, 0, by, L * 0.33, W * 0.5, H * 0.22, body);
  const hl = sit ? L * 0.66 : L * 0.84, hz = headDown ? lh * 0.55 : (sit ? H * 0.86 : d.hz || H * 0.84), nk = sit ? [L * 0.56, 0, lh * 1.4] : [L * 0.68, 0, by + H * 0.08];
  T.tube(nk, [hl - d.head[0] * 0.3, 0, hz - d.head[2] * 0.2], d.neck || W * 0.3, o => { d.col(o, 0, 0, 0, 1); });
  T.ell(hl, 0, hz, d.head[0], d.head[1], d.head[2], (o, t, p, X, Y, Z) => { d.col(o, X, Y, Z, 1); if (d.face) d.face(o, X, Y, Z - hz); });
  if (d.snout) T.ell(hl + d.head[0] * 0.85, 0, hz - d.head[2] * 0.25, d.snout[0], d.snout[1], d.snout[2], F(d.snoutC || d.base));
  T.dot(hl + d.head[0] + (d.snout ? d.snout[0] * 1.5 : 0), 0, hz - d.head[2] * 0.2 + (d.snout ? 0.2 : 0), d.nose || BLACK, null, [T.f[0], T.f[1], 0.5]);
  for (const q of [-1, 1]) { T.dot(hl + d.head[0] * 0.55, q * d.head[1] * 0.75, hz + d.head[2] * 0.3, BLACK, null, [T.f[0] + T.s[0] * q, T.f[1] + T.s[1] * q, 0.4]); if (d.ear) d.ear(hl, q, hz); }
  return { hl, hz, lh, by };
}
// Hund (9×4×6): v 0 braun, 1 schwarz-weiß, 2 hell · pup (Welpe) · sit · Schwanz wedelt · Halsband für die Leine (Linie zeichnet die Regie)
const DOGC = [[lin('#9a6a3c'), lin('#6e4a2a')], [lin('#f0ece0'), lin('#2a2624')], [lin('#e0c088'), lin('#c09a5a')]];
D('dog', 26, [DIR, WALK, ['v', 3], ['pup', 2], ['sit', 2], ['wag', 2, (x, o) => frOf(o, 5)], ['leash', 2]], (m, s, T) => {
  const k = s.pup ? 0.68 : 1, L = 9 * k, c = DOGC[s.v]; T.org(L / 2, 0);
  const d = { L, W: 3.6 * k, H: 6 * k, lr: 0.5 * k, base: c[0], legC: s.v === 1 ? c[0] : c[1], head: [1.5 * k, 1.35 * k, 1.3 * k], snout: [0.9 * k, 0.7 * k, 0.6 * k], snoutC: s.v === 1 ? c[0] : c[1], neck: 0.95 * k,
    col: (o, X, Y, Z, hd2) => { o.c = c[0]; if (s.v === 1 && fbm(X * 0.5 + 3, Y * 0.5 + Z * 0.4, 41, 2) > 0.52) o.c = c[1]; else if (s.v !== 1 && Z > 0 && Z < 2.6 * k) o.c = c[1]; },
    ear: (hl, q, hz) => T.ell(hl - 0.5 * k, q * 1.25 * k, hz + 0.2 * k, 0.6 * k, 0.4 * k, 1 * k, F(c[1])) };
  const r = beast(T, d, s.fr, s.sit); const tz = s.sit ? 1.2 * k : r.by + 0.6 * k, wq = (s.wag ? 1 : -1) * 0.9 * k; T.tube([s.sit ? 0.9 * k : 0.7 * k, 0, tz], [s.sit ? -0.6 * k : -0.5 * k, wq, tz + (s.sit ? 0.5 : 1.9) * k], 0.4 * k, F(c[1]));
  if (s.leash || !s.pup) T.tube([r.hl - 1.5 * k, -1.2 * k, r.hz - 1.1 * k], [r.hl - 1.5 * k, 1.2 * k, r.hz - 1.1 * k], 0.3 * k, o => { o.c = RED; o.bias = 0.6; });
}, Object.assign({ leash: [2.6, 5] }, AINFO));
// Katze (7×3×5): v 0 getigert, 1 schwarz-weiß · sit · wash (putzt sich) · purr (Schwanz schwingt)
D('cat', 24, [DIR, WALK, ['v', 2], ['sit', 2], ['wash', 3, (x, o) => x ? 1 + frOf(o, 3) : 0], ['purr', 3, (x, o) => x ? 1 + frOf(o, 2.5) : 0]], (m, s, T) => {
  const L = 7, og = lin('#d8883a'), ogD = lin('#9a5a20'), bk = lin('#26242a'), sit = s.sit || s.wash; T.org(L / 2, 0);
  const d = { L, W: 2.9, H: 5, lr: 0.42, base: s.v ? WHITE : og, legC: s.v ? WHITE : og, head: [1.25, 1.25, 1.15], neck: 0.8, nose: PINK,
    col: (o, X, Y, Z) => { if (s.v) o.c = fbm(X * 0.6 + 1, Y * 0.6 + Z * 0.5, 43, 2) > 0.47 ? bk : WHITE; else o.c = (Math.floor((X + Y) * 1.4 + Z * 0.3) % 2) ? og : ogD; },
    ear: (hl, q, hz) => T.cone((hl - 0.2), q * 0.8, 0.5, 0.05, hz + 0.75, 1, F(s.v ? bk : ogD)) };
  const r = beast(T, d, s.fr, sit); const sw = s.purr === 2 ? 1.5 : s.purr ? -1.5 : 0.5;
  if (sit) T.tube([0.9, 0.6, 0.5], [3.4, 1.9 + sw * 0.3, 0.5], 0.4, F(s.v ? bk : ogD)); else { T.tube([0.8, 0, r.by + 0.3], [-0.6, sw * 0.5, r.by + 1.6], 0.38, F(s.v ? bk : ogD)); T.tube([-0.6, sw * 0.5, r.by + 1.6], [-0.4, sw, r.by + 3], 0.34, F(s.v ? bk : ogD)); }
  if (s.wash) { const up = s.wash === 2; T.tube([L * 0.62, 0.9, 2.2], [r.hl + 0.5, 0.8, up ? r.hz + 0.3 : r.hz - 0.9], 0.42, F(d.legC)); }
}, AINFO);
// Kuh (20×8×13): v 0–2 Flecken · crown (Blumenkranz) · bell (Glocke) · stop (Kopf gesenkt) · Schwanz schlägt
D('cow', 34, [DIR, WALK, ['v', 3], ['crown', 2], ['bell', 2], ['stop', 2], ['tail', 2, (x, o) => frOf(o, 1.6)]], (m, s, T) => {
  const k = 0.8, L = 20 * k, cA = [lin('#f2ecde'), lin('#f2ecde'), lin('#c08a5a')][s.v], cB = [lin('#2c2826'), lin('#8a4a2a'), lin('#f2ecde')][s.v]; T.org(L / 2, 0);
  const d = { L, W: 7.4 * k, H: 13 * k, lr: 0.95 * k, legK: 0.44, step: 1.6 * k, base: cA, legC: cA, head: [2.5 * k, 2 * k, 2.1 * k], snout: [1.5 * k, 1.6 * k, 1.3 * k], snoutC: lin('#f0b8a8'), neck: 1.9 * k, hz: 10.6 * k,
    col: (o, X, Y, Z, hd2) => { o.c = fbm(X * 0.28 + s.v * 7, Y * 0.28 + Z * 0.2, 47 + s.v, 2) > (s.v === 2 ? 0.6 : 0.5) ? cB : cA; },
    ear: (hl, q, hz) => { T.ell(hl - 1.2 * k, q * 2.5 * k, hz + 0.9 * k, 0.6 * k, 1.1 * k, 0.6 * k, F(cB)); T.tube([hl - 0.8 * k, q * 1.3 * k, hz + 1.7 * k], [hl - 0.4 * k, q * 1.9 * k, hz + 3 * k], 0.3 * k, F(lin('#e8e0c8'))); } };
  const r = beast(T, d, s.fr, 0, s.stop); T.ell(L * 0.3, 0, r.lh + 0.4 * k, 2.2 * k, 1.9 * k, 1.5 * k, F(lin('#f0b8a8')));
  const tq = s.tail ? 1.6 * k : -1.2 * k; T.tube([1.2 * k, 0, r.by + 1.6 * k], [0.2 * k, tq * 0.5, r.by - 2.5 * k], 0.32, F(cA)); T.ell(0.1 * k, tq * 0.6, r.by - 3.4 * k, 0.55, 0.55, 0.8, F(cB));
  if (s.bell) { T.tube([r.hl - 3 * k, -1.9 * k, r.hz - 1.2 * k], [r.hl - 3 * k, 1.9 * k, r.hz - 1.2 * k], 0.38, o => { o.c = lin('#8a4a2a'); o.bias = 0.5; }); T.ell(r.hl - 2.6 * k, 0, r.hz - 3.2 * k, 0.85, 0.85, 1, o => { o.c = GOLD; o.sp = 0.9; o.sh = 50; }); }
  if (s.crown) for (let a = 0; a < 6.28; a += 0.7) T.ell(r.hl - 0.8 * k + Math.cos(a) * 1.3, Math.sin(a) * 1.4, r.hz + 1.9 * k + Math.sin(a * 2) * 0.15, 0.5, 0.5, 0.45, F([RED, lin('#f4e08a'), PINK, WHITE, lin('#7ab8e8')][Math.floor(a / 0.7) % 5]));
}, Object.assign({ k: 0.8 }, AINFO));
// Enten (5×3×4) mit n Küken (2×2×2) in einer Reihe · lag: das letzte Küken bleibt zurück (und rennt nach: Bild 2)
function duck(T, l, q, k, fr, baby) {
  const c = baby ? lin('#f4d84a') : lin('#f6f2e8'), wob = fr ? 0.5 * k : -0.5 * k; T.ell(l, q + wob * 0.4, 1.9 * k, 2.3 * k, 1.5 * k, 1.5 * k, (o, t, p, X, Y, Z) => { o.c = c; if (!baby && Z < 1.5 * k) o.c = lin('#dcd6c8'); });
  T.ell(l - 2.2 * k, q + wob * 0.4, 2.6 * k, 0.8 * k, 0.6 * k, 0.6 * k, F(c)); T.tube([l + 1.2 * k, q + wob * 0.4, 2.6 * k], [l + 1.8 * k, q + wob * 0.6, 3.9 * k], 0.62 * k, F(c)); T.ell(l + 2 * k, q + wob * 0.6, 4.2 * k, 1 * k, 0.9 * k, 0.9 * k, F(c));
  T.ell(l + 3.1 * k, q + wob * 0.6, 4 * k, 0.75 * k, 0.5 * k, 0.3 * k, F(ORANGE)); for (const sq of [-1, 1]) { T.dot(l + 2.5 * k, q + wob * 0.6 + sq * 0.8 * k, 4.5 * k, BLACK, null, [T.f[0] + T.s[0] * sq, T.f[1] + T.s[1] * sq, 0.4]); T.ell(l + (sq * (fr ? 1 : -1)) * 0.5 * k, q + sq * 0.7 * k, 0.25, 0.7 * k, 0.5 * k, 0.25, F(ORANGE)); }
}
D('ducks', 24, [DIR, WALK, ['n', 7, x => x == null ? 5 : x], ['lag', 3, (x, o) => x ? 1 + frOf(o, 4) : 0]], (m, s, T) => {
  const n = s.n, len = 5 + n * 3.2; T.org(-len / 2 + 5, 0); duck(T, 2.5, 0, 1, s.fr);
  for (let i = 0; i < n; i++) { const last = i === n - 1 && s.lag; duck(T, -2.4 - i * 3.2 - (last ? 4.5 : 0), Math.sin(i * 2.4) * 0.7 + (last ? 1.4 : 0), 0.5, last ? s.lag === 2 : (s.fr + i) % 2, 1); }
}, AINFO);
// Storch (6×4×12): steht auf einem Bein · fly: Flügelschlag 2 Bilder, Spannweite 16 · sh: nur Bodenschatten
D('stork', 34, [DIR, ['fly', 3, (x, o) => x ? 1 + frOf(o, 3.5) : 0], ['sh', 2]], (m, s, T) => {
  const w = lin('#f6f4ec'), bk = lin('#1e1c20'), rd = lin('#e04a28'); T.org(0, 0);
  if (s.sh) { T.flat(-3, -1, 3, 1, 0.3, F(SHD)); if (s.fly) T.flat(-1, -7, 1, 7, 0.3, F(SHD)); return; }
  if (s.fly) { const up = s.fly === 2 ? 2.6 : -1.6; T.ell(0, 0, 3, 3.4, 1.4, 1.3, F(w)); T.tube([2.6, 0, 3.3], [5.4, 0, 3.8], 0.6, F(w)); T.ell(5.9, 0, 4, 0.9, 0.8, 0.8, F(w)); T.tube([6.5, 0, 4], [9.2, 0, 3.7], 0.3, F(rd)); T.tube([-2.6, 0.3, 2.8], [-7, 0.3, 2.4], 0.26, F(rd)); T.tube([-2.6, -0.3, 2.8], [-7, -0.3, 2.4], 0.26, F(rd));
    for (const q of [-1, 1]) T.quad([-1.6, q * 1, 3.4], [1.8, q * 1, 3.6], [-2.2, q * 8, 3.4 + up], (o, s2) => { o.c = s2.v > 4.4 || s2.u < 0.9 ? bk : w; }); return; }
  T.tube([0, 0.3, 0], [0.2, 0.3, 5.4], 0.26, F(rd)); T.tube([0.2, -0.4, 5.6], [1.5, -0.4, 4.2], 0.26, F(rd)); T.tube([1.5, -0.4, 4.2], [0.6, -0.4, 3.2], 0.24, F(rd));
  T.ell(0, 0, 6.9, 2.5, 1.5, 1.7, (o, t, p, X, Y, Z) => { const b = T.w(-1.2, 0, 0); o.c = (X - b[0]) * T.f[0] + (Y - b[1]) * T.f[1] < 0 ? bk : w; }); T.tube([1.6, 0, 7.6], [2.2, 0, 10.4], 0.55, F(w)); T.ell(2.4, 0, 10.9, 0.95, 0.85, 0.85, F(w)); T.tube([3, 0, 10.8], [5.6, 0, 10], 0.3, F(rd));
  for (const q of [-1, 1]) T.dot(2.9, q * 0.7, 11.2, BLACK, null, [T.f[0] + T.s[0] * q, T.f[1] + T.s[1] * q, 0.4]);
}, AINFO);
// Gänse-Keil: 7 Vögel von unten, Flügelschlag versetzt · sh: Bodenschatten
D('geeseV', 40, [DIR, ['n', 8, x => x == null ? 7 : x], ['fr', 2, (x, o) => frOf(o, 3)], ['sh', 2]], (m, s, T) => {
  const g = lin('#6a6258'), gD = lin('#3a342e'); T.org(-10, 0);
  for (let i = 0; i < s.n; i++) { const k = Math.ceil(i / 2), sg = i % 2 ? 1 : -1, l = -k * 6.4, q = sg * k * 4.4, up = (s.fr + i) % 2 ? 0.9 : -0.6;
    if (s.sh) { T.flat(l - 1.6, q - 0.5, l + 1.8, q + 0.5, 0.3, F(SHD)); T.flat(l - 0.5, q - 2.6, l + 0.5, q + 2.6, 0.3, F(SHD)); continue; }
    T.ell(l, q, 1, 1.4, 0.55, 0.45, F(lin('#b8ae9c'))); T.tube([l + 1, q, 1], [l + 2.5, q, 1], 0.22, F(gD)); for (const w2 of [-1, 1]) T.quad([l - 0.4, q + w2 * 0.4, 1], [l + 0.5, q + w2 * 0.4, 1], [l - 1.1, q + w2 * 2.5, 1 + up], (o, s2) => { o.c = s2.v > 1.4 ? gD : g; }); }
}, AINFO);

// =====================================================================================================================
// 3. Große Requisiten (Figuren-Maßstab, stehen am Boden)
// =====================================================================================================================
const PI = { g: 'prop', sc: FS }, wood = (sd, c1, c2) => (o, s) => { const k = Math.floor(s.z / 0.9 + (s.F === 't' ? s.q : 0)); o.c = mulc(k % 2 ? (c1 || WOOD) : (c2 || mulc(WOOD, 0.88)), 0.94 + hash(Math.floor(s.a * 0.8), k, sd) * 0.12); o.sp = 0.05; };
const step3 = x => Math.round(cl(+x || 0, 0, 1) * 3);
const SOFAC = [[lin('#b8483a'), lin('#8a3028')], [lin('#4a7a9a'), lin('#34586e')], [lin('#7a9a4a'), lin('#56703a')]];
D('sofa', 26, [DIR, ['v', 3]], (m, s, T) => { const c = SOFAC[s.v], L = 16, W = 7; T.org(W / 2, L / 2);   // Länge quer zur Blickrichtung, Lehne hinten
  const cu = (o, s2) => { o.c = c[0]; o.sp = 0.04; if (s2.F !== 't' && s2.z < 1.2) o.c = WOODD; };
  T.box(0, 0, 0.6, 2, L, 8, cu, F(mulc(c[0], 1.08))); T.box(2, 0, 0.6, W, 2, 6, cu, F(mulc(c[0], 1.08))); T.box(2, L - 2, 0.6, W, L, 6, cu, F(mulc(c[0], 1.08)));
  T.box(2, 2, 0.6, W, L - 2, 4, (o, s2) => { cu(o, s2); if (s2.z > 3.4) o.c = c[1]; }, (o, s2) => { o.c = Math.abs(s2.q - L / 2) < 0.26 ? c[1] : mulc(c[0], 1.12); });
  for (const q of [4.4, L - 4.4]) T.ell(2.6, q, 5.2, 0.9, 1.9, 1.5, F(lin('#f0d890'))); }, PI);
D('floorlamp', 30, [['lit', 2]], (m, s, T) => { T.cyl(0, 0, 1.7, 0, 0.6, F(lin('#8a6a2a')), F(GOLD)); T.tube([0, 0, 0.6], [0, 0, 10], 0.3, o => { o.c = GOLD; o.sp = 0.8; o.sh = 40; });
  T.cone(0, 0, 2.3, 1.2, 9.6, 3.4, (o, t, k) => { o.c = k < 0.12 || k > 0.9 ? lin('#c88a4a') : lin('#f4e6c0'); if (s.lit) o.e = E(WARM, 1.5); else o.e = E(WARM, 0.08); }); if (s.lit) T.light(0, 0, 10, 34, WARM, 0.9); }, PI);
// Kiste: n 1–3 (Stapel), v 0 Holz, 1 Karton, apple = Apfelkiste
function crate1(T, l, q, z, v, sd) { const w2 = 3.4, d2 = 2.9, h = 5.4;
  if (v === 1) T.box(l - w2, q - d2, z, l + w2, q + d2, z + h, (o, s2) => { o.c = mulc(lin('#c8a06a'), 0.95 + hash(sd, Math.floor(s2.a), 3) * 0.08); if (Math.abs(s2.a - s2.w / 2) < 0.3) o.c = lin('#e8d8b0'); o.sp = 0.03; }, (o, s2) => { o.c = Math.abs(s2.q - q) < 0.3 ? lin('#e8d8b0') : lin('#d4ac74'); });
  else { T.box(l - w2, q - d2, z, l + w2, q + d2, z + h, (o, s2) => { const gap = (s2.z - z) % 1.8 > 1.4; o.c = gap ? lin('#4a3420') : mulc(WOOD, 0.9 + hash(sd, Math.floor((s2.z - z) / 1.8), 5) * 0.2); if (s2.a < 0.5 || s2.a > s2.w - 0.5) o.c = WOODD; o.sp = 0.04; }, (o, s2) => { const e = s2.a < 0.5 || s2.a > s2.w - 0.5 || s2.v < 0.5 || s2.v > s2.h - 0.5; o.c = e ? WOODD : v === 2 ? lin('#5a3a20') : mulc(WOOD, 0.92 + (Math.floor(s2.q) % 2) * 0.1); });
    if (v === 2) for (let i = 0; i < 6; i++) T.ell(l - 2 + (i % 3) * 2, q - 1.1 + Math.floor(i / 3) * 2.2, z + h + 0.1, 1, 1, 0.8, o => { o.c = (i * 7 + sd) % 3 ? RED : lin('#9ac84a'); o.sp = 0.5; }); } }
D('crate', 30, [['n', 4, x => x == null ? 1 : x], ['v', 3, ix(['0', '1', 'apple'])]], (m, s, T) => { const n = Math.max(1, s.n); if (n === 1) crate1(T, 0, 0, 0, s.v, 1); else { crate1(T, -0.3, -3.2, 0, s.v, 1); crate1(T, 0.2, 3.2, 0, s.v === 2 ? 2 : s.v, 2); if (n > 2) crate1(T, 0, 0.3, 5.4, s.v, 3); } }, PI);
// Sackkarre: n 0–3 Kisten, v apple
D('handcart', 34, [DIR, RUN, ['n', 4], ['v', 3, ix(['0', '1', 'apple'])]], (m, s, T) => { T.org(0, 0); const st = o => { o.c = lin('#3a6ab0'); o.sp = 0.5; };
  T.wheel(-0.6, -3.2, 1.6, 1.6, 0.9, CHROMED, s.fr); T.wheel(-0.6, 3.2, 1.6, 1.6, 0.9, CHROMED, s.fr);
  for (const q of [-2.4, 2.4]) { T.tube([0, q, 0.8], [-2.6, q, 11], 0.3, st); T.tube([0, q, 0.8], [3.6, q, 0.5], 0.3, st); } T.tube([-2.6, -2.4, 11], [-2.6, 2.4, 11], 0.3, o => { o.c = BLACK; }); T.tube([-1.3, -2.4, 6], [-1.3, 2.4, 6], 0.25, st); T.flat(0, -2.6, 3.8, 2.6, 0.6, F(CHROMED));
  for (let i = 0; i < s.n; i++) { T.lean = 0; const z = 0.8 + i * 3.1; T.box(0.3 - i * 0.6, -2.5, z, 3.5 - i * 0.6, 2.5, z + 3, (o, s2) => { const gap = (s2.z - z) % 1.5 > 1.1; o.c = s.v === 1 ? lin('#c8a06a') : gap ? lin('#4a3420') : mulc(WOOD, 0.9 + i * 0.06); o.sp = 0.04; }, (o, s2) => { o.c = s.v === 2 && i === s.n - 1 ? ((Math.floor(s2.l * 1.1) + Math.floor(s2.q * 1.1)) % 2 ? RED : lin('#9ac84a')) : mulc(WOOD, 1.05); }); } }, PI);
D('bin', 28, [['wob', 3, (x, o) => o.run || o.moving ? 1 + frOf(o, 6) : 0]], (m, s, T) => { T.lean = s.wob === 1 ? 0.1 : s.wob === 2 ? -0.1 : 0; const p = T.w(0, 0, 0);
  m.cone(p[0] + (T.lean ? T.lean * 3 * T.s[0] : 0), p[1] + (T.lean ? T.lean * 3 * T.s[1] : 0), 2.1, 2.5, 0, 6.6, (o, t, k) => { o.c = mulc(lin('#9aa4ac'), (Math.floor(t * 4.5) % 2) ? 0.82 : 1.05); if (Math.abs(k - 0.72) < 0.05 || k < 0.06) o.c = lin('#6a747c'); o.sp = 0.6; o.sh = 30; });
  T.ell(0, T.lean * 7, 6.7, 2.7, 2.7, 1.1, o => { o.c = lin('#b4bec6'); o.sp = 0.7; o.sh = 30; }, 6.6); T.ell(0, T.lean * 8, 7.9, 0.6, 0.6, 0.4, F(lin('#5a646c'))); }, PI);
D('mailsack', 24, [['n', 3, x => x == null ? 1 : x]], (m, s, T) => { const sack = (l, q, k) => { T.ell(l, q, 2.6 * k, 2.8 * k, 2.4 * k, 2.8 * k, (o, t, p, X, Y, Z) => { o.c = mulc(lin('#b8a888'), 0.9 + fbm(X, Z * 1.5 + Y, 71, 2) * 0.25); if (Math.abs(Z - 2.6 * k) < 0.45) o.c = NAVY; o.sp = 0.03; }); T.ell(l, q, 5.6 * k, 1.1 * k, 1.1 * k, 0.9 * k, F(lin('#a89878'))); T.tube([l - 0.9 * k, q, 5 * k], [l + 0.9 * k, q, 5 * k], 0.3, F(lin('#6a5a3a'))); };
  sack(0, s.n > 1 ? -2 : 0, 1); if (s.n > 1) sack(0.8, 2.6, 0.85); }, PI);
// Marktstand (18×10×16): up 0→1 (Dach klappt auf), v veg | cheese
D('stall', 40, [DIR, ['v', 2, ix(['veg', 'cheese'])], ['up', 4, step3]], (m, s, T) => { const L = 18, W = 10; T.org(W / 2, L / 2); const st = s.up, aw = s.v ? [lin('#e8b83a'), WHITE] : [lin('#3f9a5a'), WHITE];
  T.box(1, 0.5, 0, W - 1, L - 0.5, 5.6, (o, s2) => { o.c = (Math.floor(s2.u / 1.4) % 2) ? aw[0] : aw[1]; if (s2.z > 5) o.c = WOODD; o.sp = 0.04; }, wood(3));
  if (st >= 1) { const g = s.v ? [lin('#f0c848'), lin('#f4e6a0'), lin('#e89a3a'), lin('#f8f0d0')] : [RED, lin('#e8822a'), lin('#5aa040'), lin('#f0d040'), lin('#8a4a9a')]; for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const q = 2 + i * 2.8, l = 3 + j * 3.4, c = g[(i * 3 + j * 2) % g.length]; if (s.v) T.cyl(l, q, 1.2, 5.6, 6.6 + (i % 2) * 0.6, F(mulc(c, 0.85)), F(c)); else { T.box(l - 1.3, q - 1.2, 5.6, l + 1.3, q + 1.2, 6.4, F(WOODD), F(lin('#4a3420'))); for (const [a, b] of [[-0.6, -0.5], [0.6, -0.4], [0, 0.6]]) T.ell(l + a, q + b, 6.7, 0.65, 0.65, 0.6, o => { o.c = c; o.sp = 0.4; }); } } }
  const ph = st >= 2 ? 15 : 9; for (const [l, q] of [[1, 0.5], [1, L - 0.5], [W - 1, 0.5], [W - 1, L - 0.5]]) T.tube([l, q, 0], [l, q, ph - (l > 2 ? 2 : 0) * (st === 3 ? 1 : 0)], 0.32, F(WOODD));
  if (st === 3) T.quad([0, -0.6, 15.6], [0, L + 0.6, 15.6], [W + 1.2, -0.6, 12.6], (o, s2) => { o.c = (Math.floor(s2.u / 1.5) % 2) ? aw[0] : aw[1]; if (s2.v > s2.h - 0.7) o.c = mulc(o.c, 0.8); o.sp = 0.04; });
  else if (st === 2) T.box(0.6, 0, 15, 2.2, L, 15.8, (o, s2) => { o.c = (Math.floor(s2.u / 1.5) % 2) ? aw[0] : aw[1]; }, F(aw[1])); else if (st <= 1) T.box(W / 2 - 1, 1, st ? 0 : 5.6, W / 2 + 1, L - 1, (st ? 0 : 5.6) + 1, F(aw[0]), F(aw[1])); }, PI);
// Tapeziertisch mit Trödel (16×7×7), v 0–1
D('fleatable', 30, [DIR, ['v', 2]], (m, s, T) => { const L = 16, W = 7; T.org(W / 2, L / 2); T.box(0, 0, 5.6, W, L, 6.2, F(lin('#b8935a')), (o, s2) => { o.c = mulc(lin('#d8b87a'), 0.95 + (Math.floor(s2.q / 1.2) % 2) * 0.08); });
  for (const q of [2, L - 2]) { T.tube([0.6, q, 0], [W - 0.6, q, 5.6], 0.28, F(CHROMED)); T.tube([W - 0.6, q, 0], [0.6, q, 5.6], 0.28, F(CHROMED)); }
  const z = 6.2; if (!s.v) { T.cone(2.4, 2.6, 1.1, 0.5, z, 2.4, F(lin('#3f7ab0'))); T.ell(2.4, 2.6, z + 3, 0.9, 0.9, 0.7, F(lin('#3f7ab0'))); T.box(3.2, 5.4, z, 6, 8.8, z + 2.4, (o, s2) => { o.c = lin('#7a5230'); if (s2.z > z + 0.6 && s2.z < z + 1.8 && s2.a > 0.5 && s2.a < 1.8) o.c = lin('#d8d0b0'); }, F(lin('#8a6240'))); T.tube([3.6, 8.4, z + 2.4], [2.2, 9.4, z + 5.4], 0.14, F(CHROME));
      T.box(1.2, 10.4, z, 3.6, 13.6, z + 1.6, (o, s2) => { o.c = [RED, lin('#3f9a5a'), NAVY][Math.floor((s2.z - z) / 0.55) % 3]; }, F(lin('#e8e0c8'))); T.cyl(5.2, 12.4, 1.1, z, z + 0.4, F(GOLD), o => { o.c = GOLD; o.sp = 0.9; }); T.cone(5.2, 12.4, 0.3, 1.3, z + 0.4, 2.6, o => { o.c = GOLD; o.sp = 0.9; o.sh = 40; }); }
  else { T.box(1, 1.6, z, 3.8, 4.8, z + 3.2, (o, s2) => { o.c = lin('#e8dcc0'); if (s2.z > z + 0.8 && s2.z < z + 2.6 && s2.a > 0.5 && s2.a < s2.w - 0.5) o.c = lin('#4a6a7a'); }, F(lin('#d8ccb0'))); T.ell(5, 7, z + 1.4, 1.3, 1.3, 1.4, o => { o.c = lin('#e86a9a'); o.sp = 0.6; }); T.tube([5, 7, z + 2.6], [5, 7, z + 4.2], 0.3, F(lin('#5aa040')));
      T.cyl(2.4, 9.6, 1.6, z, z + 0.5, F(BLACK), (o, X, Y) => { o.c = Math.hypot(X, Y) < 0.6 ? RED : BLACK; }); T.box(4.2, 11, z, 6.2, 14.4, z + 2.2, (o, s2) => { o.c = lin('#8a5a3c'); if (s2.z > z + 1.6) o.c = lin('#f0e8d0'); }, F(lin('#f0e8d0'))); T.ell(1.6, 13.4, z + 1, 1, 1, 1, o => { o.c = CHROME; o.sp = 0.95; o.sh = 60; }); } }, PI);
D('fleablanket', 20, [['v', 2]], (m, s, T) => { T.flat(-5, -6, 5, 6, 0.4, (o, s2) => { const a = Math.floor(s2.l / 1.5 + 8) % 2, b = Math.floor(s2.q / 1.5 + 8) % 2; o.c = a && b ? lin('#8e2a1c') : a || b ? lin('#c8483a') : lin('#f0e0c0'); if (Math.abs(s2.l) > 4.6) o.c = lin('#f0e0c0'); o.sp = 0.02; });
  T.box(-3.6, -4.4, 0.4, -1, -1.6, 1.4, (o, s2) => { o.c = [NAVY, RED, lin('#3f9a5a')][Math.floor(s2.z / 0.4) % 3]; }, F(lin('#e8e0c8'))); T.ell(2.4, -3.4, 1.4, 1.2, 1.2, 1.1, o => { o.c = lin('#e8822a'); o.sp = 0.5; }); T.cone(-2.4, 2.6, 1, 0.5, 0.4, 2.4, F(TEAL)); T.cyl(2.2, 3.2, 1.6, 0.4, 0.8, F(BLACK), (o, X, Y) => { o.c = Math.hypot(X, Y) < 0.6 ? lin('#f0d040') : BLACK; }); T.box(0.2, 0, 0.4, 1.6, 1.6, 1.8, F(lin('#d8ccb0')), F(lin('#f0e8d0'))); }, PI);
// Bühne (30×16×14): up 0→1 in 3 Schritten (Boden, Gerüst, Dach)
D('stage', 44, [DIR, ['up', 4, step3]], (m, s, T) => { const L = 30, W = 16; T.org(W / 2, L / 2); const st = s.up, tr = o => { o.c = CHROMED; o.sp = 0.7; o.sh = 30; };
  if (st === 0) { for (let i = 0; i < 4; i++) T.box(2 + i * 0.5, 4, i * 0.8, 12 - i * 0.4, L - 4 - i, i * 0.8 + 0.7, wood(11 + i), wood(21 + i)); T.tube([13.6, 6, 0.4], [13.6, 24, 0.4], 0.4, tr); T.tube([14.6, 8, 0.4], [14.6, 22, 0.4], 0.4, tr); return; }
  T.box(0, 0, 0, W, L, 3.4, (o, s2) => { o.c = (Math.floor(s2.u / 2.4) % 2) ? lin('#a83228') : lin('#8e2a1c'); if (s2.z > 2.8) o.c = WOODD; o.sp = 0.03; }, (o, s2) => { o.c = mulc(WOOD, 0.9 + (Math.floor(s2.q / 1.3) % 2) * 0.12); });
  T.box(W, L / 2 - 2.4, 0, W + 1.6, L / 2 + 2.4, 1.7, wood(5), wood(6));
  if (st >= 2) { for (const [l, q] of [[0.6, 0.6], [0.6, L - 0.6], [W - 0.6, 0.6], [W - 0.6, L - 0.6]]) { T.tube([l, q, 3.4], [l, q, 13], 0.4, tr); if (T.hd) for (let z = 4.4; z < 13; z += 1.6) T.dot(l, q, z, DARK2); } for (const l of [0.6, W - 0.6]) T.tube([l, 0.6, 13], [l, L - 0.6, 13], 0.36, tr); for (const q of [0.6, L - 0.6]) T.tube([0.6, q, 13], [W - 0.6, q, 13], 0.36, tr); }
  if (st >= 3) { T.quad([0, -0.4, 13.4], [0, L + 0.4, 13.4], [W + 0.6, -0.4, 14.4], (o, s2) => { o.c = (Math.floor(s2.u / 2.5) % 2) ? lin('#c8382a') : lin('#f6f2e6'); o.sp = 0.03; });
    T.quad([0.3, 0.6, 3.4], [0.3, L - 0.6, 3.4], [0.3, 0.6, 13], (o, s2) => { o.c = mulc(NAVY, 0.9 + (Math.floor(s2.u / 1.2) % 2) * 0.15); if (hash(Math.floor(s2.u * 1.3), Math.floor(s2.v * 1.3), 9) > 0.93) o.c = lin('#f4e08a'); });
    for (let k = 0; k < 4; k++) { const q = 4 + k * 7.3; T.ell(W - 0.6, q, 12.3, 0.6, 0.6, 0.6, o => { o.c = [lin('#ffe08a'), PINK, lin('#8ad0ff'), lin('#b0ff9a')][k]; o.e = E(o.c, 1.6); }); } T.light(W, L / 2, 11, 40, WARM, 0.6); } }, PI);
D('beerbench', 26, [DIR], (m, s, T) => { const L = 20, W = 8; T.org(W / 2, L / 2); const og = lin('#e89a3a'), leg = (l, z) => { for (const q of [2.6, L - 2.6]) T.tube([l, q, 0], [l, q, z], 0.3, F(lin('#3f7a4a'))); };
  T.box(2.6, 0, 6.2, 5.4, L, 6.9, F(mulc(og, 0.8)), (o, s2) => { o.c = mulc(og, 1 + (Math.floor(s2.l * 1.4) % 2) * 0.06); }); leg(4, 6.2); for (const l of [0, 6.6]) { T.box(l, 0, 3.4, l + 1.4, L, 4, F(mulc(og, 0.8)), F(og)); leg(l + 0.7, 3.4); }
  for (const q of [5, 12.6]) { T.cyl(4, q, 0.7, 6.9, 8.4, (o, a, z) => { o.c = z > 1 ? WHITE : lin('#e8b030'); o.sp = 0.6; }, F(WHITE)); } T.cyl(3.6, 9, 0.9, 6.9, 7.2, F(WHITE), F(lin('#c88a4a'))); }, PI);
// Bretter vor der Tür (liegt an der Hauswand: flach an der Rückseite, n 0–3)
D('boards', 30, [DIR, ['n', 4]], (m, s, T) => { T.org(0, 5); const B = [[[0, 2.6], [10, 4.2]], [[0, 9.4], [10, 7.6]], [[0.4, 5.2], [9.6, 6.6]]];
  for (let i = 0; i < s.n; i++) { const a = B[i][0], b = B[i][1]; T.quad([0.3 + i * 0.25, a[0], a[1]], [0.3 + i * 0.25, b[0], b[1]], [0.3 + i * 0.25, a[0], a[1] + 1.5], (o, s2) => { o.c = mulc([WOOD, lin('#c89a62'), lin('#a87a46')][i], 0.92 + hash(Math.floor(s2.u * 0.7), i, 13) * 0.14); if (s2.u < 0.5 || s2.u > s2.w - 0.5) { if (Math.abs(s2.v - 0.75) < 0.3) o.c = DARK2; } o.sp = 0.04; }); } }, PI);
D('salesign', 30, [DIR, ['t', 2, x => /EVERY/i.test(String(x)) ? 1 : 0]], (m, s, T) => { T.org(0, 5.5); const H = s.t ? 14 : 9.6, yl = lin('#f6d23a');   // Aufsteller, Schrift zur Blickrichtung und nach hinten
  T.box(-0.3, 0, 1.2, 0.3, 11, H, (o, s2) => { const e = s2.a < 0.5 || s2.a > s2.w - 0.5 || s2.z < 1.7 || s2.z > H - 0.5; o.c = e ? RED : yl; o.sp = 0.05; if (e) return;
    if (!s.t) { if (!lab(o, s2, T.hd, txt('SALE'), 5.5, 4.4, RED) && (Math.abs(s2.z - 3.3) < 0.26 || Math.abs(s2.z - 8) < 0.26) && s2.a > 1.5 && s2.a < 9.5) o.c = RED; } else ['EVERY', 'THING', 'MUST', 'GO'].forEach((w, i) => lab(o, s2, T.hd, txt(w), 5.5, 10.6 - i * 2.9, i > 1 ? RED : BLACK)); }, F(RED));
  for (const q of [1, 10]) { T.tube([-1.6, q, 0], [0, q, 3], 0.26, F(WOODD)); T.tube([1.6, q, 0], [0, q, 3], 0.26, F(WOODD)); } }, PI);
D('leasesign', 34, [DIR, ['sw', 3, (x, o) => [1, 0, 2, 0][frOf(o, 2, 4)]]], (m, s, T) => { T.org(0, 0); const w = s.sw === 1 ? 0.7 : s.sw === 2 ? -0.7 : 0;
  T.tube([0, 0, 0], [0, 0, 13], 0.42, F(WHITE)); T.tube([0, 0, 12], [0, 11.6, 12], 0.34, F(WHITE)); T.ell(0, 0, 13.4, 0.6, 0.6, 0.6, F(GOLD));
  for (const q of [1.6, 10.6]) T.tube([0, q, 12], [w * 0.3, q, 10.6], 0.12, o => { o.c = CHROMED; o.fine = true; });
  const LQ = WART.K2.hd.ruhe ? [0.4, 12.2, 5.9] : [0.8, 11.4, 5.3];   /* 57-SCHILD: Rand um „LEASE“ */
  T.box(w - 0.25, LQ[0], 4.2, w + 0.25, LQ[1], 10.6, (o, s2) => { const e = s2.a < 0.5 || s2.a > s2.w - 0.5 || s2.z < 4.7 || s2.z > 10.1; o.c = e ? NAVY : WHITE; if (!e) { lab(o, s2, T.hd, txt('FOR'), LQ[2], 7.6, RED); lab(o, s2, T.hd, txt('LEASE'), LQ[2], 4.9, NAVY); } }, F(NAVY)); }, PI);
const DOGB = ['.....##.', '#...####', '#######.', '.#####..', '.#...#..'];
D('lostposter', 20, [DIR, ['fl', 2, (x, o) => frOf(o, 3)]], (m, s, T) => { T.org(0, 2.5); T.box(-0.2, 0, 0, 0.2, 5, 6.4, (o, s2) => { o.c = lin('#f4efe0'); if (s2.z > 5.2) { if (!lab(o, s2, T.hd, txt('LOST'), 2.5, 3.6, RED) && s2.z > 5.2 && s2.z < 5.9 && s2.a > 0.8 && s2.a < 4.2) o.c = RED; } pic(o, s2, DOGB, { '#': lin('#7a5230') }, 2.5, 2.2); if (s2.z < 1.6 && s2.z > 0.5 && (Math.floor(s2.a * 2) % 2)) o.c = lin('#8a8478'); if (s.fl && s2.z < 0.6 && s2.a > 2.6) o.skip = true; }, F(lin('#f4efe0')));
  if (s.fl) T.quad([0, 2.6, 0.6], [0, 5, 0.6], [0.9, 2.6, 0], F(lin('#e8e2d0'))); T.dot(0.3, 2.5, 6.1, RED); }, PI);
D('sapling', 30, [['grow', 4, step3]], (m, s, T) => { const g = s.grow, h = 4.4 + g * 1.7; T.ell(0, 0, 0.2, 2.6, 2.6, 0.9, (o, t, p, X, Y) => { o.c = mulc(lin('#5a4028'), 0.85 + KORN(X * 2, Y * 2, 17) * 0.3); }, 0.1);
  T.tube([1.5, 0, 0], [1.5, 0, 7.4], 0.3, F(WOOD)); T.tube([0, 0, 0.6], [0.1, 0.1, h], 0.3 + g * 0.05, F(lin('#6a4a2a'))); T.tube([1.5, 0, 4], [0.1, 0.1, 4], 0.14, o => { o.c = lin('#e8dcc0'); o.fine = true; });
  const r = 1.3 + g * 0.75; T.ell(0.1, 0.1, h + r * 0.6, r, r, r * 0.95, (o, t, p, X, Y, Z) => { o.c = mulc(hash(Math.floor(X * 1.6), Math.floor(Y * 1.6 + Z), 19) > 0.5 ? lin('#6aa84a') : lin('#4a8a3c'), 0.9 + KORN(X * 3, Z * 3, 23) * 0.25); o.sp = 0.03; }); if (g >= 2) T.ell(-0.9, 0.7, h, r * 0.6, r * 0.6, r * 0.55, F(lin('#7ab85a'))); }, PI);
D('treetag', 16, [DIR], (m, s, T) => { T.org(0, 1.5); T.box(-0.2, 0, 0, 0.2, 3.4, 2.6, (o, s2) => { const e = s2.a < 0.5 || s2.a > s2.w - 0.5 || s2.z < 0.5 || s2.z > 2.1; o.c = e ? GOLD : lin('#f4efe0'); if (!e && Math.abs(s2.z - 1.3) < 0.3 && (Math.floor(s2.a * 2) % 3)) o.c = lin('#5a4a3a'); o.sp = e ? 0.8 : 0.1; }, F(GOLD)); T.tube([0, 1.7, 2.6], [0, 1.7, 3.6], 0.12, o => { o.c = lin('#c8382a'); o.fine = true; }); }, PI);
D('drilltarget', 30, [DIR, ['down', 2]], (m, s, T) => { T.org(0, 3); const fl = (o, s2) => { const x = Math.abs(s2.u - 3) / 3, y = s2.v / 8.4, in1 = y < 1 - x * 1.1 - (x < 0.2 ? 0 : 0.1), in2 = y < 0.62 - x * 1.5; o.c = WOOD; if (in1) o.c = lin('#e8642a'); if (in2) o.c = lin('#f8d048'); if (in1) o.e = E(lin('#ff7a20'), 0.25); o.sp = 0.04; };
  if (s.down) { T.quad([0.6, 0, 0.5], [0.6, 6, 0.5], [9, 0, 0.9], fl); T.tube([-1.4, 1, 0], [0.6, 1, 0.5], 0.3, F(WOODD)); T.tube([-1.4, 5, 0], [0.6, 5, 0.5], 0.3, F(WOODD)); }
  else { T.quad([0, 0, 1.6], [0, 6, 1.6], [0, 0, 10], fl); for (const q of [1, 5]) { T.tube([0, q, 0], [0, q, 1.6], 0.3, F(WOODD)); T.tube([-2.2, q, 0], [0, q, 3.6], 0.26, F(WOODD)); } } }, PI);
D('trafficcone', 18, [], (m, s, T) => { T.box(-1.6, -1.6, 0, 1.6, 1.6, 0.5, F(mulc(ORANGE, 0.8)), F(ORANGE)); T.cone(0, 0, 1.25, 0.3, 0.5, 4.6, (o, t, k) => { o.c = k > 0.38 && k < 0.66 ? WHITE : ORANGE; o.sp = 0.3; }); }, PI);
D('sprinkler', 22, [['on', 5, (x, o) => x ? 1 + frOf(o, 6, 4) : 0]], (m, s, T) => { T.box(-1.5, -0.4, 0, 1.5, 0.4, 0.5, F(lin('#3f9a5a')), F(lin('#5ab870'))); T.cyl(0, 0, 0.5, 0.5, 1.7, o => { o.c = CHROME; o.sp = 0.9; }, F(CHROME));
  if (s.on) { const a0 = (s.on - 1) * 0.785; for (const an of [a0, a0 + 3.1416]) for (let k = 0; k < 13; k++) { const t = k / 12, r = t * 8.4, z = 1.7 + Math.sin(t * 3.1416) * 4.2, p = T.w(Math.cos(an + t * 0.5) * r, Math.sin(an + t * 0.5) * r, z), o = m.reset(); o.c = k % 3 ? lin('#bfe6f8') : WHITE; o.sp = 0.9; o.e = E(lin('#bfe6f8'), 0.15); if (k % 4 === 3 && !T.hd) continue; m.put(p[0], p[1], p[2], 0.3, 0.3, 0.9); if (k > 9) { const o2 = m.reset(); o2.c = lin('#9ad0ec'); o2.fine = true; m.put(p[0] + 0.6, p[1] - 0.4, p[2] - 0.5, 0.3, 0.3, 0.9); } } } }, PI);
const snowM = sd => (o, t, p, X, Y, Z) => { o.c = mulc(lin('#f4f7fb'), 0.9 + fbm(X * 0.5, Y * 0.5 + Z * 0.3, sd, 2) * 0.16); if (Z < 1.1) o.c = mixc(o.c, lin('#b8cade'), 0.5); o.sp = 0.35; o.sh = 20; };
D('snowwall', 24, [DIR], (m, s, T) => { T.org(0, 0); T.ell(0, 0, 0, 2.3, 6.2, 4.6, snowM(31), 0.1); T.ell(0.3, -3.6, 0, 2, 2.6, 3.4, snowM(32), 0.1); T.ell(-0.2, 3.9, 0, 1.9, 2.4, 3.8, snowM(33), 0.1); T.ell(1.6, 1, 0, 1.2, 1.5, 1.6, snowM(34), 0.1); }, PI);
D('icepatch', 16, [['fr', 3, (x, o) => frOf(o, 1.5, 3)]], (m, s, T) => { T.flat(-4.4, -6.4, 4.4, 6.4, 0.34, (o, s2) => { const d2 = (s2.l / 4.2) ** 2 + (s2.q / 6.2) ** 2 + (fbm(s2.l * 0.5 + 9, s2.q * 0.5, 37, 2) - 0.5) * 0.5; if (d2 > 1) { o.skip = true; return; } o.c = d2 > 0.8 ? lin('#e4f0f8') : lin('#b4d4e8'); o.sp = 0.95; o.sh = 70; o.noH = true; const g = s2.l + s2.q * 0.5 - (s.fr - 1) * 2.6; if (Math.abs(g) < 0.45 || Math.abs(g - 1.4) < 0.2) { o.c = WHITE; o.e = E(WHITE, 0.25); } }); }, PI);
D('pumpkin', 20, [DIR, ['lit', 3, (x, o) => x ? 1 + frOf(o, 7) : 0]], (m, s, T) => { T.org(0, 0); const og = lin('#e8822a'), k = s.lit === 2 ? 2.6 : 1.7;
  T.ell(0, 0, 2.2, 2.6, 2.6, 2.2, (o, t, p, X, Y, Z) => { o.c = mulc(og, Math.abs(Math.sin(t * 4)) < 0.25 ? 0.72 : 1); o.sp = 0.3; if (s.lit) { const c = T.w(0, 0, 0), dq = (X - c[0]) * T.s[0] + (Y - c[1]) * T.s[1], fwd = (X - c[0]) * T.f[0] + (Y - c[1]) * T.f[1]; if (fwd > 0.6) { const eye = Math.abs(Math.abs(dq) - 0.95) < 0.5 && Z > 2.4 && Z < 3.4 - Math.abs(Math.abs(dq) - 0.95), mouth = Z > 0.9 && Z < 1.8 && Math.abs(dq) < 1.6 && (Z < 1.4 || (Math.floor(dq * 1.6 + 8) % 2)); if (eye || mouth) { o.c = lin('#fff0a0'); o.e = E(lin('#ffb030'), k); } } } });
  T.tube([0, 0, 4.2], [0.3, 0.2, 5.2], 0.34, F(lin('#5a7a34'))); if (s.lit) T.light(2 * T.f[0], 2 * T.f[1], 2.4, 20, lin('#ffa030'), s.lit === 2 ? 0.8 : 0.55); }, PI);
D('haybale', 24, [DIR, ['roll', 2, (x, o) => o.run || o.moving ? frOf(o, 5) : 0]], (m, s, T) => { T.org(0, 0); const R = 3.5;   // runder Ballen, Achse quer
  for (let an = 0; an < 6.283; an += 0.1) for (const q of rng(-4, 4, 0.5)) { const c = Math.cos(an), sn = Math.sin(an), o = m.reset(); o.c = mulc((Math.floor(an * 6 + q * 0.6 + s.roll * 3) % 2) ? STRAW : STRAWD, 0.9 + hash(Math.floor(an * 9), Math.floor(q * 2), 41) * 0.22); if (Math.abs(Math.abs(q) - 2) < 0.26) o.c = lin('#7a5a2a'); o.sp = 0.03; const p = T.w(c * R, q, R + sn * R); m.put(p[0], p[1], p[2], T.f[0] * c, T.f[1] * c, sn); }
  const vis = T.s[0] + T.s[1] > 0 ? 1 : -1; for (const dl of rng(-R, R, 0.5)) for (const dz of rng(-R, R, 0.5)) { const dd = Math.hypot(dl, dz); if (dd > R) continue; const o = m.reset(), an = Math.atan2(dz, dl) + s.roll * 0.6; o.c = mulc((Math.floor(dd * 1.6 + an * 0.8) % 2) ? STRAW : STRAWD, 0.92 + KORN(dl * 2, dz * 2, 43) * 0.2); o.sp = 0.03; const p = T.w(dl, vis * 4, R + dz); m.put(p[0], p[1], p[2], T.s[0] * vis, T.s[1] * vis, 0); } }, PI);
D('chair', 24, [DIR], (m, s, T) => { T.org(2.5, 2.5); for (const [l, q] of [[0.5, 0.5], [0.5, 4.5], [4.5, 0.5], [4.5, 4.5]]) T.tube([l, q, 0], [l, q, l < 1 ? 8.6 : 4], 0.32, F(WOODD)); T.box(0.2, 0.2, 4, 4.8, 4.8, 4.7, F(WOODD), F(lin('#c8483a'))); T.box(0.2, 0.6, 6.4, 0.8, 4.4, 8.4, wood(51), F(WOOD)); }, PI);
D('milkdish', 14, [], (m, s, T) => { T.cyl(0, 0, 1.6, 0, 0.9, o => { o.c = lin('#7ab0d8'); o.sp = 0.6; }, (o, X, Y) => { o.c = Math.hypot(X, Y) > 1.15 ? lin('#9ac8e8') : lin('#fbfaf4'); o.sp = 0.7; }); }, PI);
D('storknest', 24, [], (m, s, T) => { const tw = [lin('#8a6a42'), lin('#6e5232'), lin('#a8865a')]; T.ell(0, 0, 1.4, 4.4, 4.4, 1.9, (o, t, p, X, Y, Z) => { o.c = mulc(tw[Math.floor(KORN(X * 2 + Z * 3, Y * 2 - Z * 2, 53) * 3)], 0.85 + KORN(X * 3, Y * 3, 54) * 0.3); if (Z > 2.5 && Math.hypot(X - 8, Y - 8) < 2.8) o.c = lin('#4a3a24'); o.sp = 0.02; });
  for (let i = 0; i < 12; i++) { const a = i * 0.55, r = 3.6 + hash(i, 2, 55) * 1.3; T.tube([Math.cos(a) * 2.6, Math.sin(a) * 2.6, 1.6 + hash(i, 3, 56)], [Math.cos(a + 0.5) * r, Math.sin(a + 0.5) * r, 2.2 + hash(i, 4, 57) * 1.2], 0.16, o => { o.c = tw[i % 3]; o.fine = true; }); } }, PI);
// Heißluftballon (26×26×34): v Farben, burn (Flamme), sh = Bodenschatten
const BALC = [[RED, lin('#f6d23a'), lin('#f6f2e6')], [BLUE, lin('#f6f2e6'), lin('#e8822a')], [lin('#3f9a5a'), lin('#f6d23a'), lin('#8a4a9a')]];
D('hotairballoon', 70, [['v', 3], ['burn', 3, (x, o) => x ? 1 + frOf(o, 8) : 0], ['sh', 2]], (m, s, T) => { const c = BALC[s.v];
  if (s.sh) { T.flat(-9, -9, 9, 9, 0.3, (o, s2) => { if (s2.l * s2.l + s2.q * s2.q > 78) o.skip = true; else { o.c = SHD; o.noH = true; } }); return; }
  T.ell(0, 0, 22, 12.6, 12.6, 12, (o, t, p, X, Y, Z) => { const g = Math.floor(t / 6.2832 * 12 + 0.5) % 3, band = Z > 19 && Z < 23; o.c = band ? c[(g + 1) % 3] : c[g]; if (Math.abs(((t / 6.2832 * 12 + 0.5) % 1) - 0.5) > 0.44) o.c = mulc(o.c, 0.8); o.sp = 0.25; o.sh = 20; if (s.burn && Z < 16) o.e = E(lin('#ffa040'), (16 - Z) * 0.05 * (s.burn === 2 ? 1.4 : 1)); }, null, 12.2);
  T.cone(0, 0, 3.2, 7.8, 8.6, 4, (o, t, k) => { const g = Math.floor(t / 6.2832 * 12 + 0.5) % 3; o.c = mulc(c[g], 0.92); if (s.burn) o.e = E(lin('#ffa040'), 0.5); });
  T.box(-2, -2, 0, 2, 2, 3.6, (o, s2) => { o.c = mulc(lin('#b88a52'), (Math.floor(s2.a * 2) + Math.floor(s2.z * 2)) % 2 ? 0.82 : 1.05); if (s2.z > 3) o.c = lin('#6e4a2a'); }, (o, s2) => { o.c = Math.abs(s2.l) > 1.5 || Math.abs(s2.q) > 1.5 ? lin('#6e4a2a') : lin('#3a2a1c'); });
  for (const [a, b] of [[-2, -2], [-2, 2], [2, -2], [2, 2]]) T.tube([a, b, 3.6], [a * 1.5, b * 1.5, 8.8], 0.14, o => { o.c = lin('#5a4a3a'); o.fine = true; });
  T.ell(0.4, -0.5, 4.5, 0.9, 0.9, 0.95, (o, t, p, X, Y, Z) => { o.c = Z > 4.8 ? HAIRS[0] : SKINS[0]; }); T.ell(-0.7, 0.6, 4.4, 0.85, 0.85, 0.9, (o, t, p, X, Y, Z) => { o.c = Z > 4.6 ? RED : SKINS[1]; });
  T.box(-0.6, -0.6, 6.6, 0.6, 0.6, 7.3, F(CHROMED), F(CHROME)); if (s.burn) { const h = s.burn === 2 ? 3 : 2.2; T.cone(0, 0, 0.8, 0.15, 7.3, h, (o, t, k) => { o.c = k < 0.4 ? lin('#fff4c0') : lin('#ffb040'); o.e = E(lin('#ff9a30'), 4 - k * 2); }); T.light(0, 0, 9, 40, lin('#ffa040'), 1); } }, PI);
// Wäscheleine mit Strampler (Nr. 140)
D('line', 30, [DIR, ['baby', 2], ['fl', 2, (x, o) => frOf(o, 3)]], (m, s, T) => { T.org(0, 0); for (const q of [-7, 7]) { T.tube([0, q, 0], [0, q, 10.4], 0.34, F(WOODD)); T.tube([0, q - 1, 10], [0, q + 1, 10], 0.3, F(WOODD)); }
  for (let q = -7; q <= 7; q += 0.4) T.dot(0, q, 9.9 - Math.sin((q + 7) / 14 * 3.1416) * 0.9, lin('#e8e2d0'));
  const hang = (q, w, h, c, f) => { const z1 = 9.6 - Math.sin((q + 7) / 14 * 3.1416) * 0.9, sw = s.fl ? 0.5 : -0.2; T.quad([0, q - w / 2, z1], [0, q + w / 2, z1], [sw, q - w / 2, z1 - h], (o, s2) => { o.c = c; if (f) f(o, s2); o.sp = 0.03; }); T.dot(0.1, q - w / 2 + 0.3, z1 + 0.3, WOOD); T.dot(0.1, q + w / 2 - 0.3, z1 + 0.3, WOOD); };
  if (s.baby) { hang(-4.6, 2.2, 2.2, WHITE); hang(-1.4, 3, 3.6, lin('#bfe0f4'), (o, s2) => { if (s2.v > 2.2 && Math.abs(s2.u - 1.5) < 0.4) o.skip = true; if (s2.v < 1 && (s2.u < 0.5 || s2.u > 2.5)) o.c = lin('#9ac8e8'); }); hang(2, 2.6, 3.2, lin('#f8d0dc'), (o, s2) => { if (s2.v > 2 && Math.abs(s2.u - 1.3) < 0.35) o.skip = true; }); hang(4.9, 1.6, 1.4, lin('#f4e08a')); }
  else { hang(-4.4, 3, 3.4, WHITE); hang(-0.8, 2.6, 4, BLUE); hang(2.4, 2.6, 2.6, RED); hang(5.2, 2, 3.6, lin('#f4e08a')); } }, PI);
// Wimpelkette zwischen zwei Bildpunkten (wie SLART.ribbon): flattert in 2 Bildern
function bunting(g, x0, y0, x1, y1, s, t) { const x = g.x, n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0))), sag = 2.2 * s, th = Math.max(1, Math.round(s * 0.5)), cs = ['#c8402a', '#f4e04a', '#3a6ab0', '#f29ab8', '#4a8a3c'], fl = Math.floor((t || 0) * 3) % 2, S = Math.max(1, Math.round(s));
  for (let i = 0; i <= n; i++) { const q = i / n, X = x0 + (x1 - x0) * q, Y = y0 + (y1 - y0) * q + Math.sin(q * Math.PI) * sag; x.fillStyle = g.col('#e8e2d0'); x.fillRect(Math.round(X), Math.round(Y), 1, th); }
  const k = Math.max(2, Math.round(n / (3.4 * s))); for (let j = 0; j < k; j++) { const q = (j + 0.5) / k, X = x0 + (x1 - x0) * q, Y = y0 + (y1 - y0) * q + Math.sin(q * Math.PI) * sag + th, sw = (j + fl) % 2 ? S : 0; x.fillStyle = g.col(cs[j % 5]); for (let r = 0; r < 3; r++) x.fillRect(Math.round(X - (1.5 - r * 0.5) * S + (r ? sw * r / 2 : 0)), Math.round(Y + r * S), Math.max(1, Math.round((3 - r) * S)), S); } }

// =====================================================================================================================
// 4. Figuren: Hand-Requisiten und Haltungen im echten Figuren-Bild (PEOPLEART), 4 Richtungen, 4 Bilder je Bewegung
// =====================================================================================================================
const PA = () => root.PEOPLEART;
const WV = [[1, 0], [0, 1], [0, -1], [-1, 0]], scr2 = (wx, wy) => [wx - wy, (wx + wy) / 2], FW = WV.map(v => scr2(v[0], v[1])), SD = WV.map(v => scr2(-v[1], v[0]));
const N_UP = [0, 0.15, 0.99], N_FR = [0, 0.75, 0.66];
function fcanvas(base, k, L, T, R, B) { L *= k; T *= k; R *= k; B *= k; const w = base.w + L + R, h = base.h + T + B, n = w * h; return { w, h, ax: base.ax + L, ay: base.ay + T, k, alb: new Float32Array(n * 3), nrm: new Float32Array(n * 3), emi: new Float32Array(n * 3), a: new Float32Array(n), spec: new Float32Array(n) }; }
// Grundbild einsetzen; lean = Oberkörper nach vorn geneigt (Bildpunkte am Kopf), map = Farbe je Punkt ändern (Verkleidung)
function fblit(s, b, dx, dy, lean, ldir) { const ox = s.ax - b.ax + Math.round(dx * s.k), oy = s.ay - b.ay + Math.round(dy * s.k);
  for (let y = 0; y < b.h; y++) { const ty = y + oy; if (ty < 0 || ty >= s.h) continue; const sh = lean ? Math.round(lean * s.k * cl((b.ay - y) / (11 * s.k), 0, 1)) * ldir : 0;
    for (let x = 0; x < b.w; x++) { const i = y * b.w + x, a = b.a[i]; if (a <= 0.02) continue; const tx = x + ox + sh; if (tx < 0 || tx >= s.w) continue; const o = ty * s.w + tx, i3 = i * 3, o3 = o * 3;
      for (let q = 0; q < 3; q++) { s.alb[o3 + q] = b.alb[i3 + q]; s.nrm[o3 + q] = b.nrm[i3 + q]; s.emi[o3 + q] = b.emi[i3 + q]; } s.a[o] = a; s.spec[o] = b.spec[i]; } } }
function fdot(s, X, Y, col, o) { if (X < 0 || Y < 0 || X >= s.w || Y >= s.h) return; const i = Y * s.w + X; o = o || {}; if (o.u && s.a[i] > 0.5) return; if (o.on && s.a[i] < 0.5) return;
  const c = typeof col === 'string' ? lin(col) : col, n = o.n || N_FR, al = o.al == null ? 1 : o.al, i3 = i * 3;
  if (al < 1 && s.a[i] > 0) { for (let q = 0; q < 3; q++) s.alb[i3 + q] = s.alb[i3 + q] * (1 - al) + c[q] * al; if (o.e) for (let q = 0; q < 3; q++) s.emi[i3 + q] = o.e[q] * al; return; }
  s.alb[i3] = c[0]; s.alb[i3 + 1] = c[1]; s.alb[i3 + 2] = c[2]; s.nrm[i3] = n[0]; s.nrm[i3 + 1] = n[1]; s.nrm[i3 + 2] = n[2]; const e = o.e; s.emi[i3] = e ? e[0] : 0; s.emi[i3 + 1] = e ? e[1] : 0; s.emi[i3 + 2] = e ? e[2] : 0; s.a[i] = al; s.spec[i] = o.sp || 0.08; }
function fpt(s, x, y, col, o, t) { const k = s.k, n = Math.max(1, Math.round((t || 1) * k)), X0 = Math.round(s.ax + x * k - (n - 1) / 2), Y0 = Math.round(s.ay + y * k - (n - 1) / 2); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) fdot(s, X0 + i, Y0 + j, col, o); }
function fseg(s, x0, y0, x1, y1, col, o, t) { const k = s.k, n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * k * 1.3)); for (let q = 0; q <= n; q++) { const f = q / n; fpt(s, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, typeof col === 'function' ? col(f) : col, o, t); } }
function fbox(s, x, y, w, h, col, o) { const k = s.k, X0 = Math.round(s.ax + x * k), Y0 = Math.round(s.ay + y * k), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) fdot(s, X0 + i, Y0 + j, typeof col === 'function' ? col(i / W, j / H) : col, o); }
function fdisc(s, x, y, r, col, o) { const k = s.k, R = r * k, X0 = s.ax + x * k, Y0 = s.ay + y * k; for (let j = -Math.ceil(R); j <= Math.ceil(R); j++) for (let i = -Math.ceil(R); i <= Math.ceil(R); i++) { const d = Math.hypot(i, j) / R; if (d <= 1) { const c = typeof col === 'function' ? col(d, i / R, j / R) : col; if (c) fdot(s, Math.round(X0 + i), Math.round(Y0 + j), c, o); } } }
// Höhe der Figur im Bild (Kinder sind kleiner): oberste belegte Zeile über den Füßen, in Figuren-Punkten
function figH(b, k) { for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (b.a[y * b.w + x] > 0.4) return (b.ay - y) / k; return 12; }
const EW = [3.2, 2.5, 1.1], EG = [2.6, 2.2, 0.9];
const CONEC = [['#f29ab8', '#fff6e0'], ['#8a5a3c', '#f4e08a'], ['#bfe8d0', '#f29ab8']], SATC = ['#c8402a', '#3a6ab0', '#4a8a3c', '#e8822a'], LANC = [['#ffd84a', [3.4, 2.6, 0.8]], ['#e8f0ff', [2.2, 2.6, 3.2]], ['#ff8a5a', [3.4, 1.4, 0.8]], ['#fff0a0', [3.2, 2.8, 1.2]]];
// HOLD[name]: { box: [links, oben, rechts, unten] Zusatzrand, pose?(ph) → [anim, bild, dx, dy], lean?, back?: 1 (hinter der Figur), draw(s, d, ph, P, o, G) }
// P(f, sd, z) → Bildpunkt relativ zu den Füßen (f vorwärts, sd seitwärts, z hoch, bereits auf die Figurgröße gerechnet); G = { h: Größe, top: Kopfhöhe, U: hinter der Figur, O: davor }
const HOLD = {
  veil: { box: [4, 2, 4, 0], draw(s, d, ph, P, o, G) { const sw = [0, 0.5, 0, -0.5][ph]; for (let z = 4.5; z <= G.top + 0.4; z += 0.5) { const k = (G.top - z) / 7, c = P(-1.2 - k * 1.6, sw * k * 2, z); for (let w = -1.6 - k; w <= 1.6 + k; w += 0.5) { const q = P(0, w, 0); fpt(s, c[0] + q[0], c[1] + q[1], '#fbf8f0', Object.assign({ al: 0.82, n: N_UP }, d > 1 ? null : { u: 1 })); } } const t = P(0, 0, G.top + 0.2); fbox(s, t[0] - 2, t[1] - 0.5, 4, 1, '#ffffff', { on: 1, al: 0.9 }); } },
  satchel: { box: [3, 0, 3, 0], draw(s, d, ph, P, o, G) { const c = SATC[(o.v | 0) % 4], bob = ph & 1 ? -0.5 : 0, q = P(-1.6, 0, 7.6 * G.h + bob), op = d > 1 ? null : { u: 1 }; fbox(s, q[0] - 2, q[1], 4, 4.4 * G.h, (i, j) => j < 0.3 ? '#f4e04a' : i > 0.75 ? mulc(lin(c), 0.7) : c, op); if (d > 1) { fpt(s, q[0], q[1] + 2, '#f4e04a'); fbox(s, q[0] - 2, q[1] + 4.4 * G.h - 1, 4, 1, mulc(lin(c), 0.6)); } else { const f = P(0.9, 0, 0); for (const sd of [-1.4, 1.4]) { const a = P(0.8, sd, 8.6 * G.h), b = P(0.8, sd, 6.4 * G.h); fseg(s, a[0], a[1], b[0], b[1], c, { on: 1 }); } void f; } } },
  icecone: { box: [3, 2, 3, 0], draw(s, d, ph, P, o, G) { const c = CONEC[(o.v | 0) % 3], h = P(1.6, 2, 6.2 * G.h), op = G.O; fpt(s, h[0], h[1], '#d8a25a', op); fpt(s, h[0], h[1] - 1, '#e8b870', op); fpt(s, h[0], h[1] - 2, c[0], op, 1.6); fpt(s, h[0], h[1] - 3.2, c[1], op, 1.2); } },
  pizzabox: { box: [4, 0, 4, 0], arms: 'fwd', draw(s, d, ph, P, o, G) { const c = P(2.6, 0, 5.6 * G.h); fbox(s, c[0] - 2.5, c[1] - 1, 5, 1.6, (i, j) => j < 0.4 ? '#f6f0e0' : '#d8ccb0', G.O); fbox(s, c[0] - 1, c[1] - 0.4, 2, 0.6, '#c8382a', G.O); } },
  docbag: { box: [4, 0, 4, 0], draw(s, d, ph, P, o, G) { const c = P(0.4, 2.6, 2.2 * G.h); fbox(s, c[0] - 1.5, c[1] - 1.4, 3.4, 2.6, (i, j) => j < 0.3 ? '#8a5a3c' : '#5a3420', G.O); fpt(s, c[0], c[1] - 2, '#3a2010', G.O); fpt(s, c[0], c[1] - 0.2, '#e8c040', G.O); } },
  cake: { box: [4, 2, 4, 0], arms: 'fwd', draw(s, d, ph, P, o, G) { const c = P(2.6, 0, 5.8 * G.h); fbox(s, c[0] - 2.5, c[1], 5, 0.8, '#f6f2e6', G.O); fbox(s, c[0] - 1.5, c[1] - 2, 3.2, 2, (i, j) => j < 0.35 ? '#fff6e8' : '#f29ab8', G.O); fpt(s, c[0], c[1] - 2.6, '#c8382a', G.O); } },
  glass: { box: [3, 0, 3, 0], draw(s, d, ph, P, o, G) { const h = P(1.8, 2, 6 * G.h); fbox(s, h[0] - 0.5, h[1] - 2, 1.4, 2.4, (i, j) => j < 0.35 ? '#e8f6fc' : '#9ad0e8', Object.assign({ sp: 0.9 }, G.O)); } },
  pieplate: { box: [4, 4, 4, 0], arms: 'fwd', draw(s, d, ph, P, o, G) { const c = P(2.6, 0, 5.8 * G.h); fbox(s, c[0] - 2, c[1], 4.4, 0.8, '#f6f2e6', G.O); fbox(s, c[0] - 1.5, c[1] - 1.2, 3.4, 1.2, (i, j) => j < 0.4 ? '#e8b870' : '#b87a34', G.O); fpt(s, c[0] + [0, 0.6, 0, -0.6][ph], c[1] - 2.4 - (ph & 1), '#ffffff', { al: 0.6, u: 1 }); fpt(s, c[0] - [0, 0.6, 0, -0.6][ph], c[1] - 3.8, '#ffffff', { al: 0.4, u: 1 }); } },
  spade: { box: [8, 3, 8, 2], pose: ph => [ph === 2 ? 'talk' : 'idle', 0, 0, ph === 0 ? 1 : 0], draw(s, d, ph, P, o, G) { const bl = [P(3.3, 0.2, 0.2), P(3, 0.4, 2), P(1.8, 2.6, 5.4), P(2.8, 1.2, 2.6)][ph], h0 = [P(0.8, -0.4, 5.4), P(0.6, -0.4, 5.8), P(0.2, 0.4, 7.4), P(0.6, 0, 6)][ph], sn = o.snow;
      fseg(s, h0[0], h0[1], bl[0], bl[1], '#b88a52', G.O); fbox(s, bl[0] - (sn ? 1.6 : 1), bl[1] - 0.5, sn ? 3.4 : 2, 1.6, (i, j) => j < 0.5 ? (sn ? '#f0c82c' : '#c4ccd4') : (sn ? '#c89a18' : '#7a848e'), Object.assign({ sp: 0.7, n: N_UP }, G.O));
      const ec = sn ? '#f4f7fb' : '#6a4a30'; if (ph === 1) fpt(s, bl[0], bl[1] - 1, ec, G.O, sn ? 1.6 : 1); if (ph === 2) { const a = P(2.6, 3.8, 4.4), b = P(3.2, 4.8, 2.8); fpt(s, a[0], a[1], ec, { u: 1 }); fpt(s, b[0], b[1], ec, { u: 1, al: 0.8 }); } } },
  wateringcan: { box: [5, 0, 5, 1], draw(s, d, ph, P, o, G) { const h = P(1.8, 1.8, 4.6 * G.h), tip = ph === 1 || ph === 2, sg = FW[d][0] >= 0 ? 1 : -1; fbox(s, h[0] - 1.5, h[1] - 1.5 + (tip ? 0.5 : 0), 3, 2.4, (i, j) => j < 0.3 ? '#6ab87a' : '#3f8a4a', G.O); fseg(s, h[0] + sg * 1.5, h[1] - 0.4, h[0] + sg * 3.2, h[1] - (tip ? 0.2 : 1.6), '#3f8a4a', G.O); fpt(s, h[0], h[1] - 2.4, '#2a5e34', G.O);
      if (tip) for (let k = 0; k < 3; k++) fpt(s, h[0] + sg * (3.4 + k * 0.3), h[1] + 0.8 + k * 1.2 + (ph === 2 ? 0.6 : 0), '#bfe6f8', { u: 1, al: 0.9 }); } },
  sponge: { box: [5, 2, 5, 0], pose: ph => [ph & 1 ? 'talk' : 'idle', 0, 0, 0], draw(s, d, ph, P, o, G) { const h = P(2.4, [-1.6, 0, 1.6, 0][ph], (6 + (ph & 1) * 1.6) * G.h); fpt(s, h[0], h[1], '#f4e04a', G.O, 2); fpt(s, h[0] + 1, h[1] + 1, '#ffffff', { al: 0.7, u: 1 }); if (ph & 1) fpt(s, h[0] - 1, h[1] + 2, '#e8f6fc', { al: 0.6, u: 1 }); } },
  hose: { box: [8, 0, 8, 1], draw(s, d, ph, P, o, G) { const h = P(1.8, 2, 5 * G.h), g = P(-3, 4.5, 0), m2 = [(h[0] + g[0]) / 2, g[1] - 0.6]; fseg(s, h[0], h[1], m2[0], m2[1], '#3f9a5a', G.O); fseg(s, m2[0], m2[1], g[0], g[1], '#3f9a5a', { u: 1 }); const n = P(3.2, 2, 5.2 * G.h); fseg(s, h[0], h[1], n[0], n[1], '#c8a030', G.O); } },
  firehose: { box: [9, 0, 9, 1], arms: 'fwd', pose: ph => ['idle', 0, 0, ph & 1 ? 0 : 0], draw(s, d, ph, P, o, G) { const tw = ph & 1 ? 0.5 : 0, h = P(2.4, 0.6, 5.2 * G.h + tw), n = P(4.6, 0.6, 5.6 * G.h + tw), g = P(-2, 3, 0.2), g2 = P(-6.5, 2, 0.2); fseg(s, h[0], h[1], n[0], n[1], '#c8a030', Object.assign({ sp: 0.8 }, G.O), 1.3); fpt(s, n[0], n[1], '#8a6a20', G.O);
      fseg(s, h[0], h[1], g[0], g[1], '#e8dcc0', { u: 1 }, 1.3); fseg(s, g[0], g[1], g2[0], g2[1], '#e8dcc0', { u: 1, n: N_UP }, 1.3); } },
  firehelmet: { box: [2, 3, 2, 0], draw(s, d, ph, P, o, G) { const t = P(0, 0, G.top); fbox(s, t[0] - 3, t[1] - 0.6, 6, 1.2, '#8e2218'); fbox(s, t[0] - 2.5, t[1] - 2.6, 5, 2.2, (i, j) => j < 0.3 ? '#e8523a' : '#c8382a', { sp: 0.6 }); fbox(s, t[0] - 0.5, t[1] - 3.2, 1, 0.8, '#c8382a'); if (d < 2) fpt(s, t[0], t[1] - 1.4, '#f4e04a'); else { const b = P(-1.5, 0, G.top - 0.4); fbox(s, b[0] - 2, b[1] - 0.4, 4, 1, '#8e2218', { u: 1 }); } } },
  bandcap: { box: [3, 4, 3, 1], draw(s, d, ph, P, o, G) { const t = P(0, 0, G.top), v = P(1.1, 0, G.top - 1.3), y1 = t[1] - 1.7, y0 = t[1] + 1.2, R = Math.max(3, Math.round((y0 - y1) * s.k));   /* 31-BUG: Schirmmütze sitzt auf dem Kopf (deckt das Haar), Krone leicht ausgestellt, Goldband, glänzender Schirm nach vorn, kleiner Federbusch – auch in HD */
    for (let r = 0; r <= R; r++) { const u = r / R, w = 2.45 - u * 0.35, y = y1 + r / s.k; fbox(s, t[0] - w, y, w * 2, 1 / s.k, i => r === 0 ? (i < 0.3 ? '#4e66a0' : '#3e5690') : u > 0.72 ? (i < 0.22 ? '#f6dc78' : i > 0.8 ? '#b8902a' : '#e8c040') : (i < 0.22 ? '#34497a' : i > 0.8 ? '#16223c' : '#22345e'), r === 0 ? { n: N_UP, sp: 0.3 } : { sp: u > 0.72 ? 0.8 : 0.25 }); }
    if (d < 2) { const vx = t[0] + (v[0] - t[0]) * 0.7; fbox(s, vx - 2.1, y0 + 0.15, 4.2, 0.9, (i, j) => j < 0.4 ? (i < 0.3 ? '#4a4d56' : '#2a2c33') : '#0e0f12', { sp: 0.9 }); fpt(s, t[0] + (v[0] - t[0]) * 0.5, y1 + (y0 - y1) * 0.4, '#f6dc78', { sp: 0.9 }); }
    fpt(s, t[0], y1 - 0.5, '#c8382a', { sp: 0.2 }); fpt(s, t[0], y1 - 1.2, '#f6f2e6', { sp: 0.2 }); } },
  bassdrum: { box: [7, 2, 7, 0], draw(s, d, ph, P, o, G) { const c = P(2.6, 0, 5.6 * G.h), hit = ph & 1; fdisc(s, c[0], c[1], 3.6, (dd) => dd > 0.82 ? '#c8382a' : dd > 0.7 ? '#e8c040' : '#f6f2e6', G.O); if (d < 2) { fpt(s, c[0], c[1], '#22345e', null, 1.4); const m = hit ? [c[0] + 1.5, c[1] - 0.5] : [c[0] + 3.6, c[1] - 3.6]; fseg(s, c[0] + 3.4, c[1] - 1.2, m[0], m[1], '#b88a52'); fpt(s, m[0], m[1], '#f6f2e6', null, 1.5); } for (const sd of [-1.2, 1.2]) { const a = P(0.9, sd, 9 * G.h), b = P(1.3, sd, 6.5 * G.h); fseg(s, a[0], a[1], b[0], b[1], '#f6f2e6', { on: 1 }); } } },
  trumpet: { box: [7, 0, 7, 0], pose: () => ['talk', 0, 0, 0], draw(s, d, ph, P, o, G) { const a = P(1.3, 0.4, G.top - 3), b = P(5.4, 0.4, G.top - 2.8 + (ph & 1 ? 0.4 : 0)); fseg(s, a[0], a[1], b[0], b[1], '#e8c040', Object.assign({ sp: 0.9 }, G.O)); fpt(s, b[0], b[1], '#f4dc70', Object.assign({ sp: 0.9 }, G.O), 1.8); fpt(s, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.8, '#c8a030', G.O); } },
  tuba: { box: [6, 7, 6, 0], draw(s, d, ph, P, o, G) { const c = P(1.6, 1.4, 6 * G.h), bl = P(0.6, 1.4, G.top + 2.6 + (ph & 1 ? 0.4 : 0)); fdisc(s, c[0], c[1], 2.6, (dd) => dd > 0.6 ? '#e8c040' : dd > 0.35 ? '#c8a030' : '#8a6a20', Object.assign({ sp: 0.9 }, G.O)); fseg(s, c[0], c[1] - 2, bl[0], bl[1], '#e8c040', Object.assign({ sp: 0.9 }, G.O), 1.4); fdisc(s, bl[0], bl[1] - 1, 2.6, (dd) => dd > 0.75 ? '#f4dc70' : dd > 0.4 ? '#c8a030' : '#6a4a10', { sp: 0.9 }); } },
  camera: { box: [4, 0, 4, 0], pose: () => ['talk', 0, 0, 0], draw(s, d, ph, P, o, G) { const c = P(1.9, 0, G.top - 2.6); fbox(s, c[0] - 1.5, c[1] - 1, 3, 2, (i, j) => j < 0.3 ? '#8a8f94' : '#2a2c33', G.O); if (d < 2) fpt(s, c[0], c[1], '#6c9cb4', { sp: 0.9 }); fpt(s, c[0] + 1, c[1] - 1.4, '#d2d9df', G.O); } },
  map: { box: [5, 0, 5, 0], arms: 'fwd', draw(s, d, ph, P, o, G) { const c = P(2.4, 0, 6.4 * G.h); fbox(s, c[0] - 2.5, c[1] - 2, 5.4, 3.6, (i, j) => { const fold = Math.abs(i - 0.34) < 0.06 || Math.abs(i - 0.67) < 0.06, jj = o.flip ? 1 - j : j; return fold ? '#d8ccb0' : (jj < 0.3 && i > 0.5 ? '#9ad0e8' : Math.abs(jj - 0.6 - (i - 0.5) * 0.4) < 0.1 ? '#c8382a' : jj > 0.8 ? '#a8d08a' : '#f6f0dc'); }, G.O); } },
  tourflag: { box: [5, 8, 5, 0], pose: () => ['talk', 0, 0, 0], draw(s, d, ph, P, o, G) { const h = P(1.2, 2.2, 7 * G.h), t = P(1.2, 2.2, G.top + 6); fseg(s, h[0], h[1], t[0], t[1], '#d2d9df', G.O); const sg = ph & 1 ? 1 : 0; for (let k = 0; k < 4; k++) fbox(s, t[0] + 0.6 + k, t[1] + (k > 1 ? sg * 0.5 : 0) + k * 0.3, 1, 2.6 - k * 0.6, k % 2 ? '#f6d23a' : '#e8822a', { u: 1 }); } },
  stick: { box: [4, 2, 4, 0], draw(s, d, ph, P, o, G) { const a = P(1.6, 2.4, 0), b = P(1.2, 2.2, 11.4); fseg(s, a[0], a[1], b[0], b[1], '#8a6a42', G.O); fpt(s, b[0] + (FW[d][0] >= 0 ? 1 : -1), b[1], '#8a6a42', G.O); } },
  pitchfork: { box: [5, 4, 5, 0], draw(s, d, ph, P, o, G) { const a = P(1.6, 2.4, 0), b = P(1.2, 2.2, 11); fseg(s, a[0], a[1], b[0], b[1], '#b88a52', G.O); for (const w of [-1.5, 0, 1.5]) fseg(s, b[0] + w, b[1] - 0.6, b[0] + w, b[1] - 3, '#c4ccd4', Object.assign({ sp: 0.9 }, G.O), 0.5); fseg(s, b[0] - 1.5, b[1], b[0] + 1.5, b[1], '#7a848e', G.O, 0.5); } },
  jug: { box: [4, 0, 4, 0], draw(s, d, ph, P, o, G) { const h = P(1.8, 2, 5.4 * G.h); fbox(s, h[0] - 1, h[1] - 2.4, 2.4, 3.2, (i, j) => j < 0.25 ? '#c8a888' : '#9a6a4a', G.O); fpt(s, h[0] + 1.6, h[1] - 1, '#7a4a2a', G.O); } },
  scraper: { box: [5, 2, 5, 0], pose: ph => [ph & 1 ? 'talk' : 'idle', 0, 0, 0], draw(s, d, ph, P, o, G) { const h = P(2.6, [-1, 0.4, 1, -0.4][ph], 5.6 * G.h); fbox(s, h[0] - 1, h[1] - 1, 2, 1.4, (i, j) => j < 0.5 ? '#3f7ab0' : '#d2d9df', G.O); if (ph & 1) { fpt(s, h[0] + 1, h[1] + 1.4, '#f4f7fb', { u: 1, al: 0.8 }); fpt(s, h[0] - 1, h[1] + 2.4, '#f4f7fb', { u: 1, al: 0.6 }); } } },
  gritbucket: { box: [6, 0, 6, 1], draw(s, d, ph, P, o, G) { const h = P(0.6, 2.6, 2.6 * G.h); fbox(s, h[0] - 1.5, h[1] - 1.6, 3.4, 3, (i, j) => j < 0.3 ? '#c88a4a' : i > 0.7 ? '#6a747c' : '#9aa4ac', G.O); fseg(s, h[0] - 1, h[1] - 2.2, h[0] + 1.2, h[1] - 2.2, '#5a646c', G.O); if (ph & 1) for (let k = 0; k < 4; k++) { const q = P(2.6 + k * 0.8, -1.4 + k * 0.5, 2.4 - k * 0.7); fpt(s, q[0], q[1], k % 2 ? '#c88a4a' : '#e8c8a0', { u: 1 }); } } },
  handfan: { box: [4, 2, 4, 0], pose: () => ['talk', 0, 0, 0], draw(s, d, ph, P, o, G) { const c = P(1.8, 1.6, G.top - 4 + (ph & 1 ? 0.6 : 0)), sg = ph & 1 ? 1 : -1; for (let k = -2; k <= 2; k++) fseg(s, c[0], c[1], c[0] + k * 1 + sg * 0.6, c[1] - 2.6 + Math.abs(k) * 0.5, k % 2 ? '#f29ab8' : '#fbe0e8', G.O); } },
  handlantern: { box: [5, 0, 5, 1], draw(s, d, ph, P, o, G) { const sw = [0, 0.4, 0, -0.4][ph], h = P(1.2, 2.4, 4.6 * G.h), c = [h[0] + sw, h[1] + 2]; fseg(s, h[0], h[1], c[0], c[1] - 1, '#3a3a40', G.O); fbox(s, c[0] - 1, c[1] - 1, 2.4, 3, (i, j) => j < 0.2 || j > 0.85 ? '#3a3a40' : '#ffe08a', Object.assign({ e: null }, G.O)); fbox(s, c[0] - 0.5, c[1] - 0.4, 1.4, 1.8, '#fff2b0', Object.assign({ e: EW }, G.O)); } },
  paperlantern: { box: [7, 3, 7, 0], draw(s, d, ph, P, o, G) { const L = LANC[(o.v | 0) % 4], sw = [0, 0.5, 0, -0.5][ph], h = P(1.4, 2, 6 * G.h), t = P(4.6, 2, 9.6 * G.h), c = [t[0] + sw, t[1] + 2.6]; fseg(s, h[0], h[1], t[0], t[1], '#b88a52', G.O); fseg(s, t[0], t[1], c[0], c[1] - 1.6, '#5a4a3a', G.O);
      const v = (o.v | 0) % 4; fdisc(s, c[0], c[1], v === 2 ? 1.7 : 2, L[0], Object.assign({ e: L[1].map(x => x * 0.3) }, G.O)); if (v === 2) { fpt(s, c[0] + 2.2, c[1], L[0], Object.assign({ e: L[1] }, G.O)); fpt(s, c[0] - 1, c[1] - 0.4, '#17181c', G.O, 0.6); } if (v === 1) fdisc(s, c[0] + 0.9, c[1] - 0.5, 1.3, '#1c2434', G.O); if (v === 3) for (const [a, b] of [[0, -2.6], [0, 2.6], [-2.6, 0], [2.6, 0]]) fpt(s, c[0] + a, c[1] + b, L[0], G.O, 0.6); if (v === 0) for (let k = 0; k < 4; k++) fpt(s, c[0] + Math.cos(k * 1.571 + 0.785) * 2.6, c[1] + Math.sin(k * 1.571 + 0.785) * 2.6, '#f0a020', G.O, 0.5); } },
  sweetbowl: { box: [4, 0, 4, 0], arms: 'fwd', draw(s, d, ph, P, o, G) { const c = P(2.5, 0, 5.6 * G.h); fbox(s, c[0] - 2, c[1] - 0.6, 4.4, 1.8, (i, j) => j < 0.3 ? '#e8f0f4' : '#9ac8e8', G.O); ['#c8382a', '#f4e04a', '#f29ab8', '#5ab870'].forEach((cc, k) => fpt(s, c[0] - 1.5 + k, c[1] - 1.2 - (k % 2) * 0.5, cc, G.O)); } },
  bouquet2: { box: [3, 2, 3, 0], draw(s, d, ph, P, o, G) { const h = P(1.8, 1.6, 6 * G.h); fpt(s, h[0], h[1], '#4a8a3c', G.O); ['#f29ab8', '#ffffff', '#f4e04a'].forEach((c, k) => fpt(s, h[0] - 1 + k, h[1] - 1.4 - (k === 1 ? 0.8 : 0), c, G.O)); } },
  // Fahrrad wird gefahren (Hebamme): Figur sitzt 2 Punkte höher, Räder drehen
  bike: { box: [7, 0, 7, 1], up: 2, pose: (ph) => ['walk', ph, 0, 0], draw(s, d, ph, P, o, G) { const a = P(-3.6, 0, 2), b = P(3.8, 0, 2), u1 = { u: 1 }, sp = ph & 1; for (const c of [a, b]) { fdisc(s, c[0], c[1], 2.3, (dd, i, j) => dd > 0.68 ? '#202227' : (Math.abs(sp ? i - j : i) < 0.22 || Math.abs(sp ? i + j : j) < 0.22) ? '#b8c0c8' : null, u1); }
      const st = P(-0.8, 0, 5.4), hb = P(3, 0, 6.4), bb = P(0, 0, 2.2); fseg(s, a[0], a[1], st[0], st[1], '#c8382a', u1); fseg(s, st[0], st[1], bb[0], bb[1], '#c8382a', u1); fseg(s, bb[0], bb[1], hb[0], hb[1], '#c8382a', u1); fseg(s, hb[0], hb[1], b[0], b[1], '#8b949c', u1); fseg(s, a[0], a[1], bb[0], bb[1], '#c8382a', u1); const g = P(3, 1.4, 6.6), g2 = P(3, -1.4, 6.6); fseg(s, g[0], g[1], g2[0], g2[1], '#17181c', G.O); } },
  // Haltungen ohne eigenes Ding (das 3D-Modell zeichnet die Regie daneben): Arme nach vorn / hinten, Schieben
  carry: { box: [3, 0, 3, 0], arms: 'fwd', draw() {} }, carryB: { box: [3, 0, 3, 0], arms: 'back', draw() {} }, push: { box: [4, 0, 4, 0], arms: 'fwd', lean: 1.6, draw() {} },
};
HOLD.snowshovel = { box: HOLD.spade.box, pose: HOLD.spade.pose, draw(s, d, ph, P, o, G) { HOLD.spade.draw(s, d, ph, P, Object.assign({ snow: 1 }, o), G); } };
// Verkleidung: Überzug über die ganze Figur (v sheet | witch | robot)
function costume(s, d, v, G, P) { const n = s.w * s.h, k = s.k, yT = s.ay - G.top * k, front = d < 2, col = (i, c, sp, e) => { const i3 = i * 3; s.alb[i3] = c[0]; s.alb[i3 + 1] = c[1]; s.alb[i3 + 2] = c[2]; s.spec[i] = sp || 0.05; s.emi[i3] = e ? e[0] : 0; s.emi[i3 + 1] = e ? e[1] : 0; s.emi[i3 + 2] = e ? e[2] : 0; };
  if (v === 'sheet') { const W = lin('#f4f2ea'), Wd = lin('#d4d6dc'); for (let y = 0; y < s.h; y++) { const z = (s.ay - y) / k; if (z < 0.6 || z > G.top + 0.6) continue; let x0 = s.w, x1 = -1; for (let x = 0; x < s.w; x++) if (s.a[y * s.w + x] > 0.4) { if (x < x0) x0 = x; if (x > x1) x1 = x; } if (x1 < 0) continue; const wd = z < 5 ? k : 0; for (let x = x0 - wd; x <= x1 + wd; x++) { if (x < 0 || x >= s.w) continue; const i = y * s.w + x; if (z < 1.4 && ((x / k) | 0) % 2) continue; if (s.a[i] < 0.4) { s.a[i] = 1; s.nrm[i * 3] = 0; s.nrm[i * 3 + 1] = 0.75; s.nrm[i * 3 + 2] = 0.66; } col(i, (x - x0) > (x1 - x0) * 0.7 ? Wd : W); } }
    if (front) for (const sd of [-1.1, 1.1]) { const e = P(1, sd, G.top - 2.4); fpt(s, e[0], e[1], '#17181c', { on: 1 }, 1.2); } return; }
  if (v === 'witch') { const pur = lin('#5a3a8e'), bk = lin('#1e1a24'); for (let i = 0; i < n; i++) { if (s.a[i] < 0.4) continue; const z = (s.ay - ((i / s.w) | 0)) / k; if (z > 2 && z < G.top - 3.2) col(i, pur); } const t = P(0, 0, G.top - 0.6); fbox(s, t[0] - 3.5, t[1] - 0.5, 7, 1, bk); for (let j = 0; j < 4; j++) fbox(s, t[0] - 2 + j * 0.5, t[1] - 1.5 - j, 4 - j, 1, j === 0 ? lin('#e8822a') : bk); return; }
  const g1 = lin('#aab4bc'), g2 = lin('#7a848e'), b = P(0, 0, 0), top = G.top; fbox(s, b[0] - 3, b[1] - (top - 3.4), 6, top - 6, (i, j) => i > 0.75 ? g2 : g1, { sp: 0.6 }); fbox(s, b[0] - 2.5, b[1] - top - 0.4, 5, 3.6, (i, j) => i > 0.78 ? g2 : g1, { sp: 0.6 }); fpt(s, b[0], b[1] - top - 1.2, '#7a848e'); fpt(s, b[0], b[1] - top - 2, '#c8382a', { e: [2.4, 0.4, 0.3] });
  if (front) { for (const sd of [-1, 1]) { const e = P(1, sd, top - 1.6); fpt(s, e[0], e[1], '#ffe08a', { e: EW, on: 1 }); } const c = P(1, 0, top - 6); fbox(s, c[0] - 1.5, c[1] - 1, 3, 2, (i, j) => (i < 0.34 ? '#c8382a' : i < 0.67 ? '#f4e04a' : '#5ab870'), { on: 1 }); } }
// Arme nach vorn/hinten: Ärmel in der Farbe des Oberteils (aus dem Bild gelesen), Hand in Hautfarbe
function arms(s, d, mode, P, G) { const k = s.k, cy = Math.round(s.ay - 7.4 * G.h * k), cx = s.ax; let c = null; for (let dx = 0; dx <= 2 * k && !c; dx++) for (const sg of [1, -1]) { const i = cy * s.w + cx + sg * dx; if (s.a[i] > 0.5) { c = [s.alb[i * 3], s.alb[i * 3 + 1], s.alb[i * 3 + 2]]; break; } } if (!c) return;
  const f = mode === 'back' ? -2.4 : 2.6, op = (mode === 'back') === (d < 2) ? { u: 1 } : null; for (const sd of [-1.9, 1.9]) { const a = P(0.3, sd, 8 * G.h), b = P(f, sd * 0.8, 5.8 * G.h); fseg(s, a[0], a[1], b[0], b[1], c, op); fpt(s, b[0], b[1], SKINS[0], op); } }
function compose(base, look, holds, d, anim, fr, k) {
  let po = null, lean = 0, up = 0; for (const hd of holds) { const Hd = HOLD[hd.art]; if (!Hd) continue; if (Hd.pose && anim !== 'walk' && !po) po = Hd.pose(fr); if (Hd.pose && Hd.up && !po) po = Hd.pose(fr); if (Hd.lean) lean = Hd.lean; if (Hd.up) up = Hd.up; }
  const b = po ? base(po[0], d, po[1]) : base(anim, d, anim === 'walk' ? fr : 0); if (!b || !b.alb) return b;
  const bx = [1, 1, 1, 1]; for (const hd of holds) { const q = hd.art === 'costume' ? [2, 5, 2, 0] : (HOLD[hd.art] || {}).box; if (q) for (let i = 0; i < 4; i++) bx[i] = Math.max(bx[i], q[i]); } if (up) bx[1] += up;
  const s = fcanvas(b, k, bx[0], bx[1], bx[2], bx[3]), h = cl(figH(b, k) / 12.4, 0.5, 1.1), G = { h, top: figH(b, k) + up, U: { u: 1 }, O: d > 1 ? { u: 1 } : null };
  const P = (f, sd, z) => [FW[d][0] * f * h + SD[d][0] * sd * h, FW[d][1] * f * h + SD[d][1] * sd * h - z - (z > 0.5 ? up : 0)];
  const ph = fr & 3, pre = holds.filter(q => q.art === 'bike'); for (const hd of pre) HOLD.bike.draw(s, d, ph, P, hd, G);
  fblit(s, b, po ? po[2] : 0, (po ? po[3] : 0) - up, lean, FW[d][0] >= 0 ? 1 : -1);
  for (const hd of holds) if (hd.art === 'costume') costume(s, d, hd.v || 'sheet', G, P);
  for (const hd of holds) { const Hd = HOLD[hd.art]; if (!Hd || hd.art === 'bike') continue; if (Hd.arms) arms(s, d, Hd.arms, P, G); Hd.draw(s, d, ph, P, hd, G); }
  return s;
}
// Figur mit Requisiten: gleiches Format wie PEOPLEART.make. holds = [{ art, v … }] oder ein Name. Ohne Bewegung zählt frame als Bewegungsbild 0–3 der Requisite.
const FIGS = new Map();
const holdKey = holds => holds.map(q => q.art + (q.v == null ? '' : ':' + q.v) + (q.flip ? 'f' : '')).join('+');
function figur(look, holds) {
  const A = PA(); if (!A || !A.make) return null; holds = (Array.isArray(holds) ? holds : [holds]).map(q => typeof q === 'string' ? { art: q } : q).filter(q => q && (HOLD[q.art] || q.art === 'costume')); const base = A.make(look); if (!holds.length || !base) return base;
  const key = 'SL2:' + (base.key || JSON.stringify(look)) + '|' + holdKey(holds); let f = FIGS.get(key); if (f) return f;
  const lk = Object.assign({}, look); Object.defineProperty(lk, '__sl2', { value: holds, enumerable: false }); const SP = new Map();
  f = { look: lk, key, w: base.w, h: base.h, ax: base.ax, ay: base.ay, frames: 4, norm: base.norm, holds, noShadow: holds.some(q => q.art === 'costume' && (q.v || 'sheet') === 'sheet'),
    get(anim, dir, frame) { if (typeof anim === 'number') { frame = anim; anim = 'walk'; } anim = anim === 'idle' || anim === 'talk' ? anim : 'walk'; dir = (dir | 0) & 3; frame = ((frame | 0) % 4 + 4) % 4; const sk = anim[0] + frame + dir; let s = SP.get(sk); if (s) return s;
      try { s = compose((a, d, fr) => base.get(a, d, fr), lk, holds, dir, anim, frame, 1); } catch (e) { s = base.get(anim, dir, frame); } if (s && s.alb) s._nk = [f, anim, dir, frame]; SP.set(sk, s); return s; } };
  if (FIGS.size > 160) FIGS.delete(FIGS.keys().next().value); FIGS.set(key, f); return f;
}
// Nahansicht: PEOPLEART.hires wird umhüllt – dieselbe Figur doppelt so fein MIT Requisite
function hookHires() { const A = PA(); if (!A || !A.hires) return false; if (A.hires._sl2) return true; const h0 = A.hires;
  const h = function (look, anim, dir, frame, Kx, hi) { const holds = look && look.__sl2; if (!holds || hi) return h0.apply(this, arguments); const k = Math.max(1, Math.round((Kx || 2) / (A.FIG || 1)));
    return compose((a, d, fr) => h0.call(A, look, a, d, fr, Kx), look, holds, (dir | 0) & 3, anim === 'idle' || anim === 'talk' ? anim : 'walk', ((frame | 0) % 4 + 4) % 4, k); };
  h._sl2 = 1; if (h0._rep) h._rep = 1; A.hires = h; return true; }
// Neue Statisten-Looks (für stadtleben.js LOOKS)
const LOOKS = {
  traeger: { body: 'stout', skin: 's2', hair: { style: 'kurz', color: 'braun' }, face: 'kantig:stoppeln', top: 'tshirt:weiss', bottom: 'latzhose:jeans', head: 'kappe:rot:rot', shoes: 'stiefel:braun', age: 36, sex: 'm' },
  traeger2: { body: 'normal', skin: 's4', hair: { style: 'kurz', color: 'schwarz' }, face: 'oval:schnauzer', top: 'ringel:rot', bottom: 'latzhose:jeans', head: 'kappe:rot:rot', shoes: 'stiefel:braun', age: 29, sex: 'm' },
  fahrer: { body: 'normal', skin: 's2', hair: { style: 'seitenscheitel', color: 'dunkelbraun' }, face: 'oval', top: 'hemd_krawatte:weiss', bottom: 'stoffhose:navy', jacket: 'windbreaker:navy', head: 'kappe:navy:navy', shoes: 'halbschuhe:schwarz', age: 41, sex: 'm' },
  muell: { body: 'stout', skin: 's3', hair: { style: 'kurz', color: 'schwarz' }, face: 'rund:stoppeln', top: 'tshirt:orange', bottom: 'latzhose:dunkelgruen', jacket: 'weste:orange', head: 'kappe:orange:orange', shoes: 'stiefel:schwarz', age: 44, sex: 'm' },
  hebamme: { body: 'round', skin: 's1', hair: { style: 'dutt', color: 'grau' }, face: 'rund:lachfalten', top: 'bluse:himmel', bottom: 'rock:navy', head: 'kopftuch:weiss', accessory: 'schuerze', shoes: 'halbschuhe:braun', age: 58, sex: 'f' },
  sani: { body: 'normal', skin: 's2', hair: { style: 'kurz', color: 'blond' }, face: 'oval', top: 'polo:weiss', bottom: 'stoffhose:weiss', jacket: 'weste:rot', shoes: 'turnschuhe:weiss', age: 31, sex: 'm' },
  tourist: { body: 'round', skin: 's1', hair: { style: 'halbglatze', color: 'grau' }, face: 'rund:schnauzer', top: 'karohemd:orange', bottom: 'shorts:khaki', head: 'strohhut:creme', sunglasses: 'aviator', shoes: 'turnschuhe:weiss', age: 55, sex: 'm' },
  tourist2: { body: 'normal', skin: 's1', hair: { style: 'dauerwelle', color: 'blond' }, face: 'oval', top: 'bluse:pink', bottom: 'shorts:weiss', head: 'strohhut:creme', sunglasses: 'gross', shoes: 'turnschuhe:weiss', age: 52, sex: 'f' },
  tourist3: { body: 'slim', skin: 's3', hair: { style: 'kurz', color: 'schwarz' }, face: 'schmal', top: 'karohemd:tuerkis', bottom: 'shorts:beige', head: 'strohhut:creme', shoes: 'turnschuhe:weiss', age: 34, sex: 'm' },
  guide: { body: 'slim', skin: 's2', hair: { style: 'bob', color: 'rot' }, face: 'oval:sommersprossen', top: 'bluse:weiss', bottom: 'rock:navy', jacket: 'blazer:tuerkis', shoes: 'halbschuhe:schwarz', age: 33, sex: 'f' },
  trucker: { body: 'stout', skin: 's2', hair: { style: 'vokuhila', color: 'braun' }, face: 'kantig:vollbart', top: 'karohemd:rot', bottom: 'jeans:jeans', head: 'kappe:blau:weiss', shoes: 'stiefel:braun', age: 46, sex: 'm' },
  kostuem: { body: 'kid', skin: 's2', hair: { style: 'kurz', color: 'braun' }, face: 'rund', top: 'tshirt:weiss', bottom: 'jeans:jeans', shoes: 'turnschuhe:weiss', age: 8, sex: 'm' },
};

// =====================================================================================================================
// 5. Bildchen (9×9), Blasen und Partikel im Format von stadtleben-art.js
// =====================================================================================================================
const PAL = { k: '#2a2430', y: '#f4e04a', Y: '#c9a018', g: '#4a8a3c', G: '#2e5e28', r: '#d8402a', R: '#8e2a1c', w: '#fffaf0', W: '#d6ccb8', b: '#3a6ab0', B: '#24467a', p: '#e86a9a', P: '#a83a6a', n: '#9a6a3c', N: '#6e4a2a', s: '#8a8a90', t: '#3aa8a0', o: '#f08a2a', c: '#9ad0e8', m: '#c4c8d0' };
const PICT = {
  kiste: ['.........', '.NNNNNNN.', '.NnnnnnN.', '.NNNNNNN.', '.NnnwnnN.', '.NnnnnnN.', '.NNNNNNN.', '.NnnnnnN.', '.NNNNNNN.'], storch: ['....ww...', '...wwkrr.', '...ww....', '...w.....', '.wwww....', 'kkwww....', '.kkw.....', '...r.....', '...r.....'],
  setzling: ['...ggg...', '..ggggg..', '..gGggg..', '...ggg...', '....n....', '....n....', '..NnnnN..', '.NNNNNNN.', '.........'], bus: ['.........', '.yyyyyyy.', '.ycycycy.', '.ycycycy.', '.yyyyyyy.', '.kkkkkkk.', '.yyyyyyy.', '..kk.kk..', '.........'],
  auto: ['.........', '.........', '..rrrr...', '.rccrcr..', 'rrrrrrrr.', 'rrrrrrrry', 'kkrrrkkr.', '.kk..kk..', '.........'], eis: ['...ppp...', '..ppwpp..', '..ppppp..', '..wwwww..', '..nNnNn..', '...nNn...', '...NnN...', '....n....', '....N....'],
  katze: ['.o.....o.', '.oo...oo.', '.ooooooo.', '.ogoooog.', '.ooopooo.', '..ooooo..', '...ooo...', '.........', '.........'], kreuz: ['.........', '...bbb...', '...bbb...', '.bbbbbbb.', '.bbbwbbb.', '.bbbbbbb.', '...bbb...', '...bbb...', '.........'],
  kamera: ['.........', '..kk.....', '.kkkkkkk.', '.kssksyk.', '.kskcksk.', '.ksckcsk.', '.ksskssk.', '.kkkkkkk.', '.........'], helm: ['....y....', '...rrr...', '..rrrrr..', '.rrrrrrr.', '.rryyyrr.', '.rrrrrrr.', 'RRRRRRRRR', '.........', '.........'],
  truck: ['.........', '.wwwww...', '.wwwww...', '.wrrrwbb.', '.wwwwwbcb', '.wwwwwbbb', 'kkkkkkkkk', '.kk...kk.', '.........'], schild: ['.........', '.rrrrrrr.', '.ryyyyyr.', '.ykykkyy.', '.ryyyyyr.', '.rrrrrrr.', '..n...n..', '.n.n.n.n.', '.........'],
  pfote: ['.........', '..n...n..', '..n.n.n..', '.n..n..n.', '....n....', '..nnnnn..', '.nnnnnnn.', '.nnnnnnn.', '..nn.nn..'], ente: ['.........', '.....yy..', '....ykyoo', '....yy...', '.yyyyy...', 'yyyyyyy..', '.yyyyy...', '..o.o....', '.........'],
  kuh: ['.k.....k.', '.wwwwwww.', '.wkwwwkw.', '.wwwwkkw.', '.kkwwwkw.', '..ppppp..', '..pkpkp..', '..ppppp..', '.........'], ballen: ['.........', '..yyyyy..', '.yYyyyYy.', '.yyYyYyy.', '.NNNNNNN.', '.yyYyYyy.', '.yYyyyYy.', '..yyyyy..', '.........'],
  korb: ['.........', '..n...n..', '.n.rgy.n.', '.nrrgyyn.', 'nnnnnnnnn', '.nNnNnNn.', '.nnNnNnn.', '..nnnnn..', '.........'], schnee: ['....c....', '.c..c..c.', '..c.c.c..', '...ccc...', 'ccccwcccc', '...ccc...', '..c.c.c..', '.c..c..c.', '....c....'],
  sonne: ['....y....', '.y..y..y.', '..yyyyy..', '..yyyyy..', 'yyyywyyyy', '..yyyyy..', '..yyyyy..', '.y..y..y.', '....y....'], troedel: ['.........', '..ttt....', '..t.t.y..', '..ttt.yy.', '...t..y..', '.nnnnnnn.', '.n.....n.', '.n.....n.', '.........'],
  wimpel: ['kkkkkkkkk', 'r..y..b..', 'rr.yy.bb.', 'r..y..b..', '.........', '.........', '.........', '.........', '.........'], laterne: ['....n....', '....n....', '...kkk...', '..yyyyy..', '..ywyyy..', '..yyyyy..', '..yyyyy..', '...kkk...', '.........'],
  kuerbis: ['....g....', '....g....', '..ooooo..', '.ooooooo.', '.okookoo.', '.ooooooo.', '.okkkkoo.', '..ooooo..', '.........'], tuba: ['.yyyyy...', '.yYYYy...', '..yyy....', '...y.....', '...y.yy..', '...yy.y..', '...y..y..', '...yyyy..', '.........'],
  // Blasen (bub)
  baby: ['.........', '..ppppp..', '.ppppppp.', '.pkpppkp.', '.ppppppp.', '.ppkkkpp.', '..ppppp..', '...www...', '..wwwww..'], kalt: ['.........', '..ccccc..', '.ccccccc.', '.ckccckc.', '.ccccccc.', '.ckckckc.', '..ccccc..', '.c.c.c.c.', '.........'], heiss: ['.c.......', '.c.ooooo.', '...ooooo.', '..okoooko', '..ooooooo', '..ookkkoo', '...ooooo.', '.c.......', '.........'],
  // pbub
  stop: ['.........', '..r.r.r..', '..r.r.r..', '..r.r.r.r', '..rrrrr.r', 'r.rrrrrrr', 'rrrrrrrr.', '.rrrrrr..', '..rrrr...'], rutsch: ['.........', '..kk.....', '..kk..c..', '.kkkk.c..', 'k.kk.k...', '..k.k..c.', '.k...k...', 'ccccccccc', '.........'], schief: ['....kkk..', '....k.k..', '....k.k..', '..kkk.r..', '.kkkk.rr.', '..kk.r...', '.....rr..', '....r....', '.........'], zeigen: ['....b....', '...bbb...', '..bbbbb..', '.bbbbbbb.', '...bbb...', '...bbb...', '...bbb...', '...bbb...', '.........'], karte: ['.........', 'wwwWwwwww', 'wgwWwccww', 'wwwWrwcww', 'wwrWwwwww', 'wrwWwwggw', 'wwwWwwggw', 'wwwWwwwww', '.........'],
};
PICT.eis_b = PICT.eis; PICT.schnee_b = PICT.schnee;
const PCc = new Map();
function pict(id, sc) { sc = sc || 1; const k = id + '|' + sc; let c = PCc.get(k); if (c) return c; const rows = PICT[id]; if (!rows) return root.SLART ? root.SLART.pict(id, sc) : null; c = document.createElement('canvas'); c.width = 9 * sc; c.height = 9 * sc; const x = c.getContext('2d'); rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const col = PAL[row[i]]; if (!col) continue; x.fillStyle = col; x.fillRect(i * sc, j * sc, sc, sc); } }); PCc.set(k, c); return c; }
// Blase im Stil von PEOPLEART.bubble (13×16) mit einem unserer Bildchen
function bubble(id) { const k = 'b|' + id; let c = PCc.get(k); if (c) return c; c = document.createElement('canvas'); c.width = 13; c.height = 16; const g = c.getContext('2d'), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  R(2, 0, 9, 13, '#2a2430'); R(0, 2, 13, 9, '#2a2430'); R(1, 1, 11, 11, '#2a2430'); R(2, 1, 9, 11, '#fffaf0'); R(1, 2, 11, 9, '#fffaf0'); R(5, 12, 3, 2, '#2a2430'); R(6, 14, 1, 1, '#2a2430'); R(5, 11, 3, 2, '#fffaf0'); R(6, 13, 1, 1, '#fffaf0'); R(2, 11, 9, 1, '#e8dcc8'); const p = pict(id); if (p) g.drawImage(p, 2, 2); PCc.set(k, c); return c; }
// Partikel: f = { k, x, y, tx, ty, age, dur, seed } wie SLART.fx; liefert false, wenn die Art nicht von hier ist
const h1 = n => { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; };
function fx(g, f, s) { const a = f.age, q = cl(a / (f.dur || 1), 0, 1), x = g.x, sd = f.seed || 1, S = Math.max(1, Math.round(s)), P2 = (X, Y, c, w, h) => { x.fillStyle = g.col(c); x.fillRect(Math.round(X), Math.round(Y), w || S, h || S); }, A = v => { x.globalAlpha = v * (g.a || 1); };
  switch (f.k) {
    case 'rice': for (let i = 0; i < 26; i++) { const r1 = h1(sd * 31 + i), r2 = h1(sd * 17 + i * 3), t = a; if (t > 1.5 + r2) continue; P2(f.x + (r1 - 0.5) * 30 * s * t, f.y - (12 + r2 * 16) * s * t + 22 * s * t * t, i % 4 ? '#fffaf0' : '#f0e6c8', S, i % 3 ? S : S * 2); } break;
    case 'dust': for (let i = 0; i < 6; i++) { const r = h1(sd + i * 7), t = (a * 0.9 + i / 6) % 1, R = Math.round((1.5 + t * 3) * s); A((1 - t) * 0.55); P2(f.x + (r - 0.5) * 14 * s + t * 6 * s * (i % 2 ? 1 : -1) - R, f.y - t * 7 * s - R, i % 2 ? '#d8c8a0' : '#b8a888', R * 2, R * 2); } A(1); break;
    case 'water': { const tx = f.tx == null ? f.x + 20 * s : f.tx, ty = f.ty == null ? f.y : f.ty, n = 16; for (let i = 0; i < n; i++) { const t = ((i + a * 14) % n) / n, X = f.x + (tx - f.x) * t, Y = f.y + (ty - f.y) * t - Math.sin(t * Math.PI) * 7 * s; P2(X, Y, i % 3 ? '#9ad0ec' : '#ffffff', S * (t > 0.8 ? 2 : 1), S); } for (let i = 0; i < 5; i++) { const r = h1(sd + i * 3 + Math.floor(a * 8)); P2(tx + (r - 0.5) * 8 * s, ty - r * 4 * s, '#dff2fa'); } break; }
    case 'bluelight': { const on = Math.floor(a * 4) % 2; const X = f.x, Y = f.y, r = (on ? 20 : 12) * s, g2 = x.createRadialGradient(X, Y, 0, X, Y, r), rgb = f.c === 'r' ? '255,70,50' : '80,150,255'; g2.addColorStop(0, 'rgba(' + rgb + ',' + (on ? 0.5 : 0.22) + ')'); g2.addColorStop(1, 'rgba(' + rgb + ',0)'); const op = x.globalCompositeOperation; x.globalCompositeOperation = 'lighter'; x.fillStyle = g2; x.fillRect(Math.round(X - r), Math.round(Y - r), Math.round(r * 2), Math.round(r * 2)); x.globalCompositeOperation = op; break; }
    case 'snowball': { if (q < 0.8) { const t = q / 0.8, X = f.x + ((f.tx == null ? f.x : f.tx) - f.x) * t, Y = f.y + ((f.ty == null ? f.y : f.ty) - f.y) * t - Math.sin(t * Math.PI) * 10 * s; P2(X - S, Y - S, '#2a2430', S * 2 + 2, S * 2 + 2); P2(X - S + 1, Y - S + 1, '#f4f7fb', S * 2, S * 2); } else { const t = (q - 0.8) / 0.2, X = f.tx == null ? f.x : f.tx, Y = f.ty == null ? f.y : f.ty; for (let i = 0; i < 9; i++) { const an = i / 9 * 6.283; P2(X + Math.cos(an) * 7 * s * t, Y + Math.sin(an) * 5 * s * t - 2 * s, i % 2 ? '#f4f7fb' : '#cfe0ee'); } } break; }
    case 'foam': for (let i = 0; i < 9; i++) { const r = h1(sd + i * 5), r2 = h1(sd + i * 11), t = (a * 0.5 + r) % 1, R = Math.max(1, Math.round((0.8 + r2 * 1.4) * s)); A(0.9 - t * 0.5); P2(f.x + (r - 0.5) * 16 * s, f.y - r2 * 8 * s - t * 3 * s, i % 3 ? '#ffffff' : '#dff2fa', R * 2, R * 2); } A(1); break;
    case 'zzz': for (let i = 0; i < 3; i++) { const t = (a * 0.45 + i / 3) % 1, X = f.x + t * 6 * s + i * 2 * s, Y = f.y - t * 14 * s, z = S * (1 + (t > 0.5 ? 1 : 0)); A(1 - t); P2(X, Y, '#3a6ab0', z * 3, z); P2(X + z, Y + z, '#3a6ab0', z, z); P2(X, Y + z * 2, '#3a6ab0', z * 3, z); } A(1); break;
    case 'heat': for (let i = 0; i < 5; i++) { const t = (a * 0.5 + i / 5) % 1, X0 = f.x + (i - 2) * 5 * s; A((1 - t) * 0.4); for (let j = 0; j < 6; j++) P2(X0 + Math.sin(t * 9 + j * 1.2 + i) * 1.6 * s, f.y - t * 16 * s - j * S, '#ffffff', S, S); } A(1); break;
    default: return false; }
  return true; }

// =====================================================================================================================
// Schnittstelle
// =====================================================================================================================
const MC = new Map();
// Modell (Bilddaten wie WART.model, für drawSpriteFast/drawSpriteLit): eigener kleiner Speicher (höchstens 220), damit Bewegungsbilder den Speicher nicht füllen
function model(name, o, Kx) { const v = typeof o === 'number' ? o : enc(name, o), k = name + ':' + v + ':' + (Kx || 1); let S = MC.get(k); if (S) { MC.delete(k); MC.set(k, S); return S; } S = WA.modelK('sl2_' + name, v, 0, Kx || 1); if (!S) return null; S._k = ['sl2_' + name, v, 0]; MC.set(k, S); if (MC.size > 220) MC.delete(MC.keys().next().value); return S; }
try { hookHires(); } catch (e) { /* people-art lädt später: SLART2.init() */ }
root.SLART2 = { VS, FS, names: () => Object.keys(SCH), has: n => !!SCH[n], info: n => INFO[n], schema: n => SCH[n], v: enc, dec, model, id: n => 'sl2_' + n, txt,
  figur, holds: () => Object.keys(HOLD).concat(['costume']), hasHold: n => !!HOLD[n] || n === 'costume', LOOKS, init: hookHires,
  kit: { get u() { return u; }, mass(k, fn) { const u0 = u; u = k; try { return fn(); } finally { u = u0; } }, frame, shell, frontM, backM, headOf, lab, txt, FNS, FS, C: { GLASS, CHROME, CHROMED, DARK, DARK2, HEADL, TAIL, AMBER, WARM, WHITE, BLACK, YELLOW, WOOD, WOODD, RUST } },   /* 47-MASS */
  PICT, pict, bubble, picts: () => Object.keys(PICT), fx, FX: ['rice', 'dust', 'water', 'bluelight', 'snowball', 'foam', 'zzz', 'heat'], bunting, cacheSize: () => MC.size, tops: TOPS };
})(typeof window !== 'undefined' ? window : globalThis);
