// Fogwick 1985 – Töne für die großen Momente (js/ton-moment.js): Hammer (3 Höhen), Aufsetzen, Plopp, Staub-Puff, Glanz, Album-Blättern,
// Kamera-Verschluss, Ortsschild-Fanfare. Alles wird einmal mit Web Audio errechnet (keine Dateien, keine Ladezeit, kein Netz) und liegt danach
// als fertiger Klang-Puffer bereit. Gespielt wird über den Ton-Kontext des Spiels (SND aus audio.js: gleiche Lautstärke-Regler, Stumm-Schalter,
// iPhone-Freischaltung); ohne SND (Vorschau-Seite) über einen eigenen Kontext.
// Schnittstelle: TONMOMENT.spiel(name, { x, y, hoch, laut }) · x, y = Ort in Welt-Punkten (leiser am Bildrand, links/rechts verteilt).
(() => {
'use strict';
const TAU = Math.PI * 2;
let AC = null, OUT = null, own = false, BUF = {}, built = false, building = false;
const last = {}, GAP = { hammer: 300, setzen: 120, plopp: 90, staub: 160, glanz: 250, klapper: 250, blatt: 140, verschluss: 400, fanfare: 3000, klick: 60 };   // ms; Hammer: höchstens einer je 0,3 s über alle Baustellen
const LAUT = { hammer: 0.5, setzen: 0.6, plopp: 0.5, staub: 0.42, glanz: 0.4, klapper: 0.42, blatt: 0.5, verschluss: 0.5, fanfare: 0.42 };

// ---------- Klang-Rezepte: f(t, i, sr, st) → Wert; st = kleiner Speicher für Filter ----------
let seed = 12345; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const env = (t, a, d) => t < 0 ? 0 : t < a ? t / a : Math.exp(-(t - a) / d);
const tief = (st, k, x, a) => (st[k] = (st[k] || 0) + ((x - (st[k] || 0)) * a));      // einfacher Tiefpass
function hammer(f) { return { len: 0.22, fn: (t, st) => { const n = tief(st, 'n', rnd(), 0.35); return Math.sin(TAU * f * t) * env(t, 0.001, 0.032) * 0.75 + Math.sin(TAU * f * 2.76 * t) * env(t, 0.001, 0.014) * 0.3 + n * env(t, 0.0005, 0.009) * 0.7 + Math.sin(TAU * f * 0.5 * t) * env(t, 0.002, 0.05) * 0.25; } }; }
const KD = [0, 0.06, 0.11, 0.19, 0.3], KF = [520, 430, 610, 380, 470];
const GF = [1568, 2093, 2637, 3136], GD = [0, 0.05, 0.1, 0.16], FF = [392, 523.25, 659.25, 783.99], FD = [0, 0.17, 0.34, 0.52], FL = [0.16, 0.16, 0.16, 1.1];
const REZ = {
  hammer0: hammer(410), hammer1: hammer(470), hammer2: hammer(530),
  klapper: { len: 0.42, fn: (t, st) => { let v = 0; for (let i = 0; i < 5; i++) { const u = t - KD[i]; if (u < 0) continue; v += (Math.sin(TAU * KF[i] * u) * env(u, 0.001, 0.022) * 0.6 + Math.sin(TAU * KF[i] * 2.4 * u) * env(u, 0.001, 0.01) * 0.25) * (1 - i * 0.12); } return v + tief(st, 'n', rnd(), 0.3) * env(t, 0.001, 0.05) * 0.25; } },   // Bretter poltern zu Boden
  setzen: { len: 0.32, fn: (t, st) => { const f = 55 + 45 * Math.exp(-t / 0.03); st.p = (st.p || 0) + TAU * f / st.sr; return Math.sin(st.p) * env(t, 0.002, 0.085) * 0.95 + tief(st, 'n', rnd(), 0.08) * env(t, 0.001, 0.05) * 0.9; } },
  plopp: { len: 0.16, fn: (t, st) => { const f = 300 + 380 * Math.min(1, t / 0.05); st.p = (st.p || 0) + TAU * f / st.sr; return Math.sin(st.p) * env(t, 0.003, 0.04) * 0.8; } },
  staub: { len: 0.5, fn: (t, st) => { const a = 0.22 * Math.exp(-t / 0.16) + 0.02; return tief(st, 'b', tief(st, 'a', rnd(), a), a) * (t < 0.03 ? t / 0.03 : Math.exp(-(t - 0.03) / 0.14)) * 2.6; } },
  glanz: { len: 0.9, fn: t => { let s = 0; for (let i = 0; i < 4; i++) { const f = GF[i], u = t - GD[i]; if (u < 0) continue; s += (Math.sin(TAU * f * u) + (u < 0.4 ? 0.3 * Math.sin(TAU * f * 2.01 * u) * Math.exp(-u / 0.08) : 0)) * env(u, 0.004, 0.2) * 0.26; } return s; } },
  blatt: { len: 0.34, fn: (t, st) => { const n = rnd(), k = 0.1 + 0.26 * (t / 0.3), band = tief(st, 'o', n, clampK(k)) - tief(st, 'l', n, 0.02), sw = Math.sin(Math.PI * Math.min(1, t / 0.24)) ** 2; return band * sw * 2.2 + (t > 0.25 ? tief(st, 'c', rnd(), 0.3) * env(t - 0.25, 0.001, 0.014) * 0.9 : 0); } },   // Papier: weiches Rauschen, das heller wird, am Ende ein kleines Aufsetzen
  verschluss: { len: 0.2, fn: (t, st) => { const c = u => u < 0 ? 0 : (tief(st, 'n', rnd(), 0.6) * env(u, 0.0004, 0.006) + Math.sin(TAU * 1900 * u) * env(u, 0.0004, 0.004) * 0.5); return c(t) * 0.9 + c(t - 0.07) * 0.7 + (t > 0.008 && t < 0.07 ? tief(st, 'm', rnd(), 0.12) * 0.12 : 0); } },
  // kleine warme Blech-Fanfare: G–C–E–G, der letzte Ton klingt aus, darunter eine Quinte als Fundament
  fanfare: { len: 1.9, fn: (t, st) => { let s = 0;
    for (let i = 0; i < 4; i++) { const f = FF[i], L = FL[i], u = t - FD[i]; if (u < 0 || u > L + 0.25) continue; const vib = 1 + 0.004 * Math.sin(TAU * 5.2 * u) * Math.min(1, u / 0.3), a = (u < 0.025 ? u / 0.025 : 1) * (u > L ? Math.exp(-(u - L) / 0.09) : 1) * (L > 0.5 ? Math.exp(-u / 0.75) : 1), br = 0.55 + 0.45 * Math.exp(-u / 0.12);
      let v = 0; for (let h = 1; h <= 6; h++) v += Math.sin(TAU * f * h * vib * u) / h * (h === 1 ? 1 : br * (h & 1 ? 0.8 : 0.55)); s += v * a * 0.2; }
    if (t > 0.52) { const u = t - 0.52; s += (Math.sin(TAU * 196 * u) + 0.5 * Math.sin(TAU * 261.63 * u)) * env(u, 0.05, 0.6) * 0.1; }
    return tief(st, 'f', s, 0.45); } },
};
function clampK(k) { return k < 0.02 ? 0.02 : k > 0.95 ? 0.95 : k; }
// Ein Klang wird in Scheiben errechnet (je Scheibe ~1 ms), am Ende auf eine feste Spitze gebracht und sanft ausgeblendet.
function scheibe(job, max) { const r = REZ[job.name], d = job.d, sr = job.st.sr, end = Math.min(d.length, job.i + max); for (let i = job.i; i < end; i++) d[i] = r.fn(i / sr, job.st); job.i = end; if (end < d.length) return false;
  const n = d.length; let pk = 0; for (let i = 0; i < n; i++) { const v = Math.abs(d[i]); if (v > pk) pk = v; } const k = pk > 0.9 ? 0.9 / pk : 1, fade = Math.min(n, Math.round(sr * 0.012)); for (let i = 0; i < n; i++) d[i] *= k; for (let i = 0; i < fade; i++) d[n - 1 - i] *= i / fade; return true; }
function jobNeu(name, sr) { seed = 12345 + name.length * 977; return { name, i: 0, d: new Float32Array(Math.ceil(REZ[name].len * sr)), st: { sr } }; }
function fertig(job) { const b = AC.createBuffer(1, job.d.length, job.st.sr); b.getChannelData(0).set(job.d); BUF[job.name] = b; }
function baue(name) { const j = jobNeu(name, AC.sampleRate); scheibe(j, 1e9); fertig(j); }
// alle Klänge vorab errechnen, verteilt über Leerlauf-Häppchen – nichts davon läuft in einem Bild mit Spiel-Arbeit
function vorab() { if (built || building || !AC) return; building = true; const todo = Object.keys(REZ).filter(k => !BUF[k]); let job = null;
  const step = () => { try { if (!job) { let k; do { k = todo.shift(); } while (k && BUF[k]); if (!k) { built = true; building = false; return; } job = jobNeu(k, AC.sampleRate); } if (scheibe(job, 2000)) { fertig(job); job = null; } } catch (e) { job = null; } if (window.requestIdleCallback) requestIdleCallback(step, { timeout: 200 }); else setTimeout(step, 30); }; step(); }
function kontext() {
  if (AC && AC.state !== 'closed') return true;
  const rec = window.SND && SND._rec && SND._rec(); if (rec) { AC = rec.AC; OUT = rec.master; own = false; return true; }
  if (window.SND) return false;   // Spiel-Ton noch nicht freigeschaltet (erste Berührung fehlt): still bleiben
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); OUT = AC.destination; own = true; return true; } catch (e) { AC = null; return false; }
}
function ort(o) {   // Lautstärke und links/rechts aus der Lage im Bild
  const V = window.G && G.view; if (!o || o.x == null || !V) return [1, 0];
  try { const s = V.toScreen(o.x, o.y, 0), x = (s[0] - V.cam.x) / V.VW * 2 - 1, y = (s[1] - V.cam.y) / V.VH * 2 - 1, d = Math.hypot(x, y); return [d > 1.5 ? 0.3 : Math.max(0.35, 1 - d * 0.45), Math.max(-0.8, Math.min(0.8, x * 0.7))]; } catch (e) { return [1, 0]; }
}
function spiel(name, o) {
  o = o || {}; const base = name; if (name === 'hammer') name = 'hammer' + ((o.hoch | 0) % 3);
  if (!REZ[name]) return false; if (document.hidden) return false; if (window.SND && (SND.muted || !SND.started || SND.vol.sfx <= 0)) return false;
  if (!kontext() || AC.state !== 'running') { if (own && AC && AC.state === 'suspended') AC.resume().catch(() => { }); if (!AC || AC.state !== 'running') return false; }
  const now = performance.now(); if (now - (last[base] || -1e9) < (GAP[base] || 80)) return false;
  if (!BUF[name]) { vorab(); if (REZ[name].len > 0.6) return false; try { baue(name); } catch (e) { return false; } }   // Notfall: kurzer Ton vor dem Vorab-Lauf sofort (~1 ms); lange Klänge (Glanz, Fanfare) bleiben beim allerersten Mal lieber still, als ein Bild zu kosten
  last[base] = now;
  try { const s = AC.createBufferSource(), g = AC.createGain(), q = ort(o), vol = window.SND ? SND.vol.sfx : 0.7; s.buffer = BUF[name]; if (base === 'hammer') s.playbackRate.value = 0.96 + Math.random() * 0.08;
    g.gain.value = (o.laut == null ? 1 : o.laut) * (LAUT[base] || 0.5) * q[0] * vol; s.connect(g);
    if (AC.createStereoPanner && q[1]) { const p = AC.createStereoPanner(); p.pan.value = q[1]; g.connect(p); p.connect(OUT); } else g.connect(OUT);
    s.start(); } catch (e) { return false; }
  return true;
}
// nach der ersten Berührung: Kontext holen und Klänge im Leerlauf vorbereiten
const wach = () => { setTimeout(() => { if (kontext()) vorab(); }, 400); };
addEventListener('pointerdown', wach, { passive: true }); addEventListener('keydown', wach, { passive: true });
window.TONMOMENT = {
  spiel, namen: ['hammer', 'setzen', 'plopp', 'staub', 'klapper', 'glanz', 'blatt', 'verschluss', 'fanfare'],
  get bereit() { return built; }, vorab() { if (kontext()) vorab(); },
  // für Tests/Vorschau: Roh-Daten eines Klangs (ohne Ton-Kontext): { sr, daten }
  probe(name, sr) { if (!REZ[name]) return null; const j = jobNeu(name, sr || 22050); scheibe(j, 1e9); return { sr: j.st.sr, daten: j.d }; },
  _rez: Object.keys(REZ),
};
})();
