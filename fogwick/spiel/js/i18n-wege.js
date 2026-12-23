// Fogwick – Texte „Straßen frei bauen“ (E1–E3, 22.12.2026), Deutsch + US-Englisch (Glossar Text-Lektorat EN). // WEG
// Lädt nach den anderen i18n-Dateien; überschreibt nur die Baumenü-Beschreibungen der Wege.
(() => {
const DE = {
  w_bau_weg: 'Bauen · {g}\u00a0G + Weg {w}\u00a0G', w_bau_warten: 'Bauen (wartet auf Weg) · {g}\u00a0G',
  w_offen: '{b} hat jetzt einen Weg – es geht los!', w_wartet: 'NO ROAD YET – {b} wartet auf einen Weg.',
  w_bi_warten: 'Wartet auf einen Weg: Bau eine Straße oder einen Feldweg bis an den Eingang.', w_bi_kein: 'Kein Weg zum Haus – die Leute ärgern sich ein wenig.',
  w_h_baeume: 'fällt {n} Bäume', w_h_baum1: 'fällt 1 Baum', w_h_kreuz: 'neue Kreuzung', w_h_haeuser: 'verbindet {n} Häuser', w_h_haus1: 'verbindet 1 Haus', w_h_bruecke: '{n} Felder Brücke', w_h_steg: '{n} Felder Steg',
  w_h_start: 'Startpunkt antippen', w_h_zieh: 'Gelben Punkt ziehen oder Endpunkt tippen · Knick antippen = andersherum', w_h_rot: 'Rot = geht hier nicht',
  w_kz: 'Kreuzung', w_kz_t: 'Einmündung', w_kz_lv0: 'Haltelinien', w_kz_lv1: 'Stoppschild', w_kz_lv2: 'Vorfahrt + Zebrastreifen', w_kz_lv3: 'Ampel', w_kz_lv4: 'Ampel mit WALK-Signal',
  w_kz_stufe: 'Stufe {n} · {s}', w_kz_autos: '{n} Autos gestern · {f} Fußgänger', w_kz_wachs: 'Wächst von selbst mit dem Verkehr.',
  w_finder: 'Wartet auf Weg ({n})',
  s_d_road_dirt: 'Zufahrt zum Haus. Billig, kein Unterhalt – wird nie zur Kreuzung.', s_d_road_street: 'Zwei Spuren mit Gehsteig. Hier fahren Autos – wo Straßen sich treffen, entsteht eine Kreuzung.',
  s_d_road_remove: 'Macht wieder Wiese daraus (Brücken wieder Wasser).',
};
const EN = {
  w_bau_weg: 'Build · {g}\u00a0G + road {w}\u00a0G', w_bau_warten: 'Build (waits for a road) · {g}\u00a0G',
  w_offen: '{b} has a road now – it’s open!', w_wartet: 'NO ROAD YET – {b} is waiting for a road.',
  w_bi_warten: 'Waiting for a road: build a street or a dirt path up to the entrance.', w_bi_kein: 'No road to the house – folks are a little annoyed.',
  w_h_baeume: 'clears {n} trees', w_h_baum1: 'clears 1 tree', w_h_kreuz: 'new intersection', w_h_haeuser: 'connects {n} houses', w_h_haus1: 'connects 1 house', w_h_bruecke: '{n} tiles of bridge', w_h_steg: '{n} tiles of boardwalk',
  w_h_start: 'Tap the starting point', w_h_zieh: 'Drag the yellow dot or tap the end point · tap the bend to flip it', w_h_rot: 'Red = not possible here',
  w_kz: 'Intersection', w_kz_t: 'T-junction', w_kz_lv0: 'Stop lines', w_kz_lv1: 'Stop sign', w_kz_lv2: 'Yield sign + crosswalk', w_kz_lv3: 'Traffic light', w_kz_lv4: 'Traffic light with WALK signal',
  w_kz_stufe: 'Level {n} · {s}', w_kz_autos: '{n} cars yesterday · {f} pedestrians', w_kz_wachs: 'Grows on its own with the traffic.',
  w_finder: 'Waiting for a road ({n})',
  s_d_road_dirt: 'Driveway to a house. Cheap, no upkeep – never becomes an intersection.', s_d_road_street: 'Two lanes with a sidewalk. Cars drive here – where streets meet, an intersection forms.',
  s_d_road_remove: 'Turns it back into grass (bridges back into water).', s_b_road_remove: 'Remove road',
};
try { Object.assign(window.I18N.de, DE); Object.assign(window.I18N.en, EN); } catch (e) { /* ohne I18N: Schlüssel bleiben sichtbar */ }
})();
// WEGKARTE: Weg-Karte beim Antippen – echter Typ im Titel, „… entfernen“ / „… bauen“ (22.12.2026)
(() => {
const DE = { w_tk_strasse: 'Straße', w_tk_feldweg: 'Feldweg', w_tk_zebra: 'Zebrastreifen', w_tk_bruecke: 'Brücke', w_tk_steg: 'Steg', w_tk_kz: 'Kreuzung', w_tk_tkz: 'Einmündung', w_tk_ampel: 'Ampelkreuzung',
  w_tkw_strasse: 'Straße entfernen', w_tkw_feldweg: 'Feldweg entfernen', w_tkw_zebra: 'Zebrastreifen entfernen', w_tkw_bruecke: 'Brücke entfernen', w_tkw_steg: 'Steg entfernen', w_tkw_kz: 'Kreuzung entfernen', w_tkw_tkz: 'Einmündung entfernen', w_tkw_ampel: 'Kreuzung entfernen',
  w_tkb_road_street: 'Straße bauen', w_tkb_road_dirt: 'Feldweg bauen', w_tkb_road_cross: 'Zebrastreifen bauen' };
const EN = { w_tk_strasse: 'Street', w_tk_feldweg: 'Dirt path', w_tk_zebra: 'Crosswalk', w_tk_bruecke: 'Bridge', w_tk_steg: 'Boardwalk', w_tk_kz: 'Intersection', w_tk_tkz: 'T-junction', w_tk_ampel: 'Stoplight intersection',
  w_tkw_strasse: 'Remove street', w_tkw_feldweg: 'Remove dirt path', w_tkw_zebra: 'Remove crosswalk', w_tkw_bruecke: 'Remove bridge', w_tkw_steg: 'Remove boardwalk', w_tkw_kz: 'Remove intersection', w_tkw_tkz: 'Remove T-junction', w_tkw_ampel: 'Remove intersection',
  w_tkb_road_street: 'Build street', w_tkb_road_dirt: 'Build dirt path', w_tkb_road_cross: 'Build crosswalk' };
try { Object.assign(window.I18N.de, DE); Object.assign(window.I18N.en, EN); } catch (e) { /* ohne I18N: alte Texte */ }
})();
