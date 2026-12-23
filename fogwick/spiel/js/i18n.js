// Sprachen: Deutsch + Englisch
window.I18N = {
  de: {
    title: "Fogwick",
    gold: 'Gold', fame: 'Ruf', day: 'Tag',
    build: 'Bauen', goals: 'Ziele', money: 'Kasse', menu: 'Menü', 
    cancel: 'Abbrechen', place: 'Bauen', close: 'Schließen',
    newGame: 'Neues Spiel', language: 'Sprache', confirmNew: 'Wirklich neu anfangen? Tippe nochmal.',
    locked: 'ab {n} Ruf', costs: 'Kosten', perUse: 'pro Besuch', upkeep: 'Unterhalt/Monat',
    notEnough: 'Zu wenig Geld!', cantPlace: 'Hier geht das nicht.',
    tapToPlace: 'Tippe auf einen freien Platz.',
    built: '{b} gebaut!', 
    
    
    
    expand: 'Nebel lichten', expandCost: 'Land erschließen: {g} Gold', expanded: 'Der Nebel lichtet sich …',
    
    mood: 'Laune', wallet: 'Geldbeutel',
    resident: 'Bewohner', 
    uses: 'Besuche', earned: 'Eingenommen', level: 'Stufe', upgrade: 'Ausbauen',
    upgraded: '{b} ausgebaut!', maxed: 'Voll ausgebaut', sell: 'Abreißen',
    income: 'Kasse heute', incomeYesterday: 'Kasse gestern',
    src_build: 'Gebäude', src_rent: 'Miete', src_goal: 'Ziele', 
    exp_build: 'Bauen', exp_upkeep: 'Unterhalt', exp_land: 'Land',
    total: 'Summe',
    th_hungry: 'Hunger', th_tired: 'Müde', th_angry: 'Verärgert', th_happy: 'Zufrieden',
    allGoals: 'Kapitel 1 geschafft!',
    rotate: 'Tipp: Handy quer halten',
    speed: 'Tempo', pause: 'Pause',
    // Gebäude
    
    
    
    
        
    
  },
  en: {
    title: "Fogwick",
    gold: 'Gold', fame: 'Fame', day: 'Day',
    build: 'Build', goals: 'Goals', money: 'Ledger', menu: 'Menu', 
    cancel: 'Cancel', place: 'Build', close: 'Close',
    newGame: 'New game', language: 'Language', confirmNew: 'Really start over? Tap again.',
    locked: 'needs {n} fame', costs: 'Cost', perUse: 'per visit', upkeep: 'Upkeep/month',
    notEnough: 'Not enough money!', cantPlace: 'Can\u2019t build here.',
    tapToPlace: 'Tap a free spot.',
    built: '{b} built!', 
    
    
    
    expand: 'Clear the fog', expandCost: 'Claim land: {g} gold', expanded: 'The fog lifts …',
    
    mood: 'Mood', wallet: 'Wallet',
    resident: 'Resident', 
    uses: 'Visits', earned: 'Earned', level: 'Level', upgrade: 'Upgrade',
    upgraded: '{b} upgraded!', maxed: 'Fully upgraded', sell: 'Demolish',
    income: 'Ledger today', incomeYesterday: 'Ledger yesterday',
    src_build: 'Buildings', src_rent: 'Rent', src_goal: 'Goals', 
    exp_build: 'Building', exp_upkeep: 'Upkeep', exp_land: 'Land',
    total: 'Total',
    th_hungry: 'Hungry', th_tired: 'Tired', th_angry: 'Annoyed', th_happy: 'Happy',
    allGoals: 'Chapter 1 complete!',
    rotate: 'Tip: turn your phone sideways',
    speed: 'Speed', pause: 'Pause',
    
    
    
    
    
    
  }
};
window.LANG = 'de';
window.t = function (k, p) {
  let s = (I18N[LANG] && I18N[LANG][k]) || I18N.de[k] || k;
  if (p) for (const x in p) s = s.split('{' + x + '}').join(p[x]);
  return s.indexOf('{') >= 0 ? window.pName(s) : s;
};
// Spielername (Abschnitt 17, persönlich): {name}, {nameGen} (Genitiv), {greet} (Anrede + Name). Fehlt der Name, passende Ersatzwörter.
window.player = () => { try { const S = window.G && G.S; const P = (S && S.player) || JSON.parse(localStorage.getItem('fogwick_player') || 'null'); return P && P.name ? P : null; } catch (e) { return null; } };
window.pName = s => { if (typeof s !== 'string' || s.indexOf('{') < 0) return s; const P = window.player(), en = LANG === 'en', n = P ? P.name : '';
  const gen = !n ? (en ? 'Your' : 'Dein') : en ? n + '\u2019s' : /[sxzß]$/i.test(n) ? n + '\u2019' : n + 's';
  const greet = !n ? (en ? 'Dear mayor' : 'Liebe Stadtverwaltung') : (en ? (P.anrede === 'hallo' ? 'Hi ' : 'Dear ') : (P.anrede === 'lieber' ? 'Lieber ' : P.anrede === 'liebe' ? 'Liebe ' : 'Hallo ')) + n;
  s = s.split('{nameGen}').join(gen).split('{greet}').join(greet); if (n) return s.split('{name}').join(n);
  // KLEIN: ohne Spielernamen keine Ersatz-Anrede („mein Schatz“) mehr – die Anrede fällt weg; stand {name} am Satzanfang, beginnt der Satz groß
  return s.split(', {name}').join('').replace(/(^|[.!?…:]["“”„»«’']*\s+|[“„»«"]\s*)\{name\}[,!:]?\s+(\p{L})/gu, (m, pre, ch) => pre + ch.toUpperCase()).replace(/\s*\{name\}/g, '').replace(/…\s*\.(?=\s|$)/g, '…').replace(/^\s*[,!.:]\s*/, '').replace(/ {2,}/g, ' '); };

// ---- Texte Agent MENÜ (u_) ----
Object.assign(window.I18N.de, {
  u_cat_land: 'Landschaft', u_cat_roads: 'Straßen', u_cat_shops: 'Geschäfte', u_cat_living: 'Wohnen', u_cat_deco: 'Deko',
  u_roadHint: 'Straße legen – tippen oder ziehen', u_removeHint: 'Straße entfernen – tippen oder ziehen', u_paintHint: 'Setzen – tippen oder ziehen',
  u_done: 'Fertig', u_perTile: 'pro Feld', u_free: 'gratis', u_rooms: 'Platz für {n}', u_empty: 'Hier gibt es noch nichts zu bauen.',
  u_version: "Fogwick · Etappe 2",
  u_b_road_cobble: 'Pflasterstraße', u_b_road_dirt: 'Feldweg', u_b_road_remove: 'Straße entfernen',
  u_d_road_dirt: 'Günstiger, rustikaler Weg.', u_d_road_remove: 'Macht wieder Wiese daraus.',
  u_b_pine: 'Tanne', u_b_tree: 'Baum', u_b_bush: 'Busch', u_b_flowers: 'Blumenbeet', u_b_flowerbed: 'Blumenbeet', u_b_rock: 'Felsen', u_b_rocks: 'Felsen', u_b_pond: 'Teich', u_b_water: 'Teich',
  u_d_pine: 'Natur macht den Ort schöner.', u_d_tree: 'Natur macht den Ort schöner.', u_d_bush: 'Kleines Grün für Ecken.', u_d_flowers: 'Hebt die Laune ringsum.', u_d_flowerbed: 'Hebt die Laune ringsum.',
  u_d_rock: 'Uriger Fels für Stimmung.', u_d_rocks: 'Uriger Fels für Stimmung.', u_d_pond: 'Wasser-Kachel, spiegelt das Licht.', u_d_water: 'Wasser-Kachel, spiegelt das Licht.',
});
Object.assign(window.I18N.en, {
  u_cat_land: 'Landscape', u_cat_roads: 'Roads', u_cat_shops: 'Shops', u_cat_living: 'Housing', u_cat_deco: 'Decor',
  u_roadHint: 'Lay road – tap or drag', u_removeHint: 'Remove road – tap or drag', u_paintHint: 'Place – tap or drag',
  u_done: 'Done', u_perTile: 'per tile', u_free: 'free', u_rooms: 'Room for {n}', u_empty: 'Nothing to build here yet.',
  u_version: "Fogwick · stage 2",
  u_b_road_cobble: 'Cobblestone road', u_b_road_dirt: 'Dirt path', u_b_road_remove: 'Remove road',
  u_d_road_dirt: 'Cheaper, rustic path.', u_d_road_remove: 'Turns it back into grass.',
  u_b_pine: 'Fir tree', u_b_tree: 'Tree', u_b_bush: 'Bush', u_b_flowers: 'Flower bed', u_b_flowerbed: 'Flower bed', u_b_rock: 'Rock', u_b_rocks: 'Rocks', u_b_pond: 'Pond', u_b_water: 'Pond',
  u_d_pine: 'Nature makes the place nicer.', u_d_tree: 'Nature makes the place nicer.', u_d_bush: 'A little green for corners.', u_d_flowers: 'Lifts the mood nearby.', u_d_flowerbed: 'Lifts the mood nearby.',
  u_d_rock: 'Rugged rock for atmosphere.', u_d_rocks: 'Rugged rock for atmosphere.', u_d_pond: 'Water tile, reflects the light.', u_d_water: 'Water tile, reflects the light.',
});
// --- Agent WELT (0.2): neue Welt-Texte ---
Object.assign(I18N.de, {
  w_b_pine: 'Tanne', w_b_bush: 'Busch', w_b_flowers: 'Blumenbeet', w_b_rock: 'Felsen', w_b_pond: 'Teich',
  w_b_road_cobble: 'Pflaster', w_b_road_dirt: 'Feldweg', w_b_road_remove: 'Weg entfernen',
  w_d_pine: 'Landschaft. Etwas Ruf.', w_d_bush: 'Landschaft. Etwas Ruf.', w_d_flowers: 'Landschaft. Mehr Ruf.', w_d_rock: 'Landschaft. Etwas Ruf.', w_d_pond: 'Wasser-Kachel. Ziehen zum Malen.',
  w_d_road_remove: 'Weg oder Teich wieder zu Wiese machen. Gratis.',
  w_perTile: 'pro Kachel', w_rain: 'Es fängt an zu regnen …', w_paintHint: 'Tippen oder ziehen zum Bauen. Zwei Finger verschieben die Karte.',
  w_cat_land: 'Landschaft', w_cat_roads: 'Straßen', w_cat_shops: 'Geschäfte', w_cat_living: 'Wohnen', w_cat_deco: 'Deko',
});
Object.assign(I18N.en, {
  w_b_pine: 'Fir tree', w_b_bush: 'Bush', w_b_flowers: 'Flower bed', w_b_rock: 'Boulder', w_b_pond: 'Pond',
  w_b_road_cobble: 'Cobblestone', w_b_road_dirt: 'Dirt path', w_b_road_remove: 'Remove path',
  w_d_pine: 'Scenery. A little fame.', w_d_bush: 'Scenery. A little fame.', w_d_flowers: 'Scenery. More fame.', w_d_rock: 'Scenery. A little fame.', w_d_pond: 'Water tile. Drag to paint.',
  w_d_road_remove: 'Turn path or pond back into grass. Free.',
  w_perTile: 'per tile', w_rain: 'It starts to rain …', w_paintHint: 'Tap or drag to build. Two fingers move the map.',
  w_cat_land: 'Scenery', w_cat_roads: 'Roads', w_cat_shops: 'Shops', w_cat_living: 'Living', w_cat_deco: 'Decor',
});
