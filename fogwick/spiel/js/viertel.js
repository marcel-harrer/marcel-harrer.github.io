// viertel.js – Viertel mit Namen und festem, gebautem Holzschild (wie das Trailer-Park-Schild)
// Ein Viertel entsteht erst ab Stadtstufe Markt und ab 6 gleichartigen, zusammenhängenden Gebäuden (Wohnen, Läden, Freizeit, Industrie, Höfe, Öffentliches).
// Jedes Gebäude gehört höchstens zu einem Viertel; liegen zwei Viertel-Mitten näher als 10 Felder, werden sie zusammengelegt.
// Das Schild steht fest auf einem freien Wiesenfeld am Rand des Viertels neben der Straße (nie auf Straße, Gebäude, Tür oder Besonderheit)
// und wird in der Nahansicht als Pixel-Holzschild in die Welt gezeichnet (render.js ruft VIERTEL.draw). Keine schwebenden Text-Schilder mehr.
// Nur ganz weit heraus (halbe Übersichts-Grenze) zeigen die größten Viertel (max. 5, ab 10 Gebäuden) ein dezentes, überlappungsfreies Namensschild (render.js ruft VIERTEL.ovl).
// Name bleibt stabil: Zuordnung über die gemerkten Mitglieds-Gebäude (größte Überschneidung), nicht über das „erste“ Gebäude.
// Speicher: S.flags.viertel = { [Schlüssel]: { n: Name, c: Art, own: 1 wenn vom Spieler benannt, m: [Gebäude-IDs], s: [x, y] Schildfeld } }
// API: window.VIERTEL = { list(), of(buildingId), rename(id, name), refresh(), draw(...), ovl(...), POOL }
(() => {
  const POOL = {
    wohnen: ['Maple Row', 'Elm Court', 'Willow Heights', 'Rosewood Lane', 'Cedar Park', 'Birch Hollow', 'Lilac Gardens', 'Ivy Terrace', 'Primrose Close', 'Hazel Grove', 'Juniper Way', 'Orchard View'],
    laeden: ['Main Street', 'Market Square', 'Merchant’s Row', 'High Street', 'Bargain Lane', 'Penny Lane', 'Shopkeeper’s Walk', 'Golden Arcade', 'Corner Market', 'Bazaar Row', 'Old Town Mall'],
    freizeit: ['Fairground Lane', 'Neon Boulevard', 'Jukebox Alley', 'Arcade Row', 'Starlight Strip', 'Carousel Corner', 'Funfair Walk', 'Disco Mile', 'Popcorn Plaza', 'Moonlight Promenade'],
    industrie: ['Ironworks District', 'Foundry Row', 'Millstone Yard', 'Copperfield Works', 'Sawdust Flats', 'Anvil Lane', 'Steamgate', 'Brickyard End', 'Cogwheel Corner', 'Smokestack Row'],
    hoefe: ['Harvest Fields', 'Clover Acres', 'Haystack Hollow', 'Barnyard Bend', 'Sunny Meadows', 'Wheatfield Way', 'Pumpkin Patch', 'Cornrow Farms', 'Apple Hill', 'Goose Green'],
    oeffentlich: ['Civic Center', 'Town Hall Square', 'Lantern Plaza', 'Council Green', 'Founders’ Square', 'Liberty Place', 'Fogwick Commons', 'Clocktower Square', 'Bell Square', 'Heritage Row'],
  };
  const CATMAP = { living: 'wohnen', farm: 'hoefe', shops: 'laeden', food: 'laeden', fun: 'freizeit', services: 'industrie', industry: 'industrie', public: 'oeffentlich' };
  const MIN = 6, STAGE_MIN = 1, MERGE_D = 10;   // ab 6 Gebäuden, ab Stadtstufe Markt, Mitten mind. 10 Felder auseinander
  const ART = { de: { wohnen: 'Wohnviertel', laeden: 'Einkaufsviertel', freizeit: 'Vergnügungsviertel', industrie: 'Gewerbeviertel', hoefe: 'Bauernland', oeffentlich: 'Stadtzentrum' }, en: { wohnen: 'Residential', laeden: 'Shopping', freizeit: 'Entertainment', industrie: 'Industry', hoefe: 'Farmland', oeffentlich: 'Civic' } };
  const L = () => (window.LANG === 'en' ? 'en' : 'de');
  let catOf = null, cache = [], byB = {}, key = '';
  function cats() { if (catOf) return catOf; catOf = {}; for (const c of (window.G && G.CATS) || []) for (const t of c.items) if (CATMAP[c.id]) catOf[t] = CATMAP[c.id]; delete catOf.wohnwagen; delete catOf.feld; return catOf; }   // Wohnwagen haben schon ihren Trailerpark
  const S = () => window.G && G.S;
  function store() { const s = S(); s.flags.viertel = s.flags.viertel || {}; return s.flags.viertel; }
  function gap(a, b) { const da = SIM.DB(a), db = SIM.DB(b); const gx = Math.max(0, b.x - (a.x + da.w), a.x - (b.x + db.w)), gy = Math.max(0, b.y - (a.y + da.h), a.y - (b.y + db.h)); return Math.max(gx, gy); }
  function centerOf(g) { let mx = 0, my = 0; for (const b of g) { const d = SIM.DB(b); mx += b.x + d.w / 2; my += b.y + d.h / 2; } return [mx / g.length, my / g.length]; }
  function gapTile(b, x, y) { const d = SIM.DB(b); return Math.max(Math.max(0, b.x - x, x - (b.x + d.w - 1)), Math.max(0, b.y - y, y - (b.y + d.h - 1))); }

  // ---------- Schildfeld: frei, Wiese, neben der Straße, am Rand des Viertels ----------
  function blockedSet(s) {
    const no = new Set(); for (const b of s.b) { try { const d = SIM.doorOf(b); no.add(d[0] + ',' + d[1]); } catch (e) { /* egal */ } }
    if (window.GEBIET && GEBIET.AREAS) for (const a of GEBIET.AREAS) if (a.sign) no.add(a.sign[0] + ',' + a.sign[1]);
    return no;
  }
  function tileFree(x, y, no) {
    const MW = SIM.MW, MH = SIM.MH; if (x < 1 || y < 1 || x >= MW - 1 || y >= MH - 1) return false;
    if (SIM.terrain[y * MW + x] !== 0 || SIM.occ[y * MW + x] !== 0) return false; if (!SIM.unlocked(x, y)) return false;
    if (no.has(x + ',' + y)) return false; if (window.BESONDER && BESONDER.blocks && BESONDER.blocks(x, y)) return false; return true;
  }
  const nearRoad = (x, y) => SIM.isRoad(x + 1, y) || SIM.isRoad(x - 1, y) || SIM.isRoad(x, y + 1) || SIM.isRoad(x, y - 1);
  const bldAt = (x, y) => x >= 0 && y >= 0 && x < SIM.MW && y < SIM.MH && SIM.occ[y * SIM.MW + x] > 0;
  function signOk(v, xy, no, taken) {
    if (!xy) return false; const [x, y] = xy; if (!tileFree(x, y, no) || !nearRoad(x, y)) return false;
    if (taken.some(t => Math.abs(t[0] - x) + Math.abs(t[1] - y) < 4)) return false;
    return v.g.some(b => gapTile(b, x, y) <= 2);
  }
  function pickSign(v, no, taken) {
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (const b of v.g) { const d = SIM.DB(b); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + d.w - 1); y1 = Math.max(y1, b.y + d.h - 1); }
    let best = null, bs = -1e9;
    for (let y = y0 - 2; y <= y1 + 2; y++) for (let x = x0 - 2; x <= x1 + 2; x++) {
      if (!tileFree(x, y, no) || !nearRoad(x, y)) continue; let g = 9; for (const b of v.g) { g = Math.min(g, gapTile(b, x, y)); if (!g) break; } if (g > 2) continue;
      if (taken.some(t => Math.abs(t[0] - x) + Math.abs(t[1] - y) < 4)) continue;
      // am Rand (weit weg von der Mitte), nah an einem Viertel-Gebäude; seitlich (gleiche Bildzeile) und davor keine Gebäude, damit das Schild nichts verdeckt
      let sc = Math.hypot(x + 0.5 - v.center[0], y + 0.5 - v.center[1]) * 0.6 - g * 1.5;
      for (const [i, j] of [[1, -1], [-1, 1], [1, 0], [0, 1], [1, 1]]) if (bldAt(x + i, y + j)) sc -= 3;
      for (const [i, j] of [[2, -2], [-2, 2], [-1, 0], [0, -1], [-1, -1]]) if (bldAt(x + i, y + j)) sc -= 1;   // dahinter: Schild verdeckt sonst die Fassade
      if (sc > bs) { bs = sc; best = [x, y]; }
    }
    return best;
  }

  function rebuild() {
    const s = S(); if (!s || !SIM.occ) return; const st = store(); byB = {};
    let groups = [];
    if ((s.stage || 0) >= STAGE_MIN) {
      const C = cats(), bs = s.b.filter(b => C[b.t] && !b.closed && !b.moving), n = bs.length, par = bs.map((_, i) => i);
      const find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (C[bs[i].t] === C[bs[j].t] && gap(bs[i], bs[j]) <= 2) par[find(i)] = find(j);
      const gm = {}; bs.forEach((b, i) => { (gm[find(i)] = gm[find(i)] || []).push(b); });
      groups = Object.values(gm).filter(g => g.length >= MIN).map(g => ({ g, c: C[g[0].t], center: centerOf(g) }));
      // zu nahe Mitten → zusammenlegen (die größere Gruppe gibt die Art vor)
      for (let again = true; again;) { again = false;
        for (let i = 0; i < groups.length && !again; i++) for (let j = i + 1; j < groups.length && !again; j++) {
          const a = groups[i], b = groups[j]; if (Math.hypot(a.center[0] - b.center[0], a.center[1] - b.center[1]) >= MERGE_D) continue;
          const big = a.g.length >= b.g.length ? a : b, g = a.g.concat(b.g); groups.splice(j, 1); groups[i] = { g, c: big.c, center: centerOf(g) }; again = true; } }
    }
    // Namen stabil zuordnen: gemerkte Viertel mit der größten Überschneidung (alte Stände ohne Mitgliederliste: über das Anker-Gebäude)
    groups.sort((a, b) => b.g.length - a.g.length);
    const taken = new Set(), used = new Set(Object.values(st).map(v => v.n));
    for (const v of groups) {
      const ids = new Set(v.g.map(b => b.id)); let bk = null, bo = 0;
      for (const k in st) { if (taken.has(k)) continue; const e = st[k]; const ov = e.m ? e.m.reduce((n, id) => n + (ids.has(id) ? 1 : 0), 0) : (ids.has(+k) ? 1 : 0); if (ov > bo) { bo = ov; bk = k; } }
      if (!bk) { let k = Math.min(...v.g.map(b => b.id)); while (st[k]) k++; bk = String(k);
        { const pool = POOL[v.c], h = +bk * 7 + 3; let nm = null; for (let q = 0; q < pool.length; q++) { const p = pool[(h + q) % pool.length]; if (!used.has(p)) { nm = p; break; } } nm = nm || pool[h % pool.length] + ' ' + (+bk % 9 + 2); st[bk] = { n: nm, c: v.c }; used.add(nm); } }
      taken.add(bk); v.key = bk; st[bk].m = [...ids]; if (!st[bk].own) st[bk].c = v.c;
    }
    for (const k in st) if (!taken.has(k) && !st[k].own) delete st[k];   // aufgelöste/zu kleine Viertel still vergessen (selbst benannte bleiben gemerkt)
    // Schilder: gemerktes Feld behalten, solange es gültig ist; sonst neues Feld am Rand suchen
    const no = blockedSet(s), spots = [], out = [];
    for (const v of groups) {
      const e = st[v.key]; let sp = e.s && signOk(v, e.s, no, spots) ? e.s : pickSign(v, no, spots); if (sp) { spots.push(sp); e.s = sp; } else delete e.s;
      const o = { id: +v.key, name: e.n, cat: v.c, art: ART[L()][v.c], buildings: v.g.map(b => b.id), center: v.center, sign: sp || null, own: !!e.own };
      out.push(o); for (const b of v.g) byB[b.id] = o;
    }
    cache = out;
  }
  function check() { const s = S(); if (!s || !window.SIM) return; const k = s.b.length + ':' + SIM.occVer + ':' + (s.stage || 0) + ':' + s.b.reduce((n, b) => n + (b.closed ? 1 : 0), 0); if (k !== key) { key = k; rebuild(); } }

  // ---------- Pixelschrift: eigene Retro-Bitmap-Schrift (Groß/klein, Unterlängen), wie handgemalt ----------
  const UP = {
    A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'], C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
    D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'], E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'], F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
    G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'], H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], I: ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'],
    J: ['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..'], K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'], L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
    M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'], N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'], O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'], Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'], R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
    S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'], T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'], U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'], W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'], X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
    Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'], Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
    '0': ['.##.', '#..#', '#.##', '##.#', '#..#', '#..#', '.##.'], '1': ['.#.', '##.', '.#.', '.#.', '.#.', '.#.', '###'], '2': ['.##.', '#..#', '...#', '..#.', '.#..', '#...', '####'], '3': ['###.', '...#', '...#', '.##.', '...#', '...#', '###.'],
    '4': ['#..#', '#..#', '#..#', '####', '...#', '...#', '...#'], '5': ['####', '#...', '###.', '...#', '...#', '#..#', '.##.'], '6': ['.##.', '#...', '#...', '###.', '#..#', '#..#', '.##.'], '7': ['####', '...#', '..#.', '..#.', '.#..', '.#..', '.#..'],
    '8': ['.##.', '#..#', '#..#', '.##.', '#..#', '#..#', '.##.'], '9': ['.##.', '#..#', '#..#', '.###', '...#', '...#', '.##.'],
    "'": ['#', '#', '.', '.', '.', '.', '.'], '.': ['.', '.', '.', '.', '.', '.', '#'], ',': ['.', '.', '.', '.', '.', '.', '#', '#'], '-': ['...', '...', '...', '###', '...', '...', '...'], '!': ['#', '#', '#', '#', '#', '.', '#'],
    '&': ['.##..', '#..#.', '.##..', '.#..#', '#.##.', '#..#.', '.##.#'], '?': ['.##.', '#..#', '...#', '..#.', '.#..', '....', '.#..'], ':': ['.', '.', '#', '.', '.', '#', '.'],
  };
  const LO = {   // 7 Zeilen + bis zu 2 Zeilen Unterlänge
    a: ['....', '....', '.##.', '...#', '.###', '#..#', '.###'], b: ['#...', '#...', '###.', '#..#', '#..#', '#..#', '###.'], c: ['...', '...', '.##', '#..', '#..', '#..', '.##'], d: ['...#', '...#', '.###', '#..#', '#..#', '#..#', '.###'],
    e: ['....', '....', '.##.', '#..#', '####', '#...', '.###'], f: ['.##', '#..', '#..', '###', '#..', '#..', '#..'], g: ['....', '....', '.###', '#..#', '#..#', '.###', '...#', '#..#', '.##.'], h: ['#...', '#...', '###.', '#..#', '#..#', '#..#', '#..#'],
    i: ['.', '#', '.', '#', '#', '#', '#'], j: ['..', '.#', '..', '.#', '.#', '.#', '.#', '.#', '#.'], k: ['#...', '#...', '#..#', '#.#.', '##..', '#.#.', '#..#'], l: ['#.', '#.', '#.', '#.', '#.', '#.', '.#'],
    m: ['.....', '.....', '####.', '#.#.#', '#.#.#', '#.#.#', '#.#.#'], n: ['....', '....', '###.', '#..#', '#..#', '#..#', '#..#'], o: ['....', '....', '.##.', '#..#', '#..#', '#..#', '.##.'],
    p: ['....', '....', '###.', '#..#', '#..#', '#..#', '###.', '#...', '#...'], q: ['....', '....', '.###', '#..#', '#..#', '#..#', '.###', '...#', '...#'], r: ['...', '...', '#.#', '##.', '#..', '#..', '#..'],
    s: ['....', '....', '.###', '#...', '.##.', '...#', '###.'], t: ['.#.', '.#.', '###', '.#.', '.#.', '.#.', '..#'], u: ['....', '....', '#..#', '#..#', '#..#', '#..#', '.###'],
    v: ['.....', '.....', '#...#', '#...#', '.#.#.', '.#.#.', '..#..'], w: ['.....', '.....', '#...#', '#...#', '#.#.#', '#.#.#', '.#.#.'], x: ['....', '....', '#..#', '#..#', '.##.', '#..#', '#..#'],
    y: ['....', '....', '#..#', '#..#', '#..#', '#..#', '.###', '...#', '.##.'], z: ['....', '....', '####', '...#', '.##.', '#...', '####'], ' ': ['..', '..', '..', '..', '..', '..', '..'],
  };
  const DOTS = { 'ä': 'a', 'ö': 'o', 'ü': 'u' };
  function glyph(ch) {
    if (UP[ch]) return UP[ch]; if (LO[ch]) return LO[ch];
    if (DOTS[ch]) { const g = LO[DOTS[ch]].slice(); g[0] = '.#'.padEnd(g[0].length - 1, '.') + '#'; return g; }
    const b = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); if (b !== ch && b.length === 1) return glyph(b);
    const u = ch.toUpperCase(); if (u !== ch && UP[u]) return UP[u]; return LO[' '];
  }
  const norm = s => String(s).replace(/[’`´]/g, "'").replace(/ß/g, 'ss').replace(/[ÄÖÜ]/g, c => ({ 'Ä': 'A', 'Ö': 'O', 'Ü': 'U' })[c]);
  const tw = s => { let w = 0; for (const ch of s) w += glyph(ch)[0].length + 1; return Math.max(0, w - 1); };
  const hasDesc = s => [...s].some(ch => glyph(ch).length > 7);
  function lines(name, max) {   // lange Namen auf zwei Zeilen (möglichst gleich lang)
    const s = norm(name); if (tw(s) <= (max || 64) || s.indexOf(' ') < 0) return [s];
    let best = [s], bw = 1e9; const w = s.split(' '); for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(tw(a), tw(b)); if (m < bw) { bw = m; best = [a, b]; } } return best;
  }
  // Schrift wie aufgemalt: cremeweiß, darunter dunkle Kerbe (eingebrannt), oben links ein Hauch Licht
  function text(x, X, Y, s, col, sh, hi) {
    let cx = X; for (const ch of s) { const g = glyph(ch); for (let r = 0; r < g.length; r++) for (let i = 0; i < g[r].length; i++) if (g[r][i] === '#') { x.fillStyle = sh; x.fillRect(cx + i, Y + r + 1, 1, 1); } cx += g[0].length + 1; }
    cx = X; for (const ch of s) { const g = glyph(ch); for (let r = 0; r < g.length; r++) for (let i = 0; i < g[r].length; i++) if (g[r][i] === '#') { x.fillStyle = (hi && (r === 0 || g[r - 1][i] !== '#')) ? hi : col; x.fillRect(cx + i, Y + r, 1, 1); } cx += g[0].length + 1; }
  }
  const hsh = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // kleine Wappen-Bildchen je Art (7×6) auf dem Bogen
  const ICON = {
    wohnen: [['...#...', '..###..', '.#####.', '#######', '.##.##.', '.##.##.'], '#c8402e', [[3, 4, 1, 2, '#6a3a1a'], [1, 3, 5, 1, '#f4ecda']]],
    laeden: [['.#####.', '#######', '#.#.#.#', '.#####.', '.#.#.#.', '.#####.'], '#3f7fbf', [[1, 3, 5, 1, '#f4ecda']]],
    freizeit: [['...#...', '..###..', '#######', '.#####.', '.##.##.', '#.....#'], '#f0c030', []],
    industrie: [['..#.#..', '.#####.', '###.###', '##...##', '###.###', '.#####.'], '#8a8a96', [[3, 3, 1, 1, '#4a4a58']]],
    hoefe: [['.#.#.#.', '.#.#.#.', '..###..', '...#...', '...#...', '...#...'], '#e0b040', []],
    oeffentlich: [['...#...', '.#####.', '#######', '.#.#.#.', '.#.#.#.', '#######'], '#e8e0cc', []],
  };
  // Holztafel mit Brettern, Maserung, Astlöchern, Nagelköpfen und abgewetzten Ecken (auch für die Weit-Schilder)
  function plank(x, x0, y0, w, h, seed, nl) {
    const O = '#2a170a', R = (a, b, c, d, col) => { x.fillStyle = col; x.fillRect(a, b, c, d); };
    R(x0 + 1, y0, w - 2, h, O); R(x0, y0 + 1, w, h - 2, O);   // Kontur mit runden Ecken
    const iy = y0 + 1, ih = h - 2, n = nl || 1, ph = ih / n, BASE = ['#8e5a2e', '#86542a', '#8b5830'];   // ein Brett je Schriftzeile: keine Fuge quer durch die Buchstaben
    for (let k = 0; k < n; k++) {
      const a = iy + Math.round(k * ph), b = iy + Math.round((k + 1) * ph), c = BASE[(k + seed) % 3];
      R(x0 + 1, a, w - 2, b - a, c); R(x0 + 1, a, w - 2, 1, '#b07a42'); R(x0 + 1, b - 2, w - 2, 1, '#74461f');   // Brett + Lichtkante
      if (k < n - 1) R(x0 + 1, b - 1, w - 2, 1, '#3a2010');                 // Fuge
      for (let i = x0 + 2; i < x0 + w - 2; i++) { const q = hsh(i + seed * 31, k * 7 + 3); if (q < 0.3 && b - a > 3) R(i, a + 1 + ((q * 40) | 0) % (b - a - 3), q < 0.12 ? 2 : 1, 1, q < 0.15 ? '#a06a38' : '#6e4220'); }   // Maserung
      const kn = hsh(seed, k * 13 + 1); if (kn < 0.5 && w > 26 && b - a > 3) { const kx = x0 + 4 + ((kn * 997) | 0) % (w - 10); R(kx, a + 2, 2, 1, '#5a3418'); R(kx + 2, a + 2, 1, 1, '#a06a38'); }   // Astloch
      R(x0 + 2, a + 2, 1, 1, '#c8c0b0'); R(x0 + w - 3, a + 2, 1, 1, '#c8c0b0'); R(x0 + 2, a + 3, 1, 1, '#3a2010'); R(x0 + w - 3, a + 3, 1, 1, '#3a2010');   // Nagelköpfe
    }
    R(x0 + 1, y0 + 1, 1, 1, '#5a3418'); R(x0 + w - 2, y0 + h - 2, 1, 1, '#3a2010'); R(x0 + w - 3, y0 + h - 2, 1, 1, '#5a3418');   // abgewetzte Ecken
  }
  const SPR = {};
  function sprite(v) {
    const k = v.name + '|' + v.cat; if (SPR[k]) return SPR[k];
    const ls = lines(v.name), w0 = Math.max(...ls.map(tw)), W = Math.max(40, w0 + 14) | 0, d = hasDesc(ls[ls.length - 1]) ? 2 : 0, bh = ls.length * 10 + 4 + d, ah = 5, post = 8;
    const top = ah + 7, by = top + 3, H = by + bh + post + 2, cv = document.createElement('canvas'); cv.width = W + 2; cv.height = H; const x = cv.getContext('2d'), R = (a, b, c, e, col) => { x.fillStyle = col; x.fillRect(a, b, c, e); };
    const O = '#2a170a', seed = (v.id * 7) % 97, px0 = 2, px1 = W - 3;   // Pfosten (3 breit) links/rechts
    // Rundholz-Pfosten mit Rinde, Kappe
    for (const p of [px0, px1]) { R(p - 1, top - 3, 5, H - top + 1, O); R(p, top - 2, 3, H - top - 1, '#7a4a22'); R(p, top - 2, 1, H - top - 1, '#a06a34'); R(p + 2, top - 2, 1, H - top - 1, '#5a3416');
      for (let y = top; y < H - 2; y += 3) if (hsh(p, y) < 0.5) R(p + 1, y, 1, 1, '#5a3416'); R(p - 1, top - 4, 5, 1, O); R(p, top - 4, 3, 1, '#8a5a2a'); }
    // Bogenbalken über der Tafel (3 dick, mit Licht oben)
    for (let i = px0; i <= px1 + 2; i++) { const u = (i - (px0 + px1 + 2) / 2) / ((px1 - px0 + 2) / 2), y = Math.round(top - 1 - ah * (1 - u * u)); R(i, y - 2, 1, 5, O); R(i, y - 1, 1, 3, '#7a4a22'); R(i, y - 1, 1, 1, '#b07a40'); if (hsh(i, 5) < 0.2) R(i, y, 1, 1, '#5a3416'); }
    plank(x, 1, by - 1, W, bh + 2, seed, ls.length);
    ls.forEach((s, i) => text(x, Math.round((W + 2 - tw(s)) / 2), by + 2 + i * 10, s, '#f4e2b0', '#2a1406', '#fff8e0'));
    // Wappen auf dem Bogen
    const ic = ICON[v.cat]; if (ic) { const ix = Math.round((W + 2) / 2 - 3.5), iy = 0; R(ix - 1, iy, 9, 8, O); R(ix, iy + 1, 7, 6, '#5a3416'); ic[0].forEach((row, r) => { for (let i = 0; i < 7; i++) if (row[i] === '#') R(ix + i, iy + 1 + r, 1, 1, ic[1]); }); for (const e of ic[2]) R(ix + e[0], iy + 1 + e[1], e[2], e[3], e[4]); }
    // Fuß: Feldsteine, Grasbüschel, Blümchen
    for (const p of [px0, px1]) { R(p - 2, H - 3, 7, 3, '#4e4e56'); R(p - 1, H - 3, 5, 1, '#8a8a92'); R(p - 2, H - 2, 1, 1, '#6a6a72'); R(p + 3, H - 2, 1, 1, '#6a6a72');
      for (const [gx, gy] of [[-3, -1], [5, -1], [-2, -2], [4, -2]]) R(p + gx, H - 3 + gy, 1, 2, '#3e7a32'); }
    const fl = [['#e86a8a', px0 + 6], ['#f0d040', px0 + 8], ['#9a7ae0', px1 - 6], ['#f4f0e0', px1 - 8]]; for (const [c, fx] of fl) { R(fx, H - 3, 1, 2, '#3e7a32'); R(fx, H - 4, 1, 1, c); }
    return SPR[k] = { cv, W: W + 2, H, lx: px1 + 3, ly: by + 1 };
  }
  // dezentes Weit-Schild: kleine Holztafel mit derselben Bitmap-Schrift (als Bild, keine Browser-Schrift)
  const OVS = {};
  function ovSprite(name) {
    if (OVS[name]) return OVS[name]; const ls = lines(name, 90), s = ls[0] + (ls[1] ? ' ' + ls[1] : ''), w = tw(s) + 10, h = 10 + (hasDesc(s) ? 3 : 1);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); plank(x, 0, 0, w, h, name.length, 1); text(x, 5, 2, s, '#f4e2b0', '#2a1406', '#fff8e0'); return OVS[name] = cv;
  }
  // ---------- Zeichnen in der Nahansicht (aus render.js, Puffer-Pixel) ----------
  let lastDraw = 0; const hits = {};
  function draw(ctx, toScreen, cx, cy, VW, VH, dark, tk) {
    check(); lastDraw = performance.now();
    for (const v of cache) {
      if (!v.sign) continue; const sp = sprite(v), [sx, sy] = toScreen(v.sign[0] * 16 + 8, v.sign[1] * 16 + 8, 0), X = Math.round(sx - cx - sp.W / 2), Y = Math.round(sy - cy - sp.H + 3);
      v._bx = X; v._by = Y; if (X > VW + 4 || Y > VH + 4 || X + sp.W < -4 || Y + sp.H < -4) { v._vis = 0; continue; } v._vis = 1;
      ctx.globalAlpha = 0.28; ctx.fillStyle = '#10160c'; ctx.fillRect(X + 2, Y + sp.H - 2, sp.W - 4, 2); ctx.fillRect(X + 4, Y + sp.H, sp.W - 8, 1); ctx.globalAlpha = 1;   // Schatten
      ctx.drawImage(sp.cv, X, Y);
      if (dark > 0.25) {   // Laterne am rechten Pfosten
        const lx = X + sp.lx, ly = Y + sp.ly, f = 0.75 + 0.25 * Math.sin(tk * 3 + v.id); ctx.fillStyle = '#2a170a'; ctx.fillRect(lx, ly - 1, 3, 4); ctx.fillStyle = '#ffd86a'; ctx.fillRect(lx + 1, ly, 1, 2);
        ctx.globalAlpha = Math.min(1, dark) * 0.35 * f; ctx.fillStyle = '#ffd27a'; ctx.fillRect(lx - 2, ly - 2, 7, 7); ctx.globalAlpha = Math.min(1, dark) * 0.2 * f; ctx.fillRect(lx - 4, ly - 3, 11, 9); ctx.globalAlpha = 1;
      }
    }
  }

  // mittlere Zoomstufe (scharfes Zwischenbild in render.js): Schilder dort mitzeichnen, in Bildschirm-Koordinaten
  function drawOv(ctx, toScreen, cam, SCALE, sw, sh, dark, tk) {
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.scale(SCALE, SCALE); draw(ctx, toScreen, cam.x, cam.y, sw / SCALE, sh / SCALE, dark, tk); ctx.restore();
  }
  // ---------- Antippen (unsichtbare Fläche über dem Schild) + Umbenennen ----------
  function css() {
    if (document.getElementById('vt-css')) return; const st = document.createElement('style'); st.id = 'vt-css';
    st.textContent = '#vt-layer{position:fixed;left:0;top:0;width:0;height:0;z-index:6;pointer-events:none}'
      + '.vt-h{position:absolute;pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent}'
      + '.vt-o{position:absolute;transform:translate(-50%,-50%);image-rendering:pixelated;pointer-events:none;filter:drop-shadow(0 2px 0 rgba(30,15,5,.45));opacity:.92}'
      + '#vt-card{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);width:min(90vw,360px);z-index:66;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px #5a3010,0 6px 0 2px rgba(45,22,6,.4);padding:10px 14px 12px;color:var(--ink,#4a2a12);font:19px/1.1 Jx,Px,monospace}'
      + '#vt-card h3{margin:0 0 4px;font-size:22px;font-weight:400;color:var(--brass-hi,#7a4a10)}#vt-card input{width:100%;box-sizing:border-box;font:inherit;padding:6px 8px;margin:6px 0 10px;border:2px solid #8a5228;border-radius:6px;background:#fffaf0;color:inherit}#vt-card .r{display:flex;gap:8px;justify-content:flex-end}#vt-card button{min-height:40px;min-width:90px;font-family:inherit}';
    document.head.appendChild(st);
  }
  function rename(id, name) { const st = store(); if (!st[id]) return false; name = String(name || '').trim().slice(0, 28); if (!name) return false; st[id].n = name; st[id].own = 1; key = ''; check(); return true; }
  function openCard(v) {
    css(); const old = document.getElementById('vt-card'); if (old) old.remove(); const c = document.createElement('div'); c.id = 'vt-card'; const en = L() === 'en';
    c.innerHTML = '<h3>' + v.art + ' · ' + v.buildings.length + (en ? ' buildings' : ' Gebäude') + '</h3><div>' + (en ? 'Name of this district:' : 'Name dieses Viertels:') + '</div><input maxlength="28"><div class="r"><button class="vt-n">' + (en ? 'Cancel' : 'Abbrechen') + '</button><button class="pri vt-y">OK</button></div>';
    document.body.appendChild(c); const inp = c.querySelector('input'); inp.value = v.name; c.addEventListener('pointerdown', e => e.stopPropagation());
    c.querySelector('.vt-n').onclick = () => c.remove(); c.querySelector('.vt-y').onclick = () => { rename(v.id, inp.value); c.remove(); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { rename(v.id, inp.value); c.remove(); } e.stopPropagation(); });
  }
  let layer = null, lastT = 0;
  function tick(t) {
    requestAnimationFrame(tick); if (t - lastT < 100) return; lastT = t;
    const s = S(), V = window.G && G.view; if (!s || !V || !V.toScreen) return; check(); css();
    if (!layer) { layer = document.createElement('div'); layer.id = 'vt-layer'; document.body.appendChild(layer); }
    const sc = V.SCALE, near = performance.now() - lastDraw < 400, act = near && !G.ghost && !G.tool && !(window.STORY && STORY.showing), alive = new Set();
    for (const v of cache) {
      if (!v.sign) continue; alive.add(v.id); let e = hits[v.id];
      if (!e) { e = hits[v.id] = document.createElement('div'); e.className = 'vt-h'; e.onclick = ev => { ev.stopPropagation(); const cur = cache.find(x => x.id === v.id); if (cur) openCard(cur); }; e.addEventListener('pointerdown', ev => ev.stopPropagation()); layer.appendChild(e); }
      const sp = sprite(v), [sx, sy] = V.toScreen(v.sign[0] * 16 + 8, v.sign[1] * 16 + 8, 0), X = (sx - V.cam.x - sp.W / 2) * sc, Y = (sy - V.cam.y - sp.H + 3) * sc, w = sp.W * sc, h = (sp.H - 8) * sc;   // nur Tafel + Bogen, nicht die Pfostenfüße
      const vis = act && X + w > 0 && Y + h > 0 && X < innerWidth && Y < innerHeight; e.style.display = vis ? '' : 'none';
      if (vis) { e.style.left = Math.round(X) + 'px'; e.style.top = Math.round(Y) + 'px'; e.style.width = Math.round(w) + 'px'; e.style.height = Math.round(h) + 'px'; }
    }
    for (const k in hits) if (!alive.has(+k)) { hits[k].remove(); delete hits[k]; }
  }
  requestAnimationFrame(tick);

  // ---------- Übersicht: dezente Namensschilder, keine Überlappung (aus render.js ovLabels) ----------
  const ovEl = {};
  function ovl(host, placed, toScreen, cam, SCALE, far) {
    if (!host) return; check(); css(); const seen = new Set(), mine = [];
    const top = far === false ? [] : cache.filter(v => v.buildings.length >= 10).sort((a, b) => b.buildings.length - a.buildings.length).slice(0, 5);   // nur ganz weit heraus, nur die größten (max. 5)
    const geb = [...host.querySelectorAll('.ovl')].filter(e => e.style.display !== 'none').map(e => e.getBoundingClientRect());   // echte Größe der Gebiets-Schilder
    for (const v of top) {
      seen.add(v.id); let e = ovEl[v.id]; if (!e || e.parentNode !== host) { if (e) e.remove(); e = ovEl[v.id] = document.createElement('img'); e.className = 'vt-o'; e.alt = ''; host.appendChild(e); }
      if (e._n !== v.name) { e._n = v.name; const cv = ovSprite(v.name); e.src = cv.toDataURL(); e.style.width = cv.width * 2 + 'px'; e.style.height = cv.height * 2 + 'px'; e._w = cv.width * 2; e._h = cv.height * 2; }
      const [sx, sy] = toScreen(v.center[0] * 16, v.center[1] * 16, 0), X = (sx - cam.x) * SCALE, Y = (sy - cam.y) * SCALE, w = e._w, h = e._h;
      const hit = (X, Y) => geb.some(r => X + w / 2 + 6 > r.left && X - w / 2 - 6 < r.right && Y + h / 2 + 4 > r.top && Y - h / 2 - 4 < r.bottom)   // Gebiets-Schilder haben Vorrang
        || (placed || []).some(r => Math.abs(r[0] - X) < (92 + w) / 2 && Math.abs(r[1] - Y) < (36 + h) / 2) || mine.some(r => Math.abs(r[0] - X) < (r[2] + w) / 2 + 4 && Math.abs(r[1] - Y) < h + 4);
      const ui = (X, Y) => [[0, 0], [-w / 2, -h / 2], [w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2]].some(([dx, dy]) => { const el = document.elementFromPoint(X + dx, Y + dy); return el && el.tagName !== 'CANVAS' && !host.contains(el) && el !== document.body && el !== document.documentElement; });   // nie unter Leiste, Knöpfen oder Fenstern
      let vis = false, PY = Y;   // erst in der Mitte, sonst knapp darüber/darunter; passt nichts, bleibt es weg
      for (const dy of [0, -(h + 6), h + 6]) { const y = Y + dy; if (X > -40 && y > -10 && X < innerWidth + 40 && y < innerHeight + 10 && !hit(X, y) && !ui(X, y)) { vis = true; PY = y; break; } }
      if (vis) mine.push([X, PY, w]); e.style.display = vis ? '' : 'none'; if (vis) { e.style.left = Math.round(X) + 'px'; e.style.top = Math.round(PY) + 'px'; }
    }
    for (const k in ovEl) if (!seen.has(+k)) { ovEl[k].remove(); delete ovEl[k]; }
  }

  window.VIERTEL = { list() { check(); return cache.slice(); }, of(bid) { check(); return byB[bid] || null; }, rename, refresh() { key = ''; check(); }, draw, drawOv, ovl, POOL };
})();
