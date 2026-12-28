// Nebeltal '85 – Leute aus Ebenen (Agent KUNST)
// Jede Person wird aus kleinen 3D-Formen zusammengesetzt (Körper, Gesicht, Frisur, Kleidung, Jacke, Kopfbedeckung,
// Brille, Markenzeichen) und pro Pixel abgetastet – gleiche Technik wie js/chars.js: Grundfarbe, Normale, Glanz,
// Eigenleuchten, Deckkraft. Ansicht: 2:1-Isometrie, Figur blickt im Modell nach +y, rechte Hand bei -x.
// PEOPLEART.make(look) -> Figur, PEOPLEART.portrait(look, mood) -> Canvas 48×48, PEOPLEART.parts, BUBBLES[id] -> Canvas.
(function () {
'use strict';
const SE = 0.5, CE = Math.sqrt(3) / 2;
const lin = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.pow(v / 255, 2.2)); };
const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
const nrm3 = v => { const l = len3(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
function hash3(x, y, z) { let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0; h = (h ^ (h >>> 13)) * 1103515245 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz), L = (a, b, t) => a + (b - a) * t, c = (i, j, k) => hash3(xi + i, yi + j, zi + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const mulc = (c, k) => [c[0] * k, c[1] * k, c[2] * k], mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ---------- Farben (80er-Palette) ----------
const COL = { rosa: '#e9a8b6', pink: '#e0509a', mint: '#8fd0b0', tuerkis: '#32a8a0', koralle: '#ea7460', senf: '#d8a430', creme: '#f0e4c6', beige: '#d8c4a0', braun: '#7a4e2c', dunkelbraun: '#4a3020', orange: '#e07a2c', weiss: '#f2efe6', schwarz: '#1e1c22', grau: '#8a8c92', dunkelgrau: '#4a4c54',
  rot: '#c8302c', weinrot: '#7c1c30', blau: '#2c58b0', himmel: '#7ab4dc', navy: '#22305a', jeans: '#3e68a4', jeanshell: '#7a9cc8', gruen: '#2e8a44', oliv: '#6a7438', dunkelgruen: '#234e34', gelb: '#f0c82c', lila: '#7a4ab0', violett: '#5a2a80', flieder: '#b8a2d8',
  neonpink: '#ff4fa6', neongruen: '#5de870', neongelb: '#f2ee40', neoncyan: '#3fd8f0', khaki: '#a89868', silber: '#c4ccd4', gold: '#e0b040', leder: '#2a2420', lederbraun: '#6a4426', polizei: '#2a4a40' };
const HAIRCOL = { schwarz: '#1c1a20', dunkelbraun: '#3a2618', braun: '#6a4424', hellbraun: '#9a6c3a', blond: '#e0bc60', hellblond: '#f0dc98', rot: '#b04a1c', kupfer: '#c8642a', grau: '#9a9a9e', silber: '#cfd2d6', weiss: '#ecebe6', pink: '#e8509c', blau: '#3a6ad8', gruen: '#4ab858', lila: '#8a4ac8' };
const SKIN = { s1: '#f6d2b8', s2: '#eab890', s3: '#d09a6c', s4: '#a8703f', s5: '#6e4628' };
const colOf = (c, def) => { if (!c) c = def; if (Array.isArray(c)) return c; if (c[0] === '#') return lin(c); return lin(COL[c] || HAIRCOL[c] || COL[def] || '#888888'); };
// Material: c Farbe, s Glanz, e Leuchten, a Deckkraft, tx Körnung, ts Körnungsgröße
const mk = (c, s, o) => Object.assign({ c: typeof c === 'string' ? colOf(c) : c, s: s === undefined ? 0.08 : s, e: null, a: 1, tx: 0.14, ts: 1.6 }, o || {});
const dark = (m, k) => mk(mulc(m.c, k === undefined ? 0.6 : k), m.s, { tx: m.tx, ts: m.ts });
const M_EYE = mk('#16100e', 0.5, { tx: 0 }), M_WHITE = mk('#f6f2ea', 0.3, { tx: 0 }), M_MOUTH = mk('#7a2a2a', 0.1, { tx: 0 }), M_MOUTHD = mk('#3a1414', 0.1, { tx: 0 }), M_CHEEK = mk('#e8908a', 0.12, { tx: 0 }), M_METAL = mk('#c8d0d8', 1, { tx: 0.04 }), M_GOLD = mk('#e0b040', 1, { tx: 0.05 }), M_BLACK = mk('#141318', 0.5, { tx: 0.03 }), M_LENS = mk('#0c0e14', 1, { tx: 0 }), M_GLASS = mk('#bcd8e6', 0.9, { tx: 0 });

// ---------- Formen (Abstandsfunktionen) ----------
function ell(c, r, m) { const [cx, cy, cz] = c, [rx, ry, rz] = r; return { f(x, y, z) { const a = (x - cx) / rx, b = (y - cy) / ry, d = (z - cz) / rz, k0 = Math.sqrt(a * a + b * b + d * d), k1 = Math.sqrt(a * a / (rx * rx) + b * b / (ry * ry) + d * d / (rz * rz)) || 1e-6; return k0 * (k0 - 1) / k1; }, m, c, b: [cx, cy, cz, Math.max(rx, ry, rz) + 0.5] }; }
function cap(a, b, ra, rb, m) { if (typeof rb !== 'number') { m = rb; rb = ra; } const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], bb = bx * bx + by * by + bz * bz || 1e-6, L = Math.sqrt(bb); return { f(x, y, z) { const px = x - a[0], py = y - a[1], pz = z - a[2]; let h = (px * bx + py * by + pz * bz) / bb; h = h < 0 ? 0 : h > 1 ? 1 : h; return len3(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h); }, m, c: a, b: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, L / 2 + Math.max(ra, rb) + 0.5] }; }
function boxA(c, h, rr, m) { const [cx, cy, cz] = c; return { f(x, y, z) { const qx = Math.abs(x - cx) - h[0] + rr, qy = Math.abs(y - cy) - h[1] + rr, qz = Math.abs(z - cz) - h[2] + rr; return len3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - rr; }, m, c, b: [cx, cy, cz, len3(h[0], h[1], h[2]) + 0.5] }; }
// Schale: Ellipsoid minus Ausschnitt(e), optional nur oberhalb/unterhalb einer Höhe
function shell(E, cuts, zMin, zMax, m) { return { f(x, y, z) { let d = E.f(x, y, z); if (cuts) for (const c of cuts) d = Math.max(d, -c.f(x, y, z)); if (zMin !== null && zMin !== undefined) d = Math.max(d, zMin - z); if (zMax !== null && zMax !== undefined) d = Math.max(d, z - zMax); return d; }, m, c: E.c, b: E.b }; }

// ---------- Abtasten ----------
const YA = 0.56, YAW = [YA, -YA, Math.PI - YA, -(Math.PI - YA)], VD = [0, CE, SE];
function render(prims, th, o) {
  const w = o.w, h = o.h, ox = o.ox, oy = o.oy, S = o.scale || 1, ct = Math.cos(th), st = Math.sin(th), SE = o.tilt === undefined ? 0.5 : Math.sin(o.tilt), CE = o.tilt === undefined ? Math.sqrt(3) / 2 : Math.cos(o.tilt), VD = [0, CE, SE];
  const thf = o.faceK === undefined ? (Math.cos(th) > 0 ? th * 0.35 : th) : th * o.faceK, cf = Math.cos(thf), sf = Math.sin(thf), front = Math.cos(th) > 0;
  const N = w * h, out = { w, h, ax: ox, ay: oy, alb: new Float32Array(N * 3), nrm: new Float32Array(N * 3), emi: new Float32Array(N * 3), a: new Float32Array(N), spec: new Float32Array(N) };
  const bw = prims.map(p => { const [x, y, z, r] = p.b; return [x * ct + y * st, -x * st + y * ct, z, r]; }), cand = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const sx = (i - ox + 0.5) / S, sy = (j - oy + 0.5) / S, Bx = sx, By = sy * SE, Bz = -sy * CE;
    cand.length = 0; let tmin = 1e9, tmax = -1e9;
    for (let k = 0; k < prims.length; k++) { const q = bw[k], dx = q[0] - Bx, dy = q[1] - By, dz = q[2] - Bz, tc = dy * VD[1] + dz * VD[2], py = dy - VD[1] * tc, pz = dz - VD[2] * tc; if (dx * dx + py * py + pz * pz > q[3] * q[3]) continue; cand.push(k); if (tc + q[3] > tmax) tmax = tc + q[3]; if (tc - q[3] < tmin) tmin = tc - q[3]; }
    if (!cand.length) continue;
    let bi = -1;
    const sdf = (X, Y, Z) => { const x = X * ct - Y * st, y = X * st + Y * ct; let d = 1e9; for (let q = 0; q < cand.length; q++) { const v = prims[cand[q]].f(x, y, Z); if (v < d) { d = v; bi = cand[q]; } } return d; };
    let t = tmax, hit = false, X = 0, Y = 0, Z = 0;
    for (let s = 0; s < 110 && t > tmin; s++) { X = Bx; Y = By + t * VD[1]; Z = Bz + t * VD[2]; const d = sdf(X, Y, Z); if (d < 0.02) { hit = true; break; } t -= Math.max(0.04, d * 0.7); }
    if (!hit) continue;
    const hb = bi, e = 0.18, n = nrm3([sdf(X + e, Y, Z) - sdf(X - e, Y, Z), sdf(X, Y + e, Z) - sdf(X, Y - e, Z), sdf(X, Y, Z + e) - sdf(X, Y, Z - e)]);
    let occ = 0, ws = 0; for (let q = 1; q <= 3; q++) { const hh = q * 0.8; occ += (hh - Math.max(0, sdf(X + n[0] * hh, Y + n[1] * hh, Z + n[2] * hh))) / hh * (1 / q); ws += 1 / q; }
    const p = prims[hb], ao = Math.max(p.face ? 0.78 : 0.45, Math.min(1, 1 - occ / ws * 0.8));
    const xm = X * ct - Y * st, ym = X * st + Y * ct, Pm = p.face ? [X * cf - Y * sf, X * sf + Y * cf, Z] : [xm, ym, Z];
    let Mt = p.m; if (typeof Mt === 'function') Mt = Mt([Pm[0] - p.c[0], Pm[1] - p.c[1], Pm[2] - p.c[2]], Pm, front); if (!Mt) continue;
    const tex = Mt.tx ? 1 + Mt.tx * (noise3(xm * Mt.ts + 11, ym * Mt.ts + 7, Z * Mt.ts) * 1.2 + hash3(Math.round(xm * 2), Math.round(ym * 2), Math.round(Z * 2)) * 0.8 - 1) : 1;
    const k = j * w + i, k3 = k * 3;
    out.alb[k3] = Mt.c[0] * tex * ao; out.alb[k3 + 1] = Mt.c[1] * tex * ao; out.alb[k3 + 2] = Mt.c[2] * tex * ao;
    out.nrm[k3] = n[0]; out.nrm[k3 + 1] = n[1]; out.nrm[k3 + 2] = n[2]; out.spec[k] = Mt.s * (0.6 + 0.4 * ao);
    if (Mt.e) { out.emi[k3] = Mt.e[0]; out.emi[k3 + 1] = Mt.e[1]; out.emi[k3 + 2] = Mt.e[2]; }
    out.a[k] = Mt.a;
  }
  // dunkle Kontur
  const A0 = out.a.slice();
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i; if (A0[k] > 0) continue; let best = -1, ba = 0;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue; const q = jj * w + ii; if (A0[q] > ba) { ba = A0[q]; best = q; } }
    if (best < 0) continue; const kk = o.outline === undefined ? 0.22 : o.outline;
    for (let c = 0; c < 3; c++) { out.alb[k * 3 + c] = out.alb[best * 3 + c] * kk; out.nrm[k * 3 + c] = out.nrm[best * 3 + c]; }
    out.a[k] = Math.min(1, ba * 0.95 + 0.05);
  }
  return out;
}
// ---------- Aussehen lesen ----------
const BODY = { slim: { tw: 2.55, td: 1.95, sc: 1 }, normal: { tw: 2.9, td: 2.2, sc: 1 }, stout: { tw: 3.45, td: 2.7, sc: 1 }, round: { tw: 3.6, td: 3.0, sc: 0.95, belly: 1 }, teen: { tw: 2.6, td: 2.0, sc: 0.9, hk: 1.06 }, kid: { tw: 2.45, td: 2.0, sc: 0.78, hk: 1.14 } };
const TOPS = { tshirt: 'short', bandshirt: 'short', bluse: 'long', strickpulli: 'long', karohemd: 'long', aerobic: 'long', hemd_krawatte: 'long', polo: 'short', ringel: 'short', top: 'none', kleid: 'short', samtkleid: 'long', unterhemd: 'none' };
const BOTTOMS = ['jeans', 'karotte', 'rock', 'minirock', 'latzhose', 'leggings', 'trainingshose', 'shorts', 'stoffhose', 'unterhose'];
const SHOES = ['turnschuhe', 'stiefel', 'halbschuhe', 'gummistiefel', 'barfuss'];
const JACKETS = ['lederjacke', 'jeansjacke', 'windbreaker', 'bomber', 'blazer', 'ledermantel', 'regenjacke', 'strickjacke', 'weste', 'uniform'];
const HEADS = ['kappe', 'haube', 'hut', 'strohhut', 'kopftuch', 'stirnband', 'polizeimuetze', 'skimaske'];
const GLASSES = ['rund', 'eckig', 'gross'], SUNGL = ['aviator', 'wayfarer', 'schmal'];
const ACCS = ['walkman', 'schal', 'ohrringe', 'kette', 'perlenkette', 'kreuzkette', 'halstuch', 'rucksack', 'nietenarmband', 'hosentraeger', 'uhr', 'anstecker', 'schuerze'];
const HAIRS = ['vokuhila', 'dauerwelle', 'toupiert', 'iro', 'pferdeschwanz', 'glatze', 'seitenscheitel', 'locken', 'bob', 'lang', 'dutt', 'popper', 'seitenzopf', 'kurz', 'afro', 'halbglatze', 'zoepfe', 'hochsteck', 'igel'];
const FACES = ['rund', 'schmal', 'kantig', 'oval'], DETAILS = ['', 'sommersprossen', 'schnauzer', 'vollbart', 'muttermal', 'lachfalten', 'brauen', 'stoppeln'];
const DEFCOL = { tshirt: 'tuerkis', bandshirt: 'schwarz', bluse: 'creme', strickpulli: 'senf', karohemd: 'rot', aerobic: 'neonpink', hemd_krawatte: 'weiss', polo: 'mint', ringel: 'koralle', top: 'weiss', kleid: 'rosa', samtkleid: 'violett', unterhemd: 'weiss',
  jeans: 'jeans', karotte: 'jeanshell', rock: 'koralle', minirock: 'schwarz', latzhose: 'jeans', leggings: 'neonpink', trainingshose: 'blau', shorts: 'khaki', stoffhose: 'dunkelgrau', unterhose: 'weiss',
  turnschuhe: 'weiss', stiefel: 'schwarz', halbschuhe: 'braun', gummistiefel: 'dunkelgruen', lederjacke: 'leder', jeansjacke: 'jeans', windbreaker: 'tuerkis', bomber: 'oliv', blazer: 'koralle', ledermantel: 'leder', regenjacke: 'gelb', strickjacke: 'weinrot', weste: 'braun', uniform: 'polizei',
  kappe: 'rot', haube: 'senf', hut: 'braun', strohhut: 'gelb', kopftuch: 'koralle', stirnband: 'neonpink', polizeimuetze: 'polizei', skimaske: 'schwarz', schal: 'rot', halstuch: 'rot', rucksack: 'orange', hosentraeger: 'rot' };
const DEFC2 = { bandshirt: 'neongelb', bluse: 'koralle', strickpulli: 'creme', hemd_krawatte: 'weinrot', polo: 'weiss', ringel: 'weiss', aerobic: 'neongelb', samtkleid: 'schwarz', windbreaker: 'neonpink', turnschuhe: 'rot', kappe: 'weiss', haube: 'weiss', hut: 'schwarz', strohhut: 'rot', trainingshose: 'weiss', stirnband: 'weiss' };
function item(x, def) {
  if (!x) return def ? item(def) : null;
  let style, c, c2;
  if (typeof x === 'string') { const p = x.split(':'); style = p[0]; c = p[1]; c2 = p[2]; } else { style = x.style || x.id || x.type; c = x.color || x.c; c2 = x.color2 || x.c2; }
  if (!style) return null;
  return { style, c: colOf(c, DEFCOL[style] || 'grau'), c2: colOf(c2, DEFC2[style] || 'weiss'), cn: c || DEFCOL[style], c2n: c2 || DEFC2[style] };
}
// Passung Frisur ↔ Alter/Geschlecht: [für Männer, für Frauen, Mindestalter, Höchstalter]
const HAIRFIT = { kurz: [1, 1, 0, 99], igel: [1, 0, 4, 45], seitenscheitel: [1, 0, 6, 99], popper: [1, 0, 12, 40], vokuhila: [1, 0, 14, 55], dauerwelle: [1, 1, 16, 99], locken: [1, 1, 0, 99], afro: [1, 1, 8, 65], toupiert: [0, 1, 14, 60], iro: [1, 1, 13, 35], pferdeschwanz: [0, 1, 3, 65], seitenzopf: [0, 1, 4, 30], zoepfe: [0, 1, 3, 30], bob: [0, 1, 5, 99], lang: [1, 1, 6, 60], dutt: [0, 1, 25, 99], hochsteck: [0, 1, 18, 99], glatze: [1, 0, 28, 99], halbglatze: [1, 0, 40, 99] };
function fits(style, age, sex) { const f = HAIRFIT[style]; if (!f) return true; age = +age || 35; if (age < f[2] || age > f[3]) return false; if (sex === 'm' || sex === 'male' || sex === 'M') return !!f[0]; if (sex === 'f' || sex === 'w' || sex === 'female' || sex === 'F' || sex === 'W') return !!f[1]; return true; }
function hairsFor(age, sex) { const r = Object.keys(HAIRFIT).filter(k => fits(k, age, sex)); return r.length ? r : ['kurz']; }
// Aussehen passend machen (Frisur zu Alter/Geschlecht); gibt eine Kopie zurück, wenn etwas geändert wurde
function fixLook(look, age, sex) { if (!look) return look; const h = typeof look.hair === 'string' ? { style: look.hair, color: look.hairColor } : (look.hair || {}); if (fits(h.style, age, sex)) return look; const L = hairsFor(age, sex), o = JSON.parse(JSON.stringify(look)); let k = 0; for (const ch of JSON.stringify(look)) k = (k * 31 + ch.charCodeAt(0)) >>> 0; o.hair = Object.assign({}, h, { style: L[k % L.length] }); return o; }
function norm(look) {
  look = look || {};
  const b = typeof look.body === 'string' ? look.body : (look.body && look.body.build) || 'normal';
  const hair = typeof look.hair === 'string' ? { style: look.hair, color: look.hairColor } : (look.hair || { style: 'kurz' });
  const face = typeof look.face === 'string' ? { shape: look.face.split(':')[0], detail: look.face.split(':')[1] || '' } : (look.face || {});
  const acc = look.accessory ? (Array.isArray(look.accessory) ? look.accessory : [look.accessory]) : [];
  const N = { body: BODY[b] || BODY.normal, bodyId: BODY[b] ? b : 'normal', skin: mk(SKIN[look.skin] ? lin(SKIN[look.skin]) : colOf(look.skin, '#eab890'), 0.16, { tx: 0.05 }),
    hair: { style: hair.style || 'kurz', m: mk(colOf(hair.color, 'braun'), 0.25, { tx: 0.32, ts: 2.4 }), accent: colOf(hair.accent, 'neonpink') },
    face: { shape: face.shape || 'oval', detail: face.detail || '', lashes: !!face.lashes, eye: face.eye },
    top: item(look.top), bottom: item(look.bottom), shoes: item(look.shoes), jacket: item(look.jacket), head: item(look.head),
    glasses: look.glasses ? item(look.glasses === true ? 'rund' : look.glasses) : null, sun: look.sunglasses ? item(look.sunglasses === true ? 'aviator' : look.sunglasses) : null,
    acc: acc.map(a => item(a)).filter(Boolean), tights: look.tights ? colOf(look.tights) : null, makeup: look.makeup || null };
  N.k3fig = look.k3fig || null;   // K3-P3: von Hand gebaute Zusatzteile (Wilma in Farbe)
  const noRed = c => (c[0] > c[1] * 1.7 && c[0] > c[2] * 1.3) ? lin('#4a3020') : c;   // Brillenrahmen nie rot (wirkt auf Haut wie eine Wunde)
  if (N.glasses) N.glasses.c = noRed(colOf(N.glasses.cn, 'dunkelbraun')); if (N.sun) N.sun.c = noRed(colOf(N.sun.cn, 'schwarz'));
  // Alter und Geschlecht (freiwillig: look.age, look.sex); sonst aus Statur und Haarfarbe geschätzt
  const hcN = String(hair.color || ''), grey = /grau|silber|weiss/.test(hcN);
  N.age = +look.age || (b === 'kid' ? 8 : b === 'teen' ? 15 : grey ? 68 : 35); N.sex = look.sex || null;
  N.ageG = N.age < 13 ? 'kid' : N.age < 20 ? 'teen' : N.age >= 60 ? 'old' : 'adult';
  if (look.age && !fits(N.hair.style, N.age, N.sex)) N.hair.style = hairsFor(N.age, N.sex)[(hcN.length + String(N.hair.style).length) % hairsFor(N.age, N.sex).length];
  // Haarfarbe darf nie wie die Haut aussehen
  const gm = c => c.map(v => Math.pow(Math.max(0, v), 1 / 2.2)), lum = c => { const q = gm(c); return q[0] * 0.3 + q[1] * 0.6 + q[2] * 0.1; };
  const hg = gm(N.hair.m.c), hl = lum(N.hair.m.c), sl = lum(N.skin.c), yellow = hg[1] - hg[2] > 0.25 && hl > 0.6;
  if (!yellow && hl < sl + 0.05 && sl - hl < 0.24) N.hair.m = mk(sl < 0.4 ? lin('#141218') : mulc(N.hair.m.c, 0.36), 0.25, { tx: 0.32, ts: 2.4 });
  else if (hl >= sl + 0.05 && hl - sl < 0.1 && !yellow && hg[0] - hg[2] < 0.3) N.hair.m = mk(mixc(N.hair.m.c, [1, 1, 1], 0.45), 0.25, { tx: 0.32, ts: 2.4 });
  N.hairLight = lum(N.hair.m.c) > 0.35;
  N.has = a => N.acc.find(q => q.style === a);
  return N;
}
const keyOf = look => JSON.stringify(look || {});

// ---------- Gesicht (aufgemalt; hi = Porträt mit Stimmung) ----------
// Altersgruppen: kid (große Augen, rund), teen, adult (kleinere Augen, Nase, kräftige Brauen), old (Falten, Lider)
function faceFn(N, R, pose, hi, mood) {
  const skin = N.skin, hairD = dark(N.hair.m, 0.7), det = N.face.detail, ag = N.ageG, gl = N.glasses, sun = N.sun;
  const ex = 0.37 * R, ez = (hi ? (ag === 'kid' ? -0.12 : ag === 'teen' ? -0.08 : -0.02) : -0.1) * R, mz = -0.5 * R;
  const cheek = mk(mixc(skin.c, M_CHEEK.c, mood === 'wuetend' ? 0.75 : ag === 'adult' || ag === 'old' ? 0.32 : 0.55), 0.12, { tx: 0 }), shade = mk(mulc(skin.c, 0.74), 0.12, { tx: 0 }), lensT = mk(mixc(skin.c, lin('#dff0fa'), 0.4), 0.7, { tx: 0 });
  const browM = ag === 'old' && N.hairLight ? mk(mulc(N.hair.m.c, 0.6), 0.1, { tx: 0 }) : hairD, tear = mk('#7ac4f4', 1, { tx: 0 });
  const mask = N.head && N.head.style === 'skimaske', maskM = mask ? mk(N.head.c, 0.08, { tx: 0.3, ts: 3 }) : null;
  const lipM = N.makeup ? mk(colOf(N.makeup, 'weinrot'), 0.3, { tx: 0 }) : mk(mixc(mulc(skin.c, 0.45), lin('#8a3a34'), 0.45), 0.1, { tx: 0 });
  const hgB = N.hair.m.c, beardM = mk((hgB[0] > hgB[1] * 1.6) ? mulc(mixc(hgB, lin('#3a2014'), 0.6), 0.8) : mulc(hgB, 0.75), 0.15, { tx: 0.2, ts: 3 });
  const eW = ag === 'kid' ? 0.66 : ag === 'teen' ? 0.58 : ag === 'old' ? 0.46 : 0.52, eH = ag === 'kid' ? 0.95 : ag === 'teen' ? 0.82 : ag === 'old' ? 0.6 : 0.72, bT = det === 'brauen' ? 0.32 : ag === 'kid' ? 0.15 : 0.21;
  const g = sun || gl, gst = g && g.style, grw = g ? (gst === 'gross' ? 0.35 : 0.32) * R : 0, grh = g ? (gst === 'gross' ? 0.37 : gst === 'schmal' ? 0.16 : gst === 'aviator' ? 0.33 : 0.31) * R : 0, fm = g ? mk(g.c, 0.7, { tx: 0 }) : null;
  return (l) => {
    const x = l[0], y = l[1], z = l[2], ax = Math.abs(x), sgn = x < 0 ? -1 : 1, dx = ax - ex, dz = z - ez;
    if (mask) { if (!(y > 0.3 * R && Math.abs(dz) < 0.3 * R && ax < 0.72 * R)) return maskM; }
    if (y < R * 0.28) return skin;
    // --- Brille: klarer Rahmen + helles Glas, Auge bleibt sichtbar; Sonnenbrille: dunkles Glas mit Glanz ---
    let inLens = false;
    if (g) {
      const q = (gst === 'eckig' || gst === 'wayfarer' || gst === 'schmal') ? Math.max(Math.abs(dx) / grw, Math.abs(dz) / grh) : Math.sqrt((dx / grw) ** 2 + ((dz + (gst === 'aviator' ? 0.04 * R : 0)) / grh) ** 2);
      if (hi) {
        const ring = Math.min(grw, grh) > 0 ? 0.42 / Math.min(grw, grh) : 0.3;
        if (q < 1) { if (q > 1 - ring) return fm; if (sun) return Math.abs(dx * sgn + dz * 0.8 + 0.2) < 0.16 ? mk('#6a7a94', 1, { tx: 0 }) : M_LENS; inLens = true; }
        else if (ax < ex - grw * 0.9 && Math.abs(dz - grh * 0.15) < 0.2) return fm;
      } else {
        if (q < 1) { if (dz > grh * 0.42) return fm; if (sun) return M_LENS; if (!((dx / (0.14 * R)) ** 2 + (dz / (0.22 * R)) ** 2 < 1)) return lensT; }
        else if (ax < ex - grw + 0.1 && Math.abs(dz - grh * 0.6) < 0.25) return fm;
      }
    }
    if (hi) {
      // --- Brauen (je Stimmung deutlich anders) ---
      const sl = mood === 'traurig' ? -0.8 : mood === 'wuetend' ? 0.9 : 0, lift = mood === 'ueberrascht' ? 2.05 : mood === 'froh' ? 1.7 : mood === 'wuetend' ? 1.05 : mood === 'traurig' ? 1.5 : 1.45;
      const arc = mood === 'ueberrascht' || mood === 'froh' ? -dx * dx * 0.55 : 0, bz = ez + lift + sl * dx + arc;
      const brow = !sun && Math.abs(dx) < 0.85 && Math.abs(z - bz) < (mood === 'wuetend' ? bT + 0.08 : bT);
      if (brow && !inLens) return browM;
      if (brow && inLens) return browM;
      // --- Augen ---
      if (!sun) {
        if (mood === 'froh') { if (Math.abs(dx) < 0.8 && Math.abs(dz - (0.3 - dx * dx * 1.1)) < 0.24) return M_EYE; }
        else {
          const k = mood === 'ueberrascht' ? 1.25 : mood === 'traurig' ? 0.9 : 1, rw = eW * k, rh = eH * k, e = (dx / rw) ** 2 + (dz / rh) ** 2;
          const lid = mood === 'wuetend' ? z > bz - 0.32 : ag === 'old' ? dz > rh * 0.55 : mood === 'traurig' ? dz > rh * 0.62 : false;
          if (e < 1 && !lid) { if ((x - sgn * ex + 0.2) ** 2 + (dz - rh * 0.4) ** 2 < 0.065) return M_WHITE; return M_EYE; }
          if (e < 1 && lid) return shade;
          if (mood === 'ueberrascht' && e < 1.75) return M_WHITE;
          if (mood === 'traurig' && sgn > 0 && Math.abs(dx - 0.15) < 0.24 && dz < -rh - 0.05 && dz > -rh - 1.25) return tear;
          if (N.face.lashes && dx > rw * 0.7 && dx < rw + 0.36 && Math.abs(dz - rh * 0.6) < 0.16) return M_EYE;
          if (ag === 'old' && Math.abs(dx) < rw + 0.15 && Math.abs(dz + rh + 0.22) < 0.1) return shade;
        }
      }
      if (inLens) return lensT;
    } else if (!sun) {
      if ((dx / (0.14 * R)) ** 2 + (dz / (0.22 * R)) ** 2 < 1) return M_EYE;
      if (det === 'brauen' && Math.abs(dx) < 0.2 * R && Math.abs(dz - 0.36 * R) < 0.09 * R) return hairD;
    }
    // --- Mund zuerst (liegt über dem Bart) ---
    let mouth = null;
    if (hi) {
      if (mood === 'froh') { const c = mz - 0.5 + x * x * 0.5; if (ax < 1.15 && z > c - 0.14 && z < mz + 0.22) mouth = z > mz - 0.02 ? M_WHITE : (z < c + 0.12 ? lipM : M_MOUTHD); }
      else if (mood === 'traurig') { if (ax < 0.85 && Math.abs(z - (mz + 0.12 - x * x * 0.65)) < 0.19) mouth = lipM; }
      else if (mood === 'ueberrascht') { const e = (x / 0.5) ** 2 + ((z - mz + 0.2) / 0.66) ** 2; if (e < 1) mouth = e > 0.5 ? lipM : M_MOUTHD; }
      else if (mood === 'wuetend') { if (ax < 0.8 && Math.abs(z - mz + 0.05) < 0.34) mouth = (ax > 0.62 || Math.abs(z - mz + 0.05) > 0.2) ? M_MOUTHD : (Math.abs((ax % 0.4) - 0.2) < 0.06 ? M_MOUTHD : M_WHITE); }
      else if (ax < 0.55 && Math.abs(z - (mz - 0.06 + x * x * 0.2)) < 0.15) mouth = lipM;
    } else {
      if (pose === 'talk') { if (ax < 0.2 * R && Math.abs(z - mz) < 0.14 * R) mouth = M_MOUTHD; }
      else if (ax < 0.15 * R && Math.abs(z - mz) < 0.07 * R) mouth = lipM;
    }
    if (mouth) return mouth;
    // --- Bart ---
    if (det === 'schnauzer' && ax < 0.3 * R && z < mz + (hi ? 0.3 : 0.21) * R - ax * 0.2 && z > mz + (hi ? 0.11 : 0.09) * R) return beardM;
    if (det === 'vollbart' && (z < mz + 0.26 * R || (ax > 0.62 * R && z < 0.05 * R))) return beardM;
    if (det === 'stoppeln' && z < mz + 0.25 * R && hash3(Math.round(x * 5), Math.round(z * 5), 3) > 0.45) return mk(mixc(skin.c, N.hair.m.c, 0.35), 0.1, { tx: 0 });
    // --- Nase, Falten, Wangen, Sommersprossen, Muttermal ---
    if (hi) {
      if (ag === 'adult' || ag === 'old') { if (Math.abs(x - 0.16) < 0.14 && z < -0.06 * R && z > -0.32 * R) return shade; if (ax < 0.34 && Math.abs(z + 0.33 * R) < 0.11) return shade; }
      else if (Math.abs(x - 0.12) < 0.16 && Math.abs(z + 0.24 * R) < 0.18) return shade;
      if (ag === 'old' || det === 'lachfalten') { if ((dx > eW + 0.3 && dx < eW + 0.75 && Math.abs(Math.abs(dz) - 0.28) < 0.085) || (Math.abs(ax - 0.2 * R - (mz + 0.75 - z) * 0.22) < 0.085 && z < mz + 0.85 && z > mz - 0.15)) return shade; }
      if (ag === 'old' && ax < 0.42 * R && (Math.abs(z - 0.5 * R) < 0.08 || Math.abs(z - 0.62 * R) < 0.08)) return shade;
    }
    if (det === 'muttermal' && (x - 0.5 * R) ** 2 + (z + 0.36 * R) ** 2 < (hi ? 0.04 : 0.09)) return M_EYE;
    if (det === 'sommersprossen' && Math.abs(z + 0.18 * R) < 0.2 * R && ax < 0.7 * R && hash3(Math.round(x * (hi ? 4 : 2)), Math.round(z * (hi ? 4 : 2)), 7) > 0.62) return mk(mixc(skin.c, lin('#a8562a'), 0.55), 0.1, { tx: 0 });
    if (((ax - 0.56 * R) / (0.2 * R)) ** 2 + ((z + 0.3 * R) / (0.13 * R)) ** 2 < 1) return cheek;
    return skin;
  };
}

// ---------- Kleidung: Muster auf dem Rumpf ----------
function torsoFn(N, tw, td) {
  const T = N.top, J = N.jacket, Bt = N.bottom, skin = N.skin;
  const tm = T ? mk(T.c, T.style === 'samtkleid' ? 0.3 : T.style === 'aerobic' ? 0.35 : 0.06, { tx: T.style === 'strickpulli' ? 0.34 : 0.18, ts: 2.2 }) : null, tm2 = T ? mk(T.c2, 0.08, { tx: 0.12 }) : null, tmd = tm ? dark(tm, 0.72) : null, tmx = tm ? mk(mixc(T.c, T.c2, 0.5), 0.06) : null;
  const jm = J ? mk(J.c, /leder/.test(J.style) ? 0.75 : J.style === 'regenjacke' || J.style === 'windbreaker' ? 0.45 : 0.08, { tx: J.style === 'strickjacke' ? 0.34 : /jeans/.test(J.style) ? 0.26 : 0.12, ts: 2.2 }) : null, jm2 = J ? mk(J.c2, 0.4, { tx: 0.1 }) : null, jmd = jm ? dark(jm, 0.66) : null, jml = jm ? mk(mixc(J.c, [1, 1, 1], 0.3), 0.1) : null;
  const bm = Bt ? mk(Bt.c, 0.06, { tx: 0.22, ts: 2.2 }) : null, white = mk('#f0ece2', 0.06), under = mk('#d8d4cc', 0.06), belt = mk('#2a2018', 0.4, { tx: 0.05 });
  const dress = T && /kleid/.test(T.style), open = J && ['lederjacke', 'jeansjacke', 'blazer', 'strickjacke', 'weste', 'ledermantel', 'bomber'].includes(J.style);
  const neckl = N.has('kette') || N.has('perlenkette') || N.has('kreuzkette'), strap = N.has('hosentraeger'), pin = N.has('anstecker'), apron = N.has('schuerze'), latz = Bt && Bt.style === 'latzhose';
  const base = (x, y, z, ax, fr) => {
    if (!T) { if (z < -1.9) return under; if (z > 1.5 && ax > tw - 1.1) return skin; if (z > 2.3 && ax < 1.3 && fr) return skin; return white; }
    const s = T.style;
    if (z < -1.9 && !dress) { if (s === 'aerobic' && ax < 1.5 - (z + 1.9) * 1.2) return tm; return bm || under; }
    if (!dress && Bt && Math.abs(z + 1.7) < 0.3 && (s === 'hemd_krawatte' || s === 'polo' || (J && J.style === 'uniform'))) return belt;
    if (s === 'tshirt' || s === 'kleid') { if (z > 2.5 && ax < 1.25 && fr) return skin; return tm; }
    if (s === 'bandshirt') { if (z > 2.5 && ax < 1.25 && fr) return skin; if (fr && ax + Math.abs(z - 0.4) * 0.9 < 1.7 && !(ax < 0.35 && Math.abs(z - 0.4) < 0.4)) return tm2; return tm; }
    if (s === 'bluse') { if (fr && ax < 1.3 && Math.abs(z - 2.3) < 0.5 && !(ax < 0.25)) return tm2; if (fr && ax < 0.22 && z < 1.7 && Math.floor(z * 1.3 + 9) % 2 === 0) return tmd; return tm; }
    if (s === 'strickpulli') { if (z > 2.5) return tmd; if (Math.abs(z - 0.8) < 0.95) return (Math.floor(x * 1.25 + 20) + Math.floor(z * 1.7 + 20)) % 2 ? tm2 : tm; if (z < -1.4) return tmd; return tm; }
    if (s === 'karohemd') { const gx = Math.floor((x + 10) / 1.1) % 2, gz = Math.floor((z + 10) / 1.1) % 2; if (fr && ax < 0.2) return tmd; return gx && gz ? tmd : gx || gz ? tmx : tm; }
    if (s === 'aerobic') { if (Math.abs(z + 1.6) < 0.35) return tm2; if (Math.abs(x - z * 0.8) < 0.55) return tm2; if (z > 2.3 && ax < 1.4 && fr) return skin; return tm; }
    if (s === 'hemd_krawatte') { if (fr && z < 2.5 && z > -1.5 && ax < 0.6 - Math.max(0, z - 1.7) * 0.4 + (z < -0.9 ? (z + 0.9) * 0.4 : 0)) return tm2; if (z > 2.3 && fr && ax < 1.7) return white; return tm; }
    if (s === 'polo') { if (z > 2.2) return tm2; if (fr && ax < 0.25 && z > 1) return tm2; return tm; }
    if (s === 'ringel') { if (z > 2.6 && ax < 1.2 && fr) return skin; return Math.floor((z + 10) / 1.05) % 2 ? tm : tm2; }
    if (s === 'top' || s === 'unterhemd') { if (z > 1.3 && ax > tw - 1.15) return skin; if (z > 2.2 && ax < 1.4) return skin; return tm; }
    if (s === 'samtkleid') { if (z > 2.3) return tm2; if (fr && ax < 0.2 && z > 0.5) return tm2; return tm; }
    return tm;
  };
  return (l, P, front) => {
    const x = l[0], y = l[1], z = l[2], ax = Math.abs(x), fr = y > td * 0.15;
    let m = base(x, y, z, ax, fr);
    if (latz && !J) { if ((fr && z < 1.5 && ax < tw * 0.62) || (Math.abs(ax - tw * 0.5) < 0.45 && z >= 1.5) || z < -1.2) m = bm; if (fr && Math.abs(z - 1.2) < 0.3 && Math.abs(ax - tw * 0.5) < 0.3) m = M_GOLD; }
    if (strap && !J && z > -1.9 && Math.abs(ax - tw * 0.5) < 0.42) m = mk(N.has('hosentraeger').c, 0.1);
    if (apron && fr && ax < tw * 0.78 && z < 1) m = white;
    if (apron && !fr && Math.abs(z + 1.2) < 0.35) m = white;
    if (J) {
      const s = J.style, low = s === 'bomber' ? -2.3 : s === 'ledermantel' ? -9 : -2.7;
      const ow = s === 'blazer' ? 0.5 + Math.max(0, z + 0.6) * 0.42 : s === 'weste' || s === 'strickjacke' ? 1.0 + Math.max(0, z) * 0.2 : s === 'bomber' ? 0.55 : 0.85 + Math.max(0, z - 0.5) * 0.3;
      const inOpen = open && fr && ax < ow;
      if (z > low && !inOpen) {
        m = jm;
        if (s === 'lederjacke') { if (fr && z > 1.4 && ax < ow + 0.9) m = jmd; if (fr && Math.abs(ax - ow - 0.15) < 0.2) m = M_METAL; if (Math.abs(z + 2.2) < 0.3) m = jmd; }
        else if (s === 'jeansjacke') { if (fr && Math.abs(z - 0.9) < 0.22 && ax > ow + 0.4 && ax < tw - 0.5) m = jml; if (z > 2.4 || z < -2.2 || (fr && Math.abs(ax - ow - 0.1) < 0.2)) m = jml; if (fr && Math.abs(ax - ow - 0.5) < 0.2 && Math.floor(z * 1.4 + 9) % 2 === 0 && z < 2) m = M_GOLD; }
        else if (s === 'windbreaker') { if (z > 0.6) m = jm2; if (Math.abs(z - 0.6) < 0.3) m = white; if (fr && ax < 0.22) m = M_METAL; if (z < -2.1) m = jmd; }
        else if (s === 'bomber') { if (z < -1.6 || z > 2.5) m = (Math.floor(x * 2.2 + 30) % 2) ? jmd : dark(jm, 0.8); if (fr && Math.abs(ax - 0.75) < 0.2) m = M_METAL; if (x > 1.2 && x < 2.2 && Math.abs(z - 1.2) < 0.4 && fr) m = mk('#e07a2c', 0.1); }
        else if (s === 'blazer') { if (fr && Math.abs(ax - ow - 0.4) < 0.4 && z > -0.6) m = jmd; if (fr && ax < 0.9 && z < -0.9 && Math.abs(z + 1.4) < 0.25 && ax < 0.3) m = M_GOLD; }
        else if (s === 'strickjacke') { if (fr && Math.abs(ax - ow - 0.3) < 0.3) m = jmd; if (fr && Math.abs(x - ow - 0.3) < 0.25 && Math.floor(z * 1.3 + 9) % 2 === 0) m = M_GOLD; if (z < -2.2) m = jmd; }
        else if (s === 'regenjacke') { if (fr && ax < 0.25) m = jmd; if (z > 2.5) m = jmd; if (fr && Math.abs(z + 0.9) < 0.2 && ax > 0.9 && ax < tw - 0.6) m = jmd; }
        else if (s === 'weste') { if (z > 1.2 && ax > tw - 1) m = base(x, y, z, ax, fr); if (fr && Math.abs(ax - ow - 0.3) < 0.2 && Math.floor(z * 1.3 + 9) % 2 === 0 && z < 1) m = M_GOLD; }
        else if (s === 'uniform') { if (fr && ax < 0.22) m = jmd; if (fr && ax < 0.3 && Math.floor(z * 1.2 + 9) % 2 === 0) m = M_METAL; if (fr && x > 1.1 && x < 2.2 && z > 0.8 && z < 1.9) m = M_GOLD; if (z > 2.5) m = jmd; if (Math.abs(z + 1.7) < 0.3) m = belt; if (z > 2.2 && ax > tw - 1.3) m = M_METAL; if (fr && z > 2.3 && ax < 1.3) m = white; }
        else if (s === 'ledermantel') { if (fr && Math.abs(ax - ow - 0.2) < 0.22) m = jmd; if (Math.abs(z + 1.6) < 0.3) m = jmd; if (fr && Math.abs(z + 1.6) < 0.3 && ax < 0.5) m = M_METAL; }
      }
    }
    if (neckl && fr && z > 0.6 && (!J || ax < 1.2)) { const d = Math.hypot(x, (z - 3.3) * 1.15); if (Math.abs(d - 2.3) < 0.26) m = N.has('perlenkette') ? M_WHITE : N.has('kreuzkette') ? M_METAL : M_GOLD; if (N.has('kreuzkette') && ((ax < 0.2 && z > 0.5 && z < 1.7) || (ax < 0.55 && Math.abs(z - 1.25) < 0.18))) m = M_METAL; if (N.has('kette') && ax < 0.3 && Math.abs(z - 1.1) < 0.3) m = M_GOLD; }
    if (pin && fr && (x - 1.5) ** 2 + (z - 1.3) ** 2 < 0.4) m = mk('#f0d020', 0.4, { tx: 0 });
    return m;
  };
}
// ---------- Körper, Kleidung, Frisur, Kopfbedeckung, Markenzeichen zusammensetzen ----------
function frus(cx, cy, zTop, zBot, rTop, rBot, ysq, m) { return { f(x, y, z) { let t = (zTop - z) / (zTop - zBot); t = t < 0 ? 0 : t > 1 ? 1 : t; const r = rTop + (rBot - rTop) * t; return Math.max(Math.hypot(x - cx, (y - cy) * ysq) - r, zBot - z, z - zTop) * 0.8; }, m, c: [cx, cy, (zTop + zBot) / 2], b: [cx, cy, (zTop + zBot) / 2, Math.max(rTop, rBot) + (zTop - zBot) / 2 + 0.5] }; }
function bumpy(p, amp, fr) { const f0 = p.f; p.f = (x, y, z) => f0(x, y, z) - amp * (noise3(x * fr, y * fr, z * fr) - 0.5) * 2; p.b = [p.b[0], p.b[1], p.b[2], p.b[3] + amp]; return p; }
function scaled(prims, k) { if (k === 1) return prims; return prims.map(p => { const o = { f: (x, y, z) => p.f(x / k, y / k, z / k) * k, c: [p.c[0] * k, p.c[1] * k, p.c[2] * k], b: [p.b[0] * k, p.b[1] * k, p.b[2] * k, p.b[3] * k], face: p.face }; o.m = typeof p.m === 'function' ? (l, P, fr) => p.m([l[0] / k, l[1] / k, l[2] / k], [P[0] / k, P[1] / k, P[2] / k], fr) : p.m; return o; }); }

function hairPrims(N, hc, R, hat, hi) {
  const st = N.hair.style, HM = N.hair.m, [rx, ry, rz] = R, P = [], hx = hc[0], hy = hc[1], hz = hc[2], acc = mk(N.hair.accent, 0.3, { tx: 0.1 });
  const cut = fl => ell([hx, hy + ry * 1.05, hz - rz * (hi ? 0.42 : 0.56) + (hi ? Math.max(fl, -0.1) : fl)], [rx * 0.82, ry * 0.8, rz * 0.95], null);
  const capS = (k, fl, back, zMax) => shell(ell([hx, hy - 0.15, hz + 0.6], [rx + k, ry + k, rz + k + 0.2], null), [cut(fl || 0)], hz - back, zMax, HM);
  const T = p => { p.top = 1; return p; };
  if (st === 'glatze') return P;
  if (st === 'halbglatze') { P.push(capS(0.35, 0.6, 1.7, hz + rz * 0.3)); return P; }
  if (st === 'kurz') P.push(capS(0.35, 0, 1.2));
  else if (st === 'igel') { P.push(capS(0.3, 0.15, 1)); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.5 + (i % 3) * 0.95; P.push(T(cap([hx + Math.cos(a) * r, hy + Math.sin(a) * r * 0.9 - 0.2, hz + rz - 0.2], [hx + Math.cos(a) * r * 1.25, hy + Math.sin(a) * r * 1.1 - 0.2, hz + rz + 1.5], 0.75, 0.3, HM))); } }
  else if (st === 'seitenscheitel') { P.push(capS(0.42, 0.15, 1.4)); P.push(ell([hx + 1.0, hy + ry * 0.6, hz + rz * 0.74], [2.7, 1.5, 1.1], HM)); }
  else if (st === 'popper') { P.push(capS(0.48, 0.1, 1.7)); P.push(ell([hx + 1.7, hy + ry * 0.8, hz + rz * 0.62], [1.9, 1.2, 1.5], HM)); P.push(ell([hx - 0.6, hy + ry * 0.5, hz + rz * 0.8], [2.2, 1.4, 1.0], HM)); }
  else if (st === 'vokuhila') { P.push(capS(0.42, 0.05, 1.0)); for (const dx of [-1.4, 0, 1.4]) P.push(T(ell([hx + dx, hy + ry * 0.35, hz + rz + 0.25], [1.0, 1.3, 0.9], HM))); P.push(cap([hx, hy - ry * 0.75, hz - 0.4], [hx, hy - ry * 0.9 - 0.4, hz - 6.4], 2.4, 1.5, HM)); for (const s of [-1, 1]) P.push(cap([hx + s * (rx - 0.2), hy - 0.8, hz - 1], [hx + s * (rx - 0.6), hy - 1.4, hz - 5], 1.0, 0.6, HM)); }
  else if (st === 'dauerwelle' || st === 'locken') { const big = st === 'dauerwelle', n = big ? 20 : 12, cr = (big ? 1.55 : 1.2) * (hi ? 0.85 : 1), off = (big ? 0.8 : 0.5) * (hi ? 0.75 : 1); P.push(capS(big ? 0.6 : 0.45, -0.05, big ? 2.6 : 1.7));
    for (let i = 0; i < n; i++) { const a = i * 2.39996, e = 0.05 + (i / n) * 1.35, px = Math.cos(a) * Math.cos(e) * (rx + off), py = Math.sin(a) * Math.cos(e) * (ry + off) - 0.5, pz = Math.sin(e) * (rz + off * 0.9); if (py > ry * 0.15 && pz < rz * (hi ? 0.95 : 0.8)) continue; const p = ell([hx + px, hy + py, hz + pz], [cr, cr, cr], HM); if (pz > rz * 0.5) T(p); P.push(p); }
    if (big) for (const [dx, dy, dz] of [[-rx - 0.4, -0.6, -2.6], [rx + 0.4, -0.6, -2.6], [-1.8, -ry - 0.2, -3], [1.8, -ry - 0.2, -3], [0, -ry - 0.5, -1.6]]) P.push(ell([hx + dx, hy + dy, hz + dz], [1.7, 1.7, 1.8], HM)); }
  else if (st === 'afro') { P.push(T(bumpy(shell(ell([hx, hy - 0.5, hz + 1.1], [rx + (hi ? 1.2 : 1.7), ry + 1.6, rz + (hi ? 1.1 : 1.5)], null), [cut(0.2)], hz - 2.4, null, HM), 0.4, 1.3))); P.push(capS(0.3, 0.2, 1.4)); }
  else if (st === 'toupiert') { P.push(capS(0.6, 0, 2.5)); P.push(T(bumpy(ell([hx, hy - 0.4, hz + rz + 0.9], [rx + 0.8, ry + 0.3, 2.9], HM), 0.35, 1.1))); for (const s of [-1, 1]) P.push(bumpy(ell([hx + s * (rx + 0.5), hy - 1.2, hz + 0.3], [1.4, 2.0, 2.6], HM), 0.3, 1.2)); P.push(cap([hx, hy - ry * 0.8, hz - 1], [hx, hy - ry - 0.3, hz - 4.6], 2.6, 1.9, HM)); }
  else if (st === 'iro') { for (let i = 0; i < 7; i++) { const t = -0.95 + i * 0.36, by = hy + Math.sin(-t) * ry * 0.95, bz = hz + Math.cos(t) * rz * 0.95, ny = Math.sin(-t), nz = Math.cos(t); P.push(T(cap([hx, by, bz], [hx, by + ny * 4.4, bz + nz * 4.4], 1.05, 0.3, HM))); } P.push(shell(ell([hx, hy - 0.1, hz + 0.1], [rx + 0.12, ry + 0.12, rz + 0.12], null), [cut(0.5)], hz - 0.6, null, mk(mixc(N.skin.c, N.hair.m.c, 0.3), 0.1, { tx: 0.2, ts: 4 }))); }
  else if (st === 'pferdeschwanz' || st === 'seitenzopf') { P.push(capS(0.38, 0.08, 1.3)); const sx = st === 'seitenzopf' ? rx * 0.9 : 0, by = st === 'seitenzopf' ? hy - ry * 0.5 : hy - ry - 0.1; P.push(cap([hx + sx, by, hz + 1.5], [hx + sx * 1.3, by - 1.9, hz - 0.8], 1.5, 1.35, HM)); P.push(cap([hx + sx * 1.3, by - 1.9, hz - 0.8], [hx + sx * 1.2, by - 2.1, hz - 4.8], 1.35, 0.6, HM)); P.push(ell([hx + sx, by - 0.3, hz + 1.5], [1.2, 1.0, 1.2], acc)); }
  else if (st === 'zoepfe') { P.push(capS(0.4, -0.1, 1.5)); for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) P.push(ell([hx + s * (rx + 0.35), hy - 0.2, hz - 1.4 - k * 1.5], [1.05, 1.05, 0.95], HM)); P.push(ell([hx + s * (rx + 0.35), hy - 0.2, hz - 7.3], [0.8, 0.8, 0.7], acc)); } }
  else if (st === 'bob') { P.push(capS(0.55, -0.35, 1.6)); P.push(shell(ell([hx, hy - 0.3, hz - 1.0], [rx + 0.85, ry + 0.75, 3.6], null), [ell([hx, hy + ry * 1.0, hz - 1.2], [rx * 0.84, ry * 1.0, 3.4], null)], hz - 3.7, null, HM)); }
  else if (st === 'lang') { P.push(capS(0.45, 0, 1.6)); P.push(boxA([hx, hy - ry * 0.8, hz - 4.4], [rx + 0.2, 1.25, 4.6], 1.2, HM)); for (const s of [-1, 1]) P.push(cap([hx + s * (rx + 0.15), hy + 0.2, hz - 0.3], [hx + s * (rx - 0.1), hy + 0.9, hz - 6.4], 1.15, 0.7, HM)); }
  else if (st === 'dutt') { P.push(capS(0.38, 0.1, 1.4)); P.push(T(ell([hx, hy - 1.3, hz + rz + 1.0], [2.0, 2.0, 1.8], HM))); }
  else if (st === 'hochsteck') { P.push(capS(0.5, 0.05, 1.5)); P.push(T(bumpy(ell([hx, hy - 0.6, hz + rz + 1.5], [2.9, 2.7, 2.7], HM), 0.25, 1.2))); P.push(T(ell([hx, hy - 0.4, hz + rz + 4.2], [1.4, 1.4, 1.1], HM))); }
  else P.push(capS(0.35, 0, 1.2));
  if (hat === 'full') return [];
  return hat ? P.filter(p => !p.top) : P;
}
function hatPrims(N, hc, R, hi) {
  const H = N.head, P = []; if (!H) return P;
  const [rx, ry, rz] = R, hx = hc[0], hy = hc[1], hz = hc[2], m1 = mk(H.c, 0.1, { tx: 0.16 }), m2 = mk(H.c2, 0.1, { tx: 0.12 }), s = H.style;
  const up = hi ? rz * 0.2 : 0, dome = (k, zMin, m, zMax) => shell(ell([hx, hy - 0.1, hz + 0.25], [rx + k, ry + k, rz + k], null), null, zMin, zMax, m);
  if (s === 'kappe') { const d = dome(0.75, hz + 1.5 + up, null); d.m = l => (l[1] > 1.4 && Math.abs(l[0]) < 2 && l[2] > 1.3) ? m2 : m1; P.push(d); P.push(ell([hx, hy + ry + (hi ? 0.4 : 1.2), hz + 1.7 + up], [2.8, hi ? 1.5 : 2.2, 0.45], m1)); P.push(ell([hx, hy - 0.1, hz + rz + 0.95], [0.6, 0.6, 0.4], m2)); }
  else if (s === 'haube') { const d = dome(0.85, hz + 1.3 + up * 1.3, null); d.m = l => l[2] < 2.3 + up * 1.3 ? (Math.floor(Math.atan2(l[1], l[0]) * 5 + 40) % 2 ? m2 : dark(m2, 0.85)) : (Math.abs(l[2] - 3) < 0.45 ? m2 : m1); P.push(d); P.push(bumpy(ell([hx, hy - 0.1, hz + rz + 1.6], [1.4, 1.4, 1.3], m2), 0.25, 1.6)); }
  else if (s === 'hut' || s === 'strohhut') { const w = s === 'hut' ? 4.9 : 5.6, top = s === 'hut' ? 5.4 : 4.7, mm = s === 'strohhut' ? mk(H.c, 0.12, { tx: 0.34, ts: 3 }) : m1; P.push(ell([hx, hy - 0.5, hz + rz * (hi ? 0.72 : 0.56)], [w, w - 0.3, 0.5], mm)); const c = frus(hx, hy - 0.3, hz + top + 0.5 + up, hz + rz * (hi ? 0.72 : 0.56), 3.1, 3.8, 1, null); c.m = l => l[2] < -top / 2 + 2.2 ? m2 : mm; P.push(c); }
  else if (s === 'kopftuch') { const mSoft = mk(mixc(H.c2, H.c, 0.55), 0.1, { tx: 0.12 }); const d = shell(ell([hx, hy - 0.15, hz + 0.2], [rx + 0.55, ry + 0.55, rz + 0.55], null), [ell([hx, hy + ry * 0.95, hz - rz * (hi ? 0.2 : 0.5)], [rx * 0.84, ry * 0.9, rz * 0.9], null)], hz - 2.6, null, null); d.m = (l) => (Math.abs(((l[0] + 20) % 2.4) - 1.2) < 0.38 && Math.abs(((l[2] + 20) % 2.4) - 1.2) < 0.38) ? mSoft : m1; P.push(d); P.push(ell([hx, hy + ry * 0.7, hz - rz - 0.1], [1.2, 0.9, 0.75], m1)); }
  else if (s === 'stirnband') { P.push(dome(0.8, hz + 1.5 + up, mk(H.c, 0.2, { tx: 0.1 }), hz + 2.8 + up)); }
  else if (s === 'polizeimuetze') { const c = frus(hx, hy - 0.3, hz + rz + 1.9 + up, hz + 1.9 + up, 4.7, 3.9, 1, null), md = dark(m1, 0.6); c.m = l => l[2] < -0.9 ? (l[1] > 2.6 && Math.abs(l[0]) < 0.9 ? M_GOLD : md) : m1; P.push(c); P.push(ell([hx, hy + ry + (hi ? 0.3 : 1.0), hz + 1.8 + up], [2.7, hi ? 1.3 : 1.9, 0.42], M_BLACK)); }
  return P;
}

function build(N, pose, f, hi, mood) {
  const P = [], B = N.body, J = N.jacket, T = N.top, Bt = N.bottom, puff = J && J.style === 'bomber' ? 0.35 : 0, tw = B.tw + puff, td = B.td + puff * 0.6, skin = N.skin;
  const walk = pose === 'walk', ph = walk ? f * Math.PI / 2 : 0, sw = walk ? Math.sin(ph) : 0, bob = walk ? (1 - Math.abs(sw)) * 0.5 : pose === 'talk' ? 0.25 : 0;
  // --- Beine und Schuhe ---
  const bs = Bt ? Bt.style : 'unterhose', dress = T && /kleid/.test(T.style), skirt = dress || bs === 'rock' || bs === 'minirock', coat = J && J.style === 'ledermantel';
  const bm = Bt ? mk(Bt.c, bs === 'leggings' ? 0.3 : 0.06, { tx: /jeans|karotte|latz/.test(bs) ? 0.26 : 0.16, ts: 2.2 }) : null, legSkin = N.tights ? mk(N.tights, 0.15, { tx: 0.08 }) : skin, white = mk('#f0ece2', 0.06);
  const Sh = N.shoes || { style: 'barfuss' }, sm = Sh.style === 'barfuss' ? skin : mk(Sh.c, Sh.style === 'gummistiefel' ? 0.6 : Sh.style === 'turnschuhe' ? 0.2 : 0.4, { tx: 0.1 }), sm2 = Sh.c2 ? mk(Sh.c2, 0.2) : sm;
  const hipW = Math.min(1.55, B.tw * 0.5);
  let up, lo, r1 = 1.25, r2 = 1.15, r3 = 1.05;
  if (skirt || bs === 'unterhose') { up = lo = legSkin; r1 = 1.15; r2 = 1.05; r3 = 0.95; if (bs === 'unterhose' && !dress) up = (l, Pp) => Pp[2] > 5.9 + bob ? white : legSkin; }
  else if (bs === 'shorts') { up = (l, Pp) => Pp[2] > 4.9 + bob ? bm : legSkin; lo = (l, Pp) => Pp[2] < 3 ? white : legSkin; r1 = 1.3; r2 = 1.1; r3 = 1.0; }
  else if (bs === 'leggings') { up = lo = bm; r1 = 1.12; r2 = 1.0; r3 = 0.9; }
  else if (bs === 'karotte') { up = lo = bm; r1 = 1.6; r2 = 1.3; r3 = 0.95; }
  else if (bs === 'trainingshose') { const st = mk(Bt.c2, 0.06); up = lo = (l, Pp) => Math.abs(Pp[0]) > hipW + 0.72 ? st : bm; r1 = 1.4; r2 = 1.3; r3 = 1.15; }
  else { up = lo = bm; }
  const boots = (Sh.style === 'gummistiefel') || (Sh.style === 'stiefel' && (skirt || bs === 'shorts' || bs === 'leggings' || bs === 'unterhose'));
  for (const s of [-1, 1]) {
    const st = s * sw * 2.1, lift = walk ? Math.max(0, s * Math.cos(ph)) * 0.9 : 0;
    const hip = [s * hipW, 0, 7 + bob], foot = [s * (hipW + 0.05), st, 1.4 + lift], knee = [s * (hipW + 0.1), st * 0.55 + 0.5, 4.2 + lift * 0.5 + bob * 0.4];
    P.push(cap(hip, knee, r1, r2, up), cap(knee, foot, boots ? 1.3 : r2, boots ? 1.2 : r3, boots ? sm : lo));
    const sh = ell([foot[0], foot[1] + 0.6, foot[2] - 0.5], [1.35, 2.0, 0.95], null); sh.m = Sh.style === 'turnschuhe' ? (l => l[2] < -0.45 ? white : (Math.abs(l[1] - 0.1) < 0.5 ? sm2 : sm)) : sm; P.push(sh);
  }
  if (dress || bs === 'rock' || bs === 'minirock') { const m = dress ? mk(T.c, T.style === 'samtkleid' ? 0.3 : 0.06, { tx: 0.18, ts: 2.2 }) : bm, zb = bs === 'minirock' && !dress ? 5.7 : T && T.style === 'samtkleid' ? 3.6 : 4.5; P.push(frus(0, 0, 7.9 + bob, zb + bob, tw * 0.9, tw * 1.28 + (zb < 4 ? 0.4 : 0), tw / (td + 0.5), m)); }
  if (coat) P.push(frus(0, 0, 7.9 + bob, 3.3 + bob, tw * 0.95, tw * 1.22, tw / (td + 0.4), mk(J.c, 0.7, { tx: 0.12 })));
  if (N.has('schuerze')) P.push(boxA([0, td + 0.35, 6.3 + bob], [tw * 0.72, 0.35, 1.7], 0.3, white));
  // --- Rumpf ---
  const tfn = torsoFn(N, tw, td), tor = boxA([0, 0, 10.2 + bob], [tw, td, 3.2], 1.3, tfn); P.push(tor);
  if (B.belly) { const b = ell([0, 0.5, 9.3 + bob], [tw + 0.25, td + 0.55, 2.9], tfn); b.c = tor.c; P.push(b); }
  if (J && J.style === 'blazer') for (const s of [-1, 1]) P.push(ell([s * (tw + 0.1), 0, 12.9 + bob], [1.6, 1.7, 0.95], mk(J.c, 0.08)));
  if (J && J.style === 'regenjacke') P.push(ell([0, -td - 0.4, 12.6 + bob], [2.4, 1.3, 1.7], mk(J.c, 0.45)));
  // --- Arme ---
  const sleeve = J && J.style !== 'weste' ? 'long' : T ? TOPS[T.style] || 'short' : 'none';
  const am = J && J.style !== 'weste' ? mk(J.c, /leder/.test(J.style) ? 0.75 : J.style === 'regenjacke' || J.style === 'windbreaker' ? 0.45 : 0.08, { tx: 0.16, ts: 2.2 }) : T ? mk(T.c, 0.06, { tx: 0.18, ts: 2.2 }) : skin;
  const ar = puff ? 1.35 : 1.05, cuff = J && (J.style === 'bomber' || J.style === 'windbreaker') ? dark(am, 0.6) : J && J.style === 'jeansjacke' ? mk(mixc(J.c, [1, 1, 1], 0.3), 0.1) : null;
  const hands = {};
  for (const s of [-1, 1]) {
    const sh = [s * (tw + 0.25), 0, 12.5 + bob];
    let hand = walk ? [s * (tw + 1.0), -s * sw * 1.8, 8.7 + bob] : [s * (tw + 0.95), 0.4, 8.6 + bob];
    if (pose === 'talk') hand = s < 0 ? [-(tw + 1.7), 2.4, 12.9 + bob] : [tw + 1.0, 1.0, 9.3 + bob];
    const el = pose === 'talk' && s < 0 ? [-(tw + 1.9), 0.6, 10.2 + bob] : [(sh[0] + hand[0]) / 2 + s * 0.35, (sh[1] + hand[1]) / 2 - 0.3, (sh[2] + hand[2]) / 2];
    P.push(cap(sh, el, ar, ar * 0.95, sleeve === 'none' ? skin : am));
    const lowM = sleeve === 'long' ? (cuff ? ((l, Pp) => Math.hypot(Pp[0] - hand[0], Pp[1] - hand[1], Pp[2] - hand[2]) < 1.9 ? cuff : am) : am) : skin;
    P.push(cap(el, hand, sleeve === 'long' ? ar * 0.95 : 0.95, sleeve === 'long' ? ar * 0.88 : 0.88, lowM), ell(hand, [0.98, 0.98, 0.98], skin));
    hands[s] = hand;
    if (s < 0 && N.has('nietenarmband')) P.push(ell([hand[0] * 0.97, hand[1] - 0.2, hand[2] + 1.1], [1.25, 1.25, 0.6], M_BLACK), ell([hand[0] * 0.97 - 0.9, hand[1] + 0.3, hand[2] + 1.1], [0.45, 0.45, 0.45], M_METAL));
    if (s > 0 && N.has('uhr')) P.push(ell([hand[0] * 0.97, hand[1] - 0.2, hand[2] + 1.1], [1.2, 1.2, 0.5], M_GOLD));
  }
  // --- Hals, Kopf ---
  P.push(cap([0, 0.2, 13 + bob], [0, 0.4, 14.2 + bob], 1.3, skin));
  // Körper etwas kleiner, Kopf größer (liebe, gut lesbare Figuren); ab hier Kopf-Teile in echter Größe
  const BK = 0.86, HK = 1.2, PB = P.slice(); P.length = 0;
  const hk = (B.hk || 1) * HK, sh = N.face.shape, R = (sh === 'rund' ? [3.95, 3.75, 3.7] : sh === 'schmal' ? [3.5, 3.5, 3.95] : sh === 'kantig' ? [3.75, 3.55, 3.75] : [3.7, 3.55, 3.9]).map(v => v * hk);
  if (hi) { if (N.ageG === 'adult' || N.ageG === 'old') { R[2] *= 1.07; R[0] *= 0.97; } else if (N.ageG === 'kid') { R[0] *= 1.04; R[2] *= 0.97; } }
  const hc = [0, 0.5, (13.5 + bob) * BK + R[2] * 0.93];
  const ffn = faceFn(N, R[0], pose, hi, mood);
  const head = sh === 'kantig' ? boxA(hc, R, 2.9 * hk, ffn) : ell(hc, R, ffn); head.face = 1; P.push(head);
  const mask = N.head && N.head.style === 'skimaske';
  if (!mask) { for (const s of [-1, 1]) P.push(ell([s * (R[0] - 0.05), hc[1] + 0.2, hc[2] - 0.4], [0.75, 0.85, 1.05], skin)); const nz = ell([0, hc[1] + R[1] - 0.05, hc[2] - 0.75], [0.55, 0.6, 0.5], skin); nz.face = 1; P.push(nz); }
  // --- Frisur, Kopfbedeckung ---
  const hs = N.head ? N.head.style : null, hat = !hs ? 0 : (hs === 'kopftuch' || hs === 'skimaske') ? 'full' : hs === 'stirnband' ? 0 : 1;
  for (const p of hairPrims(N, hc, R, hat, hi)) P.push(p);
  if (hs === 'kopftuch') P.push(ell([0.6, hc[1] + R[1] * 0.55, hc[2] + R[2] * (hi ? 0.86 : 0.72)], [2.2, 1.2, hi ? 0.6 : 0.9], N.hair.m));
  for (const p of hatPrims(N, hc, R, hi)) P.push(p);
  if (N.k3fig === 'wilma') wilmaTeile(P, PB, hc, R, tw, td, bob);   // K3-P3
  // --- Markenzeichen in 3D ---
  for (const a of N.acc) {
    const s = a.style, m1 = mk(a.c, 0.1, { tx: 0.2 });
    if (s === 'walkman') { P.push(shell(ell([0, hc[1] - 0.2, hc[2]], [R[0] + 1.15, 0.6, R[2] + 1.15], null), null, hc[2] + 0.3, null, M_BLACK)); for (const q of [-1, 1]) P.push(ell([q * (R[0] + 0.85), hc[1] - 0.2, hc[2] - 0.2], [0.85, 1.3, 1.4], mk('#f07a20', 0.1, { tx: 0.3, ts: 3 }))); const wb = boxA([-(tw + 0.15), 1.0, 8 + bob], [0.6, 1.15, 1.35], 0.3, null); wb.m = l => (l[2] > 0.3 && Math.abs(l[1]) < 0.7) ? M_BLACK : mk('#8a94a0', 0.6, { tx: 0.05 }); PB.push(wb); }
    else if (s === 'schal') { const sc = ell([0, 0.3, 13.4 + bob], [3.0, 2.7, 1.2], null), m2 = mk(a.c2, 0.1, { tx: 0.2 }); sc.m = l => Math.floor(Math.atan2(l[1], l[0]) * 3 + 20) % 2 ? m1 : m2; PB.push(sc); const e = cap([1.3, td + 0.4, 12.8 + bob], [1.6, td + 0.6, 9.4 + bob], 0.95, 0.85, null); e.m = (l, Pp) => Math.floor(Pp[2] * 0.9) % 2 ? m1 : m2; PB.push(e); }
    else if (s === 'halstuch') { PB.push(ell([0, 0.3, 13.3 + bob], [2.6, 2.4, 0.9], m1)); PB.push(ell([0, td + 0.2, 12.4 + bob], [1.5, 0.6, 1.2], m1)); }
    else if (s === 'ohrringe') for (const q of [-1, 1]) P.push(ell([q * (R[0] + 0.25), hc[1] + 0.5, hc[2] - 2], [0.6, 0.6, 0.85], M_GOLD));
    else if (s === 'rucksack') { const r = boxA([0, -(td + 1.3), 10.3 + bob], [2.3, 1.25, 2.7], 0.8, null), md = dark(m1, 0.7); r.m = l => l[2] > 1 ? md : (Math.abs(l[0]) < 1 && l[2] < 0 && l[2] > -1.6 && l[1] < -0.9 ? md : m1); PB.push(r); }
  }
  return scaled(scaled(PB, BK).concat(P), B.sc);
}
// K3-P3: Wilma in Farbe (junge Frau von 1926) – Teile, die der Baukasten nicht kennt: Wasserwellen im Bubikopf, Locken an den Wangen,
// Haarband mit Perle und Feder, runder heller Kragen, tiefe Taille mit Schärpe, Faltenrock. P = Kopf-Teile, PB = Körper-Teile (vor dem Verkleinern).
function wilmaTeile(P, PB, hc, R, tw, td, bob) {
  const [rx, ry, rz] = R, hx = hc[0], hy = hc[1], hz = hc[2], creme = mk('#f6efdc', 0.12, { tx: 0.06 }), band = mk('#eeb4c0', 0.3, { tx: 0.05 }), welle = mk('#8a5c3a', 0.35, { tx: 0.2 }), locke = mk('#3e2618', 0.3, { tx: 0.25 });
  const gesicht = [ell([hx, hy + ry * 1.0, hz - 1.2], [rx * 0.84, ry * 1.0, 3.4], null)];
  for (const [z0, z1] of [[hz + rz * 0.62, hz + rz * 0.78], [hz - 0.2, hz + 0.45], [hz - 2.3, hz - 1.7]]) P.push(shell(ell([hx, hy - 0.3, hz - 1.0], [rx + 0.98, ry + 0.88, 3.72 + (z0 > hz + 1 ? rz * 0.55 : 0)], null), gesicht, z0, z1, welle));
  for (const s of [-1, 1]) P.push(ell([s * (rx + 0.2), hy + ry * 0.55, hz - 2.6], [0.95, 0.95, 1.0], locke));
  P.push(shell(ell([hx, hy - 0.1, hz + 0.2], [rx + 1.05, ry + 0.95, rz + 0.5], null), null, hz + rz * 0.24, hz + rz * 0.56, band));
  P.push(ell([-(rx * 0.72), hy + ry * 0.74, hz + rz * 0.42], [0.62, 0.62, 0.62], mk('#fffaf0', 0.9, { tx: 0 })));
  P.push(cap([-(rx * 0.8), hy + ry * 0.55, hz + rz * 0.45], [-(rx * 1.08), hy - 0.5, hz + rz * 1.6], 0.8, 0.3, creme));
  // Kragen: flacher Ring um den Hals, vorne zwei runde Ecken
  PB.push(ell([0, 0.3, 13.15 + bob], [2.75, 2.55, 0.62], creme)); for (const s of [-1, 1]) PB.push(ell([s * 1.15, td + 0.2, 12.45 + bob], [1.05, 0.55, 0.95], creme));
  // Schärpe auf der Hüfte (tiefe Taille) mit Schleife links, darunter Faltenrock bis zum Knie
  const ysq = tw / (td + 0.5), sch = mk('#7c6cb8', 0.3, { tx: 0.08 }), f1 = mk('#cdbfee', 0.08, { tx: 0.1 }), f2 = mk('#a898d6', 0.08, { tx: 0.1 });
  const rock = frus(0, 0, 7.5 + bob, 3.9 + bob, tw * 0.98 + 0.12, tw * 1.24 + 0.12, ysq, null); rock.m = (l, Pp) => Math.floor(Math.atan2(Pp[1], Pp[0]) * 3.2 + 40) % 2 ? f1 : f2; PB.push(rock);
  PB.push(frus(0, 0, 8.25 + bob, 7.35 + bob, tw * 0.98 + 0.22, tw * 1.0 + 0.24, ysq, sch)); PB.push(ell([-(tw * 0.78), td + 0.35, 7.6 + bob], [0.8, 0.55, 0.95], sch));
}
// ---------- Figur erzeugen (zwischengespeichert, Bilder entstehen erst bei Bedarf) ----------
// Größe der Figuren in der Welt (HD-Phase 1, B): FIG0 = alte Grundgröße (Bezug für hires() und die Requisiten in aktivitaet-art.js),
// FSC = neue Größe. Erwachsene waren ~19 Bildpunkte hoch (2× Haustür, 9,4 hoch); Phase 1 ~12 (63 %), jetzt ~11 (FSC 0,45 = 54 %, ~1,15× Tür; Kind 9, Jugendliche 10).
// 47-MASS (28.12.2026): Erwachsene jetzt 7 Bildpunkte (FSC 0,286; Stockwerk 11–12, Haustür 10) – bei 16 Punkten je Feld passen damit Türen (8–10), Autos (13 lang), Straße (16) und Häuser
// zusammen; dafür startet die Kamera näher (render.js, PEOPLEART.zoomK). Prüf-Schalter: ?figur=8.5 (Zwischenwert) oder ?figur=11 (altes Maß), erlaubt 5–11; die Wahl bleibt
// gemerkt (fogwick_figur), ?figur=0 löscht sie. Im Figuren-Thread kommt der Wert über dessen Adresse (js/nahdetail.js).
const FIGPX = (() => { let v = 0; try { const m = /[?&]figur=([0-9.]+)/.exec((typeof location !== 'undefined' && location.search) || ''); if (m) { v = +m[1]; try { if (v >= 5 && v <= 11) localStorage.setItem('fogwick_figur', String(v)); else localStorage.removeItem('fogwick_figur'); } catch (e) { /* Thread */ } } else { try { v = +localStorage.getItem('fogwick_figur') || 0; } catch (e) { /* Thread */ } } } catch (e) { v = 0; } return v >= 5 && v <= 11 ? v : 7; })();
const FIG0 = { w: 26, h: 29, ox: 13, oy: 24, scale: 0.83 }, FSC = 0.45 * FIGPX / 11, FK = FSC / FIG0.scale;
const BOXS = { w: 2 * Math.round(FIG0.ox * FK), h: Math.ceil(FIG0.oy * FK) + Math.ceil((FIG0.h - FIG0.oy) * FK) + 1, ox: Math.round(FIG0.ox * FK), oy: Math.ceil(FIG0.oy * FK), scale: FSC }, figs = {};
function make(look) {
  const key = keyOf(look); if (figs[key]) return figs[key];
  const N = norm(look), sp = {};
  const get = (anim, dir, frame) => { if (typeof anim === 'number') { frame = anim; anim = 'walk'; } anim = anim === 'idle' || anim === 'talk' ? anim : 'walk'; dir = (dir | 0) & 3; frame = anim === 'walk' ? ((frame | 0) % 4 + 4) % 4 : 0; const k = anim + frame + dir; return sp[k] || (sp[k] = render(build(N, anim, frame), YAW[dir], BOXS)); };
  const lazy = (arr, i, fn) => Object.defineProperty(arr, i, { get: fn, enumerable: true });
  const fig = { look, key, w: BOXS.w, h: BOXS.h, ax: BOXS.ox, ay: BOXS.oy, frames: 4, get, walk: [], idle: [], talk: [], norm: N };
  for (let d = 0; d < 4; d++) { const row = []; for (let f = 0; f < 4; f++) lazy(row, f, () => get('walk', d, f)); fig.walk.push(row); lazy(fig.idle, d, () => get('idle', d)); lazy(fig.talk, d, () => get('talk', d)); }
  return figs[key] = fig;
}
// ---------- einfache Beleuchtung für Porträts, Menü und Test-Seite ----------
const SUN0 = nrm3([-0.5, 0.42, 0.76]);
function shade(img, opt, cv, x0, y0, scale) {
  opt = Object.assign({ sun: SUN0, sunCol: [2.1, 1.95, 1.7], amb: [0.44, 0.48, 0.56], exp: 1.15, lamps: [] }, opt || {});
  const w = img.w, h = img.h, s = scale || 1, c = cv || document.createElement('canvas'); if (!cv) { c.width = w * s; c.height = h * s; }
  const g = c.getContext('2d', { willReadFrequently: true }), id = g.getImageData(x0 || 0, y0 || 0, w * s, h * s), D = id.data, L = opt.sun, H = nrm3([L[0] + VD[0], L[1] + VD[1], L[2] + VD[2]]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const o = j * w + i, a = img.a[o]; if (a <= 0) continue;
    const nx = img.nrm[o * 3], ny = img.nrm[o * 3 + 1], nz = img.nrm[o * 3 + 2], sky = 0.6 + 0.4 * nz, nl = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
    let lr = opt.amb[0] * sky + opt.sunCol[0] * nl, lg = opt.amb[1] * sky + opt.sunCol[1] * nl, lb = opt.amb[2] * sky + opt.sunCol[2] * nl;
    const sp = img.spec[o], hs = Math.pow(Math.max(0, nx * H[0] + ny * H[1] + nz * H[2]), 12 + sp * 50) * sp * 1.5; let sr = opt.sunCol[0] * hs, sg = opt.sunCol[1] * hs, sb = opt.sunCol[2] * hs;
    const px = i - img.ax, pz = (img.ay - j) / CE;
    for (const l of opt.lamps) { const dx = l.x - px, dy = l.y, dz = l.z - pz, dist = Math.hypot(dx, dy, dz); if (dist > l.r) continue; const q = Math.max(0, (nx * dx + ny * dy + nz * dz) / dist) * (1 - dist / l.r) ** 2; lr += l.col[0] * q; lg += l.col[1] * q; lb += l.col[2] * q; }
    const R = Math.pow(1 - Math.exp(-(img.alb[o * 3] * lr + sr + img.emi[o * 3]) * opt.exp), 1 / 2.2) * 255, G = Math.pow(1 - Math.exp(-(img.alb[o * 3 + 1] * lg + sg + img.emi[o * 3 + 1]) * opt.exp), 1 / 2.2) * 255, B = Math.pow(1 - Math.exp(-(img.alb[o * 3 + 2] * lb + sb + img.emi[o * 3 + 2]) * opt.exp), 1 / 2.2) * 255;
    for (let v = 0; v < s; v++) for (let u = 0; u < s; u++) { const k = (((j * s + v) * w * s) + i * s + u) * 4, da = D[k + 3] / 255, oa = a + da * (1 - a); D[k] = (R * a + D[k] * da * (1 - a)) / oa; D[k + 1] = (G * a + D[k + 1] * da * (1 - a)) / oa; D[k + 2] = (B * a + D[k + 2] * da * (1 - a)) / oa; D[k + 3] = oa * 255; }
  }
  g.putImageData(id, x0 || 0, y0 || 0); return c;
}
const NIGHT = { sun: nrm3([-0.4, -0.5, 0.75]), sunCol: [0.14, 0.18, 0.34], amb: [0.06, 0.07, 0.12], exp: 1.5, lamps: [{ x: 16, y: 10, z: 12, r: 46, col: [3.0, 1.6, 0.6] }] };
// ---------- Porträt ~48×48 mit Stimmung: froh, neutral, traurig, ueberrascht (auch: wuetend) ----------
const ports = {}, MOODS = ['neutral', 'froh', 'traurig', 'ueberrascht', 'wuetend'];
const MOODMAP = { happy: 'froh', glad: 'froh', joy: 'froh', sad: 'traurig', surprised: 'ueberrascht', 'überrascht': 'ueberrascht', angry: 'wuetend', 'wütend': 'wuetend', normal: 'neutral' };
function portrait(look, mood, size, opt) {
  if (opt && (opt.age || opt.sex) && look && !look.age) look = Object.assign({}, look, opt.age ? { age: opt.age } : null, opt.sex && !look.sex ? { sex: opt.sex } : null);
  mood = MOODMAP[mood] || (MOODS.includes(mood) ? mood : 'neutral'); size = size || 48;
  const key = keyOf(look) + '|' + mood + '|' + size; if (ports[key]) return ports[key];
  const N = norm(look), sc = N.body.sc, S = size / 48 * 3.0 / Math.pow(sc, 0.55), yaw = 0.14;
  const img = render(build(N, 'idle', 0, true, mood), yaw, { w: size, h: size, ox: size / 2, oy: Math.round(size * 0.55 + S * Math.cos(0.16) * 15.9 * sc), scale: S, faceK: 0.6, outline: 0.2, tilt: 0.16 });
  return ports[key] = shade(img, { sunCol: [1.9, 1.78, 1.58], amb: [0.52, 0.54, 0.62], exp: 1.12 });
}
// kleines Standbild (Symbol) einer Figur, z. B. für Listen
const icons = {};
function icon(look, scale) { const k = keyOf(look) + '|' + (scale || 1); return icons[k] || (icons[k] = shade(make(look).get('idle', 0), null, null, 0, 0, scale || 1)); }

// ---------- Vorlagen und Zufall ----------
const PRESET = {
  rosi: { body: 'round', skin: 's1', hair: { style: 'dutt', color: 'silber' }, face: { shape: 'rund', detail: 'lachfalten', lashes: true }, glasses: 'rund:dunkelbraun', age: 68, top: 'bluse:creme:koralle', jacket: 'strickjacke:weinrot', bottom: 'rock:dunkelgruen', shoes: 'halbschuhe:braun', accessory: ['perlenkette'], tights: 'beige' },
  gothic: { body: 'slim', skin: 's1', hair: { style: 'toupiert', color: 'schwarz' }, face: { shape: 'schmal', lashes: true }, top: 'samtkleid:violett:schwarz', shoes: 'stiefel:schwarz', accessory: ['kreuzkette'], tights: 'schwarz', makeup: 'violett' },
  gothic2: { body: 'slim', skin: 's1', hair: { style: 'iro', color: 'schwarz' }, face: { shape: 'kantig', detail: 'brauen' }, top: 'bandshirt:schwarz:lila', jacket: 'ledermantel:leder', bottom: 'jeans:schwarz', shoes: 'stiefel:schwarz', accessory: ['nietenarmband'] },
  bauer: { body: 'stout', skin: 's3', hair: { style: 'halbglatze', color: 'grau' }, face: { shape: 'kantig', detail: 'schnauzer' }, top: 'karohemd:rot', bottom: 'latzhose:jeans', shoes: 'gummistiefel:dunkelgruen', head: 'strohhut:gelb:rot' },
  baeuerin: { body: 'stout', skin: 's2', hair: { style: 'zoepfe', color: 'blond', accent: 'rot' }, face: { shape: 'rund', detail: 'sommersprossen', lashes: true }, top: 'kleid:himmel', shoes: 'gummistiefel:gelb', head: 'kopftuch:koralle:weiss', accessory: ['schuerze'] },
  polizist: { body: 'normal', skin: 's2', hair: { style: 'kurz', color: 'dunkelbraun' }, face: { shape: 'kantig', detail: 'schnauzer' }, top: 'hemd_krawatte:himmel:navy', jacket: 'uniform:polizei', bottom: 'stoffhose:polizei', shoes: 'halbschuhe:schwarz', head: 'polizeimuetze:polizei' },
  polizistin: { body: 'slim', skin: 's3', hair: { style: 'pferdeschwanz', color: 'schwarz', accent: 'navy' }, face: { shape: 'oval', lashes: true }, top: 'hemd_krawatte:himmel:navy', jacket: 'uniform:polizei', bottom: 'stoffhose:polizei', shoes: 'halbschuhe:schwarz', head: 'polizeimuetze:polizei' },
  kellnerin: { body: 'slim', skin: 's2', hair: { style: 'pferdeschwanz', color: 'blond', accent: 'koralle' }, face: { shape: 'oval', detail: 'sommersprossen', lashes: true }, top: 'bluse:weiss:koralle', bottom: 'rock:schwarz', shoes: 'halbschuhe:schwarz', accessory: ['schuerze', 'ohrringe'] },
  rocker: { body: 'normal', skin: 's2', hair: { style: 'vokuhila', color: 'braun' }, face: { shape: 'kantig', detail: 'stoppeln' }, top: 'bandshirt:schwarz:neongelb', jacket: 'lederjacke:leder', bottom: 'jeans:jeans', shoes: 'stiefel:braun', sunglasses: 'aviator' },
  aerobic: { body: 'slim', skin: 's3', hair: { style: 'dauerwelle', color: 'rot' }, face: { shape: 'oval', lashes: true }, top: 'aerobic:neonpink:neongelb', bottom: 'leggings:neoncyan', shoes: 'turnschuhe:weiss:neonpink', head: 'stirnband:neongelb' },
  popper: { body: 'slim', skin: 's1', hair: { style: 'popper', color: 'blond' }, face: { shape: 'schmal' }, top: 'polo:rosa:weiss', bottom: 'karotte:jeanshell', shoes: 'halbschuhe:braun', jacket: 'blazer:himmel', accessory: ['uhr'] },
  punk: { body: 'slim', skin: 's1', hair: { style: 'iro', color: 'pink' }, face: { shape: 'schmal', detail: 'muttermal' }, top: 'bandshirt:schwarz:neongruen', jacket: 'jeansjacke:jeans', bottom: 'karotte:rot', shoes: 'stiefel:schwarz', accessory: ['nietenarmband', 'ohrringe'] },
  jogger: { body: 'normal', skin: 's4', hair: { style: 'afro', color: 'schwarz' }, face: { shape: 'oval' }, top: 'tshirt:weiss', jacket: 'windbreaker:tuerkis:neonpink', bottom: 'trainingshose:lila:weiss', shoes: 'turnschuhe:weiss:blau', accessory: ['walkman'] },
  oma: { body: 'round', skin: 's2', hair: { style: 'dauerwelle', color: 'weiss' }, face: { shape: 'rund', detail: 'lachfalten' }, glasses: 'gross:dunkelbraun', age: 74, top: 'bluse:flieder:weiss', bottom: 'rock:navy', shoes: 'halbschuhe:schwarz', accessory: ['halstuch'], tights: 'beige' },
  kind: { body: 'kid', skin: 's2', hair: { style: 'igel', color: 'hellbraun' }, face: { shape: 'rund', detail: 'sommersprossen' }, top: 'ringel:rot:weiss', bottom: 'shorts:jeans', shoes: 'turnschuhe:weiss:rot', head: 'kappe:blau:gelb', accessory: ['rucksack'] },
  baecker: { body: 'stout', skin: 's2', hair: { style: 'seitenscheitel', color: 'dunkelbraun' }, face: { shape: 'rund', detail: 'vollbart' }, top: 'tshirt:weiss', bottom: 'stoffhose:weiss', shoes: 'halbschuhe:braun', head: 'haube:weiss:weiss', accessory: ['schuerze'] },
  unterwaesche: { body: 'normal', skin: 's2', hair: { style: 'kurz', color: 'braun' }, face: { shape: 'oval' } },
  einbrecher: { body: 'normal', skin: 's2', hair: { style: 'kurz', color: 'braun' }, face: { shape: 'oval' }, top: 'strickpulli:schwarz:dunkelgrau', bottom: 'stoffhose:schwarz', shoes: 'turnschuhe:schwarz:schwarz', head: 'skimaske:schwarz' },
};
function rng(seed) { let s = (seed | 0) || 1; return () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000003) / 1000003; }; }
function random(seed, opt) {
  opt = opt || {}; const r = rng(seed * 7919 + 13), pk = a => a[Math.floor(r() * a.length)], ch = p => r() < p;
  const natural = ['schwarz', 'dunkelbraun', 'dunkelbraun', 'braun', 'braun', 'hellbraun', 'blond', 'blond', 'hellblond', 'rot', 'kupfer', 'grau', 'silber'], wild = ['pink', 'blau', 'gruen', 'lila'];
  const cl = ['rosa', 'mint', 'tuerkis', 'koralle', 'senf', 'creme', 'orange', 'weiss', 'rot', 'blau', 'himmel', 'gruen', 'gelb', 'lila', 'flieder', 'pink', 'schwarz', 'grau', 'weinrot', 'oliv', 'navy', 'neonpink', 'neongruen', 'neoncyan'];
  const fem = ch(0.5), body = pk(['slim', 'slim', 'normal', 'normal', 'normal', 'stout', 'stout', 'round', 'teen', 'kid']);
  const hairs = fem ? ['dauerwelle', 'toupiert', 'pferdeschwanz', 'locken', 'bob', 'lang', 'dutt', 'seitenzopf', 'zoepfe', 'hochsteck', 'kurz', 'afro', 'iro'] : ['vokuhila', 'seitenscheitel', 'kurz', 'popper', 'igel', 'locken', 'glatze', 'halbglatze', 'iro', 'afro', 'lang', 'dauerwelle', 'kurz'];
  const top = pk(fem ? ['tshirt', 'bluse', 'strickpulli', 'ringel', 'top', 'kleid', 'aerobic', 'bandshirt', 'polo'] : ['tshirt', 'bandshirt', 'strickpulli', 'karohemd', 'hemd_krawatte', 'polo', 'ringel', 'tshirt']);
  const L = { body, skin: pk(['s1', 's1', 's2', 's2', 's2', 's3', 's3', 's4', 's5']), hair: { style: pk(hairs), color: ch(0.08) ? pk(wild) : pk(natural), accent: pk(['neonpink', 'koralle', 'gelb', 'tuerkis', 'weiss']) },
    face: { shape: pk(FACES), detail: pk(fem ? ['', '', 'sommersprossen', 'muttermal', 'lachfalten', 'brauen'] : ['', '', 'sommersprossen', 'schnauzer', 'vollbart', 'muttermal', 'lachfalten', 'brauen', 'stoppeln']), lashes: fem },
    top: top + ':' + pk(cl) + ':' + pk(cl), shoes: pk(['turnschuhe', 'turnschuhe', 'stiefel', 'halbschuhe']) + ':' + pk(['weiss', 'schwarz', 'braun', 'weiss', 'rot']) + ':' + pk(['rot', 'blau', 'neonpink', 'gruen', 'schwarz']) };
  if (top !== 'kleid') L.bottom = pk(fem ? ['jeans', 'karotte', 'rock', 'minirock', 'leggings', 'latzhose', 'shorts'] : ['jeans', 'jeans', 'karotte', 'stoffhose', 'trainingshose', 'shorts', 'latzhose']); if (L.bottom && !/jeans|karotte|latz/.test(L.bottom)) L.bottom += ':' + pk(cl);
  if (top === 'aerobic') L.bottom = 'leggings:' + pk(['neoncyan', 'lila', 'schwarz', 'neongruen']);
  if (ch(0.38)) L.jacket = pk(['lederjacke', 'jeansjacke', 'windbreaker:' + pk(cl) + ':' + pk(cl), 'bomber:' + pk(['oliv', 'navy', 'weinrot', 'schwarz']), 'blazer:' + pk(cl), 'regenjacke', 'strickjacke:' + pk(cl), 'weste:' + pk(['braun', 'jeans', 'schwarz'])]);
  if (ch(0.3)) L.head = pk(['kappe', 'kappe', 'haube', 'hut', 'stirnband', 'kopftuch', 'strohhut']) + ':' + pk(cl) + ':' + pk(['weiss', 'schwarz', 'gelb', 'rot']);
  if (ch(0.3)) L.glasses = pk(GLASSES) + ':' + pk(['dunkelbraun', 'schwarz', 'gold', 'navy', 'silber']);
  if (opt.sun && ch(0.3)) L.sunglasses = pk(SUNGL);
  if (ch(0.5)) L.accessory = [pk(['walkman', 'schal:' + pk(cl) + ':' + pk(cl), 'ohrringe', 'kette', 'perlenkette', 'halstuch:' + pk(cl), 'rucksack:' + pk(cl), 'nietenarmband', 'hosentraeger', 'uhr', 'anstecker'])];
  if (fem && (L.bottom || '').match(/rock/) && ch(0.4)) L.tights = pk(['schwarz', 'weiss', 'beige', 'neonpink']);
  return L;
}

// ---------- Gefühlsblasen (kleine Pixel-Symbole in einer Sprechblase) ----------
const BP = { r: '#e0303a', R: '#8a1420', p: '#ff9ab0', w: '#ffffff', k: '#2a2430', y: '#ffd23c', Y: '#e89a1c', b: '#a8c8f0', B: '#2c58b0', g: '#4ab858', G: '#6a7080', o: '#d8c070', v: '#8a4ac8', c: '#3fd8f0', n: '#7a4e2c' };
const BI = {
  herz: ['.rr...rr.', 'rprr.rrrr', 'rprrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'],
  lachen: ['..yyyyy..', '.yyyyyyy.', 'yykyyykyy', 'ykykykyky', 'yyyyyyyyy', 'ykkkkkkky', 'yykrrrkyy', '.yykkkyy.', '..yyyyy..'],
  nett: ['..yyyyy..', '.yyyyyyy.', 'yykyyykyy', 'yykyyykyy', 'yyyyyyyyy', 'ykyyyyyky', 'yykkkkkyy', '.yyyyyyy.', '..yyyyy..'],
  naja: ['..ooooo..', '.ooooooo.', 'ookoookoo', 'ooooooooo', 'ooooooooo', 'ookkkkkoo', 'ooooooooo', '.ooooooo.', '..ooooo..'],
  genervt: ['.........', '..rr.rr..', '..r...r..', '.rr...rr.', '.........', '.rr...rr.', '..r...r..', '..rr.rr..', '.........'],
  streit: ['..GGGG...', '.GGGGGGG.', 'GGGGGGGGG', '.GGGGGGG.', '...yy....', '..yyY....', '...yyy...', '....yY...', '....y....'],
  verknallt: ['..yyyyy..', '.yyyyyyy.', 'yrryyyrry', 'yrrryrrry', 'yyryyyryy', 'ykyyyyyky', 'yykkkkkyy', '.yyyyyyy.', '..yyyyy..'],
  angst: ['..bbbbb..', '.bbbbbbb.', 'bwwbbbwwb', 'bwkbbbkwb', 'bbbbbbbbb', 'bbkbkbkbb', 'bkbkbkbkb', '.bbbbbbb.', '..bbbbb..'],
  idee: ['...yyy...', '..yyyyy..', '.ywyyyyy.', '.ywyyyyy.', '.yyyyyyy.', '..yyyyy..', '...GGG...', '...GGG...', '....G....'],
  musik: ['...kkkkk.', '...kkkkk.', '...k...k.', '...k...k.', '...k...k.', '.kkk.kkk.', 'kkkk.kkkk', '.kk...kk.', '.........'],
  frage: ['..BBBBB..', '.BB...BB.', '......BB.', '.....BB..', '....BB...', '....BB...', '.........', '....BB...', '....BB...'],
  ruf: ['...rrr...', '...rrr...', '...rrr...', '...rrr...', '...rrr...', '....r....', '.........', '...rrr...', '...rrr...'],
  schlaf: ['.BBBBB...', '....B....', '...B.....', '..B......', '.BBBBB...', '.....BBB.', '......B..', '.....BBB.', '.........'],
  traurig: ['..bbbbb..', '.bbbbbbb.', 'bbkbbbkbb', 'bbkbbbkbb', 'bbcbbbbbb', 'bbcbkkkbb', 'bbbkbbbkb', '.bbbbbbb.', '..bbbbb..'],
  wut: ['..rrrrr..', '.rrrrrrr.', 'rkrrrrrkr', 'rrkrrrkrr', 'rrkrrrkrr', 'rrrrrrrrr', 'rrkkkkkrr', '.rkrrrkr.', '..rrrrr..'],
  geld: ['..YYYYY..', '.YyyyyyY.', 'YyyyYyyyY', 'YyyYYYyyY', 'YyyYyyyyY', 'YyyYYYyyY', 'YyyyYyyyY', '.YyyyyyY.', '..YYYYY..'],
  hunger: ['.k.k.k...', '.k.k.k.nn', '.k.k.k.nn', '.kkkkk.nn', '..kkk..nn', '...k...n.', '...k...n.', '...k...n.', '...k...n.'],
  kaffee: ['..G.G....', '...G.G...', '..G.G....', '.wwwwww..', '.wnnnnwww', '.wwwwwwGw', '.wwwwwwww', '..wwww...', '.kkkkkk..'],
};
const BUB = {};
function bubble(id) {
  if (BUB[id]) return BUB[id]; const rows = BI[id] || BI.frage, c = document.createElement('canvas'); c.width = 13; c.height = 16; const g = c.getContext('2d');
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  R(2, 0, 9, 13, '#2a2430'); R(0, 2, 13, 9, '#2a2430'); R(1, 1, 11, 11, '#2a2430'); R(2, 1, 9, 11, '#fffaf0'); R(1, 2, 11, 9, '#fffaf0'); R(5, 12, 3, 2, '#2a2430'); R(6, 14, 1, 1, '#2a2430'); R(5, 11, 3, 2, '#fffaf0'); R(6, 13, 1, 1, '#fffaf0'); R(2, 11, 9, 1, '#e8dcc8');
  const oy = 2 + Math.floor((9 - rows.length) / 2); rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const col = BP[row[x]]; if (col) R(2 + x, oy + y, 1, 1, col); } });
  return BUB[id] = c;
}
window.BUBBLES = new Proxy({}, { get: (t, k) => typeof k === 'string' ? bubble(k) : undefined, has: (t, k) => !!BI[k], ownKeys: () => Object.keys(BI), getOwnPropertyDescriptor: (t, k) => BI[k] ? { enumerable: true, configurable: true, value: bubble(k) } : undefined });

window.PEOPLEART = {
  make, portrait, icon, shade, random, hairFits: fits, hairsFor, fixLook, HAIRFIT, preset: id => PRESET[id] ? JSON.parse(JSON.stringify(PRESET[id])) : null, presets: Object.keys(PRESET), bubble, bubbles: Object.keys(BI), moods: MOODS.slice(), NIGHT,
  get(look, frame, dir, anim) { return make(look).get(anim || 'walk', dir, frame); },
  hires(look, anim, dir, frame, K, hi) { K = K || 2; if (hi === undefined && Math.abs(K - 4 * FK) < 0.02) hi = true;   /* FEIN: 4-fache Feinheit bekommt das ausgearbeitete Gesicht der Porträts */ anim = anim === 'idle' || anim === 'talk' ? anim : 'walk'; return render(build(norm(look), anim, anim === 'walk' ? ((frame | 0) % 4 + 4) % 4 : 0, !!hi), YAW[(dir | 0) & 3], { w: Math.ceil(FIG0.w * K) + 1, h: Math.ceil(FIG0.h * K) + 1, ox: Math.round(FIG0.ox * K), oy: Math.round(FIG0.oy * K), scale: FIG0.scale * K }); },   // NAH: Figur K× so fein – K bezieht sich weiter auf die ALTE Grundgröße (0,83), damit js/nahdetail.js unverändert bleibt. Gleich groß wie die Welt-Figur, nur feiner: K = 2 * PEOPLEART.FIG
  figPx: FIGPX, zoomK: 11 / FIGPX, startK: Math.min(1.3, 11 / FIGPX),   /* 47-MASS: Figurenhöhe in Bildpunkten; zoomK = um wie viel die Kamera näher startet (1 beim alten Maß) */
  FIG: FK, figScale: FSC, headZ: Math.round(18 * FK),   // FIG = Größe gegenüber früher (Requisiten, feine Figuren), headZ = Höhe für Sprechblasen über den Füßen
  parts: { body: Object.keys(BODY), skin: Object.keys(SKIN), hair: HAIRS.slice(), hairColor: Object.keys(HAIRCOL), face: FACES.slice(), faceDetail: DETAILS.slice(), top: Object.keys(TOPS), bottom: BOTTOMS.slice(), shoes: SHOES.slice(), jacket: JACKETS.slice(), head: HEADS.slice(), glasses: GLASSES.slice(), sunglasses: SUNGL.slice(), accessory: ACCS.slice(), color: Object.keys(COL) },
  colors: COL, hairColors: HAIRCOL, skins: SKIN,
};
})();
