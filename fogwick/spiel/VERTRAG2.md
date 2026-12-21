# Nebeltal '85 – Etappe 2 · Vertrag zwischen Agent STADT (Logik) und Agent KUNST (Grafik + Oberfläche)

Projektordner: /home/claude/ms3 (Kopie von 0.2, die Marcel gefällt: Grafikstil + Baumenü bleiben die Basis).
Planungsunterlagen (lesen!): /home/claude/konzept/ → Konzept Nebeltal 85.md, Gebaeude und Ereignisse.md, Story Nebeltal.md, Charakter-System.md (+ leute-beispiele.json, proto/).

## Ziel Etappe 2 (spielbar am Handy)
Aus dem Monster-Kurort wird Nebeltal '85: 80er-Kleinstadt im Tal (Fantasie-Ort, DE/EN), Stufe Dorf → Markt. Erste ~20 Gebäude (siehe Liste unten), Einwohner aus dem Charakter-System (Start ~30–60 Leute, wächst über Zuzügler), Wirtschaft mit Steuern + Monatsbilanz, Nachbar-Wirkung (Lärm/Abgas/Anziehung), Ansehen + Zuzügler-Warteschlange + „Herz des Tals“ (Nebel lichtet sich), langsames Tempo mit Kalender, Story Kapitel 1 mit Bürgermeisterin Rosi in Questfenstern, Gefühlsblasen bei Gesprächen, Akte zum Antippen mit Verfolgen-Knopf. Spuk nur als 1 kleines Event (Geist Wilma kann erscheinen), Rest später. Fahrzeuge erst Etappe 3/4 (nur Fußgänger jetzt; Straßen aber schon zweispurig mit Gehsteig vorbereiten).

## Erste Gebäude (Stufe 0–1)
Wohnen: Wohnwagen, Holzhütte, Bungalow, Reihenhaus · Land: Kleiner Hof, Feld (ziehbar), Hühnerhof · Läden: Kiosk, Gemischtwaren, Bäckerei, Videothek · Essen: Imbissbude, Café, Wirtshaus · Freizeit: Spielhalle, Minigolf · Dienste: Tankstelle (noch ohne Autos: Werbefläche), Waschsalon · Öffentlich: Rathaus (Start, fest), Park, Friedhof, Polizei · Industrie: Sägewerk · Großmarkt (für Essens-Kette) · Landmaschinen-Händler. Werte aus „Gebaeude und Ereignisse.md“.

## Dateien und Zuständigkeit
- STADT: js/sim.js (Logik, Wirtschaft, Leute-Engine aus dem Prototyp übernommen), js/people.js (neu, Personen-Engine), js/story.js (neu, Quests/Dialoge-Daten Kapitel 1), js/render.js (nur Einbindung neuer Objekte/Figuren, Blasen-Anzeige), index.html Script-Reihenfolge, i18n Schlüssel mit Präfix s_.
- KUNST: js/world-art.js (alle Gebäude neu im 80er-Stil, Straßen zweispurig mit Gehsteig + Zebrastreifen-Kachel), js/people-art.js (neu, Figuren aus Ebenen), js/ui.js + Menü-/Dialog-CSS/HTML zwischen <!--MENU-START--> … <!--MENU-END-->, Schrift-Dateien in font/, i18n Schlüssel mit Präfix k_.
- js/chars.js (Monster) bleibt für Spuk-Events erhalten.

## Schnittstellen
### KUNST liefert
- ART2.building(id, variant) → { img-Daten wie bisher in world-art (G-Buffer: Farbe, Normale, Höhe, Glanz, Eigenleuchten), w, h, door:[dx,dy], lights:[…], smoke:[…], sign:{…} } – für jedes Gebäude der Liste, 3–4 Farbvarianten (variant 0..3).
- ART2.road(kind, mask) für 'dirt','street' (zweispurig + Gehsteig), 'crossing' (Zebrastreifen); mask = Nachbarn (4 Bit) für saubere Kreuzungen/T-Stücke/Kurven.
- PEOPLEART.make(look) → Figur (Format wie CHARS.get: w,h,ax,ay,alb,nrm,emi,a,spec je Bild; 4 Richtungen × 4 Laufbilder + 'idle' + 'talk'), look = { body, skin, hair:{style,color}, face, top, bottom, shoes, jacket?, head?, glasses?, sunglasses?, accessory? } – Ebenen werden beim Erzeugen zusammengesetzt und zwischengespeichert (nach look-Schlüssel).
- PEOPLEART.portrait(look) → Canvas ~48×48 für Akte und Dialogfenster.
- PEOPLEART.parts → Liste aller verfügbaren Teile (für den Merkmal-Baukasten der Logik).
- UI: ui.dialog({ who, portraitLook, lines:[…], mood, choices? }) → Questfenster wie Dungeon Village, Schreibmaschinen-Text, passende 80er-Pixelschrift (Umlaute prüfen!), antippen = weiter; ui.file(person) → Akte; ui.bubble-Bilder (herz, lachen, nett, naja, genervt, streit, verknallt, angst, idee) als kleine Pixel-Symbole (BUBBLES[id] → Canvas).
- Baumenü bleibt im Stil von 0.2, Kategorien neu: Wohnen, Land, Läden, Essen, Freizeit, Dienste, Öffentlich, Industrie, Straßen, Landschaft, Deko – Kategorien mit vielen Einträgen bekommen Unter-Reiter.
### STADT liefert
- G.CATS/BDEF für alle Gebäude (cat, sub, Werte), G.people (Liste), G.person(id), G.follow(id), G.setTax(kind, wert), G.ledgerMonth, G.ansehen, G.herz, G.queue (Zuzügler), G.acceptImmigrant(id, homeId), Ereignis-Hook G.on('dialog'|'bubble'|'event', fn).
- Personen tragen look-Objekt (Merkmal-Baukasten mit Einzigartigkeits-Prüfung, Anteile ~30 % Kopfbedeckung/Brille, Sonnenbrille draußen bei Sonne ~30 %).

## Regeln (Marcel)
- Keine Platzhalter: alles sofort fertig und schön pixelgezeichnet (Niveau Geist in 0.2). Jedes Gebäude unverwechselbar (eigene Silhouette + Erkennungszeichen), Gesimse/Details/Altbau neben 80er-Neubau, einheitliche Palette (Pastell, Neon nachts).
- Größenverhältnisse stimmen (Kiosk 1×1 … Bahnhof 6×2).
- Alles DE/EN, Fantasie-Ort, keine echten Länder/Marken.
- Ton warm und liebevoll wie Harvest Moon.

## Testen
Chrome /usr/bin/google-chrome + Playwright (Python). Ports: STADT 8781, KUNST 8782 (python3 -m http.server im Ordner /home/claude/ms3). Handy 844×390 und 390×844, device_scale_factor 2, has_touch. Keine Konsolenfehler. Screenshots in voller Größe + Nahaufnahme selbst prüfen.
