// viertel.js – Viertel mit Namen und kleinem Straßenschild (Pfosten mit ein oder zwei Namens-Tafeln, Grafik: js/viertel-art.js)   // VIERTEL
// Ein Viertel entsteht erst ab Stadtstufe Markt und ab 6 gleichartigen, zusammenhängenden Gebäuden (Wohnen, Läden, Freizeit, Industrie, Höfe, Öffentliches).
// Jedes Gebäude gehört höchstens zu einem Viertel; liegen zwei Viertel-Mitten näher als 10 Felder, werden sie zusammengelegt.
// Das Schild ist ein echtes Welt-Objekt im Figuren-Maßstab (genau 1 Feld, die Tafel zeigt zum Betrachter und ragt nirgends über ihr Feld; render.js buildInst → VIERTEL.insts): Tiefe, Licht, Nacht und Nah-Detail wie jedes Gebäude.
// Es wächst mit dem Viertel in 4 Stufen (6 / 10 / 16 / 24 Gebäude) und steht von selbst auf einer freien Wiese am Viertel-Rand, am liebsten an einer Straßenecke –
// nie auf Straße, Gebäude, Baum, Türfeld oder Besonderheit; die Tafeln ragen in kein Haus und werden möglichst von nichts verdeckt.
// Bedienung: Schild gedrückt halten → Menü (Verschieben / Umbenennen); halten und ziehen → verschieben. Erlaubt sind die hellen Felder im Bereich des Viertels
// (höchstens 4 Felder von einem Viertel-Gebäude). Ein einfacher Tipp zeigt nur einen kurzen Hinweis – kein Fenster. Tipps auf Leiste/Knöpfe/Fenster gehen nie an die Welt.
// Nur ganz weit heraus (halbe Übersichts-Grenze) zeigen die größten Viertel (max. 5, ab 10 Gebäuden) ein dezentes, überlappungsfreies Namensschild (render.js ruft VIERTEL.ovl).
// Name bleibt stabil: Zuordnung über die gemerkten Mitglieds-Gebäude (größte Überschneidung), nicht über das „erste“ Gebäude.
// Speicher: S.flags.viertel = { [Schlüssel]: { n: Name, c: Art, own: 1 wenn vom Spieler benannt, m: [Gebäude-IDs], s: [x, y] Schildfeld, r: Drehung 0–3, fix: 1 wenn vom Spieler gesetzt, st: Stufe, v: 2 } }
// Alte Spielstände (v fehlt, großes Holzbogen-Schild): beim ersten Laden zieht das Schild einmal von selbst an einen guten Platz.
// API: window.VIERTEL = { list(), of(buildingId), rename(id, name), refresh(), insts(), place(id, x, y), rotate(id), moveStart(id), moveEnd(), hold/drag/drop/tap (Haken render.js), draw(...), ovl(...), POOL }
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
  let catOf = null, cache = [], byB = {}, key = '', NO = null; const gewachsen = [];
  function cats() { if (catOf) return catOf; catOf = {}; for (const c of (window.G && G.CATS) || []) for (const t of c.items) if (CATMAP[c.id]) catOf[t] = CATMAP[c.id]; delete catOf.wohnwagen; delete catOf.feld; return catOf; }   // Wohnwagen haben schon ihren Trailerpark
  const S = () => window.G && G.S;
  function store() { const s = S(); s.flags.viertel = s.flags.viertel || {}; return s.flags.viertel; }
  function gap(a, b) { const da = SIM.DB(a), db = SIM.DB(b); const gx = Math.max(0, b.x - (a.x + da.w), a.x - (b.x + db.w)), gy = Math.max(0, b.y - (a.y + da.h), a.y - (b.y + db.h)); return Math.max(gx, gy); }
  function centerOf(g) { let mx = 0, my = 0; for (const b of g) { const d = SIM.DB(b); mx += b.x + d.w / 2; my += b.y + d.h / 2; } return [mx / g.length, my / g.length]; }
  function gapTile(b, x, y) { const d = SIM.DB(b); return Math.max(Math.max(0, b.x - x, x - (b.x + d.w - 1)), Math.max(0, b.y - y, y - (b.y + d.h - 1))); }

  // ---------- Schildfeld: frei, Wiese, am Rand des Viertels neben Straße/Kreuzung; die Tafeln ragen in kein Haus und keinen Baum ----------   // VIERTEL
  const STUFE = n => n >= 24 ? 4 : n >= 16 ? 3 : n >= 10 ? 2 : 1;   // Schild wächst mit dem Viertel (6 / 10 / 16 / 24 Gebäude)
  const ZONE = 4;                                                   // so weit (Felder) darf das Schild von einem Viertel-Gebäude entfernt stehen
  function blockedSet(s) {
    const no = new Set(); for (const b of s.b) { try { const d = SIM.doorOf(b); no.add(d[0] + ',' + d[1]); } catch (e) { /* egal */ } }
    if (window.GEBIET && GEBIET.AREAS) for (const a of GEBIET.AREAS) if (a.sign) no.add(a.sign[0] + ',' + a.sign[1]);
    no.hoch = new Set(); for (const o of SIM.objs || []) no.hoch.add(o.x + ',' + o.y);   // Bäume, Büsche, Felsen
    return no;
  }
  function tileFree(x, y, no) {
    const MW = SIM.MW, MH = SIM.MH; if (x < 1 || y < 1 || x >= MW - 1 || y >= MH - 1) return false;
    if (SIM.terrain[y * MW + x] !== 0 || SIM.occ[y * MW + x] !== 0) return false; if (!SIM.unlocked(x, y)) return false;
    if (no.has(x + ',' + y) || no.hoch.has(x + ',' + y)) return false; if (window.BESONDER && BESONDER.blocks && BESONDER.blocks(x, y)) return false;
    if (window.ORTSSCHILD && ORTSSCHILD.belegt && ORTSSCHILD.belegt(x, y, 1, 1)) return false;
    try { if (SIM.canPlace && !SIM.canPlace('lamp', x, y)) return false; } catch (e) { /* egal */ } return true;
  }
  const nearRoad = (x, y) => SIM.isRoad(x + 1, y) || SIM.isRoad(x - 1, y) || SIM.isRoad(x, y + 1) || SIM.isRoad(x, y - 1);
  const bldAt = (x, y) => x >= 0 && y >= 0 && x < SIM.MW && y < SIM.MH && SIM.occ[y * SIM.MW + x] > 0;
  const hochAt = (x, y, no) => { if (no.hoch.has(x + ',' + y)) return true; if (!bldAt(x, y)) return false; const b = SIM.bOf && SIM.bOf(SIM.occ[y * SIM.MW + x]), d = b && SIM.DB(b); return !(d && (d.flat || d.land || d.paint)); };
  // passen die Tafeln (Arme) bei dieser Drehung? Sie dürfen über Wiese und Straße ragen, aber in kein Haus und keinen Baum
  function armFrei(name, x, y, r, no) {
    const A = window.VIERTELART ? VIERTELART.arme(name, r) : [];
    for (const [dx, dy, len] of A) { const n = len > 8.5 ? Math.ceil((len - 8) / 16) : 0; for (let k = 1; k <= n; k++) if (hochAt(x + dx * k, y + dy * k, no)) return false; }
    return true;
  }
  const armWeg = (name, x, y, r) => { let n = 0; for (const [dx, dy, len] of window.VIERTELART ? VIERTELART.arme(name, r) : []) { const m = len > 8.5 ? Math.ceil((len - 8) / 16) : 0; for (let k = 1; k <= m; k++) if (SIM.isRoad(x + dx * k, y + dy * k)) n++; } return n; };   // Tafeln über der Fahrbahn
  const drehFuer = (name, x, y, no, wunsch) => { for (let k = 0; k < 4; k++) { const r = ((wunsch | 0) + k) & 3; if (armFrei(name, x, y, r, no)) return r; } return -1; };
  // wie viel vom Schild verdeckt ein Haus/Baum, das im Bild davor steht? (Pfostenfeld + Felder unter den Tafeln, jeweils die drei Felder davor)
  function verdeckt(name, x, y, r, no) {
    const T = [[x, y]]; for (const [dx, dy, len] of window.VIERTELART ? VIERTELART.arme(name, r) : []) { const n = len > 8.5 ? Math.ceil((len - 8) / 16) : 0; for (let k = 1; k <= n; k++) T.push([x + dx * k, y + dy * k]); }
    const own = new Set(T.map(t => t[0] + ',' + t[1])); let n = 0; for (const [a, b] of T) for (const [i, j] of [[1, 0], [0, 1], [1, 1]]) if (!own.has((a + i) + ',' + (b + j)) && hochAt(a + i, b + j, no)) n++; return n;
  }
  const DREHLUST = [1.5, 0.6, 0, 0.6];   // am schönsten liest sich Drehung 0 (beide Tafeln fallen zum Betrachter hin ab)
  const besteDreh = (name, x, y, no) => { let br = -1, bs = -1e9; for (let r = 0; r < 4; r++) { if (!armFrei(name, x, y, r, no)) continue; const sc = DREHLUST[r] - armWeg(name, x, y, r) - verdeckt(name, x, y, r, no) * 5; if (sc > bs) { bs = sc; br = r; } } return [br, bs]; };
  const inZone = (v, x, y) => v.g.some(b => gapTile(b, x, y) <= ZONE);
  function signOk(v, e, no, taken) {
    const xy = e.s; if (!xy) return false; const [x, y] = xy; if (!tileFree(x, y, no) || !inZone(v, x, y)) return false;
    if (!e.fix && !nearRoad(x, y)) return false;
    if (taken.some(t => Math.abs(t[0] - x) + Math.abs(t[1] - y) < 3)) return false;
    const r = drehFuer(e.n, x, y, no, e.r); if (r < 0) return false; e.r = r; return true;
  }
  function pickSign(v, name, no, taken) {
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (const b of v.g) { const d = SIM.DB(b); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + d.w - 1); y1 = Math.max(y1, b.y + d.h - 1); }
    let best = null, bs = -1e9; const R = (x, y) => SIM.isRoad(x, y) ? 1 : 0;
    for (const strasse of [1, 0]) { if (best) break;   // erst am Straßenrand suchen, nur zur Not irgendwo am Viertel
      for (let y = y0 - 2; y <= y1 + 2; y++) for (let x = x0 - 2; x <= x1 + 2; x++) {
        if (!tileFree(x, y, no) || (strasse && !nearRoad(x, y))) continue; let g = 9; for (const b of v.g) { g = Math.min(g, gapTile(b, x, y)); if (!g) break; } if (g > 2) continue;
        if (taken.some(t => Math.abs(t[0] - x) + Math.abs(t[1] - y) < 3)) continue; const bd = besteDreh(name, x, y, no); if (bd[0] < 0) continue;
        // am Viertel-Rand, nah an einem Viertel-Gebäude; am liebsten an einer Straßenecke/Kreuzung; nicht direkt vor Türen oder vor einer Fassade
        let sc = Math.min(6, Math.hypot(x + 0.5 - v.center[0], y + 0.5 - v.center[1])) * 0.35 - g * 1.4 + bd[1];
        const rx = R(x + 1, y) + R(x - 1, y), ry = R(x, y + 1) + R(x, y - 1), rd = R(x + 1, y + 1) + R(x - 1, y - 1) + R(x + 1, y - 1) + R(x - 1, y + 1);
        if (rx && ry) sc += 3; else if ((rx || ry) && rd >= 3) sc += 1.5;                      // Ecke bzw. Einmündung
        for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (no.has((x + i) + ',' + (y + j))) sc -= 2.5;   // Türfeld nebenan
        for (const [i, j] of [[-1, 0], [0, -1], [-1, -1]]) if (bldAt(x + i, y + j)) sc -= 0.8;        // steht im Bild vor einer Fassade
        for (const [i, j] of [[2, 1], [1, 2], [2, 2], [2, 0], [0, 2]]) if (hochAt(x + i, y + j, no)) sc -= 2;      // (direkt davor zählt schon besteDreh → verdeckt)
        if (sc > bs) { bs = sc; best = [x, y]; }
      } }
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
    // Schilder: gemerktes Feld behalten, solange es gültig ist; sonst neues Feld am Rand suchen. Alte Spielstände (großes Holzbogen-Schild): einmal an einen guten Platz umziehen
    const no = blockedSet(s), spots = [], out = [];
    for (const v of groups) {
      const e = st[v.key]; if (e.v !== 2) { delete e.s; delete e.r; delete e.fix; e.v = 2; }
      let sp = null; if (e.s && signOk(v, e, no, spots)) sp = e.s; else { delete e.fix; sp = pickSign(v, e.n, no, spots); if (sp) { e.s = sp; e.r = Math.max(0, besteDreh(e.n, sp[0], sp[1], no)[0]); } else { delete e.s; delete e.r; } }
      if (sp) spots.push(sp);
      const stufe = STUFE(v.g.length); if (e.st && stufe > e.st && sp) gewachsen.push([e.n, stufe]); e.st = stufe;
      const o = { id: +v.key, name: e.n, cat: v.c, art: ART[L()][v.c], buildings: v.g.map(b => b.id), center: v.center, sign: sp || null, rot: e.r | 0, stufe, fix: !!e.fix, own: !!e.own, g: v.g };
      out.push(o); for (const b of v.g) byB[b.id] = o;
    }
    NO = no;
    cache = out;
  }
  function check() { const s = S(); if (!s || !window.SIM) return; const k = s.b.length + ':' + SIM.occVer + ':' + (s.stage || 0) + ':' + s.b.reduce((n, b) => n + (b.closed ? 1 : 0), 0) + ':' + (SIM.objs ? SIM.objs.length : 0); if (k !== key) { key = k; rebuild(); } }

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
  // dezentes Weit-Schild: kleine Holztafel mit derselben Bitmap-Schrift (als Bild, keine Browser-Schrift)
  const OVS = {};
  function ovSprite(name) {
    if (OVS[name]) return OVS[name]; const ls = lines(name, 90), s = ls[0] + (ls[1] ? ' ' + ls[1] : ''), w = tw(s) + 10, h = 10 + (hasDesc(s) ? 3 : 1);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); plank(x, 0, 0, w, h, name.length, 1); text(x, 5, 2, s, '#f4e2b0', '#2a1406', '#fff8e0'); return OVS[name] = cv;
  }
  // ---------- Schild als echtes Welt-Objekt (render.js buildInst → VIERTEL.insts): Tiefe, Licht, Nacht, Nah-Detail wie jedes Gebäude ----------   // VIERTEL
  function insts() {
    const out = []; if (!window.VIERTELART) return out;
    for (const v of cache) { if (!v.sign) continue; try { out.push({ spr: VIERTELART.modell(v.stufe, v.name, v.cat, v.rot), x: v.sign[0], y: v.sign[1], ref: { viertel: v.id, x: v.sign[0], y: v.sign[1] } }); } catch (e) { console.warn(e); } }
    return out;
  }
  let sig = null, sigT = [];
  function melde() {   // Schild neu/umgezogen/gedreht/umbenannt/gewachsen → nur diese Stellen neu backen
    const L = cache.filter(v => v.sign), n = L.map(v => [v.id, v.sign[0], v.sign[1], v.rot, v.stufe, v.name, v.cat].join(',')).join('|'); if (n === sig) return;
    if (!window.VIEW || !VIEW.viertel || !window.VIERTELART) return; const alt = sigT; sigT = L.map(v => [v.sign[0], v.sign[1]]); sig = n;
    try { VIEW.viertel(alt.concat(sigT)); } catch (e) { console.warn(e); }
  }
  const en = () => L() === 'en', TX = (d, e) => en() ? e : d, toast = s => { try { window.ui && ui.toast && ui.toast(s); } catch (e) { /* egal */ } };
  const sfx = k => { try { SIM.sfx && SIM.sfx(k); } catch (e) { /* egal */ } };
  const uiAt = (cx, cy) => { const el = document.elementFromPoint(cx, cy); return !!el && el.id !== 'game'; };   // liegt dort Leiste/Knopf/Fenster? Dann gehört der Tipp nie der Welt
  // Schild unter dem Finger (Fläche: Pfosten + Tafeln, mindestens fingerbreit)
  function signAt(cx, cy) {
    const G = window.G; if (!G || !G.clientOf || uiAt(cx, cy)) return null; let best = null, bd = 1e9;
    for (const v of cache) { if (!v.sign) continue; const a = G.clientOf(v.sign[0] * 16 + 8, v.sign[1] * 16 + 8, 0), b = G.clientOf(v.sign[0] * 16 + 8, v.sign[1] * 16 + 8, 27), k = (a[1] - b[1]) / 27; if (k < 0.9) continue;   // in der Übersicht zu klein zum Greifen
      const hw = Math.max(22, 13 * k), dx = Math.abs(cx - a[0]); if (dx > hw || cy > a[1] + Math.max(6, 3 * k) || cy < Math.min(b[1], a[1] - 44) - 4) continue; if (dx < bd) { bd = dx; best = v; } }
    return best;
  }
  // ---------- Verschieben: erlaubte Felder im Bereich des Viertels ----------
  function valid(v, x, y, r) {
    if (!NO || !v) return -1; if (!tileFree(x, y, NO) || !inZone(v, x, y)) return -1;
    for (const o of cache) if (o !== v && o.sign && Math.abs(o.sign[0] - x) + Math.abs(o.sign[1] - y) < 3) return -1;
    return drehFuer(v.name, x, y, NO, r == null ? v.rot : r);
  }
  function felder(v) { const S0 = new Set(); let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (const b of v.g) { const d = SIM.DB(b); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + d.w - 1); y1 = Math.max(y1, b.y + d.h - 1); }
    for (let y = y0 - ZONE; y <= y1 + ZONE; y++) for (let x = x0 - ZONE; x <= x1 + ZONE; x++) if (valid(v, x, y) >= 0) S0.add(x + ',' + y); return S0; }
  const byId = id => { check(); return cache.find(v => v.id === +id) || null; };
  function place(id, x, y, r) {
    const v = byId(id), st = store(); if (!v || !st[v.id]) return false; const rr = valid(v, x, y, r); if (rr < 0) return false;
    const e = st[v.id]; e.s = [x, y]; e.r = rr; e.fix = 1; key = ''; check(); melde(); sfx('build'); try { SIM.saveSoon && SIM.saveSoon(); } catch (er) { /* egal */ } return true;
  }
  function rotate(id) {
    const v = byId(id), st = store(); if (!v || !v.sign || !st[v.id]) return false; let r = -1; for (let k = 1; k < 4 && r < 0; k++) if (armFrei(v.name, v.sign[0], v.sign[1], (v.rot + k) & 3, NO)) r = (v.rot + k) & 3;   // nächste Drehung, die passt
    if (r < 0) { toast(TX('Hier ist kein Platz zum Drehen – die Tafel würde in ein Haus ragen.', 'No room to turn here – the sign would poke into a house.')); return false; }
    st[v.id].r = r; st[v.id].fix = 1; key = ''; check(); melde(); sfx('snap'); try { SIM.saveSoon && SIM.saveSoon(); } catch (er) { /* egal */ } return true;
  }
  let MV = null, HELD = null, bar = null;
  function moveStart(id) {
    const v = byId(id); if (!v || !v.sign) return false; closeMenu(); css(); MV = { id: v.id, mode: 'tap', gx: v.sign[0], gy: v.sign[1], ok: felder(v) };
    if (!bar) { bar = document.createElement('div'); bar.id = 'vt-bar'; bar.innerHTML = '<div class="vb-t"></div><button type="button" class="pri vb-ok"></button>'; document.body.appendChild(bar);
      bar.addEventListener('pointerdown', e => e.stopPropagation()); bar.querySelector('.vb-ok').onclick = e => { e.stopPropagation(); moveEnd(); }; }
    bar.querySelector('.vb-t').innerHTML = '<b>' + esc(v.name) + '</b>' + esc(TX('Tippe auf ein helles Feld – oder halte das Schild und zieh es.', 'Tap a bright tile – or hold the sign and drag it.'));
    bar.querySelector('.vb-ok').textContent = TX('Fertig', 'Done'); bar.hidden = false; document.body.classList.add('vtmove'); return true;
  }
  function moveEnd() { MV = null; HELD = null; if (bar) bar.hidden = true; document.body.classList.remove('vtmove'); }
  // Haken aus render.js: Halten (420 ms ohne Bewegung) auf einem Schild
  function hold(cx, cy) {
    const G = window.G; if (!G || G.ghost || G.tool || document.getElementById('kdlg') || document.getElementById('vt-card') || (window.STORY && STORY.showing)) return false; check();
    const v = signAt(cx, cy); if (!v || (MV && MV.id !== v.id)) return false; closeMenu();
    HELD = { cx, cy, back: !!MV }; MV = { id: v.id, mode: 'drag', gx: v.sign[0], gy: v.sign[1], r: v.rot, moved: false, ok: (MV && MV.ok) || felder(v) };
    try { navigator.vibrate && navigator.vibrate(15); } catch (e) { /* egal */ } return true;
  }
  function drag(cx, cy, tile) {
    if (!MV || MV.mode !== 'drag' || !HELD) return; if (!MV.moved && Math.hypot(cx - HELD.cx, cy - HELD.cy) < 10) return; MV.moved = true;
    if (tile && (tile[0] !== MV.gx || tile[1] !== MV.gy)) { MV.gx = tile[0]; MV.gy = tile[1]; sfx('snap'); }
  }
  function drop(cx, cy, cancel) {
    const m = MV, h = HELD; HELD = null; if (!m || m.mode !== 'drag') return; const v = byId(m.id); MV = null;
    if (!v) return moveEnd();
    if (!m.moved) { if (h && h.back) moveStart(v.id); else if (!cancel) openMenu(v, h ? h.cx : cx, h ? h.cy : cy); return; }   // gehalten ohne Ziehen → Schild-Menü
    if (!cancel && !(m.gx === v.sign[0] && m.gy === v.sign[1])) { if (!place(v.id, m.gx, m.gy)) toast(TX('Dort passt das Schild nicht – es bleibt, wo es war.', 'The sign does not fit there – it stays where it was.')); }
    if (h && h.back) moveStart(v.id); else moveEnd();
  }
  // Haken aus render.js: einfacher Tipp. Im Verschiebe-Modus setzt er das Schild; sonst erklärt ein Tipp aufs Schild nur kurz das Halten (kein Fenster)
  let hintT = 0;
  function tap(cx, cy, tile) {
    if (uiAt(cx, cy)) return true;   // Tipp liegt auf Leiste/Knopf/Fenster: nie an die Welt durchreichen
    if (MV && MV.mode === 'tap') { const v = byId(MV.id); if (!v) { moveEnd(); return true; }
      if (tile && tile[0] === v.sign[0] && tile[1] === v.sign[1]) return true;
      if (tile && place(v.id, tile[0], tile[1])) { const c = byId(v.id); if (c && MV) { MV.gx = c.sign[0]; MV.gy = c.sign[1]; MV.ok = felder(c); } }
      else toast(TX('Das Schild kann nur auf die hellen Felder im Viertel.', 'The sign can only go on the bright tiles in its district.')); return true; }
    const v = signAt(cx, cy); if (!v) return false;
    const now = performance.now(); if (now - hintT > 2500) { hintT = now; toast(TX('„' + v.name + '“ – Schild gedrückt halten: verschieben oder umbenennen.', '“' + v.name + '” – hold the sign to move or rename it.')); } return true;
  }
  // ---------- Zeichnen (aus render.js, Puffer-Pixel): nur die Hilfen beim Verschieben – das Schild selbst ist ein Welt-Objekt ----------
  const LIT = {};
  function litOf(v, r, dark) { const k = v.stufe + '|' + v.name + '|' + v.cat + '|' + r + '|' + (dark > 0.5 ? 1 : 0); if (!LIT[k]) { const S0 = VIERTELART.modell(v.stufe, v.name, v.cat, r); LIT[k] = { cv: ART2.lit(S0, dark > 0.5 ? 1 : 0), ax: S0.ax, ay: S0.ay }; } return LIT[k]; }
  function raute(ctx, sx, sy, col, a) { sx = Math.round(sx); sy = Math.round(sy); ctx.fillStyle = col; for (let dy = -7; dy <= 7; dy++) { const hw = 15 - 2 * Math.abs(dy); ctx.globalAlpha = a; ctx.fillRect(sx - hw, sy + dy, hw * 2, 1); ctx.globalAlpha = Math.min(1, a + 0.4); ctx.fillRect(sx - hw, sy + dy, 2, 1); ctx.fillRect(sx + hw - 2, sy + dy, 2, 1); } ctx.globalAlpha = 1; }   // gefüllte Raute mit hellem Rand
  function draw(ctx, toScreen, cx, cy, VW, VH, dark, tk) {
    if (!MV || !window.VIERTELART) return; const v = cache.find(o => o.id === MV.id); if (!v || !v.sign) return;
    const puls = 0.4 + 0.12 * Math.sin(performance.now() / 260), at = (x, y) => { const p = toScreen(x * 16 + 8, y * 16 + 8, 0); return [p[0] - cx, p[1] - cy]; };
    for (const q of MV.ok) { const c = q.split(','), p = at(+c[0], +c[1]); if (p[0] < -20 || p[1] < -12 || p[0] > VW + 20 || p[1] > VH + 12) continue; raute(ctx, p[0], p[1], '#fff0b0', puls * 0.7); }
    if (MV.mode === 'drag' && MV.moved) {
      const r = valid(v, MV.gx, MV.gy, MV.r), gut = r >= 0 || (MV.gx === v.sign[0] && MV.gy === v.sign[1]), p = at(MV.gx, MV.gy); raute(ctx, p[0], p[1], gut ? '#8dff9a' : '#ff5a48', 0.6);
      try { const S0 = litOf(v, r >= 0 ? r : v.rot, dark), c = toScreen(MV.gx * 16, MV.gy * 16, 0); ctx.globalAlpha = gut ? 0.92 : 0.55; ctx.drawImage(S0.cv, Math.round(c[0] - cx - S0.ax), Math.round(c[1] - cy - S0.ay)); ctx.globalAlpha = 1; } catch (e) { /* egal */ }
    } else { const p = at(v.sign[0], v.sign[1]); raute(ctx, p[0], p[1], '#8dff9a', 0.35 + puls * 0.5); }
  }
  // mittlere Zoomstufe (scharfes Zwischenbild in render.js): Hilfen dort mitzeichnen, in Bildschirm-Koordinaten
  function drawOv(ctx, toScreen, cam, SCALE, sw, sh, dark, tk) {
    if (!MV) return; ctx.save(); ctx.imageSmoothingEnabled = false; ctx.scale(SCALE, SCALE); draw(ctx, toScreen, cam.x, cam.y, sw / SCALE, sh / SCALE, dark, tk); ctx.restore();
  }
  // ---------- Schild-Menü (nach Halten) + Umbenennen ----------
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function css() {
    if (document.getElementById('vt-css')) return; const st = document.createElement('style'); st.id = 'vt-css';
    st.textContent = '.vt-o{position:absolute;transform:translate(-50%,-50%);image-rendering:pixelated;pointer-events:none;filter:drop-shadow(0 2px 0 rgba(30,15,5,.45));opacity:.92}'
      + '#vt-card{position:fixed;left:50%;top:max(40%,calc(env(safe-area-inset-top) + 8px));transform:translate(-50%,-50%);width:min(90vw,360px);max-height:calc(100vh - 16px);overflow:auto;box-sizing:border-box;z-index:96;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px #5a3010,0 6px 0 2px rgba(45,22,6,.4);padding:10px 14px 12px;color:var(--ink,#4a2a12);font:19px/1.1 Jx,Px,monospace}'
      + '#vt-card h3{margin:0 0 4px;font-size:22px;font-weight:400;color:var(--brass-hi,#7a4a10)}#vt-card small{display:block;font-size:14px;opacity:.75;margin:-4px 0 8px}#vt-card input{width:100%;box-sizing:border-box;font:inherit;padding:6px 8px;margin:6px 0 10px;border:2px solid #8a5228;border-radius:6px;background:#fffaf0;color:inherit}#vt-card .r{display:flex;gap:8px;justify-content:flex-end}#vt-card button{min-height:40px;min-width:90px;font-family:inherit}'
      + '#vt-menu{position:fixed;z-index:95;width:min(250px,calc(100vw - 16px));box-sizing:border-box;padding:6px;background:linear-gradient(#fff6da,#f1dcab);border:3px solid #8a5228;border-radius:12px;box-shadow:0 0 0 2px #5a3414,0 6px 14px rgba(40,20,0,.45);font-size:15px;color:#4a2a12}'
      + '#vt-menu .vm-h{font-size:17px;color:#7a4a10;margin:0 4px 1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#vt-menu .vm-p{margin:0 4px 5px;font-size:13px;line-height:1.25}'
      + '#vt-menu button{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;margin:2px 0;padding:3px 8px;background:#fbecc8;border:2px solid #c9a46a;border-radius:9px;color:#4a2a12;font:inherit;text-align:left;box-shadow:none}#vt-menu button:active{background:#fff2c8;border-color:#8a5228}'
      + '@media (max-height:520px){#vt-menu{width:min(440px,calc(100vw - 16px))}#vt-menu .vm-b{display:flex;gap:4px}#vt-menu .vm-b button{flex:1;min-width:0;padding:3px 5px;gap:5px}#vt-menu .vm-b span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#vt-menu .vm-p br{display:none}#vt-menu .vm-p i{font-style:normal}#vt-menu .vm-p i:before{content:" · "}}#vt-menu .vm-p i{font-style:normal;display:block}@media (max-height:520px){#vt-menu .vm-p i{display:inline}}'
      + '#vt-menu canvas{width:34px;height:34px;flex:none;image-rendering:pixelated;background:#6a9a55;border:2px solid #4a2a12;border-radius:6px}'
      + '#vt-bar{position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:60;display:flex;align-items:center;gap:8px;width:min(460px,calc(100vw - 16px));box-sizing:border-box;padding:8px 10px;background:linear-gradient(#fff6da,#f1dcab);border:3px solid #8a5228;border-radius:12px;box-shadow:0 0 0 2px #5a3414,0 6px 14px rgba(40,20,0,.45);color:#4a2a12}#vt-bar[hidden]{display:none}'
      + '#vt-bar .vb-t{flex:1;min-width:0;font-size:14px;line-height:1.2}#vt-bar .vb-t b{display:block;font-size:16px;font-weight:400;color:#7a4a10;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#vt-bar button{flex:none;min-height:44px;min-width:76px;font-family:inherit}body.vtmove #dock,body.vtmove #klern,body.vtopen #klern{visibility:hidden}#vt-back{position:fixed;left:0;top:0;right:0;bottom:0;z-index:95;background:rgba(30,16,4,.4)}';
    document.head.appendChild(st);
  }
  // kleine gezeichnete Knopf-Bilder (keine System-Zeichen): das Schild selbst, ein Dreh-Pfeil, ein Stift
  const PIX = { dreh: ['..#####...', '.#.....#..', '#.......#.', '#.......#.', '#.....#####', '#......###.', '.#......#..', '..###.....'], stift: ['.......##.', '......#oo#', '.....#oo#.', '....#oo#..', '...#oo#...', '..#oo#....', '.#ww#.....', '.###......'] };
  function knopfBild(art, v) { const c = document.createElement('canvas'); c.width = c.height = 34; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    if (art === 'schild') { try { const S0 = litOf(v, v.rot, 0), k = Math.min(34 / S0.cv.width, 34 / S0.cv.height, 1.5); x.drawImage(S0.cv, (34 - S0.cv.width * k) / 2, (34 - S0.cv.height * k) / 2, S0.cv.width * k, S0.cv.height * k); } catch (e) { /* egal */ } return c; }
    x.fillStyle = '#f7e8c4'; x.fillRect(0, 0, 34, 34); const m = PIX[art]; m.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[i]; if (ch === '.') continue; x.fillStyle = ch === 'o' ? '#e0a83a' : ch === 'w' ? '#f4d8b0' : '#4a2a12'; x.fillRect(2 + i * 3, 5 + j * 3, 3, 3); } }); return c; }
  let menu = null;
  const offen = () => document.body.classList.toggle('vtopen', !!menu || !!document.getElementById('vt-card'));   // solange Menü/Namens-Karte offen ist, wartet die Lern-Karte unsichtbar
  function closeMenu() { if (menu) { menu.remove(); menu = null; offen(); } }
  addEventListener('pointerdown', e => { if (menu && !menu.contains(e.target)) { closeMenu(); e.stopPropagation(); e.preventDefault(); } }, true);   // Tipp daneben schließt nur
  addEventListener('keydown', e => { if (e.key === 'Escape') { closeMenu(); if (MV) moveEnd(); } });
  function openMenu(v, cx, cy) {
    css(); closeMenu(); const n = v.buildings.length, nx = [10, 16, 24][v.stufe - 1]; menu = document.createElement('div'); menu.id = 'vt-menu';
    menu.innerHTML = '<div class="vm-h">' + esc(v.name) + '</div><p class="vm-p">' + esc(v.art + ' · ' + n + TX(' Gebäude', ' buildings')) + '<i>' + esc(nx ? TX('Das Schild wächst ab ' + nx + ' Gebäuden.', 'The sign grows at ' + nx + ' buildings.') : TX('Schönstes Schild der Stadt.', 'Finest sign in town.')) + '</i></p><div class="vm-b"></div>';
    const mk = (id, bild, txt, fn) => { const bt = document.createElement('button'); bt.type = 'button'; bt.id = id; bt.appendChild(knopfBild(bild, v)); const sp = document.createElement('span'); sp.textContent = txt; bt.appendChild(sp); bt.onclick = ev => { ev.stopPropagation(); closeMenu(); fn(); }; menu.lastChild.appendChild(bt); };
    mk('vt-mv', 'schild', TX('Verschieben', 'Move'), () => moveStart(v.id)); mk('vt-ren', 'stift', TX('Umbenennen', 'Rename'), () => { const c = byId(v.id); if (c) openCard(c); });
    const t0 = performance.now(); menu.addEventListener('click', e => { if (performance.now() - t0 < 450) { e.stopPropagation(); e.preventDefault(); } }, true);   // das Loslassen nach dem Halten löst keinen Knopf aus
    menu.addEventListener('pointerdown', e => e.stopPropagation()); document.body.appendChild(menu); offen();
    const r = menu.getBoundingClientRect(), W = innerWidth, H = innerHeight, m = 8; let x = cx + 18, y = cy - r.height / 2; if (x + r.width > W - m) x = cx - 18 - r.width; if (x < m) { x = Math.max(m, Math.min(W - m - r.width, cx - r.width / 2)); y = cy + 30; if (y + r.height > H - m) y = cy - 40 - r.height; }
    { let dr = null; for (const q of document.querySelectorAll('#dock button')) { if (q.offsetParent === null) continue; const t = q.getBoundingClientRect(); if (t.width < 4 || x + r.width <= t.left || x >= t.right) continue; dr = dr == null ? t.top : Math.min(dr, t.top); } const unten = dr != null && dr - m - r.height >= 104 ? dr - m : H - m; y = Math.max(Math.min(104, H - m - r.height), Math.min(unten - r.height, y)); }   // nicht über Leiste und Bau-Knöpfe, wenn es passt
    menu.style.left = Math.round(Math.max(m, x)) + 'px'; menu.style.top = Math.round(Math.max(m, y)) + 'px';
  }
  function rename(id, name) { const st = store(); if (!st[id]) return false; name = String(name || '').trim().slice(0, 28); if (!name) return false; st[id].n = name; st[id].own = 1; key = ''; check(); melde(); try { SIM.saveSoon && SIM.saveSoon(); } catch (e) { /* egal */ } return true; }
  function openCard(v) {
    css(); for (const id of ['vt-card', 'vt-back']) { const old = document.getElementById(id); if (old) old.remove(); }
    const bk = document.createElement('div'); bk.id = 'vt-back'; const c = document.createElement('div'); c.id = 'vt-card'; const zu = () => { c.remove(); bk.remove(); offen(); };
    c.innerHTML = '<h3>' + esc(v.art + ' · ' + v.buildings.length + TX(' Gebäude', ' buildings')) + '</h3><div>' + TX('Name dieses Viertels:', 'Name of this district:') + '</div><input maxlength="28" autocomplete="off"><small>' + TX('Lange Namen stehen in mehreren Zeilen auf dem Schild.', 'Long names are written on several lines.') + '</small><div class="r"><button type="button" class="vt-n">' + TX('Abbrechen', 'Cancel') + '</button><button type="button" class="pri vt-y">OK</button></div>';
    document.body.appendChild(bk); document.body.appendChild(c); offen(); const inp = c.querySelector('input'); inp.value = v.name;
    for (const el of [c, bk]) el.addEventListener('pointerdown', e => e.stopPropagation()); bk.onclick = zu;   // abgedunkelter Hintergrund: Tipp daneben schließt, nichts geht an die Welt
    c.querySelector('.vt-n').onclick = zu; c.querySelector('.vt-y').onclick = () => { rename(v.id, inp.value); zu(); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { rename(v.id, inp.value); zu(); } else if (e.key === 'Escape') zu(); e.stopPropagation(); });
  }
  setInterval(() => { try { const s = S(); if (!s || !window.SIM || !SIM.occ) return; check(); melde();
    if (gewachsen.length && !(window.REGIE && REGIE.busy) && !(window.STORY && STORY.showing)) { const g = gewachsen.shift(); gewachsen.length = 0; toast(TX('„' + g[0] + '“ ist gewachsen – das Viertel hat ein schöneres Schild bekommen.', '“' + g[0] + '” has grown – the district got a finer sign.')); }
    if (MV && (window.G.ghost || window.G.tool || document.getElementById('kdlg') || (window.REGIE && REGIE.busy) || !cache.some(v => v.id === MV.id && v.sign))) moveEnd(); } catch (e) { console.warn(e); } }, 250);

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

  window.VIERTEL = { list() { check(); return cache.slice(); }, of(bid) { check(); return byB[bid] || null; }, rename, refresh() { key = ''; check(); }, draw, drawOv, ovl, POOL,
    insts, hold, drag, drop, tap, moveStart, moveEnd, rotate, place, at: signAt, valid, get moving() { return !!MV; }, STUFE };   // VIERTEL: Haken in render.js (Instanzen, Halten/Ziehen/Tippen)
})();
