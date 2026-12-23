// spurbild.js – SPURBILD: gezeichnete Nahaufnahmen (48×48 Pixel) für Orts-Sprecher im Dialog
// Statt des leeren Porträts zeigt der Dialog bei Orts-Spuren und Dingen eine kleine Szene mit warmem Licht.
// API: window.SPURBILD = { has(k), get(k) -> Canvas 48×48 (zwischengespeichert), KEYS }
// Schlüssel: halt, theke, hang, tisch, mantel (Orts-Spuren aus i18n-k2.js), alle (Festkasse gezählt),
//            turm (Erzähler im Sternwarten-Turm), fernrohr, lampe, kassette (Dinge im Turm)
//            K3-P3: werktor, stempeluhr, kreuzung, motel, post, hotel (Orts-Spuren Kapitel 3, Fälle 4–6; 27B-FILM: auch über tor, uhr, kreuz, zimmer, karte, buch)
//            27B-FILM: quill (Bankschalter, Schlussbild im Spuren-Filmchen)
(() => {
  const W = 48, cache = {};
  function mk(fn) {
    const c = document.createElement('canvas'); c.width = W; c.height = W; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
    const P = (x, y, col) => R(x, y, 1, 1, col);
    const bands = (y0, y1, cols) => { const n = cols.length, h = (y1 - y0) / n; for (let i = 0; i < n; i++) R(0, Math.round(y0 + i * h), W, Math.ceil(h) + 1, cols[i]); };
    const ell = (cx, cy, rx, ry, col) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + 0.3) + (y * y) / (ry * ry + 0.3) <= 1) P(cx + x, cy + y, col); };
    const line = (x0, y0, x1, y1, col) => { x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0; const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (;;) { P(x0, y0, col); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } };
    // warmes Licht in drei Stufen (pixelig, kein weicher Verlauf)
    const glow = (cx, cy, r, rgb, a) => { for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - cx, y - cy) / r; if (d < 1) { const k = d < 0.35 ? 1 : d < 0.68 ? 0.6 : 0.28; g.fillStyle = 'rgba(' + rgb + ',' + (a * k).toFixed(3) + ')'; g.fillRect(x, y, 1, 1); } } };
    const vig = () => { for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const d = Math.max(Math.abs(x - 23.5), Math.abs(y - 23.5)) / 24; if (d > 0.8) { g.fillStyle = 'rgba(20,10,4,' + (d > 0.93 ? 0.34 : 0.18) + ')'; g.fillRect(x, y, 1, 1); } } };
    fn({ g, R, P, bands, ell, line, glow, vig });
    return c;
  }
  // Münzstapel: n Münzen, Mitte x, Boden y
  const coins = (D, x, y, n) => { const { R, P } = D; for (let i = 0; i < n; i++) { const yy = y - i * 2; R(x - 3, yy - 1, 7, 2, i % 2 ? '#c8962e' : '#b8862a'); P(x - 3, yy, '#7a5418'); P(x + 3, yy, '#7a5418'); R(x - 2, yy, 5, 1, '#8a6020'); } const ty = y - n * 2; R(x - 3, ty, 7, 2, '#f0c860'); R(x - 2, ty - 1, 5, 1, '#f0c860'); R(x - 2, ty, 3, 1, '#fff0a0'); P(x + 2, ty + 1, '#d0a040'); };
  // Messingrohr entlang einer Achse (a→b), Radius r; Licht von oben links
  const tube = (D, ax, ay, bx, by, r0, r1) => { const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L; for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const px = x + 0.5 - ax, py = y + 0.5 - ay, t = px * ux + py * uy, d = px * -uy + py * ux; if (t < 0 || t > L) continue; const r = r0 + (r1 - r0) * t / L; if (Math.abs(d) > r) continue; const k = d / r; D.P(x, y, k < -0.55 ? '#f6d880' : k < 0.05 ? '#d8aa48' : k < 0.6 ? '#a87a28' : '#6a4a14'); } };
  // Wollfaden als Wellenlinie
  const thread = (D, pts) => { for (let i = 0; i < pts.length - 1; i++) { D.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], '#2f58b8'); D.line(pts[i][0], pts[i][1] - 1, pts[i + 1][0], pts[i + 1][1] - 1, '#6f9af0'); } };
  const woolBall = (D, cx, cy, r) => { D.ell(cx, cy, r, r, '#2f58b8'); D.ell(cx - 1, cy - 1, r - 1, r - 1, '#4a76d8'); D.line(cx - r + 1, cy, cx + 1, cy - r + 1, '#7aa2f2'); D.line(cx - r + 2, cy + 1, cx + r - 1, cy - 2, '#2a4a98'); D.P(cx - 1, cy - r + 1, '#b0c8ff'); };

  const SCENES = {
    // Bushaltestelle: fünf Zwerge von hinten auf der Bank, Blick auf die alten Gleise, einer hält eine winzige Laterne
    halt: D => { const { R, P, bands, line, glow, vig } = D;
      bands(0, 24, ['#1e2648', '#2a3458', '#3e4468', '#5e5470', '#8a6470', '#c07e66', '#e0a070']);
      for (const [x, y] of [[4, 3], [11, 6], [19, 2], [27, 5], [33, 2], [8, 11], [38, 8]]) P(x, y, '#f4e8c0'); P(19, 1, '#8a90b0');
      for (let x = 0; x < W; x++) { const h = 19 + Math.round(2 * Math.sin(x * 0.21) + Math.sin(x * 0.53)); R(x, h, 1, 26 - h, '#3a3c56'); }
      R(0, 23, W, 2, '#8a8aa0'); R(0, 25, W, 2, '#6e6a78');
      R(0, 26, W, 22, '#4a4038'); for (let i = 0; i < 40; i++) P((i * 17) % 48, 27 + (i * 7) % 20, i % 3 ? '#5a4e44' : '#3a322c');
      for (let x = 1; x < W; x += 5) R(x, 28, 3, 5, '#5a3a24');
      R(0, 29, W, 1, '#9a9aa4'); R(0, 28, W, 1, '#c8b8a0'); R(0, 32, W, 1, '#9a9aa4'); R(0, 31, W, 1, '#c8b8a0');
      // Haltestellen-Schild: gelber Kreis mit grünem Rand und H
      R(42, 10, 2, 37, '#7a7a84'); R(42, 10, 1, 37, '#a8a8b0');
      D.ell(43, 7, 5, 5, '#2e7a3e'); D.ell(43, 7, 4, 4, '#f0cc40'); R(41, 5, 1, 5, '#2e7a3e'); R(44, 5, 1, 5, '#2e7a3e'); R(42, 7, 2, 1, '#2e7a3e'); P(41, 4, '#fff0a0');
      // fünf Zwerge (von hinten): Zipfelmütze, Rücken, Ohren
      const hats = [['#c0402a', '#e06a4a'], ['#3a5aa8', '#6a8ad8'], ['#3a8a4a', '#6ab06a'], ['#d8a83a', '#f0d070'], ['#7a4a9a', '#a87ac8']], coats = ['#6a4a34', '#5a5e6a', '#7a5a3a', '#4e5a4a', '#6a5040'];
      [5, 12, 19, 26, 33].forEach((x, i) => { const top = 21 + (i % 2); R(x, 29, 7, 6, coats[i]); R(x, 29, 1, 6, '#2a1a10'); R(x + 6, 29, 1, 6, '#2a1a10'); R(x + 1, 29, 5, 1, '#8a7058');
        P(x, 27, '#e8b090'); P(x + 6, 27, '#e8b090'); R(x + 1, 26, 5, 3, '#d8d8d0'); R(x + 1, 28, 5, 1, '#bcbcb4');
        const [hc, hl] = hats[i]; for (let k = 0; k < 6; k++) { const w = 7 - k; R(x + Math.floor(k / 2), top + 5 - k, w, 1, hc); } R(x + 1, top + 5, 1, 1, hl); R(x + 2, top + 3, 1, 1, hl); P(x + 4 + (i % 2 ? -1 : 1), top - 1, hc); P(x + 4 + (i % 2 ? -2 : 2), top - 1, hl); });
      // Laterne am Stock beim mittleren Zwerg
      line(24, 30, 29, 20, '#4a2c14'); R(28, 20, 4, 1, '#2a1a10'); R(28, 21, 4, 5, '#2a1a10'); R(29, 22, 2, 3, '#ffd27a'); P(29, 22, '#fff6c8'); R(29, 26, 2, 1, '#2a1a10');
      glow(30, 23, 14, '255,196,110', 0.42);
      // Banklehne im Vordergrund
      R(2, 34, 44, 4, '#8a5a30'); R(2, 34, 44, 1, '#c08a50'); R(2, 37, 44, 1, '#5a3618'); R(2, 39, 44, 3, '#7a4e28'); R(2, 39, 44, 1, '#b07a44'); R(2, 41, 44, 1, '#4a2c14');
      for (const x of [5, 23, 41]) R(x, 38, 2, 10, '#3a2210'); R(2, 34, 1, 8, '#4a2c14'); R(45, 34, 1, 8, '#4a2c14');
      P(30, 34, '#f0c890'); P(27, 39, '#e0b880'); vig(); },

    // Milos Theke: sauber gestapelte Münzen, daneben ein Faden blaue Wolle
    theke: D => { const { R, P, bands, glow, vig } = D;
      bands(0, 22, ['#2a180c', '#34200f', '#3c2614']);
      R(0, 8, W, 2, '#6a4424'); R(0, 8, W, 1, '#8a5c30'); R(0, 17, W, 2, '#6a4424'); R(0, 17, W, 1, '#8a5c30');
      for (const [x, col, h] of [[3, '#7aa0a0', 5], [9, '#c06a4a', 4], [14, '#d8c070', 6], [31, '#7aa0a0', 5], [37, '#a85a8a', 4], [42, '#80a860', 6]]) { R(x, 8 - h, 4, h, col); P(x, 8 - h, '#f0e8d0'); R(x + 1, 8 - h + 1, 1, h - 2, 'rgba(255,255,255,.35)'); }
      for (const [x, col] of [[5, '#5a7aa0'], [12, '#c89a3a'], [24, '#8a3a2a'], [36, '#6a8a5a']]) { R(x, 12, 5, 5, col); R(x, 12, 5, 1, '#f0e0b0'); }
      bands(22, 44, ['#9a6634', '#8e5c2e', '#86562a', '#7c4e26', '#744822']);
      for (const y of [27, 33, 39]) R(0, y, W, 1, '#5e3a1a'); for (const [x, y] of [[8, 25], [30, 30], [16, 36], [40, 41]]) R(x, y, 4, 1, '#a87440');
      R(0, 44, W, 4, '#4a2c14'); R(0, 44, W, 1, '#c08a50');
      glow(14, 4, 34, '255,200,120', 0.36);
      // Schatten unter den Stapeln
      R(8, 38, 26, 2, 'rgba(40,20,8,.45)');
      coins(D, 12, 37, 6); coins(D, 20, 37, 8); coins(D, 28, 37, 5);
      // eine Münze flach davor
      D.ell(16, 41, 3, 1, '#d8a83a'); R(15, 40, 2, 1, '#fff0a0');
      // blauer Wollfaden
      thread(D, [[33, 41], [36, 38], [35, 35], [38, 33], [42, 34], [44, 31], [47, 29]]);
      P(32, 42, '#2f58b8'); vig(); },

    // Weg am Hang: kleine Stiefelabdrücke, Punkte eines Gehstocks, Bank auf halber Höhe mit blauem Wollknäuel
    hang: D => { const { R, P, bands, glow, vig } = D;
      bands(0, 16, ['#5a6aa0', '#8a7ea0', '#c89088', '#eab07a', '#f6d08a']);
      for (let x = 0; x < W; x++) { const h = 12 + Math.round(2 * Math.sin(x * 0.17 + 1) + Math.sin(x * 0.41)); R(x, h, 1, 18 - h, '#8a90a8'); }
      for (let x = 0; x < W; x++) { const h = 15 + Math.round(1.5 * Math.sin(x * 0.12)); R(x, h, 1, 5, '#6a8a6a'); }
      bands(18, 48, ['#7aa04a', '#6a943e', '#5e8a38', '#527e32', '#4a742e', '#426a2a']);
      // Weg von unten links nach oben rechts
      for (let y = 18; y < W; y++) { const t = (y - 18) / 30, cx = 38 - t * 24, w = 2 + t * 10; R(cx - w / 2, y, w, 1, y % 3 ? '#b08858' : '#a07c4e'); P(cx - w / 2, y, '#7a5a34'); P(cx + w / 2, y, '#8a6a3c'); }
      // Stiefelabdrücke (klein, wechselnd) und Stockpunkte daneben
      for (let k = 0; k < 7; k++) { const y = 46 - k * 4, t = (y - 18) / 30, cx = Math.round(38 - t * 24), big = t > 0.45, off = k % 2 ? -2 : 1; R(cx - 2 + off, y - (big ? 3 : 2), 2, big ? 3 : 2, '#4a2c14'); if (big) P(cx - 2 + off, y, '#5e3e22');
        P(cx + Math.round(3 + t * 3), y - 1, '#2a1808'); }
      // Gräser und Blumen im Abendlicht
      for (let i = 0; i < 30; i++) { const x = (i * 23) % 48, y = 20 + (i * 11) % 27, t = (y - 18) / 30, cx = 38 - t * 24; if (Math.abs(x - cx) < 3 + t * 6) continue; P(x, y, i % 4 ? '#a8c45a' : (i % 8 ? '#f0e070' : '#e8a0b0')); P(x, y + 1, '#3e6428'); }
      // Bank auf halber Höhe (rechts vom Weg)
      R(34, 25, 12, 2, '#9a6634'); R(34, 25, 12, 1, '#c89050'); R(34, 22, 12, 1, '#8a5a30'); R(34, 21, 12, 1, '#b07a44'); R(35, 22, 1, 3, '#5a3618'); R(44, 22, 1, 3, '#5a3618');
      R(35, 27, 1, 3, '#4a2c14'); R(44, 27, 1, 3, '#4a2c14'); R(34, 30, 12, 1, 'rgba(30,40,10,.35)');
      woolBall(D, 40, 22, 3); D.line(43, 23, 44, 27, '#2f58b8'); P(45, 28, '#2f58b8');
      glow(44, 8, 30, '255,196,110', 0.4); vig(); },

    // Idas Schreibtisch: Lade mit Schlüssel offen, Schloss ohne Kratzer, frischer Tintenfleck
    tisch: D => { const { R, P, bands, glow, vig } = D;
      bands(0, 18, ['#4a3028', '#54362c', '#5e3e30']); for (let x = 2; x < W; x += 6) R(x, 0, 2, 18, 'rgba(30,14,8,.22)');
      R(26, 2, 12, 10, '#6a4424'); R(27, 3, 10, 8, '#c8b898'); R(28, 7, 8, 4, '#7a9a6a'); R(30, 5, 3, 2, '#e8d8a0');
      bands(18, 27, ['#a06a36', '#94602e', '#8a5a2c']); R(0, 18, W, 1, '#c89050'); R(0, 26, W, 1, '#4a2c14');
      // Papier, Tintenfass, Feder, Tintenfleck
      R(14, 19, 11, 6, '#f2e6c8'); for (const y of [20, 22, 24]) R(15, y, 8, 1, '#a89878'); R(24, 19, 1, 6, '#cbbf9e');
      R(39, 14, 5, 6, '#1e2440'); R(40, 13, 3, 1, '#3a4060'); P(40, 15, '#6a7aa0'); D.line(41, 13, 46, 6, '#e8e0d0'); D.line(42, 13, 46, 8, '#c8c0b0');
      D.ell(33, 22, 4, 2, '#18264e'); D.ell(36, 24, 2, 1, '#18264e'); P(29, 21, '#18264e'); R(31, 21, 3, 1, '#5a7ac8'); P(32, 20, '#9ab4f0');
      // Schreibtisch-Front, Lade herausgezogen
      R(0, 27, W, 21, '#6a4022'); R(0, 27, W, 1, '#3a200e');
      R(9, 28, 30, 4, '#24120a'); R(10, 28, 28, 2, '#3a2214'); R(12, 29, 6, 1, '#e8dcc0'); R(20, 29, 4, 1, '#d0b070');
      R(8, 32, 32, 11, '#9a6634'); R(8, 32, 32, 1, '#c89050'); R(8, 42, 32, 1, '#4a2c14'); R(8, 32, 1, 11, '#b07a44'); R(39, 32, 1, 11, '#5a3618');
      // blankes Messingschloss mit Schlüssel
      R(21, 35, 6, 6, '#c89a3a'); R(21, 35, 6, 1, '#f6d880'); R(26, 35, 1, 6, '#8a6420'); P(22, 36, '#fff4c0'); R(23, 37, 2, 2, '#2a1808');
      R(23, 37, 2, 5, '#e0b040'); R(22, 42, 4, 3, '#e0b040'); R(23, 43, 2, 1, '#6a4022'); P(22, 42, '#fff0a0');
      R(8, 43, 32, 2, 'rgba(20,10,4,.4)');
      // Schreibtischlampe (grüner Schirm)
      R(5, 12, 9, 3, '#2e6a3e'); R(4, 14, 11, 1, '#1e4a2a'); R(6, 12, 5, 1, '#5aa06a'); R(9, 15, 1, 4, '#c89a3a'); R(7, 19, 5, 1, '#8a6420');
      glow(9, 17, 22, '255,206,128', 0.45); P(13, 30, '#e8c890'); vig(); },

    // Idas Mantel an der Garderobe: Zettel in der Tasche
    mantel: D => { const { R, P, bands, glow, vig } = D;
      bands(0, 36, ['#b8946a', '#c4a074', '#c8a878', '#c4a274']); for (let x = 1; x < W; x += 5) R(x, 0, 1, 36, '#ae8a60');
      R(0, 36, W, 12, '#6a4022'); R(0, 36, W, 1, '#c08a50'); R(0, 37, W, 1, '#4a2c14'); for (let x = 3; x < W; x += 12) R(x, 39, 8, 7, '#5e381c');
      // Wandlampe
      R(42, 3, 4, 5, '#c89a3a'); R(41, 2, 6, 1, '#8a6420'); R(43, 4, 2, 3, '#fff0b0');
      // Hakenleiste
      R(2, 6, 44, 3, '#6a4022'); R(2, 6, 44, 1, '#a06a36'); for (const x of [8, 23, 37]) { R(x, 9, 2, 2, '#c89a3a'); P(x, 9, '#f6d880'); }
      // Hut am linken Haken, Schal am rechten
      R(4, 10, 10, 2, '#3a3a4a'); R(6, 7, 6, 3, '#3a3a4a'); R(6, 9, 6, 1, '#c8583a'); P(7, 7, '#5a5a6a');
      R(37, 11, 3, 18, '#26306a'); R(38, 11, 1, 18, '#3a4a8a'); for (let y = 13; y < 29; y += 4) R(37, y, 3, 1, '#c8583a'); R(36, 29, 5, 2, '#26306a');
      // Mantel (koralle)
      for (let y = 11; y < 46; y++) { const t = (y - 11) / 35, w = Math.round(14 + t * 10), x = 24 - Math.floor(w / 2); R(x, y, w, 1, '#c4563a'); P(x, y, '#7a2e1c'); P(x + w - 1, y, '#7a2e1c'); if (y > 12) P(x + 2, y, '#d8704e'); }
      R(19, 11, 10, 2, '#a8442e'); R(21, 11, 2, 7, '#e88a66'); R(25, 11, 2, 7, '#a03a24'); R(23, 13, 2, 33, '#9a3a26');
      for (const y of [19, 26, 33, 40]) { R(25, y, 2, 2, '#e8d4a0'); P(25, y, '#fff4d0'); }
      R(14, 43, 20, 3, 'rgba(60,20,10,.25)');
      // Tasche mit Zettel
      R(27, 30, 7, 6, '#a8442e'); R(27, 30, 7, 1, '#7a2e1c');
      R(28, 25, 5, 6, '#f6ecd2'); R(29, 24, 4, 1, '#f6ecd2'); R(32, 25, 1, 6, '#d6c8a8'); R(29, 26, 3, 1, '#2a3a8a'); P(29, 28, '#2a3a8a'); P(31, 28, '#2a3a8a'); R(30, 27, 1, 2, '#c03030'); P(30, 30, '#c03030');
      glow(44, 6, 36, '255,200,120', 0.38); vig(); },

    // Festkasse gezählt: offene Blechkasse, Münzstapel, Kassenbuch, grüne Bank-Lampe
    alle: D => { const { R, P, bands, glow, vig } = D;
      bands(0, 20, ['#1e2a22', '#26342a', '#2e3e30']); R(0, 6, W, 1, '#3e5040'); R(0, 13, W, 1, '#3e5040');
      bands(20, 48, ['#4a6a52', '#42604a', '#3a5642', '#344e3c']); R(0, 20, W, 1, '#c89a3a'); R(0, 21, W, 1, '#8a6420');
      // Kassenbuch links
      R(3, 26, 17, 13, '#f2e6c8'); R(11, 26, 1, 13, '#c8b898'); for (const y of [28, 31, 34]) { R(5, y, 5, 1, '#5a5a6a'); R(13, y, 5, 1, '#5a5a6a'); } for (const [x, y] of [[9, 28], [9, 31], [9, 34], [17, 28], [17, 31], [17, 34]]) { P(x - 1, y, '#2e7a3e'); P(x, y - 1, '#2e7a3e'); }
      R(3, 39, 17, 1, '#a89878');
      // offene Blechkasse
      R(24, 18, 18, 8, '#7a8a98'); R(24, 18, 18, 1, '#b8c8d4'); R(25, 19, 16, 6, '#5a6a78'); R(31, 21, 4, 2, '#c8a040');
      R(23, 26, 20, 10, '#8a9aa8'); R(23, 26, 20, 1, '#d0dce4'); R(24, 27, 18, 3, '#3a4450'); for (let x = 25; x < 41; x += 3) { R(x, 27, 2, 2, '#f0c860'); P(x, 27, '#fff0a0'); }
      R(23, 35, 20, 1, '#4a5662'); R(31, 31, 4, 3, '#c89a3a'); P(32, 32, '#2a1808');
      coins(D, 8, 46, 3); coins(D, 15, 46, 4); coins(D, 39, 46, 3); coins(D, 45, 46, 2);
      // grüne Bank-Lampe
      R(4, 5, 12, 4, '#2e6a3e'); R(3, 8, 14, 1, '#1e4a2a'); R(5, 5, 6, 1, '#6ab07a'); R(9, 9, 2, 8, '#c89a3a'); R(6, 17, 8, 2, '#8a6420');
      glow(10, 12, 26, '255,210,130', 0.42); vig(); },

    // im Sternwarten-Turm (Erzähler): Kuppel mit offenem Spalt, Fernrohr, Laterne
    turm: D => { const { R, P, glow, vig } = D;
      R(0, 0, W, W, '#141a30');
      for (let y = 0; y < 34; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - 24, y - 34) / 34; if (d < 1) P(x, y, d > 0.92 ? '#3a2c24' : (Math.round(Math.atan2(y - 34, x - 24) * 6) % 2 ? '#2a2a3e' : '#24243a')); }
      R(19, 1, 10, 30, '#0c1028'); for (const [x, y] of [[21, 4], [26, 8], [23, 13], [27, 18], [20, 22]]) P(x, y, '#fff6d0'); P(24, 6, '#a8b0e0'); R(18, 1, 1, 30, '#5a4434'); R(29, 1, 1, 30, '#5a4434');
      R(0, 34, W, 14, '#4a3020'); R(0, 34, W, 1, '#8a5a30'); for (let x = 0; x < W; x += 7) R(x, 35, 1, 13, '#3a2416');
      // Fernrohr auf Dreibein
      tube(D, 9, 31, 28, 12, 2.6, 2.0); D.ell(28, 12, 2, 2, '#5a3e10'); P(28, 12, '#a8c8f0');
      D.line(17, 25, 12, 40, '#5a3618'); D.line(17, 25, 22, 40, '#5a3618'); D.line(17, 25, 17, 41, '#4a2c14');
      // Laterne und Kassette am Boden
      R(34, 36, 5, 6, '#2a1a10'); R(35, 37, 3, 4, '#ffd27a'); P(35, 37, '#fff6c8'); R(35, 35, 3, 1, '#2a1a10');
      R(40, 39, 6, 4, '#8a96a2'); R(40, 39, 6, 1, '#c8d4dc');
      glow(36, 39, 18, '255,196,110', 0.45); vig(); },

    // Fernrohr: Messing, kleines Schild
    fernrohr: D => { const { R, P, bands, glow, vig } = D;
      bands(0, 48, ['#10162e', '#161e3a', '#1e2444', '#2a2a46']); for (const [x, y] of [[6, 4], [40, 7], [33, 2], [12, 14], [44, 20], [3, 30]]) P(x, y, '#fff6d0');
      tube(D, 2, 44, 39, 7, 5.2, 3.4); for (const t of [0.3, 0.62]) { const x = 2 + 37 * t, y = 44 - 37 * t; D.line(x - 4, y - 3, x + 3, y + 4, '#5a3e10'); }
      D.ell(38, 6, 3, 3, '#5a3e10'); D.ell(38, 6, 2, 2, '#7aa0d0'); P(37, 5, '#e0f0ff');
      // Messingschild mit Gravur
      R(14, 36, 14, 8, '#6a4a14'); R(15, 37, 12, 6, '#e0b858'); R(15, 37, 12, 1, '#fff0b0'); for (const y of [39, 41]) R(17, y, y === 39 ? 8 : 5, 1, '#6a4a14'); P(16, 38, '#8a6420'); P(26, 42, '#8a6420');
      glow(18, 34, 24, '255,200,120', 0.4); vig(); },

    // Signallampe: Linse mit Sprung, Uhrwerk an der Seite
    lampe: D => { const { R, P, bands, glow, vig } = D;
      bands(0, 48, ['#2a1c14', '#30201a', '#382418', '#3e2a1a']); R(0, 40, W, 8, '#4a3020'); R(0, 40, W, 1, '#8a5a30');
      R(10, 10, 26, 30, '#3a4048'); R(10, 10, 26, 2, '#6a7480'); R(10, 38, 26, 2, '#22262c'); R(34, 10, 2, 30, '#22262c');
      D.ell(23, 25, 10, 10, '#1e2228'); D.ell(23, 25, 9, 9, '#c89a3a'); D.ell(23, 25, 7, 7, '#e8c070'); D.ell(23, 25, 5, 5, '#f6dc90'); D.ell(21, 22, 2, 2, '#fff6d0');
      // Sprung in der Linse
      D.line(16, 19, 20, 24, '#fffbe8'); D.line(20, 24, 19, 28, '#fffbe8'); D.line(20, 24, 27, 27, '#fffbe8'); D.line(27, 27, 30, 31, '#fffbe8'); P(17, 20, '#6a5020'); P(28, 28, '#6a5020');
      // Uhrwerk rechts
      D.ell(40, 20, 4, 4, '#a87a28'); D.ell(40, 20, 2, 2, '#5a3e10'); for (let a = 0; a < 8; a++) P(40 + Math.round(Math.cos(a * 0.785) * 5), 20 + Math.round(Math.sin(a * 0.785) * 5), '#c89a3a');
      D.ell(41, 30, 3, 3, '#8a6420'); P(41, 30, '#3a2410'); R(17, 5, 12, 5, '#3a4048'); R(20, 3, 6, 2, '#2a2e34');
      glow(23, 25, 22, '255,196,110', 0.3); vig(); },

    // Blechkassette: Arthurs Schrift auf dem Deckel, Vorhängeschloss
    kassette: D => { const { R, P, bands, glow, vig } = D;
      bands(0, 48, ['#2a1c12', '#342214', '#3c2818', '#46301c']);
      R(0, 34, W, 14, '#6a4424'); R(0, 34, W, 1, '#a06a36'); for (const y of [39, 44]) R(0, y, W, 1, '#55361c');
      R(7, 14, 34, 22, '#7e8a96'); R(7, 14, 34, 2, '#c8d4dc'); R(7, 34, 34, 2, '#4a5460'); R(7, 14, 1, 22, '#a8b4c0'); R(40, 14, 1, 22, '#4a5460');
      R(9, 17, 30, 15, '#9aa6b2'); for (let i = 0; i < 6; i++) P(10 + i * 5, 31, '#7a8692');
      // Handschrift (zwei Zeilen) in dunkler Tinte
      const w1 = [[11, 20, 4], [16, 20, 2], [19, 21, 5], [25, 20, 3], [29, 21, 6]], w2 = [[11, 25, 5], [17, 25, 3], [21, 26, 4], [26, 25, 7]];
      for (const [x, y, w] of w1.concat(w2)) { for (let k = 0; k < w; k++) P(x + k, y + (k % 3 === 1 ? -1 : 0), '#2a2a4a'); }
      // Vorhängeschloss
      R(21, 33, 6, 1, '#8a6420'); R(21, 30, 1, 4, '#8a6420'); R(26, 30, 1, 4, '#8a6420'); R(20, 34, 8, 7, '#c89a3a'); R(20, 34, 8, 1, '#f6d880'); R(23, 36, 2, 3, '#2a1808'); P(21, 35, '#fff0b0');
      glow(16, 10, 30, '255,200,120', 0.42); vig(); },

    // 27B-FILM: Bankschalter (Spur „quill“, Schlussbild im Spuren-Filmchen): Messinggitter, grüner Marmor, Beleg 600, Münzen, Uhr 5:58
    quill: D => { const { R, P, bands, line, glow, vig, ell } = D;
      bands(0, 26, ['#3a2a1c', '#42301f', '#4a3622']); for (let x = 2; x < W; x += 6) R(x, 0, 1, 26, 'rgba(20,10,4,.25)');
      ell(39, 8, 6, 6, '#8a6420'); ell(39, 8, 5, 5, '#f2ead2'); line(39, 8, 39, 4, '#1c1410'); line(39, 8, 36, 9, '#1c1410'); P(39, 8, '#c8342c');
      for (let x = 1; x < W; x += 4) { R(x, 10, 1, 16, '#c89a3a'); P(x, 10, '#f6d880'); } R(0, 9, W, 2, '#8a6420'); R(0, 9, W, 1, '#f6d880'); for (let k = 0; k < 6; k++) { const x = 4 + k * 8; R(x, 6, 3, 3, '#c89a3a'); P(x + 1, 6, '#fff0b0'); }
      bands(26, 48, ['#4e665c', '#46604f', '#3e5848', '#385042']); R(0, 26, W, 1, '#8aa290'); line(3, 33, 20, 30, '#6a8070'); line(20, 30, 34, 37, '#5e7464'); line(30, 44, 46, 40, '#5e7464');
      R(5, 30, 24, 15, 'rgba(10,20,16,.45)'); R(4, 29, 24, 15, '#f2e8cc'); R(4, 29, 24, 1, '#fffbea'); R(5, 31, 22, 2, '#2e6a5a');
      const dig = { 6: ['###', '#  ', '###', '# #', '###'], 0: ['###', '# #', '# #', '# #', '###'] }; [[6, 7], [0, 11], [0, 15]].forEach(([d, x]) => dig[d].forEach((r, j) => { for (let i = 0; i < 3; i++) if (r[i] === '#') P(x + i, 35 + j, '#1e2a5a'); })); R(20, 35, 1, 5, '#1e2a5a'); R(20, 35, 3, 1, '#1e2a5a'); R(20, 39, 3, 1, '#1e2a5a'); R(22, 37, 1, 3, '#1e2a5a');
      for (let a = 0; a < 6.28; a += 0.3) P(22 + Math.round(Math.cos(a) * 4), 41 + Math.round(Math.sin(a) * 2), '#b82a2a');
      for (const [x, n] of [[34, 5], [41, 7], [37, 3]]) for (let i = 0; i < n; i++) { const y = 44 - i * 2; R(x - 3, y - 1, 7, 2, i % 2 ? '#c8962e' : '#b8862a'); R(x - 2, y - 2, 5, 1, '#f0c860'); }
      glow(39, 8, 12, '255,240,200', 0.2); glow(20, 20, 30, '255,206,128', 0.3); vig(); },

    // ===== K3-P3: Orts-Spuren Kapitel 3 (Schlüssel = ort aus i18n-k3.js) =====
    // Werkstor: Gitter, frisch geölte Kette mit Schloss, im Staub drei schmale Radspuren und Kohlenstaub
    werktor: D => { const { R, P, bands, line, glow, vig } = D;
      bands(0, 26, ['#2a3050', '#3a3e5c', '#56506a', '#806472', '#b47c6a', '#dca070']);
      for (let x = 0; x < W; x++) { const h = 20 + Math.round(1.5 * Math.sin(x * 0.3) + Math.sin(x * 0.7)); R(x, h, 1, 27 - h, '#33344a'); }
      R(30, 9, 4, 14, '#5a3c34'); R(30, 9, 1, 14, '#7a5446'); R(29, 7, 6, 2, '#44302a'); P(31, 5, '#8a8a96'); P(32, 3, '#a0a0aa');   // Schlot von Kessel 3, dünner Rauch
      R(0, 26, W, 22, '#6a6258'); for (let i = 0; i < 60; i++) P((i * 13) % 48, 27 + (i * 11) % 21, i % 3 ? '#7a7268' : '#565048');
      for (const x of [17, 23, 29]) { for (let y = 30; y < 48; y++) { const xx = x + Math.round((y - 30) * (x - 23) * 0.12); P(xx, y, '#3a342e'); if (y % 3) P(xx + 1, y, '#4a443c'); } }
      for (const [x, y] of [[20, 36], [26, 33], [21, 42], [27, 44], [24, 39], [19, 46]]) P(x, y, '#1a1816');
      for (let x = 1; x < W; x += 5) { R(x, 4, 2, 27, '#22242a'); R(x, 4, 1, 27, '#44484e'); P(x, 3, '#8a6a2a'); P(x + 1, 2, '#c8a046'); }
      R(0, 8, W, 2, '#22242a'); R(0, 8, W, 1, '#4a4e56'); R(0, 28, W, 2, '#22242a'); R(0, 28, W, 1, '#4a4e56'); R(22, 4, 4, 27, '#16181c'); R(23, 4, 1, 27, '#3a3e46');
      const ch = [[14, 17], [16, 19], [18, 20], [20, 21], [22, 21], [24, 21], [26, 21], [28, 20], [30, 19], [32, 17]]; ch.forEach(([x, y], i) => { R(x, y, 2, 2, i % 2 ? '#c8ced4' : '#8e969e'); P(x, y, '#f4f8fa'); P(x + 1, y + 1, '#5a626a'); });
      R(21, 23, 6, 6, '#c89a3a'); R(21, 23, 6, 1, '#f6d880'); R(21, 28, 6, 1, '#8a6420'); R(22, 21, 1, 3, '#8e969e'); R(25, 21, 1, 3, '#8e969e'); R(22, 20, 4, 1, '#c8ced4'); R(23, 25, 2, 2, '#2a1808'); P(22, 24, '#fff0b0');
      glow(38, 22, 16, '255,200,120', 0.30); vig(); },

    // Stempeluhr im Pförtnerhaus: dreihundert leere Fächer, in Fach 117 steckt eine Karte; die Uhr zeigt 5:58
    stempeluhr: D => { const { R, P, bands, line, glow, vig, ell } = D;
      bands(0, 48, ['#3a2a1c', '#42301f', '#4a3622', '#523c26']);
      R(1, 3, 29, 41, '#2a1c10'); R(1, 3, 29, 1, '#6a4a2a');
      for (let j = 0; j < 8; j++) for (let i = 0; i < 7; i++) { const x = 2 + i * 4, y = 5 + j * 5; R(x, y, 3, 4, '#160e08'); R(x, y + 3, 3, 1, '#5a3e22'); if ((i * 7 + j * 3) % 11 === 0) P(x + 1, y + 1, '#3a2a1a'); }
      { const x = 2 + 4 * 4, y = 5 + 3 * 5; R(x, y - 2, 3, 6, '#f6ecc8'); R(x, y - 2, 3, 1, '#ffffff'); P(x + 1, y, '#3a3450'); P(x + 1, y + 2, '#3a3450'); P(x, y + 1, '#8a8098'); }
      R(13, 0, 7, 3, '#c89a3a'); P(14, 1, '#4a3414'); P(16, 1, '#4a3414'); P(18, 1, '#4a3414');
      R(32, 8, 15, 34, '#6a4426'); R(32, 8, 15, 1, '#a06a36'); R(32, 8, 1, 34, '#8a5a30'); R(46, 8, 1, 34, '#3a2412'); R(32, 41, 15, 1, '#3a2412');
      ell(39, 17, 6, 6, '#8a6420'); ell(39, 17, 5, 5, '#f2ead2'); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; P(39 + Math.round(Math.cos(a) * 4), 17 + Math.round(Math.sin(a) * 4), '#5a4a3a'); }
      line(39, 17, 38, 20, '#1c1410'); line(39, 17, 38, 13, '#1c1410'); P(39, 17, '#c8342c');
      R(35, 27, 9, 3, '#1c1410'); R(35, 27, 9, 1, '#c89a3a'); R(37, 25, 5, 3, '#f6ecc8'); P(38, 26, '#3a3450'); R(34, 33, 11, 6, '#4a2e18'); R(38, 34, 3, 3, '#c89a3a'); P(38, 34, '#fff0b0');
      glow(18, 20, 13, '255,214,140', 0.42); glow(39, 16, 13, '255,200,120', 0.24); vig(); },

    // Wegweiser an der Kreuzung: Kreidestriche auf Augenhöhe, drei Löcher im Dreieck, rot-weißer Pflock
    kreuzung: D => { const { R, P, bands, line, glow, vig } = D;
      bands(0, 30, ['#27304e', '#34406a', '#4a5a86', '#6a7a9a', '#96a0a8', '#c0c0a8']);
      for (const [x, y] of [[5, 4], [14, 7], [40, 3], [44, 10], [31, 5]]) P(x, y, '#f4e8c0');
      for (let x = 0; x < W; x++) { const h = 24 + Math.round(2 * Math.sin(x * 0.17) + Math.sin(x * 0.6)); R(x, h, 1, 31 - h, '#2c3c34'); }
      R(0, 30, W, 18, '#4a6a34'); for (let i = 0; i < 70; i++) P((i * 17) % 48, 30 + (i * 7) % 18, i % 3 ? '#5c7e3c' : '#3a5628');
      R(0, 38, 14, 10, '#8a7a5e'); for (let i = 0; i < 12; i++) P((i * 5) % 14, 38 + (i * 3) % 10, '#a0907a'); for (let y = 38; y < 48; y++) P(14 + ((y * 3) % 2), y, '#6a5c44');
      R(21, 0, 5, 40, '#e8e2d0'); R(21, 0, 1, 40, '#ffffff'); R(25, 0, 1, 40, '#a8a290'); R(20, 39, 7, 2, '#5a4a38');
      R(4, 2, 18, 7, '#f0ead8'); R(4, 2, 18, 1, '#ffffff'); R(4, 8, 18, 1, '#a8a290'); P(3, 4, '#f0ead8'); P(3, 5, '#f0ead8'); P(2, 5, '#f0ead8'); for (const x of [7, 10, 13, 16]) R(x, 4, 2, 3, '#1c2230');
      R(26, 11, 20, 7, '#f0ead8'); R(26, 11, 20, 1, '#ffffff'); R(26, 17, 20, 1, '#a8a290'); P(46, 13, '#f0ead8'); P(46, 14, '#f0ead8'); P(47, 14, '#f0ead8'); for (const x of [29, 32, 35, 38, 41]) R(x, 13, 2, 3, '#1c2230');
      for (const [x, y] of [[22, 22], [24, 22], [22, 25], [23, 25], [24, 25]]) P(x, y, '#fbfaf2'); line(22, 28, 24, 28, '#fbfaf2'); P(23, 23, '#d8d6c8');
      for (const [x, y] of [[31, 36], [39, 37], [35, 43]]) { R(x, y, 2, 2, '#1c140c'); P(x, y + 2, '#2e3e22'); P(x + 2, y + 1, '#6a8a44'); }
      line(32, 37, 39, 38, 'rgba(255,255,255,.10)'); line(39, 38, 36, 43, 'rgba(255,255,255,.10)'); line(36, 43, 32, 37, 'rgba(255,255,255,.10)');
      for (let k = 0; k < 9; k++) R(42 + (k > 6 ? 1 : 0), 31 + k, 3 - (k > 6 ? 1 : 0), 1, k % 4 < 2 ? '#c8342c' : '#f2efe6'); P(42, 31, '#f08a80');
      glow(24, 22, 15, '255,220,160', 0.26); vig(); },

    // Sleepy Owl, Zimmer 4: Karte vom Tal mit roten Linien vom Werk zum Hügel, kalter Tee, Wecker auf 22:45
    motel: D => { const { R, P, bands, line, glow, vig, ell } = D;
      bands(0, 48, ['#8a5c30', '#84582e', '#7e522a', '#784e28', '#724a24']); for (const y of [11, 23, 36]) R(0, y, W, 1, '#5e3a1c');
      // Karte: groß, leicht schief
      R(3, 15, 31, 30, 'rgba(30,16,6,.45)'); R(2, 14, 31, 30, '#eadfb8'); R(2, 14, 31, 1, '#fff6d6'); R(32, 14, 1, 30, '#b8ac84'); R(2, 43, 31, 1, '#b8ac84'); for (const x of [12, 22]) R(x, 15, 1, 28, '#d8cca2');
      for (let x = 3; x < 32; x++) { const y = 37 + Math.round(1.6 * Math.sin(x * 0.45)); R(x, y, 1, 2, '#8cc4dc'); }
      R(4, 17, 9, 6, '#b9d49c'); R(20, 34, 9, 6, '#b9d49c');
      // Werk (Schlot, rot) unten links – Hügel mit Kuppel oben rechts
      R(5, 30, 7, 5, '#9c4c38'); R(9, 25, 2, 5, '#7e3a2c'); P(9, 24, '#3a3632'); R(5, 30, 7, 1, '#c8705a');
      for (let k = 0; k < 6; k++) R(21 + k, 23 - Math.min(k, 5 - k) - 1, 1, Math.min(k, 5 - k) + 2, '#7aa05c'); ell(24, 19, 2, 2, '#5ea890'); R(22, 20, 5, 2, '#8a8478');
      for (const d of [0, 1]) { line(11, 30 + d, 17, 26 + d, '#e0242c'); line(17, 26 + d, 22, 22 + d, '#e0242c'); line(11, 32 + d, 19, 31 + d, '#e0242c'); line(19, 31 + d, 24, 23 + d, '#e0242c'); }
      for (const [x, y] of [[17, 26], [19, 31]]) { R(x - 1, y - 1, 3, 3, '#fff6d6'); P(x, y, '#e0242c'); }
      // Briefkopf (zwei dicke blaue Balken)
      R(35, 34, 12, 12, '#f4eedc'); R(35, 34, 12, 1, '#ffffff'); R(36, 36, 10, 2, '#1e3a6e'); R(36, 39, 6, 1, '#1e3a6e'); for (const y of [42, 44]) R(36, y, 9, 1, '#c4bca4');
      // kalter Tee: Tasse von oben, kein Dampf, Teebeutel-Faden
      ell(40, 24, 6, 5, '#c8c4b8'); ell(40, 23, 5, 4, '#f2f0e8'); ell(40, 23, 4, 3, '#6a4426'); ell(39, 22, 2, 1, '#8a5c34'); R(46, 22, 2, 3, '#f2f0e8'); line(43, 20, 46, 16, '#f2f0e8'); R(45, 14, 3, 3, '#d8c070');
      // Wecker: großes Ziffernfeld 22:45
      R(8, 1, 28, 12, '#8a1c18'); R(8, 1, 28, 1, '#e8605a'); R(8, 12, 28, 1, '#4a0e0c'); R(10, 3, 24, 8, '#101c12'); R(6, 0, 4, 2, '#c8ccd0'); R(34, 0, 4, 2, '#c8ccd0');
      const DG = { 2: ['###', '  #', '###', '#  ', '###'], 4: ['# #', '# #', '###', '  #', '  #'], 5: ['###', '#  ', '###', '  #', '###'] };
      [[2, 12], [2, 17], [4, 24], [5, 29]].forEach(([d, x]) => DG[d].forEach((r, j) => { for (let i = 0; i < 3; i++) if (r[i] === '#') { P(x + i, 4 + j, '#7dff8a'); } })); P(22, 5, '#7dff8a'); P(22, 7, '#7dff8a');
      glow(22, 7, 14, '125,255,138', 0.16); glow(16, 28, 24, '255,204,130', 0.26); vig(); },

    // Post: die Karte an „Miss Wilma, Room 13“ – großes W mit Haken, die 13, Stempel Marrow Junction, Lindenblüte
    post: D => { const { R, P, bands, line, glow, vig, ell } = D;
      bands(0, 48, ['#6a4424', '#704828', '#764c2a', '#7c502c']); for (const y of [7, 40]) R(0, y, W, 1, '#56361a');
      R(4, 9, 42, 32, 'rgba(30,16,6,.5)'); R(3, 8, 42, 32, '#f4ebcc'); R(3, 8, 42, 1, '#fffbea'); R(44, 8, 1, 32, '#c4b68c'); R(3, 39, 42, 1, '#c4b68c');
      // Briefmarke mit Lindenblatt, gezackter Rand
      R(33, 10, 10, 12, '#fffbea'); R(34, 11, 8, 10, '#3f8a5c'); R(34, 11, 8, 1, '#7ac89a'); for (let k = 0; k < 6; k++) { P(33, 10 + k * 2, '#f4ebcc'); P(42, 11 + k * 2, '#f4ebcc'); }
      ell(38, 16, 2, 3, '#d8e8a0'); P(38, 13, '#d8e8a0'); line(38, 14, 38, 20, '#5a8a3a');
      // runder Stempel, über die Marke gedrückt
      for (let a = 0; a < 6.283; a += 0.12) { const x = 28 + Math.round(Math.cos(a) * 7), y = 17 + Math.round(Math.sin(a) * 7); P(x, y, '#3a3450'); } for (let a = 0; a < 6.283; a += 0.2) P(28 + Math.round(Math.cos(a) * 5), 17 + Math.round(Math.sin(a) * 5), '#5a5470');
      R(24, 16, 9, 1, '#3a3450'); R(25, 18, 7, 1, '#3a3450'); for (const y of [13, 17, 21]) { line(35, y, 43, y - 1, '#3a3450'); }
      // großes W mit kleinem Haken wie ein Notenschlüssel
      const tin = '#1e2a5a'; for (const d of [0, 1]) { line(6 + d, 13, 8 + d, 21, tin); line(8 + d, 21, 10 + d, 15, tin); line(10 + d, 15, 12 + d, 21, tin); line(12 + d, 21, 14 + d, 12, tin); } line(15, 12, 17, 10, tin); line(17, 10, 18, 12, tin); P(17, 13, tin); P(16, 13, tin);
      R(17, 19, 4, 2, tin); R(6, 24, 12, 2, '#8a86a0');
      // Room 13: klare Ziffern
      R(6, 29, 6, 2, '#8a86a0'); for (const d of [0, 1]) { line(15 + d, 28, 15 + d, 35, tin); } P(14, 29, tin); R(13, 35, 6, 1, tin);
      R(21, 28, 5, 2, tin); R(25, 28, 2, 8, tin); R(22, 31, 4, 2, tin); R(21, 34, 5, 2, tin);
      // Lindenblüte unten rechts (der eine Satz: „Die Linde müsste jetzt blühen“)
      line(31, 36, 40, 29, '#6a8a3a'); ell(41, 28, 2, 2, '#f6efb8'); ell(37, 30, 2, 2, '#f0e08a'); ell(34, 34, 2, 2, '#f6efb8'); P(41, 28, '#fff8d8'); ell(31, 30, 3, 2, '#6aa646'); P(29, 30, '#4f8a3a');
      glow(22, 22, 24, '255,214,150', 0.28); vig(); },

    // Gästebuch im Grand: zwei Unterschriften, fast sechzig Jahre auseinander – dasselbe A
    hotel: D => { const { R, P, bands, line, glow, vig, ell } = D;
      bands(0, 16, ['#2a3a30', '#30443a', '#364c40']); for (let x = 2; x < W; x += 6) { P(x, 4, '#c8a046'); P(x + 3, 10, '#c8a046'); }
      bands(16, 48, ['#6a2a2e', '#622628', '#5a2224', '#521e20']); R(0, 16, W, 1, '#c8a046'); R(0, 17, W, 1, '#8a6a2a');
      R(4, 21, 42, 24, 'rgba(20,8,6,.5)'); R(3, 20, 21, 24, '#efe4c2'); R(24, 20, 21, 24, '#f4ead0'); R(3, 20, 42, 1, '#fff8e0'); R(23, 20, 2, 24, '#c8b88e'); R(3, 43, 42, 1, '#b8a87e'); R(2, 21, 1, 23, '#4a2a20'); R(45, 21, 1, 23, '#4a2a20');
      for (let y = 24; y < 43; y += 4) { R(5, y, 17, 1, '#cfc09a'); R(26, y, 17, 1, '#cfc09a'); }
      R(5, 21, 8, 2, '#8a2c34'); for (const [x, w] of [[6, 2], [9, 3]]) R(x, 22, w, 0, '#fff');
      // 1927: H. Ashby, Zimmer 13
      const A = (x, y, c) => { line(x, y + 4, x + 2, y, c); line(x + 2, y, x + 4, y + 4, c); line(x + 1, y + 3, x + 4, y + 2, c); P(x + 5, y + 4, c); };
      line(6, 27, 6, 31, '#3a2a4a'); line(8, 27, 8, 31, '#3a2a4a'); P(7, 29, '#3a2a4a'); P(10, 31, '#3a2a4a'); A(12, 27, '#3a2a4a'); for (let k = 0; k < 5; k++) P(18 + k, 30 + (k % 2), '#3a2a4a');
      R(6, 35, 3, 1, '#3a2a4a'); R(10, 34, 1, 3, '#3a2a4a'); R(12, 34, 2, 1, '#3a2a4a'); R(13, 35, 1, 1, '#3a2a4a'); R(12, 36, 2, 1, '#3a2a4a'); for (let k = 0; k < 6; k++) if (k % 3 !== 2) P(6 + k, 39, '#6a5a7a');
      // 1986: N. Ashby, Zimmer 12
      line(27, 31, 27, 27, '#1e3a6e'); line(27, 27, 29, 31, '#1e3a6e'); line(29, 31, 29, 27, '#1e3a6e'); P(31, 31, '#1e3a6e'); A(33, 27, '#1e3a6e'); for (let k = 0; k < 5; k++) P(39 + k, 30 + (k % 2), '#1e3a6e');
      R(27, 35, 3, 1, '#1e3a6e'); R(31, 34, 1, 3, '#1e3a6e'); R(33, 34, 2, 1, '#1e3a6e'); R(34, 35, 1, 1, '#1e3a6e'); R(33, 36, 2, 1, '#1e3a6e'); P(35, 36, '#1e3a6e');
      // Tischglocke und Feder
      ell(39, 11, 5, 3, '#c89a3a'); ell(39, 10, 4, 3, '#e8c060'); R(34, 13, 11, 2, '#8a6420'); R(38, 6, 2, 2, '#f6d880'); P(37, 9, '#fff6c8');
      line(8, 6, 17, 17, '#f2efe6'); line(9, 6, 18, 17, '#c8c8c0'); P(18, 18, '#1c1410'); line(6, 5, 9, 8, '#f2efe6'); line(7, 4, 10, 7, '#e0e0d8');
      glow(14, 30, 11, '255,220,150', 0.18); glow(35, 30, 11, '255,220,150', 0.18); glow(24, 14, 26, '255,200,120', 0.26); vig(); },
  };
  const KEYS = Object.keys(SCENES);
  // 27B-FILM: Kapitel-3-Spuren heißen im Spiel tor, uhr, kreuz, zimmer, karte, buch (sp.id) – Bilder liegen unter dem Ortsnamen
  const ALIAS = { tor: 'werktor', uhr: 'stempeluhr', kreuz: 'kreuzung', zimmer: 'motel', karte: 'post', buch: 'hotel' }, key = k => SCENES[k] ? k : ALIAS[k] || k;
  window.SPURBILD = { KEYS, key, has: k => !!SCENES[key(k)], get(k) { k = key(k); if (!SCENES[k]) return null; return cache[k] || (cache[k] = mk(SCENES[k])); },
    copy(k, cls) { const s = this.get(k); if (!s) return null; const c = document.createElement('canvas'); c.width = W; c.height = W; if (cls) c.className = cls; c.getContext('2d').drawImage(s, 0, 0); return c; } };
})();
