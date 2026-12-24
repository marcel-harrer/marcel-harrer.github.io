// STADTLEBEN-ART: Requisiten, Partikel und schwebende Symbole für die Stadtleben-Regie (Agent STADTLEBEN).
// Nur Zeichnen, keine Logik. Alles wird direkt mit ganzen Pixeln gemalt (keine Zwischenbilder), damit jede Größe scharf bleibt:
// Maße sind „Einheiten“ relativ zur Figur (Erwachsener ≈ 20 Einheiten hoch). stadtleben.js misst die echte Figurengröße
// (people-art.js BOXS.scale) und übergibt s = Pixel je Einheit – wird die Figur kleiner, werden alle Requisiten mit kleiner.
// g = { x: Zeichenfläche (2D-Kontext), col: Farbe → getönte Farbe (Tageslicht) }.
(function () {
  'use strict';
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  // Pinsel: Rechteck in Einheiten → ganze Pixel (Kanten gerundet, nie 0 breit, wenn w>0)
  function pen(g, X, Y, s, flip) {
    const x = g.x;
    return (ux, uy, w, h, c) => {
      if (flip) ux = -ux - w;
      let x0 = Math.round(X + ux * s), y0 = Math.round(Y + uy * s), x1 = Math.round(X + (ux + w) * s), y1 = Math.round(Y + (uy + h) * s);
      if (x1 <= x0 && w > 0) x1 = x0 + 1; if (y1 <= y0 && h > 0) y1 = y0 + 1; if (x1 <= x0 || y1 <= y0) return;
      x.fillStyle = g.col(c); x.fillRect(x0, y0, x1 - x0, y1 - y0);
    };
  }
  // Punkt in ganzen Pixeln (für Partikel, unabhängig von s)
  const dot = (g, X, Y, w, h, c) => { g.x.fillStyle = g.col(c); g.x.fillRect(Math.round(X), Math.round(Y), w, h); };

  const K = { o: '#2a1c14', O: '#4a3424', w: '#fbf8ee', W: '#e3dccb', p: '#f7e8c4', P: '#d9c39a', r: '#c8402a', R: '#8e2a1c', y: '#f4e04a', Y: '#c9a018',
    g: '#4a8a3c', G: '#2e5e28', b: '#3a6ab0', B: '#24467a', k: '#1e1a1a', s: '#8a8a90', S: '#5e5e66', m: '#c4c8d0', n: '#9a6a3c', N: '#6e4a2a', l: '#c8925a',
    c: '#cfe8f0', C: '#8fb8c8', i: '#e86a9a', I: '#a83a6a', t: '#3aa8a0', T: '#24706a', u: '#f08a2a', U: '#b05a18', v: '#8a5ad0', V: '#5a3a8e', z: '#b8b0a0' };

  // ---------- Requisiten (Anker: Fußpunkt Mitte, y nach oben negativ) ----------
  // Maßstab: 1 Einheit = 1 Pixel bei einer 12 Pixel großen erwachsenen Figur (Kopf oben bei −12, Hände bei −5, Kind ≈ 8–9).
  const P = {};
  // Limonaden-Tischchen: Krug, Glas, rot-weiß kariertes Tuch
  P.limo = (R, o) => {
    R(-5, -6, 10, 1, K.o); R(-4, -6, 8, 1, K.l);
    for (let i = 0; i < 8; i++) { R(-4 + i, -5, 1, 1, i % 2 ? K.r : K.w); R(-4 + i, -4, 1, 1, i % 2 ? K.w : K.r); }
    R(-4, -3, 8, 1, K.R); R(-4, -2, 1, 2, K.N); R(3, -2, 1, 2, K.N);
    R(-4, -10, 4, 4, K.o); R(-3, -9, 2, 3, K.y); R(-3, -9, 1, 1, K.w); R(0, -9, 1, 2, K.o);          // Krug mit Henkel
    R(2, -8, 2, 2, K.c); R(2, -7, 2, 1, K.y);                                                      // Glas
    if (o.t != null && Math.floor(o.t * 2) % 5 === 0) R(3, -8, 1, 1, K.w);
  };
  // Pappschild „LEMONADE 5¢“ (angedeutete Schrift + Zitrone)
  P.limoSign = (R) => { R(-4, -8, 7, 5, K.o); R(-3, -7, 5, 3, K.p); R(-3, -7, 3, 1, K.r); R(-3, -5, 2, 1, K.r); R(1, -6, 1, 1, K.Y); R(1, -7, 1, 1, K.y); R(-1, -3, 1, 3, K.N); };
  // Pfosten für das Eröffnungsband (Band hängt auf Höhe 5,5)
  P.post = (R) => { R(0, -7, 1, 7, K.N); R(0, -8, 1, 1, K.y); R(-1, -1, 3, 1, K.o); };
  // Luftballons (3, schaukeln), Schnüre zur Hand/zum Zaun
  P.balloons = (R, o) => {
    const t = o.t || 0, cols = [[K.r, K.R], [K.y, K.Y], [K.b, K.B], [K.i, K.I]], v = o.v || 0;
    for (let i = 0; i < 3; i++) {
      const sw = Math.round(Math.sin(t * 1.6 + i * 1.9) * 0.7), bx = -4 + i * 3 + sw, by = -16 + (i === 1 ? -1 : 0), c = cols[(i + v) % 4];
      for (let k = 0; k < 13 + (i === 1 ? 1 : 0); k++) { const q = k / 13; R(Math.round(bx + 1 + (0 - bx - 1) * q), by + 4 + k, 1, 1, K.z); }
      R(bx, by, 3, 3, c[0]); R(bx + 1, by - 1, 1, 1, c[0]); R(bx + 2, by + 1, 1, 2, c[1]); R(bx + 1, by + 3, 1, 1, c[1]); R(bx, by, 1, 1, K.w);
    }
  };
  // offener Regenschirm über dem Kopf (Bogenkante, Speiche, Glanz), Farbe nach v
  P.umbrella = (R, o) => {
    const cols = [[K.r, K.R], [K.b, K.B], [K.y, K.Y], [K.t, K.T], [K.i, K.I]], c = cols[(o.v || 0) % cols.length], y = -16 + (o.run ? Math.round(Math.sin((o.t || 0) * 12)) : 0);
    R(-1, y, 3, 1, K.o); R(-3, y + 1, 7, 1, K.o); R(-2, y + 1, 5, 1, c[0]); R(-4, y + 2, 9, 1, K.o); R(-3, y + 2, 7, 1, c[0]);
    R(-4, y + 3, 9, 1, c[0]); R(-1, y + 1, 1, 1, K.w); R(-3, y + 2, 1, 1, K.w); R(0, y + 2, 1, 2, c[1]);
    for (let x = -4; x <= 4; x += 2) R(x, y + 4, 1, 1, c[1]);
    R(0, y + 4, 1, 6, K.o); R(-1, y + 9, 1, 1, K.o);
  };
  P.puddle = (R, o) => { R(-4, -1, 8, 1, K.C); R(-3, -2, 6, 1, K.C); R(-3, -2, 2, 1, K.c); R(1, -1, 2, 1, K.c); if (o.t && Math.sin(o.t * 5) > 0.6) R(-1, -2, 1, 1, K.w); };
  // Gitarre (vor dem Bauch): Korpus, Schallloch, Hals, Kopf
  P.guitar = (R, o) => {
    R(-5, -7, 1, 3, K.U); R(-4, -4, 3, 1, K.U); R(-4, -8, 3, 4, K.u); R(-4, -8, 1, 1, K.y); R(-3, -6, 1, 1, K.k);
    R(-1, -7, 4, 1, K.N); R(3, -8, 1, 2, K.o);
    if (o.t != null && Math.floor(o.t * 6) % 2) R(-2, -6, 1, 1, K.w);
  };
  // offener Gitarrenkoffer mit Münzen (n)
  P.case = (R, o) => { R(-4, -4, 8, 2, K.o); R(-3, -4, 6, 1, K.N); R(-4, -2, 8, 2, K.o); R(-3, -2, 6, 1, K.r); const n = Math.min(6, o.n || 0); for (let i = 0; i < n; i++) R(-3 + i, -2, 1, 1, i % 3 ? K.y : K.m); };
  // Posttasche: Gurt quer über die Brust, Tasche an der Hüfte
  P.postbag = (R) => { for (let i = 0; i < 4; i++) R(-2 + i, -9 + i, 1, 1, K.N); R(1, -6, 3, 3, K.n); R(1, -6, 3, 1, K.l); R(2, -5, 1, 1, K.Y); };
  P.letter = (R) => { R(-1, -2, 3, 2, K.w); R(0, -1, 1, 1, K.r); };
  // Zeitungsrolle vor der Tür
  P.paper = (R) => { R(-2, -2, 4, 1, K.W); R(-2, -1, 4, 1, K.z); R(0, -2, 1, 2, K.r); };
  // Hund (bellt: Maul auf, Laut-Striche)
  P.dog = (R, o) => {
    const bark = o.t != null && Math.floor(o.t * 3) % 2 === 0;
    R(-3, -3, 5, 2, K.n); R(-3, -2, 5, 1, K.N); R(-3, -1, 1, 1, K.N); R(1, -1, 1, 1, K.N); R(-4, -4, 1, 1, K.n);
    R(2, -5, 2, 2, K.n); R(2, -5, 1, 1, K.N); R(3, -4, 1, 1, K.k); R(4, bark ? -3 : -4, 1, 1, K.n);
    if (bark) { R(5, -5, 1, 1, K.w); R(6, -6, 1, 1, K.w); R(6, -4, 1, 1, K.w); }
  };
  // Handrasenmäher (vor der Figur, Griff zur Hand)
  P.mower = (R, o) => { const sp = o.t != null ? Math.floor(o.t * 10) % 2 : 0; R(0, -6, 1, 4, K.o); R(-1, -6, 3, 1, K.k); R(-2, -2, 5, 2, K.g); R(-2, -2, 5, 1, K.y); R(-2, 0, 1, 1, sp ? K.k : K.m); R(2, 0, 1, 1, sp ? K.m : K.k); };
  // Wäscheleine (n Teile hängen, flattern im Wind)
  P.line = (R, o) => {
    const t = o.t || 0, n = o.n == null ? 4 : o.n, wind = o.wind == null ? 1 : o.wind;
    R(-7, -10, 1, 10, K.N); R(7, -10, 1, 10, K.N); R(-8, -10, 3, 1, K.N); R(6, -10, 3, 1, K.N);
    for (let i = 0; i < 13; i++) R(-6 + i, -9 + (i > 3 && i < 9 ? 1 : 0), 1, 1, K.z);
    const cl = [[K.w, K.W], [K.b, K.B], [K.r, K.R], [K.y, K.Y], [K.t, K.T]];
    for (let i = 0; i < Math.min(4, n); i++) {
      const x = -5 + i * 3, f = Math.round(Math.sin(t * 7 + i * 1.3) * 0.8 * wind), c = cl[i % 5], dy = i === 1 || i === 2 ? 1 : 0;
      if (i % 2 === 0) { R(x - 1, -8 + dy, 3, 1, c[0]); R(x, -7 + dy, 2, 2, c[0]); R(x + (f > 0 ? 1 : 0), -5 + dy, 1, 1, c[1]); }
      else { R(x, -8 + dy, 1, 3 + (f !== 0 ? 1 : 0), c[0]); R(x + 1, -8 + dy, 1, 3, c[1]); }
    }
  };
  P.basket = (R, o) => { R(-3, -2, 6, 2, K.l); R(-3, -2, 6, 1, K.n); R(-2, -1, 1, 1, K.N); R(1, -1, 1, 1, K.N); if (o.full) { R(-2, -3, 2, 1, K.w); R(0, -3, 2, 1, K.b); } };
  // Leiter (lehnt an der Wand), h = Höhe
  P.ladder = (R, o) => { const h = o.h || 15; R(-2, -h, 1, h, K.l); R(1, -h, 1, h, K.l); for (let y = -2; y > -h + 1; y -= 2) R(-1, y, 2, 1, K.N); };
  // Zylinder (Anker = Scheitel)
  P.tophat = (R) => { R(-2, -1, 5, 1, K.k); R(-1, -4, 3, 3, K.k); R(-1, -2, 3, 1, K.S); };
  // Kehrkugel mit Seil über der Schulter
  P.broom = (R) => { R(-1, -9, 1, 3, K.z); R(0, -10, 2, 1, K.z); R(2, -9, 1, 3, K.z); R(1, -6, 3, 2, K.k); R(2, -7, 1, 1, K.k); R(2, -6, 1, 1, K.S); };
  // Blumenstrauß in der Hand
  P.bouquet = (R) => { R(0, -6, 1, 2, K.g); R(-1, -5, 3, 1, K.w); R(-1, -8, 1, 1, K.r); R(0, -9, 1, 1, K.y); R(1, -8, 1, 1, K.i); R(0, -7, 1, 1, K.g); };
  // Ringschachtel (rot, Ring blitzt)
  P.ringbox = (R, o) => { R(0, -7, 2, 2, K.r); R(0, -8, 2, 1, K.R); R(0, -7, 1, 1, K.Y); if (o.t != null && Math.floor(o.t * 4) % 2) R(1, -9, 1, 1, K.w); };
  // Geschenk mit Schleife, Farbe nach v
  P.gift = (R, o) => { const cl = [[K.b, K.B], [K.i, K.I], [K.g, K.G], [K.u, K.U]][(o.v || 0) % 4]; R(-1, -8, 3, 3, cl[0]); R(1, -7, 1, 2, cl[1]); R(0, -8, 1, 3, K.y); R(-1, -9, 1, 1, K.y); R(1, -9, 1, 1, K.y); };
  // umgedrehter Topf + Kochlöffel (Topfschlagen)
  P.pot = (R) => { R(-2, -2, 4, 2, K.S); R(-2, -2, 4, 1, K.m); R(0, -3, 1, 1, K.o); R(3, -1, 3, 1, K.n); };
  // Schultüte (vom Kind gehalten)
  P.cone = (R, o) => { const cl = [[K.b, K.B], [K.i, K.I], [K.y, K.Y], [K.t, K.T]][(o.v || 0) % 4]; R(-1, -12, 2, 1, K.g); R(-2, -11, 4, 1, K.g); R(-2, -10, 4, 1, K.r); R(-2, -9, 4, 1, cl[0]); R(1, -9, 1, 1, cl[1]); R(-1, -8, 3, 2, cl[0]); R(1, -8, 1, 2, cl[1]); R(0, -6, 1, 2, cl[0]); R(-1, -9, 1, 1, K.w); };
  // Koffer
  P.suitcase = (R) => { R(-2, -4, 5, 4, K.n); R(-2, -4, 5, 1, K.l); R(-2, -1, 5, 1, K.N); R(0, -5, 1, 1, K.o); R(1, -3, 1, 1, K.y); };
  // Taschentuch, hoch gehalten und flatternd
  P.hanky = (R, o) => { const f = o.t != null ? Math.round(Math.sin(o.t * 9)) : 0; R(2, -11, 1, 3, K.W); R(2 + f, -14, 2, 2, K.w); R(3 + f, -12, 1, 1, K.W); };
  P.thermos = (R) => { R(2, -7, 1, 3, K.t); R(2, -8, 1, 1, K.m); };
  // Urkunde im Rahmen
  P.cert = (R) => { R(-1, -8, 5, 4, K.n); R(0, -7, 3, 2, K.w); R(2, -6, 1, 1, K.r); };
  // Farbeimer mit Pinsel
  P.bucket = (R, o) => { const cl = [[K.w, K.W], [K.y, K.Y], [K.t, K.T], [K.r, K.R]][(o.v || 0) % 4]; R(-2, -3, 4, 3, K.m); R(-2, -3, 4, 1, cl[0]); R(-2, -1, 4, 1, K.s); R(1, -5, 1, 2, K.n); };
  P.brush = (R, o) => { R(2, -8, 1, 3, K.n); R(2, -9, 1, 1, [K.w, K.y, K.t, K.r][(o.v || 0) % 4]); };
  // Backblech mit Brötchen
  P.tray = (R) => { R(-3, -1, 6, 1, K.m); R(-2, -2, 1, 1, K.l); R(0, -2, 1, 1, K.l); R(2, -2, 1, 1, K.n); };
  // Taube (pickt)
  P.pigeon = (R, o) => { const pk = o.t != null && Math.floor(o.t * 5 + (o.v || 0)) % 3 === 0; R(-2, -2, 3, 2, K.s); R(-2, -1, 3, 1, K.m); R(-3, -2, 1, 1, K.S); if (pk) { R(1, -1, 1, 1, K.S); R(2, -1, 1, 1, K.u); } else { R(1, -3, 1, 1, K.S); R(2, -3, 1, 1, K.u); } };
  // Fahrrad liegt am Boden
  P.bike = (R) => { R(-4, -1, 2, 1, K.k); R(2, -1, 2, 1, K.k); R(-2, -2, 4, 1, K.r); R(2, -3, 1, 1, K.m); R(-1, -3, 1, 1, K.k); };
  // Rechen
  P.rake = (R) => { R(2, -9, 1, 8, K.n); R(1, -1, 3, 1, K.S); };
  // Laubhaufen (h 0..1)
  P.leaves = (R, o) => { const h = o.h == null ? 1 : o.h, H = Math.max(1, Math.round(3 * h)), cl = [K.u, K.U, K.y, K.r, K.n]; R(-5, -1, 10, 1, K.U); for (let y = 0; y < H; y++) { const w = Math.round((5 - y * 1.3) * (0.6 + 0.4 * h)); for (let x = -w; x < w; x++) R(x, -2 - y, 1, 1, cl[(x * 7 + y * 3 + 40) % 5]); } };
  P.vhs = (R) => { R(2, -7, 2, 3, K.b); R(2, -6, 2, 1, K.y); };
  P.tape = (R) => { R(2, -6, 2, 1, K.k); R(2, -6, 1, 1, K.w); };
  // Briefkasten am Pfosten (Fähnchen hoch = Post drin)
  P.mailbox = (R, o) => { R(0, -4, 1, 4, K.N); R(-2, -6, 4, 2, K.b); R(-2, -6, 4, 1, K.B); R(2, o.flag ? -8 : -7, 1, 2, K.r); };

  // ---------- Band zwischen zwei Pfosten (Bildschirmpunkte), cut = durchgeschnitten ----------
  function ribbon(g, x0, y0, x1, y1, s, cut) {
    const x = g.x, n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0))), sag = 1.2 * s, th = Math.max(1, Math.round(s * 0.7));
    const put = (px, py) => x.fillRect(Math.round(px), Math.round(py), 1, th);
    x.fillStyle = g.col(K.r);
    if (!cut) for (let i = 0; i <= n; i++) { const q = i / n; put(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q + Math.sin(q * Math.PI) * sag); }
    else { const m = Math.max(2, Math.round(n * 0.36)); for (let i = 0; i <= m; i++) { const q = i / m, dy = q * q * 4 * s; put(x0 + (x1 - x0) * 0.32 * q, y0 + (y1 - y0) * 0.32 * q + dy); put(x1 - (x1 - x0) * 0.32 * q, y1 - (y1 - y0) * 0.32 * q + dy); } }
    if (!cut) { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + sag, b = Math.max(1, Math.round(s)), h = Math.max(1, Math.round(s)); x.fillStyle = g.col(K.R); x.fillRect(Math.round(mx - 1.5 * s), Math.round(my - 0.5 * s), b, h); x.fillRect(Math.round(mx + 0.5 * s), Math.round(my - 0.5 * s), b, h); x.fillStyle = g.col(K.r); x.fillRect(Math.round(mx - 0.5 * s), Math.round(my - 0.5 * s), Math.max(1, Math.round(s)), Math.max(1, Math.round(s))); }
  }

  // ---------- Partikel (Bildschirm-Pixel, s = Größe je Teilchen) ----------
  // f = { k: Art, x, y (Bildschirm), age, dur, seed } – jede Art malt sich selbst aus Alter und Zufallswert (kein Zustand nötig)
  const hash = n => { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; };
  function fx(g, f, s) {
    if (window.SLART2 && SLART2.FX && SLART2.FX.includes(f.k) && SLART2.fx(g, f, s) !== false) return;   // STADTLEBEN2: neue Partikel
    const a = f.age, q = clamp(a / f.dur, 0, 1), x = g.x, sd = f.seed || 1, S = Math.max(1, Math.round(s));
    const P2 = (X, Y, c, w, h) => dot(g, X, Y, w || S, h || S, c);
    switch (f.k) {
      case 'confetti': { const cl = [K.r, K.y, K.b, K.i, K.g, K.w]; for (let i = 0; i < 22; i++) { const r1 = hash(sd * 31 + i), r2 = hash(sd * 17 + i * 3), vx = (r1 - 0.5) * 26 * s, vy = -(14 + r2 * 16) * s, t = a, X = f.x + vx * t * 0.9, Y = f.y + vy * t + 22 * s * t * t; if (t > 1.6 + r2) continue; P2(X, Y, cl[i % 6], S, (i + Math.floor(a * 8)) % 2 ? S : S * 2); } break; }
      case 'coin': { const t = q, X = f.x + (f.tx - f.x) * t, Y = f.y + (f.ty - f.y) * t - Math.sin(t * Math.PI) * 9 * s; P2(X - S / 2, Y - S, K.y, S * 2, S * 2); P2(X - S / 2, Y - S, K.w, S, S); break; }
      case 'notes': { for (let i = 0; i < 3; i++) { const t = (a * 0.6 + i / 3) % 1, X = f.x + Math.sin(t * 6 + i * 2) * 4 * s + (i - 1) * 3 * s, Y = f.y - t * 16 * s; x.globalAlpha = (1 - t) * (g.a || 1); P2(X, Y, K.k, S, S * 3); P2(X - S, Y + S * 2, K.k, S * 2, S); P2(X + S, Y, K.k, S, S); } x.globalAlpha = g.a || 1; break; }
      case 'grass': { for (let i = 0; i < 8; i++) { const r = hash(sd + i * 7 + Math.floor(a * 3) * 13), t = (a * 2 + r) % 1, X = f.x + (r - 0.5) * 10 * s, Y = f.y - Math.sin(t * Math.PI) * 6 * s; P2(X, Y, i % 2 ? K.g : K.G); } break; }
      case 'splash': { for (let i = 0; i < 8; i++) { const r = hash(sd + i * 5), t = q, ang = (i / 8) * Math.PI, X = f.x + Math.cos(ang) * 8 * s * t * (0.6 + r * 0.5), Y = f.y - Math.sin(ang) * 9 * s * t + 14 * s * t * t; P2(X, Y, i % 2 ? K.c : K.w); } break; }
      case 'leaves': { const cl = [K.u, K.U, K.y, K.r]; for (let i = 0; i < 14; i++) { const r1 = hash(sd * 7 + i), r2 = hash(sd * 13 + i * 5), t = a, X = f.x + (r1 - 0.5) * 24 * s * Math.min(1, t * 1.5) + Math.sin(t * 5 + i) * 2 * s, Y = f.y - (10 + r2 * 10) * s * t + 12 * s * t * t; if (t > 1.4) continue; P2(X, Y, cl[i % 4], S * (i % 3 ? 1 : 2), S); } break; }
      case 'soot': { for (let i = 0; i < 4; i++) { const t = (a * 0.5 + i / 4) % 1, X = f.x + Math.sin(t * 4 + i) * 3 * s, Y = f.y - t * 14 * s, r = Math.round((1 + t * 3) * s); x.globalAlpha = (1 - t) * 0.8 * (g.a || 1); x.fillStyle = g.col(i % 2 ? K.k : K.S); x.fillRect(Math.round(X - r), Math.round(Y - r), r * 2, r * 2); } x.globalAlpha = g.a || 1; break; }
      case 'steam': { for (let i = 0; i < 5; i++) { const t = (a * 0.7 + i / 5) % 1, X = f.x + Math.sin(t * 3 + i) * 2 * s + t * 4 * s, Y = f.y - t * 18 * s, r = Math.round((1 + t * 2.6) * s); x.globalAlpha = (1 - t) * 0.85 * (g.a || 1) * (q < 0.85 ? 1 : (1 - q) / 0.15); x.fillStyle = g.col(K.w); x.fillRect(Math.round(X - r), Math.round(Y - r), r * 2, r * 2); } x.globalAlpha = g.a || 1; break; }
      case 'hearts': { for (let i = 0; i < 4; i++) { const t = (a * 0.55 + i / 4) % 1, X = f.x + Math.sin(t * 5 + i * 2) * 4 * s + (i - 1.5) * 2 * s, Y = f.y - t * 14 * s; x.globalAlpha = (1 - t) * (g.a || 1); P2(X - S, Y, K.i, S, S); P2(X + S, Y, K.i, S, S); P2(X - S, Y + S, K.i, S * 3, S); P2(X, Y + S * 2, K.i, S, S); } x.globalAlpha = g.a || 1; break; }
      case 'sparkle': { const on = Math.sin(a * 10 + sd) > 0; if (on) { P2(f.x - S, f.y, K.w, S * 3, S); P2(f.x, f.y - S, K.w, S, S * 3); } break; }
      case 'flash': { if (q < 0.5) { const r = Math.round((3 + q * 10) * s); x.globalAlpha = (1 - q * 2) * 0.9; x.fillStyle = '#ffffff'; x.fillRect(Math.round(f.x - r), Math.round(f.y - r / 2), r * 2, r); x.globalAlpha = g.a || 1; } break; }
      case 'buns': { for (let i = 0; i < 5; i++) { const r = hash(sd + i * 11), t = Math.min(1, a * 1.8), X = f.x + (r - 0.5) * 16 * s * t, Y = f.y - Math.sin(t * Math.PI) * 5 * s; P2(X, Y, K.l, S * 2, S); P2(X, Y, K.n, S, S); } break; }
      case 'arc': { if (q >= 1) break; const X = f.x + (f.tx - f.x) * q, Y = f.y + (f.ty - f.y) * q - Math.sin(q * Math.PI) * 10 * s, c = K[f.c || 'w'] || K.w, w = (f.c === 'p' ? 3 : 2) * S, X0 = Math.round(X - w / 2), Y0 = Math.round(Y); P2(X0 - 1, Y0 - 1, K.o, w + 2, S + 2); P2(X0, Y0, c, w, S); if (f.c === 'p') P2(X0 + S, Y0, K.r, S, S); break; }
      case 'tap': { const t = Math.floor(a * 4) % 2; if (t) P2(f.x, f.y, K.w, S, S); break; }
      case 'bark': { if (Math.floor(a * 3) % 2 === 0) { P2(f.x, f.y, K.w, S, S); P2(f.x + S, f.y - S, K.w, S, S); } break; }
      case 'drops': { for (let i = 0; i < 3; i++) { const t = (a * 1.4 + i / 3) % 1; P2(f.x + (i - 1) * 2 * s, f.y + t * 6 * s, K.c, S, S); } break; }
      case 'flick': break;   // Licht macht stadtleben.js (Glühen)
    }
  }

  // ---------- Glühen (Laterne, Fußspuren, Irrlichter): additiv, nicht vom Tageslicht getönt ----------
  function glow(x, X, Y, r, rgb, a) {
    if (a <= 0.01) return; const g2 = x.createRadialGradient(X, Y, 0, X, Y, r); g2.addColorStop(0, 'rgba(' + rgb + ',' + a.toFixed(3) + ')'); g2.addColorStop(1, 'rgba(' + rgb + ',0)');
    const op = x.globalCompositeOperation; x.globalCompositeOperation = 'lighter'; x.fillStyle = g2; x.fillRect(Math.round(X - r), Math.round(Y - r), Math.round(r * 2), Math.round(r * 2)); x.globalCompositeOperation = op;
  }
  // Fußspur im Tau (leuchtet blass)
  function footprint(x, X, Y, s, a, left) { x.globalAlpha = a; x.fillStyle = '#cfe8ff'; const S = Math.max(1, Math.round(s)); x.fillRect(Math.round(X + (left ? -2 : 1) * s), Math.round(Y), S * 2, S); x.fillRect(Math.round(X + (left ? -2 : 1) * s), Math.round(Y - S), S, S); x.globalAlpha = 1; }

  // ---------- Bildchen (9×9) für Symbole und Neuigkeiten-Liste ----------
  const PAL = { k: '#2a2430', y: '#f4e04a', Y: '#c9a018', g: '#4a8a3c', r: '#d8402a', R: '#8e2a1c', w: '#fffaf0', W: '#d6ccb8', b: '#3a6ab0', B: '#24467a', p: '#e86a9a', P: '#a83a6a', n: '#9a6a3c', N: '#6e4a2a', s: '#8a8a90', t: '#3aa8a0', o: '#f08a2a', c: '#9ad0e8', m: '#c4c8d0' };
  const PICT = {
    limo: ['.........', '....g....', '...gYY...', '..YyyyY..', '.YyyywyY.', '.YyyyyyY.', '..YyyyY..', '...YYY...', '.........'],
    musik: ['....kkkk.', '....kkkk.', '....k..k.', '....k..k.', '....k..k.', '..kkk.kk.', '.kkkkkkk.', '..kk.kk..', '.........'],
    band: ['.........', '.r.....r.', '.rr...rr.', '.rrrRrrr.', '.rr.R.rr.', '.r..R..r.', '...r.r...', '..r...r..', '.........'],
    herz: ['.........', '.rr...rr.', 'rppr.rppr', 'rpwprpppr', 'rpppppppr', '.rpppppr.', '..rpppr..', '...rpr...', '....r....'],
    ring: ['...yyy...', '..y.w.y..', '..yyyyy..', '.........', '.RRRRRRR.', '.RrrrrrR.', '.RrYYYrR.', '.RRRRRRR.', '.........'],
    torte: ['..y.y.y..', '..k.k.k..', '.wwwwwww.', '.wpwpwpw.', '.ppppppp.', '.wwwwwww.', '.ppppppp.', 'kkkkkkkkk', '.........'],
    tuete: ['.g.......', '.ggb.....', '..bbbb...', '..rbbbb..', '...rrbbb.', '...rrrb..', '....rr...', '....r....', '.........'],
    koffer: ['.........', '...kkk...', '...k.k...', '.kkkkkkk.', '.knnnnnk.', '.knynnnk.', '.knnnnnk.', '.kkkkkkk.', '.........'],
    streit: ['.....yk..', '....yyk..', '...yyk...', '..yyyyyk.', '....yyk..', '...yyk...', '..yyk....', '..yk.....', '.........'],
    urkunde: ['.........', '.kkkkkkk.', '.kwwwwwk.', '.kwsssWk.', '.kwwwwwk.', '.kwssrrk.', '.kwwwrrk.', '.kkkkrk..', '.........'],
    leiter: ['.n.....n.', '.nnnnnnn.', '.n.....n.', '.n.....n.', '.nnnnnnn.', '.n.....n.', '.n.....n.', '.nnnnnnn.', '.n.....n.'],
    feger: ['.........', '..kkkkk..', '..kkkkk..', '..ksssk..', '..rrrrr..', '..kkkkk..', 'kkkkkkkkk', '.........', '.........'],
    pflaster: ['.........', '......pp.', '.....pwpp', '....pwwp.', '...pwwp..', '..ppwp...', '.pp.p....', '..pp.....', '.........'],
    kassette: ['.........', 'kkkkkkkkk', 'kwwwwwwwk', 'kwkwwwkwk', 'kwwwwwwwk', 'kkkkkkkkk', 'k.rrrrr.k', 'kkkkkkkkk', '.........'],
    blume: ['..p...y..', '.ppp.yyy.', '..p...y..', '..g.r.g..', '...grrg..', '....gg...', '....g....', '...www...', '...www...'],
    brief: ['.........', 'kkkkkkkkk', 'kwwwwwwwk', 'kkwwwwwkk', 'kwkwwwkwk', 'kwwkrkwwk', 'kwwwrwwwk', 'kkkkkkkkk', '.........'],
    glocke: ['....k....', '...kyk...', '..kyyyk..', '..kyywk..', '..kyyyk..', '.kyyyyyk.', 'kkkkkkkkk', '...kYk...', '....k....'],
    info: ['..kkkkk..', '.kwwwwwk.', 'kwwwbwwwk', 'kwwwwwwwk', 'kwwbbwwwk', 'kwwwbwwwk', 'kwwbbbwwk', '.kwwwwwk.', '..kkkkk..'],
    haus: ['....k....', '...krk...', '..krrrk..', '.krrrrrk.', '..kwwwk..', '..kwnwk..', '..kwnwk..', '..kkkkk..', '.........'],
    geist: ['...www...', '..wwwww..', '.wwkwkww.', '.wwwwwww.', '.wwwkwww.', '.wwwwwww.', '.wwwwwww.', '.w.w.w.w.', '.........'],
    regen: ['....k....', '..kbbbk..', '.kbbbbbk.', 'kbbbbbbbk', '....k....', '.c..k..c.', '....k....', '..c.kk...', '.........'],
    tupfer: ['.........', '...yyy...', '..yyyyy..', '..yywyy..', '..yyyyy..', '...yyy...', '.........', '.........', '.........'],
  };
  const PC = new Map();
  function pict(id, sc) {
    sc = sc || 1; const k = id + '|' + sc; let c = PC.get(k); if (c) return c; const rows = PICT[id] || PICT.info;
    c = cv(9 * sc, 9 * sc); const x = c.getContext('2d'); rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const col = PAL[row[i]]; if (!col) continue; x.fillStyle = col; x.fillRect(i * sc, j * sc, sc, sc); } }); PC.set(k, c); return c;
  }
  // schwebendes Symbol: Papier-Plakette mit farbigem Rand + Spitze nach unten (Stil der Gedankenblasen), 15×19
  const RING = { gelb: ['#f0c040', '#a87a10'], blau: ['#6a9ae0', '#2a4a8e'], orange: ['#f08a2a', '#a04e10'], rot: ['#e04a32', '#8e2010'] };
  const SC = new Map();
  function symbol(id, colr) {
    const k = id + '|' + colr; let c = SC.get(k); if (c) return c; const rc = RING[colr] || RING.blau;
    c = cv(15, 19); const x = c.getContext('2d'), R = (X, Y, w, h, col) => { x.fillStyle = col; x.fillRect(X, Y, w, h); };
    R(3, 0, 9, 15, '#2a2430'); R(1, 1, 13, 13, '#2a2430'); R(0, 3, 15, 9, '#2a2430');                  // Umriss (achteckig rund)
    R(3, 1, 9, 13, rc[0]); R(2, 2, 11, 11, rc[0]); R(1, 3, 13, 9, rc[0]);                               // Farbring
    R(3, 2, 9, 11, '#fffaf0'); R(2, 3, 11, 9, '#fffaf0'); R(3, 12, 9, 1, '#e8dcc8');                     // Papier
    R(6, 15, 3, 2, '#2a2430'); R(7, 17, 1, 1, '#2a2430'); R(7, 15, 1, 1, rc[0]);                         // Spitze
    R(4, 1, 3, 1, '#ffffffaa'); R(11, 12, 2, 1, rc[1]); R(12, 11, 1, 1, rc[1]);
    x.drawImage(window.SLART2 && SLART2.PICT && SLART2.PICT[id] ? SLART2.pict(id) : pict(id), 3, 3); SC.set(k, c); return c;   // STADTLEBEN2: neue Bildchen
  }
  // Glocken-Knopf (32×32), gleiche Machart wie die Zeitung der Gazette
  let bellC = null;
  function bell() {
    if (bellC) return bellC; const c = cv(16, 16), x = c.getContext('2d'), R = (X, Y, w, h, col) => { x.fillStyle = col; x.fillRect(X, Y, w, h); };
    R(7, 0, 2, 2, '#5a3a10'); R(5, 2, 6, 1, '#5a3a10'); R(4, 3, 8, 1, '#5a3a10'); R(3, 4, 10, 6, '#5a3a10'); R(2, 10, 12, 2, '#5a3a10'); R(1, 12, 14, 1, '#5a3a10');
    R(5, 3, 6, 1, '#f0c040'); R(4, 4, 8, 6, '#e0a828'); R(3, 10, 10, 2, '#e0a828'); R(4, 4, 2, 6, '#fff0a0'); R(6, 4, 1, 3, '#f8d870'); R(10, 5, 2, 5, '#b07a18'); R(11, 10, 2, 2, '#b07a18');
    R(2, 12, 12, 1, '#8a5a10'); R(6, 13, 4, 2, '#5a3a10'); R(7, 13, 2, 1, '#c88a28');
    const o = cv(32, 32); const g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, 32, 32); bellC = o; return o;
  }

  // ---------- Statist (Figur ohne Bewohner, z. B. Schornsteinfeger) als Bild ----------
  const STC = new Map(); let hdT = 0;
  // 31-HDFIG: hd = feine Fassung (PEOPLEART.hires, 2× so fein wie die Welt-Figur) für die Nahansicht; höchstens eine neue je ~10 ms (sonst null → solange grob)
  function statistHD(look, anim, dir, frame) {
    const PA = window.PEOPLEART; if (!PA || !PA.hires || !PA.shade) return null; const k = 'H' + JSON.stringify(look) + anim + dir + frame; let c = STC.get(k); if (c !== undefined) return c;
    const t = performance.now(); if (t - hdT < 10) return null; hdT = t;
    try { const sp = PA.hires(look, anim, dir, frame, 2 * (PA.FIG || 1)); c = { img: PA.shade(sp, null, null, 0, 0, 1), ax: sp.ax, ay: sp.ay, hd: 1 }; } catch (e) { c = null; }
    if (STC.size > 160) STC.clear(); STC.set(k, c); return c;
  }
  // 31-HDFIG: vorbacken (ein Bild je Aufruf): stehen + 4 Schrittbilder in Blickrichtung
  function statistPre(look, dir) { if (statistHD(look, 'idle', dir, 0) === null) return; for (let f = 0; f < 4; f++) if (statistHD(look, 'walk', dir, f) === null) return; }
  function statist(look, anim, dir, frame, hd) {
    if (hd) { const h = statistHD(look, anim, dir, frame); if (h) return h; }   // 31-HDFIG
    const PA = window.PEOPLEART; if (!PA || !PA.make || !PA.shade) return null; const k = JSON.stringify(look) + anim + dir + frame; let c = STC.get(k); if (c) return c;
    try { const f = PA.make(look), sp = f.get(anim, dir, frame); const img = PA.shade(sp, null, null, 0, 0, 1); c = { img, ax: sp.ax, ay: sp.ay }; } catch (e) { c = null; }
    if (STC.size > 120) STC.clear(); STC.set(k, c); return c;
  }

  window.SLART = { pen, dot, K, P, has: n => !!P[n], draw(g, name, X, Y, s, o) { const f = P[name]; if (!f) return; o = o || {}; f(pen(g, X, Y, s, !!o.flip), o); }, ribbon, fx, glow, footprint, pict, symbol, bell, statist, statistPre /* 31-HDFIG */, PICTS: Object.keys(PICT) };
})();
