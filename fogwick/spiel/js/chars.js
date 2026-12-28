// Figuren für Monster-Kurort 0.2 (Agent FIGUREN)
// Jede Figur wird beim Laden einmal aus kleinen 3D-Formen (Kugeln, Kapseln, Kästen) erzeugt
// und pro Pixel abgetastet: daraus kommen Grundfarbe, Normale, Glanz, Eigenleuchten, Deckkraft.
// Ansicht: von schräg oben (2:1-Isometrie, 30° Neigung). Welt: x rechts, y zum Betrachter, z oben.
(function () {
'use strict';
const SE = 0.5, CE = Math.sqrt(3) / 2;               // Neigung 30° (Raute 2:1)
const lin = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.pow(v / 255, 2.2)); };
const TYPES = ['slime', 'ghost', 'shroom', 'skel', 'knight', 'archer', 'mage', 'boss'];
const FR = 4;

// ---------- kleine Vektor-Helfer ----------
const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
const nrm3 = v => { const l = len3(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function hash3(x, y, z) { let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0; h = (h ^ (h >>> 13)) * 1103515245 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash3(xi + i, yi + j, zi + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}

// ---------- Materialien (lineare Farben) ----------
// c Grundfarbe, s Glanz, e Eigenleuchten, a Deckkraft, tx Körnung, ts Körnungsgröße
const M = {};
function mat(k, hex, s, o) { M[k] = Object.assign({ c: lin(hex), s, e: null, a: 1, tx: 0.12, ts: 0.9 }, o || {}); }
mat('slime', '#33b04e', 0.95, { a: 0.82, tx: 0.05, e: lin('#1d7a2c').map(v => v * 0.55) });
mat('slimeEye', '#06140a', 0.6, { tx: 0 });
mat('slimeShine', '#ffffff', 1, { e: [0.55, 0.6, 0.55], tx: 0 });
mat('slimeMouth', '#0d3514', 0.3, { tx: 0 });
mat('ghost', '#dfe7ff', 0.25, { e: lin('#7d93d6').map(v => v * 0.22), tx: 0.03 });
mat('ghostEye', '#05060d', 0.2, { tx: 0, a: 0.97 });
mat('ghostMouth', '#0a0c1a', 0.1, { tx: 0, a: 0.95 });
mat('skin', '#e9b48c', 0.18, { tx: 0.05 });
mat('cheek', '#e88f84', 0.15, { tx: 0 });
mat('eye', '#16100e', 0.5, { tx: 0 });
mat('steel', '#8c96a3', 1, { tx: 0.08, ts: 0.6 });
mat('steelDk', '#4e5660', 0.8, { tx: 0.1 });
mat('blade', '#c6d0db', 1, { tx: 0.04 });
mat('visor', '#0b0c10', 0.3, { tx: 0 });
mat('gold', '#d6a335', 1, { tx: 0.08 });
mat('goldDk', '#8a5e1a', 0.85, { tx: 0.08 });
mat('blueCloth', '#2a4fa6', 0.06, { tx: 0.22, ts: 2.2 });
mat('redCloth', '#a3201f', 0.08, { tx: 0.22, ts: 2.2 });
mat('redCloth2', '#6e1214', 0.08, { tx: 0.2, ts: 2.2 });
mat('plumeRed', '#c62a22', 0.1, { tx: 0.3, ts: 2.5 });
mat('plumeWhite', '#eee8dc', 0.1, { tx: 0.25, ts: 2.5 });
mat('plumeBlue', '#3a66c8', 0.1, { tx: 0.3, ts: 2.5 });
mat('leather', '#8a5a32', 0.28, { tx: 0.25, ts: 1.4 });
mat('leatherDk', '#3c2414', 0.3, { tx: 0.2, ts: 1.4 });
mat('boot', '#2e1d12', 0.35, { tx: 0.15 });
mat('green', '#3a8a3e', 0.06, { tx: 0.22, ts: 2.2 });
mat('greenDk', '#1e4d24', 0.06, { tx: 0.22, ts: 2.2 });
mat('hair', '#a8461e', 0.25, { tx: 0.3, ts: 2.6 });
mat('wood', '#9a6a3a', 0.22, { tx: 0.3, ts: 2.8 });
mat('string', '#e8e2d0', 0.2, { tx: 0 });
mat('feather', '#f2efe6', 0.1, { tx: 0.1 });
mat('featherR', '#c4362a', 0.1, { tx: 0.1 });
mat('purple', '#5b2a8c', 0.08, { tx: 0.2, ts: 2.2 });
mat('purpleDk', '#3a1a5c', 0.08, { tx: 0.2, ts: 2.2 });
mat('beard', '#e4e2dc', 0.12, { tx: 0.3, ts: 3 });
mat('crystal', '#9ff0ff', 1, { e: lin('#5fe2ff').map(v => v * 2.2), tx: 0 });
mat('crystalCore', '#ffffff', 1, { e: [2.4, 2.9, 3.0], tx: 0 });
mat('bone', '#e2d8bd', 0.32, { tx: 0.12, ts: 1.6 });
mat('boneDk', '#a99c7c', 0.25, { tx: 0.1 });
mat('socket', '#0c0706', 0.1, { tx: 0 });
mat('socketGlow', '#ff3a1a', 0.2, { e: [3.0, 0.45, 0.12], tx: 0 });
mat('capRed', '#c4211a', 0.45, { tx: 0.08, ts: 1.2 });
mat('capWhite', '#f4efe4', 0.35, { tx: 0.06 });
mat('gills', '#d8c7a4', 0.1, { tx: 0.2, ts: 3 });
mat('stem', '#efe6d0', 0.2, { tx: 0.08 });
mat('shoe', '#5a3a24', 0.25, { tx: 0.1 });

// ---------- Formen (Abstandsfunktionen im Modellraum) ----------
// Jede Form: { f(x,y,z) -> Abstand, m: Material oder Funktion(lokaler Punkt) -> Material, b: [cx,cy,cz,r] Hüllkugel }
function ell(c, r, m) {
  const [cx, cy, cz] = c, [rx, ry, rz] = r;
  return { f(x, y, z) { const a = (x - cx) / rx, b = (y - cy) / ry, d = (z - cz) / rz; const k0 = Math.sqrt(a * a + b * b + d * d); const k1 = Math.sqrt(a * a / (rx * rx) + b * b / (ry * ry) + d * d / (rz * rz)) || 1e-6; return k0 * (k0 - 1) / k1; },
    m, c, b: [cx, cy, cz, Math.max(rx, ry, rz) + 0.5] };
}
// gedrehtes Ellipsoid: Achsen u,v,w (Einheitsvektoren) mit Radien
function ellA(c, U, V, W, r, m) {
  const [cx, cy, cz] = c;
  const e = ell([0, 0, 0], r, null);
  return { f(x, y, z) { const px = x - cx, py = y - cy, pz = z - cz; return e.f(px * U[0] + py * U[1] + pz * U[2], px * V[0] + py * V[1] + pz * V[2], px * W[0] + py * W[1] + pz * W[2]); },
    m, c, U, V, W, r, b: [cx, cy, cz, Math.max(r[0], r[1], r[2]) + 0.5] };
}
// Kapsel (auch kegelig: ra -> rb)
function cap(a, b, ra, rb, m) {
  if (rb === undefined || typeof rb !== 'number') { m = rb; rb = ra; }
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], bb = bx * bx + by * by + bz * bz || 1e-6;
  const L = Math.sqrt(bb);
  return { f(x, y, z) { const px = x - a[0], py = y - a[1], pz = z - a[2]; let h = (px * bx + py * by + pz * bz) / bb; h = h < 0 ? 0 : h > 1 ? 1 : h; return len3(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h); },
    m, c: a, a, bb: b, b: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, L / 2 + Math.max(ra, rb) + 0.5] };
}
// abgerundeter Kasten mit Achsen
function box(c, U, V, W, h, rr, m) {
  const [cx, cy, cz] = c;
  return { f(x, y, z) { const px = x - cx, py = y - cy, pz = z - cz;
      const qx = Math.abs(px * U[0] + py * U[1] + pz * U[2]) - h[0] + rr, qy = Math.abs(px * V[0] + py * V[1] + pz * V[2]) - h[1] + rr, qz = Math.abs(px * W[0] + py * W[1] + pz * W[2]) - h[2] + rr;
      return len3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - rr; },
    m, c, U, V, W, h, b: [cx, cy, cz, len3(h[0], h[1], h[2]) + 0.5] };
}
const AX = [1, 0, 0], AY = [0, 1, 0], AZ = [0, 0, 1];
const boxA = (c, h, rr, m) => box(c, AX, AY, AZ, h, rr, m);
// lokale Koordinaten eines Treffers relativ zu einer Form
function local(p, P) { const x = P[0] - p.c[0], y = P[1] - p.c[1], z = P[2] - p.c[2]; if (!p.U) return [x, y, z]; return [x * p.U[0] + y * p.U[1] + z * p.U[2], x * p.V[0] + y * p.V[1] + z * p.V[2], x * p.W[0] + y * p.W[1] + z * p.W[2]]; }
// Achsen für eine Richtung d (lange Achse = W)
function frameFor(d, up) { const W = nrm3(d); let U = cross(up || AZ, W); if (len3(U[0], U[1], U[2]) < 1e-3) U = cross(AY, W); U = nrm3(U); const V = cross(W, U); return [U, V, W]; }

// ---------- Gesichter (Aufmal-Muster) ----------
// Augen auf einer Kopfkugel: lokale Koordinaten, Blick nach +y
function faceEyes(l, R, o) {
  const [x, y, z] = l; if (y < R * 0.35) return null;
  const ex = o.ex * R, ez = o.ez * R, rw = o.rw * R, rh = o.rh * R;
  for (const s of [-1, 1]) { const dx = (x - s * ex) / rw, dz = (z - ez) / rh; if (dx * dx + dz * dz < 1) return o.eye; }
  return null;
}

// ---------- Figuren-Bauanleitungen ----------
// Jede Funktion bekommt Bildnummer f (0..3) und liefert eine Liste von Formen.
// Modell blickt nach +y (zum Betrachter); rechte Hand der Figur liegt bei -x.
const B = {};
let thFace = 0; // aktuelle Blickrichtung (für Gesichter)
const SH = nrm3([-0.55, 0.25, 0.8]); // Richtung des Glanzpunkts (Licht links oben)

B.slime = f => {
  // hüpfen: 0 breit gequetscht, 1 hoch gestreckt (abheben), 2 oben rund, 3 landen (breit)
  const sq = [0.3, -0.2, -0.05, 0.18][f], lift = [0, 1.4, 2.4, 0.3][f];
  const rx = 7.0 * (1 + sq * 0.5), rz = 6.0 * (1 - sq * 0.75), cz = lift;
  // weiche Kuppel: unten breit, oben rund, Boden flach
  const s = { f(x, y, z) {
      const zn = Math.max(0, Math.min(1, (z - cz) / rz));
      const k = 1 + 0.22 * (1 - zn) * (1 - zn);           // unten breiter
      const e = ell([0, 0, cz], [rx * k, rx * 0.92 * k, rz], null).f(x, y, z);
      return Math.max(e, cz - z) * 0.85; },
    c: [0, 0, cz], face: 1, b: [0, 0, cz + rz * 0.4, rx * 1.25 + 1],
    m(l, P, n) {
      const x = P[0], y = P[1], z = P[2] - cz;
      if (y > 2.4 && Math.cos(thFace) > 0 && n && n[1] * Math.cos(thFace) + n[0] * Math.sin(thFace) > 0.45) {
        for (const sx of [-1, 1]) { const dx = (x - sx * 2.3) / 1.05, dz = (z - rz * 0.52) / 1.6; if (dx * dx + dz * dz < 1) return (dx + 0.3) ** 2 + (dz - 0.45) ** 2 < 0.14 ? 'slimeShine' : 'slimeEye'; }
        const mz = z - rz * 0.18 - x * x * 0.1; if (Math.abs(x) < 2.0 && Math.abs(mz) < 0.45) return 'slimeMouth';
      }
      if (n && n[0] * SH[0] + n[1] * SH[1] + n[2] * SH[2] > 0.955) return 'slimeShine';
      return 'slime';
    } };
  return [s];
};

B.ghost = f => {
  const ph = f * Math.PI / 2, bob = Math.sin(ph) * 0.9;
  const hz = 15.6 + bob, R = 5.4;
  // ein Laken: oben runde Kugel, darunter nahtlos weiter werdend, unten welliger, wehender Saum
  const sheet = {
    f(x, y, z) {
      const zz = hz - z; // nach unten positiv
      if (zz <= 0) return len3(x, y, zz) - R;
      const t = Math.min(1, zz / 12);
      const back = t * t * 2.4 + Math.sin(zz * 0.45 - ph) * 0.7 * t; // Saum weht nach hinten
      const bx = x, by = y + back;
      const r = R * (1 + 0.36 * t * t);
      const dr = Math.sqrt(bx * bx + by * by) - r;
      const ang = Math.atan2(by, bx);
      const hem = 11.6 + Math.sin(ang * 5 + ph * 2) * 1.25 + Math.sin(ang * 2 - ph) * 0.5;
      return Math.max(dr, (zz - hem) * 0.9) * 0.85;
    }, c: [0, 0, hz], b: [0, -1.5, hz - 6, 12.5], m: null,
  };
  // kleine Ärmchen ("Huuu!"), leicht gehoben
  const aw = Math.sin(ph + 1) * 0.8;
  const armL = cap([R * 0.7, 0.8, hz - 3.6], [R + 2.4, 1.8, hz - 2.4 + aw], 1.35, 0.85, null);
  const armR = cap([-R * 0.7, 0.8, hz - 3.6], [-R - 2.4, 1.8, hz - 2.4 - aw], 1.35, 0.85, null);
  const k = 1.6;
  const all = [sheet, armL, armR];
  const s = { f(x, y, z) { let d = all[0].f(x, y, z); for (let i = 1; i < 3; i++) { const b = all[i].f(x, y, z); const h = Math.max(k - Math.abs(d - b), 0) / k; d = Math.min(d, b) - h * h * k * 0.25; } return d; },
    c: [0, 0, hz], face: 1, b: [0, -1, hz - 5, 13.5],
    m(l, P) {
      const x = P[0], y = P[1], z = P[2] - hz;
      if (y > 1.8) {
        for (const sx of [-1, 1]) { const dx = (x - sx * 2.0) / 1.05, dz = (z - 0.9) / 1.6; if (dx * dx + dz * dz < 1) return 'ghostEye'; }
        const dx = x / 1.1, dz = (z + 2.6) / 1.05; if (dx * dx + dz * dz < 1) return 'ghostMouth';
      }
      return 'ghost';
    },
    alpha(P) { const z = P[2]; const t = Math.min(1, Math.max(0, (hz - 1.5 - z) / 11)); return 0.95 - t * t * 0.6 - t * 0.12; },
  };
  return [s];
};

B.shroom = f => {
  const ph = f * Math.PI / 2, sw = Math.sin(ph), bob = (1 - Math.abs(sw)) * 0.5;
  const P = [];
  const capC = [0, 0, 11.2 + bob];
  // Füße
  for (const s of [-1, 1]) P.push(ell([s * 1.9, s * 1.6 * sw + 0.4, 0.9 + Math.max(0, s * Math.cos(ph)) * 0.6], [1.5, 1.9, 1.0], 'shoe'));
  // Stiel-Körper (bauchig)
  const stem = ell([0, 0, 5.8 + bob], [3.4, 3.1, 4.6], null);
  stem.face = 1; stem.m = (l) => { const e = faceEyes(l, 3.3, { ex: 0.36, ez: 0.12, rw: 0.17, rh: 0.25, eye: 'eye' }); if (e) return e; if (l[1] > 1.8 && Math.abs(l[0]) < 0.8 && Math.abs(l[2] + 0.9) < 0.35) return 'eye'; if (l[1] > 1.6 && Math.abs(Math.abs(l[0]) - 2.0) < 0.6 && Math.abs(l[2] + 0.5) < 0.45) return 'cheek'; return 'stem'; };
  P.push(stem);
  // Ärmchen
  for (const s of [-1, 1]) P.push(cap([s * 2.9, 0, 6.6 + bob], [s * 4.3, -s * sw * 1.2 + 0.6, 4.6 + bob], 0.9, 0.8, 'stem'));
  // Hut (Fliegenpilz)
  const spots = [[0, 0.2, 1], [0.7, 0.45, 0.55], [-0.72, 0.4, 0.55], [0.1, 0.92, 0.35], [0.55, -0.6, 0.6], [-0.5, -0.65, 0.55], [0.98, -0.05, 0.2], [-0.98, -0.1, 0.18], [0.35, -0.95, 0.25], [-0.4, 0.92, 0.2]].map(nrm3);
  const sz = [0.2, 0.17, 0.17, 0.16, 0.17, 0.16, 0.14, 0.14, 0.14, 0.13];
  const capE = ell(capC, [7.4, 7.0, 5.0], null);
  const capS = { f(x, y, z) { return Math.max(capE.f(x, y, z), (capC[2] - 0.6) - z); }, c: capC, b: [capC[0], capC[1], capC[2] + 1.5, 8.2],
    m(l) { if (l[2] < -0.3) return 'gills'; const d = nrm3([l[0] / 7.4, l[1] / 7.0, l[2] / 5.0]); for (let i = 0; i < spots.length; i++) { const s = spots[i]; const dd = 1 - (d[0] * s[0] + d[1] * s[1] + d[2] * s[2]); if (dd < sz[i] * sz[i] * 0.55) return 'capWhite'; } return 'capRed'; } };
  P.push(capS);
  return P;
};

B.skel = f => {
  const ph = f * Math.PI / 2, sw = Math.sin(ph), bob = (1 - Math.abs(sw)) * 0.6, P = [];
  const jawOpen = (f % 2) ? 0.7 : 0;
  const hipZ = 7.6 + bob;
  // Beine: Oberschenkel, Knie, Schienbein, Fuß
  for (const s of [-1, 1]) {
    const st = s * sw * 2.4, lift = Math.max(0, s * Math.cos(ph)) * 0.9;
    const hip = [s * 1.35, 0, hipZ], knee = [s * 1.45, st * 0.6 + 0.7, 4.0 + lift * 0.5 + bob * 0.3], foot = [s * 1.5, st, 0.9 + lift];
    P.push(cap(hip, knee, 0.85, 0.75, 'bone'), ell(knee, [1.05, 1.05, 1.0], 'bone'), cap(knee, foot, 0.75, 0.7, 'bone'), ell([foot[0], foot[1] + 0.8, foot[2] - 0.2], [1.1, 1.7, 0.75], 'bone'));
  }
  // Becken
  P.push(ell([0, 0, hipZ + 0.4], [2.4, 1.4, 1.1], 'bone'));
  // Wirbelsäule
  P.push(cap([0, -0.6, hipZ], [0, -0.6, 14.4 + bob], 0.75, 'boneDk'));
  // Brustkorb mit echten Lücken zwischen den Rippen
  const rc = [0, 0, 12 + bob];
  const rib = ell(rc, [3.0, 2.2, 2.5], null);
  P.push({ f(x, y, z) { const sh = Math.abs(rib.f(x, y, z)) - 0.5; const zz = z - rc[2] + 0.2; const band = Math.abs(((zz / 1.35) % 1 + 1) % 1 - 0.5) * 1.35 - 0.36; const front = (y > 1.2 && Math.abs(x) < 0.55) ? -1 : 1; return Math.max(sh, Math.min(band, zz > 1.9 ? -1 : 9), zz < -2.0 ? 9 : -9) * (front > 0 ? 1 : 1) ; }, c: rc, b: [rc[0], rc[1], rc[2], 4], m: 'bone' });
  P.push(cap([0, 1.9, rc[2] - 1.4], [0, 2.0, rc[2] + 1.8], 0.55, 'bone')); // Brustbein
  // Schultern + Arme (schlenkern)
  for (const s of [-1, 1]) {
    const sh = [s * 3.2, 0, 14.0 + bob], el = [s * 3.9, -s * sw * 1.6 + 0.2, 11.2 + bob], ha = [s * 4.1, -s * sw * 2.6 + 1.2, 8.6 + bob];
    P.push(ell(sh, [1.2, 1.1, 1.0], 'bone'), cap(sh, el, 0.72, 'bone'), cap(el, ha, 0.68, 'bone'), ell(ha, [0.95, 0.95, 1.05], 'bone'));
  }
  // Schädel
  const hc = [0, 0.2, 17.6 + bob + (f === 1 ? 0.3 : 0)];
  const skull = ell(hc, [3.9, 3.6, 3.7], null);
  skull.face = 1; skull.m = l => {
    if (l[1] > 1.2) {
      for (const s of [-1, 1]) { const dx = (l[0] - s * 1.5) / 1.15, dz = (l[2] + 0.1) / 1.2; const q = dx * dx + dz * dz; if (q < 1) return q < 0.28 ? 'socketGlow' : 'socket'; }
      if (Math.abs(l[0]) < 0.6 - (l[2] + 1.4) * 0.3 && l[2] < -1.0 && l[2] > -2.0) return 'socket';
    }
    return 'bone';
  };
  P.push(skull);
  // Kiefer (klappert)
  const jc = [0, 1.3, hc[2] - 3.4 - jawOpen];
  const jaw = boxA(jc, [2.2, 1.6, 0.9], 0.6, null);
  jaw.m = l => (l[1] > 0.8 && l[2] > 0.1 && Math.abs(((l[0] + 2.2) / 0.85) % 1 - 0.5) < 0.18) ? 'socket' : 'bone';
  P.push(jaw);
  // Zähne Oberkiefer
  P.push(boxA([0, 1.6, hc[2] - 2.5], [1.9, 1.3, 0.45], 0.3, l => (l[1] > 0.8 && Math.abs(((l[0] + 1.9) / 0.8) % 1 - 0.5) < 0.18) ? 'socket' : 'bone'));
  return P;
};

// gemeinsame Ritter-Grundform (auch für den Boss)
function armoredLegs(P, sw, ph, bob, legM, bootM, k) {
  for (const s of [-1, 1]) {
    const st = s * sw * 2.2 * k, lift = Math.max(0, s * Math.cos(ph)) * 0.9 * k;
    const hip = [s * 1.7 * k, 0, 7.2 * k + bob], foot = [s * 1.75 * k, st, 1.5 * k + lift];
    const knee = [s * 1.8 * k, st * 0.55 + 0.6 * k, 4.3 * k + lift * 0.5 + bob * 0.4];
    P.push(cap(hip, knee, 1.55 * k, 1.45 * k, legM), ell(knee, [1.5 * k, 1.5 * k, 1.3 * k], legM), cap(knee, foot, 1.4 * k, 1.3 * k, legM));
    P.push(ell([foot[0], foot[1] + 0.7 * k, foot[2] - 0.5 * k], [1.6 * k, 2.3 * k, 1.1 * k], bootM));
  }
}

B.knight = f => {
  const ph = f * Math.PI / 2, sw = Math.sin(ph), bob = (1 - Math.abs(sw)) * 0.5, P = [];
  armoredLegs(P, sw, ph, bob, 'steel', 'steelDk', 1);
  // Kettenhemd-Rock + Wappenrock
  P.push(ell([0, 0, 8.2 + bob], [3.4, 2.7, 1.8], 'steelDk'));
  const tab = boxA([0, 0.1, 10.6 + bob], [3.3, 2.5, 3.3], 1.3, null);
  tab.m = l => { if (Math.abs(l[2] + 2.2) < 0.45) return 'leatherDk'; if (l[1] > 1.6) { if (Math.abs(l[0]) < 0.5 && l[2] > -1.6 && l[2] < 2.2) return 'gold'; if (Math.abs(l[2] - 0.9) < 0.42 && Math.abs(l[0]) < 1.6) return 'gold'; } return 'blueCloth'; };
  P.push(tab);
  // Schulterplatten
  for (const s of [-1, 1]) P.push(ell([s * 3.6, 0, 13.0 + bob], [2.0, 2.1, 1.5], 'steel'));
  // Arme
  const handR = [-4.4, 1.6 - sw * 0.6, 8.6 + bob], handL = [4.5, 1.6, 9.0 + bob];
  P.push(cap([-3.7, 0, 12.4 + bob], handR, 1.25, 1.1, 'steel'), ell(handR, [1.3, 1.3, 1.2], 'steelDk'));
  P.push(cap([3.7, 0, 12.4 + bob], handL, 1.25, 1.1, 'steel'));
  // Schwert (rechte Hand), schräg nach vorn oben
  const sd = nrm3([-0.62, 0.22, 0.75]), tip = [handR[0] + sd[0] * 10, handR[1] + sd[1] * 10, handR[2] + sd[2] * 10];
  const [U, V, W] = frameFor(sd, [1, 0, 0]);
  const bl = 4.8;
  P.push(box([handR[0] + sd[0] * (1.6 + bl), handR[1] + sd[1] * (1.6 + bl), handR[2] + sd[2] * (1.6 + bl)], U, V, W, [0.45, 0.85, bl], 0.2, 'blade'));
  const gd = nrm3(cross(sd, [0, 0, 1]));
  P.push(cap([handR[0] + sd[0] * 1.2 - gd[0] * 1.9, handR[1] + sd[1] * 1.2 - gd[1] * 1.9, handR[2] + sd[2] * 1.2 - gd[2] * 1.9], [handR[0] + sd[0] * 1.2 + gd[0] * 1.9, handR[1] + sd[1] * 1.2 + gd[1] * 1.9, handR[2] + sd[2] * 1.2 + gd[2] * 1.9], 0.55, 'gold'));
  P.push(ell([handR[0] - sd[0] * 1.4, handR[1] - sd[1] * 1.4, handR[2] - sd[2] * 1.4], [0.7, 0.7, 0.7], 'gold'));
  void tip;
  // Schild (linker Arm) – Drachenschild, blau mit Goldkreuz und Stahlrand
  const sn = nrm3([0.75, 0.66, 0]), su = nrm3(cross([0, 0, 1], sn)), sv = [0, 0, 1];
  const sc = [5.6, 2.3, 9.6 + bob];
  const sh = ellA(sc, sn, su, sv, [0.8, 3.4, 4.4], null);
  const shield = { f(x, y, z) { const l = local(sh, [x, y, z]); const taper = l[2] < 0 ? -l[2] * 0.5 : 0; return Math.max(sh.f(x, y, z), Math.abs(l[1]) + taper - 3.2); }, c: sc, U: sn, V: su, W: sv, b: sh.b,
    m(l) { const q = Math.abs(l[1]) / 3.2 + Math.max(0, -l[2]) / 6, r = (l[1] / 3.4) ** 2 + (l[2] / 4.4) ** 2; if (l[0] < 0.2) return 'leatherDk'; if (r > 0.72 || Math.abs(l[1]) > 2.55) return 'steel'; if (Math.abs(l[1]) < 0.5 || Math.abs(l[2] - 0.7) < 0.5) return 'gold'; void q; return 'blueCloth'; } };
  P.push(shield);
  // Helm mit T-Visier + blauer Busch
  const hc = [0, 0.1, 16.4 + bob];
  const helm = ell(hc, [4.2, 4.1, 4.4], null);
  helm.face = 1; helm.m = l => { if (l[1] > 1.6) { if (Math.abs(l[2] + 0.1) < 0.5 && Math.abs(l[0]) < 3.0) return 'visor'; if (Math.abs(l[0]) < 0.45 && l[2] < 0 && l[2] > -2.6) return 'visor'; } if (Math.abs(l[0]) < 0.55 && l[2] > 1.2) return 'steelDk'; return 'steel'; };
  P.push(helm);
  P.push(ellA([0, -0.8, hc[2] + 4.4], [1, 0, 0], nrm3([0, 1, 0.5]), nrm3([0, -0.5, 1]), [0.9, 2.8, 1.5], 'plumeBlue'));
  return P;
};

B.archer = f => {
  const ph = f * Math.PI / 2, sw = Math.sin(ph), bob = (1 - Math.abs(sw)) * 0.5, P = [];
  for (const s of [-1, 1]) {
    const st = s * sw * 2.2, lift = Math.max(0, s * Math.cos(ph)) * 0.9;
    const hip = [s * 1.4, 0, 7.0 + bob], foot = [s * 1.45, st, 1.4 + lift], knee = [s * 1.5, st * 0.55 + 0.6, 4.2 + lift * 0.5 + bob * 0.4];
    P.push(cap(hip, knee, 1.25, 1.15, 'leather'), cap(knee, foot, 1.2, 1.1, 'boot'), ell([foot[0], foot[1] + 0.6, foot[2] - 0.5], [1.35, 2.0, 0.95], 'boot'));
  }
  // Umhang hinten
  P.push(boxA([0, -2.3, 10.4 + bob], [3.0, 0.6, 3.9], 0.5, 'greenDk'));
  // Köcher am Rücken mit Pfeilen
  const qa = [-1.8, -3.0, 8.4 + bob], qb = [1.4, -3.1, 14.6 + bob];
  P.push(cap(qa, qb, 1.25, 'leather'));
  for (let i = 0; i < 3; i++) { const o = [qb[0] + 0.3 + i * 0.6 - 0.6, qb[1] - 0.1, qb[2] + 0.8]; P.push(cap(o, [o[0] + 0.55, o[1] - 0.2, o[2] + 2.0], 0.55, i === 1 ? 'featherR' : 'feather')); }
  // Körper: Tunika + Lederweste + Gürtel
  const tor = boxA([0, 0, 10.2 + bob], [2.9, 2.2, 3.2], 1.3, null);
  tor.m = l => { if (Math.abs(l[2] + 1.6) < 0.4) return 'leatherDk'; if (l[2] < -1.9) return 'green'; if (Math.abs(l[0]) < 2.2 && l[1] > -0.5) return Math.abs(l[0]) < 0.3 && l[1] > 1.3 ? 'leatherDk' : 'leather'; return 'green'; };
  P.push(tor);
  // Arme
  const handR = [-3.9, 1.5 - sw * 0.8, 8.8 + bob], handL = [4.0, 2.6, 10.0 + bob];
  P.push(cap([-3.1, 0, 12.4 + bob], handR, 1.05, 0.95, 'green'), ell(handR, [0.95, 0.95, 0.95], 'skin'));
  P.push(cap([3.1, 0, 12.4 + bob], handL, 1.05, 0.95, 'green'), ell(handL, [0.95, 0.95, 0.95], 'skin'));
  // Bogen in der linken Hand
  const bp = [];
  for (let i = 0; i <= 8; i++) { const s = i / 4 - 1; bp.push([handL[0] + 0.6, handL[1] + 1.2 - 2.6 * s * s, handL[2] + 6.6 * s]); }
  for (let i = 0; i < 8; i++) P.push(cap(bp[i], bp[i + 1], i === 3 || i === 4 ? 0.75 : 0.62, i === 3 || i === 4 ? 'leatherDk' : 'wood'));
  P.push(cap(bp[0], bp[8], 0.42, 'string'));
  // Kopf, Haare, Kapuze mit Zipfel (Gesicht frei)
  const hc = [0, 0.7, 15.4 + bob];
  const head = ell(hc, [3.6, 3.5, 3.6], null);
  head.face = 1; head.m = l => { const e = faceEyes(l, 3.6, { ex: 0.36, ez: -0.05, rw: 0.13, rh: 0.21, eye: 'eye' }); if (e) return e; if (l[1] > 1.5 && Math.abs(Math.abs(l[0]) - 1.95) < 0.5 && Math.abs(l[2] + 1.0) < 0.4) return 'cheek'; if (l[2] > 1.1 || Math.abs(l[0]) > 2.6) return 'hair'; return 'skin'; };
  P.push(head);
  const hoodE = ell([0, -0.9, hc[2] + 0.5], [4.2, 4.1, 4.4], null), hoodCut = ell([0, 3.0, hc[2] - 0.7], [3.1, 3.6, 3.4], null);
  P.push({ f(x, y, z) { return Math.max(hoodE.f(x, y, z), -hoodCut.f(x, y, z), hc[2] - 2.6 - z); }, c: hc, b: [0, -0.9, hc[2] + 0.5, 5], m: 'green' });
  P.push(cap([0, -3.2, hc[2] + 1.8], [0, -6.0, hc[2] - 1.6], 1.9, 0.4, 'green'));
  // Haarsträhnen seitlich unter der Kapuze
  for (const s of [-1, 1]) P.push(cap([s * 2.7, 1.0, hc[2] - 0.6], [s * 2.9, 0.2, hc[2] - 3.8], 0.8, 0.5, 'hair'));
  return P;
};

B.mage = f => {
  const ph = f * Math.PI / 2, sw = Math.sin(ph), bob = (1 - Math.abs(sw)) * 0.4, P = [];
  // Schuhspitzen schauen abwechselnd unter der Robe hervor
  for (const s of [-1, 1]) P.push(ell([s * 1.6, 1.4 + s * sw * 1.6, 0.8], [1.2, 1.9, 0.8], 'boot'));
  // Robe (Glocke) mit Goldsaum und Mittelstreifen
  const ra = [sw * 0.3, sw * 0.4, 0.6], rb = [0, 0, 12.4 + bob];
  const robe = cap(ra, rb, 4.6, 2.7, null);
  robe.m = (l, P2) => { const z = P2[2]; if (z < 1.9) return 'gold'; if (Math.abs(P2[0]) < 0.55 && P2[1] > 1.5) return 'gold'; if (Math.abs(z - 8.2 - bob) < 0.45) return 'gold'; return 'purple'; };
  robe.c = [0, 0, 0];
  P.push(robe);
  // Ärmel + Hände
  const handR = [-5.0, 1.6, 8.8 + bob], handL = [3.8, 1.6 - sw * 0.6, 8.4 + bob];
  P.push(cap([-2.6, 0, 11.8 + bob], [handR[0] + 0.6, handR[1], handR[2]], 1.2, 1.6, 'purple'), ell(handR, [0.95, 0.95, 0.95], 'skin'));
  P.push(cap([2.6, 0, 11.8 + bob], handL, 1.2, 1.6, 'purple'), ell(handL, [0.95, 0.95, 0.95], 'skin'));
  // Stab mit leuchtendem Kristall
  P.push(cap([handR[0] - 0.1, handR[1] + 0.1, 0.8], [handR[0] - 0.2, handR[1] + 0.2, 19.0 + bob], 0.6, 'wood'));
  const kc = [handR[0] - 0.2, handR[1] + 0.2, 21.5 + bob];
  for (const a of [0, 2.1, 4.2]) P.push(cap([kc[0], kc[1], kc[2] - 2.0], [kc[0] + Math.cos(a) * 1.3, kc[1] + Math.sin(a) * 1.3, kc[2] - 0.3], 0.35, 'gold'));
  const cr = ell(kc, [1.6, 1.6, 2.3], null); cr.m = l => (l[0] * l[0] + l[1] * l[1] + l[2] * l[2] * 0.4 < 0.6 ? 'crystalCore' : 'crystal');
  P.push(cr);
  // Kopf + Bart
  const hc = [0, 0.3, 14.6 + bob];
  const head = ell(hc, [3.2, 3.1, 3.3], null);
  head.face = 1; head.m = l => { if (l[1] < 0.3) return 'beard'; const e = faceEyes(l, 3.2, { ex: 0.34, ez: 0.02, rw: 0.15, rh: 0.2, eye: 'eye' }); if (e) return e; if (l[2] > -0.1 && l[2] < 0.5 && l[1] > 1.8 && Math.abs(Math.abs(l[0]) - 1.15) < 0.7 && l[2] > 0.35) return 'beard'; return 'skin'; };
  P.push(head);
  P.push(ellA([0, 2.3, hc[2] - 2.3], [1, 0, 0], nrm3([0, 1, 0.35]), nrm3([0, -0.35, 1]), [2.5, 1.5, 3.2], 'beard'));
  P.push(cap([0, 2.5, hc[2] - 4.8], [0, 2.6, hc[2] - 6.4], 0.9, 0.3, 'beard'));
  // Hut: Krempe, Kegel mit Goldband, Spitze nach hinten geknickt
  const bz = hc[2] + 2.9;
  P.push(ell([0, -0.3, bz], [5.0, 4.6, 0.65], 'purpleDk'));
  const cone = cap([0, -0.4, bz + 0.3], [0, -0.9, bz + 6.0], 3.2, 1.3, null);
  cone.m = (l, P2) => (Math.abs(P2[2] - bz - 1.2) < 0.55 ? 'gold' : 'purple');
  P.push(cone, cap([0, -0.9, bz + 6.0], [0.3, -3.4, bz + 8.2], 1.3, 0.45, 'purple'));
  return P;
};

B.boss = f => {
  const k = 1.45, ph = f * Math.PI / 2, sw = Math.sin(ph), bob = (1 - Math.abs(sw)) * 0.7, P = [];
  armoredLegs(P, sw, ph, bob, 'gold', 'goldDk', k);
  // roter Umhang hinten (weht)
  const cw = Math.sin(ph + 0.8) * 0.5;
  const capeB = boxA([0, -3.3 * k + cw * 0.3, 9.6 * k + bob], [3.9 * k, 0.55 * k, 5.6 * k], 0.6, null);
  capeB.m = l => (l[1] > 0 ? 'redCloth2' : 'redCloth');
  P.push({ f(x, y, z) { const bend = ((z - (9.6 * k + bob)) / (5.6 * k)); return capeB.f(x, y - (-bend * bend * 1.4 - cw * (1 - bend)), z); }, c: capeB.c, b: [0, -3.3 * k, 9.6 * k + bob, 9.6 * k], m: capeB.m });
  // Rock + Brustpanzer
  P.push(ell([0, 0, 8.2 * k + bob], [3.5 * k, 2.8 * k, 1.9 * k], 'redCloth'));
  const tor = boxA([0, 0.1, 10.8 * k + bob], [3.4 * k, 2.6 * k, 3.4 * k], 1.4 * k, null);
  tor.m = l => { if (Math.abs(l[2] + 2.4 * k) < 0.55) return 'goldDk'; if (l[1] > 1.4 * k && Math.abs(l[0]) < 0.6 && l[2] > -2) return 'goldDk'; if (l[1] > 1.4 * k && Math.abs(l[2] - 1.6 * k) < 0.5 && Math.abs(l[0]) < 2.2 * k) return 'goldDk'; return 'gold'; };
  P.push(tor);
  for (const s of [-1, 1]) { P.push(ell([s * 3.8 * k, 0, 13.4 * k + bob], [2.3 * k, 2.3 * k, 1.7 * k], 'gold')); P.push(ell([s * 3.9 * k, 0, 14.2 * k + bob], [1.4 * k, 1.5 * k, 0.6 * k], 'redCloth')); }
  // Arme: beide Hände am großen Schwert vor dem Körper, rechts unten
  const g = [-2.6 * k, 2.6 * k, 8.4 * k + bob];
  P.push(cap([-3.9 * k, 0, 12.8 * k + bob], [g[0] - 0.4 * k, g[1] - 0.3 * k, g[2] + 0.4 * k], 1.4 * k, 1.2 * k, 'gold'));
  P.push(cap([3.9 * k, 0, 12.8 * k + bob], [g[0] + 0.9 * k, g[1] + 0.1 * k, g[2] - 0.3 * k], 1.4 * k, 1.2 * k, 'gold'));
  P.push(ell([g[0] - 0.2 * k, g[1], g[2] + 0.2 * k], [1.4 * k, 1.3 * k, 1.5 * k], 'goldDk'));
  // großes Schwert, Klinge schräg nach oben-außen
  const sd = nrm3([-0.62, 0.16, 0.77]);
  const [U, V, W] = frameFor(sd, [1, 0, 0]);
  const bl = 8.0 * k, b0 = 2.0 * k;
  P.push(box([g[0] + sd[0] * (b0 + bl), g[1] + sd[1] * (b0 + bl), g[2] + sd[2] * (b0 + bl)], U, V, W, [0.55 * k, 1.1 * k, bl], 0.2, l => (Math.abs(l[1]) < 0.22 * k ? 'steel' : 'blade')));
  const gd = nrm3(cross(sd, [0, 0, 1]));
  const gc = [g[0] + sd[0] * 1.6 * k, g[1] + sd[1] * 1.6 * k, g[2] + sd[2] * 1.6 * k];
  P.push(cap([gc[0] - gd[0] * 2.8 * k, gc[1] - gd[1] * 2.8 * k, gc[2] - gd[2] * 2.8 * k], [gc[0] + gd[0] * 2.8 * k, gc[1] + gd[1] * 2.8 * k, gc[2] + gd[2] * 2.8 * k], 0.7 * k, 'gold'));
  P.push(ell([g[0] - sd[0] * 1.8 * k, g[1] - sd[1] * 1.8 * k, g[2] - sd[2] * 1.8 * k], [0.9 * k, 0.9 * k, 0.9 * k], 'redCloth'));
  // Helm mit Visier, Krone und Federbusch
  const hc = [0, 0.1, 16.6 * k + bob];
  const helm = ell(hc, [4.3 * k, 4.2 * k, 4.4 * k], null);
  helm.face = 1; helm.m = l => { if (l[1] > 1.7 * k) { if (Math.abs(l[2] + 0.1) < 0.55 * k && Math.abs(l[0]) < 3.1 * k) return 'visor'; if (Math.abs(l[0]) < 0.5 * k && l[2] < 0 && l[2] > -2.8 * k) return 'visor'; } if (Math.abs(l[2] - 1.8 * k) < 0.45 * k) return 'goldDk'; return 'gold'; };
  P.push(helm);
  for (let i = 0; i < 5; i++) { const a = -0.5 + i * 0.25; P.push(cap([Math.sin(a) * 3.4 * k, Math.cos(a) * 3.4 * k * 0.6 + 0.6, hc[2] + 2.4 * k], [Math.sin(a) * 3.3 * k, Math.cos(a) * 3.3 * k * 0.6 + 0.7, hc[2] + 4.0 * k], 0.5 * k, 0.25 * k, 'gold')); }
  // Federbusch: Bogen aus Federn nach hinten
  for (let i = 0; i < 7; i++) { const t = i / 6; P.push(ell([0, (0.4 - t * 6.5) * k, hc[2] + (4.5 + Math.sin(t * 2.6) * 3.6 - t * 1.5) * k], [(1.5 - t * 0.5) * k, 1.6 * k, (1.5 - t * 0.4) * k], i % 2 ? 'plumeWhite' : 'plumeRed')); }
  return P;
};

// ---------- Abtasten ----------
// Richtung: Blickwinkel der Figur (0 SE, 1 SW, 2 NE, 3 NW)
const YA = 0.56; // ~32°: Gesicht in der Schrägansicht gut erkennbar
const YAW = [YA, -YA, Math.PI - YA, -(Math.PI - YA)];
const VD = [0, CE, SE]; // zum Betrachter

function matOf(p, Pm, n) {
  let m = p.m; if (typeof m === 'function') m = m(local(p, Pm), Pm, n); return M[m || 'skin'] || M.skin;
}

const GS47 = (() => { let v = 0; try { const g = typeof self !== 'undefined' ? self : globalThis, m = /[?&]figur=([0-9.]+)/.exec((g.location && g.location.search) || ''); if (m) v = +m[1]; else { try { v = +g.localStorage.getItem('fogwick_figur') || 0; } catch (e) { /* Thread */ } } } catch (e) { v = 0; } return v >= 5 && v <= 11 ? v : 7; })() / 11;   /* 47-MASS: Geist und alte Wesen im Verhältnis zur Figur (7 statt 11 Punkte) kleiner; ?figur=11 = altes Maß */
function renderOne(prims, dir, box0) {
  const { w, h, ox, oy } = box0;
  const th = YAW[dir], ct = Math.cos(th), st = Math.sin(th);
  const thf = dir < 2 ? th * 0.35 : th, cf = Math.cos(thf), sf = Math.sin(thf);
  thFace = th;
  // Welt -> Modell: x = X ct - Y st, y = X st + Y ct
  const N = w * h;
  const out = { w, h, ax: ox, ay: oy, alb: new Float32Array(N * 3), nrm: new Float32Array(N * 3), emi: new Float32Array(N * 3), a: new Float32Array(N), spec: new Float32Array(N) };
  // Hüllkugeln in Welt
  const bw = prims.map(p => { const [x, y, z, r] = p.b; return [x * ct + y * st, -x * st + y * ct, z, r]; });
  const cand = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const sx = (i - ox + 0.5) / GS47, sy = (j - oy + 0.5) / GS47;   /* 47-MASS */
    const Bx = sx, By = sy * SE, Bz = -sy * CE; // Punkt mit Tiefe 0
    cand.length = 0; let tmin = 1e9, tmax = -1e9;
    for (let k = 0; k < prims.length; k++) {
      const [cx, cy, cz, r] = bw[k];
      const dx = cx - Bx, dy = cy - By, dz = cz - Bz, tc = dy * VD[1] + dz * VD[2];
      const px = dx, py = dy - VD[1] * tc, pz = dz - VD[2] * tc;
      if (px * px + py * py + pz * pz > r * r) continue;
      cand.push(k); if (tc + r > tmax) tmax = tc + r; if (tc - r < tmin) tmin = tc - r;
    }
    if (!cand.length) continue;
    const sdf = (X, Y, Z) => { const x = X * ct - Y * st, y = X * st + Y * ct; let d = 1e9, bi = -1; for (let q = 0; q < cand.length; q++) { const v = prims[cand[q]].f(x, y, Z); if (v < d) { d = v; bi = cand[q]; } } sdf.bi = bi; return d; };
    let t = tmax, hit = false, X = 0, Y = 0, Z = 0;
    for (let s = 0; s < 120 && t > tmin; s++) {
      X = Bx; Y = By + t * VD[1]; Z = Bz + t * VD[2];
      const d = sdf(X, Y, Z);
      if (d < 0.02) { hit = true; break; }
      t -= Math.max(0.04, d * 0.7);
    }
    if (!hit) continue;
    const bi = sdf.bi, e = 0.18;
    const gx = sdf(X + e, Y, Z) - sdf(X - e, Y, Z), gy = sdf(X, Y + e, Z) - sdf(X, Y - e, Z), gz = sdf(X, Y, Z + e) - sdf(X, Y, Z - e);
    let n = nrm3([gx, gy, gz]);
    // Umgebungsverdeckung
    let occ = 0, wsum = 0;
    for (let q = 1; q <= 3; q++) { const hh = q * 0.8; occ += (hh - Math.max(0, sdf(X + n[0] * hh, Y + n[1] * hh, Z + n[2] * hh))) / hh * (1 / q); wsum += 1 / q; }
    const p = prims[bi];
    const ao = Math.max(p.face ? 0.72 : 0.4, Math.min(1, 1 - occ / wsum * 0.85));
    const xm = X * ct - Y * st, ym = X * st + Y * ct, Pm = [xm, ym, Z];
    // Gesichter in Schrägansicht etwas zum Betrachter gedreht (wie bei Pixel-Figuren üblich)
    const Mt = matOf(p, p.face ? [X * cf - Y * sf, X * sf + Y * cf, Z] : Pm, n);
    const tex = Mt.tx ? 1 + Mt.tx * (noise3(xm * Mt.ts + 11, ym * Mt.ts + 7, Z * Mt.ts) * 1.2 + hash3(Math.round(xm * 2), Math.round(ym * 2), Math.round(Z * 2)) * 0.8 - 1) : 1;
    const o = j * w + i;
    out.alb[o * 3] = Mt.c[0] * tex * ao; out.alb[o * 3 + 1] = Mt.c[1] * tex * ao; out.alb[o * 3 + 2] = Mt.c[2] * tex * ao;
    out.nrm[o * 3] = n[0]; out.nrm[o * 3 + 1] = n[1]; out.nrm[o * 3 + 2] = n[2];
    out.spec[o] = Mt.s * (0.6 + 0.4 * ao);
    let a = Mt.a; if (p.alpha) a = Math.min(a, p.alpha(Pm)) * (Mt.a < 1 ? 1 : 1);
    if (p.alpha && (Mt === M.ghostEye || Mt === M.ghostMouth)) a = Mt.a;
    // Glibber: am Rand dichter (Fresnel)
    if (Mt === M.slime) { const nv = Math.max(0, n[0] * VD[0] + n[1] * VD[1] + n[2] * VD[2]); a = 0.7 + 0.28 * (1 - nv); const g = Math.pow(nv, 2.2); out.emi[o * 3] = Mt.e[0] * (0.3 + g * 1.4); out.emi[o * 3 + 1] = Mt.e[1] * (0.3 + g * 1.4); out.emi[o * 3 + 2] = Mt.e[2] * (0.3 + g * 1.4); }
    else if (Mt.e) { out.emi[o * 3] = Mt.e[0]; out.emi[o * 3 + 1] = Mt.e[1]; out.emi[o * 3 + 2] = Mt.e[2]; }
    out.a[o] = a;
  }
  // dunkle Kontur für klare Umrisse (Geist: weiche, helle Kontur)
  const A0 = out.a.slice(), ghost = box0.type === 'ghost';
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const o = j * w + i; if (A0[o] > 0) continue;
    let best = -1, ba = 0;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue; const q = jj * w + ii; if (A0[q] > ba) { ba = A0[q]; best = q; } }
    if (best < 0) continue;
    const k = ghost ? 0.55 : 0.22;
    out.alb[o * 3] = out.alb[best * 3] * k; out.alb[o * 3 + 1] = out.alb[best * 3 + 1] * k; out.alb[o * 3 + 2] = out.alb[best * 3 + 2] * k;
    out.nrm[o * 3] = out.nrm[best * 3]; out.nrm[o * 3 + 1] = out.nrm[best * 3 + 1]; out.nrm[o * 3 + 2] = out.nrm[best * 3 + 2];
    if (ghost) { out.emi[o * 3] = out.emi[best * 3] * 0.6; out.emi[o * 3 + 1] = out.emi[best * 3 + 1] * 0.6; out.emi[o * 3 + 2] = out.emi[best * 3 + 2] * 0.6; }
    out.a[o] = ghost ? ba * 0.35 : Math.min(1, ba * 0.95 + 0.05);
    out.spec[o] = 0;
  }
  return out;
}

// Bildgröße pro Typ: Hülle über alle Bilder + Richtungen
function boundsFor(type) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let f = 0; f < FR; f++) for (let d = 0; d < 4; d++) {
    const th = YAW[d], ct = Math.cos(th), st = Math.sin(th);
    for (const p of B[type](f)) { const [x, y, z, r] = p.b; const X = x * ct + y * st, Y = -x * st + y * ct; const sx = X * GS47, sy = (Y * SE - z * CE) * GS47, rr = r * GS47; /* 47-MASS */ x0 = Math.min(x0, sx - rr); x1 = Math.max(x1, sx + rr); y0 = Math.min(y0, sy - rr); y1 = Math.max(y1, sy + rr); }
  }
  const pad = 2;
  const ox = Math.ceil(-x0) + pad, oy = Math.ceil(-y0) + pad;
  return { w: ox + Math.ceil(x1) + pad, h: oy + Math.ceil(y1) + pad, ox, oy, type };
}
// leere Ränder entfernen (gleich für alle Bilder eines Typs, damit der Fußpunkt fest bleibt)
function cropSet(list) {
  const { w, h } = list[0]; let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (const im of list) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (im.a[j * w + i] > 0) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
  // waagrecht symmetrisch um den Fußpunkt, damit Spiegeln/Drehen nicht springt
  const ax = list[0].ax, half = Math.max(ax - x0, x1 + 1 - ax); x0 = ax - half; x1 = ax + half - 1;
  const nw = x1 - x0 + 1, nh = y1 - y0 + 1;
  return list.map(im => {
    const o = { w: nw, h: nh, ax: im.ax - x0, ay: im.ay - y0, alb: new Float32Array(nw * nh * 3), nrm: new Float32Array(nw * nh * 3), emi: new Float32Array(nw * nh * 3), a: new Float32Array(nw * nh), spec: new Float32Array(nw * nh) };
    for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) {
      const si = i + x0, sj = j + y0; if (si < 0 || sj < 0 || si >= w || sj >= h) continue;
      const s = sj * w + si, d = j * nw + i;
      o.a[d] = im.a[s]; o.spec[d] = im.spec[s];
      for (let c = 0; c < 3; c++) { o.alb[d * 3 + c] = im.alb[s * 3 + c]; o.nrm[d * 3 + c] = im.nrm[s * 3 + c]; o.emi[d * 3 + c] = im.emi[s * 3 + c]; }
    }
    return o;
  });
}

const cache = {};
function buildType(type) {
  const bx = boundsFor(type), list = [];
  for (let d = 0; d < 4; d++) for (let f = 0; f < FR; f++) list.push(renderOne(B[type](f), d, bx));
  const c = cropSet(list);
  cache[type] = [0, 1, 2, 3].map(d => c.slice(d * FR, d * FR + FR));
}

// ---------- einfache Beleuchtung (für Menü-Bildchen + Testseite) ----------
// opt: { sun:[x,y,z] (zum Licht), sunCol:[r,g,b], amb:[r,g,b], lamps:[{x,y,z,r,col}] (relativ zum Fußpunkt, Pixel), exp }
const SUN0 = nrm3([-0.55, -0.45, 0.7]);
const DAY = { sun: SUN0, sunCol: [2.2, 2.0, 1.75], amb: [0.42, 0.46, 0.55], lamps: [], exp: 1.15 };
function lit(img, opt, cv, x0, y0, scale) {
  opt = Object.assign({}, DAY, opt || {});
  const { w, h } = img, s = scale || 1;
  const c = cv || document.createElement('canvas'); if (!cv) { c.width = w * s; c.height = h * s; }
  const g = c.getContext('2d', { willReadFrequently: true }); const id = g.getImageData(x0 || 0, y0 || 0, w * s, h * s), D = id.data;
  const L = opt.sun, H = nrm3([L[0] + VD[0], L[1] + VD[1], L[2] + VD[2]]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const o = j * w + i, a = img.a[o]; if (a <= 0) continue;
    const nx = img.nrm[o * 3], ny = img.nrm[o * 3 + 1], nz = img.nrm[o * 3 + 2];
    const sky = 0.6 + 0.4 * nz;
    const nl = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
    let lr = opt.amb[0] * sky + opt.sunCol[0] * nl, lg = opt.amb[1] * sky + opt.sunCol[1] * nl, lb = opt.amb[2] * sky + opt.sunCol[2] * nl;
    const sp = img.spec[o], shn = 12 + sp * 50;
    let sr = 0, sg = 0, sb = 0;
    const hs = Math.pow(Math.max(0, nx * H[0] + ny * H[1] + nz * H[2]), shn) * sp * 1.6; sr += opt.sunCol[0] * hs; sg += opt.sunCol[1] * hs; sb += opt.sunCol[2] * hs;
    const px = i - img.ax, pz = (img.ay - j) / CE;
    for (const l of opt.lamps) {
      const dx = l.x - px, dy = l.y, dz = l.z - pz, dist = Math.hypot(dx, dy, dz); if (dist > l.r) continue;
      const ux = dx / dist, uy = dy / dist, uz = dz / dist, att = (1 - dist / l.r) ** 2;
      const q = Math.max(0, nx * ux + ny * uy + nz * uz) * att; lr += l.col[0] * q; lg += l.col[1] * q; lb += l.col[2] * q;
      const hh = nrm3([ux + VD[0], uy + VD[1], uz + VD[2]]); const ls = Math.pow(Math.max(0, nx * hh[0] + ny * hh[1] + nz * hh[2]), shn) * sp * att * 1.6; sr += l.col[0] * ls; sg += l.col[1] * ls; sb += l.col[2] * ls;
    }
    let r = img.alb[o * 3] * lr + sr + img.emi[o * 3], gg = img.alb[o * 3 + 1] * lg + sg + img.emi[o * 3 + 1], b = img.alb[o * 3 + 2] * lb + sb + img.emi[o * 3 + 2];
    const ex = opt.exp; r = 1 - Math.exp(-r * ex); gg = 1 - Math.exp(-gg * ex); b = 1 - Math.exp(-b * ex);
    const R = Math.pow(r, 1 / 2.2) * 255, G2 = Math.pow(gg, 1 / 2.2) * 255, Bb = Math.pow(b, 1 / 2.2) * 255;
    for (let v = 0; v < s; v++) for (let u = 0; u < s; u++) {
      const k = (((j * s + v) * w * s) + i * s + u) * 4, da = D[k + 3] / 255, oa = a + da * (1 - a);
      D[k] = (R * a + D[k] * da * (1 - a)) / oa; D[k + 1] = (G2 * a + D[k + 1] * da * (1 - a)) / oa; D[k + 2] = (Bb * a + D[k + 2] * da * (1 - a)) / oa; D[k + 3] = oa * 255;
    }
  }
  g.putImageData(id, x0 || 0, y0 || 0);
  return c;
}

const icons = {};
let built = false;
function ensure() { if (built) return; built = true; for (const t of TYPES) buildType(t); }

window.CHARS = {
  types: TYPES.slice(),
  frames: FR,
  get(type, frame, dir) { ensure(); const s = cache[type] || cache.slime; return s[(dir | 0) & 3][((frame | 0) % FR + FR) % FR]; },
  icon(type) {
    ensure();
    if (icons[type]) return icons[type];
    const img = this.get(type, 0, 0), S = Math.max(32, img.w + 2, img.h + 2);
    const c = document.createElement('canvas'); c.width = S; c.height = S; c.getContext('2d', { willReadFrequently: true });
    lit(img, { lamps: [{ x: 10, y: 8, z: 14, r: 40, col: [0.5, 0.35, 0.2] }] }, c, (S - img.w) >> 1, (S - img.h) >> 1);
    icons[type] = c; return c;
  },
  // Hilfe für Tests/Vorschau: Bild mit einfacher Lichtformel beleuchten
  shade(img, opt, canvas, x, y, scale) { return lit(img, opt, canvas, x, y, scale); },
  DAY,
};
// sofort beim Laden erzeugen
try { ensure(); } catch (e) { console.error('CHARS', e); }
})();
