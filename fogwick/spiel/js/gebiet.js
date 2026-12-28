// gebiet.js – Gebietserweiterung „Der Nebel weicht“
// Die Karte ist größer als das alte Tal (44×30 → 64×44). Das alte Tal (mit seinen Ringen) bleibt das Start-Gebiet.
// Rundherum liegen Gebiete unter dichtem Nebel; man kauft sie über ein Schild am Nebelrand oder einen Tipp in den Nebel.
// API: window.GEBIET = { count(), buy(id), list(), has(id), owned(x, y), areaAt(x, y), offer(id), ter(x, y), gen(objs, startTer) }
// Speicherstand: S.gebiete = [ids]; alte Stände haben nichts → nur Start-Gebiet.
(() => {
  const OLD_W = 44, OLD_H = 30;
  const AREAS = [
    { id: 'wald', x0: 43, y0: 8, x1: 53, y1: 21, cost: 1500, sign: [44, 13], tree: 0.5, kind: ['pine', 'pine', 'pine', 'bush'],
      de: ['Waldrand', 'Hohe Fichten an der Hauptstraße nach Osten. Holz, Ruhe und Platz für die ersten neuen Häuser.'],
      en: ['Forest Edge', 'Tall spruces along the main road east. Timber, quiet and room for the first new houses.'] },
    { id: 'wiese', x0: 1, y0: 29, x1: 22, y1: 42, cost: 2000, sign: [21, 30], tree: 0.07, kind: ['bush', 'bush', 'pine', 'rock'],
      de: ['Südwiese', 'Weite, flache Wiesen entlang der Landstraße. Ideal für Felder, Höfe und Siedlungen.'],
      en: ['South Meadow', 'Wide, flat meadows along the country road. Ideal for fields, farms and housing.'] },
    { id: 'see', x0: 23, y0: 29, x1: 42, y1: 42, cost: 4500, special: 1, sign: [23, 31], tree: 0.16, kind: ['pine', 'bush', 'bush', 'rock'],
      de: ['Seeufer', 'Ein stiller See im Süden. Die Leute lieben Plätze mit Blick aufs Wasser.'],
      en: ['Lakeshore', 'A quiet lake to the south. People love places with a view of the water.'] },
    { id: 'ost', x0: 54, y0: 8, x1: 62, y1: 21, cost: 2500, sign: [55, 14], tree: 0.09, kind: ['bush', 'rock', 'pine', 'bush'],
      de: ['Ostfeld', 'Offenes Land hinter dem Wald, wo die Hauptstraße die Stadt verlässt. Gut für Gewerbe.'],
      en: ['East Field', 'Open land beyond the forest where the main road leaves town. Good for business.'] },
    { id: 'bach', x0: 43, y0: 22, x1: 62, y1: 42, cost: 5500, special: 1, sign: [44, 33], tree: 0.22, kind: ['pine', 'dead', 'bush', 'rock'],
      de: ['Mühlbach', 'Ein Bach schlängelt sich durchs Tal im Südosten. Viel Platz für eine große Stadt.'],
      en: ['Mill Brook', 'A brook winds through the south-east valley. Lots of room for a big town.'] },
    { id: 'huegel', x0: 43, y0: 1, x1: 62, y1: 7, cost: 9000, special: 1, sign: [50, 7], tree: 0.3, kind: ['rock', 'pine', 'rock', 'dead'], lock: 2,
      de: ['Hügel mit Sternwarte', 'Oben auf dem Hügel steht eine alte Sternwarte. Was dort nachts leuchtet? Öffnet sich in Kapitel 2.'],
      en: ['Observatory Hill', 'An old observatory stands on the hilltop. What glows up there at night? Opens in chapter 2.'] },
    // ---- erweiterte Karte (80×56): Osten und Süden ----
    { id: 'fels', x0: 63, y0: 1, x1: 78, y1: 14, cost: 3000, sign: [64, 13], tree: 0.28, kind: ['rock', 'pine', 'rock', 'bush'],
      de: ['Felsenhang', 'Steiniger Hang über der Ostfeld-Straße. Robust gebaut, mit weitem Blick.'], en: ['Rocky Slope', 'A stony slope above the east road. Built sturdy, with a wide view.'] },
    { id: 'fluss', x0: 63, y0: 15, x1: 78, y1: 28, cost: 6500, special: 1, sign: [64, 16], tree: 0.12, kind: ['bush', 'pine', 'bush', 'rock'],
      de: ['Flussaue', 'Ein Fluss mit Brücke trennt das Land. Uferplätze sind begehrt und teuer.'], en: ['River Meadows', 'A river with a bridge splits the land. Riverside spots are wanted – and pricey.'] },
    { id: 'obst', x0: 63, y0: 29, x1: 78, y1: 42, cost: 4000, sign: [64, 33], tree: 0.18, kind: ['bush', 'bush', 'pine', 'bush'],
      de: ['Obstgärten', 'Alte Obstbäume auf sanften Hügeln. Gut für Höfe und ruhiges Wohnen.'], en: ['Orchards', 'Old fruit trees on gentle hills. Good for farms and quiet living.'] },
    { id: 'suedwald', x0: 1, y0: 43, x1: 22, y1: 54, cost: 3500, sign: [21, 44], tree: 0.4, kind: ['pine', 'pine', 'dead', 'bush'],
      de: ['Südwald', 'Dichter Wald an der Landstraße nach Süden. Wer rodet, findet Platz – und vielleicht mehr.'], en: ['South Woods', 'Dense forest along the southern road. Clear it for room – and maybe more.'] },
    { id: 'moor', x0: 23, y0: 43, x1: 42, y1: 54, cost: 4000, sign: [23, 48], tree: 0.14, kind: ['dead', 'bush', 'rock', 'bush'],
      de: ['Moorwiesen', 'Feuchte Wiesen mit kleinen Tümpeln. Nebel hält sich hier besonders lange.'], en: ['Moor Meadows', 'Damp meadows with small ponds. The fog lingers here the longest.'] },
    { id: 'muehle', x0: 43, y0: 43, x1: 62, y1: 54, cost: 5000, sign: [44, 48], tree: 0.16, kind: ['bush', 'pine', 'rock', 'bush'],
      de: ['Mühlenweg', 'Wo der Mühlbach das Tal verlässt. Platz für Gewerbe und Werkstätten.'], en: ['Mill Lane', 'Where the brook leaves the valley. Room for trade and workshops.'] },
    { id: 'fernblick', x0: 63, y0: 43, x1: 78, y1: 54, cost: 6000, sign: [64, 48], tree: 0.2, kind: ['pine', 'bush', 'rock', 'pine'],
      de: ['Fernblick', 'Die äußerste Ecke des Tals. Von hier sieht man an klaren Tagen bis zu den Bergen.'], en: ['Far View', 'The far corner of the valley. On clear days you can see the mountains.'] },
    // ---- K3-P2: Ostband (Spalten 79–94, Karte 96×56), Kapitel 3. Namen/Beschreibung kommen aus K3TXT.gebiet (P6), Preise [S] ----
    { id: 'werk', lock: 3, x0: 79, y0: 1, x1: 94, y1: 21, cost: 5000, special: 1, sign: [80, 20], tree: 0.2, kind: ['bush', 'dead', 'pine', 'rock'], k3: 'Works Gate' },
    { id: 'trasse1', lock: 3, fest: 1, nb: ['werk'], x0: 79, y0: 22, x1: 93, y1: 33, cost: 3000, sign: [80, 27], tree: 0.42, kind: ['bush', 'bush', 'bush', 'dead'], k3: 'Old Line 1' },
    { id: 'trasse2', lock: 3, fest: 1, nb: ['trasse1'], x0: 79, y0: 34, x1: 93, y1: 44, cost: 3500, sign: [80, 37], tree: 0.42, kind: ['bush', 'bush', 'dead', 'pine'], k3: 'Old Line 2' },
    { id: 'trasse3', lock: 3, fest: 1, nb: ['trasse2'], x0: 79, y0: 45, x1: 93, y1: 54, cost: 4000, sign: [80, 49], tree: 0.42, kind: ['bush', 'bush', 'pine', 'dead'], k3: 'Old Line 3' },
  ];
  // K3-P2: Texte der Ostband-Gebiete aus window.K3TXT.gebiet[id] = { name, desc } (je String oder { de, en }); ohne Text nur der Eigenname
  for (const a of AREAS) if (a.k3) for (const l of ['de', 'en']) Object.defineProperty(a, l, { get() { const g = window.K3TXT && K3TXT.gebiet && K3TXT.gebiet[a.id], pick = v => v && typeof v === 'object' ? v[l] : v; return [(g && pick(g.name)) || a.k3, (g && pick(g.desc)) || '']; } });
  const OSTW = 80;   // K3-P2: Breite der Karte 0.18–0.26; Baum-Nummern links davon bleiben 20000 + y·80 + x
  // Die alten Ringe (900 / 2600) sind jetzt ganz normale Gebiete: gleiche Karte, gleicher Kauf. Gespeichert bleibt S.ring.
  const RINGA = [
    { id: 'dorfrand', ring: 1, cost: 900, sign: [8, 14], de: ['Dorfrand', 'Das Land gleich hinter den ersten Häusern. Günstig und nah am Rathaus.'], en: ['Village Edge', 'The land just past the first houses. Cheap and close to the town hall.'] },
    { id: 'talrand', ring: 2, cost: 2600, sign: [4, 14], de: ['Talrand', 'Bis an die Hänge des Tals. Danach geht es nur noch über die Nebel-Gebiete weiter.'], en: ['Valley Rim', 'Up to the valley slopes. Beyond lie only the fog lands.'] },
  ];
  // 37-LAND: Kauf-Regel „nur, was an eigenes Land grenzt“ (gemeinsame Kante) – in neuen UND alten Ständen. Nachbarn kommen aus den echten Rechtecken;
  // nur die alte Bahntrasse (fest) behält ihre Reihenfolge über nb. Die Ringe gehen weiter der Reihe nach (Dorfrand → Talrand). Gekauftes bleibt gekauft.
  const BY = {}; for (const a of RINGA) BY[a.id] = a; for (const a of AREAS) BY[a.id] = a;
  const L = () => (window.LANG === 'en' ? 'en' : 'de');
  const SIMr = () => window.SIM, Sr = () => window.SIM && SIM.S;
  let grid = null, gridRef = null, gridLen = -1;
  const NONE = []; const owned = () => { const S = Sr(); if (S) land31(S); return (S && Array.isArray(S.gebiete)) ? S.gebiete : NONE; };
  // 31-LAND: Staffelpreis nach Anzahl gekaufter Gebiete (Ringe zählen mit). Story-Gebiete fest außerhalb der Staffel:
  // Hügel 3.000 (Zuschuss fürs Denkmal), Ostband (K3) beim alten Preis, Seeufer höchstens 4.500.
  // Alte Stände (S.flags.land31 = 'alt'): je Gebiet nie teurer als der alte Lagepreis; nichts wird zurückgezahlt.
  const STAFFEL = [500, 900, 1500, 2200, 3000, 3800, 4600, 5400, 6000], STAFFEL_END = 6500, FEST = { huegel: 3000 }, DECKEL = { see: 4500 };   // 31-LAND
  const imStaffel = a => !!a && !(a.id in FEST) && a.lock !== 3;   // 31-LAND
  function land31(S) {   // 31-LAND: Stand einordnen (einmal) + Ring-Preise in G.RING_COST durchreichen (sim.js expand / ui.expand lesen dort)
    if (!S.flags) S.flags = {};
    if (!S.flags.land31) S.flags.land31 = (S.fresh || (!S.day && !S.ring && !(Array.isArray(S.gebiete) && S.gebiete.length))) ? 'neu' : 'alt';
    const RC = window.G && G.RING_COST; if (RC && !RC.l31) { try { Object.defineProperty(RC, 'l31', { value: 1 }); for (const a of RINGA) Object.defineProperty(RC, a.ring - 1, { get: () => a.cost, set() {}, enumerable: true, configurable: true }); } catch (e) { /* egal */ } }
  }
  function zahl() { const S = Sr(); if (!S) return 0; let n = Math.min(2, S.ring || 0); for (const id of owned()) if (BY[id] && !BY[id].ring && imStaffel(BY[id])) n++; return n; }   // 31-LAND: Kauf-Zähler
  function preis(a, k) {   // 31-LAND: Preis des Gebiets, wenn vorher k Staffel-Gebiete gekauft sind
    if (a.id in FEST) return FEST[a.id]; if (!imStaffel(a)) return a.alt;
    let p = k < STAFFEL.length ? STAFFEL[k] : STAFFEL_END; if (DECKEL[a.id]) p = Math.min(p, DECKEL[a.id]);
    const S = Sr(); if (S && S.flags && S.flags.land31 === 'alt') p = Math.min(p, a.alt);
    return p;
  }
  for (const a of RINGA.concat(AREAS)) { a.alt = a.cost; Object.defineProperty(a, 'cost', { get: () => preis(a, zahl()), set() {}, enumerable: true, configurable: true }); }   // 31-LAND: alle Leser (Schilder, Story, dev) sehen den aktuellen Preis
  function rebuild() {
    const own = owned(); if (grid && own === gridRef && own.length === gridLen) return; gridRef = own; gridLen = own.length;
    const MW = SIMr() ? SIM.MW : 64, MH = SIMr() ? SIM.MH : 44; grid = new Uint8Array(MW * MH);
    for (const id of own) { const a = BY[id]; if (!a) continue; for (let y = a.y0; y <= a.y1; y++) for (let x = a.x0; x <= a.x1; x++) grid[y * MW + x] = 1; }
  }
  const has = id => { const a = BY[id]; if (a && a.ring) { const S = Sr(); return !!S && S.ring >= a.ring; } return owned().includes(id); };
  const inR = (q, x, y) => q && x >= q.x && y >= q.y && x < q.x + q.w && y < q.y + q.h;
  function ringAt(x, y) { const R = SIMr() && SIM.RINGS; if (!R) return null; if (inR(R[0], x, y)) return null; if (inR(R[1], x, y)) return BY.dorfrand; if (inR(R[2], x, y)) return BY.talrand; return null; }
  function areaAt(x, y) { const r = ringAt(x, y); if (r) return r; for (const a of AREAS) if (x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1) return a; return null; }
  function chapter() { const S = Sr(); return (S && S.flags && +S.flags.kapitel) || 1; }   // Kapitel-Nummer setzt story.js (S.flags.kapitel); Sternwarte ab 2
  const kasten = a => { if (!a.ring) return a; const R = SIM.RINGS[a.ring]; return { x0: R.x, y0: R.y, x1: R.x + R.w - 1, y1: R.y + R.h - 1 }; };   // 37-LAND
  const kante = (p, q) => { const ox = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0), oy = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0); return (ox === -1 && oy >= 0) || (oy === -1 && ox >= 0); };   // 37-LAND: genau eine Kante, Ecke zählt nicht
  const NB = {}; const nachbarn = a => NB[a.id] || (NB[a.id] = a.ring ? (a.ring > 1 ? ['dorfrand'] : []) : a.fest ? a.nb : RINGA.concat(AREAS).filter(b => b !== a && kante(kasten(a), kasten(b))).map(b => b.id));   // 37-LAND
  const lockedByChapter = a => !!(a.lock && chapter() < a.lock);

  // Gelände der neuen Gebiete: Straßen-Anschlüsse, See, Bach (nur außerhalb des alten Tals; das alte Tal bleibt unverändert)
  // WEG: Plan „Straßen frei bauen“ 3.6b – neue Spiele (S.flags.wegeFrei) bekommen leere Gebiete: nur Feldeinfahrten (2 Felder, Gatter),
  // alter Sternwarten-Weg (Feldweg x 50, y 2–14) und die alte Steinbrücke (70,22). Alte Stände behalten terAlt (eingefroren über S.ter).
  const EINFAHRT = [[48, 14], [48, 13], [58, 16], [58, 17], [66, 16], [66, 17], [74, 14], [74, 13], [21, 36], [20, 36], [23, 32], [24, 32], [21, 49], [20, 49], [23, 50], [24, 50]];   // WEG
  const EINF = new Set(EINFAHRT.map(e => e[1] * 4096 + e[0]));
  const frei = () => { const S = Sr(); return !!(S && S.flags && S.flags.wegeFrei); };
  function terNeu(x, y) {   // WEG
    if (x < OLD_W && y < OLD_H) return null;
    if (x >= 79 && window.K3WELT) { const k = K3WELT.ter(x, y); if (k != null) return k; }   // K3-P2: Fluss im Ostband
    if (((x - 33) / 5.2) ** 2 + ((y - 38) / 2.6) ** 2 <= 1) return 2;
    if (x === 70 && y === 22) return 6;   // alte Steinbrücke (Brücke = 6, Bild st_steinbruecke)
    if (y === 22 && x >= 63 && x <= 78) return 2;
    if (x === 57 && y >= 23 && y <= 54) return 2;
    if ((x === 30 || x === 31) && (y === 51 || y === 52) || (x === 36 && y === 45) || (x === 37 && y === 45) || (x === 27 && y === 46)) return 2;
    if (x === 50 && y >= 2 && y <= 14) return 3;
    if (EINF.has(y * 4096 + x)) return 3;
    return null;
  }
  const ter = (x, y) => frei() ? terNeu(x, y) : terAlt(x, y);
  function terAlt(x, y) {
    if (x < OLD_W && y < OLD_H) return null;
    if (x >= 79 && window.K3WELT) { const k = K3WELT.ter(x, y); if (k != null) return k; }   // K3-P2: Fluss im Ostband
    // See im Seeufer
    if (((x - 33) / 5.2) ** 2 + ((y - 38) / 2.6) ** 2 <= 1) return 2;
    // Mühlbach (mit Straßenbrücke = Straße)
    // erweiterte Karte: Fluss (Brücke bei x 70), Osttangente x 70, Südstraße y 48, Moortümpel, Bach bis zum Südrand
    if (x === 70 && (y === 15 || y === 34 || y === 48)) return 5;
    if (x === 70 && y >= 1 && y <= 54) return 4;
    if (y === 22 && x >= 63 && x <= 78) return 2;
    if (y === 48 && x >= 1 && x <= 78) return x === 22 || x === 70 ? 5 : x === 57 ? 4 : 4;
    if (x === 57 && y >= 23 && y <= 54 && y !== 34 && y !== 48) return 2;
    if ((x === 30 || x === 31) && (y === 51 || y === 52) || (x === 36 && y === 45) || (x === 37 && y === 45) || (x === 27 && y === 46)) return 2;
    // Querstraße in den Süden-Osten, Bergstraße zum Hügel
    if (y === 34 && x >= 23 && x <= 78) return x === 22 ? 5 : 4;
    if (x === 50 && y >= 2 && y <= 14) return 4;
    if (x === 50 && y === 15) return 5;
    if (x === 22 && y === 34) return 5;
    return null;
  }
  // Natur der neuen Gebiete (eigener Zufall, eigene Nummern ab 5000 → alte Spielstände und gefällte Bäume bleiben gültig)
  function gen(objs, startTer, cut) {
    const MW = SIM.MW, MH = SIM.MH, put = (x, y, rr, k, n) => {
      if (x < OLD_W && y < OLD_H) return; if (startTer(x, y)) return;
      let near = false; for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (startTer(x + dx, y + dy)) near = true;
      const a = areaAt(x, y), edge = !a || a.ring; const p = edge ? 0.85 : near ? a.tree * 0.25 : a.tree;
      if (rr < p && !(cut && cut[n])) { const kinds = a && a.kind ? a.kind : ['pine', 'pine', 'dead', 'rock'], kind = kinds[(k * kinds.length) | 0]; objs.push({ kind, x, y, v: (k * 97 | 0) & 3, block: true, n }); } };
    // 1) Bereich der Karte 0.17 (64×44): gleicher Zufall, gleiche Nummern → gefällte Bäume alter Stände bleiben gefällt
    let s = 98765; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); let n = 5000;
    for (let y = 0; y < 44; y++) for (let x = 0; x < 64; x++) { const rr = r(), k = r(); n++; if (x < MW && y < MH) put(x, y, rr, k, n); }
    // 2) neue Fläche: eigener Zufall, Nummern ab 20000 nach Lage
    let s2 = 424242; const r2 = () => ((s2 = (s2 * 16807) % 2147483647) / 2147483647);
    // K3-P2: läuft immer über 80 Spalten (Karte 0.18–0.26) → gleicher Zufall und gleiche Nummern, auch wenn die Karte breiter ist
    for (let y = 0; y < MH; y++) for (let x = 0; x < OSTW; x++) { const rr = r2(), k = r2(); if (x < 64 && y < 44) continue; if (x < MW) put(x, y, rr, k, 20000 + y * OSTW + x); }
    // 3) K3-P2: Ostband (ab Spalte 80): eigener Zufall, Nummern ab 30000; Gleis und feste Büsche bleiben frei
    let s3 = 271985; const r3 = () => ((s3 = (s3 * 16807) % 2147483647) / 2147483647), K3 = window.K3WELT;
    for (let y = 0; y < MH; y++) for (let x = OSTW; x < MW; x++) { const rr = r3(), k = r3(); if (K3 && K3.reserviert(x, y)) continue; put(x, y, rr, k, 30000 + y * 16 + (x - OSTW)); }
    if (K3) try { K3.gen(objs, startTer, cut); } catch (e) { console.warn('k3welt', e); }   // K3-P2: Gleis, Orte, feste Büsche
    if (window.BESONDER) try { BESONDER.gen(objs, startTer); } catch (e) { console.warn('besonder', e); }   // BESONDER: eine Besonderheit pro Gebiet
    if (window.SPURFILM && SPURFILM.welt) try { SPURFILM.welt(objs, startTer, cut); } catch (e) { console.warn('allee', e); }   // 27B-FILM: Linden-Allee + Bank am Sternwarten-Weg (Hang-Film)
  }

  // ---------- Kaufkarte ----------
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, L() === 'en' ? ',' : '.');
  const TX = {
    de: { t: 'Neues Land', buy: 'Kaufen', later: 'Später', miss: 'Es fehlen {g} G', cap: 'Öffnet sich in Kapitel {k}', first: 'Erst {n} kaufen', got: 'Der Nebel weicht: {n}', via: 'Kaufen für {g} G (mit {n})', all: 'Alle kaufen', back: 'Zurück', sum: 'Summe', step: 'Dazwischen liegt Land, das du noch nicht hast. Alles auf einmal:', mehr: 'Jedes weitere Land kostet etwas mehr.', zusch: 'Das Land gibt einen Zuschuss für das alte Denkmal.' },   // 28-GEBIET   // 31-LAND: mehr, zusch
    en: { t: 'New land', buy: 'Buy', later: 'Later', miss: '{g} G missing', cap: 'Opens in chapter {k}', first: 'Buy {n} first', got: 'The fog lifts: {n}', via: 'Buy for {g} G (with {n})', all: 'Buy all', back: 'Back', sum: 'Total', step: 'There is land in between you don\'t own yet. All at once:', mehr: 'Each new piece of land costs a little more.', zusch: 'The county pays part of it to save the old monument.' },   // 28-GEBIET   // 31-LAND: mehr, zusch
  };
  const tx = (k, o) => { let s = TX[L()][k]; for (const q in (o || {})) s = s.split('{' + q + '}').join(o[q]); return s; };
  function css() {
    if (document.getElementById('gb-css')) return; const st = document.createElement('style'); st.id = 'gb-css';
    st.textContent = '#gb-card{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 84px);width:min(92vw,400px);z-index:60;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px var(--woodD,#5a3010),inset 0 3px 0 var(--papL,#fff6dc),0 6px 0 2px rgba(45,22,6,.4),0 10px 22px rgba(30,15,5,.35);padding:8px 12px 10px;color:var(--ink,#4a2a12);font-family:Jx,Px,ui-monospace,monospace;font-size:19px;line-height:1.08;letter-spacing:.2px}'
      + '#gb-card h3{margin:0 0 4px;font-size:24px;font-weight:400;line-height:1.08;color:var(--brass-hi,#7a4a10)}#gb-card p{margin:4px 0 8px;font-size:19px;line-height:1.08}'
      + '#gb-card .gb-row{display:flex;gap:8px;justify-content:flex-end;align-items:center}#gb-card .gb-pr{margin-right:auto;font-size:21px;font-weight:400}'
      + '#gb-card button{min-height:42px;min-width:96px;font-family:inherit}#gb-card button:disabled{opacity:.5}'
      + '#gb-card .gb-mehr{margin:-4px 0 6px;font-size:16px;opacity:.8}#gb-card .gb-miss{font-size:17px;color:var(--red,#c0392b);margin-top:4px;text-align:right}'
      + '#gb-card .gb-via{margin:-2px 0 6px;font-size:18px;color:var(--brass-hi,#7a4a10)}#gb-card .gb-ls{margin:2px 0 8px;padding:4px 8px;border-top:2px dashed rgba(90,48,16,.35);border-bottom:2px dashed rgba(90,48,16,.35)}'
      + '#gb-card .gb-li{display:flex;justify-content:space-between;gap:8px;font-size:18px;line-height:1.25}#gb-card .gb-li b{font-weight:400;white-space:nowrap}#gb-card .gb-li.gb-sum{margin-top:3px;font-size:20px;color:var(--brass-hi,#7a4a10)}'
      + '@media (max-height:460px){#gb-card .gb-stp{display:none}#gb-card .gb-mehr{display:none}#gb-card .gb-li{font-size:16px;line-height:1.1}#gb-card .gb-li.gb-sum{font-size:17px}#gb-card .gb-ls{margin:0 0 4px}}';   // 28-GEBIET
    document.head.appendChild(st);
  }
  // über die Knopfleiste (Menü/Kasse/Ziele/Bauen) legen, nichts überdecken
  function place(c) {
    const r = c.getBoundingClientRect(); let top = innerHeight;
    for (const id of ['dock', 'bBuild', 'bMenu', 'bMoney', 'bGoals', 'ktone']) { const e = document.getElementById(id); if (!e) continue; const d = e.getBoundingClientRect(); if (!d.width || !d.height) continue; if (d.right > r.left && d.left < r.right) top = Math.min(top, d.top); }
    const hud = document.getElementById('hud') || document.getElementById('top'), hb = hud ? hud.getBoundingClientRect().bottom : 60;
    let bottom = Math.max(10, innerHeight - top + 8); if (innerHeight - bottom - r.height < hb + 4) bottom = Math.max(10, innerHeight - r.height - hb - 4);
    c.style.bottom = bottom + 'px';
  }
  // 37-LAND: die Karte öffnet beim Loslassen – der Klick desselben Tipps traf sonst „Später“ (Karte sofort wieder zu, v. a. Handy quer) oder „Kaufen“
  function schutz(c) { const t0 = performance.now(); c.addEventListener('click', e => { if (e.isTrusted && performance.now() - t0 < 400) { e.stopPropagation(); e.preventDefault(); } }, true); }
  function close() { const c = document.getElementById('gb-card'); if (c) c.remove(); }
  const ringBlock = a => a.ring && Sr() && Sr().ring < a.ring - 1;
  const nachbarFehlt = a => !a.ring && !nachbarn(a).some(has);   // 37-LAND: kein eigenes Land grenzt an
  const nbNamen = a => nachbarn(a).filter(n => !lockedByChapter(BY[n])).map(n => BY[n][L()][0]).join(L() === 'en' ? ' or ' : ' oder ');
  function offer(id) {
    const a = BY[id]; if (!a || has(id)) return false; css(); close();
    const [name, desc] = a[L()], S = Sr(), gold = S ? S.gold : 0, rb = ringBlock(a), nf = nachbarFehlt(a), lk = lockedByChapter(a) || rb || nf;   // WEG
    const pf = lk && !lockedByChapter(a) ? pfad(a) : null; if (pf && pf.ids.length > 1) return offerPfad(a, pf);   // 28-GEBIET: nicht angrenzend → Zwischengebiete mitkaufen
    const c = document.createElement('div'); c.id = 'gb-card';
    c.innerHTML = '<h3>' + tx('t') + ': ' + name + '</h3><p>' + desc + '</p>' + (lk || !(a.id in FEST || imStaffel(a)) ? '' : '<p class="gb-mehr">' + tx(a.id in FEST ? 'zusch' : 'mehr') + '</p>')   // 31-LAND
      + '<div class="gb-row"><span class="gb-pr">' + (lk ? (window.FWICO ? FWICO('lock') + ' ' : '') /* 32-JOB2: Schloss gezeichnet */ + (lockedByChapter(a) ? tx('cap', { k: a.lock }) /* 37-LAND: Kapitel zuerst */ : rb ? tx('first', { n: BY.dorfrand[L()][0] }) : tx('first', { n: nbNamen(a) })) : fmt(a.cost) + ' G') + '</span>'
      + '<button class="gb-n">' + tx('later') + '</button>' + (lk ? '' : '<button class="gb-y pri"' + (gold < a.cost ? ' disabled' : '') + '>' + tx('buy') + '</button>') + '</div>'
      + (!lk && gold < a.cost ? '<div class="gb-miss">' + tx('miss', { g: fmt(a.cost - gold) }) + '</div>' : '');
    document.body.appendChild(c); place(c);
    c.querySelector('.gb-n').onclick = close;
    const y = c.querySelector('.gb-y'); if (y) y.onclick = () => { if (buy(id)) close(); };
    c.addEventListener('pointerdown', e => e.stopPropagation()); schutz(c);
    return true;
  }
  // 28-GEBIET: günstigster Weg über noch nicht gekaufte Zwischengebiete (Dijkstra nach Preis). Kapitel-gesperrte Gebiete werden nie übersprungen.
  // Ergebnis { ids: [erstes … Ziel], sum } oder null (kein Weg → alter Hinweis)
  function pfad(z) {   // 31-LAND: Dijkstra über (Gebiet, Anzahl Staffel-Gebiete im Weg) – jedes Zwischengebiet kostet den nächsten Staffelpreis
    if (!z || has(z.id) || lockedByChapter(z)) return null; const k0 = zahl(); if (kaufbar(z)) { const c = preis(z, k0); return { ids: [z.id], pr: [c], sum: c }; }
    const N = RINGA.concat(AREAS).filter(a => !has(a.id) && !lockedByChapter(a)), dist = {}, prev = {}, done = {}, node = {};
    const st = a => (imStaffel(a) ? 1 : 0);
    for (const a of N) if (kaufbar(a)) { const k = a.id + '|' + st(a); dist[k] = preis(a, k0); node[k] = [a, st(a), preis(a, k0)]; }
    // Wer schaltet wen frei? Ring n → Ring n+1, sonst jeder Nachbar (37-LAND)
    const opens = (p, x) => nachbarn(x).includes(p.id);
    const inWeg = (k, id) => { for (; k; k = prev[k]) if (node[k][0].id === id) return true; return false; };
    let ziel = null;
    for (;;) {
      let u = null; for (const k in dist) if (!done[k] && (u == null || dist[k] < dist[u])) u = k;
      if (u == null) break; done[u] = 1; const [ua, uj] = node[u]; if (ua === z) { ziel = u; break; }
      for (const x of N) if (x !== ua && opens(ua, x) && !inWeg(u, x.id)) { const c = preis(x, k0 + uj), nk = x.id + '|' + (uj + st(x)), d = dist[u] + c; if (!done[nk] && (dist[nk] == null || d < dist[nk])) { dist[nk] = d; prev[nk] = u; node[nk] = [x, uj + st(x), c]; } }
    }
    if (ziel == null) return null; const ids = [], pr = []; for (let k = ziel; k; k = prev[k]) { ids.unshift(node[k][0].id); pr.unshift(node[k][2]); } return { ids, pr, sum: dist[ziel] };
  }
  function offerPfad(a, pf) {   // 28-GEBIET: Karte „Kaufen für X G (mit …)“ → Tipp → Liste mit Einzelpreisen und Summe → alle kaufen
    const [name, desc] = a[L()], gold = Sr() ? Sr().gold : 0, zw = pf.ids.slice(0, -1).map(i => BY[i][L()][0]).join(' + '), arm = gold < pf.sum;
    const c = document.createElement('div'); c.id = 'gb-card';
    const miss = arm ? '<div class="gb-miss">' + tx('miss', { g: fmt(pf.sum - gold) }) + '</div>' : '';
    const kurz = () => { c.innerHTML = '<h3>' + tx('t') + ': ' + name + '</h3><p>' + desc + '</p><p class="gb-via">' + tx('via', { g: fmt(pf.sum), n: zw }) + '</p>'
      + '<div class="gb-row"><span class="gb-pr">' + fmt(pf.sum) + ' G</span><button class="gb-n">' + tx('later') + '</button><button class="gb-y pri">' + tx('buy') + '</button></div>' + miss;
      c.querySelector('.gb-n').onclick = close; c.querySelector('.gb-y').onclick = lang; place(c); };
    const lang = () => { c.innerHTML = '<h3>' + tx('t') + ': ' + name + '</h3><p class="gb-stp">' + tx('step') + '</p><div class="gb-ls">'
      + pf.ids.map((i, n) => '<div class="gb-li"><span>' + BY[i][L()][0] + '</span><b>' + fmt(pf.pr ? pf.pr[n] : BY[i].cost) + ' G</b></div>').join('')   // 31-LAND: Staffelpreis je Schritt
      + '<div class="gb-li gb-sum"><span>' + tx('sum') + '</span><b>' + fmt(pf.sum) + ' G</b></div></div>'
      + '<div class="gb-row"><button class="gb-b">' + tx('back') + '</button><button class="gb-y pri"' + (arm ? ' disabled' : '') + '>' + tx('all') + '</button></div>' + miss;
      c.querySelector('.gb-b').onclick = kurz; const y = c.querySelector('.gb-y'); if (!arm) y.onclick = () => { if (buyPfad(a.id)) close(); }; place(c); };
    document.body.appendChild(c); kurz();
    c.addEventListener('pointerdown', e => e.stopPropagation()); schutz(c);
    return true;
  }
  // 28-GEBIET: alle Gebiete des Weges nacheinander kaufen (jedes mit eigener Freischalt-Logik); Ereignisse gestaffelt, damit Fundstück-Karten sich nicht verdrängen
  const EVQ = []; let evT = 0, evLast = 0;
  function evPump() {
    evT = 0; if (!EVQ.length) return;
    if (document.getElementById('fd-found') || performance.now() - evLast < 5200) { evT = setTimeout(evPump, 600); return; }
    evLast = performance.now(); const id = EVQ.shift(); try { window.G && G.emit && G.emit('event', { type: 'gebiet', id }); } catch (e) { /* egal */ }
    if (EVQ.length) evT = setTimeout(evPump, 600);
  }
  function buyPfad(id) {
    const z = BY[id], S = Sr(), pf = pfad(z); if (!S || !pf || S.gold < pf.sum) return false;
    const got = [];
    for (let i = 0; i < pf.ids.length; i++) { if (!buy(pf.ids[i], i < pf.ids.length - 1, true)) break; got.push(pf.ids[i]); }
    if (!got.length) return false;
    EVQ.push(...got); evLast = 0; if (!evT) evPump();
    return has(id);
  }
  function buy(id, leise, ohneEv) {   // 28-GEBIET: leise = Zwischengebiet (kein Ton/Toast), ohneEv = Ereignis kommt gestaffelt aus buyPfad
    const a = BY[id], S = Sr(); if (!a || !S || has(id) || lockedByChapter(a) || nachbarFehlt(a) || S.gold < a.cost) return false;   // WEG
    if (a.ring) {   // alter Ring: über den bisherigen Ausbau (Kasse, Buchung, Ansehen) – nur in Reihenfolge
      if (ringBlock(a) || S.ring !== a.ring - 1) return false; const R = SIM.RINGS[a.ring], box = { x0: R.x, y0: R.y, x1: R.x + R.w - 1, y1: R.y + R.h - 1 };
      try { if (window.VIEW && VIEW.lift) VIEW.lift(box, () => G.expand()); else G.expand(); } catch (e) { G.expand(); }
      try { !leise && window.SND && SND.play('aufwerten'); window.ui && ui.update && ui.update(); !ohneEv && window.G && G.emit && G.emit('event', { type: 'gebiet', id }); } catch (e) { /* egal */ }   // 28-GEBIET
      return S.ring >= a.ring;
    }
    if (!Array.isArray(S.gebiete)) S.gebiete = [];
    const c = a.cost;   // 31-LAND: Preis vor dem Eintragen festhalten (sonst zählt die Staffel das neue Gebiet schon mit)
    S.gebiete.push(id); rebuild();
    if (SIM.buyLand) SIM.buyLand(c); else S.gold -= c;
    try { window.VIEW && VIEW.lift && VIEW.lift(a); } catch (e) { /* egal */ }
    if (!leise) try { if (window.SND) { SND.play('aufwerten'); SND.scene && SND.scene('amb_wind', { gain: 0.7 }); setTimeout(() => { try { SND.sceneEnd && SND.sceneEnd(); } catch (e) { /* egal */ } }, 4200); } } catch (e) { /* egal */ }
    if (!leise) try { window.ui && ui.toast && ui.toast(tx('got', { n: a[L()][0] })); window.ui && ui.update && ui.update(); } catch (e) { /* egal */ }
    if (!ohneEv) try { window.G && G.emit && G.emit('event', { type: 'gebiet', id }); } catch (e) { /* egal */ }   // 28-GEBIET
    return true;
  }
  // GEBIET: Kauf-Schild – nur kaufbare Gebiete zeigen; Platz = Mitte der noch freien Fläche (Ringe: Mitte je Randstreifen, nie über dem eigenen Dorf)
  const kaufbar = a => !!a && !has(a.id) && !lockedByChapter(a) && !nachbarFehlt(a) && (!a.ring || (Sr() && Sr().ring === a.ring - 1));   // GEBIET
  function spots(a) {   // GEBIET: Kandidaten [x, y] in Feldern (Mitte), bevorzugte zuerst
    if (!a.ring) return [[(a.x0 + a.x1 + 1) / 2, (a.y0 + a.y1 + 1) / 2]];
    const R = SIMr() && SIM.RINGS, o = R && R[a.ring], i = R && R[a.ring - 1]; if (!o || !i) return [[a.sign[0] + 0.5, a.sign[1] + 0.5]];
    const my = (i.y + i.y + i.h) / 2, mx = (i.x + i.x + i.w) / 2;
    const rx = (i.x + i.w + o.x + o.w) / 2, by = (i.y + i.h + o.y + o.h) / 2, lx = (o.x + i.x) / 2, ty = (o.y + i.y) / 2, qx = i.w / 4, qy = i.h / 4, out = [];
    for (const f of [0, -1, 1]) out.push([rx, my + f * qy], [mx + f * qx, by], [lx, my + f * qy], [mx + f * qx, ty]);   // rechts, unten, links, oben (Streifen zwischen altem und neuem Ring); erst Mitte, dann Viertel
    return out;
  }
  window.GEBIET = {
    AREAS, OLD_W, OLD_H,
    count: () => { const S = Sr(); return owned().length + (S ? Math.min(2, S.ring || 0) : 0); },   // 37-LAND: Dorfrand und Talrand zählen mit (sonst wäre das „erste Gebiet“ am Schwarzen Brett erst der dritte Kauf)
    RINGA,
    list: () => RINGA.concat(AREAS).map(a => ({ id: a.id, name: a[L()][0], desc: a[L()][1], cost: a.cost, owned: has(a.id), locked: lockedByChapter(a), box: a.ring ? (R => [R.x, R.y, R.x + R.w - 1, R.y + R.h - 1])(SIM.RINGS[a.ring]) : [a.x0, a.y0, a.x1, a.y1], sign: a.sign, special: !!a.special, ring: a.ring || 0, blocked: nachbarFehlt(a) || !!ringBlock(a), nachbarn: nachbarn(a).slice(), buyable: kaufbar(a), spots: spots(a) })),   // WEG   // GEBIET: buyable, spots
    has, buy: id => buy(id), buyPfad, pfad: id => { const p = pfad(BY[id]); return p && { ids: p.ids.slice(), pr: p.pr.slice(), sum: p.sum }; }, zahl, preis: (id, k) => BY[id] && preis(BY[id], k == null ? zahl() : k), STAFFEL, /* 31-LAND */ offer, close, areaAt, ter, gen, terAlt, terNeu, EINFAHRT, nachbarFehlt: id => !!BY[id] && nachbarFehlt(BY[id]),   // WEG   // 28-GEBIET: buy/buyPfad/pfad
    kaufbar: id => kaufbar(BY[id]),   // GEBIET
    owned(x, y) { rebuild(); return grid[y * SIM.MW + x] === 1; },
    reset() { grid = null; gridRef = null; gridLen = -1; },
  };
})();
