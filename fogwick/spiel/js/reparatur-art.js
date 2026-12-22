// Fogwick – REPARATUR-ART v3 (22.12.2026): Grafik des Reparatur-Moduls im Stil des Spiels.
//  A) Arbeiter aus dem echten Figuren-Baukasten (PEOPLEART.make): gleiche Größe, gleicher Umriss, gleiches Licht wie die Bewohner.
//     Warnweste mit Reflexstreifen, Helm, Werkzeug als Bewegung (4 Bilder je Richtung): Leiter, Säge, Besen, Schaufel, Farbrolle, Kabel.
//     Das Werkzeug wird wie bei aktivitaet-art.js Punkt für Punkt ins Figuren-Bild gemalt (Farbe, Normale, Glanz, Leuchten) – Licht, Nacht
//     und Lampen wirken wie bei jeder Figur. In der Nahansicht gibt es dieselben Bilder doppelt so fein (PEOPLEART.hires wird umhüllt).
//  B) Schäden und Baustellen-Dinge als 3D-Punktmodelle (WART.K2.def wie Gebäude): Ast, Müll, Schlagloch, Rohrbruch (sprudelt), Schmiererei
//     (liegt auf der echten Hauswand), Hütchen, Warndreieck, Bake, Werkzeugkiste. Normal + HD, beleuchtet wie die Lieferwagen.
//  C) Info-Plaketten (s_*) im Stil der Spiel-Oberfläche: Pergament, Holzrand, Farbring = Zustand.
// Der Dienst-Wagen mit Rundumlicht und die Gebäude stehen in art-dienste.js. Keine System-Emojis, keine echten Marken.
(function (root) {
  'use strict';
  const hsh = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const LC = {}, lin = h => LC[h] || (LC[h] = [1, 3, 5].map(i => Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2)));

  // =====================================================================================================================
  // C) Plaketten (Leinwand, 17×21): Pergament mit Holzrand wie die Fenster des Spiels, Farbring = Zustand
  // =====================================================================================================================
  const PAL = { k: '#3a1e0a', K: '#1e1410', w: '#fff6dc', W: '#e6cf9a', y: '#f6d24a', Y: '#d99a14', o: '#f08a2a', O: '#a8540e', r: '#d8402a', R: '#8e2a1c', g: '#5aa040', G: '#2e6428', l: '#8cc860',
    n: '#a06a34', N: '#6e4420', s: '#9a9aa2', S: '#5c5c68', m: '#d0d4da', b: '#3f7ac0', B: '#27508a', c: '#a8d8f0', a: '#55565e', A: '#26262e', p: '#e86a9a', P: '#a83a6a', e: '#3a3a44', E: '#62626e' };
  // Bildchen 9×9, je mit Licht- und Schattenton
  const IMG = {
    birne: ['...kkk...', '..ksssk..', '.kswsSSk.', '.ksskSSk.', '.kskSsSk.', '..kSSSk..', '...kmk...', '...kSk...', '....k....'],
    ast: ['.gg......', 'glgg.gg..', '.ggnkglg.', '..knNk...', '...kNnk..', '.gg.kNnk.', 'glgg.kNnk', '.gg...kNk', '.......k.'],
    sack: ['...k.k...', '...kyk...', '...kkk...', '..kEeek..', '.kEeeeek.', '.keEeeek.', '.keeeeAk.', '.keeeAAk.', '..kkkkk..'],
    blitz: ['.....kkk.', '....kyyk.', '...kyyk..', '..kyykkk.', '.kyyyyyk.', '.kkkyYk..', '...kYk...', '..kYk....', '..kk.....'],
    tropfen: ['....k....', '...kck...', '...kbk...', '..kcbbk..', '.kcbbbBk.', '.kcbbbBk.', '.kbbbBBk.', '..kBBBk..', '...kkk...'],
    loch: ['.........', '..ssssss.', '.saaaaaas', 'saaAAAaas', 'saAKKKAas', 'saaAAAaas', '.saaaaaas', '..ssssss.', '.........'],
    spray: ['.p.p.....', '..p..kk..', '.p..kmmk.', '....kSSk.', '...kppppk', '...kpwppk', '...kppPPk', '...kpPPPk', '....kkkk.'],
    wagen: ['......y..', '.....kYk.', 'kkkkkkkk.', 'koooOkcck', 'koooOkcck', 'kwwwwkook', 'kOOOOOOOk', '.kAk..kAk', '..k....k.'],
    schluessel: ['.....kk..', '....kmSk.', '....km.k.', '...kmmmk.', '..kmmSk..', '.kmmSk...', 'kmmSk....', 'kmSk.....', '.kk......'],
  };
  const RING = { gelb: ['#f6c232', '#b8860c'], blau: ['#5a94e0', '#2a569e'], gruen: ['#62b84e', '#2e7a28'], orange: ['#f08a2a', '#a04e10'] };
  let mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const CC = new Map();
  function pict(id) { const k = 'p' + id; if (CC.has(k)) return CC.get(k); const rows = IMG[id] || IMG.schluessel, c = mkCanvas(9, 9), x = c.getContext('2d'); rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const col = PAL[r[i]]; if (!col) continue; x.fillStyle = col; x.fillRect(i, j, 1, 1); } }); CC.set(k, c); return c; }
  const SW = 17, SH = 21;
  function schild(id, ring) {
    const k = 's' + id + ring; if (CC.has(k)) return CC.get(k); const rc = RING[ring] || RING.gelb, c = mkCanvas(SW, SH), x = c.getContext('2d'), R = (X, Y, w, h, col) => { x.fillStyle = col; x.fillRect(X, Y, w, h); };
    R(2, 0, 13, 17, '#3a1e0a'); R(1, 1, 15, 15, '#3a1e0a'); R(0, 2, 17, 13, '#3a1e0a');                 // dunkler Umriss (runde Ecken)
    R(2, 1, 13, 15, '#8a5228'); R(1, 2, 15, 13, '#8a5228');                                              // Holzrand
    R(2, 1, 12, 1, '#b9783c'); R(1, 2, 1, 12, '#b9783c'); R(3, 15, 12, 1, '#5a3010'); R(15, 3, 1, 12, '#5a3010');   // Licht oben/links, Schatten unten/rechts
    R(3, 2, 11, 13, rc[0]); R(2, 3, 13, 11, rc[0]); R(4, 14, 10, 1, rc[1]); R(14, 4, 1, 10, rc[1]);     // Farbring = Zustand
    R(4, 3, 9, 11, '#f7e8c4'); R(3, 4, 11, 9, '#f7e8c4'); R(4, 3, 9, 1, '#fff6dc'); R(4, 13, 9, 1, '#e6cf9a');   // Pergament
    R(6, 17, 5, 1, '#3a1e0a'); R(7, 18, 3, 1, '#3a1e0a'); R(8, 19, 1, 1, '#3a1e0a'); R(7, 16, 3, 2, '#8a5228'); R(8, 18, 1, 1, '#8a5228');   // Spitze
    x.drawImage(pict(id), 4, 4); CC.set(k, c); return c;
  }

  // =====================================================================================================================
  // A) Arbeiter
  // =====================================================================================================================
  const WV = [[1, 0], [0, 1], [0, -1], [-1, 0]], scr = (wx, wy) => [wx - wy, (wx + wy) / 2];
  const FW = WV.map(v => scr(v[0], v[1])), SD = WV.map(v => scr(-v[1], v[0]));      // vorwärts / seitwärts am Boden (Bildpunkte je Schritt)
  const N_UP = [0, 0.15, 0.99], N_FR = [0, 0.75, 0.66], N_SIDE = [0.6, 0.5, 0.62];
  // Aussehen je Dienst (drei Leute je Dienst, damit nicht immer derselbe kommt). Weste/Helm in Dienstfarbe.
  const LOOKS = {
    bauhof: [
      { body: 'normal', skin: 's2', hair: { style: 'kurz', color: 'braun' }, face: 'oval:stoppeln', top: 'tshirt:orange', bottom: 'latzhose:jeans', jacket: 'weste:orange', head: 'kappe:gelb:gelb', shoes: 'stiefel:schwarz', age: 38, sex: 'm' },
      { body: 'stout', skin: 's4', hair: { style: 'kurz', color: 'schwarz' }, face: 'rund:schnauzer', top: 'tshirt:orange', bottom: 'jeans:jeans', jacket: 'weste:orange', head: 'kappe:gelb:gelb', shoes: 'stiefel:schwarz', age: 47, sex: 'm' },
      { body: 'slim', skin: 's1', hair: { style: 'pferdeschwanz', color: 'blond' }, face: 'oval:sommersprossen', top: 'tshirt:orange', bottom: 'latzhose:jeans', jacket: 'weste:orange', head: 'kappe:gelb:gelb', shoes: 'stiefel:schwarz', age: 27, sex: 'f' }],
    handwerk: [
      { body: 'normal', skin: 's3', hair: { style: 'locken', color: 'dunkelbraun' }, face: 'oval', top: 'tshirt:weiss', bottom: 'latzhose:blau', head: 'kappe:weiss:blau', shoes: 'stiefel:schwarz', age: 33, sex: 'm' },
      { body: 'slim', skin: 's2', hair: { style: 'bob', color: 'rot' }, face: 'schmal:sommersprossen', top: 'polo:gelb', bottom: 'latzhose:blau', head: 'kappe:weiss:blau', shoes: 'stiefel:schwarz', age: 29, sex: 'f' },
      { body: 'round', skin: 's1', hair: { style: 'halbglatze', color: 'grau' }, face: 'rund:schnauzer', top: 'karohemd:blau', bottom: 'latzhose:blau', head: 'kappe:weiss:blau', shoes: 'stiefel:schwarz', glasses: 'rund', age: 56, sex: 'm' }],
    forst: [
      { body: 'stout', skin: 's2', hair: { style: 'kurz', color: 'rot' }, face: 'kantig:vollbart', top: 'karohemd:rot', bottom: 'jeans:jeans', head: 'kappe:orange:orange', shoes: 'stiefel:braun', age: 41, sex: 'm' },
      { body: 'normal', skin: 's3', hair: { style: 'kurz', color: 'schwarz' }, face: 'oval:stoppeln', top: 'karohemd:gruen', bottom: 'jeans:jeans', head: 'kappe:orange:orange', shoes: 'stiefel:braun', age: 30, sex: 'm' }],
    feuerwehr: [
      { body: 'normal', skin: 's2', hair: { style: 'kurz', color: 'dunkelbraun' }, face: 'kantig', top: 'tshirt:navy', bottom: 'stoffhose:navy', jacket: 'uniform:navy', head: 'kappe:rot:rot', shoes: 'stiefel:schwarz', age: 35, sex: 'm' },
      { body: 'slim', skin: 's4', hair: { style: 'kurz', color: 'schwarz' }, face: 'oval', top: 'tshirt:navy', bottom: 'stoffhose:navy', jacket: 'uniform:navy', head: 'kappe:rot:rot', shoes: 'stiefel:schwarz', age: 28, sex: 'f' }],
  };
  const WESTE = lin('#e07a2c'), UNI = lin('#22305a'), REFLEX = lin('#f4f0c0');
  const PA = () => root.PEOPLEART;

  // ---------- Bild-Werkzeug (Figuren-Format: alb/nrm/emi linear, a, spec; k = Feinheit 1 normal / 2 Nahansicht) ----------
  function canvas(base, k, L, T, Rr, B) { L *= k; T *= k; Rr *= k; B *= k; const w = base.w + L + Rr, h = base.h + T + B, n = w * h; return { w, h, ax: base.ax + L, ay: base.ay + T, k, alb: new Float32Array(n * 3), nrm: new Float32Array(n * 3), emi: new Float32Array(n * 3), a: new Float32Array(n), spec: new Float32Array(n) }; }
  function blit(s, base, dx, dy) { const ox = s.ax - base.ax + Math.round(dx * s.k), oy = s.ay - base.ay + Math.round(dy * s.k);
    for (let y = 0; y < base.h; y++) { const ty = y + oy; if (ty < 0 || ty >= s.h) continue; for (let x = 0; x < base.w; x++) { const i = y * base.w + x, a = base.a[i]; if (a <= 0.02) continue; const tx = x + ox; if (tx < 0 || tx >= s.w) continue; const o = ty * s.w + tx, i3 = i * 3, o3 = o * 3;
      s.alb[o3] = base.alb[i3]; s.alb[o3 + 1] = base.alb[i3 + 1]; s.alb[o3 + 2] = base.alb[i3 + 2]; s.nrm[o3] = base.nrm[i3]; s.nrm[o3 + 1] = base.nrm[i3 + 1]; s.nrm[o3 + 2] = base.nrm[i3 + 2]; s.emi[o3] = base.emi[i3]; s.emi[o3 + 1] = base.emi[i3 + 1]; s.emi[o3 + 2] = base.emi[i3 + 2]; s.a[o] = a; s.spec[o] = base.spec[i]; } } }
  // ein feiner Bildpunkt (X, Y in Bild-Koordinaten); o: { n Normale, e Leuchten, sp Glanz, u = nur wo noch nichts ist (dahinter), al Deckkraft }
  function dot(s, X, Y, col, o) { if (X < 0 || Y < 0 || X >= s.w || Y >= s.h) return; const i = Y * s.w + X; o = o || {}; if (o.u && s.a[i] > 0.5) return;
    const c = typeof col === 'string' ? lin(col) : col, n = o.n || N_FR, al = o.al == null ? 1 : o.al, i3 = i * 3;
    if (al < 1 && s.a[i] > 0) { for (let q = 0; q < 3; q++) s.alb[i3 + q] = s.alb[i3 + q] * (1 - al) + c[q] * al; return; }
    s.alb[i3] = c[0]; s.alb[i3 + 1] = c[1]; s.alb[i3 + 2] = c[2]; s.nrm[i3] = n[0]; s.nrm[i3 + 1] = n[1]; s.nrm[i3 + 2] = n[2]; const e = o.e; s.emi[i3] = e ? e[0] : 0; s.emi[i3 + 1] = e ? e[1] : 0; s.emi[i3 + 2] = e ? e[2] : 0; s.a[i] = al; s.spec[i] = o.sp || 0.08; }
  // Punkt / Strich / Rechteck in Figuren-Maß (1 = ein Bildpunkt der normalen Figur, Ursprung = Füße, y nach unten); t = Dicke
  function pt(s, x, y, col, o, t) { const k = s.k, n = Math.max(1, Math.round((t || 1) * k)), X0 = Math.round(s.ax + x * k - (n - 1) / 2), Y0 = Math.round(s.ay + y * k - (n - 1) / 2); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) dot(s, X0 + i, Y0 + j, col, o); }
  function seg(s, x0, y0, x1, y1, col, o, t) { const k = s.k, n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * k * 1.3)); for (let q = 0; q <= n; q++) { const f = q / n; pt(s, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, typeof col === 'function' ? col(f) : col, o, t); } }
  function box(s, x, y, w, h, col, o) { const k = s.k, X0 = Math.round(s.ax + x * k), Y0 = Math.round(s.ay + y * k), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) dot(s, X0 + i, Y0 + j, typeof col === 'function' ? col(i / W, j / H) : col, o); }
  // Reflexstreifen: auf den Westen-Punkten (Farbe der Weste) ein heller Streifen quer, in der Nahansicht dazu zwei Träger
  function streifen(s, vest) { const n = s.w * s.h; let r0 = 1e9, r1 = -1; const is = i => { if (s.a[i] < 0.5) return false; const r = s.alb[i * 3], g = s.alb[i * 3 + 1], b = s.alb[i * 3 + 2], l = Math.hypot(r, g, b) || 1e-6, d = (r * vest[0] + g * vest[1] + b * vest[2]) / (l * Math.hypot(vest[0], vest[1], vest[2])); return d > 0.985 && l > 0.12; };
    for (let i = 0; i < n; i++) if (is(i)) { const y = (i / s.w) | 0; if (y < r0) r0 = y; if (y > r1) r1 = y; } if (r1 < 0) return;
    const k = s.k, row = r0 + Math.max(1, Math.round((r1 - r0) * 0.62));
    for (let j = 0; j < k; j++) { const y = Math.min(r1, row + j); for (let x = 0; x < s.w; x++) { const i = y * s.w + x; if (!is(i)) continue; const i3 = i * 3; s.alb[i3] = REFLEX[0]; s.alb[i3 + 1] = REFLEX[1]; s.alb[i3 + 2] = REFLEX[2]; s.emi[i3] = 0.05; s.emi[i3 + 1] = 0.05; s.emi[i3 + 2] = 0.03; s.spec[i] = 0.7; } if (k === 1) break; } }

  // ---------- Werkzeug-Bewegungen: je Einsatz 4 Bilder. pose(ph) → [Grundbild, Laufbild-Nr, dx, dy]; malen(s, d, ph, P) ----------
  const C_HOLZ = '#b88a52', C_HOLZD = '#7c5a30', C_STAHL = '#c4ccd4', C_STAHLD = '#7a848e', C_GELB = '#f0c82c', C_ZINK = '#aab4ba', C_KABEL = '#26262e', C_ERDE = '#6a4a30', C_STAUB = '#d8c8a0';
  const TOOLS = {
    // Besen: kehrt in weitem Bogen hin und her, kleine Staubwolke
    besen: { box: [8, 2, 8, 2], dirs: [0, 1], pose: ph => [ph & 1 ? 'walk' : 'idle', ph === 1 ? 0 : 2, 0, 0],
      draw(s, d, ph, P) { const sw = [-2.2, 0, 2.2, 0][ph], f = 3.4 + (ph & 1 ? 0.5 : 0), h0 = P(0.9, sw * 0.25, 5), hd = P(f, sw, 0.5), o = d > 1 ? { u: 1 } : null;
        seg(s, h0[0], h0[1], hd[0], hd[1], C_HOLZ, o); const a = P(f, sw - 1.3, 0.6), b = P(f, sw + 1.3, 0.6); seg(s, a[0], a[1], b[0], b[1], C_HOLZD, o); seg(s, a[0], a[1] + 1, b[0], b[1] + 1, i => i * 5 % 2 < 1 ? C_GELB : '#c89a18', Object.assign({ n: N_UP }, o));
        if (ph & 1) { const q = P(f + 1.4, sw * 1.4, 0.4); pt(s, q[0], q[1], C_STAUB, { al: 0.55, u: 1, n: N_UP }); pt(s, q[0] + (sw > 0 ? 1 : -1), q[1] - 1, C_STAUB, { al: 0.35, u: 1, n: N_UP }); } } },
    // Schaufel: einstechen, anheben, zur Seite werfen, zurück
    schaufel: { box: [8, 3, 8, 2], dirs: [0, 1], pose: ph => [ph === 2 ? 'talk' : 'idle', 0, 0, ph === 0 ? 1 : 0],
      draw(s, d, ph, P) { const o = d > 1 ? { u: 1 } : null, bl = [P(3.3, 0.2, 0.2), P(3, 0.4, 2), P(1.8, 2.6, 5.4), P(2.8, 1.2, 2.6)][ph], h0 = [P(0.8, -0.4, 5.4), P(0.6, -0.4, 5.8), P(0.2, 0.4, 7.4), P(0.6, 0, 6)][ph];
        seg(s, h0[0], h0[1], bl[0], bl[1], C_HOLZ, o); box(s, bl[0] - 1, bl[1] - 0.5, 2, 1.6, (i, j) => j < 0.5 ? C_STAHL : C_STAHLD, Object.assign({ sp: 0.8, n: N_UP }, o));
        if (ph === 1) pt(s, bl[0], bl[1] - 1, C_ERDE, o); if (ph === 2) { const a = P(2.6, 3.8, 4.4), b = P(3.2, 4.8, 2.8); pt(s, a[0], a[1], C_ERDE, { u: 1 }); pt(s, b[0], b[1], C_ERDE, { u: 1, al: 0.8 }); }
        const hp = P(3.6, 1.6, 0.3); pt(s, hp[0], hp[1], C_ERDE, { u: 1, n: N_UP }); pt(s, hp[0] + 1, hp[1], '#4e3622', { u: 1, n: N_UP }); pt(s, hp[0] + 0.5, hp[1] - 1, C_ERDE, { u: 1, n: N_UP }); } },
    // Bügelsäge am Ast: vor und zurück, Späne fliegen
    saege: { box: [8, 2, 8, 2], dirs: [0, 1], pose: ph => ['idle', 0, 0, ph & 1 ? 1 : 0],
      draw(s, d, ph, P) { const o = d > 1 ? { u: 1 } : null, sl = [0, 0.9, 0, -0.9][ph], a = P(1.6 + sl, 0.3, 2.4), b = P(5.2 + sl, 0.3, 2.4), bow = '#e8822a';
        seg(s, a[0], a[1], b[0], b[1], C_STAHL, Object.assign({ sp: 0.9 }, o)); seg(s, a[0], a[1] - 1.6, b[0], b[1] - 1.6, bow, o); pt(s, b[0], b[1] - 0.8, bow, o); pt(s, a[0], a[1] - 0.8, bow, o);
        const h = P(0.9, 0, 4.6); seg(s, h[0], h[1], a[0], a[1] - 1.2, bow, o);
        if (ph & 1) { const q = P(3.4, 0.3, 1.2); pt(s, q[0], q[1], '#ecd9a6', { u: 1 }); pt(s, q[0] + (ph === 1 ? 1 : -1), q[1] + 1, '#ecd9a6', { u: 1, al: 0.7 }); pt(s, q[0] - (ph === 1 ? 1 : -1), q[1] + 1.6, '#d8c08a', { u: 1, al: 0.6 }); } } },
    // Leiter an der Laterne: steht oben, schraubt die Birne ein (Hand hoch, Birne blitzt auf)
    leiter: { box: [6, 18, 10, 2], dirs: [2, 3], pose: ph => [ph === 1 || ph === 2 ? 'talk' : 'idle', 0, 0, 0], up: 5, fwd: 1.2,
      draw(s, d, ph, P) { const u = { u: 1, sp: 0.5 }; for (const sd of [-1.7, 1.7]) { const a = P(0.2, sd, 0), b = P(3.4, sd, 23); seg(s, a[0], a[1], b[0], b[1], sd < 0 ? C_ZINK : '#8e989e', u); }
        for (let z = 1.6; z < 22.5; z += 2.2) { const f = 0.2 + 3.2 * z / 23, a = P(f, -1.7, z), b = P(f, 1.7, z); seg(s, a[0], a[1], b[0], b[1], '#c8d0d6', u); }
        const tb = P(-1.6, 3.4, 0); box(s, tb[0] - 1.5, tb[1] - 2, 3, 2, (i, j) => j < 0.5 ? '#e05a40' : '#b83222', { sp: 0.4 }); pt(s, tb[0], tb[1] - 2.6, C_STAHLD);
        if (ph === 2) { const g = P(3.4, 0, 24.4); pt(s, g[0], g[1], '#fff6c0', { e: [3.2, 2.6, 1.2], u: 1 }); pt(s, g[0] + 1, g[1] - 1, '#fff0a0', { e: [1.6, 1.3, 0.6], u: 1, al: 0.8 }); pt(s, g[0] - 1, g[1] - 1, '#fff0a0', { e: [1.6, 1.3, 0.6], u: 1, al: 0.8 }); }
        else if (ph === 1) { const g = P(3.4, 0, 23.8); pt(s, g[0], g[1], '#f4f0e4', { u: 1, sp: 0.9 }); } } },
    // Farbrolle an der Stange: streicht die Wand in langen Zügen, Eimer daneben
    rolle: { box: [8, 6, 8, 2], dirs: [2, 3], pose: ph => [ph === 1 || ph === 2 ? 'talk' : 'idle', 0, 0, 0],
      draw(s, d, ph, P) { const u = { u: 1 }, z = [6.2, 8.6, 10.6, 8.2][ph], sdv = [-1.6, -0.6, 0.6, 1.6][ph], h = P(0.8, sdv * 0.3, 5.2), r = P(2.6, sdv, z);
        seg(s, h[0], h[1], r[0], r[1], C_ZINK, u); box(s, r[0] - 1, r[1] - 1, 2.4, 1.2, (i, j) => j < 0.5 ? '#fbf6e6' : '#e2d8bc', { u: 1, sp: 0.2 });
        const e = P(0.2, 3, 0); box(s, e[0] - 1, e[1] - 2, 2.4, 2, (i, j) => j < 0.34 ? '#f4eedc' : (i < 0.4 ? '#c8ccd2' : '#9aa2aa'), { sp: 0.6 }); pt(s, e[0] + 1.6, e[1], '#f4eedc', { u: 1, n: N_UP, al: 0.8 }); } },
    // Kabel: zieht Leitung von der Trommel, prüft mit dem Messgerät (kleiner Funke)
    kabel: { box: [9, 2, 9, 2], dirs: [0, 1], pose: ph => [ph === 1 || ph === 2 ? 'talk' : 'idle', 0, 0, 0],
      draw(s, d, ph, P) { const o = d > 1 ? { u: 1 } : null, t = P(-0.6, 3.6, 0), pull = [0, 0.8, 1.4, 0.6][ph], h = P(1 + pull * 0.4, 0.6, 4.6 + pull * 0.5), far = P(5.6, -0.6, 0.3);
        box(s, t[0] - 2, t[1] - 3.6, 1, 3.6, C_HOLZD, { n: N_SIDE }); box(s, t[0] + 1.4, t[1] - 3.6, 1, 3.6, C_HOLZ, { n: N_SIDE }); box(s, t[0] - 1, t[1] - 3, 2.4, 2.6, (i, j) => (Math.floor(j * 5 + ph) % 2) ? '#34343e' : C_KABEL, { sp: 0.3 }); pt(s, t[0] + 1.9, t[1] - 1.8, C_STAHLD);
        const mid = [(t[0] + h[0]) / 2, Math.max(t[1], h[1]) - 1.6 + pull]; seg(s, t[0] + 0.4, t[1] - 3, mid[0], mid[1], C_KABEL, { u: 1 }); seg(s, mid[0], mid[1], h[0], h[1], C_KABEL, o);
        const m2 = [(h[0] + far[0]) / 2, far[1] - 0.4 - (1.4 - pull)]; seg(s, h[0], h[1], m2[0], m2[1], C_KABEL, o); seg(s, m2[0], m2[1], far[0], far[1], C_KABEL, { u: 1 });
        box(s, far[0] - 0.5, far[1] - 1.6, 1.6, 1.6, (i, j) => j < 0.4 ? C_GELB : '#c89a18', { u: 1, sp: 0.4 });
        if (ph === 2) { pt(s, far[0] + 0.4, far[1] - 2.6, '#e8fbff', { e: [1.4, 2.6, 3.2], u: 1 }); pt(s, far[0] + 1.4, far[1] - 3.4, '#bfefff', { e: [0.6, 1.2, 1.6], u: 1, al: 0.8 }); pt(s, far[0] - 0.6, far[1] - 3.4, '#bfefff', { e: [0.6, 1.2, 1.6], u: 1, al: 0.8 }); } } },
  };
  // ein Arbeits-Bild zusammensetzen: base(anim, dir, frame) liefert das Grundbild in der Feinheit k
  function compose(base, look, tool, d, ph, k) { const T = TOOLS[tool], po = T.pose(ph), b = base(po[0], d, po[1]); if (!b || !b.alb) return b;
    const s = canvas(b, k, T.box[0], T.box[1], T.box[2], T.box[3]), P = (f, sd, z) => [FW[d][0] * f + SD[d][0] * sd, FW[d][1] * f + SD[d][1] * sd - z];
    let ox = po[2], oy = po[3]; if (T.up) { const q = P(T.fwd || 0, 0, T.up); ox += q[0]; oy += q[1]; }
    if (T.up) T.draw(s, d, ph, P);                // Leiter zuerst (die Figur steht davor)
    blit(s, b, ox, oy); kleid(s, look);
    if (!T.up) T.draw(s, d, ph, P); return s; }
  const kleid = (s, look) => { const j = look.jacket || ''; if (/^weste/.test(j)) streifen(s, WESTE); else if (/^uniform/.test(j)) streifen(s, UNI); };
  const plain = (b, look, k) => { if (!b || !b.alb) return b; const s = canvas(b, k, 0, 0, 0, 0); blit(s, b, 0, 0); kleid(s, look); return s; };

  // ---------- Figur eines Arbeiters: gleiches Format wie PEOPLEART.make (get(anim, dir, frame)) ----------
  const FIGS = new Map();
  function figur(dienst, n, tool) {
    const L = LOOKS[dienst] || LOOKS.bauhof, li = ((n | 0) % L.length + L.length) % L.length, key = 'REP:' + dienst + li + ':' + (tool || '-'); let f = FIGS.get(key); if (f) return f;
    const A = PA(); if (!A || !A.make) return null; const look = Object.assign({}, L[li]), base = A.make(look); if (!base || typeof base.get !== 'function') return null;
    Object.defineProperty(look, '__rep', { value: { dienst, li, tool: tool || null }, enumerable: false });
    const SP = new Map(), T = tool && TOOLS[tool];
    f = { look, key, w: base.w, h: base.h, ax: base.ax, ay: base.ay, frames: 4, norm: base.norm, tool: tool || null, dirs: T ? T.dirs : [0, 1, 2, 3],
      get(anim, dir, frame) { if (typeof anim === 'number') { frame = anim; anim = 'walk'; } dir = (dir | 0) & 3; frame = ((frame | 0) % 4 + 4) % 4; const work = T && anim !== 'walk', sk = (work ? 'W' : anim === 'walk' ? 'w' : anim[0]) + (work || anim === 'walk' ? frame : 0) + dir; let s = SP.get(sk); if (s) return s;
        try { s = work ? compose((a, d, fr) => base.get(a, d, fr), look, tool, dir, frame, 1) : plain(base.get(anim, dir, frame), look, 1); } catch (e) { s = base.get(anim === 'walk' ? frame : anim, dir, frame); }
        if (s && s.alb) s._nk = [f, work ? 'idle' : anim, dir, frame]; SP.set(sk, s); return s; } };
    FIGS.set(key, f); return f;
  }
  // Nahansicht: nahdetail.js ruft PEOPLEART.hires(look, anim, dir, frame, K) – für Arbeiter dasselbe Bild doppelt so fein MIT Werkzeug
  function hookHires() { const A = PA(); if (!A || !A.hires || A.hires._rep) return !!(A && A.hires && A.hires._rep); const h0 = A.hires;
    const h = function (look, anim, dir, frame, K, hi) { const r = look && look.__rep; if (!r || hi) return h0.apply(this, arguments);
      const k = Math.max(1, Math.round((K || 2) / (A.FIG || 1))), T = r.tool && TOOLS[r.tool], b = (a, d, fr) => h0.call(A, look, a, d, fr, K);
      return T && anim !== 'walk' ? compose(b, look, r.tool, (dir | 0) & 3, ((frame | 0) % 4 + 4) % 4, k) : plain(b(anim, dir, frame), look, k); };
    h._rep = 1; A.hires = h; return true; }

  // =====================================================================================================================
  // B) Schäden und Baustellen-Dinge als Punktmodelle (Normal + HD)
  // =====================================================================================================================
  const TAGS = ['RAD', 'BMX', '85', 'ZAP'];
  function modelle() {
    const K = root.WART && root.WART.K2, D = root.ARTDIENSTE; if (!K || !K.hd || !D || (root.WART.has && root.WART.has('rep_ast'))) return !!(K && D);
    const { def, P, C, E, mulc, mixc, hash, fbm } = K, HD = K.hd, { F, pic, cone, barrier, pile } = D, L = K.lin, CX = 8, CY = 8;
    const gpt = (m, X, Y, c, o2) => { const o = m.reset(); o.c = c; o.noH = true; o.bias = 0.2; if (o2) Object.assign(o, o2); m.put(X, Y, 0.34, 0, 0, 1); };   // ein Punkt am Boden
    // ---- Ast quer über der Straße: v Bit 0 = liegt entlang Y, Bit 1 = andere Form, Bit 2 = Herbstlaub ----
    def('rep_ast', 1, 1, 34, (m, v) => { const ay = v & 1, alt = (v >> 1) & 1, herbst = (v >> 2) & 1, W = (a, b, z) => ay ? [CX + b, CY + a, z] : [CX + a, CY + b, z];
      const lc = herbst ? [L('#c8641e'), L('#e0a02c'), L('#9a4a1c'), L('#e8c84a')] : [P.laub, P.laub2, P.laubH, L('#2f6428')], bark = (o, t, k) => { o.c = mulc(mixc(C.bark, C.wood2, 0.45), 0.8 + hash(Math.floor(t * 3), Math.floor(k * 14), 41 + v) * 0.5); o.sp = 0.05; };
      const leaf = (p, r, sd) => m.ell(p[0], p[1], p[2], r, r, r * 0.8, (o, t, pp, X, Y, Z) => { const n = hash(Math.floor(X * 2), Math.floor(Y * 2 + Z * 2), sd); o.c = mulc(lc[n > 0.86 ? 2 : n > 0.5 ? 1 : n > 0.12 ? 0 : 3], 0.75 + n * 0.45); o.dn = [(n - 0.5) * 0.9, (hash(Math.floor(Z * 2), Math.floor(X * 2), sd + 1) - 0.5) * 0.9, 0]; }, (t, p) => 0.8 + 0.2 * Math.sin(t * 4 + sd) * Math.sin(p * 3));
      const a = W(-6.6, alt ? 1 : -0.8, 0.9), b = W(6.4, alt ? -1.2 : 0.9, 1);
      // Schatten am Boden (dunkler Asphalt unter dem Ast)
      for (let t = 0; t <= 1; t += 0.03) for (const d of [-0.8, 0, 0.8]) { const p = W(-6.6 + 13 * t, (alt ? 1 - 2.2 * t : -0.8 + 1.7 * t) + d + 0.6, 0); const o = m.reset(); o.c = mulc(P.asphalt2, 0.62); o.noH = true; m.put(p[0], p[1], 0.32, 0, 0, 1); }
      m.rod(a, b, 0.95, bark); m.rod(W(-1.5, alt ? 0.6 : -0.2, 1), W(3.4, alt ? 3.6 : -3.4, 1.6), 0.6, bark);
      for (const [ta, tb, tz] of [[-4.4, -2.6, 0], [1.4, 2.4, 0], [4.6, -1.8, 0]]) { const p0 = W(ta, 0, 1.4), p1 = W(ta + 0.8, tb, 3 + tz); m.rod(p0, p1, 0.35, bark); leaf(p1, 1.9, 51 + ta); }
      leaf(W(6.6, alt ? -1.4 : 1.2, 1.6), 2.2, 57); leaf(W(4, alt ? 3.8 : -3.8, 1.8), 1.7, 58); leaf(W(-2.6, 1.4, 1.3), 1.3, 59);
      // helle Bruchstelle am dicken Ende
      for (let an = 0; an < 6.3; an += 0.5) for (const r of [0, 0.45, 0.85]) { const p = W(-6.7, (alt ? 1 : -0.8) + Math.cos(an) * r, 0.95 + Math.sin(an) * r); const o = m.reset(); o.c = r < 0.6 ? L('#e6cf9a') : L('#c9a86a'); o.bias = 0.2; ay ? m.put(p[0], p[1], p[2], 0, -1, 0.3) : m.put(p[0], p[1], p[2], -1, 0, 0.3); }
      // lose Blätter und Zweige ringsum
      for (let i = 0; i < 16; i++) { const p = W((hash(i, 3, 61 + v) - 0.5) * 14, (hash(i, 5, 62 + v) - 0.5) * 9, 0); gpt(m, p[0], p[1], mulc(lc[i % 4], 0.9)); if (HD.on() && i % 3 === 0) gpt(m, p[0] + 0.5, p[1], mulc(lc[(i + 1) % 4], 0.75)); } });
    // ---- Müll am Gehsteig: volle Säcke, Karton, Dose, Papier. v Bit 0 = andere Mischung, Bit 1 = umgekippte Tonne ----
    def('rep_muell', 1, 1, 30, (m, v) => { const alt = v & 1, bag = (x, y, r, col, sd) => { m.ell(x, y, r * 0.86, r, r * 0.92, r * 0.9, (o, t, p, X, Y, Z) => { const f = fbm(t * 2.2 + sd, p * 3, 71 + sd, 2); o.c = mulc(col, 0.72 + f * 0.6); o.sp = 0.55; o.sh = 26; o.dn = [(f - 0.5) * 0.9, (hash(Math.floor(t * 5), Math.floor(p * 6), sd) - 0.5) * 0.7, 0]; }, (t, p) => 0.9 + 0.1 * Math.sin(t * 5 + sd) * Math.sin(p * 4));
        m.ell(x, y, r * 1.78, r * 0.34, r * 0.34, r * 0.3, o => { o.c = mulc(col, 1.3); o.sp = 0.5; }); m.ell(x + 0.2, y + 0.1, r * 1.6, r * 0.2, r * 0.2, r * 0.16, o => { o.c = alt ? P.gelb : P.rot; }); };
      for (let Y = -4.4; Y <= 4.4; Y += 0.5) for (let X = -5; X <= 5; X += 0.5) { const q = (X / 5) ** 2 + (Y / 4.4) ** 2 + (fbm(X * 0.5, Y * 0.5, 73, 2) - 0.5) * 0.5; if (q < 0.78 && hash(Math.floor(X * 2), Math.floor(Y * 2), 74) > 0.25) gpt(m, CX + X, CY + Y, mulc(P.asphalt2, 0.72)); }   // Schmutzfleck
      bag(CX - 1.6, CY - 1, 1.9, L('#2c2e36'), 1); bag(CX + 1.7, CY - 0.4, 1.6, alt ? L('#2f4a36') : L('#33353d'), 2); bag(CX, CY + 1.6, 1.4, L('#3a3c46'), 3);
      if (v & 2) { m.tube([CX + 3.6, CY - 3.4, 1.4], [CX + 6.6, CY - 3, 1.4], 1.4, (o, t, k) => { o.c = mulc(P.blechD, 0.85 + (Math.floor(k * 6) % 2) * 0.18); o.sp = 0.45; }); K.disc(m, 'x', CX + 6.7, CY - 3, 1.4, 1.3, (o, d) => { o.c = d > 1 ? P.blech : mulc(P.schwarz, 1.4); }); }
      else m.box(CX + 2.8, CY + 1.4, 0, CX + 5.2, CY + 3.4, 1.6, (o, u, vv) => { o.c = mulc(P.holzH, 0.8 + (vv > 1.1 ? 0.2 : 0)); }, (o, u, vv) => { const e = u < 0.5 || vv < 0.5 || u > 1.9 || vv > 1.5; o.c = e ? mulc(P.holzH, 0.95) : mulc(P.braunD, 0.9); });   // offener Karton
      m.tube([CX - 3.8, CY + 2.6, 0.5], [CX - 2.8, CY + 3, 0.5], 0.45, o => { o.c = P.chrom; o.sp = 0.9; o.sh = 50; }); gpt(m, CX - 3.3, CY + 3.1, P.rot);                                        // Dose
      for (const [x, y] of [[-4.2, -2.4], [3.6, -2.8], [-1, 3.6], [4.6, 0.4]]) m.ell(CX + x, CY + y, 0.5, 0.5, 0.5, 0.45, o => { o.c = mulc(P.weiss, 0.9 + hash(Math.floor(x * 9), Math.floor(y * 7), 75) * 0.15); });   // Papierknäuel
      gpt(m, CX + 1.2, CY + 3.6, P.gelb); gpt(m, CX + 1.7, CY + 3.9, mulc(P.gelb, 0.75)); gpt(m, CX - 4.6, CY + 0.6, L('#9ad0e8')); });
    // ---- Schlagloch: aufgebrochener Asphalt, dunkle Mulde, Risse, Brocken. v Bit 0 = mit Pfütze ----
    def('rep_loch', 1, 1, 24, (m, v) => { const sd = 81 + (v & 1) * 7, edge = (X, Y) => (X / 4.6) ** 2 + (Y / 3.5) ** 2 + (fbm(X * 0.55 + sd, Y * 0.55, sd, 2) - 0.5) * 0.7;
      for (let Y = -5; Y <= 5; Y += 0.5) for (let X = -6.4; X <= 6.4; X += 0.5) { const q = edge(X, Y); if (q > 1.16) continue; const h = hash(Math.floor(X * 2), Math.floor(Y * 2), sd + 1);
        if (q > 0.86) { if (h > 0.2) gpt(m, CX + X, CY + Y, mulc(L('#74767e'), 0.85 + h * 0.35), { dn: [X * 0.06, Y * 0.06, 0] }); }                        // heller Bruchrand
        else if (q > 0.55) gpt(m, CX + X, CY + Y, mulc(L('#3a342e'), 0.8 + h * 0.4));                                                                       // Schotter im Hang
        else if ((v & 1) && q < 0.3) gpt(m, CX + X, CY + Y, mulc(L('#3c566a'), 0.9 + h * 0.2), { sp: 0.95, sh: 70, wet: 1 });                                // Pfütze
        else gpt(m, CX + X, CY + Y, mulc(L('#1b1a1c'), 0.8 + h * 0.5)); }
      for (const [an, len] of [[0.5, 4.2], [2.4, 3.6], [3.9, 4.4], [5.4, 3]]) for (let t = 0; t < len; t += 0.5) { const r = 4 + t, X = Math.cos(an + Math.sin(t) * 0.12) * r * 1.05, Y = Math.sin(an + Math.sin(t) * 0.12) * r * 0.8; gpt(m, CX + X, CY + Y, mulc(P.asphalt2, 0.5)); }   // Risse
      for (const [x, y, s] of [[-4.6, 2.6, 0.7], [4.4, -2.8, 0.6], [5.2, 2, 0.5], [-3, -3.6, 0.5], [1.4, 3.9, 0.45]]) m.ell(CX + x, CY + y, s * 0.6, s, s, s * 0.8, o => { o.c = mulc(L('#5c5e66'), 0.9 + hash(Math.floor(x * 5), Math.floor(y * 5), 83) * 0.3); }); });   // Brocken
    // ---- Rohrbruch: Pfütze mit Riss, Wasser sprudelt (v = Bild 0..3 der Bewegung, Bit 2 = gestoppt: nur noch Pfütze) ----
    def('rep_rohr', 1, 1, 40, (m, v) => { const ph = v & 3, aus = (v >> 2) & 1, wc = L('#4f7f9c'), wl = L('#bfe2f2');
      for (let Y = -5.6; Y <= 5.6; Y += 0.5) for (let X = -7.4; X <= 7.4; X += 0.5) { const q = (X / 7) ** 2 + (Y / 5.2) ** 2 + (fbm(X * 0.4, Y * 0.4, 91, 2) - 0.5) * 0.6; if (q > 1) continue; const r = Math.hypot(X, Y * 1.3), ring = !aus && Math.abs(((r - ph * 1.1 + 40) % 4.4) - 2.2) < 0.4 && r > 1.5;
        gpt(m, CX + X, CY + Y, q > 0.8 ? mulc(P.asphalt2, 0.7) : ring ? mixc(wc, wl, 0.55) : mulc(wc, 0.85 + (1 - q) * 0.25), { sp: q > 0.8 ? 0.3 : 0.95, sh: 70, wet: 1 }); }
      for (let t = -3; t <= 3; t += 0.5) gpt(m, CX + t, CY + Math.sin(t * 1.7) * 0.7, L('#16161a'), { bias: 0.3 });                                          // Riss im Asphalt
      if (aus) return; const top = 6.4 + [0, 1.2, 0.5, 1.6][ph];
      m.cone(CX, CY, 0.95, 0.35, 0.3, top, (o, t, k) => { const n = hash(Math.floor(t * 4 + ph * 3), Math.floor(k * 12 + ph * 5), 92); o.c = mixc(wl, [1, 1, 1], n * 0.6); o.sp = 0.9; o.sh = 60; o.e = E(wl, 0.12); if (n < 0.22) o.skip = true; });
      for (let i = 0; i < 26; i++) { const an = hash(i, ph, 93) * 6.283, f = hash(i, ph, 94), r = 0.6 + f * 3.6, z = top * (1 - f * f) + hash(i, ph, 95) * 1.2; const o = m.reset(); o.c = mixc(wl, [1, 1, 1], hash(i, 7, 96) * 0.7); o.sp = 0.9; o.e = E(wl, 0.1); o.bias = 0.2; m.put(CX + Math.cos(an) * r, CY + Math.sin(an) * r * 0.8, z, Math.cos(an) * 0.4, Math.sin(an) * 0.4, 1); } });   // Tropfen
    // ---- Schmiererei: liegt als dünne Schicht auf einer Wand. v Bit 0 = Wand zeigt nach +X (sonst +Y), Bits 1–2 = Schriftzug ----
    const SPRAY = [[L('#e8409a'), L('#39c8e0')], [L('#39c8e0'), L('#f0c82c')], [L('#f0c82c'), L('#e8409a')], [L('#5cd66a'), L('#e8409a')]];
    const deko1 = [['        *  ', '', '', '', '', '', '===========', ' .    .    '], ['', '', '', '', '', '', '===== * ===', '  .        '], [' ^ ^ ^ ', ' ##### ', '', '', '', '', '', '', '   .   '], ['          #', '         ##', '', '', '', '', '===========', '      .    ']];
    def('rep_graf', 1, 1, 30, (m, v) => { const fx = v & 1, tg = (v >> 1) & 3, col = SPRAY[tg], f = fx ? 'x' : 'y', word = TAGS[tg];
      if (v & 8) {   // auf das Pflaster gesprüht (wenn das Haus keine freie Wand hat): Schrift liegt flach, mit Schatten-Farbe, Strich und Sprühnebel
        const hd = m.K > 1, rows = D.trows(word, hd ? 1 : 0), s = hd ? 2 : 1, Hh = rows.length, Wd = rows[0].length, w = Wd / s, x0 = CX - w / 2, y0 = CY - 2.5, at = (ix, iy) => (rows[iy] || '')[ix] === '#';
        D.T(m, x0 - 1, y0 - 1.5, w + 2, 8.5, 0.34, 0.2, (o, u, vv, ix, iy) => { const gx = Math.floor((u - 1) * s), gy = Math.floor((vv - 1.5) * s), on = at(gx, gy), sh = at(gx - s, gy - Math.max(1, s / 2) * 1), line = vv > 7 && vv < 7.8 && u > 0.5 && u < w + 1.5;
          if (on) o.c = col[0]; else if (sh || line) o.c = col[1]; else if (hash(ix, iy, 99 + tg) > 0.9 && Math.hypot(u - w / 2 - 1, (vv - 4) * 1.6) < w * 0.62) { o.c = mixc(P.asphalt, col[0], 0.45); } else o.skip = true; });
        return; }
      const a0 = (fx ? CY : CX) - 6, pl = fx ? CX : CY, z0 = 2;
      // Schatten-Schrift (versetzt) und Schrift; darunter Strich, Tropfen, Zeichen
      const pal2 = { '#': col[1], '=': col[1], '*': col[0], '.': col[0], '^': col[1] }, d1 = deko1[tg], off = tg === 2 ? 2 : 0;
      pic(m, f, pl, a0, z0, d1.map(r => r.padEnd(tg === 1 ? 13 : 11, tg === 1 && r[0] === '=' ? '=' : ' ')), pal2, 0.5);
      D.text(m, f, pl, a0 + 1 + off, z0 + 1.5, word, col[1], 0, 0.55); D.text(m, f, pl, a0 + 0.5 + off, z0 + 2, word, col[0], 0, 0.6);
      if (m.K > 1) { for (const [u, n] of [[2.5, 3], [7, 2], [9.5, 4]]) F(m, f, pl, a0 + u, z0 - n * 0.5 + 0.5, 0, n * 0.5, 0.6, o => { o.c = col[0]; }); } });   // feine Farbnasen
    // ---- Baustellen-Dinge. v: 0 Hütchen, 1 Warndreieck auf Ständer, 2 Bake längs X, 3 Bake längs Y, 4 Werkzeugkiste, 5 Kaltasphalt-Haufen mit Eimer, 6 Kabeltrommel ----
    def('rep_ding', 1, 1, 34, (m, v) => {
      if (v === 0) cone(m, CX, CY, 1);
      else if (v === 1) { for (const [dx, dy] of [[-1.6, 0.6], [1.6, 0.6], [0, -1.4]]) m.tube([CX + dx, CY + dy, 0], [CX, CY, 3.6], 0.22, o => { o.c = P.blechD; });
        for (const f of ['y', 'Y']) pic(m, f, CY + (f === 'y' ? 0.3 : -0.3), CX - 2.5, 1.5, ['  r  ', ' rwr ', ' rkr ', 'rwkwr', 'rrrrr'], { r: P.rot, w: P.weiss, k: P.schwarz }, 0.3, ['    rr    ', '   rrrr   ', '   rwwr   ', '  rrwwrr  ', '  rwkkwr  ', ' rrwkkwrr ', ' rwwkkwwr ', 'rrwwwwwwrr', 'rwwwkkwwwr', 'rrrrrrrrrr']); }
      else if (v === 2) barrier(m, CX - 4, CY, 8, 'x'); else if (v === 3) barrier(m, CX, CY - 4, 8, 'y');
      else if (v === 4) { m.box(CX - 2, CY - 1, 0, CX + 2, CY + 1, 1.6, (o, u, vv) => { o.c = vv > 1.1 ? mulc(P.rot, 1.15) : P.rot; o.sp = 0.5; if (Math.abs(u - 2) < 0.4 && vv > 0.6 && vv < 1.2) o.c = P.chrom; }, (o, u, vv) => { o.c = mulc(P.rot, 1.2); o.sp = 0.5; }); m.tube([CX - 1, CY, 1.6], [CX + 1, CY, 1.6], 0, o => { o.c = P.anthr; }); m.tube([CX - 1.2, CY, 2.2], [CX + 1.2, CY, 2.2], 0.25, o => { o.c = P.anthr; });
        m.tube([CX + 3, CY + 1.4, 0.3], [CX + 5.4, CY + 0.6, 0.3], 0.28, o => { o.c = P.chrom; o.sp = 0.9; }); }
      else if (v === 5) { pile(m, CX, CY, 3, 2.6, 2.2, L('#3a3b42'), L('#1e1f24'), 97, 0.8); m.cyl(CX + 3.6, CY + 1.6, 0.9, 0, 1.8, o => { o.c = P.blech; o.sp = 0.6; }, o => { o.c = L('#222328'); }); }
      else if (v === 6) D.drum(m, CX, CY - 0.8, 1.7, L('#15161c'));
    });
    return true;
  }

  // Varianten-Zahl des Dienst-Wagens (art-dienste.js 'dienstwagen'): Achse, Gegenrichtung, Typ, Rundumlicht, Nacht
  const WTYP = { bauhof: 0, handwerk: 1, forst: 2, feuerwehr: 3 };
  const wagenV = (dir, neg, dienst, blink, nacht) => (dir & 1) | (neg ? 2 : 0) | ((WTYP[dienst] || 0) << 2) | ((blink & 3) << 4) | (nacht ? 64 : 0);

  let ready = false;
  function init() { const a = modelle(), b = hookHires(); ready = a && b; return ready; }
  if (typeof document !== 'undefined' || root.WART) { try { init(); } catch (e) { /* später noch einmal */ } }

  root.REPART = {
    PAL, IMG, RING, SW, SH, pict, schild, figur, TOOLS: Object.keys(TOOLS), toolDirs: t => (TOOLS[t] ? TOOLS[t].dirs : [0, 1]), LOOKS, TAGS, wagenV, hsh, init, get ready() { return ready || init(); },
    _canvas(fn) { mkCanvas = fn; CC.clear(); },   // nur für Vorschau/Tests ohne Browser
  };
})(typeof window !== 'undefined' ? window : globalThis);
