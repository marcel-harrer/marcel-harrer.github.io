// Fogwick 1985 – Hintergrund-Thread für die feinen Nah-Modelle (js/nahdetail.js)   // TEMPO
// Lädt dieselben Bau-Dateien wie das Spiel (world-art.js + Zusätze) und rechnet WART.modelK hier, damit das Spielbild beim Hineinzoomen nicht hängt.
// Gleiche Funktionen, gleiche Eingaben → gleiches Ergebnis wie im Hauptprogramm. Antwort: das fertige Modell (Typed Arrays werden übergeben, nicht kopiert).
'use strict';
self.window = self;
self.document = { createElement: () => (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1) : { getContext: () => null }), hidden: true };
const q = (self.location && self.location.search) || '';
// ZOOMSCHARF: eigener Figuren-Thread (?figw=1) – lädt nur people-art.js und rechnet feine Figuren (PEOPLEART.hires) samt Licht-Vorbereitung (wie compactFig in nahdetail.js).
if (/[?&]figw=1/.test(q)) {
  const q2 = q.replace(/[?&]figw=1/, '').replace(/^&/, '?'); importScripts('people-art.js' + q2);
  try { importScripts('aktivitaet-art.js' + q2); importScripts('eigenes-leben-art.js' + q2); importScripts('kraft34.js' + q2); /* 34-KRAFT: Spielzeug des Jahres */ } catch (e) { /* 31-HDFIG: ohne Datei nur Figuren ohne Requisite */ }
  const SQ = Math.SQRT1_2, enc = v => v <= 0 ? 0 : v >= 1 ? 255 : Math.round(Math.sqrt(v) * 255);
  self.onmessage = ev => { const m = ev.data, f = m.fig, SUN = m.sun; let S = null;
    if (f.akt && f.look) Object.defineProperty(f.look, '__akt', { value: f.akt, enumerable: false });   // 31-HDFIG: Freizeit-Requisite (Angel, Rad, Zeitung …) – geht beim Übergeben verloren, daher eigenes Feld
    try { S = self.PEOPLEART.hires(f.look, f.anim, f.dir, f.frame, f.K); } catch (e) { self.postMessage({ id: m.id, S: null, err: String(e && e.message || e) }); return; }
    const n = S.w * S.h, rgb = new Uint32Array(n), sh = new Uint16Array(n); let emi = null;
    for (let k = 0; k < n; k++) { const a = S.a[k]; if (a <= 0.02) continue; const k3 = k * 3, nx = S.nrm[k3], ny = S.nrm[k3 + 1], nz = S.nrm[k3 + 2], wx = (nx + ny) * SQ, wy = (ny - nx) * SQ, nl = wx * SUN[0] + wy * SUN[1] + nz * SUN[2];
      rgb[k] = ((Math.min(255, Math.round(a * 255)) << 24) | (enc(S.alb[k3 + 2]) << 16) | (enc(S.alb[k3 + 1]) << 8) | enc(S.alb[k3])) >>> 0;
      sh[k] = Math.min(255, Math.round(Math.max(0, (nl + 0.3) / 1.3) * 255)) | (Math.min(255, Math.round((0.62 + 0.38 * Math.max(0, nz)) * 255)) << 8);
      const e0 = S.emi[k3], e1 = S.emi[k3 + 1], e2 = S.emi[k3 + 2]; if (e0 > 0.004 || e1 > 0.004 || e2 > 0.004) { if (!emi) emi = new Uint32Array(n); emi[k] = (Math.min(255, e2 * 48) << 16) | (Math.min(255, e1 * 48) << 8) | Math.min(255, e0 * 48); } }
    const out = { w: S.w, h: S.h, ax: S.ax, ay: S.ay, rgb, sh, emi }, tr = [rgb.buffer, sh.buffer]; if (emi) tr.push(emi.buffer);
    self.postMessage({ id: m.id, S: out }, tr); };
} else {
importScripts('world-art.js' + q, 'art-natur73.js' + q /* 73-NATUR */, 'art-neu.js' + q, 'art-hd-a.js' + q, 'art-k2.js' + q, 'besonder-art.js' + q, 'art-hd-b.js' + q, 'art-hd-c.js' + q, 'art-hd-d.js' + q, 'flaechen-art.js' + q);
try { importScripts('art-fein73.js' + q); } catch (e) { /* 73-FEIN: Postamt auch im Bau-Thread */ }
try { importScripts('art-fein73b.js' + q); } catch (e) { /* 73-FEIN Paket 1: Apotheke, Pizzeria, Villa, Tierarzt, Blumenladen */ }
try { importScripts('art-fein73c.js' + q); } catch (e) { /* 73-FEIN Paket 2: Platten, Computer, Comics, Friseur, Bücherei */ }
try { importScripts('art-strassen.js' + q); } catch (e) { /* WEG: Schilder, Ampeln, Brücken, Autos auch im Bau-Thread */ }
try { importScripts('art-wege32.js' + q); } catch (e) { /* 32-WEG: Allee-Bäumchen, Promenaden-Laterne auch im Bau-Thread */ }
try { importScripts('art-zugang49.js' + q); } catch (e) { /* 49-FIRMA: Trittsteine zum Eingang */ }
try { importScripts('art-stadtleben2.js' + q); } catch (e) { /* STADTLEBEN2: Fahrzeuge/Tiere/Requisiten (fein) auch im Bau-Thread */ }
try { importScripts('art-mass47.js' + q); } catch (e) { /* 47-MASS: Straßenautos im Größen-Maß auch im Bau-Thread */ }
try { importScripts('art-sport.js' + q); } catch (e) { /* SPORT: Sportgelände-Teile auch im Bau-Thread */ }
try { importScripts('art-nachbar.js' + q); } catch (e) { /* NA26: Talbaum, Laternen-Girlande */ }
try { importScripts('art-campus.js' + q); } catch (e) { /* 29-SCHULE: Hauptschule, College-Gelände, Halls auch im Bau-Thread */ }
try { importScripts('art-dienste.js' + q); } catch (e) { /* REP: Bauhof/Handwerk/Dienstwagen auch im Bau-Thread (ohne Datei: wie bisher im Hauptprogramm) */ }
try { importScripts('winter-dienst.js' + q); } catch (e) { /* 32-WINTER: Schneepflug/Streuwagen (fein) auch im Bau-Thread */ }
try { importScripts('art-neu32.js' + q); } catch (e) { /* 32-NEU: Getränkemarkt, Brauerei, Gärtnerei, Imkerei auch im Bau-Thread */ }
try { importScripts('art-fein73d.js' + q); } catch (e) { /* 73-FEIN Paket 3: Gemeindesaal, Hofstand, Spritzenhaus, Waschanlage, Diner, Motel, Getränkemarkt (nach art-neu32.js) */ }
try { importScripts('art-gross32.js' + q); } catch (e) { /* 32-GROSS: Getreidespeicher, Kaufhaus, Theater auch im Bau-Thread */ }
try { importScripts('art-gross32b.js' + q); } catch (e) { /* 32-GROSS: Spielzeugfabrik, Viehmarkt, Fernsehsender, Jahrmarkt auch im Bau-Thread */ }
try { importScripts('art-gross32c.js' + q); } catch (e) { /* 32-GROSS3: Abfüllwerk, Wildpark, Wasserkraftwerk auch im Bau-Thread */ }
try { importScripts('art-neu32c.js' + q); } catch (e) { /* 32-NEU: Landhandel, Süßwaren, Modeladen, Spielwaren auch im Bau-Thread */ }
try { importScripts('art-fein73e.js' + q); } catch (e) { /* 73-FEIN Paket 4: Landhandel, Foto, Jugendtreff, Disco, Skatepark, BMX, Freibad, Sportplatz (nach art-neu32c.js) */ }
try { importScripts('art-k3.js' + q, 'art-k3b.js' + q); } catch (e) { /* K3-P3: Kapitel-3-Gebäude und -Orte auch im Bau-Thread (Demo ohne Datei: nichts) */ }
try { importScripts('art-fein73f.js' + q); } catch (e) { /* 73-FEIN Paket 5: Arzt, Schreinerei, Werkstatt, Videothek, Modeladen, Möbelhaus, Rollschuhhalle, Taxi (nach art-neu32c.js) */ }
try { importScripts('boote.js' + q); } catch (e) { /* 29-BOOTE: Boot-Modelle (fein) auch im Bau-Thread */ }
try { importScripts('freiziel.js' + q); } catch (e) { /* 33-ZIEL: Wimpelkette, City-Fahne (fein) auch im Bau-Thread */ }
for (const f of ['art-moment.js', 'fest-art.js', 'platz-art.js', 'art-hexe.js', 'art-k3c.js', 'reparatur-art.js']) { try { importScripts(f + q); } catch (e) { /* 46-HD, 73-NATUR: Ortsschild, Fest- und Platz-Teile, Hexenhaus, Schäden – kannte der Bau-Thread nicht, sie blieben darum im HD-Bild grob. viertel-art.js NICHT: Namen liegen nur im Hauptprogramm */ } }
self.onmessage = ev => {
  const m = ev.data; let S = null, err = null;
  if (m.volk) { const v = m.volk; let z = null; try { z = self.SPART.zelleRechnen(v.id, v.vb0, v.vb1, v.rot, 1, v.nacht); } catch (e) { err = String(e && e.message || e); }   // NA26: Ränge-Füllbild (Zelle) fertig gerechnet
    if (!z) { self.postMessage({ id: m.id, S: null, err: err || 'null' }); return; } try { self.postMessage({ id: m.id, S: z }, [z.px.buffer]); } catch (e) { self.postMessage({ id: m.id, S: null, err: 'clone: ' + e.message }); } return; }
  try { S = self.WART.modelK(m.k[0], m.k[1], m.k[2], m.K); } catch (e) { err = String(e && e.message || e); S = null; }
  if (!S) { self.postMessage({ id: m.id, S: null, err: err || 'null' }); return; }
  if (m.kp) {   // 34-FEIN: gleich verpacken wie compact() in nahdetail.js (Hauptprogramm hängt nicht)
    const enc = v => v <= 0 ? 0 : v >= 1 ? 255 : Math.round(Math.sqrt(v) * 255), SUN = m.kp.sun, ESC = m.kp.esc, n = S.w * S.h, rgb = new Uint32Array(n), dep = new Float32Array(n), sh = new Uint16Array(n); let emi = null;
    for (let k = 0; k < n; k++) { const d = S.dep[k]; if (d < -1e8) { dep[k] = -1e9; continue; } const k3 = k * 3; dep[k] = d; rgb[k] = (0xff000000 | (enc(S.alb[k3 + 2]) << 16) | (enc(S.alb[k3 + 1]) << 8) | enc(S.alb[k3])) >>> 0;
      const e0 = S.emi[k3], e1 = S.emi[k3 + 1], e2 = S.emi[k3 + 2]; if (e0 > 0 || e1 > 0 || e2 > 0) { if (!emi) emi = new Uint32Array(n); emi[k] = (Math.min(255, e2 * ESC) << 16) | (Math.min(255, e1 * ESC) << 8) | Math.min(255, e0 * ESC); }
      const nz = S.nrm[k3 + 2], nl = Math.max(0, S.nrm[k3] * SUN[0] + S.nrm[k3 + 1] * SUN[1] + nz * SUN[2]), sk = 0.55 + 0.45 * nz; sh[k] = Math.min(255, Math.round(nl * 255)) | (Math.max(0, Math.min(255, Math.round(sk * 255))) << 8); }
    const o = { kp: 1, w: S.w, h: S.h, ax: S.ax, ay: S.ay, rgb, dep, sh, emi }, t = [rgb.buffer, dep.buffer, sh.buffer]; if (emi) t.push(emi.buffer); self.postMessage({ id: m.id, S: o }, t); return; }
  const tr = [], out = {}; for (const k in S) { const v = S[k]; if (typeof v === 'function') continue; out[k] = v; if (v && v.buffer instanceof ArrayBuffer && ArrayBuffer.isView(v) && !tr.includes(v.buffer)) tr.push(v.buffer); }
  try { self.postMessage({ id: m.id, S: out }, tr); } catch (e) { self.postMessage({ id: m.id, S: null, err: 'clone: ' + e.message }); }
};
}   // ZOOMSCHARF: Ende Bau-Thread
