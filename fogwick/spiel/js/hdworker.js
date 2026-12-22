// Fogwick 1985 – Hintergrund-Thread für die feinen Nah-Modelle (js/nahdetail.js)   // TEMPO
// Lädt dieselben Bau-Dateien wie das Spiel (world-art.js + Zusätze) und rechnet WART.modelK hier, damit das Spielbild beim Hineinzoomen nicht hängt.
// Gleiche Funktionen, gleiche Eingaben → gleiches Ergebnis wie im Hauptprogramm. Antwort: das fertige Modell (Typed Arrays werden übergeben, nicht kopiert).
'use strict';
self.window = self;
self.document = { createElement: () => (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1) : { getContext: () => null }), hidden: true };
const q = (self.location && self.location.search) || '';
importScripts('world-art.js' + q, 'art-neu.js' + q, 'art-hd-a.js' + q, 'art-k2.js' + q, 'besonder-art.js' + q, 'art-hd-b.js' + q, 'art-hd-c.js' + q, 'art-hd-d.js' + q, 'flaechen-art.js' + q);
try { importScripts('art-dienste.js' + q); } catch (e) { /* REP: Bauhof/Handwerk/Dienstwagen auch im Bau-Thread (ohne Datei: wie bisher im Hauptprogramm) */ }
self.onmessage = ev => {
  const m = ev.data; let S = null, err = null;
  try { S = self.WART.modelK(m.k[0], m.k[1], m.k[2], m.K); } catch (e) { err = String(e && e.message || e); S = null; }
  if (!S) { self.postMessage({ id: m.id, S: null, err: err || 'null' }); return; }
  const tr = [], out = {}; for (const k in S) { const v = S[k]; if (typeof v === 'function') continue; out[k] = v; if (v && v.buffer instanceof ArrayBuffer && ArrayBuffer.isView(v) && !tr.includes(v.buffer)) tr.push(v.buffer); }
  try { self.postMessage({ id: m.id, S: out }, tr); } catch (e) { self.postMessage({ id: m.id, S: null, err: 'clone: ' + e.message }); }
};
