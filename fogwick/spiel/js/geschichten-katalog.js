// Fogwick – Versteckte Geschichten: Katalog (nur Daten). Etappe 1: Nr. 1 Bach, 3 Laterne, 13 Angler. // GESCH
// Konzept: Versteckte Geschichten Konzept.md (B1, B3, B13). Ablauf in geschichten.js, Bilder in geschichten-art.js, Texte in i18n-gesch.js.
// Felder: id · nr (Nummer im Konzept) · demo (läuft auch in der Demo, Entscheidung Haupt-Chat 23.12.: 1, 3, 4, 10, 12, 15)
//   wer: Rollen-Filter · fenster: Liste möglicher Zeitfenster [von, bis] in Stunden (erstes passendes, das nicht mit Schlaf/Schicht kollidiert)
//   bild: Denkblasen-Bildchen ab „Bekannter“ · bleibt: Person kommt nach der Lösung weiter (Nachleben am Ort)
(function (root) {
'use strict';
const hatT = (p, t) => (p.traits || []).includes(t), hatI = (p, i) => (p.interests || []).includes(i);
const KAT = [
  { id: 'bach', nr: 1, demo: 1, bild: 'boot', bleibt: 0,
    wer: p => (p.age || 0) >= 60 && (hatT(p, 'gewohnheitstier') || p.arch === 'landwirt' || p.arch === 'rentner'),
    fenster: [[17, 19], [15.5, 17.5], [19, 21], [10, 12]] },
  { id: 'laterne', nr: 3, demo: 1, bild: 'laterne', bleibt: 1,
    wer: p => (p.age || 0) >= 35 && (p.arch === 'beamter' || hatT(p, 'scharfe_augen')),
    fenster: [[21.5, 22]] },   // fest: um 21:40 flackert die Laterne
  { id: 'angler', nr: 13, demo: 0, bild: 'fisch', bleibt: 1,
    wer: p => (p.age || 0) >= 45 && hatI(p, 'angeln') && (p.arch === 'landwirt' || p.arch === 'arbeiter'),
    wer2: p => (p.age || 0) >= 45 && hatI(p, 'angeln'),   // Ersatz-Filter: Interesse „Angeln“ ist das Wichtige
    fenster: [[5, 7], [6, 8], [7, 9], [17, 19]] },
];
root.GESCHKAT = { KAT, ALLE: 18, byId: id => KAT.find(k => k.id === id) || null };
})(window);
