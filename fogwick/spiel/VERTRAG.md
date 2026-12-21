# Monster-Kurort 0.2 – Schnittstellen (gemeinsamer Vertrag beider Agenten)

Projektordner: /home/claude/ms2 (Kopie von 0.1). Vorlage für den Grafikstil: /home/claude/probe/index.html (Licht pro Pixel, Schatten, Nebel, Pfützen, Regen, Bloom).

## Wer darf was ändern
- Agent WELT: js/game.js (Logik + neue Darstellung, gern aufteilen in js/sim.js, js/render.js, js/world-art.js), index.html (nur Canvas/Script-Reihenfolge, NICHT die Menü-Teile), js/i18n.js nur Schlüssel ANHÄNGEN mit Präfix w_.
- Agent FIGUREN+MENÜ: js/chars.js (neu), js/ui.js, Menü-CSS/HTML in index.html nur innerhalb der Blöcke <!--MENU-START--> … <!--MENU-END--> (WELT legt diese Marker an; bis dahin eigene Teile in js/ui.js per JS erzeugen), js/i18n.js nur Schlüssel ANHÄNGEN mit Präfix u_.
- Keiner löscht oder überschreibt Dateien des anderen.

## Isometrie
- Raster bleibt wie in 0.1 (MW=44, MH=30 Kacheln, Logik in Kachel-Koordinaten).
- Darstellung isometrisch (Raute 32×16 px, 2:1), wie Dungeon Village 2: Kachel (tx,ty) → Bildschirm sx = (tx - ty) * 16, sy = (tx + ty) * 8 (plus Kamera).
- Figuren-Position in der Logik bleibt in Welt-Pixeln (Kachel*16), WELT rechnet sie in Iso um.

## Figuren (chars.js liefert, render.js zeichnet + beleuchtet)
window.CHARS = {
  types: ['slime','ghost','shroom','skel','knight','archer','mage','boss'],
  frames: 4,
  // dir: 0 = nach unten-rechts (SE), 1 = unten-links (SW), 2 = oben-rechts (NE), 3 = oben-links (NW)
  get(type, frame, dir) -> { w, h, ax, ay,          // Größe + Fußpunkt (Anker) im Bild
                             alb: Float32Array(w*h*3), // Grundfarbe linear 0..1
                             nrm: Float32Array(w*h*3), // Normale (x rechts, y zum Betrachter/unten, z oben), Länge 1
                             emi: Float32Array(w*h*3), // Eigenleuchten linear (0 = keins)
                             a:   Float32Array(w*h),   // Deckkraft 0..1 (0 = leer, Geist teils durchsichtig)
                             spec: Float32Array(w*h) } // Glanz 0..1
  icon(type) -> HTMLCanvasElement  // fertig beleuchtetes kleines Bild für Menü/Info (ca. 32×32)
}
Alle Bilder beim Laden einmal erzeugen und zwischenspeichern (kein Neuberechnen pro Bild).

## Spiel-Schnittstelle für das Menü (WELT stellt bereit, MENÜ benutzt)
- G.CATS = [{ id:'land', items:[...] }, { id:'roads', ... }, { id:'shops', ... }, { id:'living', ... }, { id:'deco', ... }]
  Kategorien: land = Landschaft (Tanne, Busch, Blumenbeet, Felsen, Teich-Kachel), roads = Straßen (Pflaster, Feldweg, Straße entfernen),
  shops = Geschäfte (Buffet, Schlammbad, Sauna, Kampfplatz, Krallen-Schmiede), living = Wohnen (Gruft-Zimmer), deco = Deko (Kürbisbeet, Laterne, Grabstein, Nebelmaschine).
- G.BDEF[id] = { w,h,cost,price?,up?,appeal,unlock,cat, ... } (wie 0.1, plus neue Einträge für Landschaft; Straßen: id 'road_cobble','road_dirt','road_remove' mit cost pro Kachel)
- G.setTool(id)   // Bauwerkzeug wählen (Gebäude, Landschaft oder Straße); null = aus
- G.tool          // aktuelles Werkzeug oder null
- G.confirmGhost(), G.canGhost(), G.setGhost(null) wie 0.1 (Straßen: Antippen/Ziehen setzt Kacheln direkt, ohne Bestätigen)
- G.thumb(id) -> HTMLCanvasElement  // beleuchtetes Vorschaubild des Gebäudes/der Kachel im neuen Stil
- Alles andere aus 0.1 (G.S, upgrade, demolish, bounty, setSpeed, zoom, focus, GOALS, STARS, RING_COST …) bleibt erhalten.

## Testen (beide)
- Chrome: /usr/bin/google-chrome, Playwright (Python) ist installiert. Beispiel-Skripte: /home/claude/test/play.py, bot.py, touch.py (Port 8765 = 0.1; für 0.2 eigenen Port nehmen: WELT 8771, FIGUREN 8772, z. B. `python3 -m http.server 8771` im Ordner /home/claude/ms2).
- Handy-Größe testen: 844×390 quer und 390×844 hoch, device_scale_factor 2, has_touch.
- Keine Fehler in der Konsole.
