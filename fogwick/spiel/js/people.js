// ALTER: zentrale Altersregel für alles Romantische (Schwärmerei, Date, Mixtape, Paar, Verlobung, Hochzeit, Laternen-Spaziergang, Partner aus dem Nachbarort).
// Unter 18: nie romantisch, nur Freundschaft. Erwachsene: Abstand höchstens 15 Jahre UND der/die Jüngere mindestens halbes Alter des/der Älteren + 7
// (so gibt es kein 18 & 30, aber 30 & 45 oder 50 & 65 bleiben möglich). Jeder romantische Weg fragt ALTER.ok(a, b) – immer mit dem aktuellen Alter.
window.ALTER = (() => {
  const ADULT = 18, GAP = 15;
  const minor = p => !p || !(p.age >= ADULT);
  function ok(a, b) { if (!a || !b || a === b || minor(a) || minor(b)) return false; const lo = Math.min(a.age, b.age), hi = Math.max(a.age, b.age); return hi - lo <= GAP && lo >= hi / 2 + 7; }
  const adultPair = (a, b) => !!a && !!b && a !== b && !minor(a) && !minor(b);   // bestehende Paare/Ehen: nur unter 18 zählt (Abstand nur für NEUE Romanzen)
  function range(age) { return [Math.max(ADULT, age - GAP, Math.ceil(age / 2 + 7)), Math.min(age + GAP, Math.floor((age - 7) * 2))]; }   // erlaubte Partner-Alter
  // Bereinigung (Laden alter Stände // MIG und jeden Tag): nur wo jemand unter 18 ist → still zu Freundschaft. Bestehende Paare/Ehen zweier Erwachsener bleiben immer.
  function clean(S) {
    if (!S || !Array.isArray(S.people)) return 0;
    const by = new Map(S.people.map(p => [p.id, p])); let n = 0;
    for (const p of S.people) {
      if (p.crush) { const o = by.get(p.crush); if (!o || !adultPair(p, o)) { p.crush = 0; n++; } }   // Zuneigung (rel) bleibt = Freundschaft
      const f = p.fam;
      if (f && f.pa) { const o = by.get(f.pa); if (o && !adultPair(p, o)) { for (const [x, y] of [[p, o], [o, p]]) if (x.fam && x.fam.pa === y.id) { x.fam.pa = 0; x.fam.st = 's'; x.fam.wd = 0; x.single = true; } n++; } }
      if (Array.isArray(p.mem)) for (const m of p.mem) if (m && (m.k === 'verknallt' || m.e === 'verknallt') && !adultPair(p, by.get(m.w))) { if (m.k === 'verknallt') { m.k = 'gespraech'; if (!m.th) m.th = 'wetter'; } m.e = 'nett'; n++; }
      if (p.lastEmo === 'verknallt' && !adultPair(p, by.get(p.lastTalk))) p.lastEmo = 'nett';
    }
    const fol = S.sl && S.sl.fol;
    if (fol && Array.isArray(fol.verlobt)) { const L = fol.verlobt.filter(v => v && adultPair(by.get(v.a), by.get(v.b))); n += fol.verlobt.length - L.length; fol.verlobt = L; }
    return n;
  }
  // Einzelprüfung beim Altern (familie.js nach dem neuen Alter): Paar oder Schwärmerei, die nicht mehr passt, still lösen
  function check(p, get) { if (!p) return; if (p.crush) { const o = get(p.crush); if (!o || !adultPair(p, o)) { if (o && o.crush === p.id) o.crush = 0; p.crush = 0; } }
    const f = p.fam, o = f && f.pa && get(f.pa); if (o && o.fam && o.fam.pa === p.id && !adultPair(p, o)) { for (const x of [p, o]) { x.fam.pa = 0; x.fam.st = 's'; x.fam.wd = 0; x.single = true; } } }
  return { ADULT, GAP, minor, ok, adultPair, range, clean, check };
})();
// Nebeltal '85 – Personen-Engine (Agent STADT), übernommen aus konzept/proto.
// Kopf-Takt: 1 Takt = 10 Spielminuten (Bedürfnisse → Nutzen-Wahl → Tätigkeit, Gespräche, Klatsch, Stress).
// Körper: jedes Bild (Figur läuft Feld für Feld über Gehsteige/Wege, geht in Gebäude hinein und kommt heraus).
// Alles ist Datentabelle: neue Archetypen/Dränge/Stimmungs-Varianten = neue Zeilen, kein neuer Code.
{
'use strict';
const TPH = 6, TPD = 144, T = 16;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const R = Math.random, pick = a => a[(R() * a.length) | 0];
const gauss = () => (R() + R() + R() - 1.5) * 1.15;

// ---------- Eigenschaften ----------
const TRAITS = {
  nachtaktiv: { chrono: 1.5 }, fruehaufsteher: { chrono: -1.5 }, morgenmuffel: { late: 3 },
  klatschmaul: { gossip: 2.2 }, verschwiegen: { gossip: 0.2 }, fenstergucker: { window: true },
  angsthase: { fear: 3 }, draufgaenger: { fear: -3 }, hilfsbereit: { report: 1.5, help: 1 }, pflichtbewusst: { report: 2, noSkip: true },
  rebell: { report: -4 }, eigenbroetler: { quiet: 1.6 }, gewohnheitstier: { habit: 2 }, abenteuerlustig: { habit: -1.5 },
  romantisch: { romance: 1.5 }, geizig: { eatOut: -30 }, geniesser: { eatOut: 25 }, tierlieb: {}, vertraeumt: { see: -0.3 },
  scharfe_augen: { see: 0.35 }, treu: { loyal: 2 }, gelassen: { calm: 0.2 }, reizbar: { calm: -0.2 },
};
const BAD_PAIRS = [['nachtaktiv', 'fruehaufsteher'], ['klatschmaul', 'verschwiegen'], ['angsthase', 'draufgaenger'], ['gewohnheitstier', 'abenteuerlustig'], ['geizig', 'geniesser'], ['rebell', 'pflichtbewusst'], ['vertraeumt', 'scharfe_augen'], ['gelassen', 'reizbar']];
const GROUPS = ['nachtkreis', 'kegelrunde', 'pixelbande', 'angelfreunde', 'neonclique'];
// Dränge: das „eigene Ding“ (Fenster = Uhrzeit, rate = Aufbau je Takt, tag/typ = wohin)
const URGES = {
  ritual: { window: [21, 1], rate: 0.5, types: ['friedhof'], dur: 9, group: true, event: 'ritual' },
  tratschen: { window: [8, 12], rate: 0.9, types: ['kiosk', 'gemischt', 'baeckerei', 'waschsalon'], dur: 6 },
  joggen: { window: [6, 9], rate: 0.6, types: ['park', 'see'], dur: 4 },
  angeln: { window: [14, 20], rate: 0.45, types: ['see'], dur: 12, group: true },
  highscore: { window: [14, 21], rate: 0.8, types: ['spielhalle', 'kiosk'], dur: 9, group: true },
  kegelabend: { window: [18, 22], rate: 0.5, types: ['wirtshaus'], dur: 12, group: true },
  spaziergang: { window: [17, 20], rate: 0.6, types: ['park', 'see', 'friedhof'], dur: 5 },
  stammtisch: { window: [18, 23], rate: 0.6, types: ['wirtshaus', 'imbiss'], dur: 10 },
  bummeln: { window: [16, 22], rate: 0.7, types: ['cafe', 'videothek', 'spielhalle', 'minigolf'], dur: 9, group: true },
  skizzen: { window: [15, 19], rate: 0.5, types: ['park', 'see', 'friedhof'], dur: 8 },
};
// Archetypen: s = Mittelwerte (gesellig, mut, ordnung, neugier, herz, fleiss, aberglaube); jobs = bevorzugte Betriebs-Arten
const A = (age, s, o) => Object.assign({ age, s: { gesellig: s[0], mut: s[1], ordnung: s[2], neugier: s[3], herz: s[4], fleiss: s[5], aberglaube: s[6] } }, o);
const ARCH = {
  gothic: A([15, 24], [4, 6, 3, 8, 6, 4, 8], { traits: ['nachtaktiv', 'vertraeumt', 'treu', 'eigenbroetler', 'tierlieb'], interests: ['duester', 'musik', 'lesen', 'film', 'ruhe', 'kunst'], group: 'nachtkreis', jobs: ['videothek', 'kiosk', 'cafe'], urge: 'ritual', hair: ['toupiert', 'iro_flach', 'lang_glatt'], top: ['ledermantel', 'samtkleid', 'bandshirt'], colors: ['schwarz', 'violett', 'weinrot'], w: 5, wish: ['friedhof', 'videothek', 'lamp'] }),
  nachtschwaermer: A([18, 32], [9, 7, 3, 7, 6, 5, 4], { traits: ['nachtaktiv', 'abenteuerlustig', 'klatschmaul', 'romantisch', 'geniesser'], interests: ['tanz', 'musik', 'trinken', 'shopping', 'sport', 'film'], group: 'neonclique', jobs: ['wirtshaus', 'cafe', 'spielhalle', 'videothek', 'tankstelle'], urge: 'bummeln', hair: ['seitenzopf', 'dauerwelle', 'popper'], top: ['aerobic_body', 'neonjacke', 'netzshirt'], colors: ['pink', 'cyan', 'neongelb'], w: 7, wish: ['spielhalle', 'cafe', 'videothek'] }),
  arbeiter: A([22, 58], [6, 6, 6, 4, 6, 8, 5], { traits: ['pflichtbewusst', 'gewohnheitstier', 'geizig', 'hilfsbereit', 'fruehaufsteher', 'reizbar'], interests: ['kegeln', 'autos', 'trinken', 'basteln', 'angeln', 'essen'], group: 'kegelrunde', jobs: ['saegewerk', 'grossmarkt', 'landmaschinen', 'tankstelle', 'hof'], urge: 'kegelabend', hair: ['kurz', 'vokuhila', 'glatze'], top: ['arbeitsjacke', 'karohemd', 'latzhose'], colors: ['orange', 'braun', 'blau'], w: 16, wish: ['wirtshaus', 'imbiss', 'tankstelle'] }),
  ladenbesitzer: A([28, 62], [7, 5, 7, 6, 6, 8, 5], { traits: ['hilfsbereit', 'gewohnheitstier', 'klatschmaul', 'geizig', 'gelassen'], interests: ['essen', 'klatsch', 'lesen', 'film', 'shopping'], jobs: ['baeckerei', 'gemischt', 'kiosk', 'cafe', 'wirtshaus', 'imbiss', 'videothek', 'waschsalon', 'minigolf'], urge: 'stammtisch', hair: ['popper', 'kurz', 'dauerwelle'], top: ['strickpulli', 'hemd_krawatte', 'schuerze'], colors: ['mint', 'creme', 'senf'], w: 11, wish: ['cafe', 'kiosk', 'flowers'] }),
  beamter: A([25, 62], [5, 4, 9, 5, 6, 7, 3], { traits: ['pflichtbewusst', 'gewohnheitstier', 'verschwiegen', 'scharfe_augen', 'gelassen'], interests: ['lesen', 'natur', 'kegeln', 'essen', 'film'], jobs: ['rathaus', 'polizei', 'grossmarkt'], urge: 'spaziergang', hair: ['bob', 'kurz', 'seitenscheitel'], top: ['bluse_schleife', 'hemd_krawatte', 'pullunder'], colors: ['creme', 'grau', 'hellblau'], w: 8, wish: ['park', 'cafe', 'lamp'] }),
  landwirt: A([25, 70], [4, 6, 7, 3, 7, 9, 8], { traits: ['fruehaufsteher', 'gewohnheitstier', 'tierlieb', 'eigenbroetler', 'gelassen'], interests: ['tiere', 'natur', 'angeln', 'trinken', 'basteln'], group: 'angelfreunde', jobs: ['hof', 'huehner', 'landmaschinen', 'saegewerk'], urge: 'angeln', hair: ['kurz', 'glatze', 'zopf'], top: ['latzhose', 'karohemd'], colors: ['braun', 'gruen'], w: 7, wish: ['landmaschinen', 'wirtshaus', 'pine'], land: 1 }),
  rentner: A([63, 85], [6, 3, 8, 7, 6, 4, 7], { traits: ['fenstergucker', 'klatschmaul', 'fruehaufsteher', 'gewohnheitstier', 'tierlieb'], interests: ['klatsch', 'natur', 'tiere', 'lesen', 'angeln', 'kegeln'], jobs: [], urge: 'tratschen', hair: ['dauerwelle', 'glatze', 'kurz'], top: ['kittelschuerze', 'strickjacke', 'pullunder'], colors: ['flieder', 'beige', 'grau'], w: 11, wish: ['kiosk', 'park', 'lamp', 'flowers'] }),
  wohlhabend: A([35, 70], [5, 5, 8, 5, 5, 7, 3], { traits: ['geniesser', 'gewohnheitstier', 'pflichtbewusst', 'verschwiegen'], interests: ['essen', 'kunst', 'lesen', 'ruhe', 'sport', 'shopping'], jobs: ['rathaus', 'grossmarkt', 'videothek'], urge: 'spaziergang', hair: ['hochsteck', 'seitenscheitel', 'popper'], top: ['blazer_schulterpolster', 'poloshirt', 'pelzkragen'], colors: ['koralle', 'weiss', 'gold'], w: 4, wish: ['cafe', 'minigolf', 'park'], rich: 1 }),
  arcadekid: A([8, 17], [6, 5, 4, 9, 6, 5, 5], { traits: ['abenteuerlustig', 'vertraeumt', 'morgenmuffel', 'angsthase'], interests: ['arcade', 'film', 'musik', 'sport'], group: 'pixelbande', jobs: [], urge: 'highscore', hair: ['popper', 'kurz_stufig', 'seitenzopf'], top: ['trainingsjacke', 'bandshirt', 'streifenshirt'], colors: ['rot', 'gelb', 'cyan'], w: 9, wish: ['spielhalle', 'kiosk', 'minigolf'] }),
  sportler: A([18, 45], [7, 7, 7, 5, 6, 9, 3], { traits: ['fruehaufsteher', 'pflichtbewusst', 'abenteuerlustig', 'hilfsbereit', 'gelassen'], interests: ['sport', 'natur', 'tanz', 'essen'], jobs: ['minigolf', 'polizei', 'saegewerk', 'gemischt', 'rathaus'], urge: 'joggen', hair: ['pferdeschwanz', 'seitenzopf', 'kurz'], top: ['trainingsanzug', 'aerobic_body'], colors: ['tuerkis', 'pink', 'weiss'], w: 6, wish: ['park', 'minigolf'] }),
  kuenstler: A([20, 55], [4, 5, 3, 9, 7, 5, 6], { traits: ['vertraeumt', 'eigenbroetler', 'romantisch', 'nachtaktiv', 'reizbar'], interests: ['kunst', 'natur', 'lesen', 'musik', 'ruhe', 'duester'], jobs: ['videothek', 'cafe', 'kiosk'], urge: 'skizzen', hair: ['lang_glatt', 'zopf', 'toupiert'], top: ['malerkittel', 'strickpulli'], colors: ['senf', 'weinrot', 'mint'], w: 4, wish: ['park', 'cafe', 'flowers'], land: 1 }),
};
// Namen: Originalsprache Englisch, in DE und EN gleich (Fantasie-Ort Fogwick, kein echtes Land)
const FIRST_F = ['Mara', 'Nora', 'Lena', 'Emma', 'Greta', 'Mona', 'Vera', 'Rita', 'Ella', 'Linda', 'Sandra', 'Tina', 'Paula', 'Clara', 'Martha', 'Nina', 'Olive', 'Rose', 'Hannah', 'Irma', 'Doris', 'Helen', 'Karen', 'Laura', 'Selma', 'Ruby', 'Tilda', 'June', 'Peggy', 'Wendy', 'Carol', 'Daisy', 'Joyce', 'Betty', 'Nancy'];
const FIRST_M = ['Max', 'Felix', 'Leo', 'Tom', 'Carl', 'Emil', 'Oscar', 'Anton', 'Bruno', 'Frank', 'George', 'Hank', 'Eric', 'Martin', 'Peter', 'Robert', 'Steve', 'Walter', 'Conrad', 'Linus', 'Theo', 'Ralph', 'Dirk', 'Alfred', 'Otto', 'Edgar', 'Gary', 'Dennis', 'Kevin', 'Randy', 'Wayne', 'Bill', 'Earl', 'Neil', 'Doug'];
const LAST_A = ['Mist', 'Ash', 'Vel', 'Mor', 'Thorn', 'Rav', 'Lum', 'Wick', 'Hal', 'Fenn', 'Gris', 'Kor', 'Bell', 'Star', 'Wood', 'Brand', 'Moon', 'Silver', 'Hawk', 'Holm', 'Well', 'Rust', 'Crow', 'Marsh'];
const LAST_B = ['mark', 'wick', 'son', 'dale', 'holt', 'mer', 'ley', 'row', 'stone', 'hill', 'hart', 'lund', 'ner', 'ford', 'field', 'man', 'by'];

// ---------- Merkmal-Baukasten (12 Fächer). Einzelteile dürfen sich wiederholen, die Kombination nie ----------
const ANTEILE = { kopf: 0.30, brille: 0.30, sonnenbrille: 0.30, marke: 0.50, markeTragen: 0.85 };
// Fächer und Teile im Format der Figuren-Grafik (PEOPLEART.parts): Teil[:Farbe[:Farbe2]]
const FEATURES = {
  body: ['slim', 'normal', 'stout', 'round'], skin: ['s1', 's2', 's3', 's4', 's5'],
  hair: ['vokuhila', 'dauerwelle', 'toupiert', 'iro', 'pferdeschwanz', 'glatze', 'seitenscheitel', 'locken', 'bob', 'lang', 'dutt', 'popper', 'seitenzopf', 'kurz', 'afro', 'halbglatze', 'zoepfe', 'hochsteck', 'igel'],
  hairColor: ['schwarz', 'dunkelbraun', 'braun', 'hellbraun', 'blond', 'hellblond', 'rot', 'kupfer'], hairOld: ['grau', 'silber', 'weiss'], hairWild: ['pink', 'blau', 'gruen', 'lila'],
  face: ['rund', 'schmal', 'kantig', 'oval'], detail: ['', '', 'sommersprossen', 'schnauzer', 'vollbart', 'muttermal', 'lachfalten', 'brauen', 'stoppeln'],
  top: ['tshirt', 'bandshirt', 'bluse', 'strickpulli', 'karohemd', 'aerobic', 'hemd_krawatte', 'polo', 'ringel', 'kleid', 'samtkleid'],
  bottom: ['jeans', 'karotte', 'rock', 'minirock', 'latzhose', 'leggings', 'trainingshose', 'shorts', 'stoffhose'], shoes: ['turnschuhe', 'stiefel', 'halbschuhe', 'gummistiefel'],
  jacket: ['lederjacke', 'jeansjacke', 'windbreaker', 'bomber', 'blazer', 'regenjacke', 'strickjacke', 'weste'],
  head: ['kappe', 'haube', 'hut', 'strohhut', 'kopftuch', 'stirnband'], glasses: ['rund', 'eckig', 'gross'], sunglasses: ['aviator', 'wayfarer', 'schmal'],
  accessory: ['walkman', 'schal', 'ohrringe', 'kette', 'perlenkette', 'halstuch', 'rucksack', 'nietenarmband', 'hosentraeger', 'uhr', 'anstecker'],
  color: ['rosa', 'mint', 'tuerkis', 'koralle', 'senf', 'creme', 'orange', 'weiss', 'rot', 'blau', 'himmel', 'gruen', 'gelb', 'lila', 'flieder', 'pink', 'schwarz', 'grau', 'weinrot', 'oliv', 'navy'],
};
const HAIR_F = ['dauerwelle', 'toupiert', 'pferdeschwanz', 'locken', 'bob', 'lang', 'dutt', 'seitenzopf', 'zoepfe', 'hochsteck', 'kurz', 'afro'], HAIR_M = ['vokuhila', 'seitenscheitel', 'kurz', 'popper', 'igel', 'glatze', 'halbglatze', 'afro'];   // Locken/lang/Dauerwelle wirkten bei Männern weiblich
const ALT = { iro_flach: 'iro', lang_glatt: 'lang', kurz_stufig: 'igel', zopf: 'zoepfe', aerobic_body: 'aerobic', poloshirt: 'polo', streifenshirt: 'ringel', bluse_schleife: 'bluse', pullunder: 'strickpulli', strickjacke: 'strickpulli', kittelschuerze: 'kleid', trainingsjacke: 'ringel', trainingsanzug: 'tshirt', netzshirt: 'tshirt', neonjacke: 'tshirt', arbeitsjacke: 'karohemd', latzhose: 'karohemd', schuerze: 'bluse', malerkittel: 'bluse', blazer_schulterpolster: 'bluse', pelzkragen: 'strickpulli', ledermantel: 'bandshirt', cyan: 'tuerkis', hellblau: 'himmel', gold: 'senf', braun: 'braun', beige: 'creme', neongelb: 'gelb', violett: 'lila' };
// Teile-Liste: zuerst die der Grafik (PEOPLEART.parts), sonst die eigene
function partList(slot) { const P = window.PEOPLEART && PEOPLEART.parts, v = P && P[slot === 'detail' ? 'faceDetail' : slot]; return Array.isArray(v) && v.length ? v : FEATURES[slot]; }
const okPart = (slot, v) => { v = ALT[v] || v; return partList(slot).includes(v) ? v : null; };
const st0 = v => v ? String(Array.isArray(v) ? v[0] : v).split(':')[0] : '-';
// 12 Fächer: Schnitt · Haarfarbe · Gesichtsform · Gesichts-Detail · Statur · Hautton · Kopfbedeckung · Brille · Markenzeichen · Oberteil · Oberteil-Farbe · Hose/Rock
const sig = L => [L.hair.style, L.hair.color, L.face.shape, L.face.detail || '-', L.body, L.skin, st0(L.head), st0(L.glasses), st0(L.accessory), st0(L.top), String(L.top).split(':')[1] || '-', st0(L.bottom)];
function lookDist(a, b) { const x = sig(a), y = sig(b); let n = 0; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) n++; return n; }
// Lieblingsfarbe → Hauptfarbe der Kleidung (meist, nicht immer); der Akzent kommt aus einer passenden Palette (Kontrast- oder Nachbarfarbe), nie alles einfarbig
const ACCENT = { rosa: ['weiss', 'grau', 'navy', 'mint'], mint: ['weiss', 'koralle', 'navy', 'creme'], tuerkis: ['weiss', 'koralle', 'gelb', 'navy'], koralle: ['creme', 'tuerkis', 'weiss', 'navy'], senf: ['navy', 'weinrot', 'creme', 'oliv'], creme: ['weinrot', 'navy', 'oliv', 'koralle'], orange: ['navy', 'weiss', 'tuerkis', 'creme'], weiss: ['rot', 'blau', 'navy', 'gruen'], rot: ['weiss', 'navy', 'schwarz', 'creme'], blau: ['weiss', 'gelb', 'rot', 'creme'], himmel: ['weiss', 'navy', 'koralle', 'gelb'], gruen: ['weiss', 'gelb', 'creme', 'navy'], gelb: ['blau', 'navy', 'weiss', 'gruen'], lila: ['weiss', 'gelb', 'flieder', 'schwarz'], flieder: ['weiss', 'lila', 'grau', 'mint'], pink: ['schwarz', 'weiss', 'tuerkis', 'lila'], schwarz: ['weiss', 'rot', 'pink', 'grau'], grau: ['rot', 'weiss', 'navy', 'gelb'], weinrot: ['creme', 'grau', 'senf', 'navy'], oliv: ['creme', 'senf', 'orange', 'weiss'], navy: ['weiss', 'rot', 'senf', 'himmel'] };
function makeLook(a, age, sex, arch) {
  const fem = sex === 'f', col = () => pick(FEATURES.color), ac = () => okPart('color', pick(a.colors)) || col();
  const hp = a.hair.map(h => okPart('hair', h)).filter(h => h && (fem ? HAIR_F : HAIR_M).includes(h)), hs = hp.length && R() < 0.6 ? pick(hp) : pick((fem ? HAIR_F : HAIR_M).filter(h => partList('hair').includes(h)));
  const hc = age > 60 ? pick(FEATURES.hairOld) : arch === 'gothic' && R() < 0.6 ? pick(['schwarz', 'schwarz', 'lila', 'blau']) : (arch === 'nachtschwaermer' || arch === 'kuenstler') && R() < 0.15 ? pick(FEATURES.hairWild) : age > 48 && R() < 0.4 ? 'grau' : pick(FEATURES.hairColor);
  let det = pick(FEATURES.detail); if ((fem || age < 20) && /schnauzer|vollbart|stoppeln/.test(det)) det = fem ? 'lachfalten' : 'sommersprossen'; if (age > 55 && !det && R() < 0.5) det = 'lachfalten';
  const tp = a.top.map(x => okPart('top', x)).filter(Boolean); let top = tp.length && R() < 0.7 ? pick(tp) : pick(fem ? ['tshirt', 'bluse', 'strickpulli', 'ringel', 'kleid', 'polo'] : ['tshirt', 'strickpulli', 'karohemd', 'polo', 'ringel', 'hemd_krawatte']);
  if (!fem && /kleid|bluse|aerobic/.test(top)) top = top === 'bluse' ? 'hemd_krawatte' : 'tshirt';
  const fav = ac(), c1 = R() < 0.82 ? fav : ac(), c2 = c1 !== fav ? fav : okPart('color', pick(ACCENT[c1] || ['weiss'])) || col();   // trägt jemand heute nicht die Lieblingsfarbe, ist sie wenigstens der Akzent
  const L = { body: age > 55 && R() < 0.4 ? 'round' : pick(['slim', 'slim', 'normal', 'normal', 'normal', 'stout']), skin: pick(['s1', 's1', 's2', 's2', 's2', 's3', 's3', 's4', 's5']), hair: { style: hs, color: hc }, face: { shape: pick(FEATURES.face), detail: det, lashes: fem },
    top: top + ':' + c1 + ':' + (c2 === c1 ? 'weiss' : c2), color: c1, fav, shoes: pick(a.land || arch === 'arbeiter' ? ['stiefel', 'gummistiefel', 'halbschuhe'] : ['turnschuhe', 'turnschuhe', 'stiefel', 'halbschuhe']) + ':' + pick(['weiss', 'schwarz', 'braun', 'weiss', 'rot']) + ':' + pick(['rot', 'blau', 'schwarz', 'gruen']), sex };
  if (!/kleid/.test(top)) { const b = a.top.includes('latzhose') && R() < 0.6 ? 'latzhose' : pick(fem ? ['jeans', 'karotte', 'rock', 'minirock', 'leggings', 'stoffhose'] : ['jeans', 'jeans', 'karotte', 'stoffhose', 'trainingshose']); L.bottom = /jeans|karotte|latz/.test(b) ? b : b + ':' + pick(['schwarz', 'grau', 'navy', 'braun', 'creme', 'oliv', 'weinrot']); }
  if (top === 'aerobic') L.bottom = 'leggings:' + pick(['neoncyan', 'lila', 'schwarz']);
  if (arch === 'gothic') { L.top = top + ':' + pick(['schwarz', 'violett', 'weinrot']) + ':schwarz'; L.color = 'schwarz'; L.fav = String(L.top).split(':')[1]; if (L.bottom) L.bottom = st0(L.bottom) + ':schwarz'; }
  // Jacke: besitzt fast jeder (für Kälte/Regen); manche tragen sie immer (Erkennungszeichen)
  const jk = arch === 'gothic' ? 'ledermantel' : arch === 'arbeiter' || arch === 'landwirt' ? pick(['weste:braun', 'jeansjacke', 'regenjacke']) : arch === 'wohlhabend' || arch === 'beamter' ? pick(['blazer:' + col(), 'strickjacke:' + col()]) : arch === 'rentner' ? 'strickjacke:' + pick(['beige', 'flieder', 'grau', 'creme']) : pick(['lederjacke', 'jeansjacke', 'windbreaker:' + col() + ':' + col(), 'bomber:' + pick(['oliv', 'navy', 'weinrot', 'schwarz'])]);
  L.jacket = jk; L.jAlways = R() < (arch === 'gothic' ? 0.6 : 0.2);
  if (R() < ANTEILE.kopf) L.head = pick(a.land ? ['strohhut', 'kappe', 'hut'] : fem ? ['kopftuch', 'haube', 'stirnband', 'hut', 'kappe'] : ['kappe', 'kappe', 'haube', 'hut', 'stirnband']) + ':' + col() + ':' + pick(['weiss', 'schwarz', 'gelb', 'rot']);
  if (R() < ANTEILE.brille) L.glasses = pick(FEATURES.glasses) + ':' + pick(['dunkelbraun', 'schwarz', 'gold', 'rot', 'silber']);
  if (R() < ANTEILE.sonnenbrille) L.sunglasses = pick(FEATURES.sunglasses);            // nur draußen bei Sonne getragen
  if (R() < ANTEILE.marke) L.accessory = [pick(arch === 'gothic' ? ['kreuzkette', 'nietenarmband', 'walkman'] : fem ? ['ohrringe', 'kette', 'perlenkette', 'halstuch:' + col(), 'schal:' + col() + ':' + col(), 'rucksack:' + col(), 'uhr', 'anstecker', 'walkman'] : ['walkman', 'schal:' + col() + ':' + col(), 'halstuch:' + col(), 'rucksack:' + col(), 'nietenarmband', 'hosentraeger', 'uhr', 'anstecker', 'kette'])];
  if (fem && /rock/.test(L.bottom || '') && R() < 0.4) L.tights = pick(['schwarz', 'weiss', 'beige']);
  return fitHair(L, age, sex);
}
// Frisur muss zu Alter und Geschlecht passen: Passungs-Tabelle der Grafik (PEOPLEART.fixLook), sonst eigener Filter
function hairOk(style, age, sex) { const PA = window.PEOPLEART; if (PA && PA.hairFits) return PA.hairFits(style, age, sex); return (sex === 'f' ? HAIR_F : HAIR_M).includes(style) && !(sex === 'f' && /glatze/.test(style)) && !(age < 30 && /glatze/.test(style)) && !(age > 55 && /iro|popper|vokuhila/.test(style)); }
function fitHair(L, age, sex) {
  if (!hairOk(L.hair.style, age, sex)) { const PA = window.PEOPLEART, list = PA && PA.hairsFor ? PA.hairsFor(age, sex) : (sex === 'f' ? HAIR_F : HAIR_M).filter(h => hairOk(h, age, sex)); L.hair.style = list.length ? pick(list) : 'kurz'; }
  return L;
}
// Einzigartigkeits-Prüfung: mindestens 3 Fächer Unterschied zu JEDEM anderen; Kopfbedeckung/Brille bleiben unangetastet (Anteile!)
function uniqueLook(L, others, age) {
  const OS = new Map();   // TEMPO: Fächer der anderen nur einmal je Aufruf bilden (die anderen ändern sich hier nicht), eigene einmal je Runde
  for (let t = 0; t < 200; t++) {
    let x = null; if (!others.some(o => { if (!(o.look && o.look.face)) return false; let y = OS.get(o); if (!y) { y = sig(o.look); OS.set(o, y); } if (!x) x = sig(L); let n = 0; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) n++; return n < 3; })) break;
    const k = pick(['hairColor', 'shape', 'detail', 'skin', 'hair', 'body']);
    if (k === 'hairColor') L.hair.color = age > 60 ? pick(FEATURES.hairOld) : pick(FEATURES.hairColor);
    else if (k === 'hair') { L.hair.style = pick((L.sex === 'f' ? HAIR_F : HAIR_M).filter(h => partList('hair').includes(h))); fitHair(L, age, L.sex); }
    else if (k === 'shape') L.face.shape = pick(FEATURES.face);
    else if (k === 'detail') { const d = pick(FEATURES.detail); if (!((L.sex === 'f' || age < 20) && /schnauzer|vollbart|stoppeln/.test(d))) L.face.detail = d; }
    else if (k === 'skin') L.skin = pick(FEATURES.skin); else L.body = pick(FEATURES.body);
  }
  return L;
}

// ---------- Person erzeugen (Pflicht: nichts; alles Fehlende wird passend zum Archetyp gewürfelt) ----------
function create(rec, others) {
  rec = rec || {}; others = others || [];
  let arch = rec.arch; if (arch && rec.age && !archFits(arch, rec.age)) arch = null;   // r32: Archetyp muss zum vorgegebenen Alter passen (kein 30-jähriger „Rentner“)
  if (!arch && rec.age) arch = archFor(rec.age, R());
  if (!arch) { const ks = Object.keys(ARCH), tot = ks.reduce((s, k) => s + ARCH[k].w, 0); let x = R() * tot; for (const k of ks) { x -= ARCH[k].w; if (x <= 0) { arch = k; break; } } }
  const a = ARCH[arch], p = Object.assign({}, rec, { arch });
  p.sex = p.sex || (R() < 0.5 ? 'f' : 'm');
  if (!p.first) { let n = 0; do { p.first = pick(p.sex === 'f' ? FIRST_F : FIRST_M); } while (others.some(o => o.first === p.first) && n++ < 30); }
  p.last = p.last || pick(LAST_A) + pick(LAST_B);
  p.age = p.age || Math.round(a.age[0] + R() * (a.age[1] - a.age[0]));
  p.stats = p.stats || {}; for (const k in a.s) if (p.stats[k] == null) p.stats[k] = clamp(Math.round(a.s[k] + gauss() * 2.6), 0, 10);
  if (!p.traits) {
    const pool = a.traits.slice(); p.traits = []; while (p.traits.length < 2 && pool.length) p.traits.push(pool.splice((R() * pool.length) | 0, 1)[0]);
    if (R() < 0.35) { const t = pick(Object.keys(TRAITS)); if (!p.traits.includes(t)) p.traits.push(t); }
    for (const [x, y] of BAD_PAIRS) if (p.traits.includes(x) && p.traits.includes(y)) p.traits.splice(p.traits.indexOf(y), 1);
  }
  if (!p.interests) { const pool = a.interests.slice(); p.interests = []; const n = 3 + ((R() * 2) | 0); while (p.interests.length < n && pool.length) p.interests.push(pool.splice((R() * pool.length) | 0, 1)[0]); if (R() < 0.4) { const t = pick(['duester', 'musik', 'film', 'arcade', 'sport', 'natur', 'lesen', 'essen', 'trinken', 'autos', 'klatsch', 'basteln', 'tiere', 'kunst', 'kegeln', 'shopping', 'angeln']); if (!p.interests.includes(t)) p.interests.push(t); } }
  if (p.group === undefined) p.group = a.group && R() < 0.7 ? a.group : null;
  p.urge = p.urge || a.urge;
  p.role = p.role || roleFor(p.age);   // Regel: unter 18 Schule/Ausbildung, ab 63 Rente, sonst Erwerbsalter (Archetyp „rentner“ allein reicht nicht)
  p.inc = p.inc != null ? p.inc : a.rich ? 4 : p.role === 'erwachsen' ? 2 : 1;
  p.look = p.look || uniqueLook(makeLook(a, p.age, p.sex, arch), others, p.age);   // handgeschriebene Figuren werden nie verändert
  p.kochlust = p.kochlust != null ? p.kochlust : clamp(Math.round(p.stats.ordnung * 0.25 + p.stats.herz * 0.2 + (p.traits.includes('geizig') ? 2 : 0) + R() * 6 - (p.age < 20 ? 2 : 0)), 0, 10);
  p.single = p.single != null ? p.single : R() < (p.age < 30 ? 0.75 : 0.35);
  p.ziel = p.ziel || (arch === 'ladenbesitzer' ? (R() < 0.7 ? 'laden' : 'ruhe') : arch === 'wohlhabend' ? 'haus' : p.role === 'rentner' ? 'ruhe' : p.role === 'schueler' ? 'karriere' : a.land ? pick(['ruhe', 'familie', 'haus']) : pick(['haus', 'haus', 'familie', 'karriere', 'laden', 'ruhe']));
  p.seed = p.seed || ((R() * 4294967296) >>> 0);                         // fester Seed: Aussehen/Charakter/Tageszufall daraus ableitbar
  p.schicht = p.schicht || (rec.key ? 'A' : p.role === 'schueler' ? 'C' : 'M');   // A Kern · B hochgestuft · M Mittelschicht · C Haushalt
  p.rel = p.rel || {}; p.mem = []; p.knows = {}; p.visits = {};
  p.needs = { schlaf: 20, hunger: 40, kontakt: 30 + R() * 30, spass: 30 + R() * 30, ruhe: 10, drang: 20 + R() * 50 };
  p.mood = -1.5 + gauss(); p.base = p.mood; p.form = 0; p.stress = 5 + R() * 10; p.why = []; p.geld = window.WOHL ? (rec.geld != null ? Math.round(WOHL.neu(rec.geld)) : WOHL.startGeld(p, R)) : rec.geld != null ? rec.geld : 20 + R() * 60 * (p.inc + 1); p.fav = 0;   /* WOHL: echte G */ p.glow = 0;
  p.vorrat = 1 + ((R() * 6) | 0); p.home = p.home || 0; p.job = p.job || 0; p.loc = 0; p.st = 'in'; p.x = 0; p.y = 0; p.cool = 0; p.skip = -1; p.late = 0; p.markeAn = true;
  p.act = { type: 'zuhause', bid: p.home, until: 0 };
  return init(p);
}
function roleFor(age) { return age < 18 ? 'schueler' : age >= 63 ? 'rentner' : 'erwachsen'; }
// r32: Archetyp ↔ Alter. Rentner nur ab 63, Arcade-Kid nur unter 18, unter 18 nur Jugend-Archetypen, ab 63 keine Jugend-Archetypen
const KIDARCH = { arcadekid: 1, gothic: 1 };
function archBad(k, age) { return !ARCH[k] || (k === 'rentner' && age < 63) || (k === 'arcadekid' && age >= 18) || (age < 18 && !KIDARCH[k]) || (age >= 63 && KIDARCH[k]); }
function archFits(k, age) { if (archBad(k, age)) return false; const r = ARCH[k].age; return age >= r[0] - 3 && age <= r[1] + 8; }
function archFor(age, u) { // gewichtete Wahl unter passenden Archetypen (u in [0,1))
  let ks = Object.keys(ARCH).filter(k => archFits(k, age)); if (!ks.length) ks = Object.keys(ARCH).filter(k => !archBad(k, age)); if (!ks.length) return age < 18 ? 'arcadekid' : age >= 63 ? 'rentner' : 'arbeiter';
  const tot = ks.reduce((s, k) => s + ARCH[k].w, 0); let x = u * tot; for (const k of ks) { x -= ARCH[k].w; if (x <= 0) return k; } return ks[ks.length - 1]; }
// r32: Familien-Regel (auch alte Spielstände): Eltern mind. 18 Jahre älter als jedes Kind. Haushalt = gleicher hh (oder Wohnung) + gleicher Nachname bzw. gleiche Bus-Gruppe.
// Repariert wird nur das Alter (Eltern älter, bei Hauptfiguren das Kind jünger) – niemand wird gelöscht.
function fixFamily(list) {
  const kids = list.filter(p => p.age < 18), ad = list.filter(p => p.age >= 18); if (!kids.length || !ad.length) return 0;
  let n = 0; const mainAd = ad.filter(p => p.main || p.key);
  if (mainAd.length) { const lim = Math.min(...mainAd.map(p => p.age)) - 18; for (const k of kids) if (k.age > lim && !k.main && !k.key) { k.age = Math.max(1, lim); n++; } }
  const maxK = Math.max(...kids.map(p => p.age));
  for (const a of ad) if (!a.main && !a.key && a.age - maxK < 18) { a.age = maxK + 18 + ((a.seed >>> 3) % 6); n++; }
  for (const p of list) if (n) { p._fam = 1; }
  return n;
}
function fixFamilies(S) {
  if (!S) return 0; const G = {}, add = (k, p) => (G[k] = G[k] || []).push(p);
  for (const p of S.people || []) if (p && !p.fam) add(   /* FAM: wer p.fam hat, gehört dem Familien-Modul (Alter passt zu fam.bd) */(p.hh ? 'h' + p.hh : 'w' + p.home + '_' + (p.unit || 0)) + '|' + p.last, p);
  for (const q of S.queue || []) for (const m of q.members || []) if (m) add('q' + (q.hh || q.id) + '|' + m.last, m);
  let n = 0; for (const k in G) n += fixFamily(G[k]); return n;
}
const famDone = new WeakSet();
// Regel-Reparatur (auch für alte Spielstände): Rolle passt zum Alter, Frisur zum Geschlecht, Kinder ohne Job/Auto. Hauptfiguren bleiben unangetastet.
function repair(p) {
  if (!p || p.main || p.key) return p;
  { const S = SIM.S; if (S && S.people && !famDone.has(S)) { famDone.add(S); fixFamilies(S); } }   // einmal pro geladenem/neuem Spielstand
  if (archBad(p.arch, p.age != null ? p.age : 30)) { p.arch = archFor(p.age != null ? p.age : 30,   /* FAM: Babys (Alter 0) bleiben Babys */ ((p.seed >>> 0) % 997) / 997); if (p.look) fitHair(p.look, p.age, p.sex || p.look.sex); p._lk = null; }
  if (p._fam) { delete p._fam; if (p.look) fitHair(p.look, p.age, p.sex || p.look.sex); p._lk = null; }
  const r = window.WG && WG.rolle ? WG.rolle(p, roleFor(p.age != null ? p.age : 30)) /* LW3-2: Lehrling 16–17 bleibt erwachsen */ : roleFor(p.age != null ? p.age : 30); if (p.role !== r) p.role = r;   // FAM
  if (p.role === 'schueler') { if (p.job) { const b = SIM.bOf && SIM.bOf(p.job); if (b && b.staff > 0) b.staff--; p.job = 0; SIM.pDirty && SIM.pDirty(); /* TEMPO: Personal-Index */ } p.auto = null; p.pacht = 0; }
  const L = p.look; if (L && L.hair && L.hair.style) { const sx = p.sex || L.sex; if (sx === 'm' && !HAIR_M.includes(L.hair.style) && HAIR_F.includes(L.hair.style)) { L.hair.style = pick(HAIR_M); fitHair(L, p.age, 'm'); if (!HAIR_M.includes(L.hair.style)) { const ok = HAIR_M.filter(h => hairOk(h, p.age, 'm')); L.hair.style = ok.length ? pick(ok) : 'kurz'; } } if (sx === 'f' && !HAIR_F.includes(L.hair.style) && /glatze|halbglatze|igel/.test(L.hair.style)) { L.hair.style = pick(HAIR_F); fitHair(L, p.age, 'f'); } if (L.sex && p.sex && L.sex !== p.sex) L.sex = p.sex; p._lk = null; }
  return p;
}
// Laufzeit-Felder (nach Erzeugen und nach dem Laden)
function init(p) {
  repair(p);
  const m = p.mod = { chrono: 0, late: 0, gossip: 1, fear: 0, report: 0, quiet: 1, habit: 0, romance: 1, eatOut: 0, see: 0, loyal: 0, calm: 0, help: 0 };
  for (const t of p.traits) { const X = TRAITS[t]; if (!X) continue; for (const k in X) { if (k === 'gossip' || k === 'quiet' || k === 'romance') m[k] *= X[k]; else if (typeof X[k] === 'number') m[k] += X[k]; else m[k] = X[k]; } }
  let wake = 6.5 + m.chrono + (5 - p.stats.fleiss) * 0.15;
  const sh = SIM.shiftOf(p); if (sh) { const [a, b] = sh; if (a > b) wake = (b + 9) % 24; else if (a < wake + 1) wake = a - 1; else if (b + 0.5 > wake + 16) wake = b + 0.5 - 16; }
  if (p.role === 'schueler') wake = Math.min(wake, 6.5);
  p.wake = (wake + 24) % 24; p.bed = (p.wake + 16) % 24; p.anim = p.anim || R() * 4; p.path = null; p._lk = null;
  return p;
}
function family() { // Zuzügler: Einzelperson, Paar oder Familie mit Kind(ern); alle mit gleichem Nachnamen
  const all = SIM.S.people.concat(...SIM.S.queue.map(q => q.members)), out = [];
  const q = SIM.S.ansehen, n = R() < 0.3 ? 1 : R() < 0.45 ? 2 : R() < 0.65 ? 3 : 4;
  let a; for (let i = 0; i < 6; i++) { a = create({}, all); if (a.role !== 'schueler' && (a.arch !== 'wohlhabend' || R() < 0.3 + q / 300)) break; }
  if (a.role === 'schueler') a = create({ arch: 'arbeiter' }, all);
  out.push(a);
  if (n >= 2 && a.role !== 'rentner' || n >= 2 && R() < 0.6) { const b = create({ sex: a.sex === 'f' ? 'm' : 'f', last: a.last, age: clamp(a.age + Math.round(gauss() * 4), 18, 88), arch: R() < 0.5 ? a.arch : undefined, single: false }, all.concat(out)); if (b.role === 'schueler') { b.role = 'erwachsen'; } a.single = false; out.push(b); }
  { const pm = Math.min(...out.map(o => o.age)), top = Math.min(17, pm - 18);   // r32: Kinder nur, wenn beide Eltern mind. 18 Jahre älter sind
    if (out.length === 2 && a.age < 55 && top >= 6) for (let i = 2; i < n; i++) out.push(create({ arch: R() < 0.8 ? 'arcadekid' : 'gothic', last: a.last, age: clamp(Math.round(pm - 20 - R() * 8), 6, top), single: true }, all.concat(out))); }
  fixFamily(out); for (const p of out) { if (p._fam) delete p._fam; const r = roleFor(p.age); if (p.role !== r) p.role = r; }
  return out;
}
function bond(list, v) { for (const a of list) for (const b of list) if (a !== b) a.rel[b.id] = Math.max(a.rel[b.id] || 0, v + ((R() * 15) | 0)); }
function seedRelations(P) { // Nachbarn, Kollegen, Clique kennen sich schon ein wenig
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const a = P[i], b = P[j]; let v = 0;
    if (a.group && a.group === b.group) v += 30 + R() * 25;
    if (a.job && a.job === b.job) v += 8 + R() * 20;
    if (a.home === b.home) v += a.last === b.last ? 55 + R() * 20 : (R() - 0.2) * 40; else if (R() < 0.1) v += (R() - 0.3) * 40;
    v = Math.round(v); if (v) { if (a.rel[b.id] == null) a.rel[b.id] = v; if (b.rel[a.id] == null) b.rel[a.id] = v; }
  }
}

// Zufall pro Person und Tag: gleicher Seed + gleicher Tag = gleiche Würfe (Abläufe bleiben rückwirkend gleich)
function dayRng(p, d, salt) { let a = (Math.imul((p.seed || p.id * 2654435761) >>> 0, 1597334677) ^ Math.imul((d + 1) | 0, 374761393) ^ Math.imul((salt | 0) + 7, 668265263)) >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// ---------- Helfer ----------
const S = () => SIM.S, now = () => SIM.S.tick, hour = () => SIM.S.time * 24, day = () => SIM.S.day;
const inWin = (h, a, b) => a === b ? false : a < b ? h >= a && h < b : h >= a || h < b;
const byId = id => SIM.personById(id);
const name = p => p.first + ' ' + p.last;
function mem(p, k, o) { const d0 = day(), w = o && o.w; if (p.mem.some(m => m.k === k && m.d === d0 && m.w === w)) return; p.mem.push(Object.assign({ d: day(), h: Math.floor(hour()), k }, o)); if (p.mem.length > 14) { const i = p.mem.findIndex(m => !m.fix); p.mem.splice(i < 0 || i > 8 ? 0 : i, 1); } }
const relOf = (a, b) => a.rel[b.id] || 0;
function relAdd(a, b, d) { if (d > 0 && a.zank && a.zank[b.id] > day()) d *= 0.35; /* 32-LEBFIX: nach einem Streit erholt sich die Beziehung nur langsam */ a.rel[b.id] = window.NETZ ? NETZ.rel(a, b, relOf(a, b), d) : clamp(relOf(a, b) + d, -100, 100); /* LW3-5: Deckel, Narbe, Bruch, Hauptfiguren (netz.js) */ }
const friendsOf = p => Object.keys(p.rel).filter(k => p.rel[k] > 30).length;
function bubble(p, kind, strong) { SIM.bubble(p, kind, strong); }

// ---------- Stress-Konto mit Puffer (Nachtrag 2) ----------
// Wirkung = Schwere × (1 − Puffer). Puffer aus Stimmung/Tagesform + gelassen/reizbar + Rückhalt (Freunde, Familie).
function buffer(p) { const fam = S().people.some(o => o !== p && o.home === p.home && relOf(p, o) > 40) ? 0.12 : 0; return clamp(0.25 + p.mood * 0.03 + p.form * 0.1 + p.mod.calm + Math.min(4, friendsOf(p)) * 0.06 + fam, 0, 0.85); }
function hit(p, sev, why) { const e = sev * (1 - buffer(p)); p.stress = clamp(p.stress + e, 0, 100); p.mood = clamp(p.mood - e * 0.08, -10, 10); if (why) { p.why.push({ k: why, d: day() }); if (p.why.length > 4) p.why.shift(); } return e; }
const STRESS = { job: 3, pacht: 4, rate: 0.13, flat: 0, schlaf: 0.04, talk: 0.5 };   /* 32-LEBFIX: Stress-Stellschrauben (Alltagsdruck, Abbau je Tag, Abbau je gutem Gespräch) */
function relief(p, v) { p.stress = clamp(p.stress - v, 0, 100); }
// Schwellen statt Zufall: je höher der Stress, desto mehr (riskantere) Möglichkeiten werden überhaupt wählbar
const STUFEN = [{ ab: 35, id: 'kurz' }, { ab: 50, id: 'streit' }, { ab: 62, id: 'trinken' }, { ab: 78, id: 'vergehen' }, { ab: 92, id: 'verbrechen', need: p => p.geld < 0 && p.stats.ordnung < 4 }];
const stufe = p => { let s = null; for (const x of STUFEN) if (p.stress >= x.ab && (!x.need || x.need(p))) s = x.id; return s; };
// Polizei in Reichweite schreckt ab: Vergehen/Verbrechen brauchen dort deutlich mehr Druck
const polCover = p => { try { const h = SIM.bOf(p.home); return h ? SIM.coverOf('sicher', h.x, h.y) : 0; } catch (e) { return 0; } };
const kann = (p, id) => { const x = STUFEN.find(s => s.id === id); const ab = x.ab + (id === 'vergehen' || id === 'verbrechen' ? polCover(p) * 14 : 0); return p.stress >= ab && (!x.need || x.need(p)); };

// ---------- Tagesform und Stimmungs-Varianten: gilt für ALLE Personen, jede neue bekommt es automatisch ----------
// Jede Entscheidungs-Stelle hat optionale Varianten mit Bedingung (wann) + Gewicht (w). Gewählt wird höchstens eine.
const VARIANTEN = {
  morgen: [
    { id: 'krank', wann: p => p.form <= -1.6 && !p.mod.noSkip && SIM.shiftOf(p), w: 0.45 },
    { id: 'verletzt', wann: p => p.verletzt > 0, w: 9 },
    { id: 'puenktlich', wann: p => p.form >= 1.4, w: 0.6 },
  ],
  feierabend: [
    { id: 'trost', wann: p => p.form <= -1 || kann(p, 'trinken'), w: 0.55 },
    { id: 'einladen', wann: p => p.form >= 1 && friendsOf(p) > 0, w: 0.5 },
    { id: 'helfen', wann: p => p.form >= 0.6 && (p.mod.help || p.stats.herz >= 7), w: 0.35 },
    { id: 'goennen', wann: p => p.form >= 1.3 && (window.WOHL ? WOHL.altG(p) : p.geld) > 60, w: 0.35 },   // WOHL
  ],
  essen: [
    { id: 'trostessen', wann: p => p.form <= -1 && (window.WOHL ? WOHL.altG(p) : p.geld) > 5, w: 0.6 },   // WOHL
    { id: 'trinkgeld', wann: p => p.form >= 1.2 && (window.WOHL ? WOHL.altG(p) : p.geld) > 40, w: 0.5 },   // WOHL
  ],
  gespraech: [
    { id: 'kurz', wann: p => p.form <= -1.2 || kann(p, 'kurz'), w: 0.6 },
    { id: 'gereizt', wann: p => kann(p, 'streit'), w: 0.25 },
    { id: 'herzlich', wann: p => p.form >= 1.2, w: 0.5 },
  ],
  freizeit: [
    { id: 'daheim', wann: p => p.form <= -1.5, w: 0.5 },
    { id: 'neues', wann: p => p.form >= 1 && p.mod.habit <= 0, w: 0.4 },
  ],
};
function variante(p, stelle) { for (const v of VARIANTEN[stelle]) if (v.wann(p) && R() < v.w) return v.id; return null; }

// ---------- Orte ----------
const B = () => S().b, def = b => SIM.DB(b);
const open = b => SIM.isOpen(b);
function distTo(p, b) { const d = SIM.doorOf(b), q = posTile(p); return Math.abs(d[0] - q[0]) + Math.abs(d[1] - q[1]); }
function posTile(p) { if (window.PLATZ && PLATZ.n) { const d = PLATZ.tuer(p); if (d) return d; }   /* 75-LEBEN */ if (p.st === 'in' && p.loc) { const b = SIM.bOf(p.loc); if (b) return SIM.doorOf(b); } if (p.st === 'out' && p.act && p.act.innen) { const b = SIM.bOf(p.act.innen); if (b) return SIM.doorOf(b); }   /* 33-KRAFT: Festgast auf der Lantern Fair geht durchs Tor hinaus */
  return [(p.x / T) | 0, ((p.y - 3) / T) | 0]; }
const homeOf = p => SIM.bOf(p.home);
function placesOf(types) { const out = []; for (const b of B()) if (types.includes(b.t) && !b.closed) out.push(b); if (types.includes('see')) { const s = SIM.seeSpot(); if (s) out.push(s); } if (types.includes('park') && SIM.flSpot && window.FLAECHE) for (const id of FLAECHE.liste('park')) { if (FLAECHE.get(id).n < 4) continue; const s = SIM.flSpot(id); if (s) out.push(s); } return out; }   // FLAECHE: Park-Flächen als Ort (Stelle im Park)
const here = b => b.fl ? S().people.filter(p => p.st === 'out' && p.act.fl === b.fl) : b.see ? S().people.filter(p => p.st === 'out' && p.act.see && !p.act.fl) : (b.inside || []).map(byId).filter(Boolean);

// ---------- Bewegung / Tätigkeit ----------
function leave(p) { if (p.loc) { const b = SIM.bOf(p.loc); if (b) { const i = b.inside.indexOf(p.id); if (i >= 0) b.inside.splice(i, 1); const d = SIM.doorOf(b); if (p.st === 'in') { p.x = d[0] * T + 8; p.y = d[1] * T + 11; } } p.loc = 0; } }
function go(p, target, act) {
  if (!target) return start(p, act);
  const dest = target.see ? [target.x, target.y] : SIM.doorOf(target);
  act.bid = target.see ? 0 : target.id; if (target.see) act.see = 1; if (target.fl) act.fl = target.fl;   // FLAECHE: Stelle in einer Fläche (Park)
  if (!target.see && p.loc === target.id && p.st !== 'walk') return start(p, act);
  const from = posTile(p); leave(p);
  if (!p.x && !p.y) { p.x = from[0] * T + 8; p.y = from[1] * T + 11; }
  const path = SIM.pathFor(from[0], from[1], dest[0], dest[1]);
  p.act = { type: 'weg', then: act, bid: act.bid, until: now() + 30 };
  if (!path) { p.x = dest[0] * T + 8; p.y = dest[1] * T + 11; p.path = []; } else p.path = path;
  p.st = 'walk'; if (window.PLATZ) PLATZ.raus(p);   /* 75-LEBEN: erst durchs Tor hinaus */
}
function arrive(p) { const th = p.act.then; p.path = null; if (th) start(p, th); else { p.st = 'out'; p.act = { type: 'warten', until: now() + 2 }; } }
function start(p, act) {
  const b = act.bid ? SIM.bOf(act.bid) : null;
  if (act.bid && !b) { p.act = { type: 'warten', until: now() }; p.st = 'out'; return; }
  if (b && (def(b).outdoor || act.aussen)) { p.st = 'out'; p.loc = b.id; if (!b.inside.includes(p.id)) b.inside.push(p.id); const s = (window.PLATZ && PLATZ.spot(b, p, act)) /* 75-LEBEN */ || SIM.standSpot(b, p.id); p.x = s[0]; p.y = s[1]; }
  else if (b) { p.st = 'in'; p.loc = b.id; if (!b.inside.includes(p.id)) b.inside.push(p.id); }
  else p.st = 'out';
  p.act = act; if (act.until == null) act.until = now() + (act.dur || 6);
  if ((act.type === 'schule' && (!b || b.t === 'bushalt')) || act.type === 'bus') { leave(p); p.st = 'away'; } // mit dem Bus weg (Schule im Ort: das Kind sitzt im Schulhaus)
  if (b && b.id !== p.home && b.id !== p.job && (act.type === 'freizeit' || act.type === 'drang')) p.visits[b.t] = (p.visits[b.t] || 0) + 1;
  onStart(p, act, b);
}
function onStart(p, act, b) {
  const s = act.sub;
  if (s === 'essen' && b) { if (!SIM.sell(b, p, 1)) { mem(p, 'ausverkauft', { t: b.t }); hit(p, 3); act.sub = null; act.until = now() + 1; bubble(p, 'genervt'); } else { p.needs.hunger = Math.max(0, p.needs.hunger - 20); if (act.tip) SIM.sell(b, p, 0.4); } }
  else if (s === 'einkauf' && b) { if (SIM.sell(b, p, 1.5)) p.vorrat += b.t === 'gemischt' ? 6 + ((R() * 4) | 0) : 2; }
  else if (s === 'kauf' && b) { SIM.sell(b, p, 1.2); p.mood = clamp(p.mood + 1, -10, 10); mem(p, 'goennen', { t: b.t }); }
  else if (s === 'kunde' && b) { SIM.sell(b, p, 2); p.wear = 0; }
  else if (s === 'besuch' && b) SIM.sell(b, p, 1);
  else if (s === 'trinken' && b) { SIM.sell(b, p, 1.3); relief(p, 6); p.needs.schlaf += 8; }
  else if (s === 'helfen') { const o = byId(act.wem); if (o) { relAdd(o, p, 8); relAdd(p, o, 5); relief(o, 8); o.mood = clamp(o.mood + 1.5, -10, 10); mem(o, 'hilfe', { w: p.id }); mem(p, 'geholfen', { w: o.id }); bubble(p, 'nett'); } }
  if (act.type === 'drang' && act.ev) SIM.joinEvent(p, act.ev, b);
}

// ---------- Kern: Nutzen-Wahl ----------
function shouldWork(p) {
  const sh = SIM.shiftOf(p); if (!sh || p.skip === day()) return false; const [a, b] = sh, h = hour();
  if (!inWin(h, a, b)) return false; if (!SIM.workDay(p)) return false;
  if (((h - a + 24) % 24) * TPH < p.late) return false;
  return true;
}
// Freunde, die gerade dorthin unterwegs sind (soziale Anziehung → Cliquen und Stammlokale entstehen von selbst)
function going(p, b) { let n = 0; for (const k in p.rel) if (p.rel[k] > 30) { const o = byId(+k); if (o && o.act.type === 'weg' && o.act.bid === b.id) n++; } return Math.min(n, 2); }
// TEMPO: nur Gebäude, deren Art (irgendeine Stufe) Tags hat – Liste je S.b-Stand; Freunde-unterwegs je Ziel einmal zählen; eigene Position einmal
let tagA = null, tagN = -1, tagL = [];
function tagBs() { const a = B(); if (tagA !== a || tagN !== a.length) { const ok = {}, has = t => { if (ok[t] !== undefined) return ok[t]; const d = SIM.BDEF[t]; let r = !!(d && d.tags && d.tags.length); if (d && d.lvs) for (const e of d.lvs) if (e && e.tags && e.tags.length) r = true; return (ok[t] = r); }; tagL = a.filter(b => has(b.t)); tagA = a; tagN = a.length; } return tagL; }
function goingMap(p) { let m = null; for (const k in p.rel) if (p.rel[k] > 30) { const o = byId(+k); if (o && o.act.type === 'weg') { if (!m) m = new Map(); m.set(o.act.bid, (m.get(o.act.bid) || 0) + 1); } } return m; }
function bestPlace(p, neu) {
  const s = p.stats, h = hour(); let best = null; const gm = goingMap(p), pt = posTile(p);   // TEMPO
  for (const b of tagBs()) {
    const d = def(b); if (!d.tags || !d.tags.length || !open(b) || b.id === p.job) continue;
    if (p.age < (d.minAge || 0) || p.age > (d.maxAge || 999) || (d.price || 0) > p.inc + 1 || (d.price && p.geld < 0)) continue;   // WIRTSCHAFT (Welle 1): maxAge
    let fit = 0; for (const t of d.tags) if (p.interests.includes(t)) fit++; if (d.traits) for (const t of d.traits) if (p.traits.includes(t)) fit++; if (!fit) continue;   // WIRTSCHAFT: passende Eigenschaft zählt wie ein Interesse
    let fr = 0, foes = 0; for (const o of here(b)) { const v = relOf(p, o); if (v > 30) fr++; else if (v < -20) foes++; }
    const crowd = Math.log2(1 + b.inside.length), dark = d.outdoor && inWin(h, 21, 6) ? (p.interests.includes('duester') ? 1 : -3 + (s.mut - 5) * 0.3) : 0;
    const v = p.visits[b.t] || 0, rain = d.outdoor && S().rainT > 0 ? -4 : 0;
    const sc = fit * 3 + (s.gesellig - 5) * 0.45 * crowd + Math.min(fr, 3) * 1.4 - foes * 2.5 + dark + rain + (gm ? Math.min(gm.get(b.id) || 0, 2) : 0) * 1.2 - (dd => Math.abs(dd[0] - pt[0]) + Math.abs(dd[1] - pt[1]))(SIM.doorOf(b)) * 0.2 * (1.6 - s.fleiss / 10) * (d.weit || 1) /* 32-GROSS: Kaufhaus/Theater ziehen aus der ganzen Stadt */ + (window.GROSS32B ? GROSS32B.kundS(b) : 0) /* 32-GROSS: Werbeblock, Markttag, Zirkus */
      + (neu ? -Math.min(v, 10) : Math.min(v, 30) / 10 * ((s.ordnung - 5) * 0.3 + p.mod.habit)) + R() * (1 + s.neugier * 0.45);
    if (!best || sc > best.sc) best = { b, sc };
  }
  return best && best.sc > 1 ? best : null;
}
function choose(p) {
  if (p.talkT > 0 && p.talkW) return;   // erst fertig plaudern, dann weiter (Partner bleibt sichtbar)
  const n = p.needs, s = p.stats, h = hour(), home = homeOf(p);
  if (!home) { p.act = { type: 'warten', until: now() + 6 }; return; }
  if (p.verletzt > 0) return go(p, home, { type: 'zuhause', sub: 'krank', dur: 12 });
  if (p.age < 6 && !p.main && !p.key) return go(p, home, { type: 'zuhause', dur: 16 });   // FAM: Kleinkinder bleiben zu Hause bei der Familie (keine Schule, kein Stadtbummel)
  if (shouldWork(p)) return p.role === 'schueler' ? (sc => sc ? go(p, sc, { type: 'schule', until: 1e9 }) : go(p, SIM.busStop(), { type: 'schule', until: 1e9, aussen: 1 }))(SIM.schoolFor(p)) : go(p, SIM.bOf(p.job), { type: 'arbeit', until: 1e9 });
  if (window.GESCH && !inWin(h, p.bed, p.wake) && !p.feier) { const gt = GESCH.termin(p, h); if (gt) return go(p, gt.ziel, gt.act); }   // GESCH: Versteckte Geschichte = fester Termin (Ort + Uhrzeit), Arbeit und Schlaf gehen vor
  const inSleep = inWin(h, p.bed, p.wake), opt = [];
  opt.push(['schlaf', inSleep ? n.schlaf * 1.6 + 25 : n.schlaf > 85 ? n.schlaf : 0]);
  opt.push(['essen', n.hunger < 45 ? 0 : n.hunger * 1.1 + (n.hunger > 70 ? 20 : 0)]);
  opt.push(['ruhe', n.ruhe * 1.1 + (inSleep ? 15 : 0)]);
  let best = null; const fv = !inSleep ? variante(p, 'freizeit') : null;
  if (!inSleep || n.schlaf < 60 + s.gesellig * 2) { best = fv === 'daheim' ? null : bestPlace(p, fv === 'neues'); if (best) opt.push(['freizeit', Math.max(n.spass, n.kontakt * s.gesellig / 6) * 0.9 + best.sc * 2]); opt.push(['daheim', 10 + n.spass * 0.55 + (10 - s.gesellig) * 1.2]); }
  const u = URGES[p.urge];
  if (u && inWin(h, u.window[0], u.window[1]) && n.drang > 55 && n.schlaf < 88) { const c = placesOf(u.types).filter(b => b.see || def(b).outdoor || open(b)); if (c.length) opt.push(['drang', n.drang * 1.6, pick(c)]); }
  if (p.vorrat <= 2 && p.kochlust >= 4 && !inSleep && p.role !== 'schueler') opt.push(['einkauf', 48 - p.vorrat * 6]);
  if (p.wear > 60 && !inSleep) { const lm = placesOf(['landmaschinen']).filter(open)[0]; if (lm) opt.push(['maschine', 75, lm]); }
  if (p.feier && !inSleep) opt.push([p.feier, 70 + R() * 30]);
  let top = opt[0]; for (const o of opt) { o[1] += R() * 8; if (o[1] > top[1]) top = o; }
  const fa = p.feier; p.feier = null;
  switch (top[0]) {
    case 'schlaf': return go(p, home, { type: 'schlaf', until: 1e9 });
    case 'essen': return eat(p);
    case 'einkauf': return shop(p);
    case 'maschine': return go(p, top[2], { type: 'freizeit', sub: 'kunde', dur: 3 });
    case 'ruhe': return go(p, home, { type: 'zuhause', dur: 6 });
    case 'daheim': return go(p, home, { type: 'zuhause', sub: 'hobby', dur: 6 + ((R() * 4) | 0) });
    case 'freizeit': return go(p, best.b, { type: 'freizeit', sub: def(best.b).price ? 'besuch' : null, dur: 6 + ((R() * 7) | 0) });
    case 'drang': return startUrge(p, u, top[2]);
    case 'trost': { const w = placesOf(['wirtshaus', 'imbiss', 'cafe']).filter(b => open(b) && p.age >= (def(b).minAge || 0)); if (w.length && p.geld > 0) { mem(p, 'trost', { t: w[0].t }); return go(p, w[0], { type: 'freizeit', sub: kann(p, 'trinken') ? 'trinken' : 'essen', dur: 8 }); } return go(p, home, { type: 'zuhause', dur: 8 }); }
    case 'einladen': { const fr = S().people.filter(o => relOf(p, o) > 30 && ['zuhause', 'freizeit', 'warten'].includes(o.act.type) && !inWin(h, o.bed, o.wake)); const bp = bestPlace(p); if (fr.length && bp) { const o = pick(fr); mem(o, 'einladung', { w: p.id, t: bp.b.t }); relAdd(o, p, 4); o.form = Math.min(2.5, o.form + 0.4); go(o, bp.b, { type: 'freizeit', sub: 'besuch', dur: 9 }); return go(p, bp.b, { type: 'freizeit', sub: 'besuch', dur: 9 }); } return go(p, home, { type: 'zuhause', sub: 'hobby', dur: 6 }); }
    case 'helfen': { const nb = S().people.filter(o => o !== p && o.home && homeOf(o) && distTo(p, homeOf(o)) < 9 && (o.stress > 30 || o.age > 62) && relOf(o, p) > -20); if (nb.length) { const o = nb.sort((a, b) => b.stress - a.stress)[0]; return go(p, homeOf(o), { type: 'freizeit', sub: 'helfen', wem: o.id, dur: 4, aussen: 1 }); } return go(p, home, { type: 'zuhause', dur: 6 }); }
    case 'goennen': { const w = placesOf(['kiosk', 'videothek', 'gemischt', 'baeckerei']).filter(open); if (w.length) return go(p, pick(w), { type: 'freizeit', sub: 'kauf', dur: 3 }); return go(p, home, { type: 'zuhause', sub: 'hobby', dur: 6 }); }
  }
  if (fa) return go(p, home, { type: 'zuhause', dur: 4 });
}
// Jede Mahlzeit ist eine Kaufentscheidung (kochen + Vorrat oder Lokal) – hängt an Einkommen, Laune, Tagesform, Gewohnheit
function eat(p) {
  const s = p.stats, home = homeOf(p); let out = null, bs = -1e9;
  for (const b of B()) { const d = def(b); if (!d.food || !open(b) || (d.price || 0) > p.inc + 1 || p.age < (d.minAge || 0) || (p.soldOut && p.soldOut[b.id] === day())) continue; const sc = 5 - distTo(p, b) * 0.3 + R() * 4 + (p.visits[b.t] ? 1 + p.mod.habit * 2 : 0) + (b.t === 'baeckerei' && hour() < 10 ? 4 : 0); if (sc > bs) { bs = sc; out = b; } }
  const v = variante(p, 'essen');
  const want = (s.gesellig - 5) * 3 + (p.inc - 2) * 6 + p.mod.eatOut + p.mood * 1.5 + (p.needs.kontakt - 50) * 0.15 + (p.loc !== p.home ? 6 : 0) - (p.kochlust - 5) * 4 + (p.vorrat <= 0 ? 20 : 0) + (v === 'trostessen' ? 28 : 0) + (p.geld < 0 ? -40 : 0) + (R() - 0.5) * 30;
  if (out && want > 0) { if (v === 'trostessen') mem(p, 'trost', { t: out.t }); return go(p, out, { type: 'freizeit', sub: 'essen', dur: 5, tip: v === 'trinkgeld' ? 1 : 0 }); }
  if (p.vorrat > 0) { p.vorrat--; return go(p, home, { type: 'zuhause', sub: 'essen', dur: 3 }); }
  if (p.role !== 'schueler' && placesOf(['gemischt', 'baeckerei']).some(open)) return shop(p);
  if (out && p.geld >= 0) return go(p, out, { type: 'freizeit', sub: 'essen', dur: 5 });
  hit(p, 4, 'hunger'); return go(p, home, { type: 'zuhause', sub: 'essen', dur: 2 });
}
function shop(p) {
  const c = placesOf(['gemischt', 'baeckerei']).filter(open).sort((a, b) => (a.t === 'gemischt' ? -6 : 0) + distTo(p, a) - (b.t === 'gemischt' ? -6 : 0) - distTo(p, b));
  if (c.length) return go(p, c[0], { type: 'freizeit', sub: 'einkauf', dur: 3 });
  // kein Laden im Ort: mit dem Bus in den Nachbarort (kostet Zeit und Nerven)
  if (inWin(hour(), 7, 18)) { p.vorrat += 6; hit(p, 2, 'keinladen'); return go(p, SIM.busStop(), { type: 'bus', dur: 14, aussen: 1 }); }
  return go(p, homeOf(p), { type: 'zuhause', dur: 4 });
}
function startUrge(p, u, place, invited) {
  go(p, place, { type: 'drang', urge: p.urge, dur: u.dur + ((R() * 3) | 0), ev: u.event || null });
  if (u.group && p.group && !invited) for (const o of S().people) { // Clique mitnehmen
    if (o === p || o.group !== p.group) continue;
    if (!['zuhause', 'freizeit', 'warten'].includes(o.act.type)) continue;
    if (o.needs.drang > 30 && o.needs.schlaf < 85 && inWin(hour(), o.wake, o.bed) && relOf(o, p) > 10) startUrge(o, u, place, true);
  }
}

// ---------- Begegnungen mit Gefühlsblasen ----------
const EMO = [[4.2, 'herz'], [2.4, 'lachen'], [0.6, 'nett'], [-1.2, 'naja'], [-3, 'genervt'], [-99, 'streit']];
function talk(a, b, where) {
  if (window.MEIN && MEIN.meidet(a, b)) return;   // 30-STIMME: verstimmt / Funkstille – man redet nicht
  const rel = relOf(a, b), shared = a.interests.filter(i => b.interests.includes(i));
  const va = variante(a, 'gespraech'), vb = variante(b, 'gespraech'), vm = v => v === 'kurz' ? -1.3 : v === 'gereizt' ? -2.6 : v === 'herzlich' ? 0.9 : 0;
  let chem = shared.length * 0.8 + (a.group && a.group === b.group ? 1.5 : 0) + rel / 30 - Math.abs(a.stats.ordnung - b.stats.ordnung) * 0.22 + (a.stats.herz + b.stats.herz) / 10 - 1.4
    + (a.mood + b.mood) * 0.12 - Math.max(0, Math.abs(a.age - b.age) - 25) * 0.03 + vm(va) + vm(vb) + (R() + R() - 1) * 3.2;
  const adult = x => x.age >= 18, teen = x => x.age >= 15 && x.age < 20;
  const romance = (a.fam && b.fam && window.FAM ? !a.fam.pa && !b.fam.pa && !FAM.related(a, b) : a.single && b.single && a.last !== b.last) &&   /* FAM: Vergebene und Verwandte verlieben sich nicht */ Math.abs(a.age - b.age) <= 9 && ALTER.ok(a, b) &&   /* ALTER: nur Erwachsene, passender Abstand (Jugendliche: nur Freundschaft) */ chem * a.mod.romance * b.mod.romance > 4 && rel > 30 && (a.crush === b.id || (!a.crush && !b.crush && R() < 0.4)) && !(window.NETZ && !NETZ.verliebtOk(a, b));   /* LW3-5: gern allein */
  if (window.NETZ) chem += NETZ.chem(a, b);   /* LW3-5: Paar-Chemie, Umgang, Stress, raue Schale (netz.js) */
  let emo = romance ? 'verknallt' : EMO.find(e => chem >= e[0])[1]; if (emo === 'herz' && rel < 55 && a.last !== b.last) emo = 'lachen';   // Herz nur bei echter Zuneigung (beste Freunde, Familie)
  if (window.NETZ) emo = NETZ.emo(a, b, emo);   /* LW3-5: raue Schale */
  const k = Math.min(a.id, b.id) + '+' + Math.max(a.id, b.id), pd = SIM.pairDay, rep = pd[k] || 0; pd[k] = rep + 1;
  const d = Math.round(chem * 1.5 * (chem * rel > 0 ? 1 - Math.abs(rel) / 105 : 1) / (1 + rep));
  relAdd(a, b, d); relAdd(b, a, d);
  for (const [p, o] of [[a, b], [b, a]]) {
    p.needs.kontakt = Math.max(0, p.needs.kontakt - 22); p.cool = now() + 2; p.lastTalk = o.id; p.lastEmo = emo;
    if (chem >= 0) { p.mood = clamp(p.mood + chem * 0.15, -10, 10); relief(p, chem * STRESS.talk * Math.min(1, p.stress / 40));   /* 32-LEBFIX: anteilig */ if (o.mood > 3 && chem > 2) p.form = Math.min(2.5, p.form + 0.15); } // gute Stimmung steckt an
    else hit(p, -chem * 1.6, emo === 'streit' ? 'streit' : null);
    if (emo === 'streit') { relAdd(p, o, -Math.round(6 + Math.min(8, -chem))); (p.zank || (p.zank = {}))[o.id] = day() + 8; }   /* 32-LEBFIX: Streit senkt die Beziehung merklich (8 Tage gekränkt) */
    bubble(p, emo, Math.abs(chem) > 3.6 || romance);
  }
  if (romance) { const old = a.crush === b.id; a.crush = b.id; b.crush = a.id; if (!old) SIM.note('verknallt', a, b); }
  if (Math.abs(chem) > 3.6 || romance) {
    const topic = shared.length ? pick(shared) : pick(['wetter', 'arbeit', 'preise', 'nebel']);
    for (const [p, o] of [[a, b], [b, a]]) mem(p, emo === 'streit' ? 'streit' : romance ? 'verknallt' : 'gespraech', { w: o.id, e: emo, t: where && where.t, th: topic });
    const obs = S().people.find(o => o !== a && o !== b && o.loc && o.loc === a.loc && o.act.type !== 'schlaf' && o.mod.gossip > 1);
    if (obs && (romance || (emo === 'streit' && R() < 0.35))) rumor(romance ? 'liebe' : 'streit', [a.id, b.id], obs, romance ? 6 : 5);
  }
  if (chem > 0) gossip(a, b) || gossip(b, a);
  if (window.NETZ) try { NETZ.talk(a, b, emo, chem, where); } catch (e) { /* egal */ }   /* LW3-5: Kontakt, Streit → Funkstille/Bruch */
  if (window.MEIN) try { MEIN.talk(a, b, emo, chem); } catch (e) { /* egal */ }   // 30-STIMME: Meinung mit Grund (nur bei starken Gesprächen)
  SIM.talkN++;
}
// ---------- Klatsch ----------
function rumor(k, about, first, saft, o) { const ru = Object.assign({ id: S().nextId++, k, about, saft, born: now(), n: 1 }, o); S().rumors.push(ru); if (S().rumors.length > 24) S().rumors.shift(); if (first) first.knows[ru.id] = 0; return ru; }
function gossip(a, b) { // a erzählt b höchstens 1 Gerücht
  for (const rid in a.knows) {
    if (b.knows[rid] != null) continue; const ru = S().rumors.find(r => r.id === +rid); if (!ru) { delete a.knows[rid]; continue; }
    if (ru.about.includes(b.id)) continue;                                  // nicht ins Gesicht
    if (ru.about.some(x => (a.rel[x] || 0) > 35)) continue;                 // Freunde schützt man
    const age = (now() - ru.born) / TPD, pr = 0.45 * a.stats.gesellig / 10 * ru.saft / 10 * a.mod.gossip * Math.max(0.15, 1 - age * 0.3);
    if (R() < pr) { b.knows[rid] = a.id; ru.n++; mem(b, 'geruecht', { w: a.id, r: ru.k, ab: ru.about }); if (ru.k === 'spuk') { if (b.stats.aberglaube > 6) hit(b, 3); bubble(b, b.interests.includes('duester') ? 'idee' : 'angst'); } return ru; }
  }
  return null;
}
function encounters() {
  for (const b of B()) {
    if (b.inside.length < 2 || def(b).home) continue;
    const av = here(b).filter(p => p.cool <= now() && ['freizeit', 'arbeit', 'drang', 'fest'].includes(p.act.type));
    for (let k = 0, n = Math.ceil(av.length / 3); k < n && av.length >= 2; k++) {
      const a = av.splice((R() * av.length) | 0, 1)[0], c = av.splice((R() * av.length) | 0, 1)[0], rel = relOf(a, c);
      let pr = 0.1 + (a.stats.gesellig + c.stats.gesellig) / 20 * 0.4; if (a.act.type === 'arbeit' && c.act.type === 'arbeit') pr *= 0.35; if (rel > 30) pr *= 1.5; if (rel < -30) pr *= 0.5;
      if (R() < pr) talk(a, c, b);
    }
  }
  // auf der Straße: wer sich begegnet, bleibt manchmal stehen und plaudert (sichtbar, mit Blasen)
  const out = S().people.filter(p => (p.st === 'walk' || (p.st === 'out' && !p.loc)) && p.cool <= now() && !p.talkT);
  // TEMPO: Paare nur aus Nachbarzellen (32 px ≥ 26 px Abstand), in derselben Reihenfolge (i, dann j aufsteigend) wie vorher → gleiche Zufallszahlen
  const GC = new Map(), gk = (x, y) => (x + 4096) * 8192 + (y + 4096), cx = out.map(p => Math.floor(p.x / 32)), cy = out.map(p => Math.floor(p.y / 32));
  for (let i = 0; i < out.length; i++) { const k = gk(cx[i], cy[i]), l = GC.get(k); if (l) l.push(i); else GC.set(k, [i]); }
  for (let i = 0; i < out.length; i++) { const js = []; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const l = GC.get(gk(cx[i] + u, cy[i] + v)); if (l) for (const j of l) if (j > i) js.push(j); } if (!js.length) continue; js.sort((x, y) => x - y); for (const j of js) {
    const a = out[i], c = out[j]; if (a.talkT || c.talkT || Math.abs(a.x - c.x) + Math.abs(a.y - c.y) > 26) continue;
    const rel = relOf(a, c); let pr = 0.05 + (a.stats.gesellig + c.stats.gesellig) / 20 * 0.3; if (rel > 30) pr *= 2.2; if (rel < -30) pr *= 0.4; if (a.act.then && a.act.then.type === 'arbeit') pr *= 0.3;
    if (R() < pr && outside(a) && outside(c)) { const evW = q => { if (q.st !== 'walk' || !q.act) return false; const t = q.act.type === 'weg' && q.act.then ? q.act.then : q.act; return t.type === 'fest' || !!t.see || !!t.aussen || !!t.fl; };   /* 32-WINTER STADION: unterwegs steht act.then (Weg → Fest), vorher griff die Regel nie → ganze Trauben blieben vor dem Eingang stehen */ if (evW(a) || evW(c)) { talk(a, c, null); continue; }   /* 32-FESTWEG: auf dem Weg zum Fest im Gehen plaudern, nicht stehen bleiben */
      a.talkT = c.talkT = 3.2; a.talkW = c.id; c.talkW = a.id; apart(a, c); talk(a, c, null); }
  } }
}

// ---------- Kopf-Takt ----------
function newDay(p, d) {
  const r = dayRng(p, d), g = () => (r() + r() + r() - 1.5) * 1.15;
  p.markeAn = r() < ANTEILE.markeTragen; p._lk = null;
  const last = p.mem[p.mem.length - 1];
  p.form = clamp(g() * 1.2 + (p.needs.schlaf > 50 ? -0.6 : 0.1) + (S().rainT > 0 ? -0.4 : 0) + p.mood * 0.08 - p.stress * 0.012 + (last && last.d >= d - 1 ? (last.k === 'streit' ? -0.5 : last.k === 'verknallt' || last.k === 'hilfe' ? 0.5 : 0) : 0), -2.5, 2.5);
  p.late = Math.max(0, Math.round((5 - p.stats.ordnung) * 0.5 + p.mod.late + r() * 2 - 1));
  if (p.verletzt > 0) p.verletzt--;
  const v = variante(p, 'morgen');
  if (v === 'krank' || v === 'verletzt') { p.skip = d; if (v === 'krank') mem(p, 'krank'); if (SIM.shiftOf(p) && SIM.workDay(p) && p.role === 'erwachsen') p.fehl = (p.fehl || 0) + 1; }
  if (v === 'puenktlich') p.late = 0;
  // Geld: Lohn nur für gearbeitete Tage, Leben kostet jeden Tag → Fehltage führen in die Geldnot (Beispielkette)
  const works = p.job && p.skip !== d && SIM.workDay(p);
  if (window.WOHL) p._works = !!works;   // WOHL: Buchung macht sim.personDay → WOHL.tag
  else p.geld += (p.role === 'rentner' ? 9 : works ? 7 + p.inc * 3 : p.role === 'schueler' ? 6 : p.job ? 2 : 5) - 5 - SIM.rentOf(p) * (1 + (S().tax.grund - 10) / 40);
  if (p.geld < 0 && p.role !== 'schueler') { hit(p, 6, 'geldnot'); p.geld = Math.max(p.geld, window.WOHL ? WOHL.BODEN : -60); }
  if (p.role === 'erwachsen' && !p.job && !p.jobT) hit(p, 2.5, 'arbeitslos');
  { const fr = Math.min(4, friendsOf(p)), C = STRESS; if (works) p.stress = clamp(p.stress + (p.pacht ? C.pacht : C.job) * (1 - fr * 0.06), 0, 100);   /* 32-LEBFIX: Alltag (Arbeit, eigener Laden) macht etwas Druck */
    relief(p, p.stress * C.rate + Math.max(0, p.stress - 40) * 0.1 + C.flat + (p.needs.schlaf < 30 ? p.stress * C.schlaf : 0)); }   /* 32-LEBFIX: Stress baut sich langsam ab (vorher jeden Tag fast ganz weg → Wert stand immer bei 0) */
  p.why = p.why.filter(w => w.d >= d - 4);
  p.wegM = window.WEG && G.S && d - ((G.S.flags || {}).wegAb || 0) >= 3 ? WEG.commuteMood(p) : 0;   // WEG2: Arbeitsweg-Laune (Schonfrist 3 Tage nach dem Update)
  if (window.WINTERD) p.wegM = (p.wegM || 0) + WINTERD.laune(p);   /* 32-WINTER: ungeräumte Straße vor Haus/Arbeit */
  p.base = SIM.moodBase(p) + (window.NETZ ? NETZ.laune(p) : 0) + (window.WEND ? WEND.laune(p) : 0);   /* LW3-5: Freunde, Clique, Bruch, einsam · LW3-6: Tief/Grippe/Pech mit Erholung */
  for (const k in p.rel) if (!byId(+k)) delete p.rel[k];
  if (p.zank) { for (const k in p.zank) if (p.zank[k] <= d) delete p.zank[k]; if (!Object.keys(p.zank).length) delete p.zank; }   /* 32-LEBFIX */
}
// 27B-LEISTUNG: Entscheidungen aus dem Kopf-Takt (bis 70 ms am gedrosselten Handy bei 300 Leuten) in Häppchen auf die nächsten Schritte verteilen.
// Nur im Bild-Takt (SIM.inFrame); Prüfskripte mit eigener SIM.step-Schleife rechnen wie bisher sofort. Wer inzwischen schon etwas anderes tut, wird übersprungen.
const CQ = []; let encP = false, cqH = 0;   /* 31-PERF4: cqH = Kopf der Warteschlange (statt shift) */
function chooseQ(p) { if (SIM.inFrame) CQ.push(p, p.act); else choose(p); }
/* 31-PERF4: Häppchen höchstens lim ms (Standard 3,5); „noch in der Stadt?“ über eine Menge statt P.includes je Person; Begegnungen erst, wenn die Schlange leer ist und noch Zeit bleibt */
function drainQ(all, lim) {
  if (cqH >= CQ.length && !encP) return; const t0 = performance.now(), P = S().people, L = lim || 3.5; let live = null, nP = -1;
  while (cqH < CQ.length) { const p = CQ[cqH], a = CQ[cqH + 1]; CQ[cqH] = CQ[cqH + 1] = null; cqH += 2;
    if (p.act === a) { if (!live || nP !== P.length) { live = new Set(P); nP = P.length; } if (live.has(p)) choose(p); }
    if (!all && performance.now() - t0 > L) break; }
  if (cqH >= CQ.length) { CQ.length = 0; cqH = 0; } else { if (cqH > 400) { CQ.splice(0, cqH); cqH = 0; } return; }
  if (encP && (all || performance.now() - t0 < L)) { encP = false; encounters(); }
}
function tick() {
  drainQ((CQ.length - cqH) / 2 > S().people.length, 4);   /* 27B-LEISTUNG: Rest vom letzten Takt zuerst – 31-PERF4: nur ein Häppchen (4 ms); ganz leeren erst, wenn mehr als eine Entscheidung je Person wartet */
  const h = hour(), t = now(), P = S().people;
  for (const p of P) {
    const n = p.needs, s = p.stats, a = p.act, ty = a.type;
    if (ty === 'schlaf') { n.schlaf -= 2.1; n.hunger += 0.5; }
    else {
      n.schlaf += 0.78; n.hunger += 1.15; n.kontakt += 0.25 + s.gesellig * 0.1; n.spass += ty === 'arbeit' || ty === 'schule' ? 0.9 : 0.6;
      const u = URGES[p.urge]; if (u) n.drang += u.rate * (0.6 + R() * 0.8);
      if (ty === 'arbeit' || ty === 'schule') { n.ruhe += 0.25; if (n.hunger > 75) n.hunger = 15; if (ty === 'arbeit' && p.job) { const jb = SIM.bOf(p.job); if (jb && SIM.BDEF[jb.t].farm) p.wear = (p.wear || 0) + 0.5 + R() * 0.5; } }
      else if (ty === 'zuhause') { n.ruhe -= 5; if (a.sub === 'essen') n.hunger -= 30; if (a.sub === 'hobby') n.spass -= 3; }
      else if (ty === 'freizeit' || ty === 'drang' || ty === 'fest') {
        const b = a.bid ? SIM.bOf(a.bid) : null; let fit = 0.5; if (b) for (const tg of def(b).tags || []) if (p.interests.includes(tg)) fit += 0.5; if (a.see || ty === 'fest') fit = 1.5;
        n.spass -= 4 * fit; if (a.sub === 'essen') n.hunger -= 18; if (ty === 'drang') n.drang -= 100 / (a.dur || 8) * 1.2;
        n.ruhe += (10 - s.gesellig) * 0.1 * Math.min(b ? b.inside.length : 1, 8) / 4 * p.mod.quiet;
      }
    }
    for (const k in n) n[k] = clamp(n[k], 0, 100);
    p.mood += (p.base - p.mood) * 0.03; if (p.glow > 0) p.glow -= 0.01;
    // Warnzeichen: dunkle Wolke, wenn jemand unter Druck steht
    if (p.stress > 60 && p.st !== 'in' && t % 6 === p.id % 6) bubble(p, 'wolke', true);
    if (ty === 'weg') { if (t >= a.until + 40) { p.path = []; } continue; }
    if (ty === 'schlaf') {
      const sh = SIM.shiftOf(p), wd = SIM.workDay(p), mustWork = sh && wd && p.skip !== day() && inWin((h + 1) % 24, sh[0], sh[1]) && !inWin(h, sh[0], sh[1]) && sh[0] <= sh[1];
      const wk = (p.wake + (sh && wd ? 0 : 1 + (10 - s.fleiss) * 0.12)) % 24;
      if (mustWork || (inWin(h, wk, p.bed) && n.schlaf < 45) || shouldWork(p)) { p.act = { type: 'warten', until: 0 }; chooseQ(p); }
      continue;
    }
    if (ty === 'arbeit' || ty === 'schule') { if (!shouldWork(p)) { p.feier = p.role === 'erwachsen' ? variante(p, 'feierabend') : null; if (ty === 'schule' && p.st === 'away') { p.st = 'out'; choose(p); } else chooseQ(p); } continue; }
    if (ty === 'fest') { if (!S().fest) chooseQ(p); continue; }
    if (shouldWork(p) && ty !== 'drang') { chooseQ(p); continue; }
    const b = a.bid ? SIM.bOf(a.bid) : null;
    if (t >= a.until || (a.bid && !b) || (ty === 'freizeit' && b && !def(b).outdoor && !def(b).home && !open(b) && a.sub !== 'helfen')) chooseQ(p);
  }
  if (window.GESCH) try { GESCH.puls(); } catch (e) { /* egal */ }   // GESCH: höchstens 3 Personen, nur zu Beginn ihres Fensters
  if (SIM.inFrame) encP = true; else encounters();   // 27B-LEISTUNG: Begegnungen im nächsten Häppchen (drainQ)
}
// ---------- Stimmung mit Grund (für die Akte): statt „ganz okay“ etwas Konkretes, Persönliches ----------
const MOODW = { de: { super: 'überglücklich', gut: 'zufrieden', ok: 'gemischte Gefühle', mies: 'bedrückt', schlimm: 'am Boden' }, en: { super: 'over the moon', gut: 'content', ok: 'mixed feelings', mies: 'down', schlimm: 'devastated' } };
const moodKeyOf = pct => pct >= 90 ? 'super' : pct >= 70 ? 'gut' : pct >= 50 ? 'ok' : pct >= 30 ? 'mies' : 'schlimm';   // Wort passt zur angezeigten Zufriedenheit
const MOODR = {
  de: { talkGood: 'hat nett mit {n} geplaudert', talkBad: 'hat sich mit {n} gestritten', hilfe: '{n} hat geholfen', geholfen: 'hat {n} geholfen', garten: 'freut sich über den neuen Garten', auto: 'freut sich über das neue Auto',
    goennen: 'hat sich etwas gegönnt', fest: 'denkt noch ans Fest', einzug: 'hat ein neues Zuhause', umzug: 'ist gerade umgezogen', job: 'hat Arbeit gefunden', pacht: 'führt jetzt einen eigenen Laden', ziel: 'hat ein Lebensziel erreicht',
    einladung: 'wurde eingeladen', trost: 'hat sich Trost gesucht', ausverkauft: 'stand vor leeren Regalen', krank: 'war krank', jobweg: 'hat die Arbeit verloren', unfall: 'hatte einen Unfall', geruecht: 'hat Klatsch gehört von {n}',
    w_unfall: 'hatte einen Unfall', w_streit: 'hatte Streit', w_geldnot: 'hat Geldsorgen', w_arbeitslos: 'sucht Arbeit', w_jobweg: 'hat die Arbeit verloren', w_hunger: 'findet nichts zu essen', w_keinladen: 'vermisst einen Laden im Ort', w_spuk: 'hatte nachts einen Schreck', w_pass: 'musste zum Tanken über den Pass – wünscht sich eine Tankstelle' /* 29-TANK */,
    n_hunger: 'hat Hunger', n_schlaf: 'ist müde', n_kontakt: 'fühlt sich etwas einsam', n_spass: 'langweilt sich', n_ruhe: 'braucht Ruhe', calm: 'ein ruhiger Tag ohne Sorgen' },
  en: { talkGood: 'had a nice chat with {n}', talkBad: 'quarrelled with {n}', hilfe: '{n} helped out', geholfen: 'helped {n}', garten: 'loves the new garden', auto: 'loves the new car',
    goennen: 'treated themselves', fest: 'still thinks of the festival', einzug: 'has a new home', umzug: 'just moved', job: 'found work', pacht: 'now runs their own shop', ziel: 'reached a life goal',
    einladung: 'got invited', trost: 'looked for comfort', ausverkauft: 'found empty shelves', krank: 'was ill', jobweg: 'lost their job', unfall: 'had an accident', geruecht: 'heard gossip from {n}',
    w_unfall: 'had an accident', w_streit: 'had a quarrel', w_geldnot: 'is short of money', w_arbeitslos: 'is looking for work', w_jobweg: 'lost their job', w_hunger: 'can’t find food', w_keinladen: 'misses a shop in town', w_spuk: 'had a fright at night', w_pass: 'had to drive over the pass for gas – wants a gas station' /* 29-TANK */,
    n_hunger: 'is hungry', n_schlaf: 'is tired', n_kontakt: 'feels a bit lonely', n_spass: 'is bored', n_ruhe: 'needs some quiet', calm: 'a calm day without worries' },
};
const GOODM = ['hilfe', 'geholfen', 'garten', 'auto', 'goennen', 'fest', 'einzug', 'job', 'pacht', 'ziel', 'einladung'], BADM = ['ausverkauft', 'krank', 'jobweg', 'unfall'];
function moodLine(p, pct) {
  const L = window.LANG === 'en' ? 'en' : 'de', R0 = MOODR[L], nm = id => { const o = id ? byId(id) : null; return o ? o.first : (L === 'en' ? 'someone' : 'jemandem'); };
  const key = pct != null ? moodKeyOf(pct) : p.mood > 3.5 ? 'super' : p.mood > 0.3 ? 'gut' : p.mood > -3.2 ? 'ok' : p.mood > -5 ? 'mies' : 'schlimm', word = MOODW[L][key], good = pct != null ? pct >= 55 : p.mood > -1.5;
  const fill = (k, w) => (R0[k] || '').split('{n}').join(nm(w));
  let why = '';
  const d0 = day(), recent = (p.mem || []).filter(m => d0 - m.d <= 1).slice().reverse();
  if (good) {
    const m = recent.find(m => GOODM.includes(m.k) || (m.k === 'gespraech' && ['herz', 'lachen', 'nett', 'verknallt'].includes(m.e)));
    if (m) why = m.k === 'gespraech' ? fill('talkGood', m.w) : fill(m.k, m.w);
  } else {
    const w = (p.why || []).slice(-1)[0]; if (w && R0['w_' + w.k]) why = R0['w_' + w.k];
    if (!why) { const m = recent.find(m => BADM.includes(m.k) || m.k === 'streit' || (m.k === 'gespraech' && ['genervt', 'streit'].includes(m.e))); if (m) why = (m.k === 'streit' || m.k === 'gespraech') ? fill('talkBad', m.w) : fill(m.k, m.w); }
  }
  if (!why) { const n = p.needs || {}, top = [['hunger', n.hunger, 70], ['schlaf', n.schlaf, 75], ['kontakt', n.kontakt, 75], ['spass', n.spass, 75], ['ruhe', n.ruhe, 75]].filter(x => x[1] > x[2]).sort((a, b) => b[1] - a[1])[0]; if (top) why = R0['n_' + top[0]]; }
  if (!why && p.lastTalk && p.lastEmo && ['herz', 'lachen', 'nett'].includes(p.lastEmo) && good) why = fill('talkGood', p.lastTalk);
  if (!why && !good) why = (p.stress || 0) > 40 ? (L === 'en' ? 'is under a lot of stress' : 'steht unter Druck') : (p.base || 0) < -2 ? (L === 'en' ? 'is going through a hard time' : 'hat gerade eine schwere Zeit') : (L === 'en' ? 'is brooding over something' : 'grübelt vor sich hin');
  if (!why) why = R0.calm;
  return word + ' – ' + why;
}
// ---------- Gespräche: Partner muss sichtbar daneben stehen ----------
const outside = p => p && (p.st === 'walk' || p.st === 'out') && !p.loc && !p.queue;
function apart(a, c) {   // nicht ineinander stehen: beim Plaudern ~10 px Abstand, einander zugewandt
  let dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy); if (d >= 9) return; if (d < 0.5) { dx = 1; dy = -1; d = Math.SQRT2; }
  const k = (10 - d) / 2 / d; a.x -= dx * k; a.y -= dy * k; c.x += dx * k; c.y += dy * k;
}
function talkOk(p, o) { return !!(o && o.talkW === p.id && o.talkT > 0 && outside(p) && outside(o) && Math.abs(p.x - o.x) + Math.abs(p.y - o.y) <= 28); }
function endTalk(p, o) { p.talkT = 0; p.talkW = 0; if (o && o.talkW === p.id) { o.talkT = 0; o.talkW = 0; } }
// ---------- Körper: jedes Bild ----------
function move(dt) {
  drainQ(false);   // 27B-LEISTUNG
  const P = S().people, Q = S().queue;
  for (const p of P) {
    if (p.talkT > 0) {   // Gespräch auf der Straße: nur solange beide draußen und nah beieinander sind (was in der Akte steht, sieht man auch)
      const o = p.talkW ? SIM.personById(p.talkW) : null;
      if (!talkOk(p, o)) { endTalk(p, o); } else { p.talkT -= dt; if (p.talkT <= 0) endTalk(p, o); else { p.moving = 0; continue; } }
    }
    if (p.st !== 'walk') { p.moving = 0; continue; }
    walk(p, dt); if (!p.path || !p.path.length) arrive(p);
  }
  for (const q of Q) for (const p of q.members) if (p.path && p.path.length) walk(p, dt); else p.moving = 0;
}
// TEMPO: Math.hypot für 2 Werte, Bit-genau wie V8 (Kahan-Summe, Skalierung mit dem Maximum), aber ohne Aufruf-Overhead
const hyp2 = (a, b) => { a = Math.abs(a); b = Math.abs(b); if (a !== a || b !== b) return a === Infinity || b === Infinity ? Infinity : NaN; const m = a > b ? a : b; if (m === Infinity) return Infinity; if (m === 0) return 0; let n = a / m, sum = n * n, c = (sum - 0) - n * n; n = b / m; const s = n * n - c; return Math.sqrt(sum + s) * m; };
function walk(p, dt) {
  if (!p.path || !p.path.length) return;
  if (window.VERKEHR) { const q = p.path[0], ax = (p.x / T) | 0, ay = ((p.y - 3) / T) | 0, bx = (q[0] / T) | 0, by = ((q[1] - 3) / T) | 0; if ((ax !== bx || ay !== by) && !VERKEHR.fussDarf(ax, ay, bx, by) && (p.vkW = (p.vkW || 0) + dt) < 4) { p.moving = 0; return; } p.vkW = 0; }   /* VERKEHR/WEG: an der Mast-Ampel auf WALK warten (höchstens 4 s) */
  const k = SIM.ter((p.x / T) | 0, ((p.y - 3) / T) | 0); let spd = (p.age > 68 ? 15 : p.age < 14 ? 21 : 19) * (k === 4 || k === 5 || k === 6 ? 1.2 : k === 3 || k === 7 ? 1.08 : 0.9) * (p.act.then && p.act.then.type === 'arbeit' ? 1.12 : 1) * (window.WINTERD && WINTERD.an ? WINTERD.gehF((p.x / T) | 0, ((p.y - 3) / T) | 0) : 1);   /* 32-WINTER: im Schnee langsamer */
  const evL = p.act.type === 'weg' && p.act.then && (p.act.then.type === 'fest' || p.act.then.see || p.act.then.fl), lx = evL ? ((((p.id * 7919) >>> 0) % 7) - 3) * 1.1 : 0, ly = evL ? ((((p.id * 104729) >>> 0) % 5) - 2) * 0.9 : 0; if (evL) spd *= 0.93 + (((p.id * 31) >>> 0) % 15) * 0.01;   /* 32-WINTER STADION: Fest-/Stadion-Ströme gehen in Spuren nebeneinander und leicht verschieden schnell (keine Traube auf einem Feld); letzter Punkt bleibt genau */
  let left = spd * dt;
  while (left > 0 && p.path.length) { const tx = p.path[0][0] + (p.path.length > 1 ? lx : 0), ty = p.path[0][1] + (p.path.length > 1 ? ly : 0), dx = tx - p.x, dy = ty - p.y, d = hyp2(dx, dy); if (d <= left) { p.x = tx; p.y = ty; left -= d; p.path.shift(); } else { p.x += dx / d * left; p.y += dy / d * left; left = 0; } }
  p.moving = 1; p.anim += dt * 7;
}

// ---------- Aktuelles Aussehen (Kleidung wechselt, feste Merkmale bleiben) ----------
function lookNow(p) {
  const S0 = S(), sunny = S0.time > 0.33 && S0.time < 0.66 && !(S0.rainT > 0), outside = p.st !== 'in', cold = SIM.season() === 3 || S0.rainT > 0;
  const muetze = cold && outside && ((S0.snowT || 0) > 0 || (S0.snow || 0) >= 0.3) && ((p.seed >>> 3) % 10) < 7;   // 28-WINTER: bei Schnee Wollmütze (wer keine eigene Kopfbedeckung trägt)
  const key = (sunny && outside && p.look.sunglasses ? 1 : 0) + (p.markeAn ? 2 : 0) + (cold ? 4 : 0) + (muetze ? 8 : 0);
  if (p._lk && p._lkK === key) return p._lk;
  const L = p.look, o = { body: p.age < 12 ? 'kid' : p.age < 17 ? 'teen' : L.body, skin: L.skin, hair: L.hair, face: L.face, top: L.top, shoes: L.shoes, color: L.color };
  if (L.bottom) o.bottom = L.bottom; if (L.tights) o.tights = L.tights;
  if (L.jacket && (cold || L.jAlways)) o.jacket = L.jacket;
  if (L.head && p.markeAn) o.head = L.head;                    // Erkennungszeichen: meistens, nicht immer
  if (muetze && !o.head) { const MC = [['rot', 'weiss'], ['senf', 'weinrot'], ['navy', 'weiss'], ['weinrot', 'creme'], ['dunkelgruen', 'rot'], ['tuerkis', 'navy'], ['creme', 'rot']], c = MC[(p.seed >>> 7) % MC.length]; o.head = 'haube:' + c[0] + ':' + c[1]; }   // 28-WINTER
  if (L.glasses) o.glasses = L.glasses;
  if (key & 1) o.sunglasses = L.sunglasses;                    // Sonnenbrille nur draußen bei Sonne
  if (L.accessory && (p.markeAn || p.main)) o.accessory = L.accessory;
  p._lkK = key; return p._lk = o;
}

window.PEOPLE = { STRESS, /* 32-LEBFIX */ archFits, archBad, archFor, fixFamilies, moodLine, moodKeyOf, talkOk, roleFor, repair, dayRng, hairOk, fitHair, TPH, TPD, TRAITS, GROUPS, URGES, ARCH, FEATURES, ANTEILE, VARIANTEN, STUFEN, create, init, family, bond, seedRelations, lookDist, tick, move, newDay, choose, go, start, leave, mem, hit, relief, buffer, stufe, rumor, bubble, lookNow, name, relOf, relAdd, friendsOf, shouldWork, inWin, talk, posTile };
}
