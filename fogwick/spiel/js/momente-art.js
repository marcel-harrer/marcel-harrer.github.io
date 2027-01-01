// MOMENTE-ART: kleine Pixel-Bilder für die „kleinen Momente“ (Enten, Schneemänner, Nebelschwaden, Postkarten-Rahmen, Zeitungs-Bildchen).
// Nur Zeichnen, keine Logik. Alles einmal erzeugt und zwischengespeichert. Agent MOMENTE.
(function () {
  'use strict';
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // Bild aus Zeichen-Raster + Palette
  function grid(rows, pal) {
    const h = rows.length, w = Math.max(...rows.map(r => r.length)), c = cv(w, h), x = c.getContext('2d');
    for (let j = 0; j < h; j++) for (let i = 0; i < rows[j].length; i++) { const k = rows[j][i], col = pal[k]; if (!col) continue; x.fillStyle = col; x.fillRect(i, j, 1, 1); }
    return c;
  }
  function flip(c) { const o = cv(c.width, c.height), x = o.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return o; }

  // ---------- Licht: Bild mit Tageslicht-Farbe multiplizieren (zwischengespeichert je Stufe) ----------
  const TC = new Map();
  function tint(c, rgb, key) {
    let m = TC.get(c); if (!m) { m = new Map(); TC.set(c, m); }
    const k = key || rgb.map(v => Math.round(v * 20)).join(','); let o = m.get(k); if (o) return o;
    o = cv(c.width, c.height); const x = o.getContext('2d'); x.drawImage(c, 0, 0);
    const im = x.getImageData(0, 0, o.width, o.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; d[i] = Math.min(255, d[i] * rgb[0]); d[i + 1] = Math.min(255, d[i + 1] * rgb[1]); d[i + 2] = Math.min(255, d[i + 2] * rgb[2]); }
    x.putImageData(im, 0, 0); if (m.size > 40) m.clear(); m.set(k, o); return o;
  }

  // ---------- Enten (Stockente: Erpel grün, Weibchen braun), Blick nach rechts; links = gespiegelt ----------
  const DP = { g: '#1f6a34', G: '#36a050', k: '#14120e', y: '#f0b42c', Y: '#c98418', w: '#fbf8ee', b: '#d6d0c4', B: '#a69e90', r: '#7c4228', c: '#6e5c48', u: '#2f5fd8', t: '#1e1a16', W: '#fbf8ee', h: '#9a6a3c', H: '#6e4a2a', f: '#c49866', F: '#8e6640', s: '#5e3e22', o: '#3a2c22' };
  const DUCK = {
    m: [   // Erpel schwimmt: grüner Kopf, weißer Ring, braune Brust, hellgrauer Körper
      '.......gg..',
      '......gGkyy',
      '.......gg..',
      '.......wr..',
      '.tbbbbbbrr.',
      'tWBcucbbbr.',
      '.oBBBBBBBo.'],
    f: [   // Weibchen: braun gesprenkelt
      '.......hh..',
      '......hHkyY',
      '.......hh..',
      '.......fF..',
      '.FfsffsfFf.',
      'FfFcucfsfF.',
      '.oFFFFFFFo.'],
    md: [  // Erpel taucht (Schwanz hoch)
      '..t........',
      '.tWb.......',
      '..bBb......',
      '..oBBo.....'],
    fd: [
      '..F........',
      '.Fsf.......',
      '..fFf......',
      '..oFFo.....'],
    ms: [  // Erpel schläft (Kopf im Gefieder)
      '...........',
      '...........',
      '.....ggg...',
      '....gGgg...',
      '.tbbbbbbrr.',
      'tWBcucbbbr.',
      '.oBBBBBBBo.'],
    fs: [
      '...........',
      '...........',
      '.....hhh...',
      '....hHhh...',
      '.FfsffsfFf.',
      'FfFcucfsfF.',
      '.oFFFFFFFo.'],
  };
  const KP = { y: '#f6d848', Y: '#e0b030', o: '#e88a20', k: '#2a2010' };
  const KUEKEN = ['.yy.', 'yyko', 'YyY.'];
  const duckC = {};
  /* 46-HD: feine Enten und Küken (3 feine Punkte je normalem Punkt, also 33 × 21 statt 11 × 7; Küken 12 × 9). Gleiche Farben und Haltung wie oben, aber runde Formen:
     Körper, Brust, Kopf als Ovale, Flügel mit blauem Spiegel, Schnabel mit dunkler Unterkante, Schwanzfedern. Gezeichnet wird nach rechts, links = gespiegelt. */
  const duckF = {};
  function duckFein(kind, right, Q) { Q = Q || 3; const f = Q / 3, k = kind + (right ? 'r' : 'l') + Q; /* 73-NATUR: Q = 2, 3 oder 4 feine Punkte je normalem Punkt, im selben Raster wie die feine Welt */ if (duckF[k]) return duckF[k];
    const kk = kind === 'kuek', c = cv((kk ? 4 : 11) * Q, (kk ? 3 : 7) * Q), x = c.getContext('2d'), R = (a, b, w, h, col) => { x.fillStyle = col; const X0 = Math.round(a * f), Y0 = Math.round(b * f); x.fillRect(X0, Y0, Math.max(1, Math.round((a + w) * f) - X0), Math.max(1, Math.round((b + h) * f) - Y0)); };
    const E = (mx, my, rx, ry, col, y0, y1) => { mx = (mx + 0.5) * f - 0.5; my = (my + 0.5) * f - 0.5; rx *= f; ry *= f; if (y0 !== undefined) y0 *= f; if (y1 !== undefined) y1 *= f; x.fillStyle = col; for (let y = Math.ceil(my - ry); y <= Math.floor(my + ry); y++) { if ((y0 !== undefined && y < y0) || (y1 !== undefined && y > y1)) continue; const d = (y - my) / ry, w = rx * Math.sqrt(Math.max(0, 1 - d * d)), a = Math.round(mx - w), b = Math.round(mx + w); if (b > a) x.fillRect(a, y, b - a, 1); } };
    if (kk) { E(5, 5.6, 4.6, 2.9, KP.y); E(5, 6.6, 4.2, 1.9, KP.Y, 7); E(8.2, 3, 2.7, 2.7, KP.y); R(7, 1, 2, 1, '#fbe878'); R(9, 3, 1, 1, KP.k); R(11, 3, 1, 1, KP.o); R(10, 3, 1, 2, KP.o); R(2, 4, 2, 1, KP.Y); R(1, 8, 8, 1, '#a88420'); }
    else { const w = kind[0] === 'f', P = DP, hd = w ? P.h : P.g, hl = w ? P.f : P.G, bo = w ? P.f : P.b, bs = w ? P.F : P.B, br = w ? P.F : P.r, tl = w ? P.s : P.t, tw = w ? P.f : P.W, fl = w ? P.s : P.c, sn = w ? P.Y : P.y, sd = w ? '#a06a14' : P.Y;
      if (kind[1] === 'd') {   /* taucht: Bürzel steht aus dem Wasser */
        E(8, 8.5, 4.2, 6.5, bo); E(9.2, 9.5, 3, 5.4, bs); R(6, 1, 3, 2, tl); R(7, 0, 2, 1, tl); R(5, 3, 2, 2, tw); R(8, 3, 2, 3, fl); R(3, 11, 11, 1, P.o); R(4, 12, 9, 1, P.o); }
      else { const sl = kind[1] === 's';
        R(0, 11, 3, 2, tl); R(1, 13, 4, 2, tl); R(3, 12, 3, 1, tl); R(3, 14, 3, 2, tw);                                    /* Schwanzfedern */
        E(15.5, 15, 12, 4.6, bo); E(15.5, 16.6, 11.4, 3, bs, 16);                                                        /* Körper, unten schattiert */
        E(26, 14.6, 4.4, 4.4, br); if (!w) E(26.6, 16.2, 3.4, 2.6, '#5e3220', 16);                                         /* Brust */
        E(13, 14.4, 7.4, 2.6, fl); R(7, 13, 10, 1, w ? P.f : '#8a7860'); R(11, 15, 4, 1, P.u); R(11, 16, 3, 1, w ? P.s : '#4a4038');   /* Flügel mit blauem Spiegel */
        if (w) for (const q of [[9, 12], [13, 11], [18, 12], [21, 14], [6, 15], [17, 16], [22, 17], [12, 17], [25, 12], [27, 16]]) R(q[0], q[1], 2, 1, P.s);   /* gesprenkelt */
        if (sl) { E(18, 9.6, 4.4, 3.2, hd); E(17, 8.6, 2.2, 1.4, hl); R(20, 10, 2, 1, P.k); R(14, 11, 3, 1, hd); }               /* schläft: Kopf im Gefieder */
        else { R(21, 8, 5, 4, hd); if (!w) R(21, 11, 5, 1, P.w); else R(21, 11, 5, 1, P.F);                               /* Hals, Erpel mit weißem Ring */
          E(23.4, 4.6, 4.2, 4.2, hd); E(22.4, 3.4, 2.2, 1.6, hl); if (w) R(20, 5, 7, 1, P.s);                               /* Kopf, Glanz, Augenstreif */
          R(25, 4, 1, 1, P.k); R(25, 3, 1, 1, w ? P.f : '#8fd6a0');                                                       /* Auge mit Lichtpunkt */
          R(27, 4, 5, 1, sn); R(27, 5, 6, 1, sn); R(27, 6, 4, 1, sd); R(32, 5, 1, 1, sd); }                                 /* Schnabel */
        R(4, 19, 23, 1, P.o); R(6, 20, 19, 1, P.o); } }
    return duckF[k] = right ? c : flip(c); }
  function duck(kind, right) { const k = kind + (right ? 'r' : 'l'); if (duckC[k]) return duckC[k]; const base = kind === 'kuek' ? grid(KUEKEN, KP) : grid(DUCK[kind], DP); return duckC[k] = right ? base : flip(base); }

  // ---------- Schneemann (3 Kugeln, Licht von links oben, blauer Schatten), Varianten Hut/Mütze/Schal ----------
  const smC = {};
  function snowman(v, size) {
    size = size || 1; const k = v + '|' + size; if (smC[k]) return smC[k];
    const W = 15, H = 22, c = cv(W, H), x = c.getContext('2d'), px = (a, b, col) => { x.fillStyle = col; x.fillRect(a, b, 1, 1); };
    const balls = size >= 1 ? [[7, 17, 4.6], [7, 10.6, 3.5], [7, 5.4, 2.7]] : size > 0.55 ? [[7, 18, 4.2], [7, 12.2, 3.1]] : [[7, 19, 3.4]];
    for (const [cx0, cy0, r] of balls) for (let j = Math.floor(cy0 - r); j <= Math.ceil(cy0 + r); j++) for (let i = Math.floor(cx0 - r); i <= Math.ceil(cx0 + r); i++) {
      const dx = i + 0.5 - cx0, dy = j + 0.5 - cy0, d = Math.hypot(dx, dy); if (d > r) continue;
      const l = (-dx * 0.55 - dy * 0.7) / r; px(i, j, d > r - 0.9 ? (l < -0.1 ? '#8aa0c8' : '#b8c8e0') : l > 0.35 ? '#ffffff' : l > -0.15 ? '#eef3fa' : l > -0.5 ? '#d2deef' : '#aebfdc');
    }
    if (size >= 1) {
      const hat = v % 3, sc = ['#c8302a', '#2f5fb0', '#2f8a4a', '#d8a020'][v % 4], sc2 = ['#8a1c18', '#1c3a78', '#1c5a2e', '#9a7010'][v % 4];
      px(6, 5, '#1a1612'); px(8, 5, '#1a1612'); px(8, 6, '#ee8420'); px(9, 6, '#ee8420'); px(10, 6, '#c86010');   // Augen, Karottennase
      px(6, 7, '#3a3230'); px(7, 7, '#5a4a44'); px(8, 7, '#3a3230');
      for (let i = 4; i <= 10; i++) px(i, 8, i % 2 ? sc : sc2); px(5, 9, sc); px(5, 10, sc2); px(6, 9, sc2);   // Schal
      px(7, 11, '#2a2420'); px(7, 13, '#2a2420'); px(7, 15, '#2a2420');   // Kohleknöpfe
      x.fillStyle = '#5a3a1c'; x.fillRect(1, 9, 3, 1); x.fillRect(0, 8, 1, 1); x.fillRect(11, 10, 3, 1); x.fillRect(14, 9, 1, 1);   // Zweig-Arme
      if (hat === 0) { x.fillStyle = '#1e1a1e'; x.fillRect(4, 2, 7, 1); x.fillRect(5, -1, 5, 3); x.fillStyle = '#8a2028'; x.fillRect(5, 1, 5, 1); }
      else if (hat === 1) { x.fillStyle = sc; x.fillRect(5, 2, 5, 2); x.fillRect(6, 1, 3, 1); x.fillStyle = '#f4f0e8'; x.fillRect(5, 3, 5, 1); x.fillRect(7, 0, 1, 1); }
      else { x.fillStyle = '#7a5030'; x.fillRect(4, 3, 7, 1); x.fillRect(5, 1, 5, 2); x.fillStyle = '#5a3a1c'; x.fillRect(5, 2, 5, 1); }
    }
    return smC[k] = c;
  }
  // Schnee-Fleck unter dem Schneemann (gestampfte Schneedecke)
  let patchC = null;
  function snowPatch() {
    if (patchC) return patchC; const W = 20, H = 9, c = cv(W, H), x = c.getContext('2d');
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const dx = (i + 0.5 - W / 2) / (W / 2), dy = (j + 0.5 - H / 2) / (H / 2), d = dx * dx + dy * dy; if (d > 1) continue; const edge = d > 0.7; if (edge && ((i * 7 + j * 13) % 3 === 0)) continue; x.fillStyle = edge ? '#c4d2e6' : dy < -0.2 ? '#f6f9fd' : '#e2eaf5'; x.fillRect(i, j, 1, 1); }
    return patchC = c;
  }

  // ---------- Nebelschwade: weiche, geditherte Wolke ----------
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const puffC = {};
  function puff(n) {
    if (puffC[n]) return puffC[n]; let s = n * 9301 + 49297; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const W = 72, H = 22, c = cv(W, H), x = c.getContext('2d'), im = x.createImageData(W, H), blobs = [];
    for (let k = 0; k < 6; k++) blobs.push([10 + R() * (W - 20), H / 2 + (R() - 0.5) * 5, 9 + R() * 12, 4 + R() * 4]);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      let a = 0; for (const [bx, by, rx, ry] of blobs) { const d = ((i - bx) / rx) ** 2 + ((j - by) / ry) ** 2; if (d < 1) a = Math.max(a, (1 - d) * (1 - d)); }
      a = Math.round(a * 8) / 8; if (a <= 0) continue; const th = (BAY[(j & 3) * 4 + (i & 3)] + 0.5) / 16, q = a > th * 0.9 ? a : a * 0.55;
      const o = (j * W + i) * 4; im.data[o] = 236; im.data[o + 1] = 240; im.data[o + 2] = 246; im.data[o + 3] = Math.round(q * 255);
    }
    x.putImageData(im, 0, 0); return puffC[n] = c;
  }

  // ---------- Zeitungs-Symbol (Knopf) 16×16 ----------
  let newsC = null;
  function newsIcon() {
    if (newsC) return newsC;
    return newsC = grid([
      '................',
      '..kkkkkkkkkkkk..',
      '.kpppppppppppk..',
      '.kpkkkkkkkkpppk.',
      '.kpppppppppppppk',
      '.kpddddpllllppk.',
      '.kpddddppppppk..',
      '.kpddddpllllpk..',
      '.kpppppppppppk..',
      '.kpllllllllllpk.',
      '.kppppppppppppk.',
      '.kpllllllllllpk.',
      '.kppppppppppppk.',
      '..kppppppppppk..',
      '...kkkkkkkkkk...',
      '................'], { k: '#3a2410', p: '#f6ecd0', d: '#8a6a44', l: '#9a8a70' });
  }

  // ---------- kleine Holzschnitt-Bildchen für die Zeitung (sepia, 32×20) ----------
  const ENG = {};
  function engraving(kind) {
    if (ENG[kind]) return ENG[kind];
    const W = 32, H = 20, c = cv(W, H), x = c.getContext('2d'), ink = '#3a2a18', mid = '#8a7458', R = (a, b, w, h, col) => { x.fillStyle = col || ink; x.fillRect(a, b, w, h); };
    for (let j = 0; j < H; j += 2) for (let i = (j / 2) % 2; i < W; i += 4) if (j > 13) R(i, j, 1, 1, mid);   // Boden-Schraffur
    const house = (hx, hy, s) => { R(hx, hy + 4 * s, 8 * s, 6 * s, mid); for (let k = 0; k < 4 * s; k++) R(hx - 1 + k, hy + 4 * s - k, 10 * s - 2 * k, 1); R(hx + 3 * s, hy + 7 * s, 2 * s, 3 * s); R(hx + 1 * s, hy + 5 * s, 2, 2, '#f6ecd0'); };
    const person = (px, py, hat) => { R(px, py, 3, 3); R(px - 1, py + 3, 5, 5); R(px, py + 8, 1, 3); R(px + 2, py + 8, 1, 3); if (hat) R(px - 1, py - 1, 5, 1); };
    if (kind === 'haus') { house(4, 1, 1); house(17, 3, 1); R(14, 0, 2, 2); }
    else if (kind === 'leute') { person(6, 5); person(13, 4, 1); person(20, 5); person(26, 6); }
    else if (kind === 'fest') { for (let i = 0; i < 32; i += 4) { R(i, 2 + (i % 8 ? 1 : 0), 2, 2); R(i + 1, 4 + (i % 8 ? 1 : 0), 1, 1); } R(0, 2, 32, 1, mid); person(8, 7); person(18, 7, 1); }
    else if (kind === 'stern') { R(22, 3, 3, 3); R(23, 2, 1, 5); R(21, 4, 5, 1); for (let k = 0; k < 14; k++) R(20 - k, 5 + Math.round(k * 0.45), 1, 1, k % 2 ? mid : ink); R(4, 2, 1, 1); R(10, 6, 1, 1); R(28, 9, 1, 1); house(3, 9, 0.6); }
    else if (kind === 'ente') { R(4, 12, 24, 1, mid); R(2, 15, 28, 1, mid); R(12, 7, 9, 4); R(19, 4, 3, 3); R(22, 5, 2, 1); R(11, 8, 2, 1); R(14, 8, 4, 1, '#f6ecd0'); R(5, 10, 4, 1, mid); }
    else if (kind === 'schnee') { R(13, 11, 7, 6); R(14, 6, 5, 5); R(15, 3, 3, 3); R(14, 2, 5, 1); R(15, 0, 3, 2); R(18, 4, 2, 1, mid); R(10, 8, 4, 1, mid); R(19, 8, 4, 1, mid); for (const [a, b] of [[3, 3], [7, 9], [26, 4], [28, 12], [4, 14]]) R(a, b, 1, 1); }
    else if (kind === 'regen') { R(6, 2, 14, 4, mid); R(9, 0, 9, 2, mid); R(18, 3, 8, 3, mid); for (let k = 0; k < 9; k++) R(7 + k * 2.2, 8 + (k % 3) * 2, 1, 3); }
    else if (kind === 'bogen') { for (let r = 9; r <= 13; r++) for (let a = 0; a <= 30; a++) { const t = Math.PI * a / 30; R(Math.round(16 - Math.cos(t) * r * 1.2), Math.round(17 - Math.sin(t) * r), 1, 1, r % 2 ? ink : mid); } }
    else if (kind === 'geld') { R(10, 6, 12, 9, mid); R(11, 7, 10, 7, '#f6ecd0'); R(15, 8, 2, 5); R(14, 9, 4, 1); R(14, 11, 4, 1); R(4, 12, 4, 4); R(24, 12, 4, 4); }
    else if (kind === 'abschied') { R(2, 9, 18, 6, mid); R(4, 7, 12, 2, mid); R(4, 15, 3, 3); R(14, 15, 3, 3); R(20, 11, 3, 4, mid); person(26, 6); R(29, 4, 1, 3); }
    else if (kind === 'rad') { const wheel = (cx0, cy0) => { for (let a = 0; a < 16; a++) R(Math.round(cx0 + Math.cos(a / 16 * 6.283) * 4), Math.round(cy0 + Math.sin(a / 16 * 6.283) * 4), 1, 1); }; wheel(9, 13); wheel(22, 13); R(9, 9, 9, 1); R(17, 9, 1, 4); R(12, 9, 1, 4); R(20, 7, 3, 1); R(11, 7, 3, 1); R(25, 15, 6, 1, mid); for (let k = 0; k < 5; k++) R(26 + k, 15 - k, 1, 1); }
    else if (kind === 'radio') { R(7, 6, 18, 10, mid); R(8, 7, 16, 8); R(10, 9, 5, 5, mid); R(17, 9, 5, 1, mid); R(17, 11, 5, 1, mid); R(17, 13, 5, 1, mid); R(22, 0, 1, 6); R(13, 2, 1, 4); for (const [a, b] of [[3, 4], [27, 5], [2, 9], [29, 10]]) R(a, b, 1, 1, mid); }
    else if (kind === 'alt') { R(3, 12, 14, 2, mid); R(4, 14, 1, 3); R(15, 14, 1, 3); R(3, 9, 1, 3, mid); person(8, 3, 1); R(13, 6, 1, 8); R(13, 6, 3, 1); R(22, 4, 6, 6, mid); R(24, 10, 2, 5, mid); }
    else if (kind === 'katze') { R(8, 9, 12, 5); R(18, 6, 5, 5); R(18, 5, 1, 1); R(22, 5, 1, 1); R(8, 6, 1, 4); R(7, 5, 1, 1); R(9, 14, 2, 2); R(17, 14, 2, 2); R(19, 8, 1, 1, '#f6ecd0'); R(21, 8, 1, 1, '#f6ecd0'); R(3, 3, 26, 1, mid); }
    else if (kind === 'zwerg') { R(13, 1, 2, 2); R(12, 3, 4, 2); R(11, 5, 6, 2); R(12, 7, 4, 3, mid); R(11, 10, 6, 5); R(12, 15, 2, 2); R(14, 15, 2, 2); R(13, 8, 2, 1); R(20, 6, 8, 6, mid); R(21, 7, 6, 4, '#f6ecd0'); R(23, 8, 2, 1); }
    else { house(10, 2, 1); }
    return ENG[kind] = c;
  }

  // ---------- Postkarten-Rahmen „Greetings from Fogwick“ (wird in voller Auflösung gezeichnet) ----------
  function postcard(x, W, H, s, sub) {
    s = s || 1; const b = Math.round(Math.max(10 * s, Math.min(W, H) * 0.035)), u = Math.max(1, Math.round(s));
    x.save(); x.imageSmoothingEnabled = false;
    // Papierrand mit leichter Körnung
    x.fillStyle = '#f2e4c2'; x.fillRect(0, 0, W, b); x.fillRect(0, H - b, W, b); x.fillRect(0, 0, b, H); x.fillRect(W - b, 0, b, H);
    let sd = 7; const R = () => (sd = (sd * 9301 + 49297) % 233280) / 233280; x.fillStyle = 'rgba(150,110,60,.14)';
    for (let i = 0; i < (W + H) * 1.4; i++) { const e = R() * 4 | 0, t = R(), d = R() * b; const px = e === 0 ? t * W : e === 1 ? t * W : e === 2 ? d : W - d, py = e === 0 ? d : e === 1 ? H - d : t * H; x.fillRect(Math.round(px), Math.round(py), u, u); }
    x.fillStyle = '#8a5a2c'; x.fillRect(b - 2 * u, b - 2 * u, W - 2 * b + 4 * u, u); x.fillRect(b - 2 * u, H - b + u, W - 2 * b + 4 * u, u); x.fillRect(b - 2 * u, b - 2 * u, u, H - 2 * b + 4 * u); x.fillRect(W - b + u, b - 2 * u, u, H - 2 * b + 4 * u);
    // Titel oben links: „Greetings from“ + großes FOGWICK im 80er-Sonnenuntergang
    const big = Math.round(Math.min(W * 0.11, H * 0.13, 64 * s)), small = Math.round(big * 0.36), tx = b + Math.round(big * 0.3), ty = b + Math.round(big * 0.25);
    const bw = Math.round(big * 4.6), bh = Math.round(big * 1.55);
    x.fillStyle = 'rgba(242,228,194,.93)'; x.fillRect(b, b, bw + Math.round(big * 0.4), bh + Math.round(big * 0.2)); x.fillStyle = '#8a5a2c'; x.fillRect(b, b + bh + Math.round(big * 0.2), bw + Math.round(big * 0.4), u); x.fillRect(b + bw + Math.round(big * 0.4), b, u, bh + Math.round(big * 0.2));
    x.textBaseline = 'top'; x.font = '600 ' + small + 'px Px, monospace'; x.fillStyle = '#7a3a1c'; x.fillText('Greetings from', tx, ty);
    x.font = '700 ' + big + 'px Px, monospace'; const gy = ty + Math.round(small * 1.15), g = x.createLinearGradient(0, gy, 0, gy + big);
    g.addColorStop(0, '#ffd24a'); g.addColorStop(0.45, '#ff8a3a'); g.addColorStop(0.75, '#e8406a'); g.addColorStop(1, '#8a2a7a');
    for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [3, 3], [2, 3], [3, 2]]) { x.fillStyle = '#2a1408'; x.fillText('FOGWICK', tx + dx * u, gy + dy * u); }
    x.fillStyle = g; x.fillText('FOGWICK', tx, gy);
    // Briefmarke oben rechts mit gezacktem Rand, kleiner Sternwarte im Nebel, „1985“
    const sw = Math.round(big * 1.05), sh = Math.round(big * 1.25), sx = W - b - sw - Math.round(big * 0.25), sy = b + Math.round(big * 0.2);
    x.fillStyle = '#fbf3de'; x.fillRect(sx, sy, sw, sh); x.fillStyle = '#f2e4c2'; const z = Math.max(2, Math.round(sw / 10)); for (let i = 0; i < sw; i += z * 2) { x.fillRect(sx + i, sy - 1, z, z * 0.6 | 0 || 1); x.fillRect(sx + i, sy + sh - (z * 0.6 | 0 || 1) + 1, z, z * 0.6 | 0 || 1); } for (let j = 0; j < sh; j += z * 2) { x.fillRect(sx - 1, sy + j, z * 0.6 | 0 || 1, z); x.fillRect(sx + sw - (z * 0.6 | 0 || 1) + 1, sy + j, z * 0.6 | 0 || 1, z); }
    const ix = sx + z, iy = sy + z, iw = sw - 2 * z, ih = sh - 2 * z - Math.round(small * 0.9), sky = x.createLinearGradient(0, iy, 0, iy + ih); sky.addColorStop(0, '#3a4a8a'); sky.addColorStop(0.6, '#c86a8a'); sky.addColorStop(1, '#f4b070'); x.fillStyle = sky; x.fillRect(ix, iy, iw, ih);
    x.fillStyle = '#2a2a40'; x.beginPath(); x.moveTo(ix, iy + ih); x.lineTo(ix + iw * 0.35, iy + ih * 0.55); x.lineTo(ix + iw * 0.6, iy + ih * 0.7); x.lineTo(ix + iw, iy + ih * 0.5); x.lineTo(ix + iw, iy + ih); x.fill();
    x.fillStyle = '#1c1c2c'; const ox = Math.round(ix + iw * 0.33), oy = Math.round(iy + ih * 0.55), orr = Math.max(2, Math.round(iw * 0.11)); x.beginPath(); x.arc(ox, oy, orr, Math.PI, 0); x.fill(); x.fillRect(ox - orr, oy, orr * 2, orr);
    x.fillStyle = 'rgba(240,244,250,.75)'; x.fillRect(ix, Math.round(iy + ih * 0.78), iw, Math.max(2, Math.round(ih * 0.1))); x.fillStyle = '#fff6c0'; x.fillRect(Math.round(ix + iw * 0.75), Math.round(iy + ih * 0.18), Math.max(1, u), Math.max(1, u));
    x.font = '600 ' + Math.round(small * 0.8) + 'px Px, monospace'; x.fillStyle = '#7a3a1c'; x.textAlign = 'center'; x.fillText('10 G', sx + sw / 2, iy + ih + Math.round(small * 0.12)); x.textAlign = 'left';
    // Poststempel (Wellenlinien) über der Marke
    x.strokeStyle = 'rgba(60,40,90,.55)'; x.lineWidth = Math.max(1, u); const pr = Math.round(sw * 0.42), pcx = sx - Math.round(pr * 0.75), pcy = sy + sh - Math.round(pr * 0.25);
    x.beginPath(); x.arc(pcx, pcy, pr, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.arc(pcx, pcy, pr * 0.78, 0, Math.PI * 2); x.stroke();
    x.font = '600 ' + Math.max(7, Math.round(pr * 0.34)) + 'px Px, monospace'; x.fillStyle = 'rgba(60,40,90,.6)'; x.textAlign = 'center'; x.fillText('FOGWICK', pcx, pcy - Math.round(pr * 0.3)); x.fillText(sub || '1985', pcx, pcy + Math.round(pr * 0.02)); x.textAlign = 'left';
    for (let k = 0; k < 3; k++) { x.beginPath(); for (let i = 0; i <= 24; i++) { const X = pcx + pr + i * (pr * 0.09), Y = pcy - pr * 0.4 + k * pr * 0.38 + Math.sin(i * 0.8) * pr * 0.08; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); } x.stroke(); }
    x.restore();
  }

  window.MOMART = { grid, flip, tint, duck, duckFein, snowman, snowPatch, puff, newsIcon, engraving, postcard };
})();
