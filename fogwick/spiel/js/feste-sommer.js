// feste-sommer.js – FSOMMER (Etappe H4, HPLATZ5, 25.12.2026). Konzept: /konzept/Hauptplatz und Festkalender.md (C1 Nr. 1–3 und 8, C2 Planer-Feste).
// · Kalender-Feste über FHERBST.register (gleiche Wahl/Buden/Höhepunkt/Gazette-Logik wie Harvest/Hollow):
//   Bloom Day 3.–4. April (Tag 6–7) · Founders' Day 2. Juni (Tag 13; 1985 = „Fogwick Centennial“, 100 Jahre seit 1885)
//   Midsummer Rock 3.–4. Juli (Tag 18–19, Konzert 19–23 Uhr; Bühne ab P3, große Bühne mit Boxen-Türmen ab P4, darunter Straßenmusik)
//   Mask Week 3.–4. Februar (Tag 46–47, Umzug-Höhepunkt 14 Uhr, Wahl nur 0 / 200 G)
// · Planer-Feste (FESTORT.ARTEN mit hp:1, nur über den Kalender eintragbar, Start zur eigenen Uhrzeit über FSOMMER.eigStart):
//   Flohmarkt (Rummage Sunday) · Neon Night (Rollschuh-Disco) · Freiluft-Kino (Starlight Movie Night) · Oldtimer-Treffen (Chrome & Polish)
// · Keine echten Marken, keine echten Filmtitel. Zustand: G.S.fsommer = { lauf:{tagAbs: art}, floh:{tagAbs:1} }
(function () {
'use strict';
const T = 16, JAHR = 48, TPH = 6;
const S = () => window.G && G.S, safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const L = (de, en) => ({ de, en }), tx = o => { const v = o == null ? '' : typeof o === 'string' ? o : (o[window.LANG] || o.de || ''); return window.pName ? window.pName(v) : v; };
const dJ = d => ((d % JAHR) + JAHR) % JAHR, stunde = () => S().time * 24;
const B = (art, typen, p, ware) => ({ art, typen, p, ware });
function st() { const s = S(); if (!s) return null; const f = s.fsommer || (s.fsommer = {}); for (const k of ['lauf', 'floh']) if (!f[k] || typeof f[k] !== 'object') f[k] = {}; return f; }
function led(v, k) { const s = S(), Ld = s && s.ledger; if (!Ld || !v) return; Ld.today[k] = (Ld.today[k] || 0) + v; Ld.month[k] = (Ld.month[k] || 0) + v; }
const pname = p => safe(() => PEOPLE.name(p), p.first || '');

// ====================== Texte ======================
const TX = {
  name: { bloom: L('Bloom Day', 'Bloom Day'), founders: L('Founders’ Day', 'Founders’ Day'), rock: L('Midsummer Rock', 'Midsummer Rock'), mask: L('Mask Week', 'Mask Week') },
  zusatz: { bloom: L('Blütenfest', 'Blossom day'), founders: L('Gründungstag', 'Founding day'), rock: L('Sommer-Rock', 'Summer rock'), mask: L('Fasching', 'Carnival') },
  datum: { bloom: L('3.–4. April, Höhepunkt am 4. von 10 bis 14 Uhr', 'April 3–4, high point on the 4th, 10 am–2 pm'), founders: L('2. Juni, Feier von 11 bis 15 Uhr', 'June 2nd, celebration 11 am–3 pm'),
    rock: L('3.–4. Juli, Konzert am 4. von 19 bis 23 Uhr', 'July 3–4, concert on the 4th, 7–11 pm'), mask: L('3.–4. Februar, Umzug am 4. um 14 Uhr', 'February 3–4, parade on the 4th at 2 pm') },
  wahl: { bloom: L(['Sträuße am Brunnen (gratis)', 'Blumenmarkt · 100 G', 'Markt & Bänderbaum · 250 G'], ['Posies at the fountain (free)', 'Flower market · 100 G', 'Market & ribbon pole · 250 G']),
    founders: L(['Fahnen (gratis)', 'Lange Tafel · 150 G', 'Tafel, Kapelle & Ehrung · 350 G'], ['Flags (free)', 'Long table · 150 G', 'Table, band & honour · 350 G']),
    rock: L(['Straßenmusik (gratis)', 'Schulband · 250 G', 'Band & Lichtanlage · 500 G'], ['Street music (free)', 'School band · 250 G', 'Band & light rig · 500 G']),
    mask: L(['zu Fuß (gratis)', 'Faschingswagen · 200 G'], ['on foot (free)', 'Parade float · 200 G']) },
  wahlKopf: { bloom: L('Ausstattung', 'Set-up'), founders: L('Ausstattung', 'Set-up'), rock: L('Musik', 'Music'), mask: L('Umzug', 'Parade') },
  ohneBuden: { bloom: L('Buden gibt es ab einem Platz. Gefeiert wird trotzdem.', 'Stalls need a square. The day happens anyway.'), founders: L('Buden gibt es ab einem Platz. Gefeiert wird trotzdem.', 'Stalls need a square. The day happens anyway.'),
    rock: L('Bühne und Buden ab Marktplatz (20 Felder) – bis dahin spielt jemand am Brunnen.', 'Stage and stalls from Market Square (20 tiles) – until then someone plays by the fountain.'),
    mask: L('Krapfen- und Punsch-Buden ab Marktplatz (12 Felder). Der Umzug findet trotzdem statt.', 'Doughnut and punch stalls from a market square (12 tiles). The parade happens anyway.') },
  banner: { bloom: L('Bloom Day – Fogwick steht in Blüte!', 'Bloom Day – Fogwick is in bloom!'), founders: L('Founders’ Day – alles Gute, Fogwick!', 'Founders’ Day – happy birthday, Fogwick!'),
    rock: L('Midsummer Rock – eins, zwei, drei, vier!', 'Midsummer Rock – one, two, three, four!'), mask: L('Mask Week – Konfetti los, der Umzug kommt!', 'Mask Week – here comes the parade!') },
  centName: L('Fogwick Centennial', 'Fogwick Centennial'), centBanner: L('Fogwick Centennial – 100 Jahre, 1885 bis 1985!', 'Fogwick Centennial – 100 years, 1885 to 1985!'),
  centGz: L('Hundert Jahre Fogwick! 1885: drei Häuser, eine Laterne, viel Nebel. 1985: ein ganzer Platz voller Nachbarn.', 'A hundred years of Fogwick! 1885: three houses, one lantern, plenty of fog. 1985: a whole square full of neighbours.'),
  gz: { bloom: { w: [L('Sträuße am Brunnen, Eier im Gras, Grasflecken an jedem Knie.', 'Posies at the fountain, eggs in the grass, grass stains on every knee.'), L('Der Blumenmarkt war um Mittag leergekauft. Sogar die Gießkanne.', 'The flower market sold out by noon. Even the watering can.'), L('Bänder, Tulpen, Sonne – Bloom Day wie auf einer Postkarte.', 'Ribbons, tulips, sunshine – Bloom Day straight off a postcard.')],
      wilma: L('Morgens lag ein blühender Lindenzweig auf dem Brunnenrand. Die Linde am Bahnsteig blüht erst im Juni.', 'At dawn a linden twig in bloom lay on the fountain’s rim. The linden by the platform doesn’t flower until June.') },
    founders: { w: [L('Fahnen an allen Masten – Fogwick hat Geburtstag.', 'Flags on every pole – Fogwick has a birthday.'), L('An der langen Tafel saß die halbe Stadt – die andere Hälfte brachte Kuchen.', 'Half the town sat at the long table – the other half brought cake.'), L('Tafel, Blaskapelle, Ehrung – ein Tag zum Einrahmen.', 'Long table, brass band, a town honour – a day to frame.')],
      sieger: L('Helfer des Jahres: {n}. Rosie hielt eine kurze Rede. Fast ohne Tränen.', 'Helper of the year: {n}. Rosie kept her speech short. Almost dry-eyed.'),
      wilma: L('Auf dem Gruppenfoto steht ganz am Rand eine Dame mit Glockenhut und lächelt. Bildzeile: (unbekannt).', 'At the very edge of the group photo a lady in a cloche hat is smiling. Caption: (unknown).') },
    rock: { w: [L('Am Brunnen spielte jemand Gitarre, bis die Laternen angingen.', 'Someone played guitar by the fountain until the lanterns came on.'), L('Die Schulband gab drei Zugaben. Sie kann genau drei Lieder.', 'The school band played three encores. They know exactly three songs.'), L('Midsummer Rock: Scheinwerfer, Boxen, Gänsehaut – und Feuerzeuge in der Luft.', 'Midsummer Rock: spotlights, speakers, goosebumps – and lighters in the air.')],
      wilma: L('Beim leisen Lied wurden die Scheinwerfer von selbst laternengelb. Am Platzrand wiegte sich jemand im Takt – ganz für sich.', 'For the slow song the spotlights turned lantern-yellow all by themselves. At the edge of the square someone swayed along, quite on her own.') },
    mask: { w: [L('Masken, Luftschlangen, Krapfen – der Umzug kam zu Fuß und ging mit Puderzucker.', 'Masks, streamers, doughnuts – the parade came on foot and left in icing sugar.'), L('Der Faschingswagen hat den Platz in Konfetti getaucht. Gefegt wird bis März.', 'The float buried the square in confetti. We’ll be sweeping until March.')],
      wilma: L('Im Umzug lief eine Maske zu viel mit. Später lag sie auf dem Brunnenrand, das Band zur Schleife gebunden.', 'One mask too many walked in the parade. Later it lay on the fountain’s rim, its ribbon tied in a bow.') } },
  vor: { bloom: { t: L('Bald: {fest}', '{fest} soon'), x: [L('{name}, übermorgen ist Bloom Day. Blumenmarkt oder nur Sträuße am Brunnen? Such es im Fest-Planer aus – schön wird beides.', '{name}, Bloom Day is the day after tomorrow. A flower market, or just posies at the fountain? Pick in the festival planner – both are lovely.')] },
    founders: { t: L('Bald: {fest}', '{fest} soon'), x: [L('In zwei Tagen hat Fogwick Geburtstag, {name}. Die Fahnen sind gebügelt, meine Rede ist fast fertig – eine lange Tafel wäre schön.', 'Fogwick’s birthday is in two days, {name}. The flags are ironed, my speech is nearly done – a long table would be nice.')] },
    rock: { t: L('Bald: {fest}', '{fest} soon'), x: [L('{name}, übermorgen ist Midsummer Rock. Die Schulband übt schon im Keller – im Rathaus wackeln die Kaffeetassen.', '{name}, Midsummer Rock is the day after tomorrow. The school band is practising in a basement – the cups are rattling at the town hall.')] },
    mask: { t: L('Bald: {fest}', '{fest} soon'), x: [L('Übermorgen beginnt die Mask Week, {name}. Zu Fuß oder mit Wagen? Spaß macht beides – ich suche schon meinen Hut.', 'Mask Week starts the day after tomorrow, {name}. On foot or with a float? Both are fun – I’m already hunting for my hat.')] } },
  // Planer-Feste
  ui: { stufe2: L('Braucht einen Marktplatz (ab 12 Feldern).', 'Needs a market square (12+ tiles).'), stufe3: L('Braucht einen Hauptplatz (ab 20 Feldern).', 'Needs a main square (20+ tiles).') },
  filme: ['Starfall over Mill Creek', 'Summer of the Moon Bike', 'Tin Can Sheriff II'],
  kinoBanner: L('Freiluft-Kino – Film ab für „{f}“!', 'Starlight Movie Night – tonight: “{f}”!'),
  flohGz: L('Flohmarkt – Stände aus der Nachbarschaft: {n}. Röhrenfernseher, Schallplatten und ein Fondue-Set fanden ein neues Zuhause.', 'Rummage Sunday – stalls from the neighbourhood: {n}. Tube TVs, records and one fondue set found new homes.'),
};
function texte() { const H = window.FHTXT; if (!H) return; for (const k of ['name', 'zusatz', 'datum', 'wahl', 'wahlKopf', 'ohneBuden', 'banner', 'gz', 'vor']) { H[k] = H[k] || {}; Object.assign(H[k], TX[k]); }
  const K = window.FKTXT; if (K) { K.ui = K.ui || {}; Object.assign(K.ui, TX.ui); K.name = K.name || {}; for (const id in TX.name) if (!K.name[id]) K.name[id] = TX.name[id]; } }
texte();

// ====================== Kalender-Feste ======================
const platzStufe = () => safe(() => HPLATZ.info(FKAL.platzId()).stufe, 0) | 0;
const hatBuehne = () => safe(() => !!HPLATZ.info(FKAL.platzId()).buehne, false) || platzStufe() >= 4;
function helfer() { const s = S(); const A = s.people.filter(p => (p.age | 0) >= 18 && p.st !== 'away'); if (!A.length) return null;
  const w = p => (p.mood || 0) + ((p.id * 7919) % 13) / 13 + (p.job ? 0.5 : 0); A.sort((a, b) => w(b) - w(a)); const p = A[0]; p.mood = Math.min(10, (p.mood || 0) + 1); return pname(p); }
const DEF = {
  bloom: { tage: [6, 7], aufbau: 5, hp: [7, 10, 14], th: 4, minP: 1, pop: 0, kosten: [0, 100, 250], laune: [1.5, 2.5, 3], ansehen: [10, 20, 35], uebrig: 0.1, kinder: 1,
    buden: [B(0, ['gaertnerei', 'florist'], 0.7, L('Tulpen & Narzissen', 'Tulips & daffodils')), B(1, ['huehner', 'hof', 'farmstand'], 0.5, L('Frische Eier', 'Fresh eggs')), B(2, ['baeckerei'], 0.4, L('Osterstriezel', 'Spring plait bread')),
      B(3, ['imkerei'], 0.4, L('Blütenhonig', 'Blossom honey')), B(0, ['gaertnerei', 'florist'], 0.7, L('Setzlinge', 'Seedlings')), B(1, ['hof', 'farmstand', 'huehner'], 0.5, L('Bunte Eier', 'Painted eggs')),
      B(2, ['baeckerei', 'muehle'], 0.4, L('Striezel', 'Plait bread')), B(3, ['imkerei', 'suesswaren'], 0.4, L('Honig & Bonbons', 'Honey & sweets')), B(0, ['gaertnerei', 'florist'], 0.7, L('Blumen', 'Flowers')), B(1, ['hof', 'farmstand'], 0.5, L('Eier', 'Eggs'))],
    kernFn: w => ({ kern: w >= 2 ? 0 : null, kernM: 'hp_skern', deko: { m: 'hp_sdeko', ks: w >= 1 ? [0, 1] : [1, 0] } }) },
  founders: { tage: [13], aufbau: 12, hp: [13, 11, 15], th: 5, minP: 1, pop: 30, kosten: [0, 150, 350], laune: [2, 3, 3.5], ansehen: [15, 30, 50], uebrig: 0.1,
    buden: [B(0, ['wirtshaus', 'diner'], 0.6, L('Festbier', 'Festival ale')), B(1, ['metzgerei', 'imbiss'], 0.5, L('Vom Grill', 'From the grill')), B(0, ['brauerei', 'getraenkemarkt'], 0.5, L('Limonade & Bier', 'Lemonade & beer')),
      B(2, ['eisdiele'], 0.4, L('Eis', 'Ice cream')), B(3, ['baeckerei'], 0.3, L('Brezen', 'Pretzels')), B(1, ['metzgerei', 'imbiss'], 0.5, L('Würstchen', 'Sausages')), B(0, ['wirtshaus', 'brauerei'], 0.5, L('Festbier', 'Festival ale')),
      B(2, ['eisdiele', 'cafe'], 0.4, L('Eisbecher', 'Sundaes')), B(3, ['baeckerei', 'muehle'], 0.3, L('Brezen', 'Pretzels')), B(1, ['metzgerei'], 0.5, L('Grill', 'Grill'))],
    kernFn: w => ({ kern: w >= 1 ? 1 : null, kernM: 'hp_skern', deko: { m: 'hp_sdeko', ks: w >= 1 ? [3, 2] : [3] } }),
    nameFn: y => y === 1985 ? tx(TX.centName) : null, bannerFn: y => tx(y === 1985 ? TX.centBanner : TX.banner.founders), ansehenK: y => y === 1985 ? 1.5 : 1,
    gzZeile: y => y === 1985 ? tx(TX.centGz) : null, gzName: w => w >= 2 ? helfer() : null },
  rock: { tage: [18, 19], aufbau: 17, hp: [19, 19, 23], th: 6, minP: 3, pop: 80, kosten: [0, 250, 500], laune: [2, 3, 3.5], ansehen: [10, 25, 45], uebrig: 0.1,
    launePlus: p => (p.age | 0) < 30 ? 1 : 0,
    buden: [B(0, ['imbiss', 'diner'], 0.7, L('Pommes & Burger', 'Fries & burgers')), B(1, ['brauerei', 'getraenkemarkt'], 0.6, L('Bier & Brause', 'Beer & pop')), B(2, ['videothek', 'kiosk'], 0.5, L('Kassetten & Shirts', 'Tapes & band shirts')),
      B(3, ['eisdiele'], 0.4, L('Eis am Stiel', 'Ice lollies')), B(0, ['imbiss', 'metzgerei'], 0.7, L('Würstchen', 'Hot dogs')), B(1, ['getraenkemarkt', 'wirtshaus'], 0.6, L('Getränke', 'Drinks')),
      B(2, ['kiosk', 'videothek'], 0.5, L('Kassetten', 'Tapes')), B(3, ['eisdiele', 'suesswaren'], 0.4, L('Eis', 'Ice cream')), B(0, ['imbiss'], 0.7, L('Pommes', 'Fries')), B(1, ['brauerei'], 0.6, L('Bier', 'Beer'))],
    kernFn: (w, P) => P >= 4 && hatBuehne() ? { kern: null, rock: w >= 1 ? 1 : 0, deko: { m: 'hp_sdeko', ks: [5, 4] } } : P >= 3 ? { kern: w >= 1 ? 2 : null, kernM: 'hp_skern', deko: { m: 'hp_sdeko', ks: w >= 1 ? [5, 4] : [5] } } : { kern: null, nurKern: 0, deko: { m: 'hp_pdeko', ks: [7] } } },
  mask: { tage: [46, 47], aufbau: 45, hp: [47, 14, 17], th: 7, minP: 2, pop: 12, kosten: [0, 200], laune: [1.5, 2.5], ansehen: [10, 25], uebrig: 0, sn: 1,
    buden: [B(0, ['baeckerei'], 0.6, L('Faschingskrapfen', 'Carnival doughnuts')), B(1, ['wirtshaus', 'cafe', 'diner'], 0.4, L('Punsch', 'Hot punch')), B(2, ['modeladen'], 0.5, L('Masken & Hüte', 'Masks & hats')),
      B(0, ['baeckerei', 'suesswaren'], 0.6, L('Krapfen', 'Doughnuts')), B(1, ['wirtshaus'], 0.4, L('Punsch', 'Punch')), B(2, ['modeladen', 'kiosk'], 0.5, L('Luftschlangen', 'Streamers')),
      B(0, ['baeckerei'], 0.6, L('Krapfen', 'Doughnuts')), B(1, ['cafe', 'wirtshaus'], 0.4, L('Kakao', 'Cocoa')), B(2, ['modeladen'], 0.5, L('Masken', 'Masks')), B(0, ['suesswaren'], 0.6, L('Süßes', 'Sweets'))],
    kernFn: (w, P) => ({ kern: w >= 1 ? 3 : null, kernM: 'hp_skern', deko: { m: 'hp_sdeko', ks: P >= 3 ? [7, 6] : [7] } }) },
};
function anmelden() { if (!window.FHERBST || !FHERBST.register) return false; for (const id in DEF) FHERBST.register(id, DEF[id]); return true; }

// ====================== Planer-Feste ======================
const ART = {
  flohmarkt: { ort: 'platz', hp: 1, minP: 1, von: 9, bis: 16, tage: 1, name: L('Flohmarkt', 'Rummage Sunday'), kosten: 80, dauer: 42, laune: 1, ansehen: 1, laeden: 1, mag: ['shopping', 'klatsch', 'lesen'],
    info: L('Tapeziertische, Decken, Kisten voller Schallplatten – ganz Fogwick räumt den Dachboden aus.', 'Pasting tables, blankets, crates of records – all of Fogwick clears out the attic.'), kern: 4, deko: [0, 1, 2], nur: { imbiss: 0.3 } },
  neon: { ort: 'platz', hp: 1, minP: 2, von: 19, bis: 23, tage: 2, name: L('Neon Night (Rollschuh-Disco)', 'Neon Night (roller disco)'), kosten: 200, dauer: 24, laune: 2, ansehen: 2, laeden: 0, mag: ['musik', 'sport', 'trinken'],
    info: L('Discokugel, Neonröhren in Pink und Türkis, Rollschuhe, Stulpen und Mixkassetten – bis 23 Uhr.', 'Mirror ball, pink and turquoise neon, roller skates, leg warmers and mixtapes – until 11 pm.'), kern: 5, deko: [7, 3], nur: { eisdiele: 0.5, imbiss: 0.5, kiosk: 0.5 } },
  kino: { ort: 'platz', hp: 1, minP: 2, von: 20, bis: 23, tage: 3, name: L('Freiluft-Kino', 'Starlight Movie Night'), kosten: 180, dauer: 18, laune: 1, ansehen: 1, laeden: 0, mag: ['lesen', 'klatsch', 'essen'],
    info: L('Leinwand am Gerüst, Projektor auf dem Lieferwagen, Klappstühle, Decken, Popcorn – Sterne gratis.', 'A screen on scaffolding, a projector on the van, folding chairs, blankets, popcorn – stars included.'), kern: 6, deko: [3, 2], nur: { kino: 0.5, videothek: 0.5, suesswaren: 0.6, getraenkemarkt: 0.3, brauerei: 0.3 } },
  oldtimer: { ort: 'platz', hp: 1, minP: 3, von: 10, bis: 17, tage: 2, name: L('Oldtimer-Treffen', 'Chrome & Polish'), kosten: 250, dauer: 42, laune: 1, ansehen: 2, laeden: 1, mag: ['sport', 'klatsch'],
    info: L('Polierte Wagen schräg geparkt, Motorhauben offen, Pokal-Tisch, Karo-Flaggen – gucken ja, anfassen nein.', 'Polished cars parked at an angle, bonnets up, a trophy table, chequered flags – look, don’t touch.'), kern: 7, deko: [4, 5, 6], nur: { tankstelle: 0.5, werkstatt: 0.5, autohaendler: 0.5, imbiss: 0.4 } },
};
function artenEintragen() { if (!window.FESTORT || !FESTORT.ARTEN) return false; for (const a in ART) FESTORT.ARTEN[a] = ART[a]; if (window.FKAL && FKAL.DAUER) for (const a in ART) FKAL.DAUER[a] = ART[a].tage; return true; }
// Start zur eigenen Uhrzeit (wie sim.js startFest mit FESTORT-Plan; dort sind nur 9–18 Uhr erlaubt). Kosten trägt FKAL (Anzahlung) – hier wird nichts abgezogen.
function eigStart(art) { const s = S(), A = ART[art]; if (!s || !A || s.fest || !window.FESTORT || !window.PEOPLE) return false; const h = stunde(); if (h < A.von - 0.01 || h > A.bis - 1) return false;
  const FO = safe(() => FESTORT.plan({ art }), null); if (!FO) return false;
  s.fest = { end: s.tick + Math.max(6, Math.round((A.bis - h) * TPH)), bid: FO.bid, fl: FO.fl, art: FO.art, ort: FO.ort, hp: 1 };
  const L0 = s.people.filter(p => !(p.act && (p.act.type === 'schule' || (p.act.type === 'arbeit' && Math.random() < 0.35))) && !p.verletzt && p.st !== 'away' && !(window.BALLSAAL33 && BALLSAAL33.feiert(p)) /* 33-BALL */), Z = FO.ziele(L0);
  for (const p of L0) { const z = Z.get(p.id); if (z) safe(() => PEOPLE.go(p, z, { type: 'fest', until: s.fest.end + 1, aussen: 1, fx: z.fx, fy: z.fy })); }
  const f = st(); f.lauf[s.day] = art; let ban = FO.banner; if (art === 'kino') ban = tx(TX.kinoBanner).replace('{f}', TX.filme[(s.day + (f.film | 0)) % TX.filme.length]);
  safe(() => ui.banner(ban, art === 'neon' ? '#ff8fd0' : '#ffd27a')); try { window.SND && (SND.jingle ? SND.jingle('fest') : SND.play('star')); } catch (e) { /* egal */ }
  const rb = FO.bid ? safe(() => SIM.bOf(FO.bid), null) : s.b.find(b => b.t === 'rathaus'); safe(() => SIM.emit('event', { type: 'fest', b: rb, art })); return true; }
// Schmuck am Platz, solange ein eigenes Planer-Fest heute eingetragen ist (ab 7 Uhr Aufbau, bis Festende)
function schmuck(pid) { const s = S(); if (!s || !window.FKAL || pid !== FKAL.platzId()) return null; const h = stunde();
  const e = (FKAL.state.eig || []).find(q => s.day >= q.tag && s.day < q.tag + q.dauer && ART[q.art]); if (!e) return null; const A = ART[e.art], i = s.day - e.tag; if (e.ok[i] === 'aus' || h < 7 || h > A.bis + 0.6) return null;
  const an = s.fest && s.fest.art === e.art ? 1 : 0; return { fest: e.art, th: 4, zu: 0, arten: [], kern: A.kern, kernM: 'hp_skern', an: an || h >= A.von - 1 ? 1 : 0, deko: { m: 'hp_pdeko', ks: A.deko } }; }
// Tagesabrechnung (für FKAL.rechne): nur die genannten Läden verdienen dazu
function abrechnung(dj, y, tagAbs) { const f = st(), art = f && f.lauf[tagAbs]; if (!art || !ART[art]) return null; return { id: art, Z: [], halb: 1, uebrig: 0, nur: ART[art].nur }; }
// Flohmarkt: jeder Haushalt mit Stand verdient selbst 15–40 G (in die Haushaltskasse, nicht in die Stadtkasse)
function flohTakt() { const s = S(), f = st(); if (!s.fest || s.fest.art !== 'flohmarkt' || s.fest.end - s.tick > 2 || f.floh[s.day]) return; f.floh[s.day] = 1;
  const hh = new Map(); for (const p of s.people) { if ((p.age | 0) < 18 || !p.home || p.st === 'away' || !p.act || p.act.type !== 'fest') continue; if (!hh.has(p.home)) hh.set(p.home, p); }
  let n = 0; for (const p of [...hh.values()].slice(0, 14)) { const g = 15 + ((p.id * 31 + s.day * 7) % 26); if (typeof p.geld === 'number') p.geld += g; else p.geld = g; n++; }
  if (n && window.NEWS) safe(() => NEWS.add({ k: 'fest_gz', cat: 'meldung', ic: 'fest', col: 'blau', t: { de: 'Fogwick Gazette: ' + String(TX.flohGz.de || '').replace('{n}', n), en: 'Fogwick Gazette: ' + String(TX.flohGz.en || TX.flohGz.de || '').replace('{n}', n) } })); }   /* LW3-9: zweisprachig */
// Neon Night: ein paar Junge auf Rollschuhen fahren Runden über die Fläche (Figuren bleiben die normalen Bewohner; Bewegung über PEOPLE.go)
let rundeT = -1;
function neonTakt() { const s = S(); if (!s.fest || s.fest.art !== 'neon' || s.tick - rundeT < 2) return; rundeT = s.tick; const pid = FKAL.platzId(), I = pid && safe(() => HPLATZ.info(pid), null); if (!I || !I.kern) return;
  const ring = [[0, 0], [2, 0], [2, 2], [0, 2]], J = s.people.filter(p => p.act && p.act.type === 'fest' && (p.age | 0) >= 10 && (p.age | 0) < 30 && p.st === 'out').slice(0, 8);
  J.forEach((p, i) => { const r = ring[(Math.floor(s.tick / 2) + i) % 4], x = I.kern[0] + r[0], y = I.kern[1] + r[1]; if (!safe(() => SIM.canWalk(x, y), false)) return; safe(() => PEOPLE.go(p, { see: 1, x, y }, { type: 'fest', until: s.fest.end + 1, aussen: 1, fx: x * T + 4 + (i % 3) * 3, fy: y * T + 5 + (i % 2) * 4 })); }); }
function takt() { const s = S(); if (!s || !s.b || !st()) return; flohTakt(); neonTakt(); }
let ok1 = false, ok2 = false; function init() { if (!ok1) ok1 = anmelden(); if (!ok2) ok2 = artenEintragen(); texte(); }
init(); setTimeout(init, 0); const iv = setInterval(() => { init(); if (ok1 && ok2) clearInterval(iv); }, 500);
setInterval(() => { try { takt(); } catch (e) { console.warn('FSOMMER', e); } }, 500);
window.FSOMMER = { DEF, ART, TX, eigStart, schmuck, abrechnung, test: { flohTakt, neonTakt, helfer } };
})();
